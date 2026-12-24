/*
 * The words on the page stand up like buildings when you fly over it (fly.ts), and you have to fly around them.
 * It only looks at what's on your own screen, and nothing of it is kept or sent anywhere.
 */

/** a word on the page, in the page's own pixels */
export interface Word { text: string; x: number; y: number; w: number; h: number; font: string; colour: string; }
/** the same one, as a building in the world */
export interface Building { text: string; x: number; y: number; w: number; h: number; top: number; /** its corners in the picture */ from: number; to: number; /** when you flew into it */ hit?: number; }

const MOST = 9000, SEEN = 2500;
const hash = (n: number) => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 2 ** 32; };

/** every word you can see right now */
export function readWords(root: HTMLElement): Word[] {
    const words: Word[] = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let node = walk.nextNode(), n = 0; node && n < SEEN && words.length < SEEN; node = walk.nextNode()) {
        const parent = node.parentElement, text = node.nodeValue ?? "";
        if (!parent || !text.trim()) continue;
        range.selectNodeContents(node);
        const all = range.getBoundingClientRect();
        if (all.bottom < 0 || all.top > innerHeight || all.right < 0 || all.left > innerWidth || all.width < 4) continue;
        n++;
        const style = getComputedStyle(parent);
        if (style.visibility === "hidden" || +style.opacity < .1) continue;
        for (const m of text.matchAll(/\S+/g)) {
            range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
            const r = range.getBoundingClientRect();
            if (r.width < 4 || r.height < 6 || r.height > 120 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) continue;
            // is it really there, or scrolled away or behind something?
            const over = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            let up: Element | null = parent, near = !!over && parent.contains(over);
            for (let i = 0; i < 3 && up && !near; i++, up = up.parentElement) near = up === over;
            if (near) words.push({ text: m[0], x: r.left, y: r.top, w: r.width, h: r.height, font: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, colour: style.color });
        }
    }
    return words;
}

/** how high each one gets: most are low, one in five is a tower. Close to where you take off they stay low */
export function wordHeight(n: number, away: number, race: boolean) {
    if (race) return 8 + hash(n) * 12;   // (your friend has other words, so they can't be in the way)
    const high = hash(n + 77) < .2 ? 130 + hash(n) * 170 : 14 + hash(n) * 56;
    return Math.min(high, 60 + Math.max(0, away - 350) * .5);
}

/** some short ones stand upright, big, so you can read what you're about to fly into */
export const isSign = (n: number, letters: number, away: number, race: boolean) => !race && letters > 1 && letters < 9 && away > 500 && hash(n + 900) < .11;
const THICK = 16;

interface Rect { x: number; y: number; w: number; h: number; }
/** as few blocks as possible that together are the letters */
export function blocks(ink: (x: number, y: number) => boolean, w: number, h: number): Rect[] {
    const done: Rect[] = [];
    let open: Rect[] = [];
    for (let y = 0; y < h; y++) {
        const row: Rect[] = [];
        for (let x = 0; x < w; x++) {
            if (!ink(x, y)) continue;
            const from = x;
            while (x < w && ink(x, y)) x++;
            const same = open.find(o => o.x === from && o.w === x - from);
            if (same) { same.h++; row.push(same); } else row.push({ x: from, y, w: x - from, h: 1 });
        }
        done.push(...open.filter(o => !row.includes(o)));
        open = row;
    }
    return done.concat(open);
}

/** where the page lies, and how much bigger it is there */
export interface Place { x: number; y: number; scale: number; start: { x: number; y: number; }; race: boolean; }

