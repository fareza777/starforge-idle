"""
STARFORGE ship asset pipeline (Blender 4.5+, Cycles bake + EEVEE sprite).

For every hull tier and modular part this:
  1. builds the geometry with bake_ships.build_* (sprite render suppressed),
  2. strips per-object ink outlines, applies bevels and joins everything into one mesh
     whose vertices live in world space (origin at 0,0,0, same frame as the old GLBs),
  3. swaps every source material for a procedural sci-fi PBR "role" material
     (panel lines, grime, edge wear, livery stripes, hazard stripes, emissive glows),
  4. smart-UV unwraps and Cycles-bakes the procedural look into textures:
        <name>_basecolor (sRGB), <name>_orm (AO R / roughness G / metallic B, linear),
        <name>_normal (tangent space, linear), <name>_emissive (sRGB)
  5. rebuilds glTF metallicRoughness materials from those textures and exports a GLB
     (WebP-compressed textures, tangents included),
  6. renders the 2D sprite PNG from the textured model with the original camera.

Material contract for the web viewer:
  hull_t*.glb  -> "HullBody"   : paintable body (tint this one; no emissive texture)
                  "HullDetail" : trims, dark machinery, glass, glows (emissive texture, strength 2)
  mod_*.glb    -> "ModPart"    : single material (emissive texture, strength 2)
All materials share one texture set per model (same UV layout).
"""
import os
import sys
import math
import bpy
import numpy as np

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import bake_ships  # noqa: E402
import bake_utils  # noqa: E402

ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
GLB_OUT_DIR = os.path.join(ROOT, "public", "assets", "models", "ship")
PNG_OUT_DIR = os.path.join(ROOT, "public", "assets", "baked", "ship")

HULL_TEX = int(os.environ.get("SF_HULL_TEX", "2048"))
MOD_TEX = int(os.environ.get("SF_MOD_TEX", "1024"))
BAKE_SAMPLES = int(os.environ.get("SF_BAKE_SAMPLES", "24"))
WEBP_QUALITY = int(os.environ.get("SF_WEBP_QUALITY", "80"))

# ------------------------------------------------------------------ roles

# role -> (metallic, roughness, emission strength, paintable)
ROLE_PARAMS = {
    "body": (0.42, 0.40, 0.0, True),
    "body2": (0.45, 0.44, 0.0, True),
    "trim": (0.80, 0.30, 0.0, False),
    "dark": (0.55, 0.52, 0.0, False),
    "steel": (0.78, 0.34, 0.0, False),
    "glass": (0.20, 0.08, 0.55, False),
    "glow": (0.00, 0.30, 1.0, False),
    "nav": (0.00, 0.30, 1.0, False),
    "outline": (0.0, 1.0, 0.0, False),
}


def role_of(mat_name: str) -> str:
    n = mat_name.lower()
    if "inkoutline" in n:
        return "outline"
    if "cockpit" in n or "glass" in n:
        return "glass"
    if "glow" in n:
        return "glow"
    if n.startswith("nav"):
        return "nav"
    if "trim" in n or "accent" in n:
        return "trim"
    if "dark" in n:
        return "dark"
    if "secondary" in n:
        return "body2"
    if "steel" in n:
        return "steel"
    if "hullmain" in n:
        return "body"
    return "body2"


def material_base_color(mat):
    """Reads the representative linear RGB of a cel (ColorRamp midtone) or Principled material."""
    if not mat or not mat.use_nodes:
        return (0.4, 0.45, 0.55)
    for n in mat.node_tree.nodes:
        if n.type == 'VALTORGB' and len(n.color_ramp.elements) >= 2:
            c = n.color_ramp.elements[1].color
            return (c[0], c[1], c[2])
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            c = n.inputs['Base Color'].default_value
            return (c[0], c[1], c[2])
    return (0.4, 0.45, 0.55)


# ------------------------------------------------------------------ scene prep

def strip_outlines_and_apply():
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
                except Exception as exc:  # keep going, report
                    print(f"[SHIP_PIPELINE] modifier apply failed on {obj.name}: {exc}")
        for idx in reversed(range(len(obj.data.materials))):
            m = obj.data.materials[idx]
            if m and m.name.startswith("InkOutlineMat"):
                obj.data.materials.pop(index=idx)


