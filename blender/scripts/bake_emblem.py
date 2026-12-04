"""
bake_emblem.py - splash-screen flagship emblem (public/assets/brand/flagship_emblem.webp).

Hero render of the Mk-X Sovereign Ark flagship (the baked T10 GLB from ship_pipeline.py)
in a dramatic 3/4 front view, cinematic gold key + cyan rim light, engine plumes, set in a
machined gold/steel hex insignia ring with a softly lit backplate. Cycles GPU at 2048px,
numpy bloom, box-downsampled to a 1024px transparent PNG.

Usage (from the repo root):
  blender --background --python blender/scripts/bake_emblem.py -- [--out PNG] [--samples N]
then convert only this file (public/assets/brand holds other assets that must stay):
  python -c "from PIL import Image; Image.open('<png>').save('public/assets/brand/flagship_emblem.webp', 'WEBP', quality=92, method=6)"
"""
import math
import os
import sys
import tempfile

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import icon_kit as K  # noqa: E402
import prop_kit as P  # noqa: E402
import emblem_ship  # noqa: E402

ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..'))
GLB = os.path.join(ROOT, 'public', 'assets', 'models', 'ship', 'hull_t10.glb')
DEFAULT_OUT = os.path.join(tempfile.gettempdir(), 'sf_emblem', 'flagship_emblem.png')
RENDER_PX = 2048
OUT_PX = 1024
VIEW_DIR = Vector((0.5, 1.0, 0.62)).normalized()   # camera sits front-right-above the nose (+Y)
GOLD = (0.98, 0.64, 0.2)
CYAN = K._hex('#38bdf8')
ENGINE_X = (-1.82, -1.16, -0.43, 0.39, 1.13, 1.83)
SHIP_SCALE = 1.16


