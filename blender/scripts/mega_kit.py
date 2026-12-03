"""
Mega kit — scene, camera, lights, compositor, procedural PBR materials and a batched mesh
builder for the endgame megastructure renders (see bake_megastructures.py).

Everything is procedural: no external textures, no downloaded assets.
Rendered with Cycles (denoised) to a transparent 640x640 PNG. The compositor adds a fog-glow
bloom and lifts the alpha under glows so additive light survives the transparent background.
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

RES_PX = 640
TAU = math.tau


# ----------------------------------------------------------------------------- render setup

def _enable_gpu(scene) -> str:
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
    except KeyError:
        return 'CPU'
    for backend in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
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


def reset_scene(ortho_scale=4.3, tilt_deg=58.0, azim_deg=0.0, samples=56,
                res=RES_PX, glow=0.55, glow_alpha_pow=0.55, streaks=0.0):
    """Empty Cycles scene + ortho camera. tilt_deg is the camera's tilt from straight down
    (58 = the original megastructure framing, ~32 deg above the horizon)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    print(f"[mega] cycles device: {_enable_gpu(scene)}")
    cy = scene.cycles
    cy.samples = int(os.environ.get("MEGA_SAMPLES", samples))  # quick previews: MEGA_SAMPLES=12
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
        cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except TypeError:
        pass
    cy.max_bounces = 6
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 3
    cy.transmission_bounces = 4
    cy.transparent_max_bounces = 24
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 8.0
    cy.blur_glossy = 1.0

    r = scene.render
    r.resolution_x = res
    r.resolution_y = res
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Punchy'
    except TypeError:
        try:
            scene.view_settings.view_transform = 'Filmic'
        except TypeError:
            pass
    scene.view_settings.exposure = 0.0

    world = bpy.data.worlds.new("MegaSpace")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (0.020, 0.032, 0.070, 1.0)
    bg.inputs[1].default_value = 1.0

    cam_data = bpy.data.cameras.new("MegaCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0
    cam = bpy.data.objects.new("MegaCam", cam_data)
    scene.collection.objects.link(cam)
    dist, tilt, az = 20.0, math.radians(tilt_deg), math.radians(azim_deg)
    cam.location = (math.sin(az) * dist * math.sin(tilt), -math.cos(az) * dist * math.sin(tilt),
                    dist * math.cos(tilt))
    cam.rotation_euler = (tilt, 0.0, az)
    scene.camera = cam
    _compositor(scene, glow, glow_alpha_pow, streaks)
    return scene


def _compositor(scene, glow, alpha_pow, streaks):
    scene.use_nodes = True
    nt = scene.node_tree
    nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers')
    comp = nt.nodes.new('CompositorNodeComposite')

    def glare(kind, settings):
        g = nt.nodes.new('CompositorNodeGlare')
        g.glare_type = kind
        g.quality = 'HIGH'
        for k, v in settings.items():
            if k in g.inputs:
                g.inputs[k].default_value = v
        return g

    fog = glare('FOG_GLOW', {'Threshold': 0.9, 'Smoothness': 0.3, 'Strength': glow, 'Size': 0.85,
                             'Saturation': 1.15})
    nt.links.new(rl.outputs['Image'], fog.inputs['Image'])
    img = fog.outputs['Image']
    if streaks > 0:
        st = glare('STREAKS', {'Threshold': 12.0, 'Strength': streaks, 'Streaks': 4,
                               'Streaks Angle': math.radians(22), 'Fade': 0.88, 'Saturation': 1.0})
        nt.links.new(img, st.inputs['Image'])
        img = st.outputs['Image']

    # alpha = max(render alpha, max(r,g,b) ** pow) so glow light shows over any background
    sep = nt.nodes.new('CompositorNodeSeparateColor')
    nt.links.new(img, sep.inputs['Image'])

    def math_node(op, a, b=None, val=None):
        m = nt.nodes.new('CompositorNodeMath')
        m.operation = op
        nt.links.new(a, m.inputs[0])
        if b is not None:
            nt.links.new(b, m.inputs[1])
        elif val is not None:
            m.inputs[1].default_value = val
        return m.outputs[0]

    mx = math_node('MAXIMUM', math_node('MAXIMUM', sep.outputs['Red'], sep.outputs['Green']),
                   sep.outputs['Blue'])
    mx = math_node('MINIMUM', mx, val=1.0)
    lifted = math_node('POWER', mx, val=alpha_pow)
    alpha = math_node('MINIMUM', math_node('MAXIMUM', lifted, rl.outputs['Alpha']), val=1.0)
    sa = nt.nodes.new('CompositorNodeSetAlpha')
    sa.mode = 'REPLACE_ALPHA'
    nt.links.new(img, sa.inputs['Image'])
    nt.links.new(alpha, sa.inputs['Alpha'])
    nt.links.new(sa.outputs['Image'], comp.inputs['Image'])


def add_sun(name, rot_deg, energy, color, angle_deg=2.0):
    ld = bpy.data.lights.new(name=name, type='SUN')
    ld.energy = energy
    ld.color = color
    ld.angle = math.radians(angle_deg)
    lo = bpy.data.objects.new(name=name, object_data=ld)
    bpy.context.scene.collection.objects.link(lo)
    lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    return lo


def add_point(name, loc, energy, color, radius=0.1):
    ld = bpy.data.lights.new(name=name, type='POINT')
    ld.energy = energy
    ld.color = color
    ld.shadow_soft_size = radius
    lo = bpy.data.objects.new(name=name, object_data=ld)
    bpy.context.scene.collection.objects.link(lo)
    lo.location = loc
    return lo


def three_point(rim=(0.35, 0.8, 1.0), key=(1.0, 0.93, 0.84), fill=(0.45, 0.55, 1.0),
                key_e=3.2, rim_e=5.0, fill_e=0.7):
    """Warm key from upper-left front, strong coloured rim from behind, cool fill."""
    add_sun("Key", (48, -18, -38), key_e, key, 3.0)
    add_sun("Rim", (-62, 8, 160), rim_e, rim, 4.0)
    add_sun("Fill", (62, 30, 120), fill_e, fill, 12.0)


def render_to(path):
    scene = bpy.context.scene
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"[mega] wrote {path}")


