/*
 * The cats themselves. No Discord or Vencord code in here, so it also runs on a plain page for testing.
 *
 * How a cat moves, naps and scratches is from oneko.js (https://github.com/adryd325/oneko.js), which is also what
 * Vencord's oneko plugin runs. Copyright (c) 2022 adryd, MIT License. Changed here to have more than one cat.
 */

import { Doodle, INK_AT, inkArt } from "./ink";
import { ANIMALS, FACE_NAMES, LAYERS, MARKS, PARTS, PATTERN_NAMES, PEOPLE, PEOPLE_HEADS } from "./animals";
import { RACE_STEPS, type Show } from "./games";
import { ALONE_STEPS, comboOf, Frame, GAP, Job, JOBS } from "./jobs";
import { SPRITE } from "./sprite";
import { loadFont } from "./pixel";
import { climbSeed, emptyTree, Change, hangSeed, isFull, isNewer, LIGHTS, lightLayers, looksLike, mergeTrees, nextRound, noChanges, ornament, readClimb, readHang, SPOTS, STAR, Tree, TREE, treePicture } from "./tree";
import { withoutLetter } from "./fishes";
import { drawWriting, fullMoon, moon, moonBunny, tinyFedora, WRITINGS } from "./moon";
import { DRAGON, dragonBody, dragonEdge, dragonHead, dragonTail, dragonWave, dragonWay, pole, redEnvelope, skyLantern } from "./lunar";
import { burst, countingTo, rocket, spark } from "./newyear";
import { BODY, MECH, mechArm, mechAt, mechBody, mechInside, mechLeg, mechOops, mechScrap, mechSpot } from "./mech";
import { clawArt, pencil, lightBulb, spareTree, tieLights, golfHole, paperPlane, DISHES, aura, basket, beam, BED, bed, blanket, bomb, boxBack, boxFront, fort, pond, POND, deco, isBobber, decoBits, coin, rod, bobber, ufo, beamLight, bowl, treat, dough, oven, puddle, puff, spoon, table, butterfly, cloth, drop, envelope, explosion, feather, flower, HATS, Head, HEADS, litterBox, MATCHING, mud, orb, picture, pillow, poop, rainbow, rainCloud, raindrop, rayGun, rope, sandwich, SNACKS, snowball, snowPile, splash, splat, umbrella, WEAR, yarn, yuck, zap } from "./things";

const SHEETS: Record<string, string> = { cat: SPRITE, ...ANIMALS };
// the order is in everyone's look codes, so new ones go at the very end
const LATER = ["goat"];
export const KINDS = [...Object.keys(SHEETS).filter(k => !PEOPLE.includes(k) && !LATER.includes(k)), ...PEOPLE, ...LATER];
/** catboys, catgirls... and the furry and the protogen. They're drawn in more colours, so they always have to be painted */
export const isPerson = (kind: string) => PEOPLE.includes(kind);
/** the ones that can wear other clothes. Their pictures are made of parts */
const OUTFITS = Object.keys(PARTS.outfit), DRESSED = Object.keys(PARTS.hair), STYLED = DRESSED.filter(k => k !== "furry");
const OUTFIT_NAMES: Record<string, string> = { catboy: "Teal hoodie", catgirl: "Maid dress and headband", foxboy: "Purple kimono", foxgirl: "Shrine outfit", dogboy: "Striped sweater", doggirl: "Overalls", bunnyboy: "Lilac sweater and bow tie", bunnygirl: "Pink dress", furry: "Green top and bandana", wizard: "Wizard robe", knight: "Knight's armour", sailor: "Sailor uniform", frog: "Frog onesie", pyjamas: "Pyjamas", pirate: "Pirate", chef: "Chef", santa: "Santa" };
const HAIR_NAMES: Record<string, string> = { catboy: "Messy and spiky", catgirl: "Twintails", foxboy: "Swept to the side, ponytail", foxgirl: "Long, straight bangs", dogboy: "Fluffy", doggirl: "Bob with a hairpin", bunnyboy: "Parted in the middle", bunnygirl: "Braids" };
const options = (names: string[], labels: Record<string, string>) => [{ label: "Their own", value: "own" }, ...names.map(value => ({ label: labels[value], value }))];
const FACE_LABELS: Record<string, string> = { sparkly: "Sparkly eyes", sleepy: "Sleepy", cat: "Cat eyes", happy: "Happy ^^", wink: "Wink", smug: "Half closed", teary: "Teary", hearts: "Heart eyes", dots: "Dot eyes", calm: "Calm", derp: "One eye squinting", starry: "Starry eyes", angry: "Angry", uwu: "uwu", dizzy: "x_x", catwink: "Cat eyes, winking" };
/** the eyes. (Some faces are only there for their mouth) */
export const FACE_OPTIONS = options(FACE_NAMES.filter(f => f in FACE_LABELS), FACE_LABELS);
// which face each mouth comes from. The place in this list goes to friends, so only add at the end, and 16 is the most
const MOUTHS: [face: string, label: string][] = [["own", "Their own"], ["dots", "Smile"], ["happy", "Open smile"], ["wink", "Big smile"], ["grin", "Grin"], ["cat", "Fang"], ["smug", "Smirk"], ["derp", "Tongue out"], ["sleepy", "Small"], ["teary", "Wobbly"], ["flat", "Straight"]];
export const MOUTH_OPTIONS = [{ label: "Goes with the eyes", value: "match" }, ...MOUTHS.map(([value, label]) => ({ value, label }))];
export const OUTFIT_OPTIONS = options(OUTFITS, OUTFIT_NAMES), HAIR_OPTIONS = options(STYLED, HAIR_NAMES);
/** a catboy is a cat when it comes to dogs, snacks and so on */
const species = (kind: string) => kind === "furry" ? "dog" : kind.replace(/(boy|girl)$/, "");
// [normal, shaded]. The first one is what's in the sheet
export const SKINS = [["#ffdcc2", "#e9b593"], ["#f1c27d", "#d19f5c"], ["#c68642", "#a1682d"], ["#8d5524", "#6d3f18"], ["#5c3a21", "#432814"]];
export const SKIN_OPTIONS = ["Light", "Light tan", "Tan", "Brown", "Dark brown"].map((label, value) => ({ label, value: `${value}` }));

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
// "x", then letters for the animal, colour, pattern (z = none), pattern colour and, if it wears something, that (z = nothing), and for the ones on two legs their skin and, if they swapped those, outfit and hair (z = their own). (Older versions show words they don't know as a white cat.)
// So only ever add new ones at the end of those lists
const COAT_NAMES = Object.keys(COATS);
// (one letter isn't enough for all hats: the ones after the first 25 are "nothing", and which one it is hides in the pattern's colour, where older versions ignore it)
const ONE_LETTER = 25, HIDE = 40;
const letters = (n: number) => String.fromCharCode(97 + Math.floor(n / 26), 97 + n % 26);
const number = (two: string) => (two.charCodeAt(0) - 97) * 26 + two.charCodeAt(1) - 97;
// the face is one more letter at the end. (Older versions show those as a white cat, so it only goes there when you picked one)
export function lookOf(animal: string, coat: string, pattern = "none", second = "auto", hat = "none", skin = 0, outfit = "own", hair = "own", face = "own", mouth = "match") {
    if (hat === "match") hat = isPerson(animal) && MATCHING[outfit !== "own" && DRESSED.includes(animal) ? outfit : animal] || "none";
    const p = PATTERN_NAMES.indexOf(pattern as any), worn = HATS.indexOf(hat), far = Math.max(0, worn - ONE_LETTER + 1), h = far ? ONE_LETTER : worn;
    if (p < 0 && h < 0 && !isPerson(animal)) return (animal === "cat" ? "" : animal) + coat;
    const o = outfit === animal || !DRESSED.includes(animal) ? -1 : OUTFITS.indexOf(outfit), s = hair === animal || !STYLED.includes(animal) ? -1 : STYLED.indexOf(hair);
    const f = DRESSED.includes(animal) ? FACE_NAMES.indexOf(face) : -1, says = DRESSED.includes(animal) ? MOUTHS.findIndex(m => m[0] === mouth) + 1 : 0;   // (which mouth hides in the colour)
    const swapped = (o < 0 && s < 0 && f < 0 ? "" : [o, s].map(i => i < 0 ? "z" : letters(i)[1]).join("")) + (f < 0 ? "" : letters(f)[1]);
    return "x" + letters(KINDS.indexOf(animal))[1] + letters(COAT_NAMES.indexOf(coat) + says * HIDE) + (p < 0 ? "z" : letters(p)[1]) + letters(COAT_NAMES.indexOf(second) + 1 + far * HIDE) + (isPerson(animal) ? (h < 0 ? "z" : letters(h)[1]) + letters(skin)[1] + swapped : h < 0 ? "" : letters(h)[1]);
}
function readLook(look: string): { animal: string; coat: string; pattern: number; second?: string; hat?: string; skin: number; outfit?: string; hair?: string; face?: string; mouth?: string; } {
    if (/^x[a-z]{6,11}$/.test(look)) {
        const animal = KINDS[look.charCodeAt(1) - 97], fur = number(look.slice(2, 4)), coat = COAT_NAMES[fur % HIDE], pattern = look.charCodeAt(4) - 97;
        const also = number(look.slice(5, 7)), far = Math.floor(also / HIDE);
        if (animal && coat && (PATTERN_NAMES[pattern] || pattern === 25))
            return { animal, coat, pattern: pattern === 25 ? -1 : pattern, second: COAT_NAMES[also % HIDE - 1], hat: HATS[far ? ONE_LETTER - 1 + far : look[7] === "z" ? -1 : look.charCodeAt(7) - 97], skin: SKINS[look.charCodeAt(8) - 97] ? look.charCodeAt(8) - 97 : 0, outfit: OUTFITS[look.charCodeAt(9) - 97], hair: STYLED[look.charCodeAt(10) - 97], face: FACE_NAMES[look.charCodeAt(11) - 97], mouth: MOUTHS[Math.floor(fur / HIDE) - 1]?.[0] };
    }
    const animal = KINDS.find(k => k !== "cat" && look.startsWith(k)) ?? "cat";
    return { animal, coat: animal === "cat" ? look : look.slice(animal.length), pattern: -1, skin: 0 };
}

/** a look code (the same word friends get) back into the settings it came from. Nothing if it isn't one */
export function settingsOf(code: string) {
    const word = code.trim().toLowerCase().replace(/^oneko[-:]?/, "");
    if (!/^[a-z]{1,12}$/.test(word)) return;
    const l = readLook(word);
    if (!KINDS.includes(l.animal) || !(l.coat in COATS)) return;
    return {
        animal: l.animal, coat: l.coat, pattern: PATTERN_NAMES[l.pattern] ?? "none", patternColour: l.second ?? "auto", wears: l.hat ?? "none",
        skin: `${l.skin}`, outfit: l.outfit ?? "own", hair: l.hair ?? "own", face: l.face ?? "own", mouth: l.mouth ?? "match",
    };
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

// how it feels: the face it makes for that [eyes, mouth]. The ones on four legs only have dots for eyes, so they get eyebrows
const MOODS = {
    angry: { face: ["angry", "flat"] }, sad: { face: ["teary", "teary"] }, happy: { face: ["happy", "happy"] },
    love: { face: ["hearts", "happy"] }, amazed: { face: ["starry", "happy"] }, dizzy: { face: ["dizzy", "teary"] },
    confused: { face: ["derp", "flat"] }, sleepy: { face: ["sleepy", "sleepy"] }, smug: { face: ["smug", "smug"] },
} as const;
export type Mood = keyof typeof MOODS;
/** the bubbles that go with a face */
const FEELS: Partial<Record<Icon, Mood>> = { angry: "angry", cry: "sad", laugh: "happy", music: "happy", love: "love", kiss: "love", sparkle: "amazed", dizzy: "dizzy", sick: "dizzy", confused: "confused", sleepy: "sleepy" };

/** puts the parts of someone on two legs on top of each other: the picture, and where the fur patterns go */
async function dressed(look: string, mood?: Mood) {
    const { animal, outfit = animal, hair = animal, face: own, mouth: ownMouth = own } = readLook(look), [face, mouth] = mood ? MOODS[mood].face : [own, ownMouth], furry = animal === "furry";
    const faceOf = (style?: string) => PARTS.face[style && style !== "own" ? `${animal}:${style}` : animal];
    const from: Record<string, string> = { animal: PARTS.animal[furry ? "wolf" : species(animal)], outfit: PARTS.outfit[outfit], hair: PARTS.hair[furry ? animal : hair], face: faceOf(face), mouth: faceOf(mouth) };
    const parts = Object.fromEntries(await Promise.all(Object.entries(from).map(async ([k, url]) => [k, (await pixels(url)).data.data] as const)));
    const el = document.createElement("canvas"), w = el.width = 256, h = el.height = 128, g = el.getContext("2d")!;
    const data = g.createImageData(w, h), d = data.data, marks = new Uint8ClampedArray(d.length), [light, shade] = SKINS[0].map(rgb);
    const is = (a: Uint8ClampedArray, i: number, c: RGB) => a[i] === c[0] && a[i + 1] === c[1] && a[i + 2] === c[2];
    for (const [part, layer, onSkin] of LAYERS) {
        const p = parts[part === "face" && onSkin ? "mouth" : part];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4, j = ((layer * h + y) * w * 2 + x) * 4, m = j + w * 4;
            if (p[j + 3] < 128 || onSkin && !is(d, i, light) && !is(d, i, shade)) continue;
            // the furry has fur where the others have skin
            const fur = !furry ? 0 : is(p, j, light) ? 255 : is(p, j, shade) ? 180 : 0;
            for (let k = 0; k < 3; k++) { d[i + k] = fur || p[j + k]; marks[i + k] = p[m + k]; }
            d[i + 3] = 255;
        }
    }
    return { sheet: { el, g, data }, marks };
}

function coloursOf(look: string) {
    const { coat, pattern, second } = readLook(look), name = PATTERN_NAMES[pattern];
    const base = coat === "rainbow" ? WHITE : solid(coat);
    if (!name) return { base, colours: [base, base, base], paws: undefined };
    const colours = PATTERNS[name].colours(base);
    if (second && second !== "rainbow") colours[name === "tuxedo" || name === "socks" ? 2 : 0] = solid(second);
    // white on white (or the like) wouldn't show
    colours.forEach((c, i) => { if (i !== 1 && Math.hypot(c[0] - base[0], c[1] - base[1], c[2] - base[2]) < 40) colours[i] = bright(base) > 128 ? rgb(DARK) : WHITE; });
    const paws = name === "siamese" ? colours[0] : name === "tuxedo" || name === "socks" ? colours[2] : undefined;
    return { base, colours, paws };
}

const painted = new Map<string, Promise<string>>();
/** the whole sheet with the pattern on it */
function paint(look: string, mood?: Mood): Promise<string> {
    const { animal, coat, pattern, skin } = readLook(look);
    const make = async () => {
        const { sheet, marks } = DRESSED.includes(animal) ? await dressed(look, mood) : { sheet: await pixels(SHEETS[animal]), marks: (await pixels(MARKS[animal])).data.data };
        const d = sheet.data.data, w = sheet.el.width;
        const { base, colours } = coloursOf(look);
        const fur = new Map<number, RGB>();
        // pure white and grey are the coat and black is a line. Anything else (clothes, eyes...) stays like it is
        const grey = (i: number) => d[i] === d[i + 1] && d[i] === d[i + 2], isFur = (i: number) => grey(i) && (d[i] === 255 || d[i] === 180);
        const tones = SKINS[0].map((hex, i) => [rgb(hex).join(), rgb(SKINS[skin][i])] as const);
        for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 128 || !isFur(i)) continue;
            const n = i / 4, code = pattern < 0 ? 0 : marks[i + (pattern < 4 ? 0 : 1)] >> 2 * (pattern % 4) & 3;
            const plain = coat === "rainbow" ? rgb(RAINBOW_COLOURS[Math.floor(n % w % 32 / 32 * 6)]) : base;
            const c = code && !(coat === "rainbow" && code === 2) ? colours[code - 1] : plain;
            fur.set(n, d[i] < 255 ? mix(c, [0, 0, 0], .28) : c);   // grey in the sheet = a darker shade
        }
        for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 128) continue;
            const n = i / 4;
            let c = fur.get(n);
            if (!c && !(grey(i) && d[i] === 0)) c = tones.find(([from]) => from === `${d[i]},${d[i + 1]},${d[i + 2]}`)?.[1] ?? [d[i], d[i + 1], d[i + 2]];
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
    // (what it wears isn't in the picture, so that doesn't need a new one)
    const key = JSON.stringify({ ...readLook(look), hat: 0, mood });
    if (!painted.has(key)) painted.set(key, make());
    return painted.get(key)!;
}

// how big everything is on this screen. The whole thing is zoomed, so in here the screen is bigger or smaller instead
let scale = 1;
const wide = () => innerWidth / scale, high = () => innerHeight / scale;

// ---------- little pixel art pictures ----------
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
    dizzy: [".#####...", "#.....#..", "#.###..#.", "#.#..#.#.", "#.#.##.#.", "#..#...#.", ".#....#..", "..####..."].map(l => l.replace(/#/g, "b")),
    sick: ["..#####..", ".#eeeee#.", "#eeeeeee#", "#e##e##e#", "#eeeeeee#", "#e#####e#", ".#eeeee#.", "..#####.."],
    kiss: [".........", ".##...##.", "#rr#.#rr#", "#rrr#rrr#", "#########", "#rpprrrr#", ".#rrrrr#.", "..#####.."],
    rock: [".........", "..####...", ".#gggg##.", "#ggoggggs", "#gggggggs", "#gggggggs", ".#gggggs.", "..#####.."].map(l => l.replace(/s/g, "#")),
    paper: [".######..", ".#oooo##.", ".#obbo##.", ".#ooooo#.", ".#obbbo#.", ".#ooooo#.", ".#obbbo#.", ".#######."],
    scissors: ["#.......#", "##.....##", ".##...##.", "..##.##..", "...###...", ".rr#.#rr.", "r..r.r..r", ".rr...rr."],
    coin: ["...###...", "..#yyy#..", ".#yoyyd#.", ".#yoydy#.", ".#yyydy#.", ".#yyyyd#.", "..#ddd#..", "...###..."],
    fish: [".........", "..####..#", ".#bbbb###", "#bobbbbb#", "#bbbbbbb#", ".#bbbb###", "..####..#", "........."],
    bonk: ["....#....", ".##.#.##.", ".#y#y#y#.", "..#yyy#..", "##yyyyy##", "..#yyy#..", ".#y#y#y#.", ".##.#.##."],
};
export type Icon = keyof typeof ICONS;

const FLAG = ["#########", "#o#o#o#o#", "##o#o#o##", "#o#o#o#o#", "##o#o#o##", "#########", "#........", "#........", "#........", "#........", "#........", "#........", "#........"];
/** how long it stays hidden if nobody finds it, in steps (0.1 s) */
const SEEK_STEPS = 600;

/** the buttons of Discord's that are good to hide behind */
export function hidingPlaces() {
    const W = innerWidth, H = innerHeight;
    return [...document.querySelectorAll<HTMLElement>('button, [role="button"], [class*="avatar"]')].filter(el => {
        if (el.closest("#vc-cats, .vc-px")) return false;
        const r = el.getBoundingClientRect();
        if (r.width < 24 || r.width > 420 || r.height < 18 || r.height > 120 || r.top < 60 || r.bottom > H - 4 || r.left < 24 || r.right > W - 24) return false;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + 2);
        return !!hit && (el.contains(hit) || hit.contains(el) || !!hit.closest(".vc-hiding, #vc-cats"));
    }).map(el => el.getBoundingClientRect());
}
/** behind one of those, so only the top of its head peeks out. at: the nearest one to there (0 to 1), or a random one. cut: how many rows of its picture show */
function hidingSpot(person: boolean, at?: { x: number; y: number; }) {
    const cut = person ? 13 : 19, W = innerWidth, H = innerHeight, all = hidingPlaces();
    const far = (r: DOMRect) => Math.hypot(r.left + r.width / 2 - at!.x * W, r.top + r.height / 2 - at!.y * H);
    const r = (at ? all.sort((a, b) => far(a) - far(b))[0] : all[Math.floor(Math.random() * all.length)]) ?? { left: 40, width: W - 80, top: H };
    // chosen: right in the middle of it. Otherwise anywhere along it
    return { x: (r.left + (at && all.length ? r.width / 2 : 12 + Math.random() * Math.max(0, r.width - 24))) / scale, y: r.top / scale + 16 - cut, cut };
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
    purr: { icon: "love", frames: [["tired", 0]], hop: 1.4, steps: 44, hearts: 7 },
    scratch: { frames: [["scratchSelf", 0], ["scratchSelf", 1], ["scratchSelf", 2]], steps: 18 },
    bonk: { icon: "bonk", frames: [["tired", 0]], hop: 6, steps: 12 },
    zoomies: { icon: "sparkle", frames: [["alert", 0]], steps: 4 },   // ...and then it runs
} satisfies Record<string, Emote>;
export type EmoteName = keyof typeof EMOTES;

// ---------- emotes for two ----------
interface Pose { /** the face it makes, if not the one that goes with the icon */ mood?: Mood; /** no name: it would be over the other one's face */ nameless?: boolean; fall?: number; sink?: number; peek?: number; tap?: boolean; sprite: [name: string, frame: number]; x: number; y?: number; hop?: number; icon?: Icon; hearts?: number; cloud?: boolean; shot?: { x: number; y: number; big?: boolean; }; buried?: boolean; swing?: number; feathers?: number; soot?: boolean; flower?: boolean; wears?: "blush" | "hair" | "longscarf" | "longscarfL"; aura?: boolean; props?: Frame["props"]; hands?: Frame["hands"]; }   // x, y: from the middle. shot: throws a snowball there. swing: holds a pillow, at this angle
/** how often an animal trips you, or yours climbs the tree, when it comes that close */
const CHANCE = .2;

