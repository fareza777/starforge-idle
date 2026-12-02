"""
Bakes ALL 94 RICH, VIBRANT, CEL-SHADED + DARK-INK-OUTLINED 3D ICONS in Blender 5.3!
Modeled directly on Melvor Idle 2's iconic art style:
  - Saturated jewel-tone cel-shaded 3D geometry (ZERO washed-out pale grey/white!)
  - Genuine 3D dark ink outlines (#0c0e14) on every piece for razor-sharp readability at 28px–96px!
  - Multi-part recognizable game silhouettes (faceted crystal clusters bursting out of dark slate rocks,
    crossed crimson-gold railguns, blazing orange-gold molten crucibles, royal-blue energy shields, etc.)!
"""
import os
import sys
import math
import random
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from bake_utils import (
    reset_scene,
    make_cel_material,
    add_box,
    add_cylinder,
    add_cone,
    add_prism_polygon,
    add_toon_outline,
    render_to,
)

BASE_ICON_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "icons"))
SKILL_DIR = os.path.join(BASE_ICON_DIR, "skills")
NAV_DIR = os.path.join(BASE_ICON_DIR, "nav")
ITEM_DIR = os.path.join(BASE_ICON_DIR, "items")


def hex_to_rgb(hex_str):
    h = hex_str.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def icon_scene():
    scene = reset_scene(res_x=256, res_y=256, ortho_scale=3.65, cam_pos=(0, -0.35, 8.2), cam_rot=(math.radians(4), 0, 0))
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 36
    return scene


