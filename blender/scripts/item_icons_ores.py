"""
item_icons_ores.py - the 13 raw ores / crystals. Each builder models one unique specimen.
"""
import math
import random

from mathutils import Vector

import item_icon_kit as K
import item_icon_mats as M
from prop_kit import NB, crystal, orient, place, rock_mesh, sparks, surface_point, subsurf, box

D = K.deg


def _stud(base, items, sink=0.06):
    """items = [(direction, obj, roll), ...]: stand each obj on base's surface along direction."""
    K.bpy.context.view_layer.update()
    for d, obj, roll in items:
        p, n = _sp(base, d)
        nn = (Vector(n) * 0.5 + Vector(d).normalized() * 0.5).normalized()
        orient(obj, p, nn, roll, sink)


def _sp(obj, d):
    K.bpy.context.view_layer.update()
    return surface_point(obj, d)


def _copper_patina():
    nb = NB("copper_nugget")
    co = nb.coord('Object')
    cav = nb.ramp(nb.ao(0.18), [(0.55, (1, 1, 1)), (0.85, (0, 0, 0))])
    pt = nb.ramp(nb.geo('Pointiness'), [(0.47, (1, 1, 1)), (0.51, (0, 0, 0))])
    pat = nb.math('MAXIMUM', cav, nb.math('MULTIPLY', pt, 0.7))
    pat = nb.math('MULTIPLY', pat, nb.ramp(nb.noise(co, scale=5, detail=6), [(0.35, (0.3, 0.3, 0.3)), (0.6, (1, 1, 1))]))
    n1 = nb.noise(co, scale=9, detail=8)
    copper = nb.mix(n1, (0.75, 0.28, 0.12), (0.95, 0.5, 0.26))
    green = nb.mix(nb.noise(co, scale=30), (0.06, 0.38, 0.28), (0.25, 0.62, 0.48))
    col = nb.mix(pat, copper, green)
    h = nb.math('ADD', nb.noise(co, scale=22, detail=8), nb.math('MULTIPLY', pat, 0.4))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=nb.math('SUBTRACT', 1, pat), Roughness=nb.math('ADD', nb.math('MULTIPLY', pat, 0.55), 0.22),
                           Normal=nb.bump(h, 0.35, 0.02)))


# ----------------------------------------------------------------------------- common ores
def ferrite_ore():
    mat = M.m_rock("ferrite", (0.2, 0.065, 0.03), (0.5, 0.2, 0.08),
                   bands=[(0.42, 0.1, 0.035), (0.75, 0.32, 0.1), (0.1, 0.045, 0.035), (0.62, 0.38, 0.18), (0.3, 0.09, 0.04)],
                   band_scale=5.0, band_dir='Z', speck=(0.55, 0.55, 0.6), speck_scale=22, rough=0.8)
    r = rock_mesh("ferrite", 11, 1.0, squash=(1.3, 1.0, 0.82), rough=0.2, craters=3, strata=0.06,
                  strata_axis=(0.2, 0.1, 1.0), mat=mat)
    r.rotation_euler = D(0, 8, 20)
    for i, (loc, s) in enumerate((((1.15, -0.65, -0.55), 0.3), ((-1.2, -0.55, -0.6), 0.24))):
        c = rock_mesh(f"chip{i}", 30 + i, s, squash=(1.2, 1, 0.8), subdiv=4, rough=0.3, craters=0, mat=mat)
        c.location = loc


