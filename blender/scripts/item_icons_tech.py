"""
item_icons_tech.py - components and munitions (9): focusing lens, quantum processor, fusion coil,
warp gyro regulator, neural lattice cube, rail-slug belt, plasma warhead, antimatter torpedo, drone frame.
"""
import math
import random

from mathutils import Vector

import item_icon_kit as K
import item_icon_mats as M
from prop_kit import box, cyl, lathe, mat_paint, sparks, tube, uvsphere

D = K.deg


def optic_lens():
    glass = M.m_glass("lens_glass", (0.85, 0.98, 1.0), rough=0.0, ior=1.6)
    steel = M.m_metal("lens_mount", (0.5, 0.52, 0.56), rough=0.3, edge=0.5)
    dark = M.m_metal("lens_dark", (0.05, 0.05, 0.06), rough=0.4)
    beam = M.mat_fakevol("lens_beam", (0.15, 0.85, 1.0), strength=3.0, power=2.2, noise_scale=6.0, noise_amt=0.3, opacity=0.55)
    with K.Group("lens", rot=D(0, 0, 72)):
        prof = []
        for k in range(13):
            r = 0.75 * k / 12
            prof.append((r, 0.22 - (r * r) * 0.3))
        prof += [(0.75, -0.05)] + [(0.75 * (12 - k) / 12, -0.22 + ((0.75 * (12 - k) / 12) ** 2) * 0.3) for k in range(13)]
        lens = lathe("lens", list(reversed(prof)), 96, glass)
        lens.rotation_euler = D(0, 90, 0)
        ring = lathe("mount", [(0.72, -0.16), (0.92, -0.16), (0.92, 0.16), (0.72, 0.16), (0.72, 0.1), (0.82, 0.1),
                               (0.82, -0.1), (0.72, -0.1)], 96, steel, sharp=30)
        ring.rotation_euler = D(0, 90, 0)
        for k in range(36):
            a = 2 * math.pi * k / 36
            box("knurl", (0.3, 0.03, 0.04), loc=(0, math.cos(a) * 0.93, math.sin(a) * 0.93), rot=(a, 0, 0), mat=steel, bev=0.004)
        for k in range(3):
            a = 2 * math.pi * k / 3 + 0.5
            cyl("screw", 0.05, 0.2, loc=(0, math.cos(a) * 1.0, math.sin(a) * 1.0), rot=(a - math.pi / 2, 0, 0), mat=dark, segs=12)
        K.torus("iris", 0.55, 0.02, M.mat_emit("lens_ret", (0.2, 0.95, 1.0), 4.0), segs=64, ring=6,
                loc=(0.35, 0, 0), rot=D(0, 90, 0))
        box("ret_h", (0.01, 0.9, 0.015), loc=(0.35, 0, 0), mat=M.mat_emit("lens_ret2", (0.2, 0.95, 1.0), 3.0), bev=0)
        box("ret_v", (0.01, 0.015, 0.9), loc=(0.35, 0, 0), mat=M.mat_emit("lens_ret3", (0.2, 0.95, 1.0), 3.0), bev=0)
        cyl("beam_in", 0.3, 0.6, loc=(0.5, 0, 0), rot=D(0, 90, 0), mat=beam, segs=32)
        cyl("beam_out", 0.3, 0.8, loc=(-0.6, 0, 0), rot=D(0, -90, 0), mat=beam, segs=32, r2=0.015)


def _trace(pts, z, mat):
    return K.poly_tube("trace", [(x, y, z) for x, y in pts], 0.012, mat, bev_res=1)


