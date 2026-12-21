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
