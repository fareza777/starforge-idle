"""
Hand-built Blender/Cycles enemy sprites for Starforge (8 hostiles, 12 sector bosses, 3 rival aces).
Every hostile has a signature silhouette, colour and one memorable gimmick.

Usage (from the repo root):
  blender --background --python blender/scripts/bake_enemies.py -- [names...] [--out DIR] [--samples N]
No names = bake everything. Output: public/assets/baked/enemies/<name>.png (1024px, transparent);
run scripts/compress_assets.py afterwards to convert to WebP.
Convention: top-down ortho, nose toward the bottom of the image (-Y), same camera as the legacy sprites.
"""
import math
import os
import sys
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from enemy_kit import Kit, chord, mat_hazard, mirror_pts, oct_sec, setup_scene  # noqa: E402
from enemy_greebles import (  # noqa: E402
    antenna, conduit, dome, engine, greeble_field, lights, missile_rack, palette, pipes, plate_field,
    turret, vents,
)

ENEMY_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "enemies"))


# ============================================================== regular hostiles

def build_drone(k):
    """Wasp drone: orange/black striped abdomen, hex compound-lens cluster, four spindly thruster legs."""
    P = palette("#2b2b31", "#e8731c", dark="#141418", glow="#ffb11f", glass="#ff8a1f", nav="#ffcf40", panel=1.4)
    haz = mat_hazard("Wasp", "#f08a1c", "#141418", scale=2.2)
    k.loft([(-0.75, oct_sec(0.22, 0.16, 0.12)), (-0.45, oct_sec(0.5, 0.34, 0.22)),
            (0.15, oct_sec(0.58, 0.38, 0.24)), (0.55, oct_sec(0.36, 0.26, 0.18))], mat=P["hull"])
    for i, (y, w) in enumerate(((0.75, 0.40), (1.12, 0.36), (1.46, 0.27))):
        k.loft([(y - 0.17, oct_sec(w * 0.8, w * 0.6, w * 0.4)), (y, oct_sec(w, w * 0.75, w * 0.5)),
                (y + 0.17, oct_sec(w * 0.75, w * 0.55, w * 0.4))], mat=haz if i != 1 else P["accent"])
    engine(k, P, 0, 1.6, 0.05, 0.13, 0.22, 0.5)
    # compound sensor cluster (hex-packed lenses, a camera array, not a face)
    k.sphere(0.36, (0, -0.85, 0.08), P["dark"], scale=(1.0, 0.85, 0.6))
    for i in range(7):
        a = math.radians(60 * i)
        x, y = (0, 0) if i == 6 else (0.15 * math.cos(a), 0.15 * math.sin(a))
        k.sphere(0.085 if i == 6 else 0.062, (x, -0.92 + y, 0.27), P["glass"], scale=(1, 1, 0.6), seg=14,
                 surf=False)
    for sx in (-1, 1):
        k.beam((sx * 0.2, -0.95, 0.0), (sx * 0.34, -1.35, 0.02), 0.05, P["dark"])
        k.beam((sx * 0.34, -1.35, 0.02), (sx * 0.22, -1.6, 0.02), 0.035, P["metal"])
        k.sphere(0.045, (sx * 0.22, -1.62, 0.02), P["glow"], seg=10, surf=False)
        for yb, ang, l1, l2 in ((-0.3, -35, 0.7, 0.55), (0.3, 28, 0.75, 0.6)):
            a = math.radians(ang)
            j = (sx * (0.45 + l1 * math.cos(a)), yb + l1 * math.sin(a), 0.22)
            e = (j[0] + sx * l2 * math.cos(a * 1.8), j[1] + l2 * math.sin(a * 1.8), 0.05)
            k.beam((sx * 0.4, yb, 0.1), j, 0.06, P["accent"])
            k.sphere(0.08, j, P["metal"], seg=12, surf=False)
            k.beam(j, e, 0.045, P["dark"])
            k.cyl(0.2, 0.12, e, mat=P["hull"], seg=20)
            k.torus(0.15, 0.03, (e[0], e[1], e[2] + 0.07), mat=P["glow"], seg=24, rseg=6)
            k.cyl(0.09, 0.14, (e[0], e[1], e[2] + 0.02), mat=P["dark"], seg=12, surf=False)
        antenna(k, P, sx * 0.12, -0.6, None, 0.25, (sx * 0.22, -0.3))
    plate_field(k, P, 0.05, 0.45, -0.5, 0.45, 2, 4, [P["accent"], P["hull"]], mirror=True, skip=0.25)
    vents(k, P, 0, 0.32, None, 0.3, 0.2, 4, glow=True)


