"""
item_icons_refined.py - refined goods (10): plates, bars, honeycomb panel, armor tiles, conduit,
hull bulkhead, laminate, tiled neutronium plate, starforge ingot, twisted omega alloy.
"""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import item_icon_kit as K
import item_icon_mats as M
from prop_kit import bm_to_obj, box, cyl, mat_paint, sparks, tube, uvsphere, bevel

D = K.deg


def _deform(obj, method, axis, angle, subdiv=4):
    sub = obj.modifiers.new("sub", 'SUBSURF')
    sub.subdivision_type = 'SIMPLE'
    sub.levels = sub.render_levels = subdiv
    m = obj.modifiers.new(method, 'SIMPLE_DEFORM')
    m.deform_method, m.deform_axis, m.angle = method, axis, angle
    return obj


def _stamp(body, size, loc, rot, mat, depth=0.012):
    return K.text("stamp", body, size, mat, loc, rot, extrude=depth)


def _bolt(name, loc, rot, mat, r=0.05):
    K.poly_prism(name, K.ngon(6, r), r * 0.7, mat, bev=0.006, loc=loc, rot=rot)


def ferrite_plate():
    steel = M.m_metal("fe_plate", (0.78, 0.77, 0.76), rough=0.34, brushed='X', edge=0.4, grime=0.35)
    dark = M.m_metal("fe_dark", (0.2, 0.2, 0.22), rough=0.4)
    for i, (z, rz, dx) in enumerate(((-0.24, -6, -0.05), (0.0, 5, 0.06), (0.24, -2, 0.0))):
        p = box(f"plate{i}", (1.7, 1.15, 0.2), mat=steel, bev=0.03)
        p.location, p.rotation_euler = (dx, 0, z), D(0, 0, rz)
        for sx in (-1, 1):
            for sy in (-1, 1):
                h = cyl("hole", 0.07, 0.5, loc=(dx + sx * 0.68, sy * 0.4, z), mat=dark, segs=24)
                h.rotation_euler = (0, 0, 0)
                K.boolean(p, h)
    _stamp("Fe", 0.42, (-0.15, -0.05, 0.345), D(0, 0, -2), steel)
    box("fe_strip", (0.5, 0.12, 0.012), loc=(0.35, -0.38, 0.345), rot=D(0, 0, -2), mat=dark, bev=0.003)


def cobalt_steel_bar():
    blued = M.m_metal("co_bar", (0.35, 0.5, 0.85), rough=0.3, brushed='Y', film=300, film_ior=2.0, edge=0.35, grime=0.35)
    K.ingot("bar0", 0.62, 1.7, 0.38, taper=0.08, mat=blued, loc=(-0.34, 0, 0))
    K.ingot("bar1", 0.62, 1.7, 0.38, taper=0.08, mat=blued, loc=(0.34, 0, 0))
    K.ingot("bar2", 0.62, 1.7, 0.38, taper=0.08, mat=blued, loc=(0, 0, 0.38))
    _stamp("Co", 0.3, (0, -0.2, 0.765), D(0, 0, 90), M.m_metal("co_stamp", (0.12, 0.2, 0.4), rough=0.3))
    for y in (0.35, 0.55):
        box("co_mark", (0.3, 0.025, 0.01), loc=(0, y, 0.762), mat=M.m_metal("co_line", (0.1, 0.15, 0.3), rough=0.4), bev=0.0)


