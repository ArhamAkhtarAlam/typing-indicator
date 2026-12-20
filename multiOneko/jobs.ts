/*
 * What the ones on two legs do when they're bored: it goes with their outfit.
 * Like cats.ts: no Discord or Vencord code in here.
 */
import { COLOURS, picture } from "./things";

type Spot = [x: number, y: number, turn?: number, opacity?: number, scale?: number] | undefined;   // where a prop is in the 32x32 picture. Nowhere = hidden
export interface Frame { sprite?: [name: string, frame: number]; icon?: "love" | "laugh" | "cry" | "angry" | "music" | "confused" | "dots" | "bulb" | "shock" | "sparkle" | "sleepy"; hop?: number; hearts?: number; props?: Record<string, Spot>; hands?: [number, number][]; }
/** 10 steps a second. luck: the same number for everyone who sees it */
export interface Job { steps: number; props: Record<string, () => HTMLCanvasElement>; pose(i: number, luck: number): Frame; }

const art = (rows: string[], colours: Record<string, string> = {}) => () => picture(rows, { ...COLOURS, ...colours });
const wave = (i: number, length: number, much: number) => Math.sin(i / length * Math.PI * 2) * much;
const hop = (i: number, length = 6, much = 5) => Math.abs(Math.sin(i / length * Math.PI)) * much;
const LEFT_UP: [string, number] = ["scratchWallS", 0], RIGHT_UP: [string, number] = ["scratchWallS", 1];
/** floats away from (x, y), again every `every` steps */
const drift = (i: number, every: number, x: number, y: number, dx: number, dy: number): Spot => {
    const t = (i % every + every) % every / every;
    return i < 0 ? undefined : [x + dx * t, y + dy * t, 0, 1 - t * t];
};
const STAR = art(["..#..", ".#y#.", "#yoy#", ".#y#.", "..#.."]);
const PUFF = art(["..##..", ".#ow#.", "#oowg#", ".####."]);
const PETAL = art([".pp", "ppp", "pp."]);

