/*
 * Hide and seek: whoever hides picks the spot. All the good ones on your screen light up, and you click one.
 */

import { hidingPlaces } from "./cats";
import { pixelate, PIXEL_CSS } from "./pixel";

const TIME = 25;   // seconds to choose, then it's a random one

/** where it is on the screen, 0 to 1. Everyone's window is different, so on theirs it's the nearest thing to hide behind */
export interface Spot { x: number; y: number; }
const two = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1295).toString(36).padStart(2, "0");
export const spotSeed = (s: Spot) => two(s.x) + two(s.y);
export const readSpot = (seed: string): Spot | undefined => /^[0-9a-z]{4}$/.test(seed) ? { x: parseInt(seed.slice(0, 2), 36) / 1295, y: parseInt(seed.slice(2), 36) / 1295 } : undefined;

export class HidingPicker {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private timer = 0;
    private done?: (spot?: Spot) => void;

    constructor() { this.style.textContent = PIXEL_CSS + CSS; }
    get open() { return !!this.root; }

    /** nothing back = you don't want to */
    choose(title: string, done: (spot?: Spot) => void) {
        if (this.root) return done();
        this.done = done;
        document.head.append(this.style);
        const el = this.root = document.createElement("div"), box = document.createElement("div"), head = document.createElement("b"), text = document.createElement("p"), row = document.createElement("div");
        el.className = "vc-px vc-hiding";
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", title);
        el.addEventListener("keydown", this.onKey);
        box.className = "vc-px-window";
        head.textContent = title;
        let left = TIME;
        const say = () => { text.textContent = `Click a glowing spot to hide there! ${left}`; };
        say();
        const button = (label: string, click: () => void) => {
            const b = document.createElement("button");
            b.type = "button"; b.textContent = label; b.onclick = click;
            return b;
        };
        const random = button("Random", () => this.random());
        random.className = "vc-cat-yes";
        row.append(random, button("Not now", () => this.finish()));
        box.append(head, text, row);
        el.append(box);
        document.body.append(el);
        this.draw();
        pixelate(el);
        window.addEventListener("resize", this.draw);
        this.timer = window.setInterval(() => { if (--left > 0) say(); else this.random(); }, 1000);
        random.focus();
    }

    close() { this.finish(); }

    private onKey = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === "Escape") this.finish(); };
    private random() { const all = hidingPlaces(); this.finish(all.length ? middle(all[Math.floor(Math.random() * all.length)]) : { x: Math.random(), y: 1 }); }
    private finish(spot?: Spot) {
        const { done } = this;
        if (!this.root) return;
        clearInterval(this.timer);
        window.removeEventListener("resize", this.draw);
        this.root.remove();
        this.style.remove();
        this.root = this.done = undefined;
        done?.(spot);
    }

    // a button on top of everything you can hide behind, so the real one isn't clicked
    private draw = () => {
        const root = this.root!;
        root.querySelectorAll(".vc-hiding-spot").forEach(b => b.remove());
        hidingPlaces().slice(0, 60).forEach((r, n) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "vc-hiding-spot";
            b.setAttribute("aria-label", `Hiding spot ${n + 1}`);
            Object.assign(b.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
            b.onclick = () => this.finish(middle(r));
            root.append(b);
        });
    };
}
const middle = (r: DOMRect): Spot => ({ x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight });

const CSS = `
.vc-hiding > * { position: fixed; z-index: 10001; }
.vc-hiding > .vc-px-window { left: 50%; top: 76px; transform: translateX(-50%); padding: 12px 16px; text-align: center; z-index: 10002; }
.vc-hiding p { margin: 6px 0 10px; color: #ffe08a; }
.vc-hiding button { cursor: pointer; padding: 5px 10px; }
.vc-hiding .vc-px-window > div { display: flex; justify-content: center; gap: 8px; }
.vc-px.vc-hiding > .vc-hiding-spot { margin: 0; padding: 0; box-sizing: border-box; background: #ffe08a30; box-shadow: 0 -2px #ffe08a, 0 2px #ffe08a, -2px 0 #ffe08a, 2px 0 #ffe08a; animation: vc-hiding 1s steps(2) infinite; }
.vc-px.vc-hiding > .vc-hiding-spot:is(:hover, :focus-visible) { background: #ff7fb080; box-shadow: 0 -4px #ff7fb0, 0 4px #ff7fb0, -4px 0 #ff7fb0, 4px 0 #ff7fb0; animation: none; }
@keyframes vc-hiding { 50% { background: #ffe08a60; } }
@media (prefers-reduced-motion: reduce) { .vc-px.vc-hiding > .vc-hiding-spot { animation: none; } }
`;
