"""
icon_kit.py - shared modelling / material / render kit for the 50 skill icons.

Blender 4.5 (EEVEE Next). Conventions: Z up, the camera looks from front-right-above
(front = -Y, right = +X). Rotations passed to helpers are in DEGREES (XYZ euler).
Every icon is auto-framed, rendered at 512px, then post-processed with numpy
(dark silhouette outline + soft accent glow) and box-downsampled to 256px.
"""
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Vector, noise

R = math.radians
CAM_DIR = Vector((0.55, -1.0, 0.72)).normalized()
RENDER_PX = 512
OUT_PX = 256
FILL = 0.84            # fraction of the frame the object's longest side fills
OUTLINE_PX = 7         # dark silhouette outline radius at RENDER_PX
GLOW_SIGMA = 9         # accent halo blur radius at RENDER_PX
GLOW_ALPHA = 0.55
EMIT_SCALE = 0.42      # AgX washes saturated emission to white; keep glows coloured
OUTLINE_RGB = (0.025, 0.03, 0.05)

_stack = []


# --------------------------------------------------------------------------- transforms
def _euler(rot):
    return Euler((R(rot[0]), R(rot[1]), R(rot[2])), 'XYZ')


def aim(direction):
    """Euler (deg) that turns local +Z toward `direction`."""
    e = Vector(direction).normalized().to_track_quat('Z', 'Y').to_euler()
    return (math.degrees(e.x), math.degrees(e.y), math.degrees(e.z))


FACE_CAM = aim(CAM_DIR)


def _link(obj):
    bpy.context.scene.collection.objects.link(obj)
    if _stack:
        obj.parent = _stack[-1]
    return obj


class grp:
    """Context manager: objects created inside are parented to a transformed empty."""

    def __init__(self, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
        self.loc, self.rot, self.scale = loc, rot, scale

    def __enter__(self):
        e = bpy.data.objects.new('grp', None)
        _link(e)
        e.location = self.loc
        e.rotation_euler = _euler(self.rot)
        s = self.scale
        e.scale = (s, s, s) if isinstance(s, (int, float)) else s
        _stack.append(e)
        return e

    def __exit__(self, *_):
        _stack.pop()


# --------------------------------------------------------------------------- mesh building
def _finish(bm, name, mat, loc, rot, bevel=0.0, seg=2, flat=False, sharp=32.0):
    sharp_r = R(sharp)
    for f in bm.faces:
        f.smooth = not flat
    if not flat:
        for e in bm.edges:
            if len(e.link_faces) != 2 or e.calc_face_angle(0.0) > sharp_r:
                e.smooth = False
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    _link(obj)
    obj.location = loc
    obj.rotation_euler = _euler(rot)
    for m in (mat if isinstance(mat, (list, tuple)) else [mat]):
        if m is not None:
            me.materials.append(m)
    if bevel > 0:
        mod = obj.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = seg
        mod.limit_method = 'ANGLE'
        mod.angle_limit = sharp_r
        mod.harden_normals = True
    return obj


def box(size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    return _finish(bm, 'box', mat, loc, rot, bevel, seg)


def cyl(r, h, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, n=32, r2=None, bevel=0.0, seg=2, flat=False):
    """Cylinder / frustum along local Z, centred on loc."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r,
                          radius2=r if r2 is None else r2, depth=h)
    return _finish(bm, 'cyl', mat, loc, rot, bevel, seg, flat=flat)


def sph(r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, scale=(1, 1, 1), seg=32, rings=16, flat=False):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    return _finish(bm, 'sph', mat, loc, rot, flat=flat, sharp=80)


def lathe(profile, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, n=32, bevel=0.0, flat=False,
          closed=False, cap=True, sharp=32.0, phase=0.0):
    """Revolve (r, z) profile around local Z. closed=True joins last ring to first (shells)."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / n + phase),
                                        r * math.sin(2 * math.pi * i / n + phase), z)) for i in range(n)])
    pairs = list(zip(rings, rings[1:]))
    if closed:
        pairs.append((rings[-1], rings[0]))
    for a, b in pairs:
        for i in range(n):
            j = (i + 1) % n
            try:
                if len(a) == 1 and len(b) == 1:
                    continue
                if len(a) == 1:
                    bm.faces.new((a[0], b[j], b[i]))
                elif len(b) == 1:
                    bm.faces.new((a[i], a[j], b[0]))
                else:
                    bm.faces.new((a[i], a[j], b[j], b[i]))
            except ValueError:
                pass
    if cap and not closed:
        for ring in (rings[0], rings[-1]):
            if len(ring) > 2:
                try:
                    bm.faces.new(ring)
                except ValueError:
                    pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, 'lathe', mat, loc, rot, bevel, flat=flat, sharp=sharp)