def build_interceptor(k):
    """Needle: crimson dart with forward-swept glowing blade wings and one oversized engine."""
    P = palette("#a1121e", "#e2d9cf", dark="#141217", glow="#ff2b3a", glass="#ff5560", panel=1.2)
    k.loft([(-2.3, oct_sec(0.03, 0.03, 0.03)), (-1.6, oct_sec(0.16, 0.12, 0.09)), (-0.6, oct_sec(0.3, 0.24, 0.16)),
            (0.4, oct_sec(0.36, 0.28, 0.18)), (1.15, oct_sec(0.3, 0.24, 0.16)), (1.4, oct_sec(0.22, 0.18, 0.13))],
           mat=P["hull"])
    k.sphere(0.13, (0, -0.75, 0.2), P["glass"], scale=(1, 3.2, 0.9))
    k.box((0.05, 1.6, 0.03), (0, 0.15, 0.3), mat=P["accent"], bevel=0)
    for sx in (-1, 1):
        root = chord(sx * 0.28, -0.1, 1.05, 0.02, 0.14)
        tip = chord(sx * 1.85, -1.25, -0.85, -0.04, 0.04)
        k.wing(root, tip, P["hull"])
        k.bar((sx * 0.3, -0.12, 0.08), (sx * 1.85, -1.26, 0.0), 0.05, 0.04, P["glow"], 0)
        k.bar((sx * 0.5, 0.6, 0.07), (sx * 1.4, -0.45, 0.04), 0.07, 0.04, P["accent"], 0)
        k.wing(chord(sx * 0.15, -1.45, -1.05, 0.03, 0.05), chord(sx * 0.6, -1.45, -1.25, 0.0, 0.02), P["dark"])
        k.beam((sx * 1.7, -0.95, 0.0), (sx * 1.7, -1.75, 0.0), 0.035, P["dark"])
        k.sphere(0.04, (sx * 1.7, -1.77, 0.0), P["glow"], seg=8, surf=False)
        k.wing(chord(sx * 0.2, 0.85, 1.35, 0.12, 0.05), chord(sx * 0.62, 1.2, 1.5, 0.42, 0.02), P["dark"])
        engine(k, P, sx * 0.36, 1.1, -0.02, 0.1, 0.3, 0.4)
        lights(k, P, [(sx * 1.83, -1.2, 0.03)], 0.04)
    engine(k, P, 0, 1.2, 0.02, 0.24, 0.45, 1.0)
    vents(k, P, 0.0, 0.65, None, 0.24, 0.3, 5)
    greeble_field(k, P, 0.05, 0.3, -0.3, 0.9, 10, size=(0.04, 0.09))


def build_corvette(k):
    """Viper corvette: violet arrow hull with a spinal stinger lance and twin tail fins."""
    P = palette("#4b2a7a", "#b58cf0", dark="#16121f", glow="#d946ef", glass="#c084fc", panel=1.1)
    k.loft([(-1.7, oct_sec(0.12, 0.1, 0.08)), (-1.0, oct_sec(0.55, 0.3, 0.2)), (0.2, oct_sec(0.82, 0.38, 0.26)),
            (1.2, oct_sec(0.72, 0.34, 0.24)), (1.6, oct_sec(0.5, 0.26, 0.18))], mat=P["hull"])
    k.loft([(-0.9, oct_sec(0.18, 0.12, 0.02)), (-0.1, oct_sec(0.3, 0.22, 0.02)), (1.0, oct_sec(0.26, 0.18, 0.02))],
           loc=(0, 0, 0.36), mat=P["dark"])
    k.cyl_y(0.09, 2.3, (0, -2.0, 0.1), P["metal"], 16, r2=0.14)
    for i in range(5):
        k.torus(0.13, 0.025, (0, -2.6 + i * 0.32, 0.1), (90, 0, 0), P["glow"], 24, 6)
    k.sphere(0.07, (0, -3.15, 0.1), P["glow"], seg=12, surf=False)
    k.sphere(0.11, (0, -0.55, 0.52), P["glass"], scale=(1.6, 1.0, 0.6))
    for sx in (-1, 1):
        k.wing(chord(sx * 0.7, -0.4, 1.0, 0.0, 0.18), chord(sx * 1.75, 0.55, 1.35, -0.06, 0.06), P["hull2"])
        k.bar((sx * 0.75, -0.35, 0.1), (sx * 1.75, 0.56, 0.0), 0.06, 0.04, P["accent"], 0)
        k.wing(chord(sx * 0.3, 0.9, 1.6, 0.35, 0.08), chord(sx * 0.9, 1.4, 1.85, 0.75, 0.03), P["dark"])
        missile_rack(k, P, sx * 0.55, 0.25, 0.33, 2, 3, 0.12)
        engine(k, P, sx * 0.4, 1.45, 0.0, 0.17, 0.35, 0.6)
        lights(k, P, [(sx * 1.76, 0.95, 0.0)], 0.045)
    engine(k, P, 0, 1.5, 0.12, 0.2, 0.35, 0.7)
    turret(k, P, 0, 0.55, None, 0.2, 2, 0.45)
    plate_field(k, P, 0.1, 0.7, -0.9, 1.3, 3, 6, [P["hull"], P["hull2"], P["accent"]], skip=0.3)
    greeble_field(k, P, 0.1, 0.75, -0.9, 1.3, 18)


