"""Service access. Millimetres, -Y faces the viewer, Z points up."""

import sys
from math import pi, sin, cos, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    model,
    finish,
    material,
    block,
    bend,
    shape,
    rod,
    lathe,
    iron,
    ink,
    game,
    render,
    s,
)

s.name = "Building services | Air and access"
zinc = material("Spangled zinc", (0.37, 0.417, 0.412), metal=0.77, rough=0.44)
edge = material("Cut edges", (0.64, 0.66, 0.596), metal=0.81, rough=0.27)
blued = material("Cold rolled steel", (0.14, 0.174, 0.171), metal=0.66, rough=0.51)
soot = material("Oil and dust", (0.063, 0.071, 0.066), metal=0.32, rough=0.69)
cream = material("Grey enamel", (0.43, 0.435, 0.365), metal=0.32, rough=0.39)
yellow = material("Old safety enamel", (0.702, 0.382, 0.058), metal=0.38, rough=0.42)
oxide = material("Stripped threads", (0.223, 0.092, 0.029), metal=0.36, rough=0.63)
rubber = material("Moulded grips", (0.035, 0.041, 0.038), 6, rough=0.65)


def plate(name, x, z, d, w, h, thickness, mat, bevel=0):
    return block(name, (x, -d, z), (w, thickness, h), mat, bevel)


def fastener(x, z, d, r, mat=zinc, washer=True):
    if washer:
        rod("Washer", (x, -d + 0.6, z), (x, -d - 1.9, z), r * 1.48, iron, 10)
    rod("Hex head", (x, -d + 0.3, z), (x, -d - r * 0.71, z), r, mat, 6)


def frame(name, section, mat):
    # Mitred corners. Follow the stepped section from outside to inside.
    v = [
        (a * w, -d, b * h)
        for w, h, d in section
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))
    ]
    faces = []
    for i in range(0, len(v), 4):
        for j in range(4):
            u = i + j
            w = i + (j + 1) % 4
            faces.append((u, w, (w + 4) % len(v), (u + 4) % len(v)))
    shape(name, v, faces, mat)


def vent():
    model("AF-92", "Return air access")
    frame(
        "Isolation seal",
        [(540, 533, 74), (540, 533, 81), (453, 454, 81), (453, 454, 74)],
        ink,
    )
    frame(
        "Pressed perimeter",
        [
            (534, 527, 79),
            (534, 527, 88),
            (528, 521, 96),
            (482, 475, 96),
            (470, 463, 103),
            (453, 448, 103),
            (453, 448, 79),
        ],
        cream,
    )
    frame(
        "Folded reveal",
        [
            (460, 454, -94),
            (460, 454, 99),
            (455, 449, 106),
            (441, 438, 106),
            (434, 431, 97),
            (434, 431, -94),
        ],
        blued,
    )
    frame(
        "Rolled lip",
        [(457, 451, 103), (454, 448, 107), (444, 439, 107), (441, 436, 103)],
        edge,
    )
    frame(
        "Back roll",
        [(475, 467, -96), (475, 467, -85), (433, 431, -85), (433, 431, -96)],
        zinc,
    )
    for side in (-1, 1):
        for i in range(-2, 3):
            fastener(side * 507, i * 240, 96, 7, oxide if i == side else zinc)
        for x in (-332, -158, 158, 332):
            fastener(x, side * 498, 96, 6, edge)
        for h in (-284, 284):
            plate("Latch pocket", side * 478, h, 101, 40, 76, 12, iron, 3)
            plate("Toggle", side * 470, h, 110, 33, 59, 13, zinc, 3)
            fastener(side * 471, h, 117, 10, blued)
            plate("Slot", side * 471, h, 124, 13, 3, 1, ink)
        for x in (-307, 307):
            plate("Pivot plate", x, side * 468, 103, 102, 30, 9, blued, 2)
            rod(
                "Keeper",
                (x - 35, -109, side * 462),
                (x + 35, -109, side * 462),
                7,
                edge,
            )
    # Only three blades remain above the crawl opening. Hem both edges.
    for h in (413, 381, 349):
        plate("Airfoil", 0, h, 0, 876, 7, 99, blued, 2).rotation_euler.x = 0.28
        rod("Hem", (-435, -47, h - 13.5), (435, -47, h - 13.5), 4, zinc)
    plate("Data plate", 0, 493, 98, 189, 38, 5, iron, 2)
    for i, w in enumerate([68, 82, 47]):
        plate("Etch", -71 + w / 2, 500 - i * 7, 101, w, 2, 1, edge)
    for x in (27, 41, 55, 69):
        plate("Service bands", x, 493, 101, 7, 23, 1, yellow).rotation_euler.y = 0.38
    for i in range(13):
        plate(
            "Abrasion",
            -337 + i * 53,
            -431,
            36 + (i % 4) * 7,
            2 + i % 3,
            1.2,
            57 - i * 2,
            edge,
        )


