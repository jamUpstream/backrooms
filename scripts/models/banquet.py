from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *

model("BN-23", "Folding banquet table")
p(0, 731, 0, 2340, 67, 1050, ivory, 14)
for side in [-1, 1]:
    x = side * 920
    for j in [-1, 1]:
        z = j * 381
        pole(x, 6, z, 28, 50, ink)
        pole(x, 41, z, 21, 673, zinc)
        p(x, 678, z, 101, 51, 64, flint, 5)
        bar((x - 34, 674, z), (x + 34, 674, z), 15, nickel)
        bar((x, 286, z), (x - side * 323, 704, z * 0.89), 12, zinc)
        p(0, 676, z, 2050, 48, 30, iron, 4)
    bar((x, 280, -381), (x, 280, 381), 12, zinc)
finish(0, 0, 0)
model("BN-25", "Pinstriped side plate")
spin(
    0,
    0,
    0,
    [
        (0, 3),
        (68, 3),
        (68, 0),
        (74, 0),
        (74, 3),
        (93, 4),
        (125, 19),
        (126, 22),
        (122, 24),
        (114, 23),
        (90, 10),
        (0, 9),
    ],
    white,
    24,
)
ring(0, 23, 0, 118, 1.6, tinted, 24)
ring(0, 20, 0, 107, 1.2, brass, 24)
for i in range(8):
    a = tau * i / 8
    p(101 * sin(a), 17, 101 * cos(a), 9, 2, 7, tinted).rotation_euler.z = a
finish(-367, -306, 0, 764.5)
model("BN-08", "Wax paper cup")
spin(
    0,
    0,
    0,
    [(0, 0), (31, 0), (41, 118), (38, 120), (35, 114), (28, 9), (0, 9)],
    tinted,
    16,
)
ring(0, 117, 0, 40, 2.6, white)
ring(0, 9, 0, 31, 1.6, paper)
for y in [66, 77]:
    ring(0, y, 0, 31 + 0.086 * y, 2, white)
finish(-179, -233, 0, 764.5)
model("BN-47", "Latex balloon")
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (17, 0),
        (10, 13),
        (15, 20),
        (10, 26),
        (18, 49),
        (49, 83),
        (114, 139),
        (160, 191),
        (183, 245),
        (188, 300),
        (180, 353),
        (160, 391),
        (125, 427),
        (88, 450),
        (42, 463),
        (0, 467),
    ],
    tinted,
    20,
)
ring(0, 16, 0, 13, 2, ivory)
if not game:
    pole(0, -646, 0, 2, 651, ivory)
finish(-845, -14, 0, 1410)
upholstery = material("Marine vinyl", (0.065, 0.18, 0.36), 6, rough=0.4, tint=0.2)
model("BN-10", "Ticket counter swivel stool")
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (203, 0),
        (203, 19),
        (188, 26),
        (176, 57),
        (132, 68),
        (85, 80),
        (64, 113),
        (54, 145),
        (50, 446),
        (64, 478),
        (170, 489),
        (183, 530),
        (0, 530),
    ],
    zinc,
    20,
)
ring(0, 24, 0, 195, 6, ink, 20)
ring(0, 132, 0, 61, 8, nickel)
ring(0, 442, 0, 55, 6, ink)
for j in range(6):
    a = j * tau / 6
    pole(171 * cos(a), 42, 171 * sin(a), 10, 25, flint, 6)
ring(0, 292, 0, 190, 11, nickel, 24)
for j in range(3):
    a = j * tau / 3
    bar((0, 292, 0), (190 * cos(a), 292, 190 * sin(a)), 9, zinc)
spin(0, 0, 0, [(0, 514), (227, 514), (245, 535), (245, 557), (0, 564)], nickel, 24)
spin(
    0,
    0,
    0,
    [(0, 546), (229, 546), (251, 575), (251, 614), (234, 648), (195, 663), (0, 669)],
    upholstery,
    24,
)
ring(0, 617, 0, 247, 5, paper, 24)
for i in [-1, 1]:
    pipe(
        [
            (i * 139, 517, -76),
            (i * 147, 515, -212),
            (i * 147, 547, -249),
            (i * 147, 878, -251),
            (i * 147, 966, -227),
        ],
        13,
        nickel,
    )
    disc(i * 147, 942, -276, 17, 55, zinc)
p(0, 924, -216, 459, 228, 87, upholstery, 42)
p(0, 919, -181, 398, 160, 39, upholstery, 19)
for i in [-1, 1]:
    disc(i * 93, 932, -176, 12, 16, ivory)
p(0, 924, -216, 461, 9, 90, paper, 3)
finish(1394, -28, -0.4)
model("BN-11", "Soda and paper straw")
spin(
    0,
    0,
    0,
    [(0, 0), (41, 0), (56, 174), (54, 180), (50, 178), (46, 149), (0, 149)],
    paper,
)
pole(0, 163, 0, 50, 1, coffee, 20)
ring(0, 177, 0, 54, 2.4, white)
for y in [35, 48, 118, 124]:
    ring(0, y, 0, 41 + y * 0.086, 2, red)
pole(0, 65, 0, 48, 37, teal)
bar((0, 147, 0), (22, 228, 10), 5, red)
bar((21, 224, 9), (37, 236, 16), 5, white)
finish(455, -283, 0, 764.5)
model("BN-18", "Cake stand")
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (151, 0),
        (153, 4),
        (162, 6),
        (183, 14),
        (182, 23),
        (175, 25),
        (165, 20),
        (0, 20),
    ],
    zinc,
    32,
)
ring(0, 24, 0, 180, 2, brass, 32)
pole(0, 19, 0, 165, 3, paper, 32)
finish(0, 30, 0, 764.5)
model("BN-21", "Striped wax candle")
pole(0, 0, 0, 5.5, 82, tinted)
for i in range(5):
    ring(0, 12 + i * 14, 0, 5.4, 0.9, white, 12)
bar((0, 81, 0), (1, 93, -2), 1.2, ink, 8)
finish(0, 30, 0, 786.5)
render("Banquet", (0.15, 0, 0.925), (2.4, -6.1, 2.65))
