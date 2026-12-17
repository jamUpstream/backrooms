from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *

model("FR-101", "Room 101 joinery")
p(0, 1116, -51, 1214, 2232, 108, coffee)
for sgn in [-1, 1]:
    for x, w, z in [(548, 91, 17), (574, 18, 40), (515, 24, 34), (600, 16, 8)]:
        p(sgn * x, 1074, z, w, 2148, 24, wood if w > 20 else oak, 3)
    for y in (45, 137, 2079):
        p(548 * sgn, y, 31, 99, 18, 34, wood, 3)
p(0, 2190, 17, 1212, 84, 45, wood, 4)
p(0, 2210, 42, 1234, 21, 22, oak, 4)
p(0, 1070, 11, 985, 2118, 22, wood, 4)
for h, y in [(716, 531), (861, 1524)]:
    p(0, y, 23, 716, h, 9, coffee)
    p(0, y, 29, 684, h - 32, 16, wood, 7)
    rack(0, y, 31, 755, h + 38, 20, 19, oak, 4)
    rack(0, y, 30, 709, h - 8, 18, 9, brass, 2)
for y in [261, 1073, 1900]:
    pole(-498, y - 59, 36, 11, 118, brass)
    for d in [-54, 52]:
        pole(-498, y + d, 36, 13, 6, nickel)
disc(0, 1492, 35, 22, 12, brass)
disc(0, 1492, 46, 12, 4, glass)
p(0, 1690, 41, 250, 115, 14, coffee, 5)
p(0, 1690, 49, 237, 101, 8, brass, 3)
stamp("101", 0, -53.6, 1690, 92, ink)
for i in [-1, 1]:
    bolt(i * 101, -53, 1690, 5)
p(413, 1000, 28, 68, 206, 14, brass, 5)
for y in [920, 1083]:
    bolt(413, -35, y, 4)
disc(413, 950, 34, 12, 7, nickel)
p(413, 950, 41, 4, 12, 2, ink)
for z, r, d in [(35, 30, 8), (43, 19, 7), (48, 12, 28), (70, 18, 9)]:
    disc(413, 1022, z, r, d, brass)
o = spin(
    413,
    1022,
    70,
    [(0, 0), (19, 0), (28, 7), (33, 17), (33, 27), (27, 38), (16, 45), (0, 47)],
    brass,
    20,
)
o.rotation_euler.x = -pi / 2
finish(-120, 0, 0)
model("FR-42", "Corridor sconce")
p(0, 0, 34, 123, 301, 155, wood, 5)
p(0, 0, 94, 93, 276, 15, brass, 5)
for i in [-1, 1]:
    pipe(
        [(0, i * 99, 93), (0, i * 102, 176), (0, i * 162, 230), (0, i * 184, 350)],
        12,
        brass,
    )
    p(0, i * 194, 359, 303, 28, 239, brass, 7)
    p(0, i * 211, 359, 269, 13, 203, wood, 5)
    for j in [-1, 1]:
        pole(i * 137, -193, 359 + j * 106, 8, 386, brass)
for i in range(-3, 4):
    pole(i * 37, -191, 468, 3, 382, brass)
if not game:
    p(0, 0, 359, 266, 378, 200, ivory, 4)
finish(816, 0, 0, 1980)
model("FR-51", "Cobra head streetlight")
# Author this five metre fixture at half scale to fit signed vertex coordinates.
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (78, 0),
        (78, 17),
        (69, 23),
        (58, 50),
        (51, 426),
        (52, 462),
        (33, 493),
        (26, 511),
        (19, 2370),
        (0, 2370),
    ],
    iron,
    16,
)
for y, r in [(46, 58), (427, 52), (460, 50), (501, 32), (2280, 21), (2350, 21)]:
    ring(0, y, 0, r, 4, zinc)
for j in [-1, 1]:
    for k in [-1, 1]:
        pole(j * 48, 13, k * 48, 7, 14, nickel, 6)
