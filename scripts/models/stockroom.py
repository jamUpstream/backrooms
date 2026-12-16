"""Stockroom equipment, millimetres. The hand truck loads towards -Y.
The gondola runs along Y and serves an aisle on either side.
"""

import sys
from math import sin, cos, pi, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    s,
    material,
    game,
    iron,
    ink,
    nickel,
    model,
    finish,
    shape,
    lathe,
    block,
    rod,
    bend,
    stamp,
    bolt,
    render,
)

s.name = "Stockroom | Receiving and dry goods"
ochre = material("Baked safety orange", (0.76, 0.225, 0.028), metal=0.26, rough=0.38)
shade = material("Weld heat", (0.35, 0.078, 0.01), metal=0.41)
oxide = material("Exposed oxide", (0.193, 0.067, 0.029), metal=0.32)
steel = material("Mild steel", (0.213, 0.206, 0.19), metal=0.72)
rubber = material("Tyre wall", (0.027, 0.027, 0.026), 6, rough=0.74)
grip = material("Scuffed tread", (0.047, 0.045, 0.042), 6, rough=0.71)
bone = material("Linen enamel", (0.65, 0.582, 0.434), 5, 0.23, 0.37, 0.84, (0.878, 0.841, 0.776))
deck = material("Dulled enamel", (0.53, 0.463, 0.312), 5, 0.15, 0.58, 0.87, (0.54, 0.52, 0.46))
flax = material("Recessed rib", (0.409, 0.345, 0.248), 5, 0.23, 0.45, 0.68, (0.54, 0.49, 0.414))
plinth = material("Kick strip", (0.102, 0.105, 0.094), 5, 0.44)
red = material("Ox-blood PVC", (0.255, 0.028, 0.014), 6)
ticket = material("Thermal stock", (0.825, 0.754, 0.57), 9)
printink = material("Faded ink", (0.07, 0.053, 0.04), 6)


def prism(name, profile, depth, mat, axis, b=0):
    # Extrude a counterclockwise section about the chosen axis.
    n = len(profile)
    v = [(t, x, y) if axis == 0 else (x, t, y) for t in depth for x, y in profile]
    f = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        f.append((i, j, j + n, i + n))
    if axis == 1:
        f = [tuple(reversed(face)) for face in f]
    return shape(name, v, f, mat, b=b)


model("HT-25", "Welded sack truck")
# The usable flat is 38 mm above the floor. Only the last 18 mm is chamfered.
prism("Tapered toe", [(-384, 0), (28, 0), (28, 38), (-366, 38), (-384, 6)], (-268, 268), ochre, 0, 2)
prism("Polished ramp", [(-384, 6), (-379, 13), (-366, 38), (-369, 34)], (-265, 265), steel, 0)
# Raised traction strips meet the recessed bottom of the carton mesh.
for i in range(-3, 4):
    block("Pressed channel", (i * 66, -186, 38), (10, 298, 2.2), shade, 0)
    block("Worn edge", (i * 66 - 5.5, -186, 38), (1, 298, 2.2), nickel, 0)
rod("Axle", (-299, 110, 124), (299, 110, 124), 18, steel, 16)
for side in (-1, 1):
    u = side * 178
    bend(
        "Seamless upright",
        [(u, 0, 34), (u, 0, 1180), (u, 19, 1226), (u, 64, 1244), (u, 208, 1244)],
        17.5,
        ochre,
    )
    rod("Handle", (u, 84, 1244), (u, 219, 1244), 23, ink, 16)
    for i in range(7):
        v = 102 + i * 16
        rod("Grip rib", (u, v, 1244), (u, v + 6, 1244), 24, grip, 12)
    for v in (80, 211):
        rod("Grip stop", (u, v, 1244), (u, v + 12, 1244), 26, ink, 16)
    rod("Foot weld", (u, 0, 38), (u, 0, 47), 21, shade)
    prism(
        "Axle carrier",
        [(-7, 46), (120, 89), (143, 129), (8, 242), (-7, 242)],
        (u - 13, u + 13),
        ochre,
        0,
        4,
    )
    rod("Bush", (u - 33, 110, 124), (u + 33, 110, 124), 30, iron, 16)
    bend("Stair runner", [(u, 4, 790), (u, 44, 721), (u, 107, 257), (u, 107, 144)], 13, shade)
    rod("Skid", (u, 56, 722), (u, 120, 262), 12, ink)

    # Lathed hub and tyre, with the local Z axis pointing outboard.
    def turn(name, profile, m, n=28):
        o = lathe(name, 252 * side, 110, profile, m, n)
        o.location.z = 0.124
        o.rotation_euler.y = side * pi / 2

    turn(
        "Pneumatic tyre",
        [
            (69, -27),
            (86, -38),
            (105, -39),
            (119, -30),
            (123, -24),
            (123, 24),
            (119, 30),
            (105, 39),
            (86, 38),
            (69, 27),
            (69, -27),
        ],
        rubber,
        32,
    )
    turn("Raised sidewall", [(89, 38), (91, 40), (94, 40), (96, 38)], grip)
    for i in range(24):
        a = i * tau / 24
        block(
            "Tread block", (252 * side, 110 - 122 * sin(a), 124 + 122 * cos(a)), (49, 22, 4), grip, 0
        ).rotation_euler.x = a
    turn(
        "Split rim",
        [
            (20, -23),
            (71, -31),
            (78, -30),
            (78, 30),
            (72, 33),
            (67, 32),
            (62, 22),
            (39, 23),
            (34, 31),
            (19, 32),
            (19, -23),
        ],
        ochre,
    )
    turn("Bearing race", [(17, 30), (29, 30), (28, 38), (17, 38)], nickel, 16)
    rod("Axle nut", (side * 289, 110, 124), (side * 302, 110, 124), 17, iron, 6)
    for i in range(5):
        a = i * tau / 5
        y, h = 110 + 49 * sin(a), 124 + 49 * cos(a)
        rod("Rim fastener", (side * 273, y, h), (side * 280, y, h), 7, steel, 6)

