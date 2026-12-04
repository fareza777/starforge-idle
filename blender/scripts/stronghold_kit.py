"""
Stronghold kit — shared scene, camera, lighting, materials and post-processing for the
Phase 5 hex-grid stronghold sprites (see bake_stronghold.py).

Framing contract (must match src/components/StrongholdHexCanvas.tsx):
- Ortho camera tilted ISO_CAM_ELEV_DEG = 56 deg from straight down (canvas ISO_Y_SQUASH 0.565),
  looking at (0, 0, target_z) from dist 14 on -Y. Each asset keeps the ortho_scale / target_z
  of the original v2 bake so its hex footprint lands on the same pixels.
- Hexes are flat-top (vertices on +-X). Tile radius 0.985, top ~0.275; building pads radius 0.84.

Everything is procedural (bmesh + node materials). Cycles GPU + OIDN denoise, AgX Punchy,
transparent 512x512 PNG; compress_assets.py converts to WebP.
"""
import math
import os
import random
import time

import bpy
import numpy as np
from mathutils import Vector

import mega_kit as mk
import prop_kit as pk

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT_DIR = os.environ.get("STRONGHOLD_OUT") or os.path.join(ROOT, "public", "assets", "baked", "stronghold")
RES_PX = 512
ISO_CAM_ELEV_DEG = 56.0
SAMPLES = int(os.environ.get("STRONGHOLD_SAMPLES", "96"))
SS = int(os.environ.get("STRONGHOLD_SS", "2"))  # supersample factor (render SSx, downscale)

MB = mk.MB
truss = mk.truss
mtx = mk.mtx
aim = mk.aim
TAU = math.tau

# consistent light rig for the whole set: warm key from front-left, cool fill right, cyan rim
KEY_DIR = (-0.62, -0.7, 0.68)
FILL_DIR = (0.9, -0.25, 0.42)
RIM_DIR = (0.25, 1.0, 0.5)


def hexc(h):
    """'#rrggbb' -> linear RGB tuple."""
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


# ----------------------------------------------------------------------------- scene

def _sun(name, direction, energy, color, angle):
    data = bpy.data.lights.new(name, 'SUN')
    data.energy = energy
    data.color = color
    data.angle = math.radians(angle)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    d = Vector(direction).normalized()
    obj.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    return obj


