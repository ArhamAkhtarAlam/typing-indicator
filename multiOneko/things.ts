/*
 * Things the animals wear, eat, play with and sleep in: where they go on each picture, and the pixel art.
 * Like cats.ts: no Discord or Vencord code in here.
 */

export const COLOURS: Record<string, string> = { "#": "#000", o: "#fff", r: "#ff4d6d", p: "#ff9ecb", b: "#4aa8ff", y: "#ffd23f", g: "#8a8f98", k: "#565b66", w: "#dfe3ea", f: "#ff9f45", n: "#a8683a", e: "#5bbf5a" };

export function picture(rows: readonly string[], colours = COLOURS) {
    const el = document.createElement("canvas");
    el.width = rows[0].length; el.height = rows.length;
    const g = el.getContext("2d")!;
    rows.forEach((row, y) => [...row].forEach((c, x) => {
        if (colours[c]) { g.fillStyle = colours[c]; g.fillRect(x, y, 1, 1); }
    }));
    return el;
}

// ---------- where the head is ----------
type View = "front" | "side" | "back";
export interface Head { view: View; hat: [number, number]; eyes?: [number, number]; neck?: [number, number]; mouth?: [number, number]; mirrored?: boolean; }
const head = (view: View, hat: [number, number], eyes?: [number, number], neck?: [number, number]): Head => ({ view, hat, eyes, neck });
const SIT = head("front", [16, 8], [16, 10], [16, 18]), DOWN = head("front", [16, 13], [16, 20], [16, 25]);
// by place in the sheet. These look to the right, and the ones that look to the left are the same mirrored
const RIGHT: [cell: string, head: Head, mirrored?: string][] = [
    ["3,3", SIT], ["7,3", SIT], ["3,2", SIT],
    ["2,0", head("front", [21, 17], [21, 22])], ["2,1", head("front", [21, 17], [21, 22])],
    ["5,0", head("front", [10, 10], [11, 13], [14, 18])], ["6,0", head("front", [8, 10], [10, 13], [14, 18])], ["7,0", head("front", [11, 8], [13, 11], [15, 18])],
    ["0,0", head("back", [16, 5], undefined, [16, 14])], ["0,1", head("back", [16, 5], undefined, [16, 14])],
    ["7,1", DOWN], ["6,2", DOWN], ["6,3", DOWN], ["7,2", DOWN],
    ["1,2", head("back", [16, 4], undefined, [16, 14])], ["1,3", head("back", [16, 4], undefined, [16, 12])],
    ["2,2", head("side", [21, 5], [27, 7], [21, 13]), "4,0"], ["2,3", head("side", [21, 5], [27, 7], [21, 13]), "4,1"],
    ["0,2", head("back", [19, 5], undefined, [18, 13]), "1,0"], ["0,3", head("back", [19, 4], undefined, [18, 11]), "1,1"],
    ["3,0", head("side", [22, 9], [27, 11], [20, 17]), "4,2"], ["3,1", head("side", [24, 13], [28, 16], [21, 21]), "4,3"],
    ["5,1", head("front", [23, 14], [23, 18], [20, 24]), "5,3"], ["5,2", head("front", [24, 13], [24, 17], [21, 23]), "6,1"],
];
export const HEADS: Record<string, Head> = {};
for (const [cell, h, mirrored] of RIGHT) {
    HEADS[cell] = h;
    if (mirrored) HEADS[mirrored] = { ...h, mirrored: true };
}

