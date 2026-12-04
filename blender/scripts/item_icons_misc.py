"""
item_icons_misc.py - consumables (7) and data / relics / blueprints (5): foam spray can, gel tube,
nanobot capsule, frosted cryo dewar, regen autoinjector, nanite orb, omega swarm vortex, nav data
crystal, precursor star-chart tablet, ancient gear mechanism, holo blueprint tablet, hologram projector.
All 'relic' items are alien/ancient machinery - plainly technological.
"""
import math
import random

import bmesh
from mathutils import Matrix, Vector

import item_icon_kit as K
import item_icon_mats as M
from prop_kit import NB, bm_to_obj, box, cyl, lathe, mat_paint, sparks, tube, uvsphere

D = K.deg


# ----------------------------------------------------------------------------- consumables
def emergency_sealant():
    body = M.m_label("seal_can", (0.55, 0.85, 0.12), (0.92, 0.94, 0.95), stripes=1.2, rough=0.3, metal=0.3)
    steel = M.m_metal("seal_steel", (0.7, 0.71, 0.74), rough=0.2)
    cap = M.m_plastic("seal_cap", (0.08, 0.09, 0.1), rough=0.35)
    foam_nb = NB("seal_foam")
    co = foam_nb.coord('Object')
    cells = foam_nb.voronoi(co, scale=40, feature='F1', out='Distance')
    foam_col = foam_nb.mix(foam_nb.math('MULTIPLY', cells, 2.0), (0.95, 1.0, 0.75), (0.65, 0.88, 0.2))
    foam = foam_nb.done(foam_nb.bsdf(Base_Color=foam_col, Roughness=0.55, Subsurface_Weight=0.6,
                                     Subsurface_Radius=(0.6, 0.9, 0.3), Subsurface_Scale=0.1,
                                     Normal=foam_nb.bump(cells, 0.5, 0.02)))
    with K.Group("can", rot=D(0, -18, 0)):
        lathe("seal_body", [(0, -0.85), (0.4, -0.85), (0.44, -0.8), (0.44, 0.55), (0.36, 0.72), (0.18, 0.8), (0, 0.8)], 64, body, bev=0.005)
        K.torus("seal_rim", 0.42, 0.03, steel, segs=64, ring=8, loc=(0, 0, -0.82))
        K.torus("seal_rim2", 0.2, 0.03, steel, segs=48, ring=8, loc=(0, 0, 0.79))
        lathe("seal_act", [(0, 0.8), (0.16, 0.8), (0.16, 1.02), (0.1, 1.08), (0, 1.08)], 32, cap, bev=0.005)
        noz = cyl("seal_noz", 0.035, 0.22, loc=(0.18, -0.06, 0.98), rot=D(0, 80, -20), mat=cap, segs=12)
        K.label("SEAL", 0.2, M.m_plastic("seal_ink", (0.05, 0.2, 0.02)), K.facing(0.445, 0.12), extrude=0.003)
    rnd = random.Random(9)
    balls = []
    for i in range(12):
        t = i / 11
        p = Vector((0.3 + t * 0.75, -0.12 + rnd.uniform(-0.04, 0.04), 1.02 + t * 0.12 - t * t * 0.55))
        balls.append((tuple(p), 0.07 + t * 0.11 + rnd.uniform(-0.02, 0.02)))
    with K.Group("foam", rot=D(0, -18, 0)):
        K.metaballs("seal_foam", balls, foam, res=0.025)