def join_meshes(name):
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    if not meshes:
        raise RuntimeError("no meshes to join")
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    ship = bpy.context.view_layer.objects.active
    ship.name = name
    ship.data.name = name + "_mesh"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.quads_convert_to_tris(quad_method='BEAUTY', ngon_method='BEAUTY')
    bpy.ops.object.mode_set(mode='OBJECT')
    # sharp-ish shading: smooth by angle so bevels catch light without smearing flats
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    except Exception:
        for p in ship.data.polygons:
            p.use_smooth = True
    return ship


def smart_uv(obj, margin=0.004):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=margin, area_weight=0.0, scale_to_bounds=False)
    try:
        bpy.ops.uv.pack_islands(margin=margin, rotate=True)
    except TypeError:
        bpy.ops.uv.pack_islands(margin=margin)
    bpy.ops.object.mode_set(mode='OBJECT')


# ------------------------------------------------------------------ procedural material

def _n(nt, kind, loc=(0, 0)):
    node = nt.nodes.new(kind)
    node.location = loc
    return node


def _set(node, name, value):
    if name in node.inputs:
        node.inputs[name].default_value = value


def build_procedural_material(src_mat, role, accent_rgb, detail_scale=1.0, stripe=True):
    """Returns (material, sockets) where sockets maps pass -> output socket to bake."""
    base_rgb = material_base_color(src_mat)
    metal_v, rough_v, emit_v, _paint = ROLE_PARAMS[role]
    mat = bpy.data.materials.new(name=f"P_{role}_{src_mat.name if src_mat else 'none'}")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    L = nt.links.new

    out = _n(nt, "ShaderNodeOutputMaterial", (1600, 0))
    bsdf = _n(nt, "ShaderNodeBsdfPrincipled", (1300, 0))
    L(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = _n(nt, "ShaderNodeTexCoord", (-1400, 0))
    geo = _n(nt, "ShaderNodeNewGeometry", (-1400, -300))
    sepn = _n(nt, "ShaderNodeSeparateXYZ", (-1200, -300))
    L(geo.outputs["Normal"], sepn.inputs[0])
    sepp = _n(nt, "ShaderNodeSeparateXYZ", (-1200, -500))
    L(tc.outputs["Object"], sepp.inputs[0])

    stretch = _n(nt, "ShaderNodeMapping", (-1250, 300))
    stretch.inputs["Scale"].default_value = (1.0, 0.45, 1.6)
    L(tc.outputs["Object"], stretch.inputs["Vector"])

    def panel_lines(scale, width, loc):
        v1 = _n(nt, "ShaderNodeTexVoronoi", loc)
        v1.voronoi_dimensions = '3D'
        v1.feature = 'F1'
        v1.distance = 'CHEBYCHEV'
        _set(v1, "Scale", scale)
        _set(v1, "Randomness", 0.30)
        v2 = _n(nt, "ShaderNodeTexVoronoi", (loc[0], loc[1] - 220))
        v2.voronoi_dimensions = '3D'
        v2.feature = 'F2'
        v2.distance = 'CHEBYCHEV'
        _set(v2, "Scale", scale)
        _set(v2, "Randomness", 0.30)
        L(stretch.outputs["Vector"], v1.inputs["Vector"])
        L(stretch.outputs["Vector"], v2.inputs["Vector"])
        sub = _n(nt, "ShaderNodeMath", (loc[0] + 200, loc[1]))
        sub.operation = 'SUBTRACT'
        L(v2.outputs["Distance"], sub.inputs[0])
        L(v1.outputs["Distance"], sub.inputs[1])
        mr = _n(nt, "ShaderNodeMapRange", (loc[0] + 380, loc[1]))
        mr.clamp = True
        mr.inputs["From Min"].default_value = 0.0
        mr.inputs["From Max"].default_value = width
        mr.inputs["To Min"].default_value = 1.0
        mr.inputs["To Max"].default_value = 0.0
        L(sub.outputs[0], mr.inputs["Value"])
        return mr.outputs["Result"], v1.outputs["Color"]

    lines_big, cell_col = panel_lines(2.4 * detail_scale, 0.016, (-1000, 400))
    lines_small, _ = panel_lines(6.0 * detail_scale, 0.012, (-1000, 0))

    # per-panel tone variation (subtle patchwork)
    cell_bw = _n(nt, "ShaderNodeRGBToBW", (-500, 600))
    L(cell_col, cell_bw.inputs[0])
    tone = _n(nt, "ShaderNodeMapRange", (-320, 600))
    tone.inputs["To Min"].default_value = 0.90
    tone.inputs["To Max"].default_value = 1.08
    L(cell_bw.outputs[0], tone.inputs["Value"])

    # grime: noise * cavity (AO)
    noise = _n(nt, "ShaderNodeTexNoise", (-1000, -500))
    _set(noise, "Scale", 3.2)
    _set(noise, "Detail", 8.0)
    _set(noise, "Roughness", 0.62)
    L(tc.outputs["Object"], noise.inputs["Vector"])
    ao = _n(nt, "ShaderNodeAmbientOcclusion", (-1000, -800))
    ao.samples = 16
    _set(ao, "Distance", 0.35)
    cav = _n(nt, "ShaderNodeMath", (-800, -800))
    cav.operation = 'SUBTRACT'
    cav.inputs[0].default_value = 1.0
    L(ao.outputs["AO"], cav.inputs[1])
    grime_n = _n(nt, "ShaderNodeMapRange", (-800, -500))
    grime_n.inputs["From Min"].default_value = 0.45
    grime_n.inputs["From Max"].default_value = 0.75
    L(noise.outputs["Fac"], grime_n.inputs["Value"])
    grime = _n(nt, "ShaderNodeMath", (-600, -650))
    grime.operation = 'MULTIPLY_ADD'  # cavity*1.6 + noise*0.25
    L(cav.outputs[0], grime.inputs[0])
    grime.inputs[1].default_value = 1.6
    g2 = _n(nt, "ShaderNodeMath", (-600, -500))
    g2.operation = 'MULTIPLY'
    L(grime_n.outputs["Result"], g2.inputs[0])
    g2.inputs[1].default_value = 0.22
    L(g2.outputs[0], grime.inputs[2])
    grime_c = _n(nt, "ShaderNodeClamp", (-420, -600))
    L(grime.outputs[0], grime_c.inputs["Value"])

    # edge wear: bevel normal vs true normal
    bev = _n(nt, "ShaderNodeBevel", (-1000, -1050))
    bev.samples = 8
    _set(bev, "Radius", 0.018)
    dot = _n(nt, "ShaderNodeVectorMath", (-800, -1050))
    dot.operation = 'DOT_PRODUCT'
    L(bev.outputs["Normal"], dot.inputs[0])
    L(geo.outputs["Normal"], dot.inputs[1])
    edge = _n(nt, "ShaderNodeMapRange", (-600, -1050))
    edge.clamp = True
    edge.inputs["From Min"].default_value = 0.985
    edge.inputs["From Max"].default_value = 0.90
    L(dot.outputs["Value"], edge.inputs["Value"])
    wn = _n(nt, "ShaderNodeTexNoise", (-800, -1250))
    _set(wn, "Scale", 14.0)
    _set(wn, "Detail", 4.0)
    L(tc.outputs["Object"], wn.inputs["Vector"])
    wear = _n(nt, "ShaderNodeMath", (-420, -1100))
    wear.operation = 'MULTIPLY'
    L(edge.outputs["Result"], wear.inputs[0])
    wmr = _n(nt, "ShaderNodeMapRange", (-600, -1250))
    wmr.inputs["From Min"].default_value = 0.35
    wmr.inputs["From Max"].default_value = 0.6
    L(wn.outputs["Fac"], wmr.inputs["Value"])
    L(wmr.outputs["Result"], wear.inputs[1])
    if role in ("glow", "nav", "glass"):
        wear.inputs[1].default_value = 0.0
        if wmr.outputs["Result"].links:
            nt.links.remove(wmr.outputs["Result"].links[0])

    # ---------------- base colour
    base = _n(nt, "ShaderNodeRGB", (-500, 300))
    base.outputs[0].default_value = (*base_rgb, 1.0)
    col = base.outputs[0]

    toned = _n(nt, "ShaderNodeVectorMath", (-150, 450))
    toned.operation = 'SCALE'
    L(col, toned.inputs[0])
    L(tone.outputs["Result"], toned.inputs["Scale"])
    col = toned.outputs["Vector"]

    top_mask = None
    if stripe and role in ("body", "body2"):
        # dorsal livery stripe pair along the spine (top faces only)
        ax = _n(nt, "ShaderNodeMath", (-900, -1500))
        ax.operation = 'ABSOLUTE'
        L(sepp.outputs["X"], ax.inputs[0])
        # stripe between |x| 0.10 .. 0.17
        b1 = _n(nt, "ShaderNodeMath", (-700, -1650))
        b1.operation = 'COMPARE'
        b1.inputs[1].default_value = 0.135
        b1.inputs[2].default_value = 0.035
        L(ax.outputs[0], b1.inputs[0])
        top = _n(nt, "ShaderNodeMath", (-700, -1800))
        top.operation = 'GREATER_THAN'
        top.inputs[1].default_value = 0.55
        L(sepn.outputs["Z"], top.inputs[0])
        top_mask = _n(nt, "ShaderNodeMath", (-500, -1700))
        top_mask.operation = 'MULTIPLY'
        L(b1.outputs[0], top_mask.inputs[0])
        L(top.outputs[0], top_mask.inputs[1])
        acc = _n(nt, "ShaderNodeRGB", (-500, -1500))
        acc.outputs[0].default_value = (*accent_rgb, 1.0)
        mix_s = _n(nt, "ShaderNodeMix", (0, 300))
        mix_s.data_type = 'RGBA'
        mix_s.blend_type = 'MIX'
        L(top_mask.outputs[0], mix_s.inputs["Factor"])
        L(col, mix_s.inputs[6])
        L(acc.outputs[0], mix_s.inputs[7])
        col = mix_s.outputs[2]

    if role == "trim":
        # diagonal hazard chevrons on trim
        wave = _n(nt, "ShaderNodeTexWave", (-700, 900))
        wave.wave_type = 'BANDS'
        wave.bands_direction = 'DIAGONAL'
        wave.wave_profile = 'SAW'
        _set(wave, "Scale", 5.0)
        L(tc.outputs["Object"], wave.inputs["Vector"])
        hz = _n(nt, "ShaderNodeMath", (-500, 900))
        hz.operation = 'GREATER_THAN'
        hz.inputs[1].default_value = 0.5
        L(wave.outputs["Fac"], hz.inputs[0])
        hzn = _n(nt, "ShaderNodeTexNoise", (-700, 1100))
        _set(hzn, "Scale", 1.4)
        L(tc.outputs["Object"], hzn.inputs["Vector"])
        hzm = _n(nt, "ShaderNodeMath", (-500, 1100))
        hzm.operation = 'GREATER_THAN'
        hzm.inputs[1].default_value = 0.62
        L(hzn.outputs["Fac"], hzm.inputs[0])
        hz2 = _n(nt, "ShaderNodeMath", (-350, 1000))
        hz2.operation = 'MULTIPLY'
        L(hz.outputs[0], hz2.inputs[0])
        L(hzm.outputs[0], hz2.inputs[1])
        hz3 = _n(nt, "ShaderNodeMath", (-200, 1000))
        hz3.operation = 'MULTIPLY'
        hz3.inputs[1].default_value = 0.78
        L(hz2.outputs[0], hz3.inputs[0])
        dk = _n(nt, "ShaderNodeRGB", (-200, 1150))
        dk.outputs[0].default_value = (0.02, 0.022, 0.03, 1.0)
        mix_h = _n(nt, "ShaderNodeMix", (100, 700))
        mix_h.data_type = 'RGBA'
        L(hz3.outputs[0], mix_h.inputs["Factor"])
        L(col, mix_h.inputs[6])
        L(dk.outputs[0], mix_h.inputs[7])
        col = mix_h.outputs[2]

    if role not in ("glow", "nav", "glass"):
        # panel line darkening
        lines = _n(nt, "ShaderNodeMath", (-200, 150))
        lines.operation = 'MULTIPLY_ADD'
        L(lines_small, lines.inputs[0])
        lines.inputs[1].default_value = 0.45
        L(lines_big, lines.inputs[2])
        lines_c = _n(nt, "ShaderNodeClamp", (-50, 150))
        L(lines.outputs[0], lines_c.inputs["Value"])
        lf = _n(nt, "ShaderNodeMath", (100, 150))
        lf.operation = 'MULTIPLY'
        lf.inputs[1].default_value = 0.62
        L(lines_c.outputs[0], lf.inputs[0])
        mix_l = _n(nt, "ShaderNodeMix", (300, 300))
        mix_l.data_type = 'RGBA'
        mix_l.blend_type = 'MULTIPLY'
        L(lf.outputs[0], mix_l.inputs["Factor"])
        L(col, mix_l.inputs[6])
        mix_l.inputs[7].default_value = (0.18, 0.19, 0.22, 1.0)
        col = mix_l.outputs[2]

        # grime multiply
        gf = _n(nt, "ShaderNodeMath", (350, -300))
        gf.operation = 'MULTIPLY'
        gf.inputs[1].default_value = 0.55
        L(grime_c.outputs[0], gf.inputs[0])
        mix_g = _n(nt, "ShaderNodeMix", (550, 300))
        mix_g.data_type = 'RGBA'
        mix_g.blend_type = 'MULTIPLY'
        L(gf.outputs[0], mix_g.inputs["Factor"])
        L(col, mix_g.inputs[6])
        mix_g.inputs[7].default_value = (0.20, 0.17, 0.13, 1.0)
        col = mix_g.outputs[2]

        # bare-metal edge wear
        mix_w = _n(nt, "ShaderNodeMix", (750, 300))
        mix_w.data_type = 'RGBA'
        L(wear.outputs[0], mix_w.inputs["Factor"])
        L(col, mix_w.inputs[6])
        mix_w.inputs[7].default_value = (0.62, 0.64, 0.68, 1.0)
        col = mix_w.outputs[2]
    else:
        lines_c = None

    base_out = col

    # ---------------- roughness
    rough = _n(nt, "ShaderNodeMath", (700, -200))
    rough.operation = 'MULTIPLY_ADD'
    L(grime_c.outputs[0], rough.inputs[0])
    rough.inputs[1].default_value = 0.22 if role not in ("glass", "glow", "nav") else 0.0
    rough.inputs[2].default_value = rough_v
    rough2 = _n(nt, "ShaderNodeMath", (850, -200))
    rough2.operation = 'MULTIPLY_ADD'
    L(wear.outputs[0], rough2.inputs[0])
    rough2.inputs[1].default_value = -0.18
    L(rough.outputs[0], rough2.inputs[2])
    rough_c = _n(nt, "ShaderNodeClamp", (1000, -200))
    L(rough2.outputs[0], rough_c.inputs["Value"])
    rough_out = rough_c.outputs[0]

    # ---------------- metallic
    metal = _n(nt, "ShaderNodeMix", (1000, -400))
    metal.data_type = 'FLOAT'
    L(wear.outputs[0], metal.inputs["Factor"])
    metal.inputs[2].default_value = metal_v
    metal.inputs[3].default_value = 0.92
    metal_out = metal.outputs[0]

    # ---------------- emission colour (0..1, strength applied in final material)
    emit_rgb = _n(nt, "ShaderNodeRGB", (700, -600))
    if role in ("glow", "nav"):
        emit_rgb.outputs[0].default_value = (*base_rgb, 1.0)
        emit_out = emit_rgb.outputs[0]
    elif role == "glass":
        # glass: dim emissive with brighter canopy frame-grid
        emit_rgb.outputs[0].default_value = (base_rgb[0] * 0.45, base_rgb[1] * 0.45, base_rgb[2] * 0.45, 1.0)
        emit_out = emit_rgb.outputs[0]
    else:
        emit_rgb.outputs[0].default_value = (0, 0, 0, 1)
        emit_out = emit_rgb.outputs[0]

    # ---------------- normal (bevel normal + panel-line bump)
    if lines_c is not None:
        bump_h = _n(nt, "ShaderNodeMath", (700, -900))
        bump_h.operation = 'MULTIPLY'
        bump_h.inputs[1].default_value = -1.0
        L(lines_c.outputs[0], bump_h.inputs[0])
        bump = _n(nt, "ShaderNodeBump", (1000, -900))
        _set(bump, "Strength", 0.55)
        _set(bump, "Distance", 0.012)
        L(bump_h.outputs[0], bump.inputs["Height"])
        L(bev.outputs["Normal"], bump.inputs["Normal"])
        normal_out = bump.outputs["Normal"]
    else:
        normal_out = bev.outputs["Normal"]

    L(base_out, bsdf.inputs["Base Color"])
    L(rough_out, bsdf.inputs["Roughness"])
    L(metal_out, bsdf.inputs["Metallic"])
    L(normal_out, bsdf.inputs["Normal"])
    if "Emission Color" in bsdf.inputs:
        L(emit_out, bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 1.0 if emit_v > 0 else 0.0

    emit_shader = _n(nt, "ShaderNodeEmission", (1300, -500))
    emit_shader.inputs["Strength"].default_value = 1.0

    img_node = _n(nt, "ShaderNodeTexImage", (1300, 400))
    img_node.name = "BAKE_TARGET"

    sockets = {
        "base": base_out,
        "rough": rough_out,
        "metal": metal_out,
        "emit": emit_out,
    }
    return mat, {"out": out, "bsdf": bsdf, "emit": emit_shader, "img": img_node, "sockets": sockets}


# ------------------------------------------------------------------ bake

def setup_cycles(samples):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'CUDA'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == 'CUDA'
        scene.cycles.device = 'GPU'
    except Exception as exc:
        print(f"[SHIP_PIPELINE] GPU unavailable, using CPU: {exc}")
        scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.render.bake.margin = 12
    scene.render.bake.use_clear = True
    scene.render.bake.target = 'IMAGE_TEXTURES'


def new_image(name, size, non_color, is_float=False):
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    img = bpy.data.images.new(name, width=size, height=size, alpha=False, float_buffer=is_float)
    img.colorspace_settings.name = 'Non-Color' if non_color else 'sRGB'
    return img


def bake_pass(obj, mat_infos, bake_type, image, socket_key=None):
    for info in mat_infos:
        nt = info["mat"].node_tree
        img_node = info["img"]
        img_node.image = image
        for n in nt.nodes:
            n.select = False
        img_node.select = True
        nt.nodes.active = img_node
        # route
        for link in list(info["out"].inputs["Surface"].links):
            nt.links.remove(link)
        if socket_key:
            sock = info["sockets"][socket_key]
            for link in list(info["emit"].inputs["Color"].links):
                nt.links.remove(link)
            nt.links.new(sock, info["emit"].inputs["Color"])
            nt.links.new(info["emit"].outputs["Emission"], info["out"].inputs["Surface"])
        else:
            nt.links.new(info["bsdf"].outputs["BSDF"], info["out"].inputs["Surface"])

    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    kwargs = {"type": bake_type}
    if bake_type == 'NORMAL':
        kwargs.update(normal_space='TANGENT')
    bpy.ops.object.bake(**kwargs)


def pixels_np(img):
    arr = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    return arr.reshape((-1, 4))


def bake_texture_set(obj, mat_infos, size, prefix, tmp_dir):
    t_base = new_image(f"{prefix}_basecolor", size, non_color=False)
    t_emit = new_image(f"{prefix}_emissive", size, non_color=False)
    t_norm = new_image(f"{prefix}_normal", size, non_color=True)
    t_orm = new_image(f"{prefix}_orm", size, non_color=True)
    f_ao = new_image(f"{prefix}__ao", size, non_color=True, is_float=True)
    f_r = new_image(f"{prefix}__r", size, non_color=True, is_float=True)
    f_m = new_image(f"{prefix}__m", size, non_color=True, is_float=True)

    bake_pass(obj, mat_infos, 'EMIT', t_base, "base")
    bake_pass(obj, mat_infos, 'EMIT', f_r, "rough")
    bake_pass(obj, mat_infos, 'EMIT', f_m, "metal")
    bake_pass(obj, mat_infos, 'EMIT', t_emit, "emit")
    bake_pass(obj, mat_infos, 'NORMAL', t_norm, None)
    bpy.context.scene.world.light_settings.distance = 0.6
    bake_pass(obj, mat_infos, 'AO', f_ao, None)

    ao = pixels_np(f_ao)[:, 0]
    r = pixels_np(f_r)[:, 0]
    m = pixels_np(f_m)[:, 0]
    ao = 0.35 + 0.65 * np.clip(ao, 0, 1)  # soften: glTF AO only affects indirect light
    orm = np.stack([ao, r, m, np.ones_like(ao)], axis=1).astype(np.float32)
    t_orm.pixels.foreach_set(orm.ravel())

    # bake a touch of AO into base colour so sprites/unlit views keep depth
    base = pixels_np(t_base)
    base[:, :3] *= (0.55 + 0.45 * ao)[:, None]
    t_base.pixels.foreach_set(base.ravel())

    out = {}
    for key, img in (("base", t_base), ("emit", t_emit), ("normal", t_norm), ("orm", t_orm)):
        path = os.path.join(tmp_dir, f"{img.name}.png")
        img.filepath_raw = path
        img.file_format = 'PNG'
        img.save()
        out[key] = img
    for img in (f_ao, f_r, f_m):
        bpy.data.images.remove(img)
    return out


# ------------------------------------------------------------------ final glTF materials

def gltf_output_group():
    name = "glTF Material Output"
    if name in bpy.data.node_groups:
        return bpy.data.node_groups[name]
    ng = bpy.data.node_groups.new(name, 'ShaderNodeTree')
    ng.interface.new_socket("Occlusion", in_out='INPUT', socket_type='NodeSocketFloat')
    ng.nodes.new("NodeGroupInput")
    return ng


def build_final_material(name, tex, emissive=True, emission_strength=2.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    L = nt.links.new
    out = _n(nt, "ShaderNodeOutputMaterial", (900, 0))
    bsdf = _n(nt, "ShaderNodeBsdfPrincipled", (600, 0))
    L(bsdf.outputs["BSDF"], out.inputs["Surface"])

    t_base = _n(nt, "ShaderNodeTexImage", (0, 300))
    t_base.image = tex["base"]
    L(t_base.outputs["Color"], bsdf.inputs["Base Color"])

    t_orm = _n(nt, "ShaderNodeTexImage", (0, 0))
    t_orm.image = tex["orm"]
    sep = _n(nt, "ShaderNodeSeparateColor", (250, 0))
    L(t_orm.outputs["Color"], sep.inputs["Color"])
    L(sep.outputs["Green"], bsdf.inputs["Roughness"])
    L(sep.outputs["Blue"], bsdf.inputs["Metallic"])
    grp = _n(nt, "ShaderNodeGroup", (600, -450))
    grp.node_tree = gltf_output_group()
    L(sep.outputs["Red"], grp.inputs["Occlusion"])

    t_norm = _n(nt, "ShaderNodeTexImage", (0, -300))
    t_norm.image = tex["normal"]
    nmap = _n(nt, "ShaderNodeNormalMap", (300, -300))
    L(t_norm.outputs["Color"], nmap.inputs["Color"])
    L(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if emissive:
        t_emit = _n(nt, "ShaderNodeTexImage", (0, -600))
        t_emit.image = tex["emit"]
        L(t_emit.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    else:
        bsdf.inputs["Emission Strength"].default_value = 0.0
    return mat


# ------------------------------------------------------------------ export + sprite

def export_glb(obj, filename):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    path = os.path.join(GLB_OUT_DIR, filename)
    kwargs = dict(
        filepath=path,
        export_format='GLB',
        use_selection=True,
        export_materials='EXPORT',
        export_yup=True,
        export_apply=True,
        export_tangents=False,
        export_image_format='WEBP',
        export_image_quality=WEBP_QUALITY,
    )
    try:
        bpy.ops.export_scene.gltf(**kwargs)
    except TypeError:
        kwargs.pop("export_image_quality", None)
        kwargs["export_image_format"] = 'JPEG'
        bpy.ops.export_scene.gltf(**kwargs)
    print(f"[SHIP_PIPELINE] GLB -> {path} ({os.path.getsize(path) / 1024:.0f} KB)")


def render_sprite(obj, filename, outline=0.022):
    scene = bpy.context.scene
    scene.render.engine = bake_utils.get_best_engine()
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 48
    # brighter cool studio world so metals have something to reflect
    world = scene.world
    bg = next((n for n in world.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg:
        bg.inputs[0].default_value = (0.30, 0.36, 0.48, 1.0)
        bg.inputs[1].default_value = 0.85
    ink = bake_utils.get_outline_material()
    obj.data.materials.append(ink)
    mod = obj.modifiers.new(name="InkOutline", type='SOLIDIFY')
    mod.thickness = outline
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.material_offset = len(obj.data.materials) - 1
    mod.use_rim = False
    bake_utils.render_to(os.path.join(PNG_OUT_DIR, filename))


# ------------------------------------------------------------------ orchestration

def _noop_render(_path):
    pass


def process_model(kind, key, builder, tmp_dir, sprite_name, glb_name):
    orig_render = bake_ships.render_to
    bake_ships.render_to = _noop_render
    try:
        builder()
    finally:
        bake_ships.render_to = orig_render

    strip_outlines_and_apply()
    ship = join_meshes(f"{kind}_{key}")

    accent = (0.95, 0.55, 0.12)
    for m in ship.data.materials:
        if m and role_of(m.name) == "trim":
            accent = material_base_color(m)
            break

    # swap to procedural role materials
    mat_infos = []
    roles = []
    for idx, m in enumerate(list(ship.data.materials)):
        role = role_of(m.name if m else "")
        pm, info = build_procedural_material(m, role, accent, detail_scale=1.0 if kind == "hull" else 1.6, stripe=(kind == "hull"))
        info["mat"] = pm
        ship.data.materials[idx] = pm
        mat_infos.append(info)
        roles.append(role)

    smart_uv(ship, margin=0.003 if kind == "hull" else 0.006)
    setup_cycles(BAKE_SAMPLES)
    size = HULL_TEX if kind == "hull" else MOD_TEX
    tex = bake_texture_set(ship, mat_infos, size, f"{kind}_{key}", tmp_dir)

    # final materials
    if kind == "hull":
        body = build_final_material("HullBody", tex, emissive=False)
        detail = build_final_material("HullDetail", tex, emissive=True)
        finals = [body if ROLE_PARAMS[r][3] else detail for r in roles]
    else:
        part = build_final_material("ModPart", tex, emissive=True)
        finals = [part for _ in roles]
    # remap polygons to compact slots
    uniq = []
    for f in finals:
        if f not in uniq:
            uniq.append(f)
    remap = [uniq.index(f) for f in finals]
    mi = np.empty(len(ship.data.polygons), dtype=np.int32)
    ship.data.polygons.foreach_get("material_index", mi)
    mi = np.array(remap, dtype=np.int32)[mi]
    ship.data.materials.clear()
    for f in uniq:
        ship.data.materials.append(f)
    ship.data.polygons.foreach_set("material_index", mi)
    ship.data.update()

    export_glb(ship, glb_name)
    render_sprite(ship, sprite_name, outline=0.024 if kind == "hull" else 0.02)


def export_all(only=None):
    tmp_dir = os.path.join(bpy.app.tempdir or os.environ.get("TEMP", "."), "sf_ship_tex")
    os.makedirs(tmp_dir, exist_ok=True)
    os.makedirs(GLB_OUT_DIR, exist_ok=True)
    jobs = []
    for tier in range(1, 11):
        jobs.append(("hull", f"t{tier}", (lambda t=tier: bake_ships.build_hull_tier(t)), f"hull_t{tier}.png", f"hull_t{tier}.glb"))
    for fam in bake_ships.ALL_MODULE_FAMILIES:
        for lvl in (1, 2, 3):
            jobs.append(("mod", f"{fam}_{lvl}", (lambda f=fam, l=lvl: bake_ships.build_modular_attachment(f, l)), f"mod_{fam}_{lvl}.png", f"mod_{fam}_{lvl}.glb"))
    for kind, key, builder, png, glb in jobs:
        if only and not any(o == f"{kind}_{key}" or o == kind for o in only):
            continue
        print(f"[SHIP_PIPELINE] === {kind} {key} ===")
        process_model(kind, key, builder, tmp_dir, png, glb)
        # free generated images between models
        for img in list(bpy.data.images):
            if img.users == 0:
                bpy.data.images.remove(img)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    export_all(only=argv or None)
