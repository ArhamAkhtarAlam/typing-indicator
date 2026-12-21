#!/usr/bin/env python3
"""
Draws MultiplayerOneko's other animals, in oneko's 32x32 black and white pixel style.

Takes every frame of the cat (cat.png, from oneko.js, MIT, adryd), takes off its ears and tail, closes the outline, and
draws the animal's own ears, tail and nose there. Writes ../../multiOneko/animals.ts, and preview.png with --preview <file>.
Pixels: "." clear, "o" white (gets the coat colour), "s" a darker shade of it, "#" black.
"""
import base64, json, math, sys
from pathlib import Path
import people, px
from patterns import PATTERNS, marks

HERE = Path(__file__).parent
SHEET = px.load(HERE / "cat.png")
GREY = 0xB4

# where each frame is in the sheet (the ones looking left are mirrored from the ones looking right)
AT = dict(idle=(3, 3), alert=(7, 3), tired=(3, 2), sleep1=(2, 0), sleep2=(2, 1), self1=(5, 0), self2=(6, 0), self3=(7, 0),
          wallN1=(0, 0), wallN2=(0, 1), wallS1=(7, 1), wallS2=(6, 2), wallE1=(2, 2), wallE2=(2, 3),
          N1=(1, 2), N2=(1, 3), NE1=(0, 2), NE2=(0, 3), E1=(3, 0), E2=(3, 1), SE1=(5, 1), SE2=(5, 2), S1=(6, 3), S2=(7, 2))
MIRROR = dict(E1=(4, 2), E2=(4, 3), NE1=(1, 0), NE2=(1, 1), SE1=(5, 3), SE2=(6, 1), wallE1=(4, 0), wallE2=(4, 1))

# per frame: cut = boxes to clear, fill = boxes to make white, ears = [(x, y, degrees from straight up)], front = ears are
# drawn on top of the body, tail = (x, y, degrees), tail_front, nose = where it goes, whiskers = boxes to make white
F = {}
sit = dict(cut=[(0, 0, 31, 7), (9, 8, 9, 8), (23, 8, 23, 8), (27, 25, 31, 28)], ears=[(12, 9, -8), (20, 9, 8)], tail=(26, 26, 55),
           nose=(16, 14), whiskers=[(10, 14, 13, 14), (19, 14, 22, 14)])
F["idle"] = sit
F["alert"] = {**sit, "tail": (25, 25, 25), "sparks": True}
F["tired"] = {**sit, "whiskers": [], "nose": (16, 15), "tired": True}
F["self1"] = dict(cut=[(0, 0, 22, 9), (4, 10, 4, 10), (27, 25, 31, 28)], ears=[(7, 11, -18), (16, 11, 6)], tail=(27, 26, 60), nose=(8, 17))
F["self2"] = dict(cut=[(0, 0, 18, 9), (2, 10, 4, 11), (27, 25, 31, 28)], ears=[(6, 12, -30), (14, 10, -6)], tail=(27, 26, 60), nose=(8, 17))
F["self3"] = dict(cut=[(0, 0, 24, 6), (4, 7, 11, 7), (4, 8, 6, 8), (28, 24, 31, 28)], ears=[(9, 9, -25), (18, 8, 8)], tail=(27, 26, 60), nose=(13, 15))
for k in ("sleep1", "sleep2"):
    F[k] = dict(cut=[(14, 14, 17, 16), (22, 12, 28, 16)], ears=[(16, 18, -12), (25, 17, 10)], nose=(21, 25))
