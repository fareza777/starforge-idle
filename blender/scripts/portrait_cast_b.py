"""
Humanoid portraits, part B: Director Vex, Chief Engineer Orin, Commander Halcyon.
All faces sealed (opaque visor + closed under-shell). Crests are geometric armour, not halos.
"""
import math

from mathutils import Vector

import portrait_body as B
import portrait_geo as G
import portrait_kit as K
from portrait_cast_a import hexlin, meridian

H = B.HEAD


# ============================================================================ VEX
def build_vex():
    acc = hexlin('#f6c445')
    navy = K.mat_paint('XNavy', (0.018, 0.03, 0.075), metal=(0.5, 0.5, 0.55), rough=0.3, wear=0.2, grime=0.3,
                       scratch=0.2, coat=0.9, seed=11)
    navy2 = K.mat_paint('XNavy2', (0.01, 0.016, 0.04), rough=0.4, wear=0.2, grime=0.3, coat=0.4, seed=12)
    gold = K.mat_metal('XGold', (0.95, 0.66, 0.24), rough=0.22, wear_dark=0.35)
    under = K.mat_rubber('XUnder', (0.012, 0.014, 0.022), pattern='hex', scale=300)
    cloth = K.mat_cloth('XCoat', (0.012, 0.018, 0.045), sheen=0.7, fold_scale=7)
    visor = K.mat_visor('XVisor', (0.95, 0.62, 0.16), glow=acc, glow_strength=1.2, band_z=(1.61, 1.63))
    glow = K.mat_emit('XGlow', acc, 9.0)
    red = K.mat_emit('XRed', (1.0, 0.08, 0.04), 12.0)

    def deform(u, v, p):
        if v < 0:
            p.x *= 1.0 - 0.26 * (-v / (math.pi / 2))
        if p.y > 0:
            p.y *= 1.0 + 0.22 * max(0.0, math.sin(v + 0.3))
            p.z -= 0.012 * (p.y / 0.15)
        return p

    hf = G.Form(H, (0.118, 0.145, 0.15), deform)
    B.helmet_core(hf, under, visor, 64, -11, lambda u: 17 - abs(u) * 0.04, visor_lift=0.004)
    G.patch('XCrown', hf, -180, 180, 21, 89.5, navy, lift=0.015, thick=0.01, bevel=0.0018)
    G.patch('XFace', hf, -70, 70, -60, -13, navy, lift=0.015, thick=0.01, bevel=0.0018)
    G.patch('XSide', hf, 72, 288, -60, 19.5, navy, lift=0.015, thick=0.01, bevel=0.0018)
    for s in (1, -1):
        G.patch(f'XCheek{s}', hf, *sorted((66 * s, 72 * s)), -60, 19.5, navy, lift=0.015, thick=0.01)
    # gold piping: visor frame, crest, cheek lines
    G.strip('XVisorTop', hf, [(u, 20.2) for u in range(-68, 69, 4)], 0.0042, gold, lift=0.0155)
    G.strip('XVisorBot', hf, [(u, -12.2) for u in range(-68, 69, 4)], 0.0035, gold, lift=0.0155)
    G.strip('XCrest', hf, meridian(hf.radii, 0.0, 24, 170, 20), 0.014, gold, lift=0.0155, thick=0.006)
    for s in (1, -1):
        G.strip(f'XCrestSide{s}', hf, meridian(hf.radii, 0.24 * s, 26, 160, 18), 0.0035, gold, lift=0.0155)
        G.strip(f'XJaw{s}', hf, [(30 * s, -55), (60 * s, -40), (80 * s, -20)], 0.004, gold, lift=0.0155)
    for k in range(-3, 4):  # faceplate vents
        p, rot = G.on(hf, k * 7.0, -36, 0.016)
        G.box(f'XVent{k}', p, (0.011, 0.004, 0.003), gold, rot=rot, bevel=0.0006)
    # comm module + tall long-range antenna mast (camera side)
    p, rot = G.on(hf, 90, -4, 0.015)
    G.cyl('XEar', p, 0.04, 0.02, navy2, rot=rot, verts=6, bevel=0.002)
    G.ring('XEarRim', p + rot.col[2] * 0.01, 0.041, 0.005, 0.004, gold, rot=rot, verts=6)
    G.cyl('XEarLight', p + rot.col[2] * 0.012, 0.012, 0.004, glow, rot=rot, verts=24)
    base = p + rot.col[2] * 0.012 + Vector((0, 0.02, 0.02))
    mast = [base, base + Vector((0.012, 0.03, 0.09)), base + Vector((0.02, 0.06, 0.2)),
            base + Vector((0.026, 0.085, 0.31))]
    G.tube('XMast', mast, 0.0032, gold, res=12)
    G.tube('XMast2', [base + Vector((0, 0.01, 0)), base + Vector((0.006, 0.05, 0.08)),
                      base + Vector((0.01, 0.085, 0.15))], 0.002, gold)
    for k, t in enumerate((0.07, 0.15, 0.23)):
        G.cyl(f'XMastRing{k}', base + Vector((0.008 + t * 0.06, 0.012 + t * 0.24, t)), 0.0062, 0.006, navy2,
              rot=(-15, 4, 0), verts=16)
    G.sphere('XMastTip', mast[-1], 0.0065, red)
    # standing officer collar, open at the front, gold-piped
    cf = G.Form((0, 0.02, 1.4), (0.105, 0.1, 0), kind='frustum', top_radii=(0.14, 0.135, 0), height=0.17,
                deform=lambda u, v, p: p + Vector((0, 0, 0.05 * (1 - abs(math.cos(u * 0.5))) * (v / 1.57))))
    G.patch('XCollar', cf, 32, 328, 0, 90, navy, thick=0.009, bevel=0.002, step=4)
    G.strip('XCollarPipe', cf, [(u, 88) for u in range(34, 327, 6)], 0.006, gold, lift=0.0, thick=0.005)
    # rank bars on collar front
    for s in (1, -1):
        for k in range(3):
            p, rot = G.on(cf, 46 * s, 30 + k * 13, 0.002)
            G.box(f'XRank{s}{k}', p, (0.022, 0.006, 0.003), gold, rot=rot, bevel=0.0006)
    B.neck(under, r=0.056, z0=1.38, z1=1.56)
    tf = B.torso(cloth, w=0.21, d=0.13, h=0.25)
    G.patch('XChest', tf, -50, 50, -10, 52, navy, lift=0.014, thick=0.01, bevel=0.002)
    G.patch('XChestPlacket', tf, -6, 6, -40, 54, navy2, lift=0.024, thick=0.006)
    G.strip('XPlacketPipe', tf, [(-7, 54), (-7, -40)], 0.003, gold, lift=0.03)
    G.strip('XPlacketPipe2', tf, [(7, 54), (7, -40)], 0.003, gold, lift=0.03)
    for k in range(3):  # decoration ribbons (plain coloured bars)
        p, rot = G.on(tf, -28, 34 - k * 6, 0.026)
        for j in range(3):
            col = (gold, navy2, glow)[(j + k) % 3]
            G.box(f'XRib{k}{j}', p + rot.col[0] * (j - 1) * 0.014, (0.013, 0.006, 0.003), col, rot=rot, bevel=0.0005)
    for side in (1, -1):
        forms = B.pauldron(side, [navy, navy2], layers=2, scale=0.95, trim=gold)
        B.arm(side, cloth, navy, gold, scale=0.95)
        # epaulette fringe along the lower edge
        f = forms[-1]
        for k, u in enumerate(range(-60, 121, 9)):
            p = f.point(u * side, 10, 0.016)
            G.cyl(f'XFringe{side}{k}', p + Vector((0, 0, -0.018)), 0.0024, 0.036, gold, verts=8)
    # aiguillette: gold cords looping from the camera-side shoulder to the chest
    for k in range(2):
        G.tube(f'XAig{k}', [Vector((0.19, -0.04, 1.42)), Vector((0.17 - k * 0.01, -0.15, 1.28 - k * 0.04)),
                            Vector((0.08, -0.17, 1.24 - k * 0.05)), Vector((0.02, -0.165, 1.32))], 0.0035, gold)
    K.stage(acc, target=(0.0, 0.0, 1.56), cam_az=30.0, rim=1.0, seed=2)


