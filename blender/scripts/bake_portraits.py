"""
STARWRIGHT — AAA Studio 3D PBR Character Portraits Blender Bake Pipeline (v2).
Sculpts true BMesh-shaped hard-surface aerospace helmets (angular N7/Spartan silhouettes,
faceted dark mirror-metallic visors, layered polygonal armor collars) and crystalline
gyroscope/monolith AI cores — 100% sealed helmets & geometric cores, zero human faces/eyes.
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(ROOT, "public", "assets", "baked", "portraits")
os.makedirs(OUT_DIR, exist_ok=True)

RES_PX = 512


def enable_render_engine(scene):
    engines = [item.identifier for item in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        if eng in engines:
            scene.render.engine = eng
            break
    if scene.render.engine in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        if hasattr(scene.eevee, 'taa_render_samples'):
            scene.eevee.taa_render_samples = 64
        if hasattr(scene.eevee, 'use_gtao'):
            scene.eevee.use_gtao = True
        if hasattr(scene.eevee, 'gtao_distance'):
            scene.eevee.gtao_distance = 0.75
        if hasattr(scene.eevee, 'use_raytracing'):
            scene.eevee.use_raytracing = True


def setup_portrait_scene(rim_rgb=(0.18, 0.76, 1.0), bg_rgb=(0.014, 0.028, 0.055), cam_dist=4.15, target_z=0.42):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    enable_render_engine(scene)

    scene.render.resolution_x = RES_PX
    scene.render.resolution_y = RES_PX
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.film_transparent = False

    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Punchy'
    except Exception:
        try:
            scene.view_settings.view_transform = 'Filmic'
            scene.view_settings.look = 'High Contrast'
        except Exception:
            pass
    scene.view_settings.exposure = 0.05
    scene.view_settings.gamma = 1.0

    # Deep moody aerospace studio world with subtle reflection gradient
    world = bpy.data.worlds.new("PortraitStudio")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value = (bg_rgb[0] * 1.4, bg_rgb[1] * 1.4, bg_rgb[2] * 1.4, 1.0)
    bg.inputs[1].default_value = 0.65
    nt.links.new(bg.outputs[0], out.inputs[0])

    # Curved matte studio cyclorama with radial vignette falloff
    bpy.ops.mesh.primitive_plane_add(size=18.0, location=(0.0, 4.0, 0.8), rotation=(math.radians(90), 0.0, 0.0))
    backdrop = bpy.context.active_object
    bmat = bpy.data.materials.new("BackdropMat")
    bmat.use_nodes = True
    bnt = bmat.node_tree
    bnt.nodes.clear()
    bout = bnt.nodes.new("ShaderNodeOutputMaterial")
    bbsdf = bnt.nodes.new("ShaderNodeBsdfPrincipled")
    bbsdf.inputs["Base Color"].default_value = (bg_rgb[0] * 0.55, bg_rgb[1] * 0.55, bg_rgb[2] * 0.55, 1.0)
    bbsdf.inputs["Roughness"].default_value = 0.94
    bnt.links.new(bbsdf.outputs[0], bout.inputs[0])
    backdrop.data.materials.append(bmat)

    # 85mm Heroic Low-Angle 3/4 Cinema Camera
    cam_data = bpy.data.cameras.new("PortraitCam")
    cam_data.type = 'PERSP'
    cam_data.lens = 82.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 50.0
    cam_obj = bpy.data.objects.new("PortraitCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.72, -cam_dist, target_z + 0.06)
    direction = Vector((0.0, 0.0, target_z)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam_obj

    def add_area(name, loc, target, energy, color, size=1.4, shape='RECTANGLE', size_y=None):
        ldata = bpy.data.lights.new(name, type='AREA')
        ldata.energy = energy
        ldata.color = color
        ldata.shape = shape
        ldata.size = size
        if shape == 'RECTANGLE' and size_y is not None:
            ldata.size_y = size_y
        lobj = bpy.data.objects.new(name, ldata)
        scene.collection.objects.link(lobj)
        lobj.location = loc
        lobj.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        return lobj

    # Dramatic strip-box cinema lighting (creates razor-sharp specular reflections across curved visors!)
    add_area("KeyStrip", (2.6, -2.8, 2.1), (0, 0, 0.48), 155.0, (1.0, 0.97, 0.92), size=0.65, size_y=2.6)
    add_area("FillSoft", (-2.9, -2.2, 0.7), (0, 0, 0.42), 38.0, (0.58, 0.78, 1.0), size=2.4, size_y=2.4)
    add_area("RimLeft", (-2.1, 1.5, 1.4), (0, 0, 0.52), 290.0, rim_rgb, size=0.55, size_y=2.4)
    add_area("RimRight", (2.0, 1.6, 2.2), (0, 0, 0.55), 140.0, (0.85, 0.90, 1.0), size=0.7, size_y=1.8)
    add_area("BackHalo", (0.0, 1.6, 0.55), (0.0, 4.0, 0.55), 75.0, rim_rgb, size=1.8, size_y=1.8)


def make_armor_mat(name, base_rgb, metallic=0.84, roughness=0.28, bump_strength=0.05, coat=0.35):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*base_rgb, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.12

    # Procedural subtle satin aerospace titanium micro-grain (crisp machined finish, never blotchy!)
    tex = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 90.0
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.50

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    r0 = max(0.08, roughness - 0.04)
    r1 = min(0.65, roughness + 0.05)
    ramp.color_ramp.elements[0].color = (r0, r0, r0, 1.0)
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (r1, r1, r1, 1.0)

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength * 0.35
    bump.inputs["Distance"].default_value = 0.004

    nt.links.new(tex.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    return mat


def make_mirror_visor_mat(name, base_rgb, sheen_rgb, emit_strength=0.38):
    """
    AAA Reflective Metallic Mirror-Glass Visor (Halo / Star Citizen / Mass Effect style):
    Deep saturated polarized chrome with subtle inner holographic glow — NEVER blows out to white!
    """
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.96
    bsdf.inputs["Roughness"].default_value = 0.045
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.015

    # Hex micro-texture subtly etched into visor glass
    tex = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs["Scale"].default_value = 42.0
    vor.inputs["Randomness"].default_value = 0.08
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.04
    bump.inputs["Distance"].default_value = 0.005

    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.30
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = 'RGBA'
    mix.inputs["A"].default_value = (*base_rgb, 1.0)
    mix.inputs["B"].default_value = (*sheen_rgb, 1.0)

    nt.links.new(tex.outputs["Object"], vor.inputs["Vector"])
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(lw.outputs["Facing"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    if "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*sheen_rgb, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    return mat


def make_emissive_mat(name, rgb, strength=3.4):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = (*rgb, 1.0)
    em.inputs[1].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    return mat


def link_bmesh_obj(name, bm, mat, subdiv=1, bevel=0.0):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if bevel > 0:
        b = obj.modifiers.new("Bevel", 'BEVEL')
        b.width = bevel
        b.segments = 3
        b.limit_method = 'ANGLE'
    if subdiv > 0:
        s = obj.modifiers.new("Subsurf", 'SUBSURF')
        s.levels = subdiv
        s.render_levels = subdiv
    bpy.ops.object.shade_smooth()
    obj.select_set(False)
    return obj


def add_prim(kind, name, loc, scale=(1, 1, 1), rot=(0, 0, 0), mat=None, bevel=0.01, subdiv=0, **kwargs):
    if kind == 'cube':
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    elif kind == 'sphere':
        bpy.ops.mesh.primitive_uv_sphere_add(segments=kwargs.get('segments', 40), ring_count=kwargs.get('rings', 24), radius=1.0, location=loc, rotation=rot)
    elif kind == 'ico':
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=kwargs.get('subdivisions', 2), radius=1.0, location=loc, rotation=rot)
    elif kind == 'cyl':
        bpy.ops.mesh.primitive_cylinder_add(vertices=kwargs.get('verts', 32), radius=1.0, depth=1.0, location=loc, rotation=rot)
    elif kind == 'cone':
        bpy.ops.mesh.primitive_cone_add(vertices=kwargs.get('verts', 6), radius1=1.0, radius2=kwargs.get('r2', 0.0), depth=1.0, location=loc, rotation=rot)
    elif kind == 'torus':
        bpy.ops.mesh.primitive_torus_add(
            major_segments=kwargs.get('maj_seg', 72),
            minor_segments=kwargs.get('min_seg', 24),
            major_radius=kwargs.get('maj_r', 1.0),
            minor_radius=kwargs.get('min_r', 0.05),
            location=loc,
            rotation=rot,
        )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    if mat:
        obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if bevel > 0:
        b = obj.modifiers.new("Bevel", 'BEVEL')
        b.width = bevel
        b.segments = 3
        b.limit_method = 'ANGLE'
    if subdiv > 0:
        s = obj.modifiers.new("Subsurf", 'SUBSURF')
        s.levels = subdiv
        s.render_levels = subdiv
    bpy.ops.object.shade_smooth()
    obj.select_set(False)
    return obj


def build_sculpted_helmet_mesh(name, mat, style='executive'):
    """
    True BMesh sculpted aerodynamic sci-fi helmet shell (anatomical cranium, angular
    swept cheekbones, tapered V-mandible chin, sleek swept rear cowling — zero blocky cubes!).
    """
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=0.45)

    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        # 1. Elongate cranium front-to-back & subtly narrow temples (realistic flight helm proportions)
        y *= 1.15
        x *= 0.90 if style != 'juggernaut' else 0.98
        z *= 1.08

        # 2. Taper lower mandible into an aggressive aerospace V-jaw
        if z < 0.0:
            t = min(1.0, -z / 0.45)
            x *= (1.0 - 0.34 * t) if style != 'juggernaut' else (1.0 - 0.16 * t)
            if y < 0:
                y *= 1.0 + 0.24 * t  # Jutting chin respirator forward
                z -= 0.06 * t * (1.0 - min(1.0, abs(x) / 0.32))

        # 3. Sculpt sharp brow ridge overhang right above visor band
        if y < -0.10 and 0.08 < z < 0.25:
            brow_f = math.sin(((z - 0.08) / 0.17) * math.pi)
            y -= 0.065 * brow_f * (1.0 - 0.4 * abs(x) / 0.4)
            z -= 0.025 * brow_f * (1.0 - abs(x) / 0.45)  # Subtle aggressive V-brow center dip!

        # 4. Recess visor cavity slightly so the mirror visor sits flush inside an armored rim
        if y < -0.16 and -0.09 < z < 0.11 and abs(x) < 0.34:
            cavity_f = math.cos((abs(x) / 0.34) * (math.pi * 0.5)) * math.cos(((z - 0.01) / 0.10) * (math.pi * 0.5))
            y += 0.06 * max(0.0, cavity_f)

        # 5. Swept aerodynamic rear crest taper
        if y > 0.12 and z > 0.0:
            y += 0.11 * (z / 0.45) * (1.0 - min(1.0, abs(x) / 0.38))

        # 6. Style-specific sculpt variations
        if style == 'stealth' and z > 0.15:
            x *= 1.0 - 0.20 * ((z - 0.15) / 0.35)
        elif style == 'interceptor' and y > 0:
            y *= 1.08

        v.co = Vector((x, y, z + 0.56))

    return link_bmesh_obj(name, bm, mat, subdiv=1)


def build_sculpted_visor_mesh(name, mat, style='executive'):
    """Curved flush-fitting aerodynamic mirror visor shaped to hug the sculpted helmet cavity."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=44, v_segments=20, radius=0.41)
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        # Keep only the front curved shield
        x *= 0.89 if style != 'juggernaut' else 0.92
        y *= 1.06
        z_scale = 0.30 if style == 'juggernaut' else 0.48 if style == 'stealth' else 0.54
        z *= z_scale
        # Subtle V-shape swoop downward at center bridge of visor
        if y < 0:
            center = max(0.0, 1.0 - abs(x) / 0.36)
            y -= 0.075 * center
            z -= 0.032 * center
        v.co = Vector((x, y - 0.055, z + 0.555))
    return link_bmesh_obj(name, bm, mat, subdiv=1)