F["E1"] = dict(cut=[(20, 0, 31, 8), (0, 0, 9, 9)], ears=[(21.5, 10, -38), (25.5, 9.5, -12)], tail=(6, 11, -50), nose=(29, 13))
F["E2"] = dict(cut=[(25, 0, 31, 11), (0, 8, 5, 17)], ears=[(23, 13, -30), (27, 13, -5)], tail=(7, 13, -75), nose=(30, 18))
F["NE1"] = dict(cut=[(8, 2, 13, 8), (2, 11, 6, 17)], ears=[(15, 8, -60), (18.5, 4, -25)], tail=(7, 17, -60))
F["NE2"] = dict(cut=[(13, 0, 17, 5), (0, 22, 4, 27)], ears=[(16, 7, -45), (20.5, 3, -12)], tail=(3, 20, -80))
F["SE1"] = dict(cut=[(22, 8, 31, 12), (27, 8, 31, 14), (0, 3, 8, 6)], ears=[(20, 15, -12), (27, 15, 14)], tail=(7, 8, -55), nose=(25, 22), front=True)
F["SE2"] = dict(cut=[(21, 7, 31, 11), (3, 1, 18, 4), (4, 5, 11, 5)], ears=[(21, 14, -12), (27, 13, 12)], tail=(9, 7, -35), nose=(26, 20), front=True)
F["S1"] = dict(cut=[(14, 0, 17, 4)], fill=[(10, 11, 22, 16)], ears=[(11.5, 17, -10), (20.5, 17, 10)], front=True, brow=(13, 19, 16), tail=(15.5, 5, 0), nose=(16, 23))
F["S2"] = dict(cut=[(13, 0, 18, 5)], fill=[(10, 11, 22, 16)], ears=[(11.5, 17, -10), (20.5, 17, 10)], front=True, brow=(13, 19, 16), tail=(15.5, 6, 0), nose=(16, 23))
F["wallS1"] = {**F["S2"], "cut": [(14, 0, 22, 5)], "tail": (16, 6, 18), "nose": (16, 23)}
F["wallS2"] = {**F["S2"], "cut": [(9, 0, 19, 5)], "tail": (16, 6, -18), "nose": (16, 23)}
F["N1"] = dict(fill=[(10, 2, 21, 11), (14, 15, 17, 23)], ears=[(12, 9, -8), (19, 9, 8)], front=True, tail=(15.5, 18, 180), tail_front=True)
F["N2"] = dict(cut=[(13, 25, 18, 30)], fill=[(10, 2, 21, 11)], ears=[(12, 9, -8), (19, 9, 8)], front=True, tail=(15.5, 22, 180), tail_front=True)
F["wallN1"] = dict(cut=[(12, 25, 21, 30)], fill=[(10, 5, 21, 12)], ears=[(12, 11, -8), (19, 11, 8)], front=True, tail=(15.5, 22, 165), tail_front=True)
F["wallN2"] = dict(cut=[(11, 25, 18, 30)], fill=[(10, 5, 21, 12)], ears=[(12, 11, -8), (19, 11, 8)], front=True, tail=(15.5, 22, 195), tail_front=True)
F["wallE1"] = dict(cut=[(17, 0, 28, 4), (0, 15, 5, 21), (0, 22, 2, 22)], ears=[(20.5, 7, -35), (25, 6, -8)], tail=(6, 20, -60), nose=(29, 11))
F["wallE2"] = dict(cut=[(17, 0, 28, 4), (0, 20, 3, 25)], ears=[(20.5, 7, -35), (25, 6, -8)], tail=(5, 21, -85))

# hanging ears don't sit where pointy ones do. From the side you only see the near one
FLOPPY = dict(E1=[(22, 9, -170)], E2=[(23.5, 13, -170)], NE1=[(17, 6, -160)], NE2=[(17.5, 5, -165)], wallE1=[(20, 6, -170)], wallE2=[(20, 6, -170)],
              SE1=[(18.5, 16, -166), (28, 16, 172)], SE2=[(19, 14, -166), (28.2, 14, 172)],
              self1=[(6, 11.5, -164), (17.5, 11.5, 160)], self2=[(5, 11.5, -168), (17, 10.5, 160)], self3=[(8, 9.5, -158), (19, 8.5, 160)],
              sleep1=[(15.5, 18, -168), (27, 18, 174)], sleep2=[(15.5, 18, -168), (27, 18, 174)],
              N1=[(10, 4, -164), (21, 4, 164)], N2=[(10, 4, -164), (21, 4, 164)], wallN1=[(10, 6, -164), (21, 6, 164)], wallN2=[(10, 6, -164), (21, 6, 164)])
