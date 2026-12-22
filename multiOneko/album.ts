/*
 * The photo album: every photo from the photo booth, two on a page, with stickers and your own words under them.
 * Only on your computer. Like cats.ts: no Discord or Vencord code in here.
 */

import { pixelate, PIXEL_CSS } from "./pixel";
import { picture } from "./things";

/** where the sticker's middle is, in pixels of the polaroid (before it's made bigger) */
export type Stuck = [kind: number, x: number, y: number];
/** shot: the picture as a data: address, without the white around it */
export interface Photo { id: string; shot: string; caption: string; stickers: Stuck[]; }
export const MAX_PHOTOS = 150, MAX_STICKERS = 15, MAX_CAPTION = 60;
const S = 6, EDGE = 4, BOTTOM = 15, TALL = 50, PAPER = "#fbf8f1";

/** photos remember the place in this list, so only ever add new ones at the end */
export const STICKERS: [name: string, art: string[]][] = [
    ["heart", [".##...##.", "#rr#.#rr#", "#rorr#rr#", "#rrrrrrr#", ".#rrrrr#.", "..#rrr#..", "...#r#...", "....#...."]],
    ["star", ["....#....", "...#y#...", "####y####", "#yyoyyyy#", ".#yyyyy#.", "..#yyy#..", ".#yy#yy#.", ".###.###."]],
    ["flower", ["..##.##..", ".#pp#pp#.", "#ppppppp#", ".#pyyyp#.", "#ppyyypp#", "#ppppppp#", ".#pp#pp#.", "..##.##.."]],
    ["bow", [".##...##.", "#pp###pp#", "#ppp#ppp#", "#pppoppp#", "#ppp#ppp#", "#pp###pp#", ".##...##."]],
    ["crown", ["#...#...#", "##.#y#.##", "#y#yyy#y#", "#yyyoyyy#", "#yryyyby#", "#yyyyyyy#", "#########"]],
    ["mustache", [".###...###.", "#nnn#.#nnn#", "#nnnn#nnnn#", ".#nnnnnnn#.", "#.#nn#nn#.#", "...##.##..."]],
    ["paw", ["..##.##..", ".#pp#pp#.", "##pp#pp##", "#p####p##", "#p#ppp#p#", ".#ppppp#.", ".#ppppp#.", "..##.##.."]],
    ["moon", ["..####...", ".#yyy#...", "#yyy#....", "#yyy#....", "#yyyy#..#", ".#yyyy##y", "..#yyyy#.", "...####.."]],
    ["cloud", ["...###....", "..#ooo##..", ".#oooooo#.", "#oooooooo#", "#oooooooo#", ".########."]],
    ["music", ["...#####", "..#bbbb#", "..#b##b#", "..#b#.#b", ".##b###b", "#bb##bb#", "#bb##bb#", ".##..##."]],
    ["sparkle", ["...#...", "..#y#..", ".#yyy#.", "#yyoyy#", ".#yyy#.", "..#y#..", "...#..."]],
    ["strawberry", ["...##....", ".#e##e#..", "#eeeeee#.", "#rryrrr#.", "#rrrryr#.", ".#ryrr#..", "..#rr#...", "...##...."]],
    ["fish", ["...###...#", "..#bbb#.#b", ".#bbbbb#bb", "#b#bbbbbbb", ".#bbbbb#bb", "..#bbb#.#b", "...###...#"]],
    ["speech", [".########.", "#oooooooo#", "#ookookoo#", "#oooooooo#", ".###oo###.", "...#o#....", "...##....."]],
];
const sticker = (kind: number) => { const rows = STICKERS[kind][1], w = Math.max(...rows.map(r => r.length)); return picture(rows.map(r => r.padEnd(w, "."))); };