def micro_processor():
    pcb = M.m_pcb("cpu_pcb", (0.01, 0.12, 0.1))
    gold = M.m_metal("cpu_gold", (1.0, 0.72, 0.3), rough=0.22, grime=0.2)
    steel = M.m_metal("cpu_ihs", (0.7, 0.71, 0.74), rough=0.2, brushed='X', edge=0.3)
    teal = M.mat_emit("cpu_glow", (0.1, 1.0, 0.8), 4.0)
    dark = M.m_plastic("cpu_smd", (0.03, 0.03, 0.035), rough=0.4)
    box("pcb", (1.8, 1.8, 0.1), mat=pcb, bev=0.01)
    box("ihs", (0.95, 0.95, 0.14), loc=(0, 0, 0.12), mat=steel, bev=0.03)
    box("core_win", (0.42, 0.42, 0.03), loc=(0, 0, 0.19), mat=M.m_metal("cpu_win", (0.04, 0.06, 0.07), rough=0.1), bev=0.006)
    for i in range(4):
        for j in range(4):
            box("qbit", (0.06, 0.06, 0.02), loc=(-0.15 + i * 0.1, -0.15 + j * 0.1, 0.205), mat=teal, bev=0.004)
    K.text("cpu_txt", "QX-7", 0.11, M.m_plastic("cpu_ink", (0.15, 0.17, 0.2)), loc=(0, -0.34, 0.192), extrude=0.003)
    rnd = random.Random(4)
    for side in range(4):
        rot = side * math.pi / 2
        c, s = math.cos(rot), math.sin(rot)
        for k in range(9):
            u = -0.64 + k * 0.16
            px, py = 0.92, u
            box("pin", (0.1, 0.06, 0.02), loc=(c * px - s * py, s * px + c * py, 0.06), rot=(0, 0, rot), mat=gold, bev=0.004)
            mid = 0.65 + rnd.uniform(-0.05, 0.08)
            pts = [(0.88, u), (mid, u), (mid - 0.08, u * 0.75), (0.5, u * 0.75)]
            _trace([(c * x - s * y, s * x + c * y) for x, y in pts], 0.055, gold)
        for k in range(3):
            u = rnd.uniform(-0.55, 0.55)
            box("smd", (0.08, 0.05, 0.04), loc=(c * 0.6 - s * u, s * 0.6 + c * u, 0.07), rot=(0, 0, rot), mat=dark, bev=0.005)


def fusion_coil():
    iron = M.m_metal("fc_core", (0.12, 0.12, 0.13), rough=0.35)
    copper = M.m_metal("fc_cu", (0.95, 0.45, 0.2), rough=0.24, coat=0.6)
    steel = M.m_metal("fc_clamp", (0.55, 0.56, 0.6), rough=0.25)
    glow = M.mat_emit("fc_plasma", (1.0, 0.55, 0.1), 5.0)
    with K.Group("coil", rot=D(62, 0, 28)):
        K.torus("fc_core", 0.75, 0.22, iron, segs=96, ring=24)
        for q in range(4):
            K.toroid_winding(f"wind{q}", 0.75, 0.235, 16, 0.028, copper, arc=70, start=q * 90 + 10)
        for q in range(4):
            a = math.radians(q * 90 + 85)
            box("clamp", (0.14, 0.62, 0.62), loc=(math.cos(a) * 0.75, math.sin(a) * 0.75, 0), rot=(0, 0, a), mat=steel, bev=0.03)
            cyl("bolt", 0.04, 0.68, loc=(math.cos(a) * 0.75, math.sin(a) * 0.75, 0.0), rot=(0, 0, a), mat=steel, segs=12)
        K.torus("fc_plasma", 0.75, 0.05, glow, segs=96, ring=12, loc=(0, 0, 0))
        K.flag(K.torus("fc_haze", 0.4, 0.1, M.m_rim_glow("fc_haze", (1.0, 0.5, 0.1), 3.0, 1.0, 0.8), segs=64, ring=16))
        uvsphere("fc_center", 0.16, mat=M.mat_emit("fc_center", (1.0, 0.75, 0.35), 6.0))
        for k in range(3):
            a = k * 2 * math.pi / 3 + 0.4
            tube("fc_arc", [(math.cos(a) * 0.15, math.sin(a) * 0.15, 0), (math.cos(a + 0.2) * 0.35, math.sin(a + 0.2) * 0.35, 0.05),
                            (math.cos(a + 0.1) * 0.52, math.sin(a + 0.1) * 0.52, 0)], 0.012, glow)
        tube("fc_lead1", [(1.0, 0.05, 0), (1.25, 0.1, 0.0), (1.4, 0.3, -0.2)], 0.04, copper)
        tube("fc_lead2", [(1.0, -0.1, 0), (1.25, -0.15, 0.0), (1.4, -0.35, -0.2)], 0.04, copper)


