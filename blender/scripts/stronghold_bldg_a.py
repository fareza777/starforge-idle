"""
Stronghold buildings A: command hub, extractor, fusion reactor, refinery.
Each sits on sk.building_pad (radius 0.84, deck z 0.165) with the v2 camera framing.
"""
import math
import random

from mathutils import Vector

import mega_kit as mk
import prop_kit as pk
import stronghold_kit as sk

TAU = math.tau


# ----------------------------------------------------------------------------- command hub

def bake_command_hub():
    sk.reset_iso_scene(ortho_scale=2.72, target_z=0.54)
    P = sk.palette()
    acc = sk.hexc('#38bdf8')
    glow = sk.m_emit("HubGlow", acc, 6.0)
    amber = sk.m_emit("HubAmber", (1.0, 0.6, 0.12), 8.0)
    red = sk.m_emit("HubRed", (1.0, 0.12, 0.1), 10.0)
    win = sk.m_windows("HubWindows", (0.55, 0.85, 1.0), scale=(28, 28, 26), lit=0.75, strength=5.0)
    bridge = sk.m_windows("HubBridge", acc, scale=(34, 34, 14), lit=0.95, strength=7.0)
    z0 = sk.building_pad(P, glow, seed=11)
    rnd = random.Random(11)
    mb = sk.MB(11)
    R8 = math.pi / 8
    # armoured skirt + lower block
    sk.frustum(mb, 8, 0.56, 0.5, z0, z0 + 0.1, P["hull_dark"], R8)
    sk.frustum(mb, 8, 0.5, 0.48, z0 + 0.1, 0.43, P["hull_mid"], R8)
    sk.window_band(mb, 8, 0.455, 0.34, 0.05, win, -R8)
    sk.frustum(mb, 8, 0.5, 0.5, 0.415, 0.44, P["gold"], R8)
    # four buttress wings with hazard tips and solar arrays
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        c, s = math.cos(a), math.sin(a)
        mb.loft([[(c * 0.42 + s * 0.06 * j, s * 0.42 - c * 0.06 * j, z0) for j in (-1, 1)] +
                 [(c * 0.68 - s * 0.06 * j, s * 0.68 + c * 0.06 * j, z0) for j in (1, -1)],
                 [(c * 0.42 + s * 0.05 * j, s * 0.42 - c * 0.05 * j, 0.36) for j in (-1, 1)] +
                 [(c * 0.5 - s * 0.05 * j, s * 0.5 + c * 0.05 * j, 0.36) for j in (1, -1)]],
                mat=P["hull_light"])
        mb.box((0.06, 0.13, 0.03), loc=(c * 0.64, s * 0.64, z0 + 0.03), rot=(0, 0, a), mat=P["hazard"])
        sk.lights(mb, [(c * 0.69, s * 0.69, z0 + 0.06)], amber, 0.014)
    for side in (-1, 1):  # side solar arrays on struts
        mb.box((0.02, 0.02, 0.2), loc=(side * 0.62, 0.02, z0 + 0.1), mat=P["steel"])
        mb.box((0.22, 0.3, 0.012), loc=(side * 0.64, 0.02, z0 + 0.2), rot=(0.0, side * -0.35, 0), mat=P["solar"])
        mb.box((0.23, 0.31, 0.006), loc=(side * 0.64, 0.02, z0 + 0.193), rot=(0.0, side * -0.35, 0), mat=P["steel"])
    # entrance: armoured door frame + lit doorway + ramp on the camera side
    mb.box((0.2, 0.1, 0.15), loc=(0.0, -0.47, z0 + 0.075), mat=P["hull_light"])
    mb.box((0.13, 0.01, 0.1), loc=(0.0, -0.522, z0 + 0.06), mat=glow)
    mb.loft([[(-0.1, -0.52, z0), (0.1, -0.52, z0), (0.1, -0.52, z0 + 0.012), (-0.1, -0.52, z0 + 0.012)],
             [(-0.1, -0.66, z0), (0.1, -0.66, z0), (0.1, -0.66, z0 + 0.002), (-0.1, -0.66, z0 + 0.002)]],
            mat=P["grate"])
    # catwalk ring + mid tier
    sk.catwalk(mb, 0.52, 0.44, P["grate"], P["steel"], posts=24)
    sk.frustum(mb, 8, 0.4, 0.37, 0.44, 0.6, P["white"], R8)
    for k in range(8):  # vertical rib pilasters
        a = R8 + k * TAU / 8
        mb.box((0.03, 0.04, 0.16), loc=(math.cos(a) * 0.39, math.sin(a) * 0.39, 0.52), rot=(0, 0, a),
               mat=P["hull_mid"])
    sk.window_band(mb, 8, 0.359, 0.52, 0.04, win, -R8)
    # bridge (inverted frustum, wrap-around glazing) + roof cap
    sk.frustum(mb, 8, 0.36, 0.44, 0.6, 0.66, P["hull_dark"], R8)
    sk.frustum(mb, 8, 0.44, 0.45, 0.66, 0.73, P["hull_dark"], R8)
    sk.window_band(mb, 8, 0.413, 0.695, 0.05, bridge, -R8, inset=0.006)
    sk.frustum(mb, 8, 0.45, 0.34, 0.73, 0.79, P["hull_light"], R8)
    sk.frustum(mb, 8, 0.3, 0.28, 0.79, 0.82, P["hull_mid"], R8)
    sk.greebles(mb, rnd, (0.05, -0.05, 0.82), (0.36, 0.3), 14, [P["gunmetal"], P["steel"], P["hull_dark"]])
    sk.vent_grille(mb, (0.15, 0.12, 0.825), 0.12, 0.1, 5, P["hull_dark"], P["steel"])
    # comms tower: lattice mast with beacon + antenna yards
    mk.truss(mb, (-0.14, 0.12, 0.82), (-0.14, 0.12, 1.06), 0.07, 5, P["steel"], chord=0.008)
    mb.cyl(0.006, 0.08, 6, loc=(-0.14, 0.12, 1.1), mat=P["steel"])
    for zz, w in ((0.92, 0.18), (1.0, 0.13)):
        mb.box((w, 0.008, 0.008), loc=(-0.14, 0.12, zz), mat=P["steel"])
        sk.lights(mb, [(-0.14 - w / 2, 0.12, zz), (-0.14 + w / 2, 0.12, zz)], red, 0.009)
    mb.sphere(0.022, loc=(-0.14, 0.12, 1.145), mat=red, segs=10, rings=6)
    # big comms dish on a yoke, aimed up and to the left
    mb.cyl(0.05, 0.06, 12, loc=(0.2, -0.1, 0.85), mat=P["hull_dark"])
    mb.box((0.03, 0.12, 0.12), loc=(0.2, -0.1, 0.92), mat=P["steel"])
    sk.dish(mb, (0.2, -0.1, 0.96), 0.2, 0.07, (-0.55, -0.35, 0.75), P["white"], amber, P["steel"])
    # radar dome on the other side
    mb.cyl(0.07, 0.03, 16, loc=(-0.25, -0.18, 0.835), mat=P["hull_dark"])
    mb.lathe([(0.065, 0.0), (0.064, 0.03), (0.05, 0.065), (0.025, 0.085), (0.0, 0.09)], 24, mat=P["white"],
             m=sk.mtx((-0.25, -0.18, 0.85)))
    # perimeter conduits running into the block, status lights on the skirt
    for k in range(8):
        a = k * TAU / 8
        sk.lights(mb, [(math.cos(a) * 0.53, math.sin(a) * 0.53, z0 + 0.07)], glow, 0.01)
    sk.pipe(mb, [(0.48, -0.25, z0 + 0.02), (0.36, -0.25, z0 + 0.02), (0.36, -0.25, 0.3)], 0.016, P["copper"],
            P["steel"])
    sk.pipe(mb, [(-0.5, 0.25, z0 + 0.02), (-0.38, 0.25, z0 + 0.02), (-0.38, 0.25, 0.32)], 0.016, P["copper"],
            P["steel"])
    mb.finish("Hub", bevel=0.003)
    sk.render_asset("bldg_command_hub")


