"""
starmap_kit: scene, light rig, mesh builders and render/post for the Galactic Star-Map sprites.

Every sprite shares one camera (ortho 5.5, 16 deg above the equator plane, same framing as the
old star-map bake so map layout is unchanged) and one key light (upper-left, slightly in front),
so terminators and ring shadows read consistently across all 34 bodies.

Output: 512x512 transparent PNG. Post: numpy bloom (prop_kit.post_glow) then a radial alpha
fade so nothing ever touches the sprite border.
"""
import math
import os
import random
import time

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from mega_kit import _compositor
from prop_kit import _enable_gpu, add_sun, bm_to_obj, link, post_glow

RES = 512
ORTHO = 5.5
CAM_TILT = 74.0  # degrees from straight down = 16 deg above the XY plane
KEY_CAM = Vector((-0.80, 0.42, 0.30)).normalized()  # key light direction in camera space

_state = {"cam_rot": Matrix.Identity(3)}
_unit_sphere = {}


# --------------------------------------------------------------------------------------------
# Scene
# --------------------------------------------------------------------------------------------
def cam_dir(x: float, y: float, z: float) -> Vector:
    """Camera-space direction (x right, y up, z toward camera) -> world space."""
    return (_state["cam_rot"] @ Vector((x, y, z))).normalized()


def cam_pos(x: float, y: float, z: float) -> Vector:
    """Camera-space offset (x right, y up, z toward camera) -> world-space position."""
    return _state["cam_rot"] @ Vector((x, y, z))


def screen_angle(v) -> float:
    """Screen-space angle (deg, CCW from +x) of a world-space direction."""
    c = _state["cam_rot"].transposed() @ Vector(v)
    return math.degrees(math.atan2(c.y, c.x))


def key_dir() -> Vector:
    return cam_dir(*KEY_CAM)


def key_screen() -> tuple:
    v = Vector((KEY_CAM.x, KEY_CAM.y)).normalized()
    return (v.x, v.y)


def setup(samples: int = 96, ortho: float = ORTHO, key_e: float = 3.2, key_col=(1.0, 0.96, 0.9),
          rim_col=(0.45, 0.7, 1.0), rim_e: float = 1.6, fill_e: float = 0.12,
          ambient=(0.018, 0.024, 0.045), bloom: float = 0.4) -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _unit_sphere.clear()
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    dev = _enable_gpu(scene)
    cy = scene.cycles
    cy.samples = int(os.environ.get("STARMAP_SAMPLES", samples))
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.015
    cy.use_denoising = True
    try:
        cy.denoiser = 'OPENIMAGEDENOISE'
        cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except TypeError:
        pass
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 8, 2, 3
    cy.transmission_bounces, cy.transparent_max_bounces = 6, 48
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.sample_clamp_indirect = 6.0

    r = scene.render
    r.resolution_x = r.resolution_y = RES
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    vs = scene.view_settings
    try:
        vs.view_transform = 'AgX'
        vs.look = 'AgX - Punchy'
    except TypeError:
        vs.view_transform = 'Filmic'
    vs.exposure = 0.0

    world = bpy.data.worlds.new("StarmapVoid")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (*ambient, 1.0)
    bg.inputs[1].default_value = 1.0

    cd = bpy.data.cameras.new("MapCam")
    cd.type = 'ORTHO'
    cd.ortho_scale = ortho
    cd.clip_start, cd.clip_end = 0.1, 100.0
    cam = bpy.data.objects.new("MapCam", cd)
    link(cam)
    tilt = math.radians(CAM_TILT)
    cam.location = (0.0, -20.0 * math.sin(tilt), 20.0 * math.cos(tilt))
    cam.rotation_euler = (tilt, 0.0, 0.0)
    scene.camera = cam
    _state["cam_rot"] = cam.rotation_euler.to_matrix()

    # fog-glow bloom + alpha lifted from brightness, so additive glows survive the transparent film
    _compositor(scene, bloom, 0.6, 0.0)
    add_sun("Key", key_dir(), key_e, key_col, angle=5.0)
    if rim_e > 0:
        add_sun("Rim", cam_dir(0.85, 0.25, -0.9), rim_e, rim_col, angle=3)
    if fill_e > 0:
        add_sun("Fill", cam_dir(0.3, -0.6, 0.8), fill_e, (0.5, 0.62, 1.0), angle=20)
    print(f"[STARMAP] device={dev} samples={cy.samples}")
    return scene


# --------------------------------------------------------------------------------------------
# Objects
# --------------------------------------------------------------------------------------------
def empty(name: str, loc=(0, 0, 0), rot_deg=(0, 0, 0), parent=None):
    e = link(bpy.data.objects.new(name, None))
    e.location = loc
    e.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    if parent is not None:
        e.parent = parent
    return e


def sphere(name: str, radius: float, mat, loc=(0, 0, 0), rot_deg=(0, 0, 0), parent=None, segs=96):
    """UV sphere built at unit radius (object coords span +-1, which the planet shaders expect)."""
    me = _unit_sphere.get(segs)
    if me is None:
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2, radius=1.0)
        me = bpy.data.meshes.new(f"UnitSphere{segs}")
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.materials.append(None)  # shared mesh: each object carries its own material
        _unit_sphere[segs] = me
    o = link(bpy.data.objects.new(name, me))
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = mat
    o.location = loc
    o.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    o.scale = (radius,) * 3
    if parent is not None:
        o.parent = parent
    return o


def glow_only(o):
    """Helper glow geometry: camera-visible only (casts no shadow, lights nothing)."""
    for attr in ('visible_shadow', 'visible_diffuse', 'visible_glossy', 'visible_transmission',
                 'visible_volume_scatter'):
        if hasattr(o, attr):
            setattr(o, attr, False)
    return o