def build_melvor_icon(archetype: str, primary_hex: str, secondary_hex="#364156", seed=1):
    icon_scene()
    random.seed(seed)
    ac = hex_to_rgb(primary_hex)
    sc = hex_to_rgb(secondary_hex)

    # Rich jewel-toned 3-band cel-shaded materials + crisp dark ink outlines!
    m_main = make_cel_material("MainCol", ac, shadow_mult=0.45, highlight_boost=1.35)
    m_rock = make_cel_material("RockCol", (0.24, 0.26, 0.36), shadow_mult=0.42, highlight_boost=1.25)
    m_steel = make_cel_material("SteelCol", (0.42, 0.50, 0.64), shadow_mult=0.45, highlight_boost=1.30)
    m_dark = make_cel_material("DarkCol", sc, shadow_mult=0.42, highlight_boost=1.22)
    m_gold = make_cel_material("GoldCol", (0.95, 0.72, 0.16), shadow_mult=0.45, highlight_boost=1.30)
    ol = 0.065

    if archetype == "asteroid":
        # Melvor Idle 2-style chunk of dark slate rock bursting with BIG vivid jewel crystal/ore spikes!
        for loc, r in [((0, -0.32, 0), 0.92), ((-0.55, -0.52, -0.1), 0.62), ((0.58, -0.48, -0.05), 0.65)]:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=loc)
            rk = bpy.context.active_object
            rk.scale = (1.05, 0.88, 0.82)
            rk.data.materials.append(m_rock)
            add_toon_outline(rk, ol)
        # Prominent colorful faceted crystal/ore spikes jutting upward (just like Copper/Iron/Topaz in Melvor 2!)
        crystals = [
            ((0.0, 0.42, 0.35), (math.radians(-78), 0, 0.08), 0.44, 1.38),
            ((-0.56, 0.25, 0.25), (math.radians(-74), 0, 0.48), 0.34, 1.08),
            ((0.58, 0.28, 0.22), (math.radians(-74), 0, -0.45), 0.36, 1.15),
            ((-0.26, -0.08, 0.52), (math.radians(-68), 0, 0.22), 0.28, 0.85),
            ((0.30, -0.10, 0.50), (math.radians(-68), 0, -0.25), 0.28, 0.82),
        ]
        for idx, (loc, rot, rad, h) in enumerate(crystals):
            add_cone(f"OreSpike_{idx}", rad, rad * 0.22, h, 6, loc=loc, rot=rot, mat=m_main, bevel=0.015, outline=ol * 0.9)

    elif archetype == "crystal":
        # Giant vivid faceted crystalline spire cluster
        add_cylinder("CrBase", 0.88, 0.45, 7, loc=(0, -0.88, 0), mat=m_rock, bevel=0.03, outline=ol)
        for idx, (loc, rot, r, h) in enumerate([
            ((0, 0.22, 0.15), (math.radians(-82), 0, 0), 0.46, 1.95),
            ((-0.62, -0.05, 0.10), (math.radians(-76), 0, 0.42), 0.34, 1.42),
            ((0.64, -0.02, 0.10), (math.radians(-76), 0, -0.44), 0.35, 1.48),
        ]):
            add_cone(f"Cr_{idx}", r, 0.05, h, 6, loc=loc, rot=rot, mat=m_main, bevel=0.015, outline=ol)

    elif archetype == "turret":
        # Bold twin-barrel space railgun with glowing colored muzzle cores & gold turret ring
        add_cylinder("TurBase", 0.82, 0.42, 8, loc=(0, -0.42, 0), mat=m_gold, bevel=0.03, outline=ol)
        add_box("TurBody", (1.08, 0.86, 0.55), loc=(0, -0.22, 0.26), mat=m_steel, bevel=0.04, outline=ol)
        for sx in (-0.28, 0.28):
            add_cylinder(f"Bar_{sx}", 0.14, 1.48, 12, loc=(sx, 0.62, 0.35), rot=(math.radians(90), 0, 0), mat=m_steel, bevel=0.015, outline=ol * 0.85)
            add_cylinder(f"Muz_{sx}", 0.16, 0.36, 12, loc=(sx, 1.28, 0.35), rot=(math.radians(90), 0, 0), mat=m_main, bevel=0.015, outline=ol * 0.8)

    elif archetype == "laser":
        # Vivid lightning-plasma bolt framed by gold focus emitter ring
        bpy.ops.mesh.primitive_torus_add(major_radius=1.18, minor_radius=0.14, major_segments=8, minor_segments=10, location=(0, 0, -0.1))
        ring = bpy.context.active_object
        ring.data.materials.append(m_gold)
        add_toon_outline(ring, ol * 0.85)
        add_prism_polygon("Bolt", [(-0.18, 1.22), (0.62, 1.22), (0.10, 0.16), (0.76, 0.16), (-0.42, -1.24), (-0.04, -0.10), (-0.70, -0.10)], depth=0.38, loc=(0, 0, 0.18), mat=m_main, bevel=0.025, outline=ol)

    elif archetype == "missile":
        # Chunky diagonal space torpedo with bright colored warhead & gold fins
        add_cylinder("MBody", 0.42, 1.55, 16, loc=(-0.12, -0.12, 0.1), rot=(math.radians(90), 0, math.radians(-40)), mat=m_steel, bevel=0.03, outline=ol)
        add_cone("MNose", 0.43, 0.04, 0.85, 16, loc=(0.68, 0.78, 0.1), rot=(math.radians(-90), 0, math.radians(-40)), mat=m_main, bevel=0.015, outline=ol)
        add_box("MFinA", (1.35, 0.18, 0.44), loc=(-0.62, -0.68, 0.06), rot=(0, 0, math.radians(-40)), mat=m_gold, bevel=0.02, outline=ol * 0.85)
        add_box("MFinB", (0.18, 1.35, 0.44), loc=(-0.62, -0.68, 0.06), rot=(0, 0, math.radians(-40)), mat=m_gold, bevel=0.02, outline=ol * 0.85)

    elif archetype == "drone":
        add_cylinder("DHub", 0.62, 0.40, 6, loc=(0, 0, 0.12), mat=m_steel, bevel=0.03, outline=ol)
        add_cylinder("DEye", 0.34, 0.48, 16, loc=(0, 0, 0.18), mat=m_main, bevel=0.02, outline=ol * 0.8)
        for deg in (45, 135, 225, 315):
            rad = math.radians(deg)
            add_box(f"DArm_{deg}", (0.85, 0.18, 0.18), loc=(math.cos(rad) * 0.72, math.sin(rad) * 0.72, 0.05), rot=(0, 0, rad), mat=m_gold, bevel=0.015, outline=ol * 0.75)
            add_cylinder(f"DRot_{deg}", 0.36, 0.16, 12, loc=(math.cos(rad) * 1.06, math.sin(rad) * 1.06, 0.12), mat=m_main, bevel=0.02, outline=ol * 0.8)

    elif archetype == "shield":
        pts = [(0, 1.36), (1.12, 0.82), (0.98, -0.35), (0, -1.36), (-0.98, -0.35), (-1.12, 0.82)]
        add_prism_polygon("ShRim", pts, depth=0.34, loc=(0, 0, 0), mat=m_gold, bevel=0.04, outline=ol)
        inner = [(x * 0.78, y * 0.78) for (x, y) in pts]
        add_prism_polygon("ShCore", inner, depth=0.40, loc=(0, 0, 0.06), mat=m_main, bevel=0.03, outline=ol * 0.8)
        add_cylinder("ShGem", 0.36, 0.48, 6, loc=(0, 0.06, 0.14), mat=m_steel, bevel=0.02, outline=ol * 0.7)

    elif archetype == "hull_plate":
        # Sleek beveled heavy sci-fi armor bulkhead with angled chevron ribs & glowing sensor rivets (no cross!)
        add_prism_polygon("Armor", [(-1.18, -0.96), (1.18, -0.96), (1.32, 0), (1.18, 0.96), (-1.18, 0.96), (-1.32, 0)], depth=0.40, loc=(0, 0, 0), mat=m_steel, bevel=0.045, outline=ol)
        for sx in (-1, 1):
            add_box(f"Chev_{sx}", (0.98, 0.24, 0.48), loc=(sx * 0.42, 0.12, 0.06), rot=(0, 0, sx * math.radians(-28)), mat=m_main, bevel=0.025, outline=ol * 0.78)
        add_box("LowerBar", (1.42, 0.20, 0.46), loc=(0, -0.52, 0.06), mat=m_gold, bevel=0.02, outline=ol * 0.72)

    elif archetype == "lance":
        # Precision dorsal axial plasma lance barrel with 3 accelerator coil rings!
        add_box("LBase", (0.72, 0.78, 0.46), loc=(-0.55, -0.55, 0), rot=(0, 0, math.radians(-42)), mat=m_steel, bevel=0.035, outline=ol)
        add_cylinder("LBar", 0.20, 2.05, 14, loc=(0.22, 0.22, 0.08), rot=(math.radians(90), 0, math.radians(-42)), mat=m_dark, bevel=0.015, outline=ol * 0.8)
        for off in (-0.15, 0.25, 0.65):
            add_cylinder(f"LCoil_{off}", 0.34, 0.16, 14, loc=(off, off, 0.10), rot=(math.radians(90), 0, math.radians(-42)), mat=m_main, bevel=0.015, outline=ol * 0.75)
        add_cone("LTip", 0.22, 0.04, 0.45, 12, loc=(1.02, 1.02, 0.08), rot=(math.radians(-90), 0, math.radians(-42)), mat=m_gold, bevel=0.01, outline=ol * 0.75)

    elif archetype == "capacitor":
        # Twin glowing overdrive flux capacitor drums bridged by gold busbars!
        for sx in (-0.56, 0.56):
            add_cylinder(f"CapB_{sx}", 0.44, 1.78, 16, loc=(sx, 0, 0), rot=(math.radians(90), 0, 0), mat=m_steel, bevel=0.03, outline=ol)
            for y in (-0.42, 0.0, 0.42):
                add_cylinder(f"CapR_{sx}_{y}", 0.50, 0.18, 16, loc=(sx, y, 0.04), rot=(math.radians(90), 0, 0), mat=m_main, bevel=0.015, outline=ol * 0.75)
        add_box("BusT", (1.32, 0.24, 0.32), loc=(0, 0.88, 0.06), mat=m_gold, bevel=0.02, outline=ol * 0.8)
        add_box("BusB", (1.32, 0.24, 0.32), loc=(0, -0.88, 0.06), mat=m_gold, bevel=0.02, outline=ol * 0.8)

    elif archetype == "reactor":
        # Glowing magnetic containment fusion torus ring + 4 clamping pylons!
        bpy.ops.mesh.primitive_torus_add(major_radius=0.96, minor_radius=0.28, major_segments=28, minor_segments=12, location=(0, 0, 0.04))
        tor = bpy.context.active_object
        tor.data.materials.append(m_main)
        add_toon_outline(tor, ol * 0.88)
        for deg in (0, 90, 180, 270):
            rad = math.radians(deg)
            add_box(f"Clamp_{deg}", (0.48, 0.42, 0.62), loc=(math.cos(rad) * 0.96, math.sin(rad) * 0.96, 0.08), rot=(0, 0, rad), mat=m_gold, bevel=0.03, outline=ol * 0.78)
        add_cylinder("RHeart", 0.38, 0.42, 16, loc=(0, 0, 0.08), mat=m_steel, bevel=0.02, outline=ol * 0.75)

    elif archetype == "cloaking":
        # Sleek angular stealth phase-shroud chevron wing + glowing ECM wave arcs!
        add_prism_polygon("Stealth", [(0, 1.32), (1.28, -0.55), (0.65, -0.92), (0, -0.35), (-0.65, -0.92), (-1.28, -0.55)], depth=0.38, loc=(0, -0.10, 0.04), mat=m_dark, bevel=0.035, outline=ol)
        add_prism_polygon("StealthCore", [(0, 0.82), (0.68, -0.35), (0, 0.05), (-0.68, -0.35)], depth=0.44, loc=(0, -0.08, 0.08), mat=m_main, bevel=0.02, outline=ol * 0.78)

    elif archetype == "double_ingot":
        # Precision stacked twin machined aerospace metal bars with stamped center ribs!
        pts = [(-1.16, -0.48), (1.16, -0.48), (0.92, 0.48), (-0.92, 0.48)]
        add_prism_polygon("BarBot", pts, depth=0.48, loc=(-0.16, -0.46, -0.08), rot=(0.24, 0.16, -0.18), mat=m_main, bevel=0.045, outline=ol)
        add_prism_polygon("BarTop", pts, depth=0.48, loc=(0.18, 0.28, 0.24), rot=(0.24, 0.16, -0.18), mat=m_main, bevel=0.045, outline=ol)
        add_box("BarStripe", (1.26, 0.20, 0.16), loc=(0.18, 0.30, 0.50), rot=(0.24, 0.16, -0.18), mat=m_gold, bevel=0.02, outline=ol * 0.7)

    elif archetype == "lens":
        # High-precision optical focusing crystal lens inside an octagonal gold gimbal frame!
        add_cylinder("LensFrame", 1.18, 0.34, 8, loc=(0, 0, 0), mat=m_gold, bevel=0.035, outline=ol)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.86, location=(0, 0, 0.06))
        sp = bpy.context.active_object
        sp.scale = (1.0, 1.0, 0.42)
        bpy.ops.object.transform_apply(scale=True)
        sp.data.materials.append(m_main)
        add_toon_outline(sp, ol * 0.75)

    elif archetype == "capsule":
        # High-tech pressurized medical/nanite repair capsule with glowing chamber & metallic endcaps!
        add_cylinder("CapMid", 0.62, 1.18, 18, loc=(0, 0, 0.04), rot=(math.radians(90), 0, math.radians(-32)), mat=m_main, bevel=0.03, outline=ol)
        add_cylinder("CapTop", 0.68, 0.44, 18, loc=(0.40, 0.64, 0.06), rot=(math.radians(90), 0, math.radians(-32)), mat=m_steel, bevel=0.035, outline=ol * 0.85)
        add_cylinder("CapBot", 0.68, 0.44, 18, loc=(-0.40, -0.64, 0.06), rot=(math.radians(90), 0, math.radians(-32)), mat=m_gold, bevel=0.035, outline=ol * 0.85)

    elif archetype == "prism":
        # Radiant diamond octahedron exotic shard framed by floating ring!
        add_cone("PrTop", 0.82, 0.04, 1.24, 6, loc=(0, 0.62, 0.06), rot=(math.radians(-90), 0, 0), mat=m_main, bevel=0.02, outline=ol)
        add_cone("PrBot", 0.82, 0.04, 1.24, 6, loc=(0, -0.62, 0.06), rot=(math.radians(90), 0, 0), mat=m_main, bevel=0.02, outline=ol)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.18, minor_radius=0.09, major_segments=28, minor_segments=10, location=(0, 0, 0.04), rotation=(math.radians(58), math.radians(24), 0))
        tr = bpy.context.active_object
        tr.data.materials.append(m_gold)
        add_toon_outline(tr, ol * 0.75)

    elif archetype == "thruster":
        add_cone("Noz", 0.86, 0.50, 1.15, 12, loc=(0, 0.36, 0.1), rot=(math.radians(90), 0, 0), mat=m_steel, bevel=0.03, outline=ol)
        add_cylinder("Ring", 0.66, 0.35, 12, loc=(0, 0.86, 0.1), rot=(math.radians(90), 0, 0), mat=m_gold, bevel=0.02, outline=ol)
        add_cone("Plume", 0.62, 0.05, 1.28, 12, loc=(0, -0.78, 0.1), rot=(math.radians(-90), 0, 0), mat=m_main, bevel=0.015, outline=ol * 0.85)

    elif archetype == "radar":
        bpy.ops.mesh.primitive_torus_add(major_radius=1.18, minor_radius=0.14, major_segments=24, minor_segments=10, location=(0, 0, 0))
        r1 = bpy.context.active_object
        r1.data.materials.append(m_steel)
        add_toon_outline(r1, ol * 0.85)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.68, minor_radius=0.10, major_segments=24, minor_segments=10, location=(0, 0, 0.08))
        r2 = bpy.context.active_object
        r2.data.materials.append(m_main)
        add_toon_outline(r2, ol * 0.8)
        add_box("Sweep", (1.15, 0.16, 0.18), loc=(0.40, 0.40, 0.16), rot=(0, 0, math.radians(45)), mat=m_main, bevel=0.015, outline=ol * 0.7)
        add_cylinder("Hub", 0.28, 0.34, 12, loc=(0, 0, 0.14), mat=m_gold, bevel=0.02, outline=ol * 0.7)

    elif archetype == "target":
        bpy.ops.mesh.primitive_torus_add(major_radius=1.12, minor_radius=0.15, major_segments=24, minor_segments=10, location=(0, 0, 0))
        t1 = bpy.context.active_object
        t1.data.materials.append(m_main)
        add_toon_outline(t1, ol * 0.85)
        for deg in (0, 90, 180, 270):
            rad = math.radians(deg)
            add_box(f"Tick_{deg}", (0.58, 0.18, 0.22), loc=(math.cos(rad) * 1.12, math.sin(rad) * 1.12, 0.08), rot=(0, 0, rad), mat=m_gold, bevel=0.02, outline=ol * 0.75)
        add_cylinder("Bull", 0.36, 0.32, 16, loc=(0, 0, 0.12), mat=m_main, bevel=0.02, outline=ol * 0.8)

    elif archetype == "star_medal":
        pts = []
        for i in range(10):
            r = 1.28 if i % 2 == 0 else 0.56
            ang = math.radians(90 + i * 36)
            pts.append((math.cos(ang) * r, math.sin(ang) * r))
        add_prism_polygon("Star", pts, depth=0.38, loc=(0, 0, 0.08), mat=m_gold, bevel=0.03, outline=ol)
        add_cylinder("Gem", 0.38, 0.48, 8, loc=(0, 0, 0.16), mat=m_main, bevel=0.02, outline=ol * 0.8)

    elif archetype == "gas_canister":
        add_cylinder("Tank", 0.76, 1.75, 16, loc=(0, 0, 0), rot=(math.radians(90), 0, math.radians(-18)), mat=m_steel, bevel=0.04, outline=ol)
        add_cylinder("Win", 0.80, 0.82, 16, loc=(0, 0, 0.02), rot=(math.radians(90), 0, math.radians(-18)), mat=m_main, bevel=0.02, outline=ol * 0.85)
        add_cylinder("Cap", 0.44, 0.36, 12, loc=(0.32, 1.02, 0.02), rot=(math.radians(90), 0, math.radians(-18)), mat=m_gold, bevel=0.02, outline=ol * 0.85)

    elif archetype == "ingot":
        pts = [(-1.26, -0.60), (1.26, -0.60), (0.98, 0.60), (-0.98, 0.60)]
        add_prism_polygon("Bar1", pts, depth=0.52, loc=(0, -0.18, 0), rot=(0.28, 0.18, -0.22), mat=m_main, bevel=0.05, outline=ol)
        add_box("Band", (1.42, 0.22, 0.18), loc=(0, -0.12, 0.30), rot=(0.28, 0.18, -0.22), mat=m_gold, bevel=0.02, outline=ol * 0.7)

    elif archetype == "crucible":
        add_cylinder("Bowl", 1.18, 0.82, 8, loc=(0, -0.14, 0), mat=m_rock, bevel=0.05, outline=ol)
        add_cylinder("Lava", 0.88, 0.88, 16, loc=(0, -0.14, 0.10), mat=m_main, bevel=0.03, outline=ol * 0.8)
        add_box("HL", (0.55, 0.28, 0.34), loc=(-1.28, -0.14, 0.08), mat=m_gold, bevel=0.02, outline=ol * 0.8)
        add_box("HR", (0.55, 0.28, 0.34), loc=(1.28, -0.14, 0.08), mat=m_gold, bevel=0.02, outline=ol * 0.8)

    elif archetype == "chip":
        add_box("Die", (1.62, 1.62, 0.38), loc=(0, 0, 0), mat=m_rock, bevel=0.05, outline=ol)
        add_box("Core", (0.96, 0.96, 0.46), loc=(0, 0, 0.08), mat=m_main, bevel=0.03, outline=ol * 0.85)
        for o in (-0.54, 0, 0.54):
            add_box(f"PT_{o}", (0.18, 0.40, 0.20), loc=(o, 1.02, -0.02), mat=m_gold, bevel=0.015, outline=ol * 0.65)
            add_box(f"PB_{o}", (0.18, 0.40, 0.20), loc=(o, -1.02, -0.02), mat=m_gold, bevel=0.015, outline=ol * 0.65)
            add_box(f"PL_{o}", (0.40, 0.18, 0.20), loc=(-1.02, o, -0.02), mat=m_gold, bevel=0.015, outline=ol * 0.65)
            add_box(f"PR_{o}", (0.40, 0.18, 0.20), loc=(1.02, o, -0.02), mat=m_gold, bevel=0.015, outline=ol * 0.65)

    elif archetype == "vial":
        add_cylinder("Flask", 0.74, 1.48, 16, loc=(0, -0.22, 0), rot=(math.radians(90), 0, 0), mat=m_main, bevel=0.04, outline=ol)
        add_cylinder("Neck", 0.40, 0.56, 12, loc=(0, 0.82, 0), rot=(math.radians(90), 0, 0), mat=m_gold, bevel=0.02, outline=ol * 0.85)
        add_cylinder("Ring", 0.84, 0.28, 16, loc=(0, -0.22, 0.04), rot=(math.radians(90), 0, 0), mat=m_steel, bevel=0.02, outline=ol * 0.8)

    elif archetype == "orbit":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=10, radius=0.68, location=(0, 0, 0))
        sp = bpy.context.active_object
        sp.data.materials.append(m_main)
        add_toon_outline(sp, ol)
        for rot in [(math.radians(60), math.radians(25), 0), (math.radians(-60), math.radians(25), 0)]:
            bpy.ops.mesh.primitive_torus_add(major_radius=1.28, minor_radius=0.10, major_segments=28, minor_segments=10, location=(0, 0, 0), rotation=rot)
            tr = bpy.context.active_object
            tr.data.materials.append(m_gold)
            add_toon_outline(tr, ol * 0.8)

    elif archetype == "crate":
        add_box("Cube", (1.78, 1.78, 1.78), loc=(0, 0, 0), rot=(math.radians(22), math.radians(24), math.radians(12)), mat=m_steel, bevel=0.08, outline=ol)
        add_box("BH", (1.92, 0.30, 1.92), loc=(0, 0, 0), rot=(math.radians(22), math.radians(24), math.radians(12)), mat=m_main, bevel=0.02, outline=ol * 0.75)
        add_box("BV", (0.30, 1.92, 1.92), loc=(0, 0, 0), rot=(math.radians(22), math.radians(24), math.radians(12)), mat=m_gold, bevel=0.02, outline=ol * 0.75)

    elif archetype == "ship_icon":
        pts = [(0, 1.38), (0.46, 0.32), (1.34, -0.62), (0.48, -0.52), (0.38, -1.18), (0, -0.92), (-0.38, -1.18), (-0.48, -0.52), (-1.34, -0.62), (-0.46, 0.32)]
        add_prism_polygon("MiniShip", pts, depth=0.38, loc=(0, 0, 0), mat=m_main, bevel=0.04, outline=ol)
        add_box("Canopy", (0.34, 0.68, 0.28), loc=(0, 0.22, 0.24), mat=m_gold, bevel=0.03, outline=ol * 0.75)

    elif archetype == "blueprint":
        add_box("Pad", (1.92, 2.22, 0.24), loc=(0, 0, 0), rot=(0, 0, math.radians(-8)), mat=m_gold, bevel=0.05, outline=ol)
        add_box("Screen", (1.58, 1.86, 0.28), loc=(0, 0, 0.05), rot=(0, 0, math.radians(-8)), mat=m_main, bevel=0.02, outline=ol * 0.7)
        add_box("L1", (1.18, 0.18, 0.34), loc=(0, 0.42, 0.08), rot=(0, 0, math.radians(-8)), mat=m_steel, bevel=0.01)
        add_box("L2", (0.92, 0.18, 0.34), loc=(0, -0.18, 0.08), rot=(0, 0, math.radians(-8)), mat=m_steel, bevel=0.01)

    elif archetype == "coin":
        add_cylinder("Disc", 1.24, 0.32, 20, loc=(0, 0, 0), rot=(math.radians(20), math.radians(-18), 0), mat=m_gold, bevel=0.05, outline=ol)
        add_cylinder("InC", 0.82, 0.38, 6, loc=(0, 0, 0.03), rot=(math.radians(20), math.radians(-18), 0), mat=m_main, bevel=0.02, outline=ol * 0.75)

    elif archetype == "trophy":
        add_cylinder("Cup", 0.80, 1.08, 16, loc=(0, 0.42, 0), rot=(math.radians(90), 0, 0), mat=m_gold, bevel=0.05, outline=ol)
        add_cylinder("Stem", 0.24, 0.66, 12, loc=(0, -0.42, 0), rot=(math.radians(90), 0, 0), mat=m_gold, bevel=0.02, outline=ol * 0.85)
        add_box("Ped", (1.20, 0.38, 0.58), loc=(0, -0.96, 0), mat=m_rock, bevel=0.04, outline=ol)
        add_cylinder("Gem", 0.34, 0.38, 6, loc=(0, 0.45, 0.56), mat=m_main, bevel=0.02, outline=ol * 0.75)

    elif archetype == "gear":
        add_cylinder("Hub", 0.96, 0.38, 20, loc=(0, 0, 0), mat=m_steel, bevel=0.03, outline=ol)
        add_cylinder("Core", 0.46, 0.46, 14, loc=(0, 0, 0.06), mat=m_main, bevel=0.02, outline=ol * 0.8)
        for deg in range(0, 360, 45):
            rad = math.radians(deg)
            add_box(f"T_{deg}", (0.38, 0.36, 0.34), loc=(math.cos(rad) * 1.12, math.sin(rad) * 1.12, 0), rot=(0, 0, rad), mat=m_gold, bevel=0.02, outline=ol * 0.75)

    elif archetype == "tower":
        add_box("BaseT", (1.68, 0.48, 0.58), loc=(0, -0.96, 0), mat=m_rock, bevel=0.04, outline=ol)
        add_box("ColC", (0.68, 1.86, 0.58), loc=(0, 0.12, 0.05), mat=m_steel, bevel=0.04, outline=ol)
        add_box("ColL", (0.44, 1.26, 0.48), loc=(-0.64, -0.22, 0), mat=m_gold, bevel=0.03, outline=ol * 0.85)
        add_box("ColR", (0.44, 1.26, 0.48), loc=(0.64, -0.22, 0), mat=m_gold, bevel=0.03, outline=ol * 0.85)
        add_cone("Spire", 0.38, 0.04, 0.78, 6, loc=(0, 1.32, 0.08), rot=(math.radians(-90), 0, 0), mat=m_main, bevel=0.015, outline=ol * 0.85)

    else:  # wrench / salvage
        add_box("BarA", (1.85, 0.36, 0.34), loc=(0, 0, 0.08), rot=(0, 0, math.radians(45)), mat=m_steel, bevel=0.03, outline=ol)
        add_box("BarB", (1.85, 0.36, 0.34), loc=(0, 0, 0.08), rot=(0, 0, math.radians(-45)), mat=m_gold, bevel=0.03, outline=ol)
        add_cylinder("HubW", 0.42, 0.46, 8, loc=(0, 0, 0.14), mat=m_main, bevel=0.02, outline=ol * 0.85)


