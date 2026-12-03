"""
prop_kit: shared helpers for the hero skill-prop bakes (bake_props.py / props_tech.py).

Cycles (GPU when available, CPU fallback) + OIDN denoise, AgX colour, sun key + coloured rim
lights, procedural PBR material library (edge wear, AO grime, panel lines, rock, glass, fake
volumes), mesh builders (lathe, sculpted rock, faceted crystal, tubes, trusses), auto-framing so
every prop keeps the same centred footprint, and a numpy bloom pass that writes soft glow into
the transparent PNG.
"""
import math
import random

import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix, noise

RES = 480
ORTHO = 4.6


# --------------------------------------------------------------------------------------------
# Scene
# --------------------------------------------------------------------------------------------
def _enable_gpu(scene) -> str:
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for dev_type in ('CUDA', 'OPTIX'):
            try:
                prefs.compute_device_type = dev_type
                prefs.get_devices()
                gpus = [d for d in prefs.devices if d.type == dev_type]
                if gpus:
                    for d in prefs.devices:
                        d.use = d.type == dev_type
                    scene.cycles.device = 'GPU'
                    return dev_type
            except (TypeError, AttributeError):
                continue
    except KeyError:
        pass
    scene.cycles.device = 'CPU'
    return 'CPU'


def _world(scene, top=(0.16, 0.19, 0.27), horizon=(0.045, 0.055, 0.09), strength=1.0):
    world = bpy.data.worlds.new("PropStudio")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    rng = nt.nodes.new("ShaderNodeMapRange")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    # world Generated = view direction; remap up-component -1..1 -> 0..1
    nt.links.new(sep.outputs[2], rng.inputs[0])
    rng.inputs[1].default_value, rng.inputs[2].default_value = -1.0, 1.0
    nt.links.new(rng.outputs[0], ramp.inputs[0])
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.35, (0.004, 0.005, 0.01, 1)
    el[1].position, el[1].color = 1.0, (*top, 1)
    mid = el.new(0.52)
    mid.color = (*horizon, 1)
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = strength
    nt.links.new(bg.outputs[0], out.inputs[0])


def add_sun(name, direction, energy, color, angle=8.0):
    data = bpy.data.lights.new(name, 'SUN')
    data.energy = energy
    data.color = color
    data.angle = math.radians(angle)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    d = Vector(direction).normalized()
    obj.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    return obj


