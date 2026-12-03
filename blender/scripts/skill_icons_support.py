"""Skill icon builders - support / logistics skills (10). Each builder takes a Palette `P`."""
import math

from mathutils import Vector

from icon_kit import (FACE_CAM, aim, bar, box, cyl, grp, ico_dome, lathe, prism, rod, shell, sph, torus, tube)


def colony_logistics(P):
    """Orbital outpost platform: geodesic habitat dome, hab modules, solar wing and comms mast."""
    lathe([(0, -0.2), (1.35, -0.2), (1.4, -0.08), (1.3, 0.05), (0, 0.05)], mat=P.hull, n=6, flat=True, bevel=0.02,
          phase=math.pi / 6)
    for k in range(6):
        a = math.radians(30 + k * 60)
        sph(0.05, loc=(1.36 * math.cos(a), 1.36 * math.sin(a), 0.0), mat=P.glow)
    ico_dome(0.7, loc=(-0.15, 0.15, 0.05), mat=P.white, subdiv=2)
    cyl(0.71, 0.12, loc=(-0.15, 0.15, 0.1), mat=P.acc, n=40)
    for k in range(5):
        a = math.radians(-120 + k * 25)
        box((0.1, 0.04, 0.08), loc=(-0.15 + 0.7 * math.cos(a), 0.15 + 0.7 * math.sin(a), 0.1),
            rot=(0, 0, math.degrees(a) + 90), mat=P.hot, bevel=0.0)
    for (x, y), yaw in (((0.75, 0.0), 10), ((0.2, -0.85), 80)):
        with grp(loc=(x, y, 0.28), rot=(0, 90, yaw)):
            lathe([(0, -0.4), (0.18, -0.38), (0.22, -0.3), (0.22, 0.3), (0.18, 0.38), (0, 0.4)], mat=P.white, n=24)
            cyl(0.225, 0.08, loc=(0, 0, 0.1), mat=P.acc, n=24)
    rod((-0.95, 0.6, 0.05), (-0.95, 0.6, 1.25), 0.035, P.steel)
    with grp(loc=(-0.95, 0.6, 1.25), rot=aim((0.4, -0.6, 0.6))):
        lathe([(0, 0), (0.25, 0.08), (0.27, 0.1)], mat=P.white, n=24, cap=False)
        sph(0.05, loc=(0, 0, 0.18), mat=P.hot)
    rod((0.95, 0.75, 0.05), (0.95, 0.75, 0.6), 0.04, P.steel)
    with grp(loc=(0.95, 0.75, 0.65), rot=(55, 0, 20)):
        box((0.9, 0.55, 0.03), mat=P.paint((0.04, 0.08, 0.25), metal=0.6, rough=0.2), bevel=0.0)
        for i in range(3):
            box((0.92, 0.012, 0.035), loc=(0, -0.18 + i * 0.18, 0), mat=P.steel, bevel=0.0)
        box((0.02, 0.57, 0.035), mat=P.steel, bevel=0.0)


def deep_recon(P):
    """Long-range recon probe with sensor eye, antenna booms and a projected scan cone."""
    with grp(rot=(10, 0, 25)):
        lathe([(0, -0.4), (0.5, -0.4), (0.55, -0.3), (0.55, 0.3), (0.5, 0.4), (0, 0.4)], mat=P.gold, n=8, flat=True,
              bevel=0.01, phase=math.pi / 8)
        cyl(0.56, 0.12, loc=(0, 0, 0.0), mat=P.white, n=8, flat=True)
        cyl(0.4, 0.1, loc=(0, 0, 0.45), mat=P.white, n=16)
        with grp(loc=(0, -0.55, 0.0), rot=(90, 0, 0)):
            cyl(0.3, 0.3, mat=P.dark, n=24)
            torus(0.28, 0.03, loc=(0, 0, 0.15), mat=P.gold, n=32, m=6)
            sph(0.22, loc=(0, 0, 0.14), scale=(1, 1, 0.5), mat=P.hot)
        for a, b in (((0.3, 0.3, 0.45), (1.25, 0.9, 1.25)), ((-0.3, 0.3, 0.45), (-1.2, 0.85, 1.0))):
            rod(a, b, 0.025, P.steel, n=8)
            sph(0.07, loc=b, mat=P.glow)
        rod((0, 0.2, 0.45), (0, 0.5, 1.7), 0.02, P.steel, n=8)
        sph(0.06, loc=(0, 0.5, 1.72), mat=P.hot)
        for sx in (-1, 1):
            rod((0.55 * sx, 0.1, 0), (0.75 * sx, 0.1, 0), 0.03, P.steel)
            box((0.65, 0.35, 0.03), loc=(1.1 * sx, 0.1, 0), rot=(20, 0, 0), mat=P.paint((0.04, 0.08, 0.25), metal=0.6, rough=0.2),
                bevel=0.0)
            box((0.02, 0.36, 0.035), loc=(1.1 * sx, 0.1, 0), rot=(20, 0, 0), mat=P.steel, bevel=0.0)
        lathe([(0.3, 0), (1.0, 1.8)], loc=(0, -0.72, 0), rot=(90, 0, 0), mat=P.light(P.accent, 1.5, alpha=0.25),
              n=32, cap=False)
        torus(1.0, 0.025, loc=(0, -2.52, 0), rot=(90, 0, 0), mat=P.glow, n=48, m=6)


