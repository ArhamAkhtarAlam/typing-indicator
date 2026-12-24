/*
 * Things the animals wear, eat, play with and sleep in: where they go on each picture, and the pixel art.
 * Like cats.ts: no Discord or Vencord code in here.
 */

export const COLOURS: Record<string, string> = { "#": "#000", o: "#fff", r: "#ff4d6d", p: "#ff9ecb", b: "#4aa8ff", y: "#ffd23f", g: "#8a8f98", k: "#565b66", w: "#dfe3ea", f: "#ff9f45", n: "#a8683a", e: "#5bbf5a", u: "#7a52d6", t: "#3fb6a8", T: "#237a72", d: "#f0d07c", D: "#c79a45", v: "#4d4060", l: "#b79ae8", L: "#8f70c7", a: "#b9c3d6", A: "#8c98b0", N: "#35508f", E: "#4e9a33", G: "#6cc04a" };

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
export interface Piece { on: "hat" | "eyes" | "neck"; at: [number, number]; art: string[]; behind?: boolean; }
const SANTA: Piece = { on: "hat", at: [6, 8], art: [
    ".....#####.....", "...##rrrrr##...", "..#rrrrrrrrr##.", "..#rrrrrrr##oo#", ".#rrrrrrrr#ooo#", ".#rrrrrrrrr###.", "#############..", "#ooooooooooo#..", "#ooooooooooo#..", "#############..",
] };
const CROWN: Piece = { on: "hat", at: [5, 5], art: ["#....#....#", "##..#y#..##", "#y##yyy##y#", "#yyryyybyy#", "#yyyyyyyyy#", "###########"] };
const FEDORA: Piece = { on: "hat", at: [10, 7], art: ["......####.####......", ".....#kkkk#kkkk#.....", ".....#kkkkkkkkk#.....", ".....#kkkkkkkkk#.....", ".....#rrrrrrrrr#.....", ".#####rrrrrrrrr#####.", "#kkkkkkkkkkkkkkkkkkk#", ".###kkkkkkkkkkkkk###.", "....#############...."] };
const TOPHAT: Piece = { on: "hat", at: [9, 9], art: ["....###########....", "....#kkkkkkkkk#....", "....#kgkkkkkkk#....", "....#kgkkkkkkk#....", "....#kgkkkkkkk#....", "....#kkkkkkkkk#....", "....#rrrrrrrrr#....", "#####rrrrrrrrr#####", "#kkkkkkkkkkkkkkkkk#", "###################"] };
const BEANIE: Piece = { on: "hat", at: [7, 8], art: ["......###......", ".....#ooo#.....", ".....#ooo#.....", "....#######....", "..##bbbbbbb##..", ".#bbwbbbwbbbb#.", ".#bwbwbwbwbwb#.", ".#bbbbbbbbbbb#.", "###############", "#owowowowowowo#", "###############"] };
const COWBOY: Piece = { on: "hat", at: [12, 7], art: [".........###.###.........", "........#nnn#nnn#........", ".......#nnnnnnnnn#.......", ".......#nnnnnnnnn#.......", "##.....#kkkkkkkkk#.....##", "#nn#####kkkkkkkkk#####nn#", ".#nnnnnnnnnnnnnnnnnnnnn#.", "..##nnnnnnnnnnnnnnnnn##..", "....#################...."] };
const WIZARD: Piece = { on: "hat", at: [10, 14], art: ["........##...........", "........#uu#.........", "........#uuu#........", ".......#uuuu#........", ".......#uuyuu#.......", ".......#uuuuu#.......", "......#uuuuuuu#......", "......#uyuuuuu#......", ".....#uuuuuuuuu#.....", ".....#uuuuuyuuu#.....", ".....#uuuuuuuuu#.....", "....#yyyyyyyyyyy#....", "#####yyyyyyyyyyy#####", "#uuuuuuuuuuuuuuuuuuu#", ".###################."] };
const PARTY: Piece = { on: "hat", at: [5, 12], art: ["...y.y.y...", "....yyy....", "....#y#....", "....#p#....", "...#ppb#...", "...#pbp#...", "..#bppp#...", "..#ppppb#..", "..#pppbp#..", ".#ppbpppb#.", ".#pbpppbp#.", "#bpppbppp#.", "###########"] };
const HALO: Piece = { on: "hat", at: [6, 12], art: ["...#######...", ".##yyyyyyy##.", "#yy#######yy#", ".##yyyyyyy##.", "...#######..."] };
const FLOWERS: Piece = { on: "hat", at: [9, 4], art: ["...##...###...##...", "..#pp#.#ooo#.#pp#..", ".#pyyp##oyo##pyyp#.", "#e#pp#e#ooo#e#pp#e#", ".##ee##e###e##ee##.", "...##.......##....."] };
/** red and white stripes around the neck, a bit hanging down, and `tail` more to the right (to the friend next to it) */
function longScarf(tail: number) {
    const w = 13 + tail, rows = Array.from({ length: 8 }, () => Array(w).fill("."));
    const put = (x: number, y: number, c: string) => { if (rows[y] && x >= 0 && x < w) rows[y][x] = c; };
    for (let x = 0; x < 13; x++) for (let y = 0; y < 4; y++) put(x, y, y === 0 || y === 3 || x === 0 || x === 12 ? "#" : (x >> 1) % 2 ? "o" : "r");
    // the end that hangs down in front
    if (!tail) for (let y = 3; y < 8; y++) for (let x = 2; x < 6; x++) put(x, y, x === 2 || x === 5 || y === 7 ? "#" : y % 2 ? "r" : "o");
    for (let x = 12; x < w; x++) {
        const sag = x > 14 && x < w - 2 ? 1 : 0;
        for (let y = 0; y < 4; y++) put(x, y + sag, y === 0 || y === 3 ? "#" : (x >> 1) % 2 ? "o" : "r");
    }
    return rows.map(r => r.join(""));
}
const COLLAR = ["#############", "#rrrrrrrrrrr#", ".###########."];
const BOW: Piece = { on: "hat", at: [6, 5], art: ["###.......###", "#pp##...##pp#", "#pppp###pppp#", "#ppp##p##ppp#", "#pppp###pppp#", "#pp##...##pp#", "###.......###"] };
const SCARF = [".###########.", "#rrorrrorrro#", "#rrorrrorrro#", ".###########."];
const same = (p: Piece): Record<View, Piece> => ({ front: p, side: p, back: p });
const FLOWER = ["..##...", ".#pp##.", "#pp#pp#", "#p#y#p#", "#pp#pp#", ".##pp#.", "...##..", "...e...", "..ee...", "...e...", "...e..."];
const DUCK = ["...####.....", "..#yyyy#....", "..#ykyy#....", ".#ffyyy#..#.", "#fffyyy#.#y#", ".###yyy##yy#", "..#yyyyyyyy#", "..#yyddyyyy#", "...#yyyyyy#.", "....######.."];
/** Tari's, but richer */
const goldenFedora = (): Piece => ({ on: "hat", at: FEDORA.at, art: FEDORA.art.map((r, y) => r.replace(/r/g, "v").replace(/k/g, y > 6 ? "D" : "y").replace("yy", y === 2 || y === 3 ? "oy" : "yy")) });
// how the ones on four legs look angry or sad
const BROWS: Piece = { on: "eyes", at: [5, 3], art: ["##.......##", ".###...###.", "...#...#..."] }, BROWS_SIDE: Piece = { on: "eyes", at: [4, 3], art: ["##...", ".###.", "...#."] };
const light = (p: Piece): Piece => ({ ...p, art: p.art.map(l => l.replace(/#/g, "o")) });
const TEARS: Piece = { on: "eyes", at: [5, -1], art: [".b.......b.", "bwb.....bwb", ".b.......b."] }, TEARS_SIDE: Piece = { on: "eyes", at: [2, -1], art: [".b.", "bwb", ".b."] };
export const WEAR: Record<string, Partial<Record<View, Piece>>> = {
    brows: { front: BROWS, side: BROWS_SIDE }, lightbrows: { front: light(BROWS), side: light(BROWS_SIDE) },
    tears: { front: TEARS, side: TEARS_SIDE },
    santa: same(SANTA),
    bow: same(BOW),
    crown: same(CROWN),
    fedora: same(FEDORA),
    tophat: same(TOPHAT),
    beanie: same(BEANIE),
    cowboy: same(COWBOY),
    wizard: same(WIZARD),
    party: same(PARTY),
    halo: same(HALO),
    flowers: same(FLOWERS),
    wings: {
        front: { on: "neck", at: [16, 8], behind: true, art: ["..###......................###..", ".#ooo###................###ooo#.", ".#oooooo##............##oooooo#.", "#wooooooooo##......##ooooooooow#", "#oowoooooooo##....##oooooooowoo#", ".#oowoooooooo#....#oooooooowoo#.", "#wooowooooooo#....#ooooooowooow#", ".#wooowoooooo#....#oooooowooow#.", "..##wooowooo#......#ooowooow##..", "..#ww##wooo#........#ooow##ww#..", "...##..####..........####..##..."] },
        side: { on: "neck", at: [15, 8], art: ["..###.........", ".#ooo###......", ".#oooooo##....", "#wooooooooo##.", "#oowoooooooo##", ".#oowoooooooo#", "#wooowooooooo#", ".#wooowoooooo#", "..##wooowooo#.", "..#ww##wooo#..", "...##..####..."] },
        back: { on: "neck", at: [14, 5], art: ["..###..................###..", ".#ooo###............###ooo#.", ".#oooooo##........##oooooo#.", "#wooooooooo##..##ooooooooow#", "#oowoooooooo####oooooooowoo#", ".#oowoooooooo##oooooooowoo#.", "#wooowooooooo##ooooooowooow#", ".#wooowoooooo##oooooowooow#.", "..##wooowooo#..#ooowooow##..", "..#ww##wooo#....#ooow##ww#..", "...##..####......####..##..."] },
    },
    bell: {
        front: { on: "neck", at: [6, 1], art: COLLAR },
        side: { on: "neck", at: [4, 1], art: ["#########", "#rrrrrrr#", ".#######."] },
        back: { on: "neck", at: [6, 1], art: COLLAR },
    },
    // these go with the outfits
    helmet: same({ on: "hat", at: [8, 8], art: ["........##.......", ".......#rr#......", "......#rrrr#.....", ".....##rrr##.....", "...##aa#r#aa##...", "..#aoaa#y#aaaA#..", ".#aoaaa#y#aaaaA#.", ".#aaaaa#y#aaaaA#.", "#################", "#AAAAAAAyAAAAAAA#", "#################"] }),
    sailorcap: same({ on: "hat", at: [8, 5], art: ["....#########....", "..##ooooooooo##..", ".#ooooooooooooo#.", "#ooooooooooooooo#", ".###############.", "..#NNNNNyNNNNN#..", "..#############.."] }),
    froghood: (() => {
        const front: Piece = { on: "hat", at: [8, 7], art: ["..####.....####..", ".#oooo#...#oooo#.", ".#o##o#####o##o#.", ".#oooo#GGG#oooo#.", "..####GGGGG####..", ".#GGGGGGGGGGGGG#.", ".#Gp#GGGGGGG#pG#.", "#GGGG#######GGGG#", "#EGGGGGGGGGGGGGE#", ".###############."] };
        return { front, side: front, back: { ...front, art: ["..####.....####..", ".#GGGG#...#GGGG#.", ".#GGGG#####GGGG#.", ".#GGGGGGGGGGGGG#.", ".#GGGGGGGGGGGGG#.", ".#GGGGGGGGGGGGG#.", ".#GGGGGGGGGGGGG#.", "#GGGGGGGGGGGGGGG#", "#EGGGGGGGGGGGGGE#", ".###############."] } };
    })(),
    nightcap: same({ on: "hat", at: [6, 8], art: [".....#####.....", "...##bybbb##...", "..#bbbbbbbyb##.", "..#bybbbbb##oo#", ".#bbbbybbb#ooo#", ".#bbbbbbbbb###.", "#############..", "#ooooooooooo#..", "#ooooooooooo#..", "#############.."] }),
    tricorn: (() => {
        const front: Piece = { on: "hat", at: [9, 7], art: ["........###........", ".....###kkk###.....", "...##kkkkkkkkk##...", "..#kkkkoooookkkk#..", ".#kkkkko#o#okkkkk#.", "#kkkkkkkoookkkkkkk#", "#yyykkkkkkkkkkkyyy#", ".###yyyyyyyyyyy###.", "....###########...."] };
        return { front, side: front, back: { ...front, art: front.art.map(row => row.replace(/o#o#o|o+/, c => "k".repeat(c.length))) } };
    })(),
    chefhat: same({ on: "hat", at: [7, 9], art: ["...####.####...", "..#oooo#oooo#..", ".#ooooooooooo#.", "#ooowoooowoooo#", "#ooowoooowoooo#", ".#oowoooowooo#.", "..#owoooowoo#..", "..#ooooooooo#..", "..#wwwwwwwww#..", "..###########.."] }),
    maidcap: same({ on: "hat", at: [9, 7], art: [".....#########.....", "...##ooooooooo##...", "..#ooooooooooooo#..", "..#owooowoowooow#..", "..#vvrrvvvvvrrvv#..", ".#ovvrrrr#rrrrvvo#.", "#oowvvrrvvvrrvvwoo#", "#ooowooowowooowooo#", ".##.##.##.##.##.##."] }),
    cap: { front: { on: "hat", at: [7, 6], art: [".....#####.....", "...##ttttt##...", "..#tttotottt#..", ".#ttttoootttt#.", ".#tttttottttt#.", "###############", "#TTTTTTTTTTTTT#", ".#############."] }, side: { on: "hat", at: [6, 6], art: ["....#####........", "..##ttttt##......", ".#ttttttttt#.....", ".#tttttttttt#....", ".#tttttttttt#####", ".#TTTTTTTTTTTTTT#", "..##############."] }, back: { on: "hat", at: [7, 6], art: [".....#####.....", "...##ttttt##...", "..#tttttttttt#.", ".#ttttttttttt#.", ".#tttt###tttt#.", ".#TTT#...#TTT#.", ".#####...#####."] } },
    mask: {
        front: { on: "hat", at: [1, 8], art: ["##.......##", "#r#.....#r#", "#rr#####rr#", "#ooorrrooo#", "#orrooorro#", "#o##ooo##o#", ".#ooooooo#.", ".#rro#orr#.", "..#ooooo#..", "...#####..."] },
        side: { on: "hat", at: [8, 7], art: ["##.......##", "#r#.....#r#", "#rr#####rr#", "#ooorrrooo#", "#orrooorro#", "#o##ooo##o#", ".#ooooooo#.", ".#rro#orr#.", "..#ooooo#..", "...#####..."] },
        back: { on: "hat", at: [8, -1], art: ["#rrrrrrrrrrrrrr#"] },
    },
    ornament: { front: { on: "hat", at: [12, 4], art: ["..##.##..", ".#rr#rr#.", ".#rryrr#.", "#rryoyrr#", ".#rryrr#.", ".#rr#rr#.", "..#####..", "..y.y.y..", "..y.y.y..", "....y.y..", "....y...."] }, side: { on: "hat", at: [8, 4], art: ["..##.##..", ".#rr#rr#.", ".#rryrr#.", "#rryoyrr#", ".#rryrr#.", ".#rr#rr#.", "..#####..", "..y.y.y..", "..y.y.y..", "....y.y..", "....y...."] }, back: { on: "hat", at: [-2, 4], art: ["..##.##..", ".#rr#rr#.", ".#rryrr#.", "#rryoyrr#", ".#rryrr#.", ".#rr#rr#.", "..#####..", "..y.y.y..", "..y.y.y..", "....y.y..", "....y...."] } },
    propeller: same({ on: "hat", at: [7, 6], art: [".......#.......", ".......#.......", ".....#####.....", "...##ryyyb##...", "..#rrryyybbb#..", ".#rrryyyyybbb#.", ".#rrryyyyybbb#.", "###############"] }),
    blade: same({ on: "hat", at: [5, 8], art: ["###.....###", "#ee##y##ee#", "###.....###"] }),   // turns by itself
    straw: same({ on: "hat", at: [10, 6], art: [".....###########.....", "....#ddddddddddd#....", "....#dDdDdDdDdDd#....", "....#ddddddddddd#....", "....#rrrrrrrrrrr#....", ".####rrrrrrrrrrr####.", "#ddDddDddDddDddDddDd#", ".#ddddddddddddddddd#.", "..#################.."] }),
    beret: same({ on: "hat", at: [9, 5], art: ["........##.......", "....#########....", "..##lllllllll##..", ".#lllllllllllll#.", "#loollllllllllLL#", ".#LLLLLLLLLLLLL#.", "..#############.."] }),
    // the bell on it swings by itself
    ball: {
        front: { on: "neck", at: [2, -1], art: [".###.", "#yoy#", "#y#y#", ".###."] },
        side: { on: "neck", at: [-1, -1], art: [".###.", "#yoy#", "#y#y#", ".###."] },
    },
    scarf: {
        front: { on: "neck", at: [6, 1], art: [...SCARF.slice(0, 3), ".####rrr####.", "....#rro#....", "....#ror#....", "....#ooo#....", "....#####...."] },
        side: { on: "neck", at: [4, 1], art: [".#######.", "#rorrorr#", "#rorrorr#", ".##rr###.", "..#ror#..", "..#ooo#..", "..#####.."] },
        back: { on: "neck", at: [6, 1], art: SCARF },
    },
    sunglasses: {
        front: { on: "eyes", at: [6, 1], art: ["#############", ".#wkk#.#wkk#.", ".#kkk#.#kkk#.", "..###...###.."] },
        side: { on: "eyes", at: [5, 1], art: ["########", "...#wkk#", "...#kkk#", "....###."] },
    },
    // from the shop
    duck: same({ on: "hat", at: [6, 9], art: DUCK }),
    mushroom: same({ on: "hat", at: [7, 6], art: [".....#####.....", "...##rrrrr##...", "..#roorrrroo#..", ".#rroorrrroor#.", ".#rrrrroorrrr#.", "#orrrrroorrrro#", "#oorrrrrrrrroo#", "###############"] }),
    strawberry: same({ on: "hat", at: [6, 7], art: ["......#......", "..##.#e#.##..", ".#ee##e##ee#.", "..#eeeeeee#..", ".#rreereerr#.", "#rrrrrrrrrrr#", "#ryrrryrrryr#", "#rrrryrrryrr#", "#############"] }),
    antlers: same({ on: "hat", at: [9, 7], art: ["#.....#.....#.....#", "n#...#n#...#n#...#n", "#n#.#n#.....#n#.#n#", ".#n##n#.....#n##n#.", "..#nnn#.....#nnn#..", "...#nn#.....#nn#...", "....#nn#####nn#....", ".....#nnn#nnn#....."] }),
    horns: same({ on: "hat", at: [7, 5], art: ["#.............#", "#r#.........#r#", "#rr#.......#rr#", "#rrr#.....#rrr#", ".#rrr#...#rrr#.", "..#rrr#.#rrr#..", "...####.####..."] }),
    diamonds: same({ on: "hat", at: [7, 5], art: ["...#...#...#...", "..#b#.#b#.#b#..", ".#bob#bob#bob#.", ".#bbbbbbbbbbb#.", ".#bwbbpopbbwb#.", ".#aaaaaaaaaaa#.", ".#############."] }),
    cherry: same({ on: "hat", at: [6, 9], art: [".......##....", "......#e#....", ".....#e#e##..", "....#e#.#ee#.", "...#e#...#e#.", ".####...####.", "#roor#.#roor#", "#rrrr#.#rrrr#", "#rrrr#.#rrrr#", ".####...####."] }),
    ramen: same({ on: "hat", at: [8, 9], art: ["...........##..##", "..........#n##n#.", "...####..#n##n#..", "..#owyo##n##n##..", ".#yoyyeeoyyorr#..", "#################", "#rrorrrorrrorrrr#", ".#rrrrrrrrrrrrr#.", "..#rrrrrrrrrrr#..", "...###########..."] }),
    sharkfin: same({ on: "hat", at: [6, 9], art: [".....####....", "....#aaag#...", "...#aaag#....", "..#aaaag#....", "..#aaaagg#...", ".#aaaaagg#...", ".#aaaaaagg#..", "#aaaaaaaagg#.", "#aaaaaaaaagg#", "#############"] }),
    cloud: same({ on: "hat", at: [8, 9], art: ["......####.......", "....##oooo##.....", "..##oooooooo###..", ".#ooooooooooooo#.", "#ooooooooooooooo#", "#wwoooowwwoooowo#", ".#wwwwwwwwwwwww#.", "..#############..", "...b...b...b.....", ".b...b...b...b..."] }),
    fishbowl: same({ on: "hat", at: [7, 11], art: ["....#######....", "...#ooooooo#...", "..#ssssssssw#..", ".#ssssssssssw#.", "#sbbbbbbbbbbbs#", "#bbbffbbfbbbbb#", "#bbf#fffffbebb#", "#bbbffbbfbbebb#", ".#bbbbbbbbbeb#.", "..#ddddddddd#..", "...#########..."].map(r => r.replace(/s/g, "w")) }),
    moonhat: same({ on: "hat", at: [6, 12], art: ["....#####....", "..##dddd#....", ".#dddd##...#.", ".#ddd#....#y#", "#dddd#...#yyy", "#ddd#.....#y#", "#dddd#.....#.", "#ddddd#...##.", ".#ddddd###d#.", ".#DdddddddD#.", "..##DDDDD##..", "....#####....", "......#......"] }),
    goldfedora: same(goldenFedora()),
    // not in the settings: these go on by themselves in a voice chat
    headphones: {
        front: { on: "hat", at: [9, 1], art: ["...#############...", "..#kkkkkkkkkkkkk#..", ".#k#...........#k#.", "#rr#...........#rr#", "#rr#...........#rr#", "#rr#...........#rr#", "#rr#...........#rr#", ".##.............##."] },
        back: { on: "hat", at: [9, 1], art: ["...#############...", "..#kkkkkkkkkkkkk#..", ".#k#...........#k#.", "#rr#...........#rr#", "#rr#...........#rr#", "#rr#...........#rr#", "#rr#...........#rr#", ".##.............##."] },
        side: { on: "hat", at: [3, 2], art: ["..##..", ".#kk#.", ".#kk#.", ".####.", "#rrrr#", "#rrrr#", "#rrrr#", ".####."] },
    },
    // a present from a friend, behind one ear
    flower: same({ on: "hat", at: [-2, 5], art: FLOWER.slice(0, 7) }),
    // for the anime ones
    // one long scarf for two: the one on the left has the part in between
    longscarf: { front: { on: "neck", at: [6, 1], art: longScarf(0) } },
    longscarfL: { front: { on: "neck", at: [6, 1], art: longScarf(12) } },
    // from the UFO
    alien: same({ on: "hat", at: [7, 7], art: [".##.........##.", "#ee#.......#ee#", "#ee#.......#ee#", ".##.........##.", "..#.........#..", "...#.......#...", "...#########...", "..#ggggggggg#..", "..###########.."] }),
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
export const HATS = ["santa", "bow", "scarf", "sunglasses", "crown", "fedora", "tophat", "beanie", "cowboy", "wizard", "party", "halo", "flowers", "wings", "bell", "maidcap", "cap", "mask", "ornament", "propeller", "straw", "beret", "helmet", "sailorcap", "froghood", "nightcap", "tricorn", "chefhat", "duck", "mushroom", "strawberry", "antlers", "horns", "diamonds", "cherry", "ramen", "sharkfin", "cloud", "fishbowl", "moonhat", "goldfedora"];
/** outfit -> what goes with it */
export const MATCHING: Record<string, string> = { catgirl: "maidcap", catboy: "cap", foxboy: "mask", foxgirl: "ornament", dogboy: "propeller", doggirl: "straw", bunnyboy: "beret", bunnygirl: "bow", furry: "cowboy", wizard: "wizard", knight: "helmet", sailor: "sailorcap", frog: "froghood", pyjamas: "nightcap", pirate: "tricorn", chef: "chefhat", santa: "santa" };
export const HAT_OPTIONS = [["none", "Nothing"], ["match", "Whatever goes with the outfit"], ["santa", "Santa hat"], ["bow", "Bow"], ["scarf", "Scarf"], ["sunglasses", "Sunglasses"], ["crown", "Crown"], ["fedora", "Fedora"], ["tophat", "Top hat"], ["beanie", "Beanie"], ["cowboy", "Cowboy hat"], ["wizard", "Wizard hat"], ["party", "Party hat"], ["halo", "Halo"], ["flowers", "Flower crown"], ["wings", "Angel wings"], ["bell", "Collar with a bell"], ["maidcap", "Maid cap"], ["cap", "Baseball cap"], ["mask", "Fox mask, on the side"], ["ornament", "Hair flower with golden strings"], ["propeller", "Propeller hat"], ["straw", "Straw hat"], ["beret", "Beret"], ["helmet", "Knight's helmet"], ["sailorcap", "Sailor hat"], ["froghood", "Frog hood"], ["nightcap", "Nightcap"], ["tricorn", "Pirate hat"], ["chefhat", "Chef's hat"], ["duck", "Rubber duck"], ["mushroom", "Mushroom"], ["strawberry", "Strawberry"], ["antlers", "Antlers"], ["horns", "Devil horns"], ["diamonds", "Diamond crown"], ["cherry", "Cherries"], ["ramen", "Bowl of ramen"], ["sharkfin", "Shark fin"], ["cloud", "Rain cloud"], ["fishbowl", "Fishbowl"], ["moonhat", "Moon"], ["goldfedora", "Golden fedora"]].map(([value, label]) => ({ value, label }));

// ---------- snacks ----------
export const SNACKS: Record<string, string[]> = {
    cat: ["...#####....#", ".##bbbbb##.##", "#bobbbwbbb#b#", "#bbbbbwbbbbb#", "#bbbbbbwbb#b#", ".##bbbbb##.##", "...#####....#"],   // fish
    dog: [".##.......##.", "#oo#.....#oo#", "#ooo#####ooo#", ".#ooooooooo#.", "#ooo#####ooo#", "#oo#.....#oo#", ".##.......##."],   // bone
    bunny: ["......###..##", "..####fff##e#", ".#ffnffff#ee#", "#ffffffnf#ee#", ".#fffffff#ee#", "..#######.#e#", "...........##"],   // carrot
    mouse: [".......####..", "....###yyy#..", "..##yyyyyyy#.", "#############", "#yyyfyyyyyyy#", "#yfyyyyyfyyy#", "#############"],   // cheese
    bear: ["..#########..", "..#yyyyyyy#..", "...#######...", "..#nyynnnn#..", ".#nnnynnnnn#.", ".#nnnnnnnnn#.", "..#########.."],   // honey
    fox: ["....####.....", "..##nnnn#....", ".#nnfnnnn#...", ".#nnnnnnn###.", ".#nnnnnn##oo#", "..##nn##.#oo#", "....##....##."],   // drumstick
    goat: ["..#######..", ".#aaaaaaa#.", "#aAAAAAAAa#", "#raaaaaaar#", "#rrrooorrr#", "#rrooooorr#", "#rrrooorrr#", ".#aaaaaaa#.", "..#######.."],   // a tin can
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
/** for tug of war, with a ribbon in the middle */
export const rope = () => picture(["...........................###...........................", ...["nnyynnyy", "yynnyynn"].map(x => (x.repeat(8).slice(0, 27) + "#r#" + x.repeat(8)).slice(0, 57)), "...........................#r#...........................", "............................#............................"]);
export const mud = () => picture([".....########.....", "..###nnnnnnnn###..", "##nnnnkknnnnnnnn##", "#nnnnnnnnnnkknnnn#", "##nnnnnnnnnnnnnn##", "..##############.."]);
/** over whoever sleeps next to each other. Patchwork, with the edge folded over */
export const blanket = (width: number) => picture(Array.from({ length: 15 }, (_, y) => Array.from({ length: width }, (_, x) => {
    const top = 2 - Math.round(Math.sin(x / width * Math.PI * Math.round(width / 24)) ** 2 * 2), side = Math.min(x, width - 1 - x);
    if (y < top || side < (y < 3 + top ? 1 : 0)) return ".";
    if (y === top || side === (y < 3 + top ? 1 : 0) || y === 14) return "#";
    if (y < top + 4) return y === top + 3 ? "w" : "o";
    return (x + 2) % 8 < 1 || (y - 1) % 5 < 1 ? "l" : (Math.floor((x + 2) / 8) + Math.floor((y - 1) / 5)) % 2 ? "p" : "c";
}).join("")), { "#": "#000", o: "#fffaf0", w: "#e6dccb", l: "#fff2f6", p: "#ff9ecb", c: "#a9c8ff" });
/** the cloth for a picnic */
export const cloth = (width: number) => picture(Array.from({ length: 24 }, (_, y) => Array.from({ length: width }, (_, x) => {
    const slant = Math.round((23 - y) / 3), left = slant, right = width - 1 - slant;
    return x < left || x > right ? "." : x === left || x === right || y === 0 || y === 23 ? "#" : "orrR"[(Math.floor((x - left) / 5) % 2) + (Math.floor(y / 4) % 2) * 2] === "R" ? "R" : (Math.floor((x - left) / 5) + Math.floor(y / 4)) % 2 ? "r" : "o";
}).join("")), { "#": "#000", o: "#fff", r: "#ff9aa8", R: "#e8455a" });
export const basket = () => picture(["....#######....", "...#n.....n#...", "..#n.......n#..", "###############", "#nfnfnfnfnfnfn#", "#fnfnfnfnfnfnf#", ".#nfnfnfnfnfn#.", ".#fnfnfnfnfnf#.", "..###########.."]);
/** bites: how often someone bit it */
export const sandwich = (bites = 0) => picture(["....###....", "..##fff##..", ".#fffffff#.", "#eeeeeeeee#", "#yyyrryyyy#", "#fffffffff#", ".#########."].map(row => row.slice(0, 11 - bites * 3).padEnd(11, ".")));
export const envelope = () => picture(["#############", "##ooooooooo##", "#o##ooooo##o#", "#ooo##r##ooo#", "#oooorrroooo#", "#oooorrrooow#", "#ooooooooowww", "#############"].map(row => row.slice(0, 12) + "#"), { ...COLOURS, r: "#c0392b" });
/** a cardboard box to sit in: what's behind whoever is in it, and what's in front */
/** the inside and the flaps at the back. Wider for friends who join (16 more for each) */
export const boxBack = (slots = 1) => {
    const w = 38 + 16 * (slots - 1);
    return picture([
        "..##" + ".".repeat(w - 8) + "##..", ".#ll##" + ".".repeat(w - 12) + "##ll#.", "#lnnnn" + "#".repeat(w - 12) + "nnnnl#",
        "##ndnnd" + "e".repeat(w - 14) + "dnndn##", "..####" + "s".repeat(w - 12) + "####..",
        ...Array.from({ length: 18 }, (_, y) => "....#" + Array.from({ length: w - 10 }, (_, x) => y < 2 || x < 2 || x > w - 13 ? "s" : x % 4 === 1 ? "i" : "k").join("") + "#...."),
    ], { ...COLOURS, l: "#e6bd85", n: "#c8935a", d: "#a87442", e: "#8a5c33", s: "#38230f", i: "#543820", k: "#4a3019" });
};
/** with a hole in the front for each one inside, to look through */
export const boxFront = (slots = 1) => {
    const inner = 28 + 16 * (slots - 1), mid = Math.floor(inner / 2);
    const hole = (x: number, y: number) => Array.from({ length: slots }).some((_, k) => {
        const dx = Math.abs(x - 13.5 - 16 * k);
        return y === 7 ? dx < 6 : (y === 6 || y === 8) && dx < 4;
    });
    const edge = (x: number, y: number) => hole(x, y - 1) || hole(x, y + 1) || hole(x - 1, y) || hole(x + 1, y);
    const stamp = (art: string[], x0: number, y0: number) => (x: number, y: number) => art[y - y0]?.[x - x0] === "x";
    const heart = stamp([".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."], inner - 9, 10), shine = stamp(["x"], inner - 8, 11);
    const paw = stamp(["x.x.x", ".....", ".xxx.", "xxxxx", ".x.x."], 4, 10);
    const tape = (x: number, y: number) => x >= mid - 3 && x <= mid + 2 && y < (x % 2 ? 5 : 4);   // (torn off, so with little teeth)
    return picture([
        "...." + "#".repeat(inner + 2) + "....",
        ...Array.from({ length: 17 }, (_, y) => "....#" + Array.from({ length: inner }, (_, x) => hole(x, y) ? "." : edge(x, y) ? y > 7 ? "l" : "k"
            : tape(x, y) ? x === mid - 2 ? "T" : x === mid + 2 ? "u" : "t" : shine(x, y) ? "o" : heart(x, y) ? "r" : paw(x, y) ? "p"
                : y === 0 ? x % 3 ? "l" : "d" : y === 1 ? "d" : y > 14 || x > inner - 3 ? y === 16 || x === inner - 1 ? "D" : "d" : x < 1 ? "l" : (x * 7 + y * 11) % 41 === 0 ? "l" : (x * 5 + y * 13) % 47 === 0 ? "d" : "n").join("") + "#...."),
        "...." + "#".repeat(inner + 2) + "....",
    ], { ...COLOURS, n: "#d6a068", l: "#ecc48f", d: "#bd8550", D: "#9c693a", t: "#f3dfb8", T: "#fff4da", u: "#d9bd8c", r: "#e8476a", p: "#8f5f35", k: "#5a3a1e" });
};
/** UFO, 46 wide, with someone in the window */
export function ufo() {
    const w = 46, rows = Array.from({ length: 22 }, (_, y) => Array.from({ length: w }, (_, x) => {
        const dome = (e: number) => ((x - 22.5) / (11 - e)) ** 2 + ((y - 11) / (11 - e)) ** 2 <= 1 && y < 11, dish = (e: number) => ((x - 22.5) / (23 - e)) ** 2 + ((y - 14) / (6.5 - e)) ** 2 <= 1;
        if (dish(0)) return !dish(1.2) ? "#" : y === 14 && x % 8 > 5 ? "y" : y < 13 ? "w" : "g";
        if (!dome(0)) return ".";
        if (!dome(1.2)) return "#";
        const head = ((x - 22.5) / 4.5) ** 2 + ((y - 7) / 3.8) ** 2 <= 1;
        return head ? y >= 6 && y <= 7 && (x === 20 || x === 21 || x === 24 || x === 25) ? "#" : "e" : "s";
    }).join(""));
    return picture(rows, { ...COLOURS, s: "#bfe9ff" });
}
/** its light, h high */
export function beamLight(h: number) {
    const el = picture(Array.from({ length: h }, (_, y) => Array.from({ length: 44 }, (_, x) => Math.abs(x - 21.5) < 8 + y / h * 13 ? (y >> 1) % 3 ? "l" : "L" : ".").join("")), { l: "#b8ff9c66", L: "#e6ffd999" });
    return el;
}
/** what's left of it when it melted, in its own colour */
export const puddle = (colour: string) => picture(Array.from({ length: 13 }, (_, y) => Array.from({ length: 48 }, (_, x) => {
    const far = (e: number) => ((x - 23.5) / ((y < 6 ? 20 : 24) - e)) ** 2 + ((y - 6) / (6.5 - e)) ** 2;
    return far(0) > 1 ? "." : far(1.2) > 1 ? "#" : y === 3 && x > 12 && x < 22 ? "h" : "c";
}).join("")), { "#": "#000", c: colour, h: "#ffffffb0" });

/** a little pond with a grassy edge, a lily pad and some reeds */
export const POND = { w: 76, h: 42 };
export function pond() {
    const { w, h } = POND, cy = 25;
    const far = (x: number, y: number, edge: number) => ((x - w / 2 + .5) / (w / 2 - edge)) ** 2 + ((y - cy + .5) / (16.5 - edge)) ** 2;
    const reed = (x: number, y: number) => [[62, 6], [66, 2], [70, 9]].map(([rx, top]) => x === rx && y >= top + 7 && y < 24 ? "E" : Math.abs(x - rx) <= 1 && y >= top && y < top + 7 ? "n" : "").find(Boolean);
    const lily = (x: number, y: number) => ((x - 54) / 6) ** 2 + ((y - 32) / 3) ** 2 <= 1 && !(x > 54 && y === 31) ? (y < 31 ? "e" : "E") : "";
    const rows = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => reed(x, y) || (far(x, y, 0) > 1 ? "." : far(x, y, 1) > 1 ? "#" : far(x, y, 3) > 1 ? (x * 7 + y * 3) % 5 ? "e" : "E" : far(x, y, 4) > 1 ? "1"
        : lily(x, y) || (y % 5 === 1 && (x + y * 7) % 19 < 5 ? "4" : y < 21 ? "2" : "3"))).join(""));
    return picture(rows, { ...COLOURS, E: "#3d8a44", 1: "#245c94", 2: "#3f8fd0", 3: "#58ade6", 4: "#a8e0fb" });
}
/** from the shop: what can be at a pond, and where (from its top left). The place in this list goes to friends, so only ever add new ones at the end */
export const DECOS: Record<string, [x: number, y: number, art: string[]][]> = {
    lotus: [[17, 33, ["......#......", "...#.#p#.#...", "..#p#ppp#p#..", "..#pp#p#pp#..", "...#ppypp#...", ".eeee###eeee.", "..EEEEEEEEE.."]]],
    ducks: [[13, 13, DUCK], [27, 17, [".###....", "#yky#.#.", "ffyy##y#", ".#yyyyy#", "..#####."]], [36, 14, [".###....", "#yky#.#.", "ffyy##y#", ".#yyyyy#", "..#####."]]],
    gnome: [[33, -9, ["....##.....", "...#rr#....", "...#rr#....", "..#rrrr#...", "..#rrrr#...", ".#rrrrrr#..", ".########..", ".#dkddkd#..", ".#oddddo#..", "#oooooooo#.", ".#oooooo#..", "#b#oooo#b#.", "#bb#oo#bb#.", "#bbb##bbb#.", ".#bbbbbb#..", ".#kk##kk#..", ".###..###.."]]],
    koi: [[44, 31, ["..####..##", ".#foof##f#", "#kooffoof#", ".#fofo##f#", "..####..##"]]],
    lanterns: [[-1, 27, ["....#....", "...#g#...", "..#ggg#..", ".#ggggg#.", "#########", ".#yyyyy#.", ".#yofoy#.", ".#yyyyy#.", ".#######.", "...#g#...", "...#g#...", "..#ggg#..", ".#######."]], [68, 27, ["....#....", "...#g#...", "..#ggg#..", ".#ggggg#.", "#########", ".#yyyyy#.", ".#yofoy#.", ".#yyyyy#.", ".#######.", "...#g#...", "...#g#...", "..#ggg#..", ".#######."]]],
};
Object.assign(DECOS, {
    boat: [[49, 17, ["......#......", ".....#o#.....", "....#oow#....", "...#ooow#....", "#############", ".#ooooooww#..", "..#oooow##...", "...######...."]]],
    flamingo: [[9, -6, ["...####...", "..#pppp#..", "..#p##p#..", ".#kp##p#..", ".##.#pp#..", "...#pp#...", "..#pp####.", "..#ppppPp#".replace("P", "r"), "..#pppppp#", "...#pppp#.", "....####..", ".....n....", ".....n....", ".....n....", "....nn...."]]],
    swan: [[13, 15, ["..###........", ".#ooo#.......", "f#o#o#.......", "ff##o#...###.", "...#o#.##oo#.", "..#oo##ooow#.", "..#ooooooow#.", "..#oowwwoo#..", "...#######..."]]],
    campfire: [[31, 36, ["....#....", "...#f#...", "..#fyf#..", ".#ffyff#.", ".#fyoyf#.", ".#ryoyr#.", "#nnnnnnn#", "##n###n##"]]],
    bonsai: [[50, -6, ["....#####....", "..##eeeEE##..", ".#eeeeeeEEE#.", ".#EeeeEEEE#..", "..##En##n###.", "...##nn#eeE#.", ".#ee#nn##EE#.", "..###nn#.##..", "....#nn#.....", "..#########..", "..#rrrrrrr#..", "...#rrrrr#...", "...#######..."]]],
    fireflies: [[4, -4, [".y.", "yoy", ".y."]], [22, 4, [".y.", "yoy", ".y."]], [46, -7, [".y.", "yoy", ".y."]], [66, 3, [".y.", "yoy", ".y."]], [74, 15, [".y.", "yoy", ".y."]], [-3, 14, [".y.", "yoy", ".y."]]],
    goldcat: [[21, -10, ["#.....#...", "##...##...", "#y###y#...", "#yyyyd#...", "#k#yk#d#..", "#yyrydd#..", ".#yyyd###.", ".#yyyydd#.", "#yyoyydd#.", "#yyoyyddd#", "#yyyyyddd#", "#y#yy#ddd#", "##########", "#aaaaaaaA#", "##########"]]],
    // these float instead of the red and white one, and only one at a time
    bobduck: [[0, 0, ["..###...", ".#yyy#..", "ff#yy#.#", ".#yyy##y", "#yyyyyy#", "#yddyyy#", ".######."]]],
    bobheart: [[0, 0, [".##.##.", "#pr#rr#", "#prrrr#", "#rrrrr#", ".#rrr#.", "..#r#..", "...#..."]]],
    bobstar: [[0, 0, ["....#....", "...#y#...", "####y####", "#yyoyyyy#", ".#yyyyy#.", ".#yy#yy#.", ".##...##."]]],
    bobmoon: [[0, 0, ["..###..", ".#dd#..", "#dd#...", "#dd#..#", "#ddd##d", ".#dddd#", "..####."]]],
    bobfedora: [[0, 0, ["..##.##..", "..#kkk#..", "..#rrr#..", "#########", "#kkkkkkk#", ".#######."]]],
} satisfies typeof DECOS);
export const isBobber = (name: string) => name.startsWith("bob");
/** the numbers for friends: "deco" and then which ones. Nothing there = the usual pond */
export const decoSeed = (names: string[]) => `deco${Object.keys(DECOS).reduce((n, name, i) => n + (names.includes(name) ? 2 ** i : 0), 0).toString(36)}`;
export function readDecos(seed: unknown) {
    const m = typeof seed === "string" && /^deco([0-9a-z]{1,4})$/.exec(seed), n = m ? parseInt(m[1], 36) : 0;
    return Object.keys(DECOS).filter((_, i) => n >> i & 1);
}
/** a picture of it, for the shop */
export const deco = (name: string) => picture(DECOS[name][0][2]);
export const decoBits = (name: string) => DECOS[name].map(([x, y, art]) => ({ x, y, el: picture(art) }));
export const coin = () => picture(["..####..", ".#yyyy#.", "#yoyyyd#", "#yoyddy#", "#yyyddy#", "#yyyyyd#", ".#dddd#.", "..####.."], { ...COLOURS, d: "#e09a1a" });

/** the fishing rod, up from its paws and over the water, with the line hanging down */
export function rod() {
    const rows = Array.from({ length: 40 }, () => Array(46).fill("."));
    for (let i = 0; i < 24; i++) { const x = i, y = 26 - i; rows[y][x] = "n"; rows[y + 1][x] = "#"; }
    for (let i = 0; i < 28; i++) rows[3 + i][23 + Math.round(19 * Math.sqrt(i / 27))] = "w";
    return picture(rows.map(x => x.join("")));
}
export const bobber = () => picture(["..###..", ".#rrr#.", "#rorrr#", "#rrrrr#", "#ooooo#", ".#ooo#.", "..###.."]);

/** a blanket fort: a quilt over a doorway (wider for friends), pillows at the sides, and fairy lights on top in two sets that blink in turns */
export function fort(slots = 1) {
    const W = 44 + 16 * (slots - 1), H = 38, top = 4, door = 22 + 16 * (slots - 1), d0 = (W - door) / 2, dt = 13;
    const round = (x: number, y: number, x0: number, y0: number, w: number, r: number) =>
        y >= y0 + r || x >= x0 + r && x < x0 + w - r || Math.hypot(x - (x < x0 + r ? x0 + r : x0 + w - r) + .5, y - y0 - r + .5) <= r;
    const blanket = (x: number, y: number) => x >= 0 && x < W && y >= top && y < H && round(x, y, 0, top, W, 8);
    const doorway = (x: number, y: number) => x >= d0 && x < d0 + door && y >= dt && y < H && round(x, y, d0, dt, door, 6);
    const solid = (x: number, y: number) => blanket(x, y) && !doorway(x, y);
    const pillow = (x: number, y: number) => {
        for (const x0 of [0, W - 11]) if (x >= x0 && x < x0 + 11 && y >= H - 8 && y < H && round(x, y, x0, H - 8, 11, 3)) return x === x0 || x === x0 + 10 || y === H - 1 || !round(x, y - 1, x0, H - 8, 11, 3) ? "#" : x0 ? "b" : "y";
    };
    const wire = (x: number) => top + 2 + Math.round(1.6 * Math.sin(Math.PI * ((x - 3) % 12) / 12));
    const grid = (f: (x: number, y: number) => string) => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => f(x, y)).join(""));
    const front = grid((x, y) => pillow(x, y) ?? (!solid(x, y) ? "." : !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1) ? "#"
        : x > 2 && x < W - 3 && y === wire(x) ? "K" : (x + 1) % 6 === 0 || (y - top) % 6 === 0 ? "s" : ((x + 1) / 6 + (y - top) / 6 | 0) % 2 ? "p" : "l"));
    const bulbs = (odd: boolean) => grid((x, y) => {
        const n = Math.round((x - 4) / 5);
        if (x < 4 || x > W - 5 || (x - 4) % 5 || n % 2 !== +odd) return ".";
        const at = wire(x) + 1;
        return y === at || y === at + 1 ? "ryeb"[n % 4] : ".";
    });
    const back = grid((x, y) => !blanket(x, y) ? "." : !blanket(x - 1, y) || !blanket(x + 1, y) || !blanket(x, y - 1) ? "#" : "k");
    const colours = { ...COLOURS, p: "#ffb3d1", l: "#cdb8ff", s: "#f6e6ff", K: "#2f6b45", k: "#3a2a4f", y: "#ffe08a", b: "#9fd8ff" };
    return { front: picture(front, colours), back: picture(back, colours), lights: [picture(bulbs(false)), picture(bulbs(true))] };
}
export const raindrop = () => picture(["b", "b", "l"], { b: "#4aa8ff", l: "#a8dcff" });
export const splash = () => picture(["b...b", ".b.b."], { b: "#7cc0ff" });
/** with a little face: grumpy while it rains, happy after */
export const rainCloud = (width: number, happy: boolean) => {
    const puffs = Array.from({ length: Math.ceil(width / 9) }, (_, i, all = Math.ceil(width / 9)) => [8 + i * (width - 16) / (all - 1), 11 - i % 2 * 3.5, i % 2 ? 7.5 : 6.5]);
    const inside = (x: number, y: number) => y < 18 && puffs.some(([px, py, size]) => Math.hypot(x - px, y - py) < size) || y > 11 && y < 18 && x > 4 && x < width - 5;
    const rows = Array.from({ length: 20 }, (_, y) => Array.from({ length: width }, (_, x): string => !inside(x, y) ? "." : !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1) ? "#" : y > 14 ? "s" : "o"));
    const m = Math.floor(width / 2);
    const face = happy ? ["..#.....#..", ".#.#...#.#.", "pp..#.#..pp", ".....#....."] : [".##.....##.", "..#.....#..", "....###....", "...#...#..."];
    face.forEach((row, y) => [...row].forEach((c, x) => { if (c !== ".") rows[9 + y][m - 5 + x] = c; }));
    return picture(rows.map(row => row.join("")), { "#": "#000", p: "#ff9ecb", ...happy ? { o: "#fff", s: "#dbe6f5" } : { o: "#a3abb8", s: "#7f8796" } });
};
/** pole: how far from the middle the stick is */
export const umbrella = (width: number, pole: number) => {
    const m = (width - 1) / 2, stick = Math.round(m + pole), tall = 13;
    const inside = (x: number, y: number) => y >= 2 && y < tall + 2 && ((x - m) / (m + .5)) ** 2 + ((y - tall - 2) / tall) ** 2 < 1 && (y < tall || Math.abs(Math.sin((x + .5) / width * Math.PI * Math.round(width / 11))) > .45 * (y - tall + 1));
    return picture(Array.from({ length: 42 }, (_, y) => Array.from({ length: width }, (_, x) => {
        if (inside(x, y)) return !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1) ? "#" : Math.floor((x - m) / (1.2 + y / tall * width / 14) + 100.5) % 2 ? "o" : "p";
        if (y < 2 && Math.abs(x - m) < 1) return "#";
        if (y > 10 && y < 40 && x === stick) return "n";
        if (y > 37 && (y === 41 ? x > stick && x < stick + 3 : y === 40 ? x === stick || x === stick + 3 : y === 39 && x === stick + 3)) return "n";
        return ".";
    }).join("")));
};
export const rainbow = () => picture(Array.from({ length: 34 }, (_, y) => Array.from({ length: 68 }, (_, x) => "roygbv"[Math.floor((33.5 - Math.hypot(x - 33.5, y - 33.5)) / 2)] ?? ".").join("")),
    { r: "#ff7b7b", o: "#ffb55c", y: "#ffe55c", g: "#86e08f", b: "#7cc0ff", v: "#c19bff" });
export const bomb = () => picture(["......yr..", ".....n.y..", "....n.....", "..####....", ".#kkkk#...", "#kwkkkk#..", "#kwkkkk#..", "#kkkkkk#..", ".#kkkk#...", "..####...."]);
/** plump, with a frilly edge and a heart on it */
export const pillow = () => picture([
    ".##...........##.", "#pp###########pp#", "#pwwwwwwwwwwwwsp#", ".#woooohohoooos#.", ".#wooohhhhhooos#.", ".#wooohhhhhooos#.", ".#woooohhhoooos#.", ".#wooooohooooos#.", "#psssssssssssssp#", "#pp###########pp#", ".##...........##.",
], { "#": "#000", w: "#ffffff", o: "#fdeef6", s: "#e3bfd8", p: "#ff9ecb", h: "#ff6f9f" });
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
        if (hole) {
            // a soft cushion, darker under the back edge, with little stitches
            if (!inside(x, y, 37, 7, 13)) return "#";
            return !inside(x, y, 37, 7, 15) ? "s" : !inside(x, y, 34, 5.5, 13.6) && inside(x, y, 35.5, 6.2, 13.6) && x % 3 ? "e" : (x + y * 3) % 17 === 0 ? "w" : "c";
        }
        if (inside(x, y, 39, 9, 13)) return "#";
        const paw = ["x.x.x", ".....", ".xxx.", "xxxxx", ".x.x."][y - 25]?.[x - 43] === "x";
        // the edge is stuffed: it's bright on top, dark at the bottom, and has folds
        return paw ? "c" : y > 29 ? "D" : x % 12 < 1 && y > 22 && (x < 40 || x > 50) ? "D" : x % 12 === 1 && y > 21 ? "l" : y > 26 ? "d" : !inside(x, y, 42, 11.4, 14.6) && y < 14 || y > 21 && y < 24 ? "l" : "m";
    }).join(""));
    return picture(rows, { "#": "#000", c: "#fff1dc", w: "#fffaf0", s: "#dcc6a8", e: "#e8d2b2", l: "#a3b1f0", m: "#7f8fd9", d: "#6a7ac6", D: "#5262a8" });
}