def build_sculpted_armor_torso(armor_mat, dark_mat, trim_mat, led_mat, style='executive'):
    """Faceted layered aerospace torso, ribbed pressure-suit neck, and angular pauldrons."""
    # Ribbed pressure undersuit neck
    for i in range(4):
        add_prim('torus', f"NeckRing_{i}", (0, 0.02, -0.02 + i * 0.055), (1.0, 0.92, 0.85), rot=(math.radians(8), 0, 0), mat=dark_mat, bevel=0, maj_r=0.22 - i * 0.008, min_r=0.036)

    # Sculpted angular armored gorget collar (swept high collar like Mass Effect / Star Citizen)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.52, radius2=0.38, depth=0.24)
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        y *= 0.86
        if y < 0 and z > 0:
            z -= 0.09 * (1.0 - min(1.0, abs(x) / 0.42))  # Low V-dip in front, tall armored guard in back!
        elif y > 0 and z > 0:
            z += 0.14 * (y / 0.45)  # High protective armored nape collar!
        v.co = Vector((x, y + 0.02, z + 0.05))
    link_bmesh_obj("ArmorCollar", bm, armor_mat, subdiv=0, bevel=0.018)

    # Faceted angular breastplate (BMesh trapezoid chest armor)
    bm2 = bmesh.new()
    bmesh.ops.create_cube(bm2, size=1.0)
    for v in bm2.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        x *= 1.15 if z > 0 else 0.82
        y *= 0.52
        z *= 0.56
        if y < 0:
            y -= 0.10 * (1.0 - abs(x) / 0.7)  # Angled prow chest ridge
        v.co = Vector((x, y - 0.02, z - 0.25))
    link_bmesh_obj("ChestArmor", bm2, armor_mat, subdiv=0, bevel=0.032)

    # Center sternum plate + illuminated insignia bar
    add_prim('cube', "SternumPlate", (0, -0.34, -0.18), (0.34, 0.10, 0.34), rot=(math.radians(14), 0, 0), mat=dark_mat, bevel=0.018)
    add_prim('cube', "SternumTrim", (0, -0.39, -0.13), (0.14, 0.04, 0.03), rot=(math.radians(14), 0, 0), mat=led_mat, bevel=0.005)
    add_prim('cube', "SternumCrest", (0, -0.39, -0.22), (0.12, 0.04, 0.12), rot=(math.radians(14), math.radians(45), 0), mat=trim_mat, bevel=0.008)

    # Layered faceted angular shoulder pauldrons
    for side in (-1, 1):
        bm3 = bmesh.new()
        bmesh.ops.create_cube(bm3, size=1.0)
        for v in bm3.verts:
            x, y, z = v.co.x, v.co.y, v.co.z
            x *= 0.56 if style == 'juggernaut' else 0.48
            y *= 0.62
            z *= 0.28 if style == 'juggernaut' else 0.22
            if x * side > 0:
                z -= 0.12  # Downward armored slope over outer shoulder
                y *= 0.84
            v.co = Vector((x + side * 0.68, y + 0.04, z - 0.06))
        link_bmesh_obj(f"Pauldron_{side}", bm3, armor_mat, subdiv=0, bevel=0.028)
        # Shoulder accent stripe
        add_prim('cube', f"PauldronStripe_{side}", (side * 0.66, -0.18, 0.04), (0.28, 0.08, 0.03), rot=(math.radians(10), side * math.radians(24), 0), mat=trim_mat, bevel=0.006)


