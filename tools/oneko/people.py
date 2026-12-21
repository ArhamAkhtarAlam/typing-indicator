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

# Everyone's own clothes and eyes: c C h top (normal, shadow, light), b B trousers, q Q skirt, t T trim, u cuffs and edges,
# g something extra, y socks, z shoes, i eyes, x mouth. Not here = from COLOURS
OWN = {
    "catboy": dict(c="#3fb6a8", C="#2b8d84", h="#6fd6c8", b="#4a5578", B="#37405e", u="#237a72", g="#7f8fbd", y="#fefefe", z="#ff8a5c", i="#2fa868", t="#f7f7f2"),    # hoodie
    "catgirl": dict(c="#4d4060", C="#362d47", h="#6b5b85", q="#4d4060", Q="#362d47", t="#e8476a", T="#a92c4b", g="#cdc3de", u="#fefefe", y="#fefefe", z="#7a4a68", i="#d9569b"),    # maid dress
    "foxboy": dict(c="#5d50a8", C="#453a85", h="#8175cf", b="#4a4468", B="#332f4c", t="#f2bf4a", T="#c48a26", g="#e2475c", u="#f2bf4a", y="#fefefe", z="#c98a4a", i="#e08a1e"),    # kimono
    "foxgirl": dict(c="#f6f1ea", C="#cdc1d4", h="#ffffff", q="#d63a45", Q="#a82535", t="#d63a45", T="#8f1c2c", g="#f2bf4a", u="#d63a45", y="#fefefe", z="#b3443f", i="#cf3440"),    # shrine maiden
    "dogboy": dict(c="#f2b134", C="#c98a1c", h="#ffd06b", b="#4f74b3", B="#3a5890", t="#fff4d6", T="#dcc796", g="#ffd84d", u="#c98a1c", q="#7b4a2b", y="#fefefe", z="#d8483f", i="#a5622f"),    # striped sweater
    "doggirl": dict(c="#fff0c8", C="#dcc48d", h="#fffbea", b="#5b86c9", B="#4068a6", t="#ffd23f", g="#ff7fa8", u="#a9c6f0", y="#ffb3c9", z="#e2475c", i="#3f83e0"),    # overalls
    "bunnyboy": dict(c="#b79ae8", C="#9172c9", h="#d3bdf7", b="#6b5b7a", B="#51435e", t="#5a3f96", T="#38246a", g="#f3e9ff", u="#fefefe", q="#7d5fb8", y="#fefefe", z="#8a5a3c", i="#8a5be0"),    # sweater and bow tie
    "bunnygirl": dict(c="#ff9cc2", C="#e0719e", h="#ffc4db", q="#ff9cc2", Q="#e0719e", t="#e8476a", T="#ac2849", g="#ffd9e8", u="#fefefe", y="#fefefe", z="#d23b62", i="#e0447c"),    # dress
    "furry": dict(c="#3f9d63", C="#2a7346", h="#68c389", b="#6b6152", B="#4d4539", t="#e8476a", T="#ad2a4a", g="#938770", u="#2a7346", i="#2f86e6"),    # bandana
    "protogen": {},
    # nobody's own, but everyone can wear them. (cats.ts sends the place in this list, so only add new ones at the end.) No pure white: that's fur
    "wizard": dict(c="#5b4bb8", C="#43368f", h="#7d6ddb", q="#5b4bb8", Q="#43368f", t="#ffd23f", T="#c48a26", g="#a99bf0", u="#ffd23f", y="#fefefe", z="#6b4034"),
    "knight": dict(c="#b9c3d6", C="#8c98b0", h="#e9eef7", b="#98a3ba", B="#737f98", t="#f2bf4a", T="#c48a26", g="#d8434e", u="#737f98", y="#98a3ba", z="#737f98"),
    "sailor": dict(c="#fafaff", C="#cdd5ea", h="#fefefe", q="#35508f", Q="#263c70", t="#e8476a", T="#a92c4b", g="#5673b8", u="#35508f", y="#fefefe", z="#6b4034"),
    "frog": dict(c="#6cc04a", C="#4e9a33", h="#95da73", b="#6cc04a", B="#4e9a33", g="#dcf2b0", u="#4e9a33", y="#6cc04a", z="#f2a33a"),
    "pyjamas": dict(c="#9cc4f5", C="#7aa3da", h="#c3dcfb", b="#9cc4f5", B="#7aa3da", g="#ffe27a", u="#fefefe", y="#fefefe", z="#ff9db5"),
    "pirate": dict(c="#f7f1e3", C="#d6cbb3", h="#fefefe", b="#4a5578", B="#37405e", t="#d8434e", T="#8a5636", q="#653c24", g="#f2bf4a", u="#d6cbb3", y="#4a3226", z="#4a3226"),
    "chef": dict(c="#fbfaf6", C="#d0d2de", h="#fefefe", b="#8d93a8", B="#4b4f63", t="#e8476a", T="#a92c4b", g="#4b4f63", u="#d0d2de", y="#fefefe", z="#2c2e3b"),
    "santa": dict(c="#d8343f", C="#a8232f", h="#f0666f", b="#d8343f", B="#a8232f", t="#33293d", g="#f2bf4a", u="#fefefe", y="#33293d", z="#33293d"),
}
MORE = list(OWN)[10:]   # (those)
COLOURS.update(R="#ff4d6d", W="#8fdcff")
COLOURS.update({"★": "#ffc21f"})
COLOURS.update(x="#96403f", i="#2f86e6", t="#e8476a", q="#4b5fa8", Q="#36457f")
# in the pictures every letter can only be one colour, so these get a letter of their own
LETTER = {(kind, c): chr(0xE000 + 16 * n + m) for n, (kind, own) in enumerate(OWN.items()) for m, c in enumerate(own)}
COLOURS.update({LETTER[kind, c]: own for kind, all_ in OWN.items() for c, own in all_.items()})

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
# their own hair: the same shapes, with another fringe
CATBOY = """
...##.####.##...
..#oo#oooo#oo#..
.#oooooooooooo#.
.#oooooooooooo#.
#ooosoosooosooo#
#oosoosooosooso#
#ookoskoookksoo#
#oskkkkkokkkkso#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
##okkkkkkkkkko##
.#skkkkddkkkks#.
..##kkkkkkkk##..
....########....
"""
CATGIRL = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#oooooooooooo#.
#oosooosoosooso#
#ooooookkoooooo#
#osookkkkkkooso#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#oskkkkddkkkkso#
#oo##kkkkkk##oo#
.##..######..##.
"""
FOXBOY = """
....########....
..##oooooooo##..
.#oooooooooooo#.
.#oooooooosooo#.
#oooooooosooooo#
#ooooooosoooooo#
#oooooosoookkso#
#ooooookkkkkkso#
#oooookkkkkkkoo#
#oooskkkkkkkkoo#
#oookkkkkkkkkoo#
.#oskkkddkkkks#.
..##kkkkkkkk##..
....########....
"""
FOXGIRL = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#oooooooooooo#.
#oooooooooooooo#
#oooosoosoosooo#
#oosssssssssooo#
#oskkkkkkkkkkso#
#oskkkkkkkkkkso#
#oskkkkkkkkkkso#
#osskkkddkkksso#
#oos#kkkkkk#soo#
#oos.######.soo#
#oos#......#soo#
####........####
"""
DOGBOY = """
....##.###.##...
..##oo#ooo#oo#..
.#oooooooooooo#.
#oooooooooooooo#
#oosooosoosoooo#
#ooosoosoooosoo#
#oooookkoookoso#
#osokkkkkkkkkoo#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#oskkkkkkkkkkso#
.#skkkkddkkkks#.
..##kkkkkkkk##..
....########....
"""
DOGGIRL = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#ooooooosttoo#.
#oooooossooooto#
#ooooosookkoooo#
#ooookkkkkkkooo#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#oookkkddkkkooo#
#ooo#kkkkkk#ooo#
.###.######.###.
"""
BUNNYBOY = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#oooooosooooo#.
#ooooooosoooooo#
#oooooskksooooo#
#oooskkkkkksooo#
#ooskkkkkkkksoo#
#ookkkkkkkkkkoo#
#oskkkkkkkkkkso#
.#okkkkddkkkko#.
..##kkkkkkkk##..
....########....
"""
BUNNYGIRL = """
.....######.....
...##oooooo##...
..#oooooooooo#..
.#oooooooooooo#.
.#ooooosoooooo#.
#oosoosoosoosoo#
#oooookooookooo#
#oookkkookkkkoo#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#ookkkkkkkkkkoo#
#osskkkddkkksso#
.###kkkkkkkk###.
....########....
"""
CATBOY_SIDE = BOY_SIDE.replace("""
.....######.....
...##oooooo##...
..#oooooooooo#..""", """
...##.###.##....
.##oo#ooo#oo##..
#ooooooooooooo#.""")
DOGBOY_SIDE = CATBOY_SIDE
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
FACES = {"catboy": (CATBOY, CATBOY_SIDE, None), "catgirl": (CATGIRL, BOY_SIDE, None), "foxboy": (FOXBOY, BOY_SIDE, None), "foxgirl": (FOXGIRL, GIRL_SIDE, BACK_GIRL),
         "dogboy": (DOGBOY, DOGBOY_SIDE, None), "doggirl": (DOGGIRL, BOY_SIDE, None), "bunnyboy": (BUNNYBOY, BOY_SIDE, None), "bunnygirl": (BUNNYGIRL, BOY_SIDE, None)}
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
# everyone's own top, inside the outline: from the front, the side and the back
TOPS = {
    "catboy": (["uCkkkkCu", "hctcctcC", "hctcctcC", "huuuuuuC"], ["uuCkkk", "hccctc", "hccctc", "huuuuC"], ["cuCCCCuc", "hcuCCucC", "hccuuccC", "uCuCuCuC"]),
    "catgirl": (["wCttttCw", "wCtTTtCw", "wcwwwwcw", "CgwggwgC"], ["hcCwtt", "hcwwtT", "hcCwww", "ccgwgw"], ["wCccccCw", "cwCccCwc", "wwwCCwww", "cwgwwgwc"]),
    "foxboy": (["hctkktcC", "hcctwtcC", "hcccttcC", "gggttggg"], ["hccctk", "hccctw", "hccccC", "gggttg"], ["hccccccC", "hccttccC", "hccttccC", "gggttggg"]),
    "foxgirl": (["hctkktcC", "hcctwtcC", "hcccttcC", "TqggggqT"], ["hccctk", "hccctw", "hccccC", "Tqqqgg"], ["hcctccCC", "hcccccCC", "hcCccCcC", "TqgTTgqT"]),
    "dogboy": (["wwwkkwww", "hccccccC", "tttttttT", "hccccccC"], ["ttwwwk", "hccccC", "tttttT", "hccccC"], ["tttttttT", "hccccccC", "tttttttT", "hccccccC"]),
    "doggirl": (["hbckkcbC", "htbbbbtC", "cbBggBbC", "bbuBBubB"], ["hcbckk", "hcbbbt", "hbbBgg", "bbbbuB"], ["hbccccbC", "hcbccbcC", "hccbbccC", "bbuBBubB"]),
    "bunnyboy": (["wwtTTtww", "hwtwwtwC", "hcgccgcC", "qCqCqCqC"], ["hCwttT", "hccctC", "hcgccC", "qCqCqC"], ["hwwwwwwC", "hcccccCC", "hcgccgcC", "qCqCqCqC"]),
    "bunnygirl": (["wwtTTtww", "hwttttwC", "hccggccC", "tttTTttt"], ["hcwwtT", "hccwtt", "hcccgC", "ttttTt"], ["wwwwwwww", "hcwccwcC", "hccccccC", "ttTttTtt"]),
    "furry": (["tttttttt", "cTtwwtTc", "hcCttCcC", "uuuuuuuu"], ["TttttT", "hctwtT", "hccCtC", "uuuuuu"], ["TTttttTT", "hccTTccC", "hccccccC", "uuuuuuuu"]),
    "wizard": (["hctkktcC", "hccttccC", "hgccccgC", "TTTttTTT"], ["hccctk", "hgccct", "hccgcC", "TTTTtt"], ["hcccccCC", "hccttccC", "hcttttcC", "TTTTTTTT"]),
    "knight": (["hCggggCC", "hcgttgcC", "hcgttgcC", "TTTttTTT"], ["hcCggg", "hccgtg", "hccggg", "TTTTTt"], ["hCCCCCCC", "hccccccC", "hcCccCcC", "TTTTTTTT"]),
    "sailor": (["uukkkkuu", "huuttuuC", "hcTttTcC", "hcctTccC"], ["uuuukk", "huuutt", "hccctT", "hccccC"], ["uuuuuuuu", "uwwwwwwu", "huuuuuuC", "hccccccC"]),
    "frog": (["hcccccCC", "hcggggcC", "hcggggcC", "hcggggcC"], ["hccccC", "hccggg", "hccggg", "hccggg"], ["hcccccCC", "hccccccC", "hcCccCcC", "hccccccC"]),
    "pyjamas": (["hwwkkwwC", "hccwwcgC", "hgccwccC", "hcccwgcC"], ["hccwwk", "hgcccw", "hccccw", "hccgcw"], ["hwwwwwwC", "hccgcccC", "hccccgcC", "hgccccgC"]),
    "pirate": (["qTckkcTq", "qTcccCTq", "qTgccgTq", "tttggttt"], ["qTTcck", "qTTccC", "qTTgcC", "tttttg"], ["TTTTTTTT", "qTTTTTTq", "qTTqqTTq", "tttttttt"]),
    "chef": (["hctttTcC", "hcgTTgcC", "hccccccC", "hcgccgcC"], ["hccttt", "hcccTg", "hccccC", "hccccg"], ["httttttC", "hcccccCC", "hccccccC", "hcCccCcC"]),
    "santa": (["hcwwwwcC", "hccwwccC", "tttggttt", "hccwwccC"], ["hccwww", "hccccw", "tttttg", "hccccw"], ["hwwwwwwC", "hccccccC", "tttttttt", "hccccccC"]),
}
SKIRTS = ["catgirl", "foxgirl", "bunnygirl", "wizard", "sailor"]
SHORT = ["doggirl", "bunnygirl", "furry"]   # sleeves
SHOES = {"catboy": "zwz", "catgirl": "zyz", "foxboy": "zyz", "foxgirl": "zyz", "dogboy": "zwz", "doggirl": "zwz", "bunnyboy": "zzB", "bunnygirl": "zyz",
         "wizard": "zzz", "knight": "zcz", "sailor": "zyz", "frog": "zzz", "pyjamas": "zwz", "pirate": "zzz", "chef": "zzz", "santa": "zzz"}
