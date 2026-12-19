/*
 * The cats themselves. No Discord or Vencord code in here, so it also runs on a plain page for testing.
 *
 * How a cat moves, naps and scratches is from oneko.js (https://github.com/adryd325/oneko.js), which is also what
 * Vencord's oneko plugin runs. Copyright (c) 2022 adryd, MIT License. Changed here to have more than one cat.
 */

import { ANIMALS, MARKS, PATTERN_NAMES } from "./animals";
import { SPRITE } from "./sprite";

const SHEETS: Record<string, string> = { cat: SPRITE, ...ANIMALS };
export const KINDS = Object.keys(SHEETS);

// what the white cat gets painted with (the black one is the white one's colours swapped, so you can see its face)
// "l" is light and "d" is dark. At most 7 letters: with the longest animal in front, the server takes up to 12
export const COATS = {
    white: "#ffffff", black: "", grey: "#a3abb8", rainbow: "rainbow",
    red: "#ff5c5c", lred: "#ffa3a3", dred: "#b3202c",
    orange: "#ff9f45", lorange: "#ffc88f", dorange: "#c25e00",
    yellow: "#ffd93d", lyellow: "#fff3a3", dyellow: "#c99700",
    green: "#86e08f", lgreen: "#c3f5c8", dgreen: "#2f9e44",
    blue: "#7cc0ff", lblue: "#c0e1ff", dblue: "#2f6fd0",
    purple: "#c19bff", lpurple: "#e2d1ff", dpurple: "#7a3fe0",
    pink: "#ff9ecb", lpink: "#ffd2e7", dpink: "#d6487e",
    cream: "#ffe3b3", lcream: "#fff4df", dcream: "#c9a26b",
} as const;
export type Coat = keyof typeof COATS;
export const coatName = (coat: string) => {
    const base = coat.slice(1), shaded = base in COATS;
    return shaded ? `${coat[0] === "l" ? "Light" : "Dark"} ${base}` : coat[0].toUpperCase() + coat.slice(1);
};
const RAINBOW = "linear-gradient(90deg, #ff7b7b, #ffb55c, #ffe55c, #86e08f, #7cc0ff, #c19bff, #ff7b7b)";

// ---------- fur patterns ----------
const DARK = "#333339", FUR_BLACK = "#26262c";
// the pattern's colours [1, 2, 3] when you don't pick one yourself, from the coat's colour
const PATTERNS: Record<typeof PATTERN_NAMES[number], { label: string; colours: (coat: RGB) => [RGB, RGB, RGB]; }> = {
    tabby: { label: "Tabby stripes (try orange or grey)", colours: c => [mix(c, [0, 0, 0], .42), mix(c, [255, 255, 255], .55), WHITE] },
    tuxedo: { label: "Tuxedo (try black)", colours: () => [WHITE, WHITE, WHITE] },
    siamese: { label: "Siamese (try cream)", colours: () => [rgb("#5f4638"), WHITE, WHITE] },
    calico: { label: "Calico (try white)", colours: () => [rgb("#f0953f"), rgb(DARK), WHITE] },
    tortie: { label: "Tortoiseshell (try black)", colours: () => [rgb("#d9843b"), WHITE, WHITE] },
    cow: { label: "Cow patches (try white)", colours: () => [rgb(DARK), WHITE, WHITE] },
    leopard: { label: "Leopard, like a Bengal (try light orange)", colours: c => [mix(c, [20, 8, 0], .72), mix(c, [60, 25, 0], .3), WHITE] },
    socks: { label: "White socks (any colour)", colours: () => [WHITE, WHITE, WHITE] },
};
export const PATTERN_OPTIONS = [{ label: "None, just the colour", value: "none" }, ...PATTERN_NAMES.map(value => ({ label: PATTERNS[value].label, value: value as string }))];

type RGB = [number, number, number];
const WHITE: RGB = [255, 255, 255];
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, much: number) => a.map((v, i) => Math.round(v + (b[i] - v) * much)) as RGB;
const bright = (c: RGB) => c[0] * .3 + c[1] * .59 + c[2] * .11;
const solid = (coat: string) => rgb(coat === "black" ? FUR_BLACK : COATS[coat as Coat]);

// the server passes on one short word per cat (12 letters): "orange" is a cat, "dogorange" a dog, and with a pattern it's
// "x", then letters for the animal, colour, pattern and pattern colour. (Older versions show words they don't know as a white cat.)
// So only ever add new ones at the end of those lists
const COAT_NAMES = Object.keys(COATS);
const letters = (n: number) => String.fromCharCode(97 + Math.floor(n / 26), 97 + n % 26);
const number = (two: string) => (two.charCodeAt(0) - 97) * 26 + two.charCodeAt(1) - 97;
export function lookOf(animal: string, coat: string, pattern = "none", second = "auto") {
    const p = PATTERN_NAMES.indexOf(pattern as any);
    if (p < 0) return (animal === "cat" ? "" : animal) + coat;
    return "x" + letters(KINDS.indexOf(animal))[1] + letters(COAT_NAMES.indexOf(coat)) + letters(p)[1] + letters(COAT_NAMES.indexOf(second) + 1);
}
function readLook(look: string): { animal: string; coat: string; pattern: number; second?: string; } {
    if (/^x[a-z]{6}$/.test(look)) {
        const animal = KINDS[look.charCodeAt(1) - 97], coat = COAT_NAMES[number(look.slice(2, 4))], pattern = look.charCodeAt(4) - 97;
        if (animal && coat && PATTERN_NAMES[pattern]) return { animal, coat, pattern, second: COAT_NAMES[number(look.slice(5)) - 1] };
    }
    const animal = KINDS.find(k => k !== "cat" && look.startsWith(k)) ?? "cat";
    return { animal, coat: animal === "cat" ? look : look.slice(animal.length), pattern: -1 };
}

const RAINBOW_COLOURS = ["#ff7b7b", "#ffb55c", "#ffe55c", "#86e08f", "#7cc0ff", "#c19bff"];
async function pixels(url: string) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const el = document.createElement("canvas");
    el.width = img.width; el.height = img.height;
    const g = el.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    return { el, g, data: g.getImageData(0, 0, el.width, el.height) };
}

function coloursOf(look: string) {
    const { coat, pattern, second } = readLook(look), name = PATTERN_NAMES[pattern];
    const base = coat === "rainbow" ? WHITE : solid(coat), colours = PATTERNS[name].colours(base);
    if (second && second !== "rainbow") colours[name === "tuxedo" || name === "socks" ? 2 : 0] = solid(second);
    // white on white (or the like) wouldn't show
    colours.forEach((c, i) => { if (i !== 1 && Math.hypot(c[0] - base[0], c[1] - base[1], c[2] - base[2]) < 40) colours[i] = bright(base) > 128 ? rgb(DARK) : WHITE; });
    const paws = name === "siamese" ? colours[0] : name === "tuxedo" || name === "socks" ? colours[2] : undefined;
    return { base, colours, paws };
}

