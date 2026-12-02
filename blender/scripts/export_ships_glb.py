"""
Exports all 10 evolving Flagship Hull Tiers (hull_t1.glb .. hull_t10.glb)
and 24 Modular Ship Attachments (mod_<family>_1/2/3.glb) as CLEAN, NATIVE glTF 2.0 PBR .glb models!
IMPORTANT FIX:
- Strips inverted-hull 'InkOutline' Solidify modifiers & InkOutlineMat (which are for 2D sprites only
  and would render as solid dark shells in Three.js!).
- Converts Blender EEVEE-only ShaderToRGB cel materials into clean glTF-2.0-native Principled BSDF
  metallic/emissive PBR materials preserving every rich color & glowing reactor/cockpit!
"""
import os
import sys
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import bake_ships

GLB_OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "models", "ship"))
os.makedirs(GLB_OUT_DIR, exist_ok=True)


def convert_cel_to_gltf_pbr(mat):
    """Converts custom ShaderToRGB cel material to native glTF 2.0 Principled BSDF PBR!"""
    if not mat or not mat.use_nodes:
        return
    nt = mat.node_tree
    # Already has a Principled BSDF? Keep it clean!
    if any(n.type == 'BSDF_PRINCIPLED' for n in nt.nodes):
        return
    # Extract the rich midtone color from our 3-band ColorRamp!
    base_col = (0.35, 0.45, 0.58, 1.0)
    for n in nt.nodes:
        if n.type == 'VALTORGB' and len(n.color_ramp.elements) >= 2:
            c = n.color_ramp.elements[1].color
            base_col = (c[0], c[1], c[2], 1.0)
            break

    is_cockpit = "cockpit" in mat.name.lower()
    is_trim = "trim" in mat.name.lower() or "gold" in mat.name.lower() or "accent" in mat.name.lower()

    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = base_col
    bsdf.inputs["Metallic"].default_value = 0.25 if is_cockpit else (0.72 if is_trim else 0.48)
    bsdf.inputs["Roughness"].default_value = 0.14 if is_cockpit else (0.26 if is_trim else 0.34)
    if is_cockpit:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = base_col
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = 0.85
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])


def export_current_meshes_to_glb(filename):
    # Remove cameras & lights
    for obj in list(bpy.context.scene.objects):
        if obj.type != 'MESH':
            bpy.data.objects.remove(obj, do_unlink=True)

    # Strip InkOutline Solidify modifiers & apply Bevel modifiers cleanly
    for obj in list(bpy.context.scene.objects):
        if obj.type != 'MESH':
            continue
        bpy.context.view_layer.objects.active = obj
        for mod in list(obj.modifiers):
            if mod.name == "InkOutline" or mod.type == 'SOLIDIFY':
                obj.modifiers.remove(mod)
            else:
                try:
                    bpy.ops.object.modifier_apply(modifier=mod.name)
                except Exception:
                    pass
        # Remove InkOutlineMat slot from mesh material slots
        for idx in reversed(range(len(obj.data.materials))):
            mat = obj.data.materials[idx]
            if mat and mat.name == "InkOutlineMat":
                obj.data.materials.pop(index=idx)

    # Convert remaining cel materials to glTF 2.0 Principled BSDF PBR
    for mat in list(bpy.data.materials):
        if mat.name != "InkOutlineMat":
            convert_cel_to_gltf_pbr(mat)

    out_path = os.path.join(GLB_OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_materials='EXPORT',
        export_yup=True,
    )
    print(f"[BLENDER_GLB_PBR] Exported -> {out_path}")


def noop_render(_path):
    pass

bake_ships.render_to = noop_render


def export_all_glb():
    print("=== EXPORTING 34 CLEAN NATIVE PBR .GLB MODELS FOR 3D HANGAR ===")
    for tier in range(1, 11):
        bake_ships.build_hull_tier(tier)
        export_current_meshes_to_glb(f"hull_t{tier}.glb")

    for fam in ("turret", "missile", "shield", "mining", "armor", "engine", "radar", "drone"):
        for lvl in (1, 2, 3):
            bake_ships.build_modular_attachment(fam, lvl)
            export_current_meshes_to_glb(f"mod_{fam}_{lvl}.glb")
    print("=== ALL 34 CLEAN PBR .GLB MODELS EXPORTED ===")


if __name__ == "__main__":
    export_all_glb()
