"""Pool Rooms swim passage. Millimetres, bed at Z=0, entrance toward -Y."""

import sys
from math import cos, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import block, brass, finish, game, ink, iron, lathe, material, model, nickel, render, rod, s, shape

s.name = "Pool Rooms | Submerged service passage"
enamel = material("Sea green enamel", (0.084, 0.217, 0.20), 5, 0.44, 0.37)
edge = material("Worn zinc", (0.39, 0.465, 0.426), 5, 0.75, 0.32)
oxide = material("Bronze patina", (0.085, 0.148, 0.128), 5, 0.5, 0.52)
white = material("Aged ivory", (0.704, 0.646, 0.443), 6, 0, 0.43)
rescue = material("Ochre enamel", (0.682, 0.306, 0.053), 5, 0.33, 0.38)


def extrusion(name, section, y0, y1, mat, bevel=0):
    # Section is counterclockwise in the X-Z plane.
    n = len(section)
    verts = [(x, y, z) for y in (y0, y1) for x, z in section]
    faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, i + n, j + n, j))
    shape(name, verts, faces, mat, b=bevel)


def crown(half, base, rise):
    # Fold down the outer edges, leaving a broad flat seat for access lids.
    side = [(half, base), (half, 86 + rise), (half - 42, 135 + rise),
            (half - 236, 172 + rise), (620, 188 + rise)]
    return side + [(-x, z) for x, z in reversed(side)]


model("DT-58", "Pressed tunnel canopy")
extrusion("Inner shell", crown(1342, 0, -22), -2885, 2885, oxide, 6)
for y0, y1 in [(-2880, -1100), (-1100, 1100), (1100, 2880)]:
    extrusion("Crown panel", crown(1348, 24, 0), y0 + 4, y1 - 4, enamel, 5)
for y in (-2872, -1100, 1100, 2872):
    extrusion("Rolled seam", crown(1360, 4, 12), y - 28, y + 28, edge, 4)
    for x in (-1100, -490, 490, 1100):
        z = 200 if abs(x) < 600 else 184
        rod("Seam nut", (x, y, z - 4), (x, y, z + 11), 16, iron, 6)
for side in (-1, 1):
    y = side * 2810
    extrusion("Porcelain lip", crown(1352, 17, 3), y - 28, y + 28, white)
    block("Longitudinal channel", (side * 847, 0, 188), (80, 5570, 35), edge, 6)
    block("Return", (side * 847, 0, 205), (47, 5560, 6), oxide, 2)
    y = side * 1840
    lathe("Flanged inspection port", 0, y,
          [(405, 182), (405, 200), (395, 210), (338, 210), (332, 191)], edge, 36)
    rod("Seal", (0, y, 186), (0, y, 213), 338, ink, 36)
    rod("Cover", (0, y, 211), (0, y, 226), 325, oxide, 36)
    for i in range(8):
        a = tau * (i + 0.5) / 8
        x, v = 365 * cos(a), y + 365 * sin(a)
        rod("Dog", (x, v, 208), (x, v, 226), 19, brass, 6)
    for x in (-160, 160):
        block("Handle lug", (x, y, 231), (35, 50, 27), iron, 4)
    rod("Lift bar", (-170, y, 241), (170, y, 241), 9, nickel, 12)
for y in (-2900, 2900):
    for x in (-1030, 1030):
        block("End reflector", (x, y * 0.9995, 70), (354, 6, 62), rescue, 1)
finish(0, 0, 0, 2120)

