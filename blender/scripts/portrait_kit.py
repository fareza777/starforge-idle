"""
Portrait kit — scene, lighting, camera, compositor and procedural PBR materials for the
story-dialog character portraits (see bake_portraits.py).

Everything is procedural: no external textures, no downloaded assets.
"""
import math
import random

import bpy
from mathutils import Vector

RES_PX = 1024


# ----------------------------------------------------------------------------- render setup

def _enable_gpu(scene) -> str:
    """Use the GPU through OptiX/CUDA when available, else fall back to CPU."""
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
    except KeyError:
        return 'CPU'
    for backend in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
        except TypeError:
            continue
        gpus = [d for d in prefs.devices if d.type == backend]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == backend
            scene.cycles.device = 'GPU'
            return backend
    scene.cycles.device = 'CPU'
    return 'CPU'


def reset_scene(samples: int = 128) -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    backend = _enable_gpu(scene)
    print(f"[portrait] cycles device: {backend}")
    cy = scene.cycles
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.012
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
        cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
        cy.denoising_prefilter = 'ACCURATE'
    except TypeError:
        pass
    cy.max_bounces = 8
    cy.diffuse_bounces = 3
    cy.glossy_bounces = 4
    cy.transmission_bounces = 6
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 6.0
    cy.blur_glossy = 1.0

    r = scene.render
    r.resolution_x = RES_PX
    r.resolution_y = RES_PX
    r.resolution_percentage = 100
    r.film_transparent = False
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGB'
    r.image_settings.color_depth = '8'
    for vt, look in (('Khronos PBR Neutral', 'None'), ('AgX', 'AgX - Punchy')):
        try:
            scene.view_settings.view_transform = vt
            scene.view_settings.look = look
            break
        except TypeError:
            continue
    scene.view_settings.exposure = -0.35
    return scene


# ----------------------------------------------------------------------------- node helpers

def node(nt, kind, **props):
    n = nt.nodes.new(kind)
    for k, v in props.items():
        setattr(n, k, v)
    return n


def sock(n, name, kind=None, out=False):
    """Find a socket by name (and optional type) — ShaderNodeMix has several 'A' inputs."""
    pool = n.outputs if out else n.inputs
    for s in pool:
        if s.name == name and (kind is None or s.type == kind) and s.enabled:
            return s
    for s in pool:
        if s.name == name and (kind is None or s.type == kind):
            return s
    raise KeyError(f"{n.bl_idname} has no socket {name} ({kind})")


def mix_rgb(nt, fac, a, b, blend='MIX'):
    m = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type=blend)
    _feed(nt, sock(m, 'Factor', 'VALUE'), fac)
    _feed(nt, sock(m, 'A', 'RGBA'), a)
    _feed(nt, sock(m, 'B', 'RGBA'), b)
    return sock(m, 'Result', 'RGBA', out=True)


def mix_val(nt, fac, a, b):
    m = node(nt, 'ShaderNodeMix', data_type='FLOAT')
    _feed(nt, sock(m, 'Factor', 'VALUE'), fac)
    _feed(nt, sock(m, 'A', 'VALUE'), a)
    _feed(nt, sock(m, 'B', 'VALUE'), b)
    return sock(m, 'Result', 'VALUE', out=True)


def math_op(nt, op, a, b=0.0, clamp=False):
    m = node(nt, 'ShaderNodeMath', operation=op, use_clamp=clamp)
    _feed(nt, m.inputs[0], a)
    _feed(nt, m.inputs[1], b)
    return m.outputs[0]


def ramp(nt, fac, stops):
    """stops: list of (pos, value_or_rgb)."""
    r = node(nt, 'ShaderNodeValToRGB')
    els = r.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for el, (pos, val) in zip(els, stops):
        el.position = pos
        el.color = _rgba(val)
    _feed(nt, r.inputs['Fac'], fac)
    return r.outputs['Color']


def _rgba(val):
    if isinstance(val, (int, float)):
        return (val, val, val, 1.0)
    return (*val[:3], 1.0)


def _feed(nt, target, value):
    if hasattr(value, 'links') or hasattr(value, 'is_output'):
        nt.links.new(value, target)
    elif target.type == 'RGBA':
        target.default_value = _rgba(value)
    elif target.type == 'VECTOR':
        target.default_value = value
    else:
        target.default_value = value


