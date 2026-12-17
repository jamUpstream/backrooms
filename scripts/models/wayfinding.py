"""OF-26 enamel board and MK-18 portable chisel marker, in millimetres."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *


def board():
    model("OF-26", "Porcelain steel / magnetic writing board")
    p(0, 0, 0, 2640, 1370, 69, wood, 4)
    p(0, 0, 44, 2592, 1324, 27, white, 2)
    rack(0, 0, 48, 2640, 1370, 33, 39, zinc, 3)
    rack(0, 0, 60, 2562, 1292, 5, 6, flint)
    rack(0, 0, 65, 2622, 1352, 4, 6, nickel, 1)
    for i in [-1, 1]:
        for j in [-1, 1]:
            x, y = i * 1291, j * 656
            p(x, y, 65, 60, 60, 12, flint, 4)
            disc(x, y, 71, 9, 2, ink)
            disc(x, y, 73, 6, 2, nickel)
            p(x, y, 75, 7, 2, 1, iron)
        p(i * 1277, -605, 96, 24, 43, 88, flint, 4)
    # Return lip sits below the axis of the pickup.
    p(0, -617, 96, 2540, 14, 86, zinc, 2)
    p(0, -610, 138, 2540, 26, 6, nickel, 2)
    p(0, -614, 142, 2528, 3, 2, flint)
    p(924, -603, 96, 176, 14, 61, ink, 3, "Felt")
    p(924, -579, 96, 182, 34, 65, teal, 7, "Duster")
    for j in range(9):
        p(860 + j * 16, -576, 129, 6, 18, 2, flint, 1)
    for x, m in [(-954, red), (-740, iron)]:
        bar((x - 78, -597, 96), (x + 68, -597, 96), 12, ivory)
        bar((x + 36, -597, 96), (x + 83, -597, 96), 13, m)
        bar((x - 82, -597, 96), (x - 69, -597, 96), 13, m)
    # Inventory card held by a pair of magnetic buttons.
    p(-1104, 398, 58.5, 205, 297, 1, paper)
    p(-1104, 498, 59.5, 163, 12, 1, blue)
    for j in range(9):
        p(-1104, 465 - 22 * j, 59.5, 163, 2, 1, zinc)
    for x, y, m in [(-1180, 523, red), (-1035, 525, flint), (1180, 537, teal)]:
        disc(x, y, 57, 23, 6, iron)
        disc(x, y, 63, 21, 13, m)
        disc(x, y, 76, 17, 2, m)
    finish(0, 7060 if __name__ != "__main__" else 0, 0, 1560)


def marker():
    model("MK-18", "Indelible / cobalt 18")
    cobalt = material("Ultramarine", (0.018, 0.092, 0.78), 6, rough=0.29)
    orange = material("Signal", (0.99, 0.212, 0.015), 6)
    for a, b, radius, mat in [
        (-97, -86, 18, cobalt), (-86, -81, 16, iron),
        (-81, 42, 16, white), (-73, -60, 16.3, orange),
        (-56, -53, 16.3, ink), (27, 35, 16.3, cobalt),
        (41, 46, 17, ink), (46, 96, 18, cobalt),
        (96, 99, 15, cobalt), (49, 52, 18.4, white)
    ]:
        bar((a, 18, 0), (b, 18, 0), radius, mat, 24, "Sleeve")
    for j in range(13):
        a = j * pi / 12
        y, z = 18 + cos(a) * 17.7, sin(a) * 17.7
        bar((74, y, z), (92, y, z), 0.85, cobalt, 6, "Cap flute")
    p(82, 37, 0, 17, 7, 9, cobalt, 2)
    p(53, 41, 0, 73, 4, 9, cobalt, 1, "Pocket clip")
    stamp("MK / 18", -14, -16.2, 18, 13, ink)
    stamp("MK / 18", -14, 0, 34.2, 13, ink).rotation_euler.x = 0
    finish(0, -96, 0, 950, instrument=True)


if __name__ == "__main__":
    s.name = "Wayfinding"
    board()
    marker()
    render("Wayfinding", (0, 0, 1.56), (0.64, -5.55, 2.14))
