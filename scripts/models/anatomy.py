"""Painted, smooth Blender surfaces in the creature rig's local axes."""

from math import cos, sin, exp, sqrt, tau
from workshop import game, material, shape

# Local Y is up, faces look down -Z. Patina is linear point colour.
# Layer 1 is wet tissue, 2 is the rotating lens, 3 is the corneal glint.
skin = material("Wax and soot", (0.32, 0.235, 0.161), 0, rough=0.62)
wet = material("Enamel", (0.48, 0.395, 0.22), 1, rough=0.26)
pupil = material("Lens", (0.06, 0.04, 0.02), 2, rough=0.17)
glint = material("Catchlight", (0.99, 0.94, 0.77), 3, rough=0.08)
if not game:
    for m in (skin, wet, pupil, glint):
        nodes = m.node_tree.nodes
        col = nodes.new("ShaderNodeVertexColor")
        col.layer_name = "Patina"
        m.node_tree.links.new(
            col.outputs["Color"], nodes.get("Principled BSDF").inputs["Base Color"]
        )


def pigment(rgb, f):
    return tuple(min(1, max(0.0003, c * f)) for c in rgb)


def surface(name, mat, h, w, fn):
    vertices, faces, colors = [], [], []
    for j in range(h):
        for i in range(w):
            (x, y, z), rgb = fn(j, i)
            vertices.append((x, -z, y))
            colors.append((*rgb, 1))
            k = j * w + i
            if j:
                l = k - 1 if i else k + w - 1
                faces.append((l - w, l, k, k - w))
    ob = shape(name, vertices, faces, mat)
    mesh = ob.data
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    paint = mesh.color_attributes.new(name="Patina", type="FLOAT_COLOR", domain="POINT")
    for item, c in zip(paint.data, colors):
        item.color = c
    return ob


def bell(a, b=0):
    return exp(-a * a - b * b)


def oval(name, center, radii, rgb, mat=wet, n=12, rings=9, twist=0, root=0):
    def sample(j, i):
        a = tau * i / n
        v = (j / (rings - 1) - 0.5) * 3.13
        x, y, z = radii
        # Extend each enamel root back into the recessed palate.
        recess = max(0, root * sin(v))
        return (
            (
                center[0] + x * sin(a) * cos(v) + twist * sin(v),
                center[1] + y * sin(v),
                center[2] - z * cos(a) * cos(v) + 50 * recess**3,
            ),
            pigment(rgb, (0.81 + 0.19 * cos(v)) * (1 - 0.96 * recess)),
        )

    surface(name, mat, rings, n, sample)


def eye(x, y, z, r):
    # The iris follows the curvature of a recessed globe. A dark limbal
    # ring, irregular radial fibres and a pin of light survive downsampling.
    oval(
        "Sclera",
        (x, y, z),
        (r, r, r),
        (0.76, 0.688, 0.529) if r > 20 else (0.251, 0.205, 0.13),
        wet,
        20,
        13,
    )
    bands = [
        (0.001, (0.002, 0.001, 0.001)),
        (0.16 if r > 20 else 0.24, (0.003, 0.002, 0.001)),
        (0.19 if r > 20 else 0.26, (0.46, 0.396, 0.281)),
        (0.41, (0.392, 0.374, 0.295)),
        (0.55, (0.068, 0.053, 0.031)),
        (0.58, (0.019, 0.015, 0.011)),
    ]

    def lens(j, i):
        d, rgb = bands[j]
        a = -tau * i / 24
        return (
            (x + r * d * cos(a), y + r * d * sin(a), z - r * sqrt(1 - d * d) - 0.5),
            pigment(rgb, 1 + 0.29 * sin(17 * i)),
        )

    surface("Iris", pupil, len(bands), 24, lens)
    oval(
        "Reflection",
        (x - r * 0.17, y + r * 0.2, z - r * 0.98),
        (r * 0.089, r * 0.108, r * 0.063),
        (1, 0.975, 0.888),
        glint,
        8,
        6,
    )
