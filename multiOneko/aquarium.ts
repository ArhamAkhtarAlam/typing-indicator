/*
 * The aquarium: fish you caught swim around in a little tank on your screen. You can drag it anywhere.
 * With Edit you choose from everything you ever caught, also while idle fishing.
 * Friends see it when you show it to them (it goes to them as a short code, like an emote).
 * Like cats.ts: no Discord or Vencord code in here.
 */
import { pixelate, PIXEL_CSS } from "./pixel";
import { bookKey, FISH, fishName } from "./games";
import { drawnFish, withoutLetter } from "./fishes";

export const TANK_SIZE = 8;
interface Options {
    fish(): number[];
    save(fish: number[]): void;
    book(): Record<string, number>;   // how many of each you caught
    at(): { x: number; y: number; } | undefined;   // where you put it, as a part of the screen (0 to 1)
    move(at: { x: number; y: number; }): void;
    showFriends(): void;
    opened(open: boolean): void;   // you opened it or put it away
}

/** the fish as a seed for friends: two letters each */
export const tankSeed = (fish: number[]) => fish.slice(0, TANK_SIZE).map(n => n.toString(36).padStart(2, "0")).join("") || "0";
export function readTank(seed: string) {
    const fish: number[] = [];
    for (let i = 0; i + 1 < seed.length && fish.length < TANK_SIZE; i += 2) {
        const n = parseInt(seed.slice(i, i + 2), 36);
        if (fishName(n)) fish.push(n);
    }
    return fish;
}
const sprite = (n: number) => fishName(n)!.split(" ")[0];
const TITLE = `${drawnFish(19)} `;   // (the tropical fish)
const label = (n: number) => fishName(n)!.split(" ").slice(1).join(" ");

export class Aquarium {
    private mine?: HTMLDivElement;
    private visits = new Map<string, { el: HTMLDivElement; timer: number; }>();
    private style = document.createElement("style");
    private hidden = false;
    private picked = -1;
    private editing = false;

    constructor(private o: Options) {
        this.style.textContent = CSS + PIXEL_CSS;
    }

    start(open: boolean) {
        document.head.append(this.style);
        if (open) this.show();
    }

    get open() { return !!this.mine; }

    stop() {
        this.close();
        for (const id of [...this.visits.keys()]) this.endVisit(id);
        this.style.remove();
    }

    /** !hide: none at all for a while */
    hide(on: boolean) {
        this.hidden = on;
        if (this.mine) this.mine.style.display = on ? "none" : "";
        if (on) for (const id of [...this.visits.keys()]) this.endVisit(id);
    }

    /** a new fish. False if it's full */
    keep(n: number) {
        const list = this.o.fish();
        if (list.length >= TANK_SIZE) return false;
        this.o.save([...list, n]);
        this.show();
        return true;
    }

    show() {
        if (!this.mine) {
            const el = this.mine = tank(`${TITLE}Your tank`);
            el.classList.add("vc-tank-mine");
            el.style.display = this.hidden ? "none" : "";
            const at = this.o.at();
            this.place(el, at ? at.x * innerWidth : innerWidth - 332, at ? at.y * innerHeight : innerHeight - 260);
            const head = el.querySelector<HTMLElement>(".vc-tank-head")!;
            const buttons = document.createElement("span");
            buttons.append(button("Choose what swims in it", "Edit", () => this.edit(!this.editing)), button("Show friends", "📣", () => this.o.showFriends()), button("Put it away", "✕", () => { this.close(); this.o.opened(false); }));
            head.append(buttons);
            this.drag(el, head);
            document.body.append(el);
        }
        this.fill(this.mine, this.o.fish(), true);
        this.choices();
    }

    /** choose from everything you caught */
    edit(on: boolean) {
        this.editing = on;
        this.picked = -1;
        this.show();
        const el = this.mine!;
        this.place(el, el.offsetLeft, el.offsetTop);   // (it got bigger, so it may not fit there anymore)
    }
    /** you caught something new */
    refresh() { if (this.mine && this.editing) this.choices(); }

    /** which ones you have that aren't in the tank already */
    private spare() {
        const book = this.o.book(), here = this.o.fish().map(n => Math.floor(n / 16));
        return FISH.map((_, i) => ({ i, left: (book[bookKey(i)] ?? 0) - here.filter(k => k === i).length })).filter(f => f.left > 0);
    }
    private choices() {
        const el = this.mine!, old = el.querySelector(".vc-tank-box"), toggle = el.querySelector<HTMLElement>(".vc-tank-head button")!;
        toggle.textContent = this.editing ? "Done" : "Edit";
        toggle.setAttribute("aria-pressed", `${this.editing}`);
        if (!this.editing) return old?.remove();
        const box = document.createElement("div"), spare = this.spare(), full = this.o.fish().length >= TANK_SIZE, scrolled = old?.scrollTop ?? 0;
        box.className = "vc-tank-box";
        for (const { i, left } of spare) {
            const b = button(`Add: ${FISH[i][1]} (you have ${left})`, FISH[i][0], () => {
                // (it's in a different mood every time)
                if (this.o.fish().length < TANK_SIZE) this.keep(i * 16 + Math.floor(Math.random() * 16));
            });
            b.disabled = full;
            b.append(Object.assign(document.createElement("small"), { textContent: `${left}` }));
            box.append(b);
        }
        if (!spare.length) box.textContent = this.o.fish().length ? "Everything you caught is in the tank!" : "Catch some fish first: !emote fish";
        if (old) old.replaceWith(box); else el.append(box);
        box.scrollTop = scrolled;
    }

