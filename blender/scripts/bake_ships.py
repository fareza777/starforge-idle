"""
ULTRA-DETAIL 1024x1024 SCULPTED 3D STARSHIP ARCHITECTURE (10 Evolving Flagships + 14 Modular Part Families) in Blender 5.3!
Upgraded with aerospace micro-detailing:
  - Recessed dorsal hull armor plates, wing-root fence strakes, intake splitter vanes,
    glowing flank plasma coolant conduits, forward chin sensor array, port/starboard nav strobes,
    multi-ring inner turbine stators, and 14 distinct visible 3D Modular Hardpoint families (42 tiers)!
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
    add_lofted_hull,
    add_tapered_wing,
    add_toon_outline,
    render_to,
)
from ship_detail import add_hull_greebles, add_module_detail, add_nozzle_detail

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "ship"))
SHIP_ORTHO = 8.4

ALL_MODULE_FAMILIES = (
    "turret",
    "missile",
    "shield",
    "mining",
    "armor",
    "engine",
    "radar",
    "drone",
    "lance",
    "capacitor",
    "cargo_pod",
    "point_def",
    "reactor",
    "cloaking",
)


def srgb_lin(r, g, b):
    return (r ** 2.2, g ** 2.2, b ** 2.2)


def ship_scene():
    scene = reset_scene(
        res_x=1024,
        res_y=1024,
        ortho_scale=SHIP_ORTHO,
        cam_pos=(0.0, -0.55, 11.4),
        cam_rot=(math.radians(4.2), 0, 0),
    )
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 48
    return scene


def oct_section(hw, h_top, h_bot, chine_z=0.0, top_ratio=0.58, bot_ratio=0.54):
    tw = hw * top_ratio
    bw = hw * bot_ratio
    return [
        (-tw, h_top),
        (-hw, chine_z + h_top * 0.16),
        (-hw * 0.92, chine_z - h_bot * 0.22),
        (-bw, -h_bot),
        (bw, -h_bot),
        (hw * 0.92, chine_z - h_bot * 0.22),
        (hw, chine_z + h_top * 0.16),
        (tw, h_top),
    ]


def wing_chord(x, y_lead, y_trail, z_mid, thick):
    y_mid_f = y_lead - (y_lead - y_trail) * 0.28
    y_mid_b = y_lead - (y_lead - y_trail) * 0.72
    return [
        (x, y_lead, z_mid),
        (x, y_mid_f, z_mid + thick * 0.52),
        (x, y_mid_b, z_mid + thick * 0.36),
        (x, y_trail, z_mid),
        (x, y_mid_b, z_mid - thick * 0.34),
        (x, y_mid_f, z_mid - thick * 0.44),
    ]


def build_turbine_nozzle(name, loc, radius, length, m_dark, m_trim, m_glow, ol):
    x, y, z = loc
    add_cone(
        f"{name}_Cowl",
        radius1=radius * 1.20,
        radius2=radius * 0.88,
        depth=length,
        vertices=18,
        loc=(x, y, z),
        rot=(math.radians(90), 0, 0),
        mat=m_dark,
        bevel=0.014,
        outline=ol * 0.70,
    )
    # Recessed mid cooling collar
    add_cylinder(
        f"{name}_Collar",
        radius=radius * 1.12,
        depth=length * 0.14,
        vertices=18,
        loc=(x, y + length * 0.08, z),
        rot=(math.radians(90), 0, 0),
        mat=m_trim,
        bevel=0.01,
    )
    add_cylinder(
        f"{name}_Lip",
        radius=radius * 0.96,
        depth=length * 0.20,
        vertices=18,
        loc=(x, y - length * 0.44, z),
        rot=(math.radians(90), 0, 0),
        mat=m_trim,
        bevel=0.01,
    )
    add_cylinder(
        f"{name}_Core",
        radius=radius * 0.68,
        depth=length * 0.26,
        vertices=18,
        loc=(x, y - length * 0.50, z),
        rot=(math.radians(90), 0, 0),
        mat=m_glow,
        bevel=0.008,
    )
    # Inner stator pin
    add_cone(
        f"{name}_Stator",
        radius1=radius * 0.28,
        radius2=0.02,
        depth=length * 0.32,
        vertices=8,
        loc=(x, y - length * 0.56, z),
        rot=(math.radians(90), 0, 0),
        mat=m_dark,
        bevel=0.004,
    )
    add_nozzle_detail(name, loc, radius, length, m_dark, m_trim, m_glow)


def build_hull_tier(tier: int):
    ship_scene()
    ol = 0.044

    palettes = {
        1: ((0.64, 0.67, 0.72), (0.34, 0.39, 0.48), (0.94, 0.50, 0.14), (0.20, 0.90, 1.00), (0.15, 0.18, 0.25)),
        2: ((0.54, 0.68, 0.84), (0.24, 0.42, 0.66), (0.16, 0.78, 0.98), (0.22, 0.96, 1.00), (0.13, 0.17, 0.26)),
        3: ((0.40, 0.58, 0.72), (0.18, 0.36, 0.52), (0.14, 0.88, 0.86), (0.22, 0.98, 0.94), (0.12, 0.17, 0.25)),
        4: ((0.34, 0.52, 0.58), (0.18, 0.34, 0.42), (0.20, 0.90, 0.62), (0.24, 0.98, 0.78), (0.12, 0.16, 0.23)),
        5: ((0.38, 0.44, 0.58), (0.22, 0.28, 0.44), (0.95, 0.72, 0.20), (0.24, 0.94, 1.00), (0.12, 0.15, 0.23)),
        6: ((0.26, 0.36, 0.56), (0.16, 0.24, 0.40), (0.96, 0.70, 0.18), (0.24, 0.96, 0.92), (0.11, 0.14, 0.22)),
        7: ((0.30, 0.34, 0.48), (0.18, 0.22, 0.36), (0.98, 0.78, 0.24), (0.30, 0.94, 1.00), (0.10, 0.13, 0.20)),
        8: ((0.20, 0.24, 0.36), (0.13, 0.16, 0.28), (0.96, 0.34, 0.28), (0.26, 0.98, 1.00), (0.09, 0.11, 0.18)),
        9: ((0.22, 0.22, 0.40), (0.14, 0.14, 0.30), (1.00, 0.82, 0.26), (0.58, 0.44, 1.00), (0.08, 0.10, 0.18)),
        10: ((0.16, 0.19, 0.32), (0.11, 0.13, 0.24), (1.00, 0.86, 0.30), (0.24, 0.98, 1.00), (0.07, 0.09, 0.15)),
    }
    hull_rgb, sec_rgb, trim_rgb, glow_rgb, dark_rgb = palettes[tier]

    m_hull = make_cel_material("HullMain", srgb_lin(*hull_rgb), shadow_mult=0.44, highlight_boost=1.38)
    m_sec = make_cel_material("HullSecondary", srgb_lin(*sec_rgb), shadow_mult=0.44, highlight_boost=1.32)
    m_trim = make_cel_material("HullTrim", srgb_lin(*trim_rgb), shadow_mult=0.48, highlight_boost=1.35)
    m_dark = make_cel_material("HullDark", srgb_lin(*dark_rgb), shadow_mult=0.45, highlight_boost=1.24)
    m_cockpit = make_pbr_material(
        "CockpitGlass",
        (*srgb_lin(0.10, 0.78, 0.98), 1.0),
        metallic=0.35,
        roughness=0.10,
        emission=(*srgb_lin(0.14, 0.86, 1.00), 1.0),
        emission_strength=2.5,
    )
    m_glow = make_pbr_material(
        "ReactorGlow",
        (*srgb_lin(*glow_rgb), 1.0),
        metallic=0.05,
        roughness=0.14,
        emission=(*srgb_lin(*glow_rgb), 1.0),
        emission_strength=4.3,
    )
    m_port_nav = make_pbr_material("NavRed", (*srgb_lin(1.0, 0.22, 0.28), 1.0), emission=(*srgb_lin(1.0, 0.22, 0.28), 1.0), emission_strength=4.2)
    m_stbd_nav = make_pbr_material("NavGreen", (*srgb_lin(0.20, 0.98, 0.56), 1.0), emission=(*srgb_lin(0.20, 0.98, 0.56), 1.0), emission_strength=4.2)

    def add_cockpit(cy, w=0.30, l=0.68, z=0.36):
        cf = [
            (cy - l * 0.88, oct_section(w * 0.90, 0.22, 0.05, chine_z=0.02, top_ratio=0.52)),
            (cy - l * 0.14, oct_section(w * 1.05, 0.28, 0.05, chine_z=0.02, top_ratio=0.46)),
            (cy + l * 0.52, oct_section(w * 0.82, 0.21, 0.04, chine_z=0.01, top_ratio=0.42)),
            (cy + l * 1.05, oct_section(w * 0.34, 0.08, 0.02, chine_z=0.00, top_ratio=0.45)),
        ]
        add_lofted_hull("CockpitFrame", cf, loc=(0, 0, z), mat=m_dark, bevel=0.014, outline=ol * 0.70)
        cg = [
            (cy - l * 0.65, oct_section(w * 0.70, 0.20, 0.03, chine_z=0.03, top_ratio=0.48)),
            (cy - l * 0.05, oct_section(w * 0.84, 0.25, 0.03, chine_z=0.03, top_ratio=0.42)),
            (cy + l * 0.48, oct_section(w * 0.62, 0.18, 0.02, chine_z=0.02, top_ratio=0.40)),
            (cy + l * 0.90, oct_section(w * 0.26, 0.06, 0.01, chine_z=0.01, top_ratio=0.45)),
        ]
        add_lofted_hull("CockpitGlass", cg, loc=(0, 0, z + 0.04), mat=m_cockpit, bevel=0.010)
        for sx in (-1, 1):
            add_box(f"CanopyRib_{sx}", (0.04, l * 0.58, 0.05), loc=(sx * w * 0.46, cy + l * 0.18, z + 0.23), rot=(math.radians(-6), 0, sx * math.radians(-14)), mat=m_dark, bevel=0.006)

    scale = 0.78 if tier <= 2 else 0.84 if tier <= 5 else 0.90 if tier <= 8 else 0.96

    if tier == 1:
        # T1: MK-I SCRAP PROSPECTOR — Compact Industrial Twin-Boom Mining Utility Shuttle!
        body = [
            (-1.55, oct_section(0.76, 0.34, 0.26, top_ratio=0.72)),
            (-0.65, oct_section(0.88, 0.42, 0.30, top_ratio=0.74)),
            (0.65, oct_section(0.82, 0.38, 0.28, top_ratio=0.72)),
            (1.38, oct_section(0.56, 0.24, 0.20, top_ratio=0.66)),
        ]
        add_lofted_hull("ShuttleCore", body, mat=m_hull, bevel=0.022, outline=ol)
        add_box("UtilityRack", (1.05, 1.35, 0.14), loc=(0, -0.35, 0.44), mat=m_trim, bevel=0.018, outline=ol * 0.72)
        add_box("CargoClamp", (0.76, 0.52, 0.18), loc=(0, -0.85, 0.52), mat=m_sec, bevel=0.016, outline=ol * 0.65)
        add_cockpit(0.75, w=0.34, l=0.58, z=0.36)
        for sx in (-1, 1):
            # Structural wing-root web: welds the core, cargo boom and thruster pod into one airframe
            r1 = wing_chord(sx * 0.66, 0.95, -1.42, -0.02, 0.24)
            t1 = wing_chord(sx * 1.62, 0.62, -1.38, -0.02, 0.18)
            if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
            add_tapered_wing(f"WingRoot_{sx}", r1, t1, mat=m_sec, bevel=0.012, outline=ol * 0.82)
            for sy in (0.28, -0.92):
                add_box(f"RootStrut_{sx}_{sy}", (0.78, 0.18, 0.16), loc=(sx * 1.04, sy, 0.12), mat=m_dark, bevel=0.014, outline=ol * 0.62)
                add_box(f"StrutCap_{sx}_{sy}", (0.20, 0.22, 0.20), loc=(sx * 0.74, sy, 0.14), mat=m_trim, bevel=0.012)
            add_box(f"RootConduit_{sx}", (0.06, 1.05, 0.06), loc=(sx * 1.04, -0.32, 0.16), mat=m_glow, bevel=0.006)
            # Twin forward industrial cargo pincers + stubby stabilizer pods
            add_box(f"Boom_{sx}", (0.34, 1.68, 0.26), loc=(sx * 1.18, 0.45, 0.00), mat=m_sec, bevel=0.02, outline=ol * 0.80)
            add_box(f"PincerTip_{sx}", (0.24, 0.78, 0.20), loc=(sx * 1.05, 1.62, -0.02), rot=(0, 0, sx * math.radians(14)), mat=m_trim, bevel=0.016, outline=ol * 0.74)
            add_box(f"WorkLight_{sx}", (0.14, 0.10, 0.14), loc=(sx * 1.02, 1.98, 0.02), mat=m_glow, bevel=0.008)
            add_box(f"SideThrusterPod_{sx}", (0.48, 1.32, 0.34), loc=(sx * 1.48, -0.82, -0.02), mat=m_dark, bevel=0.02, outline=ol * 0.78)
            add_box(f"NavStrobe_{sx}", (0.08, 0.14, 0.08), loc=(sx * 1.74, -0.62, 0.04), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.006)
            build_turbine_nozzle(f"Thruster_{sx}", (sx * 1.48, -1.60, -0.02), 0.26, 0.66, m_dark, m_trim, m_glow, ol)
        build_turbine_nozzle("Thruster_Mid", (0.0, -1.72, 0.0), 0.28, 0.64, m_dark, m_trim, m_glow, ol)

    elif tier == 2:
        # T2: MK-II HORIZON CORVETTE — Razor-Sleek Needle-Nose Swept Recon Interceptor!
        body = [
            (-1.90, oct_section(0.42, 0.22, 0.18)),
            (-0.70, oct_section(0.68, 0.36, 0.26)),
            (0.55, oct_section(0.58, 0.30, 0.22)),
            (1.95, oct_section(0.28, 0.15, 0.12)),
            (2.95, oct_section(0.06, 0.05, 0.04)),
        ]
        add_lofted_hull("CorvetteSpine", body, mat=m_hull, bevel=0.016, outline=ol)
        add_box("CenterStripe", (0.18, 2.85, 0.08), loc=(0, 0.55, 0.34), mat=m_trim, bevel=0.01)
        add_cockpit(0.75, w=0.28, l=0.76, z=0.32)
        for sx in (-1, 1):
            r1 = wing_chord(sx * 0.56, 0.55, -1.42, 0.0, 0.20)
            t1 = wing_chord(sx * 2.55, -1.18, -2.02, -0.14, 0.07)
            if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
            add_tapered_wing(f"RazorWing_{sx}", r1, t1, mat=m_sec, bevel=0.010, outline=ol * 0.85)
            f1 = wing_chord(sx * 0.62, 0.18, -0.95, 0.11, 0.08)
            f2 = wing_chord(sx * 1.92, -0.82, -1.48, 0.02, 0.05)
            if sx < 0: f1, f2 = list(reversed(f1)), list(reversed(f2))
            add_tapered_wing(f"TrimStripe_{sx}", f1, f2, mat=m_trim, bevel=0.008)
            add_cylinder(f"TipNeedle_{sx}", 0.08, 1.38, 10, loc=(sx * 2.55, -1.25, -0.12), rot=(math.radians(90), 0, 0), mat=m_dark, bevel=0.01, outline=ol * 0.65)
            add_box(f"NavStrobe_{sx}", (0.06, 0.14, 0.06), loc=(sx * 2.64, -1.55, -0.10), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.005)
            add_box(f"TailFin_{sx}", (0.09, 0.96, 0.72), loc=(sx * 0.78, -1.36, 0.42), rot=(math.radians(-18), sx * math.radians(26), 0), mat=m_hull, bevel=0.01, outline=ol * 0.68)
            build_turbine_nozzle(f"Thruster_{sx}", (sx * 0.68, -2.02, 0.0), 0.23, 0.72, m_dark, m_trim, m_glow, ol)

    elif tier == 3:
        # T3: MK-III FRONTIER FRIGATE — Aggressive FORWARD-SWEPT Predator Wing Strike Frigate!
        body = [
            (-1.95, oct_section(0.64, 0.30, 0.24)),
            (-0.45, oct_section(0.82, 0.40, 0.28)),
            (0.85, oct_section(0.68, 0.32, 0.24)),
            (2.15, oct_section(0.32, 0.16, 0.12)),
            (2.85, oct_section(0.08, 0.06, 0.05)),
        ]
        add_lofted_hull("FrigateHull", body, mat=m_hull, bevel=0.016, outline=ol)
        add_box("DorsalKeel", (0.28, 2.35, 0.14), loc=(0, -0.05, 0.42), mat=m_trim, bevel=0.014, outline=ol * 0.68)
        add_cockpit(0.85, w=0.30, l=0.72, z=0.36)
        for sx in (-1, 1):
            # FORWARD-SWEPT PREDATOR WINGS (tips sweep sharply FORWARD to +1.55!)
            r1 = wing_chord(sx * 0.72, -0.20, -1.65, 0.0, 0.22)
            t1 = wing_chord(sx * 2.48, 1.52, 0.28, -0.06, 0.08)
            if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
            add_tapered_wing(f"FwdWing_{sx}", r1, t1, mat=m_sec, bevel=0.012, outline=ol * 0.86)
            f1 = wing_chord(sx * 0.84, -0.45, -1.28, 0.11, 0.08)
            f2 = wing_chord(sx * 2.15, 1.05, 0.25, 0.05, 0.05)
            if sx < 0: f1, f2 = list(reversed(f1)), list(reversed(f2))
            add_tapered_wing(f"FwdTrim_{sx}", f1, f2, mat=m_trim, bevel=0.008)
            add_cylinder(f"FwdPod_{sx}", 0.14, 1.55, 12, loc=(sx * 2.48, 0.98, -0.04), rot=(math.radians(90), 0, 0), mat=m_dark, bevel=0.014, outline=ol * 0.70)
            add_box(f"FwdGlow_{sx}", (0.06, 0.92, 0.06), loc=(sx * 2.48, 1.02, 0.10), mat=m_glow, bevel=0.006)
            add_box(f"NavStrobe_{sx}", (0.07, 0.14, 0.07), loc=(sx * 2.62, 1.45, -0.02), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.005)
            build_turbine_nozzle(f"Thruster_{sx}", (sx * 0.78, -2.08, 0.0), 0.24, 0.74, m_dark, m_trim, m_glow, ol)
        build_turbine_nozzle("Thruster_Mid", (0.0, -2.14, 0.02), 0.26, 0.78, m_dark, m_trim, m_glow, ol)

    elif tier == 4:
        # T4: MK-IV AEGIS DESTROYER — Heavy Twin-Hull Catamaran Armored Gun-Destroyer!
        add_box("CentralBridgeDeck", (2.10, 1.85, 0.34), loc=(0, -0.35, 0.04), mat=m_sec, bevel=0.025, outline=ol * 0.82)
        add_cylinder("CenterCoreRing", 0.44, 0.22, 18, loc=(0, -0.35, 0.26), mat=m_trim, bevel=0.018, outline=ol * 0.68)
        add_cylinder("CenterCoreGlow", 0.28, 0.26, 18, loc=(0, -0.35, 0.28), mat=m_glow, bevel=0.01)
        add_cockpit(0.18, w=0.34, l=0.68, z=0.22)
        for sx in (-1, 1):
            # Twin Massive Parallel Catamaran Hulls extending far forward!
            cat = [
                (-2.05, oct_section(0.46, 0.32, 0.26)),
                (-0.45, oct_section(0.56, 0.38, 0.30)),
                (1.20, oct_section(0.48, 0.32, 0.24)),
                (2.45, oct_section(0.28, 0.18, 0.14)),
                (2.95, oct_section(0.10, 0.08, 0.06)),
            ]
            add_lofted_hull(f"CatHull_{sx}", cat, loc=(sx * 1.18, 0, 0.02), mat=m_hull, bevel=0.018, outline=ol)
            add_box(f"CatRail_{sx}", (0.14, 3.20, 0.10), loc=(sx * 1.18, 0.35, 0.38), mat=m_trim, bevel=0.012)
            add_box(f"CatConduit_{sx}", (0.06, 2.15, 0.06), loc=(sx * 0.88, 0.55, 0.32), mat=m_glow, bevel=0.006)
            # Outer stabilizer stub wings
            r1 = wing_chord(sx * 1.58, -0.15, -1.62, 0.0, 0.20)
            t1 = wing_chord(sx * 2.55, -0.78, -1.78, -0.10, 0.08)
            if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
            add_tapered_wing(f"OutFin_{sx}", r1, t1, mat=m_dark, bevel=0.010, outline=ol * 0.78)
            add_box(f"NavStrobe_{sx}", (0.07, 0.14, 0.07), loc=(sx * 2.56, -1.22, -0.08), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.005)
            build_turbine_nozzle(f"Thruster_{sx}", (sx * 1.18, -2.18, 0.0), 0.30, 0.82, m_dark, m_trim, m_glow, ol)
            build_turbine_nozzle(f"ThrusterIn_{sx}", (sx * 0.52, -1.62, -0.02), 0.19, 0.60, m_dark, m_trim, m_glow, ol)

    elif tier == 5:
        # T5: MK-V VANGUARD CRUISER — Iconic Hammerhead Broad-Bow Command Cruiser with Starforge Core!
        body = [
            (-2.15, oct_section(0.72, 0.34, 0.26)),
            (-0.75, oct_section(0.92, 0.42, 0.30)),
            (0.65, oct_section(0.66, 0.34, 0.24)),
            (1.85, oct_section(0.58, 0.30, 0.22)),
            (2.55, oct_section(0.46, 0.22, 0.18)),
        ]
        add_lofted_hull("CruiserSpine", body, mat=m_hull, bevel=0.018, outline=ol)
        # Wide Armored Hammerhead Bow T-Prow
        add_box("HammerBow", (2.85, 0.82, 0.32), loc=(0, 2.08, 0.02), mat=m_hull, bevel=0.032, outline=ol * 0.88)
        add_box("HammerTrim", (2.68, 0.34, 0.38), loc=(0, 2.28, 0.04), mat=m_trim, bevel=0.022, outline=ol * 0.72)
        add_box("HammerGlow", (2.15, 0.10, 0.12), loc=(0, 2.52, 0.04), mat=m_glow, bevel=0.008)
        # Central Starforge Reactor Ring
        add_cylinder("ReactorCollar", 0.62, 0.22, 24, loc=(0, -0.35, 0.40), mat=m_trim, bevel=0.02, outline=ol * 0.72)
        add_cylinder("ReactorCore", 0.42, 0.26, 24, loc=(0, -0.35, 0.43), mat=m_glow, bevel=0.014)
        add_cockpit(0.92, w=0.34, l=0.72, z=0.34)
        for sx in (-1, 1):
            r1 = wing_chord(sx * 0.82, 0.35, -1.78, 0.0, 0.26)
            t1 = wing_chord(sx * 2.52, -0.65, -2.02, -0.10, 0.10)
            if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
            add_tapered_wing(f"CruiserFlank_{sx}", r1, t1, mat=m_sec, bevel=0.012, outline=ol * 0.84)
            add_box(f"HammerPod_{sx}", (0.36, 0.96, 0.36), loc=(sx * 1.48, 2.02, 0.02), mat=m_dark, bevel=0.02, outline=ol * 0.74)
            add_box(f"NavStrobe_{sx}", (0.08, 0.14, 0.08), loc=(sx * 1.68, 2.25, 0.06), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.005)
            build_turbine_nozzle(f"Thruster_{sx}", (sx * 1.05, -2.22, 0.0), 0.28, 0.84, m_dark, m_trim, m_glow, ol)
        build_turbine_nozzle("Thruster_Mid", (0.0, -2.28, 0.02), 0.32, 0.86, m_dark, m_trim, m_glow, ol)

    elif tier == 6:
        # T6: MK-VI HORIZON BATTLECRUISER — Massive Double-Delta Blade Assault Battlecruiser!
        body = [
            (-2.22, oct_section(0.86, 0.38, 0.28)),
            (-0.55, oct_section(1.06, 0.46, 0.32)),
            (0.95, oct_section(0.82, 0.36, 0.26)),
            (2.25, oct_section(0.42, 0.20, 0.15)),
            (3.10, oct_section(0.10, 0.07, 0.05)),
        ]
        add_lofted_hull("BCFuselage", body, mat=m_hull, bevel=0.018, outline=ol)
        add_cylinder("ReactorCollar", 0.56, 0.20, 24, loc=(0, -0.45, 0.46), mat=m_trim, bevel=0.02, outline=ol * 0.70)
        add_cylinder("ReactorCore", 0.38, 0.24, 24, loc=(0, -0.45, 0.49), mat=m_glow, bevel=0.012)
        add_cockpit(1.05, w=0.34, l=0.78, z=0.36)
        for sx in (-1, 1):
            # Huge Broad Delta Main Wing + Secondary Upper Step-Delta Armor Wing
            r1 = wing_chord(sx * 0.88, 1.35, -1.95, -0.02, 0.28)
            t1 = wing_chord(sx * 2.86, -0.95, -2.18, -0.14, 0.09)
            if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
            add_tapered_wing(f"DeltaMain_{sx}", r1, t1, mat=m_sec, bevel=0.012, outline=ol * 0.88)
            r2 = wing_chord(sx * 0.78, 0.65, -1.55, 0.18, 0.14)
            t2 = wing_chord(sx * 2.10, -0.58, -1.78, 0.08, 0.08)
            if sx < 0: r2, t2 = list(reversed(r2)), list(reversed(t2))
            add_tapered_wing(f"DeltaUpper_{sx}", r2, t2, mat=m_trim, bevel=0.010, outline=ol * 0.68)
            add_box(f"Sponson_{sx}", (0.44, 2.05, 0.34), loc=(sx * 1.56, -0.42, 0.10), mat=m_dark, bevel=0.022, outline=ol * 0.76)
            add_box(f"SponsonGlow_{sx}", (0.08, 1.55, 0.06), loc=(sx * 1.56, -0.35, 0.29), mat=m_glow, bevel=0.006)
            add_box(f"NavStrobe_{sx}", (0.07, 0.16, 0.07), loc=(sx * 2.86, -1.55, -0.10), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.005)
            build_turbine_nozzle(f"ThrusterOut_{sx}", (sx * 1.56, -2.26, 0.0), 0.27, 0.82, m_dark, m_trim, m_glow, ol)
            build_turbine_nozzle(f"ThrusterIn_{sx}", (sx * 0.68, -2.32, 0.02), 0.26, 0.80, m_dark, m_trim, m_glow, ol)

    elif tier == 7:
        # T7: MK-VII BASTION CARRIER — Wide Twin-Runway Capital Fleet Carrier!
        body = [
            (-2.30, oct_section(0.95, 0.40, 0.30)),
            (0.00, oct_section(1.12, 0.44, 0.32)),
            (1.95, oct_section(0.86, 0.34, 0.26)),
            (2.75, oct_section(0.54, 0.22, 0.18)),
        ]
        add_lofted_hull("CarrierCore", body, mat=m_hull, bevel=0.020, outline=ol)
        # Elevated Stern Command Island Tower
        add_box("CommandTower", (0.78, 1.05, 0.56), loc=(0, -1.42, 0.52), mat=m_sec, bevel=0.025, outline=ol * 0.78)
        add_box("TowerVisor", (0.62, 0.14, 0.14), loc=(0, -0.88, 0.66), mat=m_glow, bevel=0.01)
        add_cockpit(1.48, w=0.38, l=0.72, z=0.34)
        for sx in (-1, 1):
            # Massive Port & Starboard Glowing Flight Deck Runways!
            add_box(f"FlightDeck_{sx}", (1.12, 4.15, 0.32), loc=(sx * 1.72, 0.12, 0.04), mat=m_sec, bevel=0.028, outline=ol * 0.88)
            add_box(f"DeckTrimOuter_{sx}", (0.18, 4.22, 0.36), loc=(sx * 2.28, 0.12, 0.06), mat=m_trim, bevel=0.018, outline=ol * 0.70)
            add_box(f"RunwayStrip_{sx}", (0.14, 3.65, 0.06), loc=(sx * 1.72, 0.12, 0.22), mat=m_glow, bevel=0.008)
            for ry in (-1.2, -0.4, 0.4, 1.2):
                add_box(f"DeckBar_{sx}_{ry}", (0.68, 0.09, 0.05), loc=(sx * 1.72, ry, 0.22), mat=m_trim, bevel=0.005)
            add_box(f"NavStrobe_{sx}", (0.08, 0.18, 0.08), loc=(sx * 2.40, 2.15, 0.08), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.005)
            build_turbine_nozzle(f"ThrusterOut_{sx}", (sx * 1.72, -2.18, 0.02), 0.32, 0.86, m_dark, m_trim, m_glow, ol)
            build_turbine_nozzle(f"ThrusterIn_{sx}", (sx * 0.66, -2.38, 0.02), 0.28, 0.82, m_dark, m_trim, m_glow, ol)

    elif tier == 8:
        # T8: MK-VIII APEX DREADNOUGHT — Fearsome Tri-Prong Obsidian Trident Siege Dreadnought!
        body = [
            (-2.35, oct_section(0.92, 0.42, 0.30)),
            (-0.35, oct_section(1.16, 0.50, 0.34)),
            (1.15, oct_section(0.82, 0.36, 0.26)),
            (2.85, oct_section(0.26, 0.14, 0.10)),
            (3.48, oct_section(0.06, 0.05, 0.04)),
        ]
        add_lofted_hull("TridentCenter", body, mat=m_hull, bevel=0.018, outline=ol)
        add_box("CenterLanceGlow", (0.10, 2.35, 0.08), loc=(0, 1.55, 0.34), mat=m_glow, bevel=0.006)
        add_cylinder("DreadCore", 0.56, 0.26, 20, loc=(0, -0.58, 0.50), mat=m_glow, bevel=0.014)
        add_cockpit(0.45, w=0.36, l=0.80, z=0.44)
        for sx in (-1, 1):
            # Twin Massive Outer Trident Siege Prongs jutting past the bow!
            prong = [
                (-1.95, oct_section(0.42, 0.30, 0.24)),
                (-0.20, oct_section(0.54, 0.36, 0.28)),
                (1.65, oct_section(0.38, 0.24, 0.18)),
                (3.15, oct_section(0.10, 0.08, 0.06)),
            ]
            add_lofted_hull(f"TridentProng_{sx}", prong, loc=(sx * 1.65, 0, 0.00), mat=m_sec, bevel=0.016, outline=ol * 0.88)
            # Armored inter-hull web: joins each siege prong to the center hull along its full length
            w1 = wing_chord(sx * 0.62, 2.05, -1.25, 0.0, 0.22)
            w2 = wing_chord(sx * 1.48, 2.35, -1.10, 0.0, 0.18)
            if sx < 0: w1, w2 = list(reversed(w1)), list(reversed(w2))
            add_tapered_wing(f"ProngWeb_{sx}", w1, w2, mat=m_dark, bevel=0.010, outline=ol * 0.70)
            add_box(f"ProngEdge_{sx}", (0.14, 3.85, 0.14), loc=(sx * 1.65, 0.65, 0.34), mat=m_trim, bevel=0.012)
            add_box(f"ProngGlow_{sx}", (0.07, 2.45, 0.07), loc=(sx * 1.38, 0.95, 0.24), mat=m_glow, bevel=0.006)
            # Swept armored dagger wings
            r1 = wing_chord(sx * 1.85, 0.25, -1.85, 0.0, 0.22)
            t1 = wing_chord(sx * 3.12, -1.15, -2.28, -0.14, 0.08)
            if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
            add_tapered_wing(f"DreadWing_{sx}", r1, t1, mat=m_dark, bevel=0.010, outline=ol * 0.82)
            add_box(f"NavStrobe_{sx}", (0.08, 0.16, 0.08), loc=(sx * 3.14, -1.68, -0.10), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.005)
            build_turbine_nozzle(f"ThrusterOut_{sx}", (sx * 1.65, -2.18, 0.0), 0.32, 0.88, m_dark, m_trim, m_glow, ol)
            build_turbine_nozzle(f"ThrusterIn_{sx}", (sx * 0.64, -2.42, 0.02), 0.28, 0.84, m_dark, m_trim, m_glow, ol)

    elif tier == 9:
        # T9: MK-IX CELESTIAL TITAN — Majestic Orbital-Halo Ring-Cruiser Titan!
        body = [
            (-2.30, oct_section(0.84, 0.38, 0.28)),
            (-0.20, oct_section(1.08, 0.48, 0.34)),
            (1.35, oct_section(0.76, 0.34, 0.24)),
            (2.85, oct_section(0.32, 0.16, 0.12)),
            (3.45, oct_section(0.08, 0.06, 0.04)),
        ]
        add_lofted_hull("TitanHull", body, mat=m_hull, bevel=0.018, outline=ol)
        add_cockpit(0.95, w=0.36, l=0.82, z=0.42)
        # Massive Stabilized Golden-Violet Orbital Gravity Halo Ring!
        bpy.ops.mesh.primitive_torus_add(major_radius=2.68, minor_radius=0.16, major_segments=56, minor_segments=14, location=(0, -0.15, -0.06))
        h_out = bpy.context.active_object
        h_out.data.materials.append(m_trim)
        add_toon_outline(h_out, ol * 0.78)
        bpy.ops.mesh.primitive_torus_add(major_radius=2.42, minor_radius=0.08, major_segments=56, minor_segments=12, location=(0, -0.15, -0.02))
        bpy.context.active_object.data.materials.append(m_glow)
        # 4 Diagonal Ring Pylons (angled X-chevron, NOT a cross!)
        for ang in (38, 142, 218, 322):
            rad = math.radians(ang)
            add_box(f"HaloPylon_{ang}", (0.28, 1.55, 0.22), loc=(math.cos(rad) * 1.58, -0.15 + math.sin(rad) * 1.58, -0.04), rot=(0, 0, rad - math.radians(90)), mat=m_sec, bevel=0.018, outline=ol * 0.70)
            add_box(f"HaloNode_{ang}", (0.34, 0.34, 0.32), loc=(math.cos(rad) * 2.68, -0.15 + math.sin(rad) * 2.68, -0.02), mat=m_dark, bevel=0.02, outline=ol * 0.65)
        add_cylinder("TitanCore", 0.58, 0.28, 24, loc=(0, -0.42, 0.48), mat=m_glow, bevel=0.014)
        for sx in (-1, 1):
            build_turbine_nozzle(f"ThrusterOut_{sx}", (sx * 1.25, -2.28, 0.0), 0.28, 0.86, m_dark, m_trim, m_glow, ol)
            build_turbine_nozzle(f"ThrusterIn_{sx}", (sx * 0.52, -2.42, 0.02), 0.28, 0.86, m_dark, m_trim, m_glow, ol)

    else:
        # T10: MK-X SOVEREIGN ARK — Supreme Crowned Multi-Wing Galactic Flagship!
        body = [
            (-2.45, oct_section(1.02, 0.44, 0.32)),
            (-0.35, oct_section(1.24, 0.54, 0.36)),
            (1.15, oct_section(0.92, 0.40, 0.28)),
            (2.75, oct_section(0.42, 0.20, 0.14)),
            (3.62, oct_section(0.08, 0.06, 0.04)),
        ]
        add_lofted_hull("SovereignSpine", body, mat=m_hull, bevel=0.018, outline=ol)
        add_box("SovereignCrown", (0.86, 1.32, 0.36), loc=(0, -0.95, 0.58), mat=m_trim, bevel=0.024, outline=ol * 0.72)
        add_cylinder("SovereignCore", 0.62, 0.30, 28, loc=(0, -0.20, 0.54), mat=m_glow, bevel=0.015)
        add_cockpit(1.25, w=0.38, l=0.88, z=0.40)
        # Double Concentric Sovereign Halo Rings
        bpy.ops.mesh.primitive_torus_add(major_radius=2.92, minor_radius=0.12, major_segments=60, minor_segments=14, location=(0, -0.25, -0.18))
        h1 = bpy.context.active_object
        h1.data.materials.append(m_trim)
        add_toon_outline(h1, ol * 0.72)
        bpy.ops.mesh.primitive_torus_add(major_radius=2.66, minor_radius=0.065, major_segments=60, minor_segments=12, location=(0, -0.25, -0.12))
        bpy.context.active_object.data.materials.append(m_glow)
        for sx in (-1, 1):
            # Twin-Tier Swept Sovereign Capital Wings + Forward Imperial Lances!
            r1 = wing_chord(sx * 0.98, 1.10, -1.95, 0.00, 0.28)
            t1 = wing_chord(sx * 3.32, -0.55, -2.25, -0.14, 0.09)
            if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
            add_tapered_wing(f"SovWingLower_{sx}", r1, t1, mat=m_sec, bevel=0.012, outline=ol * 0.88)
            r2 = wing_chord(sx * 0.92, 0.52, -1.45, 0.22, 0.16)
            t2 = wing_chord(sx * 2.68, 0.72, -0.68, 0.10, 0.08)
            if sx < 0: r2, t2 = list(reversed(r2)), list(reversed(t2))
            add_tapered_wing(f"SovWingUpper_{sx}", r2, t2, mat=m_trim, bevel=0.010, outline=ol * 0.74)
            # Twin Forward Sovereign Golden Lances
            lance = [
                (0.25, oct_section(0.28, 0.22, 0.18)),
                (1.95, oct_section(0.22, 0.18, 0.14)),
                (3.25, oct_section(0.08, 0.07, 0.06)),
            ]
            add_lofted_hull(f"SovLance_{sx}", lance, loc=(sx * 1.18, 0, 0.04), mat=m_trim, bevel=0.012, outline=ol * 0.76)
            add_box(f"SovLanceGlow_{sx}", (0.06, 2.25, 0.06), loc=(sx * 1.18, 1.55, 0.26), mat=m_glow, bevel=0.006)
            add_box(f"NavStrobe_{sx}", (0.08, 0.18, 0.08), loc=(sx * 3.35, -1.42, -0.12), mat=m_port_nav if sx < 0 else m_stbd_nav, bevel=0.005)
            build_turbine_nozzle(f"ThrusterOut_{sx}", (sx * 1.88, -2.28, -0.02), 0.28, 0.86, m_dark, m_trim, m_glow, ol)
            build_turbine_nozzle(f"ThrusterMid_{sx}", (sx * 1.10, -2.44, 0.00), 0.30, 0.90, m_dark, m_trim, m_glow, ol)
            build_turbine_nozzle(f"ThrusterIn_{sx}", (sx * 0.44, -2.54, 0.02), 0.26, 0.86, m_dark, m_trim, m_glow, ol)

    for obj in list(bpy.context.scene.objects):
        if obj.type == 'MESH':
            obj.location = (obj.location.x * scale, obj.location.y * scale, obj.location.z * scale)
            obj.scale = (obj.scale.x * scale, obj.scale.y * scale, obj.scale.z * scale)

    add_hull_greebles(tier, scale, m_hull, m_sec, m_trim, m_dark, m_glow, m_port_nav, m_stbd_nav)
    render_to(os.path.join(OUT_DIR, f"hull_t{tier}.png"))


def build_escort_drone(name, dx, dy, z, level, m_steel, m_dark, m_gold, m_glow, ol):
    """Autonomous escort drone: lofted armored fuselage, sensor turret, swept winglets, twin drives."""
    X90 = (math.radians(90), 0, 0)
    body = [
        (-0.24, oct_section(0.075, 0.050, 0.040)),
        (-0.10, oct_section(0.110, 0.075, 0.055)),
        (0.10, oct_section(0.095, 0.065, 0.050)),
        (0.26, oct_section(0.040, 0.030, 0.025)),
    ]
    add_lofted_hull(f"{name}_Body", body, loc=(dx, dy, z), mat=m_steel, bevel=0.006, outline=ol * 0.55)
    add_box(f"{name}_Spine", (0.05, 0.30, 0.03), loc=(dx, dy - 0.02, z + 0.075), mat=m_gold, bevel=0.004)
    # Forward sensor turret with glowing optic lens
    add_cylinder(f"{name}_SensorRing", 0.055, 0.05, 14, loc=(dx, dy + 0.16, z + 0.035), mat=m_dark, bevel=0.004)
    add_cylinder(f"{name}_Lens", 0.034, 0.03, 14, loc=(dx, dy + 0.20, z + 0.04), rot=X90, mat=m_glow, bevel=0.002)
    for sx in (-1, 1):
        r1 = wing_chord(sx * 0.07, 0.04, -0.16, 0.0, 0.035)
        t1 = wing_chord(sx * (0.28 + level * 0.02), -0.10, -0.22, -0.02, 0.018)
        if sx < 0: r1, t1 = list(reversed(r1)), list(reversed(t1))
        add_tapered_wing(f"{name}_Wing_{sx}", r1, t1, loc=(dx, dy, z), mat=m_dark, bevel=0.003, outline=ol * 0.45)
        wx = dx + sx * (0.28 + level * 0.02)
        add_cylinder(f"{name}_TipPod_{sx}", 0.026, 0.16, 10, loc=(wx, dy - 0.15, z - 0.02), rot=X90, mat=m_gold, bevel=0.003)
        add_box(f"{name}_TipLight_{sx}", (0.02, 0.03, 0.02), loc=(wx, dy - 0.06, z - 0.02), mat=m_glow, bevel=0.0)
        # Twin rear drives with glowing exhaust cores
        add_cylinder(f"{name}_Drive_{sx}", 0.042, 0.14, 12, loc=(dx + sx * 0.06, dy - 0.27, z), rot=X90, mat=m_dark, bevel=0.004)
        add_cylinder(f"{name}_Exhaust_{sx}", 0.028, 0.02, 12, loc=(dx + sx * 0.06, dy - 0.345, z), rot=X90, mat=m_glow, bevel=0.0)
    # Ventral micro-cannon and dorsal datalink mast
    add_cylinder(f"{name}_Gun", 0.014, 0.22 + level * 0.03, 8, loc=(dx, dy + 0.14, z - 0.05), rot=X90, mat=m_steel, bevel=0.0)
    add_cylinder(f"{name}_Mast", 0.008, 0.10, 6, loc=(dx, dy - 0.12, z + 0.12), mat=m_steel, bevel=0.0)
    add_box(f"{name}_MastTip", (0.02, 0.02, 0.02), loc=(dx, dy - 0.12, z + 0.175), mat=m_glow, bevel=0.0)
    if level >= 3:
        # Elite drones carry a twin micro-missile rack
        for sx in (-1, 1):
            add_box(f"{name}_Rack_{sx}", (0.05, 0.14, 0.035), loc=(dx + sx * 0.16, dy - 0.02, z + 0.02), mat=m_gold, bevel=0.004)


def build_modular_attachment(family: str, level: int):
    ship_scene()
    ol = 0.038
    tier_glow = {1: (0.20, 0.88, 1.00), 2: (0.20, 0.96, 0.62), 3: (1.00, 0.80, 0.22)}[level]
    m_steel = make_cel_material("ModSteel", srgb_lin(0.52, 0.60, 0.72), shadow_mult=0.44, highlight_boost=1.34)
    m_dark = make_cel_material("ModDark", srgb_lin(0.17, 0.21, 0.29), shadow_mult=0.45, highlight_boost=1.22)
    m_gold = make_cel_material("ModAccent", srgb_lin(0.96, 0.76, 0.24) if level == 3 else srgb_lin(0.28, 0.44, 0.62), shadow_mult=0.45, highlight_boost=1.32)
    m_glow = make_pbr_material("ModGlow", (*srgb_lin(*tier_glow), 1.0), metallic=0.08, roughness=0.14, emission=(*srgb_lin(*tier_glow), 1.0), emission_strength=4.2)

    if family == "turret":
        for sx in (-1, 1):
            bx = sx * (0.98 + level * 0.08)
            by = 0.08
            add_cylinder(f"TurretRing_{sx}", radius=0.20 + level * 0.03, depth=0.14, vertices=12, loc=(bx, by, 0.26), mat=m_dark, bevel=0.015, outline=ol * 0.8)
            add_box(f"TurretHousing_{sx}", (0.28 + level * 0.04, 0.46 + level * 0.06, 0.16), loc=(bx, by + 0.08, 0.34), mat=m_gold, bevel=0.02, outline=ol * 0.8)
            barrels = [-0.065, 0.065] if level < 3 else [-0.10, 0.0, 0.10]
            for bi, boff in enumerate(barrels):
                add_cylinder(f"Barrel_{sx}_{bi}", radius=0.034 + level * 0.006, depth=0.78 + level * 0.18, vertices=10, loc=(bx + boff, by + 0.54 + level * 0.08, 0.35), rot=(math.radians(90), 0, 0), mat=m_steel, bevel=0.006, outline=ol * 0.6)
                add_cylinder(f"Muzzle_{sx}_{bi}", radius=0.028, depth=0.14, vertices=10, loc=(bx + boff, by + 0.92 + level * 0.16, 0.35), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.004)

    elif family == "missile":
        for sx in (-1, 1):
            px = sx * (1.36 + level * 0.14)
            add_box(f"Pod_{sx}", (0.34 + level * 0.05, 0.88 + level * 0.12, 0.22), loc=(px, -0.26, 0.18), mat=m_gold, bevel=0.022, outline=ol * 0.85)
            for r in range(level + 1):
                add_cone(f"Tip_{sx}_{r}", radius1=0.052, radius2=0.01, depth=0.22, vertices=8, loc=(px + sx * (-0.07 + r * 0.055), 0.26 + level * 0.06, 0.22), rot=(math.radians(-90), 0, 0), mat=m_glow, bevel=0.004)

    elif family == "shield":
        # 4 Sleek Hull-Mounted Armored Hex-Deflector Projector Pylons (ZERO ugly floating hula-hoop rings!)
        pylon_locs = [
            (-0.96, 0.72, 0.24, 18),
            (0.96, 0.72, 0.24, -18),
            (-1.08, -0.78, 0.24, -18),
            (1.08, -0.78, 0.24, 18),
        ]
        for idx, (px, py, pz, yaw) in enumerate(pylon_locs):
            scale_m = 1.0 + (level - 1) * 0.16
            add_box(f"ShieldBase_{idx}", (0.22 * scale_m, 0.42 * scale_m, 0.16 * scale_m), loc=(px, py, pz), rot=(0, 0, math.radians(yaw)), mat=m_dark, bevel=0.018, outline=ol * 0.75)
            add_box(f"ShieldFin_{idx}", (0.28 * scale_m, 0.24 * scale_m, 0.10 * scale_m), loc=(px, py, pz + 0.11 * scale_m), rot=(0, 0, math.radians(yaw)), mat=m_gold, bevel=0.014, outline=ol * 0.65)
            add_cylinder(f"ShieldNode_{idx}", radius=0.095 * scale_m, depth=0.14 * scale_m, vertices=6, loc=(px, py, pz + 0.16 * scale_m), mat=m_glow, bevel=0.010)
        if level >= 2:
            # Central Dorsal Aegis Field Generator Core
            add_cylinder("AegisHubBase", radius=0.22 + level * 0.03, depth=0.12, vertices=6, loc=(0, 0.12, 0.46), mat=m_gold, bevel=0.015, outline=ol * 0.70)
            add_cylinder("AegisHubCore", radius=0.13 + level * 0.02, depth=0.16, vertices=6, loc=(0, 0.12, 0.50), mat=m_glow, bevel=0.010)

    elif family == "mining":
        for sx in (-1, 1):
            add_box(f"DrillArm_{sx}", (0.14, 0.94 + level * 0.16, 0.16), loc=(sx * (0.42 + level * 0.06), 1.48 + level * 0.10, 0.16), rot=(0, 0, sx * math.radians(10)), mat=m_gold, bevel=0.018, outline=ol * 0.8)
            add_cone(f"LaserTip_{sx}", radius1=0.09 + level * 0.018, radius2=0.018, depth=0.34, vertices=8, loc=(sx * (0.33 + level * 0.05), 2.02 + level * 0.18, 0.18), rot=(math.radians(-90), 0, 0), mat=m_glow, bevel=0.006)

    elif family == "armor":
        for sx in (-1, 1):
            add_box(f"FlankPlate_{sx}", (0.26 + level * 0.04, 1.50 + level * 0.18, 0.20), loc=(sx * (1.10 + level * 0.10), -0.22, 0.18), rot=(0, 0, sx * math.radians(-12)), mat=m_steel, bevel=0.025, outline=ol * 0.85)
            add_box(f"PlateTrim_{sx}", (0.06, 1.20 + level * 0.16, 0.06), loc=(sx * (1.10 + level * 0.10), -0.22, 0.31), rot=(0, 0, sx * math.radians(-12)), mat=m_glow, bevel=0.006)

    elif family == "engine":
        for sx in (-1, 1):
            ex = sx * (0.82 + level * 0.12)
            build_turbine_nozzle(f"BoostEng_{sx}", (ex, -1.68 - level * 0.08, 0.04), 0.20 + level * 0.03, 0.92 + level * 0.14, m_dark, m_steel, m_glow, ol)
            add_cone(f"Plume_{sx}", radius1=0.14 + level * 0.03, radius2=0.01, depth=0.68 + level * 0.22, vertices=12, loc=(ex, -2.38 - level * 0.20, 0.04), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.004)

    elif family == "radar":
        add_cylinder("RadarBase", radius=0.20 + level * 0.04, depth=0.14, vertices=16, loc=(0, -0.78, 0.54), mat=m_gold, bevel=0.018, outline=ol * 0.75)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.30 + level * 0.07, minor_radius=0.022, major_segments=32, minor_segments=8, location=(0, -0.78, 0.62))
        bpy.context.active_object.name = "RadarRing"
        bpy.context.active_object.data.materials.append(m_glow)

    elif family == "drone":
        offsets = [(-2.25, 0.35), (2.25, 0.35)]
        if level >= 2:
            offsets += [(-2.55, -0.85), (2.55, -0.85)]
        if level >= 3:
            offsets += [(-1.75, 1.48), (1.75, 1.48)]
        for i, (dx, dy) in enumerate(offsets):
            build_escort_drone(f"Drone_{i}", dx, dy, 0.28, level, m_steel, m_dark, m_gold, m_glow, ol)

    elif family == "lance":
        # NEW! Axial Plasma Lance Spine (long dorsal forward accelerator cannon!)
        add_box("LanceMount", (0.24 + level * 0.04, 1.45 + level * 0.22, 0.18), loc=(0, 1.18 + level * 0.12, 0.44), mat=m_dark, bevel=0.02, outline=ol * 0.8)
        add_cylinder("LanceBarrel", radius=0.08 + level * 0.015, depth=1.65 + level * 0.25, vertices=12, loc=(0, 1.92 + level * 0.18, 0.46), rot=(math.radians(90), 0, 0), mat=m_steel, bevel=0.01, outline=ol * 0.7)
        for ci in range(level + 2):
            add_cylinder(f"LanceCoil_{ci}", radius=0.12 + level * 0.015, depth=0.08, vertices=12, loc=(0, 1.38 + ci * 0.34, 0.46), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.006)

    elif family == "capacitor":
        # NEW! Twin Flank Overdrive Flux Capacitor Drums!
        for sx in (-1, 1):
            cx = sx * (0.76 + level * 0.06)
            add_cylinder(f"CapDrum_{sx}", radius=0.15 + level * 0.02, depth=0.92 + level * 0.14, vertices=12, loc=(cx, -0.78, 0.36), rot=(math.radians(90), 0, 0), mat=m_dark, bevel=0.015, outline=ol * 0.75)
            for ri in (-0.28, 0.0, 0.28):
                add_cylinder(f"CapRing_{sx}_{ri}", radius=0.18 + level * 0.02, depth=0.08, vertices=12, loc=(cx, -0.78 + ri, 0.36), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.006)

    elif family == "cargo_pod":
        # NEW! Twin Armored Sub-Space Cargo Freight Pods on Outer Wings!
        for sx in (-1, 1):
            px = sx * (1.68 + level * 0.10)
            add_box(f"CargoBox_{sx}", (0.38 + level * 0.05, 0.96 + level * 0.14, 0.26), loc=(px, -0.58, 0.06), mat=m_gold, bevel=0.025, outline=ol * 0.8)
            add_box(f"CargoLock_{sx}", (0.42 + level * 0.05, 0.14, 0.28), loc=(px, -0.58, 0.08), mat=m_glow, bevel=0.008)

    elif family == "point_def":
        # NEW! Forward Shoulder Twin CIWS Rotary Point-Defense Turrets!
        for sx in (-1, 1):
            px = sx * (0.64 + level * 0.05)
            add_cylinder(f"PDefDome_{sx}", radius=0.14 + level * 0.02, depth=0.14, vertices=10, loc=(px, 1.05, 0.30), mat=m_gold, bevel=0.015, outline=ol * 0.75)
            for bi in (-0.04, 0.04):
                add_cylinder(f"PDefBar_{sx}_{bi}", radius=0.024, depth=0.48 + level * 0.08, vertices=8, loc=(px + bi, 1.32, 0.32), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.004)

    elif family == "reactor":
        # NEW! Dorsal Auxiliary Fusion Torus Ring Core!
        bpy.ops.mesh.primitive_torus_add(major_radius=0.38 + level * 0.06, minor_radius=0.09 + level * 0.015, major_segments=24, minor_segments=12, location=(0, -0.32, 0.56))
        tor = bpy.context.active_object
        tor.data.materials.append(m_dark)
        add_toon_outline(tor, ol * 0.7)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.38 + level * 0.06, minor_radius=0.045, major_segments=24, minor_segments=10, location=(0, -0.32, 0.62))
        bpy.context.active_object.data.materials.append(m_glow)

    elif family == "cloaking":
        # NEW! Phase-ECM Angular Stealth Baffles & Harmonic Nodes!
        for sx in (-1, 1):
            add_box(f"CloakFin_{sx}", (0.14, 1.24 + level * 0.16, 0.14), loc=(sx * (1.28 + level * 0.08), 0.35, 0.24), rot=(0, 0, sx * math.radians(24)), mat=m_dark, bevel=0.018, outline=ol * 0.8)
            add_box(f"CloakStrip_{sx}", (0.05, 0.96 + level * 0.12, 0.06), loc=(sx * (1.28 + level * 0.08), 0.35, 0.33), rot=(0, 0, sx * math.radians(24)), mat=m_glow, bevel=0.006)

    add_module_detail(family, level, m_steel, m_dark, m_gold, m_glow)
    render_to(os.path.join(OUT_DIR, f"mod_{family}_{level}.png"))


def bake_all_ships():
    """Ship sprites are now rendered from the texture-baked models by ship_pipeline (one pass makes PNG + GLB)."""
    import ship_pipeline

    ship_pipeline.export_all()


if __name__ == "__main__":
    bake_all_ships()
