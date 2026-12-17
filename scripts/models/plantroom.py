from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *

model("PL-19", "Jacketed pressure tank")
oxide = material("Fired clay enamel", (0.282, 0.114, 0.059), 12, metal=0.4, tint=0.31)
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (513, 0),
        (526, 40),
        (526, 98),
        (599, 119),
        (653, 169),
        (653, 1741),
        (633, 1792),
        (544, 1849),
        (420, 1876),
        (202, 1908),
        (94, 1910),
        (0, 1910),
    ],
    oxide,
    32,
)
for y, r in [(36, 529), (170, 655), (1052, 655), (1741, 655), (1906, 170)]:
    ring(0, y, 0, r, 16, iron, 32)
    ring(0, y + 12, 0, r + 11, 6, zinc, 32)
for j in range(12):
    a = tau * j / 12
    pole(144 * cos(a), 1910, 144 * sin(a), 10, 30, nickel, 6)
for i in [-1, 1]:
    pole(i * 304, 204, 584, 14, 1495, flint)
    for y in [204, 1050, 1696]:
        p(i * 304, y, 579, 56, 62, 52, zinc, 4)
disc(0, 1162, 629, 113, 34, flint)
p(0, 694, 648, 237, 180, 21, iron, 6)
p(0, 694, 661, 222, 156, 7, brass)
for i in range(6):
    p(-16, 746 - i * 19, 666, 137 + i % 3 * 13, 8, 3, coffee)
for i in [-1, 1]:
    for j in [-1, 1]:
        bolt(99 * i, -665, 694 + j * 65, 6)
finish(-1570, 183, 0)
model("PL-14", "Wall mounted pool steps")
for i in [-1, 1]:
    x = i * 263
    pipe(
        [
            (x, 8, 388),
            (x, 1140, 388),
            (x, 1231, 388),
            (x, 1342, 342),
            (x, 1386, 229),
            (x, 1386, 97),
        ],
        23,
        nickel,
    )
    bar((x, 254, 92), (x, 254, 388), 19, nickel)
    for y in [254, 1386]:
        disc(x, y, 94, 61, 22, zinc)
        disc(x, y, 116, 40, 15, nickel)
        for j in [-1, 1]:
            bolt(x + j * 48, -116, y, 6)
    pole(x, 0, 388, 25, 37, ink)
for j in range(4):
    y = 134 + 280 * j
    p(0, y, 390, 505, 36, 119, zinc, 5)
    for i in [-1, 1]:
        pole(i * 263, y - 23, 388, 29, 46, flint)
        bolt(i * 263, -417, y, 9)
    for z in [362, 390, 418]:
        p(0, y + 21, z, 436, 8, 14, ink, 2)
finish(-367, 0, 0)
model("PL-61", "Lounge table")
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (207, 0),
        (214, 18),
        (213, 29),
        (101, 58),
        (66, 77),
        (42, 109),
        (42, 345),
        (73, 383),
        (175, 414),
        (0, 414),
    ],
    iron,
    24,
)
ring(0, 32, 0, 195, 5, brass, 24)
ring(0, 106, 0, 48, 5, nickel)
spin(
    0,
    0,
    0,
    [(0, 398), (293, 398), (304, 407), (304, 443), (297, 450), (0, 450)],
    wood,
    28,
)
ring(0, 427, 0, 303, 3, brass, 28)
finish(381, -574, 0)
model("PL-58", "Television console")
p(0, 300, 0, 1354, 494, 632, wood, 8)
p(0, 564, 0, 1407, 44, 674, oak, 6)
p(0, 538, 0, 1387, 14, 654, coffee)
for i in [-1, 1]:
    for j in [-1, 1]:
        pole(578 * i, 0, 241 * j, 36, 60, coffee)
        pole(578 * i, 0, 241 * j, 38, 18, brass)
    x = 312 * i
    p(x, 292, 320, 602, 421, 17, coffee, 4)
    p(x, 292, 331, 591, 411, 16, wood, 5)
    rack(x, 292, 339, 554, 362, 10, 11, oak, 2)
    for j in [-1, 1]:
        disc(x + j * 54, 390, 338, 18, 7, brass)
        disc(x + j * 54, 390, 343, 9, 24, brass)
    bar((x - 72, 390, 367), (x + 72, 390, 367), 12, brass)
    for y in [135, 450]:
        pole(x + i * 297, y, 332, 7, 57, brass)
finish(1273, 0, 0)
model("PL-11", "Hanging aisle number rails")
for i in [-1, 1]:
    p(0, i * 269, 0, 1120, 46, 29, red, 3)
    p(0, i * 290, 0, 1120, 6, 31, iron)
    for j in [-1, 1]:
        bolt(j * 526, -15, i * 268)
        p(i * 548, 0, 13 * j, 16, 505, 7, zinc)
    pole(i * 420, 286, 0, 14, 22, iron)
finish(1238, 0, 0, 1752)
model("PL-51", "Library pendant")
for i in [-1, 1]:
    p(0, 146 * i, 0, 510, 49, 510, wood, 6)
    p(0, 162 * i, 0, 497, 19, 497, brass)
    p(0, 127 * i, 0, 465, 12, 465, brass)
    for j in [-1, 1]:
        pole(i * 214, -126, j * 214, 13, 252, brass)
        for k in [-1, 1]:
            p(i * 215, 0, j * 76, 9, 257, 7, brass)
            p(j * 76, 0, i * 215, 7, 257, 9, brass)
pole(0, 161, 0, 44, 41, iron)
pole(0, -204, 0, 31, 37, brass)
if not game:
    p(0, 0, 0, 410, 250, 410, ivory)
finish(431, 0, 0, 1576)
model("PL-38", "Index drawer")
p(0, 0, 0, 744, 305, 59, tinted, 5)
rack(0, 58, 35, 175, 71, 12, 9, brass)
p(0, 58, 31, 167, 65, 5, paper)
for j in range(2):
    p(-11, 64 - j * 14, 34, 110 - j * 25, 4, 1, flint)
for i in [-1, 1]:
    disc(i * 68, -44, 29, 16, 28, zinc, 8)
bar((-75, -44, 55), (75, -44, 55), 10, iron, 8)
finish(1250, 0, 0, 913)
model("PL-89", "Archive tote")
p(0, 174, 0, 520, 348, 520, oak, 4)
p(0, 340, 0, 532, 36, 532, paper, 3)
for i in [-1, 1]:
    p(0, 279, i * 260, 126, 34, 5, coffee, 2)
    p(0, 169, i * 261, 192, 122, 4, paper)
    for j in range(4):
        p(0, 201 - 17 * j, i * 264, 133 - j * 11, 5, 3, flint)
p(0, 359, 0, 528, 3, 92, fabric)
finish(1249, 0, 0, 1102)
render("Plantroom", (-0.1, 0, 1.03), (2.7, -7.05, 2.43))
