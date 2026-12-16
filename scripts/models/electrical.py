"""Electrical Station. Millimetres with the operator side facing -Y."""

import sys
from pathlib import Path
from math import pi, sin, cos

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    s,
    game,
    model,
    finish,
    material,
    block,
    bolt,
    brass,
    rod,
    iron,
    ink,
    nickel,
    shape,
    lathe,
    stamp,
    render,
)

s.name = "Electrical Station | Distribution hall"
reed = material("Reed enamel", (0.208, 0.287, 0.239), 5, 0.31, 0.53, 1, (0.94, 1, 0.95))
sage = material("Pale sage", (0.28, 0.37, 0.315), 5, 0.28, 0.48, 1, (1, 1, 1))
steel = material("Zinc grey", (0.225, 0.231, 0.214), 5, 0.56, 0.42)
tank = material("Oil green", (0.104, 0.158, 0.139), 5, 0.38, 0.53, 1, (1, 0.978, 0.94))
fin = material("Pressed steel", (0.068, 0.102, 0.087), 5, 0.44, 0.56)
ceramic = material("Glazed porcelain", (0.241, 0.093, 0.041), 5, 0.18, 0.212)
bakelite = material("Black phenolic", (0.035, 0.031, 0.028), 6, 0, 0.29)
cream = material("Aged melamine", (0.698, 0.582, 0.382), 6, 0, 0.28, swatch=(0.259, 0.219, 0.151))
porcelain = material("China white", (0.732, 0.701, 0.623), 6, 0, 0.32, swatch=(0.316, 0.301, 0.248))
scale_card = material("Meter scale", (0.72, 0.638, 0.456), 6, 0, 0.67, swatch=(0.151, 0.138, 0.104))
plate_resin = material("Wall plate", (0.59, 0.494, 0.317), 6, 0, 0.43, swatch=(0.143, 0.12, 0.086))
red = material("Vermilion", (0.431, 0.024, 0.009), 6, 0, 0.25)
amber = material("Amber", (0.71, 0.268, 0.015), 6, 0, 0.19)
green = material("Bottle green", (0.034, 0.219, 0.093), 6, 0, 0.23)
ochre = material("Warning yellow", (0.84, 0.539, 0.03), 6, 0, 0.51)


def face(name, x, h, d, w, height, depth, m, b=0):
    return block(name, (x, -d, h), (w, depth, height), m, b)


def cap(name, x, h, d, r, depth, m, n=12):
    return rod(name, (x, -d, h), (x, -d - depth, h), r, m, n)


def flash(x, h, d, size):
    def decal(points, offset, m):
        vs = [(x + u * size, -d - offset, h + v * size) for u, v in points]
        shape("Enamel badge", vs, [tuple(range(len(vs)))], m)

    decal([(-0.5, -0.35), (0.5, -0.35), (0, 0.52)], 0, ink)
    decal([(-0.424, -0.31), (0.424, -0.31), (0, 0.426)], 0.5, ochre)
    decal([(-0.12, -0.055), (0.01, -0.02), (0.04, 0.24)], 1, ink)
    decal([(-0.04, 0.054), (0.015, -0.258), (0.113, 0.083)], 1, ink)


def plate(x, h, d, w):
    face("Data plate", x, h, d, w, w * 0.46, 5, iron, 2)
    face("Brushed label", x, h, d + 3, w * 0.94, w * 0.39, 2, steel)
    for i in range(4):
        face("Index", x - w * 0.294, h + (1.5 - i) * w * 0.075, d + 4, w * 0.21, w * 0.024, 1, ink)
        face(
            "Mark",
            x + w * 0.11,
            h + (1.5 - i) * w * 0.075,
            d + 4,
            w * (0.34 + i * 0.067),
            w * 0.016,
            1,
            ink,
        )
    for sign in (-1, 1):
        bolt(x + sign * 0.437 * w, -d - 4, h, 3, nickel)


# Standalone instances keep their origins on the steel door, below the instruments.
cx, cy, angle = -1140, 0, 0.22


def on_door(u, h):
    finish(cx + u * cos(angle) + 367 * sin(angle), cy + u * sin(angle) - 367 * cos(angle), angle, h)


