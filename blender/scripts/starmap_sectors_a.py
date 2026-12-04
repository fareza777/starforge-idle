"""
Star-map sectors S01-S12 (Outer Frontier + early Mid-Rim). Each builder fills a fresh scene;
bake_starmap.py renders it.
"""
import math
import random

from mathutils import Vector

import starmap_bodies as B
import starmap_kit as kit
import starmap_mats as M
from mega_kit import MB, hull, mtx


def s01_scrap_belt():
    """Outer Scrap Belt: rust-brown cratered dwarf planet inside a dense belt of rocks and
    salvage scrap, a gutted freighter hull and amber salvage beacons."""
    kit.setup(rim_col=(1.0, 0.6, 0.3), rim_e=1.4)
    root, _ = B.planet("Dwarf", 1.15, M.terrain("DwarfM", [(0.2, (0.1, 0.05, 0.03)), (0.45, (0.42, 0.2, 0.09)),
                                                          (0.6, (0.62, 0.38, 0.2)), (0.8, (0.8, 0.66, 0.5))],
                                                crater=1.0, crater_scale=5.0, scale=2.4, seed=2.0, bump=0.6),
                       rot_deg=(10, -8, 0), halo=((1.0, 0.6, 0.3), 0.08, 0.6))
    belt = kit.empty("Belt", (0, 0, 0), (12, -14, 0))
    rocks = kit.rock_meshes("BeltRock", 6, 11, subdiv=3, rough=0.35)
    rmats = [M.rock("RockA", (0.36, 0.28, 0.22), (0.08, 0.06, 0.05), seed=1),
             M.rock("RockB", (0.3, 0.3, 0.32), (0.06, 0.06, 0.07), accent=((0.75, 0.42, 0.2), 0.5), metallic=0.3, seed=4)]
    kit.belt("Rk", rocks, rmats, 280, 1.9, 0.45, 0.12, (0.025, 0.11), seed=3, parent=belt)
    scrap = hull("Scrap", (0.42, 0.3, 0.22), (0.14, 0.1, 0.08), panel=6.0, wear=0.8, accent=((0.7, 0.32, 0.12), 0.3))
    dark = hull("ScrapDk", (0.16, 0.16, 0.18), (0.05, 0.05, 0.06), panel=8.0)
    rnd = random.Random(7)
    mb = MB(7)
    lt = M.emit("Beacon", (1.0, 0.55, 0.12), 30.0)
    for i in range(46):
        a = rnd.uniform(0, math.tau)
        rr = 1.9 + rnd.gauss(0, 0.2)
        p = (rr * math.cos(a), rr * math.sin(a), rnd.gauss(0, 0.05))
        s = rnd.uniform(0.03, 0.09)
        kind = rnd.random()
        rot = (rnd.uniform(0, 6), rnd.uniform(0, 6), rnd.uniform(0, 6))
        if kind < 0.45:
            mb.box((s * 2.2, s, s * 0.35), p, rot, mat=scrap)
        elif kind < 0.75:
            mb.cyl(s * 0.5, s * 2.5, 8, loc=p, rot=rot, mat=dark)
        else:
            mb.beam(p, (p[0] + s * 3, p[1] + s, p[2] + s), s * 0.25, mat=scrap)
        if i % 6 == 0:
            mb.sphere(0.026, (p[0], p[1], p[2] + s * 0.6), mat=lt, segs=8, rings=4)
    kit.mb_object(mb, "ScrapField", belt)
    B.wreck("Freighter", 1.1, None, scrap, dark, (1.0, 0.55, 0.15), loc=(1.15, -1.2, -0.55), rot_deg=(8, 18, 152), seed=4)
    B.wreck("Skiff", 0.5, None, dark, scrap, (1.0, 0.4, 0.1), loc=(-1.55, -1.0, 0.72), rot_deg=(-12, 30, 30), seed=9)


