"""
Sector boss builders, part 2 (void carrier .. omega emperor). Registered via enemy_bosses.BOSSES.
"""
import math

from enemy_kit import mat_accretion, mat_crystal, mat_hazard, mat_paint, mat_void, mirror_pts, oct_sec
from enemy_greebles import (
    antenna, conduit, crystal, dome, engine, greeble_field, hangar, lights, missile_rack, palette, plate_field,
    radiator, turret, vents,
)


def _hexpts(r, a0=30):
    return [(r * math.cos(math.radians(a0 + 60 * i)), r * math.sin(math.radians(a0 + 60 * i))) for i in range(6)]


def build_void_carrier(k):
    """Supercarrier: twin lit flight decks with parked fighters, hangar mouths, offset command island."""
    P = palette("#2b2040", "#7d5cab", dark="#110c1b", glow="#b44dff", glass="#d6a8ff", hull2="#3a2c55",
                panel=1.0)
    deck = mat_paint("Deck", "#2d2c35", panel=2.6, wear=0.4, grime=1.3)
    k.prism(mirror_pts([(0.6, -2.7), (1.95, -2.05), (2.15, 1.8), (1.5, 2.7)]), 0.45, (0, 0, 0), mat=P["hull"],
            bevel=0.04, top_scale=0.96)
    k.loft([(-2.5, oct_sec(0.25, 0.2, 0.02)), (-1.6, oct_sec(0.48, 0.38, 0.02)), (2.3, oct_sec(0.5, 0.4, 0.02))],
           loc=(0, 0, 0.22), mat=P["hull2"])
    for sx in (-1, 1):
        x = sx * 1.25
        k.box((1.0, 4.1, 0.08), (x, -0.1, 0.27), mat=deck, bevel=0.01)
        for i in range(11):
            k.box((0.05, 0.16, 0.02), (x, -1.75 + i * 0.32, 0.32), mat=P["glow"], bevel=0)
        lights(k, P, [(x + e * 0.47, -1.9 + i * 0.4, 0.32) for e in (-1, 1) for i in range(10)], 0.025, P["nav"])
        hangar(k, P, x, -2.25, 0.27, 0.78, 0.42)
        for y in (-0.2, 1.3):
            k.box((0.5, 0.5, 0.012), (x, y, 0.315), mat=P["accent"], bevel=0)
            k.box((0.44, 0.44, 0.014), (x, y, 0.317), mat=deck, bevel=0)
        for y in (0.45, 0.95, 1.75):
            k.prism([(x, y - 0.2), (x + 0.15, y + 0.12), (x, y + 0.05), (x - 0.15, y + 0.12)], 0.06,
                    (0, 0, 0.35), mat=P["accent"], bevel=0.005, surf=False)
            k.sphere(0.03, (x, y + 0.12, 0.36), P["glow"], seg=6, surf=False)
        k.box((0.3, 3.6, 0.3), (sx * 1.92, 0.0, 0.05), mat=P["hull2"], taper=(0.6, 0.98))
        for ex in (0.45, 1.25):
            engine(k, P, sx * ex, 2.55, 0.0, 0.26, 0.45, 0.85)
        turret(k, P, sx * 2.0, -1.65, None, 0.16, 2, 0.35, yaw=sx * 30)
        turret(k, P, sx * 1.95, -0.6, 0.2, 0.15, 2, 0.32, yaw=sx * 70)
        vents(k, P, sx * 0.3, 1.6, None, 0.25, 0.5, 5, glow=True)
    # offset command island (starboard)
    k.box((0.42, 1.1, 0.55), (1.82, 0.7, 0.55), mat=P["hull2"], taper=(0.85, 0.9))
    k.box((0.32, 0.6, 0.3), (1.82, 0.85, 0.95), mat=P["dark"], taper=(0.8, 0.85))
    k.box((0.3, 0.04, 0.05), (1.82, 0.54, 1.05), mat=P["glass"], bevel=0)
    k.cyl(0.24, 0.04, (1.8, 0.35, 1.12), (25, 0, 0), P["metal"], 24)
    antenna(k, P, 1.86, 1.05, 1.1, 0.45)
    antenna(k, P, 1.76, 1.15, 1.1, 0.3)
    k.sphere(0.32, (0, 0.5, 0.62), P["glow"], seg=24, surf=False)
    k.torus(0.42, 0.05, (0, 0.5, 0.62), mat=P["metal"], seg=32, rseg=6)
    turret(k, P, 0, -1.4, None, 0.24, 2, 0.5)
    turret(k, P, 0, 1.6, None, 0.22, 2, 0.45)
    greeble_field(k, P, 0.05, 0.4, -2.2, 2.3, 16, size=(0.05, 0.12))


