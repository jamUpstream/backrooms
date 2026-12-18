"""Silver, the mirror double. Millimetres, Z up, facing +Y."""

import sys
from math import cos, sin, pi, tau
from pathlib import Path

from mathutils import Vector as V

sys.path.insert(0, str(Path(__file__).parent))
import workshop as ws
from silver_studio import complete

from visitors import pattern, portrait

visitor = next((k for k in ("witness", "passerby") if k in sys.argv), None)
witness = visitor == "witness"
distant = visitor and ws.game and "far" in sys.argv
code = ("SG-" + visitor + ("-far" if distant else "")) if visitor else "SG-18"
title = visitor.title() if visitor else "Silver"
ws.model(code, title)
ws.s.name = title + " | The double"


# Motion regions for fitting the deform rig.
def cloth(name, rgb, region, rough=0.63):
    return ws.material(name, tuple((c / 255) ** 2.2 for c in rgb), region, rough=rough)


void = cloth("Soot", (22, 21, 22), 1, 0.73)
neck = cloth("Throat", (29, 26, 24), 2)
shell = cloth("Charcoal wool", (43, 41, 40), 2)
lapel = cloth("Satin facing", (54, 52, 50), 2, 0.43)
hem = cloth("Hem", (34, 32, 30), 2)
linen = cloth("Yellowed linen", (158, 146, 122), 2)
silk = cloth("Funeral tie", (48, 36, 30), 2, 0.4)
drill = cloth("Pressed wool", (51, 49, 46), 3)
boot = cloth("Black calfskin", (27, 25, 23), 3, 0.38)
sole = cloth("Crepe", (19, 18, 17), 3)
sleeve = cloth("Sleeves", (42, 40, 39), 4)
cuff = cloth("Cuffs", (121, 112, 98), 4)
glove = cloth("Gloves", (30, 27, 25), 4)

if visitor:
    void = cloth("Wax", (165, 148, 120), 1)
    neck = cloth("Sallow skin", (125, 107, 87), 2)
    glove = cloth("Cold hands", (157, 137, 109), 4)
    wool = (54, 52, 49) if witness else (112, 98, 77)
    shell = cloth("Overcoat" if witness else "Twill", wool, 2)
    sleeve = cloth("Sleeve cloth", wool, 4)
    lapel = cloth("Pressed facing", tuple(c+12 for c in wool), 2)
    silk = cloth("Crepe tie", (32, 31, 29) if witness else (75, 44, 32), 2)
    drill = cloth("Trouser folds", (50, 49, 48) if witness else (66, 65, 57), 3)

# Each loft has a longitudinal seam and two separate cap islands. Keep
# charts indexed by polygon order so the game mesh needs no UV stream.
charts = []
parts = []


