"""
Surface detailing for STARFORGE flagships and modular parts.

Hulls get a symmetric, raycast-placed greeble pass whose density grows with tier
(armor plates, vents with slats, bolt caps, conduits with clamps, sensor pucks,
antenna masts, dorsal spine plates and lit window strips along the flanks).
Modules get hand-placed per-family hardware that grows with the part level.

All placement happens in final ship space (after bake_ships applies its tier scale),
so attach positions and silhouettes stay compatible with the original GLBs.
"""
import math
import random

import bpy
from mathutils import Matrix, Vector

from bake_utils import add_box, add_cone, add_cylinder

UP = Vector((0.0, 0.0, 1.0))
FWD = Vector((0.0, 1.0, 0.0))
BLOCKED_MATS = ("glow", "cockpit", "glass", "nav", "inkoutline", "trim")


# ------------------------------------------------------------------ helpers

def surface_frame(normal: Vector) -> Matrix:
    """Rotation whose local Z follows the surface normal and local Y follows the ship's nose."""
    z = normal.normalized()
    x = FWD.cross(z)
    if x.length < 1e-4:
        x = Vector((1.0, 0.0, 0.0))
    x.normalize()
    y = z.cross(x).normalized()
    return Matrix((x, y, z)).transposed()


def place(obj, loc: Vector, frame: Matrix, local_offset=(0.0, 0.0, 0.0), local_rot=(0.0, 0.0, 0.0)):
    from mathutils import Euler

    off = frame @ Vector(local_offset)
    rot = frame @ Euler(local_rot).to_matrix()
    obj.matrix_world = Matrix.Translation(loc + off) @ rot.to_4x4()
    return obj


def _mat_name(obj) -> str:
    mat = obj.active_material if obj else None
    return mat.name.lower() if mat else ""


def _allowed(obj) -> bool:
    name = _mat_name(obj)
    return bool(name) and not any(b in name for b in BLOCKED_MATS)


def _is_body(obj) -> bool:
    name = _mat_name(obj)
    return "hullmain" in name or "hullsecondary" in name


class _Caster:
    """Ray caster against the current scene with ink outlines hidden."""

    def __init__(self):
        self.hidden = []
        for obj in bpy.context.scene.objects:
            if obj.type != 'MESH':
                continue
            for mod in obj.modifiers:
                if mod.name == "InkOutline" and mod.show_viewport:
                    mod.show_viewport = False
                    self.hidden.append(mod)
        bpy.context.view_layer.update()
        self.depsgraph = bpy.context.evaluated_depsgraph_get()
        self.scene = bpy.context.scene

    def cast(self, origin, direction):
        hit, loc, nrm, _idx, obj, _mtx = self.scene.ray_cast(self.depsgraph, Vector(origin), Vector(direction))
        if not hit:
            return None
        return loc.copy(), nrm.copy(), obj

    def restore(self):
        for mod in self.hidden:
            mod.show_viewport = True


def _scene_bounds():
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        for corner in obj.bound_box:
            w = obj.matrix_world @ Vector(corner)
            for i in range(3):
                mins[i] = min(mins[i], w[i])
                maxs[i] = max(maxs[i], w[i])
    return mins, maxs


# ------------------------------------------------------------------ hull greebles