def seam():
    model("AF-13", "Slip joint")
    frame(
        "Flange",
        [
            (664, 614, -24),
            (664, 614, 24),
            (590, 562, 24),
            (580, 553, 14),
            (580, 553, -14),
            (590, 562, -24),
        ],
        blued,
    )
    frame(
        "Gasket", [(587, 560, -6), (587, 560, 6), (576, 549, 6), (576, 549, -6)], iron
    )
    for d in (-1, 1):
        for x in (-1, 1):
            for h in (-1, 1):
                # Corner clamp with a folded return.
                plate("Clamp", 599 * x, 568 * h, 24 * d, 39, 42, 7, zinc, 3)
                rod(
                    "Stud",
                    (599 * x, -26 * d, 568 * h),
                    (599 * x, -33 * d, 568 * h),
                    10,
                    edge,
                    6,
                )
        for h in (-1, 1):
            plate("S-cleat", 0, 575 * h, 23 * d, 1032, 10, 7, zinc, 1)


def liner():
    model("AF-12", "Cross-broken duct liner")
    # A shallow diamond pressed into a single sheet stiffens each wall.
    v = [(-610, 0, -591), (610, 0, -591), (610, 0, 591), (-610, 0, 591), (0, -15, 0)]
    # Distinct reflection values reveal the break even in indirect light.
    for i, tone in enumerate([0.306, 0.37, 0.435, 0.33]):
        brush = material(
            "Mill finish " + str(i), (tone, tone + 0.043, tone + 0.038), metal=0.74
        )
        shape("Folded pan", [v[i], v[(i + 1) % 4], v[4]], [(0, 1, 2)], brush)
    for sign in (-1, 1):
        plate("Lock seam", sign * 590, 0, 9, 38, 1187, 23, blued, 2)
        plate("Return", sign * 575, 0, 21, 9, 1187, 5, edge)
        plate("Fold", 0, sign * 563, 10, 1148, 65, 24, blued, 2)
        plate("Crease", 0, sign * 537, 23, 1148, 7, 5, zinc)
        for i in (-2, -1, 0, 1, 2):
            fastener(i * 238, sign * 559, 22, 7, edge, False)
        for z in (-391, 0, 391):
            fastener(sign * 589, z, 20, 6, zinc, False)


def deck():
    model("AF-60", "Stiffened floor pan")
    block("Base", (0, 0, 0), (1224, 1224, 4), zinc, 1)
    for sign in (-1, 1):
        for x in (337, 439):
            # A pressed, radiused bead ends short of the transverse joint.
            block("Bead", (x * sign, 0, 4), (26, 1068, 9), zinc, 4)
        block("Fold", (555 * sign, 0, 5), (50, 1216, 8), blued, 2)
        for y in (-488, -175, 175, 488):
            rod("Rivet", (555 * sign, y, 8), (555 * sign, y, 13), 8, edge, 8)
        for i in range(6):
            block(
                "Scuff",
                (sign * (91 + i * 26), 157 * ((i % 3) - 1), 2.1),
                (1 + i % 2, 96 + i * 47, 0.6),
                blued,
                0,
            ).rotation_euler.z = sign * 0.029 * i