/** the picture with white around it, what's written under it and its stickers, 6 times as big */
export function polaroid(shot: HTMLCanvasElement, caption: string, stickers: Stuck[] = []) {
    const el = document.createElement("canvas"), g = el.getContext("2d")!;
    el.width = (shot.width + EDGE * 2) * S; el.height = (shot.height + EDGE + BOTTOM) * S;
    g.fillStyle = PAPER; g.fillRect(0, 0, el.width, el.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(shot, EDGE * S, EDGE * S, shot.width * S, shot.height * S);
    g.strokeStyle = "#00000030"; g.lineWidth = 2; g.strokeRect(EDGE * S, EDGE * S, shot.width * S, shot.height * S);
    g.fillStyle = "#3b3340"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `${6.5 * S}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`;
    g.fillText(caption, el.width / 2, el.height - BOTTOM * S / 2, el.width - EDGE * 2 * S);
    for (const [kind, x, y] of stickers) {
        const art = sticker(kind);
        g.drawImage(art, Math.round(x - art.width / 2) * S, Math.round(y - art.height / 2) * S, art.width * S, art.height * S);
    }
    return el;
}

/** only what really is a photo, in case something else ended up in there */
export function readPhotos(list: unknown): Photo[] {
    if (!Array.isArray(list)) return [];
    return list.filter(p => p && typeof p.id === "string" && typeof p.shot === "string" && p.shot.startsWith("data:image/png;base64,")).slice(-MAX_PHOTOS).map(p => ({
        id: p.id, shot: p.shot, caption: typeof p.caption === "string" ? p.caption.slice(0, 200) : "",
        stickers: (Array.isArray(p.stickers) ? p.stickers : []).filter((s: any) => Array.isArray(s) && STICKERS[s[0]] && Number.isFinite(s[1]) && Number.isFinite(s[2])).slice(0, MAX_STICKERS).map((s: any) => [s[0], s[1], s[2]] as Stuck),
    }));
}

/** a polaroid you saved before there was an album: the photo without the white around it. Nothing = it isn't one */
export function unframe(image: CanvasImageSource, width: number, height: number) {
    const w = width / S - EDGE * 2, h = height / S - EDGE - BOTTOM;
    if (!Number.isInteger(w) || h !== TALL || w < 64 || w > 400) return undefined;
    const whole = document.createElement("canvas"), g = whole.getContext("2d", { willReadFrequently: true })!;
    whole.width = width; whole.height = height;
    g.drawImage(image, 0, 0);
    const white = (x: number, y: number) => [251, 248, 241].every((c, i) => Math.abs(g.getImageData(x, y, 1, 1).data[i] - c) < 6);
    if (![[3, 3], [width - 4, 3], [3, height - 4], [width - 4, height - 4]].every(([x, y]) => white(x, y))) return undefined;
    const shot = document.createElement("canvas"), to = shot.getContext("2d")!;
    shot.width = w; shot.height = h;
    // the middle of every big pixel (the edge has a thin line over it)
    const all = g.getImageData(0, 0, width, height).data, small = to.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const from = ((y + EDGE) * S + 3) * width + (x + EDGE) * S + 3;
        for (let k = 0; k < 4; k++) small.data[(y * w + x) * 4 + k] = all[from * 4 + k];
    }
    to.putImageData(small, 0, 0);
    return shot;
}

interface Options {
    load(): Promise<unknown>;
    save(photos: Photo[]): Promise<unknown>;
    share(photo: File): void;
    keep(photo: File): void;
    /** something to tell when the window isn't open */
    tell(text: string): void;
}

export class Album {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private photos: Photo[] = [];
    private loading?: Promise<boolean>;
    private shots = new Map<string, HTMLCanvasElement>();
    private page = 0;
    private picked = "";
    private holding = -1;          // the sticker you're about to put somewhere
    private sure = "";             // the photo you clicked "Throw away" on once
    private at?: { x: number; y: number; };

    constructor(private o: Options) { this.style.textContent = PIXEL_CSS + CSS; }

    get open() { return !!this.root; }

    /** false: it couldn't be read. Then nothing is saved either, or your photos would be gone */
    private load() {
        return this.loading ??= Promise.resolve().then(() => this.o.load()).then(list => { this.photos = readPhotos(list); return true; }, () => { this.loading = undefined; return false; });
    }
    private async save() {
        try { await this.o.save(this.photos); return true; } catch { this.say("Couldn't save that. Is your disk full?"); return false; }
    }

    /** how many of them fit. Nothing = the album couldn't be opened */
    async add(shots: HTMLCanvasElement[], caption: string) {
        if (!await this.load()) return undefined;
        const fits = shots.slice(0, MAX_PHOTOS - this.photos.length);
        if (!fits.length) return 0;
        const before = this.photos;
        this.photos = [...before, ...fits.map(shot => {
            const id = Math.random().toString(36).slice(2) + this.shots.size;
            this.shots.set(id, shot);
            return { id, shot: shot.toDataURL("image/png"), caption: caption.slice(0, 200), stickers: [] };
        })];
        if (!await this.save()) { this.photos = before; return undefined; }
        if (this.root) this.draw();
        return fits.length;
    }

