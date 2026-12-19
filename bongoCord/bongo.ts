/*
 * BongoCord, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// The bongo cats on the chat box. Nothing from Discord in here, so it can be tried on any page.

export interface Friend { id: string; name: string; bonks: number; taps?: number | null; }

const CSS = `
#vc-bongo { position: fixed; z-index: 90; display: flex; flex-direction: row-reverse; gap: 6px; pointer-events: none; transform: translateY(-100%); justify-content: flex-start; }
.vc-bongo { position: relative; width: 64px; height: 38px; flex: none; animation: vc-bongo-in .3s ease-out; }
.vc-bongo svg { display: block; width: 64px; height: 38px; overflow: visible; }
.vc-bongo-head { transition: transform .07s; }
.vc-bongo.l .vc-bongo-head, .vc-bongo.r .vc-bongo-head { transform: translateY(1px); }
.vc-bongo-paw { transition: transform .05s; transform: translateY(-5px); }
.vc-bongo.l .vc-bongo-l, .vc-bongo.r .vc-bongo-r { transform: none; }
.vc-bongo-tag { position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); max-width: 68px; box-sizing: border-box; padding: 1px 5px; border-radius: 8px; overflow: hidden; text-align: center;
    background: #000a; color: #fff; font: 500 10px/1.35 var(--font-primary, sans-serif); white-space: pre; text-overflow: ellipsis; }
.vc-bongo-tag:empty { display: none; }
.vc-bongo-float { position: absolute; left: 26px; top: 0; font-size: 13px; animation: vc-bongo-float 1.2s ease-out forwards; }
@keyframes vc-bongo-float { from { opacity: 1; transform: scale(.6); } to { opacity: 0; transform: translate(var(--dx), -38px) scale(1.15); } }
@keyframes vc-bongo-in { from { transform: translateY(30px); opacity: 0; } }
`;

const paw = (side: "l" | "r", x: number) =>
    `<g class="vc-bongo-paw vc-bongo-${side}"><rect x="${x}" y="27" width="10" height="12" rx="5" fill="#fff" stroke="#111" stroke-width="2"/></g>`;
const CAT = `<svg viewBox="0 0 64 38"><g class="vc-bongo-head">
<path d="M4 39 C4 22 9 15 14 12 L15 3 L24 8 Q32 6 40 8 L49 3 L50 12 C55 15 60 22 60 39 Z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/>
<circle cx="25" cy="16" r="1.9" fill="#111"/><circle cx="39" cy="16" r="1.9" fill="#111"/>
<path d="M28 19 q2 3 4 0 q2 3 4 0" fill="none" stroke="#111" stroke-width="1.6" stroke-linecap="round"/>
<ellipse cx="21" cy="20" rx="2.6" ry="1.5" fill="#ffb3c1"/><ellipse cx="43" cy="20" rx="2.6" ry="1.5" fill="#ffb3c1"/></g>
${paw("l", 8)}${paw("r", 46)}</svg>`;

const MAX_CATS = 6, MAX_QUEUE = 8, DOWN = 70;

export const short = (n: number) => n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : n.toLocaleString("en-US");

class Cat {
    readonly el = document.createElement("div");
    private tag = document.createElement("div");
    private left = false;
    private timers = new Set<number>();
    seen?: number;   // bonks we already showed

    constructor() {
        this.el.className = "vc-bongo";
        this.el.innerHTML = CAT;   // (always the same drawing, nothing from anyone goes in here)
        this.tag.className = "vc-bongo-tag";
        this.el.append(this.tag);
    }

    label(name: string, taps?: number | null) {
        const text = [name, taps == null ? "" : short(taps)].filter(Boolean).join("\n");
        if (this.tag.textContent !== text) this.tag.textContent = text;
    }

    private later(f: () => void, ms: number) {
        const t = window.setTimeout(() => { this.timers.delete(t); f(); }, ms);
        this.timers.add(t);
    }

    bonk() {
        const side = (this.left = !this.left) ? "l" : "r";
        this.el.classList.add(side);
        this.later(() => this.el.classList.remove(side), DOWN);
    }

    // n bonks, spread out over `over` ms
    bonks(n: number, over: number) {
        n = Math.min(n, MAX_QUEUE);
        for (let i = 0; i < n; i++) this.later(() => this.bonk(), i * over / n);
    }

    float(emojis: string[]) {
        for (let i = 0; i < 5; i++) this.later(() => {
            const el = document.createElement("div");
            el.className = "vc-bongo-float";
            el.textContent = emojis[i % emojis.length];
            el.style.setProperty("--dx", `${Math.random() * 36 - 18}px`);
            el.addEventListener("animationend", () => el.remove());
            this.el.append(el);
        }, i * 150);
    }

    remove() {
        this.timers.forEach(clearTimeout);
        this.el.remove();
    }
}

export class Bongos {
    private box = document.createElement("div");
    private style = document.createElement("style");
    private cats = new Map<string, Cat>();
    private timer?: number;

    /** @param chatBox finds the chat box the cats sit on (undefined: hide them) */
    constructor(private chatBox: () => Element | undefined | null) {
        this.box.id = "vc-bongo";
        this.style.textContent = CSS;
    }

    start() {
        document.head.append(this.style);
        document.body.append(this.box);
        this.timer = window.setInterval(this.place, 200);
        window.addEventListener("resize", this.place);
        this.place();
    }

    stop() {
        clearInterval(this.timer);
        window.removeEventListener("resize", this.place);
        this.cats.forEach(c => c.remove());
        this.cats.clear();
        this.box.remove();
        this.style.remove();
    }

    private place = () => {
        const r = this.chatBox()?.getBoundingClientRect();
        // something on top of the chat box (settings, a popup)? Then the cats aren't there either
        const top = r && r.width > 120 && document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 20));
        const show = !!top && !!this.chatBox()?.contains(top);
        this.box.style.display = show ? "" : "none";
        if (!show || !r) return;
        this.box.style.top = `${r.top + 2}px`;
        this.box.style.right = `${document.documentElement.clientWidth - r.right + 14}px`;
        // as many as fit
        this.box.style.maxWidth = `${r.width - 28}px`;
    };

    private cat(id: string) {
        let cat = this.cats.get(id);
        if (!cat) {
            this.cats.set(id, cat = new Cat());
            this.box.append(cat.el);
        }
        return cat;
    }

    private drop(id: string) {
        this.cats.get(id)?.remove();
        this.cats.delete(id);
    }

    setMine(show: boolean, taps?: number | null) {
        if (!show) return this.drop("me");
        const cat = this.cat("me");
        if (this.box.firstChild !== cat.el) this.box.prepend(cat.el);
        cat.label("", taps);
    }

    bonkMine(n = 1, over = 0) {
        const cat = this.cats.get("me");
        if (n === 1) cat?.bonk(); else cat?.bonks(n, over);
    }

    setFriends(friends: Friend[], every: number) {
        friends = friends.slice(0, MAX_CATS);
        const here = new Set(friends.map(f => f.id));
        for (const id of [...this.cats.keys()]) if (id !== "me" && !here.has(id)) this.drop(id);
        for (const f of friends) {
            const cat = this.cat(f.id);
            cat.label(f.name, f.taps);
            if (cat.seen !== undefined && f.bonks > cat.seen) cat.bonks(f.bonks - cat.seen, every);
            cat.seen = f.bonks;
        }
    }

    float(id: string, emojis: string[]) { this.cats.get(id)?.float(emojis); }
}