def copper_ferrite_ore():
    mat = _copper_patina()
    from mathutils import noise as mn
    bm = K.bmesh.new()
    K.bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0)
    off = Vector((4.1, 7.3, 1.9))
    for v in bm.verts:
        p = v.co.normalized()
        h = mn.noise(p * 1.1 + off) * 0.42 + mn.noise(p * 2.6 + off) * 0.16 + mn.noise(p * 6.0 + off) * 0.04
        h += max(0.0, mn.noise(p * 1.8 + off * 2)) * 0.35
        v.co = Vector((p.x * 1.35, p.y * 0.95, p.z * 0.85)) * (1 + h)
    nug = K.bm_to_obj("nugget", bm, [mat])
    nug.rotation_euler = D(10, -15, 25)
    rock = M.m_rock("matrix", (0.05, 0.045, 0.045), (0.16, 0.13, 0.12), rough=0.85)
    for i, (loc, s) in enumerate((((0.25, 0.35, -0.65), 0.38), ((-0.7, 0.3, -0.55), 0.3))):
        c = K.facet_rock(f"m{i}", 5 + i, s, subdiv=2, amp=0.3, mat=rock)
        c.location = loc


def cobalt_ore():
    mat = M.m_rock("cobalt", (0.05, 0.075, 0.12), (0.17, 0.24, 0.36), vein=(0.55, 0.7, 1.0), vein_scale=1.3,
                   vein_width=0.032, vein_metal=1.0, vein_emit=0.8, vein_rough=0.15,
                   speck=(0.6, 0.7, 0.9), speck_scale=30, rough=0.72)
    r = K.facet_rock("cobalt", 7, 1.0, subdiv=3, amp=0.34, squash=(1.25, 1.0, 0.9), mat=mat)
    r.rotation_euler = D(0, 0, 15)
    steel = M.m_metal("skutt", (0.55, 0.65, 0.85), rough=0.18, film=250)
    rnd = random.Random(3)
    for i in range(6):
        b = box(f"cube{i}", (1, 1, 1), mat=steel, bev=0.012)
        s = rnd.uniform(0.12, 0.24)
        b.scale = (s, s, s)
        _stud(r, [((rnd.uniform(-0.6, 0.9), rnd.uniform(-1.0, -0.2), rnd.uniform(0.4, 1.0)), b, rnd.uniform(0, 1))], sink=0.05)
        b.rotation_mode = 'XYZ'
        b.rotation_euler = D(rnd.uniform(0, 90), rnd.uniform(0, 90), rnd.uniform(0, 90))


def titanium_ore():
    mat = M.m_rock("ti_rock", (0.32, 0.33, 0.35), (0.62, 0.63, 0.66), speck=(0.05, 0.05, 0.06), speck_scale=18,
                   speck_metal=0.8, rough=0.82)
    r = rock_mesh("ti_base", 21, 1.0, squash=(1.35, 1.05, 0.55), rough=0.18, craters=2, mat=mat)
    r.location = (0, 0, -0.45)
    blade_m = M.m_metal("ti_blade", (0.3, 0.62, 0.95), rough=0.24, film=300, film_ior=1.8, edge=0.35, grime=0.2)
    pts = [(-0.2, 0.0), (0.2, 0.0), (0.18, 1.5), (0.0, 2.0), (-0.18, 1.55)]
    rnd = random.Random(9)
    for i in range(9):
        t = (i - 4) / 4.0
        s = 1.0 - abs(t) * 0.35 + rnd.uniform(-0.1, 0.1)
        bl = K.poly_prism(f"blade{i}", [(x * s, y * s) for x, y in pts], 0.09, blade_m, bev=0.012)
        bl.rotation_euler = D(90 + rnd.uniform(-6, 6), 0, rnd.uniform(-20, 20))
        bl.rotation_euler.rotate_axis('Y', math.radians(t * 55))
        bl.location = (t * 0.7, rnd.uniform(-0.3, 0.3), -0.25)