const painted = new Map<string, Promise<string>>();
/** the whole sheet with the pattern on it */
function paint(look: string): Promise<string> {
    const { animal, coat, pattern } = readLook(look);
    const make = async () => {
        const sheet = await pixels(SHEETS[animal]), marks = (await pixels(MARKS[animal])).data.data, d = sheet.data.data, w = sheet.el.width;
        const { base, colours } = coloursOf(look);
        const fur = new Map<number, RGB>();
        for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 128 || d[i] === 0) continue;
            const n = i / 4, code = marks[i + (pattern < 4 ? 0 : 1)] >> 2 * (pattern % 4) & 3;
            const plain = coat === "rainbow" ? rgb(RAINBOW_COLOURS[Math.floor(n % w % 32 / 32 * 6)]) : base;
            const c = code && !(coat === "rainbow" && code === 2) ? colours[code - 1] : plain;
            fur.set(n, d[i] < 255 ? mix(c, [0, 0, 0], .28) : c);   // grey in the sheet = a darker shade
        }
        for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 128) continue;
            const n = i / 4;
            let c = fur.get(n);
            if (!c) {
                // black lines, but light ones where the fur is black, so you can still see the face
                const around = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1].map(o => fur.get(n + o)).filter(x => !!x).map(bright);
                c = around.length && around.reduce((a, b) => a + b) / around.length < 60 ? [196, 196, 206] : [0, 0, 0];
            }
            [d[i], d[i + 1], d[i + 2]] = c;
        }
        sheet.g.putImageData(sheet.data, 0, 0);
        return sheet.el.toDataURL();
    };
    if (!painted.has(look)) painted.set(look, make());
    return painted.get(look)!;
}

