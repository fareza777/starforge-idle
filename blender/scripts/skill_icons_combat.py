"""Skill icon builders - combat skills (10). Each builder takes a Palette `P`."""
from icon_kit import (FACE_CAM, bar, box, cyl, grp, ico_dome, lathe, prism, ring_of, rod, shell, sph, torus,
                      tube, wire)
import math


def kinetic_ballistics(P):
    """Three railgun sabot shells in a clip, hot tungsten tips."""
    shells = [((-0.52, 0.12, 0.0), 0.95, (0, -10, 0)), ((0.0, -0.05, 0.0), 1.15, (0, 0, 0)),
              ((0.52, 0.12, 0.0), 1.0, (0, 10, 0))]
    for loc, s, rot in shells:
        with grp(loc=loc, rot=rot, scale=s):
            lathe([(0, 0), (0.25, 0), (0.26, 0.05), (0.25, 0.09), (0.2, 0.1), (0.2, 0.14), (0.235, 0.15),
                   (0.235, 0.95), (0, 0.95)], mat=P.gold, n=40)
            cyl(0.245, 0.12, loc=(0, 0, 0.9), mat=P.acc, n=40)
            for z in (0.4, 0.6):
                torus(0.237, 0.012, loc=(0, 0, z), mat=P.dark, n=40, m=6)
            lathe([(0, 0.95), (0.2, 0.95), (0.2, 1.12), (0.175, 1.32), (0.11, 1.52), (0.035, 1.64),
                   (0, 1.66)], mat=P.dark, n=40)
            lathe([(0, 1.5), (0.09, 1.5), (0.04, 1.63), (0, 1.67)], mat=P.hot, n=24)
    box((1.75, 0.6, 0.16), loc=(0, 0.03, -0.02), mat=P.hull, bevel=0.04)
    box((1.6, 0.66, 0.05), loc=(0, 0.03, 0.05), mat=P.acc_dark, bevel=0.015)
    for x in (-0.78, 0.78):
        cyl(0.05, 0.05, loc=(x, -0.29, -0.02), rot=(90, 0, 0), mat=P.glow, n=12)


def directed_energy(P):
    """Laser emitter: finned barrel, glowing lens and a projected beam."""
    with grp(rot=(0, -28, -30)):
        box((0.9, 0.9, 0.9), loc=(-1.0, 0, 0), mat=P.hull, bevel=0.07)
        box((0.6, 0.8, 0.12), loc=(-1.0, 0, 0.36), mat=P.acc_dark, bevel=0.03)
        for y in (-0.2, 0.0, 0.2):
            box((0.5, 0.06, 0.06), loc=(-1.0, y - 0.0, 0.43), mat=P.dark, bevel=0.01)
        cyl(0.27, 1.6, loc=(0.05, 0, 0), rot=(0, 90, 0), mat=P.steel)
        for i in range(6):
            cyl(0.44, 0.05, loc=(-0.4 + i * 0.13, 0, 0), rot=(0, 90, 0), mat=P.dark, n=8, bevel=0.01)
        torus(0.3, 0.05, loc=(0.55, 0, 0), rot=(0, 90, 0), mat=P.glow)
        lathe([(0.29, 0), (0.42, 0.25), (0.42, 0.32), (0.3, 0.33)], loc=(0.78, 0, 0), rot=(0, 90, 0),
              mat=P.gold, n=32)
        sph(0.3, loc=(1.08, 0, 0), scale=(0.35, 1, 1), mat=P.hot)
        cyl(0.12, 0.9, loc=(1.55, 0, 0), rot=(0, 90, 0), mat=P.hot, n=16, r2=0.06)
        cyl(0.24, 0.9, loc=(1.55, 0, 0), rot=(0, 90, 0), mat=P.holo, n=24, r2=0.12)


def ordnance_missiles(P):
    """Guided torpedo with fins, red warhead and exhaust flame, flying up-right."""
    with grp(rot=(0, 48, -12)):
        lathe([(0.0, 0.0), (0.24, 0.0), (0.26, 0.05), (0.26, 1.6), (0, 1.6)], mat=P.white, n=40)
        lathe([(0, 1.6), (0.26, 1.6), (0.25, 1.72), (0.2, 1.97), (0.12, 2.17), (0.04, 2.3), (0, 2.32)],
              mat=P.acc, n=40)
        cyl(0.265, 0.14, loc=(0, 0, 1.3), mat=P.acc, n=40)
        for z in (0.5, 1.05):
            torus(0.262, 0.014, loc=(0, 0, z), mat=P.dark, n=40, m=6)
        fin = [(0.22, 0.0), (0.66, -0.12), (0.66, 0.12), (0.22, 0.6)]
        can = [(0.22, 0.0), (0.42, 0.05), (0.42, 0.14), (0.22, 0.3)]
        for k in range(4):
            with grp(rot=(0, 0, 45 + k * 90)):
                prism(fin, 0.05, loc=(0, 0, 0.0), rot=(90, 0, 0), mat=P.hull, bevel=0.012)
                prism(can, 0.04, loc=(0, 0, 1.4), rot=(90, 0, 0), mat=P.dark, bevel=0.01)
        lathe([(0.2, 0.0), (0.22, -0.16), (0.16, -0.16), (0.12, -0.02)], mat=P.dark, closed=True, n=32)
        lathe([(0.15, -0.14), (0.2, -0.45), (0.1, -0.85), (0, -1.05)], mat=P.fire, n=24)
        lathe([(0.09, -0.14), (0.1, -0.4), (0, -0.7)], mat=P.light((1, 0.85, 0.5), 8), n=16)


