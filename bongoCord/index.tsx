/*
 * BongoCord, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Bongo Cat (the Steam game) in Discord.
 *
 * - A bongo cat sits on your chat box. It bonks when you type; with the game mod, whenever you tap in the game.
 *   It only ever counts key presses, it never looks at which key.
 * - Friends with the plugin who have the same chat open, or are in your Bongo Cat lobby, sit next to it, live.
 * - Your lifetime taps: on your profile, "!taps" posts them, "!taps top" posts a leaderboard of the friends in that chat.
 * - "!bongopet @friend" and "!bongogift @friend" pat their cat and gift them a chest in the real game. Both of you need
 *   the game mod (button in the settings) and to be in the same lobby. A gift costs your taps, the same as in the game.
 *   Everyone has two chests: "!bongogift @friend item" or "!bongogift @friend emote" picks one, otherwise it's whichever is ready.
 *   "me" or yourself works too: pats your own cat, opens your own chest (for the normal price).
 * - "!bongochat" in a chat links it: what you say in Bongo Cat's lobby chat is also posted there, as you. Only your own
 *   messages, never anyone else's. Send it again to stop. "!bongosay hi" says it in Discord and in the lobby.
 * - "!bongofix" closes Bongo Cat, puts the mod in (again), and opens it through Steam.
 * - What's sent: your user ID, codes only you and one friend can both make (from the chat or lobby), how often you bonked,
 *   your tap count (if you share it) and a code for you in your lobby. The server saves only the tap count.
 *   Anyone who uses the server can look up a tap count by user ID, like the TypingVerbs verbs.
 * - Uses the same server and account as TypingVerbs, BlueStatus and MultiplayerOneko (they share the secret token).
 */

