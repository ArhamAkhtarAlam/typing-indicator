/*
 * Games you really play: tug of war, rock paper scissors, dodging lasers, a race, and baking a cake together. (Fishing is in fishing.ts.) The little windows with buttons, and who's winning.
 * Like cats.ts: no Discord or Vencord code in here. The animals act it out (Cats.showGame).
 *
 * Messages go through the server like emotes: a game's code (6 letters) and then what happened.
 *   a<kind> asks, y = yes, n = no, s<kind> = it starts (with whoever said yes first), q = left
 *   c<n> = pulled n times so far (or dodged for n tenths of a second, or ran n steps), f<n> = and that was all (in a race: got there after n tenths of a second). p<round><r|p|s> = picked that
 *   Airplane race: v<7 letters> = where your airplane is (fly.ts), f<n> = finished after n tenths of a second
 *   Mini golf: v<7 letters> = where your ball is (golf.ts), f<n> = done after n hits
 *   Baking: p<step><0|1|2> = how well that step went (missed, good, perfect)
 * Everyone who can see both players' animals gets them too, and can choose to watch.
 */

import { FULL, polaroid } from "./album";
import { FLY_LONGEST, Race, raceCourse, readFlySpot, RINGS, Spot, spotSeed } from "./fly";
import { GAVE_UP, golfSeed, GolfSpot, HOLES, Match, readGolf } from "./golf";
import { MAX_FEEDBACK, Step } from "./welcome";
import { pixelate, PIXEL_CSS } from "./pixel";
import { drawnFish } from "./fishes";
import { BAKED } from "./things";

export type Kind = "t" | "r" | "d" | "k" | "b" | "w" | "g";
type Throw = "r" | "p" | "s";
/** what the animals act out */
export interface Show { kind: Kind; a: string; b: string; shift: number; throws?: [Throw, Throw]; winner?: string; over: boolean; closed: boolean; seed: string; out: Record<string, boolean>; hit?: () => boolean; pulls?: Record<string, number>; round?: number; marks?: [number, number]; cake?: 0 | 1 | 2; dish?: number; }
interface Options {
    send(to: string[], seed: string, instead?: string): void;   // instead: drop unsent ones that start with this
    name(id: string): string;
    mode(): string;              // "ask", "watch", "mine" (don't show other people's games) or "off"
    show(show: Show): void;
    letter(to: string, text: string): void;   // you wrote back
    share(photo: File): void;
    save(photo: File): void;
    best(tenths?: number): number;   // your longest time dodging lasers. With a number: remember it if it's longer
    fastest(tenths?: number): number;   // your fastest race alone, 0 = none yet. With a number: remember it if it's faster
    earn?(coins: number): void;
    /** you fly an airplane race. Nothing = stop flying. False: it didn't start */
    fly?(race?: Race): boolean;
    /** you play mini golf against someone. Nothing = stop. False: it didn't start */
    golf?(match?: Match): boolean;
    look?(id: string): string;
    /** you're in the air, so you can't click on anything */
    flying?(): boolean;
    /** you baked something good. Says if there was room for it in the fridge */
    keep?(dish: number, how: number): boolean;
    /** ...and you want to eat it right away */
    eat?(dish: number, how: number): void;
}
interface Game extends Show {
    id: string; mine: boolean; watching: boolean;
    pulls: Record<string, number>; done: Record<string, boolean>;
    picks: Record<string, Record<number, Throw>>; baked: Record<string, Record<number, number>>; round: number; score: Record<string, number>; times: Record<string, number>;
    where: Record<string, Spot & { at: number; }>;
    balls: Record<string, GolfSpot & { at: number; }>;
    text?: string; kept?: boolean; card?: Card; timers: Set<number>; draw?: () => void;
}

export const GAMES: Record<string, Kind> = { tug: "t", rps: "r", dodge: "d", sprint: "k", bake: "b", planerace: "w", golf: "g" };
const TITLES: Record<Kind, string> = { t: "tug of war", r: "rock paper scissors", d: "dodge the lasers", k: "a sprint", b: "baking", w: "an airplane race", g: "mini golf" };
const doing = (kind: Kind, dish = 0) => kind === "w" ? "race you in paper airplanes" : kind === "b" ? `bake ${BAKERY[dish].a}` : `play ${TITLES[kind]}`;
const EGGS = ["Crack the eggs", "CRACK!"], KNEAD = ["Knead the dough", "KNEAD!"];
/** in the same order as BAKED */
const BAKERY: { a: string; emoji: string; first: string[]; second: string[]; }[] = [
    { a: "a cake", emoji: "🎂", first: EGGS, second: ["Now stir!", "STIR!"] },
    { a: "cookies", emoji: "🍪", first: EGGS, second: ["Now cut them out!", "CUT!"] },
    { a: "a pizza", emoji: "🍕", first: KNEAD, second: ["Throw it in the air and catch it!", "CATCH!"] },
    { a: "bread", emoji: "🍞", first: KNEAD, second: ["Now roll it into shape!", "ROLL!"] },
    { a: "cupcakes", emoji: "🧁", first: EGGS, second: ["Now fill the little cups!", "FILL!"] },
    { a: "gingerbread", emoji: "🏠", first: KNEAD, second: ["Now cut out the shapes!", "CUT!"] },
];
/** the last letter of a game's code says what you bake (older versions don't know that, and see a cake) */
const dishOf = (id: string) => { const n = parseInt(id[5], 36); return n < BAKED.length ? n : 0; };
/** baking: stop the marker in the green part. lap: ms from one side to the other. once: it doesn't come back */
const STEPS: { say: string; button: string; lap: number; zone: number; once?: boolean; }[] = [
    { say: " in the green part!", button: "", lap: 2100, zone: .24 },
    { say: " Same thing, a bit faster", button: "", lap: 1600, zone: .22 },
    { say: "It's in the oven! Take it out when it's golden", button: "TAKE IT OUT!", lap: 7500, zone: .2, once: true },
];
const BAKE_TIME = 13_000, GOLDEN = .66;
/** steps to the flag, and the longest a race can take (tenths of a second) */
export const RACE_STEPS = 60;
const RACE_LONGEST = 300;

// ---------- fishing ----------
// (the drawings are in fishes.ts: first the ones that never had an emoji, then the first 22)
const FIRST_FISH: [emoji: string, name: string, weight: number][] = [
    ["🐟", "fish", 10], ["🐠", "tropical fish", 9], ["🦐", "shrimp", 8], ["🥾", "old boot", 8], ["🧦", "soggy sock", 7], ["🐸", "frog", 7], ["🦀", "crab", 7],
    ["🐡", "pufferfish", 4], ["🦑", "squid", 4], ["🐙", "octopus", 4], ["🪼", "jellyfish", 4], ["🐢", "turtle", 3.5], ["🍣", "sushi (already made?)", 3], ["🌿", "clump of seaweed", 5],
    ["🦈", "shark", 1.4], ["🐬", "dolphin", 1.4], ["🐋", "whale", 1], ["🦞", "lobster", 1.6], ["🦆", "duck (it was just swimming)", 1.2],
    ["👑", "golden crown", .35], ["💎", "diamond", .35], ["🧜", "mermaid (she waves)", .25],
];
const MORE_FISH: [string, number][] = [["goldfish", 8], ["salmon", 8], ["clownfish", 7], ["sardine", 8], ["catfish (it meows)", 6], ["koi", 4], ["seahorse", 4], ["eel", 4], ["starfish", 5], ["piranha", 3],
    ["axolotl", 1.4], ["manta ray", 1.3], ["swordfish", 1.4], ["anglerfish", 1.2], ["blobfish", 1.3], ["moonfish", .3], ["ghost fish", .3], ["fish in a fedora", .3]];
