"""
Stronghold buildings B: shield pylon, railgun turret, orbital elevator, rover depot.
Each sits on sk.building_pad (radius 0.84, deck z 0.165) with the v2 camera framing.
"""
import math
import random

from mathutils import Vector

import mega_kit as mk
import prop_kit as pk
import stronghold_kit as sk

TAU = math.tau


# ----------------------------------------------------------------------------- shield pylon

def bake_shield_pylon():
    sk.reset_iso_scene(ortho_scale=2.72, target_z=0.58)
    P = sk.palette()
    acc = sk.hexc('#22d3ee')
    glow = sk.m_emit("ShGlow", acc, 7.0)
    core = sk.m_emit("ShCore", (0.6, 0.97, 1.0), 16.0)
    halo = mk.glow_soft("ShHalo", (0.2, 0.85, 1.0), strength=4.0, power=1.6)
    rim = mk.glow_soft("ShRim", (0.2, 0.85, 1.0), strength=2.5, power=3.0, rim=True)
    z0 = sk.building_pad(P, glow, seed=51)
    mb = sk.MB(51)
    R6 = 0.0
    # hex emitter base with three capacitor banks
    sk.frustum(mb, 6, 0.48, 0.4, z0, z0 + 0.12, P["hull_dark"], R6)
    sk.frustum(mb, 6, 0.38, 0.3, z0 + 0.12, z0 + 0.22, P["hull_mid"], R6)
    mb.ring(0.3, 0.34, 0.015, 6, mat=glow, m=sk.mtx((0, 0, z0 + 0.225)))
    for k in range(3):
        a = math.pi / 6 + k * TAU / 3
        c, s = math.cos(a), math.sin(a)
        cx, cy = c * 0.52, s * 0.52
        mb.cyl(0.1, 0.03, 16, loc=(cx, cy, z0 + 0.015), mat=P["hull_dark"])
        for j, zz in enumerate((0.07, 0.13, 0.19)):
            mb.cyl(0.075, 0.05, 20, loc=(cx, cy, z0 + zz), mat=P["white"])
            mb.ring(0.075, 0.082, 0.012, 20, mat=glow, m=sk.mtx((cx, cy, z0 + zz + 0.03)))
        mb.cyl(0.04, 0.04, 12, loc=(cx, cy, z0 + 0.25), mat=P["gunmetal"])
        sk.pipe(mb, [(cx, cy, z0 + 0.27), (c * 0.42, s * 0.42, z0 + 0.3), (c * 0.2, s * 0.2, z0 + 0.32)], 0.016,
                P["gold"], P["steel"])
    # three swept emitter blades around a tapered mast
    mb.cyl(0.1, 0.8, 24, loc=(0, 0, z0 + 0.6), mat=P["hull_light"], r2=0.06)
    for k in range(3):
        a = -math.pi / 2 + k * TAU / 3
        c, s = math.cos(a), math.sin(a)
        n = Vector((-s, c, 0)) * 0.025
        root = [Vector((c * 0.08, s * 0.08, z0 + 0.22)), Vector((c * 0.3, s * 0.3, z0 + 0.22)),
                Vector((c * 0.2, s * 0.2, 0.75)), Vector((c * 0.05, s * 0.05, 1.0))]
        mb.loft([[tuple(p + n) for p in root], [tuple(p - n) for p in root]], mat=P["hull_mid"])
        edge = [Vector((c * 0.305, s * 0.305, z0 + 0.24)), Vector((c * 0.205, s * 0.205, 0.75)),
                Vector((c * 0.055, s * 0.055, 1.0))]
        for p0, p1 in zip(edge, edge[1:]):
            mb.beam(p0, p1, 0.018, mat=glow)
        for t in (0.25, 0.5, 0.75):
            q = edge[0].lerp(edge[1], t)
            mb.box((0.05, 0.06, 0.02), loc=(q.x * 0.85, q.y * 0.85, q.z), rot=(0, 0, a), mat=P["steel"])
    # stacked emitter rings up the mast
    for i, zz in enumerate((0.62, 0.78, 0.92)):
        r = 0.26 - i * 0.05
        mb.ring(r - 0.03, r, 0.03, 48, mat=P["hull_light"], m=sk.mtx((0, 0, zz)))
        mb.ring(r, r + 0.012, 0.016, 48, mat=glow, m=sk.mtx((0, 0, zz)))
        for k in range(6):
            a = k * TAU / 6 + i * 0.3
            mb.box((0.04, 0.03, 0.05), loc=(math.cos(a) * (r - 0.015), math.sin(a) * (r - 0.015), zz),
                   rot=(0, 0, a), mat=P["gold"])
    # emitter crown: three claw prongs cradling the projector orb
    mb.cyl(0.07, 0.06, 16, loc=(0, 0, 1.02), mat=P["hull_dark"])
    mb.torus(0.1, 0.025, 32, 10, mat=P["steel"], m=sk.mtx((0, 0, 1.06)))  # tesla-style capacitor toroid
    for k in range(3):  # straight emitter rods around the projector
        a = k * TAU / 3 + math.pi / 6
        c, s = math.cos(a), math.sin(a)
        mb.beam((c * 0.1, s * 0.1, 1.04), (c * 0.1, s * 0.1, 1.2), 0.018, mat=P["hull_light"])
        mb.cyl(0.016, 0.03, 8, loc=(c * 0.1, s * 0.1, 1.215), mat=glow)
    mb.finish("Pylon", bevel=0.003)
    pk.uvsphere("Orb", 0.075, loc=(0, 0, 1.15), mat=core, segs=32, rings=16)
    mk.set_ray_glow_only(pk.uvsphere("OrbHalo", 0.13, loc=(0, 0, 1.15), mat=halo, segs=32, rings=16))
    mk.set_ray_glow_only(pk.uvsphere("FieldShell", 0.2, loc=(0, 0, 1.15), mat=rim, segs=32, rings=16,
                                     scale=(1, 1, 0.8)))
    sk.render_asset("bldg_shield_pylon", glow=0.7)