def build_solar_dreadnought(k):
    """Heat-sink dreadnought: charcoal mass, two rows of red-hot radiator fins, exposed solar reactor."""
    P = palette("#2d2825", "#c2561a", dark="#141110", glow="#ff6a1a", glass="#ffb347", hull2="#3d3430",
                metal="#5f5650", panel=1.0, wear=1.2)
    hot = mat_crystal("Hot", "#ff4b12", 3.5)
    core = mat_crystal("Core", "#ffc43d", 6.0)
    haz = mat_hazard("Haz", "#e8731c", "#161210", 6.0)
    k.loft([(-2.8, oct_sec(0.95, 0.42, 0.32, top=0.7)), (-2.0, oct_sec(1.35, 0.6, 0.4, top=0.72)),
            (1.8, oct_sec(1.4, 0.62, 0.42, top=0.74)), (2.8, oct_sec(1.0, 0.45, 0.34, top=0.7))], mat=P["hull"])
    k.box((1.6, 0.45, 0.5), (0, -2.95, 0.0), mat=haz, taper=(0.8, 0.7), bevel=0.04)
    for sx in (-1, 1):
        k.cyl_y(0.17, 2.4, (sx * 0.5, -2.7, 0.35), P["dark"], 16, r2=0.22)
        k.cyl_y(0.21, 0.35, (sx * 0.5, -3.65, 0.35), P["metal"], 16)
        k.sphere(0.13, (sx * 0.5, -3.85, 0.35), P["glow"], seg=12, surf=False)
        radiator(k, P, sx * 1.3, -1.7, 1.8, 0.12, 13, 1.0, 0.07, sx, P["metal"], hot)
        radiator(k, P, sx * 0.95, -1.2, 1.4, 0.62, 9, 0.45, 0.05, sx, P["dark"], hot)
        turret(k, P, sx * 0.62, -1.45, None, 0.3, 3, 0.65, heavy=True)
        turret(k, P, sx * 0.66, 1.4, None, 0.28, 3, 0.6, heavy=True, yaw=sx * 40)
        for ex in (0.35, 0.85):
            engine(k, P, sx * ex, 2.7, 0.0, 0.3, 0.5, 1.0)
        engine(k, P, sx * 1.3, 2.5, 0.0, 0.2, 0.4, 0.7)
        lights(k, P, [(sx * 1.4, -2.3, 0.3)], 0.06)
    for r, m in ((0.9, P["hull2"]), (0.72, P["metal"]), (0.55, P["dark"])):
        k.cyl(r, 0.1, (0, 0.05, 0.64 + (0.9 - r) * 0.3), mat=m, seg=40)
    k.sphere(0.46, (0, 0.05, 0.75), core, seg=32, surf=False)
    for i in range(8):
        a = math.radians(45 * i + 22.5)
        k.box((0.12, 0.3, 0.14), (0.78 * math.cos(a), 0.05 + 0.78 * math.sin(a), 0.78), (0, 0, 45 * i + 112.5),
              P["accent"])
    vents(k, P, 0, -1.9, None, 0.6, 0.4, 6, glow=True)
    vents(k, P, 0, 1.6, None, 0.5, 0.5, 6, glow=True)
    plate_field(k, P, 0.15, 1.25, -2.3, 2.5, 4, 10, [P["hull"], P["hull2"], P["hull"]], skip=0.3,
                mask=lambda x, y: math.hypot(x, y - 0.05) > 1.0)
    greeble_field(k, P, 0.1, 1.2, -2.4, 2.5, 34, mask=lambda x, y: math.hypot(x, y - 0.05) > 1.0)


