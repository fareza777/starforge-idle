"""
nav_models_b.py - hand-modelled ship hardpoint parts for the 14 slot_* icons
(Ship Builder upgrade list). One recognisable part per slot, see src/data/shipEvolution.ts.
Conventions as nav_models_a: Z up, front = -Y, camera front-right-above.
"""
import math
import random

import bmesh

import icon_kit as K
from nav_kit import bolts, hexagon


# ------------------------------------------------------------------------------ turret
def slot_turret(m):
    K.cyl(0.95, 0.2, loc=(0, 0, 0.1), mat=m.hull, n=48, bevel=0.02)
    K.torus(0.95, 0.04, loc=(0, 0, 0.16), mat=m.gold, n=48, m=8)
    K.cyl(0.78, 0.12, loc=(0, 0, 0.26), mat=m.dark, n=48)
    with K.grp(loc=(0, 0, 0.3), rot=(0, 0, 116)):
        K.box((1.05, 1.2, 0.5), loc=(0, -0.05, 0.3), mat=m.paint, bevel=0.12, seg=3)
        K.box((0.9, 0.5, 0.36), loc=(0, 0.55, 0.28), rot=(-28, 0, 0), mat=m.paint, bevel=0.08)
        K.box((1.12, 0.6, 0.12), loc=(0, -0.2, 0.52), mat=m.hull, bevel=0.03)
        K.box((0.2, 0.08, 0.06), loc=(0.3, 0.2, 0.58), mat=m.glow, bevel=0.0)
        for sx in (-1, 1):
            K.box((0.08, 0.9, 0.3), loc=(0.55 * sx, -0.05, 0.3), mat=m.hull, bevel=0.02)
            with K.grp(loc=(0.2 * sx, 0.65, 0.33), rot=(-78, 0, 0)):
                K.cyl(0.13, 0.42, loc=(0, 0, 0.1), mat=m.dark, n=24, bevel=0.01)
                K.cyl(0.07, 1.5, loc=(0, 0, 0.9), mat=m.steel, n=20)
                K.cyl(0.1, 0.18, loc=(0, 0, 1.6), mat=m.dark, n=20, bevel=0.01)
                for z in (0.5, 1.0):
                    K.cyl(0.09, 0.05, loc=(0, 0, z), mat=m.gold, n=20)
                K.cyl(0.06, 0.04, loc=(0, 0, 1.7), mat=m.hot, n=16)


# ------------------------------------------------------------------------------ missile
def _missile(m, length=0.9, r=0.1):
    K.cyl(r, length, loc=(0, 0, length / 2), mat=m.light, n=20)
    K.cyl(r, 0.3, loc=(0, 0, length + 0.15), r2=0.0, mat=m.paint, n=20)
    K.cyl(r * 1.02, 0.06, loc=(0, 0, length * 0.7), mat=m.paint, n=20)
    for i in range(4):
        K.box((0.02, r * 2.6, 0.18), loc=(0, 0, 0.1), rot=(0, 0, 45 + 90 * i), mat=m.dark, bevel=0.0)


def slot_missile(m):
    with K.grp():
        with K.grp(loc=(0, 0, 0.75), rot=K.aim((0.25, -0.85, 0.7))):
            K.box((1.35, 1.35, 1.1), loc=(0, 0, -0.1), mat=m.paint, bevel=0.06)
            K.box((1.15, 1.15, 0.06), loc=(0, 0, 0.47), mat=m.dark, bevel=0.01)
            K.box((1.45, 0.16, 1.15), loc=(0, -0.62, -0.1), mat=m.hull, bevel=0.02)
            K.box((0.12, 1.42, 0.14), loc=(0, 0, -0.58), mat=m.gold, bevel=0.02)
            for ix in range(3):
                for iy in range(3):
                    x, y = -0.38 + ix * 0.38, -0.38 + iy * 0.38
                    K.cyl(0.15, 0.08, loc=(x, y, 0.49), mat=m.steel, n=24)
                    K.cyl(0.115, 0.1, loc=(x, y, 0.5), mat=m.rubber, n=24)
                    if (ix + iy) % 2 == 0:
                        K.cyl(0.1, 0.22, loc=(x, y, 0.62), r2=0.0, mat=m.paint, n=20)
            K.box((0.3, 0.06, 0.14), loc=(0.4, -0.72, 0.2), mat=m.hazard, bevel=0.0)
        K.box((1.3, 1.3, 0.2), loc=(0, 0.35, 0.0), mat=m.hull, bevel=0.03)
    # a launched missile streaking out with exhaust
    with K.grp(loc=(-0.75, -0.9, 1.75), rot=K.aim((-0.5, -0.35, 0.8))):
        _missile(m, 0.75, 0.1)
        K.cyl(0.1, 0.8, loc=(0, 0, -0.4), r2=0.03, mat=m.plume(K._hex('#ff9a3c'), 2.5, axis=(2, 0.4, -0.4)), n=16)


