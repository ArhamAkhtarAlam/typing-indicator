/*
 * Which version everyone has. Goes up by one with every push that changes this plugin.
 */

export const VERSION = 53;
/** what each one added, the newest first. Shown once after an update, and with "!emote news". (Easter eggs stay secret!) */
export const NEWS: [version: number, added: string[]][] = [
    [53, ["Mini golf! Your chat is the course, the messages are the walls and your animal is the ball: !emote golf", "Play against a friend: !emote golf @friend. The fewest hits for 3 holes wins"]],
    [52, ["The words on your screen stand up like buildings when you fly as a paper airplane. Fly around them, or flatten them: !emote plane", "Flying is smoother again"]],
    [51, ["The paper airplane has a world now: hills, mountains, lakes and trees all around your Discord, with snow in winter. Try it: !emote plane", "Flying is a lot smoother, also on slower computers"]],
    [50, ["Presents! Wrap a hat, plushie, food or fish for a friend: !emote wrap @friend", "They're under the tree, and you can shake them. But no peeking until December 25: !emote presents"]],
    [49, ["Draw on a friend's face while they're asleep: !emote draw @friend. They only find out when they wake up", "A claw machine with 16 plushies to collect: !emote claw. Watch out, sometimes it grabs a friend"]],
    [48, ["Race a friend in paper airplanes: !emote plane @friend. The same 15 rings for both of you, and you see each other fly", "Knocked over the tree? Now you can choose: clean it up, or leave it for someone else", "Choose what swims in your aquarium, from everything you ever caught: !emote tank edit", "Hand-drawn pictures for all the fish", "Your animal's face shows how it feels: angry, crying, in love..."]],
    [47, ["Fly over Discord yourself, as a paper airplane: !emote plane", "A photo album for your photo booth pictures, with stickers: !emote album. Old ones you saved can go in too", "Build a robot out of boxes with a friend: !emote mech @friend"]],
    [46, ["This card now also shows up if you never finished the tutorial"]],
    [45, ["Help a friend put everything back when the tree falls over: click the tree, or !emote clean", "More clones: !emote clones 20, up to 60", "Hold your mouse on an idle pond to see and click what's behind it", "An X on the fishing cards"]],
    [44, ["The emote window opens in the corner, and your animal waits next to it, so you can see what it does", "After an update you see what's new. Like now!", "Stargazing has a new secret..."]],
    [43, ["Lights for the Christmas tree: eight kinds in the shop", "Choose what hangs where on the tree: click it when it's full, or !emote decorate"]],
    [42, ["Pick the eyes and the mouth separately in the dress-up room, with new ones for both"]],
];
/** everything since the version you had, but not a whole book */
export const newsSince = (seen: number) => NEWS.filter(([v]) => v > seen).slice(0, 3);
/** friends' plugins say this to each other. Versions before 38 say nothing */
export const versionSeed = () => `v${VERSION}`;
export const readVersion = (seed: unknown) => typeof seed === "string" && /^v[1-9]\d{0,5}$/.test(seed) ? +seed.slice(1) : undefined;

export interface FriendVersion { name: string; here: boolean; /** undefined = it didn't say */ version?: number; /** only just came online, so it may still say it */ fresh?: boolean; }
/** what "!emote versions" says */
export function versionList(friends: FriendVersion[]) {
    const newest = Math.max(VERSION, ...friends.map(f => f.version ?? 0));
    const how = (v: number) => v === newest ? `v${v}, up to date` : `v${v}, **${newest - v} behind**`;
    const lines = [...friends].sort((a, b) => +b.here - +a.here || (a.version ?? 0) - (b.version ?? 0)).map(f =>
        `${f.version === newest ? "✅" : f.version || !f.fresh ? "⚠️" : "⏳"} ${f.name}: ${f.version ? how(f.version) : f.fresh ? "just came online, try again in a moment" : "**older than v38**, from before versions had numbers"}${f.here ? "" : " (last time I saw them)"}`);
    const behind = friends.some(f => f.version ? f.version < newest : !f.fresh);
    return [`**You: ${how(VERSION)}**`, ...lines.length ? lines : ["None of your friends' animals are here right now."],
        ...VERSION < newest ? ["A friend has a newer one than you! `!emote update` gets it."] : [],
        ...behind ? ["Time for some pressure: `!emote letter @friend update your plugins!!` :3"] : []].join("\n");
}