def tungsten_ore():
    mat = M.m_rock("w_rock", (0.035, 0.037, 0.042), (0.14, 0.145, 0.16), vein=(0.92, 0.9, 0.86), vein_scale=1.1,
                   vein_width=0.035, vein_metal=0.0, vein_rough=0.35, rough=0.7)
    r = K.facet_rock("w_base", 17, 1.0, subdiv=3, amp=0.22, squash=(1.2, 1.05, 0.72), mat=mat)
    r.rotation_euler = D(0, 0, -10)
    wm = M.m_metal("wolframite", (0.42, 0.43, 0.46), rough=0.28, brushed='Z', edge=0.6, grime=0.3)
    rnd = random.Random(2)
    items = []
    for i, (d, h) in enumerate((((0.2, -0.5, 1), 0.95), ((-0.35, -0.3, 1), 0.8), ((0.55, -0.1, 0.9), 0.7),
                                 ((-0.1, 0.2, 1), 0.75), ((0.1, -0.8, 0.6), 0.55), ((-0.6, -0.5, 0.6), 0.5))):
        c = crystal(f"wolf{i}", r=0.32, h=h * 1.3, tip=0.2, sides=4, taper=0.95, mat=wm, seed=i)
        c.scale = (1.0, 0.38, 1.0)
        items.append((d, c, rnd.uniform(-0.5, 0.5)))
    _stud(r, items, sink=0.1)


def _iridium_rock():
    """Near-black dense stone with a cool thin-film sheen and bright metallic flecks."""
    nb = NB("ir_rock")
    co = nb.coord('Object')
    n1 = nb.noise(co, scale=2.5, detail=10, rough=0.6)
    base = nb.mix(n1, (0.012, 0.012, 0.018), (0.05, 0.05, 0.065))
    base = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1, nb.ao(0.4)), 0.8), base, (0.004, 0.004, 0.006))
    fl = nb.voronoi(co, scale=16, feature='F1', out='Distance')
    fm = nb.math('LESS_THAN', fl, 0.12)
    col = nb.mix(fm, base, (0.92, 0.93, 0.97))
    h = nb.math('ADD', nb.math('MULTIPLY', nb.noise(co, scale=14, detail=10, rough=0.7), 0.6), nb.math('MULTIPLY', fm, 0.4))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=nb.math('ADD', nb.math('MULTIPLY', fm, 0.85), 0.12),
                           Roughness=nb.mix(fm, (0.42,) * 3, (0.16,) * 3),
                           Thin_Film_Thickness=nb.math('ADD', nb.math('MULTIPLY', n1, 120.0), 330.0), Thin_Film_IOR=1.5,
                           Coat_Weight=0.4, Coat_Roughness=0.2, Normal=nb.bump(h, 0.5, 0.04)))


def iridium_ore():
    from mathutils import noise as mn
    r = rock_mesh("ir_body", 41, 1.0, squash=(1.18, 1.0, 0.92), rough=0.12, craters=5, mat=_iridium_rock())
    r.rotation_euler = D(0, 0, 10)
    metal = M.m_metal("iridium", (0.93, 0.94, 0.98), rough=0.17, edge=0.2, grime=0.15, film=180, film_ior=1.5)
    rnd = random.Random(19)
    K.bpy.context.view_layer.update()
    for i in range(30):
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1.0, 0.4), rnd.uniform(-0.2, 1))).normalized()
        big = i < 9
        bm = K.bmesh.new()
        K.bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        off = Vector((i * 1.3, i * 2.1, 0.7))
        for v in bm.verts:
            v.co = v.co * (1 + mn.noise(v.co * 1.6 + off) * 0.35)
        nug = K.bm_to_obj(f"irn{i}", bm, [metal])
        s = rnd.uniform(0.2, 0.3) if big else rnd.uniform(0.08, 0.14)
        nug.scale = (s, s * rnd.uniform(0.8, 1.1), s * 0.75)
        p, n = _sp(r, d)
        orient(nug, p, n, rnd.uniform(0, 6), sink=s * 0.35)


