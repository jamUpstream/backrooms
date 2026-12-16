"""Lounge and checkout fixtures in millimetres. Pass -- game to export meshes."""

import sys
from pathlib import Path
from math import exp, cos, sin, pi, tau

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    s,
    game,
    material,
    iron,
    ink,
    brass,
    nickel,
    model,
    finish,
    shape,
    block,
    rod,
    bend,
    lathe,
    stamp,
    render,
)

s.name = "Lounge | Closing time"

# Colour masks retain the in-game tobacco and teal upholstery finishes.
tweed = material("Basket weave", (0.273, 0.115, 0.046), 9, 0, 0.83, 1, (1, 0.983, 0.92))
border = material("Bound cord", (0.141, 0.051, 0.021), 9, 0, 0.79, 0.96, (0.46, 0.41, 0.36))
shadow = material("Edge nap", (0.197, 0.073, 0.028), 9, 0, 0.81, 1, (0.72, 0.66, 0.61))
button = material("Button faces", (0.12, 0.038, 0.011), 9, 0, 0.78, 0.95, (0.39, 0.34, 0.3))
walnut = material("Walnut", (0.141, 0.055, 0.021), 13, 0, 0.33)
bronze = material("Dark bronze", (0.153, 0.074, 0.021), 5, 0.72, 0.29)
satin = material("Spun brass", (0.56, 0.341, 0.144), 5, 0.77, 0.27)
shade = material("Pleated linen", (0.743, 0.483, 0.221), 9, 0, 0.76, 1, (1, 0.972, 0.927))
braid = material("Bias binding", (0.278, 0.121, 0.032), 9, 0, 0.74, 0.81, (0.49, 0.419, 0.34))
ivory = material("Aged ivory", (0.622, 0.561, 0.415), 6, 0, 0.34)
enamel = material("Putty enamel", (0.519, 0.481, 0.394), 5, 0.22, 0.42)
red = material("Oxblood enamel", (0.358, 0.029, 0.014), 6, 0, 0.24)
black = material("Charcoal keys", (0.067, 0.058, 0.045), 6)
green = material("Filter glass", (0.011, 0.046, 0.029), 16, 0.26, 0.15)
digit = material("Seven segment", (0.203, 0.446, 0.222), 6)
paper = material("Thermal roll", (0.918, 0.858, 0.691), 9)
grey = material("Stainless steel", (0.322, 0.331, 0.31), 5, 0.61, 0.272)
rubber = material("Belt", (0.042, 0.043, 0.038), 6, 0, 0.8)


def face(name, x, h, d, w, height, depth, m, b=0):
    return block(name, (x, -d, h), (w, depth, height), m, b)


