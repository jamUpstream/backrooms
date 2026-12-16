"""Centre-opening passenger lift. +X right, -Y out of wall, +Z up, millimetres."""

import sys
from math import pi
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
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
    stamp,
    bend,
    render,
    brass,
    bolt,
)

s.name = "Passenger lift | EL series"
skin = material("Satin stainless", (0.355, 0.344, 0.295), metal=0.72, rough=0.36)
kick = material("Gunmetal scuff guard", (0.139, 0.132, 0.116), metal=0.68, rough=0.32)
veneer = material("Smoked walnut", (0.255, 0.119, 0.056), 13, rough=0.34)
glass = material("Smoked readout", (0.012, 0.008, 0.006), 6, rough=0.13)
enamel = material("Ivory legend", (0.79, 0.7, 0.51), 6)


def face(name, x, h, d, w, height, depth, m, b=0):
    return block(name, (x, -d, h), (w, depth, height), m, b)


def disc(name, x, h, d, r, length, m, n=16):
    return rod(name, (x, -d, h), (x, -d - length, h), r, m, n)


# The leading edge is at -470. Rotate the whole cassette for the opposite pocket.
for side in (1,) if game else (-1, 1):
    model("EL-94", "Sliding leaf")
    face("Folded carcass", 4, 1115, 0, 932, 2230, 34, kick, 3)
    face("Meeting stile", -458, 1115, 0, 16, 2229, 43, nickel, 2)
    face("Compression seal", -466, 1115, 0, 8, 2228, 37, ink, 1.8)
    for f in (-1, 1):
        face("Skin", 7, 1115, 18 * f, 922, 2228, 5, skin, 2)
        face("Channel", -427, 1115, 21 * f, 32, 2226, 3, iron, 1)
        face("Safety strip", -427, 1115, 22 * f, 19, 2226, 4, kick, 1)
        face("Edge", -414, 1115, 22 * f, 3, 2226, 3, nickel)
        face("Upper reveal", 30, 2159, 21 * f, 878, 68, 4, kick, 1)
        face("Lintel", 30, 2159, 22 * f, 874, 56, 4, skin, 1)
        face("Skirt", 30, 93, 21 * f, 878, 180, 6, kick, 2)
        for h in (187, 2118):
            face("Inlay", 30, h, 21 * f, 878, 6, 3, brass)
        for x in (-371, 343):
            face("Reed", x, 1152, 21 * f, 9, 1906, 3, kick, 1)
            face("Hem", x + 5, 1152, 22 * f, 3, 1906, 3, nickel)
            for h in (27, 158, 2159):
                disc("Stud", x, h, 23 * f, 5, 2 * f, nickel, 8)
    finish(-1310 + side * 470, 0, 0 if side > 0 else pi, 40)

for cabin in (False,) if game else (False, True):
    model("EL-20", "Call station")
    face("Gasket", 0, 0, 7, 207, 540, 14, ink, 5)
    face("Back box", 0, 0, 22, 202, 535, 24, kick, 5)
    face("Faceplate", 0, 0, 35, 198, 531, 8, nickel, 3)
    for x in (-84, 84):
        for h in (-248, 248):
            bolt(x, -39, h, 5, iron)
    face("Bezel", 0, 110, 41, 171, 164, 11, kick, 5)
    face("Fillet", 0, 110, 46, 157, 149, 4, brass, 1)
    face("Lens", 0, 110, 48, 150, 142, 5, glass, 2)
    for j in range(-2, 3):
        for i in range(-1, 2):
            face("Transducer grille", j * 19, 219 + i * 9, 39, 13, 4, 2, ink, 0.8)
    face("Legend recess", 0, -8, 39, 134, 33, 3, iron, 1)
    stamp("L I F T", 0, -41, -8, 31, enamel)
    for r, d, length, m in [
        (61, 38, 8, iron),
        (55, 45, 5, nickel),
        (50, 49, 6, brass),
        (42, 54, 4, ink),
        (36, 56, 10, kick),
        (32, 65, 3, iron),
    ]:
        disc("Push switch", 0, -112, d, r, length, m, 28)
    for x in (-16, 0, 16):
        disc("Tactile pip", x, -203, 38, 4, 4, brass, 10)
    if not game:
        amber = material("Pilot", (0.94, 0.39, 0.045))
        bs = amber.node_tree.nodes.get("Principled BSDF")
        bs.inputs["Emission Color"].default_value = (1, 0.21, 0.028, 1)
        bs.inputs["Emission Strength"].default_value = 2.6
        stamp("7" if cabin else "0", 0, -51, 110, 128, amber)
        face("Pilot", 0, -112, 69, 23, 8, 3, amber)
    finish(2075 if cabin else -52, -48 if cabin else -380, 0, 1230)

