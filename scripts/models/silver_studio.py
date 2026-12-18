"""Validate, rig and publish the reflection model from silver.py."""

import json
from math import pi, acos, atan2, cos, sin, hypot, sqrt
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector as V, Quaternion

import workshop as ws
from bake import bake

# Head of each bone in model space, followed by the parent name.
bones = {}
tips = {}


def joint(name, parent, pivot, tip):
    bones[name] = (parent, pivot)
    tips[name] = tip


joint("hips", None, (0, 0, 975), (0, 0, 1080))
joint("spine", "hips", (0, 0, 1080), (0, 5, 1285))
joint("chest", "spine", (0, 5, 1285), (0, 18, 1516))
joint("neck", "chest", (0, 18, 1516), (0, 50, 1610))
joint("head", "neck", (0, 50, 1610), (0, 52, 1817))
digits = ["Little", "Ring", "Middle", "Index", "Thumb"]
for sign, side in [(-1, ".R"), (1, ".L")]:

    def limb(name, parent, pivot, tip):
        def reflect(p):
            return (p[0] * sign, p[1], p[2])

        joint(
            name + side,
            parent if parent in bones else parent + side,
            reflect(pivot),
            reflect(tip),
        )

    limb("arm", "chest", (191, 12, 1445), (236, -21, 1100))
    limb("forearm", "arm", (236, -21, 1100), (252, 70, 748))
    limb("hand", "forearm", (252, 70, 748), (254, 85, 659))
    for i, name in enumerate(digits[:4]):
        limb(
            name,
            "hand",
            (254, 53 + 21 * i, 662),
            (233, 54 + 21 * i, 659 - [60, 79, 86, 77][i]),
        )
    limb("Thumb", "hand", (241, 107, 703), (224, 129, 645))
    limb("thigh", "hips", (104, 0, 975), (104, 0, 525))
    limb("shin", "thigh", (104, 0, 525), (104, 0, 75))
    limb("foot", "shin", (104, 0, 75), (104, 162, 46))
    limb("skirt", "hips", (94, 0, 975), (104, 0, 831))
ids = {name: i for i, name in enumerate(bones)}


def ramp(a, b, z):
    t = min(1, max(0, (z - a) / (b - a)))
    return t * t * (3 - 2 * t)


def weights(obj, index):
    x, _, z = obj.data.vertices[index].co * 1000
    side = ".L" if x > 0 else ".R"
    region = obj.data.materials[0]["layer"]
    name = obj.name.split(".")[0]
    if region == 1:
        return "head", 1
    if region == 2:
        if name == "Throat":
            if z > 1570:
                return "head", ramp(1570, 1650, z)
            return "neck", ramp(1490, 1570, z)
        if z < 975:
            return "skirt" + side, ramp(967, 849, z)
        if z < 1190:
            return "spine", ramp(986, 1180, z)
        return "chest", ramp(1190, 1360, z)
    if region == 3:
        if name in ("Oxford", "Heel", "Sole"):
            return "foot" + side, 1
        if z < 194:
            return "foot" + side, ramp(189, 74, z)
        if z < 780:
            return "shin" + side, ramp(608, 442, z)
        return "thigh" + side, ramp(1035, 865, z)
    if name in digits:
        return name + side, ramp(725, 670, z) if name == "Thumb" else ramp(676, 642, z)
    if z < 914:
        return "hand" + side, ramp(786, 719, z)
    if z < 1284:
        return "forearm" + side, ramp(1184, 1020, z)
    return "arm" + side, ramp(1510, 1385, z)


