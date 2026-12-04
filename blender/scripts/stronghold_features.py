"""
Stronghold map features: ore vein outcrop, thermal vent fissure, sealed alien-tech vault hatch.
Camera framing (ortho 2.55, target_z 0.36 / 0.34 / 0.40) matches the v2 bake so the canvas'
fixed feature offset still seats them on the hex.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector

import mega_kit as mk
import prop_kit as pk
import stronghold_kit as sk


def ground_rock(name, seed, radius, squash, mat, rough=0.2, craters=3, strata=0.0, sink=0.0, loc=(0, 0, 0),
                rot=0.0, subdiv=5):
    """Sculpted rock clipped flat at z=0 so it sits on the hex like a half-buried outcrop."""
    o = pk.rock_mesh(name, seed, radius=radius, squash=squash, subdiv=subdiv, rough=rough, craters=craters,
                     strata=strata, mat=mat)
    me = o.data
    lx, ly, lz = loc
    c, s = math.cos(rot), math.sin(rot)
    for v in me.vertices:
        x, y, z = v.co
        x, y = x * c - y * s + lx, x * s + y * c + ly
        v.co = (x, y, max(0.0, z - sink + lz))
    me.update()
    return o


def m_vein_rock(name, base, dark, vein, vein_emit, scale=3.0, width=0.06, emit_str=4.0):
    """Basalt with ridged metallic veins that glow from within."""
    nb = pk.NB(name)
    co = nb.coord('Object')
    n = nb.noise(co, scale=scale, detail=6, rough=0.55, distort=0.8)
    ridge = nb.math('ABSOLUTE', nb.math('SUBTRACT', n, 0.5))
    vmask = nb.math('SUBTRACT', 1.0, nb.math('DIVIDE', ridge, width), clamp=True)
    vmask = nb.math('POWER', vmask, 1.6)
    grain = nb.noise(co, scale=24.0, detail=8, rough=0.65)
    rock = nb.mix(grain, dark, base)
    rock = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1.0, nb.ao(0.12)), 0.8), rock, (0.005, 0.005, 0.008))
    col = nb.mix(vmask, rock, vein)
    return nb.done(nb.bsdf(Base_Color=col, Metallic=nb.math('MULTIPLY', vmask, 0.95),
                           Roughness=nb.math('SUBTRACT', 0.82, nb.math('MULTIPLY', vmask, 0.6)),
                           Emission_Color=vein_emit,
                           Emission_Strength=nb.math('MULTIPLY', nb.math('POWER', vmask, 3.0), emit_str),
                           Normal=nb.bump(nb.math('ADD', grain, nb.math('MULTIPLY', vmask, 0.6)), 0.45, 0.01)))


def m_lava_rock(name, base, dark, hot, scale=7.0, emit_str=8.0, hot_r=(0.12, 0.42)):
    """Scorched rock with glowing magma cracks (voronoi edges, hotter low down)."""
    nb = pk.NB(name)
    co = nb.coord('Object')
    vo = nb.voronoi(co, scale=scale, feature='DISTANCE_TO_EDGE')
    crack = nb.math('SUBTRACT', 1.0, nb.math('DIVIDE', vo, 0.035), clamp=True)
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    low = nb.n("ShaderNodeMapRange", ins={0: sep.outputs['Z'], 1: 0.0, 2: 0.22, 3: 1.0, 4: 0.15}).outputs[0]
    rad = nb.vmath('LENGTH', nb.n("ShaderNodeCombineXYZ", ins={0: sep.outputs['X'], 1: sep.outputs['Y']}).outputs[0])
    near = nb.n("ShaderNodeMapRange", ins={0: rad, 1: hot_r[0], 2: hot_r[1], 3: 1.0, 4: 0.0}).outputs[0]
    heat = nb.math('MULTIPLY', nb.math('MULTIPLY', nb.math('POWER', crack, 2.0), low), near)
    grain = nb.noise(co, scale=20.0, detail=8, rough=0.6)
    col = nb.mix(grain, dark, base)
    col = nb.mix(nb.math('MULTIPLY', near, 0.45), col, (0.22, 0.05, 0.02))  # heat-stained near the throat
    col = nb.mix(heat, col, hot)
    return nb.done(nb.bsdf(Base_Color=col, Roughness=0.78, Emission_Color=hot,
                           Emission_Strength=nb.math('MULTIPLY', heat, emit_str),
                           Normal=nb.bump(nb.math('SUBTRACT', grain, crack), 0.5, 0.01)))


# ----------------------------------------------------------------------------- ore vein

def bake_ore_vein():
    sk.reset_iso_scene(ortho_scale=2.55, target_z=0.36)
    rock = m_vein_rock("OreRock", (0.07, 0.065, 0.075), (0.015, 0.015, 0.02), (0.95, 0.62, 0.18), (1.0, 0.55, 0.08),
                       width=0.018, emit_str=2.5)
    rock2 = m_vein_rock("OreRock2", (0.06, 0.065, 0.08), (0.015, 0.018, 0.024), (0.35, 0.85, 1.0), (0.1, 0.7, 1.0),
                        scale=4.0, width=0.018, emit_str=2.0)
    ground_rock("OreMain", 3, 0.34, (1.25, 1.0, 1.0), rock, rough=0.24, craters=2, strata=0.03,
                loc=(0.02, 0.04, 0.0), rot=0.3, sink=0.1)
    ground_rock("OreL", 7, 0.22, (1.1, 0.95, 0.9), rock2, rough=0.26, craters=1, loc=(-0.38, -0.12, 0.0),
                rot=1.1, sink=0.06)
    ground_rock("OreR", 11, 0.2, (1.2, 1.0, 0.95), rock, rough=0.26, craters=1, loc=(0.4, -0.06, 0.0),
                rot=2.0, sink=0.05)
    ground_rock("OreB", 17, 0.12, (1.0, 1.0, 0.8), rock2, rough=0.26, craters=0, loc=(0.18, 0.3, 0.0), sink=0.02)
    gold = pk.mat_glass("GoldCrystal", (1.0, 0.72, 0.25), rough=0.05)
    gold_core = sk.m_emit("GoldCore", (1.0, 0.6, 0.1), 5.0)
    cyan = pk.mat_glass("CyanCrystal", (0.4, 0.9, 1.0), rough=0.04)
    cyan_core = sk.m_emit("CyanCore", (0.1, 0.75, 1.0), 4.0)
    rnd = random.Random(5)
    clusters = [((0.02, 0.02, 0.2), gold, gold_core, 0.48, 7), ((-0.36, -0.14, 0.13), cyan, cyan_core, 0.36, 5),
                ((0.38, -0.08, 0.12), gold, gold_core, 0.32, 4), ((0.2, 0.28, 0.07), cyan, cyan_core, 0.2, 3)]
    k = 0
    for (cx, cy, cz), shell, core, h0, n in clusters:
        for i in range(n):
            h = h0 * (1.0 if i == 0 else rnd.uniform(0.45, 0.8))
            r = h * rnd.uniform(0.2, 0.26)
            o = pk.crystal(f"Crys{k}", r=r, h=h, tip=h * 0.3, sides=6, mat=shell if i % 2 == 0 else core, seed=k)
            tilt = (0.0, 0.0, 0.0) if i == 0 else (rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.35), rnd.uniform(0, 6))
            o.location = (cx + rnd.uniform(-0.06, 0.06), cy + rnd.uniform(-0.05, 0.05), cz - 0.03)
            o.rotation_euler = tilt
            k += 1
    # loose ore nuggets + metallic chips scattered around the base
    mb = sk.MB(2)
    nug = pk.mat_metal("Nugget", (0.9, 0.62, 0.22), rough=0.3)
    for i in range(26):
        a, d = rnd.uniform(0, math.tau), rnd.uniform(0.25, 0.6)
        x, y = math.cos(a) * d * 1.05, math.sin(a) * d * 0.75
        mb.sphere(rnd.uniform(0.012, 0.03), loc=(x, y, 0.01), mat=nug if i % 3 == 0 else rock, segs=6, rings=4)
    mb.finish("Nuggets", smooth_angle=20.0)
    sk.render_asset("feat_ore_vein", glow=0.6)


# ----------------------------------------------------------------------------- thermal vent

def bake_thermal_vent():
    sk.reset_iso_scene(ortho_scale=2.55, target_z=0.34)
    lava = m_lava_rock("VentRock", (0.09, 0.07, 0.07), (0.025, 0.02, 0.022), (1.0, 0.36, 0.04))
    # cracked mound split by a central fissure: rock slabs pushed apart around a magma throat
    slabs = [(0.0, 0.3, (1.0, 0.75, 1.15)), (2.1, 0.28, (1.05, 0.7, 1.05)), (4.2, 0.29, (0.95, 0.8, 1.0))]
    for i, (a, r, sq) in enumerate(slabs):
        off = 0.3
        ground_rock(f"Slab{i}", 21 + i, r, sq, lava, rough=0.2, craters=1, strata=0.03,
                    loc=(math.cos(a + 0.5) * off, math.sin(a + 0.5) * off * 0.85, 0.0), rot=a, sink=0.04)
    ground_rock("Rim", 31, 0.6, (1.0, 0.82, 0.12), lava, rough=0.12, craters=0, sink=0.02, subdiv=5)
    magma = mk.star_surface("Magma", strength=2.2)
    mb = sk.MB(4)
    mb.cyl(0.17, 0.06, 32, loc=(0.0, 0.0, 0.08), mat=magma)
    mb.finish("MagmaThroat")
    # heat shimmer + steam column: stacked fake-volume puffs drifting up and leaning with the wind
    steam = sk.m_fakevol("Steam", (0.75, 0.72, 0.7), strength=0.9, power=1.4, noise_scale=4.0, opacity=0.75)
    glow = sk.m_fakevol("HeatGlow", (1.0, 0.35, 0.06), strength=1.2, power=2.2, noise_scale=3.0, opacity=0.6)
    rnd = random.Random(8)
    for i in range(7):
        t = i / 6
        r = 0.09 + t * 0.1
        z = 0.2 + t * 0.5
        o = pk.uvsphere(f"Puff{i}", r, loc=(t * 0.12 + rnd.uniform(-0.02, 0.02), t * 0.05, z), mat=steam,
                        segs=32, rings=16, scale=(1.0, 1.0, 0.8))
        o["noframe"] = True
    pk.uvsphere("Glow", 0.16, loc=(0.0, 0.0, 0.16), mat=glow, segs=32, rings=16, scale=(1.3, 1.1, 0.7))
    # ember sparks
    ember = sk.m_emit("Ember", (1.0, 0.5, 0.1), 8.0)
    pk.sparks("Sparks", 18, (0.04, 0.02, 0.36), 0.08, 0.008, ember, seed=3, bias=(0.08, 0.04, 0.25))
    sk.render_asset("feat_thermal_vent", glow=0.7)


# ----------------------------------------------------------------------------- ancient vault

def bake_ancient_vault():
    """Sealed alien-tech bunker hatch half-buried in rock (purely technological — no temple motifs)."""
    sk.reset_iso_scene(ortho_scale=2.55, target_z=0.40)
    P = sk.palette()
    alloy = mk.circuit_metal("VaultAlloy", (0.12, 0.14, 0.2), (0.04, 0.05, 0.08), (0.15, 0.85, 1.0),
                             line_str=5.0, scale=7.0, density=0.5, metallic=0.85, rough=0.3)
    dark = sk.m_hull("VaultDark", (0.06, 0.07, 0.1), (0.02, 0.025, 0.035), metal=0.85, rough=0.32, panel=8.0)
    rockm = m_vein_rock("VaultRock", (0.1, 0.09, 0.085), (0.025, 0.024, 0.026), (0.16, 0.15, 0.14), (0, 0, 0),
                         scale=5.0, width=0.02, emit_str=0.0)
    seam = sk.m_emit("VaultSeam", (0.15, 0.85, 1.0), 6.0)
    amber = sk.m_emit("VaultAmber", (1.0, 0.62, 0.12), 6.0)

    # rock mound the bunker is buried in
    ground_rock("Mound", 41, 0.62, (1.12, 0.95, 0.42), rockm, rough=0.16, craters=2, strata=0.02, sink=0.0)
    for i, (x, y, r) in enumerate(((-0.6, -0.12, 0.11), (0.6, 0.16, 0.1), (0.34, -0.48, 0.08), (-0.42, 0.4, 0.09))):
        ground_rock(f"Boulder{i}", 50 + i, r, (1.2, 1.0, 0.8), rockm, rough=0.25, craters=0, loc=(x, y, 0.0),
                    rot=i * 1.3, sink=0.02)

    mb = sk.MB(6)
    H = 0.38  # hatch deck height
    # sloped hexagonal blast frame rising out of the rock, canted 8 deg toward the camera
    tilt = sk.mtx((0.0, -0.02, 0.0), (math.radians(-8), 0, 0))
    mb.loft([sk.hex_pts(0.56, 0.05, math.pi / 6), sk.hex_pts(0.53, 0.2, math.pi / 6),
             sk.hex_pts(0.43, H - 0.02, math.pi / 6)], mat=alloy, m=tilt)
    mb.loft([sk.hex_pts(0.42, H - 0.025, math.pi / 6), sk.hex_pts(0.4, H + 0.01, math.pi / 6)], mat=dark, m=tilt)
    # armoured rear bulkhead: stepped blocks around the back half with sensor slits
    mb.lathe([(0.4, H - 0.03), (0.55, H - 0.03), (0.52, H + 0.14), (0.42, H + 0.2), (0.4, H + 0.18)], 32,
             mat=dark, m=tilt, arc=(math.radians(25), math.radians(155)), cap=True)
    for k in range(7):
        a = math.radians(35 + k * 18.3)
        c, s = math.cos(a), math.sin(a)
        mb.box((0.012, 0.035, 0.08), m=tilt @ sk.mtx((c * 0.405, s * 0.405, H + 0.08), (0, 0, a)), mat=P["gunmetal"])
        mb.box((0.006, 0.03, 0.014), m=tilt @ sk.mtx((c * 0.4, s * 0.4, H + 0.14), (0, 0, a)),
               mat=amber if k == 3 else seam)
    # iris hatch: six petal plates around a central lock boss
    for k in range(6):
        a0 = k * math.tau / 6 + math.pi / 6
        a1 = a0 + math.tau / 6
        pts = [(0.05 * math.cos(a0 + 0.08), 0.05 * math.sin(a0 + 0.08)), (0.36 * math.cos(a0 + 0.03), 0.36 * math.sin(a0 + 0.03)),
               (0.36 * math.cos(a1 - 0.03), 0.36 * math.sin(a1 - 0.03)), (0.05 * math.cos(a1 - 0.08), 0.05 * math.sin(a1 - 0.08))]
        mb.loft([[(x, y, H) for x, y in pts], [(x * 0.97, y * 0.97, H + 0.03) for x, y in pts]],
                mat=P["hull_mid"] if k % 2 else alloy, m=tilt)
        am = (a0 + a1) / 2
        mb.box((0.18, 0.012, 0.006), m=tilt @ sk.mtx((math.cos(am) * 0.2, math.sin(am) * 0.2, H + 0.033), (0, 0, am)),
               mat=seam)
    mb.ring(0.05, 0.36, 0.008, 6, mat=seam, m=tilt @ sk.mtx((0, 0, H + 0.002), (0, 0, math.pi / 6)))
    mb.cyl(0.085, 0.05, 6, mat=dark, m=tilt @ sk.mtx((0, 0, H + 0.045), (0, 0, math.pi / 6)))
    mb.cyl(0.05, 0.02, 24, mat=amber, m=tilt @ sk.mtx((0, 0, H + 0.075)))
    # locking clamps on the front frame faces + conduits snaking into the rock
    for k in (3, 4, 5, 0):
        a = k * math.tau / 6
        c, s = math.cos(a), math.sin(a)
        mb.box((0.1, 0.16, 0.08), m=tilt @ sk.mtx((c * 0.45, s * 0.45, H - 0.05), (0, 0.5, a)), mat=P["gunmetal"])
        mb.box((0.03, 0.1, 0.012), m=tilt @ sk.mtx((c * 0.5, s * 0.5, H), (0, 0.5, a)),
               mat=amber if k % 3 == 0 else seam)
        mb.cyl(0.018, 0.05, 8, m=tilt @ sk.mtx((c * 0.41, s * 0.41, H + 0.02)), mat=P["steel"])
    for k, (a, l) in enumerate(((5.6, 0.3), (3.7, 0.28), (4.7, 0.22))):
        c, s = math.cos(a), math.sin(a)
        p0 = Vector((c * 0.5, s * 0.5, 0.18))
        p1 = Vector((c * (0.5 + l), s * (0.5 + l) * 0.8, 0.02))
        mb.beam(p0, p1, 0.05, mat=P["hull_dark"], round_=True)
        for t in (0.25, 0.55, 0.85):
            mb.cyl(0.034, 0.02, 12, m=sk.mtx(p0.lerp(p1, t)) @ sk.aim(p1 - p0), mat=seam if t == 0.55 else P["steel"])
    # twin angular sensor masts at the back corners (plain machinery: struts, emitters, status lights)
    for side in (-1, 1):
        b = Vector((side * 0.38, 0.32, H - 0.05))
        t = Vector((side * 0.33, 0.36, 0.68))
        mb.beam(b, t, 0.05, mat=alloy)
        mb.beam(b + Vector((side * 0.06, -0.02, 0)), t + Vector((0, 0, -0.12)), 0.02, mat=P["steel"])
        mb.box((0.06, 0.04, 0.05), loc=tuple(t), mat=dark)
        mb.sphere(0.018, loc=tuple(t + Vector((0, -0.025, 0.0))), mat=seam, segs=8, rings=4)
        sk.lights(mb, [b.lerp(t, 0.5) + Vector((0, -0.03, 0))], amber, 0.01)
    mb.finish("Bunker", bevel=0.004)
    sk.render_asset("feat_ancient_vault", glow=0.6)


def bake_all_features(names=None):
    for n, fn in (("feat_ore_vein", bake_ore_vein), ("feat_thermal_vent", bake_thermal_vent),
                  ("feat_ancient_vault", bake_ancient_vault)):
        if names is None or n in names:
            fn()