def warp_regulator():
    steel = M.m_metal("wr_ring", (0.62, 0.64, 0.7), rough=0.2, edge=0.3)
    indigo = mat_paint("wr_paint", (0.18, 0.15, 0.6), wear=0.5, metallic_paint=0.5)
    dark = M.m_metal("wr_dark", (0.06, 0.06, 0.08), rough=0.3)
    glow = M.mat_emit("wr_glow", (0.5, 0.5, 1.0), 4.0)
    uvsphere("wr_core", 0.26, mat=M.mat_emit("wr_core", (0.75, 0.75, 1.0), 6.0))
    K.flag(uvsphere("wr_halo", 0.42, mat=M.m_rim_glow("wr_halo", (0.45, 0.4, 1.0), 3.0, 1.2, 0.9)))
    rings = [(0.55, 0.045, D(90, 0, 20), indigo), (0.75, 0.05, D(30, 60, 0), steel), (0.95, 0.055, D(-20, -10, 70), indigo)]
    for i, (r, t, rot, m) in enumerate(rings):
        K.torus(f"gim{i}", r, t, m, segs=96, ring=12, rot=rot)
        K.torus(f"gimglow{i}", r, t * 0.45, glow, segs=96, ring=8, rot=rot).scale = (1.0, 1.0, 1.9)
    cyl("wr_axle", 0.03, 2.1, mat=steel, segs=12)
    lathe("wr_base", [(0, -1.2), (0.55, -1.2), (0.6, -1.12), (0.42, -1.0), (0.2, -0.95), (0.12, -0.85), (0, -0.85)], 64, dark, bev=0.01)
    K.torus("wr_baseglow", 0.5, 0.02, glow, segs=64, ring=6, loc=(0, 0, -1.08))
    for sx in (-1, 1):
        tube("wr_pipe", [(sx * 0.5, 0, -1.05), (sx * 1.05, 0, -0.9), (sx * 1.15, 0, -0.3), (sx * 1.0, 0, 0)], 0.06, steel)
        cyl("wr_valve", 0.1, 0.12, loc=(sx * 1.14, 0, -0.55), mat=indigo, segs=16)


def neural_matrix():
    glass = M.mat_glass_thin("nm_glass", tint=(0.9, 0.8, 1.0), reflect=0.85, tint_amt=0.12)
    chrome = M.m_metal("nm_frame", (0.72, 0.72, 0.78), rough=0.18)
    node = M.mat_emit("nm_node", (0.9, 0.5, 1.0), 6.0)
    line = M.mat_emit("nm_line", (0.6, 0.3, 1.0), 3.0)
    h = 0.85
    for z in (-0.6, -0.2, 0.2, 0.6):
        box("nm_plate", (1.6, 1.6, 0.04), loc=(0, 0, z), mat=glass, bev=0.01)
    for a in (-h, h):
        for b in (-h, h):
            box("edge", (0.1, 0.1, 1.8), loc=(a, b, 0), mat=chrome, bev=0.015)
            box("edge", (1.8, 0.1, 0.1), loc=(0, a, b), mat=chrome, bev=0.015)
            box("edge", (0.1, 1.8, 0.1), loc=(a, 0, b), mat=chrome, bev=0.015)
    for a in (-h, h):
        for b in (-h, h):
            for c in (-h, h):
                box("corner", (0.2, 0.2, 0.2), loc=(a, b, c), mat=chrome, bev=0.03)
    rnd = random.Random(21)
    nodes = []
    for z in (-0.6, -0.2, 0.2, 0.6):
        for _ in range(6):
            p = Vector((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), z + 0.03))
            nodes.append(p)
            uvsphere("node", 0.045, loc=tuple(p), mat=node, segs=12, rings=8)
    for i, p in enumerate(nodes):
        for q in nodes[i + 1:]:
            if 0.2 < abs(p.z - q.z) < 0.5 and (p - q).length < 0.75:
                K.poly_tube("syn", [tuple(p), tuple(q)], 0.008, line, bev_res=1)
    uvsphere("nm_core", 0.14, loc=(0, 0, 0), mat=M.mat_emit("nm_core", (1.0, 0.7, 1.0), 6.0))


def railgun_slug_pack():
    tung = M.m_metal("slug_core", (0.55, 0.56, 0.6), rough=0.3, edge=0.6, grime=0.3)
    cu = M.m_metal("slug_band", (0.95, 0.5, 0.22), rough=0.25)
    sabot = mat_paint("slug_sabot", (0.95, 0.42, 0.06), wear=0.5)
    link_m = M.m_metal("slug_link", (0.4, 0.4, 0.43), rough=0.3)
    prof = [(0, -0.7), (0.15, -0.7), (0.16, -0.6), (0.16, 0.25), (0.12, 0.45), (0.06, 0.62), (0, 0.72)]
    n = 6
    for i in range(n):
        t = (i - (n - 1) / 2) / ((n - 1) / 2)
        a = t * 0.55
        x, y = math.sin(a) * 1.4, -math.cos(a) * 1.4 + 1.4
        with K.Group(f"slug{i}", loc=(x, y, 0), rot=(0, 0, a)):
            lathe("slug", prof, 32, tung, bev=0.005)
            lathe("band", [(0.17, -0.45), (0.17, -0.35)], 32, cu)
            lathe("band2", [(0.17, -0.1), (0.17, 0.0)], 32, cu)
            lathe("sabot", [(0.0, -0.75), (0.19, -0.75), (0.19, -0.55), (0.0, -0.55)], 32, sabot, bev=0.008)
            box("clip", (0.42, 0.1, 0.16), loc=(0, 0, -0.2), mat=link_m, bev=0.015)
        if i < n - 1:
            t2 = (i + 0.5 - (n - 1) / 2) / ((n - 1) / 2)
            a2 = t2 * 0.55
            box("link", (0.18, 0.08, 0.1), loc=(math.sin(a2) * 1.4, -math.cos(a2) * 1.4 + 1.4, -0.2), rot=(0, 0, a2),
                mat=link_m, bev=0.01)