# ------------------------------------------------------------------------------ scene
def setup(samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    print('[EMBLEM] device', P._enable_gpu(scene))
    cy = scene.cycles
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.01
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
        cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except TypeError:
        pass
    cy.max_bounces, cy.glossy_bounces, cy.transparent_max_bounces = 8, 4, 16
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.sample_clamp_indirect = 5.0
    r = scene.render
    r.resolution_x = r.resolution_y = RENDER_PX
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Punchy'
    except TypeError:
        pass
    P._world(scene, top=(0.12, 0.15, 0.22), horizon=(0.03, 0.04, 0.07), strength=0.8)
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    scene.collection.objects.link(cam)
    cam.data.lens = 60
    cam.data.clip_end = 500
    scene.camera = cam
    return scene, cam


def lights(cam):
    rot = cam.rotation_euler.to_matrix()

    def d(x, y, z):
        return rot @ Vector((x, y, z))
    P.add_sun('KeyGold', d(-1.0, 0.9, 0.75), 7.0, (1.0, 0.74, 0.38), angle=4)
    P.add_sun('RimCyan', d(1.2, 0.7, -0.9), 12.0, (0.25, 0.7, 1.0), angle=1.5)
    P.add_sun('RimCyan2', d(-1.3, -0.3, -0.9), 6.0, (0.3, 0.78, 1.0), angle=1.5)
    P.add_sun('Fill', d(0.4, -0.8, 0.8), 0.9, (0.6, 0.72, 1.0), angle=20)
    P.add_sun('LeftLift', d(-1.0, 0.15, 0.45), 2.2, (0.6, 0.78, 1.0), angle=10)
    P.add_sun('FrontGold', d(0.12, 0.2, 1.0), 1.8, (1.0, 0.85, 0.6), angle=12)


# ------------------------------------------------------------------------------ ship
def import_ship():
    root = emblem_ship.prepare(GLB, ENGINE_X)
    root.rotation_euler = (math.radians(-6), math.radians(14), math.radians(-8))   # nose down a touch, banked
    root.scale = (SHIP_SCALE,) * 3   # wing tips and nose break out of the insignia ring
    return root


# ------------------------------------------------------------------------------ insignia
def _hex_ring(r_out, r_in, depth, mat, z=0.0, bevel=0.03):
    for i in range(6):
        a0, a1 = math.radians(90 + 60 * i), math.radians(150 + 60 * i)
        pts = [(r_out * math.cos(a0), r_out * math.sin(a0)), (r_out * math.cos(a1), r_out * math.sin(a1)),
               (r_in * math.cos(a1), r_in * math.sin(a1)), (r_in * math.cos(a0), r_in * math.sin(a0))]
        K.prism(pts, depth, loc=(0, 0, z), mat=mat, bevel=bevel)


def insignia(cam_rot):
    gold = P.mat_metal('gold', GOLD, rough=0.2, edge_bright=0.25)
    steel = P.mat_metal('steel', (0.5, 0.53, 0.58), rough=0.28)
    dark = P.mat_metal('dark', (0.03, 0.035, 0.05), rough=0.35)
    glow = P.mat_emit('ringglow', K._mix(CYAN, (1, 1, 1), 0.05), 1.6)
    back = K.radial_emit((0.03, 0.16, 0.3), (0.004, 0.008, 0.02), strength=2.2, scale=4.2)
    R = 4.55
    with K.grp(loc=tuple(-VIEW_DIR * 2.6), rot=tuple(math.degrees(v) for v in cam_rot)):
        _hex_ring(R, R - 0.42, 0.34, gold, z=0.0, bevel=0.05)
        _hex_ring(R - 0.42, R - 0.7, 0.2, steel, z=-0.06)
        _hex_ring(R - 0.7, R - 0.78, 0.1, glow, z=-0.08, bevel=0.0)
        _hex_ring(R + 0.12, R - 0.02, 0.12, dark, z=-0.14, bevel=0.02)
        K.prism([((R - 0.76) * math.cos(math.radians(90 + 60 * i)), (R - 0.76) * math.sin(math.radians(90 + 60 * i)))
                 for i in range(6)], 0.06, loc=(0, 0, -0.16), mat=back, bevel=0.0)
        for i in range(6):   # flush machined vertex keys + engraved edge ticks
            a = math.radians(90 + 60 * i)
            c, s = math.cos(a), math.sin(a)
            K.box((0.16, 0.36, 0.36), loc=((R - 0.21) * c, (R - 0.21) * s, 0.0), rot=(0, 0, 60 * i), mat=dark, bevel=0.02)
            am = math.radians(120 + 60 * i)
            ap = (R - 0.21) * math.cos(math.radians(30))
            for t in (-1.1, -0.85, 0.85, 1.1):
                px = ap * math.cos(am) - t * math.sin(am)
                py = ap * math.sin(am) + t * math.cos(am)
                K.box((0.05, 0.3, 0.05), loc=(px, py, 0.17), rot=(0, 0, 60 * i + 30), mat=dark, bevel=0.0)


# ------------------------------------------------------------------------------ framing
def _points():
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH' or o.hide_render:
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        step = max(1, len(me.vertices) // 4000)
        pts += [ev.matrix_world @ me.vertices[i].co for i in range(0, len(me.vertices), step)]
        ev.to_mesh_clear()
    return pts


def frame(scene, cam, fill=0.94):
    target = Vector((0, 0, 0))
    dist = 30.0
    cam.data.shift_x = cam.data.shift_y = 0.0
    pts = _points()
    for _ in range(4):
        cam.location = target + VIEW_DIR * dist
        cam.rotation_euler = (-VIEW_DIR).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.view_layer.update()
        uv = np.array([world_to_camera_view(scene, cam, p)[:2] for p in pts])
        lo, hi = uv.min(0), uv.max(0)
        span = float((hi - lo).max())
        dist *= span / fill
        cam.data.shift_x = cam.data.shift_y = 0.0
    bpy.context.view_layer.update()
    uv = np.array([world_to_camera_view(scene, cam, p)[:2] for p in pts])
    c = (uv.min(0) + uv.max(0)) / 2 - 0.5
    cam.data.shift_x, cam.data.shift_y = float(c[0]), float(c[1])


# ------------------------------------------------------------------------------ post
def post(src, dst):
    P.post_glow(src, threshold=0.8, strength=0.35, radii=(6, 16, 36), weights=(0.45, 0.35, 0.3))
    img = bpy.data.images.load(src, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    px = px.reshape(h, w, 4)
    f = w // OUT_PX
    a = px[..., 3:4]
    pm = (px[..., :3] * a).reshape(OUT_PX, f, OUT_PX, f, 3).mean(axis=(1, 3))
    aa = a.reshape(OUT_PX, f, OUT_PX, f, 1).mean(axis=(1, 3))
    rgb = np.where(aa > 1e-4, pm / np.maximum(aa, 1e-4), 0)
    out = np.concatenate([np.clip(rgb, 0, 1), np.clip(aa, 0, 1)], axis=2).astype(np.float32)
    im = bpy.data.images.new('emblem', OUT_PX, OUT_PX, alpha=True)
    im.pixels.foreach_set(out.ravel())
    im.filepath_raw = dst
    im.file_format = 'PNG'
    im.save()
    print(f'[EMBLEM] wrote {dst}')


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = argv[argv.index('--out') + 1] if '--out' in argv else DEFAULT_OUT
    samples = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 128
    os.makedirs(os.path.dirname(out), exist_ok=True)
    scene, cam = setup(samples)
    cam.rotation_euler = (-VIEW_DIR).to_track_quat('-Z', 'Y').to_euler()
    import_ship()
    insignia(cam.rotation_euler)
    frame(scene, cam)
    lights(cam)
    tmp = os.path.splitext(out)[0] + '_raw.png'
    scene.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    post(tmp, out)


if __name__ == '__main__':
    main()
