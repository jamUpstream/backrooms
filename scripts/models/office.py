"""Office and television studio. Run with -- game to bake the game meshes."""

import sys
from math import sin, cos, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import workshop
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

s.name = "Office | After hours"
walnut = material("Walnut veneer", (0.246, 0.090, 0.035), 13, 0, 0.34)
beading = material("Edge band", (0.111, 0.037, 0.018), 13)
slate = material("Graphite ABS", (0.049, 0.044, 0.038), 6)
ivory = material("Aged ivory ABS", (0.63, 0.553, 0.382), 6, 0, 0.38)
sand = material("Unexposed ABS", (0.344, 0.305, 0.212), 6)
glass = material("Phosphor glass", (0.023, 0.048, 0.046), 16, 0.36, 0.14)
label = material("Buff index", (0.82, 0.722, 0.50), 9)
steel = material("Pewter enamel", (0.168, 0.202, 0.177), 5, 0.29, 0.38)
olive = material("Sage enamel", (0.24, 0.294, 0.251), 5, 0.28, 0.37, 1, (1, 1, 1))
laminate = material("Buff Formica", (0.481, 0.398, 0.259), 6, 0, 0.36, 1, (1, 0.965, 0.87))
strip = material("Brushed extrusion", (0.296, 0.249, 0.177), 5, 0.57, 0.35)
amber = material("Standby lamp", (0.72, 0.166, 0.012), 6)
green = material("Power indicator", (0.064, 0.242, 0.042), 6)


def face(name, x, y, z, w, d, h, mat, b=0):
    return block(name, (x, -y, z), (w, d, h), mat, b)


def dial(name, x, z, front, depth, r, mat, n=16):
    return rod(name, (x, -front + depth, z), (x, -front, z), r, mat, n)


def tube(x, z, width, height, base, depth, rim):
    # Rounded superellipses with a continuous convex crown under a recessed bezel.
    n = 40 if game else 96

    def arc(t):
        return (1 if t >= 0 else -1) * abs(t) ** 0.396

    def surface(name, section, mat):
        v = [
            (
                x + width * 0.5 * r * arc(cos(i * tau / n)),
                -base - depth * d,
                z + height * 0.5 * r * arc(sin(i * tau / n)),
            )
            for r, d in section
            for i in range(n)
        ]
        f = []
        for j in range(len(section) - 1):
            for i in range(n):
                a = j * n + i
                b = j * n + (i + 1) % n
                f.append((a, b, b + n, a + n))
        if mat == glass:
            f.append(tuple(range(len(v) - n, len(v))))
        o = shape(name, v, f, mat)
        for p in o.data.polygons:
            p.use_smooth = True

    surface("Moulded cowl", [(1.124, -0.11), (1.119, 0.46), (1.107, 0.57), (1.055, 0.58)], rim)
    surface("Inner bevel", [(1.056, 0.58), (1.025, 0.54), (0.997, 0.11), (0.975, 0.075)], ink)
    surface(
        "Shadow mask",
        [
            (1, 0.078),
            (0.942, 0.253),
            (0.804, 0.467),
            (0.65, 0.666),
            (0.484, 0.822),
            (0.30, 0.94),
            (0.105, 1),
        ],
        glass,
    )


model("TV-21", "Walnut portable")
face("Veneer sleeve", 0, 0, 261, 652, 425, 468, walnut, 12)
face("Rear seam", 0, -213, 262, 622, 5, 434, ink, 2)
face("Back cover", 0, -216, 262, 609, 7, 423, slate, 3)
for k in range(-10, 11):
    face("Heat slot", k * 25, -220, 369, 9, 2, 137, ink)
for side in [-1, 1]:
    face("Glide", side * 234, 0, 19, 82, 350, 38, ink, 6)
    for h in (54, 467):
        bolt(side * 289, 219, h, 5, iron)
    face("Veneer return", side * 321, 0, 260, 12, 402, 434, beading, 4)
    for j in range(8):
        face("Side grille", 327 * side, -107 + j * 14, 384, 1.3, 6, 113, ink)