def setup_scene(elev=34.0, azim=-28.0, samples=128, rim_a=(0.25, 0.75, 1.0), rim_b=(1.0, 0.45, 0.25),
                key_energy=3.6, rim_energy=5.0, fill_energy=0.5, world_strength=1.0):
    """elev/azim: camera elevation above the horizon and azimuth (deg, 0 = camera on -Y)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    dev = _enable_gpu(scene)
    cy = scene.cycles
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
    except TypeError:
        pass
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 10, 3, 4
    cy.transmission_bounces, cy.transparent_max_bounces = 8, 24
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.sample_clamp_indirect = 6.0
    r = scene.render
    r.resolution_x = r.resolution_y = RES
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    vs = scene.view_settings
    try:
        vs.view_transform = 'AgX'
        for look in ('AgX - Punchy', 'Punchy', 'AgX - Medium High Contrast'):
            try:
                vs.look = look
                break
            except TypeError:
                continue
    except TypeError:
        vs.view_transform = 'Filmic'
    vs.exposure = 0.0
    _world(scene, strength=world_strength)

    cam_data = bpy.data.cameras.new("PropCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ORTHO
    cam_data.clip_start, cam_data.clip_end = 0.1, 100
    cam = bpy.data.objects.new("PropCam", cam_data)
    scene.collection.objects.link(cam)
    e, a = math.radians(elev), math.radians(azim)
    view_dir = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam.location = view_dir * 30
    cam.rotation_euler = (-view_dir).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam

    # camera-relative light rig: key upper-left-front, two coloured rims behind, cool fill below
    rot = cam.rotation_euler.to_matrix()
    def cam_dir(x, y, z):
        return rot @ Vector((x, y, z))
    add_sun("Key", cam_dir(-0.9, 1.0, 0.9), key_energy, (1.0, 0.95, 0.88), angle=6)
    add_sun("RimA", cam_dir(1.3, 0.5, -1.0), rim_energy, rim_a, angle=4)
    add_sun("RimB", cam_dir(-1.4, -0.2, -1.0), rim_energy * 0.75, rim_b, angle=4)
    add_sun("Fill", cam_dir(0.4, -1.0, 0.6), fill_energy, (0.55, 0.7, 1.0), angle=20)
    print(f"[PROPS] device={dev} look={vs.view_transform}/{vs.look}")
    return scene


# --------------------------------------------------------------------------------------------
# Node builder
# --------------------------------------------------------------------------------------------
class NB:
    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.nt = self.mat.node_tree
        self.nt.nodes.clear()
        self.out = self.nt.nodes.new("ShaderNodeOutputMaterial")

    def _plug(self, sock, v):
        if isinstance(v, bpy.types.Node):
            v = v.outputs[0]
        if isinstance(v, bpy.types.NodeSocket):
            self.nt.links.new(v, sock)
        elif v is not None:
            if isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == 'RGBA':
                v = (*v, 1.0)
            sock.default_value = v

    def n(self, kind, ins=None, **props):
        node = self.nt.nodes.new(kind)
        for k, v in props.items():
            setattr(node, k, v)
        for k, v in (ins or {}).items():
            self._plug(node.inputs[k], v)
        return node

    def math(self, op, a, b=None, c=None, clamp=False):
        node = self.n("ShaderNodeMath", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is not None:
                self._plug(node.inputs[i], v)
        return node.outputs[0]

    def vmath(self, op, a, b=None, scale=None):
        node = self.n("ShaderNodeVectorMath", operation=op)
        self._plug(node.inputs[0], a)
        if b is not None:
            self._plug(node.inputs[1], b)
        if scale is not None:
            self._plug(node.inputs[3], scale)
        return node.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else node.outputs['Vector']

    def mix(self, fac, a, b, blend='MIX'):
        node = self.n("ShaderNodeMix", data_type='RGBA', blend_type=blend)
        self._plug(node.inputs[0], fac)
        self._plug(node.inputs[6], a)
        self._plug(node.inputs[7], b)
        return node.outputs[2]

    def ramp(self, fac, stops, interp='LINEAR'):
        node = self.n("ShaderNodeValToRGB")
        node.color_ramp.interpolation = interp
        el = node.color_ramp.elements
        while len(el) < len(stops):
            el.new(0.5)
        for e, (pos, col) in zip(el, stops):
            e.position = pos
            e.color = (*col, 1.0) if len(col) == 3 else col
        self._plug(node.inputs[0], fac)
        return node.outputs[0]

    def coord(self, kind='Object'):
        return self.n("ShaderNodeTexCoord").outputs[kind]

    def noise(self, vec=None, scale=4.0, detail=6.0, rough=0.55, distort=0.0, out='Fac'):
        node = self.n("ShaderNodeTexNoise", ins={'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': distort})
        if vec is not None:
            self._plug(node.inputs['Vector'], vec)
        return node.outputs[out]

    def voronoi(self, vec=None, scale=5.0, feature='F1', out='Distance', rand=1.0):
        node = self.n("ShaderNodeTexVoronoi", feature=feature, ins={'Scale': scale, 'Randomness': rand})
        if vec is not None:
            self._plug(node.inputs['Vector'], vec)
        return node.outputs[out]

    def geo(self, out):
        return self.n("ShaderNodeNewGeometry").outputs[out]

    def edge_mask(self, radius=0.03, gain=6.0):
        """~1 on convex/hard edges via bevel-normal deviation."""
        bev = self.n("ShaderNodeBevel", samples=8, ins={'Radius': radius})
        d = self.vmath('DOT_PRODUCT', bev.outputs[0], self.geo('Normal'))
        return self.math('MULTIPLY', self.math('SUBTRACT', 1.0, d), gain, clamp=True)

    def ao(self, dist=0.4):
        return self.n("ShaderNodeAmbientOcclusion", samples=8, ins={'Distance': dist}).outputs['AO']

    def bump(self, height, strength=0.3, dist=0.05, normal=None):
        node = self.n("ShaderNodeBump", ins={'Strength': strength, 'Distance': dist, 'Height': height})
        if normal is not None:
            self._plug(node.inputs['Normal'], normal)
        return node.outputs[0]

    def bsdf(self, **ins):
        return self.n("ShaderNodeBsdfPrincipled", ins={k.replace('_', ' '): v for k, v in ins.items()})

    def emit(self, color, strength):
        return self.n("ShaderNodeEmission", ins={'Color': color, 'Strength': strength})

    def mixs(self, fac, s1, s2):
        node = self.n("ShaderNodeMixShader")
        self._plug(node.inputs[0], fac)
        self.nt.links.new(s1.outputs[0], node.inputs[1])
        self.nt.links.new(s2.outputs[0], node.inputs[2])
        return node

    def done(self, shader):
        self.nt.links.new(shader.outputs[0], self.out.inputs['Surface'])
        return self.mat


# --------------------------------------------------------------------------------------------
# Material library
# --------------------------------------------------------------------------------------------
def mat_emit(name, color, strength=6.0):
    nb = NB(name)
    return nb.done(nb.emit(color, strength))


def mat_paint(name, paint, metal=(0.62, 0.63, 0.66), rough=0.42, wear=0.6, panel=0.0, panel_scale=3.0,
              grime=0.55, metallic_paint=0.15, noise_scale=6.0):
    """Painted hard-surface: AO grime, worn bare-metal edges, optional panel lines."""
    nb = NB(name)
    co = nb.coord('Object')
    var = nb.noise(co, scale=noise_scale, detail=8)
    paint_col = nb.mix(nb.math('MULTIPLY', var, 0.5), paint, tuple(c * 0.62 for c in paint))
    brk = None
    if panel > 0:
        brick = nb.n("ShaderNodeTexBrick", ins={'Vector': co, 'Scale': panel_scale, 'Mortar Size': 0.012,
                                                 'Mortar Smooth': 0.1, 'Brick Width': 0.9, 'Row Height': 0.45})
        brk = brick.outputs['Fac']
        paint_col = nb.mix(nb.math('MULTIPLY', brk, panel), paint_col, tuple(c * 0.18 for c in paint))
    ao = nb.ao(0.35)
    paint_col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1.0, ao), grime), paint_col, (0.02, 0.018, 0.016))
    brk_noise = nb.noise(co, scale=14, detail=10, rough=0.7)
    w = nb.math('MULTIPLY', nb.edge_mask(0.025, 7.0), nb.math('ADD', brk_noise, -0.05))
    w = nb.math('MULTIPLY', w, wear * 2.2, clamp=True)
    base = nb.mix(w, paint_col, metal)
    metallic = nb.math('ADD', nb.math('MULTIPLY', w, 1.0 - metallic_paint), metallic_paint, clamp=True)
    rgh = nb.math('ADD', nb.math('MULTIPLY', w, -0.18), rough + 0.1 * 0.5)
    h = nb.math('ADD', nb.math('MULTIPLY', nb.noise(co, scale=40, detail=4), 0.3), nb.math('MULTIPLY', w, -0.4))
    if brk is not None:
        h = nb.math('ADD', h, nb.math('MULTIPLY', brk, -1.0))
    return nb.done(nb.bsdf(Base_Color=base, Metallic=metallic, Roughness=rgh, Normal=nb.bump(h, 0.35, 0.02)))


def mat_metal(name, color=(0.55, 0.56, 0.6), rough=0.3, edge_bright=0.35, aniso=0.0):
    nb = NB(name)
    co = nb.coord('Object')
    n1 = nb.noise(co, scale=9, detail=8)
    col = nb.mix(nb.math('MULTIPLY', nb.edge_mask(0.02, 6), edge_bright), nb.mix(n1, tuple(c * 0.8 for c in color), color), (0.95, 0.95, 0.97))
    col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1, nb.ao(0.3)), 0.6), col, (0.03, 0.03, 0.035))
    rgh = nb.math('ADD', nb.math('MULTIPLY', n1, 0.2), rough - 0.1)
    return nb.done(nb.bsdf(Base_Color=col, Metallic=1.0, Roughness=rgh, Anisotropic=aniso,
                           Normal=nb.bump(nb.noise(co, scale=60, detail=3), 0.12, 0.01)))


def mat_glass_thin(name, tint=(0.75, 0.9, 1.0), reflect=0.9, tint_amt=0.12):
    """Thin shell glass (dome canopy): transparent centre, glossy fresnel rim."""
    nb = NB(name)
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.35})
    transp = nb.n("ShaderNodeBsdfTransparent", ins={'Color': tuple(1 - (1 - c) * tint_amt for c in tint)})
    gloss = nb.n("ShaderNodeBsdfGlossy", ins={'Color': tint, 'Roughness': 0.04})
    fac = nb.math('MULTIPLY', lw.outputs['Fresnel'], reflect, clamp=True)
    return nb.done(nb.mixs(fac, transp, gloss))


def mat_glass(name, color=(0.8, 0.9, 1.0), rough=0.04, ior=1.5):
    nb = NB(name)
    return nb.done(nb.bsdf(Base_Color=color, Roughness=rough, IOR=ior, Transmission_Weight=1.0, Metallic=0.0))


def mat_fakevol(name, color, strength=3.0, power=2.2, noise_scale=3.0, noise_amt=0.7, opacity=0.9, axis=None):
    """Soft glowing 'volume' on a closed mesh: opaque-ish centre, feathered silhouette, noisy breakup.
    axis=(component, lo, hi) fades along an object axis (0=x,1=y,2=z)."""
    nb = NB(name)
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.5})
    core = nb.math('POWER', nb.math('SUBTRACT', 1.0, lw.outputs['Facing'], clamp=True), power)
    co = nb.coord('Object')
    nz = nb.noise(co, scale=noise_scale, detail=6, rough=0.6, distort=0.6)
    nz = nb.math('ADD', nb.math('MULTIPLY', nb.math('SUBTRACT', nz, 0.35), noise_amt * 2.2), 1.0 - noise_amt, clamp=True)
    fac = nb.math('MULTIPLY', core, nz)
    if axis is not None:
        comp, lo, hi = axis
        sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
        g = nb.n("ShaderNodeMapRange", ins={0: sep.outputs[comp], 1: lo, 2: hi, 3: 1.0, 4: 0.0})
        fac = nb.math('MULTIPLY', fac, nb.math('POWER', g.outputs[0], 1.6))
    fac = nb.math('MULTIPLY', fac, opacity, clamp=True)
    tr = nb.n("ShaderNodeBsdfTransparent")
    em = nb.emit(color, strength)
    return nb.done(nb.mixs(fac, tr, em))


def mat_hazard(name, c1=(0.9, 0.55, 0.04), c2=(0.02, 0.02, 0.025), scale=6.0, rough=0.45):
    nb = NB(name)
    co = nb.coord('Object')
    wave = nb.n("ShaderNodeTexWave", wave_type='BANDS', bands_direction='DIAGONAL', wave_profile='SAW',
                ins={'Vector': co, 'Scale': scale, 'Distortion': 0.0})
    band = nb.math('GREATER_THAN', wave.outputs['Fac'], 0.5)
    col = nb.mix(band, c1, c2)
    w = nb.math('MULTIPLY', nb.edge_mask(0.02, 6), nb.noise(co, scale=12), clamp=True)
    col = nb.mix(w, col, (0.6, 0.6, 0.62))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=w, Roughness=rough))


# --------------------------------------------------------------------------------------------
# Mesh helpers
# --------------------------------------------------------------------------------------------
def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def bm_to_obj(name, bm, mats=None, smooth=True, sharp_angle=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = link(bpy.data.objects.new(name, me))
    for m in (mats or []):
        me.materials.append(m)
    if smooth:
        me.shade_smooth()
        if sharp_angle is not None:
            try:
                me.set_sharp_from_angle(angle=math.radians(sharp_angle))
            except AttributeError:
                pass
    return obj


def place(obj, loc=(0, 0, 0), rot=(0, 0, 0), scale=None, parent=None):
    obj.location = loc
    obj.rotation_euler = rot
    if scale is not None:
        obj.scale = scale if isinstance(scale, (tuple, list)) else (scale,) * 3
    if parent is not None:
        obj.parent = parent
    return obj


def bevel(obj, width=0.02, segments=3, angle=35):
    m = obj.modifiers.new("Bevel", 'BEVEL')
    m.width = width
    m.segments = segments
    m.limit_method = 'ANGLE'
    m.angle_limit = math.radians(angle)
    m.use_clamp_overlap = True
    return obj


def subsurf(obj, levels=2):
    m = obj.modifiers.new("Subsurf", 'SUBSURF')
    m.levels = m.render_levels = levels
    return obj


def solidify(obj, thick=0.04, offset=-1.0):
    m = obj.modifiers.new("Solidify", 'SOLIDIFY')
    m.thickness = thick
    m.offset = offset
    return obj


def box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bev=0.02, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    obj = bm_to_obj(name, bm, [mat] if mat else None, sharp_angle=30)
    if bev > 0:
        bevel(obj, bev, 2)
    return place(obj, loc, rot, parent=parent)


def cyl(name, r, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, segs=32, bev=0.01, r2=None, parent=None):
    rr = r if r2 is None else r2
    return lathe(name, [(0, -depth / 2), (r, -depth / 2), (rr, depth / 2), (0, depth / 2)], segs, mat,
                 loc=loc, rot=rot, bev=bev, parent=parent)


def lathe(name, profile, segs=48, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), bev=0.0, sharp=35, parent=None, arc=360.0):
    """Revolve a (radius, z) profile around Z. Radius 0 points become poles."""
    bm = bmesh.new()
    full = abs(arc - 360.0) < 1e-3
    steps = segs if full else segs + 1
    rings = []
    for (r, z) in profile:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
            continue
        ring = []
        for i in range(steps):
            a = math.radians(arc) * i / segs
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(ring)
    for ra, rb in zip(rings, rings[1:]):
        n = steps if full else steps - 1
        for i in range(n):
            j = (i + 1) % steps
            if len(ra) == 1 and len(rb) == 1:
                continue
            if len(ra) == 1:
                bm.faces.new((ra[0], rb[i], rb[j]))
            elif len(rb) == 1:
                bm.faces.new((ra[i], rb[0], ra[j]))
            else:
                bm.faces.new((ra[i], rb[i], rb[j], ra[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = bm_to_obj(name, bm, [mat] if mat else None, sharp_angle=sharp)
    if bev > 0:
        bevel(obj, bev, 2, angle=sharp)
    return place(obj, loc, rot, parent=parent)


def ico(name, r, subdiv=3, loc=(0, 0, 0), mat=None, scale=None, parent=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    obj = bm_to_obj(name, bm, [mat] if mat else None, smooth=smooth)
    return place(obj, loc, (0, 0, 0), scale, parent)


def uvsphere(name, r, loc=(0, 0, 0), mat=None, segs=64, rings=32, scale=None, rot=(0, 0, 0), parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    obj = bm_to_obj(name, bm, [mat] if mat else None)
    return place(obj, loc, rot, scale, parent)


def tube(name, pts, radius, mat=None, res=12, parent=None, taper=None):
    """Smooth bezier tube through 3D points (cables, pipes, vapour tendrils)."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.resolution_u = res
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    if taper is not None:
        for bp, t in zip(sp.bezier_points, taper):
            bp.radius = t
    obj = link(bpy.data.objects.new(name, cu))
    if mat:
        cu.materials.append(mat)
    return place(obj, parent=parent)


