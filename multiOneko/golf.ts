/*
 * Mini golf: the chat you have open is the course, the messages are the walls and your animal is the ball.
 * The course is a drawing of what was on your screen when you started, on top of the chat. The chat itself isn't touched, and none of it is sent anywhere.
 * Against a friend you both play on your own chat, with the holes in about the same places.
 * Like cats.ts: no Discord or Vencord code in here.
 */

import { Mannequin } from "./cats";
import { pixelate, PIXEL_CSS } from "./pixel";
import { readWords, Word } from "./words";

export const HOLES = 3, MOST_HITS = 8, GAVE_UP = 99;
/** how big the ball and the hole are (from the middle), and how fast you can hit */
export const BALL = 8, HOLE = 13;
const FASTEST = 1150, SINKS = 620, CELL = 6, PULL = 150, HUD = 46;
const TIME = 240;   // seconds, only against a friend

export interface Box { x: number; y: number; w: number; h: number; }
export interface Wall extends Box { /** a picture */ bouncy?: boolean; }
export interface Ball { x: number; y: number; vx: number; vy: number; }
interface At { x: number; y: number; }
/** where a friend's ball is: which hole (0 to 2), 0 to 1 across the course, and how many hits so far */
export interface GolfSpot { hole: number; x: number; y: number; hits: number; }
export interface Match { seed: string; name: string; look: string; other(): GolfSpot | undefined; tell(spot: GolfSpot): void; /** once. GAVE_UP = stopped */ done(hits: number): void; }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const two = (n: number) => Math.round(clamp(n, 0, 1) * 1295).toString(36).padStart(2, "0");
export const golfSeed = (s: GolfSpot) => `${s.hole}${two(s.x)}${two(s.y)}${Math.min(99, s.hits).toString(36).padStart(2, "0")}`;
export function readGolf(text: string): GolfSpot | undefined {
    if (!/^[0-2][0-9a-z]{6}$/.test(text)) return undefined;
    const n = (at: number) => parseInt(text.slice(at, at + 2), 36);
    return { hole: +text[0], x: n(1) / 1295, y: n(3) / 1295, hits: Math.min(99, n(5)) };
}

/** the same numbers for the same word */
function dice(seed: string) {
    let a = 7;
    for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 0x9e3779b1) >>> 0;
    return () => {
        a = a + 0x6d2b79f5 >>> 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
    };
}
/** where you start and where the holes are, more or less: 0 to 1. Never two close together */
export function plan(seed: string): At[] {
    const roll = dice(seed), all: At[] = [];
    while (all.length <= HOLES) {
        let best = { x: roll(), y: roll() }, far = -1;
        for (let n = 0; n < 6; n++) {
            const p = { x: .05 + roll() * .9, y: .06 + roll() * .88 }, last = all.at(-1), d = last ? Math.hypot(p.x - last.x, p.y - last.y) : roll();
            if (d > far) { best = p; far = d; }
        }
        all.push(best);
    }
    return all;
}

// ---------- the walls ----------
const NARROW = BALL * 2 - 1;   // (the ball doesn't fit through anyway)

/** most messages are short, so they'd all be on the left and the rest would be empty. They slide over the grass, each one in one piece */
export function spread<A extends Box, B extends Box>(seed: string, words: A[], pictures: B[], w: number) {
    const roll = dice(`${seed} slide`), moved = { words: [] as A[], pictures: [] as B[] };
    const all = [...words.map(b => ({ b: b as Box, word: true })), ...pictures.map(b => ({ b: b as Box, word: false }))].sort((a, b) => a.b.y - b.b.y);
    for (let from = 0, n = 0; from < all.length; n++) {
        let to = from, low = -Infinity, left = Infinity, right = 0;
        // (everything next to each other or right under each other is one message)
        for (; to < all.length && (to === from || all[to].b.y < low + BALL); to++) { const { b } = all[to]; low = Math.max(low, b.y + b.h); left = Math.min(left, b.x); right = Math.max(right, b.x + b.w); }
        const room = w - (right - left), part = roll() * .4 + n % 3 * .3;   // (left, middle, right)
        const by = room > w * .25 ? Math.round(room * part - left) : 0;
        for (const { b, word } of all.slice(from, to)) (word ? moved.words as Box[] : moved.pictures as Box[]).push({ ...b, x: b.x + by });
        from = to;
    }
    return moved;
}

