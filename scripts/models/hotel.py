"""Hotel reception set. Millimetres, guest side toward -Y, floor at zero."""

import sys
from pathlib import Path
from math import sin, cos, pi, tau

sys.path.insert(0, str(Path(__file__).parent))
import workshop as studio
from workshop import (
    s,
    game,
    material,
    iron,
    ink,
    nickel,
    brass,
    model,
    finish,
    shape,
    block,
    rod,
    bend,
    lathe,
    bolt,
    render,
)

s.name = "Hotel | Night porter"
gold = material("Buffed brass", (0.76, 0.426, 0.142), 5, 0.84, 0.205)
patina = material("Bronze", (0.22, 0.099, 0.033), 5, 0.72, 0.34)
claret = material("Wine carpet", (0.185, 0.019, 0.028), 9, 0, 0.92)
hide = material("Saddle leather", (0.352, 0.137, 0.05), 9, 0, 0.53, 1, (1, 0.98, 0.92))
binding = material("Chestnut binding", (0.102, 0.042, 0.021), 9, 0, 0.47)
thread = material("Waxed linen", (0.501, 0.282, 0.122), 9)
paper = material("Ivory card", (0.65, 0.509, 0.339), 6)
walnut = material("French walnut", (0.207, 0.069, 0.023), 13, 0, 0.34)
veneer = material("Bookmatched sapele", (0.311, 0.119, 0.045), 13, 0, 0.42)
ebony = material("Ebonised trim", (0.048, 0.018, 0.01), 13, 0, 0.27)
oxford = material("Green writing leather", (0.024, 0.089, 0.068), 9, 0, 0.57)
jade = material("Verdigris", (0.016, 0.065, 0.054), 5, 0.42, 0.35)


def box(name, x, z, y, w, h, d, m, b=0):
    return block(name, (x, -y, z), (w, d, h), m, b)


# An annular tyre and concentric hub in the plane of travel.
def wheel_part(name, section, mat, n=20):
    n = n if game else 60
    pts = [(r * cos(tau * i / n), -d, 89 + r * sin(tau * i / n)) for r, d in section for i in range(n)]
    faces = []
    for k in range(len(section) - 1):
        for i in range(n):
            p = k * n + i
            q = k * n + (i + 1) % n
            faces.append((p, q, q + n, p + n))
    obj = shape(name, pts, faces, mat)
    for f in obj.data.polygons:
        f.use_smooth = True


# The separated wheel unit is instanced at all four axle origins.
def wheel():
    wheel_part(
        "Solid tyre",
        [
            (56, -23),
            (76, -28),
            (85, -25),
            (89, -18),
            (89, -4),
            (87, 0),
            (89, 4),
            (89, 18),
            (85, 25),
            (76, 28),
            (56, 23),
        ],
        ink,
        28,
    )
    wheel_part(
        "Rolled rim",
        [
            (17, -31),
            (44, -19),
            (54, -28),
            (61, -28),
            (63, -23),
            (63, 23),
            (61, 28),
            (54, 28),
            (44, 19),
            (17, 31),
        ],
        nickel,
    )
    rod("Axle", (0, 57, 89), (0, -57, 89), 18, iron)
    for side in (-1, 1):
        box("Fork", 0, 138, 42 * side, 68, 117, 12, brass, 5)
        rod("Pivot washer", (0, side * 47, 89), (0, side * 54, 89), 22, patina)
        rod("Axle nut", (0, side * 53, 89), (0, side * 59, 89), 14, gold, 6)
    rod("Swivel", (0, 0, 189), (0, 0, 216), 56, iron, 16)
    rod("Bearing", (0, 0, 193), (0, 0, 205), 57, nickel, 16)


cx, cy, turn = -1650, -1130, 0.44
if game:
    model("LW-18", "Swivel wheel")
    wheel()
    finish(0, 0, 0)

