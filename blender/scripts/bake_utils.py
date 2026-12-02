"""
Melvor Idle 2-grade Stylized Cel-Shaded + 3D Dark Ink Outline Blender 5.3 pipeline!
KEY FIX: Uses 'Standard' View Transform (NEVER washed-out pale AgX!) + vibrant jewel-tone
2-band toon/metallic shading + optional real 3D Inverted-Hull Dark Outlines (#101319)
so every icon, ore cluster, flagship, boss, and GUI asset is ultra-vivid, saturated,
chunky, razor-sharp, and unmistakably game-art quality!
"""
import os
import math
import bpy
import bmesh


def get_best_engine():
    engines = [item.identifier for item in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    for preferred in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        if preferred in engines:
            return preferred
    return engines[0]


def reset_scene(res_x=512, res_y=512, ortho_scale=6.0, cam_pos=(0, 0, 10), cam_rot=(0, 0, 0)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    engine = get_best_engine()
    scene.render.engine = engine

    if engine in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        if hasattr(scene.eevee, 'taa_render_samples'):
            scene.eevee.taa_render_samples = 24
    elif engine == 'CYCLES':
        scene.cycles.device = 'CPU'
        scene.cycles.samples = 24

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.film_transparent = True

    # STANDARD View Transform preserves 100% rich, vivid, jewel-like saturation (ZERO pale white washout!)
    try:
        scene.view_settings.view_transform = 'Standard'
        scene.view_settings.look = 'None'
    except Exception:
        pass
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    # Subtle neutral-cool dark studio ambient so shadows stay deep & rich (not chalky grey!)
    world = bpy.data.worlds.new("MelvorStudio")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.12, 0.15, 0.22, 1.0)
        bg.inputs[1].default_value = 0.55

    cam_data = bpy.data.cameras.new("OrthoCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_scale
    cam_obj = bpy.data.objects.new("OrthoCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = cam_rot
    scene.camera = cam_obj

    # Crisp directional comic/stylized 3-point lighting
    add_light("KeySun", 'SUN', (4, 5, 8), (math.radians(32), math.radians(-28), 0), energy=2.8, color=(1.0, 0.97, 0.92))
    add_light("FillSun", 'SUN', (-5, -3, 5), (math.radians(-22), math.radians(40), 0), energy=1.05, color=(0.55, 0.78, 1.0))
    add_light("RimSun", 'SUN', (0, -6, 3), (math.radians(-62), 0, 0), energy=1.35, color=(0.35, 0.88, 1.0))

    return scene


def add_light(name, light_type, loc, rot, energy=2.0, size=4.0, color=(1, 1, 1)):
    ldata = bpy.data.lights.new(name=name, type=light_type)
    ldata.energy = energy
    ldata.color = color
    if light_type == 'AREA':
        ldata.size = size
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    bpy.context.scene.collection.objects.link(lobj)
    lobj.location = loc
    lobj.rotation_euler = rot
    return lobj


def get_outline_material():
    name = "InkOutlineMat"
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (0.025, 0.032, 0.052, 1.0)  # crisp Melvor-2 ink outline #0c0e14
    em.inputs["Strength"].default_value = 1.0
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    mat.use_backface_culling = True
    return mat


def add_toon_outline(obj, thickness=0.055):
    """Adds a genuine 3D cel-shaded dark outline via inverted-hull Solidify modifier!"""
    outline_mat = get_outline_material()
    if len(obj.data.materials) == 0:
        return obj
    obj.data.materials.append(outline_mat)
    mod = obj.modifiers.new(name="InkOutline", type='SOLIDIFY')
    mod.thickness = thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.material_offset = len(obj.data.materials) - 1
    return obj


def make_cel_material(name, base_rgb=(0.90, 0.50, 0.12), shadow_mult=0.42, highlight_boost=1.35):
    """Creates a lush 3-band stylized cel-shaded material (shadow -> rich midtone -> crisp highlight) like Melvor Idle 2!"""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diff.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = 'LINEAR'

    r, g, b = base_rgb[0], base_rgb[1], base_rgb[2]
    # 3 crisp stylized shading bands: deep rich shadow, vivid base color, bright specular highlight!
    e0 = ramp.color_ramp.elements[0]
    e0.position = 0.22
    e0.color = (r * shadow_mult, g * shadow_mult, b * shadow_mult * 1.12, 1.0)

    e1 = ramp.color_ramp.elements[1]
    e1.position = 0.52
    e1.color = (r, g, b, 1.0)

    e2 = ramp.color_ramp.elements.new(0.84)
    e2.color = (min(1.0, r * highlight_boost + 0.08), min(1.0, g * highlight_boost + 0.08), min(1.0, b * highlight_boost + 0.08), 1.0)

    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.0

    nt.links.new(diff.outputs["BSDF"], s2r.inputs["Shader"])
    nt.links.new(s2r.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


def make_pbr_material(name, base_color=(0.24, 0.32, 0.44, 1.0), metallic=0.45, roughness=0.32, emission=(0, 0, 0, 1), emission_strength=0.0, alpha=1.0):
    """Rich saturated PBR material under Standard color transform (zero washed-out white!)."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Base Color'].default_value = base_color
        bsdf.inputs['Metallic'].default_value = min(0.55, metallic)
        bsdf.inputs['Roughness'].default_value = max(0.18, roughness)
        if 'Emission Color' in bsdf.inputs:
            bsdf.inputs['Emission Color'].default_value = emission
        elif 'Emission' in bsdf.inputs:
            bsdf.inputs['Emission'].default_value = emission
        if 'Emission Strength' in bsdf.inputs:
            # Under Standard view transform, keep emission_strength ~1.1..1.5 so color stays VIVID, not white!
            bsdf.inputs['Emission Strength'].default_value = min(1.6, emission_strength * 0.35) if emission_strength > 0 else 0.0
        if alpha < 1.0 and 'Alpha' in bsdf.inputs:
            bsdf.inputs['Alpha'].default_value = alpha
            if hasattr(mat, 'blend_method'):
                mat.blend_method = 'BLEND'
    return mat


def add_bevel(obj, width=0.03, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(28)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def add_box(name, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.03, outline=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def add_cylinder(name, radius=0.5, depth=1.0, vertices=20, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02, outline=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def add_cone(name, radius1=0.6, radius2=0.05, depth=1.2, vertices=8, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02, outline=0.0):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius1, radius2=radius2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def add_prism_polygon(name, points_2d, depth=0.3, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.025, outline=0.0):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    bm = bmesh.new()
    bottom_verts = [bm.verts.new((x, y, -depth * 0.5)) for (x, y) in points_2d]
    top_verts = [bm.verts.new((x, y, depth * 0.5)) for (x, y) in points_2d]
    bm.faces.new(list(reversed(bottom_verts)))
    bm.faces.new(top_verts)
    n = len(points_2d)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([bottom_verts[i], bottom_verts[j], top_verts[j], top_verts[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def add_lofted_hull(name, sections, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02, outline=0.0, cap_ends=True):
    """
    Creates a TRUE 3D aerodynamic lofted spaceship hull from cross-section stations along Y!
    Each station in `sections` is `(y_pos, [(x0, z0), (x1, z1), ...])` with the same number of points (ordered CCW in XZ).
    Produces sleek faceted starfighter noses, sloped fuselages, chine ridges, and tapered engine sterns!
    """
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    rings = []
    for y_pos, pts_xz in sections:
        ring = [bm.verts.new((x, y_pos, z)) for (x, z) in pts_xz]
        rings.append(ring)

    n_pts = len(rings[0])
    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for j in range(n_pts):
            jn = (j + 1) % n_pts
            try:
                bm.faces.new([r0[j], r0[jn], r1[jn], r1[j]])
            except ValueError:
                pass

    if cap_ends and len(rings) >= 2:
        try:
            bm.faces.new(list(reversed(rings[0])))
        except ValueError:
            pass
        try:
            bm.faces.new(rings[-1])
        except ValueError:
            pass

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj.location = loc
    obj.rotation_euler = rot
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    else:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    if mat:
        obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def add_tapered_wing(name, root_chord_pts, tip_chord_pts, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.015, outline=0.0):
    """
    Creates a TRUE 3D airfoil-tapered swept starship wing from a 3D root loop `(x, y, z)` to a 3D tip loop `(x, y, z)`.
    Both loops must have equal vertex counts ordered consistently around the wing cross-section.
    """
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    r0 = [bm.verts.new(p) for p in root_chord_pts]
    r1 = [bm.verts.new(p) for p in tip_chord_pts]
    n = len(r0)
    for j in range(n):
        jn = (j + 1) % n
        try:
            bm.faces.new([r0[j], r0[jn], r1[jn], r1[j]])
        except ValueError:
            pass
    try:
        bm.faces.new(list(reversed(r0)))
    except ValueError:
        pass
    try:
        bm.faces.new(r1)
    except ValueError:
        pass

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj.location = loc
    obj.rotation_euler = rot
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    if mat:
        obj.data.materials.append(mat)
    if outline > 0:
        add_toon_outline(obj, outline)
    return obj


def render_to(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.context.scene.render.filepath = filepath
    bpy.ops.render.render(write_still=True)
    print(f"[BLENDER_BAKE] Rendered -> {filepath}")