def trade_brokerage(P):
    """Stack of octagonal credit chips beside a signed trade-contract tablet."""
    with grp(loc=(0.15, 0.45, 0.25), rot=(62, 0, -18)):
        box((1.3, 1.75, 0.1), mat=P.dark, bevel=0.06, seg=3)
        box((1.12, 1.5, 0.02), loc=(0, 0.02, 0.05), mat=P.screen, bevel=0.0)
        for i, w in enumerate((0.9, 0.7, 0.85, 0.55, 0.75)):
            box((w, 0.07, 0.02), loc=(-0.45 + w / 2, 0.55 - i * 0.2, 0.07), mat=P.glow, bevel=0.0)
        tube([(-0.35, -0.45, 0.07), (-0.2, -0.35, 0.07), (-0.05, -0.55, 0.07), (0.15, -0.4, 0.07), (0.35, -0.5, 0.07)],
             0.018, P.hot)
        cyl(0.07, 0.03, loc=(0.42, -0.62, 0.07), mat=P.light((0.3, 1.0, 0.5), 4), n=16)
    chip = P.paint(P.accent, metal=0.85, rough=0.25)
    for i in range(5):
        with grp(loc=(-0.6 + (i % 2) * 0.03, -0.35, -0.75 + i * 0.17), rot=(0, 0, i * 11)):
            cyl(0.48, 0.15, mat=chip, n=8, flat=True, bevel=0.02)
            cyl(0.3, 0.155, mat=P.dark, n=8, flat=True)
            cyl(0.18, 0.16, mat=P.glow, n=6, flat=True)
    with grp(loc=(0.6, -0.65, -0.65), rot=(70, 0, 30)):
        cyl(0.48, 0.15, mat=chip, n=8, flat=True, bevel=0.02)
        cyl(0.3, 0.155, mat=P.dark, n=8, flat=True)
        cyl(0.18, 0.16, mat=P.glow, n=6, flat=True)


def _container(P, loc, yaw, paint):
    with grp(loc=loc, rot=(0, 0, yaw)):
        box((1.7, 0.75, 0.72), mat=paint, bevel=0.02)
        for i in range(13):
            x = -0.72 + i * 0.12
            for sy in (-1, 1):
                box((0.05, 0.03, 0.62), loc=(x, 0.385 * sy, 0), mat=paint, bevel=0.0)
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    box((0.1, 0.1, 0.1), loc=(0.82 * sx, 0.34 * sy, 0.33 * sz), mat=P.dark, bevel=0.01)
        for y in (-0.22, -0.08, 0.08, 0.22):
            cyl(0.022, 0.66, loc=(0.86, y, 0), mat=P.steel, n=8)
        box((0.03, 0.2, 0.08), loc=(0.87, -0.15, 0.1), mat=P.hot, bevel=0.0)


def cargo_logistics(P):
    """Stacked corrugated cargo containers lifted by a magnetic spreader clamp."""
    _container(P, (0, 0.2, -0.4), -25, P.acc)
    _container(P, (0.25, -0.55, -0.4), -25, P.paint((0.15, 0.3, 0.55)))
    _container(P, (0.12, -0.15, 0.4), -18, P.white)
    with grp(loc=(0.12, -0.15, 1.05), rot=(0, 0, -18)):
        box((1.5, 0.5, 0.12), mat=P.dark, bevel=0.02)
        box((1.3, 0.3, 0.06), loc=(0, 0, -0.08), mat=P.glow, bevel=0.0)
        for sx in (-1, 1):
            rod((0.65 * sx, 0, 0.06), (0, 0, 0.7), 0.025, P.steel, n=8)
        cyl(0.1, 0.15, loc=(0, 0, 0.72), mat=P.gold, n=16)
        rod((0, 0, 0.78), (0, 0, 1.3), 0.03, P.steel, n=8)


