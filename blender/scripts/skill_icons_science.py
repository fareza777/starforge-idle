"""Skill icon builders - science / navigation skills (10). Each builder takes a Palette `P`."""
import math
import random

from mathutils import Vector

from icon_kit import (FACE_CAM, aim, bar, box, cyl, grp, helix, ico_dome, lathe, prism, radial_emit, ring_of,
                      rock, rod, shell, sph, torus, tube)


def cryo_chemistry(P):
    """Frosted conical flask of glowing super-coolant, venting cold vapour over ice crystals."""
    lathe([(0, 0), (0.78, 0), (0.83, 0.07), (0.32, 1.05), (0.24, 1.15), (0.24, 1.55), (0.29, 1.6)],
          mat=P.glass, n=48, cap=False)
    lathe([(0, 0.03), (0.74, 0.03), (0.78, 0.08), (0.52, 0.6), (0, 0.6)], mat=P.light(P.accent, 2.5, alpha=0.8), n=48)
    cyl(0.5, 0.02, loc=(0, 0, 0.61), mat=P.light((0.85, 0.97, 1.0), 4.0), n=48)
    torus(0.27, 0.035, loc=(0, 0, 1.56), mat=P.steel, n=32, m=8)
    cyl(0.81, 0.08, loc=(0, 0, 0.2), mat=P.white, n=48)
    for i, (x, y, z, r) in enumerate(((0.05, 0, 1.85, 0.2), (0.2, 0, 2.15, 0.26), (-0.1, 0.05, 2.45, 0.3),
                                      (0.25, 0.0, 2.65, 0.18))):
        sph(r, loc=(x, y, z), mat=P.light((0.85, 0.95, 1.0), 1.5, alpha=0.4 - i * 0.06))
    ice = P.paint((0.65, 0.88, 1.0), metal=0.0, rough=0.08)
    for base, d, r, h in (((-0.75, -0.45, 0), (-0.4, -0.3, 1), 0.14, 0.55), ((-0.95, -0.1, 0), (-0.6, 0.1, 1), 0.11, 0.4),
                          ((0.85, -0.4, 0), (0.4, -0.2, 1), 0.12, 0.45), ((-0.55, -0.75, 0), (0, -0.4, 1), 0.09, 0.3)):
        lathe([(0, 0), (r, 0.02), (r, h * 0.7), (0, h)], loc=base, rot=aim(d), mat=ice, n=6, flat=True)


def nanotech_assembly(P):
    """Hex nut half-built by a spiralling swarm of glowing nanite cells."""
    with grp(rot=(62, 0, -20)):
        lathe([(0.35, -0.25), (1.0, -0.25), (1.0, 0.25), (0.35, 0.25)], mat=P.steel, n=6, flat=True,
              closed=True, bevel=0.03, phase=math.pi / 6)
        random.seed(2)
        for k in range(26):
            a = math.radians(-20 + k * 8.5)
            r = 0.68 + random.uniform(-0.15, 0.15)
            lift = 0.25 + max(0, k - 12) * 0.03
            box((0.13, 0.13, 0.13), loc=(r * math.cos(a), r * math.sin(a), lift + random.uniform(0, 0.1)),
                rot=(random.uniform(0, 40), random.uniform(0, 40), math.degrees(a)), mat=P.acc if k % 3 else P.glow,
                bevel=0.01)
    random.seed(8)
    for k in range(38):
        t = k / 38.0
        a = t * 4.5 * math.pi
        r = 1.5 - t * 0.9
        p = (r * math.cos(a), r * math.sin(a) * 0.6 - 0.2, 0.9 + t * 0.4 + random.uniform(-0.08, 0.08))
        s = 0.06 + 0.06 * (1 - t)
        if k % 3 == 0:
            sph(s * 0.8, loc=p, mat=P.hot)
        else:
            lathe([(0, -s / 2), (s, -s / 2), (s, s / 2), (0, s / 2)], loc=p, rot=(random.uniform(0, 90), 20, 0),
                  mat=P.glow, n=6, flat=True)


