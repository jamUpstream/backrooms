"""Retail and waiting room fixtures, in millimetres. Pass -- game to bake."""

import sys
from math import cos, sin, tau, pi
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
    shape,
    block,
    rod,
    bend,
    stamp,
    bolt,
    render,
)

s.name = "Retail | Last shift"
cream = material("Buttermilk enamel", (0.691, 0.615, 0.432), 5, 0.17, 0.37)
plastic = material("Old ABS", (0.576, 0.547, 0.439), 6, 0, 0.39, swatch=(0.412, 0.394, 0.327))
silver = material("Aluminium trim", (0.386, 0.385, 0.332), 5, 0.72, 0.31)
grey = material("Pewter", (0.164, 0.172, 0.156), 5, 0.49, 0.48)
white = material("Milk glass", (0.96, 0.892, 0.722), 6, 0, 0.23)
orange = material("Vermilion", (0.66, 0.114, 0.021), 6, 0, 0.33)
red = material("Chilli red", (0.319, 0.023, 0.012), 6, 0, 0.41)
wine = material("Stoved burgundy", (0.19, 0.022, 0.013), 5, 0.27, 0.38, 1, (1, 0.63, 0.5))
blue = material("Cobalt", (0.022, 0.097, 0.348), 6)
teal = material("Spruce", (0.014, 0.151, 0.136), 6)
ochre = material("Apricot", (0.93, 0.432, 0.053), 6)
paper = material("Index stock", (0.711, 0.646, 0.438), 9)
water = material("Mineral blue", (0.026, 0.136, 0.238), 16, 0.24, 0.158)
frost = material("Blown PET", (0.128, 0.302, 0.411), 16, 0.14, 0.18)
aqua = material("Moulded bands", (0.067, 0.191, 0.323), 16, 0.34, 0.154)
if not game:
    for mat, t in ((water, 0.19), (frost, 0.39), (aqua, 0.21)):
        m = mat.node_tree.nodes.get("Principled BSDF")
        m.inputs["Transmission Weight"].default_value = t
        m.inputs["IOR"].default_value = 1.44
        m.inputs["Coat Weight"].default_value = 0.44


def face(name, x, z, y, w, h, d, mat, b=0):
    return block(name, (x, -y, z), (w, d, h), mat, b)


def disk(name, x, z, y, r, d, mat, n=16):
    return rod(name, (x, d - y, z), (x, -y, z), r, mat, n)