interface Role {
    side: 1 | -1;      // -1: on the left
    place: number;     // -0.5 and 0.5 for two, -1, 0 and 1 for three...
    first: boolean;    // the one who started it
    count: number;     // how many are doing it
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

/** when each one gets the bomb (they take turns), when it goes off and who has it then */
function potato(luck: number, count: number) {
    const passes = 14 - 14 % count + luck % count, at = [12];
    for (let n = 0; n < passes; n++) at.push(at[n] + Math.max(5, 15 - n));
    return { at, boom: at[passes] + 6, loser: passes % count };
}
const circle = (index: number, count: number): [number, number] => {
    const a = index / count * Math.PI * 2 + Math.PI, size = count > 4 ? 85 : 58;
    return [Math.cos(a) * size, Math.sin(a) * size * .6];
};

const DUOS = {
    // everyone eats a sandwich, and then there's one left
    picnic(i, me) {
        const thief = me.luck % me.count === me.index, x = me.place * 34, away = me.dir * Math.min(me.track, 130), seat = (p: Partial<Pose>): Pose => ({ sprite: ["idle", 0], x, ...p });
        if (i >= 172) return;
        if (i < 34) return seat({ sprite: [i < 12 ? "alert" : "idle", 0], hop: i < 12 ? bounce(i, 6, 6) : 0, icon: i < 12 ? "sparkle" : undefined });
        if (i < 72) return seat({ sprite: [i % 6 < 3 ? "idle" : "tired", 0], icon: i > 52 && i < 68 ? "love" : undefined });
        if (i < 88) return seat({ icon: "dots" });   // one left...
        if (!thief) return i < 96 ? seat({ sprite: ["alert", 0], icon: "shock", hop: bounce(i, 8, 8) }) : i < 128 ? seat({ sprite: ["alert", 0], icon: "angry" })
            : i < 148 ? seat({ icon: "confused" }) : seat({ sprite: ["alert", 0], hop: bounce(i, 7), icon: "laugh", hearts: i === 150 ? 2 : 0 });
        const run = (from: number, to: number, t: number) => from + (to - from) * Math.min(1, Math.max(0, t));
        if (i < 94) return { sprite: [x > 0 ? "W" : "E", i], x: run(x, 0, (i - 88) / 6), y: run(0, 8, (i - 88) / 6) };
        if (i < 108) return { sprite: [away > 0 ? "E" : "W", i], x: run(0, away, (i - 94) / 14), y: 8 };
        if (i < 130) return { sprite: [i % 6 < 3 ? "idle" : "tired", 0], x: away, y: 8, icon: "laugh" };
        return i < 148 ? { sprite: [away > 0 ? "W" : "E", i], x: run(away, x, (i - 130) / 18), y: run(8, 0, (i - 130) / 18) } : seat({ sprite: ["tired", 0], icon: "love", hearts: i === 150 ? 2 : 0 });
    },
    // the envelope is drawn by emote()
    letter: (i, me) => i >= 64 ? undefined : me.first ? { sprite: i < 16 ? [toward(me), 1] : ["alert", 0], x: me.side * (i < 16 ? 34 - i * .7 : 23), hop: i > 24 ? bounce(i, 6) : 0, icon: i > 24 && i < 50 ? "sparkle" : undefined }
        : { sprite: [i < 16 ? "idle" : "alert", 0], x: me.side * 23, hop: i > 40 ? bounce(i, 5) : 0, icon: i < 6 ? undefined : i < 20 ? "confused" : i > 40 ? "sparkle" : undefined },
    // a long squeeze, rocking from side to side
    // wrapped up together in one long scarf: a little walk, then cuddled up
    scarf(i, me) {
        if (i >= 130) return;
        const x = me.side * 9, wears = me.side < 0 ? "longscarfL" : "longscarf";
        if (i < 10) return { sprite: [toward(me), i], x: me.side * (28 - i * 1.9) };
        if (i < 18) return { sprite: ["alert", 0], x, wears, icon: me.first ? "sparkle" : undefined };
        if (i < 90) return { sprite: ["idle", 0], x: x + Math.sin((i - 18) / 72 * Math.PI * 2) * 36, hop: bounce(i, 2, 4), wears, icon: me.first && i > 40 && i < 62 ? "music" : undefined };
        return { sprite: [i % 30 < 26 ? "tired" : "idle", 0], x, wears, icon: me.first ? "love" : undefined, hearts: i % 16 === 4 ? 1 : 0 };
    },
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
    // the one who started it against everyone else. The losers end up under a pile of snow
    snowball(i, me) {
        if (i >= 128) return;
        const s = me.first ? -me.dir : me.dir, row = me.first ? 0 : Math.ceil((me.index - 1) / 2) * (me.index % 2 ? 26 : -26);
        const at = { x: s * 75, y: row }, them = { x: -s * 75, y: 0 }, aim = s < 0 ? "scratchWallE" : "scratchWallW";
        if (i < 10) return { sprite: [s < 0 ? "W" : "E", i], x: me.place * 30 + (at.x - me.place * 30) * i / 10, y: row * i / 10 };
        const round = Math.floor((i - 10) / 14), t = (i - 10) % 14;
        if (round < 5) {
            const mine = me.first ? 3 : 8, ouch = me.first ? 0 : 9, hit = (me.luck >> round + (me.first ? 5 : 0)) % 2 === 1;   // where the other one's ball lands
            if (t === mine) return { sprite: [aim, 0], ...at, shot: them };
            if (t >= ouch && t < ouch + 4 && (round > 0 || !me.first)) return hit ? { sprite: ["tired", 0], ...at, icon: "shock" } : { sprite: ["alert", 0], ...at, hop: Math.sin((t - ouch + 1) / 5 * Math.PI) * 22 };
            return { sprite: t < mine && t > mine - 4 ? ["scratchSelf", t] : t > mine && t < mine + 3 ? [aim, 1] : ["idle", 0], ...at };
        }
        if (me.win) return { sprite: i < 90 ? [aim, i >> 2] : ["alert", 0], ...at, shot: i === 88 ? { ...them, big: true } : undefined, hop: i < 96 ? 0 : bounce(i, 10), icon: i < 96 ? undefined : i < 112 ? "sparkle" : "laugh" };
        if (i < 94) return { sprite: ["alert", 0], ...at, icon: i < 86 ? undefined : "shock" };
        return i < 114 ? { sprite: ["tired", 0], ...at, buried: true } : { sprite: ["scratchSelf", i], x: at.x + (i % 2 ? 2 : -2), y: at.y, icon: "laugh" };
    },
    // cheek to cheek
    nuzzle(i, me) {
        if (i >= 56) return;
        const near = Math.max(11, 26 - i);
        return { sprite: ["tired", 0], x: me.side * near + (i > 15 ? Math.round(Math.sin(i / 3) * 3) : 0), y: i > 15 ? Math.round(Math.cos(i / 3)) : 0, icon: me.first && i > 20 ? "love" : undefined, hearts: i % 12 === 4 ? 1 : 0 };
    },
    // caught in the rain... until one of them comes back with an umbrella for everyone
    rain(i, me) {
        if (i >= 160) return;
        const spread = me.place * 28, close = me.place * 19, away = me.dir * (Math.abs(me.place * 28) + 62);
        if (i < 18) return { sprite: i < 12 ? ["idle", 0] : ["alert", 0], x: spread, icon: i < 12 ? undefined : "shock" };
        if (me.first && i < 30) { const to = spread + (away - spread) * (i - 18) / 12; return { sprite: [me.dir > 0 ? "E" : "W", i], x: to }; }
        if (me.first && i < 38) return { sprite: ["alert", 0], x: away, hop: bounce(i, 8, 4), icon: "bulb" };
        if (me.first && i < 52) return { sprite: [me.dir > 0 ? "W" : "E", i], x: away + (close - away) * (i - 38) / 14 };
        if (i < 52) return { sprite: i % 20 < 14 ? ["tired", 0] : ["idle", 0], x: spread + (i % 2 ? 1 : -1), icon: "cry" };
        if (i < 62) return { sprite: ["alert", 0], x: me.first ? close : spread + (close - spread) * (i - 52) / 10, hop: me.first ? 0 : bounce(i, 4, 5), icon: me.first ? undefined : "sparkle" };
        if (i < 116) return { sprite: me.first && i % 24 > 18 ? ["idle", 0] : ["tired", 0], x: close - me.side * Math.min(2, (i - 62) / 8) + Math.round(Math.sin(i / 5)), wears: "blush", icon: i < 70 ? undefined : "love", hearts: i % 16 === (me.first ? 8 : 0) ? 1 : 0 };
        if (i < 128) return { sprite: ["alert", 0], x: close, icon: i > 119 ? "shock" : undefined };
        return { sprite: i % 12 < 6 ? ["alert", 0] : ["tired", 0], x: spread + (close - spread) * Math.max(0, (134 - i) / 6), hop: bounce(i, 8), icon: "sparkle", hearts: i === 136 ? 3 : 0 };
    },
    // a flower to wear, for two minutes
    flower(i, me) {
        if (i >= 60) return;
        if (me.first) return i < 26 ? { sprite: [pawsUp(me), 0], x: me.side * Math.max(18, 34 - i) } : { sprite: ["tired", 0], x: me.side * 22, hop: bounce(i, 3), icon: i > 36 ? "love" : undefined };
        return { sprite: i < 14 ? ["idle", 0] : i < 34 ? ["alert", 0] : ["tired", 0], x: me.side * 18, flower: i === 26, hop: i >= 26 && i < 34 ? Math.sin((i - 26) / 8 * Math.PI) * 12 : 0, icon: i < 14 ? undefined : i < 26 ? "shock" : "love", hearts: i === 30 ? 4 : 0 };
    },
    // charge... and fire
    beam(i, me) {
        if (i >= 108) return;
        const x = me.side * 78, start = me.place * 30;
        if (i < 10) return { sprite: [me.side < 0 ? "W" : "E", i], x: start + (x - start) * i / 10 };
        if (me.first) {
            if (i < 42) return { sprite: [pawsUp(me), 0], x: x + (i > 22 ? i % 2 * 2 - 1 : 0), icon: i < 16 ? undefined : "angry", aura: i > 22 };
            if (i < 66) return { sprite: [pawsUp(me), i], x: x + me.side * Math.min(5, i - 42) + i % 2, aura: true };
            return { sprite: ["alert", 0], x, hop: i > 84 ? bounce(i, 6) : 0, icon: i > 74 ? "sparkle" : undefined };
        }
        if (i < 45) return { sprite: i < 24 ? ["idle", 0] : ["alert", 0], x: x + (i > 34 ? i % 2 : 0), icon: i < 16 ? undefined : i < 28 ? "confused" : "shock" };
        if (i < 64) return { sprite: [AROUND[i % 8], i], x: x + me.side * (i - 45) * 2, hop: Math.sin((i - 45) / 19 * Math.PI) * 34, soot: true };
        return { sprite: [i < 94 ? "idle" : "tired", 0], x: x + me.side * 38, soot: i < 100, icon: i > 74 && i < 94 ? "dots" : undefined };
    },
    // trying so hard to get noticed
    senpai(i, me) {
        if (i >= 96) return;
        const x = me.side * 24;
        if (!me.first) return i < 44 ? { sprite: ["N", 0], x: x + me.side * 6 } : i < 56 ? { sprite: ["alert", 0], x: x + me.side * 6, icon: "shock" } : { sprite: ["idle", 0], x: x + me.side * 6, icon: i > 70 ? "sparkle" : undefined };
        if (i < 46) return { sprite: i % 16 < 8 ? ["tired", 0] : ["alert", 0], x: x + (i % 16 < 8 ? Math.round(Math.sin(i) * 2) : 0), wears: "blush", hop: i % 16 < 8 ? 0 : bounce(i, 10, 4), icon: i % 32 < 16 ? "love" : "sparkle" };
        if (i < 60) return { sprite: ["alert", 0], x, wears: "blush", icon: "shock" };
        return { sprite: i < 70 ? ["tired", 0] : ["sleeping", i >> 2], x, y: 0, wears: "blush", hop: i < 70 ? Math.sin((i - 60) / 10 * Math.PI) * 24 : 0, icon: i < 70 ? undefined : "love", hearts: i === 61 ? 6 : i % 10 === 5 ? 1 : 0 };
    },
    // bonk each other with pillows
    pillow(i, me) {
        if (i >= 112) return;
        const x = me.place * 34, way = me.side < 0 ? 1 : -1, t = (i + me.index * 7) % 14, round = Math.floor((i + me.index * 7) / 14);
        if (i < 78) {
            const hit = i > 8 && t >= 5 && t < 8, ouch = i > 8 && (i + me.index * 7 + 7) % 14 >= 6 && (i + me.index * 7 + 7) % 14 < 9;
            return { sprite: ouch ? ["tired", 0] : [pawsUp(me), round], x: x + (hit ? way * 5 : ouch ? -way * 4 : 0), swing: way * (t < 5 ? -50 : t < 8 ? 70 : 10), feathers: t === 6 && i > 8 ? 3 : 0, hop: t < 5 ? bounce(t, 5, 5) : 0 };
        }
        // one last big one
        if (me.win) return { sprite: i < 90 ? [pawsUp(me), 0] : ["alert", 0], x: x + (i > 85 && i < 90 ? way * 6 : 0), swing: i < 85 ? way * -110 : i < 92 ? way * 90 : undefined, feathers: i === 86 ? 12 : 0, hop: i > 92 ? bounce(i, 8) : 0, icon: i > 92 ? "laugh" : undefined };
        return i < 87 ? { sprite: ["alert", 0], x, icon: "shock" } : { sprite: ["tired", 0], x: x - way * Math.min(22, (i - 87) * 4), hop: Math.max(0, Math.sin((i - 87) / 7 * Math.PI)) * (i < 94 ? 14 : 0), icon: i < 98 ? "bonk" : "laugh" };
    },
    // everyone jumps on top of each other, the one who started it is at the bottom... and has to sneeze
    stack(i, me) {
        const full = 14 + me.count * 9, sneeze = full + 34, up = 10 + me.index * 9, x = me.place * 34;
        if (i >= sneeze + 44) return;
        if (i < up) return { sprite: ["alert", 0], x };
        const sway = (n: number) => Math.round(Math.sin(n / 4) * me.index * (n < full ? .6 : 1.8 + (n - full) / 16)), top = me.index * 21;
        if (i < up + 7) { const p = (i - up) / 7; return { sprite: ["alert", 0], x: x * (1 - p), y: -top * p, hop: me.index ? Math.sin(p * Math.PI) * 16 : 0 }; }
        if (i < sneeze) return { sprite: [i > full + 14 && !me.index ? "tired" : "idle", 0], x: sway(i), y: -top, icon: me.index ? undefined : i > full + 26 ? "shock" : i > full + 12 ? "dots" : undefined };
        const p = Math.min(1, (i - sneeze) / 9);
        return { sprite: [p < 1 ? "alert" : "tired", 0], x: sway(sneeze) * (1 - p) + x * p, y: -top * (1 - p * p), hop: p < 1 ? Math.sin(p * Math.PI) * 12 : i > sneeze + 20 ? bounce(i, 4) : 0, icon: p < 1 ? me.index ? "shock" : "sleepy" : i < sneeze + 20 ? me.index ? "bonk" : "confused" : "laugh" };
    },
    // a robot made of boxes: the one who started it does the arms, the other one the legs. The robot itself is in emote()
    mech(i, me) {
        const M = MECH, oops = mechOops(me.luck), home = me.side * 32;
        if (i >= M.END) return;
        const r = mechAt(i, { dir: me.dir, luck: me.luck, room: Math.min(1, me.track / 100) }), enter = me.first ? M.ON : M.IN;
        if (i < enter) return { sprite: ["alert", 0], x: home, hop: i < M.BODY + 4 ? bounce(i, 6) : 0, icon: i > M.LEGS && i < M.BODY + 5 ? "sparkle" : undefined };
        const seat = me.first ? -35 : -8;   // looking out of the top, or through the hole
        if (i < enter + 7) { const p = (i - enter) / 7; return { sprite: ["alert", 0], x: home * (1 - p), y: seat * p, hop: Math.sin(p * Math.PI) * 38, nameless: !me.first }; }
        if (i < M.CRASH) {
            const feet = mechSpot(0, seat, r.lean), pose = (p: Partial<Pose>): Pose => ({ sprite: ["idle", 0], x: r.x + feet.x, y: feet.y - (r.legs[0] || r.legs[1] ? 1 : 0), fall: Math.round(r.lean), nameless: !me.first, ...p }), t = i - M.OOPS;
            if (i < M.WALK) return pose({ sprite: ["alert", 0], icon: me.first && i > M.ARMS + 5 ? "sparkle" : undefined });
            if (i < M.STOP) return pose({ icon: me.first ? "laugh" : undefined });
            if (i < M.BACK) return pose({ sprite: ["alert", 0], icon: me.first ? "bulb" : undefined });
            if (i < M.OOPS) return pose({ sprite: ["alert", 0], icon: me.first ? "angry" : undefined });   // no, the other way!
            if (i < M.RUN) {
                if (oops === 0) return pose(me.first ? { sprite: [t % 8 < 4 ? "alert" : "tired", 0], icon: t > 5 ? "bonk" : undefined } : { sprite: ["idle", 0] });
                if (oops === 1) return pose({ sprite: ["tired", 0], icon: me.first ? "confused" : undefined });
                return pose({ sprite: ["alert", 0], icon: me.first ? t < 6 ? undefined : t < 14 ? "shock" : "dots" : undefined });
            }
            return pose({ sprite: ["alert", 0], icon: me.first ? "shock" : undefined });
        }
        // thrown out of it
        const end = mechAt(M.CRASH, { dir: me.dir, luck: me.luck, room: Math.min(1, me.track / 100) }).x, p = Math.min(1, (i - M.CRASH) / 9), from = me.first ? 35 : 10, to = me.first ? 46 : -26;
        return { sprite: [p < 1 ? "alert" : i < M.END - 20 ? "tired" : "idle", 0], x: end + me.dir * (from + (to - from) * p), y: 0, hop: p < 1 ? Math.sin(p * Math.PI) * 24 : i > M.CRASH + 26 ? bounce(i, 5) : 0, icon: p < 1 ? "shock" : i < M.CRASH + 24 ? "bonk" : "laugh" };
    },
    // a bomb goes round, faster and faster
    potato(i, me) {
        const { at, boom, loser } = potato(me.luck, me.count), [x, y] = circle(me.index, me.count);
        if (i >= boom + 46) return;
        if (i < 10) { const p = i / 10; return { sprite: ["alert", 0], x: me.place * 30 * (1 - p) + x * p, y: y * p }; }
        if (i >= boom) {
            if (me.index === loser) return { sprite: [i < boom + 34 ? "idle" : "tired", 0], x, y, soot: true, hop: i < boom + 6 ? Math.sin((i - boom) / 6 * Math.PI) * 26 : 0, icon: i > boom + 12 && i < boom + 34 ? "dots" : undefined };
            return { sprite: [i < boom + 10 ? "alert" : "tired", 0], x, y, hop: i < boom + 10 ? 0 : bounce(i, 5), icon: i < boom + 10 ? "shock" : "laugh" };
        }
        const now = at.filter(t => t <= i).length - 1, holds = now >= 0 && now % me.count === me.index;
        return { sprite: ["alert", 0], x: x + (holds ? i % 2 * 2 - 1 : 0), y, hop: holds ? bounce(i, 6, 4) : 0, icon: holds && i > boom - 30 ? "shock" : undefined };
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
    // everyone carries a piece of a dragon. The dragon itself is in emote()
    dragon(i, me) {
        if (i >= DRAGON.STEPS + 14) return;
        const { STEPS, APART } = DRAGON, p = dragonWay(Math.min(i, STEPS), me.index * APART + 16), join = Math.min(1, i / 14);
        if (i >= STEPS) return { sprite: ["alert", 0], x: p.x, y: p.y, hop: bounce(i - STEPS, 12, 7), icon: "sparkle" };
        return { sprite: [direction(p.dx, p.dy), i >> 1], x: me.place * 30 * (1 - join) + p.x * join, y: p.y * join, hop: i % 8 < 4 ? bounce(i, 4, 4) : 0, icon: me.first && i % 40 < 20 ? "music" : undefined };
    },
} satisfies Record<string, Scene>;
const ANY_NUMBER = ["dragon", "picnic", "hug", "highfive", "cuddle", "conga", "snowball", "pillow", "stack", "potato", "rain"];   // the others are for two (or three)
export const TRIOS: DuoName[] = ["pyramid", "conga"];
export type DuoName = keyof typeof DUOS | "chase";
export const DUO_NAMES = [...Object.keys(DUOS), "chase"] as DuoName[];
const ALONE: Record<DuoName, EmoteName> = {   // when the friend isn't here
    scarf: "love", hug: "love", kiss: "love", highfive: "jump", boop: "confused", pat: "love", cuddle: "nap", waltz: "spin",
    mech: "confused", leapfrog: "jump", fight: "angry", race: "zoomies", rps: "confused", chase: "zoomies", snowball: "confused", beam: "angry", senpai: "love", nuzzle: "purr", rain: "cry", picnic: "jump", letter: "sparkle", flower: "love", pillow: "angry", stack: "jump", potato: "shock",
    pyramid: "jump", conga: "dance", dragon: "dance",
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

export const CAT_CSS = `
#vc-cats { position: fixed; inset: 0; z-index: 9998; overflow: hidden; pointer-events: none; }
.vc-cat { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transform-origin: 16px 28px; transition: opacity .4s; }
.vc-cat-body { width: 32px; height: 32px; image-rendering: pixelated; background-image: url(${SPRITE}); background-blend-mode: multiply; mask-image: url(${SPRITE}); }
.vc-cat-body, .vc-cat-wear { transform-origin: 16px 28px; }
.vc-cat-wear { position: absolute; inset: 0; }
.vc-cat-gold > .vc-cat-body, .vc-cat-gold > .vc-cat-wear { filter: url(#vc-cat-8bit) grayscale(1) sepia(1) saturate(4.5) hue-rotate(-6deg) brightness(1.02); }
.vc-cat-soot .vc-cat-body { filter: brightness(.22) !important; }
.vc-cat-flour > .vc-cat-body, .vc-cat-flour > .vc-cat-wear { filter: grayscale(.8) contrast(.4) brightness(1.6) !important; }
#vc-cats > .vc-tree { position: absolute; left: 0; top: 0; width: 60px; height: 86px; transform-origin: 50% 98%; }
.vc-tree canvas { position: absolute; left: 0; top: 0; image-rendering: pixelated; }
.vc-ny > span { position: absolute; left: 6px; top: 6px; transform: translate(-50%, -50%); white-space: nowrap; color: #ffe08a; font: 20px/1 VcPixel, monospace; text-shadow: 2px 0 #000, -2px 0 #000, 0 2px #000, 0 -2px #000, 2px 2px #000, -2px -2px #000, 2px -2px #000, -2px 2px #000; }
.vc-ny-big > span { color: #fff; font-size: 50px; }
.vc-red-envelope { pointer-events: auto; cursor: pointer; }
.vc-sky-moon { pointer-events: auto; cursor: pointer; }
.vc-sky-lantern { filter: drop-shadow(0 0 5px #ffb04d); }
.vc-tree > .vc-tree-green { pointer-events: auto; cursor: pointer; touch-action: none; }
.vc-tree > .vc-tree-light { visibility: hidden; }
.vc-tree.vc-tree-full > .vc-tree-light { visibility: visible; animation: vc-cat-twinkle 1.4s steps(1) infinite; }
.vc-tree.vc-tree-full > .vc-tree-light + .vc-tree-light { animation-delay: -.7s; }
.vc-tree.vc-tree-lit > .vc-tree-light { visibility: visible; animation: none; }
.vc-tree.vc-tree-lit > .vc-tree-light + .vc-tree-light { animation: vc-tree-glow 2.4s steps(6) infinite alternate; }
.vc-tree.vc-tree-lit > .vc-tree-light + .vc-tree-light + .vc-tree-light { animation-delay: -2.4s; }
.vc-present { position: absolute; image-rendering: pixelated; pointer-events: auto; cursor: pointer; }
.vc-present-ready { animation: vc-present-hop 1.6s steps(2) infinite; }
.vc-present-ready + .vc-present-ready { animation-delay: -.5s; }
.vc-present-ready + .vc-present-ready + .vc-present-ready { animation-delay: -1.1s; }
@keyframes vc-present-hop { 0%, 60%, 100% { transform: none; } 70% { transform: translateY(-4px) rotate(-6deg); } 85% { transform: translateY(-3px) rotate(6deg); } }
@media (prefers-reduced-motion: reduce) { .vc-present-ready { animation: none; } }
@keyframes vc-tree-glow { from { opacity: 1; } to { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .vc-tree.vc-tree-full > .vc-tree-light, .vc-tree.vc-tree-lit > .vc-tree-light + .vc-tree-light { animation: none; } }
.vc-cat .vc-cat-aura { left: -7px; top: -20px; opacity: .85; }
.vc-cat-ghost { position: absolute; left: 0; top: 0; }
.vc-cat .vc-cat-pillow { left: 8px; top: 6px; transform-origin: 8px 6px; }
#vc-cats > .vc-cat-feather { animation: vc-cat-feather 1.6s ease-out forwards; }
@keyframes vc-cat-feather { from { transform: translate(var(--x), var(--y)); } 30% { transform: translate(calc(var(--x) + var(--dx)), calc(var(--y) - 22px)) rotate(120deg); opacity: 1; } to { transform: translate(calc(var(--x) + var(--dx) * 1.5), calc(var(--y) + 22px)) rotate(300deg); opacity: 0; } }
.vc-cat-beam { position: absolute; left: 0; top: 0; height: 22px; transform-origin: 50% 50%; background: linear-gradient(#0000 45%, #ff4050 45% 55%, #0000 55%); opacity: .55; }
.vc-cat-beam.vc-cat-fire { background: linear-gradient(#ff203000, #ff2030 25%, #ffd0d0 42% 58%, #ff2030 75%, #ff203000); opacity: .9; }
.vc-cat-beam.vc-cat-fade { opacity: 0; transition: opacity .3s; }
.vc-cat-laser { position: absolute; left: -4px; top: -4px; width: 8px; height: 8px; border-radius: 50%; background: #ff2020; box-shadow: 0 0 3px 1px #ff5050, 0 0 12px 5px #ff000080; }
.vc-cat .vc-cat-pile { left: 1px; top: 18px; }
#vc-cats > canvas { position: absolute; left: 0; top: 0; image-rendering: pixelated; }
.vc-cat-flykey { width: 4px; height: 4px; box-sizing: border-box; position: absolute; left: 14px; top: 22px; background: #dfe3ea; border: 1px solid #000; animation: vc-cat-flykey .8s linear forwards; }
@keyframes vc-cat-flykey { 40% { transform: translate(calc(var(--dx) * .5), var(--up)) rotate(200deg); opacity: 1; } to { transform: translate(var(--dx), 26px) rotate(480deg); opacity: 0; } }
.vc-cat-keyboard { position: absolute; inset: 0; transform-origin: 16px 26px; }
.vc-cat canvas { position: absolute; image-rendering: pixelated; }
.vc-cat .vc-cat-box { left: -3px; top: 18px; }
.vc-cat .vc-cat-box-back { top: 14px; }
.vc-cat .vc-cat-fort { left: -6px; top: -6px; }
.vc-cat .vc-cat-lights { animation: vc-cat-twinkle 1.4s steps(1) infinite; }
.vc-cat .vc-cat-lights + .vc-cat-lights { animation-delay: -.7s; }
@keyframes vc-cat-twinkle { 50% { opacity: .25; } }
@media (prefers-reduced-motion: reduce) { .vc-cat .vc-cat-lights { animation: none; } }
.vc-cat-flash { position: absolute; left: 0; top: 0; background: radial-gradient(#fff 40%, #fff0 75%); }
.vc-cat-cloud { left: -11px; top: -5px; }
.vc-cat-bubble { left: 20px; bottom: 26px; animation: vc-cat-pop .2s steps(3); }
.vc-cat-bubble.vc-cat-named { left: 9px; bottom: 48px; }
.vc-cat-bubble.vc-cat-top { left: 34px; bottom: 8px; }
@keyframes vc-cat-rainbow { to { filter: hue-rotate(360deg); } }
@keyframes vc-cat-pop { from { transform: translateY(6px); opacity: 0; } }
.vc-cat-name { position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); transform-origin: 50% 100%; zoom: var(--vc-cat-name, 1); max-width: 190px; padding: 1px 6px; overflow: hidden;
    background: #000a; color: #fff; font: 10px/1.5 VcPixel, var(--font-primary, sans-serif); -webkit-font-smoothing: none; white-space: nowrap; text-overflow: ellipsis; }
#vc-cats > .vc-pond, .vc-pond-gear { position: absolute; left: 0; top: 0; }
.vc-pond, .vc-pond-gear { transition: opacity .15s; }
#vc-cats > :is(.vc-pond, .vc-pond-gear).vc-pond-ghost { opacity: .15; }
.vc-pond canvas, .vc-pond-gear canvas { display: block; image-rendering: pixelated; }
#vc-cats > .vc-pond-gear { transform-origin: 0 0; }
.vc-pond-gear i { position: absolute; left: 39px; top: 26px; animation: vc-pond-calm 1.8s steps(2) infinite; }
.vc-pond-deco { position: absolute; }
.vc-pond-deco:is([data-deco=ducks], [data-deco=swan], [data-deco=boat]) { animation: vc-pond-calm 1.4s steps(2) infinite alternate; }
.vc-pond-deco[data-deco=koi] { opacity: .75; animation: vc-pond-koi 14s linear infinite; }
.vc-pond-deco:is([data-deco=lanterns], [data-deco=campfire], [data-deco=fireflies]) { filter: drop-shadow(0 0 4px #ffd23f); animation: vc-pond-glow 2.6s steps(3) infinite alternate; }
@keyframes vc-pond-koi { 0% { transform: translateX(0); } 48% { transform: translateX(-28px); } 50% { transform: translateX(-28px) scaleX(-1); } 98% { transform: scaleX(-1); } 100% { transform: translateX(0); } }
@keyframes vc-pond-glow { from { filter: drop-shadow(0 0 2px #ffd23f); } to { filter: drop-shadow(0 0 6px #ffd23f); } }
.vc-pond-gear[data-bob=nibble] i { animation: vc-pond-nibble .24s steps(2) infinite; }
.vc-pond-gear[data-bob=bite] i { animation: none; transform: translateY(4px); clip-path: inset(0 0 4px); }
.vc-pond-gear[data-bob=bite] > canvas { animation: vc-pond-nibble .16s steps(2) infinite; }
.vc-pond-gear[data-bob=out] i { display: none; }
.vc-pond-gear s { position: absolute; left: 34px; top: 30px; width: 17px; height: 6px; box-sizing: border-box; border: 1px solid #fff; opacity: 0; }
.vc-pond-gear[data-bob=bite] s { animation: vc-pond-ring .45s steps(4) infinite; }
#vc-cats > .vc-pond-sign { position: absolute; left: 0; top: 0; pointer-events: auto; cursor: pointer; border: 0; padding: 3px 7px; background: #d6487e; color: #fff; font: 10px/1.3 VcPixel, var(--font-primary, sans-serif); -webkit-font-smoothing: none; white-space: nowrap; box-shadow: 0 -1px #120d1c, 0 1px #120d1c, -1px 0 #120d1c, 1px 0 #120d1c, inset 1px 1px #ffffff50; }
#vc-cats > .vc-pond-sign:hover { filter: brightness(1.15); }
#vc-cats > .vc-pond-sign:disabled { background: #54467a; cursor: default; }
@keyframes vc-pond-calm { to { transform: translateY(2px); } }
@keyframes vc-pond-nibble { to { transform: translateY(2px); } }
@keyframes vc-pond-ring { from { transform: scale(.4); opacity: 1; } to { transform: scale(1.5); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .vc-pond-gear i, .vc-pond-gear > canvas, .vc-pond-gear s, .vc-pond-deco { animation: none !important; } }
.vc-cat-heart { left: 12px; top: -4px; animation: vc-cat-heart 1.2s ease-out forwards; }
@keyframes vc-cat-heart { from { opacity: 1; transform: translate(0, 0) scale(.6); } to { opacity: 0; transform: translate(var(--dx), -38px) scale(1.15); } }
#oneko { display: none !important; }
`;   // (#oneko is the normal plugin's cat: hidden so you don't have two)

const BEDTIME = 45_000;
const MERCY = 60_000;
/** steps from the first paw on the tree until it hits the floor */
const CRASH = 37;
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
    private person = false;
    dodging = false;             // the laser game: goes wherever its owner's mouse is, fast
    scorched = 0;                // got hit, until then
    size = 1;                    // from a shrink or growth ray...
    private sizeTo = 1;
    private sizeUntil = 0;       // ...until then
    mine = false;
    look_ = "";
    fur = "#ffffff";
    private typingUntil = 0;
    private keyboard?: HTMLDivElement;
    private out = 0;             // how far it has pulled the keyboard out, see PULL
    private keys = 0;            // how often it hit the keyboard
    private lastKey = 0;
    private rageUntil = 0;
    private raging = false;
    private wear = document.createElement("div");
    private pieces = new Map<string, HTMLCanvasElement>();
    private hat?: string;
    private cell = "3,3";
    inCall = false;              // wears headphones
    talking = false;
    private snacks = 0;          // more than 2 and it gets chonky
    private digest = 0;          // when the next one is gone
    private pile?: HTMLCanvasElement;
    since = Date.now();          // when its owner last did something
    bedAt?: { x: number; y: number; };   // nap time: its spot in the bed
    slot = -1;
    stolen?: string;             // it took this from someone...
    robbed = false;              // ...and this is who it was from
    tripped = 0;                 // when someone last tripped it...
    raided = 0;                  // ...and when someone last stole from it
    lure?: { x: number; y: number; };   // the laser pointer
    private soot = false;
    private extra?: string;      // only during a scene
    private flames?: HTMLCanvasElement;
    bloom = 0;                   // wears a flower until then
    private pillow?: HTMLCanvasElement;
    fluff?: (x: number, y: number, n: number) => void;
    private wasCell = "";        // the bell swings for a moment after it moved
    private swings = 0;
    private back = document.createElement("div");   // what it wears behind it
    private box?: { i: number; depth: number; want: number; next: number; front: HTMLCanvasElement; behind: HTMLCanvasElement; lights: HTMLCanvasElement[]; knocked: number; slots: number; napping: boolean; fort: boolean; };
    private boxFort = false;                     // a blanket fort instead
    inside?: Cat;                                // in a friend's box: drawn inside theirs
    private napFrame = 0;
    private jobs: Job[] = [];                    // what it does in its outfit when it's bored...
    private job?: { what: Job; i: number; luck: number; props: Props; at: number; };   // ...and now
    private stage?: Props;                       // what it holds in an emote together
    outfit = "";
    buddy?: () => boolean;                       // someone next to it joins in
    private told = false;                        // on purpose: it doesn't stop when the mouse moves
    toss?: (x: number, y: number, toX: number, toY: number, big?: boolean) => void;

    constructor(x: number, y: number) {
        this.x = this.tx = x; this.y = this.ty = y;
        this.el.className = "vc-cat";
        this.body.className = "vc-cat-body";
        this.tag.className = "vc-cat-name";
        this.wear.className = "vc-cat-wear";
        this.back.className = "vc-cat-wear";
        this.el.append(this.back, this.body, this.wear, this.tag);
        this.el.addEventListener("click", e => { if (this.el.style.pointerEvents === "auto") { e.stopPropagation(); this.tapped?.(); } });
        this.sprite("idle", 0);
        this.move();
    }

    look(look: string, name: string) {
        if (look !== this.look_) {   // (only when it changes, or the rainbow starts over every time)
            this.look_ = look;
            const { animal, coat, pattern, hat, skin, outfit } = readLook(look), style = this.body.style, sheet = `url(${SHEETS[animal]})`;
            const colour = COATS[coat as Coat] ?? COATS.white, rainbow = colour === "rainbow";
            this.animal = species(animal);
            this.person = isPerson(animal);
            this.hat = hat;
            this.outfit = outfit ?? animal;
            this.jobs = JOBS[this.outfit] ?? [];
            this.dropJob();
            this.fur = colour && !rainbow ? colour : rainbow ? "#ffe55c" : FUR_BLACK;
            const paws = pattern >= 0 && !this.person && coloursOf(look).paws;
            if (/(boy|girl)$/.test(animal)) this.fur = SKINS[skin][0];
            if (paws) this.fur = `rgb(${paws.join()})`;
            this.dropKeyboard();   // (it makes a new one with the right paws, if it's typing)
            const parts = DRESSED.includes(animal);   // (there's nothing to show yet, so it keeps what it had)
            if (!parts) style.maskImage = sheet;
            if (!parts) style.backgroundImage = rainbow ? `${sheet}, ${RAINBOW}` : sheet;
            style.animation = rainbow ? "vc-cat-rainbow 4s linear infinite" : "";
            if (!parts) style.backgroundColor = rainbow ? "" : colour || COATS.white;
            if (!parts) style.filter = colour ? "" : "invert(.88)";
            const mood = this.mood = parts ? this.mood : undefined;
            this.canFeel = parts;
            if (pattern >= 0 || this.person) paint(look, mood).then(url => {
                if (this.look_ !== look || this.mood !== mood) return;
                style.maskImage = style.backgroundImage = `url(${url})`;
                style.backgroundColor = style.filter = "";
            }, () => { });   // then it's just the colour
        }
        this.name = name;
        this.label();
    }

    private mood?: Mood;         // the face it makes now...
    private canFeel = false;     // (the ones on four legs have no such faces)
    private feeling?: Mood;      // ...because of what it's doing. (Otherwise it goes with the bubble)
    private get feels() { return this.scene && this.feeling || this.icon && FEELS[this.icon]; }
    /** makes a face that goes with how it feels, and its own one again after that */
    private makeFace() {
        const mood = this.canFeel ? this.feels : undefined, look = this.look_;
        if (mood === this.mood) return;
        this.mood = mood;
        paint(look, mood).then(url => {
            if (this.look_ === look && this.mood === mood) this.body.style.maskImage = this.body.style.backgroundImage = `url(${url})`;
        }, () => { });   // then it keeps the one it has
    }

    private label(note?: string) {
        if (note) this.noteUntil = Date.now() + 3000;
        else if (Date.now() < this.noteUntil) return;
        const text = note ?? this.name;
        if (this.tag.textContent !== text) this.tag.textContent = text;
        this.tag.style.display = text && (note || this.noteUntil || !this.napping) ? "" : "none";   // (names would cover each other in the bed)
    }

    private move() { this.el.style.transform = `translate(${Math.round(this.x - 16 - (this.inside ? this.inside.x - 16 : 0))}px, ${Math.round(this.y - 16 - (this.inside ? this.inside.y - 16 : 0))}px)${this.size === 1 ? "" : ` scale(${this.size.toFixed(2)})`}`; }

    /** tiny or huge, for 20 seconds */
    zapped(grow: boolean) {
        this.sizeTo = grow ? 2.4 : .45;
        this.sizeUntil = Date.now() + 20_000;
    }

    private resize() {
        if (this.sizeUntil && Date.now() >= this.sizeUntil) { this.sizeUntil = 0; this.sizeTo = 1; }
        if (this.size === this.sizeTo) return;
        // wobbles there
        const left = this.sizeTo - this.size;
        this.size = Math.abs(left) < .04 ? this.sizeTo : this.size + left * (this.frames % 3 === 2 ? -.25 : .45);
        this.tag.style.transform = this.size === 1 ? "" : `translateX(-50%) scale(${(1 / this.size).toFixed(2)})`;   // the name stays readable
        this.move();
    }

    private sprite(name: string, frame: number) {
        const [x, y] = SPRITES[name][frame % SPRITES[name].length];
        this.cell = `${x},${y}`;
        this.body.style.backgroundPosition = this.body.style.maskPosition = `${-x * 32}px ${-y * 32}px`;
    }

    /** for the dress-up room: stands still like this */
    pose(name: string, frame: number) { this.sprite(name, frame); this.dress(); }

    get napping() { return !!this.bedAt && this.napFrame > 0; }
    /** any kind of sleeping: Discord is minimised, it's in the bed or in its box, or it's only a little nap */
    get sleeping() { return this.asleep || this.napping || !!this.box?.napping || this.emoting === EMOTES.nap; }
    note(text: string) { this.label(text); }

    /** how wide it is */
    private get width() { return 1 + Math.min(5, Math.max(0, this.snacks - 2)) * .13; }

    /** what someone drew on its face. Nothing = washed off */
    ink(drawing?: Doodle) {
        for (const view of ["front", "side"]) { this.pieces.get(`ink ${view}`)?.remove(); this.pieces.delete(`ink ${view}`); }
        this.inkOn = !!drawing;
        if (drawing) for (const view of ["front", "side"]) {
            const el = inkArt(drawing, view === "side");
            el.style.display = "none";
            this.pieces.set(`ink ${view}`, el);
            this.wear.prepend(el);   // (glasses and hats go over it)
        }
    }
    inkOn = false;
    surprised = true;            // it knows there's something on its face
    /** where its eyes are now, in the 32 by 32 picture */
    get eyes() { return (this.person ? PEOPLE_HEADS : HEADS)[this.cell].eyes as [number, number]; }

    /** makes this look like its body does right now */
    copyTo(el: HTMLElement) { el.style.cssText = this.body.style.cssText; }

    /** this many pixels off the ground */
    private up = 0;
    private lift(up: number) {
        this.up = Math.round(up);
        const { width } = this;
        const high = this.up + Math.round(this.tilt && 10 * (1 - Math.cos(this.tilt * Math.PI / 180)));   // (it turns around its feet)
        this.body.style.transform = this.wear.style.transform = this.back.style.transform = `${high ? `translateY(${-high}px)` : ""}${this.tilt ? ` rotate(${this.tilt}deg)` : ""}${width > 1 || this.flat ? ` scale(${width * (1 + this.flat * .5)}, ${(1 + (width - 1) * .25) * (1 - this.flat * .8)})` : ""}`;
    }
    flat = 0;         // melting, 0 to 1
    private tilt = 0; // falling over, in degrees
    get fallen() { return this.tilt !== 0; }
    heading: 1 | -1 = 1;       // the side it last ran to
    sprinting = false;         // on its way to a mouse that is far away
    private shiny = false;
    golden = 0;       // the Konami code, until then
    tied = 0;         // to the Christmas tree, until then
    knot?: () => void;   // ...and this pulls it back there, after something else got in between
    private dusty = false;
    floury = 0;       // the cake went wrong, until then
    alien = 0;        // wears what the UFO gave it, until then
    /** in the UFO */
    gone(on: boolean) { this.taken = on; this.el.style.visibility = on ? "hidden" : ""; }
    private taken = false;

    eat() {
        this.snacks = Math.min(8, this.snacks + 1);
        this.digest = Date.now() + 60_000;
        this.lift(0);
    }

    /** puts what it's wearing in the right place for the picture it has now */
    dress() {
        if (this.snacks && Date.now() >= this.digest) { this.snacks--; this.digest = Date.now() + 60_000; this.lift(0); }
        if (this.job && this.job.at !== this.frames) this.dropJob();   // something else came up
        const h: Head = (this.person ? PEOPLE_HEADS : HEADS)[this.cell];
        const alien = Date.now() < this.alien, feels = this.feels, extra = !this.sleeping && (feels === "sad" ? "tears" : feels === "angry" && !this.canFeel && (this.fur === FUR_BLACK ? "lightbrows" : "brows"));
        this.makeFace();
        if (this.shiny !== Date.now() < this.golden) this.el.classList.toggle("vc-cat-gold", this.shiny = !this.shiny);
        if (this.dusty !== Date.now() < this.floury) this.el.classList.toggle("vc-cat-flour", this.dusty = !this.dusty);
        const on = new Set([alien && "alien", !alien && !this.robbed && this.hat, this.hat === "bell" && !this.robbed && "ball", this.hat === "propeller" && !this.robbed && "blade", this.stolen && `${this.stolen} stolen`, this.soot && "soot", this.extra, extra, Date.now() < this.bloom && "flower", this.inCall && "headphones", this.talking && !this.asleep && this.frames % 4 < 2 && "mouth"].filter(x => !!x).map(x => `${h.view} ${x}`));
        for (const [key, el] of this.pieces) if (!on.has(key)) el.style.display = "none";
        for (const key of on) {
            const [view, name, stolen] = key.split(" "), piece = WEAR[name as string]?.[view as "front"], spot = piece && (name === "mouth" && h.mouth || h[piece.on]);
            let el = this.pieces.get(key as string);
            if (!piece || !spot) { if (el) el.style.display = "none"; continue; }
            if (!el) {
                this.pieces.set(key as string, el = picture(piece.art));
                (piece.behind ? this.back : this.wear).append(el);
            }
            const left = spot[0] - piece.at[0];
            el.style.display = "";
            // a stolen hat goes on top of its own
            el.style.top = `${spot[1] - piece.at[1] - (stolen && piece.on === "hat" && !this.robbed && this.hat && WEAR[this.hat].front?.on === "hat" ? 7 : 0)}px`;
            el.style.left = `${h.mirrored ? 32 - left - piece.art[0].length : left}px`;
            const swing = name === "ball" && (this.cell !== this.wasCell || this.swings > 0) ? (this.frames % 4 < 2 ? 1 : -1) : 0;
            el.style.transform = `${swing ? `translateX(${swing}px)` : ""}${name === "blade" ? `scaleX(${this.swings > 0 ? [1, .6, .2, .6][this.frames % 4] : [1, .8, .5, .2, .5, .8][(this.frames >> 1) % 6]})` : ""}${h.mirrored ? " scaleX(-1)" : ""}`;
        }
        const ink = this.inkOn && h.eyes && h.view !== "back" ? this.pieces.get(`ink ${h.view}`) : undefined, at = INK_AT[h.view as "front" | "side"];
        if (!ink) return;
        ink.style.display = "";
        ink.style.top = `${h.eyes![1] - at[1]}px`;
        ink.style.left = `${h.mirrored ? 32 - h.eyes![0] + at[0] - ink.width : h.eyes![0] - at[0]}px`;
        ink.style.transform = h.mirrored ? "scaleX(-1)" : "";
    }

    get boxed() { return !!this.box; }
    private boxUntil = 0;                        // it has a box until then, also while it's out of it for an emote
    private boxAt = { x: 0, y: 0 };
    private homing = false;                      // on its way back to it
    needed = false;                              // others are waiting for it, so not back in the box yet
    get boxLeft() { return Math.max(0, this.boxUntil - Date.now()); }
    noBox() { this.boxUntil = 0; }

    /** sits in a cardboard box and peeks out, until the time is up or something else happens */
    getInBox(ms = 300_000, fort = false) {
        const had = this.boxLeft > 0;
        this.boxUntil = Date.now() + ms;
        if (had && fort !== this.boxFort) { this.boxFort = fort; if (this.box) { const n = this.box.slots; this.box.slots = 0; this.setSlots(n); } }
        this.boxFort = fort;
        if (had) return;   // only another time
        this.boxAt = { x: Math.min(Math.max(30, this.x), wide() - 30), y: Math.min(Math.max(30, this.y), high() - 24) };
        if (!this.scene && !this.needed) this.climbIn();   // or step() does it later
    }

    private climbIn() {
        this.reset();
        this.doing = null;
        this.doingFrame = this.idleTime = 0;
        const { front, behind, lights } = this.boxPictures(1);
        if (Math.hypot(this.x - this.boxAt.x, this.y - this.boxAt.y) < 30) { this.x = this.boxAt.x; this.y = this.boxAt.y; }
        this.move();
        this.el.prepend(behind);
        this.wear.after(front, ...lights);
        this.box = { i: 0, depth: 0, want: 18, next: 30, front, behind, lights, knocked: 0, slots: 1, napping: false, fort: this.boxFort };
    }

    leaveBox() {
        const { box } = this;
        this.homing = this.told = false;
        if (!box) return;
        this.box = undefined;
        box.front.remove(); box.behind.remove(); box.lights.forEach(l => l.remove());
        for (const el of [this.body, this.wear, this.back]) el.style.clipPath = "";
        this.say();
        this.lift(0);
    }

    /** how far down it is so its eyes are at the hole in the front */
    get hole() { return 26 - ((this.person ? PEOPLE_HEADS : HEADS)["3,3"].eyes?.[1] ?? 10); }
    /** the same, lying down asleep */
    get napHole() { return 26 - ((this.person ? PEOPLE_HEADS : HEADS)["2,0"].eyes?.[1] ?? 22); }
    get boxDepth() { return this.box?.depth ?? 0; }
    get boxNapping() { return !!this.box && (this.box.napping || this.asleep); }
    toggleNap() { if (this.box) this.box.napping = !this.box.napping; }
    /** room for friends next to it */
    setSlots(n: number) {
        const box = this.box;
        if (!box || box.slots === n) return;
        const { front, behind, lights } = this.boxPictures(n);
        for (const el of [front, behind, ...lights]) el.style.transform = box.front.style.transform;
        box.front.replaceWith(front); box.behind.replaceWith(behind);
        box.lights.forEach(l => l.remove());
        front.after(...lights);
        Object.assign(box, { front, behind, lights, slots: n, fort: this.boxFort });
    }
    private boxPictures(n: number) {
        if (!this.boxFort) {
            const front = boxFront(n), behind = boxBack(n);
            front.className = "vc-cat-box"; behind.className = "vc-cat-box vc-cat-box-back";
            return { front, behind, lights: [] as HTMLCanvasElement[] };
        }
        const f = fort(n);
        f.front.className = f.back.className = "vc-cat-fort";
        f.lights.forEach(l => l.className = "vc-cat-fort vc-cat-lights");
        return { front: f.front, behind: f.back, lights: f.lights };
    }
    get inFort() { return !!this.box?.fort; }
    get wantsFort() { return this.boxFort; }
    get front() { return this.box?.front; }

    /** someone's at the door */
    knock() { if (this.box) this.box.knocked = 46; }

    private inBox() {
        const box = this.box!, i = box.i++;
        if (!this.boxLeft) { this.boxUntil = 0; this.leaveBox(); return this.emote("jump"); }
        if (this.out) { this.out = 0; this.dropKeyboard(); }
        let icon: Icon | undefined;
        const fall = Math.max(0, 6 - i) * 14, peek = 2, hole = this.hole;   // peek: only the eyes over the edge. hole: through the hole
        if (i < 6) box.want = box.depth = 0;
        else if (this.held > 0) { this.held--; box.want = -3; box.next = i + 20; }
        else if (box.knocked > 0) {
            const k = 46 - box.knocked--;
            box.want = k < 16 ? 18 : k < 24 ? hole : -3;   // hides, looks through the hole who it is, and comes out
            icon = k < 3 ? undefined : k < 16 ? "shock" : k < 24 ? "confused" : "love";
            if (k === 24) this.hearts(2);
            box.next = i + 20;
        } else if (this.asleep || box.napping) {   // Discord is minimized, or you said so: it naps in there
            box.want = this.napHole; box.next = i + 10;
            icon = "sleepy";
        } else if (i >= box.next) {
            box.want = box.want >= hole ? pick([peek, peek, -3]) : pick([hole, hole, 18, peek]);
            box.next = i + (box.want >= hole ? 20 : 25) + Math.floor(Math.random() * 35);
        }
        if (box.fort) box.want = 0;   // in a fort it just sits in the doorway
        box.depth += Math.sign(box.want - box.depth) * Math.min(3, Math.abs(box.want - box.depth));
        const rattle = box.knocked > 30 ? (box.knocked >> 1) % 2 * 2 - 1 : 0;
        for (const el of [box.front, box.behind, ...box.lights]) el.style.transform = `translate(${rattle}px, ${-fall}px)`;
        if (icon === "sleepy") this.sprite("sleeping", i >> 3);
        else if (box.fort && i % 120 > 100) this.sprite(i % 120 > 110 ? "scratchSelf" : "alert", i >> 1);   // looks at the lights
        else this.sprite(this.held > 0 ? "tired" : box.knocked > 0 && box.knocked < 24 ? "alert" : i % 40 < 3 ? "tired" : "idle", 0);
        this.lift(i < 6 ? bounce(i, 10, 6) : -box.depth);
        // nothing sticks out at the bottom
        for (const el of [this.body, this.wear, this.back]) el.style.clipPath = i < 6 || box.fort ? "" : `inset(-40px -20px ${Math.max(0, box.depth + 2)}px -20px)`;
        if (icon !== this.icon) this.say(icon);
    }

    get hasJob() { return this.jobs.length > 0; }
    /** bored and close by, so it could join in */
    get bored() { return this.free && !this.doing && this.idleTime > 5; }
    /** its own thing, as part of something together */
    solo(luck: number): Job | undefined { return this.jobs[luck % (this.jobs.length || 1)]; }

    /** x and y: from the photo's middle */
    still(x: number, y: number): Still {
        const list = (box: HTMLElement) => ([...this.pieces.values()]).filter(el => el.parentElement === box && el.style.display !== "none").map(el => ({ el, x: parseFloat(el.style.left) || 0, y: parseFloat(el.style.top) || 0, flip: /scaleX\(-1\)/.test(el.style.transform) }));
        return { look: this.look_, cell: this.cell.split(",").map(Number) as [number, number], x: this.x - x, y: this.y - y, size: this.size, width: this.width, up: this.up, behind: list(this.back), front: list(this.wear), soot: this.soot };
    }

    /** on purpose, with "!emote outfit" */
    work(luck: number) {
        if (!this.jobs.length || this.asleep) return;
        this.reset();
        this.startJob(luck);
        this.told = true;
    }

    private startJob(luck: number) {
        this.dropJob();
        const what = this.jobs[luck % this.jobs.length], props = new Props(what.props, this.fur);
        this.el.append(props.el);
        this.doing = "job";
        this.job = { what, i: 0, luck: Math.floor(luck / this.jobs.length), props, at: this.frames };
    }

    private dropJob() {
        if (!this.job) return;
        this.job.props.el.remove();
        this.job = undefined;
        this.told = false;
        if (this.doing === "job") { this.doing = null; this.doingFrame = 0; }
        if (!this.emoting && !this.scene) { this.say(); this.lift(0); }
    }

    private working() {
        const job = this.job!, i = job.i++;
        if (i >= job.what.steps) { this.dropJob(); return this.sprite("idle", 0); }
        const f = job.what.pose(i, job.luck), up = Math.round(f.hop ?? 0);
        job.at = this.frames;
        this.sprite(...f.sprite ?? ["idle", 0] as [string, number]);
        this.lift(up);
        job.props.show(f, up);
        if (f.icon !== this.icon) this.say(f.icon);
        if (f.hearts) this.hearts(f.hearts);
    }

    private idle() {
        this.idleTime++;
        if (this.doing === "job" && this.job) return this.working();
        // more often than the rest, or you'd never see it
        if (this.jobs.length && this.idleTime > 10 && !this.doing && Math.random() < 1 / 160) {
            if (this.buddy?.()) return;
            this.startJob(Math.floor(Math.random() * 1e6));
            return this.working();
        }
        // every ~20 seconds
        if (this.idleTime > 10 && !this.doing && Math.random() < 1 / 200) {
            const can = ["sleeping", "scratchSelf"];
            if (this.x < 32) can.push("scratchWallW");
            if (this.y < 32) can.push("scratchWallN");
            if (this.x > wide() - 32) can.push("scratchWallE");
            if (this.y > high() - 32) can.push("scratchWallS");
            this.doing = pick(can);
        }
        if (!this.doing) return this.sprite("idle", 0);
        if (this.doing === "sleeping") {
            if (this.doingFrame < 8) this.sprite("tired", 0);
            else this.sprite("sleeping", Math.floor(this.doingFrame / 4));
        } else this.sprite(this.doing, this.doingFrame);
        if (++this.doingFrame > (this.doing === "sleeping" ? 193 : 10)) { this.doing = null; this.doingFrame = 0; }
    }

    dozing = false;   // at a pond: it can sleep there and fish on
    get busy() { return this.asleep && !this.dozing || this.told || this.dodging || !!this.box || !!this.emoting || !!this.scene || this.route.length > 0 || this.held > 0 || !!this.prey || this.waiting > 0; }
    /** what there is to steal */
    get hatNow() { return this.robbed ? undefined : this.hat; }
    get snackCount() { return this.snacks; }
    emptied() { this.snacks = Math.min(this.snacks, 2); this.lift(0); }
    get running() { return this.route.length > 0; }
    get playing() { return !!this.scene; }
    get free() { return !this.busy && !this.bedAt && !this.out; }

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
        if (name === "zoomies") for (let i = 0; i < 6; i++) this.runTo(Math.random() * wide(), this.y + (Math.random() - .5) * 300);
    }

    /** drop whatever it's doing */
    reset() {
        this.leaveBox();
        if (this.emoting || this.scene) this.endEmote();
        this.held = this.waiting = 0;
        this.route = [];
        this.prey = undefined;
    }

    act(x: number, y: number, pose: (i: number) => Pose | undefined, props?: Job["props"]) {
        this.reset();
        if (props) this.el.append((this.stage = new Props(props, this.fur)).el);
        this.doing = null;
        this.doingFrame = this.emoteStep = 0;
        this.resting = false;
        this.scene = { x, y, pose };
    }
    resting = false;   // the scene is only sitting somewhere, so an emote doesn't have to wait for it
    /** what it's acting out right now, to see if it's still the same one later */
    get part(): unknown { return this.scene; }
    get performing() { return !!this.emoting || !!this.scene && !this.resting; }
    quit() { if (this.emoting || this.scene) this.endEmote(); this.held = this.waiting = 0; this.route = []; this.prey = undefined; }
    get called() { return this.name; }

    private acting() {
        const { scene } = this, i = this.emoteStep++, p = scene!.pose(i);
        if (!p) return this.endEmote();
        this.sprite(...p.sprite);
        this.x = Math.min(Math.max(16, scene!.x + p.x), wide() - 16);
        this.y = p.peek ? scene!.y + (p.y ?? 0) : Math.min(Math.max(16, scene!.y + (p.y ?? 0)), high() - 16);
        this.hideBehind(p.peek ?? 0, !!p.tap);
        if (p.sink !== undefined || this.sunk) this.sinkIn(p.sink);
        this.move();
        this.tilt = p.fall ?? 0;
        this.lift(p.sink !== undefined ? -p.sink : p.hop ?? 0);
        if (p.shot) this.toss?.(this.x, this.y - 6, scene!.x + p.shot.x, scene!.y + p.shot.y, p.shot.big);
        if (p.feathers) this.fluff?.(this.x + (p.swing ?? 0) / 5, this.y, p.feathers);
        this.extra = p.wears;
        this.feeling = p.mood;
        this.stage?.show(p, Math.round(p.hop ?? 0));
        if (p.aura || this.flames) this.flames?.remove();
        this.flames = undefined;
        if (p.aura) {
            this.flames = aura(i % 4);
            this.flames.className = "vc-cat-aura";
            this.el.prepend(this.flames);
        }
        if (p.flower) this.bloom = Date.now() + 120_000;
        this.sooty(!!p.soot);
        this.tag.style.visibility = p.nameless ? "hidden" : "";
        if (p.swing === undefined) { this.pillow?.remove(); this.pillow = undefined; }
        else {
            if (!this.pillow) {
                this.pillow = pillow();
                this.pillow.className = "vc-cat-pillow";
                this.el.append(this.pillow);
            }
            this.pillow.style.transform = `translate(${Math.round(Math.sin(p.swing * Math.PI / 180) * 19)}px, ${Math.round(4 - Math.cos(p.swing * Math.PI / 180) * 20)}px) rotate(${p.swing}deg)`;
        }
        if (!p.buried) { this.pile?.remove(); this.pile = undefined; }
        else if (!this.pile) {
            this.pile = snowPile();
            this.pile.className = "vc-cat-pile";
            this.el.append(this.pile);
        }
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

    calm() { this.sooty(false); }

    private sooty(on: boolean) {
        if (on === this.soot) return;
        this.soot = on;
        this.el.className = on ? "vc-cat vc-cat-soot" : "vc-cat";
        this.shiny = this.dusty = false;   // (dress() puts these back)
    }

    private play(emote: Emote) {
        this.leaveBox();
        if (this.scene) this.endEmote();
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
        this.route.push({ x: Math.min(Math.max(16, x), wide() - 16), y: Math.min(Math.max(16, y), high() - 16), patience });
    }

    /** run after another one until it stops running */
    chase(prey: Cat, after?: () => void) {
        this.prey = prey;
        this.hunt = 100;
        this.caught = after;
    }

    place(x: number, y: number) { this.x = x; this.y = y; this.move(); }

    /** for this many ms. 0 = stopped */
    typing(ms: number) {
        this.since = Date.now();
        this.typingUntil = ms ? Date.now() + ms : 0;
        if (!ms) this.rageUntil = 0;
    }

    /** typing really fast or in all caps: it smashes the keyboard for this many ms */
    rage(ms: number) {
        this.rageUntil = Date.now() + ms;
        if (this.typingUntil < this.rageUntil) this.typing(ms);
    }

    private smash() {
        if (Date.now() >= this.rageUntil) {
            if (this.raging) { this.raging = false; this.say(); this.lift(0); this.keyboard!.style.transform = ""; }
            return;
        }
        if (!this.raging) { this.raging = true; this.say("angry"); }
        this.key();
        this.lift(this.frames % 2 ? 5 : 0);
        this.keyboard!.style.transform = `translate(${this.frames % 2 ? 1 : -1}px, ${this.frames % 2 ? 0 : 2}px) rotate(${this.frames % 2 ? 3 : -3}deg)`;
        if (this.frames % 2) return;
        // one key flies off and leaves a hole
        const g = (this.keyboard!.firstChild as HTMLCanvasElement | null)?.getContext("2d");
        if (g) { g.fillStyle = "#1d1f24"; g.fillRect(2 + 3 * Math.floor(Math.random() * 9), 2 + 2 * Math.floor(Math.random() * 3), 3, 1); }
        const key = document.createElement("div");
        key.className = "vc-cat-flykey";
        key.style.setProperty("--dx", `${Math.random() * 90 - 45}px`);
        key.style.setProperty("--up", `${-20 - Math.random() * 26}px`);
        key.addEventListener("animationend", () => key.remove());
        this.el.append(key);
    }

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
        if (this.raging) {
            this.raging = false;
            this.lift(0);
            if (!this.emoting && !this.scene) this.say();
        }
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
        if (ready) this.smash();
        else if (this.raging) { this.raging = false; this.say(); this.lift(0); }
    }

    /** in front of it, wherever it's going */
    private carry(left: number, up: number) {
        const el = this.keyboard!, x = Math.round(-left * 9), y = (up > .5 ? -7 : 0) - this.frames % 2;
        el.style.zIndex = up > .5 ? "-1" : "";
        if (!this.raging) el.style.transform = `translate(${x}px, ${y}px)`;
    }

    private sunk = false;
    /** down in a box: nothing sticks out at the bottom */
    private sinkIn(depth?: number) {
        this.sunk = depth !== undefined;
        for (const el of [this.body, this.wear, this.back]) el.style.clipPath = this.sunk ? `inset(-40px -20px ${Math.max(0, depth! + 2)}px -20px)` : "";
    }
    private peeking = 0;
    /** only the top `rows` of it show, and you can click on it */
    private hideBehind(rows: number, tap: boolean) {
        if (rows !== this.peeking) {
            this.peeking = rows;
            this.el.style.clipPath = rows ? `inset(0 0 ${32 - rows}px 0)` : "";
            this.tag.style.visibility = rows ? "hidden" : "";
        }
        this.el.style.pointerEvents = tap ? "auto" : "";
        this.el.style.cursor = tap ? "pointer" : "";
    }
    tapped?: () => void;
    get isPerson() { return this.person; }
    /** jumps and shows something, with a note under it */
    cheer(icon: Icon, note: string) {
        if (this.asleep) return;
        this.play({ icon, frames: [["alert", 0]], hop: 8, steps: 36 });
        this.label(note);
    }

    private endEmote() {
        if (this.taken) this.gone(false);
        this.tag.style.visibility = "";
        this.flat = this.tilt = 0;
        this.hideBehind(0, false);
        if (this.sunk) this.sinkIn();
        this.emoting = null;
        this.scene = undefined;
        this.cloud?.remove();
        this.pile?.remove();
        this.pillow?.remove();
        this.flames?.remove();
        this.stage?.el.remove();
        this.pile = this.pillow = this.flames = this.extra = this.stage = undefined;
        this.sooty(false);
        this.el.style.zIndex = "";
        this.lift(0);
        this.say();
    }

    private run(dx: number, dy: number, far: number, speed: number) {
        if (this.width > 1) speed *= .75;   // too many snacks
        speed /= Math.min(1, scale);        // (smaller ones would be slower on your screen)
        const way = (dy / far > 0.5 ? "N" : dy / far < -0.5 ? "S" : "") + (dx / far > 0.5 ? "W" : dx / far < -0.5 ? "E" : "");
        if (Math.abs(dx) > 2) this.heading = dx > 0 ? -1 : 1;
        this.sprite(way, this.frames);
        this.x = Math.min(Math.max(16, this.x - dx / far * speed), wide() - 16);
        this.y = Math.min(Math.max(16, this.y - dy / far * speed), high() - 16);
        this.move();
    }

    /** in the bed, or on the way there */
    private nap() {
        const { x, y } = this.bedAt!, dx = this.x - x, dy = this.y - y, far = Math.hypot(dx, dy);
        this.doing = null;
        this.doingFrame = 0;
        if (far > 12) { this.napFrame = 0; return this.run(dx, dy, far, SPEED); }
        if (far) this.place(far > 2 ? this.x - dx / far * 2 : x, far > 2 ? this.y - dy / far * 2 : y);   // shuffles over
        this.idleTime++;
        if (this.napFrame++ < 8) this.sprite("tired", 0);
        else this.sprite("sleeping", Math.floor(this.napFrame / 4));
        if (this.napFrame === 1) this.label();
    }

    step() {
        this.frames++;
        this.sprinting = false;
        this.resize();
        if (!this.bedAt && this.napFrame) { this.napFrame = 0; this.label(); }
        const typing = !this.busy && Date.now() < this.typingUntil;
        if (this.out && (this.busy || this.asleep)) { this.out = 0; this.dropKeyboard(); }   // no time to put it away
        if (this.noteUntil && Date.now() >= this.noteUntil) { this.noteUntil = 0; this.label(); }
        this.swings = this.cell !== this.wasCell ? 6 : this.swings - 1;
        this.wasCell = this.cell;
        if (this.box && !this.dodging) return this.inBox();
        // done with whatever it left the box for: back to it
        if (this.boxLeft && !this.needed && !(this.dodging || this.told || this.held > 0 || this.scene || this.emoting || this.waiting > 0 || this.prey || this.route.length || this.lure) || this.boxLeft && this.asleep) {
            if (this.asleep || this.homing || Math.hypot(this.x - this.boxAt.x, this.y - this.boxAt.y) < 20) { this.climbIn(); return this.inBox(); }
            this.runTo(this.boxAt.x, this.boxAt.y, 60);
            this.homing = true;
        }
        if (this.asleep && !this.dozing) {
            if (this.emoting || this.scene) this.endEmote();
            this.route = [];
            this.prey = undefined;
            this.waiting = 0;
            if (this.bedAt) return this.nap();
            this.doing = "sleeping";
            this.idleTime = 8;
            if (this.doingFrame < 8) this.sprite("tired", 0);
            else this.sprite("sleeping", Math.floor(this.doingFrame / 4));
            this.doingFrame++;
            return;
        }
        if (this.dodging) {
            if (this.box || this.emoting || this.scene || this.route.length) this.reset();
            if (this.out) { this.out = 0; this.dropKeyboard(); }
            this.doing = null;
            const dx = this.x - this.tx, dy = this.y - this.ty, far = Math.hypot(dx, dy);
            this.sooty(Date.now() < this.scorched && this.frames % 4 < 3);
            if (far > 8) this.run(dx, dy, far, Math.min(far, 34)); else this.sprite(Date.now() < this.scorched ? "tired" : "alert", 0);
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
                this.lift(e.hop ? Math.sin(i % 6 / 6 * Math.PI) * e.hop : 0);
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
        if (this.told && this.job && !this.lure) return this.working();
        if (this.lure) {
            if (this.out) { this.out = 0; this.dropKeyboard(); }
            this.doing = null;
            this.doingFrame = 0;
            const dx = this.x - this.lure.x, dy = this.y - this.lure.y, far = Math.hypot(dx, dy);
            if (far > 26) { this.lift(0); return this.run(dx, dy, far, SPEED * 1.7); }
            this.lift(bounce(this.frames, 10, 5));   // got it! ...or not
            return this.sprite(this.frames % 10 < 5 ? "alert" : dx > 0 ? "scratchWallW" : "scratchWallE", this.frames >> 1);
        }
        if (typing || this.out) {
            this.doing = null;
            this.doingFrame = 0;
            if (!this.mine && this.out === PULL.length && Math.random() < .75) this.key();
            this.type(typing);
            // it types while it runs, and carries the keyboard along
            const dx = this.x - this.tx, dy = this.y - this.ty, far = Math.hypot(dx, dy);
            if (far < CLOSE) return;
            this.sprinting = far > 90;
            this.run(dx, dy, far, SPEED);
            if (this.keyboard && this.out === PULL.length) this.carry(dx / far, dy / far);
            return;
        }
        if (this.bedAt) return this.nap();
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
        this.sprinting = far > 90;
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

const direction = (dx: number, dy: number) => {
    const d = Math.hypot(dx, dy) || 1;
    return (dy / d < -0.5 ? "N" : dy / d > 0.5 ? "S" : "") + (dx / d < -0.5 ? "W" : dx / d > 0.5 ? "E" : "") || "E";
};

// ---------- what they do when they bump into each other ----------
type Meet = (a: Cat, b: Cat) => void;
const both = (e: EmoteName): Meet => (a, b) => { a.emote(e); b.emote(e); };
/** b gets a fright and runs around, a runs after it */
const chase = (hunter: EmoteName, runner: EmoteName, turns = 2, after?: Meet): Meet => (a, b) => {
    a.emote(hunter); b.emote(runner);
    let { x, y } = b;
    for (let i = 0; i < turns; i++) {
        // away from the hunter first, then wherever there's room
        const side = i === 0 && b.x > 250 && b.x < wide() - 250 ? (b.x >= a.x ? 1 : -1) : x < wide() / 2 ? 1 : -1;
        x += side * (150 + Math.random() * 130);
        y += (y < high() / 2 ? 1 : -1) * (Math.random() * 180 - 40);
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
    "goat goat": [both("bonk"), both("jump")],
};
// everyone else. Bears hug
const meet = (a: Cat, b: Cat) => {
    if (a.animal > b.animal) [a, b] = [b, a];
    const bear = a.animal === "bear" || b.animal === "bear";
    pick(MEET[`${a.animal} ${b.animal}`] ?? (bear ? [both("love")] : [both("bonk"), both("love"), both("sparkle"), (x, y) => { x.emote("confused"); y.emote("jump"); }]))(a, b);
};

export interface Friend { id: string; x: number; y: number; coat: string; name: string; asleep: boolean; }   // x, y: 0 to 1

const DIGITS = { "3": ["####.", "...##", ".###.", "...##", "####."], "2": ["####.", "...##", ".###.", "##...", "#####"], "1": [".##..", "###..", ".##..", ".##..", "####."] };
/** the countdown for a photo */
const digit = (n: keyof typeof DIGITS) => picture([".".repeat(9), ...DIGITS[n].map(r => `..${r}..`), ".".repeat(9)].map((row, y, all) => [...row].map((c, x) =>
    c === "#" ? "o" : [-1, 0, 1].some(dy => [-1, 0, 1].some(dx => all[y + dy]?.[x + dx] === "#")) ? "#" : ".").join("")));
const camera = () => picture(["...####.....", ".###kk####..", "#kkkkkkkkr#.", "#kk#####kk#.", "#k##bbb##k#.", "#k#bobbb#k#.", "#k#bbbbb#k#.", "#k##bbb##k#.", "#kk#####kk#.", ".#########..", "....#n#.....", "...#n#n#....", "..#n.#.n#...", ".#n..#..n#..", "#n...#...n#."]);
const curtain = (width: number, height: number) => picture(Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) =>
    x === 0 || x === width - 1 || y === 0 || y === height - 1 ? "#" : y < 4 ? "y" : y === 4 ? "#" : y < 8 + [0, 1, 2, 2, 1, 0][x % 6] ? "R" : x % 7 === 0 ? "D" : x % 7 < 3 ? "L" : "M").join("")), { "#": "#000", y: "#ffd23f", R: "#c22f52", D: "#7fa9e0", M: "#a9c8ff", L: "#c3d9ff" });

/** what someone looks like at one moment, for a photo */
interface Still { look: string; cell: [number, number]; x: number; y: number; size: number; width: number; up: number; behind: Sticker[]; front: Sticker[]; soot: boolean; }
interface Sticker { el: HTMLCanvasElement; x: number; y: number; flip: boolean; }
/** their picture sheet in their own colours */
async function coloured(look: string) {
    const { animal, coat, pattern } = readLook(look);
    if (pattern >= 0 || isPerson(animal)) return (await pixels(await paint(look))).el;
    const { el, g, data } = await pixels(SHEETS[animal]), d = data.data, colour = COATS[coat as Coat] ?? COATS.white;
    for (let i = 0; i < d.length; i += 4) {
        const c = colour === "rainbow" ? rgb(RAINBOW_COLOURS[Math.floor(i / 4 % 32 / 32 * 6)]) : colour ? rgb(colour) : WHITE;
        for (let k = 0; k < 3; k++) d[i + k] = colour ? d[i + k] * c[k] / 255 : 224 - d[i + k] * .76;
    }
    g.putImageData(data, 0, 0);
    return el;
}
/** how someone looks, sitting: a 32 by 32 picture (without the hat) */
export async function portrait(look: string) {
    const el = document.createElement("canvas"), sheet = await coloured(look), [x, y] = SPRITES.alert[0];
    el.width = el.height = 32;
    el.getContext("2d")!.drawImage(sheet, x * 32, y * 32, 32, 32, 0, 0, 32, 32);
    return el;
}
/** one photo, in real pixels */
async function develop(stills: Still[], width: number, height: number) {
    const el = document.createElement("canvas"), g = el.getContext("2d")!;
    el.width = width; el.height = height;
    g.drawImage(curtain(width + 2, height + 14), -1, -6);
    g.fillStyle = "#8a6a4f"; g.fillRect(0, height - 8, width, 8);
    g.fillStyle = "#6e5240"; g.fillRect(0, height - 8, width, 1);
    const sheets = await Promise.all(stills.map(s => coloured(s.look)));
    g.imageSmoothingEnabled = false;
    stills.forEach((s, n) => {
        g.save();
        g.translate(s.x, s.y + 12); g.scale(s.size, s.size);
        g.translate(0, -s.up); g.scale(s.width, 1 + (s.width - 1) * .25);
        g.translate(-16, -28);
        const stick = (list: Sticker[]) => list.forEach(p => {
            g.save();
            g.translate(p.x + (p.flip ? p.el.width : 0), p.y); if (p.flip) g.scale(-1, 1);
            g.drawImage(p.el, 0, 0);
            g.restore();
        });
        stick(s.behind);
        if (s.soot) g.filter = "brightness(.22)";
        g.drawImage(sheets[n], s.cell[0] * 32, s.cell[1] * 32, 32, 32, 0, 0, 32, 32);
        g.filter = "none";
        stick(s.front);
        g.restore();
    });
    return el;
}

/** one that only stands there, zoomed, for the dress-up room */
export class Mannequin {
    readonly el = document.createElement("div");
    private cat = new Cat(16, 16);
    constructor(zoom: number) {
        this.el.className = "vc-dress-man";
        this.el.style.width = this.el.style.height = `${32 * zoom}px`;
        const inner = document.createElement("div");
        inner.style.transform = `scale(${zoom})`;
        inner.append(this.cat.el);
        this.el.append(inner);
    }
    look(look: string) { this.cat.look(look, ""); }
    pose(name: string, frame: number) { this.cat.pose(name, frame); }
    ink(drawing?: Doodle) { this.cat.ink(drawing); this.cat.dress(); }
    get eyes() { return this.cat.eyes; }
}

/** things they hold, drawn in front of them */
class Props {
    readonly el = document.createElement("div");
    private props: [name: string, el: HTMLCanvasElement][];
    private hands: HTMLCanvasElement[];
    constructor(make: Job["props"], fur: string) {
        this.el.className = "vc-cat-wear";
        this.props = Object.entries(make).map(([name, make]) => [name, make()]);
        this.hands = [0, 1].map(() => picture([".##.", "#aa#", "#aa#", ".##."], { "#": "#000", a: fur }));
        this.el.append(...this.props.map(p => p[1]), ...this.hands);
        this.show({}, 0);
    }
    show(f: Pick<Frame, "props" | "hands">, up: number) {
        this.el.style.transform = up ? `translateY(${-up}px)` : "";
        for (const [name, el] of this.props) {
            const at = f.props?.[name];
            el.style.display = at ? "" : "none";
            if (!at) continue;
            el.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px) rotate(${Math.round(at[2] ?? 0)}deg) scale(${at[4] ?? 1})`;
            el.style.opacity = `${at[3] ?? 1}`;
        }
        this.hands.forEach((el, n) => {
            const at = f.hands?.[n];
            el.style.display = at ? "" : "none";
            if (at) el.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px)`;
        });
    }
}