for n in range(1 if game else 3):
    model("EL-78", "Car lining")
    face("Backing", 0, 1095, 12, 780, 2190, 24, iron, 2)
    face("Lower panel", 0, 471, 30, 748, 586, 36, veneer, 3)
    face("Upper panel", 0, 1425, 30, 748, 1238, 36, veneer, 3)
    for side in (-1, 1):
        face("Upright", side * 380, 1095, 33, 12, 2186, 24, skin, 2)
        face("Bead", side * 364, 1425, 48, 4, 1222, 2, brass)
    face("Skirting", 0, 85, 32, 776, 169, 48, kick, 3)
    face("Bumper", 0, 785, 43, 774, 46, 41, kick, 3)
    face("Insert", 0, 785, 63, 762, 16, 4, nickel, 1)
    face("Air return", 0, 2117, 32, 772, 135, 40, kick, 3)
    for j in range(5):
        face("Vent", 0, 2075 + j * 20, 52, 670, 11, 3, ink)
        face("Louvre", 0, 2081 + j * 20, 54, 674, 5, 7, skin, 1)
    for x in (-342, 342):
        for h in (34, 133):
            bolt(x, -56, h)
    finish(1295 + (n - 1) * 787, 0, 0, 40)

model("EL-19", "Grab rail")
for side in (-1, 1):
    x = 910 * side
    disc("Escutcheon", x, 0, 0, 55, 10, iron, 24)
    disc("Flange", x, 0, 9, 50, 7, brass, 24)
    disc("Collar", x, 0, 16, 31, 17, nickel, 24)
    for h in (-38, 38):
        bolt(x, -16, h, 4, iron)
bend(
    "Handrail",
    [
        (-910, -25, 0),
        (-910, -62, 0),
        (-895, -95, 0),
        (-860, -109, 0),
        (860, -109, 0),
        (895, -95, 0),
        (910, -62, 0),
        (910, -25, 0),
    ],
    22,
    nickel,
)
finish(1295, -48, 0, 881)

if not game:
    model("Landing", "Shaft cutaway")
    for side in (-1, 1):
        face("Pier", side * 1150, 1190, 120, 500, 2380, 520, kick, 6)
        face("Reveal", side * 892, 1135, 215, 65, 2270, 360, iron, 3)
        face("Casing", side * 942, 1135, 394, 129, 2270, 47, skin, 2)
        face("Bead", side * 892, 1135, 422, 16, 2270, 12, brass, 2)
        for h in (180, 1020, 2040):
            bolt(side * 951, -418, h, 9, iron)
    face("Transom", 0, 2325, 120, 1804, 110, 520, kick, 3)
    face("Header", 0, 2310, 399, 2026, 114, 48, skin, 2)
    face("Threshold", 0, 15, 167, 1800, 30, 485, kick)
    for j in range(6):
        face("Sill", 0, 31, 70 + j * 56, 1800, 6, 41, skin, 1)
    finish(-1310, 0, 0)
    model("Cabin", "Rear cutaway")
    face("Plinth", 0, 20, 102, 2354, 40, 412, kick, 3)
    face("Backing", 0, 1120, -51, 2354, 2230, 102, iron, 3)
    face("Cornice", 0, 2240, 48, 2354, 48, 100, nickel, 3)
    finish(1295, 0, 0)
render("Elevator", (-0.1, 0, 1.18), (0.67, -10.4, 2.68))