/** friends get the place in this list, so only ever add new ones at the end */
export const FISH: [picture: string, name: string, weight: number][] = [
    ...FIRST_FISH.map(([, name, weight], n): [string, string, number] => [drawnFish(MORE_FISH.length + n), name, weight]),
    ...MORE_FISH.map(([name, weight], n): [string, string, number] => [drawnFish(n), name, weight]),
];
/** what the fish book calls it. The first ones were emoji once, and are still saved like that */
export const bookKey = (n: number) => FIRST_FISH[n]?.[0] ?? FISH[n][0];
const ODD = ["Tiny", "Chonky", "Sleepy", "Grumpy", "Fancy", "Sparkly", "Confused", "Smol", "Shy", "Dramatic", "Wiggly", "Very wet", "Majestic", "Silly", "Polite", "Suspicious"];
export const rarity = (w: number) => w >= 5 ? "common" : w >= 3 ? "not so common" : w >= 1 ? "rare!" : "LEGENDARY!!";
/** "Chonky pufferfish", from the number that goes to friends: fish * 16 + how it is */
export function fishName(n: number) {
    const f = FISH[Math.floor(n / 16)];
    return f && `${f[0]} ${ODD[n % 16]} ${f[1]}`;
}
const HANDS: Record<Throw, string> = { r: "✊", p: "✋", s: "✌️" };
const BEATS: Record<Throw, Throw> = { r: "s", p: "r", s: "p" };
export const MAX_LETTER = 300;
const PULL_TIME = 8000, ANSWER_TIME = 30_000, PICK_TIME = 15_000, SHOW_TIME = 2200, TO_WIN = 2, LIVES = 3, LONGEST = 180;
const seconds = (tenths: number) => `${(tenths / 10).toFixed(1)} s`;

const CSS = `
#vc-cat-games { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 9999; display: flex; flex-direction: column; gap: 8px; align-items: center; pointer-events: none; }
.vc-cat-card { pointer-events: auto; min-width: 250px; max-width: 340px; padding: 12px 14px; border-radius: 12px; background: #1e1f24f2; color: #f2f3f5; border: 2px solid #000; box-shadow: 0 6px 20px #0008; font: 500 14px/1.35 var(--font-primary, sans-serif); text-align: center; animation: vc-cat-card .2s ease-out; }
@keyframes vc-cat-card { from { transform: translateY(14px); opacity: 0; } }
.vc-cat-card b { display: block; font-weight: 700; overflow-wrap: anywhere; }
.vc-cat-card p { margin: 4px 0 0; min-height: 19px; overflow-wrap: anywhere; }
.vc-cat-buttons { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 10px; }
.vc-cat-card button { padding: 7px 14px; border: 2px solid #000; border-radius: 8px; background: #4a4d57; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
.vc-cat-card button:hover { filter: brightness(1.15); }
.vc-cat-card button:active { transform: translateY(2px); }
.vc-cat-card button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
.vc-cat-card button:disabled { opacity: .4; cursor: default; }
.vc-cat-card button.vc-cat-yes { background: #d6487e; }
.vc-cat-card button.vc-cat-pull { width: 100%; padding: 16px; font-size: 20px; }
.vc-cat-card button.vc-cat-hand { font-size: 28px; padding: 6px 14px; }
.vc-cat-card button.vc-cat-picked { background: #d6487e; opacity: 1; }
.vc-cat-card.vc-cat-paper { background: #fff8e7; color: #3b2f2f; max-width: 380px; }
.vc-cat-paper p { margin: 8px 2px 4px; max-height: 40vh; overflow: auto; white-space: pre-wrap; text-align: left; user-select: text; }
#vc-cat-games:has(.vc-cat-tour) { z-index: 10001; }
.vc-cat-news { max-height: 56vh; margin-top: 6px; overflow-y: auto; text-align: left; }
.vc-cat-news span { color: #ffe08a; }
.vc-cat-news ul { margin: 2px 0 8px; padding-left: 20px; list-style: square; }
.vc-cat-news li { margin: 4px 0; font-family: VcPixel, var(--font-primary, sans-serif); font-size: 20px; line-height: 21px; }
.vc-cat-mirror { position: relative; margin: 6px auto 0; image-rendering: pixelated; background: #cfe6ff; box-shadow: 0 0 0 4px #c79a45, 0 0 0 6px #120d1c; }
.vc-cat-mirror > div { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transform-origin: 0 0; }
.vc-cat-plate { display: block; margin: 6px auto 0; width: 80px; image-rendering: pixelated; }
.vc-cat-card textarea { box-sizing: border-box; width: 100%; height: 84px; margin-top: 8px; padding: 8px; border: 2px solid #000; border-radius: 8px; background: #fffdf6; color: #3b2f2f; font: inherit; resize: none; }
.vc-cat-polaroid { display: block; margin: 8px auto 4px; max-width: 100%; max-height: 42vh; border-radius: 3px; box-shadow: 0 3px 10px #0008; transform: rotate(-1.5deg); }
.vc-cat-rope { position: relative; height: 12px; margin-top: 10px; border-radius: 6px; background: linear-gradient(90deg, #d6487e 50%, #2f6fd0 50%); border: 2px solid #000; }
.vc-cat-bake { position: relative; height: 18px; margin: 10px 4px 0; background: #171222; box-shadow: 0 0 0 2px #120d1c; }
.vc-cat-bake.vc-cat-oven { background: linear-gradient(90deg, #fff0c9 0 30%, #f7d58c 30% 56%, #e9a640 56% 76%, #8a4b22 76% 88%, #2a1a14 88%); }
.vc-cat-bake u { position: absolute; top: 0; bottom: 0; background: #4fae5c; }
.vc-cat-bake u + u { background: #b6f08c; }
.vc-cat-oven u { background: none; box-shadow: inset 0 0 0 2px #fff; }
.vc-cat-oven u + u { box-shadow: none; background: #fff6; }
.vc-cat-bake i { position: absolute; top: -5px; bottom: -5px; width: 4px; margin-left: -2px; background: #fff; box-shadow: 0 0 0 2px #120d1c; }
.vc-cat-rope i { position: absolute; top: -5px; left: 50%; width: 8px; height: 18px; margin-left: -6px; border-radius: 3px; background: #fff; border: 2px solid #000; transition: left .12s; }
`;

const golfed = (hits: number) => hits >= GAVE_UP ? "gave up" : `${hits} hits`;
const flown = (tenths: number) => tenths >= FLY_LONGEST ? "didn't finish" : seconds(tenths);

class Card {
    readonly el = document.createElement("div");
    readonly text = document.createElement("p");
    private title = document.createElement("b");
    private row = document.createElement("div");
    extra?: HTMLElement;

