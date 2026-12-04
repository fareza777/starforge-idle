"""
Stronghold units: six-wheeled rocker-bogie exploration rover, spider-legged siege walker.
Camera framing (ortho 2.12 / 2.24, target_z 0.34 / 0.38) matches the v2 bake.
Both are plainly machines: single sensor lenses / sensor bars, no faces.
"""
import math

from mathutils import Vector

import stronghold_kit as sk

TAU = math.tau


def _sec(x, w, z0, z1, taper=0.7):
    """Trapezoid cross-section at local x (for lofted hulls)."""
    return [(x, -w, z0), (x, w, z0), (x, w * taper, z1), (x, -w * taper, z1)]


def _wheel(mb, M, r, w, P, hub_mat):
    """Wheel with lugged tyre, rim and spoked hub; M places the wheel centre, local Y = axle."""
    A = M @ sk.mtx((0, 0, 0), (math.pi / 2, 0, 0))
    mb.cyl(r * 0.92, w, 24, m=A, mat=P["rubber"])
    for k in range(16):  # tread lugs
        a = k * TAU / 16
        mb.box((r * 0.2, r * 0.12, w * 1.02), m=A @ sk.mtx((math.cos(a) * r * 0.94, math.sin(a) * r * 0.94, 0), (0, 0, a)),
               mat=P["rubber"])
    for side in (-1, 1):
        mb.cyl(r * 0.62, 0.01, 20, m=A @ sk.mtx((0, 0, side * w * 0.5)), mat=P["steel"])
        mb.cyl(r * 0.22, 0.02, 12, m=A @ sk.mtx((0, 0, side * w * 0.52)), mat=hub_mat)
        for k in range(5):
            a = k * TAU / 5
            mb.box((r * 0.5, 0.012, 0.008), m=A @ sk.mtx((math.cos(a) * r * 0.32, math.sin(a) * r * 0.32, side * w * 0.53), (0, 0, a)),
                   mat=P["gunmetal"])