def loft(name, rings, mat, smooth=True):
    # Round the jaw, fingers and sleeve heads between anatomical landmarks.
    if distant and name != "Portrait":
        rings = [r[::2] for r in rings] if len(rings[0]) >= 10 else rings
    if not distant and name in {
        "Blank",
        "Throat",
        "Sleeve",
        "Little",
        "Ring",
        "Middle",
        "Index",
        "Thumb",
        "Hand",
    }:
        refined = [rings[0]]
        for i in range(1, len(rings) - 1):
            for j in (i - 1, i + 1):
                refined.append(
                    [V(a).lerp(V(b), 0.22) for a, b in zip(rings[i], rings[j])]
                )
        rings = refined + [rings[-1]]
    n = len(rings[0])
    verts = [V(q) for row in rings for q in row]
    faces, strip = [], []
    height = 0
    for j in range(len(rings) - 1):
        a0 = j * n
        h = (
            height
            + sum((verts[k + n] - verts[k]).length for k in range(a0, a0 + n)) / n
        )
        for i in range(n):
            a, b = a0 + i, a0 + (i + 1) % n
            faces.append((a, b, b + n, a + n))
            strip.append(
                [(i / n, height), ((i + 1) / n, height), ((i + 1) / n, h), (i / n, h)]
            )
        height = h
    perimeter = sum(
        (V(r[i]) - V(r[i - 1])).length for r in rings for i in range(n)
    ) / len(rings)
    islands = [
        (perimeter, height, [[(u, v / height) for u, v in row] for row in strip])
    ]
    # Triangle fans keep the ends planar in UV even for asymmetric folds.
    for index in (0, len(rings) - 1):
        start = index * n
        center = sum(verts[start : start + n], V()) / n
        tips, radii = [], []
        tip = len(verts)
        verts.append(center)
        for i in range(n):
            a, b = (i, (i + 1) % n) if index else ((i + 1) % n, i)
            faces.append((tip, start + a, start + b))
            scale = 1 if index else -1
            tips.append(
                [(0.5, 0.5)]
                + [
                    (0.5 + 0.5 * cos(tau * k / n), 0.5 + scale * 0.5 * sin(tau * k / n))
                    for k in (a, b)
                ]
            )
            radii.append((verts[start + i] - center).length)
        islands.append((max(radii) * 2, max(radii) * 2, tips))
    obj = ws.shape(name, verts, faces, mat)
    parts.append(obj)
    for poly in obj.data.polygons:
        poly.use_smooth = smooth and len(poly.vertices) == 4
    for e in obj.data.edges:
        i, j = e.vertices
        if max(i, j) < len(rings) * n:
            e.use_seam = (
                i % n == j % n == 0
                or i // n == j // n
                and i // n in (0, len(rings) - 1)
            )
    if not ws.game:
        uv = obj.data.uv_layers.new(name="Silver")
        cursor = 0
        for w, h, data in islands:
            coords = [p for row in data for p in row]
            charts.append((max(3, w), max(3, h), uv, cursor, coords))
            cursor += len(coords)
    return obj


def section(name, rows, mat, side=1, count=20, power=1, smooth=True):
    if visitor:
        if name == "Blank":
            return portrait(loft, mat, witness, distant)
        rows = pattern(name, rows, witness)
    # Per-ring phase changes make the compression folds diagonal.
    rings = []
    for z, x, y, w, d, *fold in rows:
        ring = []
        for i in range(count):
            t = tau * i / count - pi / 2
            u, v = cos(t), sin(t)
            f = 1
            rise = 0
            if fold:
                a, phase = fold
                f += a * (0.73 * sin(5 * t + phase) + 0.5 * sin(3 * t - phase))
                rise = a * 96 * sin(2 * t + phase)
            ring.append(
                (
                    side * x + w * u * max(abs(u), 1e-5) ** (power - 1) * f,
                    y + d * v * max(abs(v), 1e-5) ** (power - 1) * f,
                    z + rise,
                )
            )
        rings.append(ring)
    return loft(name, rings, mat, smooth)


def sweep(name, path, mat, normal=(0, 1, 0), n=8, smooth=True):
    # The two principal section axes turn with the centreline.
    rings = []
    points = [V(q[:3]) for q in path]
    for i, (_, _, _, w, d) in enumerate(path):
        tangent = (
            points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]
        ).normalized()
        axis = V(normal).cross(tangent).normalized()
        up = tangent.cross(axis)
        rings.append(
            [
                points[i] + axis * w * cos(tau * j / n) + up * d * sin(tau * j / n)
                for j in range(n)
            ]
        )
    return loft(name, rings, mat, smooth)


def cord(name, path, mat, width, normal=(0, 1, 0)):
    return sweep(name, [(*p, width, width) for p in path], mat, normal, 6)