def rock_mesh(name, seed, radius=1.0, squash=(1.2, 1.0, 0.85), subdiv=5, rough=0.22, craters=7,
              strata=0.0, strata_axis=(0.3, 0.2, 1.0), mat=None):
    """Sculpted asteroid: fbm + ridged lumps, bowl craters with raised rims, optional strata ledges."""
    rnd = random.Random(seed)
    off = Vector((rnd.uniform(-50, 50), rnd.uniform(-50, 50), rnd.uniform(-50, 50)))
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    cr = []
    for _ in range(craters):
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.4, 1))).normalized()
        cr.append((d, rnd.uniform(0.18, 0.45), rnd.uniform(0.07, 0.15)))
    sa = Vector(strata_axis).normalized()
    for v in bm.verts:
        p = v.co.normalized()
        q = p * 1.05 + off
        h = noise.fractal(q, 0.85, 2.0, 6) * rough
        h += noise.noise(p * 0.6 + off * 0.5) * rough * 0.8
        h += noise.ridged_multi_fractal(p * 2.0 + off, 0.9, 2.0, 4, 1.0, 2.0) * 0.05
        (d1, d2, *_), _pts = noise.voronoi(p * 2.6 + off, distance_metric='DISTANCE', exponent=2.5)
        h += min(d2 - d1, 0.35) * 0.12
        if strata > 0:
            s = p.dot(sa) * 9.0 + noise.noise(p * 2 + off) * 1.4
            h += (s - math.floor(s)) * strata
        for d, cr_r, depth in cr:
            ang = math.acos(max(-1.0, min(1.0, p.dot(d))))
            t = ang / cr_r
            if t < 1.0:
                h -= depth * (1 - t * t) * 1.4
            elif t < 1.6:
                h += depth * 0.55 * math.sin((t - 1.0) / 0.6 * math.pi)
        v.co = Vector((p.x * squash[0], p.y * squash[1], p.z * squash[2])) * radius * (1.0 + h)
    obj = bm_to_obj(name, bm, [mat] if mat else None)
    return obj


