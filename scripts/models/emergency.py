"""Fire equipment and blackout fittings, in millimetres. Wall face is Y=0."""

from pathlib import Path
from math import pi, sin, cos, tau
import sys

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    s,
    game,
    material,
    iron,
    ink,
    nickel,
    brass,
    model,
    finish,
    block,
    lathe,
    rod,
    bend,
    bolt,
    stamp,
    shape,
    render,
)

s.name = "Emergency equipment"
red = material(
    "Vermilion enamel", (0.538, 0.022, 0.012), metal=0.3, rough=0.34, tint=0.53
)
wine = material("Baked oxide", (0.206, 0.012, 0.008), metal=0.34, tint=0.46)
scarlet = material(
    "Crimson gloss", (0.68, 0.028, 0.009), metal=0.28, rough=0.24, tint=0.45
)
cream = material("Inspection stock", (0.82, 0.754, 0.584), 6, rough=0.62)
bone = material("White enamel", (0.83, 0.81, 0.73), metal=0.12, rough=0.38)
hose = material("Canvas", (0.607, 0.536, 0.346), 9, rough=0.89)
steel = material("Galvanised", (0.195, 0.206, 0.188), metal=0.67)
seal = material("Safety tag", (0.93, 0.488, 0.019), 6)
green = material("Gauge sector", (0.08, 0.36, 0.13), 6)
lens = material("Prismatic ruby", (0.76, 0.047, 0.012), 6, rough=0.21)
if not game:
    shader = lens.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Emission Color"].default_value = (1, 0.025, 0.001, 1)
    shader.inputs["Emission Strength"].default_value = 1.25


def panel(name, x, y, z, w, h, d, m, b=0):
    return block(name, (x, -z, y), (w, d, h), m, b)


def disk(name, x, y, z, r, d, m, n=16):
    return rod(name, (x, -z, y), (x, -z - d, y), r, m, n)


def line(name, points, r, mat):
    tube = bend(name, [(x, -d, y) for x, y, d in points], r, mat)
    if game and r <= 5:
        tube.data.resolution_u = 2
    return tube


def turned(name, x, y, rings, mat, n=24):
    o = lathe(name, 0, 0, rings, mat, n)
    o.location.x = x / 1000
    o.location.z = y / 1000
    o.rotation_euler.x = pi / 2


def frame(name, w, h, t, z, d, m, b=0):
    for side in (-1, 1):
        panel(name, side * (w - t) / 2, 0, z, t, h, d, m, b)
        panel(name, 0, side * (h - t) / 2, z, w - 2 * t, t, d, m, b)