// ---------- what they wear ----------
// on: what it's attached to. at: which pixel of the picture goes there
export interface Piece { on: "hat" | "eyes" | "neck"; at: [number, number]; art: string[]; }
const SANTA: Piece = { on: "hat", at: [6, 8], art: [
    ".....#####.....", "...##rrrrr##...", "..#rrrrrrrrr##.", "..#rrrrrrr##oo#", ".#rrrrrrrr#ooo#", ".#rrrrrrrrr###.", "#############..", "#ooooooooooo#..", "#ooooooooooo#..", "#############..",
] };
const CROWN: Piece = { on: "hat", at: [5, 5], art: ["#....#....#", "##..#y#..##", "#y##yyy##y#", "#yyryyybyy#", "#yyyyyyyyy#", "###########"] };
const BOW: Piece = { on: "hat", at: [6, 5], art: ["###.......###", "#pp##...##pp#", "#pppp###pppp#", "#ppp##p##ppp#", "#pppp###pppp#", "#pp##...##pp#", "###.......###"] };
const SCARF = [".###########.", "#rrorrrorrro#", "#rrorrrorrro#", ".###########."];
const same = (p: Piece): Record<View, Piece> => ({ front: p, side: p, back: p });
const FLOWER = ["..##...", ".#pp##.", "#pp#pp#", "#p#y#p#", "#pp#pp#", ".##pp#.", "...##..", "...e...", "..ee...", "...e...", "...e..."];
export const WEAR: Record<string, Partial<Record<View, Piece>>> = {
    santa: same(SANTA),
    bow: same(BOW),
    crown: same(CROWN),
    scarf: {
        front: { on: "neck", at: [6, 1], art: [...SCARF.slice(0, 3), ".####rrr####.", "....#rro#....", "....#ror#....", "....#ooo#....", "....#####...."] },
        side: { on: "neck", at: [4, 1], art: [".#######.", "#rorrorr#", "#rorrorr#", ".##rr###.", "..#ror#..", "..#ooo#..", "..#####.."] },
        back: { on: "neck", at: [6, 1], art: SCARF },
    },
    sunglasses: {
        front: { on: "eyes", at: [6, 1], art: ["#############", ".#wkk#.#wkk#.", ".#kkk#.#kkk#.", "..###...###.."] },
        side: { on: "eyes", at: [5, 1], art: ["########", "...#wkk#", "...#kkk#", "....###."] },
    },
    // not in the settings: these go on by themselves in a voice chat
    headphones: {
        front: { on: "hat", at: [9, 1], art: ["...#############...", "..#kkkkkkkkkkkkk#..", ".#k#...........#k#.", "#rr#...........#rr#", "#rr#...........#rr#", "#rr#...........#rr#", "#rr#...........#rr#", ".##.............##."] },
        back: { on: "hat", at: [9, 1], art: ["...#############...", "..#kkkkkkkkkkkkk#..", ".#k#...........#k#.", "#rr#...........#rr#", "#rr#...........#rr#", "#rr#...........#rr#", "#rr#...........#rr#", ".##.............##."] },
        side: { on: "hat", at: [3, 2], art: ["..##..", ".#kk#.", ".#kk#.", ".####.", "#rrrr#", "#rrrr#", "#rrrr#", ".####."] },
    },
    // a present from a friend, behind one ear
    flower: same({ on: "hat", at: [-2, 5], art: FLOWER.slice(0, 7) }),
    // for the anime ones
    blush: { front: { on: "eyes", at: [6, -3], art: ["pp.......pp", "pp.......pp"].map(l => l.replace(/^/, ".").concat(".")) } },
    hair: same({ on: "hat", at: [9, 14], art: ["........#..........", ".......#y#...#.....", "...#...#y#..#y#....", "..#y#.#yy#.#yy#....", "..#yy##yyy##yy#.#..", ".##yyy#yyyy#yyy#y#.", "#yy#yyyyyyyyyyyyy#.", ".#yyyyyyyyyyyyyyy#.", "..#yyyyyyyyyyyyy##.", ".#yyyyyyyyyyyyyyyy#", "#yyyyyyyyyyyyyyyy#.", ".##yyyywyyywyyyy#..", "..#yy#yy#yy#yyy#...", "..#y##y#.#y##yy#...", "...#..#...#..##...."] }),
    // the eyes of someone covered in soot
    soot: { front: { on: "eyes", at: [4, 1], art: ["ooo...ooo", "o#o...o#o", "ooo...ooo"] } },
    mouth: {
        front: { on: "eyes", at: [1, -5], art: ["###", "#r#", "###"] },
        side: { on: "eyes", at: [0, -5], art: ["###", "#r#", "###"] },
    },
};
// the place in this list goes into the word that friends get, so only ever add new ones at the end
export const HATS = ["santa", "bow", "scarf", "sunglasses", "crown"];
export const HAT_OPTIONS = [["none", "Nothing"], ["santa", "Santa hat"], ["bow", "Bow"], ["scarf", "Scarf"], ["sunglasses", "Sunglasses"], ["crown", "Crown"]].map(([value, label]) => ({ value, label }));

