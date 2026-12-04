"""
item_icon_kit.py - scene, geometry helpers, framing, render and post for the 56 item icons.

Cycles (GPU via portrait_kit._enable_gpu) + OIDN, AgX Punchy. Orthographic 3/4 camera, warm key,
cool rim, accent rim, glossy-only softboxes for metal reflections. Every item is auto-framed to the
same footprint, rendered at 512 px, then post-processed (bloom + rarity halo) and downsampled to 256.
Conventions: Z up, rotations in radians unless a helper says otherwise.
"""
import math
import os
import random

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from portrait_kit import _enable_gpu
from prop_kit import _blur, bevel, bm_to_obj, link, place

RES = 512
OUT = 256
ORTHO = 4.6
FILL = 0.80
CAM_ELEV = 28.0
CAM_AZIM = 34.0
RIG_TAG = "icon_rig"

# rarity -> (halo opacity, halo blur radius px @512, bloom strength)
RARITY_FX = {
    'common': (0.00, 10, 0.55),
    'uncommon': (0.16, 12, 0.65),
    'rare': (0.24, 14, 0.75),
    'epic': (0.34, 16, 0.85),
    'legendary': (0.46, 18, 0.95),
}


def hexcol(h):
    """'#rrggbb' -> linear RGB tuple."""
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def scale_col(c, k):
    return tuple(min(1.0, x * k) for x in c)


# --------------------------------------------------------------------------------------- scene
def _world(scene):
    world = bpy.data.worlds.new("ItemStudio")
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
    nt.links.new(sep.outputs[2], rng.inputs[0])
    rng.inputs[1].default_value, rng.inputs[2].default_value = -1.0, 1.0
    nt.links.new(rng.outputs[0], ramp.inputs[0])
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.30, (0.006, 0.007, 0.012, 1)
    el[1].position, el[1].color = 1.0, (0.30, 0.33, 0.40, 1)
    mid = el.new(0.53)
    mid.color = (0.085, 0.095, 0.125, 1)
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 1.0
    nt.links.new(bg.outputs[0], out.inputs[0])


def _sun(name, direction, energy, color, angle=6.0):
    data = bpy.data.lights.new(name, 'SUN')
    data.energy = energy
    data.color = color
    data.angle = math.radians(angle)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.rotation_euler = (-Vector(direction).normalized()).to_track_quat('-Z', 'Y').to_euler()
    obj[RIG_TAG] = True
    return obj


def _softbox(name, direction, size, strength, color=(1, 1, 1)):
    """Large emissive card seen only in glossy reflections (gives metals a studio highlight)."""
    d = Vector(direction).normalized()
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2)
    obj = bm_to_obj(name, bm, smooth=False)
    obj.location = d * 14.0
    obj.rotation_euler = (-d).to_track_quat('Z', 'Y').to_euler()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value = (*color, 1)
    e.inputs[1].default_value = strength
    nt.links.new(e.outputs[0], o.inputs[0])
    obj.data.materials.append(m)
    obj.visible_camera = False
    obj.visible_diffuse = False
    obj.visible_shadow = False
    obj.visible_transmission = False
    obj.visible_volume_scatter = False
    obj[RIG_TAG] = True
    return obj


