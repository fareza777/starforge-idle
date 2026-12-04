"""
daily_crates.py - the 7-day login-streak supply crates (day_1 .. day_7).

All crates share one camera angle and lighting rig. Each is auto-framed to a per-day fill
(FILLS: day_1 ~62% of the frame width up to day_7 ~90%), so even the smallest reads at 64px
while the escalation comes mostly from design, trim and glow: steel case -> ranked supply
crates -> gold-and-cyan legendary vault.
"""
import math

import icon_kit as K
from nav_kit import bolts, hexagon

FILLS = {f'day_{d}': round(0.62 + (0.9 - 0.62) * (d - 1) / 6, 3) for d in range(1, 8)}


def _corners(m, W, D, H, mat, size=0.16):
    for x in (-W / 2, W / 2):
        for y in (-D / 2, D / 2):
            for z in (0.0, H):
                K.box((size, size, size), loc=(x, y, z + (size / 2 - 0.01 if z == 0 else -size / 2 + 0.01)),
                      mat=mat, bevel=0.025)


def _frame(m, W, D, H, mat, t=0.07):
    for y in (-D / 2, D / 2):
        for z in (t / 2, H - t / 2):
            K.box((W + 0.02, t, t), loc=(0, y, z), mat=mat, bevel=0.012)
    for x in (-W / 2, W / 2):
        for z in (t / 2, H - t / 2):
            K.box((t, D + 0.02, t), loc=(x, 0, z), mat=mat, bevel=0.012)
        for y in (-D / 2, D / 2):
            K.box((t, t, H), loc=(x, y, H / 2), mat=mat, bevel=0.012)


def _seam(m, W, D, z, mat, t=0.035):
    K.box((W + 0.03, D + 0.03, t), loc=(0, 0, z), mat=mat, bevel=0.0)


def _latch(m, x, y, z, mat, glow=None):
    K.box((0.14, 0.06, 0.2), loc=(x, y, z), mat=mat, bevel=0.015)
    if glow is not None:
        K.box((0.06, 0.02, 0.06), loc=(x, y - 0.035, z + 0.03), mat=glow, bevel=0.0)


# ------------------------------------------------------------------------------ days
def day_1(m):
    W, D, H = 1.35, 0.86, 0.62
    K.box((W, D, H), loc=(0, 0, H / 2), mat=m.light, bevel=0.06)
    _seam(m, W - 0.02, D - 0.02, H * 0.62, m.dark)
    for x in (-0.33, 0.33):
        _latch(m, x, -D / 2 - 0.02, H * 0.62, m.steel)
    K.box((0.12, 0.02, 0.04), loc=(0, -D / 2 - 0.01, H * 0.3), mat=m.glow, bevel=0.0)
    for x in (-0.22, 0.22):
        K.box((0.06, 0.08, 0.14), loc=(x, 0, H + 0.06), mat=m.dark, bevel=0.01)
    K.tube([(-0.22, 0, H + 0.12), (0, 0, H + 0.22), (0.22, 0, H + 0.12)], 0.035, mat=m.rubber)
    for x in (-W / 2 + 0.1, W / 2 - 0.1):
        K.box((0.12, D + 0.02, 0.05), loc=(x, 0, 0.025), mat=m.dark, bevel=0.01)


def day_2(m):
    W, D, H = 1.46, 0.95, 0.78
    K.box((W, D, H), loc=(0, 0, H / 2), mat=m.light, bevel=0.04)
    _frame(m, W, D, H, m.hull)
    K.box((W - 0.15, 0.03, 0.12), loc=(0, -D / 2 - 0.01, H * 0.45), mat=m.paint, bevel=0.0)
    _seam(m, W, D, H * 0.75, m.dark)
    for x in (-0.38, 0.38):
        _latch(m, x, -D / 2 - 0.03, H * 0.75, m.steel, m.glow)
    K.box((0.3, 0.03, 0.08), loc=(0, -D / 2 - 0.01, H * 0.22), mat=m.glow, bevel=0.0)