# One frame instance at each of the four original support stations.
for station in [-2740] if game else [-2740, -1100, 1100, 2740]:
    model("DF-27", "Gusseted support frame")
    for side in (-1, 1):
        x = side * 1300
        block("Web", (x, 0, 1060), (32, 174, 2104), oxide, 5)
        for sign in (-1, 1):
            block("Flange", (x, sign * 88, 1060), (120, 24, 2106), enamel, 5)
            block("Porcelain band", (x, sign * 100, 1450), (114, 3, 96), white, 1)
            block("Stripe", (x, sign * 100, 1360), (114, 3, 28), rescue, 1)
            knee = [(side * u, h) for u, h in [(1080, 2100), (1260, 1850), (1260, 2100)]]
            extrusion("Knee", knee[::side], sign * 76 - 6, sign * 76 + 6, edge, 4)
        for z in (16, 2104):
            block("Bearing plate", (x, 0, z), (204, 286, 32), edge, 6)
            for u in (-75, 75):
                for v in (-114, 114):
                    rod("Anchor", (x + u, v, z - 30 if z > 100 else z),
                        (x + u, v, z if z > 100 else z + 30), 16, iron, 6)
        for z in (206, 1918):
            block("Stiffener", (x, 0, z), (112, 162, 15), edge, 2)
    finish(0, station, 0)

# A hollow octagonal skirt around the existing trapped air surface.
model("AB-20", "Diving bell")
def rim(name, inner, outer, z0, z1, mat):
    vertices, faces = [], []
    for h, radius in [(z0, outer), (z1, outer), (z1, inner), (z0, inner)]:
        t = radius - 92
        for x, y in [(radius, -t), (radius, t), (t, radius), (-t, radius),
                     (-radius, t), (-radius, -t), (-t, -radius), (t, -radius)]:
            vertices.append((x, y, h))
    for j in range(4):
        a, b = j * 8, ((j + 1) % 4) * 8
        for i in range(8):
            k = (i + 1) % 8
            faces.append((a + i, a + k, b + k, b + i))
    shape(name, vertices, faces, mat, b=4)


rim("Inner lining", 880, 961, 14, 666, enamel)
rim("Gasket", 875, 990, 0, 29, ink)
rim("Rolled opening", 874, 1000, 24, 82, brass)
rim("Band", 877, 966, 118, 154, white)
rim("Mounting collar", 862, 1000, 612, 680, edge)
for sign in (-1, 1):
    for t in (-735, 0, 735):
        block("Vertical rib", (sign * 973, t, 350), (35, 36, 542), edge, 5)
        block("Vertical rib", (t, sign * 973, 350), (36, 35, 542), edge, 5)
    for t in range(-750, 751, 250):
        for x, y in ((t, 934 * sign), (934 * sign, t)):
            rod("Lip bolt", (x, y, 20), (x, y, 29), 14, nickel, 6)
    block("Lamp lip", (0, sign * 112, 644), (704, 31, 72), brass, 5)
    block("Lamp end", (sign * 334, 0, 644), (38, 208, 72), brass, 5)
finish(0, 0, 0, 1440)

# The game supplies the live diffusers. Leave the light wells open.
for x in [-1000] if game else [-1000, 1000]:
    for y in [-2440] if game else [-2440, -1260, -80, 1100, 2280]:
        model("DL-44", "Flush guidance lamp")
        block("Cast housing", (0, 0, 15), (156, 462, 30), iron, 6)
        for sign in (-1, 1):
            block("Lip", (sign * 62, 0, 43), (23, 422, 64), edge, 5)
            block("Gland", (0, sign * 213, 46), (135, 29, 56), oxide, 5)
        for t in (-130, 0, 130):
            rod("Guard", (-66, t, 77), (66, t, 77), 5, nickel, 8)
        finish(x, y, 0)

if not game:
    model("Preview", "Diffusers")
    glass = material("Opal glass", (0.25, 0.93, 0.79), 6)
    shader = glass.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Emission Color"].default_value = (0.12, 0.93, 0.68, 1)
    shader.inputs["Emission Strength"].default_value = 2.5
    for x in (-1000, 1000):
        for y in (-2440, -1260, -80, 1100, 2280):
            block("Lens", (x, y, 48), (102, 400, 50), glass, 5)
    block("Dome light", (0, 0, 2078), (630, 190, 38), white)
    finish(0, 0, 0)

render("Diveway", (0, 0, 1.18), (6.9, -12.4, 6.8))
