/*
 * Fishing: a pond appears on your screen, your animal sits down next to it, and you click when the bobber goes under.
 * Idle: it catches things by itself, but slower, and some get away. Also while Discord is minimised.
 */

import { bookKey, FISH, fishName, rarity } from "./games";
import { pixelate, PIXEL_CSS } from "./pixel";

export type Gear = "bait" | "hook";
export type Bob = "calm" | "nibble" | "bite" | "out";
interface Options {
    begin(host?: string): boolean;    // the pond appears, or you go to a friend's. False if it can't
    company(): string[];              // who else is at the pond: together they bite faster
    end(): void;
    corner(on: boolean): void;        // idle: the pond goes to the corner, out of the way
    where(): DOMRect | undefined;     // the pond on your screen
    sitting(): boolean;               // it's there and not doing something else
    bob(how: Bob): void;
    leap(fish: string): void;         // out of the water it comes
    book(): Record<string, number>;   // how many of each fish you caught
    caught(book: Record<string, number>): void;
    showOff(fish: number): void;      // your animal holds it up, for everyone
    keep(fish: number): boolean;      // into your aquarium. False if it's full
    has?(gear: Gear): boolean;        // bought in the shop
    earn?(weight: number, idle: boolean): number;   // coins for it (from how rare it is). Tells how many you got
}
const BITE = 1300;
/** idle: how often one that bites isn't lost, how long one takes, and how often it looks at the clock while you're away */
const LUCK = .65, AWAY_CHECK = 15_000;
const wait = () => 16_000 + Math.random() * 25_000;
/** the golden hook: rare ones come twice as often */
export function pick(golden = false) {
    const often = (n: number) => FISH[n][2] * (golden && FISH[n][2] < 3 ? 2 : 1);
    let roll = Math.random() * FISH.reduce((s, _, n) => s + often(n), 0), i = 0;
    while (i < FISH.length - 1 && (roll -= often(i)) > 0) i++;
    return i;
}
function grid(got: Record<string, number>, all = true) {
    const el = document.createElement("div");
    el.className = "vc-cat-book";
    for (const [i, [emoji, name]] of FISH.entries()) {
        const cell = document.createElement("span"), n = got[bookKey(i)] ?? 0;
        if (!n && !all) continue;
        cell.textContent = emoji;
        cell.title = n ? `${name}: ${n}` : "Not caught yet";
        if (!n) cell.classList.add("vc-cat-none");
        else cell.append(Object.assign(document.createElement("small"), { textContent: `${n}` }));
        el.append(cell);
    }
    return el;
}

export class Fishing {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private timer = 0;
    private follow = 0;
    private popup = 0;
    private biting = false;
    private idle = false;
    private count = 0;

    constructor(private o: Options) { this.style.textContent = PIXEL_CSS + CSS; }

    get open() { return !!this.root; }

    /** host: at that friend's pond */
    start(idle = false, host?: string) {
        if (host) this.stop();
        this.idle = idle;
        if (this.root) return this.drawIdle();
        if (!this.o.begin(host)) return;
        this.count = 0;
        document.head.append(this.style);
        const el = this.root = document.createElement("div");
        el.className = "vc-px vc-fishing";
        el.innerHTML = `<button type="button" class="vc-fishing-reel" aria-label="Reel in"></button><div class="vc-fishing-got vc-px-window" hidden></div>
            <div class="vc-fishing-bar vc-px-window"><span role="status" aria-live="polite"></span><div><button type="button" data-do="idle" title="Your animal fishes by itself. Slower, and some get away">💤 Idle</button><button type="button" data-do="book" title="Fish book" aria-label="Fish book">📖</button><button type="button" data-do="stop" title="Stop fishing" aria-label="Stop fishing">✕</button></div></div>`;
        el.addEventListener("keydown", e => { if (e.repeat) e.preventDefault(); e.stopPropagation(); if (e.key === "Escape") this.stop(); });
        el.querySelector<HTMLElement>(".vc-fishing-reel")!.onclick = () => this.reel();
        el.querySelector<HTMLElement>("[data-do=idle]")!.onclick = () => { this.idle = !this.idle; this.drawIdle(); if (!this.biting) this.cast(); };
        el.querySelector<HTMLElement>("[data-do=book]")!.onclick = () => this.book();
        el.querySelector<HTMLElement>("[data-do=stop]")!.onclick = () => this.stop();
        document.body.append(el);
        pixelate(el);
        document.addEventListener("visibilitychange", this.onAway);
        this.follow = window.setInterval(this.place, 400);
        this.place();
        this.drawIdle();
        this.cast();
    }