def drone_warfare(P):
    """Armed combat drone: wedge body, sensor eye, swept wings and gun pods."""
    with grp(rot=(10, -14, 28)):
        sph(0.62, scale=(0.75, 1.25, 0.42), mat=P.hull)
        sph(0.5, loc=(0, 0.05, 0.12), scale=(0.62, 1.0, 0.42), mat=P.dark)
        box((0.5, 0.06, 0.05), loc=(0, -0.3, 0.3), mat=P.glow, bevel=0.0)
        box((0.08, 0.9, 0.04), loc=(0, 0.1, 0.33), mat=P.acc, bevel=0.0)
        cyl(0.24, 0.2, loc=(0, -0.72, 0.02), rot=(90, 0, 0), mat=P.dark)
        sph(0.17, loc=(0, -0.82, 0.02), mat=P.hot)
        for sx in (-1, 1):
            wing = [(0.3 * sx, 0.45), (1.4 * sx, 0.05), (1.45 * sx, -0.22), (0.35 * sx, -0.35)]
            if sx < 0:
                wing = list(reversed(wing))
            prism(wing, 0.09, loc=(0, 0, 0), mat=P.hull, bevel=0.02)
            bar((1.0 * sx, 0.2, 0.06), (1.38 * sx, -0.02, 0.06), 0.08, 0.03, mat=P.acc)
            cyl(0.085, 0.85, loc=(1.12 * sx, -0.2, -0.1), rot=(90, 0, 0), mat=P.dark)
            cyl(0.05, 0.2, loc=(1.12 * sx, -0.68, -0.1), rot=(90, 0, 0), mat=P.glow, n=12)
            prism([(0, 0), (0.35, 0.1), (0.3, 0.32)], 0.05, loc=(0.35 * sx, 0.55, 0.18),
                  rot=(90, 0, 90), mat=P.acc, bevel=0.01)
        cyl(0.22, 0.35, loc=(0, 0.9, 0.0), rot=(90, 0, 0), mat=P.dark)
        torus(0.2, 0.04, loc=(0, 1.07, 0.0), rot=(90, 0, 0), mat=P.glow)


def hull_integrity(P):
    """Riveted layered armour bulkhead on structural I-beam ribs, glowing integrity gauge."""
    with grp(rot=(0, 0, -18)):
        for x in (-0.7, 0.0, 0.7):
            box((0.16, 0.12, 2.2), loc=(x, 0.38, 0), mat=P.dark, bevel=0.01)
            box((0.36, 0.06, 2.2), loc=(x, 0.3, 0), mat=P.dark, bevel=0.01)
            box((0.36, 0.06, 2.2), loc=(x, 0.46, 0), mat=P.dark, bevel=0.01)
        plate = [(-1.0, -0.75), (-0.8, -0.95), (0.8, -0.95), (1.0, -0.75), (1.0, 0.75), (0.8, 0.95),
                 (-0.8, 0.95), (-1.0, 0.75)]
        prism(plate, 0.28, loc=(0, 0.1, 0), rot=(90, 0, 0), mat=P.hull, bevel=0.05, seg=3)
        small = [(x * 0.62, y * 0.55) for x, y in plate]
        prism(small, 0.18, loc=(-0.12, -0.12, 0.18), rot=(90, 0, 0), mat=P.white, bevel=0.04, seg=3)
        box((1.7, 0.08, 0.26), loc=(0, -0.08, -0.62), mat=P.acc, bevel=0.02)
        for i in range(3):
            box((0.3, 0.06, 0.12), loc=(-0.4 + i * 0.4, -0.13, -0.62), mat=P.hot, bevel=0.01)
        for x in (-0.86, 0.86):
            for z in (-0.78, -0.3, 0.2, 0.7):
                cyl(0.055, 0.06, loc=(x, -0.06, z), rot=(90, 0, 0), mat=P.steel, n=8, bevel=0.01)
        for x in (-0.6, 0.36):
            for z in (0.56, -0.2):
                cyl(0.04, 0.05, loc=(x, -0.22, z), rot=(90, 0, 0), mat=P.steel, n=8)


