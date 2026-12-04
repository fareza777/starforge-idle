"""
emblem_ship.py - prepares the baked T10 flagship GLB for the splash emblem hero render.

* removes the orbital ring (and its inner glow ring) that clips through hull and wings,
* strips tiny loose greebles that read as noise at ~168px,
* lifts the dark hull albedo and softens the baked normal map,
* swaps the baked emissive canopy slabs for smoked glass with a cyan fresnel sheen,
  a glass dome and machined frame ribs,
* turns the engine nozzles into hot saturated cyan-blue glows with short soft plumes.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

import icon_kit as K
import prop_kit as P

RING_CENTER = (0.0, -0.24)          # the T10 orbital ring is centred here in the XY plane
RING_BAND = (2.2, 3.15)             # radial band the ring components live in
GREEBLE_DIAG = 0.16                 # loose parts smaller than this (bbox diagonal) are dropped
NOZZLE_BLUE = (0.02, 0.38, 1.0)
NOZZLE_HOT = (0.35, 0.8, 1.0)
GOLD = (0.98, 0.64, 0.2)


# ------------------------------------------------------------------------------ mesh cleanup
def _components(bm):
    bm.verts.ensure_lookup_table()
    seen, comps = set(), []
    for v in bm.verts:
        if v.index in seen:
            continue
        stack, ids = [v], []
        seen.add(v.index)
        while stack:
            a = stack.pop()
            ids.append(a.index)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen:
                    seen.add(b.index)
                    stack.append(b)
        comps.append(ids)
    return comps


def clean_mesh(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    co = np.array([v.co[:] for v in bm.verts])
    rad = np.hypot(co[:, 0] - RING_CENTER[0], co[:, 1] - RING_CENTER[1])
    drop, rings, tiny = [], 0, 0
    for ids in _components(bm):
        p = co[ids]
        diag = float(np.linalg.norm(p.max(0) - p.min(0)))
        r = rad[ids]
        if diag > 0.6 and r.min() > RING_BAND[0] and r.max() < RING_BAND[1] and p[:, 2].max() < 0.02:
            drop += ids
            rings += 1
        elif diag < GREEBLE_DIAG:
            drop += ids
            tiny += 1
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in drop], context='VERTS')
    bm.to_mesh(obj.data)
    bm.free()
    print(f'[EMBLEM] removed {rings} ring parts and {tiny} tiny greebles')


# ------------------------------------------------------------------------------ materials
def _tune_baked(obj):
    for mat in obj.data.materials:
        nt = mat.node_tree
        bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        bsdf.inputs['Coat Weight'].default_value = 0.3
        bsdf.inputs['Coat Roughness'].default_value = 0.12
        for n in nt.nodes:
            if n.type == 'NORMAL_MAP':
                n.inputs['Strength'].default_value = 0.55
        link = bsdf.inputs['Base Color'].links[0] if bsdf.inputs['Base Color'].links else None
        if link is None:
            continue
        hsv = nt.nodes.new('ShaderNodeHueSaturation')
        hsv.inputs['Value'].default_value = 1.5 if mat.name.startswith('HullBody') else 1.1
        hsv.inputs['Saturation'].default_value = 0.95
        nt.links.new(link.from_socket, hsv.inputs['Color'])
        nt.links.new(hsv.outputs['Color'], bsdf.inputs['Base Color'])


def smoked_glass():
    nb = P.NB('smoked_glass')
    lw = nb.n('ShaderNodeLayerWeight', ins={'Blend': 0.3})
    glass = nb.bsdf(Base_Color=(0.006, 0.018, 0.03), Metallic=0.0, Roughness=0.05, Coat_Weight=1.0,
                    Coat_Roughness=0.02, Specular_IOR_Level=0.9)
    sheen = nb.emit((0.15, 0.7, 1.0), 2.2)
    fac = nb.math('MULTIPLY', nb.math('POWER', lw.outputs['Facing'], 2.2), 0.6, clamp=True)
    return nb.done(nb.mixs(fac, glass, sheen))


def nozzle_glow():
    nb = P.NB('nozzle')
    lw = nb.n('ShaderNodeLayerWeight', ins={'Blend': 0.45})
    col = nb.mix(lw.outputs['Facing'], NOZZLE_HOT, NOZZLE_BLUE)
    return nb.done(nb.emit(col, 4.0))


def _baked_emission(obj):
    img = next((i for i in bpy.data.images if i.name.endswith('_emissive')), None)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    return px.reshape(h, w, 4), w, h


def split_glows(obj):
    """Reassign baked emissive canopy / nozzle faces to the glass and nozzle materials."""
    px, w, h = _baked_emission(obj)
    me = obj.data
    me.materials.append(smoked_glass())
    me.materials.append(nozzle_glow())
    glass_i, nozzle_i = len(me.materials) - 2, len(me.materials) - 1
    bm = bmesh.new()
    bm.from_mesh(me)
    uvl = bm.loops.layers.uv.active
    canopy, nozzles = [], []
    for f in bm.faces:
        uv = np.mean([lp[uvl].uv[:] for lp in f.loops], axis=0)
        c = px[int(np.clip(uv[1], 0, 0.999) * h), int(np.clip(uv[0], 0, 0.999) * w), :3]
        if c.max() < 0.3:
            continue
        p = f.calc_center_median()
        if abs(p.x) < 1.0 and -1.2 < p.y < 1.8 and p.z > 0.3:
            f.material_index = glass_i
            canopy.append([v.co.copy() for v in f.verts])
        elif p.y < -2.6:
            f.material_index = nozzle_i
            nozzles.append(p.copy())
    bm.to_mesh(me)
    bm.free()
    return canopy, nozzles


# ------------------------------------------------------------------------------ added detail
def canopy_detail(canopy, root):
    """Glass dome + gold/steel frame ribs over the round canopy, a spine rib over the cockpit."""
    if not canopy:
        return
    glass = smoked_glass()
    gold = P.mat_metal('canopy_gold', GOLD, rough=0.22, edge_bright=0.2)
    dark = P.mat_metal('canopy_dark', (0.05, 0.06, 0.08), rough=0.3)
    disc = np.array([v[:] for f in canopy for v in f if v.y < 0.5])
    pit = np.array([v[:] for f in canopy for v in f if v.y >= 0.5])
    objs = []
    if len(disc):
        lo, hi = disc.min(0), disc.max(0)
        cx, cy, top = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2]
        r = max(hi[0] - lo[0], hi[1] - lo[1]) / 2 * 0.96
        dome = K.shell(r, loc=(cx, cy, top), scale=(1, 1, 0.42), cuts=[((0, 0, 0), (0, 0, 1))], mat=glass)
        objs += [dome, K.torus(r, 0.035, loc=(cx, cy, top + 0.01), mat=gold, n=48, m=8)]
        for ang in (0, 60, 120):
            rib = K.torus(r * 1.005, 0.018, loc=(cx, cy, top), rot=(90, 0, ang), arc=180, start=0, mat=dark, n=32, m=6)
            rib.scale = (1, 0.42 * 1.01, 1)
            objs.append(rib)
    if len(pit):
        sel = pit[np.abs(pit[:, 0] - pit[:, 0].mean()) < 0.08]
        if len(sel) > 3:
            sel = sel[np.argsort(sel[:, 1])]
            pts = [(float(p[0]), float(p[1]), float(p[2]) + 0.025) for p in sel[::max(1, len(sel) // 8)]]
            if len(pts) > 1:
                objs.append(K.tube(pts, 0.022, mat=dark, smooth=False))
    for o in objs:
        o.parent = root


def engine_glows(nozzles, root, engine_x):
    core = P.mat_emit('core', NOZZLE_BLUE, 4.5)
    hot = P.mat_emit('core_hot', NOZZLE_HOT, 6.0)
    plume = P.mat_fakevol('plume', NOZZLE_BLUE, strength=4.0, power=1.5, noise_scale=2.5, noise_amt=0.25,
                          opacity=0.95, axis=(2, -0.65, 0.65))
    arr = np.array([p[:] for p in nozzles]) if nozzles else np.zeros((0, 3))
    for x in engine_x:
        near = arr[np.abs(arr[:, 0] - x) < 0.3] if len(arr) else arr
        y = float(near[:, 1].min()) if len(near) else -3.15
        z = float(near[:, 2].mean()) if len(near) else 0.08
        for o in (K.cyl(0.15, 0.04, loc=(x, y - 0.01, z), rot=(90, 0, 0), mat=core, n=24),
                  K.cyl(0.07, 0.05, loc=(x, y - 0.02, z), rot=(90, 0, 0), mat=hot, n=16),
                  K.cyl(0.21, 1.3, loc=(x, y - 0.66, z), rot=(90, 0, 0), r2=0.05, mat=plume, n=24)):
            o.parent = root


def prepare(glb_path, engine_x):
    bpy.ops.import_scene.gltf(filepath=glb_path)
    ship = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
    clean_mesh(ship)
    _tune_baked(ship)
    canopy, nozzles = split_glows(ship)
    root = bpy.data.objects.new('ShipRoot', None)
    bpy.context.scene.collection.objects.link(root)
    ship.parent = root
    canopy_detail(canopy, root)
    engine_glows(nozzles, root, engine_x)
    return root
