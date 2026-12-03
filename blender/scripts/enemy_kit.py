"""
Enemy sprite kit: Cycles scene, procedural weathered hull materials and bmesh primitives
used by bake_enemies.py / enemy_bosses.py.

Convention (same as the original enemy sprites): top-down orthographic camera, every hostile
faces DOWN the image (nose toward -Y, engines toward +Y, +Z toward the camera).
`Kit.finish()` fits the whole ship into a fixed fraction of the 1024px frame and centres it.
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

RES = 1024
ORTHO = 7.6
CAM_POS = (0.0, 0.52, 11.0)
CAM_ROT_X = -4.2  # degrees, identical to the legacy enemy camera


def lin(c):
    """sRGB hex string or 0..1 tuple -> linear RGB tuple."""
    if isinstance(c, str):
        c = c.lstrip("#")
        c = tuple(int(c[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    return tuple(v ** 2.2 for v in c[:3])


def _try_set(obj, attr, value):
    try:
        setattr(obj, attr, value)
        return True
    except (TypeError, AttributeError, ValueError):
        return False


# ------------------------------------------------------------------ scene

def setup_scene(samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    cy = scene.cycles
    cy.device = "CPU"
    cy.samples = samples
    _try_set(cy, "use_adaptive_sampling", True)
    _try_set(cy, "adaptive_threshold", 0.03)
    _try_set(cy, "use_denoising", True)
    _try_set(cy, "denoiser", "OPENIMAGEDENOISE")
    cy.max_bounces = 4
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 2
    cy.transmission_bounces = 4
    cy.transparent_max_bounces = 8
    _try_set(cy, "caustics_reflective", False)
    _try_set(cy, "caustics_refractive", False)
    scene.render.resolution_x = RES
    scene.render.resolution_y = RES
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    _try_set(scene.view_settings, "view_transform", "AgX")
    _try_set(scene.view_settings, "look", "AgX - Medium High Contrast")
    scene.view_settings.exposure = 0.15

    world = bpy.data.worlds.new("EnemyWorld")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.05, 0.06, 0.10, 1.0)
    bg.inputs[1].default_value = 0.6

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ORTHO
    cam_data.clip_end = 60
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = CAM_POS
    cam.rotation_euler = (math.radians(CAM_ROT_X), 0, 0)
    scene.camera = cam

    # key (upper-left, high), cool fill, two grazing rims for silhouette pop
    _sun("Key", (-0.55, 0.45, 0.78), 4.2, (1.0, 0.95, 0.88), angle=4)
    _sun("Fill", (0.6, -0.3, 0.55), 0.9, (0.55, 0.70, 1.0), angle=20)
    _sun("RimA", (0.9, 0.35, 0.18), 2.6, (0.75, 0.88, 1.0), angle=3)
    _sun("RimB", (-0.85, -0.45, 0.20), 1.6, (1.0, 0.72, 0.55), angle=3)
    return scene


def _sun(name, src_dir, energy, color, angle=5):
    ld = bpy.data.lights.new(name, "SUN")
    ld.energy = energy
    ld.color = color
    ld.angle = math.radians(angle)
    ob = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = Vector(src_dir).normalized().to_track_quat("Z", "Y").to_euler()
    return ob


# ------------------------------------------------------------------ materials

def _n(nt, kind):
    return nt.nodes.new(kind)


def _math(nt, op, a, b=None, c=None, clamp=False):
    m = _n(nt, "ShaderNodeMath")
    m.operation = op
    m.use_clamp = clamp
    for i, v in enumerate((a, b, c)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            m.inputs[i].default_value = v
        else:
            nt.links.new(v, m.inputs[i])
    return m.outputs[0]


def _maprange(nt, v, fmin, fmax, tmin=0.0, tmax=1.0):
    m = _n(nt, "ShaderNodeMapRange")
    m.clamp = True
    m.inputs["From Min"].default_value = fmin
    m.inputs["From Max"].default_value = fmax
    m.inputs["To Min"].default_value = tmin
    m.inputs["To Max"].default_value = tmax
    nt.links.new(v, m.inputs["Value"])
    return m.outputs["Result"]


def _mix(nt, fac, a, b):
    m = _n(nt, "ShaderNodeMix")
    m.data_type = "RGBA"
    for idx, v in ((0, fac), (6, a), (7, b)):
        if isinstance(v, (int, float)):
            m.inputs[idx].default_value = v
        elif isinstance(v, tuple):
            m.inputs[idx].default_value = (*v[:3], 1.0)
        else:
            nt.links.new(v, m.inputs[idx])
    return m.outputs[2]


def _bsdf(mat):
    nt = mat.node_tree
    return nt, next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")


def _new_mat(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    return mat


def mat_paint(name, color, panel=1.0, wear=1.0, grime=1.0, metallic=0.35, rough=0.42,
              stretch=(1.0, 0.5, 1.0), seam_depth=1.0):
    """Weathered hull paint: two-scale panel seams (bump), per-panel tone patchwork,
    AO cavity grime, exhaust streaks and bevel-detected edge wear down to bare metal."""
    mat = _new_mat(name)
    nt, b = _bsdf(mat)
    L = nt.links.new
    base = lin(color)
    tc = _n(nt, "ShaderNodeTexCoord")
    mp = _n(nt, "ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    L(tc.outputs["Object"], mp.inputs["Vector"])
    vec = mp.outputs["Vector"]

    def seams(scale, width):
        out = []
        for feat in ("F1", "F2"):
            v = _n(nt, "ShaderNodeTexVoronoi")
            v.voronoi_dimensions = "3D"
            v.feature = feat
            v.distance = "CHEBYCHEV"
            v.inputs["Scale"].default_value = scale
            v.inputs["Randomness"].default_value = 0.55
            L(vec, v.inputs["Vector"])
            out.append(v)
        d = _math(nt, "SUBTRACT", out[1].outputs["Distance"], out[0].outputs["Distance"])
        return _maprange(nt, d, 0.0, width, 1.0, 0.0), out[0].outputs["Color"]

    seam_a, cell = seams(1.6 * panel, 0.03)
    seam_b, _ = seams(4.2 * panel, 0.022)
    seam = _math(nt, "MAXIMUM", seam_a, _math(nt, "MULTIPLY", seam_b, 0.7))

    bw = _n(nt, "ShaderNodeRGBToBW")
    L(cell, bw.inputs[0])
    tone = _maprange(nt, bw.outputs[0], 0.0, 1.0, 0.78, 1.12)

    ao = _n(nt, "ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 0.45
    cav = _math(nt, "SUBTRACT", 1.0, ao.outputs["AO"])
    nz = _n(nt, "ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 3.5
    nz.inputs["Detail"].default_value = 8.0
    L(vec, nz.inputs["Vector"])
    blot = _maprange(nt, nz.outputs["Fac"], 0.50, 0.72)
    st_map = _n(nt, "ShaderNodeMapping")
    st_map.inputs["Scale"].default_value = (9.0, 0.6, 9.0)
    L(tc.outputs["Object"], st_map.inputs["Vector"])
    st = _n(nt, "ShaderNodeTexNoise")
    st.inputs["Scale"].default_value = 2.5
    st.inputs["Detail"].default_value = 3.0
    L(st_map.outputs["Vector"], st.inputs["Vector"])
    streak = _maprange(nt, st.outputs["Fac"], 0.52, 0.75)
    dirt = _math(nt, "MULTIPLY_ADD", cav, 1.4, _math(nt, "MULTIPLY", blot, 0.30))
    dirt = _math(nt, "ADD", dirt, _math(nt, "MULTIPLY", streak, 0.22))
    dirt = _math(nt, "ADD", dirt, _math(nt, "MULTIPLY", seam, 0.55))
    dirt = _math(nt, "MULTIPLY", dirt, grime, clamp=True)

    geo = _n(nt, "ShaderNodeNewGeometry")
    bev = _n(nt, "ShaderNodeBevel")
    bev.samples = 6
    bev.inputs["Radius"].default_value = 0.03
    dot = _n(nt, "ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    L(bev.outputs["Normal"], dot.inputs[0])
    L(geo.outputs["Normal"], dot.inputs[1])
    edge = _maprange(nt, dot.outputs["Value"], 0.985, 0.88)
    wn = _n(nt, "ShaderNodeTexNoise")
    wn.inputs["Scale"].default_value = 16.0
    wn.inputs["Detail"].default_value = 4.0
    L(vec, wn.inputs["Vector"])
    chip = _maprange(nt, wn.outputs["Fac"], 0.42, 0.62)
    wear_m = _math(nt, "MULTIPLY", _math(nt, "MULTIPLY", edge, chip), wear, clamp=True)

    toned = _n(nt, "ShaderNodeVectorMath")
    toned.operation = "SCALE"
    toned.inputs[0].default_value = base
    L(tone, toned.inputs["Scale"])
    dark = tuple(v * 0.18 for v in base)
    col = _mix(nt, dirt, toned.outputs["Vector"], dark)
    col = _mix(nt, wear_m, col, (0.42, 0.42, 0.44))
    L(col, b.inputs["Base Color"])
    L(_math(nt, "ADD", metallic, _math(nt, "MULTIPLY", wear_m, 0.6), clamp=True), b.inputs["Metallic"])
    r = _math(nt, "ADD", rough, _math(nt, "MULTIPLY", dirt, 0.3))
    L(_math(nt, "SUBTRACT", r, _math(nt, "MULTIPLY", wear_m, 0.2), clamp=True), b.inputs["Roughness"])
    bump = _n(nt, "ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.55 * seam_depth
    bump.inputs["Distance"].default_value = 0.03
    L(_math(nt, "SUBTRACT", 1.0, seam), bump.inputs["Height"])
    L(bump.outputs["Normal"], b.inputs["Normal"])
    return mat


def mat_metal(name, color, rough=0.38, metallic=0.85):
    return mat_paint(name, color, panel=2.2, wear=0.35, grime=0.8, metallic=metallic, rough=rough, seam_depth=0.5)


def mat_glow(name, color, strength=6.0):
    mat = _new_mat(name)
    _, b = _bsdf(mat)
    c = lin(color)
    b.inputs["Base Color"].default_value = (*c, 1.0)
    b.inputs["Emission Color"].default_value = (*c, 1.0)
    b.inputs["Emission Strength"].default_value = strength
    b.inputs["Roughness"].default_value = 0.3
    return mat


def mat_glass(name, color, strength=2.5):
    """Sensor lens / canopy: dark glossy glass with an inner emissive tint."""
    mat = _new_mat(name)
    _, b = _bsdf(mat)
    c = lin(color)
    b.inputs["Base Color"].default_value = (*[v * 0.25 for v in c], 1.0)
    b.inputs["Roughness"].default_value = 0.06
    b.inputs["Metallic"].default_value = 0.0
    _try_set(b.inputs["Coat Weight"], "default_value", 1.0)
    b.inputs["Emission Color"].default_value = (*c, 1.0)
    b.inputs["Emission Strength"].default_value = strength
    return mat


def mat_crystal(name, color, strength=3.0):
    """Faceted emissive crystal / ice: glossy, partly transmissive, glowing from within."""
    mat = _new_mat(name)
    nt, b = _bsdf(mat)
    c = lin(color)
    b.inputs["Base Color"].default_value = (*c, 1.0)
    b.inputs["Roughness"].default_value = 0.12
    _try_set(b.inputs["Transmission Weight"], "default_value", 0.35)
    b.inputs["Emission Color"].default_value = (*c, 1.0)
    lw = _n(nt, "ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.35
    nt.links.new(_maprange(nt, lw.outputs["Facing"], 0.0, 1.0, strength * 0.35, strength * 1.3),
                 b.inputs["Emission Strength"])
    return mat


def mat_plume(name, color, strength=7.0):
    """Exhaust plume on a cone pointing +Y: bright at the nozzle, fading to transparent."""
    mat = _new_mat(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = _n(nt, "ShaderNodeOutputMaterial")
    tc = _n(nt, "ShaderNodeTexCoord")
    sep = _n(nt, "ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    fade = _maprange(nt, sep.outputs["Z"], 0.0, 1.0, 1.0, 0.0)
    em = _n(nt, "ShaderNodeEmission")
    em.inputs["Color"].default_value = (*lin(color), 1.0)
    em.inputs["Strength"].default_value = strength
    tr = _n(nt, "ShaderNodeBsdfTransparent")
    mx = _n(nt, "ShaderNodeMixShader")
    nt.links.new(_math(nt, "POWER", fade, 1.6), mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    return mat


def mat_solar(name, cell="#13235a", frame="#d9a441"):
    """Solar collector: blue photovoltaic cell grid with gold frame lines."""
    mat = _new_mat(name)
    nt, b = _bsdf(mat)
    tc = _n(nt, "ShaderNodeTexCoord")
    br = _n(nt, "ShaderNodeTexBrick")
    br.offset = 0.0
    br.squash = 1.0
    br.inputs["Scale"].default_value = 6.0
    br.inputs["Mortar Size"].default_value = 0.025
    br.inputs["Brick Width"].default_value = 0.5
    br.inputs["Row Height"].default_value = 0.25
    br.inputs["Color1"].default_value = (*lin(cell), 1.0)
    br.inputs["Color2"].default_value = (*[v * 1.4 for v in lin(cell)], 1.0)
    br.inputs["Mortar"].default_value = (*lin(frame), 1.0)
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(_math(nt, "MULTIPLY", br.outputs["Fac"], 0.7), b.inputs["Metallic"])
    b.inputs["Roughness"].default_value = 0.18
    b.inputs["Emission Color"].default_value = (*lin(cell), 1.0)
    b.inputs["Emission Strength"].default_value = 0.6
    return mat


def mat_hazard(name, c1="#f5b301", c2="#16161a", scale=6.0):
    """Diagonal hazard chevron stripes with a little grime."""
    mat = _new_mat(name)
    nt, b = _bsdf(mat)
    tc = _n(nt, "ShaderNodeTexCoord")
    wv = _n(nt, "ShaderNodeTexWave")
    wv.wave_type = "BANDS"
    wv.bands_direction = "DIAGONAL"
    wv.wave_profile = "SAW"
    wv.inputs["Scale"].default_value = scale
    nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
    band = _math(nt, "GREATER_THAN", wv.outputs["Fac"], 0.5)
    nz = _n(nt, "ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 9.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    col = _mix(nt, band, lin(c1), lin(c2))
    col = _mix(nt, _maprange(nt, nz.outputs["Fac"], 0.55, 0.8, 0.0, 0.6), col, (0.03, 0.03, 0.03))
    nt.links.new(col, b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Metallic"].default_value = 0.2
    return mat


def mat_sail(name, color, strength=2.5):
    """Translucent tattered energy sail: emissive edge-lit membrane with noise holes."""
    mat = _new_mat(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = _n(nt, "ShaderNodeOutputMaterial")
    tc = _n(nt, "ShaderNodeTexCoord")
    nz = _n(nt, "ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 3.0
    nz.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    holes = _maprange(nt, nz.outputs["Fac"], 0.60, 0.64, 1.0, 0.0)
    em = _n(nt, "ShaderNodeEmission")
    em.inputs["Color"].default_value = (*lin(color), 1.0)
    nt.links.new(_maprange(nt, nz.outputs["Fac"], 0.3, 0.6, strength * 0.4, strength), em.inputs["Strength"])
    tr = _n(nt, "ShaderNodeBsdfTransparent")
    mx = _n(nt, "ShaderNodeMixShader")
    nt.links.new(_math(nt, "MULTIPLY", holes, 0.8), mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    return mat


def mat_void(name):
    """Pure light-swallowing black (singularity core)."""
    mat = _new_mat(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = _n(nt, "ShaderNodeOutputMaterial")
    em = _n(nt, "ShaderNodeEmission")
    em.inputs["Color"].default_value = (0, 0, 0, 1)
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return mat


def mat_accretion(name, inner="#ffd27a", outer="#c026d3", strength=9.0):
    """Radial gradient emissive disc for the accretion ring (object-space radius)."""
    mat = _new_mat(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = _n(nt, "ShaderNodeOutputMaterial")
    tc = _n(nt, "ShaderNodeTexCoord")
    ln = _n(nt, "ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(tc.outputs["Object"], ln.inputs[0])
    t = _maprange(nt, ln.outputs["Value"], 0.62, 1.45)
    sw = _n(nt, "ShaderNodeTexWave")
    sw.wave_type = "RINGS"
    sw.inputs["Scale"].default_value = 3.0
    sw.inputs["Distortion"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], sw.inputs["Vector"])
    col = _mix(nt, t, lin(inner), lin(outer))
    em = _n(nt, "ShaderNodeEmission")
    nt.links.new(col, em.inputs["Color"])
    nt.links.new(_maprange(nt, sw.outputs["Fac"], 0.0, 1.0, strength * 0.5, strength * 1.2), em.inputs["Strength"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return mat


# ------------------------------------------------------------------ geometry kit

def _rot(rot_deg):
    return tuple(math.radians(a) for a in rot_deg)


class Kit:
    """Builds one ship. All parts are parented to a root empty so finish() can fit the frame."""

    def __init__(self, seed=1):
        self.rng = random.Random(seed)
        self.root = bpy.data.objects.new("ShipRoot", None)
        bpy.context.scene.collection.objects.link(self.root)
        self.coll = bpy.context.scene.collection
        self._dg_dirty = True
        self._dg = None

    # ---- core
    def _emit(self, name, bm, mat, loc, rot, bevel, smooth=True, surf=True):
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(name, me)
        self.coll.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = _rot(rot)
        ob.parent = self.root
        if mat:
            me.materials.append(mat)
        if smooth:
            for p in me.polygons:
                p.use_smooth = True
        if bevel > 0:
            mod = ob.modifiers.new("Bevel", "BEVEL")
            mod.width = bevel
            mod.segments = 2
            mod.limit_method = "ANGLE"
            mod.angle_limit = math.radians(30)
            _try_set(mod, "harden_normals", True)
        elif smooth:
            for p in me.polygons:
                p.use_smooth = False
        ob["surf"] = surf
        self._dg_dirty = True
        return ob

    def box(self, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02, taper=None, surf=True):
        """Box; taper=(sx, sy) scales the top (+Z) face for sloped armour blocks."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            if taper and v.co.z > 0:
                v.co.x *= taper[0]
                v.co.y *= taper[1]
            v.co.x *= size[0]
            v.co.y *= size[1]
            v.co.z *= size[2]
        return self._emit("Box", bm, mat, loc, rot, bevel, surf=surf)

    def cyl(self, r, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, seg=20, bevel=0.012, r2=None, surf=True):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                              radius2=r if r2 is None else r2, depth=depth)
        return self._emit("Cyl", bm, mat, loc, rot, bevel, surf=surf)

    def cyl_y(self, r, depth, loc, mat=None, seg=16, bevel=0.01, r2=None, surf=False):
        """Cylinder along Y (barrels, nozzles). r is at -Y end, r2 at +Y end."""
        return self.cyl(r, depth, loc, (-90, 0, 0), mat, seg, bevel, r2, surf)

    def sphere(self, r, loc=(0, 0, 0), mat=None, scale=(1, 1, 1), seg=24, surf=True, rot=(0, 0, 0)):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(8, seg // 2), radius=r)
        for v in bm.verts:
            v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
        return self._emit_smooth("Sph", bm, mat, loc, rot, surf)

    def _emit_smooth(self, name, bm, mat, loc, rot, surf):
        ob = self._emit(name, bm, mat, loc, rot, 0.0, smooth=False, surf=surf)
        for p in ob.data.polygons:
            p.use_smooth = True
        return ob

    def torus(self, R, r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, seg=48, rseg=10, arc=360.0, a0=0.0,
              scale_z=1.0, surf=False):
        bm = bmesh.new()
        closed = arc >= 359.9
        n = seg if closed else seg + 1
        rings = []
        for i in range(n):
            a = math.radians(a0 + arc * i / seg)
            ring = []
            for j in range(rseg):
                b = 2 * math.pi * j / rseg
                rr = R + r * math.cos(b)
                ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), r * math.sin(b) * scale_z)))
            rings.append(ring)
        for i in range(n if closed else n - 1):
            r0, r1 = rings[i], rings[(i + 1) % n]
            for j in range(rseg):
                jn = (j + 1) % rseg
                bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))
        if not closed:
            bm.faces.new(list(reversed(rings[0])))
            bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._emit_smooth("Tor", bm, mat, loc, rot, surf)

    def loft(self, sections, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.025, surf=True):
        """sections: [(y, [(x, z), ...]), ...] equal point counts, CCW in XZ."""
        bm = bmesh.new()
        rings = [[bm.verts.new((x, y, z)) for (x, z) in pts] for y, pts in sections]
        n = len(rings[0])
        for a, b in zip(rings, rings[1:]):
            for j in range(n):
                jn = (j + 1) % n
                try:
                    bm.faces.new((a[j], a[jn], b[jn], b[j]))
                except ValueError:
                    pass
        for ring, rev in ((rings[0], True), (rings[-1], False)):
            try:
                bm.faces.new(list(reversed(ring)) if rev else ring)
            except ValueError:
                pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._emit("Loft", bm, mat, loc, rot, bevel, surf=surf)

    def prism(self, pts, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02, top_scale=1.0, surf=True):
        """Extrude a 2D XY outline along Z (centred). top_scale < 1 chamfers the top."""
        bm = bmesh.new()
        cx = sum(p[0] for p in pts) / len(pts)
        cy = sum(p[1] for p in pts) / len(pts)
        lo = [bm.verts.new((x, y, -depth / 2)) for x, y in pts]
        hi = [bm.verts.new((cx + (x - cx) * top_scale, cy + (y - cy) * top_scale, depth / 2)) for x, y in pts]
        bm.faces.new(list(reversed(lo)))
        bm.faces.new(hi)
        n = len(pts)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._emit("Prism", bm, mat, loc, rot, bevel, surf=surf)

    def wing(self, root, tip, mat=None, bevel=0.015, surf=True):
        """root/tip: equal-length 3D loops (use chord())."""
        bm = bmesh.new()
        a = [bm.verts.new(p) for p in root]
        b = [bm.verts.new(p) for p in tip]
        n = len(a)
        for j in range(n):
            jn = (j + 1) % n
            bm.faces.new((a[j], a[jn], b[jn], b[j]))
        bm.faces.new(list(reversed(a)))
        bm.faces.new(b)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._emit("Wing", bm, mat, (0, 0, 0), (0, 0, 0), bevel, surf=surf)

    def beam(self, p0, p1, r, mat=None, seg=10, bevel=0.0, surf=False):
        """Cylinder strut between two points."""
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        ob = self.cyl(r, d.length, (p0 + p1) / 2, (0, 0, 0), mat, seg, bevel, surf=surf)
        ob.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        return ob

    def bar(self, p0, p1, w, h, mat=None, bevel=0.01, surf=True):
        """Rectangular bar between two XY points at their Z."""
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        ob = self.box((w, d.length, h), (p0 + p1) / 2, (0, 0, 0), mat, bevel, surf=surf)
        ob.rotation_euler = (0, 0, math.atan2(-d.x, d.y))
        return ob

    # ---- surface queries
    def surface(self, x, y, z_top=8.0):
        """Raycast straight down; returns (z, normal, obj) of the top-most 'surf' hull, or None."""
        if self._dg_dirty:
            bpy.context.view_layer.update()
            self._dg = bpy.context.evaluated_depsgraph_get()
            self._dg_dirty = False
        origin = Vector((x, y, z_top))
        for _ in range(6):
            hit, loc, nor, _i, ob, _m = bpy.context.scene.ray_cast(self._dg, origin, Vector((0, 0, -1)))
            if not hit:
                return None
            if ob.get("surf", False):
                return loc.z, nor, ob
            origin = loc + Vector((0, 0, -1e-3))
        return None

    def on_surface(self, x, y, fn, lift=0.0):
        """Call fn(z, normal) at the hull surface under (x, y); returns fn's result or None."""
        s = self.surface(x, y)
        if s is None:
            return None
        return fn(s[0] + lift, s[1])

    # ---- fitting / render
    def finish(self, frac, out_path, y_bias=0.0):
        """Scale+centre the whole ship so its larger side spans `frac` of the frame, then render."""
        scene = bpy.context.scene
        cam = scene.camera
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()

        def bounds():
            inv = cam.matrix_world.inverted()
            xs, ys = [], []
            for ob in scene.objects:
                if ob.type != "MESH" or ob.get("nofit"):
                    continue
                ev = ob.evaluated_get(dg)
                mw = ob.matrix_world
                for c in ev.bound_box:
                    p = inv @ (mw @ Vector(c))
                    xs.append(p.x)
                    ys.append(p.y)
            return min(xs), max(xs), min(ys), max(ys)

        x0, x1, y0, y1 = bounds()
        s = frac * ORTHO / max(x1 - x0, y1 - y0)
        self.root.scale = (s, s, s)
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        x0, x1, y0, y1 = bounds()
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 - y_bias * ORTHO
        shift = cam.matrix_world.to_3x3() @ Vector((-cx, -cy, 0))
        self.root.location = self.root.location + shift
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        print(f"[ENEMY_BAKE] {out_path} fit={s:.3f}")


