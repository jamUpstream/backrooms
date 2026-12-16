import bpy, math, sys
from math import sin, cos, pi, tau
from mathutils import Vector
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from bake import bake

names = {
    "TL-12": "Service phone",
    "FL-03": "Inspection light",
    "BT-09": "Alkaline battery",
    "AW-01": "Almond water",
    "CF-32": "Ceramic fuse",
}
codes = [c for c in names if c in sys.argv]
if len(codes) != 1:
    raise ValueError("Specify one model after -- from " + ", ".join(names))
code = codes[0]
phone = code == "TL-12"
pickup = code in {"BT-09", "AW-01", "CF-32"}
game = "game" in sys.argv
folder = Path(__file__).resolve().parents[2] / "output" / "models" / code
folder.mkdir(parents=True, exist_ok=True)
# Build in an isolated factory instance. Dimensions below are millimetres.
assert bpy.app.background
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = code + " | " + names[code]
s.unit_settings.system = "METRIC"
s.unit_settings.length_unit = "MILLIMETERS"


def group(name, parent):
    col = bpy.data.collections.new(name)
    parent.children.link(col)
    return col


model = group(code, s.collection)
studio = group("Studio   /   Lights and backdrop", s.collection)
barrel = group("01   Body" if pickup else "01   Shell" if phone else "01   Barrel and tail", model)
head = group("02   Metalwork" if pickup else "02   Receiver" if phone else "02   Head and bezel", model)
optics = group("03   Livery" if pickup else "03   Cord" if phone else "03   Lens and reflector", model)
controls = group("04   Controls and markings", model)


def material(name, col, metal=0, rough=0.4, grain=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*col, 1)
    m.metallic = metal
    m.roughness = rough
    n = m.node_tree.nodes
    link = m.node_tree.links.new
    b = n.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if grain:
        uv = n.new("ShaderNodeTexCoord")
        uv.location = (-930, 200)
        noise = n.new("ShaderNodeTexNoise")
        noise.location = (-700, 200)
        link(uv.outputs["Object"], noise.inputs["Vector"])
        noise.inputs["Scale"].default_value = grain
        noise.inputs["Detail"].default_value = 3
        bump = n.new("ShaderNodeBump")
        bump.location = (-275, -190)
        bump.inputs["Strength"].default_value = 0.29
        bump.inputs["Distance"].default_value = 0.000065
        link(noise.outputs["Fac"], bump.inputs["Height"])
        link(bump.outputs[0], b.inputs["Normal"])
        mix = n.new("ShaderNodeValToRGB")
        mix.location = (-425, 230)
        low, high = mix.color_ramp.elements
        low.position = 0.28
        high.position = 0.74
        low.color = (*[v * 0.55 for v in col], 1)
        high.color = (*[v * 1.28 for v in col], 1)
        link(noise.outputs["Fac"], mix.inputs[0])
        link(mix.outputs[0], b.inputs["Base Color"])
    return m


black = material("Oxide | joint", (0.008, 0.009, 0.01), 0.28, 0.46)
gun = material("Anodised graphite", (0.077, 0.086, 0.089), 0.74, 0.29, 1750)
edge = material("Burnished edge", (0.225, 0.236, 0.234), 0.88, 0.245, 2250)
silver = material("Turned aluminium", (0.53, 0.535, 0.49), 0.92, 0.26)
rubber = material("Charcoal elastomer", (0.022, 0.024, 0.023), 0.01, 0.57, 2350)
grip = material("Grip | raised tread", (0.038, 0.041, 0.036), 0.025, 0.49, 3000)
paint = material("Ochre | baked enamel", (0.79, 0.337, 0.016), 0.275, 0.355, 970)
label = material("Warm grey screen print", (0.75, 0.715, 0.6), 0.18, 0.4)
chrome = material("Vacuum silvered reflector", (0.84, 0.85, 0.83), 0.97, 0.075)
brass = material("Brass", (0.64, 0.32, 0.048), 0.7, 0.3)
diode = material("Amber phosphor", (1, 0.595, 0.083), 0.12, 0.21)
glass = material("Optical glass", (0.89, 0.97, 0.99), 0, 0.048)
bs = glass.node_tree.nodes.get("Principled BSDF")
bs.inputs["Transmission Weight"].default_value = 1
bs.inputs["IOR"].default_value = 1.46
root = bpy.data.objects.new(code + " | move assembly", None)
model.objects.link(root)
root.empty_display_type = "PLAIN_AXES"
root.empty_display_size = 0.015


