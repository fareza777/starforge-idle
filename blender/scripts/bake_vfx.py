"""
Battle & skill VFX flipbooks, baked in Blender (Cycles) and packed into sprite sheets.

  explosion_a / explosion_b : volumetric fireball -> smoke, 6x6 frames @160px (2 seeds, avoids repetition)
  smoke                      : lit grey smoke puff, 4x4 frames @128px (tinted in-game for dust / gas)
  shockwave                  : noisy expanding energy ring, 4x4 frames @192px, alpha = brightness (additive)
  flare                      : star-streak lens flare, single 256px, alpha = brightness (additive, tinted)
  debris                     : 8 metal hull shards with hot edges, 4x2 atlas @96px

Run:  blender --background --python bake_vfx.py [-- explosion smoke shockwave flare debris]
Then: python scripts/compress_assets.py public/assets/baked/vfx
"""
import math
import os
import random
import sys
import tempfile

import bmesh
import bpy
import numpy as np
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from portrait_kit import _enable_gpu  # noqa: E402  (shared OptiX/CUDA probe)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..', 'public', 'assets', 'baked', 'vfx'))
TMP_DIR = os.path.join(tempfile.gettempdir(), 'starforge_vfx_frames')


# ----------------------------------------------------------------------------- scene helpers

def reset(res: int, samples: int, transparent: bool, view: str, ortho: float = 2.2) -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    _enable_gpu(sc)
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    try:
        sc.view_settings.view_transform = view
    except TypeError:
        sc.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('VfxWorld')
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0, 0, 0, 1)
    bg.inputs['Strength'].default_value = 0.0
    sc.world = world
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = ortho
    cam.location = (0, -6, 0)
    cam.rotation_euler = (math.radians(90), 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam
    return sc


def add_sun(energy: float, rot=(50, 0, -35)) -> None:
    light = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
    light.data.energy = energy
    light.rotation_euler = tuple(math.radians(a) for a in rot)
    bpy.context.scene.collection.objects.link(light)


class NT:
    """Tiny shader-graph builder."""

    def __init__(self, mat):
        mat.use_nodes = True
        self.nt = mat.node_tree
        self.nt.nodes.clear()

    def n(self, kind, **props):
        node = self.nt.nodes.new(kind)
        for k, v in props.items():
            setattr(node, k, v)
        return node

    def link(self, a, b):
        self.nt.links.new(a, b)

    def math(self, op, a, b=None):
        node = self.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                node.inputs[i].default_value = v
            else:
                self.link(v, node.inputs[i])
        return node.outputs[0]

    def exp_falloff(self, x, k):
        """exp(-|x| * k)"""
        return self.math('EXPONENT', self.math('MULTIPLY', self.math('ABSOLUTE', x), -k))


def render_frame(path: str) -> np.ndarray:
    sc = bpy.context.scene
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path, check_existing=False)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(img.size[1], img.size[0], 4)[::-1]
    bpy.data.images.remove(img)
    return px


def light_to_alpha(frame: np.ndarray) -> np.ndarray:
    """Additive sprites rendered on black -> straight alpha (alpha = brightness, colour un-premultiplied).
    The arena canvas is transparent, and 'lighter' also sums alpha, so opaque black would paint black."""
    rgb = np.clip(frame[..., :3], 0.0, 1.0)
    a = rgb.max(axis=-1, keepdims=True)
    out = np.empty_like(frame)
    out[..., :3] = np.where(a > 1e-4, rgb / np.maximum(a, 1e-4), 0.0)
    out[..., 3:] = a
    return out


def save_sheet(frames, cols: int, name: str) -> None:
    fh, fw = frames[0].shape[:2]
    rows = math.ceil(len(frames) / cols)
    sheet = np.zeros((rows * fh, cols * fw, 4), dtype=np.float32)
    for i, f in enumerate(frames):
        r, c = divmod(i, cols)
        sheet[r * fh:(r + 1) * fh, c * fw:(c + 1) * fw] = f
    img = bpy.data.images.new(name, cols * fw, rows * fh, alpha=True)
    img.pixels[:] = sheet[::-1].ravel()
    img.filepath_raw = os.path.join(OUT_DIR, f'{name}.png')
    img.file_format = 'PNG'
    img.save()
    print(f'[VFX] wrote {name}.png ({cols}x{rows} @ {fw}px)')