export function city(words: Word[], place: Place) {
    const spots: number[] = [], colours: number[] = [], buildings: Building[] = [], canvas = document.createElement("canvas"), S = place.scale;
    canvas.width = 700; canvas.height = 130;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    let used = 0;
    // too many to do all of them: some from everywhere then
    if (g) for (const [n, word] of words.map((w, i) => [i, w] as const).sort((a, b) => hash(a[0] + 5) - hash(b[0] + 5))) {
        if (used > MOST) break;
        const w = Math.min(canvas.width, Math.ceil(word.w) + 2), h = Math.min(canvas.height, Math.ceil(word.h) + 2);
        g.clearRect(0, 0, canvas.width, canvas.height);
        g.font = word.font; g.fillStyle = "#dbdee1"; g.fillStyle = word.colour;
        const size = g.measureText(word.text), up = size.fontBoundingBoxAscent, down = size.fontBoundingBoxDescent;
        g.fillText(word.text, 0, (word.h - up - down) / 2 + up);
        const { data } = g.getImageData(0, 0, w, h);
        let best = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > data[best + 3]) best = i - 3;
        const full = data[best + 3];
        if (full < 40) continue;
        const colour = [data[best], data[best + 1], data[best + 2]], x = place.x + word.x * S, y = place.y + word.y * S, away = Math.hypot(x + word.w * S / 2 - place.start.x, y + word.h * S / 2 - place.start.y);
        const sign = isSign(n, word.text.length, away, place.race), big = sign ? (105 + hash(n + 3) * 60) / word.h : S, top = sign ? word.h * big : wordHeight(n, away, place.race);
        const box = sign ? { x: x + word.w * (S - big) / 2, y: y + word.h * S / 2 - THICK / 2, w: word.w * big, h: THICK } : { x, y, w: word.w * S, h: word.h * S }, from = spots.length / 3;
        const face = (a: number[], b: number[], c: number[], d: number[], light: number) => {
            spots.push(...a, ...b, ...c, ...a, ...c, ...d);
            for (let i = 0; i < 6; i++) colours.push(...colour.map(v => Math.round(v * light)), 255);
        };
        for (const r of blocks((px, py) => data[(py * w + px) * 4 + 3] > full * .45, w, h)) {
            if (sign) {
                const l = box.x + r.x * big, R = l + r.w * big, up = top - r.y * big, low = Math.max(0, up - r.h * big), b = box.y + THICK;
                used++;
                face([l, b, low], [R, b, low], [R, b, up], [l, b, up], 1);
                face([l, box.y, low], [R, box.y, low], [R, box.y, up], [l, box.y, up], .8);
                face([l, box.y, up], [R, box.y, up], [R, b, up], [l, b, up], .7);
                face([l, box.y, low], [l, b, low], [l, b, up], [l, box.y, up], .6);
                face([R, box.y, low], [R, b, low], [R, b, up], [R, box.y, up], .5);
                continue;
            }
            const l = x + r.x * S, t = y + r.y * S, R = l + r.w * S, b = t + r.h * S;
            used++;
            face([l, t, top], [R, t, top], [R, b, top], [l, b, top], 1);
            face([l, b, 0], [R, b, 0], [R, b, top], [l, b, top], .62);
            face([l, t, 0], [R, t, 0], [R, t, top], [l, t, top], .72);
            face([l, t, 0], [l, b, 0], [l, b, top], [l, t, top], .8);
            face([R, t, 0], [R, b, 0], [R, b, top], [R, t, top], .5);
        }
        if (spots.length / 3 > from) buildings.push({ text: word.text, ...box, top, from, to: spots.length / 3 });
    }
    return { spots: new Float32Array(spots), colours: new Uint8Array(colours), buildings };
}

/** the one you're flying into */
export const bonk = (all: Building[], p: { x: number; y: number; z: number; }) =>
    all.find(b => b.hit === undefined && p.z < b.top + 6 && p.x > b.x - 10 && p.x < b.x + b.w + 10 && p.y > b.y - 6 && p.y < b.y + b.h + 6);
/** the highest one around there */
export const highest = (all: Building[], x: number, y: number, around: number) =>
    all.reduce((z, b) => b.hit === undefined && x > b.x - around && x < b.x + b.w + around && y > b.y - around && y < b.y + b.h + around ? Math.max(z, b.top) : z, 0);