# ------------------------------------------------------------------------------ shield
def slot_shield(m):
    R, s = 2.3, 0.33
    with K.grp(loc=(0, 0, 0.9), rot=(70, 0, 30)):
        for q in range(-2, 3):
            for r in range(-2, 3):
                if abs(q + r) > 2:
                    continue
                x, y = s * math.sqrt(3) * (q + r / 2), s * 1.5 * r
                n = K.Vector((x, y, R)).normalized()
                with K.grp(loc=tuple(n * R - K.Vector((0, 0, R))), rot=K.aim(n)):
                    hexagon(s * 0.92, 0.025, mat=m.holo, bevel=0.0)
                    ap = s * 0.92 * math.cos(math.radians(30))
                    for i in range(6):
                        a = math.radians(60 * i)
                        K.box((s * 0.95, 0.035, 0.05), loc=(ap * math.cos(a), ap * math.sin(a), 0),
                              rot=(0, 0, 60 * i + 90), mat=m.glow, bevel=0.0)
        # emitter node below the shield
        with K.grp(loc=(0, -1.15, -0.25)):
            K.cyl(0.32, 0.3, rot=(90, 0, 0), mat=m.hull, n=32, bevel=0.02)
            K.cyl(0.36, 0.06, loc=(0, 0.05, 0), rot=(90, 0, 0), mat=m.gold, n=32)
            K.cyl(0.18, 0.4, loc=(0, 0, 0.3), mat=m.steel, n=24, bevel=0.01)
            K.sph(0.16, loc=(0, 0, 0.55), mat=m.hot)
    K.cyl(0.55, 0.16, loc=(0.0, -0.1, 0.0), mat=m.hull, n=6, bevel=0.02)


# ------------------------------------------------------------------------------ mining
def slot_mining(m):
    d = K.Vector((0.9, -0.2, -0.4)).normalized()
    o = K.Vector((-0.85, 0.2, 0.95))
    laser = m.emit('#ff5a00', 2.0)
    core = m.emit('#ffd070', 3.2)
    halo = m.plume(K._hex('#ff5000'), 3.5)
    with K.grp(loc=tuple(o), rot=K.aim(d)):
        K.cyl(0.44, 1.0, loc=(0, 0, -0.55), mat=m.hull, n=6, bevel=0.03)
        for z in (-0.9, -0.55, -0.2):
            K.cyl(0.465, 0.1, loc=(0, 0, z), mat=m.paint, n=6)
        K.cyl(0.34, 0.2, loc=(0, 0, 0.05), r2=0.24, mat=m.dark, n=32)
        K.torus(0.23, 0.055, loc=(0, 0, 0.16), mat=m.gold, n=32, m=8)
        K.cyl(0.19, 0.04, loc=(0, 0, 0.17), mat=core, n=32)
        for i in range(3):
            a = math.radians(90 + 120 * i)
            c, s = math.cos(a), math.sin(a)
            K.bar((0.34 * c, 0.34 * s, -0.05), (0.15 * c, 0.15 * s, 0.6), 0.09, 0.09, mat=m.steel)
    rock_c = o + d * 2.0
    hit = rock_c - d * 0.4
    a = o + d * 0.2
    K.rod(a, hit, 0.04, mat=core)
    K.rod(a, hit, 0.075, mat=laser)
    K.rod(a, hit, 0.22, mat=halo, n=24)
    K.rock(0.46, loc=tuple(rock_c), mat=K.pbr((0.2, 0.16, 0.13), rough=0.75, noise_amt=0.3), seed=4, amp=0.3)
    K.sph(0.2, loc=tuple(hit), mat=core)
    K.sph(0.42, loc=tuple(hit), mat=halo)
    for i, (dx, dy, dz) in enumerate(((0.1, -0.15, 0.38), (0.38, -0.05, 0.12), (0.15, -0.38, -0.12))):
        tip = K.Vector((dx, dy, dz))
        K.cyl(0.08, 0.3, loc=tuple(rock_c + tip * 0.95), rot=K.aim(tip), r2=0.0, mat=m.glow, n=6)