    constructor(root: HTMLElement, title: string, text = "") {
        this.el.className = "vc-cat-card";
        this.row.className = "vc-cat-buttons";
        this.title.textContent = title;
        this.text.textContent = text;
        this.el.append(this.title, this.text, this.row);
        // typing on a button isn't for the chat, and holding Enter isn't mashing
        this.el.addEventListener("keydown", e => { if (e.repeat) e.preventDefault(); e.stopPropagation(); });
        root.append(this.el);
    }
    head(text: string) { this.title.textContent = text; }
    say(text: string) { this.text.textContent = text; }
    buttons(...list: [label: string, style: string, click: () => void, hint?: string][]) {
        this.row.replaceChildren(...list.map(([label, style, click, hint]) => {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = label;
            b.className = style;
            if (hint) b.title = hint;
            b.addEventListener("click", click);
            return b;
        }));
        return [...this.row.children] as HTMLButtonElement[];
    }
    rope() {
        const bar = document.createElement("div"), mark = document.createElement("i");
        bar.className = "vc-cat-rope";
        bar.append(mark);
        this.text.after(bar);
        this.extra = bar;
        return mark;
    }
    /** something big under the text, instead of what was there */
    show(el?: HTMLElement) {
        this.extra?.remove();
        this.extra = el;
        if (el) this.text.after(el);
    }
    close() { this.el.remove(); }
}

export class Games {
    private root = document.createElement("div");
    private style = document.createElement("style");
    private games = new Map<string, Game>();
    private asked?: { id: string; kind: Kind; friends: Set<string>; card: Card; timer: number; };   // you asked them
    private invite?: { id: string; kind: Kind; from: string; card: Card; timer: number; yes: boolean; };   // they asked you
    private hidden = false;

    constructor(private o: Options) {
        this.style.textContent = CSS + PIXEL_CSS;
        this.root.id = "vc-cat-games";
        this.root.className = "vc-px";
        document.head.append(this.style);
        document.body.append(this.root);
        pixelate(this.root);
    }

    stop() {
        this.choices.forEach(done => done());
        this.quitMine();
        this.cancelAsk();
        if (this.invite) this.answer(false);
        for (const g of this.games.values()) this.end(g);
        this.root.remove();
        this.style.remove();
    }

    get busy() { return !!this.asked || !!this.invite?.yes || [...this.games.values()].some(g => g.mine && !g.over); }

    /** !hide: no windows at all */
    hide(on: boolean) {
        this.hidden = on;
        this.root.style.display = on ? "none" : "";
        if (!on) return;
        this.choices.forEach(done => done());
        this.quitMine();
        this.cancelAsk();
        if (this.invite) this.answer(false);
        for (const g of this.games.values()) this.end(g);
    }

    /** only you get this. It waits until you open it, also while everything is hidden */
    letter(from: string, text: string) {
        const card = new Card(this.root, `✉️ A letter from ${this.o.name(from)}`, "Only you can open it");
        card.buttons(["Open", "vc-cat-yes", () => {
            card.el.classList.add("vc-cat-paper");
            card.head(`From ${this.o.name(from)}`);
            card.say(text);
            card.buttons(["Write back", "vc-cat-yes", () => { card.close(); this.write(from); }], ["Close", "", () => card.close()]);
        }], ["Throw away", "", () => card.close()]);
    }
    write(to: string, text = "") {
        const card = new Card(this.root, `To ${this.o.name(to)}`), paper = document.createElement("textarea");
        card.el.classList.add("vc-cat-paper");
        paper.maxLength = MAX_LETTER;
        paper.value = text;
        paper.setAttribute("aria-label", "Your letter");
        card.text.replaceWith(paper);
        card.buttons(["Send", "vc-cat-yes", () => {
            if (!paper.value.trim()) return paper.focus();
            card.close();
            this.o.letter(to, paper.value.trim());
        }], ["Never mind", "", () => card.close()]);
        paper.focus();
    }

    /** three pictures: [left], who's on it, and the date */
    photo(shots: HTMLCanvasElement[], caption: string, album?: { added: Promise<number | undefined>; open: () => void; }) {
        const card = new Card(this.root, "📸 Your photos!"), polaroids = shots.map(s => polaroid(s, caption));
        let n = 0, kept = "";
        const count = () => card.say(`${n + 1} of ${shots.length}${kept}`);
        void album?.added.then(got => { kept = got === shots.length ? ". They're in your album too!" : got ? `. Only ${got} fit in your album` : got === 0 ? `. ${FULL}` : ". Couldn't put them in your album"; count(); });
        const show = () => {
            const el = polaroids[n];
            card.extra?.remove();
            card.text.after(card.extra = el);
            el.className = "vc-cat-polaroid";
            el.setAttribute("role", "img");
            el.setAttribute("aria-label", `${caption}, photo ${n + 1} of ${shots.length}`);
            count();
        };
        const file = () => new Promise<File>((ok, no) => polaroids[n].toBlob(b => b ? ok(new File([b], `oneko-photo-${Date.now()}.png`, { type: "image/png" })) : no(new Error("no picture")), "image/png"));
        card.buttons(["Next", "", () => { n = (n + 1) % shots.length; show(); }], ["Share", "vc-cat-yes", async () => this.o.share(await file()), "Puts it in the chat you have open. You still press send yourself"], ["Save", "", async () => this.o.save(await file())], ...album ? [["Album", "", () => { card.close(); album.open(); }] as [string, string, () => void]] : [], ["Close", "", () => card.close()]);
        show();
    }

    private quitMine() { for (const g of this.games.values()) if (g.mine && g.b && !g.over) this.o.send([g.a === "me" ? g.b : g.a], `${g.id}q`); }
    private cancelAsk() {
        if (!this.asked) return;
        this.o.send([...this.asked.friends].slice(0, 8), `${this.asked.id}q`);
        this.closeAsk();
    }

