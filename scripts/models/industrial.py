"""Plant fittings and tunnel call station. Dimensions in millimetres.
The origin of a fitting is the point it attaches to its pipe or spindle.
"""

from pathlib import Path
from math import pi, tau, sin, cos
import sys

sys.path.insert(0, str(Path(__file__).parent))
import workshop as studio
from workshop import (
    s,
    game,
    material,
    brass,
    ink,
    iron,
    nickel,
    model,
    finish,
    rod,
    block,
    lathe,
    shape,
    bolt,
    stamp,
    render,
)

s.name = "Service gallery"
vermilion = material("Oxide red enamel", (0.416, 0.031, 0.014), 5, 0.39, 0.38)
red = material("Safety red", (0.572, 0.032, 0.011), 6, 0, 0.29)
rust = material("Old primer", (0.211, 0.087, 0.042), 15, 0.27, 0.84)
casting = material("Cast graphite", (0.108, 0.123, 0.117), 5, 0.42, 0.59)
zinc = material("Galvanised", (0.263, 0.269, 0.239), 5, 0.58, 0.49)
brushed = material("Spun stainless", (0.32, 0.33, 0.297), 5, 0.84, 0.26)
cream = material("Dial enamel", (0.71, 0.65, 0.516), 6, 0, 0.42, swatch=(0.245, 0.219, 0.149))
orange = material("Signal orange", (0.628, 0.151, 0.016), 6, 0, 0.42)
green = material("Indicator lens", (0.059, 0.541, 0.231), 6, 0, 0.19)
pipe = material("Pipe paint", (0.26, 0.297, 0.235), 5, 0.47, 0.46, 1, (0.96, 0.976, 1))


def face(name, x, h, d, w, height, depth, m, b=0):
    return block(name, (x, -d, h), (w, depth, height), m, b)


def disk(name, x, h, d, r, depth, m, n=16):
    return rod(name, (x, -d, h), (x, -d - depth, h), r, m, n)


def turned(name, section, m, n=24):
    lathe(name, 0, 0, section, m, n).rotation_euler.x = pi / 2


def circle(n, r, offset=0):
    for i in range(n):
        a = tau * (i + offset) / n
        yield r * sin(a), r * cos(a)


# Cast slip-on flange. The rear face seats on a wall or a slab.
model("PF-28", "Bolted pipe foot")
turned("Gasket", [(0, 0), (163, 0), (165, 3), (165, 9), (0, 9)], ink)
turned(
    "Flange",
    [(134, 6), (168, 6), (171, 10), (171, 34), (167, 38), (146, 38), (142, 48), (142, 71), (134, 71)],
    casting,
)
turned("Weld", [(137, 69), (144, 69), (144, 74), (136, 77)], zinc)
for x, h in circle(8, 156, 0.5):
    disk("Hex head", x, h, 37, 10, 12, brushed, 6)
finish(0, 0, 0)
studio.root.rotation_euler.x = -pi / 2

# Shared band on the pipe runs. Low radial count on the small hardware.
model("PC-28", "Compression collar")
turned("Rubber", [(136, -48), (146, -48), (148, -45), (148, 45), (146, 48), (136, 48)], ink, 20)
turned("Steel band", [(143, -31), (156, -31), (158, -25), (158, 25), (156, 31), (143, 31)], zinc, 20)
for side in (-1, 1):
    face("Ear", side * 156, 0, 0, 33, 32, 51, casting, 2)
    rod("Clamp bolt", (side * 164, 0, -22), (side * 164, 0, 24), 9, brass, 6)
finish(0, 0, 0, 610)
studio.root.rotation_euler.x = -pi / 2

