"""
AI-character portraits: A.R.I.A. (gyroscopic shipboard AI core) and ZERO//ONE (obsidian precursor
crystal lattice). Pure machines — no face, no head, no humanoid features.
"""
import math
import random

from mathutils import Euler, Vector

import portrait_geo as G
import portrait_kit as K
from portrait_cast_a import hexlin

C = Vector((0.0, 0.0, 1.58))


def _shell_points(rng, n, r0, r1, keep=None):
    pts = []
    while len(pts) < n:
        d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        p = C + d * rng.uniform(r0, r1)
        if keep is None or keep(p):
            pts.append(p)
    return pts


# ============================================================================ ARIA
def build_aria():
    acc = hexlin('#38bdf8')
    rng = random.Random(21)
    ti = K.mat_paint('ATi', (0.62, 0.66, 0.7), metal=(0.8, 0.82, 0.85), rough=0.26, wear=0.25, grime=0.35,
                     scratch=0.3, coat=0.6, seed=21)
    dark = K.mat_metal('ADark', (0.08, 0.1, 0.13), rough=0.3, brushed=True, wear_dark=0.5)
    steel = K.mat_metal('ASteel', (0.6, 0.62, 0.66), rough=0.2, brushed=True, aniso=0.6)
    glass = K.mat_glass('AGlass', (0.55, 0.85, 1.0), rough=0.02)
    hot = K.mat_emit('AHot', (0.75, 0.95, 1.0), 25.0)
    glow = K.mat_emit('AGlow', acc, 10.0)
    soft = K.mat_emit('ASoft', acc, 4.0)

    # core: glowing heart inside a glass orb, held by two machined caps
    G.ico('AHeart', C, 0.034, hot, sub=2, smooth=True)
    for k in range(10):  # internal lattice struts
        e = Euler((rng.uniform(0, 3.14), rng.uniform(0, 3.14), rng.uniform(0, 3.14)))
        G.box(f'ALattice{k}', C, (0.003, 0.003, 0.11), glow, rot=tuple(math.degrees(a) for a in e), bevel=0)
    G.sphere('AOrb', C, 0.062, glass, seg=48)
    cf = G.Form(C, (0.066, 0.066, 0.066))
    G.patch('ACapTop', cf, -180, 180, 28, 89.5, ti, lift=0.002, thick=0.008, step=4)
    G.patch('ACapBot', cf, -180, 180, -89.5, -28, ti, lift=0.002, thick=0.008, step=4)
    for s in (1, -1):
        G.ring(f'ACapLip{s}', C + Vector((0, 0, 0.031 * s)), 0.062, 0.006, 0.004, steel, verts=64)
        for k in range(6):
            a = k * 60 + 30
            G.patch(f'ACapPanel{s}{k}', cf, a - 22, a + 22, *sorted((40 * s, 70 * s)), dark, lift=0.011, thick=0.003,
                    step=4)
    G.cyl('ACapStem', C + Vector((0, 0, 0.075)), 0.012, 0.03, steel, verts=24)
    G.cyl('ACapStemB', C + Vector((0, 0, -0.075)), 0.012, 0.03, steel, verts=24)

    # three gimbal rings, each with a data channel, notches and axle pivots
    rings = [(0.115, 0.012, 0.022, (90, 0, 0), ti), (0.158, 0.014, 0.026, (90, 0, 62), dark),
             (0.205, 0.016, 0.03, (24, -38, 0), ti)]
    for i, (r, w, dpt, rot, mat) in enumerate(rings):
        m = Euler([math.radians(a) for a in rot]).to_matrix()
        G.ring(f'ARing{i}', C, r, w, dpt, mat, rot=rot, verts=128)
        G.torus(f'ARingData{i}', C, r - w * 0.5, 0.0022, glow, rot=rot, maj_seg=128, min_seg=8)
        for s in (1, -1):
            G.torus(f'ARingEdge{i}{s}', C + m @ Vector((0, 0, dpt * 0.5 * s)), r - w * 0.5, 0.0014, steel, rot=rot,
                    maj_seg=128, min_seg=6)
        for k in range(12):
            a = 2 * math.pi * k / 12
            p = C + m @ Vector((math.cos(a) * (r + 0.003), math.sin(a) * (r + 0.003), 0))
            rm = m @ Euler((0, 0, a)).to_matrix()
            G.box(f'ANotch{i}{k}', p, (0.008, 0.012, dpt * 1.12), steel if k % 3 else glow, rot=rm, bevel=0.0008)
        for s in (1, -1):  # pivots linking ring i to the next
            p = C + m @ Vector((r * s, 0, 0))
            rm = m @ Euler((0, math.pi / 2, 0)).to_matrix()
            G.cyl(f'APivot{i}{s}', p, 0.011, 0.03, steel, rot=rm, verts=24)
            G.cyl(f'APivotCap{i}{s}', p + m @ Vector((0.016 * s, 0, 0)), 0.006, 0.006, glow, rot=rm, verts=16)

    # floating hex panels in orbit, each facing the core
    for k in range(9):
        a = 2 * math.pi * k / 9 + 0.2
        el = math.radians(rng.uniform(-35, 35))
        d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)))
        p = C + d * rng.uniform(0.25, 0.29)
        rot = G.basis(-d, Vector((0, 0, 1)).cross(d))
        G.cyl(f'AHex{k}', p, 0.026, 0.005, ti, rot=rot, verts=6, bevel=0.0012)
        G.ring(f'AHexRim{k}', p - d * 0.0032, 0.02, 0.0025, 0.002, glow, rot=rot, verts=6)
        G.cyl(f'AHexDot{k}', p - d * 0.0032, 0.006, 0.002, soft, rot=rot, verts=6)
    # holographic particle field: shell points + latitude data arcs
    for k, p in enumerate(_shell_points(rng, 140, 0.24, 0.36)):
        G.ico(f'APart{k}', p, rng.uniform(0.0012, 0.0026), soft if k % 4 else hot, sub=1)
    for j, lat in enumerate((-20, 8, 30)):
        for k in range(36):
            a = 2 * math.pi * k / 36 + j
            if (k + j) % 5 == 0:
                continue
            r = 0.315
            p = C + Vector((math.cos(a) * r * math.cos(math.radians(lat)), math.sin(a) * r * math.cos(math.radians(lat)),
                            r * math.sin(math.radians(lat))))
            G.ico(f'AArc{j}{k}', p, 0.0016, glow, sub=1)
    # cradle below
    G.cyl('ACradle', C + Vector((0, 0, -0.33)), 0.11, 0.08, dark, r2=0.07, verts=8, bevel=0.003)
    G.ring('ACradleGlow', C + Vector((0, 0, -0.288)), 0.072, 0.006, 0.004, glow, verts=8)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        base = C + Vector((math.cos(a) * 0.07, math.sin(a) * 0.07, -0.29))
        tip = C + Vector((math.cos(a) * 0.15, math.sin(a) * 0.15, -0.21))
        G.tube(f'AClaw{k}', [base, (base + tip) * 0.5 + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, 0)), tip],
               0.0065, steel)
    K.stage(acc, target=(0.0, 0.0, 1.56), cam_az=22.0, cam_el=8.0, dist=1.75, rim=1.0, key=0.9, fstop=6.3,
            motes=30, seed=12)