// ---------- snacks ----------
export const SNACKS: Record<string, string[]> = {
    cat: ["...#####....#", ".##bbbbb##.##", "#bobbbwbbb#b#", "#bbbbbwbbbbb#", "#bbbbbbwbb#b#", ".##bbbbb##.##", "...#####....#"],   // fish
    dog: [".##.......##.", "#oo#.....#oo#", "#ooo#####ooo#", ".#ooooooooo#.", "#ooo#####ooo#", "#oo#.....#oo#", ".##.......##."],   // bone
    bunny: ["......###..##", "..####fff##e#", ".#ffnffff#ee#", "#ffffffnf#ee#", ".#fffffff#ee#", "..#######.#e#", "...........##"],   // carrot
    mouse: [".......####..", "....###yyy#..", "..##yyyyyyy#.", "#############", "#yyyfyyyyyyy#", "#yfyyyyyfyyy#", "#############"],   // cheese
    bear: ["..#########..", "..#yyyyyyy#..", "...#######...", "..#nyynnnn#..", ".#nnnynnnnn#.", ".#nnnnnnnnn#.", "..#########.."],   // honey
    fox: ["....####.....", "..##nnnn#....", ".#nnfnnnn#...", ".#nnnnnnn###.", ".#nnnnnn##oo#", "..##nn##.#oo#", "....##....##."],   // drumstick
};

// ---------- toys ----------
const YARN = ["....#####....", "..##ccdcc##..", ".#cdccdccdc#.", ".#ccdccdccd#.", "#cccdccdcccc#", "#dccccdccccd#", "#cddcccdccdc#", "#cccddccddcc#", ".#ccccddccc#.", ".#dccccccdc#.", "..##cddcc##..", "....#####...."];
const YARNS = [["#ff5c7a", "#c93452"], ["#5cb3ff", "#2f7fd0"], ["#b58bff", "#7d4fe0"], ["#ffb13d", "#d17f0a"], ["#6fd47a", "#38994a"]];
export const yarn = (n: number) => { const [c, d] = YARNS[n % YARNS.length]; return picture(YARN, { "#": "#000", c, d }); };
const SNOW = { "#": "#7f9cc0", o: "#fff", w: "#d5e6f7" };
export const snowball = (big?: boolean) => picture(big
    ? ["....######....", "..##oooooo##..", ".#oooooooooo#.", ".#oooooooooo#.", "#oooooooooooo#", "#oooooooooooo#", "#ooooooooooow#", "#ooooooooooww#", "#ooooooooowww#", ".#oooooowwww#.", "..##wwwwww##..", "....######...."]
    : [".####.", "#oooo#", "#oooo#", "#ooow#", "#ooww#", ".####."], SNOW);
export const splat = () => picture(["..o....o...", "......o...o", ".o..oo.....", "...oooo.o..", "o.oooooo...", "...oooo..o.", ".o..oo.....", "......o..o.", "..o........"], SNOW);
export const snowPile = () => picture([
    "............######............", ".........###oooooo###.........", ".......##oooooooooooo##.......", ".....##oooooooooooooooo##.....", "....#oooooooooooooooooooo#....", "...#oooooooooooooooooooooo#...",
    "..#oooooooooooooooooooooooo#..", ".#oooooowooooooooooowoooooow#.", ".#ooooooooooooowooooooooooww#.", "#ooooooooooooooooooooooooowww#", "#owwoooooowwooooooowwoooowwww#", "##############################",
], SNOW);

export const flower = () => picture(FLOWER);
export const butterfly = (open: boolean) => picture(open
    ? ["##.......##", "#bb#.#.#bb#", "#bwb#.#bwb#", "#bbbb#bbbb#", ".#bbb#bbb#.", "..##b#b##..", ".#yy###yy#.", ".#yy#.#yy#.", "..##...##.."]
    : ["...........", "...##.##...", "...#b.b#...", "...#b#b#...", "...#b#b#...", "....b#b....", "...#y#y#...", "...#y.y#...", "....#.#...."]);
