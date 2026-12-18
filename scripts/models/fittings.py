"""Waiting room glazing and garage electrical fittings, in millimetres.
Local +Z faces the viewer in game coordinates. Ceiling mounts start at Y=0.
"""

from pathlib import Path
import sys
from math import exp

sys.path.insert(0, str(Path(__file__).parent))
from fitout import (
    bar,
    disc,
    game,
    ink,
    iron,
    material,
    model,
    p,
    pole,
    pos,
    render,
    shape,
    zinc,
)
import workshop
from workshop import bend
import bpy


def finish(x, y, yaw, height):
    # Unwrap the evaluated fittings as a set. The game uses its own
    # metre-scale projection, while the studio mesh retains this atlas.
    bpy.ops.object.select_all(action="DESELECT")
    for obj in workshop.col.objects:
        if obj.type in {"MESH", "CURVE"}:
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.000001)
    bpy.ops.uv.smart_project(island_margin=0.002)
    bpy.ops.object.mode_set(mode="OBJECT")
    workshop.finish(x, y, yaw, height)


alloy = material("Satin aluminium", (0.32, 0.33, 0.3), 5, 0.66, 0.38)
oxide = material("Oxidised channel", (0.134, 0.147, 0.13), 5, 0.42)
seal = material("Faded rubber seal", (0.038, 0.039, 0.033), 6, rough=0.86)
glass = material("Silvered smoke glass", (0.172, 0.252, 0.264), 16, 0.48, 0.18)
porcelain = material("Ivory thermoset", (0.53, 0.451, 0.32), 6, rough=0.39)
flex = material("Cable jacket", (0.024, 0.022, 0.018), 6, rough=0.69)
enamel = material("Weathered conduit grey", (0.234, 0.254, 0.23), 5, 0.31, 0.56)
safety = material("Faded yellow", (0.52, 0.285, 0.039), 6, rough=0.76)


def screw(x, y, z, r=3.6):
    disc(x, y, z - 0.45, r, 1.9, zinc, 8)
    p(x, y, z + 1.45, 1.36 * r, 0.34 * r, 0.22, ink, name="Slot").rotation_euler.y = (
        x + y
    ) % 2


def lead(name, points, radius):
    # Leave the free spans on smooth tangents. The workshop's pipe tool
    # normally straightens long runs between elbows.
    o = bend(name, [pos(*point) for point in points], radius, flex)
    for point in o.data.splines[0].bezier_points:
        point.handle_left_type = point.handle_right_type = "AUTO"
    o.data.resolution_u = 4 if game else 12
    return o


