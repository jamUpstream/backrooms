"""Studio and runtime mesh tools. Model coordinates are in millimetres."""

import bpy
import sys
from pathlib import Path
from math import sin, cos, pi, tau
from mathutils import Vector

from bake import bake

assert bpy.app.background
game = "game" in sys.argv
review = "test" in sys.argv
folder = Path(__file__).resolve().parents[2] / "output" / "models"
folder.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.unit_settings.system = "METRIC"


def group(name):
    col = bpy.data.collections.new(name)
    s.collection.children.link(col)
    return col


def material(name, rgb, layer=5, metal=0, rough=0.48, tint=0, swatch=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.roughness = rough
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


def model(code, label):
    global col, root
    col = group(code + " | " + label)
    root = bpy.data.objects.new(code, None)
    root.empty_display_size = 0.06
    col.objects.link(root)


def finish(x, y, angle, z=0, *, instrument=False):
    if game:
        bake(root.name, col, root, None, None, furnishing=True, instrument=instrument)
    root.location = (x * 0.001, y * 0.001, z * 0.001)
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


def lathe(name, x, y, section, mat, n=24):
    # Open profiles let neighbouring sections share a ring at a colour change.
    n = n if game else 64
    v = [(r * cos(i * tau / n), r * sin(i * tau / n), z) for r, z in section for i in range(n)]
    f = []
    for j in range(len(section) - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    o = shape(name, v, f, mat, (x, y, 0))
    for p in o.data.polygons:
        p.use_smooth = True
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


def render(name, center=(0.027, 0, 0.912), eye=(0.18, -7.35, 3.11)):
    global col, root
    if game:
        return
    col = group("Studio")
    root = None
    block("Floor", (0, 0, -20), (180000, 180000, 40), material("Charcoal", (0.047, 0.055, 0.055)), 0)
    s.world = bpy.data.worlds.new("Studio lighting")
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.22, 0.27, 0.33, 1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.4
    target = Vector(center)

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
    point(camera, eye)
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
    s.render.filepath = str(folder / (name + ("-test.png" if review else ".png")))
    if not review:
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / (name + ".blend")))
    bpy.ops.render.render(write_still=True)
