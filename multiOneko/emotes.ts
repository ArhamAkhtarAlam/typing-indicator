/*
 * The emote window: buttons for everything your animal can do. !emotes, or Ctrl-click (Cmd-click) your own animal.
 * Every button does exactly what typing the command does.
 */

import { pixelate, PIXEL_CSS } from "./pixel";

/** needs: how many friends you have to pick. 0 = also works alone, -1 = only alone */
type Item = [label: string, emoji: string, command: string, needs: number];
const solo = (list: string): Item[] => list.split(" ").map(x => { const [name, emoji] = x.split(":"); return [name, emoji, name, 0]; });
const duo = (list: string): Item[] => list.split(" ").map(x => { const [name, emoji] = x.split(":"); return [name, emoji, name, 1]; });

export const TABS: [name: string, hint: string, items: Item[]][] = [
    ["Emotes", "Alone, or pick friends to do it together", solo("dance:💃 spin:🌀 jump:⬆️ love:💕 laugh:😂 cry:😭 angry:😠 confused:❓ shock:😱 sparkle:✨ nap:💤 think:🤔 idea:💡 purr:😽 scratch:🐾 bonk:🔨 zoomies:💨").concat([["stop", "🛑", "stop", -1]])],
    ["Friends", "Pick a friend first. The last two need two friends", [
        ...duo("hug:🤗 kiss:😘 highfive:✋ boop:👉 pat:👋 cuddle:🥰 nuzzle:😊 scarf:🧣 waltz:🎶 leapfrog:🐸 picnic:🧺 flower:🌸 letter:✉️ senpai:👀 chase:🐕 snowball:⛄ pillow:☁️ fight:💥 beam:⚡ stack:🥞 potato:🥔"),
        ["rain", "☔", "rain", 0], ["pyramid", "🔺", "pyramid", 2], ["conga", "🎉", "conga", 2]]],
    ["Play", "Some work alone, some need a friend", [
        ["throw yarn", "🧶", "throw", -1], ["snack", "🍪", "feed", 0], ["steal hat", "🎩", "steal", 1], ["laser", "🔴", "laser", -1], ["butterfly", "🦋", "butterfly", -1], ["dizzy", "😵", "dizzy", -1],
        ["power up", "🔥", "powerup", -1], ["clones", "👥", "clones", -1], ["shrink", "🐜", "shrink", 0], ["grow", "🐘", "grow", 0], ["outfit", "👗", "outfit", 0], ["photo", "📸", "photo", 0],
        ["stargaze", "🌠", "stargaze", -1], ["flower off", "🥀", "flower off", -1]]],
    ["Games", "Your friend has to click Yes first", [
        ["fishing", "🎣", "fish", -1], ["idle fishing", "🐟", "fish idle", -1], ["join fishing", "🪝", "fish", 1], ["aquarium", "🐠", "tank", -1], ["tug of war", "💪", "tug", 1], ["rock paper", "✊", "rps", 1], ["dodge", "🚨", "dodge", 0], ["sprint", "🏁", "sprint", 0], ["hide & seek", "🙈", "seek", 0]]],
    ["Cozy", "Boxes and blanket forts", [
        ["box", "📦", "box", -1], ["blanket fort", "⛺", "fort", -1], ["climb in", "🐾", "box", 1], ["nap inside", "💤", "box sleep", -1], ["knock", "✊", "knock", 1], ["get out", "🚪", "box off", -1]]],
];

interface Options {
    friends(): { id: string; name: string; }[];   // the ones whose animals are here
    run(command: string): string | undefined;     // what it has to say about it, if anything
    dressUp(): void;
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

    /** x, y: where you clicked. Again closes it */
    toggle(x?: number, y?: number) {
        if (this.root) return this.close();
        document.head.append(this.style);
        const el = this.root = document.createElement("div");
        el.className = "vc-px vc-emo";
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", "Emotes");
        el.innerHTML = `<div class="vc-px-window"><div class="vc-px-head"><b>✨ Emotes</b><button type="button" data-do="dress">👗 Dress up</button><button type="button" data-do="close" aria-label="Close">✕</button></div>
            <div class="vc-emo-tabs" role="tablist"></div><div class="vc-emo-friends" role="group" aria-label="With who"></div>
            <div class="vc-emo-grid" role="tabpanel"></div><p class="vc-emo-note" role="status" aria-live="polite"></p></div>`;
        // keys are for this window, not for the chat behind it
        el.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") this.close(); });
        el.querySelector<HTMLElement>("[data-do=close]")!.onclick = () => this.close();
        el.querySelector<HTMLElement>("[data-do=dress]")!.onclick = () => { this.close(); this.o.dressUp(); };
        this.drag(el.querySelector(".vc-px-head")!);
        document.body.append(el);
        this.draw();
        pixelate(el);
        const w = el.offsetWidth, h = el.offsetHeight;
        this.place(x === undefined ? this.at?.x ?? innerWidth - w - 28 : x + 30, y === undefined ? this.at?.y ?? innerHeight - h - 110 : y - h / 2);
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

    private say(text: string) { this.root!.querySelector(".vc-emo-note")!.textContent = text; }

    private draw() {
        const root = this.root!, friends = this.o.friends(), [, hint, items] = TABS[this.tab];
        this.shown = this.who();
        for (const id of this.picked) if (!friends.some(f => f.id === id)) this.picked.delete(id);
        const button = (label: string, click: () => void) => {
            const b = document.createElement("button");
            b.type = "button"; b.textContent = label; b.onclick = click;
            return b;
        };
        // (drawing again makes new buttons, so the one you were on gets the focus back)
        const again = (row: string, n: number) => { this.draw(); root.querySelectorAll<HTMLElement>(`${row} button`)[n]?.focus(); };
        root.querySelector(".vc-emo-tabs")!.replaceChildren(...TABS.map(([name], n) => {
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
        root.querySelector(".vc-emo-grid")!.replaceChildren(...items.map(([label, emoji, command, needs]) => {
            const b = button("", () => {
                const said = this.o.run(`!emote ${command}${needs < 0 ? "" : [...this.picked].map(id => ` <@${id}>`).join("")}`);
                if (this.root) this.say(said ?? "");
            }), icon = document.createElement("i"), name = document.createElement("span");
            icon.textContent = emoji; icon.setAttribute("aria-hidden", "true");
            name.textContent = label;
            b.append(icon, name);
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
.vc-emo-grid { display: grid; grid-template-columns: repeat(4, 1fr); align-content: start; gap: 6px; padding: 10px; height: min(296px, 45vh); overflow-y: auto; }
.vc-emo-grid button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-height: 66px; padding: 5px 2px; }
.vc-emo-grid i { font-size: 27px; line-height: 1; }
.vc-emo-note { margin: 0; padding: 4px 12px 12px; min-height: 44px; color: #ffe08a; overflow-wrap: anywhere; }
`;