def s02_ferrite_drift():
    """Ferrite Asteroid Drift: huge iron-veined asteroid worked by mining rigs and a crimson
    ore-hauler, smaller ore rocks drifting around it."""
    kit.setup(rim_col=(1.0, 0.35, 0.25), rim_e=1.8)
    from prop_kit import rock_mesh
    big = rock_mesh("Ferrite", 21, squash=(1.55, 1.05, 0.9), subdiv=6, rough=0.32, craters=9, strata=0.06,
                    mat=M.rock("FerriteM", (0.46, 0.24, 0.16), (0.09, 0.04, 0.03), accent=((0.95, 0.55, 0.3), 1.0),
                               metallic=0.25, crater=0.5, seed=3, emit_rgb=(1.0, 0.35, 0.06), emit_str=9.0))
    big.scale = (1.22,) * 3
    big.rotation_euler = (0.3, -0.2, 0.35)
    rmeshes = kit.rock_meshes("Ore", 5, 22, subdiv=3, rough=0.3)
    ore = M.rock("OreM", (0.32, 0.24, 0.2), (0.06, 0.05, 0.05), accent=((0.8, 0.5, 0.3), 0.6), metallic=0.3, seed=6)
    field = kit.empty("Field", (0, 0, 0), (14, -10, 0))
    kit.belt("Ore", rmeshes, [ore], 70, 2.05, 0.4, 0.5, (0.04, 0.2), seed=5, parent=field)
    metal = hull("Rig", (0.55, 0.55, 0.58), (0.15, 0.15, 0.17), panel=8.0)
    import bpy
    bpy.context.view_layer.update()
    from prop_kit import surface_point
    for i, d in enumerate([(-0.4, -0.7, 0.6), (0.3, -0.8, 0.55), (-0.95, -0.4, 0.2), (0.75, -0.5, 0.45)]):
        p, n = surface_point(big, d)
        B.mining_rig(f"Rig{i}", None, metal, (1.0, 0.5, 0.15), p - n * 0.02, n, scale=1.15 + 0.15 * (i % 2), seed=i + 3)
        B.glow_ball(f"RigGlow{i}", p + n * 0.5, 0.5, (1.0, 0.55, 0.2), 1.2, 2.5)
    red = hull("Corsair", (0.55, 0.08, 0.07), (0.12, 0.03, 0.03), panel=7.0, accent=((0.8, 0.8, 0.82), 0.2))
    B.wreck("Hauler", 0.85, None, red, metal, (1.0, 0.25, 0.2), loc=(-1.25, -1.6, -0.75), rot_deg=(5, 10, 24),
            broken=False, seed=12)
    kit.card("Dust", (0, 0.4, 0), 4.6, M.nebula("DustM", [(0, (0, 0, 0)), (0.5, (0.5, 0.14, 0.06)), (1, (1.0, 0.5, 0.2))],
                                               0.35, 1.6, 4.0, 1.6))


def s03_cryo_comet():
    """Cryo-Comet Expanse: glacial comet nucleus with a glowing coma and twin ion/dust tails,
    trailed by a ring of icy fragments."""
    kit.setup(rim_col=(0.5, 0.85, 1.0), rim_e=2.0, key_col=(0.9, 0.95, 1.0))
    from prop_kit import rock_mesh
    head = Vector(kit.cam_pos(-0.95, -0.35, 0.0))
    nuc = rock_mesh("Nucleus", 31, squash=(1.3, 1.0, 0.85), subdiv=5, rough=0.28, craters=5,
                    mat=M.ice("NucM", crack_str=2.5, scale=2.0))
    nuc.location = head
    nuc.scale = (0.85,) * 3
    nuc.rotation_euler = (0.4, 0.2, 0.9)
    B.glow_ball("Coma", head, 2.8, (0.45, 0.85, 1.0), 1.8, 2.4)
    B.glow_ball("ComaCore", head, 1.0, (0.8, 0.95, 1.0), 1.2, 2.0)
    B.comet_tail("IonTail", head, 30, 4.1, 0.9, (0.25, 0.65, 1.0), 3.0, seed=2)
    B.comet_tail("DustTail", head, 16, 3.6, 1.4, (0.75, 0.9, 1.0), 2.0, seed=5)
    shards = kit.rock_meshes("IceShard", 4, 33, subdiv=2, rough=0.3)
    icem = M.ice("ShardM", crack_str=1.2, scale=4.0, seed=2)
    rnd = random.Random(3)
    for i in range(26):
        t = rnd.random()
        ang = math.radians(20 + rnd.gauss(0, 6))
        dist = 0.7 + t * 2.6
        off = kit.cam_pos(math.cos(ang) * dist, math.sin(ang) * dist + rnd.gauss(0, 0.18), rnd.gauss(0, 0.3))
        p = head + off
        if abs(p.x) < 2.25 and abs(p.z) < 1.6:
            kit.instance(f"Shard{i}", shards[i % 4], icem, p, (rnd.random() * 6, rnd.random() * 6, 0),
                         0.03 + 0.07 * (1 - t) * rnd.random())