# ------------------------------------------------------------------------------ armor
def slot_armor(m):
    for i, (z, ry) in enumerate(((0.0, 0), (0.32, 0), (0.64, 0))):
        w = 1.9 - i * 0.3
        with K.grp(loc=(-0.1 * i, 0.1 * i, z)):
            pts = [(-w / 2, -0.75), (w / 2 - 0.25, -0.75), (w / 2, -0.5), (w / 2, 0.75), (-w / 2 + 0.25, 0.75), (-w / 2, 0.5)]
            K.prism(pts, 0.26, mat=m.light if i == 2 else m.hull, bevel=0.04)
            K.box((w - 0.1, 0.06, 0.04), loc=(0, -0.74, 0.0), mat=m.dark, bevel=0.0)
            bolts([(x, y, 0.14) for x in (-w / 2 + 0.18, w / 2 - 0.18) for y in (-0.5, 0.5)], r=0.045, mat=m.gold)
    # reactive bricks on the top slab
    for ix in range(3):
        for iy in range(2):
            K.box((0.34, 0.42, 0.12), loc=(-0.55 + ix * 0.38, -0.05 + iy * 0.46 + 0.2, 0.84), mat=m.steel, bevel=0.02)
    K.box((0.9, 0.12, 0.03), loc=(-0.15, -0.55, 0.8), mat=m.hazard, bevel=0.0)
    K.box((0.18, 0.06, 0.04), loc=(0.45, -0.55, 0.8), mat=m.glow, bevel=0.0)


# ------------------------------------------------------------------------------ engine
def slot_engine(m):
    with K.grp(rot=K.aim((-0.75, -0.65, 0.05))):
        prof = [(0.0, -1.1), (0.4, -1.1), (0.55, -0.9), (0.55, -0.15), (0.45, 0.0)]
        K.lathe(prof, mat=m.hull, n=48)
        for z in (-0.8, -0.55, -0.3):
            K.torus(0.56, 0.04, loc=(0, 0, z), mat=m.gold if z == -0.55 else m.dark, n=48, m=8)
        for i in range(6):
            a = math.radians(60 * i)
            K.box((0.1, 0.08, 0.7), loc=(0.56 * math.cos(a), 0.56 * math.sin(a), -0.55), rot=(0, 0, 60 * i),
                  mat=m.steel, bevel=0.01)
        bell = [(0.4, 0.0), (0.62, 0.45), (0.66, 0.5), (0.6, 0.5), (0.36, 0.06), (0.0, 0.04)]
        K.lathe(bell, mat=m.dark, n=48)
        K.torus(0.64, 0.035, loc=(0, 0, 0.49), mat=m.gold, n=48, m=8)
        K.cyl(0.36, 0.02, loc=(0, 0, 0.08), mat=m.hot, n=32)
        for i in range(10):
            a = 36 * i
            K.box((0.3, 0.04, 0.02), loc=(0.17 * math.cos(math.radians(a)), 0.17 * math.sin(math.radians(a)), 0.1),
                  rot=(0, 25, a), mat=m.dark, bevel=0.0)
        K.cyl(0.58, 1.5, loc=(0, 0, 1.2), r2=0.2, mat=m.plume(strength=3.2, axis=(2, -0.75, 0.75)), n=32)
        K.cyl(0.26, 0.7, loc=(0, 0, 0.75), r2=0.05, mat=m.plume(K._mix(m.accent, (1, 1, 1), 0.5), 3.0, axis=(2, -0.35, 0.35)), n=24)


