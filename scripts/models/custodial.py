from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from fitout import *

s.name = "Custodial | Service alcove"
model("JN-98", "Linen and cleaning cart")
rubber = material("Soft grey", (0.186, 0.181, 0.163), 6)
p(0, 138, 0, 970, 52, 486, flint, 15, "Chassis")
p(0, 141, 0, 988, 18, 498, rubber, 5)
for x in [-394, 394]:
    for z in [-179, 179]:
        wheel(x, z, 114, 48)
for y in [189, 488, 781]:
    p(107, y, 0, 620, 32, 466, teal, 7)
    for i in [-1, 1]:
        p(107, y + 21, 225 * i, 620, 39, 16, teal, 3)
        p(107 + i * 302, y + 21, 0, 16, 39, 442, teal, 3)
for z in [-191, 191]:
    pipe(
        [
            (-184, 148, z),
            (-184, 829, z),
            (-165, 872, z),
            (-118, 886, z),
            (331, 886, z),
            (380, 867, z),
            (398, 826, z),
            (398, 149, z),
        ],
        15,
        steel,
    )
    for x in [-184, 398]:
        for y in [190, 487, 781]:
            pole(x, y - 28, z, 22, 66, flint)
    pipe([(-180, 731, z), (-418, 731, z), (-455, 752, z), (-465, 800, z)], 14, steel)
bar((-465, 801, -204), (-465, 801, 204), 22, ink)
# A tapered sewn laundry bag with a slack hem and tension folds.
bag = material("Ochre canvas", (0.585, 0.308, 0.034), 9, rough=0.79)
verts = []
faces = []
n = 28
for j, (y, w, d) in enumerate(
    [
        (195, 72, 156),
        (209, 102, 179),
        (294, 113, 188),
        (595, 111, 181),
        (712, 119, 201),
        (737, 120, 205),
        (741, 109, 192),
        (668, 97, 182),
    ]
):
    for i in range(n):
        a = tau * i / n

        def soft(v):
            return (1 if v > 0 else -1) * abs(v) ** 0.58

        f = 1 + 0.034 * sin(7 * a + j * 0.35)
        verts.append(
            pos(-327 + w * f * soft(cos(a)), y + 6 * sin(a * 3), -d * f * soft(sin(a)))
        )
        if j:
            a0 = n * (j - 1) + i
            b0 = n * (j - 1) + (i + 1) % n
            faces.append((a0, b0, b0 + n, a0 + n))
shape("Folds", verts, faces, bag)
p(-326, 675, 0, 201, 12, 358, iron, 3)
p(-326, 731, 0, 257, 24, 423, flint, 9)
for z in [-190, 190]:
    for x in [-405, -251]:
        p(x, 717, z, 30, 63, 26, iron, 3)
for j in range(4):
    p(243, 233 + j * 52, 0, 206, 53, 296, ivory if j % 2 else fabric, 9, "Folded towel")
    p(243, 232 + j * 52, 148, 168, 5, 4, fabric)
for i in range(3):
    for z in [-85, 84]:
        x = -76 + i * 144
        pole(x, 504, z, 65, 159, paper, 16, "Tissue")
        pole(x, 663, z, 22, 1, wood)
        pole(x, 664, z, 19, 1, iron)
for i in range(4):
    spray(-84 + 96 * i, 797, 77, [ivory, blue, yellow, red][i])
p(288, 818, 0, 115, 44, 290, fabric, 7)
p(288, 854, 0, 112, 30, 287, ivory, 4)
for x in [-163, 398]:
    bar((x, 862, -191), (x, 862, 191), 10, steel)
finish(-620, 0, -0.16)

model("JN-62", "Wringer and mop")
for x in [-162, 162]:
    for z in [-124, 124]:
        wheel(x, z, 75, 30)
p(0, 101, 0, 432, 55, 337, flint, 10)
p(0, 218, 0, 411, 202, 313, yellow, 18)
p(0, 312, 0, 436, 30, 343, yellow, 6)
p(0, 328, 0, 386, 4, 294, coffee, 1)
for z in [-159, 159]:
    for x in [-151, -85, 90, 153]:
        p(x, 222, z, 10, 165, 9, yellow, 2)
    disc(-25, 260, z - 7, 18, 16, steel)