// ---------- baking ----------
export const table = () => picture(["#".repeat(50), `#${"orrooo".repeat(8)}#`, `#${"rooorr".repeat(8)}#`, "#".repeat(50), ...Array.from({ length: 11 }, () => `..#nn#${".".repeat(38)}#nn#..`), `..####${".".repeat(38)}####..`]);
export const bowl = () => picture(["......##..##........", "....##oy##yo##......", "..##yyyyyyyyyy####..", ".#yydyyyyyydyyyyyy#.", "####################", "#bbbbbbbbbbbbbbbbbb#", "#boobbbbbbbbbbbbbNb#", ".#bobbbbbbbbbbbbNb#.", ".#bbbbbbbbbbbbbbNb#.", "..#bbbbbbbbbbbbNb#..", "...##bbbbbbbbbb##...", ".....##########....."]);
export const spoon = () => picture([".##.", "#nn#", "#nn#", ...Array.from({ length: 9 }, () => ".#n#"), ".###"]);
/** the cake glows inside */
export const oven = () => picture([
    "#".repeat(38), `#${"w".repeat(36)}#`, `#ww#r#ww#r#${"w".repeat(17)}#k#k#www#`.slice(0, 37).padEnd(37, "w") + "#", `#${"w".repeat(36)}#`, "#".repeat(38), `#ggg${"k".repeat(30)}ggg#`,
    ...Array.from({ length: 15 }, (_, y) => `#gg#${Array.from({ length: 30 }, (_, x) => y > 6 && y < 13 && x > 7 && x < 22 ? y === 7 ? "d" : "n" : y === 13 && x > 4 && x < 25 ? "k" : (x + y) % 9 === 0 ? "y" : "f").join("")}#gg#`),
    `#ggg${"k".repeat(30)}ggg#`, `#${"g".repeat(36)}#`, "#".repeat(38), "..###" + ".".repeat(28) + "###..",
]);
/** 0: burnt. 1: a cake! 2: the most beautiful one ever */
export function cake(how: number) {
    const w = 40, h = 38, rows = Array.from({ length: h }, () => Array<string>(w).fill("."));
    const put = (x: number, y: number, c: string) => { if (c !== "." && rows[y]?.[x]) rows[y][x] = c; };
    const layer = (wide: number, tall: number, bottom: number, body: string, icing: string) => {
        for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) {
            const edge = !y || y === tall - 1 || !x || x === wide - 1;
            put((w - wide) / 2 + x, bottom - tall + y, edge ? "#" : icing && y < 3 + (x % 6 < 3 ? 2 : 0) ? icing : (x * 3 + y * 5) % 13 === 0 && !icing ? "g" : body);
        }
    };
    const stamp = (art: string[], x: number, y: number) => art.forEach((row, dy) => [...row].forEach((c, dx) => put(x + dx, y + dy, c)));
    if (how === 0) { layer(26, 11, 36, "k", ""); layer(16, 5, 26, "k", ""); }
    else if (how === 1) { layer(28, 13, 36, "d", "o"); stamp(["...e.", "..e..", ".###.", "#rpr#", "#rrr#", ".###."], 18, 18); }
    else {
        layer(32, 12, 36, "d", "p"); layer(24, 10, 25, "d", "o"); layer(16, 8, 16, "d", "p");
        for (const x of [14, 19, 24]) stamp([".y.", ".f.", "#b#", "#o#", "#b#"], x - 1, 4);
        for (const x of [8, 15, 22, 29]) stamp(["r"], x, 32);
        for (const x of [12, 19, 26]) stamp(["b"], x, 22);
    }
    stamp([`.${"#".repeat(38)}.`, `..${"#".repeat(36)}..`], 0, 36);   // the plate
    for (let x = 3; x < 37; x++) put(x, 36, "w");
    return picture(rows.map(r => r.join("")));
}
/** what you can bake. The place in this list goes to friends, so only ever add new ones at the end */
export const DISHES = ["cake", "cookies", "pizza", "bread", "cupcakes", "gingerbread", "mooncake"];
/** the last one doesn't come out of the oven */
export const BAKED = DISHES.slice(0, 6);
const COOKIE = ["..#####..", ".#ddndd#.", "#dnddddn#", "#ddddndd#", "#dnddddd#", ".#ddndd#.", "..#####.."], ICED = ["..#####..", ".#ppbpp#.", "#pypppep#", "#pppyppb#", "#pbppppp#", ".#ppepp#.", "..#####.."];
const CUPCAKE = ["....###....", "....#r#....", "..##ppp##..", ".#pppwppp#.", "#ppwppppbp#", "#pppppwppp#", ".#########.", ".#bobobob#.", ".#bobobob#.", "..#bobob#..", "..#######.."], GINGER_MAN = ["...#####...", "..#nnnnn#..", "..#nonon#..", "..#nooon#..", ".###nnn###.", "#nnnnrnnnn#", "#onnnnnnno#", ".###nrn###.", "..#nnnnn#..", "..#nnrnn#..", ".#nnn#nnn#.", ".#nnn#nnn#.", ".#ooo#ooo#.", "..###.###.."];
/** something that came out of the oven, on a plate. how: 0 burnt, 1 good, 2 the best ever */
export function treat(dish: number, how: number) {
    const name = DISHES[dish] ?? "cake";
    if (name === "cake") return cake(how);
    const w = 40, h = 40, floor = h - 2, best = how === 2, rows = Array.from({ length: h }, () => Array<string>(w).fill("."));
    const put = (x: number, y: number, c: string) => { if (c !== "." && rows[y]?.[x]) rows[y][x] = c; };
    const stamp = (art: string[], x: number, bottom: number, swap: Record<string, string> = {}) => art.forEach((row, dy) => [...row].forEach((c, dx) => put(x + dx, bottom - art.length + dy, swap[c] ?? c)));
    /** a filled shape with an outline */
    const shape = (inside: (x: number, y: number) => boolean, colour: (x: number, y: number) => string) => {
        for (let y = 0; y < floor; y++) for (let x = 0; x < w; x++) if (inside(x, y))
            put(x, y, inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1) && y < floor - 1 ? colour(x, y) : "#");
    };
    const oval = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    if (name === "cookies") {
        for (const [x, up] of best ? [[2, 0], [15, 0], [28, 0], [8, 6], [21, 6], [15, 12]] : [[3, 0], [15, 0], [27, 0]]) stamp(best && (x + up) % 4 !== 3 ? ICED : COOKIE, x, floor - up);
    } else if (name === "cupcakes") {
        if (best) stamp(CUPCAKE, 14, floor - 11, { p: "y", w: "o", b: "r" });
        for (const [x, frosting] of best ? [[1, "p"], [14, "l"], [27, "t"]] as const : [[6, "p"], [22, "o"]] as const) stamp(CUPCAKE, x, floor, { p: frosting });
    } else if (name === "bread") {
        const loaf = (cx: number, cy: number, rx: number, ry: number) => shape((x, y) => oval(cx, cy, rx, ry)(x, y) && y <= cy + ry * .6, (x, y) => (x - Math.round(cy - y) + 60) % 8 < 2 && y < cy + 2 ? "d" : y > cy + 1 ? "n" : "D");
        if (best) loaf(19.5, floor - 17, 12, 7);
        loaf(19.5, floor - 6, best ? 18 : 15, 9);
    } else if (name === "pizza") {
        const cy = floor - 8, rx = best ? 19 : 16, ry = best ? 7.5 : 6.5, on = [[-10, -1], [-4, 3], [-2, -3], [4, 1], [9, -2], [11, 2]];
        shape((x, y) => oval(19.5, cy, rx, ry)(x, y) || oval(19.5, cy + 2, rx, ry)(x, y), (x, y) => !oval(19.5, cy, rx - 1, ry - 1)(x, y) ? "n" : !oval(19.5, cy, rx - 3, ry - 2)(x, y) ? "D"
            : on.some(([a, b]) => Math.abs(x - 19.5 - a) < 2.2 && Math.abs(y - cy - b) < 1.3) ? "r" : best && (x * 5 + y * 7) % 17 === 0 ? "e" : best && (x * 3 + y * 11) % 19 === 0 ? "o" : "y");
        if (best) for (const x of [12, 20, 28]) for (let i = 0; i < 7; i++) put(x + Math.round(Math.sin(i * 1.3)), cy - 11 - i, "w");   // steam
    } else if (name === "mooncake") {
        const one = (cx: number, cy: number) => shape((x, y) => oval(cx, cy, 11, 5)(x, y) || oval(cx, cy + 5, 11, 5)(x, y) || Math.abs(x - cx) < 11 && y >= cy && y <= cy + 5,
            (x, y) => !oval(cx, cy, 10, 4.2)(x, y) ? (x + 60) % 4 === 0 ? "n" : "D" : oval(cx, cy, 8, 3)(x, y) && !oval(cx, cy, 6.4, 2)(x, y) || Math.abs(x - cx) < 1.2 && Math.abs(y - cy) < 2 || Math.abs(y - cy) < .8 && Math.abs(x - cx) < 4 ? "n" : "d");
        one(19.5, floor - 11);
        if (best) one(19.5, floor - 20);
    } else if (best) {   // a whole gingerbread house
        const peak = 6, wall = (x: number, y: number) => y >= 18 && x >= 7 && x <= 32 || y >= peak + 4 && Math.abs(x - 19.5) <= (y - peak - 2) * 1.05 && y < 19;
        shape(wall, () => "n");
        for (let i = 0; i <= 17; i++) for (const side of [-1, 1]) {
            const x = Math.round(19.5 + side * (i + .5)), y = peak + Math.round(i * .9);
            for (let t = 0; t < 4; t++) put(x, y + t, t === 0 || t === 3 ? "#" : "o");
            if (i % 5 === 2) { put(x, y - 1, "#"); put(x, y, "reb"[i % 3]); put(x, y + 1, "reb"[i % 3]); }
        }
        stamp(["..####..", ".#rrrr#.", "#rrrrrr#", "#rrrrrr#", "#rrrrry#", "#rrrrrr#", "#rrrrrr#", "#rrrrrr#", "#rrrrrr#"], 16, floor);
        for (const x of [9, 26]) stamp(["ooooo", "oy#yo", "o###o", "oy#yo", "ooooo"], x, floor - 5);
        stamp([".#.#.", "#r#r#", "#rrr#", ".#r#.", "..#.."], 17, 24);
    } else for (const x of [7, 21]) stamp(GINGER_MAN, x, floor);
    if (how === 0) rows.forEach((row, y) => row.forEach((c, x) => { if (c !== "." && c !== "#") row[x] = (x * 3 + y * 5) % 13 === 0 ? "g" : "k"; }));
    for (let x = 1; x < w - 1; x++) { put(x, floor, x > 2 && x < w - 3 ? "w" : "#"); if (x > 1 && x < w - 2) put(x, floor + 1, "#"); }   // the plate
    return picture(rows.map(r => r.join("")));
}
/** for a pizza, before it's one */
export const dough = () => picture(["......########......", "...###dddddddd###...", ".##dddddddddddddd##.", "#ddddoddddddddddddd#", "#dddddddddddddodddd#", ".##dddddddddddddd##.", "...###dddddddd###...", "......########......"], { ...COLOURS, d: "#fbe7b8" });
/** smoke, or flour */
export const puff = (flour: boolean) => picture(["...####...", ".##oooo##.", "#oooooooo#", "#oooooooo#", "#ooooowww#", ".##wwww##.", "...####..."], { "#": flour ? "#cfc6ba" : "#3a3a40", o: flour ? "#fffdf6" : "#77777f", w: flour ? "#eee6d8" : "#5b5b62" });
/** seen from the side, flying to the right */
export const paperPlane = () => picture(["##..............", "#o###...........", ".#ooo###........", ".#wooooo###.....", "..#wwoooooo###..", "...#gwwwwwwwww##", "..#wg########...", ".#www#..........", ".####..........."]);

