"""
Hero skill-action props (12) for SkillAnimationStage: sculpted, PBR-shaded, Cycles-baked.

    blender --background --python blender/scripts/bake_props.py -- [kind ...] [--out DIR]

No kinds = all 12. Writes prop_<kind>.png (480x480, transparent) into public/assets/baked/props
(or --out); run scripts/compress_assets.py afterwards to convert to WebP.
Natural props live here; machined/tech props live in props_tech.py.
"""
import math
import os
import random
import sys

import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from prop_kit import (NB, setup_scene, render_prop, mat_emit, mat_paint, mat_metal, mat_glass, mat_fakevol,
                      rock_mesh, surface_point, crystal, orient, uvsphere, ico, lathe, box, tube, sparks,
                      bevel, solidify, bm_to_obj, place)
import props_tech

PROP_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "props"))


# --------------------------------------------------------------------------------------------
# Natural materials
# --------------------------------------------------------------------------------------------
def mat_rock(name, c1, c2, vein=None, vein_scale=1.6, vein_width=0.03, vein_emit=0.0, vein_metal=1.0,
             vein_rough=0.22, edge_light=(0.55, 0.52, 0.5)):
    nb = NB(name)
    co = nb.coord('Object')
    n1 = nb.noise(co, scale=2.2, detail=10, rough=0.6)
    base = nb.ramp(n1, [(0.3, tuple(c * 0.7 for c in c1)), (0.5, c1), (0.7, c2)])
    speck = nb.voronoi(co, scale=26, feature='F1', out='Distance')
    base = nb.mix(nb.math('LESS_THAN', speck, 0.08), base, tuple(c * 1.5 for c in c2))
    pt = nb.geo('Pointiness')
    cav = nb.ramp(pt, [(0.44, (0.25, 0.25, 0.25)), (0.5, (1, 1, 1)), (0.57, (1.7, 1.7, 1.7))])
    base = nb.mix(1.0, base, cav, blend='MULTIPLY')
    base = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1, nb.ao(0.5)), 0.85), base, (0.01, 0.01, 0.012))
    height = nb.math('ADD', nb.math('MULTIPLY', nb.noise(co, scale=14, detail=10, rough=0.7), 0.6),
                     nb.math('MULTIPLY', nb.voronoi(co, scale=7, out='Distance'), 0.5))
    rgh = nb.math('ADD', nb.math('MULTIPLY', n1, 0.2), 0.74)
    metal, emis = 0.0, (0, 0, 0)
    if vein is not None:
        vn = nb.noise(co, scale=vein_scale, detail=5, rough=0.55, distort=1.4)
        vd = nb.math('ABSOLUTE', nb.math('SUBTRACT', vn, 0.5))
        vmask = nb.ramp(vd, [(vein_width * 0.45, (1, 1, 1)), (vein_width, (0, 0, 0))])
        sparse = nb.ramp(nb.noise(co, scale=0.9, detail=2), [(0.42, (0, 0, 0)), (0.58, (1, 1, 1))])
        vmask = nb.math('MULTIPLY', vmask, sparse)
        vcol = nb.mix(nb.noise(co, scale=30), vein, tuple(min(1, c * 1.35 + 0.1) for c in vein))
        base = nb.mix(vmask, base, vcol)
        metal = nb.math('MULTIPLY', vmask, vein_metal)
        rgh = nb.mix(vmask, rgh, (vein_rough,) * 3)
        height = nb.math('ADD', height, nb.math('MULTIPLY', vmask, 0.35))
        if vein_emit > 0:
            emis = nb.mix(vmask, (0, 0, 0), vein)
    sh = nb.bsdf(Base_Color=base, Metallic=metal, Roughness=rgh, Emission_Color=emis,
                 Emission_Strength=vein_emit, Normal=nb.bump(height, 0.8, 0.06))
    return nb.done(sh)


def mat_crystal_core(name, c_base, c_tip, strength=7.0, length=1.0):
    nb = NB(name)
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: nb.coord('Object')})
    t = nb.math('DIVIDE', sep.outputs[2], length)
    col = nb.ramp(t, [(0.0, c_base), (0.65, c_base), (1.0, c_tip)])
    return nb.done(nb.emit(col, strength))