def _greeble(kind, side, loc, frame, s, rnd, m, tag):
    """Builds one greeble cluster; `side` is -1/1 for nav colour choice."""
    if kind == "plate":
        w, l = rnd.uniform(0.20, 0.40) * s, rnd.uniform(0.30, 0.66) * s
        o = add_box(f"GrbPlate_{tag}", (w, l, 0.028 * s), mat=m["sec"], bevel=0.008)
        place(o, loc, frame, (0, 0, 0.004 * s))
        cap = add_cylinder(f"GrbPlateBolt_{tag}", 0.018 * s, 0.02 * s, 8, mat=m["trim"], bevel=0.0)
        place(cap, loc, frame, (w * 0.36, l * 0.4, 0.022 * s))
    elif kind == "vent":
        o = add_box(f"GrbVent_{tag}", (0.18 * s, 0.28 * s, 0.034 * s), mat=m["dark"], bevel=0.006)
        place(o, loc, frame, (0, 0, 0.006 * s))
        for i in range(4):
            slat = add_box(f"GrbSlat_{tag}_{i}", (0.15 * s, 0.022 * s, 0.018 * s), mat=m["trim"], bevel=0.0)
            place(slat, loc, frame, (0, (-0.09 + i * 0.06) * s, 0.026 * s), (math.radians(-28), 0, 0))
    elif kind == "cap":
        r = rnd.uniform(0.045, 0.075) * s
        o = add_cylinder(f"GrbCap_{tag}", r, 0.05 * s, 12, mat=m["trim"], bevel=0.006)
        place(o, loc, frame, (0, 0, 0.012 * s))
        core = add_cylinder(f"GrbCapCore_{tag}", r * 0.55, 0.02 * s, 10, mat=m["dark"], bevel=0.0)
        place(core, loc, frame, (0, 0, 0.04 * s))
    elif kind == "conduit":
        length = rnd.uniform(0.42, 0.78) * s
        o = add_cylinder(f"GrbPipe_{tag}", 0.022 * s, length, 10, mat=m["dark"], bevel=0.0)
        place(o, loc, frame, (0, 0, 0.024 * s), (math.radians(90), 0, 0))
        for i in (-1, 1):
            clamp = add_box(f"GrbClamp_{tag}_{i}", (0.07 * s, 0.035 * s, 0.05 * s), mat=m["trim"], bevel=0.004)
            place(clamp, loc, frame, (0, i * length * 0.34, 0.022 * s))
    elif kind == "sensor":
        o = add_cylinder(f"GrbSensor_{tag}", 0.07 * s, 0.035 * s, 14, mat=m["dark"], bevel=0.008)
        place(o, loc, frame, (0, 0, 0.012 * s))
        dome = add_cone(f"GrbSensorDome_{tag}", 0.05 * s, 0.018 * s, 0.035 * s, 12, mat=m["trim"], bevel=0.004)
        place(dome, loc, frame, (0, 0, 0.044 * s))
        lens = add_box(f"GrbSensorLens_{tag}", (0.03 * s, 0.02 * s, 0.012 * s), mat=m["glow"], bevel=0.0)
        place(lens, loc, frame, (0, 0.04 * s, 0.038 * s))
    elif kind == "antenna":
        base = add_cylinder(f"GrbAntBase_{tag}", 0.045 * s, 0.04 * s, 10, mat=m["dark"], bevel=0.005)
        place(base, loc, frame, (0, 0, 0.012 * s))
        mast_h = 0.34 * s
        tilt = math.radians(-24)
        mast = add_cylinder(f"GrbAntMast_{tag}", 0.012 * s, mast_h, 8, mat=m["trim"], bevel=0.0)
        place(mast, loc, frame, (0, -math.sin(-tilt) * mast_h * 0.5, math.cos(tilt) * mast_h * 0.5 + 0.02 * s), (tilt, 0, 0))
        tip = add_box(f"GrbAntTip_{tag}", (0.03 * s, 0.03 * s, 0.03 * s), mat=m["nav_l"] if side < 0 else m["nav_r"], bevel=0.0)
        place(tip, loc, frame, (0, -math.sin(-tilt) * mast_h, math.cos(tilt) * mast_h + 0.02 * s))


