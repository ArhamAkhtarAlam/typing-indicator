/*
 * You are a paper airplane. The page you're looking at tips over and becomes the ground, and you fly over it in first person.
 * Around it there are hills and mountains (terrain.ts).
 * On Discord's desktop app that's a picture of the page, taken when you take off: a flat picture is a lot less work to draw than all of Discord.
 * Without a picture it's the real page (one CSS transform on it). Either way everything is put back exactly how it was when you land.
 * Like cats.ts: no Discord or Vencord code in here.
 */

import { pixelate, PIXEL_CSS } from "./pixel";
import { heightAt, Land, Terrain } from "./terrain";
import { bonk, Building, city, highest, readWords } from "./words";
import { picture } from "./things";

/** how much bigger the page is as ground, and how much land there is on every side of it */
export const GROUND = 2.2, LAND = 1500;
const INTRO = 1.6, OUTRO = .7, RING = 74, AHEAD = 3, TOP = 620;

export interface Plane { x: number; y: number; z: number; /** 0 = to the top of the page, in radians, to the right */ way: number; /** nose up */ pitch: number; roll: number; speed: number; }
export interface Ring { x: number; y: number; z: number; way: number; }
/** where you steer: -1 to 1. right, and up */
export interface Steer { x: number; y: number; }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** one little bit of flying. Going down makes you faster, going up slower, and it always sinks a bit: it's only paper. rings: how many you already have, every one makes you sink faster */
export function glide(p: Plane, steer: Steer, dt: number, w: number, h: number, rings = 0): Plane {
    const roll = p.roll + (steer.x * .7 - p.roll) * Math.min(1, dt * 4);
    let way = p.way + roll * 1.7 * dt;
    // too far out, the wind turns you around
    const out = Math.max(-p.x, p.x - w, -p.y, p.y - h) + 100;
    if (out > 0) way += near(Math.atan2(w / 2 - p.x, -(h / 2 - p.y)) - p.way) * Math.min(1, out / 300) * 2.2 * dt;
    const stall = clamp((200 - p.speed) / 80, 0, 1), aim = steer.y * .5 * (1 - stall) - .45 * stall - (p.z > TOP - 60 ? .3 : 0);
    const pitch = p.pitch + (aim - p.pitch) * Math.min(1, dt * 3);
    const speed = clamp(p.speed + (-Math.sin(pitch) * 420 - (p.speed - 260) * .12) * dt, 110, 620);
    return {
        x: p.x + Math.sin(way) * Math.cos(pitch) * speed * dt, y: p.y - Math.cos(way) * Math.cos(pitch) * speed * dt,
        z: Math.min(TOP, p.z + (Math.sin(pitch) * speed - 16 - rings * 1.5) * dt), way, pitch, roll, speed,
    };
}

