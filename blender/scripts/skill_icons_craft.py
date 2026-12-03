"""Skill icon builders - production / crafting skills (10). Each builder takes a Palette `P`."""
import math
import random

import bmesh
from mathutils import Vector

from icon_kit import _finish, aim, bar, box, cyl, grp, lathe, prism, ring_of, rod, sph, torus, tube


def _ingot(loc, rot, mat, s=1.0):
    pts = [(-0.55 * s, 0), (0.55 * s, 0), (0.42 * s, 0.28 * s), (-0.42 * s, 0.28 * s)]
    with grp(loc=loc, rot=rot):
        prism(pts, 0.42 * s, rot=(90, 0, 0), mat=mat, bevel=0.03)


def ore_refining(P):
    """Tilted plasma crucible pouring a molten stream onto freshly cast ingots."""
    molten = P.light((1.0, 0.38, 0.04), 5.0)
    with grp(loc=(-0.35, 0.1, 0.75), rot=(0, 38, -10)):
        lathe([(0, -0.55), (0.5, -0.55), (0.66, -0.3), (0.72, 0.45), (0.78, 0.5), (0.78, 0.58), (0.6, 0.58),
               (0.55, 0.45), (0.5, -0.35), (0, -0.35)], mat=P.dark, n=8, flat=True, bevel=0.02, phase=math.pi / 8)
        torus(0.74, 0.05, loc=(0, 0, 0.52), mat=P.gold, n=8, m=8, start=22.5)
        cyl(0.55, 0.04, loc=(0, 0, 0.38), mat=molten, n=32)
        for z in (-0.1, 0.2):
            cyl(0.73, 0.08, loc=(0, 0, z), mat=P.acc, n=8, flat=True)
        for sy in (-1, 1):
            cyl(0.12, 0.3, loc=(0, 0.78 * sy, 0.05), rot=(90, 0, 0), mat=P.steel, n=16)
            bar((0, 0.9 * sy, 0.05), (0.2, 0.95 * sy, -0.95), 0.14, 0.1, mat=P.hull)
    lip = Vector((0.33, 0.02, 1.2))
    tube([tuple(lip), (0.6, 0.0, 1.0), (0.72, -0.02, 0.4), (0.74, -0.05, -0.35)], 0.075, molten)
    sph(0.13, loc=(0.74, -0.05, -0.38), mat=molten)
    _ingot((0.75, -0.1, -0.7), (0, 0, -15), molten, 1.0)
    _ingot((-0.35, -0.25, -0.75), (0, 0, 10), P.gold, 0.95)
    _ingot((-0.15, -0.2, -0.45), (0, 0, -5), P.gold, 0.85)


def _bent_plate(w, d, t, bend, mat, loc, rot):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=16, y_segments=2, size=0.5)
    geom = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in [e for e in geom['geom'] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z += 1.0
    for v in bm.verts:
        x = v.co.x * w
        v.co = Vector((x, v.co.y * d, (v.co.z - 0.5) * t - bend * (x / (w / 2)) ** 2))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, 'plate', mat, loc, rot, bevel=0.015)