def bake_rover():
    sk.reset_iso_scene(ortho_scale=2.12, target_z=0.34)
    P = sk.palette()
    acc = sk.hexc('#34d399')
    green = sk.m_emit("RvGreen", acc, 7.0)
    amber = sk.m_emit("RvAmber", (1.0, 0.75, 0.3), 9.0)
    lens = sk.m_emit("RvLens", (0.3, 0.8, 1.0), 6.0)
    mb = sk.MB(91)
    Y = sk.mtx((0, 0, 0), (0, 0, math.radians(-24)))
    wr, ww, wz = 0.105, 0.085, 0.105
    # rocker-bogie suspension: rocker (front + body pivot) and bogie (middle + rear)
    for side in (-1, 1):
        y = side * 0.3
        piv = Vector((0.02, side * 0.24, 0.27))
        front, mid, rear = Vector((0.33, y, wz)), Vector((0.0, y, wz)), Vector((-0.33, y, wz))
        bog = Vector((-0.16, side * 0.26, 0.2))
        for a, b in ((piv, front + Vector((0, 0, 0.05))), (front + Vector((0, 0, 0.05)), front),
                     (piv, bog), (bog, mid + Vector((0, 0, 0.04))), (bog, rear + Vector((0, 0, 0.04))),
                     (mid + Vector((0, 0, 0.04)), mid), (rear + Vector((0, 0, 0.04)), rear)):
            mb.beam(Y @ a, Y @ b, 0.032, mat=P["white"] if a == piv else P["gunmetal"])
        mb.cyl(0.035, 0.05, 12, m=Y @ sk.mtx(piv, (math.pi / 2, 0, 0)), mat=P["gold"])
        mb.cyl(0.026, 0.04, 12, m=Y @ sk.mtx(bog, (math.pi / 2, 0, 0)), mat=P["gold"])
        for c in (front, mid, rear):
            _wheel(mb, Y @ sk.mtx(c), wr, ww, P, P["gold"])
    # chassis: tapered warm-electronics box, white panels, belly armour
    mb.loft([_sec(-0.36, 0.17, 0.22, 0.38, 0.92), _sec(0.3, 0.17, 0.22, 0.38, 0.92), _sec(0.38, 0.13, 0.25, 0.35, 0.92)], mat=P["white"], m=Y)
    mb.box((0.66, 0.3, 0.03), m=Y @ sk.mtx((-0.02, 0, 0.215)), mat=P["hull_dark"])
    for x in (-0.24, -0.08, 0.08, 0.22):
        mb.box((0.012, 0.35, 0.15), m=Y @ sk.mtx((x, 0, 0.3)), mat=P["hull_mid"])
    # solar deck on struts, overhanging the body
    mb.box((0.62, 0.5, 0.014), m=Y @ sk.mtx((-0.06, 0, 0.42)), mat=P["solar"])
    mb.box((0.63, 0.51, 0.008), m=Y @ sk.mtx((-0.06, 0, 0.41)), mat=P["steel"])
    for x in (-0.3, 0.18):
        for yy in (-0.12, 0.12):
            mb.box((0.02, 0.02, 0.04), m=Y @ sk.mtx((x, yy, 0.395)), mat=P["steel"])
    # RTG power unit at the rear: finned canister angled down
    R = Y @ sk.mtx((-0.42, 0, 0.36), (0, math.radians(-55), 0))
    mb.cyl(0.05, 0.18, 16, m=R, mat=P["gunmetal"])
    for k in range(8):
        a = k * TAU / 8
        mb.box((0.04, 0.006, 0.16), m=R @ sk.mtx((math.cos(a) * 0.065, math.sin(a) * 0.065, 0), (0, 0, a)), mat=P["steel"])
    mb.cyl(0.03, 0.01, 12, m=R @ sk.mtx((0, 0, 0.095)), mat=amber)
    # sensor mast with a single-lens sensor head + laser rangefinder
    mast = Vector((0.24, -0.12, 0.43))
    mb.cyl(0.018, 0.38, 10, m=Y @ sk.mtx(mast + Vector((0, 0, 0.19))), mat=P["white"])
    H = Y @ sk.mtx(mast + Vector((0.0, 0, 0.41)), (0, 0, math.radians(-15)))
    mb.box((0.08, 0.16, 0.06), m=H, mat=P["white"])
    mb.box((0.085, 0.165, 0.012), m=H @ sk.mtx((0, 0, 0.03)), mat=P["hull_dark"])
    mb.cyl(0.026, 0.03, 16, m=H @ sk.mtx((0.045, 0.03, 0), (0, math.pi / 2, 0)), mat=P["gunmetal"])
    mb.cyl(0.018, 0.012, 16, m=H @ sk.mtx((0.062, 0.03, 0), (0, math.pi / 2, 0)), mat=lens)
    mb.box((0.03, 0.04, 0.03), m=H @ sk.mtx((0.04, -0.055, -0.005)), mat=P["gunmetal"])
    # high-gain dish + whip antenna on the deck
    sk.dish(mb, tuple(Y @ Vector((-0.2, 0.14, 0.46))), 0.08, 0.03, tuple(Y.to_3x3() @ Vector((-0.4, 0.3, 0.85))),
            P["white"], amber, P["steel"])
    sk.antenna(mb, tuple(Y @ Vector((-0.3, -0.16, 0.43))), 0.2, P["steel"], green)
    # folded robotic sampling arm at the front with drill tip
    a0, a1, a2 = Vector((0.36, 0.1, 0.32)), Vector((0.42, 0.02, 0.2)), Vector((0.4, -0.1, 0.28))
    mb.beam(Y @ a0, Y @ a1, 0.022, mat=P["white"])
    mb.beam(Y @ a1, Y @ a2, 0.018, mat=P["white"])
    for j in (a0, a1, a2):
        mb.sphere(0.02, loc=Y @ j, mat=P["gunmetal"], segs=10, rings=6)
    mb.cyl(0.012, 0.06, 8, m=Y @ sk.mtx(a2 + Vector((0, -0.02, 0.0)), (math.pi / 2, 0, 0)), mat=P["gold"], r2=0.002)
    # headlights + status lights
    for yy in (-0.1, 0.1):
        mb.cyl(0.02, 0.012, 12, m=Y @ sk.mtx((0.385, yy, 0.32), (0, math.pi / 2, 0)), mat=amber)
    sk.lights(mb, [Y @ Vector((-0.37, -0.15, 0.32)), Y @ Vector((-0.37, 0.15, 0.32))], green, 0.012)
    mb.finish("Rover", bevel=0.002)
    sk.render_asset("unit_rover")


