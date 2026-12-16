"""Parking Garage and Blue Deck. Millimetres, with -Y toward the aisle."""

import sys
from pathlib import Path
from math import sin, cos, tau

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
)

s.name = "Parking Garage | Blue Deck"
yellow = material("Traffic yellow", (0.84, 0.385, 0.018), 5, 0.23, 0.42, 1, (1, 0.97, 0.8))
orange = material("Safety vinyl", (0.84, 0.075, 0.006), 6, 0, 0.44)
rust = material("Vinyl interior", (0.158, 0.018, 0.003), 6)
white = material("Glass bead tape", (0.83, 0.775, 0.62), 6, 0.14, 0.31)
red = material("Red foil", (0.63, 0.032, 0.012), 6, 0.11, 0.27)
grey = material("Blue grey enamel", (0.149, 0.211, 0.25), 5, 0.39, 0.41)
cream = material("Aluminium white", (0.58, 0.614, 0.594), 5, 0.36, 0.36)
graphite = material("Charcoal housing", (0.048, 0.062, 0.071), 6, 0.0, 0.32)
glass = material("Dark screen", (0.009, 0.023, 0.027), 6, 0.15, 0.18)
aqua = material("Phosphor", (0.09, 0.797, 0.55), 6, 0, 0.26)
rubber = material("Recycled rubber", (0.033, 0.031, 0.028), 6, 0, 0.8)
teal = material("Turquoise polymer", (0.012, 0.216, 0.221), 6, 0, 0.37)
zinc = material("Galvanised plate", (0.27, 0.276, 0.25), 5, 0.62, 0.48)


def panel(name, x, h, d, w, height, depth, m, b=0):
    return block(name, (x, -d, h), (w, depth, height), m, b)


def disc(name, x, h, d, r, depth, mat, n=16):
    return rod(name, (x, -d, h), (x, -d - depth, h), r, mat, n)


model("TC-66", "Weighted traffic cone")
# The base follows the square physics foot, with clipped corners and drainage ribs.
rim = [
    (-148, -190),
    (148, -190),
    (188, -150),
    (188, 150),
    (148, 190),
    (-148, 190),
    (-188, 150),
    (-188, -150),
]
vertices = [(x * t, y * t, z) for t, z in ((1, 0), (1, 35), (0.955, 54)) for x, y in rim]
faces = [(i + j, (i + 1) % 8 + j, (i + 1) % 8 + j + 8, i + j + 8) for j in (0, 8) for i in range(8)]
shape("Ballast", vertices, faces + [tuple(reversed(range(8))), tuple(range(16, 24))], rubber, b=4)
for x in (-1, 1):
    for y in (-1, 1):
        rod("Recess", (x * 146, y * 146, 53), (x * 146, y * 146, 55), 14, ink)
        for t in (82, 107, 132):
            panel("Mould rib", x * t, 54, 157 * y, 8, 4, 35, iron, 1)
lathe("Skirt", 0, 0, [(161, 53), (160, 58), (155, 64), (144, 66), (140, 78), (110, 243)], orange, 32)
lathe("Lower wrap", 0, 0, [(110, 243), (111, 247), (94, 349), (92, 351)], white, 32)
lathe("Waist", 0, 0, [(92, 351), (78, 435)], orange, 32)
lathe("Upper wrap", 0, 0, [(78, 435), (79, 438), (66, 516), (64.5, 518)], white, 32)
lathe(
    "Neck",
    0,
    0,
    [(64.5, 518), (44, 636), (45, 650), (44, 658), (41, 662), (34, 662), (31, 658)],
    orange,
    32,
)
lathe("Throat", 0, 0, [(31, 658), (31, 636), (129, 58)], rust, 32)
rod("Inside foot", (0, 0, 53), (0, 0, 55), 131, ink, 24)
finish(-525, -590, -0.15)

model("BP-10", "Flanged protection post")
rod("Isolator", (0, 0, 0), (0, 0, 8), 112, ink, 24)
lathe("Anchor flange", 0, 0, [(111, 7), (112, 10), (112, 32), (108, 36), (74, 36)], iron, 24)
for i in range(6):
    a = i * tau / 6
    x, y = 92 * cos(a), 92 * sin(a)
    rod("Washer", (x, y, 35), (x, y, 39), 13, zinc)
    rod("Nut", (x, y, 39), (x, y, 50), 10, nickel, 6)
    rod("Thread", (x, y, 50), (x, y, 55), 5, iron, 8)