def rig(parts):
    data = bpy.data.armatures.new("Double")
    arm = bpy.data.objects.new("Silver | Pose", data)
    ws.col.objects.link(arm)
    arm.parent = ws.root
    arm.show_in_front = True
    data.display_type = "STICK"
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (parent, pivot) in bones.items():
        b = data.edit_bones.new(name)
        b.head = V(pivot) * 0.001
        b.tail = V(tips[name]) * 0.001
        if parent:
            b.parent = data.edit_bones[parent]
            b.use_connect = (b.head - b.parent.tail).length < 0.000001
    bpy.ops.object.mode_set(mode="OBJECT")
    for obj in parts:
        for v in obj.data.vertices:
            key, amount = weights(obj, v.index)
            for name, w in [(key, amount), (bones[key][0], 1 - amount)]:
                if w > 0:
                    group = obj.vertex_groups.get(name) or obj.vertex_groups.new(
                        name=name
                    )
                    group.add([v.index], w, "REPLACE")
            assert abs(sum(g.weight for g in v.groups) - 1) < 1e-5
        obj.modifiers.new("Deform", "ARMATURE").object = arm
    return arm


def preview(arm):
    """An editable in-place motion study. Game timing follows actual steps."""
    scene = ws.s
    scene.frame_end = 120
    scene.render.fps = 24
    for frame, name in [
        (1, "Rest"),
        (13, "Walk"),
        (61, "Stop"),
        (73, "Crouch"),
        (97, "Rise"),
    ]:
        scene.timeline_markers.new(name, frame=frame)

    for frame in range(1, 122, 3):

        def pose(key, pitch=0, roll=0, twist=0):
            bone = arm.pose.bones[key]
            basis = bone.bone.matrix_local.to_quaternion()
            rot = (
                Quaternion((0, -1, 0), roll)
                @ Quaternion((1, 0, 0), pitch)
                @ Quaternion((0, 0, 1), twist)
            )
            bone.rotation_quaternion = basis.inverted() @ rot @ basis
            bone.keyframe_insert(data_path="rotation_quaternion", frame=frame)

        progress = (frame - 13) * pi / 12
        walking = max(0, min(1, (frame - 1) / 12, (73 - frame) / 12))
        low = max(0, min(1, (frame - 73) / 18, (121 - frame) / 18))
        reach = walking * 0.306 * cos(progress)
        height = sqrt(0.9**2 - reach**2) + 0.071 - 0.49 * low
        back = 0.245 * low
        root = arm.pose.bones["hips"]
        root.location = root.bone.matrix_local.to_quaternion().inverted() @ V(
            (0, -back, height - 0.975)
        )
        root.keyframe_insert(data_path="location", frame=frame)
        pitch = -0.066 - 0.48 * low
        pose("spine", pitch * 0.64)
        pose("chest", pitch * 0.36, twist=-0.26 * reach)
        pose("neck", -0.062 + 0.19 * low, 0.037)
        pose("head", -0.05 + 0.32 * low, 0.055)
        for sign, side in [(-1, ".R"), (1, ".L")]:
            y = height - 0.075 - max(0, -sign * sin(progress)) ** 2 * walking * 0.084
            f = back + sign * reach
            bend = acos(min(1, hypot(f, y) / 0.9))
            angle = atan2(f, y) + bend
            pose("thigh" + side, angle)
            pose("shin" + side, -2 * bend)
            pose("foot" + side, 2 * bend - angle)
            pose("skirt" + side, 0.88 * angle)
            pose(
                "arm" + side,
                -sign * reach - 0.125 + pitch * 0.37 + 0.63 * low,
                sign * (0.025 + 0.14 * low),
            )
            pose("forearm" + side, 0.067 + 1.23 * low)
            pose("hand" + side, -0.08 * sign * reach)
            for digit in digits:
                pose(digit + side, roll=-sign * (0.052 + 0.06 * low))
    arm.animation_data.action.name = "Double | Walk and crouch"
    scene.frame_set(1)