    private offer?: Card;
    /** a friend wants to sell you something. False: there's already one open */
    deal(title: string, text: string, picture: HTMLCanvasElement, answer: (yes: boolean) => void) {
        if (this.offer || this.hidden) return false;
        const card = this.offer = new Card(this.root, title, text), end = (yes: boolean) => { clearTimeout(timer); card.close(); if (this.offer === card) this.offer = undefined; answer(yes); };
        const timer = window.setTimeout(() => end(false), 45_000);
        picture.className = "vc-cat-plate";
        card.text.before(picture);
        card.buttons(["Buy", "vc-cat-yes", () => end(true)], ["No thanks", "", () => end(false)]);
        return true;
    }
    private news?: Card;
    /** something with two buttons that stays until you pick one. A new one takes the old one's place */
    tell(title: string, text: string, yes: string, click: () => void, no = "Later") {
        const close = () => { card.close(); if (this.news === card) this.news = undefined; };
        this.news?.close();
        const card = this.news = new Card(this.root, title, text);
        card.buttons([yes, "vc-cat-yes", () => { close(); click(); }], [no, "", close]);
    }
    private added?: Card;
    /** what the update added. done: you closed it */
    whatsNew(news: [version: number, added: string[]][], done: () => void) {
        this.added?.close();
        const card = this.added = new Card(this.root, "What's new"), list = document.createElement("div");
        list.className = "vc-cat-news";
        for (const [version, added] of news) {
            const head = document.createElement("span"), ul = document.createElement("ul");
            head.textContent = `Version ${version}`;
            ul.append(...added.map(text => { const li = document.createElement("li"); li.textContent = text; return li; }));
            list.append(head, ul);
        }
        card.text.before(list);
        card.buttons(["Nice!", "vc-cat-yes", () => { card.close(); if (this.added === card) this.added = undefined; done(); }]);
    }
    private tour?: Card;
    /** one card after the other. done: also when they skip it */
    guide(steps: Step[], show: (what: "dress" | "emotes") => void, done: () => void) {
        this.tour?.close();
        const card = this.tour = new Card(this.root, ""), end = () => { card.close(); if (this.tour === card) this.tour = undefined; done(); };
        card.el.classList.add("vc-cat-tour");   // (on top of the windows it opens)
        const go = (n: number) => {
            const { title, text, show: look } = steps[n], last = n === steps.length - 1;
            card.head(title);
            card.say(text);
            const next = card.buttons(
                ...look ? [[look[0], "", () => show(look[1])] as [string, string, () => void]] : [],
                [last ? "Done" : `Next (${n + 1}/${steps.length})`, "vc-cat-yes", () => last ? end() : go(n + 1)],
                ...last ? [] : [["Skip", "", end] as [string, string, () => void]]).find(b => b.className === "vc-cat-yes");
            if (n) next?.focus();   // (not the first one: you may be typing)
        };
        go(0);
    }
    private idea?: Card;
    feedback(github: (text: string) => void, copy: (text: string) => void) {
        const old = this.idea?.el.querySelector("textarea");
        if (this.idea?.el.isConnected && old) return old.focus();
        const card = this.idea = new Card(this.root, "Got an idea, or is something broken?"), paper = document.createElement("textarea"), about = document.createElement("p");
        paper.maxLength = MAX_FEEDBACK;
        paper.placeholder = "I wish my animal could...";
        paper.setAttribute("aria-label", "Your feedback");
        card.text.before(paper);
        card.say("GitHub opens in your browser with this filled in, and you press the button there. Everyone can read it. No account? Copy it and send it to whoever gave you this.");
        const having = (then: (text: string) => void) => () => { const text = paper.value.trim(); if (!text) return paper.focus(); then(text); };
        card.buttons(["GitHub", "vc-cat-yes", having(text => { card.close(); github(text); })], ["Copy", "", having(copy)], ["Close", "", () => card.close()]);
        paper.focus();
    }
    /** something to choose. No answer: then(undefined) */
    choose(title: string, text: string, yes: string, no: string, ms: number, then: (answer?: boolean) => void, picture?: HTMLElement) {
        if (this.hidden) return;
        const card = new Card(this.root, title, text), done = (answer?: boolean) => { clearTimeout(timer); this.choices.delete(done); card.close(); then(answer); };
        const timer = window.setTimeout(done, ms);
        if (picture) { picture.classList.add("vc-cat-mirror"); card.text.before(picture); }
        this.choices.add(done);
        card.buttons([yes, "vc-cat-yes", () => done(true)], [no, "", () => done(false)]);
        return () => { if (this.choices.has(done)) done(); };
    }
    private choices = new Set<(answer?: boolean) => void>();
    private note(title: string, text = "") {
        if (this.hidden) return;
        const card = new Card(this.root, title, text);
        setTimeout(() => card.close(), 5000);
    }

    // ---------- asking ----------
    /** dish: what to bake. Nothing = a surprise */
    ask(kind: Kind, friends: string[], dish = Math.floor(Math.random() * BAKED.length)) {
        const id = Array.from({ length: 6 }, (_, n) => (n === 5 && kind === "b" ? dish : Math.floor(Math.random() * 36)).toString(36)).join("");
        const names = friends.map(this.o.name).join(", ");
        const card = new Card(this.root, `Asking ${names} to ${doing(kind, dishOf(id))}...`, friends.length > 1 ? "Whoever says yes first plays" : "");
        const timer = window.setTimeout(() => {
            this.cancelAsk();
            this.note(`${names} didn't answer`, "If they never saw it, they may need to update the plugins");
        }, ANSWER_TIME + 4000);
        card.buttons(["Never mind", "", () => this.cancelAsk()]);
        this.asked = { id, kind, friends: new Set(friends), card, timer };
        this.o.send(friends, `${id}a${kind}`);
    }
    /** dodging lasers alone, or a race against the clock */
    solo(kind: Kind = "d") { this.begin(kind === "k" ? "solok0" : "solo00", kind, "me", ""); }

    private closeAsk() {
        if (!this.asked) return;
        clearTimeout(this.asked.timer);
        this.asked.card.close();
        this.asked = undefined;
    }

    private invited(from: string, id: string, kind: Kind) {
        const both = this.asked;
        if (both?.kind === kind && both.friends.has(from)) {
            // you asked each other at the same time: that's a yes. The one with the first code counts
            if (both.id < id) return;
            this.closeAsk();
            this.invite = { id, kind, from, card: new Card(this.root, `${TITLES[kind]} ${kind === "b" ? "with" : "vs"} ${this.o.name(from)}`), yes: false, timer: 0 };
            return this.answer(true);
        }
        if (this.hidden || this.o.mode() === "off" || this.busy || this.o.flying?.()) return this.o.send([from], `${id}n`);
        if (this.invite) this.answer(false);
        const card = new Card(this.root, `${this.o.name(from)} wants to ${doing(kind, dishOf(id))}${kind === "b" ? " with you" : ""}!`, { t: "Mash the button to pull. 8 seconds!", r: "First to win 2 rounds", d: "Your animal runs after your mouse. Don't get hit!", k: "Mash the button to run. First one at the flag wins!", b: "Three steps, and you both have to click at the right time. Don't burn it!", w: `You both fly over your own Discord, through the same ${RINGS} rings. Steer with your mouse. It moves a lot!`, g: `You both play ${HOLES} holes on your own chat: the messages are the walls and your animal is the ball. The fewest hits wins` }[kind]);
        card.buttons(["Yes!", "vc-cat-yes", () => this.answer(true)], ["No", "", () => this.answer(false)]);
        this.invite = { id, kind, from, card, yes: false, timer: window.setTimeout(() => this.answer(false), ANSWER_TIME) };
    }
    private answer(yes: boolean) {
        const i = this.invite;
        if (!i) return;
        clearTimeout(i.timer);
        this.o.send([i.from], `${i.id}${yes ? "y" : "n"}`);
        if (!yes) return this.closeInvite();
        i.yes = true;
        i.card.say("Starting...");
        i.card.buttons();
        i.timer = window.setTimeout(() => { this.closeInvite(); this.note(`${this.o.name(i.from)} isn't there anymore`); }, 10_000);
    }
    private closeInvite() {
        if (!this.invite) return;
        clearTimeout(this.invite.timer);
        this.invite.card.close();
        this.invite = undefined;
    }