/** words become lines, and lines right under each other become one block. A line right across the course gets a gate */
export function buildWalls(words: Box[], pictures: Box[], w: number, h: number, gate = .7): Wall[] {
    const lines: Box[] = [];
    for (const b of [...words].sort((a, b) => a.y - b.y || a.x - b.x)) {
        const line = lines.find(l => Math.abs(l.y + l.h / 2 - b.y - b.h / 2) < Math.min(l.h, b.h) / 2 && b.x < l.x + l.w + NARROW && b.x + b.w > l.x - NARROW);
        if (!line) { lines.push({ ...b }); continue; }
        const right = Math.max(line.x + line.w, b.x + b.w), low = Math.max(line.y + line.h, b.y + b.h);
        line.x = Math.min(line.x, b.x); line.y = Math.min(line.y, b.y);
        line.w = right - line.x; line.h = low - line.y;
    }
    lines.sort((a, b) => a.y - b.y || a.x - b.x);
    const cut: Box[] = [], wide = BALL * 7;
    let last: { low: number; x: number; } | undefined;
    for (const l of lines) {
        if (l.w < w * gate) { cut.push(l); continue; }
        // (the same place for the whole block, or you still can't get through)
        const x: number = last && l.y - last.low < NARROW ? last.x : w * (.2 + .6 * dice(`${Math.round(l.y)}`)());
        last = { low: l.y + l.h, x };
        cut.push({ ...l, w: x - l.x }, { ...l, x: x + wide, w: l.x + l.w - x - wide });
    }
    const solid = cut.filter(b => b.w > 1), fill: Box[] = [];
    for (const a of solid) for (const b of solid) {
        const space = b.y - a.y - a.h, x = Math.max(a.x, b.x), right = Math.min(a.x + a.w, b.x + b.w);
        if (a !== b && space > 0 && space < NARROW && right > x) fill.push({ x, y: a.y + a.h - 1, w: right - x, h: space + 2 });
    }
    return [...solid, ...fill, ...pictures.map(p => ({ ...p, bouncy: true }))]
        .map(b => ({ ...b, x: Math.max(0, b.x), y: Math.max(0, b.y), w: Math.min(w, b.x + b.w) - Math.max(0, b.x), h: Math.min(h, b.y + b.h) - Math.max(0, b.y) }))
        .filter(b => b.w > 0 && b.h > 0);
}

const distance = (b: Box, x: number, y: number) => Math.hypot(x - clamp(x, b.x, b.x + b.w), y - clamp(y, b.y, b.y + b.h));

/** all the places the ball can get to: the biggest part of the course that hangs together */
export function grounds(walls: Wall[], w: number, h: number) {
    const cols = Math.max(1, Math.floor(w / CELL)), rows = Math.max(1, Math.floor(h / CELL)), part = new Int32Array(cols * rows), at = (n: number) => ({ x: (n % cols + .5) * CELL, y: (Math.floor(n / cols) + .5) * CELL });
    for (let n = 0; n < part.length; n++) { const p = at(n); if (p.x < BALL || p.y < BALL || p.x > w - BALL || p.y > h - BALL) part[n] = -1; }
    for (const b of walls) {
        const c1 = Math.min(cols - 1, Math.ceil((b.x + b.w + BALL) / CELL)), r1 = Math.min(rows - 1, Math.ceil((b.y + b.h + BALL) / CELL));
        for (let r = Math.max(0, Math.floor((b.y - BALL) / CELL)); r <= r1; r++) for (let c = Math.max(0, Math.floor((b.x - BALL) / CELL)); c <= c1; c++) {
            const n = r * cols + c, p = at(n);
            if (distance(b, p.x, p.y) < BALL) part[n] = -1;
        }
    }
    let best: number[] = [], name = 0;
    for (let n = 0; n < part.length; n++) {
        if (part[n]) continue;
        const now = [n];
        part[n] = ++name;
        for (let i = 0; i < now.length; i++) {
            const k = now[i], c = k % cols;
            for (const next of [c > 0 ? k - 1 : -1, c < cols - 1 ? k + 1 : -1, k - cols, k + cols]) if (next >= 0 && next < part.length && !part[next]) { part[next] = name; now.push(next); }
        }
        if (now.length > best.length) best = now;
    }
    return { spots: best.map(at), share: best.length / part.length };
}

/** nothing in between */
export function straight(walls: Wall[], a: At, b: At) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8);
    for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; if (walls.some(w => distance(w, x, y) < BALL)) return false; }
    return true;
}