def titanium_alloy():
    carbon = M.m_carbon("ti_carbon", tint=(0.06, 0.065, 0.075))
    ti = M.m_metal("ti_honey", (0.85, 0.87, 0.9), rough=0.3, grime=0.3)
    anod = M.m_metal("ti_anod", (0.45, 0.75, 0.95), rough=0.3, film=250, film_ior=2.2, grime=0.3)
    bm = bmesh.new()
    r = 0.13
    w = r * math.sqrt(3)
    for row in range(-5, 6):
        for col in range(-7, 8):
            x = col * w + (w / 2 if row % 2 else 0)
            y = row * r * 1.5
            if abs(x) > 0.82 or abs(y) > 0.55:
                continue
            lo = [bm.verts.new((x + r * math.cos(math.pi / 6 + k * math.pi / 3), y + r * math.sin(math.pi / 6 + k * math.pi / 3), -0.16)) for k in range(6)]
            hi = [bm.verts.new((v.co.x, v.co.y, 0.16)) for v in lo]
            for k in range(6):
                j = (k + 1) % 6
                bm.faces.new((lo[k], lo[j], hi[j], hi[k]))
    core = bm_to_obj("honeycomb", bm, [ti], smooth=False)
    sol = core.modifiers.new("sol", 'SOLIDIFY')
    sol.thickness = 0.014
    box("skin_bot", (1.8, 1.3, 0.05), loc=(0, 0, -0.19), mat=carbon, bev=0.01)
    box("skin_top", (1.8, 0.62, 0.05), loc=(0, 0.34, 0.19), mat=carbon, bev=0.01)
    for sx in (-1, 1):
        box("rail", (0.08, 1.3, 0.44), loc=(sx * 0.94, 0, 0), mat=anod, bev=0.015)
    box("rail_back", (1.96, 0.08, 0.44), loc=(0, 0.69, 0), mat=anod, bev=0.015)
    _stamp("Ti-C", 0.2, (0, 0.34, 0.225), (0, 0, 0), M.m_metal("tic_ink", (0.75, 0.85, 0.95), rough=0.2), depth=0.006)


def tungsten_plate():
    gun = M.m_metal("w_plate", (0.4, 0.41, 0.44), rough=0.36, edge=0.6, grime=0.6)
    bright = M.m_metal("w_bolt", (0.55, 0.56, 0.58), rough=0.2)
    scorch = M.m_rock("w_scorch", (0.03, 0.025, 0.02), (0.12, 0.09, 0.06), rough=0.6, bump=0.3)
    outline = [(-0.95, -0.5), (-0.7, -0.75), (0.7, -0.75), (0.95, -0.5), (0.95, 0.5), (0.7, 0.75), (-0.7, 0.75), (-0.95, 0.5)]
    base = K.poly_prism("w_base", outline, 0.32, gun, bev=0.06, seg=3)
    top = K.poly_prism("w_top", [(x * 0.78, y * 0.72) for x, y in outline], 0.16, gun, bev=0.04, seg=3, loc=(0, 0, 0.22))
    dent = uvsphere("dent", 0.22, loc=(0.32, -0.18, 0.43))
    K.boolean(top, dent)
    K.flag(uvsphere("scorch", 0.3, loc=(0.32, -0.18, 0.2), mat=scorch, scale=(1, 1, 0.35), segs=24, rings=12))
    for sx in (-1, 1):
        for sy in (-1, 1):
            _bolt("wb", (sx * 0.8, sy * 0.58, 0.19), D(0, 0, 15), bright, 0.07)
    _stamp("W", 0.34, (-0.3, 0.12, 0.31), D(0, 0, 0), M.m_metal("w_stamp", (0.1, 0.1, 0.11), rough=0.5))
    for i in range(3):
        box("w_groove", (0.03, 0.9, 0.01), loc=(0.58 + i * 0.07, 0.05, 0.302), mat=bright, bev=0.0)


