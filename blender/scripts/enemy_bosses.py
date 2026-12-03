"""
Sector boss builders, part 1 (scrap colossus .. horizon sovereign). Part 2 lives in enemy_bosses2.py.
Each boss: signature silhouette + signature colour + one memorable gimmick.
"""
import math

from enemy_kit import chord, mat_crystal, mat_paint, mat_sail, mat_solar, mirror_pts, oct_sec
from enemy_greebles import (
    antenna, conduit, crystal, dome, engine, girder, greeble_field, lights, missile_rack, palette, pipes, plate_field,
    turret, vents,
)


def build_scrap_colossus(k):
    """Junk-welded salvage hulk: mismatched plates, exposed girder bay, two cranes, odd engines."""
    P = palette("#7a4526", "#c49a2c", dark="#1c1814", glow="#ff8a1a", hull2="#4f5c68", metal="#6a6660",
                panel=1.1, wear=1.6)
    teal = mat_paint("Teal", "#3d6b5c", panel=1.4, wear=1.8)
    k.loft([(-2.0, oct_sec(0.8, 0.4, 0.3, top=0.75)), (-1.4, oct_sec(1.15, 0.52, 0.36, top=0.8)),
            (1.6, oct_sec(1.2, 0.55, 0.38, top=0.8)), (2.4, oct_sec(0.9, 0.42, 0.3, top=0.75))],
           loc=(0.35, 0, 0), mat=P["hull"])
    # welded-on bow of another ship, skewed
    k.loft([(-2.4, oct_sec(0.15, 0.12, 0.1)), (-1.6, oct_sec(0.5, 0.32, 0.24)), (0.4, oct_sec(0.62, 0.38, 0.28))],
           loc=(1.55, -0.2, -0.05), rot=(0, 0, 9), mat=P["hull2"])
    k.box((0.5, 0.35, 0.3), (1.25, -0.4, 0.1), (0, 0, 20), P["metal"])
    # exposed girder bay (no plating) with a glowing forge reactor inside
    k.box((1.1, 2.6, 0.12), (-1.25, 0.2, -0.2), mat=P["dark"], bevel=0.02)
    for x in (-1.75, -0.75):
        girder(k, P, (x, -1.1, 0.05), (x, 1.5, 0.05), 0.22, 0.12, 8)
    for y in (-1.05, -0.2, 0.65, 1.45):
        girder(k, P, (-1.8, y, 0.12), (-0.7, y, 0.12), 0.16, 0.08, 4)
    k.sphere(0.32, (-1.25, 0.2, -0.02), P["glow"], seg=20, surf=False)
    k.torus(0.38, 0.05, (-1.25, 0.2, 0.0), mat=P["metal"], seg=24, rseg=6)
    for i, y in enumerate((-0.6, 1.0)):
        k.cyl(0.22, 0.5, (-1.25, y, -0.02), (90, 0, 0), P["accent"] if i else teal, 16)
    pipes(k, P, [(-0.7, -0.8, 0.2), (-1.0, -0.6, 0.25), (-1.0, 0.0, 0.25), (-0.72, 0.4, 0.2)], 0.05)
    pipes(k, P, [(-0.7, 1.2, 0.3), (-1.5, 1.2, 0.3), (-1.5, 1.6, 0.25)], 0.04, P["accent"])
    # mismatched armour patchwork + cargo
    plate_field(k, P, -0.6, 1.4, -1.8, 2.2, 5, 9, [P["hull"], P["accent"], P["hull2"], teal, P["hull"]],
                thick=0.06, gap=0.05, mirror=False, skip=0.2, yaw_jitter=6)
    for i, (x, y, m) in enumerate(((0.6, 0.6, P["accent"]), (0.1, 0.55, teal), (0.6, 1.1, P["hull2"]))):
        k.box((0.42, 0.42, 0.3), (x, y, 0.72), (0, 0, 4 * i), m, 0.02)
        for j in range(3):
            k.box((0.44, 0.03, 0.31), (x, y - 0.14 + j * 0.14, 0.72), (0, 0, 4 * i), P["metal"], 0)
    # forward crane with claw
    k.cyl(0.3, 0.3, (-0.4, -1.55, 0.5), mat=P["accent"], seg=8)
    girder(k, P, (-0.4, -1.55, 0.7), (0.55, -3.05, 0.7), 0.24, 0.12, 9, P["accent"])
    k.box((0.36, 0.3, 0.2), (0.6, -3.1, 0.6), mat=P["dark"])
    for a in (0, 120, 240):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        k.beam((0.6, -3.1, 0.5), (0.6 + ca * 0.32, -3.1 + sa * 0.32, 0.4), 0.04, P["metal"])
        k.beam((0.6 + ca * 0.32, -3.1 + sa * 0.32, 0.4), (0.6 + ca * 0.18, -3.1 + sa * 0.18, 0.25), 0.035,
               P["metal"])
    # rear side crane with a dangling container
    girder(k, P, (1.2, 1.7, 0.55), (2.6, 2.3, 0.55), 0.18, 0.1, 6)
    k.box((0.5, 0.7, 0.35), (2.75, 2.6, 0.2), (0, 0, 25), teal, 0.02)
    # mismatched engines
    for x, y, r in ((0.2, 2.45, 0.38), (1.0, 2.35, 0.22), (-0.45, 2.3, 0.18), (1.45, 2.1, 0.15),
                    (-1.25, 1.7, 0.2)):
        engine(k, P, x, y, 0.0, r, r * 1.5, r * 1.8)
    turret(k, P, 1.55, -1.1, None, 0.24, 2, 0.6, yaw=-15)
    turret(k, P, 0.35, -1.1, None, 0.3, 1, 0.8, heavy=True)
    vents(k, P, 0.9, -0.1, None, 0.4, 0.5, 6, glow=True)
    antenna(k, P, 0.95, 1.6, None, 0.6, (0.2, 0.3))
    antenna(k, P, -0.2, 1.9, None, 0.4)
    greeble_field(k, P, -0.5, 1.4, -1.6, 2.1, 30, mirror=False, size=(0.07, 0.2))


