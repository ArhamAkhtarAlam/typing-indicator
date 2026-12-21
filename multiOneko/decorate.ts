/*
 * The window where you decorate the Christmas tree: click a spot, then what should hang there. The lights are in there too.
 * Like cats.ts: no Discord or Vencord code in here.
 */

import { coins, ownOrnaments, SHOP } from "./coins";
import { pixelate, PIXEL_CSS } from "./pixel";
import { coin, picture } from "./things";
import { FREE_NAMES, LIGHT_NAMES, lightArt, lightLayers, ornament, SPOTS, STAR, TREE, treePicture } from "./tree";

type Tab = "Ornaments" | "Lights";
interface Options {
    /** what hangs there now (0 = nothing yet), and which lights are on it. Nothing back = there's no tree */
    tree(): { hung: number[]; lights: number; } | undefined;
    bought(): string[];
    /** changes the tree. What it has to say about it, if it can't */
    put(spot: number, kind: number): string | undefined;
    light(kind: number): string | undefined;
    shop(tab: Tab): void;
}
interface Choice { kind: number; name: string; price: number; art: HTMLCanvasElement; }
const ZOOM = 4;

export class Decorator {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private tab: Tab = "Ornaments";
    private spot = 0;
    private at?: { x: number; y: number; };

    constructor(private o: Options) { this.style.textContent = PIXEL_CSS + CSS; }

    get open() { return !!this.root; }

    show() {
        if (this.root) return this.draw();
        document.head.append(this.style);
        const el = this.root = document.createElement("div");
        el.className = "vc-px vc-deco";
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", "Decorate the tree");
        el.innerHTML = `<div class="vc-px-window"><div class="vc-px-head"><b>Decorate the tree</b><button type="button" data-do="close" aria-label="Close">✕</button></div>
            <div class="vc-deco-both"><div class="vc-deco-tree" role="group" aria-label="Spots on the tree"></div>
            <div class="vc-deco-side"><div class="vc-deco-tabs" role="tablist"></div><div class="vc-deco-grid" role="tabpanel"></div></div></div>
            <p class="vc-deco-note" role="status" aria-live="polite"></p></div>`;
        // keys are for this window, not for the chat behind it
        el.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") this.close(); });
        el.querySelector<HTMLElement>("[data-do=close]")!.onclick = () => this.close();
        this.drag(el.querySelector(".vc-px-head")!);
        document.body.append(el);
        this.draw();
        this.say("Click a spot on the tree, then what should hang there. Your friends see it too");
        pixelate(el);
        this.place(this.at?.x ?? (innerWidth - el.offsetWidth) / 2, this.at?.y ?? (innerHeight - el.offsetHeight) / 2);
        el.querySelector<HTMLElement>(".vc-deco-tree [aria-pressed=true]")?.focus();
    }
    close() {
        this.root?.remove();
        this.root = undefined;
        this.style.remove();
    }
    /** someone changed something on the tree, or you bought something */
    refresh() {
        if (!this.root) return;
        if (!this.o.tree()) return this.close();
        this.draw();
    }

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
    private say(text: string) { this.root!.querySelector(".vc-deco-note")!.textContent = text; }

    private choices(): Choice[] {
        const bought = this.o.bought(), sold = SHOP.filter(i => i.section === this.tab), price = (i: { id: string; price: number; }) => bought.includes(i.id) ? 0 : i.price;
        if (this.tab === "Lights") return [{ kind: 0, name: LIGHT_NAMES[0], price: 0, art: lightArt(0) }, ...sold.map((i, n) => ({ kind: n + 1, name: i.name, price: price(i), art: lightArt(n + 1) }))];
        return [...FREE_NAMES.map((name, n) => ({ kind: n + 1, name, price: 0, art: ornament(0, n + 1) })), ...sold.map(i => { const [kind] = ownOrnaments([i.id]); return { kind, name: i.name, price: price(i), art: ornament(0, kind) }; })];
    }

