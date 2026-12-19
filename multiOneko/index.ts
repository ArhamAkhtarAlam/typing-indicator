/*
 * MultiplayerOneko, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * oneko (the cat that chases your mouse), but your friends' cats are there too, chasing their mice.
 *
 * - You see the cat of every friend who has this plugin and the same chat open (or any chat, in the settings).
 * - Only friends: for each friend in the chat, the plugin makes a code from the chat, you and that friend. The server
 *   pairs up people who sent the same code. It doesn't get your friend list or which chat it is as readable text.
 * - What's sent: your user ID, those codes, your mouse position in the Discord window, and your animal and its colour. The
 *   server only keeps that in memory and forgets it soon after you're gone (10 seconds, or 70 if your cat is asleep).
 * - Rub your mouse on a cat to pet it. Its owner sees the hearts too, and who did it.
 * - Minimize Discord and your cat falls asleep on your friends' screens.
 * - "!pet @friend" gives their cat hearts, for everyone with the plugin who can see it.
 * - Pick an animal: cat, dog, fox, bunny, bear or mouse. They do things when they touch each other.
 * - "!emote dance @friend": your animals run to each other and do it together.
 * - "!emote dance" (and more) makes your animal do that, for everyone with the plugin who can see it. It also reacts to
 *   what you write, like "lol" or a heart (that just reads the chat you have open). The !emote itself isn't sent as a
 *   message: the server passes it on to the friends who see your animal, and forgets it right away.
 * - While someone types in the chat you have open, their animal does too, on a tiny keyboard. (Discord already says who types.)
 * - Uses the same server and account as TypingVerbs and BlueStatus (they share the secret token).
 */