face("Shadow line", 0, 212, 260, 634, 16, 444, ink, 6)
face("Metallic fascia", 0, 221, 260, 619, 10, 431, strip, 4)
face("Screen surround", -52, 227, 260, 505, 12, 417, slate, 6)
tube(-52, 265, 437, 340, 234, 57, brass)
face("Tuning panel", 246, 227, 260, 115, 10, 416, iron, 4)
face("Speaker felt", 246, 234, 163, 96, 6, 171, ink, 3)
for j in range(15):
    face("Speaker slat", 246, 239, 84 + j * 11, 95, 9, 4, strip, 0.9 if not game else 0)
for j in range(6):
    face("Preset", 211 + j * 14, 237, 64, 10, 15, 12, amber if j == 0 else nickel, 1)
for h, theta in ((310, 0.37), (414, -0.61)):
    dial("Scale", 246, h, 235, 5, 49, ink, 28)
    dial("Chrome collar", 246, h, 243, 9, 38, nickel, 28)
    dial("Knurled wheel", 246, h, 268, 27, 35, slate, 28)
    dial("Brushed cap", 246, h, 271, 4, 29, strip, 28)
    block("Pointer grip", (246, -275, h), (9, 11, 55), ink, 2, theta)
    for i in range(13):
        a = i * 0.39 - 2.34
        block(
            "Tuning mark",
            (246 + 44 * sin(a), -235.6, h + 44 * cos(a)),
            (2, 1.7, 6 if i % 3 == 0 else 3),
            label,
            0,
            a,
        )
face("Badge", -48, 236, 61, 91, 7, 12, brass, 1)
if not game:
    stamp("S T A N D A R D", -48, -240, 61, 8, ink)
rod("Antenna base", (0, 101, 492), (0, 101, 512), 44, slate, 24)
for side in [-1, 1]:

    def tip(t):
        return (side * (20 + 245 * t), 101, 508 + 432 * t)

    for a, b, r, mat in [
        (0, 0.086, 10, iron),
        (0.068, 0.54, 5.1, nickel),
        (0.53, 0.55, 6, iron),
        (0.54, 1, 3.3, nickel),
        (0.99, 1.02, 6, ink),
    ]:
        rod("Telescopic aerial", tip(a), tip(b), r, mat, 10)
finish(-987, -1060, -0.31)

model("VD-14", "Office terminal")
face("Rubber foot", 0, -35, 15, 409, 403, 30, ink, 5)
face("Desktop case", 0, -35, 81, 448, 453, 108, ivory, 5)
face("Panel gap", 0, 193, 82, 435, 9, 99, iron, 2)
face("Drive face", 0, 198, 82, 430, 9, 96, ivory, 3)
for j in range(6):
    face("Cooling slit", -139, 203, 52 + 11 * j, 116, 2, 4, slate)
face("Drive bay", 50, 205, 91, 164, 9, 49, sand, 2)
face("Disk slot", 50, 210, 96, 144, 4, 6, ink)
face("Eject key", 104, 213, 77, 32, 8, 9, ivory, 1)
face("Activity", -8, 211, 77, 11, 3, 4, green)
face("Switch bezel", 174, 206, 87, 42, 11, 44, sand, 3)
face("Power", 174, 213, 87, 32, 10, 31, ivory, 3)
for h, r, length, mat in [(134, 144, 22, sand), (155, 101, 31, iron)]:
    rod("Tilt stand", (0, 33, h), (0, 33, h + length), r, mat, 24)
# The smaller rear housing tapers away from the heavy glass.
v = [
    (sx * w, y, 374 + sz * h)
    for y, w, h in [(-106, 214, 188), (119, 201, 177), (250, 154, 132)]
    for sx, sz in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
]
shape(
    "Deflection housing",
    v,
    [(0, 1, 2, 3), (11, 10, 9, 8)]
    + [
        (i + 4 * j, i + 4 * (j + 1), (i + 1) % 4 + 4 * (j + 1), (i + 1) % 4 + 4 * j)
        for j in range(2)
        for i in range(4)
    ],
    ivory,
    b=9,
)
for side in [-1, 1]:
    for j in range(12):
        y = -38 + j * 11
        face("Convection vent", side * (208.5 - 0.058 * y), -y, 464, 2, 5, 96, slate)