def hull_forging(P):
    """Forge hammer striking a curved hull plate on a heavy press anvil, sparks flying."""
    lathe([(0, -1.0), (0.85, -1.0), (0.85, -0.85), (0.55, -0.75), (0.45, -0.45), (0.95, -0.35), (1.0, -0.2),
           (0, -0.2)], mat=P.dark, n=4, flat=True, bevel=0.03, phase=math.pi / 4)
    box((1.36, 1.36, 0.08), loc=(0, 0, -0.52), rot=(0, 0, 45), mat=P.acc_dark, bevel=0.01)
    _bent_plate(1.6, 0.9, 0.1, 0.18, P.steel, (0, 0, 0.0), (0, 0, 30))
    box((0.9, 0.4, 0.04), loc=(-0.05, 0.05, 0.03), rot=(0, 0, 30), mat=P.acc, bevel=0.01)
    hot = P.light((1.0, 0.5, 0.1), 5.0)
    sph(0.18, loc=(0.25, -0.1, 0.06), scale=(1.6, 1.0, 0.25), mat=hot)
    with grp(loc=(0.45, -0.3, 0.62), rot=(0, -62, -25), scale=1.35):
        box((0.5, 0.55, 0.75), loc=(0, 0, 0), mat=P.hull, bevel=0.06, seg=3)
        box((0.56, 0.6, 0.14), loc=(0, 0, -0.32), mat=P.steel, bevel=0.03)
        for z in (-0.08, 0.12):
            box((0.54, 0.6, 0.07), loc=(0, 0, z), mat=P.acc, bevel=0.01)
        cyl(0.09, 1.5, loc=(0.0, 0, 1.05), mat=P.rubber, n=16)
        cyl(0.11, 0.18, loc=(0.0, 0, 0.45), mat=P.gold, n=16)
        cyl(0.12, 0.12, loc=(0.0, 0, 1.8), mat=P.gold, n=16)
    random.seed(3)
    origin = Vector((0.35, -0.15, 0.12))
    for _ in range(12):
        v = Vector((random.uniform(-1, 1), random.uniform(-1, -0.1), random.uniform(0.1, 1))).normalized()
        rod(tuple(origin + v * 0.2), tuple(origin + v * random.uniform(0.45, 0.85)), 0.02, P.fire, n=6)


def weaponry_assembly(P):
    """Twin-barrel deck turret mid-assembly: second barrel aligned in by glowing guide rings."""
    lathe([(0, 0), (1.0, 0), (1.05, 0.08), (1.0, 0.2), (0.85, 0.25), (0, 0.25)], mat=P.dark, n=40, bevel=0.01)
    ring_of(24, 1.04, lambda x, y, z, a, i: box((0.08, 0.1, 0.14), loc=(x, y, 0.1), rot=(0, 0, a), mat=P.steel,
                                                bevel=0.0))
    with grp(loc=(0, 0, 0.25), rot=(0, 0, -30)):
        side = [(-0.75, 0), (0.6, 0), (0.75, 0.35), (0.35, 0.75), (-0.75, 0.75)]
        prism(side, 1.1, rot=(90, 0, 90), mat=P.hull, bevel=0.05)
        box((1.12, 0.6, 0.1), loc=(0, -0.05, 0.4), rot=(0, 0, 0), mat=P.acc, bevel=0.02)
        box((0.4, 0.06, 0.3), loc=(0.3, -0.76, 0.35), mat=P.dark, bevel=0.01)
        box((0.25, 0.05, 0.12), loc=(0.3, -0.79, 0.35), mat=P.hot, bevel=0.0)
        cyl(0.11, 1.8, loc=(-0.26, -1.4, 0.45), rot=(90, 0, 0), mat=P.steel, n=24)
        cyl(0.16, 0.3, loc=(-0.26, -0.75, 0.45), rot=(90, 0, 0), mat=P.dark, n=24)
        lathe([(0.12, 0), (0.17, 0.05), (0.17, 0.3), (0.12, 0.33)], loc=(-0.26, -2.25, 0.45), rot=(90, 0, 0),
              mat=P.dark, n=24)
        with grp(loc=(0.42, -0.25, 0.85)):
            cyl(0.11, 1.8, loc=(0, -1.15, 0), rot=(90, 0, 0), mat=P.steel, n=24)
            lathe([(0.12, 0), (0.17, 0.05), (0.17, 0.3), (0.12, 0.33)], loc=(0, -2.0, 0), rot=(90, 0, 0),
                  mat=P.dark, n=24)
            for y in (-0.15, -0.5, -0.85):
                torus(0.22, 0.025, loc=(0, y, -0.0), rot=(90, 0, 0), mat=P.glow, n=32, m=6)
        cyl(0.16, 0.3, loc=(0.42, -0.75, 0.45), rot=(90, 0, 0), mat=P.dark, n=24)
        sph(0.07, loc=(0.42, -0.92, 0.45), mat=P.hot)