def build_crimson_corsair(k):
    """Pirate raider: serrated ram prow, trophy plates in other factions' colours, tattered crimson sails."""
    P = palette("#8c0f1f", "#b58a3c", dark="#141014", glow="#ff2a2a", hull2="#2a1c20", glass="#ff6a5c",
                metal="#4d4a50", panel=1.0, wear=1.4)
    trophies = [mat_paint(f"Trophy{i}", c, panel=1.6, wear=1.8)
                for i, c in enumerate(("#2c5ba8", "#d7d3c8", "#2a8a7e", "#c9a227"))]
    sail = mat_sail("Sail", "#ff2a3c", 2.2)
    k.loft([(-1.3, oct_sec(0.6, 0.34, 0.26)), (0.0, oct_sec(0.95, 0.46, 0.32)), (1.8, oct_sec(0.9, 0.44, 0.3)),
            (2.6, oct_sec(0.6, 0.3, 0.24))], mat=P["hull"])
    k.prism(mirror_pts([(0.62, -1.1), (0.45, -2.4), (0.0, -3.6)])[:-1], 0.34, (0, 0, 0.05), mat=P["metal"],
            bevel=0.02, top_scale=0.7)
    for sx in (-1, 1):
        k.bar((sx * 0.6, -1.15, 0.15), (sx * 0.02, -3.55, 0.12), 0.06, 0.05, P["accent"], 0)
        for i in range(6):
            t = 0.12 + i * 0.13
            x, y = sx * (0.6 - 0.58 * t), -1.15 - 2.4 * t
            k.prism([(x, y - 0.1), (x + sx * 0.22, y + 0.05), (x, y + 0.12)], 0.12, (0, 0, 0.05), mat=P["metal"],
                    bevel=0.0)
        # sails on yard booms
        k.beam((sx * 0.5, 0.35, 0.55), (sx * 2.7, 0.75, 0.55), 0.045, P["dark"])
        k.beam((sx * 0.5, 1.35, 0.5), (sx * 2.2, 1.85, 0.5), 0.04, P["dark"])
        rag = [(sx * 0.55, 0.4), (sx * 2.65, 0.8), (sx * 2.45, 1.05), (sx * 2.25, 1.5), (sx * 2.15, 1.85),
               (sx * 1.85, 1.7), (sx * 1.5, 1.95), (sx * 1.1, 1.65), (sx * 0.6, 1.45)]
        k.prism(rag if sx > 0 else list(reversed(rag)), 0.02, (0, 0, 0.5), mat=sail, bevel=0, surf=False)
        k.sphere(0.06, (sx * 2.72, 0.76, 0.55), P["glow"], seg=8, surf=False)
        for i in range(4):
            y = -0.6 + i * 0.5
            k.beam((sx * 0.8, y, 0.05), (sx * 1.3, y - 0.05, 0.05), 0.06, P["dark"])
            k.sphere(0.05, (sx * 1.32, y - 0.05, 0.05), P["glow"], seg=8, surf=False)
        k.beam((sx * 0.55, -1.0, 0.1), (sx * 1.2, -1.7, 0.1), 0.05, P["metal"])
        k.cyl(0.1, 0.14, (sx * 1.25, -1.75, 0.1), mat=P["accent"], seg=6)
        engine(k, P, sx * 0.48, 2.5, 0.0, 0.26, 0.45, 0.8)
    engine(k, P, 0, 2.6, 0.08, 0.32, 0.5, 1.0)
    k.box((0.6, 0.7, 0.35), (0, 1.6, 0.55), mat=P["hull2"], taper=(0.7, 0.8))
    k.box((0.46, 0.05, 0.06), (0, 1.27, 0.68), mat=P["glass"], bevel=0)
    plate_field(k, P, -0.85, 0.85, -1.1, 2.4, 6, 9, [P["hull"], P["hull"], P["hull2"]] + trophies,
                thick=0.05, gap=0.045, mirror=False, skip=0.25, yaw_jitter=8)
    for m in trophies:
        x, y = k.rng.uniform(-0.6, 0.6), k.rng.uniform(-0.8, 1.0)
        s = k.surface(x, y)
        if s:
            k.box((0.34, 0.26, 0.05), (x, y, s[0] + 0.03), (0, 0, k.rng.uniform(-20, 20)), m, 0.01)
            lights(k, P, [(x + dx, y + dy, s[0] + 0.07) for dx in (-0.13, 0.13) for dy in (-0.09, 0.09)],
                   0.022, P["metal"])
    turret(k, P, 0, 0.2, None, 0.3, 2, 0.7, heavy=True)
    turret(k, P, 0, -0.65, None, 0.24, 2, 0.6)
    greeble_field(k, P, 0.1, 0.85, -0.9, 2.4, 22)


