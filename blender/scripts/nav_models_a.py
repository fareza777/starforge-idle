"""
nav_models_a.py - hand-modelled hero objects for the 10 header navigation icons.

Each builder takes a nav_kit.Mats and builds around the origin (Z up, front = -Y,
camera front-right-above). Sizes are ~2 units; nav_kit.render auto-frames them.
"""
import math

import icon_kit as K
from nav_kit import bolts, gear, hexagon, star4


# ------------------------------------------------------------------------------ credits
def _chip(m, loc, rot, top=False):
    with K.grp(loc=loc, rot=rot):
        hexagon(0.8, 0.16, mat=m.gold, bevel=0.025)
        # reeded / engraved rim: notches along each of the six edges
        ap = 0.8 * math.cos(math.radians(30))
        for i in range(6):
            ang = 60 * i
            c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
            for t in (-0.24, 0.0, 0.24):
                K.box((0.05, 0.07, 0.1), loc=(c * ap - s * t, s * ap + c * t, 0), rot=(0, 0, ang), mat=m.dark, bevel=0.0)
        hexagon(0.64, 0.03, loc=(0, 0, 0.075), mat=m.dark, bevel=0.006)
        hexagon(0.5, 0.05, loc=(0, 0, 0.09), mat=m.gold, bevel=0.01)
        hexagon(0.3, 0.05, loc=(0, 0, 0.1), mat=m.cyan if top else m.dark, bevel=0.008)
        if top:
            for i in range(6):
                a = math.radians(30 + 60 * i)
                K.box((0.12, 0.035, 0.03), loc=(0.4 * math.cos(a), 0.4 * math.sin(a), 0.12),
                      rot=(0, 0, math.degrees(a) + 90), mat=m.cyan, bevel=0.0)


def credits(m):
    for i, (dx, dy, rz) in enumerate(((0.0, 0.0, 0), (0.05, -0.03, 9), (-0.04, 0.02, -6), (0.03, 0.02, 14))):
        _chip(m, (dx - 0.25, dy + 0.15, 0.17 * i), (0, 0, rz), top=(i == 3))
    _chip(m, (0.75, -0.55, 0.42), (68, 0, 28), top=True)


# ------------------------------------------------------------------------------ cargo
def cargo(m):
    L, W, H = 2.1, 1.05, 1.05
    K.box((L, W, H), mat=m.paint, bevel=0.03)
    # corrugated ribs on the long sides and roof
    for i in range(9):
        x = -L / 2 + 0.2 + i * (L - 0.4) / 8
        K.box((0.07, W + 0.06, H - 0.18), loc=(x, 0, 0), mat=m.paint_dark, bevel=0.012)
        K.box((0.07, W - 0.18, H + 0.05), loc=(x, 0, 0), mat=m.paint_dark, bevel=0.012)
    # steel frame rails + corner castings
    for y in (-W / 2, W / 2):
        for z in (-H / 2, H / 2):
            K.box((L + 0.04, 0.1, 0.1), loc=(0, y, z), mat=m.hull, bevel=0.015)
    for x in (-L / 2, L / 2):
        for y in (-W / 2, W / 2):
            K.box((0.1, 0.1, H + 0.04), loc=(x, y, 0), mat=m.hull, bevel=0.015)
            for z in (-H / 2, H / 2):
                K.box((0.17, 0.17, 0.17), loc=(x, y, z), mat=m.steel, bevel=0.02)
    # heavy gold clamp bands
    for x in (-0.55, 0.55):
        K.box((0.16, W + 0.14, 0.12), loc=(x, 0, H / 2 + 0.04), mat=m.gold, bevel=0.02)
        K.box((0.16, 0.12, H + 0.16), loc=(x, -W / 2 - 0.05, 0), mat=m.gold, bevel=0.02)
        K.box((0.24, 0.16, 0.24), loc=(x, -W / 2 - 0.1, 0.0), mat=m.dark, bevel=0.03)
        K.cyl(0.06, 0.05, loc=(x, -W / 2 - 0.19, 0.0), rot=(90, 0, 0), mat=m.glow, n=16)
    # door end: lock bars + hazard plate
    K.box((0.04, W - 0.2, H - 0.2), loc=(L / 2 + 0.02, 0, 0), mat=m.hull, bevel=0.01)
    for y in (-0.22, 0.22):
        K.cyl(0.035, H - 0.12, loc=(L / 2 + 0.07, y, 0), mat=m.steel, n=12)
        K.box((0.06, 0.12, 0.08), loc=(L / 2 + 0.07, y, 0.0), mat=m.gold, bevel=0.01)
    K.box((0.03, W - 0.3, 0.14), loc=(L / 2 + 0.05, 0, -0.32), mat=m.hazard, bevel=0.0)
    # stencil light strips on the front face
    K.box((0.7, 0.02, 0.07), loc=(0, -W / 2 - 0.035, 0.3), mat=m.glow, bevel=0.0)
    K.box((0.4, 0.02, 0.05), loc=(-0.15, -W / 2 - 0.035, -0.32), mat=m.glow, bevel=0.0)