def rung():
    model("LD-77", "Splined tread")
    # Extrude an alternating crown. The lands are broad enough to catch a torch.
    profile = []
    for j in range(12):
        for t, r in [(0, 20), (0.19, 23), (0.63, 23), (0.82, 20)]:
            a = (j + t) * tau / 12
            profile.append((cos(a) * r, sin(a) * r))
    n = len(profile)
    v = [(x, y, z) for x in (-316, 316) for y, z in profile]
    shape(
        "Knurl", v, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], zinc
    )
    for sign in (-1, 1):
        for label, a, b, r, m in [
            ("Tang", 308, 383, 21, blued),
            ("Ferrule", 303, 339, 29, iron),
            ("Bead", 300, 306, 28, edge),
            ("Weld", 334, 344, 32, blued),
        ]:
            rod(label, (a * sign, 0, 0), (b * sign, 0, 0), r, m, 12)


def anchor():
    model("LD-28", "Wall saddle")
    plate("Shim", 0, 0, -132, 172, 177, 17, iron, 3)
    plate("Backplate", 0, 0, -118, 170, 174, 16, zinc, 4)
    for x in (-56, 56):
        for z in (-54, 54):
            fastener(x, z, -110, 12, edge)
    for x in (-27, 27):
        plate("Channel", x, 0, 1, 12, 78, 227, blued, 3)
    plate("Web", 0, 0, 2, 51, 13, 228, zinc, 2)
    rod("Collar", (0, -140, -48), (0, -140, 48), 46, zinc, 16)
    for h in (-39, 39):
        rod("Seam", (0, -140, h - 4), (0, -140, h + 4), 47, blued, 16)
    plate("Clamp", 0, 0, 184, 47, 62, 14, blued, 3)
    fastener(0, 0, 191, 12, edge)


def grip():
    model("LD-40", "Handhold")
    lathe(
        "Boot",
        0,
        0,
        [
            (1, -200),
            (41, -200),
            (45, -192),
            (42, -173),
            (40, 166),
            (46, 182),
            (45, 196),
            (38, 203),
            (1, 203),
        ],
        rubber,
        20,
    )
    for i in range(14):
        z = -161 + i * 24
        rod("Rib", (0, 0, z), (0, 0, z + 10), 44, rubber if i % 4 else iron, 16)
    for h in (-196, 184):
        rod("Band", (0, 0, h), (0, 0, h + 11), 46, yellow, 20)
    rod("Plug", (0, 0, 201), (0, 0, 211), 39, blued, 20)


def shoe():
    model("LD-19", "Cantilever foot")
    plate("Pad", 0, -18, 0, 194, 8, 235, iron, 3)
    plate("Flange", 0, 4, 0, 194, 36, 235, zinc, 5)
    plate("Spine", 0, 49, 195, 83, 70, 478, blued, 4)
    for sign in (-1, 1):
        block(
            "Gusset", (sign * 28, -239, 136), (12, 414, 51), zinc, 3
        ).rotation_euler.x = -0.42
    rod("Socket", (0, -415, 13), (0, -415, 286), 51, yellow, 20)
    for z in (25, 242, 276):
        rod("Hoop", (0, -415, z), (0, -415, z + 11), 54, blued, 20)
    fastener(0, 122, 462, 13, edge)