def reset_iso_scene(ortho_scale, target_z, samples=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    dev = mk._enable_gpu(scene)
    cy = scene.cycles
    cy.samples = samples or SAMPLES
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.015
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
        cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except TypeError:
        pass
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 8, 3, 3
    cy.transmission_bounces, cy.transparent_max_bounces = 6, 32
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.sample_clamp_indirect = 6.0

    r = scene.render
    r.resolution_x = r.resolution_y = RES_PX * SS
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    vs = scene.view_settings
    try:
        vs.view_transform = 'AgX'
        vs.look = 'AgX - Punchy'
    except TypeError:
        vs.view_transform = 'Filmic'
    vs.exposure = -0.1

    pk._world(scene, top=(0.11, 0.15, 0.24), horizon=(0.035, 0.045, 0.075), strength=0.9)

    cam_data = bpy.data.cameras.new("IsoCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start, cam_data.clip_end = 0.1, 100.0
    cam = bpy.data.objects.new("IsoCam", cam_data)
    scene.collection.objects.link(cam)
    dist, elev = 14.0, math.radians(ISO_CAM_ELEV_DEG)
    cam.location = (0.0, -dist * math.sin(elev), target_z + dist * math.cos(elev))
    cam.rotation_euler = (elev, 0.0, 0.0)
    scene.camera = cam

    _sun("Key", KEY_DIR, 4.2, (1.0, 0.93, 0.84), 3.0)
    _sun("Fill", FILL_DIR, 0.9, (0.5, 0.66, 1.0), 14.0)
    _sun("Rim", RIM_DIR, 3.2, (0.42, 0.82, 1.0), 4.0)
    print(f"[STRONGHOLD] device={dev} ortho={ortho_scale} target_z={target_z}")
    return scene


# ----------------------------------------------------------------------------- materials

def m_hull(name, base, dark=None, metal=0.72, rough=0.36, panel=9.0, wear=0.5, bump=0.3, accent=None):
    dark = dark or tuple(c * 0.45 for c in base)
    return mk.hull(name, base, dark, metallic=metal, rough=rough, panel=panel, wear=wear, bump=bump, accent=accent)


def m_paint(name, color, wear=0.5, panel=0.5, scale=5.0, rough=0.42):
    return pk.mat_paint(name, color, wear=wear, panel=panel, panel_scale=scale, rough=rough)


def m_metal(name, color=(0.55, 0.57, 0.62), rough=0.28):
    return pk.mat_metal(name, color, rough=rough)


def m_emit(name, rgb, strength=6.0):
    return mk.emit(name, rgb, strength)


def m_hazard(name, c1=(0.85, 0.5, 0.03), scale=9.0):
    return pk.mat_hazard(name, c1=c1, scale=scale)


def m_glass(name, tint=(0.6, 0.85, 1.0)):
    return pk.mat_glass_thin(name, tint=tint, reflect=0.95, tint_amt=0.25)


def m_fakevol(name, rgb, strength=3.0, power=2.0, noise_scale=3.0, opacity=0.9, axis=None):
    return pk.mat_fakevol(name, rgb, strength=strength, power=power, noise_scale=noise_scale,
                          opacity=opacity, axis=axis)


def m_windows(name, glow, frame=(0.05, 0.06, 0.08), scale=(18.0, 18.0, 30.0), lit=0.6, strength=5.0):
    """Lit window grid: brick cells, a random share lit in `glow`, dark mullions."""
    nb = pk.NB(name)
    co = nb.coord('Object')
    mp = nb.n("ShaderNodeMapping", ins={'Vector': co, 'Scale': scale})
    brick = nb.n("ShaderNodeTexBrick", ins={'Vector': mp.outputs[0], 'Scale': 1.0, 'Mortar Size': 0.12,
                                            'Mortar Smooth': 0.05, 'Brick Width': 1.0, 'Row Height': 1.0,
                                            'Color1': (1, 1, 1, 1), 'Color2': (1, 1, 1, 1),
                                            'Mortar': (0, 0, 0, 1)})
    fl = nb.vmath('FLOOR', mp.outputs[0])
    wn = nb.n("ShaderNodeTexWhiteNoise", noise_dimensions='3D', ins={'Vector': fl})
    on = nb.math('LESS_THAN', wn.outputs['Value'], lit)
    pane = nb.math('MULTIPLY', brick.outputs['Fac'], on)
    warm = nb.math('ADD', nb.math('MULTIPLY', wn.outputs['Value'], 0.6), 0.55)
    col = nb.mix(pane, frame, glow)
    return nb.done(nb.bsdf(Base_Color=col, Metallic=0.3, Roughness=0.25, Emission_Color=glow,
                           Emission_Strength=nb.math('MULTIPLY', nb.math('MULTIPLY', pane, warm), strength)))


def m_solar(name, base=(0.02, 0.05, 0.14), line=(0.35, 0.45, 0.6), scale=26.0):
    nb = pk.NB(name)
    co = nb.coord('Object')
    brick = nb.n("ShaderNodeTexBrick", offset=0.0, ins={'Vector': co, 'Scale': scale, 'Mortar Size': 0.04,
                                                        'Brick Width': 1.0, 'Row Height': 0.5,
                                            'Color1': (*base, 1), 'Color2': tuple(c * 1.3 for c in base) + (1,),
                                            'Mortar': (*line, 1)})
    return nb.done(nb.bsdf(Base_Color=brick.outputs['Color'], Metallic=0.5, Roughness=0.12,
                           Coat_Weight=0.8, Coat_Roughness=0.03))


def m_rubber(name, color=(0.025, 0.027, 0.03)):
    nb = pk.NB(name)
    co = nb.coord('Object')
    return nb.done(nb.bsdf(Base_Color=color, Roughness=0.75,
                           Normal=nb.bump(nb.noise(co, scale=90, detail=2), 0.3, 0.01)))


def palette():
    """Shared stronghold hard-surface palette (one call per scene)."""
    return {
        "hull_light": m_hull("HullLight", (0.56, 0.61, 0.69), (0.33, 0.37, 0.45), metal=0.65, panel=10.0),
        "hull_mid": m_hull("HullMid", (0.24, 0.29, 0.37), (0.12, 0.15, 0.21), metal=0.72, panel=9.0),
        "hull_dark": m_hull("HullDark", (0.075, 0.09, 0.12), (0.03, 0.035, 0.05), metal=0.78, rough=0.42, panel=11.0),
        "white": m_paint("PaintWhite", (0.70, 0.72, 0.74), wear=0.45, panel=0.6, scale=7.0),
        "steel": m_metal("Steel", (0.56, 0.58, 0.63), rough=0.26),
        "gunmetal": m_metal("Gunmetal", (0.16, 0.17, 0.2), rough=0.34),
        "gold": m_metal("GoldTrim", (0.95, 0.66, 0.22), rough=0.24),
        "copper": m_metal("Copper", (0.85, 0.42, 0.24), rough=0.3),
        "hazard": m_hazard("Hazard", (0.88, 0.52, 0.04)),
        "solar": m_solar("Solar"),
        "rubber": m_rubber("Rubber"),
        "grate": m_hull("Grate", (0.12, 0.13, 0.15), (0.05, 0.05, 0.06), metal=0.8, rough=0.5, panel=40.0, bump=0.6),
    }


# ----------------------------------------------------------------------------- shared geometry

def hex_pts(r, z=0.0, rot=0.0):
    """Flat-top hex (vertices on +-X) — matches the canvas' drawIsoHexPath."""
    return [(r * math.cos(rot + k * TAU / 6), r * math.sin(rot + k * TAU / 6), z) for k in range(6)]


def hex_prism(mb, r, z0, z1, mat, r_top=None):
    """Solid hex slab (optionally tapered) as a loft."""
    mb.loft([hex_pts(r, z0), hex_pts(r_top or r, z1)], mat=mat)


def scatter_ring(count, radius, z, fn, start=0.0):
    for k in range(count):
        a = start + k * TAU / count
        fn(k, a, Vector((math.cos(a) * radius, math.sin(a) * radius, z)))


def building_pad(P, accent_mat, seed=1):
    """Armoured hex foundation, identical footprint to v2 (radius 0.84, lugs at 0.72).
    Returns the deck height (z of the walkable top, ~0.165)."""
    mb = MB(seed)
    rnd = random.Random(seed)
    # stepped plinth: skirt, armoured wall, deck, inset
    mb.loft([hex_pts(0.84, 0.0), hex_pts(0.84, 0.035), hex_pts(0.82, 0.10)], mat=P["hull_dark"], cap=True)
    mb.loft([hex_pts(0.77, 0.095), hex_pts(0.755, 0.15)], mat=P["hull_mid"])
    mb.loft([hex_pts(0.64, 0.145), hex_pts(0.635, 0.165)], mat=P["grate"])
    # deck plates between inset and rim (six trapezoids with gaps)
    for k in range(6):
        a0, a1 = k * TAU / 6 + 0.035, (k + 1) * TAU / 6 - 0.035
        pts = []
        for r_, a_ in ((0.655, a0), (0.745, a0), (0.745, a1), (0.655, a1)):
            pts.append((r_ * math.cos(a_), r_ * math.sin(a_)))
        sec0 = [(x, y, 0.15) for x, y in pts]
        sec1 = [(x * 0.995, y * 0.995, 0.163) for x, y in pts]
        mb.loft([sec0, sec1], mat=P["hull_light"] if k % 2 else P["hull_mid"])
    # corner lugs + bolts + edge status strips + hazard chevrons on the wall
    for k in range(6):
        a = k * TAU / 6
        c, s = math.cos(a), math.sin(a)
        mb.box((0.13, 0.11, 0.10), loc=(c * 0.745, s * 0.745, 0.105), rot=(0, 0, a), mat=P["steel"])
        mb.cyl(0.022, 0.03, 8, loc=(c * 0.765, s * 0.765, 0.165), mat=P["gold"])
        am = a + TAU / 12
        cm, sm = math.cos(am), math.sin(am)
        # wall face midpoint at apothem 0.84*cos30
        ap = 0.84 * math.cos(math.pi / 6)
        mb.box((0.012, 0.30, 0.016), loc=(cm * (ap - 0.005), sm * (ap - 0.005), 0.072), rot=(0, 0, am),
               mat=accent_mat)
        mb.box((0.02, 0.12, 0.035), loc=(cm * (ap * 0.9), sm * (ap * 0.9), 0.15), rot=(0, 0, am), mat=P["hazard"])
        for j in (-1, 1):
            t = am + j * 0.22
            mb.box((0.02, 0.05, 0.05), loc=(math.cos(t) * (ap - 0.02), math.sin(t) * (ap - 0.02), 0.06),
                   rot=(0, 0, am), mat=P["gunmetal"])
    # small deck greebles (vents / hatches) on the rim plates
    for k in range(10):
        a = rnd.uniform(0, TAU)
        r_ = rnd.uniform(0.67, 0.72)
        mb.box((rnd.uniform(0.03, 0.06), rnd.uniform(0.02, 0.04), 0.012),
               loc=(math.cos(a) * r_, math.sin(a) * r_, 0.168), rot=(0, 0, a), mat=P["gunmetal"])
    mb.finish("Pad", bevel=0.004)
    return 0.165


# ----------------------------------------------------------------------------- render + post

def _post(path, glow, contain, threshold=0.62):
    """Downscale SSx -> RES_PX, then add bloom from bright pixels. contain=True keeps the glow
    inside the rendered alpha (tiles must not grow a halo past their hex silhouette)."""
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    if SS > 1:  # box-downsample premultiplied colour
        a = px[..., 3:4]
        pm = np.concatenate([px[..., :3] * a, a], axis=2)
        pm = pm.reshape(h // SS, SS, w // SS, SS, 4).mean(axis=(1, 3))
        a = pm[..., 3:4]
        px = np.concatenate([np.where(a > 1e-5, pm[..., :3] / np.maximum(a, 1e-5), 0), a], axis=2)
        h, w = h // SS, w // SS
    a = px[..., 3:4]
    pm = px[..., :3] * a
    if glow > 0:
        lum = pm.max(axis=2, keepdims=True)
        src = pm * np.clip((lum - threshold) / (1 - threshold), 0, 1)
        g = sum(pk._blur(src, r) * wt for r, wt in zip((2, 6, 16), (0.5, 0.35, 0.25))) * glow
        if contain:
            pm = pm + g * a
        else:
            ga = np.clip(g.max(axis=2, keepdims=True) * 1.2 - 0.03, 0, 1)
            pm = pm + g * (1 - a * 0.5)
            a = np.clip(a + ga * (1 - a), 0, 1)
    rgb = np.clip(np.where(a > 1e-4, pm / np.maximum(a, 1e-4), 0), 0, 1)
    out = np.concatenate([rgb, a], axis=2).astype(np.float32)
    bpy.data.images.remove(img)
    res = bpy.data.images.new("post", w, h, alpha=True)
    res.pixels.foreach_set(out.ravel())
    res.filepath_raw = path
    res.file_format = 'PNG'
    res.save()
    bpy.data.images.remove(res)


def render_asset(name, glow=0.55, contain=False):
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, name + ".png")
    scene = bpy.context.scene
    scene.render.filepath = path
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    _post(path, glow, contain)
    print(f"[STRONGHOLD] {name}.png in {time.time() - t0:.1f}s -> {path}")


# ----------------------------------------------------------------------------- detail helpers

def poly_pts(n, r, z=0.0, rot=0.0):
    return [(r * math.cos(rot + k * TAU / n), r * math.sin(rot + k * TAU / n), z) for k in range(n)]


def frustum(mb, n, r0, r1, z0, z1, mat, rot=0.0, m=None):
    """n-sided tapered prism (n=8 octagon etc.)."""
    mb.loft([poly_pts(n, r0, z0, rot), poly_pts(n, r1, z1, rot)], mat=mat, m=m)


def window_band(mb, n, r, z, h, mat, rot=0.0, inset=0.004):
    """Flat window panes on each face of an n-gon (face centres at apothem r)."""
    for k in range(n):
        a = rot + (k + 0.5) * TAU / n
        w = 2 * r * math.tan(math.pi / n) * 0.82
        mb.box((inset * 2, w, h), loc=(math.cos(a) * r, math.sin(a) * r, z), rot=(0, 0, a), mat=mat)


def catwalk(mb, r, z, floor_mat, rail_mat, posts=16, width=0.06, h=0.06, arc=(0.0, TAU)):
    mb.ring(r - width, r, 0.012, 48, mat=floor_mat, m=mtx((0, 0, z)), arc=arc)
    mb.torus(r - 0.004, 0.0045, 48, 5, mat=rail_mat, m=mtx((0, 0, z + h)), arc=arc)
    mb.torus(r - 0.004, 0.003, 48, 5, mat=rail_mat, m=mtx((0, 0, z + h * 0.5)), arc=arc)
    span = arc[1] - arc[0]
    for k in range(posts + (0 if span >= TAU - 1e-6 else 1)):
        a = arc[0] + k * span / posts
        mb.box((0.006, 0.006, h), loc=(math.cos(a) * (r - 0.004), math.sin(a) * (r - 0.004), z + h / 2),
               mat=rail_mat)


def pipe(mb, pts, r, mat, flange_mat=None, flange_every=True):
    """Polyline pipe with elbow balls and flange collars."""
    pts = [Vector(p) for p in pts]
    for a, b in zip(pts, pts[1:]):
        mb.beam(a, b, r * 2, mat=mat, round_=True)
        if flange_every and flange_mat is not None and (b - a).length > 0.08:
            for t in (0.15, 0.85):
                mb.cyl(r * 1.45, r * 0.9, 10, m=mtx(a.lerp(b, t)) @ aim(b - a), mat=flange_mat)
    for p in pts[1:-1]:
        mb.sphere(r * 1.15, loc=p, mat=mat, segs=10, rings=6)


def vent_grille(mb, loc, w, l, n, mat_frame, mat_slat, rot=0.0, hot=None):
    m = mtx(loc, (0, 0, rot))
    mb.box((w, l, 0.012), m=m, mat=mat_frame)
    for i in range(n):
        y = -l / 2 + l * (i + 0.5) / n
        mb.box((w * 0.86, l / n * 0.45, 0.012), m=m @ mtx((0, y, 0.008), (0.5, 0, 0)), mat=mat_slat)
    if hot is not None:
        mb.box((w * 0.8, l * 0.9, 0.004), m=m @ mtx((0, 0, 0.003)), mat=hot)


def antenna(mb, base, h, mat, tip_mat, rungs=3):
    x, y, z = base
    mb.cyl(0.008, h, 6, loc=(x, y, z + h / 2), mat=mat, r2=0.004)
    for i in range(rungs):
        zz = z + h * (0.45 + 0.17 * i)
        mb.box((0.05 - i * 0.012, 0.004, 0.004), loc=(x, y, zz), mat=mat)
    mb.sphere(0.012, loc=(x, y, z + h), mat=tip_mat, segs=8, rings=4)


def ladder(mb, p0, p1, mat, w=0.035, rungs=8):
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0)
    side = d.cross(Vector((0, 0, 1)))
    if side.length < 1e-4:
        side = Vector((1, 0, 0))
    side = side.normalized() * (w / 2)
    mb.beam(p0 + side, p1 + side, 0.005, mat=mat)
    mb.beam(p0 - side, p1 - side, 0.005, mat=mat)
    for i in range(1, rungs):
        p = p0.lerp(p1, i / rungs)
        mb.beam(p - side, p + side, 0.004, mat=mat)


def lights(mb, pts, mat, r=0.012):
    for p in pts:
        mb.sphere(r, loc=p, mat=mat, segs=8, rings=4)


def greebles(mb, rnd, center, size, count, mats, z_axis_face=True, h=(0.008, 0.03)):
    """Random small boxes/cylinders on a flat roof patch centred at `center` (x, y, z)."""
    cx, cy, cz = center
    sx, sy = size
    for i in range(count):
        x = cx + rnd.uniform(-sx / 2, sx / 2)
        y = cy + rnd.uniform(-sy / 2, sy / 2)
        hh = rnd.uniform(*h)
        mat = mats[i % len(mats)]
        if rnd.random() < 0.3:
            r = rnd.uniform(0.01, 0.025)
            mb.cyl(r, hh, 10, loc=(x, y, cz + hh / 2), mat=mat)
        else:
            mb.box((rnd.uniform(0.015, 0.06), rnd.uniform(0.015, 0.05), hh), loc=(x, y, cz + hh / 2),
                   rot=(0, 0, rnd.choice((0.0, math.pi / 2))), mat=mat)


def dish(mb, loc, radius, depth, aim_dir, mat, feed_mat, strut_mat):
    """Parabolic comms dish (lathe) aimed along aim_dir with feed horn on 3 struts."""
    M = mtx(loc) @ aim(aim_dir)
    prof = [(radius * t, depth * t * t) for t in (0.0, 0.25, 0.5, 0.75, 1.0)]
    prof += [(radius * 1.02, depth * 1.02), (radius * 0.98, depth * 0.85)]
    prof += [(radius * t * 0.97, depth * t * t - 0.012) for t in (0.75, 0.5, 0.25, 0.0)]
    mb.lathe(prof, 40, mat=mat, m=M, cap=False)
    tip = M @ Vector((0, 0, depth + radius * 0.75))
    for k in range(3):
        a = k * TAU / 3
        mb.beam(M @ Vector((math.cos(a) * radius * 0.85, math.sin(a) * radius * 0.85, depth * 0.75)), tip,
                0.006, mat=strut_mat)
    mb.cyl(0.018, 0.04, 10, m=mtx(tip) @ aim(aim_dir), mat=feed_mat)