def surface_point(obj, direction):
    """World-space point + normal on obj's mesh vertex furthest along direction."""
    d = Vector(direction).normalized()
    mw = obj.matrix_world
    best = max(obj.data.vertices, key=lambda v: (mw @ v.co).dot(d))
    return mw @ best.co, (mw.to_3x3() @ best.normal).normalized()


def crystal(name, r=0.12, h=0.8, tip=0.3, sides=6, taper=0.85, mat=None, seed=0):
    """Faceted hexagonal crystal standing on +Z from the origin (flat shaded)."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    rings = []
    for z, rr in ((-0.15, r * 0.95), (h * 0.5, r * (1 + taper) / 2), (h, r * taper)):
        ring = []
        for i in range(sides):
            a = 2 * math.pi * i / sides + rnd.uniform(-0.12, 0.12)
            k = rr * rnd.uniform(0.85, 1.12)
            ring.append(bm.verts.new((k * math.cos(a), k * math.sin(a), z)))
        rings.append(ring)
    top = bm.verts.new((rnd.uniform(-r, r) * 0.25, rnd.uniform(-r, r) * 0.25, h + tip))
    for ra, rb in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((ra[i], ra[j], rb[j], rb[i]))
    for i in range(sides):
        bm.faces.new((rings[-1][i], rings[-1][(i + 1) % sides], top))
    bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm_to_obj(name, bm, [mat] if mat else None, smooth=False)


def orient(obj, pos, normal, roll=0.0, sink=0.0):
    """Stand an object's +Z along `normal` at `pos` (sunk by `sink`)."""
    q = Vector(normal).to_track_quat('Z', 'Y')
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = q @ Matrix.Rotation(roll, 4, 'Z').to_quaternion()
    obj.location = Vector(pos) - Vector(normal) * sink
    return obj