# ----------------------------------------------------------------------------- railgun turret

def bake_railgun_turret():
    sk.reset_iso_scene(ortho_scale=2.72, target_z=0.50)
    P = sk.palette()
    acc = sk.hexc('#f45b69')
    red = sk.m_emit("RgRed", acc, 8.0)
    charge = sk.m_emit("RgCharge", (0.35, 0.85, 1.0), 9.0)
    crimson = sk.m_hull("RgCrimson", (0.5, 0.06, 0.08), (0.2, 0.02, 0.03), metal=0.6, rough=0.35, panel=10.0)
    z0 = sk.building_pad(P, red, seed=61)
    mb = sk.MB(61)
    R8 = math.pi / 8
    # sloped bunker with firing slits, ammo hatch and buttress ribs
    sk.frustum(mb, 8, 0.6, 0.47, z0, z0 + 0.2, P["hull_dark"], R8)
    sk.frustum(mb, 8, 0.47, 0.45, z0 + 0.2, z0 + 0.23, P["hull_mid"], R8)
    for k in range(8):
        a = k * TAU / 8
        c, s = math.cos(a), math.sin(a)
        mb.box((0.05, 0.12, 0.2), loc=(c * 0.55, s * 0.55, z0 + 0.09), rot=(0, 0.55, a), mat=P["steel"])
        am = a + R8
        mb.box((0.012, 0.09, 0.018), loc=(math.cos(am) * 0.53, math.sin(am) * 0.53, z0 + 0.1), rot=(0, 0.58, am),
               mat=red)
    mb.box((0.14, 0.04, 0.09), loc=(0.0, -0.56, z0 + 0.05), rot=(-0.6, 0, 0), mat=P["hazard"])
    # traverse ring (gear teeth) + turntable
    mb.ring(0.33, 0.42, 0.05, 64, mat=P["gold"], m=sk.mtx((0, 0, z0 + 0.255)))
    for k in range(40):
        a = k * TAU / 40
        mb.box((0.02, 0.018, 0.04), loc=(math.cos(a) * 0.425, math.sin(a) * 0.425, z0 + 0.255), rot=(0, 0, a),
               mat=P["gunmetal"])
    mb.cyl(0.34, 0.05, 48, loc=(0, 0, z0 + 0.3), mat=P["hull_mid"])
    # turret housing: angular armoured loft, yawed toward the front-right
    yaw = math.radians(-28)
    T = sk.mtx((0, 0, z0 + 0.32), (0, 0, yaw))

    def sec(x, w, h0, h1):
        return [(x, -w, h0), (x, w, h0), (x, w * 0.8, h1), (x, -w * 0.8, h1)]
    mb.loft([sec(-0.34, 0.24, 0.0, 0.22), sec(0.05, 0.27, 0.0, 0.26), sec(0.26, 0.2, 0.02, 0.16)], mat=crimson, m=T)
    for side in (-1, 1):  # side cheek plates
        mb.loft([[(-0.3, side * 0.27, 0.02), (0.18, side * 0.29, 0.02), (0.14, side * 0.24, 0.24), (-0.28, side * 0.22, 0.22)],
                 [(-0.3, side * 0.3, 0.04), (0.18, side * 0.32, 0.04), (0.14, side * 0.26, 0.22), (-0.28, side * 0.24, 0.2)]],
                mat=P["hull_light"], m=T)
        for i in range(4):  # heat-sink fins at the rear flank
            mb.box((0.012, 0.06, 0.12), m=T @ sk.mtx((-0.3 + i * 0.035, side * 0.3, 0.12)), mat=P["steel"])
    sk.vent_grille(mb, tuple(T @ Vector((-0.2, 0.0, 0.225))), 0.14, 0.18, 6, P["hull_dark"], P["steel"],
                   rot=yaw, hot=red)
    # optics pod + sensor mast
    mb.box((0.12, 0.09, 0.07), m=T @ sk.mtx((0.0, -0.17, 0.3)), mat=P["hull_dark"])
    mb.cyl(0.026, 0.02, 16, m=T @ sk.mtx((0.065, -0.17, 0.3), (0, math.pi / 2, 0)), mat=red)
    sk.antenna(mb, tuple(T @ Vector((-0.24, 0.12, 0.22))), 0.09, P["steel"], red, rungs=1)
    # twin electromagnetic rails: split rails with charged bore, accelerator coils, muzzle shroud
    elev = math.radians(-9)
    for side in (-0.085, 0.085):
        B = T @ sk.mtx((0.18, side, 0.14), (0, elev, 0))
        L = 0.66
        for rail in (-0.026, 0.026):
            mb.box((L, 0.016, 0.06), m=B @ sk.mtx((L / 2, rail, 0)), mat=P["steel"])
        mb.box((L - 0.04, 0.02, 0.022), m=B @ sk.mtx((L / 2, 0, 0)), mat=charge)
        mb.box((0.18, 0.08, 0.09), m=B @ sk.mtx((0.06, 0, 0)), mat=P["hull_mid"])
        for i in range(5):
            mb.ring(0.04, 0.055, 0.03, 16, mat=P["copper"] if i % 2 else P["gunmetal"],
                    m=B @ sk.mtx((0.2 + i * 0.09, 0, 0), (0, math.pi / 2, 0)))
        mb.box((0.07, 0.085, 0.085), m=B @ sk.mtx((L + 0.01, 0, 0)), mat=P["hull_dark"])
        mb.box((0.02, 0.05, 0.03), m=B @ sk.mtx((L + 0.05, 0, 0)), mat=charge)
    # rear ammo/capacitor drum + feed chute
    mb.cyl(0.09, 0.3, 20, m=T @ sk.mtx((-0.38, 0, 0.12), (math.pi / 2, 0, 0)), mat=P["hull_dark"])
    for t in (-0.12, 0.0, 0.12):
        mb.ring(0.09, 0.098, 0.015, 20, mat=red if t == 0 else P["steel"], m=T @ sk.mtx((-0.38, t, 0.12), (math.pi / 2, 0, 0)))
    sk.pipe(mb, [tuple(T @ Vector((-0.3, 0.15, 0.2))), tuple(T @ Vector((-0.1, 0.2, 0.26))),
                 tuple(T @ Vector((0.12, 0.12, 0.2)))], 0.015, P["copper"], P["steel"])
    sk.lights(mb, [tuple(T @ Vector((0.2, -0.22, 0.16))), tuple(T @ Vector((0.2, 0.22, 0.16)))], red, 0.012)
    mb.finish("Turret", bevel=0.003)
    sk.render_asset("bldg_railgun_turret")


