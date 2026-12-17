from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *

s.name = "Workrooms | Suite and archive"
model("OF-64", "Desk LCD")
p(0, 12, 0, 314, 24, 226, flint, 8)
p(0, 24, 0, 275, 7, 186, iron, 3)
p(0, 134, -31, 74, 234, 68, iron, 8)
p(0, 137, 2, 55, 214, 8, flint, 3)
bar((-63, 215, -31), (63, 215, -31), 23, zinc)
p(0, 338, -22, 526, 289, 68, iron, 14)
p(0, 370, 14, 640, 380, 43, flint, 8)
rack(0, 375, 38, 632, 359, 18, 17, ink, 3)
p(0, 375, 43, 599, 327, 7, glass, 2)
p(0, 195, 38, 619, 19, 10, iron, 2)
for i in range(6):
    p(138 + i * 21, 194, 45, 13, 6, 4, zinc)
p(273, 194, 45, 14, 4, 4, yellow)
for i in range(-12, 13):
    p(i * 16, 451, -57, 6, 49, 4, ink)
p(0, 347, -58, 147, 78, 5, steel, 2)
for i in [-1, 1]:
    for j in [-1, 1]:
        disc(i * 63, 347 + j * 28, -62, 4, 7, ink)
pipe(
    [(-53, 233, -49), (-68, 202, -73), (-68, 129, -82), (-72, 49, -80), (-70, 23, -78)],
    5,
    ink,
)
finish(-178, 0, 0.08, 812.5)

model("OF-46", "Sculpted key bank")
# Low bevelled crowns, with rows raised toward the top edge.
for j in range(5):
    i = 0
    while i < 16:
        span = 6 if j == 4 and i == 3 else 2 if i == 14 and j % 2 else 1
        x = ((i + span / 2) / 16 - 0.5) * 448
        z = (j - 2) * 31.8
        w = 28 * span - 3
        high = 16 - j
        v = []
        for inset, y in [(0, -5), (0, high - 6), (2, high - 2)]:
            for u, d in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                v.append((x + u * (w / 2 - inset), -z + d * (14 - inset), y))
        f = [
            (a + t, a + (t + 1) % 4, a + (t + 1) % 4 + 4, a + t + 4)
            for a in [0, 4]
            for t in range(4)
        ] + [(8, 9, 10, 11)]
        shape("Key", v, f, tinted if i < 13 and j else zinc)
        if span == 1:
            shape(
                "Legend",
                [
                    (x + u, -z + d, high - 1.7)
                    for u, d in [(-5, 3), (1, 3), (1, 5), (-5, 5)]
                ],
                [(0, 1, 2, 3)],
                flint,
            )
        i += span
if not game:
    p(0, -18, 0, 465, 31, 175, ink, 4)
finish(-198, -318, 0.04, 846)

model("OF-98", "Archival desk")
p(0, 785, 0, 2180, 55, 920, wood, 7)
p(0, 747, 0, 2140, 23, 880, iron, 2)
p(0, 493, -356, 1940, 493, 32, wood, 4)
for side in [-1, 1]:
    x = side * 840
    p(x, 393, 0, 390, 726, 780, zinc, 8)
    p(x, 31, 0, 342, 62, 725, flint, 4)
    for j in range(3):
        y = 169 + j * 231
        p(x, y, 397, 380, 224, 19, ivory, 3)
        p(x, y + 31, 411, 179, 47, 14, iron, 3)
        p(x, y + 42, 424, 181, 24, 19, nickel, 3)
        p(x, y - 22, 411, 104, 33, 12, zinc)
        p(x, y - 22, 418, 90, 24, 4, paper)
    disc(x + side * 151, 699, 406, 12, 7, steel)
finish(0, 0, 0)

model("OF-50", "Conference table")
p(0, 735, 0, 1430, 79, 5060, wood, 10)
p(0, 707, 0, 1432, 4, 5062, brass)
p(0, 664, 0, 1350, 65, 4910, oak, 6)
for t in [-1, 1]:
    for k in [-1, 1]:
        x, z = t * 611, k * 2428
        p(x, 340, z, 108, 680, 108, wood, 8)
        p(x, 27, z, 112, 54, 112, brass, 4)
    p(0, 775, t * 1120, 220, 3, 419, iron, 1)
    p(0, 778, t * 1120, 201, 4, 398, oak)
    p(-89, 780, t * 1120, 13, 2, 383, ink)