def add(name, data, mat, coll):
    o = bpy.data.objects.new(name, data)
    coll.objects.link(o)
    if mat:
        data.materials.append(mat)
    if coll != studio:
        o.parent = root
    return o


def mesh(name, verts, faces, mat, coll):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(a * 0.001 for a in v) for v in verts], [], faces)
    data.update()
    return add(name, data, mat, coll)


def lathe(name, profile, mat, coll=head, N=96, flutes=0, delta=0, loop=True):
    if game:
        N = flutes * 3 if flutes else min(N, 32)
    v = []
    faces = []
    for x, r in profile:
        for j in range(N):
            a = tau * j / N
            t = r + (delta * max(0, cos(flutes * a)) if flutes else 0)
            v.append((x, t * sin(a), t * cos(a)))
    for i in range(len(profile) - int(not loop)):
        for j in range(N):
            k = (j + 1) % N
            u = i * N
            b = ((i + 1) % len(profile)) * N
            faces.append((u + j, b + j, b + k, u + k))
    ob = mesh(name, v, faces, mat, coll)
    for f in ob.data.polygons:
        f.use_smooth = True
    # Split normals only at tight corners of the turned profile.
    for e in ob.data.edges:
        i, k = [ix // N for ix in e.vertices]
        if i == k:
            a = Vector(profile[i]) - Vector(profile[i - 1])
            b = Vector(profile[(i + 1) % len(profile)]) - Vector(profile[i])
            e.use_edge_sharp = a.angle(b, 0) > 0.65
    return ob


def ring(name, start, end, r, mat, coll=head, b=0.38, inside=None, N=96, flutes=0, delta=0):
    inner = r - 2 if inside is None else inside
    return lathe(
        name,
        [(start, r - b), (start + b, r), (end - b, r), (end, r - b), (end, inner), (start, inner)],
        mat,
        coll,
        N,
        flutes,
        delta,
    )


def block(name, xyz, size, mat, c=controls, b=0.45, angle=0):
    x, y, z = [n * 0.5 for n in size]
    verts = [
        (-x, -y, -z),
        (x, -y, -z),
        (x, y, -z),
        (-x, y, -z),
        (-x, -y, z),
        (x, -y, z),
        (x, y, z),
        (-x, y, z),
    ]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = mesh(name, verts, faces, mat, c)
    ob.rotation_euler.x = angle
    ob.location = ob.rotation_euler.to_matrix() @ (Vector(xyz) * 0.001)
    if b:
        mod = ob.modifiers.new("Rolled edges", "BEVEL")
        mod.width = b * 0.001
        mod.segments = (2 if b >= 2 else 1) if game else 5
        mod.harden_normals = True
        ob.modifiers.new("Panel normals", "WEIGHTED_NORMAL")
    return ob


def text(name, word, x, y, z, size, mat, angle=0):
    font = bpy.data.curves.new(name, "FONT")
    if game:
        font.resolution_u = 2
    font.body = word
    font.align_x = "CENTER"
    font.align_y = "CENTER"
    font.size = size * 0.001
    font.space_character = 1.14
    font.offset = 0.000035
    ob = add(name, font, mat, controls)
    ob.rotation_euler.x = angle
    ob.location = ob.rotation_euler.to_matrix() @ (Vector((x, y, z)) * 0.001)
    return ob


if pickup:
    from pickups import build

    height = build(code, game, material, block, lathe, text, mesh, barrel, head, optics)
elif phone:
    red = material("Oxblood ABS", (0.39, 0.018, 0.012), 0.02, 0.28, 1530)
    rim = material("Bakelite lip", (0.12, 0.007, 0.004), 0.02, 0.34, 1200)
    cap = material("Polished receiver", (0.49, 0.024, 0.014), 0.01, 0.235, 910)
    ivory = material("Aged urea", (0.74, 0.63, 0.435), 0, 0.31, 2200)
    paper = material("Extension slip", (0.66, 0.55, 0.36), 0, 0.73, 530)

    # Round-cornered housing with a pitched dial panel.
    def shell(name, sections, mat, parent, slope=0):
        vertices = []
        faces = []
        steps = 5 if game else 12
        for z, w, d, r in sections:
            for q in range(4):
                for i in range(steps + 1):
                    a = (q + i / steps) * pi / 2
                    x = (w - r) * (1 if q in (0, 3) else -1) + r * cos(a)
                    y = (d - r) * (1 if q <= 1 else -1) + r * sin(a)
                    vertices.append((x, y, z + slope * y * min(1, max(0, (z - 24) / 22))))
        width = 4 * (steps + 1)
        for j in range(len(sections) - 1):
            for i in range(width):
                a = j * width + i
                b = j * width + (i + 1) % width
                faces.append((a, b, b + width, a + width))
        faces += [tuple(reversed(range(width))), tuple(range(len(vertices) - width, len(vertices)))]
        obj = mesh(name, vertices, faces, mat, parent)
        for f in obj.data.polygons:
            f.use_smooth = len(f.vertices) == 4

    for x in [-89, 89]:
        for y in [-73, 73]:
            block("Isolation foot", (x, y, 4), (30, 22, 8), rubber, barrel, 3)
    shell(
        "Plinth",
        [(6, 111, 98, 16), (11, 116, 101, 19), (17, 117, 102, 19), (19, 115, 101, 18)],
        rubber,
        barrel,
    )
    shell(
        "Lower case",
        [(16, 116, 102, 18), (19, 121, 106, 21), (26, 122, 107, 22), (28, 121, 106, 21)],
        rim,
        barrel,
    )
    shell("Mould join", [(27, 120, 105, 20), (30, 120, 105, 20)], black, barrel)
    shell(
        "Raked case",
        [
            (29, 121, 106, 21),
            (31, 122, 107, 22),
            (45, 120, 106, 21),
            (57, 117, 103, 20),
            (64, 114, 100, 18),
            (67, 110, 96, 16),
            (68, 106, 92, 14),
        ],
        red,
        barrel,
        0.20,
    )
    tilt = math.atan(0.2)

    def panel(name, x, y, z, w, d, h, mat, b=1):
        return block(name, (x, y, z), (w, d, h), mat, controls, b, tilt)

    panel("Dial rim", 0, -17, 66, 109, 122, 7, rim, 3)
    panel("Black escutcheon", 0, -17, 69, 103, 116, 4, black, 1.8)
    for i, key in enumerate("123456789*0#"):
        x = 31 * (i % 3 - 1)
        y = 21 - 25 * (i // 3)
        panel("Key well", x, y, 71, 29, 23, 2, gun)
        panel("Gasket", x, y, 72, 27, 21, 2, black)
        panel("Key " + key, x, y, 75, 24, 18, 10, ivory if i != 11 else paint, 3)
        text("Printed " + key, key, x, y, 80.07, 14, black, tilt)
    panel("Card recess", 78, -24, 66.6, 42, 79, 4, rim, 1.8)
    panel("Card edging", 78, -24, 68.7, 38, 75, 1.5, edge, 0.6)
    panel("Station card", 78, -24, 69.5, 34, 71, 0.4, paper, 0.12)
    text("Series", "TL-12", 78, 4, 69.8, 8, black, tilt)
    text("Station", "034", 78, -12, 69.8, 11, rim, tilt)
    for j in range(6):
        panel("Rule", 78, -4 - 9 * j, 69.81, 29, 0.55, 0.1, rim, 0)
    for j in range(8):
        panel("Ringer port", -78, -6 - j * 6, 66.8, 32 - abs(j - 3.5) * 2, 3.1, 2.3, rim, 1.1)
        panel("Port shadow", -78, -6 - j * 6, 67.8, 30 - abs(j - 3.5) * 2, 1.9, 0.6, black, 0.28)
    panel("Line lamp bezel", -78, 14, 67.3, 22, 12, 5, rim, 2)
    panel("Amber lens", -78, 14, 70.3, 16, 7, 4, diode, 1.9)
    for x in [-90, 90]:
        panel("Fastener", x, -76, 67.1, 6, 6, 1.8, edge, 0.84)
        panel("Slot", x, -76, 68.05, 4, 0.9, 0.2, black, 0)
    # A gently bowed grip flows into flared, stepped ear and mouth cups.
    for side in [-1, 1]:
        x = side * 93
        block("Cradle seat", (x, 61, 92), (46, 61, 39), red, barrel, 10)
        block("Rest pad", (x, 61, 112), (42, 50, 7), rubber, barrel, 3)
        for y in [41, 84]:
            block("Fork", (side * 54, y, 105), (15, 18, 58), red, barrel, 7)
        block("Hook switch", (side * 54, 62, 112), (12, 14, 72), black, barrel, 5)
        for name, shape, mat in [
            (
                "Transducer",
                [
                    (119, 32),
                    (123, 35),
                    (129, 35),
                    (148, 31),
                    (158, 29),
                    (166, 25),
                    (171, 19),
                    (173, 11),
                    (174, 0.2),
                    (119, 0.2),
                ],
                cap,
            ),
            ("Thread", [(121, 35), (124, 35.4), (125, 34), (125, 31), (121, 31)], rim),
            (
                "Lipped cap",
                [(114, 0.1), (114, 30), (116, 35), (118, 36), (122, 35.8), (123, 31), (120, 0.1)],
                red,
            ),
            ("Inset", [(113, 19), (113, 25), (114, 26), (115, 19)], rim),
        ]:
            cup = lathe(name, shape, mat, head)
            cup.rotation_euler.y = -pi / 2
            cup.location = (x * 0.001, 0.061, 0)
        for j in range(12):
            a = tau * j / 12
            block("Vent", (x + 14 * cos(a), 61 + 14 * sin(a), 114), (3, 3, 1.3), rim, head, 0.64)
    gripverts = []
    gripfaces = []
    N = 20 if game else 48
    M = 22 if game else 60
    for i in range(M + 1):
        t = 2 * i / M - 1
        for j in range(N):
            a = tau * j / N

            def oval(x):
                return math.copysign(abs(x) ** 0.71, x)

            gripverts.append(
                (
                    93 * t,
                    61 + (17 + 9 * t**4) * oval(sin(a)),
                    164 - 13 * t * t + (14 + 7 * t**4) * oval(cos(a)),
                )
            )
            if i < M:
                k = i * N + j
                b = i * N + (j + 1) % N
                gripfaces.append((k, k + N, b + N, b))
    handle = mesh("Curved grip", gripverts, gripfaces, cap, head)
    for face in handle.data.polygons:
        face.use_smooth = True
    # Flexible helix between two captive strain reliefs.
    for x, y, z, part in [(-119, 0, 34, barrel), (-120, 61, 151, head)]:
        for i in range(5):
            boot = ring("Boot", -5 - 3 * i, -1 - 3 * i, 8 - i, rubber, part, 0.65, 0.1, 16)
            boot.location = (x * 0.001, y * 0.001, z * 0.001)
    curve = bpy.data.curves.new("Coil", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = 0.0024
    curve.bevel_resolution = 1 if game else 3
    points = [(-134, 0, 34), (-143, 0, 34)]
    samples = 12 * (12 if game else 36)
    for i in range(samples + 1):
        t = i / samples
        a = tau * 12 * t
        points.append((-157 - 15 * sin(pi * t) + 9 * cos(a), 61 * t + 8 * sin(a), 41 + 103 * t))
    points.extend([(-143, 61, 151), (-134, 61, 151)])
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for p, v in zip(spline.points, points):
        p.co = (*[n * 0.001 for n in v], 1)
    add("Coiled lead", curve, rubber, optics)
else:
    # Hollow stepped barrel with a fluted service cap and inset tail pad
    lathe(
        "Aluminium casing",
        [
            (-178, 30),
            (-174, 36),
            (-149, 36),
            (-145, 33),
            (49, 33),
            (56, 35),
            (72, 44),
            (93, 50),
            (107, 50),
            (107, 29),
            (-178, 29),
        ],
        gun,
        barrel,
    )
    ring("Tail pad", -182, -176, 29, rubber, barrel, 1.3, 0.01)
    ring("Cap rim", -177, -173, 36.4, edge, barrel)
    ring("Cap | fluted lock", -173, -153, 36.4, gun, barrel, 0.8, 34, 192, 48, 1.3)
    for x in (-152, -146, -139, 39, 48):
        ring("Seal", x, x + 3, 36.2, black, barrel, 0.6, 32.6)
    ring("Witness line", -148, -146.5, 36.4, paint, barrel, 0.24, 32)
    ring("Grip shoulder", -143, -131, 35.5, gun, barrel, 0.8, 32)
    ring("Sleeve", -133, 40, 34.6, rubber, barrel, 1, 32)
    for i in range(5):
        x = -130 + i * 33.5
        ring(
            "Moulded rib section %02d" % (i + 1),
            x,
            x + 31.3,
            35.2,
            grip,
            barrel,
            0.65,
            33.6,
            192,
            32,
            1.35,
        )
    ring("Shoulder collar", 40, 49, 35.8, edge, barrel, 0.8, 32)
    # ID plate aligned to the grip, with recessed end pins
    ang = 1.18
    block("Recessed name plate", (-47, 0, 35.35), (101, 16, 3.6), black, b=1.5, angle=ang)
    block("Inset", (-47, 0, 37.17), (96, 13, 0.5), gun, b=0.22, angle=ang)
    text("Service number", "FL-03   /   INSPECTION", -47, 0, 37.44, 5.65, label, ang)
    for x in (-91, -3):
        block("Rivet", (x, 0, 37.47), (2.2, 2.2, 0.45), edge, b=0.22, angle=ang)
    # Head casting, stepped heat sink and safety colour
    lathe(
        "Head casting",
        [(71, 43), (84, 49), (97, 52), (150, 52), (152, 51), (152, 44), (105, 38), (71, 36)],
        gun,
    )
    for i in range(4):
        x = 82 + i * 7.2
        ring("Cooling fin %d" % (i + 1), x, x + 4.6, min(53.4, 50 + i * 1.55), gun, b=0.75, inside=46)
    ring("Back shoulder", 110, 115, 53, black)
    ring("Safety band", 115, 135, 53.2, paint, b=0.66)
    ring("Band trim", 135, 138, 53.4, black)
    ring("Bezel | fluted", 138, 152, 53.5, gun, b=0.85, N=240, flutes=60, delta=1.4)
    ring("Polished break", 152, 154, 54, silver, b=0.35, inside=45)
    lathe(
        "Front crown",
        [(154, 53), (155, 54), (158, 54), (161, 51.7), (161, 45.5), (159, 44.5), (154, 44.5)],
        gun,
    )
    ring("Front bright edge", 161, 161.2, 51.4, edge, b=0.08, inside=50.7)
    ring("O-ring", 155, 159.8, 45, rubber, optics, 0.4, 43.1)
    ring("Retaining ring", 156, 158.2, 43.4, silver, optics, 0.24, 42.4)
    for i in range(8):
        a = tau * i / 8
        fastener = ring("Bezel fastener", 160.8, 161.55, 1.84, silver, head, 0.16, 0.01, 20)
        fastener.location = (0, 0.048 * sin(a), 0.048 * cos(a))
        block("Slot", (161.56, 0, 48), (0.18, 0.54, 2.4), black, head, 0.06, -a)
    # A spun concave reflector with a recessed emitter and separate clear front element
    profile = [(155 - 43 * (1 - (r / 43) ** 2), r) for r in range(43, 7, -3 if game else -1)]
    lathe("Parabolic reflector", profile, chrome, optics, 128, loop=False)
    ring("Emitter well", 111, 115, 8.7, black, optics, 0.32, 0.01)
    ring("Emitter rim", 114.6, 116, 7.45, brass, optics, 0.3, 5.75)
    block("Ceramic emitter plate", (115.2, 0, 0), (1, 8, 8), label, optics, 0.28)
    block("Phosphor", (115.87, 0, 0), (0.55, 5.7, 5.7), diode, optics, 0.16)
    for j, r in enumerate([36, 38.4, 40.8]):
        px = 155 - 43 * (1 - (r / 43) ** 2)
        ring("Reflector trim", px, px + 0.7, r + 0.25, silver, optics, 0.14, r - 0.32)
    if not game:
        ring("Front element", 154.8, 155.95, 43, glass, optics, 0.25, 0.001, 128)
    # Thumb switch on the sloped shoulder
    a = 0.39
    block("Switch seat", (58, 0, 36), (37, 25, 9), black, b=3.7, angle=a)
    block("Switch surround", (58, 0, 40), (33, 21, 5), edge, b=2.45, angle=a)
    block("Switch channel", (58, 0, 42.1), (30, 18, 3.3), black, b=1.5, angle=a)
    block("Thumb slider", (61, 0, 44.3), (19, 15.5, 4), paint, b=1.9, angle=a)
    for x in range(55, 68, 3):
        block("Thumb tread", (x, 0, 46.3), (1.1, 11, 0.9), paint, b=0.43, angle=a)
    # Rest on both rims
    # Fit the lower tangent to the two actual support points.
    from math import atan

    slope = atan((53.1 - 37.7) / (97.15 + 172.2))
    root.rotation_euler.y = -slope
    root.location.z = (37.7 * cos(slope) + 172.2 * sin(slope)) * 0.001

if game:
    bake(code, model, root, head if phone else None, optics if phone else None)
else:
    floor = material("Studio | slate", (0.034, 0.039, 0.038), 0, 0.69, 570)
    bench = block(
        "Bench", (0, 0, -6), (18000, 18000, 12) if pickup else (3000, 3000, 12), floor, studio, 0
    )
    s.world = bpy.data.worlds.new("Studio world")
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.24, 0.26, 0.29, 1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.36
    center = Vector((-0.014, 0, 0.074)) if phone else Vector((0.016, 0, 0.048))

    if pickup:
        center = Vector((0, 0, height * 0.00050))

    def point(obj, loc, target=center):
        obj.location = loc
        obj.rotation_euler = (target - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    def soft(name, loc, power, width, height, tint):
        data = bpy.data.lights.new(name, "AREA")
        obj = add(name, data, None, studio)
        data.energy = power
        data.color = tint
        data.shape = "RECTANGLE"
        data.size = width
        data.size_y = height
        point(obj, loc)
        return obj

    soft("Overhead strip", (-0.16, -0.18, 0.41), 4.4, 0.46, 0.09, (1, 0.87, 0.7))
    soft("Cold rim", (0.11, 0.33, 0.25), 4.6, 0.36, 0.105, (0.65, 0.81, 1))
    soft("Front card", (0.43, -0.27, 0.16), 1.68, 0.115, 0.31, (1, 0.92, 0.8))
    soft("Warm end", (-0.39, 0.085, 0.18), 1.65, 0.12, 0.28, (1, 0.68, 0.33))
    camera = add("Inspection camera", bpy.data.cameras.new("Product lens"), None, studio)
    s.camera = camera
    camera.data.lens = 69
    camera.data.clip_start = 0.005
    point(camera, (0.35, -0.76, 0.56) if phone else (0.51, -0.48, 0.34))
    if pickup:

        def frame(scale):
            offset = Vector((0.34 if code == "BT-09" else 0.21, -1, 0.38 if code == "BT-09" else 0.34))
            point(camera, center + offset.normalized() * height * 0.001 * scale)

        frame(3.94)
    s.render.engine = "CYCLES"
    s.cycles.samples = 36
    s.cycles.preview_samples = 10
    s.cycles.use_preview_denoising = True
    s.cycles.use_denoising = True
    s.render.resolution_x = 1440
    s.render.resolution_y = 900
    s.render.resolution_percentage = 100
    s.render.image_settings.file_format = "PNG"
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.render.filepath = str(folder / (code + ".png"))
    bpy.context.view_layer.update()

    def viewport():
        for area in bpy.context.screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.clip_start = 0.001
                space.overlay.show_overlays = False
                space.shading.type = "RENDERED"
                space.shading.color_type = "MATERIAL"
                space.shading.light = "STUDIO"
                space.shading.show_cavity = True
                space.region_3d.view_location = center
                space.region_3d.view_distance = 0.55
                space.region_3d.view_rotation = camera.rotation_euler.to_quaternion()
                space.region_3d.view_perspective = "CAMERA"
                space.region_3d.view_camera_zoom = 30

    viewport()
    bpy.context.view_layer.objects.active = root
    root.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    if "test" not in sys.argv:
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / (code + ".blend")))
    if "test" in sys.argv:
        s.render.resolution_percentage = 55
        s.cycles.samples = 10
        s.render.filepath = str(folder / "review.png")
    bpy.ops.render.render(write_still=True)
    if code in {"BT-09", "AW-01"} and "test" not in sys.argv:
        # Match the bag thumbnail and large inspection pane to the actual model.
        bench.hide_render = True
        s.render.film_transparent = True
        s.render.resolution_x = s.render.resolution_y = 512
        s.render.image_settings.file_format = "WEBP"
        s.render.image_settings.color_mode = "RGBA"
        s.render.image_settings.quality = 95
        frame(2.43)
        s.render.filepath = str(Path(__file__).resolve().parents[2] / "src" / "ui" / (code + ".webp"))
        bpy.ops.render.render(write_still=True)