# ----------------------------------------------------------------------------- shader helpers

def _new_mat(name):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    return mat, nt, nt.nodes.new('ShaderNodeOutputMaterial')


def node(nt, kind, **props):
    n = nt.nodes.new(kind)
    for k, v in props.items():
        if k in n.inputs:
            n.inputs[k].default_value = v
        else:
            setattr(n, k, v)
    return n


def ramp(nt, src, stops, interp='LINEAR'):
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.interpolation = interp
    els = r.color_ramp.elements
    while len(els) > len(stops):
        els.remove(els[-1])
    while len(els) < len(stops):
        els.new(0.5)
    for el, (pos, col) in zip(els, stops):
        el.position = pos
        el.color = col if len(col) == 4 else (*col, 1.0)
    nt.links.new(src, r.inputs['Fac'])
    return r


def mix_rgb(nt, fac, a, b, blend='MIX'):
    m = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type=blend)
    for sock, val in (('Factor', fac), ('A', a), ('B', b)):
        if isinstance(val, (tuple, list, float, int)):
            m.inputs[sock].default_value = val if not isinstance(val, tuple) or len(val) != 3 else (*val, 1)
        else:
            nt.links.new(val, m.inputs[sock])
    return m.outputs['Result']


def math_op(nt, op, *vals, clamp=False):
    m = node(nt, 'ShaderNodeMath', operation=op, use_clamp=clamp)
    for i, val in enumerate(vals):
        if isinstance(val, (float, int)):
            m.inputs[i].default_value = val
        else:
            nt.links.new(val, m.inputs[i])
    return m.outputs[0]


