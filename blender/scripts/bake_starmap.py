"""
ULTRA-DETAILED 3D GALACTIC STAR-MAP ASSETS (12 Unique Star Systems + 3 Anomalies) in Blender 5.3!
Each of the 12 sectors gets its own iconic 512x512 sculpted cel-shaded + luminous 3D celestial body:
  - Ringed gas giants, volcanic magma planetoids, frozen crystal moons, Dyson harvester rings,
    fortress worlds, neutron pulsars with polar jets, black-hole singularities, and the Sovereign Apex Megastructure!
Plus 3 animated-ready 3D Anomaly Beacons (Supply Vault, Quantum Rift, Precursor Signal).
"""
import os
import sys
import math
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from bake_utils import (
    reset_scene,
    make_cel_material,
    make_pbr_material,
    add_box,
    add_cylinder,
    add_cone,
    add_toon_outline,
    render_to,
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "starmap"))


def srgb_lin(r, g, b):
    return (r ** 2.2, g ** 2.2, b ** 2.2)


def map_scene(ortho=5.4):
    scene = reset_scene(
        res_x=512,
        res_y=512,
        ortho_scale=ortho,
        cam_pos=(0.0, -2.4, 9.2),
        cam_rot=(math.radians(14.5), 0, 0),
    )
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 48
    return scene