def platinum_ore():
    mat = M.m_rock("basalt", (0.04, 0.04, 0.045), (0.16, 0.15, 0.15), speck=(0.6, 0.6, 0.62), speck_scale=40, rough=0.8)
    r = rock_mesh("pt_base", 51, 1.0, squash=(1.3, 1.05, 0.65), rough=0.22, craters=4, mat=mat)
    pt = M.m_metal("platinum", (0.92, 0.92, 0.95), rough=0.24, edge=0.3, grime=0.2)
    rnd = random.Random(12)
    spec = [((0.0, -0.2, 1), 0.7), ((0.5, -0.3, 0.9), 0.52), ((-0.5, -0.15, 0.9), 0.48), ((0.15, 0.35, 1), 0.55),
            ((0.8, -0.55, 0.5), 0.3), ((-0.85, -0.5, 0.45), 0.28), ((-0.2, -0.8, 0.6), 0.26), ((0.35, -0.85, 0.4), 0.2)]
    for i, (d, s) in enumerate(spec):
        b = box(f"ptc{i}", (s, s, s), mat=pt, bev=0.01)
        p, n = _sp(r, d)
        b.location = Vector(p) + Vector(n) * s * 0.15
        b.rotation_euler = D(rnd.uniform(-25, 25), rnd.uniform(-25, 25), rnd.uniform(0, 90))
        if s > 0.35:
            st = box(f"ptstep{i}", (s * 0.6, s * 0.6, s * 0.6), mat=pt, bev=0.008)
            st.location = b.location + Vector((s * 0.25, -s * 0.25, s * 0.42))
            st.rotation_euler = b.rotation_euler


def void_quartz():
    base_m = M.m_rock("vq_base", (0.04, 0.03, 0.06), (0.16, 0.12, 0.2), rough=0.8)
    base = K.facet_rock("vq_base", 23, 0.9, subdiv=2, amp=0.25, squash=(1.3, 1.1, 0.45), mat=base_m)
    base.location = (0, 0, -0.35)
    cm = M.m_crystal("void", (0.16, 0.03, 0.38), (0.5, 0.1, 1.0), emit=2.2, trans=0.45, power=2.0)
    spec = [((0, 0, 1), 0.22, 1.7), ((0.4, -0.2, 0.8), 0.17, 1.2), ((-0.45, -0.1, 0.8), 0.18, 1.3),
            ((0.15, 0.4, 0.85), 0.15, 1.1), ((-0.2, -0.5, 0.7), 0.14, 0.9), ((0.65, 0.15, 0.55), 0.12, 0.75),
            ((-0.7, 0.3, 0.5), 0.12, 0.7), ((0.3, -0.65, 0.5), 0.1, 0.6)]
    for i, (d, rr, h) in enumerate(spec):
        c = crystal(f"vq{i}", r=rr, h=h, tip=rr * 1.6, sides=6, taper=0.92, mat=cm, seed=i)
        orient(c, (d[0] * 0.35, d[1] * 0.35, -0.2), Vector(d).normalized(), i * 0.7)


def solar_amber_crystal():
    cm = M.m_crystal("amber", (1.0, 0.36, 0.02), (1.0, 0.5, 0.06), emit=1.6, trans=0.55, power=2.2)
    main = K.dprism("amber_main", 0.36, 1.5, 0.5, sides=6, mat=cm, seed=3)
    main.rotation_euler = D(0, 38, 20)
    core = K.dprism("amber_core", 0.14, 1.1, 0.25, sides=6, mat=M.mat_emit("amber_core", (1.0, 0.62, 0.2), 3.5), seed=4)
    core.rotation_euler = main.rotation_euler
    for i, (loc, rot, s) in enumerate((((-0.55, -0.15, -0.6), (20, -30, 10), 0.45), ((0.6, 0.1, -0.7), (-15, 50, 0), 0.38))):
        c = K.dprism(f"amber_s{i}", 0.3 * s, 1.2 * s, 0.4 * s, sides=6, mat=cm, seed=10 + i)
        c.location, c.rotation_euler = loc, D(*rot)
    K.flag(sparks("embers", 26, (0, 0, 0.2), 0.75, 0.025, M.mat_emit("ember", (1.0, 0.7, 0.25), 12.0), seed=4))


