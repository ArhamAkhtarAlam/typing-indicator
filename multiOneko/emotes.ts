/*
 * The emote window: buttons for everything your animal can do. !emotes, or Ctrl-click (Cmd-click) your own animal.
 * Every button does exactly what typing the command does.
 */

import { lunarTime } from "./newyear";
import { pixelate, PIXEL_CSS } from "./pixel";

/** needs: how many friends you have to pick. 0 = also works alone, -1 = only alone */
type Item = [label: string, command: string, needs: number];
const solo = (list: string): Item[] => list.split(" ").map(name => [name, name, 0]);
const duo = (list: string): Item[] => list.split(" ").map(name => [name, name, 1]);

export const TABS: [name: string, hint: string, items: Item[]][] = [
    ["Emotes", "Alone, or pick friends to do it together", solo("dance spin jump love laugh cry angry confused shock sparkle nap think idea purr scratch bonk zoomies").concat([["stop", "stop", -1]])],
    ["Friends", "Pick a friend first. The last two need two friends", [
        ...duo("hug kiss highfive boop pat cuddle nuzzle scarf waltz leapfrog picnic flower letter senpai chase snowball pillow fight beam stack mech potato"),
        ["rain", "rain", 0], ["pay 10", "pay 10", 1], ["draw on face", "draw", 1], ["wash face", "wash", -1], ["pyramid", "pyramid", 2], ["conga", "conga", 2]]],
    ["Play", "Some work alone, some need a friend", [
        ["throw yarn", "throw", -1], ["snack", "feed", 0], ["steal hat", "steal", 1], ["laser", "laser", -1], ["butterfly", "butterfly", -1], ["dizzy", "dizzy", -1], ["trip", "trip", 0],
        ["power up", "powerup", -1], ["clones", "clones", -1], ["20 clones", "clones 20", -1], ["shrink", "shrink", 0], ["grow", "grow", 0], ["outfit", "outfit", 0], ["photo", "photo", 0], ["album", "album", -1], ["fly a plane", "plane", -1],
        ["stargaze", "stargaze", -1], ["shop", "shop", -1], ["flower off", "flower off", -1], ["versions", "versions", -1], ["update", "update", -1], ["what's new", "news", -1], ["tutorial", "tutorial", -1]]],
    ["Games", "Your friend has to click Yes first", [
        ["fishing", "fish", -1], ["idle fishing", "fish idle", -1], ["join fishing", "fish", 1], ["aquarium", "tank", -1], ["claw machine", "claw", -1], ["tug of war", "tug", 1], ["rock paper", "rps", 1], ["dodge", "dodge", 0], ["sprint", "sprint", 0], ["plane race", "plane", 1], ["mini golf", "golf", 0], ["you seek", "seek", 1], ["you hide", "hide", 1], ["seek alone", "seek", -1]]],
    ["Bake", "Your friend has to click Yes first. Then you make it together", [
        ["fridge", "fridge", -1], ["surprise", "bake", 1], ["cake", "bake cake", 1], ["cookies", "bake cookies", 1], ["pizza", "bake pizza", 1], ["bread", "bake bread", 1], ["cupcakes", "bake cupcakes", 1], ["gingerbread", "bake gingerbread", 1]]],
    ["Cozy", "Boxes and blanket forts", [
        ["box", "box", -1], ["blanket fort", "fort", -1], ["climb in", "box", 1], ["nap inside", "box sleep", -1], ["knock", "knock", 1], ["get out", "box off", -1]]],
    ["Xmas", "One tree for you and your friends. When it's full, someone is going to climb it", [
        ["tree", "tree", -1], ["hang", "hang", -1], ["decorate", "decorate", -1], ["climb it", "climb", -1], ["help clean", "clean", -1], ["leave mess", "leave", -1], ["tree away", "tree off", -1], ["presents", "presents", -1], ["wrap a present", "wrap", 0]]],
    ["New Year", "Happy New Year! At midnight on New Year's Eve the countdown starts by itself", [
        ["countdown", "countdown", -1], ["fireworks", "fireworks", -1]]],
    ["Lunar", "Happy Lunar New Year! The envelope has 8 lucky coins in it", [
        ["red envelope", "envelope", 1], ["dragon dance", "dragon", 1], ["lanterns", "lanterns", -1]]],
];

/** (it has to stay the last one: it isn't there until New Year's is over) */
const tabs = () => lunarTime() ? TABS : TABS.filter(([name]) => name !== "Lunar");

interface Options {
    friends(): { id: string; name: string; }[];   // the ones whose animals are here
    run(command: string): string | undefined;     // what it has to say about it, if anything
    dressUp(): void;
    shop(): void;
    feedback(): void;
}

export class EmotePicker {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private tab = 0;
    private picked = new Set<string>();
    private at?: { x: number; y: number; };
    private timer = 0;
    private shown = "";

    constructor(private o: Options) { this.style.textContent = PIXEL_CSS + CSS; }

    get open() { return !!this.root; }