def plasma_warhead():
    shell = mat_paint("wh_shell", (0.2, 0.21, 0.24), wear=0.6, panel=0.4, panel_scale=3.0)
    haz = M.mat_hazard("wh_haz", c1=(0.95, 0.25, 0.35), c2=(0.03, 0.03, 0.035), scale=8.0)
    glow = M.mat_emit("wh_glow", (1.0, 0.3, 0.45), 4.5)
    steel = M.m_metal("wh_steel", (0.6, 0.6, 0.64), rough=0.25)
    with K.Group("warhead", rot=D(0, 52, 28)):
        prof = [(0, -0.9), (0.55, -0.9), (0.6, -0.82), (0.6, 0.0), (0.56, 0.3), (0.45, 0.6), (0.3, 0.85), (0.14, 1.0), (0, 1.05)]
        lathe("wh_body", prof, 64, shell, bev=0.005)
        lathe("wh_band", [(0.605, -0.55), (0.605, -0.3)], 64, haz)
        for z, r in ((0.15, 0.585), (0.42, 0.51)):
            K.torus("wh_win", r, 0.035, glow, segs=64, ring=8, loc=(0, 0, z))
        for k in range(6):
            a = k * math.pi / 3
            box("wh_port", (0.1, 0.04, 0.22), loc=(math.cos(a) * 0.59, math.sin(a) * 0.59, -0.12), rot=(0, 0, a + math.pi / 2), mat=glow, bev=0.01)
        uvsphere("wh_tip", 0.07, loc=(0, 0, 1.05), mat=glow, segs=16, rings=8)
        lathe("wh_flange", [(0, -1.08), (0.5, -1.08), (0.58, -0.95), (0, -0.95)], 64, steel, bev=0.01)
        for k in range(8):
            a = k * math.pi / 4
            cyl("wh_bolt", 0.035, 0.05, loc=(math.cos(a) * 0.5, math.sin(a) * 0.5, -0.95), mat=steel, segs=8)
        for k in range(4):
            a = k * math.pi / 2 + math.pi / 4
            K.poly_prism("wh_fin", [(0, -0.25), (0.28, -0.4), (0.28, -0.2), (0, 0.1)], 0.04, shell, bev=0.008,
                         loc=(math.cos(a) * 0.58, math.sin(a) * 0.58, -0.45), rot=(math.pi / 2, 0, a))


def antimatter_torpedo():
    hull = mat_paint("tp_hull", (0.72, 0.74, 0.78), wear=0.5, panel=0.5, panel_scale=4.0)
    red = mat_paint("tp_red", (0.75, 0.05, 0.1), wear=0.4)
    dark = M.m_metal("tp_dark", (0.06, 0.06, 0.07), rough=0.3)
    glow = M.mat_emit("tp_glow", (1.0, 0.15, 0.3), 5.0)
    with K.Group("torpedo", rot=D(0, 50, 30)):
        prof = [(0, -1.45), (0.18, -1.45), (0.25, -1.3), (0.25, 0.9), (0.2, 1.2), (0.1, 1.4), (0, 1.45)]
        lathe("tp_body", prof, 48, hull, bev=0.004)
        lathe("tp_nose", [(0.2, 1.2), (0.1, 1.4), (0, 1.46)], 48, red)
        for z in (0.55, 0.75, 0.95):
            K.torus("tp_ring", 0.25, 0.03, glow, segs=48, ring=8, loc=(0, 0, z))
        lathe("tp_band", [(0.255, -0.2), (0.255, 0.1)], 48, red)
        for k in range(4):
            a = k * math.pi / 2 + math.pi / 4
            K.poly_prism("tp_fin", [(0, -0.45), (0.38, -0.6), (0.38, -0.35), (0, 0.05)], 0.035, red, bev=0.006,
                         loc=(math.cos(a) * 0.24, math.sin(a) * 0.24, -0.85), rot=(math.pi / 2, 0, a))
        lathe("tp_nozzle", [(0.12, -1.45), (0.2, -1.62), (0.17, -1.62), (0.1, -1.47)], 48, dark)
        K.flag(cyl("tp_exhaust", 0.15, 0.6, loc=(0, 0, -1.9), mat=M.mat_fakevol("tp_ex", (1.0, 0.3, 0.4), strength=4.0,
                                                                                   power=1.2, opacity=0.9), segs=24, r2=0.02))
        cyl("tp_glowcap", 0.11, 0.01, loc=(0, 0, -1.6), mat=M.mat_emit("tp_core", (1.0, 0.7, 0.8), 8.0), segs=24)