# round ears sit further out on the head
ROUND = dict(N1=[(10, 4.5, -30), (21, 4.5, 30)], N2=[(10, 4.5, -30), (21, 4.5, 30)], wallN1=[(10, 6.5, -30), (21, 6.5, 30)], wallN2=[(10, 6.5, -30), (21, 6.5, 30)],
             S1=[(9.5, 17.5, -35), (22.5, 17.5, 35)], S2=[(9.5, 17.5, -35), (22.5, 17.5, 35)], wallS1=[(9.5, 17.5, -35), (22.5, 17.5, 35)], wallS2=[(9.5, 17.5, -35), (22.5, 17.5, 35)],
             SE1=[(19, 15, -25), (27.5, 15, 10)], SE2=[(19.5, 14, -25), (27.5, 13.5, 10)], idle=[(11, 9, -20), (21, 9, 20)], alert=[(11, 9, -20), (21, 9, 20)], tired=[(11, 9, -20), (21, 9, 20)])
# and these stick out sideways, under the horns
SIDEWAYS = {name: [(x, y + 1, 112 if d > 0 else -112) for x, y, d in at] for name, at in FLOPPY.items()}
SIDEWAYS |= {name: [(10, 10, -108), (22, 10, 108)] for name in ("idle", "alert", "tired")}
SIDEWAYS |= {name: [(9.5, 18.5, -108), (22.5, 18.5, 108)] for name in ("S1", "S2", "wallS1", "wallS2")}
BACK = ("N1", "N2", "wallN1", "wallN2", "NE1", "NE2")   # from behind you don't see the inside of an ear

# shapes: how wide (to each side) something is `u` pixels from where it's attached, and what it's filled with
def blob(r, at, fill=None):
    def shape(u, v):
        d = math.hypot(u - at, v)
        return None if d > r else (fill if fill and d < r - 1.6 else "o")
    return shape
def fox_ear(u, v):
    if not -1 <= u <= 8 or abs(v) > 3.3 * (1 - u / 9): return None
    return "#" if u > 4.6 else "s" if abs(v) < .8 and u > 1 else "o"
def bunny_ear(u, v):
    w = 2.2 if u < 8 else 2.2 * math.sqrt(max(0, 1 - ((u - 8) / 2.6) ** 2))
    return None if not -1 <= u <= 10.5 or abs(v) > w else "s" if abs(v) < .8 and 1 < u < 8 else "o"
def dog_ear(u, v):
    w = 1.1 + min(u, 5) * .2 if u < 5 else 2.1 * math.sqrt(max(0, 1 - ((u - 5) / 2.6) ** 2))
    return None if not -1 <= u <= 7.5 or abs(v) > w else "s"
def dog_tail(u, v):    # up and curled over
    v -= 0.09 * max(0, u - 2) ** 2 - .4
    return None if not -2 <= u <= 7.5 or abs(v) > 1.35 else "o"
def fox_tail(u, v):
    w = 1.2 + 2.4 * math.sin(math.pi * min(1, max(0, (u + 1) / 13)))
    return None if not -2 <= u <= 12 or abs(v) > w else "s" if u > 8 else "o"
def mouse_tail(u, v):
    return "#" if -1 <= u <= 11 and abs(v - 1.5 * math.sin(u / 2)) < .62 else None

def goat_ear(u, v):    # sticks out to the side and hangs a little
    w = 1.7 * math.sin(math.pi * min(1, max(0, (u + 1.6) / 8.2)))
    return None if not -1 <= u <= 6 or abs(v) > w else "s"
def goat_tail(u, v):   # short and up
    return None if not -1 <= u <= 4 or abs(v) > 1.7 - u * .3 else "o"
def horn(u, v):        # curved back, with rings
    v -= .085 * max(0, u) ** 2
    return None if not -1 <= u <= 6.8 or abs(v) > 1.5 * (1 - u / 10) else "2" if int(u) % 3 == 2 else "1"
def beard(u, v):
    return None if not -1 <= u <= 3.6 or abs(v) > 1.7 * (1 - u / 4.6) else "s"