model("LC-11", "Bell cart")
box("Bumper", 0, 244, 0, 1134, 60, 688, ink, 29)
box("Inlay", 0, 252, 0, 1135, 13, 689, brass, 6)
box("Deck", 0, 273, 0, 1120, 33, 670, brass, 16)
box("Velvet bed", 0, 291, 0, 1085, 21, 640, claret, 10)
for side in [-1, 1]:
    x = 489 * side
    for d in [-254, 254]:
        lathe(
            "Socket sleeve",
            x,
            d,
            [(39, 311), (41, 326), (31, 333), (27, 353), (27, 396), (22, 402)],
            brass,
            14,
        )
        for h in [347, 385, 1190]:
            rod("Ferrule", (x, d, h), (x, d, h + 13), 29, gold)
        rod("Joint", (x, d, 932), (x, d, 1004), 28, brass)
    rod("Cross handle", (x, 255, 968), (x, -255, 968), 17, gold)
    rod("Grip", (x, 149, 968), (x, -149, 968), 21, binding)
    for sign in (-1, 1):
        rod("Grip end", (x, sign * 137, 968), (x, sign * 154, 968), 23, gold)
    # Tie rods are centred on the arch at the shoulder.
    rod("Shoulder", (side * 349, 254, 1600), (side * 349, -254, 1600), 15, brass)
    rod("Hanger support", (side * 349, 0, 1514), (side * 349, 0, 1600), 11, gold)
    rod("Stop", (side * 379, 0, 1514), (side * 400, 0, 1514), 23, brass)
rod("Clothes rail", (-395, 0, 1514), (395, 0, 1514), 14, gold)
rod("Ridge", (0, 265, 1716), (0, -265, 1716), 22, brass)
rod("King post", (0, 0, 1514), (0, 0, 1729), 14, brass)
lathe(
    "Finial",
    0,
    0,
    [
        (16, 1688),
        (39, 1697),
        (42, 1717),
        (26, 1737),
        (19, 1742),
        (29, 1749),
        (34, 1767),
        (32, 1784),
        (22, 1798),
        (9, 1806),
        (0, 1807),
    ],
    gold,
)
if not game:
    # Runtime shares the existing bent rail and socket instances.
    for d in (-254, 254):
        pts = (
            [(-489, d, 250)]
            + [(489 * sin(t), d, 1220 + 496 * cos(t)) for t in [pi * (i / 32 - 0.5) for i in range(33)]]
            + [(489, d, 250)]
        )
        bend("Arch", pts, 22, brass)
        for x in (-489, 489):
            rod("Socket", (x, d, 279.5), (x, d, 318.5), 49.5, brass)
    for x in (-419, 419):
        for y in (-229, 229):
            before = set(studio.col.objects)
            wheel()
            for obj in set(studio.col.objects) - before:
                obj.location.x += x * 0.001
                obj.location.y += y * 0.001
finish(cx, cy, turn)

model("SC-63", "Portmanteau")
# Feet straddle the seam, with the binding inset from the bottom.
for side in (-1, 1):
    x = 195 * side
    for d in (-84, 84):
        box("Foot", x, 10, d, 49, 20, 49, ink, 7)
    box("Case half", 0, 219, side * 60, 621, 404, 119, hide, 31)
    box("Raised panel", 0, 219, side * 118, 560, 349, 7, hide, 3)
    box("Bound edge", 0, 219, side * 102, 624, 406, 14, binding, 7)
    box("Panel border", 0, 219, side * 119, 570, 359, 4, binding, 2)
    for h in (52, 386):
        box("Corner stay", side * 279, h, 0, 78, 76, 246, binding, 21)
        for d in (-1, 1):
            rod("Stud", (side * 286, 121 * d, h), (side * 286, 126 * d, h), 7, gold, 8)
    box("Leather strap", x, 219, 0, 43, 410, 249, binding, 7)
    for u in (-15, 15):
        if game:
            box("Stitch line", x + u, 215, 124.5, 1.7, 367, 1.3, thread)
        else:
            for j in range(32):
                box("Saddle stitch", x + u, 37 + 11.5 * j, 124.5, 1.6, 6, 1.4, thread, 0.6)
    for h in [285, 338]:
        box("Buckle bar", x, h, 126, 55, 7, 7, gold, 3)
    for u in (-24, 24):
        box("Buckle frame", x + u, 311, 126, 7, 57, 7, brass, 3)
    box("Tongue", x, 316, 127, 6, 43, 6, gold, 2)
    box("Keeper", x, 252, 125, 48, 15, 7, patina, 2)
    for h in (72, 205, 221, 235, 366):
        bolt(x, -124, h, 3, iron)
    box("Hasp base", x, 427, 0, 48, 8, 66, brass, 3)
    box("Hasp", x, 433, 6, 32, 8, 40, gold, 3)
    box("Key slot", x, 437, 7, 4, 2, 11, iron)
    box("Hinge", x, 426, -65, 41, 9, 23, patina, 3)
    box("Handle plate", side * 104, 425, 0, 49, 10, 42, brass, 4)
    rod("Bail", (side * 104, 0, 426), (side * 104, 0, 461), 11, patina)
    rod("Pin", (side * 104, 17, 453), (side * 104, -17, 453), 7, gold)