def ease_out(t: float, p: float = 3.0) -> float:
    return 1.0 - (1.0 - t) ** p


# ----------------------------------------------------------------------------- volumetric fireball / smoke

def _volume_domain(fire: bool, seed: float):
    bpy.ops.mesh.primitive_cube_add(size=2.2)
    dom = bpy.context.active_object
    mat = bpy.data.materials.new('Vol')
    g = NT(mat)
    out = g.n('ShaderNodeOutputMaterial')
    vol = g.n('ShaderNodeVolumePrincipled')
    raw = g.n('ShaderNodeTexCoord').outputs['Object']
    w_val = g.n('ShaderNodeValue')
    # domain warp: a low-frequency noise bends the coordinates so the boundary billows instead of
    # reading as a soft sphere
    warp = g.n('ShaderNodeTexNoise', noise_dimensions='4D')
    g.link(raw, warp.inputs['Vector'])
    g.link(w_val.outputs[0], warp.inputs['W'])
    warp.inputs['Scale'].default_value = 1.7
    warp.inputs['Detail'].default_value = 3.0
    centred = g.n('ShaderNodeVectorMath', operation='SUBTRACT')
    g.link(warp.outputs['Color'], centred.inputs[0])
    centred.inputs[1].default_value = (0.5, 0.5, 0.5)
    scaled = g.n('ShaderNodeVectorMath', operation='SCALE')
    g.link(centred.outputs['Vector'], scaled.inputs[0])
    scaled.inputs['Scale'].default_value = 0.75
    warped = g.n('ShaderNodeVectorMath', operation='ADD')
    g.link(raw, warped.inputs[0])
    g.link(scaled.outputs['Vector'], warped.inputs[1])
    co = warped.outputs['Vector']
    noise = g.n('ShaderNodeTexNoise', noise_dimensions='4D')
    g.link(co, noise.inputs['Vector'])
    g.link(w_val.outputs[0], noise.inputs['W'])
    noise.inputs['Detail'].default_value = 8.0
    noise.inputs['Roughness'].default_value = 0.66
    noise.inputs['Distortion'].default_value = 0.5
    length = g.n('ShaderNodeVectorMath', operation='LENGTH')
    g.link(co, length.inputs[0])
    # radial falloff: 1 inside radius R, fading over `soft`
    rad = g.n('ShaderNodeMapRange', clamp=True)
    g.link(length.outputs['Value'], rad.inputs['Value'])
    rad.inputs['To Min'].default_value = 1.0
    rad.inputs['To Max'].default_value = 0.0
    turb = g.math('MULTIPLY_ADD', noise.outputs['Fac'], 2.2)
    turb.node.inputs[2].default_value = -0.78
    # hard containment on the UNWARPED radius: density must reach zero well inside the frame,
    # otherwise late smoke frames fill the sprite edge-to-edge and read as a dark square in-game
    raw_len = g.n('ShaderNodeVectorMath', operation='LENGTH')
    g.link(raw, raw_len.inputs[0])
    contain = g.n('ShaderNodeMapRange', clamp=True, interpolation_type='SMOOTHSTEP')
    g.link(raw_len.outputs['Value'], contain.inputs['Value'])
    contain.inputs['From Min'].default_value = 0.62
    contain.inputs['From Max'].default_value = 0.8
    contain.inputs['To Min'].default_value = 1.0
    contain.inputs['To Max'].default_value = 0.0
    shape = g.math('MULTIPLY', g.math('MULTIPLY', g.math('MAXIMUM', turb, 0.0), rad.outputs['Result']), contain.outputs['Result'])
    dens_mult = g.n('ShaderNodeValue')
    g.link(g.math('MULTIPLY', shape, dens_mult.outputs[0]), vol.inputs['Density'])
    vol.inputs['Color'].default_value = (0.2, 0.19, 0.19, 1) if fire else (0.58, 0.58, 0.62, 1)
    vol.inputs['Anisotropy'].default_value = 0.25
    heat_val = None
    if fire:
        # hotter toward the core and where the noise is dense
        core = g.n('ShaderNodeMapRange', clamp=True)
        g.link(length.outputs['Value'], core.inputs['Value'])
        core.inputs['To Min'].default_value = 1.0
        core.inputs['To Max'].default_value = 0.0
        heat_val = g.n('ShaderNodeValue')
        heat = g.math('MULTIPLY', g.math('MULTIPLY', core.outputs['Result'], noise.outputs['Fac']), heat_val.outputs[0])
        ramp = g.n('ShaderNodeValToRGB')
        cr = ramp.color_ramp
        cr.elements[0].position = 0.0
        cr.elements[0].color = (0, 0, 0, 1)
        cr.elements[1].position = 0.78
        cr.elements[1].color = (1.0, 0.92, 0.70, 1)
        for pos, col in ((0.18, (0.42, 0.05, 0.01, 1)), (0.38, (1.0, 0.36, 0.05, 1)), (0.58, (1.0, 0.66, 0.2, 1))):
            e = cr.elements.new(pos)
            e.color = col
        g.link(heat, ramp.inputs['Fac'])
        g.link(ramp.outputs['Color'], vol.inputs['Emission Color'])
        strength = g.math('MULTIPLY', heat, 26.0)
        g.link(strength, vol.inputs['Emission Strength'])
        core_node = core
    else:
        core_node = None
    g.link(vol.outputs['Volume'], out.inputs['Volume'])
    dom.data.materials.append(mat)
    w_val.outputs[0].default_value = seed
    return noise, w_val, rad, dens_mult, heat_val, core_node