export interface Course { walls: Wall[]; /** the start, and then the holes */ points: At[]; }
/** walls and holes for this chat. If it's so full that there's nowhere to play, the biggest things go */
export function makeCourse(seed: string, words: Box[], pictures: Box[], w: number, h: number): Course {
    let walls = buildWalls(words, pictures, w, h), free = grounds(walls, w, h);
    for (const order = [...walls].sort((a, b) => b.w * b.h - a.w * a.h); free.share < .2 && order.length;) {
        const gone = new Set(order.splice(0, Math.ceil(order.length / 6)));
        walls = walls.filter(b => !gone.has(b));
        free = grounds(walls, w, h);
    }
    const points: At[] = [], apart = Math.min(w, h) * .4, roll = dice(`${seed} other`);
    // room around it
    const roomy = free.spots.filter(p => Math.min(p.x, p.y, w - p.x, h - p.y) >= HOLE + 5 && !walls.some(b => distance(b, p.x, p.y) < HOLE + 5)), spots = roomy.length ? roomy : free.spots;
    for (const want of plan(seed)) {
        const last = points.at(-1);
        let first: At | undefined, to = want;
        // rather one that you can't hit in a straight line
        for (let n = 0; n < 8; n++, to = { x: roll(), y: roll() }) {
            let best = { x: w / 2, y: h / 2 }, least = Infinity;
            for (const p of spots) {
                const far = Math.hypot(p.x - to.x * w, p.y - to.y * h) + (last && Math.hypot(p.x - last.x, p.y - last.y) < apart ? 5000 : 0);
                if (far < least) { least = far; best = p; }
            }
            first ??= best;
            if (!last || !straight(walls, last, best)) { first = best; break; }
        }
        points.push(first!);
    }
    return { walls, points };
}

// ---------- rolling ----------
/** one little bit of rolling. Changes the ball, and says which wall it hit (true = the edge) */
export function rollOn(ball: Ball, walls: Wall[], w: number, h: number, dt: number): Wall | true | undefined {
    const speed = Math.hypot(ball.vx, ball.vy), slower = Math.max(0, speed - (140 + speed * .9) * dt);
    let hit: Wall | true | undefined;
    if (slower < 7) { ball.vx = ball.vy = 0; return undefined; }
    ball.vx *= slower / speed; ball.vy *= slower / speed;
    const steps = Math.ceil(slower * dt / 3);
    for (let n = 0; n < steps; n++) {
        const was = { x: ball.x, y: ball.y };
        ball.x += ball.vx * dt / steps; ball.y += ball.vy * dt / steps;
        if (ball.x < BALL || ball.x > w - BALL) { ball.x = clamp(ball.x, BALL, w - BALL); ball.vx *= -.75; hit = true; }
        if (ball.y < BALL || ball.y > h - BALL) { ball.y = clamp(ball.y, BALL, h - BALL); ball.vy *= -.75; hit = true; }
        for (const b of walls) {
            const dx = ball.x - clamp(ball.x, b.x, b.x + b.w), dy = ball.y - clamp(ball.y, b.y, b.y + b.h), far = Math.hypot(dx, dy);
            if (far >= BALL) continue;
            if (!far) { ball.x = was.x; ball.y = was.y; ball.vx *= -.5; ball.vy *= -.5; hit = b; break; }   // (never inside one)
            const nx = dx / far, ny = dy / far, into = ball.vx * nx + ball.vy * ny;
            ball.x += nx * (BALL - far); ball.y += ny * (BALL - far);
            if (into >= 0) continue;
            const back = (b.bouncy ? 2 : 1.75) * into;
            ball.vx -= back * nx; ball.vy -= back * ny;
            hit = b;
        }
        // squeezed between two things: back to where it was
        if (ball.x < BALL || ball.x > w - BALL || ball.y < BALL || ball.y > h - BALL || walls.some(b => distance(b, ball.x, ball.y) < BALL - 1)) {
            ball.x = was.x; ball.y = was.y; ball.vx *= -.5; ball.vy *= -.5;
        }
    }
    return hit;
}
/** in the hole? Too fast and it rolls right over it */
export const sinks = (ball: Ball, hole: At) => Math.hypot(ball.x - hole.x, ball.y - hole.y) < HOLE - 1 && Math.hypot(ball.vx, ball.vy) < SINKS;

// ---------- playing ----------
interface Options {
    /** the chat, if there's one open */
    chat(): Element | null | undefined;
    look(): string;
    /** you're playing (or not anymore), so your real animal isn't there */
    playing(on: boolean): void;
    /** all three holes alone. hits for each one, and if they all went in. Says something about it */
    finished(hits: number, all: boolean): string;
}

