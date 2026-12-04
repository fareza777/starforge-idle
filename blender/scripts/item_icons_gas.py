"""
item_icons_gas.py - gases, harvested exotics and salvage (12 items): pressure cylinder, spherical
tank, ion discharge capsule, plasma bottle, nebula vial, ice shards, hull scrap, photonic cell,
algae jar, antimatter trap, graviton shard, singularity.
"""
import math
import random

from mathutils import Vector

import item_icon_kit as K
import item_icon_mats as M
from prop_kit import box, cyl, lathe, mat_paint, sparks, tube, uvsphere, bevel

D = K.deg
WHITE_PAINT = (0.78, 0.8, 0.83)


def _valve(z, brass, steel, wheel_r=0.26):
    """Cylinder valve head: neck, brass body, side outlet, handwheel with spokes."""
    cyl("neck", 0.11, 0.16, loc=(0, 0, z + 0.08), mat=steel, segs=24)
    box("vbody", (0.2, 0.2, 0.26), loc=(0, 0, z + 0.28), mat=brass, bev=0.02)
    cyl("outlet", 0.055, 0.22, loc=(0.16, 0, z + 0.26), rot=D(0, 90, 0), mat=brass, segs=16)
    cyl("stem", 0.03, 0.18, loc=(0, 0, z + 0.48), mat=steel, segs=12)
    K.torus("wheel", wheel_r, 0.028, steel, segs=48, ring=10, loc=(0, 0, z + 0.56))
    for i in range(4):
        a = math.pi / 2 * i + 0.4
        box(f"spoke{i}", (wheel_r * 2, 0.03, 0.02), loc=(0, 0, z + 0.56), rot=(0, 0, a), mat=steel, bev=0.005)
    cyl("hub", 0.06, 0.06, loc=(0, 0, z + 0.57), mat=steel, segs=16)


def helium3_gas():
    blue = mat_paint("he_paint", (0.04, 0.22, 0.75), wear=0.5, grime=0.5)
    white = mat_paint("he_white", WHITE_PAINT, wear=0.3)
    steel = M.m_metal("he_steel", (0.62, 0.63, 0.66), rough=0.25)
    brass = M.m_metal("he_brass", (0.85, 0.6, 0.25), rough=0.3)
    ink = M.m_plastic("he_ink", (0.9, 0.92, 0.95), rough=0.5)
    with K.Group("he3", rot=D(0, -32, 0)):
        prof = [(0, -1.0), (0.36, -1.0), (0.4, -0.95), (0.4, 0.62), (0.36, 0.8), (0.24, 0.92), (0.12, 0.96), (0, 0.96)]
        lathe("he_body", prof, 64, blue, bev=0.01)
        lathe("he_band", [(0.405, 0.25), (0.405, 0.45)], 64, white)
        lathe("he_shoulder", [(0.37, 0.78), (0.25, 0.9), (0.13, 0.955)], 64, white)
        cyl("he_foot", 0.41, 0.12, loc=(0, 0, -0.98), mat=steel, segs=64)
        _valve(0.92, brass, steel)
        lb = K.label("He-3", 0.2, ink, K.facing(0.41, -0.3), along=True, extrude=0.003)
        lb.rotation_euler = D(0, -90, K.CAM_AZIM + 90)
        cyl("gauge", 0.09, 0.05, loc=(-0.08, -0.16, 1.24), rot=D(90, 0, 0), mat=steel, segs=24)
        cyl("gauge_face", 0.075, 0.01, loc=(-0.08, -0.19, 1.24), rot=D(90, 0, 0),
            mat=M.mat_emit("he_gface", (0.5, 0.8, 1.0), 2.0), segs=24)