def smuggler_interception(P):
    """Three-prong magnetic boarding grapple trailing its tether cable."""
    with grp(loc=(0.2, -0.1, 0.0), rot=aim((0.55, -0.35, -0.75))):
        cyl(0.13, 1.3, loc=(0, 0, -0.35), mat=P.dark, n=16)
        cyl(0.2, 0.3, loc=(0, 0, -0.85), mat=P.hull, n=8, flat=True, bevel=0.02)
        for z in (-0.1, 0.05, 0.2):
            torus(0.16, 0.04, loc=(0, 0, z), mat=P.glow, n=24, m=8)
        lathe([(0, 0.3), (0.16, 0.3), (0.05, 0.7), (0, 0.72)], mat=P.steel, n=16)
        for k in range(3):
            a = math.radians(k * 120)
            c, s = math.cos(a), math.sin(a)
            pts = [(0.1 * c, 0.1 * s, 0.3), (0.55 * c, 0.55 * s, 0.25), (0.85 * c, 0.85 * s, -0.15),
                   (0.75 * c, 0.75 * s, -0.5)]
            tube(pts, 0.075, P.acc, taper_end=0.6)
            lathe([(0, 0), (0.06, 0.02), (0, 0.3)], loc=pts[-1], rot=aim((-0.1 * c, -0.1 * s, -1.0)), mat=P.steel, n=8)
        cyl(0.07, 0.15, loc=(0, 0, -1.05), mat=P.gold, n=12)
        tube([(0, 0, -1.1), (0.0, 0.1, -1.6), (-0.4, 0.5, -1.9), (-0.7, 0.2, -2.2), (-0.4, -0.3, -2.3),
              (0.1, -0.1, -2.6)], 0.05, P.rubber)


def fleet_diplomacy(P):
    """Two different starships docked nose-to-nose through a glowing accord seal ring."""
    def ship(sign, body, trim):
        with grp(loc=(1.1 * sign, 0.1 * sign, 0.05 * sign), rot=(0, 0, 90 if sign < 0 else -90)):
            lathe([(0, -1.0), (0.25, -0.9), (0.32, -0.3), (0.28, 0.4), (0.15, 0.75), (0, 0.8)], rot=(-90, 0, 0),
                  mat=body, n=16)
            prism([(0.25, 0.4), (1.2, -0.55), (1.15, -0.85), (0.25, -0.75)], 0.08, mat=trim, bevel=0.015)
            prism([(-0.25, -0.75), (-1.15, -0.85), (-1.2, -0.55), (-0.25, 0.4)], 0.08, mat=trim, bevel=0.015)
            prism([(0, 0), (0.45, 0.05), (0.3, 0.35)], 0.05, loc=(0, -0.6, 0.25), rot=(90, 0, -90), mat=trim,
                  bevel=0.01)
            cyl(0.2, 0.12, loc=(0, -1.02, 0), rot=(90, 0, 0), mat=P.glow, n=16)
            cyl(0.2, 0.2, loc=(0, 0.85, 0), rot=(90, 0, 0), mat=P.steel, n=16)
            torus(0.22, 0.04, loc=(0, 0.95, 0), rot=(90, 0, 0), mat=P.gold, n=24, m=6)
    with grp(rot=(42, 0, -12)):
        ship(-1, P.white, P.acc)
        ship(1, P.hull, P.acc_dark)
        with grp(rot=(0, 90, 0)):
            torus(0.32, 0.06, mat=P.hot, n=32, m=8)
            torus(0.45, 0.025, mat=P.holo, n=32, m=6)
            cyl(0.3, 0.2, mat=P.light(P.accent, 2.0, alpha=0.4), n=24)


def crew_training(P):
    """Sealed pilot flight helmet: opaque mirrored visor, crest stripe and comm module."""
    with grp(rot=(0, 0, -28)):
        shell(0.9, scale=(0.88, 1.0, 1.0), mat=P.white, cuts=[((0, 0, -0.42), (0, 0, 1))])
        shell(0.92, loc=(0, -0.03, 0.0), scale=(0.84, 1.0, 0.96), mat=P.visor,
              cuts=[((0, -0.25, 0), (0, -1, 0)), ((0, 0, -0.3), (0, 0, 1)), ((0, 0, 0.42), (0, 0, -1))])
        torus(0.92, 0.035, loc=(0, -0.03, 0.42), rot=(0, 0, 0), mat=P.dark, arc=110, start=215, n=24, m=6)
        torus(0.9, 0.08, rot=(0, 90, 0), mat=P.acc, arc=150, start=15, n=32, m=8)
        lathe([(0.55, -0.42), (0.62, -0.42), (0.6, -0.62), (0.45, -0.66), (0, -0.66)], mat=P.dark, n=32)
        torus(0.6, 0.05, loc=(0, 0, -0.5), mat=P.gold, n=40, m=8)
        cyl(0.24, 0.16, loc=(0.78, 0.05, -0.05), rot=(0, 90, 0), mat=P.hull, n=24, bevel=0.01)
        torus(0.2, 0.035, loc=(0.87, 0.05, -0.05), rot=(0, 90, 0), mat=P.glow, n=24, m=6)
        rod((0.82, 0.15, 0.05), (0.85, 0.45, 0.75), 0.02, P.steel, n=8)
        sph(0.04, loc=(0.85, 0.45, 0.77), mat=P.hot)
        box((0.25, 0.04, 0.06), loc=(-0.25, -0.86, 0.3), rot=(0, 0, 20), mat=P.light(P.accent, 3, alpha=0.6), bevel=0.0)