def s04_cobalt_giant():
    """Cobalt Gas Reach: cobalt banded gas giant, great storm, wide ring system with a Cassini
    gap (real transparency + planet shadow across the rings), siphon moon."""
    kit.setup(rim_col=(0.35, 0.6, 1.0), rim_e=1.8)
    stops = [(0.2, (0.01, 0.03, 0.18)), (0.38, (0.03, 0.12, 0.5)), (0.5, (0.1, 0.38, 0.85)),
             (0.6, (0.45, 0.72, 0.95)), (0.72, (0.05, 0.2, 0.65)), (0.9, (0.01, 0.06, 0.3))]
    gg = M.gas_giant("CobaltM", stops, bands=5.0, warp=0.35, turb=0.12, seed=1.0,
                     storm=((-0.45, -0.82, -0.36), 0.2, (0.8, 0.92, 1.0), (0.35, 0.65, 1.0)))
    root, _ = B.planet("Giant", 1.28, gg, rot_deg=(12, -16, 0), atmo=((0.4, 0.7, 1.0), 2.5),
                       halo=((0.35, 0.6, 1.0), 0.1, 1.2))
    rs = [(0.0, (0.55, 0.62, 0.75)), (0.3, (0.85, 0.82, 0.75)), (0.55, (0.95, 0.9, 0.8)),
          (0.75, (0.6, 0.7, 0.85)), (1.0, (0.45, 0.55, 0.75))]
    dens = [(0.0, (0.15, 0.15, 0.15)), (0.12, (0.6, 0.6, 0.6)), (0.5, (1, 1, 1)), (0.6, (0.9, 0.9, 0.9)),
            (0.62, (0.0, 0.0, 0.0)), (0.66, (0.0, 0.0, 0.0)), (0.68, (0.8, 0.8, 0.8)), (0.92, (0.55, 0.55, 0.55)),
            (1.0, (0.0, 0.0, 0.0))]
    B.rings("Rings", 1.55, 2.38, rs, dens, root, opacity=1.0, freq=26.0)
    moon = M.terrain("MoonM", [(0.3, (0.25, 0.28, 0.35)), (0.6, (0.55, 0.6, 0.7)), (0.8, (0.8, 0.85, 0.9))],
                     crater=1.0, crater_scale=4.0, seed=8.0)
    B.planet("Moon", 0.2, moon, loc=(1.95, -1.2, 1.0))