# ----------------------------------------------------------------------------- extractor

def _auger(mb, z0, z1, r_shaft, r_flight, turns, mat_shaft, mat_flight):
    mb.cyl(r_shaft, z1 - z0, 16, loc=(0, 0, (z0 + z1) / 2), mat=mat_shaft)
    steps = int(turns * 28)
    for i in range(steps):
        t = i / steps
        a = t * turns * TAU
        z = z0 + (z1 - z0) * t
        rr = r_flight * (0.55 + 0.45 * min(1.0, t * 4))  # tapered drill tip
        mb.box((rr, 0.03, 0.008), m=sk.mtx((math.cos(a) * rr / 2, math.sin(a) * rr / 2, z), (0.25, 0, a)),
               mat=mat_flight)
    mb.cyl(r_shaft * 1.6, 0.06, 12, loc=(0, 0, z0 - 0.02), mat=mat_flight, r2=0.004)


def bake_extractor():
    sk.reset_iso_scene(ortho_scale=2.72, target_z=0.54)
    P = sk.palette()
    acc = sk.hexc('#f59e0b')
    glow = sk.m_emit("ExGlow", acc, 6.0)
    red = sk.m_emit("ExRed", (1.0, 0.15, 0.08), 10.0)
    yellow = pk.mat_paint("RigYellow", (0.85, 0.5, 0.05), wear=0.7, panel=0.4, panel_scale=8.0)
    magma = mk.star_surface("OrePit", strength=5.0)
    win = sk.m_windows("ExWin", (1.0, 0.75, 0.4), scale=(30, 30, 30), lit=0.8)
    z0 = sk.building_pad(P, glow, seed=21)
    rnd = random.Random(21)
    mb = sk.MB(21)
    # bore collar with molten ore glowing in the shaft
    mb.ring(0.13, 0.24, 0.07, 32, mat=P["hull_dark"], m=sk.mtx((0, 0, z0 + 0.035)))
    mb.ring(0.13, 0.25, 0.012, 32, mat=P["hazard"], m=sk.mtx((0, 0, z0 + 0.074)))
    mb.cyl(0.13, 0.02, 32, loc=(0, 0, z0 + 0.02), mat=magma)
    for k in range(8):
        a = k * TAU / 8
        mb.box((0.05, 0.03, 0.08), loc=(math.cos(a) * 0.245, math.sin(a) * 0.245, z0 + 0.04), rot=(0, 0, a),
               mat=P["steel"])
    # derrick: four lattice legs converging to the crown
    legs = []
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        b = (math.cos(a) * 0.5, math.sin(a) * 0.5, z0)
        t = (math.cos(a) * 0.17, math.sin(a) * 0.17, 1.1)
        legs.append((b, t))
        mk.truss(mb, b, t, 0.065, 9, yellow, chord=0.01, brace_mat=P["steel"])
        mb.box((0.11, 0.11, 0.05), loc=(b[0], b[1], z0 + 0.025), rot=(0, 0, a), mat=P["hull_dark"])
    for zz in (0.5, 0.8):  # horizontal ring frames
        f = (zz - z0) / (1.1 - z0)
        r = 0.5 + (0.17 - 0.5) * f
        pts = [Vector((math.cos(math.pi / 4 + k * math.pi / 2) * r, math.sin(math.pi / 4 + k * math.pi / 2) * r, zz))
               for k in range(4)]
        for i in range(4):
            mb.beam(pts[i], pts[(i + 1) % 4], 0.02, mat=yellow)
    sk.catwalk(mb, 0.36, 0.5, P["grate"], P["steel"], posts=16, width=0.05, arc=(math.pi * 1.1, math.pi * 1.9))
    # crown block, sheave wheel, drive motor and auger string
    mb.box((0.36, 0.36, 0.08), loc=(0, 0, 1.13), mat=P["hull_mid"])
    mb.box((0.3, 0.3, 0.02), loc=(0, 0, 1.18), mat=P["hazard"])
    mb.ring(0.06, 0.1, 0.03, 24, mat=P["steel"], m=sk.mtx((0.0, 0.0, 1.25), (math.pi / 2, 0, 0)))
    mb.box((0.04, 0.12, 0.06), loc=(0, 0, 1.22), mat=P["hull_dark"])
    sk.lights(mb, [(0.17, -0.17, 1.2), (-0.17, -0.17, 1.2), (0.17, 0.17, 1.2), (-0.17, 0.17, 1.2)], red, 0.013)
    mb.cyl(0.13, 0.16, 16, loc=(0, 0, 0.98), mat=P["hull_dark"])
    mb.ring(0.13, 0.145, 0.03, 24, mat=P["gold"], m=sk.mtx((0, 0, 1.02)))
    sk.vent_grille(mb, (0.0, -0.135, 0.97), 0.1, 0.06, 4, P["gunmetal"], P["steel"], rot=0.0)
    for k in range(4):
        a = k * TAU / 4 + 0.4
        mb.cyl(0.03, 0.12, 10, loc=(math.cos(a) * 0.15, math.sin(a) * 0.15, 0.97), mat=P["steel"])
    _auger(mb, z0 + 0.03, 0.9, 0.03, 0.12, 5.5, P["steel"], P["gunmetal"])
    # ore conveyor from the bore to twin hopper silos (right) — belt, rollers, ore chunks
    p0, p1 = Vector((0.2, -0.12, z0 + 0.08)), Vector((0.52, -0.1, 0.52))
    d = p1 - p0
    M = sk.mtx((p0 + p1) / 2) @ sk.aim(d)
    mb.box((0.09, 0.02, d.length), m=M @ sk.mtx((0, 0.0, 0)), mat=P["rubber"])
    mb.box((0.11, 0.035, d.length), m=M @ sk.mtx((0, -0.02, 0)), mat=yellow)
    for i in range(7):
        t = (i + 0.5) / 7
        q = p0.lerp(p1, t)
        mb.sphere(0.018, loc=(q.x + rnd.uniform(-0.02, 0.02), q.y, q.z + 0.025), mat=P["copper"], segs=6, rings=4)
        if i % 2 == 0:
            mb.beam((q.x, q.y, q.z - 0.02), (q.x, q.y, z0), 0.018, mat=P["steel"])
    for sx, sy in ((0.55, 0.12), (0.5, -0.32)):
        mb.cyl(0.12, 0.42, 20, loc=(sx, sy, z0 + 0.27), mat=P["white"])
        mb.lathe([(0.12, 0.0), (0.1, 0.05), (0.03, 0.08), (0.0, 0.08)], 20, mat=P["hull_mid"],
                 m=sk.mtx((sx, sy, z0 + 0.48)))
        mb.cyl(0.06, 0.08, 12, loc=(sx, sy, z0 + 0.02), mat=P["hull_dark"], r2=0.12)
        for zz in (0.15, 0.3, 0.45):
            mb.ring(0.12, 0.128, 0.015, 24, mat=P["hull_dark"], m=sk.mtx((sx, sy, z0 + zz)))
        sk.ladder(mb, (sx - 0.125, sy, z0), (sx - 0.125, sy, z0 + 0.46), P["steel"])
        sk.lights(mb, [(sx, sy - 0.125, z0 + 0.4)], glow, 0.01)
    sk.pipe(mb, [(0.55, 0.12, z0 + 0.56), (0.55, -0.1, z0 + 0.58), (0.5, -0.32, z0 + 0.56)], 0.018, P["copper"], P["steel"])
    # control cabin + generator (left)
    mb.box((0.26, 0.2, 0.16), loc=(-0.48, -0.12, z0 + 0.08), mat=P["hull_light"])
    mb.box((0.27, 0.205, 0.04), loc=(-0.48, -0.12, z0 + 0.12), mat=win)
    mb.box((0.28, 0.22, 0.02), loc=(-0.48, -0.12, z0 + 0.17), mat=P["hull_dark"])
    sk.greebles(mb, rnd, (-0.48, -0.12, z0 + 0.18), (0.22, 0.16), 6, [P["gunmetal"], P["steel"]])
    sk.antenna(mb, (-0.56, -0.05, z0 + 0.18), 0.22, P["steel"], red)
    mb.box((0.22, 0.14, 0.12), loc=(-0.42, 0.3, z0 + 0.06), mat=P["hull_mid"])
    sk.vent_grille(mb, (-0.42, 0.3, z0 + 0.125), 0.16, 0.1, 6, P["hull_dark"], P["steel"])
    mb.cyl(0.025, 0.16, 10, loc=(-0.34, 0.36, z0 + 0.2), mat=P["gunmetal"])
    sk.pipe(mb, [(-0.35, -0.12, z0 + 0.05), (-0.2, -0.05, z0 + 0.05), (-0.13, 0.0, z0 + 0.06)], 0.015, P["copper"], P["steel"])
    mb.finish("Extractor", bevel=0.003)
    sk.render_asset("bldg_extractor")