# ------------------------------------------------------------------------------ radar
def slot_radar(m):
    K.cyl(0.6, 0.18, loc=(0, 0, 0.09), mat=m.hull, n=40, bevel=0.02)
    K.torus(0.6, 0.03, loc=(0, 0, 0.14), mat=m.gold, n=40, m=8)
    K.cyl(0.18, 0.6, loc=(0, 0, 0.45), mat=m.steel, n=24)
    for sx in (-1, 1):
        K.box((0.08, 0.2, 0.5), loc=(0.28 * sx, 0, 0.85), mat=m.dark, bevel=0.015)
    K.box((0.64, 0.24, 0.1), loc=(0, 0, 0.62), mat=m.dark, bevel=0.015)
    with K.grp(loc=(0, 0, 1.05), rot=K.aim((-0.35, -0.75, 0.55))):
        k = 0.55
        outer = [(r, k * r * r) for r in (0.0, 0.25, 0.5, 0.75, 0.95)]
        inner = [(r, k * r * r + 0.06) for r in (0.93, 0.75, 0.5, 0.25, 0.0)]
        K.lathe(outer + inner, mat=m.paint, n=56)
        K.torus(0.95, 0.045, loc=(0, 0, k * 0.9), mat=m.gold, n=56, m=8)
        for i in range(8):
            a = math.radians(45 * i)
            K.box((0.5, 0.035, 0.03), loc=(0.55 * math.cos(a), 0.55 * math.sin(a), k * 0.3 + 0.07), rot=(0, -30, 45 * i),
                  mat=m.light, bevel=0.0)
        for i in range(3):
            a = math.radians(90 + 120 * i)
            K.rod((0.9 * math.cos(a), 0.9 * math.sin(a), k * 0.81 + 0.04), (0, 0, 0.8), 0.022, mat=m.steel)
        K.cyl(0.07, 0.2, loc=(0, 0, 0.85), mat=m.dark, n=16)
        K.sph(0.07, loc=(0, 0, 0.97), mat=m.hot)
        for i, rr in enumerate((0.45, 0.7)):
            K.torus(rr, 0.022, loc=(0, 0, 1.15 + 0.25 * i), arc=120, start=30, mat=m.glow, n=32, m=6)
            K.torus(rr, 0.022, loc=(0, 0, 1.15 + 0.25 * i), arc=120, start=210, mat=m.glow, n=32, m=6)


# ------------------------------------------------------------------------------ drone
def slot_drone(m):
    with K.grp(rot=(12, -8, 20)):
        K.sph(0.5, scale=(1, 1.15, 0.5), mat=m.hull)
        K.sph(0.3, loc=(0, 0.05, 0.16), scale=(1, 1.1, 0.6), mat=m.glass)
        K.sph(0.16, loc=(0, 0.05, 0.2), mat=m.glow)
        K.cyl(0.52, 0.08, loc=(0, 0, -0.02), mat=m.paint, n=40)
        K.cyl(0.12, 0.12, loc=(0, -0.55, -0.02), rot=(90, 0, 0), mat=m.dark, n=20)
        K.cyl(0.08, 0.02, loc=(0, -0.62, -0.02), rot=(90, 0, 0), mat=m.hot, n=20)
        K.cyl(0.04, 0.5, loc=(0, -0.45, -0.22), rot=(90, 0, 0), mat=m.steel, n=12)
        for i in range(4):
            a = math.radians(45 + 90 * i)
            c, s = math.cos(a), math.sin(a)
            K.bar((0.4 * c, 0.4 * s, 0), (0.85 * c, 0.85 * s, 0.05), 0.1, 0.07, mat=m.dark)
            with K.grp(loc=(1.05 * c, 1.05 * s, 0.08)):
                K.torus(0.32, 0.06, mat=m.paint, n=40, m=10)
                K.cyl(0.33, 0.14, mat=m.hull, n=40)
                K.cyl(0.27, 0.16, mat=m.rubber, n=40)
                K.cyl(0.07, 0.2, mat=m.steel, n=16)
                for k in range(3):
                    K.box((0.5, 0.07, 0.015), loc=(0, 0, 0.06), rot=(8, 0, 60 * k + 15), mat=m.steel, bevel=0.0)
                K.cyl(0.05, 0.03, loc=(0.36, 0, 0.0), rot=(0, 90, 0), mat=m.glow, n=12)


