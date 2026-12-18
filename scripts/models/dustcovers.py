"""Settle fitted linen against four furniture bucks. Local +Y is the back."""

from math import sin, cos, exp, sqrt
from pathlib import Path
import sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).parent))
import workshop as ws

scene = ws.s
linen = ws.material("Unbleached ticking", (0.63, 0.54, 0.4), 9, rough=0.94, tint=0.23)
# Width, height and depth in metres before the room applies its seeded scale.
covers = [
    ("DC-01", "Wing chair", 0.96, 1.28, 0.968),
    ("DC-02", "Two seat settee", 1.81, 1.43, 1.05),
    ("DC-03", "Linen press", 1.24, 1.28, 0.968),
    ("DC-04", "Writing desk with hutch", 1.6, 1.28, 0.968),
]


def drape(k, w, h, d):
    scene.frame_set(1)
    moulds = []

    def block(x, y, width, depth, height, radius):
        o = ws.block(
            "Form",
            (1000 * x, 1000 * y, 500 * height),
            (1000 * width, 1000 * depth, 1000 * height),
            ws.iron,
            1000 * radius,
        )
        m = o.modifiers.get("Rolled edge")
        if m:
            m.segments = 4
        o.modifiers.new("Buck", "COLLISION")
        o.collision.thickness_outer = 0.009
        o.collision.cloth_friction = 12
        moulds.append(o)

    # The lower hem is slightly overlong and gathers on the floor.
    block(0, 0, 5, 5, 0.08, 0)
    moulds[0].location.z = -0.04
    a, b = w / 2 - 0.103, d / 2 - 0.104
    crest = h - 0.02
    if k in (0, 1):
        seat = 0.49
        arm = 0.715 if k == 0 else 0.781
        block(0, 0, 2 * a, 2 * b, seat, 0.07)
        for side in (-1, 1):
            block(side * (a - 0.076), 0, 0.152, 2 * b, arm, 0.071)
        if k == 0:
            block(0, b - 0.107, 2 * a, 0.214, crest, 0.093)
        else:
            for side in (-1, 1):
                block(
                    side * a * 0.5,
                    b - 0.131,
                    a - 0.015,
                    0.262,
                    crest - 0.028 * (side == 1),
                    0.119,
                )
    elif k == 2:
        block(0, 0, 2 * a, 2 * b, crest, 0.032)
    else:
        block(0, 0, 2 * a, 2 * b, 0.773, 0.03)
        block(-0.16, b - 0.161, 2 * a - 0.36, 0.322, crest, 0.033)
    # Tailor a loose five-panel cover. Each seam shares vertices. Start the
    # skirt clear of the buck so the solver never has to untangle a flat sheet.
    nx, ny, nz = round(w * 29), round(d * 29), 34
    vertices, quads, index = [], [], {}

    def point(i, j, t):
        key = (i, j, t)
        if key in index:
            return index[key]
        u, v, s = 2 * i / nx - 1, 2 * j / ny - 1, t / nz
        x, y = u * (a + 0.046), v * (b + 0.044)
        if k < 2:
            back = 0.09 if k == 0 else -0.02
            shoulder = max(0, min(1, (y - back + 0.25) / 0.30))
            front = (
                seat + 0.12 + (arm - seat - 0.075) * min(1, (abs(x) / (a - 0.20)) ** 4)
            )
            top = front + (crest - front) * shoulder
        elif k == 2:
            top = crest
        else:
            top = 0.81 + (crest - 0.81) * min(1, max(0, (y + 0.3) / 0.32)) * min(
                1, max(0, (a - x - 0.01) / 0.29)
            )

        # Ease at the seams and off-grain slack become irregular pleats as the sheet falls.
        def ease(f, z):
            return (
                0.023 * sin(29 * f + 2 * z + k)
                + 0.011 * sin(44 * f - 3 * z)
                + 0.007 * sin(71 * f + z)
            )

        z = top + 0.123 + 0.009 * sin(19 * x - 10 * y) + 0.007 * sin(27 * y + 9 * x)
        z = z * (1 - s) + s * (0.092 + 0.022 * sin(7 * x + 4 * y + k))
        x += u**5 * (0.18 + 0.82 * s**0.65) * ease(y, z)
        y += v**5 * (0.18 + 0.82 * s**0.65) * ease(x, z)
        index[key] = len(vertices)
        vertices.append((1000 * x, 1000 * y, 1000 * z))
        return index[key]

    for j in range(ny):
        for i in range(nx):
            quads.append(
                [
                    point(i + dx, j + dy, 0)
                    for dx, dy in [(0, 0), (1, 0), (1, 1), (0, 1)]
                ]
            )
    edge = (
        [(i, 0) for i in range(nx)]
        + [(nx, j) for j in range(ny)]
        + [(nx - i, ny) for i in range(nx)]
        + [(0, ny - j) for j in range(ny)]
    )
    for t in range(nz):
        for left, right in zip(edge, edge[1:] + edge[:1]):
            quads.append(
                [
                    point(*left, t),
                    point(*left, t + 1),
                    point(*right, t + 1),
                    point(*right, t),
                ]
            )
    o = ws.shape("Dust sheet", vertices, quads, linen)
    cloth = o.modifiers.new("Settle linen", "CLOTH")
    settings = cloth.settings
    settings.quality = 6
    settings.mass = 0.26
    settings.bending_stiffness = 0.12
    settings.tension_stiffness = 32
    settings.compression_stiffness = 28
    settings.shear_stiffness = 14
    settings.air_damping = 3
    cloth.collision_settings.distance_min = 0.007
    cloth.collision_settings.collision_quality = 4
    cloth.collision_settings.use_self_collision = True
    cloth.collision_settings.self_distance_min = 0.006
    for frame in range(1, 31):
        scene.frame_set(frame)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=cloth.name)
    for form in moulds:
        bpy.data.objects.remove(form, do_unlink=True)
    for poly in o.data.polygons:
        poly.use_smooth = True
    return o