def build_officer_portrait(armor_rgb, dark_rgb, trim_rgb, visor_base, visor_sheen, rim_rgb, bg_rgb, style='executive'):
    setup_portrait_scene(rim_rgb=rim_rgb, bg_rgb=bg_rgb, cam_dist=3.95, target_z=0.40)
    armor = make_armor_mat("ArmorMain", armor_rgb, metallic=0.88, roughness=0.22, coat=0.55)
    dark = make_armor_mat("ArmorDark", dark_rgb, metallic=0.80, roughness=0.34, coat=0.25)
    trim = make_armor_mat("ArmorTrim", trim_rgb, metallic=0.96, roughness=0.14, coat=0.6)
    # Deep mirror-chrome polarized visor (low emission so glossy metallic studio reflections gleam!)
    visor = make_mirror_visor_mat("MirrorVisor", visor_base, visor_sheen, emit_strength=0.10)
    led = make_emissive_mat("StatusLED", visor_sheen, strength=3.2)

    build_sculpted_armor_torso(armor, dark, trim, led, style=style)
    build_sculpted_helmet_mesh("SculptedHelmet", armor, style=style)
    build_sculpted_visor_mesh("MirrorVisorMesh", visor, style=style)

    # Sleek flushed ear-comms & angular temple rails (no protruding cubes!)
    for side in (-1, 1):
        add_prim('cyl', f"CommsHousing_{side}", (side * 0.39, 0.03, 0.52), (0.10, 0.10, 0.07), rot=(0, math.radians(90), 0), mat=dark, bevel=0.014, verts=24)
        add_prim('torus', f"CommsTrim_{side}", (side * 0.425, 0.03, 0.52), (1, 1, 1), rot=(0, math.radians(90), 0), mat=trim, bevel=0, maj_r=0.078, min_r=0.010)
        add_prim('cube', f"TempleRail_{side}", (side * 0.37, -0.06, 0.63), (0.04, 0.24, 0.035), rot=(math.radians(-12), side * math.radians(10), 0), mat=trim, bevel=0.008)
        add_prim('cube', f"CommsLED_{side}", (side * 0.43, -0.04, 0.52), (0.016, 0.04, 0.014), mat=led, bevel=0.003)

    # Flush sculpted chin respirator module
    add_prim('cube', "RespiratorCore", (0, -0.45, 0.31), (0.15, 0.09, 0.11), rot=(math.radians(24), 0, 0), mat=dark, bevel=0.022)
    for k in (-1, 0, 1):
        add_prim('cube', f"RespSlit_{k}", (k * 0.038, -0.495, 0.305), (0.012, 0.014, 0.062), rot=(math.radians(24), 0, 0), mat=trim, bevel=0.003)

    # Distinct Iconic Crest / Hardware per Character
    if style == 'executive':  # Director Vex
        add_prim('cube', "ExecutiveRidge", (0, 0.06, 0.99), (0.085, 0.56, 0.08), rot=(math.radians(-10), 0, 0), mat=trim, bevel=0.018)
        add_prim('cyl', "RangeAntenna", (-0.43, 0.10, 0.80), (0.012, 0.012, 0.42), rot=(math.radians(-12), 0, 0), mat=trim, bevel=0.003)
        add_prim('sphere', "AntNode", (-0.43, 0.145, 1.00), (0.024, 0.024, 0.024), mat=led, bevel=0)
    elif style == 'engineer':  # Chief Engineer Orin
        add_prim('cube', "WeldingVisorHood", (0, -0.22, 0.78), (0.58, 0.30, 0.09), rot=(math.radians(-16), 0, 0), mat=trim, bevel=0.022)
        for side in (-1, 1):
            add_prim('cyl', f"WorkLamp_{side}", (side * 0.43, -0.10, 0.68), (0.065, 0.065, 0.20), rot=(math.radians(90), 0, 0), mat=dark, bevel=0.012)
            add_prim('cyl', f"WorkLens_{side}", (side * 0.43, -0.205, 0.68), (0.048, 0.048, 0.02), rot=(math.radians(90), 0, 0), mat=led, bevel=0.004)
    elif style == 'interceptor':  # Ace Kestrel-09
        for side in (-1, 1):
            add_prim('cube', f"AeroFin_{side}", (side * 0.15, 0.16, 0.96), (0.036, 0.54, 0.22), rot=(math.radians(-28), side * math.radians(-16), 0), mat=trim, bevel=0.009)
    elif style == 'juggernaut':  # Warden Ironclad
        add_prim('cube', "SiegeBrowPlate", (0, -0.28, 0.75), (0.64, 0.26, 0.12), rot=(math.radians(-12), 0, 0), mat=armor, bevel=0.024)
        add_prim('cube', "SiegeBridgeBar", (0, -0.45, 0.55), (0.045, 0.06, 0.18), mat=trim, bevel=0.008)
    elif style == 'stealth':  # Archon Virex
        add_prim('cone', "StealthFin", (0, 0.10, 1.02), (0.08, 0.48, 0.26), rot=(math.radians(-20), 0, 0), mat=trim, bevel=0.01, verts=4)
    elif style == 'sovereign':  # Commander Halcyon
        add_prim('cube', "CrownBlade", (0, 0.06, 1.03), (0.055, 0.62, 0.26), rot=(math.radians(-16), 0, 0), mat=trim, bevel=0.014)
        add_prim('cube', "CrownJewel", (0, -0.20, 0.93), (0.06, 0.08, 0.05), mat=led, bevel=0.006)


