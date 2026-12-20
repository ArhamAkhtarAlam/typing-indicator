#!/usr/bin/env python3
"""
TypingVerbs server - stores each Discord user's custom typing verb (and whether they're blue, for BlueStatus).

No dependencies beyond Python 3.8+ (stdlib only), so it runs fine on a Pi.

  GET  /v1/verbs?ids=1,2,3        -> {"verbs": {"1": "meowing"}}
  POST /v1/verb  {userId, verb, token?}
        first time for a userId  -> 201 {"token": "..."}   (the plugin saves it)
        later, matching token    -> 200
        wrong / missing token    -> 403
        verb ""                  -> clears the verb (keeps your claim)
  GET  /v1/blue?ids=1,2,3         -> {"blue": ["1"]}            (BlueStatus: who has the blue status on)
  POST /v1/blue  {userId, blue, token?}   same account and token rules as /v1/verb
  POST /v1/cats  {userId, token?, x, y, coat, asleep?, rooms?, pets?, emote?, hears?, leave?}   (MultiplayerOneko: where your cat's mouse is)
        -> {"cats": [{"id", "x", "y", "coat", "asleep", "hears"}], "pets": ["id"], "emotes": [...]}   cats that share a room with you, and who petted
        yours since last time ("pets" you send: whose cats you petted). Kept in memory only, gone after 10s (70s asleep)
        emote: {"name", "with": ["id"], "seed", "text"?} is passed on once to everyone who sees your cat, as {"id", "name", "with", "seed"}.
        "text" (a letter) only goes to the one friend in "with", never to anyone else. Also only kept in memory, until they get it.
        hears: this plugin version can receive those
        rooms are hashes the plugin makes from the chat + you + one friend, so only you two can match.
        They're only sent when they change; {"needRooms": true} asks for them again
  GET  /v1/taps?ids=1,2,3         -> {"taps": {"1": 2609464}}   (BongoCord: lifetime Bongo Cat taps)
  POST /v1/bongo {userId, token?, bonks, taps?, tag?, rooms?, leave?}   (BongoCord: your bongo cat; rooms work like /v1/cats)
        -> {"cats": [{"id", "bonks", "taps", "tag"}]}   bonks: how many since they opened Discord. taps is saved (null deletes
        it, leaving it out changes nothing), the rest is in memory only. tag: a hash friends in the same game lobby can match
  GET  /health                    -> "ok"

Admin (run on the Pi):
  python3 typing_verbs_server.py --reset <discordUserId>   # free a claimed ID
  python3 typing_verbs_server.py --list
"""

import argparse
import hashlib
import hmac
import json
import re
import secrets
import sqlite3
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

VERB_RE = re.compile(r"^[\w' \-!?~.]{1,32}$", re.UNICODE)
ID_RE = re.compile(r"^\d{1,20}$")
MAX_IDS = 50
MAX_BODY = 2048

# simple per-IP rate limit for writes
WRITE_LIMIT = 20          # writes...
WRITE_WINDOW = 60         # ...per this many seconds