def s05_helios_corona():
    """Helios Corona Basin: blazing G-type star with turbulent plasma, corona streamers and
    looping prominences, guarded by a photonic defence array of mirror satellites."""
    kit.setup(rim_e=0.0, key_e=2.0)
    stops = [(0.2, (0.8, 0.12, 0.0)), (0.45, (1.0, 0.38, 0.02)), (0.7, (1.0, 0.62, 0.12)), (0.92, (1.0, 0.85, 0.45))]
    B.star_body("Helios", 1.12, stops, (1.0, 0.55, 0.15), strength=2.2, corona_size=1.95,
                falloff=0.11, rays=0.75, corona_str=2.2, light=(400.0, (1.0, 0.8, 0.5)))
    from prop_kit import tube
    prom = M.emit("Prom", (1.0, 0.36, 0.06), 7.0)
    rnd = random.Random(4)
    for i in range(6):
        a0 = rnd.uniform(0, 360)
        span = rnd.uniform(8, 20)
        h = rnd.uniform(0.12, 0.32)
        pts = []
        for k in range(9):
            t = k / 8
            a = math.radians(a0 + span * (t - 0.5))
            rr = 1.08 + h * math.sin(t * math.pi) ** 0.8 + rnd.uniform(-0.015, 0.015)
            pts.append(tuple(kit.cam_pos(rr * math.cos(a), rr * math.sin(a), -0.1)))
        tw = rnd.uniform(0.025, 0.05)
        o = tube(f"Prom{i}", pts, tw, prom, taper=[1.8, 1.2, 0.9, 0.8, 0.7, 0.8, 0.9, 1.2, 1.8])
        kit.glow_only(o)
    metal = hull("Array", (0.7, 0.68, 0.62), (0.2, 0.2, 0.22), metallic=0.9, rough=0.25)
    mirror = M.faceted("Mirror", (0.5, 0.45, 0.3), (0.9, 0.75, 0.4), (1.0, 0.7, 0.3), 2.0, scale=14, metallic=0.9)
    orbit = kit.empty("Orbit", (0, 0, 0), (14, -18, 0))
    for i in range(7):
        a = math.tau * i / 7 + 0.3
        mb = MB(20 + i)
        mb.box((0.05, 0.05, 0.12), mat=metal)
        mb.box((0.32, 0.012, 0.16), (0, 0, 0), mat=mirror)
        mb.beam((0, 0, 0.06), (0, 0, 0.16), 0.012, mat=metal)
        kit.mb_object(mb, f"Sat{i}", orbit, (1.95 * math.cos(a), 1.95 * math.sin(a), 0), (0, 0, math.degrees(a) + 90))
    kit.glow_only(kit.annulus("OrbitLine", 1.94, 1.96, M.emit("OrbitM", (1.0, 0.7, 0.35), 1.5), parent=orbit))


def s06_emerald_biodrift():
    """Emerald Bio-Drift: jungle-and-lagoon ocean world under swirling cloud, teal atmosphere,
    bioluminescent night-side habitats and an orbital biosphere ring with garden pods."""
    kit.setup(rim_col=(0.35, 1.0, 0.75), rim_e=1.4)
    stops = [(0.3, (0.0, 0.08, 0.12)), (0.47, (0.0, 0.3, 0.35)), (0.5, (0.05, 0.55, 0.5)),
             (0.52, (0.12, 0.42, 0.12)), (0.6, (0.06, 0.32, 0.08)), (0.7, (0.2, 0.42, 0.12)), (0.82, (0.45, 0.42, 0.3))]
    surf = M.terrain("EdenM", stops, scale=1.8, sea=0.5, seed=4.0, city=(0.3, 1.0, 0.7), city_str=8.0, bump=0.2,
                     ice=0.9)
    root, _ = B.planet("Eden", 1.3, surf, rot_deg=(16, -12, 20), atmo=((0.35, 0.95, 0.85), 3.0),
                       halo=((0.3, 0.9, 0.8), 0.1, 1.4), cloud=M.clouds("EdenCloud", cover=0.56, seed=6.0))
    metal = hull("Hab", (0.75, 0.78, 0.8), (0.25, 0.28, 0.3), panel=9.0)
    ring = kit.empty("HabTilt", (0, 0, 0), (13, -12, 0))
    B.station_ring("HabRing", 1.95, ring, metal, (0.35, 1.0, 0.65), modules=10, hub=False, width=0.075)
    glass = M.faceted("Pod", (0.1, 0.4, 0.2), (0.3, 0.9, 0.5), (0.4, 1.0, 0.6), 3.0, scale=20)
    for i in range(10):
        a = math.tau * (i + 0.5) / 10
        kit.sphere(f"Pod{i}", 0.07, glass, loc=(1.95 * math.cos(a), 1.95 * math.sin(a), 0.03), parent=ring, segs=24)


