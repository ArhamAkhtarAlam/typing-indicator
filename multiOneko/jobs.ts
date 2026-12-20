/*
 * What the ones on two legs do when they're bored: it goes with their outfit.
 * Like cats.ts: no Discord or Vencord code in here.
 */
import { COLOURS, picture } from "./things";

type Spot = [x: number, y: number, turn?: number, opacity?: number, scale?: number] | undefined;   // where a prop is in the 32x32 picture. Nowhere = hidden
export interface Frame { sprite?: [name: string, frame: number]; icon?: "love" | "laugh" | "cry" | "angry" | "music" | "confused" | "dots" | "bulb" | "shock" | "sparkle" | "sleepy" | "dizzy"; hop?: number; hearts?: number; props?: Record<string, Spot>; hands?: [number, number][]; flower?: boolean; soot?: boolean; }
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

const arc = (i: number, from: number, to: number, a: [number, number], b: [number, number], high: number): Spot => {
    const t = Math.min(1, Math.max(0, (i - from) / (to - from)));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * high * t * (1 - t)];
};
// the outfits that aren't anyone's own
const FROG = art([".##..##.", "#oG##oG#", "#G#GG#G#", "#GGGGGG#", "#G####G#", ".#GGGG#.", "########"]);
const BAT = art(["#.........#", "##.#...#.##", "#L###L###L#", "#LLLrLrLLL#", ".#LLLLLLL#.", "..#.###.#.."]);
const BUNNY = art([".##.##.", ".#o#o#.", ".#p#p#.", ".#ooo#.", "#o#o#o#", "#oopoo#", ".#####."]);
const CLOUD = art(["..###.##...", ".#ooo#oo##.", "#ooowooooo#", "#owooooowo#", ".#ooowooo#.", "..###.###.."]);
const WAND = art(["..y..", ".yoy.", "yyoyy", ".yyy.", ".#n#.", ".#n#.", ".#n#.", ".#n#.", ".###."]);
const spell: Job = {
    steps: 96, props: { wand: WAND, star: STAR, star2: STAR, star3: STAR, cloud: CLOUD, frog: FROG, bat: BAT, bunny: BUNNY },
    pose(i, luck) {
        const what = (["frog", "bunny", "bat"] as const)[luck % 3], t = i - 48, ring = (n: number): Spot => [30 + Math.cos(i / 4 + n) * (14 - i / 5), 18 + Math.sin(i / 4 + n) * (10 - i / 7), 0, i % 4 < 3 ? 1 : 0];
        return {
            sprite: i < 48 ? RIGHT_UP : ["idle", 0], hop: i < 48 ? hop(i, 8, 2) : t > 16 && what !== "frog" ? hop(i) : 0, icon: i > 8 && i < 40 ? "dots" : t < 8 ? undefined : what === "frog" ? "confused" : "sparkle",
            props: { wand: i < 48 ? [19, 0, 10 + wave(i, 10, 25)] : [20, 13, 20], ...(i < 48 ? { star: ring(0), star2: ring(2.1), star3: ring(4.2) } : {}), [what]: t > 3 ? [what === "bat" ? 26 + wave(i, 18, 3) : 28, what === "bat" ? 6 + wave(i, 7, 2) : 21 - hop(i, 8, 4)] : undefined, cloud: t >= 0 && t < 10 ? [26, 18, 0, 1 - t / 12, 1 + t / 16] : undefined },
            hands: i < 48 ? [] : [[20, 20]],
        };
    },
};
const SWORD = art(["..#..", ".#o#.", ".#oA#", ".#oA#", ".#oA#", ".#oA#", ".#oA#", ".#oA#", "#####", "#yyy#", ".#n#.", ".#n#.", "..#.."].map(r => r.slice(0, 5)));
const DUMMY = art(["...####...", "..#dddd#..", "..#d#d##..", "..#dddd#..", "####dd####", "#ddrrrrdd#", "####rr####", "..#drrd#..", "..#dddd#..", "...#nn#...", "...#nn#...", "..######.."]);
const spar: Job = {
    steps: 92, props: { dummy: DUMMY, sword: SWORD, star: STAR, star2: STAR },
    pose(i) {
        const t = i % 12, hit = i < 64 && t >= 5 && t < 8, down = i >= 60;
        return {
            sprite: i < 64 ? ["idle", 0] : RIGHT_UP, icon: i < 60 ? i > 12 && i < 40 ? "angry" : undefined : "sparkle", hop: i >= 66 ? hop(i) : hit ? 2 : 0,
            props: { dummy: down ? [34, 20 + Math.min(4, (i - 60) / 2), Math.min(90, (i - 60) * 11)] : [32, 16, hit ? 14 : wave(i, 6, t > 7 ? 5 : 0)], sword: i < 64 ? [21 + (hit ? 4 : 0), 9, t < 5 ? -20 + t * 4 : hit ? 70 : 10] : [19, -5], star: hit ? [32, 12] : undefined, star2: i >= 66 && i % 6 < 3 ? [2, 8] : undefined },
            hands: i < 64 ? [[21 + (hit ? 2 : 0), 19]] : [],
        };
    },
};
const PLANE = art(["##.........", "#o###......", ".#ooo###...", "..#wwwoo##.", ".#oooooo##.", "#o######...", "##........."]);
const paper: Job = {
    steps: 104, props: { sheet: art(["########", "#oooooo#", "#owwwwo#", "#oooooo#", "#owwwoo#", "#oooooo#", "########"]), half: art(["######", "#oooo#", "#owww#", "#oooo#", "######"]), plane: PLANE },
    pose(i) {
        const t = (i - 44) / 40, a = t * Math.PI * 2, flying = t >= 0 && t < 1;   // a big round, and back on its own head
        return {
            sprite: [i < 36 ? i % 12 < 2 ? "tired" : "idle" : i < 44 ? "idle" : t >= 1 && i < 92 ? "tired" : "idle", 0], icon: i < 36 ? "dots" : flying ? "music" : i < 94 ? "shock" : "laugh", hop: flying && t < .5 ? hop(i) : 0,
            props: { sheet: i < 18 ? [12, 19] : undefined, half: i >= 18 && i < 36 ? [13, 20] : undefined, plane: i < 36 ? undefined : i < 44 ? [17, 16, -15] : flying ? [10 + Math.sin(a) * 34, -2 - Math.sin(a / 2) * 18 + 18 * (1 - t) * (t < .15 ? 1 : 0), t < .5 ? -25 : 205 - t * 25] : [10, 1 + Math.min(2, (i - 84) / 3)] },
            hands: i < 44 ? [[10, 22], [i < 36 ? 19 : 18, 22]] : [],
        };
    },
};
const FLY = art(["w.w", "ow.", ".##", ".##"]);
const TONGUE = art(["#".repeat(16), "#" + "r".repeat(14) + "#", "#".repeat(16)]);
const snack: Job = {
    steps: 88, props: { tongue: TONGUE, fly: FLY, star: STAR },
    pose(i, luck) {
        const miss = luck % 3 === 0, buzz: Spot = [31 + wave(i, 13, 5), 9 + wave(i, 8, 4)], zap = i >= 46 && i < 54;
        return {
            sprite: [zap || i > 54 && i < 66 && !miss ? "tired" : "idle", 0], icon: i > 16 && i < 44 ? "dots" : i < 56 ? undefined : miss ? i < 72 ? "confused" : "angry" : "love", hop: !miss && i > 62 && i < 80 ? hop(i) : 0, hearts: !miss && i === 64 ? 1 : 0,
            props: { tongue: zap ? [17, 15, -12, 1, 1] : undefined, fly: i < 46 ? buzz : miss ? i < 54 ? [31, 2] : [13 + wave(i, 16, 13), -3 + wave(i, 8, 3)] : i < 50 ? [32, 12] : i < 54 ? [26, 14] : undefined, star: zap && i < 49 ? [32, 11] : undefined },
        };
    },
};
const TEDDY = art([".##...##.", "#nn###nn#", "#nnnnnnn#", ".#n#n#n#.", ".#ndddn#.", "..#####..", ".#nnrnn#.", "#n#nnn#n#", ".##nnn##.", "..##.##.."]);
const snooze: Job = {
    steps: 104, props: { teddy: TEDDY, bubble: bubble(1) },
    pose(i) {
        const off = i > 18 && i < 78, pop = i >= 78;
        return {
            sprite: [i < 8 || pop ? "idle" : i < 86 ? "tired" : "idle", 0], icon: i < 18 && i > 6 ? "sleepy" : pop && i < 92 ? "shock" : pop ? "love" : undefined, hop: pop && i < 84 ? 5 : off && i % 24 > 20 ? -1 : 0,
            props: { teddy: [11.5, 18 + (off ? Math.round(wave(i, 20, .6)) : 0)], bubble: off ? [17, 12, 0, 1, .5 + .45 * Math.abs(Math.sin(i / 20 * Math.PI))] : undefined }, hands: [[9, 23], [20, 23]],
        };
    },
};
const CHEST = ["..#############..", ".#nnnnnnnnnnnnn#.", "#nnnnnnnnnnnnnnn#", "#yyyyyyyyyyyyyyy#", "#################", "#nnnnnn#y#nnnnnn#", "#nnnnnn###nnnnnn#", "#nnnnnnnnnnnnnnn#", "#################"];
const CHEST_OPEN = ["..#############..", ".#kkkkkkkkkkkkk#.", "#yyyyyyyyyyyyyyy#", "#################", "#yoyyyfyyyoyyyfy#", "#################", "#nnnnnn#y#nnnnnn#", "#nnnnnn###nnnnnn#", "#nnnnnnnnnnnnnnn#", "#################"];
const COIN = art([".##.", "#oy#", "#yf#", ".##."]);
const loot: Job = {
    steps: 108, props: { glass: art(["....######", "####nn#bb#", "#yynnn#bb#", "####nn#bb#", "....######"]), chest: art(CHEST), open: art(CHEST_OPEN), coin: COIN, coin2: COIN, boot: art(["####..", "#nn#..", "#nn#..", "#nn###", "#nnnn#", "######"]), star: STAR },
    pose(i, luck) {
        const gold = luck % 3 > 0, t = i - 64, shake = i > 50 && t < 0 ? i % 2 : 0;
        return {
            sprite: i < 36 ? ["idle", 0] : [t > 0 && t < 6 ? "tired" : "idle", 0], icon: i > 6 && i < 34 ? "dots" : i >= 36 && i < 48 ? "shock" : t > 6 ? gold ? "sparkle" : "cry" : undefined, hop: gold && t > 6 && t < 34 ? hop(i) : 0,
            props: {
                glass: i < 36 ? [18, 11, wave(i, 24, 8)] : undefined, chest: i >= 36 && t < 0 ? [29 + shake, 19 + Math.max(0, 41 - i) * 2, 0, Math.min(1, (i - 35) / 5)] : undefined, open: t >= 0 ? [29, 18] : undefined,
                ...(t < 0 ? {} : gold ? { coin: arc(t % 14, 0, 14, [35, 18], [27, 26], 16), coin2: arc((t + 7) % 14, 0, 14, [38, 18], [47, 26], 20), star: i % 6 < 3 ? [33, 8] as Spot : undefined } : { boot: [34, 12 - Math.min(6, t)] as Spot }),
            },
            hands: i < 36 ? [[20, 14]] : [],
        };
    },
};
const PAN = art(["#############....", "#kkkkkkkkkkk#####", ".#gggggggggknnnn#", "..##########.####"].map(r => [...r].reverse().join("")));
const CAKE = art([".########.", "#dddyyddd#", "#DDDDDDDD#", ".########."]);
const flip: Job = {
    steps: 104, props: { pan: PAN, cake: CAKE, star: STAR },
    pose(i, luck) {
        const oops = luck % 3 === 0, n = Math.floor(i / 22), t = i % 22, up = i < 66 && t > 8, high = 8 + n * 6, f = Math.min(1, (t - 8) / 13), end = i - 66;
        const pan: Spot = [21, 18 + (up && t < 11 ? -2 : 0), i < 66 && t > 5 && t <= 8 ? 8 : 0];
        return {
            sprite: [end > 0 && oops && end < 14 ? "tired" : "idle", 0], icon: end < 0 ? up && n === 2 ? "shock" : i > 6 ? "music" : undefined : oops ? end < 14 ? "confused" : "laugh" : "love", hop: !oops && end > 4 && end < 24 ? hop(i) : 0, hearts: !oops && end === 6 ? 2 : 0,
            props: { pan, cake: end >= 0 ? oops ? [11, 1] : [27, 15] : up ? [27 + (oops && n === 2 ? -16 * f : 0), 15 - 4 * high * f * (1 - f) - (oops && n === 2 ? 14 * f : 0), 360 * f] : [27, 15 + (pan![1] - 18)], star: !oops && end > 4 && i % 6 < 3 ? [42, 6] : undefined },
            hands: [[20, 19 + (up && t < 11 ? -2 : 0)]],
        };
    },
};
const GIFT = art(["..##...##..", ".#yy#.#yy#.", "..##yyy##..", "###########", "#rrrryrrrr#", "###########", ".#rrryrrr#.", ".#rrryrrr#.", ".#rrryrrr#.", ".#########."]);
const GIFT_OPEN = art(["###########", "#kkkkkkkkk#", "###########", ".#rrryrrr#.", ".#rrryrrr#.", ".#rrryrrr#.", ".#########."]);
const COAL = art(["..###..", ".#kkk##", "#kgkkk#", "#kkkvk#", ".#####."]);
const unwrap: Job = {
    steps: 100, props: { gift: GIFT, box: GIFT_OPEN, teddy: TEDDY, coal: COAL, star: STAR, star2: STAR },
    pose(i, luck) {
        const coal = luck % 4 === 0, t = i - 46, shake = i > 12 && t < 0 && i % 16 < 9 ? i % 2 * 2 - 1 : 0;
        return {
            sprite: [i % 30 < 3 || coal && t > 12 ? "tired" : "idle", 0], icon: i > 10 && i < 44 ? "dots" : t < 4 ? undefined : coal ? t < 14 ? "shock" : "cry" : "love", hop: !coal && t > 6 && t < 30 ? hop(i) : 0, hearts: !coal && t === 8 ? 2 : 0,
            props: { [coal ? "coal" : "teddy"]: t < 0 ? undefined : [coal ? 13 : 12, 20 - Math.min(coal ? 3 : 4, t)], gift: t < 0 ? [10.5 + shake, 18, shake * 5] : undefined, box: t >= 0 ? [10.5, 22] : undefined, star: t > 4 && !coal && i % 6 < 3 ? [2, 8] : undefined, star2: t > 4 && !coal && i % 6 > 2 ? [27, 6] : undefined }, hands: [[8, 24], [21, 24]],
        };
    },
};