# Soft bone landmarks under a continuous surface. No eyes,mouth,or mask seam.
section(
    "Blank",
    [
        (1576, 0, 122, 12, 17),
        (1580, 0, 108, 33, 39),
        (1590, 0, 89, 51, 60),
        (1609, 0, 70, 68, 84),
        (1633, 0, 69, 79, 94),
        (1666, 0, 71, 87, 98),
        (1691, 0, 69, 90, 104),
        (1720, 0, 60, 92, 113),
        (1756, 0, 50, 90, 113),
        (1786, 0, 40, 81, 104),
        (1810, 0, 37, 60, 82),
        (1823, 0, 35, 40, 54),
        (1829, 0, 33, 21, 25),
        (1831, 0, 33, 8, 9),
    ],
    void,
    count=40,
)
section(
    "Throat",
    [
        (1480, 0, 18, 70, 68),
        (1540, 0, 26, 59, 59),
        (1583, 0, 36, 51, 51),
        (1610, 0, 49, 52, 55),
        (1660, 0, 54, 62, 62),
    ],
    neck,
)
section(
    "Mourning jacket",
    [
        (831, 0, 0, 204, 159, 0.015, 1.1),
        (838, 0, 0, 206, 160, 0.015, 1.09),
        (883, 0, -1, 205, 157, 0.019, 1.24),
        (928, 0, -3, 200, 151, 0.016, 1.5),
        (1002, 0, -5, 189, 137, 0.017, 0.5),
        (1110, 0, 0, 169, 119, 0.033, 1.5),
        (1142, 0, 1, 171, 119, 0.022, 0.4),
        (1197, 0, 3, 164, 117),
        (1272, 0, 8, 177, 123),
        (1364, 0, 16, 195, 127),
        (1418, 0, 21, 208, 123),
        (1453, 0, 18, 218, 116),
        (1478, 0, 15, 207, 104),
        (1501, 0, 13, 166, 96),
        (1538, 0, 17, 77, 70),
    ],
    shell,
    count=36,
    power=0.92,
)
section(
    "Shirtfront",
    [
        (1197, 0, 122, 8, 6),
        (1282, 0, 133, 39, 9),
        (1366, 0, 143, 60, 12),
        (1440, 0, 133, 70, 18),
        (1490, 0, 111, 60, 22),
        (1536, 0, 77, 48, 25),
    ],
    linen,
)
section(
    "Stiff collar",
    [(1511, 0, 20, 68, 60), (1541, 0, 23, 69, 64), (1555, 0, 24, 65, 60)],
    linen,
)
section(
    "Tie",
    [
        (1194, -5, 133, 4, 4),
        (1215, -3, 141, 23, 5),
        (1347, 0, 159, 17, 5),
        (1421, 0, 158, 14, 6),
        (1490, 1, 139, 12, 6),
    ],
    silk,
    power=0.54,
)
section(
    "Knot",
    [(1473, 0, 146, 11, 7), (1497, 0, 135, 22, 13), (1504, 0, 133, 18, 11)],
    silk,
    count=12,
    power=0.65,
)
cord(
    "Center seam",
    [(0, 155 if visitor else 159, 690 if witness else 888 if visitor else 833), (0, 148, 927), (0, 134, 978), (0, 120, 1116), (0, 122, 1200)],
    hem,
    3,
)
for z, y in [(1027, 125), (1116, 124), (1195, 128)]:
    cord("Horn button", [(0, y - 7, z), (0, y + 4, z)], hem, 10, (0, 0, 1))

