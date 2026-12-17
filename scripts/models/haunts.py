"""Three trespassers. Run with Blender in background mode, optionally -- game."""

import sys
from math import exp, sqrt
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import shape, model, finish, render, material, game, pi, tau, sin, cos

# Local Y is up, faces look down -Z. Patina is linear point colour.
# Layer 1 is wet tissue, 2 is the rotating lens, 3 is the corneal glint.
skin = material("Wax and soot", (0.32, 0.235, 0.161), 0, rough=0.62)
wet = material("Enamel", (0.48, 0.395, 0.22), 1, rough=0.26)
pupil = material("Lens", (0.06, 0.04, 0.02), 2, rough=0.17)
glint = material("Catchlight", (0.99, 0.94, 0.77), 3, rough=0.08)
if not game:
    for m in (skin, wet, pupil, glint):
        nodes = m.node_tree.nodes
        col = nodes.new("ShaderNodeVertexColor")
        col.layer_name = "Patina"
        m.node_tree.links.new(
            col.outputs["Color"], nodes.get("Principled BSDF").inputs["Base Color"]
        )


def pigment(rgb, f):
    return tuple(min(1, max(0.0003, c * f)) for c in rgb)


def surface(name, mat, h, w, fn):
    vertices, faces, colors = [], [], []
    for j in range(h):
        for i in range(w):
            (x, y, z), rgb = fn(j, i)
            vertices.append((x, -z, y))
            colors.append((*rgb, 1))
            k = j * w + i
            if j:
                l = k - 1 if i else k + w - 1
                faces.append((l - w, l, k, k - w))
    ob = shape(name, vertices, faces, mat)
    mesh = ob.data
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    paint = mesh.color_attributes.new(name="Patina", type="FLOAT_COLOR", domain="POINT")
    for item, c in zip(paint.data, colors):
        item.color = c
    return ob


def bell(a, b=0):
    return exp(-a * a - b * b)


def oval(name, center, radii, rgb, mat=wet, n=12, rings=9, twist=0, root=0):
    def sample(j, i):
        a = tau * i / n
        v = (j / (rings - 1) - 0.5) * 3.13
        x, y, z = radii
        # Extend each enamel root back into the recessed palate.
        recess = max(0, root * sin(v))
        return (
            (
                center[0] + x * sin(a) * cos(v) + twist * sin(v),
                center[1] + y * sin(v),
                center[2] - z * cos(a) * cos(v) + 50 * recess**3,
            ),
            pigment(rgb, (0.81 + 0.19 * cos(v)) * (1 - 0.96 * recess)),
        )

    surface(name, mat, rings, n, sample)


def eye(x, y, z, r):
    # The iris follows the curvature of a recessed globe. A dark limbal
    # ring, irregular radial fibres and a pin of light survive downsampling.
    oval(
        "Sclera",
        (x, y, z),
        (r, r, r),
        (0.76, 0.688, 0.529) if r > 20 else (0.251, 0.205, 0.13),
        wet,
        20,
        13,
    )
    bands = [
        (0.001, (0.002, 0.001, 0.001)),
        (0.16 if r > 20 else 0.24, (0.003, 0.002, 0.001)),
        (0.19 if r > 20 else 0.26, (0.46, 0.396, 0.281)),
        (0.41, (0.392, 0.374, 0.295)),
        (0.55, (0.068, 0.053, 0.031)),
        (0.58, (0.019, 0.015, 0.011)),
    ]

    def lens(j, i):
        d, rgb = bands[j]
        a = -tau * i / 24
        return (
            (x + r * d * cos(a), y + r * d * sin(a), z - r * sqrt(1 - d * d) - 0.5),
            pigment(rgb, 1 + 0.29 * sin(17 * i)),
        )

    surface("Iris", pupil, len(bands), 24, lens)
    oval(
        "Reflection",
        (x - r * 0.17, y + r * 0.2, z - r * 0.98),
        (r * 0.089, r * 0.108, r * 0.063),
        (1, 0.975, 0.888),
        glint,
        8,
        6,
    )