def add_sphere(name, radius, loc, mat, segments=32, rings=18, outline=0.055):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def add_ico(name, radius, loc, mat, subdiv=2, scale=(1, 1, 1), rot=(0, 0, 0), outline=0.05):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def add_ring(name, major_r, minor_r, loc, rot, mat, major_seg=48, minor_seg=12, scale=(1, 1, 0.35), outline=0.0):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r, minor_radius=minor_r, major_segments=major_seg, minor_segments=minor_seg, location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def bake_sector(sector_id: int):
    map_scene(5.5)
    ol = 0.055

    if sector_id == 1:
        # S01: Outer Scrap Belt — Industrial asteroid moon + metallic orbital salvage ring + orbiting debris chunks
        m_rock = make_cel_material("S1Rock", srgb_lin(0.46, 0.39, 0.34), 0.42, 1.30)
        m_steel = make_cel_material("S1Steel", srgb_lin(0.32, 0.38, 0.48), 0.45, 1.32)
        m_glow = make_pbr_material("S1Glow", (*srgb_lin(1.0, 0.62, 0.16), 1.0), emission=(*srgb_lin(1.0, 0.62, 0.16), 1.0), emission_strength=4.2)
        add_ico("CoreMoon", 1.24, (0, 0, 0), m_rock, subdiv=2, scale=(1.06, 0.96, 0.94), outline=ol)
        add_ring("DockRing", 1.98, 0.15, (0, 0, 0), (math.radians(66), math.radians(16), 0), m_steel, scale=(1, 1, 0.45), outline=ol * 0.75)
        add_ring("BeaconStrip", 1.82, 0.05, (0, 0, 0), (math.radians(66), math.radians(16), 0), m_glow, scale=(1, 1, 0.5))
        for deg, r, sz in [(20, 2.25, 0.24), (140, 2.15, 0.28), (245, 2.30, 0.22), (310, 1.85, 0.20)]:
            rad = math.radians(deg)
            add_ico(f"Debris_{deg}", sz, (math.cos(rad) * r, math.sin(rad) * r * 0.45, math.sin(rad) * 0.65), m_rock, subdiv=1, outline=ol * 0.6)

    elif sector_id == 2:
        # S02: Ferrite Asteroid Drift — Cracked volcanic iron planetoid with glowing magma seams & mineral moon
        m_iron = make_cel_material("S2Iron", srgb_lin(0.30, 0.26, 0.32), 0.40, 1.28)
        m_lava = make_pbr_material("S2Lava", (*srgb_lin(1.0, 0.42, 0.10), 1.0), emission=(*srgb_lin(1.0, 0.42, 0.10), 1.0), emission_strength=4.5)
        m_gold = make_cel_material("S2Gold", srgb_lin(0.88, 0.54, 0.18), 0.46, 1.35)
        add_sphere("MagmaHeart", 1.24, (0, 0, 0), m_lava, outline=0.0)
        for loc, sc in [((0.28, 0.24, 0.22), (1.02, 0.94, 0.95)), ((-0.26, -0.20, -0.18), (0.98, 1.04, 0.96))]:
            add_ico("Crust", 1.12, loc, m_iron, subdiv=2, scale=sc, outline=ol * 0.85)
        add_ring("OreBelt", 2.08, 0.12, (0, 0, 0), (math.radians(72), math.radians(-18), 0), m_gold, scale=(1, 1, 0.35), outline=ol * 0.65)
        add_ico("Moon", 0.36, (1.85, 0.45, 0.72), m_gold, subdiv=1, outline=ol * 0.7)

    elif sector_id == 3:
        # S03: Cryo-Comet Expanse — Frozen sapphire glacier world with crystal spires & twin icy rings
        m_ice = make_cel_material("S3Ice", srgb_lin(0.24, 0.68, 0.92), 0.44, 1.38)
        m_frost = make_cel_material("S3Frost", srgb_lin(0.62, 0.90, 1.00), 0.50, 1.32)
        m_glow = make_pbr_material("S3Glow", (*srgb_lin(0.26, 0.96, 1.00), 1.0), emission=(*srgb_lin(0.26, 0.96, 1.00), 1.0), emission_strength=3.8)
        add_sphere("CryoWorld", 1.28, (0, 0, 0), m_ice, outline=ol)
        for i, (ang, tilt) in enumerate([(0, 0.2), (72, 0.5), (144, -0.3), (216, 0.4), (288, -0.4)]):
            rad = math.radians(ang)
            add_cone(f"Spire_{i}", 0.24, 0.03, 0.95, 6, loc=(math.cos(rad) * 1.22, math.sin(rad) * 0.65, 0.55), rot=(tilt, math.radians(25), rad), mat=m_frost, bevel=0.01, outline=ol * 0.65)
        add_ring("IceRing1", 2.15, 0.16, (0, 0, 0), (math.radians(68), math.radians(22), 0), m_frost, scale=(1, 1, 0.25), outline=ol * 0.6)
        add_ring("IceRing2", 1.78, 0.06, (0, 0, 0), (math.radians(68), math.radians(22), 0), m_glow, scale=(1, 1, 0.35))

    elif sector_id == 4:
        # S04: Cobalt Nebula Ridge — Sweeping cobalt gas giant with multi-band golden-cyan planetary rings & twin moons
        m_gas = make_cel_material("S4Gas", srgb_lin(0.18, 0.44, 0.86), 0.40, 1.38)
        m_band = make_cel_material("S4Band", srgb_lin(0.22, 0.76, 0.96), 0.46, 1.35)
        m_ring = make_cel_material("S4Ring", srgb_lin(0.86, 0.72, 0.44), 0.52, 1.30)
        add_sphere("GasGiant", 1.35, (0, 0, 0), m_gas, outline=ol)
        add_ring("StormBand", 1.36, 0.16, (0, 0, 0.12), (0, math.radians(14), 0), m_band, scale=(1, 1, 0.55))
        add_ring("OuterRing", 2.28, 0.28, (0, 0, 0), (math.radians(66), math.radians(-20), 0), m_ring, scale=(1, 1, 0.18), outline=ol * 0.65)
        add_sphere("MoonA", 0.30, (-1.85, -0.35, 0.88), m_band, outline=ol * 0.65)
        add_sphere("MoonB", 0.22, (1.92, 0.40, -0.52), m_ring, outline=ol * 0.6)

    elif sector_id == 5:
        # S05: Solar Forge Rim — Blazing golden sun caged inside an armored Dyson Harvester Ring!
        m_sun = make_pbr_material("S5Sun", (*srgb_lin(1.0, 0.72, 0.18), 1.0), emission=(*srgb_lin(1.0, 0.72, 0.18), 1.0), emission_strength=4.6)
        m_steel = make_cel_material("S5Steel", srgb_lin(0.26, 0.32, 0.44), 0.42, 1.32)
        m_gold = make_cel_material("S5Gold", srgb_lin(0.96, 0.74, 0.24), 0.48, 1.36)
        add_sphere("SolarCore", 1.18, (0, 0, 0), m_sun, outline=0.0)
        add_ring("DysonRing1", 1.98, 0.18, (0, 0, 0), (math.radians(58), math.radians(24), 0), m_steel, major_seg=12, scale=(1, 1, 0.55), outline=ol * 0.78)
        add_ring("DysonRing2", 1.66, 0.10, (0, 0, 0), (math.radians(-48), math.radians(-30), 0), m_gold, major_seg=16, scale=(1, 1, 0.55), outline=ol * 0.7)
        for deg in (0, 90, 180, 270):
            rad = math.radians(deg)
            add_box(f"Harvester_{deg}", (0.34, 0.52, 0.32), loc=(math.cos(rad) * 1.98, math.sin(rad) * 1.05, math.sin(rad) * 1.3), mat=m_gold, bevel=0.025, outline=ol * 0.65)

    elif sector_id == 6:
        # S06: Emerald Bio-Drift — Luminous emerald-teal ocean world encircled by an orbital habitat ring!
        m_ocean = make_cel_material("S6Ocean", srgb_lin(0.12, 0.62, 0.54), 0.42, 1.36)
        m_flora = make_cel_material("S6Flora", srgb_lin(0.24, 0.90, 0.50), 0.46, 1.38)
        m_ring = make_cel_material("S6Ring", srgb_lin(0.58, 0.66, 0.76), 0.46, 1.32)
        m_glow = make_pbr_material("S6Glow", (*srgb_lin(0.26, 0.98, 0.64), 1.0), emission=(*srgb_lin(0.26, 0.98, 0.64), 1.0), emission_strength=3.8)
        add_sphere("BioWorld", 1.30, (0, 0, 0), m_ocean, outline=ol)
        for loc in [(-0.48, -0.82, 0.55), (0.62, -0.68, -0.40), (0.18, -0.96, 0.25)]:
            add_ico("BioCap", 0.55, loc, m_flora, subdiv=2, outline=0.0)
        add_ring("HabitatRing", 2.08, 0.14, (0, 0, 0), (math.radians(64), math.radians(15), 0), m_ring, major_seg=24, scale=(1, 1, 0.45), outline=ol * 0.72)
        add_ring("BioGlow", 1.94, 0.05, (0, 0, 0), (math.radians(64), math.radians(15), 0), m_glow, scale=(1, 1, 0.45))

    elif sector_id == 7:
        # S07: Obsidian Warlord Reach — Armored crimson-black battle planet with spiked orbital fortress ring!
        m_obs = make_cel_material("S7Obs", srgb_lin(0.20, 0.16, 0.24), 0.40, 1.26)
        m_red = make_cel_material("S7Red", srgb_lin(0.84, 0.18, 0.24), 0.44, 1.36)
        m_glow = make_pbr_material("S7Glow", (*srgb_lin(1.0, 0.22, 0.30), 1.0), emission=(*srgb_lin(1.0, 0.22, 0.30), 1.0), emission_strength=4.4)
        add_ico("FortressCore", 1.30, (0, 0, 0), m_obs, subdiv=2, outline=ol)
        add_ring("EquatorialTrench", 1.32, 0.11, (0, 0, 0), (math.radians(14), math.radians(-16), 0), m_glow, scale=(1, 1, 0.6))
        add_ring("BastionRing", 2.12, 0.18, (0, 0, 0), (math.radians(66), math.radians(-22), 0), m_red, major_seg=8, scale=(1, 1, 0.5), outline=ol * 0.78)
        for deg in range(0, 360, 60):
            rad = math.radians(deg)
            add_cone(f"Spike_{deg}", 0.20, 0.03, 0.78, 6, loc=(math.cos(rad) * 2.22, math.sin(rad) * 1.10, math.sin(rad) * 0.8), rot=(0, 0, rad - math.radians(90)), mat=m_obs, outline=ol * 0.65)

    elif sector_id == 8:
        # S08: Quantum Rift Corridor — Precursor luminous cyan-violet faceted cube-core + twin gyro rings!
        m_frame = make_cel_material("S8Frame", srgb_lin(0.24, 0.32, 0.56), 0.44, 1.34)
        m_viol = make_cel_material("S8Viol", srgb_lin(0.58, 0.32, 0.96), 0.46, 1.38)
        m_glow = make_pbr_material("S8Glow", (*srgb_lin(0.22, 0.96, 0.92), 1.0), emission=(*srgb_lin(0.22, 0.96, 0.92), 1.0), emission_strength=4.4)
        add_box("QOuter", (1.68, 1.68, 1.68), (0, 0, 0), (math.radians(34), math.radians(28), math.radians(20)), m_frame, bevel=0.08, outline=ol)
        add_box("QInner", (1.18, 1.18, 1.18), (0, 0, 0), (math.radians(54), math.radians(14), math.radians(48)), m_glow, bevel=0.06)
        add_ring("QRing1", 2.15, 0.10, (0, 0, 0), (math.radians(52), math.radians(30), 0), m_viol, scale=(1, 1, 0.55), outline=ol * 0.7)
        add_ring("QRing2", 1.88, 0.06, (0, 0, 0), (math.radians(-52), math.radians(30), 0), m_glow, scale=(1, 1, 0.55))

    elif sector_id == 9:
        # S09: Crimson Pulsar Rift — Radiant magenta-violet neutron star with twin polar relativistic jets!
        m_core = make_pbr_material("S9Core", (*srgb_lin(1.0, 0.36, 0.84), 1.0), emission=(*srgb_lin(1.0, 0.36, 0.84), 1.0), emission_strength=4.8)
        m_jet = make_pbr_material("S9Jet", (*srgb_lin(0.42, 0.88, 1.0), 1.0), emission=(*srgb_lin(0.42, 0.88, 1.0), 1.0), emission_strength=4.2, alpha=0.82)
        m_disk = make_cel_material("S9Disk", srgb_lin(0.68, 0.22, 0.86), 0.46, 1.38)
        add_sphere("PulsarCore", 0.96, (0, 0, 0), m_core, outline=0.0)
        add_ring("Accretion", 2.10, 0.24, (0, 0, 0), (math.radians(72), math.radians(-22), 0), m_disk, scale=(1, 1, 0.22), outline=ol * 0.65)
        add_cone("JetTop", 0.38, 0.04, 2.35, 16, loc=(0.42, 0.0, 1.35), rot=(0, math.radians(22), 0), mat=m_jet, bevel=0.0)
        add_cone("JetBot", 0.38, 0.04, 2.35, 16, loc=(-0.42, 0.0, -1.35), rot=(math.radians(180), math.radians(-22), 0), mat=m_jet, bevel=0.0)

    elif sector_id == 10:
        # S10: Aetherium Crystal Core — Giant faceted cyan-gold crystalline cluster planetoid!
        m_base = make_cel_material("S10Base", srgb_lin(0.18, 0.28, 0.44), 0.42, 1.30)
        m_crys = make_cel_material("S10Crys", srgb_lin(0.20, 0.88, 0.98), 0.48, 1.40)
        m_gold = make_pbr_material("S10Gold", (*srgb_lin(1.0, 0.80, 0.26), 1.0), emission=(*srgb_lin(1.0, 0.80, 0.26), 1.0), emission_strength=3.8)
        add_ico("CrysCore", 1.08, (0, 0, 0), m_base, subdiv=1, outline=ol)
        for i, (rx, ry, rz, h) in enumerate([
            (0.0, 0.0, 0.0, 2.25), (0.65, 0.45, 0.2, 1.85), (-0.65, 0.38, -0.3, 1.92),
            (0.45, -0.70, 0.4, 1.75), (-0.52, -0.62, -0.4, 1.80), (0.92, -0.15, 0.5, 1.55)
        ]):
            add_cone(f"Shard_{i}", 0.44, 0.08, h, 6, loc=(0, 0, 0.15), rot=(rx, ry, rz), mat=m_crys if i % 2 == 0 else m_gold, bevel=0.015, outline=ol * 0.72)

    elif sector_id == 11:
        # S11: Void Singularity Well — Pitch-black Event Horizon Black Hole + blazing golden-violet accretion halo!
        m_void = make_pbr_material("S11Void", (0.008, 0.008, 0.014, 1.0), metallic=0.0, roughness=1.0)
        m_rim = make_pbr_material("S11Rim", (*srgb_lin(0.76, 0.36, 1.0), 1.0), emission=(*srgb_lin(0.76, 0.36, 1.0), 1.0), emission_strength=4.6)
        m_disk = make_pbr_material("S11Disk", (*srgb_lin(1.0, 0.68, 0.22), 1.0), emission=(*srgb_lin(1.0, 0.68, 0.22), 1.0), emission_strength=4.2)
        add_sphere("EventHorizon", 1.10, (0, 0, 0), m_void, outline=0.0)
        add_ring("PhotonRing", 1.24, 0.11, (0, 0, 0), (math.radians(14), 0, 0), m_rim, scale=(1, 1, 0.85))
        add_ring("AccretionOuter", 2.24, 0.28, (0, 0, 0), (math.radians(74), math.radians(-16), 0), m_disk, scale=(1, 1, 0.16))
        add_ring("AccretionInner", 1.68, 0.14, (0, 0, 0), (math.radians(74), math.radians(-16), 0), m_rim, scale=(1, 1, 0.22))

    elif sector_id == 12:
        # S12: Horizon Sovereign Apex — Pinnacle Golden-Obsidian Starforge Megastructure Citadel!
        m_obs = make_cel_material("S12Obs", srgb_lin(0.16, 0.18, 0.32), 0.42, 1.32)
        m_gold = make_cel_material("S12Gold", srgb_lin(1.0, 0.80, 0.26), 0.48, 1.38)
        m_core = make_pbr_material("S12Core", (*srgb_lin(0.26, 0.96, 1.0), 1.0), emission=(*srgb_lin(0.26, 0.96, 1.0), 1.0), emission_strength=4.8)
        add_sphere("ApexStar", 0.88, (0, 0, 0), m_core, outline=0.0)
        add_ring("SovRing1", 2.25, 0.16, (0, 0, 0), (math.radians(62), math.radians(18), 0), m_gold, major_seg=16, scale=(1, 1, 0.55), outline=ol * 0.78)
        add_ring("SovRing2", 1.82, 0.14, (0, 0, 0), (math.radians(-58), math.radians(28), 0), m_obs, major_seg=12, scale=(1, 1, 0.55), outline=ol * 0.75)
        add_ring("SovRing3", 1.42, 0.08, (0, 0, 0), (math.radians(18), math.radians(-42), 0), m_core, scale=(1, 1, 0.55))
        for deg in range(0, 360, 45):
            rad = math.radians(deg)
            add_cone(f"ApexSpire_{deg}", 0.18, 0.03, 0.92, 6, loc=(math.cos(rad) * 2.28, math.sin(rad) * 1.15, math.sin(rad) * 1.2), rot=(0, 0, rad - math.radians(90)), mat=m_gold, outline=ol * 0.65)

    else:
        # S13..S25: Procedural High-Detail Deep-Galaxy Star Systems (Binary Suns, Crystal Citadels, Nebula Giants, Omega Core!)
        palettes_ext = {
            13: ((0.76, 0.42, 0.18), (0.98, 0.72, 0.24), (1.0, 0.54, 0.16), "binary"),
            14: ((0.18, 0.56, 0.74), (0.36, 0.92, 0.98), (0.24, 0.98, 1.0), "ringworld"),
            15: ((0.44, 0.18, 0.58), (0.86, 0.34, 0.96), (0.92, 0.42, 1.0), "crystal"),
            16: ((0.16, 0.62, 0.44), (0.32, 0.96, 0.66), (0.28, 0.98, 0.72), "dyson"),
            17: ((0.72, 0.18, 0.26), (0.98, 0.44, 0.28), (1.0, 0.30, 0.34), "pulsar"),
            18: ((0.22, 0.30, 0.66), (0.48, 0.74, 1.0), (0.30, 0.92, 1.0), "binary"),
            19: ((0.62, 0.46, 0.18), (0.98, 0.80, 0.28), (1.0, 0.86, 0.32), "ringworld"),
            20: ((0.24, 0.16, 0.42), (0.64, 0.34, 0.96), (0.36, 0.96, 1.0), "blackhole"),
            21: ((0.18, 0.48, 0.58), (0.96, 0.72, 0.24), (0.22, 0.96, 0.96), "dyson"),
            22: ((0.58, 0.16, 0.38), (0.98, 0.36, 0.68), (1.0, 0.32, 0.78), "crystal"),
            23: ((0.16, 0.24, 0.44), (0.26, 0.90, 1.0), (0.38, 0.98, 1.0), "pulsar"),
            24: ((0.20, 0.14, 0.34), (0.98, 0.68, 0.22), (0.86, 0.34, 1.0), "blackhole"),
            25: ((0.14, 0.16, 0.32), (1.0, 0.84, 0.28), (0.32, 0.98, 1.0), "omega"),
        }
        p_rgb, a_rgb, g_rgb, kind = palettes_ext[sector_id]
        m_p = make_cel_material("ExtP", srgb_lin(*p_rgb), 0.42, 1.36)
        m_a = make_cel_material("ExtA", srgb_lin(*a_rgb), 0.46, 1.38)
        m_g = make_pbr_material("ExtG", (*srgb_lin(*g_rgb), 1.0), emission=(*srgb_lin(*g_rgb), 1.0), emission_strength=4.5)

        if kind == "binary":
            add_sphere("StarA", 0.92, (-0.78, 0.18, 0.15), m_g, outline=0.0)
            add_sphere("StarB", 0.68, (0.92, -0.22, -0.10), m_a, outline=ol * 0.75)
            add_ring("BinOrbit", 2.15, 0.12, (0, 0, 0), (math.radians(66), math.radians(18), 0), m_p, scale=(1, 1, 0.35), outline=ol * 0.65)
        elif kind == "ringworld":
            add_sphere("RWCore", 1.12, (0, 0, 0), m_p, outline=ol)
            add_ring("RWHab", 2.18, 0.24, (0, 0, 0), (math.radians(62), math.radians(-18), 0), m_a, major_seg=24, scale=(1, 1, 0.45), outline=ol * 0.75)
            add_ring("RWGlow", 1.98, 0.07, (0, 0, 0), (math.radians(62), math.radians(-18), 0), m_g, scale=(1, 1, 0.45))
        elif kind == "crystal":
            add_ico("CBase", 1.04, (0, 0, 0), m_p, subdiv=1, outline=ol)
            for i, (rx, ry, rz, h) in enumerate([(0, 0, 0, 2.2), (0.65, 0.4, 0.2, 1.85), (-0.65, 0.35, -0.25, 1.88), (0.4, -0.68, 0.35, 1.72), (-0.48, -0.58, -0.35, 1.78)]):
                add_cone(f"CSh_{i}", 0.42, 0.06, h, 6, loc=(0, 0, 0.12), rot=(rx, ry, rz), mat=m_a if i % 2 == 0 else m_g, bevel=0.014, outline=ol * 0.7)
        elif kind == "dyson":
            add_sphere("DStar", 1.08, (0, 0, 0), m_g, outline=0.0)
            add_ring("DR1", 2.05, 0.18, (0, 0, 0), (math.radians(56), math.radians(22), 0), m_p, major_seg=12, scale=(1, 1, 0.55), outline=ol * 0.78)
            add_ring("DR2", 1.68, 0.12, (0, 0, 0), (math.radians(-52), math.radians(-26), 0), m_a, major_seg=14, scale=(1, 1, 0.55), outline=ol * 0.72)
        elif kind == "pulsar":
            add_sphere("PCore", 0.92, (0, 0, 0), m_g, outline=0.0)
            add_ring("PDisk", 2.12, 0.22, (0, 0, 0), (math.radians(72), math.radians(-20), 0), m_a, scale=(1, 1, 0.22), outline=ol * 0.65)
            add_cone("PJet1", 0.36, 0.04, 2.30, 14, loc=(0.40, 0, 1.32), rot=(0, math.radians(20), 0), mat=m_g)
            add_cone("PJet2", 0.36, 0.04, 2.30, 14, loc=(-0.40, 0, -1.32), rot=(math.radians(180), math.radians(-20), 0), mat=m_g)
        elif kind == "blackhole":
            m_void = make_pbr_material("BHVoid", (0.008, 0.008, 0.015, 1.0), metallic=0.0, roughness=1.0)
            add_sphere("BHEye", 1.08, (0, 0, 0), m_void, outline=0.0)
            add_ring("BHPhot", 1.24, 0.10, (0, 0, 0), (math.radians(14), 0, 0), m_g, scale=(1, 1, 0.85))
            add_ring("BHDisk", 2.24, 0.28, (0, 0, 0), (math.radians(74), math.radians(-16), 0), m_a, scale=(1, 1, 0.16))
        else:  # omega Sector 25 Citadel
            add_sphere("OmCore", 0.94, (0, 0, 0), m_g, outline=0.0)
            add_ring("OmR1", 2.36, 0.18, (0, 0, 0), (math.radians(60), math.radians(18), 0), m_a, major_seg=18, scale=(1, 1, 0.55), outline=ol * 0.8)
            add_ring("OmR2", 1.92, 0.15, (0, 0, 0), (math.radians(-60), math.radians(28), 0), m_p, major_seg=14, scale=(1, 1, 0.55), outline=ol * 0.78)
            add_ring("OmR3", 1.48, 0.09, (0, 0, 0), (math.radians(20), math.radians(-40), 0), m_g, scale=(1, 1, 0.55))
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                add_cone(f"OmSp_{deg}", 0.20, 0.03, 0.98, 6, loc=(math.cos(rad) * 2.38, math.sin(rad) * 1.18, math.sin(rad) * 1.25), rot=(0, 0, rad - math.radians(90)), mat=m_a, outline=ol * 0.65)

    render_to(os.path.join(OUT_DIR, f"sector_{sector_id:02d}.png"))