def _tentacle(k, P, base, heading, n, seg0, r0, curl, phase):
    """Segmented mechanical tentacle; heading in degrees from +X."""
    x, y = base
    h = heading
    pts = [(x, y, 0.1)]
    for i in range(n):
        h += curl * math.sin(phase + i * 0.55)
        L = seg0 * (1 - 0.45 * i / n)
        x += L * math.cos(math.radians(h))
        y += L * math.sin(math.radians(h))
        pts.append((x, y, 0.1 - 0.008 * i))
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        r = r0 * (1 - 0.6 * i / n)
        k.beam(a, b, r, P["dark"], 12)
        k.bar(a, b, r * 1.5, r * 1.1, P["accent"] if i % 2 else P["hull"], 0.01, surf=False)
        k.sphere(r * 1.15, a, P["metal"], seg=12, surf=False)
        if i % 2 == 0:
            k.sphere(r * 0.45, (a[0], a[1], a[2] + r * 1.1), P["glow"], seg=8, surf=False)
    tip = pts[-1]
    for s in (-1, 1):
        a = math.radians(h + s * 28)
        k.cyl(0.05, 0.28, (tip[0] + 0.12 * math.cos(a), tip[1] + 0.12 * math.sin(a), tip[2]),
              (0, 90, h + s * 28), P["metal"], 6, 0.0, r2=0.0, surf=False)
    k.sphere(0.06, tip, P["glow"], seg=10, surf=False)


def build_abyssal_kraken(k):
    """Abyssal mech-kraken: teal armoured mantle, eight segmented toxic-lit tentacle arms."""
    P = palette("#173538", "#2e6f66", dark="#0b1517", glow="#3dff9a", glass="#7dffbf", hull2="#21484a",
                metal="#4e6a6a", panel=1.1)
    k.loft([(-1.1, oct_sec(0.7, 0.4, 0.3)), (-0.3, oct_sec(1.05, 0.62, 0.36)), (0.9, oct_sec(1.0, 0.6, 0.34)),
            (2.0, oct_sec(0.62, 0.4, 0.26)), (2.9, oct_sec(0.12, 0.1, 0.08))], mat=P["hull"])
    for sx in (-1, 1):
        k.prism([(sx * 0.5, 1.6), (sx * 1.45, 2.55), (sx * 1.3, 2.75), (sx * 0.2, 2.75)], 0.08, (0, 0, 0.0),
                mat=P["accent"], bevel=0.01, surf=False)
        lights(k, P, [(sx * (0.95 - 0.06 * i), -0.6 + i * 0.4, 0.25) for i in range(6)], 0.04, P["glow"])
        engine(k, P, sx * 0.35, 2.4, -0.05, 0.16, 0.3, 0.55)
    k.cyl(0.75, 0.35, (0, -1.15, 0.0), mat=P["hull2"], seg=12, bevel=0.03)
    k.torus(0.62, 0.045, (0, -1.15, 0.2), mat=P["glow"], seg=40, rseg=6)
    dome(k, P, 0, -1.15, 0.2, 0.32)
    arms = [(-158, 3.6, 18), (-140, 3.0, -22), (-118, 2.6, 20), (-100, 2.3, -16),
            (-80, 2.3, 16), (-62, 2.6, -20), (-40, 3.0, 22), (-22, 3.6, -18)]
    for i, (head, length, curl) in enumerate(arms):
        a = math.radians(head)
        base = (0.62 * math.cos(a), -1.15 + 0.62 * math.sin(a))
        _tentacle(k, P, base, head, 9, length / 9 * 1.1, 0.13 if i in (0, 7) else 0.1, curl / 3, i * 0.9)
    vents(k, P, 0, 0.3, None, 0.5, 0.5, 6, glow=True)
    plate_field(k, P, 0.15, 1.0, -0.6, 2.4, 3, 8, [P["hull"], P["hull2"]], skip=0.25)
    greeble_field(k, P, 0.1, 0.9, -0.6, 2.3, 22)


