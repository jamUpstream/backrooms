"""Panelled doors and mortise hardware. Millimetres, -Y is the show face."""

import sys
from math import pi, cos, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import s, model, finish, material, shape, block, lathe, rod, ink, iron, game, render

s.name = "Joinery | Four panels"
oak = material(
    "Oil darkened oak", (0.283, 0.112, 0.045), 13, rough=0.39, tint=0.68, swatch=(0.76, 0.55, 0.39)
)
field = material(
    "Quarter sawn panels", (0.209, 0.074, 0.032), 13, rough=0.47, tint=0.65, swatch=(0.54, 0.39, 0.246)
)
edge = material(
    "Exposed sapwood", (0.433, 0.216, 0.086), 13, rough=0.56, tint=0.68, swatch=(0.91, 0.69, 0.48)
)
recess = material(
    "Old stain", (0.079, 0.028, 0.012), 13, rough=0.53, tint=0.74, swatch=(0.19, 0.125, 0.092)
)
bronze = material("Patina", (0.295, 0.165, 0.056), metal=0.72, rough=0.4)
brass = material("Brushed brass", (0.514, 0.311, 0.112), metal=0.79, rough=0.31)
high = material("Burnished brass", (0.82, 0.55, 0.225), metal=0.83, rough=0.218)
guard = material("Dulled kick plate", (0.228, 0.166, 0.089), metal=0.63, rough=0.44)
if not game:
    for m in (oak, field, edge, recess):
        m.node_tree.nodes.get("Vector Math").inputs[1].default_value = (32, 32, 1.3)


def face(name, x, h, d, w, height, depth, m, b=0):
    return block(name, (x, -d, h), (w, depth, height), m, b)


def relief(name, x, h, w, height, steps, f, m):
    # Concentric rectangular rings produce continuous mitres and real bevels.
    verts = []
    for inset, d in steps:
        for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
            verts.append((x + u * (w / 2 - inset), -f * d, h + v * (height / 2 - inset)))
    faces = []
    for i in range(4, len(verts), 4):
        for j in range(4):
            k = (j + 1) % 4
            q = (i - 4 + j, i - 4 + k, i + k, i + j)
            faces.append(q if f > 0 else q[::-1])
    shape(name, verts, faces, m)


def pin(x, h, d, f, r, m):
    rod("Countersunk screw", (x, -d + f * 2, h), (x, -d - f * 0.8, h), r, m, 10)
    face("Screw slot", x, h, d + f * 0.9, r * 1.42, 0.88, 0.4, iron).rotation_euler.y = sin(x + h) * 1.1


def door():
    model("WD-11", "Four panel door")
    face("Core", 0, 1018.5, 0, 1128, 2033, 31, field, 2)
    for side in (-1, 1):
        face("Stile", side * 491, 1018.5, 0, 151, 2037, 48, oak, 2)
    for lo, hi in [(0, 179), (810, 1038), (1898, 2037)]:
        face("Rail", 0, (lo + hi) / 2, 0, 831, hi - lo, 48, oak, 1.6)
    for lo, hi in [(179, 810), (1038, 1898)]:
        face("Muntin", 0, (lo + hi) / 2, 0, 77, hi - lo, 48, oak, 1)
        for x in (-227, 227):
            for f in (-1, 1):
                relief("Quirk", x, (hi + lo) / 2, 377, hi - lo, [(0, 24), (4, 22), (8, 22)], f, recess)
                relief(
                    "Ovolo",
                    x,
                    (hi + lo) / 2,
                    377,
                    hi - lo,
                    [(8, 22), (10, 26), (14, 28), (18, 27), (24, 20), (31, 16), (31, 15)],
                    f,
                    oak,
                )
                relief("Panel bevel", x, (hi + lo) / 2, 377, hi - lo, [(38, 15.5), (65, 20)], f, field)
                face("Field", x, (hi + lo) / 2, 17 * f, 247, hi - lo - 130, 6, field)
    for f in (-1, 1):
        face("Kick plate", 0, 84, 25 * f, 1093, 123, 3, guard, 1)
        for x in (-525, -182, 182, 525):
            for h in (35, 133):
                pin(x, h, 26.5 * f, f, 4, brass)
        for j in range(17):
            x = ((71 * j + f * 123) % 946) - 470
            face(
                "Scuff",
                x,
                47 + (j * 29) % 72,
                26.7 * f,
                9 + (j * 17) % 65,
                0.55 + j % 3 * 0.28,
                0.5,
                bronze if j % 3 else brass,
            ).rotation_euler.y = sin(j) * 0.27
        # Uneven slivers of bare wood on the leading and trailing edges.
        for j in range(21):
            x = 565 * (1 if j % 3 else -1)
            h = (23 + j * 173 + f * 39) % 1950 + 10
            dx = -x * 0.001 * (3 + j % 11)
            v = [
                (x, -24.3 * f, h),
                (x + dx, -24.3 * f, h + 12),
                (x + dx * 0.55, -24.3 * f, h + 17),
                (x, -24.3 * f, h + 25 + (j * 13) % 48),
            ]
            shape("Worn varnish", v, [(0, 1, 2, 3) if dx * f > 0 else (3, 2, 1, 0)], edge)
    face("Mortise lock", 566.5, 944, 0, 3, 171, 34, bronze, 1)
    face("Bevel latch", 573, 947, 0, 12, 27, 19, brass, 3)
    for h in (873, 1015):
        rod("Lock screw", (567, 0, h), (569, 0, h), 4, brass, 10)