SKILL_SPECS = [
    ("kinetic_ballistics", "turret", "#f97316"),
    ("directed_energy", "laser", "#06b6d4"),
    ("ordnance_missiles", "missile", "#ef4444"),
    ("drone_warfare", "drone", "#10b981"),
    ("hull_integrity", "hull_plate", "#e11d48"),
    ("deflector_shields", "shield", "#2563eb"),
    ("evasive_piloting", "thruster", "#0ea5e9"),
    ("electronic_warfare", "radar", "#9333ea"),
    ("bounty_hunting", "target", "#f59e0b"),
    ("tactical_command", "star_medal", "#eab308"),
    ("asteroid_mining", "asteroid", "#f59e0b"),
    ("gas_siphoning", "gas_canister", "#3b82f6"),
    ("ice_harvesting", "crystal", "#06b6d4"),
    ("wreckage_salvaging", "wrench", "#f97316"),
    ("deep_scavenging", "crate", "#eab308"),
    ("solar_skimming", "orbit", "#f59e0b"),
    ("core_drilling", "turret", "#ea580c"),
    ("exo_botany", "vial", "#22c55e"),
    ("nebula_condensing", "gas_canister", "#ec4899"),
    ("graviton_trapping", "orbit", "#a855f7"),
    ("ore_refining", "crucible", "#f97316"),
    ("hull_forging", "ingot", "#3b82f6"),
    ("weaponry_assembly", "turret", "#e11d48"),
    ("shield_engineering", "shield", "#0284c7"),
    ("thruster_propulsion", "thruster", "#0ea5e9"),
    ("reactor_physics", "orbit", "#eab308"),
    ("micro_circuitry", "chip", "#14b8a6"),
    ("munitions_synthesis", "missile", "#e11d48"),
    ("robotics_drones", "drone", "#10b981"),
    ("bio_ration_synthesis", "vial", "#22c55e"),
    ("cryo_chemistry", "crystal", "#0ea5e9"),
    ("nanotech_assembly", "chip", "#10b981"),
    ("star_cartography", "orbit", "#6366f1"),
    ("exo_geology", "asteroid", "#ea580c"),
    ("signal_decryption", "blueprint", "#06b6d4"),
    ("quantum_computing", "chip", "#0284c7"),
    ("wormhole_navigation", "orbit", "#9333ea"),
    ("telemetry_radar", "radar", "#0ea5e9"),
    ("xeno_archaeology", "trophy", "#f59e0b"),
    ("warp_mechanics", "thruster", "#6366f1"),
    ("colony_logistics", "tower", "#10b981"),
    ("deep_recon", "target", "#14b8a6"),
    ("trade_brokerage", "coin", "#f59e0b"),
    ("cargo_logistics", "crate", "#ea580c"),
    ("smuggler_interception", "target", "#e11d48"),
    ("fleet_diplomacy", "star_medal", "#3b82f6"),
    ("crew_training", "ship_icon", "#0ea5e9"),
    ("ship_maintenance", "gear", "#06b6d4"),
    ("research_lab", "vial", "#9333ea"),
    ("citadel_construction", "tower", "#f59e0b"),
]