def reel():
    model("FE-71", "Canvas hose cabinet")
    panel("Back", 0, 0, 9, 668, 786, 20, wine, 4)
    panel("Liner", 0, 0, 21, 648, 754, 9, iron, 2)
    frame("Carcass", 670, 790, 14, 86, 164, red, 2)
    frame("Return", 664, 784, 29, 166, 13, wine, 2)
    frame("Gasket", 654, 774, 26, 174, 6, ink)
    frame("Door", 650, 770, 41, 182, 13, red, 3)
    frame("Hem", 576, 696, 7, 180, 21, scarlet, 1)
    panel("Header", 0, 295, 181, 572, 110, 15, red, 2)
    panel("Sign", 0, 293, 190, 502, 76, 3, cream, 1)
    stamp("FIRE HOSE", 0, -192, 280, 55, wine)
    for x in [-240, 240]:
        bolt(x, -192, 294, 4, steel)
    for h in [-264, 0, 264]:
        rod("Hinge", (-322, -188, h - 37), (-322, -188, h + 37), 7, steel, 10)
        rod("Pin", (-322, -188, h - 4), (-322, -188, h + 4), 8, nickel, 10)
    panel("Inset latch", 302, 0, 189, 34, 126, 6, iron, 2)
    panel("Spring", 302, 9, 196, 23, 93, 11, nickel, 3)
    disk("Key", 302, -41, 193, 8, 3, brass)
    # Hose reel and water feed visible behind the folded door surround.
    y = 7
    disk("Reel back", -27, y, 24, 218, 13, wine, 40)
    for i in range(11):
        r = 54 + i * 14.7
        turned(
            "Wound hose",
            -27,
            y,
            [
                (r + 7, 34 if i == 10 else 104),
                (r + 7, 110),
                (r + 3, 115),
                (r - 4, 115),
                (r - 7, 109),
                (r - 7, 34 if i == 0 else 104),
            ],
            hose,
            24 if i < 6 else 32,
        )
    turned(
        "Spun rim",
        -27,
        y,
        [
            (194, 112),
            (203, 111),
            (209, 108),
            (216, 111),
            (219, 117),
            (215, 125),
            (210, 125),
            (197, 120),
            (194, 112),
        ],
        red,
        40,
    )
    for i in range(3):
        a = i * tau / 3
        panel(
            "Spoke", -27 + 115 * sin(a), y + 115 * cos(a), 122, 32, 184, 12, red, 2
        ).rotation_euler.y = a
    disk("Hub", -27, y, 27, 53, 108, wine)
    disk("Bearing", -27, y, 132, 32, 10, brass)
    disk("Nut", -27, y, 140, 21, 13, steel, 6)
    line(
        "Tail",
        [
            (151, -98, 76),
            (185, -156, 76),
            (176, -228, 76),
            (113, -277, 76),
            (-80, -277, 76),
        ],
        16,
        hose,
    )
    rod("Coupling", (-80, -76, -277), (-143, -76, -277), 27, brass)
    for x in [-88, -126]:
        rod("Collar", (x, -76, -277), (x - 10, -76, -277), 32, nickel)
    rod("Pipe", (-137, -76, -277), (-251, -76, -277), 19, iron)
    rod("Branch", (229, -78, -340), (229, -78, 112), 18, red)
    for h in [-198, -108, 80]:
        rod("Union", (229, -78, h), (229, -78, h + 33), 29, brass, 8)
    disk("Stem", 229, -150, 86, 14, 54, brass)
    turned(
        "Valve wheel",
        229,
        -150,
        [(35, 134), (42, 131), (47, 139), (43, 146), (34, 145), (30, 139), (35, 134)],
        red,
    )
    for sign in [-1, 1]:
        panel("Web", 229, -150, 139, 78, 8, 7, red).rotation_euler.y = sign * pi / 4
    disk("Bolt", 229, -150, 140, 9, 10, nickel, 6)
    finish(0, 0, 0, 540)