def build_gunship(k):
    """Porcupine gunship: squat ochre armour brick bristling with five barbettes."""
    P = palette("#a8741a", "#2c2f36", dark="#17181c", glow="#ff8a1e", glass="#ffb347", hull2="#5a5f66", panel=1.2)
    haz = mat_hazard("Haz", "#f2b01e", "#18181c", 7.0)
    k.loft([(-1.55, oct_sec(0.75, 0.3, 0.26, top=0.7)), (-1.1, oct_sec(1.05, 0.44, 0.3, top=0.72)),
            (1.0, oct_sec(1.1, 0.46, 0.32, top=0.74)), (1.55, oct_sec(0.85, 0.36, 0.28, top=0.7))], mat=P["hull"])
    for sx in (-1, 1):
        k.box((0.32, 2.7, 0.5), (sx * 1.18, -0.05, -0.02), mat=P["hull2"], taper=(0.7, 0.96), bevel=0.04)
        k.box((0.36, 0.5, 0.52), (sx * 1.2, -1.2, 0.0), mat=haz, taper=(0.6, 0.9), bevel=0.03)
        engine(k, P, sx * 0.62, 1.5, 0.0, 0.2, 0.35, 0.6)
        engine(k, P, sx * 1.18, 1.3, 0.0, 0.14, 0.3, 0.45)
        turret(k, P, sx * 0.55, -0.85, None, 0.24, 2, 0.6)
        turret(k, P, sx * 0.62, 0.55, None, 0.22, 2, 0.5, yaw=sx * 30)
        lights(k, P, [(sx * 1.3, -1.35, 0.3)], 0.045)
        vents(k, P, sx * 1.18, 0.4, None, 0.22, 0.6, 6)
    turret(k, P, 0, -0.1, None, 0.34, 3, 0.85, heavy=True)
    k.box((0.7, 0.3, 0.2), (0, -1.6, -0.05), mat=P["dark"], bevel=0.03)
    for sx in (-0.15, 0.15):
        k.beam((sx, -1.65, -0.05), (sx, -2.15, -0.05), 0.05, P["dark"])
        k.sphere(0.05, (sx, -2.16, -0.05), P["glow"], seg=8, surf=False)
    k.box((0.55, 0.45, 0.2), (0, 1.0, 0.46), mat=P["hull2"], taper=(0.8, 0.8))
    k.box((0.42, 0.05, 0.05), (0, 0.77, 0.52), mat=P["glass"], bevel=0)
    plate_field(k, P, 0.15, 1.0, -1.4, 1.5, 3, 7, [P["hull"], P["hull"], P["hull2"]], skip=0.35)
    greeble_field(k, P, 0.1, 1.0, -1.3, 1.4, 22)