finish(0, 4200, 0)
model("OF-26", "Dry erase board")
p(0, 0, 0, 2640, 1370, 69, wood, 4)
p(0, 0, 44, 2592, 1324, 27, white, 2)
rack(0, 0, 45, 2640, 1370, 29, 41, zinc, 3)
for i in [-1, 1]:
    for j in [-1, 1]:
        p(i * 1290, j * 655, 64, 60, 60, 8, flint, 2)
        disc(i * 1290, j * 655, 68, 6, 3, nickel)
p(0, -621, 81, 2580, 22, 106, zinc, 3)
p(0, -613, 132, 2580, 38, 7, steel, 2)
p(891, -591, 91, 175, 41, 60, iron, 4)
for j in range(3):
    x = -680 + 214 * j
    bar((x - 67, -597, 96), (x + 66, -597, 96), 13, ivory)
    bar((x + 47, -597, 96), (x + 78, -597, 96), 14, [blue, red, ink][j])
for j in range(7):
    x = -829 + 212 * j
    p(x, 127 + 71 * sin(j * 2), 58, 134, 10, 1, steel)
    p(x, 29, 58, 60, 6, 1, steel)
    if j:
        bar(
            (x - 212, 127 + 71 * sin((j - 1) * 2), 58),
            (x, 127 + 71 * sin(j * 2), 58),
            2,
            blue,
            6,
        )
finish(0, 7060, 0, 1560)

model("OF-27", "Venetian blinds")
rack(0, 0, 0, 2656, 1972, 46, 110, zinc, 4)
for i in range(13):
    slat(0, -890 + i * 143, 52, 2581, 12, 107, ivory, 0.319)
for x in [-980, -946, 946, 980]:
    p(x, 0, 71, 9, 1886, 9, steel)
p(0, 944, 46, 2654, 67, 121, flint, 4)
p(0, -937, 55, 2654, 44, 145, ivory, 4)
finish(0, 1848, 0, 1900)

model("OF-13", "Phone pedestal")
p(0, 564, 0, 354, 1098, 323, wood, 4)
p(0, 1115, 0, 411, 55, 373, wood, 8)
p(0, 1097, 0, 409, 5, 370, brass)
p(0, 37, 0, 380, 74, 352, iron, 5)
for i in [-1, 1]:
    p(i * 165, 563, 164, 22, 1040, 17, oak, 3)
for j in range(3):
    y = 227 + j * 335
    p(0, y, 167, 305, 326, 24, oak, 3)
    p(0, y, 181, 271, 285, 15, wood, 5)
    rack(0, y, 191, 254, 267, 9, 6, oak, 1)
    disc(0, y + 52, 188, 19, 6, brass)
    disc(0, y + 52, 193, 7, 18, iron)
    disc(0, y + 52, 208, 15, 13, brass)
finish(-1460, 90, -0.12)

model("OF-20", "Library volume")
p(0, 125, 0, 172, 240, 125, paper)
for i in [-1, 1]:
    p(i * 89, 125, 0, 6, 250, 130, tinted)
p(0, 125, 61, 184, 250, 9, tinted)
for y in [18, 182, 196, 228]:
    p(0, y, 66, 171, 4, 3, brass)
p(0, 87, 66, 127, 63, 2, ivory)
for i in range(3):
    p(0, 104 - i * 14, 68, 92 - i * 15, 4, 2, ink)
finish(673, 0, 0.08, 812.5)

model("OF-12", "Canteen mug")
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (32, 0),
        (39, 7),
        (44, 111),
        (45, 119),
        (41, 122),
        (37, 120),
        (34, 93),
        (0, 93),
    ],
    white,
    20,
)
pole(0, 100, 0, 36, 2, coffee, 20)
ring(0, 88, 0, 43, 2, blue, 20)
pipe([(41, 94, 0), (63, 95, 0), (82, 72, 0), (79, 43, 0), (41, 26, 0)], 7, white)
finish(351, -306, 0, 812.5)
render("Workrooms", (-0.16, 0, 1.13), (1.91, -5.17, 2.97))
