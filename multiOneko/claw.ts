/*
 * The claw machine: pay some pretend coins, steer the claw and win plushies. Now and then it comes up with one of your friends.
 * No Discord or Vencord code in here. index.ts saves what you won.
 */
import { portrait } from "./cats";
import { coins } from "./coins";
import { big, button, Popup } from "./popup";
import { clawArt, coin, COLOURS, picture } from "./things";

export const PLAY_PRICE = 10, SELL_PRICE = 4;

// ---------- the plushies ----------
// a sitting one: a main colour, m muzzle, n nose, B belly
const BODY = ["#aaaaaaaaaaa#", "#aa#aaaaa#aa#", "#aa#ammma#aa#", "#aaamnnnmaaa#", ".#aaammmaaa#.", "..#########..", ".#aa#aaa#aa#.", ".#a#aBBBa#a#.", "..##aBBBa##..", ".#aa#aaa#aa#.", ".#aa#####aa#.", "..##.....##.."];
const EARS = {
    round: [".###.....###.", "#aBa#####aBa#", "#aaaaaaaaaaa#"], pointy: [".#.........#.", "#a#.......#a#", "#aa#######aa#"],
    long: ["..##.....##..", ".#aB#...#Ba#.", ".#aB#...#Ba#.", ".#aa#####aa#."], big: ["####.....####", "#aBa#...#aBa#", "#aBaa###aaBa#"], small: [".............", ".##.......##.", ".#a#######a#."],
};
const sitting = (ears: keyof typeof EARS, a: string, B: string, m = B, n = "#") => ({ art: [...EARS[ears], ...BODY], colours: { ...COLOURS, a, B, m, n } });
const drawn = (art: string[], colours = {}) => ({ art, colours: { ...COLOURS, ...colours } });
interface Plush { name: string; weight: number; art: string[]; colours: Record<string, string>; }
/** the place in this list goes to friends and in what's saved, so only add at the end */
export const PLUSHIES: Plush[] = [
    { name: "Teddy bear", weight: 5, ...sitting("round", "#a8683a", "#e0b27c") },
    { name: "Kitty", weight: 5, ...sitting("pointy", "#8a8f98", "#ffffff", "#ffffff", "#ff9ecb") },
    { name: "Bunny", weight: 5, ...sitting("long", "#ffd2e7", "#ff9ecb", "#ffffff", "#ff4d6d") },
    { name: "Fox", weight: 5, ...sitting("pointy", "#ff9f45", "#ffffff") },
    { name: "Pig", weight: 5, ...sitting("small", "#ff9ecb", "#ffd2e7", "#ffd2e7", "#d6487e") },
    { name: "Mouse", weight: 5, ...sitting("big", "#a3abb8", "#ffd2e7", "#dfe3ea", "#ff4d6d") },
    { name: "Frog", weight: 4, ...drawn(["..###...###..", ".#oo#####oo#.", ".#o##eee##o#.", ".##########..".padEnd(13, "."), "#eeeeeeeeeee#", "#e#eeeeeee#e#", "#ee#######ee#", ".#eeeeeeeee#.", "..#########..", ".#ee#LLL#ee#.", "#ee#LLLLL#ee#", "#eee#LLL#eee#", ".###########."], { L: "#c3f5c8" }) },
    { name: "Duck", weight: 4, ...drawn(["....####.....", "...#yyyy#....", "..#yy#yyy#...", "###yyyyyy#...", "#ff#yyyyy#...", "####yyyy#..#.", "...#yyyy###y#", "..#yyyyyyyyy#", ".#yyyddddyyy#", ".#yyyydddyy#.", ".#yyyyyyyyy#.", "..#########..", "...ff...ff..."]) },
    { name: "Ghost", weight: 4, ...drawn(["....#####....", "..##ooooo##..", ".#ooooooooo#.", ".#oo#ooo#oo#.", "#ooo#ooo#ooo#", "#opooooooopo#", "#oooo###oooo#", "#oooooooooo#.", ".#ooooooooo#.", ".#ooooooooo#.", ".#oo##oo##o#.", "..##..##..#.."].map(r => r.padEnd(13, "."))) },
    { name: "Penguin", weight: 3, ...drawn(["...#######...", "..#sssssss#..", ".#sosssssos#.", ".#so#sss#os#.", ".#sooofooos#.", ".#ssofffoss#.", "#ssoooooooss#", "#s#ooooooo#s#", "#s#ooooooo#s#", ".##ooooooo##.", "..#sooooos#..", "..#########..", "..fff...fff.."], { s: "#3a4a6b" }) },
    { name: "Octopus", weight: 3, ...drawn(["...#######...", "..#uuuuuuu#..", ".#uuuuuuuuu#.", "#uuluuuuuuuu#".replace("l", "u"), "#uu#uuuuu#uu#", "#uu#uuuuu#uu#", "#upuuu#uuupu#", "#uuuuuuuuuuu#", ".#uuuuuuuuu#.", "#u#u#uuu#u#u#", "#u#u#u#u#u#u#", ".#.#.#.#.#.#."]) },
    { name: "Shark", weight: 3, ...drawn([".....##......", "....#bb#.....", "...#bbbb#....", "..#bbbbbb#...", ".#bbbbbbbb#..", "#bb#bbbb#bb#.", "#bbbbbbbbbb#.", "#b########b#.", "#b#o#oo#o#b##", "#bb######bbb#", ".#boooooobb#.", "..########b#.", ".........##.."]) },
    { name: "Mushroom", weight: 3, ...drawn(["...#######...", ".##rrrrrrr##.", "#rroorrrrrrr#", "#rroorrroorr#", "#rrrrrrroorr#", "#rorrrrrrrrr#", ".###########.", "..#wwwwwww#..", "..#w#www#w#..", "..#pwwwwwp#..", "..#www#www#..", "...#######..."]) },
    { name: "Panda", weight: 2, ...sitting("round", "#ffffff", "#ffffff", "#ffffff") },
    { name: "Little dragon", weight: 1, ...drawn(["..#...#......", ".#d#.#d#.....", ".#######.....", "#ttttttt#..#.", "#t#ttt#t#.#p#", "#ttttttt##pp#", "#t#t#ttt#pp#.", ".######t#p#..", "..#ddt#tt#...", ".#dddtttt#.#.", ".#dddttttt#t#", ".#ddtttttttt#", "..##########."]) },
    { name: "Golden bear", weight: .35, ...sitting("round", "#ffd23f", "#fff3a3", "#fff3a3") },
];
// the panda has black ears, arms and patches around its eyes
PLUSHIES[13].art = ["ss##.....##ss".replace(/s/g, "#"), "#KK#######KK#", "#KaaaaaaaaaK#", "#aaaaaaaaaaa#", "#aKKaaaaaKKa#", "#aK#ammma#Ka#", "#aaamnnnmaaa#", ".#aaammmaaa#.", "..#########..", ".#KK#aaa#KK#.", ".#K#aaaaa#K#.", "..##aaaaa##..", ".#KK#aaa#KK#.", ".#KK#####KK#.", "..##.....##.."];
PLUSHIES[13].colours.K = "#3a3d46";
export const plushArt = (n: number) => picture(PLUSHIES[n].art, PLUSHIES[n].colours);
/** you don't have it yet: only its shape */
const shadow = (n: number) => picture(PLUSHIES[n].art.map(r => r.replace(/[^.]/g, "#")), { "#": "#171222" });
export const isPlush = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < PLUSHIES.length;
function anyPlush(luck: () => number) {
    let left = luck() * PLUSHIES.reduce((sum, p) => sum + p.weight, 0);
    return Math.max(0, PLUSHIES.findIndex(p => (left -= p.weight) < 0));
}

