"""
Where the fur patterns go, for every frame and animal. Used by draw.py.

Every frame has boxes that say what's what (head, paws, chest...), and each pattern picks from those.
Codes: 0 = the coat's colour, 1 and 2 = the pattern's colours, 3 = its white parts.
"""
import math

# head: where the head is. muzzle, paws, chest: boxes (x0, y0, x1, y1). ears, tail: for the cat (the others' are known exactly)
P = {}
sit = dict(head=(8, 2, 23, 17), muzzle=[(13, 13, 19, 17)], paws=[(13, 25, 19, 28), (5, 26, 10, 28), (22, 26, 26, 28)], chest=[(14, 17, 18, 24)], ears=[(9, 2, 14, 7), (18, 2, 23, 7)], tail=[(27, 25, 31, 28)])
P["idle"] = P["tired"] = sit
P["alert"] = {**sit, "tail": [(22, 16, 26, 22)]}
for k in ("sleep1", "sleep2"):
    P[k] = dict(head=(13, 11, 29, 28), muzzle=[(18, 23, 23, 27)], paws=[(25, 23, 31, 29)], chest=[], ears=[(14, 12, 18, 17), (23, 11, 28, 16)], tail=[(13, 28, 24, 29)])
P["self1"] = dict(head=(4, 3, 20, 18), muzzle=[(5, 14, 10, 19)], paws=[(13, 25, 19, 28), (5, 26, 10, 28)], chest=[(12, 19, 17, 24)], ears=[(4, 4, 8, 9), (11, 3, 16, 8)], tail=[(26, 25, 31, 28)])
P["self2"] = dict(head=(2, 3, 19, 18), muzzle=[(5, 14, 10, 19)], paws=[(13, 25, 19, 28), (5, 26, 10, 28), (20, 9, 24, 12)], chest=[(12, 19, 17, 24)], ears=[(2, 8, 7, 12), (9, 3, 14, 8)], tail=[(26, 25, 31, 28)])
P["self3"] = dict(head=(5, 2, 23, 17), muzzle=[(10, 13, 16, 17)], paws=[(13, 25, 19, 28), (5, 26, 10, 28), (16, 14, 20, 17)], chest=[(13, 18, 17, 24)], ears=[(5, 6, 10, 10), (12, 2, 18, 7)], tail=[(27, 24, 31, 28)])
P["E1"] = dict(head=(18, 2, 31, 17), muzzle=[(26, 13, 31, 17)], paws=[(0, 18, 5, 25), (22, 22, 30, 26)], chest=[(9, 19, 21, 22), (19, 16, 24, 20)], ears=[(21, 2, 27, 8)], tail=[(0, 2, 8, 9)], side=True)
P["E2"] = dict(head=(19, 8, 31, 23), muzzle=[(26, 17, 31, 23)], paws=[(5, 21, 10, 27), (15, 22, 22, 27)], chest=[(11, 20, 20, 23)], ears=[(25, 8, 30, 12)], tail=[(0, 8, 5, 18)], side=True)
P["NE1"] = dict(head=(15, 1, 31, 11), muzzle=[(24, 4, 28, 9)], paws=[(27, 6, 31, 11), (0, 21, 4, 28), (7, 25, 13, 31)], chest=[(21, 10, 27, 14), (19, 13, 22, 20)], ears=[(10, 3, 15, 9)], tail=[(3, 11, 7, 17)], side=True)
P["NE2"] = dict(head=(16, 0, 30, 9), muzzle=[(23, 3, 29, 8)], paws=[(11, 24, 21, 28)], chest=[(20, 10, 25, 16)], ears=[(13, 0, 17, 6)], tail=[(0, 19, 4, 27)], side=True)
P["SE1"] = dict(head=(17, 9, 31, 23), muzzle=[(21, 20, 27, 24)], paws=[(16, 25, 23, 29), (24, 24, 31, 29), (9, 2, 17, 5)], chest=[(13, 19, 17, 23)], ears=[(17, 12, 21, 17), (26, 10, 31, 15)], tail=[(0, 3, 8, 7)], side=True)
P["SE2"] = dict(head=(18, 8, 31, 22), muzzle=[(23, 17, 28, 22)], paws=[(9, 23, 16, 28), (18, 21, 24, 25)], chest=[(15, 18, 18, 22)], ears=[(19, 9, 23, 14), (26, 8, 30, 13)], tail=[(4, 1, 13, 5)], side=True)
P["S1"] = dict(head=(8, 11, 23, 25), muzzle=[(13, 21, 18, 25)], paws=[(8, 25, 23, 30), (8, 0, 12, 3), (19, 0, 23, 3)], chest=[], ears=[(9, 10, 13, 15), (18, 10, 22, 15)], tail=[(13, 0, 18, 6)])
P["S2"] = dict(head=(9, 11, 22, 26), muzzle=[(13, 21, 18, 26)], paws=[(5, 18, 8, 22), (23, 18, 26, 22)], chest=[], ears=[(9, 10, 13, 15), (18, 10, 22, 15)], tail=[(13, 0, 18, 5)])
P["wallS1"] = {**P["S2"], "paws": [(2, 13, 7, 16), (24, 13, 29, 16), (20, 24, 24, 30)], "tail": [(14, 0, 21, 5)]}
P["wallS2"] = {**P["S2"], "paws": [(2, 13, 7, 16), (24, 13, 29, 16), (8, 24, 12, 30)], "tail": [(10, 0, 18, 5)]}
P["N1"] = dict(head=(9, 0, 22, 11), muzzle=[], paws=[(5, 1, 8, 5), (23, 1, 26, 5), (8, 25, 13, 29), (18, 25, 23, 29)], chest=[], ears=[(9, 2, 13, 7), (18, 2, 22, 7)], tail=[(14, 16, 17, 24)], back=True)
P["N2"] = dict(head=(8, 0, 23, 11), muzzle=[], paws=[(5, 14, 8, 18), (23, 14, 26, 18)], chest=[], ears=[(9, 2, 13, 7), (18, 2, 22, 7)], tail=[(13, 23, 18, 30)], back=True)
P["wallN1"] = P["wallN2"] = dict(head=(8, 1, 23, 13), muzzle=[], paws=[(2, 20, 7, 25), (24, 20, 29, 25), (7, 0, 11, 3), (20, 0, 24, 3)], chest=[], ears=[(8, 4, 12, 9), (19, 4, 23, 9)], tail=[(11, 24, 21, 30)], back=True)
P["wallE1"] = dict(head=(17, 0, 31, 12), muzzle=[(25, 8, 31, 12)], paws=[(27, 14, 31, 19), (19, 23, 25, 27)], chest=[(19, 12, 25, 19)], ears=[(20, 0, 25, 5)], tail=[(0, 16, 4, 22)], side=True)
P["wallE2"] = dict(head=(17, 0, 31, 11), muzzle=[(25, 7, 31, 11)], paws=[(29, 2, 31, 8), (19, 23, 25, 27)], chest=[(21, 11, 29, 16), (19, 15, 24, 19)], ears=[(20, 0, 25, 5)], tail=[(0, 19, 4, 25)], side=True)

