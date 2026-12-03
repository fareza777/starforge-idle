"""
STARWRIGHT — Endgame Orbital Megastructures (Blender + Cycles, fully procedural).

Bakes 6 megastructure hero sprites (640x640 transparent PNG -> WebP via
scripts/compress_assets.py) into public/assets/baked/megastructures/:
    mega_dyson_swarm      Helios Dyson Swarm Array — blazing star inside shells of hex collectors
    mega_orbital_shipyard Aether Orbital Drydock Ring — truss drydock + dual rings + capital hull
    mega_hyper_relay      Horizon Hyper-Relay — segmented tri-pronged wormhole accelerator gate
    mega_citadel_fortress Orbital defense citadel — armoured tiers, gun batteries, shield emitters
    mega_void_rift        Deep-Void containment station holding a swirling dimensional rift
    mega_mastery_core     Engineering Mastery core — machined gyroscope rings, crystal heart

Usage (Blender 4.5):
    blender --background --python blender/scripts/bake_megastructures.py -- [ids...] [--out DIR]
ids: dyson_swarm orbital_shipyard hyper_relay citadel_fortress void_rift mastery_core (default all)
"""
import math
import os
import random
import sys
import time

import bpy
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import mega_kit as K  # noqa: E402
from mega_kit import MB, TAU, aim, mtx  # noqa: E402

ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(ROOT, "public", "assets", "baked", "megastructures")
RES_PX = K.RES_PX


# ----------------------------------------------------------------------------- shared palette

def pal():
    return {
        "steel": K.hull("Steel", (0.50, 0.53, 0.58), (0.26, 0.28, 0.33), panel=4.5),
        "gun": K.hull("Gunmetal", (0.17, 0.19, 0.23), (0.07, 0.08, 0.10), rough=0.42, panel=5.5),
        "dark": K.hull("DarkArmor", (0.07, 0.075, 0.09), (0.03, 0.03, 0.04), rough=0.5, panel=6.0, wear=0.35),
        "white": K.hull("WhiteArmor", (0.74, 0.74, 0.72), (0.42, 0.43, 0.45), metallic=0.35, rough=0.4, panel=4.0,
                        accent=((0.55, 0.12, 0.08), 0.06)),
        "gold": K.hull("Brass", (0.86, 0.60, 0.22), (0.50, 0.30, 0.08), metallic=0.95, rough=0.26, panel=7.0, wear=0.4),
        "cyan": K.emit("Cyan", (0.10, 0.75, 1.0), 9.0),
        "cyan_lo": K.emit("CyanLo", (0.10, 0.65, 1.0), 4.0),
        "amber": K.emit("Amber", (1.0, 0.55, 0.10), 9.0),
        "amber_lo": K.emit("AmberLo", (1.0, 0.50, 0.12), 4.0),
        "red": K.emit("RedLight", (1.0, 0.08, 0.06), 7.0),
        "white_l": K.emit("WhiteLight", (1.0, 0.95, 0.9), 8.0),
        "violet": K.emit("Violet", (0.62, 0.20, 1.0), 9.0),
        "magenta": K.emit("Magenta", (1.0, 0.18, 0.72), 14.0),
    }


def rig(rot=(0, 0, 0), loc=(0, 0, 0)):
    e = bpy.data.objects.new("Rig", None)
    bpy.context.scene.collection.objects.link(e)
    e.rotation_euler = rot
    e.location = loc
    return e


def parent_all(objs, parent):
    for o in objs:
        o.parent = parent


def card(name, world_loc, size, rgb, strength, power=2.0):
    return K.glow_card(name, world_loc, size, K.glow_radial(name + "M", rgb, strength, power))


def lights_dots(mb, pts, mat, r=0.014):
    for p in pts:
        mb.sphere(r, loc=p, mat=mat, segs=8, rings=4)