def platinum_conduit():
    pt = M.m_metal("pt_sheath", (0.9, 0.9, 0.93), rough=0.3, brushed='Z', edge=0.25, grime=0.3)
    dark = M.m_metal("pt_dark", (0.07, 0.07, 0.08), rough=0.35)
    ceramic = M.m_plastic("pt_ceramic", (0.88, 0.9, 0.92), rough=0.18, coat=0.6)
    glow = M.mat_emit("pt_glow", (0.55, 0.9, 1.0), 4.5)
    path = [(-1.0, 0, -0.55), (-0.45, 0, -0.55), (0.0, 0, 0.0), (0.45, 0, 0.55), (1.0, 0, 0.55)]
    tube("pt_body", path, 0.23, pt, res=24)
    steps = 120
    from mathutils import geometry
    curve = [Vector(p) for p in path]
    pts = []
    for i in range(steps + 1):
        t = i / steps
        seg = min(int(t * 4), 3)
        u = t * 4 - seg
        c = curve[seg].lerp(curve[seg + 1], u)
        a = t * 2 * math.pi * 7
        pts.append((c.x, math.cos(a) * 0.24, c.z + math.sin(a) * 0.24))
    tube("pt_helix", pts, 0.03, glow, res=4)
    for x in (-0.6, 0.6):
        z = -0.55 if x < 0 else 0.55
        cyl("ins", 0.31, 0.3, loc=(x, 0, z), rot=D(0, 90, 0), mat=ceramic, segs=48, bev=0.02)
        for k in (-1, 0, 1):
            K.torus("ins_rib", 0.32, 0.035, ceramic, segs=48, ring=8, loc=(x + k * 0.09, 0, z), rot=D(0, 90, 0))
    for sx, z in ((-1, -0.55), (1, 0.55)):
        cyl("plug", 0.31, 0.3, loc=(sx * 1.12, 0, z), rot=D(0, 90, 0), mat=dark, segs=32, bev=0.02)
        cyl("plug_ring", 0.33, 0.06, loc=(sx * 1.0, 0, z), rot=D(0, 90, 0), mat=pt, segs=32)
        for k in range(3):
            a = k * 2 * math.pi / 3
            cyl("pin", 0.035, 0.18, loc=(sx * 1.34, math.cos(a) * 0.12, z + math.sin(a) * 0.12), rot=D(0, 90, 0), mat=pt, segs=12)
        cyl("plug_glow", 0.05, 0.02, loc=(sx * 1.28, 0, z), rot=D(0, 90, 0), mat=glow, segs=16)


def _curved_slab(name, r, thick, y0, y1, arc, mat, segs=40, start=None):
    """Cylindrical shell segment around the Y axis (arc in degrees, centred on +Z)."""
    bm = bmesh.new()
    a0 = math.radians(90 - arc / 2 if start is None else start)
    rings = []
    for i in range(segs + 1):
        a = a0 + math.radians(arc) * i / segs
        c, s_ = math.cos(a), math.sin(a)
        rings.append([bm.verts.new((rr * c, y, rr * s_)) for rr, y in ((r, y0), (r + thick, y0), (r + thick, y1), (r, y1))])
    for ra, rb in zip(rings, rings[1:]):
        for k in range(4):
            j = (k + 1) % 4
            bm.faces.new((ra[k], ra[j], rb[j], rb[k]))
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = bm_to_obj(name, bm, [mat], sharp_angle=30)
    bevel(obj, min(0.015, thick * 0.3), 2)
    return obj


def iridium_bulkhead():
    paint = mat_paint("ir_paint", (0.36, 0.22, 0.8), wear=0.7, panel=0.7, panel_scale=2.2, grime=0.5, metallic_paint=0.5)
    frame = M.m_metal("ir_frame", (0.35, 0.33, 0.42), rough=0.3, edge=0.5)
    steel = M.m_metal("ir_rivet", (0.75, 0.75, 0.8), rough=0.22)
    glow = M.mat_emit("ir_glow", (0.65, 0.4, 1.0), 4.5)
    R, arc = 1.6, 64
    with K.Group("ir", loc=(0, 0, -R), rot=D(0, 0, 0)):
        _curved_slab("ir_plate", R, 0.14, -0.7, 0.7, arc, paint)
        for x in (-0.55, 0.55):
            _curved_slab("ir_rib", R - 0.2, 0.2, x - 0.06, x + 0.06, arc, frame)
        for y0, y1 in ((-0.74, -0.62), (0.62, 0.74)):
            _curved_slab("ir_edge", R + 0.1, 0.1, y0, y1, arc + 2, frame)
        _curved_slab("ir_strip", R + 0.14, 0.02, -0.06, 0.06, arc * 0.8, glow)
        _curved_slab("ir_strip2", R + 0.14, 0.015, 0.2, 0.24, arc * 0.6, glow)
        for i in range(11):
            a = math.radians(90 - arc / 2 + 3 + (arc - 6) * i / 10)
            for y in (-0.68, 0.68):
                rr = R + 0.205
                cyl("rv", 0.028, 0.03, loc=(rr * math.cos(a), y, rr * math.sin(a)), rot=(0, math.pi / 2 - a, 0), mat=steel, segs=10)