# ----------------------------------------------------------------------------- orbital elevator

def bake_orbital_elevator():
    sk.reset_iso_scene(ortho_scale=2.86, target_z=0.70)
    P = sk.palette()
    acc = sk.hexc('#a78bfa')
    violet = sk.m_emit("ElViolet", acc, 7.0)
    tether_m = sk.m_emit("ElTether", (0.75, 0.6, 1.0), 12.0)
    sheath = mk.glow_soft("ElSheath", (0.6, 0.45, 1.0), strength=2.5, power=1.8)
    gold = sk.m_emit("ElGold", (1.0, 0.72, 0.2), 8.0)
    win = sk.m_windows("ElWin", (0.8, 0.7, 1.0), scale=(36, 36, 30), lit=0.85)
    z0 = sk.building_pad(P, violet, seed=71)
    mb = sk.MB(71)
    top = 1.5
    # anchor station: heavy hex collar, buttresses, launch ring
    sk.frustum(mb, 6, 0.6, 0.44, z0, z0 + 0.16, P["hull_dark"], math.pi / 6)
    sk.frustum(mb, 6, 0.44, 0.36, z0 + 0.16, z0 + 0.26, P["hull_mid"], math.pi / 6)
    sk.window_band(mb, 6, 0.4 * math.cos(math.pi / 6), z0 + 0.21, 0.035, win, -math.pi / 6)
    mb.ring(0.24, 0.34, 0.04, 48, mat=P["gold"], m=sk.mtx((0, 0, z0 + 0.28)))
    mb.ring(0.2, 0.25, 0.02, 48, mat=violet, m=sk.mtx((0, 0, z0 + 0.3)))
    # three lattice towers rising to the terminus, braced to the tether
    tops = []
    for k in range(3):
        a = math.pi / 2 + k * TAU / 3
        c, s = math.cos(a), math.sin(a)
        b = (c * 0.3, s * 0.3, z0 + 0.26)
        t = (c * 0.17, s * 0.17, top)
        tops.append(t)
        mk.truss(mb, b, t, 0.07, 18, P["hull_light"], chord=0.01, brace_mat=P["steel"])
        mb.loft([[(c * 0.36 + s * 0.06 * j, s * 0.36 - c * 0.06 * j, z0) for j in (-1, 1)] +
                 [(c * 0.66 - s * 0.05 * j, s * 0.66 + c * 0.05 * j, z0) for j in (1, -1)],
                 [(c * 0.33 + s * 0.05 * j, s * 0.33 - c * 0.05 * j, z0 + 0.3) for j in (-1, 1)] +
                 [(c * 0.38 - s * 0.05 * j, s * 0.38 + c * 0.05 * j, z0 + 0.3) for j in (1, -1)]], mat=P["hull_mid"])
        sk.lights(mb, [(c * 0.64, s * 0.64, z0 + 0.04)], gold, 0.014)
    # accelerator rings with spokes to the towers
    for i, zz in enumerate((0.68, 1.02, 1.32)):
        f = (zz - z0 - 0.26) / (top - z0 - 0.26)
        r = 0.3 + (0.17 - 0.3) * f
        mb.ring(r - 0.035, r + 0.02, 0.05, 48, mat=P["hull_mid"], m=sk.mtx((0, 0, zz)))
        mb.ring(r - 0.04, r - 0.03, 0.03, 48, mat=violet, m=sk.mtx((0, 0, zz)))
        for k in range(3):
            a = math.pi / 2 + k * TAU / 3 + math.pi / 3
            mb.beam((math.cos(a) * 0.05, math.sin(a) * 0.05, zz), (math.cos(a) * (r - 0.03), math.sin(a) * (r - 0.03), zz),
                    0.014, mat=P["steel"])
    # climber pod mid-shaft: lit cabin clamped on the tether
    mb.cyl(0.11, 0.16, 16, loc=(0, 0, 0.89), mat=P["white"])
    mb.cyl(0.112, 0.05, 16, loc=(0, 0, 0.89), mat=win)
    sk.frustum(mb, 16, 0.11, 0.06, 0.97, 1.02, P["hull_mid"])
    sk.frustum(mb, 16, 0.06, 0.11, 0.76, 0.81, P["hull_mid"])
    for k in range(4):
        a = k * TAU / 4
        mb.box((0.03, 0.03, 0.22), loc=(math.cos(a) * 0.115, math.sin(a) * 0.115, 0.89), mat=P["hull_dark"])
    # terminus crown with beacons
    mb.ring(0.12, 0.26, 0.05, 48, mat=P["hull_dark"], m=sk.mtx((0, 0, top)))
    mb.ring(0.2, 0.27, 0.015, 48, mat=gold, m=sk.mtx((0, 0, top + 0.03)))
    for t in tops:
        mb.sphere(0.02, loc=(t[0], t[1], top + 0.05), mat=gold, segs=8, rings=4)
    # cargo containers + loading crane on the apron
    for i, (x, y, rot) in enumerate(((0.46, -0.3, 0.3), (0.52, -0.18, 0.3), (-0.5, -0.28, -0.4))):
        mb.box((0.14, 0.08, 0.07), loc=(x, y, z0 + 0.035), rot=(0, 0, rot),
               mat=(P["hazard"], P["white"], P["hull_light"])[i])
    mb.beam((-0.5, 0.2, z0), (-0.5, 0.2, z0 + 0.36), 0.03, mat=P["hazard"])
    mb.beam((-0.5, 0.2, z0 + 0.36), (-0.32, 0.08, z0 + 0.4), 0.025, mat=P["hazard"])
    mb.beam((-0.32, 0.08, z0 + 0.4), (-0.32, 0.08, z0 + 0.25), 0.005, mat=P["steel"])
    mb.finish("Elevator", bevel=0.003)
    tether = pk.cyl("Tether", 0.022, top - z0 - 0.25, loc=(0, 0, (z0 + 0.25 + top) / 2), mat=tether_m, segs=16, bev=0.0)
    mk.set_ray_glow_only(pk.cyl("Sheath", 0.06, top - z0 - 0.25, loc=(0, 0, (z0 + 0.25 + top) / 2), mat=sheath,
                                segs=24, bev=0.0))
    sk.render_asset("bldg_orbital_elevator", glow=0.7)


