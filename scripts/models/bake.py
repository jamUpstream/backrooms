"""Bake the evaluated Blender geometry into one indexed, Y-up mesh in metres."""

import bpy
import struct
from pathlib import Path


def bake(code, model, root, receiver, cord, *, furnishing=False, instrument=False, skin=None):
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    vertices = {}
    indices = []
    for part in model.all_objects:
        if part.type not in {"MESH", "CURVE", "FONT"}:
            continue
        obj = part.evaluated_get(graph)
        mesh = obj.to_mesh()
        mesh.calc_loop_triangles()
        transform = root.matrix_world.inverted() @ obj.matrix_world
        normals = transform.to_3x3().inverted().transposed()
        mat = part.data.materials[0]
        paint = [round(c**0.5 * 255) for c in mat.diffuse_color[:3]]
        finish = round(mat.roughness * 255)
        pigment = mesh.color_attributes.get("Patina")
        corners = mesh.corner_normals
        local = []
        # Finish channel two drives the TL-12 rig. Static pickups use the
        # same byte for metallic response without increasing vertex stride.
        fixed = mat.metallic if code in {"BT-09", "AW-01", "CF-32"} else 0
        if furnishing and not instrument:
            # World props use a surface layer and a seeded paint blend.
            finish = mat["layer"]
            fixed = mat["tint"]
            paint = [round(c**0.5 * 255) for c in mat["swatch"]]
        on_receiver = bool(receiver and part.name in receiver.objects)
        if cord and part.name in cord.objects:
            # All vertices around a wire cross-section need the same blend.
            # A per-vertex height blend would flatten the tube on extension.
            points = part.data.splines[0].points
            width, remainder = divmod(len(mesh.vertices), len(points))
            assert width and not remainder
        else:
            width = 0
        for i, loop in enumerate(mesh.loops):
            v = transform @ mesh.vertices[loop.vertex_index].co
            n = (normals @ corners[i].vector).normalized()
            weight = 1 if on_receiver else fixed
            if width:
                center = points[loop.vertex_index // width].co
                assert (v - center.xyz).length < 0.003
                weight = min(1, max(0, (center.z - 0.041) / 0.103))
            if pigment is not None:
                color = pigment.data[loop.vertex_index].color
                paint = [round(min(1, max(0, c)) ** 0.5 * 255) for c in color[:3]]
            if skin is not None:
                finish, weight = skin(part, loop.vertex_index)
            key = struct.pack(
                "<3h3b5B",
                *(round(a * (10000 if furnishing else 100000)) for a in (v.x, v.z, -v.y)),
                *(round(a * 127) for a in (n.x, n.z, -n.y)),
                *paint,
                finish,
                round(weight * 255),
            )
            local.append(vertices.setdefault(key, len(vertices)))
        for triangle in mesh.loop_triangles:
            face = [local[i] for i in triangle.loops]
            if len(set(face)) == 3:
                indices.extend(face)
        obj.to_mesh_clear()
    path = Path(__file__).resolve().parents[2] / "src" / "render" / "models" / (code + ".bin")
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb") as out:
        out.write(struct.pack("<I", len(vertices)))
        out.writelines(vertices.keys())
        out.write(struct.pack("<%dH" % len(indices), *indices))
    print(code, len(vertices), "vertices,", len(indices) // 3, "triangles")