import { sendBotMessage } from "@api/Commands";
import { definePluginSettings, Settings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { AuthenticationStore, ChannelStore, GuildMemberStore, RelationshipStore, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

import { Cats, coatName, COATS, DUO_NAMES, DuoName, EmoteName, EMOTES, KINDS, lookOf, PATTERN_OPTIONS, TRIOS } from "./cats";

type SentEmote = import("./native").SentEmote;
const Native = VencordNative.pluginHelpers.MultiplayerOneko as PluginNative<typeof import("./native")>;
const logger = new Logger("MultiplayerOneko");
const DEFAULT_SERVER = "https://arham-pi.taila1cfdc.ts.net/typing-verbs";
const PET = /^\s*!pet((?:\s+<@!?\d+>)+)/i;

// "!emote dance", "!emote dance @friend" or "!emote @friend dance"
const EMOTE = /^\s*!emote((?:\s+<@!?\d+>)*)(?:\s+(\w+))?((?:\s+<@!?\d+>)*)\s*$/i;
function readEmote(text: string) {
    const m = text.match(EMOTE);
    const name = m?.[2]?.toLowerCase();
    return m && { name: name === "thinking" ? "think" : name, friends: [...`${m[1]} ${m[3]}`.matchAll(/\d+/g)].map(x => x[0]) };
}
// what you write -> what your animal does
const FEELINGS: [RegExp, EmoteName][] = [
    [/😂|🤣|\b(?:lol+|lmf?ao+|rofl|(?:ha){2,}h?)\b/i, "laugh"],
    [/😭|😢|🥺|\bcrying\b/i, "cry"],
    [/😡|😠|🤬|💢|\bgr{2,}\b/i, "angry"],
    [/❤|💕|💖|💗|🥰|😍|😘|🫶|<3|\bi?ly(?:sm)?\b/iu, "love"],
    [/🎉|🥳|\b(?:ya+y+|woo+(?:hoo+)?|let'?s go+)\b/i, "jump"],
    [/😴|💤|\b(?:gn|good ?night)\b/i, "nap"],
    [/🤔|\bhmm+\b/i, "think"],
    [/\?{2,}|\bhuh\b/i, "confused"],
];

const TOGETHER = 400;      // ms between updates while a friend's cat is here
const ALONE = 3000;        // ...and while nobody is
const ASLEEP = 10_000;     // ...and while your Discord is minimized
const TROUBLE = 15_000;    // ...and after the server didn't answer
const MAX_ROOMS = 200;

const settings = definePluginSettings({
    animal: {
        type: OptionType.SELECT,
        description: "Your animal (your friends see it too)",
        options: KINDS.map((k, i) => ({ label: k[0].toUpperCase() + k.slice(1), value: k, default: i === 0 })),
        onChange: () => showMine(),
    },
    coat: {
        type: OptionType.SELECT,
        description: "Its colour (your friends see it too)",
        options: Object.keys(COATS).map((c, i) => ({ label: coatName(c), value: c, default: i === 0 })),
        onChange: () => showMine(),
    },
    pattern: {
        type: OptionType.SELECT,
        description: "Its fur pattern, like real cats have",
        options: PATTERN_OPTIONS.map((o, i) => ({ ...o, default: i === 0 })),
        onChange: () => showMine(),
    },
    patternColour: {
        type: OptionType.SELECT,
        description: "The pattern's colour",
        options: [{ label: "Automatic, like on a real cat", value: "auto", default: true }, ...Object.keys(COATS).filter(c => c !== "rainbow").map(c => ({ label: coatName(c), value: c }))],
        onChange: () => showMine(),
    },
    multiplayer: {
        type: OptionType.SELECT,
        description: "Whose cats are here. It goes both ways: the friends whose cats you see can also see yours",
        options: [
            { label: "Friends who have the same chat open", value: "chat", default: true },
            { label: "Friends in any chat (who picked this too), and the same chat", value: "anywhere" },
            { label: "Nobody, just my cat (nothing is sent)", value: "off" },
        ],
        onChange: () => refresh(),
    },
    touch: { type: OptionType.BOOLEAN, description: "Animals do something when they touch each other: dogs chase cats, bears hug, mice run", default: true, onChange: (on: boolean) => { if (cats) cats.touching = on; } },
    feelings: { type: OptionType.BOOLEAN, description: "Animals react to what their owner writes (lol, 😭, ❤️...). !emote works either way", default: true },
    typing: { type: OptionType.BOOLEAN, description: "Animals get out a tiny keyboard while their owner is typing in the chat you have open", default: true },
    names: { type: OptionType.BOOLEAN, description: "Show names above your friends' cats", default: true },
    myCat: { type: OptionType.BOOLEAN, description: "Show your own cat on your screen (friends see it either way)", default: true, onChange: () => showMine() },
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

// ---------- the account token, shared with TypingVerbs and BlueStatus (same server, same account) ----------
const sharing = () => ["TypingVerbs", "BlueStatus"].map(n => (Settings.plugins as any)[n] as { token?: string; } | undefined);
const myToken = () => settings.store.token || sharing().find(p => p?.token)?.token || "";
function saveToken(token: string) {
    settings.store.token = token;
    for (const p of sharing()) if (p && !p.token) p.token = token;
}

// ---------- codes that only you and one friend can both make ----------
async function code(text: string) {
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`oneko:${text}`)));
    return [...hash.slice(0, 12)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function myRooms(me: string) {
    const channelId = SelectedChannelStore.getChannelId();
    const channel = channelId ? ChannelStore.getChannel(channelId) : undefined;
    const friends = RelationshipStore.getFriendIDs().filter(id => !RelationshipStore.isBlockedOrIgnored(id));
    const pair = (id: string) => [me, id].sort().join(":");
    const texts: string[] = [];
    if (channel) {
        const inChat = channel.guild_id
            ? friends.filter(id => GuildMemberStore.isMember(channel.guild_id, id))
            : friends.filter(id => channel.recipients?.includes(id));
        texts.push(...inChat.map(id => `${channel.id}:${pair(id)}`));
    }
    if (settings.store.multiplayer === "anywhere") texts.push(...friends.map(id => `anywhere:${pair(id)}`));
    return Promise.all(texts.slice(0, MAX_ROOMS).map(code));
}

// ---------- talking to the server ----------
let cats: Cats | undefined;
let timer: number | undefined;
let run = 0;               // goes up on every (re)start, so an old answer can't start a second loop
let sendRooms = true;
let sent = false;          // the server knows about us
let saidClaimed = false;
let quiet = false;         // the server can pass emotes on, so !emote doesn't have to be a message
const deaf = new Set<string>();     // friends who are here, but can't receive hidden emotes yet (older version)
const toldAbout = new Set<string>();
let emoting: SentEmote | undefined;   // yours, for the next update
const petted = new Set<string>();   // friends whose cats you petted, for the next update

const nameOf = (id: string) => {
    const user = UserStore.getUser(id) as any;
    return RelationshipStore.getNickname(id) || user?.globalName || user?.username || "";
};
const isEmote = (name?: string): name is EmoteName => !!name && Object.hasOwn(EMOTES, name);
const isDuo = (name?: string): name is DuoName => DUO_NAMES.includes(name as DuoName);
const isPal = (id: string) => RelationshipStore.isFriend(id) && !RelationshipStore.isBlockedOrIgnored(id);

const myLook = () => lookOf(settings.store.animal, settings.store.coat, settings.store.pattern, settings.store.patternColour);
const showMine = () => cats?.setMine(settings.store.myCat, myLook());

async function leave() {
    if (!sent) return;
    sent = false;
    const userId = AuthenticationStore.getId();
    if (userId && myToken()) await Native.sync(settings.store.serverUrl, { userId, token: myToken(), x: 0, y: 0, coat: "white", leave: true }).catch(() => { });
}

async function update(current: number) {
    const { multiplayer, serverUrl, names } = settings.store;
    const coat = myLook();
    const userId = AuthenticationStore.getId();
    if (!cats || !userId || !serverUrl || multiplayer === "off") {
        cats?.setFriends([]);
        leave();
        return;   // refresh() starts it again
    }
    let wait = ALONE;
    try {
        const { x, y } = cats.mouse;
        const withRooms = sendRooms;
        sendRooms = false;
        const rooms = withRooms ? await myRooms(userId) : undefined;
        if (current !== run) return;
        const pets = [...petted].slice(0, 10);
        petted.clear();
        const emote = emoting;
        emoting = undefined;
        const res = await Native.sync(serverUrl, { userId, token: myToken() || undefined, x, y, coat, rooms, pets, emote });
        if (res.token) saveToken(res.token);
        if (current !== run || !cats) return;
        if (res.status === 200) {
            sent = true;
            if (res.needRooms) { sendRooms = true; emoting ??= emote; wait = 200; }
            else {
                const here = res.cats.filter(c => isPal(c.id));
                cats.setFriends(here.map(c => ({ ...c, name: names ? nameOf(c.id) : "" })));
                cats.sleepMine(res.asleep);
                for (const id of res.pets.filter(isPal)) cats.pet("me", `${nameOf(id)} pets your cat`);
                quiet = !!res.emotes;
                deaf.clear();
                for (const c of here) if (!c.hears) deaf.add(c.id);
                for (const e of res.emotes ?? []) if (isPal(e.id) && (isEmote(e.name) || isDuo(e.name))) cats.emote(e.id, e.name, e.with.map(id => id === userId ? "me" : id), e.seed);
                wait = res.asleep ? ASLEEP : here.length ? TOGETHER : ALONE;
            }
        } else {
            if (withRooms) sendRooms = true;
            if (res.status === 429) emoting ??= emote;
            if (res.status === 403) {
                wait = 60_000;
                cats.setFriends([]);
                if (!saidClaimed) {
                    saidClaimed = true;
                    showToast({ text: "MultiplayerOneko: the server says this account is claimed with a different token. Ask the server owner to reset it.", variant: "critical" });
                }
            } else wait = res.status === 429 ? 1000 : TROUBLE;
            logger.warn("Server replied", res.status, res.error);
        }
    } catch (e) {
        // server down or no internet: only your own cat for now
        if (current !== run) return;
        sendRooms = true;
        quiet = false;
        cats?.setFriends([]);
        wait = TROUBLE;
        logger.warn("Couldn't reach the server:", e);
    }
    if (current === run) timer = window.setTimeout(() => update(current), wait);
}

function refresh() {
    clearTimeout(timer);
    sendRooms = true;
    const current = ++run;
    timer = window.setTimeout(() => update(current), 150);
}

// you're typing: your animal hits a key too. Which key it was doesn't matter, except that Enter means it's sent
function onKey(e: KeyboardEvent) {
    if (!settings.store.typing || e.metaKey || e.ctrlKey || !(e.target as Element)?.closest?.("[class*=channelTextArea]")) return;
    cats?.typing("me", e.key === "Enter" && !e.shiftKey ? 0 : 2500);
    cats?.key();
}

// minimizing and coming back both change focus: check right away instead of at the next update
const wakeUp = () => refresh();

export default definePlugin({
    name: "MultiplayerOneko",
    description: "oneko (the cat that chases your mouse), but multiplayer: friends with this plugin who have the same chat open run around on your screen too. Rub your mouse on a cat to pet it. !pet @friend gives their cat hearts. Be a dog, fox, bunny, bear or mouse instead, and !emote dance (or !emote dance @friend, together). Uses the TypingVerbs server",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    start() {
        cats = new Cats();
        cats.start();
        cats.touching = settings.store.touch;
        cats.onPet = id => petted.add(id);
        showMine();
        document.addEventListener("visibilitychange", refresh);
        document.addEventListener("keydown", onKey, true);
        window.addEventListener("focus", wakeUp);
        window.addEventListener("blur", wakeUp);
        refresh();
    },

    stop() {
        clearTimeout(timer);
        run++;
        document.removeEventListener("visibilitychange", refresh);
        document.removeEventListener("keydown", onKey, true);
        window.removeEventListener("focus", wakeUp);
        window.removeEventListener("blur", wakeUp);
        petted.clear();
        emoting = undefined;
        quiet = false;
        leave();
        cats?.stop();
        cats = undefined;
    },

    onBeforeMessageSend(channelId: string, msg: { content: string; }) {
        const m = readEmote(msg.content);
        if (!m) return;
        const say = (content: string) => { sendBotMessage(channelId, { content }); return { cancel: true }; };
        const me = AuthenticationStore.getId(), friends = m.friends.filter(id => id !== me);
        const list = (names: string[]) => names.map(e => `\`${e}\``).join(", ");
        if (!isEmote(m.name) && !isDuo(m.name))
            return say(`Like this: \`!emote dance\`, or \`!emote dance @friend\` to do it together. There's also ${list(Object.keys(EMOTES).filter(e => e !== "dance"))}. Only with a friend: ${list(DUO_NAMES.filter(e => !TRIOS.includes(e)))}. With two friends: ${list(TRIOS)}.`);
        if (isDuo(m.name) && TRIOS.includes(m.name)) {
            if (friends.length < 2) return say(`That one needs two friends: \`!emote ${m.name} @friend @friend\``);
            if (friends.filter(id => cats?.has(id)).length < 2) return say("Both of their animals need to be on your screen for that one.");
        }
        if (isDuo(m.name) && !friends.length) return say(`With who? Like this: \`!emote ${m.name} @friend\``);
        if (friends.length && !friends.some(id => cats?.has(id))) say("Their animal isn't on your screen right now, so yours does it alone.");
        // an older server can't pass it on: then it's a normal message, like before
        if (!quiet && settings.store.multiplayer !== "off") return;
        // someone in this chat couldn't see a hidden one: also a normal message then, so you both see it
        const channel = ChannelStore.getChannel(channelId);
        const behind = [...deaf].filter(id => channel?.guild_id ? GuildMemberStore.isMember(channel.guild_id, id) : channel?.recipients?.includes(id));
        if (behind.length && settings.store.multiplayer !== "off") {
            const fresh = behind.filter(id => !toldAbout.has(id));
            fresh.forEach(id => toldAbout.add(id));
            if (fresh.length) say(`Sent as a normal message, so ${fresh.map(nameOf).join(", ")} can see it too. It stays hidden once they update the plugins and fully restart Discord.`);
            return;
        }
        const seed = Math.random().toString(36).slice(2, 12) || "0";
        cats?.emote("me", m.name, friends, seed);
        if (settings.store.multiplayer !== "off") emoting = { name: m.name, with: friends.slice(0, 8), seed };
        return { cancel: true };
    },

    flux: {
        CHANNEL_SELECT: refresh,
        RELATIONSHIP_ADD: refresh,
        RELATIONSHIP_REMOVE: refresh,
        CONNECTION_OPEN: refresh,

        // Discord tells everyone in a chat who's typing, every 10 seconds or so
        TYPING_START({ channelId, userId }: { channelId: string; userId: string; }) {
            if (settings.store.typing && channelId === SelectedChannelStore.getChannelId() && userId !== AuthenticationStore.getId()) cats?.typing(userId, 10_000);
        },
        TYPING_STOP({ userId }: { userId: string; }) {
            if (userId !== AuthenticationStore.getId()) cats?.typing(userId, 0);
        },

        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            if (optimistic || !message?.content || message.channel_id !== SelectedChannelStore.getChannelId()) return;
            const author = message.author?.id;
            if (!author || RelationshipStore.isBlockedOrIgnored(author)) return;
            const me = AuthenticationStore.getId();
            const whose = author === me ? "me" : author;
            if (whose !== "me") cats?.typing(whose, 0);
            const emote = readEmote(message.content);
            if (emote) {
                if (isEmote(emote.name) || isDuo(emote.name)) cats?.emote(whose, emote.name, emote.friends.map(id => id === me ? "me" : id), message.id);
                return;
            }
            const m = message.content.match(PET);
            if (!m) {
                const feeling = settings.store.feelings && !message.content.startsWith("!") && FEELINGS.find(([words]) => words.test(message.content));
                if (feeling) cats?.emote(whose, feeling[1]);
                return;
            }
            for (const [id] of m[1].matchAll(/\d+/g)) cats?.pet(id === me ? "me" : id);
        },
    },
});