# ------------------------------------------------------------------------------ combat
def _railgun(m):
    K.box((0.16, 0.16, 2.5), mat=m.dark, bevel=0.02)
    for x in (-0.13, 0.13):
        K.box((0.07, 0.24, 2.35), loc=(x, 0, 0.1), mat=m.steel, bevel=0.012)
    K.box((0.08, 0.06, 1.7), loc=(0, -0.09, 0.4), mat=m.glow, bevel=0.0)
    for i in range(5):
        K.box((0.42, 0.34, 0.08), loc=(0, 0, -0.35 + i * 0.32), mat=m.paint, bevel=0.015)
    K.box((0.46, 0.4, 0.6), loc=(0, 0, -1.05), mat=m.paint, bevel=0.04)
    K.box((0.5, 0.3, 0.1), loc=(0, 0, -0.75), mat=m.gold, bevel=0.015)
    K.box((0.3, 0.44, 0.22), loc=(0, 0, -1.2), mat=m.dark, bevel=0.02)
    K.box((0.24, 0.26, 0.1), loc=(0, 0, 1.3), mat=m.gold, bevel=0.015)
    K.box((0.12, 0.12, 0.18), loc=(0, 0, 1.38), mat=m.hot, bevel=0.0)


def combat(m):
    for y, ry in ((-0.18, 38), (0.18, -38)):
        with K.grp(loc=(0, y, 0), rot=(0, ry, 0)):
            _railgun(m)
    # targeting hub where the barrels cross
    with K.grp(loc=(0, -0.42, 0.0), rot=(90, 0, 0)):
        K.torus(0.3, 0.04, mat=m.gold, n=40, m=10)
        K.cyl(0.24, 0.08, mat=m.dark, n=32, bevel=0.01)
        K.cyl(0.08, 0.1, loc=(0, 0, 0.03), mat=m.hot, n=20)
        for a in (0, 90, 180, 270):
            K.box((0.06, 0.18, 0.06), loc=(0.38 * math.cos(math.radians(a)), 0.38 * math.sin(math.radians(a)), 0),
                  rot=(0, 0, a + 90), mat=m.glow, bevel=0.0)


