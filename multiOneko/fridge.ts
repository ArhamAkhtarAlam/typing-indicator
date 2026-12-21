/*
 * What you baked and saved for later: eat it, share it, give it away or sell it for pretend coins.
 * No Discord or Vencord code in here. index.ts saves what's in it and talks to your friends.
 */

import { coins, MAX_PAY } from "./coins";
import { pixelate, PIXEL_CSS } from "./pixel";
import { DISHES, treat } from "./things";

/** a food is one number: which dish, and if it's the most beautiful one ever. (Burnt things don't go in the fridge) */
export const foodOf = (dish: number, how: number) => dish * 2 + how - 1;
export const isFood = (food: unknown): food is number => Number.isInteger(food) && (food as number) >= 0 && (food as number) < DISHES.length * 2;
export const plate = (food: number) => treat(food >> 1, food % 2 + 1);
/** "a beautiful cake", "cookies" */
export const aFood = (food: number) => `${["cake", "pizza", "mooncake"].includes(DISHES[food >> 1]) ? "a " : ""}${foodName(food)}`;
export const foodName = (food: number) => `${food % 2 ? "beautiful " : ""}${DISHES[food >> 1]}`;
/** what it's worth, about. You can ask for more or less */
export const worth = (food: number) => food % 2 ? 25 : 10;
export const MAX_FRIDGE = 30;

/** which food and for how much, as the seed of a message */
export const foodSeed = (food: number, price: number, random: string) => `${food.toString(36)}${price.toString(36).padStart(3, "0")}food${random.padEnd(8, "0").slice(0, 8)}`;
export function readFood(seed: unknown) {
    if (typeof seed !== "string" || !/^[0-9a-z]{4}food[0-9a-z]{8}$/.test(seed)) return;
    const food = parseInt(seed[0], 36), price = parseInt(seed.slice(1, 4), 36);
    return isFood(food) && price <= MAX_PAY ? { food, price } : undefined;
}

interface Options {
    foods(): number[];
    coins(): number;
    friends(): { id: string; name: string; }[];
    /** these say what went wrong, or nothing if it worked */
    eat(food: number, friends: string[]): string | undefined;
    give(food: number, friend: string): string | undefined;
    sell(food: number, friend: string, price: number): string | undefined;
}

export class Fridge {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private picked = new Set<string>();
    private at?: { x: number; y: number; };
    private price = "";
    private timer = 0;
    private shown = "";

    constructor(private o: Options) { this.style.textContent = PIXEL_CSS + CSS; }

    get open() { return !!this.root; }

    show() {
        if (this.root) return this.draw();
        document.head.append(this.style);
        const el = this.root = document.createElement("div");
        el.className = "vc-px vc-fridge";
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", "Fridge");
        el.innerHTML = `<div class="vc-px-window"><div class="vc-px-head"><b>Fridge</b><button type="button" data-do="close" aria-label="Close">✕</button></div>
            <div class="vc-fridge-friends" role="group" aria-label="With who"></div><div class="vc-fridge-grid"></div>
            <label class="vc-fridge-price">Sell for <input inputmode="numeric" maxlength="4" aria-label="Price"> coins (empty: 10, beautiful: 25)</label><p class="vc-fridge-note" role="status" aria-live="polite"></p></div>`;
        // keys are for this window, not for the chat behind it
        el.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") this.close(); });
        el.querySelector<HTMLElement>("[data-do=close]")!.onclick = () => this.close();
        const input = el.querySelector("input")!;
        input.value = this.price;
        input.oninput = () => { this.price = input.value = input.value.replace(/\D/g, ""); };
        this.drag(el.querySelector(".vc-px-head")!);
        document.body.append(el);
        this.draw();
        this.say(this.o.foods().length ? "Pick a friend to share it, give it or sell it" : "Bake something with a friend: !emote bake @friend");
        pixelate(el);
        this.place(this.at?.x ?? (innerWidth - el.offsetWidth) / 2, this.at?.y ?? (innerHeight - el.offsetHeight) / 2);
        this.timer = window.setInterval(() => this.refresh(), 1000);   // friends come and go
        el.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
    }
    close() {
        clearInterval(this.timer);
        this.root?.remove();
        this.root = undefined;
        this.style.remove();
    }
    /** something went in or out somewhere else */
    refresh() { if (this.root && this.state() !== this.shown) this.draw(); }

    private state() { return JSON.stringify([this.o.foods(), this.o.friends()]); }
    private place(x: number, y: number) {
        const el = this.root!;
        this.at = { x: Math.max(8, Math.min(x, innerWidth - el.offsetWidth - 12)), y: Math.max(8, Math.min(y, innerHeight - el.offsetHeight - 12)) };
        el.style.left = `${this.at.x}px`; el.style.top = `${this.at.y}px`;
    }
    private drag(head: HTMLElement) {
        head.addEventListener("pointerdown", e => {
            if ((e.target as HTMLElement).closest("button")) return;
            const dx = e.clientX - this.at!.x, dy = e.clientY - this.at!.y;
            head.setPointerCapture(e.pointerId);
            const move = (e: PointerEvent) => this.root && this.place(e.clientX - dx, e.clientY - dy);
            head.addEventListener("pointermove", move);
            head.addEventListener("lostpointercapture", () => head.removeEventListener("pointermove", move), { once: true });
        });
    }
    private say(text: string) { this.root!.querySelector(".vc-fridge-note")!.textContent = text; }