def setup(samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    dev = _enable_gpu(scene)
    cy = scene.cycles
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.015
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
        cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except TypeError:
        pass
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 10, 3, 4
    cy.transmission_bounces, cy.transparent_max_bounces, cy.volume_bounces = 8, 24, 0
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.sample_clamp_indirect = 5.0
    cy.film_transparent_glass = False
    r = scene.render
    r.resolution_x = r.resolution_y = RES
    r.resolution_percentage = 100
    r.film_transparent = True
    r.filter_size = 1.2
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    vs = scene.view_settings
    try:
        vs.view_transform = 'AgX'
        vs.look = 'AgX - Punchy'
    except TypeError:
        vs.view_transform = 'Standard'
    vs.exposure = 0.15
    _world(scene)

    cam_data = bpy.data.cameras.new("ItemCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ORTHO
    cam_data.clip_start, cam_data.clip_end = 0.1, 100
    cam = bpy.data.objects.new("ItemCam", cam_data)
    scene.collection.objects.link(cam)
    e, a = math.radians(CAM_ELEV), math.radians(CAM_AZIM)
    view_dir = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam.location = view_dir * 30
    cam.rotation_euler = (-view_dir).to_track_quat('-Z', 'Y').to_euler()
    cam[RIG_TAG] = True
    scene.camera = cam

    rot = cam.rotation_euler.to_matrix()

    def cd(x, y, z):
        return rot @ Vector((x, y, z))

    _sun("Key", cd(-0.9, 1.0, 0.85), 3.4, (1.0, 0.93, 0.82), angle=8)
    _sun("RimCool", cd(1.25, 0.65, -1.0), 5.5, (0.45, 0.72, 1.0), angle=4)
    _sun("RimAccent", cd(-1.35, -0.1, -1.0), 4.0, (1.0, 0.6, 0.3), angle=4)
    _sun("Fill", cd(0.5, -0.8, 0.7), 0.55, (0.6, 0.72, 1.0), angle=25)
    _softbox("SoftKey", cd(-0.8, 0.9, 0.9), 9.0, 3.2, (1.0, 0.95, 0.88))
    _softbox("SoftRim", cd(1.2, 0.4, -0.6), 7.0, 2.2, (0.6, 0.8, 1.0))
    _softbox("SoftTop", cd(0.0, 1.6, -0.3), 10.0, 1.4, (0.85, 0.9, 1.0))
    _softbox("SoftFront", cd(0.35, 0.45, 1.0), 9.0, 0.7, (0.9, 0.93, 1.0))
    print(f"[ITEMS] device={dev}")
    return scene


def set_accent(accent):
    """Tint the secondary rim light toward the item's accent colour."""
    rim = bpy.data.objects["RimAccent"].data
    rim.color = mix(accent, (1, 1, 1), 0.3)


def clear():
    for o in list(bpy.data.objects):
        if not o.get(RIG_TAG) and not (o.parent and o.parent.get(RIG_TAG)):
            bpy.data.objects.remove(o, do_unlink=True)
    keep = {s.data.materials[0].name for s in bpy.data.objects if s.get(RIG_TAG) and s.type == 'MESH'}
    for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.metaballs, bpy.data.images):
        for d in list(coll):
            if d.users == 0:
                coll.remove(d)
    for m in list(bpy.data.materials):
        if m.users == 0 and m.name not in keep:
            bpy.data.materials.remove(m)


# --------------------------------------------------------------------------------------- geometry
def poly_prism(name, pts2d, depth, mat=None, bev=0.0, loc=(0, 0, 0), rot=(0, 0, 0), seg=2, sharp=30):
    """Extrude a 2D polygon (XY) along Z by depth, centred."""
    bm = bmesh.new()
    lo = [bm.verts.new((x, y, -depth / 2)) for x, y in pts2d]
    hi = [bm.verts.new((x, y, depth / 2)) for x, y in pts2d]
    bm.faces.new(list(reversed(lo)))
    bm.faces.new(hi)
    k = len(pts2d)
    for i in range(k):
        j = (i + 1) % k
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = bm_to_obj(name, bm, [mat] if mat else None, sharp_angle=sharp)
    if bev > 0:
        bevel(obj, bev, seg, angle=sharp)
    return place(obj, loc, rot)


def ngon(n, r, phase=0.0, sx=1.0, sy=1.0):
    return [(r * sx * math.cos(phase + 2 * math.pi * i / n), r * sy * math.sin(phase + 2 * math.pi * i / n))
            for i in range(n)]


def torus(name, big, small, mat=None, segs=64, ring=16, loc=(0, 0, 0), rot=(0, 0, 0), arc=360.0, start=0.0):
    bm = bmesh.new()
    full = arc >= 359.99
    count = segs if full else segs + 1
    rings = []
    for i in range(count):
        a = math.radians(start) + math.radians(arc) * i / segs
        c, s = math.cos(a), math.sin(a)
        rr = []
        for k in range(ring):
            b = 2 * math.pi * k / ring
            q = big + small * math.cos(b)
            rr.append(bm.verts.new((q * c, q * s, small * math.sin(b))))
        rings.append(rr)
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if full else [])
    for ra, rb in pairs:
        for k in range(ring):
            q = (k + 1) % ring
            bm.faces.new((ra[k], ra[q], rb[q], rb[k]))
    if not full:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = bm_to_obj(name, bm, [mat] if mat else None)
    return place(obj, loc, rot)