    async show() {
        if (this.root) return;
        document.head.append(this.style);
        const el = this.root = document.createElement("div");
        el.className = "vc-px vc-album";
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-label", "Photo album");
        el.innerHTML = `<div class="vc-px-window"><div class="vc-px-head"><b>Photo album</b><button type="button" data-do="add">Add old photos</button><button type="button" data-do="close" aria-label="Close">✕</button></div>
            <div class="vc-album-book"></div>
            <div class="vc-album-turn"><button type="button" data-do="back">Back</button><span></span><button type="button" data-do="next">Next</button></div>
            <div class="vc-album-tools"></div><p class="vc-album-note" role="status" aria-live="polite"></p>
            <input type="file" accept="image/png" multiple hidden></div>`;
        const get = <T extends HTMLElement>(what: string) => el.querySelector<T>(what)!, file = get<HTMLInputElement>("input[type=file]");
        el.addEventListener("keydown", e => {
            e.stopPropagation();
            if (e.key === "Escape") { if (this.holding >= 0) this.hold(-1); else this.close(); }
        });
        get("[data-do=close]").onclick = () => this.close();
        get("[data-do=back]").onclick = () => this.turn(-1);
        get("[data-do=next]").onclick = () => this.turn(1);
        get("[data-do=add]").onclick = () => file.click();
        file.onchange = () => { void this.bring([...file.files ?? []]); file.value = ""; };
        this.drag(get(".vc-px-head"));
        document.body.append(el);
        pixelate(el);
        const ok = await this.load();
        if (this.root !== el) return;   // (closed already)
        this.page = Math.max(0, Math.ceil(this.photos.length / 2) - 1);
        this.picked = "";
        this.draw();
        if (!ok) this.say("Your album couldn't be opened. Try again after restarting Discord");
        this.place(this.at?.x ?? (innerWidth - el.offsetWidth) / 2, this.at?.y ?? (innerHeight - el.offsetHeight) / 2);
        get("[data-do=close]").focus();
    }
    close() {
        this.root?.remove();
        this.root = undefined;
        this.holding = -1;
        this.sure = "";
        this.style.remove();
    }

    private place(x: number, y: number) {
        const el = this.root!;
        this.at = { x: Math.max(8, Math.min(x, innerWidth - el.offsetWidth - 12)), y: Math.max(8, Math.min(y, innerHeight - el.offsetHeight - 12)) };
        el.style.left = `${this.at.x}px`; el.style.top = `${this.at.y}px`;
    }
    private drag(head: HTMLElement) {
        head.addEventListener("pointerdown", e => {
            if ((e.target as HTMLElement).closest("button") || !this.at) return;
            const dx = e.clientX - this.at.x, dy = e.clientY - this.at.y;
            head.setPointerCapture(e.pointerId);
            const move = (e: PointerEvent) => this.root && this.place(e.clientX - dx, e.clientY - dy);
            head.addEventListener("pointermove", move);
            head.addEventListener("lostpointercapture", () => head.removeEventListener("pointermove", move), { once: true });
        });
    }
    private say(text: string) {
        const note = this.root?.querySelector(".vc-album-note");
        if (note) note.textContent = text; else this.o.tell(text);
    }

    private turn(by: number) {
        const last = Math.max(0, Math.ceil(this.photos.length / 2) - 1);
        this.page = Math.max(0, Math.min(this.page + by, last));
        this.picked = "";
        this.draw();
        const book = this.root!.querySelector<HTMLElement>(".vc-album-book")!;
        book.dataset.turn = "";
        void book.offsetWidth;   // (so it starts again)
        book.dataset.turn = by > 0 ? "next" : "back";
    }

