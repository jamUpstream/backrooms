"""Soft play equipment. Millimetres, positive Z up, slide exits toward -Y."""
import sys
from pathlib import Path
from math import pi, tau, cos, sin

sys.path.insert(0, str(Path(__file__).parent))
from workshop import block, finish, game, ink, iron, lathe, material, model, nickel, render, rod, s, shape

s.name = "Last session | Indoor play equipment"
teal = (0.04, 0.27, 0.26)
cherry = (0.51, 0.065, 0.032)
honey = (0.88, 0.45, 0.043)
cream = material("Aged tape", (0.72, 0.61, 0.39), 6)
red = material("Brick polyester", cherry, 6)
gold = material("Ochre PVC", honey, 6)


def tint(name, rgb, value=0.91, weight=1):
    # Preview colour in Blender, seeded base colour and relative wear in game.
    return material(name, rgb, 6, rough=0.39, tint=weight, swatch=(value,) * 3)


def smooth(o):
    for face in o.data.polygons:
        face.use_smooth = True
    return o


def ease(u):
    u = min(1, max(0, u))
    return u * u * (3 - 2 * u)


def bed(t):
    return 1340 * (1 - 0.874 * ease((t - 0.035) / 0.86))


model("PL-29", "Twin skin chute")
shell = tint("Petrol blue plastic", teal)
scuff = tint("Polished bed", (0.075, 0.315, 0.29), 0.87, 0.93)
crease = tint("Return lip", (0.021, 0.12, 0.13), 0.34)
# The contact centre and underside follow slideBed and slideThickness.
# Vary the section through the run. The side walls roll out into a low
# rounded fan at the foot. A recessed stripe follows the mould split.
side = [(0, 0), (265, 0), (376, 7), (419, 17), (453, 45), (469, 87),
        (477, 174), (485, 213), (500, 235), (525, 246), (552, 246),
        (580, 235), (598, 211), (604, 184), (605, 143), (598, 135),
        (598, 108), (606, 101), (608, 35), (601, -19), (583, -57),
        (555, -84), (520, -99), (469, -105.86), (0, -105.86)]
section = side + [(-x, z) for x, z in reversed(side[1:-1])]
n = len(section)
steps = 48 if game else 96
verts, faces = [], []
for i in range(steps + 1):
    t = i / steps
    out = ease((t - 0.74) / 0.26)
    for x, z in section:
        width = 1 - 0.088 * sin(pi * t)**2
        height = z * (1 - out * 0.72) if z > 0 else z
        y = 1450 - 2900 * t + 72 * (abs(x) / 608)**6 * out
        verts.append((x * width, y, bed(t) + height - 17.42 * ease((t - 0.976) / 0.024)))
    if i:
        for j in range(n):
            a, b = (i - 1) * n + j, (i - 1) * n + (j + 1) % n
            faces.append((a, a + n, b + n, b))
# Close each end along the U-shaped perimeter, leaving the bed open.
faces.append(tuple(range(n)))
faces.append(tuple(reversed(range(steps * n, (steps + 1) * n))))
chute = shape("Moulding", verts, faces, shell)
# The compact baker reads a single material per object. Use vertex paint
# for the recessed waist and rubbed edges without splitting the normals.
patina = chute.data.color_attributes.new(name="Patina", type="FLOAT_COLOR", domain="POINT")
for j, p in enumerate(chute.data.polygons):
    p.use_smooth = j < n * steps
for i, v in enumerate(verts):
    j = min(i % n, n - i % n)
    mat = crease if j in (15, 16) or j >= 20 else scuff if j <= 2 else shell
    c = mat["swatch"] if game else mat.diffuse_color[:3]
    patina.data[i].color = (*c, 1)
if not game:
    for m in (crease, scuff):
        chute.data.materials.append(m)
    for i, p in enumerate(chute.data.polygons):
        j = min(i % n, n - 1 - i % n)
        if p.use_smooth:
            p.material_index = 1 if j == 15 or j >= 20 else 2 if j < 2 else 0
