"""
STARWRIGHT — Phase 5 Planetary Landing & 3D Hex-Grid Stronghold Builder
AAA Studio-Lit Isometric PBR Blender 5.3 Asset Baking Pipeline (v2 — High-Detail Sculpt + Paneling).

Bakes 19 rich, architectural miniature sci-fi assets (512x512 RGBA PNG -> WebP) into:
  public/assets/baked/stronghold/

Key visual upgrades:
- Rich procedural sci-fi hull paneling (Brick + Voronoi + Noise micro-bump + AO crevice darkening)
- Saturated, non-blown-out emissives under Standard view transform (vivid cyan, amber-gold, crimson, emerald)
- Dramatic 3-point aerospace miniature studio lighting (deep shadows, metallic bevel rim highlights)
- High-detail multi-part architecture: trusses, pipes, recoil housings, sloped armor cheeks, muzzle brakes,
  hydraulic leg joints, solar arrays, landing-pad rings, and terraced geological hex cliffs!
"""
import math
import os
import sys
import bpy
import bmesh

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(ROOT, "public", "assets", "baked", "stronghold")

ISO_CAM_ELEV_DEG = 56.0
RES_PX = 512


def enable_best_render_engine(scene):
    engines = [item.identifier for item in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        if eng in engines:
            scene.render.engine = eng
            break
    if scene.render.engine in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        if hasattr(scene.eevee, 'taa_render_samples'):
            scene.eevee.taa_render_samples = 40
        if hasattr(scene.eevee, 'use_gtao'):
            scene.eevee.use_gtao = True
        if hasattr(scene.eevee, 'gtao_distance'):
            scene.eevee.gtao_distance = 0.65
        if hasattr(scene.eevee, 'use_raytracing'):
            scene.eevee.use_raytracing = True


def reset_iso_scene(ortho_scale=2.68, target_z=0.32, res=RES_PX):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    enable_best_render_engine(scene)

    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.film_transparent = True

    try:
        scene.view_settings.view_transform = 'Standard'
        scene.view_settings.look = 'None'
    except Exception:
        pass
    scene.view_settings.exposure = -0.04
    scene.view_settings.gamma = 1.0

    # Deep dramatic night-orbital ambient so dark metal creases pop with rich contrast
    world = bpy.data.worlds.new("StrongholdStudio")
    scene.world = world
    if world.node_tree:
        bg = world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs[0].default_value = (0.06, 0.11, 0.22, 1.0)
            bg.inputs[1].default_value = 0.30

    cam_data = bpy.data.cameras.new("IsoCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0
    cam_obj = bpy.data.objects.new("IsoCam", cam_data)
    scene.collection.objects.link(cam_obj)

    dist = 14.0
    elev = math.radians(ISO_CAM_ELEV_DEG)
    cam_obj.location = (0.0, -dist * math.sin(elev), target_z + dist * math.cos(elev))
    cam_obj.rotation_euler = (elev, 0.0, 0.0)
    scene.camera = cam_obj

    def add_sun(name, rot_deg, energy, color, angle_deg=2.5):
        ld = bpy.data.lights.new(name=name, type='SUN')
        ld.energy = energy
        ld.color = color
        ld.angle = math.radians(angle_deg)
        lo = bpy.data.objects.new(name=name, object_data=ld)
        scene.collection.objects.link(lo)
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        return lo

    # Dramatic studio key + subtle cool fill + razor cyan backlight rim
    add_sun("KeySun", (40, -32, 30), energy=3.9, color=(1.0, 0.95, 0.88), angle_deg=3.0)
    add_sun("CoolFill", (58, 48, -32), energy=0.85, color=(0.38, 0.68, 1.0), angle_deg=12.0)
    add_sun("RimSun", (-44, 14, 168), energy=2.3, color=(0.24, 0.86, 1.0), angle_deg=4.5)
    return scene


# ==================== PROCEDURAL AAA SCI-FI PBR MATERIALS ====================

def make_panel_pbr(
    name,
    base_rgb,
    dark_rgb=None,
    metallic=0.58,
    roughness=0.34,
    panel_scale=6.5,
    bump_strength=0.22,
    coat=0.18,
    is_rock=False,
):
    """Sci-fi armored hull paneling (or faceted rock strata) with AO crevices + bump."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.14

    tc = nt.nodes.new("ShaderNodeTexCoord")

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = panel_scale * 1.9
    noise.inputs["Detail"].default_value = 7.0
    noise.inputs["Roughness"].default_value = 0.64
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    if is_rock:
        pat = nt.nodes.new("ShaderNodeTexVoronoi")
        pat.feature = 'DISTANCE_TO_EDGE'
        pat.inputs["Scale"].default_value = panel_scale
        nt.links.new(tc.outputs["Object"], pat.inputs["Vector"])
        pat_out = pat.outputs["Distance"]
    else:
        pat = nt.nodes.new("ShaderNodeTexBrick")
        pat.inputs["Scale"].default_value = panel_scale
        pat.inputs["Mortar Size"].default_value = 0.032
        pat.inputs["Mortar Smooth"].default_value = 0.15
        pat.inputs["Color1"].default_value = (1.0, 1.0, 1.0, 1.0)
        pat.inputs["Color2"].default_value = (0.78, 0.80, 0.84, 1.0)
        pat.inputs["Mortar"].default_value = (0.12, 0.14, 0.18, 1.0)
        nt.links.new(tc.outputs["Object"], pat.inputs["Vector"])
        pat_out = pat.outputs["Fac"]

    # Mix base & dark grime tones using procedural noise
    c1 = (*base_rgb, 1.0)
    c2 = (*(dark_rgb if dark_rgb else (base_rgb[0] * 0.56, base_rgb[1] * 0.60, base_rgb[2] * 0.68)), 1.0)
    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = 'RGBA'
    mix_col.inputs["A"].default_value = c1
    mix_col.inputs["B"].default_value = c2
    nt.links.new(noise.outputs["Fac"], mix_col.inputs["Factor"])

    # Darken panel seam mortar lines / rock cracks into Base Color
    seam_ramp = nt.nodes.new("ShaderNodeValToRGB")
    seam_ramp.color_ramp.elements[0].position = 0.04 if is_rock else 0.02
    seam_ramp.color_ramp.elements[0].color = (0.35, 0.38, 0.44, 1.0)
    seam_ramp.color_ramp.elements[1].position = 0.16 if is_rock else 0.18
    seam_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(pat_out, seam_ramp.inputs["Fac"])

    mul_seam = nt.nodes.new("ShaderNodeMix")
    mul_seam.data_type = 'RGBA'
    mul_seam.blend_type = 'MULTIPLY'
    mul_seam.inputs["Factor"].default_value = 0.65 if is_rock else 0.45
    nt.links.new(mix_col.outputs["Result"], mul_seam.inputs["A"])
    nt.links.new(seam_ramp.outputs["Color"], mul_seam.inputs["B"])

    # Ambient Occlusion crevice darkening
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 12
    ao.inputs["Distance"].default_value = 0.55
    nt.links.new(mul_seam.outputs["Result"], ao.inputs["Color"])

    mul_ao = nt.nodes.new("ShaderNodeMix")
    mul_ao.data_type = 'RGBA'
    mul_ao.blend_type = 'MULTIPLY'
    mul_ao.inputs["Factor"].default_value = 0.72
    nt.links.new(mul_seam.outputs["Result"], mul_ao.inputs["A"])
    nt.links.new(ao.outputs["AO"], mul_ao.inputs["B"])
    nt.links.new(mul_ao.outputs["Result"], bsdf.inputs["Base Color"])

    # Roughness variation
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.25
    rmap.inputs["From Max"].default_value = 0.75
    rmap.inputs["To Min"].default_value = max(0.08, roughness - 0.10)
    rmap.inputs["To Max"].default_value = min(0.94, roughness + 0.16)
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])

    # Combined seam + micro-grain bump
    bump_add = nt.nodes.new("ShaderNodeMath")
    bump_add.operation = 'MULTIPLY_ADD'
    bump_add.inputs[1].default_value = 0.55
    nt.links.new(noise.outputs["Fac"], bump_add.inputs[0])
    nt.links.new(pat_out, bump_add.inputs[2])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.024
    nt.links.new(bump_add.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_vivid_emissive(name, rgb, strength=1.18, alpha=1.0):
    """Saturated jewel-tone emissive under Standard transform (NEVER washes out to pale white/pink!)."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (rgb[0] * 0.75, rgb[1] * 0.75, rgb[2] * 0.75, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.12
    bsdf.inputs["Roughness"].default_value = 0.16
    if "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1.0)
    if "Emission Strength" in bsdf.inputs:
        bsdf.inputs["Emission Strength"].default_value = strength
    if alpha < 1.0 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            mat.blend_method = 'BLEND'
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def palette():
    return {
        "hull_light": make_panel_pbr("HullLight", (0.48, 0.56, 0.67), (0.31, 0.39, 0.50), metallic=0.62, roughness=0.32, panel_scale=5.8, bump_strength=0.16, coat=0.25),
        "hull_mid": make_panel_pbr("HullMid", (0.20, 0.28, 0.39), (0.11, 0.17, 0.26), metallic=0.68, roughness=0.36, panel_scale=6.2, bump_strength=0.18, coat=0.15),
        "hull_dark": make_panel_pbr("HullDark", (0.08, 0.12, 0.19), (0.04, 0.06, 0.11), metallic=0.74, roughness=0.44, panel_scale=7.5, bump_strength=0.18),
        "steel": make_panel_pbr("Steel", (0.34, 0.40, 0.49), (0.20, 0.25, 0.33), metallic=0.86, roughness=0.26, panel_scale=8.0, bump_strength=0.14),
        "gold_trim": make_panel_pbr("GoldTrim", (0.95, 0.68, 0.16), (0.64, 0.42, 0.07), metallic=0.90, roughness=0.22, panel_scale=9.0, bump_strength=0.10, coat=0.35),
        "hazard": make_panel_pbr("HazardAmber", (0.94, 0.52, 0.06), (0.64, 0.30, 0.02), metallic=0.30, roughness=0.36, panel_scale=7.0, bump_strength=0.14),
        "crimson": make_panel_pbr("CrimsonArmor", (0.70, 0.10, 0.15), (0.38, 0.04, 0.07), metallic=0.64, roughness=0.32, panel_scale=6.5, bump_strength=0.18, coat=0.28),
        "solar_cell": make_panel_pbr("SolarCell", (0.06, 0.22, 0.46), (0.03, 0.12, 0.28), metallic=0.45, roughness=0.16, panel_scale=14.0, bump_strength=0.14, coat=0.55),
        "glass": make_vivid_emissive("CanopyGlass", (0.08, 0.62, 0.92), strength=0.85),
        "glow_cyan": make_vivid_emissive("GlowCyan", (0.06, 0.78, 1.0), strength=1.18),
        "glow_gold": make_vivid_emissive("GlowGold", (1.0, 0.68, 0.08), strength=1.22),
        "glow_emerald": make_vivid_emissive("GlowEmerald", (0.08, 0.88, 0.46), strength=1.16),
        "glow_orange": make_vivid_emissive("GlowOrange", (1.0, 0.34, 0.04), strength=1.28),
        "glow_red": make_vivid_emissive("GlowRed", (1.0, 0.10, 0.16), strength=1.22),
        "glow_violet": make_vivid_emissive("GlowViolet", (0.62, 0.26, 1.0), strength=1.20),
    }


# ==================== GEOMETRY HELPERS ====================

def add_bevel(obj, width=0.020, segments=2):
    mod = obj.modifiers.new("Bevel", 'BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(30)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def add_hex_prism(name, radius=0.96, height=0.26, z_bottom=0.0, mat=None, bevel=0.024):
    """Flat-top hex prism aligned cleanly to axial isometric grid."""
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=6,
        radius=radius,
        depth=height,
        location=(0.0, 0.0, z_bottom + height * 0.5),
        rotation=(0.0, 0.0, math.radians(30)),
    )
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_box(name, size=(0.5, 0.5, 0.5), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.016):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_cyl(name, r=0.2, h=0.5, verts=24, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.014):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_cone(name, r1=0.3, r2=0.1, h=0.5, verts=16, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.014):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_torus(name, major_r=0.45, minor_r=0.08, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r,
        minor_radius=minor_r,
        major_segments=36,
        minor_segments=14,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    for p in obj.data.polygons:
        p.use_smooth = True
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_sphere(name, r=0.25, segs=24, rings=14, loc=(0, 0, 0), scale=(1, 1, 1), mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    for p in obj.data.polygons:
        p.use_smooth = True
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_crystal_shard(name, r=0.12, h=0.45, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r, radius2=r * 0.12, depth=h, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    add_bevel(obj, width=0.008, segments=1)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_rock_cluster(prefix, specs, mat):
    for idx, (loc, scale, seed) in enumerate(specs):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=loc)
        obj = bpy.context.active_object
        obj.name = f"{prefix}_{idx}"
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        for v in bm.verts:
            d = 0.80 + 0.36 * abs(math.sin(v.co.x * 3.9 + v.co.y * 5.3 + v.co.z * 3.1 + seed))
            v.co.x *= scale[0] * d
            v.co.y *= scale[1] * d
            v.co.z *= scale[2] * d
            if v.co.z < -scale[2] * 0.35:
                v.co.z = -scale[2] * 0.35
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(obj.data)
        bm.free()
        if mat:
            obj.data.materials.append(mat)


def add_building_pad(pal, glow_mat=None):
    """Multi-tiered heavy aerospace hex foundation with armored bumper ribs, gold corner bolts & status strips."""
    add_hex_prism("PadBase", radius=0.84, height=0.10, z_bottom=0.0, mat=pal["hull_dark"], bevel=0.018)
    add_hex_prism("PadDeck", radius=0.75, height=0.055, z_bottom=0.095, mat=pal["hull_mid"], bevel=0.012)
    add_hex_prism("PadInset", radius=0.62, height=0.02, z_bottom=0.145, mat=pal["hull_dark"], bevel=0.005)
    for k in range(6):
        a = math.radians(30 + k * 60)
        x = math.cos(a) * 0.72
        y = math.sin(a) * 0.72
        add_box(f"Lug_{k}", (0.14, 0.085, 0.11), loc=(x, y, 0.115), rot=(0, 0, a), mat=pal["steel"], bevel=0.01)
        add_cyl(f"Bolt_{k}", r=0.028, h=0.035, verts=8, loc=(math.cos(a) * 0.74, math.sin(a) * 0.74, 0.175), mat=pal["gold_trim"], bevel=0.004)
        if glow_mat:
            sa = math.radians(k * 60)
            add_box(f"EdgeStrip_{k}", (0.20, 0.025, 0.02), loc=(math.cos(sa) * 0.66, math.sin(sa) * 0.66, 0.155), rot=(0, 0, sa + math.pi / 2), mat=glow_mat, bevel=0.003)


def render_asset(filename):
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, filename)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"[STRONGHOLD_BAKE] -> {path}")


# ==================== 1. STRATIFIED BIOME HEX TERRAIN TILES (5) ====================

def bake_biome_hexes():
    biomes = [
        ("hex_frontier.png", (0.22, 0.25, 0.31), (0.11, 0.13, 0.18), (0.34, 0.29, 0.25), (0.94, 0.56, 0.12), "frontier"),
        ("hex_cryo.png", (0.16, 0.42, 0.64), (0.07, 0.20, 0.36), (0.42, 0.76, 0.92), (0.08, 0.80, 1.0), "cryo"),
        ("hex_solar.png", (0.20, 0.13, 0.13), (0.09, 0.06, 0.07), (0.36, 0.18, 0.13), (1.0, 0.38, 0.05), "solar"),
        ("hex_emerald.png", (0.12, 0.32, 0.26), (0.06, 0.17, 0.15), (0.18, 0.48, 0.34), (0.08, 0.88, 0.46), "emerald"),
        ("hex_void.png", (0.14, 0.12, 0.26), (0.06, 0.06, 0.14), (0.24, 0.20, 0.42), (0.64, 0.28, 1.0), "void"),
    ]

    for fname, top_rgb, cliff_rgb, rock_rgb, accent_rgb, kind in biomes:
        reset_iso_scene(ortho_scale=2.55, target_z=0.14)
        cliff_mat = make_panel_pbr("Cliff", cliff_rgb, (cliff_rgb[0] * 0.5, cliff_rgb[1] * 0.5, cliff_rgb[2] * 0.58), metallic=0.18, roughness=0.74, panel_scale=4.2, bump_strength=0.38, is_rock=True)
        strata_mat = make_panel_pbr("Strata", (cliff_rgb[0] * 1.35, cliff_rgb[1] * 1.35, cliff_rgb[2] * 1.40), cliff_rgb, metallic=0.22, roughness=0.66, panel_scale=5.5, bump_strength=0.30, is_rock=True)
        top_mat = make_panel_pbr("TopDeck", top_rgb, cliff_rgb, metallic=0.26 if kind != "void" else 0.58, roughness=0.52 if kind != "cryo" else 0.22, panel_scale=4.8, bump_strength=0.26, coat=0.40 if kind == "cryo" else 0.08, is_rock=(kind != "void"))
        rock_mat = make_panel_pbr("Rock", rock_rgb, cliff_rgb, metallic=0.22, roughness=0.60, panel_scale=7.0, bump_strength=0.32, is_rock=True)
        trim_glow = make_vivid_emissive("BiomeGlow", accent_rgb, strength=1.08)

        # 3-layer geological terraced hex cliff plinth!
        add_hex_prism("CliffBottom", radius=0.985, height=0.12, z_bottom=0.0, mat=cliff_mat, bevel=0.020)
        add_hex_prism("CliffMid", radius=0.965, height=0.10, z_bottom=0.11, mat=strata_mat, bevel=0.018)
        add_hex_prism("TopPlate", radius=0.935, height=0.075, z_bottom=0.20, mat=top_mat, bevel=0.022)

        if kind == "frontier":
            add_rock_cluster("R", [((-0.54, 0.34, 0.28), (0.14, 0.11, 0.07), 1.1), ((0.56, -0.26, 0.28), (0.12, 0.10, 0.06), 2.3)], rock_mat)
            add_torus("CraterRim", major_r=0.22, minor_r=0.028, loc=(-0.22, -0.32, 0.275), mat=strata_mat)
            add_box("MineralSeam", (0.28, 0.032, 0.02), loc=(0.38, 0.34, 0.275), rot=(0, 0, -0.5), mat=trim_glow, bevel=0.004)
        elif kind == "cryo":
            add_crystal_shard("Ice1", r=0.065, h=0.22, loc=(-0.54, 0.32, 0.34), rot=(0.16, 0.22, 0.4), mat=trim_glow)
            add_crystal_shard("Ice2", r=0.050, h=0.15, loc=(-0.44, 0.38, 0.31), rot=(-0.12, -0.18, 1.2), mat=rock_mat)
            add_crystal_shard("Ice3", r=0.055, h=0.17, loc=(0.56, -0.22, 0.32), rot=(0.2, -0.1, 2.0), mat=trim_glow)
            add_box("FrostCrack", (0.38, 0.03, 0.02), loc=(-0.10, -0.36, 0.275), rot=(0, 0, 0.3), mat=trim_glow, bevel=0.004)
        elif kind == "solar":
            add_box("Crack1", (0.44, 0.042, 0.025), loc=(-0.38, 0.30, 0.275), rot=(0, 0, 0.55), mat=trim_glow, bevel=0.004)
            add_box("Crack2", (0.36, 0.036, 0.025), loc=(0.44, -0.26, 0.275), rot=(0, 0, -0.45), mat=trim_glow, bevel=0.004)
            add_rock_cluster("Obs", [((0.48, 0.32, 0.28), (0.14, 0.10, 0.07), 4.1)], rock_mat)
        elif kind == "emerald":
            add_rock_cluster("Moss", [((-0.52, 0.28, 0.28), (0.15, 0.13, 0.07), 5.2), ((0.50, -0.30, 0.28), (0.13, 0.11, 0.06), 6.4)], rock_mat)
            add_cyl("BioPool", r=0.18, h=0.022, verts=18, loc=(0.34, 0.30, 0.275), mat=trim_glow, bevel=0.004)
            add_torus("BioRim", major_r=0.19, minor_r=0.022, loc=(0.34, 0.30, 0.278), mat=rock_mat)
        elif kind == "void":
            for k in range(3):
                a = math.radians(30 + k * 120)
                add_box(f"Conduit_{k}", (0.64, 0.032, 0.022), loc=(math.cos(a) * 0.42, math.sin(a) * 0.42, 0.276), rot=(0, 0, a), mat=trim_glow, bevel=0.003)
            add_hex_prism("InnerInlay", radius=0.40, height=0.022, z_bottom=0.272, mat=rock_mat, bevel=0.006)

        render_asset(fname)


# ==================== 2. SURFACE FEATURE OVERLAYS (4) ====================

def bake_surface_features():
    # 2a. Rich Mineral Outcrop
    reset_iso_scene(ortho_scale=2.55, target_z=0.36)
    pal = palette()
    basalt = make_panel_pbr("VeinRock", (0.14, 0.17, 0.24), (0.06, 0.08, 0.13), metallic=0.35, roughness=0.64, panel_scale=6.0, bump_strength=0.36, is_rock=True)
    add_rock_cluster("OreBase", [
        ((0.0, 0.0, 0.14), (0.54, 0.48, 0.22), 1.3),
        ((-0.36, -0.18, 0.12), (0.28, 0.26, 0.17), 2.7),
        ((0.36, 0.16, 0.13), (0.26, 0.22, 0.17), 3.9),
    ], basalt)
    crystals = [
        ((0.0, 0.02, 0.46), (0.08, -0.10, 0.2), 0.15, 0.66, pal["glow_gold"]),
        ((-0.22, 0.14, 0.36), (-0.22, 0.24, 1.1), 0.11, 0.50, pal["glow_gold"]),
        ((0.22, -0.12, 0.35), (0.24, -0.26, 2.2), 0.11, 0.46, pal["glow_cyan"]),
        ((-0.14, -0.22, 0.29), (0.30, 0.18, 0.7), 0.09, 0.36, pal["gold_trim"]),
        ((0.18, 0.22, 0.31), (-0.26, -0.16, 1.8), 0.09, 0.40, pal["glow_cyan"]),
    ]
    for i, (loc, rot, r, h, mat) in enumerate(crystals):
        add_crystal_shard(f"VeinCrys_{i}", r=r, h=h, loc=loc, rot=rot, mat=mat)
    render_asset("feat_ore_vein.png")

    # 2b. Geothermal Fissure Vent
    reset_iso_scene(ortho_scale=2.55, target_z=0.34)
    pal = palette()
    volc = make_panel_pbr("VolcRock", (0.14, 0.11, 0.13), (0.06, 0.04, 0.06), metallic=0.25, roughness=0.72, panel_scale=5.5, bump_strength=0.40, is_rock=True)
    add_cone("Caldera", r1=0.66, r2=0.32, h=0.42, verts=9, loc=(0, 0, 0.21), mat=volc, bevel=0.024)
    add_torus("CalderaLip", major_r=0.31, minor_r=0.075, loc=(0, 0, 0.42), mat=volc)
    add_cyl("MagmaCore", r=0.26, h=0.08, verts=20, loc=(0, 0, 0.38), mat=pal["glow_orange"], bevel=0.0)
    add_sphere("PlasmaPlume", r=0.14, loc=(0, 0, 0.58), scale=(0.85, 0.85, 1.5), mat=make_vivid_emissive("HeatPlume", (1.0, 0.46, 0.08), strength=1.1, alpha=0.55))
    for k in range(4):
        a = math.radians(k * 90 + 25)
        add_box(f"LavaStrut_{k}", (0.34, 0.055, 0.08), loc=(math.cos(a) * 0.46, math.sin(a) * 0.46, 0.16), rot=(0, 0.38, a), mat=pal["glow_orange"], bevel=0.008)
    render_asset("feat_thermal_vent.png")

    # 2c. Ancient Precursor Vault (Geometric Sci-Fi Octagonal Data Vault)
    reset_iso_scene(ortho_scale=2.55, target_z=0.40)
    pal = palette()
    obsidian = make_panel_pbr("ObsidianVault", (0.10, 0.14, 0.24), (0.04, 0.06, 0.12), metallic=0.80, roughness=0.24, panel_scale=8.0, bump_strength=0.16, coat=0.42)
    add_hex_prism("VaultPlinth", radius=0.78, height=0.14, z_bottom=0.0, mat=obsidian, bevel=0.02)
    add_cyl("VaultDrum", r=0.54, h=0.26, verts=8, loc=(0, 0, 0.24), mat=obsidian, bevel=0.018)
    add_torus("VaultGoldRing", major_r=0.54, minor_r=0.042, loc=(0, 0, 0.36), mat=pal["gold_trim"])
    add_cyl("VaultCore", r=0.28, h=0.30, verts=8, loc=(0, 0, 0.33), mat=pal["glow_cyan"], bevel=0.01)
    for k in range(4):
        a = math.radians(45 + k * 90)
        add_box(f"VaultFin_{k}", (0.14, 0.28, 0.50), loc=(math.cos(a) * 0.50, math.sin(a) * 0.50, 0.35), rot=(0, 0.24, a), mat=pal["hull_light"], bevel=0.015)
        add_box(f"VaultStrip_{k}", (0.04, 0.04, 0.38), loc=(math.cos(a) * 0.56, math.sin(a) * 0.56, 0.36), rot=(0, 0.24, a), mat=pal["glow_cyan"], bevel=0.004)
    # Floating Geometric Gold Data Octahedron + Halo
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.16, location=(0, 0, 0.74))
    octa = bpy.context.active_object
    octa.scale = (0.85, 0.85, 1.35)
    bpy.ops.object.transform_apply(scale=True)
    octa.data.materials.append(pal["glow_gold"])
    add_torus("VaultHalo", major_r=0.24, minor_r=0.02, loc=(0, 0, 0.72), rot=(0.25, 0.2, 0), mat=pal["gold_trim"])
    render_asset("feat_ancient_vault.png")

    # 2d. Uncharted Fog-of-War Tactical Shroud Hex
    reset_iso_scene(ortho_scale=2.55, target_z=0.18)
    shroud_mat = make_panel_pbr("FogShroud", (0.06, 0.10, 0.18), (0.03, 0.05, 0.10), metallic=0.52, roughness=0.42, panel_scale=6.0, bump_strength=0.14)
    rim_mat = make_vivid_emissive("FogRim", (0.12, 0.54, 0.88), strength=0.95)
    add_hex_prism("FogPlate", radius=0.97, height=0.24, z_bottom=0.0, mat=shroud_mat, bevel=0.024)
    add_hex_prism("FogInner", radius=0.84, height=0.025, z_bottom=0.24, mat=rim_mat, bevel=0.005)
    add_hex_prism("FogCap", radius=0.78, height=0.03, z_bottom=0.245, mat=shroud_mat, bevel=0.008)
    add_torus("ScanRing", major_r=0.30, minor_r=0.022, loc=(0, 0, 0.29), mat=rim_mat)
    add_cyl("ScanDot", r=0.06, h=0.03, verts=12, loc=(0, 0, 0.29), mat=make_vivid_emissive("ScanAmber", (1.0, 0.68, 0.10), strength=1.1), bevel=0.004)
    render_asset("feat_fog_cloud.png")


# ==================== 3. AAA ARCHITECTURAL STRONGHOLD BUILDINGS (8) ====================

def bake_buildings():
    # 3a. Orbital Command Lander / Stronghold HQ
    reset_iso_scene(ortho_scale=2.72, target_z=0.54)
    pal = palette()
    add_building_pad(pal, pal["glow_cyan"])
    add_cyl("HQBase", r=0.54, h=0.28, verts=8, loc=(0, 0, 0.28), mat=pal["hull_mid"], bevel=0.02)
    add_torus("HQGoldBelt", major_r=0.50, minor_r=0.028, loc=(0, 0, 0.42), mat=pal["gold_trim"])
    add_cyl("HQUpper", r=0.39, h=0.24, verts=8, loc=(0, 0, 0.54), mat=pal["hull_light"], bevel=0.016)
    add_cyl("HQBridgeGlass", r=0.41, h=0.075, verts=8, loc=(0, 0, 0.55), mat=pal["glow_cyan"], bevel=0.005)
    # Armored window mullions breaking up the cyan bridge ring
    for k in range(8):
        a = math.radians(k * 45 + 22.5)
        add_box(f"Mullion_{k}", (0.04, 0.04, 0.11), loc=(math.cos(a) * 0.40, math.sin(a) * 0.40, 0.55), rot=(0, 0, a), mat=pal["hull_dark"], bevel=0.004)
    add_cyl("HQRoofCap", r=0.33, h=0.08, verts=8, loc=(0, 0, 0.70), mat=pal["hull_dark"], bevel=0.014)
    # 4 heavy landing struts + gold hydraulic rams
    for k in range(4):
        a = math.radians(45 + k * 90)
        add_box(f"Strut_{k}", (0.36, 0.12, 0.22), loc=(math.cos(a) * 0.54, math.sin(a) * 0.54, 0.22), rot=(0, 0.42, a), mat=pal["steel"], bevel=0.012)
        add_cyl(f"Piston_{k}", r=0.036, h=0.26, verts=12, loc=(math.cos(a) * 0.48, math.sin(a) * 0.48, 0.35), rot=(0, -0.35, a), mat=pal["gold_trim"], bevel=0.005)
    # Twin flanked solar wing collectors
    for side in (-1, 1):
        add_box(f"SolarWing_{side}", (0.28, 0.16, 0.03), loc=(side * 0.62, 0.06, 0.48), rot=(0.35, side * -0.25, 0), mat=pal["solar_cell"], bevel=0.006)
        add_box(f"SolarFrame_{side}", (0.14, 0.04, 0.04), loc=(side * 0.44, 0.06, 0.48), mat=pal["steel"], bevel=0.004)
    # Detailed Comms Mast + Parabolic Dish
    add_cyl("HQMast", r=0.042, h=0.44, verts=12, loc=(-0.09, 0.06, 0.92), mat=pal["steel"], bevel=0.005)
    add_torus("MastRing", major_r=0.10, minor_r=0.018, loc=(-0.09, 0.06, 0.96), mat=pal["gold_trim"])
    add_cone("HQDish", r1=0.22, r2=0.04, h=0.10, verts=18, loc=(0.14, -0.05, 0.88), rot=(math.radians(52), 0, math.radians(-35)), mat=pal["hull_light"], bevel=0.01)
    add_cyl("DishFeed", r=0.02, h=0.14, verts=10, loc=(0.16, -0.10, 0.92), rot=(math.radians(52), 0, math.radians(-35)), mat=pal["gold_trim"], bevel=0.003)
    add_sphere("HQBeacon", r=0.052, loc=(-0.09, 0.06, 1.15), mat=pal["glow_gold"])
    render_asset("bldg_command_hub.png")

    # 3b. Deep-Core Mineral Extractor (Truss Derrick + Tapered Auger + Ore Pipes)
    reset_iso_scene(ortho_scale=2.72, target_z=0.54)
    pal = palette()
    add_building_pad(pal, pal["glow_gold"])
    # Bore pit glow beneath drill
    add_cyl("BorePit", r=0.22, h=0.04, verts=16, loc=(0, 0, 0.16), mat=pal["glow_orange"], bevel=0.0)
    # 4 inclined industrial derrick legs + cross-bracing struts
    for k in range(4):
        a = math.radians(45 + k * 90)
        add_box(f"GantryLeg_{k}", (0.10, 0.10, 0.88), loc=(math.cos(a) * 0.40, math.sin(a) * 0.40, 0.56), rot=(0, 0.10, a), mat=pal["hazard"], bevel=0.010)
        a2 = math.radians(45 + (k + 1) * 90)
        mx = (math.cos(a) + math.cos(a2)) * 0.20
        my = (math.sin(a) + math.sin(a2)) * 0.20
        add_box(f"CrossBrace_{k}", (0.52, 0.045, 0.055), loc=(mx, my, 0.54), rot=(0, 0, math.radians(k * 90)), mat=pal["hull_dark"], bevel=0.006)
    add_box("GantryCrown", (0.76, 0.76, 0.13), loc=(0, 0, 0.96), mat=pal["hull_mid"], bevel=0.018)
    add_cyl("DrillMotor", r=0.26, h=0.22, verts=16, loc=(0, 0, 1.09), mat=pal["hull_dark"], bevel=0.015)
    add_torus("MotorRing", major_r=0.26, minor_r=0.03, loc=(0, 0, 1.12), mat=pal["gold_trim"])
    # Segmented Tungsten Auger Drill Shaft
    add_cone("DrillBit", r1=0.14, r2=0.05, h=0.84, verts=14, loc=(0, 0, 0.54), rot=(math.pi, 0, 0), mat=pal["steel"], bevel=0.008)
    for z in (0.30, 0.48, 0.66, 0.80):
        add_torus(f"AugerRing_{z}", major_r=0.16, minor_r=0.028, loc=(0, 0, z), mat=pal["glow_gold"])
    # Twin Ore Hopper Silos + Overhead Transfer Pipes
    for sx in (-0.50, 0.50):
        add_cyl(f"Silo_{sx}", r=0.17, h=0.46, verts=14, loc=(sx, -0.04, 0.37), mat=pal["hull_light"], bevel=0.014)
        add_torus(f"SiloBand_{sx}", major_r=0.175, minor_r=0.022, loc=(sx, -0.04, 0.40), mat=pal["hull_dark"])
        add_cyl(f"SiloCap_{sx}", r=0.18, h=0.06, verts=14, loc=(sx, -0.04, 0.61), mat=pal["gold_trim"], bevel=0.008)
        add_cyl(f"Pipe_{sx}", r=0.04, h=0.34, verts=10, loc=(sx * 0.55, -0.04, 0.68), rot=(0, math.radians(72 * (1 if sx > 0 else -1)), 0), mat=pal["steel"], bevel=0.004)
    render_asset("bldg_extractor.png")

    # 3c. Fusion Torus Power Reactor
    reset_iso_scene(ortho_scale=2.72, target_z=0.50)
    pal = palette()
    add_building_pad(pal, pal["glow_gold"])
    add_cyl("ReactorPedestal", r=0.58, h=0.18, verts=12, loc=(0, 0, 0.22), mat=pal["hull_dark"], bevel=0.018)
    add_torus("PlasmaTorus", major_r=0.41, minor_r=0.125, loc=(0, 0, 0.48), mat=pal["glow_cyan"])
    for k in range(6):
        a = math.radians(k * 60)
        add_box(f"Clamp_{k}", (0.16, 0.34, 0.38), loc=(math.cos(a) * 0.43, math.sin(a) * 0.43, 0.49), rot=(0, 0, a), mat=pal["hull_light"], bevel=0.014)
        add_box(f"ClampFin_{k}", (0.18, 0.12, 0.08), loc=(math.cos(a) * 0.52, math.sin(a) * 0.52, 0.66), rot=(0, 0, a), mat=pal["gold_trim"], bevel=0.008)
        add_box(f"ClampPipe_{k}", (0.06, 0.14, 0.20), loc=(math.cos(a) * 0.58, math.sin(a) * 0.58, 0.34), rot=(0, 0.3, a), mat=pal["steel"], bevel=0.006)
    add_cyl("CoreTube", r=0.14, h=0.74, verts=20, loc=(0, 0, 0.55), mat=pal["glow_gold"], bevel=0.008)
    add_torus("CoreRingMid", major_r=0.18, minor_r=0.025, loc=(0, 0, 0.72), mat=pal["hull_dark"])
    add_cyl("CoreCap", r=0.24, h=0.12, verts=12, loc=(0, 0, 0.92), mat=pal["hull_mid"], bevel=0.014)
    add_torus("CapHalo", major_r=0.25, minor_r=0.024, loc=(0, 0, 0.94), mat=pal["gold_trim"])
    add_sphere("CoreOrb", r=0.095, loc=(0, 0, 1.03), mat=pal["glow_cyan"])
    render_asset("bldg_reactor.png")

    # 3d. Planetary Smelter & Refinery
    reset_iso_scene(ortho_scale=2.72, target_z=0.52)
    pal = palette()
    add_building_pad(pal, pal["glow_orange"])
    add_box("FoundryHall", (0.88, 0.54, 0.38), loc=(-0.02, 0.04, 0.33), mat=pal["hull_mid"], bevel=0.02)
    add_box("FoundryRoof", (0.76, 0.44, 0.12), loc=(-0.02, 0.04, 0.56), mat=pal["hull_light"], bevel=0.016)
    # Armored roof radiator ribs
    for rx in (-0.24, -0.06, 0.12):
        add_box(f"RoofRib_{rx}", (0.08, 0.40, 0.06), loc=(rx, 0.04, 0.64), mat=pal["hull_dark"], bevel=0.006)
    # Molten Crucible Bay with protective grate bars
    add_box("FurnaceGlow", (0.44, 0.08, 0.18), loc=(-0.10, -0.22, 0.28), mat=pal["glow_orange"], bevel=0.008)
    for gx in (-0.20, -0.10, 0.0):
        add_box(f"Grate_{gx}", (0.03, 0.09, 0.20), loc=(gx, -0.23, 0.28), mat=pal["hull_dark"], bevel=0.004)
    # Twin Blast-Furnace Smokestacks with Hazard Bands & Heat Conduits
    for sx in (-0.30, 0.24):
        add_cone(f"Stack_{sx}", r1=0.15, r2=0.105, h=0.76, verts=14, loc=(sx, 0.22, 0.72), mat=pal["hull_dark"], bevel=0.012)
        add_torus(f"StackBand1_{sx}", major_r=0.13, minor_r=0.024, loc=(sx, 0.22, 0.88), mat=pal["hazard"])
        add_torus(f"StackBand2_{sx}", major_r=0.118, minor_r=0.020, loc=(sx, 0.22, 1.00), mat=pal["gold_trim"])
        add_cyl(f"StackVent_{sx}", r=0.085, h=0.04, verts=14, loc=(sx, 0.22, 1.11), mat=pal["glow_orange"], bevel=0.0)
    # Pressurized Alloy Sphere Tank + Cradle
    add_sphere("SlagTank", r=0.21, loc=(0.46, -0.14, 0.35), mat=pal["gold_trim"])
    add_torus("TankBand", major_r=0.215, minor_r=0.022, loc=(0.46, -0.14, 0.35), mat=pal["hull_dark"])
    render_asset("bldg_refinery.png")

    # 3e. Aegis Harmonic Shield Pylon
    reset_iso_scene(ortho_scale=2.72, target_z=0.58)
    pal = palette()
    add_building_pad(pal, pal["glow_cyan"])
    add_cone("PylonBase", r1=0.54, r2=0.28, h=0.30, verts=6, loc=(0, 0, 0.28), mat=pal["hull_mid"], bevel=0.018)
    add_torus("BaseCollar", major_r=0.38, minor_r=0.032, loc=(0, 0, 0.42), mat=pal["gold_trim"])
    for k in range(3):
        a = math.radians(k * 120 + 30)
        add_box(f"EmitterFin_{k}", (0.13, 0.32, 0.80), loc=(math.cos(a) * 0.26, math.sin(a) * 0.26, 0.64), rot=(0, -0.18, a), mat=pal["hull_light"], bevel=0.014)
        add_box(f"FinArmor_{k}", (0.15, 0.14, 0.34), loc=(math.cos(a) * 0.30, math.sin(a) * 0.30, 0.46), rot=(0, -0.18, a), mat=pal["hull_dark"], bevel=0.01)
        add_box(f"FinStrip_{k}", (0.04, 0.055, 0.68), loc=(math.cos(a) * 0.37, math.sin(a) * 0.37, 0.66), rot=(0, -0.18, a), mat=pal["glow_cyan"], bevel=0.004)
    add_cyl("ShieldSpire", r=0.10, h=0.88, verts=16, loc=(0, 0, 0.70), mat=pal["glow_cyan"], bevel=0.008)
    add_torus("FieldRing1", major_r=0.45, minor_r=0.030, loc=(0, 0, 0.64), mat=pal["glow_cyan"])
    add_torus("FieldRing2", major_r=0.34, minor_r=0.026, loc=(0, 0, 0.90), mat=pal["gold_trim"])
    add_sphere("ShieldApex", r=0.13, loc=(0, 0, 1.15), mat=pal["glow_cyan"])
    render_asset("bldg_shield_pylon.png")

    # 3f. Bastion Twin-Railgun Turret (Heavy Sloped Cheek Armor + Accelerator Coils + Muzzle Brakes!)
    reset_iso_scene(ortho_scale=2.72, target_z=0.50)
    pal = palette()
    add_building_pad(pal, pal["glow_red"])
    add_cone("BunkerBase", r1=0.58, r2=0.44, h=0.28, verts=12, loc=(0, 0, 0.26), mat=pal["hull_dark"], bevel=0.02)
    for k in range(6):
        a = math.radians(k * 60 + 30)
        add_box(f"BunkerRib_{k}", (0.14, 0.08, 0.24), loc=(math.cos(a) * 0.49, math.sin(a) * 0.49, 0.26), rot=(0, 0.32, a), mat=pal["steel"], bevel=0.008)
    add_cyl("TurretRing", r=0.43, h=0.08, verts=20, loc=(0, 0, 0.43), mat=pal["gold_trim"], bevel=0.01)

    aim_z = math.radians(-26)
    # Main armored turret core + sloped flanking cheek armor + rear ammo drum
    add_box("TurretCore", (0.50, 0.40, 0.26), loc=(0, 0, 0.58), rot=(0, 0, aim_z), mat=pal["hull_mid"], bevel=0.018)
    for side in (-1, 1):
        cx = -math.sin(aim_z) * side * 0.22
        cy = math.cos(aim_z) * side * 0.22
        add_box(f"CheekArmor_{side}", (0.44, 0.12, 0.22), loc=(cx, cy, 0.58), rot=(side * 0.22, 0, aim_z), mat=pal["hull_light"], bevel=0.014)
    # Rear twin ammo drum
    rx = -math.cos(aim_z) * 0.32
    ry = -math.sin(aim_z) * 0.32
    add_cyl("AmmoDrum", r=0.14, h=0.34, verts=14, loc=(rx, ry, 0.58), rot=(math.radians(90), 0, aim_z), mat=pal["hull_dark"], bevel=0.01)
    # Targeting optics pod + crimson laser rangefinder
    add_box("OpticsPod", (0.20, 0.16, 0.12), loc=(-0.06, 0.08, 0.75), rot=(0, 0, aim_z), mat=pal["hull_dark"], bevel=0.010)
    add_cyl("OpticsLens", r=0.042, h=0.05, verts=12, loc=(0.04, 0.03, 0.75), rot=(0, math.radians(90), aim_z), mat=pal["glow_red"], bevel=0.0)
    # Twin Electromagnetic Railgun Barrels + Glowing Cyan Coils + Muzzle Brakes!
    for side in (-0.11, 0.11):
        bx = math.cos(aim_z) * 0.46 - math.sin(aim_z) * side
        by = math.sin(aim_z) * 0.46 + math.cos(aim_z) * side
        add_box(f"Barrel_{side}", (0.74, 0.088, 0.10), loc=(bx, by, 0.62), rot=(0, math.radians(-10), aim_z), mat=pal["steel"], bevel=0.008)
        add_box(f"RailGlow_{side}", (0.62, 0.034, 0.045), loc=(bx, by, 0.66), rot=(0, math.radians(-10), aim_z), mat=pal["glow_cyan"], bevel=0.003)
        # Muzzle brake tip
        mx = math.cos(aim_z) * 0.80 - math.sin(aim_z) * side
        my = math.sin(aim_z) * 0.80 + math.cos(aim_z) * side
        add_box(f"Muzzle_{side}", (0.10, 0.11, 0.12), loc=(mx, my, 0.68), rot=(0, math.radians(-10), aim_z), mat=pal["hull_dark"], bevel=0.008)
    render_asset("bldg_railgun_turret.png")

    # 3g. Orbital Tether Mass-Driver / Elevator
    reset_iso_scene(ortho_scale=2.86, target_z=0.70)
    pal = palette()
    add_building_pad(pal, pal["glow_gold"])
    add_cone("ElevatorCollar", r1=0.62, r2=0.38, h=0.32, verts=6, loc=(0, 0, 0.28), mat=pal["hull_mid"], bevel=0.02)
    add_torus("LaunchHalo", major_r=0.46, minor_r=0.042, loc=(0, 0, 0.44), mat=pal["gold_trim"])
    for k in range(3):
        a = math.radians(k * 120 + 30)
        add_box(f"RailTower_{k}", (0.085, 0.10, 1.42), loc=(math.cos(a) * 0.23, math.sin(a) * 0.23, 0.94), rot=(0, 0, a), mat=pal["hull_light"], bevel=0.01)
        add_box(f"Buttress_{k}", (0.28, 0.10, 0.36), loc=(math.cos(a) * 0.44, math.sin(a) * 0.44, 0.38), rot=(0, 0.48, a), mat=pal["hull_dark"], bevel=0.01)
    add_cyl("TetherBeam", r=0.08, h=1.48, verts=16, loc=(0, 0, 0.98), mat=pal["glow_cyan"], bevel=0.004)
    for z in (0.68, 1.04, 1.38):
        add_torus(f"AccelRing_{z}", major_r=0.29, minor_r=0.030, loc=(0, 0, z), mat=pal["gold_trim"])
    add_cyl("CargoPod", r=0.18, h=0.25, verts=8, loc=(0, 0, 0.86), mat=pal["hull_dark"], bevel=0.014)
    add_torus("CargoPodRing", major_r=0.195, minor_r=0.024, loc=(0, 0, 0.86), mat=pal["glow_gold"])
    render_asset("bldg_orbital_elevator.png")

    # 3h. Autonomous Rover Depot & Recon Dome
    reset_iso_scene(ortho_scale=2.72, target_z=0.48)
    pal = palette()
    add_building_pad(pal, pal["glow_emerald"])
    add_box("GarageBody", (0.78, 0.56, 0.32), loc=(-0.06, 0.08, 0.29), mat=pal["hull_mid"], bevel=0.02)
    add_box("GarageFrame", (0.44, 0.09, 0.24), loc=(-0.10, -0.20, 0.25), mat=pal["hull_dark"], bevel=0.01)
    add_box("GarageDoor", (0.34, 0.06, 0.18), loc=(-0.10, -0.22, 0.24), mat=pal["glow_emerald"], bevel=0.006)
    add_box("GarageRoof", (0.68, 0.44, 0.08), loc=(-0.06, 0.08, 0.48), mat=pal["hull_light"], bevel=0.014)
    add_box("GarageSolar", (0.46, 0.28, 0.03), loc=(-0.08, 0.08, 0.53), mat=pal["solar_cell"], bevel=0.005)
    add_sphere("ReconDome", r=0.26, segs=12, rings=8, loc=(0.30, -0.10, 0.29), scale=(1, 1, 0.85), mat=pal["glass"])
    add_torus("DomeCollar", major_r=0.265, minor_r=0.032, loc=(0.30, -0.10, 0.23), mat=pal["gold_trim"])
    add_cyl("ReconMast", r=0.035, h=0.46, verts=12, loc=(-0.28, 0.22, 0.70), mat=pal["steel"], bevel=0.004)
    add_torus("ReconRing", major_r=0.09, minor_r=0.016, loc=(-0.28, 0.22, 0.82), mat=pal["gold_trim"])
    add_sphere("ReconTip", r=0.055, loc=(-0.28, 0.22, 0.95), mat=pal["glow_emerald"])
    render_asset("bldg_rover_depot.png")


# ==================== 4. HIGH-DETAIL MOBILE SURFACE UNITS (2) ====================

def bake_units():
    # 4a. 6-Wheel Armored Surface Recon Rover (Sloped Chassis + Solar Deck + Suspension + Twin Headlamps!)
    reset_iso_scene(ortho_scale=2.12, target_z=0.34)
    pal = palette()
    yaw = math.radians(-24)
    add_box("RoverFrame", (0.86, 0.44, 0.14), loc=(0, 0, 0.22), rot=(0, 0, yaw), mat=pal["hull_dark"], bevel=0.016)
    add_box("RoverHull", (0.82, 0.48, 0.18), loc=(0, 0, 0.34), rot=(0, 0, yaw), mat=pal["hull_light"], bevel=0.022)
    add_box("RoverCab", (0.40, 0.40, 0.18), loc=(0.18, -0.08, 0.48), rot=(0, 0.10, yaw), mat=pal["hull_mid"], bevel=0.018)
    add_box("RoverVisor", (0.14, 0.34, 0.10), loc=(0.36, -0.16, 0.48), rot=(0, 0.32, yaw), mat=pal["glow_cyan"], bevel=0.008)
    # Rear solar collector deck + twin sample canisters
    add_box("RoverSolar", (0.34, 0.36, 0.04), loc=(-0.20, 0.09, 0.44), rot=(0, 0, yaw), mat=pal["solar_cell"], bevel=0.006)
    for sy in (-0.12, 0.12):
        cx = -0.34 * math.cos(yaw) - sy * math.sin(yaw)
        cy = -0.34 * math.sin(yaw) + sy * math.cos(yaw)
        add_cyl(f"Canister_{sy}", r=0.06, h=0.14, verts=12, loc=(cx, cy, 0.46), mat=pal["gold_trim"], bevel=0.006)
    # 6 rugged wheels + suspension rocker arms
    for wx in (-0.32, 0.0, 0.32):
        for wy in (-0.30, 0.30):
            rx = wx * math.cos(yaw) - wy * math.sin(yaw)
            ry = wx * math.sin(yaw) + wy * math.cos(yaw)
            add_cyl(f"Wheel_{wx}_{wy}", r=0.14, h=0.11, verts=16, loc=(rx, ry, 0.15), rot=(math.radians(90), 0, yaw), mat=pal["hull_dark"], bevel=0.016)
            add_cyl(f"Hub_{wx}_{wy}", r=0.062, h=0.125, verts=10, loc=(rx, ry, 0.15), rot=(math.radians(90), 0, yaw), mat=pal["gold_trim"], bevel=0.005)
    # Twin front amber headlights
    for hy in (-0.14, 0.14):
        hx = 0.42 * math.cos(yaw) - hy * math.sin(yaw)
        hy2 = 0.42 * math.sin(yaw) + hy * math.cos(yaw)
        add_sphere(f"Headlamp_{hy}", r=0.036, loc=(hx, hy2, 0.34), mat=pal["glow_gold"])
    # Dorsal Recon Scanner Dish
    add_cyl("RoverMast", r=0.034, h=0.28, verts=10, loc=(-0.14, 0.06, 0.56), mat=pal["steel"], bevel=0.004)
    add_cone("RoverDish", r1=0.16, r2=0.03, h=0.08, verts=14, loc=(-0.12, 0.05, 0.70), rot=(math.radians(56), 0, math.radians(-22)), mat=pal["gold_trim"], bevel=0.008)
    add_sphere("RoverScanOrb", r=0.044, loc=(-0.06, 0.01, 0.72), mat=pal["glow_emerald"])
    render_asset("unit_rover.png")

    # 4b. Hostile Siege Drop-Crawler (Sloped Crimson Carapace + Hydraulic Knees + Ribbed Siege Cannon!)
    reset_iso_scene(ortho_scale=2.24, target_z=0.38)
    pal = palette()
    yaw = math.radians(200)
    add_cone("CrawlerCarapace", r1=0.44, r2=0.32, h=0.26, verts=8, loc=(0, 0, 0.40), mat=pal["crimson"], bevel=0.020)
    add_cyl("CrawlerCoreRing", r=0.30, h=0.16, verts=8, loc=(0, 0, 0.58), mat=pal["hull_dark"], bevel=0.016)
    add_box("CrimsonVisor", (0.14, 0.24, 0.06), loc=(-0.22, -0.09, 0.58), rot=(0, 0, yaw), mat=pal["glow_red"], bevel=0.006)
    # 4 articulated armored spider-walker legs with gold knee joints & claws
    for k in range(4):
        a = math.radians(45 + k * 90)
        add_box(f"LegUpper_{k}", (0.38, 0.11, 0.11), loc=(math.cos(a) * 0.44, math.sin(a) * 0.44, 0.36), rot=(0, 0.42, a), mat=pal["hull_dark"], bevel=0.012)
        add_sphere(f"Knee_{k}", r=0.08, loc=(math.cos(a) * 0.58, math.sin(a) * 0.58, 0.32), mat=pal["gold_trim"])
        add_cone(f"LegLower_{k}", r1=0.08, r2=0.035, h=0.34, verts=8, loc=(math.cos(a) * 0.62, math.sin(a) * 0.62, 0.15), rot=(0, -0.15, a), mat=pal["steel"], bevel=0.008)
    # Ribbed Siege Plasma Cannon + Glowing Vent Strip
    add_box("SiegeCannon", (0.60, 0.14, 0.14), loc=(-0.38, -0.15, 0.58), rot=(0, 0, yaw), mat=pal["steel"], bevel=0.012)
    add_box("SiegeMuzzle", (0.10, 0.17, 0.17), loc=(-0.66, -0.25, 0.58), rot=(0, 0, yaw), mat=pal["hull_dark"], bevel=0.008)
    add_box("SiegeGlow", (0.46, 0.045, 0.05), loc=(-0.40, -0.16, 0.63), rot=(0, 0, yaw), mat=pal["glow_red"], bevel=0.004)
    render_asset("unit_siege_raider.png")


def main():
    print("[STRONGHOLD_BAKE v2] Starting AAA Blender 5.3 Stronghold Bake Pipeline...")
    bake_biome_hexes()
    bake_surface_features()
    bake_buildings()
    bake_units()
    print(f"[STRONGHOLD_BAKE v2] All 19 AAA Phase 5 3D assets baked cleanly to {OUT_DIR}!")


if __name__ == "__main__":
    main()