ANIMALS = {
    "dog": dict(ear=dog_ear, tail=dog_tail, nose=["###", ".#."], ears="floppy"),
    "fox": dict(ear=fox_ear, tail=fox_tail, nose=["###"], ears="pointy"),
    "bunny": dict(ear=bunny_ear, tail=blob(2.7, 1), nose=["#.#", ".#."], ears="pointy"),
    "bear": dict(ear=blob(3, 1.6, "s"), tail=blob(1.9, .6), nose=["###", "###"], ears="round"),
    "mouse": dict(ear=blob(4.1, 2.8, "s"), tail=mouse_tail, nose=["#"], ears="round"),
    "goat": dict(ear=goat_ear, tail=goat_tail, nose=["#.#", ".#."], ears="side", horns=True),
}

def stamp(grid, shape, x, y, degrees, flip=False, behind=False):
    """Draws a shape with a black outline. x, y: where it's attached. degrees: where it points (0 = up, 90 = right)"""
    a = math.radians(degrees)
    along, across = (math.sin(a), -math.cos(a)), (math.cos(a), math.sin(a))
    new = {}
    for py in range(32):
        for qx in range(32):
            dx, dy = qx - x, py - y
            v = dx * across[0] + dy * across[1]
            c = shape(dx * along[0] + dy * along[1], -v if flip else v)
            if c: new[qx, py] = c
    edge = {(qx + i, py + j) for qx, py in new for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))} - set(new) if any(c != "#" for c in new.values()) else set()
    drawn = set()
    for (qx, py), c in [*((p, "#") for p in edge), *new.items()]:
        if 0 <= qx < 32 and 0 <= py < 32 and (not behind or grid[py][qx] == "."):
            grid[py][qx] = c
            drawn.add((qx, py))
    return drawn