def bake_fireball(name: str, seed: float, frames: int = 36, res: int = 160) -> None:
    reset(res, 72, True, 'AgX', ortho=1.75)
    add_sun(2.2)
    noise, w_val, rad, dens, heat, core = _volume_domain(True, seed)
    out = []
    for i in range(frames):
        t = i / (frames - 1)
        R = 0.24 + 0.62 * ease_out(t)
        rad.inputs['From Min'].default_value = R - 0.14
        rad.inputs['From Max'].default_value = R
        core.inputs['From Min'].default_value = 0.0
        core.inputs['From Max'].default_value = R * 0.9
        w_val.outputs[0].default_value = seed + t * 1.9
        noise.inputs['Scale'].default_value = 3.4 - t * 1.2
        fade = 1.0 if t < 0.5 else max(0.0, 1.0 - (t - 0.5) / 0.5) ** 1.8
        dens.outputs[0].default_value = 16.0 * fade
        heat.outputs[0].default_value = max(0.0, 1.0 - t * 1.6) ** 1.1 * 1.6
        out.append(render_frame(os.path.join(TMP_DIR, f'{name}_{i:02d}.png')))
    save_sheet(out, 6, name)


def bake_smoke(frames: int = 16, res: int = 128) -> None:
    reset(res, 48, True, 'AgX', ortho=1.75)
    add_sun(3.4)
    noise, w_val, rad, dens, _heat, _core = _volume_domain(False, 7.3)
    out = []
    for i in range(frames):
        t = i / (frames - 1)
        R = 0.32 + 0.56 * ease_out(t, 2.2)
        rad.inputs['From Min'].default_value = R - 0.2
        rad.inputs['From Max'].default_value = R
        w_val.outputs[0].default_value = 7.3 + t * 1.2
        noise.inputs['Scale'].default_value = 2.8 - t * 0.8
        dens.outputs[0].default_value = 12.0 * (1.0 - t) ** 1.25
        out.append(render_frame(os.path.join(TMP_DIR, f'smoke_{i:02d}.png')))
    save_sheet(out, 4, 'smoke')


# ----------------------------------------------------------------------------- additive emissive cards