    // ---------- messages ----------
    /** from a friend. `to`: who it's for, "me" for yourself */
    receive(from: string, to: string[], seed: string) {
        const m = seed.match(/^([0-9a-z]{6})([ayncfspqv])([0-9a-z]*)$/);
        if (!m || from === "me") return;
        const [, id, what, rest] = m, forMe = to.includes("me"), kind = rest as Kind, g = this.games.get(id);
        if (what === "a") { if (forMe && TITLES[kind]) this.invited(from, id, kind); return; }
        if (what === "y") {
            const a = this.asked;
            if (!forMe || a?.id !== id || !a.friends.has(from)) return;
            this.closeAsk();
            this.o.send([from], `${id}s${a.kind}`);
            return this.begin(id, a.kind, "me", from);
        }
        if (what === "n") {
            const a = this.asked;
            if (!forMe || a?.id !== id || !a.friends.delete(from) || a.friends.size) return;
            this.closeAsk();
            return this.note(`${this.o.name(from)} can't play right now`);
        }
        if (what === "s") {
            if (g || !to[0] || !TITLES[kind]) { if (this.invite?.id === id && !forMe) this.closeInvite(); return; }
            const wanted = this.invite?.id === id && this.invite.from === from && this.invite.yes;
            if (this.invite?.id === id) this.closeInvite();   // (someone else was faster, if it isn't for you)
            if (forMe && !wanted) return this.o.send([from], `${id}q`);
            return this.begin(id, kind, from, to[0]);
        }
        if (what === "q" && this.invite?.id === id && this.invite.from === from) return this.closeInvite();
        if (!g || g.over || (from !== g.a && from !== g.b)) return;
        if (what === "q") return this.finish(g, undefined, `${this.o.name(from)} left`);
        if (what === "p") {
            const pick = rest.match(/^(\d{1,2})([rps])$/), mark = rest.match(/^([123])([012])$/);
            if (mark && g.kind === "b") { g.baked[from][+mark[1]] ??= +mark[2]; this.taste(g); }
            if (pick && g.kind === "r") { g.picks[from][+pick[1]] ??= pick[2] as Throw; this.reveal(g); }
            return;
        }
        if (what === "v" && g.kind === "g") {
            const spot = g.done[from] ? undefined : readGolf(rest);
            if (!spot) return;
            g.balls[from] = { ...spot, at: Date.now() };
            return g.draw?.();
        }
        if (what === "v") {
            const spot = g.kind === "w" && !g.done[from] ? readFlySpot(rest) : undefined;
            if (!spot) return;
            g.where[from] = { ...spot, at: Date.now() };
            return g.draw?.();
        }
        const n = parseInt(rest, 10);
        if (g.kind === "w") {
            if (what !== "f" || !(n > 0)) return;
            g.times[from] = Math.min(n, FLY_LONGEST);
            g.done[from] = true;
            if (g.where[from] && n < FLY_LONGEST) g.where[from].rings = RINGS;
            g.draw?.();
            return this.landed(g);
        }
        if (g.kind === "g") {
            if (what !== "f" || !(n > 0)) return;
            g.times[from] = Math.min(n, GAVE_UP);
            g.done[from] = true;
            g.draw?.();
            return this.putted(g);
        }
        if (g.kind === "r" || g.kind === "b" || !(n >= 0 && n < 10_000)) return;
        if (g.kind === "k") {
            if (what === "f") { g.times[from] = Math.min(n, RACE_LONGEST); g.done[from] = true; g.pulls[from] = RACE_STEPS; }
            else g.pulls[from] = Math.min(RACE_STEPS - 1, Math.max(g.pulls[from], n));
            return this.pulled(g);
        }
        g.pulls[from] = Math.max(g.pulls[from], n);
        if (what === "f") g.done[from] = g.out[from] = true;
        this.pulled(g);
    }

    // ---------- playing ----------
    private begin(id: string, kind: Kind, a: string, b: string) {
        const mine = a === "me" || b === "me", mode = this.o.mode();
        if (!mine && (this.hidden || mode === "mine" || mode === "off")) return;
        const g: Game = { id, kind, a, b, mine, watching: mine, seed: id, dish: kind === "b" ? dishOf(id) : undefined, out: {}, shift: 0, over: false, closed: false, pulls: { [a]: 0, [b]: 0 }, done: {}, picks: { [a]: {}, [b]: {} }, baked: { [a]: {}, [b]: {} }, round: 1, score: { [a]: 0, [b]: 0 }, times: {}, where: {}, balls: {}, timers: new Set() };
        this.games.set(id, g);
        this.later(g, kind === "g" ? 300_000 : 240_000, () => this.end(g));   // whatever happens
        if (mine) return this.start(g);
        if (mode === "watch") return this.watch(g);
        g.card = new Card(this.root, `${this.o.name(a)} and ${this.o.name(b)} are ${kind === "b" ? doing(kind, dishOf(id)).replace("bake", "baking") : `playing ${TITLES[kind]}`}`, "Want to see it?");
        g.card.buttons(["Watch", "vc-cat-yes", () => this.watch(g)], ["No thanks", "", () => this.end(g)]);
        this.later(g, 12_000, () => { if (!g.watching) this.end(g); });
    }

    private later(g: Game, ms: number, then: () => void) {
        const t = window.setTimeout(() => {
            g.timers.delete(t);
            // (whatever goes wrong, no window stays behind)
            try { then(); } catch (e) { this.end(g); throw e; }
        }, ms);
        g.timers.add(t);
        return t;
    }
    private end(g: Game) {
        g.timers.forEach(t => clearTimeout(t));
        const mine = g.mine && !g.over && !g.done.me, flying = g.kind === "w" && mine, golfing = g.kind === "g" && mine;
        g.over = g.closed = true;
        if (flying) this.o.fly?.();
        if (golfing) this.o.golf?.();
        g.card?.close();
        this.games.delete(g.id);
    }

    private watch(g: Game) {
        g.watching = true;
        g.card?.close();
        g.card = new Card(this.root, `${this.o.name(g.a)} ${g.kind === "b" ? "+" : "vs"} ${this.o.name(g.b)}`);
        g.card.buttons(["Stop watching", "", () => this.end(g)]);
        if (g.kind === "t") this.rope(g); else if (g.kind === "r") g.draw = () => g.card?.say(`${g.score[g.a]} : ${g.score[g.b]}`);
        else if (g.kind === "k") g.draw = () => g.card?.say(`${this.o.name(g.a)} ${Math.round(g.pulls[g.a] / RACE_STEPS * 100)}%  ·  ${this.o.name(g.b)} ${Math.round(g.pulls[g.b] / RACE_STEPS * 100)}%`);
        else if (g.kind === "w") { const how = (id: string) => `${this.o.name(id)}: ${g.done[id] ? flown(g.times[id]) : `ring ${Math.min(RINGS, (g.where[id]?.rings ?? 0) + 1)} of ${RINGS}`}`; g.draw = () => g.card?.say(`${how(g.a)}  ·  ${how(g.b)}`); }
        else if (g.kind === "g") { const how = (id: string) => `${this.o.name(id)}: ${g.done[id] ? golfed(g.times[id]) : `hole ${(g.balls[id]?.hole ?? 0) + 1}, ${g.balls[id]?.hits ?? 0} hits`}`; g.draw = () => g.card?.say(`${how(g.a)}  ·  ${how(g.b)}`); }
        else if (g.kind === "b") g.draw = () => g.card?.say(["Cracking eggs...", "Stirring...", "It's in the oven..."][g.round - 1]);
        g.draw?.();
        this.o.show(g);
        if (g.over) this.result(g);
    }

    private rope(g: Game) {
        const mark = g.card!.rope();
        g.draw = () => {
            // you (or whoever asked) are on the left
            const left = g.b === "me" ? g.b : g.a, right = left === g.a ? g.b : g.a;
            mark.style.left = `${50 - Math.max(-46, Math.min(46, (g.pulls[left] - g.pulls[right]) * 3))}%`;
        };
        g.draw();
    }

