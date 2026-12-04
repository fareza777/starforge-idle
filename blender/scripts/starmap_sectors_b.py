"""
Star-map sectors S13-S25 (late Mid-Rim + Omega Core): binary suns, ringworld, Dyson structures,
magnetar, black holes, gates and the Omega citadel world.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector

import starmap_bodies as B
import starmap_kit as kit
import starmap_mats as M
from mega_kit import MB, hull, mtx, truss
from prop_kit import crystal, tube

HOT = [(0.2, (0.9, 0.25, 0.02)), (0.45, (1.0, 0.55, 0.08)), (0.7, (1.0, 0.85, 0.45)), (0.92, (1.0, 0.98, 0.9))]
BLUE = [(0.2, (0.05, 0.25, 0.9)), (0.45, (0.25, 0.55, 1.0)), (0.7, (0.65, 0.85, 1.0)), (0.92, (0.95, 0.98, 1.0))]


def _point(name, loc, energy, rgb, radius=0.5):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy, ld.color, ld.shadow_soft_size = energy, rgb, radius
    o = kit.link(bpy.data.objects.new(name, ld))
    o.location = loc
    return o


def s13_twin_sun_foundry():
    """Twin-Sun Foundry Belt: amber and white-gold suns joined by a plasma bridge, ringed by a
    belt of smelting platforms and ore."""
    kit.setup(key_e=1.2, rim_e=0.0, fill_e=0.0)
    a, b = kit.cam_pos(-0.85, 0.25, 0) * 1.0, kit.cam_pos(0.95, -0.22, 0.3) * 1.0
    B.star_body("SunA", 0.78, HOT, (1.0, 0.5, 0.12), loc=a, strength=2.6, corona_size=1.8, falloff=0.14,
                light=(260.0, (1.0, 0.6, 0.3)))
    B.star_body("SunB", 0.5, [(0.2, (1.0, 0.6, 0.15)), (0.5, (1.0, 0.85, 0.45)), (0.85, (1.0, 1.0, 0.92))],
                (1.0, 0.85, 0.5), loc=b, strength=3.0, corona_size=1.9, falloff=0.12, seed=4.0,
                light=(160.0, (1.0, 0.9, 0.7)))
    mid = (a + b) / 2 + kit.cam_pos(0, 0.25, 0.4)
    bridge = M.emit("Bridge", (1.0, 0.55, 0.15), 9.0)
    for k, off in enumerate((-0.06, 0.0, 0.07)):
        pts = [tuple(a + (b - a).normalized() * 0.7), tuple(mid + kit.cam_pos(0, off * 3, 0)),
               tuple(b - (b - a).normalized() * 0.45)]
        kit.glow_only(tube(f"Bridge{k}", pts, 0.03 - 0.008 * abs(k - 1), bridge))
    B.glow_ball("BridgeGlow", mid, 1.4, (1.0, 0.5, 0.15), 0.8, 2.0)
    tilt = kit.empty("Belt", (0, 0, 0), (12, -8, 0))
    rocks = kit.rock_meshes("Slag", 4, 51, subdiv=2)
    slag = M.rock("SlagM", (0.3, 0.22, 0.18), (0.06, 0.04, 0.04), emit_rgb=(1.0, 0.4, 0.1), emit_str=2.0, seed=2)
    kit.belt("Slag", rocks, [slag], 90, 2.15, 0.25, 0.08, (0.02, 0.07), seed=4, parent=tilt)
    metal = hull("Foundry", (0.45, 0.42, 0.4), (0.12, 0.11, 0.1), panel=8.0)
    lt = M.emit("FoundryLt", (1.0, 0.6, 0.2), 10.0)
    for i in range(6):
        ang = math.tau * i / 6 + 0.4
        mb = MB(60 + i)
        mb.box((0.22, 0.1, 0.05), mat=metal)
        mb.cyl(0.05, 0.12, 10, loc=(0.07, 0, 0.07), mat=metal)
        mb.box((0.06, 0.12, 0.02), (-0.06, 0, 0.035), mat=lt)
        truss(mb, (-0.11, 0, 0), (-0.3, 0, 0), 0.04, 3, metal)
        kit.mb_object(mb, f"Smelter{i}", tilt, (2.15 * math.cos(ang), 2.15 * math.sin(ang), 0),
                      (0, 0, math.degrees(ang)), scale=1.1)


def s14_azure_ringworld():
    """Azure Ringworld Expanse: a habitable megaring around a small blue-white star, oceans and
    continents on its inner face, rim walls and a ring of shadow squares."""
    kit.setup(rim_col=(0.4, 0.7, 1.0), rim_e=1.0, key_e=2.4)
    B.star_body("Azure", 0.32, BLUE, (0.5, 0.75, 1.0), strength=4.0, corona_size=3.0, falloff=0.12,
                light=(1500.0, (0.75, 0.88, 1.0)))
    tilt = kit.empty("RingTilt", (0, 0, 0), (36, -14, 0))
    land = M.terrain("RingLand", [(0.3, (0.0, 0.08, 0.3)), (0.48, (0.02, 0.3, 0.65)), (0.5, (0.2, 0.6, 0.75)),
                                  (0.53, (0.2, 0.45, 0.18)), (0.68, (0.3, 0.42, 0.22)), (0.8, (0.85, 0.88, 0.9))],
                     scale=6.0, sea=0.5, seed=5.0, city=(1.0, 0.85, 0.5), city_str=4.0, bump=0.1)
    metal = hull("RingHull", (0.35, 0.4, 0.48), (0.1, 0.12, 0.15), panel=14.0)
    wall = hull("RingWall", (0.55, 0.62, 0.72), (0.15, 0.17, 0.2), panel=20.0)
    R, H = 2.15, 0.24
    mb = MB(14)
    mb.lathe([(R - 0.005, -H), (R - 0.005, H)], segs=256, mat=land)
    mb.lathe([(R + 0.04, H + 0.02), (R + 0.04, -H - 0.02)], segs=256, mat=metal)
    for z in (-H, H):
        mb.lathe([(R + 0.04, z), (R - 0.09, z)], segs=256, mat=wall)
    kit.mb_object(mb, "Ringworld", tilt)
    sq = M.emit("SqLt", (0.4, 0.8, 1.0), 3.0)
    for i in range(5):
        ang = math.tau * i / 5
        m2 = MB(70 + i)
        m2.box((0.55, 0.012, 0.16), mat=metal)
        m2.box((0.5, 0.016, 0.01), (0, 0, 0.085), mat=sq)
        kit.mb_object(m2, f"Shadow{i}", tilt, (0.95 * math.cos(ang), 0.95 * math.sin(ang), 0),
                      (0, 0, math.degrees(ang) + 90))
    kit.glow_only(kit.annulus("RingAir", R - 0.03, R - 0.005, M.emit("AirM", (0.4, 0.75, 1.0), 1.2), parent=tilt,
                              rot_deg=(0, 0, 0)))


def s15_amethyst_nebula():
    """Amethyst Shard Nebula: violet nebula veils around a crystal-studded amethyst planetoid."""
    kit.setup(rim_col=(0.8, 0.4, 1.0), rim_e=3.0, key_e=3.6)
    for i, (sz, loc, st, seed) in enumerate([(5.0, (0, 0.8, 0), 0.9, 1.0), (3.8, (-0.6, 0.5, 0.4), 0.7, 4.0),
                                             (3.4, (0.8, 0.6, -0.3), 0.6, 7.0)]):
        kit.card(f"Neb{i}", loc, sz, M.nebula(f"NebM{i}", [(0.0, (0.05, 0.0, 0.1)), (0.35, (0.45, 0.1, 0.75)),
                                                           (0.7, (0.85, 0.4, 1.0)), (1.0, (1.0, 0.85, 1.0))],
                                              st, 2.0, seed, 1.4))
    from prop_kit import rock_mesh, orient
    core = rock_mesh("Planetoid", 61, squash=(1.1, 1.0, 0.95), subdiv=5, rough=0.2, craters=4,
                     mat=M.rock("PlanM", (0.36, 0.2, 0.48), (0.06, 0.03, 0.09), accent=((0.85, 0.5, 1.0), 0.8),
                                seed=3, emit_rgb=(0.85, 0.35, 1.0), emit_str=8.0))
    core.scale = (0.9,) * 3
    bpy.context.view_layer.update()
    ame = M.faceted("Amethyst", (0.35, 0.08, 0.6), (0.85, 0.55, 1.0), (0.9, 0.5, 1.0), 10.0, scale=2.0, rough=0.04,
                    tints=[(0.0, (0.5, 0.15, 0.8)), (0.6, (0.75, 0.4, 1.0)), (1.0, (1.0, 0.85, 1.0))])
    rnd = random.Random(15)
    from prop_kit import surface_point
    for i in range(16):
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, -0.1), rnd.uniform(-1, 1))).normalized()
        p, n = surface_point(core, d)
        for k in range(2):
            c = crystal(f"Ame{i}_{k}", r=0.07, h=rnd.uniform(0.25, 0.6) * (1 - 0.35 * k), tip=0.15, mat=ame,
                        seed=i * 3 + k)
            nn = (n + Vector((rnd.gauss(0, 0.25), rnd.gauss(0, 0.25), rnd.gauss(0, 0.25)))).normalized()
            orient(c, p, nn, roll=rnd.uniform(0, 6), sink=0.04)
    for i in range(14):
        a = rnd.uniform(0, math.tau)
        rr = rnd.uniform(1.45, 2.15)
        c = crystal(f"Drift{i}", r=0.045, h=0.15, tip=0.07, mat=ame, seed=80 + i)
        c.location = kit.cam_pos(rr * math.cos(a), rr * math.sin(a) * 0.6, rnd.uniform(-0.5, 0.5))
        c.rotation_euler = (rnd.uniform(0, 6), rnd.uniform(0, 6), 0)


def s16_jade_dyson():
    """Jade Dyson Sphere: emerald star caged by a partial shell of hexagonal collector panels on
    a glowing lattice, open on the near side to show the star."""
    kit.setup(rim_col=(0.3, 1.0, 0.6), rim_e=1.6, key_e=2.6)
    B.star_body("Jade", 0.6, [(0.2, (0.05, 0.6, 0.3)), (0.5, (0.4, 1.0, 0.6)), (0.85, (0.95, 1.0, 0.9))],
                (0.35, 1.0, 0.6), strength=3.5, corona_size=2.2, falloff=0.16, light=(300.0, (0.6, 1.0, 0.75)))
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.55)
    view = Vector(kit.cam_pos(0, 0, 1))
    rnd = random.Random(16)
    kill = [f for f in bm.faces if f.calc_center_median().normalized().dot(view) > 0.55 + rnd.uniform(-0.25, 0.1)
            or rnd.random() < 0.1]
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    frame_bm = bm.copy()
    res = bmesh.ops.inset_individual(bm, faces=bm.faces[:], thickness=0.035, depth=0.0)
    panels = set(bm.faces) - set(res['faces'])
    bmesh.ops.delete(bm, geom=list(res['faces']), context='FACES')
    for f in panels:
        f.material_index = 0
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.03)
    me = bpy.data.meshes.new("DysonPanels")
    bm.to_mesh(me)
    bm.free()
    panel = M.faceted("Panel", (0.02, 0.18, 0.1), (0.1, 0.5, 0.3), (0.3, 1.0, 0.6), 2.0, scale=30, rough=0.15,
                      metallic=0.7)
    me.materials.append(panel)
    shell = kit.link(bpy.data.objects.new("Dyson", me))
    me2 = bpy.data.meshes.new("DysonFrame")
    frame_bm.to_mesh(me2)
    frame_bm.free()
    fr = kit.link(bpy.data.objects.new("DysonFrame", me2))
    wf = fr.modifiers.new("WF", 'WIREFRAME')
    wf.thickness = 0.018
    wf.use_replace = True
    me2.materials.append(hull("Frame", (0.75, 0.7, 0.45), (0.25, 0.22, 0.12), metallic=0.9))
    shell.rotation_euler = fr.rotation_euler = (0.2, 0.1, 0.3)
    lt = M.emit("NodeLt", (0.5, 1.0, 0.65), 10.0)
    nodes = MB(16)
    for v in list(me2.vertices)[::3]:
        nodes.sphere(0.03, tuple(v.co), mat=lt, segs=8, rings=4)
    kit.mb_object(nodes, "DysonNodes", None, rot_deg=(math.degrees(0.2), math.degrees(0.1), math.degrees(0.3)))


def s17_scarlet_magnetar():
    """Scarlet Magnetar Rift: white-hot neutron star wrapped in twisted scarlet magnetic field
    loops, polar flares and a churning plasma glow."""
    kit.setup(key_e=0.8, rim_e=0.0, fill_e=0.0)
    kit.sphere("Magnetar", 0.22, M.star("MagM", [(0.2, (1.0, 0.3, 0.3)), (0.6, (1.0, 0.8, 0.8)), (0.9, (1, 1, 1))], 6.0))
    B.glow_ball("MagGlow", (0, 0, 0), 2.0, (1.0, 0.25, 0.3), 2.2, 3.0)
    B.glow_ball("MagCore", (0, 0, 0), 0.8, (1.0, 0.8, 0.85), 3.0, 2.0)
    axis = kit.empty("Axis", (0, 0, 0), (-18, 24, 0))
    hot = M.emit("FieldHot", (1.0, 0.25, 0.22), 9.0)
    pink = M.emit("FieldPink", (1.0, 0.35, 0.75), 7.0)
    for li, L in enumerate((0.9, 1.35, 1.8, 2.25)):
        for k in range(6):
            phi = math.tau * k / 6 + li * 0.4
            pts = []
            for s in range(25):
                th = 0.25 + (math.pi - 0.5) * s / 24
                r = L * math.sin(th) ** 2
                tw = 0.35 * math.sin(th * 2) * (L / 2.25)
                pts.append((r * math.sin(th) * math.cos(phi + tw), r * math.sin(th) * math.sin(phi + tw), r * math.cos(th)))
            o = tube(f"Field{li}_{k}", pts, 0.012 + 0.004 * (3 - li), hot if (li + k) % 2 == 0 else pink)
            o.parent = axis
            kit.glow_only(o)
    bpy.context.view_layer.update()
    ang = kit.screen_angle(axis.matrix_world.to_3x3() @ Vector((0, 0, 1)))
    kit.card("Flare", (0, 0, 0), 0.32, M.glow("FlareM", (1.0, 0.45, 0.55), 3.0, 1.3), aspect=9.0, roll_deg=ang)


def s18_cobalt_citadel():
    """Cobalt Binary Citadel: twin blue supergiants backlighting a precursor military shipyard
    citadel with a capital hull under construction in its docking frame."""
    kit.setup(rim_col=(0.4, 0.7, 1.0), rim_e=3.0, key_e=2.4, key_col=(0.75, 0.85, 1.0))
    B.star_body("BlueA", 0.62, BLUE, (0.4, 0.65, 1.0), loc=kit.cam_pos(-1.35, 0.85, -3.0), strength=3.0,
                corona_size=1.8, falloff=0.14)
    B.star_body("BlueB", 0.38, BLUE, (0.5, 0.75, 1.0), loc=kit.cam_pos(1.55, -0.95, -3.0), strength=3.2,
                corona_size=1.9, falloff=0.12, seed=3.0)
    metal = hull("Citadel", (0.45, 0.5, 0.6), (0.1, 0.12, 0.16), panel=9.0, accent=((0.2, 0.35, 0.7), 0.3))
    dark = hull("CitDark", (0.16, 0.18, 0.24), (0.05, 0.05, 0.07), panel=12.0)
    lt = M.emit("CitLt", (0.4, 0.75, 1.0), 10.0)
    mb = MB(18)
    mb.cyl(0.32, 1.7, 16, mat=metal)
    mb.cyl(0.42, 0.3, 16, loc=(0, 0, 0.55), mat=dark)
    mb.cyl(0.26, 0.6, 12, loc=(0, 0, 1.1), mat=metal, r2=0.08)
    mb.cyl(0.42, 0.3, 16, loc=(0, 0, -0.55), mat=dark)
    mb.cyl(0.24, 0.5, 12, loc=(0, 0, -1.05), mat=metal, r2=0.1)
    mb.ring(0.9, 1.05, 0.12, 96, metal)
    mb.ring(1.05, 1.08, 0.05, 96, lt)
    for i in range(6):
        a = math.tau * i / 6
        mb.beam((0.3 * math.cos(a), 0.3 * math.sin(a), 0), (0.92 * math.cos(a), 0.92 * math.sin(a), 0), 0.07, mat=dark)
        mb.box((0.1, 0.1, 0.04), (1.0 * math.cos(a), 1.0 * math.sin(a), 0.07), mat=lt)
    for z in (-0.8, -0.4, 0.0, 0.4, 0.8):
        mb.ring(0.33, 0.35, 0.03, 32, mat=lt, m=mtx((0, 0, z)))
    kit.mb_object(mb, "Citadel", None, rot_deg=(64, 0, -28))
    # docking frame with a capital hull under construction
    frame = MB(19)
    for x in (-0.55, 0.55):
        truss(frame, (x, -0.95, 0), (x, 0.95, 0), 0.1, 8, metal)
    for y in (-0.95, 0.0, 0.95):
        truss(frame, (-0.55, y, 0), (0.55, y, 0), 0.08, 4, metal)
    kit.mb_object(frame, "Dock", None, (1.2, -0.6, -0.55), (70, 10, -60))
    B.wreck("Build", 1.6, None, dark, metal, (0.4, 0.75, 1.0), loc=(1.2, -0.62, -0.55), rot_deg=(8, -12, 30),
            broken=False, seed=31)


def s19_aurelia_ring():
    """Aurelia Sovereign Ring: cream-gold banded world encircled by a gilded artificial megaring
    of treasury segments and pylons, lit with consortium traffic lights."""
    kit.setup(rim_col=(1.0, 0.8, 0.4), rim_e=1.6)
    stops = [(0.2, (0.3, 0.15, 0.04)), (0.4, (0.75, 0.5, 0.2)), (0.55, (0.98, 0.86, 0.6)),
             (0.7, (0.85, 0.62, 0.3)), (0.85, (0.5, 0.28, 0.1))]
    gg = M.gas_giant("AureliaM", stops, bands=6.0, warp=0.25, turb=0.1, seed=6.0)
    root, _ = B.planet("Aurelia", 1.15, gg, rot_deg=(14, 14, 0), atmo=((1.0, 0.8, 0.45), 2.2),
                       halo=((1.0, 0.75, 0.35), 0.1, 1.2))
    gold = hull("Gilt", (0.95, 0.7, 0.3), (0.35, 0.22, 0.06), metallic=0.55, rough=0.35, panel=10.0)
    dark = hull("GiltDk", (0.2, 0.17, 0.14), (0.06, 0.05, 0.04), panel=12.0)
    lt = M.emit("GiltLt", (1.0, 0.85, 0.5), 9.0)
    cy = M.emit("GiltCy", (0.35, 0.9, 1.0), 9.0)
    mb = MB(19)
    n = 16
    for i in range(n):
        a0 = math.tau * i / n
        mb.ring(1.7, 2.05, 0.08, 24, gold, arc=(a0 + 0.02, a0 + math.tau / n - 0.02))
        mb.ring(1.78, 1.97, 0.1, 24, dark, arc=(a0 + 0.06, a0 + math.tau / n - 0.06))
        c = (1.875 * math.cos(a0), 1.875 * math.sin(a0), 0)
        mb.box((0.09, 0.42, 0.2), m=mtx(c, (0, 0, a0)), mat=gold)
        mb.box((0.03, 0.3, 0.03), m=mtx((c[0], c[1], 0.11), (0, 0, a0)), mat=lt if i % 3 else cy)
    kit.mb_object(mb, "MegaRing", root)
    dust = [(0.0, (0.8, 0.6, 0.35)), (1.0, (0.95, 0.85, 0.6))]
    B.rings("Dust", 1.3, 1.62, dust, [(0.0, (0, 0, 0)), (0.3, (0.5, 0.5, 0.5)), (0.8, (0.6, 0.6, 0.6)), (1, (0, 0, 0))],
            root, opacity=0.7, freq=30.0)


def s20_event_horizon():
    """Event Horizon Abyss: a violet-blue black hole tearing apart a blue star; the stellar stream
    spirals into the accretion disc."""
    kit.setup(key_e=1.0, rim_e=0.0, fill_e=0.0)
    stops = [(0.0, (0.85, 0.9, 1.0)), (0.3, (0.45, 0.5, 1.0)), (0.6, (0.5, 0.15, 0.85)), (1.0, (0.15, 0.05, 0.4))]
    B.black_hole("Abyss", 0.62, stops, (0.7, 0.75, 1.0), disk_out=1.95, disk_tilt=(11, 14, 0), disk_str=6.0, seed=2.0)
    s = kit.cam_pos(-1.65, 1.15, -0.4)
    B.star_body("Victim", 0.3, BLUE, (0.5, 0.7, 1.0), loc=s, strength=3.0, corona_size=2.2, falloff=0.12)
    stream = M.emit("Stream", (0.35, 0.55, 1.0), 4.0)
    th0, r0 = math.atan2(1.15, -1.65), math.hypot(1.15, -1.65) - 0.25
    pts = []
    for k in range(16):
        t = k / 15
        th = th0 - math.radians(300) * t
        rr = r0 * (1 - t) + 0.72 * t
        pts.append(tuple(kit.cam_pos(rr * math.cos(th), rr * math.sin(th) * (1 - 0.6 * t), 0.15 * (1 - t))))
    kit.glow_only(tube("StreamT", pts, 0.028, stream, taper=[1.4 - 1.2 * k / 15 for k in range(16)]))


def s21_starwright_core():
    """Starwright Dyson Core: white-hot forge star inside three crossed gyroscopic collector
    rings, energy lances feeding the collector nodes."""
    kit.setup(key_e=1.4, rim_e=1.2, rim_col=(1.0, 0.6, 0.3))
    B.star_body("Forge", 0.72, HOT, (1.0, 0.6, 0.2), strength=3.0, corona_size=2.0, falloff=0.14, rays=0.6,
                light=(350.0, (1.0, 0.75, 0.45)))
    metal = hull("Collector", (0.55, 0.45, 0.35), (0.15, 0.1, 0.08), metallic=0.9, panel=10.0)
    panel = M.faceted("Solar", (0.15, 0.07, 0.03), (0.6, 0.3, 0.08), (1.0, 0.5, 0.1), 2.0, scale=24, metallic=0.8)
    lance = M.emit("Lance", (1.0, 0.7, 0.3), 8.0)
    for ri, (rot, R) in enumerate((((70, 0, -20), 1.75), ((70, 0, 50), 1.55), ((15, 62, 0), 1.35))):
        mb = MB(21 + ri)
        mb.ring(R - 0.05, R + 0.05, 0.09, 128, metal)
        for i in range(12):
            a = math.tau * i / 12
            c = (R * math.cos(a), R * math.sin(a), 0)
            mb.box((0.06, 0.26, 0.16), m=mtx(c, (0, 0, a)), mat=panel)
            if i % 3 == 0:
                mb.sphere(0.06, c, mat=lance, segs=10, rings=5)
                mb.beam((c[0] * 0.45, c[1] * 0.45, 0), (c[0] * 0.96, c[1] * 0.96, 0), 0.012, mat=lance, round_=True)
        kit.mb_object(mb, f"Gyro{ri}", None, rot_deg=rot)


def s22_rose_prism():
    """Rose-Prism Sanctum: a colossal rose-quartz bipyramid crystal humming with inner light,
    shards orbiting in a flat refraction disc."""
    kit.setup(rim_col=(1.0, 0.4, 0.8), rim_e=2.4, key_e=2.8)
    bm = bmesh.new()
    top = bm.verts.new((0, 0, 1.55))
    bot = bm.verts.new((0, 0, -1.3))
    ring_a = [bm.verts.new((0.72 * math.cos(math.tau * i / 6), 0.72 * math.sin(math.tau * i / 6), 0.35)) for i in range(6)]
    ring_b = [bm.verts.new((0.72 * math.cos(math.tau * i / 6), 0.72 * math.sin(math.tau * i / 6), -0.25)) for i in range(6)]
    for i in range(6):
        j = (i + 1) % 6
        bm.faces.new((ring_a[i], ring_a[j], top))
        bm.faces.new((ring_b[j], ring_b[i], bot))
        bm.faces.new((ring_b[i], ring_b[j], ring_a[j], ring_a[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("Prism")
    bm.to_mesh(me)
    bm.free()
    nbm = M.faceted("Rose", (0.75, 0.15, 0.45), (1.0, 0.6, 0.85), (1.0, 0.45, 0.85), 5.0, scale=2.5, rough=0.03,
                    tints=[(0.0, (0.55, 0.05, 0.3)), (0.5, (0.95, 0.35, 0.65)), (1.0, (1.0, 0.8, 0.92))])
    me.materials.append(nbm)
    pr = kit.link(bpy.data.objects.new("Prism", me))
    pr.rotation_euler = (math.radians(-8), math.radians(18), math.radians(20))
    B.glow_ball("PrismCore", (0, 0, 0.1), 2.6, (1.0, 0.35, 0.75), 1.1, 2.2)
    disc = kit.empty("Disc", (0, 0, 0), (16, -14, 0))
    rnd = random.Random(22)
    for i in range(34):
        a = rnd.uniform(0, math.tau)
        rr = rnd.uniform(1.25, 2.2)
        c = crystal(f"Shard{i}", r=0.05, h=rnd.uniform(0.1, 0.24), tip=0.08, mat=nbm, seed=i)
        c.parent = disc
        c.location = (rr * math.cos(a), rr * math.sin(a), rnd.gauss(0, 0.04))
        c.rotation_euler = (rnd.uniform(0, 6), rnd.uniform(0, 6), 0)
    kit.glow_only(kit.annulus("Field", 1.2, 2.25, M.ring_bands("FieldM", 1.2, 2.25,
                                                               [(0, (1.0, 0.4, 0.8)), (1, (0.7, 0.3, 1.0))],
                                                               [(0, (0, 0, 0)), (0.3, (0.6, 0.6, 0.6)), (1, (0, 0, 0))],
                                                               0.35, freq=40.0, emit_rgb=(1.0, 0.4, 0.8), emit_str=1.5),
                              parent=disc))


def s23_pulsar_bastion():
    """Hyper-Pulsar Bastion: spinning neutron star firing twin relativistic jets through an
    armoured ring fortress of bastion modules."""
    kit.setup(rim_col=(0.4, 0.9, 1.0), rim_e=2.2, key_e=2.4)
    kit.sphere("Pulsar", 0.24, M.star("PulM", [(0.2, (0.3, 0.7, 1.0)), (0.6, (0.8, 0.95, 1.0)), (0.9, (1, 1, 1))], 6.0))
    B.glow_ball("PulGlow", (0, 0, 0), 1.8, (0.35, 0.8, 1.0), 2.4, 3.0)
    jet_ang = 62
    kit.card("Jet", (0, 0, 0), 0.5, M.glow("JetM", (0.45, 0.85, 1.0), 4.5, 1.1), aspect=9.4, roll_deg=jet_ang)
    kit.card("JetCore", (0, 0, 0), 0.14, M.glow("JetCoreM", (0.85, 0.97, 1.0), 6.0, 0.9), aspect=30.0, roll_deg=jet_ang)
    tilt = kit.empty("BastTilt", (0, 0, 0), (16, -10, 0))
    armor = hull("PBast", (0.35, 0.4, 0.48), (0.08, 0.09, 0.12), panel=8.0, accent=((0.15, 0.4, 0.6), 0.25))
    lt = M.emit("PBLt", (0.35, 0.85, 1.0), 10.0)
    mb = MB(23)
    for i in range(6):
        a0 = math.tau * i / 6
        mb.ring(1.55, 1.8, 0.12, 48, armor, arc=(a0 + 0.08, a0 + math.tau / 6 - 0.08))
        c = (1.68 * math.cos(a0), 1.68 * math.sin(a0), 0)
        mb.cyl(0.17, 0.3, 8, m=mtx(c, (0, 0, a0)), mat=armor)
        mb.cyl(0.05, 0.12, 8, m=mtx((c[0], c[1], 0.2), (0, 0, a0)), mat=lt)
        mb.beam((c[0] * 0.98, c[1] * 0.98, 0.12), (c[0] * 1.2, c[1] * 1.2, 0.3), 0.03, mat=armor)
        mb.ring(1.8, 1.83, 0.04, 48, lt, arc=(a0 + 0.12, a0 + math.tau / 6 - 0.12))
    kit.mb_object(mb, "Bastion", tilt)


def s24_singularity_gate():
    """Obsidian Singularity Gate: a colossal obsidian gate ring framing a swirling singularity
    portal, guarded by sentinel pylons."""
    kit.setup(rim_col=(0.7, 0.4, 1.0), rim_e=2.6, key_e=2.6)
    from mega_kit import vortex
    tilt = kit.empty("GateTilt", (0, 0, 0), (56, -18, -16))
    obs = M.faceted("GateObs", (0.02, 0.02, 0.03), (0.1, 0.08, 0.14), (0.75, 0.35, 1.0), 2.0, scale=5.0,
                    rough=0.1, metallic=0.5)
    gold = hull("GateGold", (0.95, 0.72, 0.3), (0.35, 0.22, 0.06), metallic=0.55, rough=0.35)
    lt = M.emit("GateLt", (0.8, 0.45, 1.0), 12.0)
    mb = MB(24)
    mb.torus(1.72, 0.26, 128, 16, mat=obs)
    for i in range(12):
        a = math.tau * i / 12
        c = (1.72 * math.cos(a), 1.72 * math.sin(a), 0)
        mb.box((0.5, 0.2, 0.62), m=mtx(c, (0, 0, a)), mat=obs if i % 2 else gold)
        mb.box((0.06, 0.24, 0.66), m=mtx((c[0] * 0.86, c[1] * 0.86, 0), (0, 0, a)), mat=lt)
    for k in (-1, 1):
        mb.ring(1.42, 1.45, 0.04, 128, lt, m=mtx((0, 0, k * 0.2)))
    kit.mb_object(mb, "Gate", tilt)
    portal = vortex("PortalM", [(0.0, (0.0, 0.0, 0.0)), (0.3, (0.35, 0.1, 0.8)), (0.7, (0.75, 0.4, 1.0)),
                                (1.0, (0.2, 0.05, 0.5))], 5.0, 7.0, 0.22, 3.0, 4.0)
    pt = kit.annulus("Portal", 0.0, 1.0, portal, parent=tilt)
    pt.scale = (1.45,) * 3
    kit.glow_only(pt)
    kit.sphere("Singularity", 0.3, M.void_black("SingM", (0.8, 0.5, 1.0), 2.0), parent=tilt)


def s25_omega_citadel():
    """Omega Horizon Citadel: gold-lit ecumenopolis capital world, twin crossed orbital defence
    rings and the blazing galactic core behind it."""
    kit.setup(rim_col=(1.0, 0.8, 0.4), rim_e=2.4, key_e=2.8)
    B.glow_ball("CoreGlow", kit.cam_pos(0.2, 0.3, -4.0), 5.2, (1.0, 0.75, 0.4), 1.0, 2.4)
    surf = M.city_world("OmegaM", n=72.0)
    root, _ = B.planet("Omega", 1.15, surf, rot_deg=(10, -10, 0), atmo=((1.0, 0.8, 0.45), 1.6),
                       halo=((1.0, 0.75, 0.35), 0.08, 0.9))
    metal = hull("OmegaRing", (0.85, 0.66, 0.32), (0.3, 0.2, 0.08), metallic=0.55, rough=0.35)
    for i, rot in enumerate(((14, -22, 0), (34, 30, 0))):
        e = kit.empty(f"ORing{i}", (0, 0, 0), rot)
        B.station_ring(f"Defence{i}", 1.78 + 0.22 * i, e, metal, (0.35, 0.9, 1.0) if i else (1.0, 0.8, 0.4),
                       modules=12, hub=False, width=0.085, seed=40 + i)
    spire = hull("Spire", (0.9, 0.75, 0.45), (0.3, 0.22, 0.1), metallic=1.0)
    mb = MB(25)
    for d in [(-0.3, -0.85, 0.45), (0.2, -0.9, 0.35), (-0.65, -0.65, 0.2)]:
        n = Vector(d).normalized()
        mb.cyl(0.03, 0.4, 8, m=mtx(tuple(n * 1.17), n.to_track_quat('Z', 'Y').to_euler()), mat=spire, r2=0.005)
    kit.mb_object(mb, "Spires", root)


BUILDERS = {
    "sector_13": s13_twin_sun_foundry, "sector_14": s14_azure_ringworld, "sector_15": s15_amethyst_nebula,
    "sector_16": s16_jade_dyson, "sector_17": s17_scarlet_magnetar, "sector_18": s18_cobalt_citadel,
    "sector_19": s19_aurelia_ring, "sector_20": s20_event_horizon, "sector_21": s21_starwright_core,
    "sector_22": s22_rose_prism, "sector_23": s23_pulsar_bastion, "sector_24": s24_singularity_gate,
    "sector_25": s25_omega_citadel,
}