def tailor(o, k, w, h, d):
    # Take up the excess at the outer corners to keep every pleat inside
    # the existing solid. The lower edge meets the floor, even in low bays.
    mesh = o.data

    def apply(kind, **params):
        mod = o.modifiers.new(kind, kind)
        for key, value in params.items():
            setattr(mod, key, value)
        bpy.ops.object.modifier_apply(modifier=mod.name)

    apply("SMOOTH", factor=0.56, iterations=2)
    if ws.game:
        apply("DECIMATE", ratio=(3400 if k == 1 else 2650) / len(mesh.vertices))
    else:
        apply("SUBSURF", levels=1)
    top = max(v.co.z for v in mesh.vertices)
    for v in mesh.vertices:
        p = v.co
        p.z = max(0, (p.z - 0.019) * h / (top - 0.019))
        for axis, extent in enumerate([w / 2, d / 2]):
            u = abs(p[axis]) - extent + 0.084
            if u > 0:
                p[axis] = (-1 if p[axis] < 0 else 1) * (
                    extent - 0.084 * exp(-u / 0.084)
                )
    # Close the skirt just inside the dusty hem. The underside stays dark
    # from low viewpoints, including a crouched player or a mirror.
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(mesh)
    rim = [edge for edge in bm.edges if edge.is_boundary]
    result = bmesh.ops.extrude_edge_only(bm, edges=rim)
    for v in result["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.xy = v.co.xy * 0.97
            v.co.z = 0
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    assert all(v.co.length < 2 for v in mesh.vertices)
    assert sum(v.co.z < 0.001 for v in mesh.vertices) > 60
    # Bake dirt along the floor and diffuse occlusion into the existing
    # Patina channel, with the same vertex colour visible in the studio.
    patina = mesh.color_attributes.new(
        name="Patina", type="FLOAT_COLOR", domain="POINT"
    )
    tree = BVHTree.FromPolygons(
        [v.co for v in mesh.vertices], [f.vertices for f in mesh.polygons]
    )
    swatch = [
        (0.368, 0.32, 0.229),
        (0.294, 0.279, 0.249),
        (0.296, 0.30, 0.244),
        (0.272, 0.221, 0.16),
    ][k]
    rays = []
    for i in range(20):
        t = (i + 0.5) / 20
        rays.append(
            Vector((sqrt(t) * cos(2.4 * i), sqrt(t) * sin(2.4 * i), sqrt(1 - t)))
        )
    for v in mesh.vertices:
        p = v.co
        x, y, z = p
        occlusion = 0
        basis = v.normal.to_track_quat("Z", "Y")
        start = p + v.normal * 0.002
        for ray in rays:
            hit = tree.ray_cast(start, basis @ ray, 0.24)[3]
            if hit is not None:
                occlusion += 1 - hit / 0.24
        blotch = sin(11 * x + 5 * y + 2 * sin(18 * y + 7 * z)) * cos(11 * z - 2 * y)
        tide = 0.118 + 0.046 * blotch + 0.016 * sin(31 * x + 24 * y)
        dust = exp(-z / tide)
        shade = (1 - occlusion / 22) ** 3 * (1 - 0.85 * dust) * (0.97 + 0.048 * blotch)
        patina.data[v.index].color = (
            *(c * shade * (1 - dust * i * 0.13) for i, c in enumerate(swatch)),
            1,
        )
    if not ws.game:
        for f in mesh.polygons:
            f.use_smooth = True


if not ws.game:
    nodes = linen.node_tree.nodes
    dye = nodes.new("ShaderNodeVertexColor")
    dye.layer_name = "Patina"
    linen.node_tree.links.new(
        dye.outputs[0], nodes.get("Principled BSDF").inputs["Base Color"]
    )

for k, (code, label, w, h, d) in enumerate(covers):
    ws.model(code, label)
    o = drape(k, w, h, d)
    tailor(o, k, w, h, d)
    print(code, len(o.data.vertices), "settled vertices", flush=True)
    ws.finish([-2300, -710, 1020, 2660][k], 0, [-0.16, 0.14, -0.2, 0.12][k])
ws.render("Dustcovers", (0.27, 0, 0.63), (1.75, -12.6, 4.48))