def deuterium_gas():
    shell = mat_paint("d2_shell", (0.72, 0.76, 0.8), wear=0.35, panel=0.0)
    steel = M.m_metal("d2_steel", (0.55, 0.57, 0.62), rough=0.28)
    dark = M.m_metal("d2_dark", (0.08, 0.09, 0.1), rough=0.35)
    glow = M.mat_emit("d2_glow", (0.1, 0.85, 1.0), 4.0)
    uvsphere("d2_tank", 0.78, mat=shell)
    K.torus("d2_flange", 0.79, 0.05, steel, segs=96, ring=12)
    K.torus("d2_glowline", 0.8, 0.018, glow, segs=96, ring=8, loc=(0, 0, 0.1))
    K.torus("d2_glowline2", 0.8, 0.018, glow, segs=96, ring=8, loc=(0, 0, -0.1))
    for z in (0.78, -0.78):
        cyl("d2_cap", 0.2, 0.12, loc=(0, 0, z), mat=dark, segs=32)
    cyl("d2_port", 0.08, 0.2, loc=(0, 0, 0.94), mat=steel, segs=24)
    for z in (1.0, -1.0):
        K.torus("d2_ring", 0.62, 0.035, steel, segs=64, ring=10, loc=(0, 0, z * 0.82))
    for i in range(4):
        a = math.pi / 2 * i + math.pi / 4
        pts = [(math.cos(a) * 0.62, math.sin(a) * 0.62, -0.82), (math.cos(a) * 0.9, math.sin(a) * 0.9, 0),
               (math.cos(a) * 0.62, math.sin(a) * 0.62, 0.82)]
        tube(f"d2_strut{i}", pts, 0.035, steel)
        box(f"d2_clamp{i}", (0.12, 0.08, 0.12), loc=(math.cos(a) * 0.86, math.sin(a) * 0.86, 0), rot=(0, 0, a), mat=dark, bev=0.01)
    p = Vector(K.facing(0.775, 0.32))
    win = cyl("d2_win", 0.16, 0.04, loc=tuple(p), mat=M.mat_emit("d2_wincore", (0.2, 0.9, 1.0), 3.0), segs=32)
    win.rotation_euler = p.to_track_quat('Z', 'Y').to_euler()
    rim = K.torus("d2_winrim", 0.17, 0.025, steel, segs=48, ring=8, loc=tuple(p * 1.01))
    rim.rotation_euler = win.rotation_euler
    K.label("D2", 0.22, M.m_plastic("d2_ink", (0.03, 0.25, 0.4)), K.facing(0.79, -0.32))


def xenon_ion_gas():
    glass = M.mat_glass_thin("xe_glass", tint=(0.75, 0.8, 1.0), reflect=0.9, tint_amt=0.1)
    gas = M.mat_fakevol("xe_gas", (0.22, 0.28, 1.0), strength=6.0, power=0.7, noise_scale=4.0, noise_amt=0.5, opacity=1.0)
    steel = M.m_metal("xe_steel", (0.6, 0.62, 0.68), rough=0.22)
    dark = M.m_metal("xe_dark", (0.07, 0.075, 0.09), rough=0.35)
    accent = mat_paint("xe_paint", (0.25, 0.22, 0.7), wear=0.4)
    with K.Group("xenon", rot=D(0, 62, 18)):
        prof = [(0, -0.85), (0.22, -0.82), (0.3, -0.7), (0.3, 0.7), (0.22, 0.82), (0, 0.85)]
        lathe("xe_glass", prof, 48, glass)
        lathe("xe_gas", [(0, -0.72), (0.2, -0.7), (0.26, -0.55), (0.26, 0.55), (0.2, 0.7), (0, 0.72)], 32, gas)
        cyl("xe_fil", 0.02, 1.3, mat=M.mat_emit("xe_fil", (0.75, 0.8, 1.0), 6.0), segs=8)
        for z in (-0.9, 0.9):
            cyl("xe_cap", 0.36, 0.26, loc=(0, 0, z), mat=accent, segs=48, bev=0.02)
            cyl("xe_capring", 0.38, 0.05, loc=(0, 0, z * 0.86), mat=steel, segs=48)
            cyl("xe_pin", 0.06, 0.18, loc=(0, 0, z * 1.18), mat=steel, segs=16)
        cyl("xe_valve", 0.08, 0.12, loc=(0, 0, 1.33), mat=dark, segs=16)
        for i in range(5):
            a = 2 * math.pi * i / 5 + 0.3
            cyl(f"xe_bar{i}", 0.025, 1.6, loc=(math.cos(a) * 0.34, math.sin(a) * 0.34, 0), mat=steel, segs=10)
        for z in (-0.35, 0.35):
            K.torus("xe_coil", 0.345, 0.03, M.m_metal("xe_cu", (0.9, 0.45, 0.22), rough=0.3), segs=64, ring=8, loc=(0, 0, z))