def build_quantum_warden(k):
    """Crystal fortress: hexagonal faceted frame around a giant teal diamond core, orbiting shards."""
    P = palette("#262a52", "#9aa6c8", dark="#0f1024", glow="#2ef2ff", glass="#7cf9ff", hull2="#343a6e",
                panel=1.3, wear=0.5)
    cry = mat_crystal("Crystal", "#36f5df", 3.2)
    for i in range(6):
        a0, a1 = math.radians(60 * i + 3), math.radians(60 * i + 57)
        pts = [(1.45 * math.cos(a0), 1.45 * math.sin(a0)), (2.15 * math.cos(a0), 2.15 * math.sin(a0)),
               (2.15 * math.cos(a1), 2.15 * math.sin(a1)), (1.45 * math.cos(a1), 1.45 * math.sin(a1))]
        k.prism(pts, 0.42, (0, 0, 0), mat=P["hull"] if i % 2 else P["hull2"], bevel=0.03, top_scale=0.94)
        am = math.radians(60 * i + 30)
        ca, sa = math.cos(am), math.sin(am)
        k.prism([(1.95 * ca - 0.25 * sa, 1.95 * sa + 0.25 * ca), (2.75 * ca, 2.75 * sa),
                 (1.95 * ca + 0.25 * sa, 1.95 * sa - 0.25 * ca)], 0.36, (0, 0, 0.05), mat=P["dark"], bevel=0.02,
                top_scale=0.6)
        crystal(k, cry, (2.95 * ca, 2.95 * sa, 0.15), 0.7, 0.13, (0, 0, 60 * i + 30 - 90))
        conduit(k, P, (1.5 * math.cos(a0 + 0.05), 1.5 * math.sin(a0 + 0.05), 0.22),
                (1.5 * math.cos(a1 - 0.05), 1.5 * math.sin(a1 - 0.05), 0.22), 0.04)
        k.beam((1.0 * ca, 1.0 * sa, 0.1), (1.6 * ca, 1.6 * sa, 0.1), 0.05, P["metal"])
    for i in range(10):
        a = math.radians(i * 36 + 12)
        r = 3.35 if i % 2 else 3.2
        crystal(k, cry, (r * math.cos(a), r * math.sin(a), 0.0), 0.45 + 0.15 * (i % 3), 0.09,
                 (k.rng.uniform(-30, 30), 0, i * 36 + k.rng.uniform(-40, 40)))
    k.prism([(1.05 * math.cos(math.radians(a)), 1.05 * math.sin(math.radians(a))) for a in range(0, 360, 60)],
            0.3, (0, 0, -0.1), mat=P["dark"], bevel=0.03)
    crystal(k, cry, (0, 0, 0.3), 2.3, 0.62, (0, 0, 0), seg=6)
    for sx in (-1, 1):
        crystal(k, cry, (sx * 0.55, 0.15, 0.2), 1.1, 0.24, (0, 0, sx * 14), seg=5)
    k.torus(1.25, 0.04, (0, 0, 0.25), mat=P["glow"], seg=6, rseg=6)
    for a in (30, 150, 270):
        turret(k, P, 1.78 * math.cos(math.radians(a)), 1.78 * math.sin(math.radians(a)), None, 0.2, 2, 0.4,
               yaw=a + 90)
    greeble_field(k, P, -2.1, 2.1, -2.1, 2.1, 50, mirror=False, size=(0.05, 0.14),
                  mask=lambda x, y: 1.5 < math.hypot(x, y) < 2.1)