# ------------------------------------------------------------------------------ market
def market(m):
    # exchange dais: hex plinth, glowing emitter ring, gold trim
    hexagon(1.0, 0.22, loc=(0, 0, 0.11), mat=m.hull, bevel=0.03)
    hexagon(1.03, 0.05, loc=(0, 0, 0.03), mat=m.gold, bevel=0.01)
    hexagon(0.84, 0.1, loc=(0, 0, 0.27), mat=m.dark, bevel=0.02)
    K.torus(0.72, 0.035, loc=(0, 0, 0.33), mat=m.glow, n=48, m=8)
    for i in range(6):
        a = math.radians(60 * i)
        K.box((0.16, 0.08, 0.06), loc=(0.98 * math.cos(a), 0.98 * math.sin(a), 0.16),
              rot=(0, 0, 60 * i + 90), mat=m.glow, bevel=0.0)
    # solid rising trade bars with lit caps
    hs = (0.45, 0.75, 0.6, 1.1)
    for i, h in enumerate(hs):
        x = -0.5 + i * 0.33
        K.box((0.24, 0.24, h), loc=(x, 0.12, 0.32 + h / 2), mat=m.paint, bevel=0.025)
        K.box((0.26, 0.26, 0.06), loc=(x, 0.12, 0.32 + h), mat=m.gold, bevel=0.01)
        K.box((0.04, 0.02, h - 0.12), loc=(x, -0.005, 0.32 + h / 2), mat=m.glow, bevel=0.0)
    # bold up-trend arrow across the bars
    pts = [(-0.75, -0.25, 0.75), (-0.3, -0.25, 1.05), (0.05, -0.25, 0.9), (0.55, -0.25, 1.5)]
    for p0, p1 in zip(pts, pts[1:]):
        K.rod(p0, p1, 0.07, mat=m.hot)
    for p in pts[:-1]:
        K.sph(0.09, loc=p, mat=m.hot)
    d = (0.5, 0, 0.6)
    K.cyl(0.2, 0.36, loc=(0.66, -0.25, 1.63), rot=K.aim(d), r2=0.0, mat=m.hot, n=24)


# ------------------------------------------------------------------------------ missions
def missions(m):
    with K.grp(rot=(22, 0, 18)):
        K.box((1.5, 1.95, 0.12), mat=m.hull, bevel=0.04)
        K.box((1.3, 1.6, 0.02), loc=(0, 0.06, 0.06), mat=m.screen, bevel=0.0)
        for i in range(5):
            K.box((1.26, 0.012, 0.01), loc=(0, -0.65 + 0.3 * i + 0.06, 0.075), mat=m.holo_soft, bevel=0.0)
            K.box((0.012, 1.56, 0.01), loc=(-0.5 + 0.25 * i, 0.06, 0.075), mat=m.holo_soft, bevel=0.0)
        route = [(-0.45, -0.55, 0.08), (-0.15, -0.2, 0.08), (0.25, -0.35, 0.08), (0.3, 0.3, 0.08), (0.0, 0.5, 0.08)]
        for a, b in zip(route, route[1:]):
            K.rod(a, b, 0.022, mat=m.glow)
        for p in route:
            K.cyl(0.05, 0.03, loc=p, mat=m.hot, n=12)
        for x, y in ((-0.72, -0.94), (0.72, -0.94), (-0.72, 0.94), (0.72, 0.94)):
            K.box((0.2, 0.2, 0.15), loc=(x, y, 0.0), mat=m.gold, bevel=0.03)
        K.box((0.4, 0.08, 0.05), loc=(0, -0.92, 0.07), mat=m.glow, bevel=0.0)
    # holo beam + waypoint marker standing up from the pad
    K.cyl(0.05, 0.62, loc=(0.02, 0.18, 0.55), r2=0.16, mat=m.holo_soft, n=20)
    with K.grp(loc=(0.02, 0.18, 1.12)):
        K.sph(0.26, scale=(1, 1, 1.5), seg=4, rings=2, mat=m.hot, flat=True)
        K.torus(0.36, 0.025, rot=(90, 0, 20), mat=m.glow, n=40, m=8)
        K.torus(0.36, 0.025, rot=(0, 0, 0), loc=(0, 0, -0.45), mat=m.holo, n=40, m=8)


