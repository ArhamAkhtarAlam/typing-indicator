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
/** the moon knows someone with a fedora */
export const knowsHat = (name = "") => [...name.toLowerCase()].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) === 1542139801;
// something's written up there, if you look long enough. Every line is drawn from star to star
const LINES = [
    [[2, 3], [18, 3]], [[10, 3], [10, 29]],
    [[24, 29], [33, 3], [42, 29]], [[28, 19], [38, 19]],
    [[50, 29], [50, 3], [60, 3], [65, 10], [60, 16], [50, 16]], [[57, 16], [66, 29]],
    [[75, 3], [75, 29]],
];
const STROKES = LINES.flatMap(l => l.slice(1).map((to, n) => [l[n], to]));
const EACH = 6, ROUND = 14, WRITTEN = STROKES.length * EACH;
export const NAME_STARS = { w: 79, h: 68, steps: WRITTEN + ROUND + 4 };
/** k: how far it is. First the letters, one star after the other, and then the round thing below, from top to bottom */
export function drawNameStars(el: HTMLCanvasElement, k: number) {
    const g = el.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, el.width, el.height);
    const far = k / EACH, lit: number[][] = [];
    g.fillStyle = "#8a5cf0";
    STROKES.forEach(([[x0, y0], [x1, y1]], n) => {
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
    // yin and yang
    const cx = 39, cy = 51, half = ROUND / 2, down = Math.min(1, (k - WRITTEN) / ROUND) * (2 * ROUND + 1) - ROUND;
    for (let y = -ROUND; y <= ROUND && y < down; y++) for (let x = -ROUND; x <= ROUND; x++) {
        const r = Math.hypot(x, y), top = Math.hypot(x, y + half), low = Math.hypot(x, y - half);
        if (r > ROUND + .3) continue;
        const dark = top < 2.3 ? true : low < 2.3 ? false : top <= half ? false : low <= half ? true : x > 0;
        g.fillStyle = r > ROUND - 1 ? "#a874ff" : dark ? "#2a1846" : "#f4ecff";
        g.fillRect(cx + x, cy + y, 1, 1);
    }
}
