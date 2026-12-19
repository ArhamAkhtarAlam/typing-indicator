/*
 * The cats themselves. No Discord or Vencord code in here, so it also runs on a plain page for testing.
 *
 * How a cat moves, naps and scratches is from oneko.js (https://github.com/adryd325/oneko.js), which is also what
 * Vencord's oneko plugin runs. Copyright (c) 2022 adryd, MIT License. Changed here to have more than one cat.
 */

import { SPRITE } from "./sprite";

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

const CSS = `
#vc-cats { position: fixed; inset: 0; z-index: 9998; overflow: hidden; pointer-events: none; }
.vc-cat { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transition: opacity .4s; }
.vc-cat-body { width: 32px; height: 32px; image-rendering: pixelated; background-image: url(${SPRITE}); background-blend-mode: multiply; mask-image: url(${SPRITE}); }
.vc-cat-name { position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); max-width: 190px; padding: 1px 6px; border-radius: 8px; overflow: hidden;
    background: #000a; color: #fff; font: 500 10px/1.4 var(--font-primary, sans-serif); white-space: nowrap; text-overflow: ellipsis; }
.vc-cat-heart { position: absolute; left: 10px; top: -4px; font-size: 13px; animation: vc-cat-heart 1.2s ease-out forwards; }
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

    constructor(x: number, y: number) {
        this.x = this.tx = x; this.y = this.ty = y;
        this.el.className = "vc-cat";
        this.body.className = "vc-cat-body";
        this.tag.className = "vc-cat-name";
        this.el.append(this.body, this.tag);
        this.sprite("idle", 0);
        this.move();
    }

    look(coat: string, name: string) {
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

    step() {
        this.frames++;
        if (this.noteUntil && Date.now() >= this.noteUntil) { this.noteUntil = 0; this.label(); }
        if (this.asleep) {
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
        const way = (dy / far > 0.5 ? "N" : dy / far < -0.5 ? "S" : "") + (dx / far > 0.5 ? "W" : dx / far < -0.5 ? "E" : "");
        this.sprite(way, this.frames);
        this.x = Math.min(Math.max(16, this.x - dx / far * SPEED), innerWidth - 16);
        this.y = Math.min(Math.max(16, this.y - dy / far * SPEED), innerHeight - 16);
        this.move();
    }

    private heart() {
        if (!this.el.isConnected) return;
        const el = document.createElement("div");
        el.className = "vc-cat-heart";
        el.textContent = pick(["❤️", "💕", "💖"]);
        el.style.setProperty("--dx", `${Math.random() * 36 - 18}px`);
        el.addEventListener("animationend", () => el.remove());
        this.el.append(el);
    }

    hearts(n: number) {
        for (let i = 0; i < n; i++) setTimeout(() => this.heart(), i * 160);
    }

    pet(note?: string) {
        this.held = 14;
        this.hearts(5);
        if (note) this.label(note);
    }
}

export interface Friend { id: string; x: number; y: number; coat: string; name: string; asleep: boolean; }   // x, y: 0 to 1

export class Cats {
    private root?: HTMLDivElement;
    private style?: HTMLStyleElement;
    private cats = new Map<string, Cat>();
    private timer?: number;
    private cuddled = new Map<string, number>();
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

    sleepMine(asleep: boolean) {
        const mine = this.cats.get("me");
        if (mine) mine.asleep = asleep;
    }

    private step = () => {
        for (const cat of this.cats.values()) cat.step();
        // two cats resting next to each other like each other (at most one heart per pair every 20 seconds)
        const list = [...this.cats];
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
            const [a, ca] = list[i], [b, cb] = list[j];
            if (ca.idleTime < 15 || cb.idleTime < 15 || Math.hypot(ca.x - cb.x, ca.y - cb.y) > 60) continue;
            const key = `${a} ${b}`, now = Date.now();
            if (now - (this.cuddled.get(key) ?? 0) < 20_000) continue;
            this.cuddled.set(key, now);
            ca.hearts(1); cb.hearts(1);
        }
    };
}
