"""
Humanoid portraits, part A: Ace Kestrel-09 "Red Talon", Warden Ironclad "Anvil Gate",
Archon Virex "Obsidian Fang". All faces sealed (opaque visor + closed under-shell).
"""
import math

from mathutils import Vector

import portrait_body as B
import portrait_geo as G
import portrait_kit as K

H = B.HEAD


def hexlin(h):
    """sRGB hex -> linear RGB tuple."""
    h = h.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def meridian(form_radii, s, th0, th1, n=12):
    """(u, v) list over the dome along the plane x = s * rx, pitching th0 -> th1 (0 = front, 90 = top)."""
    pts = []
    c = math.sqrt(max(0.0, 1.0 - s * s))
    for i in range(n + 1):
        th = math.radians(th0 + (th1 - th0) * i / n)
        d = Vector((s, -math.cos(th) * c, math.sin(th) * c))
        pts.append((math.degrees(math.atan2(d.x, -d.y)), math.degrees(math.asin(max(-1, min(1, d.z))))))
    return pts


# ============================================================================ KESTREL-09
def build_kestrel():
    acc = hexlin('#fb7185')
    red = (0.62, 0.025, 0.04)
    white = K.mat_paint('KWhite', (0.78, 0.78, 0.76), rough=0.34, wear=0.35, grime=0.45, coat=0.5, seed=1)
    redp = K.mat_paint('KRed', red, rough=0.3, wear=0.45, grime=0.3, coat=0.6, seed=2)
    under = K.mat_rubber('KUnder', (0.02, 0.02, 0.024), pattern='hex', scale=260)
    suit = K.mat_cloth('KSuit', (0.06, 0.065, 0.055), sheen=0.6, fold_scale=9)
    rubber = K.mat_rubber('KMask', (0.035, 0.036, 0.04), rough=0.5, pattern='none')
    hose = K.mat_rubber('KHose', (0.03, 0.03, 0.034), rough=0.45, pattern='rib', scale=180, bump=0.8)
    metal = K.mat_metal('KMetal', (0.62, 0.62, 0.64), rough=0.3)
    dark = K.mat_paint('KDark', (0.05, 0.05, 0.055), rough=0.45, wear=0.4, seed=3)
    visor = K.mat_visor('KVisor', (0.95, 0.16, 0.08))
    scarf = K.mat_cloth('KScarf', (0.55, 0.02, 0.035), sheen=1.0, fold_scale=14)
    glow = K.mat_emit('KGlow', acc, 8.0)

    def deform(u, v, p):
        if v < 0:
            t = -v / (math.pi / 2)
            p.x *= 1.0 - 0.2 * t
        if p.y > 0:
            p.y *= 1.08
            p.z += 0.012 * (p.y / 0.15)
        return p

    hf = G.Form(H, (0.122, 0.142, 0.152), deform)
    B.helmet_core(hf, under, visor, 66, -16, 21, visor_lift=0.017)
    # shell plates (visor sits proud like a real flight-helmet visor)
    G.patch('KCrown', hf, -180, 180, 25, 89.5, white, lift=0.012, thick=0.008)
    G.patch('KSideBack', hf, 70, 290, -58, 23, white, lift=0.012, thick=0.008)
    G.patch('KCheekR', hf, 50, 68, -58, 23, white, lift=0.012, thick=0.008)
    G.patch('KCheekL', hf, -68, -50, -58, 23, white, lift=0.012, thick=0.008)
    # visor guard housing over the brow
    G.patch('KVisorRail', hf, -58, 58, 21.5, 31, redp, lift=0.02, thick=0.008, bevel=0.002)
    G.patch('KVisorRailEdge', hf, -58, 58, 20.5, 22.5, metal, lift=0.022, thick=0.004)
    # asymmetric racing stripe (camera side) + rim pinstripe
    G.strip('KStripe', hf, meridian(hf.radii, 0.32, 30, 168, 18), 0.03, redp, lift=0.0125)
    G.strip('KStripePin', hf, meridian(hf.radii, 0.52, 30, 165, 18), 0.006, redp, lift=0.0125)
    # kill tally (camera side only): 7 marks, the last group struck through
    for k in range(7):
        u = 102 + k * 5.2
        G.patch(f'KTally{k}', hf, u, u + 2.2, -6, 12, redp, lift=0.0128, thick=0.0012, bevel=0.0003, step=1.0)
    G.strip('KTallySlash', hf, [(118, -9), (138, 15)], 0.005, redp, lift=0.0131, thick=0.0012)
    p, rot = G.on(hf, 112, -32, 0.013)
    G.text('K09', '09', p, rot, 0.05, redp, extrude=0.0012)
    # talon crest: three hooked fins, centre tallest
    for x, s, tilt in ((0.0, 1.0, 0.0), (0.045, 0.72, 16.0), (-0.045, 0.72, -16.0)):
        top = hf.point(math.degrees(math.atan2(x, 0.1)), 44 if s == 1.0 else 50, 0.0)
        B.claw_fin(f'KTalon{x}', (x, top.y, top.z - 0.004), (10.0, tilt, 0.0), 0.24 * s, 0.11 * s, redp,
                   thick=0.008 if s == 1.0 else 0.006, hook=0.8)
    # ear cups / comms
    for side in (1, -1):
        p, rot = G.on(hf, 90 * side, -6, 0.012)
        G.cyl(f'KEar{side}', p, 0.046, 0.022, white, rot=rot, verts=40, bevel=0.003)
        G.cyl(f'KEarCap{side}', p + rot.col[2] * 0.013, 0.034, 0.008, dark, rot=rot, verts=40, bevel=0.0015)
        G.ring(f'KEarGlow{side}', p + rot.col[2] * 0.0175, 0.025, 0.003, 0.002, glow, rot=rot, verts=48)
    # oxygen mask (lower face fully covered) + bayonet clips + ribbed hose
    def mdeform(u, v, p):
        f = max(0.0, math.cos(u))
        p.y -= 0.03 * f * (1.0 - abs(math.sin(v)))
        p.x *= 1.0 - 0.18 * f * max(0.0, -math.sin(v))
        return p

    mf = G.Form((0.0, -0.095, 1.548), (0.066, 0.06, 0.066), mdeform)
    G.patch('KMask', mf, -92, 92, -82, 80, rubber, thick=0.006, bevel=0.002)
    G.patch('KMaskPlate', mf, -55, 55, -30, 45, dark, lift=0.004, thick=0.004, bevel=0.0015)
    G.patch('KMaskValve', mf, -14, 14, -60, -18, metal, lift=0.009, thick=0.005, bevel=0.0015)
    for side in (1, -1):
        a = mf.point(80 * side, 10, 0.004)
        b = hf.point(74 * side, -24, 0.014)
        G.tube(f'KClip{side}', [a, (a + b) * 0.5 + Vector((0, 0, 0.006)), b], 0.0045, metal)
    m0 = mf.point(0, -70, 0.004)
    B_hose = [m0, m0 + Vector((0.01, -0.03, -0.07)), Vector((0.05, -0.16, 1.33)), Vector((0.1, -0.15, 1.23)),
              Vector((0.13, -0.13, 1.12))]
    G.tube('KHose', B_hose, 0.0125, hose, res=24, ribbed_uv=True)
    # neck seal ring + scarf
    G.ring('KNeckRing', (0, 0.005, 1.455), 0.078, 0.012, 0.022, metal, verts=72)
    neck_f = G.Form((0, 0.012, 1.36), (0.085, 0.08, 0.0), kind='frustum', top_radii=(0.075, 0.072, 0.0),
                    height=0.09, deform=lambda u, v, p: p + Vector((0, 0, 0.006 * math.sin(u * 5.0))))
    G.patch('KScarfWrap', neck_f, -180, 180, 0, 90, scarf, lift=0.012, thick=0.01, bevel=0.002, step=4)
    G.patch('KScarfFold', neck_f, -40, 120, 20, 70, scarf, lift=0.022, thick=0.008, bevel=0.002, step=4)
    tail = [(-0.06, 0.06, 1.43), (-0.15, 0.13, 1.42), (-0.26, 0.2, 1.46), (-0.37, 0.27, 1.43),
            (-0.47, 0.33, 1.47), (-0.58, 0.38, 1.44)]
    B.ribbon('KScarfTail', tail, 0.08, scarf, up=(0.25, -0.3, 1.0), twist=[0, 0.3, -0.2, 0.4, -0.1, 0.3],
             widths=[0.09, 0.085, 0.08, 0.07, 0.06, 0.045], thick=0.004)
    # flight-suit torso, harness and light armour
    B.neck(under, r=0.056, z0=1.38, z1=1.56)
    tf = B.torso(suit, w=0.2, d=0.125, h=0.25)
    G.patch('KChestPlate', tf, -46, 46, 8, 54, white, lift=0.012, thick=0.009, bevel=0.002)
    G.patch('KChestBand', tf, -46, 46, 4, 9, redp, lift=0.013, thick=0.006)
    for side in (1, -1):
        G.strip(f'KStrap{side}', tf, [(28 * side, 62), (36 * side, 30), (40 * side, -10), (38 * side, -40)], 0.024,
                rubber, lift=0.022, thick=0.004)
        p, rot = G.on(tf, 38 * side, 20, 0.026)
        G.box(f'KBuckle{side}', p, (0.032, 0.022, 0.008), metal, rot=rot, bevel=0.0015)
        B.pauldron(side, [white, white], layers=2, scale=0.92, trim=redp)
        B.arm(side, suit, white, redp, scale=0.92)
    # squadron talon insignia on the camera-side shoulder: three claw slashes
    sf = B.shoulder_form(1, scale=0.92)
    for k in range(3):
        u = 18 + k * 13
        G.strip(f'KInsig{k}', sf, [(u, 30), (u + 8, 52), (u + 4, 72)], 0.012, redp, lift=0.0135, thick=0.0012)
    K.stage(acc, target=(0.0, 0.0, 1.55), cam_az=30.0, rim=1.1, seed=9)


