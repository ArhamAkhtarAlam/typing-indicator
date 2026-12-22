/*
 * The moon when you're stargazing. (Nothing to see here :3)
 */

import { picture } from "./things";

const MONTH = 29.530588853 * 86_400_000, NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
/** the real one, give or take a day */
export function fullMoon(at = Date.now()) {
    const age = ((at - NEW_MOON) % MONTH + MONTH) % MONTH;
    return Math.abs(age - MONTH / 2) < 1.2 * 86_400_000;
}
const CRESCENT = ["...dddd....", "..ddddd....", ".dddd......", ".ddd.......", "dddd.......", "dddd.......", "dddd.......", ".ddd.......", ".dddd......", "..ddddd....", "...dddd...."];
const FULL = ["...ddddd...", "..ddddddd..", ".ddDdddddd.", "ddddddddddd", "ddddddDDddd", "ddddddDDddd", "ddDdddddddd", "ddddddddDdd", ".ddddddddd.", "..dddDddd..", "...ddddd..."];
/** with some air around it, so it's not that hard to click */
export const moon = (full: boolean) => {
    const side = ".".repeat(9), empty = Array<string>(9).fill(".".repeat(29));
    return picture([...empty, ...(full ? FULL : CRESCENT).map(r => side + r + side), ...empty]);
};
const SITS = ["..##..##.......", ".#op##op#......", ".#op##op#......", ".#op##op#......", "..#oooo#.......", ".#oooooo#......", "#oo#oooo###....", "#ooooooooooo#..", "#pooooooooooo#.", ".#oooooooooooo#", "..#oooooooooo#.", "..#oo#ooo#ooo#.", "...##.###.###.."];
const JUMPS = ["...........##..", "..........#op#.", ".....###.#op#..", "...##ooo##oo#..", "..#oooooooooo#.", ".#ooooooooo#oo#", "#oooooooooooop#", ".#oooooooooo##.", ".##oo####ooo#..", "#oo#....#oo#...", "###......##...."];
export const moonBunny = (jumps: boolean, left: boolean) => picture((jumps ? JUMPS : SITS).map(r => (jumps ? left : !left) ? [...r].reverse().join("") : r));
export const tinyFedora = () => picture(["...###.###...", "..#kkk#kkk#..", "..#kkkkkkk#..", "..#rrrrrrr#..", "###kkkkkkk###", "#kkkkkkkkkkk#", ".###########."]);
const scramble = (name: string) => [...name.toLowerCase()].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
/** the moon knows someone with a fedora */
export const knowsHat = (name = "") => scramble(name) === 1542139801;
/** and the stars know someone else too. names: all of theirs */
export const starsFor = (...names: (string | null | undefined)[]) => (knowsHat(names[0] ?? "") ? 1 : 0) + (names.some(n => scramble((n ?? "").replace(/[^a-z]/gi, "")) === 3928270497) ? 2 : 0);
/** whoever starts the stargazing says who's there, for everyone who doesn't have all of them on their screen. (Longer than a random one, so it never is one by accident) */
export const skySeed = (stars: number, random: string) => stars ? `sky${stars}${random.padEnd(8, "0").slice(0, 8)}` : random;
export const readSky = (seed: string) => +(/^sky([1-3])[0-9a-z]{8}$/.exec(seed)?.[1] ?? 0);