# ============================================================================ ZERO//ONE
def _glyph(name, center, rot, w, h, mat, rng, cells=5):
    """Abstract geometric cipher: mirrored grid of bars (no letters, no symbols of worship)."""
    cw, ch = w / cells, h / (cells + 2)
    for i in range((cells + 1) // 2):
        for j in range(cells + 2):
            if rng.random() < 0.45:
                continue
            horiz = rng.random() < 0.5
            size = (cw * (0.9 if horiz else 0.28), ch * (0.28 if horiz else 0.9), 0.0012)
            for s in ((1, -1) if i != cells // 2 else (1,)):
                x = (i - cells // 2) * cw * s
                y = (j - (cells + 1) / 2) * ch
                p = center + rot.col[0] * x + rot.col[1] * y
                G.box(f'{name}{i}_{j}_{s}', p, size, mat, rot=rot, bevel=0)


def build_zero_one():
    acc = hexlin('#c084fc')
    rng = random.Random(7)
    obs = K.mat_paint('ZObsidian', (0.012, 0.01, 0.018), metal=(0.2, 0.18, 0.25), rough=0.12, wear=0.05,
                      grime=0.2, scratch=0.25, coat=1.0, seed=31)
    obs_m = K.mat_paint('ZObsMatte', (0.02, 0.016, 0.028), rough=0.5, wear=0.1, grime=0.3, seed=32)
    silver = K.mat_metal('ZSilver', (0.6, 0.56, 0.7), rough=0.22)
    crystal = K.mat_glass('ZCrystal', (0.75, 0.5, 1.0), emit=0.6, rough=0.08)
    glow = K.mat_emit('ZGlow', acc, 12.0)
    hot = K.mat_emit('ZHot', (0.92, 0.8, 1.0), 30.0)
    soft = K.mat_emit('ZSoft', acc, 4.0)

    # monolith: faceted bipyramid split at the waist around a blazing core
    mf = G.Form(C, (0.085, 0.085, 0.26), exp=(1.0, 0.55))
    G.patch('ZMonoTop', mf, -180, 180, 9, 89.5, obs, thick=0.01, step=45, smooth=False, bevel=0.0015)
    G.patch('ZMonoBot', mf, -180, 180, -89.5, -9, obs, thick=0.01, step=45, smooth=False, bevel=0.0015)
    for k in range(8):  # violet seams on the facet edges
        u = k * 45 + 22.5
        G.strip(f'ZSeamT{k}', mf, [(u, 12), (u, 60), (u, 88)], 0.0035, glow, lift=0.001, thick=0.001)
        G.strip(f'ZSeamB{k}', mf, [(u, -12), (u, -60), (u, -88)], 0.0035, glow, lift=0.001, thick=0.001)
    G.ico('ZCore', C, 0.045, hot, sub=2, smooth=True)
    G.ico('ZCoreShell', C, 0.06, crystal, scale=(1, 1, 0.6), sub=1)
    G.torus('ZWaist', C, 0.09, 0.004, glow, maj_seg=8, min_seg=6)
    # crystal lattice: shards on two orbital bands, connected by energy filaments
    shards = []
    for k in range(14):
        a = 2 * math.pi * k / 14 + rng.uniform(-0.1, 0.1)
        z = rng.uniform(-0.2, 0.22)
        r = rng.uniform(0.17, 0.26)
        p = C + Vector((math.cos(a) * r, math.sin(a) * r, z))
        length = rng.uniform(0.035, 0.09)
        rot = (rng.uniform(-25, 25), rng.uniform(-25, 25), math.degrees(a))
        mat = crystal if k % 3 == 0 else obs
        G.ico(f'ZShard{k}', p, 1.0, mat, scale=(0.018, 0.018, length), rot=rot, sub=0, bevel=0.0008)
        shards.append(p)
    for k, p in enumerate(shards):
        if k % 2 == 0:
            q = shards[(k + 3) % len(shards)]
            G.tube(f'ZFil{k}', [p, (p + q) * 0.5 + (C - (p + q) * 0.5) * 0.25, q], 0.0011, soft)
        if k % 3 == 0:
            G.tube(f'ZFilC{k}', [p, (p + C) * 0.5, C + (p - C).normalized() * 0.1], 0.0011, glow)
    # cipher tablets floating in a ring
    for k in range(5):
        a = math.radians(-120 + k * 60)
        p = C + Vector((math.sin(a) * 0.3, -math.cos(a) * 0.3 + 0.04, 0.02 + 0.05 * math.cos(k * 1.7)))
        n = (Vector((p.x, p.y, 0)) - Vector((C.x, C.y, 0))).normalized()
        rot = G.basis(n, Vector((0, 0, 1)).cross(n))
        rot = rot @ Euler((0, 0, math.pi / 2)).to_matrix()
        G.box(f'ZTablet{k}', p, (0.07, 0.11, 0.008), obs_m, rot=rot, bevel=0.002)
        G.box(f'ZTabletRim{k}', p - n * 0.001, (0.076, 0.116, 0.004), silver, rot=rot, bevel=0.001)
        _glyph(f'ZGlyph{k}_', p + n * 0.0045, rot, 0.052, 0.088, glow, rng)
    for k, p in enumerate(_shell_points(rng, 120, 0.2, 0.38)):
        G.ico(f'ZPart{k}', p, rng.uniform(0.0012, 0.0028), soft if k % 3 else hot, sub=1)
    K.stage(acc, target=(0.0, 0.0, 1.57), cam_az=18.0, cam_el=6.0, dist=1.75, rim=1.1, key=0.75, fstop=6.3,
            motes=30, seed=14)


BUILDERS = {'aria': build_aria, 'zero_one': build_zero_one}
