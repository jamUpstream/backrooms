"""Ceiling hardware laid face up on the bench. Z measures drop in mm."""

from math import pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from workshop import (
    s,
    model,
    finish,
    material,
    block,
    shape,
    rod,
    iron,
    ink,
    nickel,
    game,
    render,
)

s.name = "Ceiling | Light and air"
enamel = material(
    "Ivory enamel", (0.52, 0.505, 0.426), metal=0.29, rough=0.43, tint=0.22
)
edge = material("Rolled lip", (0.83, 0.804, 0.69), metal=0.42, rough=0.31, tint=0.15)
steel = material("Galvanized steel", (0.26, 0.26, 0.23), metal=0.71)
shadow = material("Duct lining", (0.029, 0.032, 0.034), 6, rough=0.84)
blade = material("Powder coat", (0.516, 0.513, 0.457), metal=0.23, tint=0.24)
opal = material("Acrylic", (0.53, 0.49, 0.35), 6, rough=0.25)
if not game:
    shader = opal.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Emission Color"].default_value = (1, 0.89, 0.62, 1)
    shader.inputs["Emission Strength"].default_value = 0.27


def band(name, w, d, section, mat):
    # Linked contours give mitred corners without overlapping faces.
    pts = []
    faces = []
    for inset, z in section:
        i = len(pts)
        pts.extend(
            (sx * (w / 2 - inset), sy * (d / 2 - inset), z)
            for sx, sy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        )
        if i:
            for j in range(4):
                k = (j + 1) % 4
                faces.append((i - 4 + j, i - 4 + k, i + k, i + j))
    shape(name, pts, faces, mat)


def fastener(x, y, z):
    rod("Captive screw", (x, y, z - 1), (x, y, z + 1.7), 5.5, nickel, 6)
    if not game:
        block("Drive", (x, y, z + 1.71), (7, 1, 0.3), iron, 0).rotation_euler.z = 0.52


def light(kind):
    code, label, w, d = [
        ("CL-60", "Recessed prismatic panel", 1200, 600),
        ("CL-21", "Weatherproof strip", 1200, 210),
        ("CL-32", "Twin fluorescent", 1250, 383),
    ][kind]
    model(code, label)
    block("Back pan", (0, 0, 4), (w - 14, d - 14, 8), steel, 0)
    band(
        "Pressed housing",
        w,
        d,
        [(8, 0), (4, 8), (4, 40), (0, 43), (0, 49), (3, 52), (11, 52)],
        enamel,
    )
    band("Gasket", w, d, [(11, 52), (11, 49), (15, 49), (15, 52)], ink)
    band(
        "Lens retainer",
        w,
        d,
        [(14, 50), (16, 54), (25, 54), (31, 48), (31, 44), (27, 42)],
        edge,
    )
    band("Reflector", w, d, [(26, 42), (26, 7)], steel)
    # Recessed perimeter channel and stamped end plates. Keep the live
    # diffuser aperture free of additional faces on the underside.
    band("Dirt line", w, d, [(25, 54.2), (27, 52.25), (29, 50.25)], shadow)
    for sign in [-1, 1]:
        for offset in (-1, 1):
            block(
                "Mitre",
                (sign * (w / 2 - 20), offset * (d / 2 - 20), 54.3),
                (12, 1.5, 1),
                iron,
                0,
            ).rotation_euler.z = sign * offset * pi / 4
        for side in [-1, 1]:
            fastener(sign * (w / 2 - 20), side * (d / 2 - 47), 54)
        x = sign * (w / 2 - 191)
        if kind == 0:
            block("Piano hinge", (x, d / 2 - 13, 53), (86, 17, 7), steel, 0)
            block("Spring catch", (x, -d / 2 + 15, 54), (59, 24, 5), nickel, 0)
            block("Finger slot", (x, -d / 2 + 15, 57), (38, 8, 2), iron, 0)
        else:
            block("Clip seat", (x, 0, 54), (21, d - 3, 3), ink, 0)
            block("Spring clip", (x, 0, 56), (14, d, 4), steel, 0.85)
            block("Pressed rib", (x, 0, 58), (4, d - 23, 1.4), edge, 0)
            for side in [-1, 1]:
                block(
                    "Clip latch", (x, side * (d / 2 - 17), 58), (28, 15, 3), nickel, 0
                )
                block(
                    "Release slot", (x, side * (d / 2 - 17), 59.6), (15, 5, 0.6), ink, 0
                )
            for side in [-1, 1]:
                block("Clip ear", (x, side * (d / 2 + 1), 45), (14, 4, 24), nickel, 0)
    if kind != 1:
        block(
            "Centre web", (0, 0, 47), (w - 52, 14 if kind == 0 else 48, 12), enamel, 0
        )
        block("Fold", (0, 0, 54), (w - 58, 6, 3), edge, 0)
    if not game:
        block("Lens", (0, 0, 32), (w - 56, d - 56, 28), opal, 3)
        for y in range(34, d - 31, 6):
            block("Prism", (0, y - d / 2, 46), (w - 68, 2, 1), opal, 0.4)


def vent(supply):
    model(
        "CL-58" if supply else "CL-59", "Four-way diffuser" if supply else "Return air"
    )
    w = 580
    block("Plenum", (0, 0, 6), (564, 564, 12), shadow, 0)
    band(
        "Neck",
        w,
        w,
        [
            (15, 0),
            (5, 15),
            (5, 36),
            (0, 39),
            (0, 45),
            (5, 50),
            (27, 50),
            (32, 46),
            (32, 12),
        ],
        enamel,
    )
    for side in [-1, 1]:
        for end in [-1, 1]:
            fastener(side * 275, end * 251, 50)
    if supply:
        for angle in [0, pi / 2]:
            block(
                "Carrier", (0, 0, 20), (522, 11, 19), iron, 0
            ).rotation_euler.z = angle
        for i in range(6):
            a = 503 - i * 69
            band(
                "Splayed vane",
                a,
                a,
                [(23, 18), (0, 43), (0, 47), (6, 47), (29, 21), (23, 18)],
                blade,
            )
            band("Hem", a, a, [(0, 47), (2, 49), (6, 49), (6, 47)], edge)
        block("Centre cap", (0, 0, 34), (85, 85, 32), enamel, 4)
        fastener(0, 0, 50)
    else:
        for i in range(-7, 8):
            block(
                "Angled blade", (0, i * 34, 30), (520, 4, 42), blade, 0
            ).rotation_euler.x = -0.72
        for x in [-131, 131]:
            block("Divider", (x, 0, 31), (8, 520, 38), enamel, 0)


for k, y in enumerate([374, -564, -149]):
    light(k)
    finish(-334, y, 0)
for right in [False, True]:
    vent(right)
    finish(640, 319 if right else -319, 0)
render("Ceiling", (0, 0, 0.023), (0.56, -2.35, 4.15))