for j in range(5):
    h = 180 + 231 * j
    block("Cross strap", (0, 1, h), (350, 19, 70), ochre, 3)
    for side in (-1, 1):
        block("Weld bead", (side * 161, -8, h), (8, 6, 65), shade, 2)
        block("Pressed lip", (0, -9, h + side * 27), (307, 6, 6), shade, 1)
    for k in range(3):
        block(
            "Abraded paint",
            ((83 * j + 57 * k) % 218 - 109, -9, h + 17 - k * 16),
            (12 + (j * 27 + k * 21) % 41, 2, 2 + k),
            steel if k == 1 else oxide,
            0,
        )
block("Rating plate", (0, -11, 1104), (177, 4, 43), iron, 2)
stamp("250 KG", 0, -13.6, 1104, 38, ticket)
for x in (-77, 77):
    bolt(x, -13, 1104, 4)
finish(-1140, -285, 0.88)

# One shared upright per bay junction. Twin slots follow a 50 mm pitch.
for end in (1,) if game else (-1, 1):
    model("GS-64", "Slotted post")
    block("Folded post", (0, 0, 966), (112, 64, 1872), flax, 3)
    block("Snap cap", (0, 0, 1905), (115, 65, 14), bone, 2)
    block("Foot", (0, 0, 90), (939, 62, 134), plinth, 3)
    for side in (-1, 1):
        block("Toe cap", (side * 457, 0, 104), (34, 63, 159), steel, 2)
        rod("Leveller", (side * 408, 0, 0), (side * 408, 0, 32), 26, ink, 10)
        block("Index strip", (side * 56, 0, 1032), (3, 57, 1714), bone)
        # Stamp both columns on the face without cutting 136 holes per upright.
        for j in range(34):
            h = 204 + j * 50
            for y in (-16, 16):
                x = side * 58
                corners = [
                    (x, y - 5, h - 13),
                    (x, y + 5, h - 13),
                    (x, y + 5, h + 13),
                    (x, y - 5, h + 13),
                ]
                shape("Slot", corners, [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], ink)
    finish(510 + end * 900 * sin(1.16), end * 900 * cos(1.16), -1.16)

model("GS-18", "Gondola back and base")
block("Recessed plinth", (0, 0, 111), (845, 1736, 182), plinth, 2)
block("Spine", (0, 0, 1045), (74, 1736, 1686), bone, 1)
block("Crown", (0, 0, 1894), (95, 1736, 15), flax, 2)
for side in (-1, 1):
    block("Kick guard", (side * 423, 0, 59), (8, 1736, 45), steel)
    for y in range(-750, 751, 150):
        block("Stamped rib", (side * 40, y, 1044), (8, 16, 1677), flax, 0)
    for h in (223, 1844):
        block("Tie bar", (side * 47, 0, h), (16, 1736, 62), bone, 2)
finish(510, 0, -1.16)

for level in (0,) if game else range(5):
    model("GS-42", "Paired adjustable shelves")
    for side in (-1, 1):

        def strip(name, x, h, w, height, m, b=0):
            block(name, (side * x, 0, h), (w, 1798, height), m, b)

        strip("Deck", 263, 6, 410, 18, deck, 2)
        strip("Rear upstand", 61, 20, 6, 31, flax)
        strip("Front fold", 465, -12, 14, 54, bone, 2)
        strip("Ticket rail", 473, -11, 8, 48, plinth)
        strip("Insert", 477, -12, 2, 40, red)
        for sign in (-1, 1):
            strip("Channel edge", 475, -11 + sign * 24, 10, 4, steel)
            y = sign * 884
            section = [(56, -94), (388, -31), (449, -14), (449, -3), (56, -3)]
            if side < 0:
                section = [(-x, h) for x, h in reversed(section)]
            prism("Hooked bracket", section, (y - 7, y + 7), flax, 1)
            block("Hook", (side * 56, y, -49), (14, 11, 88), steel, 0)
        for x in (161, 361):
            strip("Stiffening fold", x, -10, 26, 14, flax)
    height = 235 + level * 400 + (50 if level == 2 else 0)
    finish(510, 0, -1.16, height)

# Keep tickets separate so the room seed still controls the gaps in each rail.
for index in (0,) if game else range(9):
    model("GS-09", "Shelf ticket")
    block("Paper", (0, -1, 0), (89, 2, 39), ticket, 0)

    def mark(x, h, w, height, m):
        corners = [
            (x + u * w / 2, -2.5, h + v * height / 2) for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        ]
        shape("Print", corners, [(0, 1, 2, 3)], m)

    mark(-27, 9, 28, 9, red)
    for j, w in enumerate((8, 21, 31)):
        mark(-10 - w / 2, -j * 5, w, 2, printink)
    for j in range(12):
        mark(j * 3.5, -3, 1 + j % 3 * 0.59, 19, printink)
    h = index % 5
    u = (index * 397) % 1560 - 780
    finish(
        510 + 478 * cos(1.16) + u * sin(1.16),
        -478 * sin(1.16) + u * cos(1.16),
        pi / 2 - 1.16,
        224 + h * 400 + (50 if h == 2 else 0),
    )

render("Stockroom", (-0.05, 0, 0.924), (1.02, -6.51, 2.57))