for j in range(16):
    face("Back vent", -113 + j * 15, -251, 425, 7, 3, 95, slate)
face("Join", 0, 110, 374, 429, 12, 376, iron, 4)
face("ABS bezel", 0, 138, 374, 440, 52, 390, ivory, 9)
tube(0, 395, 361, 278, 165, 43, sand)
for i in range(4):
    dial("Trim button", 57 + 23 * i, 208, 170, 10, 7, slate, 10)
face("Power key", 167, 168, 208, 32, 12, 22, sand, 2)
face("LED", 191, 166, 208, 6, 5, 4, green)
face("Serial plate", -145, 166, 208, 89, 5, 16, strip, 1)
if not game:
    stamp("VD  14", -145, -169, 208, 11, ink)
finish(-400, 80, -0.06, 774.5)


def handle(x, y, z, w):
    for sign in [-1, 1]:
        u = x + sign * w / 2
        dial("Escutcheon", u, z, y + 6, 9, 16, iron, 10)
        dial("Standoff", u, z, y + 35, 30, 9, nickel, 10)
    rod("Bar pull", (x - w / 2 - 9, -y - 34, z), (x + w / 2 + 9, -y - 34, z), 11, nickel, 12)


model("DS-26", "Typing desk")
face("Pressure laminate", 0, 0, 751, 2650, 1130, 47, laminate, 7)
face("Edge band", 0, 0, 730, 2647, 1127, 12, beading, 4)
face("Lip", 0, 0, 721, 2637, 1117, 9, strip, 2)
face("Substrate", 0, 0, 704, 2606, 1086, 27, iron, 3)
for side in [-1, 1]:
    face("Apron", 0, 465 * side, 665, 2440, 39, 65, steel, 3)
    face("End apron", 1227 * side, 0, 665, 39, 930, 65, steel, 3)
    for other in [-1, 1]:
        x = 1227 * side
        y = 465 * other
        face("Adjustable foot", x, y, 14, 67, 67, 28, ink, 4)
        face("Nickel ferrule", x, y, 38, 65, 65, 33, nickel, 2)
        face("Square tube", x, y, 370, 62, 62, 651, iron, 4)
        face("Weld plate", x, y, 687, 156, 142, 12, steel, 3)
        for t in [-1, 1]:
            bolt(x + t * 16, -y - 31, 658, 6)
        bolt(x - side * 86, -y - other * 19, 664, 6)
face("Pencil tray", 0, 443, 655, 655, 213, 82, steel, 4)
face("Drawer seam", 0, 549, 655, 642, 7, 74, ink, 2)
face("Drawer", 0, 555, 655, 632, 12, 67, olive, 3)
handle(0, 561, 655, 134)
finish(-250, 0, 0)

# The shallow cubicle top has no legs. It rests on a pair of pedestals.
model("DS-23", "Cubicle counter")
face("Laminate", 0, 0, 34, 2360, 880, 48, laminate, 5)
face("Underlay", 0, 0, 7, 2354, 874, 14, iron, 3)
face("Aluminium edge", 0, 0, 18, 2359, 879, 6, strip, 1)
for side in [-1, 1]:
    face("Cable cover", side * 679, -326, 58, 117, 63, 3, slate, 1)
    face("Brush", side * 679, -326, 59, 99, 29, 2, ink)
finish(0, 0, 0, 725)
if not game:
    workshop.col.hide_render = workshop.col.hide_viewport = True

model("PD-03", "Return pedestal")
face("Recessed kick", 0, 0, 32, 293, 687, 64, iron, 3)
face("Pedestal", 0, -11, 389, 320, 708, 672, steel, 5)
face("Recess", 0, 343, 390, 303, 7, 648, ink, 2)
for h, k in [(208, 282), (433, 158), (602, 164)]:
    face("Flush drawer", 0, 352, h, 295, 18, k, olive, 3)
    face("Inset finger pull", 0, 362, h + k / 2 - 32, 149, 8, 38, iron, 3)
    face("Pull lip", 0, 368, h + k / 2 - 21, 156, 11, 14, nickel, 2)