def shield_engineering(P):
    """Shield emitter node: three coil pylons charging a hexagonal energy panel."""
    lathe([(0, 0), (1.15, 0), (1.15, 0.12), (1.0, 0.25), (0, 0.25)], mat=P.dark, n=6, flat=True, bevel=0.02,
          phase=math.pi / 6)
    torus(1.06, 0.03, loc=(0, 0, 0.2), mat=P.glow, n=6, m=6, start=30)
    cyl(0.32, 0.3, loc=(0, 0, 0.4), mat=P.hull, n=16)
    sph(0.24, loc=(0, 0, 0.6), mat=P.hot)
    tips = []
    for k in range(3):
        a = math.radians(90 + k * 120)
        base = Vector((0.78 * math.cos(a), 0.78 * math.sin(a), 0.25))
        top = Vector((1.0 * math.cos(a), 1.0 * math.sin(a), 1.7))
        d = top - base
        with grp(loc=tuple(base), rot=aim(d)):
            lathe([(0, 0), (0.16, 0), (0.13, d.length * 0.8), (0.05, d.length), (0, d.length)], mat=P.hull, n=6,
                  flat=True, bevel=0.01)
            for z in (0.35, 0.6, 0.85):
                torus(0.18, 0.045, loc=(0, 0, z), mat=P.copper, n=16, m=8)
            sph(0.1, loc=(0, 0, d.length + 0.02), mat=P.hot)
        tips.append(top)
    center = Vector((0, 0, 1.35))
    with grp(loc=tuple(center), rot=aim((0.45, -1.0, 0.55))):
        cyl(0.62, 0.04, mat=P.holo, n=6, flat=True)
        torus(0.62, 0.04, mat=P.glow, n=6, m=6)
        ring_of(6, 0.36, lambda x, y, z, a, i: torus(0.17, 0.018, loc=(x, y, 0.02), mat=P.glow, n=6, m=4))
        torus(0.17, 0.018, loc=(0, 0, 0.02), mat=P.glow, n=6, m=4)
    for t in tips:
        rod(tuple(t), tuple(center + (t - center) * 0.45), 0.02, P.holo, n=6)


def thruster_propulsion(P):
    """Engine bell with combustion chamber, feed pipes and a blue shock-diamond plume."""
    with grp(rot=(0, -62, -25)):
        lathe([(0.32, 0.0), (0.4, 0.3), (0.66, 0.85), (0.92, 1.3), (0.95, 1.36), (0.9, 1.36), (0.62, 0.86),
               (0.37, 0.32), (0.28, 0.02)], mat=P.copper, n=48, closed=True)
        torus(0.93, 0.04, loc=(0, 0, 1.34), mat=P.dark, n=48, m=8)
        for z in (0.45, 0.8):
            torus(0.47 if z < 0.6 else 0.67, 0.035, loc=(0, 0, z), mat=P.dark, n=40, m=6)
        lathe([(0.4, 1.36), (0.3, 0.5)], mat=P.light(P.accent, 1.5), n=48, cap=False)
        lathe([(0, -0.9), (0.42, -0.9), (0.45, -0.75), (0.45, -0.1), (0.33, 0.0), (0, 0.0)], mat=P.hull, n=32,
              bevel=0.01)
        cyl(0.47, 0.12, loc=(0, 0, -0.5), mat=P.acc, n=32)
        box((0.6, 0.6, 0.3), loc=(0, 0, -1.05), mat=P.dark, bevel=0.04)
        for k in range(3):
            a = math.radians(k * 120 + 30)
            c, s = math.cos(a), math.sin(a)
            tube([(0.45 * c, 0.45 * s, -0.7), (0.65 * c, 0.65 * s, -0.4), (0.55 * c, 0.55 * s, 0.1),
                  (0.42 * c, 0.42 * s, 0.4)], 0.05, P.steel)
        lathe([(0.3, 1.3), (0.5, 1.9), (0.3, 2.6), (0, 3.0)], mat=P.light(P.accent, 2.5, alpha=0.5), n=32)
        lathe([(0.2, 1.3), (0.28, 1.8), (0.12, 2.4), (0, 2.6)], mat=P.light((0.85, 0.95, 1.0), 6), n=24)
        for z in (1.65, 2.05):
            sph(0.16, loc=(0, 0, z), scale=(1, 1, 1.6), mat=P.light((1, 1, 1), 8))


