"""Aquatic bind surfaces. Local -Z faces into the current or up from a drain."""

from math import cos, sin, tau, pi, sqrt
from anatomy import bell, surface, pigment, oval, glint, skin, wet


def intake():
    # One continuous outside, rolled lip and contracting throat. The outer
    # wall meets the drain before the first feeler bends away from it.
    profile = [
        (3, 142),
        (55, 136),
        (79, 105),
        (85, 72),
        (91, 35),
        (85, 12),
        (91, -16),
        (103, -34),
        (99, -46),
        (87, -53),
        (76, -51),
        (72, -39),
        (69, -29),
        (60, -23),
        (58, -10),
        (56, 8),
        (42, 18),
        (36, 38),
        (34, 54),
        (18, 65),
        (1, 83),
    ]

    def point(j, i):
        a = tau * i / 88
        r, z = profile[j]
        fold = cos(11 * a + 0.021 * z + 0.72 * sin(3 * a))
        fringe = bell((j - 9) / 3)
        r *= 1 + 0.081 * fold + 0.035 * sin(23 * a + z * 0.04)
        z += fringe * (11 * sin(5 * a) + 7 * fold)
        light = (0.59 + 0.21 * fold + 0.17 * fringe) * (
            1 - 0.99 * min(1, max(0, (j - 10) / 6))
        )
        return (r * cos(a), r * sin(a), z), pigment((0.107, 0.155, 0.114), light)

    surface("Intake", wet, len(profile), 88, point)


def pelagic(kind):
    if kind == "undertow":
        intake()
        return
    ray, eel = kind == "lurker", kind == "swimmer"
    base = (
        (0.009, 0.026, 0.028)
        if ray
        else (0.073, 0.122, 0.107) if eel else (0.22, 0.302, 0.274)
    )

    # Cross sections run from the throat back over the mantle. The two
    # lateral vanes are folds in the body itself and move with its edge.
    def point(j, i):
        a = -tau * i / 64
        v = 2 * j / 43 - 1
        r = sqrt(max(0.00001, 1 - v * v))
        side, top = cos(a), sin(a)
        edge = abs(side) ** 6
        if eel:
            w = 78 + 25 * bell((v - 0.04) / 0.35)
            d = 83 - 32 * bell((v + 0.72) / 0.47)
            x, y, z = w * side * r, d * top * r + 18 * v, 128 * v
            # Recessed lateral pits, high cranial keel and a jaw split.
            eye = bell((v + 0.51) / 0.17, (top - 0.34) / 0.21)
            lip = bell((top + 0.33 - 0.21 * v) / 0.11, (v + 0.68) / 0.44)
            slits = (
                bell((v - 0.32) / 0.35, top / 0.68) * max(0, cos(25 * v + top * 2)) ** 4
            )
            x *= 1 - 0.19 * eye - 0.14 * slits - 0.21 * lip
            y += 17 * max(0, top) ** 6 * r
            light = (
                (1 - 0.99 * min(1, eye * 1.6)) * (1 - 0.91 * slits) * (1 - 0.98 * lip)
            )
        else:
            vane = bell((v - 0.26) / 0.68) * edge
            ripple = sin(16 * a + v * 5) * bell((v - 0.31) / 0.82)
            w = 113 + 123 * vane if ray else 83 + 78 * vane
            x = side * r * w
            y = top * r * (69 if ray else 94) * (1 - 0.52 * edge)
            y += r * (edge * (14 + 21 * sin(4 * v)) + 5 * ripple)
            z = v * (136 if ray else 113) + 49 * vane
            light = 0.86 + 0.25 * ripple - 0.32 * edge
            if not ray:
                # Parallel gill folds cut into the lower edge of the hood.
                slit = max(0, cos(27 * v - 1.9 * top)) ** 4 * bell(
                    (v + 0.36) / 0.48, (top + 0.55) / 0.39
                )
                y += 13 * slit
                light *= 1 - 0.86 * slit
        light *= 0.78 + 0.19 * top + 0.05 * sin(15 * a + 26 * v)
        return (x, y, z), pigment(base, light)

    surface("Keel" if eel else "Mantle", skin, 44, 64, point)
    if eel:
        for s in (-1, 1):
            oval("Reflector", (s * 61, 12, -70), (7, 4, 7), (0.43, 0.58, 0.41), glint)
    if ray:
        for s in (-1, 1):
            for j in range(5):
                v = -0.65 + j * 0.094
                r = sqrt(1 - v * v)
                oval(
                    "Photophore",
                    (s * 65 * r, 57 * r, v * 136),
                    (4, 9, 5),
                    (0.119, 0.324, 0.274),
                    glint,
                    8,
                    5,
                )