def within(boxes, x, y): return any(x0 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in boxes)

def noise(x, y, size=4.5):
    """smooth blotches"""
    h = lambda i, j: (math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1
    i, j = math.floor(x / size), math.floor(y / size)
    f, g = x / size - i, y / size - j
    f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g

PATTERNS = ["tabby", "tuxedo", "siamese", "calico", "tortie", "cow", "leopard", "socks"]

def marks(name, grid, ears, tail, root):
    """ears, tail: the exact pixels, or None for the cat. root: where the tail starts. Returns {(x, y): [a code per pattern]}"""
    f = P[name]
    part = {}
    for y in range(32):
        for x in range(32):
            if grid[y][x] not in "os" or (name.startswith("sleep") and y < 16 and x < 22 and (ears is None or (x, y) not in ears)): continue
            part[x, y] = ("ear" if ((x, y) in ears if ears is not None else within(f["ears"], x, y))
                          else "tail" if ((x, y) in tail if tail is not None else within(f["tail"], x, y))
                          else "muzzle" if within(f["muzzle"], x, y) else "paw" if within(f["paws"], x, y)
                          else "chest" if within(f["chest"], x, y) else "head" if within([f["head"]], x, y) else "body")
    body = [p for p in part if part[p] in ("body", "chest")] or [(16, 16)]
    left, right = min(x for x, _ in body), max(x for x, _ in body)
    top, low = min(y for _, y in body), max(y for _, y in body)
    bx, tall = (left + right) / 2, low - top + 1
    x0, y0, x1, y1 = f["head"]
    hx, hy = (x0 + x1) / 2, (y0 + y1) / 2
    longest = max([math.hypot(x - root[0], y - root[1]) for (x, y), p in part.items() if p == "tail"] or [1])
    near = lambda x, y, spots: any(math.hypot(x - cx, (y - cy) * 1.15) < r for cx, cy, r in spots)
    wide = right - left + 1
    out = {}
    for (x, y), p in part.items():
        t = math.hypot(x - root[0], y - root[1])
        tip = p == "tail" and t > longest * .55
        onhead = p in ("head", "ear", "muzzle")
        # stripes down the sides, an M on the forehead and rings on the tail
        if p == "tail": tabby = int(int(t) % 3 == 0)
        elif p in ("muzzle", "chest"): tabby = 2
        elif p == "head": tabby = int(y < y0 + (y1 - y0) * (.62 if not f.get("back") else .9) and int(abs(x - hx - .5)) in (0, 3)) if not f.get("side") else int((x + y) % 4 == 0 and y < hy + 1)
        elif p == "body": tabby = int((x + int((y - top) * .3)) % 4 == 0 and y < top + tall * .75) if f.get("side") or name.startswith(("sleep", "self")) else int(y % 3 == 0 and (f.get("back") or name.startswith(("S", "wallS")) or abs(x - bx) > 2))
        else: tabby = 0
        tuxedo = 3 if p in ("muzzle", "chest", "paw") else 0
        face = bool(f["muzzle"]) and near(x, y, [((f["muzzle"][0][0] + f["muzzle"][0][2]) / 2, f["muzzle"][0][1], 4.6)])
        siamese = 1 if p in ("ear", "tail", "paw", "muzzle") or (p == "head" and face) else 0
        spots = [(left + wide * .22, top + tall * .25, 4.2), (left + wide * .86, top + tall * .6, 3.6)], [(left + wide * .62, top + tall * .15, 3.8), (left + wide * .35, top + tall * .85, 3)]
        if onhead and p != "muzzle": calico = 1 if x < hx - 1 and y < hy + 2 else 2 if x > hx + 2 and y < hy - 1 else 0
        elif p == "tail": calico = 2 if tip else 1
        elif p in ("body", "paw"): calico = 1 if near(x, y, spots[0]) else 2 if near(x, y, spots[1]) else 0
        else: calico = 0
        tortie = int(noise(x + 40, y + 9) > .5)
        if onhead and p != "muzzle": cow = int(x > hx + 1 and y < hy + 2)
        elif p == "tail": cow = int(tip)
        else: cow = int(p in ("body", "paw") and near(x, y, [(left + wide * .25, top + tall * .3, 4.4), (left + wide * .8, top + tall * .55, 4)]))
        cx, cy = (x + (y // 4 % 2) * 2) % 5, y % 4
        leopard = 0 if p in ("muzzle", "chest", "ear") else int(int(t) % 3 == 0) if p == "tail" else 2 if (cx, cy) == (1, 1) else int((cx, cy) in ((1, 0), (0, 1), (2, 1), (1, 2)))
        if p == "head": leopard = int((cx, cy) in ((1, 1), (3, 3)))
        socks = 3 if p == "paw" or tip else 0
        out[x, y] = [tabby, tuxedo, siamese, calico, tortie, cow, leopard, socks]
    return out
