"""
NEXT-GEN SCULPTED 3D STARSHIP ARCHITECTURE (10 Evolving Flagship Tiers + 8 Modular Families) in Blender 5.3!
Uses true 3D multi-station lofted aerodynamic fuselages, airfoil-tapered swept wings, canted twin tail fins,
streamlined tear-drop fighter canopies, sculpted intake nacelles, turbine engine bells, radiator louvers,
and distinct iconic spaceship silhouettes from Tier 1 (Frontier Starfighter) to Tier 10 (Sovereign Ark)!
Produces both ultra-crisp 768x768 cel-shaded + ink-outlined 2D sprites AND native PBR 3D Hangar .glb models!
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

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "ship"))
SHIP_ORTHO = 8.4


def srgb_lin(r, g, b):
    return (r ** 2.2, g ** 2.2, b ** 2.2)


def ship_scene():
    scene = reset_scene(
        res_x=768,
        res_y=768,
        ortho_scale=SHIP_ORTHO,
        cam_pos=(0.0, -0.55, 11.4),
        cam_rot=(math.radians(4.2), 0, 0),
    )
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 48
    return scene


def oct_section(hw, h_top, h_bot, chine_z=0.0, top_ratio=0.58, bot_ratio=0.54):
    """Returns a sleek 8-point chined fighter cross-section in XZ (CCW)."""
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
    """Creates a clean 6-point diamond-airfoil wing cross-section at span coordinate x."""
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
    """Builds a sculpted multi-ring sci-fi plasma turbine thruster bell."""
    x, y, z = loc
    # Outer armored cowling
    add_cone(
        f"{name}_Cowl",
        radius1=radius * 1.18,
        radius2=radius * 0.88,
        depth=length,
        vertices=16,
        loc=(x, y, z),
        rot=(math.radians(90), 0, 0),
        mat=m_dark,
        bevel=0.014,
        outline=ol * 0.72,
    )
    # Metallic exhaust lip ring
    add_cylinder(
        f"{name}_Lip",
        radius=radius * 0.96,
        depth=length * 0.22,
        vertices=16,
        loc=(x, y - length * 0.44, z),
        rot=(math.radians(90), 0, 0),
        mat=m_trim,
        bevel=0.01,
    )
    # Inner glowing plasma afterburner core
    add_cylinder(
        f"{name}_Core",
        radius=radius * 0.68,
        depth=length * 0.26,
        vertices=16,
        loc=(x, y - length * 0.50, z),
        rot=(math.radians(90), 0, 0),
        mat=m_glow,
        bevel=0.008,
    )


def build_hull_tier(tier: int):
    ship_scene()
    ol = 0.048

    # Rich, high-contrast AAA sci-fi faction liveries progressing from rugged Frontier Starfighter -> Sovereign Ark
    palettes = {
        # (hull_primary, hull_secondary_plate, accent_trim, engine_glow, dark_frame)
        1: ((0.64, 0.66, 0.70), (0.36, 0.40, 0.48), (0.90, 0.50, 0.16), (0.20, 0.88, 1.00), (0.16, 0.19, 0.25)),
        2: ((0.56, 0.66, 0.78), (0.28, 0.42, 0.60), (0.18, 0.74, 0.96), (0.22, 0.94, 1.00), (0.14, 0.18, 0.26)),
        3: ((0.44, 0.56, 0.72), (0.22, 0.34, 0.50), (0.16, 0.84, 0.92), (0.20, 0.96, 1.00), (0.13, 0.17, 0.25)),
        4: ((0.38, 0.50, 0.66), (0.20, 0.36, 0.46), (0.18, 0.86, 0.70), (0.22, 0.98, 0.84), (0.12, 0.16, 0.24)),
        5: ((0.34, 0.42, 0.58), (0.22, 0.28, 0.42), (0.92, 0.70, 0.22), (0.24, 0.94, 1.00), (0.12, 0.15, 0.23)),
        6: ((0.28, 0.36, 0.54), (0.18, 0.24, 0.38), (0.94, 0.72, 0.24), (0.24, 0.96, 0.92), (0.11, 0.14, 0.22)),
        7: ((0.26, 0.32, 0.48), (0.17, 0.22, 0.35), (0.96, 0.76, 0.22), (0.28, 0.94, 1.00), (0.10, 0.13, 0.20)),
        8: ((0.21, 0.25, 0.38), (0.14, 0.17, 0.28), (0.98, 0.78, 0.24), (0.24, 0.98, 1.00), (0.09, 0.11, 0.18)),
        9: ((0.19, 0.22, 0.36), (0.13, 0.15, 0.26), (1.00, 0.82, 0.26), (0.36, 0.94, 1.00), (0.08, 0.10, 0.16)),
        10: ((0.17, 0.20, 0.34), (0.12, 0.14, 0.24), (1.00, 0.86, 0.30), (0.26, 0.98, 1.00), (0.08, 0.09, 0.15)),
    }
    hull_rgb, sec_rgb, trim_rgb, glow_rgb, dark_rgb = palettes[tier]

    m_hull = make_cel_material("HullMain", srgb_lin(*hull_rgb), shadow_mult=0.45, highlight_boost=1.36)
    m_sec = make_cel_material("HullSecondary", srgb_lin(*sec_rgb), shadow_mult=0.44, highlight_boost=1.30)
    m_trim = make_cel_material("HullTrim", srgb_lin(*trim_rgb), shadow_mult=0.48, highlight_boost=1.34)
    m_dark = make_cel_material("HullDark", srgb_lin(*dark_rgb), shadow_mult=0.45, highlight_boost=1.22)
    m_cockpit = make_pbr_material(
        "CockpitGlass",
        (*srgb_lin(0.10, 0.74, 0.96), 1.0),
        metallic=0.35,
        roughness=0.12,
        emission=(*srgb_lin(0.14, 0.82, 1.00), 1.0),
        emission_strength=2.2,
    )
    m_glow = make_pbr_material(
        "ReactorGlow",
        (*srgb_lin(*glow_rgb), 1.0),
        metallic=0.05,
        roughness=0.14,
        emission=(*srgb_lin(*glow_rgb), 1.0),
        emission_strength=4.2,
    )

    # Global scale progression so Mk-I feels nimble and Mk-X feels monumental
    scale = 0.68 + (tier - 1) * 0.036
    nose_y = 2.65 + tier * 0.12
    tail_y = -(1.72 + tier * 0.10)
    wing_span = 2.05 + tier * 0.18
    fuse_w = 0.56 + tier * 0.032

    # 1. TRUE 3D LOFTED AERODYNAMIC STARFIGHTER FUSELAGE (needle prow -> chined mid-hull -> engine stern)
    hull_sections = [
        (tail_y - 0.14, oct_section(fuse_w * 0.58, 0.22, 0.18, chine_z=-0.02, top_ratio=0.62)),
        (tail_y + 0.32, oct_section(fuse_w * 0.96, 0.34, 0.24, chine_z=0.00, top_ratio=0.64)),
        (-0.45, oct_section(fuse_w * 1.08, 0.40, 0.28, chine_z=0.02, top_ratio=0.62)),
        (0.35, oct_section(fuse_w * 0.94, 0.36, 0.25, chine_z=0.02, top_ratio=0.58)),
        (nose_y * 0.44, oct_section(fuse_w * 0.68, 0.28, 0.20, chine_z=-0.01, top_ratio=0.54)),
        (nose_y * 0.74, oct_section(fuse_w * 0.38, 0.18, 0.14, chine_z=-0.03, top_ratio=0.48)),
        (nose_y * 0.94, oct_section(fuse_w * 0.14, 0.08, 0.07, chine_z=-0.04, top_ratio=0.45)),
        (nose_y + 0.10, oct_section(0.035, 0.028, 0.025, chine_z=-0.04, top_ratio=0.50)),
    ]
    add_lofted_hull("MainFuselage", hull_sections, mat=m_hull, bevel=0.018, outline=ol)

    # 2. LAYERED UPPER ARMOR COWLING + DORSAL SPINE RIDGE (gives rich layered spaceship paneling!)
    spine_w = fuse_w * 0.52
    spine_sections = [
        (tail_y + 0.22, oct_section(spine_w * 0.85, 0.16, 0.04, chine_z=0.04)),
        (-0.55, oct_section(spine_w * 1.05, 0.22, 0.04, chine_z=0.04)),
        (0.20, oct_section(spine_w * 0.92, 0.20, 0.04, chine_z=0.04)),
        (nose_y * 0.46, oct_section(spine_w * 0.62, 0.13, 0.03, chine_z=0.03)),
        (nose_y * 0.82, oct_section(spine_w * 0.22, 0.06, 0.02, chine_z=0.01)),
    ]
    add_lofted_hull("DorsalSpine", spine_sections, loc=(0, 0, 0.31), mat=m_trim, bevel=0.014, outline=ol * 0.75)

    # Dark mechanical radiator louver ribs along dorsal back & nose
    for i, ry in enumerate((-1.15, -0.82, -0.48, 0.88, 1.24)):
        rw = (0.48 if ry < 0 else 0.32) + tier * 0.016
        add_box(f"SpineVent_{i}", (rw, 0.12, 0.10), loc=(0, ry, 0.45 if ry < 0 else 0.34), mat=m_dark, bevel=0.01)

    # Forward Nose Sensor Probe / Pitot Lance
    add_cone("NoseProbe", radius1=0.055, radius2=0.008, depth=0.58, vertices=8, loc=(0, nose_y + 0.30, -0.04), rot=(math.radians(-90), 0, 0), mat=m_dark, bevel=0.005)
    # Recessed Nose Racing Stripe Trim
    add_box("NoseAccent", (0.14, 0.82, 0.08), loc=(0, nose_y * 0.62, 0.27), rot=(math.radians(-11), 0, 0), mat=m_trim, bevel=0.012)

    # 3. STREAMLINED TEAR-DROP FIGHTER COCKPIT CANOPY + ARMORED FRAME MULLIONS
    cockpit_y = nose_y * 0.20
    canopy_frame_sections = [
        (cockpit_y - 0.62, oct_section(0.28 + tier * 0.010, 0.22, 0.05, chine_z=0.02, top_ratio=0.52)),
        (cockpit_y - 0.12, oct_section(0.32 + tier * 0.012, 0.28, 0.05, chine_z=0.02, top_ratio=0.46)),
        (cockpit_y + 0.36, oct_section(0.25 + tier * 0.008, 0.21, 0.04, chine_z=0.01, top_ratio=0.42)),
        (cockpit_y + 0.72, oct_section(0.11, 0.08, 0.02, chine_z=0.00, top_ratio=0.45)),
    ]
    add_lofted_hull("CockpitFrame", canopy_frame_sections, loc=(0, 0, 0.35), mat=m_dark, bevel=0.015, outline=ol * 0.72)

    canopy_glass_sections = [
        (cockpit_y - 0.46, oct_section(0.21 + tier * 0.008, 0.20, 0.03, chine_z=0.03, top_ratio=0.48)),
        (cockpit_y - 0.04, oct_section(0.25 + tier * 0.010, 0.25, 0.03, chine_z=0.03, top_ratio=0.42)),
        (cockpit_y + 0.34, oct_section(0.19 + tier * 0.006, 0.18, 0.02, chine_z=0.02, top_ratio=0.40)),
        (cockpit_y + 0.62, oct_section(0.08, 0.06, 0.01, chine_z=0.01, top_ratio=0.45)),
    ]
    add_lofted_hull("CockpitGlass", canopy_glass_sections, loc=(0, 0, 0.39), mat=m_cockpit, bevel=0.012)
    # Sleek F-22 style angled V-chevron canopy hood trim (no cross-shaped mullions!)
    add_box("CanopyHoodRear", (0.44 + tier * 0.014, 0.12, 0.08), loc=(0, cockpit_y - 0.36, 0.57), mat=m_dark, bevel=0.012)
    for sx in (-1, 1):
        add_box(f"CanopyRib_{sx}", (0.045, 0.42, 0.05), loc=(sx * 0.14, cockpit_y + 0.14, 0.59), rot=(math.radians(-6), 0, sx * math.radians(-14)), mat=m_dark, bevel=0.006)

    # 4. SCULPTED SIDE AIR/ION INTAKE NACELLES (flanking the fuselage like an F-14 / Everspace starfighter!)
    for sx in (-1, 1):
        nac_x = sx * (fuse_w + 0.26)
        nac_sections = [
            (tail_y - 0.05, oct_section(0.24 + tier * 0.010, 0.24, 0.20)),
            (-0.70, oct_section(0.29 + tier * 0.012, 0.27, 0.22)),
            (0.18, oct_section(0.26 + tier * 0.010, 0.24, 0.20)),
            (0.66, oct_section(0.20 + tier * 0.008, 0.18, 0.16)),
        ]
        add_lofted_hull(f"SideNacelle_{sx}", nac_sections, loc=(nac_x, 0, 0.02), mat=m_sec, bevel=0.015, outline=ol * 0.78)
        # Glowing forward intake scoop aperture
        add_box(f"IntakeScoop_{sx}", (0.28, 0.12, 0.22), loc=(nac_x, 0.66, 0.02), mat=m_dark, bevel=0.01)
        add_box(f"IntakeGlow_{sx}", (0.20, 0.07, 0.12), loc=(nac_x, 0.71, 0.02), mat=m_glow, bevel=0.006)
        # Side trim stripe on nacelle
        add_box(f"NacelleStripe_{sx}", (0.09, 1.35, 0.07), loc=(nac_x + sx * 0.18, -0.35, 0.24), mat=m_trim, bevel=0.008)

    # 5. TRUE 3D AIRFOIL-TAPERED SWEPT STARSHIP WINGS + WINGTIP WEAPON BOOMS + CANTED TAIL FINS!
    sweep_back = 0.78 + tier * 0.08
    for sx in (-1, 1):
        root_x = sx * (fuse_w + 0.36)
        mid_x = sx * (wing_span * 0.62)
        tip_x = sx * wing_span

        # Inner thick armored wing root section
        inner_root = wing_chord(root_x, 0.42 + tier * 0.03, tail_y * 0.78, 0.00, 0.24 + tier * 0.01)
        inner_mid = wing_chord(mid_x, -0.10 - sweep_back * 0.42, tail_y * 0.84, -0.05, 0.16)
        if sx < 0:
            inner_root = list(reversed(inner_root))
            inner_mid = list(reversed(inner_mid))
        add_tapered_wing(f"InnerWing_{sx}", inner_root, inner_mid, mat=m_hull, bevel=0.012, outline=ol * 0.90)

        # Outer sleek swept wing blade (subtle gull/anhedral drop for aggressive fighter profile!)
        outer_mid = wing_chord(mid_x, -0.10 - sweep_back * 0.42, tail_y * 0.84, -0.05, 0.15)
        outer_tip = wing_chord(tip_x, -0.45 - sweep_back, tail_y * 0.76 - 0.18, -0.16, 0.07)
        if sx < 0:
            outer_mid = list(reversed(outer_mid))
            outer_tip = list(reversed(outer_tip))
        add_tapered_wing(f"OuterWing_{sx}", outer_mid, outer_tip, mat=m_sec, bevel=0.010, outline=ol * 0.85)

        # Layered accent armor flap on wing upper surface
        flap_r = wing_chord(sx * (fuse_w + 0.48), 0.16, -0.78, 0.12, 0.09)
        flap_t = wing_chord(sx * (wing_span * 0.76), -0.34 - sweep_back * 0.55, -1.08, 0.03, 0.06)
        if sx < 0:
            flap_r = list(reversed(flap_r))
            flap_t = list(reversed(flap_t))
        add_tapered_wing(f"WingFlap_{sx}", flap_r, flap_t, mat=m_trim, bevel=0.008, outline=ol * 0.60)

        # Forward Aerodynamic Canard Winglets flanking the cockpit nose
        can_r = wing_chord(sx * (fuse_w * 0.56), nose_y * 0.62, nose_y * 0.30, 0.00, 0.11)
        can_t = wing_chord(sx * (fuse_w + 0.52 + tier * 0.04), nose_y * 0.34, nose_y * 0.14, -0.04, 0.05)
        if sx < 0:
            can_r = list(reversed(can_r))
            can_t = list(reversed(can_t))
        add_tapered_wing(f"Canard_{sx}", can_r, can_t, mat=m_trim, bevel=0.008, outline=ol * 0.72)

        # Wingtip Stabilizer Pod + Forward Blaster Barrel + Glowing Nav Strip!
        tip_y = -0.78 - sweep_back * 0.85
        add_cylinder(
            f"TipPod_{sx}",
            radius=0.11,
            depth=1.18 + tier * 0.05,
            vertices=12,
            loc=(tip_x, tip_y + 0.18, -0.14),
            rot=(math.radians(90), 0, 0),
            mat=m_dark,
            bevel=0.012,
            outline=ol * 0.72,
        )
        add_cone(
            f"TipBlaster_{sx}",
            radius1=0.065,
            radius2=0.016,
            depth=0.52,
            vertices=10,
            loc=(tip_x, tip_y + 0.96, -0.14),
            rot=(math.radians(-90), 0, 0),
            mat=m_trim,
            bevel=0.006,
        )
        add_box(f"TipNavGlow_{sx}", (0.05, 0.68, 0.05), loc=(tip_x, tip_y + 0.14, -0.02), mat=m_glow, bevel=0.006)

        # Canted Twin Vertical Tail Stabilizer Fins (classic sci-fi starfighter silhouette!)
        fin_x = sx * (fuse_w + 0.24)
        fin_r = [
            (fin_x, -0.45, 0.22),
            (fin_x + sx * 0.04, -0.78, 0.24),
            (fin_x, tail_y + 0.12, 0.20),
            (fin_x - sx * 0.04, -0.78, 0.20),
        ]
        fin_t = [
            (fin_x + sx * 0.34, -0.96, 0.82 + tier * 0.02),
            (fin_x + sx * 0.36, -1.16, 0.84 + tier * 0.02),
            (fin_x + sx * 0.34, tail_y - 0.10, 0.76 + tier * 0.02),
            (fin_x + sx * 0.32, -1.16, 0.80 + tier * 0.02),
        ]
        if sx < 0:
            fin_r = list(reversed(fin_r))
            fin_t = list(reversed(fin_t))
        add_tapered_wing(f"TailFin_{sx}", fin_r, fin_t, mat=m_hull, bevel=0.008, outline=ol * 0.68)

    # 6. TIER-SPECIFIC CAPITAL EVOLUTION FEATURES (visual metamorphosis from Frigate -> Sovereign Ark!)
    # Tier 3+: Twin Armored Forward Bow Mandibles / Lance Prows
    if tier >= 3:
        for sx in (-1, 1):
            px = sx * (fuse_w * 0.82 + 0.18)
            prong_sections = [
                (0.25, oct_section(0.18 + tier * 0.008, 0.16, 0.14)),
                (nose_y * 0.62, oct_section(0.16 + tier * 0.006, 0.14, 0.12)),
                (nose_y * 0.96, oct_section(0.08, 0.08, 0.07)),
                (nose_y + 0.28, oct_section(0.025, 0.03, 0.03)),
            ]
            add_lofted_hull(f"BowLance_{sx}", prong_sections, loc=(px, 0, -0.02), mat=m_trim, bevel=0.012, outline=ol * 0.78)
            add_box(f"BowGlow_{sx}", (0.045, 1.05, 0.05), loc=(px, nose_y * 0.56, 0.14), mat=m_glow, bevel=0.006)

    # Tier 4+: Outboard Wing-Mounted Trimaran Outrigger Hulls (Destroyer & Capital silhouettes)
    if tier >= 4:
        for sx in (-1, 1):
            ox = sx * (wing_span * 0.72)
            out_sections = [
                (tail_y * 0.88, oct_section(0.22 + tier * 0.010, 0.20, 0.16)),
                (-0.45, oct_section(0.28 + tier * 0.012, 0.24, 0.18)),
                (0.38, oct_section(0.22 + tier * 0.010, 0.19, 0.15)),
                (0.92 + tier * 0.06, oct_section(0.07, 0.07, 0.06)),
            ]
            add_lofted_hull(f"Outrigger_{sx}", out_sections, loc=(ox, 0, -0.02), mat=m_dark, bevel=0.014, outline=ol * 0.80)
            add_box(f"OutriggerGlow_{sx}", (0.06, 1.15, 0.06), loc=(ox, -0.15, 0.22), mat=m_glow, bevel=0.006)

    # Tier 5+: Recessed Central Starforge Reactor Ring
    if tier >= 5:
        ring_r = 0.38 + (tier - 5) * 0.06
        add_cylinder("ReactorCollar", radius=ring_r + 0.14, depth=0.18, vertices=24, loc=(0, -0.58, 0.44), mat=m_trim, bevel=0.02, outline=ol * 0.72)
        add_cylinder("ReactorCore", radius=ring_r, depth=0.22, vertices=24, loc=(0, -0.58, 0.46), mat=m_glow, bevel=0.015)

    # Tier 6+: Heavy Broadside Carrier Flight-Deck Sponsons
    if tier >= 6:
        for sx in (-1, 1):
            cx = sx * (wing_span * 0.54)
            add_box(f"CarrierDeck_{sx}", (0.44, 1.95 + tier * 0.06, 0.24), loc=(cx, -0.25, 0.18), mat=m_sec, bevel=0.025, outline=ol * 0.78)
            add_box(f"DeckStrip_{sx}", (0.08, 1.55, 0.05), loc=(cx, -0.25, 0.32), mat=m_glow, bevel=0.008)

    # Tier 7+: Raised Sleek Tapered Capital Command Bridge Tower (positioned cleanly aft of Reactor Core)
    if tier >= 7:
        bridge_sec = [
            (tail_y + 0.18, oct_section(0.28, 0.22, 0.05)),
            (-1.42, oct_section(0.38, 0.28, 0.06)),
            (-1.08, oct_section(0.26, 0.20, 0.05)),
        ]
        add_lofted_hull("BridgeTower", bridge_sec, loc=(0, 0, 0.44), mat=m_sec, bevel=0.014, outline=ol * 0.72)
        add_box("BridgeVisor", (0.38, 0.10, 0.09), loc=(0, -1.16, 0.60), mat=m_glow, bevel=0.01)

    # Tier 9 & 10: Sovereign Orbital Gyroscope Halo Rings
    if tier >= 9:
        halo_r = 2.45 + (tier - 9) * 0.26
        bpy.ops.mesh.primitive_torus_add(
            major_radius=halo_r, minor_radius=0.085, major_segments=48, minor_segments=12, location=(0, -0.22, -0.18)
        )
        halo = bpy.context.active_object
        halo.data.materials.append(m_trim)
        add_toon_outline(halo, ol * 0.70)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=halo_r - 0.18, minor_radius=0.048, major_segments=48, minor_segments=12, location=(0, -0.22, -0.14)
        )
        bpy.context.active_object.data.materials.append(m_glow)

    # 7. SCULPTED TURBINE AFTERBURNER ENGINE BANK (2 -> 3 -> 4 engines across tiers)
    if tier <= 3:
        eng_specs = [(-(fuse_w + 0.26), 0.22, 0.68), (fuse_w + 0.26, 0.22, 0.68)]
    elif tier <= 6:
        eng_specs = [(-(fuse_w + 0.26), 0.23, 0.72), (0.0, 0.26, 0.78), (fuse_w + 0.26, 0.23, 0.72)]
    else:
        eng_specs = [
            (-(wing_span * 0.72), 0.22, 0.72),
            (-(fuse_w + 0.26), 0.25, 0.78),
            (fuse_w + 0.26, 0.25, 0.78),
            (wing_span * 0.72, 0.22, 0.72),
        ]
    for i, (ex, er, elen) in enumerate(eng_specs):
        build_turbine_nozzle(f"Thruster_{i}", (ex, tail_y - 0.12, 0.0), er, elen, m_dark, m_trim, m_glow, ol)

    # Normalize overall flagship tier scale cleanly around origin
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'MESH':
            obj.location = (obj.location.x * scale, obj.location.y * scale, obj.location.z * scale)
            obj.scale = (obj.scale.x * scale, obj.scale.y * scale, obj.scale.z * scale)

    render_to(os.path.join(OUT_DIR, f"hull_t{tier}.png"))


def build_modular_attachment(family: str, level: int):
    ship_scene()
    ol = 0.040
    tier_glow = {
        1: (0.20, 0.88, 1.00),
        2: (0.20, 0.96, 0.62),
        3: (1.00, 0.80, 0.22),
    }[level]
    m_steel = make_cel_material("ModSteel", srgb_lin(0.50, 0.58, 0.70), shadow_mult=0.44, highlight_boost=1.32)
    m_dark = make_cel_material("ModDark", srgb_lin(0.18, 0.22, 0.30), shadow_mult=0.45, highlight_boost=1.22)
    m_gold = make_cel_material(
        "ModAccent",
        srgb_lin(0.96, 0.76, 0.24) if level == 3 else srgb_lin(0.28, 0.42, 0.58),
        shadow_mult=0.45,
        highlight_boost=1.30,
    )
    m_glow = make_pbr_material(
        "ModGlow",
        (*srgb_lin(*tier_glow), 1.0),
        metallic=0.08,
        roughness=0.14,
        emission=(*srgb_lin(*tier_glow), 1.0),
        emission_strength=4.2,
    )

    if family == "turret":
        # Sleek twin/triple railgun hardpoint turrets mounted flush on wing shoulders
        for sx in (-1, 1):
            bx = sx * (0.98 + level * 0.08)
            by = 0.08
            add_cylinder(f"TurretRing_{sx}", radius=0.20 + level * 0.03, depth=0.14, vertices=12, loc=(bx, by, 0.26), mat=m_dark, bevel=0.015, outline=ol * 0.8)
            add_box(f"TurretHousing_{sx}", (0.28 + level * 0.04, 0.44 + level * 0.06, 0.16), loc=(bx, by + 0.08, 0.34), mat=m_gold, bevel=0.02, outline=ol * 0.8)
            barrels = [-0.065, 0.065] if level < 3 else [-0.10, 0.0, 0.10]
            for bi, boff in enumerate(barrels):
                add_cylinder(f"Barrel_{sx}_{bi}", radius=0.034 + level * 0.006, depth=0.76 + level * 0.18, vertices=10, loc=(bx + boff, by + 0.52 + level * 0.08, 0.35), rot=(math.radians(90), 0, 0), mat=m_steel, bevel=0.006, outline=ol * 0.6)
                add_cylinder(f"Muzzle_{sx}_{bi}", radius=0.028, depth=0.14, vertices=10, loc=(bx + boff, by + 0.90 + level * 0.16, 0.35), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.004)
    elif family == "missile":
        for sx in (-1, 1):
            px = sx * (1.36 + level * 0.14)
            add_box(f"Pod_{sx}", (0.34 + level * 0.05, 0.86 + level * 0.12, 0.22), loc=(px, -0.26, 0.18), mat=m_gold, bevel=0.022, outline=ol * 0.85)
            for r in range(level + 1):
                add_cone(f"Tip_{sx}_{r}", radius1=0.052, radius2=0.01, depth=0.22, vertices=8, loc=(px + sx * (-0.07 + r * 0.055), 0.24 + level * 0.06, 0.22), rot=(math.radians(-90), 0, 0), mat=m_glow, bevel=0.004)
    elif family == "shield":
        m_arc = make_pbr_material("ShieldArc", (*srgb_lin(*tier_glow), 1.0), metallic=0.0, roughness=0.1, emission=(*srgb_lin(*tier_glow), 1.0), emission_strength=3.6, alpha=0.52)
        bpy.ops.mesh.primitive_torus_add(major_radius=2.28 + level * 0.18, minor_radius=0.036 + level * 0.01, major_segments=48, minor_segments=12, location=(0, 0.05, 0.08))
        bpy.context.active_object.data.materials.append(m_arc)
        for angle_deg in (38, 142, 218, 322):
            rad = math.radians(angle_deg)
            add_cylinder(f"Emitter_{angle_deg}", radius=0.12 + level * 0.02, depth=0.16, vertices=6, loc=(math.cos(rad) * (1.28 + level * 0.08), math.sin(rad) * (1.28 + level * 0.08), 0.26), mat=m_glow, bevel=0.012, outline=ol * 0.65)
    elif family == "mining":
        for sx in (-1, 1):
            add_box(f"DrillArm_{sx}", (0.14, 0.92 + level * 0.16, 0.16), loc=(sx * (0.42 + level * 0.06), 1.48 + level * 0.10, 0.16), rot=(0, 0, sx * math.radians(10)), mat=m_gold, bevel=0.018, outline=ol * 0.8)
            add_cone(f"LaserTip_{sx}", radius1=0.09 + level * 0.018, radius2=0.018, depth=0.32, vertices=8, loc=(sx * (0.33 + level * 0.05), 2.00 + level * 0.18, 0.18), rot=(math.radians(-90), 0, 0), mat=m_glow, bevel=0.006)
    elif family == "armor":
        for sx in (-1, 1):
            add_box(f"FlankPlate_{sx}", (0.26 + level * 0.04, 1.48 + level * 0.18, 0.20), loc=(sx * (1.10 + level * 0.10), -0.22, 0.18), rot=(0, 0, sx * math.radians(-12)), mat=m_steel, bevel=0.025, outline=ol * 0.85)
            add_box(f"PlateTrim_{sx}", (0.06, 1.18 + level * 0.16, 0.06), loc=(sx * (1.10 + level * 0.10), -0.22, 0.31), rot=(0, 0, sx * math.radians(-12)), mat=m_glow, bevel=0.006)
    elif family == "engine":
        for sx in (-1, 1):
            ex = sx * (0.82 + level * 0.12)
            build_turbine_nozzle(f"BoostEng_{sx}", (ex, -1.68 - level * 0.08, 0.04), 0.20 + level * 0.03, 0.92 + level * 0.14, m_dark, m_steel, m_glow, ol)
            add_cone(f"Plume_{sx}", radius1=0.14 + level * 0.03, radius2=0.01, depth=0.68 + level * 0.22, vertices=12, loc=(ex, -2.38 - level * 0.20, 0.04), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.004)
    elif family == "radar":
        add_cylinder("RadarBase", radius=0.20 + level * 0.04, depth=0.14, vertices=16, loc=(0, -0.78, 0.54), mat=m_gold, bevel=0.018, outline=ol * 0.75)
        add_cylinder("RadarRing", radius=0.34 + level * 0.08, depth=0.06, vertices=24, loc=(0, -0.78, 0.64), mat=m_glow, bevel=0.008)
    elif family == "drone":
        offsets = [(-2.25, 0.35), (2.25, 0.35)]
        if level >= 2:
            offsets += [(-2.55, -0.85), (2.55, -0.85)]
        if level >= 3:
            offsets += [(-1.75, 1.48), (1.75, 1.48)]
        for i, (dx, dy) in enumerate(offsets):
            # Mini starfighter escort drones instead of plain hexagons!
            add_cone(f"DroneHull_{i}", radius1=0.16, radius2=0.03, depth=0.42, vertices=6, loc=(dx, dy, 0.28), rot=(math.radians(-90), 0, 0), mat=m_steel, bevel=0.012, outline=ol * 0.7)
            add_box(f"DroneWing_{i}", (0.44, 0.16, 0.06), loc=(dx, dy - 0.06, 0.26), mat=m_gold, bevel=0.008)
            add_cylinder(f"DroneCore_{i}", radius=0.075, depth=0.14, vertices=12, loc=(dx, dy - 0.18, 0.28), rot=(math.radians(90), 0, 0), mat=m_glow, bevel=0.006)

    render_to(os.path.join(OUT_DIR, f"mod_{family}_{level}.png"))


def bake_all_ships():
    print("=== BAKING NEXT-GEN SCULPTED 3D STARSHIPS (10 TIERS + 8 MODULAR FAMILIES) ===")
    for t in range(1, 11):
        build_hull_tier(t)
    for fam in ("turret", "missile", "shield", "mining", "armor", "engine", "radar", "drone"):
        for lvl in (1, 2, 3):
            build_modular_attachment(fam, lvl)
    print("=== NEXT-GEN STARSHIP BAKE COMPLETE ===")


if __name__ == "__main__":
    bake_all_ships()