def mat_rim(name, color, strength=3.0, power=3.0, opacity=1.0):
    """Atmosphere shell: transparent centre, glowing fresnel limb."""
    nb = NB(name)
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.5})
    fac = nb.math('MULTIPLY', nb.math('POWER', lw.outputs['Facing'], power), opacity, clamp=True)
    return nb.done(nb.mixs(fac, nb.n("ShaderNodeBsdfTransparent"), nb.emit(color, strength)))


def mat_ice(name):
    nb = NB(name)
    co = nb.coord('Object')
    fn = nb.noise(co, scale=2.6, detail=8, rough=0.6)
    frost = nb.math('ADD', nb.ramp(fn, [(0.42, (0, 0, 0)), (0.6, (1, 1, 1))]), nb.ramp(nb.geo('Pointiness'), [(0.5, (0, 0, 0)), (0.56, (0.8, 0.8, 0.8))]))
    frost = nb.math('MINIMUM', frost, 1.0)
    deep = nb.mix(nb.noise(co, scale=5), (0.06, 0.32, 0.62), (0.18, 0.62, 0.85))
    base = nb.mix(frost, deep, (0.82, 0.92, 1.0))
    distorted = nb.vmath('ADD', co, nb.vmath('SCALE', nb.noise(co, scale=2, out='Color'), scale=0.25))
    crack = nb.voronoi(distorted, scale=2.4, feature='DISTANCE_TO_EDGE')
    cmask = nb.ramp(crack, [(0.006, (1, 1, 1)), (0.03, (0, 0, 0))])
    cmask = nb.math('MULTIPLY', cmask, nb.ramp(nb.noise(co, scale=1.3, detail=2), [(0.45, (0, 0, 0)), (0.6, (1, 1, 1))]))
    cmask = nb.math('MULTIPLY', cmask, nb.math('SUBTRACT', 1.0, nb.math('MULTIPLY', frost, 0.6)))
    base = nb.mix(cmask, base, (0.02, 0.15, 0.35))
    rgh = nb.mix(frost, (0.06,) * 3, (0.55,) * 3)
    h = nb.math('ADD', nb.math('MULTIPLY', frost, 0.4), nb.math('MULTIPLY', nb.noise(co, scale=22, detail=8), 0.5))
    h = nb.math('SUBTRACT', h, nb.math('MULTIPLY', cmask, 0.6))
    sh = nb.bsdf(Base_Color=base, Roughness=rgh, Subsurface_Weight=0.5, Subsurface_Radius=(0.2, 0.5, 1.0),
                 Subsurface_Scale=0.15, Coat_Weight=nb.math('SUBTRACT', 1.0, frost), Coat_Roughness=0.03,
                 Emission_Color=(0.25, 0.8, 1.0), Emission_Strength=nb.math('MULTIPLY', cmask, 4.0),
                 Normal=nb.bump(h, 0.4, 0.03))
    return nb.done(sh)