def lathe(name, x, y, section, mat, n=24):
    # Open profiles let neighbouring sections share a ring at a colour change.
    n = n if game else 64
    v = [(r * cos(i * tau / n), r * sin(i * tau / n), z) for r, z in section for i in range(n)]
    f = []
    for j in range(len(section) - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    o = shape(name, v, f, mat, (x, y, 0))
    for p in o.data.polygons:
        p.use_smooth = True


model("VM-08", "Eight selection soda machine")
face("Recessed plinth", 0, 66, 0, 894, 132, 682, iron, 6)
face("Insulated cabinet", 0, 979, -53, 987, 1802, 688, wine, 15)
face("Door gasket", 0, 990, 293, 971, 1758, 17, ink, 4)
face("Folded door", 0, 990, 322, 977, 1752, 55, cream, 9)
face("Reveal", 0, 1166, 350, 928, 1345, 16, iron, 5)
face("Service bay", 322, 1167, 361, 268, 1322, 21, grey, 4)
face("Bakelite trim", -136, 1166, 363, 632, 1321, 26, brass, 5)
face("Graphic panel", -136, 1166, 377, 611, 1301, 7, red, 3)
# Layered screen-printed sun, stripes and crown-cap bubbles.
for i, c in enumerate([ochre, orange, cream, orange, ochre]):
    face("Pinstripe", -136, 617 + i * 29, 381, 607, 23, 2, c)
for r, d, c in [(249, 382, orange), (225, 383, ochre), (204, 384, cream), (197, 385, red)]:
    disk("Sun", -136, 1397, d, r, 2, c, 48)
for i, (x, h, r) in enumerate(
    [
        (-366, 1129, 23),
        (-318, 1055, 41),
        (-242, 1110, 17),
        (-70, 1720, 24),
        (30, 1740, 38),
        (112, 1681, 18),
        (-8, 900, 35),
        (70, 979, 19),
        (67, 848, 23),
    ]
):
    disk("Bubble", x, h, 383, r, 3, cream)
    disk("Inset", x, h, 384, r * 0.79, 2, red)
    disk("Glint", x - r * 0.35, h + r * 0.38, 385, r * 0.14, 2, white, 8)
stamp("SODA", -136, -387, 1402, 132, white)
stamp("C O L D", -136, -387, 1306, 37, cream)
# Swooping cream ribbon.
for offset, c, d, w in [(0, cream, 386, 84), (-64, orange, 387, 22)]:
    points = []
    for j in range(25):
        u = j / 24
        v = 843 + 238 * u + 57 * sin(2 * pi * u + 0.4)
        for i in [-1, 1]:
            points.append((-439 + 606 * u, -d, v + offset + i * w / 2))
    shape("Ribbon", points, [(i, i + 2, i + 3, i + 1) for i in range(0, 48, 2)], c)
for side in [-1, 1]:
    face("Polished edge", side * 469, 1174, 353, 11, 1335, 14, nickel, 2)
    for h in [244, 470, 1813]:
        bolt(side * 470, -350, h, 6)
    for j in range(10):
        face("Side vent", side * 494, 212 + j * 23, -73, 2, 9, 346, iron)
    for h in [345, 1540]:
        rod("Barrel", (-482, -303, h - 61), (-482, -303, h + 61), 14, iron)
face("Coin plate", 322, 1610, 379, 216, 310, 16, silver, 5)
face("Credit window", 322, 1711, 390, 177, 65, 10, ink, 3)
stamp("0.50", 323, -398, 1710, 45, ochre)
disk("Return button", 269, 1587, 404, 29, 18, iron)
disk("Return", 269, 1587, 412, 21, 11, red)
disk("Coin bezel", 367, 1587, 403, 42, 17, nickel, 24)
face("Slot", 367, 1587, 404, 8, 63, 3, ink, 1)
face("Ticket", 322, 1495, 389, 145, 32, 5, paper)
for j in range(3):
    face("Instruction", 310, 1503 - j * 8, 392, 95 - j * 12, 3, 2, iron)
for i, c in enumerate([red, teal, orange, blue, ochre, teal, red, orange]):
    h = 1371 - i * 91
    face("Window", 322, h, 382, 219, 85, 24, ink, 4)
    face("Selection", 322, h, 396, 201, 68, 14, white, 4)
    face("Flavour", 305, h, 404, 147, 52, 3, c, 1)
    face("Label", 311, h + 7, 406, 87, 8, 2, cream)
    face("Label", 311, h - 7, 406, 57, 4, 2, cream)
    disk("Stock lamp", 402, h, 406, 9, 4, red if i in (3, 6) else iron, 10)
    if not game:
        stamp(str(i + 1), 249, -408, h, 24, white)
face("Change surround", 322, 613, 383, 149, 126, 27, iron, 6)
face("Change flap", 322, 619, 397, 128, 86, 6, nickel, 3)
face("Pull", 322, 588, 403, 108, 9, 9, grey, 2)
disk("Service lock", 444, 1454, 392, 14, 25, nickel, 12)
face("Slot", 444, 1454, 393, 3, 17, 2, ink)
face("Chute well", -136, 326, 355, 623, 247, 16, ink, 6)
face("Return flap", -136, 356, 368, 552, 135, 13, grey, 4)
face("Chute sill", -136, 214, 389, 610, 19, 62, silver, 3)
face("Lift rail", -136, 303, 385, 527, 15, 25, nickel, 3)
stamp("P U S H", -136, -378, 363, 36, cream)
for i in range(11):
    face("Louvre", 322, 228 + i * 20, 354, 226, 9, 10, iron)
for i in range(17):
    face("Lower grille", -361 + i * 45, 157, 351, 19, 34, 5, iron)
for j in range(10):
    face("Condenser", 0, 383 + 104 * j, -397, 729, 29, 3, iron)
face("Light visor", -136, 1814, 391, 625, 19, 51, silver, 3)
face("Reflector", -136, 1803, 393, 599, 9, 44, cream, 1)
if not game:
    face("Lamp", -136, 1796, 398, 583, 7, 26, white)
finish(-966, 98, -0.24)

model("WC-19", "Gravity cooler")
face("Kick", 0, 50, 0, 349, 100, 345, iron, 8)
face("Body", 0, 332, 0, 385, 525, 386, plastic, 11)
face("Cold reservoir", 0, 747, -77, 385, 331, 232, plastic, 8)
face("Recess", 0, 740, 41, 306, 291, 14, grey, 5)
face("Backplate", 0, 744, 50, 285, 267, 6, silver, 2)
for side in [-1, 1]:
    face("Pillar", side * 168, 743, 105, 49, 317, 172, plastic, 6)
    for j in range(6):
        face("Vent", side * 193, 200 + j * 19, -76, 2, 8, 142, grey)
    for h in [134, 530]:
        bolt(166 * side, -193, h, 4)
face("Door seal", 0, 339, 193, 311, 418, 3, grey, 1)
face("Door", 0, 339, 196, 305, 411, 5, plastic, 2)
face("Catch", 0, 499, 200, 91, 25, 5, silver, 2)
face("Undercut", 0, 496, 203, 81, 12, 2, iron)
face("Tray", 0, 590, 150, 308, 42, 179, plastic, 6)
face("Drip grate", 0, 611, 150, 289, 8, 161, grey, 2)
for i in range(-6, 7):
    face("Drain", i * 20, 615, 148, 10, 2, 137, ink)
face("Shoulder seal", 0, 894, 0, 387, 31, 391, iron, 5)
face("Hood", 0, 966, 1, 395, 142, 402, plastic, 14)
face("Badge", 0, 976, 201, 138, 37, 6, teal, 2)
for j in [-1, 1]:
    disk("Tap mount", 72 * j, 797, 68, 30, 18, grey, 16)
    disk("Barrel", 72 * j, 797, 146, 20, 81, plastic, 14)
    rod("Valve", (72 * j, -132, 754), (72 * j, -132, 816), 17, plastic)
    rod("Spout", (72 * j, -132, 739), (72 * j, -132, 764), 10, nickel)
    rod("Stem", (72 * j, -132, 808), (72 * j, -132, 835), 9, silver)
    color = red if j < 0 else blue
    lever = face("Tap", 72 * j, 833, 147, 38, 16, 69, color, 4)
    lever.rotation_euler.x = -0.12
    face("Paddle", 72 * j, 829, 179, 41, 27, 13, color, 3)
    disk("Pilot", j * 95, 975, 203, 7, 6, color, 10)
    face("Jig", j * 118, 903, 203, 19, 8, 7, color, 2)
stamp("W A T E R", 0, -205, 976, 21, cream)
for i in range(9):
    face("Rear vent", 0, 752 + i * 13, -194, 260, 7, 3, iron)
rod("Bottle seat", (0, 0, 1034), (0, 0, 1061), 97, ink, 32)
lathe(
    "Neck",
    0,
    0,
    [(48, 1054), (48, 1081), (57, 1087), (71, 1090), (111, 1106), (132, 1124), (139, 1141)],
    water,
)
for h in [1141, 1235, 1330, 1424]:
    lathe(
        "Raised hoop",
        0,
        0,
        [(139, h), (142, h + 3), (149, h + 10), (149, h + 24), (145, h + 31), (139, h + 34)],
        aqua,
    )
    if h < 1424:
        lathe(
            "Carboy wall",
            0,
            0,
            [(139, h + 34), (139, h + 94 + (h == 1235))],
            water if h < 1330 else frost,
        )
lathe(
    "Foot ring",
    0,
    0,
    [(139, 1458), (138, 1469), (130, 1477), (111, 1480), (97, 1478), (80, 1469), (1, 1468)],
    frost,
)
rod("Punt", (0, 0, 1461), (0, 0, 1468), 80, frost)
for h in [605, 922]:
    face("Mount", 221, h, 0, 73, 29, 64, nickel, 3)
rod("Cup dispenser", (244, 0, 590), (244, 0, 968), 48, grey, 20)
for h in [594, 965]:
    rod("Cap", (244, 0, h - 10), (244, 0, h + 10), 52, nickel, 20)
for i in range(7):
    h = 971 + 8 * i
    lathe("Cup lip", 244, 0, [(38, h), (41, h + 6), (44, h + 7), (44, h + 9), (38, h + 9)], white, 16)
lathe("Cup", 244, 0, [(38, 1028), (24, 943), (1, 943)], plastic, 16)
finish(1055, 42, 0.032)

# One caster mesh, facing along the axle. The four game instances reuse
# the wheel transforms in the original cart, including its seeded yaw.
cart_angle = 0.51


def caster(x, y):
    model("CS-09", "Swivel caster")
    disk("Tyre", 0, 45.5, 18.5, 45.5, 37, ink, 20)
    for side in [-1, 1]:
        rod("Hub", (0, side * 17, 45.5), (0, side * 21, 45.5), 29, grey, 16)
        face("Fork", 0, 85, side * 26, 45, 94, 8, silver, 3)
        rod("Axle", (0, side * 28, 45.5), (0, side * 35, 45.5), 11, nickel, 6)
    rod("Bearing", (0, 0, 120), (0, 0, 139), 33, iron, 12)
    rod("Swivel", (0, 0, 136), (0, 0, 154), 26, nickel, 12)
    for j in range(2):
        face("Fork rib", j * 19 - 9, 88, 30, 4, 39, 2, grey)
    finish(
        69 + x * cos(cart_angle) - y * sin(cart_angle),
        -397 + x * sin(cart_angle) + y * cos(cart_angle),
        cart_angle + pi / 2,
    )


if game:
    caster(0, 0)
else:
    for x in [-229, 229]:
        for y in [-282, 282]:
            caster(x, y)

model("BC-02", "Two-tier market trolley")
for side in [-1, 1]:
    x = side * 229
    rod("Chassis", (x, -319, 154), (x, 319, 154), 13, nickel)
    rod("Riser", (x, 299, 153), (x, 299, 802), 13, nickel)
    bend(
        "Push rail",
        [
            (x, -299, 154),
            (x, -299, 812),
            (x, -302, 841),
            (x, -320, 926),
            (x, -319, 958),
            (x - side * 19, -319, 974),
            (0, -319, 974),
        ],
        13,
        nickel,
    )
    for h in (177, 562):
        for t in [-1, 1]:
            face("Saddle", x, h + 10, 299 * t, 39, 43, 41, iron, 4)
            rod("Stud", (x, 299 * t, h + 10), (side * 251, 299 * t, h + 10), 6, nickel, 8)
        rod("Support", (x, -300, h - 9), (x, 300, h - 9), 9, grey, 8)
    rod("Tie", (-229, 299 * side, 154), (229, 299 * side, 154), 12, silver)
    rod("Bumper", (x, 299, 780), (x, 299, 809), 17, ink)
    rod("Grip cap", (side * 178, -319, 974), (side * 193, -319, 974), 21, iron, 14)
rod("Push grip", (-180, -319, 974), (180, -319, 974), 18, red, 16)
for i in range(-3, 4):
    face("Grip ribs", 0, 974 + i * 4, 319 + (18**2 - (i * 4) ** 2) ** 0.5, 346, 1.2, 1.6, wine)
# The two polypropylene baskets flare towards the rim. Solid ribs meet
# a continuous ledge at the base. The negative spaces remain see-through.
for base in (180, 565):
    face("Pan", 0, base, 0, 403, 20, 564, red, 7)
    for side in [-1, 1]:
        for h, w, d, b in [(19, 402, 564, 37), (213, 433, 605, 39), (239, 446, 618, 16)]:
            face("Rim", 0, base + h, side * (d / 2 - 8), w, b, 16, red, 3)
            face("Side", side * (w / 2 - 8), base + h, 0, 16, b, d - 22, red, 3)
        for i in range(-7, 8):
            o = face(
                "Side rib",
                side * 201,
                base + 115,
                i * 36,
                10,
                172,
                14 if i % 4 else 19,
                red,
                0.0 if game else 2.4,
            )
            o.rotation_euler.y = side * 0.093
        for i in range(-5, 6):
            o = face("End rib", i * 35, base + 115, side * 284, 14, 172, 11, red, 0 if game else 2.4)
            o.rotation_euler.x = side * 0.123
        for t in [-1, 1]:
            rod(
                "Corner", (side * 192, 273 * t, base + 17), (side * 207, 295 * t, base + 214), 11, red, 8
            )
            rod("Crossbar", (side * 229, t * 260, base - 18), (0, t * 260, base - 18), 9, nickel, 8)
        face("Fold", 0, base + 204, side * 302, 424, 5, 3, wine, 1)
        face("Reinforcement", side * 212, base + 205, 0, 4, 7, 590, wine, 1)
    face("Maker plate", 0, base + 211, 304, 170, 32, 5, cream, 2)
    stamp("M A R K E T", 0, -308, base + 211, 20, red)
finish(69, -397, cart_angle)
render("Retail", (-0.065, 0, 0.841), (0.37, -7.23, 2.72))