    private start(g: Game) {
        const them = g.a === "me" ? g.b : g.a, card = g.card = new Card(this.root, `${TITLES[g.kind]}${them ? ` ${g.kind === "b" ? "with" : "vs"} ${this.o.name(them)}` : ""}`.replace(/^./, c => c.toUpperCase()));
        this.o.show(g);
        if (g.kind === "r") return this.pick(g, them);
        if (g.kind === "b") return this.bake(g, them);
        if (g.kind === "d") return this.dodge(g, them);
        if (g.kind === "k") return this.race(g, them);
        if (g.kind === "w") return this.planes(g, them);
        if (g.kind === "g") return this.golf(g, them);
        this.rope(g);
        const [pull] = card.buttons(["3", "vc-cat-yes vc-cat-pull", () => {
            if (pull.disabled) return;
            g.pulls.me++;
            this.pulled(g);
        }]);
        pull.disabled = true;
        card.say("Get ready to mash (click, or the space bar)");
        this.later(g, 1000, () => { pull.textContent = "2"; });
        this.later(g, 2000, () => { pull.textContent = "1"; });
        this.later(g, 3000, () => {
            pull.disabled = false;
            pull.textContent = "PULL!";
            pull.focus();
            const until = Date.now() + PULL_TIME;
            let told = -1;
            const tick = () => {
                if (g.over) return;
                const left = until - Date.now();
                if (left > 0) {
                    card.say(`${Math.ceil(left / 1000)}`);
                    if (told !== g.pulls.me) this.o.send([them], `${g.id}c${told = g.pulls.me}`, `${g.id}c`);
                    return void this.later(g, Math.min(400, left), tick);
                }
                pull.disabled = true;
                pull.textContent = "Done!";
                card.say(`Waiting for ${this.o.name(them)}...`);
                g.done.me = true;
                this.o.send([them], `${g.id}f${Math.min(999, g.pulls.me)}`, `${g.id}c`);
                this.later(g, 12_000, () => { if (!g.over) this.finish(g, undefined, `${this.o.name(them)} left`); });
                this.pulled(g);
            };
            tick();
        });
    }

    private dodge(g: Game, them: string) {
        const card = g.card!, began = Date.now() + 2000;
        let lives = LIVES, safe = 0, told = 0;
        const out = () => {
            if (g.done.me) return;
            g.done.me = g.out.me = true;
            if (them) this.o.send([them], `${g.id}f${g.pulls.me}`, `${g.id}c`);
            this.pulled(g);
        };
        let heard = Date.now(), last = 0;
        g.hit = () => {
            if (g.over || g.done.me || Date.now() < safe) return false;
            safe = Date.now() + 1500;
            if (--lives <= 0) out();
            return true;
        };
        card.buttons(["Give up", "", out]);
        card.say("Move your mouse! Stay off the red lines");
        const tick = () => {
            if (g.over) return;
            const now = Date.now(), theirs = g.pulls[them] ?? 0;
            if (theirs !== last) { last = theirs; heard = now; }
            if (!g.done.me) {
                if (now > began) g.pulls.me = Math.floor((now - began) / 100);
                if (now > began) card.say(`${"❤️".repeat(lives)}${"🖤".repeat(LIVES - lives)}  ·  ${seconds(g.pulls.me)}${them && g.done[them] ? `  ·  ${this.o.name(them)} is out!` : ""}`);
                if (them && now - told > 1000) { told = now; this.o.send([them], `${g.id}c${g.pulls.me}`, `${g.id}c`); }
                // the other one is out and you lasted longer: won. (And nobody plays forever)
                if (them && g.done[them] && g.pulls.me > theirs || g.pulls.me >= LONGEST * 10) out();
            } else {
                card.say(`You're out after ${seconds(g.pulls.me)}! ${this.o.name(them)} is still running...`);
                if (now - heard > 12_000) return this.finish(g, undefined, `${this.o.name(them)} left`);
            }
            if (!g.over) this.later(g, 100, tick);
        };
        tick();
    }

    private race(g: Game, them: string) {
        const card = g.card!;
        const [run] = card.buttons(["3", "vc-cat-yes vc-cat-pull", () => {
            if (run.disabled || g.done.me) return;
            g.pulls.me++;
            if (g.pulls.me >= RACE_STEPS) finish();
        }]);
        run.disabled = true;
        card.say(them ? "Get ready to mash (click, or the space bar)" : "Mash to the flag as fast as you can!");
        let began = 0, told = -1;
        const finish = () => {
            if (g.done.me) return;
            g.done.me = true;
            g.times.me = Math.min(RACE_LONGEST, Math.round((Date.now() - began) / 100));
            g.pulls.me = Math.max(g.pulls.me, g.times.me >= RACE_LONGEST ? g.pulls.me : RACE_STEPS);
            run.disabled = true;
            run.textContent = g.pulls.me >= RACE_STEPS ? "There! 🏁" : "Too slow...";
            if (them) {
                this.o.send([them], `${g.id}f${g.times.me}`, `${g.id}c`);
                card.say(g.done[them] ? "" : `${seconds(g.times.me)}  ·  Waiting for ${this.o.name(them)}...`);
                this.later(g, (RACE_LONGEST + 150) * 100, () => { if (!g.over) this.finish(g, undefined, `${this.o.name(them)} left`); });
            }
            this.pulled(g);
        };
        this.later(g, 1000, () => { run.textContent = "2"; });
        this.later(g, 2000, () => { run.textContent = "1"; });
        this.later(g, 3000, () => {
            run.disabled = false;
            run.textContent = "RUN!";
            run.focus();
            began = Date.now();
            const tick = () => {
                if (g.over || g.done.me) return;
                const t = Math.round((Date.now() - began) / 100);
                if (t >= RACE_LONGEST) return finish();
                card.say(`${seconds(t)}  ·  ${Math.round(g.pulls.me / RACE_STEPS * 100)}%${them ? `  ·  ${this.o.name(them)} ${Math.round(g.pulls[them] / RACE_STEPS * 100)}%` : ""}`);
                if (them && told !== g.pulls.me) this.o.send([them], `${g.id}c${told = g.pulls.me}`, `${g.id}c`);
                this.later(g, 150, tick);
            };
            tick();
        });
    }

    /** the flying itself is in fly.ts */
    private planes(g: Game, them: string) {
        const card = g.card!, began = Date.now();
        let told = 0;
        card.el.style.display = "none";   // (you couldn't click on it, and it'd be in the way)
        const done = (tenths: number) => {
            if (g.over || g.done.me) return;
            g.done.me = true;
            g.times.me = tenths;
            this.o.send([them], `${g.id}f${tenths}`, `${g.id}v`);
            card.el.style.display = "";
            card.buttons(["Leave", "", () => { this.o.send([them], `${g.id}q`); this.end(g); }]);
            const wait = () => {
                if (g.over) return;
                // (someone who left the game open without flying, or whose Discord is gone)
                if (Date.now() - (g.where[them]?.at ?? began) > 20_000) return this.finish(g, undefined, `${this.o.name(them)} left`);
                card.say(`${flown(tenths)}  ·  Waiting for ${this.o.name(them)}, at ring ${Math.min(RINGS, (g.where[them]?.rings ?? 0) + 1)} of ${RINGS}...`);
                this.later(g, 500, wait);
            };
            this.landed(g);
            wait();
        };
        const started = this.o.fly?.({
            course: raceCourse(g.id), side: g.a === "me" ? -1 : 1, name: this.o.name(them), done, other: () => g.where[them],
            tell: spot => {
                if (g.over || Date.now() - told < 350) return;
                told = Date.now();
                this.o.send([them], `${g.id}v${spotSeed(spot)}`, `${g.id}v`);
                // (their Discord is gone)
                if (!g.done[them] && Date.now() - (g.where[them]?.at ?? began) > 15_000) this.finish(g, undefined, `${this.o.name(them)} left`);
            },
        });
        if (!started) done(FLY_LONGEST);
    }
    private landed(g: Game) {
        if (!g.done[g.a] || !g.done[g.b]) return;
        const a = g.times[g.a], b = g.times[g.b], [x, y] = g.b === "me" ? [b, a] : [a, b];
        this.finish(g, a === b ? undefined : a < b ? g.a : g.b, `${flown(x)} : ${flown(y)}`);
    }