def _window_runs(caster, tier, s, bounds, m):
    mins, maxs = bounds
    rnd = random.Random(4049 * tier)
    runs = 1 + tier // 3
    made = 0
    tries = 0
    taken = []
    while made < runs and tries < 60:
        tries += 1
        y0 = rnd.uniform(mins.y * 0.45, maxs.y * 0.65)
        if any(abs(y0 - t) < 0.5 * s for t in taken):
            continue
        z_probe = None
        for z in (0.16, 0.10, 0.04, 0.22, -0.02):
            hit = caster.cast((maxs.x + 1.0, y0, z * s / 0.84), (-1, 0, 0))
            if hit and hit[1].x > 0.55 and _is_body(hit[2]):
                z_probe = z * s / 0.84
                break
        if z_probe is None:
            continue
        count = 4 + tier // 2
        spacing = 0.12 * s
        placed_any = False
        for i in range(count):
            y = y0 - i * spacing
            for side in (1, -1):
                hit = caster.cast((side * (maxs.x + 1.0), y, z_probe), (-side, 0, 0))
                if not hit or abs(hit[1].x) < 0.5 or not _is_body(hit[2]):
                    continue
                loc, nrm, _obj = hit
                win = add_box(f"Window_{tier}_{made}_{i}_{side}", (0.032 * s, 0.07 * s, 0.014 * s), mat=m["glow"], bevel=0.0)
                place(win, loc, surface_frame(nrm), (0, 0, 0.002 * s))
                placed_any = True
        if placed_any:
            taken.append(y0)
            made += 1


def _spine_plates(caster, tier, s, bounds, m):
    if tier < 5:
        return
    mins, maxs = bounds
    segs = 2 + (tier - 5)
    span = (maxs.y - mins.y) * 0.55
    start = mins.y + (maxs.y - mins.y) * 0.18
    for i in range(segs):
        y = start + span * (i + 0.5) / segs
        hit = caster.cast((0.0, y, maxs.z + 1.0), (0, 0, -1))
        if not hit or hit[1].z < 0.8 or not _allowed(hit[2]) or "trim" in _mat_name(hit[2]):
            continue
        loc, nrm, _obj = hit
        plate = add_box(f"SpinePlate_{i}", (0.34 * s, span / segs * 0.86, 0.045 * s), mat=m["dark"], bevel=0.012)
        place(plate, loc, surface_frame(nrm), (0, 0, 0.01 * s))
        ridge = add_box(f"SpineRidge_{i}", (0.08 * s, span / segs * 0.70, 0.03 * s), mat=m["trim"], bevel=0.006)
        place(ridge, loc, surface_frame(nrm), (0, 0, 0.042 * s))


def add_hull_greebles(tier, s, m_hull, m_sec, m_trim, m_dark, m_glow, m_nav_l, m_nav_r):
    """Symmetric greeble pass on top faces; density and variety grow with tier."""
    m = {"hull": m_hull, "sec": m_sec, "trim": m_trim, "dark": m_dark, "glow": m_glow, "nav_l": m_nav_l, "nav_r": m_nav_r}
    caster = _Caster()
    bounds = _scene_bounds()
    mins, maxs = bounds
    rnd = random.Random(7919 * tier)

    kinds = ["plate", "plate", "vent", "cap", "conduit"]
    if tier >= 2:
        kinds += ["sensor", "vent"]
    if tier >= 4:
        kinds += ["plate", "conduit", "cap"]

    target = 7 + tier * 4
    placed = []
    antennas = 0
    tries = 0
    while len(placed) < target and tries < target * 40:
        tries += 1
        x = rnd.uniform(0.14, maxs.x * 0.92)
        y = rnd.uniform(mins.y * 0.92, maxs.y * 0.92)
        hit_r = caster.cast((x, y, maxs.z + 1.0), (0, 0, -1))
        if not hit_r or hit_r[1].z < 0.86 or not _allowed(hit_r[2]):
            continue
        hit_l = caster.cast((-x, y, maxs.z + 1.0), (0, 0, -1))
        if not hit_l or hit_l[1].z < 0.86 or not _allowed(hit_l[2]) or abs(hit_l[0].z - hit_r[0].z) > 0.03:
            continue
        if any((Vector((x, y)) - p).length < 0.34 * s for p in placed):
            continue
        kind = rnd.choice(kinds)
        if tier >= 3 and antennas < 1 + tier // 5 and y < 0 and rnd.random() < 0.35:
            kind = "antenna"
            antennas += 1
        placed.append(Vector((x, y)))
        tag = f"{len(placed)}"
        state = rnd.getstate()
        for side, (loc, nrm, _obj) in ((1, hit_r), (-1, hit_l)):
            rnd.setstate(state)  # identical cluster on both sides
            _greeble(kind, side, loc, surface_frame(nrm), s, rnd, m, f"{tag}_{side}")

    _window_runs(caster, tier, s, bounds, m)
    _spine_plates(caster, tier, s, bounds, m)
    caster.restore()