def guard():
    model("LD-83", "Hatch guard")
    for x in (-825, 825):
        bend(
            "Safety rail",
            [
                (x, -810, 72),
                (x, -810, 812),
                (x, -782, 895),
                (x, -704, 930),
                (x, 704, 930),
                (x, 782, 895),
                (x, 810, 812),
                (x, 810, 72),
            ],
            28,
            yellow,
        )
        rod("Mid rail", (x, -810, 480), (x, 810, 480), 24, yellow, 14)
        for y in (-810, 810):
            block("Deck plate", (x, y, 57), (89, 186, 20), blued, 3)
            for sign in (-1, 1):
                rod(
                    "Fixing",
                    (x, y + sign * 67, 66),
                    (x, y + sign * 67, 78),
                    13,
                    edge,
                    6,
                )
            for a, b, r, m in [
                (64, 165, 39, zinc),
                (152, 169, 41, iron),
                (442, 518, 33, blued),
                (447, 456, 35, zinc),
                (504, 513, 35, zinc),
            ]:
                rod("Coupling", (x, y, a), (x, y, b), r, m, 14)
        for y in (-625, 625):
            rod("Reflector", (x, y - 41, 930), (x, y + 41, 930), 29, blued, 14)
        for y in (-703, 703):
            rod("End ferrule", (x, y - 13, 930), (x, y + 13, 930), 31, zinc, 14)
        block("Tread strip", (x, 0, 49), (79, 1410, 4), iron, 1)
        for i in range(-5, 6):
            block(
                "Diagonal", (x, i * 122, 52), (78, 65, 2), yellow, 0
            ).rotation_euler.z = 0.32
    for h, d in [(480, 810), (930, 683)]:
        rod("Rear rail", (-825, d, h), (825, d, h), 25, yellow, 16)
        for sign in (-1, 1):
            rod("Weld", (sign * 781, d, h), (sign * 813, d, h), 31, blued, 14)


if game:
    for create in (vent, seam, liner, deck, rung, anchor, grip, shoe, guard):
        create()
        finish(0, 0, 0)
else:
    vent()
    finish(-1390, -576, 0, 600)
    # Show the access frame fitted over a real opening.
    liner()
    finish(-1390, 746, 0, 620)
    for sign in (-1, 1):
        liner()
        finish(-1390 + sign * 618, 86, -sign * pi / 2, 622)
    # A cutaway of one horizontal cell, with both joint faces exposed.
    for y in (-574, 746):
        seam()
        finish(95, y, 0, 622)
    for sign in (-1, 1):
        liner()
        finish(95 + sign * 618, 86, -sign * pi / 2, 622)
    for x in (-1390, 95):
        deck()
        finish(x, 86, 0, 25)
    model("AF-00", "Service bay")
    stone = material("Stone", (0.169, 0.16, 0.14), 12)
    for x in (-1390, 95):
        for z in (12, 1232):
            plate("Skin", x, z, -86, 1240, 23, 1320, blued, 3)
    for x in (-1940, -840):
        plate("Jamb", x, 625, 576, 180, 1250, 152, stone, 2)
    for z, h in [(69.5, 139), (1155.5, 189)]:
        plate("Sill", -1390, z, 576, 920, h, 152, stone, 2)
    plate(
        "Concrete",
        1450,
        911,
        -380,
        1160,
        1822,
        168,
        stone,
        3,
    )
    for x in (1084, 1816):
        rod("Stile", (x, 16, 0), (x, 16, 2872), 38, yellow, 20)
    for dx in (-825, 825):
        block("Edge", (1450 + dx, -604, 1798), (90, 1950, 48), zinc, 1)
    block("Landing", (1450, 488, 1772), (1740, 384, 100), stone, 3)
    finish(0, 0, 0)
    guard()
    finish(1450, -604, pi, 1774)
    for h in range(240, 1798, 292):
        rung()
        finish(1450, 7, 0, h)
    for x in (1084, 1816):
        for h in (190, 1040, 1680):
            anchor()
            finish(x, 156, 0, h)
        shoe()
        finish(x, 431, 0, 1844)
        grip()
        finish(x, 16, 0, 2665)
render("Access", (0.04, 0, 1.26), (2.61, -9.62, 3.6))
