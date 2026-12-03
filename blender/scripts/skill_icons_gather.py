"""Skill icon builders - gathering skills (10). Each builder takes a Palette `P`."""
import math
import random

from mathutils import Vector

from icon_kit import (FACE_CAM, aim, bar, box, cyl, grp, helix, lathe, prism, radial_emit, ring_of, rock, rod,
                      sph, torus, tube)


def _crystal(P, mat, base, direction, r, h):
    """Hexagonal pointed crystal from `base` along `direction`."""
    lathe([(0, 0), (r, 0.02), (r, h * 0.72), (0, h)], loc=base, rot=aim(direction), mat=mat, n=6, flat=True)


def asteroid_mining(P):
    """Ore asteroid with amber crystal veins, bitten by a mining-laser drill head."""
    rk = P.rock
    rock(1.0, loc=(-0.25, 0.1, -0.2), mat=rk, seed=3, scale=(1.1, 1.0, 0.9))
    ore = P.paint(P.accent, metal=0.2, rough=0.2)
    for base, d, r, h in (((-0.6, -0.3, 0.45), (-0.5, -0.4, 1), 0.17, 0.75), ((-0.2, -0.5, 0.55), (0.1, -0.6, 1), 0.2, 0.9),
                          ((-0.9, -0.15, 0.1), (-1, -0.3, 0.5), 0.14, 0.55), ((0.05, -0.75, 0.05), (0.3, -1, 0.3), 0.13, 0.5)):
        _crystal(P, ore, base, d, r, h)
    hit = Vector((0.45, -0.55, 0.2))
    head = Vector((1.45, -0.95, 1.35))
    d = (hit - head).normalized()
    with grp(loc=tuple(head), rot=aim(d)):
        box((0.7, 0.55, 0.9), loc=(0, 0, -0.45), mat=P.hull, bevel=0.06)
        box((0.74, 0.2, 0.5), loc=(0, -0.2, -0.45), mat=P.acc, bevel=0.03)
        cyl(0.22, 0.5, loc=(0, 0, 0.2), mat=P.dark, n=24)
        for z in (0.05, 0.2, 0.35):
            cyl(0.3, 0.05, loc=(0, 0, z), mat=P.steel, n=8, bevel=0.01)
        lathe([(0.2, 0.45), (0.28, 0.55), (0.14, 0.62)], mat=P.gold, n=24)
        sph(0.13, loc=(0, 0, 0.6), mat=P.hot)
    rod(head + d * 0.6, hit, 0.06, P.hot, n=12)
    rod(head + d * 0.6, hit, 0.13, P.holo, n=16)
    sph(0.22, loc=tuple(hit), mat=P.hot)
    random.seed(5)
    for _ in range(7):
        v = Vector((random.uniform(-1, 1), random.uniform(-1, -0.2), random.uniform(-0.2, 1))).normalized()
        p = hit + v * random.uniform(0.3, 0.6)
        rod(tuple(p), tuple(p + v * 0.18), 0.025, P.fire, n=6)