export const JOBS: Record<string, Job[]> = { catgirl: [sweep, tea], catboy: [game], foxboy: [fan], foxgirl: [bless], dogboy: [juggle], doggirl: [garden], bunnyboy: [read], bunnygirl: [bubbles], furry: [camp], protogen: [charge], wizard: [spell], knight: [spar], sailor: [paper], frog: [snack], pyjamas: [snooze], pirate: [loot], chef: [flip], santa: [unwrap] };

// ---------- together ----------
/** two of them: they each do their own thing first, and then the host shares it. The host is always on the left, the guest GAP further */
export interface Combo { steps: number; props: Job["props"]; guestProps?: Job["props"]; host(i: number, luck: number): Frame; guest(i: number, luck: number, keepsReading: boolean): Frame; }
export const GAP = 46, ALONE_STEPS = 32;
const G = GAP, MID = 16 + GAP / 2;
const CUP = art([".####.", ".#oo##", ".#oo.#", ".#oo##", "..##.."]);
const serve: Combo = {
    steps: 84,
    props: { Tray: tea.props.tray, Cup: CUP },
    guestProps: { Mine: CUP, Steam: tea.props.steam },   // (held by the guest, so it's in front of them)
    host: i => ({
        sprite: [i < 8 || i > 18 && i < 24 ? "tired" : "idle", 0], icon: i > 44 ? "love" : undefined, hop: i > 44 && i < 60 ? hop(i) : 0, hearts: i === 46 ? 1 : 0, hands: [[6, 24], [22, 24]],
        props: { Tray: [8, 19], Cup: i < 10 || i >= 24 ? undefined : arc(i, 10, 24, [20, 17], [G + 5, 18], 9) },
    }),
    guest: (i, _, reading) => ({
        sprite: [i > 24 && i % 14 < 5 ? "tired" : "idle", 0], icon: i > 8 && i < 22 ? "shock" : i > 50 ? "love" : undefined, hop: i > 56 && i < 72 ? hop(i) : 0, hearts: i === 58 ? 2 : 0,
        hands: i >= 24 ? [[7, i % 14 < 5 ? 18 : 22]] : [],
        props: { Mine: i < 24 ? undefined : i % 14 < 5 ? [10, 15] : [8, 19], Steam: i > 24 && i % 14 >= 5 ? drift(i, 10, 11, 14, 0, -6) : undefined, ...(reading ? { glasses: [10.5, 11] as Spot } : {}) },
    }),
};
const pile = (n: number) => art([".......##.......", ".....##gw##.....", "...##wggwww##...", ".##wwwgwwwggw##.", "#wgwwwwgwwwwwgw#", "################"].slice(-2 - n).map((r, y) => y || n === 4 ? r : r.replace(/[a-z]/g, "#")));
const clean: Combo = {
    steps: 92,
    props: { Broom: sweep.props.broom, PuffA: PUFF, PileA: pile(1), PileB: pile(2), PileC: pile(4), StarA: STAR, StarB: STAR },
    guestProps: { Broom: sweep.props.broom, PuffB: PUFF },
    host(i) {
        const s = wave(i, 14, 1), busy = i < 62;
        return {
            sprite: [i % 28 < 3 ? "tired" : "idle", 0], icon: busy ? i > 4 ? "music" : undefined : "sparkle", hop: busy ? 0 : hop(i), hearts: i === 70 ? 2 : 0,
            props: {
                Broom: busy ? [21 + s * 3, 9 - Math.abs(s), -s * 16] : [2, 8], PuffA: busy ? drift(i, 14, 27, 25, 7, -5) : drift(i - 62, 30, MID - 4, 22, 0, -30),
                [i < 22 ? "PileA" : i < 44 ? "PileB" : "PileC"]: busy ? [MID - 8, i < 22 ? 26 : i < 44 ? 25 : 23] : undefined,
                StarA: busy ? undefined : [MID - 9, 14, 0, i % 6 < 3 ? 1 : 0], StarB: busy ? undefined : [MID + 5, 20, 0, i % 6 < 3 ? 0 : 1],
            },
            hands: busy ? [[20 + Math.round(s), 18]] : [[2, 20]],
        };
    },
    guest(i) {
        const s = wave(i + 7, 14, 1), busy = i < 62;
        return {
            sprite: [(i + 9) % 28 < 3 ? "tired" : "idle", 0], icon: busy ? i > 8 ? "music" : undefined : "sparkle", hop: busy ? 0 : hop(i + 3),
            props: { Broom: busy ? [2 + s * 3, 9 - Math.abs(s), -s * 16] : [22, 8], PuffB: busy ? drift(i - 7, 14, 1, 25, -7, -5) : undefined }, hands: busy ? [[8 + Math.round(s), 18]] : [[21, 20]],
        };
    },
};
const gamer = (won: boolean) => (i: number): Frame => {
    if (i < 64) return { sprite: [(i + (won ? 0 : 11)) % 30 < 2 ? "tired" : "idle", 0], icon: i > 40 ? "shock" : i > 10 && i < 30 ? won ? "angry" : "laugh" : undefined, props: { Game: [8.5, 19 + (i + (won ? 0 : 2)) % 5 / 4, wave(i + (won ? 0 : 9), 20, 8)] }, hands: [[7, 22 + i % 2], [21, 23 - i % 2]] };
    return won ? { sprite: i % 8 < 4 ? LEFT_UP : RIGHT_UP, icon: "sparkle", hop: hop(i, 6, 7), props: { Game: [8.5, 19] } } : { sprite: ["tired", 0], icon: i < 78 ? "cry" : "laugh", props: { Game: [8.5, i < 68 ? 19 : 25] } };
};
const versus: Combo = {
    steps: 96, props: { Game: game.props.game, Cable: art(["kk" + ".".repeat(G - 19) + "kk", ".kkk" + ".".repeat(G - 23) + "kkk.", "...." + "k".repeat(G - 23) + "...."].map(r => r.padEnd(G - 15, "."))) }, guestProps: { Game: game.props.game },
    host: (i, luck) => { const f = gamer(luck % 2 === 0)(i); return { ...f, props: { ...f.props, Cable: i < 64 ? [24, 23] : undefined } }; },
    guest: (i, luck) => gamer(luck % 2 !== 0)(i),
};
const roast: Combo = {
    steps: 112,
    props: { ...camp.props, stickB: camp.props.stick, whiteB: camp.props.white, doneB: camp.props.done, burntB: camp.props.burnt },
    guestProps: { stick: camp.props.stick, white: camp.props.white, done: camp.props.done, burnt: camp.props.burnt },
    host: (i, luck) => toasting(i, luck % 4 === 1, false), guest: (i, luck) => toasting(i + 4, luck % 4 === 2, true),
};
function toasting(i: number, burns: boolean, right: boolean): Frame {
    const eats = i > 84, food = i < 38 ? "white" : i < 64 || !burns ? "done" : "burnt", y = wave(i, 20, .8);
    return {
        sprite: [eats ? i % 6 < 3 ? "tired" : "idle" : i % 32 < 3 ? "tired" : "idle", 0], icon: i > 12 && i < 38 ? "music" : burns && i > 64 && i < 86 ? "shock" : eats ? burns ? "cry" : "love" : undefined, hearts: !burns && i === 92 ? 2 : 0,
        props: {
            ...(right ? {} : { [i % 6 < 3 ? "fire" : "fire2"]: [MID - 6, 18] as Spot }),
            stick: eats ? [right ? 2 : 18, 18, right ? 62 : -62] : [right ? -2 : 20, 18 + y], [food]: !eats ? [right ? -5 : 32, 15 + y] : i < 102 ? [right ? 8 : 19, 10] : undefined,
            ...(right ? {} : { puff: food === "burnt" && !eats ? drift(i, 10, 32, 10, 3, -9) : undefined }),
        },
        hands: [[right ? 9 : 19, eats ? 20 : 18]],
    };
}
const gift: Combo = {
    steps: 112,
    props: { Can: art((() => { const rows = ["......####....", ".....#....#...", "##..########..", "#b#.#obbbbb#..", ".#b##bbbbbb##.", "..#bbbbbbbb#.#", "...##bbbbbb##.", "....#bbbbbb#..", "....########.."]; return rows.map(r => [...r].reverse().join("")); })()), drop: garden.props.drop, drop2: garden.props.drop2, seed: garden.props.seed, sprout: garden.props.sprout, bud: garden.props.bud, bloom: garden.props.bloom },
    host(i) {
        const rain = i > 6 && i < 56, at = MID - 4;
        return {
            sprite: [i % 34 < 3 ? "tired" : "idle", 0], icon: i > 62 && i < 78 ? "sparkle" : i > 84 ? "love" : undefined, hop: i > 84 && i < 100 ? hop(i) : 0, hands: i < 60 ? [[17, 18]] : [],
            props: {
                seed: [at - 1, 26], ...(i < 20 ? {} : i < 38 ? { sprout: [at, 22] as Spot } : i < 58 ? { bud: [at, 19] as Spot } : i < 88 ? { bloom: i < 72 ? [at - 2, 14, wave(i, 16, 4)] as Spot : arc(i, 72, 84, [at - 2, 14], [G + 18, 1], 10) } : {}),
                Can: i < 60 ? [17, 14, rain ? 18 + wave(i, 10, 3) : 0] : undefined, ...(rain ? { drop: drift(i, 6, 33, 18, 2, 8), drop2: drift(i + 3, 6, 34, 18, 3, 8) } : {}),
            },
        };
    },
    guest: i => ({ sprite: [i % 40 < 3 ? "tired" : "idle", 0], icon: i > 20 && i < 38 ? "dots" : i > 58 && i < 74 ? "shock" : i > 86 ? "love" : undefined, hop: i > 88 && i < 106 ? hop(i) : 0, hearts: i === 88 ? 3 : 0, flower: i === 87 }),
};
const blessing: Combo = {
    steps: 92, props: bless.props,
    host(i) {
        const around = (n: number): Spot => i < 10 || i > 76 ? undefined : [G + 13 + Math.cos(i / 5 + n) * 18, 12 + Math.sin(i / 5 + n) * 13, 0, (i + Math.round(n)) % 4 < 3 ? 1 : 0];
        return { sprite: i < 66 ? RIGHT_UP : ["tired", 0], hop: i < 66 ? hop(i, 8, 2) : 0, icon: i > 70 ? "love" : undefined, hands: i < 66 ? [] : [[20, 21]], props: { wand: i < 66 ? [18, 1, 12 + wave(i, 12, 30)] : [15, 12], star: around(0), star2: around(2.1), star3: around(4.2) } };
    },
    guest: i => ({ sprite: [i > 8 && i < 66 ? "tired" : "idle", 0], icon: i > 66 ? "sparkle" : undefined, hop: i > 66 ? hop(i, 6, 7) : 0, hearts: i === 70 ? 2 : 0 }),
};
const passing: Combo = {
    steps: 100, props: { ...juggle.props, StarA: STAR },
    host(i, luck) {
        const t = i - 70, hit = luck % 2 ? G + 13.5 : 13.5;
        const fly = (n: number): Spot => {
            const u = ((i + n * 7) % 21) / 21, there = Math.floor((i + n * 7) / 21) % 2 === 0;
            return arc(u, 0, 1, there ? [22, 19] : [G + 5, 19], there ? [G + 5, 19] : [22, 19], 17 + n * 3);
        };
        const me = luck % 2 === 0;
        return {
            sprite: [me && t > 0 && t < 12 ? "tired" : "idle", 0], icon: t < 0 ? i > 14 && i < 50 ? "music" : undefined : t < 10 ? me ? "shock" : undefined : "laugh", hands: t < 0 ? [[6, 23], [21, 22 + (i % 7 < 3 ? 1 : 0)]] : [],
            props: t < 0 ? { red: fly(0), blue: fly(1), green: fly(2) } : { red: [hit + Math.min(12, t) * (me ? 1 : -1), t < 4 ? 2 : Math.min(25, 2 + (t - 4) ** 2 * .5)], blue: [MID - 8, 25], green: [MID + 4, 25], StarA: t < 5 ? [hit, -2] : undefined },
        };
    },
    guest(i, luck) {
        const t = i - 70, me = luck % 2 === 1;
        return { sprite: [me && t > 0 && t < 12 ? "tired" : "idle", 0], icon: t < 0 ? i > 22 && i < 60 ? "music" : undefined : t < 10 ? me ? "shock" : undefined : "laugh", hands: t < 0 ? [[7, 22 + (i % 7 < 3 ? 0 : 1)], [22, 23]] : [] };
    },
};
const story: Combo = {
    steps: 112, props: read.props,
    host(i, luck) {
        const f = read.pose(i + 4, luck);
        return { ...f, icon: i < 16 ? undefined : i < 34 ? "dots" : i < 52 ? "shock" : luck % 2 ? i > 88 ? "love" : undefined : i > 70 ? "laugh" : undefined, hop: !(luck % 2) && i > 74 && i < 90 ? hop(i) : 0 };
    },
    guest(i, luck) {
        if (luck % 2 && i > 58) return { sprite: i < 68 ? ["tired", 0] : ["sleeping", Math.floor(i / 4)], icon: i < 68 ? "sleepy" : undefined };   // boring
        return { sprite: [i % 36 < 3 ? "tired" : "idle", 0], icon: i > 20 && i < 38 ? "confused" : i > 40 && i < 56 ? "shock" : i > 70 ? "laugh" : undefined, hop: i > 72 && i < 92 ? hop(i + 2) : 0 };
    },
};
const popping: Combo = {
    steps: 104, props: { ...bubbles.props, PopA: STAR, PopB: STAR },
    host(i) {
        const fly = (from: number): Spot => { const t = (i - from) / 22; return t < 0 || t >= 1 ? undefined : [21 + (G - 8) * t, 13 - Math.sin(t * 2.2) * 12 + wave(i, 10, 1), 0, 1, Math.min(1, .3 + t * 4)]; };
        const pop = (from: number): Spot => i >= from + 22 && i < from + 26 ? [G + 14, 1] : undefined;
        return { sprite: [[4, 5, 24, 25, 44, 45].includes(i) ? "tired" : "idle", 0], icon: i > 80 ? "laugh" : undefined, hop: i > 80 && i < 98 ? hop(i) : 0, props: { wand: i < 64 ? [18, 14] : undefined, big: fly(6), big2: fly(28), big3: fly(50), PopA: pop(6) ?? pop(50), PopB: pop(28) }, hands: i < 64 ? [[18, 19]] : [] };
    },
    guest(i) {
        const jump = [28, 50, 72].find(at => i >= at - 4 && i < at + 5);
        return { sprite: jump ? i < jump + 2 ? LEFT_UP : ["idle", 0] : ["idle", 0], hop: jump ? Math.sin((i - jump + 4) / 9 * Math.PI) * 12 : i > 82 && i < 98 ? hop(i) : 0, icon: i > 10 && i < 24 ? "shock" : i > 78 ? "love" : undefined, hearts: i === 80 ? 2 : 0 };
    },
};
const breeze: Combo = {
    steps: 92, props: fan.props,
    host: i => ({ sprite: i < 66 ? RIGHT_UP : ["tired", 0], icon: i > 68 ? "love" : undefined, hands: i < 66 ? [] : [[21, 18]], props: { fan: i < 66 ? [20, 5, 8 + wave(i, 6, 20)] : [16, 10], petal: drift(i, 22, 30, 2, 44, 18), petal2: drift(i - 8, 22, 30, 8, 50, 10), petal3: drift(i - 15, 22, 28, -4, 48, 26) } }),
    guest: i => ({ sprite: [i > 10 && i < 66 ? "tired" : "idle", 0], icon: i > 14 && i < 50 ? "love" : i > 66 ? "sparkle" : undefined, hop: i > 68 && i < 86 ? hop(i) : 0, hearts: i === 20 || i === 72 ? 1 : 0 }),
};
const jolt: Combo = {
    steps: 96,
    props: { ...charge.props, Zap: art(["..##....", ".#yy####", "#yyyyyy#", "####yy#.", "...##..."]), Zap2: art([".##.....", "#yy#.##.", ".#yy#yy#", "..#yyy#.", "...###.."]) },
    host(i) {
        const level = i < 12 ? "one" : i < 24 ? "two" : i < 36 ? "three" : "full", hot = i > 36 && i < 52;
        return { sprite: [i < 36 ? "tired" : "idle", 0], icon: i < 36 ? undefined : hot ? "shock" : i < 70 ? "confused" : "laugh", props: { [level]: [MID - 4, 11 + (hot ? i % 2 : 0)], bolt: i < 36 && i % 8 < 4 ? [MID - 2, 2] : undefined, Zap: hot && i % 4 < 2 ? [MID + 7, 14] : undefined, Zap2: hot && i % 4 > 1 ? [MID + 7, 18] : undefined }, hop: i > 72 && i < 88 ? hop(i) : 0 };
    },
    guest: i => ({ sprite: i > 36 && i < 52 ? ["alert", 0] : [i > 52 && i < 62 ? "tired" : "idle", 0], hop: i > 36 && i < 52 ? i % 2 * 3 : i > 72 && i < 88 ? hop(i + 2) : 0, icon: i > 10 && i < 34 ? "dots" : i > 52 && i < 68 ? "dizzy" : i > 70 ? "laugh" : undefined, soot: i > 44 && i < 70 && i % 4 < 3 }),
};
// (the outfits that aren't anyone's own)
const nods = (i: number): [string, number] => [i % 36 < 3 ? "tired" : "idle", 0];
const float: Combo = {
    steps: 104, props: { Wand: WAND, StarA: STAR, StarB: STAR, StarC: STAR },
    host(i, luck) {
        const on = i > 10 && i < 70, round = (n: number): Spot => on ? [G + 13 + Math.cos(i / 5 + n) * 19, 14 + Math.sin(i / 5 + n) * 7 - lifted(i), 0, (i + Math.round(n)) % 4 < 3 ? 1 : 0] : undefined;
        return { sprite: i < 72 ? RIGHT_UP : ["idle", 0], hop: i < 72 ? hop(i, 10, 1.5) : 0, icon: i > 78 ? luck % 2 ? "laugh" : "sparkle" : undefined, hands: i < 72 ? [] : [[20, 20]], props: { Wand: i < 72 ? [19, 0, 25 + wave(i, 12, 18)] : [20, 13, 20], StarA: round(0), StarB: round(2.1), StarC: round(4.2) } };
    },
    guest: (i, luck) => ({ sprite: i > 14 && i < 72 ? ["alert", 0] : [luck % 2 && i >= 72 && i < 90 ? "tired" : "idle", 0], hop: lifted(i), icon: i > 12 && i < 34 ? "shock" : i > 40 && i < 68 ? "love" : i > 74 ? luck % 2 ? "dizzy" : "sparkle" : undefined, hearts: i === 90 ? 2 : 0 }),
};
const lifted = (i: number) => i < 12 || i > 76 ? 0 : i < 26 ? (i - 12) * 1.3 : i < 70 ? 18 + wave(i, 18, 2) : Math.max(0, 18 - (i - 70) ** 2 * .6);
const knighting: Combo = {
    steps: 96, props: { Sword: SWORD, Long: art(["...##".padEnd(32, "."), "####y" + "#".repeat(26) + ".", "#nnny" + "o".repeat(25) + "##", "####y" + "A".repeat(25) + "#.", "...##" + "#".repeat(25) + ".."]), StarA: STAR, StarB: STAR },
    host(i) {
        const dub = i > 14 && i < 62, left = i < 38;   // one shoulder, then the other
        return {
            sprite: i >= 66 ? RIGHT_UP : ["idle", 0], icon: i > 4 && i < 14 ? "dots" : i > 66 ? "sparkle" : undefined, hop: i > 70 ? hop(i) : 0, hands: i < 66 ? [[22, 17]] : [],
            props: { Sword: i >= 66 ? [19, -5] : dub ? undefined : [22, 6, 8], Long: dub ? [20 + (left ? 0 : 5), 16 - Math.abs(wave(i - 14, 48, 5)), -Math.abs(wave(i - 14, 48, 12))] : undefined, StarA: dub && (i > 22 && i < 28 || i > 46 && i < 52) ? [G + (left ? 3 : 17), 14] : undefined, StarB: i > 66 && i % 6 < 3 ? [G + 12, -4] : undefined },
        };
    },
    guest: i => ({ sprite: i > 10 && i < 64 ? ["tired", 0] : i > 66 ? i % 12 < 6 ? LEFT_UP : RIGHT_UP : ["idle", 0], hop: i > 10 && i < 64 ? -2 : i > 66 ? hop(i, 6, 7) : 0, icon: i > 66 ? "sparkle" : undefined, hearts: i === 70 ? 2 : 0 }),
};
const airmail: Combo = {
    steps: 108, props: { Plane: PLANE, Back: art(["##.........", "#o###......", ".#ooo###...", "..#wwwoo##.", ".#oooooo##.", "#o######...", "##........."].map(r => [...r].reverse().join(""))) },
    host(i) {
        const there = i < 40, back = i >= 56 && i < 80;
        return {
            sprite: i > 8 && i < 16 ? RIGHT_UP : ["idle", 0], icon: i > 80 ? "love" : undefined, hop: i > 82 && i < 98 ? hop(i) : 0, hearts: i === 84 ? 2 : 0, hands: i < 10 ? [[18, 22]] : i >= 80 ? [[9, 22], [20, 22]] : [],
            props: { Plane: there ? i < 10 ? [17, 16, -15] : arc(i, 10, 40, [18, 8], [G + 8, 17], 22)!.concat(-25 + (i - 10) * 1.8) as unknown as Spot : undefined, Back: back ? arc(i, 56, 80, [G + 4, 8], [10, 17], 22)!.concat(25 - (i - 56) * 2) as unknown as Spot : i >= 80 ? [10, 18] : undefined },
        };
    },
    guestProps: { Letter: art(["#########", "#ooooooo#", "#orrorro#", "#orrrrro#", "#oorrroo#", "#ooorooo#", "#########"]) },
    guest: i => ({ sprite: i >= 54 && i < 62 ? LEFT_UP : nods(i), icon: i > 14 && i < 38 ? "shock" : i > 42 && i < 54 ? "love" : i > 84 ? "laugh" : undefined, props: { Letter: i >= 40 && i < 54 ? [11, 19] : undefined }, hands: i >= 40 && i < 54 ? [[9, 22], [20, 22]] : [] }),
};
const boop: Combo = {
    steps: 92, props: { Tongue: art(["#".repeat(G - 10), "#" + "r".repeat(G - 12) + "#", "#".repeat(G - 10)]) }, guestProps: { Fly: FLY, StarA: STAR },
    host: i => ({ sprite: [i >= 44 && i < 52 ? "tired" : "idle", 0], icon: i > 22 && i < 42 ? "dots" : i > 56 ? i < 70 ? "love" : "laugh" : undefined, hop: i > 70 && i < 88 ? hop(i) : 0, props: { Tongue: i >= 44 && i < 51 ? [17, 15] : undefined } }),
    guest: i => ({ sprite: i >= 45 && i < 60 ? ["alert", 0] : nods(i), hop: i >= 45 && i < 51 ? 4 : i > 72 && i < 88 ? hop(i + 2) : 0, icon: i > 26 && i < 42 ? "confused" : i >= 45 && i < 60 ? "shock" : i > 68 ? "laugh" : undefined, props: { Fly: i < 24 ? [-12 + wave(i, 13, 6) + i, 6 + wave(i, 7, 4)] : i < 46 ? [14, 13] : undefined, StarA: i >= 45 && i < 49 ? [13, 12] : undefined } }),
};
const tuckIn: Combo = {
    steps: 120, props: { Teddy: TEDDY, Note: art(["..###", "..#.#", "..#.#", "###.#", "#####"], { "#": "#fff" }) }, guestProps: { Mine: TEDDY },
    host: i => ({ sprite: i < 76 ? nods(i) : i < 84 ? ["tired", 0] : ["sleeping", Math.floor(i / 4)], icon: i > 26 && i < 72 ? "music" : i >= 76 && i < 84 ? "sleepy" : undefined, hands: i < 8 ? [[9, 23], [20, 23]] : [], props: { Teddy: i < 8 ? [11.5, 18] : i < 22 ? arc(i, 8, 22, [13, 18], [G + 10, 18], 8) : undefined, Note: i > 30 && i < 72 ? drift(i, 20, 26, 10, 12, -14) : undefined } }),
    guest: i => ({ sprite: i < 34 ? nods(i) : i < 52 ? ["tired", 0] : ["sleeping", Math.floor(i / 4)], icon: i > 22 && i < 34 ? "love" : i > 38 && i < 50 ? "sleepy" : undefined, hearts: i === 24 ? 2 : 0, hands: i >= 22 && i < 52 ? [[9, 23], [20, 23]] : [], props: { Mine: i < 22 ? undefined : i < 52 ? [11.5, 18] : [21, 17] } }),
};
const share: Combo = {
    steps: 108, props: { Chest: art(CHEST), Open: art(CHEST_OPEN), CoinA: COIN, CoinB: COIN, CoinC: COIN, CoinD: COIN, Crab: art(["#.#.....#.#", "#r#.#.#.#r#", ".##.#.#.##.", "..#######..", ".#rrrrrrr#.", "#.#######.#"]) },
    host(i, luck) {
        const t = i - 34, gold = luck % 3 > 0, fly = (n: number, to: number): Spot => t < 0 || !gold ? undefined : arc((t + n * 5) % 20, 0, 20, [MID - 2, 17], [to, 25], 18 + n * 2);
        return {
            sprite: t > 0 && gold && i < 90 ? i % 12 < 6 ? LEFT_UP : RIGHT_UP : nods(i), icon: i < 14 ? "shock" : t > 4 ? gold ? "sparkle" : "shock" : undefined, hop: t > 4 ? hop(i, 6, gold ? 5 : 8) : 0,
            props: { Chest: t < 0 ? [MID - 8.5 + (i > 18 ? i % 2 : 0), 19 + Math.max(0, 8 - i) * 2, 0, Math.min(1, i / 6)] : undefined, Open: t >= 0 ? [MID - 8.5, 18] : undefined, CoinA: fly(0, 22), CoinB: fly(1, G + 6), CoinC: fly(2, 12), CoinD: fly(3, G + 16), Crab: t >= 0 && !gold ? [MID - 5.5 + wave(i, 10, 3), 11 - Math.min(2, t)] : undefined },
        };
    },
    guest: (i, luck) => ({ sprite: i > 38 && luck % 3 && i < 90 ? i % 12 < 6 ? RIGHT_UP : LEFT_UP : nods(i + 9), icon: i > 12 && i < 32 ? "dots" : i > 38 ? luck % 3 ? "love" : "shock" : undefined, hop: i > 38 ? hop(i + 3, 6, luck % 3 ? 5 : 8) : 0, hearts: luck % 3 && i === 50 ? 2 : 0 }),
};
const brunch: Combo = {
    steps: 108, props: { Pan: PAN, Cake: CAKE }, guestProps: { Plate: art(["############", "#oooooooooo#", ".##########."]), Got: CAKE },
    host(i, luck) {
        const up = i > 10 && i < 24, t = (i - 10) / 14;
        return { sprite: nods(i), icon: i < 24 ? "music" : i > 44 ? luck % 3 ? "love" : "laugh" : undefined, hop: i > 46 && i < 62 ? hop(i) : 0, hands: [[20, 19]], props: { Pan: [21, 18 + (up && i < 13 || i > 28 && i < 32 ? -2 : 0)], Cake: i < 30 ? [27, up ? 15 - 48 * t * (1 - t) : 15, up ? 360 * t : 0] : i < 44 ? arc(i, 30, 44, [27, 15], luck % 3 ? [G + 11, 18] : [G + 11, 1], 20)!.concat((i - 30) * 26) as unknown as Spot : undefined } };
    },
    guest(i, luck) {
        const head = luck % 3 === 0, t = i - 44;
        return { sprite: t < 0 ? nods(i) : head ? [t < 18 ? "tired" : "idle", 0] : [i % 10 < 5 ? "tired" : "idle", 0], icon: t < -4 ? i > 12 ? "shock" : undefined : t > 2 ? head ? t < 20 ? "confused" : "laugh" : "love" : undefined, hearts: !head && t === 10 ? 2 : 0, props: { Plate: [10, 22], Got: t < 0 ? undefined : head ? [11, 1] : t < 44 ? [11, 18, 0, 1, t < 16 ? 1 : t < 30 ? .8 : .6] : undefined }, hands: [[8, 22], [21, 22]] };
    },
};
const merry: Combo = {
    steps: 104, props: { Gift: GIFT }, guestProps: { Mine: GIFT, Box: GIFT_OPEN, Teddy: TEDDY, Coal: COAL, StarA: STAR, StarB: STAR },
    host: (i, luck) => ({ sprite: i > 8 && i < 18 ? RIGHT_UP : nods(i), icon: i > 60 ? luck % 4 ? "love" : "laugh" : undefined, hop: i > 62 && i < 80 ? hop(i) : 0, hands: i < 8 ? [[8, 24], [21, 24]] : [], props: { Gift: i < 8 ? [10.5, 18] : i < 24 ? arc(i, 8, 24, [10.5, 18], [G + 10.5, 18], 12) : undefined } }),
    guest(i, luck) {
        const coal = luck % 4 === 0, t = i - 54, shake = i > 30 && t < 0 ? i % 2 * 2 - 1 : 0;
        return {
            sprite: coal && t > 10 ? ["tired", 0] : nods(i), icon: i > 6 && i < 24 ? "shock" : t > 4 ? coal ? t < 24 ? "cry" : "laugh" : "love" : undefined, hop: !coal && t > 6 && t < 32 ? hop(i) : 0, hearts: !coal && t === 8 ? 3 : 0, hands: i >= 24 ? [[8, 24], [21, 24]] : [],
            props: { [coal ? "Coal" : "Teddy"]: t < 0 ? undefined : [coal ? 13 : 12, 20 - Math.min(coal ? 3 : 4, t)], Mine: i >= 24 && t < 0 ? [10.5 + shake, 18, shake * 5] : undefined, Box: t >= 0 ? [10.5, 22] : undefined, StarA: !coal && t > 4 && i % 6 < 3 ? [1, 7] : undefined, StarB: !coal && t > 4 && i % 6 > 2 ? [27, 5] : undefined },
        };
    },
};
const COMBOS: Record<string, Combo> = { catgirl: serve, catboy: versus, foxboy: breeze, foxgirl: blessing, dogboy: passing, doggirl: gift, bunnyboy: story, bunnygirl: popping, furry: roast, protogen: jolt, wizard: float, knight: knighting, sailor: airmail, frog: boop, pyjamas: tuckIn, pirate: share, chef: brunch, santa: merry };
export const comboOf = (host: string, guest?: string) => host === "catgirl" && guest === "catgirl" ? clean : COMBOS[host];