model("EC-20", "Double front switchboard")
face("Recessed kick", 0, 55, 0, 1566, 110, 603, iron, 12)
face("Carcass", 0, 1050, 1, 1600, 1926, 662, reed, 14)
face("Foot rail", 0, 112, 4, 1608, 52, 666, reed, 6)
face("Crown", 0, 2013, 9, 1610, 54, 678, sage, 7)
face("Shadow gap", 0, 1061, 332, 1552, 1842, 10, ink)
for side in (-1, 1):
    u = 395 * side
    face("Folded door", u, 1060, 350, 761, 1840, 34, sage, 11)
    for z in (294, 1030, 1795):
        x = side * 775
        face("Strap", x, z, 355, 55, 92, 17, reed, 4)
        rod("Barrel", (x, -364, z - 62), (x, -364, z + 62), 13, steel, 10)
        rod("Pin", (x, -364, z + 58), (x, -364, z + 68), 10, brass, 8)
    face("Vent shadow", u, 462, 367, 517, 298, 5, ink, 2)
    for j in range(7):
        slat = face("Louvre", u, 340 + 41 * j, 374, 520, 31, 16, reed, 3 if not game else 0)
        slat.rotation_euler.x = -0.38
    for sign in (-1, 1):
        face("Crimp", u + sign * 259, 462, 371, 12, 300, 14, sage, 3)
    x = side * 82
    face("Handle inset", x, 991, 367, 81, 321, 9, iron, 4)
    face("Latch", x, 991, 374, 63, 294, 10, steel, 4)
    for z in (899, 1083):
        face("Stand off", x, z, 401, 27, 30, 54, nickel, 4)
    face("Grip", x, 991, 424, 28, 211, 32, bakelite, 9)
    cap("Lock", x, 821, 366, 19, 11, nickel)
    face("Keyway", x, 821, 377, 4, 16, 1, ink)
    # Two ceiling feeds terminate in the compression rings on the cabinet roof.
    rod("Gland", (u, -20, 2030), (u, -20, 2067), 64, iron, 12)
    rod("Ferrule", (u, -20, 2062), (u, -20, 2092), 52, steel, 8)
    face("Label holder", u, 1820, 368, 237, 68, 10, iron, 4)
    face("Label", u, 1820, 374, 214, 49, 3, cream)
    stamp("L - 1" if side < 0 else "L - 2", u, -376, 1820, 33, ink)
    flash(u + side * 270, 1660, 368, 113)
    plate(u, 225, 368, 164)
finish(cx, cy, angle)

# Pilot lamp centres match the existing light positions. The centre lamp is lit
# by the game on the original alternating bays only.
for side in (-1,) if game else (-1, 1):
    model("AM-43", "Moving-coil meter")
    face("Gasket", 0, 0, 4, 438, 365, 12, ink, 5)
    face("Housing", 0, 0, 35, 419, 349, 63, bakelite, 14)
    face("Window lip", 0, 63, 66, 347, 173, 11, steel, 5)
    face("Meter card", 0, 63, 72, 328, 155, 4, scale_card, 2)
    for j in range(-10, 11):
        t = j * 0.086
        r = 155
        tick = face(
            "Tick",
            r * sin(t),
            r * cos(t) - 55,
            75,
            3 if j % 5 == 0 else 2,
            18 if j % 5 == 0 else 11,
            1,
            red if j > 7 else ink,
        )
        tick.rotation_euler.y = t
    for j, label in enumerate(("0", "50", "100")):
        a = (j - 1) * 0.842
        stamp(label, 181 * sin(a), -75, 181 * cos(a) - 55, 18, ink)
    stamp("A", 0, -75, 37, 25, ink)
    # Gameplay draws a needle to a seeded graduation on each meter.
    if not game:
        needle = face("Pointer", side * 24, 50, 76, 4, 109, 2, red)
        needle.rotation_euler.y = side * 0.43
    cap("Zero adjust", 0, 0, 74, 13, 5, ink)
    for i, m in enumerate((red, amber, green)):
        x = (i - 1) * 103
        cap("Trim", x, -94, 65, 32, 12, nickel)
        cap("Lamp seat", x, -94, 76, 28, 6, iron)
        cap("Lens", x, -94, 81, 23, 9, m, 16)
    for i in (-1, 1):
        for j in (-1, 1):
            bolt(i * 187, -67, j * 151, 6, steel)
    on_door(side * 395, 1350)