def gas_siphoning(P):
    """Siphon intake funnel drawing glowing gas through a hose into a fuel canister."""
    with grp(loc=(0.65, 0.1, -0.2)):
        lathe([(0, -0.7), (0.32, -0.7), (0.45, -0.55), (0.45, 0.55), (0.32, 0.7), (0, 0.7)], mat=P.white, n=40)
        cyl(0.455, 0.32, loc=(0, 0, 0.0), mat=P.glow, n=40)
        for z in (-0.18, 0.18):
            torus(0.46, 0.03, loc=(0, 0, z), mat=P.dark, n=40, m=6)
        cyl(0.47, 0.12, loc=(0, 0, -0.45), mat=P.acc, n=40)
        cyl(0.12, 0.2, loc=(0, 0, 0.8), mat=P.gold, n=16)
        cyl(0.2, 0.06, loc=(0, 0, 0.92), mat=P.dark, n=8)
        cyl(0.13, 0.05, loc=(0.0, -0.44, 0.4), rot=(90, 0, 0), mat=P.steel, n=16)
        cyl(0.1, 0.02, loc=(0.0, -0.47, 0.4), rot=(90, 0, 0), mat=P.light((0.9, 0.95, 1.0), 2), n=16)
    tube([(0.65, 0.1, 0.72), (0.6, 0.05, 1.15), (0.0, -0.1, 1.35), (-0.55, -0.15, 1.0)], 0.09, P.rubber)
    with grp(loc=(-0.75, -0.2, 0.85), rot=aim((-0.7, -0.4, -0.55))):
        lathe([(0.1, -0.25), (0.13, 0.0), (0.42, 0.45), (0.5, 0.5), (0.46, 0.53), (0.36, 0.48), (0.1, 0.05),
               (0.07, -0.25)], mat=P.steel, n=40, closed=True)
        torus(0.47, 0.035, loc=(0, 0, 0.5), mat=P.acc, n=40)
        cyl(0.4, 0.02, loc=(0, 0, 0.44), mat=P.hot, n=32)
    gas = P.light(P.accent, 2.5, alpha=0.45)
    for i, (x, y, z, r) in enumerate(((-1.25, -0.6, 0.25, 0.22), (-1.55, -0.85, -0.05, 0.17),
                                      (-1.05, -0.45, 0.45, 0.15), (-1.75, -1.0, -0.35, 0.12))):
        sph(r, loc=(x, y, z), mat=gas if i % 2 else P.holo)


def ice_harvesting(P):
    """Translucent comet-ice chunk split by a heavy circular cutter blade."""
    ice = P.paint((0.55, 0.82, 1.0), metal=0.0, rough=0.08)
    ice_glow = P.light(P.accent, 1.2, alpha=0.5)
    rock(0.95, loc=(-0.2, 0, -0.15), mat=ice, seed=11, amp=0.22, subdiv=1, scale=(1.15, 1.0, 0.95))
    rock(0.97, loc=(-0.2, 0, -0.15), mat=ice_glow, seed=11, amp=0.22, subdiv=1, scale=(1.13, 0.98, 0.93))
    for base, d, r, h in (((-0.6, -0.2, 0.55), (-0.4, -0.3, 1), 0.16, 0.6), ((-0.95, 0.1, 0.25), (-1, 0, 0.6), 0.12, 0.45)):
        _crystal(P, ice, base, d, r, h)
    with grp(loc=(0.55, -0.25, 0.55), rot=(0, 25, -35)):
        cyl(0.72, 0.06, rot=(90, 0, 0), mat=P.steel, n=48)
        ring_of(20, 0.74, lambda x, y, z, a, i: prism([(-0.07, 0), (0.07, 0), (0.0, 0.14)], 0.07,
                                                    loc=(x, 0, y), rot=(90, -a + 90, 0), mat=P.steel, bevel=0.0))
        cyl(0.48, 0.07, rot=(90, 0, 0), mat=P.dark, n=48)
        for k in range(6):
            a = math.radians(k * 60)
            cyl(0.07, 0.08, loc=(0.32 * math.cos(a), 0, 0.32 * math.sin(a)), rot=(90, 0, 0), mat=P.glow, n=12)
        cyl(0.18, 0.12, rot=(90, 0, 0), mat=P.gold, n=24)
        bar((0, -0.12, 0), (0.95, -0.12, 0.85), 0.24, 0.16, mat=P.acc, bevel=0.03)
        box((0.5, 0.36, 0.42), loc=(1.05, -0.12, 0.95), rot=(0, -40, 0), mat=P.hull, bevel=0.05)
    random.seed(7)
    for _ in range(6):
        p = Vector((random.uniform(0.0, 1.0), random.uniform(-0.9, -0.5), random.uniform(-0.2, 0.4)))
        box((0.09, 0.09, 0.09), loc=tuple(p), rot=(random.uniform(0, 90), random.uniform(0, 90), 0), mat=ice, bevel=0.0)