def deflector_shields(P):
    """Emitter base projecting a hex-latticed energy dome."""
    lathe([(0, 0), (1.15, 0), (1.2, 0.1), (1.05, 0.26), (0.5, 0.3), (0, 0.3)], mat=P.hull, n=48, bevel=0.01)
    torus(1.05, 0.05, loc=(0, 0, 0.24), mat=P.glow, n=64)
    lathe([(0, 0.3), (0.3, 0.3), (0.22, 0.6), (0, 0.6)], mat=P.dark, n=24)
    sph(0.17, loc=(0, 0, 0.7), mat=P.hot)
    ring_of(6, 0.85, lambda x, y, z, a, i: box((0.18, 0.1, 0.14), loc=(x, y, 0.3), rot=(0, 0, a),
                                                mat=P.gold, bevel=0.02))
    shell(1.18, loc=(0, 0, 0.25), mat=P.holo, cuts=[((0, 0, 0), (0, 0, 1))], fill=False)
    wire(ico_dome(1.2, loc=(0, 0, 0.25), mat=P.glow), 0.025)
    sph(0.16, loc=(0.55, -0.85, 0.85), mat=P.light((1, 1, 1), 6))


def evasive_piloting(P):
    """Banking starfighter shown from above, carving twin glowing contrails."""
    with grp(rot=FACE_CAM):
        with grp(rot=(-28, 22, 40), scale=1.3):
            lathe([(0, -1.0), (0.18, -0.7), (0.26, -0.2), (0.25, 0.6), (0.18, 0.85), (0, 0.86)],
                  rot=(-90, 0, 0), mat=P.white, n=24)
            sph(0.17, loc=(0, -0.3, 0.17), scale=(0.9, 2.0, 0.8), mat=P.visor)
            wing = [(0.2, 0.55), (1.25, 0.25), (1.3, 0.05), (0.2, -0.35)]
            prism(wing, 0.08, mat=P.hull, bevel=0.015)
            prism([(-x, y) for x, y in reversed(wing)], 0.08, mat=P.hull, bevel=0.015)
            for sx in (-1, 1):
                bar((0.55 * sx, 0.35, 0.05), (1.2 * sx, 0.18, 0.05), 0.12, 0.02, mat=P.acc)
                cyl(0.05, 0.5, loc=(1.28 * sx, 0.0, 0), rot=(90, 0, 0), mat=P.dark, n=12)
                prism([(0, 0), (0.5, 0.0), (0.35, 0.35)], 0.05, loc=(0.18 * sx, 0.6, 0.1),
                      rot=(90, -70 * sx, 90), mat=P.acc, bevel=0.01)
                tube([(1.28 * sx, 0.3, 0), (1.35 * sx, 1.0, -0.15 * sx), (1.0 * sx, 1.8, -0.4 * sx),
                      (0.35 * sx, 2.5, -0.5 * sx)], 0.05, P.glow, taper_end=0.15)
            cyl(0.17, 0.12, loc=(0, 0.9, 0), rot=(90, 0, 0), mat=P.hot, n=20)
            lathe([(0.15, 0.95), (0.1, 1.4), (0, 1.7)], rot=(-90, 0, 0), mat=P.holo, n=16)


def electronic_warfare(P):
    """Jammer pod: hex body, three whip antennas and radiating interference arcs."""
    lathe([(0, 0), (0.75, 0), (0.82, 0.1), (0.82, 0.55), (0.66, 0.72), (0, 0.72)], mat=P.hull, n=6,
          flat=True, bevel=0.03, phase=math.pi / 6)
    lathe([(0.84, 0.22), (0.84, 0.4)], mat=P.acc, n=6, phase=math.pi / 6, cap=False)
    box((0.42, 0.06, 0.16), loc=(0.0, -0.73, 0.32), rot=(0, 0, 0), mat=P.hot, bevel=0.01)
    for (x, y), h, tilt in (((0.0, 0.1), 1.9, (0, 0, 0)), ((-0.38, -0.18), 1.35, (-12, -16, 0)),
                            ((0.4, -0.12), 1.55, (-8, 18, 0))):
        with grp(loc=(x, y, 0.72), rot=tilt):
            cyl(0.1, 0.16, loc=(0, 0, 0.08), mat=P.dark, n=16)
            cyl(0.03, h, loc=(0, 0, h / 2), mat=P.steel, n=8)
            sph(0.08, loc=(0, 0, h + 0.02), mat=P.hot)
            torus(0.07, 0.02, loc=(0, 0, h * 0.55), mat=P.acc, n=16, m=6)
    with grp(loc=(0.0, 0.1, 2.62), rot=FACE_CAM):
        for i, r in enumerate((0.38, 0.62, 0.86)):
            mat = P.glow if i < 2 else P.holo
            torus(r, 0.035, rot=(0, 0, 0), mat=mat, arc=70, start=10, n=24, m=8)
            torus(r, 0.035, rot=(0, 0, 0), mat=mat, arc=70, start=100, n=24, m=8)