lathe("Tube", 0, 0, [(81, 35), (82, 40), (78, 51), (74, 55), (74, 570)], yellow)
for z in (570, 754):
    lathe("Reflective edge", 0, 0, [(74, z), (76, z + 1), (76, z + 9), (74, z + 10)], white)
    lathe("Dark band", 0, 0, [(74, z + 10), (75, z + 11), (75, z + 94), (74, z + 95)], ink)
    lathe("Enamel", 0, 0, [(74, z + 95), (74, 754 if z == 570 else 956)], yellow)
lathe("Crimp", 0, 0, [(74, 956), (76, 958), (76, 964), (74, 966)], iron)
lathe(
    "Welded dome",
    0,
    0,
    [(74, 966), (75, 972), (72, 980), (62, 988), (43, 995), (22, 999), (1, 1000)],
    yellow,
)
rod("Centre", (0, 0, 998), (0, 0, 1000), 3, yellow)
finish(235, -170, 0)

model("BG-11", "Barrier drive")
panel("Foot", 0, 36, 0, 538, 72, 569, iron, 9)
panel("Kerb", 0, 79, 0, 514, 25, 551, zinc, 4)
panel("Case", 0, 574, 0, 490, 992, 530, grey, 13)
panel("Hood seal", 0, 1065, 0, 496, 22, 532, ink, 5)
panel("Hood", 0, 1096, 0, 510, 58, 548, cream, 11)
# Both bearings are visible from the lane. The arm enters its socket from the side.
for t in (-1, 1):
    panel("Reflector", 0, 993, t * 266, 418, 57, 6, yellow, 2)
    panel("Gasket", 0, 401, t * 266, 413, 534, 9, ink, 3)
    panel("Inspection hatch", 0, 402, t * 272, 398, 520, 13, grey, 6)
    for i in range(6):
        panel("Slot", 0, 200 + i * 33, t * 279, 277, 16, 4, ink, 2)
        panel("Louvre", 0, 208 + i * 33, t * 282, 287, 12, 13, zinc, 3)
    for x in (-174, 174):
        for z in (156, 643):
            disc("Stud", x, z, 277 * t, 6, 6 * t, nickel, 8)
    for r, d, length, m in [
        (111, 262, 32, iron),
        (91, 292, 22, zinc),
        (49, 312, 15, iron),
        (30, 326, 8, nickel),
    ]:
        disc("Pivot", 0, 830, t * d, r, t * length, m, 24)
    for i in range(6):
        a = i * tau / 6
        disc("Axle nut", 69 * cos(a), 830 + 69 * sin(a), t * 313, 9, t * 11, nickel, 6)
    disc("Latch", 115, 580, 278 * t, 16, 9 * t, nickel)
    panel("Keyway", 115, 580, 288 * t, 4, 15, 2, ink)
panel("Service gasket", -246, 545, 0, 8, 802, 439, ink, 3)
panel("Door", -254, 545, 0, 14, 782, 423, zinc, 6)
panel("Slot surround", -264, 709, 0, 12, 125, 282, graphite, 5)
panel("Ticket slot", -272, 708, 0, 6, 15, 188, ink, 2)
panel("Drip lip", -277, 734, 0, 24, 11, 212, iron, 3)
panel("Bearing collar", 244, 830, 0, 49, 191, 176, iron, 6)
finish(-1620, 117, 0.22)

model("BA-15", "Lane arm")
# Anchor is at the centre of the original 1540 mm collision span.
panel("Extrusion", 117, 0, 0, 1294, 116, 99, cream, 7)
panel("Pressure strip", 117, -74, 0, 1294, 38, 55, ink, 8)
panel("Spigot", -474, 0, 0, 157, 142, 127, graphite, 6)
for t in (-1, 1):
    for i in range(4):
        x = -322 + i * 302
        vs = [(x + u, -t * 51, h) for u, h in [(-95, -52), (45, -52), (95, 52), (-45, 52)]]
        shape("Reflective stripe", vs, [(0, 1, 2, 3) if t > 0 else (3, 2, 1, 0)], red)
    for x in (-503, -434):
        disc("Socket bolt", x, 0, t * 62, 12, t * 9, nickel, 6)
panel("End cap", 764, 0, 0, 59, 139, 127, ink, 8)
panel("End lens", 795, 0, 0, 6, 84, 86, red, 3)
finish(-1620 + 790 * cos(0.22), 117 + 790 * sin(0.22), 0.22, 830)