p(0, 281, 51, 62, 192, 14, flint, 4)
bolt(0, -58, 356, 3)
pipe(
    [(0, 2340, 0), (0, 2412, 10), (0, 2480, 60), (0, 2505, 153), (0, 2505, 550)],
    20,
    iron,
)
bar((0, 2280, 0), (0, 2505, 387), 9, iron)
p(0, 2495, 635, 145, 65, 315, iron, 16)
p(0, 2473, 635, 146, 16, 300, zinc, 5)
for i in range(5):
    p(0, 2528, 566 + i * 29, 101, 6, 7, zinc)
for i in [-1, 1]:
    p(i * 63, 2462, 635, 11, 12, 274, iron)
if not game:
    p(0, 2457, 635, 112, 13, 240, paper)
finish(1711, -520, -1.5)
model("FR-22", "Shop entrance")
for x in [-400, 400]:
    p(x, 1085, 140, 64, 2170, 101, flint, 3)
    p(x, 1085, 190, 46, 2140, 6, zinc)
for y, h in [(118, 236), (2120, 100), (1015, 68)]:
    p(0, y, 142, 742, h, 91, flint, 3)
    p(0, y, 189, 736, h * 0.72, 10, zinc)
for y in [982, 1338]:
    disc(234, y, 182, 31, 21, zinc)
    disc(234, y, 197, 13, 71, nickel)
pole(234, 930, 257, 20, 460, nickel, 16)
for y in [937, 1375]:
    ring(234, y, 257, 21, 3, flint)
p(-182, 2100, 203, 288, 74, 58, zinc, 5)
bar((-198, 2140, 209), (-332, 2170, 142), 9, iron)
finish(-1477, 0, 0.15)
model("FR-52", "Spun warehouse reflector")
spin(
    0,
    0,
    0,
    [
        (310, 0),
        (382, 10),
        (382, 31),
        (350, 39),
        (258, 117),
        (135, 242),
        (135, 277),
        (105, 304),
        (89, 307),
        (89, 390),
        (39, 420),
        (0, 420),
    ],
    zinc,
    24,
)
spin(0, 0, 0, [(0, 170), (161, 165), (285, 34), (310, 0), (373, 7)], white, 24)
for y, r in [
    (14, 381),
    (40, 348),
    (258, 136),
    (294, 115),
    (318, 92),
    (351, 92),
    (381, 92),
]:
    ring(0, y, 0, r, 5, iron, 24)
pole(0, 414, 0, 36, 78, flint)
finish(-2241, 90, 0, 1690)
model("FR-63", "Reversible tunnel signal")
p(0, 0, 0, 610, 630, 195, iron, 12)
for i in [-1, 1]:
    rack(0, 0, i * 101, 598, 618, 29, 28, zinc, 3)
    p(0, 0, i * 100, 536, 555, 7, glass)
    p(0, 280, i * 138, 594, 14, 98, flint)
    for x in [-273, 273]:
        p(x, 0, i * 129, 10, 550, 63, flint)
    for x in [-279, 279]:
        for y in [-286, 286]:
            disc(x, y, 111 * i, 8, 8 * i, nickel, 8)
finish(1180, -280, 0, 655)
model("FR-56", "Tunnel floodlight")
p(0, 0, 0, 249, 103, 565, flint, 13)
p(0, -52, 0, 234, 12, 536, zinc, 5)
for i in [-1, 1]:
    p(i * 111, -67, 0, 17, 35, 542, iron, 3)
    p(0, -67, i * 260, 236, 29, 20, iron)
    pole(0, 50, i * 200, 25, 29, zinc)
for j in range(6):
    p(0, 53, j * 58 - 145, 197, 13, 20, zinc)
finish(1149, 0, 0, 353)
render("Frontages", (0, 0, 1.2), (1.78, -8.45, 2.62))