    private draw() {
        const root = this.root!, tree = this.o.tree(), focus = (document.activeElement as HTMLElement | null)?.dataset?.id, grid = root.querySelector(".vc-deco-grid")!, down = grid.scrollTop;
        if (!tree) return;
        const layers = [treePicture(), ...lightLayers(tree.lights)].map(c => big(c, ZOOM));
        root.querySelector(".vc-deco-tree")!.replaceChildren(...layers, ...SPOTS.map(([x, y], spot) => {
            const kind = tree.hung[spot], b = button("", () => {
                if (spot === STAR) return this.say(kind ? "The star stays where it is. It worked hard to get up there" : "The star comes last, when everything else is there");
                this.spot = spot;
                this.tab = "Ornaments";
                this.draw();
                this.say("Now click what should hang there");
            });
            b.className = "vc-deco-spot";
            b.dataset.id = `spot${spot}`;
            b.style.left = `${x * ZOOM}px`; b.style.top = `${y * ZOOM}px`;
            b.setAttribute("aria-label", spot === STAR ? "The star" : `Spot ${spot + 1}: ${this.nameOf(kind)}`);
            if (spot !== STAR) b.setAttribute("aria-pressed", `${spot === this.spot && this.tab === "Ornaments"}`);
            if (kind) b.append(big(ornament(spot, kind), ZOOM));
            return b;
        }));
        root.querySelector(".vc-deco-tabs")!.replaceChildren(...(["Ornaments", "Lights"] as Tab[]).map(name => {
            const b = button(name, () => { this.tab = name; this.draw(); grid.scrollTop = 0; this.say(name === "Lights" ? "One kind at a time, for the whole tree" : "Click a spot on the tree, then what should hang there"); });
            b.dataset.id = `tab${name}`;
            b.setAttribute("role", "tab");
            b.setAttribute("aria-selected", `${name === this.tab}`);
            return b;
        }));
        const now = this.tab === "Lights" ? tree.lights : tree.hung[this.spot];
        grid.replaceChildren(...this.choices().map(c => {
            const tab = this.tab, b = button("", () => {
                if (c.price) { this.o.shop(tab); return; }
                const said = tab === "Lights" ? this.o.light(c.kind) : this.o.put(this.spot, c.kind);
                this.draw();
                this.say(said ?? `${c.name}: looks great there!`);
            }), name = document.createElement("span");
            b.className = "vc-deco-item";
            b.dataset.id = `${tab}${c.kind}`;
            name.textContent = c.name;
            b.append(big(c.art, tab === "Lights" ? 3 : 4), name);
            if (c.price) {
                const tag = document.createElement("span");
                tag.className = "vc-deco-price";
                tag.append(big(coin(), 2), ` ${c.price}`);
                b.append(tag);
                b.classList.add("vc-deco-locked");
            }
            b.setAttribute("aria-label", c.price ? `${c.name}: ${coins(c.price)} in the shop` : c.name);
            b.setAttribute("aria-pressed", `${c.kind === now}`);
            return b;
        }));
        grid.scrollTop = down;
        if (focus) root.querySelector<HTMLElement>(`[data-id="${focus}"]`)?.focus({ preventScroll: true });
    }
    private nameOf(kind: number) { return !kind ? "empty" : FREE_NAMES[kind - 1] ?? SHOP.find(i => i.section === "Ornaments" && ownOrnaments([i.id])[0] === kind)?.name ?? "something new"; }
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
.vc-deco { position: fixed; z-index: 10000; width: 650px; max-width: calc(100vw - 24px); }
.vc-deco canvas { image-rendering: pixelated; pointer-events: none; }
.vc-deco .vc-px-head { display: flex; align-items: center; gap: 10px; padding: 6px 10px; cursor: grab; user-select: none; touch-action: none; }
.vc-deco .vc-px-head b { flex: 1; }
.vc-deco button { cursor: pointer; }
.vc-deco .vc-px-head button, .vc-deco-tabs button { padding: 5px 9px; }
.vc-deco button:hover { filter: brightness(1.2); }
.vc-deco-both { display: flex; gap: 14px; padding: 12px 12px 0; }
.vc-deco-tree { position: relative; flex: none; width: ${TREE.w * ZOOM}px; height: ${TREE.h * ZOOM}px; }
.vc-deco-tree > canvas { position: absolute; left: 0; top: 0; }
.vc-px .vc-deco-spot { position: absolute; display: grid; place-items: center; width: 40px; height: 40px; margin: 0; padding: 0; background: none; box-shadow: none; transform: translate(-50%, -50%); }
.vc-px .vc-deco-spot:active:not(:disabled) { transform: translate(-50%, -50%); box-shadow: none; }
.vc-px .vc-deco-spot:empty { background: #0005; box-shadow: inset 0 0 0 2px #fff8; }
.vc-px .vc-deco-spot[aria-pressed=true] { background: #fff3; box-shadow: 0 0 0 3px #ffe08a; z-index: 1; }
.vc-deco-side { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.vc-deco-tabs { display: flex; gap: 6px; }
.vc-deco-grid { flex: 1 1 0; min-height: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: max-content; align-content: start; gap: 6px; padding: 2px; overflow-y: auto; }
.vc-px .vc-deco-item { display: flex; flex-direction: column; align-items: center; gap: 4px; height: auto; min-height: 84px; padding: 8px 2px 6px; }
.vc-px .vc-deco-item > * { flex: none; max-width: 100%; }
.vc-px .vc-deco-item > span { line-height: 20px !important; overflow-wrap: anywhere; }
.vc-px .vc-deco-item > span:not(.vc-deco-price) { margin-top: auto; }
.vc-px .vc-deco-locked { background: #3a3052; }
.vc-px .vc-deco-item .vc-deco-price { display: flex; align-items: center; gap: 5px; color: #ffe08a; }
.vc-deco-note { margin: 0; padding: 8px 12px 12px; min-height: 48px; color: #ffe08a; }
`;