# ============================================================================ ORIN
def build_orin():
    acc = hexlin('#34d399')
    olive = K.mat_paint('OOlive', (0.07, 0.1, 0.085), metal=(0.55, 0.55, 0.52), rough=0.5, wear=0.8, grime=0.9,
                        scratch=0.7, coat=0.1, seed=13)
    dark = K.mat_paint('ODark', (0.03, 0.033, 0.032), rough=0.55, wear=0.6, grime=0.8, seed=14)
    haz = K.mat_stripes('OHazard', (0.95, 0.65, 0.02), (0.015, 0.015, 0.015), scale=30, wear=0.7)
    metal = K.mat_metal('OMetal', (0.55, 0.55, 0.56), rough=0.35, wear_dark=0.7)
    brass = K.mat_metal('OBrass', (0.75, 0.5, 0.2), rough=0.3, wear_dark=0.6)
    under = K.mat_rubber('OUnder', (0.02, 0.022, 0.02), pattern='hex', scale=220)
    hose = K.mat_rubber('OHose', (0.03, 0.035, 0.03), rough=0.45, pattern='rib', scale=200, bump=0.8)
    canvas = K.mat_cloth('OCanvas', (0.08, 0.075, 0.05), sheen=0.5, fold_scale=10)
    strap = K.mat_rubber('OStrap', (0.035, 0.03, 0.022), rough=0.7, pattern='none')
    visor = K.mat_visor('OVisor', (0.1, 0.6, 0.35), glow=acc, glow_strength=3.5, band_z=(1.618, 1.636))
    lens = K.mat_visor('OLens', (0.05, 0.3, 0.15))
    lamp = K.mat_emit('OLamp', (0.75, 1.0, 0.85), 30.0)
    glow = K.mat_emit('OGlow', acc, 10.0)

    def deform(u, v, p):
        if v < 0:
            p.x *= 1.0 + 0.04 * (-v / (math.pi / 2))
        if p.z > 0.08:
            p.z = 0.08 + (p.z - 0.08) * 0.85
        return p

    hf = G.Form(H, (0.135, 0.15, 0.155), deform)
    B.helmet_core(hf, under, visor, 58, -7, 11, visor_lift=0.004)
    G.patch('OShell', hf, -180, 180, 15, 89.5, olive, lift=0.016, thick=0.012, bevel=0.0025)
    G.patch('OBrim', hf, -180, 180, 11.5, 15.5, dark, lift=0.026, thick=0.012, bevel=0.002)
    G.patch('OSide', hf, 64, 296, -58, 11, olive, lift=0.016, thick=0.012, bevel=0.0025)
    G.patch('OJaw', hf, -64, 64, -58, -9, dark, lift=0.016, thick=0.012, bevel=0.0025)
    G.patch('OCrownRib', hf, -6, 6, 15, 89.5, metal, lift=0.026, thick=0.01, bevel=0.002)
    # flip-up welding plate: rotated about the hinge axis (helmet X axis)
    wf = G.Form(H, (0.152, 0.17, 0.17), deform, rot=(-68, 0, 0))
    G.patch('OWeldPlate', wf, -62, 62, -22, 26, dark, lift=0.0, thick=0.008, bevel=0.0025)
    G.patch('OWeldHaz', wf, -62, 62, -22, -15, haz, lift=0.002, thick=0.004, bevel=0.001)
    G.patch('OWeldLens', wf, -26, 26, 0, 14, lens, lift=0.003, thick=0.003, bevel=0.001)
    for s in (1, -1):
        p, rot = G.on(hf, 90 * s, 2, 0.026)
        G.cyl(f'OHinge{s}', p, 0.03, 0.016, metal, rot=rot, verts=32, bevel=0.002)
        G.cyl(f'OHingeBolt{s}', p + rot.col[2] * 0.009, 0.01, 0.006, brass, rot=rot, verts=6)
        G.tube(f'OArm{s}', [p, wf.point(64 * s, 2, 0.0)], 0.006, metal)
    # respirator: twin filter canisters + hoses to the back
    for s in (1, -1):
        p, rot = G.on(hf, 40 * s, -40, 0.02)
        G.cyl(f'OFilter{s}', p + rot.col[2] * 0.012, 0.03, 0.03, olive, rot=rot, verts=32, bevel=0.002)
        G.cyl(f'OFilterCap{s}', p + rot.col[2] * 0.03, 0.026, 0.008, metal, rot=rot, verts=32, bevel=0.0015)
        for k in range(3):
            G.ring(f'OFilterRib{s}{k}', p + rot.col[2] * (0.004 + k * 0.008), 0.0318, 0.003, 0.003, dark, rot=rot,
                   verts=32)
        G.tube(f'OHose{s}', [p + rot.col[2] * 0.01 + Vector((0.0, 0.0, -0.025)),
                              Vector((0.11 * s, -0.05, 1.47)), Vector((0.16 * s, 0.06, 1.44)),
                              Vector((0.15 * s, 0.13, 1.4))], 0.011, hose, res=20)
    G.patch('OGrill', hf, -16, 16, -50, -24, metal, lift=0.03, thick=0.006, bevel=0.0012)
    for k in range(-2, 3):
        p, rot = G.on(hf, k * 5.5, -37, 0.034)
        G.box(f'OGrillSlot{k}', p, (0.005, 0.03, 0.004), under, rot=rot)
    G.rivets('ORiv', hf, [(u, -54) for u in range(-56, 57, 14)], brass, lift=0.016, radius=0.004)
    # torso: canvas suit, tool harness, pouches, wrench
    B.neck(under, r=0.06, z0=1.38, z1=1.55)
    tf = B.torso(canvas, w=0.22, d=0.14, h=0.25)
    G.patch('OChest', tf, -44, 44, 8, 52, olive, lift=0.014, thick=0.012, bevel=0.0025)
    G.patch('OChestHaz', tf, -44, 44, 2, 8, haz, lift=0.016, thick=0.004)
    G.strip('OStrapA', tf, [(-40, 66), (-10, 20), (20, -20), (34, -50)], 0.03, strap, lift=0.03, thick=0.004)
    G.strip('OStrapB', tf, [(40, 66), (10, 20), (-20, -20), (-34, -50)], 0.03, strap, lift=0.034, thick=0.004)
    p, rot = G.on(tf, 0, 10, 0.04)
    G.cyl('OBuckle', p, 0.022, 0.01, brass, rot=rot, verts=6, bevel=0.0015)
    for k, (u, v) in enumerate(((-30, -14), (30, -14), (-48, 6))):
        p, rot = G.on(tf, u, v, 0.03)
        G.box(f'OPouch{k}', p, (0.06, 0.05, 0.03), canvas, rot=rot, bevel=0.006)
        G.box(f'OPouchFlap{k}', p + rot.col[1] * 0.013 + rot.col[2] * 0.016, (0.062, 0.024, 0.004), strap,
              rot=rot, bevel=0.002)
    p, rot = G.on(tf, 26, 20, 0.05)
    wr = G.box('OWrench', p, (0.012, 0.14, 0.005), metal, rot=rot, bevel=0.002)
    G.box('OWrenchJaw', p + rot.col[1] * 0.07, (0.034, 0.024, 0.006), metal, rot=rot, bevel=0.002)
    del wr
    for side in (1, -1):
        forms = B.pauldron(side, [olive, dark], layers=3, scale=1.08, trim=None)
        B.arm(side, canvas, olive, haz, scale=1.08)
        G.patch(f'OPHaz{side}', forms[1], -70, 90, 14, 30, haz, lift=0.0135, thick=0.003)
        # shoulder work lamp
        p, rot = G.on(forms[0], 0, 60, 0.02)
        hl = p + Vector((0, -0.02, 0.03))
        G.box(f'OLampBody{side}', hl, (0.05, 0.06, 0.04), dark, rot=(6, 0, 0), bevel=0.004)
        G.cyl(f'OLampLens{side}', hl + Vector((0, -0.031, 0.002)), 0.017, 0.006, lamp, rot=(84, 0, 0), verts=32)
        G.ring(f'OLampBezel{side}', hl + Vector((0, -0.034, 0.002)), 0.021, 0.005, 0.008, metal, rot=(84, 0, 0),
               verts=32)
        for k in (-1, 0, 1):
            G.box(f'OLampCage{side}{k}', hl + Vector((k * 0.011, -0.04, 0.002)), (0.002, 0.004, 0.04), metal,
                  rot=(6, 0, 0))
        G.box(f'OLampLed{side}', hl + Vector((0.02, -0.02, 0.021)), (0.006, 0.006, 0.003), glow, rot=(6, 0, 0))
    K.stage(acc, target=(0.0, 0.0, 1.56), cam_az=28.0, rim=1.05, seed=4)