def save(fname, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    t0 = time.time()
    K.render_to(os.path.join(out_dir, fname))
    print(f"[mega] {fname} rendered in {time.time() - t0:.1f}s")


# ----------------------------------------------------------------------------- 1. Dyson swarm

def bake_dyson_swarm(out_dir=OUT_DIR):
    K.reset_scene(ortho_scale=4.4, tilt_deg=60.0, glow=0.7, streaks=0.0)
    K.three_point(rim=(1.0, 0.75, 0.35), key_e=1.6, rim_e=3.0, fill_e=0.5)
    p = pal()
    rng = random.Random(7)
    star = K.shell("Star", 0.62, K.star_surface("StarPlasma", 2.4), segs=96, glow_only=False)
    star.visible_shadow = False
    card("CoronaTight", (0, 0, 0), 2.1, (1.0, 0.58, 0.16), 3.0, 3.0)
    card("CoronaWide", (0, 0, 0), 3.6, (1.0, 0.45, 0.10), 0.35, 2.6)
    # solar prominences: short glowing arcs leaving the photosphere
    flare = K.emit("Flare", (1.0, 0.42, 0.06), 7.0)
    for k in range(6):
        a, b = rng.uniform(0, TAU), rng.uniform(-0.9, 0.9)
        n = Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)))
        t = n.orthogonal().normalized()
        pts = [n * 0.6 + t * (s * 0.16) + n * (0.17 * math.sin(math.pi * (s + 1) / 2)) for s in (-1, -0.5, 0, 0.5, 1)]
        K.tube(f"Prom{k}", pts, 0.012, flare)

    solar = K.glossy_panel("SolarCell", (0.04, 0.10, 0.30), (0.10, 0.28, 0.55), metallic=0.55, rough=0.14,
                           emit_rgb=(0.15, 0.4, 1.0), emit_str=0.6)
    bands = [  # radius, tilt euler, count, panel size, rows
        (1.00, (math.radians(78), 0, math.radians(25)), 40, 0.07, 1),
        (1.28, (math.radians(14), math.radians(-10), 0), 58, 0.085, 2),
        (1.56, (math.radians(-30), math.radians(24), math.radians(40)), 64, 0.09, 2),
        (1.86, (math.radians(5), math.radians(4), 0), 78, 0.1, 3),
    ]
    mb = MB(seed=3)
    rails = MB(seed=4)
    for bi, (R, rot, n, s, rows) in enumerate(bands):
        B = Euler(rot).to_matrix()
        for i in range(n):
            for row in range(rows):
                if rng.random() < 0.16:
                    continue
                a = TAU * (i + 0.5 * row) / n + rng.uniform(-0.02, 0.02)
                z = (row - (rows - 1) / 2) * s * 2.3 + rng.uniform(-0.02, 0.02)
                pos = B @ Vector((math.cos(a) * R, math.sin(a) * R, z))
                M = (Matrix.Translation(pos) @ aim(-pos) @ mtx(rot=(rng.uniform(-0.7, 0.7), 0, rng.uniform(0, TAU))))
                sz = s * rng.uniform(0.8, 1.1)
                mb.cyl(sz, 0.014, 6, m=M, mat=solar)
                mb.ring(sz * 0.98, sz * 1.16, 0.026, 6, mat=p["gold"], m=M, rnd=0.0)
                mb.cyl(sz * 0.18, 0.05, 6, m=M @ mtx((0, 0, -0.03)), mat=p["steel"], rnd=0.0)
        rails.torus(R, 0.006, 160, 6, mat=p["amber_lo"], m=B.to_4x4())
        # heavy collector stations on the band
        for k in range(3 if bi < 3 else 5):
            a = TAU * (k + 0.3 * bi) / (3 if bi < 3 else 5)
            pos = B @ Vector((math.cos(a) * (R + 0.04), math.sin(a) * (R + 0.04), 0))
            M = Matrix.Translation(pos) @ aim(-pos)
            mb.cyl(0.17, 0.04, 6, m=M, mat=solar)
            mb.cyl(0.19, 0.03, 6, m=M @ Matrix.Translation((0, 0, -0.03)), mat=p["gold"])
            mb.box((0.08, 0.08, 0.16), m=M @ Matrix.Translation((0, 0, -0.1)), mat=p["steel"])
            for j in range(3):
                ang = TAU * j / 3
                mb.beam(M @ Vector((0, 0, -0.03)), M @ Vector((math.cos(ang) * 0.3, math.sin(ang) * 0.3, -0.02)),
                        0.018, mat=p["steel"])
                mb.sphere(0.012, loc=M @ Vector((math.cos(ang) * 0.3, math.sin(ang) * 0.3, -0.02)),
                          mat=p["red"] if j == 0 else p["white_l"], segs=6, rings=3)
            if bi == 3:  # power beam from photosphere to receiver
                tip = M @ Vector((0, 0, 0.05))
                K.tube(f"Beam{k}", [pos.normalized() * 0.62, tip], 0.008, K.emit(f"BeamCore{k}", (1.0, 0.85, 0.5), 12.0))
                K.tube(f"BeamGlow{k}", [pos.normalized() * 0.62, tip], 0.045,
                       K.glow_soft(f"BeamHalo{k}", (1.0, 0.6, 0.15), 1.5, 2.5))
    mb.finish("Swarm", bevel=0.0)
    rails.finish("Rails")
    save("mega_dyson_swarm.png", out_dir)


# ----------------------------------------------------------------------------- 2. Orbital shipyard

def _capital_hull(mb, p, x0=-1.3, x1=2.05, ws=1.25):
    """Arrow-head capital ship along +X: plated bow, exposed rib frames aft."""
    def sec(x, w, ht, hb):
        return [(x, w * 0.45, ht), (x, w, ht * 0.35), (x, w * 0.92, -hb * 0.4), (x, w * 0.4, -hb),
                (x, -w * 0.4, -hb), (x, -w * 0.92, -hb * 0.4), (x, -w, ht * 0.35), (x, -w * 0.45, ht)]
    L = x1 - x0
    split = x0 + L * 0.42
    plated = [sec(x0 + L * t, w, ht, hb) for t, w, ht, hb in
              ((0.42, 0.34 * ws, 0.2 * ws, 0.18 * ws), (0.6, 0.31 * ws, 0.19 * ws, 0.16 * ws),
               (0.78, 0.22 * ws, 0.14 * ws, 0.11 * ws), (0.92, 0.11 * ws, 0.08 * ws, 0.06 * ws),
               (1.0, 0.02, 0.03, 0.02))]
    mb.loft(plated, mat=p["white"])
    # dorsal armour spine + bridge tower
    mb.box((L * 0.5, 0.12, 0.06), loc=(split + L * 0.2, 0, 0.21), mat=p["gun"])
    mb.box((0.22, 0.16, 0.12), loc=(split + 0.05, 0, 0.27), mat=p["steel"])
    mb.box((0.12, 0.22, 0.04), loc=(split + 0.08, 0, 0.34), mat=p["gun"])
    mb.box((0.02, 0.15, 0.015), loc=(split + 0.145, 0, 0.3), mat=p["cyan"])
    # keel and exposed ribs aft
    mb.box((L * 0.6, 0.08, 0.08), loc=(x0 + L * 0.3, 0, -0.12), mat=p["gun"])
    mb.box((L * 0.6, 0.05, 0.05), loc=(x0 + L * 0.3, 0, 0.16), mat=p["gun"])
    ribs = 7
    for i in range(ribs):
        x = x0 + (split - x0) * i / (ribs - 1)
        pts = [Vector(v) for v in sec(x, 0.35 * ws, 0.2 * ws, 0.18 * ws)]
        for a, b in zip(pts, pts[1:] + pts[:1]):
            mb.beam(a, b, 0.03, mat=p["steel"])
        if i % 2 == 0 and i < ribs - 1:  # partial plating going on
            nxt = x0 + (split - x0) * (i + 1) / (ribs - 1)
            mb.box((nxt - x - 0.03, 0.012, 0.15), loc=((x + nxt) / 2, -0.34 * ws, 0.0), rot=(0.25, 0, 0), mat=p["white"])
    # engine block at stern
    for y in (-0.18, 0, 0.18):
        mb.cyl(0.07, 0.14, 12, loc=(x0 - 0.05, y, 0.0), rot=(0, math.pi / 2, 0), mat=p["dark"])
    return split