def bake_anomalies():
    ol = 0.055
    # 1. Golden Supply Vault Anomaly
    map_scene(4.0)
    m_gold = make_cel_material("AnomGold", srgb_lin(0.98, 0.76, 0.22), 0.46, 1.36)
    m_dark = make_cel_material("AnomDark", srgb_lin(0.18, 0.22, 0.32), 0.44, 1.28)
    m_glow = make_pbr_material("AnomGlow", (*srgb_lin(1.0, 0.86, 0.30), 1.0), emission=(*srgb_lin(1.0, 0.86, 0.30), 1.0), emission_strength=4.4)
    add_box("VaultBody", (1.65, 1.35, 1.25), (0, 0, 0), (math.radians(16), math.radians(-22), math.radians(18)), m_dark, bevel=0.08, outline=ol)
    add_box("VaultBand", (1.76, 0.36, 1.36), (0, 0, 0), (math.radians(16), math.radians(-22), math.radians(18)), m_gold, bevel=0.04, outline=ol * 0.8)
    add_sphere("VaultCore", 0.42, (0, -0.58, 0.12), m_glow, outline=0.0)
    render_to(os.path.join(OUT_DIR, "anomaly_cache.png"))

    # 2. Cyan-Violet Quantum Rift Anomaly
    map_scene(4.0)
    m_cyan = make_pbr_material("RiftCyan", (*srgb_lin(0.20, 0.96, 1.0), 1.0), emission=(*srgb_lin(0.20, 0.96, 1.0), 1.0), emission_strength=4.6)
    m_viol = make_cel_material("RiftViol", srgb_lin(0.68, 0.30, 0.98), 0.46, 1.38)
    add_sphere("RiftEye", 0.72, (0, 0, 0), m_cyan, outline=0.0)
    add_ring("RiftRingA", 1.48, 0.16, (0, 0, 0), (math.radians(48), math.radians(26), 0), m_viol, scale=(1, 1, 0.5), outline=ol * 0.75)
    add_ring("RiftRingB", 1.22, 0.10, (0, 0, 0), (math.radians(-48), math.radians(-26), 0), m_cyan, scale=(1, 1, 0.5))
    render_to(os.path.join(OUT_DIR, "anomaly_rift.png"))

    # 3. Emerald Precursor Signal Beacon Anomaly
    map_scene(4.0)
    m_steel = make_cel_material("SigSteel", srgb_lin(0.32, 0.42, 0.56), 0.44, 1.32)
    m_em = make_pbr_material("SigEm", (*srgb_lin(0.22, 0.98, 0.62), 1.0), emission=(*srgb_lin(0.22, 0.98, 0.62), 1.0), emission_strength=4.4)
    add_cone("SigTop", 0.58, 0.05, 1.35, 6, loc=(0, 0, 0.62), mat=m_steel, bevel=0.02, outline=ol)
    add_cone("SigBot", 0.58, 0.05, 1.35, 6, loc=(0, 0, -0.62), rot=(math.radians(180), 0, 0), mat=m_steel, bevel=0.02, outline=ol)
    add_ring("SigHalo", 1.26, 0.12, (0, 0, 0), (math.radians(65), math.radians(18), 0), m_em, scale=(1, 1, 0.5))
    render_to(os.path.join(OUT_DIR, "anomaly_signal.png"))