def mat_gas(name):
    nb = NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    turb = nb.math('MULTIPLY', nb.math('SUBTRACT', nb.noise(co, scale=3.5, detail=8, rough=0.65, distort=0.8), 0.5), 0.09)
    lat = nb.math('ADD', sep.outputs[2], turb)
    bands = nb.n("ShaderNodeTexNoise", noise_dimensions='1D', ins={'W': nb.math('MULTIPLY', lat, 3.2), 'Detail': 3, 'Roughness': 0.5})
    streak_v = nb.vmath('MULTIPLY', nb.vmath('ADD', co, (0, 0, 0)), (0.5, 0.5, 14.0))
    streak = nb.noise(streak_v, scale=2.0, detail=6, distort=0.4)
    f = nb.math('ADD', nb.math('MULTIPLY', bands.outputs['Fac'], 0.8), nb.math('MULTIPLY', streak, 0.25))
    col = nb.ramp(f, [(0.28, (0.01, 0.015, 0.1)), (0.4, (0.02, 0.12, 0.36)), (0.5, (0.02, 0.42, 0.55)),
                      (0.57, (0.45, 0.78, 0.8)), (0.65, (0.08, 0.25, 0.75)), (0.76, (0.32, 0.05, 0.5))])
    storm_d = nb.vmath('DISTANCE', nb.vmath('MULTIPLY', co, (1.0, 1.0, 1.8)), (0.45, -1.05, 0.5))
    swirl = nb.math('ADD', storm_d, nb.math('MULTIPLY', nb.noise(co, scale=7, detail=4), 0.12))
    storm = nb.ramp(swirl, [(0.1, (1, 1, 1)), (0.26, (0, 0, 0))])
    col = nb.mix(nb.math('MULTIPLY', storm, 0.9), col, (1.0, 0.5, 0.3))
    sh = nb.bsdf(Base_Color=col, Roughness=0.5, Emission_Color=col, Emission_Strength=0.18,
                 Normal=nb.bump(f, 0.06, 0.05))
    return nb.done(sh)


def mat_ring(name):
    nb = NB(name)
    co = nb.coord('Object')
    rad = nb.vmath('LENGTH', co)
    t = nb.n("ShaderNodeMapRange", ins={0: rad, 1: 1.6, 2: 2.2, 3: 0.0, 4: 1.0}).outputs[0]
    bands = nb.n("ShaderNodeTexNoise", noise_dimensions='1D', ins={'W': nb.math('MULTIPLY', t, 9.0), 'Detail': 8, 'Roughness': 0.65})
    a = nb.ramp(bands.outputs['Fac'], [(0.35, (0, 0, 0)), (0.62, (1, 1, 1))])
    edge = nb.ramp(t, [(0.0, (0, 0, 0)), (0.08, (1, 1, 1)), (0.85, (1, 1, 1)), (1.0, (0, 0, 0))])
    a = nb.math('MULTIPLY', nb.math('MULTIPLY', a, edge), 0.7)
    col = nb.mix(t, (0.45, 0.85, 0.95), (0.6, 0.35, 0.85))
    surf = nb.bsdf(Base_Color=col, Roughness=0.8, Emission_Color=col, Emission_Strength=0.35)
    return nb.done(nb.mixs(a, nb.n("ShaderNodeBsdfTransparent"), surf))


# --------------------------------------------------------------------------------------------
# Builders
# --------------------------------------------------------------------------------------------
def build_asteroid_ore():
    m_rock = mat_rock("OreRock", (0.2, 0.16, 0.13), (0.42, 0.36, 0.3), vein=(1.0, 0.6, 0.16),
                      vein_scale=0.9, vein_width=0.022, vein_emit=1.2)
    m_nug = mat_metal("OreNugget", (1.0, 0.62, 0.2), rough=0.18, edge_bright=0.6)
    rock = rock_mesh("OreRock", seed=11, squash=(1.32, 1.0, 0.86), rough=0.3, craters=9, strata=0.06, mat=m_rock)
    rock.rotation_euler = (0.35, -0.25, 0.6)
    bpy.context.view_layer.update()
    rnd = random.Random(4)
    for i in range(7):
        d = (rnd.uniform(-1, 1), rnd.uniform(-1, 0.6), rnd.uniform(-0.1, 1))
        p, n = surface_point(rock, d)
        for k in range(rnd.randint(2, 4)):
            tilt = (n + type(n)((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(-0.3, 0.3)))).normalized()
            sz = rnd.uniform(0.08, 0.15)
            nug = crystal(f"Nugget{i}_{k}", r=sz, h=sz * rnd.uniform(1.0, 2.2), tip=sz * 0.8, sides=5, mat=m_nug, seed=i * 9 + k)
            orient(nug, p, tilt, roll=rnd.uniform(0, 6), sink=0.04)
    return {}