def pack(charts):
    # Shelf pack the strips and cap disks with an explicit gutter between
    # bounding rectangles. Reject any flipped triangle or intersecting chart.
    charts.sort(key=lambda item: -item[1])

    def shelves(width):
        x = y = 8
        row = 0
        rects = []
        for w, h, *_ in charts:
            if x + w + 8 > width:
                y += row + 8
                row = 0
                x = 8
            rects.append((x, y, w, h))
            row = max(row, h)
            x += w + 8
        return max(width, y + row + 8), rects

    size, rects = min(
        (shelves(width) for width in range(1450, 3650, 20)), key=lambda pair: pair[0]
    )
    for j, (x, y, w, h) in enumerate(rects):
        assert all(x >= a + c + 7 or y >= b + d + 7 for a, b, c, d in rects[:j])
    for (x, y, w, h), (_, _, uv, start, coords) in zip(rects, charts):
        for i, (u, v) in enumerate(coords):
            assert 0 <= u <= 1 and 0 <= v <= 1
            uv.data[start + i].uv = ((x + u * w) / size, (y + v * h) / size)
    return sum(w * h for x, y, w, h in rects) / size**2


def validate(parts, charts, title):
    stats = {"bones": len(bones), "shells": len(parts), "charts": len(charts)}
    if charts:
        stats["uv_rectangle_fraction"] = round(pack(charts), 3)
    total = 0
    for obj in parts:
        mesh = obj.data
        assert not mesh.validate(verbose=True), obj.name
        bm = bmesh.new()
        bm.from_mesh(mesh)
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges), obj.name
        assert bm.calc_volume(signed=True) > 0, obj.name
        bm.free()
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            assert tri.area > 1e-11, obj.name
            if charts:
                a, b, c = [mesh.uv_layers.active.data[i].uv for i in tri.loops]
                assert (b - a).cross(c - a) > 0, obj.name
        total += len(mesh.loop_triangles)
    for finger in digits:
        assert sum(o.name.split(".")[0] == finger for o in parts) == 2
    stats["triangles"] = total
    stats["height"] = round(max(v.co.z for o in parts for v in o.data.vertices), 3)
    assert 1.82 < stats["height"] < 1.84
    print(title, "validation", stats)
    if charts:
        (ws.folder / (title + "-checks.json")).write_text(json.dumps(stats, indent=2))


def complete(parts, charts, code, title):
    validate(parts, charts, title)
    if ws.game:

        def encode(part, index):
            name, w = weights(part, index)
            return ids[name], w

        bake(code, ws.col, ws.root, None, None, furnishing=True, skin=encode)
        if code != "SG-18":
            return
        # Export bind pivots in the same Y-up coordinates as the baked vertices.
        path = Path(__file__).resolve().parents[2] / "src/render/models/SG-18.json"
        payload = [
            [k, ids.get(parent, -1), x, z, -y]
            for k, (parent, (x, y, z)) in bones.items()
        ]
        path.write_text("[\n  " + ",\n  ".join(map(json.dumps, payload)) + "\n]\n")
        return
    arm = rig(parts)
    arm.name = title + " | Pose"
    preview(arm)
    ws.finish(0, 0, pi)
    ws.render(title, (0, 0, 0.94), (1.23, -6.03, 1.32))
    if code != "SG-18":
        return
    # Contact and profile checks use the same in-place action as the source file.
    s = ws.s
    s.render.resolution_percentage = 65 if not ws.review else 46
    s.cycles.samples = 6
    for frame, name, camera, target in [
        (13, "Step", (4.35, -4.35, 1.2), (0, 0, 0.94)),
        (91, "Crouch", (4.45, -2.06, 0.9), (0, 0, 0.68)),
        (1, "Hand", (1.2, -0.60, 0.64), (0.253, -0.086, 0.68)),
        (1, "Portrait", (1.40, -2.05, 1.59), (0, -0.09, 1.55)),
    ]:
        s.frame_set(frame)
        s.camera.location = camera
        s.camera.rotation_euler = (
            (V(target) - s.camera.location).to_track_quat("-Z", "Y").to_euler()
        )
        s.render.filepath = str(ws.folder / ("Silver-" + name + ".png"))
        bpy.ops.render.render(write_still=True)