def aether_composite():
    ceramic = M.m_plastic("ae_ceramic", (0.86, 0.9, 0.93), rough=0.3, coat=0.4)
    resin = M.mat_emit("ae_resin", (0.1, 0.85, 1.0), 4.0)
    carbon = M.m_carbon("ae_carbon", scale=60)
    metal = M.m_metal("ae_metal", (0.55, 0.6, 0.66), rough=0.25)
    layers = [(carbon, 0.12, 1.0), (resin, 0.03, 0.98), (metal, 0.1, 0.96), (resin, 0.03, 0.93), (ceramic, 0.16, 0.92),
              (resin, 0.03, 0.88), (ceramic, 0.1, 0.84)]
    z = -0.3
    for i, (m, th, s) in enumerate(layers):
        hexo = K.ngon(6, 1.0 * s, math.pi / 6, sx=1.0, sy=0.78)
        K.poly_prism(f"layer{i}", hexo, th, m, bev=0.008 if m is not resin else 0.0, loc=(0, 0, z + th / 2))
        z += th
    cut = box("ae_cut", (0.8, 0.8, 1.2), loc=(0.55, -0.62, z - 0.1), rot=D(0, 0, -35))
    for o in bpy.data.objects:
        if o.name.startswith("layer"):
            K.boolean(o, cut)
    rim = M.m_metal("ae_rim", (0.15, 0.55, 0.65), rough=0.2, film=350)
    for k in range(6):
        a = math.pi / 6 + k * math.pi / 3
        x, y = math.cos(a) * 0.84, math.sin(a) * 0.84 * 0.78
        if k == 5:
            continue
        cyl("ae_pin", 0.05, 0.06, loc=(x * 0.82, y * 0.82, z + 0.02), mat=rim, segs=16)
    K.poly_prism("ae_badge", K.ngon(6, 0.22, math.pi / 6), 0.03, resin, loc=(-0.15, 0.1, z + 0.01))


def neutronium_plate():
    tile = M.m_metal("nt_tile", (0.03, 0.028, 0.035), rough=0.35, edge=0.25, grime=0.3)
    frame = M.m_metal("nt_frame", (0.75, 0.74, 0.78), rough=0.15)
    glow = M.mat_emit("nt_glow", (1.0, 0.2, 0.62), 5.0)
    oct_ = K.ngon(8, 1.05, math.pi / 8)
    K.poly_prism("nt_base", oct_, 0.2, glow, loc=(0, 0, -0.06))
    K.poly_prism("nt_frame", oct_, 0.3, frame, bev=0.03, loc=(0, 0, -0.16))
    r = 0.17
    w = r * math.sqrt(3)
    for row in range(-4, 5):
        for col in range(-4, 5):
            x = col * w + (w / 2 if row % 2 else 0)
            y = row * r * 1.5
            if math.hypot(x, y) > 0.82:
                continue
            K.poly_prism("nt_hex", K.ngon(6, r * 0.9, math.pi / 6), 0.16, tile, bev=0.015, loc=(x, y, 0.08))
    ring = K.ngon(8, 1.1, math.pi / 8)
    bm_ring = K.poly_prism("nt_rim", ring, 0.12, frame, bev=0.02, loc=(0, 0, 0.1))
    hole = K.poly_prism("nt_rim_h", K.ngon(8, 0.92, math.pi / 8), 0.6, None, loc=(0, 0, 0.1))
    K.boolean(bm_ring, hole)
    K.flag(sparks("nt_motes", 22, (0, 0, 0.5), 0.5, 0.02, M.mat_emit("nt_mote", (1.0, 0.45, 0.8), 6.0), seed=4))


