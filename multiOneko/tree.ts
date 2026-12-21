/*
 * The Christmas tree: what hangs on it, how friends hear about that, and the pixel art. (The animals decorate it and climb it in cats.ts.)
 */

import { COLOURS, picture } from "./things";

/** how often it fell over, and what hangs on each spot. 0 = nothing yet. The last spot is the star */
export interface Tree { round: number; hung: number[]; }

export const TREE = { w: 60, h: 86, top: 58 };   // top: how high an animal sits on it
/** from the top left of the picture */
export const SPOTS: [x: number, y: number][] = [[30, 21], [24, 30], [36, 32], [30, 40], [19, 46], [41, 47], [28, 52], [12, 60], [47, 60], [37, 57], [21, 64], [33, 67], [44, 69], [30, 8]];
export const STAR = SPOTS.length - 1;
const ROUNDS = 1296;   // two letters

const ball = (c: string) => ["...g...", "..###..", `.#o${c}${c}#.`, `#o${c}${c}${c}${c}#`, `#${c.repeat(5)}#`, `.#${c.repeat(3)}#.`, "..###.."];
const ORNAMENTS = [
    ball("r"), ball("b"), ball("y"), ball("u"),
    [".###...", "#ror#..", "#o#o#..", ".##r#..", "..#o#..", "..#r#..", "..#o#..", "...#..."],
    ["..###..", ".#ono#.", ".#nnn#.", "#nnrnn#", "###n###", ".#nrn#.", ".#n#n#.", "..#.#.."],
    ["...#...", "..#y#..", ".#oyy#.", ".#yyy#.", "#yyyyy#", "#######", "...#..."],
    ["##...##", "#r###r#", "#rrrrr#", "#r###r#", "#r#.#r#", ".#...#."],
    ["...o...", ".o.o.o.", "..owo..", "ooowooo", "..owo..", ".o.o.o.", "...o..."],
    [".##.##.", "#pr#rr#", "#rrrrr#", ".#rrr#.", "..#r#..", "...#..."],
    [".####.##", "#obbb#b#", "#b#bbbb#", "#bbbb#b#", ".####.##"],
    ["#####..", "#ooo#..", "#rrr#..", "#rrr##.", "#rrrrr#", ".#####."],
    // from the shop
    ["#.....#", "##...##", "#o###o#", "#ooooo#", "#okoko#", "#oopoo#", ".#####."],
    ["..####..", ".#ppyp#.", "#pb##pp#", "#pp##bp#", ".#yppp#.", ".#dddd#.", "..####.."],
    ["..kkk..", "..kkk..", ".kkkkk.", ".#ooo#.", "#okoko#", ".#ofo#.", "#rrrrr#", "#ooooo#", "#ookoo#", ".#####."],
    ["..###..", ".#wbw#.", "#wpwow#", "#bwyww#", "#wowbp#", ".#wpw#.", "..###.."],
    ["..####..", ".#oooo#.", ".######.", ".#rrrr#.", "##rorr#.", "#rrrrr#.", "#rrrrr#.", ".#####.."],
    [".........", "..####..#", ".#ffyf##f", "#k#ffyff#", "#fffyff#.", ".#ffff##f", "..####..#"],
    ["..###..", ".#ppo#.", "#ppppp#", "#pyppb#", "#######", ".#dnd#.", ".#ndn#.", "..#d#..", "...#..."],
    ["..###..", ".#ooo#.", "#o#o#o#", "#ooooo#", "#pooop#", "#ooooo#", "#o#o#o#", ".#.#.#."],
    ["..####.", ".#dd#..", "#ddd#..", "#dd#...", "#ddd#..", ".#dd###", "..####."],
    ["..##.##..", ".#kk#kk#.", ".#kkkkk#.", ".#rrrrr#.", "#########", "#kkkkkkk#", ".#######."],
    [".#####.", "#bobbb#", "#######", "#bobba#", ".#oba#.", "..#b#..", "...#..."],
];
/** the ones everyone has. (Friends can have newer ones than you: those look like the first one) */
const FREE = 12;
export const FREE_NAMES = ["Red ball", "Blue ball", "Yellow ball", "Purple ball", "Candy cane", "Gingerbread", "Bell", "Bow", "Snowflake", "Heart", "Candy", "Stocking"];
const STAR_ART = [".....#.....", "....#y#....", "....#y#....", "#####y#####", "#yyyoyyyyy#", ".#yyyyyyy#.", "..#yyyyy#..", "..#yyyyy#..", ".#yyy#yyy#.", ".#y##.##y#.", ".##.....##."];
/** what an animal carries to the tree */
export const ornament = (spot: number, kind: number) => picture(spot === STAR ? STAR_ART : ORNAMENTS[kind - 1] ?? ORNAMENTS[0]);

