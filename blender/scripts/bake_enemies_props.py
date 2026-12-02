"""
NEXT-GEN SCULPTED 3D ENEMY WARSHIPS, MULTI-PART SECTOR BOSSES & CONTEXTUAL SKILL PROPS (768x768) in Blender 5.3!
Uses true 3D multi-station lofted hulls, airfoil-tapered swept blade wings, armored bridges, turbine thrusters,
and 3D dark ink outlines so every enemy warship, Sector Boss, and orbital prop looks unmistakably AAA sci-fi!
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
    make_pbr_material,
    add_box,
    add_cylinder,
    add_cone,
    add_prism_polygon,
    add_lofted_hull,
    add_tapered_wing,
    add_toon_outline,
    render_to,
)

ENEMY_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "enemies"))
PROP_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "props"))


def srgb_lin(r, g, b):
    return (r ** 2.2, g ** 2.2, b ** 2.2)


def oct_sec(hw, h_top, h_bot, chine_z=0.0, top_ratio=0.58, bot_ratio=0.54):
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


def wing_loop(x, y_lead, y_trail, z_mid, thick):
    """Airfoil chord loop facing -Y (enemy forward direction)."""
    ym1 = y_lead + (y_trail - y_lead) * 0.28
    ym2 = y_lead + (y_trail - y_lead) * 0.72
    return [
        (x, y_lead, z_mid),
        (x, ym1, z_mid + thick * 0.52),
        (x, ym2, z_mid + thick * 0.36),
        (x, y_trail, z_mid),
        (x, ym2, z_mid - thick * 0.34),
        (x, ym1, z_mid - thick * 0.44),
    ]


def bake_enemy(filename, primary_rgb, accent_rgb, glow_rgb, style="drone", scale=1.0):
    scene = reset_scene(res_x=1024, res_y=1024, ortho_scale=7.6, cam_pos=(0, 0.52, 11.0), cam_rot=(math.radians(-4.2), 0, 0))
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 48
    ol = 0.048

    m_body = make_cel_material("EBody", srgb_lin(*primary_rgb), shadow_mult=0.40, highlight_boost=1.36)
    m_trim = make_cel_material("ETrim", srgb_lin(*accent_rgb), shadow_mult=0.44, highlight_boost=1.34)
    m_dark = make_cel_material("EDark", srgb_lin(0.14, 0.16, 0.22), shadow_mult=0.42, highlight_boost=1.22)
    m_glow = make_pbr_material("EGlow", (*srgb_lin(*glow_rgb), 1.0), metallic=0.08, roughness=0.14, emission=(*srgb_lin(*glow_rgb), 1.0), emission_strength=4.4)

    # All enemies face DOWNWARD (-Y) toward the player's flagship!
    if style == "drone":
        # Sleek Armored Hunter-Killer Combat UAV: triangular lofted chassis + articulated forward mandible blasters + sensor slit
        hull_sec = [
            (-1.25, oct_sec(0.18, 0.12, 0.10)),
            (-0.65, oct_sec(0.72, 0.28, 0.22)),
            (0.25, oct_sec(1.02, 0.34, 0.26)),
            (1.10, oct_sec(0.78, 0.28, 0.22)),
            (1.55, oct_sec(0.32, 0.16, 0.14)),
        ]
        add_lofted_hull("DroneHull", hull_sec, mat=m_body, bevel=0.02, outline=ol)
        # Armored cowl & recessed glowing optic eye
        add_box("OpticHousing", (0.86, 0.58, 0.26), loc=(0, -0.35, 0.28), mat=m_dark, bevel=0.025, outline=ol * 0.75)
        add_box("OpticVisor", (0.68, 0.20, 0.14), loc=(0, -0.58, 0.34), mat=m_glow, bevel=0.015)
        add_cylinder("ReactorCap", radius=0.42, depth=0.22, vertices=8, loc=(0, 0.52, 0.32), mat=m_trim, bevel=0.02, outline=ol * 0.75)
        add_cylinder("ReactorEye", radius=0.24, depth=0.26, vertices=16, loc=(0, 0.52, 0.36), mat=m_glow, bevel=0.01)
        for sx in (-1, 1):
            # Forward-swept armored pincer wings + nose cannons
            wr = wing_loop(sx * 0.76, -0.35, 0.92, 0.04, 0.22)
            wt = wing_loop(sx * 1.88, -1.35, -0.05, -0.06, 0.09)
            if sx < 0:
                wr = list(reversed(wr))
                wt = list(reversed(wt))
            add_tapered_wing(f"PincerWing_{sx}", wr, wt, mat=m_trim, bevel=0.012, outline=ol * 0.85)
            add_cylinder(f"Blaster_{sx}", 0.09, 0.92, 10, loc=(sx * 1.48, -1.28, -0.02), rot=(math.radians(90), 0, 0), mat=m_dark, bevel=0.01, outline=ol * 0.65)
            add_cylinder(f"Tip_{sx}", 0.065, 0.22, 10, loc=(sx * 1.48, -1.78, -0.02), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.006)
        # Rear twin ion thrusters
        for sx in (-0.42, 0.42):
            add_cone(f"Eng_{sx}", 0.22, 0.16, 0.52, 12, loc=(sx, 1.52, 0.02), rot=(math.radians(-90), 0, 0), mat=m_dark, bevel=0.01, outline=ol * 0.7)
            add_cylinder(f"EngGlow_{sx}", 0.13, 0.16, 12, loc=(sx, 1.76, 0.02), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.008)

    elif style == "interceptor":
        # Aggressive Forward-Swept Crimson Pirate Starfighter (needle lofted fuselage + split scythe wings + cockpit canopy)
        hull_sec = [
            (-2.55, oct_sec(0.05, 0.04, 0.04)),
            (-1.95, oct_sec(0.26, 0.16, 0.14)),
            (-0.95, oct_sec(0.54, 0.28, 0.22)),
            (0.15, oct_sec(0.68, 0.34, 0.25)),
            (1.15, oct_sec(0.58, 0.28, 0.22)),
            (1.78, oct_sec(0.32, 0.18, 0.15)),
        ]
        add_lofted_hull("IntHull", hull_sec, mat=m_body, bevel=0.018, outline=ol)
        # Sculpted dorsal spine & glowing fighter canopy
        sp_sec = [
            (-1.45, oct_sec(0.16, 0.10, 0.02)),
            (-0.40, oct_sec(0.34, 0.24, 0.04)),
            (0.65, oct_sec(0.30, 0.20, 0.03)),
            (1.42, oct_sec(0.18, 0.12, 0.02)),
        ]
        add_lofted_hull("IntSpine", sp_sec, loc=(0, 0, 0.26), mat=m_trim, bevel=0.012, outline=ol * 0.75)
        add_box("IntCanopyFrame", (0.34, 0.88, 0.22), loc=(0, -0.58, 0.36), mat=m_dark, bevel=0.025, outline=ol * 0.7)
        add_box("IntCanopyGlow", (0.24, 0.66, 0.16), loc=(0, -0.62, 0.43), mat=m_glow, bevel=0.02)

        for sx in (-1, 1):
            # Predatory forward-swept scythe wing blades!
            wr = wing_loop(sx * 0.56, -0.45, 1.15, 0.0, 0.22)
            wm = wing_loop(sx * 1.48, -0.82, 0.55, 0.04, 0.14)
            wt = wing_loop(sx * 2.38, -1.72, -0.78, -0.06, 0.07)
            if sx < 0:
                wr, wm, wt = list(reversed(wr)), list(reversed(wm)), list(reversed(wt))
            add_tapered_wing(f"ScytheIn_{sx}", wr, wm, mat=m_body, bevel=0.012, outline=ol * 0.88)
            add_tapered_wing(f"ScytheOut_{sx}", wm, wt, mat=m_trim, bevel=0.010, outline=ol * 0.85)
            # Wing-root autocannon pods
            add_cylinder(f"Cannon_{sx}", 0.09, 1.25, 10, loc=(sx * 0.92, -1.25, 0.12), rot=(math.radians(90), 0, 0), mat=m_dark, bevel=0.01, outline=ol * 0.65)
            add_cylinder(f"Muz_{sx}", 0.06, 0.22, 10, loc=(sx * 0.92, -1.92, 0.12), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.005)
            # Glowing intake trim strip
            add_box(f"WingStrip_{sx}", (0.07, 1.25, 0.06), loc=(sx * 1.48, -0.25, 0.14), rot=(0, 0, sx * math.radians(-26)), mat=m_glow, bevel=0.006)
            # Rear engines
            add_cone(f"Eng_{sx}", 0.22, 0.16, 0.62, 14, loc=(sx * 0.42, 1.82, 0.02), rot=(math.radians(-90), 0, 0), mat=m_dark, bevel=0.012, outline=ol * 0.7)
            add_cylinder(f"EngG_{sx}", 0.14, 0.18, 14, loc=(sx * 0.42, 2.12, 0.02), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.008)

    elif style == "corvette":
        # Sleek Twin-Boom Raider Corvette (long faceted arrowhead hull + twin flanking lance booms + swept wings)
        hull_sec = [
            (-2.45, oct_sec(0.12, 0.08, 0.08)),
            (-1.50, oct_sec(0.56, 0.26, 0.20)),
            (-0.20, oct_sec(0.84, 0.36, 0.26)),
            (1.10, oct_sec(0.76, 0.32, 0.24)),
            (1.85, oct_sec(0.42, 0.20, 0.16)),
        ]
        add_lofted_hull("CorvHull", hull_sec, mat=m_body, bevel=0.02, outline=ol)
        add_box("CorvBridge", (0.58, 1.15, 0.28), loc=(0, 0.18, 0.36), mat=m_dark, bevel=0.025, outline=ol * 0.78)
        add_box("CorvVisor", (0.44, 0.22, 0.14), loc=(0, -0.34, 0.44), mat=m_glow, bevel=0.015)
        for sx in (-1, 1):
            # Flanking twin lance booms
            boom_sec = [
                (-2.22, oct_sec(0.06, 0.06, 0.05)),
                (-1.25, oct_sec(0.24, 0.22, 0.18)),
                (0.45, oct_sec(0.30, 0.26, 0.20)),
                (1.55, oct_sec(0.22, 0.18, 0.16)),
            ]
            add_lofted_hull(f"Boom_{sx}", boom_sec, loc=(sx * 1.32, 0, 0.04), mat=m_trim, bevel=0.015, outline=ol * 0.85)
            add_box(f"BoomGlow_{sx}", (0.07, 1.52, 0.06), loc=(sx * 1.32, -0.22, 0.28), mat=m_glow, bevel=0.008)
            # Swept connector wing + outer fin
            wr = wing_loop(sx * 0.68, -0.52, 1.18, 0.0, 0.22)
            wt = wing_loop(sx * 2.28, 0.18, 1.48, -0.06, 0.09)
            if sx < 0:
                wr, wt = list(reversed(wr)), list(reversed(wt))
            add_tapered_wing(f"CorvWing_{sx}", wr, wt, mat=m_body, bevel=0.012, outline=ol * 0.82)
            add_cone(f"Eng_{sx}", 0.24, 0.17, 0.65, 14, loc=(sx * 1.32, 1.66, 0.04), rot=(math.radians(-90), 0, 0), mat=m_dark, bevel=0.012, outline=ol * 0.7)
            add_cylinder(f"EngG_{sx}", 0.15, 0.18, 14, loc=(sx * 1.32, 1.98, 0.04), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.008)

    elif style == "gunship":
        # Heavy Armored Twin-Hull Siege Gunship / Destroyer (catamaran prows + raised armored citadel + quad siege cannons)
        core_sec = [
            (-1.42, oct_sec(0.68, 0.34, 0.28)),
            (-0.20, oct_sec(1.06, 0.44, 0.34)),
            (1.18, oct_sec(1.02, 0.42, 0.32)),
            (1.92, oct_sec(0.68, 0.30, 0.24)),
        ]
        add_lofted_hull("GunCore", core_sec, mat=m_body, bevel=0.025, outline=ol)
        add_box("GunBridge", (0.92, 1.24, 0.36), loc=(0, 0.48, 0.46), mat=m_trim, bevel=0.03, outline=ol * 0.80)
        add_box("BridgeSlit", (0.68, 0.18, 0.14), loc=(0, -0.10, 0.56), mat=m_glow, bevel=0.012)
        for sx in (-1, 1):
            out_sec = [
                (-2.05, oct_sec(0.20, 0.18, 0.14)),
                (-1.15, oct_sec(0.46, 0.32, 0.24)),
                (0.75, oct_sec(0.50, 0.34, 0.26)),
                (1.75, oct_sec(0.36, 0.24, 0.20)),
            ]
            add_lofted_hull(f"OutHull_{sx}", out_sec, loc=(sx * 1.48, 0, 0.04), mat=m_trim, bevel=0.02, outline=ol * 0.90)
            # Armored bridge strut connecting hulls
            add_box(f"Strut_{sx}", (0.85, 1.35, 0.30), loc=(sx * 0.92, 0.25, 0.02), mat=m_dark, bevel=0.02)
            # Swept flank stabilizers
            wr = wing_loop(sx * 1.82, -0.25, 1.35, 0.02, 0.22)
            wt = wing_loop(sx * 2.52, 0.42, 1.56, -0.08, 0.09)
            if sx < 0:
                wr, wt = list(reversed(wr)), list(reversed(wt))
            add_tapered_wing(f"GunWing_{sx}", wr, wt, mat=m_body, bevel=0.012, outline=ol * 0.80)
            # Twin forward siege cannons per outrigger
            for bo in (-0.14, 0.14):
                add_cylinder(f"Cannon_{sx}_{bo}", 0.085, 1.15, 10, loc=(sx * 1.48 + bo, -1.85, 0.12), rot=(math.radians(90), 0, 0), mat=m_dark, bevel=0.01, outline=ol * 0.65)
                add_cylinder(f"Muz_{sx}_{bo}", 0.065, 0.22, 10, loc=(sx * 1.48 + bo, -2.42, 0.12), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.006)
            add_cone(f"Eng_{sx}", 0.28, 0.20, 0.68, 14, loc=(sx * 1.48, 1.88, 0.04), rot=(math.radians(-90), 0, 0), mat=m_dark, bevel=0.012, outline=ol * 0.72)
            add_cylinder(f"EngG_{sx}", 0.18, 0.20, 14, loc=(sx * 1.48, 2.22, 0.04), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.008)

    elif style == "sentinel":
        # Automated Orbital War-Sentinel: faceted octagonal outer ring + 4 swept blade pylons + inner reactor sphere
        bpy.ops.mesh.primitive_torus_add(major_radius=1.72, minor_radius=0.26, major_segments=8, minor_segments=12, location=(0, 0, 0))
        t1 = bpy.context.active_object
        t1.data.materials.append(m_body)
        add_toon_outline(t1, ol)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.24, minor_radius=0.09, major_segments=32, minor_segments=12, location=(0, 0, 0.16))
        bpy.context.active_object.data.materials.append(m_glow)
        add_cylinder("CoreShell", radius=0.72, depth=0.64, vertices=12, loc=(0, 0, 0.10), mat=m_dark, bevel=0.04, outline=ol * 0.85)
        add_cylinder("CoreLens", radius=0.42, depth=0.72, vertices=20, loc=(0, 0, 0.16), mat=m_glow, bevel=0.02)
        for deg in (45, 135, 225, 315):
            rad = math.radians(deg)
            add_cone(f"Pylon_{deg}", 0.34, 0.05, 1.18, 6, loc=(math.cos(rad) * 2.15, math.sin(rad) * 2.15, 0.08), rot=(0, 0, rad - math.radians(90)), mat=m_trim, bevel=0.02, outline=ol * 0.8)

    elif style == "boss_colossus":
        # Monumental Multi-Part Dreadnought Boss: lofted capital armored fuselage + sweeping battle wings + twin siege-prow lances + dorsal citadel!
        hull_sec = [
            (-2.35, oct_sec(0.28, 0.20, 0.16)),
            (-1.25, oct_sec(1.18, 0.48, 0.36)),
            (0.25, oct_sec(1.52, 0.58, 0.42)),
            (1.65, oct_sec(1.26, 0.48, 0.36)),
            (2.45, oct_sec(0.72, 0.30, 0.24)),
        ]
        add_lofted_hull("BossHull", hull_sec, mat=m_body, bevel=0.03, outline=ol)
        # Raised Faceted Armored Command Citadel & Exposed Core Reactor
        cit_sec = [
            (0.08, oct_sec(0.44, 0.26, 0.06)),
            (0.58, oct_sec(0.68, 0.38, 0.08)),
            (1.38, oct_sec(0.58, 0.34, 0.08)),
            (1.82, oct_sec(0.32, 0.20, 0.05)),
        ]
        add_lofted_hull("CitadelTower", cit_sec, loc=(0, 0, 0.44), mat=m_dark, bevel=0.02, outline=ol * 0.80)
        add_box("CitadelVisor", (0.72, 0.18, 0.14), loc=(0, 0.16, 0.68), mat=m_glow, bevel=0.015)
        add_cylinder("ReactorRing", radius=0.66, depth=0.34, vertices=12, loc=(0, -0.78, 0.46), mat=m_trim, bevel=0.025, outline=ol * 0.8)
        add_cylinder("ReactorHeart", radius=0.44, depth=0.40, vertices=20, loc=(0, -0.78, 0.50), mat=m_glow, bevel=0.015)

        for sx in (-1, 1):
            # Massive Twin Forward Siege Prows / Mandibles
            prow_sec = [
                (-2.85, oct_sec(0.10, 0.10, 0.08)),
                (-1.85, oct_sec(0.42, 0.30, 0.24)),
                (0.35, oct_sec(0.56, 0.38, 0.28)),
                (1.75, oct_sec(0.44, 0.30, 0.24)),
            ]
            add_lofted_hull(f"SiegeProw_{sx}", prow_sec, loc=(sx * 1.65, 0, 0.08), mat=m_trim, bevel=0.02, outline=ol * 0.90)
            add_box(f"ProwGlow_{sx}", (0.10, 2.25, 0.10), loc=(sx * 1.65, -0.45, 0.40), mat=m_glow, bevel=0.01)
            # Swept Heavy Dreadnought Battle-Wings
            wr = wing_loop(sx * 1.85, -0.45, 1.55, 0.04, 0.30)
            wt = wing_loop(sx * 2.95, 0.48, 1.88, -0.10, 0.12)
            if sx < 0:
                wr, wt = list(reversed(wr)), list(reversed(wt))
            add_tapered_wing(f"BossWing_{sx}", wr, wt, mat=m_body, bevel=0.015, outline=ol * 0.85)
            # Rear heavy thruster pods
            add_cone(f"BossEng_{sx}", 0.36, 0.26, 0.78, 16, loc=(sx * 1.25, 2.25, 0.06), rot=(math.radians(-90), 0, 0), mat=m_dark, bevel=0.015, outline=ol * 0.75)
            add_cylinder(f"BossEngG_{sx}", 0.24, 0.22, 16, loc=(sx * 1.25, 2.64, 0.06), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.01)

    elif style == "boss_sovereign":
        # Endgame Horizon Sovereign Dreadnought-Fortress: sculpted capital warship framed by twin concentric glowing rings & 8 radial lance spires!
        hull_sec = [
            (-2.65, oct_sec(0.18, 0.14, 0.12)),
            (-1.25, oct_sec(1.05, 0.42, 0.32)),
            (0.25, oct_sec(1.22, 0.48, 0.36)),
            (1.85, oct_sec(0.88, 0.36, 0.28)),
            (2.55, oct_sec(0.38, 0.20, 0.16)),
        ]
        add_lofted_hull("SovHull", hull_sec, mat=m_body, bevel=0.025, outline=ol)
        for r, mr, mat in [(2.48, 0.20, m_dark), (2.06, 0.09, m_glow), (1.58, 0.16, m_trim)]:
            bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=mr, major_segments=16, minor_segments=12, location=(0, 0, -0.06))
            obj = bpy.context.active_object
            obj.data.materials.append(mat)
            if mat != m_glow:
                add_toon_outline(obj, ol * 0.80)
        for deg in range(0, 360, 45):
            rad = math.radians(deg)
            add_cone(f"Spire_{deg}", radius1=0.26, radius2=0.03, depth=1.35, vertices=6, loc=(math.cos(rad) * 2.58, math.sin(rad) * 2.58, 0.06), rot=(0, 0, rad - math.radians(90)), mat=m_trim, bevel=0.02, outline=ol * 0.80)
        add_cylinder("CoreHousing", radius=0.88, depth=0.72, vertices=12, loc=(0, 0, 0.16), mat=m_dark, bevel=0.04, outline=ol * 0.82)
        add_cylinder("CoreSingularity", radius=0.60, depth=0.82, vertices=24, loc=(0, 0, 0.22), mat=m_glow, bevel=0.025)

    elif style == "boss_carrier":
        # Massive Twin-Flight-Deck Supercarrier Boss with flanking launch bays, raised dorsal command spine & quad turrets!
        core_sec = [
            (-2.55, oct_sec(0.45, 0.24, 0.18)),
            (-1.20, oct_sec(1.15, 0.44, 0.34)),
            (0.95, oct_sec(1.22, 0.46, 0.36)),
            (2.45, oct_sec(0.86, 0.34, 0.26)),
        ]
        add_lofted_hull("CarHull", core_sec, mat=m_body, bevel=0.025, outline=ol)
        add_box("CarBridge", (0.78, 1.45, 0.44), loc=(0, 0.92, 0.54), mat=m_dark, bevel=0.03, outline=ol * 0.8)
        add_box("CarVisor", (0.58, 0.16, 0.14), loc=(0, 0.22, 0.66), mat=m_glow, bevel=0.012)
        for sx in (-1, 1):
            # Twin Armored Flight Decks flanking the central hull
            deck_sec = [
                (-2.45, oct_sec(0.28, 0.20, 0.16)),
                (-1.65, oct_sec(0.58, 0.30, 0.24)),
                (1.55, oct_sec(0.60, 0.32, 0.24)),
                (2.35, oct_sec(0.36, 0.22, 0.18)),
            ]
            add_lofted_hull(f"FlightDeck_{sx}", deck_sec, loc=(sx * 1.85, 0, 0.06), mat=m_trim, bevel=0.02, outline=ol * 0.86)
            add_box(f"Runway_{sx}", (0.14, 3.45, 0.08), loc=(sx * 1.85, -0.05, 0.38), mat=m_glow, bevel=0.01)
            add_box(f"BridgeWing_{sx}", (1.15, 1.48, 0.28), loc=(sx * 1.05, 0.15, 0.02), mat=m_dark, bevel=0.02)
            for ty in (-0.95, 0.65):
                add_cylinder(f"DeckTur_{sx}_{ty}", 0.22, 0.24, 10, loc=(sx * 1.25, ty, 0.36), mat=m_dark, bevel=0.015, outline=ol * 0.7)
                add_cylinder(f"DeckBar_{sx}_{ty}", 0.07, 0.82, 8, loc=(sx * 1.25, ty - 0.45, 0.40), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.006)
            add_cone(f"CarEng_{sx}", 0.36, 0.26, 0.78, 14, loc=(sx * 1.85, 2.45, 0.06), rot=(math.radians(-90), 0, 0), mat=m_dark, bevel=0.015, outline=ol * 0.75)
            add_cylinder(f"CarEngG_{sx}", 0.24, 0.22, 14, loc=(sx * 1.85, 2.82, 0.06), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.01)

    elif style == "boss_leviathan":
        # Predatory Quad-Mandible Bio-Mechanical Leviathan Boss with sweeping razor wings & glowing plasma spine!
        body_sec = [
            (-2.15, oct_sec(0.24, 0.18, 0.14)),
            (-0.85, oct_sec(0.96, 0.42, 0.32)),
            (0.85, oct_sec(1.12, 0.48, 0.36)),
            (2.25, oct_sec(0.54, 0.26, 0.20)),
        ]
        add_lofted_hull("LevHull", body_sec, mat=m_body, bevel=0.025, outline=ol)
        for i, sy in enumerate((-1.05, -0.35, 0.35, 1.05)):
            add_cylinder(f"SpineOrb_{i}", 0.34 - abs(sy) * 0.08, 0.28, 12, loc=(0, sy, 0.46), mat=m_glow, bevel=0.02)
        for sx in (-1, 1):
            # Inner & Outer Forward Plasma Mandible Claws
            for off, xmul, yext in [(0, 0.95, 2.85), (1, 1.92, 2.42)]:
                m_sec = [
                    (-yext, oct_sec(0.06, 0.06, 0.05)),
                    (-1.25, oct_sec(0.26, 0.22, 0.18)),
                    (0.65, oct_sec(0.32, 0.26, 0.20)),
                    (1.75, oct_sec(0.20, 0.18, 0.15)),
                ]
                add_lofted_hull(f"Mand_{sx}_{off}", m_sec, loc=(sx * xmul, 0, 0.04), mat=m_trim if off == 0 else m_dark, bevel=0.015, outline=ol * 0.85)
                add_box(f"MandGlow_{sx}_{off}", (0.07, 1.65, 0.07), loc=(sx * xmul, -0.78, 0.26), mat=m_glow, bevel=0.008)
            wr = wing_loop(sx * 1.15, -0.35, 1.55, 0.04, 0.26)
            wt = wing_loop(sx * 3.05, -1.55, 0.25, -0.10, 0.09)
            if sx < 0:
                wr, wt = list(reversed(wr)), list(reversed(wt))
            add_tapered_wing(f"LevWing_{sx}", wr, wt, mat=m_body, bevel=0.012, outline=ol * 0.85)

    elif style == "boss_omega":
        # SECTOR 25 ULTIMATE BOSS: Omega Horizon Emperor — Triple-Wing Capital Dreadnought + Twin Star-Cleaver Prows + Dual Concentric Halos!
        hull_sec = [
            (-3.05, oct_sec(0.14, 0.12, 0.10)),
            (-1.65, oct_sec(1.08, 0.46, 0.36)),
            (0.35, oct_sec(1.42, 0.56, 0.42)),
            (1.95, oct_sec(1.04, 0.42, 0.32)),
            (2.68, oct_sec(0.46, 0.22, 0.18)),
        ]
        add_lofted_hull("OmegaHull", hull_sec, mat=m_body, bevel=0.025, outline=ol)
        for r, mr, mat in [(2.65, 0.18, m_trim), (2.26, 0.08, m_glow)]:
            bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=mr, major_segments=32, minor_segments=12, location=(0, 0.10, -0.12))
            o = bpy.context.active_object
            o.data.materials.append(mat)
            if mat != m_glow:
                add_toon_outline(o, ol * 0.78)
        for sx in (-1, 1):
            # Twin Golden Star-Cleaver Lances
            l_sec = [
                (-3.15, oct_sec(0.05, 0.06, 0.05)),
                (-1.65, oct_sec(0.34, 0.28, 0.22)),
                (0.75, oct_sec(0.42, 0.34, 0.26)),
                (2.15, oct_sec(0.28, 0.24, 0.18)),
            ]
            add_lofted_hull(f"OmegaLance_{sx}", l_sec, loc=(sx * 1.48, 0, 0.10), mat=m_trim, bevel=0.018, outline=ol * 0.88)
            add_box(f"OmegaGlow_{sx}", (0.09, 2.45, 0.09), loc=(sx * 1.48, -0.55, 0.42), mat=m_glow, bevel=0.01)
            # Swept Capital Battle-Wings
            wr = wing_loop(sx * 1.65, -0.65, 1.55, 0.02, 0.28)
            wt = wing_loop(sx * 3.18, 0.65, 2.05, -0.12, 0.10)
            if sx < 0:
                wr, wt = list(reversed(wr)), list(reversed(wt))
            add_tapered_wing(f"OmegaWing_{sx}", wr, wt, mat=m_body, bevel=0.014, outline=ol * 0.85)
        add_cylinder("OmegaHeartRim", 0.82, 0.42, 12, loc=(0, -0.25, 0.48), mat=m_trim, bevel=0.03, outline=ol * 0.8)
        add_cylinder("OmegaHeart", 0.56, 0.50, 24, loc=(0, -0.25, 0.54), mat=m_glow, bevel=0.02)

    if scale != 1.0:
        for obj in list(bpy.context.scene.objects):
            if obj.type == 'MESH':
                obj.location *= scale
                obj.scale *= scale

    render_to(os.path.join(ENEMY_DIR, filename))


def bake_prop(filename, kind="asteroid"):
    reset_scene(res_x=480, res_y=480, ortho_scale=4.5, cam_pos=(0, -0.35, 8.8), cam_rot=(math.radians(4.5), 0, 0))
    random.seed(hash(filename) & 0xFFFF)
    ol = 0.058

    if kind in ("asteroid_ore", "asteroid_crystal", "ice_comet"):
        rock_rgb = (0.24, 0.25, 0.36) if kind != "ice_comet" else (0.18, 0.38, 0.58)
        vein_rgb = (0.94, 0.58, 0.14) if kind == "asteroid_ore" else ((0.64, 0.28, 0.96) if kind == "asteroid_crystal" else (0.20, 0.84, 0.98))
        m_rock = make_cel_material("PropRock", srgb_lin(*rock_rgb), shadow_mult=0.42, highlight_boost=1.25)
        m_vein = make_cel_material("PropVein", srgb_lin(*vein_rgb), shadow_mult=0.48, highlight_boost=1.35)

        for loc, r in [((0, -0.38, 0), 1.05), ((-0.65, -0.58, -0.1), 0.72), ((0.68, -0.52, -0.05), 0.75)]:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=loc)
            rk = bpy.context.active_object
            rk.scale = (1.08, 0.86, 0.82)
            rk.data.materials.append(m_rock)
            add_toon_outline(rk, ol)

        spikes = [
            ((0.0, 0.48, 0.38), (math.radians(-78), 0, 0.08), 0.50, 1.62),
            ((-0.68, 0.28, 0.26), (math.radians(-72), 0, 0.50), 0.38, 1.28),
            ((0.70, 0.30, 0.24), (math.radians(-72), 0, -0.46), 0.42, 1.35),
            ((-0.30, -0.10, 0.56), (math.radians(-66), 0, 0.22), 0.32, 0.96),
            ((0.34, -0.12, 0.54), (math.radians(-66), 0, -0.25), 0.32, 0.94),
        ]
        for i, (loc, rot, rad, h) in enumerate(spikes):
            add_cone(f"Shard_{i}", radius1=rad, radius2=rad * 0.22, depth=h, vertices=6, loc=loc, rot=rot, mat=m_vein, bevel=0.015, outline=ol * 0.9)

    elif kind == "gas_core":
        m_gas = make_cel_material("GasSphere", srgb_lin(0.20, 0.58, 0.92), shadow_mult=0.44, highlight_boost=1.35)
        m_ring = make_cel_material("GasRing", srgb_lin(0.28, 0.90, 0.96), shadow_mult=0.5, highlight_boost=1.30)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1.22, location=(0, 0, 0))
        sp = bpy.context.active_object
        sp.data.materials.append(m_gas)
        add_toon_outline(sp, ol)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.88, minor_radius=0.14, major_segments=40, minor_segments=12, location=(0, 0, 0), rotation=(math.radians(62), math.radians(18), 0))
        tr = bpy.context.active_object
        tr.data.materials.append(m_ring)
        add_toon_outline(tr, ol * 0.8)

    elif kind == "derelict":
        m_rust = make_cel_material("Rust", srgb_lin(0.46, 0.36, 0.30), shadow_mult=0.42, highlight_boost=1.25)
        m_dark = make_cel_material("RustDark", srgb_lin(0.20, 0.22, 0.28), shadow_mult=0.44, highlight_boost=1.22)
        m_spark = make_pbr_material("Spark", (*srgb_lin(1.0, 0.68, 0.16), 1.0), emission=(*srgb_lin(1.0, 0.68, 0.16), 1.0), emission_strength=3.8)
        # Broken derelict ship half + floating wing debris + exposed glowing core
        add_prism_polygon("BrokenHull", [(-1.35, -0.45), (0.85, -0.95), (1.25, 0.45), (0.25, 1.15), (-1.15, 0.72)], depth=0.58, loc=(-0.15, 0.12, 0), rot=(0.12, 0.15, 0.25), mat=m_rust, bevel=0.04, outline=ol)
        add_box("BrokenWing", (1.25, 0.62, 0.24), loc=(1.15, -0.68, 0.10), rot=(-0.18, 0.12, -0.58), mat=m_dark, bevel=0.03, outline=ol * 0.85)
        add_cylinder("ExposedCore", radius=0.42, depth=0.58, vertices=8, loc=(0.05, 0.02, 0.42), mat=m_spark, bevel=0.02, outline=ol * 0.75)

    elif kind == "star_beacon":
        m_metal = make_cel_material("BeaconSteel", srgb_lin(0.38, 0.48, 0.64), shadow_mult=0.45, highlight_boost=1.30)
        m_gold = make_cel_material("BeaconGold", srgb_lin(0.94, 0.72, 0.22), shadow_mult=0.48, highlight_boost=1.32)
        m_cyan = make_pbr_material("BeaconGlow", (*srgb_lin(0.20, 0.92, 1.0), 1.0), emission=(*srgb_lin(0.20, 0.92, 1.0), 1.0), emission_strength=3.8)
        add_cylinder("Spire", radius=0.38, depth=2.55, vertices=8, loc=(0, 0, 0), rot=(math.radians(14), math.radians(14), 0), mat=m_metal, bevel=0.03, outline=ol)
        add_cylinder("Dish", radius=0.86, depth=0.18, vertices=16, loc=(0, 0.18, 0.42), rot=(math.radians(35), math.radians(18), 0), mat=m_gold, bevel=0.02, outline=ol * 0.8)
        for rot in [(math.radians(48), 0, 0), (math.radians(-48), math.radians(48), 0)]:
            bpy.ops.mesh.primitive_torus_add(major_radius=1.38, minor_radius=0.09, major_segments=36, minor_segments=12, location=(0, 0, 0), rotation=rot)
            t = bpy.context.active_object
            t.data.materials.append(m_cyan)
            add_toon_outline(t, ol * 0.72)

    elif kind == "forge_crucible":
        m_metal = make_cel_material("ForgeSteel", srgb_lin(0.30, 0.36, 0.46), shadow_mult=0.42, highlight_boost=1.28)
        m_gold = make_cel_material("ForgeTrim", srgb_lin(0.92, 0.64, 0.20), shadow_mult=0.45, highlight_boost=1.32)
        m_magma = make_pbr_material("ForgeGlow", (*srgb_lin(1.0, 0.56, 0.14), 1.0), emission=(*srgb_lin(1.0, 0.56, 0.14), 1.0), emission_strength=4.0)
        add_cylinder("Ring", radius=1.45, depth=0.58, vertices=8, loc=(0, 0, 0), mat=m_metal, bevel=0.04, outline=ol)
        for deg in (0, 90, 180, 270):
            rad = math.radians(deg)
            add_box(f"Clamp_{deg}", (0.42, 0.64, 0.68), loc=(math.cos(rad) * 1.48, math.sin(rad) * 1.48, 0.08), rot=(0, 0, rad), mat=m_gold, bevel=0.03, outline=ol * 0.8)
        add_cylinder("Molten", radius=0.96, depth=0.68, vertices=24, loc=(0, 0, 0.06), mat=m_magma, bevel=0.03)

    elif kind == "quantum_cube":
        m_frame = make_cel_material("QFrame", srgb_lin(0.28, 0.36, 0.54), shadow_mult=0.45, highlight_boost=1.30)
        m_core = make_pbr_material("QCore", (*srgb_lin(0.20, 0.94, 0.82), 1.0), emission=(*srgb_lin(0.20, 0.94, 0.82), 1.0), emission_strength=3.8)
        add_box("OuterCube", (1.78, 1.78, 1.78), loc=(0, 0, 0), rot=(math.radians(32), math.radians(28), math.radians(18)), mat=m_frame, bevel=0.08, outline=ol)
        add_box("InnerGlow", (1.22, 1.22, 1.22), loc=(0, 0, 0), rot=(math.radians(48), math.radians(15), math.radians(40)), mat=m_core, bevel=0.06)

    elif kind == "orbital_foundry":
        # 3D Orbital Drydock Gantry & Robotic Welder Bay for Crafting / Hull Forging / Maintenance!
        m_steel = make_cel_material("DockSteel", srgb_lin(0.32, 0.38, 0.48), shadow_mult=0.42, highlight_boost=1.30)
        m_amber = make_cel_material("DockAmber", srgb_lin(0.94, 0.64, 0.18), shadow_mult=0.46, highlight_boost=1.32)
        m_glow = make_pbr_material("DockGlow", (*srgb_lin(1.0, 0.58, 0.16), 1.0), emission=(*srgb_lin(1.0, 0.58, 0.16), 1.0), emission_strength=4.2)
        m_holo = make_pbr_material("DockHolo", (*srgb_lin(0.20, 0.88, 1.0), 1.0), emission=(*srgb_lin(0.20, 0.88, 1.0), 1.0), emission_strength=3.2)
        # Horseshoe orbital gantry arms
        add_box("DockSpine", (0.58, 2.85, 0.52), loc=(1.15, 0, 0), mat=m_steel, bevel=0.04, outline=ol)
        for sy in (-1, 1):
            add_box(f"DockArm_{sy}", (2.45, 0.44, 0.42), loc=(0.10, sy * 1.28, 0.04), mat=m_steel, bevel=0.035, outline=ol * 0.9)
            add_box(f"WeldHead_{sy}", (0.36, 0.52, 0.36), loc=(-0.92, sy * 0.95, 0.14), mat=m_amber, bevel=0.025, outline=ol * 0.8)
            add_cone(f"WeldTip_{sy}", 0.14, 0.03, 0.42, 8, loc=(-0.92, sy * 0.55, 0.14), rot=(math.radians(90 * sy), 0, 0), mat=m_glow, bevel=0.008)
        # Central holographic blueprint core
        add_cylinder("HoloPad", radius=0.72, depth=0.22, vertices=8, loc=(-0.15, 0, -0.08), mat=m_amber, bevel=0.02, outline=ol * 0.8)
        add_cylinder("HoloCore", radius=0.46, depth=0.32, vertices=16, loc=(-0.15, 0, 0.08), mat=m_holo, bevel=0.015)

    elif kind == "warp_gate":
        # 3D Hyperspace Jump Gate / Galactic Trade Relay Ring!
        m_steel = make_cel_material("GateSteel", srgb_lin(0.30, 0.38, 0.52), shadow_mult=0.42, highlight_boost=1.30)
        m_gold = make_cel_material("GateGold", srgb_lin(0.96, 0.74, 0.22), shadow_mult=0.48, highlight_boost=1.34)
        m_portal = make_pbr_material("GatePortal", (*srgb_lin(0.18, 0.88, 1.0), 1.0), emission=(*srgb_lin(0.18, 0.88, 1.0), 1.0), emission_strength=4.2)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.58, minor_radius=0.24, major_segments=12, minor_segments=12, location=(0, 0, 0), rotation=(math.radians(24), math.radians(-22), 0))
        gt = bpy.context.active_object
        gt.data.materials.append(m_steel)
        add_toon_outline(gt, ol)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.22, minor_radius=0.10, major_segments=36, minor_segments=12, location=(0, 0, 0.04), rotation=(math.radians(24), math.radians(-22), 0))
        bpy.context.active_object.data.materials.append(m_portal)
        for deg in (0, 60, 120, 180, 240, 300):
            rad = math.radians(deg)
            add_box(f"GatePylon_{deg}", (0.34, 0.52, 0.36), loc=(math.cos(rad) * 1.65, math.sin(rad) * 1.52, 0.12), rot=(0, 0, rad), mat=m_gold, bevel=0.025, outline=ol * 0.78)

    elif kind == "hydro_dome":
        # 3D Pressurized Bio-Hydroponics Orbital Dome!
        m_frame = make_cel_material("HydroFrame", srgb_lin(0.42, 0.50, 0.60), shadow_mult=0.44, highlight_boost=1.30)
        m_bio = make_cel_material("HydroBio", srgb_lin(0.16, 0.86, 0.44), shadow_mult=0.45, highlight_boost=1.38)
        m_glow = make_pbr_material("HydroGlow", (*srgb_lin(0.24, 0.96, 0.62), 1.0), emission=(*srgb_lin(0.24, 0.96, 0.62), 1.0), emission_strength=3.4)
        add_cylinder("DomeBase", radius=1.56, depth=0.46, vertices=8, loc=(0, 0, -0.22), mat=m_frame, bevel=0.04, outline=ol)
        add_cylinder("BioPool", radius=1.22, depth=0.38, vertices=16, loc=(0, 0, 0.06), mat=m_bio, bevel=0.03, outline=ol * 0.8)
        for i, (x, y, h) in enumerate([(0, 0, 1.05), (-0.52, 0.34, 0.78), (0.56, 0.28, 0.82), (0.12, -0.58, 0.74)]):
            add_cone(f"Flora_{i}", 0.24, 0.06, h, 8, loc=(x, y, 0.42), mat=m_glow, bevel=0.015, outline=ol * 0.65)
        for deg in (0, 60, 120):
            add_box(f"Rib_{deg}", (2.95, 0.12, 0.14), loc=(0, 0, 0.24), rot=(0, 0, math.radians(deg)), mat=m_frame, bevel=0.01)

    elif kind == "target_drone":
        # 3D Armored Combat Calibration Target Buoy for Ballistics / Energy / Missile Range Drills!
        m_dark = make_cel_material("TgtDark", srgb_lin(0.22, 0.26, 0.34), shadow_mult=0.42, highlight_boost=1.25)
        m_red = make_cel_material("TgtRed", srgb_lin(0.92, 0.24, 0.22), shadow_mult=0.46, highlight_boost=1.34)
        m_glow = make_pbr_material("TgtGlow", (*srgb_lin(1.0, 0.68, 0.18), 1.0), emission=(*srgb_lin(1.0, 0.68, 0.18), 1.0), emission_strength=4.0)
        add_cylinder("ArmorPlate", radius=1.45, depth=0.44, vertices=12, loc=(0, 0, 0), mat=m_dark, bevel=0.04, outline=ol)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.08, minor_radius=0.12, major_segments=24, minor_segments=12, location=(0, 0, 0.22))
        r1 = bpy.context.active_object
        r1.data.materials.append(m_red)
        add_toon_outline(r1, ol * 0.75)
        add_cylinder("Bullseye", radius=0.48, depth=0.54, vertices=16, loc=(0, 0, 0.12), mat=m_glow, bevel=0.02)
        for deg in (0, 90, 180, 270):
            rad = math.radians(deg)
            add_box(f"Fin_{deg}", (0.34, 0.72, 0.26), loc=(math.cos(rad) * 1.62, math.sin(rad) * 1.62, 0.0), rot=(0, 0, rad + math.radians(90)), mat=m_red, bevel=0.025, outline=ol * 0.8)

    render_to(os.path.join(PROP_DIR, filename))


def bake_all_enemies_and_props():
    print("=== BAKING 1024px ULTRA-DETAIL ENEMIES (8 CLASSES), BOSSES (12 ARCHETYPES) & PROPS ===")
    bake_enemy("enemy_drone.png", (0.50, 0.44, 0.40), (0.90, 0.50, 0.18), (1.0, 0.48, 0.16), "drone", 0.96)
    bake_enemy("enemy_interceptor.png", (0.72, 0.18, 0.24), (0.96, 0.36, 0.26), (1.0, 0.28, 0.32), "interceptor", 0.98)
    bake_enemy("enemy_corvette.png", (0.44, 0.28, 0.70), (0.76, 0.46, 0.98), (0.78, 0.38, 1.0), "corvette", 1.00)
    bake_enemy("enemy_gunship.png", (0.44, 0.48, 0.56), (0.90, 0.66, 0.22), (1.0, 0.76, 0.22), "gunship", 0.98)
    bake_enemy("enemy_sentinel.png", (0.24, 0.54, 0.68), (0.48, 0.84, 0.96), (0.20, 0.94, 1.0), "sentinel", 1.00)
    bake_enemy("enemy_destroyer.png", (0.26, 0.24, 0.38), (0.94, 0.24, 0.36), (1.0, 0.24, 0.44), "gunship", 1.06)
    bake_enemy("enemy_frigate.png", (0.18, 0.56, 0.46), (0.34, 0.90, 0.68), (0.24, 0.98, 0.76), "corvette", 1.04)
    bake_enemy("enemy_cruiser.png", (0.48, 0.24, 0.46), (0.94, 0.56, 0.22), (1.0, 0.44, 0.84), "interceptor", 1.06)

    # 12 Distinct Sculpted Sector Boss Archetypes covering all 25 Sectors!
    bake_enemy("boss_scrap_colossus.png", (0.58, 0.44, 0.34), (0.96, 0.58, 0.18), (1.0, 0.54, 0.14), "boss_colossus", 0.98)
    bake_enemy("boss_crimson_corsair.png", (0.66, 0.14, 0.20), (0.98, 0.34, 0.24), (1.0, 0.22, 0.28), "boss_colossus", 1.02)
    bake_enemy("boss_quantum_warden.png", (0.24, 0.46, 0.70), (0.38, 0.86, 0.98), (0.22, 0.96, 1.0), "boss_sovereign", 0.98)
    bake_enemy("boss_cryo_leviathan.png", (0.24, 0.54, 0.78), (0.58, 0.90, 1.0), (0.34, 0.96, 1.0), "boss_leviathan", 1.00)
    bake_enemy("boss_nova_citadel.png", (0.50, 0.30, 0.18), (0.98, 0.74, 0.22), (1.0, 0.82, 0.24), "boss_sovereign", 1.02)
    bake_enemy("boss_horizon_sovereign.png", (0.22, 0.20, 0.38), (0.98, 0.80, 0.24), (0.34, 0.96, 1.0), "boss_sovereign", 1.06)
    bake_enemy("boss_void_carrier.png", (0.28, 0.22, 0.46), (0.76, 0.38, 0.98), (0.82, 0.36, 1.0), "boss_carrier", 0.98)
    bake_enemy("boss_solar_dreadnought.png", (0.52, 0.26, 0.16), (1.0, 0.74, 0.18), (1.0, 0.62, 0.12), "boss_colossus", 1.04)
    bake_enemy("boss_abyssal_kraken.png", (0.16, 0.42, 0.46), (0.22, 0.86, 0.74), (0.20, 0.98, 0.82), "boss_leviathan", 1.02)
    bake_enemy("boss_aether_bastion.png", (0.20, 0.34, 0.62), (0.28, 0.88, 0.98), (0.32, 0.98, 1.0), "boss_carrier", 1.02)
    bake_enemy("boss_singularity_titan.png", (0.18, 0.14, 0.32), (0.94, 0.26, 0.54), (1.0, 0.24, 0.72), "boss_omega", 0.98)
    bake_enemy("boss_omega_emperor.png", (0.14, 0.16, 0.30), (1.0, 0.82, 0.24), (0.24, 0.98, 1.0), "boss_omega", 1.04)

    bake_prop("prop_asteroid_ore.png", "asteroid_ore")
    bake_prop("prop_asteroid_crystal.png", "asteroid_crystal")
    bake_prop("prop_ice_comet.png", "ice_comet")
    bake_prop("prop_gas_core.png", "gas_core")
    bake_prop("prop_derelict_wreck.png", "derelict")
    bake_prop("prop_star_beacon.png", "star_beacon")
    bake_prop("prop_forge_crucible.png", "forge_crucible")
    bake_prop("prop_quantum_cube.png", "quantum_cube")
    bake_prop("prop_orbital_foundry.png", "orbital_foundry")
    bake_prop("prop_warp_gate.png", "warp_gate")
    bake_prop("prop_hydro_dome.png", "hydro_dome")
    bake_prop("prop_target_drone.png", "target_drone")
    print("=== NEXT-GEN ENEMIES & PROPS BAKE COMPLETE ===")


if __name__ == "__main__":
    bake_all_enemies_and_props()