import { BadgePosition, BadgeUserArgs, ProfileBadge } from "@api/Badges";
import { sendBotMessage } from "@api/Commands";
import { definePluginSettings, Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { sendMessage } from "@utils/discord";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { AuthenticationStore, ChannelStore, GuildMemberStore, React, RelationshipStore, SelectedChannelStore, showToast, Tooltip, UserStore } from "@webpack/common";

import { Bongos, short } from "./bongo";

const Native = VencordNative.pluginHelpers.BongoCord as PluginNative<typeof import("./native")>;   // (missing until Discord was fully quit once after installing)
const logger = new Logger("BongoCord");
const DEFAULT_SERVER = "https://arham-pi.taila1cfdc.ts.net/typing-verbs";
const TAPS = /^\s*!taps(?:\s+(top))?\s*$/i;
const ACT = /^\s*!bongo(pet|pat|gift)\b\s*(?:<@!?(\d+)>|me\b)?\s*(.*?)\s*$/i;
const ACT_ME = /^\s*!bongo(?:pet|pat|gift)\s+me\b/i;
const SAY = /^\s*!bongosay(?:\s+([\s\S]+?))?\s*$/i;
const FIX = /^\s*!bongofix\s*$/i;
const LINK = /^\s*!bongochat\s*$/i;
const INVITE = "🥁 **Bongo Cat lobby chat is linked to this group!**";   // posted when the first one links a group chat
const CHESTS: Record<string, "item" | "emote"> = { item: "item", items: "item", hat: "item", cosmetic: "item", normal: "item", emote: "emote", emotes: "emote" };

const TOGETHER = 700;      // ms between updates while a friend is here
const ALONE = 3000;        // ...and while nobody is
const TROUBLE = 15_000;    // ...and after the server didn't answer
const MAX_ROOMS = 200;

const settings = definePluginSettings({
    myCat: { type: OptionType.BOOLEAN, description: "Show your own bongo cat on the chat box", default: true, onChange: () => showMine() },
    together: { type: OptionType.BOOLEAN, description: "Show friends' bongo cats, and show them yours (same chat open, or in the same Bongo Cat lobby)", default: true, onChange: () => refresh() },
    shareTaps: { type: OptionType.BOOLEAN, description: "Share your lifetime taps (next to your cat, on your profile, in !taps top). Turning it off deletes them from the server", default: true, onChange: () => refresh() },
    badge: { type: OptionType.BOOLEAN, description: "Show lifetime taps on profiles", default: true },
    mod: {
        type: OptionType.COMPONENT,
        component: () => Native ? <ModButton /> : <div style={{ color: "var(--text-default)" }}>Almost there: fully quit Discord and open it again (reloading isn't enough). Then the button to add the mod to Bongo Cat is here.</div>,
    },
    chatChannel: {
        type: OptionType.STRING,
        description: "ID of the Discord chat where your Bongo Cat lobby messages are also posted. Easier: send !bongochat in that chat (and again to stop)",
        default: "",
    },
    serverUrl: {
        type: OptionType.STRING,
        description: "Address of the server (the same one as TypingVerbs). Friends need the same one to see each other",
        default: DEFAULT_SERVER,
        onChange: () => refresh(),
    },
    token: {
        type: OptionType.STRING,
        description: "Secret that proves this account is yours on the server (shared with TypingVerbs). Don't share it",
        default: "",
    },
});

function ModButton() {
    const [state, setState] = React.useState<"yes" | "old" | "no" | "busy">("busy");
    React.useEffect(() => { Native.modInstalled().then(setState); }, []);
    const change = async (on: boolean) => {
        setState("busy");
        const error = on ? await Native.fix() : await Native.changeMod(false);
        showToast({ text: error ? `BongoCord: ${error}` : on ? "Bongo Cat is back, with the mod!" : "Removed from Bongo Cat. Quit the game and open it again", variant: error ? "critical" : "success" });
        setState(await Native.modInstalled());
    };
    return (
        <div style={{ color: "var(--text-default)" }}>
            <div style={{ marginBottom: 8 }}>
                Game mod: live taps from Bongo Cat, and !bongopet / !bongogift in lobbies. It adds one small file to the game and two lines
                to the game's lists. Game updates, and the update button in the game, can remove it: then click the button
                again or send !bongofix. Bongo Cat closes and opens again by itself, which can take a minute.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
                {state !== "yes" && <Button size="small" disabled={state === "busy"} onClick={() => change(true)}>{state === "old" ? "Update the mod" : "Add to Bongo Cat"}</Button>}
                {(state === "yes" || state === "old") && <Button size="small" variant="secondary" onClick={() => change(false)}>Remove from Bongo Cat</Button>}
            </div>
        </div>
    );
}

// ---------- the account token, shared with the other plugins (same server, same account) ----------
const sharing = () => ["TypingVerbs", "BlueStatus", "MultiplayerOneko"].map(n => (Settings.plugins as any)[n] as { token?: string; } | undefined);
const myToken = () => settings.store.token || sharing().find(p => p?.token)?.token || "";
function saveToken(token: string) {
    settings.store.token = token;
    for (const p of sharing()) if (p && !p.token) p.token = token;
}

// ---------- codes that only you and one friend can both make ----------
async function code(text: string) {
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`bongocord:${text}`)));
    return [...hash.slice(0, 12)].map(b => b.toString(16).padStart(2, "0")).join("");
}

const isPal = (id: string) => RelationshipStore.isFriend(id) && !RelationshipStore.isBlockedOrIgnored(id);
const nameOf = (id: string) => {
    const user = UserStore.getUser(id) as any;
    return RelationshipStore.getNickname(id) || user?.globalName || user?.username || "";
};
function friendsIn(channelId?: string) {
    const channel = channelId ? ChannelStore.getChannel(channelId) : undefined;
    if (!channel) return [];
    return RelationshipStore.getFriendIDs().filter(id => isPal(id) &&
        (channel.guild_id ? GuildMemberStore.isMember(channel.guild_id, id) : channel.recipients?.includes(id)));
}

