"""
NEXT-GEN 2026 AAA SCI-FI BRIDGE HUD GUI BAKE (Blender 5.3)!
Replaces flat opaque 90s grey rectangles with sleek, deep obsidian-sapphire translucent aerospace frames,
milled gunmetal-titanium chamfered rails, luminous optical-fiber edge inlays (cyan / sovereign gold / crimson),
angular corner gusset brackets, sculpted bevel-glow buttons, sleek segmented progress bezels, and hexagonal badges!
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
    make_pbr_material,
    make_cel_material,
    add_box,
    add_cylinder,
    add_prism_polygon,
    render_to,
)

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "gui"))


def srgb_to_lin(r, g, b):
    return (r ** 2.2, g ** 2.2, b ** 2.2)


def make_chamfered_rect(w, h, c):
    hw, hh = w / 2.0, h / 2.0
    return [
        (-hw + c, -hh), (hw - c, -hh), (hw, -hh + c), (hw, hh - c),
        (hw - c, hh), (-hw + c, hh), (-hw, hh - c), (-hw, -hh + c),
    ]


def build_scifi_hud_panel(filename, res_x, res_y, accent_rgb, inner_rgb=(0.025, 0.042, 0.075), chamfer=0.28, border_t=0.095, fill_alpha=0.72):
    aspect = res_x / float(res_y)
    ortho_h = 4.2
    ortho_w = ortho_h * aspect
    reset_scene(res_x=res_x, res_y=res_y, ortho_scale=max(ortho_w, ortho_h), cam_pos=(0, 0, 9.4))

    w = ortho_w * 0.96
    h = ortho_h * 0.96
    hw, hh = w / 2.0, h / 2.0

    # Translucent deep sapphire-obsidian cockpit glass interior (lets painted space nebula glow softly through!)
    mat_glass = make_pbr_material("HudGlass", (*inner_rgb, 1.0), metallic=0.12, roughness=0.28, alpha=fill_alpha)
    # Brushed aerospace dark titanium bezel rails
    mat_rail = make_pbr_material("HudTitanium", (*srgb_to_lin(0.11, 0.16, 0.24), 1.0), metallic=0.52, roughness=0.26)
    mat_bracket = make_cel_material("HudBracket", srgb_to_lin(0.18, 0.27, 0.40), shadow_mult=0.52, highlight_boost=1.32)
    # Glowing optical-fiber trim inlay
    mat_accent = make_pbr_material(
        "HudAccent",
        (*accent_rgb, 1.0),
        metallic=0.1,
        roughness=0.15,
        emission=(*accent_rgb, 1.0),
        emission_strength=3.6,
    )

    # Frosted deep-glass backplate
    add_prism_polygon("GlassCore", make_chamfered_rect(w - 0.05, h - 0.05, chamfer), depth=0.06, loc=(0, 0, -0.05), mat=mat_glass, bevel=0.01)

    # Precision milled perimeter titanium rails
    rail_w = max(0.3, w - chamfer * 1.85)
    rail_h = max(0.3, h - chamfer * 1.85)
    add_box("TopRail", (rail_w, border_t, 0.12), loc=(0, hh - border_t * 0.5, 0.04), mat=mat_rail, bevel=0.014)
    add_box("BotRail", (rail_w, border_t, 0.12), loc=(0, -hh + border_t * 0.5, 0.04), mat=mat_rail, bevel=0.014)
    add_box("LeftRail", (border_t, rail_h, 0.12), loc=(-hw + border_t * 0.5, 0, 0.04), mat=mat_rail, bevel=0.014)
    add_box("RightRail", (border_t, rail_h, 0.12), loc=(hw - border_t * 0.5, 0, 0.04), mat=mat_rail, bevel=0.014)

    # Angular beveled corner armor gussets + glowing micro corner ticks
    cs = chamfer * 1.08
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx = sx * (hw - cs * 0.42)
            cy = sy * (hh - cs * 0.42)
            add_box(f"Gusset_{sx}_{sy}", (cs * 0.92, cs * 0.24, 0.15), loc=(cx, cy, 0.07), rot=(0, 0, math.radians(-45 * sx * sy)), mat=mat_bracket, bevel=0.014)
            add_box(f"CornerPip_{sx}_{sy}", (cs * 0.54, 0.045, 0.06), loc=(cx, cy, 0.14), rot=(0, 0, math.radians(-45 * sx * sy)), mat=mat_accent, bevel=0.005)

    # Luminous optical-fiber top bar + subtle bottom energy hairline
    add_box("TopFiber", (w - chamfer * 2.3, 0.038, 0.05), loc=(0, hh - border_t * 0.42, 0.12), mat=mat_accent, bevel=0.004)
    add_box("BotFiber", (min(w * 0.48, w - chamfer * 2.5), 0.024, 0.04), loc=(0, -hh + border_t * 0.42, 0.11), mat=mat_accent, bevel=0.004)

    render_to(os.path.join(OUT_DIR, filename))


def build_scifi_button(filename, body_rgb, rim_rgb, glow_rgb):
    reset_scene(res_x=384, res_y=96, ortho_scale=4.2, cam_pos=(0, 0, 8.2))
    w, h = 4.04, 0.92
    mat_rim = make_cel_material("BtnRim", rim_rgb, shadow_mult=0.52, highlight_boost=1.30)
    mat_body = make_cel_material("BtnBody", body_rgb, shadow_mult=0.55, highlight_boost=1.25)
    mat_glow = make_pbr_material("BtnGlow", (*glow_rgb, 1.0), metallic=0.1, roughness=0.14, emission=(*glow_rgb, 1.0), emission_strength=3.6)

    # Chamfered tactical aerospace button housing
    add_prism_polygon("Outer", make_chamfered_rect(w, h, 0.18), depth=0.14, loc=(0, 0, 0), mat=mat_rim, bevel=0.018)
    add_prism_polygon("Inner", make_chamfered_rect(w - 0.12, h - 0.12, 0.13), depth=0.20, loc=(0, 0, 0.04), mat=mat_body, bevel=0.022)
    # Crisp luminous top bevel light-bar + left/right tactical wing pips
    add_box("TopLight", (w - 0.56, 0.045, 0.04), loc=(0, h * 0.37, 0.16), mat=mat_glow, bevel=0.006)
    for sx in (-1, 1):
        add_box(f"SidePip_{sx}", (0.06, h * 0.38, 0.06), loc=(sx * (w * 0.45), 0, 0.14), mat=mat_glow, bevel=0.006)
    render_to(os.path.join(OUT_DIR, filename))


def build_rare_drop_card():
    reset_scene(res_x=768, res_y=224, ortho_scale=6.4, cam_pos=(0, 0, 9.0))
    w, h = 6.1, 1.72
    mat_obs = make_pbr_material("RareObs", (*srgb_to_lin(0.05, 0.07, 0.13), 1.0), metallic=0.25, roughness=0.35, alpha=0.92)
    mat_gold = make_cel_material("RareGold", srgb_to_lin(0.95, 0.74, 0.22), shadow_mult=0.52, highlight_boost=1.32)
    mat_glow = make_pbr_material("RareGlow", (*srgb_to_lin(1.0, 0.84, 0.32), 1.0), emission=(*srgb_to_lin(1.0, 0.84, 0.32), 1.0), emission_strength=3.8)

    add_prism_polygon("RareOuter", make_chamfered_rect(w, h, 0.30), depth=0.16, loc=(0, 0, 0), mat=mat_gold, bevel=0.024)
    add_prism_polygon("RareInner", make_chamfered_rect(w - 0.16, h - 0.16, 0.24), depth=0.20, loc=(0, 0, 0.04), mat=mat_obs, bevel=0.02)
    add_box("TopGold", (w * 0.70, 0.045, 0.05), loc=(0, h * 0.42, 0.16), mat=mat_glow, bevel=0.006)
    add_box("BotGold", (w * 0.54, 0.036, 0.05), loc=(0, -h * 0.42, 0.16), mat=mat_glow, bevel=0.006)
    render_to(os.path.join(OUT_DIR, "rare_drop_card.png"))


def build_progress_bezel():
    reset_scene(res_x=512, res_y=64, ortho_scale=5.2, cam_pos=(0, 0, 8))
    w, h = 5.06, 0.54
    mat_steel = make_pbr_material("BarSteel", (*srgb_to_lin(0.16, 0.23, 0.34), 1.0), metallic=0.50, roughness=0.26)
    mat_ch = make_pbr_material("BarCh", (*srgb_to_lin(0.03, 0.05, 0.09), 1.0), metallic=0.1, roughness=0.5, alpha=0.88)
    mat_cyan = make_pbr_material("BarCyan", (*srgb_to_lin(0.22, 0.84, 0.98), 1.0), emission=(*srgb_to_lin(0.22, 0.84, 0.98), 1.0), emission_strength=3.2)

    add_prism_polygon("Ch", make_chamfered_rect(w - 0.12, h - 0.10, 0.08), depth=0.06, loc=(0, 0, -0.04), mat=mat_ch, bevel=0.01)
    add_box("TopL", (w - 0.24, 0.065, 0.14), loc=(0, h * 0.5 - 0.035, 0.04), mat=mat_steel, bevel=0.012)
    add_box("BotL", (w - 0.24, 0.065, 0.14), loc=(0, -h * 0.5 + 0.035, 0.04), mat=mat_steel, bevel=0.012)
    add_box("CapL", (0.14, h, 0.18), loc=(-w * 0.5 + 0.07, 0, 0.06), mat=mat_steel, bevel=0.016)
    add_box("CapR", (0.14, h, 0.18), loc=(w * 0.5 - 0.07, 0, 0.06), mat=mat_cyan, bevel=0.016)
    render_to(os.path.join(OUT_DIR, "progress_bezel.png"))


def build_hex_badge():
    reset_scene(res_x=256, res_y=256, ortho_scale=3.2, cam_pos=(0, 0, 8))
    mat_outer = make_cel_material("HexOuter", srgb_to_lin(0.18, 0.26, 0.38), shadow_mult=0.5, highlight_boost=1.28)
    mat_ring = make_pbr_material("HexRing", (*srgb_to_lin(0.22, 0.86, 1.0), 1.0), emission=(*srgb_to_lin(0.22, 0.86, 1.0), 1.0), emission_strength=3.4)
    mat_core = make_pbr_material("HexCore", (*srgb_to_lin(0.04, 0.07, 0.13), 1.0), metallic=0.25, roughness=0.4)

    add_cylinder("HexOuter", radius=1.44, depth=0.22, vertices=6, loc=(0, 0, 0), rot=(0, 0, math.radians(30)), mat=mat_outer, bevel=0.04)
    add_cylinder("HexRing", radius=1.24, depth=0.26, vertices=6, loc=(0, 0, 0.03), rot=(0, 0, math.radians(30)), mat=mat_ring, bevel=0.02)
    add_cylinder("HexInner", radius=1.10, depth=0.30, vertices=6, loc=(0, 0, 0.05), rot=(0, 0, math.radians(30)), mat=mat_core, bevel=0.03)
    render_to(os.path.join(OUT_DIR, "hex_badge.png"))


def bake_all_gui():
    print("=== BAKING NEXT-GEN 2026 SCI-FI AEROSPACE TITANIUM-GLASS GUI ===")
    build_scifi_hud_panel("panel_frame.png", 512, 512, accent_rgb=srgb_to_lin(0.22, 0.84, 0.98), inner_rgb=srgb_to_lin(0.055, 0.082, 0.135), chamfer=0.28, border_t=0.09, fill_alpha=0.72)
    build_scifi_hud_panel("panel_frame_gold.png", 512, 512, accent_rgb=srgb_to_lin(0.96, 0.74, 0.24), inner_rgb=srgb_to_lin(0.085, 0.075, 0.095), chamfer=0.28, border_t=0.095, fill_alpha=0.76)
    build_scifi_hud_panel("panel_frame_danger.png", 512, 512, accent_rgb=srgb_to_lin(0.96, 0.28, 0.34), inner_rgb=srgb_to_lin(0.11, 0.055, 0.082), chamfer=0.28, border_t=0.095, fill_alpha=0.76)
    build_scifi_hud_panel("card_frame.png", 384, 384, accent_rgb=srgb_to_lin(0.24, 0.78, 0.96), inner_rgb=srgb_to_lin(0.058, 0.088, 0.145), chamfer=0.24, border_t=0.085, fill_alpha=0.70)
    build_scifi_hud_panel("slot_frame.png", 192, 192, accent_rgb=srgb_to_lin(0.24, 0.76, 0.94), inner_rgb=srgb_to_lin(0.045, 0.072, 0.120), chamfer=0.22, border_t=0.12, fill_alpha=0.74)
    build_scifi_hud_panel("header_bar.png", 1024, 96, accent_rgb=srgb_to_lin(0.92, 0.72, 0.24), inner_rgb=srgb_to_lin(0.045, 0.072, 0.122), chamfer=0.16, border_t=0.11, fill_alpha=0.84)
    build_rare_drop_card()
    build_scifi_button("btn_primary.png", body_rgb=srgb_to_lin(0.10, 0.46, 0.32), rim_rgb=srgb_to_lin(0.16, 0.68, 0.48), glow_rgb=srgb_to_lin(0.24, 0.96, 0.66))
    build_scifi_button("btn_danger.png", body_rgb=srgb_to_lin(0.56, 0.14, 0.20), rim_rgb=srgb_to_lin(0.80, 0.24, 0.30), glow_rgb=srgb_to_lin(1.0, 0.36, 0.42))
    build_scifi_button("btn_gold.png", body_rgb=srgb_to_lin(0.62, 0.42, 0.12), rim_rgb=srgb_to_lin(0.90, 0.68, 0.22), glow_rgb=srgb_to_lin(1.0, 0.84, 0.34))
    build_progress_bezel()
    build_hex_badge()
    print("=== NEXT-GEN SCI-FI GUI BAKE COMPLETE ===")


if __name__ == "__main__":
    bake_all_gui()
