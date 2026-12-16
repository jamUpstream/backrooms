"""Procedural furniture studio. All modelling dimensions in millimetres.
Run in a factory Blender background process, with -- game for the runtime bake.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    s,
    material,
    game,
    iron,
    ink,
    nickel,
    brass,
    model,
    finish,
    block,
    rod,
    bend,
    stamp,
    bolt,
    render,
)

s.name = "Furniture | Lost property"
red = material("Oxblood lacquer", (0.463, 0.041, 0.016), 13, 0.08, 0.29)
edge = material("Worn cherry", (0.229, 0.018, 0.006), 13, 0.06, 0.46)
linen = material("Olive weave", (0.114, 0.165, 0.132), 9, 0, 0.82, 1, (1, 1, 1))
piping = material("Bound edge", (0.22, 0.23, 0.136), 9, 0, 0.69, 0.34)
kraft = material("Kraft", (0.497, 0.275, 0.106), 9, 0, 0.89, 0.86, (0.88, 0.86, 0.76))
kraft2 = material("Kraft folded", (0.368, 0.176, 0.058), 9, 0, 0.8, 0.76, (0.65, 0.61, 0.58))
paper = material("Freight docket", (0.796, 0.726, 0.528), 9)
tape = material("Gummed packing tape", (0.64, 0.4, 0.161), 6, 0, 0.28)
pine = material("Raw pine", (0.48, 0.265, 0.106), 13, 0, 0.7, 0.75, (0.89, 0.85, 0.80))
heart = material("Heartwood", (0.274, 0.13, 0.055), 13, 0, 0.75, 0.5, (0.52, 0.44, 0.39))
gold = material("Slatted softwood", (0.562, 0.334, 0.15), 13, 0.03, 0.58, 0.46, (1, 0.95, 0.86))
enamel = material("Slate enamel", (0.126, 0.181, 0.213), 5, 0.32, 0.364, 1, (1, 1, 1))
trim = material("Pressed lip", (0.073, 0.104, 0.12), 5, 0.29, 0.38, 0.82, (0.52, 0.49, 0.47))
inner = material("Phosphate", (0.041, 0.057, 0.061), 5, 0.29, 0.54)
rust = material("Bare edge", (0.236, 0.101, 0.043), 15, 0, 0.91)


# The separate ball rests at 301 mm. The seat has a continuous flat crown.
model("CH-01", "Nursery chair")
block("Bent seat", (0, 0, 281), (300, 288, 40), red, 13)
block("Seat moulding", (0, 0, 264), (293, 279, 12), edge, 5)
for side in [-1, 1]:
    for end in [-1, 1]:
        x = side * 125
        y = end * 119
        rod("Leg", (x, y, 8), (x, y, 261), 16, red)
        rod("Glide", (x, y, 0), (x, y, 18), 16.5, ink)
        for h in [24, 245]:
            rod("Ferrule", (x, y, h), (x, y, h + 8), 16.4, brass)
    rod("Back stile", (x, 119, 297), (x, 119, 583), 16, red)
    rod("End cap", (x, 119, 580), (x, 119, 591), 15.6, edge)
    rod("Stretcher", (x, -119, 125), (x, 119, 125), 9, edge)
    rod("Cross tie", (-125, 119 * side, 106), (125, 119 * side, 106), 8.5, red)
    block("Apron", (0, 112 * side, 237), (249, 19, 52), red, 4)
    for h in [239, 386, 541]:
        bolt(x, -134 if h == 239 else 101, h, 5, brass)
for h in (386, 541):
    block("Back slat", (0, 120, h), (280, 28, 62), red, 9)
    for delta in [-22, 22]:
        block("Routed reveal", (0, 105.6, h + delta), (215, 2, 2), edge, 0.74)
    for i in range(3):
        block("Scuff", (-78 + 19 * i, 105.7, h + 8 - i * 4), (13 + i * 4, 1, 1.8), heart, 0, -0.27)
finish(-1530, -280, -0.36)

model("CH-02", "Visitor chair")
for side in [-1, 1]:
    x = 203 * side
    bend(
        "Cantilever runner",
        [
            (x, 226, 20),
            (x, -161, 20),
            (x, -197, 28),
            (x, -214, 65),
            (x, -214, 341),
            (x, -204, 374),
            (x, -174, 394),
            (x, 168, 394),
            (x, 199, 410),
            (x, 209, 446),
            (x, 217, 739),
        ],
        15.5,
        nickel,
    )
    for y in [-166, 209]:
        block("Runner shoe", (x, y, 17), (40, 51, 34), ink, 7)
    rod("End plug", (x, 222, 20), (x, 238, 20), 16, ink)
    for h in [594, 722]:
        rod("Mount", (x, 209, h), (x, 253, h), 13, iron)
        rod("Cap screw", (x, 248, h), (x, 258, h), 9, nickel)
    rod("Cross rail", (-203, side * 130, 394), (203, side * 130, 394), 12, iron)
block("Undertray", (0, 0, 406), (482, 430, 35), iron, 13)
block("Seat cushion", (0, 0, 455), (492, 446, 106), linen, 42)
for z in (437, 474):
    bend(
        "Seat welt",
        [
            (-200, -221, z),
            (200, -221, z),
            (232, -210, z),
            (245, -174, z),
            (245, 174, z),
            (233, 208, z),
            (200, 221, z),
            (-200, 221, z),
            (-233, 208, z),
            (-245, 174, z),
            (-245, -174, z),
            (-232, -210, z),
        ],
        3.1,
        piping,
        True,
    )
for z in [722]:
    block("Back cushion", (0, 207, z), (490, 84, 361), linen, 36).rotation_euler.x = -0.053
    for y in [189, 225]:
        bend(
            "Back welt",
            [
                (-201, y - 8, 543),
                (201, y - 8, 543),
                (233, y - 7, 552),
                (244, y - 7, 583),
                (244, y + 7, 862),
                (232, y + 7, 892),
                (201, y + 8, 901),
                (-201, y + 8, 901),
                (-232, y + 7, 892),
                (-244, y + 7, 862),
                (-244, y - 7, 583),
                (-233, y - 7, 552),
            ],
            2.8,
            piping,
            True,
        )
for x in (-148, 0, 148):
    for z in [673, 797]:
        y = 165 + (z - 722) * 0.053
        rod("Tuft", (x, y + 4, z), (x, y - 2, z), 9, piping)
        rod("Covered button", (x, y, z), (x, y - 4, z), 6.3, linen)
finish(-1090, 104, -0.24)
# The carton and crate are scaled to each generated collision envelope.
model("BX-01", "Sealed carton")
block("Corrugated board", (0, 0, 173), (516, 420, 344), kraft, 5)
for side in [-1, 1]:
    block("Folded top flap", (side * 129, 0, 344), (256, 420, 4), kraft2, 1.2)
    block("Gummed edge", (side * 222, 0, 346), (45, 419, 1.2), tape, 0.32)
    block("Tape return", (0, side * 210.7, 280), (71, 1.8, 130), tape, 0.48)
    block("Tape return", (0, side * 210.7, 33), (71, 1.8, 64), tape, 0.48)
    block("Corner fold", (side * 249, -210.4, 172), (3, 1, 330), kraft2, 0)
    block("Carry cutout", (side * 258, 0, 269), (1.4, 142, 34), heart, 0.68)
    block("Carry flap", (side * 258.5, 0, 276), (1.8, 135, 21), kraft2, 0.79)
    for x in [-155, 155]:
        block("Binding", (x, 210.3, 180), (7, 1.4, 308), kraft2, 0)
block("Center seal", (0, 0, 346), (72, 423, 2), tape, 0.73)
block("Flap joint", (0, 0, 346.88), (3, 414, 0.24), heart, 0)
block("Consignment note", (-139, -210.97, 213), (154, 1.95, 115), paper, 0.78, -0.055)
stamp("STORE  04", -139, -212.24, 247, 17, ink)
for i in range(25):
    block(
        "Barcode",
        (-191 + i * 4.3, -212.24, 207),
        (1.3 + (i * 7 % 5) * 0.46, 0.26, 29 + (i % 3) * 3),
        ink,
        0,
    )
for i in range(2):
    block("Lot rule", (-145, -212.24, 175 + 6 * i), (96, 0.27, 1.9), iron, 0)
# Packing pictogram and stencil ink.
for side in [-1, 1]:
    x = 142 + side * 25
    block("This way up", (x, -210.44, 202), (8, 1.1, 49), ink, 0)
    for k in [-1, 1]:
        block("Arrow tip", (x + 9 * k, -210.5, 218), (7, 1.1, 29), ink, 0, -k * 0.75)
block("Base mark", (142, -210.4, 172), (93, 1, 7), ink, 0)
stamp("04", 139, -210.99, 99, 54, heart)
finish(-518, -404, 0.24)

model("BX-02", "Shipping crate")
block("Lining", (0, 0, 431), (1224, 1030, 744), ink, 6)
for j in range(8):
    x = (j - 3.5) * 153
    block("Lid board", (x, 0, 799), (151, 1060, 44), heart if j % 3 == 1 else pine, 3)
    for side in [-1, 1]:
        block("Board", (x, side * 524, 431), (151, 32, 740), pine if j % 3 else heart, 2)
for side in [-1, 1]:
    for j in range(7):
        block("End board", (side * 622, (j - 3) * 153, 431), (38, 151, 740), pine if j % 3 else heart, 2)
    for h in [85, 776]:
        block("Long batten", (0, side * 564, h), (1370, 52, 118), gold, 3)
        block("End batten", (side * 663, 0, h), (44, 1074, 118), gold, 3)
    for end in [-1, 1]:
        block("Upright", (side * 619, end * 563, 430), (131, 53, 574), gold, 3)
        for z in (74, 786):
            block("Corner strap", (side * 620, end * 582, z), (126, 8, 85), iron, 1)
            block("Bent return", (side * 679, end * 524, z), (8, 126, 85), iron, 1)
            for t in [-1, 1]:
                rod(
                    "Coach bolt",
                    (side * 620 + 35 * t, end * 579, z),
                    (side * 620 + 35 * t, end * 589, z),
                    10,
                    nickel,
                    6,
                )
    block("Diagonal", (0, side * 564, 430), (1182, 46, 99), pine, 3, -0.417 * side)
    block("End brace", (side * 660, 0, 430), (40, 1012, 98), gold, 3).rotation_euler.x = 0.48 * side
    block("Lid cleat", (0, side * 484, 837), (1338, 129, 46), gold, 3)
for x in [-556, 0, 556]:
    block("Runner", (x, 0, 33), (129, 1158, 66), heart, 3)
    for side in [-1, 1]:
        rod("Bolt", (x, side * 484, 852), (x, side * 484, 860), 10, iron, 8)
block("Stencil panel", (-312, -543, 320), (310, 6, 129), pine, 1)
stamp("B - 17", -312, -546.55, 320, 76, ink)
finish(486, 136, -0.11)

# Front faces -Y. The barrel axis is +202 mm, on the right as seen from the aisle.
# Shell, number, wear and fixed hinge parts regenerate per bank in the game.
model("LK-02", "Double louvre locker")


def steel(name, x, h, depth, w, height, thick, mat=enamel, b=1):
    return block(name, (x, -depth, h), (w, thick, height), mat, b)


for bottom, top in [(117.5, 214), (516, 1525), (1827, 1925)]:
    steel("Folded panel", 0, (bottom + top) / 2, 9, 398, top - bottom, 16, b=1.45)
for side in [-1, 1]:
    steel("Return", side * 190, 1021, -9, 14, 1806, 21, trim)
    steel("Pressed reveal", side * 176, 1021, 17.5, 4, 1736, 2.4, trim, 0.63)
    steel("Edge bead", side * 181, 1021, 17.2, 2.1, 1722, 1.5, enamel, 0.68)
for mid in [365, 1676]:
    for side in [-1, 1]:
        steel("Jamb", side * 160.5, mid, 9, 77, 302, 16)
        steel("Louvre stile", side * 131, mid, 24, 19, 310, 20, trim, 2)
        steel("Louvre rail", 0, mid + side * 160, 24, 283, 20, 20, trim, 2)
        steel("Folded seam", 0, mid + side * 172, 18, 289, 5, 5, enamel, 1.7)
        for end in [-1, 1]:
            bolt(111 * end, -34, mid + side * 160, 4.6, nickel)
    for j in range(8):
        h = mid + (j - 3.5) * 37
        # Sloping slats with folded noses. The middle slit is centred at eye height.
        steel("Vent", 0, h, 9, 246, 7, 31, inner, 0.86).rotation_euler.x = 0.39
        steel("Hem", 0, h - 5.65, 22, 246, 4, 5, trim, 1)
for h in (258, 985, 1783):
    steel("Hinge leaf", 181, h, 21.5, 41, 56, 9, iron, 1.4)
    rod("Hinge knuckle", (202, -23, h - 27), (202, -23, h + 27), 11, nickel)
    for k in [-1, 1]:
        bolt(175, -26, h + 16 * k, 4, brass)
steel("Latch surround", -105, 1016, 20, 98, 239, 10, nickel, 4.4)
steel("Recess", -105, 1036, 25, 82, 177, 7, ink, 3)
steel("Inset well", -105, 1036, 28, 70, 159, 4, iron, 1.4)
bend(
    "Pull",
    [
        (-105, -23, 971),
        (-105, -50, 971),
        (-105, -67, 987),
        (-105, -67, 1086),
        (-105, -50, 1101),
        (-105, -23, 1101),
    ],
    10,
    nickel,
)
rod("Key cylinder", (-105, -21, 924), (-105, -38, 924), 17, iron)
rod("Lock", (-105, -34, 924), (-105, -41, 924), 13, brass)
steel("Keyway", -105, 924, 41.5, 4, 16, 2, ink, 0.74)
steel("Catch", -105, 1016, -12, 59, 165, 28, iron)
steel("Latch bolt", -150, 1016, -19, 87, 22, 12, nickel)
steel("Number plate", 0, 1413, 21, 162, 84, 9, iron, 2)
steel("Card", 0, 1413, 26, 144, 64, 4, paper, 1)
if not game:
    stamp("17", 0, -28.3, 1413, 59, ink)
    for side in (-1, 1):
        bolt(62 * side, -28, 1413, 3, iron)
        steel("Side", side * 210, 1012, -235, 19, 1950, 470, trim)
        steel("Face flange", side * 209, 1010, 2, 20, 1890, 18, enamel)
    steel("Back", 0, 1030, -461, 440, 1940, 18, inner)
    steel("Base", 0, 47, -235, 409, 94, 423, iron)
    steel("Sill", 0, 102, -235, 440, 22, 490, enamel)
    steel("Head", 0, 1970, -235, 440, 60, 494, enamel)
    steel("Head reveal", 0, 1932, -9, 423, 20, 14, iron)
    steel("Shelf", 0, 1880, -235, 420, 15, 450, inner)
    for h in (258, 985, 1783):
        rod("Barrel", (202, -23, h - 51), (202, -23, h + 51), 9.5, iron)
        steel("Anchor", 210, h, 14, 18, 93, 15, inner)
    for i in range(19):
        steel(
            "Oxidation",
            (i * 73 % 354) - 177,
            133 + (i * 17 % 45),
            17.7,
            6 + i % 5 * 4,
            2 + i % 4,
            2,
            rust,
            0.56,
        )
finish(1585, -189, 0.34)

render("Furniture")
