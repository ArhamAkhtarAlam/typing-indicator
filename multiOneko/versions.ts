/*
 * Which version everyone has. Goes up by one with every push that changes this plugin.
 */

export const VERSION = 41;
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