def frame(name, animal):
    """Returns (its pixels, which ones are ears, which are the tail). None for the cat: patterns.py knows"""
    if animal in people.PEOPLE: return people.draw(name, animal, stamp)[:3]
    f = F[name]
    cx, cy = AT[name]
    g = [SHEET[cy * 32 + y][cx * 32:cx * 32 + 32] for y in range(32)]
    if animal == "cat": return g, None, None
    a = ANIMALS[animal]
    ear_at, tail_at = set(), set()
    if f.get("sparks"):
        sparks = [(x, y) for y in range(13) for x in range(32) if g[y][x] == "#" and (x < 8 or x > 24)]
        cx, cy = AT["idle"]
        g = [SHEET[cy * 32 + y][cx * 32:cx * 32 + 32] for y in range(32)]
    for boxes, c in ((f.get("cut", []), "."), (f.get("fill", []), "o"), (f.get("whiskers", []), "o")):
        for x0, y0, x1, y1 in boxes:
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1): g[y][x] = c
    # close the outline where something was cut off
    if f.get("cut"):
        near = lambda x, y: any(not (0 <= x + i < 32 and 0 <= y + j < 32) or g[y + j][x + i] == "." for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        for x, y in [(x, y) for y in range(32) for x in range(32) if g[y][x] == "o" and near(x, y) and not (name.startswith("sleep") and y < 16 and x < 23)]: g[y][x] = "#"
    if f.get("brow"):
        x0, x1, y = f["brow"]
        for x in range(x0, x1 + 1): g[y][x] = "#"
    if f.get("nose"):
        x, y = f["nose"]
        rows = a["nose"]
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                qx, qy = x + i - len(row) // 2, y + j - 1
                if c == "#" and g[qy][qx] in "os": g[qy][qx] = "#"
    if f.get("tail"):
        x, y, d = f["tail"]
        tail_at = stamp(g, a["tail"], x, y, d, flip=d < 0, behind=not f.get("tail_front"))
    ears = {"floppy": FLOPPY, "round": ROUND, "side": SIDEWAYS}.get(a["ears"], {}).get(name, f["ears"])
    ear = a["ear"] if a["ears"] == "floppy" or name not in BACK else lambda u, v: "o" if a["ear"](u, v) == "s" else a["ear"](u, v)
    for i, (x, y, d) in enumerate(ears):
        side = -1 if d < 0 else 1
        if a["ears"] == "side" and name in ("E1", "E2", "NE1", "NE2"): ear_at |= stamp(g, ear, x, y, d, flip=side < 0)
        elif a["ears"] == "floppy":
            if name not in FLOPPY: x, d = x + side * 2, side * 162
            ear_at |= stamp(g, ear, x, y, d, flip=side < 0)
        else: ear_at |= stamp(g, ear, x, y, d, flip=side < 0, behind=not f.get("front"))
    if a.get("horns"):
        for x, y, d in f["ears"]: stamp(g, horn, x, y, d * .6, flip=d < 0, behind=not f.get("front"))
        if f.get("nose"): stamp(g, beard, f["nose"][0], f["nose"][1] + 3, 180)
    if f.get("sparks"):
        for x, y in sparks: g[y][x] = "#"
    return g, ear_at, tail_at - ear_at

def sheet(animal):
    out = [["."] * 256 for _ in range(128)]
    def put(g, at):
        for y in range(32): out[at[1] * 32 + y][at[0] * 32:at[0] * 32 + 32] = g[y]
    for name, at in AT.items():
        g = frame(name, animal)[0]
        put(g, at)
        if name in MIRROR: put([r[::-1] for r in g], MIRROR[name])
    return out

def marks_sheet(animal):
    """Red and green hold a code for 4 patterns each, 2 bits per pattern"""
    out = [[(0, 0, 0, 255)] * 256 for _ in range(128)]
    for name, at in AT.items():
        g, ears, tail = frame(name, animal)
        root = F[name].get("tail", (16, 16, 0))[:2]
        if name.startswith("sleep"): root = (13, 28)
        found = people.marks(name, g, ears, tail, people.draw(name, animal, stamp)[3]) if animal in people.PEOPLE else marks(name, g, ears, tail, root)
        for (x, y), codes in found.items():
            c = (sum(v << 2 * i for i, v in enumerate(codes[:4])), sum(v << 2 * i for i, v in enumerate(codes[4:])), 0, 255)
            out[at[1] * 32 + y][at[0] * 32 + x] = c
            if name in MIRROR: out[MIRROR[name][1] * 32 + y][MIRROR[name][0] * 32 + 31 - x] = c
    return out

COLOURS = {".": (0, 0, 0, 0), "1": (0xD8, 0xBC, 0x8C, 255), "2": (0xA8, 0x86, 0x58, 255), "o": (255, 255, 255, 255), "s": (GREY, GREY, GREY, 255), "#": (0, 0, 0, 255),
           **{c: (*bytes.fromhex(v[1:]), 255) for c, v in people.COLOURS.items()}}
EVERYONE = [*ANIMALS, "protogen"]   # the others on two legs are in parts

def part(kind, layers, style=None):
    """Those layers under each other, and next to each the fur patterns for it"""
    out = [[COLOURS["."]] * 512 for _ in range(128 * len(layers))]
    for name, at in AT.items():
        _, _, tail, spot, L, ears, all_tail = people.draw_layers(name, kind if kind in people.PEOPLE else "catboy", stamp, kind, style)
        for n, layer in enumerate(layers):
            own = layer in ("under", "over")
            g, found = L[layer], people.marks(name, L[layer], ears if own else set(), tail, spot, all_tail if own else {None}, "oskd" if layer in ("body", "arms") else "os")
            for y in range(32):
                for x in range(32):
                    for flip, (ax, ay) in [(False, at)] + ([(True, MIRROR[name])] if name in MIRROR else []):
                        px_, py_ = ax * 32 + (31 - x if flip else x), (n * 4 + ay) * 32 + y
                        out[py_][px_] = COLOURS[g[y][x]]
                        if (x, y) in found:
                            codes = found[x, y]
                            out[py_][px_ + 256] = (sum(v << 2 * i for i, v in enumerate(codes[:4])), sum(v << 2 * i for i, v in enumerate(codes[4:])), 0, 255)
    return out

if __name__ == "__main__":
    sheets = {a: sheet(a) for a in EVERYONE}
    lines = ["// Drawn by tools/oneko/draw.py from oneko.js's cat (MIT, Copyright (c) 2022 adryd). Don't edit by hand", "export const ANIMALS = {"]
    for a, s in sheets.items():
        tmp = HERE / ".tmp.png"
        px.write(tmp, [[COLOURS[c] for c in r] for r in s])
        lines.append(f'    {a}: "data:image/png;base64,{base64.b64encode(tmp.read_bytes()).decode()}",')
        tmp.unlink()
    lines += ["} as const;", "", "// where the fur patterns go (patterns.py): 2 bits per pattern, the first four in red, the others in green",
              f"export const PATTERN_NAMES = {str(PATTERNS).replace(chr(39), chr(34))} as const;", "export const MARKS: Record<string, string> = {"]
    for a in ["cat", *EVERYONE]:
        tmp = HERE / ".tmp.png"
        px.write(tmp, marks_sheet(a))
        lines.append(f'    {a}: "data:image/png;base64,{base64.b64encode(tmp.read_bytes()).decode()}",')
        tmp.unlink()
    lines += ["};", "", "// the ones on two legs, in parts: layers under each other, with their fur patterns on the right. In which order they go on top of each other is in LAYERS", "export const PARTS: Record<string, Record<string, string>> = {"]
    for p, layers in people.PARTS.items():
        lines.append(f"    {p}: {{")
        for k in people.OUTFITS if p == "outfit" else people.DRESSED:
            if p == "animal" and any(people.PEOPLE[k]["animal"] == people.PEOPLE[o]["animal"] for o in people.DRESSED[:people.DRESSED.index(k)]): continue
            tmp = HERE / ".tmp.png"
            px.write(tmp, part(k, layers))
            lines.append(f'        {people.PEOPLE[k]["animal"] if p == "animal" else k}: "data:image/png;base64,{base64.b64encode(tmp.read_bytes()).decode()}",')
            tmp.unlink()
            for style in people.FACE_NAMES if p == "face" else []:
                px.write(tmp, part(k, layers, style))
                lines.append(f'        "{k}:{style}": "data:image/png;base64,{base64.b64encode(tmp.read_bytes()).decode()}",')
                tmp.unlink()
        lines.append("    },")
    order = [[p, layers.index(layer), layer == "soft"] for layer in people.LAYERS for p, layers in people.PARTS.items() if layer in layers]
    lines += ["};", "// which part, which layer in it, and if it only goes on skin", f"export const LAYERS: [part: string, layer: number, onSkin: boolean][] = {json.dumps(order)}"]
    heads = {}
    for name, (x, y) in AT.items():
        heads[f"{x},{y}"] = spot = {k: v for k, v in people.draw(name, "catboy", stamp)[3].items() if v}
        if name in MIRROR: heads["%d,%d" % MIRROR[name]] = {**spot, "mirrored": True}
    (HERE / "../../multiOneko/animals.ts").write_text("\n".join(lines + [";", "", "// the ones on two legs, and where their heads are (like HEADS in things.ts)", f"export const PEOPLE: readonly string[] = {json.dumps([*people.PEOPLE])};", f"export const FACE_NAMES: readonly string[] = {json.dumps(people.FACE_NAMES)};", f"export const PEOPLE_HEADS: Record<string, any> = {json.dumps(heads)};", ""]))
    if "--preview" in sys.argv:
        only = sys.argv[sys.argv.index("--preview") + 2:] or list(sheets)
        k, rows = 6 if len(only) == 1 else 3, []
        for a in only:
            for y, r in enumerate(sheets[a]):
                line = []
                for x, c in enumerate(r): line += [COLOURS[c] if c != "." else ((90, 120, 160, 255) if (x // 32 + y // 32) % 2 else (110, 140, 180, 255))] * k
                rows += [line] * k
        px.write(sys.argv[sys.argv.index("--preview") + 1], rows)