# ------------------------------------------------------------------ nozzle detail

def add_nozzle_detail(name, loc, radius, length, m_dark, m_trim, m_glow):
    """Inner stator ring, radial vanes and exterior heat-sink fins for build_turbine_nozzle."""
    x, y, z = loc
    exit_y = y - length * 0.52
    bpy.ops.mesh.primitive_torus_add(major_radius=radius * 0.80, minor_radius=radius * 0.06, major_segments=24, minor_segments=8, location=(x, exit_y - length * 0.02, z), rotation=(math.radians(90), 0, 0))
    ring = bpy.context.active_object
    ring.name = f"{name}_InnerRing"
    ring.data.materials.append(m_trim)
    for i in range(6):
        ang = i * math.pi / 3
        add_box(f"{name}_Vane_{i}", (radius * 0.08, length * 0.05, radius * 0.62), loc=(x + math.cos(ang) * radius * 0.36, exit_y + length * 0.03, z + math.sin(ang) * radius * 0.36), rot=(0, math.pi / 2 - ang, 0), mat=m_dark, bevel=0.0)
    for i in range(8):
        ang = i * math.pi / 4 + math.pi / 8
        add_box(f"{name}_Fin_{i}", (radius * 0.07, length * 0.42, radius * 0.20), loc=(x + math.cos(ang) * radius * 1.16, y + length * 0.06, z + math.sin(ang) * radius * 1.16), rot=(0, math.pi / 2 - ang, 0), mat=m_dark, bevel=0.004)
    _ = m_glow


# ------------------------------------------------------------------ module detail