/** the part of the window the course is on */
export function fieldOf(chat: Element | null | undefined) {
    for (let el = chat; el && el !== document.body; el = el.parentElement) {
        if (el !== chat && !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
        const r = el.getBoundingClientRect(), x = Math.max(0, r.left), y = Math.max(0, r.top), w = Math.min(innerWidth, r.right) - x, h = Math.min(innerHeight, r.bottom) - y;
        if (r.height <= innerHeight * 1.05 && w >= 260 && h >= 240) return { x, y, w, h };
    }
    // no chat open: the middle of the window
    const w = Math.min(innerWidth - 20, 900), h = Math.min(innerHeight - 20, 640);
    return { x: (innerWidth - w) / 2, y: (innerHeight - h) / 2, w, h };
}

export class Golf {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private race?: Match;
    private course!: Course;
    private size = { x: 0, y: 0, w: 0, h: 0 };
    private ball: Ball = { x: 0, y: 0, vx: 0, vy: 0 };
    private hole = 0;
    private hits: number[] = [];
    private missed = false;      // one of them didn't go in
    private state: "aim" | "roll" | "sunk" | "end" = "aim";
    private since = 0;
    private aim?: { x: number; y: number; power: number; };   // which way, and 0 to 1
    private from?: At;           // where you started dragging
    private turned = 0;
    private dazed = 0;
    private frame = 0;
    private timer = 0;
    private last = 0;
    private until = 0;
    private me!: Mannequin;
    private them?: Mannequin;
    private shown?: At;          // where the friend's ball is drawn
    private lines!: CanvasRenderingContext2D;

    constructor(private o: Options) { this.style.textContent = PIXEL_CSS + CSS; }

    get open() { return !!this.root; }

    start(race?: Match) {
        this.stop();
        const field = this.size = fieldOf(this.o.chat()), w = Math.round(field.w), h = Math.round(field.h - HUD), top = field.y + HUD;
        const inside = (b: Box) => b.x + b.w > field.x && b.x < field.x + w && b.y + b.h > top && b.y < top + h;
        const here = <T extends Box>(b: T): T => ({ ...b, x: b.x - field.x, y: b.y - top });
        const seed = race?.seed ?? `${Math.random()}`, seenWords = readWords(document.getElementById("app-mount") ?? document.body).filter(inside).map(here);
        const seenPictures = [...document.querySelectorAll<HTMLImageElement | HTMLVideoElement>("#app-mount img, #app-mount video")].flatMap(el => {
            const r = el.getBoundingClientRect(), over = document.elementFromPoint(r.left + r.width / 2, clamp(r.top + r.height / 2, 0, innerHeight - 1)), b = { x: r.left, y: r.top, w: r.width, h: r.height };
            // (is it really there, or scrolled away?)
            return r.width >= 14 && r.height >= 14 && inside(b) && over && (over === el || over.contains(el) || !!el.parentElement?.parentElement?.contains(over)) ? [{ ...here(b), el }] : [];
        });
        const { words, pictures } = spread(seed, seenWords, seenPictures, w);
        this.race = race;
        this.size = { x: field.x, y: field.y, w, h };
        this.course = makeCourse(seed, words, pictures.map(({ x, y, w, h }) => ({ x, y, w, h })), w, h);
        this.hole = 0;
        this.hits = [0];
        this.missed = false;
        this.shown = undefined;
        this.build(words, pictures);
        this.ball = { ...this.course.points[0], vx: 0, vy: 0 };
        this.until = race ? Date.now() + TIME * 1000 : 0;
        this.o.playing(true);
        this.ready();
        this.timer = window.setInterval(this.tell, 500);
        this.last = performance.now();
        this.frame = requestAnimationFrame(this.step);
        document.addEventListener("keydown", this.escape, true);
        window.addEventListener("resize", this.fit);
    }

    /** a game against a friend that isn't over counts as giving up */
    stop() {
        const { race, root } = this;
        if (!root) return;
        cancelAnimationFrame(this.frame);
        clearInterval(this.timer);
        document.removeEventListener("keydown", this.escape, true);
        window.removeEventListener("resize", this.fit);
        root.remove();
        this.style.remove();
        this.root = this.race = this.from = this.aim = this.them = undefined;
        this.o.playing(false);
        race?.done(GAVE_UP);
    }

    private build(words: Word[], pictures: (Box & { el: HTMLImageElement | HTMLVideoElement; })[]) {
        const { w, h } = this.size, el = this.root = document.createElement("div");
        document.head.append(this.style);
        el.className = "vc-px vc-golf";
        el.tabIndex = -1;
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", "Mini golf");
        el.innerHTML = '<div class="vc-px-head"><b></b><span role="status" aria-live="polite"></span><button type="button" class="vc-golf-again">Again!</button><button type="button" class="vc-golf-x" aria-label="Stop">✕</button></div><div class="vc-golf-field"><canvas></canvas><div class="vc-golf-hole"><canvas></canvas><canvas></canvas></div><canvas class="vc-golf-aim"></canvas></div>';
        const field = el.querySelector<HTMLElement>(".vc-golf-field")!, [ground, cup, flag, lines] = el.querySelectorAll("canvas");
        el.style.width = `${w}px`; field.style.height = `${h}px`;
        drawCourse(ground, w, h, this.course.walls, words, pictures);
        drawCup(cup); drawFlag(flag);
        const sharp = Math.min(2, devicePixelRatio || 1);
        lines.width = w * sharp; lines.height = h * sharp;
        this.lines = lines.getContext("2d")!;
        this.lines.scale(sharp, sharp);
        if (this.race) field.append(this.player(this.them = new Mannequin(1), this.race.look, this.race.name));
        field.append(this.player(this.me = new Mannequin(1), this.o.look()));
        el.querySelector<HTMLElement>(".vc-golf-x")!.onclick = () => this.stop();
        el.querySelector<HTMLElement>(".vc-golf-again")!.onclick = () => this.start();
        field.addEventListener("pointerdown", this.down);
        field.addEventListener("pointermove", this.drag);
        field.addEventListener("pointerup", this.up);
        field.addEventListener("pointercancel", this.letGo);
        el.addEventListener("keydown", this.keys);
        document.body.append(el);
        pixelate(el);
        this.fit();
        el.focus({ preventScroll: true });
    }
    private player(m: Mannequin, look: string, name = "") {
        const el = document.createElement("div");
        el.className = `vc-golf-ball${name ? " vc-golf-them" : ""}`;
        m.look(look);
        m.pose("idle", 0);
        el.append(m.el);
        if (name) { const tag = document.createElement("span"); tag.textContent = name; el.append(tag); el.style.display = "none"; }
        return el;
    }

    /** the window can get smaller while you play */
    private fit = () => {
        const { x, y, w, h } = this.size, all = h + HUD, scale = Math.min(1, innerWidth / w, innerHeight / all);
        this.root!.style.transform = `translate(${clamp(x, 0, Math.max(0, innerWidth - w * scale))}px, ${clamp(y, 0, Math.max(0, innerHeight - all * scale))}px) scale(${scale})`;
    };

    private get now() { return this.hits[this.hole]; }
    private get total() { return this.hits.reduce((a, b) => a + b, 0); }
    private say(text: string) { const el = this.root?.querySelector(".vc-px-head span"); if (el && el.textContent !== text) el.textContent = text; }
    private title() {
        const left = this.until ? Math.max(0, Math.ceil((this.until - Date.now()) / 1000)) : 0, text = `Hole ${this.hole + 1} of ${HOLES}  ·  ${this.now} hit${this.now === 1 ? "" : "s"}${this.hole ? `  ·  ${this.total} in total` : ""}${this.until ? `  ·  ${Math.floor(left / 60)}:${`${left % 60}`.padStart(2, "0")}` : ""}`;
        const el = this.root!.querySelector("b")!;
        if (this.state !== "end" && el.textContent !== text) el.textContent = text;
    }

    /** on to the next shot */
    private ready() {
        const hole = this.course.points[this.hole + 1], el = this.root!.querySelector<HTMLElement>(".vc-golf-hole")!;
        this.state = "aim";
        el.style.transform = `translate(${hole.x}px, ${hole.y}px)`;
        if (!this.hole && !this.now) this.say("Drag back anywhere and let go!");
        this.title();
    }

    // ---------- hitting ----------
    private spot(e: PointerEvent): At {
        const r = this.root!.querySelector(".vc-golf-field")!.getBoundingClientRect(), scale = r.width / this.size.w || 1;
        return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
    }
    private down = (e: PointerEvent) => {
        if (e.button || this.state === "end") return;
        e.preventDefault();
        this.root!.focus({ preventScroll: true });
        if (this.state !== "aim") return;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        this.from = this.spot(e);
        this.aim = undefined;
    };
    private drag = (e: PointerEvent) => {
        if (!this.from) return;
        const p = this.spot(e), dx = this.from.x - p.x, dy = this.from.y - p.y, far = Math.hypot(dx, dy);
        this.aim = far < 10 ? undefined : { x: dx / far, y: dy / far, power: Math.min(1, far / PULL) };
        this.drawAim();
    };
    private up = (e: PointerEvent) => { this.drag(e); if (this.from) this.hit(); };
    private letGo = () => { this.from = this.aim = undefined; this.drawAim(); };

    /** with the arrow keys: left and right turn, up and down are harder and softer */
    private keys = (e: KeyboardEvent) => {
        if ((e.target as Element).closest("button")) return e.stopPropagation();
        const turn = { ArrowLeft: -1, ArrowRight: 1 }[e.key], power = { ArrowUp: 1, ArrowDown: -1 }[e.key], go = e.key === "Enter" || e.key === " ";
        if (!turn && !power && !go) return;
        e.preventDefault(); e.stopPropagation();
        if (this.state !== "aim" || this.from) return;
        if (go) return this.aim && !e.repeat ? this.hit() : undefined;
        const hole = this.course.points[this.hole + 1], a = this.aim ? Math.atan2(this.aim.y, this.aim.x) + (turn ?? 0) * (e.shiftKey ? .01 : .06) : Math.atan2(hole.y - this.ball.y, hole.x - this.ball.x);
        this.aim = { x: Math.cos(a), y: Math.sin(a), power: clamp((this.aim?.power ?? .5) + (this.aim ? power ?? 0 : 0) * .05, .05, 1) };
        this.drawAim();
    };
    private escape = (e: KeyboardEvent) => {
        if (e.key !== "Escape") return;
        e.preventDefault(); e.stopPropagation();
        if (this.from) this.letGo(); else this.stop();
    };

    private hit() {
        const { aim } = this;
        this.from = this.aim = undefined;
        this.drawAim();
        if (!aim || this.state !== "aim") return;
        const speed = 60 + aim.power * (FASTEST - 60);
        this.ball.vx = aim.x * speed; this.ball.vy = aim.y * speed;
        this.hits[this.hole]++;
        this.state = "roll";
        this.say("");
        this.title();
    }

    /** dots where it's going to roll, but not all the way */
    private drawAim() {
        const g = this.lines, { w, h } = this.size;
        g.clearRect(0, 0, w, h);
        if (!this.aim) return;
        const { x, y, power } = this.aim, speed = 60 + power * (FASTEST - 60), ghost = { ...this.ball, vx: x * speed, vy: y * speed };
        for (let n = 1; n <= 28; n++) {
            rollOn(ghost, this.course.walls, w, h, 1 / 60);
            if (n % 2) continue;
            g.fillStyle = "#120d1c"; g.fillRect(Math.round(ghost.x) - 4, Math.round(ghost.y) - 4, 8, 8);
            g.fillStyle = "#fff"; g.fillRect(Math.round(ghost.x) - 2, Math.round(ghost.y) - 2, 4, 4);
        }
        // how hard
        const left = Math.round(clamp(this.ball.x - 24, 4, w - 52)), top = Math.round(this.ball.y > h - 40 ? this.ball.y - 42 : this.ball.y + 20);
        g.fillStyle = "#120d1c"; g.fillRect(left - 2, top - 2, 52, 12);
        g.fillStyle = power < .5 ? "#6cc04a" : power < .8 ? "#ffd23f" : "#ff4d6d"; g.fillRect(left, top, Math.round(48 * power), 8);
    }

    // ---------- every frame ----------
    private step = (now: number) => {
        if (!this.root) return;
        this.frame = requestAnimationFrame(this.step);
        const dt = Math.min(.05, Math.max(0, (now - this.last) / 1000)), { ball } = this, hole = this.course.points[this.hole + 1];
        this.last = now;
        this.since += dt;
        if (this.state === "roll") {
            // (small steps, so it rolls the same on every computer)
            for (let left = dt; left > 0 && this.state === "roll"; left -= 1 / 120) {
                const speed = Math.hypot(ball.vx, ball.vy), wall = rollOn(ball, this.course.walls, this.size.w, this.size.h, Math.min(left, 1 / 120));
                this.turned += speed * Math.min(left, 1 / 120) / BALL * 57.3 * (ball.vx < 0 ? -1 : 1) * .5;
                if (wall && speed > 300) { this.dazed = 1.1; this.say(wall !== true && wall.bouncy ? "Boing!" : speed > 700 ? "BONK!" : "Bonk!"); }
                if (sinks(ball, hole)) this.sunk();
                else if (!ball.vx && !ball.vy) this.stopped();
            }
        } else if (this.state === "sunk" && this.since > 1.3) this.next();
        this.dazed = Math.max(0, this.dazed - (this.state === "roll" ? 0 : dt));
        this.draw(dt);
    };

    private sunk() {
        const { hole } = this, all = this.now;
        Object.assign(this.ball, this.course.points[hole + 1], { vx: 0, vy: 0 });
        this.state = "sunk";
        this.since = this.dazed = 0;
        this.say(all === 1 ? "HOLE IN ONE!!" : all === 2 ? "Two hits, so good!" : `In! ${all} hits`);
    }
    private stopped() {
        this.state = "aim";
        if (this.now < MOST_HITS) return;
        // enough: they carry it to the next one
        this.hits[this.hole] = MOST_HITS + 1;
        this.missed = true;
        this.say(`That's ${MOST_HITS} hits. This one counts as ${MOST_HITS + 1}`);
        this.state = "sunk";
        this.since = 0;
    }
    private next() {
        Object.assign(this.ball, this.course.points[this.hole + 1], { vx: 0, vy: 0 });
        if (this.hole + 1 >= HOLES) return this.end();
        this.hole++;
        this.hits.push(0);
        this.dazed = 0;
        this.ready();
    }
    private end() {
        const { race, total } = this;
        if (race) {
            this.race = undefined;
            race.done(total);
            return this.stop();
        }
        this.state = "end";
        this.root!.classList.add("vc-golf-end");
        this.root!.querySelector("b")!.textContent = `${total} hits for ${HOLES} holes`;
        this.say(this.o.finished(total, !this.missed));
    }

    /** also when the window is behind another one */
    private tell = () => {
        if (!this.root) return;
        const { race, ball, size } = this;
        if (!race) return;
        if (Date.now() >= this.until) {
            // time's up: what's left counts as missed
            const inHole = this.state === "sunk";
            if (!inHole) this.hits[this.hole] = MOST_HITS + 1;
            while (this.hits.length < HOLES) this.hits.push(MOST_HITS + 1);
            return this.end();
        }
        this.title();
        race.tell({ hole: this.hole, x: ball.x / size.w, y: ball.y / size.h, hits: this.total });
    };

    private draw(dt: number) {
        const { ball, state } = this, el = this.me.el.parentElement!, rolling = state === "roll", t = this.since;
        const inside = state === "sunk" && !(this.now > MOST_HITS), size = !inside ? 1 : t < .25 ? 1 - t * 4 : t < .8 ? 0 : Math.min(1, (t - .8) * 5), hop = inside && t > .8 ? Math.sin(Math.min(1, (t - .8) * 2) * Math.PI) * 18 : 0;
        if (rolling) this.me.pose("sleeping", 0);
        else if (inside && t > .8 || this.from || this.aim) this.me.pose("alert", 0);
        else if (this.dazed > 0) this.me.pose("tired", 0);
        else this.me.pose("idle", 0);
        el.style.transform = `translate(${(ball.x - 16).toFixed(1)}px, ${(ball.y - 20 - hop).toFixed(1)}px) rotate(${rolling ? Math.round(this.turned) % 360 : 0}deg) scale(${(size * .85).toFixed(2)})`;
        const spot = this.race?.other(), them = this.them?.el.parentElement;
        if (!spot || !them) return;
        const to = { x: spot.x * this.size.w, y: spot.y * this.size.h }, at = this.shown ??= to, far = Math.hypot(to.x - at.x, to.y - at.y), part = Math.min(1, dt * 7);
        at.x += (to.x - at.x) * part; at.y += (to.y - at.y) * part;
        this.them!.pose(far > 6 ? "sleeping" : "idle", 0);
        them.style.display = "";
        them.style.transform = `translate(${(at.x - 16).toFixed(1)}px, ${(at.y - 20).toFixed(1)}px) scale(.85)`;
        const text = `${this.race!.name}, hole ${spot.hole + 1}`, tag = them.querySelector("span")!;
        if (tag.textContent !== text) tag.textContent = text;
    }
}

// ---------- drawing ----------
/** light words on dark blocks. Too dark to read there (Discord's light theme): white */
function readable(g: CanvasRenderingContext2D, colour: string, known: Map<string, string>) {
    let to = known.get(colour);
    if (!to) {
        g.clearRect(0, 0, 1, 1);
        g.fillStyle = "#fff6fb"; g.fillStyle = colour;
        g.fillRect(0, 0, 1, 1);
        const [r, green, b, a] = g.getImageData(0, 0, 1, 1).data;
        known.set(colour, to = a > 90 && r * .3 + green * .6 + b * .1 > 115 ? colour : "#fff6fb");
    }
    return to;
}

function drawCourse(el: HTMLCanvasElement, w: number, h: number, walls: Wall[], words: Word[], pictures: (Box & { el: HTMLImageElement | HTMLVideoElement; })[]) {
    const g = el.getContext("2d")!, sharp = Math.min(2, devicePixelRatio || 1), one = document.createElement("canvas"), probe = one.getContext("2d", { willReadFrequently: true })!, known = new Map<string, string>();
    el.width = w * sharp; el.height = h * sharp;
    g.scale(sharp, sharp);
    g.fillStyle = "#62b04a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#58a342";
    for (let y = 0; y < h; y += 32) for (let x = y / 32 % 2 * 32; x < w; x += 64) g.fillRect(x, y, 32, 32);
    const roll = dice("grass");
    for (let n = 0; n < w * h / 5000; n++) {
        const x = Math.round(roll() * w / 2) * 2, y = Math.round(roll() * h / 2) * 2, flower = roll() < .16;
        g.fillStyle = flower ? ["#fff6fb", "#ffe08a", "#ff9ecb"][Math.floor(roll() * 3)] : "#4a9138";
        g.fillRect(x, y, 2, 4); g.fillRect(x + 4, y + (flower ? 0 : 2), 2, flower ? 4 : 2);
        if (flower) g.fillRect(x + 2, y - 2, 2, 8);
    }
    // all the shadows, then all the edges, so blocks next to each other become one
    const layer = (colour: string, more: number, dx = 0, dy = 0) => { g.fillStyle = colour; for (const b of walls) g.fillRect(Math.round(b.x) - more + dx, Math.round(b.y) - more + dy, Math.round(b.w) + more * 2, Math.round(b.h) + more * 2); };
    layer("#3c7a2d", 1, 4, 5);
    layer("#120d1c", 2);
    layer("#6a5a94", 0);
    g.fillStyle = "#3a3052";
    for (const b of walls) g.fillRect(Math.round(b.x), Math.round(b.y) + 2, Math.round(b.w), Math.round(b.h) - 2);
    for (const p of pictures) {
        if (!walls.some(b => b.bouncy && distance(b, p.x + p.w / 2, p.y + p.h / 2) < 1)) continue;   // (it was in the way)
        try { g.drawImage(p.el, p.x, p.y, p.w, p.h); } catch { /* (it's still loading) */ }
        g.strokeStyle = "#ffe08a"; g.lineWidth = 2;
        g.strokeRect(Math.round(p.x) + 1, Math.round(p.y) + 1, Math.round(p.w) - 2, Math.round(p.h) - 2);
    }
    for (const word of words) {
        const x = word.x + word.w / 2, y = word.y + word.h / 2;
        if (!walls.some(b => distance(b, x, y) === 0 && !b.bouncy)) continue;
        g.font = word.font;
        g.fillStyle = readable(probe, word.colour, known);
        const size = g.measureText(word.text), up = size.fontBoundingBoxAscent, down = size.fontBoundingBoxDescent;
        g.fillText(word.text, word.x, word.y + (word.h - up - down) / 2 + up);
    }
    g.strokeStyle = "#120d1c"; g.lineWidth = 4; g.strokeRect(0, 0, w, h);
}

/** round, but in pixels */
function drawCup(el: HTMLCanvasElement) {
    const g = el.getContext("2d")!, n = HOLE + 1;
    el.width = el.height = n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const far = Math.hypot(x + .5 - n / 2, y + .5 - n / 2);
        if (far > n / 2) continue;
        g.fillStyle = far > n / 2 - 1.2 ? "#d9efc9" : y < n * .4 ? "#0b0811" : "#241c33";
        g.fillRect(x, y, 1, 1);
    }
}
function drawFlag(el: HTMLCanvasElement) {
    const g = el.getContext("2d")!;
    el.width = 13; el.height = 24;
    g.fillStyle = "#120d1c"; g.fillRect(0, 0, 3, 24);
    for (let y = 0; y < 10; y++) { g.fillStyle = "#120d1c"; g.fillRect(2, y, Math.max(1, 11 - Math.abs(y - 4.5) * 2), 1); }
    for (let y = 1; y < 9; y++) { g.fillStyle = y < 5 ? "#ff7fb0" : "#d6487e"; g.fillRect(3, y, Math.max(0, 9 - Math.abs(y - 4.5) * 2), 1); }
    g.fillStyle = "#fff6fb"; g.fillRect(1, 1, 1, 22);
}