def reactor_physics(P):
    """Tokamak fusion reactor: plasma torus caged by field coils around a central solenoid."""
    lathe([(0, -0.7), (0.9, -0.7), (0.95, -0.6), (0.55, -0.45), (0, -0.45)], mat=P.dark, n=8, flat=True,
          bevel=0.02, phase=math.pi / 8)
    torus(0.95, 0.24, mat=P.light((1.0, 0.9, 0.55), 5.0), n=64, m=16)
    torus(0.95, 0.34, mat=P.light(P.accent, 2.0, alpha=0.3), n=64, m=16)
    for k in range(12):
        a = k * 30.0
        r = math.radians(a)
        torus(0.42, 0.065, loc=(0.95 * math.cos(r), 0.95 * math.sin(r), 0), rot=(90, 0, a + 90),
              mat=P.acc if k % 2 else P.gold, n=4, m=8, start=45)
    cyl(0.32, 1.35, loc=(0, 0, 0.1), mat=P.hull, n=24)
    for z in (-0.2, 0.15, 0.5):
        cyl(0.34, 0.08, loc=(0, 0, z), mat=P.glow, n=24)
    cyl(0.4, 0.12, loc=(0, 0, 0.82), mat=P.dark, n=8, flat=True)
    for k in range(4):
        a = math.radians(45 + k * 90)
        rod((0.92 * math.cos(a), 0.92 * math.sin(a), -0.5), (0.95 * math.cos(a), 0.95 * math.sin(a), -0.35),
            0.06, P.steel)


def micro_circuitry(P):
    """Etched logic board: central processor, glowing traces, capacitors and gold edge pins."""
    with grp(rot=(38, 0, -24)):
        box((2.2, 1.7, 0.1), mat=P.paint((0.02, 0.12, 0.1), metal=0.2, rough=0.45), bevel=0.02)
        for i in range(9):
            box((0.12, 0.12, 0.04), loc=(-1.0 + i * 0.25, -0.88, 0.0), mat=P.gold, bevel=0.0)
        box((0.8, 0.8, 0.16), loc=(0.1, 0.1, 0.12), mat=P.dark, bevel=0.02)
        box((0.4, 0.4, 0.04), loc=(0.1, 0.1, 0.21), mat=P.steel, bevel=0.01)
        sph(0.09, loc=(0.1, 0.1, 0.24), scale=(1, 1, 0.4), mat=P.hot)
        for k in range(5):
            o = -0.3 + k * 0.15
            for (x, y, w, h) in ((o + 0.1, 0.55, 0.06, 0.16), (o + 0.1, -0.35, 0.06, 0.16),
                                 (0.55, o + 0.1, 0.16, 0.06), (-0.35, o + 0.1, 0.16, 0.06)):
                box((w, h, 0.05), loc=(x, y, 0.08), mat=P.gold, bevel=0.0)
        traces = [[(0.2, 0.62), (0.2, 0.75), (0.6, 0.75)], [(0.0, 0.62), (0.0, 0.8), (-0.75, 0.8)],
                  [(0.62, 0.0), (0.9, 0.0), (0.9, -0.5)], [(0.62, 0.2), (1.0, 0.2)],
                  [(-0.42, 0.1), (-0.8, 0.1), (-0.8, -0.55)], [(-0.42, -0.1), (-0.6, -0.1), (-0.6, -0.7)],
                  [(0.1, -0.42), (0.1, -0.7), (0.5, -0.7)], [(-0.1, -0.42), (-0.25, -0.6)]]
        for path in traces:
            for (x0, y0), (x1, y1) in zip(path, path[1:]):
                bar((x0, y0, 0.06), (x1, y1, 0.06), 0.035, 0.02, mat=P.glow, bevel=0.0)
            cyl(0.045, 0.03, loc=(path[-1][0], path[-1][1], 0.06), mat=P.gold, n=12)
        for x, y in ((-0.75, 0.45), (-0.55, 0.45), (0.8, 0.55)):
            cyl(0.08, 0.22, loc=(x, y, 0.15), mat=P.acc, n=16)
            cyl(0.082, 0.03, loc=(x, y, 0.26), mat=P.steel, n=16)
        for x, y in ((0.75, -0.25), (0.75, -0.4), (-0.95, -0.25)):
            box((0.16, 0.07, 0.06), loc=(x, y, 0.08), mat=P.paint((0.15, 0.25, 0.6)), bevel=0.01)