// ---------- little pixel art pictures ----------
const COLOURS: Record<string, string> = { "#": "#000", o: "#fff", r: "#ff4d6d", p: "#ff9ecb", b: "#4aa8ff", y: "#ffd23f", g: "#8a8f98", k: "#565b66", w: "#dfe3ea" };
const ICONS = {
    love: [".##...##.", "#rr#.#rr#", "#rprrrrr#", "#rrrrrrr#", ".#rrrrr#.", "..#rrr#..", "...#r#...", "....#...."],
    laugh: ["..#####..", ".#yyyyy#.", "#y#yyy#y#", "##y#y#y##", "#yyyyyyy#", "#y#####y#", ".#y#r#y#.", "..#####.."],
    cry: ["..#####..", ".#yyyyy#.", "#yyyyyyy#", "#y##y##y#", "#ybyyyby#", "#yby#yby#", ".#b###b#.", "..#####.."],
    angry: ["..#...#..", "..#...#..", "###...###", ".........", ".........", "###...###", "..#...#..", "..#...#.."].map(l => l.replace(/#/g, "r")),
    music: ["...######", "...######", "...#....#", "...#....#", "...#....#", ".###..###", "####.####", ".##...##."],
    confused: ["..####...", ".##..##..", ".....##..", "....##...", "...##....", "...##....", ".........", "...##...."],
    dots: [".........", ".........", ".........", "##.##.##.", "##.##.##.", ".........", ".........", "........."],
    bulb: ["..#####..", ".#yyyyy#.", "#yyoyyyy#", "#yoyyyyy#", "#yyyyyyy#", ".#yyyyy#.", "..#ggg#..", "...###..."],
    shock: ["...##....", "...##....", "...##....", "...##....", "...##....", ".........", "...##....", "...##...."].map(l => l.replace(/#/g, "r")),
    sparkle: ["...y.....", "...y...y.", ".yyyyyyyy", "...y...y.", "...y.....", ".y.....y.", "yyy...yyy", ".y.....y."],
    sleepy: ["#####....", "...#.....", "..#......", ".#...###.", "#####..#.", "......#..", ".....###.", "........."].map(l => l.replace(/#/g, "b")),
    kiss: [".........", ".##...##.", "#rr#.#rr#", "#rrr#rrr#", "#########", "#rpprrrr#", ".#rrrrr#.", "..#####.."],
    rock: [".........", "..####...", ".#gggg##.", "#ggoggggs", "#gggggggs", "#gggggggs", ".#gggggs.", "..#####.."].map(l => l.replace(/s/g, "#")),
    paper: [".######..", ".#oooo##.", ".#obbo##.", ".#ooooo#.", ".#obbbo#.", ".#ooooo#.", ".#obbbo#.", ".#######."],
    scissors: ["#.......#", "##.....##", ".##...##.", "..##.##..", "...###...", ".rr#.#rr.", "r..r.r..r", ".rr...rr."],
    bonk: ["....#....", ".##.#.##.", ".#y#y#y#.", "..#yyy#..", "##yyyyy##", "..#yyy#..", ".#y#y#y#.", ".##.#.##."],
};
export type Icon = keyof typeof ICONS;

function picture(rows: readonly string[], colours = COLOURS) {
    const el = document.createElement("canvas");
    el.width = rows[0].length; el.height = rows.length;
    const g = el.getContext("2d")!;
    rows.forEach((row, y) => [...row].forEach((c, x) => {
        if (colours[c]) { g.fillStyle = colours[c]; g.fillRect(x, y, 1, 1); }
    }));
    return el;
}

const KEYBOARD = [
    ".##############################.", "#kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk#", "#kwwkwwkwwkwwkwwkwwkwwkwwkwwkwk#", "#kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk#",
    "#kwkwwkwwkwwkwwkwwkwwkwwkwwkwwk#", "#kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk#", "#kwwkwwkwwwwwwwwwwwwwkwwkwwkwwk#", "#kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk#", ".##############################.",
];
// it feels around behind its back, pulls the keyboard out, swings it over its head and puts it down: sprite, x, y, degrees, behind the cat
const PULL: [string, number, number, number, boolean?][] = [
    ["scratchSelf", 2, -12, 90, true], ["scratchSelf", 6, -12, 85, true], ["scratchSelf", 10, -14, 70, true], ["alert", 12, -19, 45, true],
    ["alert", 6, -29, 18], ["alert", 0, -28, 0], ["alert", 0, -12, 0], ["tired", 0, 2, 0], ["idle", 0, 0, 0],
];
const PAW = [".####.", "#oooo#", "#oooo#", "#oooo#", "#oooo#", "#o##o#", ".####."];

// the picture in a speech bubble
const bubble = (icon: Icon) => picture([
    "..###########..", ".#ooooooooooo#.", "#ooooooooooooo#",
    ...ICONS[icon].map(r => `#oo${r.replace(/\./g, "o")}oo#`),
    "#ooooooooooooo#", ".#ooooooooooo#.", "..####ooo####..", "......#o#......", ".......#.......",
]);

// ---------- emotes ----------
interface Emote { icon?: Icon; frames: [sprite: string, frame: number][]; hop?: number; steps: number; hearts?: number; next?: string; }   // a step is 0.1 s
const AROUND = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"];
export const EMOTES = {
    dance: { icon: "music", frames: [["SE", 0], ["SE", 1], ["SW", 0], ["SW", 1]], hop: 5, steps: 32 },
    spin: { icon: "sparkle", frames: AROUND.map(d => [d, 0]), steps: 24 },
    jump: { frames: [["alert", 0]], hop: 12, steps: 24 },
    love: { icon: "love", frames: [["tired", 0], ["tired", 0], ["tired", 0], ["idle", 0]], steps: 24, hearts: 5 },
    laugh: { icon: "laugh", frames: [["tired", 0]], hop: 3, steps: 24 },
    cry: { icon: "cry", frames: [["tired", 0]], steps: 30 },
    angry: { icon: "angry", frames: [["alert", 0], ["idle", 0]], steps: 24 },
    confused: { icon: "confused", frames: [["idle", 0]], steps: 24 },
    shock: { icon: "shock", frames: [["alert", 0]], steps: 14 },
    sparkle: { icon: "sparkle", frames: [["idle", 0]], hop: 4, steps: 24 },
    nap: { icon: "sleepy", frames: [...Array(4).fill(["sleeping", 0]), ...Array(4).fill(["sleeping", 1])], steps: 60 },
    think: { icon: "dots", frames: [["scratchSelf", 2], ["scratchSelf", 2], ["scratchSelf", 2], ["tired", 0]], steps: 32, next: "idea" },   // hmm... aha!
    idea: { icon: "bulb", frames: [["alert", 0]], hop: 8, steps: 18 },
    scratch: { frames: [["scratchSelf", 0], ["scratchSelf", 1], ["scratchSelf", 2]], steps: 18 },
    bonk: { icon: "bonk", frames: [["tired", 0]], hop: 6, steps: 12 },
    zoomies: { icon: "sparkle", frames: [["alert", 0]], steps: 4 },   // ...and then it runs
} satisfies Record<string, Emote>;
export type EmoteName = keyof typeof EMOTES;

// ---------- emotes for two ----------
interface Pose { sprite: [name: string, frame: number]; x: number; y?: number; hop?: number; icon?: Icon; hearts?: number; cloud?: boolean; }   // x, y: from the middle
interface Role {
    side: 1 | -1;      // -1: on the left
    place: number;     // -0.5 and 0.5 for two, -1, 0 and 1 for three...
    first: boolean;    // the one who started it
    index: number;     // 0 for that one, then the friends in the order they were pinged
    win: boolean;      // the same on everyone's screen
    luck: number;      // this too
    dir: 1 | -1;       // where there's more room
    track: number;     // how far they can run to each side
}
/** what one of them does at step i, or nothing when it's over */
type Scene = (i: number, me: Role) => Pose | undefined;

const toward = (me: Role) => me.side < 0 ? "E" : "W";
const pawsUp = (me: Role) => me.side < 0 ? "scratchWallE" : "scratchWallW";
const bounce = (i: number, high: number, steps = 6) => Math.sin(i % steps / steps * Math.PI) * high;
const happyOrSad = (i: number, me: Role, x: number, y = 0): Pose | undefined => i >= 24 ? undefined
    : me.win ? { sprite: ["alert", 0], x, y, hop: bounce(i, 10), icon: "sparkle" } : { sprite: ["tired", 0], x, y, icon: "cry" };
const THROWS: Icon[] = ["rock", "paper", "scissors"];   // each one beats the one before it

const DUOS = {
    // a long squeeze, rocking from side to side
    hug: (i, me) => i >= 44 ? undefined : { sprite: [pawsUp(me), 0], x: me.place * 22 + Math.round(Math.sin(i / 4) * 3), icon: me.first ? "love" : undefined, hearts: i % 11 === 2 ? 1 : 0 },
    // sneak up, a quick peck, then back off all shy
    kiss(i, me) {
        if (i < 12) return { sprite: [toward(me), 1], x: me.side * (27 - i) };
        if (i < 24) return { sprite: [toward(me), 1], x: me.side * 15, icon: me.first ? "kiss" : undefined, hearts: i === 14 ? 3 : 0 };
        if (i < 30) return { sprite: ["alert", 0], x: me.side * (15 + (i - 23) * 2), hop: bounce(i, 8) };
        return i >= 50 ? undefined : { sprite: [i % 8 < 6 ? "tired" : "idle", 0], x: me.side * 27, icon: "love" };
    },
    highfive: (i, me) => i >= 18 ? undefined : { sprite: [pawsUp(me), i >> 1], x: me.place * 30, hop: bounce(i, 7), icon: "sparkle" },
    boop(i, me) {
        if (i >= 40) return;
        if (me.first) return i < 20 ? { sprite: [toward(me), 1], x: me.side * Math.max(15, 35 - i * 1.4) } : { sprite: ["tired", 0], x: me.side * 18, hop: bounce(i, 3), icon: "laugh" };
        return i < 15 ? { sprite: ["idle", 0], x: me.side * 15 } : i < 21 ? { sprite: ["alert", 0], x: me.side * 15, hop: bounce(i - 15, 12), icon: "shock" } : { sprite: ["idle", 0], x: me.side * 15, icon: "confused" };
    },
    pat: (i, me) => i >= 36 ? undefined : me.first ? { sprite: [pawsUp(me), i >> 2], x: me.side * 14 }
        : { sprite: [i % 12 < 9 ? "tired" : "idle", 0], x: me.side * 14, icon: "love", hearts: i % 9 === 4 ? 1 : 0 },
    cuddle: (i, me) => i >= 80 ? undefined : i < 8 ? { sprite: ["tired", 0], x: me.place * 30 }
        : { sprite: ["sleeping", i >> 2], x: me.place * 28, icon: me.first ? "sleepy" : undefined, hearts: i % 24 === 20 ? 1 : 0 },
    waltz(i, me) {
        if (i >= 54) return;
        const a = i * .35 + (me.side > 0 ? 0 : Math.PI);
        return { sprite: [AROUND[Math.round((Math.PI - a) / (Math.PI / 4) + 32) % 8], i >> 1], x: Math.cos(a) * 24, y: Math.sin(a) * 14, icon: "music" };
    },
    leapfrog(i, me) {
        const jump = Math.floor(i / 8), p = i % 8 / 8, rank = me.side === me.dir ? 1 : 0;   // the one at the back goes first
        if (jump >= 4) return;
        const mine = jump % 2 === rank, done = Math.floor((jump + 1 - rank) / 2);
        return { sprite: mine ? [me.dir > 0 ? "E" : "W", 0] : ["idle", 0], x: me.dir * ((rank ? 17 : -17) + 68 * (done + (mine ? p : 0))), hop: mine ? Math.sin(p * Math.PI) * 28 : 0 };
    },
    fight(i, me) {
        if (i < 36) return { sprite: [pick(AROUND), i], x: me.side * (4 + Math.random() * 14), y: Math.random() * 20 - 10, cloud: me.first };
        return i >= 58 ? undefined : { sprite: ["tired", 0], x: me.side * 24, icon: me.first ? "bonk" : "laugh" };
    },
    race(i, me) {
        // to one side, to the other side, and back to the middle
        const far = Math.max(0, i - 8) * (me.win ? 18 : 16.5 + Math.sin(i / 5)), D = me.track, y = me.side * 14;
        if (i < 8) return { sprite: ["alert", 0], x: 0, y, icon: "shock" };
        if (far < 4 * D) {
            const back = far > D && far < 3 * D, x = far <= D ? far : back ? 2 * D - far : far - 4 * D;
            return { sprite: [back === me.dir > 0 ? "W" : "E", i], x: me.dir * x, y };
        }
        const over = 8 + Math.ceil(4 * D / (me.win ? 18 : 16.5));
        return happyOrSad(Math.max(0, i - over), me, me.win ? me.dir * 20 : me.dir * -20, y);
    },
    rps(i, me) {
        const x = me.side * 22, mine = (me.luck + (me.win ? 0 : 2)) % 3;
        if (i < 24) return { sprite: ["idle", 0], x, hop: bounce(i, 6, 8), icon: THROWS[(i >> 3) % 3] };
        if (i < 44) return { sprite: ["alert", 0], x, icon: THROWS[mine] };
        return happyOrSad(i - 44, me, x);
    },
    // ---------- for three ----------
    // two at the bottom, the one who started it jumps on top, and then it all falls over
    pyramid(i, me) {
        if (i >= 84) return;
        const top = me.place === 0, out = i < 8 ? 1 : i < 16 ? (16 - i) / 8 : i < 56 ? 0 : Math.min(1, (i - 56) / 6);   // 1 = standing next to each other
        const wobble = i < 16 || i >= 56 ? 0 : Math.round(Math.sin(i / 2) * (i < 40 ? 1 : 3));   // it gets worse
        const tumbled = i >= 62, icon: Icon | undefined = tumbled ? (i < 70 ? "bonk" : "laugh") : undefined;
        if (top) {
            const up = i < 8 ? 0 : i < 16 ? Math.sin((i - 8) / 8 * Math.PI * .6) * 30 : i < 56 ? 25 : Math.max(0, 25 - (i - 56) * 5);
            return { sprite: [tumbled ? "tired" : "alert", 0], x: wobble * 2, y: -up, hop: tumbled && i >= 70 ? bounce(i, 3) : 0, icon: icon ?? (i < 16 ? undefined : i < 40 ? "sparkle" : "shock") };
        }
        return { sprite: [tumbled || (i >= 40 && i < 56) ? "tired" : "idle", 0], x: me.place * (15 + out * 18) + wobble, hop: tumbled && i >= 70 ? bounce(i, 3) : 0, icon };
    },
    // one behind the other, round and round. Works with more than three too
    conga(i, me) {
        if (i >= 100) return;
        const a = i * .12 - me.index * .45 - Math.PI / 2, join = Math.min(1, i / 10, (100 - i) / 10);
        const x = Math.cos(a) * 110, y = Math.sin(a) * 60, dx = -Math.sin(a) * 110, dy = Math.cos(a) * 60, far = Math.hypot(dx, dy);
        const way = (dy / far < -0.5 ? "N" : dy / far > 0.5 ? "S" : "") + (dx / far < -0.5 ? "W" : dx / far > 0.5 ? "E" : "");
        return { sprite: [way, i >> 1], x: me.place * 34 * (1 - join) + x * join, y: y * join, hop: i % 8 < 4 ? bounce(i, 7, 4) : 0, icon: me.first ? "music" : undefined };
    },
} satisfies Record<string, Scene>;
const ANY_NUMBER = ["hug", "highfive", "cuddle", "conga"];   // the others are for two (or three)
export const TRIOS: DuoName[] = ["pyramid", "conga"];
export type DuoName = keyof typeof DUOS | "chase";
export const DUO_NAMES = [...Object.keys(DUOS), "chase"] as DuoName[];
const ALONE: Record<DuoName, EmoteName> = {   // when the friend isn't here
    hug: "love", kiss: "love", highfive: "jump", boop: "confused", pat: "love", cuddle: "nap", waltz: "spin",
    leapfrog: "jump", fight: "angry", race: "zoomies", rps: "confused", chase: "zoomies",
    pyramid: "jump", conga: "dance",
};

// a cartoon fight cloud
function cloud() {
    const puffs = Array.from({ length: 9 }, (_, i) => [27 + Math.cos(i / 9 * 6.28) * 14, 21 + Math.sin(i / 9 * 6.28) * 9, 6 + Math.random() * 4]).concat([[27, 21, 13]]);
    const inside = (x: number, y: number) => puffs.some(([px, py, size]) => Math.hypot(x - px, y - py) < size);
    const rows: string[][] = Array.from({ length: 42 }, (_, y) => Array.from({ length: 54 }, (_, x) => !inside(x, y) ? "." : !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1) ? "#" : "o"));
    for (let n = 0; n < 3; n++) {
        const x0 = 12 + Math.floor(Math.random() * 22), y0 = 10 + Math.floor(Math.random() * 14);
        ICONS.bonk.forEach((row, y) => [...row].forEach((c, x) => { if (c !== "." && rows[y0 + y][x0 + x] === "o") rows[y0 + y][x0 + x] = c; }));
    }
    return picture(rows.map(row => row.join("")));
}

const CSS = `
#vc-cats { position: fixed; inset: 0; z-index: 9998; overflow: hidden; pointer-events: none; }
.vc-cat { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transition: opacity .4s; }
.vc-cat-body { width: 32px; height: 32px; image-rendering: pixelated; background-image: url(${SPRITE}); background-blend-mode: multiply; mask-image: url(${SPRITE}); }
.vc-cat-keyboard { position: absolute; inset: 0; transform-origin: 16px 26px; }
.vc-cat canvas { position: absolute; image-rendering: pixelated; }
.vc-cat-cloud { left: -11px; top: -5px; }
.vc-cat-bubble { left: 20px; bottom: 26px; animation: vc-cat-pop .2s steps(3); }
.vc-cat-bubble.vc-cat-named { left: 9px; bottom: 48px; }
.vc-cat-bubble.vc-cat-top { left: 34px; bottom: 8px; }
@keyframes vc-cat-rainbow { to { filter: hue-rotate(360deg); } }
@keyframes vc-cat-pop { from { transform: translateY(6px); opacity: 0; } }
.vc-cat-name { position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); max-width: 190px; padding: 1px 6px; border-radius: 8px; overflow: hidden;
    background: #000a; color: #fff; font: 500 10px/1.4 var(--font-primary, sans-serif); white-space: nowrap; text-overflow: ellipsis; }
.vc-cat-heart { left: 12px; top: -4px; animation: vc-cat-heart 1.2s ease-out forwards; }
@keyframes vc-cat-heart { from { opacity: 1; transform: translate(0, 0) scale(.6); } to { opacity: 0; transform: translate(var(--dx), -38px) scale(1.15); } }
#oneko { display: none !important; }
`;   // (#oneko is the normal plugin's cat: hidden so you don't have two)

const SPEED = 10, FRAME = 100, CLOSE = 48;   // the same as oneko: 10 pixels, 10 times a second
const SPRITES: Record<string, [number, number][]> = {
    idle: [[3, 3]], alert: [[7, 3]], tired: [[3, 2]], sleeping: [[2, 0], [2, 1]],
    scratchSelf: [[5, 0], [6, 0], [7, 0]],
    scratchWallN: [[0, 0], [0, 1]], scratchWallS: [[7, 1], [6, 2]], scratchWallE: [[2, 2], [2, 3]], scratchWallW: [[4, 0], [4, 1]],
    N: [[1, 2], [1, 3]], NE: [[0, 2], [0, 3]], E: [[3, 0], [3, 1]], SE: [[5, 1], [5, 2]],
    S: [[6, 3], [7, 2]], SW: [[5, 3], [6, 1]], W: [[4, 2], [4, 3]], NW: [[1, 0], [1, 1]],
};
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

class Cat {
    readonly el = document.createElement("div");
    private body = document.createElement("div");
    private tag = document.createElement("div");
    x: number; y: number;        // where the cat is, in pixels
    tx: number; ty: number;      // the mouse it's chasing
    idleTime = 0;
    asleep = false;              // Discord is minimized over there
    private held = 0;            // being petted: stays put for a moment
    private name = "";
    private noteUntil = 0;
    private doing: string | null = null;
    private doingFrame = 0;
    private frames = 0;
    private emoting: Emote | null = null;
    private emoteStep = 0;
    private bubble?: HTMLCanvasElement;
    private icon?: Icon;
    private scene?: { pose: (i: number) => Pose | undefined; x: number; y: number; };   // an emote for two, around this spot
    private cloud?: HTMLCanvasElement;
    private route: { x: number; y: number; patience: number; }[] = [];   // running somewhere else than the mouse for a moment
    waiting = 0;                 // for the others, before an emote together
    private prey?: Cat;          // chasing this one...
    private hunt = 0;            // ...for this many more steps
    private caught?: () => void; // what happens after the chase
    animal = "cat";
    mine = false;
    private look_ = "";
    private fur = "#ffffff";
    private typingUntil = 0;
    private keyboard?: HTMLDivElement;
    private out = 0;             // how far it has pulled the keyboard out, see PULL
    private keys = 0;            // how often it hit the keyboard
    private lastKey = 0;

    constructor(x: number, y: number) {
        this.x = this.tx = x; this.y = this.ty = y;
        this.el.className = "vc-cat";
        this.body.className = "vc-cat-body";
        this.tag.className = "vc-cat-name";
        this.el.append(this.body, this.tag);
        this.sprite("idle", 0);
        this.move();
    }

    look(look: string, name: string) {
        if (look !== this.look_) {   // (only when it changes, or the rainbow starts over every time)
            this.look_ = look;
            const { animal, coat, pattern } = readLook(look), style = this.body.style, sheet = `url(${SHEETS[animal]})`;
            const colour = COATS[coat as Coat] ?? COATS.white, rainbow = colour === "rainbow";
            this.animal = animal;
            this.fur = colour && !rainbow ? colour : rainbow ? "#ffe55c" : FUR_BLACK;
            const paws = pattern >= 0 && coloursOf(look).paws;
            if (paws) this.fur = `rgb(${paws.join()})`;
            this.dropKeyboard();   // (it makes a new one with the right paws, if it's typing)
            style.maskImage = sheet;
            style.backgroundImage = rainbow ? `${sheet}, ${RAINBOW}` : sheet;
            style.animation = rainbow ? "vc-cat-rainbow 4s linear infinite" : "";
            style.backgroundColor = rainbow ? "" : colour || COATS.white;
            style.filter = colour ? "" : "invert(.88)";
            if (pattern >= 0) paint(look).then(url => {
                if (this.look_ !== look) return;
                style.backgroundImage = `url(${url})`;
                style.backgroundColor = style.filter = "";
            }, () => { });   // then it's just the colour
        }
        this.name = name;
        this.label();
    }

    private label(note?: string) {
        if (note) this.noteUntil = Date.now() + 3000;
        else if (Date.now() < this.noteUntil) return;
        const text = note ?? this.name;
        if (this.tag.textContent !== text) this.tag.textContent = text;
        this.tag.style.display = text ? "" : "none";
    }

    private move() { this.el.style.transform = `translate(${Math.round(this.x - 16)}px, ${Math.round(this.y - 16)}px)`; }

    private sprite(name: string, frame: number) {
        const [x, y] = SPRITES[name][frame % SPRITES[name].length];
        this.body.style.backgroundPosition = this.body.style.maskPosition = `${-x * 32}px ${-y * 32}px`;
    }

    private idle() {
        this.idleTime++;
        // every ~20 seconds
        if (this.idleTime > 10 && !this.doing && Math.random() < 1 / 200) {
            const can = ["sleeping", "scratchSelf"];
            if (this.x < 32) can.push("scratchWallW");
            if (this.y < 32) can.push("scratchWallN");
            if (this.x > innerWidth - 32) can.push("scratchWallE");
            if (this.y > innerHeight - 32) can.push("scratchWallS");
            this.doing = pick(can);
        }
        if (!this.doing) return this.sprite("idle", 0);
        if (this.doing === "sleeping") {
            if (this.doingFrame < 8) this.sprite("tired", 0);
            else this.sprite("sleeping", Math.floor(this.doingFrame / 4));
        } else this.sprite(this.doing, this.doingFrame);
        if (++this.doingFrame > (this.doing === "sleeping" ? 193 : 10)) { this.doing = null; this.doingFrame = 0; }
    }

    get busy() { return this.asleep || !!this.emoting || !!this.scene || this.route.length > 0 || this.held > 0 || !!this.prey || this.waiting > 0; }
    get running() { return this.route.length > 0; }

    private say(icon?: Icon) {
        this.icon = icon;
        this.bubble?.remove();
        this.bubble = undefined;
        if (!icon) return;
        this.bubble = bubble(icon);
        this.bubble.className = "vc-cat-bubble" + (this.y < 84 ? " vc-cat-top" : this.tag.textContent ? " vc-cat-named" : "");
        this.el.append(this.bubble);
    }

    emote(name: EmoteName) {
        if (this.asleep) return;
        this.play(EMOTES[name]);
        if (name === "zoomies") for (let i = 0; i < 6; i++) this.runTo(Math.random() * innerWidth, this.y + (Math.random() - .5) * 300);
    }

    /** drop whatever it's doing */
    reset() {
        if (this.emoting || this.scene) this.endEmote();
        this.held = this.waiting = 0;
        this.route = [];
        this.prey = undefined;
    }

    act(x: number, y: number, pose: (i: number) => Pose | undefined) {
        this.reset();
        this.doing = null;
        this.doingFrame = this.emoteStep = 0;
        this.scene = { x, y, pose };
    }

    private acting() {
        const { scene } = this, i = this.emoteStep++, p = scene!.pose(i);
        if (!p) return this.endEmote();
        this.sprite(...p.sprite);
        this.x = Math.min(Math.max(16, scene!.x + p.x), innerWidth - 16);
        this.y = Math.min(Math.max(16, scene!.y + (p.y ?? 0)), innerHeight - 16);
        this.move();
        this.body.style.transform = p.hop ? `translateY(${-Math.round(p.hop)}px)` : "";
        if (p.icon !== this.icon) this.say(p.icon);
        if (p.hearts) this.hearts(p.hearts);
        if (p.cloud && i % 3 === 0 || !p.cloud) this.cloud?.remove();
        if (p.cloud && i % 3 === 0) {
            this.cloud = cloud();
            this.cloud.className = "vc-cat-cloud";
            this.el.append(this.cloud);
        }
        this.el.style.zIndex = p.cloud ? "1" : "";
    }

    private play(emote: Emote) {
        this.scene = undefined;
        this.held = this.waiting = 0;
        this.doing = null;
        this.doingFrame = 0;
        this.emoting = emote;
        this.emoteStep = 0;
        this.route = [];
        this.prey = undefined;
        this.say(this.emoting.icon);
        if (this.emoting.hearts) this.hearts(this.emoting.hearts);
    }

    /** run somewhere else first, then back to the mouse */
    runTo(x: number, y: number, patience = 25) {
        this.route.push({ x: Math.min(Math.max(16, x), innerWidth - 16), y: Math.min(Math.max(16, y), innerHeight - 16), patience });
    }

    /** run after another one until it stops running */
    chase(prey: Cat, after?: () => void) {
        this.prey = prey;
        this.hunt = 100;
        this.caught = after;
    }

    place(x: number, y: number) { this.x = x; this.y = y; this.move(); }

    /** for this many ms. 0 = stopped */
    typing(ms: number) { this.typingUntil = ms ? Date.now() + ms : 0; }

    /** hit a key now (friends' cats do that by themselves: we only know that they're typing) */
    key() {
        this.lastKey = Date.now();
        this.keys++;
        this.paws();
    }

    private paws() {
        const down = Date.now() - this.lastKey < 250 ? this.keys % 2 : -1;
        this.keyboard?.querySelectorAll<HTMLCanvasElement>(".vc-cat-paw").forEach((paw, i) => { paw.style.top = i === down ? "20px" : "17px"; });
    }

    private dropKeyboard() {
        this.keyboard?.remove();
        this.keyboard = undefined;
    }

    /** one step of pulling out the keyboard and typing, or of putting it away again (the same backwards, twice as fast) */
    private type(on: boolean) {
        this.out = on ? Math.min(this.out + 1, PULL.length) : this.out - 2;
        if (this.out <= 0) {
            this.out = 0;
            this.dropKeyboard();
            return this.sprite("idle", 0);
        }
        if (!this.keyboard) {
            this.keyboard = document.createElement("div");
            this.keyboard.className = "vc-cat-keyboard";
            const keys = picture(KEYBOARD);
            keys.style.top = "22px";
            const paws = [8, 18].map(x => {
                const paw = picture(PAW, { o: this.fur, "#": this.fur === FUR_BLACK || this.fur === `rgb(${rgb(DARK).join()})` || this.fur === `rgb(${rgb(FUR_BLACK).join()})` ? "#c4c4ce" : "#000" });
                paw.className = "vc-cat-paw";
                paw.style.left = `${x}px`;
                return paw;
            });
            this.keyboard.append(keys, ...paws);
            this.el.append(this.keyboard);
        }
        const ready = this.out === PULL.length, [sprite, x, y, turn, behind] = PULL[this.out - 1];
        this.sprite(sprite, this.out >> 1);
        this.keyboard.style.transform = ready ? "" : `translate(${x}px, ${y}px) rotate(${turn}deg)`;
        this.keyboard.style.opacity = this.out === 1 ? "0" : "";   // nothing to see yet
        this.keyboard.style.zIndex = behind ? "-1" : "";
        this.keyboard.querySelectorAll<HTMLCanvasElement>(".vc-cat-paw").forEach(paw => { paw.style.display = ready ? "" : "none"; });
        this.paws();
    }

    private endEmote() {
        this.emoting = null;
        this.scene = undefined;
        this.cloud?.remove();
        this.el.style.zIndex = "";
        this.body.style.transform = "";
        this.say();
    }

    private run(dx: number, dy: number, far: number, speed: number) {
        const way = (dy / far > 0.5 ? "N" : dy / far < -0.5 ? "S" : "") + (dx / far > 0.5 ? "W" : dx / far < -0.5 ? "E" : "");
        this.sprite(way, this.frames);
        this.x = Math.min(Math.max(16, this.x - dx / far * speed), innerWidth - 16);
        this.y = Math.min(Math.max(16, this.y - dy / far * speed), innerHeight - 16);
        this.move();
    }

    step() {
        this.frames++;
        const typing = !this.busy && Date.now() < this.typingUntil;
        if (this.out && (this.busy || this.asleep)) { this.out = 0; this.dropKeyboard(); }   // no time to put it away
        if (this.noteUntil && Date.now() >= this.noteUntil) { this.noteUntil = 0; this.label(); }
        if (this.asleep) {
            if (this.emoting || this.scene) this.endEmote();
            this.route = [];
            this.prey = undefined;
            this.waiting = 0;
            this.doing = "sleeping";
            this.idleTime = 8;
            if (this.doingFrame < 8) this.sprite("tired", 0);
            else this.sprite("sleeping", Math.floor(this.doingFrame / 4));
            this.doingFrame++;
            return;
        }
        if (this.held > 0) {
            this.held--;
            this.doing = null;
            return this.sprite(this.held % 6 < 3 ? "tired" : "idle", 0);   // happy blinking
        }
        if (this.scene) return this.acting();
        if (this.emoting) {
            const e = this.emoting, i = this.emoteStep++;
            if (i >= e.steps) {
                this.endEmote();
                if (e.next) return this.emote(e.next as EmoteName);
            }
            else {
                this.sprite(...e.frames[Math.floor(i / 2) % e.frames.length]);
                // up and down again, 6 steps per hop
                this.body.style.transform = e.hop ? `translateY(${-Math.round(Math.sin(i % 6 / 6 * Math.PI) * e.hop)}px)` : "";
                return;
            }
        }
        if (this.waiting > 0) {
            this.waiting--;
            return this.sprite("idle", 0);
        }
        if (this.prey) {
            const { prey } = this, dx = this.x - prey.x, dy = this.y - prey.y, far = Math.hypot(dx, dy);
            if (--this.hunt < 0 || !prey.running || !prey.el.isConnected) {
                this.prey = undefined;
                if (prey.el.isConnected) this.caught?.();
            } else if (far > 30) this.run(dx, dy, far, SPEED * 1.8);   // a bit slower, so it never quite gets there
            else this.sprite("alert", 0);
            return;
        }
        if (this.route.length) {
            const [to] = this.route, dx = this.x - to.x, dy = this.y - to.y, far = Math.hypot(dx, dy);
            if (far < 20 || --to.patience < 0) this.route.shift();
            else this.run(dx, dy, far, SPEED * 2);
            return;
        }
        if (typing || this.out) {
            this.doing = null;
            this.doingFrame = 0;
            if (!this.mine && this.out === PULL.length && Math.random() < .75) this.key();
            return this.type(typing);
        }
        const dx = this.x - this.tx, dy = this.y - this.ty, far = Math.hypot(dx, dy);
        if (far < CLOSE) return this.idle();
        this.doing = null;
        this.doingFrame = 0;
        if (this.idleTime > 1) {
            // noticed the mouse moved: a moment of surprise first
            this.sprite("alert", 0);
            this.idleTime = Math.min(this.idleTime, 7) - 1;
            return;
        }
        this.run(dx, dy, far, SPEED);
    }

    private heart() {
        if (!this.el.isConnected) return;
        const el = picture(ICONS.love);
        el.className = "vc-cat-heart";
        el.style.setProperty("--dx", `${Math.random() * 36 - 18}px`);
        el.addEventListener("animationend", () => el.remove());
        this.el.append(el);
    }

    hearts(n: number) {
        for (let i = 0; i < n; i++) setTimeout(() => this.heart(), i * 160);
    }

    pet(note?: string) {
        this.reset();
        this.held = 14;
        this.hearts(5);
        if (note) this.label(note);
    }
}

// ---------- what they do when they bump into each other ----------
type Meet = (a: Cat, b: Cat) => void;
const both = (e: EmoteName): Meet => (a, b) => { a.emote(e); b.emote(e); };
/** b gets a fright and runs around, a runs after it */
const chase = (hunter: EmoteName, runner: EmoteName, turns = 2, after?: Meet): Meet => (a, b) => {
    a.emote(hunter); b.emote(runner);
    let { x, y } = b;
    for (let i = 0; i < turns; i++) {
        // away from the hunter first, then wherever there's room
        const side = i === 0 && b.x > 250 && b.x < innerWidth - 250 ? (b.x >= a.x ? 1 : -1) : x < innerWidth / 2 ? 1 : -1;
        x += side * (150 + Math.random() * 130);
        y += (y < innerHeight / 2 ? 1 : -1) * (Math.random() * 180 - 40);
        b.runTo(x, y);
    }
    a.chase(b, after && (() => after(a, b)));
};
const dogAfterCat = chase("shock", "shock", 5, (dog, cat) => { dog.emote("jump"); cat.emote("angry"); });
const MEET: Record<string, Meet[]> = {   // the names in alphabetical order, a is the first one
    "cat cat": [both("love"), both("spin")],
    "dog dog": [both("jump"), both("spin"), chase("jump", "jump")],
    "bunny bunny": [both("jump"), both("love")],
    "fox fox": [both("dance"), both("spin")],
    "bear bear": [both("dance"), both("love")],
    "mouse mouse": [both("dance"), both("shock")],
    "cat dog": [(a, b) => dogAfterCat(b, a)],
    "cat mouse": [chase("sparkle", "shock")],
    "bunny fox": [(a, b) => chase("sparkle", "shock")(b, a), both("love")],
    "dog fox": [both("jump"), both("dance")],
};
// everyone else. Bears hug
const meet = (a: Cat, b: Cat) => {
    if (a.animal > b.animal) [a, b] = [b, a];
    const bear = a.animal === "bear" || b.animal === "bear";
    pick(MEET[`${a.animal} ${b.animal}`] ?? (bear ? [both("love")] : [both("bonk"), both("love"), both("sparkle"), (x, y) => { x.emote("confused"); y.emote("jump"); }]))(a, b);
};

export interface Friend { id: string; x: number; y: number; coat: string; name: string; asleep: boolean; }   // x, y: 0 to 1

export class Cats {
    private root?: HTMLDivElement;
    private style?: HTMLStyleElement;
    private cats = new Map<string, Cat>();
    private timer?: number;
    private cuddled = new Map<string, number>();
    private met = new Map<string, number>();   // when a pair last bumped into each other. Infinity = they're still touching
    private parties: { cats: Cat[]; steps: number; go: () => void; }[] = [];   // on their way to do an emote together
    touching = true;   // do something when two of them touch
    private rub = { id: "", far: 0, at: 0, x: 0, y: 0 };
    onPet?: (id: string) => void;   // you petted this friend's cat
    mouse = { x: 0.5, y: 0.5 };   // 0 to 1, so it lands in the same spot on a bigger or smaller window

    start() {
        this.style = document.createElement("style");
        this.style.textContent = CSS;
        document.head.append(this.style);
        this.root = document.createElement("div");
        this.root.id = "vc-cats";
        this.root.setAttribute("aria-hidden", "true");
        document.body.append(this.root);
        document.addEventListener("mousemove", this.onMouse, { passive: true });
        this.timer = window.setInterval(this.step, FRAME);
    }

    stop() {
        clearInterval(this.timer);
        document.removeEventListener("mousemove", this.onMouse);
        this.root?.remove();
        this.style?.remove();
        this.root = this.style = undefined;
        this.cats.clear();
        this.cuddled.clear();
        this.met.clear();
        this.parties = [];
    }

    private onMouse = (e: MouseEvent) => {
        this.mouse = { x: Math.min(1, Math.max(0, e.clientX / innerWidth)), y: Math.min(1, Math.max(0, e.clientY / innerHeight)) };
        const mine = this.cats.get("me");
        if (mine) { mine.tx = e.clientX; mine.ty = e.clientY; }
        this.petting(e.clientX, e.clientY);
    };

    // petting = rubbing the mouse on a cat (no clicking, so cats never block what's under them)
    private petting(x: number, y: number) {
        const r = this.rub, now = Date.now();
        const moved = Math.hypot(x - r.x, y - r.y);
        r.x = x; r.y = y;
        const under = [...this.cats].filter(([, c]) => Math.hypot(c.x - x, c.y - y) < 24).sort(([a], [b]) => +(a === "me") - +(b === "me"))[0];
        if (!under) { r.id = ""; return; }
        const [id, cat] = under;
        if (id !== r.id || now - r.at > 600) { r.id = id; r.far = 0; } else r.far += Math.min(moved, 40);
        r.at = now;
        if (r.far < 110) return;   // about three strokes, so just passing over doesn't count
        r.far = -80;               // keep rubbing for more
        cat.pet();
        if (id !== "me") this.onPet?.(id);
    }

    setMine(show: boolean, coat: string) {
        const mine = this.cats.get("me");
        if (!show) { mine?.el.remove(); this.cats.delete("me"); return; }
        const cat = mine ?? this.add("me", 32, 32);
        cat.mine = true;
        cat.look(coat, "");
    }

    private add(id: string, x: number, y: number) {
        const cat = new Cat(x, y);
        this.cats.set(id, cat);
        this.root?.append(cat.el);
        return cat;
    }

    // the friends who are here right now. New ones walk in from the nearest side, gone ones fade away
    setFriends(friends: Friend[]) {
        if (!this.root) return;
        const here = new Set(friends.map(f => f.id));
        for (const [id, cat] of this.cats) {
            if (id === "me" || here.has(id)) continue;
            this.cats.delete(id);
            cat.el.style.opacity = "0";
            setTimeout(() => cat.el.remove(), 400);
        }
        for (const f of friends) {
            const tx = f.x * innerWidth, ty = f.y * innerHeight;
            const cat = this.cats.get(f.id) ?? this.add(f.id, f.x < 0.5 ? 16 : innerWidth - 16, Math.min(Math.max(16, ty), innerHeight - 16));
            cat.tx = tx; cat.ty = ty;
            cat.asleep = f.asleep;
            cat.look(f.coat, f.name);
        }
    }

    pet(id: string, note?: string) { this.cats.get(id)?.pet(note); }

    typing(id: string, ms: number) { this.cats.get(id)?.typing(ms); }
    key() { this.cats.get("me")?.key(); }

    has(id: string) { return this.cats.has(id); }

    /** with friends: they run to each other first, then do it at the same time. Whoever isn't here (or sleeps) is left out */
    emote(id: string, name: EmoteName | DuoName, friends: string[] = [], seed = "") {
        const first = this.cats.get(id);
        if (!first || first.asleep) return;
        const ids = [id, ...new Set(friends)].filter((x, i) => (i === 0 || x !== id) && this.cats.has(x) && !this.cats.get(x)!.asleep).slice(0, name in EMOTES || ANY_NUMBER.includes(name) ? 8 : name === "pyramid" ? 3 : 2);
        const all = ids.map(x => this.cats.get(x)!);
        if (all.length < 2) return first.emote(name in ALONE ? ALONE[name as DuoName] : name as EmoteName);

        if (name === "pyramid" && all.length < 3) name = "jump";   // not enough for that here

        this.parties = this.parties.filter(p => !p.cats.some(c => all.includes(c)));
        for (const c of all) c.reset();
        // no bumping into each other right after (they need time to get there and do it)
        for (const a of ids) for (const b of ids) if (a < b) this.met.set([a, b].sort().join(" "), Date.now() + 15_000);
        if (name === "chase") return chase("shock", "shock", 5, (a, b) => { a.emote("jump"); b.emote("laugh"); })(all[0], all[1]);

        const duo: Scene | undefined = name in DUOS ? DUOS[name as keyof typeof DUOS] : undefined, gap = duo ? 30 : 40;
        all.sort((a, b) => a.x - b.x);
        const order = ids.map(x => this.cats.get(x)!);
        if (name === "pyramid") all.splice(0, 3, ...[all.filter(c => c !== first)[0], first, all.filter(c => c !== first)[1]]);
        const roomX = name === "conga" ? 130 : 0, roomY = name === "conga" ? 85 : 60;
        const middle = (v: number[], room: number, size: number) => Math.min(Math.max(room, v.reduce((x, y) => x + y, 0) / v.length), size - room);
        const x = middle(all.map(c => c.x), Math.max(roomX, 16 + gap * (all.length - 1) / 2), innerWidth), y = middle(all.map(c => c.y), roomY, innerHeight);
        const spots = all.map((c, i) => ({ c, x: x + (i - (all.length - 1) / 2) * gap, y }));
        for (const s of spots) s.c.runTo(s.x, s.y, 150);
        this.parties.push({
            cats: all, steps: 150, go: () => {
                for (const s of spots) s.c.place(s.x, s.y);
                if (!duo) return spots.forEach(s => s.c.emote(name as EmoteName));
                // from the message's ID, so everyone sees the same winner
                const luck = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
                const track = Math.min(260, Math.min(x, innerWidth - x) - 20), dir = x < innerWidth / 2 ? 1 : -1;
                spots.forEach((s, i) => {
                    const place = i - (spots.length - 1) / 2, mine = s.c === first;
                    const role: Role = { side: place < 0 ? -1 : 1, place, first: mine, index: order.indexOf(s.c), win: mine === (luck % 2 === 0), luck: Math.floor(luck / 2), dir, track: Math.max(60, track) };
                    s.c.act(x, y, i => duo(i, role));
                });
            }
        });
    }

    // whoever is there first waits for the others
    private gather() {
        this.parties = this.parties.filter(p => {
            p.cats = p.cats.filter(c => c.el.isConnected && !c.asleep);
            if (p.cats.some(c => c.running) && --p.steps > 0) {
                for (const c of p.cats) if (!c.running) c.waiting = 2;
                return true;
            }
            p.go();
            return false;
        });
    }

    sleepMine(asleep: boolean) {
        const mine = this.cats.get("me");
        if (mine) mine.asleep = asleep;
    }

    private step = () => {
        this.gather();
        for (const cat of this.cats.values()) cat.step();
        // two cats resting next to each other like each other (at most one heart per pair every 20 seconds)
        // (whoever is about to do an emote together is left alone)
        const going = new Set(this.parties.flatMap(p => p.cats));
        const list = [...this.cats].filter(([, c]) => !going.has(c));
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
            const [a, ca] = list[i], [b, cb] = list[j];
            if (this.touching && this.bump([a, b].sort().join(" "), ca, cb)) continue;
            if (ca.busy || cb.busy) continue;
            if (ca.idleTime < 15 || cb.idleTime < 15 || Math.hypot(ca.x - cb.x, ca.y - cb.y) > 60) continue;
            const key = `${a} ${b}`, now = Date.now();
            if (now - (this.cuddled.get(key) ?? 0) < 20_000) continue;
            this.cuddled.set(key, now);
            ca.hearts(1); cb.hearts(1);
        }
    };

    // once when they touch, not again until they've been apart, and at most every 8 seconds
    private bump(key: string, a: Cat, b: Cat) {
        const far = Math.hypot(a.x - b.x, a.y - b.y), last = this.met.get(key), now = Date.now();
        // a dog doesn't wait for that: it goes after any cat nearby, at most every 45 seconds
        if ((a.animal === "dog" && b.animal === "cat") || (a.animal === "cat" && b.animal === "dog")) {
            if (far > 200 || a.busy || b.busy || now - (last ?? 0) < 45_000) return false;
            this.met.set(key, now);
            meet(a, b);
            return true;
        }
        if (far > 60 && last === Infinity) this.met.set(key, now);
        if (far > 36 || a.busy || b.busy || last === Infinity || now - (last ?? 0) < 8000) return false;
        this.met.set(key, Infinity);
        meet(a, b);
        return true;
    }
}