def torus(big, small, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, n=48, m=12, arc=360.0, flat=False, start=0.0):
    """Torus in local XY plane; arc < 360 makes an open (capped) arc starting at `start` deg."""
    bm = bmesh.new()
    full = arc >= 359.99
    count = n if full else n + 1
    rings = []
    for i in range(count):
        a = R(start) + R(arc) * i / n
        c, s = math.cos(a), math.sin(a)
        ring = []
        for k in range(m):
            b = 2 * math.pi * k / m
            rr = big + small * math.cos(b)
            ring.append(bm.verts.new((rr * c, rr * s, small * math.sin(b))))
        rings.append(ring)
    links = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if full else [])
    for a, b in links:
        for k in range(m):
            q = (k + 1) % m
            bm.faces.new((a[k], a[q], b[q], b[k]))
    if not full:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, 'torus', mat, loc, rot, flat=flat, sharp=60)


def prism(points, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02, seg=2):
    """Extrude a 2D polygon (local XY) by `depth` along local Z, centred."""
    bm = bmesh.new()
    lo = [bm.verts.new((x, y, -depth / 2)) for x, y in points]
    hi = [bm.verts.new((x, y, depth / 2)) for x, y in points]
    bm.faces.new(list(reversed(lo)))
    bm.faces.new(hi)
    k = len(points)
    for i in range(k):
        j = (i + 1) % k
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, 'prism', mat, loc, rot, bevel, seg)


def rock(r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, seed=1, amp=0.28, subdiv=2, scale=(1, 1, 1),
         cut_z=None, flat=True):
    """Faceted noise-displaced rock. cut_z: slice off everything below local z (flat base)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    off = Vector((seed * 3.17, seed * 1.71, seed * 2.33))
    for v in bm.verts:
        p = v.co / r * 1.3 + off
        d = noise.noise(p) * amp + noise.noise(p * 2.3) * amp * 0.45
        v.co = v.co * (1 + d)
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    if cut_z is not None:
        _bisect(bm, (0, 0, cut_z), (0, 0, 1))
    return _finish(bm, 'rock', mat, loc, rot, flat=flat)


def _bisect(bm, co, no, keep_positive=True):
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    res = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=co, plane_no=no,
                                 clear_inner=keep_positive, clear_outer=not keep_positive)
    cut = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    if cut:
        bmesh.ops.holes_fill(bm, edges=cut, sides=0)


def ico_dome(r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, subdiv=2, cut_z=-0.02, flat=True):
    """Icosphere trimmed below cut_z (geodesic dome / lattice base)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5,
                           plane_co=(0, 0, cut_z), plane_no=(0, 0, 1), clear_inner=True)
    return _finish(bm, 'dome', mat, loc, rot, flat=flat)


