"""Turned and pressed pickup models, in millimetres, sharing the inspection studio."""

import bmesh
import bpy
from math import sin, cos, pi, tau


def build(code, game, material, block, lathe, text, mesh, body, metal, printwork):
    ink = material("Carbon ink", (0.014, 0.018, 0.019), 0.07, 0.48, 1900)
    cream = material("Warm ivory", (0.9, 0.805, 0.61), 0.04, 0.42, 1000)
    steel = material("Brushed nickel", (0.54, 0.55, 0.51), 0.84, 0.24, 2100)
    dark = material("Gunmetal", (0.135, 0.14, 0.137), 0.87, 0.31, 1520)
    gold = material("Saffron enamel", (0.94, 0.43, 0.028), 0.18, 0.34, 1370)
    red = material("Vermilion", (0.60, 0.038, 0.012), 0.1, 0.33, 1280)

    def turn(name, profile, mat, coll=metal, x=0, y=0, n=112):
        obj = lathe(name, profile, mat, coll, N=n)
        obj.rotation_euler.y = -pi / 2
        obj.location = (x * 0.001, y * 0.001, 0)
        return obj

    def band(name, z, h, r, mat, b=0.34, x=0, y=0, hole=None, n=112):
        b = min(h * 0.4, b, r * 0.4)
        core = hole if hole is not None else max(0.05, r - 2)
        return turn(
            name,
            [(z, r - b), (z + b, r), (z + h - b, r), (z + h, r - b), (z + h, core), (z, core)],
            mat,
            metal,
            x,
            y,
            n,
        )

    def front(word, x, h, depth, size, mat):
        return text("Print / " + word, word, x, h, depth, size, mat, pi / 2)

    def wrap(obj, r, angle=0):
        # Cut long strokes before wrapping them around the shell so the middle
        # of a glyph never sinks below the enamel between its endpoints.
        if obj.type == "FONT":
            obj.data.resolution_u = 2 if game else 9
            deps = bpy.context.evaluated_depsgraph_get()
            data = bpy.data.meshes.new_from_object(obj.evaluated_get(deps))
            old = obj
            obj = bpy.data.objects.new(old.name + " / wrapped", data)
            printwork.objects.link(obj)
            obj.parent = old.parent
            obj.location = old.location
            obj.rotation_euler = old.rotation_euler
            bpy.data.objects.remove(old, do_unlink=True)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bm.transform(obj.matrix_basis)
        xs = [v.co.x for v in bm.verts]
        for k in range(int(min(xs) * 400), int(max(xs) * 400) + 1):
            bmesh.ops.bisect_plane(
                bm,
                geom=list(bm.edges) + list(bm.faces),
                dist=1e-7,
                plane_co=(k * 0.0025, 0, 0),
                plane_no=(1, 0, 0),
            )
        for v in bm.verts:
            a = angle + v.co.x * 1000 / r
            v.co = (r * 0.001 * sin(a), -r * 0.001 * cos(a), v.co.z)
        bm.normal_update()
        bm.to_mesh(obj.data)
        bm.free()
        obj.location = (0, 0, 0)
        obj.rotation_euler = (0, 0, 0)
        return obj

    def mark(word, z, r, size, mat, a=0):
        wrap(front(word, 0, z, 0, size, mat), r, a)

    def foil(name, coords, r, mat, a=0):
        # Front faces point toward the viewer on the negative Y axis.
        points = [(x, 0, h) for x, h in coords]
        obj = mesh(name, points, [tuple(range(len(points)))], mat, printwork)
        wrap(obj, r, a)

    def stripe(name, x, z, w, h, r, mat, a=0):
        foil(name, [(x - w, z - h), (x + w, z - h), (x + w, z + h), (x - w, z + h)], r, mat, a)

    if code == "BT-09":
        # Deep drawn jacket, folded edges and a fibre top plate.
        block("Jacket", (0, 0, 72), (93, 55, 143), ink, body, 6)
        block("Amber sleeve", (0, 0, 77), (93.45, 55.45, 79), gold, body, 5.85)
        for z, h, mat in [
            (3, 6, dark),
            (7, 2, steel),
            (32, 3, gold),
            (119, 2, cream),
            (139, 5, dark),
            (142, 2, steel),
        ]:
            block("Folded seam", (0, 0, z), (93.7, 55.8, h), mat, body, min(0.95, h * 0.4))
        block("Insulator", (0, 0, 143), (88, 51, 3), ink, body, 1.35)
        for x in [-22, 22]:
            band("Fibre washer", 144, 2.5, 15, red if x > 0 else dark, x=x, hole=0.1)
            band("Foot", 146, 2, 12, steel, x=x, hole=0.1)
            band("Snap neck", 147, 7, 8.4, dark, x=x, hole=0.1)
            if x < 0:
                band("Socket", 151, 8, 13, steel, 0.55, x, 0, 10.3, 6)
                band("Dark well", 152, 1, 10.8, ink, x=x, hole=0.1, n=12)
                for i in range(6):
                    a = tau * i / 6
                    spring = block(
                        "Contact spring",
                        (x + 9.7 * cos(a), 9.7 * sin(a), 155),
                        (2.2, 5.9, 6.4),
                        dark,
                        metal,
                        0.55,
                    )
                    spring.rotation_euler.z = a
            else:
                band("Positive terminal", 152, 6.5, 10, steel, 1.1, x, 0, 0.1)
                band("Raised rim", 158, 0.9, 9.15, steel, 0.3, x, 0, 7.8)
            for j in range(1 + int(x > 0)):
                block(
                    "Polarity",
                    (x, -19, 144.7 + 0.08 * j),
                    (2.6 if j else 12, 12 if j else 2.6, 0.45),
                    cream,
                    printwork,
                    0.12,
                )
        front("9V", 0, 86, 27.94, 46, ink)
        front("ALKALINE", 0, 55, 27.94, 10, ink)
        front("FL-03", 0, 130, 27.84, 10, cream)
        front("INDUSTRIAL", 0, 20, 27.84, 7, cream)
        for x in [-32, 32]:
            block("Sign", (x, -27.86, 130), (13, 0.32, 2.7), cream, printwork, 0)
        block("Sign", (32, -27.94, 130), (2.7, 0.32, 13), cream, printwork, 0)
        # Reverse side lot panel and bars.
        for i in range(29):
            block(
                "Batch bar",
                ((i - 14) * 2.18, 27.98, 65),
                (1.53 if i % 3 else 0.65, 0.33, 21 if i % 7 else 25),
                ink,
                printwork,
                0,
            )
        for word, h, size in [("9V", 98, 25), ("6LR61", 45, 6)]:
            back = front(word, 0, h, 28, size, ink)
            back.rotation_euler.z = pi
            back.location.y = 0.028
        for side in [-1, 1]:
            for i in range(3):
                block(
                    "Side index", (side * 46.82, 0, 63 + i * 11), (0.32, 29, 5), ink, printwork, 0
                ).rotation_euler.x = 0.28
        return 159

    if code == "AW-01":
        teal = material("Spruce lacquer", (0.025, 0.245, 0.205), 0.27, 0.33, 1400)
        deep = material("Deep green", (0.006, 0.071, 0.054), 0.12, 0.38, 1100)
        copper = material("Almond skin", (0.47, 0.158, 0.026), 0.16, 0.43, 1350)
        turn(
            "Drawn tin",
            [
                (3, 0.1),
                (3, 39),
                (0, 43),
                (0, 46),
                (2, 48),
                (6, 48),
                (12, 51),
                (16, 52),
                (178, 52),
                (183, 51),
                (193, 46),
                (198, 46),
                (198, 0.1),
            ],
            cream,
            body,
        )
        band("Sea green label", 26, 145, 52.4, teal)
        for z, h, r, mat in [
            (1, 4, 48.6, steel),
            (6, 1, 48.6, dark),
            (21, 2, 52.5, teal),
            (29, 3.5, 52.65, gold),
            (36, 1, 52.7, cream),
            (160, 1, 52.7, cream),
            (164, 3.5, 52.65, gold),
            (174, 2, 52.55, teal),
        ]:
            band("Border", z, h, r, mat)
        for a in [0, pi]:
            mark("ALMOND", 143, 52.92, 18.5, cream, a)
            mark("W A T E R", 123.5, 52.92, 11, gold, a)
            mark("500 ml", 49, 52.92, 9, cream, a)

            # Two stylised almond kernels, an offset highlight and leaves.
            def leaf(x, z, width, height, lean, r, mat):
                points = []
                for j in range(32):
                    u = tau * j / 32
                    dx = width * cos(u) * (0.92 - 0.28 * sin(u))
                    dz = height * sin(u)
                    points.append(
                        (x + dx * cos(lean) - dz * sin(lean), z + dz * cos(lean) + dx * sin(lean))
                    )
                foil("Orchard lithograph", points, r, mat, a)

            leaf(-19, 80, 8, 23, 0.99, 52.99, deep)
            leaf(17, 80, 10, 24, -1.05, 52.99, deep)
            leaf(-7, 90, 13, 24, 0.32, 53.24, cream)
            leaf(-7, 90, 10.6, 21, 0.32, 53.46, gold)
            leaf(-12, 91, 1.4, 13, 0.29, 53.64, copper)
            leaf(7, 85, 15, 24, -0.46, 53.9, cream)
            leaf(7, 85, 12, 21, -0.46, 54.12, copper)
            leaf(2, 86, 1.6, 15, -0.42, 54.32, gold)
            leaf(7, 85, 1.25, 15, -0.44, 54.32, gold)
        for i in range(20):
            stripe("Registration", (i - 9.5) * 1.5, 63, 0.28 if i % 3 else 0.6, 11, 52.97, ink, pi / 2)
        band("Lid", 196, 3, 46, steel, hole=0.1)
        band("Double seam", 196, 6, 47.5, steel, 1.25, hole=43.4)
        for r in [39.8, 37.5, 33]:
            band("Stamped groove", 198.9, 0.55, r, dark, 0.2, hole=r - 0.62)
        for radius, mat in [(13.8, dark), (13.1, steel)]:
            score = band(
                "Scored opening", 199 if mat == dark else 199.35, 0.36, radius, mat, 0.12, 0, 16, 0.1
            )
            score.scale.y = 1.27
        tab = band("Pull ring", 200, 3.3, 11.5, dark, 0.82, 0, -13, 7.6)
        tab.scale.y = 1.12
        block("Pull tab", (0, 3, 201.5), (17, 17, 3), dark, metal, 1.35)
        band("Rivet", 199, 5, 3.7, dark, 0.6, hole=0.1)
        band("Pin", 203, 1.5, 2.8, steel, 0.55, hole=0.1)
        return 204.5

    brass = material("Aged brass", (0.605, 0.326, 0.078), 0.78, 0.285, 1180)
    copper = material("Oxidised copper", (0.285, 0.097, 0.024), 0.72, 0.42, 1790)
    china = material("Vitreous porcelain", (0.855, 0.813, 0.683), 0.06, 0.21, 1900)
    turn("Insulator", [(35, 0.1), (35, 46), (44, 49), (251, 49), (260, 46), (260, 0.1)], china, body)
    for z in (57, 69, 81, 208, 220, 232):
        turn(
            "Glazed rib",
            [(z, 47), (z + 1, 51), (z + 3, 53), (z + 6, 53), (z + 8, 51), (z + 9, 47)],
            china,
            body,
        )
    for z in (0, 248):
        band("Ferrule", z, 46, 59, brass, 2.4, hole=0.1)
        for dy in [6, 37]:
            band("Turned channel", z + dy, 3.2, 59.45, copper)
            band("Polished lip", z + dy + 2.5, 1.15, 59.7, brass)
        for i in range(40):
            a = tau * i / 40
            rib = block("Knurl", (59 * cos(a), 59 * sin(a), z + 23), (2.6, 3.6, 23), brass, metal, 0.45)
            rib.rotation_euler.z = a
    for z in (45, 241):
        band("Compression seat", z, 8, 53, copper, 1.2)
        band("Seal", z + 0.8, 5.8, 51, ink, 0.5, hole=48)
    for a in (0, pi):
        stripe("Data plate", 0, 147, 41, 46, 49.44, red, a)
        stripe("Rating field", 0, 153, 36, 20, 49.69, cream, a)
        mark("32A", 153, 49.95, 24, ink, a)
        mark("CF-32", 183, 49.88, 9, cream, a)
        mark("500 V", 120, 49.88, 10, cream, a)
    band("Cap shoulder", 293, 2, 50, copper, hole=0.1)
    band("End face", 294, 2.5, 47, brass, hole=0.1)
    band("Locknut", 296, 6, 26, dark, 0.7, hole=0.1, n=6)
    band("Indicator socket", 301, 4, 18, ink, hole=0.1)
    band("Indicator", 303, 10, 13, red, 1.85, hole=0.1)
    for x in [-37, 37]:
        band("Screw", 296, 1.6, 5.6, steel, 0.48, x, 0, 0.1, 24)
        block("Slot", (x, 0, 297.7), (7.2, 1.3, 0.38), dark, metal, 0)
    return 313