# ============================================================================ HALCYON
def build_halcyon():
    acc = hexlin('#f43f5e')
    crimson = K.mat_paint('HCrimson', (0.42, 0.012, 0.03), metal=(0.8, 0.6, 0.3), rough=0.22, wear=0.15,
                          grime=0.25, scratch=0.15, coat=1.0, metallic_paint=0.3, seed=15)
    dark = K.mat_paint('HDark', (0.04, 0.01, 0.016), rough=0.3, wear=0.15, coat=0.7, seed=16)
    gold = K.mat_metal('HGold', (1.0, 0.7, 0.26), rough=0.18, wear_dark=0.3)
    under = K.mat_rubber('HUnder', (0.015, 0.008, 0.01), pattern='hex', scale=300)
    velvet = K.mat_cloth('HCape', (0.3, 0.008, 0.02), sheen=1.0, fold_scale=4)
    visor = K.mat_visor('HVisor', (0.25, 0.18, 0.12), glow=acc, glow_strength=1.5, band_z=(1.612, 1.63))
    core = K.mat_emit('HCore', acc, 12.0)

    def deform(u, v, p):
        if v < 0:
            p.x *= 1.0 - 0.3 * (-v / (math.pi / 2))
            p.y -= 0.012 * (-v / (math.pi / 2)) * max(0.0, math.cos(u))
        if p.y > 0:
            p.y *= 1.06
        return p

    hf = G.Form(H, (0.118, 0.14, 0.158), deform)
    B.helmet_core(hf, under, visor, 60, -10, lambda u: 10 + abs(u) * 0.12, visor_lift=0.004)
    G.patch('HBrow', hf, -64, 64, lambda u: 11 + abs(u) * 0.12, lambda u: 30 + abs(u) * 0.05, gold, lift=0.017,
            thick=0.012, bevel=0.002)
    G.patch('HCrown', hf, -180, 180, lambda u: 31 + abs(u) * 0.05 if abs(u) < 64 else 34, 89.5, crimson, lift=0.016,
            thick=0.011, bevel=0.002)
    G.patch('HFace', hf, -66, 66, -62, -12, crimson, lift=0.016, thick=0.011, bevel=0.002)
    G.patch('HSide', hf, 68, 292, -62, 33, crimson, lift=0.016, thick=0.011, bevel=0.002)
    # geometric filigree (gold lines only)
    for s in (1, -1):
        G.strip(f'HFilA{s}', hf, [(8 * s, -16), (30 * s, -30), (8 * s, -46)], 0.0035, gold, lift=0.0165)
        G.strip(f'HFilB{s}', hf, [(40 * s, -16), (62 * s, -30), (40 * s, -46), (18 * s, -58)], 0.0035, gold,
                lift=0.0165)
        G.strip(f'HFilC{s}', hf, [(80 * s, 26), (110 * s, 10), (140 * s, 26), (170 * s, 10)], 0.004, gold,
                lift=0.0165)
        G.strip(f'HFilD{s}', hf, [(80 * s, -10), (110 * s, -26), (140 * s, -10), (170 * s, -26)], 0.004, gold,
                lift=0.0165)
        p, rot = G.on(hf, 95 * s, 0, 0.016)
        G.cyl(f'HEar{s}', p, 0.036, 0.014, gold, rot=rot, verts=8, bevel=0.002)
        G.cyl(f'HEarIn{s}', p + rot.col[2] * 0.007, 0.022, 0.006, dark, rot=rot, verts=8, bevel=0.001)
        # swept cheek fins
        B.blade(f'HCheekFin{s}', hf.point(100 * s, 8, 0.012), (0, 18 * s, 4 * s), 0.12, 0.05, gold, thick=0.005,
                sweep=0.85)
    # tall geometric crest: layered blades on the helmet centre line
    top = hf.point(0, 40, 0.01)
    B.blade('HCrestGold', top + Vector((0, 0, -0.01)), (0, 0, 0), 0.25, 0.14, gold, thick=0.008, sweep=0.55)
    B.blade('HCrestCore', top + Vector((0, 0.03, -0.01)), (0, 0, 0), 0.2, 0.1, crimson, thick=0.012, sweep=0.6)
    G.box('HBrowPoint', hf.point(0, 22, 0.02), (0.02, 0.012, 0.05), gold, rot=(-30, 0, 0), taper=(0.1, 0.5))
    # high cape collar flaring behind the head + cape over the shoulders
    cf = G.Form((0, 0.04, 1.38), (0.15, 0.13, 0), kind='frustum', top_radii=(0.24, 0.16, 0), height=0.3,
                deform=lambda u, v, p: p + Vector((0, 0.04 * (v / 1.57) ** 2, 0)))
    G.patch('HCapeCollar', cf, 62, 298, 0, 90, velvet, thick=0.012, bevel=0.003, step=4)
    G.strip('HCollarTrim', cf, [(u, 88) for u in range(64, 297, 6)], 0.012, gold, thick=0.006)
    G.strip('HCollarTrimL', cf, [(64, 0), (64, 88)], 0.01, gold, thick=0.006)
    G.strip('HCollarTrimR', cf, [(296, 0), (296, 88)], 0.01, gold, thick=0.006)
    capef = G.Form((0, 0.08, 1.22), (0.32, 0.2, 0.24))
    G.patch('HCape', capef, 70, 290, -80, 60, velvet, thick=0.01, bevel=0.002, step=4)
    B.neck(under, r=0.056, z0=1.38, z1=1.56)
    gf = G.Form((0, 0.015, 1.4), (0.11, 0.1, 0), kind='frustum', top_radii=(0.078, 0.074, 0), height=0.1)
    G.patch('HGorget', gf, -180, 180, 0, 90, crimson, thick=0.01, bevel=0.002, step=5)
    G.strip('HGorgetTrim', gf, [(u, 4) for u in range(-180, 181, 8)], 0.008, gold, lift=0.001)
    tf = B.torso(under, w=0.21, d=0.13, h=0.25)
    G.patch('HChest', tf, -52, 52, -10, 54, crimson, lift=0.014, thick=0.012, bevel=0.002)
    for s in (1, -1):
        G.strip(f'HChestFil{s}', tf, [(4 * s, 50), (30 * s, 40), (48 * s, 18), (30 * s, 0), (4 * s, -8)], 0.006,
                gold, lift=0.027)
        G.strip(f'HChestFil2{s}', tf, [(4 * s, 40), (20 * s, 32), (30 * s, 18), (20 * s, 6), (4 * s, 0)], 0.0035,
                gold, lift=0.027)
    p, rot = G.on(tf, 0, 22, 0.026)
    G.box('HCoreSlot', p, (0.028, 0.05, 0.006), core, rot=rot, bevel=0.002)
    G.box('HCoreFrame', p - rot.col[2] * 0.002, (0.042, 0.066, 0.006), gold, rot=rot, bevel=0.002)
    for side in (1, -1):
        forms = B.pauldron(side, [crimson, crimson, dark], layers=3, scale=1.1, trim=gold)
        B.arm(side, under, crimson, gold, scale=1.1)
        G.rivets(f'HStud{side}', forms[0], [(u, 62) for u in range(-120, 121, 30)], gold, lift=0.016, radius=0.005)
    K.stage(acc, target=(0.0, 0.0, 1.57), cam_az=27.0, cam_el=-3.0, rim=1.0, seed=6)


BUILDERS = {'vex': build_vex, 'chief_engineer': build_orin, 'halcyon': build_halcyon}