# A continuous, round-section elbow. Ports are at (0,0,0) and (0,300,-300)
# in the game's Y-up coordinates. The zero end points down.
model("PE-28", "Swept header return")
steps = 12 if game else 36
sides = 20 if game else 56
v = []
f = []
for j in range(steps + 1):
    a = pi * j / (steps * 2)
    for i in range(sides):
        t = tau * i / sides
        r = 300 + 138 * cos(t)
        v.append((138 * sin(t), 300 - r * cos(a), r * sin(a)))
        if j < steps:
            p = j * sides + i
            q = j * sides + (i + 1) % sides
            f.append((p, q, q + sides, p + sides))
o = shape("Long radius bend", v, f, pipe)
for poly in o.data.polygons:
    poly.use_smooth = True
rod("Socket", (0, 0, -39), (0, 0, 11), 146, casting, 20)
rod("Socket", (0, 290, 300), (0, 338, 300), 146, casting, 20)
finish(0, 0, 0, 1840)

# Globe body on the smaller vertical take-off.
model("GV-13", "Globe valve")
lathe(
    "Globe",
    0,
    0,
    [
        (62, -169),
        (78, -156),
        (75, -107),
        (87, -87),
        (106, -60),
        (116, -25),
        (116, 28),
        (103, 64),
        (81, 88),
        (75, 112),
        (78, 157),
        (63, 167),
    ],
    vermilion,
    28,
)
for sign in (-1, 1):
    h = sign * 157
    for side in (-1, 1):
        rod("Backing plate", (0, 0, h + side * 3), (0, 0, h + side * 26), 101, casting, 24)
    rod("Gasket", (0, 0, h - 5), (0, 0, h + 5), 102, ink, 24)
    for x, y in circle(8, 88, 0.5):
        rod("Through bolt", (x, y, h - 36), (x, y, h + 36), 9, zinc, 6)
turned("Bonnet", [(69, 77), (79, 100), (79, 121), (59, 130), (56, 169), (42, 182), (40, 194)], vermilion)
disk("Bonnet joint", 0, 0, 112, 82, 7, iron, 24)
for x, h in circle(6, 68):
    disk("Stud", x, h, 118, 8, 16, nickel, 6)
disk("Packing nut", 0, 0, 187, 44, 36, brass, 8)
disk("Stem", 0, 0, 219, 17, 104, nickel)
for i in range(7):
    disk("Thread", 0, 0, 223 + i * 7, 19, 3, iron, 12)
finish(0, 0, 0, 1130)

# The horizontal steam valve retains the original 470 mm stem length.
model("GS-10", "Steam spindle")
turned(
    "Saddle",
    [
        (44, -235),
        (48, -235),
        (49, -178),
        (93, -152),
        (103, -91),
        (103, -77),
        (80, -63),
        (53, -35),
        (52, 46),
    ],
    casting,
)
disk("Flange", 0, 0, -90, 108, 14, rust, 24)
for x, h in circle(6, 92, 0.5):
    disk("Nut", x, h, -78, 10, 21, zinc, 6)
disk("Gland", 0, 0, 38, 67, 30, brass, 8)
disk("Seal", 0, 0, 68, 52, 12, ink)
disk("Sleeve", 0, 0, 79, 57, 22, casting)
disk("Stem", 0, 0, 99, 22, 136, brushed)
for i in range(6):
    disk("Thread", 0, 0, 117 + i * 10, 25, 4, iron, 12)
finish(812, -260, 0, 1020)

# Scalloped grip with six cast ribs, boss and retaining hardware.
model("HW-34", "Gate wheel")
v = []
f = []
steps = 72 if game else 144
sides = 10 if game else 20
for j in range(steps):
    a = tau * j / steps
    for i in range(sides):
        b = tau * i / sides
        r = 153 + 16 * cos(b) - 2.4 * (1 - cos(12 * a)) * (1 - cos(b)) * 0.5
        v.append((r * sin(a), -17 * sin(b), r * cos(a)))
        p = j * sides + i
        q = j * sides + (i + 1) % sides
        f.append((p, q, (q + sides) % (steps * sides), (p + sides) % (steps * sides)))
