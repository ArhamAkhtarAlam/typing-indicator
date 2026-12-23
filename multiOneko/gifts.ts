/*
 * Presents: wrap something for a friend, shake the ones you got, and open them on the 25th.
 * No Discord or Vencord code in here. index.ts saves them and talks to your friends.
 */

import { isPlush, plushArt, PLUSHIES } from "./claw";
import { coins, itemOf } from "./coins";
import { fishArt } from "./fishes";
import { aFood, foodName, isFood, plate } from "./fridge";
import { FISH } from "./games";
import { big, button, Popup } from "./popup";
import { HATS, picture, WEAR } from "./things";

/** h: a hat from the shop, p: a plushie, e: food, f: a fish. n: which one (hats, plushies and fish: the place in their list) */
export type GiftKind = "h" | "p" | "e" | "f";
export interface Inside { kind: GiftKind; n: number; }
/** one you got. from: who gave it, at: when */
export interface Gift { from: string; seed: string; at: number; /** how often you shook it */ shook: number; }
export const MAX_GIFTS = 24;

const PAPERS: { name: string; c: string; d: string; r: string; on: (x: number, y: number) => boolean; }[] = [
    { name: "Red stripes", c: "#d63a4f", d: "#fff0f0", r: "#ffd23f", on: (x, y) => (x + y) % 5 === 0 },
    { name: "Green dots", c: "#3d9a4c", d: "#e8ffe0", r: "#ff4d6d", on: (x, y) => y % 3 === 0 && (x + y) % 4 === 1 },
    { name: "Snowy blue", c: "#4a8fe0", d: "#ffffff", r: "#dfe9ff", on: (x, y) => (x * 5 + y * 3) % 11 === 0 },
    { name: "Purple squares", c: "#7a52d6", d: "#9d7bee", r: "#ffe08a", on: (x, y) => (x >> 1) % 2 === (y >> 1) % 2 },
    { name: "Pink candy", c: "#ff9ecb", d: "#ffffff", r: "#d6487e", on: x => x % 4 === 1 },
    { name: "Brown paper", c: "#b98a5a", d: "#a67a4c", r: "#c0392b", on: (x, y) => (x * 7 + y * 5) % 13 === 0 },
];
const BOX = [
    "...###...###...",
    "..#rrr#.#rrr#..",
    "..#r##r#r##r#..",
    "...##rrrrr##...",
    "###############",
    "#cccccrrrccccc#",
    "#cccccrrrccccc#",
    "###############",
    ".#ccccrrrcccc#.",
    ".#ccccrrrcccc#.",
    ".#ccccrrrcccc#.",
    ".#ccccrrrcccc#.",
    ".#ccccrrrcccc#.",
    ".#############.",
];
const OPEN = ["###############", "#kkkkkkkkkkkkk#", ...BOX.slice(7)];
const wrapped = (rows: string[], paper: number) => {
    const p = PAPERS[paper] ?? PAPERS[0];
    return picture(rows.map((row, y) => [...row].map((c, x) => c === "c" && p.on(x, y) ? "d" : c).join("")), { "#": "#000", k: "#3a2a20", c: p.c, d: p.d, r: p.r });
};
export const presentArt = (paper: number) => wrapped(BOX, paper);
export const openPresent = (paper: number) => wrapped(OPEN, paper);
/** the lid, when it flies off */
export const presentLid = (paper: number) => wrapped(BOX.slice(0, 8), paper);
export const randomPaper = () => Math.floor(Math.random() * PAPERS.length);

const isGift = ({ kind, n }: Inside) => kind === "h" ? itemOf(HATS[n])?.section === "Hats" : kind === "p" ? isPlush(n) : kind === "e" ? isFood(n) : !!FISH[n];
export const giftArt = ({ kind, n }: Inside) => kind === "h" ? picture((WEAR[HATS[n]].front ?? Object.values(WEAR[HATS[n]])[0]!).art) : kind === "p" ? plushArt(n) : kind === "e" ? plate(n) : picture(fishArt(FISH[n][0])!);
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
export const giftName = ({ kind, n }: Inside) => kind === "h" ? itemOf(HATS[n])!.name : kind === "p" ? `${PLUSHIES[n].name} plushie` : capital(kind === "e" ? foodName(n) : FISH[n][1]);
/** in the middle of a sentence: "a cake" */
export const aGift = (g: Inside) => g.kind === "e" ? aFood(g.n) : giftName(g).toLowerCase();