def _emissive_card():
    bpy.ops.mesh.primitive_plane_add(size=2.2, rotation=(math.radians(90), 0, 0))
    card = bpy.context.active_object
    mat = bpy.data.materials.new('Card')
    g = NT(mat)
    out = g.n('ShaderNodeOutputMaterial')
    emit = g.n('ShaderNodeEmission')
    emit.inputs['Color'].default_value = (1, 1, 1, 1)
    g.link(emit.outputs[0], out.inputs['Surface'])
    card.data.materials.append(mat)
    co = g.n('ShaderNodeTexCoord').outputs['Object']
    sep = g.n('ShaderNodeSeparateXYZ')
    g.link(co, sep.inputs[0])
    length = g.n('ShaderNodeVectorMath', operation='LENGTH')
    g.link(co, length.inputs[0])
    # hard-zero toward the card edge so additive blending never reveals a square
    edge = g.n('ShaderNodeMapRange', clamp=True, interpolation_type='SMOOTHSTEP')
    g.link(length.outputs['Value'], edge.inputs['Value'])
    edge.inputs['From Min'].default_value = 0.72
    edge.inputs['From Max'].default_value = 1.02
    edge.inputs['To Min'].default_value = 1.0
    edge.inputs['To Max'].default_value = 0.0
    g.edge_mask = edge.outputs['Result']
    return g, emit, sep.outputs['X'], sep.outputs['Y'], length.outputs['Value'], co


def bake_flare(res: int = 256) -> None:
    reset(res, 16, False, 'Standard')
    g, emit, x, y, r, _co = _emissive_card()
    core = g.exp_falloff(r, 10.0)
    halo = g.math('MULTIPLY', g.exp_falloff(r, 5.5), 0.2)
    streak_h = g.math('MULTIPLY', g.exp_falloff(y, 80.0), g.exp_falloff(x, 3.2))
    streak_v = g.math('MULTIPLY', g.math('MULTIPLY', g.exp_falloff(x, 80.0), g.exp_falloff(y, 5.0)), 0.4)
    total = g.math('ADD', g.math('ADD', core, halo), g.math('ADD', streak_h, streak_v))
    g.link(g.math('MULTIPLY', total, g.edge_mask), emit.inputs['Strength'])
    os.makedirs(OUT_DIR, exist_ok=True)
    save_sheet([light_to_alpha(render_frame(os.path.join(TMP_DIR, 'flare.png')))], 1, 'flare')


def bake_shockwave(frames: int = 16, res: int = 192) -> None:
    reset(res, 16, False, 'Standard')
    g, emit, _x, _y, r, co = _emissive_card()
    noise = g.n('ShaderNodeTexNoise', noise_dimensions='4D')
    g.link(co, noise.inputs['Vector'])
    noise.inputs['Scale'].default_value = 5.5
    noise.inputs['Detail'].default_value = 4.0
    R = g.n('ShaderNodeValue')
    W = g.n('ShaderNodeValue')
    bright = g.n('ShaderNodeValue')
    flash = g.n('ShaderNodeValue')
    d = g.math('DIVIDE', g.math('SUBTRACT', r, R.outputs[0]), W.outputs[0])
    ring = g.math('EXPONENT', g.math('MULTIPLY', g.math('MULTIPLY', d, d), -1.0))
    mod = g.math('MULTIPLY_ADD', noise.outputs['Fac'], 1.3)
    mod.node.inputs[2].default_value = 0.1
    ring_lit = g.math('MULTIPLY', g.math('MULTIPLY', ring, mod), bright.outputs[0])
    inner = g.math('MULTIPLY', g.exp_falloff(r, 7.0), flash.outputs[0])
    g.link(g.math('MULTIPLY', g.math('ADD', ring_lit, inner), g.edge_mask), emit.inputs['Strength'])
    out = []
    for i in range(frames):
        t = i / (frames - 1)
        R.outputs[0].default_value = 0.12 + 0.72 * ease_out(t, 2.6)
        W.outputs[0].default_value = 0.025 + 0.11 * t
        bright.outputs[0].default_value = 1.6 * (1.0 - t) ** 1.4
        flash.outputs[0].default_value = 0.9 * (1.0 - t) ** 4
        noise.inputs['W'].default_value = t * 1.8
        out.append(light_to_alpha(render_frame(os.path.join(TMP_DIR, f'shock_{i:02d}.png'))))
    save_sheet(out, 4, 'shockwave')


# ----------------------------------------------------------------------------- hull debris shards