// ---------- the machine ----------
export const W = 120, H = 96;
const HOME = 13, TOP = 12, FLOOR = 88, PILE = 34, TIME = 15 * 30;
export interface Toy { n: number; x: number; y: number; }
/** what comes out: a plushie, a friend or nothing */
export type Prize = number | "friend" | undefined;
/** 30 steps a second. No pictures in here */
export class Machine {
    toys: Toy[] = [];
    phase: "off" | "aim" | "down" | "shut" | "up" | "back" | "open" = "off";
    x = HOME; y = TOP;
    swing = 0;                 // how far the claw hangs behind
    left = 0;                  // steps to aim
    way = 0;                   // -1, 0 or 1: where you steer it
    held?: number | "friend";
    falling?: { what: number | "friend"; x: number; y: number; speed: number; won: boolean; };
    private speed = 0;
    private slips = Infinity;  // after this many steps it slips out
    private wait = 0;
    private busy = false;      // there is a try going on

    constructor(private luck: () => number = Math.random) { for (let i = 0; i < 9; i++) this.add(i); }

    /** 9 places: 5 at the back and 4 in front of them */
    private add(place: number) {
        const back = place < 5;
        this.toys[place] = { n: anyPlush(this.luck), x: (back ? 42 + place * 17 : 50 + (place - 5) * 17) + Math.round(this.luck() * 4 - 2), y: back ? FLOOR - 13 : FLOOR - 7 };
    }
    get playing() { return this.busy; }
    /** someone who could come up instead of a plushie */
    friend = false;