def star_cartography(P):
    """Navigator's dividers measuring a glowing constellation on a holographic star chart."""
    with grp(rot=(22, 0, -10)):
        cyl(1.35, 0.1, mat=P.dark, n=64, bevel=0.01)
        cyl(1.25, 0.02, loc=(0, 0, 0.055), mat=radial_emit(P.accent, (0.02, 0.02, 0.08), 1.6, scale=1.25, swirl=4.0), n=64)
        torus(1.35, 0.06, mat=P.gold, n=64, m=10)
        for r in (0.6, 1.0):
            torus(r, 0.008, loc=(0, 0, 0.07), mat=P.holo, n=64, m=4)
        stars = [(-0.8, -0.3), (-0.35, -0.55), (0.1, -0.2), (0.55, -0.45), (0.85, 0.15), (0.3, 0.5), (-0.4, 0.35)]
        for i, (x, y) in enumerate(stars):
            sph(0.07 if i % 2 else 0.1, loc=(x, y, 0.1), mat=P.hot)
        for (x0, y0), (x1, y1) in zip(stars, stars[1:]):
            rod((x0, y0, 0.1), (x1, y1, 0.1), 0.014, P.glow, n=6)
        hinge = Vector((-0.1, -0.15, 1.45))
        for x, y in ((-0.8, -0.3), (0.55, -0.45)):
            tip = Vector((x, y, 0.12))
            rod(tuple(hinge), tuple(tip), 0.05, P.steel, n=12, r2=0.012)
        cyl(0.13, 0.12, loc=tuple(hinge), rot=(90, 0, 0), mat=P.gold, n=24)
        cyl(0.05, 0.3, loc=tuple(hinge + Vector((0, 0, 0.2))), mat=P.gold, n=12)
        torus(0.1, 0.03, loc=tuple(hinge + Vector((0, 0, 0.38))), rot=(90, 0, 0), mat=P.gold, n=16, m=6)


def exo_geology(P):
    """Split geode with banded strata and crystal heart, beside a sliced core sample."""
    with grp(rot=FACE_CAM):
        with grp(rot=(0, 0, 0)):
            rock(1.0, loc=(0, 0, -0.02), rot=(180, 0, 0), mat=P.rock, seed=31, amp=0.18, subdiv=2,
                 scale=(1.1, 1.0, 1.0), cut_z=0.0)
        bands = [(0.98, (0.35, 0.18, 0.1)), (0.82, (0.55, 0.3, 0.15)), (0.66, (0.75, 0.6, 0.45)), (0.52, P.accent)]
        for i, (r, col) in enumerate(bands):
            cyl(r, 0.04, loc=(0, 0, 0.0 + i * 0.012), mat=P.paint(col, metal=0.0, rough=0.6), n=18, flat=True)
        cyl(0.42, 0.06, loc=(0, 0, 0.02), mat=P.acc_dark, n=18, flat=True)
        gem = P.paint(P.accent, metal=0.1, rough=0.12)
        random.seed(4)
        for k in range(9):
            a = math.radians(k * 40 + random.uniform(-10, 10))
            r = random.uniform(0.05, 0.25)
            base = (r * math.cos(a), r * math.sin(a), 0.03)
            d = (math.cos(a) * 0.6, math.sin(a) * 0.6, 1.0)
            h = random.uniform(0.25, 0.42)
            lathe([(0, 0), (0.07, 0.01), (0.07, h * 0.7), (0, h)], loc=base, rot=aim(d), mat=gem, n=6, flat=True)
        sph(0.18, loc=(0, 0, 0.1), mat=P.light(P.accent, 2.0, alpha=0.4))
    with grp(loc=(0.95, -0.75, -0.75), rot=(0, 90, -30)):
        cols = [(0.32, 0.17, 0.1), (0.6, 0.35, 0.18), (0.78, 0.65, 0.5), (0.3, 0.3, 0.32)]
        for i, col in enumerate(cols):
            cyl(0.2, 0.22, loc=(0, 0, -0.33 + i * 0.22), mat=P.paint(col, metal=0.0, rough=0.7), n=24)
        cyl(0.205, 0.04, loc=(0, 0, 0.12), mat=P.glow, n=24)


