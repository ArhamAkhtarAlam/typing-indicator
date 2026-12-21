/*
 * Pretend coins, and the little shop where you spend them. They're only for fun: no real money anywhere, and nobody can steal them.
 * Like cats.ts: no Discord or Vencord code in here. index.ts saves what you have.
 */

import { CAT_CSS, Mannequin } from "./cats";
import { pixelate, PIXEL_CSS } from "./pixel";
import { coin, deco } from "./things";
import { ornament } from "./tree";

export const START_COINS = 50, MAX_COINS = 9_999_999;
/** the most you can give someone at once, and the most idle fishing brings in a day */
export const MAX_PAY = 9999, IDLE_A_DAY = 100;

export type Section = "Hats" | "Ornaments" | "Pond";
export interface Item { id: string; name: string; price: number; section: Section; }
export const SHOP: Item[] = [
    { id: "duck", name: "Rubber duck", price: 60, section: "Hats" },
    { id: "mushroom", name: "Mushroom", price: 90, section: "Hats" },
    { id: "strawberry", name: "Strawberry", price: 120, section: "Hats" },
    { id: "antlers", name: "Antlers", price: 150, section: "Hats" },
    { id: "horns", name: "Devil horns", price: 150, section: "Hats" },
    { id: "diamonds", name: "Diamond crown", price: 600, section: "Hats" },
    { id: "kitty", name: "Kitty", price: 40, section: "Ornaments" },
    { id: "donut", name: "Donut", price: 50, section: "Ornaments" },
    { id: "snowman", name: "Snowman", price: 80, section: "Ornaments" },
    { id: "disco", name: "Disco ball", price: 100, section: "Ornaments" },
    { id: "lotus", name: "Water lilies", price: 40, section: "Pond" },
    { id: "ducks", name: "Duck family", price: 80, section: "Pond" },
    { id: "gnome", name: "Gnome", price: 100, section: "Pond" },
    { id: "koi", name: "Koi fish", price: 120, section: "Pond" },
    { id: "lanterns", name: "Stone lanterns", price: 150, section: "Pond" },
];
export const itemOf = (id: string) => SHOP.find(i => i.id === id);
/** the ones for the tree come after the 12 that everyone has */
const ORNAMENT_IDS = ["kitty", "donut", "snowman", "disco"];
export const ornamentKind = (id: string) => ORNAMENT_IDS.indexOf(id) + 13;
export const ownOrnaments = (bought: string[]) => ORNAMENT_IDS.filter(id => bought.includes(id)).map(ornamentKind);

/** what a fish is worth, from how rare it is */
export const fishCoins = (weight: number) => weight >= 5 ? 1 : weight >= 3 ? 3 : weight >= 1 ? 10 : 50;

/** how many coins, as the seed of a message. (It has "pay" in it, so the ID of a message is never one of these) */
export const paySeed = (n: number, random: string) => `${n.toString(36).padStart(3, "0")}pay${random.padEnd(8, "0").slice(0, 8)}`;
export function readPay(seed: unknown) {
    const n = typeof seed === "string" && /^[0-9a-z]{3}pay[0-9a-z]{8}$/.test(seed) ? parseInt(seed.slice(0, 3), 36) : 0;
    return n >= 1 && n <= MAX_PAY ? n : undefined;
}
export const coins = (n: number) => `${n} coin${n === 1 ? "" : "s"}`;

interface Options {
    coins(): number;
    bought(): string[];
    /** pays for it. False if you can't */
    buy(item: Item): boolean;
    /** are you wearing it, or is it at your pond? */
    using(item: Item): boolean;
    use(item: Item, on: boolean): void;
    /** how your animal looks with this hat */
    look(hat: string): string;
}
const HINTS: Record<Section, string> = {
    Hats: "Your friends see them too",
    Ornaments: "Your animal hangs these on the Christmas tree sometimes",
    Pond: "They're at your pond when you fish, and friends see them too",
};

export class Shop {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private section: Section = "Hats";
    private at?: { x: number; y: number; };

    constructor(private o: Options) { this.style.textContent = CAT_CSS + PIXEL_CSS + CSS; }

    get open() { return !!this.root; }

    show(section = this.section) {
        this.section = section;
        if (this.root) return this.draw();
        document.head.append(this.style);
        const el = this.root = document.createElement("div");
        el.className = "vc-px vc-shop";
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", "Shop");
        el.innerHTML = `<div class="vc-px-window"><div class="vc-px-head"><b>Shop</b><span class="vc-shop-coins"></span><button type="button" data-do="close" aria-label="Close">✕</button></div>
            <div class="vc-shop-tabs" role="tablist"></div><div class="vc-shop-grid" role="tabpanel"></div><p class="vc-shop-note" role="status" aria-live="polite"></p></div>`;
        // keys are for this window, not for the chat behind it
        el.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") this.close(); });
        el.querySelector<HTMLElement>("[data-do=close]")!.onclick = () => this.close();
        this.drag(el.querySelector(".vc-px-head")!);
        document.body.append(el);
        this.draw();
        pixelate(el);
        this.place(this.at?.x ?? (innerWidth - el.offsetWidth) / 2, this.at?.y ?? (innerHeight - el.offsetHeight) / 2);
        el.querySelector<HTMLElement>("[aria-selected=true]")?.focus();
    }
    close() {
        this.root?.remove();
        this.root = undefined;
        this.style.remove();
    }
    /** you got or spent some somewhere else */
    refresh() { if (this.root) this.purse(); }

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

