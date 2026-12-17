from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *

model("ID-19", "Numbered magnetic pass")
p(0, 8, 0, 174, 16, 83, iron, 5)
p(0, 17, 0, 166, 10, 36, zinc, 3)
p(0, 21, 0, 152, 8, 19, ink, 2)
p(0, 84, 0, 197, 132, 9, paper, 4)
for side in [-1, 1]:
    p(0, 122, side * 4.9, 196, 22, 1, flint)
    p(0, 106, side * 5, 196, 6, 1, red)
    for i in range(6):
        p(28, 93 - i * 5, side * 5, 92 - (i % 4) * 12, 2, 1, iron)
    for i in range(33):
        w = [1.1, 2, 3.1, 1.5, 1.9][i % 5]
        p(-24 + i * 3.35, 48, side * 5, w, 19, 1, ink)
    p(-62, 68, side * 5, 50, 50, 1, flint, 0.45)
    for i in range(3):
        for j in range(3):
            p(-75 + i * 13, 55 + j * 13, side * 5.9, 12, 12, 1, brass, 0.35)
    for x in [-69, -55]:
        p(x, 68, side * 6.6, 2, 23, 1, coffee)
    for x in [-89, 89]:
        for y in [34, 140]:
            disc(x, y, side * 4.2, 3, side * 1.5, brass)
    if side == 1:
        stamp("L5   098", 48, -5.9, 122, 18, ivory)
        stamp("SERVICE", -56, -5.9, 122, 15, ivory)
        stamp("5  0  4  2      1  7", 32, -5.9, 31, 8, iron)
    else:
        stamp("SERVICE   ACCESS    07", 0, 6, 122, 16, ivory).rotation_euler.z = pi
        stamp("0 9 8   -   4 7 2 9   -   C", -12, 6, 31, 9, iron).rotation_euler.z = pi
        for i in range(8):
            for j in range(8):
                if (i * j + 7 * i + j * 2) % 5 < 2:
                    p(-77 + i * 4, 53 + j * 4, -6.9, 3.9, 3.9, 0.5, ink)
for i in [-1, 1]:
    p(0, 147, i * 7, 31, 29, 4, nickel, 1.8)
    disc(0, 143, i * 8, 5, i * 3, brass)
    for j in range(4):
        p(0, 150 + j * 2.6, i * 9.2, 22, 0.9, 1, zinc)
bar((-19, 158, 0), (19, 158, 0), 5, iron)
pipe(
    [(14 * sin(j * tau / 24), 171 + 14 * cos(j * tau / 24), 0) for j in range(24)],
    2.3,
    brass,
    loop=True,
)
finish(0, -38, 0, 985, instrument=True)
model("ID-98", "Service pedestal")
p(0, 34, 0, 460, 68, 410, iron, 8)
p(0, 71, 0, 392, 29, 334, flint, 4)
p(0, 495, 0, 310, 862, 260, teal, 5)
p(0, 484, 132, 267, 758, 9, ink, 4)
p(0, 485, 137, 260, 747, 7, zinc, 3)
for i in range(6):
    y = 317 + 44 * i
    p(0, y, 141, 210, 21, 3, ink)
    slat(0, y + 8, 148, 218, 18, 8, flint, -0.59)
for i in [-1, 1]:
    p(i * 146, 490, 132, 14, 854, 18, flint, 2)
    for y in [133, 595, 787]:
        bolt(i * 111, -141, y, 6)
    for j in [-1, 1]:
        pole(i * 199, 67, j * 177, 11, 11, nickel, 6)
p(0, 851, 0, 320, 45, 271, yellow, 4)
p(0, 917, 0, 376, 27, 311, iron, 6)
p(0, 953, 0, 450, 54, 380, zinc, 6)
p(0, 980, 0, 431, 10, 366, flint, 4)
p(0, 683, 144, 163, 112, 8, brass, 3)
p(0, 683, 149, 148, 97, 3, iron)
for y in [653, 666, 679, 692]:
    p(-14, y, 151, 106, 4, 2, paper)
stamp("04", 0, -151, 715, 31, ivory)
finish(0, 0, 0, instrument=True)
model("ID-35", "Three way lock indicator")
p(0, 0, -2, 170, 350, 69, flint, 6)
p(0, 0, 33, 149, 326, 12, zinc, 5)
p(0, 38, 43, 116, 172, 9, glass, 4)
for i in [-1, 1]:
    for y in [-144, 144]:
        bolt(i * 57, -40, y, 5)
for y in [-15, 40, 95]:
    rack(0, y, 48, 94, 36, 6, 5, brass, 1)
p(0, -108, 46, 114, 46, 18, ink, 5)
for y in [-130, -86]:
    p(0, y, 57, 115, 5, 9, nickel, 1)
for i in range(9):
    p(i * 12 - 48, -65, 40, 4, 13 if i % 2 == 0 else 7, 3, ink)
finish(281, 0, -0.31, 1099, instrument=True)
model("ID-28", "Maintenance carbon copy")
p(0, 1, 0, 225, 2, 280, fabric, 0.66)
p(-7, 2.6, 0, 211, 1.2, 280, paper, 0.5)
p(-31, 3.6, -92, 120, 0.8, 21, red)
stamp("SERVICE", -31, 92, 4.15, 15, paper).rotation_euler.x = 0
p(-87, 3.56, 0, 2, 0.6, 256, red)
for i in range(8):
    pole(-100, 3, -109 + 31 * i, 3, 0.6, coffee)
for j in range(17):
    if j in (5, 11):
        continue
    x = -76
    for n in range(6):
        w = 9 + 4 * ((j * 7 + n * 11) % 7)
        if x + w > 92:
            break
        p(x + w / 2, 3.54, j * 9 - 65, w, 0.6, 1.8, flint)
        x += w + 5
for i in range(7):
    slat(
        98 + i * 4, 3 + 0.018 * (i * 4) ** 2, 0, 5.8, 0.88, 280, paper
    ).rotation_euler.y = -0.142 * i
pipe(
    [
        (80, 4.5, -97),
        (80, 5, -140),
        (74, 5, -145),
        (68, 5, -140),
        (68, 5, -109),
        (74, 5, -106),
        (75, 5, -133),
    ],
    1.1,
    nickel,
)
p(59, 3.6, 109, 60, 0.9, 16, teal)
finish(-344, -250, 0, 0, instrument=True)
render("Clearance", (0.025, 0, 1.02), (0.51, -1.35, 1.32))