def bake_orbital_shipyard(out_dir=OUT_DIR):
    K.reset_scene(ortho_scale=4.4, tilt_deg=57.0, glow=0.6, streaks=0.35)
    K.three_point(rim=(0.3, 0.75, 1.0))
    p = pal()
    root = rig(rot=(0, 0, math.radians(-24)))
    mb = MB(seed=11)
    W, H, X0, X1 = 0.6, 0.48, -1.75, 1.75
    corners = [(y, z) for y in (-W, W) for z in (-H, H)]
    for y, z in corners:
        if (y, z) != (-W, H):  # near top chord left open so the hull reads from the camera
            K.truss(mb, (X0, y, z), (X1, y, z), 0.13, 18, p["gun"], brace_mat=p["steel"])
    # portal frames
    for i, x in enumerate([X0 + (X1 - X0) * t for t in (0, 0.17, 0.34, 0.5, 0.66, 0.83, 1.0)]):
        heavy = i in (0, 6)
        w = 0.1 if heavy else 0.06
        spans = [((-W, -H), (W, -H)), ((W, -H), (W, H)), ((-W, -H), (-W, -H * 0.1))]
        if heavy:
            spans += [((-W, H), (W, H)), ((-W, -H), (-W, H))]
        for (y0, z0), (y1, z1) in spans:
            mb.beam((x, y0, z0), (x, y1, z1), w, mat=p["steel"] if heavy else p["gun"])
        for y, z in corners:
            mb.box((0.12, 0.12, 0.12), loc=(x, y, z), mat=p["gold"] if heavy else p["dark"])
    # dual drydock rings (the "dual-ring" of the fiction) encircling the slipway
    for x in (-1.12, 1.12):
        R = mtx((x, 0, 0), (0, math.pi / 2, 0))
        mb.ring(0.86, 1.02, 0.16, 96, mat=p["white"], m=R)
        mb.ring(0.82, 0.86, 0.1, 96, mat=p["gun"], m=R)
        mb.torus(1.03, 0.01, 96, 6, mat=p["cyan_lo"], m=R @ mtx((0, 0, 0.05)))
        mb.torus(1.03, 0.01, 96, 6, mat=p["cyan_lo"], m=R @ mtx((0, 0, -0.05)))
        for k in range(16):
            a = TAU * k / 16
            mb.box((0.1, 0.16, 0.22), m=R @ mtx((math.cos(a) * 1.02, math.sin(a) * 1.02, 0), (0, 0, a)), mat=p["gun"])
            if k % 4 == 0:
                mb.sphere(0.016, loc=R @ Vector((math.cos(a) * 1.09, math.sin(a) * 1.09, 0)),
                          mat=p["red"] if k % 4 == 0 else p["white_l"], segs=6, rings=3)
        for k in range(4):  # spokes from ring to frame corners
            y, z = corners[k]
            a = math.atan2(z, y)
            mb.beam((x, math.cos(a) * 0.84, math.sin(a) * 0.84), (x, y, z), 0.07, mat=p["gun"])
    split = _capital_hull(mb, p)
    # docking clamp arms frame -> hull
    for x in (-0.6, 0.15, 0.8):
        for sy in (-1, 1):
            mb.beam((x, sy * W, -0.1), (x, sy * 0.4, -0.05), 0.06, mat=p["gold"])
            mb.box((0.1, 0.06, 0.12), loc=(x, sy * 0.41, -0.05), mat=p["dark"])
    # gantry cranes riding the top chords
    for x, reach in ((-0.85, 0.12), (0.35, -0.1)):
        mb.box((0.14, 2 * W + 0.12, 0.08), loc=(x, 0, H + 0.08), mat=p["gold"])
        mb.box((0.18, 0.16, 0.12), loc=(x, reach, H + 0.0), mat=p["steel"])
        mb.beam((x, reach, H - 0.05), (x + 0.05, reach * 0.4, 0.3), 0.04, mat=p["steel"])
        mb.sphere(0.02, loc=(x + 0.05, reach * 0.4, 0.29), mat=p["amber"], segs=8, rings=4)
    # running lights on frame chords
    lights_dots(mb, [(X0 + (X1 - X0) * t, y, z + 0.07 * (1 if z > 0 else -1))
                     for t in (0.08, 0.42, 0.75) for y, z in corners if (y, z) != (-W, H)], p["white_l"], 0.014)
    lights_dots(mb, [(X1 + 0.08, y, z) for y, z in corners], p["red"], 0.022)
    yard = mb.finish("Yard", bevel=0.006)
    yard.parent = root
    # welding sparks + local flare lights
    spark_mat = K.emit("Spark", (1.0, 0.85, 0.6), 60.0)
    blue_spark = K.emit("ArcSpark", (0.55, 0.85, 1.0), 60.0)
    rng = random.Random(5)
    sp = MB(seed=9)
    sites = [(split - 0.02, -0.33, 0.05), (split - 0.3, 0.3, 0.12), (split - 0.62, -0.25, 0.17), (split + 0.25, 0.2, 0.24)]
    for si, s in enumerate(sites):
        for _ in range(9):
            sp.sphere(rng.uniform(0.004, 0.011), loc=(s[0] + rng.uniform(-0.05, 0.05), s[1] + rng.uniform(-0.05, 0.05),
                                                      s[2] + rng.uniform(-0.05, 0.05)),
                      mat=spark_mat if si % 2 == 0 else blue_spark, segs=6, rings=3)
        lp = K.add_point(f"Weld{si}", s, 6.0, (1.0, 0.7, 0.4) if si % 2 == 0 else (0.5, 0.8, 1.0), 0.02)
        lp.parent = root
    sp.finish("Sparks").parent = root
    save("mega_orbital_shipyard.png", out_dir)