def sleeves(kind, rows):
    """cuffs where the arm comes out, and light from the left"""
    g = [list(row) for row in rows]
    def next_to_skin(): return [(x, y) for y, row in enumerate(g) for x, c in enumerate(row) if c == "c" and any(0 <= y + b < len(g) and 0 <= x + a < len(g[y + b]) and g[y + b][x + a] == "k" for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    if kind in SHORT and sum(row.count("c") for row in g) > 4:
        for x, y in next_to_skin(): g[y][x] = "k"
    for x, y in next_to_skin(): g[y][x] = "u"
    for y, row in enumerate(g):
        for x, c in enumerate(row):
            if c != "c": continue
            if kind == "dogboy" and y % 2: row[x] = "t"
            elif row[x - 1] == "#" and row[x + 1] != "#": row[x] = "h"
    return ["".join(row) for row in g]
def low_part(kind, rows, back, side, skirt):
    """trousers or a skirt, socks and shoes"""
    out = []
    for n, row in enumerate(rows):
        if n > 2:
            if kind in SHOES: row = row.replace("www", SHOES[kind]).replace("ww", "zz").replace("k", "y" if kind != "bunnygirl" or n > 3 else "k")
            out.append(row); continue
        g = list(row); xs = [x for x, c in enumerate(g) if c not in ".#"]
        if not xs: out.append(row); continue
        a, b = xs[0], xs[-1]; mid = (a + b) / 2
        for x in xs:
            d = abs(x - mid)
            if not skirt:
                last = g[x + 1] == "#"
                if last: g[x] = "B"
                if n == 0 and kind == "dogboy": g[x] = "g" if d < 1 and not back else "q"    # belt
                if n == 1 and d < 1: g[x] = "B"
                if n == 2 and kind in ("catboy", "doggirl"): g[x] = "g" if kind == "catboy" else "u"      # turned up
                if n == 1 and kind == "furry" and x in (a, a + 1): g[x] = "g"                 # pocket
                if kind == "foxboy" and n < 2 and (x - a) % 3 == 1: g[x] = "B"                 # pleats
                if kind == "chef" and n < 3: g[x] = "B" if (x + n) % 2 else "b"                 # checks
                if kind == "santa" and n == 0: g[x] = "w"                                      # the coat's hem
                if kind == "pyjamas" and (2 * x + 3 * n) % 7 == 0: g[x] = "g"                   # stars
                if kind == "pirate" and n == 0 and x == a + 1 and not back: g[x] = "t"          # the end of the sash
                if n == 1 and kind == "doggirl" and x == a + 1 and not back: g[x] = "g"           # a patch on the knee
            elif kind == "catgirl":
                apron = not back and (x > mid - 1 if side else d < 3)
                g[x] = "w" if apron and n == 0 else ("g" if x % 2 else "w") if apron else "w" if n and x % 2 else "Q" if x % 3 == 0 else "q"
            elif kind == "bunnygirl": g[x] = ("w" if x % 2 else "g") if n else "w" if x % 4 == 1 else "Q" if x == b else "q"
            elif kind == "sailor": g[x] = "Q" if x % 3 == 0 else "w" if n else "q"
            elif kind == "wizard": g[x] = ("t" if x % 2 else "T") if n else "t" if x in (a + 1, b - 2) else "Q" if x % 4 == 0 else "q"
            elif kind == "foxgirl": g[x] = "g" if not back and not n and d < 1 else "Q" if x % 3 == 0 else "q"
        out.append("".join(g))
    return out
def lying(kind, rows, skirt):
    """asleep: the same clothes, sideways"""
    g = [list(row) for row in rows]
    for y, row in enumerate(g):
        edge = max([x for x, c in enumerate(row) if c in "cC"] or [0])
        for x, c in enumerate(row):
            if c in "cC":
                d = edge - x
                if kind == "dogboy": row[x] = ("t" if c == "c" else "T") if d % 4 > 1 else c
                elif kind == "catgirl": row[x] = "w" if d in (3, 4, 5) else "g" if d == 2 else c
                elif kind in ("foxboy", "foxgirl"): row[x] = ("T" if c == "C" else "t") if d < 2 else c
                elif kind == "bunnygirl": row[x] = "t" if d == 1 else "g" if (x + y) % 4 == 0 else c
                elif kind == "doggirl": row[x] = "b" if d < 3 else "t" if d == 3 and y % 2 else c
                elif kind == "bunnyboy": row[x] = "q" if d == 0 else "g" if (x + 2 * y) % 5 == 0 else c
                elif kind == "pirate": row[x] = "t" if d == 0 else "T" if d < 5 else c
                elif kind == "santa": row[x] = "w" if d == 0 else "t" if d == 2 else c
                elif kind == "knight": row[x] = "T" if d == 0 else "g" if d in (2, 3) else c
                elif kind == "pyjamas": row[x] = "g" if (x + 2 * y) % 5 == 0 else c
                elif kind == "wizard": row[x] = "t" if d == 0 or (x + 2 * y) % 7 == 0 else c
                elif kind == "chef": row[x] = "g" if d in (2, 5) and y % 3 == 1 else c
                else: row[x] = "u" if d == 0 and kind != "frog" else c
                if row[x] == "c" and (g[y - 1][x] == "#" if y else False): row[x] = "h"
            elif c == "b":
                if skirt: row[x] = ("t" if kind == "wizard" else "w") if kind != "foxgirl" and row[x + 1] != "b" else "Q" if (x + y) % 3 == 0 else "q"
                elif row[x + 1] != "b" and kind in ("catboy", "doggirl"): row[x] = "g" if kind == "catboy" else "u"
                elif kind == "chef": row[x] = "B" if (x + y) % 2 else "b"
                elif y > len(g) - 4: row[x] = "B"
            elif c == "k" and kind in SHOES: row[x] = "y"
            elif c == "w" and kind in SHOES: row[x] = "z"
    return ["".join(row) for row in g]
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
def twintail(u, v):
    w = .9 + 2 * math.sin(math.pi * min(1, (u + 1.5) / 13)) ** .8 if -1 <= u <= 11.5 else 0
    return None if not w or abs(v) > w else "t" if u < .8 else "s" if v > w - 1.2 else "o"
def ponytail(u, v):
    w = .8 + 1.5 * math.sin(math.pi * min(1, (u + 1) / 9.5)) if -1 <= u <= 8.3 else 0
    return None if not w or abs(v) > w else "t" if u < .8 else "o"
def braid(u, v):
    if not -1 <= u <= 9.5: return None
    knot = int(u + 1) % 3 == 2
    return None if abs(v) > (1 if knot or u > 8.5 else 1.8) else "t" if 6.6 < u <= 7.8 else "s" if knot else "o"
# hair that hangs down, per view: shape, x and y from the head's corner, degrees, behind everything?
HANGS = {
    "catgirl": dict(front=[(twintail, .5, 5, -162, True), (twintail, 14.5, 5, 162, True)], back=[(twintail, 1, 5, -165, False), (twintail, 14, 5, 165, False)], side=[(twintail, 2.5, 5, -165, False)]),
    "foxboy": dict(back=[(ponytail, 7.5, 11, 180, False)], side=[(ponytail, 1, 10, -150, False)]),
    "bunnygirl": dict(front=[(braid, 1.5, 11.5, -178, False), (braid, 13.5, 11.5, 178, False)], back=[(braid, 2.5, 11.5, -178, False), (braid, 12.5, 11.5, 178, False)], side=[(braid, 4.5, 11, -178, False)]),
}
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

# faces you can pick: eyes (front, side) and a mouth (front, side). None = like normal. cats.ts sends the place in this list (+1), so only add at the end
FACES_ = {
    "sparkly": (["eee", "eww", "eiw"], ["ee", "ww", "iw"], None, None),
    "sleepy": (["...", "eee", "eii"], ["..", "ee", "ii"], [".xx.", ".xx."], None),
    "cat": (["eee", "iei", "iei"], ["ee", "ie", "ie"], ["xxxx", ".w.."], ["xx", ".w"]),
    "happy": ([".e.", "e.e", "..."], [".e.", "e.e"], [".xx.", "xRRx"], ["xx", "RR"]),
    "wink": (["eee", "ewi", "eii"], ["ee", "we", "ii"], ["xxxx", ".RR."], ["xx", ".R"]),
    "smug": (["...", "eee", "ewi"], ["..", "ee", "we"], ["...x", "xxx."], ["x.", ".x"]),
    "teary": (["eee", "eww", "eii"], ["ee", "ww", "ii"], [".xx.", "x..x"], ["xx"]),
    "hearts": (["R.R", "RRR", ".R."], ["R.", "RR", "R."], [".xx.", "xRRx"], ["xx", "RR"]),
    "dots": (["...", "ee.", "ee."], ["..", "ee", "ee"], ["x..x", ".xx."], ["xx"]),
    "calm": (["...", "...", "eee"], ["..", "..", "ee"], ["x..x", ".xx."], ["xx"]),
    "derp": (["eee", "ewi", "eii"], ["ee", "we", "ii"], ["xxxx", "..RR"], ["xx", ".R"]),
    "starry": (["e★e", "★★★", "e★e"], ["e★", "★★", "e★"], [".xx.", "xRRx"], ["xx", "RR"]),
    "angry": (["e..", "eee", "eii"], [".e", "ee", "ii"], [".xx.", "x..x"], ["xx"]),
    "uwu": (["e.e", "e.e", "eee"], ["e.e", "e.e", "eee"], ["x..x", ".xx."], ["xx"]),
    "dizzy": (["e.e", ".e.", "e.e"], ["e.e", ".e.", "e.e"], [".xx.", ".xx."], ["xx"]),
    "catwink": (["eee", "iei", "iei"], ["ee", "ie", "ie"], ["x..x", ".xx."], ["xx"]),
    # only mouths: with their own eyes
    "grin": (None, None, ["xwwx", ".xx."], ["ww", "xx"]),
    "flat": (None, None, ["....", "xxxx"], ["xx"]),
}
FACE_NAMES = list(FACES_)

def eyes(g, x, y, kind, visor, side=False, turn=0, style=None):
    """x, y: the head's top left corner"""
    top = y + 7
    look = FACES_.get(style)
    if look and look[0] and not visor and kind != "shut" and (kind != "wide" or style in ("happy", "hearts", "uwu", "dizzy")):
        for n, ex in enumerate([11] if side else [4 + turn // 2, 9 + turn // 2]):
            rows = look[1] if side else look[0]
            if not side and n == 1 and style in ("wink", "catwink"): rows = [".e.", "e.e", "..."]
            if not side and n == 1 and style == "angry": rows = [r[::-1] for r in rows[:2]] + rows[2:]
            if not side and n == 1 and style == "derp": rows = ["...", ".e.", "..."]
            put(g, rows, x + ex, top - 1)
            if style == "teary": put(g, ["W"] if side else ["..W"], x + ex, top + 2)
        return
    if visor:
        for n, ex in enumerate([11] if side else [4 + turn // 2, 10 + turn // 2]):
            ex += x
            if kind == "shut": put(g, ["lll"], ex - (n == 0 and not side), top)
            elif kind == "wide": put(g, ["ll", "ll", "ll"], ex, top - 2)
            else: put(g, [".l.", "l.l"], ex - (n == 0 and not side), top - 1)
        return
    top -= 1
    for ex in [11] if side else [4 + turn // 2, 9 + turn // 2]:
        ex += x
        if side: put(g, ["e..e", ".ee."] if kind == "shut" else ["ee", "we", "ii", "wi"] if kind == "wide" else ["ee", "we", "ii"], ex - (kind == "shut"), top + (kind == "shut") - (kind == "wide"))
        elif kind == "shut": put(g, ["e.e", ".e."], ex, top + 1)
        elif kind == "wide": put(g, ["eee", "ewi", "eii", "iiw"], ex, top - 1)
        else: put(g, ["eee", "ewi", "eii"], ex, top)

MOUTHS = {"cat": ["x..x", ".xx."], "fox": [".xxx", "..w."], "dog": ["xxxx", ".pp."], "bunny": [".xx.", ".ww."]}
def face(L, x, y, animal, side=False, turn=0, style=None):
    """blush and a mouth"""
    def on(rows, px, py):
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                if c != "." and 0 <= px + i < 32 and L["soft"][py + j][px + i] == ".": L["soft"][py + j][px + i] = c
    mouth = FACES_.get(style, (0, 0, None, None))
    if side: on(["pp"], x + 9, y + 9); on(mouth[3] or ["xx"], x + 12, y + 11); return
    L["head"][y + 11] = ["k" if c == "d" else c for c in L["head"][y + 11]]
    on(mouth[2] or MOUTHS[animal], x + 6 + turn // 2, y + 10)
    on(["pp"], x + 3 + turn // 2, y + 9); on(["pp"], x + 11 + turn // 2, y + 9)

def headband(g, x, y, side):
    """the maid's"""
    if side: put(g, ["ww", "ww", "ww", ".w"], x + 6, y + 1)
    else: put(g, ["..w.ww.w..", "wwwwwwwwww"], x + 3, y + 1); put(g, ["w"], x + 2, y + 3); put(g, ["w"], x + 13, y + 3)

# Everything is drawn on one of these, from the bottom to the top, so clothes and hair can be swapped. cats.ts stacks them
# the same way. "soft" (mouth and blush) only goes where there's skin
LAYERS = ["under", "hair0", "body", "head", "eyes", "soft", "band", "hair1", "arms", "over"]
PARTS = {"animal": ["under", "over"], "outfit": ["body", "band", "arms"], "hair": ["hair0", "head", "hair1"], "face": ["eyes", "soft"]}
DRESSED = [k for k in PEOPLE if k != "protogen"]
OUTFITS = DRESSED + MORE
def empty(): return [["."] * 32 for _ in range(32)]
def stack(layers, fur):
    g, top = empty(), [[None] * 32 for _ in range(32)]
    for layer in LAYERS:
        for y in range(32):
            for x in range(32):
                c = layers[layer][y][x]
                if c == "." or layer == "soft" and g[y][x] not in "kd": continue
                g[y][x] = {"k": "o", "d": "s"}.get(c, c) if fur else c
                top[y][x] = layer
    return g, top

def draw(name, kind, stamp, wear=None, style=None):
    """Returns (its pixels, which ones are ears, which are the tail, where the head is)"""
    return draw_layers(name, kind, stamp, wear, style)[:4]

def draw_layers(name, kind, stamp, wear=None, style=None):
    """wear: whose outfit, or one of MORE. Nothing = its own"""
    wear = wear or kind
    who, r = PEOPLE[kind], R[name]
    fur, visor, girl, animal = who.get("fur"), who.get("visor"), who.get("girl"), who["animal"]
    L = {layer: empty() for layer in LAYERS}
    floppy = animal == "dog"
    skin = lambda rows: rows   # (on the furry it turns into fur in stack())
    arms = lambda rows: skin(rows) if visor else sleeves(wear, rows)
    if visor: skin = lambda rows: [x.replace("k", "m").replace("c", "o").replace("C", "s").replace("b", "o").replace("B", "s") for x in rows]
    skirt = wear in SKIRTS
    legs = {k: [x.replace("c", "q").replace("C", "Q") for x in v] for k, v in SKIRT.items()} if skirt else LEGS
    top = TOPS.get(wear)
    torso, torso_side, torso_back = TORSO, TORSO_SIDE, TORSO_BACK
    if top:
        torso = [TORSO[0], *(f"...#{x}#..." for x in top[0])]
        torso_side = [TORSO_SIDE[0], *(f"....#{x}#...." for x in top[1])]
        torso_back = [TORSO_BACK[0], *(f"...#{x}#..." for x in top[2])]
    heads = FACES.get(kind)
    hangs = lambda view, x, y: [stamp(L["hair0" if behind else "hair1"], shape, x + hx, y + hy, d, flip=d < 0, behind=behind) for shape, hx, hy, d, behind in HANGS.get(kind, {}).get(view, [])]

    if r["view"] == "sleep":
        # lying on its side under its own tail
        hx, hy = 3, 15
        breathe = name == "sleep2"
        lie = skin if visor else lambda rows: lying(wear, rows, skirt)
        put(L["body"], lie(["....###########.....", "..##ccccccccccc###..", ".#cccccccccccccbbb#.", "#ccccccccccccccbbbb#", "#cccccccCCCCCCbbbkk#", "#ccccccCCCCCCbbbkkw#", "#cccccccccccbbbb#ww#", ".##################."][breathe:]), 11, 21 + breathe)
        head = art(VISOR if visor else FUR if fur else heads[0])[:14]
        put(L["head"], head, hx, hy)
        eyes(L["eyes"], hx, hy, "shut", visor)
        if not fur: face(L, hx, hy, animal, style=style)
        if wear == "catgirl": headband(L["band"], hx, hy, False)
        ears = [(hx + 3.5, hy + 2, -16), (hx + 11.5, hy + 2, 16)]
        tail_at = stamp(L["under"], TAILS[animal], 25, 23, -20 if breathe else -28, behind=True)
        put(L["over"], Z[breathe], 6 if animal != "bunny" else 18, 2)
        spot = dict(view="front", hat=[hx + 8, hy + 2], eyes=[hx + 8, hy + 7], neck=None, mouth=[hx + 8, hy + 5])
        back = False
    else:
        view, (dx, dy), turn = r["view"], r.get("at", (0, 0)), r.get("turn", 0)
        side, back = view == "side", view == "back"
        up = 1 if r.get("legs") == "pass" or name in ("S2", "N2") else 0
        body = torso_side if side else torso_back if back else torso
        low = legs[r["legs"]]
        if not visor: low = low_part(wear, low, back, side, skirt)
        if r.get("flip"): low = [x[::-1] for x in low]
        by = HY + 13
        put(L["body"], skin(low), HX, by + 5 - 0)
        put(L["body"], skin(body), HX, by - up + (1 if up else 0))
        if visor and not back: put(L["body"], ["mllm"] if not side else ["ml"], HX + (6 if not side else 9), by + 2)
        # arms
        left, right = r["arms"]
        def arm(which, x, sign):
            if which == "down": put(L["body"], arms(ARM), x, by + 1)
            elif which == "half": put(L["body"], arms(["####....", "#kcc#...", "##ccc#..", "..####.."] if sign < 0 else ["....####", "...#cck#", "..#ccc##", "..####.."]), x - (3 if sign < 0 else 2), by)
        hx, hy = HX + dx, HY + dy
        arm(left, HX + 1, -1)
        if not side: arm(right, HX + 11, 1)
        # the head
        if visor and not back: rows = VISOR_SIDE if side else VISOR
        elif fur and not back: rows = FUR_SIDE if side else FUR
        elif back: rows = heads and heads[2] or BACK
        else: rows = heads[1 if side else 0]
        rows = art(rows)
        put(L["head"], rows, hx, hy)
        if turn and not back:
            # looking a bit to the right: everything inside the face moves over
            g = L["head"]
            for j in range(5, 13):
                y, row = hy + j, g[hy + j][:]
                inside = [x for x in range(hx + 1, hx + 15) if row[x] != "#" or (fur and 5 < x - hx < 11)]
                if not inside: continue
                lo, hi = min(inside), max(inside)
                for x in range(lo, hi + 1): g[y][x] = row[max(lo, x - turn)] if x - turn >= lo else row[lo]
        if not back: eyes(L["eyes"], hx, hy, r.get("eyes"), visor, side, turn * 2 if turn else 0, style)
        if not fur and not back: face(L, hx, hy, animal, side, turn * 2 if turn else 0, style)
        if wear == "catgirl": headband(L["band"], hx, hy, side)
        hangs(view, hx, hy)
        # arms that are in front of everything
        if side:
            if right == "back": put(L["arms"], arms(["####", "#cc#", "#cc##", "#kk#", "####"]), HX + 4, by + 1)
            elif right == "swing": put(L["arms"], arms(["#####.", "#ccck#", "#ccck#", "#####."]), HX + 7, by + 1)
            elif right in ("front", "reach"): put(L["arms"], arms(FORWARD), HX + 8, by + (1 if right == "front" else -1))
        if left == "up": put(L["arms"], arms(UP + ["#cc#"]), hx - 1, hy + 8)
        if right == "up": put(L["arms"], arms(UP + ["#cc#"]), hx + 13, hy + 8)
        x, y, d = r["tail"]
        tail_at = stamp(L["over" if back else "under"], TAILS[animal], x, y, d, flip=d < 0, behind=not back)
        if side: ears = [(hx + 5, hy + 2.5, -22), (hx + 9.5, hy + 2, 4)]
        elif back and name.startswith("N") and len(name) == 3: ears = [(hx + 4.5, hy + 2, -10), (hx + 12, hy + 2.2, 22)]
        else: ears = [(hx + 3.5 + turn / 2, hy + 2, -16), (hx + 11.5 + turn / 2, hy + 2, 16)]
        ex = hx + (12 if side else 8 + turn)
        spot = dict(view=view, hat=[hx + (7 if side else 8), hy + 2], eyes=None if back else [ex, hy + 7], neck=[hx + (7 if side else 8), hy + 13], mouth=None if back else [ex, hy + 6])
    ear_at = set()
    for n, (x, y, d) in enumerate(ears):
        s = -1 if d < 0 else 1
        if floppy:
            if r["view"] == "side":
                if n: continue
                x, y, d = x + 1, y + 1, -172
            else: x, y, d = x + s * 2.6, y + 1, s * 158
            ear_at |= stamp(L["over"], EARS[animal], x, y, d, flip=s < 0)
        else:
            shape = EARS[animal]
            if back: shape = lambda u, v, e=shape: "o" if e(u, v) in ("p", "w", "l") else e(u, v)
            ear_at |= stamp(L["under"], shape, x, y, d, flip=s < 0, behind=True)
    if r.get("sparks"):
        for x, y, n in ((1, 9, 4), (0, 14, 4), (27, 9, 4), (28, 14, 4)):
            for i in range(n):
                qy = y + (i // 2 if x < 16 else -(i // 2) + 1) * (1 if y < 12 else 0)
                if L["under"][qy][min(31, x + i)] == ".": L["under"][qy][min(31, x + i)] = "#"
    for layer in LAYERS: L[layer] = [[LETTER.get((wear if layer in PARTS["outfit"] else kind, c), c) for c in row] for row in L[layer]]
    g, top = stack(L, fur)
    tail_at -= ear_at
    seen = lambda at: {(x, y) for x, y in at if top[y][x] in ("under", "over")}
    return g, seen(ear_at), seen(tail_at), spot, L, ear_at, tail_at

def marks(name, g, ears, tail, spot, all_tail=None, fur="os"):
    """like patterns.marks: hair, ears and tail (and all of the furry ones)"""
    out = {}
    cx, top = spot["hat"][0], spot["hat"][1] - 2
    root = min(tail, key=lambda p: math.hypot(p[0] - 16, p[1] - 24)) if tail else (16, 24)
    longest = max([math.hypot(x - root[0], y - root[1]) for x, y in tail] or [1])
    for y in range(32):
        for x in range(32):
            if g[y][x] not in fur: continue
            t = math.hypot(x - root[0], y - root[1])
            part = "ear" if (x, y) in ears else "tail" if (x, y) in (all_tail or tail) else "head" if y < top + 14 else "body"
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