    start() {
        if (this.playing) return false;
        this.phase = "aim";
        this.busy = true;
        this.left = TIME;
        this.way = this.speed = 0;
        return true;
    }
    drop() {
        if (this.phase !== "aim") return;
        this.phase = "down";
        this.way = 0;
    }
    /** the claw closes: what's in it, and will it stay in there? */
    private grab() {
        const at = this.x + this.swing, near = this.toys.map((t, i) => ({ t, i, far: Math.abs(t.x - at) })).filter(k => k.far <= 7).sort((a, b) => (b.t.y - a.t.y) || a.far - b.far).sort((a, b) => a.far - b.far)[0];
        if (!near) return;
        if (this.friend && this.luck() < .1) { this.held = "friend"; this.slips = Infinity; return; }
        const { n } = near.t, good = (near.far <= 2 ? .8 : near.far <= 4 ? .6 : .35) * (PLUSHIES[n].weight < 1 ? .5 : 1);
        this.held = n;
        this.add(near.i);
        this.toys[near.i].y = -20;   // a new one falls in when this one is out
        this.slips = this.luck() < good ? Infinity : 8 + Math.floor(this.luck() * 26);
    }
    /** what you'd get if it stopped now. It's decided when the claw closes, so closing the window doesn't lose it */
    get sure(): Prize { return this.falling?.won ? this.falling.what : this.held !== undefined && this.slips === Infinity ? this.held : undefined; }

    /** "done" with a prize or without, once at the end */
    step(): { prize: Prize; } | undefined {
        const wasX = this.x;
        if (this.phase === "aim") {
            this.speed += (this.way * 1.3 - this.speed) * .25;
            this.x = Math.min(W - 10, Math.max(HOME, this.x + this.speed));
            if (this.x !== wasX + this.speed) this.speed = 0;
            if (--this.left <= 0) this.drop();
        } else if (this.phase === "down") {
            this.y += 1.8;
            if (this.y >= FLOOR - 24) { this.phase = "shut"; this.wait = 9; }
        } else if (this.phase === "shut") {
            if (--this.wait === 3) this.grab();
            if (this.wait <= 0) this.phase = "up";
        } else if (this.phase === "up") {
            this.y = Math.max(TOP, this.y - 1.6);
            if (this.y === TOP) this.phase = "back";
        } else if (this.phase === "back") {
            this.x = Math.max(HOME, this.x - 1.5);
            if (this.x === HOME) { this.phase = "open"; this.wait = 14; }
        } else if (this.phase === "open") {
            if (this.wait === 10) this.letGo(true);
            if (--this.wait <= 0) this.phase = "off";
        }
        this.swing += ((wasX - this.x) * 2.6 - this.swing) * .2;
        if (Math.abs(this.swing) < .05) this.swing = 0;
        if (this.held !== undefined && (this.phase === "up" || this.phase === "back") && (--this.slips <= 0 || this.slips < Infinity && this.x < PILE + 4)) this.letGo(false);
        for (const t of this.toys) { const floor = this.toys.indexOf(t) < 5 ? FLOOR - 13 : FLOOR - 7; if (t.y < floor && !(this.held !== undefined && t.y < 0)) t.y = Math.min(floor, t.y + 3); }
        const f = this.falling;
        if (f) {
            f.speed += .35;
            f.y += f.speed;
            if (f.y >= FLOOR + (f.won ? 14 : -7)) {
                this.falling = undefined;
                this.done = { prize: f.won ? f.what : undefined };
            }
        } else if (this.phase === "off" && !this.done && this.busy) this.done = { prize: undefined };
        if (this.phase !== "off" || !this.done) return;
        const { done } = this;
        this.done = undefined;
        this.busy = false;
        return done;
    }
    private done?: { prize: Prize; };
    private letGo(won: boolean) {
        if (this.held === undefined) return;
        this.falling = { what: this.held, x: this.x + this.swing, y: this.y + 16, speed: 0, won };
        this.held = undefined;
        this.slips = Infinity;
    }
}

