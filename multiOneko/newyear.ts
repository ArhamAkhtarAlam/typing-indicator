/*
 * New Year's: when it is, and the pictures for the fireworks. (The countdown itself is in cats.ts.)
 */

import { picture } from "./things";

/** the Lunar New Year things stay a secret until New Year's is over */
export const LUNAR_FROM = +new Date(2027, 0, 2);
export const lunarTime = () => Date.now() >= LUNAR_FROM;

/** the next time it's midnight on January 1, on your own clock */
export const nextNewYear = (now = Date.now()) => +new Date(new Date(now).getFullYear() + 1, 0, 1);
/** which year you're counting down to: the new one in the second half of the year, or else the one it already is */
export const countingTo = (at = Date.now()) => { const d = new Date(at); return d.getFullYear() + (d.getMonth() >= 6 ? 1 : 0); };

const COLOURS = [["#ff5c7a", "#ffc2cd"], ["#ffd23f", "#fff3b8"], ["#5cc8ff", "#d2f1ff"], ["#b58cff", "#e6d8ff"], ["#6fe08a", "#d5ffde"], ["#ff9f45", "#ffe0bd"]];
export const rocket = () => picture([".y.", "yoy", "rrr", "rrr", ".f.", ".f."]);
export const spark = (colour: number, small: boolean) => {
    const [a, b] = COLOURS[colour % COLOURS.length];
    return picture(small ? ["ab", "ba"] : [".a.", "aba", ".a."], { a, b });
};
/** which way every spark goes: a ring, two rings or a heart */
export function burst(shape: number): [x: number, y: number][] {
    if (shape % 3 === 2) return Array.from({ length: 18 }, (_, n) => { const t = n / 18 * Math.PI * 2; return [2.6 * Math.sin(t) ** 3 * 16, -2.6 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
    return Array.from({ length: 20 }, (_, n) => { const t = n / 20 * Math.PI * 2, far = shape % 3 && n % 2 ? 22 : 42; return [Math.cos(t) * far, Math.sin(t) * far]; });
}