def munitions_synthesis(P):
    """Plasma warhead cradled for synthesis, glowing core bands fed by an injector line."""
    box((1.9, 0.9, 0.18), loc=(0, 0, -0.75), mat=P.hull, bevel=0.04)
    box((1.92, 0.15, 0.05), loc=(0, -0.42, -0.68), mat=P.acc, bevel=0.0)
    for x in (-0.5, 0.5):
        torus(0.56, 0.08, loc=(x, 0, 0), rot=(0, 90, 0), mat=P.dark, arc=180, start=180, n=24, m=8)
        box((0.16, 0.2, 0.3), loc=(x, 0, -0.6), mat=P.dark, bevel=0.02)
    with grp(rot=(0, 90, 0)):
        lathe([(0, -1.0), (0.3, -0.95), (0.48, -0.7), (0.52, -0.3), (0.5, 0.3), (0.42, 0.7), (0.26, 0.98),
               (0.08, 1.15), (0, 1.17)], mat=P.steel, n=40)
        for z in (-0.35, 0.0, 0.35):
            torus(0.52, 0.04, loc=(0, 0, z), mat=P.hot, n=40, m=8)
        cyl(0.53, 0.1, loc=(0, 0, 0.65), mat=P.acc, n=40)
        torus(0.38, 0.05, loc=(0, 0, -1.08), mat=P.dark, n=32, m=8)
        for k in range(4):
            a = 45 + k * 90
            with grp(rot=(0, 0, a)):
                prism([(0.2, 0), (0.48, -0.15), (0.48, 0.05), (0.2, 0.3)], 0.04, loc=(0, 0, -1.15),
                      rot=(90, 0, 0), mat=P.acc_dark, bevel=0.01)
    lathe([(0.08, 0.0), (0.15, 0.25), (0.15, 0.5), (0.06, 0.55)], loc=(0.15, 0.0, 0.45), mat=P.gold, n=16)
    tube([(0.15, 0.0, 1.0), (0.2, 0.1, 1.3), (0.9, 0.3, 1.35), (1.25, 0.3, 0.9)], 0.06, P.rubber)
    torus(0.07, 0.03, loc=(0.18, 0.05, 1.15), mat=P.glow, n=16, m=6)
    cyl(0.24, 0.5, loc=(1.25, 0.3, 0.6), mat=P.dark, n=16, bevel=0.01)
    cyl(0.25, 0.2, loc=(1.25, 0.3, 0.6), mat=P.glow, n=16)