# MultiplayerOneko
ROOM_RE = re.compile(r"^[0-9a-f]{24}$")
COAT_RE = re.compile(r"^[a-z]{1,12}$")
EMOTE_RE = COAT_RE
SEED_RE = re.compile(r"^[0-9a-z]{1,16}$")
MAX_LETTER = 600          # characters (the plugin sends at most 300, but counts emojis double)
MAX_EMOTES = 10           # waiting for one person, and friends in one emote
MAX_ROOMS = 200
MAX_CATS_BODY = 8192
CAT_EXPIRES = 10          # seconds without a word from someone until their cat is gone
NAP_EXPIRES = 70          # ...same for sleeping cats (minimized Discord), they only check in now and then
MAX_PETS = 10
TAG_RE = ROOM_RE          # BongoCord
MAX_TAPS = 2**31 - 1      # (what Steam can count to)
CAT_GAP = 0.15            # seconds between updates from one person


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class Store:
    def __init__(self, path: str):
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.lock = threading.Lock()
        self.db.execute(
            "CREATE TABLE IF NOT EXISTS users ("
            " user_id TEXT PRIMARY KEY,"
            " token_hash TEXT NOT NULL,"
            " verb TEXT,"
            " updated INTEGER NOT NULL)"
        )
        try:  # added for BlueStatus; older databases don't have it yet
            self.db.execute("ALTER TABLE users ADD COLUMN blue INTEGER NOT NULL DEFAULT 0")
        except sqlite3.OperationalError:
            pass
        try:  # added for BongoCord
            self.db.execute("ALTER TABLE users ADD COLUMN taps INTEGER")
        except sqlite3.OperationalError:
            pass
        self.db.commit()

    def get_verbs(self, ids):
        if not ids:
            return {}
        q = "SELECT user_id, verb FROM users WHERE verb IS NOT NULL AND user_id IN (%s)" % ",".join("?" * len(ids))
        with self.lock:
            return dict(self.db.execute(q, ids).fetchall())

    def get_blue(self, ids):
        if not ids:
            return []
        q = "SELECT user_id FROM users WHERE blue = 1 AND user_id IN (%s)" % ",".join("?" * len(ids))
        with self.lock:
            return [r[0] for r in self.db.execute(q, ids).fetchall()]

    def get_taps(self, ids):
        if not ids:
            return {}
        q = "SELECT user_id, taps FROM users WHERE taps IS NOT NULL AND user_id IN (%s)" % ",".join("?" * len(ids))
        with self.lock:
            return dict(self.db.execute(q, ids).fetchall())

    def _write(self, user_id, token, column, value):
        """Set one column for a user, claiming the account the first time. Returns (status, new_token_or_None)."""
        assert column in ("verb", "blue", "taps")
        with self.lock:
            row = self.db.execute("SELECT token_hash FROM users WHERE user_id = ?", (user_id,)).fetchone()
            now = int(time.time())
            if row is None:
                new_token = secrets.token_urlsafe(32)
                self.db.execute(
                    f"INSERT INTO users (user_id, token_hash, {column}, updated) VALUES (?, ?, ?, ?)",
                    (user_id, hash_token(new_token), value, now),
                )
                self.db.commit()
                return 201, new_token
            if not token or not hmac.compare_digest(row[0], hash_token(token)):
                return 403, None
            self.db.execute(f"UPDATE users SET {column} = ?, updated = ? WHERE user_id = ?", (value, now, user_id))
            self.db.commit()
            return 200, None

    def set_verb(self, user_id, verb, token):
        return self._write(user_id, token, "verb", verb or None)

    def set_blue(self, user_id, blue, token):
        return self._write(user_id, token, "blue", 1 if blue else 0)

    def set_taps(self, user_id, taps, token):
        return self._write(user_id, token, "taps", taps)

    def check(self, user_id, token):
        """True = token is right, False = wrong, None = nobody claimed this account yet"""
        with self.lock:
            row = self.db.execute("SELECT token_hash FROM users WHERE user_id = ?", (user_id,)).fetchone()
        if row is None:
            return None
        return bool(token) and hmac.compare_digest(row[0], hash_token(token))

    def reset(self, user_id):
        with self.lock:
            n = self.db.execute("DELETE FROM users WHERE user_id = ?", (user_id,)).rowcount
            self.db.commit()
            return n

    def list(self):
        with self.lock:
            return self.db.execute("SELECT user_id, verb, blue, updated FROM users ORDER BY updated DESC").fetchall()