interface Options {
    coins(): number;
    earn(n: number): void;
    have(): Record<string, number>;
    save(have: Record<string, number>): void;
    /** a friend who's awake and here, if there is one */
    friend(): { id: string; name: string; look: string; } | undefined;
    grabbed(friend: string): void;
    hug(plush: number): void;
}

export class Claw extends Popup {
    private machine = new Machine();
    private screen?: CanvasRenderingContext2D;
    private timer = 0;
    private last = 0;
    private picked = -1;
    private friend?: { id: string; name: string; face?: HTMLCanvasElement; };
    private art: HTMLCanvasElement[] = [];
    private claw: HTMLCanvasElement[] = [];

    constructor(private o: Options) { super("vc-claw", CSS); }

    show() {
        if (this.open) return;
        const el = this.make("Claw machine", `<canvas class="vc-claw-box" width="${W}" height="${H}" role="img" aria-label="A claw above a pile of plushies"></canvas><div class="vc-pop-row vc-claw-keys"></div><div class="vc-claw-shelf" role="group" aria-label="Your plushies"></div><div class="vc-pop-row vc-claw-do"></div>`);
        this.screen = el.querySelector("canvas")!.getContext("2d")!;
        this.picked = -1;
        // (drawn the first time you open it, not when Discord starts)
        if (!this.art.length) { this.art = PLUSHIES.map((_, n) => plushArt(n)); this.claw = [clawArt(true), clawArt(false)]; }
        const steer = (text: string, way: number, label: string) => {
            const b = button(text, () => { }, label), stop = () => { if (this.machine.way === way) this.machine.way = 0; };
            b.addEventListener("pointerdown", e => { b.setPointerCapture(e.pointerId); this.machine.way = way; });
            for (const what of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(what, stop);
            return b;
        };
        const go = button("", () => this.go());
        go.classList.add("vc-cat-yes", "vc-claw-go");
        el.querySelector(".vc-claw-keys")!.append(steer("<", -1, "Left"), go, steer(">", 1, "Right"));
        el.addEventListener("keydown", e => {
            const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (way) { e.preventDefault(); this.machine.way = way; }
            if ((e.key === " " || e.key === "ArrowDown") && this.machine.phase === "aim") { e.preventDefault(); if (!e.repeat) this.go(); }
        });
        // (space also clicks the button when you let go of it, and it's already dropped then)
        el.addEventListener("keyup", e => {
            if (e.key === " " && this.machine.playing) e.preventDefault();
            if (e.key === "ArrowLeft" && this.machine.way < 0 || e.key === "ArrowRight" && this.machine.way > 0) this.machine.way = 0;
        });
        this.shelf();
        this.keys();
        this.say("Steer with the buttons or your arrow keys, and drop it with space");
        this.ready();
        go.focus();
        this.last = performance.now();
        this.timer = window.setInterval(() => this.tick(), 33);
        this.draw();
    }
    close() {
        clearInterval(this.timer);
        if (this.open && this.machine.playing) {
            const m = this.machine, prize = m.sure;
            // you didn't drop it yet: your coins back. What the claw already has is yours
            if (m.phase === "aim") this.o.earn(PLAY_PRICE); else if (prize !== undefined) this.won(prize);
            this.machine = new Machine();
        }
        super.close();
    }

    private go() {
        const m = this.machine;
        if (m.phase === "aim") { m.drop(); return this.keys(); }
        if (m.playing) return;
        const short = PLAY_PRICE - this.o.coins();
        if (short > 0) return this.say(`You need ${coins(short)} more. Go fishing, bake something or win a game!`);
        const f = this.o.friend();
        this.friend = f && { id: f.id, name: f.name };
        m.friend = false;
        if (f) portrait(f.look).then(face => { if (this.friend?.id === f.id) { this.friend.face = face; m.friend = true; } }, () => { });
        this.o.earn(-PLAY_PRICE);
        m.start();
        this.say("Line it up. It swings a little!");
        this.keys();
    }
    private won(prize: Prize) {
        if (prize === undefined) return this.say(["Aww, so close!", "It slipped! This machine is rigged", "Nothing. Try again?"][Math.floor(Math.random() * 3)]);
        if (prize === "friend") {
            this.o.earn(PLAY_PRICE);
            this.say(`That's not a plushie, that's ${this.friend?.name || "your friend"}! You got your coins back`);
            if (this.friend) this.o.grabbed(this.friend.id);
            return;
        }
        const have = this.o.have(), n = have[prize] = (have[prize] ?? 0) + 1;
        this.o.save(have);
        this.picked = prize;
        this.shelf();
        this.say(`You won: ${PLUSHIES[prize].name}!${n > 1 ? ` That's number ${n}` : PLUSHIES[prize].weight < 1 ? " Super rare!" : " It's new!"}`);
    }
    private tick() {
        const m = this.machine, now = performance.now(), was = m.phase;
        // (a slow computer does more steps at once, so it isn't easier there)
        for (let n = Math.min(10, Math.floor((now - this.last) * 30 / 1000)); n > 0; n--) {
            this.last += 1000 / 30;
            const done = m.step();
            if (done) { this.won(done.prize); this.keys(); }
        }
        if (now - this.last > 500) this.last = now;
        if (was !== m.phase) this.keys();
        this.draw();
    }
    private keys() {
        const root = this.root;
        if (!root) return;
        const { phase, playing } = this.machine, go = root.querySelector<HTMLButtonElement>(".vc-claw-go")!, text = phase === "aim" ? "Drop!" : `Play: ${coins(PLAY_PRICE)}`;
        if (go.textContent !== text) go.textContent = text;
        go.setAttribute("aria-disabled", `${playing && phase !== "aim"}`);
        root.querySelector(".vc-pop-side")!.replaceChildren(big(coin(), 2), ` ${this.o.coins()}`);
    }
    /** you got or spent some somewhere else */
    refresh() { this.keys(); }

    private shelf() {
        const have = this.o.have(), root = this.root;
        if (!root) return;
        root.querySelector(".vc-claw-shelf")!.replaceChildren(...PLUSHIES.map((p, n) => {
            const many = have[n] ?? 0, b = button("", () => { this.picked = n; this.shelf(); root.querySelectorAll<HTMLElement>(".vc-claw-shelf button")[n].focus(); }, many ? `${p.name}${many > 1 ? `, you have ${many}` : ""}` : "Not yours yet");
            b.append(big(many ? plushArt(n) : shadow(n), 2));
            if (many > 1) b.append(Object.assign(document.createElement("small"), { textContent: `${many}` }));
            b.disabled = !many;
            b.title = many ? p.name : "???";
            b.setAttribute("aria-pressed", `${n === this.picked}`);
            return b;
        }));
        const n = this.picked, many = have[n] ?? 0, row = root.querySelector(".vc-claw-do")!;
        row.replaceChildren(...many ? [button("Hug it", () => this.o.hug(n), `Hug your ${PLUSHIES[n].name}`), ...many > 1 ? [button(`Sell one: ${coins(SELL_PRICE)}`, () => {
            const now = this.o.have();
            if ((now[n] ?? 0) < 2) return;
            now[n]--;
            this.o.save(now);
            this.o.earn(SELL_PRICE);
            this.shelf();
        })] : []] : [`${PLUSHIES.filter((_, k) => have[k]).length} of ${PLUSHIES.length} plushies`]);
    }

    private draw() {
        const g = this.screen!, m = this.machine;
        g.imageSmoothingEnabled = false;
        const box = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
        box("#2b2350", 0, 0, W, H);
        for (let x = 0; x < W; x += 12) box("#322960", x, 0, 6, H);
        box("#171222", 0, 6, W, 2);                       // the rail
        const toy = (what: number | "friend", x: number, y: number, turn = 0) => {
            const el = what === "friend" ? this.friend?.face : this.art[what];
            if (!el) return;
            g.save();
            g.translate(Math.round(x), Math.round(y));
            g.rotate(turn);
            g.drawImage(el, -Math.floor(el.width / 2), what === "friend" ? -9 : -Math.floor(el.height / 2));
            g.restore();
        };
        for (const t of m.toys) toy(t.n, t.x, t.y);
        const f = m.falling, x = m.x + m.swing, claw = this.claw[m.phase === "shut" && m.held === undefined || m.phase === "open" || m.phase === "off" || m.phase === "aim" || m.phase === "down" ? 0 : 1];
        if (f) toy(f.what, f.x, f.y, f.won ? 0 : f.speed / 4);
        if (m.held !== undefined) toy(m.held, x, m.y + 16, Math.sin(m.x / 5) * .12);
        // the cable goes from the rail to the claw, and it swings
        for (let y = 8; y < m.y; y++) box("#8a8f98", Math.round(m.x + m.swing * (y - 8) / Math.max(1, m.y - 8)), y, 1, 1);
        g.drawImage(claw, 0, claw.height - 11, claw.width, 11, Math.round(x - claw.width / 2), Math.round(m.y), claw.width, 11);
        box("#565b66", Math.round(m.x) - 4, 4, 9, 5);
        // the hole where they come out
        box("#120d1c", 26, 52, 2, H - 52); box("#d6487e", 0, 88, 26, 8); box("#120d1c", 0, 87, 26, 1); box("#ffe08a", 11, 90, 4, 2); box("#ffe08a", 12, 92, 2, 1);
        box("#120d1c", 28, FLOOR + 1, W, 1); box("#d6487e", 28, FLOOR + 2, W, 6);
        box("#ffffff18", 34, 10, 3, 60); box("#ffffff10", 39, 10, 1, 60);
        if (m.phase === "aim") { box("#120d1c", 30, 92, 86, 3); box(m.left < 120 ? "#ff4d6d" : "#ffe08a", 30, 92, Math.ceil(86 * m.left / TIME), 3); }
    }
}

const CSS = `
.vc-claw { width: 400px; }
.vc-claw-box { display: block; width: 360px; height: 288px; margin: 10px auto 0; box-shadow: 0 0 0 4px #120d1c, 0 0 0 6px #5a4a78; }
.vc-claw-keys { padding-top: 14px; }
.vc-claw-keys button { min-width: 52px; min-height: 40px; touch-action: none; }
.vc-claw .vc-claw-go { min-width: 180px; }
.vc-claw-go[aria-disabled=true] { opacity: .5; }
.vc-claw-shelf { display: grid; grid-template-columns: repeat(8, 1fr); gap: 4px; padding: 12px 10px 0; }
.vc-claw .vc-claw-shelf button { position: relative; display: grid; place-items: center; height: 42px; padding: 2px; margin: 0; background: #3a3052; }
.vc-claw .vc-claw-shelf button:disabled { opacity: 1; }
.vc-claw .vc-claw-shelf button[aria-pressed=true] { background: #d6487e; }
.vc-claw-shelf small { position: absolute; right: 3px; bottom: 1px; color: #fff; text-shadow: 1px 1px #000; }
.vc-claw-do { min-height: 46px; align-items: center; color: #cbbce6; }
`;