def wreckage_salvaging(P):
    """Torn derelict hull panel with exposed ribs and wiring, cut by a plasma torch."""
    hull = P.paint((0.3, 0.33, 0.36), metal=0.6, rough=0.5)
    jag = [(-1.1, -0.85), (0.6, -0.85), (0.8, -0.5), (0.55, -0.2), (0.9, 0.05), (0.62, 0.35), (0.85, 0.7),
           (0.3, 0.6), (0.1, 0.9), (-1.1, 0.85)]
    with grp(rot=(78, 0, -22)):
        prism(jag, 0.16, mat=hull, bevel=0.02)
        prism([(-1.1, -0.85), (-0.6, -0.85), (-1.1, -0.35)], 0.2, loc=(0, 0, 0.0), mat=P.acc, bevel=0.01)
        box((1.2, 0.2, 0.05), loc=(-0.5, 0.45, 0.1), mat=P.acc, bevel=0.01)
        box((0.5, 0.35, 0.05), loc=(-0.6, -0.25, 0.1), mat=P.dark, bevel=0.01)
        for y in (-0.6, 0.0, 0.5):
            bar((-0.9, y, -0.15), (0.95 + 0.1 * y, y + 0.1, -0.2), 0.08, 0.14, mat=P.dark)
        tube([(0.5, -0.1, -0.05), (0.95, 0.0, 0.2), (1.15, 0.25, 0.1)], 0.03, P.paint((0.9, 0.2, 0.1)))
        tube([(0.5, 0.2, -0.05), (0.9, 0.35, -0.3), (1.1, 0.6, -0.2)], 0.03, P.paint((0.1, 0.5, 0.9)))
        for x in (-0.95, -0.95):
            for y in (-0.7, 0.7):
                cyl(0.04, 0.2, loc=(x, y, 0), mat=P.steel, n=8)
    with grp(loc=(1.25, -0.55, 0.55), rot=aim((-0.65, 0.1, -0.5))):
        cyl(0.14, 0.75, loc=(0, 0, -0.35), mat=P.hull, n=16, bevel=0.01)
        cyl(0.17, 0.25, loc=(0, 0, -0.5), mat=P.acc, n=16)
        lathe([(0.14, 0.0), (0.06, 0.3), (0.04, 0.3)], mat=P.copper, n=16)
        lathe([(0.04, 0.3), (0.08, 0.5), (0, 0.75)], mat=P.hot, n=16)
    hit = Vector((0.55, -0.45, 0.1))
    sph(0.13, loc=tuple(hit), mat=P.hot)
    random.seed(4)
    for _ in range(9):
        v = Vector((random.uniform(-0.2, 1), random.uniform(-1, -0.2), random.uniform(-1, 0.3))).normalized()
        rod(tuple(hit + v * 0.2), tuple(hit + v * random.uniform(0.4, 0.7)), 0.018, P.fire, n=6)


