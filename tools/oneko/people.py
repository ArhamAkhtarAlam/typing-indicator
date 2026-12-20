"""
The ones that stand on two legs: catboys, catgirls and so on, a furry and a protogen. Drawn from scratch, used by draw.py.

Pixels: "." clear, "#" black line, "o" and "s" the coat's colour (hair, ears, tail) and a darker shade, like in draw.py.
Everything else always has the same colour, except skin ("k" and "d"), which cats.ts swaps for the one you picked.
"""
import math
from patterns import PATTERNS, noise

COLOURS = {"k": "#ffdcc2", "d": "#e9b593", "e": "#2b2436", "w": "#fefefe", "p": "#ff9db5", "c": "#4b5fa8", "C": "#36457f",
           "b": "#3d4050", "B": "#2c2e3b", "v": "#171a26", "l": "#4df3ff", "m": "#98a1b3", "M": "#6b7386"}
PEOPLE = {f"{animal}{who}": dict(animal=animal, girl=who == "girl") for animal in ("cat", "fox", "dog", "bunny") for who in ("boy", "girl")}
PEOPLE["furry"] = dict(animal="wolf", fur=True)
PEOPLE["protogen"] = dict(animal="proto", fur=True, visor=True)

# ---------- heads, 16 wide. Eyes are put in later: E = open, and their size is 2x3 ----------
BOY = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#oooosoooosoo#.
#ooosooksokoooo#
#oookskkkkkksoo#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#sopkkkkkkkkpos#
.#skkkkddkkkks#.
..##kkkkkkkk##..
....########....
"""
GIRL = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#oosoooooosoo#.
#oooosoooosoooo#
#oooskosoksksoo#
#ooskkkkkkkksoo#
#ooskkkkkkkksoo#
#ooskkkkkkkksoo#
#oospkkkkkkpsoo#
#oosskkddkksso##
#oos#kkkkkk#soo#
#oos.######.soo#
#oo#........#oo#
.##..........##.
"""
BOY_SIDE = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#ooooooosooos#.
#oooooooosoksk#.
#ooooooosokkkk#.
#ooooooookkkkkk#
#ooooodkokkkkkk#
#ooooodkkkkkkkk#
.#oooookkkkkkp#.
.#soosokkkkkk#..
..##ss#kkkk##...
....########....
"""
GIRL_SIDE = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#ooooooooosoo#.
#ooooooooosoks#.
#oooooooosokkk#.
#oooooooosokkkk#
#oooooooosokkkk#
#oooooooosokkkk#
#oooooooosokkp#.
#ooooooososkk#..
#oooooossokk#...
#oooooos####....
#oosooo#........
.#o#oo#.........
..#.##..........
"""
BACK = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#oooooooooooo#.
#ooooooooooooso#
#osooooooooooso#
#osooosooosooso#
#oooooosoosoooo#
#oosooosooooooo#
#oosooooooosoos#
.#ssoosoosooss#.
..##sosssoso##..
....########....
"""
BACK_GIRL = BACK.rstrip().rsplit("\n", 3)[0] + """
#ossoosoosoosso#
#ooooosoosooooo#
#osooosoosoooso#
#osooooooooooso#
.#ossosoosossso#
..#o##oo##oo##..
...#..##..##....
"""
FUR = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#ooooooooooso#.
#oooooooooooooo#
#oooooooooooooo#
#oooooooooooooo#
#oooooowwoooooo#
#oowoow##wowooo#
#wwwwww##wwwwww#
.#wwwww##wwwww#.
..##ww#ww#ww##..
....########....
"""
FUR_SIDE = """
....######......
..##oooooo##....
.#oooooooooo#...
.#ooooooooooo#..
#oooooooooooo#..
#oooooooooooo#..
#ooooooooooooo##
#ooooooooooooo##
#oooooooooooowww
#ooowooowwwwwww#
#soowwwwwwwwwww#
.#soswwwwww####.
..##sswwwwww#...
....########....
"""
VISOR = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oovvvvvvvvoo#.
.#ovvvvvvvvvvo#.
#omvvvvvvvvvvmo#
#mmvvvvvvvvvvmm#
#mMvvvvvvvvvvMm#
#mMvvvvvvvvvvMm#
#omvvlvvvvlvvmo#
#oovvvlvvlvvvoo#
.#oovvvllvvvoo#.
..##oovvvvoo##..
....########....
"""
VISOR_SIDE = """
....######......
..##oooooo##....
.#oooooovvvv#...
.#oooomvvvvvv#..
#ooooommvvvvv#..
#ooommmmvvvvvv#.
#oommMmmvvvvvv#.
#oommMMmvvvvvvv#
#oommmmmvvvvvvv#
#oooommvvvvvlvv#
#soooomvvvvvlll#
.#sooomvvvvvvv#.
..##soovvvvv##..
....########....
"""
art = lambda text: text.strip("\n").split("\n")

# ---------- bodies, 16 wide, the first row is at the neck ----------
TORSO = ["...##########...", "...#cccwwccc#...", "...#cccccccc#...", "...#cccccccc#...", "...#cCCCCCCc#..."]
TORSO_BACK = ["...##########...", "...#cCCCCCCc#...", "...#ccCCCCcc#...", "...#cccccccc#...", "...#cccccccc#..."]
TORSO_SIDE = ["....########....", "....#cccccw#....", "....#cccccc#....", "....#cccccc#....", "....#CCCCCC#...."]
LEGS = {   # trousers
    "stand": ["...#bbbbbbbb#...", "...#bbbbbbbb#...", "...#bbb##bbb#...", "...#kk#..#kk#...", "..#www#..#www#..", "..#####..#####.."],
    "left": ["...#bbbbbbbb#...", "...#bbbbbbbb#...", "...#bbb##bbb#...", "...#kk#..#ww#...", "..#www#..####...", "..#####........."],
    "wide": ["....#bbbbbb#....", "...#bbbbbbbb#...", "..#bbb#.#bbbb#..", ".#kkk#...#kkk#..", "#www#.....#www#.", "#####.....#####."],
    "pass": ["....#bbbbbb#....", "....#bbbbbb#....", "....##bbbb#.....", "...#ww#kk#......", "...####www#.....", "......#####....."],
}
SKIRT = {
    "stand": ["..#CcCCcCCcCC#..", ".#CcCCcCCcCCcC#.", ".##############.", "...#kk#..#kk#...", "..#www#..#www#..", "..#####..#####.."],
    "left": ["..#CcCCcCCcCC#..", ".#CcCCcCCcCCcC#.", ".##############.", "...#kk#..#ww#...", "..#www#..####...", "..#####........."],
    "wide": ["...#CcCCcCCc#...", "..#CcCCcCCcCC#..", "..############..", ".#kkk#...#kkk#..", "#www#.....#www#.", "#####.....#####."],
    "pass": ["...#CcCCcCCc#...", "..#CcCCcCCcCC#..", "..############..", "...#ww#kk#......", "...####www#.....", "......#####....."],
}
ARM = ["#cc#", "#cc#", "#cc#", "#kk#", "####"]
UP = ["####", "#kk#", "#cc#", "#cc#", "#cc#"]
FORWARD = ["#######.", "#ccccck#", "#ccccck#", "#######."]
Z = [[".......####", ".........#.", "####....#..", "..#....####", ".#.........", "####......."],
     [".......###", "........#.", "#####..###", "...#......", "..#.......", ".#........", "#####....."]]

def put(g, rows, x, y):
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c != "." and 0 <= x + i < 32 and 0 <= y + j < 32: g[y + j][x + i] = c

# ---------- ears and tails, like in draw.py: `u` pixels from where it's attached, `v` to the side ----------
def ear(length, width, inside="p", tip=0):
    def shape(u, v):
        if not -2 <= u <= length or abs(v) > width * (1 - max(0, u) / (length + 1)): return None
        return "e" if tip and u > length - tip else inside if abs(v) < width * .42 * (1 - u / length) and u > -.5 else "o"
    return shape
def long_ear(u, v):
    w = 2.1 if u < 6 else 2.1 * math.sqrt(max(0, 1 - ((u - 6) / 2.4) ** 2))
    return None if not -2 <= u <= 8.4 or abs(v) > w else "p" if abs(v) < .9 and -.5 < u < 6 else "o"
def floppy_ear(u, v):
    w = 1.6 + min(u, 5) * .2 if u < 5 else 2.6 * math.sqrt(max(0, 1 - ((u - 5) / 2.6) ** 2))
    return None if not -1 <= u <= 7.5 or abs(v) > w else "s"
def thin_tail(u, v):
    v -= 2.2 * math.sin(u / 3.2)
    return "o" if -2 <= u <= 11 and abs(v) < 1.15 else None
def fluffy_tail(tip):
    def shape(u, v):
        w = 1.2 + 2.6 * math.sin(math.pi * min(1, max(0, (u + 1) / 12.5)))
        return None if not -2 <= u <= 11.5 or abs(v) > w else tip if u > 7.5 else "o"
    return shape
def curly_tail(u, v):
    v -= .09 * max(0, u - 2) ** 2 - .4
    return None if not -2 <= u <= 7.5 or abs(v) > 1.6 else "o"
def puff(u, v): return "w" if math.hypot(u - 1.5, v) < 2.6 else None
EARS = {"cat": ear(6, 3.6), "fox": ear(7.5, 3.9, "w", 2.4), "dog": floppy_ear, "bunny": long_ear, "wolf": ear(7, 3.8), "proto": ear(7.5, 3.3, "l")}
TAILS = {"cat": thin_tail, "fox": fluffy_tail("w"), "dog": curly_tail, "bunny": puff, "wolf": fluffy_tail("s"), "proto": fluffy_tail("s")}

# ---------- the pictures ----------
# view, how far the head is from its normal spot, legs, arms (left, right), eyes, tail (x, y, degrees)
#   arms: "down", "up", "half", "" (hidden) or "front" (held out to the right)
R = {}
R["idle"] = dict(view="front", legs="stand", arms=("down", "down"), tail=(20, 25, 62))
R["alert"] = dict(view="front", legs="stand", arms=("half", "half"), eyes="wide", at=(0, -1), tail=(20, 25, 35), sparks=True)
R["tired"] = dict(view="front", legs="stand", arms=("down", "down"), eyes="shut", at=(0, 1), tail=(20, 25, 75))
R["self1"] = dict(view="front", legs="stand", arms=("half", "down"), eyes="shut", at=(-1, 0), tail=(20, 25, 62))
R["self2"] = dict(view="front", legs="stand", arms=("up", "down"), eyes="shut", at=(-1, 1), tail=(20, 25, 50))
R["self3"] = dict(view="front", legs="stand", arms=("up", "down"), eyes="shut", at=(0, 0), tail=(20, 25, 40))
R["S1"] = dict(view="front", legs="left", arms=("down", "half"), tail=(20, 24, 50))
R["S2"] = dict(view="front", legs="left", flip=True, arms=("half", "down"), at=(0, -1), tail=(20, 24, 65))
R["wallS1"] = {**R["S1"], "arms": ("up", "down")}
R["wallS2"] = {**R["S2"], "arms": ("down", "up")}
R["N1"] = dict(view="back", legs="left", arms=("down", "half"), tail=(17, 24, 118))
R["N2"] = dict(view="back", legs="left", flip=True, arms=("half", "down"), at=(0, -1), tail=(14, 24, -118))
R["wallN1"] = dict(view="back", legs="stand", arms=("up", "half"), tail=(17, 24, 110))
R["wallN2"] = dict(view="back", legs="stand", arms=("half", "up"), tail=(14, 24, -110))
R["E1"] = dict(view="side", legs="wide", arms=("", "back"), at=(1, 0), tail=(12, 24, -75))
R["E2"] = dict(view="side", legs="pass", arms=("", "swing"), at=(1, -1), tail=(12, 23, -95))
R["wallE1"] = dict(view="side", legs="pass", arms=("", "front"), at=(1, 0), tail=(12, 24, -60))
R["wallE2"] = dict(view="side", legs="pass", arms=("", "reach"), at=(1, 0), tail=(12, 24, -80))
R["SE1"] = dict(view="front", legs="wide", arms=("half", "down"), turn=2, at=(1, 0), tail=(12, 24, -70))
R["SE2"] = dict(view="front", legs="pass", arms=("down", "half"), turn=2, at=(1, -1), tail=(12, 23, -85))
R["NE1"] = dict(view="back", legs="wide", arms=("down", "half"), at=(1, 0), tail=(13, 24, -110))
R["NE2"] = dict(view="back", legs="pass", arms=("half", "down"), at=(1, -1), tail=(13, 23, -125))
R["sleep1"] = R["sleep2"] = dict(view="sleep")

HX, HY = 8, 6   # where heads normally are

def eyes(g, x, y, kind, visor, side=False, turn=0):
    """x, y: the head's top left corner"""
    spots = [11] if side else [4 + turn // 2, 10 + turn // 2]
    top = y + 7
    for n, ex in enumerate(spots):
        ex += x
        if visor:
            if kind == "shut": put(g, ["lll"], ex - (n == 0 and not side), top)
            elif kind == "wide": put(g, ["ll", "ll", "ll"], ex, top - 2)
            else: put(g, [".l.", "l.l"], ex - (n == 0 and not side), top - 1)
        elif kind == "shut": put(g, ["e..e", ".ee."] if side else ["e.e", ".e."], ex - (n == 0 and not side) - (1 if side else 0), top + 1)
        elif kind == "wide": put(g, ["ew", "ee", "ee", "we"], ex, top - 1)
        else: put(g, ["ee", "ew", "ee"] if not side else ["ee", "we", "ee"], ex, top)

def draw(name, kind, stamp):
    """Returns (its pixels, which ones are ears, which are the tail, where the head is)"""
    who, r = PEOPLE[kind], R[name]
    fur, visor, girl, animal = who.get("fur"), who.get("visor"), who.get("girl"), who["animal"]
    g = [["."] * 32 for _ in range(32)]
    floppy = animal == "dog"
    skin = (lambda rows: [x.replace("k", "o").replace("d", "s") for x in rows]) if fur else (lambda rows: rows)
    if visor: skin = lambda rows: [x.replace("k", "m").replace("c", "o").replace("C", "s").replace("b", "o").replace("B", "s") for x in rows]
    legs, torso_side = (SKIRT if girl else LEGS), TORSO_SIDE

    if r["view"] == "sleep":
        # lying on its side under its own tail
        hx, hy = 3, 15
        breathe = name == "sleep2"
        put(g, skin(["....###########.....", "..##ccccccccccc###..", ".#cccccccccccccbbb#.", "#ccccccccccccccbbbb#", "#cccccccCCCCCCbbbkk#", "#ccccccCCCCCCbbbkkw#", "#cccccccccccbbbb#ww#", ".##################."][breathe:]), 11, 21 + breathe)
        head = art(VISOR if visor else FUR if fur else GIRL if girl else BOY)[:14]
        put(g, head, hx, hy)
        eyes(g, hx, hy, "shut", visor)
        ears = [(hx + 3.5, hy + 2, -16), (hx + 11.5, hy + 2, 16)]
        tail_at = stamp(g, TAILS[animal], 25, 23, -20 if breathe else -28, behind=True)
        put(g, Z[breathe], 6 if animal != "bunny" else 18, 2)
        spot = dict(view="front", hat=[hx + 8, hy + 2], eyes=[hx + 8, hy + 8], neck=None, mouth=[hx + 8, hy + 5])
        back = False
    else:
        view, (dx, dy), turn = r["view"], r.get("at", (0, 0)), r.get("turn", 0)
        side, back = view == "side", view == "back"
        up = 1 if r.get("legs") == "pass" or name in ("S2", "N2") else 0
        body = torso_side if side else TORSO_BACK if back else TORSO
        low = legs[r["legs"]]
        if r.get("flip"): low = [x[::-1] for x in low]
        by = HY + 13
        put(g, skin(low), HX, by + 5 - 0)
        put(g, skin(body), HX, by - up + (1 if up else 0))
        if fur and not visor and not back: put(g, ["wwww", ".ww."] if not side else ["ww", ".w"], HX + (6 if not side else 9), by + 1)
        if visor and not back: put(g, ["mllm"] if not side else ["ml"], HX + (6 if not side else 9), by + 2)
        # arms
        left, right = r["arms"]
        def arm(which, x, sign):
            if which == "down": put(g, skin(ARM), x, by + 1)
            elif which == "half": put(g, skin(["####....", "#kcc#...", "##ccc#..", "..####.."] if sign < 0 else ["....####", "...#cck#", "..#ccc##", "..####.."]), x - (3 if sign < 0 else 2), by)
        hx, hy = HX + dx, HY + dy
        arm(left, HX + 1, -1)
        if not side: arm(right, HX + 11, 1)
        # the head
        rows = art((VISOR_SIDE if side else VISOR) if visor and not back else (FUR_SIDE if side else FUR) if fur and not back
                   else (GIRL_SIDE if side else BACK_GIRL if back else GIRL) if girl else BOY_SIDE if side else BACK)if not (not girl and not fur and not side and not back) else art(BOY)
        put(g, rows, hx, hy)
        if turn and not back:
            # looking a bit to the right: everything inside the face moves over
            for j in range(5, 13):
                y, row = hy + j, g[hy + j][:]
                inside = [x for x in range(hx + 1, hx + 15) if row[x] != "#" or (fur and 5 < x - hx < 11)]
                if not inside: continue
                lo, hi = min(inside), max(inside)
                for x in range(lo, hi + 1): g[y][x] = row[max(lo, x - turn)] if x - turn >= lo else row[lo]
        if not back: eyes(g, hx, hy, r.get("eyes"), visor, side, turn * 2 if turn else 0)
        # arms that are in front of everything
        if side:
            if right == "back": put(g, skin(["####", "#cc#", "#cc##", "#kk#", "####"]), HX + 4, by + 1)
            elif right == "swing": put(g, skin(["#####.", "#ccck#", "#ccck#", "#####."]), HX + 7, by + 1)
            elif right in ("front", "reach"): put(g, skin(FORWARD), HX + 8, by + (1 if right == "front" else -1))
        if left == "up": put(g, skin(UP + ["#cc#"]), hx - 1, hy + 8)
        if right == "up": put(g, skin(UP + ["#cc#"]), hx + 13, hy + 8)
        x, y, d = r["tail"]
        tail_at = stamp(g, TAILS[animal], x, y, d, flip=d < 0, behind=not back)
        if side: ears = [(hx + 5, hy + 2.5, -22), (hx + 9.5, hy + 2, 4)]
        elif back and name.startswith("N") and len(name) == 3: ears = [(hx + 4.5, hy + 2, -10), (hx + 12, hy + 2.2, 22)]
        else: ears = [(hx + 3.5 + turn / 2, hy + 2, -16), (hx + 11.5 + turn / 2, hy + 2, 16)]
        ex = hx + (12 if side else 8 + turn)
        spot = dict(view=view, hat=[hx + (7 if side else 8), hy + 2], eyes=None if back else [ex, hy + 8], neck=[hx + (7 if side else 8), hy + 13], mouth=None if back else [ex, hy + 6])
    ear_at = set()
    for n, (x, y, d) in enumerate(ears):
        s = -1 if d < 0 else 1
        if floppy:
            if r["view"] == "side":
                if n: continue
                x, y, d = x + 1, y + 1, -172
            else: x, y, d = x + s * 2.6, y + 1, s * 158
            ear_at |= stamp(g, EARS[animal], x, y, d, flip=s < 0)
        else:
            shape = EARS[animal]
            if back: shape = lambda u, v, e=shape: "o" if e(u, v) in ("p", "w", "l") else e(u, v)
            ear_at |= stamp(g, shape, x, y, d, flip=s < 0, behind=True)
    if r.get("sparks"):
        for x, y, n in ((1, 9, 4), (0, 14, 4), (27, 9, 4), (28, 14, 4)):
            for i in range(n):
                qy = y + (i // 2 if x < 16 else -(i // 2) + 1) * (1 if y < 12 else 0)
                if g[qy][min(31, x + i)] == ".": g[qy][min(31, x + i)] = "#"
    return g, ear_at, tail_at - ear_at, spot

def marks(name, g, ears, tail, spot):
    """like patterns.marks: hair, ears and tail (and all of the furry ones)"""
    out = {}
    cx, top = spot["hat"][0], spot["hat"][1] - 2
    root = min(tail, key=lambda p: math.hypot(p[0] - 16, p[1] - 24)) if tail else (16, 24)
    longest = max([math.hypot(x - root[0], y - root[1]) for x, y in tail] or [1])
    for y in range(32):
        for x in range(32):
            if g[y][x] not in "os": continue
            t = math.hypot(x - root[0], y - root[1])
            part = "ear" if (x, y) in ears else "tail" if (x, y) in tail else "head" if y < top + 14 else "body"
            tip = part == "tail" and t > longest * .55
            tabby = int(int(t) % 3 == 0) if part == "tail" else int(y % 3 == 0) if part == "body" else int(part == "head" and int(abs(x - cx + .5)) in (0, 3, 6) and y < top + 6)
            blot = noise(x + 11, y + 3)
            calico = 2 if tip else 1 if part == "tail" else (1 if x < cx else 2) if part == "ear" else 1 if blot > .62 else 2 if blot < .3 else 0
            sx, sy = (x + (y // 4 % 2) * 2) % 5, y % 4
            leopard = 0 if part == "ear" else int(int(t) % 3 == 0) if part == "tail" else 2 if (sx, sy) == (1, 1) else int((sx, sy) in ((1, 0), (0, 1), (2, 1), (1, 2)))
            out[x, y] = [tabby, 3 if tip or (part == "head" and abs(x - cx + .5) < 2 and y < top + 7) else 0, int(part in ("ear", "tail")), calico, int(noise(x + 40, y + 9) > .5),
                         int(x >= cx) if part != "tail" else int(tip), leopard, 3 if tip or part == "ear" else 0]
    assert all(len(v) == len(PATTERNS) for v in out.values())
    return out