# ------------------------------------------------------------------------------ lance
def slot_lance(m):
    with K.grp(rot=K.aim((-0.85, -0.25, 0.48))):
        K.box((0.75, 0.8, 0.8), loc=(0, 0, -1.3), mat=m.hull, bevel=0.06)
        K.box((0.82, 0.4, 0.34), loc=(0, 0, -1.3), mat=m.gold, bevel=0.03)
        K.cyl(0.14, 2.6, loc=(0, 0, 0.1), mat=m.glow, n=20)
        for sx in (-1, 1):
            K.box((0.12, 0.3, 2.5), loc=(0.2 * sx, 0, 0.1), mat=m.steel, bevel=0.015)
        for i in range(6):
            K.torus(0.32, 0.1, loc=(0, 0, -0.75 + i * 0.36), mat=m.copper, n=32, m=10)
            K.torus(0.3, 0.035, loc=(0, 0, -0.75 + i * 0.36 + 0.17), mat=m.glow, n=32, m=6)
        for sx in (-1, 1):
            K.bar((0.15 * sx, 0, 1.3), (0.3 * sx, 0, 1.75), 0.1, 0.16, mat=m.dark)
            K.box((0.08, 0.12, 0.08), loc=(0.3 * sx, 0, 1.78), mat=m.hot, bevel=0.0)
        K.sph(0.24, loc=(0, 0, 1.8), mat=m.hot)
        K.sph(0.4, loc=(0, 0, 1.8), mat=m.holo)


# ------------------------------------------------------------------------------ capacitor
def slot_capacitor(m):
    K.box((2.3, 1.0, 0.18), loc=(0, 0, 0.09), mat=m.hull, bevel=0.03)
    K.box((2.34, 0.08, 0.08), loc=(0, -0.5, 0.18), mat=m.gold, bevel=0.01)
    xs = (-0.72, 0.0, 0.72)
    for x in xs:
        K.cyl(0.3, 1.15, loc=(x, 0, 0.75), mat=m.dark, n=40, bevel=0.02)
        for z in (0.42, 0.75, 1.08):
            K.cyl(0.31, 0.07, loc=(x, 0, z), mat=m.glow, n=40)
        K.cyl(0.33, 0.08, loc=(x, 0, 0.2), mat=m.steel, n=40, bevel=0.01)
        K.cyl(0.33, 0.1, loc=(x, 0, 1.33), mat=m.steel, n=40, bevel=0.015)
        K.cyl(0.12, 0.2, loc=(x, 0, 1.47), mat=m.copper, n=20, bevel=0.01)
        K.cyl(0.05, 0.1, loc=(x, 0, 1.6), mat=m.gold, n=12)
    for a, b in zip(xs, xs[1:]):
        K.tube([(a, 0, 1.55), ((a + b) / 2, 0, 1.75), (b, 0, 1.55)], 0.035, mat=m.copper)
    zig = [(-0.72, -0.05, 1.68), (-0.5, -0.05, 1.9), (-0.3, -0.05, 1.78), (-0.12, -0.05, 2.0), (0.0, -0.05, 1.68)]
    K.tube(zig, 0.022, mat=m.hot, smooth=False)
    for sx in (-1, 1):
        K.box((0.1, 0.1, 1.4), loc=(1.1 * sx, 0.38, 0.85), mat=m.steel, bevel=0.015)
    K.box((2.3, 0.1, 0.1), loc=(0, 0.38, 1.5), mat=m.steel, bevel=0.015)


# ------------------------------------------------------------------------------ cargo pod
def slot_cargo_pod(m):
    with K.grp(rot=(0, 0, -18)):
        with K.grp(rot=(0, 90, 0)):
            prof = [(0.0, -1.25), (0.3, -1.2), (0.5, -1.0), (0.55, -0.7), (0.55, 0.7), (0.5, 1.0), (0.3, 1.2), (0.0, 1.25)]
            K.lathe(prof, mat=m.light, n=48)
            for z in (-0.65, 0.0, 0.65):
                K.torus(0.56, 0.05, loc=(0, 0, z), mat=m.paint, n=48, m=10)
            K.cyl(0.18, 0.1, loc=(0, 0, 1.22), mat=m.glow, n=24)
            K.cyl(0.2, 0.06, loc=(0, 0, -1.22), mat=m.dark, n=24)
        K.box((1.0, 0.05, 0.3), loc=(0.15, -0.55, 0.0), mat=m.hazard, bevel=0.0)
        K.box((0.35, 0.04, 0.35), loc=(-0.35, -0.56, 0.0), mat=m.hull, bevel=0.01)
        K.box((0.1, 0.03, 0.06), loc=(-0.35, -0.58, 0.08), mat=m.glow, bevel=0.0)
        # magnetic clamp pylon on top
        K.box((1.3, 0.3, 0.16), loc=(0, 0, 0.66), mat=m.hull, bevel=0.03)
        K.box((0.5, 0.36, 0.5), loc=(0, 0, 0.95), mat=m.dark, bevel=0.04)
        for x in (-0.5, 0.5):
            K.box((0.18, 0.62, 0.24), loc=(x, 0, 0.6), mat=m.gold, bevel=0.03)
            K.cyl(0.08, 0.05, loc=(x, -0.33, 0.6), rot=(90, 0, 0), mat=m.glow, n=16)