def build_sentinel(k):
    """Shield picket: tri-pylon cyan emitter station with glowing shield arcs between the pylons."""
    P = palette("#2d4a52", "#7fd8e6", dark="#121a1f", glow="#22e5ff", glass="#5ef1ff", hull2="#3c5b63", panel=1.3)
    k.prism([(0.95 * math.cos(math.radians(a)), 0.95 * math.sin(math.radians(a))) for a in range(30, 390, 60)],
            0.5, (0, 0, 0), mat=P["hull"], bevel=0.05, top_scale=0.8)
    k.prism([(0.6 * math.cos(math.radians(a)), 0.6 * math.sin(math.radians(a))) for a in range(0, 360, 60)],
            0.3, (0, 0, 0.35), mat=P["dark"], bevel=0.03, top_scale=0.85)
    dome(k, P, 0, 0, 0.5, 0.3)
    k.torus(0.42, 0.03, (0, 0, 0.52), mat=P["glow"], seg=48, rseg=6)
    for i, a in enumerate((270, 30, 150)):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        k.bar((ca * 0.8, sa * 0.8, 0.1), (ca * 1.65, sa * 1.65, 0.1), 0.26, 0.22, P["hull2"], 0.03)
        k.cyl(0.3, 0.32, (ca * 1.85, sa * 1.85, 0.1), mat=P["hull"], seg=6, bevel=0.03)
        k.cyl(0.2, 0.2, (ca * 1.85, sa * 1.85, 0.3), mat=P["metal"], seg=16)
        k.sphere(0.16, (ca * 1.85, sa * 1.85, 0.42), P["glass"], seg=18, surf=False)
        k.torus(0.26, 0.025, (ca * 1.85, sa * 1.85, 0.3), mat=P["glow"], seg=32, rseg=6)
        k.torus(1.85, 0.035, (0, 0, 0.32), mat=P["glow_soft"], seg=40, rseg=6, arc=78, a0=a + 21)
        conduit(k, P, (ca * 0.85, sa * 0.85, 0.22), (ca * 1.6, sa * 1.6, 0.22), 0.05)
        if i == 0:
            turret(k, P, 0, -1.25, 0.22, 0.17, 2, 0.4)
    for a in (90, 210, 330):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        vents(k, P, ca * 0.75, sa * 0.75, 0.27, 0.25, 0.18, 4, yaw=a + 90, glow=True)
        antenna(k, P, ca * 0.88, sa * 0.88, 0.25, 0.35)
    engine(k, P, 0, 0.82, -0.05, 0.14, 0.25, 0.45)


def build_destroyer(k):
    """Split-prow destroyer: obsidian twin-bow hull cradling a charged crimson railgun."""
    P = palette("#1f1d24", "#b3122b", dark="#0f0e12", glow="#ff2240", glass="#ff4458", hull2="#2c2a33", panel=1.0)
    k.loft([(-0.6, oct_sec(0.55, 0.32, 0.24)), (0.4, oct_sec(0.95, 0.42, 0.3)), (1.7, oct_sec(0.9, 0.4, 0.3)),
            (2.2, oct_sec(0.6, 0.3, 0.22))], mat=P["hull"])
    for sx in (-1, 1):
        k.loft([(-2.4, oct_sec(0.05, 0.08, 0.06)), (-1.6, oct_sec(0.24, 0.24, 0.18)),
                (-0.4, oct_sec(0.36, 0.32, 0.24)), (0.6, oct_sec(0.4, 0.34, 0.26))], loc=(sx * 0.55, 0, 0),
               mat=P["hull2"])
        k.bar((sx * 0.62, -2.2, 0.22), (sx * 0.72, -0.3, 0.3), 0.07, 0.05, P["accent"], 0)
        k.wing(chord(sx * 0.85, 0.2, 1.7, 0.0, 0.2), chord(sx * 2.0, 1.2, 1.95, -0.08, 0.06), P["hull"])
        k.bar((sx * 0.9, 0.25, 0.1), (sx * 2.0, 1.22, 0.0), 0.08, 0.04, P["accent"], 0)
        turret(k, P, sx * 0.5, 0.25, None, 0.24, 2, 0.6)
        for ey in (0.0, 0.5):
            engine(k, P, sx * (0.3 + ey), 2.15, 0.0, 0.18, 0.35, 0.65)
        lights(k, P, [(sx * 2.0, 1.6, 0.0)], 0.05)
        vents(k, P, sx * 0.7, 1.55, None, 0.3, 0.4, 5, glow=True)
    k.cyl_y(0.1, 2.4, (0, -1.15, 0.05), P["metal"], 16, r2=0.16)
    for i in range(7):
        k.torus(0.16, 0.03, (0, -2.2 + i * 0.28, 0.05), (90, 0, 0), P["glow"], 24, 6)
    k.sphere(0.12, (0, -2.4, 0.05), P["glow"], seg=14, surf=False)
    k.box((0.6, 0.8, 0.35), (0, 1.25, 0.5), mat=P["hull2"], taper=(0.75, 0.8), bevel=0.03)
    k.box((0.48, 0.05, 0.06), (0, 0.86, 0.62), mat=P["glass"], bevel=0)
    antenna(k, P, 0.15, 1.45, None, 0.4)
    plate_field(k, P, 0.1, 0.95, -0.4, 2.0, 3, 7, [P["hull"], P["hull2"]], skip=0.3)
    greeble_field(k, P, 0.1, 0.95, -0.3, 2.0, 24)


