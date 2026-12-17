"""The player in the glass. Y points toward the mirror, Z is up, mm."""
import sys
from math import cos, sin, pi, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import bend, finish, game, material, model, render, s, shape

s.name = "Silver | Reflected player"
model("SG-18", "Unidentified operator")
# The bake's layer byte identifies the motion group, not a surface atlas.
face = material("Carbon", (0.013, 0.015, 0.016), 1, 0.12, 0.31)
coat = material("Waxed cotton", (0.023, 0.024, 0.022), 2)
velvet = material("Binding", (0.008, 0.009, 0.011), 2)
trouser = material("Drill", (0.014, 0.015, 0.017), 3)
sleeve = material("Sleeve", (0.019, 0.021, 0.02), 4)
glove = material("Glove", (0.011, 0.013, 0.013), 4)


def sculpt(label, rows, mat, side=1, folds=0, count=24):
    verts, faces = [], []
    for j, (h,x,y,w,d) in enumerate(rows):
        for i in range(count):
            t = tau*i/count
            f = 1 + folds*(sin(7*t + 0.006*h) + 0.55*sin(12*t-0.011*h))
            verts.append((side*x + w*cos(t)*f, y + d*sin(t)*f, h))
            if j:
                a = (j-1)*count + i
                b = (j-1)*count + (i+1)%count
                faces.append((a,b,b+count,a+count))
    faces += [tuple(reversed(range(count))),tuple(range(len(verts)-count,len(verts)))]
    o=shape(label,verts,faces,mat)
    for p in o.data.polygons:
        p.use_smooth=True
    return o


sculpt("Blank head",[(1576,0,83,15,29),(1585,0,71,42,55),(1604,0,57,59,77),
    (1647,0,37,76,103),(1694,0,28,86,113),(1741,0,21,91,116),
    (1774,0,17,84,107),(1802,0,17,66,85),(1820,0,16,42,54),(1828,0,16,12,16)], face, count=36)
sculpt("Neck",[(1460,0,-17,81,88),(1565,0,2,60,68),(1650,0,14,67,78)],face)
sculpt("Field coat",[(788,0,-9,184,135),(806,0,-12,189,137),(918,0,-9,170,126),
    (982,0,0,179,129),(1018,0,2,166,123),(1156,0,0,160,120),(1266,0,0,191,136),
    (1362,0,1,219,144),(1412,0,-5,227,126),(1440,0,-14,212,113),
    (1488,0,-17,123,94),(1506,0,-16,85,76)],coat,folds=0.031)
sculpt("Collar",[(1466,0,0,111,103),(1497,0,-8,101,100),(1550,0,-13,95,93),
    (1561,0,-12,99,94)],velvet,folds=0.026)
bend("Placket",[(1,130,801),(3,120,957),(1,119,1140),(0,145,1360),(0,92,1490)],6,velvet)
for side in (-1,1):
    sculpt("Boot",[(0,138,51,67,148),(24,138,52,69,149),(48,138,57,66,139),
        (82,138,26,61,109),(138,137,-4,49,69)],trouser,side)
    sculpt("Leg",[(74,138,-7,70,84),(117,139,-2,78,82),(153,139,-9,67,74),
        (336,124,-13,74,85),(452,117,8,64,77),(489,116,21,74,88),
        (531,113,20,76,80),(748,97,0,86,101),(902,87,-9,96,110)],trouser,side,0.047)
    sculpt("Sleeve",[(724,266,48,45,48),(742,266,46,53,55),(806,264,34,53,63),
        (838,265,29,64,65),(997,260,-8,73,75),(1060,261,-24,64,70),
        (1102,256,-25,71,83),(1151,250,-21,63,74),(1344,211,-4,83,102),
        (1404,196,-6,71,91),(1447,177,-10,41,63)],sleeve,side,0.051)
    sculpt("Palm",[(634,266,55,27,44),(677,270,57,36,54),(756,266,47,36,42)],glove,side)
    for j in range(5):
        y=18+j*22
        h=[559,535,528,548,589][j]
        sculpt("Digit",[(h,243,y+7,5,6),(h+12,251,y+5,10,9),(605,268,y,10,11),
            (644,272,y,12,12),(680,266,y-4,12,13)],glove,side,count=10)
finish(0,0,pi)
render("Silver", (0,0,1.08), (1.21,-6.8,1.47))