/** the next one: somewhere ahead of the last one, never outside the page */
export function nextRing(from: { x: number; y: number; z: number; way: number; }, w: number, h: number, random = Math.random): Ring {
    const edge = 220;
    let way = from.way + (random() - .5) * 1.3;
    for (let n = 0; n < 24; n++) {
        const x = from.x + Math.sin(way) * 620, y = from.y - Math.cos(way) * 620;
        if (x > edge && x < w - edge && y > edge && y < h - edge) break;
        way += (n % 2 ? -1 : 1) * (n + 1) * .3;
    }
    return { x: clamp(from.x + Math.sin(way) * 620, edge, w - edge), y: clamp(from.y - Math.cos(way) * 620, edge, h - edge), z: clamp(from.z + (random() - .5) * 170, 110, 330), way };
}
/** not inside a hill, and not behind one either */
export function aboveLand(ring: Ring, land: Land, words: (x: number, y: number) => number = () => 0): Ring {
    const side = [-1, 0, 1].flatMap(a => [0, -150, -300].map(b => heightAt(land, ring.x + Math.cos(ring.way) * RING * a + Math.sin(ring.way) * b, ring.y + Math.sin(ring.way) * RING * a - Math.cos(ring.way) * b)));
    return { ...ring, z: Math.max(ring.z, Math.max(...side, words(ring.x, ring.y)) + 100) };
}
/** in a race you bounce off the ground, and that costs speed. A hill only lifts you over it: a friend with an older version doesn't have any */
export const bounce = (p: Plane, low: number): Plane => p.z >= low + 24 ? p : low > 0 ? { ...p, z: low + 24, pitch: Math.max(p.pitch, .05) } : { ...p, z: 24, pitch: .35, speed: Math.max(170, p.speed * .6) };
/** did you go through it, or past it, since the last time? */
export function passed(ring: Ring, a: Plane, b: Plane): "through" | "past" | undefined {
    const along = (p: Plane) => (p.x - ring.x) * Math.sin(ring.way) - (p.y - ring.y) * Math.cos(ring.way), from = along(a), to = along(b);
    if (from < 0 === to < 0) return along(b) > 260 ? "past" : undefined;
    const t = from / (from - to), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
    if (Math.hypot(x - ring.x, y - ring.y, z - ring.z) < RING + 14) return "through";
    return from < 0 ? "past" : undefined;
}
/** the CSS for looking at the ground from up there. scale: how big the ground is */
export const view = (p: Pick<Plane, "x" | "y" | "z" | "way" | "roll">, down: number, w: number, h: number, eye: number, scale: number) =>
    `translate(${w / 2}px, ${h / 2}px) perspective(${eye}px) translateZ(${eye}px) rotateZ(${(-p.roll).toFixed(4)}rad) rotateX(${(Math.PI / 2 - down).toFixed(4)}rad) rotateZ(${(-p.way).toFixed(4)}rad) translate3d(${(-p.x).toFixed(2)}px, ${(-p.y).toFixed(2)}px, ${(-p.z).toFixed(2)}px)${scale === 1 ? "" : ` scale(${scale})`}`;

// ---------- a race ----------
/** a race is over the same field for everyone, however big their Discord is. The page lies in the middle of it */
export const FIELD = { w: 4200, h: 2800 }, RINGS = 15, MISSED = 20, FLY_LONGEST = 1200;   // (tenths of a second)
const COUNT = 3.2;
/** the same rings for both, from the game's code */
export function raceCourse(seed: string) {
    let n = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;
    const random = () => (n = n * 16807 % 2147483647) / 2147483647, rings: Ring[] = [];
    while (rings.length < RINGS) rings.push(nextRing(rings.at(-1) ?? { x: FIELD.w / 2, y: FIELD.h * .85, z: 200, way: 0 }, FIELD.w, FIELD.h, random));
    return rings;
}
export interface Spot { x: number; y: number; z: number; way: number; rings: number; }
const two = (v: number) => clamp(Math.round(v), 0, 1295).toString(36).padStart(2, "0"), one = (v: number) => clamp(Math.round(v), 0, 35).toString(36);
/** where you are, in 7 letters */
export const spotSeed = (p: Spot) => `${two((p.x + 600) / 5)}${two((p.y + 600) / 5)}${one(p.z / 18)}${one((near(p.way) + Math.PI) / Math.PI / 2 * 35)}${one(p.rings)}`;
export function readFlySpot(text: string): Spot | undefined {
    if (!/^[0-9a-z]{7}$/.test(text)) return undefined;
    const n = (from: number, to: number) => parseInt(text.slice(from, to), 36);
    return { x: n(0, 2) * 5 - 600, y: n(2, 4) * 5 - 600, z: n(4, 5) * 18, way: n(5, 6) / 35 * Math.PI * 2 - Math.PI, rings: Math.min(n(6, 7), RINGS) };
}
export interface Race {
    course: Ring[]; side: 1 | -1; name: string;
    /** the last thing you heard from the other one */
    other(): (Spot & { at: number; }) | undefined;
    /** where you are now */
    tell(spot: Spot): void;
    /** once, when you're through the last ring or stopped. FLY_LONGEST = didn't make it */
    done(tenths: number): void;
}

interface Options {
    /** what tips over: the whole app, and the animals on top of it */
    ground(): (HTMLElement | null | undefined)[];
    /** rings: how many you got. Back: what to say about it */
    landed(rings: number): string;
    best(): number;
    /** a picture of everything you see now. It's only used while you fly. Nothing back = then with the real page */
    photo?(): Promise<ImageBitmap | undefined>;
}
/** longer than this and you leave without the picture */
const SMILE = 900;