    /** the golf itself is in golf.ts */
    private golf(g: Game, them: string) {
        const card = g.card!, began = Date.now(), seen = () => g.balls[them]?.at ?? began;
        card.el.style.display = "none";   // (it'd be in the way)
        const done = (hits: number) => {
            if (g.over || g.done.me) return;
            g.done.me = true;
            g.times.me = hits;
            this.o.send([them], `${g.id}f${hits}`, `${g.id}v`);
            card.el.style.display = "";
            card.buttons(["Leave", "", () => { this.o.send([them], `${g.id}q`); this.end(g); }]);
            const wait = () => {
                if (g.over) return;
                if (Date.now() - seen() > 20_000) return this.finish(g, undefined, `${this.o.name(them)} left`);
                card.say(`${golfed(hits)}  ·  Waiting for ${this.o.name(them)}, at hole ${(g.balls[them]?.hole ?? 0) + 1} of ${HOLES}...`);
                this.later(g, 500, wait);
            };
            this.putted(g);
            wait();
        };
        const started = this.o.golf?.({
            seed: g.id, name: this.o.name(them), look: this.o.look?.(them) ?? "white", done, other: () => g.balls[them],
            tell: spot => {
                if (g.over) return;
                this.o.send([them], `${g.id}v${golfSeed(spot)}`, `${g.id}v`);
                // (their Discord is gone)
                if (!g.done[them] && Date.now() - seen() > 20_000) this.finish(g, undefined, `${this.o.name(them)} left`);
            },
        });
        if (!started) done(GAVE_UP);
    }
    private putted(g: Game) {
        if (!g.done[g.a] || !g.done[g.b]) return;
        const a = g.times[g.a], b = g.times[g.b], [x, y] = g.b === "me" ? [b, a] : [a, b];
        this.finish(g, a === b ? undefined : a < b ? g.a : g.b, `${golfed(x)} : ${golfed(y)}`);
    }

    /** one step: a marker goes over the bar, and you stop it */
    private bake(g: Game, them: string) {
        const { round } = g, step = STEPS[round - 1], card = g.card!, bar = document.createElement("div"), good = document.createElement("u"), best = document.createElement("u"), mark = document.createElement("i");
        const middle = step.once ? GOLDEN : .25 + Math.random() * .5, began = Date.now() + (round === 1 ? 1200 : 700);
        const where = () => { const t = Math.max(0, Date.now() - began) / step.lap; return step.once ? Math.min(1, t) : t % 2 < 1 ? t % 2 : 2 - t % 2; };
        bar.className = `vc-cat-bake${step.once ? " vc-cat-oven" : ""}`;
        for (const [el, wide] of [[good, step.zone], [best, step.zone / 3]] as const) { el.style.left = `${(middle - wide / 2) * 100}%`; el.style.width = `${wide * 100}%`; }
        mark.style.left = "0%";
        bar.append(good, best, mark);
        card.show(bar);
        const { first, second } = BAKERY[g.dish ?? 0], [say, press] = round === 1 ? first : round === 2 ? second : ["", step.button];
        card.say(say + step.say);
        const stop = (late = false) => {
            if (g.over || g.baked.me[round] !== undefined || Date.now() < began) return;
            const at = where(), off = Math.abs(at - middle), how = late || off > step.zone / 2 ? 0 : off <= step.zone / 6 ? 2 : 1;
            mark.style.left = `${at * 100}%`;
            g.baked.me[round] = how;
            button.disabled = true;
            card.say(`${["Oops...", "Nice!", "Perfect!! ✨"][how]}  ·  Waiting for ${this.o.name(them)}...`);
            this.o.send([them], `${g.id}p${round}${how}`);
            this.later(g, BAKE_TIME + 14_000, () => { if (!g.over && g.round === round && !g.marks) this.finish(g, undefined, `${this.o.name(them)} left`); });
            this.taste(g);
        };
        const [button] = card.buttons([press, "vc-cat-yes vc-cat-pull", () => stop()]);
        button.focus();
        const tick = () => {
            if (g.over || g.baked.me[round] !== undefined) return;
            const now = Date.now();
            if (now > began + (step.once ? step.lap : BAKE_TIME)) return stop(true);   // way too late
            mark.style.left = `${where() * 100}%`;
            this.later(g, 30, tick);
        };
        tick();
    }
    /** you both did this step: how did it go, and then the next one */
    private taste(g: Game) {
        const a = g.baked[g.a][g.round], b = g.baked[g.b][g.round];
        if (a === undefined || b === undefined || g.marks || g.over) return;
        g.marks = [a, b];
        if (g.watching) {
            const them = g.a === "me" ? g.b : g.a, missed = [g.a, g.b].filter((_, n) => !g.marks![n]);
            g.card?.show();
            g.card?.buttons(...(g.mine ? [] : [["Stop watching", "", () => this.end(g)] as [string, string, () => void]]));
            g.card?.say(missed.length === 2 ? "Oops, flour everywhere!" : missed.length ? `${missed[0] === "me" ? "You" : this.o.name(missed[0])} missed!` : a + b === 4 ? "Perfect, both of you! ✨" : g.mine ? `Good teamwork with ${this.o.name(them)}!` : "Good teamwork!");
        }
        this.later(g, SHOW_TIME, () => {
            g.marks = undefined;
            if (g.round >= STEPS.length) {
                const all = [g.a, g.b].flatMap(id => [1, 2, 3].map(n => g.baked[id][n])), stars = all.reduce((x, y) => x + y, 0);
                // nobody took it out in time: burnt, no matter how well you stirred
                g.cake = !a && !b || stars < 5 ? 0 : stars < 9 ? 1 : 2;
                return this.finish(g, undefined, `${"⭐".repeat(Math.ceil(stars / 2))}${stars ? "  ·  " : ""}${stars} of 12`);
            }
            g.round++;
            if (g.mine) this.bake(g, g.a === "me" ? g.b : g.a); else if (g.watching) g.draw?.();
            this.taste(g);   // (the other one may be done with this step already)
        });
    }