    close() {
        this.editing = false;
        this.mine?.remove();
        this.mine = undefined;
        this.picked = -1;
    }

    /** a friend shows you theirs, for a little while */
    visit(id: string, name: string, fish: number[]) {
        if (this.hidden) return;
        this.endVisit(id);
        const el = tank(`${TITLE}${name}'s aquarium`);
        el.classList.add("vc-tank-visit");
        const n = this.visits.size;
        this.place(el, innerWidth / 2 - 130 + n * 30, 70 + n * 30);
        el.querySelector(".vc-tank-head")!.append(button("Close", "✕", () => this.endVisit(id)));
        this.fill(el, fish, false);
        document.body.append(el);
        this.visits.set(id, { el, timer: window.setTimeout(() => this.endVisit(id), 25_000) });
    }
    private endVisit(id: string) {
        const v = this.visits.get(id);
        if (!v) return;
        clearTimeout(v.timer);
        v.el.remove();
        this.visits.delete(id);
    }

    private place(el: HTMLElement, x: number, y: number) {
        el.style.left = `${Math.round(Math.min(Math.max(0, x), innerWidth - Math.max(268, el.offsetWidth + 8)))}px`;   // (never off the screen)
        el.style.top = `${Math.round(Math.min(Math.max(0, y), innerHeight - Math.max(150, el.offsetHeight + 8)))}px`;
    }

    private drag(el: HTMLElement, handle: HTMLElement) {
        handle.addEventListener("pointerdown", e => {
            if ((e.target as HTMLElement).closest("button")) return;
            e.preventDefault();
            const dx = e.clientX - el.offsetLeft, dy = e.clientY - el.offsetTop;
            handle.setPointerCapture(e.pointerId);
            const move = (m: PointerEvent) => this.place(el, m.clientX - dx, m.clientY - dy);
            const up = () => {
                handle.removeEventListener("pointermove", move);
                handle.removeEventListener("pointerup", up);
                this.o.move({ x: el.offsetLeft / innerWidth, y: el.offsetTop / innerHeight });
            };
            handle.addEventListener("pointermove", move);
            handle.addEventListener("pointerup", up);
        });
    }

    /** the fish swim at different heights and speeds. Click one to see what it is (and let it go, in yours) */
    private fill(el: HTMLElement, fish: number[], mine: boolean) {
        const water = el.querySelector(".vc-tank-water")!, note = el.querySelector(".vc-tank-note")!;
        water.querySelectorAll(".vc-tank-fish").forEach(f => f.remove());
        fish.forEach((n, i) => {
            const f = document.createElement("button"), inner = document.createElement("span");
            f.type = "button";
            f.className = "vc-tank-fish";
            f.title = label(n);
            f.setAttribute("aria-label", label(n));
            inner.textContent = sprite(n);
            f.append(inner);
            // the same fish swim the same way every time
            const r = (k: number) => ((n * 7919 + i * 104729 + k * 31337) % 1000) / 1000;
            f.style.top = `${8 + r(1) * 58}px`;
            f.style.setProperty("--i", `${i}`);
            f.style.animationDuration = `${7 + r(2) * 9}s`;
            f.style.animationDelay = `${-r(3) * 16}s`;
            f.addEventListener("click", () => {
                if (!mine) { note.textContent = `${sprite(n)} ${label(n)}`; return; }
                if (this.editing) return this.takeOut(i);
                this.picked = this.picked === i ? -1 : i;
                this.note(el, fish);
            });
            water.append(f);
        });
        if (mine) this.note(el, fish);
        else note.textContent = fish.length ? `${fish.length} fish · click one to see it` : "It's empty!";
    }

    /** you still have it, so it can go back in later */
    private takeOut(i: number) {
        const list = this.o.fish();
        list.splice(i, 1);
        this.picked = -1;
        this.o.save(list);
        this.show();
    }

    private note(el: HTMLElement, fish: number[]) {
        const note = el.querySelector(".vc-tank-note")!;
        note.replaceChildren();
        const n = fish[this.picked];
        if (this.editing) {
            note.textContent = fish.length >= TANK_SIZE ? "Full! Click one in the water to take it out" : `${fish.length} of ${TANK_SIZE} · click to change it`;
            return;
        }
        if (n === undefined) {
            this.picked = -1;
            note.textContent = fish.length ? `${fish.length} of ${TANK_SIZE} · click a fish` : "Empty! Click Edit to put fish in it";
            return;
        }
        note.append(`${sprite(n)} ${label(n)} `, button("Take it out of the tank", "Take out", () => this.takeOut(this.picked)));
    }
}