export class Flight {
    private root?: HTMLElement;
    private style = document.createElement("style");
    private sky?: HTMLElement;
    private world?: HTMLElement;
    private terrain?: Terrain;
    private ground: { el: HTMLElement; before: string | null; }[] = [];
    private was?: HTMLElement;   // what you were typing in
    private frame = 0;
    private timer = 0;
    private keys = new Set<string>();
    private mouse: Steer = { x: 0, y: 0 };
    private rings: { ring: Ring; el: HTMLElement; }[] = [];
    private race?: Race;
    private photo?: HTMLCanvasElement;
    private waiting?: object;   // for the picture

    constructor(private o: Options) { this.style.textContent = PIXEL_CSS + CSS; }

    get flying() { return !!this.root || !!this.waiting; }

    /** what's on the page. Before anything lies over it */
    private words() {
        const [page] = this.o.ground();
        try { return page ? readWords(page) : []; } catch { return []; }   // (then without them)
    }

    /** alone until you land, or a race */
    start(race?: Race) {
        if (this.flying) return;
        this.race = race;
        if (!this.o.photo) return this.takeOff(race);
        const turn = this.waiting = {};
        let late = 0;
        const go = (picture?: ImageBitmap) => {
            clearTimeout(late);
            if (this.waiting !== turn) return picture?.close();   // (stopped already, or left without it)
            this.waiting = undefined;
            try { this.takeOff(race, picture); } catch (e) { this.stop(); throw e; } finally { picture?.close(); }
        };
        late = window.setTimeout(go, SMILE);
        // what you clicked on to get here is gone two pictures later
        requestAnimationFrame(() => requestAnimationFrame(() => { this.waiting === turn && this.o.photo!().then(go, () => go()); }));
    }