# ----------------------------------------------------------------------------- 3. Hyper relay

def bake_hyper_relay(out_dir=OUT_DIR):
    K.reset_scene(ortho_scale=4.4, tilt_deg=60.0, glow=0.75, streaks=0.0)
    K.three_point(rim=(0.75, 0.45, 1.0), fill=(0.35, 0.6, 1.0))
    p = pal()
    axis = Vector((0.62, -0.62, 0.48)).normalized()
    G = Matrix.Translation((-0.25, 0.25, -0.12)) @ aim(axis) @ mtx(rot=(0, 0, math.radians(12)))
    root = rig()
    root.matrix_world = G
    mb = MB(seed=21)
    # main accelerator ring with armour segments over a glowing conduit
    mb.ring(1.02, 1.28, 0.3, 128, mat=p["dark"])
    mb.ring(0.96, 1.02, 0.2, 128, mat=p["gold"])
    mb.torus(0.97, 0.022, 128, 8, mat=p["cyan"], m=mtx((0, 0, 0.11)))
    mb.torus(1.31, 0.035, 128, 8, mat=p["violet"])
    for k in range(24):
        a0 = TAU * k / 24 + 0.02
        mb.ring(1.26, 1.42, 0.36, 6, mat=p["steel"] if k % 3 else p["white"], arc=(a0, a0 + TAU / 24 - 0.05))
        a = a0 + TAU / 48
        mb.box((0.05, 0.08, 0.06), loc=(math.cos(a) * 1.44, math.sin(a) * 1.44, 0.15), rot=(0, 0, a), mat=p["gun"])
    # counter-rotating segmented rings fore and aft
    for z, R, n, ph in ((0.42, 1.16, 6, 0.2), (-0.38, 1.2, 8, 0.0)):
        for k in range(n):
            a0 = TAU * k / n + ph
            mb.ring(R - 0.08, R + 0.06, 0.08, 10, mat=p["gun"], arc=(a0, a0 + TAU / n * 0.72), m=mtx((0, 0, z)))
            mb.torus(R + 0.065, 0.012, 10, 6, mat=p["violet"], arc=(a0, a0 + TAU / n * 0.72), m=mtx((0, 0, z)))
    # three focusing prongs converging forward (+Z)
    for k in range(3):
        a = TAU * k / 3 + math.pi / 2
        d = Vector((math.cos(a), math.sin(a), 0))
        pts = [d * 1.3 + Vector((0, 0, 0.1)), d * 1.2 + Vector((0, 0, 0.7)), d * 0.86 + Vector((0, 0, 1.25)),
               d * 0.5 + Vector((0, 0, 1.62))]
        widths = [0.3, 0.24, 0.17, 0.1]
        for i in range(3):
            mb.beam(pts[i], pts[i + 1], widths[i], widths[i] * 0.6, mat=p["white"] if i == 1 else p["steel"])
            mb.beam(pts[i] - d * widths[i] * 0.35, pts[i + 1] - d * widths[i + 1] * 0.35, 0.03, mat=p["cyan"])
            mid = (pts[i] + pts[i + 1]) / 2
            for j in range(3):  # antenna array
                base = mid + d * widths[i] * 0.3 + (pts[i + 1] - pts[i]) * (j - 1) * 0.25
                tip = base + d * (0.14 + 0.05 * j)
                mb.beam(base, tip, 0.012, mat=p["steel"], round_=True)
                mb.sphere(0.014, loc=tip, mat=p["red"] if j == 1 else p["white_l"], segs=6, rings=3)
        mb.box((0.14, 0.14, 0.14), loc=pts[-1], mat=p["gold"])
        mb.sphere(0.05, loc=pts[-1] - d * 0.08, mat=p["cyan"])
    # aft hub + spokes + conduit core
    mb.lathe([(0.0, -1.05), (0.12, -1.0), (0.3, -0.75), (0.42, -0.42), (0.4, -0.25), (0.0, -0.25)], 12, mat=p["gun"], cap=False)
    mb.torus(0.43, 0.03, 48, 6, mat=p["cyan"], m=mtx((0, 0, -0.42)))
    for k in range(6):
        a = TAU * k / 6
        K.truss(mb, (math.cos(a) * 0.4, math.sin(a) * 0.4, -0.4), (math.cos(a) * 1.0, math.sin(a) * 1.0, -0.12), 0.08, 6, p["steel"])
    mb.finish("Relay", bevel=0.006).parent = root
    # wormhole aperture + light spear along the axis
    ap = K.vortex("Aperture", [(0.0, (0.85, 0.95, 1.0)), (0.3, (0.25, 0.75, 1.0)), (0.62, (0.6, 0.25, 1.0)),
                               (1.0, (0.35, 0.05, 0.6))], strength=9.0, twist=5.0, hole=0.0, streak=3.5)
    for i, (z, sc) in enumerate(((0.0, 1.0), (0.12, 0.8), (-0.1, 0.9))):
        bpy.ops.mesh.primitive_circle_add(vertices=96, radius=1.0, fill_type='NGON', location=(0, 0, z))
        disc = bpy.context.active_object
        disc.scale = (sc * 0.98, sc * 0.98, 1)
        disc.data.materials.append(ap)
        disc.parent = root
        K.set_ray_glow_only(disc)
    spear_core = K.emit("SpearCore", (0.8, 0.95, 1.0), 40.0)
    K.tube("Spear", [(0, 0, 0.0), (0, 0, 1.0), (0, 0, 1.95)], 0.02, spear_core).parent = root
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.16, radius2=0.0, depth=1.95, location=(0, 0, 0.98))
    cone = bpy.context.active_object
    cone.data.materials.append(K.glow_soft("SpearHalo", (0.55, 0.5, 1.0), 2.5, 2.0))
    cone.parent = root
    K.set_ray_glow_only(cone)
    card("ApertureGlow", G @ Vector((0, 0, 0)), 3.4, (0.55, 0.3, 1.0), 1.4, 2.2)
    card("FocusGlow", G @ Vector((0, 0, 1.62)), 0.9, (0.6, 0.85, 1.0), 5.0, 2.5)
    save("mega_hyper_relay.png", out_dir)