def s07_obsidian_reach():
    """Obsidian Warlord Reach: black volcanic-glass world, facets glinting, crimson magma seams,
    ringed by an armoured bastion of siege platforms."""
    kit.setup(rim_col=(1.0, 0.25, 0.25), rim_e=2.2)
    surf = M.faceted("ObsM", (0.012, 0.01, 0.014), (0.07, 0.05, 0.08), (1.0, 0.12, 0.08), 9.0, scale=6.0,
                     rough=0.06, metallic=0.1)
    root, _ = B.planet("Obsidian", 1.25, surf, rot_deg=(6, -10, 0), atmo=((1.0, 0.2, 0.15), 1.2, 4.0),
                       halo=((1.0, 0.2, 0.12), 0.07, 1.0))
    armor = hull("Bastion", (0.22, 0.2, 0.24), (0.05, 0.04, 0.06), panel=7.0, accent=((0.55, 0.06, 0.06), 0.25))
    tilt = kit.empty("BastionTilt", (0, 0, 0), (15, -16, 0))
    mb = MB(17)
    red = M.emit("WarLt", (1.0, 0.12, 0.08), 10.0)
    for i in range(8):
        a0 = math.tau * i / 8
        mb.ring(1.78, 1.98, 0.07, 64, armor, arc=(a0 + 0.06, a0 + math.tau / 8 - 0.06))
        c = (1.88 * math.cos(a0 + 0.39), 1.88 * math.sin(a0 + 0.39), 0)
        mb.box((0.16, 0.22, 0.14), m=mtx(c, (0, 0, a0)), mat=armor)
        mb.cyl(0.03, 0.34, 8, loc=(c[0] * 1.08, c[1] * 1.08, 0.12), rot=(0, 0.5, a0), mat=armor)
        mb.box((0.05, 0.08, 0.02), m=mtx((c[0], c[1], 0.08), (0, 0, a0)), mat=red)
    kit.mb_object(mb, "Bastion", tilt)
    kit.glow_only(kit.annulus("BastionGlow", 1.985, 2.0, M.emit("BGlowM", (1.0, 0.15, 0.1), 6.0), parent=tilt))


def s08_quantum_rift():
    """Quantum Rift Corridor: violet world caged in a glowing precursor lattice, phase-shifted
    prism shards orbiting where folded space bends."""
    kit.setup(rim_col=(0.55, 0.4, 1.0), rim_e=2.0)
    surf = M.faceted("QM", (0.08, 0.03, 0.18), (0.25, 0.12, 0.5), (0.3, 0.95, 1.0), 6.0, scale=4.0,
                     rough=0.2, tints=[(0.0, (0.05, 0.02, 0.14)), (0.6, (0.22, 0.1, 0.45)), (1.0, (0.12, 0.35, 0.6))])
    root, _ = B.planet("Quantum", 1.12, surf, rot_deg=(20, 10, 30), atmo=((0.6, 0.4, 1.0), 2.4),
                       halo=((0.5, 0.4, 1.0), 0.1, 1.3))
    import bpy
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.42)
    me = bpy.data.meshes.new("Lattice")
    bm.to_mesh(me)
    bm.free()
    lat = kit.link(bpy.data.objects.new("Lattice", me))
    wf = lat.modifiers.new("WF", 'WIREFRAME')
    wf.thickness = 0.022
    wf.use_replace = True
    me.materials.append(M.emit("LatM", (0.2, 0.9, 1.0), 4.0))
    lat.rotation_euler = (0.4, 0.3, 0.2)
    lat.parent = root
    nodes = MB(3)
    nmat = M.emit("NodeM", (0.85, 0.6, 1.0), 12.0)
    for v in me.vertices:
        nodes.sphere(0.04, tuple(v.co), mat=nmat, segs=10, rings=5)
    kit.mb_object(nodes, "LatNodes", lat)
    from prop_kit import crystal
    prism = M.faceted("Prism", (0.2, 0.75, 0.9), (0.7, 0.4, 1.0), (0.4, 1.0, 1.0), 3.0, scale=3.0, rough=0.05)
    rnd = random.Random(8)
    for i in range(9):
        a = math.tau * i / 9 + rnd.uniform(-0.2, 0.2)
        rr = rnd.uniform(1.85, 2.2)
        c = crystal(f"Prism{i}", r=0.07, h=0.24, tip=0.1, mat=prism, seed=i)
        c.location = kit.cam_pos(rr * math.cos(a), rr * math.sin(a) * 0.55, rnd.uniform(-0.3, 0.3))
        c.rotation_euler = (rnd.uniform(0, 6), rnd.uniform(0, 6), rnd.uniform(0, 6))
    B.glow_ball("Fold", (0, 0, 0), 5.0, (0.45, 0.3, 1.0), 0.35, 2.5)