def _torus(name, major, minor, loc, rot, mat, seg=24):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=seg, minor_segments=8, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_module_detail(family, level, m_steel, m_dark, m_accent, m_glow):
    L = level
    X90 = (math.radians(90), 0, 0)

    if family == "turret":
        for sx in (-1, 1):
            bx, by = sx * (0.98 + L * 0.08), 0.08
            add_box(f"TurBase_{sx}", (0.44 + L * 0.05, 0.64 + L * 0.06, 0.05), loc=(bx, by + 0.04, 0.19), mat=m_dark, bevel=0.012)
            add_box(f"TurAmmo_{sx}", (0.10, 0.22, 0.10), loc=(bx + sx * (0.20 + L * 0.02), by - 0.04, 0.30), mat=m_steel, bevel=0.01)
            add_box(f"TurFeed_{sx}", (0.04, 0.12, 0.04), loc=(bx + sx * (0.15 + L * 0.02), by + 0.08, 0.34), mat=m_dark, bevel=0.0)
            add_box(f"TurSight_{sx}", (0.05, 0.04, 0.03), loc=(bx - sx * 0.09, by + 0.33 + L * 0.03, 0.43), mat=m_glow, bevel=0.0)
            for i in range(L):
                add_box(f"TurFin_{sx}_{i}", (0.26 + L * 0.04, 0.02, 0.07), loc=(bx, by - 0.17 - i * 0.05, 0.36), mat=m_dark, bevel=0.0)
            barrels = [-0.065, 0.065] if L < 3 else [-0.10, 0.0, 0.10]
            for bi, boff in enumerate(barrels):
                add_cylinder(f"TurShroud_{sx}_{bi}", 0.048 + L * 0.006, 0.16, 12, loc=(bx + boff, by + 0.40 + L * 0.06, 0.35), rot=X90, mat=m_dark, bevel=0.004)

    elif family == "missile":
        for sx in (-1, 1):
            px = sx * (1.36 + L * 0.14)
            pw, pl = 0.34 + L * 0.05, 0.88 + L * 0.12
            for r in range(L + 1):
                for row in range(3):
                    add_box(f"MslCell_{sx}_{r}_{row}", (0.05, 0.12, 0.02), loc=(px + sx * (-0.07 + r * 0.055), -0.26 + (row - 1) * pl * 0.28, 0.30), mat=m_dark, bevel=0.0)
            add_box(f"MslRail_{sx}", (0.04, pl * 0.95, 0.06), loc=(px - sx * (pw * 0.5 + 0.02), -0.26, 0.12), mat=m_steel, bevel=0.004)
            add_box(f"MslVent_{sx}", (pw * 0.6, 0.04, 0.12), loc=(px, -0.26 - pl * 0.5 - 0.01, 0.18), mat=m_dark, bevel=0.004)
            add_box(f"MslLamp_{sx}", (0.04, 0.04, 0.03), loc=(px + sx * pw * 0.38, -0.26 - pl * 0.38, 0.30), mat=m_glow, bevel=0.0)

    elif family == "shield":
        for idx, (px, py, pz) in enumerate([(-0.96, 0.72, 0.24), (0.96, 0.72, 0.24), (-1.08, -0.78, 0.24), (1.08, -0.78, 0.24)]):
            sm = 1.0 + (L - 1) * 0.16
            _torus(f"ShdRing_{idx}", 0.14 * sm, 0.016, (px, py, pz + 0.17 * sm), (0, 0, 0), m_accent, 18)
            for bx in (-1, 1):
                add_cylinder(f"ShdBolt_{idx}_{bx}", 0.022, 0.03, 8, loc=(px + bx * 0.07 * sm, py - 0.15 * sm, pz + 0.085 * sm), mat=m_steel, bevel=0.0)
            if L >= 3:
                add_cone(f"ShdSpike_{idx}", 0.04, 0.005, 0.18, 6, loc=(px, py, pz + 0.30 * sm), mat=m_glow, bevel=0.0)

    elif family == "mining":
        for sx in (-1, 1):
            ax = sx * (0.42 + L * 0.06)
            ay = 1.48 + L * 0.10
            al = 0.94 + L * 0.16
            add_cylinder(f"MinJoint_{sx}", 0.11, 0.22, 14, loc=(ax - sx * math.sin(math.radians(10)) * al * 0.5, ay - al * 0.5, 0.16), rot=(0, math.radians(90), 0), mat=m_dark, bevel=0.008)
            add_cylinder(f"MinCable_{sx}", 0.022, al * 0.9, 8, loc=(ax + sx * 0.09, ay, 0.24), rot=(math.radians(90), 0, sx * math.radians(10)), mat=m_dark, bevel=0.0)
            tip_y = 2.02 + L * 0.18
            for k in range(L):
                _torus(f"MinRing_{sx}_{k}", 0.09 + L * 0.018 - k * 0.012, 0.014, (sx * (0.33 + L * 0.05), tip_y - 0.16 + k * 0.08, 0.18), X90, m_accent, 16)

    elif family == "armor":
        for sx in (-1, 1):
            px = sx * (1.10 + L * 0.10)
            rot = (0, 0, sx * math.radians(-12))
            pl = 1.50 + L * 0.18
            add_box(f"ArmLayer_{sx}", (0.18 + L * 0.03, pl * 0.78, 0.05), loc=(px, -0.22, 0.30), rot=rot, mat=m_accent if L == 3 else m_dark, bevel=0.01)
            if L >= 2:
                add_box(f"ArmLayer2_{sx}", (0.12 + L * 0.02, pl * 0.52, 0.04), loc=(px, -0.22, 0.345), rot=rot, mat=m_steel, bevel=0.008)
            ca, sa = math.cos(rot[2]), math.sin(rot[2])
            for k in range(4 + L):
                ly = -pl * 0.42 + k * (pl * 0.84 / (3 + L))
                for lx in (-0.1, 0.1):
                    wx, wy = px + lx * ca - ly * sa, -0.22 + lx * sa + ly * ca
                    add_cylinder(f"ArmRivet_{sx}_{k}_{lx}", 0.016, 0.02, 6, loc=(wx, wy, 0.29), mat=m_steel, bevel=0.0)

    elif family == "engine":
        for sx in (-1, 1):
            ex = sx * (0.82 + L * 0.12)
            ey = -1.68 - L * 0.08
            el = 0.92 + L * 0.14
            r = 0.20 + L * 0.03
            add_box(f"EngPylon_{sx}", (0.10, el * 0.55, 0.16), loc=(ex - sx * r * 1.05, ey + el * 0.05, 0.08), mat=m_steel, bevel=0.01)
            _torus(f"EngIntake_{sx}", r * 1.22, 0.026, (ex, ey + el * 0.48, 0.04), X90, m_accent, 20)
            add_box(f"EngLamp_{sx}", (0.03, 0.06, 0.03), loc=(ex, ey + el * 0.1, 0.04 + r * 1.22), mat=m_glow, bevel=0.0)

    elif family == "radar":
        add_cylinder("RadMast", 0.035, 0.22, 10, loc=(0, -0.78, 0.72), mat=m_steel, bevel=0.0)
        add_cone("RadDish", 0.34 + L * 0.08, 0.07, 0.10, 24, loc=(0, -0.78, 0.86), rot=(math.radians(-25), 0, 0), mat=m_steel, bevel=0.006)
        add_cylinder("RadHorn", 0.018, 0.18, 8, loc=(0, -0.74, 0.96), rot=(math.radians(-25), 0, 0), mat=m_dark, bevel=0.0)
        add_box("RadFeed", (0.04, 0.04, 0.04), loc=(0, -0.70, 1.05), mat=m_glow, bevel=0.0)
        if L >= 2:
            add_cylinder("RadAuxMast", 0.022, 0.16, 8, loc=(0.30, -0.98, 0.66), mat=m_steel, bevel=0.0)
            add_cone("RadAuxDish", 0.12, 0.03, 0.05, 14, loc=(0.30, -0.98, 0.76), rot=(math.radians(-20), math.radians(20), 0), mat=m_accent, bevel=0.0)
        if L >= 3:
            add_box("RadBar", (0.9, 0.05, 0.04), loc=(0, -0.78, 0.62), mat=m_dark, bevel=0.004)
            for sx in (-1, 1):
                add_box(f"RadBarTip_{sx}", (0.05, 0.05, 0.05), loc=(sx * 0.45, -0.78, 0.62), mat=m_glow, bevel=0.0)

    elif family == "drone":
        offsets = [(-2.25, 0.35), (2.25, 0.35)]
        if L >= 2:
            offsets += [(-2.55, -0.85), (2.55, -0.85)]
        if L >= 3:
            offsets += [(-1.75, 1.48), (1.75, 1.48)]
        for i, (dx, dy) in enumerate(offsets):
            add_box(f"DrnCanopy_{i}", (0.06, 0.12, 0.04), loc=(dx, dy + 0.06, 0.34), mat=m_glow, bevel=0.0)
            for ex in (-1, 1):
                add_cylinder(f"DrnPod_{i}_{ex}", 0.035, 0.16, 8, loc=(dx + ex * 0.13, dy - 0.12, 0.27), rot=X90, mat=m_dark, bevel=0.0)
                add_box(f"DrnTip_{i}_{ex}", (0.03, 0.08, 0.05), loc=(dx + ex * 0.23, dy - 0.06, 0.27), mat=m_steel, bevel=0.0)

    elif family == "lance":
        bl = 1.65 + L * 0.25
        by = 1.92 + L * 0.18
        r = 0.08 + L * 0.015
        for ci in range(L + 2):
            add_box(f"LncFin_{ci}", (0.30 + L * 0.04, 0.02, 0.20), loc=(0, 1.38 + ci * 0.34 + 0.17, 0.46), mat=m_dark, bevel=0.0)
        _torus("LncMuzzle", r * 1.5, 0.022, (0, by + bl * 0.5, 0.46), X90, m_accent, 20)
        for sx in (-1, 1):
            add_box(f"LncStrut_{sx}", (0.05, 0.5, 0.05), loc=(sx * 0.12, 1.15 + L * 0.12, 0.36), rot=(math.radians(18), 0, 0), mat=m_steel, bevel=0.004)

    elif family == "capacitor":
        for sx in (-1, 1):
            cx = sx * (0.76 + L * 0.06)
            dl = 0.92 + L * 0.14
            rr = 0.15 + L * 0.02
            for e in (-1, 1):
                add_cylinder(f"CapEnd_{sx}_{e}", rr * 1.12, 0.06, 14, loc=(cx, -0.78 + e * dl * 0.5, 0.36), rot=X90, mat=m_steel, bevel=0.006)
            add_box(f"CapCable_{sx}", (abs(cx) - 0.2, 0.05, 0.05), loc=(sx * (abs(cx) * 0.5 + 0.1), -0.78, 0.28), mat=m_dark, bevel=0.0)
            add_box(f"CapWarn_{sx}", (0.10, dl * 0.35, 0.02), loc=(cx, -0.78, 0.36 + rr + 0.01), mat=m_accent, bevel=0.0)

    elif family == "cargo_pod":
        for sx in (-1, 1):
            px = sx * (1.68 + L * 0.10)
            pw, pl = 0.38 + L * 0.05, 0.96 + L * 0.14
            for k in range(3 + L):
                y = -0.58 - pl * 0.42 + k * (pl * 0.84 / (2 + L))
                add_box(f"CrgRib_{sx}_{k}", (pw + 0.03, 0.035, 0.29), loc=(px, y, 0.06), mat=m_dark, bevel=0.0)
            add_box(f"CrgClamp_{sx}", (0.22, 0.20, 0.08), loc=(px - sx * (pw * 0.5 + 0.08), -0.58, 0.06), mat=m_steel, bevel=0.008)
            add_box(f"CrgLamp_{sx}", (0.05, 0.05, 0.03), loc=(px, -0.58 + pl * 0.42, 0.21), mat=m_glow, bevel=0.0)

    elif family == "point_def":
        for sx in (-1, 1):
            px = sx * (0.64 + L * 0.05)
            r = 0.14 + L * 0.02
            _torus(f"PdRing_{sx}", r * 1.12, 0.02, (px, 1.05, 0.25), (0, 0, 0), m_dark, 18)
            add_cylinder(f"PdDrum_{sx}", 0.07, 0.16, 12, loc=(px + sx * r * 0.9, 0.92, 0.30), rot=(0, math.radians(90), 0), mat=m_steel, bevel=0.004)
            add_box(f"PdRadar_{sx}", (0.08, 0.04, 0.06), loc=(px, 0.95, 0.40), mat=m_dark, bevel=0.0)

    elif family == "reactor":
        maj = 0.38 + L * 0.06
        add_cylinder("RctCore", 0.12 + L * 0.02, 0.22, 16, loc=(0, -0.32, 0.58), mat=m_glow, bevel=0.0)
        add_cylinder("RctCoreCap", 0.15 + L * 0.02, 0.04, 16, loc=(0, -0.32, 0.70), mat=m_steel, bevel=0.004)
        for i in range(4 + (L - 1) * 2):
            ang = i * 2 * math.pi / (4 + (L - 1) * 2)
            add_box(f"RctSpoke_{i}", (maj, 0.04, 0.04), loc=(math.cos(ang) * maj * 0.5, -0.32 + math.sin(ang) * maj * 0.5, 0.56), rot=(0, 0, ang), mat=m_steel, bevel=0.0)
        for sx in (-1, 1):
            add_box(f"RctConduit_{sx}", (0.05, 0.5, 0.05), loc=(sx * maj * 0.7, -0.62, 0.48), rot=(math.radians(12), 0, 0), mat=m_dark, bevel=0.0)

    elif family == "cloaking":
        for sx in (-1, 1):
            fx = sx * (1.28 + L * 0.08)
            fl = 1.24 + L * 0.16
            ang = sx * math.radians(24)
            for k in range(L + 2):
                t = -0.4 + k * (0.8 / (L + 1))
                lx, ly = -math.sin(ang) * t * fl, math.cos(ang) * t * fl
                add_cylinder(f"ClkNode_{sx}_{k}", 0.03, 0.05, 8, loc=(fx + lx, 0.35 + ly, 0.37), mat=m_glow, bevel=0.0)
            add_box(f"ClkPad_{sx}", (0.20, 0.30, 0.04), loc=(fx, 0.35, 0.16), rot=(0, 0, ang), mat=m_dark, bevel=0.006)