def signal_decryption(P):
    """Cipher drum (cryptex) with an unlocked glowing row, fed by a stream of data bits."""
    with grp(rot=(0, 0, -25)):
        for i in range(5):
            x = -0.84 + i * 0.42
            cyl(0.5, 0.36, loc=(x, 0, 0), rot=(0, 90, 0), mat=P.hull if i % 2 else P.dark, n=10, flat=True,
                bevel=0.02)
            for k in range(10):
                a = math.radians(k * 36 + i * 17)
                if k % 3 == 1:
                    box((0.2, 0.06, 0.06), loc=(x, 0.49 * math.cos(a), 0.49 * math.sin(a)),
                        rot=(math.degrees(a) - 90, 0, 0), mat=P.acc_dark, bevel=0.0)
            box((0.22, 0.08, 0.12), loc=(x, -0.48, 0.15), rot=(-17, 0, 0), mat=P.hot, bevel=0.0)
        rod((-1.05, -0.52, 0.15), (1.05, -0.52, 0.15), 0.012, P.glow, n=6)
        for sx in (-1, 1):
            lathe([(0, 0), (0.56, 0), (0.6, 0.08), (0.45, 0.2), (0.2, 0.3), (0.12, 0.45), (0, 0.45)],
                  loc=(1.06 * sx, 0, 0), rot=(0, 90 * sx, 0), mat=P.gold, n=10, flat=True)
    random.seed(12)
    for k in range(10):
        t = k / 10
        p = (-1.6 + t * 0.7 + random.uniform(-0.1, 0.1), -0.95 + t * 0.2, 0.6 + random.uniform(-0.35, 0.35))
        box((0.1, 0.1, 0.1), loc=p, rot=(20, 30, 10), mat=P.glow if k % 2 else P.hot, bevel=0.0)


def quantum_computing(P):
    """Gold dilution-refrigerator chandelier ending in a glowing qubit lattice chip."""
    plates = [(1.6, 0.95), (1.05, 0.8), (0.5, 0.65), (-0.05, 0.5)]
    for z, r in plates:
        cyl(r, 0.08, loc=(0, 0, z), mat=P.gold, n=48, bevel=0.01)
        torus(r, 0.03, loc=(0, 0, z), mat=P.copper, n=48, m=6)
    for (z0, r0), (z1, r1) in zip(plates, plates[1:]):
        for k in range(6):
            a = math.radians(k * 60 + 15)
            rod((r1 * 0.85 * math.cos(a), r1 * 0.85 * math.sin(a), z1), (r1 * 0.85 * math.cos(a), r1 * 0.85 * math.sin(a), z0),
                0.025, P.steel, n=8)
        for k in range(3):
            a = math.radians(k * 120 + 50)
            c, s = math.cos(a), math.sin(a)
            tube([(r1 * 0.5 * c, r1 * 0.5 * s, z0), (r1 * 0.75 * c, r1 * 0.75 * s, (z0 + z1) / 2 + 0.1),
                  (r1 * 0.45 * c, r1 * 0.45 * s, (z0 + z1) / 2 - 0.1), (r1 * 0.5 * c, r1 * 0.5 * s, z1)], 0.025, P.copper)
    cyl(0.95, 0.12, loc=(0, 0, 1.75), mat=P.dark, n=48, bevel=0.01)
    cyl(0.12, 0.6, loc=(0, 0, -0.35), mat=P.gold, n=16)
    box((0.62, 0.62, 0.1), loc=(0, 0, -0.68), mat=P.dark, bevel=0.02)
    for i in range(3):
        for j in range(3):
            sph(0.06, loc=(-0.18 + i * 0.18, -0.18 + j * 0.18, -0.74), mat=P.hot)
    sph(0.4, loc=(0, 0, -0.75), scale=(1, 1, 0.5), mat=P.light(P.accent, 2.0, alpha=0.3))