    stop() {
        if (!this.root) return;
        clearTimeout(this.timer); clearTimeout(this.popup); clearInterval(this.follow);
        document.removeEventListener("visibilitychange", this.onAway);
        this.away = undefined;
        this.biting = false;
        this.root.remove();
        this.root = undefined;
        this.style.remove();
        this.o.end();
    }

    private bait() { return this.o.has?.("bait") ? .7 : 1; }
    private wait() { return wait() * this.bait(); }
    private later(ms: number, then: () => void) { clearTimeout(this.timer); this.timer = window.setTimeout(then, ms); }
    private say(text: string) { const el = this.root?.querySelector("[role=status]"); if (el && el.textContent !== text) el.textContent = text; }
    private drawIdle() {
        if (!this.root) return;
        this.root.querySelector("[data-do=idle]")!.setAttribute("aria-pressed", `${this.idle}`);
        this.root.classList.toggle("vc-fishing-idle", this.idle);
        this.o.corner(this.idle);
        this.place();
    }

    // the buttons stay with the pond
    private place = () => {
        const at = this.o.where(), el = this.root;
        if (!el) return;
        if (!at) return this.stop();   // no animal, no pond
        const reel = el.querySelector<HTMLElement>(".vc-fishing-reel")!, bar = el.querySelector<HTMLElement>(".vc-fishing-bar")!, got = el.querySelector<HTMLElement>(".vc-fishing-got")!;
        const mid = (w: number) => Math.max(8, Math.min(at.left + at.width / 2 - w / 2, innerWidth - w - 8));
        Object.assign(reel.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px` });
        Object.assign(bar.style, { left: `${mid(bar.offsetWidth)}px`, top: `${Math.min(at.bottom + 12, innerHeight - bar.offsetHeight - 8)}px` });
        Object.assign(got.style, { left: `${mid(got.offsetWidth)}px`, top: `${Math.max(8, at.top - got.offsetHeight - 46)}px` });
    };

    // minimised: nothing to see, and the browser makes timers slow and late. So then it only looks at how much time went by
    private away?: { last: number; time: number; next: number; got: Record<string, number>; fresh: number; coins: number; };
    private onAway = () => {
        if (document.hidden) {
            if (!this.idle || this.away) return;
            this.biting = false;
            this.away = { last: Date.now(), time: 0, next: this.wait(), got: {}, fresh: 0, coins: 0 };
            return this.later(AWAY_CHECK, this.catchUp);
        }
        if (!this.away) return;
        this.catchUp();
        const { got, fresh, coins } = this.away, n = Object.values(got).reduce((a, b) => a + b, 0);
        this.away = undefined;
        this.cast();
        if (!n) return;
        const text = document.createElement("p");
        text.textContent = `While you were away: caught ${n}!${fresh ? ` ${fresh} new!` : ""}${coins ? ` +${coins} coin${coins === 1 ? "" : "s"}` : ""}`;
        this.show(20_000, text, grid(got, false));
    };
    private catchUp = () => {
        const a = this.away;
        if (!a) return;
        // (a big gap means the computer was asleep, and then so were the fish)
        const now = Date.now();
        a.time += Math.min(now - a.last, 300_000);
        a.last = now;
        const book = this.o.book();
        let any = false;
        for (; a.time >= a.next; a.next = this.wait()) {
            a.time -= a.next;
            if (Math.random() >= LUCK) continue;
            const i = pick(this.o.has?.("hook")), key = bookKey(i);
            if (!book[key]) a.fresh++;
            book[key] = (book[key] ?? 0) + 1;
            a.got[key] = (a.got[key] ?? 0) + 1;
            a.coins += this.o.earn?.(FISH[i][2], true) ?? 0;
            this.count++;
            any = true;
        }
        if (any) this.o.caught(book);
        this.later(AWAY_CHECK, this.catchUp);
    };

    private cast = () => {
        if (this.away) return;
        this.biting = false;
        if (!this.o.sitting()) {
            this.o.bob("out");
            this.say(this.idle ? "Going there..." : "On the way to the pond...");
            return this.later(400, this.cast);
        }
        this.o.bob("calm");
        const company = this.o.company();
        this.say(this.idle ? `Idle. Caught ${this.count}` : company.length ? `With ${company.join(", ")}!` : "Click when it goes under!");
        const nibble = () => {
            this.o.bob("nibble");   // only sniffing at it
            this.later(700, () => { this.o.bob("calm"); this.later(500 + Math.random() * 2500, this.bite); });
        };
        this.later((this.idle ? this.wait() - 4000 : (2000 + Math.random() * 5000) * this.bait()) * (company.length ? .7 : 1), Math.random() < .5 ? nibble : this.bite);
    };

    private bite = () => {
        if (!this.o.sitting()) return this.cast();
        this.biting = true;
        this.o.bob("bite");
        this.say(this.idle ? "❗ Something bites!" : "❗ NOW! Click!");
        this.later(BITE, () => {
            this.biting = false;
            if (this.idle && Math.random() < LUCK) return this.land();
            this.o.bob("calm");
            this.say("It got away...");
            this.later(1500, this.cast);
        });
    };

    private reel() {
        if (this.biting) return this.land();
        if (this.idle || !this.o.sitting()) return;
        this.o.bob("out");
        this.say("Too early! It swam away");
        this.later(1500, this.cast);
    }

    private land() {
        this.biting = false;
        this.count++;
        const i = pick(this.o.has?.("hook")), n = i * 16 + Math.floor(Math.random() * 16), [emoji, , weight] = FISH[i], got = this.o.book(), key = bookKey(i), fresh = !got[key];
        got[key] = (got[key] ?? 0) + 1;
        this.o.caught(got);
        const coins = this.o.earn?.(weight, this.idle) ?? 0;
        this.o.bob("out");
        this.o.leap(emoji);
        this.say("Got one!");
        const text = document.createElement("p"), row = document.createElement("div");
        text.textContent = `${fishName(n)}  ·  ${rarity(weight)}${fresh ? "  ·  NEW!" : ""}${coins ? `  ·  +${coins} coin${coins === 1 ? "" : "s"}` : ""}`;
        const button = (label: string, click: (b: HTMLButtonElement) => void) => {
            const b = document.createElement("button");
            b.type = "button"; b.textContent = label; b.onclick = () => click(b);
            row.append(b);
        };
        button("Show friends", b => { this.o.showOff(n); b.disabled = true; b.textContent = "Shown!"; });
        button("Keep", b => { const ok = this.o.keep(n); b.disabled = true; b.textContent = ok ? "In your tank!" : "Tank is full!"; this.place(); });
        this.show(9000, text, row);
        this.later(2200, this.cast);
    }

    private show(ms: number, ...what: HTMLElement[]) {
        const got = this.root!.querySelector<HTMLElement>(".vc-fishing-got")!;
        clearTimeout(this.popup);
        const x = document.createElement("button");
        x.type = "button"; x.className = "vc-fishing-x"; x.textContent = "✕";
        x.setAttribute("aria-label", "Close");
        x.onclick = () => { clearTimeout(this.popup); got.hidden = true; };
        got.replaceChildren(x, ...what);
        got.hidden = false;
        this.place();
        if (ms) this.popup = window.setTimeout(() => { got.hidden = true; }, ms);
    }

    private book() {
        const box = this.root!.querySelector<HTMLElement>(".vc-fishing-got")!, old = box.querySelector(".vc-cat-book");
        if (old && !box.hidden) { box.hidden = true; return; }
        const got = this.o.book(), text = document.createElement("p");
        text.textContent = `📖 Fish book: ${FISH.filter((_, i) => got[bookKey(i)]).length} of ${FISH.length}`;
        this.show(0, text, grid(got));
    }
}

const CSS = `
.vc-fishing > * { position: fixed; z-index: 9999; }
.vc-fishing [hidden] { display: none !important; }
.vc-fishing button { cursor: pointer; padding: 4px 9px; }
.vc-fishing button:hover:not(:disabled) { filter: brightness(1.2); }
.vc-fishing button:disabled { opacity: .6; cursor: default; }
.vc-px.vc-fishing > .vc-fishing-reel { margin: 0; padding: 0; background: none; box-shadow: none; transform: none; }
.vc-fishing-bar { width: 264px; padding: 9px 10px; text-align: center; box-sizing: border-box; }
/* idle: small, and you can click on what's behind the water */
.vc-fishing-idle > .vc-fishing-bar { width: 200px; padding: 5px 6px; }
.vc-fishing-idle > .vc-fishing-bar > span { margin-bottom: 2px; }
.vc-fishing-idle > .vc-fishing-reel { pointer-events: none; visibility: hidden; }
.vc-fishing-bar > span { display: block; min-height: 24px; margin-bottom: 6px; }
.vc-fishing-got { max-width: 330px; padding: 10px 44px 10px 12px; text-align: center; }
.vc-px .vc-fishing-got > .vc-fishing-x { position: absolute; right: 6px; top: 6px; padding: 0 7px; }
.vc-fishing-got p { margin: 0 0 8px; }
.vc-fishing :is(.vc-fishing-got, .vc-fishing-bar) > div:not(.vc-cat-book) { display: flex; justify-content: center; gap: 8px; }
.vc-cat-book { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; }
.vc-cat-book span { position: relative; padding: 4px; }
.vc-cat-book span.vc-cat-none canvas { filter: brightness(0) invert(.3); }
.vc-cat-book small { position: absolute; right: 2px; bottom: 1px; }
`;
