"""Modular glazed pool architecture. Origin on the spring line or slab."""
import sys
from math import pi, cos, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from workshop import finish, block, game, material, model, render, s, shape

s.name = "Bathhouse | Gallery"
ceramic = material("Milk glaze", (0.76,0.85,0.81),4,rough=0.24,tint=1,swatch=(0.98,0.98,0.98))
blue = material("Glaze", (0.072,0.236,0.32),4,rough=0.23,tint=0.85,swatch=(0.68,0.77,0.87))
teal = material("Deep celadon", (0.049,0.134,0.177),4,rough=0.38)
edge = material("Oxidized aluminium", (0.25,0.37,0.38),5,0.58)
grout = material("Mortar", (0.24,0.27,0.24),3)


def arc(a,b,inner,outer,y0,y1,mat):
    # Scaled in game with the elliptical soffit, not the full header.
    verts = [(r*cos(t), y, r*sin(t)) for t in (a,b) for r in (inner,outer) for y in (y0,y1)]
    shape("Voussoir", verts, [(0,1,3,2),(4,6,7,5),(0,2,6,4),(1,5,7,3),
                            (0,4,5,1),(2,3,7,6)],mat,b=0 if game else 1.7)


model("BA-31","Double faced arch")
for i in range(31):
    a, b = pi*i/31, pi*(i+1)/31
    for side in (-1,1):
        y = side*355
        arc(a,b,995,1081,y-13,y+13,grout)
        arc(a+0.002,b-0.002,994,1079,y-23,y+23,ceramic if i!=15 else blue)
        arc(a,b,984,1003,y-26,y+26,blue)
        arc(a,b,1075,1091,y-17,y+17,teal)
finish(0,0,0,2100)

for x in [-1350] if game else [-1350,1350]:
    model("BA-70","Stepped impost")
    for h,w,z,m in [(24,628,12,teal),(43,672,45,blue),(12,683,72,ceramic),
                    (39,700,97,blue),(23,692,128,teal)]:
        block("Course", (0,0,z), (w,w,h),m,4)
    finish(x,0,0,1960)

model("BA-42","Recessed lightwell")
for sign in (-1,1):
    x=sign*1080
    block("Curb",(x,0,180),(160,2300,360),ceramic,6)
    block("Reveal",(x,0,22),(180,2300,44),blue,4)
    block("Glazing seat",(sign*998,0,191),(30,2000,56),edge,4)
    block("End return",(0,sign*1075,180),(2000,150,360),ceramic,5)
    block("Lip",(0,sign*1075,22),(2000,150,44),blue,4)
for i in range(-2,3):
    block("Web",(0,i*500,148),(2000,31,175),edge,3)
    block("Cap",(0,i*500,58),(2000,68,21),ceramic,4)
finish(0,0,0,3250)

model("BA-12","Bullnose edge")
block("Bed",(0,0,46),(1200,134,90),grout,2)
for i in range(6):
    x=(i-2.5)*200
    block("Coping",(x,0,90),(196,154,60),ceramic,6 if game else 13)
    block("Depth band",(x,60,39),(196,29,68),blue,0 if game else 4)
    for y in (-42,-19):
        block("Grip",(x,y,120),(185,8,4),teal,0)
finish(0,-520,0)

if not game:
    model("Surround","Portico")
    for x in (-1350,1350):
        block("Column",(x,0,980),(613,616,1960),ceramic,6)
        block("Frieze",(x,0,2675),(695,695,1150),ceramic,6)
    for i in range(31):
        x=1000*cos(i*pi/31)
        x1=1000*cos((i+1)*pi/31)
        verts=[(a,y,z) for a,h in ((x,2100+1000*sin(i*pi/31)),(x1,2100+1000*sin((i+1)*pi/31)))
               for z in (h,3250) for y in (-350,350)]
        shape("Lintel",verts,[(0,2,6,4),(1,5,7,3),(0,4,5,1),(2,3,7,6)],ceramic)
    finish(0,0,0)
render("Bathhouse", (0,0,1.79), (3.94,-11.6,2.82))
