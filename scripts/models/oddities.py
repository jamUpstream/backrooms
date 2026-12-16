"""Misplaced objects. Millimetres, -Y facing the viewer, origin on the floor."""

import sys
from math import pi, sin, cos, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    s,
    game,
    model,
    finish,
    material,
    block,
    bolt,
    rod,
    iron,
    ink,
    nickel,
    lathe,
    stamp,
    bend,
    render,
    shape,
    brass,
)

s.name = "Lost property | Misplaced objects"
oak = material("Fumed oak", (0.174, 0.072, 0.027), 13, 0, 0.46)
walnut = material("Walnut", (0.097, 0.036, 0.013), 13, 0, 0.36)
edge = material("Polished edge", (0.267, 0.131, 0.061), 13, 0, 0.31)
cedar = material("Cedar", (0.43, 0.238, 0.093), 13, swatch=(0.219, 0.119, 0.047))
pine = material("Pine", (0.625, 0.445, 0.221), 13, swatch=(0.26, 0.168, 0.084))
eaves = material("Fascia", (0.282, 0.095, 0.026), 13)
oxide = material("Roof tile", (0.389, 0.071, 0.032), 13)
dark = material("Cavity", (0.009, 0.006, 0.003), 6)
leaf = material("Burnished gold", (0.73, 0.435, 0.103), 5, 0.69, 0.249)
vellum = material("Antique ivory", (0.69, 0.57, 0.377), 6, 0, 0.43, swatch=(0.27, 0.227, 0.161))
zinc = material("Galvanised zinc", (0.324, 0.344, 0.318), 5, 0.74, 0.39)
liner = material("Shadowed steel", (0.096, 0.115, 0.107), 5, 0.35, 0.62)
gum = material("Yellow gum", (0.69, 0.335, 0.024), 6, 0, 0.343, swatch=(0.49, 0.203, 0.012))
honey = material("Amber rubber", (0.38, 0.143, 0.008), 6, 0, 0.49)
sole = material("Crepe sole", (0.049, 0.034, 0.017), 6, 0, 0.72)
lining = material("Canvas lining", (0.078, 0.059, 0.024), 9)


def panel(name, x, h, d, w, height, depth, m, b=0):
    return block(name, (x, -d, h), (w, depth, height), m, b)


def disc(name, x, h, d, r, depth, mat, n=24):
    return rod(name, (x, -d, h), (x, -d - depth, h), r, mat, n)


def bezel(x, h, section, mat, n=48):
    obj = lathe("Turned lip", 0, 0, section, mat, n)
    obj.rotation_euler.x = pi / 2
    obj.location = (x / 1000, 0, h / 1000)


model("GC-18", "Longcase regulator")
# Steps of the plinth, waist mouldings and overhanging cornice.
for height, w, d, thick, m in [
    (0, 436, 310, 42, walnut),
    (40, 418, 294, 24, edge),
    (62, 383, 262, 308, oak),
    (367, 403, 281, 24, walnut),
    (390, 412, 286, 12, edge),
    (401, 366, 241, 26, oak),
    (1288, 351, 226, 32, walnut),
    (1319, 388, 246, 25, edge),
    (1342, 423, 256, 26, walnut),
    (1365, 408, 206, 412, oak),
    (1775, 426, 239, 28, edge),
    (1802, 432, 244, 14, walnut),
    (1815, 446, 258, 35, oak),
]:
    panel("Joinery", 0, height + thick / 2, 0, w, thick, d, m, min(6, thick / 4))
panel("Plinth rebate", 0, 219, 131, 316, 243, 10, walnut, 4)
panel("Raised panel", 0, 219, 137, 284, 213, 11, edge, 5)
panel("Field", 0, 219, 143, 261, 190, 5, oak, 2)
panel("Waist back", 0, 858, -84, 304, 866, 30, walnut, 4)
panel("Recess", 0, 858, -68, 265, 866, 5, dark)
for side in (-1, 1):
    panel("Carcass", side * 136, 858, 1, 32, 872, 191, oak, 4)
    panel("Door stile", side * 132, 858, 94, 46, 867, 26, edge, 3)
    panel("Inlay", side * 111, 858, 108, 5, 849, 3, brass)
    panel("Flute", side * 137, 858, 108, 10, 829, 4, walnut, 2)
    for h in (1390, 1754):
        disc("Rosette", side * 178, h, 102, 13, 6, brass, 12)
        disc("Stud", side * 178, h, 107, 6, 3, leaf, 10)
for h in (450, 1264):
    panel("Rail", 0, h, 94, 238, 53, 26, oak, 3)