def deep_scavenging(P):
    """Rugged flight-recorder black box pulled from a debris field."""
    with grp(rot=(0, 0, -28)):
        box((1.5, 0.95, 1.0), mat=P.acc, bevel=0.1, seg=3)
        for x in (-0.42, 0.42):
            box((0.16, 1.0, 1.05), loc=(x, 0, 0), mat=P.white, bevel=0.03)
        for x in (-0.8, 0.8):
            box((0.12, 1.02, 1.02), loc=(x, 0, 0), mat=P.dark, bevel=0.03)
            for z in (-0.3, 0.0, 0.3):
                box((0.16, 1.05, 0.07), loc=(x, 0, z), mat=P.dark, bevel=0.01)
        tube([(-0.45, 0, 0.5), (-0.4, 0, 0.82), (0.4, 0, 0.82), (0.45, 0, 0.5)], 0.06, P.dark, smooth=False)
        box((0.55, 0.06, 0.3), loc=(0, -0.48, 0.05), mat=P.dark, bevel=0.02)
        box((0.4, 0.07, 0.06), loc=(0, -0.5, 0.12), mat=P.hot, bevel=0.0)
        box((0.4, 0.07, 0.05), loc=(0, -0.5, -0.02), mat=P.screen, bevel=0.0)
        sph(0.07, loc=(0.6, -0.48, 0.38), mat=P.light((1, 0.2, 0.1), 6))
    random.seed(9)
    for i, (x, y, z) in enumerate(((-1.2, -0.3, 0.75), (1.15, -0.4, -0.55), (-1.05, -0.6, -0.6), (1.0, 0.2, 0.85))):
        if i % 2:
            rock(0.18, loc=(x, y, z), mat=P.rock, seed=i + 2, subdiv=1)
        else:
            box((0.32, 0.05, 0.2), loc=(x, y, z), rot=(random.uniform(0, 60), 30, random.uniform(0, 90)),
                mat=P.hull, bevel=0.01)


def solar_skimming(P):
    """Heat-shielded skimmer probe diving past a blazing star with prominences."""
    sun = P.light((1.0, 0.45, 0.05), 4.0)
    sph(1.05, loc=(0.25, 0.4, 0.3), mat=radial_emit((1.0, 0.8, 0.2), (0.95, 0.18, 0.02), strength=5.0,
                                                    scale=1.05, swirl=5.0))
    sph(1.16, loc=(0.25, 0.4, 0.3), mat=P.light((1.0, 0.3, 0.03), 3.0, alpha=0.35))
    sph(1.34, loc=(0.25, 0.4, 0.3), mat=P.light((1.0, 0.25, 0.02), 2.0, alpha=0.12))
    with grp(loc=(0.25, 0.4, 0.3), rot=FACE_CAM):
        torus(0.45, 0.07, loc=(0.95, 0.45, 0.0), rot=(0, 0, -30), mat=sun, arc=200, start=-100, n=24, m=8)
        torus(0.32, 0.06, loc=(-0.75, 0.8, 0.0), rot=(0, 0, 50), mat=sun, arc=200, start=-100, n=24, m=8)
    with grp(loc=(-0.85, -1.0, -0.65), rot=aim((0.45, 0.6, 0.45)), scale=1.4):
        lathe([(0, 0.25), (0.55, 0.05), (0.6, 0.0), (0.55, -0.03), (0, 0.15)], mat=P.gold, n=40, closed=True)
        torus(0.57, 0.03, loc=(0, 0, 0.01), mat=P.white, n=40, m=6)
        cyl(0.18, 0.5, loc=(0, 0, -0.25), mat=P.white, n=16, bevel=0.01)
        cyl(0.19, 0.1, loc=(0, 0, -0.3), mat=P.acc, n=16)
        for sx in (-1, 1):
            box((0.55, 0.3, 0.03), loc=(0.45 * sx, 0, -0.35), mat=P.paint((0.05, 0.1, 0.3), metal=0.6, rough=0.2), bevel=0.0)
            rod((0.15 * sx, 0, -0.35), (0.2 * sx, 0, -0.35), 0.02, P.steel)
        cyl(0.1, 0.12, loc=(0, 0, -0.55), mat=P.glow, n=12)


