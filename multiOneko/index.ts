/*
 * MultiplayerOneko, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * oneko (the cat that chases your mouse), but your friends' cats are there too, chasing their mice.
 *
 * - You see the cat of every friend who has this plugin and the same chat open (or any chat, in the settings).
 * - Only friends: for each friend in the chat, the plugin makes a code from the chat, you and that friend. The server
 *   pairs up people who sent the same code. It doesn't get your friend list or which chat it is as readable text.
 * - What's sent: your user ID, those codes, your mouse position in the Discord window, and your cat's colour. The
 *   server only keeps that in memory and forgets it soon after you're gone (10 seconds, or 70 if your cat is asleep).
 * - Rub your mouse on a cat to pet it. Its owner sees the hearts too, and who did it.
 * - Minimize Discord and your cat falls asleep on your friends' screens.
 * - "!pet @friend" gives their cat hearts, for everyone with the plugin who can see it.
 * - Uses the same server and account as TypingVerbs and BlueStatus (they share the secret token).
 */

import { definePluginSettings, Settings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { AuthenticationStore, ChannelStore, GuildMemberStore, RelationshipStore, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

import { Cats, COATS } from "./cats";

const Native = VencordNative.pluginHelpers.MultiplayerOneko as PluginNative<typeof import("./native")>;
const logger = new Logger("MultiplayerOneko");
const DEFAULT_SERVER = "https://arham-pi.taila1cfdc.ts.net/typing-verbs";
const PET = /^\s*!pet((?:\s+<@!?\d+>)+)/i;

const TOGETHER = 400;      // ms between updates while a friend's cat is here
const ALONE = 3000;        // ...and while nobody is
const ASLEEP = 10_000;     // ...and while your Discord is minimized
const TROUBLE = 15_000;    // ...and after the server didn't answer
const MAX_ROOMS = 200;

const settings = definePluginSettings({
    coat: {
        type: OptionType.SELECT,
        description: "Your cat's colour (your friends see it too)",
        options: Object.keys(COATS).map((c, i) => ({ label: c[0].toUpperCase() + c.slice(1), value: c, default: i === 0 })),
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
const petted = new Set<string>();   // friends whose cats you petted, for the next update

const nameOf = (id: string) => {
    const user = UserStore.getUser(id) as any;
    return RelationshipStore.getNickname(id) || user?.globalName || user?.username || "";
};
const isPal = (id: string) => RelationshipStore.isFriend(id) && !RelationshipStore.isBlockedOrIgnored(id);

const showMine = () => cats?.setMine(settings.store.myCat, settings.store.coat);

async function leave() {
    if (!sent) return;
    sent = false;
    const userId = AuthenticationStore.getId();
    if (userId && myToken()) await Native.sync(settings.store.serverUrl, { userId, token: myToken(), x: 0, y: 0, coat: "white", leave: true }).catch(() => { });
}

async function update(current: number) {
    const { multiplayer, serverUrl, coat, names } = settings.store;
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
        const res = await Native.sync(serverUrl, { userId, token: myToken() || undefined, x, y, coat, rooms, pets });
        if (res.token) saveToken(res.token);
        if (current !== run || !cats) return;
        if (res.status === 200) {
            sent = true;
            if (res.needRooms) { sendRooms = true; wait = 200; }
            else {
                const here = res.cats.filter(c => isPal(c.id));
                cats.setFriends(here.map(c => ({ ...c, name: names ? nameOf(c.id) : "" })));
                cats.sleepMine(res.asleep);
                for (const id of res.pets.filter(isPal)) cats.pet("me", `${nameOf(id)} pets your cat`);
                wait = res.asleep ? ASLEEP : here.length ? TOGETHER : ALONE;
            }
        } else {
            if (withRooms) sendRooms = true;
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

// minimizing and coming back both change focus: check right away instead of at the next update
const wakeUp = () => refresh();

export default definePlugin({
    name: "MultiplayerOneko",
    description: "oneko (the cat that chases your mouse), but multiplayer: friends with this plugin who have the same chat open run around on your screen too. Rub your mouse on a cat to pet it. !pet @friend gives their cat hearts. Uses the TypingVerbs server",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    start() {
        cats = new Cats();
        cats.start();
        cats.onPet = id => petted.add(id);
        showMine();
        document.addEventListener("visibilitychange", refresh);
        window.addEventListener("focus", wakeUp);
        window.addEventListener("blur", wakeUp);
        refresh();
    },

    stop() {
        clearTimeout(timer);
        run++;
        document.removeEventListener("visibilitychange", refresh);
        window.removeEventListener("focus", wakeUp);
        window.removeEventListener("blur", wakeUp);
        petted.clear();
        leave();
        cats?.stop();
        cats = undefined;
    },

    flux: {
        CHANNEL_SELECT: refresh,
        RELATIONSHIP_ADD: refresh,
        RELATIONSHIP_REMOVE: refresh,
        CONNECTION_OPEN: refresh,

        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            if (optimistic || !message?.content || message.channel_id !== SelectedChannelStore.getChannelId()) return;
            const m = message.content.match(PET);
            if (!m || RelationshipStore.isBlockedOrIgnored(message.author?.id)) return;
            const me = AuthenticationStore.getId();
            for (const [id] of m[1].matchAll(/\d+/g)) cats?.pet(id === me ? "me" : id);
        },
    },
});