class Cats:
    """Who's around right now, and where their mouse is. Never written to disk."""

    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self.lock = threading.Lock()
        self.cats = {}    # user id -> {"at", "x", "y", "coat", "asleep", "rooms", "pets", "emotes", "hears"}
        self.rooms = {}   # room -> set of user ids

    def _set_rooms(self, user_id, old, new):
        for room in old - new:
            self.rooms[room].discard(user_id)
            if not self.rooms[room]:
                del self.rooms[room]
        for room in new - old:
            self.rooms.setdefault(room, set()).add(user_id)

    def _remove(self, user_id):
        cat = self.cats.pop(user_id, None)
        if cat:
            self._set_rooms(user_id, cat["rooms"], set())

    def leave(self, user_id):
        with self.lock:
            self._remove(user_id)

    def sync(self, user_id, x, y, coat, rooms, asleep=False, pets=(), emote=None, hears=False):
        """Returns (the other cats, who petted yours, emotes of others), "slow" (too many updates) or "rooms" (we don't know your rooms)."""
        now = self.clock()
        with self.lock:
            for other in [u for u, c in self.cats.items() if now - c["at"] > (NAP_EXPIRES if c["asleep"] else CAT_EXPIRES)]:
                self._remove(other)
            cat = self.cats.get(user_id)
            if cat is None and rooms is None:
                return "rooms"
            if cat and rooms is None and now - cat["at"] < CAT_GAP:
                return "slow"
            if rooms is None:
                rooms = cat["rooms"]
            self._set_rooms(user_id, cat["rooms"] if cat else set(), rooms)
            got, seen = (cat["pets"], cat["emotes"]) if cat else ([], [])
            self.cats[user_id] = {"at": now, "x": x, "y": y, "coat": coat, "asleep": asleep, "rooms": rooms, "pets": [], "emotes": [], "hears": hears}
            others = set().union(*(self.rooms[r] for r in rooms)) - {user_id} if rooms else set()
            for u in others.intersection(pets):   # you can only pet a cat you can see
                waiting = self.cats[u]["pets"]
                if user_id not in waiting and len(waiting) < MAX_PETS:
                    waiting.append(user_id)
            if emote:
                together = [u for u in emote["with"] if u in others]
                for u in others:
                    waiting = self.cats[u]["emotes"]
                    if len(waiting) < MAX_EMOTES:
                        # nobody hears about someone whose cat they can't see
                        known = [w for w in together if w == u or self.cats[w]["rooms"] & self.cats[u]["rooms"]]
                        passed = {"id": user_id, "name": emote["name"], "with": known, "seed": emote["seed"]}
                        if emote.get("text") and emote["with"] == [u]:
                            passed["text"] = emote["text"]
                        waiting.append(passed)
            return [{"id": u, **{k: self.cats[u][k] for k in ("x", "y", "coat", "asleep", "hears")}} for u in sorted(others)], got, seen


class Bongos(Cats):
    """The same for BongoCord: who's around, and how many times their cat bonked. self.cats: {"at", "rooms", "bonks", "taps", "tag"}"""

    def sync(self, user_id, bonks, taps, tag, rooms):
        now = self.clock()
        with self.lock:
            for other in [u for u, c in self.cats.items() if now - c["at"] > CAT_EXPIRES]:
                self._remove(other)
            cat = self.cats.get(user_id)
            if cat is None and rooms is None:
                return "rooms"
            if cat and rooms is None and now - cat["at"] < CAT_GAP:
                return "slow"
            if rooms is None:
                rooms = cat["rooms"]
            self._set_rooms(user_id, cat["rooms"] if cat else set(), rooms)
            self.cats[user_id] = {"at": now, "bonks": bonks, "taps": taps, "tag": tag, "rooms": rooms}
            others = set().union(*(self.rooms[r] for r in rooms)) - {user_id} if rooms else set()
            return [{"id": u, **{k: self.cats[u][k] for k in ("bonks", "taps", "tag")}} for u in sorted(others)]

    def last_taps(self, user_id):
        with self.lock:
            cat = self.cats.get(user_id)
            return cat["taps"] if cat else None