def teeth(low):
    # Each root curves into the palate. The inner enamel is much darker
    # than the tip so a flashlight cannot turn the arch into a white bar.
    count = 13 if low else 15
    for upper in (True, False):
        sign = 1 if upper else -1
        for i in range(count):
            q = (
                (i / (count - 1) - 0.5) * (1.64 if low else 1.54)
                + 0.019 * sign
                + 0.009 * sin(i * 4.7)
            )
            root = sign * sqrt(max(0.01, 0.91**2 - q * q))
            x = -8 + q * (111 if low else 66)
            y = -101 + (53 if low else 19) * q * q + 14 * q + root * (38 if low else 67)
            x += bell((y + 160) / 109) * (7 * sin(y * 0.019) - 7)
            z = -141 + (31 if low else 21) * q * q
            length = (
                (25 if low else 32)
                + 8 * sin(i * 9.92 + sign * 7)
                + 11 * bell((abs(q) - 0.57) / 0.12)
            )
            width = (6.7 if low else 3.9) * (1 + 0.23 * sin(i * 5.1))

            def tooth(j, k):
                # Staggered, curved crowns with an irregular biting edge.
                v, thick, depth, value = [
                    (-0.42, 0.58, 51, 0.026),
                    (-0.07, 1, 6, 0.21),
                    (0.22, 1, 0, 0.53),
                    (0.62, 0.75, 2, 0.84),
                    (1, 0.15, 6, 0.7),
                ][j]
                a = -sign * tau * k / 6
                xx = x + width * cos(a) * thick + v * (sin(i * 11.3 + sign) * 3 - q * 4)
                yy = y - v * length * sign
                zz = z + depth + 5 * sin(a) * thick
                p = (xx * 0.82, yy * 0.328, zz * 0.72) if low else (xx, yy, zz)
                return p, pigment((0.58, 0.481, 0.324), value * (0.85 + 0.14 * cos(i)))

            surface("Enamel", wet, 5, 6, tooth)


