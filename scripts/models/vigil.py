"""Original casts for the encounters. Millimetres, forward along negative Z."""

import sys
from pathlib import Path
from math import cos, sin, exp, pi, tau, sqrt, atan2

sys.path.insert(0, str(Path(__file__).parent))
from mathutils import Vector
from workshop import model, finish, render, game
from anatomy import surface, oval, bell, wet, skin, glint, pigment

# Normalized half-extents are 100 mm. Extend whiskers beyond them only
# where the actor has clearance. The game attaches each cast to a live joint.
palette = {
    "watcher": (0.332, 0.299, 0.212),
    "listener": (0.266, 0.22, 0.158),
    "dark": (0.054, 0.046, 0.037),
    "witness": (0.396, 0.361, 0.296),
    "standing": (0.18, 0.176, 0.146),
    "sitter": (0.267, 0.203, 0.138),
    "passerby": (0.332, 0.286, 0.215),
    "wick": (0.305, 0.19, 0.091),
    "bell": (0.21, 0.126, 0.046),
    "leaning": (0.23, 0.208, 0.171),
    "stretch": (0.19, 0.135, 0.108),
    "skipper": (0.18, 0.131, 0.089),
    "static": (0.127, 0.169, 0.19),
    "heavy": (0.346, 0.104, 0.042),
    "spindle": (0.008, 0.007, 0.006),
    "drifter": (0.136, 0.064, 0.025),
    "crawler": (0.019, 0.015, 0.012),
    "smiler": (0.97, 0.88, 0.62),
    "drift": (0.335, 0.395, 0.324),
    "lurker": (0.013, 0.032, 0.035),
    "swimmer": (0.107, 0.17, 0.152),
    "undertow": (0.128, 0.169, 0.108),
}
ink = (0.002, 0.0014, 0.001)
ivory = (0.83, 0.7, 0.46)