class Handler(BaseHTTPRequestHandler):
    store: Store = None
    cats = Cats()
    bongos = Bongos()
    write_log = {}
    write_lock = threading.Lock()
    server_version = "TypingVerbs/1.0"

    def log_message(self, fmt, *args):
        if self.server.verbose:
            super().log_message(fmt, *args)

    def client_ip(self):
        # honour X-Forwarded-For only if you're behind a proxy you trust (e.g. cloudflared on localhost)
        if self.server.trust_proxy:
            fwd = self.headers.get("X-Forwarded-For")
            if fwd:
                return fwd.split(",")[0].strip()
        return self.client_address[0]

    def send_json(self, status, obj):
        body = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def rate_limited(self):
        ip = self.client_ip()
        now = time.time()
        with self.write_lock:
            hits = [t for t in self.write_log.get(ip, []) if now - t < WRITE_WINDOW]
            limited = len(hits) >= WRITE_LIMIT
            if not limited:
                hits.append(now)
            self.write_log[ip] = hits
            if len(self.write_log) > 10000:  # don't grow forever
                self.write_log.clear()
        return limited

    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/health":
            return self.send_json(200, {"ok": True})
        if url.path == "/v1/verbs":
            raw = parse_qs(url.query).get("ids", [""])[0]
            ids = [i for i in raw.split(",") if ID_RE.match(i)][:MAX_IDS]
            return self.send_json(200, {"verbs": self.store.get_verbs(ids)})
        if url.path == "/v1/blue":
            raw = parse_qs(url.query).get("ids", [""])[0]
            ids = [i for i in raw.split(",") if ID_RE.match(i)][:MAX_IDS]
            return self.send_json(200, {"blue": self.store.get_blue(ids)})
        if url.path == "/v1/taps":
            raw = parse_qs(url.query).get("ids", [""])[0]
            ids = [i for i in raw.split(",") if ID_RE.match(i)][:MAX_IDS]
            return self.send_json(200, {"taps": self.store.get_taps(ids)})
        self.send_json(404, {"error": "not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        live = path in ("/v1/cats", "/v1/bongo")
        if not live and path not in ("/v1/verb", "/v1/blue"):
            return self.send_json(404, {"error": "not found"})
        # cats move all the time: they have their own limit, per person, once the token checks out
        if not live and self.rate_limited():
            return self.send_json(429, {"error": "slow down"})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if length <= 0 or length > (MAX_CATS_BODY if live else MAX_BODY):
                return self.send_json(400, {"error": "bad body"})
            data = json.loads(self.rfile.read(length))
        except (ValueError, json.JSONDecodeError):
            return self.send_json(400, {"error": "invalid json"})
        if not isinstance(data, dict):
            return self.send_json(400, {"error": "invalid json"})

        user_id = str(data.get("userId", ""))
        token = data.get("token")
        if not ID_RE.match(user_id):
            return self.send_json(400, {"error": "invalid userId"})
        if token is not None and not isinstance(token, str):
            return self.send_json(400, {"error": "invalid token"})

        if path == "/v1/cats":
            return self.sync_cats(user_id, token, data)
        if path == "/v1/bongo":
            return self.sync_bongo(user_id, token, data)

        if path == "/v1/blue":
            blue = data.get("blue")
            if not isinstance(blue, bool):
                return self.send_json(400, {"error": "blue must be true or false"})
            status, new_token = self.store.set_blue(user_id, blue, token)
            if status == 403:
                return self.send_json(403, {"error": "this account is already claimed with a different token"})
            resp = {"ok": True, "blue": blue}
            if new_token:
                resp["token"] = new_token
            return self.send_json(status, resp)

        verb = str(data.get("verb") or "").strip()
        if verb and not VERB_RE.match(verb):
            return self.send_json(400, {"error": "verb must be 1-32 letters, numbers or spaces"})

        status, new_token = self.store.set_verb(user_id, verb, token)
        if status == 403:
            return self.send_json(403, {"error": "this account is already claimed with a different token"})
        resp = {"ok": True, "verb": verb or None}
        if new_token:
            resp["token"] = new_token
        self.send_json(status, resp)


    def claim(self, user_id, token):
        """For the cats: checks the token, claiming the account the first time. Returns {"token": new} or {}, or None if it already replied."""
        ok = self.store.check(user_id, token)
        if ok:
            return {}
        if self.rate_limited():   # wrong tokens and new accounts count for the normal limit
            self.send_json(429, {"error": "slow down"})
            return None
        new_token = self.store.set_verb(user_id, "", None)[1] if ok is None else None
        if not new_token:
            self.send_json(403, {"error": "this account is already claimed with a different token"})
            return None
        return {"token": new_token}

    def read_rooms(self, data, extra):
        """Returns (ok, rooms); if not ok, it already replied."""
        rooms = data.get("rooms")
        if rooms is None:
            return True, None
        if not isinstance(rooms, list) or len(rooms) > MAX_ROOMS or not all(isinstance(r, str) and ROOM_RE.match(r) for r in rooms):
            self.send_json(400, {"error": "invalid rooms", **extra})
            return False, None
        return True, set(rooms)

    def sync_bongo(self, user_id, token, data):
        extra = self.claim(user_id, token)
        if extra is None:
            return
        if data.get("leave") is True:
            self.bongos.leave(user_id)
            return self.send_json(200, {"cats": [], **extra})

        is_count = lambda v: isinstance(v, int) and not isinstance(v, bool) and 0 <= v <= MAX_TAPS
        bonks, taps, tag = data.get("bonks"), data.get("taps"), data.get("tag")
        if not is_count(bonks) or not (taps is None or is_count(taps)) or not (tag is None or (isinstance(tag, str) and TAG_RE.match(tag))):
            return self.send_json(400, {"error": "invalid bonks, taps or tag", **extra})
        ok, rooms = self.read_rooms(data, extra)
        if not ok:
            return

        before = self.bongos.last_taps(user_id)
        result = self.bongos.sync(user_id, bonks, taps, tag, rooms)
        if result == "slow":
            return self.send_json(429, {"error": "slow down"})
        if result == "rooms":
            return self.send_json(200, {"cats": [], "needRooms": True, **extra})
        # don't write to the SD card for every tap: only the first time, every 100 taps, and when it's deleted
        if "taps" in data and (taps is None or before is None or taps // 100 != before // 100):
            if self.store.get_taps([user_id]).get(user_id) != taps:
                self.store.set_taps(user_id, taps, extra.get("token") or token)
        self.send_json(200, {"cats": result, **extra})

    def sync_cats(self, user_id, token, data):
        extra = self.claim(user_id, token)
        if extra is None:
            return

        if data.get("leave") is True:
            self.cats.leave(user_id)
            return self.send_json(200, {"cats": [], **extra})

        x, y, coat = data.get("x"), data.get("y"), data.get("coat")
        if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not 0 <= v <= 1 for v in (x, y)):
            return self.send_json(400, {"error": "x and y must be from 0 to 1", **extra})
        if not isinstance(coat, str) or not COAT_RE.match(coat):
            return self.send_json(400, {"error": "invalid coat", **extra})
        ok, rooms = self.read_rooms(data, extra)
        if not ok:
            return

        asleep, pets = data.get("asleep", False), data.get("pets", [])
        if not isinstance(asleep, bool) or not isinstance(pets, list) or len(pets) > MAX_PETS or not all(isinstance(p, str) and ID_RE.match(p) for p in pets):
            return self.send_json(400, {"error": "invalid asleep or pets", **extra})

        emote = data.get("emote")
        if emote is not None:
            friends = emote.get("with", []) if isinstance(emote, dict) else None
            if not isinstance(friends, list) or len(friends) > MAX_EMOTES or not all(isinstance(f, str) and ID_RE.match(f) for f in friends) \
                    or not all(isinstance(emote.get(k), str) and r.match(emote[k]) for k, r in (("name", EMOTE_RE), ("seed", SEED_RE))):
                return self.send_json(400, {"error": "invalid emote", **extra})
            text = emote.get("text")
            if text is not None and (not isinstance(text, str) or not 0 < len(text) <= MAX_LETTER or len(friends) != 1):
                return self.send_json(400, {"error": "invalid letter", **extra})
            emote = {"name": emote["name"], "with": friends, "seed": emote["seed"], "text": text}

        result = self.cats.sync(user_id, round(x, 4), round(y, 4), coat, rooms, asleep, pets, emote, data.get("hears") is True)
        if result == "slow":
            return self.send_json(429, {"error": "slow down"})
        if result == "rooms":
            return self.send_json(200, {"cats": [], "needRooms": True, **extra})
        cats, got, emotes = result
        self.send_json(200, {"cats": cats, "pets": got, "emotes": emotes, **extra})


def main():
    p = argparse.ArgumentParser(description="TypingVerbs server")
    p.add_argument("--host", default="0.0.0.0")
    p.add_argument("--port", type=int, default=8787)
    p.add_argument("--db", default="typing_verbs.db")
    p.add_argument("--trust-proxy", action="store_true", help="use X-Forwarded-For for rate limiting")
    p.add_argument("--verbose", action="store_true")
    p.add_argument("--reset", metavar="USER_ID", help="remove a user's claim + verb and exit")
    p.add_argument("--list", action="store_true", help="print all stored verbs and exit")
    args = p.parse_args()

    store = Store(args.db)

    if args.reset:
        print("removed" if store.reset(args.reset) else "no such user")
        return
    if args.list:
        for uid, verb, blue, updated in store.list():
            print(f"{uid}\t{verb or '-'}\t{'blue' if blue else '-'}\t{time.strftime('%Y-%m-%d %H:%M', time.localtime(updated))}")
        return

    Handler.store = store
    srv = ThreadingHTTPServer((args.host, args.port), Handler)
    srv.verbose = args.verbose
    srv.trust_proxy = args.trust_proxy
    print(f"TypingVerbs server listening on http://{args.host}:{args.port}", file=sys.stderr)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