def bake_uncharted_planets():
    ol = 0.055
    specs = [
        # (idx, name, primary_rgb, accent_rgb, glow_rgb, style)
        (1, "ShatteredRelic", (0.18, 0.22, 0.34), (0.34, 0.50, 0.70), (0.20, 0.96, 1.00), "shattered"),
        (2, "PrismMoon",      (0.14, 0.42, 0.38), (0.64, 0.28, 0.94), (0.26, 0.98, 0.72), "crystal"),
        (3, "DysonVault",     (0.22, 0.25, 0.34), (0.98, 0.76, 0.22), (1.00, 0.84, 0.28), "vault"),
        (4, "CryoTomb",       (0.46, 0.78, 0.96), (0.20, 0.42, 0.74), (0.48, 0.96, 1.00), "cryo"),
        (5, "ForgeWorld",     (0.28, 0.14, 0.12), (0.96, 0.46, 0.14), (1.00, 0.62, 0.16), "forge"),
        (6, "OmegaSanctum",   (0.18, 0.12, 0.32), (0.98, 0.78, 0.24), (0.78, 0.32, 1.00), "sanctum"),
    ]
    for idx, pname, c_main, c_acc, c_glow, style in specs:
        map_scene(5.4)
        m_main = make_cel_material(f"UnchMain_{idx}", srgb_lin(*c_main), 0.42, 1.35)
        m_acc = make_cel_material(f"UnchAcc_{idx}", srgb_lin(*c_acc), 0.46, 1.38)
        m_glow = make_pbr_material(f"UnchGlow_{idx}", (*srgb_lin(*c_glow), 1.0), emission=(*srgb_lin(*c_glow), 1.0), emission_strength=4.6)

        if style == "shattered":
            add_sphere("Core", 0.92, (0, 0, 0), m_glow, outline=0.0)
            for loc in [(-0.42, -0.32, 0.34), (0.46, 0.34, -0.28), (-0.36, 0.44, -0.30), (0.38, -0.40, 0.26)]:
                add_ico("Shard", 0.72, loc, m_main, subdiv=1, outline=ol * 0.82)
            add_ring("ScanRing", 2.08, 0.10, (0, 0, 0), (math.radians(62), math.radians(24), 0), m_acc, major_seg=24, scale=(1, 1, 0.45), outline=ol * 0.65)
            add_ring("GlowRing", 1.82, 0.05, (0, 0, 0), (math.radians(-54), math.radians(-20), 0), m_glow, scale=(1, 1, 0.45))
        elif style == "crystal":
            add_sphere("Body", 1.20, (0, 0, 0), m_main, outline=ol)
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                add_cone(f"Crys_{deg}", 0.26, 0.03, 1.15, 6, loc=(math.cos(rad) * 1.15, math.sin(rad) * 0.72, 0.45), rot=(0.35, 0.35, rad), mat=m_acc, outline=ol * 0.62)
            add_ring("Halo", 2.12, 0.09, (0, 0, 0), (math.radians(66), math.radians(-18), 0), m_glow, scale=(1, 1, 0.4))
        elif style == "vault":
            add_ico("VaultOct", 1.32, (0, 0, 0), m_main, subdiv=1, outline=ol)
            add_ring("BandA", 1.88, 0.18, (0, 0, 0), (math.radians(52), math.radians(26), 0), m_acc, major_seg=8, scale=(1, 1, 0.55), outline=ol * 0.75)
            add_ring("BandB", 1.88, 0.14, (0, 0, 0), (math.radians(-52), math.radians(-26), 0), m_acc, major_seg=8, scale=(1, 1, 0.55), outline=ol * 0.75)
            add_sphere("VaultEye", 0.56, (0, -0.92, 0.24), m_glow, outline=0.0)
        elif style == "cryo":
            add_ico("CryoCore", 1.24, (0, 0, 0), m_main, subdiv=2, outline=ol)
            add_ring("CryoRingA", 2.08, 0.16, (0, 0, 0), (math.radians(70), math.radians(22), 0), m_acc, major_seg=18, scale=(1, 1, 0.32), outline=ol * 0.68)
            add_ring("CryoRingB", 1.68, 0.06, (0, 0, 0), (math.radians(70), math.radians(22), 0), m_glow, scale=(1, 1, 0.38))
            add_ico("CryoMoon", 0.36, (1.88, 0.45, 0.62), m_glow, subdiv=1, outline=0.0)
        elif style == "forge":
            add_sphere("Magma", 1.24, (0, 0, 0), m_glow, outline=0.0)
            for loc in [(-0.24, -0.22, 0.24), (0.28, 0.24, -0.20)]:
                add_ico("SlagCrust", 1.12, loc, m_main, subdiv=2, outline=ol * 0.85)
            add_ring("Collector", 2.06, 0.16, (0, 0, 0), (math.radians(62), math.radians(-22), 0), m_acc, major_seg=12, scale=(1, 1, 0.48), outline=ol * 0.72)
        else:
            add_sphere("SanctumCore", 1.10, (0, 0, 0), m_main, outline=ol)
            add_ring("SR1", 2.18, 0.16, (0, 0, 0), (math.radians(58), math.radians(24), 0), m_acc, major_seg=16, scale=(1, 1, 0.50), outline=ol * 0.74)
            add_ring("SR2", 1.78, 0.11, (0, 0, 0), (math.radians(-58), math.radians(-24), 0), m_glow, major_seg=24, scale=(1, 1, 0.50))
            for deg in (0, 60, 120, 180, 240, 300):
                rad = math.radians(deg)
                add_box(f"Pylon_{deg}", (0.24, 0.52, 0.24), loc=(math.cos(rad) * 2.18, math.sin(rad) * 1.10, math.sin(rad) * 1.15), mat=m_acc, bevel=0.02, outline=ol * 0.62)

        render_to(os.path.join(OUT_DIR, f"uncharted_{idx:02d}.png"))


def bake_all_starmap():
    print("=== BAKING 25 SCULPTED 3D STAR SYSTEMS + 3 SPACE ANOMALIES + 6 UNCHARTED WORLDS ===")
    for sid in range(1, 26):
        bake_sector(sid)
    bake_anomalies()
    bake_uncharted_planets()
    print("=== 25-SECTOR + UNCHARTED STAR-MAP 3D BAKE COMPLETE ===")


if __name__ == "__main__":
    bake_all_starmap()
