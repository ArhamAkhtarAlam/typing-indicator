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
  POST /v1/cats  {userId, token?, x, y, coat, asleep?, rooms?, pets?, leave?}   (MultiplayerOneko: where your cat's mouse is)
        -> {"cats": [{"id", "x", "y", "coat", "asleep"}], "pets": ["id"]}   cats that share a room with you, and who petted
        yours since last time ("pets" you send: whose cats you petted). Kept in memory only, gone after 10s (70s asleep)
        rooms are hashes the plugin makes from the chat + you + one friend, so only you two can match.
        They're only sent when they change; {"needRooms": true} asks for them again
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
MAX_ROOMS = 200
MAX_CATS_BODY = 8192
CAT_EXPIRES = 10          # seconds without a word from someone until their cat is gone
NAP_EXPIRES = 70          # ...same for sleeping cats (minimized Discord), they only check in now and then
MAX_PETS = 10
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

    def _write(self, user_id, token, column, value):
        """Set one column for a user, claiming the account the first time. Returns (status, new_token_or_None)."""
        assert column in ("verb", "blue")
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
        self.cats = {}    # user id -> {"at", "x", "y", "coat", "asleep", "rooms", "pets"}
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

    def sync(self, user_id, x, y, coat, rooms, asleep=False, pets=()):
        """Returns (the other cats, who petted yours), "slow" (too many updates) or "rooms" (we don't know your rooms)."""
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
            got = cat["pets"] if cat else []
            self.cats[user_id] = {"at": now, "x": x, "y": y, "coat": coat, "asleep": asleep, "rooms": rooms, "pets": []}
            others = set().union(*(self.rooms[r] for r in rooms)) - {user_id} if rooms else set()
            for u in others.intersection(pets):   # you can only pet a cat you can see
                waiting = self.cats[u]["pets"]
                if user_id not in waiting and len(waiting) < MAX_PETS:
                    waiting.append(user_id)
            return [{"id": u, **{k: self.cats[u][k] for k in ("x", "y", "coat", "asleep")}} for u in sorted(others)], got


class Handler(BaseHTTPRequestHandler):
    store: Store = None
    cats = Cats()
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
        self.send_json(404, {"error": "not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        if path not in ("/v1/verb", "/v1/blue", "/v1/cats"):
            return self.send_json(404, {"error": "not found"})
        # cats move all the time: they have their own limit, per person, once the token checks out
        if path != "/v1/cats" and self.rate_limited():
            return self.send_json(429, {"error": "slow down"})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if length <= 0 or length > (MAX_CATS_BODY if path == "/v1/cats" else MAX_BODY):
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


    def sync_cats(self, user_id, token, data):
        ok = self.store.check(user_id, token)
        new_token = None
        if not ok:
            if self.rate_limited():   # wrong tokens and new accounts count for the normal limit
                return self.send_json(429, {"error": "slow down"})
            if ok is None:
                _, new_token = self.store.set_verb(user_id, "", None)
            if not new_token:
                return self.send_json(403, {"error": "this account is already claimed with a different token"})
        extra = {"token": new_token} if new_token else {}

        if data.get("leave") is True:
            self.cats.leave(user_id)
            return self.send_json(200, {"cats": [], **extra})

        x, y, coat, rooms = data.get("x"), data.get("y"), data.get("coat"), data.get("rooms")
        if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not 0 <= v <= 1 for v in (x, y)):
            return self.send_json(400, {"error": "x and y must be from 0 to 1", **extra})
        if not isinstance(coat, str) or not COAT_RE.match(coat):
            return self.send_json(400, {"error": "invalid coat", **extra})
        if rooms is not None:
            if not isinstance(rooms, list) or len(rooms) > MAX_ROOMS or not all(isinstance(r, str) and ROOM_RE.match(r) for r in rooms):
                return self.send_json(400, {"error": "invalid rooms", **extra})
            rooms = set(rooms)

        asleep, pets = data.get("asleep", False), data.get("pets", [])
        if not isinstance(asleep, bool) or not isinstance(pets, list) or len(pets) > MAX_PETS or not all(isinstance(p, str) and ID_RE.match(p) for p in pets):
            return self.send_json(400, {"error": "invalid asleep or pets", **extra})

        result = self.cats.sync(user_id, round(x, 4), round(y, 4), coat, rooms, asleep, pets)
        if result == "slow":
            return self.send_json(429, {"error": "slow down"})
        if result == "rooms":
            return self.send_json(200, {"cats": [], "needRooms": True, **extra})
        cats, got = result
        self.send_json(200, {"cats": cats, "pets": got, **extra})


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