    /** polaroids you saved earlier */
    private async bring(files: File[]) {
        let added = 0, twice = 0, odd = 0, full = false;
        for (const file of files) {
            const image = file.size < 5e6 ? await createImageBitmap(file).catch(() => undefined) : undefined, shot = image && unframe(image, image.width, image.height);
            image?.close();
            if (!shot) { odd++; continue; }
            if (this.photos.some(p => p.shot === shot.toDataURL("image/png"))) { twice++; continue; }
            const n = await this.add([shot], new Date(file.lastModified).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }));
            if (n) added++; else { full = n === 0; break; }
        }
        if (!this.root) return;
        if (added) { this.page = Math.ceil(this.photos.length / 2) - 1; this.picked = this.photos.at(-1)!.id; this.draw(); }
        this.say([added && `Added ${added}! Click a photo to write something under it.`, twice && `${twice} ${twice === 1 ? "was" : "were"} already in here.`,
            odd && `${odd} ${odd === 1 ? "isn't" : "aren't"} from the photo booth. It has to be the saved file, not a screenshot of it.`, full && FULL].filter(Boolean).join(" "));
    }

    /** the photo itself, once it's been read */
    private async shot(p: Photo) {
        const known = this.shots.get(p.id);
        if (known) return known;
        const image = new Image(), el = document.createElement("canvas");
        image.src = p.shot;
        await image.decode();
        el.width = image.width; el.height = image.height;
        el.getContext("2d")!.drawImage(image, 0, 0);
        this.shots.set(p.id, el);
        return el;
    }

    private hold(kind: number) {
        this.holding = kind;
        this.draw();
        this.say(kind < 0 ? HINT : `Now click where the ${STICKERS[kind][0]} should go`);
    }

    private draw() {
        const root = this.root;
        if (!root) return;
        const now = (document.activeElement as HTMLElement | null)?.dataset?.id, pages = Math.max(1, Math.ceil(this.photos.length / 2));
        this.page = Math.min(this.page, pages - 1);
        const here = this.photos.slice(this.page * 2, this.page * 2 + 2);
        if (!here.some(p => p.id === this.picked)) { this.picked = here[0]?.id ?? ""; this.sure = ""; }
        root.querySelector(".vc-album-turn span")!.textContent = `Page ${this.page + 1} of ${pages}`;
        root.querySelector<HTMLButtonElement>("[data-do=back]")!.disabled = !this.page;
        root.querySelector<HTMLButtonElement>("[data-do=next]")!.disabled = this.page >= pages - 1;
        root.querySelector(".vc-album-book")!.replaceChildren(...[0, 1].map(n => {
            const side = document.createElement("div");
            side.className = "vc-album-page";
            if (here[n]) side.append(this.photo(here[n], this.page * 2 + n + 1));
            else if (!this.photos.length && !n) side.append("Nothing in here yet! Take photos with !emote photo @friend and they end up here by themselves");
            return side;
        }));
        this.tools(here.find(p => p.id === this.picked));
        this.say(HINT);
        if (now) root.querySelector<HTMLElement>(`[data-id="${now}"]`)?.focus({ preventScroll: true });
        if (this.at) this.place(this.at.x, this.at.y);   // (it may be bigger now)
    }

    private photo(p: Photo, n: number) {
        const box = document.createElement("div"), pick = button("", e => {
            this.sure = "";
            if (this.holding < 0) { this.picked = p.id; return this.draw(); }
            const r = pick.getBoundingClientRect(), [w, h] = size(), byMouse = e.detail > 0;
            if (!r.width || !this.shots.has(p.id)) return;   // (still opening)
            if (p.stickers.length >= MAX_STICKERS) return this.say(`${MAX_STICKERS} stickers is the most on one photo`);
            p.stickers = [...p.stickers, [this.holding, Math.round(byMouse ? (e.clientX - r.left) / r.width * w : w * (.15 + Math.random() * .7)), Math.round(byMouse ? (e.clientY - r.top) / r.height * h : h * (.1 + Math.random() * .6))]];
            this.picked = p.id;
            this.holding = -1;
            this.draw();
            this.say("Stuck! Drag it to move it, click it to take it off");
            void this.save();
        }), size = () => { const shot = this.shots.get(p.id); return [(shot?.width ?? 84) + EDGE * 2, (shot?.height ?? TALL) + EDGE + BOTTOM]; };
        box.className = "vc-album-photo";
        pick.className = "vc-album-pick";
        pick.dataset.id = p.id;
        pick.setAttribute("aria-label", `Photo ${n}: ${p.caption || "nothing written under it"}`);
        pick.setAttribute("aria-pressed", `${p.id === this.picked}`);
        box.append(pick);
        const fill = (shot: HTMLCanvasElement) => {
            const [w, h] = size();
            pick.append(polaroid(shot, p.caption));
            box.append(...p.stickers.map((s, i) => this.stuck(p, s, i, box, w, h)));
        }, known = this.shots.get(p.id);
        if (known) fill(known); else this.shot(p).then(fill, () => pick.append("This photo broke :("));
        return box;
    }
    /** one that you can drag, or click to take it off */
    private stuck(p: Photo, s: Stuck, i: number, box: HTMLElement, w: number, h: number) {
        const art = sticker(s[0]);
        let moved = false;
        const b = button("", () => {
            if (moved) { moved = false; return; }
            p.stickers = p.stickers.filter(x => x !== s);
            this.draw();
            this.say(`Took the ${STICKERS[s[0]][0]} off`);
            void this.save();
        }), put = () => { b.style.left = `${(s[1] - art.width / 2) / w * 100}%`; b.style.top = `${(s[2] - art.height / 2) / h * 100}%`; };
        b.className = "vc-album-stuck";
        b.dataset.id = `${p.id} ${i}`;
        b.style.width = `${art.width / w * 100}%`;
        b.setAttribute("aria-label", `${STICKERS[s[0]][0]}. Click to take it off, arrow keys move it`);
        b.append(art);
        put();
        const to = (x: number, y: number) => { s[1] = Math.round(Math.max(2, Math.min(x, w - 2))); s[2] = Math.round(Math.max(2, Math.min(y, h - 2))); put(); };
        b.addEventListener("keydown", e => {
            const way = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
            if (!way) return;
            e.preventDefault();
            to(s[1] + way[0], s[2] + way[1]);
            void this.save();
        });
        b.addEventListener("pointerdown", e => {
            const r = box.getBoundingClientRect(), from = [e.clientX, e.clientY], start = [s[1], s[2]];
            moved = false;
            b.setPointerCapture(e.pointerId);
            const move = (e: PointerEvent) => {
                if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 4) moved = true;
                if (moved) to(start[0] + (e.clientX - from[0]) / r.width * w, start[1] + (e.clientY - from[1]) / r.height * h);
            };
            b.addEventListener("pointermove", move);
            b.addEventListener("lostpointercapture", () => { b.removeEventListener("pointermove", move); if (moved) void this.save(); }, { once: true });
        });
        return b;
    }

    private tools(p?: Photo) {
        const box = this.root!.querySelector<HTMLElement>(".vc-album-tools")!;
        box.style.display = p ? "" : "none";
        if (!p) return box.replaceChildren();
        const words = document.createElement("input"), tray = document.createElement("div"), row = document.createElement("div");
        words.type = "text";
        words.value = p.caption;
        words.maxLength = Math.max(MAX_CAPTION, p.caption.length);
        words.placeholder = "Write something under it";
        words.setAttribute("aria-label", "What's written under the photo");
        words.dataset.id = "words";
        words.onchange = () => { p.caption = words.value.trim(); void this.save(); this.draw(); };
        tray.className = "vc-album-tray";
        tray.setAttribute("role", "group");
        tray.setAttribute("aria-label", "Stickers");
        tray.append(...STICKERS.map(([name], kind) => {
            const b = button("", () => this.hold(this.holding === kind ? -1 : kind)), art = sticker(kind);
            art.style.width = `${art.width * 3}px`;
            b.append(art);
            b.title = name;
            b.dataset.id = `sticker${kind}`;
            b.setAttribute("aria-label", name);
            b.setAttribute("aria-pressed", `${kind === this.holding}`);
            return b;
        }));
        const file = async () => {
            const el = polaroid(await this.shot(p), p.caption, p.stickers);
            return new Promise<File>((ok, no) => el.toBlob(b => b ? ok(new File([b], `oneko-photo-${Date.now()}.png`, { type: "image/png" })) : no(new Error("no picture")), "image/png"));
        };
        const share = button("Share", async () => this.o.share(await file())), keep = button("Save", async () => this.o.keep(await file()));
        const away = button(this.sure === p.id ? "Really? It's gone forever" : "Throw away", () => {
            if (this.sure !== p.id) { this.sure = p.id; this.tools(p); this.root!.querySelector<HTMLElement>("[data-id=away]")?.focus(); return; }
            this.photos = this.photos.filter(x => x !== p);
            this.shots.delete(p.id);
            this.draw();
            this.say("Threw it away");
            void this.save();
        });
        share.title = "Puts it in the chat you have open. You still press send yourself";
        share.className = "vc-cat-yes";
        away.dataset.id = "away";
        row.className = "vc-album-row";
        row.append(share, keep, away);
        box.replaceChildren(words, tray, row);
    }
}
export const FULL = `Your album is full (${MAX_PHOTOS} photos). Throw some away to make room.`;
const HINT = "Click a photo to pick it, then a sticker for it";