def day_3(m):
    W, D, H = 1.56, 1.0, 0.9
    K.box((W, D, H), loc=(0, 0, H / 2), mat=m.hull, bevel=0.04)
    _frame(m, W, D, H, m.steel, t=0.08)
    _corners(m, W, D, H, m.paint, 0.2)
    _seam(m, W, D, H * 0.74, m.glow)
    for x in (-0.4, 0.4):
        _latch(m, x, -D / 2 - 0.03, H * 0.74, m.steel)
    K.box((0.5, 0.04, 0.26), loc=(0, -D / 2 - 0.02, H * 0.38), mat=m.paint, bevel=0.02)
    K.box((0.3, 0.02, 0.06), loc=(0, -D / 2 - 0.045, H * 0.38), mat=m.glow, bevel=0.0)
    for sx in (-1, 1):
        K.tube([(sx * (W / 2 + 0.02), -0.2, H * 0.5), (sx * (W / 2 + 0.12), 0, H * 0.5), (sx * (W / 2 + 0.02), 0.2, H * 0.5)],
               0.03, mat=m.dark)


def day_4(m):
    W, D, H = 1.66, 1.08, 1.0
    K.box((W, D, H), loc=(0, 0, H / 2), mat=m.hull, bevel=0.05)
    for x in (-0.45, 0.0, 0.45):
        K.box((0.3, D + 0.04, H - 0.2), loc=(x, 0, H / 2), mat=m.paint_dark, bevel=0.02)
    _corners(m, W, D, H, m.steel, 0.22)
    K.box((W + 0.04, D + 0.04, 0.14), loc=(0, 0, H * 0.2), mat=m.hazard, bevel=0.01)
    _seam(m, W, D, H * 0.76, m.glow)
    for x in (-0.55, 0.55):
        _latch(m, x, -D / 2 - 0.04, H * 0.76, m.gold, m.glow)
    K.box((0.6, 0.4, 0.08), loc=(0, 0, H + 0.04), mat=m.dark, bevel=0.02)
    for i in range(4):
        K.box((0.5, 0.05, 0.02), loc=(0, -0.13 + i * 0.09, H + 0.085), mat=m.glow, bevel=0.0)


def day_5(m):
    W, D, H = 1.72, 1.12, 1.08
    K.box((W, D, H), loc=(0, 0, H / 2), mat=m.paint, bevel=0.05)
    _frame(m, W, D, H, m.hull, t=0.1)
    _corners(m, W, D, H, m.gold, 0.22)
    _seam(m, W, D, H * 0.76, m.glow, t=0.05)
    for sx in (-1, 1):  # heavy side clamps
        K.box((0.14, D * 0.7, H * 0.6), loc=(sx * (W / 2 + 0.06), 0, H * 0.5), mat=m.hull, bevel=0.03)
        K.box((0.06, D * 0.4, 0.06), loc=(sx * (W / 2 + 0.14), 0, H * 0.55), mat=m.glow, bevel=0.0)
    K.box((0.56, 0.06, 0.4), loc=(0, -D / 2 - 0.03, H * 0.42), mat=m.dark, bevel=0.025)
    hexagon(0.12, 0.04, loc=(0, -D / 2 - 0.07, H * 0.42), rot=(90, 0, 0), mat=m.hot, bevel=0.0)
    bolts([(x, -D / 2 - 0.065, z) for x in (-0.22, 0.22) for z in (H * 0.3, H * 0.54)], r=0.03, mat=m.gold,
          normal=(0, -1, 0))
    K.cyl(0.02, 0.5, loc=(W / 2 - 0.25, D / 2 - 0.2, H + 0.25), mat=m.steel, n=8)
    K.sph(0.05, loc=(W / 2 - 0.25, D / 2 - 0.2, H + 0.5), mat=m.hot)


def day_6(m):
    W, D, H = 1.82, 1.2, 1.18
    K.box((W, D, H), loc=(0, 0, H / 2), mat=m.hull, bevel=0.05)
    _frame(m, W, D, H, m.gold, t=0.09)
    for y in (-D / 2 - 0.01, D / 2 + 0.01):  # inset paint panels with glowing outlines
        K.box((W - 0.4, 0.02, H * 0.45), loc=(0, y, H * 0.4), mat=m.paint, bevel=0.0)
    for x in (-W / 2 - 0.01, W / 2 + 0.01):
        K.box((0.02, D - 0.35, H * 0.45), loc=(x, 0, H * 0.4), mat=m.paint, bevel=0.0)
    _seam(m, W, D, H * 0.75, m.glow, t=0.05)
    _seam(m, W - 0.3, D - 0.3, H + 0.01, m.glow, t=0.03)
    _corners(m, W, D, H, m.gold, 0.24)
    hexagon(0.24, 0.08, loc=(0, -D / 2 - 0.04, H * 0.4), rot=(90, 0, 0), mat=m.gold, bevel=0.015)
    hexagon(0.15, 0.06, loc=(0, -D / 2 - 0.07, H * 0.4), rot=(90, 0, 0), mat=m.hot, bevel=0.0)
    K.box((W - 0.5, D - 0.5, 0.1), loc=(0, 0, H + 0.05), mat=m.gold, bevel=0.03)