def cushion(back):
    # Close the rolled edge around the same grid as the face. The two
    # button seats and the compression across the seat are in the mesh.
    nx = 16 if game else 40
    ny = 12 if game else 32

    def panel(u, v, rise=0, scale=1):
        x = 340 * u * (1 - 0.054 * v**8) * scale
        t = v * (1 - 0.084 * u**8) * scale
        if back:
            return (x, 161 - rise + 26 * t, 677 + 218 * t)
        return (x, -92 + 317 * t, 383 + rise)

    def crown(u, v):
        edge = (1 - u * u) * (1 - v * v)
        if back:
            dents = sum(exp(-((u - i * 0.5) ** 2 * 55 + v * v * 28)) for i in [-1, 1])
            return 79 + edge * (41 - 5 * cos(u * 5)) - dents * 39 + 2.2 * sin(12 * u + 2 * v) * edge
        return (
            65 + edge * (15 - 23 * exp(-4 * (u * u + (v - 0.19) ** 2))) + 1.7 * sin(9 * u - 2 * v) * edge
        )

    vtx = []
    faces = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = 2 * i / nx - 1, 2 * j / ny - 1
            vtx.append(panel(u, v, crown(u, v), 0.934))
            if i and j:
                k = j * (nx + 1) + i
                faces.append((k - nx - 2, k - nx - 1, k, k - 1))
    ring = [
        *range(nx),
        *[j * (nx + 1) + nx for j in range(ny)],
        *[ny * (nx + 1) + i for i in range(nx, 0, -1)],
        *[j * (nx + 1) for j in range(ny, 0, -1)],
    ]
    coords = [(2 * (i % (nx + 1)) / nx - 1, 2 * (i // (nx + 1)) / ny - 1) for i in ring]
    count = len(ring)
    lip = 79 if back else 65
    for rise, scale in [
        (lip - 9, 0.977),
        (lip - 26, 1),
        (-lip + 27, 1),
        (-lip + 6, 0.966),
        (-lip, 0.905),
    ]:
        new = list(range(len(vtx), len(vtx) + count))
        vtx.extend(panel(u, v, rise, scale) for u, v in coords)
        for i in range(count):
            j = (i + 1) % count
            faces.append((ring[i], new[i], new[j], ring[j]))
        ring = new
    faces.append(tuple(reversed(ring)))
    surf = shape("Buttoned back" if back else "Seat cushion", vtx, faces, tweed)
    for p in surf.data.polygons:
        p.use_smooth = True
    # A raised, closed piping loop follows the face seam.
    path = [panel(u, v, lip - 9, 0.978) for u, v in coords]
    from mathutils import Vector

    axis = Vector((0, -1, 0) if back else (0, 0, 1))
    pts = []
    q = []
    steps = 5 if game else 10
    for i, pos in enumerate(path):
        tangent = (Vector(path[(i + 1) % count]) - Vector(path[i - 1])).normalized()
        radial = tangent.cross(axis).normalized()
        for j in range(steps):
            a = j * tau / steps
            pts.append(Vector(pos) + 4 * (radial * cos(a) + axis * sin(a)))
            k = i * steps + j
            l = i * steps + (j + 1) % steps
            q.append((k, (k + steps) % (steps * count), (l + steps) % (steps * count), l))
    o = shape("Piping", pts, q, border)
    for p in o.data.polygons:
        p.use_smooth = True
    if back:
        for side in (-1, 1):
            u = side * 0.5
            x, y, z = panel(u, 0, crown(u, 0), 0.934)
            rod("Covered stud", (x, y + 6, z), (x, y - 6, z), 13, button, 12)
            rod("Stitch", (x - 4, y - 6, z), (x + 4, y - 6, z), 1.4, shadow, 6)


sx, sy, angle = -961, 68, -0.12
model("SF-30", "Upholstered frame")
face("Toe recess", 0, 103, 0, 2269, 51, 720, walnut, 7)
face("Webbing", 0, 221, 0, 2394, 202, 804, shadow, 31)
face("Front rail", 0, 215, 395, 2355, 150, 28, tweed, 13)
face("Lower welt", 0, 143, 407, 2340, 7, 7, border, 2)
face("Upper welt", 0, 288, 407, 2340, 7, 7, border, 2)
face("Rear frame", 0, 568, -319, 2398, 656, 188, shadow, 44)
for side in [-1, 1]:
    x = side * 1116
    for y in (-321, 321):
        rod("Glide", (side * 1094, y, 0), (side * 1094, y, 13), 51, ink)
        lathe("Tapered foot", side * 1094, y, [(42, 11), (44, 18), (48, 75), (47, 90)], walnut, 14)
        rod("Foot ring", (side * 1094, y, 18), (side * 1094, y, 26), 46, bronze)
    face("Arm support", x, 380, 0, 181, 460, 814, tweed, 44)
    face("Arm cap", x, 594, 12, 189, 125, 800, tweed, 53)
    face("Arm piping", x, 580, 10, 190, 8, 804, border, 3)
    face("Arm end", x, 371, 393, 154, 349, 43, shadow, 19)
    face("Arm insert", x, 369, 410, 125, 312, 10, tweed, 4)
finish(sx, sy, angle)

for i in [0] if game else [-1, 0, 1]:
    model("SF-01", "Cushion pair")
    cushion(False)
    cushion(True)
    offset = i * 683
    finish(sx + offset * cos(angle), sy + offset * sin(angle), angle)

model("LP-62", "Pleated reading lamp")
# Cast base, spun cap, turned socket, harp and pull chain.
rod("Felt", (0, 0, 0), (0, 0, 9), 174, ink, 36)
lathe(
    "Weighted foot",
    0,
    0,
    [(160, 6), (179, 10), (184, 16), (184, 24), (179, 31), (156, 35), (150, 42), (143, 44), (1, 44)],
    bronze,
    36,
)
lathe(
    "Stepped cap",
    0,
    0,
    [(146, 39), (145, 48), (122, 53), (77, 61), (55, 73), (48, 83), (35, 84), (1, 84)],
    satin,
    36,
)
rod("Stem", (0, 0, 73), (0, 0, 1427), 17, brass, 18)
lathe("Ferrule", 0, 0, [(34, 81), (36, 91), (26, 119), (22, 155), (17, 165)], bronze, 18)
for h in [158, 681, 1187, 1262, 1311]:
    rod("Collar", (0, 0, h), (0, 0, h + 11), 23, satin, 20)
lathe(
    "Turned neck",
    0,
    0,
    [(18, 1186), (27, 1205), (36, 1213), (42, 1233), (38, 1248), (23, 1279), (19, 1316)],
    walnut,
    22,
)
lathe("Socket", 0, 0, [(19, 1371), (34, 1395), (34, 1440), (30, 1455), (21, 1463)], bronze, 20)
rod("Socket ring", (0, 0, 1444), (0, 0, 1455), 34, satin, 22)
lathe(
    "Frosted bulb",
    0,
    0,
    [
        (18, 1454),
        (20, 1488),
        (33, 1510),
        (48, 1525),
        (53, 1544),
        (49, 1562),
        (37, 1578),
        (16, 1591),
        (0, 1593),
    ],
    ivory,
)
for side in [-1, 1]:
    bend(
        "Harp",
        [
            (side * 17, 0, 1384),
            (side * 63, 0, 1384),
            (side * 86, 0, 1428),
            (side * 86, 0, 1612),
            (side * 68, 0, 1650),
            (0, 0, 1650),
        ],
        3.4,
        brass,
    )
rod("Cap stem", (0, 0, 1646), (0, 0, 1699), 6, brass)
rod("Finial", (0, 0, 1688), (0, 0, 1709), 13, satin)
for j in range(3):
    a = j * tau / 3
    rod("Spider", (0, 0, 1695), (146 * cos(a), 146 * sin(a), 1697), 2.7, bronze, 8)
for h, r in [(1340, 239), (1697, 147)]:
    lathe(
        "Braided trim",
        0,
        0,
        [
            (r + 4, h - 7),
            (r + 5, h - 5),
            (r + 5, h + 5),
            (r + 3, h + 7),
            (r - 10, h + 6),
            (r - 10, h - 7),
            (r + 4, h - 7),
        ],
        braid,
        56,
    )
# Folded linen, with a continuous inner liner seen through either opening.
n = 96
points = [
    ((r + (j % 2) * 9) * cos(tau * j / n), (r + (j % 2) * 9) * sin(tau * j / n), h)
    for r, h in [(232, 1341), (141, 1696)]
    for j in range(n)
]
shape("Accordion linen", points, [(j, (j + 1) % n, (j + 1) % n + n, j + n) for j in range(n)], shade)
lathe("Inner lining", 0, 0, [(139, 1697), (230, 1340)], ivory, 48)
rod("Pull elbow", (0, 0, 1424), (0, -68, 1424), 8, brass)
rod("Chain", (0, -64, 1423), (0, -64, 1142), 1.7, satin, 6)
for j in range(27):
    h = 1141 + j * 10.4
    rod("Chain link", (0, -64, h), (0, -64, h + 5), 3, brass, 6)
lathe("Pull", 0, -64, [(1, 1109), (9, 1112), (13, 1121), (12, 1130), (6, 1149), (1, 1152)], walnut, 14)
finish(-2470, -116, -0.15)

model("CO-12", "Conveyor checkout")
face("Kick plate", 0, 81, 0, 886, 162, 2121, iron, 8)
face("Lower extrusion", 0, 166, 0, 942, 37, 2196, grey, 4)
face("Enamel case", 0, 455, 0, 932, 543, 2180, enamel, 6)
for i in [-1, 1]:
    face("Access seam", 0, 458, i * 1091, 826, 462, 4, iron, 1)
    face("Front door", 0, 458, i * 1095, 815, 454, 6, enamel, 2)
    face("Finger recess", 0, 615, i * 1100, 177, 46, 9, iron, 3)
    face("Lip", 0, 628, i * 1106, 164, 13, 7, nickel, 1)
    for j in range(9):
        face("Vent", 0, 273 + j * 17, i * 1099, 412, 7, 4, grey)
    for v in [-518, 518]:
        face("Side seam", 466 * i, 459, v, 7, 471, 973, iron, 3)
        face("Service cover", 473 * i, 460, v, 13, 456, 957, enamel, 3)
        for k in [-1, 1]:
            for h in [254, 664]:
                rod("Screw", (i * 477, -v + k * 448, h), (i * 483, -v + k * 448, h), 6, nickel, 8)
        face("Latch", 480 * i, 629, v, 6, 43, 131, black)
        face("Thumb lip", 485 * i, 643, v, 8, 15, 130, nickel, 2)
face("Vinyl beltline", 0, 800, 0, 974, 169, 2220, red, 11)
for h in [729, 868]:
    face("Trim", 0, h, 0, 975, 16, 2223, nickel, 4)
face("Bumper", 0, 773, 0, 990, 44, 2253, ink, 9)
face("Brushed counter", 0, 892, 0, 986, 34, 2238, grey, 6)
face("Conveyor bed", 0, 914, -427, 867, 14, 1330, ink, 2)
face("Belt", 0, 925, -427, 843, 12, 1246, rubber, 4)
face("Belt joint", 0, 931, -685, 840, 2, 6, black)
for side in [-1, 1]:
    x = side * 474
    face("Raised rail", x, 935, 0, 44, 86, 2234, nickel, 5)
    face("Rail gasket", x, 979, 0, 44, 15, 2216, ink, 4)
    face("Sensor", x - side * 22, 953, 121, 11, 24, 41, iron, 2)
    for j in range(4):
        face("Bag rest", x - side * 52, 912, 438 + j * 178, 46, 6, 38, iron, 3)
    for j in range(6):
        d = -1062 + j * 426
        rod("Rail bolt", (side * 489, -d, 924), (side * 496, -d, 924), 6, iron, 8)
for y in (-1067, 212):
    rod("Roller", (-424, -y, 918), (424, -y, 918), 14, nickel, 12)
face("Scan plate", 0, 911, 338, 613, 5, 191, nickel, 2)
face("Glass seal", 0, 915, 338, 474, 5, 159, ink, 2)
face("Scanner window", 0, 918, 338, 454, 3, 142, green, 1)
for i in range(-4, 5):
    face("Scanner bar", i * 40, 920, 338, 4, 1, 132, grey)
cx, cy, turn = 1596, 195, -0.735
finish(cx, cy, turn)

model("RG-50", "Mechanical register")
# Account for close flashlight bloom on the sloping ABS housing.
case = material("Oatmeal ABS", (0.431, 0.383, 0.279), 6, 0, 0.54, swatch=(0.246, 0.213, 0.148))
keys = material("Graphite", (0.153, 0.146, 0.132), 6)
# Register origin is the centre of the cash drawer, on the work surface.
face("Rubber foot", 0, 9, 0, 483, 18, 430, ink, 4)
face("Cash drawer", 0, 76, 0, 509, 123, 453, case, 9)
face("Seam", 0, 76, 225, 472, 95, 9, iron, 3)
face("Drawer face", 0, 77, 231, 465, 86, 9, enamel, 3)
face("Pull", 0, 93, 239, 225, 17, 14, ink, 2)
rod("Lock", (-180, -233, 79), (-180, -244, 79), 15, nickel)
face("Key slot", -180, 79, 245, 4, 17, 2, ink)
face("Terminal", 0, 219, -126, 487, 192, 198, case, 13)
face("Case seam", 0, 204, -126, 488, 8, 199, grey, 2)
face("Upper housing", 0, 309, -143, 473, 88, 149, case, 12)
for side in [-1, 1]:
    for j in range(8):
        face("Louvre", 244 * side, 243, -189 + j * 17, 2, 42, 7, black)
face("Readout", 32, 275, -27, 298, 58, 13, black, 4)
face("Operator glass", 32, 276, -19, 278, 43, 5, green, 2)
face("Printer slot", -92, 354, -146, 184, 4, 41, iron, 1)
rod("Spool", (-179, 148, 345), (-4, 148, 345), 26, grey, 16)


# Continuous curling receipt. Print is built into its bends.
def ticket(t):
    return (-149 + 141 * t, 358 + 30 * sin(t * pi) + 36 * t)


strip = [(x, -ticket(j / 16)[0], ticket(j / 16)[1]) for j in range(17) for x in [-164, -21]]
shape("Receipt", strip, [(i, i + 2, i + 3, i + 1) for i in range(0, 32, 2)], paper)
for j in range(2, 15):
    d, h = ticket(j / 16)
    face("Print", -132 + (j % 4) * 6, h + 0.6, d, 39 + (j % 4) * 12, 1, 2, black)
    face("Total", -46, h + 0.6, d, 22, 1, 2, black)
face("Keypad", 0, 175, 95, 471, 89, 243, case, 7).rotation_euler.x = 0.246
face("Key tray", 0, 218, 100, 431, 13, 221, black, 4).rotation_euler.x = 0.246
for j in range(5):
    for i in range(10):
        x = (i - 4.5) * 42
        d = 19 + j * 40
        h = 235 - (d - 100) * 0.251
        m = red if i == 9 else case if 2 <= i < 6 else keys
        key = face("Key", x, h, d, 35, 23, 35, m, 3 if not game else 0)
        key.rotation_euler.x = 0.246
        if not game and j < 3 and 2 <= i < 5:
            text = stamp(str((2 - j) * 3 + i - 1), x, -d - 3, h + 13, 14, black)
            text.rotation_euler.x = 0.246
        else:
            face(
                "Legend", x, h + 11.8, d + 3, 11, 1.6, 3, ink if m == case else paper
            ).rotation_euler.x = 0.246
rod("Mode key", (-179, 28, 273), (-179, 14, 273), 24, grey)
face("Switch", -179, 273, -11, 7, 30, 13, ink, 2)
# Pole display and cable.
rod("Display plinth", (409, 140, 0), (409, 140, 39), 53, iron, 24)
rod("Telescoping pole", (409, 140, 28), (409, 140, 544), 20, nickel, 16)
rod("Collar", (409, 140, 465), (409, 140, 522), 27, black)
face("Pole display", 409, 568, -140, 360, 136, 96, black, 8)
face("Display rim", 409, 568, -91, 335, 112, 12, grey, 3)
face("Smoked lens", 409, 568, -84, 317, 96, 7, green, 3)
for x, h, d, size in [(136, 276, -15, 24), (508, 568, -79, 54)]:
    for i in range(3):
        u = x - i * size * 0.828
        for side in [-1, 1]:
            face("Segment", u, h + side * size * 0.5, d, 0.47 * size, 0.09 * size, 1, digit)
            for row in [-1, 1]:
                face(
                    "Segment",
                    u + side * 0.27 * size,
                    h + row * size * 0.25,
                    d,
                    0.09 * size,
                    0.43 * size,
                    1,
                    digit,
                )
    face("Decimal point", x - 1.237 * size, h - 0.45 * size, d, 0.103 * size, 0.103 * size, 1, digit)
bend(
    "Signal lead",
    [(239, 144, 90), (277, 147, 86), (298, 155, 28), (314, 162, 6), (354, 166, 6), (379, 149, 20)],
    5,
    ink,
)
finish(cx - 136 * cos(turn) + 706 * sin(turn), cy - 136 * sin(turn) - 706 * cos(turn), turn, 909)
render("Lounge", (-0.16, 0, 0.796), (0.44, -10.18, 4.08))