def build_aether_bastion(k):
    """Shield bastion: hexagonal armour fortress, six crystal shield pylons linked by light walls."""
    P = palette("#3b4f6b", "#a8bdd6", dark="#131a25", glow="#38e8ff", glass="#9af3ff", hull2="#4a6280",
                panel=1.1, wear=0.8)
    cry = mat_crystal("Pylon", "#5ff3ff", 3.4)
    outer = _hexpts(2.05, 30)
    k.prism(outer, 0.5, (0, 0, 0), mat=P["hull"], bevel=0.05, top_scale=0.9)
    k.prism(_hexpts(1.4, 30), 0.35, (0, 0, 0.38), mat=P["hull2"], bevel=0.04, top_scale=0.9)
    k.prism(_hexpts(0.8, 0), 0.3, (0, 0, 0.66), mat=P["dark"], bevel=0.03, top_scale=0.85)
    crystal(k, cry, (0, 0, 0.95), 0.9, 0.35, (90, 0, 0), seg=6)
    k.torus(0.62, 0.04, (0, 0, 0.83), mat=P["glow"], seg=6, rseg=6)
    for i in range(6):
        (x0, y0), (x1, y1) = outer[i], outer[(i + 1) % 6]
        px, py = x0 * 1.06, y0 * 1.06
        k.cyl(0.34, 0.75, (px, py, 0.25), mat=P["hull2"], seg=6, bevel=0.03)
        k.cyl(0.24, 0.12, (px, py, 0.66), mat=P["metal"], seg=16)
        crystal(k, cry, (px, py, 0.85), 0.6, 0.17, (90, 0, 0), seg=6)
        k.torus(0.3, 0.03, (px, py, 0.7), mat=P["glow"], seg=24, rseg=6)
        qx, qy = x1 * 1.06, y1 * 1.06
        k.bar((px, py, 0.82), (qx, qy, 0.82), 0.05, 0.03, P["glow"], 0, surf=False)
        k.bar((px, py, 0.6), (qx, qy, 0.6), 0.14, 0.02, P["glow_soft"], 0, surf=False)
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        ang = math.degrees(math.atan2(my, mx))
        k.box((0.35, 0.9, 0.4), (mx * 0.98, my * 0.98, 0.3), (0, 0, ang), P["hull"], 0.03, taper=(0.6, 0.9))
        vents(k, P, mx * 0.72, my * 0.72, None, 0.35, 0.22, 4, yaw=ang + 90)
    for sx in (-1, 1):
        turret(k, P, sx * 0.6, -1.1, None, 0.3, 3, 0.65, heavy=True)
        engine(k, P, sx * 0.55, 1.75, 0.0, 0.24, 0.4, 0.7)
        turret(k, P, sx * 1.35, 0.5, None, 0.2, 2, 0.4, yaw=sx * 75)
    hangar(k, P, 0, -1.75, 0.3, 0.5, 0.3)
    greeble_field(k, P, -1.9, 1.9, -1.9, 1.9, 40, mirror=False, size=(0.06, 0.14),
                  mask=lambda x, y: 1.45 < math.hypot(x, y) < 1.8)