# ------------------------------------------------------------------------------ point defense
def slot_point_def(m):
    K.cyl(0.62, 0.2, loc=(0, 0, 0.1), mat=m.hull, n=40, bevel=0.02)
    K.torus(0.62, 0.035, loc=(0, 0, 0.16), mat=m.gold, n=40, m=8)
    K.box((0.5, 0.7, 0.7), loc=(0, 0.1, 0.55), mat=m.paint, bevel=0.05)
    # radome
    K.cyl(0.45, 0.6, loc=(0, 0.1, 1.15), mat=m.light, n=40)
    K.shell(0.45, loc=(0, 0.1, 1.45), cuts=[((0, 0, 0), (0, 0, 1))], mat=m.light)
    K.torus(0.46, 0.03, loc=(0, 0.1, 0.88), mat=m.dark, n=40, m=8)
    K.box((0.3, 0.04, 0.08), loc=(0.0, -0.36, 1.3), mat=m.glow, bevel=0.0)
    # rotary gun cluster
    with K.grp(loc=(0, -0.25, 0.65), rot=K.aim((-0.55, -0.75, 0.3))):
        K.cyl(0.2, 0.45, loc=(0, 0, 0.1), mat=m.dark, n=24, bevel=0.02)
        for i in range(6):
            a = math.radians(60 * i)
            K.cyl(0.04, 1.2, loc=(0.11 * math.cos(a), 0.11 * math.sin(a), 0.85), mat=m.steel, n=12)
        for z in (0.6, 1.0, 1.42):
            K.cyl(0.17, 0.06, loc=(0, 0, z), mat=m.dark if z < 1.4 else m.gold, n=24)
        K.cyl(0.12, 0.04, loc=(0, 0, 1.47), mat=m.hot, n=24)
    K.box((0.4, 0.3, 0.35), loc=(0.35, 0.35, 0.4), mat=m.hull, bevel=0.03)


# ------------------------------------------------------------------------------ reactor
def slot_reactor(m):
    hexagon(0.95, 0.2, loc=(0, 0, 0.1), mat=m.hull, bevel=0.03)
    hexagon(0.98, 0.04, loc=(0, 0, 0.21), mat=m.gold, bevel=0.0)
    for i in range(3):
        a = math.radians(90 + 120 * i)
        K.bar((0.75 * math.cos(a), 0.75 * math.sin(a), 0.2), (0.6 * math.cos(a), 0.6 * math.sin(a), 0.75), 0.12, 0.12, mat=m.steel)
    with K.grp(loc=(0, 0, 1.05), rot=(58, 0, 30)):
        K.torus(0.72, 0.22, mat=m.hull, n=64, m=20)
        for i in range(12):
            a = 30 * i
            with K.grp(rot=(0, 0, a)):
                K.box((0.12, 0.6, 0.6), loc=(0.72, 0, 0), mat=m.gold if i % 3 == 0 else m.dark, bevel=0.02)
        K.torus(0.72, 0.235, arc=8, start=12, mat=m.glow, n=4, m=20)
        K.torus(0.5, 0.025, mat=m.glow, n=48, m=6)
        K.torus(0.95, 0.025, mat=m.glow, n=64, m=6)
    K.sph(0.3, loc=(0, 0, 1.05), mat=m.hot)
    K.sph(0.44, loc=(0, 0, 1.05), mat=m.holo_soft)
    K.torus(0.42, 0.02, loc=(0, 0, 1.05), rot=(-30, 40, 0), mat=m.glow, n=40, m=6)