def truss(name, a, b, width=0.12, segs=6, mat=None, r=0.012, parent=None):
    """Square lattice truss between points a and b (4 rails + zig-zag braces) as one mesh."""
    a, b = Vector(a), Vector(b)
    axis = (b - a)
    length = axis.length
    rot = axis.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bm = bmesh.new()
    hw = width / 2
    corners = [Vector((x, y, 0)) for x, y in ((-hw, -hw), (hw, -hw), (hw, hw), (-hw, hw))]

    def strut(p, q):
        d = q - p
        m = Matrix.Translation((p + q) / 2) @ d.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=r, radius2=r, depth=d.length, matrix=m)

    for c in corners:
        strut(c, c + Vector((0, 0, length)))
    for i in range(segs):
        z0, z1 = length * i / segs, length * (i + 1) / segs
        for k in range(4):
            c0, c1 = corners[k], corners[(k + 1) % 4]
            p, q = (c0 + Vector((0, 0, z0)), c1 + Vector((0, 0, z1))) if i % 2 == 0 else (c1 + Vector((0, 0, z0)), c0 + Vector((0, 0, z1)))
            strut(p, q)
    obj = bm_to_obj(name, bm, [mat] if mat else None, sharp_angle=40)
    obj.matrix_world = Matrix.Translation(a) @ rot
    if parent is not None:
        obj.parent = parent
    return obj