for h in (588, 1119):
    panel("Hinge", -153, h, 103, 14, 57, 14, brass, 3)
disc("Latch", 133, 867, 107, 13, 16, brass, 16)
disc("Knob", 133, 867, 121, 16, 11, leaf, 16)
for x, h in ((-64, 843), (64, 951)):
    for dx in (-16, 16):
        rod("Line", (x + dx, 14, h + 118), (x + dx, 14, 1328), 2, brass, 6)
    rod("Weight", (x, 14, h - 112), (x, 14, h + 119), 28, brass, 16)
    for t in (-110, 108):
        rod("Cap", (x, 14, h + t - 6), (x, 14, h + t + 6), 30, leaf, 16)
rod("Leader", (0, -32, 586), (0, -32, 1323), 7, brass)
disc("Pendulum", 0, 626, 20, 94, 27, brass, 32)
bezel(0, 626, [(94, 44), (90, 52), (81, 55), (78, 50), (2, 67)], leaf, 32)
disc("Boss", 0, 626, 62, 11, 7, brass, 12)
# Recessed ivory dial. The hands are fixed at 10:09.
H = 1570
disc("Chapter plate", 0, H, 101, 191, 10, walnut, 48)
disc("Enamel dial", 0, H, 110, 178, 6, vellum, 48)
bezel(0, H, [(193, 102), (193, 113), (187, 124), (182, 125), (175, 119), (174, 114)], brass)
bezel(0, H, [(118, 116), (118, 117), (115, 117), (115, 116)], brass)
for i in range(60):
    a = i * tau / 60
    major = i % 5 == 0
    w, h = (2, 7.5) if major else (0.85, 3.5)
    tick = shape(
        "Printed minute",
        [(-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h)],
        [(0, 1, 2, 3)],
        ink,
        (161 * sin(a), -116.7, H + 161 * cos(a)),
    )
    tick.rotation_euler.y = a
for i, num in enumerate(("XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI")):
    a = i * tau / 12
    stamp(num, 137 * sin(a), -117, H + 137 * cos(a), 30, ink)
for x in (-58, 58):
    disc("Winding port", x, H - 43, 116, 8, 2, brass, 12)
    disc("Square", x, H - 43, 117, 5, 2, iron, 4)
stamp("REGULATOR", 0, -117, H - 81, 13, iron)
disc("Spindle", 0, H, 116, 9, 9, iron)
for angle, length, w, d in ((-1.85 * pi / 6, 100, 12, 120), (0.3 * pi, 153, 8, 124)):
    hand = [
        (-w * 0.36, -26),
        (w * 0.36, -26),
        (w * 0.29, length * 0.61),
        (w, length * 0.72),
        (0, length),
        (-w, length * 0.72),
        (-w * 0.29, length * 0.61),
    ]
    v = [(x, -depth, h) for depth in (d, d + 2) for x, h in hand]
    f = [tuple(range(7)), tuple(reversed(range(7, 14)))] + [
        (i, i + 7, (i + 1) % 7 + 7, (i + 1) % 7) for i in range(7)
    ]
    shape("Spade hand", v, f, ink, (0, 0, H)).rotation_euler.y = angle
disc("Pin", 0, H, 125, 8, 7, leaf, 16)
finish(-830, 160, 0.235)


model("BH-17", "Cedar birdhouse")
panel("Foot", 0, 23, 0, 450, 46, 413, oak, 5)
panel("Bevel", 0, 56, 0, 424, 24, 388, edge, 6)
panel("Post", 0, 593, 0, 68, 1070, 68, cedar, 4)
for side in (-1, 1):
    block("Knee brace", (side * 81, 0, 126), (33, 51, 199), edge, 3, -side * 0.76)
    block("Corbel", (side * 77, 0, 1056), (30, 48, 164), edge, 3, side * 0.76)
panel("Sill", 0, 1122, 0, 370, 30, 389, eaves, 5)
panel("Floor", 0, 1146, 0, 338, 20, 343, cedar, 3)
panel("Inside", 0, 1328, -141, 304, 354, 10, dark)
panel("Back", 0, 1328, -151, 322, 354, 16, cedar, 2)
for side in (-1, 1):
    panel("Inner side", side * 141, 1328, 0, 4, 352, 292, dark)
    for i in range(6):
        panel("Siding", side * 152, 1328, (i - 2.5) * 49, 19, 355, 48, cedar if i % 2 else pine, 2)
# Connect the circular opening to a square frame with a full inner wall.
n = 32
verts = []
for depth in (167, 146):
    for radius in (49, 72):
        for i in range(n):
            a = i * tau / n
            u, v = cos(a), sin(a)
            scale = radius if radius == 49 else radius / max(abs(u), abs(v))
            verts.append((u * scale, -depth, 1380 + v * scale))