def ship_maintenance(P):
    """Coolant pipe elbow with bolted flange and pressure gauge, a wrench on the flange nut."""
    pipe = P.hull
    tube([(-1.4, 0.2, -0.6), (-0.4, 0.2, -0.6), (0.2, 0.2, -0.45), (0.4, 0.2, 0.2), (0.4, 0.2, 1.1)], 0.24, pipe)
    with grp(loc=(-0.55, 0.2, -0.6), rot=(0, 90, 0)):
        cyl(0.4, 0.14, mat=P.steel, n=32, bevel=0.01)
        for k in range(8):
            a = math.radians(k * 45 + 22.5)
            cyl(0.06, 0.2, loc=(0.32 * math.cos(a), 0.32 * math.sin(a), 0), mat=P.dark, n=6, flat=True)
    cyl(0.4, 0.14, loc=(0.4, 0.2, 0.75), mat=P.steel, n=32, bevel=0.01)
    torus(0.25, 0.05, loc=(0.4, 0.2, 0.3), mat=P.glow, n=32, m=8)
    rod((0.0, 0.2, -0.3), (-0.35, -0.2, 0.35), 0.06, P.steel, n=12)
    with grp(loc=(-0.45, -0.3, 0.5), rot=aim((-0.35, -1.0, 0.45))):
        cyl(0.42, 0.18, mat=P.gold, n=40, bevel=0.01)
        cyl(0.36, 0.02, loc=(0, 0, 0.09), mat=P.paint((0.9, 0.92, 0.95), metal=0.0, rough=0.3), n=40)
        torus(0.28, 0.025, loc=(0, 0, 0.1), mat=P.glow, arc=240, start=-30, n=32, m=6)
        bar((0, 0, 0.11), (0.2, 0.2, 0.11), 0.03, 0.02, mat=P.paint((0.9, 0.15, 0.1)), bevel=0.0)
        cyl(0.05, 0.04, loc=(0, 0, 0.12), mat=P.dark, n=12)
    with grp(loc=(-0.55, -0.15, -0.95), rot=(70, 10, 40)):
        box((1.4, 0.18, 0.06), loc=(0.75, 0, 0), mat=P.steel, bevel=0.03)
        box((0.9, 0.14, 0.07), loc=(0.85, 0, 0.0), mat=P.acc, bevel=0.02)
        prism([(-0.28, -0.2), (0.1, -0.12), (0.1, 0.12), (-0.28, 0.2), (-0.28, 0.08), (-0.05, 0.06),
               (-0.05, -0.06), (-0.28, -0.08)], 0.07, mat=P.steel, bevel=0.01)


