"""Variations on the Silver pattern. All dimensions in millimetres."""

from math import cos, exp, sin, tau


def pattern(name, rows, witness):
    if name == "Mourning jacket":
        if witness:
            # A long coat, slightly asymmetric at the lower edge.
            return [
                (688, 0, -7, 221, 162, 0.04, 0.7),
                (698, 0, -7, 221, 162, 0.04, 0.72),
                (778, 0, -3, 209, 160, 0.026, 0.9),
            ] + rows
        # The short work jacket hangs loose under the chest, with a gathered waist.
        return [
            (886, 0, 0, 191, 144, 0.012, 2),
            (907, 0, 0, 194, 146, 0.013, 2),
            (925, 0, -1, 207, 155, 0.03, 2.1),
            (953, 0, 0, 209, 152, 0.039, 2.3),
            (1002, 0, -5, 189, 137, 0.017, 0.5),
            (1085, 0, 0, 182, 122, 0.031, 0.85),
        ] + rows[6:]
    if name == "Sleeve" and not witness:
        return [(z, x, y, w * 1.09, d * 1.05, *fold) for z, x, y, w, d, *fold in rows]
    if name in ("Sole", "Oxford"):
        # Fit the last inside the existing stride envelope.
        return [(z, x, y * 0.87, w, d * 0.87) for z, x, y, w, d in rows]
    if name == "Tie" and not witness:
        return [(z, x + (1490 - z) * 0.055, y, w * 0.72, d) for z, x, y, w, d in rows]
    return rows


def portrait(loft, mat, witness, distant):
    # Shape the underlying cheek, jaw and brow before cutting the sockets.
    # Each ring samples the same facial landmarks at both resolutions.
    sides, steps = (36, 30) if distant else (80, 58)
    rings, colors = [], []

    def mound(a, b):
        return exp(-a * a - b * b)

    for j in range(steps + 1):
        h = (2 * j / steps - 1) * 0.998
        swell = (1 - h * h) ** 0.5
        ring = []
        for i in range(sides):
            t = tau * i / sides - tau / 4
            u, v = swell * cos(t), swell * sin(t)
            x = u * (94 if witness else 89) * (1 + 0.20 * min(0, h))
            x += (1 if witness else -5) * max(0, -h)
            z = 1698 + 137 * h
            y = 57 - 19 * h + (111 if witness else 107) * v
            f = min(1, max(0, v * 2))
            a = abs(u)
            eye = h - 0.095 + (0.025 if witness else 0.124) * u - 0.054 * a
            socket = mound(
                (a - 0.37) / 0.262, (eye + 0.014) / (0.098 if witness else 0.119)
            )
            lid = mound((a - 0.37) / 0.159, (eye + 0.018) / 0.063)
            ridge = mound((a - 0.37) / 0.32, (eye - 0.089 + 0.052 * a) / 0.087)
            nose = mound(u / 0.113, (h + 0.023) / 0.294)
            tip = mound(u / 0.166, (h + 0.143) / 0.083)
            cheek = mound((a - 0.56) / 0.24, (eye + 0.232) / 0.109)
            hollow = mound((a - 0.59) / 0.18, (h + 0.36) / 0.206)
            chin = mound(u / 0.4, (h + 0.76) / 0.175)
            mouth = (
                h
                + 0.415
                - (0.224 * u * u + 0.058 * u if witness else -0.112 * u - 0.24 * u * u)
            )
            lip = mound(
                u / (0.446 if witness else 0.313), mouth / (0.033 if witness else 0.067)
            )
            lip_edge = mound(u / 0.35, (mouth + 0.064) / 0.052)
            crease = mound((a - 0.32 + 0.407 * (h + 0.35)) / 0.038, (h + 0.32) / 0.173)
            tear = mound((a - 0.4 + 0.058 * h) / 0.129, (eye + 0.159) / 0.168)
            ear = mound((v + 0.025) / 0.122, (h + 0.005) / 0.194)
            x *= 1 + 0.126 * ear
            y += f * (
                15 * ridge
                - 22 * socket
                + 7 * lid
                + 17 * nose
                + 15 * tip
                + 13 * cheek
                + 6 * lip_edge
                - 5 * crease
                - 6 * tear
                - (10 if witness else 15) * hollow
                + 16 * chin
                - 12 * lip
            )
            # A high receding hairline and an uneven fringe give different profiles.
            part = (
                0.022 + 0.68 * v + 0.113 * u
                if witness
                else -0.19 + 0.655 * v - 0.29 * u
            )
            hair = min(1, max(0, (h - part + 0.026 * sin(19 * t + 3 * h)) * 23 + 0.52))
            comb = hair * (0.057 + 0.013 * sin(36 * t + 5 * h))
            x *= 1 + comb
            y += 112 * v * comb
            ring.append((x, y, z))
            mottling = (
                1 + 0.035 * sin(31 * u + 3 * h) * sin(26 * h) + 0.02 * cos(60 * t)
            )
            shade = (0.91 + 0.08 * h) * mottling * (1 - 0.86 * hair)
            shade *= 1 - f * (
                0.96 * min(1, 1.73 * socket) + 0.38 * hollow + 0.16 * cheek
            )
            shade *= 1 - f * (0.53 * tear + 0.206 * crease + 0.41 * ridge)
            shade *= 1 - 0.39 * ear
            shade *= 1 - f * 0.97 * min(1, 1.56 * lip)
            shade *= 1 - f * 0.68 * mound((a - 0.084) / 0.047, (h + 0.195) / 0.038)
            glint = (
                (0.82 if witness else 0.22)
                * f
                * mound((a - 0.369) / 0.033, (eye + 0.007) / 0.025)
            )
            tone = (0.734, 0.675, 0.576) if witness else (0.67, 0.603, 0.50)
            colors.append(
                tuple(min(1, (max(0.015, c * shade) + glint) ** 2) for c in tone)
            )
        rings.append(ring)

    face = loft("Portrait", rings, mat)
    paint = face.data.color_attributes.new(
        name="Patina", type="FLOAT_COLOR", domain="POINT"
    )
    for i, color in enumerate(colors + [colors[0], colors[-1]]):
        paint.data[i].color = (*color, 1)
    if mat.use_nodes:
        node = mat.node_tree.nodes.new("ShaderNodeVertexColor")
        node.layer_name = "Patina"
        shader = mat.node_tree.nodes.get("Principled BSDF")
        mat.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    return face