def shell(r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, scale=(1, 1, 1), cuts=(), seg=48, rings=24, fill=True):
    """UV sphere trimmed by planes. cuts = [((co), (normal_to_keep)), ...]."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    for co, no in cuts:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        res = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=co, plane_no=no, clear_inner=True)
        if fill:
            cut = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
            if cut:
                bmesh.ops.holes_fill(bm, edges=cut, sides=0)
    return _finish(bm, 'shell', mat, loc, rot, sharp=50)


def tube(points, radius, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, res=10, taper_end=None):
    """Round tube along a 3D path (curve object with bevel)."""
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    cu.resolution_u = res
    if smooth:
        sp = cu.splines.new('BEZIER')
        sp.bezier_points.add(len(points) - 1)
        for bp, co in zip(sp.bezier_points, points):
            bp.co = co
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
        if taper_end is not None:
            sp.bezier_points[-1].radius = taper_end
    else:
        sp = cu.splines.new('POLY')
        sp.points.add(len(points) - 1)
        for p, co in zip(sp.points, points):
            p.co = (co[0], co[1], co[2], 1.0)
    obj = bpy.data.objects.new('tube', cu)
    _link(obj)
    obj.location = loc
    obj.rotation_euler = _euler(rot)
    if mat is not None:
        cu.materials.append(mat)
    return obj


def helix(r0, r1, z0, z1, turns, thick, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), phase=0.0, steps=None):
    steps = steps or int(turns * 24) + 2
    pts = []
    for i in range(steps + 1):
        t = i / steps
        a = phase + t * turns * 2 * math.pi
        rr = r0 + (r1 - r0) * t
        pts.append((rr * math.cos(a), rr * math.sin(a), z0 + (z1 - z0) * t))
    return tube(pts, thick, mat, loc, rot, smooth=False)


def rod(a, b, r, mat=None, n=16, r2=None):
    """Cylinder spanning point a -> point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    return cyl(r, d.length, loc=tuple((a + b) / 2), rot=aim(d), mat=mat, n=n, r2=r2)