async function myRooms(me: string, lobby?: string) {
    const pair = (id: string) => [me, id].sort().join(":");
    const channelId = SelectedChannelStore.getChannelId();
    const texts = friendsIn(channelId).map(id => `${channelId}:${pair(id)}`).slice(0, MAX_ROOMS / 2);
    if (lobby) texts.push(...RelationshipStore.getFriendIDs().filter(isPal).map(id => `lobby:${lobby}:${pair(id)}`));
    return Promise.all(texts.slice(0, MAX_ROOMS).map(code));
}

// ---------- bonks, taps and the server ----------
let bongos: Bongos | undefined;
let timer: number | undefined, gameTimer: number | undefined;
let run = 0;               // goes up on every (re)start, so an old answer can't start a second loop
let sendRooms = true;
let sent = false;          // the server knows about us
let saidClaimed = false;
let bonks = 0;             // since Discord opened
let now: { taps?: number; live: boolean; lobby?: string; tag?: string; version?: number; chat?: { n: number; text: string; }[]; } = { live: false };
const invited = new Set<string>();   // group chats where someone already posted the invite
let chatSeen = 0;          // the last lobby message we handled
const tags = new Map<string, string>();    // friend -> who they are in our lobby (only matches if we're in the same one)
const known = new Map<string, { at: number; taps: number | null; }>();   // lifetime taps we looked up

const showMine = () => bongos?.setMine(settings.store.myCat, now.taps);

function bonk(n: number, over = 0) {
    bonks += n;
    bongos?.bonkMine(n, over);
}

// counts key presses in the chat box. Never looks at which key
function onKey(e: KeyboardEvent) {
    if (now.live || e.repeat || !(e.target as Element)?.closest?.("[class*=channelTextArea]")) return;
    bonk(1);
}

const GAME_EVERY = 500;
async function checkGame() {
    const before = now;
    try { now = await Native.status(); } catch (e) { logger.warn("Couldn't check the game:", e); }
    if (!bongos) return;
    if (now.live && before.live && now.taps! > before.taps!) bonk(Math.min(now.taps! - before.taps!, 50), GAME_EVERY);
    if (now.taps !== before.taps) showMine();
    postChat(now.chat ?? []);
    if (now.lobby !== before.lobby) refresh();
    gameTimer = window.setTimeout(checkGame, now.live ? GAME_EVERY : 3000);
}

// what you said in the lobby goes to the linked Discord chat
function postChat(lines: { n: number; text: string; }[]) {
    const fresh = lines.filter(l => l.n > chatSeen && l.text?.trim());
    if (lines.length) chatSeen = Math.max(chatSeen, ...lines.map(l => l.n));
    const channelId = settings.store.chatChannel.trim();
    if (!channelId || !ChannelStore.getChannel(channelId)) return;
    (async () => {
        for (const l of fresh) await sendMessage(channelId, { content: l.text.slice(0, 2000) });   // in order
    })().catch(e => logger.warn("Couldn't post your Bongo Cat message:", e));
}

async function leave() {
    tags.clear();
    if (!sent) return;
    sent = false;
    const userId = AuthenticationStore.getId();
    if (userId && myToken()) await Native.sync(settings.store.serverUrl, { userId, token: myToken(), bonks: 0, leave: true }).catch(() => { });
}