def _shard_material():
    mat = bpy.data.materials.new('Shard')
    g = NT(mat)
    out = g.n('ShaderNodeOutputMaterial')
    bsdf = g.n('ShaderNodeBsdfPrincipled')
    co = g.n('ShaderNodeTexCoord').outputs['Object']
    noise = g.n('ShaderNodeTexNoise')
    g.link(co, noise.inputs['Vector'])
    noise.inputs['Scale'].default_value = 14.0
    base = g.n('ShaderNodeMix', data_type='RGBA')
    base.inputs['A'].default_value = (0.11, 0.12, 0.14, 1)
    base.inputs['B'].default_value = (0.32, 0.33, 0.35, 1)
    g.link(noise.outputs['Fac'], base.inputs['Factor'])
    g.link(base.outputs['Result'], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value = 0.8
    bsdf.inputs['Roughness'].default_value = 0.46
    g.link(bsdf.outputs[0], out.inputs['Surface'])
    return mat


def _hull_plate(name: str, rnd: random.Random, mat):
    """Torn armour plate: jagged outline, slight bend, solidified, with a structural rib or two."""
    bm = bmesh.new()
    cols, rows = 6, 4
    grid = []
    for j in range(rows + 1):
        row = []
        for i in range(cols + 1):
            x = (i / cols - 0.5) * 2.0
            y = (j / rows - 0.5) * 1.3
            border = i in (0, cols) or j in (0, rows)
            if border:
                x += rnd.uniform(-0.22, 0.22)
                y += rnd.uniform(-0.2, 0.2)
            z = math.sin(x * 1.3 + rnd.uniform(0, 1)) * 0.08
            row.append(bm.verts.new(Vector((x, y, z))))
        grid.append(row)
    for j in range(rows):
        for i in range(cols):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    sol = ob.modifiers.new('Solid', 'SOLIDIFY')
    sol.thickness = 0.09
    bev = ob.modifiers.new('Bevel', 'BEVEL')
    bev.width = 0.02
    parts = [ob]
    for k in range(rnd.choice((1, 2))):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(rnd.uniform(-0.5, 0.5), 0, 0.1))
        rib = bpy.context.active_object
        rib.scale = (0.09, 1.1, 0.09) if k == 0 else (1.4, 0.08, 0.08)
        rib.data.materials.append(mat)
        rib.parent = ob
        parts.append(rib)
    return ob, parts


def bake_debris(count: int = 8, res: int = 96) -> None:
    reset(res, 48, True, 'AgX')
    add_sun(4.0, rot=(40, 10, -40))
    rim = bpy.data.objects.new('Rim', bpy.data.lights.new('Rim', 'SUN'))
    rim.data.energy = 2.5
    rim.data.color = (0.55, 0.75, 1.0)
    rim.rotation_euler = (math.radians(-60), 0, math.radians(150))
    bpy.context.scene.collection.objects.link(rim)
    mat = _shard_material()
    rnd = random.Random(42)
    out = []
    for i in range(count):
        ob, parts = _hull_plate(f'Shard{i}', rnd, mat)
        # tumble mostly face-on so the plate reads, never perfectly edge-on
        ob.rotation_euler = (math.radians(rnd.uniform(55, 125)), rnd.uniform(-0.6, 0.6), rnd.uniform(0, 6.28))
        s = rnd.uniform(0.62, 0.8)
        ob.scale = (s, s, s)
        out.append(render_frame(os.path.join(TMP_DIR, f'debris_{i}.png')))
        for p in parts:
            bpy.data.objects.remove(p)
    save_sheet(out, 4, 'debris')


# ----------------------------------------------------------------------------- entry

BAKERS = {
    'explosion': lambda: (bake_fireball('explosion_a', 1.7), bake_fireball('explosion_b', 5.3)),
    'smoke': bake_smoke,
    'shockwave': bake_shockwave,
    'flare': bake_flare,
    'debris': bake_debris,
}


def main() -> None:
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    unknown = [a for a in argv if a not in BAKERS]
    if unknown:
        raise SystemExit(f'[VFX] unknown: {unknown}; valid: {list(BAKERS)}')
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(TMP_DIR, exist_ok=True)
    for key in argv or list(BAKERS):
        BAKERS[key]()
    print('[VFX] done')


if __name__ == '__main__':
    main()