/** what's inside and which paper, as the seed of a message. (Always 16 letters. The end is only there so no two are the same) */
export const giftSeed = ({ kind, n }: Inside, paper: number, random: string) => `${kind}${n.toString(36).padStart(2, "0")}xmas${paper.toString(36)}${random.padEnd(8, "0").slice(0, 8)}`;
export function readGift(seed: unknown): Inside & { paper: number; } | undefined {
    if (typeof seed !== "string" || !/^[hpef][0-9a-z]{2}xmas[0-9a-z]{9}$/.test(seed)) return;
    const inside = { kind: seed[0] as GiftKind, n: parseInt(seed.slice(1, 3), 36) };
    return isGift(inside) ? { ...inside, paper: Math.min(parseInt(seed[7], 36), PAPERS.length - 1) } : undefined;
}

/** one you get in December waits for the 25th. The rest of the year (birthdays!) you can open it right away */
export function opensAt(at: number) {
    const d = new Date(at);
    return d.getMonth() === 11 && d.getDate() < 25 ? new Date(d.getFullYear(), 11, 25).getTime() : at;
}
export const isReady = (g: Gift, now = Date.now()) => now >= opensAt(g.at);
/** nights to sleep until then */
export function sleeps(until: number, now = Date.now()) {
    const a = new Date(now), b = new Date(until);
    return Math.max(0, Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000));
}

const ANY = ["Thump. Thump. No idea.", "It's heavier than it looks.", "You hold it upside down. Oops.", "You hear nothing. Suspicious...", "Something in there moved!"];
const HINTS: Record<GiftKind, string[]> = {
    h: ["Something light slides around in there.", "It would look good on someone. That's all it says.", "There's a head-sized something in there."],
    p: ["Something soft bumps against the side.", "Squish. Squish.", "It's cuddly. You can tell from out here."],
    e: ["Mmm, it smells REALLY good.", "Some crumbs fall out. Interesting...", "Your tummy rumbles. Or was that the box?"],
    f: ["*splash*", "Is the bottom of the box wet?", "Something in there says blub."],
};
/** what you find out by shaking it. The first time never helps */
export function shakeHint({ kind }: Inside, shook: number, luck = Math.random()) {
    const list = shook < 1 || shook % 3 === 0 ? ANY : HINTS[kind];
    return shook > 11 ? "Stop shaking it! It's dizzy." : list[Math.floor(luck * list.length)];
}

interface Options {
    gifts(): Gift[];
    /** the ones you gave that aren't open yet: just the names of your friends */
    given(): string[];
    friends(): { id: string; name: string; }[];
    name(id: string): string;
    /** how many you can give away. Not for hats: you buy a new one */
    have(kind: GiftKind): { n: number; many: number; }[];
    coins(): number;
    /** these say what happened */
    shake(gift: Gift): string;
    open(gift: Gift): string;
    /** says what went wrong, or nothing if it worked */
    give(inside: Inside, paper: number, friend: string): string | undefined;
}
const KINDS: [GiftKind, string][] = [["h", "Hats"], ["p", "Plushies"], ["e", "Food"], ["f", "Fish"]];
const NOTHING: Record<GiftKind, string> = {
    h: "", p: "You don't have any plushies yet. Win some first: !emote claw", e: "Your fridge is empty. Bake something with a friend first: !emote bake @friend",
    f: "You need two of the same fish, so one stays in your fish book. The ones in your aquarium don't count. Go fishing: !emote fish",
};
type Tab = "yours" | "wrap";

export class Gifts extends Popup {
    private tab: Tab = "yours";
    private sort: GiftKind = "h";
    private picked?: Inside;
    private friend = "";
    private paper = 0;
    private timer = 0;
    private shown = "";

    constructor(private o: Options) { super("vc-gift", CSS); }

    show(tab: Tab = "yours", friend = "") {
        this.tab = tab;
        if (friend) this.friend = friend;
        if (!this.open) {
            this.paper = randomPaper();
            this.picked = undefined;
            this.make("Presents", `<div class="vc-pop-row vc-gift-tabs" role="tablist"></div><div class="vc-gift-page" role="tabpanel"></div>`);
            this.timer = window.setInterval(() => this.refresh(), 1000);   // friends come and go, and midnight does too
            this.draw();
            this.hint();
            this.ready();
        } else { this.draw(); this.hint(); }
        this.root?.querySelector<HTMLElement>("[aria-selected=true]")?.focus();
    }
    close() {
        clearInterval(this.timer);
        super.close();
    }
    /** something changed somewhere else */
    refresh() { if (this.open && this.state() !== this.shown) this.draw(); }