def _filament(rnd, start, end, steps=7, jitter=0.08):
    pts = []
    s, e = Vector(start), Vector(end)
    for i in range(steps + 1):
        t = i / steps
        p = s.lerp(e, t)
        if 0 < i < steps:
            p += Vector((rnd.gauss(0, jitter), rnd.gauss(0, jitter), rnd.gauss(0, jitter)))
        pts.append(tuple(p))
    return pts


def plasma_isotope():
    glass = M.mat_glass_thin("pl_glass", tint=(1.0, 0.8, 0.95), reflect=0.95, tint_amt=0.08)
    fil = M.mat_emit("pl_fil", (1.0, 0.35, 0.75), 5.0)
    haze = M.mat_fakevol("pl_haze", (0.9, 0.2, 0.6), strength=2.0, power=1.2, noise_scale=3.0, opacity=0.6)
    dark = M.m_metal("pl_dark", (0.06, 0.06, 0.075), rough=0.3)
    steel = M.m_metal("pl_steel", (0.6, 0.6, 0.65), rough=0.22)
    copper = M.m_metal("pl_cu", (0.92, 0.42, 0.2), rough=0.3)
    uvsphere("pl_glass", 0.78, mat=glass)
    uvsphere("pl_haze", 0.6, mat=haze)
    uvsphere("pl_core", 0.13, mat=M.mat_emit("pl_core", (1.0, 0.7, 0.9), 6.0))
    rnd = random.Random(7)
    for i in range(11):
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.6, 0.6))).normalized()
        tube(f"pl_f{i}", _filament(rnd, (0, 0, 0), d * 0.74, 8, 0.06), 0.012, fil, taper=[1.0] * 8 + [0.4])
    for z, sgn in ((0.78, 1), (-0.78, -1)):
        lathe("pl_cap", [(0.0, z), (0.42, z), (0.5, z + 0.1 * sgn), (0.5, z + 0.32 * sgn), (0.0, z + 0.32 * sgn)], 48, dark, bev=0.01)
        for k in range(4):
            K.torus("pl_wind", 0.51, 0.028, copper, segs=64, ring=8, loc=(0, 0, z + (0.14 + k * 0.055) * sgn))
        K.torus("pl_lip", 0.43, 0.03, steel, segs=64, ring=8, loc=(0, 0, z + 0.02 * sgn))
    cyl("pl_post", 0.06, 0.3, loc=(0, 0, 1.22), mat=steel, segs=16)


def nebula_aether_gas():
    glass = M.mat_glass_thin("neb_glass", tint=(0.9, 0.9, 1.0), reflect=0.7, tint_amt=0.02)
    vol = M.m_volume("neb_vol", (0.35, 0.1, 0.9), density=14.0, emit=9.0, scale=2.2, contrast=0.55,
                     emit_color=(0.45, 0.12, 1.0))
    vol2 = M.m_volume("neb_vol2", (1.0, 0.2, 0.55), density=12.0, emit=10.0, scale=3.5, contrast=0.62,
                      emit_color=(1.0, 0.2, 0.55))
    silver = M.m_metal("neb_silver", (0.8, 0.8, 0.85), rough=0.18)
    dark = M.m_metal("neb_dark", (0.07, 0.05, 0.1), rough=0.3)
    prof = [(0, -0.95), (0.35, -0.92), (0.62, -0.7), (0.72, -0.35), (0.66, 0.05), (0.42, 0.38), (0.2, 0.6),
            (0.17, 0.85), (0, 0.85)]
    lathe("neb_glass", prof, 64, glass)
    inner = [(0, -0.88), (0.33, -0.85), (0.57, -0.66), (0.66, -0.35), (0.6, 0.03), (0.38, 0.34), (0.17, 0.55), (0, 0.6)]
    lathe("neb_in", inner, 48, vol)
    lathe("neb_in2", [(r * 0.7, z * 0.7 - 0.12) for r, z in inner], 32, vol2)
    K.flag(sparks("neb_stars", 40, (0, 0, -0.3), 0.3, 0.018, M.mat_emit("neb_star", (1.0, 0.95, 1.0), 8.0), seed=3))
    lathe("neb_cap", [(0, 0.8), (0.24, 0.8), (0.26, 0.86), (0.24, 1.0), (0.28, 1.05), (0.28, 1.15), (0.16, 1.25), (0, 1.28)],
          48, silver, bev=0.005)
    K.torus("neb_capring", 0.26, 0.02, dark, segs=48, ring=8, loc=(0, 0, 0.93))
    uvsphere("neb_gem", 0.07, loc=(0, 0, 1.3), mat=M.mat_emit("neb_gem", (0.8, 0.4, 1.0), 4.0))
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.5
        pts = [(math.cos(a) * r * 1.03, math.sin(a) * r * 1.03, z) for r, z in prof[1:7]]
        tube(f"neb_band{i}", pts, 0.022, silver)
    K.torus("neb_belt", 0.73, 0.03, silver, segs=64, ring=8, loc=(0, 0, -0.33))