def starforge_ingot():
    gold = M.m_metal("sf_gold", (1.0, 0.72, 0.28), rough=0.14, edge=0.2, grime=0.35)
    hot = M.m_gradient_emit("sf_hot", (1.0, 0.85, 0.5), (1.0, 0.35, 0.03), axis=2, lo=-0.05, hi=0.06, strength=6.0)
    K.ingot("sf_ingot", 1.05, 1.9, 0.55, taper=0.16, mat=gold, bev=0.03)
    lath = K.ingot("sf_seam", 1.09, 1.94, 0.06, taper=0.0, mat=hot, bev=0.01, loc=(0, 0, 0.0))
    star = []
    for k in range(8):
        a = k * math.pi / 4
        rr = 0.3 if k % 2 == 0 else 0.09
        star.append((math.cos(a) * rr, math.sin(a) * rr))
    K.poly_prism("sf_star", star, 0.05, M.mat_emit("sf_starglow", (1.0, 0.8, 0.35), 5.0), loc=(0, -0.1, 0.565), rot=D(0, 0, 45))
    K.torus("sf_ring", 0.38, 0.02, gold, segs=64, ring=8, loc=(0, -0.1, 0.56))
    for y in (0.55, 0.65, 0.75):
        box("sf_line", (0.5, 0.022, 0.012), loc=(0, y, 0.555), mat=M.m_metal("sf_eng", (0.5, 0.3, 0.08), rough=0.4), bev=0.0)
    K.flag(sparks("sf_heat", 34, (0, 0, 0.5), 0.85, 0.022, M.mat_emit("sf_spark", (1.0, 0.7, 0.25), 9.0), seed=6))
    K.flag(uvsphere("sf_aura", 1.0, mat=M.m_rim_glow("sf_aura", (1.0, 0.6, 0.15), 1.2, 4.0, 0.4),
                    scale=(0.9, 1.3, 0.55), loc=(0, 0, 0.2)))


def omega_sovereign_alloy():
    film = M.m_metal("om_alloy", (1.0, 0.9, 0.6), rough=0.24, film=520, film_ior=2.0, edge=0.3, grime=0.2)
    bar = K.poly_prism("om_bar", K.ngon(6, 0.34, 0.0), 2.4, film, bev=0.03)
    _deform(bar, 'TWIST', 'Z', math.radians(150), 5)
    bar.rotation_euler = D(0, 62, 24)
    glow = M.mat_emit("om_ring", (1.0, 0.92, 0.55), 6.0)
    dark = M.m_metal("om_dark", (0.08, 0.07, 0.05), rough=0.3)
    with K.Group("om_rings", rot=D(0, 62, 24)):
        for z in (-0.75, 0.75):
            K.torus("om_cradle", 0.52, 0.06, dark, segs=64, ring=12, loc=(0, 0, z))
            K.torus("om_glow", 0.52, 0.022, glow, segs=64, ring=8, loc=(0, 0, z), rot=(0, 0, 0))
            for k in range(3):
                a = k * 2 * math.pi / 3
                box("om_clamp", (0.12, 0.08, 0.16), loc=(math.cos(a) * 0.45, math.sin(a) * 0.45, z), rot=(0, 0, a), mat=dark, bev=0.01)
        uvsphere("om_core", 0.0001, mat=glow)
    K.flag(sparks("om_motes", 30, (0, 0, 0), 1.0, 0.02, M.mat_emit("om_mote", (1.0, 0.95, 0.7), 8.0), seed=12))


BUILDERS = {
    'ferrite_plate': ferrite_plate,
    'cobalt_steel_bar': cobalt_steel_bar,
    'titanium_alloy': titanium_alloy,
    'tungsten_plate': tungsten_plate,
    'platinum_conduit': platinum_conduit,
    'iridium_bulkhead': iridium_bulkhead,
    'aether_composite': aether_composite,
    'neutronium_plate': neutronium_plate,
    'starforge_ingot': starforge_ingot,
    'omega_sovereign_alloy': omega_sovereign_alloy,
}