function button(text: string, click: (e: MouseEvent) => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", click);
    return b;
}

const CSS = `
.vc-album { position: fixed; z-index: 10000; width: 660px; max-width: calc(100vw - 24px); }
.vc-album canvas { display: block; image-rendering: pixelated; pointer-events: none; }
.vc-album .vc-px-head { display: flex; align-items: center; gap: 10px; padding: 6px 10px; cursor: grab; user-select: none; touch-action: none; }
.vc-album .vc-px-head b { flex: 1; }
.vc-album button { cursor: pointer; padding: 5px 9px; }
.vc-album button:hover:not(:disabled) { filter: brightness(1.12); }
.vc-album button:disabled { opacity: .4; cursor: default; }
.vc-album-book { display: flex; margin: 14px 14px 0; background: #b98a5a; padding: 6px; box-shadow: 0 0 0 4px #120d1c; }
.vc-album-page { flex: 1; min-width: 0; height: min(260px, 38vh); display: grid; place-items: center; padding: 10px; box-sizing: border-box; color: #6b5138; text-align: center; background: #f3e4c3 repeating-conic-gradient(#0000 0 25%, #c9a87020 0 50%) 0 0 / 16px 16px; }
.vc-album-page:first-child { box-shadow: inset -8px 0 #dcc79c; }
.vc-album-page:last-child { box-shadow: inset 8px 0 #e6d3aa; }
.vc-album-photo { position: relative; max-width: 100%; transform: rotate(-1.5deg); }
.vc-album-page:last-child .vc-album-photo { transform: rotate(1.5deg); }
.vc-px .vc-album-pick, .vc-px .vc-album-pick[aria-pressed=true] { display: block; margin: 0; padding: 0; background: none; box-shadow: 2px 4px 0 #0004; color: #6b5138; }
.vc-px .vc-album-pick:active:not(:disabled) { transform: none; box-shadow: 2px 4px 0 #0004; }
.vc-px .vc-album-pick[aria-pressed=true] { box-shadow: 0 0 0 4px #d6487e; }
.vc-album-pick canvas { max-width: 100%; width: auto; height: auto; max-height: min(230px, 32vh); }
.vc-px .vc-album-stuck, .vc-px .vc-album-stuck:active:not(:disabled) { position: absolute; margin: 0; padding: 0; background: none; box-shadow: none; transform: none; touch-action: none; cursor: grab; }
.vc-album-stuck canvas { width: 100%; }
.vc-album-turn { display: flex; align-items: center; justify-content: center; gap: 14px; padding: 12px 12px 0; }
.vc-album-turn span { min-width: 130px; text-align: center; }
.vc-album-tools { padding: 10px 14px 0; }
.vc-album-tools input { box-sizing: border-box; width: calc(100% - 4px); padding: 6px 8px; }
.vc-album-tray { display: flex; flex-wrap: wrap; gap: 1px; margin-top: 10px; }
.vc-album-tray button { display: grid; place-items: center; width: 40px; height: 38px; padding: 2px; }
.vc-album-row { display: flex; gap: 8px; margin-top: 10px; }
.vc-album-note { margin: 0; padding: 8px 16px 12px; min-height: 48px; color: #ffe08a; }
@media (prefers-reduced-motion: no-preference) {
    .vc-album-book[data-turn=next] .vc-album-page:last-child { transform-origin: 0 50%; animation: vc-album-turn .3s steps(6); }
    .vc-album-book[data-turn=back] .vc-album-page:first-child { transform-origin: 100% 50%; animation: vc-album-turn .3s steps(6); }
}
@keyframes vc-album-turn { from { transform: scaleX(0); } }
`;
