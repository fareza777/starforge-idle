"""
Rival ace ships (same 1024px top-down format as the other enemies):
  rival_red_talon     - Ace Kestrel-09: rose raptor interceptor, talon blades, one-sided kill tally
  rival_anvil_gate    - Warden Ironclad: riveted orange anvil/gate blockade ship with a siege cannon
  rival_obsidian_fang - Archon Virex: faceted obsidian stealth ship, fang prongs, violet circuit lines
"""
import math

from enemy_kit import chord, mat_hazard, mat_paint, mirror_pts, oct_sec
from enemy_greebles import (
    antenna, conduit, engine, greeble_field, lights, palette, plate_field, turret, vents,
)


def _claw(k, P, x, y, sx, length, width, hook):
    """Curved talon blade: tapered bar chain sweeping forward then hooking inward."""
    pts = []
    h = -90 - sx * 25
    for i in range(6):
        pts.append((x, y, 0.08))
        step = length / 6
        x += step * math.cos(math.radians(h))
        y += step * math.sin(math.radians(h))
        h += sx * hook
    pts.append((x, y, 0.08))
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        w = width * (1 - 0.8 * i / 6)
        k.bar(a, b, w, w * 0.7, P["metal"] if i < 5 else P["accent"], 0.008, surf=False)
        k.bar((a[0], a[1], a[2] + w * 0.36), (b[0], b[1], b[2] + w * 0.36), w * 0.25, 0.02, P["glow"], 0, surf=False)


def build_red_talon(k):
    """C.S.V. Red Talon: rose raptor with talon blades, kill tally on one wing, oversized engines."""
    P = palette("#b81f3a", "#f2e3dc", dark="#170f13", glow="#ff4d6d", glass="#ff9fb0", hull2="#fb7185",
                metal="#4a3a42", panel=1.2)
    k.loft([(-2.1, oct_sec(0.05, 0.05, 0.04)), (-1.5, oct_sec(0.26, 0.18, 0.13)), (-0.5, oct_sec(0.46, 0.32, 0.2)),
            (0.6, oct_sec(0.56, 0.36, 0.22)), (1.3, oct_sec(0.62, 0.34, 0.22))], mat=P["hull"])
    k.sphere(0.15, (0, -0.85, 0.28), P["glass"], scale=(1, 2.6, 0.8))
    for sx in (-1, 1):
        k.wing(chord(sx * 0.45, -0.5, 0.95, 0.02, 0.18), chord(sx * 2.25, 0.75, 1.25, -0.08, 0.05), P["hull"])
        k.bar((sx * 0.5, -0.45, 0.12), (sx * 2.25, 0.73, 0.0), 0.08, 0.04, P["hull2"], 0)
        k.wing(chord(sx * 2.0, 0.55, 1.2, -0.05, 0.05), chord(sx * 2.45, 1.05, 1.35, 0.25, 0.02), P["dark"])
        _claw(k, P, sx * 0.42, -0.8, sx, 1.6, 0.17, 9)
        _claw(k, P, sx * 0.75, -0.3, sx, 1.05, 0.12, 12)
        engine(k, P, sx * 0.45, 1.2, 0.0, 0.38, 0.6, 1.4)
        lights(k, P, [(sx * 2.42, 1.2, 0.25)], 0.05)
    for i in range(6):  # kill tally: port wing only
        k.box((0.06, 0.2, 0.02), (-1.0 - i * 0.13 - (0.08 if i == 5 else 0), 0.35 + i * 0.07, 0.1),
              (0, 0, 30), P["accent"], 0)
    k.bar((0.15, -1.4, 0.2), (0.55, 0.9, 0.3), 0.09, 0.03, P["hull2"], 0)
    k.bar((0.32, -1.1, 0.2), (0.6, 0.4, 0.3), 0.05, 0.03, P["accent"], 0)
    vents(k, P, 0, 0.5, None, 0.3, 0.35, 5, glow=True)
    greeble_field(k, P, 0.05, 0.4, -0.4, 1.0, 10, size=(0.04, 0.1))