def hull(name, base, dark, metallic=0.75, rough=0.38, panel=5.0, wear=0.55, bump=0.35, accent=None):
    """Plated hull metal: per-plate tone variation, plate seams (bump), cavity grime,
    edge wear on bevels. accent=(rgb, density) adds a sparse tint on random plates."""
    mat, nt, out = _new_mat(name)
    bsdf = node(nt, 'ShaderNodeBsdfPrincipled', Metallic=metallic, Roughness=rough)
    tc = node(nt, 'ShaderNodeTexCoord')
    plates = []
    for s, stretch in ((panel, (1.0, 1.6, 0.75)), (panel * 2.7, (1.4, 1.0, 1.0))):
        mp = node(nt, 'ShaderNodeMapping')
        mp.inputs['Scale'].default_value = tuple(s * k for k in stretch)
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        fl = node(nt, 'ShaderNodeVectorMath', operation='FLOOR')
        nt.links.new(mp.outputs['Vector'], fl.inputs[0])
        wn = node(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='3D')
        nt.links.new(fl.outputs['Vector'], wn.inputs['Vector'])
        plates.append(wn.outputs['Value'])
    big, small = plates
    tone = mix_rgb(nt, big, (*base, 1), (*dark, 1))
    tone = mix_rgb(nt, math_op(nt, 'MULTIPLY', small, 0.35), tone, (*dark, 1))
    if accent:
        acc = math_op(nt, 'GREATER_THAN', big, 1.0 - accent[1])
        tone = mix_rgb(nt, acc, tone, (*accent[0], 1))
    grime = node(nt, 'ShaderNodeTexNoise', Scale=panel * 3.0, Detail=8.0, Roughness=0.6)
    nt.links.new(tc.outputs['Object'], grime.inputs['Vector'])
    tone = mix_rgb(nt, math_op(nt, 'MULTIPLY', grime.outputs['Fac'], 0.35), tone, (*dark, 1), 'MULTIPLY')
    ao = node(nt, 'ShaderNodeAmbientOcclusion', only_local=True, samples=6, Distance=0.12)
    tone = mix_rgb(nt, math_op(nt, 'SUBTRACT', 1.0, ao.outputs['AO']), tone,
                   tuple(c * 0.25 for c in dark) + (1,))
    # edge wear: bevel normal deviates from true normal near rounded edges
    bev = node(nt, 'ShaderNodeBevel', samples=4, Radius=0.02)
    geo = node(nt, 'ShaderNodeNewGeometry')
    dot = node(nt, 'ShaderNodeVectorMath', operation='DOT_PRODUCT')
    nt.links.new(bev.outputs['Normal'], dot.inputs[0])
    nt.links.new(geo.outputs['Normal'], dot.inputs[1])
    edge = math_op(nt, 'GREATER_THAN', math_op(nt, 'SUBTRACT', 1.0, dot.outputs['Value']), 0.02)
    edge = math_op(nt, 'MULTIPLY', edge, wear * 1.0)
    worn = tuple(min(1.0, c * 1.25 + 0.38) for c in base)
    nt.links.new(mix_rgb(nt, edge, tone, (*worn, 1)), bsdf.inputs['Base Color'])
    nt.links.new(math_op(nt, 'MULTIPLY_ADD', grime.outputs['Fac'], 0.25, rough - 0.12), bsdf.inputs['Roughness'])
    hb = node(nt, 'ShaderNodeMath', operation='ADD')
    nt.links.new(big, hb.inputs[0])
    nt.links.new(math_op(nt, 'MULTIPLY', small, 0.4), hb.inputs[1])
    bp = node(nt, 'ShaderNodeBump', Strength=bump, Distance=0.006)
    nt.links.new(hb.outputs[0], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = 0.15
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


def emit(name, rgb, strength=8.0):
    mat, nt, out = _new_mat(name)
    em = node(nt, 'ShaderNodeEmission', Color=(*rgb, 1), Strength=strength)
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    return mat


def glow_soft(name, rgb, strength=2.0, power=2.5, rim=False):
    """Additive see-through glow for shells/planes/cones. rim=False: bright where facing the
    camera (soft ball/plane); rim=True: bright at grazing angles (corona/shield edge)."""
    mat, nt, out = _new_mat(name)
    lw = node(nt, 'ShaderNodeLayerWeight', Blend=0.5)
    fac = lw.outputs['Facing']
    if not rim:
        fac = math_op(nt, 'SUBTRACT', 1.0, fac)
    fac = math_op(nt, 'POWER', fac, power)
    em = node(nt, 'ShaderNodeEmission', Color=(*rgb, 1))
    nt.links.new(math_op(nt, 'MULTIPLY', fac, strength), em.inputs['Strength'])
    tr = node(nt, 'ShaderNodeBsdfTransparent')
    add = node(nt, 'ShaderNodeAddShader')
    nt.links.new(tr.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs['Surface'])
    return mat


def glow_radial(name, rgb, strength=2.0, power=2.0):
    """Camera-facing card (unit quad, scaled object): radial falloff from its centre."""
    mat, nt, out = _new_mat(name)
    tc = node(nt, 'ShaderNodeTexCoord')
    ln = node(nt, 'ShaderNodeVectorMath', operation='LENGTH')
    nt.links.new(tc.outputs['Object'], ln.inputs[0])
    fac = math_op(nt, 'SUBTRACT', 1.0, math_op(nt, 'MULTIPLY', ln.outputs['Value'], 2.0), clamp=True)
    fac = math_op(nt, 'POWER', fac, power)
    em = node(nt, 'ShaderNodeEmission', Color=(*rgb, 1))
    nt.links.new(math_op(nt, 'MULTIPLY', fac, strength), em.inputs['Strength'])
    tr = node(nt, 'ShaderNodeBsdfTransparent')
    add = node(nt, 'ShaderNodeAddShader')
    nt.links.new(tr.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs['Surface'])
    return mat


def glossy_panel(name, base, edge_rgb, metallic=0.4, rough=0.12, emit_rgb=None, emit_str=0.0,
                 rnd_attr=True):
    """Glassy solar/crystal panel; per-face 'rnd' attribute varies tone; optional faint emission."""
    mat, nt, out = _new_mat(name)
    bsdf = node(nt, 'ShaderNodeBsdfPrincipled', Metallic=metallic, Roughness=rough)
    col = (*base, 1)
    if rnd_attr:
        at = node(nt, 'ShaderNodeAttribute', attribute_type='GEOMETRY', attribute_name='rnd')
        col = mix_rgb(nt, at.outputs['Fac'], (*base, 1), (*edge_rgb, 1))
    if isinstance(col, tuple):
        bsdf.inputs['Base Color'].default_value = col
    else:
        nt.links.new(col, bsdf.inputs['Base Color'])
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = 0.6
    if emit_rgb and 'Emission Color' in bsdf.inputs:
        bsdf.inputs['Emission Color'].default_value = (*emit_rgb, 1)
        bsdf.inputs['Emission Strength'].default_value = emit_str
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


def obj_coord(nt):
    return node(nt, 'ShaderNodeTexCoord').outputs['Object']


def star_surface(name, strength=9.0):
    """Turbulent plasma: distorted fBm cells + granulation, white-hot centre, orange limb."""
    mat, nt, out = _new_mat(name)
    co = obj_coord(nt)
    n1 = node(nt, 'ShaderNodeTexNoise', Scale=2.6, Detail=14.0, Roughness=0.68, Distortion=1.4)
    nt.links.new(co, n1.inputs['Vector'])
    vo = node(nt, 'ShaderNodeTexVoronoi', Scale=16.0, Randomness=1.0)
    nt.links.new(n1.outputs['Color'], vo.inputs['Vector'])
    gran = math_op(nt, 'MULTIPLY', vo.outputs['Distance'], 0.8)
    heat = math_op(nt, 'ADD', math_op(nt, 'MULTIPLY', n1.outputs['Fac'], 1.2), gran)
    lw = node(nt, 'ShaderNodeLayerWeight', Blend=0.35)
    centre = math_op(nt, 'SUBTRACT', 1.0, lw.outputs['Facing'])
    heat = math_op(nt, 'MULTIPLY_ADD', centre, 0.55, math_op(nt, 'MULTIPLY', heat, 0.55))
    col = ramp(nt, heat, [(0.18, (0.9, 0.12, 0.01)), (0.42, (1.0, 0.42, 0.04)),
                          (0.68, (1.0, 0.78, 0.30)), (0.9, (1.0, 0.97, 0.85))])
    em = node(nt, 'ShaderNodeEmission')
    nt.links.new(col.outputs['Color'], em.inputs['Color'])
    nt.links.new(math_op(nt, 'MULTIPLY_ADD', heat, strength, strength * 0.25), em.inputs['Strength'])
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    return mat


def vortex(name, stops, strength=6.0, twist=7.0, hole=0.16, streak=3.0, seed=0.0):
    """Swirling additive disc in local XY (radius 1): spiral noise streaks, radial colour ramp
    from `stops` [(r, rgb)...], dark hole in the middle."""
    mat, nt, out = _new_mat(name)
    co = obj_coord(nt)
    sep = node(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(co, sep.inputs[0])
    x, y = sep.outputs['X'], sep.outputs['Y']
    r = math_op(nt, 'SQRT', math_op(nt, 'ADD', math_op(nt, 'MULTIPLY', x, x), math_op(nt, 'MULTIPLY', y, y)))
    theta = math_op(nt, 'ARCTAN2', y, x)
    swirl = math_op(nt, 'ADD', theta, math_op(nt, 'MULTIPLY', math_op(nt, 'LOGARITHM', math_op(nt, 'ADD', r, 0.05), 2.718), twist))
    comb = node(nt, 'ShaderNodeCombineXYZ')
    nt.links.new(math_op(nt, 'MULTIPLY', math_op(nt, 'COSINE', swirl), streak * 0.35), comb.inputs['X'])
    nt.links.new(math_op(nt, 'MULTIPLY', math_op(nt, 'SINE', swirl), streak * 0.35), comb.inputs['Y'])
    nt.links.new(math_op(nt, 'ADD', math_op(nt, 'MULTIPLY', r, streak * 2.2), seed), comb.inputs['Z'])
    nz = node(nt, 'ShaderNodeTexNoise', Scale=2.2, Detail=8.0, Roughness=0.62, Distortion=0.4)
    nt.links.new(comb.outputs[0], nz.inputs['Vector'])
    bands = ramp(nt, nz.outputs['Fac'], [(0.36, (0, 0, 0)), (0.72, (1, 1, 1))])
    radial = ramp(nt, r, [(hole * 0.8, (0, 0, 0)), (hole * 1.25, (1, 1, 1)), (0.55, (0.55, 0.55, 0.55)), (1.0, (0, 0, 0))])
    inten = math_op(nt, 'MULTIPLY', bands.outputs['Color'], radial.outputs['Color'])
    inten = math_op(nt, 'MULTIPLY_ADD', radial.outputs['Color'], 0.18, inten)
    col = ramp(nt, r, [(p, c) for p, c in stops])
    em = node(nt, 'ShaderNodeEmission')
    nt.links.new(col.outputs['Color'], em.inputs['Color'])
    nt.links.new(math_op(nt, 'MULTIPLY', inten, strength), em.inputs['Strength'])
    tr = node(nt, 'ShaderNodeBsdfTransparent')
    add = node(nt, 'ShaderNodeAddShader')
    nt.links.new(tr.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs['Surface'])
    return mat


def circuit_metal(name, base, dark, line_rgb, line_str=6.0, scale=9.0, density=0.55, metallic=0.85, rough=0.28):
    """Machined metal with glowing circuit traces (voronoi cell edges masked by noise)."""
    mat = hull(name, base, dark, metallic=metallic, rough=rough, panel=scale * 0.6, wear=0.7, bump=0.2)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    co = obj_coord(nt)
    vo = node(nt, 'ShaderNodeTexVoronoi', Scale=scale, feature='DISTANCE_TO_EDGE', voronoi_dimensions='3D')
    nt.links.new(co, vo.inputs['Vector'])
    lines = math_op(nt, 'LESS_THAN', vo.outputs['Distance'], 0.035)
    mask = node(nt, 'ShaderNodeTexNoise', Scale=scale * 0.35, Detail=2.0)
    nt.links.new(co, mask.inputs['Vector'])
    lines = math_op(nt, 'MULTIPLY', lines, math_op(nt, 'GREATER_THAN', mask.outputs['Fac'], 1.0 - density))
    bsdf.inputs['Emission Color'].default_value = (*line_rgb, 1)
    nt.links.new(math_op(nt, 'MULTIPLY', lines, line_str), bsdf.inputs['Emission Strength'])
    return mat


def set_ray_glow_only(o):
    """Glow helper objects: seen by camera only (no shadows / no lighting the scene)."""
    for attr in ('visible_shadow', 'visible_diffuse', 'visible_glossy', 'visible_transmission',
                 'visible_volume_scatter'):
        if hasattr(o, attr):
            setattr(o, attr, False)
    return o


# ----------------------------------------------------------------------------- batched mesh builder

def mtx(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    s = Matrix.Diagonal((*scale, 1.0))
    return Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ s


def aim(direction):
    """Rotation matrix (4x4) taking +Z to direction."""
    return Vector((0, 0, 1)).rotation_difference(Vector(direction).normalized()).to_matrix().to_4x4()


class MB:
    """Accumulates many primitives into one mesh (one object = fast Cycles BVH)."""

    def __init__(self, seed=1):
        self.bm = bmesh.new()
        self.rnd = self.bm.faces.layers.float.new('rnd')
        self.mats = []
        self.rng = random.Random(seed)

    def _tag(self, faces, mat, rnd=None):
        idx = 0
        if mat is not None:
            if mat not in self.mats:
                self.mats.append(mat)
            idx = self.mats.index(mat)
        val = self.rng.random() if rnd is None else rnd
        for f in faces:
            f.material_index = idx
            f[self.rnd] = val

    @staticmethod
    def _faces_of(verts):
        return {f for v in verts for f in v.link_faces}

    def box(self, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, m=None, rnd=None):
        M = (m if m is not None else mtx(loc, rot)) @ Matrix.Diagonal((*size, 1.0))
        res = bmesh.ops.create_cube(self.bm, size=1.0, matrix=M)
        self._tag(self._faces_of(res['verts']), mat, rnd)

    def cyl(self, r1, h, verts=16, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, r2=None, m=None, rnd=None):
        M = m if m is not None else mtx(loc, rot)
        res = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=verts,
                                    radius1=r1, radius2=r1 if r2 is None else r2, depth=h, matrix=M)
        self._tag(self._faces_of(res['verts']), mat, rnd)

    def sphere(self, r, loc=(0, 0, 0), mat=None, segs=16, rings=8, rnd=None):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=segs, v_segments=rings, radius=r,
                                        matrix=Matrix.Translation(loc))
        self._tag(self._faces_of(res['verts']), mat, rnd)

    def beam(self, p0, p1, w, h=None, mat=None, round_=False, rnd=None):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        if d.length < 1e-6:
            return
        M = Matrix.Translation((p0 + p1) / 2) @ aim(d)
        if round_:
            self.cyl(w / 2, d.length, 8, m=M, mat=mat, rnd=rnd)
        else:
            self.box((w, h or w, d.length), m=M, mat=mat, rnd=rnd)

    def lathe(self, profile, segs=64, mat=None, m=None, arc=(0.0, TAU), rnd=None, cap=False):
        """Revolve [(radius, z), ...] around Z. Closed loop profile when cap=True."""
        M = m if m is not None else Matrix()
        full = abs(arc[1] - arc[0] - TAU) < 1e-6
        steps = segs if full else segs + 1
        prof = list(profile) + ([profile[0]] if cap else [])
        rings = []
        for i in range(steps):
            a = arc[0] + (arc[1] - arc[0]) * i / segs
            ca, sa = math.cos(a), math.sin(a)
            rings.append([self.bm.verts.new(M @ Vector((r * ca, r * sa, z))) for r, z in prof])
        faces = []
        n = len(rings)
        for i in range(n if full else n - 1):
            ra, rb = rings[i], rings[(i + 1) % n]
            for j in range(len(prof) - 1):
                faces.append(self.bm.faces.new((ra[j], rb[j], rb[j + 1], ra[j + 1])))
        if not full and cap:
            for ring in (rings[0], rings[-1]):
                try:
                    faces.append(self.bm.faces.new(ring[:-1]))
                except ValueError:
                    pass
        self._tag(faces, mat, rnd)

    def loft(self, sections, mat=None, m=None, cap=True, rnd=None):
        """Skin closed cross-section loops (equal point counts) into a solid."""
        M = m if m is not None else Matrix()
        loops = [[self.bm.verts.new(M @ Vector(p)) for p in sec] for sec in sections]
        faces = []
        k = len(loops[0])
        for a, b in zip(loops, loops[1:]):
            for j in range(k):
                faces.append(self.bm.faces.new((a[j], a[(j + 1) % k], b[(j + 1) % k], b[j])))
        if cap:
            faces.append(self.bm.faces.new(loops[0][::-1]))
            faces.append(self.bm.faces.new(loops[-1]))
        self._tag(faces, mat, rnd)

    def ring(self, r_in, r_out, h, segs=64, mat=None, m=None, arc=(0.0, TAU), rnd=None):
        """Rectangular-section ring (machined band)."""
        prof = [(r_in, -h / 2), (r_out, -h / 2), (r_out, h / 2), (r_in, h / 2)]
        self.lathe(prof, segs, mat, m, arc, rnd, cap=True)

    def torus(self, R, r, segs=48, minor=10, mat=None, m=None, arc=(0.0, TAU), rnd=None):
        prof = [(R + r * math.cos(TAU * k / minor), r * math.sin(TAU * k / minor)) for k in range(minor)]
        self.lathe(prof, segs, mat, m, arc, rnd, cap=True)

    def finish(self, name, bevel=0.0, smooth_angle=35.0, parent=None):
        me = bpy.data.meshes.new(name)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        self.bm.to_mesh(me)
        self.bm.free()
        for mat in self.mats:
            me.materials.append(mat)
        for p in me.polygons:
            p.use_smooth = True
        if hasattr(me, 'set_sharp_from_angle'):
            me.set_sharp_from_angle(angle=math.radians(smooth_angle))
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        if parent is not None:
            o.parent = parent
        if bevel > 0:
            b = o.modifiers.new("Bevel", 'BEVEL')
            b.width = bevel
            b.segments = 2
            b.limit_method = 'ANGLE'
            b.angle_limit = math.radians(40)
            b.harden_normals = False
        return o


def truss(mb, p0, p1, width, cells, mat, chord=None, brace_mat=None, sides=4):
    """Lattice girder between p0 and p1: `sides` chords + ring frames + zig-zag diagonals."""
    p0, p1 = Vector(p0), Vector(p1)
    axis = (p1 - p0)
    R = aim(axis).to_3x3()
    chord = chord or width * 0.09
    corners = [R @ Vector((math.cos(TAU * k / sides + math.pi / sides) * width / 2,
                           math.sin(TAU * k / sides + math.pi / sides) * width / 2, 0)) for k in range(sides)]
    for c in corners:
        mb.beam(p0 + c, p1 + c, chord, mat=mat)
    bm = brace_mat or mat
    for i in range(cells + 1):
        t = i / cells
        base = p0 + axis * t
        for k in range(sides):
            mb.beam(base + corners[k], base + corners[(k + 1) % sides], chord * 0.8, mat=bm)
        if i < cells:
            nxt = p0 + axis * ((i + 1) / cells)
            for k in range(sides):
                a, b = (k, (k + 1) % sides) if i % 2 == 0 else ((k + 1) % sides, k)
                mb.beam(base + corners[a], nxt + corners[b], chord * 0.55, mat=bm)


def tube(name, points, radius, mat, bevel_res=3, smooth=True):
    """Curve tube through points (energy beams, tethers, cables)."""
    cd = bpy.data.curves.new(name, 'CURVE')
    cd.dimensions = '3D'
    cd.bevel_depth = radius
    cd.bevel_resolution = bevel_res
    cd.use_fill_caps = True
    sp = cd.splines.new('NURBS' if smooth and len(points) > 2 else 'POLY')
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1.0)
    if sp.type == 'NURBS':
        sp.use_endpoint_u = True
        sp.order_u = min(4, len(points))
    o = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(o)
    cd.materials.append(mat)
    return o


def glow_card(name, loc, size, mat):
    """Camera-facing square card (for radial glows)."""
    cam = bpy.context.scene.camera
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-0.5, -0.5, 0), (0.5, -0.5, 0), (0.5, 0.5, 0), (-0.5, 0.5, 0)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = cam.rotation_euler
    o.scale = (size, size, size)
    me.materials.append(mat)
    return set_ray_glow_only(o)


def shell(name, r, mat, loc=(0, 0, 0), segs=48, glow_only=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=segs // 2, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(mat)
    return set_ray_glow_only(o) if glow_only else o