def aetherium_crystal():
    shell = M.m_rock("geode_out", (0.18, 0.17, 0.17), (0.42, 0.4, 0.38), rough=0.85)
    agate = NB("agate")
    co = agate.coord('Object')
    rad = agate.vmath('LENGTH', agate.vmath('MULTIPLY', co, (1, 1, 1)))
    w = agate.math('SINE', agate.math('MULTIPLY', agate.math('ADD', rad, agate.math('MULTIPLY', agate.noise(co, scale=3), 0.08)), 38.0))
    band = agate.mix(agate.math('MULTIPLY', agate.math('ADD', w, 1), 0.5), (0.08, 0.2, 0.3), (0.45, 0.65, 0.75))
    inner = agate.ramp(rad, [(0.74, (1, 1, 1)), (0.8, (0, 0, 0))])
    col = agate.mix(inner, band, (0.0, 0.12, 0.18))
    agate_m = agate.done(agate.bsdf(Base_Color=col, Roughness=0.3, Coat_Weight=0.8,
                                    Emission_Color=(0.1, 0.8, 1.0), Emission_Strength=agate.math('MULTIPLY', inner, 1.5)))
    r = rock_mesh("geode", 61, 1.0, squash=(1.1, 1.0, 0.95), rough=0.16, craters=2, mat=shell)
    nrm = Vector((0.3, -0.55, 0.78)).normalized()
    K.bisect_obj(r, (0, 0, 0), tuple(nrm), cap_mat=agate_m)
    cm = M.m_crystal("aeth", (0.0, 0.55, 0.85), (0.0, 0.75, 1.0), emit=1.4, trans=0.45, power=2.2)
    rnd = random.Random(8)
    t1 = nrm.orthogonal().normalized()
    t2 = nrm.cross(t1)
    for i in range(70):
        a = rnd.uniform(0, 2 * math.pi)
        rr = math.sqrt(rnd.random()) * 0.74
        p = t1 * math.cos(a) * rr + t2 * math.sin(a) * rr
        h = 0.14 + (0.8 - rr) * 0.6 * rnd.uniform(0.6, 1.2)
        c = crystal(f"dz{i}", r=0.05 + (0.8 - rr) * 0.08, h=h, tip=0.1, sides=6, taper=0.9, mat=cm, seed=i)
        d = (nrm * 1.0 - p * 0.9).normalized()
        orient(c, p - nrm * 0.03, d, rnd.uniform(0, 6))
    r.rotation_euler = D(0, 0, 0)


def neutronium_ore():
    cm = M.m_cracks("neutron", (0.035, 0.02, 0.04), (1.0, 0.15, 0.55), strength=9.0, scale=2.6, width=0.03,
                    rough=0.18, glow_hot=(1.0, 0.5, 0.8))
    core = K.facet_rock("neutron", 33, 0.75, subdiv=3, amp=0.22, squash=(1, 1, 1), mat=cm)
    core.rotation_euler = D(10, 20, 30)
    halo = K.flag(K.torus("lens", 0.95, 0.04, M.m_rim_glow("lensring", (1.0, 0.4, 0.8), 6.0, 1.2), segs=96))
    halo.rotation_euler = D(72, 0, 32)
    ring = K.torus("orbit", 1.3, 0.012, M.mat_emit("orbit", (1.0, 0.45, 0.8), 7.0), segs=128, ring=8)
    ring.rotation_euler = D(72, 0, 32)
    rnd = random.Random(5)
    deb_m = M.m_rock("debris", (0.05, 0.04, 0.05), (0.2, 0.15, 0.2), rough=0.5)
    for i in range(14):
        a = 2 * math.pi * i / 14 + rnd.uniform(-0.15, 0.15)
        rr = 1.3 + rnd.uniform(-0.08, 0.08)
        d = K.facet_rock(f"deb{i}", 100 + i, rnd.uniform(0.04, 0.09), subdiv=1, amp=0.4, mat=deb_m)
        d.parent = ring
        d.location = (rr * math.cos(a), rr * math.sin(a), rnd.uniform(-0.05, 0.05))
    sh = K.flag(K.facet_rock("shimmer", 34, 0.98, subdiv=4, amp=0.03, mat=M.m_rim_glow("shim", (0.95, 0.3, 0.75), 2.0, 4.0, 0.55), flat=False))
    sh.location = (0, 0, 0)