    private pulled(g: Game) {
        if (g.kind === "k") {
            g.draw?.();
            if (!g.b) {
                if (!g.done.me) return;
                const best = this.o.fastest(), made = g.pulls.me >= RACE_STEPS;
                if (!made) return this.finish(g, undefined, `${Math.round(g.pulls.me / RACE_STEPS * 100)}% of the way in 30 seconds`);
                this.o.fastest(g.times.me);
                return this.finish(g, "me", `${seconds(g.times.me)}${best && g.times.me >= best ? `  ·  Your best: ${seconds(best)}` : "  ·  New record! 🎉"}`);
            }
            if (!g.done[g.a] || !g.done[g.b]) return;
            const a = g.times[g.a], b = g.times[g.b], [x, y] = g.b === "me" ? [b, a] : [a, b];
            return this.finish(g, a === b ? undefined : a < b ? g.a : g.b, `${seconds(x)} : ${seconds(y)}`);
        }
        if (g.kind === "d") {
            const a = g.pulls[g.a], b = g.pulls[g.b], all = g.b ? g.done[g.a] && g.done[g.b] : g.done.me;
            if (!g.mine) g.card?.say(`${seconds(a)} : ${seconds(b)}`);
            if (!all) return;
            if (!g.b) {
                const best = this.o.best();
                return this.finish(g, undefined, `${seconds(a)}${this.o.best(a) > best ? "  ·  New record! 🎉" : `  ·  Your best: ${seconds(best)}`}`);
            }
            if (g.mine) this.o.best(g.pulls.me);
            return this.finish(g, a === b ? undefined : a > b ? g.a : g.b, g.b === "me" ? `${seconds(b)} : ${seconds(a)}` : `${seconds(a)} : ${seconds(b)}`);
        }
        const a = g.pulls[g.a], b = g.pulls[g.b];
        g.shift = Math.max(-1, Math.min(1, (b - a) / 14));   // towards b
        g.draw?.();
        if (g.done[g.a] && g.done[g.b]) this.finish(g, a === b ? undefined : a > b ? g.a : g.b, g.b === "me" ? `${b} : ${a}` : `${a} : ${b}`);
    }

    private pick(g: Game, them: string) {
        const { round } = g, card = g.card!, score = () => `${g.score.me} : ${g.score[them]}`;
        let hands: HTMLButtonElement[] = [];
        const choose = (t: Throw) => {
            if (g.picks.me[round]) return;
            g.picks.me[round] = t;
            hands.forEach(h => { h.disabled = true; if (h.textContent === HANDS[t]) h.classList.add("vc-cat-picked"); });
            card.say(`${score()}  ·  Waiting for ${this.o.name(them)}...`);
            this.o.send([them], `${g.id}p${round}${t}`);
            this.later(g, PICK_TIME + 12_000, () => { if (!g.over && g.round === round) this.finish(g, undefined, `${this.o.name(them)} left`); });
            this.reveal(g);
        };
        hands = card.buttons(...(["r", "p", "s"] as Throw[]).map(t => [HANDS[t], "vc-cat-hand", () => choose(t), { r: "Rock", p: "Paper", s: "Scissors" }[t]] as [string, string, () => void, string]));
        const until = Date.now() + PICK_TIME;
        const tick = () => {
            if (g.over || g.round !== round || g.picks.me[round]) return;
            const left = Math.ceil((until - Date.now()) / 1000);
            if (left <= 0) return choose((["r", "p", "s"] as Throw[])[Math.floor(Math.random() * 3)]);   // too slow
            card.say(`${score()}  ·  Pick one! ${left}`);
            this.later(g, 500, tick);
        };
        tick();
    }

    /** both picked: show it, then the next round */
    private reveal(g: Game) {
        const a = g.picks[g.a][g.round], b = g.picks[g.b][g.round];
        if (!a || !b || g.throws) return;
        g.throws = [a, b];
        const winner = a === b ? undefined : BEATS[a] === b ? g.a : g.b;
        if (winner) g.score[winner]++;
        if (g.watching) {
            const flip = g.b === "me", hands = flip ? `${HANDS[b]} vs ${HANDS[a]}` : `${HANDS[a]} vs ${HANDS[b]}`;
            g.card?.say(`${hands}  ·  ${!winner ? "Same!" : winner === "me" ? "You win this one!" : `${this.o.name(winner)} wins this one`}`);
        }
        this.later(g, SHOW_TIME, () => {
            g.throws = undefined;
            g.round++;
            const [x, y] = g.b === "me" ? [g.b, g.a] : [g.a, g.b];
            if (winner && g.score[winner] >= TO_WIN) return this.finish(g, winner, `${g.score[x]} : ${g.score[y]}`);
            if (g.mine) this.pick(g, g.a === "me" ? g.b : g.a); else if (g.watching) g.draw?.();
            this.reveal(g);   // (watching: the next picks may be here already)
        });
    }

    private finish(g: Game, winner: string | undefined, text: string) {
        if (g.over) return;
        g.over = true;
        g.throws = undefined;
        g.winner = winner;
        if (g.kind === "w" && g.mine && !g.done.me) this.o.fly?.();   // they left: you can stop
        if (g.kind === "g" && g.mine && !g.done.me) this.o.golf?.();
        if (g.card) g.card.el.style.display = "";
        const coins = this.o.earn ? this.prize(g, text) : 0;
        try { if (coins) this.o.earn!(coins); } catch (e) { console.error("[MultiplayerOneko] couldn't save your coins", e); }
        g.text = coins ? `${text}  ·  +${coins} coin${coins === 1 ? "" : "s"}` : text;
        if (g.kind === "b" && g.mine && g.cake && !/ left$/.test(text)) {
            try { g.kept = !!this.o.keep?.(g.dish ?? 0, g.cake); } catch (e) { console.error("[MultiplayerOneko] couldn't save what you baked", e); }
            g.text += g.kept ? "  ·  It's in your fridge!" : "  ·  Your fridge is full";
        }
        if (g.watching) this.result(g); else this.end(g);
    }
    /** how many coins you get for it */
    private prize(g: Game, text: string) {
        if (!g.mine || / left$/.test(text)) return 0;
        if (g.kind === "b") return [2, 10, 20][g.cake ?? 0];
        if (g.kind === "w" && g.times.me >= FLY_LONGEST) return 0;   // (you have to get there)
        if (g.kind === "g" && g.times.me >= GAVE_UP) return 0;
        if (!g.b) return g.kind === "k" ? g.winner ? 3 : 1 : Math.min(15, Math.floor(g.pulls.me / 40));   // (one for every 4 seconds)
        return g.winner === "me" ? 15 : g.winner ? 5 : 8;
    }
    private result(g: Game) {
        const card = g.card!, them = g.a === "me" ? g.b : g.a, text = g.text ?? "", left = / left$/.test(text), dish = BAKERY[g.dish ?? 0];
        card.show();
        card.head(left ? text : g.kind === "b" ? ["It's burnt! 🔥 And there's flour everywhere", `You baked ${dish.a}! ${dish.emoji}`, `The most beautiful ${dish.a.replace(/^a /, "")} ever! ${dish.emoji}`][g.cake ?? 0].replace("You", g.mine ? "You" : "They") : !g.b && g.kind === "k" ? g.winner ? "Made it! 🏁" : "Out of breath! 😮‍💨" : !g.b ? "You got zapped! ⚡" : !g.winner ? "It's a draw!" : g.winner === "me" ? "You win! 🎉" : `${this.o.name(g.winner)} wins!`);
        card.say(left ? "" : text);
        const close = () => this.end(g);
        if (g.mine && !left) card.buttons(["Again!", "vc-cat-yes", () => { close(); if (this.busy) return; if (them) this.ask(g.kind, [them], g.dish); else this.solo(g.kind); }], ...g.kept ? [["Eat it", "", () => { close(); this.o.eat?.(g.dish ?? 0, g.cake!); }] as [string, string, () => void]] : [], ["Close", "", close]);
        else card.buttons(["Close", "", close]);
        this.later(g, 10_000, close);
    }
}