    private say(text: string) { this.root!.querySelector(".vc-shop-note")!.textContent = text; }
    private purse() { this.root!.querySelector(".vc-shop-coins")!.replaceChildren(big(coin(), 2), ` ${this.o.coins()}`); }

    private draw() {
        const root = this.root!;
        this.purse();
        root.querySelector(".vc-shop-tabs")!.replaceChildren(...(Object.keys(HINTS) as Section[]).map(name => {
            const b = button(name, () => { this.section = name; this.draw(); root.querySelector<HTMLElement>("[aria-selected=true]")?.focus(); });
            b.setAttribute("role", "tab");
            b.setAttribute("aria-selected", `${name === this.section}`);
            return b;
        }));
        const bought = this.o.bought();
        root.querySelector(".vc-shop-grid")!.replaceChildren(...SHOP.filter(i => i.section === this.section).map(item => {
            const card = document.createElement("div"), pic = document.createElement("div"), name = document.createElement("span");
            card.className = "vc-shop-item";
            pic.className = "vc-shop-pic";
            pic.append(this.picture(item));
            name.textContent = item.name;
            card.append(pic, name, this.action(item, bought.includes(item.id)));
            return card;
        }));
        this.say(HINTS[this.section]);
    }
    private picture(item: Item) {
        if (item.section === "Hats") {
            const m = new Mannequin(2);
            m.look(this.o.look(item.id));
            m.pose("idle", 0);
            return m.el;
        }
        return item.section === "Ornaments" ? big(ornament(0, ornamentKind(item.id)), 5) : big(deco(item.id), 3);
    }
    private action(item: Item, yours: boolean) {
        const using = yours && this.o.using(item);
        const then = (text: string) => {
            this.draw();
            this.say(text);
            this.root!.querySelector<HTMLElement>(`[data-item="${item.id}"]`)?.focus();
        };
        const b = !yours ? button(`${item.price}`, () => {
            const short = item.price - this.o.coins();
            if (short > 0) return this.say(`You need ${coins(short)} more. Go fishing, bake something or win a game!`);
            if (this.o.buy(item)) then(`${item.name}: it's yours!`);
        }) : item.section === "Ornaments" ? button("Yours", () => {}) : button(using ? item.section === "Hats" ? "Take off" : "Put away" : item.section === "Hats" ? "Wear" : "Put there", () => {
            this.o.use(item, !using);
            then(HINTS[item.section]);
        });
        b.dataset.item = item.id;
        if (yours && item.section === "Ornaments") b.disabled = true;
        if (yours) b.setAttribute("aria-label", `${b.textContent}: ${item.name}`);
        else {
            b.prepend(big(coin(), 2), " ");
            b.classList.add("vc-shop-buy");
            b.setAttribute("aria-label", `Buy ${item.name} for ${coins(item.price)}`);
        }
        return b;
    }
}

function big(el: HTMLCanvasElement, zoom: number) {
    el.style.width = `${el.width * zoom}px`; el.style.height = `${el.height * zoom}px`;
    return el;
}
function button(text: string, click: () => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", click);
    return b;
}

const CSS = `
.vc-shop { position: fixed; z-index: 10000; width: 456px; max-width: calc(100vw - 24px); }
.vc-shop canvas { image-rendering: pixelated; }
.vc-shop .vc-px-head { display: flex; align-items: center; gap: 10px; padding: 6px 10px; cursor: grab; user-select: none; touch-action: none; }
.vc-shop .vc-px-head b { flex: 1; }
.vc-shop-coins { display: flex; align-items: center; gap: 6px; color: #ffe08a; }
.vc-shop button { cursor: pointer; padding: 5px 9px; }
.vc-shop button:hover:not(:disabled) { filter: brightness(1.2); }
.vc-shop button:disabled { opacity: .5; cursor: default; }
.vc-shop-tabs { display: flex; gap: 6px; padding: 10px 10px 0; }
.vc-shop-grid { display: grid; grid-template-columns: repeat(3, 1fr); align-content: start; gap: 10px; padding: 12px; height: min(346px, 50vh); overflow-y: auto; }
.vc-shop-item { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 8px 4px; background: #3a3052; box-shadow: 0 0 0 2px #120d1c; text-align: center; }
.vc-shop-pic { display: grid; place-items: center; height: 72px; }
.vc-shop .vc-dress-man { position: relative; image-rendering: pixelated; pointer-events: none; }
.vc-shop .vc-dress-man > div { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transform-origin: 0 0; }
.vc-shop-item button { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; margin-top: auto; }
.vc-px .vc-shop-buy { background: #2f7d46; }
.vc-shop-note { margin: 0; padding: 4px 12px 12px; min-height: 44px; color: #ffe08a; }
`;
