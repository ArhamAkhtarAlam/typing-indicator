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