def patch_gel():
    green = mat_paint("gel_tube", (0.18, 0.72, 0.3), wear=0.2, metallic_paint=0.2)
    white = M.m_plastic("gel_cap", (0.88, 0.9, 0.9), rough=0.3)
    gel = M.m_gel("gel", (0.01, 0.4, 0.04), (0.05, 0.85, 0.12), emit=1.8)
    steel = M.m_metal("gel_crimp", (0.7, 0.72, 0.74), rough=0.25)
    bm = bmesh.new()
    rings = []
    n, steps = 40, 24
    for s in range(steps + 1):
        t = s / steps
        z = -0.75 + 1.5 * t
        a = 0.36 + 0.1 * t
        b = 0.36 * (1 - t) ** 1.2 + 0.03
        rings.append([bm.verts.new((a * math.cos(2 * math.pi * i / n), b * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    for ra, rb in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((ra[i], ra[j], rb[j], rb[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    with K.Group("tube", rot=D(0, 60, 40)):
        bm_to_obj("gel_body", bm, [green])
        box("gel_crimp", (1.0, 0.08, 0.14), loc=(0, 0, 0.78), mat=steel, bev=0.01)
        for k in range(6):
            box("gel_ridge", (0.95, 0.09, 0.012), loc=(0, 0, 0.73 + k * 0.02), mat=steel, bev=0.0)
        lathe("gel_shoulder", [(0.36, -0.75), (0.2, -0.85), (0.12, -0.88)], 40, green)
        lathe("gel_nozzle", [(0, -1.05), (0.1, -1.05), (0.12, -0.88), (0, -0.88)], 32, white, bev=0.005)
        for k in range(3):
            K.torus("gel_thread", 0.115, 0.012, white, segs=32, ring=6, loc=(0, 0, -0.92 - k * 0.04))
        rnd = random.Random(21)
        blob = [((0, 0, -1.08), 0.16), ((0.02, 0.0, -1.24), 0.24), ((0.1, -0.04, -1.42), 0.32), ((0.3, -0.05, -1.5), 0.3),
                ((0.5, 0.0, -1.44), 0.22), ((0.62, 0.05, -1.3), 0.15)]
        for _ in range(6):
            blob.append(((rnd.uniform(0.0, 0.5), rnd.uniform(-0.12, 0.08), rnd.uniform(-1.55, -1.3)), rnd.uniform(0.12, 0.2)))
        K.metaballs("gel_blob", blob, gel, res=0.025)
        for i in range(7):
            uvsphere(f"gel_bub{i}", rnd.uniform(0.02, 0.04), loc=(rnd.uniform(0.05, 0.45), -0.14, rnd.uniform(-1.5, -1.3)),
                     mat=M.mat_emit(f"gel_bub{i}", (0.85, 1.0, 0.8), 2.0), segs=10, rings=6)
    cap = lathe("gel_cap", [(0, -0.16), (0.2, -0.16), (0.22, -0.11), (0.22, 0.16), (0, 0.16)], 40, white, bev=0.01)
    cap.location, cap.rotation_euler = (0.45, -0.85, -0.65), D(90, 0, 70)
    for k in range(16):
        a = k * 2 * math.pi / 16
        box("gel_rib", (0.02, 0.02, 0.26), loc=(math.cos(a) * 0.222, math.sin(a) * 0.222, 0), rot=(0, 0, a), mat=white, bev=0).parent = cap


def nano_repair_kit():
    glass = M.mat_glass_thin("nano_glass", tint=(0.8, 1.0, 1.0), reflect=0.9, tint_amt=0.08)
    steel = M.m_metal("nano_shell", (0.7, 0.72, 0.76), rough=0.18, edge=0.2)
    cyan = M.mat_emit("nano_glow", (0.1, 0.9, 1.0), 4.5)
    bots = M.m_metal("nano_bots", (0.85, 0.88, 0.92), rough=0.15)
    haze = M.mat_fakevol("nano_haze", (0.1, 0.8, 1.0), strength=2.0, power=1.5, noise_scale=5.0, opacity=0.7)
    with K.Group("capsule", rot=D(0, 58, 24)):
        r = 0.4
        half = [(r * math.sin(math.radians(a)), 0.4 + r * math.cos(math.radians(a))) for a in range(0, 91, 10)]
        lathe("nano_top", [(r, 0.0)] + list(reversed(half)), 48, glass)
        lathe("nano_bot", [(rr, -z) for rr, z in half] + [(r, 0.0)], 48, steel)
        lathe("nano_haze", [(0, 0.05), (0.34, 0.05), (0.34, 0.45), (0.2, 0.7), (0, 0.75)], 32, haze)
        K.torus("nano_seam", r + 0.005, 0.03, cyan, segs=64, ring=8, loc=(0, 0, 0.0))
        K.torus("nano_band", r + 0.003, 0.02, cyan, segs=64, ring=6, loc=(0, 0, -0.35))

        def bot(bm, i, rnd):
            p = Vector((rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.uniform(0.08, 0.7)))
            if p.xy.length > 0.32 or (p.z > 0.4 and Vector((p.x, p.y, p.z - 0.4)).length > 0.32):
                return
            rot = Matrix.Rotation(rnd.uniform(0, 3), 3, 'X') @ Matrix.Rotation(rnd.uniform(0, 3), 3, 'Z')
            K.add_box_bm(bm, p, (0.035, 0.035, 0.015), rot)
        K.scatter_mesh("nano_bots", 260, bot, bots, seed=4)
        K.scatter_mesh("nano_lights", 60, bot, cyan, seed=8)


def cryo_med_pack():
    frost = M.m_frost("cryo_frost", (0.35, 0.55, 0.85), amount=0.5, metal=0.7)
    steel = M.m_metal("cryo_steel", (0.62, 0.66, 0.72), rough=0.2)
    glow = M.mat_emit("cryo_glow", (0.25, 0.75, 1.0), 4.5)
    mist = M.mat_fakevol("cryo_vapor", (0.7, 0.9, 1.0), strength=1.2, power=2.0, noise_scale=3.0, opacity=0.55)
    prof = [(0, -0.9), (0.48, -0.9), (0.55, -0.8), (0.55, 0.45), (0.42, 0.62), (0.26, 0.7), (0.26, 0.8), (0, 0.8)]
    lathe("cryo_body", prof, 64, frost, bev=0.005)
    lathe("cryo_lid", [(0, 0.78), (0.32, 0.78), (0.34, 0.82), (0.34, 1.0), (0.28, 1.05), (0, 1.05)], 48, steel, bev=0.008)
    for k in range(4):
        K.torus("cryo_lidrib", 0.345, 0.012, steel, segs=48, ring=6, loc=(0, 0, 0.84 + k * 0.045))
    K.torus("cryo_handle", 0.22, 0.035, steel, segs=48, ring=8, loc=(0, 0, 1.12), rot=D(90, 0, K.CAM_AZIM))
    for z in (-0.82, 0.38):
        K.torus("cryo_hoop", 0.555, 0.035, steel, segs=64, ring=8, loc=(0, 0, z))
    p = Vector(K.facing(0.55, -0.2))
    win = box("cryo_win", (0.2, 0.05, 0.9), loc=tuple(p), rot=(0, 0, math.radians(K.CAM_AZIM)), mat=M.m_metal("cryo_winf", (0.05, 0.07, 0.1), rough=0.2), bev=0.02)
    for k in range(5):
        q = p + Vector((0, 0, -0.38 + k * 0.17))
        box("cryo_lvl", (0.14, 0.04, 0.1 if k < 4 else 0.04), loc=tuple(q * 1.0 + Vector(K.facing(0.02))), rot=(0, 0, math.radians(K.CAM_AZIM)), mat=glow, bev=0.006)
    hexm = M.mat_emit("cryo_hex", (0.5, 0.85, 1.0), 3.0)
    az = K.CAM_AZIM - 50
    e = K.poly_prism("cryo_emblem", K.ngon(6, 0.16), 0.02, hexm, loc=K.facing(0.555, 0.2, az), rot=D(90, 0, az))
    hole = K.poly_prism("cryo_emb_h", K.ngon(6, 0.1), 0.2, None, loc=e.location, rot=e.rotation_euler)
    K.boolean(e, hole)
    for i, (loc, s) in enumerate((((0.1, 0.0, 1.35), (0.45, 0.4, 0.35)), ((0.35, -0.1, 1.6), (0.35, 0.3, 0.25)))):
        K.flag(uvsphere(f"vap{i}", 1.0, loc=loc, mat=mist, scale=s, segs=24, rings=12))


def aether_regen_pack():
    white = mat_paint("inj_body", (0.82, 0.86, 0.88), wear=0.3)
    teal = mat_paint("inj_teal", (0.05, 0.55, 0.5), wear=0.3)
    dark = M.m_metal("inj_dark", (0.06, 0.07, 0.08), rough=0.3)
    glass = M.mat_glass_thin("inj_glass", tint=(0.8, 1.0, 1.0), reflect=0.9, tint_amt=0.05)
    fluid = M.m_liquid("inj_fluid", (0.05, 0.75, 0.65), emit=2.5, glow=(0.2, 1.0, 0.85))
    steel = M.m_metal("inj_steel", (0.8, 0.8, 0.83), rough=0.15)
    with K.Group("injector", rot=D(0, 52, 26)):
        lathe("inj_lower", [(0, -1.25), (0.16, -1.25), (0.22, -1.15), (0.26, -0.9), (0.28, -0.4), (0, -0.4)], 48, teal, bev=0.005)
        lathe("inj_glass", [(0.27, -0.4), (0.27, 0.35)], 48, glass)
        lathe("inj_fluid", [(0, -0.38), (0.22, -0.38), (0.22, 0.25), (0, 0.25)], 32, fluid)
        lathe("inj_upper", [(0, 0.33), (0.29, 0.33), (0.3, 1.0), (0.24, 1.08), (0, 1.08)], 48, white, bev=0.005)
        lathe("inj_btn", [(0, 1.06), (0.16, 1.06), (0.16, 1.22), (0.1, 1.26), (0, 1.26)], 32, teal, bev=0.005)
        for z in (-0.4, 0.35):
            K.torus("inj_ring", 0.28, 0.03, steel, segs=48, ring=8, loc=(0, 0, z))
        cyl("inj_needle", 0.012, 0.25, loc=(0, 0, -1.35), mat=steel, segs=8)
        box("inj_clip", (0.06, 0.05, 0.55), loc=(0.33, 0, 0.7), mat=steel, bev=0.012)
        for k in range(3):
            K.torus("inj_grip", 0.3, 0.018, dark, segs=48, ring=6, loc=(0, 0, 0.55 + k * 0.09))
        K.label("4500", 0.12, M.m_plastic("inj_ink", (0.03, 0.3, 0.28)), K.facing(0.305, 0.85), along=True, extrude=0.002)
        uvsphere("inj_led", 0.04, loc=K.facing(0.29, 0.98), mat=M.mat_emit("inj_led", (0.2, 1.0, 0.8), 6.0), segs=12, rings=6)


def sovereign_nanites():
    gold = M.m_metal("nan_gold", (1.0, 0.72, 0.28), rough=0.2, edge=0.25, grime=0.4)
    core = M.mat_emit("nan_core", (1.0, 0.7, 0.2), 5.0)
    uvsphere("nan_core", 0.55, mat=core)
    bm_src = bmesh.new()
    bmesh.ops.create_icosphere(bm_src, subdivisions=2, radius=0.78)
    rnd = random.Random(6)
    bm = bmesh.new()
    for f in bm_src.faces:
        c = f.calc_center_median()
        n = c.normalized()
        if n.dot(K.VIEW) > 0.35 and rnd.random() < 0.55:
            continue
        lift = 1.0 + (0.18 if (n.dot(K.VIEW) > 0.0 and rnd.random() < 0.3) else 0.0)
        vs = [c * lift + (v.co - c) * 0.82 for v in f.verts]
        lo = [bm.verts.new(v) for v in vs]
        hi = [bm.verts.new(v + n * 0.07) for v in vs]
        bm.faces.new(list(reversed(lo)))
        bm.faces.new(hi)
        for i in range(3):
            j = (i + 1) % 3
            bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bm_src.free()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    shell = bm_to_obj("nan_shell", bm, [gold], smooth=False)
    K.bevel(shell, 0.01, 2)
    K.torus("nan_ring", 1.0, 0.03, gold, segs=96, ring=8, rot=D(72, 0, 30))
    K.torus("nan_ringglow", 1.0, 0.012, M.mat_emit("nan_rg", (1.0, 0.8, 0.35), 5.0), segs=96, ring=6, rot=D(72, 0, 30))

    def mote(bm2, i, r2):
        a = r2.uniform(0, 2 * math.pi)
        rr = r2.uniform(0.95, 1.4)
        p = Matrix.Rotation(math.radians(72), 3, 'X') @ Vector((math.cos(a) * rr, math.sin(a) * rr, r2.uniform(-0.1, 0.1)))
        p = Matrix.Rotation(math.radians(30), 3, 'Z') @ p
        K.add_box_bm(bm2, p, (0.04, 0.04, 0.04), Matrix.Rotation(r2.uniform(0, 3), 3, 'Z'))
    K.scatter_mesh("nan_swarm", 70, mote, gold, seed=3)


def omega_repair_swarm():
    chrome = M.m_metal("sw_chrome", (0.8, 0.85, 0.9), rough=0.15)
    cyan = M.mat_emit("sw_glow", (0.3, 0.95, 1.0), 5.0)
    uvsphere("sw_core", 0.3, mat=M.mat_emit("sw_core", (0.7, 1.0, 1.0), 7.0))
    K.flag(uvsphere("sw_halo", 0.55, mat=M.m_rim_glow("sw_halo", (0.2, 0.85, 1.0), 3.0, 1.0, 0.9)))

    def hexbot(bm, i, rnd, arms=3):
        arm = i % arms
        t = rnd.random()
        z = -1.0 + 2.0 * t
        rr = 0.45 + 0.65 * (1 - abs(z)) ** 0.7 + rnd.gauss(0, 0.05)
        a = arm * 2 * math.pi / arms + t * 2 * math.pi * 1.3 + rnd.gauss(0, 0.12)
        p = Vector((math.cos(a) * rr, math.sin(a) * rr, z * 0.95))
        tang = Vector((-math.sin(a), math.cos(a), 0.35)).normalized()
        rot = tang.to_track_quat('Z', 'Y').to_matrix()
        s = rnd.uniform(0.03, 0.065)
        m = Matrix.Translation(p) @ rot.to_4x4()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=s, radius2=s, depth=s * 0.6, matrix=m)
    K.scatter_mesh("sw_bots", 420, hexbot, chrome, seed=5)
    K.scatter_mesh("sw_lights", 140, hexbot, cyan, seed=11)
    for arm in range(3):
        pts = []
        for k in range(41):
            t = k / 40
            z = -1.0 + 2.0 * t
            rr = 0.45 + 0.65 * (1 - abs(z)) ** 0.7
            a = arm * 2 * math.pi / 3 + t * 2 * math.pi * 1.3
            pts.append((math.cos(a) * rr, math.sin(a) * rr, z * 0.95))
        K.flag(K.poly_tube(f"sw_trail{arm}", pts, 0.01, M.mat_emit(f"sw_tr{arm}", (0.3, 0.9, 1.0), 2.5), bev_res=1))


# ----------------------------------------------------------------------------- data & relics
def nav_data_core():
    crystal = M.m_crystal("nav_crys", (0.15, 0.5, 0.95), (0.2, 0.6, 1.0), emit=1.2, trans=0.75, power=2.0)
    steel = M.m_metal("nav_sled", (0.32, 0.34, 0.38), rough=0.25, edge=0.5)
    gold = M.m_metal("nav_gold", (1.0, 0.72, 0.3), rough=0.2)
    line = M.mat_emit("nav_line", (0.4, 0.8, 1.0), 4.0)
    with K.Group("nav", rot=D(0, -30, 24)):
        box("nav_crystal", (0.95, 0.22, 1.5), loc=(0, 0, 0.15), mat=crystal, bev=0.05)
        rnd = random.Random(2)
        for k in range(9):
            w = rnd.uniform(0.3, 0.75)
            box("nav_data", (w, 0.02, 0.025), loc=(rnd.uniform(-0.38 + w / 2, 0.38 - w / 2), 0, -0.4 + k * 0.13), mat=line, bev=0)
        box("nav_sled", (1.12, 0.34, 0.5), loc=(0, 0, -0.75), mat=steel, bev=0.03)
        for sx in (-1, 1):
            box("nav_rail", (0.08, 0.32, 1.3), loc=(sx * 0.54, 0, 0.1), mat=steel, bev=0.02)
        for k in range(8):
            box("nav_pin", (0.07, 0.36, 0.14), loc=(-0.42 + k * 0.12, 0, -1.04), mat=gold, bev=0.01)
        uvsphere("nav_led", 0.045, loc=(0.38, -0.18, -0.62), mat=M.mat_emit("nav_led", (1.0, 0.3, 0.2), 6.0), segs=12, rings=6)
        uvsphere("nav_led2", 0.045, loc=(0.24, -0.18, -0.62), mat=M.mat_emit("nav_led2", (0.3, 1.0, 0.5), 6.0), segs=12, rings=6)
        box("nav_lock", (0.22, 0.04, 0.16), loc=(-0.25, -0.17, -0.65), mat=M.m_metal("nav_lockm", (0.1, 0.1, 0.12), rough=0.3), bev=0.01)


def precursor_cipher():
    stone = M.m_rock("cipher_stone", (0.05, 0.09, 0.1), (0.14, 0.22, 0.24), vein=(0.4, 0.75, 0.8), vein_scale=1.2,
                     vein_width=0.025, vein_metal=1.0, vein_rough=0.2, rough=0.55, bump=0.5)
    glow = M.mat_emit("cipher_glow", (0.2, 0.95, 1.0), 5.0)
    line = M.mat_emit("cipher_line", (0.15, 0.8, 1.0), 3.0)
    with K.Group("cipher_grp", rot=D(48, 0, 26)):
        tab = K.poly_prism("cipher", K.ngon(6, 1.0, math.pi / 6, sy=0.85), 0.28, stone, bev=0.05, seg=3)
        for i, (loc, rot) in enumerate((((0.92, -0.45, 0.15), (20, 30, 15)), ((-0.85, 0.55, 0.2), (-25, 10, 40)))):
            K.boolean(tab, box(f"chip{i}", (0.35, 0.35, 0.35), loc=loc, rot=D(*rot)))
        rnd = random.Random(17)
        stars = [Vector((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.5, 0.5), 0.145)) for _ in range(13)]
        for p in stars:
            r = rnd.uniform(0.025, 0.05)
            cyl("star", r, 0.02, loc=tuple(p), mat=glow, segs=12)
        order = sorted(range(len(stars)), key=lambda i: stars[i].x)
        for a, b in zip(order, order[1:]):
            if (stars[a] - stars[b]).length < 0.6:
                K.poly_tube("chart", [tuple(stars[a]), tuple(stars[b])], 0.008, line, bev_res=1)
        K.torus("cipher_groove", 0.82, 0.012, line, segs=6, ring=6, loc=(0, 0, 0.142), rot=D(0, 0, 30)).scale = (1, 0.85, 1)
        gem = K.dprism("cipher_gem", 0.09, 0.08, 0.1, sides=6, mat=M.m_crystal("cipher_gem", (0.2, 0.85, 1.0), (0.2, 0.9, 1.0), emit=2.0))
        gem.location = (0.0, -0.66, 0.16)


def xeno_relic():
    bnb = NB("relic_bronze")
    co = bnb.coord('Object')
    cav = bnb.ramp(bnb.ao(0.15), [(0.5, (1, 1, 1)), (0.85, (0, 0, 0))])
    cav = bnb.math('MULTIPLY', cav, bnb.ramp(bnb.noise(co, scale=6, detail=6), [(0.35, (0.2, 0.2, 0.2)), (0.6, (1, 1, 1))]))
    bronze = bnb.mix(bnb.noise(co, scale=10, detail=8), (0.45, 0.28, 0.1), (0.75, 0.5, 0.22))
    col = bnb.mix(cav, bronze, (0.12, 0.42, 0.34))
    bronze_m = bnb.done(bnb.bsdf(Base_Color=col, Metallic=bnb.math('SUBTRACT', 1, cav), Roughness=bnb.math('ADD', bnb.math('MULTIPLY', cav, 0.5), 0.3),
                                 Normal=bnb.bump(bnb.noise(co, scale=30, detail=8), 0.35, 0.02)))
    dark = M.m_metal("relic_dark", (0.08, 0.07, 0.06), rough=0.5)
    glow = M.mat_emit("relic_glow", (1.0, 0.6, 0.12), 5.0)
    with K.Group("relic", rot=D(62, 0, 28)):
        housing = box("housing", (1.9, 1.5, 0.35), loc=(0, 0, -0.2), mat=bronze_m, bev=0.06)
        K.boolean(housing, box("break", (0.8, 0.8, 0.8), loc=(0.95, 0.7, 0.0), rot=D(15, 20, 35)))
        box("back", (1.75, 1.35, 0.1), loc=(0, 0, -0.02), mat=dark, bev=0.01)
        gears = [((-0.35, 0.05), 0.55, 0.45, 18), ((0.42, -0.22), 0.38, 0.31, 13), ((0.38, 0.45), 0.26, 0.2, 10),
                 ((-0.55, -0.5), 0.24, 0.19, 9), ((0.75, -0.55), 0.17, 0.13, 8)]
        for i, ((x, y), ro, ri, t) in enumerate(gears):
            K.gear(f"gear{i}", ro, ri, t, 0.08, hole=ro * 0.18, mat=bronze_m, loc=(x, y, 0.08 + i * 0.012),
                   rot=(0, 0, i * 0.4))
            for k in range(4):
                a = k * math.pi / 2 + i
                box("spoke", (ro * 0.7, 0.05, 0.03), loc=(x + math.cos(a) * ro * 0.38, y + math.sin(a) * ro * 0.38, 0.13 + i * 0.012),
                    rot=(0, 0, a), mat=bronze_m, bev=0.005)
            cyl("axle", ro * 0.12, 0.1, loc=(x, y, 0.16 + i * 0.012), mat=dark, segs=16)
        uvsphere("relic_core", 0.13, loc=(-0.35, 0.05, 0.2), mat=glow)
        K.torus("relic_dial", 0.32, 0.015, glow, segs=64, ring=6, loc=(-0.35, 0.05, 0.14))
        for k in range(24):
            a = k * 2 * math.pi / 24
            box("tick", (0.06, 0.012, 0.01), loc=(-0.35 + math.cos(a) * 0.62, 0.05 + math.sin(a) * 0.62, 0.0),
                rot=(0, 0, a), mat=glow if k % 6 == 0 else bronze_m, bev=0)
        tube("relic_pipe", [(-0.95, 0.6, -0.1), (-1.1, 0.3, 0.05), (-1.05, -0.2, 0.1)], 0.05, bronze_m)


def _ship_outline():
    """Top-down capital ship outline (XY), nose +Y."""
    return [(0, 1.0), (0.12, 0.7), (0.16, 0.3), (0.45, 0.05), (0.55, -0.35), (0.3, -0.45), (0.2, -0.75), (0.08, -0.82),
            (-0.08, -0.82), (-0.2, -0.75), (-0.3, -0.45), (-0.55, -0.35), (-0.45, 0.05), (-0.16, 0.3), (-0.12, 0.7)]


def _ship_lines(z, mat, scale=1.0, loc=(0, 0, 0)):
    o = [(x * scale + loc[0], y * scale + loc[1], z) for x, y in _ship_outline()]
    K.poly_tube("bp_hull", o + [o[0]], 0.012, mat, bev_res=1)
    inner = [(0, 0.6), (0.08, 0.2), (0.25, -0.2), (0.12, -0.55), (-0.12, -0.55), (-0.25, -0.2), (-0.08, 0.2), (0, 0.6)]
    K.poly_tube("bp_inner", [(x * scale + loc[0], y * scale + loc[1], z) for x, y in inner], 0.008, mat, bev_res=1)
    for y in (0.3, 0.0, -0.3):
        K.poly_tube("bp_rib", [(-0.3 * scale + loc[0], y * scale + loc[1], z), (0.3 * scale + loc[0], y * scale + loc[1], z)], 0.006, mat, bev_res=1)


def boss_blueprint():
    frame = M.m_metal("bp_frame", (0.12, 0.12, 0.14), rough=0.3, edge=0.5)
    gold = M.m_metal("bp_gold", (1.0, 0.75, 0.3), rough=0.18)
    holo = M.m_holo("bp_holo", (1.0, 0.75, 0.2), strength=2.0, grid=12.0, alpha=0.25)
    line = M.mat_emit("bp_line", (1.0, 0.85, 0.4), 5.0)
    with K.Group("bp", rot=D(58, 0, 20)):
        W, H = 1.5, 1.9
        for sx in (-1, 1):
            box("bp_side", (0.12, H + 0.12, 0.1), loc=(sx * W / 2, 0, 0), mat=frame, bev=0.02)
        for sy in (-1, 1):
            box("bp_end", (W, 0.12, 0.1), loc=(0, sy * H / 2, 0), mat=frame, bev=0.02)
        for sx in (-1, 1):
            for sy in (-1, 1):
                K.poly_prism("bp_corner", [(0, 0), (0.3 * sx, 0), (0, 0.3 * sy)], 0.12, gold, bev=0.01,
                             loc=(sx * (W / 2 + 0.04), sy * (H / 2 + 0.04), 0.01), rot=(0, 0, math.pi if sx * sy < 0 else 0))
        sheet = box("bp_sheet", (W - 0.1, H - 0.1, 0.005), mat=holo, bev=0)
        _ship_lines(0.02, line, 0.75, (0, 0.05, 0))
        box("bp_txt", (0.4, 0.025, 0.004), loc=(-0.38, -0.78, 0.02), mat=line, bev=0)
        for k in range(3):
            box("bp_bar", (0.35 - k * 0.08, 0.025, 0.004), loc=(0.35, -0.72 - k * 0.06, 0.02), mat=line, bev=0)
        box("bp_handle", (0.5, 0.14, 0.12), loc=(0, -H / 2 - 0.12, 0), mat=gold, bev=0.03)


def _holo_ship(wire_mat, fill_mat):
    """Capital-ship hologram: wireframe hull (diamond spine, swept wings, twin engines) + faint fill."""
    bm = bmesh.new()
    spine = [(0, 1.0, 0), (0.18, 0.2, 0.0), (0, -0.8, 0), (-0.18, 0.2, 0.0)]
    top = bm.verts.new((0, 0.1, 0.2))
    bot = bm.verts.new((0, 0.1, -0.14))
    vs = [bm.verts.new(p) for p in spine]
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((vs[i], vs[j], top))
        bm.faces.new((vs[j], vs[i], bot))
    for sx in (-1, 1):
        w = [bm.verts.new(p) for p in ((sx * 0.12, 0.15, 0), (sx * 0.75, -0.45, -0.02), (sx * 0.7, -0.62, -0.02),
                                       (sx * 0.12, -0.5, 0), (sx * 0.12, -0.15, 0.05))]
        bm.faces.new(w if sx > 0 else list(reversed(w)))
        m = Matrix.Translation((sx * 0.2, -0.72, 0.02)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.09, radius2=0.12, depth=0.3, matrix=m)
        m2 = Matrix.Translation((sx * 0.5, -0.4, 0.06)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
        bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.04, radius2=0.04, depth=0.35, matrix=m2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = K.bpy.data.meshes.new("ob_ship")
    bm.to_mesh(me)
    bm.free()
    ship = K.link(K.bpy.data.objects.new("ob_ship", me))
    me.materials.append(wire_mat)
    wf = ship.modifiers.new("wf", 'WIREFRAME')
    wf.thickness = 0.014
    fill = K.link(K.bpy.data.objects.new("ob_fill", me.copy()))
    fill.data.materials.clear()
    fill.data.materials.append(fill_mat)
    fill.parent = ship
    ship.scale = (1.3, 1.3, 1.3)
    return ship


def omega_blueprint():
    dark = M.m_metal("ob_base", (0.07, 0.08, 0.1), rough=0.3, edge=0.5)
    steel = M.m_metal("ob_steel", (0.6, 0.63, 0.68), rough=0.2)
    cyan = M.mat_emit("ob_cyan", (0.3, 0.95, 1.0), 5.0)
    holo = M.m_holo("ob_fill", (0.2, 0.8, 1.0), strength=1.2, grid=18.0, alpha=0.12)
    cone = M.mat_fakevol("ob_cone", (0.2, 0.8, 1.0), strength=1.5, power=0.8, noise_scale=8.0, noise_amt=0.3, opacity=0.35)
    lathe("ob_puck", [(0, -0.95), (0.85, -0.95), (0.95, -0.85), (0.9, -0.72), (0.55, -0.65), (0, -0.65)], 64, dark, bev=0.01)
    K.torus("ob_ring", 0.72, 0.025, cyan, segs=64, ring=6, loc=(0, 0, -0.68))
    lathe("ob_emitter", [(0, -0.66), (0.22, -0.66), (0.18, -0.58), (0, -0.56)], 32, steel)
    K.flag(cyl("ob_cone", 0.08, 0.6, loc=(0, 0, -0.3), mat=cone, segs=32, r2=0.8))
    ship = _holo_ship(cyan, holo)
    ship.location = (0, 0, 0.45)
    ship.rotation_euler = D(-15, 0, 70)
    for z, r in ((-0.2, 0.75), (0.85, 0.55)):
        K.flag(K.torus("ob_scan", r, 0.008, cyan, segs=96, ring=6, loc=(0, 0, z)))


BUILDERS = {
    'emergency_sealant': emergency_sealant,
    'patch_gel': patch_gel,
    'nano_repair_kit': nano_repair_kit,
    'cryo_med_pack': cryo_med_pack,
    'aether_regen_pack': aether_regen_pack,
    'sovereign_nanites': sovereign_nanites,
    'omega_repair_swarm': omega_repair_swarm,
    'nav_data_core': nav_data_core,
    'precursor_cipher': precursor_cipher,
    'xeno_relic': xeno_relic,
    'boss_blueprint': boss_blueprint,
    'omega_blueprint': omega_blueprint,
}