def drone_chassis():
    """Quad drone, tilted toward camera; compact arms and big ducted rotors so it reads at 28px."""
    paint = mat_paint("dr_paint", (0.08, 0.62, 0.38), wear=0.5, panel=0.5, panel_scale=3.0)
    dark = M.m_metal("dr_dark", (0.06, 0.065, 0.07), rough=0.35)
    steel = M.m_metal("dr_steel", (0.6, 0.62, 0.65), rough=0.25)
    glow = M.mat_emit("dr_glow", (0.25, 1.0, 0.6), 5.0)
    blur = M.m_rim_glow("dr_blur", (0.55, 1.0, 0.75), 0.8, 0.2, 0.18)
    tilt = Vector((0, 0, 1)).rotation_difference((Vector((0, 0, 1)) + K.VIEW).normalized()).to_euler()
    with K.Group("drone", rot=tuple(tilt)):
        lathe("dr_body", [(0, -0.3), (0.52, -0.3), (0.62, -0.15), (0.62, 0.08), (0.48, 0.26), (0, 0.33)], 48, paint, bev=0.01)
        K.torus("dr_belt", 0.62, 0.04, dark, segs=64, ring=8)
        lathe("dr_dome", [(0, 0.3), (0.26, 0.3), (0.2, 0.42), (0, 0.46)], 32, dark)
        uvsphere("dr_core", 0.12, loc=(0, 0, 0.42), mat=glow, segs=16, rings=8)
        p = Vector(K.facing(0.6, -0.02))
        uvsphere("dr_sensor", 0.13, loc=tuple(p), mat=dark)
        uvsphere("dr_lens", 0.085, loc=tuple(p * 1.1), mat=glow, segs=16, rings=8)
        for k in range(4):
            a = k * math.pi / 2 + math.pi / 4
            ca, sa = math.cos(a), math.sin(a)
            box("dr_arm", (0.6, 0.18, 0.1), loc=(ca * 0.78, sa * 0.78, 0.02), rot=(0, 0, a), mat=dark, bev=0.02)
            cx, cy = ca * 1.1, sa * 1.1
            lathe("dr_duct", [(0.43, -0.12), (0.48, -0.1), (0.48, 0.1), (0.43, 0.12), (0.4, 0.1), (0.4, -0.1)], 48, paint,
                  loc=(cx, cy, 0.05), sharp=60)
            K.torus("dr_ductglow", 0.48, 0.016, glow, segs=48, ring=6, loc=(cx, cy, -0.07))
            cyl("dr_hub", 0.07, 0.14, loc=(cx, cy, 0.05), mat=steel, segs=16)
            K.flag(cyl("dr_blur", 0.38, 0.01, loc=(cx, cy, 0.07), mat=blur, segs=40))
            for b in range(3):
                ba = b * 2 * math.pi / 3 + k
                box("dr_blade", (0.36, 0.08, 0.014), loc=(cx + math.cos(ba) * 0.2, cy + math.sin(ba) * 0.2, 0.07),
                    rot=(0.35, 0, ba), mat=dark, bev=0.003)
            tube("dr_leg", [(ca * 0.4, sa * 0.4, -0.25), (ca * 0.55, sa * 0.55, -0.5), (ca * 0.66, sa * 0.66, -0.55)], 0.03, steel)


BUILDERS = {
    'optic_lens': optic_lens,
    'micro_processor': micro_processor,
    'fusion_coil': fusion_coil,
    'warp_regulator': warp_regulator,
    'neural_matrix': neural_matrix,
    'railgun_slug_pack': railgun_slug_pack,
    'plasma_warhead': plasma_warhead,
    'antimatter_torpedo': antimatter_torpedo,
    'drone_chassis': drone_chassis,
}
