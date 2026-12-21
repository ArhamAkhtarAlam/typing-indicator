/*
 * The dress-up room: everything about how your animal looks, in one window, with a preview of every choice.
 * Like cats.ts: no Discord or Vencord code in here. index.ts saves what you pick.
 */
import { pixelate, PIXEL_CSS } from "./pixel";
import { CAT_CSS, COATS, coatName, FACE_OPTIONS, HAIR_OPTIONS, isPerson, KINDS, lookOf, Mannequin, MOUTH_OPTIONS, OUTFIT_OPTIONS, PATTERN_OPTIONS, settingsOf, SKIN_OPTIONS, SKINS } from "./cats";
import { HAT_OPTIONS } from "./things";
import { lunarTime } from "./newyear";

/** the goat comes with Lunar New Year */
const kinds = () => KINDS.filter(k => k !== "goat" || lunarTime());

export interface Look { animal: string; coat: string; pattern: string; patternColour: string; wears: string; skin: string; outfit: string; hair: string; face: string; mouth: string; }
type Key = keyof Look;
export interface Saved { name: string; code: string; }
interface Options { get(): Look; set(key: Key, value: string): void; icon(kind: string): string; saved(): Saved[]; save(list: Saved[]): void; copy(text: string): void;
    price?(hat: string): number | undefined;   // it's in the shop, and you don't have it yet
    shop?(): void; }
export const MAX_SAVED = 30;
/** what you share: the same word your friends' plugins get anyway */
export const codeOf = (word: string) => `oneko-${word}`;
interface Choice { value: string; label: string; swatch?: string; price?: number; }

const TABS: { name: string; keys: Key[]; for?: (animal: string) => boolean; }[] = [
    { name: "Animal", keys: ["animal"] },
    { name: "Colour", keys: ["coat"] },
    { name: "Pattern", keys: ["pattern", "patternColour"] },
    { name: "Clothes", keys: ["outfit"], for: a => isPerson(a) && a !== "protogen" },
    { name: "Hair", keys: ["hair"], for: a => isPerson(a) && a !== "protogen" && a !== "furry" },
    { name: "Face", keys: ["face", "mouth"], for: a => isPerson(a) && a !== "protogen" },
    { name: "Skin", keys: ["skin"], for: a => /(boy|girl)$/.test(a) },
    { name: "Hat", keys: ["wears"] },
    { name: "Codes", keys: [] },
];
const POSES: [label: string, sprite: string, frame: number][] = [["Front", "idle", 0], ["Side", "E", 0], ["Back", "N", 0], ["Waving", "scratchWallS", 0], ["Asleep", "sleeping", 0]];
const HEADINGS: Partial<Record<Key, string>> = { patternColour: "Pattern colour", face: "Eyes", mouth: "Mouth" };

const swatch = (coat: string) => coat === "rainbow" ? "linear-gradient(135deg, #ff7b7b, #ffe55c, #86e08f, #7cc0ff, #c19bff)" : coat === "black" ? "#26262c" : (COATS as Record<string, string>)[coat];

export class Wardrobe {
    private root?: HTMLDivElement;
    private preview?: Mannequin;
    private tab = "Animal";
    private pose = 0;
    private thumbs: [Mannequin, Partial<Look>][] = [];
    private work = 0;   // goes up when the grid changes, so old thumbnails stop being drawn
    private style = document.createElement("style");
    private wasFocused?: Element | null;

    constructor(private o: Options) { this.style.textContent = CAT_CSS + CSS + PIXEL_CSS; }

    get open() { return !!this.root; }

    show() {
        if (this.root) return;
        this.wasFocused = document.activeElement;
        document.head.append(this.style);
        const root = this.root = document.createElement("div");
        root.className = "vc-dress vc-px";
        root.addEventListener("mousedown", e => { if (e.target === root) this.close(); });
        // keys are for this window, not for the chat behind it
        root.addEventListener("keydown", e => {
            e.stopPropagation();
            if (e.key === "Escape") this.close();
        });
        const box = document.createElement("div");
        box.className = "vc-dress-box";
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-modal", "true");
        box.setAttribute("aria-label", "Dress-up room");
        box.innerHTML = `<div class="vc-dress-head"><b>👗 Dress-up room</b><span>Your friends see this too</span><button type="button" class="vc-dress-x" aria-label="Close">✕</button></div>
            <div class="vc-dress-main"><div class="vc-dress-left"><div class="vc-dress-stage"></div><div class="vc-dress-poses" role="group" aria-label="Turn around"></div>
            <button type="button" class="vc-dress-dice">🎲 Surprise me</button></div>
            <div class="vc-dress-right"><div class="vc-dress-tabs" role="tablist"></div><div class="vc-dress-grid" role="tabpanel"></div></div></div>`;
        root.append(box);
        document.body.append(root);
        pixelate(root);
        box.querySelector<HTMLButtonElement>(".vc-dress-x")!.onclick = () => this.close();
        box.querySelector<HTMLButtonElement>(".vc-dress-dice")!.onclick = () => this.surprise();
        this.preview = new Mannequin(6);
        box.querySelector(".vc-dress-stage")!.append(this.preview.el);
        const poses = box.querySelector(".vc-dress-poses")!;
        POSES.forEach(([label], n) => {
            const b = button(label, () => { this.pose = n; this.draw(); });
            poses.append(b);
        });
        this.draw();
        box.querySelector<HTMLButtonElement>(".vc-dress-x")!.focus();
    }