box("Closure", 0, 219, 0, 625, 405, 15, patina, 7)
bend(
    "Grip",
    [
        (-104, 0, 451),
        (-99, 0, 466),
        (-83, 0, 476),
        (-55, 0, 479),
        (55, 0, 479),
        (83, 0, 476),
        (99, 0, 466),
        (104, 0, 451),
    ],
    15,
    binding,
)
box("Tag frame", 0, 304, 123, 124, 57, 6, patina, 3)
box("Name card", 0, 304, 126, 111, 44, 3, paper, 1)
for j in range(3):
    box("Faded ink", -7 + j * 3, 314 - j * 10, 127.7, 71 - 10 * j, 2, 1, iron)
finish(cx, cy, turn, 301.5)
if not game:
    # The loose version on the floor is the same case at its native size.
    loaded = studio.root
    pieces = [o for o in studio.col.objects if o != loaded]
    loaded.scale = (0.683 / 0.636, 0.317 / 0.26, 0.516 / 0.494)
    model("Loose luggage", "Floor version")
    for obj in pieces:
        copy = obj.copy()
        studio.col.objects.link(copy)
        copy.parent = studio.root
    finish(-475, -1350, -0.36)

model("HD-60", "Porter's desk")
box("Recessed toe", 0, 61, 0, 5796, 122, 1040, ebony, 18)
box("Plinth", 0, 119, 0, 5892, 84, 1162, walnut, 17)
box("Plinth band", 0, 140, 0, 5903, 19, 1180, brass, 7)
box("Cabinet", 0, 600, 0, 5880, 946, 1130, walnut, 22)
box("Skirting", 0, 169, 0, 5900, 48, 1190, ebony, 9)
box("Frieze", 0, 1001, 0, 5936, 132, 1199, ebony, 17)
box("Lower stringer", 0, 945, 0, 5944, 14, 1210, gold, 5)
box("Upper stringer", 0, 1051, 0, 5948, 20, 1215, brass, 7)
box("Cornice", 0, 1078, 0, 5975, 44, 1234, walnut, 13)
box("Desk top", 0, 1121, 0, 6020, 79, 1256, ebony, 27)
box("Bullnose inlay", 0, 1118, 0, 6021, 8, 1257, brass, 3)
box("Veneer", 0, 1157, 0, 5958, 10, 1194, walnut, 4)
# Each end returns around the side of the desk.
for sign in (-1, 1):
    box("End frame", sign * 2944, 562, 0, 32, 732, 990, ebony, 9)
    box("Recessed field", sign * 2959, 562, 0, 12, 665, 928, veneer, 5)
    for x in [2340, 1410, 460]:
        box("Drawer", x * sign, 812, -566, 875, 192, 37, veneer, 10)
        box("Pull", x * sign, 821, -604, 206, 22, 25, brass, 8)
        for dx in (-83, 83):
            box("Pull leg", x * sign + dx, 821, -592, 18, 21, 34, patina, 4)