NAV_SPECS = [
    ("combat", "target", "#ef4444"),
    ("shipyard", "ship_icon", "#0ea5e9"),
    ("cargo", "crate", "#10b981"),
    ("market", "coin", "#f59e0b"),
    ("missions", "blueprint", "#9333ea"),
    ("mastery", "star_medal", "#0ea5e9"),
    ("daily", "crate", "#f59e0b"),
    ("achievements", "trophy", "#f59e0b"),
    ("settings", "gear", "#64748b"),
    ("credits", "coin", "#f59e0b"),
    ("slot_turret", "turret", "#f97316"),
    ("slot_missile", "missile", "#ef4444"),
    ("slot_shield", "shield", "#2563eb"),
    ("slot_mining", "asteroid", "#f59e0b"),
    ("slot_armor", "hull_plate", "#64748b"),
    ("slot_engine", "thruster", "#0ea5e9"),
    ("slot_radar", "radar", "#6366f1"),
    ("slot_drone", "drone", "#10b981"),
    ("slot_lance", "lance", "#22d3ee"),
    ("slot_capacitor", "capacitor", "#facc15"),
    ("slot_cargo_pod", "crate", "#f59e0b"),
    ("slot_point_def", "target", "#f43f5e"),
    ("slot_reactor", "reactor", "#38bdf8"),
    ("slot_cloaking", "cloaking", "#a855f7"),
    ("starmap", "orbit", "#22d3ee"),
]