    close() {
        this.work++;
        this.root?.remove();
        this.style.remove();
        this.root = this.preview = undefined;
        this.thumbs = [];
        (this.wasFocused as HTMLElement | null)?.focus?.();
    }

    /** the preview, the tabs and the grid, from what's saved now */
    private draw() {
        const root = this.root;
        if (!root) return;
        const look = this.o.get(), [, sprite, frame] = POSES[this.pose];
        this.preview!.look(this.word(look));
        this.preview!.pose(sprite, frame);
        root.querySelectorAll<HTMLButtonElement>(".vc-dress-poses button").forEach((b, n) => b.setAttribute("aria-pressed", `${n === this.pose}`));
        const tabs = TABS.filter(t => !t.for || t.for(look.animal));
        if (!tabs.some(t => t.name === this.tab)) this.tab = "Animal";
        const row = root.querySelector(".vc-dress-tabs")!;
        if (row.textContent !== tabs.map(t => t.name).join("")) {
            row.replaceChildren(...tabs.map(t => {
                const b = button(t.name, () => { this.tab = t.name; this.draw(); row.querySelector<HTMLElement>("[aria-selected=true]")?.focus(); });
                b.setAttribute("role", "tab");
                return b;
            }));
        }
        row.querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", `${b.textContent === this.tab}`));
        this.grid(look);
    }

    private word(l: Look) { return lookOf(l.animal, l.coat, l.pattern, l.patternColour, l.wears, +l.skin, l.outfit, l.hair, l.face, l.mouth); }

    private choices(key: Key, look: Look): Choice[] {
        switch (key) {
            case "animal": return kinds().map(k => ({ value: k, label: `${this.o.icon(k)} ${k[0].toUpperCase()}${k.slice(1)}`.trim() }));
            case "coat": return Object.keys(COATS).map(c => ({ value: c, label: coatName(c), swatch: swatch(c) }));
            case "pattern": return PATTERN_OPTIONS.map(p => ({ ...p, label: p.value === "none" ? "None" : p.label.replace(/ \(.*\)$/, "") }));
            case "patternColour": return look.pattern === "none" ? [] : [{ value: "auto", label: "Automatic", swatch: "conic-gradient(#fff 0 25%, #333339 0 50%, #f0953f 0 75%, #fff 0)" }, ...Object.keys(COATS).filter(c => c !== "rainbow").map(c => ({ value: c, label: coatName(c), swatch: swatch(c) }))];
            case "outfit": return OUTFIT_OPTIONS;
            case "hair": return HAIR_OPTIONS;
            case "face": return FACE_OPTIONS;
            case "mouth": return MOUTH_OPTIONS;
            case "skin": return SKIN_OPTIONS.map(s => ({ ...s, swatch: SKINS[+s.value][0] }));
            case "wears": return HAT_OPTIONS.map(h => ({ ...h, price: this.o.price?.(h.value) })).map(h => h.price ? { ...h, label: `${h.label}: ${h.price} coins` } : h);
        }
    }

    /** wears a code. False if it isn't one, "shop" if you don't have the hat (then you get the rest) */
    wear(code: string): boolean | "shop" {
        const look = settingsOf(code), shop = !!look && !!this.o.price?.(look.wears);
        if (!look) return false;
        if (shop) look.wears = "none";
        for (const key of Object.keys(look) as Key[]) this.o.set(key, look[key]);
        if (this.root) this.draw();
        if (shop && this.root) this.root.querySelector(".vc-dress-grid [role=status]")!.textContent = "The hat isn't yours yet. It's in the shop!";
        return shop ? "shop" : true;
    }

