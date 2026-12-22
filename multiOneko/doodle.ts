/*
 * Drawing on a friend's face while they sleep. They only find out when they wake up.
 * No Discord or Vencord code in here.
 */
import { Mannequin } from "./cats";
import { Doodle, HIGH, INK_AT, INKS, WIDE } from "./ink";
import { button, Popup } from "./popup";

const INK_NAMES = ["Black", "Red", "Blue", "White"];

const READY: [name: string, rows: string[]][] = [
    ["Mustache", [".............", ".............", ".............", "...##.#.##...", ".#.#######.#.", "..###...###.."]],
    ["Glasses", [".#####.#####.", ".#...###...#.", ".#...#.#...#.", ".#####.#####.", ".............", "............."]],
    ["Clown", ["..#.......#..", ".............", ".....###.....", ".....###.....", ".#...###...#.", "..#########.."]],
    ["Whiskers", [".............", ".............", "###.......###", ".............", "###.......###", "............."]],
];

interface Options { send(to: string, drawing: Doodle): string | undefined; }

const ZOOM = 14;
export class Painter extends Popup {
    private cells: boolean[] = [];
    private colour = 0;
    private to = "";
    private doll?: Mannequin;
    private grid?: HTMLElement;

    constructor(private o: Options) { super("vc-draw", CSS); }

    show(to: string, name: string, look: string) {
        this.to = to;
        this.cells = Array(WIDE * HIGH).fill(false);
        const el = this.make(`Draw on ${name || "them"}`, `<div class="vc-draw-face"></div><div class="vc-pop-row vc-draw-inks" role="group" aria-label="Colour"></div><div class="vc-pop-row vc-draw-ready" role="group" aria-label="Ready made"></div><div class="vc-pop-row vc-draw-end"></div>`);
        const [colours, ready, end] = ["inks", "ready", "end"].map(c => el.querySelector(`.vc-draw-${c}`)!);
        const doll = this.doll = new Mannequin(ZOOM), grid = this.grid = document.createElement("div");
        doll.look(look);
        doll.pose("idle", 0);
        const eyes = doll.eyes, face = el.querySelector<HTMLElement>(".vc-draw-face")!;
        doll.el.style.left = `${(10 - eyes[0]) * ZOOM}px`;
        doll.el.style.top = `${(9 - eyes[1]) * ZOOM}px`;
        grid.className = "vc-draw-grid";
        grid.style.left = `${(10 - INK_AT.front[0]) * ZOOM}px`;
        grid.style.top = `${(9 - INK_AT.front[1]) * ZOOM}px`;
        this.draws(grid);
        face.append(doll.el, grid);
        INKS.forEach((c, i) => {
            const b = button("", () => { this.colour = i; this.paint(); }, INK_NAMES[i]);
            b.className = "vc-draw-ink";
            b.style.background = c;
            colours.append(b);
        });
        ready.append(...READY.map(([name, rows]) => button(name, () => { this.cells = [...rows.join("")].map(c => c === "#"); this.paint(); })));
        const send = button("Draw it!", () => {
            const wrong = this.o.send(this.to, this.doodle);
            if (wrong) this.say(wrong); else this.close();
        });
        send.classList.add("vc-cat-yes", "vc-draw-send");
        end.append(button("Clear", () => { this.cells.fill(false); this.paint(); }), send);
        this.paint();
        this.say("Shhh, they're asleep. Draw with your mouse, and go over it again to erase");
        this.ready();
    }

    private get doodle(): Doodle {
        return { colour: this.colour, rows: Array.from({ length: HIGH }, (_, y) => this.cells.slice(y * WIDE, (y + 1) * WIDE).map(on => on ? "#" : ".").join("")) };
    }
    private paint() {
        const some = this.cells.some(x => x);
        this.doll!.ink(some ? this.doodle : undefined);
        this.root!.querySelectorAll(".vc-draw-ink").forEach((b, i) => b.setAttribute("aria-pressed", `${i === this.colour}`));
        this.root!.querySelector<HTMLButtonElement>(".vc-draw-send")!.disabled = !some;
    }
    private draws(grid: HTMLElement) {
        let on: boolean | undefined, last: [number, number] | undefined;
        const dot = (e: PointerEvent) => {
            const r = grid.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * WIDE), y = Math.floor((e.clientY - r.top) / r.height * HIGH);
            const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < WIDE && y < HIGH;
            if (on === undefined) { if (!inside(x, y)) return; on = !this.cells[y * WIDE + x]; }
            // (a fast mouse skips pixels, so it's a line from the last one)
            const [px, py] = last ?? [x, y], n = Math.max(1, Math.abs(x - px), Math.abs(y - py));
            for (let i = 0; i <= n; i++) {
                const cx = Math.round(px + (x - px) * i / n), cy = Math.round(py + (y - py) * i / n);
                if (inside(cx, cy)) this.cells[cy * WIDE + cx] = on;
            }
            last = [x, y];
            this.paint();
        };
        grid.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); on = last = undefined; grid.setPointerCapture(e.pointerId); dot(e); });
        grid.addEventListener("pointermove", e => { if (grid.hasPointerCapture(e.pointerId)) dot(e); });
    }
}

/** how you look with it, for the card you get when you wake up */
export function mirror(look: string, drawing: Doodle) {
    const doll = new Mannequin(4);
    doll.look(look);
    doll.ink(drawing);
    doll.pose("idle", 0);
    return doll.el;
}

const CSS = `
.vc-draw { width: 440px; }
.vc-draw-face { position: relative; width: ${20 * ZOOM}px; height: ${18 * ZOOM}px; margin: 10px auto 0; overflow: hidden; background: #3a3052 repeating-conic-gradient(#0000 0 25%, #ffffff0a 0 50%) 0 0 / 28px 28px; box-shadow: 0 0 0 2px #120d1c; }
.vc-draw-face .vc-dress-man { position: absolute; image-rendering: pixelated; pointer-events: none; }
.vc-draw-face .vc-dress-man > div { position: absolute; left: 0; top: 0; width: 32px; height: 32px; transform-origin: 0 0; }
.vc-draw-grid { position: absolute; width: ${WIDE * ZOOM}px; height: ${HIGH * ZOOM}px; cursor: crosshair; touch-action: none; outline: 2px dashed #ffe08a88;
    background: linear-gradient(#ffffff2b 1px, #0000 1px) 0 0 / ${ZOOM}px ${ZOOM}px, linear-gradient(90deg, #ffffff2b 1px, #0000 1px) 0 0 / ${ZOOM}px ${ZOOM}px; }
.vc-draw .vc-draw-ink { width: 36px; height: 32px; }
.vc-draw .vc-draw-ink[aria-pressed=true] { outline: 3px solid #ffe08a; outline-offset: 3px; }
`;
