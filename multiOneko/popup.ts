/*
 * A small pixel art window you can drag, for the newer windows (drawing on faces, the claw machine).
 */
import { pixelate, PIXEL_CSS } from "./pixel";

export abstract class Popup {
    protected root?: HTMLElement;
    private style = document.createElement("style");
    private at?: { x: number; y: number; };

    constructor(private kind: string, css: string) { this.style.textContent = PIXEL_CSS + CSS + css; }

    get open() { return !!this.root; }

    protected make(title: string, inside: string) {
        this.close();
        document.head.append(this.style);
        const el = this.root = document.createElement("div");
        el.className = `vc-px vc-pop ${this.kind}`;
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", title);
        el.innerHTML = `<div class="vc-px-window"><div class="vc-px-head"><b></b><span class="vc-pop-side"></span><button type="button" aria-label="Close">✕</button></div>${inside}<p class="vc-pop-note" role="status" aria-live="polite"></p></div>`;
        el.querySelector("b")!.textContent = title;
        // keys are for this window, not for the chat behind it
        el.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") this.close(); });
        el.querySelector<HTMLElement>(".vc-px-head button")!.onclick = () => this.close();
        this.drag(el.querySelector(".vc-px-head")!);
        document.body.append(el);
        return el;
    }
    /** when everything is in it */
    protected ready() {
        const el = this.root!;
        pixelate(el);
        this.place(this.at?.x ?? (innerWidth - el.offsetWidth) / 2, this.at?.y ?? (innerHeight - el.offsetHeight) / 2);
    }
    close() {
        this.root?.remove();
        this.root = undefined;
        this.style.remove();
    }
    protected say(text: string) { if (this.root) this.root.querySelector(".vc-pop-note")!.textContent = text; }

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
}

export function button(text: string, click: () => void, label?: string) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", click);
    return b;
}
export function big(el: HTMLCanvasElement, zoom: number) {
    el.style.width = `${el.width * zoom}px`; el.style.height = `${el.height * zoom}px`;
    return el;
}

const CSS = `
.vc-pop { position: fixed; z-index: 10000; max-width: calc(100vw - 24px); max-height: calc(100vh - 24px); overflow: auto; }
.vc-pop canvas { image-rendering: pixelated; }
.vc-pop .vc-px-head { display: flex; align-items: center; gap: 10px; padding: 6px 10px; cursor: grab; user-select: none; touch-action: none; }
.vc-pop .vc-px-head b { flex: 1; }
.vc-pop-side { display: flex; align-items: center; gap: 6px; color: #ffe08a; }
.vc-pop button { cursor: pointer; padding: 5px 9px; }
.vc-pop button:hover:not(:disabled) { filter: brightness(1.2); }
.vc-pop button:disabled { opacity: .5; cursor: default; }
.vc-pop-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 8px 10px 0; }
.vc-pop-note { margin: 0; padding: 6px 12px 10px; min-height: 40px; color: #ffe08a; text-align: center; }
`;