# ============================================================================ IRONCLAD
def build_ironclad():
    acc = hexlin('#f97316')
    steel = K.mat_paint('ISteel', (0.13, 0.135, 0.14), metal=(0.5, 0.48, 0.46), rough=0.5, wear=0.95, grime=0.9,
                        scratch=0.9, coat=0.05, seed=4)
    dark = K.mat_paint('IDark', (0.045, 0.045, 0.05), metal=(0.4, 0.4, 0.4), rough=0.55, wear=0.7, grime=0.8, seed=5)
    iron = K.mat_metal('IIron', (0.42, 0.4, 0.38), rough=0.42, wear_dark=0.8)
    under = K.mat_rubber('IUnder', (0.02, 0.02, 0.022), pattern='hex', scale=200)
    haz = K.mat_stripes('IHazard', (0.9, 0.32, 0.02), (0.02, 0.02, 0.02), scale=26, wear=0.8)
    orange = K.mat_paint('IOrange', (0.85, 0.25, 0.02), rough=0.45, wear=0.8, grime=0.6, seed=6)
    visor = K.mat_visor('IVisor', (0.5, 0.12, 0.02), glow=acc, glow_strength=14.0, band_z=(1.618, 1.648))
    glow = K.mat_emit('IGlow', acc, 10.0)
    cable = K.mat_rubber('ICable', (0.025, 0.025, 0.028), rough=0.5, pattern='rib', scale=220, bump=0.6)
    from mathutils import noise as mnoise

    def deform(u, v, p):
        n = 4.0
        sq = (abs(math.cos(u)) ** n + abs(math.sin(u)) ** n) ** (-1.0 / n)
        p.x *= sq ** 0.85
        p.y *= sq ** 0.85
        if p.z > 0.1:
            p.z = 0.1 + (p.z - 0.1) * 0.3
        if v < 0:
            t = -v / (math.pi / 2)
            p.x *= 1.0 + 0.08 * t
            p.y *= 1.0 + 0.05 * t
        dent = mnoise.noise(p * 26.0) * 0.006
        return p * (1.0 + dent / max(p.length, 1e-4))

    c = H + Vector((0, 0.005, 0.015))
    hf = G.Form(c, (0.15, 0.158, 0.178), deform)
    B.helmet_core(hf, under, visor, 52, -3, 6.5, visor_lift=0.004)
    G.patch('IFace', hf, -78, 78, -62, -4.5, steel, lift=0.022, thick=0.016, bevel=0.003)
    G.patch('IBrow', hf, -82, 82, 8, 40, steel, lift=0.024, thick=0.018, bevel=0.003)
    # flat crown cap disc: a patch over the flattened pole degenerates and solidify explodes it
    G.cyl('ICrown', c + Vector((0, 0, 0.118)), 0.122, 0.022, dark, verts=48, bevel=0.003)
    G.patch('ISideBack', hf, 82, 278, -64, 40, steel, lift=0.018, thick=0.014, bevel=0.003)
    G.patch('IHazR', hf, 96, 150, 18, 34, haz, lift=0.0195, thick=0.002, bevel=0.0006)
    # anvil brow: overhanging block, wider at the top, flat striking face
    G.box('IAnvil', c + Vector((0, -0.155, 0.075)), (0.3, 0.075, 0.06), steel, rot=(8, 0, 0), bevel=0.004,
          taper=(1.22, 1.35))
    G.box('IAnvilFace', c + Vector((0, -0.16, 0.108)), (0.36, 0.1, 0.014), iron, rot=(8, 0, 0), bevel=0.0025)
    G.box('IAnvilHeel', c + Vector((0, -0.04, 0.115)), (0.07, 0.24, 0.035), dark, rot=(2, 0, 0), bevel=0.003)
    # breathing grille: vertical slots on the faceplate
    for k in range(-4, 5):
        p, rot = G.on(hf, k * 6.0, -32, 0.024)
        G.box(f'IGrille{k}', p, (0.007, 0.05, 0.006), under, rot=rot, bevel=0.001)
    # rivets along plate borders
    G.rivets('IRivBrow', hf, [(u, 12) for u in range(-75, 76, 10)], iron, lift=0.024, radius=0.0048)
    G.rivets('IRivFace', hf, [(u, -56) for u in range(-70, 71, 10)], iron, lift=0.022, radius=0.0048)
    G.rivets('IRivSide', hf, [(u, v) for u in (88, 272) for v in range(-55, 36, 11)], iron, lift=0.018,
             radius=0.0048)
    G.rivets('IRivSide2', hf, [(u, -58) for u in range(95, 270, 12)], iron, lift=0.018, radius=0.0048)
    # visor slit glow catch on the frame
    for side in (1, -1):
        p, rot = G.on(hf, 58 * side, 1.5, 0.02)
        G.box(f'ISlitLamp{side}', p, (0.012, 0.01, 0.006), glow, rot=rot, bevel=0.001)
    # massive stacked gorget
    for k in range(4):
        z0 = 1.3 + k * 0.045
        rb = 0.2 - k * 0.022
        f = G.Form((0, 0.02, z0), (rb, rb * 0.86, 0), kind='frustum', top_radii=(rb - 0.035, (rb - 0.035) * 0.86, 0),
                   height=0.07)
        G.patch(f'IGorget{k}', f, -180, 180, 0, 90, steel if k % 2 == 0 else dark, thick=0.012, bevel=0.003,
                step=5)
        G.rivets(f'IRivG{k}', f, [(u, 22) for u in range(-90, 91, 18)], iron, lift=0.0, radius=0.004)
    # chest + huge pauldrons
    B.neck(under, r=0.07, z0=1.36, z1=1.5)
    tf = B.torso(under, w=0.235, d=0.15, h=0.26)
    G.patch('IChest', tf, -60, 60, -20, 50, steel, lift=0.02, thick=0.02, bevel=0.004)
    G.patch('IChestRidge', tf, -5, 5, -20, 50, iron, lift=0.032, thick=0.012, bevel=0.003)
    for side in (1, -1):
        forms = B.pauldron(side, [steel, dark, steel, dark], layers=4, scale=1.42, lift=0.02,
                           center=(0.25, 0.03, 1.36), tilt=18.0, trim=orange)
        B.arm(side, under, steel, orange, shoulder=(0.25, 0.03, 1.36), scale=1.3, splay=13.0)
        G.rivets(f'IRivP{side}', forms[0], [(u, 50) for u in range(-120, 121, 20)], iron, lift=0.022, radius=0.005)
        G.patch(f'IPHaz{side}', forms[1], -40, 60, 18, 40, haz, lift=0.0225, thick=0.002, bevel=0.0005)
    # chain across the chest and heavy cables into the gorget
    B.chain('IChain', [(0.27, -0.12, 1.3), (0.14, -0.2, 1.2), (0.0, -0.215, 1.16), (-0.14, -0.2, 1.2),
                       (-0.27, -0.12, 1.3)], iron, link_len=0.034, wire=0.0055)
    for side in (1, -1):
        G.tube(f'ICable{side}', [hf.point(140 * side, -40, 0.02), Vector((0.14 * side, 0.12, 1.47)),
                                  Vector((0.16 * side, 0.11, 1.38))], 0.014, cable, res=20)
    K.stage(acc, target=(0.0, 0.0, 1.53), cam_az=24.0, cam_el=-2.0, dist=2.05, rim=1.2, key=1.05, seed=3)