def build_aria():
    setup_portrait_scene(rim_rgb=(0.14, 0.78, 1.0), bg_rgb=(0.010, 0.032, 0.065), cam_dist=4.65, target_z=0.48)
    white_ti = make_armor_mat("AriaTi", (0.68, 0.76, 0.86), metallic=0.88, roughness=0.22)
    dark_frame = make_armor_mat("AriaDark", (0.08, 0.13, 0.22), metallic=0.88, roughness=0.28)
    sapphire_core = make_mirror_visor_mat("AriaCoreGlass", (0.02, 0.22, 0.48), (0.12, 0.76, 1.0), emit_strength=1.35)
    cyan_glow = make_emissive_mat("AriaGlow", (0.14, 0.80, 1.0), strength=3.4)

    # Sculpted faceted crystalline AI core (deep luminous sapphire, NOT flat white!)
    add_prim('ico', "CoreHeart", (0, 0, 0.50), (0.24, 0.24, 0.24), rot=(0.4, 0.6, 0.2), mat=sapphire_core, bevel=0.008, subdivisions=1)
    add_prim('torus', "CoreEquat", (0, 0, 0.50), (1, 1, 1), rot=(math.radians(78), math.radians(-18), 0), mat=cyan_glow, bevel=0, maj_r=0.30, min_r=0.010)

    # 3 Precision Orbital Gimbal Rings
    add_prim('torus', "RingInner", (0, 0, 0.50), (1, 1, 1), rot=(math.radians(65), math.radians(24), 0), mat=white_ti, bevel=0, maj_r=0.45, min_r=0.028)
    add_prim('torus', "RingInnerLED", (0, 0, 0.50), (1, 1, 1), rot=(math.radians(65), math.radians(24), 0), mat=cyan_glow, bevel=0, maj_r=0.42, min_r=0.007)

    add_prim('torus', "RingMid", (0, 0, 0.50), (1, 1, 1), rot=(math.radians(-42), math.radians(52), math.radians(15)), mat=dark_frame, bevel=0, maj_r=0.60, min_r=0.036)
    add_prim('torus', "RingMidLED", (0, 0, 0.50), (1, 1, 1), rot=(math.radians(-42), math.radians(52), math.radians(15)), mat=cyan_glow, bevel=0, maj_r=0.638, min_r=0.008)

    add_prim('torus', "RingOuter", (0, 0, 0.50), (1, 1, 1), rot=(math.radians(82), math.radians(-12), math.radians(8)), mat=white_ti, bevel=0, maj_r=0.74, min_r=0.030)

    for i in range(6):
        ang = i * (math.pi / 3.0) + math.pi / 6.0
        px = math.cos(ang) * 0.74
        pz = 0.50 + math.sin(ang) * 0.74
        add_prim('cube', f"Petal_{i}", (px, -0.04, pz), (0.12, 0.07, 0.20), rot=(0, -ang + math.pi / 2, 0), mat=dark_frame, bevel=0.012)
        add_prim('cube', f"PetalLED_{i}", (px * 0.91, -0.075, 0.50 + math.sin(ang) * 0.67), (0.03, 0.018, 0.12), rot=(0, -ang + math.pi / 2, 0), mat=cyan_glow, bevel=0.004)

    add_prim('cyl', "Pedestal", (0, 0.08, -0.34), (0.26, 0.26, 0.34), mat=dark_frame, bevel=0.02, verts=8)
    add_prim('torus', "PedestalLED", (0, 0.08, -0.17), (1, 1, 1), mat=cyan_glow, bevel=0, maj_r=0.27, min_r=0.010)