def cryo_crystal():
    from bake_props import mat_ice
    ice = mat_ice("cryo_ice")
    rnd = random.Random(14)
    spec = [((0, 0, 1), 0.3, 1.6), ((0.55, -0.1, 0.8), 0.22, 1.1), ((-0.5, -0.2, 0.8), 0.24, 1.2),
            ((0.2, 0.5, 0.8), 0.2, 0.95), ((-0.1, -0.6, 0.6), 0.18, 0.8), ((0.75, 0.3, 0.4), 0.15, 0.6),
            ((-0.75, 0.25, 0.4), 0.14, 0.55)]
    for i, (d, r, h) in enumerate(spec):
        c = K.dprism(f"ice{i}", r, h * 0.7, h * 0.45, sides=rnd.choice((4, 5)), mat=ice, seed=i, tip2=0.05)
        d = Vector(d).normalized()
        c.rotation_mode = 'QUATERNION'
        c.rotation_quaternion = d.to_track_quat('Z', 'Y')
        c.location = d * (h * 0.35) + Vector((0, 0, -0.55))
    base = K.facet_rock("cryo_base", 9, 0.75, subdiv=2, amp=0.3, squash=(1.4, 1.1, 0.4), mat=ice)
    base.location = (0, 0, -0.7)
    mist = M.mat_fakevol("cryo_mist", (0.6, 0.9, 1.0), strength=1.2, power=2.5, noise_scale=3.5, opacity=0.5)
    for i, (loc, s) in enumerate((((0.6, -0.3, -0.75), (0.7, 0.4, 0.25)), ((-0.6, -0.2, -0.8), (0.6, 0.35, 0.22)))):
        K.flag(uvsphere(f"mist{i}", 1.0, loc=loc, mat=mist, scale=s, segs=24, rings=12))
    K.flag(sparks("cryo_snow", 30, (0, -0.1, 0.1), 0.7, 0.014, M.mat_emit("snow", (0.85, 0.95, 1.0), 4.0), seed=2))


def _crumpled_panel(name, w, h, seed, mat, nx=28, ny=20, amp=0.09, ragged=0.86):
    """Thin torn hull panel: noise-crumpled grid with ragged (deleted) border cells, solidified."""
    import bmesh
    from mathutils import noise as mn
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=nx, y_segments=ny, size=0.5)
    off = Vector((seed * 1.7, seed * 2.9, 0.3))
    for v in bm.verts:
        x, y = v.co.x * w, v.co.y * h
        p = Vector((x, y, 0)) * 1.8 + off
        z = mn.noise(p) * amp + mn.noise(p * 3.1) * amp * 0.35 + (x * x) * 0.25
        v.co = Vector((x, y, z))
    kill = []
    for f in bm.faces:
        c = f.calc_center_median()
        edge = max(abs(c.x) / (w / 2), abs(c.y) / (h / 2))
        if edge > ragged and rnd.random() < (edge - ragged) * 6 + mn.noise(c * 4 + off) * 0.5:
            kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    obj = K.bm_to_obj(name, bm, [mat])
    sol = obj.modifiers.new("sol", 'SOLIDIFY')
    sol.thickness = 0.04
    return obj