export const MAX_CLONES = 60;
/** how long you can think about cleaning up, how long it stays on the floor if you don't, and how long you're tied to the tree after someone's revenge */
const THINK_TIME = 25_000, LEFT_FOR = 300_000;
export const TIED_FOR = 120_000;
/** someone cleaning up under the tree: which one it's after, and if it already carries it */
interface Worker { spot?: number; held: boolean; up: number; side: number; seen: number; rest: number; }
const idleWorker = (): Worker => ({ spot: undefined, held: false, up: 0, side: 1, seen: 0, rest: 0 });
interface Pond { el: HTMLElement; sign: HTMLButtonElement; x: number; y: number; home?: { x: number; y: number; }; fishers: Map<string, { gear: HTMLElement; seat: number; seen: number; until: number; decos: string[]; }>; }
/** where they sit around a pond: x, y, and how high the rod is held (so everyone's bobber is in its own spot in the water) */
const SEATS: [x: number, y: number, rod: number][] = [[-58, 0, 22], [58, 0, 22], [-40, -22, 12], [40, -22, 12]];
const CLICKS = ["mousedown", "mouseup", "click", "auxclick", "contextmenu"] as const;

export class Cats {
    private root?: HTMLDivElement;
    private style?: HTMLStyleElement;
    private cats = new Map<string, Cat>();
    private timer?: number;
    private cuddled = new Map<string, number>();
    private met = new Map<string, number>();   // when a pair last bumped into each other. Infinity = they're still touching
    private parties: { cats: Cat[]; steps: number; go: () => void; }[] = [];   // on their way to do an emote together
    private toys: { el: HTMLElement; i: number; at: (i: number) => { x: number; y: number; turn?: number; } | undefined; }[] = [];
    private beds: HTMLCanvasElement[] = [];
    private cover?: { el: HTMLCanvasElement; width: number; up: number; };   // the blanket
    private corner = "";
    private spin: { x: number; y: number; at: number; angle?: number; turned: number; again: number; } = { x: 0, y: 0, at: 0, turned: 0, again: 0 };
    onDizzy?: () => void;   // you spun your mouse around
    private laughed = 0;
    private robberies = new Map<Cat, { thief: Cat; until: number; quiet?: boolean; }>();   // by who it was stolen from. quiet: they slept through it, and still do
    onRobbed?: (thief: string) => void;   // you woke up, and something is gone
    onCaught?: (thief: string) => void;   // you caught whoever has your hat
    private laser?: { owner: Cat; steps: number; el: HTMLDivElement; };
    private later: (() => void)[] = [];
    private shows: { show: Show; cats: [Cat, Cat]; x: number; y: number; there: boolean; i: number; over: number; }[] = [];   // games
    private dodge?: { show: Show; cats: Cat[]; i: number; next: number; n: number; beams: { el: HTMLDivElement; x: number; y: number; angle: number; warn: number; i: number; }[]; luck: () => number; };
    private hidden = false;
    myId = "";         // your real ID, so everyone gets the same winner
    touching = true;   // do something when two of them touch
    private rub = { id: "", far: 0, at: 0, x: 0, y: 0 };
    onPet?: (id: string) => void;   // you petted this friend's cat
    mouse = { x: 0.5, y: 0.5 };   // 0 to 1, so it lands in the same spot on a bigger or smaller window

