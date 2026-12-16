"""Procedural furniture studio. All modelling dimensions in millimetres.
Run in a factory Blender background process, with -- game for the runtime bake.
"""

import bpy
import sys
from pathlib import Path
from math import sin, cos, pi, tau
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from bake import bake

assert bpy.app.background
game = "game" in sys.argv
review = "test" in sys.argv
folder = Path(__file__).resolve().parents[2] / "output" / "models"
folder.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = "Furniture | Lost property"
s.unit_settings.system = "METRIC"


def group(name):
    col = bpy.data.collections.new(name)
    s.collection.children.link(col)
    return col


def material(name, rgb, layer=5, metal=0, rough=0.48, tint=0, swatch=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m["layer"] = layer
    m["tint"] = tint
    m["swatch"] = swatch or rgb
    if game:
        return m
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    nodes = m.node_tree.nodes
    link = m.node_tree.links.new
    coord = nodes.new("ShaderNodeTexCoord")
    mul = nodes.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = (3, 42, 39) if layer == 13 else (1, 1, 1)
    link(coord.outputs["Object"], mul.inputs[0])
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 12 if layer == 13 else 480 if layer == 9 else 109
    noise.inputs["Detail"].default_value = 4
    link(mul.outputs[0], noise.inputs[0])
    ramp = nodes.new("ShaderNodeValToRGB")
    lo, hi = ramp.color_ramp.elements
    lo.position = 0.26
    hi.position = 0.74
    lo.color = (*[v * (0.43 if layer in (9, 13) else 0.68) for v in rgb], 1)
    hi.color = (*[v * 1.23 for v in rgb], 1)
    link(noise.outputs[0], ramp.inputs[0])
    link(ramp.outputs[0], bs.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.0009 if layer in (9, 13) else 0.00017
    link(noise.outputs[0], bump.inputs["Height"])
    link(bump.outputs[0], bs.inputs["Normal"])
    return m


iron = material("Oxidised steel", (0.054, 0.054, 0.052), 5, 0.66)
ink = material("Rubber", (0.017, 0.018, 0.016), 6)
nickel = material("Brushed nickel", (0.49, 0.47, 0.414), 5, 0.86, 0.235)
brass = material("Tarnished brass", (0.51, 0.29, 0.086), 5, 0.78, 0.318)
red = material("Oxblood lacquer", (0.463, 0.041, 0.016), 13, 0.08, 0.29)
edge = material("Worn cherry", (0.229, 0.018, 0.006), 13, 0.06, 0.46)
linen = material("Olive weave", (0.114, 0.165, 0.132), 9, 0, 0.82, 1, (1, 1, 1))
piping = material("Bound edge", (0.22, 0.23, 0.136), 9, 0, 0.69, 0.34)
kraft = material("Kraft", (0.497, 0.275, 0.106), 9, 0, 0.89, 0.86, (0.88, 0.86, 0.76))
kraft2 = material("Kraft folded", (0.368, 0.176, 0.058), 9, 0, 0.8, 0.76, (0.65, 0.61, 0.58))
paper = material("Freight docket", (0.796, 0.726, 0.528), 9)
tape = material("Gummed packing tape", (0.64, 0.4, 0.161), 6, 0, 0.28)
pine = material("Raw pine", (0.48, 0.265, 0.106), 13, 0, 0.7, 0.75, (0.89, 0.85, 0.80))
heart = material("Heartwood", (0.274, 0.13, 0.055), 13, 0, 0.75, 0.5, (0.52, 0.44, 0.39))
gold = material("Slatted softwood", (0.562, 0.334, 0.15), 13, 0.03, 0.58, 0.46, (1, 0.95, 0.86))
enamel = material("Slate enamel", (0.126, 0.181, 0.213), 5, 0.32, 0.364, 1, (1, 1, 1))
trim = material("Pressed lip", (0.073, 0.104, 0.12), 5, 0.29, 0.38, 0.82, (0.52, 0.49, 0.47))
inner = material("Phosphate", (0.041, 0.057, 0.061), 5, 0.29, 0.54)
rust = material("Bare edge", (0.236, 0.101, 0.043), 15, 0, 0.91)


def model(code, label):
    global col, root
    col = group(code + " | " + label)
    root = bpy.data.objects.new(code, None)
    root.empty_display_size = 0.06
    col.objects.link(root)


def finish(x, y, angle):
    if game:
        bake(root.name, col, root, None, None, furnishing=True)
    root.location = (x * 0.001, y * 0.001, 0)
    root.rotation_euler.z = angle


def obj(name, data, mat, p):
    o = bpy.data.objects.new(name, data)
    col.objects.link(o)
    o.parent = root
    o.location = Vector(p) * 0.001
    data.materials.append(mat)
    return o


def shape(name, v, f, mat, p=(0, 0, 0), b=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata([Vector(q) * 0.001 for q in v], [], f)
    data.update()
    o = obj(name, data, mat, p)
    if b:
        mod = o.modifiers.new("Rolled edge", "BEVEL")
        mod.width = b * 0.001
        mod.segments = (2 if b > 6 else 1) if game else 4
        mod.harden_normals = True
        o.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return o


def block(name, p, size, mat, b=1, angle=0):
    x, y, z = Vector(size) * 0.5
    v = [
        (-x, -y, -z),
        (x, -y, -z),
        (x, y, -z),
        (-x, y, -z),
        (-x, -y, z),
        (x, -y, z),
        (x, y, z),
        (-x, y, z),
    ]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = shape(name, v, f, mat, p, b)
    o.rotation_euler.y = angle
    return o


def rod(name, a, b, r, mat, n=12):
    d = Vector(b) - Vector(a)
    n = n if game else max(n, 32)
    v = [(r * cos(tau * i / n), r * sin(tau * i / n), z) for z in (0, d.length) for i in range(n)]
    f = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [
        tuple(reversed(range(n))),
        tuple(range(n, 2 * n)),
    ]
    o = shape(name, v, f, mat, a, 0 if game else min(r * 0.18, d.length * 0.24))
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    for face in o.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    for e in o.data.edges:
        e.use_edge_sharp = e.vertices[0] // n == e.vertices[1] // n
    return o


def bend(name, points, r, mat, closed=False):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r * 0.001
    c.bevel_resolution = 1 if game else 4
    c.resolution_u = 3 if game else 10
    c.use_fill_caps = True
    spline = c.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    spline.use_cyclic_u = closed
    for v, p in zip(spline.bezier_points, points):
        v.co = Vector(p) * 0.001
        v.handle_left_type = v.handle_right_type = "AUTO"
    # Long straight spans stay straight with a short tangent at each bend.
    for i, v in enumerate(spline.bezier_points):
        if i + 1 < len(points) or closed:
            w = spline.bezier_points[(i + 1) % len(points)]
            d = w.co - v.co
            if d.length > r * 0.005:
                v.handle_right_type = w.handle_left_type = "FREE"
                v.handle_right = v.co + d / 3
                w.handle_left = w.co - d / 3
    return obj(name, c, mat, (0, 0, 0))


def stamp(word, x, y, z, size, mat):
    c = bpy.data.curves.new(word, "FONT")
    c.body = word
    c.align_x = c.align_y = "CENTER"
    c.size = size * 0.001
    c.offset = 0.00016
    c.resolution_u = 2 if game else 8
    o = obj(word, c, mat, (x, y, z))
    o.rotation_euler.x = pi / 2
    return o


def bolt(x, y, z, r=5, mat=nickel):
    rod("Rivet", (x, y + 2, z), (x, y - 1.4, z), r, mat, 8)
    if not game:
        block("Slot", (x, y - 1.53, z), (1.42 * r, 0.44, 0.25 * r), iron, 0.1, 0.29)


# The separate ball rests at 301 mm. The seat has a continuous flat crown.
model("CH-01", "Nursery chair")
block("Bent seat", (0, 0, 281), (300, 288, 40), red, 13)
block("Seat moulding", (0, 0, 264), (293, 279, 12), edge, 5)
for side in [-1, 1]:
    for end in [-1, 1]:
        x = side * 125
        y = end * 119
        rod("Leg", (x, y, 8), (x, y, 261), 16, red)
        rod("Glide", (x, y, 0), (x, y, 18), 16.5, ink)
        for h in [24, 245]:
            rod("Ferrule", (x, y, h), (x, y, h + 8), 16.4, brass)
    rod("Back stile", (x, 119, 297), (x, 119, 583), 16, red)
    rod("End cap", (x, 119, 580), (x, 119, 591), 15.6, edge)
    rod("Stretcher", (x, -119, 125), (x, 119, 125), 9, edge)
    rod("Cross tie", (-125, 119 * side, 106), (125, 119 * side, 106), 8.5, red)
    block("Apron", (0, 112 * side, 237), (249, 19, 52), red, 4)
    for h in [239, 386, 541]:
        bolt(x, -134 if h == 239 else 101, h, 5, brass)
for h in (386, 541):
    block("Back slat", (0, 120, h), (280, 28, 62), red, 9)
    for delta in [-22, 22]:
        block("Routed reveal", (0, 105.6, h + delta), (215, 2, 2), edge, 0.74)
    for i in range(3):
        block("Scuff", (-78 + 19 * i, 105.7, h + 8 - i * 4), (13 + i * 4, 1, 1.8), heart, 0, -0.27)
finish(-1530, -280, -0.36)

model("CH-02", "Visitor chair")
for side in [-1, 1]:
    x = 203 * side
    bend(
        "Cantilever runner",
        [
            (x, 226, 20),
            (x, -161, 20),
            (x, -197, 28),
            (x, -214, 65),
            (x, -214, 341),
            (x, -204, 374),
            (x, -174, 394),
            (x, 168, 394),
            (x, 199, 410),
            (x, 209, 446),
            (x, 217, 739),
        ],
        15.5,
        nickel,
    )
    for y in [-166, 209]:
        block("Runner shoe", (x, y, 17), (40, 51, 34), ink, 7)
    rod("End plug", (x, 222, 20), (x, 238, 20), 16, ink)
    for h in [594, 722]:
        rod("Mount", (x, 209, h), (x, 253, h), 13, iron)
        rod("Cap screw", (x, 248, h), (x, 258, h), 9, nickel)
    rod("Cross rail", (-203, side * 130, 394), (203, side * 130, 394), 12, iron)
block("Undertray", (0, 0, 406), (482, 430, 35), iron, 13)
block("Seat cushion", (0, 0, 455), (492, 446, 106), linen, 42)
for z in (437, 474):
    bend(
        "Seat welt",
        [
            (-200, -221, z),
            (200, -221, z),
            (232, -210, z),
            (245, -174, z),
            (245, 174, z),
            (233, 208, z),
            (200, 221, z),
            (-200, 221, z),
            (-233, 208, z),
            (-245, 174, z),
            (-245, -174, z),
            (-232, -210, z),
        ],
        3.1,
        piping,
        True,
    )
for z in [722]:
    block("Back cushion", (0, 207, z), (490, 84, 361), linen, 36).rotation_euler.x = -0.053
    for y in [189, 225]:
        bend(
            "Back welt",
            [
                (-201, y - 8, 543),
                (201, y - 8, 543),
                (233, y - 7, 552),
                (244, y - 7, 583),
                (244, y + 7, 862),
                (232, y + 7, 892),
                (201, y + 8, 901),
                (-201, y + 8, 901),
                (-232, y + 7, 892),
                (-244, y + 7, 862),
                (-244, y - 7, 583),
                (-233, y - 7, 552),
            ],
            2.8,
            piping,
            True,
        )
for x in (-148, 0, 148):
    for z in [673, 797]:
        y = 165 + (z - 722) * 0.053
        rod("Tuft", (x, y + 4, z), (x, y - 2, z), 9, piping)
        rod("Covered button", (x, y, z), (x, y - 4, z), 6.3, linen)
finish(-1090, 104, -0.24)
# The carton and crate are scaled to each generated collision envelope.
model("BX-01", "Sealed carton")
block("Corrugated board", (0, 0, 173), (516, 420, 344), kraft, 5)
for side in [-1, 1]:
    block("Folded top flap", (side * 129, 0, 344), (256, 420, 4), kraft2, 1.2)
    block("Gummed edge", (side * 222, 0, 346), (45, 419, 1.2), tape, 0.32)
    block("Tape return", (0, side * 210.7, 280), (71, 1.8, 130), tape, 0.48)
    block("Tape return", (0, side * 210.7, 33), (71, 1.8, 64), tape, 0.48)
    block("Corner fold", (side * 249, -210.4, 172), (3, 1, 330), kraft2, 0)
    block("Carry cutout", (side * 258, 0, 269), (1.4, 142, 34), heart, 0.68)
    block("Carry flap", (side * 258.5, 0, 276), (1.8, 135, 21), kraft2, 0.79)
    for x in [-155, 155]:
        block("Binding", (x, 210.3, 180), (7, 1.4, 308), kraft2, 0)
block("Center seal", (0, 0, 346), (72, 423, 2), tape, 0.73)
block("Flap joint", (0, 0, 346.88), (3, 414, 0.24), heart, 0)
block("Consignment note", (-139, -210.97, 213), (154, 1.95, 115), paper, 0.78, -0.055)
stamp("STORE  04", -139, -212.24, 247, 17, ink)
for i in range(25):
    block(
        "Barcode",
        (-191 + i * 4.3, -212.24, 207),
        (1.3 + (i * 7 % 5) * 0.46, 0.26, 29 + (i % 3) * 3),
        ink,
        0,
    )
for i in range(2):
    block("Lot rule", (-145, -212.24, 175 + 6 * i), (96, 0.27, 1.9), iron, 0)
# Packing pictogram and stencil ink.
for side in [-1, 1]:
    x = 142 + side * 25
    block("This way up", (x, -210.44, 202), (8, 1.1, 49), ink, 0)
    for k in [-1, 1]:
        block("Arrow tip", (x + 9 * k, -210.5, 218), (7, 1.1, 29), ink, 0, -k * 0.75)
block("Base mark", (142, -210.4, 172), (93, 1, 7), ink, 0)
stamp("04", 139, -210.99, 99, 54, heart)
finish(-518, -404, 0.24)

model("BX-02", "Shipping crate")
block("Lining", (0, 0, 431), (1224, 1030, 744), ink, 6)
for j in range(8):
    x = (j - 3.5) * 153
    block("Lid board", (x, 0, 799), (151, 1060, 44), heart if j % 3 == 1 else pine, 3)
    for side in [-1, 1]:
        block("Board", (x, side * 524, 431), (151, 32, 740), pine if j % 3 else heart, 2)
for side in [-1, 1]:
    for j in range(7):
        block("End board", (side * 622, (j - 3) * 153, 431), (38, 151, 740), pine if j % 3 else heart, 2)
    for h in [85, 776]:
        block("Long batten", (0, side * 564, h), (1370, 52, 118), gold, 3)
        block("End batten", (side * 663, 0, h), (44, 1074, 118), gold, 3)
    for end in [-1, 1]:
        block("Upright", (side * 619, end * 563, 430), (131, 53, 574), gold, 3)
        for z in (74, 786):
            block("Corner strap", (side * 620, end * 582, z), (126, 8, 85), iron, 1)
            block("Bent return", (side * 679, end * 524, z), (8, 126, 85), iron, 1)
            for t in [-1, 1]:
                rod(
                    "Coach bolt",
                    (side * 620 + 35 * t, end * 579, z),
                    (side * 620 + 35 * t, end * 589, z),
                    10,
                    nickel,
                    6,
                )
    block("Diagonal", (0, side * 564, 430), (1182, 46, 99), pine, 3, -0.417 * side)
    block("End brace", (side * 660, 0, 430), (40, 1012, 98), gold, 3).rotation_euler.x = 0.48 * side
    block("Lid cleat", (0, side * 484, 837), (1338, 129, 46), gold, 3)
for x in [-556, 0, 556]:
    block("Runner", (x, 0, 33), (129, 1158, 66), heart, 3)
    for side in [-1, 1]:
        rod("Bolt", (x, side * 484, 852), (x, side * 484, 860), 10, iron, 8)
block("Stencil panel", (-312, -543, 320), (310, 6, 129), pine, 1)
stamp("B - 17", -312, -546.55, 320, 76, ink)
finish(486, 136, -0.11)

# Front faces -Y. The barrel axis is +202 mm, on the right as seen from the aisle.
# Shell, number, wear and fixed hinge parts regenerate per bank in the game.
model("LK-02", "Double louvre locker")


def steel(name, x, h, depth, w, height, thick, mat=enamel, b=1):
    return block(name, (x, -depth, h), (w, thick, height), mat, b)


for bottom, top in [(117.5, 214), (516, 1525), (1827, 1925)]:
    steel("Folded panel", 0, (bottom + top) / 2, 9, 398, top - bottom, 16, b=1.45)
for side in [-1, 1]:
    steel("Return", side * 190, 1021, -9, 14, 1806, 21, trim)
    steel("Pressed reveal", side * 176, 1021, 17.5, 4, 1736, 2.4, trim, 0.63)
    steel("Edge bead", side * 181, 1021, 17.2, 2.1, 1722, 1.5, enamel, 0.68)
for mid in [365, 1676]:
    for side in [-1, 1]:
        steel("Jamb", side * 160.5, mid, 9, 77, 302, 16)
        steel("Louvre stile", side * 131, mid, 24, 19, 310, 20, trim, 2)
        steel("Louvre rail", 0, mid + side * 160, 24, 283, 20, 20, trim, 2)
        steel("Folded seam", 0, mid + side * 172, 18, 289, 5, 5, enamel, 1.7)
        for end in [-1, 1]:
            bolt(111 * end, -34, mid + side * 160, 4.6, nickel)
    for j in range(8):
        h = mid + (j - 3.5) * 37
        # Sloping slats with folded noses. The middle slit is centred at eye height.
        steel("Vent", 0, h, 9, 246, 7, 31, inner, 0.86).rotation_euler.x = 0.39
        steel("Hem", 0, h - 5.65, 22, 246, 4, 5, trim, 1)
for h in (258, 985, 1783):
    steel("Hinge leaf", 181, h, 21.5, 41, 56, 9, iron, 1.4)
    rod("Hinge knuckle", (202, -23, h - 27), (202, -23, h + 27), 11, nickel)
    for k in [-1, 1]:
        bolt(175, -26, h + 16 * k, 4, brass)
steel("Latch surround", -105, 1016, 20, 98, 239, 10, nickel, 4.4)
steel("Recess", -105, 1036, 25, 82, 177, 7, ink, 3)
steel("Inset well", -105, 1036, 28, 70, 159, 4, iron, 1.4)
bend(
    "Pull",
    [
        (-105, -23, 971),
        (-105, -50, 971),
        (-105, -67, 987),
        (-105, -67, 1086),
        (-105, -50, 1101),
        (-105, -23, 1101),
    ],
    10,
    nickel,
)
rod("Key cylinder", (-105, -21, 924), (-105, -38, 924), 17, iron)
rod("Lock", (-105, -34, 924), (-105, -41, 924), 13, brass)
steel("Keyway", -105, 924, 41.5, 4, 16, 2, ink, 0.74)
steel("Catch", -105, 1016, -12, 59, 165, 28, iron)
steel("Latch bolt", -150, 1016, -19, 87, 22, 12, nickel)
steel("Number plate", 0, 1413, 21, 162, 84, 9, iron, 2)
steel("Card", 0, 1413, 26, 144, 64, 4, paper, 1)
if not game:
    stamp("17", 0, -28.3, 1413, 59, ink)
    for side in (-1, 1):
        bolt(62 * side, -28, 1413, 3, iron)
        steel("Side", side * 210, 1012, -235, 19, 1950, 470, trim)
        steel("Face flange", side * 209, 1010, 2, 20, 1890, 18, enamel)
    steel("Back", 0, 1030, -461, 440, 1940, 18, inner)
    steel("Base", 0, 47, -235, 409, 94, 423, iron)
    steel("Sill", 0, 102, -235, 440, 22, 490, enamel)
    steel("Head", 0, 1970, -235, 440, 60, 494, enamel)
    steel("Head reveal", 0, 1932, -9, 423, 20, 14, iron)
    steel("Shelf", 0, 1880, -235, 420, 15, 450, inner)
    for h in (258, 985, 1783):
        rod("Barrel", (202, -23, h - 51), (202, -23, h + 51), 9.5, iron)
        steel("Anchor", 210, h, 14, 18, 93, 15, inner)
    for i in range(19):
        steel(
            "Oxidation",
            (i * 73 % 354) - 177,
            133 + (i * 17 % 45),
            17.7,
            6 + i % 5 * 4,
            2 + i % 4,
            2,
            rust,
            0.56,
        )
finish(1585, -189, 0.34)

if not game:
    col = group("Studio")
    root = None
    block("Floor", (0, 0, -20), (180000, 180000, 40), material("Charcoal", (0.047, 0.055, 0.055)), 0)
    s.world = bpy.data.worlds.new("Studio lighting")
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.22, 0.27, 0.33, 1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.4
    target = Vector((0.027, 0, 0.912))

    def point(o, coords):
        o.location = coords
        o.rotation_euler = (target - o.location).to_track_quat("-Z", "Y").to_euler()
        col.objects.link(o)

    def light(name, loc, energy, width, height, rgb):
        lamp = bpy.data.lights.new(name, "AREA")
        lamp.energy = energy
        lamp.shape = "RECTANGLE"
        lamp.size = width
        lamp.size_y = height
        lamp.color = rgb
        point(bpy.data.objects.new(name, lamp), loc)

    light("Softbox", (-2.5, -3, 3.9), 450, 3.2, 1.92, (1, 0.88, 0.71))
    light("Strip", (1.4, 2.1, 3.2), 622, 3.45, 0.65, (0.66, 0.83, 1))
    light("Panel", (3.2, -2.4, 2.2), 237, 0.68, 2.3, (1, 0.9, 0.82))
    light("Edge", (-3.8, 1.1, 2.1), 264, 1.4, 2, (1, 0.78, 0.53))
    camera = s.camera = bpy.data.objects.new("Product camera", bpy.data.cameras.new("Lens"))
    camera.data.lens = 63
    point(camera, (0.18, -7.35, 3.11))
    s.render.engine = "CYCLES"
    s.cycles.samples = 6 if review else 26
    s.cycles.preview_samples = 8
    s.cycles.use_preview_denoising = s.cycles.use_denoising = True
    s.render.resolution_x = 1800
    s.render.resolution_y = 1100
    s.render.resolution_percentage = 55 if review else 100
    s.view_settings.look = "AgX - Medium High Contrast"
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            sp = area.spaces.active
            sp.clip_start = 0.002
            sp.overlay.show_overlays = False
            sp.shading.type = "RENDERED"
            sp.region_3d.view_location = target
            sp.region_3d.view_distance = 4
            sp.region_3d.view_rotation = camera.rotation_euler.to_quaternion()
            sp.region_3d.view_perspective = "CAMERA"
            sp.region_3d.view_camera_zoom = 23
    s.render.filepath = str(folder / ("Furniture-test.png" if review else "Furniture.png"))
    if not review:
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / "Furniture.blend"))
    bpy.ops.render.render(write_still=True)
