/*
 * MultiplayerOneko, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * oneko (the cat that chases your mouse), but your friends' cats are there too, chasing their mice.
 *
 * - You see the cat of every friend who has this plugin open in any chat (or only the same chat as you, in the settings).
 * - Only friends: for each friend in the chat, the plugin makes a code from the chat, you and that friend. The server
 *   pairs up people who sent the same code. It doesn't get your friend list or which chat it is as readable text.
 * - What's sent: your user ID, those codes, your mouse position in the Discord window, and your animal and its colour. The
 *   server only keeps that in memory and forgets it soon after you're gone (10 seconds, or 70 if your cat is asleep).
 * - Rub your mouse on a cat to pet it. Its owner sees the hearts too, and who did it.
 * - Minimize Discord and your cat falls asleep on your friends' screens.
 * - "!pet @friend" gives their cat hearts, for everyone with the plugin who can see it.
 * - Pick an animal: cat, dog, fox, bunny, bear, mouse or goat, or a catboy, catgirl and so on, a furry or a protogen. They do things when they touch each other.
 * - "!emote dance @friend": your animals run to each other and do it together.
 * - "!emote dance" (and more) makes your animal do that, for everyone with the plugin who can see it. It also reacts to
 *   what you write, like "lol" or a heart (that just reads the chat you have open). The !emote itself isn't sent as a
 *   message: the server passes it on to the friends who see your animal, and forgets it right away.
 * - "!emote throw" a ball of yarn, "!emote feed @friend" a snack, or have a snowball fight: "!emote snowball @friend".
 * - Typing fast or in caps makes your animal smash its keyboard. Friends are only told "it's angry", never what or how you typed.
 * - In a voice chat it wears headphones, and its mouth moves when its owner talks (from what Discord shows you anyway).
 * - While someone types in the chat you have open, their animal does too, on a tiny keyboard. (Discord already says who types.)
 * - Uses the same server and account as TypingVerbs and BlueStatus (they share the secret token).
 */

