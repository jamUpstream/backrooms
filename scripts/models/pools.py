"""Pool Rooms. Millimetres. +Z is up and -Y faces into the basin."""

import sys
from pathlib import Path
from math import pi, tau, sin, cos

sys.path.insert(0, str(Path(__file__).parent))
import workshop
from workshop import (
    s,
    game,
    model,
    finish,
    material,
    block,
    rod,
    iron,
    ink,
    nickel,
    lathe,
    stamp,
    bend,
    render,
    brass,
)

s.name = "Pool Rooms | Basin hardware"
steel = material("Brushed stainless", (0.347, 0.4, 0.384), 5, 0.72, 0.27)
chrome = material("Mirror polish", (0.532, 0.606, 0.592), 5, 0.85, 0.2)
satin = material("Passivated steel", (0.202, 0.252, 0.233), 5, 0.66, 0.368)
rubber = material("Grip rubber", (0.028, 0.054, 0.046), 6, 0, 0.69)
verdigris = material("Oxidised bronze", (0.088, 0.158, 0.124), 5, 0.38, 0.57)
shadow = material("Recess", (0.009, 0.014, 0.012), 6)
porcelain = material("Porcelain", (0.617, 0.682, 0.625), 6, 0, 0.29, swatch=(0.312, 0.363, 0.328))
copper = material("Aged copper", (0.324, 0.143, 0.052), 5, 0.57, 0.39)
plastic = material("Tinted resin", (0.543, 0.675, 0.559), 6, 0, 0.321, swatch=(0.27, 0.358, 0.304))
label = material("Bath label", (0.029, 0.191, 0.193), 6, 0, 0.393, 1, (1, 1, 1))
amber = material("Honey acrylic", (0.506, 0.271, 0.064), 6, 0, 0.314)
tea = material("Amber shadow", (0.206, 0.082, 0.019), 6)
deck = 1130
ladder = -793


def face(name, x, h, d, w, height, depth, m, b=0):
    return block(name, (x, -d, h), (w, depth, height), m, b)


def stud(x, y, z, r=9):
    rod("Socket screw", (x, y, z - 2), (x, y, z + 2), r, nickel, 10)
    rod("Hex socket", (x, y, z + 1.8), (x, y, z + 2.6), r * 0.54, iron, 6)


def disc(name, x, h, d, r, length, m, n=16):
    return rod(name, (x, -d, h), (x, -d - length, h), r, m, n)


# Same flanged socket on the vertical lining and on the coping. The tube
# axis is local -Y and the datum is the centre of the steel plate.
for side in (-1, 1) if not game else (-1,):
    x = ladder + 320 * side
    for i in range(1 if game else 3):
        model("PF-15", "Ladder foot")
        disc("Gasket", 0, 0, -13, 77, 6, rubber, 24)
        disc("Plate", 0, 0, -8, 75, 16, steel, 24)
        section = [
            (75, 6),
            (73, 10),
            (50, 12),
            (46, 17),
            (43, 25),
            (43, 46),
            (40, 49),
            (29, 49),
            (27, 43),
        ]
        cap = lathe("Pressed bell", 0, 0, section, chrome, 24)
        cap.rotation_euler.x = pi / 2
        disc("Seal", 0, 0, 47, 33, 5, rubber, 20)
        for k in range(4):
            t = k * pi / 2
            u, v = 60 * cos(t), 60 * sin(t)
            disc("Washer", u, v, 9, 10, 3, satin, 10)
            disc("Anchor nut", u, v, 11, 8, 6, nickel, 6)
            disc("Thread", u, v, 16, 4, 3, iron, 8)
        if i == 0:
            if not game:
                workshop.root.rotation_euler.x = -pi / 2
            finish(x, 290, 0, deck + 13)
        else:
            finish(x, -11, 0, deck - 640 if i == 1 else deck - 320)