def s09_crimson_storm():
    """Crimson Pulsar Rift: storm-wracked crimson giant with a vast cyclone eye and lightning,
    scoured by the beams of a nearby pulsar."""
    kit.setup(rim_col=(1.0, 0.3, 0.5), rim_e=2.0)
    stops = [(0.2, (0.12, 0.0, 0.02)), (0.4, (0.45, 0.03, 0.06)), (0.55, (0.85, 0.2, 0.12)),
             (0.68, (1.0, 0.55, 0.35)), (0.8, (0.5, 0.05, 0.1))]
    gg = M.gas_giant("CrimsonM", stops, bands=4.0, warp=0.6, turb=0.2, seed=3.0,
                     storm=((-0.3, -0.9, 0.3), 0.45, (1.0, 0.7, 0.5), (0.35, 0.02, 0.05)))
    root, _ = B.planet("Crimson", 1.25, gg, rot_deg=(8, 18, 0), atmo=((1.0, 0.35, 0.3), 2.4),
                       halo=((1.0, 0.25, 0.3), 0.1, 1.2),
                       cloud=M.clouds("CrimCloud", (1.0, 0.75, 0.7), cover=0.62, scale=4.0, storm_rgb=(0.6, 0.1, 0.12)))
    # pulsar behind-right with crossed beams
    p = Vector(kit.cam_pos(1.55, 1.05, -2.0))
    B.glow_ball("Pulsar", p, 0.9, (0.75, 0.85, 1.0), 4.0, 2.5)
    kit.sphere("PulsarCore", 0.07, M.emit("PCoreM", (0.8, 0.9, 1.0), 30.0), loc=p)
    kit.card("Beams", p, 0.16, M.glow("BeamM", (0.6, 0.8, 1.0), 5.0, 1.2), aspect=8.0, roll_deg=150)


def s10_aetherium_core():
    """Aetherium Crystal Core: fractured teal world split by giant cyan-gold crystal spires,
    resonant shards floating in its glow."""
    kit.setup(rim_col=(0.3, 1.0, 1.0), rim_e=1.8)
    surf = M.terrain("AethM", [(0.25, (0.03, 0.06, 0.09)), (0.5, (0.12, 0.2, 0.26)), (0.7, (0.3, 0.38, 0.42))],
                     cracks=((0.3, 1.0, 0.95), 10.0, 0.03, 3.0), crater=0.4, seed=7.0, bump=0.5)
    root, body = B.planet("Aeth", 1.08, surf, rot_deg=(10, -5, 0), atmo=((0.3, 0.95, 1.0), 2.0),
                          halo=((0.3, 0.9, 1.0), 0.1, 1.2))
    from prop_kit import crystal, orient
    cyan = M.faceted("CrysC", (0.1, 0.65, 0.75), (0.6, 0.98, 1.0), (0.4, 1.0, 1.0), 6.0, scale=2.5, rough=0.04)
    gold = M.faceted("CrysG", (0.6, 0.4, 0.08), (1.0, 0.85, 0.4), (1.0, 0.75, 0.25), 6.0, scale=2.5, rough=0.06,
                     metallic=0.6)
    rnd = random.Random(10)
    dirs = [(-0.3, -0.75, 0.6), (0.4, -0.7, 0.55), (-0.85, -0.35, 0.25), (0.15, -0.6, 0.85), (0.9, -0.3, 0.2),
            (-0.5, -0.55, -0.6), (0.55, -0.6, -0.5), (0.0, -0.3, 0.95)]
    for i, d in enumerate(dirs):
        n = Vector(d).normalized()
        h = rnd.uniform(0.45, 0.95) * (1.25 if i in (0, 3) else 1.0)
        for k in range(3):
            c = crystal(f"Spire{i}_{k}", r=0.09 + 0.05 * (k == 0), h=h * (1 - 0.3 * k), tip=0.25, mat=cyan if (i + k) % 3 else gold,
                        seed=i * 7 + k)
            nn = (n + Vector((rnd.gauss(0, 0.18), rnd.gauss(0, 0.18), rnd.gauss(0, 0.18)))).normalized()
            orient(c, n * 1.0, nn, roll=rnd.uniform(0, 6), sink=0.05)
    for i in range(12):
        a = rnd.uniform(0, math.tau)
        rr = rnd.uniform(1.6, 2.15)
        c = crystal(f"Float{i}", r=0.05, h=0.16, tip=0.08, mat=cyan if i % 2 else gold, seed=40 + i)
        c.location = kit.cam_pos(rr * math.cos(a), rr * math.sin(a) * 0.7, rnd.uniform(-0.5, 0.5))
        c.rotation_euler = (rnd.uniform(0, 6), rnd.uniform(0, 6), 0)
    B.glow_ball("Resonance", (0, 0, 0), 4.6, (0.3, 0.9, 1.0), 0.4, 2.2)