async function update(current: number) {
    const { together, shareTaps, serverUrl } = settings.store;
    const userId = AuthenticationStore.getId();
    if (!bongos || !userId || !serverUrl || (!together && !shareTaps)) {
        bongos?.setFriends([], 0);
        // sharing just got turned off: delete the count, then go
        if (bongos && userId && serverUrl && sent) await Native.sync(serverUrl, { userId, token: myToken(), bonks: 0, taps: null, rooms: [] }).catch(() => { });
        leave();
        return;   // refresh() starts it again
    }
    let wait = ALONE;
    try {
        const withRooms = sendRooms;
        sendRooms = false;
        const rooms = withRooms ? together ? await myRooms(userId, now.lobby) : [] : undefined;
        if (current !== run) return;
        const taps = shareTaps ? now.taps : null;   // undefined (no Bongo Cat on this computer) leaves the saved count alone
        const res = await Native.sync(serverUrl, { userId, token: myToken() || undefined, bonks, taps, tag: now.tag, rooms });
        if (res.token) saveToken(res.token);
        if (current !== run || !bongos) return;
        if (res.status === 200) {
            sent = true;
            if (res.needRooms) { sendRooms = true; wait = 200; }
            else {
                const here = res.cats.filter(c => isPal(c.id));
                tags.clear();
                for (const c of here) if (c.tag) tags.set(c.id, c.tag);
                bongos.setFriends(here.map(c => ({ ...c, name: nameOf(c.id) })), TOGETHER);
                if (here.length) wait = TOGETHER;
            }
        } else {
            if (withRooms) sendRooms = true;
            if (res.status === 403) {
                wait = 60_000;
                bongos.setFriends([], 0);
                if (!saidClaimed) {
                    saidClaimed = true;
                    showToast({ text: "BongoCord: the server says this account is claimed with a different token. Ask the server owner to reset it.", variant: "critical" });
                }
            } else wait = res.status === 429 ? 1000 : TROUBLE;
            logger.warn("Server replied", res.status, res.error);
        }
    } catch (e) {
        if (current !== run) return;
        sendRooms = true;
        tags.clear();
        bongos?.setFriends([], 0);
        wait = TROUBLE;
        logger.warn("Couldn't reach the server:", e);
    }
    if (current === run) timer = window.setTimeout(() => update(current), wait);
}

function refresh() {
    clearTimeout(timer);
    sendRooms = true;
    const current = ++run;
    timer = window.setTimeout(() => update(current), 200);
}

// ---------- lifetime taps of others ----------
async function lookup(ids: string[]) {
    const old = ids.filter(id => Date.now() - (known.get(id)?.at ?? 0) > 60_000);
    for (let i = 0; i < old.length; i += 50) {
        const some = old.slice(i, i + 50);
        const found = await Native.lookup(settings.store.serverUrl, some);
        for (const id of some) known.set(id, { at: Date.now(), taps: found[id] ?? null });
    }
}

const isMe = (id: string) => id === AuthenticationStore.getId();

function TapsBadge({ userId }: BadgeUserArgs) {
    const [, redraw] = React.useReducer((x: number) => x + 1, 0);
    React.useEffect(() => {
        if (!isMe(userId)) lookup([userId]).then(redraw, e => logger.warn("Couldn't look up taps:", e));
    }, [userId]);
    const taps = isMe(userId) ? now.taps : known.get(userId)?.taps;
    if (taps == null) return null;
    return (
        <Tooltip text={`${taps.toLocaleString("en-US")} lifetime Bongo Cat taps`}>
            {props => <span {...props} style={{ fontSize: 12, lineHeight: "22px", padding: "0 4px", color: "var(--text-default)", whiteSpace: "nowrap" }}>🥁 {short(taps)}</span>}
        </Tooltip>
    );
}

const badge: ProfileBadge = {
    id: "vc-bongocord",
    key: "vc-bongocord",
    component: TapsBadge,
    position: BadgePosition.END,
    // only you and your friends, so opening a stranger's profile never asks the server about them
    shouldShow: ({ userId }) => settings.store.badge && (isMe(userId) || isPal(userId)) && known.get(userId)?.taps !== null,
};