    /** in the corner, or where you dragged it. Again closes it */
    toggle() {
        if (this.root) return this.close();
        document.head.append(this.style);
        const el = this.root = document.createElement("div");
        el.className = "vc-px vc-emo";
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", "Emotes");
        el.innerHTML = `<div class="vc-px-window"><div class="vc-px-head"><b>Emotes</b><button type="button" data-do="shop">Shop</button><button type="button" data-do="dress">Dress up</button><button type="button" data-do="feedback">Feedback</button><button type="button" data-do="close" aria-label="Close">✕</button></div>
            <div class="vc-emo-tabs" role="tablist"></div><div class="vc-emo-friends" role="group" aria-label="With who"></div>
            <div class="vc-emo-grid" role="tabpanel"></div><p class="vc-emo-note" role="status" aria-live="polite"></p></div>`;
        // keys are for this window, not for the chat behind it
        el.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") this.close(); });
        el.querySelector<HTMLElement>("[data-do=close]")!.onclick = () => this.close();
        el.querySelector<HTMLElement>("[data-do=dress]")!.onclick = () => { this.close(); this.o.dressUp(); };
        el.querySelector<HTMLElement>("[data-do=shop]")!.onclick = () => { this.close(); this.o.shop(); };
        el.querySelector<HTMLElement>("[data-do=feedback]")!.onclick = () => { this.close(); this.o.feedback(); };
        this.drag(el.querySelector(".vc-px-head")!);
        document.body.append(el);
        this.draw();
        pixelate(el);
        const w = el.offsetWidth, h = el.offsetHeight;
        this.place(this.at?.x ?? innerWidth - w - 28, this.at?.y ?? innerHeight - h - 110);
        // friends come and go
        this.timer = window.setInterval(() => { if (this.who() !== this.shown) this.draw(); }, 1000);
        el.querySelector<HTMLElement>(".vc-emo-tabs [aria-selected=true]")?.focus();
    }

    close() {
        clearInterval(this.timer);
        this.root?.remove();
        this.root = undefined;
        this.style.remove();
    }

    /** your mouse is on the window: where your animal should wait, so nothing covers it. On the side with the most room */
    aside(x: number, y: number) {
        const r = this.root?.getBoundingClientRect();
        if (!r || x < r.left || x > r.right || y < r.top || y > r.bottom) return undefined;
        const left = r.left, right = innerWidth - r.right, side = Math.max(left, right);
        if (side < 90) return { x: r.left + r.width / 2, y: r.top > innerHeight - r.bottom ? r.top / 2 : (r.bottom + innerHeight) / 2 };   // (a tiny window)
        const away = Math.min(130, side / 2);
        return { x: left >= right ? left - away : r.right + away, y: r.top + r.height * .6 };
    }

    private who() { return this.o.friends().map(f => f.id + f.name).join(); }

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

    private say(text: string) { this.root!.querySelector(".vc-emo-note")!.textContent = text.replace(/\s*[\p{Extended_Pictographic}\uFE0F\u200D]+/gu, ""); }

    private draw() {
        const root = this.root!, friends = this.o.friends(), [, hint, items] = tabs()[this.tab];
        this.shown = this.who();
        for (const id of this.picked) if (!friends.some(f => f.id === id)) this.picked.delete(id);
        const button = (label: string, click: () => void) => {
            const b = document.createElement("button");
            b.type = "button"; b.textContent = label; b.onclick = click;
            return b;
        };
        // (drawing again makes new buttons, so the one you were on gets the focus back)
        const again = (row: string, n: number) => { this.draw(); root.querySelectorAll<HTMLElement>(`${row} button`)[n]?.focus(); };
        root.querySelector(".vc-emo-tabs")!.replaceChildren(...tabs().map(([name], n) => {
            const b = button(name, () => { this.tab = n; again(".vc-emo-tabs", n); });
            b.setAttribute("role", "tab");
            b.setAttribute("aria-selected", `${n === this.tab}`);
            return b;
        }));
        const row = root.querySelector(".vc-emo-friends")!;
        row.replaceChildren(friends.length ? "With: " : "None of your friends' animals are here right now", ...friends.map((f, n) => {
            const b = button(f.name, () => { if (!this.picked.delete(f.id)) this.picked.add(f.id); again(".vc-emo-friends", n); });
            b.setAttribute("aria-pressed", `${this.picked.has(f.id)}`);
            return b;
        }));
        root.querySelector(".vc-emo-grid")!.replaceChildren(...items.map(([label, command, needs]) => {
            const b = button(label, () => {
                const said = this.o.run(`!emote ${command}${needs < 0 ? "" : [...this.picked].map(id => ` <@${id}>`).join("")}`);
                if (this.root) this.say(said ?? "");
            });
            b.disabled = needs > this.picked.size;
            if (b.disabled) b.title = needs > 1 ? "Pick two friends first" : "Pick a friend first";
            return b;
        }));
        this.say(hint);
    }
}

const CSS = `
.vc-emo { position: fixed; z-index: 10000; width: 456px; max-width: calc(100vw - 24px); }
.vc-emo .vc-px-head { display: flex; align-items: center; gap: 8px; padding: 6px 10px; cursor: grab; user-select: none; touch-action: none; }
.vc-emo .vc-px-head b { flex: 1; }
.vc-emo button { cursor: pointer; padding: 5px 9px; }
.vc-emo button:hover:not(:disabled) { filter: brightness(1.2); }
.vc-emo button:disabled { opacity: .4; cursor: default; }
.vc-emo-tabs, .vc-emo-friends { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 10px 10px 0; }
.vc-emo-friends { max-height: 74px; overflow-y: auto; color: #cbbce6; }
.vc-emo-friends button { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vc-emo-grid { display: grid; grid-template-columns: repeat(4, 1fr); align-content: start; gap: 6px; padding: 10px; height: min(284px, 45vh); overflow-y: auto; }
.vc-emo-grid button { min-height: 40px; padding: 5px 2px; }
.vc-emo-note { margin: 0; padding: 4px 12px 12px; min-height: 44px; color: #ffe08a; overflow-wrap: anywhere; }
`;