def build_singularity_titan(k):
    """Black-hole titan: a caged singularity with a blazing accretion disc, gyroscopic gravity rings."""
    P = palette("#1a1722", "#4a3a6e", dark="#0b0a10", glow="#e040fb", glass="#f0a0ff", hull2="#26222f",
                metal="#4c4860", panel=1.0)
    k.sphere(0.6, (0, 0, 0.3), mat_void("Void"), seg=32, surf=False)
    k.torus(0.64, 0.035, (0, 0, 0.3), (20, 0, 0), mat_crystal("Photon", "#ffe6b0", 6.0), seg=48, rseg=8)
    k.torus(1.05, 0.42, (0, 0, 0.3), (20, 0, 0), mat_accretion("Accretion"), seg=64, rseg=12, scale_z=0.06)
    k.torus(1.8, 0.07, (0, 0, 0.3), (72, 0, 0), P["metal"], seg=64, rseg=8)
    k.torus(2.0, 0.07, (0, 0, 0.3), (0, 68, 0), P["metal"], seg=64, rseg=8)
    k.torus(2.35, 0.13, (0, 0, 0.1), mat=P["hull2"], seg=64, rseg=10)
    k.torus(2.35, 0.03, (0, 0, 0.24), mat=P["glow"], seg=64, rseg=6)
    for i in range(10):
        a = math.radians(36 * i + 18)
        k.box((0.22, 0.4, 0.26), (2.35 * math.cos(a), 2.35 * math.sin(a), 0.12), (0, 0, 36 * i + 18), P["accent"],
              0.02)
        k.sphere(0.06, (2.35 * math.cos(a), 2.35 * math.sin(a), 0.28), P["glow"], seg=8, surf=False)
    k.loft([(-3.7, oct_sec(0.12, 0.1, 0.08)), (-3.0, oct_sec(0.75, 0.38, 0.28)), (-2.3, oct_sec(0.95, 0.42, 0.3))],
           mat=P["hull"])
    k.loft([(2.2, oct_sec(1.0, 0.44, 0.3)), (2.9, oct_sec(1.0, 0.44, 0.3)), (3.3, oct_sec(0.7, 0.32, 0.24))],
           mat=P["hull"])
    for sx in (-1, 1):
        k.bar((sx * 0.7, -2.35, 0.1), (sx * 1.45, -1.75, 0.1), 0.3, 0.3, P["hull2"], 0.03)
        k.bar((sx * 0.7, 2.25, 0.1), (sx * 1.45, 1.75, 0.1), 0.3, 0.3, P["hull2"], 0.03)
        conduit(k, P, (sx * 0.7, -2.35, 0.27), (sx * 1.45, -1.75, 0.27), 0.05)
        conduit(k, P, (sx * 0.7, 2.25, 0.27), (sx * 1.45, 1.75, 0.27), 0.05)
        turret(k, P, sx * 0.45, -2.75, None, 0.2, 2, 0.45)
        for ex in (0.3, 0.75):
            engine(k, P, sx * ex, 3.25, 0.0, 0.22, 0.4, 0.75)
        k.wing([(sx * 0.9, -2.9, 0.0), (sx * 0.9, -2.4, 0.06), (sx * 0.9, -2.2, 0.0), (sx * 0.9, -2.4, -0.05)][::sx],
               [(sx * 1.9, -3.4, 0.0), (sx * 1.9, -3.2, 0.03), (sx * 1.9, -3.1, 0.0), (sx * 1.9, -3.2, -0.02)][::sx],
               P["accent"])
        lights(k, P, [(sx * 1.9, -3.25, 0.03)], 0.05)
    k.cyl_y(0.1, 0.8, (0, -3.9, 0.1), P["metal"], 12)
    k.sphere(0.09, (0, -4.3, 0.1), P["glow"], seg=10, surf=False)
    plate_field(k, P, 0.1, 0.9, 2.2, 3.1, 2, 3, [P["hull"], P["hull2"]], skip=0.2)
    greeble_field(k, P, 0.1, 0.9, -3.0, -2.3, 10)
    greeble_field(k, P, 0.1, 0.9, 2.2, 3.0, 10)