def sparks(name, n, center, spread, size, mat, seed=1, parent=None, bias=(0, 0, 0)):
    rnd = random.Random(seed)
    bm = bmesh.new()
    c, b = Vector(center), Vector(bias)
    for _ in range(n):
        p = c + Vector((rnd.gauss(0, spread), rnd.gauss(0, spread), rnd.gauss(0, spread))) + b * rnd.random()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=size * rnd.uniform(0.4, 1.0), matrix=Matrix.Translation(p))
    obj = bm_to_obj(name, bm, [mat])
    obj["noframe"] = True
    return place(obj, parent=parent) if parent else obj


# --------------------------------------------------------------------------------------------
# Framing, render, bloom
# --------------------------------------------------------------------------------------------
def frame_objects(fill=0.84):
    """Scale + recentre every object so the prop fills `fill` of the frame, centred."""
    scene = bpy.context.scene
    cam = scene.camera
    root = bpy.data.objects.new("PropRoot", None)
    link(root)
    for o in scene.objects:
        if o.type in ('MESH', 'CURVE', 'EMPTY', 'LIGHT', 'FONT') and o.parent is None and o not in (root,) and o.type != 'LIGHT':
            o.parent = root
    bpy.context.view_layer.update()
    cam_inv = cam.matrix_world.inverted()
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in scene.objects:
        if o.type not in ('MESH', 'CURVE', 'FONT') or o.get("noframe") or o.hide_render:
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        n = len(me.vertices)
        if n:
            co = np.empty(n * 3, np.float32)
            me.vertices.foreach_get('co', co)
            co = np.c_[co.reshape(n, 3), np.ones(n, np.float32)]
            m = np.array(cam_inv @ o.matrix_world, np.float32)
            pts.append((co @ m.T)[:, :2])
        ev.to_mesh_clear()
    allp = np.concatenate(pts)
    lo, hi = allp.min(0), allp.max(0)
    center = (lo + hi) / 2
    half = float((hi - lo).max()) / 2
    s = fill * ORTHO / 2 / half
    root.scale = (s, s, s)
    shift = cam.matrix_world.to_3x3() @ Vector((-center[0] * s, -center[1] * s, 0))
    root.location = shift
    bpy.context.view_layer.update()
    return s


