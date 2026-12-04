"""
nav_kit.py - Cycles render kit for the header nav icons, ship-slot icons and daily crates.

Builds on icon_kit (mesh helpers, ortho camera from front-right-above, auto framing,
outline + accent-glow post-process) but renders with Cycles on the GPU and uses the
prop_kit procedural PBR materials (edge wear, AO grime, panel lines, brushed metal).
Every icon is rendered at 512px and box-downsampled to 256px RGBA PNG.
"""
import math
import os

import bpy
from mathutils import Vector

import icon_kit as K
import prop_kit as P

SAMPLES = 96
GOLD = (0.98, 0.66, 0.2)        # ~ #e8b84b in linear
CYAN = K._hex('#38bdf8')


def setup_scene(samples=SAMPLES):
    scene = K.setup_scene()
    scene.render.engine = 'CYCLES'
    dev = P._enable_gpu(scene)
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
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 8, 3, 4
    cy.transmission_bounces, cy.transparent_max_bounces = 6, 16
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.sample_clamp_indirect = 5.0
    scene.render.filter_size = 1.0
    w = scene.world.node_tree
    next(n for n in w.nodes if n.type == 'BACKGROUND').inputs['Strength'].default_value = 1.15
    # Cycles reads sun energy physically: rebalance the EEVEE-tuned icon_kit rig
    for name, energy in (('Key', 4.6), ('Fill', 0.7), ('RimA', 5.0), ('RimB', 2.2)):
        bpy.data.objects[name].data.energy = energy
    print(f'[NAV] cycles device={dev}')
    return scene


class Mats:
    """Rich PBR set for one icon built around an accent colour (hex)."""

    def __init__(self, accent_hex, glow_str=1.4):
        a = K._hex(accent_hex)
        self.accent = a
        self.hull = P.mat_paint('hull', (0.13, 0.15, 0.19), rough=0.42, wear=0.5, panel=0.55, panel_scale=3.5)
        self.light = P.mat_paint('light', (0.55, 0.58, 0.63), rough=0.38, wear=0.4, panel=0.35, panel_scale=3.0)
        self.paint = P.mat_paint('paint', a, rough=0.36, wear=0.55, metallic_paint=0.25)
        self.paint_dark = P.mat_paint('paint_dark', K._mix(a, (0, 0, 0), 0.6), rough=0.4, wear=0.4)
        self.steel = P.mat_metal('steel', (0.62, 0.64, 0.68), rough=0.26)
        self.gold = P.mat_metal('gold', GOLD, rough=0.3, edge_bright=0.2)
        self.gold_paint = P.mat_paint('gold_paint', GOLD, rough=0.34, wear=0.35, metallic_paint=0.55)
        self.copper = P.mat_metal('copper', (0.78, 0.32, 0.14), rough=0.3)
        self.dark = P.mat_metal('dark', (0.035, 0.04, 0.05), rough=0.42, edge_bright=0.2)
        self.rubber = K.pbr((0.012, 0.012, 0.015), rough=0.65, noise_amt=0.0)
        self.glow = P.mat_emit('glow', K._mix(a, (1, 1, 1), 0.12), glow_str)
        self.hot = P.mat_emit('hot', K._mix(a, (1, 1, 1), 0.35), glow_str * 1.5)
        self.white_hot = P.mat_emit('white_hot', (1.0, 0.97, 0.9), glow_str * 2.0)
        self.cyan = P.mat_emit('cyan', K._mix(CYAN, (1, 1, 1), 0.1), glow_str)
        self.holo = K.emit(a, 3.0, alpha=0.42)
        self.holo_soft = K.emit(K._mix(a, (1, 1, 1), 0.3), 2.0, alpha=0.22)
        self.glass = P.mat_glass_thin('glass', K._mix(a, (1, 1, 1), 0.5), reflect=0.9)
        self.screen = P.mat_emit('screen', K._mix(a, (0, 0, 0), 0.72), 2.0)
        self.hazard = P.mat_hazard('hazard', c1=(0.9, 0.55, 0.04), scale=7.0)

    def emit(self, hex_or_rgb, strength=4.0):
        c = K._hex(hex_or_rgb) if isinstance(hex_or_rgb, str) else hex_or_rgb
        return P.mat_emit('e', c, strength)

    def plume(self, color=None, strength=5.0, axis=None):
        return P.mat_fakevol('plume', color or K._mix(self.accent, (1, 1, 1), 0.25), strength=strength,
                             power=1.6, noise_scale=2.5, noise_amt=0.45, opacity=0.95, axis=axis)