def bounty_hunting(P):
    """Long-range precision scope with gold trims and target-lock corner brackets."""
    with grp(rot=(0, -20, 145)):
        lathe([(0, -1.25), (0.3, -1.25), (0.33, -1.15), (0.2, -0.9), (0.2, 0.55), (0.4, 0.9),
               (0.42, 1.25), (0, 1.25)], rot=(-90, 0, 0), mat=P.dark, n=40)
        for y in (-1.12, 1.1):
            torus(0.33 if y < 0 else 0.42, 0.03, loc=(0, y, 0), rot=(90, 0, 0), mat=P.gold, n=40)
        sph(0.39, loc=(0, -1.27, 0), scale=(1, 0.25, 1), mat=P.dark)
        sph(0.36, loc=(0, 1.27, 0), scale=(1, 0.22, 1), mat=P.hot)
        cyl(0.11, 0.22, loc=(0, -0.05, 0.27), mat=P.hull, n=16, bevel=0.01)
        cyl(0.11, 0.22, loc=(0.27, -0.05, 0), rot=(0, 90, 0), mat=P.hull, n=16, bevel=0.01)
        torus(0.1, 0.02, loc=(0, -0.05, 0.38), mat=P.acc, n=16, m=6)
        for y in (-0.6, 0.35):
            torus(0.24, 0.05, loc=(0, y, 0), rot=(90, 0, 0), mat=P.steel, n=32)
            box((0.22, 0.2, 0.3), loc=(0, y, -0.32), mat=P.hull, bevel=0.02)
        box((0.26, 1.5, 0.1), loc=(0, -0.12, -0.5), mat=P.dark, bevel=0.02)
    with grp(loc=(-0.73, -1.04, 0.0), rot=FACE_CAM):
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            box((0.3, 0.08, 0.05), loc=(0.62 * sx - 0.11 * sx, 0.62 * sy, 0.3), mat=P.hot, bevel=0.0)
            box((0.08, 0.3, 0.05), loc=(0.62 * sx, 0.62 * sy - 0.11 * sy, 0.3), mat=P.hot, bevel=0.0)


def tactical_command(P):
    """Hexagonal holo tactical table projecting fleet markers above its surface."""
    lathe([(0, 0), (0.95, 0), (0.95, 0.12), (0.55, 0.22), (0.42, 0.62), (1.25, 0.72), (1.32, 0.86),
           (1.2, 0.92), (0, 0.92)], mat=P.hull, n=6, flat=True, bevel=0.02, phase=math.pi / 6)
    lathe([(1.18, 0.93), (1.18, 0.95)], mat=P.dark, n=6, phase=math.pi / 6)
    torus(1.27, 0.035, loc=(0, 0, 0.8), mat=P.glow, n=6, m=6, start=30)
    cyl(1.05, 0.02, loc=(0, 0, 0.955), mat=P.screen, n=6)
    lathe([(1.0, 0.96), (0.95, 1.06), (0, 1.06)], mat=P.holo, n=6)
    for r in (0.35, 0.65, 0.95):
        torus(r, 0.012, loc=(0, 0, 0.97), mat=P.glow, n=6, m=4, start=30)
    marks = [((-0.4, -0.25, 1.6), 0.6, 20), ((0.4, 0.15, 1.95), 0.52, -30), ((-0.05, 0.5, 1.35), 0.45, 60),
             ((0.55, -0.5, 1.3), 0.4, -60)]
    chev = [(0, 0.5), (0.4, -0.35), (0, -0.12), (-0.4, -0.35)]
    for loc, s, yaw in marks:
        with grp(loc=loc, rot=(55, 0, yaw), scale=s):
            prism(chev, 0.14, mat=P.hot, bevel=0.0)
        rod((loc[0], loc[1], 1.0), (loc[0], loc[1], loc[2] - 0.12), 0.012, P.holo, n=6)
    lathe([(1.0, 1.0), (0.2, 1.9)], mat=P.light(P.accent, 1.0, alpha=0.12), n=6, cap=False)


BUILDERS = {f.__name__: f for f in (kinetic_ballistics, directed_energy, ordnance_missiles, drone_warfare,
                                    hull_integrity, deflector_shields, evasive_piloting, electronic_warfare,
                                    bounty_hunting, tactical_command)}
