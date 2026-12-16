"""Stair details in millimetres. The leading edge and lamp faces point toward -Y."""

from pathlib import Path
import sys
from math import pi, sin, cos, tau, atan

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    model,
    finish,
    material,
    block,
    shape,
    rod,
    bend,
    iron,
    ink,
    nickel,
    brass,
    game,
    render,
    s,
)

s.name = "Stairs | Maintenance landing"
stone = material("Precast stone", (0.39, 0.382, 0.343), 3, rough=0.78, tint=0.46)
polish = material("Worn terrazzo", (0.54, 0.52, 0.46), 3, rough=0.54, tint=0.46)
aggregate = material(
    "Exposed aggregate", (0.268, 0.26, 0.231), 3, rough=0.79, tint=0.46
)
wear = material("Honed arris", (0.69, 0.633, 0.495), 3, rough=0.48)
bronze = material("Dark bronze", (0.226, 0.113, 0.048), metal=0.73, rough=0.45)
alloy = material("Aged champagne", (0.559, 0.343, 0.139), metal=0.79, rough=0.32)
rail = material(
    "Hand polished brass", (0.684, 0.423, 0.169), metal=0.74, rough=0.27, tint=0.24
)
paint = material("Cast enamel", (0.215, 0.239, 0.213), metal=0.38, rough=0.49)
rim = material("Old ivory", (0.61, 0.567, 0.436), metal=0.23)
grit = material("Carborundum", (0.047, 0.045, 0.039), 6, rough=0.91)
grout = material("Expansion mastic", (0.097, 0.09, 0.07), 6, rough=0.9)
if not game:
    glass = material("Ribbed glass", (0.9, 0.86, 0.725), 6)
    bs = glass.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Emission Color"].default_value = (1, 0.72, 0.41, 1)
    bs.inputs["Emission Strength"].default_value = 3


def plate(label, x, d, z, w, h, depth, mat, b=0):
    return block(label, (x, -d, z), (w, depth, h), mat, b)


def screw(x, d, z, r=5):
    rod("Head", (x, -d + 0.5, z), (x, -d - 2, z), r, nickel, 10)
    plate("Slot", x, d + 2, z, 1.51 * r, 1.6, 1, iron).rotation_euler.y = 0.34


def step():
    model("ST-34", "Precast tread")
    # Top is the walking datum. The riser tucks behind the next tread.
    plate("Riser", 0, 0, -114, 1400, 184, 340, stone, 3)
    plate("Drip kerf", 0, 169, -30, 1398, 9, 3, grout)
    plate("Toe shadow", 0, 170, -145, 1397, 17, 2, aggregate)
    plate("Wearing course", 0, -26, -12, 1400, 24, 288, polish, 3)
    plate("Nosing", 0, 144, -11, 1399, 22, 53, alloy, 3)
    plate("Bullnose", 0, 170, -9, 1397, 14, 4, nickel, 1.8)
    plate("Insert", 0, 144, 0.1, 1387, 2, 39, grit, 0.8)
    for d in (131, 142, 153):
        plate("Groove", 0, d, 1.3, 1386, 1.6, 2.6, ink)
    for x in (-652, 652):
        rod("Countersink", (x, -144, 0), (x, -144, 2.5), 6, nickel, 12)
        block("Slot", (x, -144, 2.6), (1.4, 8, 0.6), iron, 0)
    for sign in (-1, 1):
        plate("Skirt", sign * 689, -26, 0.3, 21, 1.6, 287, aggregate)
        plate("Edge", sign * 692, 0, 9, 12, 21, 340, bronze, 1.4)


def landing():
    model("ST-30", "Terrazzo landing")
    plate("Slab", 0, 0, -108, 3000, 192, 1640, stone, 3)
    plate("Bed", 0, 0, -12, 3000, 19, 1640, grout)
    for i in range(5):
        for j in range(3):
            x = (i - 2) * 600
            d = (j - 1) * 546
            plate(
                "Terrazzo",
                x,
                d,
                -6,
                597,
                12,
                543,
                stone if (i + 2 * j) % 5 == 0 else polish,
                1.4,
            )
    for side in (-1, 1):
        plate("Perimeter", side * 1452, 0, 1, 94, 4, 1639, aggregate, 1)
        plate("Divider", side * 1404, 0, 1, 6, 4, 1639, alloy)
        plate("Expansion joint", 0, side * 806, 1, 2802, 5, 26, bronze, 1)
        plate("Polished edge", 0, side * 806, 4, 2800, 1.4, 6, alloy)


def handrail():
    model("ST-52", "Tubular rail")
    # A rolled seam under the rail and inset end plugs at the terminations.
    n = 20
    verts = [
        (cos(i * tau / n) * 26, y, sin(i * tau / n) * 26)
        for y in (-500, 500)
        for i in range(n)
    ]
    tube = shape(
        "Tube",
        verts,
        [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)],
        rail,
    )
    # Preserve the curved highlight along the tube.
    for face in tube.data.polygons:
        face.use_smooth = True
    for d in (-1, 1):
        rod("End plug", (0, d * 497, 0), (0, d * 500, 0), 26, bronze, 20)
        rod("Medallion", (0, d * 499, 0), (0, d * 500.25, 0), 21, alloy, 20)
    plate("Underside seam", 0, 0, -25, 9, 3, 1000, bronze)