def build_zero_one():
    setup_portrait_scene(rim_rgb=(0.68, 0.30, 1.0), bg_rgb=(0.026, 0.010, 0.052), cam_dist=4.65, target_z=0.47)
    obsidian = make_armor_mat("ZeroObsidian", (0.06, 0.05, 0.10), metallic=0.88, roughness=0.22, bump_strength=0.08)
    silver = make_armor_mat("ZeroSilver", (0.56, 0.54, 0.70), metallic=0.95, roughness=0.18)
    violet_glass = make_mirror_visor_mat("ZeroCore", (0.26, 0.06, 0.50), (0.76, 0.36, 1.0), emit_strength=1.6)
    violet_glow = make_emissive_mat("ZeroGlow", (0.70, 0.32, 1.0), strength=3.6)

    add_prim('cone', "MonoTop", (0, 0, 0.77), (0.39, 0.39, 0.54), rot=(0, 0, math.radians(45)), mat=obsidian, bevel=0.018, verts=4)
    add_prim('cone', "MonoBot", (0, 0, 0.17), (0.39, 0.39, 0.54), rot=(math.radians(180), 0, math.radians(45)), mat=obsidian, bevel=0.018, verts=4)
    add_prim('ico', "Singularity", (0, 0, 0.47), (0.16, 0.16, 0.16), mat=violet_glass, bevel=0, subdivisions=2)
    add_prim('torus', "SingRing", (0, 0, 0.47), (1, 1, 1), rot=(math.radians(78), math.radians(16), 0), mat=violet_glow, bevel=0, maj_r=0.33, min_r=0.014)

    add_prim('torus', "CipherRingA", (0, 0, 0.47), (1, 1, 1), rot=(math.radians(58), math.radians(-38), 0), mat=silver, bevel=0, maj_r=0.66, min_r=0.025)
    add_prim('torus', "CipherRingB", (0, 0, 0.47), (1, 1, 1), rot=(math.radians(-62), math.radians(32), 0), mat=obsidian, bevel=0, maj_r=0.75, min_r=0.028)

    for i in range(4):
        ang = i * (math.pi / 2.0) + math.pi / 4.0
        px = math.cos(ang) * 0.60
        py = math.sin(ang) * 0.22
        add_prim('cube', f"Shard_{i}", (px, py, 0.47 + (0.11 if i % 2 == 0 else -0.09)), (0.085, 0.085, 0.40), rot=(0, 0, ang), mat=obsidian, bevel=0.012)
        add_prim('cube', f"ShardGlow_{i}", (px * 0.90, py - 0.04, 0.47 + (0.11 if i % 2 == 0 else -0.09)), (0.022, 0.022, 0.26), rot=(0, 0, ang), mat=violet_glow, bevel=0.004)