def research_lab(P):
    """Sci-fi research microscope with glowing sample stage and turret objectives."""
    box((1.3, 0.95, 0.2), loc=(0, 0.05, -0.9), mat=P.hull, bevel=0.06)
    box((1.32, 0.97, 0.05), loc=(0, 0.05, -0.82), mat=P.acc, bevel=0.0)
    arm = [(-0.15, -0.8), (0.25, -0.8), (0.3, 0.3), (0.05, 0.75), (-0.35, 0.95), (-0.45, 0.75), (-0.15, 0.45),
           (-0.2, -0.1)]
    prism(arm, 0.35, loc=(0.35, 0.3, 0), rot=(90, 0, 180), mat=P.white, bevel=0.04)
    cyl(0.16, 0.12, loc=(0.38, -0.2, -0.1), rot=(90, 0, 0), mat=P.dark, n=16)
    cyl(0.12, 0.12, loc=(0.38, 0.82, -0.1), rot=(90, 0, 0), mat=P.dark, n=16)
    box((0.95, 0.75, 0.08), loc=(-0.25, 0.0, -0.3), mat=P.dark, bevel=0.02)
    box((0.5, 0.2, 0.03), loc=(-0.3, 0.0, -0.245), mat=P.glass, bevel=0.0)
    cyl(0.1, 0.03, loc=(-0.3, 0.0, -0.23), mat=P.hot, n=24)
    sph(0.25, loc=(-0.3, 0.0, -0.18), scale=(1, 1, 0.3), mat=P.light(P.accent, 2.0, alpha=0.25))
    cyl(0.25, 0.18, loc=(-0.2, 0.0, 0.62), rot=(0, -20, 0), mat=P.steel, n=24)
    for dx, h in ((-0.1, 0.4), (0.12, 0.3)):
        cyl(0.06, h, loc=(-0.28 + dx, 0.0, 0.42 - h / 2 + 0.1), mat=P.gold, n=16)
    rod((-0.12, 0.0, 0.7), (-0.6, 0.0, 1.35), 0.14, P.white, n=24)
    cyl(0.16, 0.18, loc=(-0.63, 0.0, 1.4), rot=aim((-0.48, 0, 0.65)), mat=P.dark, n=24)
    torus(0.15, 0.03, loc=(-0.68, 0.0, 1.47), rot=aim((-0.48, 0, 0.65)), mat=P.glow, n=24, m=6)
    tube([(0.55, 0.3, -0.85), (0.9, 0.4, -0.95), (1.1, 0.2, -0.98)], 0.03, P.rubber)


def citadel_construction(P):
    """Hexagonal drydock module under construction: scaffold frame, plated base and crane."""
    lathe([(0, -0.9), (1.0, -0.9), (1.05, -0.8), (1.0, 0.1), (0, 0.1)], mat=P.hull, n=6, flat=True, bevel=0.02,
          phase=math.pi / 6)
    lathe([(1.02, -0.55), (1.02, -0.35)], mat=P.acc, n=6, phase=math.pi / 6, cap=False)
    for k in range(6):
        a = math.radians(30 + k * 60)
        box((0.25, 0.05, 0.12), loc=(1.0 * math.cos(a) * 0.9, 1.0 * math.sin(a) * 0.9, -0.2),
            rot=(0, 0, math.degrees(a) + 90), mat=P.hot, bevel=0.0)
    corners = [(1.0 * math.cos(math.radians(30 + k * 60)), 1.0 * math.sin(math.radians(30 + k * 60))) for k in range(6)]
    beam = P.paint((0.95, 0.7, 0.2), metal=0.4, rough=0.4)
    for x, y in corners:
        rod((x * 0.95, y * 0.95, 0.1), (x * 0.95, y * 0.95, 1.2), 0.04, beam, n=6)
    for z in (0.65, 1.2):
        for (x0, y0), (x1, y1) in zip(corners, corners[1:] + corners[:1]):
            rod((x0 * 0.95, y0 * 0.95, z), (x1 * 0.95, y1 * 0.95, z), 0.03, beam, n=6)
    for (x0, y0), (x1, y1) in list(zip(corners, corners[1:] + corners[:1]))[:3]:
        rod((x0 * 0.95, y0 * 0.95, 0.1), (x1 * 0.95, y1 * 0.95, 0.65), 0.02, beam, n=6)
    for k in range(2):
        a = math.radians(210 + k * 60)
        box((0.95, 0.06, 0.5), loc=(0.85 * math.cos(a), 0.85 * math.sin(a), 0.38), rot=(0, 0, math.degrees(a) + 90),
            mat=P.white, bevel=0.02)
    base = Vector((-0.5, 0.45, 1.2))
    tip = Vector((0.9, -0.45, 2.1))
    box((0.35, 0.35, 0.3), loc=tuple(base), mat=P.dark, bevel=0.03)
    bar(tuple(base), tuple(tip), 0.14, 0.14, mat=P.acc, bevel=0.02)
    rod(tuple(tip), (0.9, -0.45, 1.45), 0.012, P.steel, n=6)
    box((0.6, 0.12, 0.25), loc=(0.9, -0.45, 1.32), rot=(0, 0, -30), mat=P.white, bevel=0.02)
    box((0.62, 0.13, 0.04), loc=(0.9, -0.45, 1.32), rot=(0, 0, -30), mat=P.glow, bevel=0.0)
    sph(0.07, loc=(0.4, -0.75, 0.65), mat=P.light((0.7, 0.9, 1.0), 8))


BUILDERS = {f.__name__: f for f in (colony_logistics, deep_recon, trade_brokerage, cargo_logistics,
                                    smuggler_interception, fleet_diplomacy, crew_training, ship_maintenance,
                                    research_lab, citadel_construction)}