export const emptyTree = (round = 0): Tree => ({ round, hung: SPOTS.map(() => 0) });
export const isFull = (t: Tree) => t.hung.every(k => k > 0);
export const nextRound = (round: number) => (round + 1) % ROUNDS;
/** did it fall over more often than the other one? (after 1296 times it starts at 0 again) */
export const isNewer = (a: number, b: number) => a !== b && (a - b + ROUNDS) % ROUNDS < ROUNDS / 2;

const two = (n: number) => n.toString(36).padStart(2, "0");
export const treeSeed = (t: Tree) => two(t.round) + t.hung.map(k => k.toString(36)).join("");
export function readTree(seed: unknown): Tree | undefined {
    if (typeof seed !== "string" || !/^[0-9a-z]{2}[0-9a-z]{13}[01]$/.test(seed)) return undefined;
    return { round: parseInt(seed.slice(0, 2), 36), hung: [...seed.slice(2)].map(c => parseInt(c, 36)) };
}
/** everything from both. In whatever order friends tell each other, everyone's tree ends up the same, and nothing gets lost */
export const mergeTrees = (a: Tree, b: Tree): Tree => ({ round: isNewer(b.round, a.round) ? b.round : a.round, hung: a.hung.map((k, i) => Math.max(k, b.hung[i])) });

// What someone changed later. The tree above only ever gets fuller, so everyone ends up with the same one. These go over it:
// each spot (and the lights, they're the last one) has a number that goes up with every change, and the newest one counts.
// (Friends with an older version don't know about these: they keep seeing what hung there first)
export interface Change { v: number; kind: number; }
export const LIGHTS = SPOTS.length, CHUNKS = 3;   // a message has room for five of them
const EACH = 5;
export const noChanges = (): Change[] => Array.from({ length: CHUNKS * EACH }, () => ({ v: 0, kind: 0 }));
const newest = (a: Change, b: Change) => a.v === b.v ? a.kind >= b.kind ? a : b : !b.v || a.v && isNewer(a.v, b.v) ? a : b;
export const mergeChanges = (a: Change[], b: Change[]) => a.map((c, i) => newest(c, b[i]));
export const change = (all: Change[], spot: number, kind: number) => all.map((c, i) => i === spot ? { v: nextRound(c.v) || 1, kind } : c);
const word = (list: Change[]) => list.map(c => c.kind.toString(36) + two(c.v)).join("");
export const chunkOf = (spot: number) => Math.floor(spot / EACH);
/** one message: which part, and what's in it. Nothing back = nobody ever changed anything there */
export function changeSeed(all: Change[], chunk: number) {
    const part = all.slice(chunk * EACH, (chunk + 1) * EACH);
    return part.some(c => c.v) ? `${chunk}${word(part)}` : undefined;
}
export function readChanges(seed: unknown): { chunk: number; changes: Change[]; } | undefined {
    if (typeof seed !== "string" || !/^[0-2][0-9a-z]{15}$/.test(seed)) return undefined;
    const changes = noChanges(), chunk = +seed[0];
    for (let i = 0; i < EACH; i++) changes[chunk * EACH + i] = { v: parseInt(seed.slice(2 + i * 3, 4 + i * 3), 36), kind: parseInt(seed[1 + i * 3], 36) };
    return { chunk, changes };
}
/** all of them, for the settings */
export const saveChanges = (all: Change[]) => all.some(c => c.v) ? [0, 1, 2].map(n => `${n}${word(all.slice(n * EACH, (n + 1) * EACH))}`).join("") : "";
export const loadChanges = (saved: unknown) => typeof saved !== "string" ? noChanges() : (saved.match(/.{16}/g) ?? []).reduce((all, seed) => mergeChanges(all, readChanges(seed)?.changes ?? noChanges()), noChanges());
/** what you really see: nothing can be on a spot that's still empty, and the star is the star */
export const looksLike = (t: Tree, all: Change[]) => t.hung.map((k, i) => k && i !== STAR && all[i].v && all[i].kind || k);