def core_drilling(P):
    """Heavy fluted core drill boring into a cracked planetary crust slab."""
    rock(1.1, loc=(0, 0, -0.95), mat=P.rock, seed=21, amp=0.18, scale=(1.3, 1.1, 0.4), cut_z=-0.1)
    for a in (20, 140, 260):
        r = math.radians(a)
        rod((0.25 * math.cos(r), 0.25 * math.sin(r), -0.83), (0.9 * math.cos(r), 0.8 * math.sin(r), -0.88),
            0.03, P.fire, n=6)
    sph(0.22, loc=(0, 0, -0.82), scale=(1.4, 1.4, 0.4), mat=P.hot)
    with grp(rot=(0, 8, 0)):
        lathe([(0, -0.75), (0.08, -0.6), (0.28, -0.05), (0.32, 0.6), (0, 0.6)], mat=P.steel, n=32)
        helix(0.3, 0.06, 0.55, -0.6, 2.6, 0.06, mat=P.gold, phase=0.0)
        helix(0.3, 0.06, 0.55, -0.6, 2.6, 0.06, mat=P.gold, phase=math.pi)
        cyl(0.36, 0.2, loc=(0, 0, 0.72), mat=P.dark, n=8, bevel=0.02)
        lathe([(0, 0.8), (0.55, 0.8), (0.6, 0.9), (0.6, 1.45), (0.5, 1.55), (0, 1.55)], mat=P.hull, n=8,
              flat=True, bevel=0.02, phase=math.pi / 8)
        cyl(0.62, 0.16, loc=(0, 0, 1.15), mat=P.acc, n=8, flat=True)
        for k in range(4):
            a = math.radians(45 + k * 90)
            box((0.1, 0.12, 0.3), loc=(0.6 * math.cos(a), 0.6 * math.sin(a), 1.35), rot=(0, 0, k * 90 + 45),
                mat=P.glow, bevel=0.01)
        cyl(0.22, 0.3, loc=(0, 0, 1.7), mat=P.dark, n=16)
        for sx in (-1, 1):
            rod((0.5 * sx, 0, 1.3), (1.05 * sx, -0.1, -0.7), 0.06, P.dark)
            cyl(0.12, 0.08, loc=(1.05 * sx, -0.1, -0.72), mat=P.steel, n=12)


def exo_botany(P):
    """Alien bioluminescent plant growing inside a pressurised hydroponic pod."""
    lathe([(0, 0), (0.78, 0), (0.82, 0.1), (0.75, 0.3), (0, 0.3)], mat=P.hull, n=40, bevel=0.01)
    torus(0.78, 0.035, loc=(0, 0, 0.22), mat=P.glow, n=48)
    cyl(0.62, 0.05, loc=(0, 0, 0.33), mat=P.paint((0.12, 0.07, 0.04), metal=0.0, rough=0.9), n=40)
    lathe([(0.66, 0.3), (0.66, 1.25), (0.5, 1.6), (0.0, 1.72)], mat=P.glass, n=40, cap=False)
    torus(0.67, 0.04, loc=(0, 0, 1.25), mat=P.steel, n=48, m=8)
    cyl(0.18, 0.12, loc=(0, 0, 1.74), mat=P.steel, n=16)
    leaf = P.paint((0.1, 0.55, 0.15), metal=0.0, rough=0.45)
    tube([(0, 0, 0.35), (0.05, 0.02, 0.7), (-0.05, 0, 1.0), (0.02, -0.02, 1.2)], 0.045, leaf)
    for k, (h, ang, tilt) in enumerate(((0.5, 0, 50), (0.65, 130, 45), (0.8, 250, 40), (0.95, 60, 35), (1.05, 190, 30))):
        a = math.radians(ang)
        with grp(loc=(0, 0, h), rot=(0, 0, ang)):
            sph(0.26 - k * 0.02, loc=(0.24, 0, 0.06), rot=(0, -tilt, 0), scale=(1.0, 0.45, 0.12), mat=leaf)
            box((0.32, 0.015, 0.02), loc=(0.24, 0, 0.09), rot=(0, -tilt, 0), mat=P.glow, bevel=0.0)
    sph(0.15, loc=(0.02, -0.02, 1.27), mat=P.hot)
    sph(0.24, loc=(0.02, -0.02, 1.27), mat=P.light(P.accent, 2.0, alpha=0.3))