def _blur(a, r):
    """Approximate gaussian: three separable box blurs of radius r (edge-clamped)."""
    for _ in range(3):
        for ax in (0, 1):
            pad = [(0, 0)] * a.ndim
            pad[ax] = (r + 1, r)
            p = np.pad(a, pad, mode='edge')
            c = np.cumsum(p, axis=ax)
            hi = np.take(c, np.arange(2 * r + 1, c.shape[ax]), axis=ax)
            lo = np.take(c, np.arange(0, c.shape[ax] - 2 * r - 1), axis=ax)
            a = (hi - lo) / (2 * r + 1)
    return a


def post_glow(path, threshold=0.7, strength=0.9, radii=(3, 9, 22), weights=(0.45, 0.35, 0.3)):
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    a = px[..., 3:4]
    pm = px[..., :3] * a
    lum = pm.max(axis=2, keepdims=True)
    src = pm * np.clip((lum - threshold) / (1 - threshold), 0, 1)
    glow = sum(_blur(src, r) * wt for r, wt in zip(radii, weights)) * strength
    out_pm = pm + glow * (1 - a * 0.5)
    ga = np.clip(glow.max(axis=2, keepdims=True) * 1.4, 0, 1)
    out_a = np.clip(a + ga * (1 - a), 0, 1)
    out_rgb = np.clip(np.where(out_a > 1e-4, out_pm / np.maximum(out_a, 1e-4), 0), 0, 1)
    out = np.concatenate([out_rgb, out_a], axis=2).astype(np.float32)
    img.pixels.foreach_set(out.ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


def render_prop(path, fill=0.84, glow=0.9):
    import os
    import time
    os.makedirs(os.path.dirname(path), exist_ok=True)
    frame_objects(fill)
    scene = bpy.context.scene
    scene.render.filepath = path
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    if glow > 0:
        post_glow(path, strength=glow)
    print(f"[PROPS] {os.path.basename(path)} rendered in {time.time() - t0:.1f}s")