for side in (-1, 1):
    model("CB-06" if side < 0 else "CB-16", "Six pole breaker tray")
    face("Mount", 0, 0, 9, 487, 326, 24, iron, 8)
    face("Rebate", 0, 0, 19, 463, 306, 17, bakelite, 5)
    for j in range(6):
        x = (j - 2.5) * 71
        face("Moulding", x, 7, 33, 68, 219, 27, porcelain if j < 3 else cream, 4)
        face("Socket", x, 8, 49, 57, 104, 11, ink, 2)
        off = side > 0 and j == 4
        face("Trip flag", x, 75, 48, 37, 16, 5, green if off else red)
        lever = face("Lever", x, 8 if off else 29, 66, 29, 27, 55, bakelite, 2)
        lever.rotation_euler.x = 0.51 if off else -0.51
        face("Ribbed grip", x, -3 if off else 40, 88, 59, 21, 18, red if j < 3 else ink, 4)
        face("Terminal", x, -80, 48, 28, 9, 4, iron)
        stamp(str(j + 1), x, -29, -124, 20, porcelain)
    face("Link", -106.5, 40, 96, 191, 12, 6, red, 2)
    on_door(side * 395, 924)

# Floor plane here is the top of the original concrete plinth.
tx, ty, turn = 1070, 220, -0.39
model("TX-17", "Finned transformer")
for i in (-1, 1):
    x = i * 439
    face("Shoe", x, 16, 0, 213, 32, 1912, iron, 6)
    face("Runner", x, 73, 0, 131, 101, 1800, steel, 8)
    for j in (-1, 1):
        rod("Anchor", (x, -916 * j, 28), (x, -916 * j, 54), 25, brass, 6)
face("Tank", 0, 830, 0, 1280, 1450, 1792, tank, 54)
for h in (156, 1441):
    face("Welded belt", 0, h, 0, 1297, 46, 1807, fin, 9)
face("Rim", 0, 1555, 0, 1325, 63, 1844, tank, 11)
face("Gasket", 0, 1590, 0, 1315, 13, 1830, ink, 4)
face("Lid", 0, 1632, 0, 1330, 76, 1850, tank, 18)
for side in (-1, 1):
    for i in range(-4, 5):
        rod("Cap bolt", (i * 141, side * 861, 1669), (i * 141, side * 861, 1690), 14, steel, 6)
    for i in range(-3, 4):
        rod("Cap bolt", (side * 606, i * 217, 1669), (side * 606, i * 217, 1690), 14, steel, 6)
    for h in (310, 1356):
        rod("Header", (-608, side * 937, h), (608, side * 937, h), 55, fin, 14)
        for j in (-1, 1):
            rod("Return", (j * 551, side * 868, h), (j * 551, side * 940, h), 50, tank)
    for i in range(-5, 6):
        x = i * 112
        face("Radiator", x, 825, side * 983, 48, 1193, 144, fin, 21)
        face("Pressed seam", x, 825, side * 1053, 17, 1119, 9, tank, 4)
    # Inset maintenance cover on each flank with welded stiffeners.
    face("Seal", side * 641, 833, 0, 14, 731, 939, ink, 6)
    face("Hatch", side * 653, 833, 0, 20, 711, 921, tank, 8)
    for j in [-1, 0, 1]:
        face("Bead", side * 664, 833, j * 184, 13, 603, 29, fin, 6)
    for i in (-1, 1):
        for j in range(-2, 3):
            rod(
                "Flange screw",
                (side * 662, i * 427, 833 + j * 143),
                (side * 674, i * 427, 833 + j * 143),
                12,
                steel,
                6,
            )