def nebula_condensing(P):
    """Pink nebula cloud drawn into a coil condenser, dripping a compressed isotope gem."""
    cloud = [(-1.2, 0.3, 0.9, 0.45), (-0.75, 0.2, 1.15, 0.38), (-1.45, 0.1, 0.45, 0.32), (-0.85, 0.0, 0.7, 0.3),
             (-0.35, 0.1, 1.0, 0.24)]
    for i, (x, y, z, r) in enumerate(cloud):
        sph(r, loc=(x, y, z), mat=P.light(P.accent, 2.5, alpha=0.55 if i % 2 else 0.4))
        sph(r * 0.55, loc=(x, y - 0.1, z), mat=P.light((1.0, 0.75, 0.95), 2.0, alpha=0.5))
    a, b = Vector((-0.2, 0, 0.75)), Vector((0.85, 0, -0.35))
    d = b - a
    with grp(loc=tuple(a), rot=aim(d)):
        lathe([(0.15, -0.35), (0.42, -0.05), (0.45, 0.0), (0.2, 0.05), (0.13, -0.3)], mat=P.steel, n=32, closed=True)
        cyl(0.13, d.length, loc=(0, 0, d.length / 2), mat=P.light(P.accent, 3.0, alpha=0.75), n=24)
        helix(0.24, 0.24, 0.12, d.length - 0.15, 5.0, 0.05, mat=P.copper)
        for z in (0.1, d.length - 0.1):
            cyl(0.3, 0.1, loc=(0, 0, z), mat=P.dark, n=8, bevel=0.01)
        cyl(0.18, 0.2, loc=(0, 0, d.length + 0.08), mat=P.hull, n=16)
    gem = P.paint(P.accent, metal=0.1, rough=0.1)
    lathe([(0, -0.3), (0.26, 0.0), (0.2, 0.12), (0, 0.16)], loc=(1.05, -0.05, -0.85), mat=gem, n=8, flat=True)
    sph(0.36, loc=(1.05, -0.05, -0.85), mat=P.light(P.accent, 2.0, alpha=0.25))


def graviton_trapping(P):
    """Black hole with glowing accretion disk, held by three graviton trap pylons."""
    black = P.paint((0.0, 0.0, 0.0), metal=0.0, rough=0.2)
    with grp(rot=(14, 0, -10)):
        sph(0.5, mat=black)
        torus(0.53, 0.025, mat=P.light((1.0, 0.85, 1.0), 6), n=64, m=8)
        lathe([(0.62, -0.02), (1.5, 0.0), (0.62, 0.02)], mat=_disk_mat(P), n=64, closed=True)
        torus(1.5, 0.02, mat=P.holo, n=64, m=6)
    for k in range(3):
        a = math.radians(90 + k * 120)
        direction = Vector((math.cos(a), -0.35, math.sin(a))).normalized()
        base = direction * 1.65
        with grp(loc=tuple(base), rot=aim(-direction)):
            lathe([(0, -0.45), (0.2, -0.4), (0.22, 0.0), (0.12, 0.25), (0.05, 0.42), (0, 0.45)], mat=P.dark, n=6,
                  flat=True)
            torus(0.2, 0.04, loc=(0, 0, -0.15), mat=P.gold, n=6, m=6)
            sph(0.08, loc=(0, 0, 0.47), mat=P.hot)
        rod(tuple(base - direction * 0.55), tuple(direction * 0.6), 0.025, P.holo, n=8)


def _disk_mat(P):
    return radial_emit((1.0, 0.75, 0.45), P.accent, strength=4.0, scale=1.5, swirl=6.0)


BUILDERS = {f.__name__: f for f in (asteroid_mining, gas_siphoning, ice_harvesting, wreckage_salvaging,
                                    deep_scavenging, solar_skimming, core_drilling, exo_botany,
                                    nebula_condensing, graviton_trapping)}