    private takeOff(race?: Race, picture?: ImageBitmap) {
        const text = this.words();
        document.head.append(this.style);
        this.was = document.activeElement as HTMLElement | null ?? undefined;
        const el = this.root = document.createElement("div"), hud = document.createElement("div"), nose = paperNose(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.className = "vc-px vc-fly";
        el.tabIndex = -1;
        el.setAttribute("role", "application");
        el.setAttribute("aria-label", "Paper airplane. Steer with the mouse or the arrow keys, Escape to stop");
        hud.className = "vc-fly-hud";
        hud.setAttribute("role", "status");
        el.append(hud, nose);
        this.world = document.createElement("div");
        this.world.className = "vc-fly-world";
        this.ground = this.o.ground().filter((e): e is HTMLElement => !!e).map(el => ({ el, before: el.getAttribute("style") }));
        const W = innerWidth, H = innerHeight, S = race ? Math.min(GROUND, FIELD.w * .5 / W, FIELD.h * .5 / H) : GROUND, w = race ? FIELD.w : W * S + LAND * 2, h = race ? FIELD.h : H * S + LAND * 2, off = { x: (w - W * S) / 2, y: (h - H * S) / 2 };
        const land: Land = { w, h, page: { ...off, w: W * S, h: H * S }, ...race && { free: [{ x: w / 2, y: h * .85, z: 200 }, ...race.course], flat: { x: FIELD.w / 4, y: FIELD.h / 4, w: FIELD.w / 2, h: FIELD.h / 2 } } }, terrain = this.terrain = Terrain.make(land), floor = (x: number, y: number) => terrain ? heightAt(land, x, y) : 0;
        if (terrain) document.body.append(terrain.el);
        else {   // (no WebGL: only the page, and a flat sky behind it)
            this.sky = document.createElement("div");
            this.sky.className = "vc-fly-sky";
            document.body.prepend(this.sky);
        }
        // (another shape: the window changed in the meantime)
        const photo = this.photo = picture && Math.abs(picture.width / picture.height / (W / H) - 1) < .02 ? document.createElement("canvas") : undefined;
        if (photo) {
            photo.width = picture!.width; photo.height = picture!.height;
            photo.getContext("2d")!.drawImage(picture!, 0, 0);
            photo.className = "vc-fly-photo";
            document.body.append(photo);
        }
        document.body.append(this.world, el);
        pixelate(hud);
        el.focus();

        const eye = H * .75, top = { x: w / 2, y: h / 2, z: eye * S, way: 0, roll: 0 };
        for (const g of this.ground) Object.assign(g.el.style, photo ? { opacity: "0", visibility: "hidden", pointerEvents: "none" } : { transformOrigin: "0 0", willChange: "transform", pointerEvents: "none" });
        const page = photo ? [photo] : this.ground.map(g => g.el);
        let slow = 0, frames = 0, less = 0, before = 0, usual = 0;
        const first: number[] = [];
        let p: Plane = { x: w / 2 + (race ? race.side * 60 : 0), y: race ? h * .85 : off.y + H * S * .95, z: 230, way: 0, pitch: 0, roll: 0, speed: 260 }, last = performance.now(), t = 0, rings = 0, over = 0, missed = 0, oops = 0, said = "", ending: Plane & { down: number; } | undefined;
        this.mouse = { x: 0, y: 0 };
        const say = (text: string) => { if (text !== said) hud.textContent = said = text; };
        const course = [...race?.course ?? []], total = course.length;
        const add = () => this.addRing(race ? course.shift()! : aboveLand(nextRing(this.rings.at(-1)?.ring ?? { ...p, z: 200 }, w, h), land, (x, y) => highest(buildings, x, y, 90)), !!race && !course.length);
        const rival = race && this.rival(race.name);
        let there: Spot | undefined;
        const draw = (at: Parameters<typeof view>[0], down: number) => {
            if (!terrain || terrain.page) for (const g of page) g.style.transform = view({ ...at, x: at.x - off.x, y: at.y - off.y }, down, W, H, eye, S);
            this.world!.style.transform = view(at, down, W, H, eye, 1);
            terrain?.draw(at, down, eye);
            // the horizon goes along with it
            if (this.sky) this.sky.style.transform = `translate(${W / 2}px, ${H / 2}px) rotate(${(-at.roll).toFixed(4)}rad) translateY(${(-eye * Math.tan(clamp(down, -1.4, 1.4))).toFixed(1)}px)`;
        };
        let buildings: Building[] = [], falling: Building[] = [], bonked: Building | undefined;
        if (terrain && text.length) { const made = city(text, { ...off, scale: S, start: p, race: !!race }); terrain.build(made.spots, made.colours); buildings = made.buildings; }
        const showPage = (on: boolean) => { terrain!.page = on; for (const g of page) g.style.visibility = on ? "" : "hidden"; };
        const mix = (a: number, b: number, k: number) => a + (b - a) * k, soft = (k: number) => k * k * (3 - 2 * k);
        const LEVEL = .22;   // (looking a bit down, or you'd only see the sky)
        const step = (now: number) => {
            if (!this.root) return;
            this.frame = requestAnimationFrame(step);
            // alone, a slow computer flies in slow motion. In a race everyone's clock is the same: it flies further between two pictures instead
            const since = Math.max(0, (now - last) / 1000), times = race ? clamp(Math.ceil(since / .05), 1, 40) : 1, dt = Math.min(.05, since / times);
            last = now;
            t += dt * times;
            // how fast this screen is when nothing moves yet (on battery it's often only half)
            if (first.length < 8) { first.push(since); return; }
            usual ||= first.slice(2).sort((a, b) => a - b)[3];
            // this computer can't keep up: bigger pixels first, then without the page. If that doesn't help you get it back
            if (terrain && t > INTRO && !over && less < 3 && ++frames > 5) {   // (the first few don't count)
                slow += since;
                if (frames >= 50) {
                    const took = slow / 45;
                    if (less === 0 && took > Math.max(.022, usual * 1.35)) { less = 1; terrain.size(180); }
                    else if (less === 1 && took > Math.max(.028, usual * 1.6)) { less = 2; before = took; showPage(false); }
                    else if (less === 2) { less = 3; if (took > before * .8) showPage(true); }
                    frames = slow = 0;
                }
            }
            if (W !== innerWidth || H !== innerHeight) return this.stop();   // (everything is somewhere else now)
            if (rival) {
                // you only hear where they are now and then: in between it flies on by itself, and moves over smoothly
                const heard = race!.other();
                if (heard) {
                    const late = Math.min(1.2, (Date.now() - heard.at) / 1000) * (heard.rings < total ? 300 : 0), x = heard.x + Math.sin(heard.way) * late, y = heard.y - Math.cos(heard.way) * late, k = Math.min(1, dt * times * 3);
                    there = there ? { ...heard, x: mix(there.x, x, k), y: mix(there.y, y, k), z: mix(there.z, heard.z, k) } : { ...heard, x, y };
                } else there ??= { x: w / 2 - race!.side * 60, y: h * .85, z: 230, way: 0, rings: 0 };
                rival.style.transform = `translate3d(${there.x}px, ${there.y}px, ${there.z}px) rotateZ(${p.way}rad) rotateX(-90deg) translate(-50%, -50%)`;
                rival.style.opacity = Math.hypot(there.x - p.x, there.y - p.y) < 110 ? "0" : "1";   // (or you'd see nothing but them)
            }
            if (race && t >= INTRO && t < COUNT) { while (this.rings.length < AHEAD && course.length) add(); say(t < COUNT - .8 ? "2" : "1"); return draw(p, LEVEL); }
            if (t < INTRO) {
                // from how it always looks, down to just above it
                const k = soft(t / INTRO);
                if (terrain) terrain.grown = k;
                say(race ? `3 - Go through all ${total} rings! Missing one costs ${MISSED / 10} seconds` : calm ? "This moves a lot. Escape stops it" : "Steer with your mouse. Fly through the rings!");
                return draw({ x: mix(top.x, p.x, k), y: mix(top.y, p.y, k), z: mix(top.z, p.z, k), way: 0, roll: 0 }, mix(Math.PI / 2, LEVEL, k));
            }
            if (ending) {
                const k = soft(clamp((t - over) / OUTRO, 0, 1));
                if (k >= 1) return this.stop();
                if (terrain) terrain.grown = 1 - k;
                return draw({ x: mix(ending.x, top.x, k), y: mix(ending.y, top.y, k), z: mix(ending.z, top.z, k), way: mix(near(ending.way), 0, k), roll: mix(ending.roll, 0, k) }, mix(ending.down, Math.PI / 2, k));
            }
            if (over) {   // you landed: read it, then back
                if (t > over + 2.2) { ending = { ...p, down: LEVEL - p.pitch }; over = t; if (terrain) showPage(true); }
                return;
            }
            const key = (a: string, b: string) => +(this.keys.has(a) || this.keys.has(b)), kx = key("ArrowRight", "d") - key("ArrowLeft", "a"), ky = key("ArrowUp", "w") - key("ArrowDown", "s");
            for (let n = 0; n < times; n++) {
                while (this.rings.length < AHEAD && (!race || course.length)) add();
                const before = p;
                p = glide(p, { x: kx || this.mouse.x, y: ky || this.mouse.y }, dt, w, h, race ? 0 : rings);
                if (!this.rings.length) break;
                if (!race) {
                    const b = bonk(buildings, p);
                    if (b) { b.hit = t; bonked = b; falling.push(b); p = { ...p, speed: Math.max(150, p.speed * .6), pitch: p.pitch * .3 }; }
                }
                const got = passed(this.rings[0].ring, before, p);
                if (got) {
                    this.rings.shift()!.el.remove();
                    if (got === "through") {
                        rings++;
                        p = { ...p, speed: Math.min(620, p.speed + 130), z: Math.min(TOP, p.z + 12) };
                        el.classList.remove("vc-fly-yay");
                        void el.offsetWidth;
                        el.classList.add("vc-fly-yay");
                    }
                    else if (race) { missed++; oops = t; }
                    this.rings[0]?.el.classList.add("vc-fly-next");
                }
                const low = floor(p.x, p.y);
                if (race) p = bounce(p, low);
            }
            const low = floor(p.x, p.y);
            p.z = Math.max(p.z, low + 14);
            // the one you flew into goes flat, like you jumped on it
            falling = falling.filter(b => { const k = clamp((t - b.hit!) / .22, 0, 1); terrain?.squash(b.from, b.to, 1 - k * .97); return k < 1; });
            if (bonked && t > bonked.hit! + 1.4) bonked = undefined;
            draw(calm ? { ...p, roll: 0 } : p, LEVEL - p.pitch);
            nose.style.transform = `translateX(-50%) translateY(${Math.round(p.pitch * -40)}px) rotate(${(p.roll * 14).toFixed(1)}deg)`;
            if (race) {
                const time = Math.round((t - COUNT) * 10) + missed * MISSED, gone = rings + missed;
                race.tell({ x: p.x, y: p.y, z: p.z, way: p.way, rings: gone });
                if (gone >= total || time >= FLY_LONGEST) {
                    over = t;
                    el.classList.add("vc-fly-down");
                    this.race = undefined;
                    race.done(Math.min(time, FLY_LONGEST));
                    return say(time < FLY_LONGEST ? `Finished! ${(time / 10).toFixed(1)} seconds${missed ? `, you missed ${missed}` : ""}` : "Out of time!");
                }
                return say(`Ring ${gone + 1} of ${total}   ${(time / 10).toFixed(1)} s   ${race.name}: ${there!.rings >= total ? "finished!" : `ring ${there!.rings + 1}`}${oops && t - oops < 1.5 ? `   Missed one! +${MISSED / 10} s` : ""}`);
            }
            if (p.z <= low + 14) {
                over = t;
                el.classList.add("vc-fly-down");
                return say(this.o.landed(rings));
            }
            say(bonked ? `Bonk! You flattened "${bonked.text.length > 18 ? `${bonked.text.slice(0, 17)}...` : bonked.text}"` : `Rings: ${rings}   Best: ${Math.max(rings, this.o.best())}   Esc to stop${p.z < low + 70 ? "   Too low! Go through a ring" : ""}`);
        };
        // nothing you press or click goes to the chat while you fly
        window.addEventListener("keydown", this.onKey, true);
        window.addEventListener("keyup", this.onKey, true);
        window.addEventListener("blur", this.onBlur);
        el.addEventListener("pointermove", e => { this.mouse = { x: clamp((e.clientX / W - .5) * 2.4, -1, 1), y: clamp((.5 - e.clientY / H) * 2.4, -1, 1) }; });
        this.frame = requestAnimationFrame(now => { last = now; step(now); });
        // (if the page is too busy to draw, or hidden, it still stops in the end)
        this.timer = window.setInterval(() => { if (document.hidden) this.stop(); }, 1000);
    }

    /** the other one's airplane, from behind, with their name */
    private rival(name: string) {
        const el = document.createElement("div"), tag = document.createElement("span"), art = picture(["..........##..........", ".........#oo#.........", "......####oo####......", "...###wwwwoowwww###...", "###wwwwwwwoowwwwwww###", "##########gg##########", ".........#gg#.........", "..........##.........."]);
        el.className = "vc-px vc-fly-rival";
        tag.textContent = name;
        el.append(tag, art);
        this.world!.append(el);
        return el;
    }

    /** last: the finish */
    private addRing(ring: Ring, last = false) {
        const el = document.createElement("canvas"), g = el.getContext("2d")!, n = 26;
        el.width = el.height = n;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            const d = Math.hypot(x - n / 2 + .5, y - n / 2 + .5);
            if (d > n / 2 || d < n / 2 - 5) continue;
            g.fillStyle = d > n / 2 - 1 || d < n / 2 - 4 ? "#120d1c" : last ? (x >> 1) + (y >> 1) & 1 ? "#ffffff" : "#d6487e" : x + y < n * .8 ? "#fff3b0" : "#ffd23f";
            g.fillRect(x, y, 1, 1);
        }
        el.className = this.rings.length ? "vc-fly-ring" : "vc-fly-ring vc-fly-next";
        el.style.width = el.style.height = `${RING * 2}px`;
        el.style.transform = `translate3d(${ring.x - RING}px, ${ring.y - RING}px, ${ring.z}px) rotateZ(${ring.way}rad) rotateX(-90deg)`;
        this.world!.append(el);
        this.rings.push({ ring, el });
    }