# ============================================================================ VIREX
def _saw(u, period=17.0, depth=9.0):
    x = (u % period) / period
    return depth * (x if x < 0.6 else (1.0 - x) * 1.5)


def build_virex():
    acc = hexlin('#e879f9')
    black = K.mat_paint('VBlack', (0.018, 0.016, 0.022), metal=(0.3, 0.28, 0.34), rough=0.55, wear=0.25,
                        grime=0.3, scratch=0.4, coat=0.15, seed=7)
    gloss = K.mat_paint('VGloss', (0.03, 0.02, 0.04), metal=(0.35, 0.3, 0.4), rough=0.22, wear=0.15, coat=0.8, seed=8)
    under = K.mat_rubber('VUnder', (0.012, 0.012, 0.016), pattern='hex', scale=300)
    cloth = K.mat_cloth('VCloth', (0.03, 0.022, 0.04), sheen=0.9, fold_scale=5)
    visor = K.mat_visor('VVisor', (0.55, 0.12, 0.7), glow=acc, glow_strength=3.0, band_z=(1.622, 1.64))
    line = K.mat_emit('VLine', acc, 9.0)

    def deform(u, v, p):
        f = max(0.0, math.cos(u))
        if v < 0:
            t = -v / (math.pi / 2)
            p.x *= 1.0 - 0.38 * t
            p.y -= 0.03 * t * f
            p.z -= 0.025 * t * f
        if v > 0 and p.y > 0:
            p.y += 0.05 * math.sin(v) * (p.y / 0.14)
        return p

    hf = G.Form(H, (0.118, 0.138, 0.148), deform)
    G.patch('VUnderShell', hf, -180, 180, -89.5, 89.5, under, thick=0, bevel=0, step=3)
    G.patch('VVisor', hf, -56, 56, lambda u: 1.0 + abs(u) * 0.1, lambda u: 7.5 + abs(u) * 0.13, visor,
            lift=0.004, thick=0.004, step=4, smooth=False)
    G.patch('VCranium', hf, -180, 180, lambda u: 9.0 + abs(u) * 0.13, 89.5, black, lift=0.012, thick=0.01,
            step=14, smooth=False)
    G.patch('VMask', hf, -95, 95, -80, lambda u: -0.5 + abs(u) * 0.1, black, lift=0.012, thick=0.01, step=13,
            smooth=False)
    G.patch('VMaskGloss', hf, -40, 40, -62, -14, gloss, lift=0.02, thick=0.008, step=10, smooth=False)
    # fang ridges: angular blades flanking the chin, pointing down (mandible guards, no mouth)
    for side in (1, -1):
        p = hf.point(24 * side, -38, 0.016)
        G.box(f'VFang{side}', p + Vector((0, -0.006, -0.03)), (0.018, 0.014, 0.075), gloss,
              rot=(-14, 0, -10 * side), taper=(0.08, 0.3), bevel=0.0008)
        G.box(f'VFang2{side}', hf.point(48 * side, -30, 0.014) + Vector((0, 0, -0.024)), (0.014, 0.012, 0.055),
              black, rot=(-8, 0, -16 * side), taper=(0.08, 0.3), bevel=0.0008)
    G.box('VChinRidge', hf.point(0, -50, 0.02), (0.012, 0.03, 0.05), gloss, rot=(30, 0, 0), taper=(0.4, 0.4))
    # violet circuit lines with right-angle runs
    for side in (1, -1):
        s = side
        G.strip(f'VCirc{s}a', hf, [(58 * s, 14), (78 * s, 14), (88 * s, 24), (130 * s, 24)], 0.0035, line,
                lift=0.0125, thick=0.001)
        G.strip(f'VCirc{s}b', hf, [(40 * s, -10), (70 * s, -22), (110 * s, -22)], 0.003, line, lift=0.0125,
                thick=0.001)
        G.strip(f'VCirc{s}c', hf, [(14 * s, 16), (22 * s, 40), (60 * s, 62)], 0.003, line, lift=0.0125,
                thick=0.001)

    # hood (open front, peaked) and tattered cloak
    def hdeform(u, v, p):
        if p.y > 0 and v > 0:
            p.y += 0.06 * math.sin(v) ** 2
            p.z += 0.02 * math.sin(v)
        if v < 0:
            t = -v / (math.pi / 2)
            p.x *= 1.0 + 0.25 * t
            p.y *= 1.0 + 0.12 * t
        return p

    hood = G.Form(H + Vector((0, 0.02, 0.012)), (0.17, 0.18, 0.19), hdeform)
    G.patch('VHood', hood, 48, 312, -62, 89.5, cloth, thick=0.012, bevel=0.003, step=4)
    G.patch('VHoodRim', hood, -60, -40, -62, 75, cloth, lift=0.004, thick=0.014, bevel=0.003, step=4)
    G.patch('VHoodRim2', hood, 40, 60, -62, 75, cloth, lift=0.004, thick=0.014, bevel=0.003, step=4)
    cf = G.Form((0, 0.05, 1.3), (0.3, 0.22, 0.22))
    G.patch('VCloak', cf, 40, 320, lambda u: -60 + _saw(u), 72, cloth, thick=0.01, bevel=0.002, step=3)
    G.patch('VCloakFront', cf, -40, -24, lambda u: -60 + _saw(u, 9, 7), 60, cloth, thick=0.01, step=3)
    G.patch('VCloakFront2', cf, 24, 40, lambda u: -60 + _saw(u, 9, 7), 60, cloth, thick=0.01, step=3)
    # angular chest + blade pauldrons
    B.neck(under, r=0.054, z0=1.38, z1=1.56)
    tf = B.torso(under, w=0.2, d=0.125, h=0.25)
    G.patch('VChest', tf, -38, 38, -10, 52, black, lift=0.012, thick=0.012, step=12, smooth=False)
    G.strip('VChestLine', tf, [(-30, 44), (0, 30), (30, 44)], 0.004, line, lift=0.0245, thick=0.001)
    for side in (1, -1):
        B.pauldron(side, [black, gloss], layers=2, scale=0.95, step=16.0, smooth=False,
                   center=(0.235, 0.0, 1.38))
        B.arm(side, under, black, line, shoulder=(0.235, 0.0, 1.38), scale=0.95)
        sf = B.shoulder_form(side, center=(0.235, 0.0, 1.38), scale=0.95)
        top = sf.point(70 * side, 50, 0.01)
        B.blade(f'VShBlade{side}', top, (0, -30 * side, 90 * side), 0.13, 0.08, gloss, thick=0.006, sweep=0.75)
    K.stage(acc, target=(0.0, 0.0, 1.55), cam_az=26.0, rim=1.3, key=0.75, fill=0.6, seed=5)


BUILDERS = {'kestrel': build_kestrel, 'ironclad': build_ironclad, 'virex': build_virex}