pipe(
    [
        (-25, 260, -169),
        (-146, 214, -174),
        (-201, 181, -166),
        (-215, 177, -116),
        (-215, 177, 112),
        (-200, 181, 166),
        (-146, 214, 174),
        (-25, 260, 169),
    ],
    6,
    steel,
)
p(91, 407, 0, 186, 163, 297, flint, 8)
p(91, 486, 0, 208, 23, 315, ink, 4)
for z in [-154, 154]:
    for i in range(6):
        p(23 + i * 26, 410, z, 13, 84, 14, yellow, 2)
    disc(138, 447, z - 10, 23, 21, steel)
bar((138, 447, -158), (207, 785, -158), 10, steel)
bar((194, 716, -158), (209, 798, -158), 16, ink)
bar((-92, 351, 0), (-176, 1216, 0), 13, oak, 12)
bar((-170, 1150, 0), (-177, 1232, 0), 16, blue)
p(-91, 365, 0, 135, 53, 56, blue, 5)
for i in range(13):
    x = -167 + i * 11
    pipe(
        [
            (x, 350, 18),
            (x - 6, 362, 67),
            (x + 4, 341, 130),
            (x + 7, 302, 169),
            (x + 11, 220 + 29 * sin(i * 7.1), 176),
        ],
        6.8,
        fabric if i % 3 else ivory,
        "Yarn",
    )
finish(137, -30, 0.08)

model("JN-64", "Folding warning sign")
for sign in [-1, 1]:
    for x in [-123, 123]:
        bar((x, 9, sign * 164), (x, 606, sign * 7), 18, yellow, 8)
        p(x, 12, sign * 164, 44, 24, 39, ink, 4)

    def face(y, w, h, d, c, z=0):
        return slat(0, y, sign * (166 - y * 0.263 + z), w, h, d, c, -sign * 0.257)

    face(318, 270, 446, 28, yellow)
    face(579, 261, 44, 26, yellow)
    face(305, 224, 306, 3, ink, 15)
    face(305, 212, 294, 3, yellow, 17)
    for y, txt in [(479, "CAUTION"), (112, "WET FLOOR")]:
        a = stamp(txt, 0, -sign * (166 - y * 0.263 + 18), y, 41 if y > 200 else 34, ink)
        a.rotation_euler.x = pi / 2 + 0.257
        if sign < 0:
            a.rotation_euler.z = pi

    def stroke(a, b, r):
        def at(q):
            return (q[0], q[1], sign * (166 - q[1] * 0.263 + 20))

        bar(at(a), at(b), r, ink, 8)

    for a, b in [
        ((-82, 218), (82, 218)),
        ((-82, 218), (0, 401)),
        ((82, 218), (0, 401)),
        ((0, 326), (0, 274)),
        ((-3, 251), (3, 251)),
    ]:
        stroke(a, b, 6 if abs(a[0]) > 10 else 10)
bar((-149, 606, 0), (149, 606, 0), 17, flint)
for x in [-131, -42, 50]:
    bar((x, 606, 0), (x + 80, 606, 0), 19, yellow)
finish(643, 0, -0.14)

model("JN-54", "Pedal waste bin")
spin(
    0,
    0,
    0,
    [
        (0, 0),
        (150, 0),
        (163, 10),
        (167, 38),
        (170, 453),
        (175, 461),
        (170, 480),
        (0, 480),
    ],
    zinc,
    28,
)
for i in range(16):
    a = i * tau / 16
    pole(166 * cos(a), 54, 166 * sin(a), 5, 355, steel, 7)
for y in [22, 445, 483]:
    ring(0, y, 0, 169, 6, iron, 28)
spin(
    0,
    0,
    0,
    [(0, 471), (179, 471), (180, 494), (171, 509), (144, 520), (0, 524)],
    ivory,
    28,
)
p(0, 484, -171, 85, 83, 39, iron, 7)
p(0, 34, 180, 123, 21, 91, ink, 6)
for z in range(168, 225, 11):
    p(0, 46, z, 113, 4, 4, nickel)
p(0, 312, 169, 69, 43, 5, ink, 1)
for y in [302, 310, 318]:
    p(0, y, 172, 42, 3, 1, ivory)
finish(1080, 0, 0.14)
render("Custodial", (0, 0, 0.574), (1.17, -5.3, 2.1))