ITEM_SPECS = [
    # Raw Ores & Crystals (13)
    ("ferrite_ore", "asteroid", "#e88a28"),
    ("copper_ferrite_ore", "asteroid", "#ea580c"),
    ("cobalt_ore", "asteroid", "#3b82f6"),
    ("titanium_ore", "asteroid", "#29a8e8"),
    ("tungsten_ore", "asteroid", "#94a3b8"),
    ("iridium_ore", "asteroid", "#8b5cf6"),
    ("platinum_ore", "asteroid", "#e2e8f0"),
    ("void_quartz", "crystal", "#a855f7"),
    ("solar_amber_crystal", "crystal", "#f59e0b"),
    ("aetherium_crystal", "crystal", "#06b6d4"),
    ("neutronium_ore", "asteroid", "#ec4899"),
    ("starforge_core_ore", "prism", "#f59e0b"),
    ("omega_prism_ore", "prism", "#22d3ee"),
    # Gases, Cryo, Salvage & Exotic Harvests (12)
    ("helium3_gas", "gas_canister", "#3b82f6"),
    ("deuterium_gas", "gas_canister", "#06b6d4"),
    ("xenon_ion_gas", "gas_canister", "#818cf8"),
    ("plasma_isotope", "gas_canister", "#ec4899"),
    ("nebula_aether_gas", "gas_canister", "#c084fc"),
    ("cryo_crystal", "crystal", "#38bdf8"),
    ("salvage_scrap", "wrench", "#f59e0b"),
    ("solar_cell_charge", "capacitor", "#eab308"),
    ("bio_algae", "vial", "#22c55e"),
    ("antimatter_cell", "reactor", "#f43f5e"),
    ("dark_matter_shard", "prism", "#a855f7"),
    ("singularity_essence", "orbit", "#ec4899"),
    # Refined Alloys & Armor Bulkheads (10)
    ("ferrite_plate", "ingot", "#d97706"),
    ("cobalt_steel_bar", "ingot", "#2563eb"),
    ("titanium_alloy", "double_ingot", "#0ea5e9"),
    ("tungsten_plate", "hull_plate", "#94a3b8"),
    ("platinum_conduit", "double_ingot", "#e2e8f0"),
    ("iridium_bulkhead", "hull_plate", "#7c3aed"),
    ("aether_composite", "hull_plate", "#06b6d4"),
    ("neutronium_plate", "hull_plate", "#ec4899"),
    ("starforge_ingot", "double_ingot", "#eab308"),
    ("omega_sovereign_alloy", "double_ingot", "#facc15"),
    # High-Tech Components & Munitions (9)
    ("optic_lens", "lens", "#22d3ee"),
    ("micro_processor", "chip", "#14b8a6"),
    ("fusion_coil", "reactor", "#f59e0b"),
    ("warp_regulator", "orbit", "#818cf8"),
    ("neural_matrix", "chip", "#a855f7"),
    ("railgun_slug_pack", "crate", "#f97316"),
    ("plasma_warhead", "missile", "#e11d48"),
    ("antimatter_torpedo", "lance", "#f43f5e"),
    ("drone_chassis", "drone", "#10b981"),
    # Bio-Repair Rations & Medical Swarms (7)
    ("emergency_sealant", "capsule", "#84cc16"),
    ("patch_gel", "capsule", "#22c55e"),
    ("nano_repair_kit", "capsule", "#06b6d4"),
    ("cryo_med_pack", "vial", "#3b82f6"),
    ("aether_regen_pack", "capsule", "#2dd4bf"),
    ("sovereign_nanites", "reactor", "#f59e0b"),
    ("omega_repair_swarm", "orbit", "#22d3ee"),
    # Data Cores, Relics & Ship Blueprints (5)
    ("nav_data_core", "chip", "#3b82f6"),
    ("precursor_cipher", "blueprint", "#22d3ee"),
    ("xeno_relic", "trophy", "#f59e0b"),
    ("boss_blueprint", "blueprint", "#eab308"),
    ("omega_blueprint", "blueprint", "#22d3ee"),
]


def bake_all_icons():
    total = len(SKILL_SPECS) + len(NAV_SPECS) + len(ITEM_SPECS)
    print(f"=== BAKING {total} ULTRA-SHARP 256px CEL-SHADED + INK-OUTLINED 3D ICONS ===")
    for idx, (sid, arch, col) in enumerate(SKILL_SPECS):
        build_melvor_icon(arch, col, seed=100 + idx)
        render_to(os.path.join(SKILL_DIR, f"{sid}.png"))
    for idx, (nid, arch, col) in enumerate(NAV_SPECS):
        build_melvor_icon(arch, col, seed=300 + idx)
        render_to(os.path.join(NAV_DIR, f"{nid}.png"))
    for idx, (iid, arch, col) in enumerate(ITEM_SPECS):
        build_melvor_icon(arch, col, seed=500 + idx)
        render_to(os.path.join(ITEM_DIR, f"{iid}.png"))
    print(f"=== ALL {total} ULTRA-SHARP 256px 3D ICONS BAKED ===")


if __name__ == "__main__":
    bake_all_icons()
