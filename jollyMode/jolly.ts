/*
 * JollyMode's countdown bubble and confetti. No Discord or Vencord code in here, so it also runs on a plain page
 * for testing. Pairs with extras/jolly.css: if its snowman is there, he does the talking, hopping and throwing.
 * Everything has pointer-events: none, so you can always click through it.
 */

export interface Options { countdown: "start" | "always" | "off"; }

const CSS = `
#vc-jolly { position: fixed; inset: 0; z-index: 10000; overflow: hidden; pointer-events: none; }
#vc-jolly canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
#vc-jolly div { position: absolute; padding: 6px 10px; border-radius: 12px; background: #fff; color: #23303f; box-shadow: 0 2px 8px #0005;
    font: 600 12px/1.3 var(--font-primary, sans-serif); white-space: nowrap; opacity: 0; transform: translateY(4px) scale(.92); transition: opacity .25s, transform .25s; }
#vc-jolly div.show { opacity: 1; transform: none; }
html.vc-jolly-hop #app-mount::after { animation: vc-jolly-hop .55s ease-out 3; }
@keyframes vc-jolly-hop { 0%, 100% { transform: none; } 15% { transform: scale(1.08, .9); } 50% { transform: translateY(-20px) scale(.96, 1.05); } }
@media (prefers-reduced-motion: reduce) { html.vc-jolly-hop #app-mount::after { animation: none; } }
`;

const CONFETTI = ["🎄", "🎁", "⛄", "🍪", "❄️", "🔔", "⭐", "🦌", "🍬", "❤️"];
const SAYINGS = ["so jolly!! :D", "ho ho ho! 🎅", "yay!! ❄️", "jolly detected :3", "you're on the nice list!", "have a cookie 🍪"];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function countdownText(now = new Date()) {
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    let left = Math.round((Date.UTC(now.getFullYear(), 11, 25) - today) / 86400_000);
    if (left < 0) left = Math.round((Date.UTC(now.getFullYear() + 1, 11, 25) - today) / 86400_000);
    return left === 0 ? "MERRY CHRISTMAS!! 🎄🎁" : `${left} sleep${left === 1 ? "" : "s"} til Christmas! 🎄`;
}

interface Piece { text: string; x: number; y: number; vx: number; vy: number; size: number; rot: number; spin: number; life: number; }

export class Jolly {
    private root?: HTMLDivElement;
    private style?: HTMLStyleElement;
    private canvas?: HTMLCanvasElement;
    private bubble?: HTMLDivElement;
    private pieces: Piece[] = [];
    private raf = 0;
    private last = 0;
    private lastParty = 0;
    private hush?: number;
    private hop?: number;
    private tick?: number;

    constructor(private opts: Options) { }

    start() {
        this.style = document.createElement("style");
        this.style.textContent = CSS;
        document.head.append(this.style);
        this.root = document.createElement("div");
        this.root.id = "vc-jolly";
        this.root.setAttribute("aria-hidden", "true");
        this.canvas = document.createElement("canvas");
        this.bubble = document.createElement("div");
        this.root.append(this.canvas, this.bubble);
        document.body.append(this.root);
        // keeps the "always" countdown right after midnight, and the bubble on the snowman if the CSS changes
        this.tick = window.setInterval(() => { if (this.opts.countdown === "always" && !this.hush) this.rest(); }, 30_000);
        // give Discord and the CSS a moment to load first
        this.hush = window.setTimeout(() => this.update(this.opts), 4000);
    }

    stop() {
        cancelAnimationFrame(this.raf);
        clearTimeout(this.hush); clearTimeout(this.hop); clearInterval(this.tick);
        this.raf = 0;
        this.hush = this.hop = this.tick = undefined;
        this.root?.remove();
        this.style?.remove();
        this.root = this.style = this.canvas = this.bubble = undefined;
        this.pieces = [];
        document.documentElement.classList.remove("vc-jolly-hop");
    }