def day_7(m):
    W, D, H = 2.25, 1.35, 1.18
    seam = m.emit('#5fd4ff', 2.6)
    K.box((W, D, H), loc=(0, 0, H / 2), mat=m.hull, bevel=0.06)
    # gold armour plates on every face, separated by glowing cyan seams
    for y in (-D / 2, D / 2):
        for x in (-0.54, 0.54):
            K.box((0.98, 0.06, H * 0.58), loc=(x, y, H * 0.36), mat=m.gold_paint, bevel=0.03)
    for x in (-W / 2, W / 2):
        K.box((0.06, D - 0.18, H * 0.58), loc=(x, 0, H * 0.36), mat=m.gold_paint, bevel=0.03)
    K.box((0.05, D + 0.07, H * 0.6), loc=(0, 0, H * 0.36), mat=seam, bevel=0.0)
    _seam(m, W + 0.02, D + 0.02, H * 0.69, seam, t=0.06)
    # lid: stepped gold crown plates with glowing seam
    K.box((W + 0.04, D + 0.04, 0.12), loc=(0, 0, H * 0.75), mat=m.hull, bevel=0.03)
    K.box((W - 0.25, D - 0.25, 0.12), loc=(0, 0, H + 0.06), mat=m.gold, bevel=0.04)
    _seam(m, W - 0.5, D - 0.5, H + 0.13, seam, t=0.03)
    K.box((W - 0.6, D - 0.6, 0.1), loc=(0, 0, H + 0.16), mat=m.gold, bevel=0.03)
    _corners(m, W, D, H, m.steel, 0.28)
    for x in (-W / 2, W / 2):  # tech fins on the front corners
        for y in (-D / 2, D / 2):
            K.prism([(0, 0), (0.26, 0), (0.04, 0.4)], 0.06, loc=(x, y, H + 0.04), rot=(90, 0, 45 if x * y < 0 else -45),
                    mat=m.gold_paint, bevel=0.01)
    # vault dial
    with K.grp(loc=(0, -D / 2 - 0.08, H * 0.38), rot=(90, 0, 0)):
        hexagon(0.32, 0.1, mat=m.hull, bevel=0.02)
        K.torus(0.24, 0.035, loc=(0, 0, 0.06), mat=m.gold, n=48, m=8)
        hexagon(0.15, 0.08, loc=(0, 0, 0.05), mat=m.hot, bevel=0.01)
        for i in range(6):
            a = math.radians(60 * i)
            K.box((0.08, 0.03, 0.04), loc=(0.3 * math.cos(a), 0.3 * math.sin(a), 0.06), rot=(0, 0, 60 * i),
                  mat=seam, bevel=0.0)
    # light leaking up out of the lid seam + floating energy shards
    for x, y in ((-0.55, -0.35), (0.3, -0.4), (0.6, 0.2), (-0.2, 0.3)):
        K.box((0.06, 0.06, 0.34), loc=(x, y, H + 0.32), mat=m.holo_soft, bevel=0.0)
    for x, y, z, s in ((-0.72, -0.3, H + 0.42, 0.15), (0.12, -0.2, H + 0.52, 0.19), (0.82, 0.0, H + 0.4, 0.13)):
        K.sph(s, loc=(x, y, z), scale=(1, 1, 1.7), seg=6, rings=2, mat=seam, flat=True)


BUILDERS = {
    'day_1': (day_1, '#94a3b8'),
    'day_2': (day_2, '#22c55e'),
    'day_3': (day_3, '#3b82f6'),
    'day_4': (day_4, '#a855f7'),
    'day_5': (day_5, '#f97316'),
    'day_6': (day_6, '#ec4899'),
    'day_7': (day_7, '#38bdf8'),
}