def build_omega_emperor(k):
    """Final boss: three-tier black-gold capital ship, twin prongs cradling the crimson Omega cannon."""
    P = palette("#16141b", "#d8a63a", dark="#0b0a0e", glow="#ff2d55", glass="#ffd27a", hull2="#25222d",
                metal="#5b5466", nav="#ffd27a", panel=0.8, wear=0.6)
    gold = mat_paint("Gold", "#e0b04a", panel=1.5, wear=0.3, metallic=0.85, rough=0.3)
    base = mirror_pts([(0.5, -2.0), (1.5, -1.2), (3.0, 0.7), (3.1, 1.6), (1.7, 2.4), (0.9, 2.95)])
    k.prism(base, 0.45, (0, 0, 0), mat=P["hull"], bevel=0.04, top_scale=0.97)
    for (x0, y0), (x1, y1) in zip(base, base[1:] + base[:1]):
        k.bar((x0, y0, 0.24), (x1, y1, 0.24), 0.06, 0.04, gold, 0, surf=False)
    k.loft([(-2.3, oct_sec(0.5, 0.3, 0.02)), (-1.2, oct_sec(1.05, 0.5, 0.02)), (2.0, oct_sec(1.15, 0.52, 0.02)),
            (2.7, oct_sec(0.8, 0.4, 0.02))], loc=(0, 0, 0.2), mat=P["hull2"])
    k.loft([(-0.7, oct_sec(0.35, 0.3, 0.02)), (0.4, oct_sec(0.68, 0.42, 0.02)), (2.1, oct_sec(0.6, 0.38, 0.02))],
           loc=(0, 0, 0.66), mat=P["hull"])
    k.box((0.5, 0.6, 0.4), (0, 1.55, 1.2), mat=gold, taper=(0.75, 0.8))
    k.box((0.4, 0.04, 0.05), (0, 1.25, 1.33), mat=P["glass"], bevel=0)
    antenna(k, P, 0.15, 1.75, 1.4, 0.5)
    antenna(k, P, -0.15, 1.78, 1.4, 0.35)
    for sx in (-1, 1):
        k.loft([(-3.9, oct_sec(0.05, 0.08, 0.06)), (-3.0, oct_sec(0.24, 0.26, 0.18)), (-1.6, oct_sec(0.36, 0.34, 0.24))],
               loc=(sx * 0.78, 0, 0.08), mat=P["hull2"])
        k.bar((sx * 0.78, -3.85, 0.32), (sx * 0.78, -1.7, 0.42), 0.07, 0.05, gold, 0)
        for y in (0.2, 1.0):
            turret(k, P, sx * 2.1, y, None, 0.22, 2, 0.5, yaw=sx * 35)
        turret(k, P, sx * 1.35, -0.6, None, 0.22, 2, 0.5, yaw=sx * 15)
        missile_rack(k, P, sx * 2.45, 1.75, 0.3, 3, 2, 0.13)
        hangar(k, P, sx * 1.35, 1.6, 0.26, 0.45, 0.55)
        for ex in (0.3, 0.75):
            engine(k, P, sx * ex, 2.85, 0.05, 0.25, 0.45, 0.9)
        for ex in (1.25, 1.75):
            engine(k, P, sx * ex, 2.35, 0.0, 0.2, 0.4, 0.7)
        conduit(k, P, (sx * 0.55, -1.0, 0.72), (sx * 0.6, 2.0, 0.72), 0.05)
        conduit(k, P, (sx * 1.0, -0.6, 0.26), (sx * 2.7, 1.0, 0.26), 0.04)
        lights(k, P, [(sx * 3.08, 1.1, 0.26), (sx * 0.78, -3.9, 0.08)], 0.06)
    k.sphere(0.32, (0, -2.75, 0.15), mat_crystal("Omega", "#ff2d55", 6.0), seg=28, surf=False)
    for i, r in enumerate((0.42, 0.42, 0.42)):
        k.torus(r, 0.04, (0, -2.25 - i * 0.5, 0.15), (90, 0, 0), gold, 32, 6)
    turret(k, P, 0, -1.6, None, 0.34, 3, 0.75, heavy=True)
    turret(k, P, 0, -0.15, None, 0.34, 3, 0.75, heavy=True)
    turret(k, P, 0, 0.85, None, 0.3, 3, 0.65, heavy=True)
    plate_field(k, P, 1.2, 2.9, -0.2, 2.2, 5, 6, [P["hull"], P["hull2"]], skip=0.3)
    greeble_field(k, P, 0.2, 2.8, -1.0, 2.5, 50, size=(0.06, 0.15))


BOSSES_B = {
    "boss_void_carrier": (build_void_carrier, 0.86),
    "boss_solar_dreadnought": (build_solar_dreadnought, 0.88),
    "boss_abyssal_kraken": (build_abyssal_kraken, 0.88),
    "boss_aether_bastion": (build_aether_bastion, 0.84),
    "boss_singularity_titan": (build_singularity_titan, 0.90),
    "boss_omega_emperor": (build_omega_emperor, 0.92),
}
