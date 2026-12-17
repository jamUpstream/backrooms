from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *

model("MO-27", "Twin reel animation camera")
for i in range(3):
    a = tau * i / 3

    def leg(r, y):
        return (r * sin(a), y, r * cos(a))

    pole(*leg(730, 0), 66, 68, ink)
    bar(leg(730, 43), leg(341, 816), 36, zinc)
    for j in [-1, 1]:
        u = j * 44 * cos(a)
        v = -j * 44 * sin(a)
        bar(
            (u + 501 * sin(a), 485, v + 501 * cos(a)),
            (u + 143 * sin(a), 1180, v + 143 * cos(a)),
            32,
            wood,
        )
    bar(leg(508, 478), leg(464, 560), 84, brass, 12)
    bar(leg(499, 500), (0, 431, 0), 18, zinc)
    bar(leg(183, 1104), leg(136, 1196), 74, iron)
pole(0, 349, 0, 42, 904, iron)
pole(0, 396, 0, 93, 68, brass)
for y, r, h, c in [(1094, 224, 83, iron), (1177, 239, 70, brass), (1247, 217, 29, ink)]:
    pole(0, y, 0, r, h, c, 18)
p(0, 1601, 0, 520, 712, 1044, flint, 59)
for side in [-1, 1]:
    p(side * 259, 1589, 0, 37, 574, 885, iron, 16)
    p(side * 279, 1589, 0, 14, 539, 824, zinc, 6)
    for i in range(7):
        p(side * 288, 1700 - i * 44, -199, 15, 21, 246, ink)
    for y in [1354, 1822]:
        for z in [-351, 351]:
            bar((side * 284, y, z), (side * 299, y, z), 16, nickel, 8)
    bar((side * 280, 1578, 152), (side * 320, 1578, 152), 102, brass, 16)
    bar((side * 320, 1578, 152), (side * 379, 1578, 152), 70, iron, 16)
    z = side * 445
    bar((-163, 2310, z), (163, 2310, z), 392, ink, 32)
    for j in [-1, 1]:

        def shaft(x, length, y, z, r, c, n=20):
            bar((j * x, y, z), (j * (x + length), y, z), r, c, n)

        shaft(160, 41, 2310, z, 430, zinc, 32)
        shaft(201, 9, 2310, z, 409, nickel, 32)
        shaft(210, 8, 2310, z, 390, flint, 32)
        for k in range(6):
            a = k * tau / 6 + side * 0.18
            y = 2310 + 262 * sin(a)
            u = z + 262 * cos(a)
            shaft(216, 7, y, u, 99, zinc, 12)
            shaft(223, 5, y, u, 85, ink, 12)
        shaft(218, 32, 2310, z, 117, zinc)
        shaft(250, 40, 2310, z, 58, brass, 10)
        shaft(290, 14, 2310, z, 31, ink, 8)
    p(0, 1955, z, 345, 119, 206, iron, 24)
bar((379, 1578, 152), (412, 1334, 152), 21, zinc)
bar((396, 1334, 152), (563, 1334, 152), 38, wood)
for z, r, h, c in [
    (-524, 232, 48, brass),
    (-570, 199, 291, iron),
    (-660, 215, 51, zinc),
    (-763, 221, 29, zinc),
    (-850, 254, 89, brass),
    (-939, 224, 19, ink),
    (-958, 199, 12, glass),
]:
    disc(0, 1640, z, r, -h, c, 24)
for i in range(26):
    a = i * tau / 26
    disc(218 * sin(a), 1640 + 218 * cos(a), -855, 7, 61, flint, 6)
disc(0, 1640, 511, 96, 153, ink)
disc(0, 1640, 661, 111, 26, coffee)
pipe([(-168, 1378, 383), (-178, 1372, 659), (-249, 1371, 867)], 18, nickel)
bar((-235, 1371, 816), (-310, 1371, 1025), 30, ink)
finish(-3070, -326, -2.08)
model("MO-46", "Diorama table")
p(0, 1040, 0, 4600, 180, 2500, oak, 33)
for i in [-1, 1]:
    for j in [-1, 1]:
        p(i * 2000, 498, j * 1000, 170, 996, 170, wood, 12)
        p(i * 2000, 58, j * 1000, 184, 116, 184, iron, 8)
    p(i * 2000, 256, 0, 122, 136, 1916, wood, 9)
    p(0, 870, i * 1000, 4100, 162, 114, wood, 8)
    p(0, 1060, i * 1249, 4560, 38, 12, brass)
p(0, 1130, 0, 4480, 5, 709, iron, 2)
for j in range(18):
    p((j - 8.5) * 237, 1134, 0, 138, 3, 21, ivory)
finish(0, 0, 0)
model("MO-57", "Dollhouse")
p(0, 275, 0, 570, 550, 660, tinted, 19)
p(0, 39, 0, 588, 78, 666, wood, 4)
for i in [-1, 1]:
    for j in [-1, 1]:
        p(i * 173, 341, j * 328, 136, 183, 28, ivory, 4)
        p(i * 173, 341, j * 344, 106, 151, 13, blue)
        p(i * 173, 341, j * 353, 12, 164, 11, ivory)
        p(i * 173, 341, j * 353, 116, 12, 11, ivory)
    p(0, 151, i * 335, 142, 303, 25, wood, 7)
    disc(i * 46, 147, i * 346, 12, i * 14, brass)
    p(i * 153, 636, 0, 396, 54, 742, flint, 7).rotation_euler.y = i * 0.61
    for j in range(6):
        p(i * (37 + j * 56), 746 - j * 39, 0, 72, 22, 743, teal, 4).rotation_euler.y = (
            i * 0.61
        )
p(159, 701, -132, 71, 222, 102, red, 3)
p(159, 813, -132, 86, 29, 112, paper, 3)
finish(48, -730, 0, 1130)
model("BN-89", "Counter tray")
p(0, 8, 0, 690, 16, 880, flint, 7)
for i in [-1, 1]:
    p(i * 333, 54, 0, 26, 99, 867, zinc, 5)
    p(0, 54, i * 427, 651, 99, 26, zinc, 5)
    p(i * 334, 103, 0, 32, 14, 890, nickel, 5)
    p(0, 103, i * 429, 644, 14, 32, nickel, 5)
    p(0, 63, i * 442, 194, 41, 9, iron, 4)
for j in range(11):
    p(-275 + j * 55, 19, 0, 14, 7, 791, iron, 2)
finish(1647, 215, 0, 1132)
render("Soundstage", (-0.89, 0, 1.33), (-5.86, -9.51, 4.01))