import { sendBotMessage } from "@api/Commands";
import * as DataStore from "@api/DataStore";
import { definePluginSettings, Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { copyWithToast } from "@utils/discord";
import { Logger } from "@utils/Logger";
import { relaunch } from "@utils/native";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { saveFile } from "@utils/web";
import { Message } from "@vencord/discord-types";
import { AuthenticationStore, ChannelStore, GuildMemberStore, RelationshipStore, React, SelectedChannelStore, showToast, UploadHandler, UserStore, VoiceStateStore } from "@webpack/common";

import { MAX_CLONES, Cats, DUO_NAMES, DuoName, EmoteName, EMOTES, lookOf, TRIOS } from "./cats";
import { bookKey, FISH, fishName, GAMES, Games, MAX_LETTER } from "./games";
import { coins, fishCoins, IDLE_A_DAY, itemOf, lightKind, MAX_COINS, MAX_PAY, ownOrnaments, paySeed, readPay, Shop, START_COINS } from "./coins";
import { Album } from "./album";
import { Claw, isPlush, plushArt, PLUSHIES } from "./claw";
import { Decorator } from "./decorate";
import { mirror, Painter } from "./doodle";
import { Doodle, doodleSeed, readDoodle } from "./ink";
import { EmotePicker } from "./emotes";
import { Fishing } from "./fishing";
import { Flight } from "./fly";
import { Golf } from "./golf";
import { HidingPicker, readSpot, Spot, spotSeed } from "./hiding";
import { lunarTime, nextNewYear } from "./newyear";
import { pixelEmoji } from "./pixel";
import { BAKED, DECOS, decoSeed, DISHES, HATS, isBobber, readDecos } from "./things";
import { change, changeSeed, CHUNKS, chunkOf, Change, hangSeedAt, isFull, LIGHTS, loadChanges, looksLike, mergeChanges, mergeTrees, readChanges, readTree, saveChanges, Tree, treeSeed } from "./tree";
import { Aquarium, readTank, TANK_SIZE, tankSeed } from "./aquarium";
import { aFood, foodName, foodOf, foodSeed, Fridge, isFood, MAX_FRIDGE, offerText, plate, readFood, worth } from "./fridge";
import { aGift, Gift, giftArt, giftName, Gifts, giftSeed, Inside, isReady, MAX_GIFTS, openPresent, opensAt, presentArt, presentLid, readGift, shakeHint } from "./gifts";
import { fullMoon, readSky, skySeed, starsFor } from "./moon";
import { newHabit, Pace } from "./pace";
import { feedbackUrl, steps } from "./welcome";
import { FriendVersion, NEWS, newsSince, readVersion, VERSION, versionList, versionSeed } from "./versions";
import { Look, MAX_SAVED, Saved, Wardrobe } from "./wardrobe";

type SentEmote = import("./native").SentEmote;
const Native = VencordNative.pluginHelpers.MultiplayerOneko as PluginNative<typeof import("./native")>;
const logger = new Logger("MultiplayerOneko");
const DEFAULT_SERVER = "https://arham-pi.taila1cfdc.ts.net/typing-verbs";
const PET = /^\s*!pet((?:\s+<@!?\d+>)+)/i;

// "!emote dance", "!emote dance @friend" or "!emote @friend dance"
const EMOTE = /^\s*!emote((?:\s+<@!?\d+>)*)(?:\s+(\w+))?((?:\s+<@!?\d+>)*)\s*$/i;
// "!emote box 20m": friends get the seconds in the seed. Only those are 16 long
const STOP = /^\s*!emote\s+(?:stop|cancel)\s*$/i;
const EMOTES_WINDOW = /^\s*!emotes\s*$/i;
const FISHING = /^\s*!emote\s+(?:fish|fishing|pond)(?:\s+(idle|off))?\s*$/i;
const BOX = /^(\s*!emote\s+box)\s+(\d{1,5})\s*(s|m|h)?[a-z]*\s*$/i;
// "!emote clones 20": how many is in the seed too. (Friends with an older version see 6)
const CLONES = /^\s*!emote\s+clones?\s+(\d{1,6})\s*$/i;
const cloneSeed = (n: number) => `clone${n.toString(36).padStart(2, "0")}x${newSeed().padEnd(8, "0").slice(0, 8)}`;
const cloneCount = (seed: string) => /^clone[0-9a-z]{2}x[0-9a-z]{8}$/.test(seed) ? parseInt(seed.slice(5, 7), 36) : undefined;
// how long (seconds, the first 6 letters), and "fo" after that for a blanket fort
const boxSeed = (seconds: number, fort = false) => Math.ceil(seconds).toString(36).padStart(6, "0") + (fort ? "fo" : "") + newSeed().padEnd(10, "0").slice(0, fort ? 8 : 10);
const isFort = (seed: string) => /^0[0-9a-z]{5}fo[0-9a-z]{8}$/.test(seed);
const boxTime = (seed: string) => /^0[0-9a-z]{15}$/.test(seed) ? Math.min(parseInt(seed.slice(0, 6), 36), 86_400) * 1000 || undefined : undefined;
function readEmote(text: string) {
    // a blanket fort is a box in every way, it only looks different
    const fort = /^\s*!emote\s+fort\b/i.test(text);
    if (fort) text = text.replace(/^(\s*!emote\s+)fort\b/i, "$1box");
    const box = text.match(BOX);
    if (box) return { name: "box", friends: [], fort, seconds: Math.min(Math.max(10, +box[2] * { s: 1, m: 60, h: 3600 }[(box[3] ?? "m").toLowerCase() as "s" | "m" | "h"]), 86_400) };
    const many = text.match(CLONES);
    if (many) return { name: "clones", friends: [], fort, seconds: 0, clones: Math.min(Math.max(1, +many[1]), MAX_CLONES) };
    const m = text.replace(/^(\s*!emote\s+)flower\s+off\s*$/i, "$1unflower").replace(/^(\s*!emote\s+)box\s+off\s*$/i, "$1unbox").replace(/^(\s*!emote\s+)box\s+(?:sleep|nap)\s*$/i, "$1boxnap").match(EMOTE);
    const name = m?.[2]?.toLowerCase();
    return m && { fort, name: name === "thinking" ? "think" : name === "stars" || name === "stargazing" ? "stargaze" : name, friends: [...`${m[1]} ${m[3]}`.matchAll(/\d+/g)].map(x => x[0]), seconds: 0 };
}
// passed on like emotes. "snack" is a feed for your own animal, "rage" is angry typing,
// "caught" is getting your hat back, "unflower" is "!emote flower off"
const isPlay = (name?: string) => ["seek", "hide", "throw", "feed", "steal", "trip", "laser", "dizzy", "butterfly", "powerup", "clones", "unflower", "shrink", "grow", "box", "unbox", "knock", "outfit", "photo", "joinbox", "boxnap", "stargaze", "lanterns", "countdown", "fireworks"].includes(name!);
// "!emote letter @friend hi!"
const LETTER = /^\s*!emote\s+letter\b([\s\S]*)$/i;
// "!hide", "!hide 30s", "!hide 5m". And back: "!unhide", "!show" or "!hide off"
// "!dressup" opens the dress-up room, "!dressup oneko-xbjaz..." wears that look
// "!oneko", "!oneko help" or "!help oneko": everything in one list. (Not "!help" alone: that one belongs to bots in servers)
const HELP = /^\s*!(?:oneko(?:\s+help)?|help\s+oneko)\s*$/i;
const DRESSUP = /^\s*!(?:dress-?up|wardrobe)(?:\s+(\S+))?\s*$/i;
// "!emote tank" shows or puts away your aquarium, "!emote tank show" shows it to friends
const TANK = /^\s*!emote\s+(?:tank|aquarium)(?:\s+(show|off|on|edit))?\s*$/i;
// "!emote album": your photos. "!emote plane": you fly over Discord yourself. "!emote plane @friend": a race
const ALBUM = /^\s*!emote\s+(?:album|scrapbook|photos)\s*$/i;
// "!emote golf": alone. "!emote golf @friend" is a game like the others
const GOLF = /^\s*!emote\s+(?:mini\s*)?golf(?:\s+(off))?((?:\s+<@!?\d+>)*)\s*$/i;
const PLANE = /^\s*!emote\s+(?:(?:paper\s*)?(?:air|aero)?plane|fly)(?:\s+race)?((?:\s+<@!?\d+>)*)\s*$/i;
// "!emote tree" puts up a Christmas tree for everyone here, "!emote tree off" puts it away on your screen
const XMAS = /^\s*!emote\s+(?:tree|xmas|christmas)(?:\s+(off|on))?\s*$/i;
const TREE_THINGS = /^\s*!emote\s+(hang|climb|clean|leave|decorate|deco(?=\s*$))\s*$/i;
// "!emote shop", "!emote coins", "!emote pay @friend 20"
const SHOPPING = /^\s*!emote\s+(?:(shop|store)|coins?|money|balance)\s*$/i;
// "!emote envelope @friend 20", "!emote red envelope @friend"
const RED = /^\s*!emote\s+(?:red\s*)?(?:envelopes?|packets?|hongbao)\b([\s\S]*)$/i;
// "!emote revenge @friend": you cleaned up their mess
const REVENGE = /^\s*!emote\s+revenge((?:\s+<@!?\d+>)*)\s*$/i;
// "!emote versions": who has the newest one? "!emote update" gets it
const VERSIONS = /^\s*!(?:emote|oneko)\s+(versions?|update|tutorial|feedback|news|whats?new)\s*$/i;
// "!emote fridge", "!emote eat pizza", "!emote give cake @friend", "!emote sell cookies 20 @friend"
const FOOD = /^\s*!emote\s+(fridge|eat|give|sell)\b(.*)$/i;
// "!emote draw @friend": on their face, while they're asleep. "!emote wash": yours is clean again. "!emote claw": the claw machine
const DRAW = /^\s*!emote\s+(?:draw|doodle)(?:\s+on)?((?:\s+<@!?\d+>)*)\s*$/i;
const WASH = /^\s*!emote\s+wash(?:\s+face)?\s*$/i;
// "!emote presents": the ones you got. "!emote wrap", or with a friend: wrap one
const PRESENTS = /^\s*!emote\s+(presents?|gifts?|wrap)((?:\s+<@!?\d+>)*)\s*$/i;
const CLAW = /^\s*!emote\s+(?:claw(?:\s+machine)?|plush(?:ies?)?)\s*$/i;
const LATER = "That one is for Lunar New Year. It comes out on January 2!";
const PAY = /^\s*!emote\s+pay\b([\s\S]*)$/i;
const UNHIDE = /^\s*!(?:un-?hide|show)\s*$/i;
const HIDE = /^\s*!hide(?:\s+(?:(\d{1,4})\s*(s|m|h)?[a-z]*|(off|stop)))?\s*$/i;
// what you write -> what your animal does
const FEELINGS: [RegExp, EmoteName][] = [
    [/😂|🤣|😭|\b(?:lol+|lmf?ao+|rofl|(?:ha){2,}h?)\b/i, "laugh"],
    [/😢|🥺|\bcrying\b/i, "cry"],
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

// in the settings
const FACES: Record<string, string> = {
    cat: "🐱", dog: "🐶", fox: "🦊", bunny: "🐰", bear: "🐻", mouse: "🐭", goat: "🐐", catboy: "🐱👦", catgirl: "🐱👧", foxboy: "🦊👦", foxgirl: "🦊👧",
    dogboy: "🐶👦", doggirl: "🐶👧", bunnyboy: "🐰👦", bunnygirl: "🐰👧", furry: "🐺", protogen: "🤖",
};

const settings = definePluginSettings({
    // how it looks: all in the dress-up room (these are only where it's saved)
    dressUp: {
        type: OptionType.COMPONENT,
        component: () => React.createElement(Button, { size: "small", onClick: () => wardrobe.show() }, "👗 Open the dress-up room"),
    },
    animal: { type: OptionType.CUSTOM, default: "cat" },
    coat: { type: OptionType.CUSTOM, default: "white" },
    pattern: { type: OptionType.CUSTOM, default: "none" },
    patternColour: { type: OptionType.CUSTOM, default: "auto" },
    wears: { type: OptionType.CUSTOM, default: "none" },
    skin: { type: OptionType.CUSTOM, default: "0" },
    outfit: { type: OptionType.CUSTOM, default: "own" },
    hair: { type: OptionType.CUSTOM, default: "own" },
    face: { type: OptionType.CUSTOM, default: "own" },
    mouth: { type: OptionType.CUSTOM, default: "match" },
    savedLooks: { type: OptionType.CUSTOM, default: [] as Saved[] },
    size: {
        type: OptionType.SLIDER,
        description: "How big all the animals are on your screen (1 = normal, friends have their own setting)",
        markers: [.5, .75, 1, 1.25, 1.5, 2],
        default: 1,
        stickToMarkers: false,
        onChange: (size: number) => cats?.setSize(size),
    },
    multiplayer: {
        type: OptionType.SELECT,
        description: "Whose cats are here. It goes both ways: the friends whose cats you see can also see yours",
        options: [
            { label: "Friends who have the same chat open", value: "chat" },
            { label: "Friends in any chat (who picked this too), and the same chat", value: "anywhere", default: true },
            { label: "Nobody, just my cat (nothing is sent)", value: "off" },
        ],
        onChange: () => refresh(),
    },
    touch: { type: OptionType.BOOLEAN, description: "Animals do something when they touch each other: dogs chase cats, bears hug, mice run", default: true, onChange: (on: boolean) => { if (cats) cats.touching = on; } },
    feelings: { type: OptionType.BOOLEAN, description: "Animals react to what their owner writes (lol, 😭, ❤️...), laugh along with others, and yours jumps when you get pinged. !emote works either way", default: true },
    typing: { type: OptionType.BOOLEAN, description: "Animals get out a tiny keyboard while their owner is typing in the chat you have open. Type a lot faster than you normally do, or in all caps, and it gets angry", default: true },
    newYear: { type: OptionType.BOOLEAN, description: "On New Year's Eve, count down to midnight with fireworks (on your own clock)", default: true },
    updates: {
        type: OptionType.SELECT,
        description: "New versions of these plugins (for the ready-made Windows install). Looks on GitHub, where you got them from",
        options: [{ label: "Tell me, and I click to get it", value: "tell", default: true }, { label: "Get them by itself (used the next time Discord starts)", value: "auto" }, { label: "Don't look for them", value: "off" }],
    },
    // (not shown) which version each friend had the last time you saw them
    moonDay: { type: OptionType.CUSTOM, default: "" },
    // (not shown) how fast you normally type. Just the one number, and only on your computer
    habit: { type: OptionType.CUSTOM, default: newHabit() },
    // (not shown) the tutorial: "" = never started, "started" or "done"
    toured: { type: OptionType.CUSTOM, default: "" },
    grudges: { type: OptionType.CUSTOM, default: [] as string[] },   // (not shown) you cleaned up their mess
    seenNews: { type: OptionType.CUSTOM, default: 0 },   // which version's news you saw last
    versions: { type: OptionType.CUSTOM, default: {} as Record<string, number> },
    voice: { type: OptionType.BOOLEAN, description: "Animals wear headphones while their owner is in a voice chat, and their mouth moves when they talk", default: true, onChange: () => showVoices() },
    bed: {
        type: OptionType.SELECT,
        description: "A bed where animals nap when their owner does nothing for a while",
        options: [["bottom-right", "Bottom right"], ["bottom-left", "Bottom left"], ["top-right", "Top right"], ["top-left", "Top left"], ["", "No bed"]].map(([value, label], i) => ({ value, label, default: i === 0 })),
        onChange: (corner: string) => cats?.setBed(corner),
    },
    games: {
        type: OptionType.SELECT,
        description: "Games (!emote tug, rps or dodge @friend). When friends play with each other:",
        options: [
            { label: "Ask me if I want to watch", value: "ask", default: true },
            { label: "Always show it", value: "watch" },
            { label: "Never show it, I only want to play myself", value: "mine" },
            { label: "No games at all, also say no when someone asks me", value: "off" },
        ],
    },
    dodgeBest: { type: OptionType.CUSTOM, default: 0 },
    planeBest: { type: OptionType.CUSTOM, default: 0 },   // (not shown) the most rings you flew through
    golfBest: { type: OptionType.CUSTOM, default: 0 },   // (not shown) the fewest hits for three holes alone
    raceBest: { type: OptionType.CUSTOM, default: 0 },   // (not shown) your fastest race alone, in tenths of a second
    tank: { type: OptionType.CUSTOM, default: [] as number[] },   // (not shown) the fish in your aquarium
    tankAt: { type: OptionType.CUSTOM, default: null as { x: number; y: number; } | null },   // (not shown) where you dragged it
    tankOpen: { type: OptionType.CUSTOM, default: false },
    // (not shown) what hangs on the Christmas tree you share with your friends, if you put it away, and where you dragged it
    tree: { type: OptionType.CUSTOM, default: "" },
    treeChanges: { type: OptionType.CUSTOM, default: "" },   // what someone changed on it later, and its lights
    treeAway: { type: OptionType.CUSTOM, default: false },
    treeAt: { type: OptionType.CUSTOM, default: null as { x: number; y: number; } | null },
    fishBook: { type: OptionType.CUSTOM, default: {} as Record<string, number> },   // (not shown) how many of each fish you caught   // (not shown) your longest time in the laser game
    // (not shown) your pretend coins, what you bought with them, which of that is at your pond, and how many you got from idle fishing today
    coins: { type: OptionType.CUSTOM, default: START_COINS },
    fridge: { type: OptionType.CUSTOM, default: [] as number[] },   // (not shown) what you baked and saved
    bought: { type: OptionType.CUSTOM, default: [] as string[] },
    plushies: { type: OptionType.CUSTOM, default: {} as Record<string, number> },   // (not shown) how many of each you won
    // (not shown) presents: the ones you got, the ones you gave that are still closed, the ones you opened whose friend doesn't know yet, and the last year it told you they're ready
    gifts: { type: OptionType.CUSTOM, default: [] as Gift[] },
    given: { type: OptionType.CUSTOM, default: [] as { to: string; seed: string; at: number; }[] },
    thanks: { type: OptionType.CUSTOM, default: [] as { to: string; seed: string; }[] },
    unwrapYear: { type: OptionType.CUSTOM, default: 0 },
    scribble: { type: OptionType.CUSTOM, default: null as { by: string; seed: string; seen: number; } | null },   // (not shown) what a friend drew on your face, and when you found out
    pondDecos: { type: OptionType.CUSTOM, default: [] as string[] },
    idleCoins: { type: OptionType.CUSTOM, default: { day: "", n: 0 } },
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
let gaming: SentEmote[] = [];    // the same for games, these go first
let games: Games | undefined;
let hideTimer: number | undefined;
let hiding = false;
/** what you did goes first. The tree and the version can wait a moment */
const nextEmote = () => emoting.splice(Math.max(0, emoting.findIndex(e => e.name !== "tree" && e.name !== "deck" && e.name !== "version")), 1)[0] as SentEmote | undefined;
let emoting: SentEmote[] = [];   // yours, one per update
const petted = new Set<string>();   // friends whose cats you petted, for the next update

const nameOf = (id: string) => {
    const user = UserStore.getUser(id) as any;
    return RelationshipStore.getNickname(id) || user?.globalName || user?.username || "";
};
const isEmote = (name?: string): name is EmoteName => !!name && Object.hasOwn(EMOTES, name);
const isDuo = (name?: string): name is DuoName => DUO_NAMES.includes(name as DuoName);
const isPal = (id: string) => RelationshipStore.isFriend(id) && !RelationshipStore.isBlockedOrIgnored(id);

const myLook = () => lookOf(settings.store.animal, settings.store.coat, settings.store.pattern, settings.store.patternColour, settings.store.wears, +settings.store.skin, settings.store.outfit, settings.store.hair, settings.store.face, settings.store.mouth);
const LOOK_KEYS = ["animal", "coat", "pattern", "patternColour", "wears", "skin", "outfit", "hair", "face", "mouth"] as const;
const aquarium = new Aquarium({
    fish: () => [...(settings.store.tank ?? [])],
    save(fish) { settings.store.tank = fish.slice(0, TANK_SIZE); },
    book: () => ({ ...settings.store.fishBook }),
    at: () => settings.store.tankAt ?? undefined,
    move(at) { settings.store.tankAt = at; },
    showFriends: () => showTank(),
    opened(open) { settings.store.tankOpen = open; },
});
function showTank() {
    if (!settings.store.tank?.length) return showToast({ text: "Your aquarium is empty! Catch some fish first with !emote fish", variant: "default" });
    if (settings.store.multiplayer === "off") return showToast({ text: "Showing it needs multiplayer, and you turned that off in the settings.", variant: "default" });
    doAndTell("tank", [], tankSeed(settings.store.tank));
    showToast({ text: "Your friends here can see your aquarium now!", variant: "success" });
}
// ---------- coins ----------
const purse = () => Math.max(0, Math.floor(settings.store.coins ?? START_COINS) || 0);
function earn(n: number) {
    settings.store.coins = Math.max(0, Math.min(purse() + n, MAX_COINS));
    shop.refresh();
    claw.refresh();
}
const bought = () => settings.store.bought ?? [];
const price = (hat: string) => { const item = itemOf(hat); return item && !bought().includes(hat) ? item.price : undefined; };
const shop: Shop = new Shop({
    coins: purse,
    bought,
    buy(item) {
        if (bought().includes(item.id) || purse() < item.price) return false;
        earn(-item.price);
        settings.store.bought = [...bought(), item.id];
        if (item.section === "Pond" || item.section === "Lights" || isBobber(item.id)) this.use(item, true);
        decorator.refresh();
        return true;
    },
    using: item => item.section === "Hats" ? settings.store.wears === item.id : item.section === "Lights" ? treeChanges()[LIGHTS].kind === lightKind(item.id) : (settings.store.pondDecos ?? []).includes(item.id),
    use(item, on) {
        if (item.section === "Hats") { settings.store.wears = on ? item.id : "none"; showMine(); }
        if (item.section === "Lights") {
            if (on && !cats?.treeUp) putUpTree();
            changeTree(LIGHTS, on ? lightKind(item.id) : 0);
        }
        if (!(item.id in DECOS)) return;
        settings.store.pondDecos = [...(settings.store.pondDecos ?? []).filter(id => id !== item.id && !(isBobber(id) && isBobber(item.id))), ...(on ? [item.id] : [])];
        if (!fishing.open) return;
        cats?.startPond("me", undefined, undefined, myDecos());
        tellPond("pond");
    },
    look: hat => lookOf(settings.store.animal, settings.store.coat, settings.store.pattern, settings.store.patternColour, hat, +settings.store.skin, settings.store.outfit, settings.store.hair, settings.store.face, settings.store.mouth),
});
const myDecos = () => (settings.store.pondDecos ?? []).filter(id => id in DECOS);
/** a fish. By itself it only brings in a bit, and not all day long */
function sellFish(weight: number, idle: boolean) {
    let n = fishCoins(weight);
    if (idle) {
        const day = new Date().toDateString(), today = settings.store.idleCoins?.day === day ? settings.store.idleCoins.n : 0;
        n = Math.min(1, IDLE_A_DAY - today);
        if (n <= 0) return 0;
        settings.store.idleCoins = { day, n: today + n };
    }
    earn(n);
    return n;
}

const decorator: Decorator = new Decorator({
    tree: () => { const tree = cats?.treeUp; return tree && { hung: looksLike(tree, treeChanges()), lights: treeChanges()[LIGHTS].kind }; },
    bought: () => bought(),
    put(spot, kind) {
        const tree = cats?.treeUp;
        if (!tree) return "The tree is gone!";
        if (cats!.treeFalling) return "Uh oh, it's falling over right now!";
        if (cleaning()) return cleaning();
        if (tree.hung[spot]) changeTree(spot, kind); else doAndTell("hang", [], hangSeedAt(tree, spot, kind));
    },
    light(kind) { changeTree(LIGHTS, kind); return undefined; },
    shop: tab => shop.show(tab),
});

// opens Discord's own upload window, so you still decide if it's sent
function sharePhoto(photo: File) {
    const channel = ChannelStore.getChannel(SelectedChannelStore.getChannelId());
    if (channel) UploadHandler.promptToUpload([photo], channel, 0);
    else showToast({ text: "Open a chat first.", variant: "critical" });
}
async function savePhoto(photo: File) {
    if (IS_DISCORD_DESKTOP) DiscordNative.fileManager.saveWithDialog(new Uint8Array(await photo.arrayBuffer()), photo.name);
    else saveFile(photo);
}
// (not in the settings: pictures are too big for that, and those can sync to a server. This stays on your computer)
const ALBUM_KEY = "MultiplayerOneko_album";
const album = new Album({
    load: () => DataStore.get(ALBUM_KEY),
    save: photos => DataStore.set(ALBUM_KEY, photos),
    share: sharePhoto,
    keep: savePhoto,
    tell: text => showToast({ text, variant: "default" }),
});

const flight = new Flight({
    ground: () => [document.getElementById("app-mount"), document.getElementById("vc-cats")],
    best: () => settings.store.planeBest || 0,
    async photo() {   // (only there after a full restart, and not in a browser)
        const jpeg = await Native?.photo?.();
        return jpeg && createImageBitmap(new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }));
    },
    landed(rings) {
        const best = settings.store.planeBest || 0;
        if (rings > best) settings.store.planeBest = rings;
        return `You landed! ${rings} ring${rings === 1 ? "" : "s"}${rings > best ? ", your best yet!" : ""}`;
    },
});

const golf = new Golf({
    chat: () => document.querySelector('[data-list-id="chat-messages"]'),
    look: () => myLook(),
    playing: on => cats?.away("me", on),
    finished(hits, all) {
        if (!all) return "One of them didn't go in. Again?";
        const best = settings.store.golfBest || 0, better = !best || hits < best;
        if (better) settings.store.golfBest = hits;
        earn(3);
        return `${better ? "Your best yet!" : `Your best is ${best}`}  ·  +3 coins`;
    },
});

// ---------- the claw machine ----------
const claw: Claw = new Claw({
    coins: purse, earn,
    have: () => ({ ...settings.store.plushies }),
    save(have) { settings.store.plushies = { ...have }; },
    friend() {
        const all = (cats?.here ?? []).filter(id => id !== "me" && !cats!.sleepingNow(id)), id = all[Math.floor(Math.random() * all.length)];
        return id ? { id, name: nameOf(id), look: cats!.lookOf(id) } : undefined;
    },
    grabbed: friend => { if (cats?.has(friend)) doAndTell("clawed", [friend], newSeed()); },
    hug: plush => doAndTell("plush", [], `${plush}`),
});

// ---------- drawing on faces ----------
const WASHED = 120_000, FADES = 30 * 60_000;   // nobody can draw on you again for 2 minutes, and it wears off by itself
let washedAt = 0;
const drawnLately = new Map<string, number>();
/** can you draw on them? Says why not */
function noDrawing(to: string) {
    if (!cats?.has(to)) return "Their animal isn't on your screen right now.";
    if (!cats.has("me")) return "Your own animal is turned off in the settings, so there's nobody to draw.";
    if (settings.store.multiplayer === "off") return "That needs multiplayer, and you turned that off in the settings.";
    if (!quiet || deaf.has(to) || (settings.store.versions?.[to] ?? 0) < 49) return "They need a newer version of the plugin for that. Time to pressure them!";
    if (cats.inked(to)) return "There's already something on their face!";
    if (Date.now() - (drawnLately.get(to) ?? 0) < WASHED) return "Someone only just drew on them. Give their face a break!";
    if (!cats.sleepingNow(to)) return "They're awake! Wait until they fall asleep...";
    return undefined;
}
const painter = new Painter({
    send(to, drawing) {
        const wrong = noDrawing(to);
        if (wrong) return wrong;
        drawnLately.set(to, Date.now());
        doAndTell("doodle", [to], doodleSeed(drawing));
        return undefined;
    },
});
/** someone drew on you. You don't see it until you're awake */
function drawnOn(by: string, seed: string) {
    if (settings.store.scribble || Date.now() - washedAt < WASHED) {
        // (you still have the other one, or only just washed it off, so theirs has to be right again)
        tellFace();
        return;
    }
    settings.store.scribble = { by, seed, seen: 0 };
}
const myFace = () => { const s = settings.store.scribble; return s ? readDoodle(s.seed) : undefined; };
/** friends who come online later should see it too */
function tellFace() {
    if (!quiet || settings.store.multiplayer === "off") return;
    const s = settings.store.scribble;
    emoting.push({ name: s && myFace() ? "inked" : "washed", with: [], seed: s && myFace() ? s.seed : newSeed() });
}
let faceSeen = new Set<string>();
function tellAboutFace(ids: string[]) {
    const fresh = ids.some(id => !faceSeen.has(id));
    faceSeen = new Set(ids);
    if (fresh && myFace()) tellFace();
}
function wash() {
    if (!settings.store.scribble?.seen) return false;
    settings.store.scribble = null;
    washedAt = Date.now();
    closeMirror?.();
    cats?.ink("me");
    tellFace();
    return true;
}
let faceTimer = 0, closeMirror: (() => void) | undefined;
/** good morning! */
function checkFace() {
    const s = settings.store.scribble, drawing = myFace();
    if (!s) return;
    if (!drawing) { settings.store.scribble = null; return; }
    if (s.seen) {
        if (Date.now() - s.seen > FADES) wash();
        else if (cats?.has("me") && !cats.inked("me")) cats.ink("me", drawing);
        return;
    }
    if (document.hidden || hiding || flight.flying || golf.open || cats?.sleepingNow("me")) return;
    settings.store.scribble = { by: s.by, seed: s.seed, seen: Date.now() };
    cats?.foundInk("me", drawing);
    closeMirror = games?.choose("Look in the mirror...", `${nameOf(s.by) || "Someone"} drew on your face while you were asleep!`, "Wash it off", "Keep it", 60_000, answer => {
        closeMirror = undefined;
        if (answer) wash();
    }, mirror(myLook(), drawing));
}

/** your windows would be in the way */
const clearSky = () => { for (const w of [picker, shop, wardrobe, decorator, album, fridge, claw, painter, gifts]) w.close(); };

const wardrobe = new Wardrobe({
    get: () => Object.fromEntries(LOOK_KEYS.map(k => [k, `${settings.store[k]}`])) as unknown as Look,
    set(key, value) { (settings.store as any)[key] = value; showMine(); },
    icon: kind => FACES[kind] ?? "",
    saved: () => [...(settings.store.savedLooks ?? [])],
    // a copy: what comes out of the settings is wrapped, and with something wrapped back in there Vencord can't save any setting anymore
    save(list) { settings.store.savedLooks = JSON.parse(JSON.stringify(list.slice(0, MAX_SAVED))); },
    copy: text => copyWithToast(text, "Copied the code!"),
    price,
    shop: () => shop.show("Hats"),
});
function feedback() {
    hide(0);
    games?.feedback(text => VencordNative.native.openExternal(feedbackUrl(text, VERSION)), text => copyWithToast(text, "Copied! Send it to whoever gave you this plugin"));
}
let tourTimer = 0;
function tutorial() {
    hide(0);
    settings.store.toured ||= "started";
    games?.guide(steps(), what => { if (what === "dress") wardrobe.show(); else if (!picker.open) picker.toggle(); }, () => { settings.store.toured = "done"; });
}
/** The tutorial for new people (not for everyone who had this before it existed), and once after every update what's new */
function welcome() {
    const s = settings.store, fresh = !s.toured;
    if (s.toured === "done") return showNews();
    const before = s.token || s.coins !== START_COINS || s.animal !== "cat" || s.coat !== "white" || s.outfit !== "own" || Object.keys(s.versions ?? {}).length || s.tree || s.tank?.length;
    if (!s.toured && before) { s.toured = "done"; return showNews(); }
    s.toured = "started";
    if (fresh) s.seenNews = VERSION;   // everything is new to them
    // someone who left the tutorial open last time isn't new: the news first, or they'd never see it
    else if (showNews(() => { if (s.toured !== "done") tutorial(); })) return;
    tourTimer = window.setTimeout(tutorial, 6000);   // Discord may still be loading
}
let newsTimer = 0;
/** true = there is some */
function showNews(then?: () => void) {
    const s = settings.store, news = newsSince(s.seenNews ?? 0);
    if (news.length) newsTimer = window.setTimeout(() => games?.whatsNew(news, () => { s.seenNews = VERSION; then?.(); }), 6000);
    return !!news.length;
}
/** like typing it, but what it says about it comes back instead of going in the chat */
function runCommand(command: string) {
    let said: string | undefined;
    handle(SelectedChannelStore.getChannelId() ?? "", { content: command }, text => { said = text; return { cancel: true }; }, true);
    return said?.replace(/[`*]/g, "");
}
const picker = new EmotePicker({
    friends: () => (cats?.here ?? []).filter(id => id !== "me").map(id => ({ id, name: nameOf(id) || "Someone" })),
    run: runCommand,
    dressUp: () => wardrobe.show(),
    shop: () => shop.show(),
    feedback,
});

// your friends see you sitting there too. They forget it after a while, so it's told again now and then
let pondTimer = 0;
const tellPond = (name: string) => { if (quiet && settings.store.multiplayer !== "off") emoting.push({ name, with: name === "pond" ? cats?.pondWith("me") ?? [] : [], seed: name === "pond" && myDecos().length ? decoSeed(myDecos()) : newSeed() }); };
const fishing = new Fishing({
    begin(host) {
        if (!cats?.startPond("me", undefined, host, myDecos())) return false;
        tellPond("pond");
        clearInterval(pondTimer);
        pondTimer = window.setInterval(() => tellPond("pond"), 60_000);
        return true;
    },
    end() { clearInterval(pondTimer); cats?.endPond("me"); tellPond("unpond"); },
    corner: on => cats?.cornerPond("me", on),
    company: () => (cats?.pondWith("me") ?? []).map(id => nameOf(id) || "a friend"),
    where: () => cats?.pondRect("me"),
    sitting: () => !!cats?.fishing("me"),
    bob: how => cats?.bob("me", how),
    leap: emoji => cats?.leap("me", pixelEmoji(emoji, 32)),
    book: () => ({ ...settings.store.fishBook }),
    caught: book => { settings.store.fishBook = book; aquarium.refresh(); },
    showOff: fish => doAndTell("fish", [], `${fish}`),
    keep: fish => { const ok = aquarium.keep(fish); if (ok) settings.store.tankOpen = true; return ok; },
    earn: sellFish,
    has: gear => bought().includes(gear),
});
const showMine = () => cats?.setMine(settings.store.myCat, myLook());

function showVoices() {
    for (const id of cats?.here ?? []) {
        const userId = id === "me" ? AuthenticationStore.getId() : id;
        cats!.voice(id, settings.store.voice && !!VoiceStateStore.getVoiceStateForUser(userId)?.channelId);
    }
}

// hide and seek. You seek: "seekask", they choose a spot, "hidden" comes back (or "hideno"). You hide: only "hidden"
const hidingPicker = new HidingPicker();
let waitingFor = "", waitTimer = 0;
function stopWaiting() { clearTimeout(waitTimer); waitingFor = ""; }
function hideFrom(seeker: string, title: string, no?: () => void) {
    hidingPicker.choose(title, (spot?: Spot) => {
        if (!spot || !cats?.has(seeker)) return no?.();
        doAndTell("hidden", [seeker], spotSeed(spot));
    });
}
function askedToHide(from: string) {
    const no = () => doAndTell("hideno", [from], newSeed());
    if (hiding || hidingPicker.open || !cats?.has("me") || settings.store.games === "off") return no();
    hideFrom(from, `${nameOf(from) || "A friend"} wants to play hide and seek!`, no);
}

// one emote at a time: what you ask for while yours is still busy with something you (or a friend) asked for waits for its turn.
// (what it does by itself when it's bored doesn't count, that just stops)
const MAX_QUEUE = 5, NOW = ["unbox", "unflower", "laser", "shrink", "grow", "knock"];
let asked = false, queueTimer = 0, queue: { name: string; go: () => void; }[] = [];
const emoteBusy = () => asked && (asked = !!cats?.performing("me"));
function clearQueue() { clearInterval(queueTimer); queueTimer = 0; queue = []; }
function enqueue(name: string, go: () => void) {
    queue.push({ name, go });
    if (!queueTimer) queueTimer = window.setInterval(() => {
        if (!emoteBusy()) queue.shift()?.go();
        if (!queue.length) clearQueue();
    }, 200);
}

/** an emote, a throw or a snack, yours or a friend's */
function perform(whose: string, name: string | undefined, friends: string[], seed: string) {
    if (whose === "me" || friends.includes("me")) asked = true;
    if (name === "throw") cats?.throwToy(whose, seed);
    else if (name === "laser") cats?.startLaser(whose);
    else if (name === "game") { if (whose !== "me") games?.receive(whose, friends, seed); }
    else if (name === "trip") cats?.trip(friends[0] ?? whose, whose, seed);
    else if (name === "tree") { const tree = readTree(seed); if (tree && whose !== "me") gotTree(tree); }
    else if (name === "deck") { if (whose !== "me") gotChanges(seed); }
    else if (name === "hang") cats?.hang(whose, seed);
    else if (name === "climb") cats?.climb(friends[0] ?? whose, seed);
    else if (name === "slip") { if (friends[0]) cats?.trip(whose, friends[0], seed); }   // you ran past them
    else if (name === "dizzy") cats?.dizzy(whose);
    else if (name === "powerup") cats?.powerUp(whose);
    else if (name === "clones") cats?.clones(whose, cloneCount(seed));
    else if (name === "tidyup") cats?.help(whose);
    else if (name === "leaveit") cats?.leaveMess(whose);
    else if (name === "revenge") { if (friends[0]) cats?.tie(whose, friends[0], friends[0] === "me" ? `${nameOf(whose)}'s revenge!` : undefined); }
    else if (name === "doodle") {
        const drawing = readDoodle(seed);
        if (!drawing || !friends[0] || friends[0] === whose) return;
        if (friends[0] === "me") drawnOn(whose, seed);   // (shhh)
        else { drawnLately.set(friends[0], Date.now()); cats?.draw(whose, friends[0], drawing); }
    } else if (name === "inked" || name === "washed") {
        const drawing = name === "inked" ? readDoodle(seed) : undefined;
        if (whose === "me" || name === "inked" && !drawing) return;
        if (name === "washed") drawnLately.set(whose, Date.now());
        if (name === "washed" || !cats?.inked(whose)) cats?.ink(whose, drawing);
    } else if (name === "clawed") { if (friends[0]) cats?.clawed(whose, friends[0]); }
    else if (name === "plush") { const n = /^\d{1,2}$/.test(seed) ? +seed : -1; if (isPlush(n)) cats?.hugPlush(whose, PLUSHIES[n].name, plushArt(n)); }
    else if (name === "shrink" || name === "grow") cats?.shootRay(whose, friends, name === "grow");
    else if (name === "box" || name === "boxed" || name === "unbox") cats?.toggleBox(whose, name === "unbox", boxTime(seed), isFort(seed));
    else if (name === "knock") { if (friends[0]) cats?.knock(whose, friends[0], friends[0] === "me" ? `${nameOf(whose)} knocks!` : undefined); }
    else if (name === "lettergot") { if (friends.includes("me")) arrived(seed); }
    else if (name === "outfit") { if (friends[0]) cats?.together(whose, friends[0], seed); else cats?.work(whose, seed); }
    else if (name === "photo") cats?.photo(whose, friends, seed);
    else if (name === "plane") cats?.paperPlane(whose);
    else if (name === "golf") { if (whose !== "me") cats?.golf(whose); }   // (yours is the ball)
    else if (name === "seekask") { if (whose !== "me" && friends.includes("me")) askedToHide(whose); }
    else if (name === "hideno") { if (whose !== "me" && friends.includes("me") && waitingFor === whose) { stopWaiting(); showToast({ text: `${nameOf(whose) || "Your friend"} can't hide right now`, variant: "default" }); } }
    else if (name === "hidden") {
        const spot = readSpot(seed);
        if (!spot || !friends[0]) return;
        if (friends[0] === "me") { stopWaiting(); showToast({ text: `${nameOf(whose) || "Your friend"} is hiding somewhere on your screen. Find them!`, variant: "default" }); }
        cats?.seek(friends[0], whose, spot);
    } else if (name === "seek") cats?.seek(whose, friends[0] ?? whose);
    else if (name === "joinbox") { if (friends[0]) cats?.joinBox(whose, friends[0]); }
    else if (name === "boxnap") cats?.boxNap(whose);
    else if (name === "stargaze") cats?.stargaze(whose, "stars", 0, readSky(seed));
    else if (name === "version") { if (whose !== "me") gotVersion(whose, seed); }
    else if (name === "lanterns") cats?.lanterns(whose);
    else if (name === "fireworks") cats?.fireworks(whose);
    else if (name === "countdown") cats?.countdown(whose);
    else if (name === "tank") { if (whose !== "me") aquarium.visit(whose, nameOf(whose), readTank(seed)); }
    else if (name === "found") { if (/^\d{1,4}$/.test(seed)) cats?.found(whose, friends[0] ?? whose, +seed); }
    else if (name === "fish") { const fish = /^\d{1,3}$/.test(seed) && fishName(+seed); if (fish) cats?.showFish(whose, fish); }
    else if (name === "unflower") cats?.takeFlower(whose);
    else if (name === "butterfly") cats?.chaseButterfly(whose);
    else if (name === "steal") { if (friends[0]) cats?.steal(whose, friends[0], seed); }
    else if (name === "pond") { if (whose !== "me") cats?.startPond(whose, 600_000, friends[0], readDecos(seed)); }
    else if (name === "pay") { const n = readPay(seed); if (n && friends[0]) cats?.pay(whose, friends[0], n); }
    else if (name === "redpacket") {
        const n = readPay(seed), mine = friends[0] === "me";
        if (!n || !friends[0] || received.has(`${whose} ${seed}`)) return;
        const tell = () => showToast({ text: `${nameOf(whose) || "A friend"} gave you a red envelope with ${coins(n)} in it! You have ${purse()} now`, variant: "success" });
        if (!cats?.redEnvelope(whose, friends[0], n, mine ? tell : undefined) && mine) tell();
    } else if (name === "paid") { if (friends.includes("me")) paid(seed); }
    else if (name === "eatfood") { const f = readFood(seed); if (f) cats?.feed([whose, ...friends], undefined, () => plate(f.food), f.food % 2 > 0); }
    else if (name === "givefood") { const f = readFood(seed); if (f && friends[0]) cats?.hand(whose, friends[0], plate(f.food)); }
    else if (name === "present") { const g = readGift(seed); if (g && friends[0]) cats?.hand(whose, friends[0], presentArt(g.paper), "A present!"); }
    else if (name === "shakebox") { const g = readGift(seed); if (g) cats?.shakePresent(whose, presentArt(g.paper)); }
    else if (name === "unwrap") { const g = readGift(seed); if (g) cats?.unwrapPresent(whose, { box: presentArt(g.paper), open: openPresent(g.paper), lid: presentLid(g.paper), thing: giftArt(g) }, `${giftName(g)}!`); }
    else if (name === "buyfood") { const f = readFood(seed); if (f?.price && friends[0]) { cats?.pay(whose, friends[0], f.price); cats?.hand(friends[0], whose, plate(f.food)); } }
    else if (name === "moonbunny") cats?.moonVisit(whose, whose === "me" ? mooncake : undefined, hatted(whose));
    else if (name === "gold") { if (NOT_GOLD.test(seed)) cats?.ungold(whose); else cats?.gold(whose); }
    else if (name === "melt") cats?.melt(friends[0] ?? whose);
    else if (name === "ufo") cats?.abduct(whose, seed);
    else if (name === "halt") cats?.halt(whose);
    else if (name === "unpond") { if (whose !== "me") cats?.endPond(whose); }
    else if (name === "caught") { if (friends[0]) cats?.caught(whose, friends[0]); }
    else if (name === "snack") cats?.feed([whose]);
    else if (name === "feed") {
        cats?.feed(friends.filter(id => id !== "me"));
        if (friends.includes("me")) cats?.feed(["me"], whose === "me" ? undefined : `A snack from ${nameOf(whose)}`);
    } else if (name === "rage") { if (settings.store.typing) cats?.rage(whose, 5000); }
    else if (isEmote(name) || isDuo(name)) cats?.emote(whose, name, friends, seed);
}

/** yours does it, and friends see it too */
function doAndTell(name: string, friends: string[], seed: string) {
    perform("me", name, friends, seed);
    if (quiet && settings.store.multiplayer !== "off") emoting.push({ name, with: friends, seed });
}

/** busy with another emote: it waits for its turn, and this says so */
function waitForTurn(name: string, go: () => void): string | undefined {
    if (!queue.length && !emoteBusy()) { go(); return; }
    if (queue.length >= MAX_QUEUE) return `${MAX_QUEUE} emotes are already waiting. \`!emote stop\` clears them.`;
    enqueue(name, go);
    return `Up next: ${queue.map(q => q.name).join(", ")}`;
}

// ---------- the Christmas tree ----------
function putUpTree() {
    settings.store.treeAway = false;
    cats?.showTree(readTree(settings.store.tree));
    treeDue = 0;
}
function hangOne() {
    const seed = cats?.nextHang(ownOrnaments(bought()));
    if (seed) doAndTell("hang", [], seed);
    return !!seed;
}
/** yours helps to put everything back after the tree fell over */
function helpClean() {
    if (!cats?.has("me") || cats.tidying === undefined || cats.helps("me")) return false;
    if (fishing.open) fishing.stop();   // (an animal that's fishing can't clean)
    doAndTell("tidyup", [], newSeed());
    return true;
}
function leaveMess() {
    if (cats?.tidying !== "me" || cats.messLeft) return false;
    doAndTell("leaveit", [], newSeed());
    return true;
}
/** your animal knocked it over */
let closeMess: (() => void) | undefined;
function madeMess() {
    closeMess?.();
    closeMess = games?.choose("Oops, you knocked over the tree!", "Do you want to clean it up, or leave it for someone else?", "Clean it up", "Leave it", 24_000, answer => {
        closeMess = undefined;
        if (answer === true) helpClean(); else if (answer === false) leaveMess();
    });
}
/** you did all the work for them: that's worth one revenge. It keeps until you use it */
function cleanedFor(culprit: string) {
    const all = [...settings.store.grudges ?? []];
    settings.store.grudges = [...all.filter(id => id !== culprit), culprit].slice(-50);
    const who = nameOf(culprit) || "Your friend";
    games?.choose(`You cleaned up ${who}'s mess!`, "Do you want revenge? You can also save it for later: !emote revenge", "REVENGE!", "Not now", 30_000, answer => {
        const said = answer && revenge(culprit);
        if (said) showToast({ text: said, variant: "default" });
    });
}
/** says what's wrong, if it can't */
function revenge(who?: string): string | undefined {
    const all = settings.store.grudges ?? [], to = who ?? [...all].reverse().find(id => cats?.has(id));
    if (!cats?.has("me")) return "Your own animal is turned off in the settings, so there's nobody to take revenge.";
    if (!all.length) return "You have nobody to take revenge on. Clean up the tree when someone else knocked it over and left it, and then come back!";
    if (!to || !cats.has(to)) return "Their animal isn't on your screen right now. Your revenge can wait...";
    if (!all.includes(to)) return `${nameOf(to) || "Your friend"} didn't leave you with a mess, so there's nothing to take revenge for. Yet.`;
    if (cats.isTied(to)) return "They're already tied to the tree! Save it for later.";
    if (cats.sleepingNow(to)) return "They're asleep. Revenge is better when they're awake, so save it for later.";
    if (!quiet || deaf.has(to) || (settings.store.versions?.[to] ?? 0) < 48) return "They need a newer version of the plugin to feel your revenge. Time to pressure them!";
    return waitForTurn("revenge", () => {
        if (!cats?.has(to) || cats.sleepingNow(to) || !settings.store.grudges.includes(to)) return;
        settings.store.grudges = settings.store.grudges.filter(id => id !== to);
        doAndTell("revenge", [to], newSeed());
    });
}
/** who has to clean up the tree right now, if anyone */
const cleaning = () => {
    const who = cats?.tidying;
    if (who !== undefined && cats?.messLeft && !cats.helps("me")) return who === "me" ? "You left the mess for someone else. Click the tree if you feel bad about it" : `${who && nameOf(who) || "Someone"} knocked it over and left it like that! Click the tree to clean it up`;
    return who === undefined ? undefined : `${who === "me" ? "Yours" : who && nameOf(who) || "Someone"} has to put everything back on the tree first!${cats?.has("me") && !cats.helps("me") ? " Click the tree to help" : ""}`;
};
// One tree for you, your friends, their friends and so on. No server keeps it: everyone does, and tells their friends what's on theirs.
// Whoever hears something new passes it on, so it reaches everyone, also if they're never online at the same time
let treeSeen = new Set<string>(), treeDue = 0;
const tellSoon = () => { treeDue = Math.min(treeDue, Date.now() + 4000 + Math.random() * 6000); };
function treeChanged(tree: Tree) {
    const seed = treeSeed(tree);
    if (seed === settings.store.tree) return;
    settings.store.tree = seed;
    tellSoon();
    decorator.refresh();
}
// what someone changed on it later travels the same way
const treeChanges = () => loadChanges(settings.store.treeChanges);
function saveTree(all: Change[]) {
    settings.store.treeChanges = saveChanges(all);
    cats?.changeTree(all);
    decorator.refresh();
    shop.redraw();
}
function tellChanges(chunk: number) {
    const seed = changeSeed(treeChanges(), chunk);
    emoting = emoting.filter(e => e.name !== "deck" || e.seed[0] !== `${chunk}`);   // (only the newest, when you try out a lot of things)
    if (seed) emoting.push({ name: "deck", with: [], seed });
}
function changeTree(spot: number, kind: number) {
    const now = treeChanges(), tree = cats?.treeUp;
    if ((spot === LIGHTS || !tree ? now[spot].kind : looksLike(tree, now)[spot]) === kind) return;
    saveTree(change(now, spot, kind));
    if (quiet) tellChanges(chunkOf(spot));
}
function gotChanges(seed: string) {
    const theirs = readChanges(seed);
    if (!theirs) return;
    const mine = treeChanges(), both = mergeChanges(mine, theirs.changes);
    if (saveChanges(both) !== saveChanges(mine)) { saveTree(both); tellSoon(); }
    if (changeSeed(both, theirs.chunk) !== seed) tellSoon();   // they don't have the newest yet
}
function gotTree(theirs: Tree) {
    const mine = readTree(settings.store.tree), both = mine ? mergeTrees(mine, theirs) : theirs;
    // (put away: it isn't on your screen, but it still gets passed on)
    if (settings.store.treeAway) treeChanged(both); else cats?.showTree(both);
    if (treeSeed(both) !== treeSeed(theirs)) tellSoon();   // they don't have everything yet
}
function tellAboutTree(ids: string[]) {
    if (ids.some(id => !treeSeen.has(id))) treeDue = 0;
    treeSeen = new Set(ids);
    const now = Date.now(), tree = readTree(settings.store.tree);
    if (!tree || cats?.treeFalling || !ids.length || !quiet || emoting.length || now < treeDue) return;
    treeDue = now + 300_000;   // and now and then anyway, in case something got lost
    emoting.push({ name: "tree", with: [], seed: treeSeed(tree) });
    for (let n = 0; n < CHUNKS; n++) tellChanges(n);
}

// ---------- versions ----------
const seenSince = new Map<string, number>();   // friends who are here, and since when
let firstLook = 0, toldVersion = 0, saidBehind = false, updateTimer = 0, updated = false;
function tellVersion(ids: string[]) {
    const now = Date.now();
    for (const id of seenSince.keys()) if (!ids.includes(id)) seenSince.delete(id);
    for (const id of ids) if (!seenSince.has(id)) { seenSince.set(id, now); toldVersion = 0; }
    if (!ids.length || !quiet || emoting.length || now - toldVersion < 600_000) return;
    toldVersion = now;
    emoting.push({ name: "version", with: [], seed: versionSeed() });
}
function gotVersion(from: string, seed: string) {
    const v = readVersion(seed);
    if (!v) return;
    if (settings.store.versions?.[from] !== v) settings.store.versions = { ...settings.store.versions, [from]: v };
    if (Date.now() - toldVersion > 30_000) toldVersion = 0;   // they may not have heard yours yet
    if (v <= VERSION || saidBehind || updated) return;
    saidBehind = true;
    showToast({ text: `${nameOf(from) || "A friend"} has a newer MultiplayerOneko (v${v}) than you (v${VERSION})! !emote update gets it`, variant: "default" });
}
function versions() {
    const known = settings.store.versions ?? {}, here = [...seenSince.keys()];
    return versionList([...here, ...Object.keys(known).filter(id => !here.includes(id) && isPal(id))].map((id): FriendVersion => {
        const isHere = seenSince.has(id), fresh = isHere && Date.now() - seenSince.get(id)! < 25_000;
        return { name: nameOf(id) || "Someone", here: isHere, version: known[id], fresh };
    }));
}
const AGAIN = "Run the install command again to update (it's in the README on GitHub), and then fully restart Discord.";
/** quiet: it did this by itself, so only speak up when it worked and our plugins changed */
async function getUpdate(quietly = false, news = true) {
    if (!quietly) showToast({ text: "Downloading the new version...", variant: "default" });
    const wrong = await Native.installUpdate().catch(String);
    if (wrong) { if (!quietly) showToast({ text: `Couldn't update: ${wrong}`, variant: "critical" }); return; }
    updated = true;
    if (!news) return;
    games?.tell("New update installed!", "Restart Discord to use it", "Restart", relaunch);
}
/** asked: you typed !emote update, so it always says something */
async function lookForUpdate(asked = false) {
    const how = settings.store.updates;
    if (!asked && (how === "off" || updated)) return;
    const say = (text: string) => { if (asked) showToast({ text, variant: "default" }); };
    if (updated) return say("The new version is already there. Fully restart Discord to use it!");
    // (an older main half, from before this existed, doesn't have it)
    const found = await Native.checkUpdate?.().catch(() => undefined);
    if (!found || !found.able) return say(AGAIN);
    if (found.error) return say(`Couldn't look for updates: ${found.error}`);
    if (!found.found) return say("You have the newest version!");
    if (asked) return getUpdate();
    if (how === "auto") return getUpdate(true, found.plugins);
    if (found.plugins) games?.tell("There's a new update!", "Want to get it now?", "Get it", () => void getUpdate());
}

// letters you sent that didn't arrive yet, and the ones you got
const letters = new Map<string, { to: string; text: string; timer: number; }>();
const opened = new Set<string>();

/** the server only gives the text to whoever it's for */
function sendLetter(to: string, text: string) {
    const seed = newSeed();
    perform("me", "letter", [to], seed);
    gaming.push({ name: "letter", with: [to], seed, text });
    letters.set(seed, {
        to, text, timer: window.setTimeout(() => {
            letters.delete(seed);
            showToast({ text: `Your letter to ${nameOf(to)} didn't arrive. They probably need to update the plugins. You can try again.`, variant: "critical" });
            games?.write(to, text);   // so it isn't gone
        }, 25_000),
    });
}
function arrived(seed: string) {
    const letter = letters.get(seed);
    if (!letter) return;
    clearTimeout(letter.timer);
    letters.delete(seed);
    showToast({ text: `${nameOf(letter.to)} got your letter!`, variant: "success" });
}
function gotLetter(from: string, seed: string, text: string) {
    gaming.push({ name: "lettergot", with: [from], seed });
    if (opened.has(`${from} ${seed}`)) return;   // sent twice
    opened.add(`${from} ${seed}`);
    games?.letter(from, text.slice(0, MAX_LETTER));
}

// coins you gave that didn't arrive yet. Whoever gets them says so ("paid"), and if nobody does, you get them back
const payments = new Map<string, { to: string; n: number; timer: number; back?: boolean; }>();
const received = new Set<string>();
function pay(to: string, n: number, name: "pay" | "redpacket" = "pay") {
    const seed = paySeed(n, newSeed());
    earn(-n);
    perform("me", name, [to], seed);
    gaming.push({ name, with: [to], seed });
    const p = {
        to, n, back: false, timer: window.setTimeout(() => {
            p.back = true;
            earn(n);
            showToast({ text: `Your ${coins(n)} for ${nameOf(to) || "your friend"} didn't arrive, so you got them back. They may need to update the plugins.`, variant: "critical" });
        }, 40_000),
    };
    payments.set(seed, p);
}
function paid(seed: string) {
    const p = payments.get(seed);
    if (!p) return;
    clearTimeout(p.timer);
    payments.delete(seed);
    if (p.back) earn(-p.n);   // it took a while, but it did arrive
    showToast({ text: `${nameOf(p.to) || "Your friend"} got your ${coins(p.n)}!`, variant: "success" });
}
function gotPaid(from: string, seed: string, wrapped: boolean) {
    const n = readPay(seed);
    if (!n) return;
    gaming.push({ name: "paid", with: [from], seed });
    if (received.has(`${from} ${seed}`)) return;   // sent twice
    received.add(`${from} ${seed}`);
    earn(n);
    if (!wrapped) showToast({ text: `${nameOf(from) || "A friend"} gave you ${coins(n)}! You have ${purse()} now`, variant: "success" });
}

// ---------- the fridge ----------
const foods = () => (settings.store.fridge ?? []).filter(isFood);
function putAway(food: number) { settings.store.fridge = [...foods(), food]; fridge.refresh(); }
function takeOut(food: number) {
    const all = foods(), at = all.indexOf(food);
    if (at < 0) return false;
    all.splice(at, 1);
    settings.store.fridge = all;
    fridge.refresh();
    return true;
}
const GONE = "You don't have that anymore.";
// what you gave or offered, until your friend says they have it ("gotfood", "buyfood") or don't want it ("nofood")
const trades = new Map<string, { to: string; food: number; price?: number; timer: number; back?: boolean; }>();
function trade(to: string, food: number, price?: number) {
    if (settings.store.multiplayer === "off") return "That needs multiplayer, and you turned that off in the settings.";
    if (!cats?.has(to)) return "Their animal isn't on your screen right now.";
    if (!quiet || deaf.has(to) || (settings.store.versions?.[to] ?? 0) < (food >> 1 < BAKED.length ? 40 : 41)) return "They need a newer version of the plugin for that. Time to pressure them!";
    if (price !== undefined && (price < 1 || price > MAX_PAY)) return `You can ask for 1 to ${MAX_PAY} coins.`;
    if (!takeOut(food)) return GONE;
    const seed = foodSeed(food, price ?? 0, newSeed()), name = price === undefined ? "givefood" : "sellfood";
    if (price === undefined) perform("me", name, [to], seed);
    gaming.push({ name, with: [to], seed });
    trades.set(seed, { to, food, price, timer: window.setTimeout(() => comesBack(seed, "didn't answer"), price === undefined ? 40_000 : 75_000) });
}
function comesBack(seed: string, why: string) {
    const t = trades.get(seed);
    if (!t || t.back) return;
    clearTimeout(t.timer);
    t.back = true;
    if (why !== "didn't answer") trades.delete(seed);   // (otherwise the answer may still come)
    putAway(t.food);
    showToast({ text: `${nameOf(t.to) || "Your friend"} ${why}. Your ${foodName(t.food)} is back in your fridge`, variant: "default" });
}
/** they have it. (Also if it took so long that you got it back already) */
function traded(from: string, seed: string) {
    const t = trades.get(seed);
    if (!t || t.to !== from) return;
    clearTimeout(t.timer);
    trades.delete(seed);
    if (t.back && !takeOut(t.food)) return;
    if (t.price) earn(t.price);
    showToast({ text: t.price ? `${nameOf(from) || "Your friend"} bought your ${offerText(t.food, t.price)}!` : `${nameOf(from) || "Your friend"} got your ${foodName(t.food)}!`, variant: "success" });
}
/** a friend gives you something, or wants to sell it. Only for you */
function gotFood(from: string, name: string, seed: string) {
    const f = readFood(seed), who = nameOf(from) || "A friend", tell = (answer: string) => { gaming.push({ name: answer, with: [from], seed }); };
    if (!f) return;
    const again = received.has(`${from} ${seed}`), full = foods().length >= MAX_FRIDGE;
    if (name === "givefood") {
        if (!again && full) return tell("nofood");
        tell("gotfood");
        if (again) return;
        received.add(`${from} ${seed}`);
        putAway(f.food);
        showToast({ text: `${who} gave you ${aFood(f.food)}! It's in your fridge: !emote fridge`, variant: "success" });
    } else if (!again && f.price) {
        received.add(`${from} ${seed}`);
        const asked = !full && games?.deal(`${who} wants to sell you ${aFood(f.food)}`, `For ${coins(f.price)}. You have ${purse()}`, plate(f.food), yes => {
            if (!yes) return tell("nofood");
            if (purse() < f.price) { showToast({ text: `You need ${coins(f.price - purse())} more`, variant: "critical" }); return tell("nofood"); }
            earn(-f.price);
            putAway(f.food);
            perform("me", "buyfood", [from], seed);
            tell("buyfood");
        });
        if (!asked) tell("nofood");
    }
}
function eat(food: number, friends: string[]) {
    if (!cats?.has("me")) return "Your own animal isn't here right now.";
    if (!takeOut(food)) return GONE;
    doAndTell("eatfood", friends.slice(0, 8), foodSeed(food, 0, newSeed()));
}
const fridge: Fridge = new Fridge({
    foods, coins: purse, eat,
    friends: () => (cats?.here ?? []).filter(id => id !== "me").map(id => ({ id, name: nameOf(id) || "Someone" })),
    give: (food, to) => trade(to, food),
    sell: (food, to, price) => trade(to, food, price),
});
/** "eat pizza @friend" and so on. Says what went wrong, or nothing */
function foodCommand(what: string, rest: string) {
    if (what === "fridge") { hide(0); fridge.show(); return; }
    const to = [...rest.matchAll(/<@!?(\d+)>/g)].map(m => m[1]).filter(id => id !== AuthenticationStore.getId()), words = rest.replace(/<@!?\d+>/g, " ");
    const dish = DISHES.findIndex(d => new RegExp(`\\b${d.replace(/s$/, "s?")}\\b`, "i").test(words)), fancy = /\bbeautiful\b/i.test(words);
    // the beautiful ones are for when you ask for them, or when it's all you have
    const all = foods().filter(f => (dish < 0 || f >> 1 === dish) && (!fancy || f % 2)).sort((a, b) => a % 2 - b % 2), food = all[0];
    if (food === undefined) return dish < 0 && !fancy ? "Your fridge is empty. Bake something first: `!emote bake @friend`" : "You don't have that in your fridge. `!emote fridge` shows what you have";
    if (what === "eat") {
        if (to.some(id => !cats?.has(id))) return "Their animal isn't on your screen right now.";
        return eat(food, to);
    }
    if (to.length !== 1) return `To who? Like this: \`!emote ${what} ${DISHES[food >> 1]}${what === "sell" ? " 20" : ""} @friend\``;
    if (what === "give") return trade(to[0], food);
    const n = words.match(/\b\d{1,7}\b/)?.[0];
    const wrong = trade(to[0], food, n ? +n : worth(food));
    return wrong ?? `Asking ${nameOf(to[0]) || "them"} if they want your ${offerText(food, n ? +n : worth(food))}...`;
}

// ---------- presents ----------
// (every time a copy: something from the settings can't go back in there as it is)
const myGifts = () => (settings.store.gifts ?? []).filter(g => g && readGift(g.seed)).map(({ from, seed, at, shook }): Gift => ({ from, seed, at, shook }));
const given = () => (settings.store.given ?? []).map(({ to, seed, at }) => ({ to, seed, at }));
const thanks = () => (settings.store.thanks ?? []).map(({ to, seed }) => ({ to, seed }));
/** the ones under the tree on your screen */
function showPile() {
    cats?.showPresents(myGifts().map(g => ({ art: presentArt(readGift(g.seed)!.paper), ready: isReady(g), from: nameOf(g.from) || "a friend" })));
    gifts.refresh();
}
function saveGifts(list: Gift[]) { settings.store.gifts = list; showPile(); }

const itsYours = (kind: Inside["kind"], n: number) => kind === "p" ? settings.store.plushies?.[n] ?? 0 : foods().filter(f => f === n).length;
/** the ones you can give away. One of every fish stays, so it's still in your fish book */
const spareFish = (n: number) => { const have = settings.store.fishBook?.[bookKey(n)] ?? 0, swimming = (settings.store.tank ?? []).filter(f => Math.floor(f / 16) === n).length; return have - Math.max(1, swimming); };
/** takes it out of your stuff to wrap it. False if you don't have it (anymore) */
function takeGift({ kind, n }: Inside) {
    if (kind === "e") return takeOut(n);
    if (kind === "h") {
        const { price } = itemOf(HATS[n])!;
        if (purse() < price) return false;
        earn(-price);
    } else if (kind === "p") {
        if (!itsYours(kind, n)) return false;
        const { [n]: many, ...rest } = { ...settings.store.plushies };
        settings.store.plushies = many > 1 ? { ...rest, [n]: many - 1 } : rest;
    } else {
        if (spareFish(n) < 1) return false;
        settings.store.fishBook = { ...settings.store.fishBook, [bookKey(n)]: settings.store.fishBook[bookKey(n)] - 1 };
        aquarium.refresh();
    }
    return true;
}
/** back in your stuff */
function giveBack({ kind, n }: Inside) {
    if (kind === "h") earn(itemOf(HATS[n])!.price);
    else if (kind === "e") putAway(n);
    else keepGift({ kind, n });
}
function keepGift({ kind, n }: Inside) {
    if (kind === "p") settings.store.plushies = { ...settings.store.plushies, [n]: (settings.store.plushies?.[n] ?? 0) + 1 };
    if (kind === "f") { settings.store.fishBook = { ...settings.store.fishBook, [bookKey(n)]: (settings.store.fishBook?.[bookKey(n)] ?? 0) + 1 }; aquarium.refresh(); }
}
// what you gave, until your friend says they have it ("gotpresent") or have no room ("nopresent")
const wrappedUp = new Map<string, { to: string; inside: Inside; timer: number; back?: boolean; }>();
function givePresent(inside: Inside, paper: number, to: string) {
    if (settings.store.multiplayer === "off") return "That needs multiplayer, and you turned that off in the settings.";
    if (!cats?.has(to)) return "Their animal isn't on your screen right now.";
    if (!quiet || deaf.has(to) || (settings.store.versions?.[to] ?? 0) < 50) return "They need a newer version of the plugin for that. Time to pressure them!";
    if (inside.kind === "h" && purse() < itemOf(HATS[inside.n])!.price) return `You need ${coins(itemOf(HATS[inside.n])!.price - purse())} more. Go fishing, bake something or win a game!`;
    if (!takeGift(inside)) return GONE;
    const seed = giftSeed(inside, paper, newSeed());
    perform("me", "present", [to], seed);
    gaming.push({ name: "present", with: [to], seed });
    wrappedUp.set(seed, { to, inside, timer: window.setTimeout(() => presentBack(seed, "didn't answer"), 75_000) });
    gifts.refresh();
}
function presentBack(seed: string, why: string) {
    const w = wrappedUp.get(seed);
    if (!w || w.back) return;
    clearTimeout(w.timer);
    w.back = true;
    if (why !== "didn't answer") wrappedUp.delete(seed);   // (otherwise the answer may still come)
    giveBack(w.inside);
    showToast({ text: `${nameOf(w.to) || "Your friend"} ${why}, so you got your present back`, variant: "default" });
    gifts.refresh();
}
function presentArrived(from: string, seed: string) {
    const w = wrappedUp.get(seed);
    if (!w || w.to !== from) return;
    clearTimeout(w.timer);
    wrappedUp.delete(seed);
    if (w.back) takeGift(w.inside);   // it took a while, but it did arrive
    settings.store.given = [...given().filter(g => Date.now() - g.at < 60 * 86_400_000), { to: from, seed, at: Date.now() }].slice(-100);
    showToast({ text: `${nameOf(from) || "Your friend"} got your present!`, variant: "success" });
    gifts.refresh();
}
function gotPresent(from: string, seed: string) {
    if (!readGift(seed)) return;
    const tell = (name: string) => { gaming.push({ name, with: [from], seed }); }, all = myGifts();
    if (received.has(`${from} ${seed}`) || all.some(g => g.from === from && g.seed === seed)) return tell("gotpresent");   // sent twice
    if (all.length >= MAX_GIFTS) return tell("nopresent");
    received.add(`${from} ${seed}`);
    tell("gotpresent");
    const gift: Gift = { from, seed, at: Date.now(), shook: 0 };
    saveGifts([...all, gift]);
    showToast({ text: `${nameOf(from) || "A friend"} gave you a present! ${isReady(gift) ? "Open it" : "You can open it on December 25, and shake it until then"}: !emote presents`, variant: "success" });
}
let shookAt = 0;
function shakeGift(gift: Gift) {
    const inside = readGift(gift.seed), all = myGifts(), mine = all.find(g => g.seed === gift.seed && g.from === gift.from);
    if (!inside || !mine) return GONE;
    const said = shakeHint(inside, mine.shook);
    mine.shook++;
    settings.store.gifts = all;
    // (your friends don't have to see every single one)
    if (Date.now() - shookAt > 6000) { shookAt = Date.now(); doAndTell("shakebox", [gift.from].filter(id => cats?.has(id)), gift.seed); }
    return said;
}
function openGift(gift: Gift) {
    const inside = readGift(gift.seed), all = myGifts();
    if (!inside || !all.some(g => g.seed === gift.seed && g.from === gift.from)) return GONE;
    if (!isReady(gift)) return "No peeking! It opens on December 25";
    const from = nameOf(gift.from) || "a friend";
    let more = "";
    if (inside.kind === "e") {
        if (foods().length >= MAX_FRIDGE) return "It smells like food, but your fridge is full! Eat something first";
        putAway(inside.n);
        more = "It's in your fridge";
    } else if (inside.kind === "h") {
        const hat = itemOf(HATS[inside.n])!;
        if (bought().includes(hat.id)) { earn(hat.price); more = `You already have that one, so you got ${coins(hat.price)} for it`; } else { settings.store.bought = [...bought(), hat.id]; more = "You can wear it now, in !dressup"; }
    } else { keepGift(inside); more = inside.kind === "p" ? "You can hug it at the claw machine" : "It fits in your aquarium"; }
    saveGifts(all.filter(g => g.seed !== gift.seed || g.from !== gift.from));
    settings.store.thanks = [...thanks(), { to: gift.from, seed: gift.seed }].slice(-50);
    doAndTell("unwrap", [gift.from].filter(id => cats?.has(id)), gift.seed);
    tellThanks(cats?.here ?? []);
    const what = aGift(inside);
    return `${from} gave you: ${what}! ${more}`;
}
/** whoever gave it hears that you opened it. Also if they only come online days later */
const thankedAt = new Map<string, number>();
function tellThanks(ids: string[]) {
    if (!quiet || settings.store.multiplayer === "off") return;
    for (const { to, seed } of settings.store.thanks ?? []) {
        if (!ids.includes(to) || Date.now() - (thankedAt.get(seed) ?? 0) < 90_000) continue;
        thankedAt.set(seed, Date.now());
        gaming.push({ name: "unwrapped", with: [to], seed });
    }
}
function wasUnwrapped(from: string, seed: string) {
    gaming.push({ name: "thanked", with: [from], seed });
    const all = given(), inside = readGift(seed);
    if (!inside || !all.some(g => g.to === from && g.seed === seed)) return;   // you know that already
    settings.store.given = all.filter(g => g.to !== from || g.seed !== seed);
    showToast({ text: `${nameOf(from) || "Your friend"} opened your present: ${aGift(inside)}!`, variant: "success" });
    gifts.refresh();
}
function thanked(from: string, seed: string) { settings.store.thanks = thanks().filter(t => t.to !== from || t.seed !== seed); }
const gifts: Gifts = new Gifts({
    gifts: myGifts, coins: purse,
    given: () => given().map(g => nameOf(g.to) || "a friend"),
    friends: () => (cats?.here ?? []).filter(id => id !== "me").map(id => ({ id, name: nameOf(id) || "Someone" })),
    name: id => nameOf(id) || "a friend",
    have: kind => kind === "p" ? PLUSHIES.map((_, n) => ({ n, many: itsYours(kind, n) })) : kind === "f" ? FISH.map((_, n) => ({ n, many: spareFish(n) })) : [...new Set(foods())].sort((a, b) => a - b).map(n => ({ n, many: itsYours("e", n) })),
    shake: shakeGift, open: openGift, give: givePresent,
});
/** it's the 25th! Once a year, and only for presents that had to wait */
let pileReady = -1;
function checkPresents() {
    const all = myGifts(), ready = all.filter(g => isReady(g)), waited = ready.filter(g => opensAt(g.at) > g.at).length, year = new Date().getFullYear();
    if (ready.length !== pileReady) { pileReady = ready.length; showPile(); }
    if (!waited || settings.store.unwrapYear === year || document.hidden || hiding || flight.flying || golf.open || gifts.open || !games) return;
    settings.store.unwrapYear = year;
    games.choose("Merry Christmas!", waited > 1 ? `Your ${waited} presents are ready to open!` : "Your present is ready to open!", waited > 1 ? "Open them!" : "Open it!", "Later", 600_000, yes => { if (yes) gifts.show(); }, presentArt(readGift(ready[0].seed)!.paper));
}

/** hides everything on your screen for this many ms. 0 = show it again */
function hide(ms: number) {
    clearTimeout(hideTimer);
    hiding = ms > 0;
    cats?.hide(ms > 0);
    games?.hide(ms > 0);
    aquarium.hide(ms > 0);
    if (ms) { flight.stop(); golf.stop(); album.close(); fishing.stop(); picker.close(); fridge.close(); claw.close(); painter.close(); gifts.close(); clearQueue(); hidingPicker.close(); }
    if (ms) hideTimer = window.setTimeout(() => hide(0), ms);
}

// whoever comes later has to hear about your box too. New friends right away, and everyone now and then, in case someone reloaded
let seenBy = new Set<string>(), toldBox = 0;
function tellAboutBox(ids: string[]) {
    const fresh = ids.some(id => !seenBy.has(id)), left = cats?.boxOf("me") ?? 0, now = Date.now();
    seenBy = new Set(ids);
    if (!ids.length || !quiet || emoting.length) { if (fresh) toldBox = 0; return; }   // next time
    if (!fresh && now - toldBox < 20_000) return;
    // the first time without one: you may have reloaded while you were in it
    if (left) emoting.push({ name: "boxed", with: [], seed: boxSeed(left / 1000, cats?.fortOf("me")) });
    else if (!toldBox) emoting.push({ name: "unbox", with: [], seed: newSeed() });
    toldBox = now;
}

const newSeed = () => Math.random().toString(36).slice(2, 12) || "0";

async function leave() {
    if (!sent) return;
    sent = false;
    const userId = AuthenticationStore.getId();
    if (userId && myToken()) await Native.sync(settings.store.serverUrl, { userId, token: myToken(), x: 0, y: 0, coat: "white", leave: true }).catch(() => { });
}

const first = (e: SentEmote) => e.name === "game" || e.name === "pay" || e.name === "redpacket" || e.name === "paid" || e.name.startsWith("letter") || /^(?:(?:give|got|sell|buy|no)food|(?:got|no)?present|unwrapped|thanked)$/.test(e.name);   // these can't get lost
const again = (e: SentEmote) => { (first(e) ? gaming : emoting).unshift(e); };

async function update(current: number) {
    const { multiplayer, serverUrl, names } = settings.store;
    const coat = myLook();
    const userId = AuthenticationStore.getId();
    if (!cats || !userId || !serverUrl || multiplayer === "off") {
        cats?.setFriends([]);
        leave();
        return;   // refresh() starts it again
    }
    let wait = ALONE, emote: SentEmote | undefined;
    try {
        const { x, y } = cats.mouse;
        const withRooms = sendRooms;
        sendRooms = false;
        const rooms = withRooms ? await myRooms(userId) : undefined;
        if (current !== run) return;
        const pets = [...petted].slice(0, 10);
        petted.clear();
        emote = gaming.shift() ?? nextEmote();
        const res = await Native.sync(serverUrl, { userId, token: myToken() || undefined, x, y, coat, rooms, pets, emote });
        if (res.token) saveToken(res.token);
        if (current !== run || !cats) return;
        if (res.status === 200) {
            sent = true;
            if (res.needRooms) { sendRooms = true; if (emote) again(emote); wait = 200; }
            else {
                const here = res.cats.filter(c => isPal(c.id));
                cats.setFriends(here.map(c => ({ ...c, name: names ? nameOf(c.id) : "" })));
                showVoices();
                cats.sleepMine(res.asleep);
                for (const id of res.pets.filter(isPal)) cats.pet("me", `${nameOf(id)} pets your cat`);
                quiet = !!res.emotes;
                deaf.clear();
                for (const c of here) if (!c.hears) deaf.add(c.id);
                tellAboutBox(here.map(c => c.id));
                tellAboutTree(here.map(c => c.id));
                tellVersion(here.map(c => c.id));
                tellAboutFace(here.map(c => c.id));
                tellThanks(here.map(c => c.id));
                for (const e of res.emotes ?? []) if (isPal(e.id)) {
                    perform(e.id, e.name, e.with.map(id => id === userId ? "me" : id), e.seed);
                    if (e.name === "letter" && e.with.includes(userId) && typeof e.text === "string" && e.text) gotLetter(e.id, e.seed, e.text);
                    if ((e.name === "pay" || e.name === "redpacket") && e.with.includes(userId)) gotPaid(e.id, e.seed, e.name === "redpacket");
                    if (!e.with.includes(userId)) continue;
                    if (e.name === "givefood" || e.name === "sellfood") gotFood(e.id, e.name, e.seed);
                    if (e.name === "present") gotPresent(e.id, e.seed);
                    if (e.name === "gotpresent") presentArrived(e.id, e.seed);
                    if (e.name === "nopresent" && wrappedUp.get(e.seed)?.to === e.id) presentBack(e.seed, "has no room for more presents");
                    if (e.name === "unwrapped") wasUnwrapped(e.id, e.seed);
                    if (e.name === "thanked") thanked(e.id, e.seed);
                    if (e.name === "gotfood" || e.name === "buyfood") traded(e.id, e.seed);
                    if (e.name === "nofood" && trades.get(e.seed)?.to === e.id) comesBack(e.seed, trades.get(e.seed)!.price ? "doesn't want to buy it" : "has a full fridge");
                }
                wait = res.asleep ? ASLEEP : here.length ? TOGETHER : ALONE;
            }
        } else {
            if (withRooms) sendRooms = true;
            if (res.status === 429 && emote) again(emote);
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
        if (emote && first(emote)) again(emote);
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

const pace = new Pace(newHabit());
let caps = 0;                // capitals in a row
let toldAngry = 0;

// you're typing: your animal hits a key too. Which key it was doesn't matter, except that Enter means it's sent
// psst, these are secrets, so they aren't in the README or the help
const KONAMI = "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a".split(" ");
let konami = 0, ufoTimer = 0, giftTimer = 0;
/** the code again, or !emote stop: not gold anymore */
const NOT_GOLD = /^off[0-9a-z]{8}x$/;
const noGold = () => doAndTell("gold", [], `off${Date.now().toString(36).slice(-8).padStart(8, "0")}x`);
function onSecret(e: KeyboardEvent) {
    if (e.repeat || !e.key) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konami = key === KONAMI[konami] ? konami + 1 : key === "ArrowUp" ? konami === 2 ? 2 : 1 : 0;
    if (konami < KONAMI.length) return;
    konami = 0;
    if (cats?.has("me") && !hiding) cats.isGold("me") ? noGold() : doAndTell("gold", [], newSeed());
}
/** New Year's Eve, midnight on your own clock. Checked every minute, and then it starts exactly on time */
let midnightTimer = 0;
function awaitMidnight() {
    const at = nextNewYear(), left = at - Date.now();
    if (midnightTimer || left > 90_000 || !settings.store.newYear) return;
    midnightTimer = window.setTimeout(() => {
        midnightTimer = 0;
        if (!settings.store.newYear || hiding || cats?.countdown(undefined, at)) return;
        midnightTimer = window.setTimeout(() => {   // nobody's awake
            midnightTimer = 0;
            showToast({ text: `Happy New Year ${new Date(at).getFullYear()}!`, variant: "success" });
        }, Math.max(0, at - Date.now()));
    }, Math.max(0, left - 15_000));
}
const starsOf = (id: string) => {
    const user = UserStore.getUser(id === "me" ? AuthenticationStore.getId() : id) as any;
    return starsFor(user?.username, user?.globalName);
};
const hatted = (id: string) => (starsOf(id) & 1) > 0;
/** one a day, and a special one when the real moon is full */
function mooncake() {
    const day = new Date().toDateString();
    if (settings.store.moonDay === day) return showToast({ text: "The moon bunny only has one mooncake a day. It just came to say hi!", variant: "default" });
    if (foods().length >= MAX_FRIDGE) return showToast({ text: "The moon bunny has something for you, but your fridge is full!", variant: "default" });
    settings.store.moonDay = day;
    const food = foodOf(DISHES.indexOf("mooncake"), fullMoon() ? 2 : 1);
    putAway(food);
    showToast({ text: hatted("me") ? `*tips fedora* ${aFood(food)[0].toUpperCase()}${aFood(food).slice(1)} for Tari, from the moon! It's in your fridge` : `The moon bunny gave you ${aFood(food)}! It's in your fridge`, variant: "success" });
}
/** once every 10 hours or so */
function maybeUfo() {
    if (Math.random() > 1 / 600 || hiding || document.hidden || !cats?.has("me") || cats.performing("me")) return;
    doAndTell("ufo", [], newSeed());
}

function onKey(e: KeyboardEvent) {
    if (!settings.store.typing || e.metaKey || e.ctrlKey || !(e.target as Element)?.closest?.("[class*=channelTextArea]")) return;
    const send = e.key === "Enter" && !e.shiftKey, now = Date.now();
    cats?.typing("me", send ? 0 : 2500);
    cats?.key();
    if (send) {
        caps = 0;
        pace.clear();
        if (settings.store.habit?.n !== pace.habit.n) settings.store.habit = { ...pace.habit };
        return;
    }
    if (e.repeat || e.altKey) return;   // holding a key isn't fast typing
    if (/^\p{L}$/u.test(e.key)) caps = e.key !== e.key.toLowerCase() ? caps + 1 : 0;
    if (e.key.length !== 1) return;
    if (!pace.tap(now) && caps < 8) return;   // a lot faster than you normally type, or 8 capitals in a row
    cats?.rage("me", 1500);
    if (now - toldAngry < 4000 || !quiet || settings.store.multiplayer === "off") return;
    toldAngry = now;
    if (!emoting.length) emoting.push({ name: "rage", with: [], seed: newSeed() });
}

// minimizing and coming back both change focus: check right away instead of at the next update
const wakeUp = () => refresh();

/** what you typed, or a button in the emote window (gui). Nothing back = it's a normal message */
function handle(channelId: string, msg: { content: string; }, say: (text: string) => { cancel: boolean; }, gui = false): { cancel: boolean; } | undefined {
    if (EMOTES_WINDOW.test(msg.content)) { hide(0); picker.toggle(); return { cancel: true }; }
    if (STOP.test(msg.content)) {
        const gold = cats?.isGold?.("me"), was = queue.length || cats?.performing("me") || gold;
        clearQueue();
        if (gold) noGold();
        asked = false;
        doAndTell("halt", [], newSeed());
        return was ? { cancel: true } : say("It isn't doing anything right now.");
    }
    const pond = msg.content.match(FISHING);
    if (pond) {
        const how = pond[1]?.toLowerCase();
        if (how === "off" || !how && fishing.open) { fishing.stop(); return { cancel: true }; }
        if (!cats?.has("me")) return say("Your own animal is turned off in the settings, so there's nobody to fish.");
        hide(0);
        golf.stop();
        fishing.start(how === "idle");
        return { cancel: true };
    }
    if (HELP.test(msg.content)) return say([
        "**🐱 MultiplayerOneko: all the commands** (only you see this, and none of these go out as a message)",
        "**`!dressup`**: the dress-up room. Animal, colour, pattern, clothes, hair, face, skin and hat, with a preview",
        "**`!dressup oneko-...`**: wear a look code a friend sent you. Your own code and saved looks are in `!dressup` → Codes",
        "**`!emotes`**, or **Ctrl-click your animal** (Cmd-click works too): a window with buttons for all of it",
        "**`!emote`**: the list of everything your animal can do. Like `!emote dance`, `!emote hug @friend`, `!emote outfit`, `!emote photo`, `!emote box 20m`",
        "**`!emote letter @friend hi`**: your animal brings them a letter only they can open",
        "**`!emote sprint @friend`**, **`!emote fish`**, **`!emote seek @friend`**: a race you mash, fishing, and hide and seek. `!emote` has the other games",
        "**`!emote tank`**: your aquarium. `!emote tank edit` lets you choose which of your fish swim in it. `!emote tank show` shows it to friends",
        "**`!emote tree`**: one Christmas tree for your whole friend group. `!emote decorate` (or right-click it) changes what hangs on it and its lights",
        "**`!emote shop`**: spend your pretend coins on hats, ornaments, lights for the tree, bobbers and things for your pond. You get coins for fishing, baking and games. `!emote coins` says how many you have, `!emote pay @friend 20` gives some away",
        "**`!emote album`**: your photo booth pictures, with stickers. **`!emote plane`**: fly over Discord as a paper airplane",
        "**`!emote golf`**: mini golf on the chat you have open, alone or with `@friend`",
        "**`!emote fridge`**: what you baked and saved. `!emote eat pizza` (alone or with `@friend`), `!emote give cake @friend`, `!emote sell cookies 20 @friend`",
        "**`!emote claw`**: the claw machine, with 16 plushies to collect. **`!emote draw @friend`**: draw on their face while they're asleep. `!emote wash` washes yours",
        "**`!emote wrap @friend`**: wrap a present for them. **`!emote presents`**: the ones you got. In December they open on the 25th, but you can shake them",
        "**`!emote countdown`**, **`!emote fireworks`**: for New Year's",
        ...!lunarTime() ? [] : ["**`!emote dragon @friend`**, **`!emote envelope @friend 20`**, **`!emote lanterns`**: for Lunar New Year"],
        "**`!emote versions`**: which version you and your friends have. **`!emote update`** gets the newest one, and **`!emote news`** says what it added",
        "**`!emote feedback`**: tell us an idea or what's broken. **`!emote tutorial`**: the little tour again",
        "**`!pet @friend`**: gives their animal hearts",
        "**`!hide 1m`** / **`!unhide`**: hides all the animals for a while, only on your screen",
        "Rub your mouse on any animal to pet it. Size, multiplayer, games and the rest are in the plugin's settings.",
    ].join("\n"));
    const about = msg.content.match(VERSIONS)?.[1].toLowerCase();
    if (about === "update") { void lookForUpdate(true); return { cancel: true }; }
    if (about === "tutorial") { tutorial(); return { cancel: true }; }
    if (about && /new/.test(about)) { hide(0); games?.whatsNew(NEWS.slice(0, 3), () => { settings.store.seenNews = VERSION; }); return { cancel: true }; }
    if (about === "feedback") { feedback(); return { cancel: true }; }
    if (about) return say(versions());
    if (ALBUM.test(msg.content)) { hide(0); void album.show(); return { cancel: true }; }
    const plane = msg.content.match(PLANE);
    const angry = msg.content.match(REVENGE);
    if (angry) {
        const said = revenge(angry[1].match(/\d+/)?.[0]);
        return said ? say(said) : { cancel: true };
    }
    if (plane?.[1].trim()) msg = { content: `!emote planerace${plane[1]}` };   // (the rest is the same as for every game)
    else if (plane) {
        if (flight.flying) return { cancel: true };
        if (games?.busy) return say("Finish the other game first!");
        hide(0);
        clearSky();
        golf.stop();
        doAndTell("plane", [], newSeed());
        flight.start();
        return { cancel: true };
    }
    const golfing = msg.content.match(GOLF);
    if (golfing?.[1]) { golf.stop(); return { cancel: true }; }
    if (golfing?.[2].trim()) msg = { content: `!emote golf${golfing[2]}` };   // (the rest is the same as for every game)
    else if (golfing) {
        if (golf.open) return { cancel: true };
        if (games?.busy) return say("Finish the other game first!");
        if (!cats?.has("me")) return say("Your own animal is turned off in the settings, so there's no ball to play with.");
        hide(0);
        clearSky();
        fishing.stop();
        doAndTell("golf", [], newSeed());
        golf.start();
        return { cancel: true };
    }
    const present = msg.content.match(PRESENTS);
    if (present) {
        const to = present[2].match(/\d+/)?.[0], wrap = !!to || present[1].toLowerCase() === "wrap";
        if (to === AuthenticationStore.getId()) return say("A present for yourself? Treat yourself in `!emote shop`!");
        if (to && !cats?.has(to)) return say("Their animal isn't on your screen right now.");
        hide(0);
        gifts.show(wrap ? "wrap" : "yours", to);
        return { cancel: true };
    }
    if (CLAW.test(msg.content)) { hide(0); claw.show(); return { cancel: true }; }
    if (WASH.test(msg.content)) return wash() ? { cancel: true } : say("Your face is already clean!");
    const drawing = msg.content.match(DRAW);
    if (drawing) {
        const to = drawing[1].match(/\d+/)?.[0];
        if (!to || to === AuthenticationStore.getId()) return say("On who? Like this: `!emote draw @friend`, while they're asleep");
        const wrong = noDrawing(to);
        if (wrong) return say(wrong);
        hide(0);
        painter.show(to, nameOf(to), cats!.lookOf(to));
        return { cancel: true };
    }
    const tankCmd = msg.content.match(TANK);
    if (tankCmd) {
        const what = tankCmd[1]?.toLowerCase();
        if (what === "show") { showTank(); return { cancel: true }; }
        if (what === "edit") { settings.store.tankOpen = true; hide(0); aquarium.edit(true); return { cancel: true }; }
        const open = what === "on" || what !== "off" && !aquarium.open;
        settings.store.tankOpen = open;
        if (open) { hide(0); aquarium.show(); } else aquarium.close();
        return { cancel: true };
    }
    const xmas = msg.content.match(XMAS);
    if (xmas) {
        if (xmas[1]?.toLowerCase() === "off") {
            settings.store.treeAway = true;
            cats?.hideTree();
            decorator.close();
            return { cancel: true };
        }
        hide(0);
        putUpTree();
        return { cancel: true };
    }
    const thing = msg.content.match(TREE_THINGS)?.[1].toLowerCase();
    if (thing) {
        if (thing.startsWith("deco") && cats) {
            if (!cats.treeUp) putUpTree();
            hide(0);
            decorator.show();
            return { cancel: true };
        }
        if (!cats?.treeUp) return say("There's no Christmas tree yet. Put one up with `!emote tree`!");
        if (cats.treeFalling) return say("Uh oh, it's falling over right now!");
        if (thing === "clean") {
            if (!cats.has("me")) return say("Your own animal is turned off in the settings, so there's nobody to help.");
            return helpClean() ? { cancel: true } : say(cats.helps("me") ? "Yours is already cleaning up!" : "Nothing to clean up. The tree is still standing!");
        }
        if (thing === "leave") return leaveMess() ? (closeMess?.(), { cancel: true }) : say(cats.messLeft && cats.tidying === "me" ? "You already left it. So mean!" : "It isn't your mess!");
        if (thing === "hang") return hangOne() ? { cancel: true } : say(cleaning() ?? "The tree is full! Change it with `!emote decorate`, and hope that it stays up...");
        if (cleaning()) return say(cleaning()!);
        if (!cats.has("me")) return say("Your own animal is turned off in the settings, so there's nobody to climb it.");
        const said = waitForTurn("climb", () => { const seed = cats?.climbSeed(); if (seed) doAndTell("climb", [], seed); });
        return said ? say(said) : { cancel: true };
    }
    const shopping = msg.content.match(SHOPPING);
    if (shopping) {
        if (shopping[1]) { shop.show(); return { cancel: true }; }
        return say(`You have ${coins(purse())}. You get more for fishing, baking and games, and \`!emote shop\` is where you spend them.`);
    }
    const red = msg.content.match(RED);
    if (red) {
        if (!lunarTime()) return say(LATER);
        // 8 is the lucky number
        const all = [...new Set([...red[1].matchAll(/<@!?(\d+)>/g)].map(x => x[1]))].filter(id => id !== AuthenticationStore.getId());
        const amount = red[1].replace(/<@!?\d+>/g, "").trim(), n = !amount ? 8 : /^\d{1,7}$/.test(amount) ? +amount : 0;
        if (!all.length || !n) return say("Like this: `!emote envelope @friend 20`. Without a number there are 8 coins in it, for luck");
        if (n > MAX_PAY) return say(`You can put ${MAX_PAY} in one.`);
        if (settings.store.multiplayer === "off") return say("Red envelopes need multiplayer, and you turned that off in the settings.");
        const to = all.filter(id => cats?.has(id)).slice(0, 8);
        if (!to.length || !cats?.has("me")) return say(to.length ? "Your own animal is turned off in the settings, so there's nobody to give it." : "Their animal isn't on your screen right now, so yours can't give them anything.");
        const can = to.filter(id => quiet && !deaf.has(id));
        if (!can.length) return say("They can't get red envelopes yet: they need to update the plugins and fully restart Discord.");
        if (n * can.length > purse()) return say(`You only have ${coins(purse())}.`);
        hide(0);
        for (const id of can) pay(id, n, "redpacket");
        return { cancel: true };
    }
    const paying = msg.content.match(PAY);
    if (paying) {
        const to = paying[1].match(/<@!?(\d+)>/)?.[1], amount = paying[1].replace(/<@!?\d+>/, "").trim(), n = /^\d{1,7}$/.test(amount) ? +amount : 0;
        if (!to || to === AuthenticationStore.getId() || !n) return say("Like this: `!emote pay @friend 20`");
        if (n > MAX_PAY) return say(`You can give ${MAX_PAY} at once.`);
        if (n > purse()) return say(`You only have ${coins(purse())}.`);
        if (settings.store.multiplayer === "off") return say("Giving coins needs multiplayer, and you turned that off in the settings.");
        if (!cats?.has(to)) return say("Their animal isn't on your screen right now, so yours can't give them anything.");
        if (!quiet || deaf.has(to)) return say("They can't get coins yet: they need to update the plugins and fully restart Discord.");
        pay(to, n);
        return { cancel: true };
    }
    const food = msg.content.match(FOOD);
    if (food) {
        const said = foodCommand(food[1].toLowerCase(), food[2]);
        return said ? say(said) : { cancel: true };
    }
    const dress = msg.content.match(DRESSUP);
    if (dress) {
        if (!dress[1]) { wardrobe.show(); return { cancel: true }; }
        const worn = wardrobe.wear(dress[1]);
        return say(worn === "shop" ? "You're wearing that look now, but without the hat: that one is in `!emote shop`." : worn ? "You're wearing that look now! Your old one is still there if you saved it in `!dressup` → Codes." : "That isn't a look code. You can find yours in `!dressup` → Codes, it looks like `oneko-xbjaz...`");
    }
    const away = msg.content.match(HIDE);
    if (away?.[3] || UNHIDE.test(msg.content)) {
        const were = hiding;
        hide(0);
        return say(were ? "They're back!" : "They weren't hidden.");
    }
    if (away) {
        const unit = (away[2] ?? "m").toLowerCase() as "s" | "m" | "h", n = Math.max(1, +(away[1] ?? 1));
        const ms = Math.min(n * { s: 1000, m: 60_000, h: 3_600_000 }[unit], 86_400_000);
        hide(ms);
        const left = ms === 86_400_000 ? "24 hours" : `${n} ${{ s: "second", m: "minute", h: "hour" }[unit]}${n === 1 ? "" : "s"}`;
        return say(`All animals are hidden for ${left}, only on your screen. \`!unhide\` brings them back sooner.`);
    }
    const letter = msg.content.match(LETTER);
    if (letter) {
        // always stays private: this never goes out as a normal message
        const to = letter[1].match(/<@!?(\d+)>/)?.[1];
        const text = letter[1].replace(/<@!?\d+>/, "").replace(/<a?(:\w+:)\d+>/g, "$1").replace(/<@!?(\d+)>/g, (_, id) => `@${nameOf(id)}`).trim();
        if (!to || to === AuthenticationStore.getId()) return say("To who? Like this: `!emote letter @friend you're silly`");
        if (settings.store.multiplayer === "off") return say("Letters need multiplayer, and you turned that off in the settings.");
        if (!cats?.has(to)) return say(`Their animal isn't on your screen right now, so yours can't bring it. It wasn't sent:\n>>> ${text}`);
        if (!quiet || deaf.has(to)) return say(`They can't get letters yet: they need to update the plugins and fully restart Discord. It wasn't sent:\n>>> ${text}`);
        if (text.length > MAX_LETTER) return say(`That's too long, a letter can have ${MAX_LETTER} characters and this has ${text.length}. It wasn't sent:\n>>> ${text}`);
        if (text) sendLetter(to, text); else games?.write(to);
        return { cancel: true };
    }
    // "!emote bake pizza @friend"
    const dish = /^\s*!emote\b.*\bbake\b/i.test(msg.content) ? msg.content.match(new RegExp(`\\b(${BAKED.map(d => d.replace(/s$/, "s?")).join("|")})\\b`, "i"))?.[0] : undefined;
    const m = readEmote(dish ? msg.content.replace(dish, " ") : msg.content);
    if (!m) return;
    if ((m.name === "dragon" || m.name === "lanterns") && !lunarTime()) return say(LATER);
    const me = AuthenticationStore.getId(), friends = m.friends.filter(id => id !== me);
    const list = (names: string[]) => names.map(e => `\`${e}\``).join(", ");
    if (m.name === "fish") {
        if (!cats?.has("me")) return say("Your own animal is turned off in the settings, so there's nobody to fish.");
        const host = friends[0];
        if (!cats.has(host)) return say("Their animal isn't on your screen right now.");
        if (!cats.hasPond(host)) return say("They aren't fishing right now. Start with `!emote fish`, and they can join you!");
        if (cats.pondWith("me").includes(host)) return say("You're already fishing with them!");
        if (!cats.pondRoom(host)) return say("That pond is full, four is the most.");
        hide(0);
        golf.stop();
        fishing.start(false, host);
        return { cancel: true };
    }
    if (!isEmote(m.name) && !isDuo(m.name) && !isPlay(m.name) && !(m.name && Object.hasOwn(GAMES, m.name)))
        return say([
            m.name ? `There's no \`${m.name}\`. Here's everything:` : "**Everything your animal can do** (`!emotes` has buttons for it. If it's still busy, the next one waits for its turn, and `!emote stop` stops everything)",
            `**Alone, or together with** \`@friend\`**:** ${list(Object.keys(EMOTES))}`,
            `**With a friend:** ${list(DUO_NAMES.filter(e => (e !== "dragon" || lunarTime()) && !TRIOS.includes(e) && e !== "letter" && !Object.hasOwn(GAMES, e)))}`,
            `**With two friends:** ${list(TRIOS)}`,
            "**Games you really play** (your friend has to click Yes)**:** `tug` (tug of war, mash to pull), `rps` (rock paper scissors, you pick), `dodge` (dodge lasers with your mouse, alone or with `@friend`), `sprint` (mash the button to run to the flag, alone or with `@friend`), `bake` (make something together: click at the right moment. A surprise, or pick: `bake pizza @friend`. There's cake, cookies, pizza, bread, cupcakes and gingerbread)",
            "**More games:** `fish` (a pond on your screen: your animal sits down there, and you click the water when the bobber goes under. `fish idle` lets it fish by itself, also while Discord is minimised, `fish off` stops. Friends see it, and `fish @friend` or the Join sign at their pond lets you sit down with them), `claw` (a claw machine for 10 coins. Collect the plushies, hug them, sell doubles. Sometimes it grabs a friend instead), `tank` (your aquarium with the fish you kept, `tank show` shows it to friends), `seek @friend` (they choose where to hide on their screen, and then you look for them on yours: only the top of their head peeks out. Click it to find them), `hide @friend` (the other way around: you choose a spot, they look for you), `seek` alone (your own hides somewhere random)",
            "**Letters:** `!emote letter @friend you're silly`. Your animal brings it, and only they can open it",
            "**Box:** `box` (yours sits in a cardboard box and peeks out for 5 minutes, or as long as you want: `box 30s`, `box 20m`, `box 2h`. `box off` gets it out. There's a hole in the front to look through), `box @friend` (climb into their box with them, two friends fit), `box sleep` (nap in there, with whoever's in it. Again to wake up), `fort` (all the same, but a blanket fort with fairy lights: `fort 20m`, `fort @friend`, `fort sleep`, `fort off`), `knock @friend` (on their box)",
            "**Outfit:** `outfit` (what goes with its clothes: a maid sweeps or serves tea, and so on. For the ones on two legs. They also do it when they're bored). With `@friend` they share it: a tea party, a campfire, playing against each other...",
            "**Stargazing:** `stargaze` (everyone here sits together and looks at the stars, with a moon at night. Make a wish when a shooting star goes by!)",
            "**Christmas tree:** `tree` (one for you, your friends, their friends and so on. Click it, or `hang`, and your animal hangs something on it. Drag it to move it, `tree off` puts it away on your screen), `decorate` (choose what hangs where, and the lights), `climb` (please don't. If it falls over, you choose: clean it up, or `leave` it for someone else), `clean` (or click the tree: yours helps to put it all back)",
            "**Presents:** `wrap @friend` (a new hat from the shop, or one of your plushies, foods or fish), `presents` (the ones you got: they're under the tree. In December they stay closed until the 25th, but you can shake them. The rest of the year you can open them right away)",
            "**New Year's:** `countdown` (10, 9, 8... and then fireworks. At midnight on New Year's Eve it starts by itself), `fireworks`",
            ...!lunarTime() ? [] : ["**Lunar New Year:** `envelope @friend 20` (a red envelope with coins in it, they click it to open it), `dragon @friend` (a dragon dance, up to 8 of you under one dragon), `lanterns` (everyone here lets sky lanterns go)"],
            "**Coins:** `shop` (hats, ornaments, lights, bobbers and things for your pond), `coins` (how many you have), `pay @friend 20`. You get them for fishing, baking and games",
            "**Photo booth:** `photo`, alone or with `@friend` (up to 7). You get three polaroids to save or put in the chat, and they go in your `album`, where you can put stickers on them and write something under them",
            "**Paper airplane:** `plane`. You fly over Discord in first person! Steer with your mouse (or the arrow keys) and go through the rings to stay up. Escape stops. `plane @friend` is a race: the same 15 rings for both of you, and you see each other's airplane",
            "**Mini golf:** `golf`. The messages in the chat you have open are the walls, and your animal is the ball. Drag back and let go to hit it (or use the arrow keys and Enter), pictures are extra bouncy, Escape stops. 3 holes, and at most 8 hits for each. `golf @friend`: you both play on your own chat, you see each other's ball, and the fewest hits wins",
            "**Play:** `throw` (yarn, everyone here runs after it), `feed` (a snack for yours, or for `@friend`), `steal` (`@friend`'s hat, until they catch you. If they're napping, you sneak off with it and they only notice when they wake up), `draw @friend` (on their face, while they're asleep), `wash` (when someone did that to you), `trip` (yours falls over, or `trip @friend` slips theirs, and half the time you get away with what it's wearing), `laser` (your mouse is a red dot for 10 seconds), `butterfly`, `dizzy` (or just spin your mouse around), `powerup`, `clones` (or `clones 20`, up to 60), `flower off` (takes off a flower you got), `shrink` and `grow` (zaps you, or `@friend`, for 20 seconds), `rain` (alone you get your own cloud, with `@friend` you share an umbrella)",
            "`!oneko` lists all the other commands, `!dressup` changes how yours looks. Like this: `!emote dance`, `!emote kiss @friend` or `!emote feed @friend`. And `!pet @friend` gives their animal hearts. `!hide 1m` hides all animals for a minute, `!unhide` brings them back.",
        ].join("\n"));
    if (m.name && Object.hasOwn(GAMES, m.name)) {
        if (games?.busy) return say("Finish the other game first!");
        if (m.name === "sprint" && !friends.length) {
            if (!cats?.has("me")) return say("Your own animal is turned off in the settings, so there's nobody to race.");
            hide(0); games?.solo("k"); return { cancel: true };
        }
        if (m.name === "dodge" && !cats?.has("me")) return say("Your own animal is turned off in the settings, so there's nothing to dodge with.");
        if (m.name === "dodge" && !friends.length) { hide(0); games?.solo(); return { cancel: true }; }
        if (!friends.length) return say(`With who? Like this: \`!emote ${m.name} @friend\``);
        if (settings.store.multiplayer === "off") return say("Games need multiplayer, and you turned that off in the settings.");
        const here = friends.filter(id => cats?.has(id));
        if (!here.length) return say("Their animal isn't on your screen right now, so they can't play.");
        if (!quiet || here.every(id => deaf.has(id))) return say("They can't play yet: they need to update the plugins and fully restart Discord.");
        hide(0);
        games?.ask(GAMES[m.name], here.slice(0, 8), dish ? BAKED.findIndex(d => d.startsWith(dish.toLowerCase())) : undefined);
        return { cancel: true };
    }
    if (isDuo(m.name) && TRIOS.includes(m.name)) {
        if (friends.length < 2) return say(`That one needs two friends: \`!emote ${m.name} @friend @friend\``);
        if (friends.filter(id => cats?.has(id)).length < 2) return say("Both of their animals need to be on your screen for that one.");
    }
    if (isDuo(m.name) && !friends.length && m.name !== "rain") return say(`With who? Like this: \`!emote ${m.name} @friend\``);
    if (m.name === "unflower" && !cats?.hasFlower("me")) return say("You aren't wearing a flower right now.");
    if (m.name === "unbox" && !cats?.boxOf("me") && !cats?.isGuest("me")) return say("Yours isn't in a box right now.");
    if (m.name === "boxnap" && !cats?.inBox("me") && !cats?.isGuest("me")) return say("Yours isn't in a box right now. Get in one with `!emote box`, or a friend's with `!emote box @friend`.");
    if (m.name === "box" && friends.length) {
        if (!cats?.has("me")) return say("Your own animal is turned off in the settings, so there's nobody to climb in.");
        if (!cats.has(friends[0])) return say("Their animal isn't on your screen right now.");
        if (!cats.inBox(friends[0])) return say("They aren't in a box right now. They can get in one with `!emote box`.");
    }
    if ((m.name === "outfit" || m.name === "photo") && friends.length && !friends.some(id => cats?.has(id))) return say("Their animal isn't on your screen right now.");
    if (m.name === "hide" && !friends.length) return say("From who? Like this: `!emote hide @friend`. (To hide all the animals for a while, it's `!hide 1m`)");
    if (m.name === "hide" || m.name === "seek" && friends.length) {
        const [friend] = friends;
        if (!cats?.has(friend)) return say("Their animal isn't on your screen right now, so they can't play.");
        if (m.name === "hide" && !cats.has("me")) return say("Your own animal is turned off in the settings, so there's nobody to hide.");
        if (settings.store.multiplayer === "off") return say("Hide and seek with a friend needs multiplayer, and you turned that off in the settings.");
        if (!quiet || deaf.has(friend)) return say("They can't play yet: they need to update the plugins and fully restart Discord.");
        hide(0);
        if (m.name === "hide") { hideFrom(friend, `Hide from ${nameOf(friend) || "your friend"}!`); return { cancel: true }; }
        stopWaiting();
        waitingFor = friend;
        waitTimer = window.setTimeout(() => {
            stopWaiting();
            showToast({ text: `${nameOf(friend) || "Your friend"} didn't answer. If they never saw it, they need to update the plugins`, variant: "default" });
        }, 40_000);
        doAndTell("seekask", [friend], newSeed());
        return say(`Asked ${nameOf(friend) || "your friend"} to hide. They're choosing a spot now...`);
    }
    if (m.name === "seek" && !friends.length && !cats?.has("me")) return say("Your own animal is turned off in the settings, so there's nobody to hide.");
    if (m.name === "photo" && !cats?.has("me")) return say("Your own animal is turned off in the settings, so it can't be on a photo.");
    if (m.name === "outfit" && !cats?.hasJob("me") && !cats?.hasJob(friends[0])) return say("Only the ones on two legs have an outfit, like a catgirl or a protogen. You can pick one in `!dressup`.");
    if (m.name === "knock") {
        if (!friends.length) return say("On whose box? Like this: `!emote knock @friend`");
        if (!cats?.has(friends[0])) return say("Their animal isn't on your screen right now.");
        if (!cats.boxOf(friends[0])) return say("They aren't in a box right now. They can get in one with `!emote box`.");
        if (!cats.inBox(friends[0])) return say("Their animal is out of its box for a moment. Try again when it's back.");
    }
    if (m.name === "steal") {
        if (!friends.length) return say("From who? Like this: `!emote steal @friend`");
        if (!cats?.has(friends[0])) return say("Their animal isn't on your screen right now.");
        if (!cats.hatOf(friends[0])) return say("They aren't wearing anything you could steal 😔");
        if (cats.isTied(friends[0])) return say("They're tied to the tree right now. Haven't they suffered enough?");
        const left = cats.mercy(friends[0], "raided");
        if (left) return say(`Someone just stole from them! Give them a break for ${left} more second${left === 1 ? "" : "s"}.`);
    }
    if (m.name === "trip" && friends.length) {
        if (!cats?.has(friends[0])) return say("Their animal isn't on your screen right now.");
        if (cats.sleepingNow(friends[0])) return say("They're napping, so they can't trip over anything. (You could steal their hat though...)");
        if (cats.isTied(friends[0])) return say("They're tied to the tree right now. Haven't they suffered enough?");
        const left = cats.mercy(friends[0], "tripped");
        if (left) return say(`They only just fell over! Give them a break for ${left} more second${left === 1 ? "" : "s"}.`);
    }
    if (m.name === "feed" && friends.length && !friends.some(id => cats?.has(id))) return say("Their animal isn't on your screen right now, so there's nobody to eat it.");
    if ((m.name === "shrink" || m.name === "grow") && friends.length && !friends.some(id => cats?.has(id))) return say("Their animal isn't on your screen right now, so there's nobody to zap.");
    if (!(isPlay(m.name) && m.name !== "feed") && friends.length && !friends.some(id => cats?.has(id))) say("Their animal isn't on your screen right now, so yours does it alone.");
    // an older server can't pass it on: then it's a normal message, like before
    if (!gui && !quiet && settings.store.multiplayer !== "off") return;
    // someone in this chat couldn't see a hidden one: also a normal message then, so you both see it
    const channel = ChannelStore.getChannel(channelId);
    const behind = [...deaf].filter(id => channel?.guild_id ? GuildMemberStore.isMember(channel.guild_id, id) : channel?.recipients?.includes(id));
    if (!gui && behind.length && settings.store.multiplayer !== "off") {
        const fresh = behind.filter(id => !toldAbout.has(id));
        fresh.forEach(id => toldAbout.add(id));
        if (fresh.length) say(`Sent as a normal message, so ${fresh.map(nameOf).join(", ")} can see it too. It stays hidden once they update the plugins and fully restart Discord.`);
        return;
    }
    // already in one, but the other kind: keeps the time it had left, and changes
    if (m.name === "box" && !friends.length && !m.seconds && cats?.boxOf("me") && cats.fortOf("me") !== m.fort) m.seconds = Math.max(10, cats.boxOf("me") / 1000);
    const name = m.name === "feed" && !friends.length ? "snack" : m.name === "box" && friends.length ? "joinbox" : m.name === "box" && !m.seconds && cats?.boxOf("me") ? "unbox" : m.name!, seed = m.seconds || m.fort ? boxSeed(m.seconds, m.fort) : m.clones ? cloneSeed(m.clones) : name === "stargaze" ? skySeed(cats?.starsHere() ?? 0, newSeed()): newSeed();
    const go = () => {
        perform("me", name, friends, seed);
        if (settings.store.multiplayer !== "off") {
            emoting = emoting.filter(e => e.name !== "rage").slice(-4);
            emoting.push({ name, with: friends.slice(0, 8), seed });
        }
    };
    if (!NOW.includes(name) && (queue.length || emoteBusy())) {
        if (queue.length >= MAX_QUEUE) return say(`${MAX_QUEUE} emotes are already waiting. \`!emote stop\` clears them.`);
        enqueue(m.name!, go);
        const next = `Up next: ${queue.map(q => q.name).join(", ")}`;
        if (gui) return say(next);
        showToast({ text: next, variant: "default" });
        return { cancel: true };
    }
    go();
    return { cancel: true };
}

export default definePlugin({
    name: "MultiplayerOneko",
    description: "oneko (the cat that chases your mouse), but multiplayer: friends with this plugin who have the same chat open run around on your screen too. Rub your mouse on a cat to pet it. !pet @friend gives their cat hearts. Be a dog, fox, bunny, bear or mouse instead, and !emote dance (or !emote dance @friend, together). Uses the TypingVerbs server",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    start() {
        cats = new Cats();
        cats.start();
        cats.touching = settings.store.touch;
        aquarium.start(!!settings.store.tankOpen);
        cats.treeAt = settings.store.treeAt ?? undefined;
        cats.onTreeMoved = at => { settings.store.treeAt = at; };
        cats.onTreeChange = treeChanged;
        cats.onTempted = () => { const seed = cats?.climbSeed(); if (seed) doAndTell("climb", [], seed); };
        cats.asksFirst = true;
        cats.onMess = id => { if (id === "me") madeMess(); };
        cats.onCleaned = (culprit, cleaners) => { if (culprit !== "me" && cleaners.includes("me")) cleanedFor(culprit); };
        cats.onTree = () => {
            if (hangOne() || !cats || cats.treeFalling) return;
            const busy = cleaning();
            if (busy && helpClean()) return;
            if (busy) showToast({ text: busy, variant: "default" }); else if (cats.treeUp && isFull(cats.treeUp)) decorator.show();
        };
        cats.onDecorate = () => decorator.show();
        cats.onPresents = () => gifts.show();
        cats.changeTree(treeChanges());
        if (!settings.store.treeAway && readTree(settings.store.tree)) cats.showTree(readTree(settings.store.tree));
        cats.onPet = id => petted.add(id);
        cats.onMenu = () => picker.toggle();
        cats.aside = (x, y) => picker.aside(x, y);
        cats.onMelt = id => doAndTell("melt", id === "me" ? [] : [id], newSeed());
        cats.onJoin = id => { const said = runCommand(`!emote fish <@${id}>`); if (said) showToast({ text: said, variant: "default" }); };
        cats.onFound = (hider, tenths) => {
            doAndTell("found", [hider], `${tenths}`);
            if (hider !== "me") { earn(5); showToast({ text: "Found them! +5 coins", variant: "success" }); }
        };
        cats.onPhoto = (shots, ids) => {
            if (!ids.includes("me")) return;   // only for whoever is on it
            // (not your own nicknames for them: the photo may end up in a chat)
            const names = ids.map(id => UserStore.getUser(id === "me" ? AuthenticationStore.getId() : id) as any).map(u => u?.globalName || u?.username).filter(x => x).join(" & ");
            const caption = [names, new Date().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })].filter(x => x).join(", ");
            Promise.all(shots).then(done => games?.photo(done, caption, { added: album.add(done, caption), open: () => void album.show() }), e => logger.warn("The photo failed:", e));
        };
        games = new Games({
            send(to, seed, instead) {
                if (instead) gaming = gaming.filter(e => !e.seed.startsWith(instead));
                gaming.push({ name: "game", with: to.slice(0, 8), seed });
            },
            name: id => nameOf(id === "me" ? AuthenticationStore.getId() : id) || "Someone",
            mode: () => settings.store.games,
            show: show => cats?.showGame(show),
            letter: sendLetter,
            share: sharePhoto,
            save: savePhoto,
            best: tenths => settings.store.dodgeBest = Math.max(settings.store.dodgeBest || 0, tenths ?? 0),
            fastest: tenths => settings.store.raceBest = tenths && (!settings.store.raceBest || tenths < settings.store.raceBest) ? tenths : settings.store.raceBest || 0,
            earn,
            keep(dish, how) {
                if (foods().length >= MAX_FRIDGE) return false;
                putAway(foodOf(dish, how));
                return true;
            },
            eat: (dish, how) => { eat(foodOf(dish, how), []); },
            fly(race) {
                flight.stop();
                if (!race) return false;
                clearSky();
                flight.start(race);
                return flight.flying;
            },
            flying: () => flight.flying || golf.open,
            golf(match) {
                golf.stop();
                if (!match || !cats?.has("me")) return false;
                clearSky();
                fishing.stop();
                golf.start(match);
                return golf.open;
            },
            look: id => cats?.lookOf(id) ?? "white",
        });
        cats.onDizzy = () => {
            if (quiet && settings.store.multiplayer !== "off") emoting.push({ name: "dizzy", with: [], seed: newSeed() });
        };
        cats.starsOf = starsOf;
        cats.onMoon = () => {
            const seed = newSeed();
            perform("me", "moonbunny", [], seed);
            if (quiet && settings.store.multiplayer !== "off") emoting.push({ name: "moonbunny", with: [], seed });
        };
        cats.onSlip = by => doAndTell("slip", [by], newSeed());
        cats.onSnatched = (by, back) => showToast({ text: `${nameOf(by) || "Someone"} slipped you and ${back ? "took their stuff back" : "stole your stuff! Catch them to get it back"}`, variant: "default" });
        cats.onRobbed = thief => showToast({ text: `${nameOf(thief) || "Someone"} stole your stuff while you were napping! Catch them to get it back`, variant: "default" });
        cats.onCaught = thief => {
            if (quiet && settings.store.multiplayer !== "off") emoting.push({ name: "caught", with: [thief], seed: newSeed() });
        };
        cats.myId = AuthenticationStore.getId() ?? "";
        cats.setSize(settings.store.size);
        cats.setBed(settings.store.bed);
        showMine();
        showVoices();
        document.addEventListener("visibilitychange", refresh);
        document.addEventListener("keydown", onKey, true);
        window.addEventListener("keydown", onSecret, true);
        ufoTimer = window.setInterval(() => { maybeUfo(); awaitMidnight(); checkPresents(); }, 60_000);
        pileReady = -1;
        giftTimer = window.setTimeout(checkPresents, 12_000);   // Discord may still be loading
        showPile();
        awaitMidnight();
        if (settings.store.habit?.normal > 0) pace.habit = { ...settings.store.habit };
        faceTimer = window.setInterval(checkFace, 1000);
        welcome();
        firstLook = window.setTimeout(() => void lookForUpdate(), 60_000);
        updateTimer = window.setInterval(() => void lookForUpdate(), 6 * 3_600_000);
        window.addEventListener("focus", wakeUp);
        window.addEventListener("blur", wakeUp);
        refresh();
    },

    stop() {
        clearTimeout(timer);
        run++;
        document.removeEventListener("visibilitychange", refresh);
        document.removeEventListener("keydown", onKey, true);
        window.removeEventListener("keydown", onSecret, true);
        clearInterval(ufoTimer);
        clearTimeout(giftTimer);
        clearTimeout(midnightTimer);
        midnightTimer = 0;
        window.removeEventListener("focus", wakeUp);
        window.removeEventListener("blur", wakeUp);
        petted.clear();
        clearTimeout(hideTimer);
        hiding = false;
        seenBy.clear();
        toldBox = 0;
        treeSeen.clear();
        seenSince.clear();
        toldVersion = 0;
        clearInterval(updateTimer);
        clearInterval(faceTimer);
        faceSeen.clear();
        drawnLately.clear();
        washedAt = 0;
        clearTimeout(tourTimer);
        clearTimeout(newsTimer);
        clearTimeout(firstLook);
        treeDue = 0;
        letters.forEach(l => clearTimeout(l.timer));
        letters.clear();
        payments.forEach(p => clearTimeout(p.timer));
        payments.clear();
        fishing.stop();
        picker.close();
        hidingPicker.close();
        stopWaiting();
        clearQueue();
        asked = false;
        games?.stop();
        games = undefined;
        emoting = gaming = [];
        quiet = false;
        leave();
        cats?.stop();
        cats = undefined;
        wardrobe.close();
        shop.close();
        decorator.close();
        claw.close();
        painter.close();
        gifts.close();
        wrappedUp.forEach(w => clearTimeout(w.timer));
        wrappedUp.clear();
        thankedAt.clear();
        fridge.close();
        album.close();
        flight.stop();
        golf.stop();
        aquarium.stop();
    },

    onBeforeMessageSend(channelId: string, msg: { content: string; }) {
        return handle(channelId, msg, content => { sendBotMessage(channelId, { content }); return { cancel: true }; });
    },

    flux: {
        CHANNEL_SELECT: refresh,
        RELATIONSHIP_ADD: refresh,
        RELATIONSHIP_REMOVE: refresh,
        CONNECTION_OPEN() {
            if (cats) cats.myId = AuthenticationStore.getId() ?? "";
            refresh();
        },

        // Discord tells everyone in a chat who's typing, every 10 seconds or so
        TYPING_START({ channelId, userId }: { channelId: string; userId: string; }) {
            if (settings.store.typing && channelId === SelectedChannelStore.getChannelId() && userId !== AuthenticationStore.getId()) cats?.typing(userId, 10_000);
        },
        TYPING_STOP({ userId }: { userId: string; }) {
            if (userId !== AuthenticationStore.getId()) cats?.typing(userId, 0);
        },

        // headphones, and a moving mouth while someone talks
        VOICE_STATE_UPDATES: () => void setTimeout(showVoices),
        SPEAKING({ userId, speakingFlags }: { userId: string; speakingFlags: number; }) {
            if (settings.store.voice) cats?.talk(userId === AuthenticationStore.getId() ? "me" : userId, (speakingFlags & 1) === 1);
        },

        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            if (optimistic || !message?.content) return;
            const author = message.author?.id;
            if (!author || RelationshipStore.isBlockedOrIgnored(author)) return;
            const me = AuthenticationStore.getId(), here = message.channel_id === SelectedChannelStore.getChannelId();
            if (settings.store.feelings && !message.content.startsWith("!")) {
                // you, from any chat. Friends only when it's this chat
                const pinged = ((message as any).mentions ?? []).map((u: any) => typeof u === "string" ? u : u?.id).filter((id: string) => id && id !== author);
                if (pinged.includes(me)) cats?.poke("me", `${nameOf(author) || message.author.username} pinged you`);
                if (here) for (const id of pinged) if (id !== me) cats?.poke(id);
            }
            if (!here) return;
            const whose = author === me ? "me" : author;
            if (whose !== "me") cats?.typing(whose, 0);
            const emote = readEmote(message.content);
            if (emote) {
                const friends = emote.friends.filter(id => id !== author).map(id => id === me ? "me" : id);
                return perform(whose, emote.name === "feed" && !friends.length ? "snack" : emote.name, friends, emote.seconds || emote.fort ? boxSeed(emote.seconds, emote.fort) : emote.clones ? cloneSeed(emote.clones) : message.id);
            }
            const m = message.content.match(PET);
            if (!m) {
                const feeling = settings.store.feelings && !message.content.startsWith("!") && FEELINGS.find(([words]) => words.test(message.content));
                if (feeling) cats?.emote(whose, feeling[1]);
                if (feeling?.[1] === "laugh") cats?.laughAlong(whose);
                return;
            }
            for (const [id] of m[1].matchAll(/\d+/g)) cats?.pet(id === me ? "me" : id);
        },
    },
});