def build_asteroid_crystal():
    m_rock = mat_rock("CrysRock", (0.07, 0.06, 0.09), (0.2, 0.17, 0.22), vein=(0.75, 0.3, 1.0),
                      vein_scale=2.0, vein_width=0.01, vein_emit=4.0, vein_metal=0.0, vein_rough=0.3)
    m_glass = mat_glass("CrysGlass", color=(0.7, 0.42, 1.0), rough=0.03, ior=1.55)
    m_glass_b = mat_glass("CrysGlassB", color=(0.38, 0.7, 1.0), rough=0.05, ior=1.55)
    m_core = mat_crystal_core("CrysCore", (0.32, 0.06, 0.9), (1.0, 0.55, 1.0), strength=5.0, length=1.5)
    m_core_b = mat_crystal_core("CrysCoreB", (0.05, 0.3, 0.95), (0.6, 0.95, 1.0), strength=4.5, length=1.0)
    rock = rock_mesh("CrysRock", seed=23, radius=1.0, squash=(1.3, 1.1, 0.85), craters=6, strata=0.0, mat=m_rock)
    rock.rotation_euler = (0.2, 0.1, -0.4)
    bpy.context.view_layer.update()
    rnd = random.Random(7)
    clusters = [((0.1, -0.2, 1.0), 9, 1.5, 0), ((-0.75, -0.35, 0.8), 5, 0.85, 1), ((0.8, -0.2, 0.75), 5, 0.9, 0),
                ((-0.15, -1.0, 0.45), 4, 0.6, 1), ((0.45, 0.7, 0.9), 4, 0.75, 0), ((-0.6, 0.5, 0.8), 3, 0.6, 1)]
    for ci, (d, count, size, variant) in enumerate(clusters):
        p, n = surface_point(rock, d)
        for k in range(count):
            tilt = n.copy()
            tilt.x += rnd.uniform(-0.45, 0.45)
            tilt.y += rnd.uniform(-0.45, 0.45)
            tilt.z += rnd.uniform(0.2, 0.7)
            tilt.normalize()
            h = size * rnd.uniform(0.35, 0.8) * (1.3 if k == 0 else 1.0)
            r = size * rnd.uniform(0.08, 0.12) * (1.3 if k == 0 else 1.0)
            off = (rnd.uniform(-1, 1) * size * 0.22, rnd.uniform(-1, 1) * size * 0.22, 0)
            gl, co = (m_glass, m_core) if variant == 0 else (m_glass_b, m_core_b)
            seed = ci * 50 + k
            outer = crystal(f"Crys{ci}_{k}", r=r, h=h, tip=r * 2.2, mat=gl, seed=seed)
            inner = crystal(f"CrysIn{ci}_{k}", r=r * 0.45, h=h * 0.9, tip=r * 1.4, mat=co, seed=seed)
            for o in (outer, inner):
                orient(o, p, tilt, roll=k, sink=0.1)
                o.location += type(p)(off)
    sparks("CrysDust", 26, (0, 0, 0.3), 1.0, 0.025, mat_emit("CrysDustM", (0.8, 0.5, 1.0), 6.0), seed=3)
    return {}


