/*
 * The cardboard mech: two animals in a robot made of boxes. One does the legs, the other does the arms, and it goes badly.
 * Everything comes from the step and the seed, so everyone sees the same thing go wrong.
 */

import { COLOURS, picture } from "./things";

const CARD = { ...COLOURS, l: "#e6bd85", n: "#c8935a", d: "#a87442", s: "#38230f", t: "#e9e2cf" };
/** when: the legs and the body drop down, they climb in, the arms go on, it walks, it stops, it walks back, something goes wrong, it runs, it falls */
export const MECH = { LEGS: 3, BODY: 9, IN: 16, ON: 24, ARMS: 34, WALK: 46, STOP: 70, BACK: 78, OOPS: 98, RUN: 122, FALL: 142, CRASH: 149, END: 196 };
/** what goes wrong in the middle: it punches itself, it spins round and round, or an arm falls off */
export const mechOops = (luck: number) => luck % 3;

interface Way { dir: 1 | -1; luck: number; /** 1 = there's enough room */ room: number; }
const ease = (i: number, from: number, to: number) => Math.min(1, Math.max(0, (i - from) / (to - from)));

/** where the whole robot is. x: from the middle, arms: 0 = down, 90 = straight out, 180 = up, legs: how high each one is lifted */
export function mechAt(i: number, { dir, luck, room }: Way) {
    const M = MECH, oops = mechOops(luck), walking = i >= M.WALK && i < M.STOP || i >= M.BACK && i < M.OOPS || i >= M.RUN && i < M.FALL, fast = i >= M.RUN;
    const x = dir * room * (55 * ease(i, M.WALK, M.STOP) - 80 * ease(i, M.BACK, M.OOPS) + 85 * ease(i, M.RUN, M.CRASH));
    const step = Math.floor(i / (fast ? 1 : 3)) % 2, legs = walking ? step ? [5, 0] : [0, 5] : [0, 0], sway = walking ? (step ? 3 : -3) : 0;
    let arms = [10, 10], lean = sway;
    if (i >= M.ARMS && i < M.WALK) { const up = 10 + 140 * ease(i, M.ARMS + 3, M.ARMS + 7); arms = [up, up]; }   // ta-da!
    else if (i >= M.WALK && i < M.STOP) arms = step ? [50, 5] : [5, 50];
    else if (i >= M.STOP && i < M.OOPS) arms = dir > 0 ? [10, 90 + (i % 4 < 2 ? 6 : 0)] : [90 + (i % 4 < 2 ? 6 : 0), 10];   // that way!!
    else if (i >= M.OOPS && i < M.RUN) {
        const t = i - M.OOPS;
        if (oops === 0) arms = [10, t % 8 < 4 ? 70 : 205];
        else if (oops === 1) { arms = [90, 90]; lean = Math.sin(t) * 9; }
        else arms = [t > 6 ? 40 + (t % 4 < 2 ? 12 : 0) : 90, 10];
    } else if (i >= M.RUN) arms = i % 4 < 2 ? [160, 60] : [60, 160];
    if (i >= M.RUN) lean = sway + dir * 12 * ease(i, M.RUN, M.FALL);
    if (i >= M.FALL) lean = dir * (12 + 78 * ease(i, M.FALL, M.CRASH) ** 2);
    return { x, legs, arms, lean, flip: oops === 1 && i >= M.OOPS && i < M.RUN && (i - M.OOPS) % 4 < 2 };
}
/** a spot on the robot (from between its feet) when it leans over */
export function mechSpot(x: number, y: number, lean: number) {
    const a = lean * Math.PI / 180;
    return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}

export const BODY = { w: 44, h: 36 };
/** with a hole to look through, buttons drawn on it with a marker, and an antenna */
export const mechBody = () => {
    const { w, h } = BODY, m = (w - 1) / 2, hole = (x: number, y: number) => y >= 11 && y <= 23 && Math.abs(x - m) < (y === 11 || y === 23 ? 10 : 12);
    const stamp = (art: string[], x0: number, y0: number, x: number, y: number) => art[y - y0]?.[x - x0];
    return picture(Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => {
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) return "#";
        if (hole(x, y)) return ".";
        if (hole(x - 1, y) || hole(x + 1, y) || hole(x, y - 1) || hole(x, y + 1)) return "#";
        const drawn = stamp(["rr.yy.bb", "rr.yy.bb"], 5, 28, x, y) ?? stamp([".#.#.", "#r#r#", "#rrr#", ".#r#.", "..#.."], 32, 27, x, y);
        if (drawn && drawn !== ".") return drawn;
        if (y < 6 && x > m - 3 && x < m + 3) return "t";   // tape
        return x === 1 || y === 1 ? "l" : x === w - 2 || y === h - 2 ? "d" : (x * 7 + y * 13) % 41 === 0 ? "d" : "n";
    }).join("")), CARD);
};
/** it's dark in there */
export const mechInside = () => picture(Array.from({ length: BODY.h - 4 }, () => "s".repeat(BODY.w - 4)), CARD);
export const mechLeg = () => picture(["##########..", "#llllllln#..", "#lnnnnnnd#..", "#lnnnnnnd#..", "#lntttnnd#..", "#lnnnnnnd#..", "#lnnnnnnd###", "#lnnnnnnnnd#", "#ldddddddnd#", "############"], CARD);
/** (the top half is empty, so it turns around its shoulder) */
export const mechArm = () => picture([...Array(17).fill("..........."), "..#######..", "..#lnnnd#..", "..#lnnnd#..", "..#######..", "...#wwg#...", "...#wwg#...", "..#######..", "..#lnnnd#..", "..#ltttd#..", "..#lnnnd#..", ".#########.", ".#gwwwwwg#.", "#ww#####ww#", "#wg#...#gw#", "#wg#...#gw#", ".##.....##.", "..........."], CARD);
/** what's left of it */
export const mechScrap = () => picture(["....####......", "..##lnnd##....", ".#lnnnnnnd##..", "#lnnnttnnnnd#.", "#lnnnnnnnnnnd#", ".#ddnnnndddd#.", "..##########.."], CARD);