/** this thing on this empty spot */
export const hangSeedAt = (t: Tree, spot: number, kind: number) => two(t.round) + spot.toString(36) + kind.toString(36);
/** a random thing on a random empty spot, and the star when everything else is there. Nothing back = it's full. extra: the ones you bought */
export function hangSeed(t: Tree, extra: number[] = []) {
    const empty = t.hung.flatMap((k, i) => k || i === STAR ? [] : [i]);
    if (!empty.length && t.hung[STAR]) return undefined;
    const spot = empty.length ? empty[Math.floor(Math.random() * empty.length)] : STAR;
    const kind = spot === STAR ? 1 : extra.length && Math.random() < .5 ? extra[Math.floor(Math.random() * extra.length)] : 1 + Math.floor(Math.random() * FREE);
    return two(t.round) + spot.toString(36) + kind.toString(36);
}
export function readHang(seed: string) {
    const m = /^([0-9a-z]{2})([0-9a-d])([1-9a-z])$/.exec(seed), spot = m ? parseInt(m[2], 36) : 0;
    return m ? { round: parseInt(m[1], 36), spot, kind: spot === STAR ? 1 : parseInt(m[3], 36) } : undefined;
}
/** (the letters are there so the ID of a message is never one of these) */
export const climbSeed = (t: Tree) => `${two(t.round)}climb`;
export const readClimb = (seed: string) => /^[0-9a-z]{2}climb$/.test(seed) ? parseInt(seed.slice(0, 2), 36) : undefined;

// ---------- the picture ----------
const TIERS = [[10, 36, 1, 16], [26, 54, 6, 23], [43, 74, 10, 29]];   // from, to, half as wide at the top and at the bottom
const tier = (x: number, y: number) => TIERS.findIndex(([from, to, a, b]) => {
    const edge = to - 2 + Math.round(1.6 * Math.sin((x - 29.5) * .9));   // wavy at the bottom
    return y >= from && y <= edge && Math.abs(x - 29.5) <= a + (b - a) * (y - from) / (to - from);
});
export function treePicture() {
    const { w, h } = TREE, pot = (x: number, y: number) => y >= 76 && y < h && Math.abs(x - 29.5) <= (y < 79 ? 9 : 8 - (y - 79) / 4);
    const leaf = (x: number, y: number) => tier(x, y) >= 0, any = (x: number, y: number) => leaf(x, y) || pot(x, y) || y > 70 && y < 77 && Math.abs(x - 29.5) < 4;
    return picture(Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => {
        if (!any(x, y)) return ".";
        if (!any(x - 1, y) || !any(x + 1, y) || !any(x, y - 1) || !any(x, y + 1)) return "#";
        if (leaf(x, y)) {
            const t = tier(x, y);
            if (tier(x, y + 1) !== t || tier(x, y + 2) !== t) return (x * 7 + t) % 5 < 2 ? "o" : "S";      // a bit of snow on the tips
            return x > 32 + y % 7 ? "S" : (x * 5 + y * 3) % 11 < 2 ? "L" : "M";
        }
        return pot(x, y) ? y === 79 ? "#" : y < 79 || x < 27 ? "R" : "r" : "n";
    }).join("")), { ...COLOURS, M: "#3f9b52", S: "#2c7a43", L: "#66c274", r: "#c9364f", R: "#e8556c" });
}
/** little lights, in two sets that blink in turns */
export const treeLights = (odd: boolean) => picture(Array.from({ length: TREE.h }, (_, y) => Array.from({ length: TREE.w }, (_, x) => {
    const n = [24, 35, 49, 63].findIndex(top => y === top + Math.round((x - 30) * .16) || y === top + 1 + Math.round((x - 30) * .16));
    const nth = Math.floor(x / 5);
    return n >= 0 && x % 5 < 2 && nth % 2 === +odd && tier(x - 3, y) >= 0 && tier(x + 4, y) >= 0 ? "ybpo"[(nth + n) % 4] : ".";
}).join("")), { ...COLOURS, y: "#ffe97a", b: "#9fe0ff", p: "#ffb0d8" });