def s11_singularity_well():
    """Void Singularity Well: dormant supermassive black hole, blazing amber-violet accretion
    disc, lensed far-side arc and a razor photon ring."""
    kit.setup(rim_e=0.0, key_e=1.5)
    stops = [(0.0, (1.0, 0.95, 0.8)), (0.35, (1.0, 0.65, 0.2)), (0.65, (0.85, 0.25, 0.6)), (1.0, (0.3, 0.1, 0.6))]
    B.black_hole("Well", 0.78, stops, (1.0, 0.85, 0.6), disk_out=2.35, disk_tilt=(9, -12, 0), disk_str=6.5)


def s12_derelict_armada():
    """Silent Derelict Armada: a large, well-lit pale dead moon with two big broken dreadnought
    hulls silhouetted in front of it, emergency lights still burning, cool rim light."""
    kit.setup(rim_col=(0.55, 0.78, 1.0), rim_e=3.6, key_e=4.0, fill_e=0.2)
    moon = M.terrain("DeadM", [(0.3, (0.3, 0.31, 0.33)), (0.55, (0.55, 0.55, 0.56)), (0.8, (0.82, 0.82, 0.8))],
                     crater=1.0, crater_scale=4.0, seed=12.0, bump=0.7)
    B.planet("DeadMoon", 1.35, moon, loc=tuple(kit.cam_pos(0.25, 0.3, -1.2)),
             atmo=((0.55, 0.75, 1.0), 1.2, 5.0), halo=((0.55, 0.78, 1.0), 0.08, 1.1))
    grey = hull("Derelict", (0.66, 0.68, 0.72), (0.2, 0.2, 0.23), panel=7.0, wear=0.9, accent=((0.5, 0.28, 0.15), 0.3))
    dark = hull("DerelictDk", (0.22, 0.23, 0.26), (0.06, 0.06, 0.07), panel=10.0)
    B.wreck("Dread", 3.5, None, grey, dark, (0.3, 0.9, 1.0), loc=tuple(kit.cam_pos(-0.25, -0.85, 1.8)),
            rot_deg=(4, -6, 16), seed=21)
    B.glow_ball("DreadFire", kit.cam_pos(0.62, -0.62, 2.2), 0.8, (1.0, 0.45, 0.15), 1.4, 2.5)
    B.wreck("Cruiser", 1.8, None, grey, dark, (1.0, 0.4, 0.2), loc=tuple(kit.cam_pos(1.15, 0.05, 2.0)),
            rot_deg=(-8, 12, 205), seed=22)
    mb = MB(9)
    rnd = random.Random(9)
    for i in range(14):
        p = tuple(kit.cam_pos(rnd.uniform(-1.6, 1.6), rnd.uniform(-1.3, -0.2), rnd.uniform(1.0, 2.4)))
        s = rnd.uniform(0.05, 0.1)
        mb.box((s * 2.2, s, s * 0.35), p, (rnd.random() * 6, rnd.random() * 6, 0), mat=grey if i % 2 else dark)
    kit.mb_object(mb, "Debris", None)


BUILDERS = {
    "sector_01": s01_scrap_belt, "sector_02": s02_ferrite_drift, "sector_03": s03_cryo_comet,
    "sector_04": s04_cobalt_giant, "sector_05": s05_helios_corona, "sector_06": s06_emerald_biodrift,
    "sector_07": s07_obsidian_reach, "sector_08": s08_quantum_rift, "sector_09": s09_crimson_storm,
    "sector_10": s10_aetherium_core, "sector_11": s11_singularity_well, "sector_12": s12_derelict_armada,
}