quads = []
for i in range(n):
    j = (i + 1) % n
    quads.extend(
        [
            (i, i + n, j + n, j),
            (i, j, j + 2 * n, i + 2 * n),
            (i + 2 * n, j + 2 * n, j + 3 * n, i + 3 * n),
        ]
    )
shape("Fly hole", verts, quads, pine)
bezel(0, 1380, [(58, 166), (58, 169), (50, 169), (49, 166)], eaves, 32)
for side in (-1, 1):
    for j in (0, 1):
        panel("Board", side * (94 + 44 * j), 1328, 156, 44, 354, 22, cedar if j else pine, 1.5)
    panel("Corner", side * 150, 1328, 157, 24, 354, 29, edge, 2)
    for h in (1188, 1479):
        bolt(side * 149, -172, h, 4, iron)
for h, height in ((1231, 154), (1478, 52)):
    panel("Centre board", 0, h, 156, 144, height, 22, pine, 1)
disc("Perch socket", 0, 1257, 166, 20, 10, edge, 16)
disc("Perch", 0, 1257, 173, 12, 82, eaves, 16)
# Two closed gables under individual overlapping courses of shingles.
for d in (-141, 160):
    v = [(x, y - d, z) for y in (-8, 8) for x, z in [(-162, 1505), (162, 1505), (0, 1670)]]
    shape("Gable", v, [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], cedar)
for side in (-1, 1):
    block("Roof deck", (side * 94, 0, 1587), (276, 456, 21), eaves, 3, side * pi / 4)
    for j in range(3):
        x = side * (169 - j * 61)
        for i in range(7):
            block(
                "Shingle",
                (x, (i - 3) * 66, 1698 - abs(x) + j * 2),
                (96, 65, 12),
                oxide if (j + i) % 3 else eaves,
                2,
                side * pi / 4,
            )
    for d in (-229, 229):
        block("Verge", (side * 96, d, 1590), (281, 16, 30), eaves, 3, side * pi / 4)
rod("Ridge", (0, -241, 1698), (0, 241, 1698), 16, oxide, 16)
finish(760, 220, -0.385)


def boot_shell(name, rows, mat, side, closed=False):
    # Each section has its own toe depth, heel depth and width. Blend the
    # toe toward the big toe on each foot, leaving the cuff axis vertical.
    n = 28 if game else 60
    vertices = []
    for z, w, front, rear in rows:
        for i in range(n):
            a = i * tau / n
            q = sin(a)
            c = cos(a)
            foot = max(0, min(1, (135 - z) / 65))
            curve = 1 - foot * 0.27
            y = (rear - front) / 2 + (rear + front) / 2 * abs(q) ** curve * (1 if q > 0 else -1)
            x = w * abs(c) ** curve * (1 if c > 0 else -1)
            x *= 1 - foot * (0.17 * max(q, 0) + 0.09 * cos(pi * q))
            x -= side * foot * max(-q, 0) ** 2 * 8
            vertices.append((x, y, z))
    faces = []
    for row in range(len(rows) - 1):
        for i in range(n):
            j = row * n + i
            k = row * n + (i + 1) % n
            faces.append((j, k, k + n, j + n))
    if closed:
        faces.extend([tuple(reversed(range(n))), tuple(range(len(vertices) - n, len(vertices)))])
    obj = shape(name, vertices, faces, mat)
    for f in obj.data.polygons:
        f.use_smooth = len(f.vertices) == 4