def facial(kind):
    grip = kind == "Grip"
    low = kind == "Under"
    w, h, d = (0.79, 0.75, 0.75) if grip else (0.82, 0.328, 0.72) if low else (1, 1, 1)
    base = (
        (0.272, 0.219, 0.169)
        if grip
        else (0.172, 0.138, 0.107)
        if low
        else (0.425, 0.365, 0.267)
    )
    n, rows = (72, 58) if grip else (64, 50) if low else (88, 62)

    def sample(j, i):
        # More loops over the face than the occiput.
        a = (i / n - 0.5) * tau
        a -= 0.545 * sin(a)
        v = 0.5 - 0.49999 * cos(pi * j / (rows - 1))
        y = v * 414 - 223
        jaw = bell((y + 160) / 109)
        width = (
            154 - (12 if low else 42 if grip else 47) * jaw + 8 * bell((y - 68) / 89)
        ) * sqrt(max(0.00001, 1 - (2 * v - 1) ** 2))
        x = width * sin(a)
        z = (
            -(146 - 39 * jaw) * cos(a) * sqrt(max(0.00001, 1 - (2 * v - 1) ** 2))
            - 65 * jaw
        )
        crease = sin(18 * a + 0.022 * y) * cos(7 * a - 0.08 * y)
        shade = (0.95 + 0.084 * crease + 0.065 * sin(72 * i + 109.1 * j)) * (
            0.76 + 0.24 * cos(a)
        )
        if cos(a) > 0:
            u = abs(x)
            socket = bell((u - 64) / 42, (y - 41 - 5 * sin(x / 47)) / 32)
            orbit = sqrt(((u - 64) / 44) ** 2 + ((y - 41) / 33) ** 2)
            brow = bell((u - 62) / 55, (y - 77 + 0.002 * (u - 63) ** 2) / 15)
            cheek = bell((u - 97) / 32, (y + 3) / 22)
            gaunt = bell((u - 90) / 24, (y + 66) / 56)
            ridge = bell(x / 18, (y - 21) / 54)
            nose = bell(x / 19, (y + 13) / 15)
            nostril = bell((u - 16) / 7, (y + 21) / 5)
            z += (
                43 * socket
                + 16 * gaunt
                - 16 * brow
                - 15 * cheek
                - 19 * ridge
                - 16 * nose
                + 6 * nostril
            )
            shade *= (
                (1 - 0.984 * min(1, 1.75 * socket))
                * (1 - 0.45 * gaunt)
                * (1 - 0.91 * nostril)
                * (1 + 0.23 * brow + 0.16 * cheek)
            )
            z -= 5 * bell((orbit - 1) / 0.2)
            shade *= 1 - 0.39 * bell((orbit - 1.24) / 0.13)
            # Pinched temples, diagonal cheek cords, puckered nostrils and
            # unevenly stretched folds. Use the actual facial surface for
            # every crease, including the empty orbit.
            hollow = bell((u - 114) / 23, (y - 61) / 38)
            arch = bell((u - 80 + 0.45 * y) / 12, (y + 12) / 43)
            wing = bell((u - 19) / 11, (y + 13) / 10)
            crease1 = bell((u - 31 + 0.46 * (y + 18)) / 5, (y + 37) / 48)
            hood = bell(
                (u - 59) / 43, (y - 79 - 0.19 * (u - 60) - 6 * sin(0.04 * x)) / 12
            )
            z += 13 * hollow - 9 * arch - 10 * wing + 8 * crease1 - 11 * hood
            shade *= (1 - 0.55 * hollow) * (1 - 0.57 * crease1) * (1 + 0.22 * arch)
            # Subtle dark branching streaks below each socket, tied to the
            # cheek shapes. These survive reduced resolution at a distance.
            for j in range(3):
                track = u - 44 - j * 13 + sin(y * 0.094 + j) * 2 + 0.13 * y
                streak = bell(track / (3 + j), (y + 19 + j * 7) / (39 + 12 * j))
                shade *= 1 - 0.68 * streak
                z += 1.9 * streak
            if grip:
                # A blind, tightly folded face. The folds converge toward a
                # second, vertical opening that stops short of the chin.
                fold = bell((u - 62) / 42, (y - 42 - 0.19 * (u - 60)) / 8)
                flutes = bell(x / 79, (y + 91) / 86)
                draw = x * (1 + 0.28 * bell((y + 92) / 40)) + 5 * sin(y * 0.041)
                pleat = 0.5 + 0.5 * cos(0.29 * draw + 0.06 * y + 1.25 * sin(0.035 * y))
                slit = bell(draw / 12, (y + 98) / 64)
                ridge = bell((abs(draw) - 19) / 7, (y + 88) / 63)
                z += (
                    17 * fold
                    - 17 * socket
                    + 16 * flutes * pleat
                    + 33 * slit
                    - 8 * ridge
                )
                shade *= (
                    (1 - 0.985 * fold)
                    * (1 - 0.88 * flutes * pleat)
                    * (1 - 0.996 * min(1, 2.45 * slit))
                    * (1 + 0.29 * ridge)
                )
            else:
                # Crooked opening, recessed palate, double fold of dry lip.
                q = (x + 8) / (111 if low else 66)
                b = (y + 101 - (53 if low else 19) * q * q - 14 * q) / (
                    38 if low else 67
                )
                opening = (abs(q) ** 2.25 + abs(b) ** 2.25) ** (1 / 2.25)
                cavity = 1 / (1 + exp(min(60, 32 * (opening - 0.92))))
                lip = bell((opening - 1.04) / 0.119)
                z += 54 * cavity - 10 * lip + 2.7 * lip * sin(0.57 * x + 0.31 * y)
                shade *= (1 - 0.996 * min(1, 1.18 * cavity)) * (1 - 0.73 * lip)
                pleat = bell((u - 38 + 0.39 * (y + 28)) / 5, (y + 51) / 47)
                shade *= 1 - 0.39 * pleat
                z += 4 * pleat
            wrinkle = bell((y - 116) / 31, x / 111) * cos(0.37 * y + 0.046 * u)
            z += 1.7 * wrinkle
            shade *= 1 + 0.12 * wrinkle
        x += jaw * (7 * sin(y * 0.019) - 7)
        mottle = sin(0.147 * x + 0.056 * y) * sin(0.18 * y + 0.05 * z)
        ash = bell((y - 162) / 43) + 0.83 * bell((y + 192) / 49)
        shade *= (1 + 0.146 * mottle) * (1 - 0.44 * ash)
        return ((w * x, h * y, d * (z + 1.62 * crease)), pigment(base, shade))

    surface(kind + " - cranium", skin, rows, n, sample)
    if not grip:
        teeth(low)
    if low:
        for sign in (-1, 1):
            eye(sign * 52, 13, -76, 16)
    elif not grip:
        eye(-64, 41, -110, 29)

        # Revolved folds close around the globe, leaving an asymmetric aperture.
        def lid(j, i):
            a = -tau * i / 32
            q = [
                (28, 17, 126, 0.4),
                (29, 19, 133, 0.75),
                (32, 23, 126, 1),
                (35, 26, 117, 0.58),
                (43, 32, 110, 0.27),
            ][j]
            return (
                (
                    -64 + q[0] * cos(a),
                    41 + q[1] * sin(a) + 6 * cos(a) - 3 * sin(2 * a),
                    -q[2] + 9 * cos(a) ** 2,
                ),
                pigment(base, q[3]),
            )

        surface("Eyelids", skin, 5, 32, lid)