# ----------------------------------------------------------------------------- reactor

def bake_reactor():
    sk.reset_iso_scene(ortho_scale=2.72, target_z=0.50)
    P = sk.palette()
    gold_acc = sk.hexc('#f6c445')
    gglow = sk.m_emit("RxGold", gold_acc, 7.0)
    plasma = mk.glow_soft("RxPlasma", (0.25, 0.85, 1.0), strength=9.0, power=1.2)
    core = sk.m_emit("RxCore", (0.55, 0.95, 1.0), 14.0)
    cyan = sk.m_emit("RxCyan", (0.1, 0.75, 1.0), 6.0)
    glass = sk.m_glass("RxGlass", (0.6, 0.9, 1.0))
    coil = pk.mat_metal("Coil", (0.85, 0.45, 0.22), rough=0.25)
    z0 = sk.building_pad(P, gglow, seed=31)
    rnd = random.Random(31)
    mb = sk.MB(31)
    R = math.pi / 12
    # pedestal with radiator fin banks
    sk.frustum(mb, 12, 0.6, 0.54, z0, z0 + 0.08, P["hull_dark"], R)
    sk.frustum(mb, 12, 0.5, 0.46, z0 + 0.08, z0 + 0.13, P["hull_mid"], R)
    mb.ring(0.46, 0.5, 0.012, 48, mat=P["hazard"], m=sk.mtx((0, 0, z0 + 0.135)))
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        for j in range(7):
            off = (j - 3) * 0.028
            c, s = math.cos(a), math.sin(a)
            mb.box((0.14, 0.008, 0.13), loc=(c * 0.6 - s * off, s * 0.6 + c * off, z0 + 0.065), rot=(0, 0, a),
                   mat=P["steel"] if j % 2 else P["gunmetal"])
        mb.box((0.15, 0.22, 0.012), loc=(math.cos(a) * 0.6, math.sin(a) * 0.6, z0 + 0.135), rot=(0, 0, a),
               mat=P["hull_dark"])
    # containment column: glass tube, plasma column, white-hot core filament
    zc0, zc1 = z0 + 0.13, 0.9
    mb.cyl(0.15, zc1 - zc0, 32, loc=(0, 0, (zc0 + zc1) / 2), mat=glass)
    mb.finish("RxFrame0", bevel=0.0)
    col = pk.cyl("Plasma", 0.12, zc1 - zc0 - 0.02, loc=(0, 0, (zc0 + zc1) / 2), mat=plasma, segs=32, bev=0.0)
    mk.set_ray_glow_only(col)
    pk.cyl("Filament", 0.035, zc1 - zc0 - 0.04, loc=(0, 0, (zc0 + zc1) / 2), mat=core, segs=16, bev=0.0)
    mb = sk.MB(32)
    # three magnetic containment rings with coil windings and clamps
    for i, zz in enumerate((0.42, 0.58, 0.74)):
        mb.ring(0.155, 0.27, 0.07, 48, mat=P["hull_light"], m=sk.mtx((0, 0, zz)))
        mb.ring(0.27, 0.285, 0.04, 48, mat=cyan if i == 1 else gglow, m=sk.mtx((0, 0, zz)))
        for k in range(16):
            a = k * TAU / 16
            mb.box((0.11, 0.022, 0.085), loc=(math.cos(a) * 0.215, math.sin(a) * 0.215, zz), rot=(0, 0, a),
                   mat=coil)
    # three support pylons with cross-braces, coolant pipes, warning lights
    for k in range(3):
        a = math.pi / 2 + k * TAU / 3
        c, s = math.cos(a), math.sin(a)
        mb.loft([[(c * 0.34 + s * 0.05 * j, s * 0.34 - c * 0.05 * j, z0 + 0.13) for j in (-1, 1)] +
                 [(c * 0.48 - s * 0.05 * j, s * 0.48 + c * 0.05 * j, z0 + 0.13) for j in (1, -1)],
                 [(c * 0.3 + s * 0.04 * j, s * 0.3 - c * 0.04 * j, 0.83) for j in (-1, 1)] +
                 [(c * 0.36 - s * 0.04 * j, s * 0.36 + c * 0.04 * j, 0.83) for j in (1, -1)]], mat=P["hull_mid"])
        for zz in (0.42, 0.58, 0.74):
            mb.beam((c * 0.27, s * 0.27, zz), (c * 0.34, s * 0.34, zz), 0.04, mat=P["steel"])
        sk.pipe(mb, [(c * 0.52, s * 0.52, z0 + 0.14), (c * 0.52, s * 0.52, 0.55), (c * 0.38, s * 0.38, 0.6)],
                0.018, P["gold"], P["steel"])
        sk.lights(mb, [(c * 0.37, s * 0.37, 0.81)], gglow, 0.014)
        sk.ladder(mb, (c * 0.49, s * 0.49, z0 + 0.13), (c * 0.38, s * 0.38, 0.79), P["steel"], rungs=10)
    # crown: emitter housing, vent stack, beacon
    sk.frustum(mb, 12, 0.26, 0.22, 0.87, 0.94, P["hull_dark"], R)
    mb.ring(0.2, 0.24, 0.02, 48, mat=gglow, m=sk.mtx((0, 0, 0.95)))
    sk.frustum(mb, 12, 0.18, 0.1, 0.94, 1.0, P["hull_light"], R)
    mb.cyl(0.07, 0.03, 24, loc=(0, 0, 1.015), mat=cyan)
    for k in range(6):
        a = k * TAU / 6
        mb.box((0.06, 0.02, 0.05), loc=(math.cos(a) * 0.21, math.sin(a) * 0.21, 0.92), rot=(0, 0, a), mat=P["gold"])
    mb.finish("Reactor", bevel=0.003)
    sk.render_asset("bldg_reactor", glow=0.7)