def strand(name, path, color, n=6):
    # Transport a section down the centreline without twisting at bends.
    pts = [Vector(p[:3]) for p in path]
    axes = []
    u = Vector((1, 0, 0))
    for i in range(len(pts)):
        t = (pts[min(len(path) - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        if abs(t.dot(u)) > 0.98:
            u = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((0, 0, 1))
        v = u.cross(t).normalized()
        u = t.cross(v).normalized()
        axes.append((u, v))

    def point(j, i):
        a = tau * i / n
        u, v = axes[j]
        return pts[j] + path[j][3] * (u * cos(a) + v * sin(a)), pigment(
            color, 0.8 + 0.19 * cos(a * 3 + 0.22 * j)
        )

    surface(name, skin, len(path), n, point)


def lens(x, y, z, r, blind=False, lid=1):
    oval("Orbit", (x, y, z + 4), (r * 1.39, r * 1.28, r * 0.97), ink, wet, 12, 8)
    oval(
        "Milk glass",
        (x, y, z),
        (r, r * 0.91 * lid, r * 0.81),
        (0.79, 0.713, 0.521),
        wet,
        14,
        9,
    )
    if not blind:
        oval(
            "Pupil",
            (x, y, z - r * 0.75),
            (r * 0.42, r * 0.53 * lid, r * 0.17),
            ink,
            wet,
            10,
            6,
        )
        oval(
            "Pinprick",
            (x - r * 0.19, y + r * 0.29 * lid, z - r * 0.92),
            (r * 0.15, r * 0.14, r * 0.067),
            (0.99, 0.94, 0.74),
            glint,
            6,
            4,
        )


def grin(floating):
    # Crown roots follow a bowed jaw. Uneven depth keeps the two rows
    # readable in profile. Each tip bends inward independently.
    for side in (-1, 1):
        for k in range(19):
            q = (k - 9 + 0.19 * side) / 9.65
            a = 1 - q * q
            x = (83 if floating else 82) * q
            y = -41 + 42 * q * q + 6 * q + side * 15 * a
            if not floating:
                y = -42 + 46 * q * q + 12 * q + 4 * sin(5 * q) + side * 28 * a
            z = -103 + 44 * q * q
            thick = (4.28 + 0.37 * cos(k * 13)) * (1 if floating else 0.97)
            length = (
                12 + 5 * sin(k * 2.43 + side) + 6 * bell((abs(q) - 0.55) / 0.12)
            ) * a

            if not floating:
                length *= 1.18 + 0.76 * bell((q + 0.48 * side) / 0.17)
                if k == 9 + 3 * side or k == 7 + side:
                    length *= 0.26

            def enamel(j, i):
                f, w, d, tone = [
                    (-0.75, 0.73, 35, 0.09),
                    (0, 1, 0, 0.53),
                    (0.49, 0.97, -2, 1),
                    (1, 0.39, 1, 0.86),
                ][j]
                b = -side * tau * i / 6
                point = (
                    x + thick * w * cos(b) + f * (sin(k * 8) - 2 * q),
                    y - side * f * length,
                    z + 3.4 * w * sin(b) + d,
                )
                return point, pigment(ivory, tone * (0.88 + 0.11 * cos(k)))

            surface("Enamel", wet, 4, 6, enamel)


def head(kind, base):
    # Cranium, orbit rims, zygomatic arch, mouth and skin grow from one
    # continuous surface. Each species has its own profile and fold field.
    n, rows = (56, 43) if kind in ("heavy", "watcher", "listener", "dark") else (40, 33)
    if kind == "spindle":
        n, rows = 32, 27
    blind = kind in (
        "standing",
        "listener",
        "leaning",
        "stretch",
        "drift",
        "lurker",
        "spindle",
    )

    def row(j, i):
        a = tau * (i / n - 0.5)
        a -= 0.5 * sin(a)
        v = pi * (j / (rows - 1) - 0.5) * 0.998
        y = 100 * sin(v)
        lower = bell((y + 67) / 49)
        w = 100 - (11 if kind in ("heavy", "swimmer", "listener") else 30) * lower
        w += 6 * bell((y - 33) / 30) - 8 * bell((y + 21) / 16)
        if kind == "spindle":
            w *= 0.67 + 0.16 * sin(7 * v)
        if kind == "listener":
            w *= 0.93 + 0.13 * cos(4 * v)
        if kind == "leaning":
            w = 90 - 19 * lower
        if kind == "dark":
            w = 94 - 23 * bell((y - 81) / 33) - 4 * lower
        if kind == "watcher":
            w -= 17 * bell((y + 56) / 25)
        if kind == "heavy":
            w += 13 * bell((y + 21) / 26) - 19 * bell((y - 74) / 38)
            w -= 11 * bell((y + 75) / 17)
        if kind == "sitter":
            w -= 19 * lower
        x, z = w * cos(v) * sin(a), -94 * cos(v) * cos(a) - 34 * lower
        u = abs(x)
        grain = sin(17 * a + 0.23 * y) * sin(9 * a - 0.14 * y)
        patina = 0.86 + 0.063 * sin(i * 19 + j * 43) + 0.095 * grain
        if cos(a) > 0:
            # Vertical distances are measured from a slanted orbital line.
            eye = y - 21 - 0.066 * x
            orbit = bell((u - 38) / 24, eye / 17)
            brow = bell((u - 39) / 32, (eye - 19 + 0.006 * (u - 40) ** 2) / 9)
            nose = bell(x / 12, y / 28)
            cheek = bell((u - 51 + 0.36 * y) / 14, (y + 6) / 18)
            fold = bell((u - 19 + 0.63 * (y + 11)) / 4, (y + 29) / 31)
            if not blind:
                z += 26 * orbit - 13 * brow - 18 * nose - 9 * cheek + 6 * fold
                patina *= (
                    (1 - 0.99 * min(1, orbit * 1.76))
                    * (1 - 0.51 * fold)
                    * (1 + 0.26 * cheek)
                )
                nostril = bell((u - 9) / 5, (y + 12) / 4)
                z += 6 * nostril
                patina *= 1 - 0.9 * nostril
            if kind == "watcher":
                # The eyes sit above a split which continues under the chin.
                slit = sqrt(
                    ((x + 6 + 4 * sin(0.097 * y)) / (19 - 0.13 * y)) ** 2
                    + ((y + 46) / 45) ** 2
                )
                inner = 1 / (1 + exp(min(52, (slit - 0.88) * 24)))
                folds = bell((slit - 1.16) / 0.43)
                z += (
                    49 * inner
                    - 8 * bell((slit - 1) / 0.14)
                    + 5 * sin(0.66 * x + 0.17 * y) * folds
                )
                patina *= (1 - 0.997 * min(1, inner * 1.39)) * (1 - 0.53 * folds)
                patina *= 1 - 0.63 * bell((u - 37 - 0.14 * y) / 5, (y + 12) / 35)
            elif kind in ("dark", "listener", "undertow", "swimmer"):
                cx = 5 * sin(y * 0.06)
                rx, ry, cy = {
                    "dark": (53, 85, -4),
                    "listener": (42, 31, -27),
                    "undertow": (64, 61, 0),
                    "swimmer": (42, 43, -35),
                }[kind]
                r = sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
                furrow = sin(28 * atan2(y - cy, x - cx) + r * 3)
                lip = bell((r - 1) / 0.17)
                void = 1 / (1 + exp(min(44, (r - 0.92) * 23)))
                z += 58 * void - 13 * lip + 7 * furrow * lip
                patina *= (1 - 0.999 * min(1, void * 1.5)) * (1 + 0.42 * lip * furrow)
                if kind == "listener":
                    ripple = cos(y * 0.34 + u * 0.074) * bell((y - 32) / 36)
                    z += 8 * ripple
                    patina *= 0.74 + 0.31 * ripple
            elif kind in ("witness", "sitter", "passerby", "standing"):
                # Visitors retain their clothing but their faces have each
                # failed differently: veil, hanging jaw, shear, compression.
                if kind == "witness":
                    seam = bell((x - 9 * sin(y * 0.046)) / 4, y / 85)
                    z += 6 * seam
                    patina *= (1 - 0.94 * seam) * (
                        1 - 0.48 * bell((u - 35) / 7, (y + 23) / 40)
                    )
                if kind == "sitter":
                    r = sqrt(((x - 7) / 29) ** 2 + ((y + 51) / 35) ** 2)
                    z += 32 * bell(r / 0.73) - 8 * bell((r - 1) / 0.18)
                    patina *= 1 - 0.992 * min(1, 2 * bell(r / 0.9))
                if kind == "passerby":
                    grin = bell(x / 55, (y + 33 - 0.01 * x * x) / 5)
                    z += 9 * grin
                    patina *= 1 - 0.99 * grin
                    x += 14 * sin(0.048 * y) * cos(v)
                if kind == "standing":
                    seam = bell((y - 4 * sin(0.06 * x) + 0.24 * x) / 6, x / 90)
                    z += 22 * seam + 4 * sin(0.28 * x) * bell(y / 55)
                    patina *= 1 - 0.998 * seam
            elif kind == "heavy":
                z += 15 * orbit - 10 * brow - 12 * cheek
                z += 9 * bell((x - 42) / 16, (y - 7) / 12)
                patina *= (1 - 0.97 * min(1, orbit * 1.85)) * (1 - 0.65 * fold)
                q = x / 82
                r = abs(y + 42 - 46 * q * q - 12 * q - 4 * sin(5 * q)) - 29 * (
                    1 - q * q
                )
                gap = 1 / (1 + exp(min(48, r * 0.78)))
                z += 49 * gap - 11 * bell(r / 5) - 13 * cheek
                patina *= (1 - 0.999 * min(1, gap * 1.32)) * (1 - 0.6 * bell(r / 6))
                furrow = sin(0.63 * y + u * 0.14) * bell((y - 61) / 15)
                z += 2.4 * furrow
                patina *= 1 + 0.27 * furrow
            elif kind == "stretch":
                ch = bell((x - 3 * sin(0.1 * y)) / 6, y / 87)
                z += 16 * ch + 5 * sin(0.28 * x + sin(0.1 * y))
                patina *= (1 - 0.97 * ch) * (0.7 + 0.27 * cos(0.28 * x))
            elif kind in ("static", "skipper"):
                channel = y + 0.26 * x if kind == "skipper" else y
                shift = sin(1.94 * (channel // 13))
                x += shift * (8 if kind == "skipper" else 17) * cos(v)
                z += 9 * shift
                patina *= 0.45 + 0.39 * shift
            elif kind in ("spindle", "drift", "lurker", "wick", "bell"):
                ripple = cos(15 * a + sin(0.095 * y)) * bell(y / 65)
                z += 10 * ripple
                patina *= 0.82 + 0.32 * ripple
        if kind == "witness":
            x += 9 * lower
        if kind == "leaning":
            x -= 17 * lower
        return (x, y, z + (0 if kind == "leaning" else 1.17 * grain)), pigment(
            base, patina
        )

    surface(kind + " shell", skin, rows, n, row)


def anatomy(k, color):
    if k not in ("smiler", "drifter", "crawler"):
        head(k, color)
    if k in ("watcher", "sitter", "heavy", "witness", "swimmer"):
        for s in (-1, 1):
            if k == "sitter" and s < 0:
                continue
            lens(
                37 * s,
                21 + 3 * s,
                -68 if k == "heavy" else -76,
                (11 if s > 0 else 8)
                if k == "watcher"
                else (5 if k == "heavy" and s < 0 else 8),
                k in ("witness", "sitter"),
                0.52 + 0.1 * s if k == "heavy" else 0.77 if k == "watcher" else 1,
            )
    if k in ("heavy", "smiler"):
        grin(k == "smiler")
    if k == "heavy":
        for s in (-1, 1):
            for j in range(5):
                strand(
                    "Tension fold",
                    [
                        (s * (51 + j * 4), 33 - j * 4, -66, 4),
                        (s * (72 + j * 4), 14 - j * 7, -83 + 6 * j, 3.2),
                        (s * (83 + j * 3), -18 - j * 8, -69 + 5 * j, 2),
                        (s * 49, -79, -43, 0.8),
                    ],
                    pigment(color, 0.33 + 0.15 * j),
                )
    if k == "smiler":
        for s in (-1, 1):
            lens(43 * s, 23 + 6 * s, -96, 14 + s * 1.5, False, 0.64 - 0.14 * s)
    if k in ("listener", "wick", "drift", "lurker"):
        # Ribbed acoustic fans; in water the same folds extend into fins.
        for s in (-1, 1):
            size = {"listener": 65, "wick": 42, "drift": 97, "lurker": 131}[k]

            def fan(j, i):
                f = j / 10
                a = tau * i / 28
                root = 56 if k != "lurker" else 51
                r = 1 + 0.1 * cos(11 * a) * f
                x = s * (root + size * f * (0.66 + 0.56 * r * cos(a)))
                y = 18 + f * (0.32 * size + 51 * sin(a) * r)
                z = -27 + 9 * sin(14 * a) * f - 43 * f**3 + 20 * f
                return (x, y, z), pigment(
                    color, 0.29 + 0.5 * f + 0.18 * cos(14 * a) + 0.21 * cos(22 * f)
                )

            surface("Folded tympanum", skin, 11, 28, fan)
    if k in ("listener", "swimmer", "undertow", "dark"):
        rx, ry, cy = {
            "dark": (51, 77, -4),
            "listener": (42, 30, -27),
            "undertow": (63, 59, 0),
            "swimmer": (40, 38, -35),
        }[k]
        for j in range(23):
            a = j * tau / 23
            x, y = rx * cos(a), ry * sin(a)
            z = -100 + 28 * (x / 68) ** 2 + 27 * ((y + cy) / 90) ** 2
            strand(
                "Inner fringe",
                [
                    (x, y + cy, z + 24, 4),
                    (x * 0.91, y * 0.91 + cy, z, 3.6),
                    (
                        x * 0.46 + 5 * sin(j),
                        y * (0.5 + 0.18 * sin(9 * j)) + cy,
                        z + 9,
                        0.42,
                    ),
                ],
                (0.092, 0.076, 0.056) if k == "dark" else (0.435, 0.369, 0.216),
                5,
            )
    if k in (
        "watcher",
        "witness",
        "standing",
        "sitter",
        "passerby",
        "dark",
        "leaning",
        "stretch",
    ):
        # Different falling outlines around the shoulders and nape.
        count = 11 if k == "leaning" else 21
        for j in range(count):
            s = 1 if j % 2 else -1
            u = j / count
            length = {
                "watcher": 115,
                "witness": 149,
                "standing": 49,
                "sitter": 142,
                "passerby": 72,
                "dark": 181,
                "leaning": 134,
                "stretch": 106,
            }[k]
            q = sin(j * 17)
            if k == "leaning":
                strand(
                    "Nape",
                    [
                        (s * 43, -14, 48, 7),
                        (s * 63, -63, 64, 5),
                        (s * (74 + 15 * q), -length, 49 + 18 * q, 0.8),
                    ],
                    (0.066, 0.051, 0.04),
                )
            else:
                sweep = 1 if k == "standing" else -1
                x = 79 + 14 * q
                strand(
                    "Hanging draw",
                    [
                        (s * 48, 49, -13, 9),
                        (s * x, 17 + 27 * q, 46 - 95 * u, 6),
                        (s * (92 + 8 * q), -21 + 16 * q, 37 - 113 * u, 5),
                        (
                            s * (86 + 23 * q),
                            sweep * (51 + length * (0.43 + 0.41 * q)),
                            23 - 114 * u + 21 * q,
                            0.7,
                        ),
                    ],
                    pigment(color, 0.39 + 0.21 * q)
                    if k in ("stretch", "watcher", "dark")
                    else (0.022, 0.015, 0.01),
                )
    if k == "watcher":
        for s in (-1, 1):
            for j in range(8):
                y = -15 - 8.5 * j
                x = (16 + 11 * sin(j * 0.42)) * s - 6
                strand(
                    "Interlocking splinter",
                    [
                        (x, y, -73, 3.4),
                        (x * 0.93, y, -108 + 1.4 * j, 2.8),
                        (x * 0.41, y - 4, -99 + j, 0.4),
                    ],
                    (0.463, 0.406, 0.279),
                    5,
                )
    if k in ("wick", "spindle", "drifter", "crawler"):
        if k == "drifter":
            oval(
                "Luminous seed",
                (0, 0, 0),
                (36, 58, 32),
                (0.98, 0.622, 0.22),
                glint,
                18,
                13,
            )
        if k == "crawler":
            for j in range(9):
                oval(
                    "Segmented carapace",
                    (0, 0, (j - 4) * 17),
                    (15 + 22 * bell((j - 5) / 2), 7, 17),
                    color,
                    skin,
                    14,
                    7,
                )
            for s in (-1, 1):
                strand(
                    "Hooked antenna",
                    [
                        (s * 7, 0, -61, 5),
                        (s * 18, 0, -85, 3),
                        (s * 46, 0, -115, 2),
                        (s * 79, 0, -116, 1),
                        (s * 82, 0, -96, 0.2),
                    ],
                    color,
                )
        for j in range(14):
            s = 1 if j % 2 else -1
            a = j * tau / 14
            q = cos(17 * j)
            if k == "drifter":
                strand(
                    "Crown",
                    [
                        (0, 65, 0, 4),
                        (37 * sin(a), 96 + q * 19, 39 * cos(a), 3.6),
                        (73 * sin(a), 64 + q * 37, 72 * cos(a), 2.2),
                        (68 * sin(a), 22 + q * 39, 67 * cos(a), 0.4),
                    ],
                    color,
                )
                strand(
                    "Lantern cage",
                    [
                        (0, 75, 0, 6),
                        (42 * sin(a), 42, 42 * cos(a), 4),
                        (48 * sin(a), -26, 48 * cos(a), 3),
                        (0, -81, 0, 3),
                        (38 * q, -126 + 32 * q, 32 * sin(a), 2.8),
                        (41 * q + 18 * sin(a), -163 + 32 * q, 52 * sin(a), 1.9),
                        (27 * q + 13 * sin(a), -217 + 54 * q, 46 * sin(a), 0.3),
                    ],
                    color,
                )
            elif k == "crawler":
                strand(
                    "Hinged shadow",
                    [
                        (0, 0, 8 * (j - 7), 7),
                        (s * (65 + 9 * q), 1, 11 * (j - 7), 4),
                        (s * (84 + 6 * q), 0, 14 * (j - 7) + 22 * q, 3),
                        (s * (108 + 12 * q), -2, 12 * (j - 7) + 44 * q, 0.3),
                    ],
                    color,
                )
            elif k == "spindle":
                strand(
                    "Twisted quill",
                    [
                        (0, 20, 0, 11),
                        (s * (53 + q * 25), 44, 42 * sin(a), 7),
                        (s * (97 + 33 * q), 88 * q, 76 * cos(a), 5),
                        (s * (151 + 41 * q), -99 + 88 * q, 84 * cos(a), 2.8),
                        (s * (82 + 56 * q), -158 + 85 * q, 44 * sin(a), 0.6),
                    ],
                    pigment(color, 2.6),
                )
            elif j < 10:
                oval(
                    "Compound eye",
                    (s * (51 + 14 * q), 18 + 26 * sin(a), -71),
                    (14, 21, 14),
                    (0.013, 0.008, 0.003),
                    wet,
                    9,
                    7,
                )
                oval(
                    "Facet",
                    (s * (51 + 14 * q), 23 + 26 * sin(a), -84),
                    (3, 4, 3),
                    (0.52, 0.29, 0.07),
                    glint,
                    6,
                    4,
                )
    if k == "bell":
        for j in range(5):
            v = -36 + j * 13
            strand(
                "Broken grille",
                [
                    (-67, v, -51, 5),
                    (-33, v, -99, 4),
                    (8, v - 3, -103, 4),
                    (52, v - 6, -78, 2),
                ],
                (0.14, 0.083, 0.032),
            )
    if k in ("skipper", "static"):
        for j in range(9):
            v = -74 + j * 17
            a = sin(8 * j)
            strand(
                "Misregistered slat",
                [
                    (-82 + 21 * a, v + 7, -38, 6),
                    (-41 + 15 * a, v, -89, 7),
                    (19, v + 8 * a, -107, 7),
                    (80 + 14 * a, v - 7, -45, 4),
                ],
                (0.034, 0.023, 0.016) if k == "skipper" else (0.104, 0.142, 0.171),
            )
    if k == "lurker":
        for s in (-1, 1):
            for j in range(6):
                oval(
                    "Photophore",
                    (s * (32 + j * 10), 10 + 6 * sin(j), -86 + j * 7),
                    (4, 3, 5),
                    (0.13, 0.295, 0.257),
                    glint,
                    6,
                    4,
                )


for i, (k, rgb) in enumerate(palette.items()):
    model("EV-" + k, k.title())
    anatomy(k, rgb)
    finish((i % 6 - 2.5) * 361, 0, pi + 0.12 * ((i % 3) - 1), 1155 - i // 6 * 315)
    if not game:
        import workshop

        if k == "crawler":
            workshop.root.rotation_euler.x = pi / 2
        if k in (
            "watcher",
            "standing",
            "witness",
            "sitter",
            "stretch",
            "leaning",
            "bell",
            "dark",
        ):
            workshop.root.scale = (0.82, 1, 1.21)
        if k == "heavy":
            workshop.root.scale = (1.1, 1, 1.08)
render("Vigil", (0, 0, 0.65), (0.05, -4.1, 0.74))