# ------------------------------------------------------------------------------ mastery
def mastery(m):
    with K.grp(rot=(62, 0, 28)):
        # ribbon tails (behind the medal)
        for sx in (-1, 1):
            pts = [(0.05 * sx, 0.1), (0.5 * sx, -0.25), (0.62 * sx, -1.25), (0.4 * sx, -1.05), (0.2 * sx, -1.3), (0.02 * sx, -0.3)]
            K.prism(pts if sx > 0 else list(reversed(pts)), 0.06, loc=(0, 0, -0.14), mat=m.paint, bevel=0.01)
            K.box((0.05, 0.9, 0.07), loc=(0.42 * sx, -0.75, -0.12), rot=(0, 0, -8 * sx), mat=m.gold, bevel=0.005)
        gear(0.98, 0.18, 28, tooth=0.1, mat=m.gold)
        K.cyl(0.86, 0.2, mat=m.hull, n=64, bevel=0.015)
        K.torus(0.78, 0.03, loc=(0, 0, 0.1), mat=m.gold, n=64, m=8)
        K.torus(0.62, 0.018, loc=(0, 0, 0.1), mat=m.glow, n=64, m=6)
        star4(0.7, 0.2, 0.16, loc=(0, 0, 0.12), mat=m.steel, bevel=0.03)
        star4(0.42, 0.12, 0.1, loc=(0, 0, 0.18), rot=(0, 0, 45), mat=m.gold, bevel=0.02)
        hexagon(0.13, 0.1, loc=(0, 0, 0.25), mat=m.hot, bevel=0.01)
        for i in range(4):
            a = math.radians(45 + 90 * i)
            K.cyl(0.05, 0.06, loc=(0.7 * math.cos(a), 0.7 * math.sin(a), 0.12), mat=m.glow, n=12)


# ------------------------------------------------------------------------------ daily
def daily(m):
    W, D, H = 1.7, 1.15, 0.8
    K.box((W, D, H), loc=(0, 0, H / 2), mat=m.hull, bevel=0.04)
    for x in (-W / 2 + 0.12, W / 2 - 0.12):
        K.box((0.2, D + 0.06, H + 0.04), loc=(x, 0, H / 2), mat=m.gold, bevel=0.025)
    K.box((W + 0.04, D + 0.04, 0.1), loc=(0, 0, 0.05), mat=m.dark, bevel=0.02)
    K.box((0.5, 0.06, 0.3), loc=(0, -D / 2 - 0.02, H * 0.55), mat=m.dark, bevel=0.02)
    K.box((0.24, 0.04, 0.1), loc=(0, -D / 2 - 0.05, H * 0.55), mat=m.glow, bevel=0.0)
    # inner glow + opened lid hinged at the back edge
    K.box((W - 0.12, D - 0.12, 0.04), loc=(0, 0, H - 0.02), mat=m.glow, bevel=0.0)
    with K.grp(loc=(0, D / 2, H), rot=(-112, 0, 0)):
        K.box((W, D, 0.14), loc=(0, -D / 2, 0.07), mat=m.hull, bevel=0.035)
        for x in (-W / 2 + 0.12, W / 2 - 0.12):
            K.box((0.2, D + 0.04, 0.18), loc=(x, -D / 2, 0.07), mat=m.gold, bevel=0.02)
        K.box((W - 0.5, D - 0.4, 0.02), loc=(0, -D / 2, -0.005), mat=m.glow, bevel=0.0)
    # light shaft + rewards rising from the crate
    hexagon(0.24, 0.06, loc=(-0.15, -0.05, H + 0.55), rot=(65, 0, 20), mat=m.gold, bevel=0.012)
    hexagon(0.15, 0.04, loc=(-0.13, -0.08, H + 0.555), rot=(65, 0, 20), mat=m.hot, bevel=0.0)
    K.sph(0.16, loc=(0.35, -0.1, H + 0.8), scale=(1, 1, 1.5), seg=6, rings=2, mat=m.cyan, flat=True)