# ------------------------------------------------------------------------- extra mesh helpers
def bolts(points, r=0.035, mat=None, normal=(0, 0, 1)):
    rot = K.aim(normal)
    for p in points:
        K.cyl(r, r * 0.8, loc=p, rot=rot, mat=mat, n=12, bevel=r * 0.3)


def hexagon(r, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.015, phase=30.0):
    pts = [(r * math.cos(math.radians(phase + 60 * i)), r * math.sin(math.radians(phase + 60 * i))) for i in range(6)]
    return K.prism(pts, depth, loc=loc, rot=rot, mat=mat, bevel=bevel)


def gear(r, depth, teeth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, tooth=0.16, bevel=0.012, hole=0.0):
    """Spur gear outline extruded along local Z (trapezoid teeth)."""
    pts = []
    ri, ro = r - tooth * 0.5, r + tooth * 0.5
    for i in range(teeth):
        a0 = 2 * math.pi * i / teeth
        step = 2 * math.pi / teeth
        for frac, rr in ((0.0, ri), (0.18, ro), (0.5, ro), (0.68, ri)):
            a = a0 + step * frac
            pts.append((rr * math.cos(a), rr * math.sin(a)))
    obj = K.prism(pts, depth, loc=loc, rot=rot, mat=mat, bevel=bevel)
    if hole > 0:
        cutter = K.cyl(hole, depth * 3, mat=None, n=40)
        cutter.parent = obj
        cutter.location = (0, 0, 0)
        cutter.rotation_euler = (0, 0, 0)
        mod = obj.modifiers.new('hole', 'BOOLEAN')
        mod.object = cutter
        mod.solver = 'EXACT'
        cutter.hide_render = True
        cutter['noframe'] = True
        obj.modifiers.move(len(obj.modifiers) - 1, 0)
    return obj


def star4(r, inner, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.01):
    pts = []
    for i in range(8):
        a = math.radians(90 + 45 * i)
        rr = r if i % 2 == 0 else inner
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    return K.prism(pts, depth, loc=loc, rot=rot, mat=mat, bevel=bevel)


# ------------------------------------------------------------------------- framing / render
def _frame(scene, fill, max_height=None):
    """icon_kit._frame, but skipping helper objects flagged 'noframe' or hidden.
    max_height: frame by width, letting the height use up to this fraction of the frame."""
    cam = scene.camera
    cam.location = K.CAM_DIR * 30.0
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    inv = cam.matrix_world.inverted()
    xs, ys = [], []
    for o in scene.objects:
        if o.type not in ('MESH', 'CURVE') or o.hide_render or o.get('noframe'):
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
    sx, sy = max(xs) - min(xs), max(ys) - min(ys)
    span = max(sx, sy * fill / max_height) if max_height else max(sx, sy)
    cam.location = cam.matrix_world @ Vector((cx, cy, 0.0))
    cam.data.ortho_scale = span / fill
    cam.data.clip_end = 100.0
    return span, (cx, cy)


def fixed_frame(scene, ortho, center=(0.0, 0.0)):
    cam = scene.camera
    cam.location = K.CAM_DIR * 30.0
    bpy.context.view_layer.update()
    cam.location = cam.matrix_world @ Vector((center[0], center[1], 0.0))
    cam.data.ortho_scale = ortho
    cam.data.clip_end = 100.0


def render(dst_png, accent_hex, tmp_dir, fill=0.84, ortho=None, center=(0.0, 0.0), glow_alpha=0.55, max_height=None):
    scene = bpy.context.scene
    accent = K._hex(accent_hex)
    K.set_rim(accent)
    if ortho is None:
        _frame(scene, fill, max_height)
    else:
        fixed_frame(scene, ortho, center)
    os.makedirs(tmp_dir, exist_ok=True)
    os.makedirs(os.path.dirname(dst_png), exist_ok=True)
    tmp = os.path.join(tmp_dir, os.path.basename(dst_png))
    scene.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    old = K.GLOW_ALPHA
    K.GLOW_ALPHA = glow_alpha
    try:
        K.postprocess(tmp, dst_png, accent)
    finally:
        K.GLOW_ALPHA = old
    print(f'[NAV] wrote {dst_png}')