def build_cryo_leviathan(k):
    """Ice serpent: S-curved segmented armoured body, frost crystal spines, split mandible prow."""
    P = palette("#a7c4d8", "#3f6d94", dark="#14223a", glow="#4fe9ff", glass="#9ff7ff", hull2="#d9eaf4",
                metal="#5d7187", panel=1.2, wear=0.7)
    ice = mat_crystal("Ice", "#bdf3ff", 1.6)
    n = 11
    path = []
    for i in range(n + 1):
        y = -2.3 + i * 0.5
        path.append((0.75 * math.sin(y * 1.05 + 0.4), y))
    for i in range(n):
        (x0, y0), (x1, y1) = path[i], path[i + 1]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        ang = -math.degrees(math.atan2(x1 - x0, y1 - y0))
        w = 0.62 * (1 - i / (n + 2)) + 0.12
        k.loft([(-0.3, oct_sec(w * 0.82, w * 0.5, w * 0.35)), (-0.05, oct_sec(w, w * 0.62, w * 0.42)),
                (0.28, oct_sec(w * 0.86, w * 0.52, w * 0.36))], loc=(cx, cy, 0), rot=(0, 0, ang),
               mat=P["hull"] if i % 2 == 0 else P["hull2"])
        k.loft([(-0.18, oct_sec(w * 0.35, w * 0.25, 0.02)), (0.18, oct_sec(w * 0.28, w * 0.2, 0.02))],
               loc=(cx, cy, w * 0.58), rot=(0, 0, ang), mat=P["dark"])
        for j in range(2 if i < 8 else 1):
            lean = k.rng.uniform(-25, 25)
            k.cyl(w * 0.16, w * 1.1, (cx + k.rng.uniform(-0.08, 0.08), cy, w * 0.8),
                  (-35, lean, ang), ice, 5, 0.0, r2=0.0, surf=False)
        if i < 9:
            for sx in (-1, 1):
                fx = cx + sx * w * 0.95
                k.wing(chord(fx, cy - 0.15, cy + 0.25, 0.0, 0.08),
                       chord(fx + sx * w * 0.9, cy + 0.25, cy + 0.45, -0.05, 0.02), P["accent"])
                k.sphere(0.035, (cx + sx * w * 0.8, cy - 0.1, w * 0.3), P["glow"], seg=8, surf=False)
    hx, hy = path[0]
    k.loft([(-1.3, oct_sec(0.15, 0.1, 0.08)), (-0.6, oct_sec(0.58, 0.36, 0.26)), (0.2, oct_sec(0.78, 0.48, 0.32))],
           loc=(hx, hy, 0), mat=P["hull2"])
    for sx in (-1, 1):
        k.loft([(-1.6, oct_sec(0.04, 0.06, 0.04)), (-0.9, oct_sec(0.14, 0.14, 0.1)), (-0.2, oct_sec(0.2, 0.16, 0.12))],
               loc=(hx + sx * 0.55, hy, -0.05), rot=(0, 0, sx * 8), mat=P["dark"])
        for t in range(4):
            k.cyl(0.05, 0.22, (hx + sx * (0.42 - t * 0.03), hy - 0.9 - t * 0.18, 0.0), (0, -sx * 90, 0), ice, 5,
                  0.0, r2=0.0, surf=False)
    k.box((0.7, 0.07, 0.05), (hx, hy - 0.45, 0.4), mat=P["glow"], bevel=0)
    k.box((0.5, 0.05, 0.05), (hx, hy - 0.25, 0.45), mat=P["glow_soft"], bevel=0)
    tx, ty = path[-1]
    for sx in (-1, 1):
        k.wing(chord(tx, ty - 0.2, ty + 0.2, 0.0, 0.06), chord(tx + sx * 0.75, ty + 0.55, ty + 0.75, 0.0, 0.02),
               P["accent"])
    engine(k, P, tx, ty + 0.1, 0.0, 0.13, 0.25, 0.5)
    for i in range(0, n, 2):
        (x0, y0), (x1, y1) = path[i], path[i + 1]
        conduit(k, P, (x0, y0, 0.5 - i * 0.03), (x1, y1, 0.48 - i * 0.03), 0.04)