def noise(nt, vec, scale, detail=4.0, rough=0.5, dist=0.0):
    n = node(nt, 'ShaderNodeTexNoise')
    if vec is not None:
        nt.links.new(vec, n.inputs['Vector'])
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    n.inputs['Distortion'].default_value = dist
    return n.outputs['Fac']


def new_mat(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = node(nt, 'ShaderNodeOutputMaterial')
    bsdf = node(nt, 'ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs[0], out.inputs['Surface'])
    return mat, nt, bsdf


# ----------------------------------------------------------------------------- materials

def mat_paint(name, color, metal=(0.55, 0.55, 0.57), rough=0.42, wear=0.5, grime=0.5,
              scratch=0.5, coat=0.2, metallic_paint=0.0, seed=0.0):
    """Painted armour: bare-metal edge wear (convexity AO), crevice grime, scratches, chips."""
    mat, nt, bsdf = new_mat(name)
    tc = node(nt, 'ShaderNodeTexCoord')
    obj_co = tc.outputs['Object']
    shift = node(nt, 'ShaderNodeVectorMath', operation='ADD')
    nt.links.new(obj_co, shift.inputs[0])
    shift.inputs[1].default_value = (seed * 3.1, seed * 1.7, seed * 2.3)
    co = shift.outputs[0]

    # convex edges -> wear mask (pointiness is free at render time, unlike AO/bevel rays)
    geo = node(nt, 'ShaderNodeNewGeometry')
    edge = sock_val(nt, ramp(nt, geo.outputs['Pointiness'], [(0.5, 0.0), (0.56, 1.0)]))
    breakup = noise(nt, co, 55.0, 8.0, 0.65)
    edge_n = math_op(nt, 'MULTIPLY', edge, math_op(nt, 'MULTIPLY', breakup, 2.0))
    chips = ramp(nt, noise(nt, co, 18.0, 6.0, 0.7, 0.4), [(0.7 - 0.05 * wear, 0.0), (0.72 - 0.05 * wear, 1.0)])
    chips_v = math_op(nt, 'MULTIPLY', sock_val(nt, chips), 0.6 * wear)
    wear_mask = math_op(nt, 'ADD', math_op(nt, 'MULTIPLY', edge_n, 1.4 * wear), chips_v, clamp=True)
    wear_mask = sock_val(nt, ramp(nt, wear_mask, [(0.45, 0.0), (0.6, 1.0)]))

    # cavity grime
    ao = node(nt, 'ShaderNodeAmbientOcclusion', only_local=True, samples=4)
    ao.inputs['Distance'].default_value = 0.025
    grime_mask = math_op(nt, 'MULTIPLY', math_op(nt, 'SUBTRACT', 1.0, ao.outputs['AO']), grime * 1.4, clamp=True)
    streak_vec = node(nt, 'ShaderNodeMapping')
    nt.links.new(co, streak_vec.inputs['Vector'])
    streak_vec.inputs['Scale'].default_value = (14.0, 14.0, 2.0)
    streaks = noise(nt, streak_vec.outputs[0], 6.0, 5.0, 0.6)
    grime_mask = math_op(nt, 'ADD', grime_mask,
                         math_op(nt, 'MULTIPLY', sock_val(nt, ramp(nt, streaks, [(0.5, 0.0), (0.75, 1.0)])), 0.25 * grime),
                         clamp=True)

    # paint variation
    var = noise(nt, co, 6.0, 4.0, 0.5)
    paint = mix_rgb(nt, math_op(nt, 'MULTIPLY', var, 0.35), color, tuple(c * 0.72 for c in color))
    grime_col = (0.02, 0.018, 0.016)
    painted = mix_rgb(nt, grime_mask, paint, grime_col, 'MULTIPLY')
    base = mix_rgb(nt, wear_mask, painted, metal)
    nt.links.new(base, bsdf.inputs['Base Color'])
    nt.links.new(mix_val(nt, wear_mask, metallic_paint, 1.0), bsdf.inputs['Metallic'])

    # scratches: stretched noise -> thin lines
    sc_map = node(nt, 'ShaderNodeMapping')
    nt.links.new(co, sc_map.inputs['Vector'])
    sc_map.inputs['Scale'].default_value = (160.0, 6.0, 6.0)
    sc_map.inputs['Rotation'].default_value = (0.4, 0.7, 0.9 + seed)
    sc = noise(nt, sc_map.outputs[0], 3.0, 2.0, 0.5)
    sc_line = ramp(nt, sc, [(0.49, 0.0), (0.5, 1.0), (0.51, 0.0)])
    sc_val = math_op(nt, 'MULTIPLY', sock_val(nt, sc_line), scratch)
    rough_v = mix_val(nt, wear_mask, rough, 0.24)
    rough_v = math_op(nt, 'ADD', rough_v, math_op(nt, 'MULTIPLY', grime_mask, 0.3))
    rough_v = math_op(nt, 'SUBTRACT', rough_v, math_op(nt, 'MULTIPLY', sc_val, 0.18), clamp=True)
    nt.links.new(rough_v, bsdf.inputs['Roughness'])

    bump = node(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.25
    bump.inputs['Distance'].default_value = 0.0006
    height = math_op(nt, 'ADD', math_op(nt, 'MULTIPLY', wear_mask, -0.6), math_op(nt, 'MULTIPLY', sc_val, -0.6))
    height = math_op(nt, 'ADD', height, math_op(nt, 'MULTIPLY', noise(nt, co, 260.0, 4.0, 0.5), 0.15))
    nt.links.new(height, bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    bsdf.inputs['Coat Weight'].default_value = coat
    bsdf.inputs['Coat Roughness'].default_value = 0.2
    return mat


def sock_val(nt, color_out):
    """Collapse a colour output to a float via RGB->BW."""
    bw = node(nt, 'ShaderNodeRGBToBW')
    nt.links.new(color_out, bw.inputs[0])
    return bw.outputs[0]


def mat_metal(name, color, rough=0.28, brushed=True, aniso=0.0, wear_dark=0.4):
    mat, nt, bsdf = new_mat(name)
    tc = node(nt, 'ShaderNodeTexCoord')
    co = tc.outputs['Object']
    bsdf.inputs['Metallic'].default_value = 1.0
    ao = node(nt, 'ShaderNodeAmbientOcclusion', only_local=True, samples=4)
    ao.inputs['Distance'].default_value = 0.02
    dirt = math_op(nt, 'MULTIPLY', math_op(nt, 'SUBTRACT', 1.0, ao.outputs['AO']), wear_dark * 1.5, clamp=True)
    col = mix_rgb(nt, dirt, color, tuple(c * 0.25 for c in color))
    nt.links.new(col, bsdf.inputs['Base Color'])
    m = node(nt, 'ShaderNodeMapping')
    nt.links.new(co, m.inputs['Vector'])
    m.inputs['Scale'].default_value = (220.0, 4.0, 4.0) if brushed else (40.0, 40.0, 40.0)
    rn = noise(nt, m.outputs[0], 2.0, 3.0, 0.5)
    rv = math_op(nt, 'ADD', math_op(nt, 'MULTIPLY', rn, 0.14), rough - 0.07)
    rv = math_op(nt, 'ADD', rv, math_op(nt, 'MULTIPLY', dirt, 0.3), clamp=True)
    nt.links.new(rv, bsdf.inputs['Roughness'])
    bsdf.inputs['Anisotropic'].default_value = aniso
    return mat


def mat_rubber(name, color=(0.025, 0.026, 0.03), rough=0.62, pattern='hex', scale=160.0, bump=0.4):
    """Undersuit / hose / gasket. pattern: 'hex' (cell weave), 'rib' (horizontal ribs), 'none'."""
    mat, nt, bsdf = new_mat(name)
    tc = node(nt, 'ShaderNodeTexCoord')
    co = tc.outputs['Object']
    bsdf.inputs['Base Color'].default_value = _rgba(color)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Sheen Weight'].default_value = 0.25
    h = None
    if pattern == 'hex':
        v = node(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
        nt.links.new(co, v.inputs['Vector'])
        v.inputs['Scale'].default_value = scale
        v.inputs['Randomness'].default_value = 0.0
        h = sock_val(nt, ramp(nt, v.outputs['Distance'], [(0.0, 0.0), (0.12, 1.0)]))
        cell = mix_rgb(nt, h, tuple(c * 0.4 for c in color), color)
        nt.links.new(cell, bsdf.inputs['Base Color'])
    elif pattern == 'rib':
        w = node(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z')
        nt.links.new(co, w.inputs['Vector'])
        w.inputs['Scale'].default_value = scale
        h = w.outputs['Fac']
    elif pattern == 'rib_uv':
        w = node(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='X')
        nt.links.new(tc.outputs['Generated'], w.inputs['Vector'])
        w.inputs['Scale'].default_value = scale
        h = w.outputs['Fac']
    if h is not None:
        b = node(nt, 'ShaderNodeBump')
        b.inputs['Strength'].default_value = bump
        b.inputs['Distance'].default_value = 0.002
        nt.links.new(h, b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_cloth(name, color, sheen=0.8, rough=0.85, fold_scale=6.0, weave=380.0):
    mat, nt, bsdf = new_mat(name)
    tc = node(nt, 'ShaderNodeTexCoord')
    co = tc.outputs['Object']
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Sheen Weight'].default_value = sheen
    bsdf.inputs['Sheen Tint'].default_value = _rgba((1.0, 1.0, 1.0))
    var = noise(nt, co, fold_scale, 5.0, 0.6, 0.8)
    nt.links.new(mix_rgb(nt, math_op(nt, 'MULTIPLY', var, 0.6), color, tuple(c * 0.45 for c in color)),
                 bsdf.inputs['Base Color'])
    wv = node(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
    nt.links.new(co, wv.inputs['Vector'])
    wv.inputs['Scale'].default_value = weave
    b = node(nt, 'ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.12
    b.inputs['Distance'].default_value = 0.001
    nt.links.new(wv.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_visor(name, tint, glow=(0.0, 0.0, 0.0), glow_strength=0.0, band_z=(0.0, 0.0)):
    """Opaque mirror visor. Optional thin horizontal HUD glow band in object Z (never eye shapes)."""
    mat, nt, bsdf = new_mat(name)
    bsdf.inputs['Metallic'].default_value = 0.85
    bsdf.inputs['Roughness'].default_value = 0.06
    bsdf.inputs['Coat Weight'].default_value = 1.0
    bsdf.inputs['Coat Roughness'].default_value = 0.02
    lw = node(nt, 'ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    col = mix_rgb(nt, lw.outputs['Facing'], tuple(c * 0.35 for c in tint), tint)
    nt.links.new(col, bsdf.inputs['Base Color'])
    if glow_strength > 0:
        tc = node(nt, 'ShaderNodeTexCoord')
        sep = node(nt, 'ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Object'], sep.inputs[0])
        lo, hi = band_z
        mid, half = (lo + hi) * 0.5, (hi - lo) * 0.5
        d = math_op(nt, 'ABSOLUTE', math_op(nt, 'SUBTRACT', sep.outputs['Z'], mid))
        band = math_op(nt, 'SUBTRACT', 1.0, math_op(nt, 'DIVIDE', d, max(half, 1e-4)), clamp=True)
        band = math_op(nt, 'POWER', band, 1.5)
        bsdf.inputs['Emission Color'].default_value = _rgba(glow)
        nt.links.new(math_op(nt, 'MULTIPLY', band, glow_strength), bsdf.inputs['Emission Strength'])
    return mat


def mat_emit(name, color, strength=6.0):
    mat, nt, bsdf = new_mat(name)
    bsdf.inputs['Base Color'].default_value = _rgba(color)
    bsdf.inputs['Emission Color'].default_value = _rgba(color)
    bsdf.inputs['Emission Strength'].default_value = strength
    bsdf.inputs['Roughness'].default_value = 0.3
    return mat


def mat_glass(name, color, emit=0.0, rough=0.04):
    mat, nt, bsdf = new_mat(name)
    bsdf.inputs['Base Color'].default_value = _rgba(color)
    bsdf.inputs['Transmission Weight'].default_value = 1.0
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['IOR'].default_value = 1.5
    if emit > 0:
        bsdf.inputs['Emission Color'].default_value = _rgba(color)
        bsdf.inputs['Emission Strength'].default_value = emit
    return mat


def mat_stripes(name, col_a, col_b, scale=40.0, rough=0.45, wear=0.4):
    """Diagonal hazard stripes with edge wear."""
    mat, nt, bsdf = new_mat(name)
    tc = node(nt, 'ShaderNodeTexCoord')
    w = node(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL', wave_profile='SAW')
    nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    w.inputs['Scale'].default_value = scale
    band = ramp(nt, w.outputs['Fac'], [(0.0, 0.0), (0.5, 0.0), (0.501, 1.0)])
    band.node.color_ramp.interpolation = 'CONSTANT'
    geo = node(nt, 'ShaderNodeNewGeometry')
    edge = math_op(nt, 'MULTIPLY', sock_val(nt, ramp(nt, geo.outputs['Pointiness'], [(0.5, 0.0), (0.56, 1.0)])),
                   math_op(nt, 'MULTIPLY', noise(nt, tc.outputs['Object'], 60.0, 6.0, 0.6), 3.0 * wear), clamp=True)
    col = mix_rgb(nt, sock_val(nt, band), col_a, col_b)
    col = mix_rgb(nt, edge, col, (0.5, 0.5, 0.52))
    nt.links.new(col, bsdf.inputs['Base Color'])
    nt.links.new(mix_val(nt, edge, rough, 0.25), bsdf.inputs['Roughness'])
    nt.links.new(edge, bsdf.inputs['Metallic'])
    return mat


# ----------------------------------------------------------------------------- stage

def _look_at(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def add_light(name, loc, target, energy, color, size=1.0, size_y=None, spread=None):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.color = color
    if size_y is not None:
        ld.shape = 'RECTANGLE'
        ld.size = size
        ld.size_y = size_y
    else:
        ld.shape = 'DISK'
        ld.size = size
    if spread is not None:
        ld.spread = math.radians(spread)
    ob = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    _look_at(ob, target)
    return ob


def stage(accent, target=(0.0, 0.0, 1.58), cam_az=28.0, cam_el=4.0, dist=1.62, lens=85.0,
          fstop=5.6, key=1.0, rim=1.0, fill=1.0, bg_strength=1.0, bg_center=(0.58, 0.62), motes=22,
          seed=1):
    """Camera, 3-point+rim lighting, accent-tinted gradient backdrop, dust motes, compositor glare."""
    scene = bpy.context.scene
    tx, ty, tz = target
    a, e = math.radians(cam_az), math.radians(cam_el)
    cam_loc = Vector((tx + math.sin(a) * math.cos(e) * dist, ty - math.cos(a) * math.cos(e) * dist,
                      tz + math.sin(e) * dist))
    cd = bpy.data.cameras.new('PortraitCam')
    cd.lens = lens
    cd.clip_start = 0.05
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cam = bpy.data.objects.new('PortraitCam', cd)
    scene.collection.objects.link(cam)
    cam.location = cam_loc
    _look_at(cam, target)
    cd.dof.focus_distance = (Vector(target) - cam_loc).length - 0.12
    scene.camera = cam

    acc = accent
    # key: large soft strip, front-right high (camera side)
    add_light('Key', (tx + 1.3, ty - 1.4, tz + 1.1), (tx, ty, tz + 0.05), 150.0 * key, (1.0, 0.96, 0.9), 0.9, 1.4)
    # cool fill, front-left low
    add_light('Fill', (tx - 1.6, ty - 1.1, tz + 0.1), target, 22.0 * fill, (0.62, 0.74, 1.0), 1.6, 1.6)
    # accent rims, behind left & right
    add_light('RimL', (tx - 1.1, ty + 1.2, tz + 0.55), (tx, ty, tz + 0.05), 420.0 * rim, acc, 0.35, 1.6)
    add_light('RimR', (tx + 1.0, ty + 1.3, tz + 0.35), (tx, ty, tz), 260.0 * rim, acc, 0.35, 1.4)
    # top kicker
    add_light('Top', (tx + 0.2, ty + 0.4, tz + 1.5), (tx, ty, tz + 0.1), 60.0 * key, (0.95, 0.95, 1.0), 0.6)

    _world(scene, acc, bg_strength, bg_center)
    _motes(acc, cam_loc, target, motes, seed)
    _compositor(scene)
    return cam


def _world(scene, acc, strength, center):
    w = bpy.data.worlds.new('PortraitWorld')
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = node(nt, 'ShaderNodeOutputWorld')
    tc = node(nt, 'ShaderNodeTexCoord')
    # radial gradient in screen space
    sub = node(nt, 'ShaderNodeVectorMath', operation='SUBTRACT')
    nt.links.new(tc.outputs['Window'], sub.inputs[0])
    sub.inputs[1].default_value = (center[0], center[1], 0.0)
    mul = node(nt, 'ShaderNodeVectorMath', operation='MULTIPLY')
    nt.links.new(sub.outputs[0], mul.inputs[0])
    mul.inputs[1].default_value = (1.0, 1.0, 0.0)
    ln = node(nt, 'ShaderNodeVectorMath', operation='LENGTH')
    nt.links.new(mul.outputs[0], ln.inputs[0])
    haze = noise(nt, tc.outputs['Window'], 3.5, 6.0, 0.6, 1.2)
    d = math_op(nt, 'ADD', ln.outputs['Value'], math_op(nt, 'MULTIPLY', haze, 0.22))
    deep = tuple(c * 0.010 + 0.004 for c in acc)
    mid = tuple(c * 0.10 + 0.01 for c in acc)
    hot = tuple(c * 0.32 + 0.03 for c in acc)
    grad = ramp(nt, d, [(0.0, hot), (0.38, mid), (0.95, deep)])
    # fine horizontal scanline streaks for a tech feel
    bg_cam = node(nt, 'ShaderNodeBackground')
    nt.links.new(grad, bg_cam.inputs['Color'])
    bg_cam.inputs['Strength'].default_value = strength
    bg_env = node(nt, 'ShaderNodeBackground')
    bg_env.inputs['Color'].default_value = _rgba(tuple(0.02 + c * 0.03 for c in acc))
    bg_env.inputs['Strength'].default_value = 1.0
    lp = node(nt, 'ShaderNodeLightPath')
    mix = node(nt, 'ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0])
    nt.links.new(bg_env.outputs[0], mix.inputs[1])
    nt.links.new(bg_cam.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])


def _motes(acc, cam_loc, target, count, seed):
    if count <= 0:
        return
    rng = random.Random(seed)
    m = mat_emit('Mote', tuple(0.4 + c * 0.6 for c in acc), 6.0)
    mesh = bpy.data.meshes.new('MoteMesh')
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(m)
    t = Vector(target)
    fwd = (t - cam_loc).normalized()
    right = fwd.cross(Vector((0, 0, 1))).normalized()
    up = right.cross(fwd)
    for i in range(count):
        depth = rng.uniform(0.35, 2.4)
        p = t + fwd * depth + right * rng.uniform(-0.9, 0.9) * (0.6 + depth * 0.35) + up * rng.uniform(-0.6, 0.7) * (0.6 + depth * 0.35)
        # keep motes away from the head silhouette
        if (p - t).length < 0.35:
            continue
        ob = bpy.data.objects.new(f'Mote{i}', mesh)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = p
        s = rng.uniform(0.0012, 0.0035)
        ob.scale = (s, s, s)
        ob.visible_shadow = False
        ob.visible_diffuse = False
        ob.visible_glossy = False


def _compositor(scene):
    scene.use_nodes = True
    nt = scene.node_tree
    nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers')
    comp = nt.nodes.new('CompositorNodeComposite')
    glare = nt.nodes.new('CompositorNodeGlare')
    glare.glare_type = 'FOG_GLOW'
    glare.quality = 'HIGH'
    for k, v in (('Threshold', 0.85), ('Strength', 0.35), ('Size', 0.7), ('Saturation', 1.0)):
        if k in glare.inputs:
            glare.inputs[k].default_value = v
    lens = nt.nodes.new('CompositorNodeLensdist')
    lens.use_fit = True
    for k, v in (('Distortion', 0.0), ('Dispersion', 0.012)):
        if k in lens.inputs:
            lens.inputs[k].default_value = v
    nt.links.new(rl.outputs['Image'], glare.inputs['Image'])
    nt.links.new(glare.outputs['Image'], lens.inputs['Image'])
    nt.links.new(lens.outputs['Image'], comp.inputs['Image'])


def render_to(path):
    scene = bpy.context.scene
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"[portrait] wrote {path}")