def render_portrait(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"[PORTRAIT BAKED] {path}")


def main():
    build_aria()
    render_portrait("portrait_aria.png")

    build_officer_portrait(
        armor_rgb=(0.08, 0.12, 0.21),
        dark_rgb=(0.04, 0.06, 0.11),
        trim_rgb=(0.86, 0.64, 0.18),
        visor_base=(0.48, 0.30, 0.04),
        visor_sheen=(0.98, 0.72, 0.18),
        rim_rgb=(0.96, 0.72, 0.20),
        bg_rgb=(0.036, 0.026, 0.012),
        style='executive',
    )
    render_portrait("portrait_vex.png")

    build_zero_one()
    render_portrait("portrait_zero_one.png")

    build_officer_portrait(
        armor_rgb=(0.12, 0.18, 0.17),
        dark_rgb=(0.05, 0.08, 0.09),
        trim_rgb=(0.84, 0.56, 0.12),
        visor_base=(0.04, 0.32, 0.22),
        visor_sheen=(0.16, 0.86, 0.54),
        rim_rgb=(0.16, 0.84, 0.52),
        bg_rgb=(0.012, 0.036, 0.028),
        style='engineer',
    )
    render_portrait("portrait_chief_engineer.png")

    build_officer_portrait(
        armor_rgb=(0.17, 0.06, 0.09),
        dark_rgb=(0.06, 0.06, 0.08),
        trim_rgb=(0.88, 0.20, 0.32),
        visor_base=(0.38, 0.05, 0.12),
        visor_sheen=(0.96, 0.28, 0.42),
        rim_rgb=(0.96, 0.28, 0.42),
        bg_rgb=(0.044, 0.012, 0.020),
        style='interceptor',
    )
    render_portrait("portrait_kestrel.png")

    build_officer_portrait(
        armor_rgb=(0.20, 0.22, 0.26),
        dark_rgb=(0.07, 0.08, 0.10),
        trim_rgb=(0.86, 0.40, 0.09),
        visor_base=(0.42, 0.14, 0.02),
        visor_sheen=(0.98, 0.46, 0.10),
        rim_rgb=(0.98, 0.44, 0.12),
        bg_rgb=(0.045, 0.022, 0.010),
        style='juggernaut',
    )
    render_portrait("portrait_ironclad.png")

    build_officer_portrait(
        armor_rgb=(0.09, 0.07, 0.14),
        dark_rgb=(0.04, 0.04, 0.07),
        trim_rgb=(0.74, 0.30, 0.88),
        visor_base=(0.30, 0.05, 0.38),
        visor_sheen=(0.86, 0.34, 0.98),
        rim_rgb=(0.84, 0.32, 0.98),
        bg_rgb=(0.034, 0.012, 0.045),
        style='stealth',
    )
    render_portrait("portrait_virex.png")

    build_officer_portrait(
        armor_rgb=(0.07, 0.07, 0.11),
        dark_rgb=(0.035, 0.035, 0.055),
        trim_rgb=(0.92, 0.70, 0.20),
        visor_base=(0.42, 0.04, 0.10),
        visor_sheen=(0.96, 0.22, 0.34),
        rim_rgb=(0.94, 0.22, 0.34),
        bg_rgb=(0.044, 0.010, 0.020),
        style='sovereign',
    )
    render_portrait("portrait_halcyon.png")

    print("ALL 8 AAA SCULPTED PORTRAITS BAKED!")


if __name__ == "__main__":
    main()