def wormhole_navigation(P):
    """Segmented jump-gate ring framing a swirling wormhole vortex."""
    with grp(rot=aim((0.3, -1.0, 0.55))):
        torus(1.3, 0.13, mat=P.dark, n=64, m=12)
        torus(1.3, 0.16, mat=P.acc_dark, n=8, m=4, arc=360)
        for k in range(8):
            a = math.radians(k * 45)
            box((0.32, 0.4, 0.44), loc=(1.3 * math.cos(a), 1.3 * math.sin(a), 0), rot=(0, 0, k * 45),
                mat=P.hull, bevel=0.04)
            box((0.12, 0.42, 0.1), loc=(1.3 * math.cos(a), 1.3 * math.sin(a), 0.2), rot=(0, 0, k * 45),
                mat=P.hot, bevel=0.0)
        cyl(1.17, 0.02, mat=radial_emit((1.0, 0.95, 1.0), P.accent, strength=3.5, scale=1.1, swirl=9.0), n=64)
        lathe([(1.15, 0.0), (0.6, -0.4), (0.3, -1.0), (0.18, -1.8)], mat=P.light(P.accent, 1.5, alpha=0.5), n=48,
              cap=False)
        sph(0.18, mat=P.light((1, 1, 1), 8))


def telemetry_radar(P):
    """Long-range parabolic radar dish on a yoke mount, emitting sensor sweeps."""
    lathe([(0, 0), (0.8, 0), (0.85, 0.1), (0.6, 0.25), (0, 0.25)], mat=P.dark, n=8, flat=True, bevel=0.02,
          phase=math.pi / 8)
    cyl(0.45, 0.2, loc=(0, 0, 0.35), mat=P.hull, n=24)
    torus(0.46, 0.03, loc=(0, 0, 0.32), mat=P.glow, n=32)
    for sx in (-1, 1):
        bar((0.35 * sx, 0, 0.4), (0.38 * sx, 0, 1.05), 0.12, 0.18, mat=P.hull)
    with grp(loc=(0, 0, 1.05), rot=aim((-0.4, -0.75, 0.75))):
        prof = [(0, -0.05)] + [(r, 0.42 * r * r - 0.05) for r in (0.3, 0.6, 0.9, 1.1)] + \
               [(1.12, 0.5), (1.06, 0.5)] + [(r, 0.42 * r * r) for r in (0.9, 0.6, 0.3)] + [(0, 0.0)]
        lathe(prof[:6], mat=P.white, n=48, cap=False)
        lathe([(0, 0.0), (0.3, 0.42 * 0.09), (0.6, 0.42 * 0.36), (0.9, 0.42 * 0.81), (1.06, 0.48)], mat=P.acc_dark,
              n=48, cap=False)
        torus(1.1, 0.04, loc=(0, 0, 0.5), mat=P.steel, n=48, m=8)
        for k in range(3):
            a = math.radians(90 + k * 120)
            rod((1.0 * math.cos(a), 1.0 * math.sin(a), 0.45), (0, 0, 1.1), 0.025, P.steel, n=8)
        cyl(0.1, 0.25, loc=(0, 0, 1.1), mat=P.dark, n=16)
        sph(0.09, loc=(0, 0, 1.25), mat=P.hot)
        for i, r in enumerate((0.35, 0.6, 0.85)):
            torus(r, 0.03, loc=(0, 0, 1.45 + i * 0.25), mat=P.glow if i < 2 else P.holo, arc=110, start=35, n=24, m=6)
            torus(r, 0.03, loc=(0, 0, 1.45 + i * 0.25), mat=P.glow if i < 2 else P.holo, arc=110, start=215, n=24, m=6)