const CSS = `
.vc-golf { position: fixed; left: 0; top: 0; z-index: 9998; transform-origin: 0 0; outline: none; user-select: none; }
.vc-golf .vc-px-head { box-sizing: border-box; height: ${HUD}px; display: flex; align-items: center; gap: 12px; padding: 4px 8px 4px 12px; overflow: hidden; white-space: nowrap; }
.vc-golf .vc-px-head b { flex: none; }
.vc-golf .vc-px-head span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; color: #ffe08a; }
.vc-golf .vc-px-head button { flex: none; cursor: pointer; padding: 5px 9px; }
.vc-golf .vc-px-head button:hover { filter: brightness(1.2); }
.vc-golf:not(.vc-golf-end) .vc-golf-again { display: none; }
.vc-golf-field { position: relative; overflow: hidden; cursor: crosshair; touch-action: none; }
.vc-golf-field > canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
.vc-golf-hole, .vc-golf-ball { position: absolute; left: 0; top: 0; pointer-events: none; }
.vc-golf-hole canvas { position: absolute; image-rendering: pixelated; }
.vc-golf-hole canvas:first-child { left: -${HOLE + 1}px; top: -${HOLE + 1}px; width: ${(HOLE + 1) * 2}px; }
.vc-golf-hole canvas:last-child { left: -3px; top: -48px; width: 26px; }
.vc-golf-ball { width: 32px; height: 32px; transform-origin: 16px 20px; }
.vc-golf .vc-dress-man { position: relative; image-rendering: pixelated; }
.vc-golf .vc-dress-man > div { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transform-origin: 0 0; }
.vc-golf-them { opacity: .75; }
.vc-golf-ball > span { position: absolute; left: 50%; top: -14px; transform: translateX(-50%); white-space: nowrap; color: #fff; text-shadow: 2px 0 #000, -2px 0 #000, 0 2px #000, 0 -2px #000; }
`;