# ----------------------------------------------------------------------------- 4. Citadel fortress

def _turret(mb, p, pos, yaw, scale=1.0, pitch=0.25):
    s = scale
    M = Matrix.Translation(pos) @ Euler((0, 0, yaw)).to_matrix().to_4x4()
    mb.cyl(0.1 * s, 0.05 * s, 8, m=M @ mtx((0, 0, 0.025 * s)), mat=p["gun"])
    mb.box((0.2 * s, 0.16 * s, 0.08 * s), m=M @ mtx((0, 0, 0.09 * s)), mat=p["white"])
    for side in (-0.045, 0.045):
        B = M @ mtx((0.08 * s, side * s, 0.1 * s), (0, math.pi / 2 - pitch, 0))
        mb.cyl(0.018 * s, 0.32 * s, 8, m=B @ mtx((0, 0, 0.12 * s)), mat=p["dark"])
    mb.sphere(0.012 * s, loc=M @ Vector((-0.06 * s, 0, 0.14 * s)), mat=p["red"], segs=6, rings=3)


def bake_citadel_fortress(out_dir=OUT_DIR):
    K.reset_scene(ortho_scale=4.3, tilt_deg=56.0, glow=0.6)
    K.three_point(rim=(0.25, 0.85, 1.0))
    p = pal()
    root = rig(rot=(0, 0, math.radians(22.5)))
    mb = MB(seed=31)
    oct8 = 8
    # central stepped citadel (octagonal lathe), flat command deck on top, reactor keel below
    core = [(0.0, -1.05), (0.18, -1.0), (0.55, -0.72), (0.98, -0.36), (1.08, -0.12), (1.06, 0.04), (0.86, 0.1),
            (0.8, 0.36), (0.62, 0.42), (0.58, 0.64), (0.4, 0.7), (0.38, 0.84), (0.0, 0.86)]
    mb.lathe(core, oct8, mat=p["gun"], m=mtx(rot=(0, 0, math.pi / 8)))
    # armour plates over each tier face (white facings)
    for k in range(oct8):
        a = TAU * k / oct8
        for r, z, w, h, tilt in ((0.9, 0.22, 0.6, 0.2, 0.2), (0.64, 0.53, 0.42, 0.16, 0.18), (1.02, -0.22, 0.75, 0.16, 0.6)):
            mb.box((0.04, w, h), loc=(math.cos(a) * r, math.sin(a) * r, z), rot=(0, -tilt, a), mat=p["white"])
        # hangar bays on the lower tier
        if k % 2 == 0:
            mb.box((0.05, 0.34, 0.1), loc=(math.cos(a) * 1.05, math.sin(a) * 1.05, -0.04), rot=(0, 0, a), mat=p["dark"])
            mb.box((0.02, 0.3, 0.02), loc=(math.cos(a) * 1.075, math.sin(a) * 1.075, -0.08), rot=(0, 0, a), mat=p["amber"])
            mb.box((0.02, 0.3, 0.012), loc=(math.cos(a) * 1.075, math.sin(a) * 1.075, 0.0), rot=(0, 0, a), mat=p["amber_lo"])
    # window bands
    mb.torus(0.83, 0.012, 8, 4, mat=p["cyan_lo"], m=mtx((0, 0, 0.3), (0, 0, math.pi / 8)))
    mb.torus(0.6, 0.01, 8, 4, mat=p["cyan_lo"], m=mtx((0, 0, 0.6), (0, 0, math.pi / 8)))
    # command deck: low bridge block + sensor arrays (no domes / spires)
    mb.box((0.42, 0.3, 0.1), loc=(0, 0, 0.9), mat=p["steel"])
    mb.box((0.04, 0.26, 0.03), loc=(0.21, 0, 0.92), mat=p["cyan"])
    for x, y in ((-0.16, -0.18), (-0.16, 0.18), (0.1, -0.2)):
        mb.box((0.06, 0.06, 0.08), loc=(x, y, 0.97), mat=p["gun"])
        mb.cyl(0.07, 0.015, 12, loc=(x, y, 1.03), rot=(0.4, 0, 0), mat=p["steel"])
    # outer bastion rampart ring + bridges
    ring_prof = [(1.42, -0.16), (1.86, -0.1), (1.92, 0.04), (1.8, 0.13), (1.42, 0.13)]
    mb.lathe(ring_prof, oct8, mat=p["gun"], m=mtx(rot=(0, 0, math.pi / 8)), cap=True)
    mb.torus(1.9, 0.012, 8, 4, mat=p["cyan_lo"], m=mtx((0, 0, 0.02), (0, 0, math.pi / 8)))
    for k in range(4):
        a = TAU * k / 4 + math.pi / 4
        c, s = math.cos(a), math.sin(a)
        mb.box((0.42, 0.26, 0.12), loc=(c * 1.24, s * 1.24, 0.02), rot=(0, 0, a), mat=p["steel"])
        mb.box((0.36, 0.04, 0.02), loc=(c * 1.24, s * 1.24, 0.09), rot=(0, 0, a), mat=p["cyan"])
    # gun batteries
    for k in range(8):
        a = TAU * k / 8 + math.pi / 8
        _turret(mb, p, (math.cos(a) * 1.66, math.sin(a) * 1.66, 0.13), a, 1.15)
        _turret(mb, p, (math.cos(a + math.pi / 8) * 0.84, math.sin(a + math.pi / 8) * 0.84, 0.1), a + math.pi / 8, 0.8)
    for k in range(4):
        a = TAU * k / 4
        _turret(mb, p, (math.cos(a) * 0.5, math.sin(a) * 0.5, 0.7), a, 1.0, pitch=0.45)
    # shield emitters: forked prongs on the rampart, glowing tips
    tips = []
    for k in range(4):
        a = TAU * k / 4
        base = Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, 0.12))
        for side in (-0.07, 0.07):
            off = Vector((-math.sin(a), math.cos(a), 0)) * side
            tip = base + off * 1.6 + Vector((math.cos(a) * 0.12, math.sin(a) * 0.12, 0.34))
            mb.beam(base + off, tip, 0.04, mat=p["white"])
            mb.sphere(0.03, loc=tip, mat=p["cyan"], segs=10, rings=6)
            tips.append(tip)
    # running lights along rampart
    lights_dots(mb, [(math.cos(a) * 1.9, math.sin(a) * 1.9, 0.1) for a in [TAU * k / 32 for k in range(32)]],
                p["red"], 0.012)
    # reactor glow under the keel
    mb.sphere(0.07, loc=(0, 0, -1.04), mat=p["cyan"], segs=12, rings=6)
    mb.finish("Citadel", bevel=0.008).parent = root
    R = Euler((0, 0, math.radians(22.5))).to_matrix()
    for i, t in enumerate(tips[::2]):
        card(f"ShieldTip{i}", R @ t, 0.5, (0.3, 0.8, 1.0), 4.0, 2.5)
    card("Reactor", (0, 0, -1.04), 0.8, (0.3, 0.8, 1.0), 4.0, 2.4)
    save("mega_citadel_fortress.png", out_dir)