const sweep: Job = {
    steps: 92,
    props: {
        broom: art([...Array(13).fill("...#n#..."), "..#rrr#..", ".#yyyyy#.", ".#yfyfy#.", "#yyfyfyy#", "#yfyyyfy#", "#########"]),
        puff: PUFF, puff2: PUFF, star: STAR, star2: STAR,
    },
    pose(i) {
        if (i >= 74) return { icon: "sparkle", hop: hop(i - 74), props: { broom: [22, 8], star: [1, 18, 0, i % 6 < 3 ? 1 : 0], star2: [29, 5, 0, i % 6 < 3 ? 0 : 1] }, hands: [[21, 20]] };
        const s = wave(i, 14, 1);
        return { sprite: [i % 28 < 3 ? "tired" : "idle", 0], icon: i > 4 && i < 60 ? "music" : undefined, props: { broom: [21 + s * 3, 9 - Math.abs(s), -s * 16], puff: drift(i - 3, 14, 27, 25, 11, -6), puff2: drift(i - 10, 14, 25, 26, 7, -3) }, hands: [[20 + Math.round(s), 18]] };
    },
};
const tea: Job = {
    steps: 90,
    props: {
        tray: art([".....###........", "....#ooo#.......", "..###rrr##......", ".#o#ooooo#.####.", ".#o#ooooo#.#oo##", "..###ooo##.#oo#.", "################", "#wwwwwwwwwwwwww#", ".##############."]),
        steam: art([".o", "o.", ".o"]), steam2: art(["o.", ".o", "o."]), star: STAR,
    },
    pose(i) {
        const steam = (x: number, y: number) => ({ steam: drift(i, 12, x + 5, y - 4, 0, -5), steam2: drift(i + 6, 12, x + 12, y - 1, 1, -5) });
        if (i < 46) { const y = 5 + Math.round(wave(i, 10, 1)); return { sprite: LEFT_UP, hop: hop(i, 5, 1.5), icon: i > 5 ? "music" : undefined, props: { tray: [-7, y], ...steam(-7, y) } }; }
        if (i < 52) return { props: { tray: [-7 + (i - 46) * 2.5, 5 + (i - 46) * 2.4] } };
        return { sprite: [i < 60 ? "tired" : "idle", 0], icon: i < 60 ? undefined : "love", hearts: i === 62 ? 2 : 0, props: { tray: [8, 19], ...steam(8, 19) }, hands: [[6, 24], [22, 24]] };   // here you go
    },
};
const game: Job = {
    steps: 100,
    props: { game: art([".#############.", "#bb#########rr#", "#bo#eeeeeee#yr#", "#ob#eebeeee#ry#", "#bo#eeeeefe#rr#", "#bb#nnnnnnn#rr#", "#bb#########rr#", ".#############."]), star: STAR, star2: STAR },
    pose(i, luck) {
        const won = luck % 3 > 0, at: Spot = [8.5, 19 + (i % 5 < 2 ? 0 : 1), wave(i, 22, 7)];
        if (i < 74) return { sprite: [i % 30 < 2 ? "tired" : "idle", 0], icon: i > 48 ? "shock" : undefined, props: { game: at }, hands: [[7, 22 + i % 2], [21, 23 - i % 2]] };
        if (won) return { sprite: i < 90 ? RIGHT_UP : ["idle", 0], icon: "sparkle", hop: hop(i), props: { game: [8.5, 19], star: [1, 6, 0, i % 6 < 3 ? 1 : 0], star2: [28, 3, 0, i % 6 < 3 ? 0 : 1] } };
        return { sprite: ["tired", 0], icon: i < 88 ? "angry" : "cry", props: { game: [8.5 + (i < 88 ? i % 2 * 2 - 1 : 0), 20] }, hands: [[7, 23], [21, 23]] };
    },
};
const fan: Job = {
    steps: 90,
    props: {
        fan: art([".....#####.....", "...##rrorr##...", ".##orrrorrro##.", "#rroorrorroorr#", "#yrrroorooryyy#", ".#yyyrrorryyy#.", "..##yyroryy##..", "....##yoy##....", "......#n#......", ".......n......."]),
        petal: PETAL, petal2: PETAL, petal3: PETAL,
    },
    pose: i => ({
        sprite: i % 40 < 12 ? ["tired", 0] : RIGHT_UP, icon: i > 60 ? "love" : undefined, hands: i % 40 < 12 ? [[21, 18]] : [],
        props: { fan: [i % 40 < 12 ? 16 : 19, i % 40 < 12 ? 10 : 5, wave(i, 7, 14)], petal: drift(i, 30, 34, -6, -34, 34), petal2: drift(i - 11, 30, 40, 2, -44, 22), petal3: drift(i - 20, 30, 22, -9, -26, 38) },
    }),
};
const bless: Job = {
    steps: 84,
    props: { wand: art([".....##.....", "....#nn#....", ".####nn####.", "#ooo#nn#ooo#", "#oow#nn#woo#", ".####nn####.", "..#oo##oo#..", ".#oow#.#woo#", "#oow#nn#woo#", ".##.#nn#.##.", "....#nn#....", "....#nn#....", "....#nn#....", ".....##....."]), star: STAR, star2: STAR, star3: STAR },
    pose: i => ({
        sprite: i < 64 ? RIGHT_UP : ["tired", 0], icon: i > 66 ? "sparkle" : undefined, hop: i < 64 ? hop(i, 8, 2) : 0, hands: i < 64 ? [] : [[20, 21]],
        props: {
            wand: i < 64 ? [17, 1, wave(i, 12, 32)] : [15, 12],
            star: [13 + Math.cos(i / 6) * 19, 12 + Math.sin(i / 6) * 13, 0, i % 4 < 3 ? 1 : 0], star2: [13 + Math.cos(i / 6 + 2.1) * 19, 12 + Math.sin(i / 6 + 2.1) * 13, 0, (i + 1) % 4 < 3 ? 1 : 0], star3: [13 + Math.cos(i / 6 + 4.2) * 19, 12 + Math.sin(i / 6 + 4.2) * 13, 0, (i + 2) % 4 < 3 ? 1 : 0],
        },
    }),
};
const ball = (c: string) => art([".###.", `#o${c}${c}#`, `#${c}${c}${c}#`, `#${c}${c}${c}#`, ".###."]);
const juggle: Job = {
    steps: 100,
    props: { red: ball("r"), blue: ball("b"), green: ball("e") },
    pose(i, luck) {
        const fly = (n: number): Spot => {   // from one hand, over the head, to the other
            const t = (i + n * 8) % 24 / 24, back = t < .6, u = back ? t / .6 : (t - .6) / .4;
            return back ? [5 + 17 * u, 20 - 4 * 27 * u * (1 - u)] : [22 - 17 * u, 20 + 4 * u * (1 - u)];
        };
        const hands: [number, number][] = [[6, 23 - (i % 8 < 3 ? 1 : 0)], [22, 23 - (i % 8 < 3 ? 0 : 1)]];
        if (i < 72) return { icon: i > 30 && i < 60 ? "music" : undefined, props: { red: fly(0), blue: fly(1), green: fly(2) }, hands };
        if (luck % 2) return { sprite: ["idle", 0], icon: "sparkle", hop: hop(i - 72), props: { red: [5, 19], blue: [13.5, 19], green: [22, 19] } };
        const t = i - 72, roll = Math.min(1, t / 10);   // one lands on its head
        return { sprite: [t < 14 ? "tired" : "idle", 0], icon: t < 10 ? "shock" : "laugh", props: { red: [13.5 + 14 * roll, t < 4 ? 2 : 2 + 23 * roll * roll], blue: [2 - 4 * roll, 25], green: [27 + 5 * roll, 25] } };
    },
};
const garden: Job = {
    steps: 110,
    props: {
        can: art(["......####....", ".....#....#...", "##..########..", "#b#.#obbbbb#..", ".#b##bbbbbb##.", "..#bbbbbbbb#.#", "...##bbbbbb##.", "....#bbbbbb#..", "....########.."]),
        drop: art(["b", "b"]), drop2: art(["b", "b"]), drop3: art(["b", "b"]),
        seed: art([".#####.", "#nnnnn#", "#######"]), sprout: art(["e...e", "#e.e#", ".#e#.", "..e..", "..e..", ".###."]),
        bud: art(["..#..", ".#p#.", "#ppp#", ".#e#.", "..e.e", "e.ee.", ".ee..", "..e..", "..e.."]),
        bloom: art(["...###...", ".##pp##..", "#pp#pp#p#", "#ppyyypp#", ".#pyoyp#.", "#ppyyypp#", "#pp#pp#p#", ".##pp##..", "...#e#...", "e...e...e", ".ee.e.ee.", "...eee...", "....e....", "....e...."]),
    },
    pose(i) {
        const rain = i > 10 && i < 70, grown = i < 30 ? { sprout: undefined } : i < 50 ? { sprout: [-5, 22] as Spot } : i < 72 ? { bud: [-5, 19] as Spot } : { bloom: [-7, 14, wave(i, 16, 4)] as Spot };
        return {
            sprite: [i % 34 < 3 ? "tired" : "idle", 0], icon: i > 76 ? "love" : undefined, hop: i > 76 && i < 96 ? hop(i - 76) : 0, hearts: i === 78 ? 2 : 0,
            props: { seed: [-6, 26], ...grown, can: i > 74 ? undefined : [3, 14, rain ? -18 + wave(i, 10, 3) : 0], ...(rain ? { drop: drift(i, 6, 1, 18, -3, 8), drop2: drift(i + 2, 6, 0, 18, -1, 8), drop3: drift(i + 4, 6, -1, 18, -4, 8) } : {}) },
            hands: i > 74 ? [] : [[11, 18]],
        };
    },
};
const read: Job = {
    steps: 130,
    props: {
        glasses: art([".####.####.", "#....#....#", "#....#....#", "#....#....#", ".####.####."], { "#": "#3a2a52" }),
        book: art([".######.######.", "#oooooo#oooooo#", "#okkkoo#okkkko#", "#oooooo#oooooo#", "#okkkko#okkkoo#", "#oooooo#oooooo#", "#ukkkuu#uuuuuu#", "###############"]),
        page: art(["######", "#oooo#", "#okko#", "#oooo#", "#okko#", "#oooo#", "######"]),
    },
    pose(i, luck) {
        const turn = i % 36, t = (turn - 26) / 9;
        return {
            sprite: [i % 36 < 3 ? "tired" : "idle", 0], icon: i > 30 && i < 48 ? "dots" : i > 62 && i < 82 ? "bulb" : i > 100 ? (["laugh", "cry", "love"] as const)[luck % 3] : undefined,
            props: { glasses: [10.5, 11], book: [8.5, 20], page: t > 0 && t < 1 ? [16 - 8 * t, 20 - Math.sin(t * Math.PI) * 3, 0, 1, 1] : undefined },
            hands: [[6, 24], [22, 24]],
        };
    },
};
const bubble = (n: number) => art(n ? ["..###..", ".#...#.", "#.o...#", "#.....#", "#.....#", ".#...#.", "..###.."] : [".##.", "#o.#", "#..#", ".##."], { "#": "#8fdcff" });
const bubbles: Job = {
    steps: 100,
    props: { wand: art([".rr.", "r..r", "r..r", ".rr.", ".rr.", ".rr."]), big: bubble(1), small: bubble(0), big2: bubble(1), small2: bubble(0), big3: bubble(1) },
    pose(i) {
        const rise = (from: number, dx: number, up: number): Spot => {
            const t = (i - from) / 34;
            return t < 0 || t > 1 ? undefined : [21 + dx * t + wave(i + from, 12, 1.5), 13 - up * t, 0, t > .94 ? .3 : 1, Math.min(1, .3 + t * 4)];
        };
        return {
            sprite: [[4, 5, 24, 25, 48, 49].includes(i) ? "tired" : "idle", 0], icon: i > 72 ? "love" : undefined, hop: i > 72 && i < 90 ? hop(i - 72) : 0,
            props: { wand: i < 66 ? [18, 14] : undefined, big: rise(6, 10, 26), small: rise(14, 4, 30), big2: rise(27, 17, 18), small2: rise(36, 12, 30), big3: rise(52, 6, 27) }, hands: i < 66 ? [[18, 19]] : [],
        };
    },
};
const FIRE = (flip: boolean) => ["......#......", ".....#r#.....", "....#rf#.#...", "..#.#rfr##...", ".#r##fyfrr#..", ".#rfrfyyfr#..", ".#rfyyoyyf#..", "..#fyoooy#...", ".##nn##nn##..", "#nn##nn##nn#.", ".##..##..##.."].map((row, y) => flip && y < 8 ? [...row].reverse().join("") : row);
const marshmallow = (c: string) => art([".###.", `#${c}${c}o#`, `#${c}${c}${c}#`, ".###."], { h: "#d9a066", s: "#3a2c28" });
const camp: Job = {
    steps: 120,
    props: { fire: art(FIRE(false)), fire2: art(FIRE(true)), stick: art(["#".repeat(13), "#" + "n".repeat(11) + "#", "#".repeat(13)]), white: marshmallow("o"), done: marshmallow("h"), burnt: marshmallow("s"), puff: PUFF },
    pose(i, luck) {
        const burns = luck % 3 === 0, food = i < 45 ? "white" : i < 72 || !burns ? "done" : "burnt", eats = i > 88;
        return {
            sprite: [eats ? i % 6 < 3 ? "tired" : "idle" : i % 32 < 3 ? "tired" : "idle", 0], icon: i > 20 && i < 45 ? "music" : burns && i > 72 && i < 90 ? "shock" : eats ? burns ? "cry" : "love" : undefined, hearts: !burns && i === 94 ? 2 : 0,
            props: {
                [i % 6 < 3 ? "fire" : "fire2"]: [31, 18], stick: eats ? [18, 18, -62] : [20, 18 + wave(i, 20, .8), 0],
                [food]: !eats ? [32, 15 + wave(i, 20, .8)] : i < 104 ? [19, 10] : undefined, puff: food === "burnt" && !eats ? drift(i, 10, 32, 10, 3, -9) : undefined,
            },
            hands: [[19, 18 + (eats ? 2 : 0)]],
        };
    },
};
const battery = (n: number) => art(["...###...", ".###.###.", "#.......#", ...[3, 2, 1, 0].flatMap(k => n > k ? ["#.lllll.#", "#.lllll.#"] : ["#.......#", "#.......#"]), "#.......#", ".#######."].map(r => r.replace(/\./g, (_, x) => x > 0 && x < 8 ? "v" : ".")), { l: n === 1 ? "#ff5c5c" : "#4df3ff", v: "#171a26" });
const charge: Job = {
    steps: 90,
    props: { one: battery(1), two: battery(2), three: battery(3), full: battery(4), bolt: art(["..##", ".#y#", "#yy#", "#yyy#", ".#yy#", ".#y#.", ".##.."].map(r => r.padEnd(5, "."))) },
    pose(i) {
        const level = i < 18 ? "one" : i < 36 ? "two" : i < 54 ? "three" : "full";
        return { sprite: [i < 54 ? "tired" : "idle", 0], icon: i > 60 ? "sparkle" : undefined, hop: i > 60 && i < 80 ? hop(i - 60) : 0, props: { [level]: [29, 9 + wave(i, 24, 1), 0, level === "one" && i % 6 < 2 ? .4 : 1], bolt: i < 54 ? [31, 1, 0, i % 8 < 4 ? 1 : .2] : undefined } };
    },
};

export const JOBS: Record<string, Job[]> = { catgirl: [sweep, tea], catboy: [game], foxboy: [fan], foxgirl: [bless], dogboy: [juggle], doggirl: [garden], bunnyboy: [read], bunnygirl: [bubbles], furry: [camp], protogen: [charge] };