rim = shape("Grip", v, f, vermilion)
for poly in rim.data.polygons:
    poly.use_smooth = True
for i in range(6):
    a = tau * i / 6
    spoke = face("Web", 0, 83, -6, 21, 133, 21, vermilion, 8)
    spoke.rotation_euler.y = a
    spoke.location.x = 0.083 * sin(a)
    spoke.location.z = 0.083 * cos(a)
    disk("Fillet", 138 * sin(a), 138 * cos(a), -16, 15, 25, vermilion)
disk("Boss", 0, 0, -28, 39, 51, vermilion, 24)
disk("Washer", 0, 0, 22, 27, 5, iron)
disk("Nut", 0, 0, 26, 21, 15, brushed, 6)
disk("Pin", 0, 0, 40, 11, 4, brass)
finish(0, -320, 0, 1130)
studio.root.rotation_euler.y = 0.36

# Scale and pointer have a common origin at the rear of the threaded adapter.
model("PG-16", "Bourdon gauge")
disk("Adapter", 0, 0, -20, 23, 43, brass, 8)
turned(
    "Bakelite case",
    [(0, 11), (68, 11), (76, 17), (78, 21), (78, 60), (68, 62), (68, 21), (0, 21)],
    ink,
    32,
)
turned(
    "Crimped rim", [(75, 46), (79, 48), (79, 67), (77, 71), (71, 73), (68, 69), (68, 57)], brushed, 40
)
disk("Dial", 0, 0, 52, 70, 8, cream, 40)
for i in range(51):
    t = (i - 25) * pi * 0.03
    length = 9 if i % 5 == 0 else 4
    r = 64 - length / 2
    tick = face(
        "Graduation",
        r * sin(t),
        r * cos(t),
        60.5,
        1.9 if i % 5 == 0 else 1,
        length,
        0.8,
        red if i >= 42 else ink,
    )
    tick.rotation_euler.y = t
    if i % 5 == 0:
        stamp(str(i // 5), 47 * sin(t), -61, 47 * cos(t), 11, ink)
stamp("bar", 0, -61, -28, 11, ink)
stamp("P  1 6", 0, -61, 24, 6, ink)
for x in [-19, 19]:
    disk("Screw", x, -21, 60, 2.3, 1.5, iron, 8)
finish(0, -56, 0, 1574)

model("PN-05", "Counterweighted pointer")
face("Tail", -10, 0, 63, 19, 7, 2, iron, 1)
shape("Pointer", [(0, -65, -3), (55, -65, 0), (0, -65, 3)], [(0, 1, 2)], red)
disk("Pivot", 0, 0, 60, 7, 8, ink)
disk("Jewel", 0, 0, 67, 3.7, 3, brass)
finish(0, -56, 0, 1574)
studio.root.rotation_euler.y = -0.74

model("IC-48", "Tunnel emergency station")
# The local base seats on the 154 mm kerb. The wall is 104 mm behind the conduit.
lathe("Base shoe", 0, 0, [(0, 0), (56, 0), (56, 18), (38, 18), (28, 32), (28, 71), (22, 73)], casting)
rod("Rigid conduit", (0, 0, 50), (0, 0, 1010), 22, zinc, 20)
for h in (229, 494, 759):
    face("Mount", 0, h, -98, 146, 74, 12, iron, 4)
    face("Spacer", 0, h, -54, 47, 32, 89, zinc, 4)
    rod("Conduit strap", (0, 0, h - 17), (0, 0, h + 17), 29, brushed, 16)
    for u in (-52, 52):
        bolt(u, 92, h, 8, nickel)
rod("Gland", (0, 0, 887), (0, 0, 937), 40, brass, 8)
face("Back box", 0, 1249, 0, 455, 635, 208, orange, 19)
face("Seal", 0, 1249, 104, 397, 566, 15, ink, 7)
face("Panel", 0, 1249, 114, 381, 551, 12, zinc, 6)
face("Rain hood", 0, 1570, 42, 486, 30, 292, orange, 9)
face("Drip lip", 0, 1555, 183, 482, 26, 16, orange, 5)
for side in [-1, 1]:
    face("Cheek", 214 * side, 1260, 114, 24, 595, 140, orange, 8)
    face("Folded hem", 214 * side, 1258, 183, 25, 596, 11, rust, 4)
    for h in [1001, 1248, 1497]:
        bolt(170 * side, -121, h, 7, iron)
# Recessed grille. Individual folded blades reveal the dark speaker behind them.
face("Speaker gasket", 0, 1322, 119, 284, 179, 8, iron, 3)
face("Acoustic mesh", 0, 1322, 123, 264, 161, 4, ink, 2)
for i in range(-4, 5):
    blade = face("Louvre", 0, 1322 + i * 18, 130, 264, 9, 16, casting, 3)
    blade.rotation_euler.x = -0.32
for side in [-1, 1]:
    face("Rail", side * 134, 1322, 131, 9, 164, 17, brushed, 2)
face("Header", 0, 1460, 122, 283, 62, 7, ink, 3)
stamp("E M E R G E N C Y", -18, -126, 1460, 24, cream)
disk("Pilot bezel", 115, 1460, 125, 17, 9, brass)
disk("Pilot", 115, 1460, 133, 11, 7, green)
disk("Escutcheon", 0, 1118, 120, 69, 10, ink, 32)
disk("Ring", 0, 1118, 129, 59, 18, brushed, 32)
disk("Button seat", 0, 1118, 146, 51, 6, iron, 32)
disk("Push", 0, 1118, 151, 45, 17, red, 32)
stamp("CALL", 0, -168.5, 1118, 24, cream)
face("Serial plate", 0, 1008, 122, 142, 29, 6, iron, 2)
stamp("IC  -  048", 0, -125.5, 1008, 16, cream)
for side in [-1, 1]:
    bolt(61 * side, -125, 1008, 3, nickel)
    for j in range(3):
        face("Mic", 116 * side, 1101 + j * 17, 121, 40, 7, 4, ink, 2)
finish(-788, 0, 0.0, 154)

if not game:
    # Assemble a compact cutaway from the same fittings used in the procedural runs.
    model("Station", "Mounting wall")
    masonry = material("Poured concrete", (0.22, 0.218, 0.195), 3)
    face("Wall", 0, 1010, -215, 742, 2020, 222, masonry, 11)
    face("Kerb", 0, 77, 0, 818, 154, 662, masonry, 6)
    finish(-788, 0, 0)
    model("Branch", "Valve branch")
    rod("Riser", (0, 0, 0), (0, 0, 2222), 64.5, rust)
    finish(0, 0, 0)
    model("Main", "Distribution stack")
    rod("Barrel", (0, 0, 0), (0, 0, 1840), 138, pipe)
    rod("Run", (0, 300, 2140), (0, 995, 2140), 138, pipe)
    finish(812, 0, -0.85)
    for code, position, scale in [
        ("PF-28", (812, 0, 0), 1),
        ("PC-28", (812, 0, 1530), 1),
        ("HW-34", (812, -490, 1020), 1.22),
    ]:
        source = studio.s.objects[code]
        sections = list(source.children)
        model(code + " B", "Second installation")
        studio.root.rotation_euler = source.rotation_euler
        studio.root.scale = (scale,) * 3
        for obj in sections:
            copy = obj.copy()
            studio.col.objects.link(copy)
            copy.parent = studio.root
        studio.root.location = tuple(c * 0.001 for c in position)
    for code in ("PF-28", "PC-28"):
        studio.s.objects[code].scale = (0.47, 0.47, 0.73)
    studio.s.objects["PE-28"].location.x = 0.812
    studio.s.objects["PE-28"].rotation_euler.z = -0.85
render("Industrial", (0.086, 0, 1.105), (1.77, -7.38, 2.66))