model("PK-01", "Peeker")
facial("Peek")
finish(-304, 0, pi + 0.21, 258)
model("GR-01", "Gripper")
facial("Grip")
finish(3, 80, pi - 0.08, 445)
model("UN-01", "Underneath")
facial("Under")
finish(304, -14, pi - 0.31, 79)

# A continuous four-link bind mesh. X advances 100 mm per bone, with
# two compressed creases either side of each knuckle. Z points into
# the contact surface. The last pad is exactly 12 mm deep at X=400.
model("GR-02", "Finger - straight bind")
sections = [
    (0, 26),
    (28, 22),
    (68, 19),
    (89, 24),
    (94, 23),
    (97, 25),
    (100, 26),
    (106, 24),
    (111, 21),
    (115, 22),
    (151, 14),
    (178, 15),
    (193, 18),
    (196, 16),
    (199, 19),
    (204, 19),
    (208, 17),
    (211, 18),
    (228, 14),
    (248, 12),
    (276, 14),
    (292, 16),
    (296, 14),
    (300, 16),
    (305, 15),
    (310, 13),
    (314, 14),
    (335, 11),
    (361, 10),
    (382, 12),
    (400, 12),
    (407, 10),
    (412, 7),
    (415, 0.2),
]


def digit(j, i):
    x, r = sections[j]
    a = -tau * i / 12
    furrow = bell((x % 100 - 51) / 29) * cos(4 * a)
    tone = 0.81 + 0.18 * cos(2 * a) + 0.115 * sin(i * 12.4 + j * 0.72) + 0.08 * furrow
    if x in (94, 111, 196, 208, 296, 310):
        tone *= 0.31
    if x != 400:
        r *= 1 + 0.16 * furrow
    tendon = bell(sin(a) / 0.27) * bell((x % 100 - 52) / 33)
    tone *= (
        0.92
        + 0.28 * tendon
        - 0.53 * bell((x - 350) / 13)
        - 0.15 * sin(x * 0.087 + 2 * a)
    )
    ridge = 1 + 0.18 * tendon - 0.06 * cos(3 * a + x * 0.04)
    if x == 400:
        ridge = 1
    return ((x, r * sin(a), -r * cos(a) * ridge), pigment((0.322, 0.245, 0.181), tone))


surface("Digit", skin, len(sections), 12, digit)


def nail(j, i):
    x, width, z = [
        (357, 4, 10),
        (368, 10, 12),
        (385, 11, 14),
        (402, 11, 14),
        (411, 9, 12),
        (421, 6, 9),
        (432, 0.7, -1),
    ][j]
    a = -tau * i / 10
    return (
        (x, width * sin(a) + 0.085 * (x - 373), -z - 2 * cos(a) + 3 * sin(a) ** 2),
        pigment(
            (0.042, 0.032, 0.025),
            (0.58 + sin(i * 23) * 0.27 + 0.28 * cos(a)) * (1 + j * 0.18),
        ),
    )


surface("Hooked horn", wet, 7, 10, nail)
finish(0, 0, pi, 136)
if not game:
    # Present the bind mesh as a foreshortened grip study.
    import workshop
    from mathutils import Vector

    root = workshop.root
    root.location = (0.122, -0.032, 0.15)
    for k, angle in enumerate([-0.54, -0.28, 0, 0.26, 0.54]):
        for src in list(workshop.col.objects):
            if src.type != "MESH" or src.get("study"):
                continue
            ob = src if k == 4 else src.copy()
            if k != 4:
                ob.data = src.data.copy()
                ob["study"] = True
                workshop.col.objects.link(ob)
            for v in ob.data.vertices:
                x, z, y = v.co
                v.co = Vector(
                    (
                        x * 0.67 * cos(angle),
                        z + 0.08 * sin(9 * x),
                        y + (k - 2) * 0.043 + x * 0.18 * sin(angle),
                    )
                )

model("GR-03", "Gripper - metacarpals")


def palm(j, i):
    a = tau * i / 24
    v = j / 24
    y = 205 * v - 107
    r = sqrt(max(0.001, 1 - (v * 2 - 1) ** 2))
    tendon = cos(5 * a + y * 0.04)
    x = -47 + cos(a) * r * (51 + 5 * tendon)
    z = 58 - 39 * v * v + sin(a) * r * (91 + 5 * tendon)
    return (
        (x, y, z),
        pigment(
            (0.285, 0.221, 0.15),
            0.71 + 0.19 * tendon + 0.09 * sin(y) + 0.085 * cos(11 * a + y * 0.069),
        ),
    )


surface("Palm", skin, 25, 24, palm)
finish(78, -27, pi, 149)
render("Haunts", (0, 0, 0.287), (0.06, -1.99, 0.41))