def build_frigate(k):
    """Missile barge: toxic-green spine frigate with a ladder of open missile pods."""
    P = palette("#2f3a2a", "#8bd415", dark="#121611", glow="#9cff2e", glass="#b8ff5a", hull2="#465238", panel=1.2)
    k.loft([(-2.3, oct_sec(0.2, 0.14, 0.1)), (-1.7, oct_sec(0.5, 0.32, 0.22)), (-1.0, oct_sec(0.55, 0.34, 0.24)),
            (-0.7, oct_sec(0.3, 0.2, 0.16))], mat=P["hull"])
    k.box((0.36, 3.6, 0.28), (0, 0.6, 0), mat=P["dark"], bevel=0.03)
    k.loft([(1.7, oct_sec(0.4, 0.26, 0.2)), (2.0, oct_sec(0.85, 0.4, 0.3)), (2.6, oct_sec(0.85, 0.4, 0.3)),
            (2.85, oct_sec(0.6, 0.3, 0.24))], mat=P["hull"])
    k.sphere(0.12, (0, -1.85, 0.3), P["glass"], scale=(1.8, 1.0, 0.6))
    for sx in (-1, 1):
        for i in range(4):
            y = -0.4 + i * 0.6
            k.bar((sx * 0.15, y, 0.02), (sx * 0.5, y, 0.02), 0.1, 0.1, P["metal"], 0.01)
            k.box((0.5, 0.48, 0.3), (sx * 0.78, y, 0.0), mat=P["hull2"] if i % 2 else P["hull"], bevel=0.03,
                  taper=(0.85, 0.9))
            missile_rack(k, P, sx * 0.78, y, 0.17, 3, 3, 0.12)
        k.wing(chord(sx * 0.5, -1.9, -1.1, 0.0, 0.1), chord(sx * 1.05, -1.5, -1.2, -0.03, 0.04), P["hull2"])
        engine(k, P, sx * 0.45, 2.8, 0.0, 0.2, 0.35, 0.7)
        lights(k, P, [(sx * 1.05, -1.35, 0.0), (sx * 0.85, 2.3, 0.3)], 0.045)
    engine(k, P, 0, 2.85, 0.05, 0.24, 0.4, 0.85)
    conduit(k, P, (0, -0.5, 0.15), (0, 1.7, 0.15), 0.06)
    turret(k, P, 0, -1.35, None, 0.18, 2, 0.45)
    pipes(k, P, [(0.12, 1.75, 0.3), (0.3, 2.05, 0.42), (0.3, 2.5, 0.42)])
    plate_field(k, P, 0.1, 0.85, 1.9, 2.75, 2, 3, [P["hull"], P["hull2"]], skip=0.2)
    greeble_field(k, P, 0.05, 0.5, -2.0, -0.8, 8)
    greeble_field(k, P, 0.1, 0.8, 1.9, 2.7, 10)