def build_anvil_gate(k):
    """B.S.V. Anvil Gate: riveted orange slab gate, hazard-striped shield plates, huge siege cannon."""
    P = palette("#c85a14", "#3a3d44", dark="#16171a", glow="#ff8a2a", glass="#ffc27a", hull2="#9a4612",
                metal="#5d5a57", panel=1.0, wear=1.8)
    haz = mat_hazard("Haz", "#f5b301", "#17171a", 7.0)
    steel = mat_paint("Steel", "#3d4048", panel=1.4, wear=2.0)
    k.box((2.2, 2.6, 0.7), (0, 0.4, 0.0), mat=P["hull"], taper=(0.85, 0.92), bevel=0.05)
    k.box((3.2, 0.9, 0.6), (0, 1.35, -0.05), mat=steel, taper=(0.9, 0.85), bevel=0.05)
    slabs = [((0, -1.35), (2.4, 0.55, 0.8), 0, (2, -1)), ((-1.55, -1.05), (1.3, 0.5, 0.7), -14, (-2, 3)),
             ((1.55, -1.05), (1.3, 0.5, 0.7), 14, (1, -3))]
    for (x, y), size, yaw, (tx, ty) in slabs:
        ob = k.box(size, (x, y, 0.1), (tx, ty, yaw), P["hull2"], 0.04, taper=(0.92, 0.75))
        ob.rotation_euler = (math.radians(tx), math.radians(ty), math.radians(yaw))
        fx, fy = math.sin(math.radians(yaw)) * 0, -size[1] * 0.44
        k.box((size[0] * 0.98, 0.12, 0.3), (x + fx, y + fy, 0.2), (0, 0, yaw), haz, 0.01)
        n = int(size[0] / 0.16)
        ca, sa = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
        for i in range(n):
            ox = (i - (n - 1) / 2) * 0.16
            for oy in (-0.1, 0.12):
                lights(k, P, [(x + ox * ca - oy * sa, y + ox * sa + oy * ca, 0.5)], 0.028, P["metal"])
    k.box((0.7, 0.75, 0.6), (0, -1.0, 0.25), mat=steel, bevel=0.04)
    k.cyl_y(0.3, 2.4, (0, -2.0, 0.35), steel, 20, 0.02, r2=0.36)
    for i in range(3):
        k.cyl_y(0.4, 0.14, (0, -2.6 + i * 0.5, 0.35), P["hull2"], 20, 0.01)
    k.box((0.95, 0.4, 0.5), (0, -3.25, 0.35), mat=P["dark"], bevel=0.04)
    for sx in (-1, 1):
        k.box((0.12, 0.3, 0.3), (sx * 0.5, -3.25, 0.35), mat=P["glow"], bevel=0)
    k.sphere(0.2, (0, -3.47, 0.35), P["glow"], seg=16, surf=False)
    k.box((0.7, 0.6, 0.35), (0, 0.9, 0.55), mat=P["dark"], taper=(0.8, 0.8))
    k.box((0.55, 0.04, 0.05), (0, 0.6, 0.72), mat=P["glass"], bevel=0)
    for sx in (-1, 1):
        turret(k, P, sx * 0.7, -0.05, None, 0.28, 2, 0.55, heavy=True)
        for ex in (0.5, 1.2):
            engine(k, P, sx * ex, 1.75, 0.0, 0.26, 0.4, 0.7, mat=steel)
        vents(k, P, sx * 1.3, 1.3, None, 0.4, 0.4, 5, glow=True)
        k.box((0.5, 0.3, 0.4), (sx * 1.4, 0.4, 0.0), mat=haz, taper=(0.8, 0.9))
        antenna(k, P, sx * 0.45, 1.25, None, 0.35)
    plate_field(k, P, 0.1, 1.05, -0.8, 1.6, 3, 6, [P["hull"], P["hull2"], steel], thick=0.07, skip=0.25,
                yaw_jitter=4)
    greeble_field(k, P, 0.1, 1.0, -0.6, 1.6, 20, size=(0.07, 0.16))


def _diamond(w, h):
    return [(-w, 0.0), (0.0, h), (w, 0.0), (0.0, -h)]