    private codes(grid: Element, look: Look) {
        const mine = codeOf(this.word(look));
        grid.innerHTML = `<h3>Your code</h3><p class="vc-dress-note">Send it to a friend, and they can wear the same look.</p>
            <div class="vc-dress-row"><code class="vc-dress-code">${mine}</code><button type="button" data-do="copy">Copy</button></div>
            <h3>Wear a code</h3><div class="vc-dress-row"><input type="text" maxlength="40" placeholder="oneko-..." aria-label="A look code"><button type="button" data-do="wear">Wear it</button></div>
            <p class="vc-dress-note" role="status" aria-live="polite"></p>
            <h3>Saved looks</h3><div class="vc-dress-row"><input type="text" maxlength="24" placeholder="Name (optional)" aria-label="Name for this look"><button type="button" data-do="save">Save this look</button></div>
            <div class="vc-dress-saved"></div>`;
        const [codeBox, nameBox] = grid.querySelectorAll("input"), status = grid.querySelector("[role=status]")!;
        const say = (text: string) => status.textContent = text;
        grid.querySelector<HTMLButtonElement>("[data-do=copy]")!.onclick = () => { this.o.copy(mine); say("Copied!"); };
        const wear = () => {
            if (this.wear(codeBox.value)) return;
            say("That isn't a look code. They look like oneko-xbjaz...");
        };
        grid.querySelector<HTMLButtonElement>("[data-do=wear]")!.onclick = wear;
        codeBox.onkeydown = e => { if (e.key === "Enter") wear(); };
        const save = () => {
            const list = this.o.saved();
            if (list.length >= MAX_SAVED) return say(`You can keep ${MAX_SAVED} looks. Delete one first.`);
            list.unshift({ name: nameBox.value.trim() || `Look ${list.length + 1}`, code: mine });
            this.o.save(list);
            this.draw();
        };
        grid.querySelector<HTMLButtonElement>("[data-do=save]")!.onclick = save;
        nameBox.onkeydown = e => { if (e.key === "Enter") save(); };
        const shelf = grid.querySelector(".vc-dress-saved")!, list = this.o.saved();
        if (!list.length) shelf.innerHTML = `<p class="vc-dress-note">Nothing saved yet.</p>`;
        list.forEach((s, n) => {
            const card = document.createElement("div"), m = new Mannequin(2), name = document.createElement("b");
            card.className = "vc-dress-look";
            name.textContent = s.name;
            m.look(settingsOf(s.code) ? s.code.replace(/^oneko-/, "") : "white");
            m.pose("idle", 0);
            const buttons = document.createElement("div");
            buttons.append(
                button("Wear", () => { this.wear(s.code); }),
                button("Copy code", () => { this.o.copy(s.code); say(`Copied the code of ${s.name}.`); }),
                button("Delete", () => { const all = this.o.saved(); all.splice(n, 1); this.o.save(all); this.draw(); }),
            );
            buttons.querySelectorAll("button").forEach(b => b.setAttribute("aria-label", `${b.textContent}: ${s.name}`));
            card.append(m.el, name, buttons);
            if (s.code === mine) card.classList.add("vc-dress-now");
            shelf.append(card);
        });
    }

    private grid(look: Look) {
        const grid = this.root!.querySelector(".vc-dress-grid")!, work = ++this.work;
        grid.replaceChildren();
        this.thumbs = [];
        const tab = TABS.find(t => t.name === this.tab)!;
        if (tab.name === "Codes") return this.codes(grid, look);
        for (const key of tab.keys) {
            const list = this.choices(key, look);
            if (!list.length) continue;
            if (HEADINGS[key]) {
                const h = document.createElement("h3");
                h.textContent = HEADINGS[key]!;
                grid.append(h);
            }
            const wrap = document.createElement("div");
            wrap.className = list[0].swatch ? "vc-dress-swatches" : "vc-dress-items";
            wrap.setAttribute("role", "group");
            wrap.setAttribute("aria-label", HEADINGS[key] ?? tab.name);
            for (const c of list) {
                const b = button("", () => { if (c.price) { this.close(); this.o.shop?.(); return; } this.o.set(key, c.value); this.draw(); this.root?.querySelector<HTMLElement>(`[data-key="${key}"][data-value="${c.value}"]`)?.focus(); });
                b.dataset.key = key;
                b.dataset.value = c.value;
                b.title = c.label;
                b.setAttribute("aria-label", c.label);
                b.setAttribute("aria-pressed", `${look[key] === c.value}`);
                if (c.swatch) b.style.background = c.swatch;
                else {
                    const m = new Mannequin(2), name = document.createElement("span");
                    name.textContent = c.label;
                    b.append(m.el, name);
                    this.thumbs.push([m, { [key]: c.value }]);
                }
                wrap.append(b);
            }
            grid.append(wrap);
        }
        // the little pictures, a few at a time so the window opens right away
        const [, sprite, frame] = POSES[this.pose === 4 || tab.name === "Face" ? 0 : this.pose];   // (faces only show from the front)
        const next = (n: number) => {
            if (work !== this.work) return;
            for (const [m, change] of this.thumbs.slice(n, n + 4)) { m.look(this.word({ ...look, ...change })); m.pose(sprite, frame); }
            if (n + 4 < this.thumbs.length) setTimeout(() => next(n + 4), 16);
        };
        next(0);
    }