dial("Lock", 110, 650, 365, 6, 12, nickel)
face("Slot", 110, 366, 650, 3, 2, 13, ink)
finish(754, -22, 0)
if not game:
    # Studio desk has a lower subframe than the cubicle countertop.
    workshop.root.scale.z = 690 / 725

model("FC-05", "Five drawer steel cabinet")
face("Plinth", 0, 0, 45, 763, 707, 90, iron, 3)
face("Folded case", 0, -2, 872, 790, 716, 1608, steel, 5)
face("Door shadow", 0, 355, 877, 751, 13, 1569, ink, 3)
face("Overhanging crown", 0, 0, 1679, 796, 744, 26, olive, 4)
for side in [-1, 1]:
    face("Rolled stile", side * 385, 12, 870, 20, 738, 1590, olive, 3)
    face("Channel", side * 393, 310, 872, 5, 5, 1581, steel, 1)
    for z in [101, 1644]:
        bolt(side * 385, -381, z, 4)
for j in range(6):
    face("Drawer stop", 0, 368, 94.5 + 313 * j, 754, 23, 7, olive, 1)
if not game:
    for i in range(10):
        y = 367 + 21 * i
        face("Folder", 0, y, 891, 669, 15, 278, label if i % 2 else sand, 2)
        face("Index", 225 - i % 4 * 150, y, 1033, 127, 14, 32, label, 2)
    for side in [-1, 1]:
        face("Runner", side * 356, 463, 841, 14, 224, 220, nickel)
    face("Tray", 0, 468, 741, 722, 230, 21, iron)
finish(1590, 144, 0.21)

# One drawer mesh for all five positions. The middle one slides out in records rooms.
for j in [0] if game else range(5):
    model("FD-01", "Card index")
    face("Drawer", 0, 0, 0, 744, 39, 305, olive, 4)
    face("Lip", 0, 18, -145, 727, 6, 5, steel, 1)
    face("Card well", 0, 23, 54, 201, 13, 87, iron, 2)
    face("Card", 0, 30, 54, 179, 4, 67, label, 1)
    for side in [-1, 1]:
        face("Crimp", side * 91, 32, 54, 10, 7, 76, nickel, 1)
        face("Crimp", 0, 32, 54 + side * 37, 189, 7, 9, nickel, 1)
        bolt(side * 114, -20, 54, 5)
    for k, w in enumerate([92, 61, 103]):
        face("Label line", -65 + w / 2, 32.5, 67 - k * 13, w, 1.4, 4, slate)
    handle(0, 20, -56, 210)
    dial("Lock bezel", 194, -56, 25, 8, 17, iron, 12)
    dial("Lock", 194, -56, 29, 6, 12, nickel, 12)
    face("Keyway", 194, 30, -56, 4, 2, 15, ink)
    travel = 382 + (209 if j == 2 else 0)
    finish(1590 + travel * sin(0.21), 144 - travel * cos(0.21), 0.21, 251 + 313 * j)

if not game:
    model("Input", "Keyboard and pointing device")
    face("Keyboard", 0, 392, 790, 467, 177, 31, sand, 5)
    for j in range(5):
        for i in range(18):
            if j == 4 and 4 <= i <= 10:
                continue
            face("Key", -204 + i * 24, 336 + j * 27, 810, 22, 24, 18, ivory, 3)
    face("Space bar", -36, 444, 810, 165, 24, 18, ivory, 3)
    face("Mouse", 344, 356, 799, 74, 121, 47, ivory, 20)
    bend(
        "Mouse cord",
        [(344, -320, 789), (330, -248, 779), (267, -146, 779), (282, 216, 779), (141, 247, 790)],
        3,
        ink,
    )
    finish(-400, 80, -0.06)
render("Office", (0.12, 0, 0.73), (1.2, -7.94, 3.23))