/** a flag in a hole */
export const golfHole = () => picture(["......##........", "......#rr##.....", "......#rrrr##...", "......#rrrrrr#..", "......#rrrr##...", "......#rr##.....", "......##........", "......#.........", "......#.........", "......#.........", "......#.........", "......#.........", "......#.........", "...###g####.....", ".##kkkkkkkk##...", ".##kkkkkkkk##...", "...########....."]);

// ---------- revenge ----------
const BULBS = ["#ff4d6d", "#ffd23f", "#4aa8ff", "#8be37c", "#ff9ecb"];
export const lightBulb = (n: number) => picture([".##.", "#xo#", "#xx#", ".##."], { ...COLOURS, x: BULBS[n % BULBS.length] });
/** a small tree, for tying someone to when there's no Christmas tree on your screen */
export function spareTree() {
    const w = 53, h = 58, m = 26, half = (y: number) => y < 9 ? -1 : y < 25 ? 3 + (y - 9) * .8 : y < 41 ? 8 + (y - 25) * .8 : 12 + (y - 41) * .85, leaf = (x: number, y: number) => y < h && Math.abs(x - m) <= half(y);
    const star = ["....#....", "...#y#...", "####y####", "#yyyoyyy#", ".#yyyyy#.", ".#yyyyy#.", "#yy###yy#", "###...###"];
    return picture(Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => {
        const s = star[y]?.[x - m + 4];
        if (s && s !== ".") return s;
        if (!leaf(x, y)) return ".";
        if (!leaf(x - 1, y) || !leaf(x + 1, y) || !leaf(x, y - 1) || !leaf(x, y + 1)) return "#";
        return half(y + 2) < half(y) ? "o" : x > m + 6 + y % 7 ? "S" : (x * 5 + y * 3) % 11 < 2 ? "L" : "M";
    }).join("")), { ...COLOURS, M: "#3f9b52", S: "#2c7a43", L: "#66c274" });
}
/** the string of lights around them and the tree. on: which half of them shines */
export function tieLights(on: number) {
    const w = 46, h = 25, dots = Array.from({ length: h }, () => Array<string>(w).fill("."));
    const put = (x: number, y: number, c: string) => { if (dots[y]?.[x]) dots[y][x] = c; };
    const sag = (x: number) => Math.round(Math.sin(x / (w - 1) * Math.PI) * 4);
    [2, 13].forEach((top, row) => {
        // a dark edge around it, so it shows on a green tree too
        for (let x = 1; x < w - 1; x++) { put(x, top + sag(x) - 1, "#"); put(x, top + sag(x) + 1, "#"); }
        for (let x = 0; x < w; x++) put(x, top + sag(x), x % (w - 1) ? "g" : "#");
        for (let n = 0; n < 7; n++) {
            const x = 2 + n * 6, y = top + sag(x) - 1, lit = (n + row) % 2 === on;
            ["####", "#bb#", "#bb#", "#bb#", "####"].forEach((r, dy) => [...r].forEach((c, dx) => put(x + dx, y + dy, c === "b" ? lit ? `${(n + row * 2) % BULBS.length}` : "k" : "#")));
            if (lit) put(x + 1, y + 1, "o");
        }
    });
    return picture(dots.map(r => r.join("")), { ...COLOURS, g: "#e8d9a0", ...Object.fromEntries(BULBS.map((c, n) => [n, c])) });
}

/** for drawing on someone's face */
export const pencil = () => picture(["##.........", "#kk##......", ".#kdd##....", ".#dyyyy##..", "..#yyyyyy##", "...##yyyypp", ".....##yppp", ".......##p#"]);
/** from a claw machine. The cable goes all the way up */
export function clawArt(open: boolean) {
    const top = Array.from({ length: 900 }, () => ".......#gk#......."), body = ["......######......", ".....#rrrrrr#.....", ".....#rrrrrr#.....", "......######......"];
    const legs = open ? ["....#g#..#g#......", "...#g#....#g#.....", "..#g#......#g#....", ".#g#........#g#...", ".#g#........#g#...", "..#g#......#g#....", "...##......##....."].map(r => `.${r.slice(0, 17)}`)
        : ["......#g##g#......", ".....#g#..#g#.....", "....#g#....#g#....", "....#g#....#g#....", ".....#g#..#g#.....", "......#g##g#......", ".......####......."];
    return picture([...top, ...body, ...legs]);
}
