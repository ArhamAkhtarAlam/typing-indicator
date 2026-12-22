/*
 * A drawing on someone's face: 13 by 6 pixels in one colour, so it fits in the seed of a message.
 */
import { picture } from "./things";

export const WIDE = 13, HIGH = 6;
export const INKS = ["#16161a", "#e0263f", "#2f6fd0", "#ffffff"];
/** rows of # and . */
export interface Doodle { rows: string[]; colour: number; }

const SIZE = BigInt(2) ** BigInt(WIDE * HIGH);
export function doodleSeed({ rows, colour }: Doodle) {
    const bits = BigInt("0b" + rows.join("").replace(/[^#]/g, "0").replace(/#/g, "1"));
    return (BigInt(colour) * SIZE + bits).toString(36).padStart(16, "0");
}
export function readDoodle(seed: unknown): Doodle | undefined {
    if (typeof seed !== "string" || !/^[0-9a-z]{16}$/.test(seed)) return;
    let n = BigInt(0);
    for (const c of seed) n = n * BigInt(36) + BigInt(parseInt(c, 36));
    const colour = Number(n / SIZE), bits = n % SIZE;
    if (colour >= INKS.length || !bits) return;
    const all = bits.toString(2).padStart(WIDE * HIGH, "0").replace(/0/g, ".").replace(/1/g, "#");
    return { colour, rows: Array.from({ length: HIGH }, (_, y) => all.slice(y * WIDE, (y + 1) * WIDE)) };
}

/** the drawing itself, and which pixel of it goes on the middle of the eyes. From the side you only see half */
export const INK_AT = { front: [6, 1], side: [3, 1] } as const;
export const inkArt = ({ rows, colour }: Doodle, side = false) => picture(side ? rows.map(r => r.slice(2, 9)) : rows, { "#": INKS[colour] });