# ----------------------------------------------------------------------------- 5. Void rift

def bake_void_rift(out_dir=OUT_DIR):
    K.reset_scene(ortho_scale=4.4, tilt_deg=58.0, glow=0.8)
    K.three_point(rim=(0.8, 0.3, 1.0), fill=(0.4, 0.5, 1.0))
    p = pal()
    tilt = Euler((math.radians(-24), 0, 0))
    G = tilt.to_matrix().to_4x4()
    root = rig(rot=tilt)
    stops = [(0.0, (1.0, 0.9, 1.0)), (0.2, (1.0, 0.35, 0.85)), (0.45, (0.62, 0.15, 1.0)), (0.75, (0.25, 0.08, 0.7)),
             (1.0, (0.05, 0.02, 0.2))]
    for i, (z, sc, tw, st, seed) in enumerate(((0.0, 1.35, 6.0, 7.0, 0.0), (0.05, 1.05, 7.5, 6.0, 3.0),
                                                (-0.05, 1.7, 4.0, 2.2, 7.0))):
        bpy.ops.mesh.primitive_circle_add(vertices=128, radius=1.0, fill_type='NGON', location=(0, 0, z))
        disc = bpy.context.active_object
        disc.scale = (sc, sc, 1)
        disc.data.materials.append(K.vortex(f"Rift{i}", stops, strength=st, twist=tw, hole=0.14, streak=3.0, seed=seed))
        disc.parent = root
        K.set_ray_glow_only(disc)
    hole = K.shell("Abyss", 0.2, K.emit("AbyssBlack", (0.0, 0.0, 0.0), 0.0), segs=48, glow_only=False)
    hole.scale = (1, 1, 0.55)
    hole.parent = root
    K.shell("AbyssRim", 0.235, K.glow_soft("AbyssRimM", (1.0, 0.4, 0.95), 6.0, 3.0, rim=True), segs=48).parent = root
    card("RiftHaze", (0, 0, 0), 4.2, (0.5, 0.15, 0.9), 1.0, 2.0)
    # accretion sparks on spiral arms
    rng = random.Random(13)
    sp = MB(seed=2)
    spark_w = K.emit("RiftSpark", (1.0, 0.75, 1.0), 30.0)
    for arm in range(3):
        for i in range(70):
            t = i / 70
            r = 0.25 + t * 1.15
            a = arm * TAU / 3 + math.log(r + 0.05) * 5.0 + rng.uniform(-0.25, 0.25)
            sp.sphere(rng.uniform(0.004, 0.012) * (1.2 - t * 0.6),
                      loc=(math.cos(a) * r, math.sin(a) * r, rng.uniform(-0.03, 0.03)), mat=spark_w, segs=6, rings=3)
    sp.finish("Accretion").parent = root
    # gravitational lensing rings
    for i, r in enumerate((0.55, 0.9, 1.3)):
        K.tube(f"Lens{i}", [(math.cos(a) * r, math.sin(a) * r, 0.0) for a in [TAU * k / 48 for k in range(49)]],
               0.004, K.emit(f"LensM{i}", (0.75, 0.45, 1.0), 2.5 - i * 0.6), smooth=False).parent = root
    # containment station: segmented octagonal frame + 8 inward-raking pylons
    mb = MB(seed=17)
    for k in range(8):
        a0 = TAU * k / 8 + 0.06
        a1 = a0 + TAU / 8 - 0.12
        mb.lathe([(1.5, -0.1), (1.78, -0.07), (1.8, 0.07), (1.5, 0.1)], 4, mat=p["gun"], arc=(a0, a1), cap=True)
        mb.lathe([(1.48, -0.06), (1.52, -0.06), (1.52, 0.06), (1.48, 0.06)], 4, mat=p["cyan_lo"], arc=(a0, a1), cap=True)
        a = TAU * k / 8
        c, s = math.cos(a), math.sin(a)
        mb.box((0.2, 0.22, 0.24), loc=(c * 1.72, s * 1.72, 0), rot=(0, 0, a), mat=p["white"])
        base = Vector((c * 1.68, s * 1.68, 0.1))
        tip = Vector((c * 1.25, s * 1.25, 0.5 if k % 2 == 0 else -0.42))
        mb.beam(base, tip, 0.07, 0.05, mat=p["steel"])
        mb.beam(base + Vector((0, 0, 0.03)), tip, 0.02, mat=p["gold"])
        mb.cyl(0.04, 0.12, 8, m=Matrix.Translation(tip) @ aim(tip - base), mat=p["dark"])
        mb.sphere(0.035, loc=tip + (tip - base).normalized() * 0.07, mat=p["cyan"], segs=10, rings=6)
        # jagged energy tether pylon -> rift
        tip2 = tip + (tip - base).normalized() * 0.08
        end = Vector((c * 0.45, s * 0.45, 0.0))
        pts = [tip2.lerp(end, t) + Vector((rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05)))
               * (0 if t in (0, 1) else 1) for t in (0, 0.2, 0.4, 0.6, 0.8, 1)]
        K.tube(f"Tether{k}", pts, 0.006, K.emit(f"TetherM{k}", (0.6, 0.95, 1.0), 25.0), smooth=False).parent = root
        K.tube(f"TetherG{k}", pts, 0.035, K.glow_soft(f"TetherH{k}", (0.3, 0.7, 1.0), 1.8, 2.5), smooth=False).parent = root
        card(f"PylonTip{k}", G @ tip2, 0.32, (0.3, 0.8, 1.0), 5.0, 2.6)
    # debris being pulled in
    for i in range(9):
        r, a = rng.uniform(0.55, 1.25), rng.uniform(0, TAU)
        mb.box([rng.uniform(0.04, 0.1) for _ in range(3)], loc=(math.cos(a) * r, math.sin(a) * r, rng.uniform(-0.15, 0.2)),
               rot=[rng.uniform(0, TAU) for _ in range(3)], mat=p["dark"])
    mb.finish("Containment", bevel=0.006).parent = root
    save("mega_void_rift.png", out_dir)


