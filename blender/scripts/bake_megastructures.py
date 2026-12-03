"""
STARWRIGHT — Phase 6 Orbital Megastructures, Deep-Void S26+ & Endless Defense
AAA Blender 5.3 Procedural Studio-Lit 3D Megastructure Asset Pipeline.

Bakes 6 monumental sci-fi 3D orbital assets (640x640 RGBA PNG -> WebP) into:
  public/assets/baked/megastructures/
    - mega_dyson_swarm.webp      (Helios Dyson Swarm Array around a glowing star)
    - mega_orbital_shipyard.webp (Aether Dual-Ring Orbital Drydock Shipyard)
    - mega_hyper_relay.webp      (Horizon Tri-Pronged Hyper-Relay Gate)
    - mega_citadel_fortress.webp (Starforge Orbital Defense Citadel)
    - mega_void_rift.webp        (Deep-Void S26+ Precursor Abyssal Portal)
    - mega_mastery_core.webp     (Engineering Mastery Quantum Matrix Core)
"""
import math
import os
import sys
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(ROOT, "public", "assets", "baked", "megastructures")
RES_PX = 640


def reset_mega_scene(ortho_scale=4.2, cam_elev_deg=58.0, res=RES_PX):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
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
        if hasattr(scene.eevee, 'use_raytracing'):
            scene.eevee.use_raytracing = True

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

    world = bpy.data.worlds.new("MegaStudio")
    scene.world = world
    if world.node_tree:
        bg = world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs[0].default_value = (0.05, 0.09, 0.19, 1.0)
            bg.inputs[1].default_value = 0.28

    cam_data = bpy.data.cameras.new("MegaCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_scale
    cam_obj = bpy.data.objects.new("MegaCam", cam_data)
    scene.collection.objects.link(cam_obj)

    dist = 16.0
    elev = math.radians(cam_elev_deg)
    cam_obj.location = (0.0, -dist * math.sin(elev), dist * math.cos(elev))
    cam_obj.rotation_euler = (elev, 0.0, 0.0)
    scene.camera = cam_obj

    def add_sun(name, rot_deg, energy, color, angle_deg=3.0):
        ld = bpy.data.lights.new(name=name, type='SUN')
        ld.energy = energy
        ld.color = color
        ld.angle = math.radians(angle_deg)
        lo = bpy.data.objects.new(name=name, object_data=ld)
        scene.collection.objects.link(lo)
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        return lo

    add_sun("KeySun", (42, -32, 28), energy=4.0, color=(1.0, 0.95, 0.88))
    add_sun("CoolFill", (58, 45, -35), energy=0.9, color=(0.38, 0.68, 1.0), angle_deg=12.0)
    add_sun("RimSun", (-45, 16, 168), energy=2.5, color=(0.24, 0.88, 1.0), angle_deg=5.0)
    return scene


def make_hull_pbr(name, base_rgb, dark_rgb, metallic=0.72, roughness=0.32, scale=6.0, bump_str=0.18, coat=0.25):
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
    noise.inputs["Scale"].default_value = scale * 1.8
    noise.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.inputs["Scale"].default_value = scale
    brick.inputs["Mortar Size"].default_value = 0.03
    nt.links.new(tc.outputs["Object"], brick.inputs["Vector"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = 'RGBA'
    mix.inputs["A"].default_value = (*base_rgb, 1.0)
    mix.inputs["B"].default_value = (*dark_rgb, 1.0)
    nt.links.new(noise.outputs["Fac"], mix.inputs["Factor"])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 10
    ao.inputs["Distance"].default_value = 0.7
    nt.links.new(mix.outputs["Result"], ao.inputs["Color"])

    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs["Factor"].default_value = 0.65
    nt.links.new(mix.outputs["Result"], mul.inputs["A"])
    nt.links.new(ao.outputs["AO"], mul.inputs["B"])
    nt.links.new(mul.outputs["Result"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_str
    bump.inputs["Distance"].default_value = 0.024
    nt.links.new(brick.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_emissive(name, rgb, strength=1.22, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (rgb[0] * 0.75, rgb[1] * 0.75, rgb[2] * 0.75, 1.0)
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


def pal():
    return {
        "hull_light": make_hull_pbr("HullLight", (0.48, 0.56, 0.68), (0.28, 0.36, 0.48), metallic=0.68, roughness=0.30, scale=5.5),
        "hull_mid": make_hull_pbr("HullMid", (0.19, 0.27, 0.38), (0.10, 0.16, 0.25), metallic=0.72, roughness=0.36, scale=6.2),
        "hull_dark": make_hull_pbr("HullDark", (0.07, 0.11, 0.18), (0.03, 0.05, 0.10), metallic=0.78, roughness=0.42, scale=7.0),
        "obsidian": make_hull_pbr("Obsidian", (0.09, 0.08, 0.18), (0.04, 0.03, 0.09), metallic=0.82, roughness=0.24, scale=7.5, coat=0.45),
        "gold": make_hull_pbr("Gold", (0.96, 0.70, 0.16), (0.64, 0.42, 0.06), metallic=0.92, roughness=0.20, scale=8.0, coat=0.4),
        "solar": make_hull_pbr("Solar", (0.06, 0.24, 0.50), (0.03, 0.12, 0.30), metallic=0.50, roughness=0.16, scale=12.0, coat=0.6),
        "cyan": make_emissive("Cyan", (0.06, 0.80, 1.0), strength=1.22),
        "amber": make_emissive("Amber", (1.0, 0.66, 0.06), strength=1.30),
        "sun_core": make_emissive("SunCore", (1.0, 0.54, 0.08), strength=1.42),
        "violet": make_emissive("Violet", (0.62, 0.22, 1.0), strength=1.24),
        "crimson": make_emissive("Crimson", (1.0, 0.12, 0.22), strength=1.24),
        "emerald": make_emissive("Emerald", (0.08, 0.90, 0.48), strength=1.20),
        "vortex": make_emissive("Vortex", (0.36, 0.16, 0.88), strength=1.05, alpha=0.58),
    }


def add_bevel(obj, w=0.022):
    m = obj.modifiers.new("Bevel", 'BEVEL')
    m.width = w
    m.segments = 2
    m.limit_method = 'ANGLE'
    m.angle_limit = math.radians(30)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bev=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bev > 0:
        add_bevel(o, bev)
    if mat:
        o.data.materials.append(mat)
    return o


def cyl(name, r, h, verts=24, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bev=0.018):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if bev > 0:
        add_bevel(o, bev)
    if mat:
        o.data.materials.append(mat)
    return o


def torus(name, maj, minr, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, segs=48):
    bpy.ops.mesh.primitive_torus_add(major_radius=maj, minor_radius=minr, major_segments=segs, minor_segments=16, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    if mat:
        o.data.materials.append(mat)
    return o


def sphere(name, r, loc=(0, 0, 0), mat=None, segs=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=18, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    if mat:
        o.data.materials.append(mat)
    return o


def save_render(fname):
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, fname)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"[MEGA_BAKE] -> {path}")


def bake_dyson_swarm():
    reset_mega_scene(ortho_scale=4.3, cam_elev_deg=60.0)
    p = pal()
    # Blazing golden star core + glowing corona halo
    sphere("StarCore", 0.62, mat=p["sun_core"])
    torus("CoronaRing", 0.72, 0.04, rot=(0.2, 0.3, 0), mat=p["amber"])
    # 3 Gyroscopic Armored Golden Dyson Collector Rings!
    rings = [
        (1.18, (math.radians(16), math.radians(-18), 0), p["gold"], 12),
        (1.52, (math.radians(-26), math.radians(24), math.radians(30)), p["hull_mid"], 16),
        (1.78, (math.radians(8), math.radians(8), 0), p["hull_dark"], 18),
    ]
    for idx, (rad, rot, mat, panel_n) in enumerate(rings):
        torus(f"RingFrame_{idx}", rad, 0.075, rot=rot, mat=mat)
        torus(f"RingGlow_{idx}", rad - 0.06, 0.026, rot=rot, mat=p["cyan"] if idx == 1 else p["amber"])
        for k in range(panel_n):
            a = (k * math.pi * 2) / panel_n
            # Solar mirror sails mounted around each equatorial ring
            if idx == 2 and k % 2 == 0:
                px = math.cos(a) * rad
                py = math.sin(a) * rad
                box(f"Sail_{idx}_{k}", (0.34, 0.14, 0.24), loc=(px, py, 0), rot=(0, 0, a), mat=p["solar"], bev=0.012)
                box(f"SailTrim_{idx}_{k}", (0.36, 0.05, 0.26), loc=(px, py, 0), rot=(0, 0, a), mat=p["gold"], bev=0.008)
    # 4 Equatorial Power Beaming Pylons
    for k in range(4):
        a = math.radians(45 + k * 90)
        box(f"BeamPylon_{k}", (0.46, 0.18, 0.22), loc=(math.cos(a) * 1.82, math.sin(a) * 1.82, 0), rot=(0, 0, a), mat=p["hull_light"])
        cyl(f"BeamCore_{k}", 0.05, 0.56, loc=(math.cos(a) * 1.48, math.sin(a) * 1.48, 0), rot=(0, math.radians(90), a), mat=p["cyan"], bev=0.004)
    save_render("mega_dyson_swarm.png")


def bake_orbital_shipyard():
    reset_mega_scene(ortho_scale=4.3, cam_elev_deg=56.0)
    p = pal()
    # Twin concentric Orbital Drydock Rings with Capital Slipway Spine
    torus("OuterDrydock", 1.65, 0.14, mat=p["hull_mid"])
    torus("OuterGold", 1.65, 0.045, loc=(0, 0, 0.12), mat=p["gold"])
    torus("InnerRing", 1.05, 0.09, mat=p["hull_dark"])
    torus("InnerGlow", 1.05, 0.032, loc=(0, 0, 0.08), mat=p["cyan"])
    # Central Drydock Keel Spine & 4 Heavy Gantry Arms
    box("CentralKeel", (3.1, 0.34, 0.28), mat=p["hull_dark"])
    box("KeelDeck", (2.7, 0.22, 0.10), loc=(0, 0, 0.18), mat=p["hull_light"])
    box("SlipwayGlow", (2.4, 0.08, 0.05), loc=(0, 0, 0.24), mat=p["cyan"], bev=0.005)
    for k in range(6):
        a = math.radians(k * 60 + 30)
        box(f"DockClamp_{k}", (0.58, 0.24, 0.36), loc=(math.cos(a) * 1.56, math.sin(a) * 1.56, 0.12), rot=(0, 0, a), mat=p["hull_light"])
        box(f"DockLight_{k}", (0.28, 0.06, 0.06), loc=(math.cos(a) * 1.32, math.sin(a) * 1.32, 0.26), rot=(0, 0, a), mat=p["amber"], bev=0.005)
    # 4 Vertical Welding Cranes arching over central drydock slipway!
    for sx in (-0.85, 0.85):
        for sy in (-0.52, 0.52):
            box(f"CranePost_{sx}_{sy}", (0.14, 0.14, 0.88), loc=(sx, sy, 0.42), mat=p["hull_mid"], bev=0.012)
            box(f"CraneArm_{sx}_{sy}", (0.12, 0.48, 0.12), loc=(sx, sy * 0.55, 0.82), mat=p["gold"], bev=0.01)
            sphere(f"WeldArc_{sx}_{sy}", 0.065, loc=(sx, sy * 0.32, 0.72), mat=p["cyan"], segs=14)
    # Miniature Capital Hull Under Construction in the Center Slipway!
    box("HullInProgress", (1.25, 0.38, 0.22), loc=(0, 0, 0.36), mat=p["hull_light"], bev=0.025)
    box("HullBridge", (0.36, 0.24, 0.18), loc=(-0.22, 0, 0.54), mat=p["hull_mid"], bev=0.016)
    box("HullGlow", (0.85, 0.08, 0.06), loc=(0.12, 0, 0.49), mat=p["cyan"], bev=0.005)
    save_render("mega_orbital_shipyard.png")


def bake_hyper_relay():
    reset_mega_scene(ortho_scale=4.3, cam_elev_deg=58.0)
    p = pal()
    # Monumental Vertical-Tilted Wormhole Accelerator Ring + 3 Massive Focusing Pylons
    rot_ring = (math.radians(24), math.radians(-14), 0)
    torus("GateOuter", 1.56, 0.18, rot=rot_ring, mat=p["obsidian"])
    torus("GateGold", 1.38, 0.055, rot=rot_ring, mat=p["gold"])
    torus("GateEnergy", 1.24, 0.048, rot=rot_ring, mat=p["cyan"])
    # Translucent Swirling Hyperspace Aperture Disk
    cyl("PortalDisc", 1.20, 0.03, verts=36, rot=rot_ring, mat=p["vortex"], bev=0.0)
    torus("InnerVortex1", 0.78, 0.032, rot=rot_ring, mat=p["violet"])
    torus("InnerVortex2", 0.42, 0.028, rot=rot_ring, mat=p["cyan"])
    # 3 Sweeping Anchor Spire Pylons gripping the Relay Aperture
    for k in range(3):
        a = math.radians(k * 120 + 90)
        px = math.cos(a) * 1.66
        py = math.sin(a) * 1.66
        box(f"RelayArm_{k}", (0.72, 0.28, 0.46), loc=(px, py, 0.05), rot=(0, 0, a), mat=p["hull_light"])
        box(f"RelayFin_{k}", (0.58, 0.10, 0.68), loc=(math.cos(a) * 1.82, math.sin(a) * 1.82, 0.16), rot=(0, 0.22, a), mat=p["hull_dark"])
        box(f"RelayStrip_{k}", (0.60, 0.07, 0.09), loc=(math.cos(a) * 1.52, math.sin(a) * 1.52, 0.26), rot=(0, 0, a), mat=p["violet"], bev=0.006)
        sphere(f"RelayOrb_{k}", 0.11, loc=(math.cos(a) * 1.28, math.sin(a) * 1.28, 0.28), mat=p["cyan"], segs=16)
    save_render("mega_hyper_relay.png")


def bake_citadel_fortress():
    reset_mega_scene(ortho_scale=4.3, cam_elev_deg=56.0)
    p = pal()
    # Starforge Orbital Defense Citadel (Octagonal Bastion Ring + Central Keep + 8 Heavy Rail Batteries!)
    cyl("CitadelCore", 0.92, 0.52, verts=8, loc=(0, 0, 0.16), mat=p["hull_mid"])
    cyl("CitadelKeep", 0.56, 0.44, verts=8, loc=(0, 0, 0.60), mat=p["hull_light"])
    cyl("CitadelCrown", 0.34, 0.24, verts=8, loc=(0, 0, 0.92), mat=p["hull_dark"])
    torus("KeepHalo", 0.64, 0.045, loc=(0, 0, 0.62), mat=p["gold"])
    cyl("ShieldSpire", 0.10, 0.72, verts=16, loc=(0, 0, 1.18), mat=p["cyan"], bev=0.008)
    sphere("CitadelApex", 0.16, loc=(0, 0, 1.54), mat=p["amber"])
    # Armored Outer Defense Ring + 8 Twin-Barrel Bastion Emplacements
    torus("DefenseRing", 1.56, 0.16, loc=(0, 0, 0.10), mat=p["hull_dark"])
    torus("ShieldConduit", 1.56, 0.042, loc=(0, 0, 0.24), mat=p["cyan"])
    for k in range(8):
        a = math.radians(k * 45)
        # Radial bridge spoke
        if k % 2 == 0:
            box(f"Spoke_{k}", (0.85, 0.24, 0.20), loc=(math.cos(a) * 1.15, math.sin(a) * 1.15, 0.14), rot=(0, 0, a), mat=p["hull_mid"])
        # Bastion Turret Pod
        tx = math.cos(a) * 1.62
        ty = math.sin(a) * 1.62
        cyl(f"Bastion_{k}", 0.24, 0.26, verts=8, loc=(tx, ty, 0.22), mat=p["hull_light"])
        box(f"Cannon_{k}", (0.48, 0.10, 0.10), loc=(math.cos(a) * 1.88, math.sin(a) * 1.88, 0.28), rot=(0, 0, a), mat=p["gold"], bev=0.008)
        sphere(f"BastionGlow_{k}", 0.065, loc=(tx, ty, 0.38), mat=p["crimson"] if k % 2 == 1 else p["cyan"], segs=12)
    save_render("mega_citadel_fortress.png")


def bake_void_rift():
    reset_mega_scene(ortho_scale=4.3, cam_elev_deg=56.0)
    p = pal()
    # Deep-Void S26+ Precursor Abyssal Gate (Fractured Obsidian Monolith Ring + Crimson-Violet Horizon)
    sphere("AbyssCore", 0.78, mat=make_emissive("VoidBlack", (0.04, 0.02, 0.10), strength=0.3))
    torus("EventHorizon", 0.96, 0.075, rot=(0.22, -0.18, 0), mat=p["violet"])
    torus("CrimsonArc", 1.24, 0.055, rot=(-0.28, 0.20, 0.3), mat=p["crimson"])
    # 6 Floating Obsidian Precursor Obelisk Shards orbiting the Void Rift
    for k in range(6):
        a = math.radians(k * 60 + 15)
        r = 1.56 + (k % 2) * 0.16
        z = (0.28 if k % 2 == 0 else -0.20)
        box(f"Shard_{k}", (0.36, 0.24, 0.92), loc=(math.cos(a) * r, math.sin(a) * r, z), rot=(0.24, -0.20, a), mat=p["obsidian"], bev=0.018)
        box(f"ShardRune_{k}", (0.08, 0.08, 0.72), loc=(math.cos(a) * (r - 0.16), math.sin(a) * (r - 0.16), z), rot=(0.24, -0.20, a), mat=p["cyan"] if k % 2 == 0 else p["crimson"], bev=0.005)
        box(f"ShardTrim_{k}", (0.40, 0.28, 0.08), loc=(math.cos(a) * r, math.sin(a) * r, z + 0.36), rot=(0.24, -0.20, a), mat=p["gold"], bev=0.008)
    save_render("mega_void_rift.png")


def bake_mastery_core():
    reset_mega_scene(ortho_scale=4.0, cam_elev_deg=54.0)
    p = pal()
    # Engineering Mastery Quantum Matrix Core (Geodesic Gold-Cyan Gyroscope)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.68, location=(0, 0, 0))
    core = bpy.context.active_object
    core.data.materials.append(p["cyan"])
    torus("Gyro1", 1.12, 0.07, rot=(math.radians(35), math.radians(20), 0), mat=p["gold"])
    torus("Gyro2", 1.38, 0.075, rot=(math.radians(-42), math.radians(28), 0), mat=p["hull_light"])
    torus("Gyro3", 1.62, 0.065, rot=(math.radians(12), math.radians(-50), 0), mat=p["hull_mid"])
    for k in range(6):
        a = math.radians(k * 60)
        sphere(f"Node_{k}", 0.16, loc=(math.cos(a) * 1.48, math.sin(a) * 1.48, 0), mat=p["emerald"] if k % 2 == 0 else p["amber"], segs=16)
    save_render("mega_mastery_core.png")


def main():
    print("[MEGA_BAKE] Starting Phase 6 3D Orbital Megastructures Blender Bake...")
    bake_dyson_swarm()
    bake_orbital_shipyard()
    bake_hyper_relay()
    bake_citadel_fortress()
    bake_void_rift()
    bake_mastery_core()
    print(f"[MEGA_BAKE] All 6 Phase 6 Megastructure 3D assets baked to {OUT_DIR}!")


if __name__ == "__main__":
    main()