for i in range(-4, 5):
    x = i * 649
    box("Panel rebate", x, 562, 566, 604, 746, 44, ebony, 12)
    box("Beading", x, 562, 587, 562, 695, 21, walnut, 8)
    box("Raised panel", x, 562, 600, 528, 659, 15, veneer if i else jade, 7)
    for side in (-1, 1):
        box("Pencil line", x + side * 259, 562, 608, 5, 649, 3, brass)
        box("Pencil line", x, 562 + side * 324, 608, 523, 5, 3, brass)
for i in range(-5, 5):
    x = (i + 0.5) * 649
    box("Stile", x, 565, 582, 74, 743, 56, walnut, 9)
    for dx in [-15, 0, 15]:
        box("Flute", x + dx, 564, 610, 7, 649, 5, ebony, 2)
    for z in (207, 917):
        box("Capital", x, z, 587, 85, 32, 62, brass, 5)
# Cast sunburst and three stepped wings on the central panel.
for i in range(-8, 9):
    t = i * pi / 16
    length = 132 if i % 2 else 183
    ray = box("Ray", sin(t) * 127, 538 + cos(t) * 127, 612, 9, length, 7, gold, 2)
    ray.rotation_euler.y = t
rod("Sun", (0, -609, 538), (0, -619, 538), 81, brass, 32)
rod("Boss", (0, -618, 538), (0, -622, 538), 61, gold, 28)
for i in range(3):
    box("Wing", 0, 525 - 32 * i, 622, 442 - 72 * i, 21, 11, gold, 4)
    box("Step", 0, 433 - i * 22, 613, 205 - 44 * i, 12, 8, brass, 3)
# Leather writing pad with a fine gilt rule.
box("Desk pad", 0, 1163, 292, 1012, 5, 551, oxford, 2)
for sign in [-1, 1]:
    box("Gilt edge", sign * 486, 1165.5, 292, 3, 1, 514, brass)
    box("Gilt edge", 0, 1165.5, 292 + sign * 256, 975, 1, 3, brass)
    for d in (42, 542):
        box("Corner fitting", sign * 481, 1165, d, 51, 4, 51, brass, 2)
dx, dy, da = 120, 510, -0.135
finish(dx, dy, da)

model("SB-19", "Service bell")
# Let the reflected light band carry the gold highlight under the close flashlight.
shell = material("Spun brass", (0.65, 0.378, 0.132), 5, 0.91, 0.19, swatch=(0.178, 0.084, 0.022))
cap = material("Striker nickel", (0.44, 0.415, 0.382), 5, 0.8, 0.27, swatch=(0.139, 0.125, 0.106))
lathe(
    "Bakelite foot",
    0,
    0,
    [(1, 0), (85, 0), (91, 2), (93, 5), (93, 12), (90, 15), (80, 19), (72, 21), (1, 21)],
    ink,
    36,
)
lathe("Foot reveal", 0, 0, [(92, 6), (93.7, 7), (93.7, 10), (92, 11)], brass, 36)
rod("Sounding post", (0, 0, 18), (0, 0, 115), 9, iron, 16)
lathe(
    "Spun shell",
    0,
    0,
    [
        (73, 26),
        (78, 23),
        (80, 26),
        (79, 31),
        (76, 35),
        (75, 47),
        (71, 62),
        (66, 73),
        (58, 83),
        (46, 92),
        (30, 99),
        (17, 102),
        (10, 102),
        (9, 99),
    ],
    shell,
    36,
)
lathe("Lower groove", 0, 0, [(76, 36), (76.5, 37), (76, 38), (75.5, 39)], patina, 36)
lathe("Rolled bead", 0, 0, [(76, 39), (76.5, 40), (76, 41), (75, 42)], brass, 36)
lathe("Throat", 0, 0, [(16, 99), (17, 103), (15, 105), (10, 106)], patina)
lathe(
    "Striker",
    0,
    0,
    [(8, 104), (8, 119), (13, 120), (20, 122), (21, 126), (19, 131), (14, 133), (4, 135), (1, 135)],
    cap,
    28,
)
rod("Button cap", (0, 0, 133), (0, 0, 135), 6, gold, 16)
finish(dx + 370 * sin(da), dy - 370 * cos(da), da, 1165.5)
render("Hotel", (-0.16, -0.31, 0.831), (0.22, -11.6, 4.2))