    private state() { return JSON.stringify([this.o.gifts().map(g => [g.seed, g.from, isReady(g), sleeps(opensAt(g.at))]), this.o.given(), this.o.friends(), this.o.coins(), this.sort === "h" || this.o.have(this.sort)]); }
    private hint() {
        const all = this.o.gifts();
        this.say(this.tab === "wrap" ? "Pick a friend, something nice and the paper. They don't see what it is until they open it" : !all.length ? "Nothing yet. Give someone a present, maybe you get one back!" : all.every(g => isReady(g)) ? "You can open them now!" : all.some(g => isReady(g)) ? "Some of them are ready to open!" : "No peeking! You can shake them though");
    }

    private draw() {
        const root = this.root!, had = (document.activeElement as HTMLElement | null)?.dataset?.key, page = root.querySelector<HTMLElement>(".vc-gift-page")!, down = page.querySelector(".vc-gift-grid")?.scrollTop ?? 0;
        this.shown = this.state();
        const key = (name: string, text: string, click: () => void, label?: string) => { const b = button(text, click, label); b.dataset.key = name; return b; };
        root.querySelector(".vc-gift-tabs")!.replaceChildren(...([["yours", `For you (${this.o.gifts().length})`], ["wrap", "Wrap one"]] as [Tab, string][]).map(([tab, text]) => {
            const b = key(tab, text, () => { this.tab = tab; this.draw(); this.hint(); });
            b.setAttribute("role", "tab");
            b.setAttribute("aria-selected", `${tab === this.tab}`);
            return b;
        }));
        page.replaceChildren(...this.tab === "yours" ? this.yours(key) : this.wrapping(key));
        const grid = page.querySelector(".vc-gift-grid");
        if (grid) grid.scrollTop = down;
        if (had) [...root.querySelectorAll<HTMLElement>("[data-key]")].find(b => b.dataset.key === had)?.focus({ preventScroll: true });
    }

    private yours(key: Key) {
        const grid = div("vc-gift-grid vc-gift-mine"), given = this.o.given();
        grid.append(...this.o.gifts().map(g => {
            const card = div("vc-gift-card"), name = document.createElement("span"), row = div("vc-gift-do"), from = this.o.name(g.from), box = big(presentArt(readGift(g.seed)?.paper ?? 0), 4), ready = isReady(g), n = sleeps(opensAt(g.at));
            name.textContent = `From ${from}`;
            const shake = key(`shake ${g.seed}`, "Shake", () => {
                box.classList.remove("vc-gift-shaking");
                void box.offsetWidth;   // (so it starts again)
                box.classList.add("vc-gift-shaking");
                this.say(this.o.shake(g));
            }, `Shake the present from ${from}`);
            const open = key(`open ${g.seed}`, ready ? "Open!" : n === 1 ? "Tomorrow!" : `${n} sleeps`, () => {
                if (!isReady(g)) return this.say("No peeking! It opens on December 25");
                const said = this.o.open(g);
                this.draw();
                this.say(said);
            }, ready ? `Open the present from ${from}` : `It opens on December 25`);
            open.classList.toggle("vc-cat-yes", ready);
            open.setAttribute("aria-disabled", `${!ready}`);
            row.append(shake, open);
            card.append(box, name, row);
            return card;
        }));
        if (!grid.children.length) grid.append("No presents yet");
        const gave = document.createElement("p");
        gave.className = "vc-gift-gave";
        gave.textContent = given.length ? `You gave one to ${[...new Set(given)].map(n => { const many = given.filter(x => x === n).length; return many > 1 ? `${n} (${many})` : n; }).join(", ")}. Still closed!` : "";
        return given.length ? [grid, gave] : [grid];
    }

