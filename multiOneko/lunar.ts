/*
 * Lunar New Year: the pictures for red envelopes, the dragon and the sky lanterns, and the way the dragon goes.
 * No Discord or Vencord code in here either.
 */

import { picture } from "./things";

const C = { "#": "#000", r: "#e0313f", R: "#a81e30", y: "#ffd23f", Y: "#d99a1e", o: "#fff", f: "#ff9f45", e: "#5bbf5a", p: "#ff9ecb", n: "#a8683a", l: "#fff0b8" };

/** closed, or open with a coin peeking out */
export const redEnvelope = (open = false) => picture([
    ...(open ? [".....####.....", "....#yyyy#....", "...#yylyyy#..."] : ["..............", "..............", ".............."]),
    ...(open ? [".############.", "#RRRRRRRRRRRR#", "#rRRRRRRRRRRr#"] : [".############.", "#rRrrrrrrrrRr#", "#rrRrrrrrrRrr#"]),
    "#rrrRryyrRrrr#", "#rrrryYYyrrrr#", "#rrrryYYyrrrr#", "#rrrrryyrrrrr#", "#rrrrrrrrrrrr#", "#ryrrrrrrrryr#", "#ryyrrrrrryyr#", "#RRRRRRRRRRRR#", ".############.",
], C);

const flipped = (rows: string[], left: boolean) => left ? rows.map(row => [...row].reverse().join("")) : rows;
export const dragonHead = (left: boolean, open: boolean) => picture(flipped([
    ".....##....##.............",
    "....#yY#..#yY#............",
    ".....#yY###yY##...........",
    "..##..#yyrrrrrr##.........",
    ".#yy##rrrrooorrrr#........",
    ".#yyyrrrroo##orrrr####....",
    "..#yyrrrroo##orrrrrrrr##..",
    ".#yyyrrrrroooorrrrrr#rrr#.",
    "#yyyyrrpprrrrrrrrrrrrrrr#.",
    ".#yyyrrpprrryyyyyyyyyyyy#.",
    "..#yyyrrrryyo#oo#oo#oo##..",
    ...(open ? [".#yyyrrrryRRRRRRRRR#......", "#yyyyrrrryRRppppppp##.....", ".#yyyyrrryyoooooooooo#....", "..#yyyrrrryyyyyyyyyyy#....", "...##yyrrrrrrrrrrrr##....."]
        : [".#yyyyrrryyyyyyyyyyy#.....", "..#yyyyrrrrrrrrrrrr#......"]),
    "....##yyyyy##yy#yy#.......", "......#####..##.##........",
], left), C);
/** its body is a lot of these close together: first all the edges, then all the insides over them, so it's one long tube */
export const dragonEdge = (n: number) => picture([
    n % 3 ? ".............." : "......##......", n % 3 ? ".............." : ".....#yy#.....", "....######....", "..##########..", ".############.", ".############.",
    "##############", "##############", "##############", "##############", ".############.", ".############.", "..##########..", "....######....",
], C);
export const dragonBody = (n: number) => picture([
    "..............", n % 3 ? ".............." : "......yy......", n % 3 ? ".............." : ".....yyyy.....", "....rrrrrr....", "..rrrrrrrrrr..", "..rrrrrrrrrr..",
    ".rrrrrrrrrrrr.", n % 2 ? ".rrrrryyrrrrr." : ".rrrrrRRrrrrr.", ".rrrrrrrrrrrr.", ".yyyyyyyyyyyy.", "..yyyyyyyyyy..", "..YYYYYYYYYY..", "....YYYYYY....", "..............",
], C);
export const dragonTail = (left: boolean) => picture(flipped([
    ".##...........", "#yy##....##...", ".#yyy#.##rr##.", "..#yyy#rrrrrr#", "##yyyyrrrRrrr#", "#yyyyyrrrrrrr#", ".###yyyrryyy#.", "..#yyy#####...", ".#yy##........", "..##..........",
], left), C);
export const pole = () => picture(Array.from({ length: 15 }, () => "#Yn#"), C);
/** a paper lantern with a little fire in it, that flies */
export const skyLantern = (n: number, small = false) => {
    const colours = { ...C, f: ["#ff9f45", "#ff7a4d", "#ffb84d"][n % 3], y: "#ffd97a" };
    return picture(small ? ["..###..", ".#fff#.", "#ffyff#", "#fyyyf#", ".#yly#.", "..###.."]
        : ["....#####....", "..##fffff##..", ".#fffffffff#.", "#fffffffffff#", "#ffffyyyffff#", "#fffyyyyyfff#", ".#ffyyyyyff#.", ".#ffyyyyyff#.", "..#fyylyyf#..", "..#yylllyy#..", "...#######...", ".....#l#.....", "......#......"], colours);
};

// ---------- the way the dragon goes: a figure eight, at the same speed everywhere ----------
export const DRAGON = { WIDE: 165, TALL: 62, STEPS: 170, APART: 36, SPEED: 8 };
const WAY: { x: number; y: number; at: number; }[] = [];
let LONG = 0;
for (let k = 0; k <= 400; k++) {
    const t = k / 400 * Math.PI * 2, x = Math.sin(t) * DRAGON.WIDE, y = Math.sin(t * 2) * DRAGON.TALL, last = WAY[k - 1];
    if (last) LONG += Math.hypot(x - last.x, y - last.y);
    WAY.push({ x, y, at: LONG });
}
/** where something is that goes `behind` pixels behind the head at step i, and which way it's going */
export function dragonWay(i: number, behind: number) {
    const at = (((i * DRAGON.SPEED - behind) % LONG) + LONG) % LONG;
    const n = Math.max(1, WAY.findIndex(p => p.at >= at));
    const a = WAY[n - 1], b = WAY[n], t = (at - a.at) / (b.at - a.at || 1);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y };
}
/** its back goes up and down */
export const dragonWave = (i: number, behind: number) => Math.sin(i * .45 - behind / 22) * 5;