# ------------------------------------------------------------------------------ achievements
def achievements(m):
    hexagon(0.82, 0.24, loc=(0, 0, 0.12), mat=m.hull, bevel=0.03)
    hexagon(0.85, 0.05, loc=(0, 0, 0.17), mat=m.glow, bevel=0.0)
    hexagon(0.66, 0.16, loc=(0, 0, 0.3), mat=m.gold, bevel=0.025)
    hexagon(0.5, 0.06, loc=(0, -0.0, 0.25), rot=(90, 0, 0), mat=m.dark, bevel=0.0)
    prof = [(0.0, 0.38), (0.34, 0.38), (0.3, 0.46), (0.12, 0.54), (0.09, 0.82), (0.16, 0.9), (0.1, 0.98),
            (0.42, 1.06), (0.62, 1.3), (0.72, 1.6), (0.78, 1.82), (0.72, 1.84), (0.64, 1.6), (0.0, 1.4)]
    K.lathe(prof, mat=m.gold, n=64)
    K.torus(0.1, 0.035, loc=(0, 0, 0.88), mat=m.dark, n=24, m=8)
    K.torus(0.6, 0.03, loc=(0, 0, 1.32), mat=m.cyan, n=48, m=8)
    K.cyl(0.66, 0.03, loc=(0, 0, 1.72), mat=m.cyan, n=48)
    for sx in (-1, 1):
        K.torus(0.34, 0.06, loc=(0.7 * sx, 0, 1.4), rot=(90, 0, 0), arc=180, start=-90 if sx > 0 else 90,
                mat=m.gold, n=24, m=10)
    with K.grp(loc=(0, 0, 2.22)):
        K.sph(0.24, scale=(1, 1, 1.7), seg=6, rings=2, mat=m.cyan, flat=True)
        K.torus(0.34, 0.02, rot=(80, 0, 30), mat=m.gold, n=40, m=6)


# ------------------------------------------------------------------------------ settings
def settings(m):
    with K.grp(rot=(64, 0, 26)):
        gear(0.86, 0.24, 14, tooth=0.22, mat=m.steel)
        K.cyl(0.6, 0.26, mat=m.hull, n=48, bevel=0.015)
        for i in range(5):
            a = math.radians(90 + 72 * i)
            K.cyl(0.13, 0.28, loc=(0.4 * math.cos(a), 0.4 * math.sin(a), 0), mat=m.dark, n=24)
        K.cyl(0.26, 0.34, mat=m.steel, n=32, bevel=0.02)
        K.torus(0.19, 0.03, loc=(0, 0, 0.17), mat=m.cyan, n=32, m=8)
        K.cyl(0.1, 0.36, mat=m.dark, n=6)
        bolts([(0.22 * math.cos(math.radians(60 * i)), 0.22 * math.sin(math.radians(60 * i)), 0.17) for i in range(6)],
              r=0.03, mat=m.gold)
        with K.grp(loc=(0.98, 0.72, -0.22), rot=(0, 0, 13)):
            gear(0.5, 0.2, 10, tooth=0.2, mat=m.gold)
            K.cyl(0.3, 0.22, mat=m.dark, n=32, bevel=0.01)
            K.cyl(0.14, 0.26, mat=m.gold, n=24, bevel=0.01)
            K.cyl(0.06, 0.28, mat=m.cyan, n=12)
        with K.grp(loc=(-0.88, -0.82, 0.12), rot=(0, 0, 7)):
            gear(0.34, 0.16, 8, tooth=0.16, mat=m.hull)
            K.cyl(0.12, 0.2, mat=m.steel, n=24, bevel=0.01)