def bottle():
    model("FE-16", "Portable extinguisher")
    panel("Wall plate", 0, 16, 5, 102, 516, 13, iron, 3)
    for h in (-220, 159):
        panel("Saddle", 0, h, 30, 119, 32, 46, steel, 3)

    def vessel(name, section, m):
        lathe(name, 0, -109, section, m, 28)

    vessel(
        "Cylinder",
        [
            (0, -291),
            (55, -291),
            (70, -284),
            (78, -271),
            (80, -257),
            (80, 148),
            (78, 164),
            (73, 176),
            (61, 188),
            (40, 198),
            (24, 200),
            (0, 201),
        ],
        red,
    )
    vessel("Boot", [(0, -301), (80, -301), (84, -294), (84, -265), (80, -261)], ink)
    vessel("Foot band", [(83, -285), (85, -284), (85, -279), (83, -278)], steel)
    vessel("Strap", [(79, 113), (83, 114), (83, 135), (79, 137)], wine)
    vessel("Collar", [(22, 193), (29, 199), (29, 213), (21, 214)], iron)

    # Screen printed label bands wrap the cylinder rather than floating flat.
    def print_band(name, lo, hi, bottom, top, m, r=80.7):
        n = max(2, round((hi - lo) * 13))
        a = [lo + (hi - lo) * i / n for i in range(n + 1)]
        shape(
            name,
            [(r * sin(t), -109 - r * cos(t), h) for t in a for h in (bottom, top)],
            [(i, i + 2, i + 3, i + 1) for i in range(0, 2 * n, 2)],
            m,
        )

    print_band("Label", -1.28, 1.28, -177, 90, cream)
    print_band("Header", -1.23, 1.23, 42, 83, wine, 81.1)
    print_band("Line", -1.17, 1.17, -83, -68, red, 81.1)
    for i in range(5):
        print_band(
            "Print", -1.07, 1.05 - i % 3 * 0.12, -102 - i * 13, -98 - i * 13, iron, 81.1
        )
    for c, a in zip("ABC", [-0.68, 0, 0.68]):
        print_band("Pictogram", a - 0.28, a + 0.28, -53, 28, ink, 81.1)
        print_band("Stripe", a - 0.15, a + 0.15, -39, -34, cream, 81.6)
        stamp(c, 82 * sin(a), -109 - 82 * cos(a), -19, 31, cream).rotation_euler.z = a
    # Each letter has its own tangent plane.
    for i, c in enumerate("POWDER"):
        a = (i - 2.5) * 0.265
        stamp(c, 82 * sin(a), -109 - 82 * cos(a), 52, 26, bone).rotation_euler.z = a
    rod("Neck", (0, -109, 205), (0, -109, 258), 21, brass, 10)
    panel("Head", 0, 246, 109, 72, 36, 41, brass, 5)
    for h, a in [(251, 0.08), (289, -0.19)]:
        panel("Lever", 58, h, 109, 154, 19, 29, iron, 5).rotation_euler.y = a
    panel("Fulcrum", -12, 270, 109, 28, 36, 22, steel, 3)
    disk("Pivot", -12, 270, 122, 7, 6, nickel, 8)
    disk("Gauge", 0, 234, 124, 32, 34, iron, 20)
    disk("Bezel", 0, 234, 156, 30, 7, nickel, 20)
    disk("Dial", 0, 234, 163, 26, 2, bone, 20)
    for i in range(-5, 6):
        a = i * 0.4
        panel(
            "Sector",
            19 * sin(a),
            234 + 19 * cos(a),
            166,
            6,
            7,
            1,
            green if abs(i) < 2 else red,
        ).rotation_euler.y = a
    panel("Needle", 1, 242, 168, 2, 25, 2, ink).rotation_euler.y = 0.14
    disk("Pin", 0, 234, 168, 3, 2, steel, 8)
    rod("Ferrule", (-30, -109, 245), (-65, -109, 245), 17, brass, 10)
    line(
        "Hose",
        [
            (-55, 245, 109),
            (-88, 244, 109),
            (-115, 227, 109),
            (-126, 183, 109),
            (-118, -110, 109),
        ],
        12,
        ink,
    )
    rod("Nozzle", (-118, -109, -90), (-118, -109, -197), 17, iron, 12)
    for h in (-181, -112):
        rod("Ferrule", (-118, -109, h), (-118, -109, h + 13), 19, steel, 12)
    panel("Clamp", -95, -129, 109, 55, 19, 29, steel, 2)
    line("Tie", [(38, 252, 112), (56, 224, 126), (62, 213, 159)], 3, seal)
    panel("Inspection tag", 65, 186, 161, 29, 62, 3, seal, 1).rotation_euler.y = -0.18
    for y in (168, 174, 180):
        panel("Date", 68, y, 164, 16, 2, 1, iron)
    finish(-555, 0, 0, 476)


