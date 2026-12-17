from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *

model("MO-41", "Painted wooden saloon")
# The miniature model has a flat base and one continuous toy silhouette.
paint = material("Painted maple", (0.73, 0.15, 0.09), 13, tint=1)
pane = material("Blue lacquer", (0.073, 0.174, 0.208), 6)
p(0, 760, 0, 4100, 744, 1790, paint, 147)
p(-241, 1320, 0, 2235, 913, 1510, pane, 155)
p(-251, 1789, 0, 2321, 159, 1680, paint, 76)
for i in [-1, 1]:
    p(i * 2000, 531, 0, 212, 190, 1833, ivory, 61)
    p(-263, 1157, i * 774, 2282, 87, 81, paint, 18)
    for x in [-1258, -195, 777]:
        p(x, 1432, i * 746, 94, 568, 90, ivory, 23)
    for x in [-676, 301]:
        p(x, 873, i * 886, 938, 496, 53, paint, 25)
        p(x - 292, 1011, i * 928, 212, 52, 54, ivory, 12)
    p(0, 593, i * 883, 3680, 92, 97, ivory, 15)
    for j in [-1, 1]:
        x = 1234 * i
        disc(x, 438, 796 * j, 438, 203 * j, ink, 20)
        disc(x, 438, 982 * j, 306, 33 * j, paper, 20)
        disc(x, 438, 1012 * j, 206, 32 * j, teal, 16)
        disc(x, 438, 1040 * j, 86, 21 * j, brass, 16)
    bar((2011, 868, 590 * i), (2085, 868, 590 * i), 185, ivory, 16)
    bar((2084, 868, 590 * i), (2104, 868, 590 * i), 147, yellow, 16)
    p(-2049, 822, 662 * i, 63, 251, 167, red, 21)
p(2040, 823, 0, 63, 338, 711, iron, 24)
for i in range(5):
    p(2080, 694 + i * 62, 0, 29, 21, 672, nickel, 6)
p(2110, 548, 0, 26, 137, 451, yellow, 8)
for i in [-1, 1]:
    p(864, 1438, i * 636, 92, 550, 103, paint, 23)
    bar((907, 1230, i * 39), (903, 1332, i * 390), 16, ink)
p(873, 1429, 0, 65, 575, 78, ivory, 18)
finish(1074, 0, -0.38)
model("MO-44", "Painted water tower")
spin(
    0,
    0,
    0,
    [(0, 0), (1805, 0), (1840, 80), (1815, 2700), (1670, 2760), (0, 2760)],
    wood,
    24,
)
for i in range(24):
    a = tau * i / 24
    p(
        1816 * sin(a), 1366, 1816 * cos(a), 422, 2650, 60, red if i % 4 else paint, 8
    ).rotation_euler.z = a
for i in range(4):
    ring(0, 109 + i * 839, 0, 1860, 53, flint, 24)
    for j in range(8):
        a = tau * j / 8
        pole(1868 * sin(a), 105 + i * 839, 1868 * cos(a), 65, 32, brass, 8)
# Constrain the roof to the signed export range with a separate crown.
finish(-2510, 1724, 0)
model("MO-16", "Seamed tin roof")
spin(
    0,
    0,
    0,
    [(0, 0), (2185, 0), (2185, 131), (2076, 200), (93, 1536), (0, 1578)],
    teal,
    24,
)
for i in range(12):
    a = tau * i / 12
    bar((2145 * cos(a), 140, 2145 * sin(a)), (0, 1574, 0), 22, blue, 8)
pole(0, 1471, 0, 106, 153, brass, 16)
finish(-2510, 1724, 0, 2690)
model("MO-82", "Barn door spot")
spin(
    0,
    0,
    0,
    [(238, 0), (267, 23), (267, 48), (198, 110), (198, 451), (155, 515), (0, 515)],
    iron,
    18,
)
for r, y in [(250, 31), (201, 146), (201, 343), (190, 465)]:
    ring(0, y, 0, r, 9, yellow, 18)
for i in [-1, 1]:
    p(i * 238, 408, 0, 43, 420, 85, iron, 11)
    bar((i * 190, 250, 0), (i * 281, 250, 0), 39, nickel)
    p(i * 267, -78, 0, 21, 234, 396, flint, 4).rotation_euler.y = -i * 0.25
p(0, 579, 0, 503, 53, 90, flint, 9)
if not game:
    pole(0, -11, 0, 220, 17, ivory)
finish(718, 0, 0, 2611)
model("MO-37", "Miniature street lamp")
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (234, 0),
        (234, 90),
        (207, 115),
        (193, 390),
        (136, 479),
        (95, 577),
        (54, 685),
        (47, 2408),
        (88, 2513),
        (247, 2651),
        (260, 2714),
        (0, 2714),
    ],
    iron,
    16,
)
for y, r in [(94, 218), (426, 175), (591, 93), (2462, 66), (2671, 254)]:
    ring(0, y, 0, r, 11, brass)
for j in range(6):
    a = j * tau / 6
    pole(213 * cos(a), 2707, 213 * sin(a), 15, 554, iron, 8)
spin(0, 0, 0, [(0, 3230), (271, 3230), (275, 3260), (0, 3260)], wood, 16)
finish(3300, 150, 0)
model("MO-32", "Town fountain")
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (1546, 0),
        (1568, 76),
        (1495, 315),
        (1566, 469),
        (1621, 515),
        (1621, 599),
        (1568, 636),
        (1485, 636),
        (1458, 573),
        (1420, 105),
        (0, 105),
    ],
    ivory,
    28,
)
ring(0, 227, 0, 1530, 54, wood, 28)
ring(0, 510, 0, 1590, 33, brass, 28)
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (317, 0),
        (312, 710),
        (195, 955),
        (292, 1022),
        (527, 1090),
        (764, 1231),
        (764, 1398),
        (686, 1423),
        (621, 1368),
        (0, 1350),
    ],
    ivory,
    24,
)
for j in range(12):
    a = j * tau / 12
    bar(
        (598 * cos(a), 1253, 598 * sin(a)),
        (810 * cos(a), 1432, 810 * sin(a)),
        48,
        brass,
    )
pole(0, 1390, 0, 116, 234, brass)
pole(0, 139, 0, 1487, 481, teal, 28)
pole(0, 1344, 0, 679, 62, teal, 24)
finish(900, -3204, 0)
render("Miniatures", (-0.42, 0, 1.64), (9.3, -11.9, 4.37))