def build_nova_citadel(k):
    """Star-fortress: stepped bronze octagonal citadel, a caged miniature sun, three solar arrays."""
    P = palette("#6b4a2b", "#d9a441", dark="#19130e", glow="#ffcf3a", glass="#ffe08a", hull2="#8a6136",
                metal="#7d6a55", panel=1.1)
    sol = mat_solar("Solar")
    sun = mat_crystal("Sun", "#ffd24a", 6.0)
    for i, (r, h, z) in enumerate(((1.7, 0.4, 0.0), (1.3, 0.35, 0.35), (0.95, 0.3, 0.65))):
        k.prism([(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in range(22, 382, 45)],
                h, (0, 0, z), mat=P["hull"] if i != 1 else P["hull2"], bevel=0.04, top_scale=0.9)
    for i in range(8):
        a = math.radians(22.5 + 45 * i)
        turret(k, P, 1.62 * math.cos(a), 1.62 * math.sin(a), None, 0.14, 2, 0.3, yaw=math.degrees(a) + 90)
    k.sphere(0.62, (0, 0, 1.1), sun, seg=32, surf=False)
    k.torus(0.78, 0.05, (0, 0, 0.85), mat=P["accent"], seg=32, rseg=8)
    for i in range(6):
        a = math.radians(60 * i)
        ca, sa = math.cos(a), math.sin(a)
        k.beam((ca * 0.8, sa * 0.8, 0.82), (ca * 0.7, sa * 0.7, 1.5), 0.05, P["accent"])
        k.beam((ca * 0.7, sa * 0.7, 1.5), (ca * 0.3, sa * 0.3, 1.75), 0.04, P["accent"])
    k.torus(0.62, 0.04, (0, 0, 1.5), mat=P["accent"], seg=32, rseg=6)
    for ang, length in ((180, 3.0), (0, 3.0), (90, 2.2)):
        a = math.radians(ang)
        ca, sa = math.cos(a), math.sin(a)
        girder(k, P, (ca * 1.6, sa * 1.6, 0.1), (ca * (1.6 + length), sa * (1.6 + length), 0.1), 0.22, 0.1, 8)
        for j in range(3):
            d = 2.05 + j * (length - 0.4) / 3
            cx, cy = ca * d, sa * d
            w, l = (length - 0.6) / 3, 1.25 - 0.1 * j
            k.box((abs(ca) * w + abs(sa) * l, abs(sa) * w + abs(ca) * l, 0.05), (cx, cy, 0.18), mat=sol, bevel=0.0)
            k.box((abs(ca) * (w + 0.06) + abs(sa) * (l + 0.06), abs(sa) * (w + 0.06) + abs(ca) * (l + 0.06),
                   0.04), (cx, cy, 0.15), mat=P["accent"], bevel=0.005)
    k.prism(mirror_pts([(0.7, -1.3), (0.55, -2.25), (0.0, -2.5)])[:-1], 0.4, (0, 0, 0.05), mat=P["hull2"],
            bevel=0.03, top_scale=0.85)
    turret(k, P, 0, -1.75, None, 0.32, 3, 0.7, heavy=True)
    for sx in (-1, 1):
        engine(k, P, sx * 0.6, 1.55, 0.0, 0.22, 0.4, 0.6)
        lights(k, P, [(sx * 4.55, 0.0, 0.2)], 0.06)
    greeble_field(k, P, -1.6, 1.6, -1.6, 1.6, 40, mirror=False, size=(0.06, 0.16),
                  mask=lambda x, y: 1.0 < math.hypot(x, y) < 1.55)


def build_horizon_sovereign(k):
    """Regal flagship: long navy-gold hull, full-length sovereign lance, forward-swept gold-edged wings."""
    P = palette("#2a2556", "#d8b24a", dark="#110f22", glow="#ffe08a", glass="#a8e4ff", hull2="#3a3474",
                metal="#8d86a8", nav="#fff3c4", panel=0.9, wear=0.5)
    k.loft([(-2.6, oct_sec(0.3, 0.2, 0.16)), (-1.6, oct_sec(0.78, 0.4, 0.3)), (0.6, oct_sec(1.0, 0.5, 0.34)),
            (2.3, oct_sec(0.9, 0.44, 0.32)), (2.9, oct_sec(0.6, 0.3, 0.24))], mat=P["hull"])
    for z, (y0, y1, w) in ((0.42, (-1.2, 2.2, 0.62)), (0.78, (-0.2, 1.9, 0.42)), (1.08, (0.6, 1.7, 0.26))):
        k.loft([(y0, oct_sec(w * 0.6, w * 0.5, 0.02)), ((y0 + y1) / 2, oct_sec(w, w * 0.6, 0.02)),
                (y1, oct_sec(w * 0.8, w * 0.5, 0.02))], loc=(0, 0, z), mat=P["hull2"] if z < 1 else P["accent"])
    k.box((0.36, 0.05, 0.05), (0, 0.62, 1.32), mat=P["glass"], bevel=0)
    k.cyl_y(0.13, 3.0, (0, -3.0, 0.3), P["accent"], 16, r2=0.2)
    for i in range(6):
        k.torus(0.2, 0.035, (0, -4.2 + i * 0.3, 0.3), (90, 0, 0), P["glow"], 24, 6)
    k.sphere(0.15, (0, -4.55, 0.3), P["glow"], seg=16, surf=False)
    for sx in (-1, 1):
        k.wing(chord(sx * 0.9, -0.6, 1.4, 0.02, 0.22), chord(sx * 3.2, -2.3, -1.6, -0.1, 0.06), P["hull"])
        k.bar((sx * 0.95, -0.62, 0.15), (sx * 3.2, -2.32, 0.0), 0.09, 0.05, P["accent"], 0)
        k.bar((sx * 1.1, 1.3, 0.12), (sx * 3.15, -1.62, -0.02), 0.05, 0.04, P["accent"], 0)
        k.loft([(-0.6, oct_sec(0.04, 0.05, 0.04)), (-0.2, oct_sec(0.14, 0.13, 0.1)), (0.5, oct_sec(0.15, 0.13, 0.1))],
               loc=(sx * 3.2, -1.9, -0.05), mat=P["accent"])
        lights(k, P, [(sx * 3.2, -2.55, -0.05)], 0.06)
        k.wing(chord(sx * 0.8, 1.6, 2.7, 0.0, 0.16), chord(sx * 1.9, 2.4, 3.0, -0.06, 0.05), P["hull"])
        for i in range(4):
            turret(k, P, sx * 0.72, -1.0 + i * 0.75, None, 0.17, 2, 0.4, yaw=sx * 55)
        for ex in (0.35, 0.75):
            engine(k, P, sx * ex, 2.85, 0.0, 0.22, 0.4, 0.75)
        conduit(k, P, (sx * 0.5, -1.5, 0.45), (sx * 0.6, 1.5, 0.45), 0.04, P["accent"])
        missile_rack(k, P, sx * 1.75, 0.1, 0.12, 2, 3, 0.12, yaw=sx * -35)
    engine(k, P, 0, 2.95, 0.05, 0.28, 0.45, 0.95)
    turret(k, P, 0, -1.1, None, 0.3, 3, 0.7, heavy=True)
    dome(k, P, 0, 1.25, None, 0.14)
    antenna(k, P, 0.12, 1.5, None, 0.5)
    plate_field(k, P, 0.1, 1.0, -1.6, 2.6, 3, 9, [P["hull"], P["hull2"]], skip=0.3)
    greeble_field(k, P, 0.1, 1.0, -1.6, 2.7, 30)


BOSSES_A = {
    "boss_scrap_colossus": (build_scrap_colossus, 0.86),
    "boss_crimson_corsair": (build_crimson_corsair, 0.86),
    "boss_quantum_warden": (build_quantum_warden, 0.84),
    "boss_cryo_leviathan": (build_cryo_leviathan, 0.88),
    "boss_nova_citadel": (build_nova_citadel, 0.86),
    "boss_horizon_sovereign": (build_horizon_sovereign, 0.88),
}


def _all():
    from enemy_bosses2 import BOSSES_B
    return {**BOSSES_A, **BOSSES_B}


BOSSES = _all()