def build_ice_comet():
    m_ice = mat_ice("CometIce")
    core = rock_mesh("CometCore", seed=41, squash=(1.18, 1.0, 0.95), rough=0.24, craters=5, strata=0.0, mat=m_ice)
    core.rotation_euler = (0.2, 0.3, 0.2)
    bpy.context.view_layer.update()
    m_vap = mat_fakevol("Vapour", (0.55, 0.85, 1.0), strength=2.4, power=2.0, noise_scale=2.2, noise_amt=0.8,
                        opacity=0.75, axis=(0, -0.2, 1.0))
    rnd = random.Random(5)
    # sublimation wisps streaming up-right (away from the key light)
    for i in range(5):
        w = uvsphere(f"Wisp{i}", 1.0, segs=32, rings=16, mat=m_vap)
        w.scale = (rnd.uniform(1.0, 1.45), rnd.uniform(0.22, 0.34), rnd.uniform(0.22, 0.34))
        a = math.radians(rnd.uniform(15, 55))
        w.rotation_euler = (rnd.uniform(-0.3, 0.3), -a * 0.6, math.radians(rnd.uniform(5, 40)))
        w.location = (0.55 + rnd.uniform(-0.2, 0.2), 0.3 + rnd.uniform(-0.3, 0.3), 0.5 + rnd.uniform(-0.25, 0.3))
        w["noframe"] = True
    m_jet = mat_fakevol("Jet", (0.75, 0.95, 1.0), strength=4.0, power=1.6, noise_scale=5, noise_amt=0.5,
                        opacity=0.9, axis=(2, 0.0, 1.0))
    for i, d in enumerate(((0.4, -0.5, 0.8), (-0.6, -0.3, 0.7), (0.8, 0.2, 0.4))):
        p, n = surface_point(core, d)
        jet = lathe(f"JetCone{i}", [(0, 0), (0.07, 0.05), (0.16, 0.5), (0.0, 0.62)], 24, m_jet)
        orient(jet, p, n, sink=0.04)
        jet["noframe"] = True
    sparks("IceMotes", 60, (0.6, 0.2, 0.55), 0.55, 0.03, mat_emit("IceMote", (0.7, 0.95, 1.0), 5.0), seed=9)
    return {"fill": 0.8}


def build_gas_core():
    planet = uvsphere("GasGiant", 1.2, mat=mat_gas("GasBands"), segs=96, rings=48)
    planet.rotation_euler = (math.radians(14), math.radians(-18), 0)
    uvsphere("Atmos", 1.25, mat=mat_rim("AtmosRim", (0.25, 0.7, 1.0), strength=2.5, power=9.0), segs=96, rings=48)
    ring = lathe("Rings", [(1.6, 0.0), (2.2, 0.0)], 128, mat_ring("RingBands"))
    ring.rotation_euler = (math.radians(14), math.radians(-18), 0)
    for o in (ring,):
        o.modifiers.new("W", 'SOLIDIFY').thickness = 0.004
    moon = rock_mesh("Moon", seed=77, radius=0.16, subdiv=4, craters=4,
                     mat=mat_rock("MoonRock", (0.22, 0.24, 0.3), (0.45, 0.48, 0.55)))
    moon.location = (-1.95, -0.4, -0.55)
    return {"fill": 0.9}


BUILDERS = {
    "asteroid_ore": (build_asteroid_ore, {}),
    "asteroid_crystal": (build_asteroid_crystal, {"rim_a": (0.6, 0.4, 1.0), "rim_b": (0.3, 0.8, 1.0)}),
    "ice_comet": (build_ice_comet, {"rim_a": (0.4, 0.85, 1.0), "rim_b": (0.6, 0.5, 1.0)}),
    "gas_core": (build_gas_core, {"elev": 22, "rim_a": (0.3, 0.8, 1.0), "rim_b": (0.8, 0.4, 1.0)}),
}
BUILDERS.update(props_tech.BUILDERS)

ORDER = ["asteroid_ore", "asteroid_crystal", "ice_comet", "gas_core", "derelict_wreck", "star_beacon",
         "forge_crucible", "quantum_cube", "orbital_foundry", "warp_gate", "hydro_dome", "target_drone"]


def bake_prop(kind, out_dir=PROP_DIR):
    builder, scene_kw = BUILDERS[kind]
    setup_scene(**scene_kw)
    opts = builder() or {}
    render_prop(os.path.join(out_dir, f"prop_{kind}.png"), fill=opts.get("fill", 0.84), glow=opts.get("glow", 0.9))


def bake_all_props(kinds=None, out_dir=PROP_DIR):
    for kind in kinds or ORDER:
        if kind not in BUILDERS:
            print(f"[PROPS] skip unknown/unbuilt kind: {kind}")
            continue
        bake_prop(kind, out_dir)


def _cli():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out_dir = PROP_DIR
    if "--out" in argv:
        i = argv.index("--out")
        out_dir = os.path.abspath(argv[i + 1])
        argv = argv[:i] + argv[i + 2:]
    bake_all_props(argv or None, out_dir)


if __name__ == "__main__":
    _cli()