// ---------- commands ----------
const PROBLEMS: Record<string, string> = {
    "half-loaded": "Fully quit Discord and open it again first (reloading isn't enough). BongoCord is only half loaded.",
    "no-game": "Bongo Cat isn't running with the mod. Send `!bongofix` and I'll put it in and restart the game.",
    "no-lobby": "You're not in a Bongo Cat lobby.",
    "not-here": "They're not in your Bongo Cat lobby. Both of you need this plugin, the game mod, and to be in the same lobby.",
    "pats-off": "Pats are turned off in your Bongo Cat settings, so the game won't send any either.",
    "old-mod": "Your Bongo Cat has an older version of the mod that can't do that yet. Send `!bongofix` to update it. Nothing was spent.",
    "chest-not-ready": "Their chest isn't ready yet, so there's nothing to gift. Nothing was spent.",
    "too-expensive": "You don't have enough taps for that gift. Nothing was spent.",
    "no-answer": "Bongo Cat didn't answer. Look at the game before you try again, in case it did go through.",
};

async function postTaps(channelId: string, top: boolean) {
    const mine = now.taps;
    if (!top) return mine == null ? undefined : `🥁 **${mine.toLocaleString("en-US")}** lifetime Bongo Cat taps`;
    const ids = friendsIn(channelId);
    await lookup(ids);
    const list = ids.map(id => ({ name: nameOf(id), taps: known.get(id)?.taps }));
    const me = UserStore.getCurrentUser() as any;
    list.push({ name: me?.globalName || me?.username, taps: mine });
    const rows = list.filter((x): x is { name: string; taps: number; } => x.taps != null).sort((a, b) => b.taps - a.taps).slice(0, 10);
    if (!rows.length) return;
    // names can't format the message or ping anyone
    const clean = (s: string) => s.replace(/[\\*_~`|<>@#:[\]()]/g, c => c === "@" ? "@\u200b" : "\\" + c);
    return ["🥁 **Bongo Cat leaderboard**", ...rows.map((x, i) => `${["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`} ${clean(x.name)}: **${x.taps.toLocaleString("en-US")}**`)].join("\n");
}

export default definePlugin({
    name: "BongoCord",
    description: "Bongo Cat (the Steam game) in Discord: a cat on your chat box that bonks along, friends' cats next to it, lifetime taps on profiles, !taps, !taps top, and !bongopet / !bongogift @friend in lobbies. Uses the TypingVerbs server",
    authors: [{ name: "Arham", id: 0n }],
    dependencies: ["BadgeAPI"],
    settings,
    userProfileBadge: badge,

    start() {
        bongos = new Bongos(() => document.querySelector("main form [class*=channelTextArea], form [class*=channelTextArea]"));
        bongos.start();
        chatSeen = Date.now();   // messages from before a reload were already posted
        showMine();
        document.addEventListener("keydown", onKey, true);
        checkGame();
        refresh();
    },

    stop() {
        clearTimeout(timer);
        clearTimeout(gameTimer);
        run++;
        document.removeEventListener("keydown", onKey, true);
        bongos?.stop();
        bongos = undefined;
        leave();
    },

    async onBeforeMessageSend(channelId, msg) {
        const say = (content: string) => { sendBotMessage(channelId, { content }); return { cancel: true }; };
        const taps = msg.content.match(TAPS);
        if (taps) {
            try {
                const text = await postTaps(channelId, !!taps[1]);
                if (!text) return say("Couldn't find any Bongo Cat taps. Is the game installed on this computer?");
                msg.content = text;
                (msg as any).messageFx ??= { text: "", setText() { } };   // so AutoMeow, SillySpeak and RandomUwU leave it alone
            } catch (e) {
                logger.warn("!taps didn't work:", e);
                return say("Couldn't reach the server for the leaderboard. Try again in a bit.");
            }
            return;
        }
        if (FIX.test(msg.content)) {
            if (!Native?.fix) return say(PROBLEMS["half-loaded"]);
            say("Closing Bongo Cat, putting the mod in, and opening it again. This can take a minute...");
            Native.fix().then(e => say(e ? `Hmm: ${e}.` : "Done! Bongo Cat is back, with the mod 🥁"), e => { logger.warn("!bongofix didn't work:", e); say("That didn't work, sorry."); });
            return { cancel: true };
        }
        if (LINK.test(msg.content)) {
            const on = settings.store.chatChannel !== channelId;
            settings.store.chatChannel = on ? channelId : "";
            if (!on) return say("Unlinked. Your Bongo Cat messages stay in the game now.");
            const done = say("Linked! What **you** say in Bongo Cat's lobby chat is now also posted here, as you. Send `!bongochat` again to stop."
                + (now.live && (now.version ?? 0) < 4 ? "\n" + PROBLEMS["old-mod"] : now.live ? "" : "\n" + PROBLEMS["no-game"]));
            // in a group, tell the others once. Everyone picks for themselves: nobody's messages are posted unless they link it too
            if (!ChannelStore.getChannel(channelId)?.isGroupDM?.() || invited.has(channelId)) return done;
            invited.add(channelId);
            msg.content = `${INVITE}\nIn the lobby too? Send \`!bongochat\` here and what you say in the game shows up here as well (needs the BongoCord plugin).`;
            (msg as any).messageFx ??= { text: "", setText() { } };   // so AutoMeow, SillySpeak and RandomUwU leave it alone
            return;
        }
        const speech = msg.content.match(SAY);
        if (speech) {
            const text = speech[1];
            if (!text) return say("Say what? Like this: `!bongosay hi`");
            const result = !Native ? "half-loaded" : !now.live ? "no-game" : !now.lobby ? "no-lobby" : await Native.say(text);
            if (result.startsWith("too-long")) return say(`That's too long for Bongo Cat's chat (at most ${result.split(":")[1]} characters).`);
            if (result !== "ok") return say(PROBLEMS[result] ?? "That didn't work, sorry.");
            msg.content = text;
            // the translators leave it alone (it's already said in the game), but RandomUwU's traps still work
            (msg as any).messageFx ??= { text, setText(t: string) { msg.content = t; } };
            return;
        }
        const m = msg.content.match(ACT);
        if (!m) return;
        const gift = m[1].toLowerCase() === "gift";
        const self = ACT_ME.test(msg.content) || (!!m[2] && isMe(m[2]));
        if (!m[2] && !self) return say(`Who? Like this: \`!bongo${m[1].toLowerCase()} @friend\` (or \`me\`)`);
        const chest = gift && m[3] ? CHESTS[m[3].toLowerCase()] : undefined;
        if (gift && m[3] && !chest) return say("Which chest? `!bongogift @friend item` or `!bongogift @friend emote`. Leave it out for whichever is ready.");
        const tag = self ? "me" : tags.get(m[2]);
        const result = !Native ? "half-loaded" : !now.live ? "no-game" : !now.lobby && !self ? "no-lobby" : !tag ? "not-here" : await Native.act(gift ? "gift" : "pat", tag, chest);
        if (result === "chest-not-ready" && chest) return say(`${self ? "Your" : "Their"} ${chest} chest isn't ready yet. Nothing was spent.`);
        if (result === "chest-not-ready" && self) return say("Your chests aren't ready yet. Nothing was spent.");
        if (result !== "ok") return say(PROBLEMS[result] ?? "That didn't work, sorry.");
    },

    flux: {
        CHANNEL_SELECT: refresh,
        RELATIONSHIP_ADD: refresh,
        RELATIONSHIP_REMOVE: refresh,
        CONNECTION_OPEN: refresh,

        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            if (!optimistic && message?.content?.startsWith(INVITE)) invited.add(message.channel_id);
            if (optimistic || !message?.content || message.channel_id !== SelectedChannelStore.getChannelId()) return;
            const m = message.content.match(ACT);
            const who = m?.[2] ?? (ACT_ME.test(message.content) ? message.author?.id : undefined);
            if (!m || !who || RelationshipStore.isBlockedOrIgnored(message.author?.id)) return;
            bongos?.float(isMe(who) ? "me" : who, m[1].toLowerCase() === "gift" ? ["🎁", "✨", "🎉"] : ["❤️", "💕", "💖"]);
        },
    },
});
