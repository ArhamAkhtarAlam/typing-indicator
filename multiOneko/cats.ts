/*
 * The cats themselves. No Discord or Vencord code in here, so it also runs on a plain page for testing.
 *
 * How a cat moves, naps and scratches is from oneko.js (https://github.com/adryd325/oneko.js), which is also what
 * Vencord's oneko plugin runs. Copyright (c) 2022 adryd, MIT License. Changed here to have more than one cat.
 */

import { ANIMALS } from "./animals";
import { SPRITE } from "./sprite";

const SHEETS: Record<string, string> = { cat: SPRITE, ...ANIMALS };
export const KINDS = Object.keys(SHEETS);

// what the white cat gets painted with (the black one is the white one's colours swapped, so you can see its face)
export const COATS = {
    white: "#ffffff",
    black: "",
    grey: "#a3abb8",
    orange: "#ff9f45",
    cream: "#ffe3b3",
    pink: "#ff9ecb",
    blue: "#7cc0ff",
    green: "#86e08f",
    purple: "#c19bff",
} as const;
export type Coat = keyof typeof COATS;

// the server passes on one short word per cat: "orange" is a cat, "dogorange" a dog. (Older versions show those as a white cat)
export const lookOf = (animal: string, coat: string) => (animal === "cat" ? "" : animal) + coat;
function readLook(look: string): [animal: string, coat: string] {
    const animal = KINDS.find(k => k !== "cat" && look.startsWith(k));
    return animal ? [animal, look.slice(animal.length)] : ["cat", look];
}