    private onKey = (e: KeyboardEvent) => {
        e.stopImmediatePropagation();
        if (!e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault();
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (e.type === "keyup") this.keys.delete(key);
        else if (key === "Escape") this.stop();
        else this.keys.add(key);
    };
    private onBlur = () => this.keys.clear();

    /** puts everything back. Also fine when you aren't flying */
    stop() {
        if (this.waiting) {
            this.waiting = undefined;
            const { race } = this;
            this.race = undefined;
            return race?.done(FLY_LONGEST);
        }
        if (!this.root) return;
        cancelAnimationFrame(this.frame);
        clearInterval(this.timer);
        window.removeEventListener("keydown", this.onKey, true);
        window.removeEventListener("keyup", this.onKey, true);
        window.removeEventListener("blur", this.onBlur);
        for (const { el, before } of this.ground) before === null ? el.removeAttribute("style") : el.setAttribute("style", before);
        this.ground = [];
        this.rings = [];
        this.keys.clear();
        this.root.remove(); this.world?.remove(); this.sky?.remove(); this.terrain?.remove(); this.photo?.remove(); this.style.remove();
        this.root = this.world = this.sky = this.terrain = this.photo = undefined;
        this.was?.focus?.({ preventScroll: true });
        this.was = undefined;
        const { race } = this;
        this.race = undefined;
        race?.done(FLY_LONGEST);   // (you stopped in the middle of it)
    }
}

/** the front of your own airplane, seen from where you'd sit */
function paperNose() {
    const el = document.createElement("canvas"), w = 150, h = 46, g = el.getContext("2d")!;
    el.width = w; el.height = h;
    el.className = "vc-fly-nose";
    const m = w / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = Math.abs(x + .5 - m), wing = 1 + y * 1.6, fold = y * .34;
        if (dx > wing) continue;
        g.fillStyle = dx > wing - 1.8 || Math.abs(dx - fold) < .8 && y > 3 ? "#120d1c" : dx < 1 ? "#8f96a8" : dx < fold ? (x < m ? "#c5cad8" : "#aeb5c6") : x < m ? "#ffffff" : "#e6e9f1";
        g.fillRect(x, y, 1, 1);
    }
    // lines, like it's from a notebook
    for (let y = 10; y < h; y += 7) for (let x = 0; x < w; x++) { const dx = Math.abs(x + .5 - m); if (dx > y * .34 + 2 && dx < y * 1.6 - 1.5) { g.fillStyle = "#a9c8ff"; g.fillRect(x, y, 1, 1); } }
    return el;
}