    start() {
        this.style = document.createElement("style");
        this.style.textContent = CAT_CSS;
        document.head.append(this.style);
        this.root = document.createElement("div");
        this.root.id = "vc-cats";
        this.root.setAttribute("aria-hidden", "true");
        // turns 4 pixels into 1 big one
        this.root.innerHTML = '<svg width="0" height="0" style="position:absolute"><filter id="vc-cat-8bit" x="0" y="0" width="1" height="1"><feFlood x="0" y="0" width="1" height="1"/><feComposite width="2" height="2"/><feTile result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/><feMorphology operator="dilate" radius="1"/></filter></svg>';
        document.body.append(this.root);
        document.addEventListener("mousemove", this.onMouse, { passive: true });
        for (const type of CLICKS) document.addEventListener(type, this.onClick, true);
        loadFont();
        this.timer = window.setInterval(this.step, FRAME);
    }

    stop() {
        clearInterval(this.timer);
        document.removeEventListener("mousemove", this.onMouse);
        for (const type of CLICKS) document.removeEventListener(type, this.onClick, true);
        this.ponds.clear();
        this.tree = undefined;
        this.root?.remove();
        this.style?.remove();
        this.root = this.style = undefined;
        this.cats.clear();
        this.cuddled.clear();
        this.met.clear();
        this.parties = [];
        this.toys = [];
        this.beds = [];
        this.cover = undefined;
        this.robberies.clear();
        this.later = [];
        this.shows = [];
        this.dodge = undefined;
        this.laser = undefined;
    }

    /** they keep going, you just don't see them */
    hide(on: boolean) {
        this.hidden = on;
        if (this.root) this.root.style.display = on ? "none" : "";
    }

    /** two of them act out a game, for as long as it lasts. `show` changes while they do */
    showGame(show: Show) {
        if (show.kind === "d") return this.startDodging(show);
        if (show.kind === "k") return this.race(show);
        if (show.kind === "w") return this.planeRace(show);
        if (show.kind === "g") return this.golfRound(show);
        const a = this.cats.get(show.a), b = this.cats.get(show.b);
        if (!a || !b) return;
        this.parties = this.parties.filter(p => !p.cats.includes(a) && !p.cats.includes(b));
        for (const c of [a, b]) { c.reset(); c.since = Date.now(); }
        const x = Math.min(Math.max(80, (a.x + b.x) / 2), wide() - 80), low = Math.min(Math.max(50, (a.y + b.y) / 2), high() - 40);
        // the window with the buttons is at the bottom, in the middle: stay above it
        const y = Math.abs(x - wide() / 2) < 280 / scale ? Math.max(50, Math.min(low, high() - 360 / scale)) : low;
        const game = { show, cats: [a, b] as [Cat, Cat], x, y, there: false, i: 0, over: 0 }, side = a.x <= b.x ? -1 : 1;
        a.runTo(x + side * 42, y, 60); b.runTo(x - side * 42, y, 60);
        this.shows.push(game);
        if (show.kind === "b") return this.kitchen(game);
        if (show.kind !== "t") return;
        const off = { x: -200, y: 0 }, gone = () => !this.shows.includes(game), puddle = mud();
        this.play(puddle, () => gone() ? undefined : game.there ? { x, y: y + 12 } : off);
        this.root?.prepend(puddle);
        this.play(rope(), () => gone() || game.over > 4 ? undefined : !game.there ? off : { x: x - side * show.shift * 30 + (game.i % 4 < 2 ? 0 : 1), y: y + 2 });
    }

    /** a table with a bowl, then the oven, and then whatever came out of it */
    private kitchen(game: Cats["shows"][number]) {
        const { show, x, y } = game, off = { x: -200, y: 0 };
        const when = (el: HTMLElement, on: () => boolean, at: (i: number) => { x: number; y: number; turn?: number; }) => this.play(el, i => !this.shows.includes(game) ? undefined : game.there && on() ? at(i) : off);
        const baking = () => !show.over && show.round === 3, done = (how: number) => () => show.over && show.cake === how;
        when(table(), () => !baking(), () => ({ x, y: y + 12 }));
        when(oven(), baking, i => ({ x: x + (i % 8 < 1 ? 1 : 0), y: y + 4 }));
        const pizza = DISHES[show.dish ?? 0] === "pizza";
        if (pizza) when(dough(), () => !show.over && show.round === 2, i => ({ x: x + Math.sin(i / 7) * 3, y: y - 8 - Math.abs(Math.sin(i / 7)) * 34, turn: i * 24 }));   // up in the air
        else when(spoon(), () => !show.over && show.round === 2, i => ({ x: x + Math.sin(i * .9) * 5, y: y - 11, turn: Math.sin(i * .9) * 14 }));
        when(bowl(), () => !show.over && show.round! < (pizza ? 2 : 3), i => ({ x: x + (show.round === 2 && i % 4 < 2 ? 1 : 0), y: y - 1 }));
        for (const how of [0, 1, 2]) { const el = treat(show.dish ?? 0, how), up = el.height / 2 - 6; when(el, done(how), () => ({ x, y: y - up - Math.max(0, 6 - game.over) * 3 })); }
        for (let n = 0; n < 6; n++) {
            const up = (i: number) => (i + n * 6) % 36;
            when(puff(false), () => done(0)() || baking() && !!show.marks?.includes(0), i => ({ x: x + (n % 3 - 1) * 8 + Math.sin(up(i) / 4) * 4, y: y - 26 - up(i) }));
        }
    }
    private flourBomb(x: number, y: number, n: number) {
        for (let k = 0; k < n; k++) {
            const a = k / n * 6.28 + Math.random(), far = 14 + Math.random() * 22;
            this.play(puff(true), i => i > 9 + k % 4 ? undefined : { x: x + Math.cos(a) * far * Math.sqrt(i / 9), y: y + Math.sin(a) * far * .7 * Math.sqrt(i / 9) - i + i * i / 9 });
        }
    }

    /** two lanes at the bottom, and a flag on the right */
    private race(show: Show) {
        const ids = [show.a, show.b].filter(id => id && this.cats.has(id)), start = 50, end = Math.max(start + 160, wide() - 80);
        if (!ids.length) return;
        const lane = (n: number) => high() - 120 - n * 36, gone = () => show.closed || ids.some(id => !this.cats.get(id)?.el.isConnected);
        let after = 0;
        const flag = picture(FLAG);
        this.play(flag, () => gone() || after > 40 ? undefined : { x: end + 20, y: lane(ids.length - 1) + 6 });
        ids.forEach((id, n) => {
            const c = this.cats.get(id)!;
            c.since = Date.now();
            let last = 0, moving = 0;
            this.parties = this.parties.filter(p => !p.cats.includes(c));
            c.act(start, lane(n), i => {
                if (gone() || i > 3000) return undefined;
                const p = Math.min(1, (show.pulls?.[id] ?? 0) / RACE_STEPS), x = p * (end - start);
                c.since = Date.now();
                if (p !== last) { last = p; moving = 3; } else moving--;
                if (show.over) {
                    if (n === 0) after++;
                    if (after > 40) return undefined;
                    if (show.winner === id) return { sprite: ["alert", 0], x, hop: bounce(i, 10), icon: "sparkle" };
                    return show.winner ? { sprite: ["tired", 0], x, icon: "cry" } : { sprite: ["idle", 0], x, icon: "confused" };
                }
                return moving > 0 ? { sprite: ["E", i >> 1], x, hop: bounce(i, 2, 4) } : { sprite: [p ? "idle" : "alert", 0], x };
            });
        });
    }

    // ---------- hide and seek ----------
    private seeking?: { seeker: string; hider: string; began: number; };
    onFound?: (hider: string, tenths: number) => void;

    /** the hider hides behind something on the screen. Only the seeker can click it (on their screen) */
    seek(seeker: string, hider: string, at?: { x: number; y: number; }) {
        const cat = this.cats.get(hider);
        if (!cat || this.hidden) return;
        const began = Date.now(), spot = hidingSpot(cat.isPerson, at), mine = seeker === "me";
        this.seeking = { seeker, hider, began };
        this.fluff(cat.x, cat.y, 8);   // poof
        cat.act(spot.x, spot.y, i => {
            if (this.seeking?.began !== began) return undefined;
            if (i >= SEEK_STEPS) { setTimeout(() => this.unseek(began)); return undefined; }
            // looks around now and then
            return { sprite: [i % 50 > 44 ? "alert" : "idle", 0], x: 0, peek: spot.cut, tap: mine };
        });
        cat.tapped = () => {
            if (this.seeking?.began !== began || !mine) return;
            this.onFound?.(hider, Math.round((Date.now() - began) / 100));
        };
        // and the seeker looks around
        const it = seeker !== hider && this.cats.get(seeker);
        if (it) for (let n = 0; n < 4; n++) it.runTo(40 + Math.random() * (wide() - 80), 40 + Math.random() * (high() - 80), 30);
    }
    private unseek(began: number) {
        const s = this.seeking;
        if (s?.began !== began) return;
        this.seeking = undefined;
        this.cats.get(s.hider)?.cheer("laugh", "Nobody found me! 😝");
    }
    found(seeker: string, hider: string, tenths: number) {
        if (this.seeking?.hider === hider) this.seeking = undefined;
        const h = this.cats.get(hider), s = this.cats.get(seeker), time = `${(tenths / 10).toFixed(1)} s`;
        h?.reset();
        if (s && s !== h) { h?.cheer("shock", "Found! 🙀"); s.cheer("sparkle", `Found them in ${time}!`); }
        else h?.cheer("shock", `Found in ${time}!`);
    }

    // ---------- fishing ----------
    private ponds = new Set<Pond>();
    onJoin?: (id: string) => void;   // you clicked Join at this friend's pond
    private pondOf(id: string) { return [...this.ponds].find(p => p.fishers.has(id)); }
    /** a pond next to it (or the one of a friend, if there's still room), and it sits down there with a fishing rod. ms: for friends', in case we never hear that they stopped. decos: what they bought for it */
    startPond(id: string, ms = Infinity, host?: string, decos: string[] = []) {
        const cat = this.cats.get(id), until = Date.now() + ms, old = this.pondOf(id);
        if (!cat || !this.root) return false;
        const theirs = host === undefined || host === id ? undefined : this.pondOf(host);
        let p = theirs && theirs !== old && this.pondRoom(host!) ? theirs : old;
        if (p && p === old) { Object.assign(p.fishers.get(id)!, { until, decos }); this.dressPond(p); return true; }
        if (old) this.endPond(id);
        if (!p) {
            const x = Math.round(Math.min(Math.max(124, cat.x + 74), Math.max(124, wide() - 90))), y = Math.round(Math.min(Math.max(110, cat.y), high() - 190 / scale));
            const el = document.createElement("div"), sign = document.createElement("button");
            el.className = "vc-pond";
            el.append(pond());
            sign.type = "button";
            sign.tabIndex = -1;   // (!emote fish @friend and the emote window do the same without a mouse)
            sign.className = "vc-pond-sign";
            p = { el, sign, x, y, fishers: new Map() };
            const mine = p;
            sign.onclick = () => { const [first] = mine.fishers.keys(); if (first) this.onJoin?.(first); };
            this.root.prepend(el);
            this.root.append(sign);
            this.ponds.add(p);
        }
        const taken = [...p.fishers.values()].map(f => f.seat), seat = SEATS.findIndex((_, n) => !taken.includes(n));
        const gear = document.createElement("div"), bob = document.createElement("i");
        gear.className = "vc-pond-gear";
        bob.append(bobber());
        gear.append(rod(), document.createElement("s"), bob);
        gear.dataset.bob = "calm";
        gear.style.display = "none";
        this.root.append(gear);
        p.fishers.set(id, { gear, seat, seen: 0, until, decos });
        this.dressPond(p);
        this.putPond(p, p.x, p.y);
        return true;
    }
    private putPond(p: Pond, x: number, y: number) {
        p.x = x; p.y = y;
        p.el.style.transform = `translate(${x - POND.w / 2}px, ${y - POND.h / 2}px)`;
        for (const { gear, seat } of p.fishers.values()) {
            const [dx, dy, up] = SEATS[seat];
            // from the right side it's the other way around
            gear.style.transform = `translate(${x + dx + (dx < 0 ? 8 : -8)}px, ${y + dy - up}px)${dx < 0 ? "" : " scaleX(-1)"}`;
        }
        this.signs();
    }
    /** out of the way, or back to where it was. Only on your screen. Everyone who sits there walks along */
    cornerPond(id: string, on: boolean) {
        const p = this.pondOf(id);
        if (!p || on === !!p.home) return;
        const back = p.home;
        p.home = on ? { x: p.x, y: p.y } : undefined;
        this.movePond(p, back ?? this.pondCorner());
    }
    /** above the chat box, on the side where the bed and the tree aren't */
    private pondCorner() { return { x: Math.round(this.corner.endsWith("left") ? Math.max(124, wide() - 90) : 90), y: Math.round(Math.max(110, high() - 190 / scale)) }; }
    private movePond(p: Pond, { x, y }: { x: number; y: number; }) {
        if (p.x === x && p.y === y) return;
        for (const f of p.fishers.values()) { f.seen = 0; f.gear.style.display = "none"; }
        this.putPond(p, x, y);
    }
    endPond(id: string) {
        const p = this.pondOf(id);
        if (!p) return;
        p.fishers.get(id)!.gear.remove();
        p.fishers.delete(id);
        const cat = this.cats.get(id);
        if (cat) cat.dozing = false;
        if (!p.fishers.size) { p.el.remove(); p.sign.remove(); this.ponds.delete(p); }
        else this.dressPond(p);
        this.signs();
    }
    /** what everyone who's fishing there bought, together */
    private dressPond(p: Pond) {
        for (const { gear, decos } of p.fishers.values()) {
            const own = decos.find(isBobber) ?? "";
            if ((gear.dataset.own ?? "") === own) continue;
            gear.dataset.own = own;
            gear.querySelector("i")?.replaceChildren(own ? deco(own) : bobber());
        }
        const names = [...new Set([...p.fishers.values()].flatMap(f => f.decos))].filter(n => !isBobber(n)).sort();
        if (p.el.dataset.decos === names.join()) return;
        p.el.dataset.decos = names.join();
        p.el.querySelectorAll(".vc-pond-deco").forEach(el => el.remove());
        for (const name of names) for (const { x, y, el } of decoBits(name)) {
            el.classList.add("vc-pond-deco");
            el.dataset.deco = name;
            el.style.left = `${x}px`; el.style.top = `${y}px`;
            p.el.append(el);
        }
    }
    pondRoom(id: string) { return (this.pondOf(id)?.fishers.size ?? SEATS.length) < SEATS.length; }
    /** everyone else at the same pond */
    pondWith(id: string) { return [...this.pondOf(id)?.fishers.keys() ?? []].filter(x => x !== id); }
    hasPond(id: string) { return !!this.pondOf(id); }
    pondRect(id: string) { return this.pondOf(id)?.el.firstElementChild?.getBoundingClientRect(); }
    /** sitting there, not doing something else */
    fishing(id: string) { return Date.now() - (this.pondOf(id)?.fishers.get(id)?.seen ?? 0) < 1500; }
    bob(id: string, how: string) { const f = this.pondOf(id)?.fishers.get(id); if (f) f.gear.dataset.bob = how; }
    /** who's fishing there, and that you can too */
    private signs() {
        for (const p of this.ponds) {
            const ids = [...p.fishers.keys()], names = ids.map(id => this.cats.get(id)?.called || "Someone");
            p.sign.style.display = ids.includes("me") || !this.cats.has("me") ? "none" : "";
            const text = `${names.join(" + ")} ${names.length > 1 ? "are" : "is"} fishing!${ids.length < SEATS.length ? " > Join" : ""}`;
            if (p.sign.textContent !== text) p.sign.textContent = text;
            p.sign.disabled = ids.length >= SEATS.length;
            p.sign.style.transform = `translate(${p.x}px, ${p.y + 26}px) translateX(-50%)`;
        }
    }
    /** out of the water, over its head and gone */
    leap(id: string, what: HTMLElement) {
        const p = this.pondOf(id);
        if (!p) return;
        const [dx, dy] = SEATS[p.fishers.get(id)!.seat], x = p.x + dx * .15, y = p.y + 6;
        this.play(what, i => { const t = Math.min(1, i / 10); return i > 24 ? undefined : { x: x + (p.x + dx - x) * t, y: y + (p.y + dy - 32 - y) * t - Math.sin(t * Math.PI) * 34 - (i > 10 && i % 4 > 1 ? 2 : 0), turn: i < 10 ? i * 36 : 0 }; });
        this.cats.get(id)?.hearts(1);
    }
    private pondStep() {
        for (const p of this.ponds) if (p.home) this.movePond(p, this.pondCorner());   // (the window can change its size)
        for (const p of [...this.ponds]) for (const [id, f] of [...p.fishers]) {
            const cat = this.cats.get(id);
            if (!cat || Date.now() > f.until) { this.endPond(id); continue; }
            cat.dozing = true;
            f.gear.style.display = this.fishing(id) ? "" : "none";
            if (cat.busy || this.parties.some(q => q.cats.includes(cat))) continue;
            // walks there (again, after an emote or a nap) and sits down
            const [dx, dy] = SEATS[f.seat], from = { x: cat.x, y: cat.y }, to = { x: p.x + dx, y: p.y + dy }, there = Math.ceil(Math.hypot(from.x - to.x, from.y - to.y) / 14);
            cat.act(0, 0, i => {
                if (p.fishers.get(id) !== f || to.x !== p.x + dx || to.y !== p.y + dy) return undefined;
                if (i < there) return { sprite: [direction(to.x - from.x, to.y - from.y), i], x: from.x + (to.x - from.x) * i / there, y: from.y + (to.y - from.y) * i / there };
                f.seen = Date.now();
                const how = f.gear.dataset.bob;
                if (cat.asleep) return { sprite: ["sleeping", i >> 3], ...to, icon: i % 60 < 40 ? "sleepy" : undefined };
                return { sprite: how === "bite" ? ["alert", 0] : [i % 90 > 80 ? "tired" : "idle", 0], ...to, icon: how === "bite" ? "shock" : undefined };
            });
            cat.resting = true;
        }
        if (this.ponds.size) this.signs();
    }

    // ---------- the Christmas tree ----------
    private tree?: { el: HTMLElement; state: Tree; bits: (HTMLCanvasElement | undefined)[]; x: number; y: number; bringing: { cat: Cat; spot: number; kind: number; since: number; seen: number; gone?: boolean; }[]; fall?: { cat?: Cat; i: number; run: number; dir: 1 | -1; round: number; choice?: "clean" | "leave"; }; };   // x, y: the middle of its foot
    /** what fell off and still lies on the floor. Whoever climbed it has to put it back, and friends can help */
    private mess?: { cat?: Cat; things: { spot: number; kind: number; x: number; y: number; }[]; workers: Map<Cat, Worker>; since: number; rest: number; until: number; left: boolean; cleaners: Set<Cat>; };   // until: whoever did it can still choose. left: they left it for someone else
    treeAt?: { x: number; y: number; };              // where you dragged it, 0 to 1
    onTree?: () => void;                             // you clicked it
    onDecorate?: () => void;                         // right-click, or with Ctrl
    onTreeMoved?: (at: { x: number; y: number; }) => void;
    onTreeChange?: (state: Tree) => void;
    get treeUp() { return this.tree?.state; }
    get treeFull() { return !!this.tree && !this.tree.fall && !this.mess && isFull(this.tree.state); }
    get treeFalling() { return !!this.tree?.fall; }
    /** who's putting everything back on the tree */
    get tidying() { return this.tree && this.mess && ([...this.cats].find(([, c]) => c === this.mess!.cat)?.[0] ?? ""); }

    /** whoever knocks it over can choose if they clean it up. Without this they always do */
    asksFirst = false;
    onMess?: (id: string) => void;                                // this one's animal made a mess, and can choose now
    onCleaned?: (culprit: string, cleaners: string[]) => void;    // others did all the work
    /** whoever did it doesn't feel like cleaning */
    get messLeft() { return !!this.mess?.left; }
    get undecided() { return !!this.mess?.until; }
    private idOf(cat?: Cat) { return [...this.cats].find(([, c]) => c === cat)?.[0]; }

    helps(id: string) { const cat = this.cats.get(id); return !!cat && !!this.mess?.workers.has(cat); }

    /** puts it up, or adds what friends hung on theirs */
    showTree(state: Tree = emptyTree()) {
        if (!this.root) return;
        if (!this.tree) {
            const el = document.createElement("div"), green = treePicture();
            el.className = "vc-tree";
            green.className = "vc-tree-green";
            green.title = "Click to hang something on it. Right-click to decorate it. Drag to move it";
            el.append(green);
            this.root.prepend(el);
            this.tree = { el, state: emptyTree(state.round), bits: SPOTS.map(() => undefined), x: 0, y: 0, bringing: [] };
            this.dragTree(green);
            this.placeTree();
        }
        this.setTree(mergeTrees(this.tree.state, state));
    }
    hideTree() { this.tree?.el.remove(); this.tree = this.mess = undefined; this.placePile(); }