# ----------------------------------------------------------------------------- refinery

def bake_refinery():
    sk.reset_iso_scene(ortho_scale=2.72, target_z=0.52)
    P = sk.palette()
    acc = sk.hexc('#fb923c')
    glow = sk.m_emit("RfGlow", acc, 6.0)
    molten = mk.star_surface("Molten", strength=7.0)
    hot = sk.m_emit("RfHot", (1.0, 0.38, 0.05), 9.0)
    win = sk.m_windows("RfWin", (1.0, 0.62, 0.3), scale=(30, 30, 30), lit=0.7)
    rust = sk.m_hull("RfRust", (0.2, 0.19, 0.19), (0.09, 0.06, 0.05), metal=0.7, rough=0.45, panel=14.0, wear=0.6)
    z0 = sk.building_pad(P, glow, seed=41)
    rnd = random.Random(41)
    mb = sk.MB(41)
    # smelter hall with sawtooth roof and clerestory glazing
    hx, hy, hw, hd, hh = -0.1, 0.05, 0.62, 0.44, 0.3
    mb.box((hw, hd, hh), loc=(hx, hy, z0 + hh / 2), mat=P["hull_mid"])
    mb.box((hw + 0.01, hd + 0.01, 0.03), loc=(hx, hy, z0 + 0.015), mat=P["hull_dark"])
    mb.box((hw + 0.005, hd + 0.005, 0.035), loc=(hx, hy, z0 + 0.2), mat=win)
    for i in range(4):
        x = hx - hw / 2 + hw * (i + 0.5) / 4
        mb.loft([[(x - 0.075, hy - hd / 2, z0 + hh), (x + 0.075, hy - hd / 2, z0 + hh),
                  (x + 0.075, hy - hd / 2, z0 + hh + 0.09)],
                 [(x - 0.075, hy + hd / 2, z0 + hh), (x + 0.075, hy + hd / 2, z0 + hh),
                  (x + 0.075, hy + hd / 2, z0 + hh + 0.09)]], mat=P["hull_light"])
        mb.box((0.006, hd - 0.02, 0.07), loc=(x + 0.072, hy, z0 + hh + 0.045), mat=win)
    for i in range(5):  # wall pilasters
        x = hx - hw / 2 + hw * i / 4
        mb.box((0.03, hd + 0.03, hh), loc=(x, hy, z0 + hh / 2), mat=P["hull_dark"])
    # crucible bay: glowing furnace mouth with grate bars + slag channel on the deck
    mb.box((0.26, 0.02, 0.16), loc=(-0.12, hy - hd / 2 - 0.005, z0 + 0.09), mat=molten)
    for gx in range(7):
        mb.box((0.012, 0.03, 0.17), loc=(-0.24 + gx * 0.04, hy - hd / 2 - 0.015, z0 + 0.09), mat=P["gunmetal"])
    mb.box((0.3, 0.05, 0.04), loc=(-0.12, hy - hd / 2 - 0.03, z0 + 0.19), mat=P["hazard"])
    mb.box((0.08, 0.2, 0.012), loc=(-0.12, hy - hd / 2 - 0.12, z0 + 0.004), mat=molten)
    mb.box((0.11, 0.21, 0.02), loc=(-0.12, hy - hd / 2 - 0.12, z0 + 0.0), mat=P["hull_dark"])
    # twin blast-furnace stacks with heat-glow lips, bands, ladders
    for sx, sy, h in ((-0.3, 0.24, 1.08), (-0.02, 0.28, 0.98)):
        mb.cyl(0.115, h - z0 - 0.3, 20, loc=(sx, sy, (z0 + 0.3 + h) / 2), mat=rust, r2=0.085)
        mb.cyl(0.13, 0.08, 20, loc=(sx, sy, z0 + 0.34), mat=P["hull_dark"])
        for t in (0.25, 0.5, 0.75):
            zz = z0 + 0.3 + (h - z0 - 0.3) * t
            r = 0.115 + (0.085 - 0.115) * t
            mb.ring(r, r + 0.01, 0.022, 24, mat=P["hazard"] if t == 0.5 else P["gunmetal"], m=sk.mtx((sx, sy, zz)))
        mb.ring(0.07, 0.095, 0.03, 24, mat=P["gunmetal"], m=sk.mtx((sx, sy, h)))
        mb.cyl(0.072, 0.02, 20, loc=(sx, sy, h - 0.005), mat=hot)
        sk.ladder(mb, (sx - 0.12, sy - 0.02, z0 + 0.38), (sx - 0.09, sy - 0.02, h - 0.02), P["steel"], rungs=12)
        sk.lights(mb, [(sx + 0.09, sy - 0.02, h - 0.04)], sk.m_emit("StackRed", (1.0, 0.1, 0.08), 10.0), 0.012)
    # inclined ore conveyor feeding the hall from the front-right
    p0, p1 = Vector((0.62, -0.38, z0 + 0.04)), Vector((0.2, -0.06, z0 + 0.32))
    d = p1 - p0
    M = sk.mtx((p0 + p1) / 2) @ sk.aim(d)
    mb.box((0.08, 0.018, d.length), m=M, mat=P["rubber"])
    mb.box((0.1, 0.03, d.length), m=M @ sk.mtx((0, -0.02, 0)), mat=P["hazard"])
    for i in range(8):
        q = p0.lerp(p1, (i + 0.5) / 8)
        mb.sphere(0.016, loc=(q.x, q.y, q.z + 0.02), mat=P["copper"], segs=6, rings=4)
        if i % 3 == 1:
            mb.beam((q.x, q.y, q.z - 0.02), (q.x, q.y, z0), 0.016, mat=P["steel"])
    mb.box((0.12, 0.12, 0.09), loc=(0.62, -0.38, z0 + 0.045), mat=P["hull_light"])
    # crucible ladle + ingot molds (right side)
    mb.lathe([(0.0, 0.0), (0.09, 0.0), (0.12, 0.06), (0.13, 0.15), (0.12, 0.16), (0.1, 0.06), (0.0, 0.05)], 28,
             mat=P["gunmetal"], m=sk.mtx((0.42, 0.18, z0 + 0.12)))
    mb.cyl(0.105, 0.012, 28, loc=(0.42, 0.18, z0 + 0.255), mat=molten)
    for side in (-1, 1):
        mb.box((0.02, 0.02, 0.28), loc=(0.42 + side * 0.15, 0.18, z0 + 0.14), mat=P["hazard"])
    mb.box((0.34, 0.03, 0.03), loc=(0.42, 0.18, z0 + 0.29), mat=P["hazard"])
    for i in range(4):
        x = 0.3 + i * 0.075
        mb.box((0.06, 0.1, 0.03), loc=(x, -0.12, z0 + 0.015), mat=P["gunmetal"])
        mb.box((0.045, 0.08, 0.01), loc=(x, -0.12, z0 + 0.026), mat=hot if i < 2 else P["gold"])
    # pressurised gas sphere + pipe rack along the back
    mb.sphere(0.12, loc=(0.36, 0.44, z0 + 0.17), mat=P["white"], segs=24, rings=12)
    mb.ring(0.115, 0.125, 0.02, 24, mat=P["hull_dark"], m=sk.mtx((0.36, 0.44, z0 + 0.17)))
    for k in range(4):
        a = k * TAU / 4 + 0.4
        mb.beam((0.36 + math.cos(a) * 0.09, 0.44 + math.sin(a) * 0.09, z0),
                (0.36 + math.cos(a) * 0.1, 0.44 + math.sin(a) * 0.1, z0 + 0.12), 0.016, mat=P["steel"])
    sk.pipe(mb, [(0.25, 0.44, z0 + 0.12), (0.22, 0.3, z0 + 0.22), (0.22, 0.15, z0 + 0.22)], 0.017, P["copper"], P["steel"])
    sk.pipe(mb, [(0.6, -0.1, z0 + 0.03), (0.6, 0.3, z0 + 0.03), (0.48, 0.42, z0 + 0.1)], 0.015, P["copper"], P["steel"])
    sk.greebles(mb, rnd, (hx - 0.18, hy - 0.12, z0 + hh), (0.16, 0.14), 6, [P["gunmetal"], P["steel"]])
    sk.vent_grille(mb, (hx + 0.2, hy - 0.12, z0 + hh + 0.005), 0.12, 0.1, 5, P["hull_dark"], P["steel"], hot=hot)
    mb.finish("Refinery", bevel=0.003)
    # heat haze above the stack mouths
    haze = sk.m_fakevol("Haze", (1.0, 0.45, 0.12), strength=1.4, power=2.0, noise_scale=6.0, opacity=0.5)
    for sx, sy, h in ((-0.3, 0.24, 1.08), (-0.02, 0.28, 0.98)):
        pk.uvsphere(f"Haze{sx}", 0.07, loc=(sx, sy, h + 0.04), mat=haze, segs=24, rings=12, scale=(1, 1, 0.7))
    sk.render_asset("bldg_refinery")


def bake_all(names=None):
    for n, fn in (("bldg_command_hub", bake_command_hub), ("bldg_extractor", bake_extractor),
                  ("bldg_reactor", bake_reactor), ("bldg_refinery", bake_refinery)):
        if names is None or n in names:
            fn()