def build_cruiser(k):
    """Hammerhead cruiser: deep-purple layered capital hull, bronze trim, twin triple turrets."""
    P = palette("#3a1d4f", "#c08a3e", dark="#140d1a", glow="#f472b6", glass="#f0abfc", hull2="#4c2a63", panel=0.9)
    k.loft([(-1.6, oct_sec(0.7, 0.36, 0.28)), (-0.6, oct_sec(0.95, 0.46, 0.34)), (1.6, oct_sec(1.05, 0.48, 0.34)),
            (2.5, oct_sec(0.75, 0.36, 0.28))], mat=P["hull"])
    k.prism(mirror_pts([(0.45, -1.4), (2.0, -1.9), (2.15, -2.35), (0.6, -2.45)]), 0.42, (0, 0, 0.05),
            mat=P["hull2"], bevel=0.04, top_scale=0.92)
    k.loft([(-0.9, oct_sec(0.4, 0.3, 0.02)), (0.6, oct_sec(0.62, 0.42, 0.02)), (1.9, oct_sec(0.5, 0.34, 0.02))],
           loc=(0, 0, 0.42), mat=P["hull2"])
    k.box((0.7, 0.75, 0.3), (0, 1.35, 0.95), mat=P["dark"], taper=(0.8, 0.8))
    k.box((0.55, 0.05, 0.06), (0, 0.98, 1.05), mat=P["glass"], bevel=0)
    turret(k, P, 0, -0.95, None, 0.36, 3, 0.8, heavy=True)
    turret(k, P, 0, 0.1, None, 0.34, 3, 0.75, heavy=True)
    for sx in (-1, 1):
        k.bar((sx * 0.5, -2.4, 0.3), (sx * 2.05, -2.0, 0.26), 0.07, 0.05, P["accent"], 0)
        k.sphere(0.13, (sx * 1.55, -2.35, 0.1), P["glow"], seg=14, surf=False)
        turret(k, P, sx * 1.6, -1.95, None, 0.2, 2, 0.45)
        turret(k, P, sx * 0.78, 1.0, None, 0.2, 2, 0.45, yaw=sx * 60)
        k.wing(chord(sx * 0.95, 0.6, 2.1, 0.0, 0.2), chord(sx * 1.75, 1.3, 2.3, -0.05, 0.08), P["hull"])
        for i, ex in enumerate((0.3, 0.75, 1.25)):
            engine(k, P, sx * ex, 2.45 - i * 0.1, 0.0, 0.2, 0.4, 0.75)
        lights(k, P, [(sx * 2.12, -2.2, 0.28), (sx * 1.75, 2.2, 0.0)], 0.05)
        vents(k, P, sx * 0.85, -0.2, None, 0.3, 0.6, 6, glow=True)
    antenna(k, P, 0.2, 1.5, None, 0.5)
    antenna(k, P, -0.25, 1.55, None, 0.35)
    plate_field(k, P, 0.15, 1.05, -1.5, 2.4, 4, 9, [P["hull"], P["hull2"], P["hull"]], skip=0.3)
    greeble_field(k, P, 0.1, 1.05, -1.4, 2.4, 36)


# ============================================================== registry / CLI

def _registry():
    from enemy_bosses import BOSSES
    from enemy_rivals import RIVALS
    reg = {
        "enemy_drone": (build_drone, 0.50),
        "enemy_interceptor": (build_interceptor, 0.60),
        "enemy_corvette": (build_corvette, 0.62),
        "enemy_gunship": (build_gunship, 0.64),
        "enemy_sentinel": (build_sentinel, 0.58),
        "enemy_destroyer": (build_destroyer, 0.70),
        "enemy_frigate": (build_frigate, 0.70),
        "enemy_cruiser": (build_cruiser, 0.76),
    }
    reg.update(BOSSES)
    reg.update(RIVALS)
    return reg


def bake_enemy(name, out_dir=ENEMY_DIR, samples=48):
    fn, frac = _registry()[name]
    t0 = time.time()
    setup_scene(samples)
    k = Kit(seed=sum(map(ord, name)))
    fn(k)
    k.finish(frac, os.path.join(out_dir, name + ".png"))
    print(f"[ENEMY_BAKE] {name} done in {time.time() - t0:.1f}s")


def bake_all_enemies(names=None, out_dir=ENEMY_DIR, samples=48):
    names = names or list(_registry().keys())
    for n in names:
        bake_enemy(n, out_dir, samples)


def _cli():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out_dir, samples, names = ENEMY_DIR, 48, []
    it = iter(argv)
    for a in it:
        if a == "--out":
            out_dir = os.path.abspath(next(it))
        elif a == "--samples":
            samples = int(next(it))
        else:
            names.append(a)
    unknown = [n for n in names if n not in _registry()]
    if unknown:
        raise SystemExit(f"Unknown enemy names: {unknown}")
    bake_all_enemies(names or None, out_dir, samples)


if __name__ == "__main__":
    _cli()