# Slim extruded step. The end sleeves meet the 57 mm rails on 640 mm centres.
for i in range(1 if game else 3):
    model("PR-64", "Ladder tread")
    block("Folded step", (0, 0, -3), (592, 78, 29), steel, 6)
    block("Non-slip inlay", (0, 0, 11), (527, 65, 7), rubber, 3)
    for j in range(-2, 3):
        block("Ridge", (0, j * 12, 15), (515, 6, 4), ink, 0)
    for side in (-1, 1):
        x = side * 320
        rod("Ferrule", (side * 271, 0, 0), (side * 314, 0, 0), 23, satin, 12)
        rod("Clamp", (x, 0, -26), (x, 0, 26), 34, chrome, 16)
        disc("Pin", x, 0, 32, 9, 4, iron, 8)
        disc("Fastener", x, 0, 35, 6, 3, nickel, 6)
    finish(ladder, -230, 0, deck - 160 - 320 * i)


model("PL-69", "Submersible wall light")
# The game supplies the luminous lens between the gasket and guard.
face("Neoprene seal", 0, 0, 4, 690, 320, 9, ink, 4)
face("Cast housing", 0, 0, 50, 681, 311, 92, satin, 21)
face("Rolled bezel", 0, 0, 100, 663, 297, 34, chrome, 12)
face("Lens seal", 0, 0, 117, 588, 235, 14, rubber, 6)
if not game:
    lens = material("Frosted lens", (0.55, 0.83, 0.86), 6)
    bs = lens.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Emission Color"].default_value = (0.47, 0.888, 1, 1)
    bs.inputs["Emission Strength"].default_value = 2
    face("Sealed glass", 0, 0, 120, 560, 210, 32, lens, 10)
for side in (-1, 1):
    for u in range(-2, 3):
        disc("Fastener", 132 * u, side * 133, 115, 6, 6, iron, 10)
        disc("Cap", 132 * u, side * 133, 120, 4, 3, nickel, 6)
    face("Rail mount", side * 308, 0, 128, 20, 239, 29, steel, 6)
    for v in (-85, 85):
        disc("Stud", side * 308, v, 141, 7, 7, iron, 8)
for v in (-49, 49):
    rod("Cage", (-313, -144, v), (313, -144, v), 5, steel, 10)
for i in range(-2, 3):
    u = i * 122
    bend(
        "Bow",
        [
            (u, -115, -130),
            (u, -145, -111),
            (u, -149, -83),
            (u, -149, 83),
            (u, -145, 111),
            (u, -115, 130),
        ],
        4,
        chrome,
    )
finish(337, 0, 0, 675)


model("PG-10", "Sump strainer")
block("Drain throat", (0, 0, 6), (963, 963, 12), shadow, 6)
for axis in range(2):
    for side in (-1, 1):
        pos = (side * 468, 0, 37) if axis == 0 else (0, side * 468, 37)
        block("Rim", pos, (64, 1000, 74) if axis == 0 else (874, 64, 74), satin, 6)
        for shift in (-406, 0, 406):
            x, y = (side * 468, shift) if axis == 0 else (shift, side * 468)
            rod("Oxide", (x, y, 73), (x, y, 75), 18, verdigris, 12)
            stud(x, y, 76, 12)
for y in (-345, 0, 345):
    block("Crossbar", (0, y, 28), (887, 34, 32), iron, 3)
for j in range(-8, 9):
    block("Grate", (j * 52, 0, 55), (23, 886, 33), steel, 4)
for side in (-1, 1):
    block("Bridge", (0, side * 202, 49), (888, 16, 35), satin, 2)
finish(319, -697, 0)


model("PB-24", "Lost bottle")


# Turn the profile on its side. The two moulded ribs carry the bottle on the tiles.
def bottle(name, profile, m):
    o = lathe(name, 0, 0, profile, m, 24)
    o.rotation_euler.x = pi / 2
    o.location.z = 0.049


bottle(
    "Body",
    [
        (1, -79),
        (27, -78),
        (37, -85),
        (44, -85),
        (48, -79),
        (48, -58),
        (49, -56),
        (49, -52),
        (47, -49),
        (47, 50),
        (49, 53),
        (49, 57),
        (47, 60),
        (45, 73),
        (38, 82),
        (22, 91),
        (20, 103),
        (22, 105),
        (22, 110),
    ],
    plastic,
)
disc("Bottom", 0, 49, -80, 7, 2, plastic, 12)
bottle("Sleeve", [(47, -46), (48, -44), (48, 43), (47, 46)], label)
for k in (-38, 32):
    bottle("Trim", [(48.4, k), (48.4, k + 3)], porcelain)