    // ---------- the presents under it ----------
    private pile: HTMLElement[] = [];
    onPresents?: () => void;    // you clicked one
    /** the ones you got. ready: you can open it */
    showPresents(list: { art: HTMLCanvasElement; ready: boolean; from: string; }[]) {
        for (const el of this.pile) el.remove();
        this.pile = list.slice(0, 8).map(({ art, ready, from }) => {
            art.className = `vc-present${ready ? " vc-present-ready" : ""}`;
            art.title = `A present from ${from}`;
            art.style.display = "none";
            art.addEventListener("click", e => { e.stopPropagation(); this.onPresents?.(); });
            return art;
        });
        if (this.tree) this.tree.el.after(...this.pile); else this.root?.prepend(...this.pile);
        this.placePile();
    }
    /** around the foot of the tree, where there's room on the screen */
    private placePile() {
        const t = this.tree;
        if (!t) { for (const el of this.pile) el.style.display = "none"; return; }
        const spots = Array.from({ length: 18 }, (_, n) => (n % 2 ? 1 : -1) * (13 + (n >> 1) * 17)).filter(dx => t.x + dx > 9 && t.x + dx < wide() - 9);
        this.pile.forEach((el, n) => {
            el.style.display = "";
            el.style.left = `${t.x + (spots[n] ?? 0) - 7}px`;
            el.style.top = `${t.y - 13 + n % 3}px`;
        });
    }
    /** where someone sits down with a present: next to the tree, or right there */
    private giftSpot(cat: Cat) {
        const t = this.tree, side = !t ? 1 : t.x > wide() / 2 ? 1 : -1;
        // (past the pile, so that doesn't cover it)
        const pile = t ? Math.max(0, ...this.pile.map(el => side * (t.x - parseFloat(el.style.left) - 7))) : 0;
        const to = t && !t.fall ? { x: Math.max(20, Math.min(t.x - side * Math.max(58, pile + 44), wide() - 20)), y: t.y - 16 } : { x: cat.x, y: cat.y };
        const from = { x: cat.x, y: cat.y }, run = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 18), way = run ? direction(to.x - from.x, to.y - from.y) : "idle";
        const walk = (i: number): Pose => ({ sprite: [way, i], x: from.x + (to.x - from.x) * i / run, y: from.y + (to.y - from.y) * i / run });
        return { to, run, walk, box: { x: to.x + side * 24, y: to.y + 7 } };
    }
    /** what's in there? */
    shakePresent(id: string, art: HTMLCanvasElement) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep || cat.dodging || cat.knot || this.hidden) return;
        const { to, run, walk, box } = this.giftSpot(cat);
        cat.act(0, 0, i => i < run ? walk(i) : i >= run + 46 ? undefined : { sprite: ["alert", 0], ...to, icon: i < run + 30 ? "confused" : "bulb" });
        const scene = cat.part;
        this.play(art, i => {
            const k = i - run, up = k > 4 && k < 28;
            return cat.part !== scene || k >= 46 ? undefined : { x: box.x + (up ? k % 4 < 2 ? 2 : -2 : 0), y: box.y - (up ? 8 : 0), turn: up ? k % 4 < 2 ? 14 : -14 : 0 };
        });
    }
    /** the big moment */
    unwrapPresent(id: string, art: { box: HTMLCanvasElement; open: HTMLCanvasElement; lid: HTMLCanvasElement; thing: HTMLCanvasElement; }, name: string) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep || cat.dodging || cat.knot || this.hidden) return;
        const { to, run, walk, box } = this.giftSpot(cat), pop = run + 16, end = pop + 52;
        cat.act(0, 0, i => {
            if (i === pop) cat.note(name);
            return i < run ? walk(i) : i >= end ? undefined : i < pop ? { sprite: [i % 4 < 2 ? "alert" : "idle", 0], ...to, icon: "shock" } : { sprite: ["alert", 0], ...to, hop: i < pop + 24 ? bounce(i, 9) : 0, icon: "love", hearts: i === pop ? 3 : undefined };
        });
        const scene = cat.part, on = () => cat.part === scene;
        this.play(art.box, i => !on() || i >= pop ? undefined : { ...box, turn: i < run ? 0 : i % 4 < 2 ? 5 : -5 });
        this.play(art.open, i => !on() || i >= end ? undefined : i < pop ? { x: -99, y: -99 } : { x: box.x, y: box.y + 2 });
        this.play(art.lid, i => { const k = i - pop; return !on() || k > 16 ? undefined : k < 0 ? { x: -99, y: -99 } : { x: box.x + k * 3, y: box.y - 4 - k * 5 + k * k * .4, turn: k * 25 }; });
        this.play(art.thing, i => { const k = i - pop; return !on() || i >= end ? undefined : k < 0 ? { x: -99, y: -99 } : { x: box.x + (box.x < to.x ? -1 : 1) * Math.max(0, art.thing.width / 2 - 12), y: box.y - Math.min(9, k * 3) - art.thing.height * .3 + (k > 10 && k % 12 < 6 ? 1 : 0) }; });
        ["r", "y", "b", "e", "p", "u", "y", "r"].forEach((c, n) => this.play(picture([c + c, c + c]), i => {
            const k = i - pop, way = (n + .5) / 8 * Math.PI;
            return !on() || k > 20 ? undefined : k < 0 ? { x: -99, y: -99 } : { x: box.x + Math.cos(way) * k * 2.6, y: box.y - 6 - Math.sin(way) * k * 4 + k * k * .22 };
        }));
    }

    private changes = noChanges();
    /** what you or friends changed on it later, and its lights */
    changeTree(changes: Change[]) {
        this.changes = changes;
        if (this.tree) this.drawTree();
    }
    private drawLights() {
        const { el } = this.tree!, kind = `${this.changes[LIGHTS].kind}`;
        if (el.dataset.lights !== kind) {
            el.dataset.lights = kind;
            el.querySelectorAll(".vc-tree-light").forEach(l => l.remove());
            const lights = lightLayers(+kind);
            for (const l of lights) l.className = "vc-tree-light";
            el.querySelector(".vc-tree-green")!.after(...lights);
            el.classList.toggle("vc-tree-fancy", lights.length > 2);
        }
        // (the ones from the shop are already on while you're still decorating)
        el.classList.toggle("vc-tree-lit", el.classList.contains("vc-tree-fancy") && !this.mess);
    }
    private setTree(state: Tree) {
        const t = this.tree!;
        if (state.round !== t.state.round) { t.bringing = []; this.mess = undefined; }
        t.state = state;
        this.drawTree();
        this.onTreeChange?.(state);
    }
    private drawTree() {
        const t = this.tree!;
        this.drawLights();
        looksLike(t.state, this.changes).forEach((kind, spot) => {
            const there = kind > 0 && !t.bringing.some(b => b.spot === spot) && !this.mess?.things.some(m => m.spot === spot), old = t.bits[spot];
            if (old && (!there || old.dataset.kind !== `${kind}`)) { old.remove(); t.bits[spot] = undefined; }
            if (!there || t.bits[spot]) return;
            const el = t.bits[spot] = ornament(spot, kind), [x, y] = SPOTS[spot];
            el.dataset.kind = `${kind}`;
            el.style.left = `${x - (el.width >> 1)}px`; el.style.top = `${y - (el.height >> 1)}px`;
            t.el.append(el);
        });
        t.el.classList.toggle("vc-tree-full", isFull(t.state) && !t.bringing.length && !this.mess);
    }
    /** on top of the chat box, on the side of the bed. Or where you dragged it */
    private placeTree() {
        const t = this.tree!, at = this.treeAt, half = TREE.w / 2 + 4;
        const x = at ? at.x * wide() : this.corner.endsWith("left") ? half : wide() - half, y = at ? at.y * high() : high() - 84 / scale;
        t.x = Math.round(Math.max(half, Math.min(x, wide() - half)));
        t.y = Math.round(Math.max(TREE.h + 24, Math.min(y, high() - 4)));
        t.el.style.transform = `translate(${t.x - TREE.w / 2}px, ${t.y - TREE.h}px) rotate(${this.leaning().toFixed(1)}deg)`;
        this.placePile();
    }
    private dragTree(green: HTMLElement) {
        green.addEventListener("contextmenu", e => { e.preventDefault(); e.stopPropagation(); });
        green.addEventListener("pointerdown", e => {
            if (e.button === 2 || e.button === 0 && (e.ctrlKey || e.metaKey)) { e.preventDefault(); return this.onDecorate?.(); }
            if (e.button !== 0 || !this.tree) return;
            e.preventDefault();
            const { x, y } = this.tree;
            let moved = false;
            green.setPointerCapture(e.pointerId);
            const move = (m: PointerEvent) => {
                const dx = m.clientX - e.clientX, dy = m.clientY - e.clientY;
                if (!moved && Math.hypot(dx, dy) < 5 || !this.tree) return;
                moved = true;
                this.treeAt = { x: (x + dx / scale) / wide(), y: (y + dy / scale) / high() };
                this.placeTree();
            };
            const up = () => {
                green.removeEventListener("pointermove", move);
                green.removeEventListener("pointercancel", cancel);
                if (!this.tree) return;
                if (!moved) return this.onTree?.();
                this.treeAt = { x: this.tree.x / wide(), y: this.tree.y / high() };   // (not outside of the window)
                this.onTreeMoved?.(this.treeAt);
            };
            const cancel = () => { moved = true; green.removeEventListener("pointerup", up); up(); };
            green.addEventListener("pointermove", move);
            green.addEventListener("pointerup", up, { once: true });
            green.addEventListener("pointercancel", cancel, { once: true });
        });
    }

    /** what to hang on it next. Nothing back = it's full */
    nextHang(extra?: number[]) { return this.tree && !this.tree.fall ? hangSeed(this.tree.state, extra) : undefined; }
    /** it brings something to the tree and jumps up to hang it there */
    hang(id: string, seed: string) {
        const h = readHang(seed), t = this.tree, cat = this.cats.get(id);
        if (!h || !t || t.fall || h.round !== t.state.round || t.state.hung[h.spot] >= h.kind) return;
        // (more than it can carry, or nobody to bring it: then it's just there)
        if (cat && !cat.asleep && !cat.dodging && !this.hidden && !t.bringing.some(b => b.spot === h.spot) && t.bringing.filter(b => b.cat === cat).length < 6) t.bringing.push({ cat, spot: h.spot, kind: h.kind, since: Date.now(), seen: 0 });
        this.setTree({ round: h.round, hung: t.state.hung.map((k, i) => i === h.spot ? h.kind : k) });
    }
    private decorate() {
        const t = this.tree!, now = Date.now(), n = t.bringing.length;
        // something came up (or it takes too long): then it hangs there already
        t.bringing = t.bringing.filter(b => !b.gone && b.cat.el.isConnected && !b.cat.asleep && (b.seen ? now - b.seen < 500 : now - b.since < 20_000));
        if (t.bringing.length !== n) {
            this.drawTree();
            if (this.treeFull && !t.bringing.length) for (const c of this.cats.values()) if (!c.busy && !c.sleeping) c.emote("jump");   // the star is on!
        }
        for (const b of t.bringing) {
            const { cat } = b;
            if (b.seen || cat.busy || t.bringing.find(o => o.cat === cat) !== b || this.parties.some(p => p.cats.includes(cat))) continue;
            const [sx, sy] = SPOTS[b.spot], from = { x: cat.x, y: cat.y }, side = sx < TREE.w / 2 ? -1 : 1, foot = () => t.y - 16;
            const to = () => ({ x: Math.min(Math.max(16, t.x - TREE.w / 2 + sx + side * 9), wide() - 16), y: foot() }), tall = Math.max(4, TREE.h - sy - 20), run = Math.max(1, Math.ceil(Math.hypot(from.x - to().x, from.y - to().y) / 18));
            let up = 0;
            b.seen = now;
            cat.act(0, 0, i => {
                if (this.tree !== t || t.fall || b.gone && i < run) return undefined;
                if (!b.gone) b.seen = Date.now();
                const goal = to(), n = i - run;
                if (n < 0) return { sprite: [direction(goal.x - from.x, goal.y - from.y), i], x: from.x + (goal.x - from.x) * i / run, y: from.y + (goal.y - from.y) * i / run };
                up = n < 4 ? 0 : n < 12 ? Math.sin((n - 4) / 8 * Math.PI) * tall : 0;
                if (n === 8) b.gone = true;
                return n >= 18 ? undefined : { sprite: [n < 4 ? "alert" : n < 12 ? side < 0 ? "scratchWallE" : "scratchWallW" : "idle", n >> 1], ...goal, hop: up, icon: n >= 12 ? "sparkle" : undefined };
            });
            this.play(ornament(b.spot, b.kind), () => b.gone || this.tree !== t || !t.bringing.includes(b) ? undefined : { x: cat.x - side * 9, y: cat.y - up - 3 });
        }
    }

    climbSeed() { return this.tree && climbSeed(this.tree.state); }
    /** what cats do to every Christmas tree */
    climb(id: string, seed: string) {
        const t = this.tree, round = readClimb(seed);
        if (!t || t.fall || round === undefined || isNewer(t.state.round, round)) return;
        if (round !== t.state.round) this.setTree({ round, hung: t.state.hung });
        t.bringing = [];
        this.mess = undefined;
        this.drawTree();
        const wanted = this.cats.get(id), cat = wanted && !wanted.asleep && !wanted.dodging ? wanted : undefined, dir = t.x < wide() / 2 ? 1 : -1, foot = () => ({ x: t.x, y: t.y - 16 });
        const from = { x: cat?.x ?? 0, y: cat?.y ?? 0 }, run = cat ? Math.max(1, Math.ceil(Math.hypot(from.x - t.x, from.y - t.y + 16) / 18)) : 0;
        const fall = t.fall = { cat, i: 0, run, dir: dir as 1 | -1, round };
        if (!cat) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        cat.act(0, 0, i => {
            if (this.tree !== t || t.fall !== fall && i < run + 60) return undefined;
            const k = i - run, at = foot();
            if (k < 0) return { sprite: [direction(at.x - from.x, at.y - from.y), i], x: from.x + (at.x - from.x) * i / run, y: from.y + (at.y - from.y) * i / run, icon: "sparkle" };
            const up = TREE.top * Math.min(1, k / 16), lean = this.leaning() * Math.PI / 180;
            const on = { x: at.x + Math.sin(lean) * (16 + up), y: Math.min(at.y, at.y + 16 - Math.cos(lean) * (16 + up)) };
            if (k < 16) return { sprite: ["scratchWallN", i >> 1], ...on };
            if (k < 26) return { sprite: ["alert", 0], ...on, icon: "sparkle" };   // it did it!
            if (k < CRASH) return { sprite: ["alert", 0], ...on, fall: k < 30 ? 0 : this.leaning(), icon: "shock" };
            const lies = { x: at.x + dir * 70, y: at.y };
            if (k < CRASH + 18) return { sprite: [dir > 0 ? "E" : "W", 0], ...lies, fall: dir * (cat.isPerson ? 90 : 180), icon: "dizzy" };
            if (k < CRASH + 34) return { sprite: [k % 8 < 4 ? "idle" : "tired", 0], ...lies, icon: "dots" };   // it wasn't me
            return k >= CRASH + 50 ? undefined : { sprite: ["tired", 0], ...lies, icon: "cry" };   // ...and now it has to clean up
        });
    }
    /** how far it leans over right now, in degrees */
    private leaning() {
        const f = this.tree?.fall, k = f ? f.i - f.run : -1;
        if (!f || k < 0) return 0;
        if (k < 16) return Math.sin(k * .9) * k / 8;
        if (k < 30) return Math.sin(k * .7) * (2 + (k - 16) * .45);
        if (k < CRASH) return f.dir * 84 * ((k - 30) / (CRASH - 30)) ** 2;
        if (k < CRASH + 20) return f.dir * 84;
        if (k < CRASH + 30) return f.dir * 84 * (CRASH + 30 - k) / 10;
        return Math.sin(k) * Math.max(0, CRASH + 38 - k) * .7;
    }
    private crash() {
        const t = this.tree!, { dir, cat, round } = t.fall!;
        // everything rolls away, and stays there until it's put back
        const mess: NonNullable<Cats["mess"]> = { cat, things: [], workers: new Map(cat && !this.asksFirst ? [[cat, idleWorker()]] : []), since: Date.now(), rest: 0, until: cat && this.asksFirst ? Date.now() + THINK_TIME : 0, left: false, cleaners: new Set() };
        looksLike(t.state, this.changes).forEach((kind, spot) => {
            if (!kind) return;
            const [sx, sy] = SPOTS[spot], x = t.x + dir * (TREE.h - sy), y = t.y - 4 - (dir > 0 ? TREE.w / 2 - sx : sx - TREE.w / 2) * .5, vx = dir * (1 + Math.random() * 5) - Math.random() * 3, tall = 10 + Math.random() * 26;
            const thing = { spot, kind, x: Math.max(12, Math.min(x + vx * 14, wide() - 12)), y: t.y - 3 };
            mess.things.push(thing);
            this.play(ornament(spot, kind), i => {
                if (this.tree !== t || this.mess !== mess || !mess.things.includes(thing)) return undefined;
                for (const [c, w] of mess.workers) if (w.held && w.spot === spot) return { x: c.x - w.side * 9, y: c.y - w.up - 3 };
                const far = (thing.x - x) * (1 - .93 ** i);
                return { x: x + far, y: Math.min(t.y - 3, i < 8 ? y - Math.sin(i / 8 * Math.PI) * tall + (t.y - 3 - y) * i / 8 : t.y - 3 - Math.max(0, Math.sin((i - 8) / 5 * Math.PI)) * Math.max(0, 6 - (i - 8) * .6)), turn: far * 6 };
            });
        });
        // (the same things go back to the same spots, so everyone's tree already knows how it ends)
        // (a friend whose tree fell a bit sooner may have told us already: that's the same fall)
        this.setTree({ round: isNewer(nextRound(round), t.state.round) ? nextRound(round) : t.state.round, hung: t.state.hung });
        if (mess.things.length) {
            this.mess = mess;
            const id = this.idOf(cat), { choice } = t.fall!;
            // (they may have chosen before it fell over here)
            if (id !== undefined && choice === "leave") this.leaveMess(id); else if (id !== undefined && choice) this.help(id);
            else if (id !== undefined && this.asksFirst) this.onMess?.(id);
        }
        this.drawTree();
        for (const c of this.cats.values()) if (c !== cat && !c.busy && !c.sleeping) c.emote("shock");
    }
    /** comes to help whoever has to clean up. False: there's nothing to clean, or it's already doing that */
    help(id: string) {
        const cat = this.cats.get(id), m = this.mess, f = this.tree?.fall;
        if (cat && !m && f?.cat === cat) f.choice = "clean";
        if (!cat || !m || !this.tree || m.workers.has(cat)) return false;
        if (m.left) m.since = Date.now();
        if (m.cat === cat) { m.until = 0; m.left = false; }
        m.workers.set(cat, idleWorker());
        if (cat.free) cat.emote("jump");
        return true;
    }
    /** "someone else can do it" */
    leaveMess(id: string) {
        const cat = this.cats.get(id), m = this.mess, f = this.tree?.fall;
        if (cat && !m && f?.cat === cat) f.choice = "leave";
        if (!cat || m?.cat !== cat || m.left) return false;
        const w = m.workers.get(cat);
        if (w) Object.assign(w, idleWorker());
        m.workers.delete(cat);
        m.until = 0;
        m.left = true;
        m.since = Date.now();
        if (cat.free) cat.emote("dance");
        return true;
    }
    /** you break it, you fix it: picks everything up, one by one, and hangs it back. The star goes last. Friends can help */
    private tidy() {
        const m = this.mess!, now = Date.now(), here = new Set(this.cats.values()), able: [Cat, Worker][] = [];
        if (m.until && now > m.until) {   // no answer: then it just cleans up
            m.until = 0;
            m.since = now;
            if (m.cat && !m.workers.has(m.cat)) m.workers.set(m.cat, idleWorker());
        }
        for (const [cat, w] of m.workers) {
            if (here.has(cat) && !cat.asleep) able.push([cat, w]);
            else Object.assign(w, idleWorker());   // (what it was carrying is for someone else now)
        }
        if (!able.length && (m.until || m.left && now - m.since < LEFT_FOR)) return;
        // they all left, fell asleep or have been busy for ages: then everything goes back by itself
        if (!able.length || now - m.since > 150_000) {
            if (++m.rest % 4 === 0) this.hungBack((m.things.find(x => x.spot !== STAR) ?? m.things[0]).spot);
            return;
        }
        for (const [cat, w] of able) if (this.mess === m) this.tidyOne(cat, w);
    }
    private hungBack(spot: number, by?: Cat) {
        const m = this.mess!;
        if (by) m.cleaners.add(by);
        m.things = m.things.filter(x => x.spot !== spot);
        for (const w of m.workers.values()) if (w.spot === spot) Object.assign(w, idleWorker());
        if (!m.things.length) {
            this.mess = undefined;
            this.treeCalm = Date.now() + 180_000;
            const culprit = this.idOf(m.cat);
            if (culprit !== undefined && m.cleaners.size && !m.cleaners.has(m.cat!)) this.onCleaned?.(culprit, [...m.cleaners].map(c => this.idOf(c)).filter((id): id is string => id !== undefined));
        }
        this.drawTree();
        if (this.treeFull && !this.tree!.bringing.length) for (const c of this.cats.values()) if (!c.busy && !c.sleeping) c.emote("jump");
    }
    private tidyOne(cat: Cat, w: Worker) {
        const t = this.tree!, m = this.mess!, now = Date.now();
        if (w.spot !== undefined) {
            if (now - w.seen < 500) return;
            Object.assign(w, idleWorker());   // something came up on the way. It tries again
        }
        if (cat.busy || this.parties.some(p => p.cats.includes(cat))) { w.rest = 0; return; }
        if (++w.rest < 4) return;   // so there's room for something else in between
        const taken = [...m.workers.values()].map(o => o.spot);
        const thing = m.things.filter(x => !taken.includes(x.spot) && (x.spot !== STAR || m.things.length === 1)).sort((a, b) => Math.abs(a.x - cat.x) - Math.abs(b.x - cat.x))[0];
        if (!thing) return;   // the others have the last ones
        w.rest = 0;
        const { spot } = thing, [sx, sy] = SPOTS[spot], from = { x: cat.x, y: cat.y }, side = sx < TREE.w / 2 ? -1 : 1;
        const there = { x: Math.max(16, Math.min(thing.x, wide() - 16)), y: thing.y - 13 }, tall = Math.max(4, TREE.h - sy - 20);
        const goal = () => ({ x: Math.min(Math.max(16, t.x - TREE.w / 2 + sx + side * 9), wide() - 16), y: t.y - 16 });
        const steps = (a: { x: number; y: number; }, b: { x: number; y: number; }) => Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 18));
        const first = steps(from, there), PICK = 4, second = steps(there, goal());
        const walk = (a: { x: number; y: number; }, b: { x: number; y: number; }, i: number, n: number) => ({ sprite: [direction(b.x - a.x, b.y - a.y), i] as [string, number], x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n });
        Object.assign(w, { spot, seen: now, side });
        let done = false;
        cat.act(0, 0, i => {
            if (this.tree !== t || t.fall || !done && (this.mess !== m || w.spot !== spot)) return undefined;
            if (!done) w.seen = Date.now();
            if (i < first) return walk(from, there, i, first);
            if (i < first + PICK) { if (i === first + 2) w.held = true; return { sprite: ["tired", 0], ...there }; }
            const n = i - first - PICK - second;
            if (n < 0) return walk(there, goal(), n + second, second);
            const up = n < 2 || n >= 10 ? 0 : Math.sin((n - 2) / 8 * Math.PI) * tall;
            if (!done) w.up = up;
            if (n === 6) { done = true; this.hungBack(spot, cat); }
            return n >= 12 ? undefined : { sprite: [n < 2 ? "alert" : n < 10 ? side < 0 ? "scratchWallE" : "scratchWallW" : "idle", n >> 1], ...goal(), hop: up };
        });
    }
    private treeStep() {
        const t = this.tree;
        if (!t) return;
        if (t.fall) {
            const k = ++t.fall.i - t.fall.run;
            if (k === CRASH) this.crash();
            if (k > CRASH + 38) t.fall = undefined;
        } else {
            this.decorate();
            if (this.mess) this.tidy();
        }
        this.placeTree();
    }

    /** tied to the tree right now */
    isTied(id: string) { return Date.now() < (this.cats.get(id)?.tied ?? 0); }
    /** revenge for leaving the mess to someone else: drags them to the Christmas tree and ties them to it with the lights. No tree here: then it brings one */
    tie(id: string, at: string, note?: string) {
        const who = this.cats.get(id), cat = this.cats.get(at);
        if (!cat || !who || who === cat || cat.asleep || cat.dodging) return;
        const t = this.tree && !this.tree.fall ? this.tree : undefined, able = !who.asleep && !who.dodging;
        this.parties = this.parties.filter(p => !p.cats.includes(cat) && !(able && p.cats.includes(who)));
        who.since = cat.since = Date.now();
        const own = { x: Math.min(Math.max(60, cat.x), wide() - 60), y: Math.min(Math.max(70, cat.y), high() - 30) };
        const foot = () => t ? { x: t.x, y: t.y - 16 } : own, UP = t ? 24 : 10, WIDE = t ? 38 : 32;
        const from = { x: who.x, y: who.y }, start = { x: cat.x, y: cat.y }, side = who.x < cat.x ? -1 : 1, near = { x: start.x + side * 20, y: start.y };
        const steps = (a: { x: number; y: number; }, b: { x: number; y: number; }) => Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 16));
        const there = able ? steps(from, near) : 0, arrive = there + steps(start, foot()), LAPS = 45, end = arrive + LAPS;
        const walk = (a: { x: number; y: number; }, b: { x: number; y: number; }, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
        const round = (i: number) => { const a = (i - arrive) / LAPS * Math.PI * 6, f = foot(); return { x: f.x + Math.cos(a) * WIDE, y: f.y + 6 + Math.sin(a) * 8 }; };
        const off = { x: -200, y: -200 };
        let beat = 0, whoBeat = 0;
        cat.tied = 0;
        // (the tree fell over, or was put away: free!)
        const tree = t ? undefined : spareTree(), gone = () => t ? this.tree !== t || !!t.fall : !tree!.isConnected;
        const free = () => { if (cat.knot === back) { cat.tied = 0; cat.knot = undefined; } return undefined; };
        /** tied to it, for this many steps now */
        const stuck = (k: number): Pose | undefined => {
            if (!cat.tied) { cat.tied = Date.now() + TIED_FOR; if (note) cat.note(note); }
            if (Date.now() >= cat.tied) return free();
            // wriggles, looks angry, gives up for a bit, tries again
            const f = foot(), n = k % 90, wild = n < 24;
            return { sprite: [n > 75 ? "tired" : "alert", 0], x: f.x + (wild ? k % 2 * 2 - 1 : 0), y: f.y - UP, fall: wild ? Math.sin(k * 1.4) * 9 : 0, nameless: k > 32, mood: k < 40 ? "angry" : "sad", icon: k < 40 ? "angry" : n > 50 ? "cry" : undefined };
        };
        // someone petted it, it did an emote, Discord was minimized...: the lights pull it right back
        const back = () => {
            if (gone() || cat.tied && Date.now() >= cat.tied) return void free();
            const at = { x: cat.x, y: cat.y }, f = foot(), far = Math.hypot(at.x - f.x, at.y - f.y + UP), n = far < 20 ? 0 : Math.ceil(far / 16), k = cat.tied ? 41 : 0;
            if (!lights.some(l => l.isConnected)) wrap();
            cat.act(0, 0, i => gone() ? free() : i < n ? { sprite: ["alert", 0], ...walk(at, { x: foot().x, y: foot().y - UP }, i / n), hop: bounce(i, 6), icon: "shock" } : stuck(k + i - n));
        };
        const lights = [0, 1].map(tieLights);
        const wrap = () => lights.forEach((el, n) => this.play(el, i => {
            if (cat.knot !== back || !cat.el.isConnected || gone() || cat.tied && Date.now() >= cat.tied) return undefined;
            const f = foot();
            return !cat.tied || (i >> 2) % 2 !== n || Math.hypot(cat.x - f.x, cat.y - f.y + UP) > 20 ? off : { x: f.x, y: f.y - UP + 11 };
        }));
        cat.knot = back;
        cat.act(0, 0, i => {
            beat = i;
            if (gone()) return free();
            const f = foot();
            if (i < there) return { sprite: ["alert", 0], ...start };
            if (i < arrive) return { sprite: ["alert", 0], ...walk(start, f, (i - there) / (arrive - there)), hop: bounce(i, 6), icon: "shock" };
            const up = UP * Math.min(1, (i - arrive) / 12);
            if (i < end) return { sprite: ["alert", 0], x: f.x, y: f.y - up, icon: "shock" };
            return stuck(i - end);
        });
        if (able) who.act(0, 0, i => {
            whoBeat = i;
            if (i < there) return { sprite: [direction(near.x - from.x, near.y - from.y), i], ...walk(from, near, i / there), icon: "angry" };
            if (i > beat + 3) return undefined;   // (they got away)
            const f = foot();
            if (i < arrive) return { sprite: [direction(f.x - start.x, f.y - start.y), i], ...walk(near, { x: f.x + WIDE, y: f.y + 6 }, (i - there) / (arrive - there)), mood: "smug" };
            if (i < end) { const a = round(i), b = round(i + 1); return { sprite: [direction(b.x - a.x, b.y - a.y), i], ...a, mood: "smug" }; }
            return i >= end + 30 ? undefined : { sprite: ["alert", 0], x: f.x + WIDE + 14, y: f.y, hop: bounce(i, 6), icon: "sparkle" };
        });
        const on = (i: number) => i <= 1 || i <= beat + 3;
        // the string of lights it pulls along, and then it's around both of them
        for (let n = 1; n <= 9; n++) this.play(lightBulb(n), i => !on(i) || i >= end ? undefined : i - n * .8 < arrive || able && i > whoBeat + 3 ? off : round(i - n * .8));
        wrap();
        if (!tree) return;
        this.play(tree, i => cat.knot !== back || !cat.el.isConnected ? undefined : i < there ? off : { x: own.x, y: own.y - 13 });
        this.root?.prepend(tree);
    }

    // ---------- secrets ----------
    isGold(id: string) { return Date.now() < (this.cats.get(id)?.golden ?? 0); }
    /** back to its own colours */
    ungold(id: string) { const cat = this.cats.get(id); if (cat) cat.golden = 0; }
    /** a golden 8-bit one, for a minute */
    gold(id: string) {
        const cat = this.cats.get(id);
        if (!cat) return;
        cat.golden = Date.now() + 60_000;
        if (!cat.asleep) cat.emote("sparkle");
        for (let n = 0; n < 40; n++) {
            const dx = (Math.random() - .5) * 44, dy = -Math.random() * 40 + 8, from = n * 15;
            this.play(picture(n % 2 ? [".y.", "yoy", ".y."] : ["..y..", "..y..", "yyoyy", "..y..", "..y.."]), i => i > from + 8 || Date.now() > cat.golden ? undefined : i < from ? { x: -50, y: -50 } : { x: cat.x + dx * cat.size, y: cat.y + dy * cat.size - (i - from) });
        }
    }
    /** petted too much: it melts, and slowly gets back up */
    melt(id: string) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep || cat.dodging || !this.root) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const { x, y } = cat, pool = document.createElement("div"), blob = puddle(cat.fur), mine = () => cat.el.isConnected && cat.performing;
        cat.act(x, y, i => {
            if (i >= 140) return undefined;
            const flat = i < 16 ? 0 : i < 44 ? (i - 16) / 28 : i < 100 ? 1 : i < 126 ? 1 - (i - 100) / 26 : 0;
            cat.flat = flat && Math.max(.01, Math.min(1, flat + (flat === 1 ? Math.sin(i / 3) * .04 : 0)));
            return { sprite: [i > 126 ? "alert" : "tired", 0], x: i < 16 ? i % 2 * 2 - 1 : 0, hop: i > 126 ? bounce(i, 7) : 0, icon: i < 60 ? "love" : i > 126 ? "sparkle" : undefined, hearts: i < 60 && i % 8 === 2 ? 1 : 0 };
        });
        blob.style.cssText = "position: absolute; left: -18px; top: -1px; image-rendering: pixelated";
        pool.style.cssText = "position: absolute; left: 0; top: 0";
        pool.append(blob);
        this.play(pool, i => {
            if (i > 1 && (!mine() || i > 128)) return undefined;
            const size = i < 20 ? 0 : i < 44 ? (i - 20) / 24 : i < 104 ? 1 : 1 - (i - 104) / 24;
            blob.style.scale = `${(Math.ceil(size * 6) / 6 * cat.size).toFixed(2)}`;
            return { x, y: y + 13 * cat.size };
        });
        this.root.prepend(pool);   // under it
    }
    /** a UFO takes it, and puts it down somewhere else with a little hat */
    abduct(id: string, seed: string) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep || cat.dodging || cat.inside || !this.root) return;
        const h = [...seed].reduce((x, c) => Math.imul(x ^ c.charCodeAt(0), 0x01000193), 7) >>> 0;
        const from = { x: Math.min(Math.max(50, cat.x), wide() - 50), y: Math.max(120, cat.y) }, to = { x: 90 + (h % 1000) / 1000 * Math.max(0, wide() - 180), y: 150 + (h >>> 10) % 1000 / 1000 * Math.max(0, high() - 270) };
        const UP = 80, ship = ufo(), lights = [beamLight(UP), beamLight(UP)], mine = () => cat.el.isConnected && cat.performing;
        const at = (i: number) => {   // where the UFO is
            const t = (a: number, b: number) => { const p = Math.min(1, Math.max(0, (i - a) / (b - a))); return p * p * (3 - 2 * p); };
            const x = i < 22 ? from.x - 300 * (1 - t(0, 22)) : i < 120 ? from.x + (to.x - from.x) * t(58, 86) : to.x + 320 * t(120, 140);
            const y = i < 22 ? from.y - UP - 260 * (1 - t(0, 22)) : i < 120 ? from.y + (to.y - from.y) * t(58, 86) - UP : to.y - UP - 400 * t(120, 140);
            return { x, y: y + Math.sin(i / 3) * 2 };
        };
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const start = { x: cat.x, y: cat.y };
        cat.act(0, 0, i => {
            if (i >= 150) return undefined;
            if (i === 54) cat.gone(true);
            if (i === 92) { cat.gone(false); cat.alien = Date.now() + 600_000; }
            const spin = AROUND[i % 8];
            if (i < 28) { const p = Math.min(1, i / 10); return { sprite: ["alert", 0], x: start.x + (from.x - start.x) * p, y: start.y + (from.y - start.y) * p, icon: i > 10 ? "shock" : undefined }; }
            if (i < 54) return { sprite: [spin, i], ...from, hop: (i - 28) / 26 * (UP - 14) };
            if (i < 92) return { sprite: ["idle", 0], ...to };
            if (i < 114) return { sprite: [spin, i], ...to, hop: (114 - i) / 22 * (UP - 14) };
            return { sprite: [i < 124 ? "tired" : "alert", 0], ...to, icon: i < 126 ? "confused" : "sparkle" };
        });
        // (0 isn't started yet, so only after that it can have been stopped)
        this.play(ship, i => i > 1 && i < 140 && !mine() || i > 140 ? undefined : at(i));
        lights.forEach((el, n) => this.play(el, i => {
            const on = n ? i >= 90 && i < 118 : i >= 24 && i < 56, p = at(i);
            return i > 1 && !mine() || i > 118 ? undefined : on ? { x: p.x, y: p.y + 9 + UP / 2 } : { x: -99, y: -199 };
        }));
        for (const el of lights) this.root.prepend(el);
    }

    /** in the middle of an emote, or on its way to one (sitting at a pond doesn't count) */
    performing(id: string) {
        const cat = this.cats.get(id);
        return !!cat && (cat.performing || this.parties.some(p => p.cats.includes(cat)));
    }
    /** stop what it's doing right now */
    halt(id: string) {
        const cat = this.cats.get(id);
        if (!cat) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        cat.tied = 0;
        cat.knot = undefined;
        cat.quit();
    }

    // ---------- stargazing ----------
    private skyAt = 0;
    private wishing = 0;
    /** everyone here sits together and looks up at the stars. Now and then a shooting star: they make a wish. At the end they fall asleep */
    onMoon?: () => void;
    starsOf?: (id: string) => number;
    /** who's here that the stars know */
    starsHere() { return [...this.cats.keys()].reduce((all, id) => all | (this.starsOf?.(id) ?? 0), 0); }
    private moonAt?: { x: number; y: number; };
    /** gift: it's for you */
    moonVisit(id: string, gift?: () => void, fancy = false) {
        const cat = this.cats.get(id);
        if (!cat || this.hidden) return gift?.();
        const from = this.moonAt ?? { x: Math.min(cat.x + 150, wide() - 20), y: Math.max(20, cat.y - 190) }, to = { x: cat.x, y: Math.min(cat.y + 28, high() - 10) }, left = to.x < from.x, off = { x: -50, y: -50 };
        const DOWN = 36, STAY = 34, HOPS = 4;
        const way = (t: number) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - Math.abs(Math.sin(t * HOPS * Math.PI)) * 24 });
        const piece = (jumps: boolean, west: boolean, on: (i: number) => boolean) => {
            const el = moonBunny(jumps, west);
            this.play(el, i => {
                if (i > DOWN * 2 + STAY || !cat.el.isConnected) return undefined;
                if (!on(i)) return off;
                const t = i < DOWN ? i / DOWN : i < DOWN + STAY ? 1 : 1 - (i - DOWN - STAY) / DOWN;
                el.style.opacity = `${Math.min(1, t * 6)}`;
                return t === 1 ? { ...to, y: to.y - (i % 12 < 3 ? 2 : 0) } : way(t);
            });
        };
        piece(true, left, i => i < DOWN);
        piece(false, left, i => i >= DOWN && i < DOWN + STAY);
        piece(true, !left, i => i >= DOWN + STAY);
        if (fancy) this.play(tinyFedora(), i => {
            if (i > DOWN * 2 + STAY || !cat.el.isConnected) return undefined;
            const down = i < DOWN, sits = !down && i < DOWN + STAY, west = down ? left : !left, k = i - DOWN, tip = sits && k > 6 && k < 16 ? 7 : 0;
            if (sits) return { x: to.x + (left ? -3 : 3), y: to.y - 7 - tip - (i % 12 < 3 ? 2 : 0), turn: tip ? left ? -20 : 20 : 0 };
            const p = way(down ? i / DOWN : 1 - (i - DOWN - STAY) / DOWN);
            return { x: p.x + (west ? -4 : 4), y: p.y - 7 };
        });
        this.play(treat(DISHES.indexOf("mooncake"), fullMoon() ? 2 : 1), i => {
            if (i === DOWN + 20) { this.wishing = 16; gift?.(); }
            const k = i - DOWN - 6;
            return i > DOWN + 20 ? undefined : k < 0 ? off : { x: to.x + (left ? -26 : 26), y: to.y - 12 - bounce(k, 6) };
        });
    }
    /** the same, but they let sky lanterns go */
    lanterns(id: string) { this.stargaze(id, "lanterns"); }
    fireworks(id: string) { this.stargaze(id, "fireworks"); }
    /** 10, 9, 8... at: when it's 0. False if there's nobody to do it */
    countdown(id?: string, at = Date.now() + 13_000) {
        id ??= [...this.cats].find(([, c]) => !c.asleep && !c.dodging && !c.inside)?.[0];
        if (!id || !this.cats.has(id) || this.hidden) return false;
        this.stargaze(id, "countdown", at);
        return true;
    }
    stargaze(id: string, what: "stars" | "lanterns" | "fireworks" | "countdown" = "stars", at = 0, also = 0) {
        const lanterns = what === "lanterns", party = what === "fireworks" || what === "countdown";
        const first = this.cats.get(id);
        if (!first || this.hidden) return;
        const all = [first, ...[...this.cats.values()].filter(c => c !== first && !c.asleep && !c.dodging && !c.inside)].slice(0, 8);
        const hour = new Date().getHours(), night = hour >= 20 || hour < 6, began = this.skyAt = Date.now(), STEPS = what === "countdown" ? Math.ceil((at - began) / 100) + 150 : what === "fireworks" ? 210 : 320;
        const cx = Math.min(Math.max(180, first.x), wide() - 180), cy = Math.min(Math.max(210, first.y), high() - 50);
        let longest = 0;
        all.forEach((c, n) => {
            this.parties = this.parties.filter(p => !p.cats.includes(c));
            c.since = Date.now();
            const from = { x: c.x, y: c.y }, to = { x: cx + (n - (all.length - 1) / 2) * 28, y: cy }, there = 4 + Math.ceil(Math.hypot(from.x - to.x, from.y - to.y) / 18);
            longest = Math.max(longest, there);
            c.act(0, 0, i => {
                if (this.skyAt !== began || i > there + STEPS) return undefined;
                if (n === 0 && this.wishing > 0) this.wishing--;
                if (i < there) return { sprite: [direction(to.x - from.x, to.y - from.y), i], x: from.x + (to.x - from.x) * i / there, y: from.y + (to.y - from.y) * i / there };
                const k = i - there, wish = this.wishing > 0;
                if (!party && k > STEPS - 50) return { sprite: k > STEPS - 40 ? ["sleeping", k >> 3] : ["tired", 0], ...to, icon: k > STEPS - 40 && n === 0 ? "sleepy" : undefined };
                return { sprite: ["N", 0], ...to, hop: wish ? bounce(k, 6) : 0, icon: wish ? "sparkle" : undefined };
            });
        });
        const total = longest + STEPS, area = (r: number) => ({ x: cx + (r * 2 - 1) * 190, y: cy - 60 - Math.random() * 150 });
        const sky = (el: HTMLElement, x: number, y: number, blink: number) => this.play(el, i => {
            if (this.skyAt !== began || i > total) return undefined;
            const fade = Math.min(1, i / 20, (total - i) / 20);
            el.style.opacity = `${fade * (blink && (i + blink) % 40 < 6 ? .3 : 1)}`;
            return { x, y };
        });
        if (lanterns) {
            // one from everyone, and then more and more
            for (let n = 0; n < all.length + 14; n++) {
                const own = n < all.length, x = own ? cx + (n - (all.length - 1) / 2) * 28 : cx + (Math.random() * 2 - 1) * 180;
                const start = longest + (own ? 12 + n * 5 : 60 + (n - all.length) * 11), sway = Math.random() * 6, el = skyLantern(n, !own && n % 3 > 0);
                el.classList.add("vc-sky-lantern");
                if (own) this.play(document.createElement("i"), i => { if (i === start && this.skyAt === began) this.wishing = 14; return i > start ? undefined : { x: -50, y: -50 }; });
                this.play(el, i => {
                    if (this.skyAt !== began || i > total) return undefined;
                    const k = i - start;
                    if (k < 0) return { x: -50, y: -50 };
                    const up = own ? 26 + k * 1.1 : 10 + k * 1.2;
                    el.style.opacity = `${Math.min(1, (own ? k + 4 : k) / 8, Math.max(0, 250 - up) / 40, (total - i) / 20)}`;
                    return { x: x + Math.sin(k / 14 + sway) * Math.min(14, k / 5), y: cy - up };
                });
            }
        }
        for (let n = 0; n < (party ? 8 : lanterns ? 12 : night ? 30 : 18); n++) {
            const { x, y } = area(Math.random());
            sky(picture(n % 3 ? [".y.", "yoy", ".y."] : ["..y..", "..y..", "yyoyy", "..y..", "..y.."]), x, y, n % 4 ? Math.floor(Math.random() * 40) : 0);
        }
        if (party) return this.show(cx, cy, longest, total, () => this.skyAt === began, what === "countdown" ? at : 0);
        if (night) {
            const el = moon(fullMoon()), at = this.moonAt = { x: cx + 160, y: cy - 190 };
            let clicks = 0, wobble = 0;
            el.className = "vc-sky-moon";
            el.addEventListener("click", e => {
                e.stopPropagation();
                if (!this.onMoon || !this.cats.has("me") || clicks > 4) return;
                wobble = 6;
                if (++clicks === 5) this.onMoon();
            });
            this.play(el, i => {
                if (this.skyAt !== began || i > total) { if (this.moonAt === at) this.moonAt = undefined; return undefined; }
                el.style.opacity = `${Math.min(1, i / 20, (total - i) / 20)}`;
                if (wobble) wobble--;
                return { x: at.x + (wobble % 2 ? 2 : 0), y: at.y - (wobble > 3 ? 2 : 0) };
            });
        }
        if (lanterns) return;
        const stars = also | this.starsHere();
        WRITINGS.forEach((w, n) => {
            if (!(stars & 1 << n)) return;
            const el = document.createElement("canvas"), at = { x: cx + w.x, y: cy + w.y }, start = longest + 50;
            el.width = w.w; el.height = w.h;
            this.play(el, i => {
                if (this.skyAt !== began || i > total) return undefined;
                const k = i - start;
                if (k >= 0 && k <= w.steps) drawWriting(el, w, k);
                if (k === w.steps) this.wishing = 20;
                el.style.opacity = `${Math.max(0, Math.min(1, (total - i) / 20)) * (k > w.steps && k % 24 < 4 ? .7 : 1)}`;
                return at;
            });
        });
        // shooting stars
        let next = longest + 40;
        this.play(document.createElement("i"), i => {
            if (this.skyAt !== began || i > total - 60) return undefined;
            if (i === next) {
                next += 55 + Math.floor(Math.random() * 40);
                const sx = cx - 180 + Math.random() * 160, sy = cy - 200 + Math.random() * 40;
                this.play(picture(["yy.....", ".yyo...", "...yoo.", ".....oo"]), j => j > 11 ? undefined : { x: sx + j * 14, y: sy + j * 6 });
                this.wishing = 22;
            }
            return { x: -50, y: -50 };
        });
    }

    /** fireworks, and before that the big numbers if it's a countdown (at: when it's 0) */
    private show(cx: number, cy: number, first: number, total: number, on: () => boolean, at: number) {
        const words = (text: string, y: number, big: boolean, when: () => boolean) => {
            const el = document.createElement("div"), inside = document.createElement("span");
            el.className = big ? "vc-ny vc-ny-big" : "vc-ny";
            inside.textContent = text;
            el.append(inside);
            this.play(el, i => !on() || i > total ? undefined : when() ? { x: cx, y } : { x: -999, y: -999 });
        };
        const left = () => Math.ceil((at - Date.now()) / 1000);
        if (at) {
            for (let n = 10; n > 0; n--) words(`${n}`, cy - 105, true, () => left() === n);
            words("Happy New Year!", cy - 62, false, () => left() <= 0);
            words(`${countingTo(at)}`, cy - 105, true, () => left() <= 0);
        }
        let next = 0, was = 0;
        this.play(document.createElement("i"), i => {
            if (!on() || i > total - 25) return undefined;
            // everyone hops along with the numbers
            if (at && left() > 0) { if (left() !== was && left() <= 10) { was = left(); this.wishing = 6; } return { x: -50, y: -50 }; }
            if (i >= Math.max(first + 4, next)) {
                next = i + 5 + Math.floor(Math.random() * 8);
                this.launch(cx + (Math.random() * 2 - 1) * 170, cy - 14, cy - 95 - Math.random() * 95, on);
            }
            return { x: -50, y: -50 };
        });
    }
    private launch(x: number, from: number, to: number, on: () => boolean) {
        const colour = Math.floor(Math.random() * 6), shape = Math.floor(Math.random() * 3), UP = 9, drift = Math.random() * 16 - 8;
        this.play(rocket(), i => {
            if (!on()) return undefined;
            if (i < UP) return { x: x + drift * i / UP, y: from + (to - from) * Math.sin(i / UP * Math.PI / 2) };
            this.wishing = Math.max(this.wishing, 6);
            burst(shape).forEach(([bx, by], n) => {
                const el = spark(colour + (shape === 1 ? n % 2 : 0), n % 3 === 0);
                this.play(el, j => {
                    if (j > 17 || !on()) return undefined;
                    el.style.opacity = `${Math.min(1, (18 - j) / 8)}`;
                    const far = 1 - .76 ** (j + 1);
                    return { x: x + drift + bx * far, y: to + by * far + j * j * .09 };
                });
            });
            return undefined;
        });
    }

    /** the dragon over everyone's heads. The first one has the head */
    private dragon(order: Cat[], x: number, y: number) {
        const { STEPS, APART } = DRAGON, long = order.length * APART, off = { x: -300, y: 0 };
        const here = () => order.every(c => c.playing && c.el.isConnected);
        const at = (i: number, behind: number) => {
            const p = dragonWay(i, behind);
            return { x: x + p.x, y: y + p.y - 31 + dragonWave(i, behind) - Math.max(0, 22 - i) * 8, left: p.dx < 0 };
        };
        const piece = (el: HTMLElement, behind: number, when = (_: number, _left: boolean) => true) => this.play(el, i => {
            if (i >= STEPS || !here()) return;
            const p = at(i, behind);
            return i < 14 || !when(i, p.left) ? off : p;
        });
        order.forEach((_, n) => piece(pole(), n * APART + 16));
        for (const left of [true, false]) piece(dragonTail(left), long + 12, (_, l) => l === left);
        for (const part of [dragonEdge, dragonBody]) for (let behind = long, n = 0; behind > 8; behind -= 6, n++) piece(part(n), behind);
        for (const left of [true, false]) for (const open of [true, false]) piece(dragonHead(left, open), 0, (i, l) => l === left && i % 16 < 6 === open);
        // and then it's gone, in a cloud of gold
        for (let n = 0; n < order.length * 5; n++) {
            const from = at(STEPS, Math.random() * long), way = Math.random() * Math.PI * 2, fast = 2 + Math.random() * 4;
            this.play(picture(n % 2 ? [".y.", "yoy", ".y."] : ["yy", "yy"]), i => i >= STEPS + 12 || !here() ? undefined
                : i < STEPS ? off : { x: from.x + Math.cos(way) * fast * (i - STEPS), y: from.y + Math.sin(way) * fast * (i - STEPS) + (i - STEPS) ** 2 * .25 });
        }
    }

    /** a red envelope for a friend. If it's for you (opened), you click it to see what's in it. False if nobody can see it */
    redEnvelope(from: string, to: string, n: number, opened?: () => void) {
        const a = this.cats.get(from), b = this.cats.get(to);
        if (!a || !b || a === b || this.hidden) return false;
        a.cheer("love", "Happy New Year!");
        const closed = redEnvelope(), there = 18, wait = opened ? 250 : 45;   // it opens by itself after 25 seconds
        let open = -1;
        if (opened) {
            closed.className = "vc-red-envelope";
            closed.title = "Open it!";
            closed.addEventListener("click", e => { e.stopPropagation(); if (open < 0) open = -2; });
        }
        const spot = () => ({ x: b.x, y: Math.max(16, b.y - 44) });
        this.play(closed, i => {
            const s = spot(), t = Math.min(1, i / there);
            if (open === -2 && i >= there || i >= there + wait || i > there && !b.el.isConnected) {
                open = i;
                this.play(redEnvelope(true), j => j >= 26 ? undefined : spot());
                for (let c = 0; c < Math.min(n, 9); c++) {
                    const way = (c + .5) / Math.min(n, 9) * Math.PI, far = 24 + c % 3 * 8;
                    this.play(coin(), j => j >= 18 ? undefined : { x: s.x + Math.cos(way) * far * Math.min(1, j / 9), y: s.y - Math.sin(way) * far * Math.min(1, j / 9) + Math.max(0, j - 9) ** 2 * .7, turn: j % 4 * 90 });
                }
                if (b.el.isConnected) b.cheer("coin", `+${n} coin${n === 1 ? "" : "s"}!`);
                opened?.();
                return undefined;
            }
            return { x: a.x + (s.x - a.x) * t, y: a.y - 14 + (s.y - a.y + 14) * t - Math.sin(t * Math.PI) * 40 + (t === 1 && i % 10 < 5 ? 1 : 0), turn: t < 1 ? 0 : i % 30 < 6 ? (i % 2 ? 8 : -8) : 0 };
        });
        return true;
    }

    /** coins fly from one to the other */
    pay(from: string, to: string, n: number) {
        const a = this.cats.get(from), b = this.cats.get(to), many = n < 5 ? n : n < 50 ? 5 : 8;
        if (!a || !b || a === b || this.hidden) return;
        a.cheer("coin", `-${n}`);
        for (let c = 0; c < many; c++) this.play(coin(), i => {
            const t = (i - 6 - c * 2) / 12;
            return t > 1 ? undefined : t < 0 ? { x: -99, y: -99 } : { x: a.x + (b.x - a.x) * t, y: a.y - 14 + (b.y - a.y) * t - Math.sin(t * Math.PI) * 46, turn: i % 4 * 90 };
        });
        setTimeout(() => this.cats.get(to) === b && b.cheer("coin", `+${n} coin${n === 1 ? "" : "s"}!`), 1800);
    }
    /** someone caught a fish and holds it up */
    showFish(id: string, name: string) { this.cats.get(id)?.cheer("fish", withoutLetter(name)); }

    private startDodging(show: Show) {
        if (this.dodge) this.stopDodging();
        const cats = [show.a, show.b].map(id => this.cats.get(id)).filter((c): c is Cat => !!c);
        if (!cats.length) return;
        this.parties = this.parties.filter(p => !p.cats.some(c => cats.includes(c)));
        for (const c of cats) { c.reset(); c.dodging = true; }
        let h = [...`${show.seed}${show.seed === "solo00" ? Math.random() : ""}`].reduce((x, c) => Math.imul(x ^ c.charCodeAt(0), 0x01000193), 7);
        const luck = () => { h = Math.imul(h ^ h >>> 15, 0x85ebca6b) + 0x9e3779b9 | 0; return ((h ^ h >>> 13) >>> 0) / 2 ** 32; };
        this.dodge = { show, cats, i: 0, next: 20, n: 0, beams: [], luck };
    }

    private stopDodging() {
        const { dodge } = this;
        if (!dodge) return;
        this.dodge = undefined;
        dodge.beams.forEach(b => b.el.remove());
        for (const c of dodge.cats) { c.dodging = false; c.scorched = 0; c.reset(); c.calm(); }
        const { show } = dodge;
        if (show.winner) for (const id of [show.a, show.b]) this.cats.get(id)?.emote(id === show.winner ? "jump" : "cry");
    }

    private dodgeLasers() {
        const { dodge: d } = this;
        if (!d) return;
        const { show } = d, me = this.cats.get("me");
        d.cats = d.cats.filter(c => c.el.isConnected);
        if (show.over || show.closed || !d.cats.length) return this.stopDodging();
        d.i++;
        for (const c of d.cats) c.since = Date.now();
        for (const id of [show.a, show.b]) if (show.out[id]) {
            const c = this.cats.get(id);
            if (c?.dodging) { c.dodging = false; c.calm(); c.emote("cry"); }
        }
        if (d.i >= d.next) {
            // faster and more of them over time. The first one goes for an animal, the others go anywhere
            const hard = Math.min(1, d.n++ / 45), many = 1 + Math.floor(hard * 3 + d.luck() * 1.3);
            d.next = d.i + Math.round(17 - 9 * hard);
            const prey = me?.dodging ? me : d.cats.find(c => c.dodging);
            for (let n = 0; n < many; n++) {
                const aimed = n === 0 && prey, el = document.createElement("div"), turn = d.luck(), angle = turn < .35 ? 0 : turn < .7 ? 90 : d.luck() * 180;
                el.className = "vc-cat-beam";
                const x = aimed ? prey.x : d.luck() * wide(), y = aimed ? prey.y : d.luck() * high();
                el.style.width = `${(wide() + high()) * 2}px`;
                el.style.transform = `translate(${x - wide() - high()}px, ${y - 11}px) rotate(${angle}deg)`;
                this.root?.append(el);
                d.beams.push({ el, x, y, angle: angle * Math.PI / 180, warn: Math.round(11 - 4 * hard), i: 0 });
            }
        }
        d.beams = d.beams.filter(b => {
            b.i++;
            if (b.i === b.warn) b.el.classList.add("vc-cat-fire");
            if (b.i >= b.warn && b.i < b.warn + 3) for (const c of d.cats) {
                const far = Math.abs((c.x - b.x) * Math.sin(b.angle) - (c.y - b.y) * Math.cos(b.angle));
                // only your own screen decides if you got hit
                if (c.dodging && far < 11 + 9 * c.size && Date.now() >= c.scorched && (c !== me || show.hit?.())) c.scorched = Date.now() + 1500;
            }
            if (b.i === b.warn + 3) b.el.classList.add("vc-cat-fade");
            if (b.i < b.warn + 6) return true;
            b.el.remove();
            return false;
        });
    }

    private actGames() {
        this.shows = this.shows.filter(g => {
            const { show, cats, x, y } = g;
            if (show.over) g.over++;
            const gone = show.closed || g.over > (show.kind === "b" ? 80 : 45) || cats.some(c => !c.el.isConnected || c.asleep) || ![...this.cats.values()].includes(cats[0]) || ![...this.cats.values()].includes(cats[1]);
            if (gone) { for (const c of cats) if (c.playing) c.reset(); return false; }
            if (!g.there) { if (cats.some(c => c.running)) return true; g.there = true; }
            g.i++;
            if (show.kind === "b") {
                // whoever missed gets flour on them, and if the whole cake went wrong everyone does
                const oops = cats.filter((_, n) => show.marks ? show.marks[n] === 0 : show.over && show.cake === 0);
                for (const c of oops) { if (c.floury < Date.now() + 15_000) this.flourBomb(c.x, c.y, 8); c.floury = Date.now() + 25_000; }
            }
            const left = cats[0].x <= cats[1].x ? 0 : 1;
            cats.forEach((c, n) => {
                c.since = Date.now();
                if (c.playing || c.busy) return;   // (being petted: back to it after that)
                const side = n === left ? -1 : 1, me = n ? show.b : show.a;
                c.act(x, y, i => {
                    if (show.kind === "b") {
                        const at = side * 42, mark = show.marks?.[n], paws = side < 0 ? "scratchWallE" : "scratchWallW";
                        if (show.over) return show.cake === undefined ? { sprite: ["idle", 0], x: at, icon: "confused" }
                            : show.cake === 0 ? { sprite: ["tired", 0], x: at + (g.over < 20 ? i % 2 : 0), icon: g.over < 14 ? "shock" : n === left ? "cry" : "laugh" }
                            : g.over < 40 ? { sprite: ["alert", 0], x: at, hop: bounce(i, show.cake === 2 ? 12 : 6), icon: show.cake === 2 ? "sparkle" : "love", hearts: show.cake === 2 && g.over === 4 ? 4 : 0 }
                            : { sprite: [i % 6 < 3 ? "tired" : paws, i >> 1], x: side * 36, icon: "love" };   // nom
                        if (mark !== undefined) return mark ? { sprite: ["alert", 0], x: at, hop: bounce(i, 6), icon: mark === 2 ? "sparkle" : "laugh" } : { sprite: ["tired", 0], x: at, icon: "shock" };
                        if (show.round === 3) return { sprite: [i % 40 > 33 ? "alert" : "idle", 0], x: at, icon: i % 40 > 20 ? "dots" : undefined };
                        return { sprite: [paws, (i + n * 3) >> (show.round === 2 ? 1 : 2)], x: side * 34, hop: show.round === 2 ? bounce(i + n * 3, 3) : 0 };
                    }
                    if (show.over) {
                        if (!show.winner) return { sprite: ["idle", 0], x: side * 42, icon: "confused" };
                        if (show.winner === me) return { sprite: ["alert", 0], x: side * 42, hop: bounce(i, 12), icon: "sparkle" };
                        // the loser lands in the mud
                        return { sprite: ["tired", 0], x: show.kind === "t" ? side * Math.max(0, 14 - g.over * 3) : side * 42, y: show.kind === "t" ? 3 : 0, icon: "cry", soot: show.kind === "t" };
                    }
                    if (show.kind === "t") return { sprite: [side < 0 ? "scratchWallE" : "scratchWallW", i >> 2], x: side * 42 + (left ? -1 : 1) * show.shift * 30 + (i % 4 < 2 ? side : 0), y: i % 3 ? 0 : 1 };
                    const t = show.throws?.[n];
                    return t ? { sprite: ["alert", 0], x: side * 24, icon: ({ r: "rock", p: "paper", s: "scissors" } as const)[t] } : { sprite: ["idle", 0], x: side * 24, hop: bounce(i, 5, 8) };
                });
            });
            return true;
        });
    }

    /** how big everything is on this screen, 1 = normal */
    setSize(size: number) {
        size = Math.min(3, Math.max(.3, +size || 1));
        for (const c of this.cats.values()) {
            c.reset();
            c.tx *= scale / size; c.ty *= scale / size;
            c.place(c.x * scale / size, c.y * scale / size);
        }
        this.parties = [];
        for (const t of this.toys.splice(0)) t.el.remove();
        scale = size;
        if (!this.root) return;
        this.root.style.zoom = `${size}`;
        this.root.style.setProperty("--vc-cat-name", `${1 / size}`);   // names stay the same size
        this.bedtime();
    }

    /** "bottom-right" (or another corner), or "" for no bed */
    setBed(corner: string) {
        this.corner = corner;
        this.beds.forEach(b => b.remove());
        this.beds = [];
        if (!corner || !this.root) return;
        this.beds = [bed(false), bed(true)];
        this.beds[0].style.zIndex = "-1";
        this.beds[1].style.zIndex = "1";
        this.root.append(...this.beds);
        this.bedtime();
    }

    // whoever's owner does nothing for a while (or minimized Discord) goes to bed
    private bedtime() {
        const now = Date.now(), list = [...this.cats.values()];
        const x = this.corner.endsWith("left") ? 8 : wide() - BED[0] - 8, y = this.corner.startsWith("top") ? 40 : high() - BED[1] - 8;
        for (const b of this.beds) b.style.transform = `translate(${x}px, ${y}px)`;
        for (const c of list) {
            const sleepy = this.corner && !c.boxLeft && !c.dozing && (c.asleep || now - c.since > BEDTIME);
            if (!sleepy) { c.bedAt = undefined; c.slot = -1; continue; }
            if (c.slot < 0) for (c.slot = 0; list.some(o => o !== c && o.slot === c.slot);) c.slot++;
            c.bedAt = { x: x + BED[0] / 2 + [0, -24, 24, -12, 12][c.slot % 5], y: y + (c.slot % 5 > 2 ? 4 : 8) };
        }
        // two or more: they shuffle together, under one blanket
        const sleepers = list.filter(c => c.bedAt).sort((a, b) => a.slot - b.slot), n = sleepers.length;
        if (n === 2 || n === 3) [...sleepers].sort((a, b) => [1, 0, 2][a.slot % 3] - [1, 0, 2][b.slot % 3] || a.slot - b.slot).forEach((c, i) => { c.bedAt = { x: x + BED[0] / 2 + (i - (n - 1) / 2) * 24, y: y + 8 }; });
        const cosy = n > 1 && sleepers.every(c => c.napping), width = Math.min(86, n * 24 + 18);
        if (this.cover && (!cosy || this.cover.width !== width || !this.cover.el.isConnected)) { this.cover.el.remove(); this.cover = undefined; }
        if (!cosy || !this.beds[1]) return;
        if (!this.cover) {
            const el = blanket(width);
            el.style.zIndex = "1";
            this.beds[1].after(el);   // hangs over the edge
            this.cover = { el, width, up: 0 };
        }
        const { cover } = this, breathe = Math.floor(now / 900) % 2;
        cover.up = Math.min(12, cover.up + 1);
        cover.el.style.clipPath = `inset(0 0 ${12 - cover.up}px 0)`;
        cover.el.style.transform = `translate(${Math.round(x + BED[0] / 2 - width / 2)}px, ${Math.round(y + 17 + 12 - cover.up - breathe)}px)`;
    }

    private play(el: HTMLElement, at: (i: number) => { x: number; y: number; turn?: number; } | undefined) {
        el.style.display = "none";
        this.root?.append(el);
        this.toys.push({ el, i: 0, at });
    }

    private moveToys() {
        // (what starts while these move has to stay too)
        const now = this.toys;
        this.toys = [];
        const left = now.filter(t => {
            const p = t.at(t.i++);
            if (!p) { t.el.remove(); return false; }
            const { width = 12, height = 12 } = t.el as HTMLCanvasElement;
            t.el.style.display = "";
            t.el.style.transform = `translate(${Math.round(p.x - width / 2)}px, ${Math.round(p.y - height / 2)}px) rotate(${p.turn ?? 0}deg)`;
            return true;
        });
        this.toys = [...left, ...this.toys];
    }

    private toss(x: number, y: number, toX: number, toY: number, big?: boolean) {
        this.play(snowball(big), i => i >= 6 ? undefined : { x: x + (toX - x) * i / 6, y: y + (toY - y) * i / 6 - Math.sin(i / 6 * Math.PI) * (big ? 45 : 24), turn: i * 50 });
        this.play(splat(), i => i >= 9 ? undefined : { x: i < 6 ? -50 : toX, y: toY });
    }

    /** a ball of yarn. Everyone runs after it, and a dog brings it back */
    throwToy(id: string, seed: string) {
        const thrower = this.cats.get(id);
        if (!thrower || thrower.asleep) return;
        thrower.since = Date.now();
        const luck = (text: string) => {   // 0 to 1, the same for everyone
            let h = 7;
            for (const c of `${seed} ${text}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
            h = Math.imul(h ^ h >>> 15, 0x85ebca6b);
            h = Math.imul(h ^ h >>> 13, 0xc2b2ae35);
            return ((h ^ h >>> 16) >>> 0) / 2 ** 32;
        };
        const going = new Set(this.parties.flatMap(p => p.cats));
        const far = (c: Cat, p: { x: number; y: number; }) => Math.hypot(c.x - p.x, c.y - p.y);
        // two places to throw it, and it's the one that's further away
        const ball = [1, 2].map(n => ({ x: (.12 + .76 * luck(`x${n}`)) * wide(), y: (.2 + .6 * luck(`y${n}`)) * high() })).sort((a, b) => far(thrower, b) - far(thrower, a))[0];
        const score = new Map([...this.cats].map(([i, c]) => [c, luck(i === "me" ? this.myId : i)]));
        let players = [...this.cats.values()].filter(c => c !== thrower && !c.asleep && !going.has(c)).sort((a, b) => score.get(b)! - score.get(a)!);
        const alone = !players.length;
        if (alone) players = [thrower];
        this.parties = this.parties.filter(p => !p.cats.includes(thrower));
        const all = new Set([thrower, ...players]);
        const ids = [...this.cats].filter(([, c]) => all.has(c)).map(([i]) => i);
        for (const a of ids) for (const b of ids) if (a < b) this.met.set(`${a} ${b}`, Date.now() + 8000);

        const [winner] = players, from = { x: thrower.x, y: thrower.y }, got = Math.max(16, Math.ceil(6 + far(winner, ball) / 22));
        const fetch = winner.animal === "dog" && !alone, home = { x: from.x + (ball.x > from.x ? 28 : -28), y: from.y };
        const back = fetch ? Math.ceil(Math.hypot(home.x - ball.x, home.y - ball.y) / 16) : 0, end = got + 8 + back + 22;
        const runs = (a: { x: number; y: number; }, b: { x: number; y: number; }, i: number, steps: number): Pose => ({ sprite: [direction(b.x - a.x, b.y - a.y), i], x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps });

        players.forEach((c, n) => {
            const start = { x: c.x, y: c.y }, won = n === 0;
            const spot = won ? ball : { x: ball.x + (n % 2 ? 1 : -1) * (34 + 12 * n), y: ball.y + (n % 3 - 1) * 14 };
            const there = won ? got : Math.max(got + 2 + 2 * n, Math.ceil(6 + far(c, spot) / 30));
            c.act(0, 0, i => {
                if (i < 6) return { sprite: ["alert", 0], ...start, icon: "shock" };
                if (i < there) return runs(start, spot, i - 6, there - 6);
                if (!won) return i >= there + 18 ? undefined : { sprite: ["tired", 0], ...spot, icon: fetch ? "confused" : "cry" };
                if (i < got + 8) return { sprite: ["alert", 0], ...ball, hop: bounce(i, 9), icon: "sparkle" };
                if (!fetch) return i >= end ? undefined : { sprite: [i % 8 < 4 ? "scratchWallE" : "alert", i >> 1], ...ball, hop: bounce(i, 4), icon: "love", hearts: i === got + 12 ? 2 : 0 };
                if (i < got + 8 + back) return runs(ball, home, i - got - 8, back);
                return i >= end ? undefined : { sprite: ["alert", 0], ...home, hop: bounce(i, 6), icon: "love" };
            });
        });
        if (!alone) thrower.act(0, 0, i => i >= end ? undefined
            : { sprite: i < 4 ? [ball.x > from.x ? "scratchWallE" : "scratchWallW", 0] : i < 12 ? ["alert", 0] : ["idle", 0], ...from, hearts: fetch && i === got + 10 + back ? 4 : 0 });
        this.play(yarn(Math.floor(luck("colour") * 5)), i => {
            if (i < 10) return { x: from.x + (ball.x - from.x) * i / 10, y: from.y + (ball.y - from.y) * i / 10 - Math.sin(i / 10 * Math.PI) * 90, turn: i * 70 };
            if (i < got) return { x: ball.x, y: ball.y + 8 - (i < 16 ? Math.sin((i - 10) / 6 * Math.PI) * 16 : 0) };
            if (i >= end || !winner.playing || !winner.el.isConnected) return;
            if (fetch) return { x: winner.x + (i < got + 8 || home.x > ball.x ? 13 : -13), y: winner.y + (i < got + 8 + back ? 2 : 9), turn: i * 20 };
            return { x: ball.x + 18 + Math.sin(i * .8) * 6, y: ball.y + 8, turn: Math.sin(i * .8) * 90 };
        });
    }

    private fluff(x: number, y: number, n: number) {
        for (let i = 0; i < n; i++) {
            const el = feather();
            el.className = "vc-cat-feather";
            el.style.setProperty("--x", `${Math.round(x)}px`);
            el.style.setProperty("--y", `${Math.round(y - 6)}px`);
            el.style.setProperty("--dx", `${Math.random() * 80 - 40}px`);
            el.addEventListener("animationend", () => el.remove());
            this.root?.append(el);
        }
    }

    hasFlower(id: string) { return Date.now() < (this.cats.get(id)?.bloom ?? 0); }

    takeFlower(id: string) {
        const cat = this.cats.get(id);
        if (!cat) return;
        cat.bloom = 0;
        cat.dress();
    }

    /** in a cardboard box, or out of it again */
    toggleBox(id: string, out?: boolean, ms?: number, fort = false) {
        const cat = this.cats.get(id);
        if (!cat) return;
        if (this.guests.has(cat)) { cat.reset(); this.checkGuests(); if (out) return; }
        if (!out && (ms || !cat.boxLeft)) return cat.getInBox(ms, fort);
        cat.since = Date.now();
        cat.noBox();
        if (!cat.boxed) return;
        cat.leaveBox();
        cat.emote("jump");
    }
    private guests = new Map<Cat, { home: Cat; slot: number; }>();   // in (or on the way to) someone else's box
    isGuest(id: string) { const c = this.cats.get(id); return !!c && this.guests.has(c); }
    private fit(home: Cat) {
        const inside = [...this.guests].filter(([g, v]) => v.home === home && g.inside).map(([, v]) => v.slot);
        home.setSlots(1 + Math.max(0, ...inside));
    }

    /** climbs into a friend's box, next to them (two can join) */
    joinBox(id: string, at: string) {
        const guest = this.cats.get(id), home = this.cats.get(at);
        if (!guest || !home?.boxed || guest === home || guest.asleep || this.guests.has(guest)) return;
        const taken = [...this.guests.values()].filter(v => v.home === home).map(v => v.slot), slot = [1, 2].find(n => !taken.includes(n));
        if (!slot) return guest.emote("cry");   // full
        if (guest.boxed || guest.boxLeft) { guest.noBox(); guest.leaveBox(); }
        this.parties = this.parties.filter(p => !p.cats.includes(guest));
        guest.since = home.since = Date.now();
        const from = { x: guest.x, y: guest.y }, to = { x: home.x + 16 * slot, y: home.y };
        const there = 4 + Math.ceil(Math.hypot(from.x - to.x, from.y - to.y) / 18);
        let i0 = 0;
        guest.act(0, 0, i => {
            if (i < there) return { sprite: [direction(to.x - from.x, to.y - from.y), i], x: from.x + (to.x - from.x) * i / there, y: from.y + (to.y - from.y) * i / there };
            const k = i - there;
            if (!home.boxed || !home.el.isConnected) return undefined;
            if (k < 6) return { sprite: ["alert", 0], ...to, y: to.y - 18 * Math.sin(k / 6 * Math.PI) - k * 2 };   // hop in
            if (k === 6) { guest.inside = home; home.front?.before(guest.el); this.fit(home); i0 = i; }
            if (!guest.inside) return undefined;
            const nap = home.boxNapping, d = home.inFort ? 0 : nap ? guest.napHole : home.boxDepth === home.hole ? guest.hole : Math.max(home.boxDepth, -2), j = i - i0;
            return { sprite: nap ? ["sleeping", j >> 3] : [j % 40 < 3 ? "tired" : "idle", 0], ...to, sink: d, icon: nap ? "sleepy" : j < 20 ? "love" : undefined };
        });
        this.guests.set(guest, { home, slot });
    }
    /** they nap in their box (and whoever is in it with them), or wake up */
    boxNap(id: string) {
        const cat = this.cats.get(id), home = cat && (this.guests.get(cat)?.home ?? cat);
        home?.toggleNap();
    }
    /** out of a box they left, or were never really in */
    private checkGuests() {
        for (const [guest, { home }] of this.guests) {
            const gone = ![...this.cats.values()].includes(guest);
            if (!gone && guest.playing && home.boxed && home.el.isConnected) continue;
            this.guests.delete(guest);
            const was = !!guest.inside;
            guest.inside = undefined;
            if (!gone && was) { this.root?.append(guest.el); guest.place(guest.x, guest.y); if (guest.playing) guest.reset(); guest.emote("jump"); }
            this.fit(home);
        }
    }

    /** how much longer it has one */
    boxOf(id: string) { return this.cats.get(id)?.boxLeft ?? 0; }
    fortOf(id: string) { return !!this.cats.get(id)?.wantsFort; }
    /** and it isn't out for an emote */
    inBox(id: string) { return !!this.cats.get(id)?.boxed; }

    /** goes over to their box and knocks */
    knock(id: string, at: string, note?: string) {
        const guest = this.cats.get(id), home = this.cats.get(at);
        if (!guest || !home?.boxed || guest === home || guest.asleep) return;
        this.parties = this.parties.filter(p => !p.cats.includes(guest));
        guest.since = home.since = Date.now();
        const side = guest.x < home.x && home.x > 60 || home.x > wide() - 60 ? -1 : 1, from = { x: guest.x, y: guest.y }, to = { x: home.x + side * 32, y: home.y + 2 };
        const there = 4 + Math.ceil(Math.hypot(from.x - to.x, from.y - to.y) / 18);
        guest.act(0, 0, i => {
            if (i < there) return { sprite: [direction(to.x - from.x, to.y - from.y), i], x: from.x + (to.x - from.x) * i / there, y: from.y + (to.y - from.y) * i / there };
            if (i === there && home.boxed) { home.knock(); if (note) home.note(note); }
            const k = i - there;
            if (k < 16) return { sprite: [side < 0 ? "scratchWallE" : "scratchWallW", k >> 1], ...to };
            return k >= 48 ? undefined : { sprite: ["alert", 0], ...to, hop: k < 24 ? 0 : bounce(k, 6), icon: k < 24 ? undefined : "love", hearts: k === 25 ? 1 : 0 };
        });
    }

    /** what goes with its outfit: sweeping, reading... */
    work(id: string, seed: string) {
        const cat = this.cats.get(id);
        if (!cat) return;
        cat.since = Date.now();
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        cat.work([...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7));
    }
    /** everyone runs to their spot first. Returns where the middle is */
    private assemble(cats: Cat[], gap: number, roomX: number, roomY: number, go: (x: number, y: number) => void) {
        const ids = cats.map(c => [...this.cats].find(([, o]) => o === c)![0]);
        this.parties = this.parties.filter(p => !p.cats.some(c => cats.includes(c)));
        for (const c of cats) { c.reset(); c.since = Date.now(); }
        for (const a of ids) for (const b of ids) if (a < b) this.met.set(`${a} ${b}`, Date.now() + 20_000);
        const middle = (v: number[], room: number, size: number) => Math.min(Math.max(room, v.reduce((x, y) => x + y, 0) / v.length), size - room);
        const x = middle(cats.map(c => c.x), roomX, wide()), y = middle(cats.map(c => c.y), roomY, high()), spot = (i: number) => x + (i - (cats.length - 1) / 2) * gap;
        cats.forEach((c, i) => c.runTo(spot(i), y, 150));
        this.parties.push({ cats, steps: 150, go: () => { cats.forEach((c, i) => c.place(spot(i), y)); go(x, y); } });
    }

    /** they both start their own thing, and then one shares it with the other */
    together(id: string, friend: string, seed: string) {
        const a = this.cats.get(id), b = this.cats.get(friend);
        if (!a || !b || a === b || a.asleep || b.asleep || !a.hasJob && !b.hasJob) return;
        const luck = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
        const host = !b.hasJob || a.hasJob && luck % 2 ? a : b, guest = host === a ? b : a, what = comboOf(host.outfit, guest.outfit), n = Math.floor(luck / 2);
        this.assemble([host, guest], GAP, GAP / 2 + 22, 50, (x, y) => {
            const here = () => host.playing && guest.playing && host.el.isConnected && guest.el.isConnected;
            const pose = (cat: Cat, at: number, then: (i: number) => Frame) => {
                const own = cat.solo(cat === host ? n : n + 1);
                return (i: number): Pose | undefined => {
                    if (i >= ALONE_STEPS + what.steps || i > 1 && !here()) return;
                    const first = i < ALONE_STEPS, { icon, hearts, ...f } = first ? own?.pose(i, n) ?? {} : then(i - ALONE_STEPS);
                    return { ...f, sprite: f.sprite ?? ["idle", 0], x: at, icon: first ? undefined : icon as Icon, hearts: first ? 0 : hearts };
                };
            };
            host.act(x, y, pose(host, -GAP / 2, i => what.host(i, n)), { ...host.solo(n)?.props, ...what.props });
            guest.act(x, y, pose(guest, GAP / 2, i => what.guest(i, n, guest.outfit === "bunnyboy")), { ...guest.solo(n + 1)?.props, ...what.guestProps });
        });
    }

    /** a bored one is about to do its thing: is there someone to do it with? Only on this screen, like all bored animals */
    private joinIn(id: string) {
        const cat = this.cats.get(id);
        if (!cat || !this.touching) return false;
        const other = [...this.cats].find(([, o]) => o !== cat && o.bored && !o.needed && Math.hypot(o.x - cat.x, o.y - cat.y) < 140);
        if (!other) return false;
        this.together(id, other[0], Math.random().toString(36).slice(2));
        return true;
    }

    /** a photo of everyone, three times. onPhoto gets the pictures */
    photo(id: string, friends: string[], seed: string) {
        const first = this.cats.get(id);
        if (!first || first.asleep) return;
        const ids = [id, ...new Set(friends)].filter((x, i) => (i === 0 || x !== id) && this.cats.has(x) && !this.cats.get(x)!.asleep).slice(0, 8);
        const order = ids.map(x => this.cats.get(x)!), n = order.length, gap = 30, w = Math.max(64, n * gap + 24), h = 50, luck = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
        this.assemble([...order].sort((a, b) => a.x - b.x), gap, w / 2 + 8, 62, (x, y) => {
            const here = () => order.every(c => c.playing && c.el.isConnected), off = { x: -900, y: 0 }, START = 14, EACH = 26, SNAP = 20, end = START + 3 * EACH;
            const back = curtain(w + 8, 62), shots: Promise<HTMLCanvasElement>[] = [];
            this.play(back, i => i >= end + 8 || !here() ? undefined : { x, y: y - 12 - Math.max(0, 8 - i) * 12 - Math.max(0, i - end) * 12 });
            this.root?.prepend(back);
            this.play(camera(), i => i >= end + 8 || !here() ? undefined : { x, y: y + 42 + Math.max(0, 8 - i) * 5 });
            for (const [d, name] of (["3", "2", "1"] as const).entries()) this.play(digit(name), i => {
                if (i >= end || !here()) return;
                const t = (i - START) % EACH;
                return i < START || Math.floor(t / 6) !== d || t >= 18 ? off : { x, y: y + 24 - (t % 6 < 2 ? 2 : 0) };
            });
            const flash = document.createElement("div");
            flash.className = "vc-cat-flash";
            flash.style.width = `${w + 40}px`; flash.style.height = "90px";
            this.play(flash, i => {
                if (i >= end || !here()) return;
                const t = (i - START) % EACH, shot = Math.floor((i - START) / EACH);
                if (i >= START && t === SNAP && shots.length === shot) {
                    shots.push(develop([...order].sort((a, b) => a.y - b.y).map(c => c.still(x - w / 2, y - h + 20)), w, h));
                    if (shot === 2) this.onPhoto?.(shots, ids);
                }
                flash.style.opacity = `${i < START ? 0 : t === SNAP ? .85 : t === SNAP + 1 ? .4 : 0}`;
                // (it's a div, so it isn't centred like the pictures)
                return { x: x - (w + 40) / 2 + 6, y: y - 12 - 45 + 6 };
            });
            [...order].sort((a, b) => a.x - b.x).forEach((c, place) => {
                const at = (place - (n - 1) / 2) * gap, me = luck + place;
                c.act(x, y, i => {
                    if (i >= end) return i < end + 12 ? { sprite: ["idle", 0], x: at, hop: bounce(i, 6), icon: "laugh" } : undefined;
                    const t = (i - START) % EACH, shot = Math.floor((i - START) / EACH);
                    if (i < START || t < 12) return { sprite: [i % 20 < 2 ? "tired" : "idle", 0], x: at };
                    const still = (p: Partial<Pose>): Pose => ({ sprite: ["idle", 0], x: at, ...p });
                    if (shot === 0) return still(c.hasJob ? { sprite: ["scratchWallS", me % 2] } : me % 2 ? { sprite: ["alert", 0] } : {});   // waving (on four legs: sitting nicely)
                    if (shot === 1) return still(luck % 2 ? { sprite: ["tired", 0], wears: "blush" } : { sprite: ["alert", 0], hop: t >= 16 ? 4 + me % 3 * 3 : 0 });   // cute, or all jumping
                    return still([{ sprite: ["N", 0] }, { sprite: ["sleeping", 0] }, { sprite: ["alert", 0], hop: 7 }, { sprite: ["tired", 0], wears: "blush" }, { sprite: ["scratchSelf", 0] }][me % 5] as Partial<Pose>);   // someone always ruins it
                });
            });
        });
    }
    onPhoto?: (shots: Promise<HTMLCanvasElement>[], ids: string[]) => void;

    hasJob(id: string) { return !!this.cats.get(id)?.hasJob; }

    hatOf(id: string) { return this.cats.get(id)?.hatNow; }

    /** takes what the other one is wearing and runs. To get it back, they have to catch the thief with their own animal */
    steal(thiefId: string, fromId: string, seed: string) {
        const thief = this.cats.get(thiefId), from = this.cats.get(fromId), hat = from?.hatNow;
        if (!thief || !from || thief === from || thief.asleep || !hat || from.knot || this.tooSoon(from.raided)) return;
        from.raided = Date.now();
        if (from.sleeping) return this.sneak(thief, from, [thiefId, fromId]);
        if (thief.stolen) this.giveBack(thief);
        this.parties = this.parties.filter(p => !p.cats.includes(thief) && !p.cats.includes(from));
        thief.since = Date.now();
        const a = { x: thief.x, y: thief.y }, b = { x: from.x, y: from.y }, side = a.x < b.x ? -20 : 20, luck = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
        const there = 4 + Math.ceil(Math.hypot(a.x - b.x - side, a.y - b.y) / 18);
        const away = { x: wide() * (b.x > wide() / 2 ? .1 : .7) + luck % 20 / 100 * wide(), y: high() * (.2 + luck % 60 / 100) };
        const gone = there + 5 + Math.ceil(Math.hypot(away.x - b.x, away.y - b.y) / 20), way = (p: { x: number; y: number; }, q: { x: number; y: number; }) => direction(q.x - p.x, q.y - p.y);
        const on = (p: { x: number; y: number; }, q: { x: number; y: number; }, t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }), next = { x: b.x + side, y: b.y };
        this.met.set([thiefId, fromId].sort().join(" "), Date.now() + 20_000);
        thief.act(0, 0, i => {
            if (i < there) return { sprite: [way(a, next), i], ...on(a, next, i / there) };
            if (i === there + 2 && from.hatNow) {
                thief.stolen = from.hatNow;
                from.robbed = true;
                this.robberies.set(from, { thief, until: Date.now() + 180_000 });
            }
            if (i < there + 5) return { sprite: [side < 0 ? "scratchWallE" : "scratchWallW", i], ...next };
            if (i < gone) return { sprite: [way(next, away), i], ...on(next, away, (i - there - 5) / (gone - there - 5)) };
            return i >= gone + 16 ? undefined : { sprite: ["alert", 0], ...away, hop: bounce(i, 9), icon: "laugh" };
        });
        const stop = on(b, away, Math.max(0, 1 - 110 / Math.max(1, Math.hypot(away.x - b.x, away.y - b.y))));
        from.act(0, 0, i => i < there + 3 ? { sprite: ["idle", 0], ...b } : i < there + 10 ? { sprite: ["alert", 0], ...b, icon: "shock" }
            : i < gone + 8 ? { sprite: [way(b, stop), i], ...on(b, stop, (i - there - 10) / (gone - there - 2)), icon: "angry" }
            : i >= gone + 18 ? undefined : { sprite: ["tired", 0], ...stop, icon: "cry" });
    }

    /** they're asleep: on tiptoe, and nobody runs after it. They only find out when they wake up */
    private sneak(thief: Cat, from: Cat, ids: string[]) {
        if (thief.stolen) this.giveBack(thief);
        this.parties = this.parties.filter(p => !p.cats.includes(thief) && !p.cats.includes(from));
        thief.since = Date.now();
        this.met.set([...ids].sort().join(" "), Date.now() + 20_000);
        const grab = () => {
            if (!from.hatNow) return;
            thief.stolen = from.hatNow;
            from.robbed = true;
            this.robberies.set(from, { thief, until: Infinity, quiet: true });
        };
        if (document.hidden) return grab();   // you're the one who sleeps: nobody sees it, and everything is slow then
        const a = { x: thief.x, y: thief.y }, bed = from.bedAt ?? from, side = a.x < bed.x ? -1 : 1, next = { x: bed.x + side * 22, y: bed.y };
        const far = Math.hypot(a.x - next.x, a.y - next.y), there = 6 + Math.ceil(Math.min(70, far / 9)), gone = there + 44;
        const to = direction(next.x - a.x, next.y - a.y), off = side < 0 ? "W" : "E";
        thief.act(0, 0, i => {
            if (i < there) return { sprite: [to, i >> 1], x: a.x + (next.x - a.x) * i / there, y: a.y + (next.y - a.y) * i / there, hop: i % 4 < 2 ? 2 : 0, icon: "dots" };
            if (i === there + 8) grab();
            if (i < there + 6) return { sprite: ["alert", 0], ...next, icon: "dots" };   // still asleep?
            if (i < there + 14) return { sprite: [side < 0 ? "scratchWallE" : "scratchWallW", i >> 1], ...next };
            if (i < gone) return { sprite: [off, i >> 1], x: next.x + side * (i - there - 14) * 4, y: next.y, hop: i % 4 < 2 ? 2 : 0, icon: "dots" };
            return i >= gone + 24 ? undefined : { sprite: ["alert", 0], x: next.x + side * 120, y: next.y, hop: bounce(i, 6), icon: "laugh" };
        });
    }

    private giveBack(thief: Cat) {
        for (const [from, r] of this.robberies) if (r.thief === thief) { from.robbed = false; this.robberies.delete(from); }
        thief.stolen = undefined;
    }

    /** caught! */
    caught(fromId: string, thiefId: string) {
        const thief = this.cats.get(thiefId), from = this.cats.get(fromId);
        if (!thief || !from || this.robberies.get(from)?.thief !== thief) return;
        this.giveBack(thief);
        from.emote("sparkle");
        thief.emote("cry");
    }

    /** sneaks up to someone who's asleep and draws on their face */
    draw(from: string, to: string, drawing: Doodle) {
        const cat = this.cats.get(from), who = this.cats.get(to);
        if (!who || who === cat) return;
        const done = () => { who.ink(drawing); who.surprised = !who.sleeping; };
        if (!cat || cat.asleep || cat.dodging || this.hidden || document.hidden) return done();
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        cat.since = Date.now();
        const a = { x: cat.x, y: cat.y }, bed = who.bedAt ?? who, side = a.x < bed.x ? -1 : 1, next = { x: Math.min(Math.max(16, bed.x + side * 22), wide() - 16), y: bed.y };
        const there = 6 + Math.ceil(Math.min(70, Math.hypot(a.x - next.x, a.y - next.y) / 9)), walk = direction(next.x - a.x, next.y - a.y), off = side < 0 ? "W" : "E", face = side < 0 ? "E" : "W";
        let i = 0, drawn = false;
        const once = () => { if (!drawn) { drawn = true; if (who.el.isConnected) done(); } };
        cat.act(0, 0, n => {
            i = n;
            if (n < there) return { sprite: [walk, n >> 1], x: a.x + (next.x - a.x) * n / there, y: a.y + (next.y - a.y) * n / there, hop: n % 4 < 2 ? 2 : 0, icon: "dots", mood: "smug" };
            if (n < there + 26) return { sprite: [face, n >> 2], x: next.x + (n >> 1) % 2 * -side, y: next.y, mood: "smug" };   // scribble scribble
            once();
            if (n < there + 40) return { sprite: [off, n], x: next.x + side * (n - there - 26) * 5, y: next.y };
            return n >= there + 62 ? undefined : { sprite: ["tired", 0], x: next.x + side * 70, y: next.y, hop: n % 4 < 2 ? 3 : 0, icon: "laugh" };
        });
        // the pencil. Also if it had to stop halfway: the drawing is there either way
        this.play(pencil(), t => {
            if (drawn || t > there + 30) { once(); return undefined; }
            if (t > 2 && i < t - 4) { once(); return undefined; }
            return i < there ? { x: -99, y: -99 } : { x: bed.x + side * 9 + Math.sin(t * 1.3) * 4, y: bed.y - 4 + Math.cos(t * 1.9) * 3, turn: side < 0 ? 180 : 90 };
        });
    }
    /** what's on someone's face: they just came online, or washed it off */
    ink(id: string, drawing?: Doodle) {
        const cat = this.cats.get(id);
        if (!cat) return;
        const was = cat.inkOn;
        cat.ink(drawing);
        cat.surprised = !cat.sleeping;
        if (!drawing && was) cat.cheer("sparkle", "All clean!");
    }
    inked(id: string) { return !!this.cats.get(id)?.inkOn; }
    /** you woke up, and see it in the mirror */
    foundInk(id: string, drawing: Doodle) {
        const cat = this.cats.get(id);
        cat?.ink(drawing);
        cat?.cheer("shock", "What's on my face?!");
    }
    private wokeUp() {
        for (const cat of this.cats.values()) if (cat.inkOn && !cat.surprised && !cat.sleeping) { cat.surprised = true; cat.cheer("shock", "What's on my face?!"); }
    }

    /** hugs a plushie, so everyone sees it */
    hugPlush(id: string, name: string, el: HTMLCanvasElement) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep || cat.dodging || this.hidden) return;
        cat.cheer("love", name);
        this.play(el, i => i >= 36 || i > 1 && !cat.performing ? undefined : { x: cat.x, y: cat.y + 7 - (i % 4 < 2 ? 2 : 0) });
    }

    /** the claw comes down from the top, takes someone and brings them to whoever played */
    clawed(by: string, id: string) {
        const cat = this.cats.get(id), to = this.cats.get(by);
        if (!cat || cat.asleep || cat.dodging || cat.inside || this.hidden) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const from = { x: Math.min(Math.max(30, cat.x), wide() - 30), y: Math.max(60, cat.y) }, start = { x: cat.x, y: cat.y }, UP = 46, DOWN = 22, GO = 76;
        const end = to && to !== cat ? { x: Math.min(Math.max(30, to.x + (to.x < wide() / 2 ? 34 : -34)), wide() - 30), y: Math.max(60, to.y) } : { x: wide() / 2, y: high() / 2 };
        const soft = (t: number) => { const p = Math.min(1, Math.max(0, t)); return p * p * (3 - 2 * p); };
        const at = (i: number) => {
            const go = soft((i - 46) / (GO - 46)), lift = UP * soft((i - 32) / 14);
            return { x: from.x + (end.x - from.x) * go, y: from.y + (end.y - from.y) * go - lift };
        };
        cat.act(0, 0, i => {
            if (i >= 112) return undefined;
            if (i < 32) { const p = Math.min(1, i / 8); return { sprite: ["alert", 0], x: start.x + (from.x - start.x) * p, y: start.y + (from.y - start.y) * p, icon: i > 10 ? "shock" : undefined }; }
            if (i < GO + 4) return { sprite: ["alert", 0], ...at(i), fall: Math.sin(i / 2) * 10, nameless: true, mood: "sad" };
            const p = Math.min(1, (i - GO - 4) / 7), top = at(GO);
            return { sprite: [p < 1 ? "alert" : "tired", 0], x: end.x, y: top.y + (end.y - top.y) * p * p, icon: p < 1 ? undefined : "dizzy" };
        });
        const arm = [clawArt(true), clawArt(false)], mine = () => cat.el.isConnected && cat.performing;
        arm.forEach((el, shut) => this.play(el, i => {
            if (i > 1 && !mine() || i > GO + 26) return undefined;
            const closed = i >= 28 && i < GO + 4, p = at(Math.min(i, GO)), drop = i < DOWN ? 1 - soft(i / DOWN) : i > GO + 6 ? soft((i - GO - 6) / 20) : 0;
            return closed === !!shut ? { x: p.x, y: p.y - 14 - el.height / 2 - drop * (p.y + 40) } : { x: -99, y: -999 };
        }));
    }

    private police() {
        const here = new Set(this.cats.values());
        for (const [from, r] of this.robberies) {
            const { thief, until } = r;
            if (Date.now() > until || !here.has(thief) || !here.has(from)) { this.giveBack(thief); continue; }
            if (r.quiet) {
                if (from.sleeping) continue;
                r.quiet = false;   // good morning! From now on it's like any other robbery
                r.until = Date.now() + 180_000;
                from.cheer("shock", "Hey! Where's my stuff?!");
                if (from.mine) this.onRobbed?.([...this.cats].find(([, c]) => c === thief)![0]);
                continue;
            }
            // only your own screen decides about your hat, and then everyone hears about it
            if (!from.mine || from.busy || thief.playing && !thief.fallen || Math.hypot(from.x - thief.x, from.y - thief.y) > 56) continue;   // (they stop 48 pixels from the mouse)
            const id = [...this.cats].find(([, c]) => c === thief)?.[0];
            this.caught("me", id!);
            this.onCaught?.(id!);
        }
    }

    /** this one's mouse is a red dot for 10 seconds, and everyone goes after it */
    startLaser(id: string) {
        const owner = this.cats.get(id);
        if (!owner || owner.asleep) return;
        this.laser?.el.remove();
        const el = document.createElement("div");
        el.className = "vc-cat-laser";
        this.root?.append(el);
        owner.since = Date.now();
        this.laser = { owner, steps: 100, el };
        this.parties = [];
        for (const c of this.cats.values()) if (!c.asleep) { c.reset(); c.emote("shock"); }
        this.shine();
    }

    private shine() {
        const { laser } = this;
        if (!laser) return;
        const { owner, el } = laser, x = owner.tx, y = owner.ty;
        if (--laser.steps < 0 || ![...this.cats.values()].includes(owner) || owner.asleep) {
            el.remove();
            this.laser = undefined;
            for (const c of this.cats.values()) if (c.lure) { c.lure = undefined; if (!c.busy) c.emote("confused"); }
            return;
        }
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        // each one has its own spot around it, so they don't all sit on top of each other
        const list = [...this.cats.values()];
        list.forEach((c, i) => { c.lure = { x: x + Math.cos(i / list.length * 6.28) * 22, y: y + Math.sin(i / list.length * 6.28) * 16 }; });
    }

    // no spamming: once someone got tripped (or robbed), nobody can do that to them again for a minute.
    // Every screen checks this itself, a bit less strict because messages don't take equally long to arrive
    private tooSoon(last: number) { return Date.now() - last < MERCY - 5000; }
    /** how many seconds until this one can be tripped or robbed again, 0 = now */
    mercy(id: string, what: "tripped" | "raided") { return Math.max(0, Math.ceil(((this.cats.get(id)?.[what] ?? 0) + MERCY - Date.now()) / 1000)); }

    /** the look code of someone here */
    lookOf(id: string) { return this.cats.get(id)?.look_ ?? "white"; }
    sleepingNow(id: string) { return !!this.cats.get(id)?.sleeping; }
    onSlip?: (by: string) => void;                      // you ran past this friend's animal, and it stuck out a paw
    onSnatched?: (by: string, back: boolean) => void;   // ...and it took something from you. back: it was theirs
    /** by is who slips it. Without one it falls over its own feet. The seed decides if they also get what it's wearing */
    trip(id: string, by?: string, seed = "") {
        const cat = this.cats.get(id), who = by !== undefined && by !== id ? this.cats.get(by) : undefined;
        if (!cat || cat.asleep || cat.dodging || by !== undefined && by !== id && (!who || who.asleep || who.dodging)) return;
        if (cat.knot || who && this.tooSoon(cat.tripped)) return;   // (it's tied to the tree: it can't even fall)
        this.parties = this.parties.filter(p => !p.cats.includes(cat) && !(who && p.cats.includes(who)));
        if (!who) return this.fall(cat, cat.heading);
        cat.tripped = Date.now();
        const luck = ([...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 0x01000193), 7) >>> 8) % 2 === 0;
        this.met.set([id, by!].sort().join(" "), Date.now() + 20_000);
        let { x, y } = who, start = -1, side = 1, got = false;
        who.act(0, 0, i => {
            if (start < 0) {
                // runs after it, also when it's running itself
                const dx = cat.x - x, dy = cat.y - y, far = Math.hypot(dx, dy);
                if (cat.asleep || !cat.el.isConnected || i > 90) return undefined;
                if (far > 30) {
                    const step = Math.min(24, far - 26);
                    x += dx / far * step; y += dy / far * step;
                    return { sprite: [direction(dx, dy), i], x, y };
                }
                start = i;
                side = dx < 0 ? -1 : 1;
                this.later.push(() => this.fall(cat, cat.running || cat.sprinting ? cat.heading : side as 1 | -1));
            }
            const n = i - start, paws = side > 0 ? "scratchWallE" : "scratchWallW";
            if (n < 9) return { sprite: [paws, n >> 1], x, y };
            if (!luck || n > 14 && !got) return n >= 40 ? undefined : { sprite: ["alert", 0], x, y, hop: bounce(n, 6), icon: "laugh" };
            if (n < 14) {   // it's on the floor: quick, before it gets up!
                const dx = cat.x - side * 18 - x, dy = cat.y - y, far = Math.hypot(dx, dy) || 1, step = Math.min(14, far);
                x += dx / far * step; y += dy / far * step;
                return { sprite: [far > 4 ? direction(dx, dy) : paws, n], x, y };
            }
            if (n === 14) {
                got = cat.fallen && this.snatch(who, cat, by!);
                if (got) side = x < 230 ? 1 : x > wide() - 230 ? -1 : -side;
                return { sprite: [paws, 0], x, y, icon: got ? "sparkle" : undefined };
            }
            if (n < 27) { x += side * 15; return { sprite: [side > 0 ? "E" : "W", n], x, y }; }
            return n >= 48 ? undefined : { sprite: ["alert", 0], x, y, hop: bounce(n, 6), icon: "laugh" };
        });
    }
    /** what it stole goes first, and then its own */
    private snatch(who: Cat, cat: Cat, by: string) {
        const loot = [...this.robberies].find(([, r]) => r.thief === cat), own = cat.hatNow;
        if (loot?.[0] === who) this.giveBack(cat);
        else if (loot || own) {
            if (who.stolen) this.giveBack(who);
            const from = loot ? loot[0] : cat, quiet = loot?.[1].quiet;
            who.stolen = loot ? cat.stolen : own;
            if (loot) cat.stolen = undefined;
            from.robbed = true;
            this.robberies.set(from, { thief: who, until: quiet ? Infinity : Date.now() + 180_000, quiet });
        } else return false;
        if (cat.mine) this.onSnatched?.(by, loot?.[0] === who);
        return true;
    }
    private near = new Set<string>();   // whose animals yours is running past right now
    /** you run right past a friend's animal: it may slip you */
    private slips() {
        const my = this.cats.get("me");
        if (!this.onSlip || !my || !this.touching || this.laser || this.mercy("me", "tripped")) return;
        for (const [id, c] of this.cats) {
            if (c === my) continue;
            const far = Math.hypot(c.x - my.x, c.y - my.y);
            if (far > 60) this.near.delete(id);
            if (far > 28) continue;   // they have to touch
            if (!my.sprinting || my.busy || this.near.has(id)) continue;
            this.near.add(id);   // one try each time you come by
            if (c.busy || c.sleeping || this.parties.some(p => p.cats.includes(c) || p.cats.includes(my))) continue;
            if (Math.random() < CHANCE) return this.onSlip(id);
        }
    }
    /** yours came right up to a full tree and couldn't help it */
    onTempted?: () => void;
    private byTree = true;
    private treeCalm = 0;       // it only just fell over: leave it alone until then
    private tempt() {
        const my = this.cats.get("me"), t = this.tree;
        if (!my || !t) { this.byTree = true; return; }
        const dx = Math.abs(my.x - t.x) - TREE.w / 2, dy = Math.max(t.y - TREE.h - my.y, my.y - t.y), far = Math.max(dx, dy);
        if (far > 40) this.byTree = false;
        if (far > 10 || this.byTree) return;
        this.byTree = true;   // one try each time it comes by. (And none if it was busy, like bringing the star)
        if (!this.treeFull || my.busy || my.sleeping || this.hidden || Date.now() < this.treeCalm || this.parties.some(p => p.cats.includes(my))) return;
        if (Math.random() < CHANCE) this.onTempted?.();
    }
    private fall(cat: Cat, dir: 1 | -1) {
        const x = Math.min(Math.max(50, cat.x), wide() - 50), flat = cat.isPerson ? 90 : 180, way = dir > 0 ? "E" : "W";   // people lie on their side, animals on their back
        cat.act(x, cat.y, i => {
            if (i < 3) return { sprite: [way, i], x: dir * i * 5, fall: dir * i * 10, icon: "shock" };
            if (i < 7) return { sprite: [way, 0], x: dir * (15 + (i - 3) * 5), fall: dir * (20 + (flat - 20) * (i - 2) / 4), hop: [6, 8, 5, 0][i - 3], icon: "shock" };
            if (i === 7) this.fluff(cat.x, cat.y + 8, 5);
            if (i < 27) return { sprite: [way, i % 12 < 6 ? i >> 1 : 0], x: dir * 32, fall: dir * flat, icon: "dizzy" };
            if (i < 31) return { sprite: [way, 0], x: dir * 32, fall: dir * flat * (30 - i) / 4 };
            return i >= 46 ? undefined : { sprite: ["tired", 0], x: dir * 32 + (i < 38 ? i % 2 * 2 - 1 : 0), icon: "cry" };
        });
    }

    /** you spun your mouse around too much. It ends in the litter box */
    dizzy(id: string) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const x = Math.min(Math.max(50, cat.x), wide() - 50), y = Math.min(Math.max(40, cat.y), high() - 30), side = x > wide() - 90 ? -1 : 1;
        const there = { x: x + side * 27, y: y + 12 }, off = { x: -60, y: 0 }, here = () => cat.playing && cat.el.isConnected;
        cat.act(x, y, i => {
            if (i < 32) return { sprite: [AROUND[(i < 20 ? i : i >> 1) % 8], i], x: 0, icon: i < 8 ? undefined : "dizzy" };
            if (i < 50) return { sprite: ["tired", 0], x: Math.round(Math.sin(i / 2) * 5), y: Math.round(Math.cos(i / 3) * 2), icon: "dizzy" };
            if (i < 60) return { sprite: ["alert", 0], x: i % 2, icon: "sick" };
            if (i < 80) return { sprite: [side > 0 ? "E" : "W", 1], x: side * (3 + i % 2 * 2), y: 1, icon: "sick" };
            return i >= 108 ? undefined : { sprite: ["tired", 0], x: 0, icon: i < 94 ? "sleepy" : "sparkle" };
        });
        this.play(litterBox(), i => i >= 135 || i < 70 && !here() ? undefined : i < 46 ? off : there);
        this.play(yuck(), i => i >= 135 || i < 70 && !here() ? undefined : i < 68 ? off : { x: there.x, y: there.y - 5 });
        for (let n = 0; n < 5; n++) this.play(drop(), i => i >= 66 + n * 3 || !here() ? undefined : i < 61 + n * 3 ? off : { x: x + side * (19 + (i - 61 - n * 3) * 2), y: y + (i - 61 - n * 3) * 3 });
    }

    /** a cloud comes by and it rains, until `stop`. shelter: where drops hit an umbrella */
    private rain(x: number, y: number, width: number, start: number, stop: number, shelter: (i: number) => { top: number; half: number; } | undefined, here: () => boolean) {
        const top = y - 58, off = { x: -300, y: 0 }, from = x < wide() / 2 ? -1 : 1, gone = stop + 28;
        const sky = (i: number) => ({ x: x + (i < start ? from * (start - i) * 9 : i > stop + 8 ? -from * (i - stop - 8) * 8 : 0), y: top + Math.round(Math.sin(i / 6) * 2) });
        const falls = (n: number) => {
            const dx = (n * 37 % 101 / 100 - .5) * (width - 12), phase = n * 53 % 97;
            return (i: number) => {
                const t = (i + phase) % 8, began = i - t;
                if (began < start || i >= stop + 4 || began >= stop) return;
                const roof = shelter(i), dry = roof && Math.abs(dx) < roof.half - 1;
                const ground = dry ? roof.top + 13 - 13 * Math.sqrt(1 - (dx / roof.half) ** 2) : y + 12 + n % 3 * 2, at = top + 12 + t * 11;
                return { x: x + dx, y: Math.min(at, ground), hit: at >= ground, late: at >= ground + 11 };
            };
        };
        for (let n = 0; n < Math.round(width / 2.4); n++) {
            const fall = falls(n);
            this.play(raindrop(), i => { if (i >= gone || !here()) return; const d = fall(i); return !d || d.hit ? off : d; });
            this.play(splash(), i => { if (i >= gone || !here()) return; const d = fall(i); return !d || !d.hit || d.late ? off : d; });
        }
        this.play(rainCloud(width, false), i => i >= gone || !here() ? undefined : i < stop + 4 ? sky(i) : off);
        this.play(rainCloud(width, true), i => i >= gone || !here() ? undefined : i < stop + 4 ? off : sky(i));
    }

    /** its very own rain cloud */
    private grumpyCloud(cat: Cat) {
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const x = Math.min(Math.max(40, cat.x), wide() - 40), y = Math.min(Math.max(90, cat.y), high() - 30);
        cat.act(x, y, i => {
            if (i < 14) return { sprite: ["idle", 0], x: 0, icon: i > 8 ? "confused" : undefined };
            if (i < 20) return { sprite: ["alert", 0], x: 0, icon: "shock" };
            if (i < 60) return { sprite: i % 20 < 15 ? ["tired", 0] : ["idle", 0], x: i % 2, icon: "cry" };
            if (i < 82) return { sprite: ["alert", 0], x: 0, hop: bounce(i, 22, 11), icon: "angry" };   // shoo!
            if (i < 96) return { sprite: [AROUND[i % 8], i], x: i % 2 * 4 - 2 };                         // shakes itself dry
            return i >= 116 ? undefined : { sprite: ["tired", 0], x: 0, hop: bounce(i, 4), icon: "sparkle" };
        });
        this.rain(x, y, 46, 12, 80, () => undefined, () => cat.playing && cat.el.isConnected);
        for (let n = 0; n < 8; n++) this.play(raindrop(), i => {
            const t = i - 83 - n;
            return t >= 6 || !cat.playing || !cat.el.isConnected ? undefined : t < 0 ? { x: -80, y: 0 } : { x: x + (n % 2 ? 1 : -1) * (10 + t * 5), y: y - 4 - Math.sin(t / 5 * Math.PI) * 9 + t, turn: n % 2 ? 60 : -60 };
        });
    }

    /** a shrink or growth ray, at friends or at itself */
    shootRay(id: string, at: string[], grow: boolean) {
        const cat = this.cats.get(id), hit = [...new Set(at)].map(x => this.cats.get(x)).filter((c): c is Cat => !!c && c !== cat);
        if (!cat || cat.asleep) return;
        cat.since = Date.now();
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const x = Math.min(Math.max(40, cat.x), wide() - 40), y = Math.min(Math.max(50, cat.y), high() - 30), me = !hit.length;
        const way = me ? (x > wide() / 2 ? -1 : 1) : hit[0].x < x ? -1 : 1, here = () => cat.playing && cat.el.isConnected, off = { x: -80, y: 0 };
        const muzzle = { x: x + way * 24 * cat.size, y: y - 1 };
        cat.act(x, y, i => {
            if (i < 10) return { sprite: ["idle", 0], x: 0, icon: i > 2 ? "sparkle" : undefined };
            if (i < 34) return { sprite: [way > 0 ? "scratchWallE" : "scratchWallW", 0], x: i > 15 && i < 30 ? -way * (i % 3) : 0 };
            return i >= 50 ? undefined : { sprite: [me ? "alert" : i % 8 < 4 ? "tired" : "idle", 0], x: 0, hop: bounce(i, 5), icon: me ? "shock" : undefined };
        });
        const gun = rayGun(grow, way < 0);
        this.play(gun, i => i >= 36 || !here() ? undefined : i < 8 ? off : { x: x + way * 18 * cat.size + (i > 15 && i < 30 ? -way * (i % 3) : 0), y });
        for (const target of me ? [cat] : hit) {
            for (let n = 0; n < 5; n++) this.play(zap(grow, 4 + n), i => {
                const p = (i - 15 - n * 2) / 9;
                if (p >= 1 || !here() || !target.el.isConnected) return;
                if (p < 0) return off;
                // at itself: it comes back around
                if (me) return { x: muzzle.x + (x - muzzle.x) * p + way * Math.sin(p * Math.PI) * 34, y: muzzle.y - Math.sin(p * Math.PI) * 34 };
                return { x: muzzle.x + (target.x - muzzle.x) * p, y: muzzle.y + (target.y - muzzle.y) * p };
            });
            let done = false;
            this.play(zap(grow, 1), i => {
                if (i < 25 && here()) return off;
                if (i >= 25 && !done && target.el.isConnected) { done = true; target.zapped(grow); if (target !== cat && target.free) target.emote("shock"); }
                return undefined;
            });
        }
    }

    /** golden hair and flames */
    powerUp(id: string) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        cat.act(cat.x, Math.max(50, cat.y), i => {
            if (i < 16) return { sprite: ["tired", 0], x: i % 2, icon: "dots" };
            if (i < 36) return { sprite: [i % 6 < 3 ? "alert" : "tired", 0], x: i % 2 * 4 - 2, icon: "angry", aura: i % 4 < 2 || i > 28 };
            return i >= 92 ? undefined : { sprite: ["alert", 0], x: 0, hop: Math.min(14, i - 36) + Math.sin(i / 4) * 3 - Math.max(0, i - 82) * 1.5, aura: true, wears: "hair" };
        });
    }

    /** poof, six more of it */
    /** some = how many. They stand in rings around it: 6, then 12, then 18... */
    clones(id: string, some = 6) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const rings: number[] = [];
        for (let left = Math.max(1, Math.min(some, MAX_CLONES)); left > 0; left -= 6 * rings.length) rings.push(Math.min(left, 6 * (rings.length + 1)));
        const places = rings.flatMap((n, ring) => Array.from({ length: n }, (_, k) => ({ a: (k + (ring % 2) / 2) / n * Math.PI * 2, far: 1 + ring * .62, way: ring % 2 ? -1 : 1 }))), edge = 1 + (rings.length - 1) * .62;
        const mid = (at: number, room: number, all: number) => room * 2 > all ? all / 2 : Math.min(Math.max(room, at), all - room);
        const x = mid(cat.x, 29 + 66 * edge, wide()), y = mid(cat.y, 28 + 42 * edge, high()), off = { x: -60, y: 0 }, here = () => cat.playing && cat.el.isConnected;
        const spot = (n: number, i: number) => {
            const { far, way } = places[n], a = places[n].a + (i < 46 ? 0 : (i - 46) * .16 * way / far), jump = i < 46 ? Math.abs(Math.sin(i / 3 + n)) * 8 : 0;
            return { x: x + Math.cos(a) * 66 * far, y: y + Math.sin(a) * 42 * far - jump };
        };
        cat.act(x, y, i => i >= 100 ? undefined : i < 14 ? { sprite: ["scratchWallE", 0], x: 0, icon: i < 4 ? undefined : "angry" }
            : i < 46 ? { sprite: ["alert", 0], x: 0, hop: bounce(i, 7) } : i < 86 ? { sprite: [AROUND[i % 8], i], x: 0 } : { sprite: ["alert", 0], x: 0, hop: bounce(i, 4), icon: "sparkle" });
        for (let n = 0; n < places.length; n++) {
            const ghost = Object.assign(document.createElement("div"), { className: "vc-cat-body vc-cat-ghost", width: 32, height: 32 });
            this.play(ghost, i => {
                if (i >= 86 || !here()) return;
                cat.copyTo(ghost);
                return i < 14 ? off : spot(n, i);
            });
            this.play(splat(), i => i >= 91 || !here() ? undefined : i >= 12 && i < 17 ? spot(n, 14) : i >= 85 ? spot(n, 85) : off);
        }
    }

    /** one flies around it, and lands on its nose */
    chaseButterfly(id: string) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const x = Math.min(Math.max(70, cat.x), wide() - 70), y = Math.min(Math.max(70, cat.y), high() - 30);
        const at = (i: number) => {
            const nose = { x: 0, y: -2 }, fly = { x: Math.sin(i / 7) * 48, y: -30 + Math.sin(i / 3) * 10 };
            if (i < 12) return { x: -120 + (fly.x + 120) * i / 12, y: -80 + (fly.y + 80) * i / 12 };
            if (i < 66) return fly;
            if (i < 74) { const p = (i - 66) / 8; return { x: fly.x * (1 - p) + nose.x * p, y: fly.y * (1 - p) + nose.y * p }; }
            return i < 104 ? nose : { x: (i - 104) * 7, y: -2 - (i - 104) * 6 + Math.sin(i) * 4 };
        };
        cat.act(x, y, i => {
            const b = at(i);
            if (i < 14) return { sprite: ["idle", 0], x: 0 };
            if (i < 66) return { sprite: i % 13 < 6 ? ["alert", 0] : [b.x > 0 ? "scratchWallE" : "scratchWallW", i >> 1], x: Math.round(b.x / 4), hop: i % 13 < 6 ? Math.sin(i % 13 / 6 * Math.PI) * 14 : 0 };
            if (i < 104) return { sprite: i < 80 ? ["alert", 0] : ["idle", 0], x: 0, icon: i < 76 ? undefined : i < 86 ? "shock" : "love", hearts: i === 90 ? 3 : 0 };
            return i >= 124 ? undefined : { sprite: ["alert", 0], x: 0, hop: bounce(i, 4), icon: "sparkle" };
        });
        for (const open of [true, false]) this.play(butterfly(open), i => {
            if (i >= 124 || !cat.playing || !cat.el.isConnected) return;
            const b = at(i), flap = i >= 74 && i < 104 ? i % 10 < 8 : i % 3 < 2;
            return flap === open ? { x: x + b.x, y: y + b.y } : { x: -60, y: 0 };
        });
    }

    // circles with the mouse: adds up which way it turns. Going back and forth (petting) cancels out
    private spinning(x: number, y: number) {
        const s = this.spin, now = Date.now(), dx = x - s.x, dy = y - s.y;
        if (now - s.at > 350) { s.turned = 0; s.angle = undefined; }
        if (Math.hypot(dx, dy) < 5) return;
        const angle = Math.atan2(dy, dx);
        if (s.angle !== undefined) {
            const turn = Math.atan2(Math.sin(angle - s.angle), Math.cos(angle - s.angle));
            // slowly forgets, so it has to be quick
            s.turned = Math.abs(turn) > 2 ? 0 : s.turned * Math.pow(.8, (now - s.at) / 1000) + turn;
        }
        Object.assign(s, { x, y, at: now, angle });
        const me = this.cats.get("me");
        if (Math.abs(s.turned) < Math.PI * 2 * 3 || now < s.again || !me || me.asleep || me.playing || this.laser) return;
        s.turned = 0;
        s.again = now + 20_000;
        this.dizzy("me");
        this.onDizzy?.();
    }

    /** too many snacks... */
    private toilet(cat: Cat) {
        if (cat.busy || !cat.el.isConnected) return;
        const x = Math.min(Math.max(40, cat.x), wide() - 40), y = Math.min(Math.max(40, cat.y), high() - 30), box = litterBox();
        this.play(box, i => i >= 110 ? undefined : { x, y: y + 12 });
        this.play(poop(), i => i >= 110 ? undefined : { x: i < 44 ? -50 : x + (i % 8 < 4 ? 0 : 1), y: y + 6 });
        cat.act(x, y, i => {
            if (i < 12) return { sprite: ["alert", 0], x: 0, y: -2, icon: "shock" };
            if (i < 44) return { sprite: ["tired", 0], x: i % 2 * 2 - 1, y: -2, icon: i < 36 ? "dots" : "sparkle" };
            if (i === 44) { cat.emptied(); this.later.push(() => cat.emote("zoomies")); }
            return undefined;
        });
    }

    /** a snack for each of them, whatever their animal likes */
    /** something from the fridge goes from one to the other */
    hand(from: string, to: string, el: HTMLCanvasElement, note = "Yay!") {
        const a = this.cats.get(from), b = this.cats.get(to);
        if (!a || !b || a === b || this.hidden) return;
        this.play(el, i => {
            const t = i / 16;
            return t > 1 ? undefined : { x: a.x + (b.x - a.x) * t, y: a.y - 22 + (b.y - a.y) * t - Math.sin(t * Math.PI) * 50 };
        });
        setTimeout(() => this.cats.get(to) === b && b.cheer("love", note), 1600);
    }
    /** make: something you baked, instead of a snack. fancy: it's a beautiful one */
    feed(ids: string[], note?: string, make?: () => HTMLCanvasElement, fancy = false) {
        for (const id of new Set(ids)) {
            const cat = this.cats.get(id);
            if (!cat || cat.asleep) continue;
            const { x, y } = cat, el = make?.() ?? picture(SNACKS[cat.animal] ?? SNACKS.cat), { width: w, height: h } = el, side = x > wide() - w - 37 ? -1 : 1;
            this.parties = this.parties.filter(p => !p.cats.includes(cat));
            cat.act(x, y, i => {
                if (i === 34) cat.eat();
                if (i === 52 && cat.snackCount >= 5) this.later.push(() => this.toilet(cat));
                if (i < 10) return { sprite: ["alert", 0], x: 0, icon: "shock" };
                if (i < 34) return { sprite: [i % 4 < 2 ? "tired" : "idle", 0], x: side * 3, hop: i % 4 < 2 ? 0 : 2 };
                return i >= 52 ? undefined : { sprite: ["tired", 0], x: 0, hop: bounce(i, 5), icon: fancy ? "sparkle" : "love", hearts: i === 35 ? fancy ? 8 : 4 : 0 };
            });
            this.play(el, i => {
                if (i >= 34 || !cat.playing || !cat.el.isConnected) return;
                // three bites, from the side where the animal is
                if (i === 16 || i === 22 || i === 28) {
                    const bite = (i - 10) / 6 * w * 4 / 13;
                    el.getContext("2d")?.clearRect(side > 0 ? 0 : w - bite, 0, bite, h);
                }
                return { x: x + side * (w / 2 + 14.5), y: y + 12.5 - h / 2 - Math.max(0, 8 - i) * 9 };
            });
            if (note) cat.note(note);
        }
    }

    /** someone wrote "lol": the others laugh along, but not all the time */
    laughAlong(writer: string) {
        if (Date.now() - this.laughed < 20_000) return;
        this.laughed = Date.now();
        for (const [id, cat] of this.cats) if (id !== writer) setTimeout(() => { if (cat.free) cat.emote("laugh"); }, 400 + Math.random() * 700);
    }

    /** pinged. Doesn't interrupt anything */
    poke(id: string, note?: string) {
        const cat = this.cats.get(id);
        if (cat?.free || cat?.napping && !cat.asleep) cat.emote("jump");
        if (note) cat?.note(note);
    }

    voice(id: string, inCall: boolean) {
        const cat = this.cats.get(id);
        if (!cat) return;
        cat.inCall = inCall;
        if (!inCall) cat.talking = false;
    }
    talk(id: string, on: boolean) { const cat = this.cats.get(id); if (cat) cat.talking = on && cat.inCall; }
    rage(id: string, ms: number) { this.cats.get(id)?.rage(ms); }
    get here() { return [...this.cats.keys()]; }

    private pointer = { x: -999, y: -999 };
    /** your mouse is on a pond: you see what's behind it. Clicks go through it anyway, except when you're fishing there yourself (then you click the water) */
    private seeThrough() {
        const { x, y } = this.pointer;
        for (const p of this.ponds) {
            const ghost = Math.abs(x - p.x) < POND.w / 2 + 6 && Math.abs(y - p.y) < POND.h / 2 + 6 && (!p.fishers.has("me") || !!p.home);
            p.el.classList.toggle("vc-pond-ghost", ghost);
            for (const f of p.fishers.values()) f.gear.classList.toggle("vc-pond-ghost", ghost);
        }
    }
    private onMouse = (e: MouseEvent) => {
        const mine = this.cats.get("me"), aside = mine && !mine.dodging && this.laser?.owner !== mine ? this.aside?.(e.clientX, e.clientY) : undefined;
        const mx = (aside?.x ?? e.clientX) / scale, my = (aside?.y ?? e.clientY) / scale;
        this.pointer = { x: e.clientX / scale, y: e.clientY / scale };
        this.seeThrough();
        this.mouse = { x: Math.min(1, Math.max(0, mx / wide())), y: Math.min(1, Math.max(0, my / high())) };
        if (mine) { mine.tx = mx; mine.ty = my; mine.since = Date.now(); if (this.laser?.owner === mine) this.laser.el.style.transform = `translate(${mx}px, ${my}px)`; }
        if (this.hidden || mine?.dodging || aside) return;
        this.petting(mx, my);
        this.spinning(e.clientX, e.clientY);
    };

    private pets = { id: "", n: 0, at: 0 };
    onMelt?: (id: string) => void;   // you petted this one 50 times in a row
    aside?: (x: number, y: number) => { x: number; y: number; } | undefined;   // your mouse is somewhere it would cover your own one: it waits here instead
    onMenu?: () => void;   // you Ctrl-clicked (or Cmd-clicked) your own one
    private menuAt = 0;
    // the animals let clicks through, so this looks where the mouse is. What comes with that click (on a Mac Ctrl-click is a right click) is for nobody else
    private onClick = (e: MouseEvent) => {
        if (e.type === "mousedown") {
            const mine = this.cats.get("me");
            this.menuAt = 0;
            if (!(e.ctrlKey || e.metaKey) || e.button !== 0 || !mine || this.hidden || mine.dodging || !this.onMenu) return;
            if ((e.target as Element | null)?.closest?.(".vc-px")) return;
            if (Math.hypot(mine.x - e.clientX / scale, mine.y - e.clientY / scale) > 24 * Math.max(1, mine.size)) return;
            this.menuAt = Date.now();
            this.onMenu();
        } else if (Date.now() - this.menuAt > 1000) return;
        e.preventDefault();
        e.stopPropagation();
    };

    // petting = rubbing the mouse on a cat (no clicking, so cats never block what's under them)
    private petting(x: number, y: number) {
        const r = this.rub, now = Date.now();
        const moved = Math.hypot(x - r.x, y - r.y);
        r.x = x; r.y = y;
        const under = [...this.cats].filter(([, c]) => Math.hypot(c.x - x, c.y - y) < 24 * Math.max(1, c.size)).sort(([a], [b]) => +(a === "me") - +(b === "me"))[0];
        if (!under) { r.id = ""; return; }
        const [id, cat] = under;
        if (id !== r.id || now - r.at > 600) { r.id = id; r.far = 0; } else r.far += Math.min(moved, 40);
        r.at = now;
        if (r.far < 110) return;   // about three strokes, so just passing over doesn't count
        r.far = -80;               // keep rubbing for more
        if (cat.flat) return;   // it's a puddle
        cat.pet();
        if (id !== "me") this.onPet?.(id);
        // that's too much love
        const p = this.pets;
        p.n = p.id === id && now - p.at < 10_000 ? p.n + 1 : 1;
        p.id = id; p.at = now;
        if (p.n >= 50) { p.n = 0; this.onMelt?.(id); }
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
        cat.toss = (...shot) => this.toss(...shot);
        cat.buddy = () => this.joinIn(id);
        cat.fluff = (...where) => this.fluff(...where);
        cat.tapped = () => { };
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
            const tx = f.x * wide(), ty = f.y * high();
            const cat = this.cats.get(f.id) ?? this.add(f.id, f.x < 0.5 ? 16 : wide() - 16, Math.min(Math.max(16, ty), high() - 16));
            if (Math.hypot(cat.tx - tx, cat.ty - ty) > 1) cat.since = Date.now();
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
        first.since = Date.now();
        const ids = [id, ...new Set(friends)].filter((x, i) => (i === 0 || x !== id) && this.cats.has(x) && !this.cats.get(x)!.asleep).slice(0, name in EMOTES || ANY_NUMBER.includes(name) ? 8 : name === "pyramid" ? 3 : 2);
        const all = ids.map(x => this.cats.get(x)!);
        if (all.length < 2 && name === "rain") return this.grumpyCloud(first);
        if (all.length < 2) return first.emote(name in ALONE ? ALONE[name as DuoName] : name as EmoteName);

        if (name === "pyramid" && all.length < 3) name = "jump";   // not enough for that here

        this.parties = this.parties.filter(p => !p.cats.some(c => all.includes(c)));
        for (const c of all) c.reset();
        // no bumping into each other right after (they need time to get there and do it)
        for (const a of ids) for (const b of ids) if (a < b) this.met.set([a, b].sort().join(" "), Date.now() + 15_000);
        if (name === "chase") return chase("shock", "shock", 5, (a, b) => { a.emote("jump"); b.emote("laugh"); })(all[0], all[1]);

        const duo: Scene | undefined = name in DUOS ? DUOS[name as keyof typeof DUOS] : undefined, gap = name === "picnic" ? 34 : duo ? 30 : 40;
        all.sort((a, b) => a.x - b.x);
        const order = ids.map(x => this.cats.get(x)!);
        if (name === "pyramid") all.splice(0, 3, ...[all.filter(c => c !== first)[0], first, all.filter(c => c !== first)[1]]);
        const roomX = name === "dragon" ? DRAGON.WIDE + 30 : name === "conga" ? 130 : name === "snowball" || name === "potato" ? 105 : name === "beam" ? 135 : name === "mech" ? 120 : name === "rain" ? 14 * all.length + 80 : name === "picnic" ? 17 * all.length + 50 : 0, roomY = name === "dragon" ? DRAGON.TALL + 55 : name === "conga" ? 85 : name === "rain" ? 90 : 60, tall = name === "stack" ? 21 * all.length + 10 : name === "mech" ? 80 : 0;
        const middle = (v: number[], room: number, size: number) => Math.min(Math.max(room, v.reduce((x, y) => x + y, 0) / v.length), size - room);
        const x = middle(all.map(c => c.x), Math.max(roomX, 16 + gap * (all.length - 1) / 2), wide()), y = Math.max(Math.min(tall, high() - 30), middle(all.map(c => c.y), roomY, high()));
        const spots = all.map((c, i) => ({ c, x: x + (i - (all.length - 1) / 2) * gap, y }));
        for (const s of spots) s.c.runTo(s.x, s.y, 150);
        this.parties.push({
            cats: all, steps: 150, go: () => {
                for (const s of spots) s.c.place(s.x, s.y);
                if (!duo) return spots.forEach(s => s.c.emote(name as EmoteName));
                // from the message's ID, so everyone sees the same winner
                const luck = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
                const track = Math.min(260, Math.min(x, wide() - x) - 20), dir = x < wide() / 2 ? 1 : -1;
                spots.forEach((s, i) => {
                    const place = i - (spots.length - 1) / 2, mine = s.c === first;
                    const role: Role = { side: place < 0 ? -1 : 1, place, first: mine, count: spots.length, index: order.indexOf(s.c), win: mine === (luck % 2 === 0), luck: Math.floor(luck / 2), dir, track: Math.max(60, track) };
                    s.c.act(x, y, i => duo(i, role));
                });
                if (name === "dragon") this.dragon(order, x, y);
                if (name === "mech") this.mech(order, x, y, { dir, luck: Math.floor(luck / 2), room: Math.min(1, Math.max(60, track) / 100) });
                if (name === "beam") {
                    const hit = order[1], way = Math.sign(hit.x - first.x) || 1, fx = x - way * 78, off = { x: -300, y: 0 };
                    for (const [n, size] of [3, 5, 7, 9].entries()) this.play(orb(size), i => i >= 46 || !first.playing ? undefined
                        : i < 16 + n * 7 || i >= 23 + n * 7 && n < 3 ? off : { x: fx + way * 24 + (i % 2), y: y - 2 });
                    const long = 130;
                    this.play(beam(long), i => i >= 64 || !first.playing ? undefined : i < 46 ? off : { x: fx + way * (28 + long / 2), y: y - 2 + (i % 2) });
                    this.play(orb(13), i => i >= 64 || !first.playing ? undefined : i < 46 ? off : { x: fx + way * 30, y: y - 2 });
                }
                if (name === "rain") {
                    const n = order.length, w = 20 * n + 26, side = spots.find(s => s.c === first)!, place = spots.indexOf(side) - (n - 1) / 2;
                    const here = () => order.every(c => c.playing && c.el.isConnected), off = { x: -300, y: 0 };
                    this.rain(x, y, w + 14, 12, 118, i => i < 48 ? undefined : { top: y - 32, half: w / 2 }, here);
                    const stick = umbrella(w, place * 19 + (place < 0 ? 9 : -9));
                    // carried over, then held above everyone, then it's thrown away
                    this.play(stick, i => i >= 134 || !here() ? undefined : i < 34 ? off
                        : i < 52 ? { x: first.x + (x - (x + place * 19)) * Math.max(0, (i - 38) / 14), y: first.y - 12 - (i < 38 ? (38 - i) * -2 : 0) }
                        : i < 122 ? { x, y: y - 12 + (i % 10 < 5 ? 0 : 1) } : { x: x + dir * (i - 122) * 14, y: y - 12 - (i - 122) * 9, turn: dir * (i - 122) * 24 });
                    const arch = rainbow();
                    this.play(arch, i => {
                        if (i >= 160 || !here()) return;
                        arch.style.opacity = `${Math.min(.9, Math.max(0, (i - 120) / 10), (160 - i) / 8)}`;
                        return i < 120 ? off : { x, y: y - 30 };
                    });
                    if (order.length > 1) this.root?.prepend(arch);   // behind them
                }
                if (name === "picnic") {
                    const n = order.length, w = 34 * n + 34, off = { x: -300, y: 0 }, here = () => order.every(c => c.playing && c.el.isConnected), thief = order[Math.floor(luck / 2) % n];
                    const rug = cloth(w);
                    this.play(basket(), i => i >= 172 || !here() ? undefined : i < 14 ? off : { x: x - w / 2 + 14, y: y + 12 - Math.max(0, 20 - i) * 6 });
                    this.play(rug, i => i >= 172 || !here() ? undefined : i < 4 ? off : { x, y: y + 18 - Math.max(0, 12 - i) * 5 });
                    this.root?.prepend(rug);   // they sit on it
                    for (let s = 0; s <= n; s++) {
                        const last = s === n, eater = last ? thief : order[s], lies = { x: last ? x : x + (spots.find(q => q.c === eater)!.x - x) * .8, y: y + (last ? 17 : 22) };
                        const start = last ? 94 : 34 + s * 2, eat = last ? 110 : start + 8;
                        for (let bite = 0; bite < 3; bite++) this.play(sandwich(bite), i => {
                            if (!here() || i >= eat + 7 * (bite + 1)) return;
                            if (i < 20 + s * 2 || bite && i < eat + 7 * bite) return off;
                            const t = Math.min(1, Math.max(0, (i - start) / (last ? 2 : 6)));
                            return { x: lies.x + (eater.x - lies.x) * t, y: lies.y + (eater.y + 7 - lies.y) * t };
                        });
                    }
                }
                if (name === "letter") {
                    const gets = order[1];
                    this.play(envelope(), i => {
                        if (i >= 56 || !first.playing || !gets.playing) return;
                        const t = Math.min(1, Math.max(0, (i - 16) / 8)), hold = first.x + Math.sign(gets.x - first.x) * 11;
                        return { x: hold + (gets.x - hold) * t, y: first.y + 2 - t * 4 - (i > 40 ? (i - 40) * 1.2 : 0), turn: i > 24 && i < 40 ? (i % 4 < 2 ? 6 : -6) : 0 };
                    });
                }
                if (name === "flower") {
                    const gets = order[1];
                    this.play(flower(), i => i >= 26 || !first.playing ? undefined : { x: first.x + Math.sign(gets.x - first.x) * 13, y: first.y - 4 });
                }
                if (name === "potato") {
                    const { at, boom, loser } = potato(Math.floor(luck / 2), order.length), spot = (n: number) => { const c = order[n % order.length]; return { x: c.x + 2, y: c.y - 22 }; };
                    this.play(bomb(), i => {
                        if (i < 12) return { ...spot(0) };
                        if (i >= boom || !order.every(c => c.playing)) return;
                        const n = at.filter(t => t <= i).length - 1, p = Math.min(1, (i - at[n]) / 4), a = spot(Math.max(0, n - 1)), b = spot(n);
                        return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - Math.sin(p * Math.PI) * 26, turn: p < 1 ? i * 60 : 0 };
                    });
                    this.play(explosion(), i => i >= boom + 5 || !order[loser].playing ? undefined : i < boom ? { x: -80, y: -80 } : { x: x + circle(loser, order.length)[0], y: y + circle(loser, order.length)[1], turn: (i - boom) * 20 });
                }
            }
        });
    }

    /** the boxes. (The animals in it are in DUOS) */
    private mech(order: Cat[], x: number, y: number, way: Parameters<typeof mechAt>[1]) {
        const M = MECH, ground = y + 13, off = { x: -900, y: 0 }, here = () => order.every(c => c.playing && c.el.isConnected), oops = mechOops(way.luck);
        const end = mechAt(M.CRASH, way).x;
        /** dx, dy: where its middle is, from between the feet. from: when it drops down. fly: how far it's thrown when the robot breaks */
        const piece = (el: HTMLCanvasElement, from: number, fly: number, at: (i: number, r: ReturnType<typeof mechAt>) => { dx: number; dy: number; turn?: number; }, lies = el.height / 2 - 1) => this.play(el, i => {
            if (i >= M.END || !here()) return;
            if (i < from) return off;
            const r = mechAt(Math.min(i, M.CRASH), way), { dx, dy, turn = 0 } = at(Math.min(i, M.CRASH), r), s = mechSpot(dx, dy, r.lean);
            const a = { x: x + r.x + s.x, y: ground + s.y - Math.max(0, from + 5 - i) * 24, turn: r.lean + turn };
            if (i < M.CRASH) return a;
            const p = Math.min(1, (i - M.CRASH) / 8);
            el.style.opacity = `${Math.min(1, (M.END - i) / 8)}`;
            return { x: a.x + (x + end + way.dir * fly - a.x) * p, y: a.y + (ground - lies - a.y) * p - Math.sin(p * Math.PI) * 26, turn: a.turn + p * (fly * 4 - a.turn % 90) };
        });
        const inside = mechInside();
        piece(inside, M.BODY, 12, () => ({ dx: 0, dy: -9 - BODY.h / 2 }));
        this.root?.prepend(inside);   // behind them
        for (const side of [0, 1]) piece(mechLeg(), M.LEGS + side * 2, side ? 62 : -44, (_, r) => ({ dx: side ? 10 : -9, dy: -5 - r.legs[side] }));
        piece(mechBody(), M.BODY, 12, () => ({ dx: 0, dy: -9 - BODY.h / 2 }));
        for (const side of [0, 1]) {
            const arm = mechArm(), falls = M.OOPS + 6;
            let dropped: { x: number; y: number; } | undefined;
            piece(arm, M.ARMS - 4 + side * 2, side ? 84 : -62, (_, r) => ({ dx: (side ? 1 : -1) * (r.flip ? 12 : BODY.w / 2 + 2), dy: -36, turn: (side ? -1 : 1) * r.arms[side] }), 5);
            if (oops !== 2 || side) continue;
            // this one falls off, and stays there
            const toy = this.toys.at(-1)!, before = toy.at;
            toy.at = i => {
                const p = before(i);
                if (!p || i < falls) return p;
                dropped ??= { x: p.x, y: p.y };
                const t = Math.min(1, (i - falls) / 6);
                return { x: dropped.x - 8 * t, y: dropped.y + (ground - 4 - dropped.y) * t * t, turn: 90 };
            };
        }
        for (const n of [0, 1, 2]) this.play(n ? snowball(n > 1) : mechScrap(), i => i >= M.END || !here() ? undefined : i < M.CRASH || n && i > M.CRASH + 6 ? off
            : n ? { x: x + end + way.dir * 20 + (n > 1 ? 1 : -1) * (i - M.CRASH) * 7, y: ground - 6 - (i - M.CRASH) * 2 } : { x: x + end + way.dir * 24, y: ground - 3 });
    }

    /** two friends race: an airplane goes round above each of them, until it's over */
    private planeRace(show: Show) {
        for (const [n, id] of [show.a, show.b].entries()) {
            const cat = this.cats.get(id), el = paperPlane();
            if (!cat) continue;
            this.play(el, i => {
                if (show.closed || !cat.el.isConnected || i > 2400) return;
                if (show.over) {
                    if (show.winner) this.later.push(() => { if (!cat.busy && !cat.asleep) cat.emote(show.winner === id ? "jump" : "confused"); });
                    return;
                }
                const a = i / 5 + n * 2, left = Math.sin(a) > 0;
                el.style.scale = left ? "-1 1" : "1 1";
                return { x: cat.x + Math.cos(a) * 26, y: cat.y - 34 + Math.sin(a) * 7 };
            });
        }
    }

    /** two of them playing golf (each on their own screen): they roll up and down until it's over */
    private golfRound(show: Show) {
        for (const id of [show.a, show.b]) {
            const cat = this.cats.get(id);
            if (!cat || id === "me") continue;   // (yours is the ball, on the course)
            this.parties = this.parties.filter(p => !p.cats.includes(cat));
            const { x, y } = cat, way = x < wide() / 2 ? 1 : -1, flag = golfHole(), gone = () => show.closed || show.over || !cat.el.isConnected;
            let i = 0;
            cat.act(x, y, n => {
                i = n;
                if (gone() || n > 3000) {
                    if (show.over && show.winner) this.later.push(() => { if (!cat.busy && !cat.asleep) cat.emote(show.winner === id ? "jump" : "confused"); });
                    return undefined;
                }
                const t = n % 40, far = 46;
                return t < 14 ? { sprite: ["sleeping", 0], x: way * far * (1 - (1 - t / 14) ** 2), fall: way * t * 50 } : t < 24 ? { sprite: [t < 18 ? "alert" : "idle", 0], x: way * far } : t < 34 ? { sprite: [way > 0 ? "W" : "E", t >> 1], x: way * far * (1 - (t - 24) / 10) } : { sprite: ["idle", 0], x: 0 };
            });
            const part = cat.part;
            this.play(flag, () => gone() || cat.part !== part || i > 2999 ? undefined : { x: x + way * 74, y: y - 4 });
        }
    }
    /** a friend plays golf alone: a hole in one */
    golf(id: string) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep) return;
        this.parties = this.parties.filter(p => !p.cats.includes(cat));
        const { x, y } = cat, way = x < wide() / 2 ? 1 : -1, far = 96;
        cat.act(x, y, i => i < 6 ? { sprite: ["alert", 0], x: 0 }
            : i < 24 ? { sprite: ["sleeping", 0], x: way * far * (1 - (1 - (i - 6) / 18) ** 2), fall: way * (i - 6) * 50 }
                : i < 44 ? { sprite: ["alert", 0], x: way * far, hop: bounce(i - 24, 10), icon: "sparkle" } : undefined);
        const part = cat.part;
        this.play(golfHole(), i => i > 50 || i < 44 && cat.part !== part ? undefined : { x: x + way * far, y: y - 4 });
    }
    /** you're the golf ball, so you aren't here */
    away(id: string, on: boolean) {
        const cat = this.cats.get(id);
        this.outside.delete(id);
        if (!cat) return;
        if (on) {
            this.outside.add(id);
            this.parties = this.parties.filter(p => !p.cats.includes(cat));
            cat.act(cat.x, cat.y, () => this.outside.has(id) ? { sprite: ["idle", 0], x: 0 } : undefined);
        } else cat.quit();
        cat.gone(on);
    }
    private outside = new Set<string>();

    /** a paper airplane takes off, does a loop and flies away */
    paperPlane(id: string) {
        const cat = this.cats.get(id);
        if (!cat || cat.asleep) return;
        const el = paperPlane(), { x, y } = cat, way = x < wide() / 2 ? 1 : -1;
        this.play(el, i => {
            if (i >= 60) return;
            const loop = Math.min(1, Math.max(0, (i - 12) / 16)) * Math.PI * 2, along = i < 12 ? i * 7 : i < 28 ? 84 : 84 + (i - 28) * 11;
            el.style.opacity = `${Math.min(1, (60 - i) / 8)}`;
            const p = { x: x + way * (10 + along + Math.sin(loop) * 34), y: y - 14 - i * 1.5 - (1 - Math.cos(loop)) * 34 };
            const turn = -way * loop * 180 / Math.PI - way * 8;
            return { ...p, turn: way > 0 ? turn : turn + 180 };
        });
        if (!cat.busy) cat.emote("sparkle");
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
        this.bedtime();
        this.wokeUp();
        this.shine();
        this.police();
        this.actGames();
        this.pondStep();
        if (this.ponds.size) this.seeThrough();
        this.treeStep();
        this.dodgeLasers();
        // on the way to an emote together, or a hat to get back: not back in the box yet
        const needed = new Set([...this.parties.flatMap(p => p.cats), ...[...this.robberies].flatMap(([from, { thief }]) => [from, thief])]);
        if (this.guests.size) this.checkGuests();
        for (const cat of this.cats.values()) { cat.needed = needed.has(cat); if (cat.knot && !cat.busy && !cat.asleep && !cat.needed) cat.knot(); cat.step(); cat.dress(); }
        for (const go of this.later.splice(0)) go();
        this.slips();
        this.tempt();
        this.moveToys();
        // two cats resting next to each other like each other (at most one heart per pair every 20 seconds)
        // (whoever is about to do an emote together is left alone)
        const going = new Set(this.parties.flatMap(p => p.cats));
        const list = [...this.cats].filter(([, c]) => !going.has(c));
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
            const [a, ca] = list[i], [b, cb] = list[j];
            if (this.touching && this.bump([a, b].sort().join(" "), ca, cb)) continue;
            const cosy = ca.napping && cb.napping;
            if (!cosy && (ca.busy || cb.busy || ca.idleTime < 15 || cb.idleTime < 15)) continue;
            if (Math.hypot(ca.x - cb.x, ca.y - cb.y) > 60) continue;
            const key = `${a} ${b}`, now = Date.now();
            if (now - (this.cuddled.get(key) ?? 0) < 20_000) continue;
            this.cuddled.set(key, now);
            ca.hearts(1); cb.hearts(1);
        }
    };

    // once when they touch, not again until they've been apart, and at most every 8 seconds
    private bump(key: string, a: Cat, b: Cat) {
        if (a.bedAt || b.bedAt || a.knot || b.knot || this.laser) return false;   // let them sleep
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