def starforge_core_ore():
    cm = M.m_cracks("starforge", (0.06, 0.045, 0.035), (1.0, 0.42, 0.04), strength=9.0, scale=2.0, width=0.032,
                    rough=0.65, glow_hot=(1.0, 0.8, 0.35))
    r = rock_mesh("sf_rock", 71, 1.0, squash=(1.2, 1.05, 0.9), rough=0.24, craters=3, mat=cm)
    gm = M.m_crystal("sf_gem", (1.0, 0.55, 0.08), (1.0, 0.7, 0.2), emit=2.5, trans=0.4, power=1.8)
    spec = [((0.2, -0.6, 0.8), 0.17, 0.9), ((-0.15, -0.45, 1.0), 0.14, 0.7), ((0.5, -0.4, 0.7), 0.12, 0.6),
            ((0.0, 0.2, 1.0), 0.13, 0.65), ((-0.55, -0.35, 0.6), 0.1, 0.45)]
    items = []
    for i, (d, rr, h) in enumerate(spec):
        items.append((d, crystal(f"sfc{i}", r=rr, h=h, tip=rr * 1.5, sides=6, taper=0.88, mat=gm, seed=i), i * 1.1))
    _stud(r, items, sink=0.12)
    K.flag(sparks("sf_embers", 30, (0, 0, 0.6), 0.8, 0.028, M.mat_emit("sf_ember", (1.0, 0.75, 0.3), 14.0), seed=9))


def omega_prism_ore():
    cm = M.m_crystal("omega", (0.45, 0.85, 1.0), (0.1, 0.75, 1.0), emit=1.2, trans=0.7, power=2.5, film=520)
    main = K.dprism("omega_main", 0.55, 0.5, 1.05, sides=8, mat=cm, seed=1)
    main.rotation_euler = D(0, 12, 22)
    core = K.dprism("omega_core", 0.2, 0.2, 0.45, sides=8, mat=M.mat_emit("omega_core", (0.45, 0.95, 1.0), 4.0), seed=2)
    core.rotation_euler = main.rotation_euler
    sm = M.m_crystal("omega_s", (0.4, 0.8, 1.0), (0.1, 0.7, 1.0), emit=1.0, trans=0.7, power=2.5, film=380)
    for i, (loc, s) in enumerate((((1.0, -0.2, 0.45), 0.24), ((-0.95, -0.1, -0.35), 0.2), ((0.65, 0.2, -0.85), 0.16))):
        c = K.dprism(f"omega_s{i}", 0.4 * s, 0.3 * s, 0.9 * s, sides=6, mat=sm, seed=5 + i)
        c.location = loc
        c.rotation_euler = D(20 * i, 30 - 15 * i, 40 * i)
    for i, (tilt, rr) in enumerate(((68, 1.15), (110, 1.3))):
        ring = K.torus(f"halo{i}", rr, 0.011, M.mat_emit(f"halo{i}", (0.45, 0.95, 1.0), 6.0), segs=128, ring=8)
        ring.rotation_euler = D(tilt, 10 * i, 30)


BUILDERS = {
    'ferrite_ore': ferrite_ore,
    'copper_ferrite_ore': copper_ferrite_ore,
    'cobalt_ore': cobalt_ore,
    'titanium_ore': titanium_ore,
    'tungsten_ore': tungsten_ore,
    'iridium_ore': iridium_ore,
    'platinum_ore': platinum_ore,
    'void_quartz': void_quartz,
    'solar_amber_crystal': solar_amber_crystal,
    'aetherium_crystal': aetherium_crystal,
    'neutronium_ore': neutronium_ore,
    'starforge_core_ore': starforge_core_ore,
    'omega_prism_ore': omega_prism_ore,
}