# ------------------------------------------------------------------------------ cloaking
def _keep_negative_x(obj, x=0.0):
    """Slice a mesh object at local x and keep only its -X half (capped)."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    K._bisect(bm, (x, 0, 0), (1, 0, 0), keep_positive=False)
    bm.to_mesh(obj.data)
    bm.free()
    return obj


def _profile_r(prof, z):
    for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
        if z0 <= z <= z1 and z1 > z0:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return 0.0


def slot_cloaking(m):
    rnd = random.Random(7)
    hexagon(0.85, 0.18, loc=(0, 0, 0.09), mat=m.hull, bevel=0.025)
    hexagon(0.88, 0.04, loc=(0, 0, 0.2), mat=m.glow, bevel=0.0)
    prof = [(0.0, 0.2), (0.6, 0.2), (0.72, 0.65), (0.42, 1.45), (0.0, 1.62)]
    # solid faceted emitter: only the -X half stays solid, the +X half dissolves
    _keep_negative_x(K.lathe(prof, mat=m.hull, n=6, flat=True, phase=math.radians(90)))
    seam = [(0.01, _profile_r(prof, z) * 0.99, z) for z in (0.21, 0.65, 1.45)] + [(0.01, 0.0, 1.61)]
    seam += [(x, -y, z) for x, y, z in reversed(seam[:-1])]
    K.tube(seam, 0.03, mat=m.hot, smooth=False)
    for z in (0.45, 0.9, 1.25):
        r = _profile_r(prof, z)
        K.box((r * 0.8, 0.03, 0.04), loc=(-r * 0.44, -r * 0.765, z), rot=(0, 0, -30), mat=m.glow, bevel=0.0)
    # refractive hex shards peeling off the dissolving half
    for z in [0.3 + 0.16 * i for i in range(8)]:
        r = _profile_r(prof, z)
        for ang in range(-80, 81, 22):
            drift = (1.0 - abs(ang) / 100.0) * rnd.uniform(0.05, 0.55)
            a = math.radians(ang + rnd.uniform(-6, 6))
            n = K.Vector((math.cos(a), math.sin(a), 0.15))
            pos = (r + drift) * K.Vector((math.cos(a), math.sin(a), 0)) + K.Vector((drift * 0.6, 0, z + rnd.uniform(-0.04, 0.04)))
            size = 0.11 * (1.0 - drift * 0.9) + 0.02
            mat = rnd.choice((m.glass, m.glass, m.holo, m.holo_soft)) if drift > 0.15 else m.hull
            tilt = K.aim(n + K.Vector((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(-0.4, 0.4))))
            hexagon(size, 0.025, loc=tuple(pos), rot=tilt, mat=mat, bevel=0.004)
    # shimmering distortion shell over the cloaked side + emitter crystal
    K.shell(1.05, loc=(0, 0, 0.9), scale=(1, 1, 0.95), cuts=[((0, 0, 0), (1, 0, 0))], mat=m.glass)
    K.torus(1.0, 0.018, loc=(0, 0, 0.9), rot=(0, 90, 0), arc=180, start=-90, mat=m.holo, n=40, m=6)
    K.sph(0.17, loc=(0, 0, 1.88), scale=(1, 1, 1.6), seg=6, rings=2, mat=m.hot, flat=True)


BUILDERS = {
    'slot_turret': (slot_turret, '#f97316'),
    'slot_missile': (slot_missile, '#ef4444'),
    'slot_shield': (slot_shield, '#3b82f6'),
    'slot_mining': (slot_mining, '#f59e0b'),
    'slot_armor': (slot_armor, '#94a3b8'),
    'slot_engine': (slot_engine, '#0ea5e9'),
    'slot_radar': (slot_radar, '#818cf8'),
    'slot_drone': (slot_drone, '#10b981'),
    'slot_lance': (slot_lance, '#22d3ee'),
    'slot_capacitor': (slot_capacitor, '#facc15'),
    'slot_cargo_pod': (slot_cargo_pod, '#f59e0b'),
    'slot_point_def': (slot_point_def, '#f43f5e'),
    'slot_reactor': (slot_reactor, '#38bdf8'),
    'slot_cloaking': (slot_cloaking, '#a855f7'),
}