def pane():
    # Dark deposits collect under the gasket. The reflector in silver.ts
    # sits 3.5 mm in front of this glass, inside the raised lip.
    xs = [-339, -336, -327, -292, -168, 0, 168, 292, 327, 336, 339]
    ys = [-704, -700, -691, -667, -582, -420, 0, 470, 663, 692, 700, 704]
    verts = [pos(x, y, 82) for y in ys for x in xs]
    n = len(xs)
    faces = []
    for j in range(len(ys) - 1):
        for i in range(n - 1):
            a = i + n * j
            faces.append((a, a + 1, a + n + 1, a + n))
    # Add an inset rear pane and closed return all the way around.
    rim = [
        *range(n),
        *range(2 * n - 1, len(verts), n),
        *range(len(verts) - 2, len(verts) - n - 1, -1),
        *range(len(verts) - 2 * n, 0, -n),
    ]
    start = len(verts)
    for j, a in enumerate(rim):
        verts.append(pos(xs[a % n], ys[a // n], 72))
        faces.append(
            (a, start + j, start + (j + 1) % len(rim), rim[(j + 1) % len(rim)])
        )
    faces.append(tuple(reversed(range(start, len(verts)))))
    obj = shape("Recessed glass", verts, faces, glass)
    colors = obj.data.color_attributes.new(
        name="Patina", type="FLOAT_COLOR", domain="POINT"
    )
    for i, (x, _, y) in enumerate(verts):
        soil = (
            0.49 * exp((abs(x) - 339) / 13)
            + 0.27 * exp((y - 704) / 24)
            + (0.66 + 0.16 * ((x * 37) % 13) / 13) * exp((-704 - y) / 33)
        )
        fade = max(0.19, 1 - soil)
        colors.data[i].color = (0.19 * fade, 0.273 * fade**1.24, 0.284 * fade**1.53, 1)
    if not game:
        dye = glass.node_tree.nodes.new("ShaderNodeVertexColor")
        dye.layer_name = "Patina"
        glass.node_tree.links.new(
            dye.outputs[0],
            glass.node_tree.nodes.get("Principled BSDF").inputs["Base Color"],
        )


model("FW-01", "Waiting hall | fixed light")
pane()
for side in [-1, 1]:
    p(side * 350, 0, 45, 20, 1490, 90, oxide, 1.4, "Rebated jamb")
    p(side * 352, 0, 93, 15, 1486, 8, alloy, 1, "Snap cap")
    p(side * 340, 0, 84, 7, 1415, 9, seal, 1, "Glazing wedge")
    p(side * 345, 0, 89, 4, 1411, 6, zinc, 0.65, "Glazing bead")
    p(0, side * 725, 44, 680, 40, 88, alloy, 1.5, "Rail")
    p(0, side * 705, 85, 674, 7, 10, seal, 1, "Compression strip")
    p(0, side * 712, 89, 680, 7, 5, zinc, 0.7, "Retainer")
    for y in [-659, 659]:
        screw(352 * side, y, 97, 2.8)
# A sill cap, shadow reveal and two drain slots on the face.
p(0, -734, 109, 720, 19, 47, oxide, 1.4, "Sill return")
p(0, -721, 108, 717, 8, 56, alloy, 1, "Sill cap")
p(0, -732, 134, 717, 20, 5, zinc, 1, "Drip edge")
for x in [-248, 248]:
    p(x, -732, 136.5, 31, 5, 0.8, ink, 0.3, "Weep")
finish(-1130, 0, 0, 940)

model("FW-02", "Appliance outlet and right-angle plug")
p(0, 0, 10, 103, 155, 20, oxide, 4, "Surface box")
p(0, 0, 22, 106, 158, 9, porcelain, 3, "Bakelite plate")
for y in [-32, 32]:
    p(0, y, 27, 49, 46, 4, seal, 1.6, "Socket recess")
    p(0, y, 29, 46, 43, 5, porcelain, 2, "Duplex insert")
for i in [-1, 1]:
    p(i * 8.5, 38, 31.6, 4.2, 13 - i, 1, ink, 0.4, "Blade slot")
    screw(i * 39, 0, 26.5)
disc(0, 23, 31.2, 4, 0.8, ink, 10)
screw(0, 0, 26.5)
p(0, -32, 36, 48, 44, 10, ink, 3, "Plug lip")
p(0, -34, 51, 44, 53, 28, seal, 6, "Moulded elbow")
p(0, -32, 65, 27, 20, 2, flex, 0.9, "Grip")
for j in range(4):
    p(0, -38 + j * 4, 66, 21, 1.8, 1.7, seal, 0.6, "Thumb rib")
pole(0, -91, 53, 8, 36, flex)
for i in range(5):
    pole(0, -65 - i * 5, 53, 11.8 - 0.55 * i, 2.8, seal)
# The divider faces -Z. The machine's rear sheet is 71 mm away.
lead(
    "Appliance flex",
    [
        (0, -86, 53),
        (0, -135, 53),
        (-28, -224, 48),
        (-94, -247, 45),
        (-188, -228, 39),
        (-278, -186, 33),
        (-318, -180, 42),
        (-325, -180, 57),
    ],
    6.8,
)
disc(-325, -180, 51, 10, 16, seal)
disc(-325, -180, 64, 16, 8, ink)
finish(-270, 0, 0, 887)

model("FW-03", "Garage | wall junction and twin riser")
p(0, -572, 28, 232, 214, 56, oxide, 5, "Casting")
p(0, -572, 57, 228, 212, 5, ink, 2, "Gasket")
p(0, -572, 64, 238, 222, 12, enamel, 3, "Lid")
p(0, -572, 70, 127, 74, 3, iron, 1, "Recess")
p(0, -572, 72, 117, 65, 2, safety, 0.8, "Identification plate")
for i in range(3):
    p(-8, -559 - i * 12, 73, 79 - i * 14, 3, 0.7, oxide, name="Screen print")
for side in [-1, 1]:
    for t in [-1, 1]:
        screw(99 * side, -572 + t * 92, 70, 5.5)
    bar((115 * side, -571, 31), (122 * side, -571, 31), 20, zinc, 12, "Blanking cap")
    x = side * 56
    pole(x, -470, 25, 22, 19, iron, 8)
    pole(x, -453, 25, 18.5, 21, zinc, 10)
    pole(x, -435, 25, 13, 1114, alloy, 12)
    pole(x, 658, 25, 21, 38, oxide)
    pole(x, 687, 25, 25, 13, zinc)
    for y in [-281, 124, 510]:
        p(x, y, 6, 48, 20, 12, oxide, 1, "Saddle foot")
        pole(x, y - 8, 25, 16, 16, zinc, 12)
        p(x, y, 18, 63, 14, 5, alloy, 1, "Clip")
        for i in [-1, 1]:
            screw(x + i * 23, y, 20.5, 3)
finish(310, 0, 0, 1270)

model("FW-04", "Garage | paired ceiling cables")
for i in [-1, 1]:
    lead(
        "Swept cable",
        [
            (i * 19, -96 - (76 + i * 16) * (1 - (j / 4) ** 2), 350 * j)
            for j in range(-4, 5)
        ],
        10.5,
    )
finish(0, -200, 1.57079633, 1970)

model("FW-05", "Garage | ceiling saddle")
p(0, -6, 0, 152, 12, 57, enamel, 2, "Mounting shoe")
for i in [-1, 1]:
    pole(i * 58, -23, 0, 9, 13, iron, 6)
    p(i * 42, -58, 0, 9, 102, 29, oxide, 1, "Strap")
    disc(i * 19, -96, -19, 15, 38, seal, 12)
p(0, -112, 0, 93, 8, 30, zinc, 1.3, "Bridge")
finish(0, -200, 1.57079633, 1970)

model("FW-06", "Garage | ceiling pull box")
p(0, -57, -52, 198, 114, 167, oxide, 4, "Back box")
p(0, -115, -52, 201, 7, 170, ink, 1.5, "Seal")
p(0, -124, -52, 210, 12, 180, enamel, 2, "Cover")
for i in [-1, 1]:
    disc(i * 19, -96, 29, 17, 20, zinc, 8)
    disc(i * 19, -96, 45, 14, 23, seal, 10)
    for j in [-1, 1]:
        pole(i * 83, -136, -52 + j * 66, 6, 7, zinc, 6)
    bar((i * 97, -61, -55), (i * 104, -61, -55), 27, alloy, 14)
finish(-1400, -200, 1.57079633, 1970)
if not game:
    # Display a shortened pair of spans and both terminals on the sample wall.
    cable = bpy.data.objects["FW-04"]
    cable.scale.y = 0.5
    cable.location.x = -0.7
    for name, x in [("FW-04", 0.7), ("FW-06", 1.4)]:
        source = bpy.data.objects[name]
        duplicate = source.copy()
        source.users_collection[0].objects.link(duplicate)
        duplicate.location.x = x
        if name == "FW-06":
            duplicate.rotation_euler.z *= -1
        for piece in source.children:
            copy = piece.copy()
            copy.parent = duplicate
            source.users_collection[0].objects.link(copy)
    model("Sample", "Mounting planes")
    plaster = material("Utility wall", (0.132, 0.14, 0.131), 3)
    p(0, 985, -44, 3230, 1970, 88, plaster, 4)
    p(0, 1995, 136, 3230, 50, 372, plaster, 4)
    p(-682, 550, 256, 222, 1100, 370, oxide, 6, "Appliance side")
    workshop.finish(0, 0, 0)
render("Fittings", (0, 0, 1.03), (1.6, -6.62, 1.62))