    private surprise() {
        const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
        const animal = pick(kinds()), look: Look = {
            animal, coat: pick(Object.keys(COATS)), pattern: Math.random() < .4 ? pick(PATTERN_OPTIONS).value : "none", patternColour: "auto",
            wears: Math.random() < .7 ? pick(HAT_OPTIONS.slice(1).filter(h => !this.o.price?.(h.value))).value : "none", skin: pick(SKIN_OPTIONS).value,
            outfit: pick(OUTFIT_OPTIONS).value, hair: pick(HAIR_OPTIONS).value, face: pick(FACE_OPTIONS).value, mouth: Math.random() < .5 ? "match" : pick(MOUTH_OPTIONS).value,
        };
        for (const key of Object.keys(look) as Key[]) this.o.set(key, look[key]);
        this.draw();
    }
}

function button(text: string, click: () => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", click);
    return b;
}

const CSS = `
.vc-dress { position: fixed; inset: 0; z-index: 2147483000; display: grid; place-items: center; background: #0008; font-family: var(--font-primary, sans-serif); }
.vc-dress-box { width: min(720px, 94vw); height: min(520px, 90vh); display: flex; flex-direction: column; border: 2px solid #000; border-radius: 14px; background: #1e1f24; color: #f2f3f5; box-shadow: 0 10px 40px #000a; overflow: hidden; animation: vc-dress .18s ease-out; }
@keyframes vc-dress { from { transform: scale(.96); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .vc-dress-box { animation: none; } }
.vc-dress-head { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 2px solid #000; background: #2b2d33; }
.vc-dress-head b { font-size: 17px; }
.vc-dress-head span { color: #b5bac1; font-size: 13px; flex: 1; }
.vc-dress button { font: inherit; color: #f2f3f5; cursor: pointer; border: 2px solid #000; border-radius: 8px; background: #3a3c44; }
.vc-dress button:hover { filter: brightness(1.15); }
.vc-dress button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.vc-dress button[aria-pressed=true], .vc-dress button[aria-selected=true] { background: #d6487e; }
.vc-dress-x { width: 32px; height: 32px; }
.vc-dress-main { flex: 1; display: flex; min-height: 0; }
.vc-dress-left { width: 230px; padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 10px; border-right: 2px solid #000; background: radial-gradient(circle at 50% 38%, #3b3d48, #1e1f24 70%); }
.vc-dress-stage { width: 192px; height: 192px; display: grid; place-items: center; }
.vc-dress-poses { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; }
.vc-dress-poses button { padding: 4px 8px; font-size: 13px; }
.vc-dress-dice { padding: 7px 12px; font-weight: 600; margin-top: auto; }
.vc-dress-right { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.vc-dress-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 12px; border-bottom: 2px solid #000; }
.vc-dress-tabs button { padding: 5px 11px; font-weight: 600; }
.vc-dress-grid { flex: 1; overflow-y: auto; padding: 12px; }
.vc-dress-grid h3 { margin: 14px 0 8px; font-size: 14px; color: #b5bac1; }
.vc-dress-items { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; }
.vc-dress-items button { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 4px; min-height: 104px; }
.vc-dress-items span { font-size: 12px; line-height: 1.2; text-align: center; overflow-wrap: anywhere; }
.vc-dress-swatches { display: grid; grid-template-columns: repeat(auto-fill, 40px); gap: 8px; }
.vc-dress-swatches button { width: 40px; height: 40px; border-radius: 50%; }
.vc-dress-swatches button[aria-pressed=true] { outline: 3px solid #d6487e; outline-offset: 2px; }
.vc-dress-note { margin: 0 0 8px; color: #b5bac1; font-size: 13px; min-height: 1em; }
.vc-dress-row { display: flex; gap: 8px; margin-bottom: 6px; }
.vc-dress-row button { padding: 6px 12px; font-weight: 600; white-space: nowrap; }
.vc-dress-code, .vc-dress input { flex: 1; min-width: 0; padding: 7px 10px; border: 2px solid #000; border-radius: 8px; background: #111214; color: #f2f3f5; font: 14px var(--font-code, monospace); user-select: all; }
.vc-dress-saved { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; margin-top: 8px; }
.vc-dress-look { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px; border: 2px solid #000; border-radius: 10px; background: #2b2d33; }
.vc-dress-look.vc-dress-now { border-color: #d6487e; }
.vc-dress-look b { font-size: 13px; overflow-wrap: anywhere; text-align: center; }
.vc-dress-look div { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; }
.vc-dress-look button { padding: 3px 7px; font-size: 12px; }
.vc-dress-man { position: relative; flex: none; image-rendering: pixelated; pointer-events: none; }
.vc-dress-man > div { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transform-origin: 0 0; }
`;