def casing():
    model("WD-13", "Lined frame")
    for side in (-1, 1):
        face("Jamb", side * 598.5, 1032.75, 0, 43, 2065.5, 209, oak, 1)
    face("Head", 0, 2092.5, 0, 1240, 54, 209, oak, 1)
    for f in (-1, 1):
        for x in (-621, 621):
            face("Plinth block", x, 92, f * 116, 88, 184, 32, oak, 1)
            face("Architrave", x, 1124.75, f * 113, 88, 1881.5, 24, oak, 2)
            face("Inner step", x - (31 if x > 0 else -31), 1124.75, f * 126, 13, 1881.5, 8, field, 1)
            face("Raised bead", x + (26 if x > 0 else -26), 1124.75, f * 127, 15, 1881.5, 12, edge, 3)
            face("Reed", x + (10 if x > 0 else -10), 1124.75, f * 125, 5, 1881.5, 3, recess, 1)
        face("Head casing", 0, 2109, f * 113, 1330, 87, 24, oak, 2)
        face("Drip bead", 0, 2136, f * 127, 1330, 15, 12, edge, 3)
        face("Inside bead", 0, 2078, f * 126, 1178, 13, 8, field, 1)
        face("Reed", 0, 2119, f * 125, 1330, 5, 3, recess)
    face("Strike", 577, 981, 0, 4, 170, 63, brass, 1)
    face("Keeper", 574.5, 981, 0, 2, 41, 20, ink)


def handle():
    model("WD-07", "Mortise set")
    # The spindle points at the viewer. Origin at the centre of the grip.
    face("Shadow", 0, -29, -77, 70, 208, 5, iron, 2)
    face("Backplate", 0, -29, -74, 67, 205, 6, bronze, 2)
    relief("Raised rim", 0, -29, 64, 202, [(0, -71), (2, -69), (4, -69), (6, -71)], 1, brass)
    for h in (-116, 58):
        pin(0, h, -71, 1, 4.4, high)

    def turn(name, h, section, m, n=18):
        o = lathe(name, 0, 0, section, m, n)
        o.location.z = h * 0.001
        o.rotation_euler.x = pi / 2

    turn("Rose", 0, [(26, -72), (28, -69), (27, -65), (23, -63), (21, -61), (14, -61)], brass)
    turn("Neck", 0, [(15, -64), (15, -59), (12, -57), (11, -39), (16, -34), (16, -29)], bronze)
    turn("Collar", 0, [(13, -42), (17, -41), (18, -37), (16, -35), (14, -34)], high)
    turn(
        "Grip",
        0,
        [
            (14, -32),
            (21, -29),
            (27, -21),
            (32, -10),
            (33, 0),
            (31, 11),
            (27, 18),
            (19, 24),
            (12, 26),
            (0, 27),
        ],
        brass,
        26,
    )
    turn("Polished rim", 0, [(32.55, -6), (33.7, -4), (33.7, -2), (33, 0)], high, 26)
    turn("Escutcheon", -73, [(18, -72), (20, -69), (18, -66), (0, -66)], brass)
    rod("Keyhole", (0, 67, -69), (0, 65, -69), 6, ink, 14)
    face("Ward", 0, -78, -66, 6, 14, 2, ink, 1)


def hinge():
    model("WD-12", "Butt hinge")
    rod("Pin", (0, 0, -61), (0, 0, 61), 7, iron, 12)
    for j in range(5):
        z = -55 + j * 22
        rod("Knuckle", (0, 0, z), (0, 0, z + 21), 10, brass if j % 2 else bronze, 16)
    for end in (-1, 1):
        rod("Finial", (0, 0, end * 55), (0, 0, end * 63), 11, high, 16)
        face("Wing", end * 22, 0, 0, 44, 103, 4, bronze, 1)
        for h in (-34, 0, 34):
            pin(end * 30, h, 2, 1, 4, brass)


if game:
    for create in (door, casing, handle, hinge):
        create()
        finish(0, 0, 0)
else:
    # Two installations show how the same hardware seats at different angles.
    for x, a in [(-754, 0.08), (745, 0.91)]:
        casing()
        finish(x, 0, 0)

        def install(u, v, h, turn=0):
            finish(x - 576 + u * cos(a) - v * sin(a), -128 - u * sin(a) - v * cos(a), -a + turn, h)

        door()
        install(567, 0, 19.5)
        for sign in (-1, 1):
            handle()
            install(1042, sign * 103, 967, 0 if sign > 0 else pi)
        for h in (246, 1038, 1846):
            hinge()
            finish(x - 576, -128, 0, h)
render("Doors", (0.0, -0.2, 1.005), (1.43, -8.64, 2.28))