for side, code in ((-1, "WL-32"), (1, "WR-32")):
    model(code, "Rubber boot")
    for j, w in enumerate((72, 96, 104, 101, 93, 83, 84, 74)):
        for k in (-1, 1):
            lug = block("Tread", (k * (w * 0.236), j * 31 - 110, 7), (w * 0.5 + 1, 17, 14), ink, 2)
            lug.rotation_euler.z = k * 0.24
    boot_shell(
        "Outsole",
        [(11, 62, 130, 131), (14, 67, 134, 134), (28, 67, 134, 134), (32, 65, 132, 132)],
        ink,
        side,
        True,
    )
    boot_shell(
        "Welt",
        [(29, 66, 132, 132), (31, 67, 133, 133), (37, 67, 133, 133), (39, 64, 131, 131)],
        sole,
        side,
    )
    boot_shell(
        "Upper",
        [
            (36, 64, 130, 130),
            (44, 65, 130, 130),
            (62, 64, 127, 128),
            (76, 63, 116, 126),
            (87, 61, 90, 124),
            (96, 58, 54, 119),
            (111, 55, 25, 115),
            (127, 53, 9, 111),
            (139, 54, 4, 109),
            (147, 55, 3, 110),
            (156, 53, 2, 109),
            (172, 54, 3, 110),
            (212, 60, 6, 115),
            (267, 65, 11, 122),
            (306, 68, 14, 124),
            (319, 68, 14, 124),
        ],
        gum,
        side,
    )
    for h, w, front, rear in ((126, 54, 10, 112), (141, 55, 5, 110), (156, 54, 3, 110)):
        boot_shell(
            "Flex rib",
            [
                (h - 4, w - 2, front - 1, rear - 1),
                (h, w + 1, front + 2, rear + 2),
                (h + 4, w - 2, front - 2, rear - 1),
            ],
            honey,
            side,
        )
    boot_shell(
        "Foxing",
        [(37, 65, 131, 131), (42, 66, 131, 131), (46, 65, 131, 131), (48, 64, 129, 129)],
        honey,
        side,
    )
    boot_shell(
        "Lining",
        [(318, 62, 8, 118), (259, 59, 5, 114), (151, 48, -4, 104), (89, 45, -7, 96)],
        lining,
        side,
    )
    boot_shell(
        "Rolled cuff",
        [
            (301, 66, 12, 123),
            (304, 70, 16, 126),
            (319, 70, 16, 126),
            (323, 68, 14, 124),
            (323, 63, 9, 119),
            (318, 61, 7, 117),
            (307, 61, 7, 117),
        ],
        sole,
        side,
    )
    rod("Footbed", (0, 54, 86), (0, 54, 92), 48, ink, 24)
    panel("Badge", 0, 262, 11, 40, 23, 6, honey, 3)
    panel("Reflector", 0, 262, 14, 34, 14, 1, vellum)
    stamp("42", 0, -15, 262, 13, ink)
    for x in (-18, 18):
        bend(
            "Heel seam",
            [(x, 125, 60), (x, 116, 98), (x, 107, 150), (x, 112, 212), (x, 121, 305)],
            2,
            honey,
        )
    finish(157 + side * 99, -404, -0.1 + side * 0.11)


model("ZB-36", "Galvanised pail")
lathe("Body", 0, 0, [(127, 8), (128, 23), (164, 320), (171, 350)], zinc, 40)
lathe("Inside", 0, 0, [(165, 354), (160, 318), (122, 23), (121, 13)], liner, 40)
rod("Base", (0, 0, 6), (0, 0, 14), 126, liner, 40)
lathe("Foot ring", 0, 0, [(121, 8), (122, 0), (129, 0), (131, 3), (131, 11), (127, 14)], iron, 40)
lathe(
    "Rolled rim",
    0,
    0,
    [(170, 345), (175, 349), (175, 355), (172, 359), (167, 360), (163, 356), (164, 348)],
    nickel,
    40,
)
for h in (42, 59, 280, 297):
    r = 128 + 0.121 * (h - 23)
    lathe(
        "Bead",
        0,
        0,
        [(r - 1, h - 5), (r + 2, h - 3), (r + 3, h + 2), (r + 1, h + 5), (r, h + 6)],
        zinc,
        40,
    )
rod("Fold seam", (-124, -32, 14), (-166, -42, 346), 3, iron, 8)
for side in (-1, 1):
    panel("Bracket", 0, 314, side * 164, 52, 62, 10, zinc, 5)
    disc("Washer", 0, 314, 168 * side, 18, 5 * side, iron, 16)
    disc("Hinge", 0, 314, 172 * side, 10, 21 * side, nickel, 12)
    for x in (-15, 15):
        disc("Rivet", x, 296, 168 * side, 4, 4 * side, nickel, 8)
    bend(
        "Bail",
        [
            (0, side * y, z)
            for y, z in [
                (188, 314),
                (195, 326),
                (194, 375),
                (171, 431),
                (118, 477),
                (67, 494),
                (47, 494),
            ]
        ],
        4.2,
        zinc,
    )
rod("Axle", (0, -50, 494), (0, 50, 494), 4.2, zinc, 12)
grip = lathe(
    "Wood grip",
    0,
    0,
    [
        (4, -59),
        (10, -59),
        (13, -52),
        (12, -37),
        (15, -14),
        (15, 14),
        (12, 37),
        (13, 52),
        (10, 59),
        (4, 59),
    ],
    edge,
    16,
)
grip.rotation_euler.x = pi / 2
grip.location.z = 0.494
finish(-231, -223, 1.21)

render("Oddities", (-0.028, 0, 0.894), (0.29, -6.27, 2.38))