# ------------------------------------------------------------------ profile helpers

def oct_sec(hw, ht, hb, top=0.58, bot=0.54, chine=0.0):
    """Octagonal hull cross-section (x, z) points."""
    tw, bw = hw * top, hw * bot
    return [(-tw, ht), (-hw, chine + ht * 0.16), (-hw * 0.92, chine - hb * 0.22), (-bw, -hb),
            (bw, -hb), (hw * 0.92, chine - hb * 0.22), (hw, chine + ht * 0.16), (tw, ht)]


def hex_sec(hw, ht, hb, top=0.45):
    """Flat-topped hexagonal deck section."""
    return [(-hw * top, ht), (-hw, 0.0), (-hw * 0.7, -hb), (hw * 0.7, -hb), (hw, 0.0), (hw * top, ht)]


def chord(x, y_lead, y_trail, z, thick):
    """Airfoil loop at span x; y_lead is the -Y (forward) edge. Order flips for x<0 handled by caller."""
    a = y_lead + (y_trail - y_lead) * 0.3
    b = y_lead + (y_trail - y_lead) * 0.7
    pts = [(x, y_lead, z), (x, a, z + thick * 0.5), (x, b, z + thick * 0.35), (x, y_trail, z),
           (x, b, z - thick * 0.3), (x, a, z - thick * 0.4)]
    return pts if x >= 0 else list(reversed(pts))


def mirror_pts(pts):
    """Mirror a list of (x, y) points across X and return a closed symmetric outline."""
    return list(pts) + [(-x, y) for x, y in reversed(pts)]


def lerp(a, b, t):
    return a + (b - a) * t


def rot_mat_z(deg):
    return Matrix.Rotation(math.radians(deg), 3, "Z")