def bar(a, b, w, t, mat=None, bevel=0.01, roll=0.0):
    """Rectangular beam spanning a -> b (w across, t thick)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    o = box((w, t, d.length), loc=tuple((a + b) / 2), rot=aim(d), mat=mat, bevel=bevel)
    if roll:
        o.rotation_euler.rotate_axis('Z', R(roll))
    return o


def wire(obj, thickness=0.02):
    mod = obj.modifiers.new('wf', 'WIREFRAME')
    mod.thickness = thickness
    mod.use_replace = True
    return obj


def ring_of(count, radius, fn, z=0.0, start=0.0):
    """Call fn(x, y, z, angle_deg, index) for `count` points on a circle."""
    for i in range(count):
        a = start + 360.0 * i / count
        fn(radius * math.cos(R(a)), radius * math.sin(R(a)), z, a, i)


# --------------------------------------------------------------------------- materials
def _bsdf(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def _rough_noise(m, rough, amount):
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 7.0
    nz.inputs['Detail'].default_value = 4.0
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = rough * (1 - amount)
    mr.inputs['To Max'].default_value = min(1.0, rough * (1 + amount))
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], _bsdf(m).inputs['Roughness'])
    return tc


def _transparent(m):
    try:
        m.surface_render_method = 'BLENDED'
    except (AttributeError, TypeError):
        m.blend_method = 'BLEND'
    m.use_backface_culling = False


def pbr(color, metal=0.0, rough=0.4, emit=None, emit_str=0.0, alpha=1.0, coat=0.0, noise_amt=0.3):
    m = bpy.data.materials.new('pbr')
    m.use_nodes = True
    b = _bsdf(m)
    b.inputs['Base Color'].default_value = (*color, 1.0)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    if emit is not None:
        b.inputs['Emission Color'].default_value = (*emit, 1.0)
        b.inputs['Emission Strength'].default_value = emit_str * EMIT_SCALE
    if alpha < 1.0:
        b.inputs['Alpha'].default_value = alpha
        _transparent(m)
    if noise_amt > 0:
        _rough_noise(m, rough, noise_amt)
    return m


def emit(color, strength=3.0, alpha=1.0):
    """Pure emissive (unlit) material; optional alpha for holograms."""
    m = bpy.data.materials.new('emit')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*color, 1.0)
    em.inputs['Strength'].default_value = strength * EMIT_SCALE
    if alpha < 1.0:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        mix = nt.nodes.new('ShaderNodeMixShader')
        mix.inputs['Fac'].default_value = alpha
        nt.links.new(tr.outputs['BSDF'], mix.inputs[1])
        nt.links.new(em.outputs['Emission'], mix.inputs[2])
        nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
        _transparent(m)
    else:
        nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def glass(tint, alpha_face=0.12, alpha_edge=0.75, emit_col=None, emit_str=0.0):
    """Fresnel-alpha glass: clear facing the camera, tinted & reflective at grazing edges."""
    m = pbr(tint, metal=0.0, rough=0.04, coat=1.0, noise_amt=0.0, emit=emit_col, emit_str=emit_str)
    nt = m.node_tree
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = alpha_face
    mr.inputs['To Max'].default_value = alpha_edge
    nt.links.new(lw.outputs['Facing'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], _bsdf(m).inputs['Alpha'])
    _transparent(m)
    return m


def stripes(c1, c2, scale=4.0, metal=0.2, rough=0.4):
    """Diagonal two-colour bands (hazard stripes) in object space."""
    m = pbr(c1, metal=metal, rough=rough, noise_amt=0.0)
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.wave_type = 'BANDS'
    wv.bands_direction = 'DIAGONAL'
    wv.wave_profile = 'SAW'
    wv.inputs['Scale'].default_value = scale
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    ramp.color_ramp.elements[0].color = (*c1, 1)
    ramp.color_ramp.elements[1].position = 0.5
    ramp.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
    nt.links.new(wv.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], _bsdf(m).inputs['Base Color'])
    return m


def radial_emit(inner, outer, strength=3.0, scale=1.0, swirl=0.0, alpha=1.0):
    """Emission ramp by distance from object origin; swirl > 0 adds a vortex ring pattern."""
    m = emit(inner, strength, alpha)
    nt = m.node_tree
    em = next(n for n in nt.nodes if n.type == 'EMISSION')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vm = nt.nodes.new('ShaderNodeVectorMath')
    vm.operation = 'LENGTH'
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = 1.0 / scale
    nt.links.new(tc.outputs['Object'], vm.inputs[0])
    nt.links.new(vm.outputs['Value'], mul.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*inner, 1)
    ramp.color_ramp.elements[1].color = (*outer, 1)
    src = mul.outputs['Value']
    if swirl > 0:
        wv = nt.nodes.new('ShaderNodeTexWave')
        wv.wave_type = 'RINGS'
        wv.inputs['Scale'].default_value = 2.5
        wv.inputs['Distortion'].default_value = swirl
        wv.inputs['Detail'].default_value = 3.0
        nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
        mix = nt.nodes.new('ShaderNodeMath')
        mix.operation = 'MULTIPLY_ADD'
        mix.inputs[2].default_value = 0.0
        nt.links.new(wv.outputs['Fac'], mix.inputs[0])
        mix.inputs[1].default_value = 0.35
        add = nt.nodes.new('ShaderNodeMath')
        add.operation = 'ADD'
        nt.links.new(mul.outputs['Value'], add.inputs[0])
        nt.links.new(mix.outputs['Value'], add.inputs[1])
        src = add.outputs['Value']
    nt.links.new(src, ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    return m


def _hex(h):
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


def _mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


class Palette:
    """Per-icon material set built around one accent colour (hex)."""

    def __init__(self, accent_hex):
        a = _hex(accent_hex)
        self.accent = a
        self.hull = pbr((0.36, 0.40, 0.47), metal=0.55, rough=0.36)
        self.white = pbr((0.72, 0.75, 0.80), metal=0.15, rough=0.32, coat=0.3)
        self.dark = pbr((0.035, 0.04, 0.05), metal=0.75, rough=0.3)
        self.steel = pbr((0.62, 0.64, 0.68), metal=1.0, rough=0.22)
        self.gold = pbr((0.95, 0.62, 0.22), metal=1.0, rough=0.26)
        self.copper = pbr((0.85, 0.36, 0.18), metal=1.0, rough=0.3)
        self.rubber = pbr((0.012, 0.012, 0.015), rough=0.65, noise_amt=0.0)
        self.acc = pbr(a, metal=0.35, rough=0.3, coat=0.4)
        self.acc_dark = pbr(_mix(a, (0.0, 0.0, 0.0), 0.65), metal=0.5, rough=0.35)
        self.glow = emit(_mix(a, (1, 1, 1), 0.15), 4.0)
        self.hot = emit(_mix(a, (1, 1, 1), 0.6), 6.0)
        self.holo = emit(a, 2.2, alpha=0.38)
        self.rock = pbr((0.13, 0.115, 0.11), rough=0.85, noise_amt=0.4)
        self.fire = emit((1.0, 0.42, 0.06), 5.0)
        self.glass = glass(_mix(a, (1, 1, 1), 0.55))
        self.visor = pbr((0.01, 0.012, 0.02), metal=0.2, rough=0.05, coat=1.0, noise_amt=0.0)
        self.screen = emit(_mix(a, (0, 0, 0), 0.75), 1.5)

    def paint(self, color, metal=0.3, rough=0.35):
        return pbr(color, metal=metal, rough=rough, coat=0.3)

    def light(self, color, strength=4.0, alpha=1.0):
        return emit(color, strength, alpha)

    def hexcol(self, h):
        return _hex(h)


# --------------------------------------------------------------------------- scene / render
def _light(name, direction, energy, color, angle=0.15):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = energy
    ld.color = color
    ld.angle = angle
    obj = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(obj)
    obj.rotation_euler = (-Vector(direction)).normalized().to_track_quat('-Z', 'Y').to_euler()
    return obj


def _world(scene):
    w = bpy.data.worlds.new('IconStudio')
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.3, (0.015, 0.017, 0.022, 1)
    el[1].position, el[1].color = 1.0, (0.85, 0.9, 1.0, 1)
    mid = el.new(0.52)
    mid.color = (0.16, 0.17, 0.2, 1)
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.4


def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    engines = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    scene.render.engine = next(e for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE', 'CYCLES') if e in engines)
    if hasattr(scene, 'eevee'):
        scene.eevee.taa_render_samples = 32
        scene.eevee.use_raytracing = True
        scene.eevee.use_shadows = True
        scene.eevee.use_gtao = True
    scene.render.resolution_x = scene.render.resolution_y = RENDER_PX
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.filter_size = 1.2
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Punchy'
    except TypeError:
        scene.view_settings.view_transform = 'Standard'
    _world(scene)
    cd = bpy.data.cameras.new('IconCam')
    cd.type = 'ORTHO'
    cam = bpy.data.objects.new('IconCam', cd)
    scene.collection.objects.link(cam)
    cam.rotation_euler = (-CAM_DIR).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam
    _light('Key', (-0.55, -0.75, 1.0), 4.2, (1.0, 0.96, 0.9), angle=0.25)
    _light('Fill', (0.9, -0.6, -0.15), 0.55, (0.6, 0.75, 1.0), angle=0.5)
    _light('RimA', (0.85, 0.85, 0.45), 4.5, (1, 1, 1), angle=0.1)
    _light('RimB', (-0.95, 0.7, 0.35), 2.0, (0.8, 0.9, 1.0), angle=0.1)
    return scene


def clear_icon():
    keep = {'IconCam', 'Key', 'Fill', 'RimA', 'RimB'}
    for o in list(bpy.data.objects):
        if o.name not in keep:
            bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for d in list(coll):
            if d.users == 0:
                coll.remove(d)
    _stack.clear()


def _frame(scene):
    cam = scene.camera
    cam.location = CAM_DIR * 30.0
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    inv = cam.matrix_world.inverted()
    xs, ys = [], []
    for o in scene.objects:
        if o.type not in ('MESH', 'CURVE'):
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        mw = ev.matrix_world
        for v in me.vertices:
            p = inv @ (mw @ v.co)
            xs.append(p.x)
            ys.append(p.y)
        ev.to_mesh_clear()
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    span = max(max(xs) - min(xs), max(ys) - min(ys))
    cam.location = cam.matrix_world @ Vector((cx, cy, 0.0))
    cam.data.ortho_scale = span / FILL
    cam.data.clip_end = 100.0


def set_rim(color):
    rim = bpy.data.objects['RimA'].data
    rim.color = _mix(color, (1, 1, 1), 0.25)


# --------------------------------------------------------------------------- post-process
def _shift(a, dx, dy):
    out = np.zeros_like(a)
    h, w = a.shape
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    out[yd, xd] = a[ys, xs]
    return out


def _dilate(a, r):
    out = a.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if 0 < dx * dx + dy * dy <= r * r + r:
                out = np.maximum(out, _shift(a, dx, dy))
    return out


def _box_blur(a, r):
    for axis in (0, 1):
        c = np.cumsum(np.pad(a, [(r + 1, r) if i == axis else (0, 0) for i in range(2)], mode='constant'), axis=axis)
        if axis == 0:
            a = (c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1)
        else:
            a = (c[:, 2 * r + 1:] - c[:, :-2 * r - 1]) / (2 * r + 1)
    return a


def _blur(a, sigma):
    r = max(1, int(sigma * 0.9))
    for _ in range(3):
        a = _box_blur(a, r)
    return a


def _srgb(c):
    return tuple(x * 12.92 if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055 for x in c)


def postprocess(src, dst, accent):
    img = bpy.data.images.load(src)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    px = px.reshape(h, w, 4)
    a = px[..., 3]
    obj_p = px[..., :3] * a[..., None]
    outline = _dilate(a, OUTLINE_PX)
    glow = np.clip(_blur(_dilate(a, OUTLINE_PX + 3), GLOW_SIGMA) * GLOW_ALPHA, 0, 1)
    glow_col = np.array(_srgb(_mix(accent, (1, 1, 1), 0.2)), np.float32)
    out_p = glow[..., None] * glow_col
    out_a = glow.copy()
    ol = np.array(OUTLINE_RGB, np.float32)
    out_p = ol * outline[..., None] + out_p * (1 - outline[..., None])
    out_a = outline + out_a * (1 - outline)
    out_p = obj_p + out_p * (1 - a[..., None])
    out_a = a + out_a * (1 - a)
    f = w // OUT_PX
    out_p = out_p.reshape(OUT_PX, f, OUT_PX, f, 3).mean(axis=(1, 3))
    out_a = out_a.reshape(OUT_PX, f, OUT_PX, f).mean(axis=(1, 3))
    rgb = np.where(out_a[..., None] > 1e-4, out_p / np.maximum(out_a[..., None], 1e-4), 0)
    res = np.concatenate([np.clip(rgb, 0, 1), np.clip(out_a, 0, 1)[..., None]], axis=2).astype(np.float32)
    out = bpy.data.images.new('icon_out', OUT_PX, OUT_PX, alpha=True)
    out.pixels.foreach_set(res.ravel())
    out.filepath_raw = dst
    out.file_format = 'PNG'
    out.save()
    bpy.data.images.remove(out)


def render_icon(dst_png, accent, tmp_dir):
    scene = bpy.context.scene
    set_rim(accent)
    _frame(scene)
    os.makedirs(tmp_dir, exist_ok=True)
    os.makedirs(os.path.dirname(dst_png), exist_ok=True)
    tmp = os.path.join(tmp_dir, os.path.basename(dst_png))
    scene.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    postprocess(tmp, dst_png, accent)
