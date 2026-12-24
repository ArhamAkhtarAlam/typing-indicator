/*
 * What's around Discord when you fly over it: hills, mountains, lakes and trees, in winter with snow.
 * Drawn with WebGL at a low resolution, so it looks like pixel art and is quick on a slow computer too.
 * The page itself isn't in here. It lies in a hole in the middle, and shines through from behind.
 */

interface Box { x: number; y: number; w: number; h: number; }
/** how far outside it */
const away = (b: Box, x: number, y: number) => Math.hypot(Math.max(b.x - x, x - b.x - b.w, 0), Math.max(b.y - y, y - b.y - b.h, 0));
/** where the page lies, and how big it all is */
export interface Land { w: number; h: number; page: Box; /** no hills in here, if that's more than the page (a race: the same for everyone, however big their Discord is) */ flat?: Box; /** the way you fly in a race, from ring to ring: a valley, so nothing is in it */ free?: { x: number; y: number; z: number; }[]; }
export interface Eye { x: number; y: number; z: number; way: number; roll: number; }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const soft = (k: number) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hash = (x: number, y: number) => { const n = Math.imul(Math.imul(x, 374761393) + Math.imul(y, 668265263) ^ 0x5bd1e995, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2 ** 32; };
function noise(x: number, y: number) {
    const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

/** the highest hill you can fly to. Past the edge, where the wind turns you around, the mountains are a lot higher */
export const HILL = 210;
/** how high the ground is there. Discord itself is flat */
export function heightAt(l: Land, x: number, y: number) {
    const from = away(l.flat ?? l.page, x, y);
    if (from <= 0) return 0;
    const n = noise(x / 520, y / 520) * .7 + noise(x / 190 + 40, y / 190) * .3, out = Math.max(-x, x - l.w, -y, y - l.h);
    let z = Math.max(0, (n - .34) / .5) ** 1.35 * HILL;
    // a wall of mountains all around
    if (out > -100) z += soft((out + 100) / 1300) * (420 + 620 * noise(x / 330 + 9, y / 330 + 70));
    z = Math.min(z, HILL + Math.max(0, out + 100)) * soft(from / 420);
    l.free?.forEach((f, i, all) => {
        const b = all[i + 1] ?? f, dx = b.x - f.x, dy = b.y - f.y, k = clamp(((x - f.x) * dx + (y - f.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        z = Math.min(z, Math.max(0, Math.min(f.z, b.z) - 112) * .6 + Math.max(0, Math.hypot(x - f.x - dx * k, y - f.y - dy * k) - 260) * .7);
    });
    return z;
}

/** the matrix that puts a spot in the world on the screen, exactly like the CSS in fly.ts does with the page */
export function lens(p: Eye, down: number, w: number, h: number, eye: number) {
    const a = Math.PI / 2 - down, ca = Math.cos(a), sa = Math.sin(a), cw = Math.cos(-p.way), sw = Math.sin(-p.way), cr = Math.cos(-p.roll), sr = Math.sin(-p.roll);
    // turned to where you look, then tipped over, then the roll
    const X = [cw, -sw, 0], Y = [sw * ca, cw * ca, -sa], Z = [sw * sa, cw * sa, ca];
    const right = X.map((v, i) => v * cr - Y[i] * sr), below = X.map((v, i) => v * sr + Y[i] * cr), back = Z;
    const near = 6, far = 9000, fx = 2 * eye / w, fy = -2 * eye / h, A = (far + near) / (far - near), B = -2 * far * near / (far - near);
    const rows = [right.map(v => v * fx), below.map(v => v * fy), back.map(v => -v * A), back.map(v => -v)];
    const move = rows.map((r, i) => -(r[0] * p.x + r[1] * p.y + r[2] * p.z) + (i === 2 ? B : 0));
    return { matrix: new Float32Array([0, 1, 2].flatMap(c => rows.map(r => r[c])).concat(move)), right, below, back };
}

type Colour = [number, number, number];
const hex = (c: string): Colour => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as Colour;
export const isWinter = (now = new Date()) => now.getMonth() === 11 || now.getMonth() < 2;
const PALETTE = {
    winter: { low: "#dfeaf6", grass: "#f2f7fd", rock: "#8d95ab", top: "#ffffff", water: "#8fc4e8", tree: "#3f7f5c", tip: "#e8f3fb" },
    summer: { low: "#8ccf6a", grass: "#6fb558", rock: "#8f8a80", top: "#f4f8ff", water: "#4a9fe0", tree: "#2f7d46", tip: "#4e9a4c" },
};
const CELL = 110, AROUND = 3300, SUN = [-.45, -.4, .8];

/** the triangles: x, y, z and a colour for each corner. Only made once, when you take off */
export function landscape(l: Land, winter: boolean) {
    const c = Object.fromEntries(Object.entries(PALETTE[winter ? "winter" : "summer"]).map(([k, v]) => [k, hex(v)])) as Record<keyof typeof PALETTE.winter, Colour>;
    // (the lines go exactly along the page, so nothing hangs over it)
    const lines = (size: number, a: number, b: number) => {
        const part = (from: number, to: number) => { const n = Math.max(1, Math.round((to - from) / CELL)); return Array.from({ length: n }, (_, i) => from + (to - from) * i / n); };
        return [...part(-AROUND, a), ...part(a, b), ...part(b, size + AROUND), size + AROUND];
    };
    const xs = lines(l.w, l.page.x, l.page.x + l.page.w), ys = lines(l.h, l.page.y, l.page.y + l.page.h), W = xs.length, z = new Float32Array(W * ys.length);
    ys.forEach((y, j) => xs.forEach((x, i) => { z[j * W + i] = heightAt(l, x, y); }));
    const spots: number[] = [], colours: number[] = [];
    const face = (p: number[], base: Colour, light = 1) => { spots.push(...p); for (let n = 0; n < 3; n++) colours.push(...base.map(v => clamp(Math.round(v * light), 0, 255)), 255); };
    const lit = (p: number[]) => {
        const [a, b, d, e, f, g] = [p[3] - p[0], p[4] - p[1], p[5] - p[2], p[6] - p[0], p[7] - p[1], p[8] - p[2]], n = [b * g - d * f, d * e - a * g, a * f - b * e], long = Math.hypot(...n) * Math.sign(n[2]) || 1;
        return { up: n[2] / long, light: Math.round((.62 + .42 * (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / long) * 14) / 14 };
    };
    for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < W; i++) {
        if (xs[i] >= l.page.x && xs[i + 1] <= l.page.x + l.page.w && ys[j] >= l.page.y && ys[j + 1] <= l.page.y + l.page.h) continue;   // here it's Discord
        const at = (a: number, b: number) => [xs[i + a], ys[j + b], z[(j + b) * W + i + a]], odd = i + j & 1;
        for (const p of odd ? [[...at(0, 0), ...at(1, 0), ...at(0, 1)], [...at(1, 0), ...at(1, 1), ...at(0, 1)]] : [[...at(0, 0), ...at(1, 0), ...at(1, 1)], [...at(0, 0), ...at(1, 1), ...at(0, 1)]]) {
            const { up, light } = lit(p), high = (p[2] + p[5] + p[8]) / 3, mid = [(p[0] + p[3] + p[6]) / 3, (p[1] + p[4] + p[7]) / 3];
            const wet = high < .01 && away(l.flat ?? l.page, mid[0], mid[1]) > 130;
            const base = wet ? c.water : high > 400 && up > .5 ? c.top : up < .8 ? c.rock : high < 40 ? c.low : c.grass, spread = .97 + hash(i * 2 + odd, j) * .06;
            face(p, base, wet ? spread : light * spread);
        }
    }
    // trees: little cones, where it isn't too steep, too high or wet
    let trees = 0;
    for (let n = 0; n < 5200 && trees < 900; n++) {
        const x = -900 + hash(n, 1) * (l.w + 1800), y = -900 + hash(n, 2) * (l.h + 1800), high = heightAt(l, x, y);
        if (high < 8 || high > 330 || noise(x / 300 + 5, y / 300 + 5) < .47 || Math.abs(heightAt(l, x + 25, y) - high) > 16) continue;
        if (l.free?.some(f => Math.hypot(x - f.x, y - f.y) < 130)) continue;
        const tall = 34 + hash(n, 3) * 30, wide = tall * .34, turn = hash(n, 4) * 6;
        trees++;
        for (let s = 0; s < 4; s++) {
            const a = turn + s * Math.PI / 2, b = a + Math.PI / 2, shade = .72 + .3 * Math.max(0, -Math.cos(a + .78) * .7 - Math.sin(a + .78) * .7), foot = high - 4;
            const A = [x + Math.cos(a) * wide, y + Math.sin(a) * wide], B = [x + Math.cos(b) * wide, y + Math.sin(b) * wide], up = .55, half = (p: number[]) => [x + (p[0] - x) * (1 - up), y + (p[1] - y) * (1 - up), foot + tall * up];
            face([...A, foot, ...B, foot, ...half(A)], c.tree, shade);
            face([...B, foot, ...half(B), ...half(A)], c.tree, shade);
            face([...half(A), ...half(B), x, y, foot + tall], c.tip, shade);
        }
    }
    return { spots: new Float32Array(spots), colours: new Uint8Array(colours), corners: spots.length / 3, trees };
}

const FOG = "vec3(.768,.894,.984)";
const LAND_V = "attribute vec3 p;attribute vec4 c;uniform mat4 m;uniform float g;varying vec4 k;varying vec3 q;varying float d;void main(){gl_Position=m*vec4(p.xy,p.z*g,1.);d=gl_Position.w;k=c;q=p;}";
// little squares on the ground, and further away it fades into the sky
const LAND_F = `precision mediump float;varying vec4 k;varying vec3 q;varying float d;void main(){vec2 s=mod(floor(q.xy/14.),64.);float n=fract(sin(dot(s,vec2(12.99,78.23)))*437.58);vec3 c=k.rgb*(1.+(n-.5)*.11*clamp(1.-d/1300.,0.,1.));float f=clamp((d-1500.)/3600.,0.,1.);gl_FragColor=vec4(mix(c,${FOG},floor(f*12.)/12.),1.);}`;
const PAGE_F = "precision mediump float;varying vec4 k;void main(){gl_FragColor=vec4(0.);}";
const SKY_V = "attribute vec3 p;varying vec2 s;void main(){s=p.xy;gl_Position=vec4(p.xy,.9999,1.);}";
// up: how high you look there. In bands, like the rest
const SKY_F = `precision mediump float;varying vec2 s;uniform vec3 r;void main(){float u=r.x*s.x+r.y*s.y+r.z;float b=floor(clamp(u,0.,1.)*9.)/9.;gl_FragColor=vec4(mix(${FOG},vec3(.33,.62,.9),b),1.);}`;

export class Terrain {
    readonly el = document.createElement("canvas");
    private gl: WebGLRenderingContext;
    private programs: { land: WebGLProgram; page: WebGLProgram; sky: WebGLProgram; };
    private buffers: { spots: WebGLBuffer; colours: WebGLBuffer; page: WebGLBuffer; field: WebGLBuffer; sky: WebGLBuffer; };
    private corners: number;
    private spot = new Map<WebGLProgram, { m: WebGLUniformLocation | null; r: WebGLUniformLocation | null; g: WebGLUniformLocation | null; }>();
    /** false: a field where the page was, for a computer that can't keep up */
    page = true;
    /** the words that stand on the page, and how far they're up: 0 to 1 */
    private words?: { spots: WebGLBuffer; colours: WebGLBuffer; corners: number; all: Float32Array; };
    grown = 0;

    /** Nothing back = this computer can't do WebGL */
    static make(land: Land, winter = isWinter()) {
        try { return new Terrain(land, winter); } catch { return undefined; }
    }
    private constructor(land: Land, winter: boolean) {
        const gl = this.el.getContext("webgl", { antialias: false, alpha: true });
        if (!gl) throw Error("no WebGL");
        this.gl = gl;
        this.el.className = "vc-fly-land";
        const program = (v: string, f: string) => {
            const p = gl.createProgram()!;
            for (const [type, code] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); }
            gl.bindAttribLocation(p, 0, "p"); gl.bindAttribLocation(p, 1, "c");
            gl.linkProgram(p);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) ?? "");
            this.spot.set(p, { m: gl.getUniformLocation(p, "m"), r: gl.getUniformLocation(p, "r"), g: gl.getUniformLocation(p, "g") });
            return p;
        };
        const buffer = (data: Float32Array | Uint8Array) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data as BufferSource, gl.STATIC_DRAW); return b; };
        this.programs = { land: program(LAND_V, LAND_F), page: program(LAND_V, PAGE_F), sky: program(SKY_V, SKY_F) };
        const l = landscape(land, winter), { x, y, w, h } = land.page, flat = hex(PALETTE[winter ? "winter" : "summer"].low);
        this.corners = l.corners;
        this.buffers = {
            spots: buffer(l.spots), colours: buffer(l.colours), sky: buffer(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0])),
            page: buffer(new Float32Array([x, y, 0, x + w, y, 0, x, y + h, 0, x + w, y, 0, x + w, y + h, 0, x, y + h, 0])),
            field: buffer(new Uint8Array(Array.from({ length: 6 }, () => [...flat, 255]).flat())),
        };
        gl.enable(gl.DEPTH_TEST);
        this.size(300);
    }
    /** how many pixels high the picture is */
    size(high: number) {
        this.el.height = Math.min(high, innerHeight);
        this.el.width = Math.round(this.el.height * innerWidth / innerHeight);
        this.gl.viewport(0, 0, this.el.width, this.el.height);
    }

    build(spots: Float32Array, colours: Uint8Array) {
        const { gl } = this, buffer = (data: Float32Array | Uint8Array) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data as BufferSource, gl.DYNAMIC_DRAW); return b; };
        this.words = { spots: buffer(spots), colours: buffer(colours), corners: spots.length / 3, all: spots };
    }
    /** one of them is only this much of its height now */
    squash(from: number, to: number, much: number) {
        if (!this.words) return;
        const { gl, words } = this, part = words.all.slice(from * 3, to * 3);
        for (let i = 2; i < part.length; i += 3) part[i] *= much;
        gl.bindBuffer(gl.ARRAY_BUFFER, words.spots);
        gl.bufferSubData(gl.ARRAY_BUFFER, from * 12, part);
    }

    draw(at: Eye, down: number, eye: number) {
        const { gl, programs, buffers } = this, { matrix, right, below, back } = lens(at, down, innerWidth, innerHeight, eye);
        const use = (p: WebGLProgram, spots: WebGLBuffer, colours: WebGLBuffer | undefined, corners: number, grown = 1) => {
            gl.useProgram(p);
            gl.bindBuffer(gl.ARRAY_BUFFER, spots); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
            if (colours) { gl.bindBuffer(gl.ARRAY_BUFFER, colours); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0); } else gl.disableVertexAttribArray(1);
            const { m, r, g } = this.spot.get(p)!;
            if (g) gl.uniform1f(g, grown);
            if (m) gl.uniformMatrix4fv(m, false, matrix);
            else gl.uniform3f(r, right[2] * innerWidth / 2 / eye, -below[2] * innerHeight / 2 / eye, -back[2]);
            gl.drawArrays(gl.TRIANGLES, 0, corners);
        };
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        if (this.page) use(programs.page, buffers.page, undefined, 6); else use(programs.land, buffers.page, buffers.field, 6);
        use(programs.land, buffers.spots, buffers.colours, this.corners);
        if (this.words && this.grown > .01) use(programs.land, this.words.spots, this.words.colours, this.words.corners, this.grown);
        use(programs.sky, buffers.sky, undefined, 3);
    }

    remove() {
        this.el.remove();
        this.gl.getExtension("WEBGL_lose_context")?.loseContext();   // (a page can only have a few of these)
    }
}