# Mount the label brackets directly on the outermost four fins.
face("Tab", 0, 977, 1051, 502, 348, 19, tank, 8)
flash(0, 980, 1062, 298)
plate(0, 609, 1057, 372)
cap("Drain", 475, 188, 876, 38, 118, iron)
cap("Plug", 475, 188, 985, 44, 27, brass, 6)
finish(tx, ty, turn)

for j in (0,) if game else (-1, 0, 1):
    model("PB-19", "Porcelain bushing")
    rod("Base", (0, 0, -3), (0, 0, 32), 109, iron, 20)
    rod("Seat", (0, 0, 31), (0, 0, 51), 87, steel, 16)
    for i in range(4):
        t = pi / 2 * i + pi / 4
        x, y = 93 * cos(t), 93 * sin(t)
        rod("Bolt", (x, y, 31), (x, y, 43), 9, brass, 6)
    section = [(58, 48)]
    for i in range(6):
        z = 52 + i * 52
        section.extend([(54, z), (91, z + 2), (96, z + 9), (94, z + 17), (60, z + 36), (53, z + 40)])
    section.extend([(51, 373), (41, 379)])
    lathe("Porcelain sheds", 0, 0, section, ceramic, 16)
    rod("Terminal", (0, 0, 370), (0, 0, 401), 55, brass, 12)
    rod("Ferrule", (0, 0, 395), (0, 0, 427), 44, nickel)
    rod("Boot", (0, 0, 418), (0, 0, 444), 36, ink)
    if not game:
        rod("Overhead lead", (0, 0, 431), (0, 0, 684), 30, ink)
    finish(tx + j * 540 * sin(turn), ty - j * 540 * cos(turn), turn, 1670)


# Plates share a shallow gasket so even a thin wall gets a flush mounting.
def wall_plate(w, h, spacing):
    face("Shadow line", 0, 0, 2, w, h, 4, iron, 1)
    face("Bevel", 0, 0, 8, w - 1, h - 1, 11, plate_resin, 5)
    face("Face plate", 0, 0, 13, w - 6, h - 6, 4, plate_resin, 2)
    for y in spacing:
        cap("Seat", 0, y, 14, 5, 1.5, steel)
        cap("Slotted screw", 0, y, 15, 3.8, 1.2, nickel)
        screw = face("Slot", 0, y, 16.3, 5.7, 0.91, 0.44, iron)
        screw.rotation_euler.y = 0.43 if y > 0 else -0.17


model("WS-13", "Wall switch")
wall_plate(86, 135, (-49, 49))
face("Trim", 0, 0, 16, 32, 64, 5, porcelain, 2)
face("Socket", 0, 0, 18, 23, 53, 4, bakelite, 2)
face("Pivot", 0, 0, 21, 19, 43, 12, plate_resin, 4)
toggle = face("Toggle", 0, 4, 31, 14, 15, 33, plate_resin, 4)
toggle.rotation_euler.x = -0.36
stamp("I", 0, -15.4, 37, 7, iron)
stamp("O", 0, -15.4, -37, 7, iron)
finish(-138, 105, 0, 1380)

model("SO-12", "Duplex outlet")
wall_plate(82, 127, (0,))
for y in (-26, 26):
    face("Cavity", 0, y, 14, 49, 42, 6, iron, 3)
    face("Receptacle", 0, y, 17, 47, 40, 7, porcelain, 3)
    for sign in (-1, 1):
        face("Recess", sign * 9, y + 6, 20.5, 5, 14 if sign < 0 else 12, 1.2, ink, 0.5)
    cap("Ground", 0, y - 9, 20, 4, 1.2, ink)
    face("Flat", 0, y - 11, 20.5, 8, 4, 1.2, ink)
finish(-138, 105, 0, 1090)

if not game:
    model("Mount", "Sample wall")
    face("Pier", 0, 943, -213, 242, 1886, 216, material("Plaster", (0.28, 0.267, 0.241), 3), 7)
    finish(-138, 0, 0)
    model("Feeds", "Cabinet conduit")
    for sign in (-1, 1):
        rod("Riser", (395 * sign, -20, 2070), (395 * sign, -20, 2346), 41, ink, 20)
    finish(cx, cy, angle)

render("Electrical", (-0.014, 0, 1.097), (0.7, -8.36, 3.11))