# ----------------------------------------------------------------------------- 6. Mastery core

def bake_mastery_core(out_dir=OUT_DIR):
    K.reset_scene(ortho_scale=4.0, tilt_deg=56.0, glow=0.75)
    K.three_point(rim=(0.35, 0.85, 1.0), key=(1.0, 0.9, 0.75))
    p = pal()
    rng = random.Random(23)
    ring_cyan = K.circuit_metal("RingCyan", (0.62, 0.64, 0.68), (0.32, 0.34, 0.38), (0.15, 0.8, 1.0), 8.0, 7.0)
    ring_gold = K.circuit_metal("RingGold", (0.88, 0.62, 0.24), (0.5, 0.3, 0.1), (0.15, 0.8, 1.0), 8.0, 8.0, 0.4)
    crystal = K.glossy_panel("Crystal", (0.55, 0.9, 1.0), (0.85, 0.97, 1.0), metallic=0.0, rough=0.05,
                             emit_rgb=(0.2, 0.75, 1.0), emit_str=3.5)
    mb = MB(seed=41)
    # crystalline processor heart: main bipyramid + satellite shards
    def bipyramid(c, r, h, rot, mat, sides=6):
        M = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
        mb.cyl(r, h * 0.5, sides, m=M @ mtx((0, 0, h * 0.25)), r2=0.0, mat=mat)
        mb.cyl(r, h * 0.5, sides, m=M @ mtx((0, 0, -h * 0.25), (math.pi, 0, 0)), r2=0.0, mat=mat)
    bipyramid((0, 0, 0), 0.26, 1.05, (0.12, 0.08, 0), crystal)
    for k in range(6):
        a = TAU * k / 6 + 0.3
        bipyramid((math.cos(a) * 0.22, math.sin(a) * 0.22, rng.uniform(-0.15, 0.1)), 0.08, rng.uniform(0.35, 0.55),
                  (math.cos(a) * 0.5, math.sin(a) * 0.5, 0), crystal)
    # crystal cradle clamps
    for z, sgn in ((0.42, 1), (-0.42, -1)):
        mb.ring(0.12, 0.2, 0.06, 6, mat=p["gold"], m=mtx((0, 0, z)))
        for k in range(3):
            a = TAU * k / 3
            mb.beam((math.cos(a) * 0.17, math.sin(a) * 0.17, z), (math.cos(a) * 0.42, math.sin(a) * 0.42, z + sgn * 0.18),
                    0.035, mat=p["steel"])
    # nested gyroscope gimbals: machined bands, pivot axles, inner glow lines
    gimbals = [  # r_in, r_out, height, rotation, material
        (0.56, 0.66, 0.1, (math.radians(72), 0, math.radians(10)), ring_gold),
        (0.8, 0.92, 0.12, (math.radians(-20), math.radians(64), 0), ring_cyan),
        (1.06, 1.2, 0.13, (math.radians(30), math.radians(-28), math.radians(20)), ring_gold),
        (1.36, 1.56, 0.16, (math.radians(4), math.radians(6), 0), ring_cyan),
    ]
    for gi, (ri, ro, h, rot, mat) in enumerate(gimbals):
        M = mtx(rot=rot)
        mb.ring(ri, ro, h, 128, mat=mat, m=M)
        mb.ring(ri - 0.015, ri, h * 0.4, 128, mat=p["cyan"], m=M)
        mb.ring(ro, ro + 0.02, h * 1.2, 128, mat=p["dark"], m=M)
        for k in range(2):  # pivot axles to the next gimbal out
            a = math.pi * k
            d = M.to_3x3() @ Vector((math.cos(a), math.sin(a), 0))
            mb.cyl(0.04, 0.12, 12, m=Matrix.Translation(d * (ro + 0.05)) @ aim(d), mat=p["steel"])
            mb.sphere(0.022, loc=d * (ro + 0.12), mat=p["amber"], segs=8, rings=4)
        if gi == 3:  # outer gear teeth + node housings
            for k in range(72):
                a = TAU * k / 72
                mb.box((0.05, 0.035, h * 0.8), m=M @ mtx((math.cos(a) * (ro + 0.03), math.sin(a) * (ro + 0.03), 0), (0, 0, a)),
                       mat=p["steel"])
            for k in range(6):
                a = TAU * k / 6 + 0.26
                mb.box((0.16, 0.2, h * 1.6), m=M @ mtx((math.cos(a) * (ri + ro) / 2, math.sin(a) * (ri + ro) / 2, 0), (0, 0, a)),
                       mat=p["white"])
                mb.box((0.04, 0.12, 0.02), m=M @ mtx((math.cos(a) * (ri + ro) / 2, math.sin(a) * (ri + ro) / 2, h * 0.81), (0, 0, a)),
                       mat=p["cyan"])
    # floating data shards
    shard_mats = [K.emit("ShardCyan", (0.2, 0.85, 1.0), 10.0), K.emit("ShardGold", (1.0, 0.72, 0.2), 10.0),
                  K.emit("ShardJade", (0.2, 1.0, 0.6), 9.0)]
    for k in range(18):
        a = TAU * k / 18 + rng.uniform(-0.1, 0.1)
        r = rng.uniform(1.62, 1.85)
        c = Vector((math.cos(a) * r, math.sin(a) * r, rng.uniform(-0.35, 0.45)))
        M = Matrix.Translation(c) @ Euler([rng.uniform(0, TAU) for _ in range(3)]).to_matrix().to_4x4()
        size = rng.uniform(0.035, 0.06)
        mb.cyl(size, size * 2.6, 4, m=M @ mtx((0, 0, size * 1.3)), r2=0.0, mat=shard_mats[k % 3])
        mb.cyl(size, size * 2.6, 4, m=M @ mtx((0, 0, -size * 1.3), (math.pi, 0, 0)), r2=0.0, mat=shard_mats[k % 3])
    mb.finish("MasteryCore", bevel=0.004)
    K.add_point("HeartLight", (0, 0, 0), 60.0, (0.35, 0.85, 1.0), 0.2)
    card("HeartGlow", (0, 0, 0), 2.2, (0.25, 0.75, 1.0), 4.0, 2.6)
    card("HeartGlowWide", (0, 0, 0), 4.0, (0.9, 0.65, 0.25), 0.6, 2.0)
    save("mega_mastery_core.png", out_dir)


# ----------------------------------------------------------------------------- entry

BAKERS = {
    "dyson_swarm": bake_dyson_swarm,
    "orbital_shipyard": bake_orbital_shipyard,
    "hyper_relay": bake_hyper_relay,
    "citadel_fortress": bake_citadel_fortress,
    "void_rift": bake_void_rift,
    "mastery_core": bake_mastery_core,
}


def _cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out_dir = OUT_DIR
    if "--out" in argv:
        i = argv.index("--out")
        out_dir = os.path.abspath(argv[i + 1])
        argv = argv[:i] + argv[i + 2:]
    unknown = [a for a in argv if a not in BAKERS]
    if unknown:
        raise SystemExit(f"[mega] unknown ids {unknown}; valid: {list(BAKERS)}")
    return (argv or list(BAKERS)), out_dir


def main():
    ids, out_dir = _cli_args()
    print(f"[MEGA_BAKE] baking {ids} -> {out_dir}")
    for mega_id in ids:
        BAKERS[mega_id](out_dir)
    print(f"[MEGA_BAKE] done ({len(ids)} megastructures) -> {out_dir}")


if __name__ == "__main__":
    main()