    private wrapping(key: Key) {
        const friends = this.o.friends(), row = div("vc-pop-row"), kinds = div("vc-pop-row"), grid = div("vc-gift-grid"), papers = div("vc-pop-row vc-gift-papers"), end = div("vc-pop-row vc-gift-end");
        if (!friends.some(f => f.id === this.friend)) this.friend = friends.length === 1 ? friends[0].id : "";
        row.classList.add("vc-gift-friends");
        row.append(friends.length ? "For: " : "None of your friends' animals are here right now", ...friends.map(f => pressed(key(`to ${f.id}`, f.name, () => { this.friend = f.id; this.draw(); }), f.id === this.friend)));
        kinds.append(...KINDS.map(([kind, text]) => pressed(key(`kind ${kind}`, text, () => { this.sort = kind; this.picked = undefined; this.draw(); grid.scrollTop = 0; }), kind === this.sort)));
        const things: { n: number; many?: number; price?: number; }[] = this.sort === "h" ? HATS.map((id, n) => ({ n, price: itemOf(id)?.price })).filter(h => h.price && isGift({ kind: "h", n: h.n })) : this.o.have(this.sort).filter(t => t.many > 0);
        if (!things.some(t => t.n === this.picked?.n)) this.picked = undefined;
        grid.append(...things.map(({ n, many, price }) => {
            const inside = { kind: this.sort, n }, name = giftName(inside), b = key(`thing ${this.sort}${n}`, "", () => { this.picked = inside; this.draw(); }, `${name}${price ? `, ${coins(price)}` : many! > 1 ? `, you have ${many}` : ""}`), text = document.createElement("span"), small = document.createElement("small"), art = giftArt(inside);
            b.className = "vc-gift-thing";
            text.textContent = name;
            small.textContent = price ? coins(price) : many! > 1 ? `x${many}` : "";
            b.append(big(art, Math.max(1, Math.min(3, Math.floor(56 / Math.max(art.width, art.height))))), text, small);
            return pressed(b, n === this.picked?.n);
        }));
        if (!things.length) grid.append(NOTHING[this.sort]);
        papers.append("Paper: ", ...PAPERS.map((p, n) => { const b = key(`paper ${n}`, "", () => { this.paper = n; this.draw(); }, p.name); b.title = p.name; b.append(big(presentArt(n), 2)); return pressed(b, n === this.paper); }));
        const price = this.picked?.kind === "h" ? itemOf(HATS[this.picked.n])!.price : 0, to = friends.find(f => f.id === this.friend);
        const give = key("give", !to ? "Pick a friend" : !this.picked ? "Pick a present" : `Give it to ${to.name}${price ? `: ${coins(price)}` : ""}`, () => {
            if (!to || !this.picked) return;
            const name = giftName(this.picked), wrong = this.o.give(this.picked, this.paper, to.id);
            if (!wrong) { this.picked = undefined; this.paper = randomPaper(); }
            this.draw();
            this.say(wrong ?? `${name}: wrapped, and on its way to ${to.name}!`);
        });
        give.classList.add("vc-cat-yes");
        give.disabled = !to || !this.picked;
        end.append(give);
        return [row, kinds, grid, papers, end];
    }
}
type Key = (name: string, text: string, click: () => void, label?: string) => HTMLButtonElement;
function div(name: string) { const el = document.createElement("div"); el.className = name; return el; }
function pressed(b: HTMLButtonElement, on: boolean) { b.setAttribute("aria-pressed", `${on}`); return b; }

const CSS = `
.vc-gift { width: 476px; }
.vc-gift-friends { max-height: 74px; overflow-y: auto; align-items: center; color: #cbbce6; }
.vc-gift-friends button { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vc-gift-grid { display: grid; grid-template-columns: repeat(4, 1fr); align-content: start; gap: 8px; margin-top: 8px; padding: 6px 12px; height: min(220px, 34vh); overflow-y: auto; }
.vc-gift-grid.vc-gift-mine { grid-template-columns: repeat(2, 1fr); height: min(330px, 46vh); }
.vc-gift-card { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 4px 10px; background: #3a3052; box-shadow: 0 0 0 2px #120d1c; text-align: center; overflow-wrap: anywhere; }
.vc-gift-do { display: flex; gap: 8px; }
.vc-gift-do button { min-height: 34px; }
.vc-gift-do button[aria-disabled=true] { opacity: .5; }
.vc-gift .vc-gift-thing { display: flex; flex-direction: column; align-items: center; gap: 4px; min-height: 116px; padding: 8px 2px; background: #3a3052; overflow-wrap: anywhere; }
.vc-gift .vc-gift-thing canvas { margin: auto; }
.vc-gift-thing small { color: #ffe08a; min-height: 1em; }
.vc-gift .vc-gift-thing[aria-pressed=true], .vc-gift .vc-gift-papers button[aria-pressed=true] { background: #d6487e; }
.vc-gift-papers { align-items: center; color: #cbbce6; }
.vc-gift .vc-gift-papers button { display: grid; place-items: center; width: 44px; height: 40px; padding: 2px; background: #3a3052; }
.vc-gift-end button { min-width: 240px; min-height: 40px; }
.vc-gift-gave { margin: 0; padding: 8px 12px 0; color: #cbbce6; text-align: center; overflow-wrap: anywhere; }
.vc-gift-shaking { animation: vc-gift-shake .5s steps(1); }
@keyframes vc-gift-shake { 0%, 100% { transform: none; } 15%, 45%, 75% { transform: translate(-6px, -4px) rotate(-12deg); } 30%, 60%, 90% { transform: translate(6px, -4px) rotate(12deg); } }
@media (prefers-reduced-motion: reduce) { .vc-gift-shaking { animation: none; } }
`;
