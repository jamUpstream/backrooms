"""Common millimetre primitives for the remaining portable and fitted furnishings.
Positive depth is toward the aisle. Each station is built in its own collection.
"""

from math import pi, sin, cos, tau
from workshop import (
    s,
    material,
    game,
    render,
    model,
    finish,
    rod,
    bend,
    stamp,
    bolt,
    iron,
    ink,
    nickel,
    brass,
    lathe,
    shape,
    block,
)

ivory = material("Aged enamel", (0.71, 0.66, 0.522), 6, tint=0.26)
paper = material("Manila", (0.779, 0.722, 0.583), 6)
flint = material("Graphite", (0.063, 0.065, 0.059), metal=0.48)
zinc = material("Rolled steel", (0.272, 0.277, 0.267), metal=0.64)
teal = material("Bottle green", (0.032, 0.157, 0.134), 6, tint=0.26)
yellow = material("Industrial yellow", (0.94, 0.516, 0.018), 6, rough=0.38, tint=0.24)
red = material("Oxblood", (0.49, 0.051, 0.018), 6, tint=0.29)
blue = material("Prussian blue", (0.043, 0.134, 0.259), 6, tint=0.46)
fabric = material("Canvas", (0.57, 0.472, 0.318), 9, rough=0.81, tint=0.47)
wood = material("Walnut", (0.345, 0.164, 0.069), 13, tint=0.29)
oak = material("Honey veneer", (0.61, 0.348, 0.144), 13, tint=0.19)
coffee = material("Coffee", (0.048, 0.022, 0.009), 6, rough=0.25)
glass = material("Smoked glass", (0.015, 0.027, 0.03), 5, metal=0.43, rough=0.14)
white = material("Porcelain", (0.84, 0.813, 0.73), 6, rough=0.24)
tinted = material("Pigment", (0.89, 0.852, 0.787), 6, tint=1)


def p(x, y, z, w, h, d, m, b=0, name="Panel"):
    return block(name, (x, -z, y), (w, d, h), m, b)


def pos(x, y, z):
    return (x, -z, y)


def bar(a, b, r, m, n=10, name="Tube"):
    return rod(name, pos(*a), pos(*b), r, m, n)


def pole(x, y, z, r, h, m, n=12, name="Post"):
    return bar((x, y, z), (x, y + h, z), r, m, n, name)


def disc(x, y, z, r, d, m, n=16):
    return bar((x, y, z), (x, y, z + d), r, m, n, "Boss")


def pipe(points, r, m, name="Rail", loop=False):
    o = bend(name, [pos(*pt) for pt in points], r, m, loop)
    if game:
        o.data.resolution_u = 2
    return o


def spin(x, y, z, section, m, n=16, name="Shell"):
    o = lathe(name, x, -z, section, m, n)
    o.location.z = y * 0.001
    return o


def ring(x, y, z, r, t, m, n=16):
    return spin(
        x,
        y,
        z,
        [(r - t, -t)] + [(r + t, -t), (r + t, t), (r - t, t), (r - t, -t)],
        m,
        n,
        "Rim",
    )


def rack(x, y, z, w, h, d, t, m, b=0):
    for i in [-1, 1]:
        p(x + i * (w - t) / 2, y, z, t, h, d, m, b)
        p(x, y + i * (h - t) / 2, z, w - 2 * t, t, d, m, b)


def wheel(x, z, top, r):
    bar((x - 11, r, z), (x + 11, r, z), r, ink, 12)
    for i in [-1, 1]:
        bar((x + i * 10, r, z), (x + i * 16, r, z), r * 0.53, zinc, 10)
        p(x + i * 14, (r + top - 5) / 2, z, 4, top - r - 5, 16, steel)
    p(x, top - 6, z, 35, 8, 34, steel)
    pole(x, top - 5, z, 10, 8, iron)


steel = zinc


def spray(x, y, z, c):
    spin(
        x,
        y,
        z,
        [
            (0, 0),
            (33, 0),
            (36, 7),
            (36, 105),
            (28, 118),
            (17, 133),
            (17, 155),
            (0, 155),
        ],
        c,
        12,
    )
    pole(x, y + 148, z, 20, 18, iron)
    p(x + 8, y + 176, z, 67, 25, 26, ivory, 3)
    p(x + 39, y + 177, z, 10, 22, 27, c)
    p(x + 26, y + 148, z, 9, 43, 12, flint, 2).rotation_euler.y = -0.26
    pole(x, y + 32, z, 36.5, 54, paper, 12)


def slat(x, y, z, w, h, d, c, angle=0):
    a = p(x, y, z, w, h, d, c)
    a.rotation_euler.x = angle
    return a