function tank(title: string) {
    const el = document.createElement("div");
    el.className = "vc-tank vc-px";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", withoutLetter(title));
    el.innerHTML = `<div class="vc-tank-head"><b></b></div><div class="vc-tank-water"><i></i><i></i><i></i><u></u><u></u><u></u></div><div class="vc-tank-note" aria-live="polite"></div>`;
    el.querySelector("b")!.textContent = title;
    pixelate(el);
    return el;
}

function button(hint: string, text: string, click: () => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.title = hint;
    b.setAttribute("aria-label", hint);
    b.addEventListener("click", click);
    return b;
}

const CSS = `
.vc-tank { position: fixed; z-index: 9997; width: 260px; border: 2px solid #000; border-radius: 10px; background: #1e1f24f2; color: #f2f3f5; box-shadow: 0 6px 20px #0008; font: 500 12px/1.3 var(--font-primary, sans-serif); overflow: hidden; }
.vc-tank-mine { width: 300px; --far: 262px; }
.vc-tank-visit { animation: vc-tank-in .25s ease-out; z-index: 9999; }
@keyframes vc-tank-in { from { transform: translateY(-12px); opacity: 0; } }
.vc-tank-head { display: flex; align-items: center; gap: 4px; padding: 4px 6px; background: #2b2d33; cursor: grab; user-select: none; }
.vc-tank-visit .vc-tank-head { cursor: default; }
.vc-tank-head b { flex: 1; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vc-tank button { font: inherit; color: #f2f3f5; background: #3a3c44; border: 2px solid #000; border-radius: 6px; padding: 0 5px; cursor: pointer; }
.vc-tank button:hover { filter: brightness(1.2); }
.vc-tank button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
.vc-tank-head span { display: flex; gap: 3px; }
.vc-tank-water { position: relative; height: 96px; border-top: 2px solid #000; border-bottom: 2px solid #000; background: linear-gradient(#7cd0f5, #3a8fd0 70%, #2f6fb0 82%, #e8cf8f 82%, #d9b86f); overflow: hidden; }
.vc-tank-water i { position: absolute; bottom: 10px; width: 6px; height: 34px; border-radius: 6px 6px 0 0; background: #2e9b4f; border: 1px solid #0a4d22; transform-origin: bottom; animation: vc-tank-weed 3s ease-in-out infinite alternate; }
.vc-tank-water i:nth-child(1) { left: 14px; } .vc-tank-water i:nth-child(2) { left: 22px; height: 24px; animation-delay: -1s; } .vc-tank-water i:nth-child(3) { right: 20px; height: 40px; animation-delay: -2s; }
.vc-tank-water u { position: absolute; bottom: 12px; width: 5px; height: 5px; border-radius: 50%; border: 1px solid #ffffffb0; text-decoration: none; animation: vc-tank-bubble 4s linear infinite; }
.vc-tank-water u:nth-of-type(1) { left: 60%; } .vc-tank-water u:nth-of-type(2) { left: 64%; animation-delay: -1.3s; } .vc-tank-water u:nth-of-type(3) { left: 30%; animation-delay: -2.6s; }
.vc-tank .vc-tank-fish { position: absolute; left: 0; padding: 0; border: 0; background: none; font-size: 20px; line-height: 1; animation: vc-tank-swim 10s linear infinite; }
.vc-tank-fish span { display: inline-block; animation: inherit; animation-name: vc-tank-turn; }
@keyframes vc-tank-swim { 0% { transform: translateX(4px); } 50% { transform: translateX(var(--far, 228px)); } 100% { transform: translateX(4px); } }
@keyframes vc-tank-turn { 0%, 49.9% { transform: scaleX(-1); } 50%, 100% { transform: scaleX(1); } }
@keyframes vc-tank-weed { from { transform: rotate(-8deg); } to { transform: rotate(8deg); } }
@keyframes vc-tank-bubble { from { transform: translateY(0); opacity: 1; } to { transform: translateY(-80px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .vc-tank *, .vc-tank-fish span { animation: none !important; } .vc-tank .vc-tank-fish { left: calc(var(--i, 0) * 24px + 8px); } }
.vc-tank-box { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; max-height: 172px; overflow-y: auto; padding: 8px; border-top: 2px solid #000; text-align: center; }
.vc-tank-box:not(:has(button)) { display: block; }
.vc-tank .vc-tank-box button { position: relative; display: flex; align-items: center; justify-content: center; min-height: 40px; padding: 2px; margin: 0; }
.vc-tank .vc-tank-box button:disabled { opacity: .45; cursor: default; }
.vc-tank-box small { position: absolute; right: 2px; bottom: 0; }
.vc-tank-note { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 22px; padding: 3px 6px; text-align: center; }
`;