def robotics_drones(P):
    """Articulated robotic arm assembling a tri-rotor drone in its gripper."""
    white = P.white
    lathe([(0, 0), (0.6, 0), (0.6, 0.12), (0.45, 0.25), (0, 0.25)], mat=P.dark, n=32, bevel=0.01)
    cyl(0.32, 0.25, loc=(0, 0, 0.37), mat=P.hull, n=24)
    shoulder, elbow, wrist = Vector((0, 0, 0.6)), Vector((0.25, 0.0, 1.45)), Vector((1.05, -0.1, 1.6))
    cyl(0.22, 0.4, loc=tuple(shoulder), rot=(90, 0, 0), mat=P.gold, n=24)
    cyl(0.17, 0.34, loc=tuple(elbow), rot=(90, 0, 0), mat=P.gold, n=24)
    bar(tuple(shoulder), tuple(elbow), 0.28, 0.26, mat=white, bevel=0.05)
    bar(tuple(elbow), tuple(wrist), 0.22, 0.22, mat=P.acc, bevel=0.05)
    tube([tuple(shoulder + Vector((0, -0.18, 0))), tuple((shoulder + elbow) / 2 + Vector((-0.2, -0.18, 0))),
          tuple(elbow + Vector((0, -0.18, 0)))], 0.03, P.rubber)
    cyl(0.13, 0.2, loc=tuple(wrist), rot=aim((1, -0.1, 0.2)), mat=P.dark, n=16)
    for sz in (-1, 1):
        bar(tuple(wrist + Vector((0.08, 0, 0.08 * sz))), tuple(wrist + Vector((0.4, 0, 0.17 * sz))), 0.06, 0.1,
            mat=P.steel)
    with grp(loc=(1.45, -0.15, 1.85), rot=(15, -10, 20)):
        cyl(0.28, 0.16, mat=P.white, n=6, flat=True, bevel=0.02)
        cyl(0.18, 0.06, loc=(0, 0, 0.1), mat=P.glow, n=24)
        for k in range(3):
            a = math.radians(90 + k * 120)
            tip = (0.72 * math.cos(a), 0.72 * math.sin(a), 0.0)
            bar((0.2 * math.cos(a), 0.2 * math.sin(a), 0), tip, 0.08, 0.06, mat=P.hull)
            cyl(0.07, 0.12, loc=(tip[0], tip[1], 0.05), mat=P.dark, n=12)
            cyl(0.3, 0.015, loc=(tip[0], tip[1], 0.13), mat=P.light(P.accent, 1.5, alpha=0.4), n=24)
            torus(0.3, 0.015, loc=(tip[0], tip[1], 0.13), mat=P.glow, n=24, m=4)


def bio_ration_synthesis(P):
    """Space-ration squeeze tube with nutrient label, gel capsule and sealed foil pack."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=0.42, radius2=0.42, depth=1.0)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 0.5],
                              cuts=8)
    for v in bm.verts:
        t = v.co.z + 0.5
        f = max(0.0, (t - 0.45) / 0.55) ** 1.4
        v.co.x *= 1.0 + 0.3 * f
        v.co.y *= 1.0 - 0.93 * f
        v.co.z = v.co.z * 1.7
    with grp(loc=(-0.2, 0.15, 0.2), rot=(0, -14, 20)):
        _finish(bm, 'tube', P.white, (0, 0, 0), (0, 0, 0))
        cyl(0.43, 0.6, loc=(0, 0, -0.15), mat=P.acc, n=32)
        cyl(0.435, 0.08, loc=(0, 0, 0.18), mat=P.white, n=32)
        sph(0.12, loc=(0, -0.38, -0.15), scale=(1, 0.4, 1), mat=P.hot)
        box((0.82, 0.12, 0.1), loc=(0, 0, 0.88), mat=P.steel, bevel=0.01)
        lathe([(0.0, -0.85), (0.2, -0.85), (0.22, -0.95), (0.12, -1.15), (0.0, -1.15)], mat=P.white, n=24)
        cyl(0.2, 0.12, loc=(0, 0, -0.95), mat=P.gold, n=24)
    with grp(loc=(0.75, -0.35, -0.6), rot=(10, 70, -30)):
        lathe([(0, -0.38), (0.12, -0.33), (0.17, -0.2), (0.17, 0), (0, 0)], mat=P.white, n=24)
        lathe([(0, 0), (0.17, 0), (0.17, 0.2), (0.12, 0.33), (0, 0.38)], mat=P.glow, n=24)
    with grp(loc=(0.7, 0.45, -0.35), rot=(70, 0, -35)):
        box((0.75, 0.9, 0.12), mat=P.steel, bevel=0.06, seg=3)
        box((0.6, 0.5, 0.13), loc=(0, -0.05, 0.0), mat=P.acc_dark, bevel=0.02)
        box((0.35, 0.08, 0.14), loc=(0, 0.25, 0.0), mat=P.glow, bevel=0.0)


BUILDERS = {f.__name__: f for f in (ore_refining, hull_forging, weaponry_assembly, shield_engineering,
                                    thruster_propulsion, reactor_physics, micro_circuitry, munitions_synthesis,
                                    robotics_drones, bio_ration_synthesis)}