    private draw() {
        const root = this.root!, friends = this.o.friends(), foods = this.o.foods(), had = (document.activeElement as HTMLElement | null)?.dataset?.key;
        this.shown = this.state();
        for (const id of this.picked) if (!friends.some(f => f.id === id)) this.picked.delete(id);
        const button = (key: string, label: string, click: () => void) => {
            const b = document.createElement("button");
            b.type = "button"; b.textContent = label; b.onclick = click; b.dataset.key = key;
            return b;
        };
        root.querySelector(".vc-fridge-friends")!.replaceChildren(friends.length ? "With: " : "None of your friends' animals are here right now", ...friends.map(f => {
            const b = button(f.id, f.name, () => { if (!this.picked.delete(f.id)) this.picked.add(f.id); this.draw(); });
            b.setAttribute("aria-pressed", `${this.picked.has(f.id)}`);
            return b;
        }));
        const to = [...this.picked], names = friends.filter(f => this.picked.has(f.id)).map(f => f.name).join(" and ");
        const kinds = [...new Set(foods)].sort((a, b) => a - b);
        root.querySelector(".vc-fridge-grid")!.replaceChildren(...kinds.length ? kinds.map(food => {
            const card = document.createElement("div"), pic = document.createElement("div"), name = document.createElement("span"), row = document.createElement("div"), n = foods.filter(f => f === food).length;
            card.className = "vc-fridge-food"; pic.className = "vc-fridge-pic"; row.className = "vc-fridge-row";
            const el = plate(food);
            el.style.width = `${el.width * 2}px`; el.style.height = `${el.height * 2}px`;
            pic.append(el);
            name.textContent = `${foodName(food)}${n > 1 ? ` x${n}` : ""}`;
            const act = (what: string, label: string, run: () => string | undefined, done: string, one = false) => {
                const b = button(`${what}${food}`, label, () => { const wrong = run(); this.draw(); this.say(wrong ?? done); });
                b.setAttribute("aria-label", `${label}: ${foodName(food)}`);
                b.disabled = one && to.length !== 1;
                if (b.disabled) b.title = "Pick one friend first";
                return b;
            };
            row.append(act("eat", to.length ? "Share" : "Eat", () => this.o.eat(food, to), to.length ? `You share it with ${names}!` : "Yum!"),
                act("give", "Give", () => this.o.give(food, to[0]), `It's on its way to ${names}`, true),
                // (the price can change without drawing again)
                act("sell", "Sell", () => this.o.sell(food, to[0], this.price ? +this.price : worth(food)), `Asking ${names} if they want it...`, true));
            card.append(pic, name, row);
            return card;
        }) : ["It's empty"]);
        if (had) root.querySelector<HTMLElement>(`[data-key="${CSS_ESCAPE(had)}"]:not(:disabled)`)?.focus();
    }
}
const CSS_ESCAPE = (text: string) => text.replace(/["\\]/g, "\\$&");
export const offerText = (food: number, price: number) => `${foodName(food)} for ${coins(price)}`;

const CSS = `
.vc-fridge { position: fixed; z-index: 10000; width: 456px; max-width: calc(100vw - 24px); }
.vc-fridge canvas { image-rendering: pixelated; }
.vc-fridge .vc-px-head { display: flex; align-items: center; gap: 10px; padding: 6px 10px; cursor: grab; user-select: none; touch-action: none; }
.vc-fridge .vc-px-head b { flex: 1; }
.vc-fridge button { cursor: pointer; padding: 5px 9px; }
.vc-fridge button:hover:not(:disabled) { filter: brightness(1.2); }
.vc-fridge button:disabled { opacity: .4; cursor: default; }
.vc-fridge-friends { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 10px 10px 0; max-height: 74px; overflow-y: auto; color: #cbbce6; }
.vc-fridge-friends button { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vc-fridge-grid { display: grid; grid-template-columns: repeat(2, 1fr); align-content: start; gap: 10px; padding: 12px; height: min(330px, 45vh); overflow-y: auto; }
.vc-fridge-food { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 4px; background: #3a3052; box-shadow: 0 0 0 2px #120d1c; text-align: center; }
.vc-fridge-pic { display: grid; place-items: end center; height: 82px; }
.vc-fridge-row { display: flex; gap: 6px; }
.vc-fridge-price { display: block; padding: 4px 12px 0; }
.vc-fridge-price input { width: 60px; padding: 4px 6px; border: 0; background: #171222; color: #fff6fb; box-shadow: 0 0 0 2px #120d1c; font: inherit; text-align: center; }
.vc-fridge-note { margin: 0; padding: 8px 12px 12px; min-height: 40px; color: #ffe08a; overflow-wrap: anywhere; }
`;