def bake_siege_raider():
    sk.reset_iso_scene(ortho_scale=2.24, target_z=0.38)
    P = sk.palette()
    red = sk.m_emit("SrRed", (1.0, 0.1, 0.12), 10.0)
    hot = sk.m_emit("SrHot", (1.0, 0.35, 0.08), 8.0)
    crimson = sk.m_hull("SrCrimson", (0.48, 0.05, 0.07), (0.18, 0.02, 0.03), metal=0.65, rough=0.33, panel=12.0)
    mb = sk.MB(101)
    Y = sk.mtx((0, 0, 0), (0, 0, math.radians(200)))
    bz = 0.4
    # carapace: angular armoured shell, sloped glacis toward the front (+X local)
    mb.loft([_sec(-0.32, 0.16, bz - 0.06, bz + 0.1), _sec(-0.1, 0.26, bz - 0.1, bz + 0.16),
             _sec(0.16, 0.24, bz - 0.1, bz + 0.12), _sec(0.34, 0.12, bz - 0.04, bz + 0.03)], mat=crimson, m=Y)
    mb.loft([_sec(-0.28, 0.14, bz - 0.12, bz - 0.06), _sec(0.28, 0.16, bz - 0.12, bz - 0.06)], mat=P["hull_dark"], m=Y)
    for x in (-0.18, -0.04, 0.1):  # dorsal armour plates
        mb.box((0.11, 0.3, 0.03), m=Y @ sk.mtx((x, 0, bz + 0.15), (0, -0.12, 0)), mat=P["hull_mid"])
    # sensor bar across the glacis (single horizontal strip) + vent slits
    mb.box((0.02, 0.2, 0.025), m=Y @ sk.mtx((0.3, 0, bz + 0.02), (0, -0.7, 0)), mat=red)
    for k in range(4):
        mb.box((0.06, 0.012, 0.02), m=Y @ sk.mtx((-0.2 + k * 0.05, 0.2, bz + 0.07), (0.7, 0, 0)), mat=hot)
        mb.box((0.06, 0.012, 0.02), m=Y @ sk.mtx((-0.2 + k * 0.05, -0.2, bz + 0.07), (-0.7, 0, 0)), mat=hot)
    # six articulated legs: hip housing, raised femur with piston, tibia down to a spiked foot
    for side in (-1, 1):
        for i, x in enumerate((0.18, 0.0, -0.18)):
            spread = (0.55, 0.0, -0.55)[i]
            hip = Vector((x, side * 0.2, bz - 0.04))
            dirv = Vector((math.sin(spread) * 0.9, side * math.cos(spread), 0)).normalized()
            knee = hip + dirv * 0.24 + Vector((0, 0, 0.13))
            foot = hip + dirv * 0.42 + Vector((0, 0, -bz + 0.04))
            mb.sphere(0.05, loc=Y @ hip, mat=P["gunmetal"], segs=12, rings=8)
            mb.beam(Y @ hip, Y @ knee, 0.06, mat=crimson)
            mb.beam(Y @ (hip + Vector((0, 0, -0.04))), Y @ (knee + dirv * -0.06), 0.018, mat=P["steel"], round_=True)
            mb.sphere(0.04, loc=Y @ knee, mat=P["gold"], segs=12, rings=8)
            mb.beam(Y @ knee, Y @ foot, 0.04, mat=P["gunmetal"])
            mb.beam(Y @ (knee + Vector((0, 0, -0.02))), Y @ knee.lerp(foot, 0.72), 0.075, mat=crimson)
            mb.box((0.02, 0.09, 0.05), m=Y @ sk.mtx(knee.lerp(foot, 0.3)) @ sk.aim(foot - knee), mat=P["hull_mid"])
            mb.cyl(0.022, 0.06, 8, m=Y @ sk.mtx(foot + Vector((0, 0, 0.03))), mat=P["steel"], r2=0.004)
    # dorsal siege cannon on a turret ring: long barrel, muzzle brake, capacitor jacket
    mb.cyl(0.11, 0.05, 20, m=Y @ sk.mtx((-0.02, 0, bz + 0.17)), mat=P["gunmetal"])
    G = Y @ sk.mtx((-0.02, 0, bz + 0.24), (0, math.radians(-8), 0))
    mb.box((0.26, 0.16, 0.1), m=G, mat=crimson)
    mb.cyl(0.035, 0.5, 16, m=G @ sk.mtx((0.36, 0, 0.01), (0, math.pi / 2, 0)), mat=P["steel"])
    for i in range(3):
        mb.ring(0.035, 0.05, 0.035, 16, mat=red if i == 1 else P["gunmetal"],
                m=G @ sk.mtx((0.2 + i * 0.09, 0, 0.01), (0, math.pi / 2, 0)))
    mb.box((0.07, 0.09, 0.07), m=G @ sk.mtx((0.62, 0, 0.01)), mat=P["hull_dark"])
    # twin missile pods on the flanks
    for side in (-1, 1):
        Mp = Y @ sk.mtx((-0.12, side * 0.24, bz + 0.12))
        mb.box((0.16, 0.08, 0.08), m=Mp, mat=P["hull_mid"])
        for r_ in range(2):
            for c_ in range(2):
                mb.cyl(0.014, 0.01, 10, m=Mp @ sk.mtx((0.082, (c_ - 0.5) * 0.035, (r_ - 0.5) * 0.035), (0, math.pi / 2, 0)),
                       mat=hot)
    sk.antenna(mb, tuple(Y @ Vector((-0.26, 0.08, bz + 0.12))), 0.16, P["steel"], red)
    mb.finish("Raider", bevel=0.002)
    sk.render_asset("unit_siege_raider")


def bake_all(names=None):
    for n, fn in (("unit_rover", bake_rover), ("unit_siege_raider", bake_siege_raider)):
        if names is None or n in names:
            fn()
