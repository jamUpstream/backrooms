"""Compose the three original studio files without changing any of them."""

import bpy
from mathutils import Vector
from pathlib import Path

assert bpy.app.background
folder = Path(__file__).resolve().parents[2] / "output" / "models"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Supplies | Maintenance stock"
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "MILLIMETERS"
for code, x, y, angle in [
    ("BT-09", -0.146, -0.045, -0.19),
    ("AW-01", 0.15, -0.018, 0.32),
    ("CF-32", 0, 0.046, 0.04),
]:
    with bpy.data.libraries.load(str(folder / code / (code + ".blend"))) as (src, dst):
        dst.collections = [code]
        if code == "CF-32":
            dst.collections.append("Studio   /   Lights and backdrop")
            dst.worlds = ["Studio world"]
    for col in dst.collections:
        scene.collection.children.link(col)
    root = next(obj for obj in dst.collections[0].objects if obj.type == "EMPTY")
    root.location = (x, y, 0)
    root.rotation_euler.z = angle
scene.world = dst.worlds[0]
camera = scene.camera = next(o for o in scene.objects if o.type == "CAMERA")
camera.location = (0.083, -1.18, 0.536)
center = Vector((0, 0, 0.134))
camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
scene.render.engine = "CYCLES"
scene.cycles.samples = 24
scene.cycles.preview_samples = 10
scene.cycles.use_preview_denoising = True
scene.cycles.use_denoising = True
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.resolution_x = 1440
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.render.filepath = str(folder / "Supplies.png")
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        sp = area.spaces.active
        sp.clip_start = 0.001
        sp.overlay.show_overlays = False
        sp.shading.type = "RENDERED"
        sp.region_3d.view_location = center
        sp.region_3d.view_distance = 0.75
        sp.region_3d.view_rotation = camera.rotation_euler.to_quaternion()
        sp.region_3d.view_perspective = "CAMERA"
        sp.region_3d.view_camera_zoom = 24
bpy.ops.wm.save_as_mainfile(filepath=str(folder / "Supplies.blend"))
bpy.ops.render.render(write_still=True)