# ----------------------------------------------------------------------------- rover depot

def bake_rover_depot():
    sk.reset_iso_scene(ortho_scale=2.72, target_z=0.48)
    P = sk.palette()
    acc = sk.hexc('#34d399')
    glow = sk.m_emit("DpGlow", acc, 7.0)
    bay = sk.m_emit("DpBay", (0.55, 1.0, 0.8), 3.5)
    amber = sk.m_emit("DpAmber", (1.0, 0.62, 0.12), 8.0)
    win = sk.m_windows("DpWin", (0.6, 1.0, 0.8), scale=(30, 30, 30), lit=0.8)
    z0 = sk.building_pad(P, glow, seed=81)
    rnd = random.Random(81)
    mb = sk.MB(81)
    # quonset hangar: half-cylinder vault along X with ribbed arches
    hx, hy, L, R = -0.08, 0.1, 0.78, 0.24
    M = sk.mtx((hx - L / 2, hy, z0), (0, math.pi / 2, 0))
    mb.lathe([(R, 0.0), (R, L)], 32, mat=P["white"], m=M @ sk.mtx((0, 0, 0), (0, 0, math.pi / 2)),
             arc=(0.0, math.pi), cap=False)
    for i in range(7):
        t = i / 6
        mb.torus(R + 0.006, 0.01, 32, 5, mat=P["hull_mid"], m=M @ sk.mtx((0, 0, t * L), (0, 0, math.pi / 2)),
                 arc=(0.0, math.pi))
    mb.box((L, 0.04, 0.03), loc=(hx, hy, z0 + R + 0.01), mat=P["hull_mid"])
    for side in (-1, 1):  # end walls
        x = hx + side * L / 2
        pts = [(x, hy + R * math.cos(a), z0 + R * math.sin(a)) for a in [k * math.pi / 16 for k in range(17)]]
        mb.loft([pts, [(p[0] + side * 0.01, p[1], p[2]) for p in pts]], mat=P["hull_mid"])
    # roof solar strips + vents along the crest
    for side in (-1, 1):
        ang = math.radians(55)
        mb.box((L * 0.8, 0.12, 0.008), m=sk.mtx((hx, hy + side * R * math.cos(ang) * 0.98, z0 + R * math.sin(ang) * 0.98 + 0.005),
                                                (side * -(math.pi / 2 - ang), 0, 0)), mat=P["solar"])
    # two bay doors on the camera-facing side (one rolled up, lit interior)
    for i, x in enumerate((hx - 0.17, hx + 0.17)):
        mb.box((0.26, 0.06, 0.2), loc=(x, hy - R - 0.0, z0 + 0.1), mat=P["hull_dark"])
        mb.box((0.25, 0.03, 0.02), loc=(x, hy - R - 0.045, z0 + 0.205), mat=P["hazard"])
        if i == 0:
            mb.box((0.2, 0.01, 0.16), loc=(x, hy - R - 0.03, z0 + 0.08), mat=bay)
            for j in range(3):
                mb.box((0.2, 0.012, 0.012), loc=(x, hy - R - 0.035, z0 + 0.15 + j * 0.014), mat=P["steel"])
        else:
            for j in range(8):
                mb.box((0.2, 0.012, 0.018), loc=(x, hy - R - 0.035, z0 + 0.012 + j * 0.02), mat=P["hull_light"])
        sk.lights(mb, [(x - 0.115, hy - R - 0.04, z0 + 0.19), (x + 0.115, hy - R - 0.04, z0 + 0.19)], amber, 0.01)
    # side lean-to (workshop) on the hangar front face
    mb.box((0.5, 0.08, 0.04), loc=(hx, hy - R - 0.04, z0 + 0.25), mat=P["hull_light"])
    # control tower (back-right) with wrap glazing, mast and beacon
    tx, ty = 0.42, 0.28
    mb.loft([sk.poly_pts(8, 0.12, z0, math.pi / 8), sk.poly_pts(8, 0.1, z0 + 0.45, math.pi / 8)], mat=P["hull_mid"],
            m=sk.mtx((tx, ty, 0)))
    sk.frustum(mb, 8, 0.1, 0.15, z0 + 0.45, z0 + 0.5, P["hull_dark"], math.pi / 8, m=sk.mtx((tx, ty, 0)))
    sk.frustum(mb, 8, 0.15, 0.15, z0 + 0.5, z0 + 0.58, win, math.pi / 8, m=sk.mtx((tx, ty, 0)))
    sk.frustum(mb, 8, 0.16, 0.1, z0 + 0.58, z0 + 0.62, P["hull_light"], math.pi / 8, m=sk.mtx((tx, ty, 0)))
    mb.cyl(0.008, 0.18, 6, loc=(tx, ty, z0 + 0.71), mat=P["steel"])
    mb.box((0.12, 0.006, 0.006), loc=(tx, ty, z0 + 0.7), mat=P["steel"])
    mb.sphere(0.02, loc=(tx, ty, z0 + 0.8), mat=glow, segs=10, rings=6)
    sk.dish(mb, (tx + 0.06, ty - 0.06, z0 + 0.64), 0.07, 0.025, (0.3, -0.6, 0.8), P["white"], amber, P["steel"])
    # charging apron (front-right) with pad markings and charge pylon
    mb.cyl(0.17, 0.008, 6, loc=(0.38, -0.36, z0 + 0.004), mat=P["hull_dark"])
    mb.ring(0.13, 0.15, 0.01, 6, mat=glow, m=sk.mtx((0.38, -0.36, z0 + 0.008)))
    mb.box((0.05, 0.05, 0.16), loc=(0.55, -0.26, z0 + 0.08), mat=P["hull_light"])
    mb.box((0.052, 0.052, 0.03), loc=(0.55, -0.26, z0 + 0.12), mat=glow)
    sk.pipe(mb, [(0.55, -0.26, z0 + 0.14), (0.48, -0.32, z0 + 0.06), (0.42, -0.34, z0 + 0.02)], 0.008, P["rubber"])
    # fuel tanks + crates (left)
    for i, y in enumerate((-0.2, -0.06)):
        mb.cyl(0.05, 0.22, 16, loc=(-0.6, y, z0 + 0.06), rot=(0, math.pi / 2, 0), mat=P["white"])
        mb.ring(0.05, 0.056, 0.015, 16, mat=glow, m=sk.mtx((-0.6, y, z0 + 0.06), (0, math.pi / 2, 0)))
    for i in range(4):
        mb.box((0.07, 0.07, 0.06), loc=(-0.25 + i * 0.08 + rnd.uniform(-0.01, 0.01), -0.48, z0 + 0.03),
               rot=(0, 0, rnd.uniform(-0.2, 0.2)), mat=P["hazard"] if i % 2 else P["hull_light"])
    sk.greebles(mb, rnd, (hx, hy + 0.05, z0 + R + 0.02), (0.5, 0.04), 6, [P["gunmetal"], P["steel"]])
    mb.finish("Depot", bevel=0.003)
    sk.render_asset("bldg_rover_depot")


def bake_all(names=None):
    for n, fn in (("bldg_shield_pylon", bake_shield_pylon), ("bldg_railgun_turret", bake_railgun_turret),
                  ("bldg_orbital_elevator", bake_orbital_elevator), ("bldg_rover_depot", bake_rover_depot)):
        if names is None or n in names:
            fn()