def salvage_scrap():
    """Tangle of torn hull plates, a bent strut, ripped wiring and a cracked console still glowing."""
    hull = mat_paint("scrap_paint", (1.0, 0.32, 0.02), wear=0.5, grime=0.5, panel=0.6, panel_scale=2.5)
    haz = M.mat_hazard("scrap_haz", c1=(0.95, 0.65, 0.03), c2=(0.02, 0.02, 0.025), scale=5.0)
    rust = M.m_rusty_steel("scrap_rust", amount=0.6)
    steel = M.m_metal("scrap_steel", (0.62, 0.62, 0.64), rough=0.34, grime=0.6)
    dark = M.m_metal("scrap_dark", (0.07, 0.07, 0.08), rough=0.4)
    cu = M.m_metal("scrap_cu", (0.95, 0.5, 0.22), rough=0.25)
    screen = M.m_cracked_screen("scrap_screen", (0.15, 0.85, 1.0), 4.5, 3.2)
    p3 = _crumpled_panel("plate3", 1.1, 0.8, 5, rust, ragged=0.88)
    p3.rotation_euler, p3.location = D(12, -10, -30), (-0.35, 0.15, -0.6)
    p2 = _crumpled_panel("plate2", 1.25, 0.7, 3, haz, ragged=0.88)
    p2.rotation_euler, p2.location = D(70, -25, 55), (0.55, 0.25, -0.05)
    with K.Group("console", loc=(-0.55, 0.35, 0.3), rot=D(58, 0, 18)):
        box("con_frame", (0.78, 0.56, 0.1), mat=dark, bev=0.02)
        box("con_screen", (0.66, 0.44, 0.02), loc=(0, 0, 0.05), mat=screen, bev=0.0)
        for sx in (-1, 1):
            cyl("con_knob", 0.035, 0.05, loc=(sx * 0.3, -0.24, 0.05), mat=steel, segs=12)
    plate = _crumpled_panel("plate", 1.6, 1.05, 7, hull, ragged=0.9)
    plate.rotation_euler, plate.location = D(40, 8, 24), (0.1, -0.25, -0.05)
    for i in range(7):
        x = -0.6 + i * 0.2
        rv = cyl(f"rivet{i}", 0.03, 0.08, loc=(x, -0.42, 0.06 + x * x * 0.25), mat=steel, segs=10)
        rv.parent = plate
    strut = K.poly_tube("strut", [(-1.05, -0.55, -0.75), (-0.25, -0.75, -0.45), (0.15, -0.7, -0.2), (0.95, -0.95, 0.15)],
                        0.075, steel, bev_res=0)
    strut.data.bevel_resolution = 0
    for end, rot in (((-1.05, -0.55, -0.75), D(0, 70, -15)), ((0.95, -0.95, 0.15), D(0, 60, -20))):
        box("strut_plate", (0.22, 0.22, 0.04), loc=end, rot=rot, mat=dark, bev=0.01)
    rnd = random.Random(3)
    cols = [(0.85, 0.1, 0.05), (0.05, 0.35, 0.9), (0.95, 0.75, 0.05), (0.1, 0.7, 0.2)]
    tips = []
    for i in range(8):
        a = -0.6 + i * 0.17
        start = Vector((0.55 + math.cos(a) * 0.05, -0.55 + i * 0.03, -0.25))
        mid = start + Vector((0.3 + rnd.uniform(-0.05, 0.1), -0.15 + rnd.uniform(-0.1, 0.1), 0.25))
        end = mid + Vector((rnd.uniform(0.1, 0.3), rnd.uniform(-0.25, 0.1), rnd.uniform(0.1, 0.35)))
        m = cu if i % 3 == 0 else M.m_plastic(f"ins{i}", cols[i % 4], rough=0.4)
        tube(f"wire{i}", [tuple(start), tuple(mid), tuple(end)], 0.022, m)
        tips.append(end)
        tube(f"wire_cu{i}", [tuple(end), tuple(end + Vector((0.04, -0.02, 0.05)))], 0.012, cu)
    spark = M.mat_emit("scrap_spark", (1.0, 0.75, 0.3), 12.0)
    for i, t in enumerate(tips[::3]):
        K.flag(sparks(f"spark{i}", 10, tuple(t + Vector((0.05, -0.03, 0.08))), 0.06, 0.014, spark, seed=i + 4))
    for i, loc in enumerate(((0.3, -0.95, -0.6), (-0.4, -0.95, -0.7))):
        K.poly_prism(f"nut{i}", K.ngon(6, 0.09), 0.06, steel, bev=0.008, loc=loc, rot=D(70, 0, 20 * i))