def toroid_winding(name, big, small, turns, wire_r, mat, loc=(0, 0, 0), rot=(0, 0, 0), arc=360.0, start=0.0):
    """Copper wire wound around a torus (toroidal helix)."""
    steps = int(turns * 14)
    pts = []
    for i in range(steps + 1):
        t = i / steps
        phi = math.radians(start) + math.radians(arc) * t
        th = 2 * math.pi * turns * t
        q = big + small * math.cos(th)
        pts.append((q * math.cos(phi), q * math.sin(phi), small * math.sin(th)))
    return place(poly_tube(name, pts, wire_r, mat), loc, rot)


def poly_tube(name, pts, radius, mat=None, bev_res=2):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = bev_res
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, co in zip(sp.points, pts):
        p.co = (co[0], co[1], co[2], 1.0)
    obj = link(bpy.data.objects.new(name, cu))
    if mat:
        cu.materials.append(mat)
    return obj


def ingot(name, w, l, h, taper=0.18, mat=None, bev=0.025, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Trapezoid bar: base w x l, top inset by taper on every side."""
    bm = bmesh.new()
    t = taper
    pts = [(-w / 2, -l / 2, 0), (w / 2, -l / 2, 0), (w / 2, l / 2, 0), (-w / 2, l / 2, 0),
           (-w / 2 + t, -l / 2 + t, h), (w / 2 - t, -l / 2 + t, h), (w / 2 - t, l / 2 - t, h), (-w / 2 + t, l / 2 - t, h)]
    v = [bm.verts.new(p) for p in pts]
    for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = bm_to_obj(name, bm, [mat] if mat else None, sharp_angle=30)
    if bev > 0:
        bevel(obj, bev, 3)
    return place(obj, loc, rot)


def gear(name, r_out, r_in, teeth, depth, hole=0.0, mat=None, tooth_frac=0.5, loc=(0, 0, 0), rot=(0, 0, 0), bev=0.008):
    pts = []
    n = teeth * 4
    for i in range(n):
        a = 2 * math.pi * i / n
        phase = i % 4
        r = r_out if phase in (1, 2) else r_in
        pts.append((r * math.cos(a), r * math.sin(a)))
    obj = poly_prism(name, pts, depth, mat, bev=bev, loc=loc, rot=rot)
    if hole > 0:
        cut = poly_prism(name + "_h", ngon(32, hole), depth * 3)
        cut.location = obj.location
        cut.rotation_euler = obj.rotation_euler
        boolean(obj, cut)
    return obj


def boolean(obj, cutter, op='DIFFERENCE'):
    m = obj.modifiers.new("Bool", 'BOOLEAN')
    m.operation = op
    m.object = cutter
    m.solver = 'EXACT'
    cutter.hide_render = True
    cutter.hide_viewport = True
    cutter["noframe"] = True
    # bevel must evaluate after the boolean
    for mod in list(obj.modifiers):
        if mod.type == 'BEVEL':
            w, s, a = mod.width, mod.segments, mod.angle_limit
            obj.modifiers.remove(mod)
            b = obj.modifiers.new("Bevel", 'BEVEL')
            b.width, b.segments, b.limit_method, b.angle_limit = w, s, 'ANGLE', a
            b.use_clamp_overlap = True
    return obj


def text(name, body, size, mat, loc=(0, 0, 0), rot=(0, 0, 0), extrude=0.01, bold=True):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.extrude = extrude
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.bevel_depth = extrude * 0.3
    if bold:
        cu.offset = size * 0.012
    obj = link(bpy.data.objects.new(name, cu))
    cu.materials.append(mat)
    return place(obj, loc, rot)


def scatter_mesh(name, n, make, mat, seed=1):
    """One mesh holding n instances; make(bm, i, rnd) adds geometry for instance i."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    for i in range(n):
        make(bm, i, rnd)
    return bm_to_obj(name, bm, [mat] if mat else None, smooth=False)


def add_box_bm(bm, center, size, rot_mat=None):
    m = Matrix.Translation(center)
    if rot_mat is not None:
        m = m @ rot_mat.to_4x4()
    m = m @ Matrix.Diagonal((*size, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)


def flag(obj, key="noframe"):
    obj[key] = True
    return obj


def parent_all(objs, parent):
    for o in objs:
        o.parent = parent
    return parent


def empty(name, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = link(bpy.data.objects.new(name, None))
    return place(e, loc, rot)


# --------------------------------------------------------------------------------------- framing
def frame(fill=FILL):
    scene = bpy.context.scene
    cam = scene.camera
    bpy.context.view_layer.update()
    root = link(bpy.data.objects.new("ItemRoot", None))
    for o in list(scene.objects):
        if o is root or o.get(RIG_TAG) or o.parent is not None:
            continue
        mw = o.matrix_world.copy()
        o.parent = root
        o.matrix_world = mw
    bpy.context.view_layer.update()
    inv = cam.matrix_world.inverted()
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in scene.objects:
        if o.type not in ('MESH', 'CURVE', 'FONT', 'META') or o.get(RIG_TAG) or o.get("noframe") or o.hide_render:
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        n = len(me.vertices)
        if n:
            co = np.empty(n * 3, np.float32)
            me.vertices.foreach_get('co', co)
            co = np.c_[co.reshape(n, 3), np.ones(n, np.float32)]
            m = np.array(inv @ ev.matrix_world, np.float32)
            pts.append((co @ m.T)[:, :2])
        ev.to_mesh_clear()
    allp = np.concatenate(pts)
    lo, hi = allp.min(0), allp.max(0)
    center = (lo + hi) / 2
    half = float((hi - lo).max()) / 2
    s = fill * ORTHO / 2 / half
    root.scale = (s, s, s)
    root.location = cam.matrix_world.to_3x3() @ Vector((-center[0] * s, -center[1] * s, 0))
    bpy.context.view_layer.update()
    return s


# --------------------------------------------------------------------------------------- post
def _srgb(c):
    return np.array([x * 12.92 if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055 for x in c], np.float32)


def _load(path):
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return px.reshape(h, w, 4)


def _save(px, path):
    h, w = px.shape[:2]
    img = bpy.data.images.new("item_out", w, h, alpha=True)
    img.pixels.foreach_set(px.astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


def postprocess(src, dst, accent, rarity):
    halo_a, halo_r, bloom = RARITY_FX.get(rarity, RARITY_FX['common'])
    px = _load(src)
    a = px[..., 3:4]
    pm = px[..., :3] * a
    lum = pm.max(axis=2, keepdims=True)
    hot = pm * np.clip((lum - 0.6) / 0.4, 0, 1)
    glow = sum(_blur(hot, r) * w for r, w in ((3, 0.45), (10, 0.35), (24, 0.28))) * bloom
    ga = np.clip(glow.max(axis=2, keepdims=True) * 1.3, 0, 1)
    acc = _srgb(mix(accent, (1, 1, 1), 0.25))
    if halo_a > 0:
        h = np.clip(_blur(a, halo_r) * halo_a * 1.6, 0, halo_a)
    else:
        h = np.zeros_like(a)
    # glow over halo, then object over both; glow also lightens the object a little
    under_pm = glow + acc * h * (1 - ga)
    under_a = ga + h * (1 - ga)
    out_pm = pm + glow * 0.35 * a + under_pm * (1 - a)
    out_a = a + under_a * (1 - a)
    f = out_pm.shape[0] // OUT
    out_pm = out_pm.reshape(OUT, f, OUT, f, 3).mean(axis=(1, 3))
    out_a = out_a.reshape(OUT, f, OUT, f, 1).mean(axis=(1, 3))
    rgb = np.where(out_a > 1e-4, out_pm / np.maximum(out_a, 1e-4), 0)
    res = np.concatenate([np.clip(rgb, 0, 1), np.clip(out_a, 0, 1)], axis=2)
    _save(res, dst)


def render_item(raw_png, out_png, accent, rarity, fill=FILL):
    import time
    scene = bpy.context.scene
    set_accent(accent)
    frame(fill)
    os.makedirs(os.path.dirname(raw_png), exist_ok=True)
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    scene.render.filepath = raw_png
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    postprocess(raw_png, out_png, accent, rarity)
    print(f"[ITEMS] {os.path.basename(out_png)} {time.time() - t0:.1f}s")


# --------------------------------------------------------------------------------------- extra shapes
def deg(*a):
    return tuple(math.radians(x) for x in a)


VIEW = Vector((math.sin(math.radians(CAM_AZIM)) * math.cos(math.radians(CAM_ELEV)),
               -math.cos(math.radians(CAM_AZIM)) * math.cos(math.radians(CAM_ELEV)),
               math.sin(math.radians(CAM_ELEV))))


def facet_rock(name, seed, r=1.0, subdiv=2, amp=0.28, squash=(1, 1, 1), mat=None, flat=True):
    """Angular, flat-shaded noise rock (cleaved minerals, matrix bases)."""
    from mathutils import noise as mn
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    off = Vector((seed * 3.17, seed * 1.71, seed * 2.33))
    for v in bm.verts:
        p = v.co / r * 1.3 + off
        d = mn.noise(p) * amp + mn.noise(p * 2.3) * amp * 0.45
        v.co = v.co * (1 + d)
        v.co = Vector((v.co.x * squash[0], v.co.y * squash[1], v.co.z * squash[2]))
    return bm_to_obj(name, bm, [mat] if mat else None, smooth=not flat)


def bisect_obj(obj, co, normal, cap_mat=None, keep_front=False):
    """Cut a mesh object by a plane (object space), fill the cut; cap faces get material slot 1."""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    res = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=co, plane_no=normal,
                                 clear_inner=keep_front, clear_outer=not keep_front)
    cut = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    caps = []
    if cut:
        caps = bmesh.ops.holes_fill(bm, edges=cut, sides=0)['faces']
    if cap_mat is not None:
        if len(me.materials) < 1:
            me.materials.append(None)
        me.materials.append(cap_mat)
        for f in caps:
            f.material_index = len(me.materials) - 1
            f.smooth = False
    bm.to_mesh(me)
    bm.free()
    return caps


def dprism(name, r, h, tip, sides=6, mat=None, seed=0, tip2=None):
    """Doubly-terminated faceted prism along Z, centred."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    rings = []
    for z in (-h / 2, h / 2):
        ring = []
        for i in range(sides):
            a = 2 * math.pi * i / sides + rnd.uniform(-0.08, 0.08)
            k = r * rnd.uniform(0.9, 1.08)
            ring.append(bm.verts.new((k * math.cos(a), k * math.sin(a), z)))
        rings.append(ring)
    top = bm.verts.new((0, 0, h / 2 + tip))
    bot = bm.verts.new((0, 0, -h / 2 - (tip if tip2 is None else tip2)))
    for i in range(sides):
        j = (i + 1) % sides
        bm.faces.new((rings[0][i], rings[0][j], rings[1][j], rings[1][i]))
        bm.faces.new((rings[1][i], rings[1][j], top))
        bm.faces.new((rings[0][j], rings[0][i], bot))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm_to_obj(name, bm, [mat] if mat else None, smooth=False)


def metaballs(name, balls, mat=None, res=0.04):
    """balls = [(co, radius), ...] -> one metaball object."""
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res
    mb.render_resolution = res
    for co, r in balls:
        el = mb.elements.new()
        el.co = co
        el.radius = r
    obj = link(bpy.data.objects.new(name, mb))
    if mat:
        mb.materials.append(mat)
    return obj


class Group:
    """Objects created inside the block (without a parent) are parented to an empty that gets
    loc/rot/scale applied on exit, so a whole assembly can be modelled upright and then tilted."""

    def __init__(self, name, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
        self.name, self.loc, self.rot, self.scale = name, loc, rot, scale

    def __enter__(self):
        self.before = set(bpy.data.objects.keys())
        self.root = link(bpy.data.objects.new(self.name, None))
        return self.root

    def __exit__(self, *_):
        for o in bpy.data.objects:
            if o.name not in self.before and o is not self.root and o.parent is None:
                o.parent = self.root
        s = self.scale
        place(self.root, self.loc, self.rot, (s, s, s) if isinstance(s, (int, float)) else s)


def label(body, size, mat, loc, az=None, along=False, extrude=0.004):
    """Flat text standing upright, facing the camera azimuth (or az degrees);
    along=True reads bottom-to-top (e.g. stencils along a gas cylinder)."""
    a = CAM_AZIM if az is None else az
    rot = deg(0, -90, a + 90) if along else deg(90, 0, a)
    return text("lbl", body, size, mat, loc, rot, extrude=extrude)


def facing(radius, z=0.0, az=None):
    """Point on a vertical cylinder of radius facing the camera azimuth."""
    a = math.radians(CAM_AZIM if az is None else az)
    return (math.sin(a) * radius, -math.cos(a) * radius, z)