# ------------------------------------------------------------------------------ shipyard
def small_ship(m, body=None, accent=None):
    body = body or m.light
    accent = accent or m.paint
    pts = [(0, 1.05), (0.16, 0.55), (0.72, -0.28), (0.74, -0.56), (0.28, -0.44), (0.22, -0.72),
           (-0.22, -0.72), (-0.28, -0.44), (-0.74, -0.56), (-0.72, -0.28), (-0.16, 0.55)]
    K.prism(pts, 0.1, mat=body, bevel=0.02)
    K.sph(0.24, loc=(0, -0.05, 0.05), scale=(1, 3.4, 0.7), mat=accent)
    K.sph(0.12, loc=(0, 0.35, 0.14), scale=(1, 2.2, 0.8), mat=m.glass)
    for sx in (-1, 1):
        K.box((0.08, 0.5, 0.03), loc=(0.45 * sx, -0.3, 0.06), rot=(0, 0, 28 * sx), mat=accent, bevel=0.005)
        K.cyl(0.11, 0.35, loc=(0.16 * sx, -0.66, 0.04), rot=(90, 0, 0), mat=m.dark, n=20, bevel=0.01)
        K.cyl(0.08, 0.02, loc=(0.16 * sx, -0.84, 0.04), rot=(90, 0, 0), mat=m.hot, n=20)
        K.box((0.04, 0.3, 0.22), loc=(0.62 * sx, -0.45, 0.1), mat=accent, bevel=0.01)


def shipyard(m):
    # dock floor slab with hazard edges and guide lights
    K.box((2.6, 1.5, 0.16), loc=(0, 0.1, 0), mat=m.hull, bevel=0.025)
    K.box((2.6, 0.1, 0.05), loc=(0, -0.62, 0.09), mat=m.hazard, bevel=0.0)
    for x in (-0.9, -0.3, 0.3, 0.9):
        K.box((0.26, 0.05, 0.03), loc=(x, -0.67, 0.0), mat=m.glow, bevel=0.0)
    # gantry arch behind the ship: two lattice pylons + heavy top beam with crane arms
    for sx in (-1, 1):
        x = 1.15 * sx
        for xo in (-0.12, 0.12):
            K.box((0.1, 0.12, 1.95), loc=(x + xo, 0.6, 1.0), mat=m.steel, bevel=0.012)
        for i in range(4):
            z0 = 0.12 + i * 0.45
            K.bar((x - 0.12, 0.6, z0), (x + 0.12, 0.6, z0 + 0.45), 0.05, 0.05, mat=m.dark)
        K.box((0.34, 0.2, 0.12), loc=(x, 0.6, 0.12), mat=m.gold, bevel=0.02)
        K.box((0.08, 0.05, 0.08), loc=(x, 0.52, 1.6), mat=m.hot, bevel=0.0)
    K.box((2.7, 0.3, 0.26), loc=(0, 0.6, 2.05), mat=m.paint, bevel=0.03)
    K.box((2.5, 0.05, 0.06), loc=(0, 0.44, 2.05), mat=m.glow, bevel=0.0)
    for x in (-0.55, 0.55):
        K.box((0.14, 0.95, 0.14), loc=(x, 0.18, 1.95), mat=m.dark, bevel=0.015)
        K.box((0.24, 0.24, 0.2), loc=(x, -0.2, 1.84), mat=m.gold, bevel=0.025)
        K.rod((x, -0.2, 1.74), (x * 0.55, -0.15, 1.05), 0.02, mat=m.steel)
    # the ship being built, nose toward the viewer's right
    with K.grp(loc=(0.05, -0.2, 0.95), rot=(16, -12, -62), scale=1.5):
        small_ship(m)
    for x in (-0.4, 0.4):
        K.box((0.1, 0.1, 0.6), loc=(x, -0.1, 0.38), mat=m.dark, bevel=0.012)
        K.box((0.2, 0.2, 0.06), loc=(x, -0.1, 0.66), mat=m.gold, bevel=0.01)


BUILDERS = {
    'credits': (credits, '#f59e0b'),
    'cargo': (cargo, '#10b981'),
    'combat': (combat, '#ef4444'),
    'market': (market, '#f59e0b'),
    'missions': (missions, '#a855f7'),
    'mastery': (mastery, '#0ea5e9'),
    'daily': (daily, '#f59e0b'),
    'achievements': (achievements, '#f59e0b'),
    'settings': (settings, '#38bdf8'),
    'shipyard': (shipyard, '#0ea5e9'),
}