    update(opts: Options) {
        this.opts = opts;
        if (!this.root) return;
        if (opts.countdown === "start") this.say(countdownText(), 8000);
        else { clearTimeout(this.hush); this.rest(); }
    }

    // the snowman from jolly.css, or undefined if it isn't there
    private snowman() {
        const mount = document.getElementById("app-mount");
        const s = mount && getComputedStyle(mount, "::after");
        if (!s || s.content === "none" || s.position !== "fixed" || !s.backgroundImage.includes("data:image/svg")) return;
        const width = parseFloat(s.width) || 68, height = parseFloat(s.height) || 82;
        const right = parseFloat(s.right) || 0, bottom = parseFloat(s.bottom) || 0;
        return { right, bottom, width, height };
    }

    private place() {
        const man = this.snowman(), { bubble } = this;
        if (!bubble) return { x: innerWidth - 60, y: innerHeight - 110 };
        const { right, bottom, width, height } = man ?? { right: 18, bottom: 84, width: 68, height: 0 };
        const middle = innerWidth - right - width / 2;
        const onLeft = middle < innerWidth / 2;
        bubble.style.left = onLeft ? `${middle - width / 2}px` : "auto";
        bubble.style.right = onLeft ? "auto" : `${right}px`;
        bubble.style.bottom = `${bottom + height + 6}px`;
        return { x: middle, y: innerHeight - bottom - height / 2 };
    }

    say(text: string, ms: number) {
        if (!this.bubble) return;
        this.place();
        this.bubble.textContent = text;
        this.bubble.classList.add("show");
        clearTimeout(this.hush);
        this.hush = window.setTimeout(() => this.rest(), ms);
    }

    // done talking: back to the countdown, or hide
    private rest() {
        this.hush = undefined;
        if (!this.bubble) return;
        if (this.opts.countdown === "always") {
            this.place();
            this.bubble.textContent = countdownText();
            this.bubble.classList.add("show");
        } else this.bubble.classList.remove("show");
    }

    // someone said something jolly (at most every 4 seconds)
    party() {
        const now = Date.now();
        if (!this.canvas || now - this.lastParty < 4000) return;
        this.lastParty = now;
        this.say(this.opts.countdown !== "off" && Math.random() < 0.4 ? countdownText() : pick(SAYINGS), 3500);
        const { x, y } = this.place();
        document.documentElement.classList.add("vc-jolly-hop");
        clearTimeout(this.hop);
        this.hop = window.setTimeout(() => document.documentElement.classList.remove("vc-jolly-hop"), 1700);
        if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const scale = Math.min(2, devicePixelRatio || 1);
        this.canvas.width = innerWidth * scale;
        this.canvas.height = innerHeight * scale;
        const inwards = x < innerWidth / 2 ? 1 : -1;
        for (let i = 0; i < 28; i++) this.pieces.push({
            text: pick(CONFETTI), x, y, vx: inwards * rand(-40, 430), vy: rand(-640, -320),
            size: rand(16, 26), rot: rand(-0.5, 0.5), spin: rand(-3, 3), life: rand(1.6, 2.4),
        });
        if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }
    }

    // only runs while there's confetti in the air
    private frame = (now: number) => {
        this.raf = 0;
        const c = this.canvas?.getContext("2d");
        if (!c) return;
        const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000)), scale = this.canvas!.width / innerWidth;
        this.last = now;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, this.canvas!.width, this.canvas!.height);
        c.textAlign = "center"; c.textBaseline = "middle";
        for (const p of this.pieces) {
            p.life -= dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
            c.setTransform(scale, 0, 0, scale, p.x * scale, p.y * scale);
            c.rotate(p.rot);
            c.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
            c.font = `${p.size}px sans-serif`;
            c.fillText(p.text, 0, 0);
        }
        this.pieces = this.pieces.filter(p => p.life > 0 && p.y < innerHeight + 40);
        c.globalAlpha = 1;
        if (this.pieces.length) this.raf = requestAnimationFrame(this.frame);
        else { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas!.width, this.canvas!.height); }
    };
}