def bracket():
    model("ST-10", "Rail support")
    # Origin on the handrail axis, mounting plane 100 mm behind it.
    for name, r, a, b, m in [
        ("Gasket", 45, 92, 101, iron),
        ("Rose", 43, 85, 95, bronze),
        ("Bevel", 38, 82, 87, alloy),
        ("Boss", 22, 72, 85, brass),
    ]:
        rod(name, (0, a, -104), (0, b, -104), r, m, 20)
    for i in range(3):
        t = tau * i / 3
        screw(30 * sin(t), -82, -104 + 30 * cos(t), 4)
    bend(
        "Bent arm",
        [(0, 80, -104), (0, 44, -104), (0, 13, -94), (0, 0, -68), (0, 0, -24)],
        12,
        brass,
    )
    rod("Saddle", (0, 0, -43), (0, 0, -18), 18, bronze, 16)
    rod("Band", (0, 0, -39), (0, 0, -34), 20, alloy, 18)


def post():
    model("ST-90", "Guard upright")
    block("Foot", (0, 0, 8), (152, 126, 18), iron, 3)
    block("Mount", (0, 0, 22), (143, 117, 14), bronze, 3)
    for x in (-51, 51):
        for y in (-39, 39):
            rod("Washer", (x, y, 28), (x, y, 32), 13, iron, 10)
            rod("Bolt", (x, y, 31), (x, y, 42), 9, nickel, 6)
    rod("Stanchion", (0, 0, 30), (0, 0, 900), 24, rail, 16)
    for a, b, r, m in [
        (29, 88, 38, bronze),
        (78, 91, 40, alloy),
        (91, 126, 30, brass),
        (410, 470, 31, bronze),
        (414, 420, 33, nickel),
        (461, 467, 33, nickel),
        (851, 882, 33, bronze),
        (851, 858, 35, alloy),
    ]:
        rod("Socket", (0, 0, a), (0, 0, b), r, m, 16)


def lantern(compact):
    model("ST-31" if compact else "ST-72", "Louvred marker" if compact else "Bulkhead")
    w, h, depth = (310, 142, 54) if compact else (720, 176, 98)
    plate("Seal", 0, 4, 0, w, h, 10, ink, 4)
    plate("Casting", 0, depth * 0.31, 0, w - 5, h - 6, depth * 0.52, paint, 6)
    clear = w - 82
    high = h - 70
    for sign in (-1, 1):
        plate(
            "End bell",
            sign * (w / 2 - 23),
            depth * 0.64,
            0,
            41,
            h - 15,
            depth * 0.78,
            paint,
            5,
        )
        for z in (-34, 34):
            screw(sign * (w / 2 - 22), depth * 1.03, z, 5)
        plate(
            "Rim",
            0,
            depth * 0.7,
            sign * (high / 2 + 12),
            clear + 3,
            25,
            depth * 0.5,
            bronze if compact else rim,
            3,
        )
    if not game:
        plate("Lamp", 0, depth * 0.74, 0, clear + 2, high + 4, depth * 0.38, glass, 3)
    if compact:
        for z in (-20, 1, 22):
            plate(
                "Shade", 0, depth + 1, z, clear + 5, 5, 13, paint, 1
            ).rotation_euler.x = 0.24
    else:
        for x in (-268, -136, 0, 136, 268):
            bend(
                "Wire guard",
                [
                    (x, -85, -64),
                    (x, -104, -54),
                    (x, -109, -40),
                    (x, -109, 40),
                    (x, -104, 54),
                    (x, -85, 64),
                ],
                3.6,
                iron,
            )
        rod("Tie", (-324, -110, 0), (324, -110, 0), 3, bronze, 12)


if game:
    for create in (
        step,
        landing,
        handrail,
        bracket,
        post,
        lambda: lantern(True),
        lambda: lantern(False),
    ):
        create()
        finish(0, 0, 0)
else:
    for i in range(7):
        step()
        finish(0, i * 340, 0, 170 * (i + 1))
    landing()
    finish(0, 3030, 0, 1190)
    import workshop

    for side in (-1, 1):
        handrail()
        workshop.root.scale.y = 2.664
        workshop.root.rotation_euler.x = atan(0.5)
        finish(side * 600, 1020, 0, 1590)
        for j in (0, 3, 6):
            bracket()
            finish(side * 600, j * 340, -side * pi / 2, 1080 + j * 170)
        for j in (0, 1):
            post()
            finish(side * 1410, 2310 + 1460 * j, 0, 1190)
        lantern(True)
        finish(side * 700, 680, -side * pi / 2, 820)
    lantern(False)
    finish(0, 3830, 0, 2530)
    model("Studio", "Stair enclosure")
    block("Foundation", (0, 1020, 49), (1400, 2380, 98), aggregate, 4)
    block("Landing support", (0, 3030, 493), (2860, 1620, 986), aggregate, 4)
    for side in (-1, 1):
        block("Stringer wall", (side * 770, 1020, 1080), (140, 2380, 2160), stone, 4)
        rod("Rail", (side * 1410, 2310, 2090), (side * 1410, 3770, 2090), 26, rail, 18)
    block("Rear wall", (0, 3910, 1400), (3000, 160, 2800), stone, 2)
    finish(0, 0, 0)
render("Stairs", (0, 1.37, 1.36), (3.76, -9.28, 4.27))