for side in (-1, 1):
    section(
        "Collar point",
        [
            (1445, 48, 142, 3, 3),
            (1494, 39, 124, 20, 11),
            (1527, 38, 97, 20, 12),
            (1553, 29, 80, 15, 8),
        ],
        linen,
        side,
        power=0.61,
    )
    section(
        "Lapel",
        [
            (1178, 6, 122, 4, 4),
            (1275, 54, 126, 20, 9),
            (1364, 83, 134, 30, 12),
            (1423, 104, 124, 39, 11),
            (1454, 115, 111, 42, 12),
            (1469, 96, 111, 27, 9),
        ],
        lapel,
        side,
        power=0.5,
    )
    section(
        "Notch",
        [
            (1454, 75, 119, 15, 7),
            (1478, 113, 98, 40, 17),
            (1512, 85, 70, 27, 23),
            (1542, 63, 30, 11, 25),
        ],
        lapel,
        side,
        power=0.55,
    )
    # Slanted pocket welt follows the curve of the hip.
    sweep(
        "Welt",
        [
            (side * x, y, z, 9, 4)
            for x, y, z in [
                (60, 134, 993),
                (101, 119, 985),
                (137, 96, 976),
                (166, 70, 969),
            ]
        ],
        lapel,
        (0, 1, 0),
    )
    section(
        "Sleeve",
        [
            (766, 251, 65, 45, 55),
            (774, 251, 63, 47, 59),
            (798, 251, 59, 46, 57),
            (908, 249, 33, 50, 66, 0.045, 1.3),
            (1004, 243, 3, 55, 70, 0.045, 1.77),
            (1070, 239, -18, 50, 60, 0.05, 2),
            (1098, 236, -21, 57, 70, 0.07, 0.6),
            (1124, 232, -19, 53, 67, 0.042, 2.5),
            (1161, 228, -12, 60, 75, 0.038, 1.4),
            (1274, 220, -4, 64, 85),
            (1400, 203, 14, 68, 93),
            (1457, 196, 15, 62, 80),
            (1480, 184, 19, 44, 60),
            (1493, 169, 18, 27, 38),
        ],
        sleeve,
        side,
        count=24,
    )
    section(
        "Shirt cuff",
        [(747, 252, 69, 39, 49), (774, 251, 60, 41, 50), (788, 251, 58, 38, 47)],
        cuff,
        side,
    )
    section(
        "Hand",
        [
            (652, 254, 84, 18, 41),
            (674, 256, 82, 22, 46),
            (704, 256, 80, 20, 40),
            (738, 252, 74, 19, 32),
            (773, 251, 69, 21, 34),
        ],
        glove,
        side,
        16,
        0.84,
    )
    for i, (finger, length) in enumerate(
        zip(("Little", "Ring", "Middle", "Index"), (60, 79, 86, 77))
    ):
        y = 53 + i * 21
        sweep(
            finger,
            [
                (side * x, y + offset, z, r, r * 1.03)
                for x, offset, z, r in [
                    (254, 0, 676, 10.7),
                    (257, 0, 651, 10),
                    (254, i - 1, 659 - length * 0.44, 9.4),
                    (247, 2 * i - 3, 659 - length * 0.78, 8.8),
                    (235, 2 * i - 5, 662 - length, 7.4),
                    (231, 2 * i - 5, 659 - length, 4.5),
                ]
            ],
            glove,
            n=10,
        )
    sweep(
        "Thumb",
        [
            (side * x, y, z, w, w)
            for x, y, z, w in [
                (249, 101, 722, 14),
                (236, 111, 699, 14),
                (227, 126, 676, 12),
                (224, 131, 656, 10),
                (224, 129, 645, 6),
            ]
        ],
        glove,
        n=12,
    )
    section(
        "Trousers",
        [
            (80, 104, 0, 70, 87),
            (99, 104, 2, 68, 90),
            (129, 104, 6, 70, 86, 0.085, 2),
            (151, 104, 6, 62, 70, 0.045, 4),
            (170, 104, 5, 66, 80, 0.068, 2),
            (242, 104, -5, 62, 70),
            (422, 100, 1, 68, 78),
            (493, 101, 20, 66, 78, 0.039, 1.1),
            (525, 98, 26, 70, 82, 0.03, 2),
            (569, 98, 20, 69, 79),
            (778, 90, 6, 84, 104),
            (914, 81, -3, 80, 102),
            (1004, 79, -3, 82, 99),
        ],
        drill,
        side,
        count=24,
        power=0.94,
    )
    section(
        "Heel", [(0, 104, -46, 53, 40), (27, 104, -46, 56, 43)], sole, side, power=0.6
    )
    section(
        "Sole",
        [
            (0, 104, 110, 60, 90),
            (13, 104, 107, 60, 92),
            (19, 104, 50, 63, 140),
            (26, 104, 50, 63, 140),
        ],
        sole,
        side,
        power=0.76,
    )
    section(
        "Oxford",
        [
            (21, 104, 50, 62, 139),
            (35, 104, 51, 60, 137),
            (58, 104, 52, 58, 131),
            (70, 104, 40, 54, 116),
            (90, 104, 6, 50, 89),
            (117, 104, 3, 47, 60),
            (140, 104, 1, 47, 58),
        ],
        boot,
        side,
        power=0.84,
    )

complete(parts, charts, code, title)
