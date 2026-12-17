"""Anatomical body surfaces in rig-local millimetres, facing -Z."""

from math import sin, cos, pi, tau, exp, sqrt
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from workshop import model, finish, render
from anatomy import skin, surface, pigment, bell


def sample(profile, y):
    # Hermite ease with monotone slopes to keep the silhouette inside the fit.
    i = next((i for i, b in enumerate(profile[1:]) if y <= b[0]), len(profile) - 2)
    a, b = profile[i : i + 2]
    length = b[0] - a[0]
    u = (y - a[0]) / length

    def col(k):
        def slope(i):
            if i == 0 or i == len(profile) - 1:
                return 0
            p, q, r = profile[i - 1 : i + 2]
            x = (q[k] - p[k]) / (q[0] - p[0])
            z = (r[k] - q[k]) / (r[0] - q[0])
            return 2 * x * z / (x + z) if x * z > 0 else 0

        return (
            a[k]
            + (b[k] - a[k]) * u * u * (3 - 2 * u)
            + length * u * (1 - u) * ((1 - u) * slope(i) - u * slope(i + 1))
        )

    return [col(k) for k in range(1, len(a))]


# Height above the pelvis, half-width, half-depth and centre offset.
def trunk(name, profile, n, rows, fn):
    def point(j, i):
        t = j / (rows - 1)
        y = profile[0][0] + (profile[-1][0] - profile[0][0]) * t
        w, d, b = sample(profile, y)
        a = tau * (i / n - 0.5)
        x, z = w * sin(a), -d * cos(a)
        return fn(x, y, z, b, a)

    surface(name, skin, rows, n, point)


def hide(x, y, z, base, shade):
    # Subcutaneous colour mottling follows the rest surface through a stride.
    mottling = sin(x * 0.037 + sin(z * 0.034)) * sin(y * 0.052 + sin(x * 0.083))
    grain = sin(y * 0.153 + x * 0.03) * cos(z * 0.167 + x * 0.197)
    vessel = bell(
        (sin(x * 0.025 + 0.68 * sin(y * 0.034)) + 0.34 * sin(z * 0.055)) / 0.12
    )
    strength = max(
        0.08, shade * (0.93 + 0.08 * mottling + 0.046 * grain - 0.13 * vessel)
    )
    return pigment(base, strength)


def massive(x, y, z, b, a):
    u = abs(x)
    side = 1 if x > 0 else -1
    f = cos(a)
    # Off-axis shoulder girdle. Bring one deltoid forward and lift the far one.
    v = y - 34 * side * bell((y - 606) / 165) * min(1, u / 300)
    spine = bell(x / 24)
    groove = bell((u - 165) / 165, (v - 464 - 0.0009 * (u - 163) ** 2) / 15)
    chest = bell((u - 178) / 174, (v - 527 - 0.00053 * (u - 176) ** 2) / 84)
    upper = bell((u - 151) / 126, (v - 607 + u * 0.12) / 67)
    collar = bell((v - 654 + 0.23 * u + 20 * sin(0.017 * u)) / 17, (u - 168) / 143)
    notch = bell(x / 41, (v - 634) / 36)
    tendon = bell((u - 81 + 0.48 * (v - 720)) / 18, (v - 701) / 85)
    pressure = bell((u - 277 + 0.22 * (v - 524)) / 64, (v - 320) / 181)
    serratus = sin(0.075 * (v - 0.58 * u) + 0.002 * u) * pressure
    # A single abdominal wall hangs over the hip, with two compression
    # folds that follow the pelvis. Avoid regularly stacked muscle bands.
    core = bell(x / 212, (v - 254) / 149)
    fold = v - 159 - 0.00094 * (x - 28) ** 2 - 0.052 * x
    cuts = bell(fold / 14, x / 191) + 0.45 * bell((fold - 39) / 11, (x - 94) / 105)
    navel = bell((x + 7) / 16, (v - 183) / 12)
    hip = bell((v - 66 - 0.62 * u) / 18, (u - 182) / 84)
    lumbar = bell((u - 58) / 50, (v - 312) / 212)
    blade = bell((u - 195 + 0.37 * (v - 538)) / 91, (v - 552) / 104)
    rear = bell((u - 189) / 120, (v - 111) / 173)
    hump = bell((x - 78) / 173, (v - 696) / 139)
    flank = bell((u - 322) / 98, (v - 565) / 126)
    if f >= 0:
        relief = (
            47 * chest
            + 22 * upper
            - 19 * groove
            + 20 * collar
            - 30 * notch
            + 24 * tendon
            + 39 * core
            - 17 * cuts
            - 19 * navel
            - 14 * hip
            + 6 * serratus
            - 14 * spine
        )
        light = (
            1
            + 0.19 * chest
            - 0.47 * groove
            - 0.31 * notch
            - 0.42 * cuts
            - 0.66 * navel
            + 0.15 * serratus
            - 0.17 * spine
            + 0.17 * collar
            - 0.31 * hip
        )
    else:
        relief = 28 * lumbar + 47 * blade + 38 * rear + 98 * hump - 22 * spine
        light = 0.82 + 0.18 * blade + 0.16 * lumbar - 0.41 * spine + 0.16 * hump
    rib = bell((v - 362) / 117) * sin((v - 0.4 * z) * 0.064)
    z += (-1 if f >= 0 else 1) * relief * abs(f) ** 0.42
    x += sin(a) * (28 * flank + 7 * rib)
    y += side * 39 * flank + 52 * hump * max(0, -f)
    shadow = bell((y - 726) / 88, (x + 26) / 183) * max(0, f)
    light *= 1 - 0.48 * shadow
    tint = (0.226, 0.086, 0.048)
    return (x, y, z + b), hide(x, y, z, tint, light + 0.14 * flank + 0.07 * rib)