export const yuck = () => picture(["....###.......", "..##eee##.##..", ".#eeeeeee#ee#.", "#eeyeeeefeeee#", "#eeeeeyeeeeee#", ".############."]);
export const drop = () => picture([".#.", "#e#", "#e#", ".#."]);
/** a glowing ball, `size` pixels to each side */
export const orb = (size: number) => picture(Array.from({ length: size * 2 }, (_, y) => Array.from({ length: size * 2 }, (_, x) => {
    const d = Math.hypot(x + .5 - size, y + .5 - size) / size;
    return d < .55 ? "o" : d < .8 ? "l" : d < 1 ? "b" : ".";
}).join("")), { o: "#fff", l: "#a8e4ff", b: "#4aa8ff" });
export const beam = (length: number) => picture("bbllooooooollbb".split("").map((c, y) => c.repeat(Math.max(20, Math.round(length) - Math.abs(y - 7)))), { o: "#fff", l: "#a8e4ff", b: "#4aa8ff" });
/** flames around someone who's powering up */
export const aura = (n: number) => picture(Array.from({ length: 52 }, (_, y) => Array.from({ length: 46 }, (_, x) => {
    const wide = (y / 52) ** .55 * 22 + Math.sin(y * .9 + n * 2.1) * 2.2, d = Math.abs(x - 22.5) / wide;
    const tip = 8 * Math.abs(Math.sin(x * .55 + n * 1.7));
    return y < tip || d > 1 ? "." : d > .84 || y < tip + 3 ? "f" : d > .66 ? "y" : "w";
}).join("")), { f: "#ffb52e", y: "#ffe14d", w: "#fff6b8" });
export const rayGun = (grow: boolean, left: boolean) => picture(["...##.......", ".##kk######.", "#ggggggggx##", "#gxxxxgggx##", "#ggggggggx##", ".##kk######.", "..#kk#......", "..#kk#......", "..####......"].map(row => left ? [...row].reverse().join("") : row), { ...COLOURS, x: grow ? "#ff7a3d" : "#a66bff" });
/** a ring from the ray gun */
export const zap = (grow: boolean, size: number) => picture(Array.from({ length: size * 2 }, (_, y) => Array.from({ length: size * 2 }, (_, x) => {
    const d = Math.hypot(x + .5 - size, y + .5 - size);
    return d > size || d < size - 2.6 ? "." : d > size - 1.3 ? "x" : "o";
}).join("")), { o: "#fff", x: grow ? "#ff7a3d" : "#a66bff" });
export const bomb = () => picture(["......yr..", ".....n.y..", "....n.....", "..####....", ".#kkkk#...", "#kwkkkk#..", "#kwkkkk#..", "#kkkkkk#..", ".#kkkk#...", "..####...."]);
export const pillow = () => picture([".##.......##.", "#oo#######oo#", "#ooooooooooo#", ".#opoopoopo#.", ".#ooooooooo#.", ".#opoopoopo#.", "#ooooooooooo#", "#oo#######oo#", ".##.......##."]);
export const feather = () => picture(["...gg", "..gog", ".goog", ".gog.", "g...."]);
export const poop = () => picture(["....##...", "...#nn#..", "..#nnn#..", ".#nnnnn#.", ".#n#n#n#.", "#nnnnnnn#", "#nnnnnnn#", ".#######."]);
export const litterBox = () => picture([
    "############################", "#bbbbbbbbbbbbbbbbbbbbbbbbbb#", "#b########################b#", "#b#yowyyoyywoyyoywyyoyyow#b#", "#bbbbbbbbbbbbbbbbbbbbbbbbbb#", "#bwbbbbbbbbbbbbbbbbbbbbbbbb#", "#bbbbbbbbbbbbbbbbbbbbbbbbbb#", ".##########################.",
]);
export function explosion() {
    const rows = Array.from({ length: 48 }, (_, y) => Array.from({ length: 48 }, (_, x) => {
        const a = Math.atan2(y - 23.5, x - 23.5), d = Math.hypot(x - 23.5, y - 23.5) / (.75 + .25 * Math.cos(a * 9));
        return d < 8 ? "o" : d < 14 ? "y" : d < 19 ? "f" : d < 22 ? "r" : d < 23.5 ? "#" : ".";
    }).join(""));
    return picture(rows);
}

// ---------- the bed ----------
export const BED = [92, 34];
/** the back part goes behind the animals and the front edge in front of them */
export function bed(front: boolean) {
    const [w, h] = BED, rows: string[] = [];
    const inside = (x: number, y: number, rx: number, ry: number, cy: number) => ((x + .5 - w / 2) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1;
    const outer = (x: number, y: number) => inside(x, y, 45, 12, 14) || inside(x, y, 45, 12, 21) || (y >= 14 && y <= 21 && x >= 1 && x < w - 1);
    for (let y = 0; y < h; y++) rows.push(Array.from({ length: w }, (_, x) => {
        const hole = inside(x, y, 38, 8, 13);
        if (!outer(x, y) || (front && (hole || y < 14))) return ".";
        if (!outer(x - 1, y) || !outer(x + 1, y) || !outer(x, y - 1) || !outer(x, y + 1)) return "#";
        if (hole) return !inside(x, y, 37, 7, 13) ? "#" : "c";
        return inside(x, y, 39, 9, 13) ? "#" : x % 12 < 2 && y > 22 ? "d" : "m";
    }).join(""));
    return picture(rows, { "#": "#000", c: "#fff1dc", m: "#7f8fd9", d: "#5f6fba" });
}