bottle("Closure", [(20, 108), (25, 109), (25, 133), (22, 138), (1, 138)], label)
disc("Top", 0, 49, 136, 2, 2, label, 12)
for i in range(18):
    t = i * tau / 18
    disc("Knurl", 25 * cos(t), 49 + 25 * sin(t), 112, 1.2, 18, label, 6)
stamp("08", 0, 2, 97.2, 17, porcelain).rotation_euler.x = 0
finish(-986, -904, 0.84)


model("SC-16", "Vented soap box")
block("Container", (0, 0, 21), (105, 163, 42), tea, 12)
block("Lip", (0, 0, 43), (108, 166, 9), amber, 4)
block("Soap", (0, 0, 47), (86, 141, 10), porcelain, 4)
for t in (-1, 1):
    block("Side", (t * 47, 0, 53), (14, 159, 18), amber, 5)
    block("End", (0, t * 69, 53), (99, 24, 18), amber, 5)
for j in range(-3, 4):
    block("Vent rib", (0, j * 17, 56), (87, 10, 12), amber, 3)
block("Catch", (0, -82, 41), (32, 7, 14), tea, 3)
for t in (-1, 1):
    rod("Hinge", (t * 16, 79, 44), (t * 42, 79, 44), 6, tea, 12)
finish(-684, -1117, -0.49)


model("KR-12", "Changing room keys")
# The tag and the key are joined by a split ring, laid almost flat.
bend(
    "Ring", [(27 * cos(i * tau / 12), 27 * sin(i * tau / 12), 4.5) for i in range(12)], 2.5, nickel, True
)
lathe("Bow", 0, -34, [(14, 0), (14, 5), (8, 5), (8, 0), (14, 0)], brass, 20)
block("Shank", (0, -66, 2.5), (8, 48, 5), brass, 1)
for j, w in enumerate((9, 5, 11)):
    block("Ward", (w / 2, -76 - 6 * j, 2.5), (w + 5, 4, 5), brass, 0.6)
block("Tag", (-29, 30, 3), (30, 56, 6), label, 4).rotation_euler.z = 0.6
rod("Eyelet", (-18, 10, 6), (-18, 10, 7), 5, copper, 12)
stamp("17", -31, 32, 6.3, 15, porcelain).rotation_euler = (0, 0, 0.6)
finish(-395, -943, 0.28)

if not game:
    model("Preview", "Tiled wall and adjustable rails")
    tile = material("Sea glass", (0.213, 0.381, 0.384), 4, 0, 0.39)
    grout = material("Grout", (0.133, 0.163, 0.171), 3)
    block("Wall", (-120, 261, 565), (2360, 502, 1130), grout, 3)
    for i in range(12):
        for j in range(6):
            block("Tile", (-120 + (i - 5.5) * 196, 7, 94 + j * 188), (193, 14, 185), tile, 2)
    for side in (-1, 1):
        x = ladder + side * 320
        for y, z in ((290, deck), (-230, 0)):
            rod("Upright", (x, y, z), (x, y, deck + 600), 28.5, steel)
            rod("Ferrule", (x, y, deck + 569), (x, y, deck + 631), 32.5, chrome)
        bend(
            "Return",
            [(x, 30 + 260 * cos(i * pi / 12), deck + 600 + 260 * sin(i * pi / 12)) for i in range(13)],
            28.5,
            steel,
        )
        for z in (deck - 640, deck - 320):
            rod("Wall stay", (x, -20, z), (x, -230, z), 24, steel)
            rod("Collar", (x, -230, z - 39), (x, -230, z + 39), 36, chrome)
    finish(0, 0, 0)

render("Pools", (-0.14, -0.39, 0.875), (2.63, -7.14, 3.38))