def gaunt(x, y, z, b, a):
    u = abs(x)
    f = cos(a)
    # The low ribs turn up at the sternum and disappear into the obliques.
    y0 = y - 0.18 * x * bell((y - 682) / 160)
    rib = 0
    for i in range(8):
        h = 644 - 35 * i + 26 * exp(-u / 60) + 0.0008 * (u - 105) ** 2 + 8 * sin(a + i)
        rib += bell((y0 - h) / 11) * bell((y - 518) / 184)
    hollow = bell((u - 76) / 53, (y0 - 403 - 0.54 * u) / 62)
    seam = bell(x / 13, (y - 511) / 163)
    blade = bell((u - 137 + 0.33 * (y0 - 618)) / 40, (y0 - 633) / 104)
    knob = bell(x / 26) * (0.57 + 0.43 * cos(y * 0.144))
    socket = bell((u - 133) / 83, (y0 - 689 + 0.23 * u) / 21)
    throat = bell((u - 53 + 0.25 * (y0 - 739)) / 12, (y0 - 768) / 96)
    iliac = bell((y - 45 - u * 0.48) / 22, (u - 104) / 66)
    ridge = bell((u - 47 - 0.13 * (y - 290)) / 11, (y - 294) / 178)
    relief = 14 * rib + 16 * iliac + 8 * ridge - 17 * hollow
    if f > 0:
        relief += 25 * socket + 10 * seam + 13 * throat
    else:
        relief += 47 * blade + 16 * knob
    z -= relief * f
    x += sin(a) * relief * 0.49 - 29 * bell((y - 238) / 125)
    y += 0.19 * x * bell((y - 682) / 160)
    tone = (
        0.67
        + 0.4 * rib
        + 0.27 * knob
        + 0.3 * socket
        - 0.35 * hollow
        + 0.26 * throat
        + 0.23 * ridge
        + 0.14 * iliac
    )
    return (x, y, b + z), hide(x, y, z, (0.232, 0.183, 0.126), tone)


def hound(x, y, z, b, a):
    # This loft runs tail to nose. Rotate its dorsal relief up onto the back.
    u = abs(x)
    withers = bell((u - 117) / 45, (y - 108) / 131)
    pelvis = bell((u - 111) / 54, (y + 198) / 81)
    crest = bell(x / 24)
    ribs = bell((y - 25) / 152) * sin(0.118 * y + 0.037 * u + 0.029 * z)
    throat = bell((u - 41) / 22, (y - 229) / 129)
    top = max(0, cos(a))
    relief = (
        7 * ribs
        + top * (78 * withers + 45 * pelvis + crest * (17 + 5 * cos(y * 0.121)))
        + 11 * throat
    )
    return (-x - sin(a) * relief * 0.37, b - z + cos(a) * relief, -y), hide(
        x,
        y,
        z,
        (0.303, 0.244, 0.173),
        0.78 + 0.17 * ribs + 0.22 * withers + 0.12 * crest + 0.24 * throat,
    )


model("AN-01", "Weight")
trunk(
    "Pectoral girdle",
    [
        (-186, 4, 6, 0),
        (-117, 225, 154, 0),
        (-34, 302, 216, 14),
        (98, 276, 216, 12),
        (241, 298, 234, 9),
        (366, 311, 223, 17),
        (487, 384, 236, 32),
        (568, 427, 254, 18),
        (645, 422, 213, 34),
        (702, 368, 217, 25),
        (777, 249, 185, 1),
        (823, 136, 119, -46),
        (859, 16, 21, -85),
    ],
    64,
    75,
    massive,
)
finish(-720, 0, pi - 0.28, 300)
model("AN-02", "Hunger")
trunk(
    "Rib basket",
    [
        (-120, 5, 7, 0),
        (-62, 139, 93, 28),
        (41, 160, 112, 43),
        (161, 93, 72, 58),
        (293, 69, 67, 62),
        (366, 102, 88, 49),
        (459, 187, 126, 17),
        (589, 222, 152, -3),
        (655, 243, 136, -17),
        (692, 209, 113, -16),
        (755, 106, 92, -54),
        (826, 66, 76, -129),
        (905, 64, 66, -201),
        (925, 12, 12, -203),
    ],
    56,
    76,
    gaunt,
)
finish(120, 0, pi + 0.21, 300)
model("AN-03", "Sonar")
trunk(
    "Scapular arch",
    [
        (-368, 3, 4, 312),
        (-283, 111, 112, 321),
        (-199, 163, 153, 342),
        (-86, 119, 122, 343),
        (8, 153, 141, 334),
        (112, 199, 178, 319),
        (185, 186, 154, 309),
        (298, 104, 116, 280),
        (391, 14, 10, 274),
    ],
    52,
    58,
    hound,
)
finish(876, 0, pi + 0.45, 160)
render("Anatomy", (0, 0, 0.64), (0, -5.5, 1.45))