def alarm():
    model("FE-11", "Alarm station")
    rod("Conduit", (0, -20, -223), (0, -20, 318), 11, steel)
    for y in (-147, 109):
        panel("Conduit strap", 0, y, 8, 66, 21, 17, steel, 2)
        panel("Saddle", 0, y, 25, 31, 21, 18, nickel, 3)
        for x in [-24, 24]:
            bolt(x, -17, y, 4)
    panel("Sounder plate", 0, 289, 17, 172, 171, 36, wine, 7)
    disk("Base", 0, 289, 28, 105, 18, iron, 32)
    turned(
        "Gong",
        0,
        289,
        [
            (96, 44),
            (111, 44),
            (113, 48),
            (113, 65),
            (109, 80),
            (96, 93),
            (74, 102),
            (48, 107),
            (19, 109),
            (0, 109),
        ],
        red,
        36,
    )
    disk("Post", 0, 289, 106, 14, 7, iron)
    disk("Cap", 0, 289, 111, 9, 8, nickel, 6)
    panel("Junction", 0, -287, 21, 141, 188, 44, wine, 5)
    panel("Call box", 0, -287, 55, 167, 217, 43, red, 8)
    panel("Rim", 0, -292, 80, 137, 116, 14, scarlet, 3)
    panel("Recess", 0, -292, 88, 118, 98, 5, ink, 2)
    panel("Grip", 0, -276, 103, 100, 32, 38, cream, 4)
    panel("Pivot", 0, -301, 94, 88, 42, 10, wine, 3)
    for x in [-55, 55]:
        bolt(x, -78, -372, 5)
        bolt(x, -78, -207, 5)
    stamp("FIRE", 0, -78, -226, 30, bone)
    stamp("ALARM", 0, -78, -378, 22, bone)
    finish(562, 0, 0, 515)


def bulkhead():
    model("FE-42", "Caged emergency light")
    panel("Cast foot", 0, 0, 13, 228, 378, 28, iron, 9)
    panel("Enclosure", 0, 0, 43, 261, 397, 58, steel, 14)
    panel("Seal", 0, 0, 74, 242, 363, 12, ink, 5)
    frame("Rolled rim", 264, 402, 26, 91, 38, wine, 6)
    if not game:
        panel("Lens", 0, 0, 112, 216, 320, 81, lens, 13)
    for x in [-116, 116]:
        for z in [-181, 181]:
            bolt(x, -110, z, 7)
    for z in (-135, -68, 0, 68, 135):
        line(
            "Bumper",
            [
                (-120, z, 104),
                (-120, z, 130),
                (-111, z, 155),
                (-94, z, 164),
                (94, z, 164),
                (111, z, 155),
                (120, z, 130),
                (120, z, 104),
            ],
            5,
            steel,
        )
    for x in [-65, 65]:
        line(
            "Tie",
            [
                (x, -185, 106),
                (x, -185, 140),
                (x, -158, 170),
                (x, 158, 170),
                (x, 185, 140),
                (x, 185, 106),
            ],
            4,
            iron,
        )
    finish(-931, 0, 0, 544)


def pendant():
    model("FE-65", "Two sided blackout lantern")
    panel("Ceiling flange", 0, 137, 0, 414, 28, 143, iron, 4)
    for x in [-144, 144]:
        rod("Spacer", (x, 0, 92), (x, 0, 134), 16, steel)
    frame("Frame", 639, 230, 41, 0, 131, iron, 5)
    if not game:
        panel("Lens", 0, 0, 0, 552, 160, 148, lens, 5)
    for side in (-1, 1):
        frame("Bead", 614, 218, 34, side * 72, 18, wine, 2)
        for x in [-281, 281]:
            for z in [-87, 87]:
                disk("Stud", x, z, side * 79, 6, side * 6, nickel, 8)
        for x in [-193, -96, 0, 96, 193]:
            panel("Guard", x, 0, side * 81, 6, 163, 9, steel, 1)
        for y in [-38, 38]:
            panel("Brace", 0, y, side * 88, 560, 6, 7, iron, 1)
    finish(1225, -78, -0.18, 509)


reel()
bottle()
alarm()
bulkhead()
pendant()
if not game:
    model("Studio", "Mounting wall")
    plaster = material("Service plaster", (0.32, 0.293, 0.248), 3, rough=0.78)
    for i in range(4):
        panel("Panel", -910 + 470 * i, 517, -34, 467, 1034, 68, plaster, 2)
    panel("Base rail", -205, 49, 7, 1880, 98, 14, iron, 3)
    panel("Soffit", 1196, 704, -63, 778, 92, 717, plaster, 4)
    panel("Pier", 1034, 329, -326, 455, 658, 184, plaster, 3)
    finish(0, 0, 0)
render("Emergency", (0.23, -0.035, 0.514), (1.18, -5.18, 1.05))
