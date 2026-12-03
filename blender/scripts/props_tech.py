"""
Machined / hard-surface hero props for bake_props.py: derelict wreck, star beacon, forge crucible,
quantum cube, orbital foundry, warp gate, hydro dome, target drone.
Each builder models the prop around the origin; prop_kit.frame_objects() fits it to the frame.
"""
import math
import random

import bpy
import bmesh
from mathutils import Vector, Matrix, noise

from prop_kit import (NB, mat_emit, mat_paint, mat_metal, mat_glass, mat_glass_thin, mat_fakevol, mat_hazard,
                      bm_to_obj, place, bevel, solidify, box, cyl, lathe, ico, uvsphere, tube, truss, sparks,
                      crystal, orient)


# --------------------------------------------------------------------------------------------
# Shared tech helpers
# --------------------------------------------------------------------------------------------
def group(name, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    e.location, e.rotation_euler = loc, rot
    return e


def beam(name, a, b, w, h, mat, bev=0.01, parent=None):
    """Box spanning point a -> b (local +Z along the span)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    obj = box(name, (w, h, d.length), mat=mat, bev=bev)
    obj.matrix_world = Matrix.Translation((a + b) / 2) @ d.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    if parent:
        obj.parent = parent
    return obj


def ring_loop(profile):
    """Close a lathe cross-section loop (repeat first point)."""
    return list(profile) + [profile[0]]


def mat_solar(name):
    nb = NB(name)
    co = nb.coord('Object')
    brick = nb.n("ShaderNodeTexBrick", ins={'Vector': co, 'Scale': 7.0, 'Mortar Size': 0.03, 'Mortar Smooth': 0.0,
                                             'Brick Width': 0.5, 'Row Height': 0.5}, offset=0.0)
    cell = nb.mix(nb.noise(co, scale=30), (0.015, 0.03, 0.12), (0.03, 0.08, 0.25))
    col = nb.mix(brick.outputs['Fac'], cell, (0.55, 0.56, 0.6))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=nb.math('MULTIPLY', brick.outputs['Fac'], 0.9),
                           Roughness=0.18, Coat_Weight=0.6, Coat_Roughness=0.05))


def mat_hot(name, metal=(0.09, 0.085, 0.08), z0=0.15, z1=0.6):
    """Dark refractory steel that glows red-orange toward its top (object Z)."""
    nb = NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    t = nb.n("ShaderNodeMapRange", ins={0: sep.outputs[2], 1: z0, 2: z1, 3: 0.0, 4: 1.0}).outputs[0]
    heat = nb.math('MULTIPLY', nb.math('POWER', t, 2.2), nb.math('ADD', nb.noise(co, scale=6, detail=6), 0.4), clamp=True)
    glow = nb.ramp(heat, [(0.0, (0, 0, 0)), (0.35, (0.6, 0.06, 0.01)), (0.75, (1.0, 0.35, 0.04)), (1.0, (1.0, 0.75, 0.3))])
    wear = nb.math('MULTIPLY', nb.edge_mask(0.02, 6), nb.noise(co, scale=10), clamp=True)
    base = nb.mix(wear, nb.mix(nb.noise(co, scale=4), metal, tuple(c * 1.6 for c in metal)), (0.5, 0.48, 0.46))
    base = nb.mix(nb.math('SUBTRACT', 1, nb.ao(0.3)), base, (0.01, 0.01, 0.01))
    return nb.done(nb.bsdf(Base_Color=base, Metallic=0.8, Roughness=0.5, Emission_Color=glow, Emission_Strength=4.0,
                           Normal=nb.bump(nb.noise(co, scale=25, detail=8), 0.3, 0.02)))


def mat_molten(name):
    nb = NB(name)
    co = nb.coord('Object')
    warp = nb.vmath('ADD', co, nb.vmath('SCALE', nb.noise(co, scale=2.5, out='Color'), scale=0.3))
    edge = nb.voronoi(warp, scale=4.5, feature='DISTANCE_TO_EDGE')
    crust = nb.ramp(edge, [(0.02, (0, 0, 0)), (0.12, (1, 1, 1))])
    rad = nb.vmath('LENGTH', co)
    crust = nb.math('MULTIPLY', crust, nb.ramp(rad, [(0.25, (0.15, 0.15, 0.15)), (0.8, (1, 1, 1))]))
    heat = nb.math('SUBTRACT', 1.0, crust)
    hot = nb.ramp(nb.math('ADD', heat, nb.math('MULTIPLY', nb.noise(co, scale=8), 0.25)),
                  [(0.2, (0.5, 0.03, 0.0)), (0.6, (1.0, 0.32, 0.02)), (0.95, (1.0, 0.82, 0.4))])
    base = nb.mix(crust, (0.9, 0.3, 0.05), (0.05, 0.035, 0.03))
    return nb.done(nb.bsdf(Base_Color=base, Roughness=nb.math('ADD', nb.math('MULTIPLY', crust, 0.6), 0.25),
                           Emission_Color=hot, Emission_Strength=nb.math('ADD', nb.math('MULTIPLY', heat, 9.0), 0.3),
                           Normal=nb.bump(crust, 0.6, 0.03)))


def mat_swirl(name, c_in=(0.85, 0.97, 1.0), c_mid=(0.1, 0.7, 1.0), c_out=(0.35, 0.1, 0.9), twist=3.4, radius=1.42):
    """Polar-twisted noise energy field for a gate disc lying in local XY."""
    nb = NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    r = nb.vmath('LENGTH', co)
    th = nb.math('ARCTAN2', sep.outputs[1], sep.outputs[0])
    th2 = nb.math('ADD', th, nb.math('MULTIPLY', nb.math('SUBTRACT', radius, r), twist))
    v = nb.n("ShaderNodeCombineXYZ", ins={0: nb.math('MULTIPLY', r, nb.math('COSINE', th2)),
                                           1: nb.math('MULTIPLY', r, nb.math('SINE', th2)), 2: 0.0})
    n1 = nb.noise(v, scale=2.2, detail=8, rough=0.6, distort=0.8)
    t = nb.math('DIVIDE', r, radius)
    f = nb.math('ADD', n1, nb.math('MULTIPLY', nb.math('SUBTRACT', 1.0, t), 0.55))
    col = nb.ramp(f, [(0.35, c_out), (0.62, c_mid), (0.95, c_in)])
    # two stacked field layers: keep emission low enough that the swirl bands survive AgX instead of clipping white
    strength = nb.math('ADD', nb.math('MULTIPLY', nb.ramp(f, [(0.3, (0.1, 0.1, 0.1)), (0.95, (1, 1, 1))]), 2.4), 0.15)
    alpha = nb.ramp(f, [(0.3, (0.15, 0.15, 0.15)), (0.55, (1, 1, 1))])
    em = nb.emit(col, strength)
    return nb.done(nb.mixs(alpha, nb.n("ShaderNodeBsdfTransparent"), em))


def mat_target(name, paint=(0.92, 0.38, 0.06), ring_a=(0.85, 0.05, 0.04), ring_b=(0.92, 0.92, 0.9)):
    """High-vis drone paint with a bullseye painted on the upward-facing surfaces."""
    nb = NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    r = nb.vmath('LENGTH', nb.n("ShaderNodeCombineXYZ", ins={0: sep.outputs[0], 1: sep.outputs[1], 2: 0.0}).outputs[0])
    band = nb.math('MODULO', nb.math('FLOOR', nb.math('MULTIPLY', r, 6.5)), 2.0)
    rings = nb.mix(band, ring_a, ring_b)
    top = nb.ramp(nb.vmath('DOT_PRODUCT', nb.geo('Normal'), (0, 0, 1)), [(0.55, (0, 0, 0)), (0.7, (1, 1, 1))])
    top = nb.math('MULTIPLY', top, nb.math('LESS_THAN', r, 0.62))
    col = nb.mix(top, nb.mix(nb.noise(co, scale=5), paint, tuple(c * 0.75 for c in paint)), rings)
    scorch = nb.ramp(nb.voronoi(co, scale=3.0, out='Distance'), [(0.05, (1, 1, 1)), (0.16, (0, 0, 0))])
    col = nb.mix(nb.math('MULTIPLY', scorch, 0.85), col, (0.02, 0.018, 0.015))
    wear = nb.math('MULTIPLY', nb.edge_mask(0.025, 7), nb.math('ADD', nb.noise(co, scale=14), -0.1), clamp=True)
    col = nb.mix(wear, col, (0.62, 0.63, 0.66))
    col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1, nb.ao(0.3)), 0.6), col, (0.02, 0.02, 0.02))
    brick = nb.n("ShaderNodeTexBrick", ins={'Vector': co, 'Scale': 3.5, 'Mortar Size': 0.01, 'Brick Width': 0.8, 'Row Height': 0.4})
    h = nb.math('ADD', nb.math('MULTIPLY', brick.outputs['Fac'], -1.0), nb.math('MULTIPLY', scorch, -0.3))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=wear, Roughness=nb.math('ADD', nb.math('MULTIPLY', scorch, 0.4), 0.38),
                           Normal=nb.bump(h, 0.35, 0.02)))


# --------------------------------------------------------------------------------------------
# Derelict wreck
# --------------------------------------------------------------------------------------------
def _hull_ring(x, n=40, w=0.78, h=0.56, taper=1.0, e=3.0):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        pts.append((x, w * taper * math.copysign(abs(c) ** (2 / e), c), h * taper * math.copysign(abs(s) ** (2 / e), s)))
    return pts


def build_derelict_wreck():
    m_hull = mat_paint("WreckHull", (0.34, 0.37, 0.42), wear=0.9, panel=1.0, panel_scale=2.6, grime=0.8)
    m_stripe = mat_paint("WreckStripe", (0.85, 0.32, 0.06), wear=1.0, panel=1.0, panel_scale=2.6, grime=0.8)
    m_dark = mat_metal("WreckFrame", (0.16, 0.16, 0.17), rough=0.55)
    m_glow = mat_emit("WreckSpark", (1.0, 0.45, 0.08), 9.0)
    root = group("Wreck", rot=(math.radians(14), math.radians(-8), math.radians(-28)))
    rnd = random.Random(3)
    off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), 0))
    bm = bmesh.new()
    nx, n = 30, 40
    rings = []
    for i in range(nx):
        x = -1.6 + 3.0 * i / (nx - 1)
        rings.append([bm.verts.new(p) for p in _hull_ring(x, n, taper=1.0 - 0.08 * max(0.0, -x - 0.8))])
    faces = []
    for i in range(nx - 1):
        for j in range(n):
            f = bm.faces.new((rings[i][j], rings[i][(j + 1) % n], rings[i + 1][(j + 1) % n], rings[i + 1][j]))
            faces.append((f, i, j))
    kill = []
    for f, i, j in faces:
        c = f.calc_center_median()
        a = 2 * math.pi * j / n
        cut = 0.55 + 0.55 * noise.noise(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, 0)) + off)
        breach = (Vector((c.x + 0.35, c.y * 0.8, (c.z - 0.6) * 1.6))).length < 0.42 + 0.15 * noise.noise(c * 4 + off)
        if c.x > cut or (breach and c.z > 0.2):
            kill.append(f)
        elif -1.05 < c.x < -0.8:
            f.material_index = 1
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    for v in bm.verts:  # crumple plates near the tear
        if v.co.x > 0.1:
            k = (v.co.x - 0.1) * 0.35
            v.co += Vector((noise.noise(v.co * 3 + off) * k, 0, 0)) + v.co.normalized() * noise.noise(v.co * 5) * k * 0.5
    hull = bm_to_obj("WreckHull", bm, [m_hull, m_stripe], sharp_angle=50)
    solidify(hull, 0.045, -1.0)
    hull.parent = root
    # ribs (some snapped) and stringers inside the hull
    for k, x in enumerate((-1.25, -0.75, -0.25, 0.25, 0.7)):
        pts = _hull_ring(x, 48, w=0.74, h=0.53)
        skip = set(range(rnd.randint(4, 14), rnd.randint(20, 34))) if x > 0 else set()
        rb = bmesh.new()
        for j in range(48):
            if j in skip or (j + 1) % 48 in skip:
                continue
            p0, p1 = Vector(pts[j]), Vector(pts[(j + 1) % 48])
            q0, q1 = p0 * Vector((1, 0.86, 0.86)), p1 * Vector((1, 0.86, 0.86))
            vs = [rb.verts.new(p + Vector((dx, 0, 0))) for dx in (-0.04, 0.04) for p in (p0, p1, q1, q0)]
            for quad in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
                rb.faces.new([vs[q] for q in quad])
        bmesh.ops.remove_doubles(rb, verts=rb.verts, dist=1e-4)
        bm_to_obj(f"Rib{k}", rb, [m_dark], sharp_angle=40).parent = root
    for a in (35, 145, 215, 325):
        ar = math.radians(a)
        y, z = 0.66 * math.cos(ar), 0.47 * math.sin(ar)
        beam(f"Stringer{a}", (-1.5, y, z), (0.35 + rnd.uniform(0, 0.4), y, z), 0.05, 0.05, m_dark, parent=root)
    # reactor conduit glowing inside + spilled cables
    cyl("Conduit", 0.12, 1.6, loc=(-0.4, 0, -0.18), rot=(0, math.radians(90), 0), mat=m_dark, parent=root)
    cyl("ConduitGlow", 0.08, 1.2, loc=(-0.3, 0, -0.18), rot=(0, math.radians(90), 0), mat=m_glow, parent=root)
    cable_mats = [mat_paint("CableRed", (0.6, 0.06, 0.04), wear=0.2), mat_paint("CableYel", (0.8, 0.6, 0.05), wear=0.2),
                  mat_metal("CableBlk", (0.05, 0.05, 0.05), rough=0.6)]
    for c in range(6):
        y0, z0 = rnd.uniform(-0.35, 0.35), rnd.uniform(-0.3, 0.25)
        pts = [(0.0, y0, z0), (0.55, y0 * 1.2, z0 - 0.05), (1.0 + rnd.uniform(0, 0.3), y0 + rnd.uniform(-0.4, 0.4), z0 - 0.35),
               (1.25 + rnd.uniform(0, 0.4), y0 + rnd.uniform(-0.6, 0.6), z0 - rnd.uniform(0.5, 0.9))]
        tube(f"Cable{c}", pts, rnd.uniform(0.018, 0.035), cable_mats[c % 3], parent=root)
        if c % 2 == 0:
            ico(f"CableSpark{c}", 0.035, 2, loc=pts[-1], mat=m_glow, parent=root)
    # torn plates drifting away
    for d in range(5):
        pb = bmesh.new()
        bmesh.ops.create_grid(pb, x_segments=6, y_segments=4, size=0.5)
        for v in pb.verts:
            v.co.z += math.sin(v.co.x * 3) * 0.08 + noise.noise(v.co * 4 + off) * 0.05
            v.co.x *= rnd.uniform(0.6, 1.1)
        plate = bm_to_obj(f"Plate{d}", pb, [m_hull])
        solidify(plate, 0.035)
        place(plate, (1.4 + rnd.uniform(-0.2, 0.5), rnd.uniform(-1.0, 1.0), rnd.uniform(-0.6, 0.6)),
              (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3)), rnd.uniform(0.35, 0.6), root)
    # dead engine bell at the stern
    lathe("Nozzle", ring_loop([(0.3, 0.0), (0.42, -0.35), (0.36, -0.35), (0.24, 0.0)]), 40, m_dark,
          loc=(-1.6, 0, 0), rot=(0, math.radians(90), 0), parent=root)
    sparks("WreckSparks", 30, (1.0, 0, 0), 0.35, 0.02, m_glow, seed=8, parent=root)
    return {"fill": 0.86}


# --------------------------------------------------------------------------------------------
# Star beacon
# --------------------------------------------------------------------------------------------
def build_star_beacon():
    m_paint = mat_paint("BeaconPaint", (0.82, 0.84, 0.86), wear=0.5, panel=1.0, panel_scale=3.2)
    m_dark = mat_metal("BeaconDark", (0.1, 0.11, 0.13), rough=0.35)
    m_haz = mat_hazard("BeaconHaz", scale=9)
    m_lens_c = mat_emit("LensCyan", (0.2, 0.85, 1.0), 9.0)
    m_lens_a = mat_emit("LensAmber", (1.0, 0.6, 0.12), 9.0)
    m_glass = mat_glass("BeaconGlass", (0.8, 0.95, 1.0), rough=0.02)
    m_red = mat_emit("BlinkRed", (1.0, 0.1, 0.08), 12.0)
    root = group("Beacon", rot=(math.radians(6), 0, math.radians(18)))
    body = [(0, -1.35), (0.14, -1.35), (0.3, -1.2), (0.34, -0.95), (0.26, -0.88), (0.26, -0.2), (0.44, -0.12),
            (0.46, 0.08), (0.3, 0.16), (0.3, 0.52), (0.5, 0.6), (0.52, 0.7), (0.36, 0.74), (0, 0.74)]
    lathe("BeaconBody", body, 64, m_paint, bev=0.012, parent=root)
    cyl("HazBand", 0.268, 0.22, loc=(0, 0, -0.55), mat=m_haz, segs=64, parent=root)
    cyl("CollarDark", 0.47, 0.06, loc=(0, 0, -0.02), mat=m_dark, segs=64, parent=root)
    # lens turret: 8 housings around a glass crown with a hot core
    turret = group("Turret", (0, 0, 0.74), (0, 0, math.radians(10)))
    turret.parent = root
    lathe("TurretBase", [(0, 0), (0.42, 0), (0.4, 0.22), (0.3, 0.26), (0, 0.26)], 48, m_dark, bev=0.01, parent=turret)
    for i in range(8):
        a = 2 * math.pi * i / 8
        d = Vector((math.cos(a), math.sin(a), 0))
        h = box(f"LensHood{i}", (0.16, 0.2, 0.2), mat=m_paint, bev=0.015, parent=turret)
        h.location = d * 0.42 + Vector((0, 0, 0.12))
        h.rotation_euler = (0, 0, a)
        lens = cyl(f"Lens{i}", 0.075, 0.05, mat=m_lens_c if i % 2 == 0 else m_lens_a, segs=24, parent=turret)
        lens.location = d * 0.52 + Vector((0, 0, 0.12))
        lens.rotation_euler = (0, math.radians(90), a)
    uvsphere("CrownGlass", 0.26, loc=(0, 0, 0.3), mat=m_glass, segs=48, rings=24, parent=turret)
    ico("CrownCore", 0.13, 3, loc=(0, 0, 0.3), mat=m_lens_c, parent=turret)
    # sweeping light beam from the lens array
    beam_m = mat_fakevol("BeamVol", (0.35, 0.85, 1.0), strength=3.0, power=1.5, noise_scale=2, noise_amt=0.3,
                         opacity=0.55, axis=(2, 0.0, 1.0))
    bm_obj = lathe("Beam", [(0.0, 0.0), (0.07, 0.02), (0.38, 1.0), (0.0, 1.02)], 32, beam_m, parent=turret)
    bm_obj.location = (0.55, 0, 0.12)
    bm_obj.rotation_euler = (0, math.radians(90), 0)
    bm_obj.scale = (1, 1, 1.25)
    bm_obj["noframe"] = True
    # antennae with red blinkers + side dish
    for i, (x, y, hgt) in enumerate(((0.18, 0.12, 0.75), (-0.2, 0.05, 0.55), (0.02, -0.2, 0.42))):
        cyl(f"Ant{i}", 0.012, hgt, loc=(x, y, 1.0 + hgt / 2), mat=m_dark, segs=8, parent=root)
        ico(f"AntTip{i}", 0.035, 2, loc=(x, y, 1.0 + hgt), mat=m_red, parent=root)
    beam("DishArm", (0.3, 0, 0.35), (0.72, -0.1, 0.5), 0.05, 0.05, m_dark, parent=root)
    dish = lathe("Dish", [(0, 0), (0.1, 0.005), (0.22, 0.04), (0.24, 0.05), (0.22, 0.055), (0.1, 0.02), (0, 0.015)], 40, m_paint, parent=root)
    dish.location = (0.74, -0.1, 0.5)
    dish.rotation_euler = (math.radians(70), 0, math.radians(-60))
    # solar wings + stabiliser fins + thruster glow
    for s in (-1, 1):
        beam(f"WingArm{s}", (s * 0.28, 0, -0.45), (s * 0.62, 0, -0.45), 0.05, 0.05, m_dark, parent=root)
        box(f"Wing{s}", (0.62, 0.025, 0.34), loc=(s * 0.95, 0, -0.45), mat=mat_solar(f"Solar{s}"), bev=0.004, parent=root)
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.5
        f = box(f"Fin{i}", (0.05, 0.42, 0.32), mat=m_paint, bev=0.012, parent=root)
        f.location = (math.cos(a) * 0.4, math.sin(a) * 0.4, -1.12)
        f.rotation_euler = (math.radians(-12), 0, a + math.pi / 2)
    cyl("ThrusterGlow", 0.1, 0.04, loc=(0, 0, -1.37), mat=m_lens_c, segs=24, parent=root)
    return {"fill": 0.88}


# --------------------------------------------------------------------------------------------
# Forge crucible
# --------------------------------------------------------------------------------------------
def build_forge_crucible():
    m_pot = mat_hot("CruciblePot")
    m_band = mat_metal("CrucBand", (0.55, 0.42, 0.25), rough=0.35)
    m_frame = mat_paint("CrucFrame", (0.22, 0.24, 0.28), wear=0.8, panel=1.0, panel_scale=3)
    m_haz = mat_hazard("CrucHaz", scale=8)
    m_molten = mat_molten("Molten")
    m_glow = mat_emit("CrucGlow", (1.0, 0.45, 0.06), 10.0)
    m_pipe = mat_metal("CrucPipe", (0.45, 0.46, 0.5), rough=0.3)
    root = group("Crucible", rot=(0, 0, math.radians(-20)))
    pot = group("Pot", (0, 0, 0.35), (math.radians(-12), 0, 0))
    pot.parent = root
    prof = [(0.0, -0.62), (0.5, -0.62), (0.76, -0.42), (0.88, 0.05), (0.94, 0.48), (1.02, 0.52), (1.02, 0.6),
            (0.86, 0.6), (0.8, 0.45), (0.72, 0.0), (0.0, -0.05)]
    lathe("PotShell", prof, 72, m_pot, bev=0.012, parent=pot)
    lathe("Melt", [(0, 0.36), (0.83, 0.36), (0.83, 0.3), (0, 0.3)], 72, m_molten, parent=pot)
    for z, r in ((-0.25, 0.83), (0.2, 0.93)):
        lathe(f"Band{z}", ring_loop([(r - 0.02, z - 0.06), (r + 0.05, z - 0.06), (r + 0.06, z + 0.06), (r - 0.02, z + 0.06)]), 72, m_band, parent=pot)
        for k in range(18):
            a = 2 * math.pi * k / 18
            ico(f"Rivet{z}_{k}", 0.018, 1, loc=((r + 0.06) * math.cos(a), (r + 0.06) * math.sin(a), z), mat=m_band, parent=pot)
    # pour spout + molten stream into an ingot mould
    box("Spout", (0.3, 0.18, 0.08), loc=(0, -1.0, 0.56), rot=(math.radians(-20), 0, 0), mat=m_pot, parent=pot)
    tube("Stream", [(0, -1.12, 0.52), (0, -1.25, 0.3), (0, -1.3, -0.05), (0, -1.3, -0.55)], 0.035, m_glow, parent=root)
    box("Mould", (0.5, 0.36, 0.14), loc=(0, -1.3, -0.6), mat=m_frame, parent=root)
    box("MouldMelt", (0.4, 0.26, 0.02), loc=(0, -1.3, -0.52), mat=m_molten, bev=0.0, parent=root)
    # trunnion yoke + base
    for s in (-1, 1):
        cyl(f"Trunnion{s}", 0.13, 0.3, loc=(s * 1.08, 0, 0.35), rot=(0, math.radians(90), 0), mat=m_band, parent=root)
        beam(f"YokeArm{s}", (s * 1.25, 0, -0.75), (s * 1.25, 0, 0.45), 0.2, 0.32, m_frame, parent=root)
        box(f"YokeCap{s}", (0.24, 0.4, 0.2), loc=(s * 1.25, 0, 0.45), mat=m_haz, parent=root)
    lathe("Base", [(0, -1.0), (1.55, -1.0), (1.6, -0.9), (1.5, -0.78), (1.2, -0.74), (0, -0.74)], 8, m_frame,
          rot=(0, 0, math.radians(22.5)), bev=0.02, sharp=20, parent=root)
    for k in range(8):
        a = 2 * math.pi * k / 8
        box(f"Vent{k}", (0.32, 0.03, 0.06), loc=(1.42 * math.cos(a), 1.42 * math.sin(a), -0.84), rot=(0, 0, a + math.pi / 2),
            mat=m_glow, bev=0.0, parent=root)
    for k, (a0, a1) in enumerate(((200, 230), (300, 330), (100, 130))):
        r0, r1 = math.radians(a0), math.radians(a1)
        pts = [(1.45 * math.cos(r0), 1.45 * math.sin(r0), -0.74), (1.5 * math.cos(r0), 1.5 * math.sin(r0), -0.2),
               (1.15 * math.cos(r1), 1.15 * math.sin(r1), 0.2), (0.95 * math.cos(r1), 0.95 * math.sin(r1), 0.05)]
        tube(f"Pipe{k}", pts, 0.05, m_pipe, parent=root)
        cyl(f"Flange{k}", 0.08, 0.05, loc=pts[0], mat=m_band, parent=root)
    heat = mat_fakevol("HeatHaze", (1.0, 0.45, 0.1), strength=3.0, power=2.0, noise_scale=3, opacity=0.45, axis=(2, 0.0, 1.0))
    hz = uvsphere("Haze", 0.75, loc=(0, 0.1, 0.85), mat=heat, segs=32, rings=16, scale=(1, 1, 0.8), parent=root)
    hz["noframe"] = True
    sparks("Embers", 40, (0, 0.05, 1.15), 0.4, 0.02, mat_emit("Ember", (1.0, 0.6, 0.15), 12.0), seed=4,
           parent=root, bias=(0, 0, 0.6))
    return {"fill": 0.86}


# --------------------------------------------------------------------------------------------
# Quantum cube
# --------------------------------------------------------------------------------------------
def _qblock(name, size, mats):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=size)
    faces = list(bm.faces)
    r1 = bmesh.ops.inset_individual(bm, faces=faces, thickness=size * 0.12, depth=0.0)
    r2 = bmesh.ops.inset_individual(bm, faces=faces, thickness=size * 0.05, depth=-size * 0.04)
    for f in r2['faces']:
        f.material_index = 1
    for f in faces:
        f.material_index = 2
    obj = bm_to_obj(name, bm, mats, sharp_angle=30)
    bevel(obj, size * 0.02, 2, angle=60)
    return obj


def mat_circuit(name, base=(0.05, 0.055, 0.065), glow=(0.1, 1.0, 0.85)):
    nb = NB(name)
    co = nb.coord('Object')
    vor = nb.voronoi(nb.vmath('MULTIPLY', co, (1, 1, 1)), scale=9, feature='DISTANCE_TO_EDGE')
    grid = nb.n("ShaderNodeTexBrick", ins={'Vector': co, 'Scale': 14, 'Mortar Size': 0.006, 'Brick Width': 0.6, 'Row Height': 0.3})
    traces = nb.math('MAXIMUM', nb.ramp(vor, [(0.008, (1, 1, 1)), (0.02, (0, 0, 0))]), grid.outputs['Fac'])
    traces = nb.math('MULTIPLY', traces, nb.ramp(nb.noise(co, scale=3), [(0.45, (0, 0, 0)), (0.55, (1, 1, 1))]))
    col = nb.mix(traces, base, (0.25, 0.22, 0.12))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=0.9, Roughness=0.25, Emission_Color=glow,
                           Emission_Strength=nb.math('MULTIPLY', traces, 3.0), Normal=nb.bump(traces, 0.2, 0.01)))


def build_quantum_cube():
    m_frame = mat_metal("QFrame", (0.13, 0.14, 0.17), rough=0.28, edge_bright=0.55)
    m_groove = mat_emit("QGroove", (0.1, 1.0, 0.82), 8.0)
    m_plate = mat_circuit("QPlate")
    m_core = mat_emit("QCore", (0.4, 1.0, 0.95), 14.0)
    root = group("QCube", rot=(math.radians(18), math.radians(-12), math.radians(40)))
    s, gap = 0.52, 0.07
    step = s + gap
    rnd = random.Random(12)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for k in (-1, 0, 1):
                if i == j == k == 0:
                    continue
                blk = _qblock(f"QB{i}{j}{k}", s, [m_frame, m_groove, m_plate])
                p = Vector((i, j, k)) * step
                if (i, j, k) == (1, -1, 1):
                    p += Vector((1, -1, 1)).normalized() * 0.45
                    blk.rotation_euler = (0.25, -0.2, 0.3)
                elif (i, j, k) in ((0, -1, 1), (1, 0, 1)):
                    p += Vector((i, j, k)).normalized() * 0.14
                blk.location = p
                blk.parent = root
    ico("QCoreSphere", 0.42, 3, mat=m_core, parent=root)
    for f in range(9):
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()
        sz = rnd.uniform(0.06, 0.13)
        frag = crystal(f"QFrag{f}", r=sz, h=sz * 1.2, tip=sz * 0.7, sides=4, mat=m_frame, seed=f)
        frag.location = d * rnd.uniform(1.25, 1.55)
        frag.rotation_euler = (rnd.uniform(0, 6), rnd.uniform(0, 6), rnd.uniform(0, 6))
        frag.parent = root
        ico(f"QFragGlow{f}", sz * 0.35, 1, loc=frag.location, mat=m_groove, parent=root)
    sparks("QMotes", 40, (0, 0, 0), 0.9, 0.018, mat_emit("QMote", (0.4, 1.0, 0.9), 10), seed=5, parent=root)
    return {"fill": 0.84}


# --------------------------------------------------------------------------------------------
# Orbital foundry
# --------------------------------------------------------------------------------------------
def _arm(name, base, elbow, tip, mats, parent):
    m_arm, m_joint, m_glow = mats
    cyl(f"{name}Base", 0.09, 0.12, loc=base, mat=m_joint, parent=parent)
    beam(f"{name}Upper", base, elbow, 0.08, 0.1, m_arm, parent=parent)
    ico(f"{name}Elbow", 0.07, 2, loc=elbow, mat=m_joint, parent=parent)
    beam(f"{name}Fore", elbow, tip, 0.06, 0.07, m_arm, parent=parent)
    d = (Vector(tip) - Vector(elbow)).normalized()
    beam(f"{name}Torch", tip, Vector(tip) + d * 0.12, 0.035, 0.035, m_joint, parent=parent)
    ico(f"{name}Weld", 0.05, 2, loc=Vector(tip) + d * 0.16, mat=m_glow, parent=parent)
    sparks(f"{name}Sparks", 14, Vector(tip) + d * 0.18, 0.06, 0.012, m_glow, seed=len(name), parent=parent)


def build_orbital_foundry():
    m_hull = mat_paint("FoundHull", (0.8, 0.8, 0.78), wear=0.45, panel=1.0, panel_scale=3.5)
    m_amber = mat_paint("FoundAmber", (0.95, 0.55, 0.08), wear=0.6)
    m_dark = mat_metal("FoundDark", (0.12, 0.13, 0.15), rough=0.4)
    m_solar = mat_solar("FoundSolar")
    m_weld = mat_emit("FoundWeld", (0.6, 0.85, 1.0), 14.0)
    m_rad = mat_hot("FoundRadiator", metal=(0.2, 0.2, 0.22), z0=-0.1, z1=0.45)
    m_ship = mat_paint("FoundShip", (0.25, 0.35, 0.5), wear=0.3, panel=1.0, panel_scale=4)
    root = group("Foundry", rot=(0, 0, math.radians(-15)))
    # hub
    hub = [(0, -0.5), (0.3, -0.5), (0.42, -0.38), (0.42, -0.12), (0.5, -0.08), (0.5, 0.08), (0.42, 0.12), (0.42, 0.38),
           (0.3, 0.5), (0, 0.5)]
    lathe("Hub", hub, 48, m_hull, bev=0.01, parent=root)
    cyl("HubBand", 0.505, 0.1, mat=m_amber, segs=48, parent=root)
    cyl("Dock", 0.16, 0.25, loc=(0, 0.5, 0.0), rot=(math.radians(90), 0, 0), mat=m_dark, parent=root)
    lathe("DockRing", ring_loop([(0.17, -0.03), (0.22, -0.03), (0.22, 0.03), (0.17, 0.03)]), 32, m_amber,
          loc=(0, 0.63, 0), rot=(math.radians(90), 0, 0), parent=root)
    # spine truss + solar arrays
    truss("Spine", (-1.9, 0, 0), (1.9, 0, 0), width=0.14, segs=20, mat=m_dark, parent=root)
    for s in (-1, 1):
        for t in (-1, 1):
            box(f"Solar{s}{t}", (0.55, 0.62, 0.02), loc=(s * 1.55, t * 0.42, 0), mat=m_solar, bev=0.004, parent=root)
        cyl(f"SolarMount{s}", 0.06, 0.2, loc=(s * 1.55, 0, 0), mat=m_hull, parent=root)
        ico(f"NavLight{s}", 0.04, 2, loc=(s * 1.92, 0, 0.05),
            mat=mat_emit(f"Nav{s}", (1.0, 0.1, 0.08) if s < 0 else (0.1, 1.0, 0.3), 12), parent=root)
    for k in range(3):
        box(f"Radiator{k}", (0.02, 0.36, 0.42), loc=(-0.2 + k * 0.2, 0, 0.72), mat=m_rad, bev=0.004, parent=root)
    # construction bay frame in front of the hub with a half-built hull
    bay = group("Bay", (0, -1.05, 0))
    bay.parent = root
    for (a, b) in (((-0.9, 0, -0.42), (0.9, 0, -0.42)), ((-0.9, 0, 0.42), (0.9, 0, 0.42)),
                   ((-0.9, 0, -0.42), (-0.9, 0, 0.42)), ((0.9, 0, -0.42), (0.9, 0, 0.42))):
        truss(f"BayT{a}{b}", a, b, width=0.09, segs=8, mat=m_amber, parent=bay)
    truss("BayLink", (0, 0.2, 0), (0, 0.65, 0), width=0.1, segs=3, mat=m_dark, parent=bay)
    for k, x in enumerate((-0.55, -0.3, -0.05, 0.2, 0.45)):
        rib = lathe(f"ShipRib{k}", ring_loop([(0.26, -0.015), (0.3, -0.015), (0.3, 0.015), (0.26, 0.015)]), 40,
                    m_dark, loc=(x, 0, 0), rot=(0, math.radians(90), 0), parent=bay)
        rib.scale = (1, 0.75, 1)
    skin = lathe("ShipSkin", [(0.0, -0.75), (0.2, -0.65), (0.3, -0.35), (0.3, 0.0)], 40, m_ship, arc=200,
                 loc=(0, 0, 0), rot=(0, math.radians(90), 0), parent=bay)
    skin.scale = (1, 0.75, 1)
    for s in (-1, 1):
        _arm(f"Arm{s}", (s * 0.4, -0.35, 0.3), (s * 0.55, -0.8, 0.55), (s * 0.22, -1.0, 0.3), (m_hull, m_dark, m_weld), root)
    return {"fill": 0.88}


# --------------------------------------------------------------------------------------------
# Warp gate
# --------------------------------------------------------------------------------------------
def build_warp_gate():
    m_hull = mat_paint("GateHull", (0.3, 0.34, 0.42), wear=0.7, panel=1.0, panel_scale=3)
    m_dark = mat_metal("GateDark", (0.1, 0.11, 0.13), rough=0.35)
    m_haz = mat_hazard("GateHaz", scale=10)
    m_coil = mat_emit("GateCoil", (0.15, 0.85, 1.0), 10.0)
    m_pipe = mat_metal("GatePipe", (0.6, 0.5, 0.3), rough=0.3)
    root = group("Gate", rot=(math.radians(68), 0, math.radians(-28)))
    sect = ring_loop([(1.42, -0.16), (1.7, -0.2), (1.78, -0.12), (1.78, 0.12), (1.7, 0.2), (1.42, 0.16), (1.38, 0.0)])
    n = 12
    for i in range(n):
        a = 360.0 / n * i
        seg = lathe(f"GateSeg{i}", sect, 10, m_hull, arc=360.0 / n - 3.0, bev=0.01, sharp=30, parent=root)
        seg.rotation_euler = (0, 0, math.radians(a + 1.5))
        ca = math.radians(a + 360.0 / n / 2)
        d = Vector((math.cos(ca), math.sin(ca), 0))
        em = box(f"Emitter{i}", (0.16, 0.34, 0.3), mat=m_dark, bev=0.015, parent=root)
        em.location = d * 1.4
        em.rotation_euler = (0, 0, ca)
        for f in (-0.08, 0.0, 0.08):
            fin = box(f"Coil{i}_{f}", (0.1, 0.025, 0.22), mat=m_coil, bev=0.0, parent=root)
            fin.location = d * 1.29 + Vector((-d.y, d.x, 0)) * f
            fin.rotation_euler = (0, 0, ca)
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.3
        d = Vector((math.cos(a), math.sin(a), 0))
        py = box(f"Pylon{i}", (0.42, 0.55, 0.6), mat=m_hull, bev=0.025, parent=root)
        py.location = d * 1.95
        py.rotation_euler = (0, 0, a)
        hz = box(f"PylonHaz{i}", (0.1, 0.57, 0.62), mat=m_haz, bev=0.0, parent=root)
        hz.location = d * 2.12
        hz.rotation_euler = (0, 0, a)
        nz = lathe(f"PylonNozzle{i}", ring_loop([(0.08, 0), (0.15, -0.22), (0.12, -0.22), (0.06, 0)]), 24, m_dark, parent=root)
        nz.location = d * 2.0 + Vector((0, 0, -0.3))
        ico(f"PylonLight{i}", 0.04, 2, loc=d * 2.2 + Vector((0, 0, 0.32)), mat=mat_emit(f"PL{i}", (1.0, 0.5, 0.1), 12), parent=root)
    lathe("Conduit", ring_loop([(1.8, -0.05), (1.86, -0.05), (1.86, 0.05), (1.8, 0.05)]), 96, m_pipe, parent=root)
    lathe("InnerRim", ring_loop([(1.33, -0.03), (1.38, -0.03), (1.38, 0.03), (1.33, 0.03)]), 96, m_coil, parent=root)
    lathe("Field", [(0, 0), (1.36, 0)], 128, mat_swirl("GateField"), parent=root)
    deep = lathe("FieldDeep", [(0, 0), (1.1, 0)], 96, mat_swirl("GateFieldDeep", twist=5.0, radius=1.1,
                 c_mid=(0.4, 0.2, 1.0), c_out=(0.05, 0.1, 0.5)), parent=root)
    deep.location = (0, 0, -0.25)
    sparks("GateMotes", 30, (0, 0, 0.1), 0.7, 0.02, m_coil, seed=6, parent=root)
    return {"fill": 0.9}


# --------------------------------------------------------------------------------------------
# Hydro dome
# --------------------------------------------------------------------------------------------
def _plant(bm, base, rnd, leaves=26, height=0.35, spread=0.18, leaf=0.09):
    for i in range(leaves):
        t = i / leaves
        a = i * 2.39996 + rnd.uniform(-0.2, 0.2)
        up = 0.25 + 0.75 * t
        p = Vector(base) + Vector((math.cos(a) * spread * (1 - t * 0.6), math.sin(a) * spread * (1 - t * 0.6), height * up))
        d = Vector((math.cos(a), math.sin(a), 0.6 + rnd.uniform(-0.2, 0.4))).normalized()
        side = Vector((-math.sin(a), math.cos(a), 0)) * leaf * 0.32
        ln = leaf * rnd.uniform(0.8, 1.3)
        v = [bm.verts.new(p), bm.verts.new(p + d * ln * 0.5 + side), bm.verts.new(p + d * ln + Vector((0, 0, -0.03))),
             bm.verts.new(p + d * ln * 0.5 - side)]
        bm.faces.new(v)


def mat_leaf(name):
    nb = NB(name)
    co = nb.coord('Object')
    col = nb.ramp(nb.noise(co, scale=6, detail=3), [(0.3, (0.02, 0.18, 0.04)), (0.55, (0.1, 0.48, 0.1)), (0.75, (0.35, 0.75, 0.15))])
    return nb.done(nb.bsdf(Base_Color=col, Roughness=0.45, Subsurface_Weight=0.3, Subsurface_Radius=(0.2, 0.6, 0.1),
                           Subsurface_Scale=0.05, Sheen_Weight=0.3))


def build_hydro_dome():
    m_base = mat_paint("DomeBase", (0.78, 0.8, 0.82), wear=0.45, panel=1.0, panel_scale=3)
    m_frame = mat_metal("DomeFrame", (0.75, 0.78, 0.82), rough=0.25)
    m_dark = mat_metal("DomeDark", (0.1, 0.11, 0.12), rough=0.4)
    m_soil = mat_paint("Soil", (0.09, 0.06, 0.04), wear=0.0, grime=0.9, rough=0.9, metallic_paint=0.0, noise_scale=20)
    m_leaf = mat_leaf("Leaf")
    m_fruit = mat_paint("Fruit", (0.95, 0.35, 0.06), wear=0.0, rough=0.3, metallic_paint=0.0)
    m_nutri = mat_emit("Nutrient", (0.15, 1.0, 0.6), 6.0)
    m_grow = mat_emit("GrowLight", (1.0, 0.45, 0.85), 10.0)
    root = group("Dome", rot=(0, 0, math.radians(20)))
    lathe("Base", [(0, -0.38), (1.4, -0.38), (1.55, -0.28), (1.58, -0.06), (1.42, 0.0), (1.34, 0.02), (0, 0.02)], 64,
          m_base, bev=0.01, parent=root)
    cyl("SoilBed", 1.28, 0.08, loc=(0, 0, 0.05), mat=m_soil, segs=64, parent=root)
    for k, r in enumerate((0.55, 1.0)):
        lathe(f"Channel{k}", ring_loop([(r, 0.08), (r + 0.04, 0.08), (r + 0.04, 0.1), (r, 0.1)]), 64, m_nutri, parent=root)
    rnd = random.Random(21)
    pb = bmesh.new()
    spots = [(0, 0, 0.09, 26, 0.75, 0.26, 0.16)]
    for k in range(7):
        a = 2 * math.pi * k / 7 + 0.3
        spots.append((math.cos(a) * 0.78, math.sin(a) * 0.78, 0.09, 22, rnd.uniform(0.28, 0.48), 0.16, 0.11))
    for k in range(10):
        a = 2 * math.pi * k / 10
        spots.append((math.cos(a) * 1.15, math.sin(a) * 1.15, 0.09, 12, rnd.uniform(0.14, 0.22), 0.09, 0.08))
    for k in range(5):
        a = 2 * math.pi * k / 5 + 0.9
        spots.append((math.cos(a) * 0.38, math.sin(a) * 0.38, 0.09, 16, rnd.uniform(0.2, 0.3), 0.12, 0.09))
    fruit = bmesh.new()
    for (x, y, z, n, h, sp, lf) in spots:
        _plant(pb, (x, y, z), rnd, n, h, sp, lf)
        if h > 0.25:
            for _ in range(3):
                q = Vector((x, y, z + h * rnd.uniform(0.4, 0.9))) + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0)) * sp * 0.6
                bmesh.ops.create_icosphere(fruit, subdivisions=2, radius=0.03, matrix=Matrix.Translation(q))
    plants = bm_to_obj("Plants", pb, [m_leaf])
    solidify(plants, 0.006, 0.0)
    plants.parent = root
    bm_to_obj("Fruit", fruit, [m_fruit]).parent = root
    tube("CenterStem", [(0, 0, 0.09), (0.02, 0.01, 0.4), (0, 0, 0.75)], 0.025, m_dark, parent=root)
    # dome: lat-long frame + thin glass
    for nm, mat, wire in (("DomeGlass", mat_glass_thin("DomeGlassM"), False), ("DomeFrame", m_frame, True)):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1.33)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-3], context='VERTS')
        o = bm_to_obj(nm, bm, [mat])
        o.location = (0, 0, 0.02)
        o.parent = root
        if wire:
            w = o.modifiers.new("Wire", 'WIREFRAME')
            w.thickness = 0.035
            w.use_even_offset = True
    lathe("GrowRing", ring_loop([(0.42, 1.18), (0.5, 1.18), (0.5, 1.21), (0.42, 1.21)]), 48, m_grow, parent=root)
    # airlock, legs, antenna
    cyl("Airlock", 0.24, 0.5, loc=(1.62, 0, -0.06), rot=(0, math.radians(90), 0), mat=m_base, parent=root)
    cyl("AirlockDoor", 0.17, 0.04, loc=(1.88, 0, -0.06), rot=(0, math.radians(90), 0), mat=m_dark, parent=root)
    ico("AirlockLight", 0.035, 2, loc=(1.82, 0, 0.2), mat=mat_emit("ALight", (0.2, 1.0, 0.4), 12), parent=root)
    for k in range(4):
        a = 2 * math.pi * k / 4 + 0.6
        beam(f"Leg{k}", (math.cos(a) * 1.1, math.sin(a) * 1.1, -0.38), (math.cos(a) * 1.35, math.sin(a) * 1.35, -0.75),
             0.08, 0.08, m_dark, parent=root)
    cyl("Mast", 0.015, 0.5, loc=(-1.2, 0.6, 0.25), mat=m_dark, segs=8, parent=root)
    ico("MastTip", 0.035, 2, loc=(-1.2, 0.6, 0.5), mat=mat_emit("MastL", (1.0, 0.1, 0.1), 12), parent=root)
    return {"fill": 0.86}


# --------------------------------------------------------------------------------------------
# Target drone
# --------------------------------------------------------------------------------------------
def build_target_drone():
    m_body = mat_target("DroneBody")
    m_dark = mat_metal("DroneDark", (0.08, 0.085, 0.1), rough=0.35)
    m_grey = mat_paint("DroneGrey", (0.3, 0.32, 0.36), wear=0.7, panel=1.0, panel_scale=4)
    m_haz = mat_hazard("DroneHaz", scale=12)
    m_jet = mat_emit("DroneJet", (0.25, 0.7, 1.0), 10.0)
    m_red = mat_emit("DroneRed", (1.0, 0.12, 0.06), 12.0)
    m_lens = mat_glass("DroneLens", (0.3, 0.05, 0.05), rough=0.02)
    root = group("Drone", rot=(math.radians(8), math.radians(-6), math.radians(25)))
    body = [(0, -0.36), (0.42, -0.34), (0.74, -0.2), (0.82, -0.04), (0.82, 0.04), (0.74, 0.16), (0.5, 0.28), (0, 0.32)]
    lathe("DroneBody", body, 72, m_body, bev=0.01, parent=root)
    lathe("RimBand", ring_loop([(0.8, -0.05), (0.86, -0.05), (0.86, 0.05), (0.8, 0.05)]), 72, m_haz, parent=root)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        plate = lathe(f"Armor{k}", ring_loop([(0.6, 0.18), (0.78, 0.06), (0.82, 0.1), (0.64, 0.24)]), 10, m_grey,
                      arc=50, bev=0.008, parent=root)
        plate.rotation_euler = (0, 0, a - math.radians(25))
        d = Vector((math.cos(a), math.sin(a), 0))
        beam(f"Strut{k}", d * 0.7, d * 1.35 + Vector((0, 0, 0.05)), 0.12, 0.1, m_grey, parent=root)
        duct = group(f"Duct{k}", d * 1.55 + Vector((0, 0, 0.05)), (0, 0, a))
        duct.parent = root
        lathe(f"DuctRing{k}", ring_loop([(0.3, -0.14), (0.38, -0.12), (0.4, 0.0), (0.38, 0.12), (0.3, 0.14), (0.28, 0.0)]),
              48, m_body, bev=0.006, parent=duct)
        cyl(f"Hub{k}", 0.08, 0.12, mat=m_dark, parent=duct)
        for b in range(7):
            bl = box(f"Blade{k}{b}", (0.2, 0.05, 0.012), mat=m_dark, bev=0.003, parent=duct)
            ba = 2 * math.pi * b / 7
            bl.location = (math.cos(ba) * 0.17, math.sin(ba) * 0.17, 0.02)
            bl.rotation_euler = (math.radians(25), 0, ba)
        cyl(f"JetGlow{k}", 0.27, 0.01, loc=(0, 0, -0.08), mat=m_jet, segs=40, parent=duct)
        ex = lathe(f"Exhaust{k}", [(0.0, 0.0), (0.24, 0.0), (0.12, -0.45), (0.0, -0.5)], 32,
                   mat_fakevol(f"ExhaustVol{k}", (0.3, 0.75, 1.0), 3.0, 1.6, 4, 0.4, 0.7, axis=(2, -0.5, 0.0)), parent=duct)
        ex.location = (0, 0, -0.1)
        ex["noframe"] = True
        ico(f"NavTip{k}", 0.03, 2, loc=(0.42, 0, 0), mat=m_red if k < 2 else mat_emit(f"NavG{k}", (0.15, 1.0, 0.35), 12), parent=duct)
    # sensor pod (single lens) and antennae
    uvsphere("SensorPod", 0.2, loc=(0.0, -0.55, -0.28), mat=m_grey, segs=32, rings=16, parent=root)
    cyl("SensorLens", 0.09, 0.06, loc=(0.0, -0.73, -0.3), rot=(math.radians(90), 0, 0), mat=m_lens, parent=root)
    ico("SensorLed", 0.045, 2, loc=(0.0, -0.72, -0.3), mat=m_red, parent=root)
    for s in (-1, 1):
        cyl(f"Antenna{s}", 0.012, 0.5, loc=(s * 0.25, 0.4, 0.5), rot=(math.radians(-15), s * 0.2, 0), mat=m_dark, segs=8, parent=root)
        ico(f"AntennaTip{s}", 0.03, 2, loc=(s * 0.3, 0.47, 0.74), mat=m_red, parent=root)
    cyl("TopHatch", 0.14, 0.06, loc=(0, 0, 0.33), mat=m_dark, segs=32, parent=root)
    return {"fill": 0.86}


BUILDERS = {
    "derelict_wreck": (build_derelict_wreck, {"elev": 30, "rim_a": (1.0, 0.5, 0.2), "rim_b": (0.3, 0.6, 1.0)}),
    "star_beacon": (build_star_beacon, {"elev": 18, "rim_a": (0.3, 0.85, 1.0), "rim_b": (1.0, 0.6, 0.2)}),
    "forge_crucible": (build_forge_crucible, {"elev": 36, "rim_a": (1.0, 0.45, 0.15), "rim_b": (0.3, 0.6, 1.0)}),
    "quantum_cube": (build_quantum_cube, {"elev": 24, "rim_a": (0.2, 1.0, 0.85), "rim_b": (0.5, 0.4, 1.0)}),
    "orbital_foundry": (build_orbital_foundry, {"elev": 38, "rim_a": (0.3, 0.8, 1.0), "rim_b": (1.0, 0.55, 0.2)}),
    "warp_gate": (build_warp_gate, {"elev": 20, "rim_a": (0.3, 0.8, 1.0), "rim_b": (0.6, 0.3, 1.0)}),
    "hydro_dome": (build_hydro_dome, {"elev": 34, "rim_a": (0.3, 1.0, 0.6), "rim_b": (1.0, 0.5, 0.8)}),
    "target_drone": (build_target_drone, {"elev": 46, "rim_a": (0.3, 0.75, 1.0), "rim_b": (1.0, 0.4, 0.15)}),
}