def solar_cell_charge():
    body = M.m_metal("cell_body", (0.12, 0.12, 0.14), rough=0.3, edge=0.5)
    chrome = M.m_metal("cell_chrome", (0.8, 0.8, 0.83), rough=0.12)
    yellow = mat_paint("cell_yellow", (0.95, 0.65, 0.03), wear=0.4)
    with K.Group("cell", rot=D(0, 55, 25)):
        K.poly_prism("cell_hex", K.ngon(6, 0.5, math.pi / 6), 1.5, body, bev=0.03)
        for z in (-0.82, 0.82):
            K.poly_prism("cell_end", K.ngon(6, 0.54, math.pi / 6), 0.16, yellow, bev=0.02, loc=(0, 0, z))
        cyl("cell_term", 0.17, 0.12, loc=(0, 0, 0.95), mat=chrome, segs=32)
        cyl("cell_term2", 0.1, 0.08, loc=(0, 0, 1.05), mat=chrome, segs=24)
        cyl("cell_neg", 0.25, 0.05, loc=(0, 0, -0.92), mat=chrome, segs=32)
        for k in range(3):
            a = math.pi / 6 + math.pi / 3 * (k * 2) + math.pi / 3
            nrm = Vector((math.cos(a + math.pi / 6), math.sin(a + math.pi / 6), 0))
            d = 0.5 * math.cos(math.pi / 6) + 0.005
            for j in range(5):
                lvl = 1.0 if j < 4 else 0.25
                seg = box(f"bar{k}_{j}", (0.3, 0.02, 0.2), mat=M.mat_emit(f"barm{k}{j}", (1.0, 0.85, 0.2), 4.5 * lvl), bev=0.004)
                seg.location = tuple(nrm * d + Vector((0, 0, -0.52 + j * 0.26)))
                seg.rotation_euler = (0, 0, a + math.pi / 6 + math.pi / 2)