def build_obsidian_fang(k):
    """O.D.S. Obsidian Fang: faceted black stealth hull, twin fang prongs, violet circuit traces."""
    P = palette("#141119", "#2b2236", dark="#09080c", glow="#e879f9", glass="#f0abfc", hull2="#1d1824",
                metal="#3a3444", panel=0.8, wear=0.3)
    obs = mat_paint("Obsidian", "#121016", panel=0.6, wear=0.2, grime=0.4, metallic=0.7, rough=0.22,
                    seam_depth=0.4)
    k.prism(mirror_pts([(0.3, -1.6), (0.95, 0.1), (0.85, 1.4), (0.35, 1.8)]), 0.55, (0, 0, 0), mat=obs,
            bevel=0.008, top_scale=0.42)
    k.prism(mirror_pts([(0.12, -1.0), (0.4, 0.2), (0.3, 1.0)]), 0.3, (0, 0, 0.32), mat=P["hull2"], bevel=0.006,
            top_scale=0.4)
    k.box((0.14, 0.5, 0.06), (0, -0.55, 0.42), mat=P["glass"], bevel=0.01, taper=(0.5, 0.8))
    for sx in (-1, 1):
        k.loft([(-1.4, _diamond(0.2, 0.16)), (0.0, _diamond(0.15, 0.12))], loc=(sx * 0.55, -1.0, 0.0),
               rot=(0, 0, sx * -6), mat=obs, bevel=0.006)
        k.loft([(-1.3, _diamond(0.02, 0.02)), (0.0, _diamond(0.2, 0.16))], loc=(sx * 0.42, -2.35, 0.0),
               rot=(0, 0, sx * 16), mat=obs, bevel=0.004)
        conduit(k, P, (sx * 0.6, -1.0, 0.17), (sx * 0.47, -2.3, 0.15), 0.035)
        conduit(k, P, (sx * 0.47, -2.3, 0.14), (sx * 0.12, -3.5, 0.03), 0.025)
        k.prism([(sx * 0.85, -0.3), (sx * 2.5, 0.85), (sx * 2.6, 1.3), (sx * 0.85, 1.15)][::sx], 0.08, (0, 0, 0.0),
                mat=obs, bevel=0.005, top_scale=0.85)
        k.prism([(sx * 2.1, 0.7), (sx * 2.9, 1.6), (sx * 2.55, 1.35)][::sx], 0.06, (0, 0, 0.02), mat=P["hull2"],
                bevel=0.004)
        conduit(k, P, (sx * 0.9, -0.25, 0.06), (sx * 2.5, 0.87, 0.06), 0.035)
        conduit(k, P, (sx * 1.3, 0.5, 0.06), (sx * 1.3, 1.1, 0.06), 0.025)
        conduit(k, P, (sx * 1.3, 0.5, 0.06), (sx * 1.8, 0.5, 0.06), 0.025)
        k.box((0.36, 0.14, 0.12), (sx * 0.45, 1.72, 0.0), mat=P["dark"], bevel=0.01)
        k.box((0.3, 0.04, 0.06), (sx * 0.45, 1.8, 0.02), mat=P["glow"], bevel=0)
        lights(k, P, [(sx * 2.6, 1.32, 0.05)], 0.04)
        for path in (((0.18, -0.9), (0.18, -0.4), (0.42, -0.4), (0.42, 0.3)),
                     ((0.55, 0.5), (0.3, 0.5), (0.3, 1.2), (0.55, 1.45))):
            pts = []
            for x, y in path:
                s = k.surface(sx * x, y)
                pts.append((sx * x, y, (s[0] if s else 0.2) + 0.01))
            for a, b in zip(pts, pts[1:]):
                conduit(k, P, a, b, 0.028)
    k.sphere(0.07, (0, 0.6, 0.3), P["glow"], seg=12, surf=False)
    greeble_field(k, P, 0.1, 0.5, 0.6, 1.5, 6, size=(0.04, 0.08))


RIVALS = {
    "rival_red_talon": (build_red_talon, 0.66),
    "rival_anvil_gate": (build_anvil_gate, 0.72),
    "rival_obsidian_fang": (build_obsidian_fang, 0.68),
}