// something's written up there, if you look long enough. Every line is drawn from star to star, and then the thing below
interface Writing { w: number; h: number; steps: number; strokes: number[][][]; each: number; x: number; y: number; below(g: CanvasRenderingContext2D, part: number): void; }
const LAST = 18;
const writing = (w: number, h: number, each: number, x: number, y: number, lines: number[][][], below: Writing["below"]): Writing => {
    const strokes = lines.flatMap(l => l.slice(1).map((to, n) => [l[n], to]));
    return { w, h, each, x, y, strokes, below, steps: strokes.length * each + LAST };
};
const O = (x: number) => [[x + 8, 3], [x + 16, 9], [x + 16, 23], [x + 8, 29], [x, 23], [x, 9], [x + 8, 3]];
/** x, y: where in the sky */
export const WRITINGS: Writing[] = [
    writing(79, 68, 6, 62, -180, [
        [[2, 3], [18, 3]], [[10, 3], [10, 29]],
        [[24, 29], [33, 3], [42, 29]], [[28, 19], [38, 19]],
        [[50, 29], [50, 3], [60, 3], [65, 10], [60, 16], [50, 16]], [[57, 16], [66, 29]],
        [[75, 3], [75, 29]],
    ], yinYang),
    writing(88, 60, 5, -62, -184, [[[2, 3], [6, 29], [11, 13], [16, 29], [20, 3]], O(26), O(49), [[72, 29], [72, 3], [84, 3]], [[72, 15], [81, 15]]], sword),
];
/** from top to bottom */
function yinYang(g: CanvasRenderingContext2D, part: number) {
    const cx = 39, cy = 51, R = 14, half = R / 2, down = part * (2 * R + 1) - R;
    for (let y = -R; y <= R && y < down; y++) for (let x = -R; x <= R; x++) {
        const r = Math.hypot(x, y), top = Math.hypot(x, y + half), low = Math.hypot(x, y - half);
        if (r > R + .3) continue;
        const dark = top < 2.3 ? true : low < 2.3 ? false : top <= half ? false : low <= half ? true : x > 0;
        g.fillStyle = r > R - 1 ? "#a874ff" : dark ? "#2a1846" : "#f4ecff";
        g.fillRect(cx + x, cy + y, 1, 1);
    }
}
/** out of its sheath, from the handle to the tip */
function sword(g: CanvasRenderingContext2D, part: number) {
    const cy = 47, TIP = 85;
    // how thick it is there: the knob, the handle, the guard, and the blade
    const thick = (x: number) => x < 3 || x > TIP ? -1 : x < 8 ? x < 4 || x > 6 ? 2 : 3 : x < 20 ? 2 : x < 24 ? x < 21 || x > 22 ? 8 : 9 : Math.min(4, TIP - x);
    for (let x = 0; x < 88 * part; x++) for (let y = -10; y <= 10; y++) {
        const t = thick(x);
        if (t < 0 || Math.abs(y) > t) continue;
        const edge = Math.abs(y) === t || Math.abs(y) > Math.min(thick(x - 1), thick(x + 1));
        g.fillStyle = edge ? "#2a1846" : x < 8 ? "#ffd23f" : x < 20 ? x % 4 < 2 ? "#4a2a7a" : "#7a4fc0" : x < 24 ? "#ffd23f" : y < 0 ? "#dcc2ff" : y ? "#8a4fe8" : "#b58aff";
        g.fillRect(x, cy + y, 1, 1);
    }
}
/** k: how far it is. First the letters, one star after the other */
export function drawWriting(el: HTMLCanvasElement, { strokes, each, below }: Writing, k: number) {
    const g = el.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, el.width, el.height);
    const far = k / each, lit: number[][] = [];
    g.fillStyle = "#8a5cf0";
    strokes.forEach(([[x0, y0], [x1, y1]], n) => {
        if (n > far) return;
        const long = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), part = Math.min(1, far - n);
        for (let i = 0; i <= long * part; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / long), Math.round(y0 + (y1 - y0) * i / long), 1, 1);
        lit.push([x0, y0]);
        if (part === 1) lit.push([x1, y1]);
    });
    for (const [x, y] of lit) {
        g.fillStyle = "#c79bff";
        g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); g.fillRect(x - 1, y - 1, 3, 3);
        g.fillStyle = "#fff";
        g.fillRect(x, y, 1, 1);
    }
    below(g, Math.max(0, Math.min(1, (k - strokes.length * each) / (LAST - 4))));
}