def bio_algae():
    glass = M.mat_glass_thin("alg_glass", tint=(0.85, 1.0, 0.9), reflect=0.9, tint_amt=0.05)
    liquid = M.m_liquid("alg_liq", (0.12, 0.65, 0.12), emit=1.2, glow=(0.3, 1.0, 0.25))
    strand = M.m_plastic("alg_strand", (0.05, 0.3, 0.04), rough=0.5, sss=0.3)
    steel = M.m_metal("alg_steel", (0.6, 0.62, 0.64), rough=0.25)
    green = mat_paint("alg_lid", (0.12, 0.5, 0.18), wear=0.4)
    prof = [(0, -0.9), (0.55, -0.9), (0.62, -0.82), (0.62, 0.55), (0.5, 0.7), (0.42, 0.75), (0.42, 0.85), (0, 0.85)]
    lathe("alg_glass", prof, 64, glass)
    lathe("alg_liq", [(0, -0.86), (0.58, -0.86), (0.585, 0.35), (0, 0.35)], 48, liquid)
    rnd = random.Random(5)
    for i in range(24):
        a, rr = rnd.uniform(0, 6.28), rnd.uniform(0.1, 0.5)
        uvsphere(f"bub{i}", rnd.uniform(0.02, 0.06), loc=(math.cos(a) * rr, math.sin(a) * rr, rnd.uniform(-0.7, 0.3)),
                 mat=glass, segs=12, rings=8)
    for i in range(6):
        a = rnd.uniform(0, 6.28)
        x, y = math.cos(a) * 0.3, math.sin(a) * 0.3
        tube(f"strand{i}", [(x, y, -0.85), (x + rnd.uniform(-0.15, 0.15), y, -0.4), (x * 0.5, y + 0.1, 0.0),
                            (x + rnd.uniform(-0.2, 0.2), y, 0.25)], 0.025, strand, taper=[1.4, 1.0, 0.8, 0.3])
    lathe("alg_lid", [(0, 0.8), (0.48, 0.8), (0.5, 0.85), (0.5, 1.05), (0.44, 1.1), (0, 1.1)], 48, green, bev=0.01)
    for k in range(5):
        K.torus("alg_ridge", 0.505, 0.012, green, segs=48, ring=6, loc=(0, 0, 0.86 + k * 0.045))
    cyl("alg_port", 0.07, 0.2, loc=(0.2, 0, 1.18), mat=steel, segs=16)
    tube("alg_hose", [(0.2, 0, 1.25), (0.35, 0, 1.38), (0.6, -0.1, 1.3), (0.75, -0.15, 1.0)], 0.035,
         M.m_plastic("alg_hose", (0.85, 0.9, 0.85), rough=0.3))
    K.torus("alg_base", 0.58, 0.05, steel, segs=64, ring=8, loc=(0, 0, -0.86))


def antimatter_cell():
    body = M.m_metal("am_body", (0.1, 0.1, 0.11), rough=0.22, edge=0.6)
    chrome = M.m_metal("am_chrome", (0.82, 0.82, 0.85), rough=0.1)
    haz = M.mat_hazard("am_haz", c1=(0.85, 0.05, 0.08), c2=(0.02, 0.02, 0.025), scale=7.0)
    glow = M.mat_emit("am_glow", (1.0, 0.2, 0.3), 4.0)
    glass = M.mat_glass_thin("am_glass", tint=(1.0, 0.85, 0.9), reflect=0.9, tint_amt=0.05)
    with K.Group("am", rot=D(0, 60, 22)):
        lathe("am_end_lo", [(0, -1.0), (0.38, -1.0), (0.45, -0.92), (0.45, -0.45), (0.32, -0.4), (0, -0.4)], 64, body, bev=0.01)
        lathe("am_end_hi", [(0, 0.4), (0.32, 0.4), (0.45, 0.45), (0.45, 0.92), (0.38, 1.0), (0, 1.0)], 64, body, bev=0.01)
        lathe("am_glass", [(0.33, -0.4), (0.33, 0.4)], 64, glass)
        uvsphere("am_core", 0.09, mat=M.mat_emit("am_core", (1.0, 0.85, 0.9), 12.0), segs=16, rings=8)
        K.flag(uvsphere("am_halo", 0.26, mat=M.mat_fakevol("am_halo", (1.0, 0.2, 0.4), strength=5.0, power=1.0, opacity=1.0), segs=24, rings=12))
        rnd = random.Random(3)
        for i in range(6):
            d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()
            tube(f"am_arc{i}", _filament(rnd, (0, 0, 0), d * 0.28, 4, 0.03), 0.006, glow)
        for z in (-0.62, 0.62):
            lathe("am_haz", [(0.455, z - 0.12), (0.455, z + 0.12)], 64, haz)
            K.torus("am_coil", 0.47, 0.05, M.m_metal("am_cu", (0.9, 0.42, 0.2), rough=0.28), segs=64, ring=10, loc=(0, 0, z * 0.85))
        for z in (-0.45, 0.45):
            K.torus("am_seam", 0.4, 0.018, glow, segs=64, ring=6, loc=(0, 0, z))
        for i in range(4):
            a = math.pi / 2 * i + math.pi / 4
            box(f"am_rail{i}", (0.07, 0.07, 0.75), loc=(math.cos(a) * 0.36, math.sin(a) * 0.36, 0), mat=chrome, bev=0.01)
        for z in (-1.08, 1.08):
            cyl("am_term", 0.2, 0.14, loc=(0, 0, z), mat=chrome, segs=32)