// ---------- the lights from the shop ----------
type Bulb = "dot" | "heart" | "star" | "candle";
const BULBS: Record<Bulb, string[]> = {
    dot: [".l.", "lol", ".l."], heart: ["l.l", "lol", ".l."], star: ["..l..", ".lol.", "looll", ".l.l."], candle: [".!.", ".o.", ".l.", ".l."],
};
interface Lights { name: string; bulb: Bulb; colours: string[]; wire: string; gap: number; }
/** the place in this list (+1) goes to friends, so only add at the end. The same order as in the shop */
const FANCY: Lights[] = [
    { name: "Warm lights", bulb: "dot", colours: ["#ffcf6b"], wire: "#1d5230", gap: 6 },
    { name: "Icy lights", bulb: "dot", colours: ["#7fd6ff", "#c9efff"], wire: "#1d5230", gap: 6 },
    { name: "Candy lights", bulb: "dot", colours: ["#ff4d5e", "#ffffff"], wire: "#1d5230", gap: 6 },
    { name: "Purple lights", bulb: "dot", colours: ["#a86bff", "#d9b3ff"], wire: "#2b1c52", gap: 6 },
    { name: "Rainbow lights", bulb: "dot", colours: ["#ff5b5b", "#ffa64d", "#ffe14d", "#5fe07a", "#5cb8ff", "#c084ff"], wire: "#1d5230", gap: 6 },
    { name: "Candles", bulb: "candle", colours: ["#fff3dc"], wire: "", gap: 9 },
    { name: "Heart lights", bulb: "heart", colours: ["#ff6fa5", "#ff3d6e"], wire: "#5a1c38", gap: 7 },
    { name: "Star lights", bulb: "star", colours: ["#ffd23f"], wire: "#c79a2e", gap: 9 },
];
export const LIGHT_NAMES = ["Normal lights", ...FANCY.map(l => l.name)];
/** three pictures on top of each other: the wire, and two sets of lights that take turns. (Friends can have newer ones than you: those look normal) */
export function lightLayers(kind: number) {
    const l = FANCY[kind - 1];
    if (!l) return [treeLights(false), treeLights(true)];
    const art = BULBS[l.bulb], wide = art[0].length, layers = [0, 1, 2].map(() => Array.from({ length: TREE.h }, () => Array<string>(TREE.w).fill("."))), palette: Record<string, string> = { w: l.wire, o: "#fffdf0", "!": "#ffb12e" };
    l.colours.forEach((c, i) => { palette[String.fromCharCode(65 + i)] = c; palette[String.fromCharCode(97 + i)] = `${l.bulb === "candle" ? "#ffb12e" : c}59`; });
    [23, 34, 48, 62].forEach((top, row) => {
        const on = Array.from({ length: TREE.w }, (_, x) => x).filter(x => tier(x - 1, top + 2) >= 0 && tier(x + 1, top + 2) >= 0 && tier(x, top + 5) >= 0), from = on[0], to = on[on.length - 1], n = Math.max(1, Math.round((to - from - 2) / l.gap));
        // hangs down a bit between where it's held up
        const y = (x: number) => top + Math.round((x - from) / (to - from) * 5 + 2 * Math.sin((x - from) / (to - from) * Math.PI));
        if (l.wire) for (let x = from; x <= to; x++) layers[0][y(x)][x] = "w";
        for (let i = 0; i <= n; i++) {
            const x = Math.round(from + 1 + (to - from - 2) * i / n), c = String.fromCharCode(65 + (i + row * 2) % l.colours.length);
            // a bit of light around it
            const own = layers[1 + (i + row) % 2], cy = y(x) + (l.bulb === "candle" ? -1 : 0);
            for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
                const far = Math.hypot(dx, dy), line = own[cy + dy];
                if (far < 3.2 && line?.[x + dx] === ".") line[x + dx] = c.toLowerCase();
            }
            art.forEach((line, dy) => [...line].forEach((p, dx) => {
                const px = x - (wide >> 1) + dx, py = y(x) - 1 + dy;
                if (p !== "." && px >= 0 && px < TREE.w) layers[1 + (i + row) % 2][py][px] = p === "l" ? c : p;
            }));
        }
    });
    return layers.map(rows => picture(rows.map(r => r.join("")), palette));
}
/** a piece of it, for the shop */
export function lightArt(kind: number) {
    const l = FANCY[kind - 1], art = l ? BULBS[l.bulb] : ["ll", "ll"], palette: Record<string, string> = { w: l?.wire || "#1d5230", o: "#fffdf0", "!": "#ffb12e" }, rows = Array.from({ length: 10 }, () => Array<string>(27).fill("."));
    const colours = l?.colours ?? ["#ffe97a", "#9fe0ff", "#ffb0d8"];
    colours.forEach((c, i) => { palette[String.fromCharCode(65 + i)] = c; });
    const y = (x: number) => 2 + Math.round(3 * Math.sin(x / 26 * Math.PI));
    if (!l || l.wire) for (let x = 0; x < 27; x++) rows[y(x)][x] = "w";
    [3, 10, 17, 23].forEach((x, i) => art.forEach((line, dy) => [...line].forEach((p, dx) => { if (p !== ".") rows[y(x) - 1 + dy][x - (line.length >> 1) + dx] = p === "l" ? String.fromCharCode(65 + i % colours.length) : p; })));
    return picture(rows.map(r => r.join("")), palette);
}