def card(name: str, loc, size: float, mat, parent=None, aspect=1.0, roll_deg=0.0):
    """Camera-facing quad (local coords +-0.5) for halos, coronas, nebula wisps."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-0.5, -0.5, 0), (0.5, -0.5, 0), (0.5, 0.5, 0), (-0.5, 0.5, 0)], [], [(0, 1, 2, 3)])
    me.materials.append(mat)
    o = link(bpy.data.objects.new(name, me))
    rot = _state["cam_rot"].to_4x4() @ Matrix.Rotation(math.radians(roll_deg), 4, 'Z')
    o.matrix_world = Matrix.Translation(loc) @ rot @ Matrix.Diagonal((size * aspect, size, size, 1.0))
    if parent is not None:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return glow_only(o)


def annulus(name: str, r_in: float, r_out: float, mat, segs=256, rings=6, parent=None,
            rot_deg=(0, 0, 0), loc=(0, 0, 0)):
    """Flat ring disc in local XY (real geometry: casts and receives shadow)."""
    bm = bmesh.new()
    loops = []
    for j in range(rings + 1):
        rr = r_in + (r_out - r_in) * j / rings
        loops.append([bm.verts.new((rr * math.cos(math.tau * i / segs), rr * math.sin(math.tau * i / segs), 0))
                      for i in range(segs)])
    for a, b in zip(loops, loops[1:]):
        for i in range(segs):
            k = (i + 1) % segs
            bm.faces.new((a[i], a[k], b[k], b[i]))
    o = bm_to_obj(name, bm, [mat], smooth=True)
    o.location = loc
    o.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    if parent is not None:
        o.parent = parent
    return o


def instance(name: str, mesh, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0, parent=None):
    o = link(bpy.data.objects.new(name, mesh))
    if mat is not None:
        if len(o.material_slots) == 0:
            mesh.materials.append(None)
        o.material_slots[0].link = 'OBJECT'
        o.material_slots[0].material = mat
    o.location = loc
    o.rotation_euler = rot
    o.scale = scale if isinstance(scale, (tuple, list)) else (scale,) * 3
    if parent is not None:
        o.parent = parent
    return o


def rock_meshes(prefix: str, n: int, seed: int, subdiv=3, rough=0.3, squash=(1.25, 1.0, 0.8)):
    """n distinct asteroid meshes (sculpted via prop_kit.rock_mesh) to instance across belts."""
    from prop_kit import rock_mesh
    out = []
    rnd = random.Random(seed)
    for i in range(n):
        sq = tuple(s * rnd.uniform(0.8, 1.2) for s in squash)
        o = rock_mesh(f"{prefix}{i}", seed * 31 + i, squash=sq, subdiv=subdiv, rough=rough,
                      craters=rnd.randint(2, 6))
        me = o.data
        bpy.data.objects.remove(o)
        out.append(me)
    return out


def belt(name: str, meshes, mats, count: int, radius: float, width: float, thick: float,
         size=(0.03, 0.12), seed=1, parent=None, arc=(0.0, math.tau), size_pow=2.4, clear=None):
    """Asteroid/debris belt in the parent's XY plane. clear=(r) skips rocks inside that radius
    of the origin when projected (keeps the planet disc clean)."""
    rnd = random.Random(seed)
    objs = []
    for i in range(count):
        a = rnd.uniform(*arc)
        rr = radius + rnd.gauss(0, width * 0.5)
        z = rnd.gauss(0, thick * 0.5)
        s = size[0] + (size[1] - size[0]) * (rnd.random() ** size_pow)
        rot = (rnd.uniform(0, 6.3), rnd.uniform(0, 6.3), rnd.uniform(0, 6.3))
        objs.append(instance(f"{name}{i}", meshes[i % len(meshes)], mats[i % len(mats)],
                             (rr * math.cos(a), rr * math.sin(a), z), rot, s, parent))
    return objs


def mb_object(mb, name: str, parent=None, loc=(0, 0, 0), rot_deg=(0, 0, 0), scale=1.0, bevel=0.0):
    o = mb.finish(name, bevel=bevel)
    o.location = loc
    o.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    o.scale = (scale,) * 3
    if parent is not None:
        o.parent = parent
    return o


# --------------------------------------------------------------------------------------------
# Render + post
# --------------------------------------------------------------------------------------------
def edge_fade(path: str, inner=0.86, outer=0.975) -> int:
    """Multiply alpha by a radial fade (fractions of the half-width) so the border is clean.
    Returns the max alpha (0-255) left in the outer 4 px."""
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    yy, xx = np.mgrid[0:h, 0:w]
    rr = np.hypot((xx + 0.5 - w / 2) / (w / 2), (yy + 0.5 - h / 2) / (h / 2))
    t = np.clip((outer - rr) / (outer - inner), 0.0, 1.0)
    px[..., 3] *= t * t * (3 - 2 * t)
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)
    a = px[..., 3]
    edge = max(a[:4].max(), a[-4:].max(), a[:, :4].max(), a[:, -4:].max())
    return int(round(edge * 255))


def render(path: str, glow=0.0, threshold=0.72):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    scene = bpy.context.scene
    scene.render.filepath = path
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    if glow > 0:
        post_glow(path, threshold=threshold, strength=glow, radii=(2, 6, 14), weights=(0.45, 0.35, 0.25))
    edge = edge_fade(path)
    print(f"[STARMAP] {os.path.basename(path)} {time.time() - t0:.1f}s edge_alpha={edge}")