def dark_matter_shard():
    shard_m = M.m_edge_glow("dm_shard", (0.012, 0.008, 0.025), (0.6, 0.15, 1.0), strength=3.5, power=4.5)
    main = K.dprism("dm_main", 0.32, 1.1, 0.75, sides=5, mat=shard_m, seed=6, tip2=0.5)
    main.rotation_euler = D(8, 18, 20)
    core = K.flag(K.dprism("dm_core", 0.1, 0.9, 0.3, sides=5, mat=M.mat_emit("dm_core", (0.7, 0.3, 1.0), 3.0), seed=2))
    core.rotation_euler = main.rotation_euler
    rnd = random.Random(11)
    for i in range(9):
        a = i * 0.9
        rr = 0.75 + i * 0.05
        s = K.dprism(f"dm_s{i}", rnd.uniform(0.05, 0.11), rnd.uniform(0.1, 0.25), rnd.uniform(0.08, 0.2), sides=4,
                     mat=shard_m, seed=20 + i)
        s.location = (math.cos(a) * rr, math.sin(a) * rr * 0.6, -0.9 + i * 0.22)
        s.rotation_euler = D(rnd.uniform(0, 180), rnd.uniform(0, 180), 0)
    wisp = M.mat_fakevol("dm_wisp", (0.5, 0.12, 0.95), strength=1.6, power=3.0, noise_scale=2.5, opacity=0.45)
    K.flag(uvsphere("dm_aura", 1.0, mat=wisp, scale=(0.6, 0.6, 1.1), segs=32, rings=16))


def singularity_essence():
    """Black hole: wide, gently tilted accretion disk + lensed halo, sized to fill the frame like compact icons."""
    black = M.NB("void_black")
    void_m = black.done(black.bsdf(Base_Color=(0, 0, 0), Roughness=0.0, Specular_IOR_Level=0.0))
    uvsphere("bh", 0.62, mat=void_m)
    face = K.VIEW.to_track_quat('Z', 'Y').to_euler()
    K.torus("photon", 0.67, 0.016, M.mat_emit("photon", (1.0, 0.85, 0.75), 8.0), segs=128, ring=8, rot=face)
    disk = M.m_disk("acc", (1.0, 0.45, 0.65), (0.6, 0.14, 0.65), strength=6.0, r0=0.7, r1=1.9, alpha=1.0)
    d1 = lathe("disk", [(0.7, 0), (1.9, 0)], 160, disk)
    vh = Vector((K.VIEW.x, K.VIEW.y, 0)).normalized()
    d1.rotation_euler = (Vector((0, 0, 1)) + vh * 0.15).normalized().to_track_quat('Z', 'Y').to_euler()
    d2 = lathe("disk_lens", [(0.66, 0), (1.15, 0)], 128, M.m_disk("acc2", (1.0, 0.55, 0.75), (0.65, 0.18, 0.65), strength=4.0,
                                                                   r0=0.66, r1=1.15, alpha=0.8))
    d2.rotation_euler = face
    d2.location = tuple(-K.VIEW * 0.8)
    K.flag(uvsphere("bh_glow", 1.25, mat=M.m_rim_glow("bh_glow", (0.85, 0.25, 0.6), 1.2, 0.6, 0.35), segs=48, rings=24))
    K.flag(sparks("bh_motes", 40, (0, 0, 0), 1.0, 0.02, M.mat_emit("bh_mote", (1.0, 0.6, 0.85), 6.0), seed=8))


BUILDERS = {
    'helium3_gas': helium3_gas,
    'deuterium_gas': deuterium_gas,
    'xenon_ion_gas': xenon_ion_gas,
    'plasma_isotope': plasma_isotope,
    'nebula_aether_gas': nebula_aether_gas,
    'cryo_crystal': cryo_crystal,
    'salvage_scrap': salvage_scrap,
    'solar_cell_charge': solar_cell_charge,
    'bio_algae': bio_algae,
    'antimatter_cell': antimatter_cell,
    'dark_matter_shard': dark_matter_shard,
    'singularity_essence': singularity_essence,
}