// ---------- little pixel art pictures ----------
const COLOURS: Record<string, string> = { "#": "#000", o: "#fff", r: "#ff4d6d", p: "#ff9ecb", b: "#4aa8ff", y: "#ffd23f", g: "#8a8f98" };
const ICONS = {
    love: [".##...##.", "#rr#.#rr#", "#rprrrrr#", "#rrrrrrr#", ".#rrrrr#.", "..#rrr#..", "...#r#...", "....#...."],
    laugh: ["..#####..", ".#yyyyy#.", "#y#yyy#y#", "##y#y#y##", "#yyyyyyy#", "#y#####y#", ".#y#r#y#.", "..#####.."],
    cry: ["..#####..", ".#yyyyy#.", "#yyyyyyy#", "#y##y##y#", "#ybyyyby#", "#yby#yby#", ".#b###b#.", "..#####.."],
    angry: ["..#...#..", "..#...#..", "###...###", ".........", ".........", "###...###", "..#...#..", "..#...#.."].map(l => l.replace(/#/g, "r")),
    music: ["...######", "...######", "...#....#", "...#....#", "...#....#", ".###..###", "####.####", ".##...##."],
    confused: ["..####...", ".##..##..", ".....##..", "....##...", "...##....", "...##....", ".........", "...##...."],
    shock: ["...##....", "...##....", "...##....", "...##....", "...##....", ".........", "...##....", "...##...."].map(l => l.replace(/#/g, "r")),
    sparkle: ["...y.....", "...y...y.", ".yyyyyyyy", "...y...y.", "...y.....", ".y.....y.", "yyy...yyy", ".y.....y."],
    sleepy: ["#####....", "...#.....", "..#......", ".#...###.", "#####..#.", "......#..", ".....###.", "........."].map(l => l.replace(/#/g, "b")),
    bonk: ["....#....", ".##.#.##.", ".#y#y#y#.", "..#yyy#..", "##yyyyy##", "..#yyy#..", ".#y#y#y#.", ".##.#.##."],
};
export type Icon = keyof typeof ICONS;

function picture(rows: readonly string[]) {
    const el = document.createElement("canvas");
    el.width = rows[0].length; el.height = rows.length;
    const g = el.getContext("2d")!;
    rows.forEach((row, y) => [...row].forEach((c, x) => {
        if (COLOURS[c]) { g.fillStyle = COLOURS[c]; g.fillRect(x, y, 1, 1); }
    }));
    return el;
}

// the picture in a speech bubble
const bubble = (icon: Icon) => picture([
    "..###########..", ".#ooooooooooo#.", "#ooooooooooooo#",
    ...ICONS[icon].map(r => `#oo${r.replace(/\./g, "o")}oo#`),
    "#ooooooooooooo#", ".#ooooooooooo#.", "..####ooo####..", "......#o#......", ".......#.......",
]);

// ---------- emotes ----------
interface Emote { icon?: Icon; frames: [sprite: string, frame: number][]; hop?: number; steps: number; hearts?: number; }   // a step is 0.1 s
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
    scratch: { frames: [["scratchSelf", 0], ["scratchSelf", 1], ["scratchSelf", 2]], steps: 18 },
    bonk: { icon: "bonk", frames: [["tired", 0]], hop: 6, steps: 12 },
    zoomies: { icon: "sparkle", frames: [["alert", 0]], steps: 4 },   // ...and then it runs
} satisfies Record<string, Emote>;
export type EmoteName = keyof typeof EMOTES;

// only with a friend: the one on the left faces right, and the other way around. gap: how close they stand
const DUOS = {
    hug: { gap: 25, left: { icon: "love", frames: [["scratchWallE", 0]], steps: 36, hearts: 6 }, right: { frames: [["scratchWallW", 0]], steps: 36, hearts: 6 } },
    highfive: { gap: 30, left: { icon: "sparkle", frames: [["scratchWallE", 0], ["scratchWallE", 1]], hop: 7, steps: 18 }, right: { icon: "sparkle", frames: [["scratchWallW", 0], ["scratchWallW", 1]], hop: 7, steps: 18 } },
} satisfies Record<string, { gap: number; left: Emote; right: Emote; }>;
export type DuoName = keyof typeof DUOS | "chase";
export const DUO_NAMES: DuoName[] = ["hug", "highfive", "chase"];
const ALONE: Record<DuoName, EmoteName> = { hug: "love", highfive: "jump", chase: "zoomies" };   // when the friend isn't here

const CSS = `
#vc-cats { position: fixed; inset: 0; z-index: 9998; overflow: hidden; pointer-events: none; }
.vc-cat { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transition: opacity .4s; }
.vc-cat-body { width: 32px; height: 32px; image-rendering: pixelated; background-image: url(${SPRITE}); background-blend-mode: multiply; mask-image: url(${SPRITE}); }
.vc-cat canvas { position: absolute; image-rendering: pixelated; }
.vc-cat-bubble { left: 20px; bottom: 26px; animation: vc-cat-pop .2s steps(3); }
.vc-cat-bubble.vc-cat-named { left: 9px; bottom: 48px; }
.vc-cat-bubble.vc-cat-top { left: 34px; bottom: 8px; }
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
    private route: { x: number; y: number; patience: number; }[] = [];   // running somewhere else than the mouse for a moment
    waiting = 0;                 // for the others, before an emote together
    private prey?: Cat;          // chasing this one...
    private hunt = 0;            // ...for this many more steps
    private caught?: () => void; // what happens after the chase
    animal = "cat";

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
        const [animal, coat] = readLook(look);
        if (animal !== this.animal) {
            this.animal = animal;
            this.body.style.backgroundImage = this.body.style.maskImage = `url(${SHEETS[animal]})`;
        }
        const paint = COATS[coat as Coat] ?? COATS.white;
        this.body.style.backgroundColor = paint || COATS.white;
        this.body.style.filter = paint ? "" : "invert(.88)";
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

    get busy() { return this.asleep || !!this.emoting || this.route.length > 0 || this.held > 0 || !!this.prey || this.waiting > 0; }
    get running() { return this.route.length > 0; }

    private say(icon?: Icon) {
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
        if (this.emoting) this.endEmote();
        this.held = this.waiting = 0;
        this.route = [];
        this.prey = undefined;
    }

    play(emote: Emote) {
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

    private endEmote() {
        this.emoting = null;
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
        if (this.noteUntil && Date.now() >= this.noteUntil) { this.noteUntil = 0; this.label(); }
        if (this.asleep) {
            if (this.emoting) this.endEmote();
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
        if (this.emoting) {
            const e = this.emoting, i = this.emoteStep++;
            if (i >= e.steps) this.endEmote();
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
        (mine ?? this.add("me", 32, 32)).look(coat, "");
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

    has(id: string) { return this.cats.has(id); }

    /** with friends: they run to each other first, then do it at the same time. Whoever isn't here (or sleeps) is left out */
    emote(id: string, name: EmoteName | DuoName, friends: string[] = []) {
        const first = this.cats.get(id);
        if (!first || first.asleep) return;
        const ids = [id, ...new Set(friends)].filter((x, i) => (i === 0 || x !== id) && this.cats.has(x) && !this.cats.get(x)!.asleep).slice(0, 8);
        const all = ids.map(x => this.cats.get(x)!);
        if (all.length < 2) return first.emote(name in ALONE ? ALONE[name as DuoName] : name as EmoteName);

        this.parties = this.parties.filter(p => !p.cats.some(c => all.includes(c)));
        for (const c of all) c.reset();
        // no bumping into each other right after
        for (const a of ids) for (const b of ids) if (a < b) this.met.set([a, b].sort().join(" "), Date.now());
        if (name === "chase") return chase("shock", "shock", 5, (a, b) => { a.emote("jump"); b.emote("laugh"); })(all[0], all[1]);

        const duo = name in DUOS ? DUOS[name as keyof typeof DUOS] : undefined, gap = duo?.gap ?? 40;
        all.sort((a, b) => a.x - b.x);
        const middle = (v: number[], room: number, size: number) => Math.min(Math.max(room, v.reduce((x, y) => x + y, 0) / v.length), size - room);
        const x = middle(all.map(c => c.x), 16 + gap * (all.length - 1) / 2, innerWidth), y = middle(all.map(c => c.y), 60, innerHeight);
        const spots = all.map((c, i) => ({ c, x: x + (i - (all.length - 1) / 2) * gap, y }));
        for (const s of spots) s.c.runTo(s.x, s.y, 150);
        this.parties.push({
            cats: all, steps: 150, go: () => {
                for (const s of spots) s.c.place(s.x, s.y);
                spots.forEach((s, i) => duo ? s.c.play(i % 2 ? duo.right : duo.left) : s.c.emote(name as EmoteName));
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
        const list = [...this.cats];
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
