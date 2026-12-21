/*
 * The pixel art look all the windows share: a pixel font, stepped corners, chunky buttons, and emoji turned into pixels.
 * Give a window the class "vc-px", put PIXEL_CSS after its own CSS, and call pixelate() on it once.
 */

import { fishArt } from "./fishes";
import { picture } from "./things";
import { PIXEL_FONT } from "./pixelfont";

let loaded = false;
/** from memory and not from a url, so Discord's rules about where fonts can come from don't matter */
export function loadFont() {
    if (loaded || typeof FontFace === "undefined") return;
    loaded = true;
    const font = new FontFace("VcPixel", Uint8Array.from(atob(PIXEL_FONT), c => c.charCodeAt(0)).buffer);
    font.load().then(f => document.fonts.add(f), () => { loaded = false; });
}

const EMOJI = /([\uE100-\uE1FF]|\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*)/u;

/** an emoji drawn very small, so it turns into pixels. px: how big it ends up on the screen (every pixel is 2 wide) */
export function pixelEmoji(emoji: string, px = 32) {
    const art = fishArt(emoji);
    if (art) {
        const el = picture(art), size = Math.max(1, Math.round(px / Math.max(el.width, el.height)));
        el.className = "vc-px-emoji";
        el.style.width = `${el.width * size}px`; el.style.height = `${el.height * size}px`;
        el.setAttribute("aria-hidden", "true");   // (its name is always next to it)
        return el;
    }
    const el = document.createElement("canvas"), n = Math.max(10, Math.round(px / 2));
    el.width = el.height = n;
    el.className = "vc-px-emoji";
    el.style.width = el.style.height = `${n * 2}px`;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", emoji);
    const g = el.getContext("2d", { willReadFrequently: true });
    if (!g) return el;
    g.font = `${Math.floor(n * .82)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    g.fillText(emoji, n / 2, n / 2 + n * .06, n);
    // no half see-through edges
    const image = g.getImageData(0, 0, n, n);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 110 ? 255 : 0;
    g.putImageData(image, 0, 0);
    return el;
}

function swap(node: Node) {
    if (node.nodeType === 3) {
        const text = node.nodeValue ?? "", parent = node.parentElement;
        if (!parent || !EMOJI.test(text) || parent.closest("textarea, code")) return;
        const size = parseFloat(getComputedStyle(parent).fontSize) || 20;
        (node as Text).replaceWith(...text.split(EMOJI).filter(Boolean).map(part => EMOJI.test(part) ? pixelEmoji(part, size * 1.2) : part));
    } else [...node.childNodes].forEach(swap);
}
/** every emoji in here becomes a pixel one, also the ones that come later */
export function pixelate(root: HTMLElement) {
    loadFont();
    if (typeof MutationObserver === "undefined") return;
    swap(root);
    new MutationObserver(list => list.forEach(m => m.type === "characterData" ? swap(m.target) : m.addedNodes.forEach(n => n.isConnected && swap(n))))
        .observe(root, { childList: true, subtree: true, characterData: true });
}

const steps = (n: number, colour: string) => `0 -${n}px ${colour}, 0 ${n}px ${colour}, -${n}px 0 ${colour}, ${n}px 0 ${colour}`;

export const PIXEL_CSS = `
.vc-px, .vc-px :is(button, input, textarea, code, b, h3, p, span, label) { font-family: VcPixel, var(--font-primary, sans-serif) !important; font-size: 20px; font-weight: 400 !important; line-height: 1.1; -webkit-font-smoothing: none; }
.vc-px :is(div, button, input, textarea, code, span, i, u, s, canvas) { border-radius: 0 !important; }
.vc-px-emoji { image-rendering: pixelated; vertical-align: -5px; flex: none; }
.vc-px small { font: 10px VcPixel, sans-serif !important; }

.vc-px.vc-tank, .vc-px .vc-dress-box, .vc-px .vc-cat-card, .vc-px .vc-px-window { border: 0; border-radius: 0; background: #2a2438; color: #fff6fb;
    box-shadow: ${steps(4, "#120d1c")}, inset 0 0 0 2px #5a4a78, 4px 8px 0 #0006, 8px 4px 0 #0006; }
.vc-px :is(.vc-dress-head, .vc-tank-head, .vc-px-head) { background: #d6487e repeating-conic-gradient(#0000 0 25%, #ffffff14 0 50%) 0 0 / 8px 8px; border-bottom: 4px solid #120d1c; color: #fff; }
.vc-px .vc-dress-head span { color: #ffe3ee; }

.vc-px :is(button, input, textarea, .vc-dress-code, .vc-dress-look) { border: 0; margin: 2px; }
.vc-px button { background: #54467a; color: #fff; box-shadow: ${steps(2, "#120d1c")}, inset 2px 2px #ffffff38, inset -2px -2px #0000004d; }
.vc-px button:active:not(:disabled) { transform: translateY(2px); box-shadow: ${steps(2, "#120d1c")}, inset 2px 2px #0000004d; }
.vc-px button:is([aria-pressed=true], [aria-selected=true], .vc-cat-yes, .vc-cat-picked) { background: #d6487e; }
.vc-px button:focus-visible { outline: 2px solid #ffe08a; outline-offset: 3px; }
.vc-px :is(input, textarea, .vc-dress-code) { background: #171222; color: #fff6fb; box-shadow: ${steps(2, "#120d1c")}, inset 2px 2px #0008; }
.vc-px .vc-dress-look { background: #3a3052; box-shadow: ${steps(2, "#120d1c")}; }
.vc-px .vc-dress-look.vc-dress-now { box-shadow: ${steps(2, "#ff7fb0")}; }

.vc-px .vc-dress-left { background: #3a3052 repeating-conic-gradient(#0000 0 25%, #ffffff0a 0 50%) 0 0 / 32px 32px; border-color: #120d1c; }
.vc-px .vc-dress-tabs { border-color: #120d1c; }
.vc-px :is(.vc-dress-grid h3, .vc-dress-note) { color: #cbbce6; }
.vc-px .vc-dress-items { grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); }
.vc-px .vc-dress-saved { grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); }

.vc-px .vc-cat-card.vc-cat-paper { background: #fff3d6; color: #3b2f2f; box-shadow: ${steps(4, "#120d1c")}, inset 0 0 0 2px #e0c48f, 4px 8px 0 #0006, 8px 4px 0 #0006; }
.vc-px .vc-cat-paper textarea { background: #fffdf6; color: #3b2f2f; }
.vc-px .vc-cat-card button.vc-cat-hand { font-size: 40px; }
.vc-px .vc-cat-book span { font-size: 26px; background: #171222; }
.vc-px .vc-cat-rope { background: linear-gradient(90deg, #d6487e 50%, #2f6fd0 50%); }

.vc-px .vc-tank-water { border-color: #120d1c; background: linear-gradient(#8fdcf7 0 16%, #6cc3ec 0 40%, #4a9fdc 0 62%, #387fc0 0 82%, #e8cf8f 0 88%, #d9b86f 0); }
.vc-px.vc-tank .vc-tank-fish { background: none; box-shadow: none; margin: 0; }
.vc-px .vc-tank-water i { border: 0; box-shadow: 2px 0 #1d6b35; }
`;