model("EV-75", "Wall charger")
# The rail sits against the concrete above the painted pillar band.
panel("Backplate", 0, 35, 13, 355, 646, 26, iron, 6)
panel("Housing", 0, 0, 87, 477, 754, 134, graphite, 34)
panel("Seal", 0, 0, 153, 463, 739, 23, teal, 11)
shell = material("Pearl powder coat", (0.51, 0.53, 0.49), 5, 0.28, 0.43, swatch=(0.211, 0.23, 0.211))
panel("Cover", 0, 0, 173, 457, 733, 52, shell, 25)
panel("Control bezel", 0, 92, 197, 373, 439, 32, graphite, 15)
panel("Status light", 0, 278, 213, 221, 8, 4, aqua, 2)
panel("Glass", 0, 157, 214, 302, 156, 6, glass, 3)
stamp("READY", -48, -218, 168, 49, aqua)
panel("LCD rule", 0, 126, 218, 250, 2, 1, teal)
stamp("AC    22 kW", -72, -218, 104, 22, aqua)
for i in range(4):
    panel("Charge level", 61 + i * 17, 170, 218, 12, 34, 2, aqua if i < 3 else teal, 1)
disc("Stop ring", -122, 1, 209, 36, 11, yellow)
disc("Stop plunger", -122, 1, 219, 22, 26, red)
disc("Stop cap", -122, 1, 240, 29, 14, red)
panel("Card window", 57, -26, 214, 159, 106, 6, glass, 3)
for i in range(3):
    radius = 13 + i * 11
    bend(
        "Tap symbol",
        [(43 + radius * cos(a * 0.34), -219, -19 + radius * sin(a * 0.34)) for a in range(-3, 4)],
        2,
        cream,
    )
stamp("RFID", 56, -220, -57, 15, cream)
for i in range(5):
    panel("Intake", -68, -209 - i * 21, 199, 193, 9, 4, iron, 2)
for side in (-1, 1):
    for h in (318, -318):
        bolt(side * 193, -199, h, 5)
# Holstered connector and compression fittings at both ends of a slack lead.
disc("Inlet", 123, -241, 193, 76, 24, ink, 24)
disc("Socket", 123, -241, 215, 62, 36, teal, 24)
disc("Plug", 123, -241, 245, 48, 46, graphite, 24)
disc("Collar", 123, -241, 277, 51, 18, zinc, 24)
bend(
    "Grip",
    [(123, -284, -241), (123, -309, -243), (123, -326, -266), (123, -329, -298), (123, -331, -408)],
    32,
    graphite,
)
panel("Release", 123, -216, 314, 35, 18, 36, teal, 6)
for i in range(5):
    h = -399 - 12 * i
    rod("Strain relief", (123, -331, h), (123, -331, h - 13), 27 - i * 2, ink)
for r, h in [(31, -365), (24, -402), (19, -423)]:
    rod("Gland", (-130, -99, h), (-130, -99, h - 40), r, iron, 12)
cable = bend(
    "Tether",
    [
        (-130, -99, -449),
        (-142, -118, -737),
        (-79, -175, -931),
        (103, -211, -983),
        (258, -256, -862),
        (291, -284, -526),
        (309, -283, -111),
        (318, -277, 112),
        (269, -281, 131),
        (228, -301, 92),
        (217, -319, -235),
        (235, -337, -577),
        (239, -341, -774),
        (182, -344, -832),
        (117, -339, -773),
        (120, -331, -561),
        (123, -331, -451),
    ],
    14,
    ink,
)
for p in cable.data.splines[0].bezier_points:
    p.handle_left_type = p.handle_right_type = "AUTO"
panel("Hook", 259, 92, 225, 90, 53, 181, graphite, 10)
panel("Retainer", 284, 134, 311, 49, 103, 19, teal, 7)
panel("Bracket", 233, 92, 145, 66, 85, 86, iron, 7)
finish(1065, 322, -0.22, 1375)

if not game:
    model("Pier", "Sample pier")
    concrete = material("Garage concrete", (0.212, 0.209, 0.189), 3)
    panel("Column", 0, 940, -324, 655, 1880, 648, concrete, 13)
    panel("Safety stripe", 0, 665, -324, 670, 250, 658, yellow, 5)
    finish(1065, 322, -0.22)

render("Garage", (-0.03, 0, 0.902), (0.63, -7.47, 2.69))