finish(-610, -1450, 0)


# Each cylindrical panel has a real, returned oval opening. Map concentric
# rings to the curved wall, ending on shared radial and axial boundaries.
model("PL-91", "Crawl tube")
tube = tint("Faded red polyethylene", cherry, 0.94, 0.98)
edge = tint("Burnished opening", (0.71, 0.131, 0.069), 0.9, 0.84)
inside = tint("Shaded lining", (0.25, 0.026, 0.014), 0.52)
for sector in range(8):
    verts, faces = [], []
    count = 24 if game else 48
    # Leave an unbroken crawling surface beneath the side windows.
    if sector in (3, 4, 5):
        for r, mat in [(455, tube), (411, inside)]:
            arc, quads = [], []
            for i in range(-count // 8, count // 8 + 1):
                a = i * tau / count
                theta = sector * pi / 4 + pi / 8 * sin(a) / cos(a)
                j = len(arc)
                arc.extend([(r * sin(theta), y, r * cos(theta)) for y in (400, -400)])
                if j:
                    face = (j - 2, j - 1, j + 1, j)
                    quads.append(face if r == 455 else tuple(reversed(face)))
            smooth(shape("Bed", arc, quads, mat))
        continue
    for radius, height, outer in [(455, 0, True), (455, 123, False), (450, 109, False),
                                  (439, 101, False), (425, 101, False), (411, 112, False),
                                  (411, 0, True)]:
        for i in range(count):
            a = i * tau / count
            x, y = cos(a), sin(a)
            if outer:
                m = max(abs(x), abs(y))
                theta, axial = x / m * pi / 8, y / m * 400
            else:
                theta, axial = x * height / 455, y * height * 1.39
            theta += sector * pi / 4
            verts.append((radius * sin(theta), -axial, radius * cos(theta)))
    for j, mat in enumerate([tube, edge, inside]):
        first, last = [(0, 1), (1, 5), (5, 6)][j]
        faces = []
        for layer in range(last - first):
            for i in range(count):
                a = layer * count + i
                b = layer * count + (i + 1) % count
                faces.append((a, a + count, b + count, b))
        # From outer boundary towards the opening: radial-in x tangent
        # is clockwise in (angle, axial), so the exterior faces out.
        smooth(shape("Port", verts[first * count:(last + 1) * count], faces, mat))
finish(600, 480, pi / 2, 1850)

model("PL-99", "Bolted sleeve")
rubber = tint("Seal", (0.094, 0.058, 0.038), 0.66)
# Close the shell at every joint, keeping an open bore.
def sleeve(points, mat):
    o = lathe("Flange", 0, 0, points, mat, 48)
    o.rotation_euler.x = pi / 2


sleeve([(405, -38), (414, -42), (471, -42), (491, -34), (494, -23),
        (494, 23), (491, 34), (471, 42), (414, 42), (405, 38), (405, -38)], rubber)
sleeve([(492, -14), (496, -11), (496, 11), (492, 14)], iron)
for i in range(12):
    a = i * tau / 12
    def at(r):
        return (r * sin(a), 0, r * cos(a))
    rod("Washer", at(493), at(499), 16, iron, 10)
    rod("Cap screw", at(498), at(506), 11, nickel, 6)
finish(200, 480, pi / 2, 1850)

model("PL-18", "Padded upright")
block("Anchor plate", (0, 0, 14), (198, 198, 28), iron, 6)
for x in (-76, 76):
    for y in (-76, 76):
        rod("Stud", (x, y, 26), (x, y, 38), 12, nickel, 6)
lathe("Cover", 0, 0, [(85, 27), (86, 48), (72, 67), (72, 128), (68, 143), (59, 148)], ink, 16)
lathe("Foam", 0, 0, [(62, 123), (67, 152), (69, 380), (68, 1220), (69, 1710),
                      (67, 1880), (61, 1970)], gold, 20)
block("Welded flap", (0, -67, 1022), (16, 7, 1760), gold, 2)
lathe("Cap", 0, 0, [(66, 1880), (74, 1886), (74, 1969), (70, 1987),
                    (59, 1996), (1, 2000)], red, 20)
for z in (360, 1580):
    lathe("Tie", 0, 0, [(67, z), (71, z + 2), (71, z + 24), (67, z + 26)], red, 16)
    lathe("Tape", 0, 0, [(68, z + 33), (70, z + 34), (70, z + 43), (68, z + 44)], cream, 16)
finish(-1280, 0, 0)


# Wrap the foam in a slightly compressed vinyl skin. The light welt runs
# continuously around every corner and the top rolls over a stitched seam.
def pad(code, w, d, h, color, placement, pit=False):
    model(code, "Bolster" if pit else "Landing cushion")
    vinyl = tint("Vinyl", color, 0.93, 0.97)
    piping = tint("Worn piping", (0.54, 0.28, 0.105), 0.91, 0.54)
    shadow = tint("Fold", (0.18, 0.045, 0.022), 0.35)
    loops = [(0, 27), (0.035, 12), (0.11, 4), (0.19, 3), (0.23, 6),
             (0.64, 4), (0.75, 8), (0.765, 2), (0.80, 0), (0.826, 3),
             (0.84, 7), (0.925, 13), (0.986, 31), (1, 57)]
    verts, faces = [], []
    m = 4 if game else 9
    n = m * 4
    for t, inset in loops:
        for corner in range(4):
            cx = (w / 2 - 68) * (1 if corner in (0, 3) else -1)
            cy = (d / 2 - 68) * (1 if corner in (0, 1) else -1)
            for j in range(m):
                a = (corner + j / (m - 1)) * pi / 2
                radius = 68 - inset
                verts.append((cx + radius * cos(a), cy + radius * sin(a), h * t))
    for start, stop, mat in [(0, 3, vinyl), (3, 4, shadow), (4, 6, vinyl),
                             (6, 7, shadow), (7, 10, piping), (10, 13, vinyl)]:
        faces = []
        for j in range(stop - start):
            for i in range(n):
                a, b = j * n + i, j * n + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        if start == 0:
            faces.append(tuple(reversed(range(n))))
        if stop == 13:
            faces.append(tuple(range(j * n + n, j * n + 2 * n)))
        smooth(shape("Cover", verts[start * n:(stop + 1) * n], faces, mat))
    if pit:
        # The straps face out, leaving a smooth inner wall against the balls.
        for x in (-w * 0.375, w * 0.375):
            block("Strap", (x, -d / 2 + 4, 195), (57, 12, 208), shadow, 5)
            block("Webbing", (x, -d / 2 - 4, 211), (43, 8, 139), piping, 3)
    finish(*placement)


pad("PL-13", 1310, 790, 63, cherry, (-610, -2661, 0, 0))
pad("PL-52", 1250, 290, 520, teal, (990, -1840, pi / 2), True)
if not game:
    model("Studio", "Mounts")
    sleeve([(405, -38), (414, -42), (471, -42), (494, -23),
            (494, 23), (471, 42), (414, 42), (405, 38), (405, -38)], rubber)
    finish(1000, 480, pi / 2, 1850)
    model("Stand", "Supports")
    block("Landing", (-610, 360, 670), (1470, 720, 1340), red, 29)
    for t in (0.28, 0.54):
        y = -2900 * t
        h = bed(t) - 106
        block("Saddle", (-610, y, h - 12), (860, 61, 52), iron, 4)
        for x in (-954, -266):
            rod("Leg", (x, y, 0), (x, y, h), 36, iron, 12)
    block("Base", (600, 480, 662), (1000, 1120, 1324), gold, 38)
    for y in (240, 720):
        block("Cradle", (600, y, 1380), (790, 182, 130), red, 20)
    finish(0, 0, 0)
render("Playground", (0, -1.04, 1.03), (3.65, -10.7, 4.42))