const CSS = `
.vc-fly { position: fixed; inset: 0; z-index: 10002; overflow: hidden; outline: none; cursor: crosshair; user-select: none; touch-action: none; }
.vc-fly-hud { position: absolute; left: 50%; top: 40px; transform: translateX(-50%); padding: 8px 14px; background: #2a2438; color: #fff6fb; white-space: pre-wrap; text-align: center; box-shadow: 0 -4px #120d1c, 0 4px #120d1c, -4px 0 #120d1c, 4px 0 #120d1c; }
.vc-fly-down .vc-fly-hud { top: 40%; font-size: 30px; padding: 16px 24px; }
.vc-fly-nose { position: absolute; left: 50%; bottom: -26px; width: 600px; height: 184px; transform: translateX(-50%); transform-origin: 50% 100%; image-rendering: pixelated; pointer-events: none; }
.vc-fly-yay .vc-fly-hud { animation: vc-fly-yay .4s steps(4); }
@keyframes vc-fly-yay { from { background: #d6487e; color: #ffe08a; } }
.vc-fly-sky { position: fixed; left: -150vmax; top: -300vmax; width: 300vmax; height: 600vmax; z-index: -1; pointer-events: none; will-change: transform; background: linear-gradient(#5fa8e8 0 calc(50% - 45vh), #7cbcf0 0 calc(50% - 26vh), #9dd0f7 0 calc(50% - 11vh), #c4e4fb 0 50%, #86b98a 0); }
.vc-fly-photo { position: fixed; left: 0; top: 0; width: 100vw; height: 100vh; z-index: 9998; transform-origin: 0 0; will-change: transform; pointer-events: none; }
.vc-fly-land { position: fixed; left: 0; top: 0; width: 100vw; height: 100vh; z-index: 9999; image-rendering: pixelated; pointer-events: none; }
.vc-fly-world { position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 9999; transform-style: preserve-3d; transform-origin: 0 0; pointer-events: none; }
.vc-fly-ring { position: absolute; left: 0; top: 0; image-rendering: pixelated; opacity: .55; }
.vc-fly-ring.vc-fly-next { opacity: 1; }
.vc-fly-rival { position: absolute; left: 0; top: 0; text-align: center; transform-origin: 0 0; }
.vc-fly-rival canvas { display: block; width: 110px; margin: 4px auto 0; image-rendering: pixelated; }
.vc-fly-rival span { padding: 1px 6px; background: #120d1ccc; color: #fff; white-space: nowrap; }
`;