def xeno_archaeology(P):
    """Geometric alien puzzle-cube with glowing inlaid circuits, unearthed from a dig mound."""
    rock(1.2, loc=(0, 0, -0.75), mat=P.paint((0.3, 0.2, 0.12), metal=0.0, rough=0.9), seed=41, amp=0.15,
         scale=(1.3, 1.1, 0.45), cut_z=-0.15)
    metal = P.paint((0.08, 0.07, 0.06), metal=0.85, rough=0.3)
    with grp(loc=(0, 0, 0.25), rot=(45, 35.26, 20)):
        box((1.1, 1.1, 1.1), mat=metal, bevel=0.08, seg=3)
        for axis in range(3):
            for sgn in (-1, 1):
                for s in (0.75, 0.42):
                    w = 0.04
                    for (a, b) in (((-s / 2, -s / 2), (s / 2, -s / 2)), ((s / 2, -s / 2), (s / 2, s / 2)),
                                   ((s / 2, s / 2), (-s / 2, s / 2)), ((-s / 2, s / 2), (-s / 2, -s / 2))):
                        p0 = [a[0], a[1]]
                        p1 = [b[0], b[1]]
                        p0.insert(axis, 0.56 * sgn)
                        p1.insert(axis, 0.56 * sgn)
                        bar(tuple(p0), tuple(p1), w, w, mat=P.hot if s < 0.5 else P.glow, bevel=0.0)
        sph(0.12, loc=(0.56, 0, 0), mat=P.hot)
    for k, (x, y) in enumerate(((-0.95, -0.5), (0.9, -0.55), (-0.5, -0.9))):
        rock(0.15, loc=(x, y, -0.55), mat=P.rock, seed=k + 5, subdiv=1)
    with grp(loc=(0.95, -0.35, -0.25), rot=(0, 40, -20)):
        cyl(0.05, 0.75, loc=(0, 0, 0.3), mat=P.paint((0.4, 0.22, 0.1), metal=0.0, rough=0.6), n=12)
        box((0.22, 0.08, 0.22), loc=(0, 0, -0.15), mat=P.acc, bevel=0.02)


def warp_mechanics(P):
    """Needle warp ship threaded through twin Alcubierre field rings with light streaks."""
    with grp(rot=(10, 0, 70)):
        lathe([(0, -1.5), (0.16, -1.3), (0.22, -0.6), (0.2, 0.9), (0.1, 1.5), (0, 1.75)], rot=(-90, 0, 0),
              mat=P.white, n=24)
        cyl(0.225, 0.2, loc=(0, -0.2, 0), rot=(90, 0, 0), mat=P.acc, n=24)
        cyl(0.18, 0.1, loc=(0, -1.48, 0), rot=(90, 0, 0), mat=P.hot, n=16)
        for y in (-0.6, 0.55):
            torus(1.0, 0.07, loc=(0, y, 0), rot=(90, 0, 0), mat=P.dark, n=64, m=10)
            torus(1.0, 0.035, loc=(0, y - 0.07, 0), rot=(90, 0, 0), mat=P.glow, n=64, m=8)
            for k in range(4):
                a = math.radians(k * 90 + 45)
                rod((0.2 * math.cos(a), y, 0.2 * math.sin(a)), (0.95 * math.cos(a), y, 0.95 * math.sin(a)), 0.03,
                    P.hull, n=8)
        sph(1.35, scale=(0.9, 1.6, 0.9), mat=P.light(P.accent, 1.0, alpha=0.1))
        random.seed(6)
        for k in range(7):
            a = math.radians(k * 51)
            r = random.uniform(1.05, 1.4)
            y0 = random.uniform(-2.6, -1.8)
            rod((r * math.cos(a), y0, r * math.sin(a)), (r * math.cos(a), y0 + random.uniform(0.6, 1.2), r * math.sin(a)),
                0.025, P.glow if k % 2 else P.hot, n=6)


BUILDERS = {f.__name__: f for f in (cryo_chemistry, nanotech_assembly, star_cartography, exo_geology,
                                    signal_decryption, quantum_computing, wormhole_navigation, telemetry_radar,
                                    xeno_archaeology, warp_mechanics)}
