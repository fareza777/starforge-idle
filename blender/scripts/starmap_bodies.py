"""
starmap_bodies: composite celestial builders (planet + clouds + atmosphere + limb halo, ring
systems, stars with corona, black holes, comets, stations) shared by the sector scripts.
"""
import math
import random

from mathutils import Matrix, Vector

import starmap_kit as kit
import starmap_mats as M
from mega_kit import MB, hull, mtx, truss


def planet(name, radius, surface, loc=(0, 0, 0), rot_deg=(0, 0, 0), atmo=None, halo=None, cloud=None,
           parent=None):
    """atmo=(rgb, strength[, power]); halo=(rgb, width, strength); cloud=material."""
    root = kit.empty(f"{name}Root", loc, rot_deg, parent)
    body = kit.sphere(name, radius, surface, parent=root)
    if cloud is not None:
        kit.sphere(f"{name}Clouds", radius * 1.012, cloud, parent=root)
    if atmo is not None:
        rgb, st, *pw = atmo
        kit.glow_only(kit.sphere(f"{name}Atmo", radius * 1.035, M.atmo_shell(f"{name}AtmoM", rgb, st, *(pw or [3.0])),
                                 parent=root))
    if halo is not None:
        rgb, width, st = halo
        size = radius * 2 * 1.7
        world_loc = Vector(loc) if parent is None else parent.matrix_world @ Vector(loc)
        kit.card(f"{name}Halo", world_loc, size, M.halo_card(f"{name}HaloM", rgb, 1 / 1.7, width, st))
    return root, body


def rings(name, r_in, r_out, stops, density, parent, rot_deg=(0, 0, 0), opacity=0.9, seed=0.0, freq=18.0,
          emit_rgb=None, emit_str=0.0):
    mat = M.ring_bands(f"{name}M", r_in, r_out, stops, density, opacity, seed, freq,
                       emit_rgb=emit_rgb, emit_str=emit_str)
    return kit.annulus(name, r_in, r_out, mat, parent=parent, rot_deg=rot_deg)


def star_body(name, radius, stops, corona_rgb, loc=(0, 0, 0), strength=8.0, corona_str=2.5,
              corona_size=2.4, falloff=0.16, rays=0.55, seed=0.0, light=None):
    """Emissive star + corona card. light=(energy, rgb) adds a point light at its centre."""
    s = kit.sphere(name, radius, M.star(f"{name}M", stops, strength, seed=seed), loc=loc)
    s.visible_shadow = False  # the centre point light must shine through the star body
    size = radius * 2 * corona_size
    kit.card(f"{name}Corona", loc, size, M.corona(f"{name}CorM", corona_rgb, 1 / corona_size, corona_str,
                                                    falloff, rays, seed=seed))
    if light is not None:
        from prop_kit import link
        import bpy
        ld = bpy.data.lights.new(f"{name}Light", 'POINT')
        ld.energy, ld.color = light
        ld.shadow_soft_size = radius
        lo = link(bpy.data.objects.new(f"{name}Light", ld))
        lo.location = loc
    return s


def glow_ball(name, loc, size, rgb, strength=2.0, power=2.0):
    return kit.card(name, loc, size, M.glow(f"{name}M", rgb, strength, power))


def black_hole(name, radius, disk_stops, photon_rgb, parent=None, disk_out=2.3, disk_tilt=(78, 0, -12),
               disk_str=7.0, photon_str=6.0, twist=6.0, seed=0.0, loc=(0, 0, 0)):
    """Event horizon + accretion disc (flat, tilted) + lensed back-arc card + photon ring.
    Vortex shaders work in unit radius, so the discs are built at radius 1 and scaled."""
    from mega_kit import vortex
    loc = Vector(loc)
    root = kit.empty(f"{name}Root", loc, (0, 0, 0), parent)
    kit.sphere(name, radius, M.void_black(f"{name}M", photon_rgb, 0.8), parent=root)
    hole = radius * 1.05 / disk_out
    disk = vortex(f"{name}DiskM", disk_stops, disk_str * 0.5, twist, hole, 3.0, seed)
    d = kit.annulus(f"{name}Disk", hole, 1.0, disk, parent=root, rot_deg=disk_tilt)
    d.scale = (disk_out,) * 3
    kit.glow_only(d)
    cam4 = Matrix(kit._state["cam_rot"]).to_4x4()
    lens_r = radius * 1.6
    lens = vortex(f"{name}LensM", disk_stops, disk_str * 0.3, twist * 0.6, 0.0, 3.0, seed + 3)
    a = kit.annulus(f"{name}Lens", 1.0 / 1.6, 1.0, lens, segs=192, rings=4)
    a.matrix_world = Matrix.Translation(loc) @ cam4 @ Matrix.Translation((0, 0, -radius * 0.2)) @ Matrix.Diagonal((lens_r, lens_r, lens_r, 1))
    kit.glow_only(a)
    p = kit.annulus(f"{name}Photon", radius * 1.0, radius * 1.07, M.emit(f"{name}PhotonM", photon_rgb, photon_str),
                    segs=192, rings=1)
    p.matrix_world = Matrix.Translation(loc) @ cam4 @ Matrix.Translation((0, 0, radius * 1.1))
    kit.glow_only(p)
    return root


def comet_tail(name, head, direction, length, width, rgb, strength=2.5, seed=0.0):
    """Tail as a stretched nebula card from the head along a screen-space direction (deg)."""
    ang = math.radians(direction)
    d = kit.cam_dir(math.cos(ang), math.sin(ang), 0.0)
    centre = Vector(head) + d * (length * 0.45)
    mat = M.nebula(f"{name}M", [(0.0, (0, 0, 0)), (0.3, rgb), (1.0, (1, 1, 1))], strength, 2.5, seed, 1.2,
                   cut=0.25)
    return kit.card(name, centre, width, mat, aspect=length / width, roll_deg=direction)


# --------------------------------------------------------------------------------------------
# Hard-surface helpers (stations, wrecks, rigs)
# --------------------------------------------------------------------------------------------
def station_ring(name, radius, parent, metal, light_rgb, rot_deg=(0, 0, 0), modules=8, spokes=4,
                 width=0.08, hub=True, light_str=6.0, seed=1):
    """Orbital habitat/defence ring: segmented band, modules, spokes to a hub, running lights."""
    mb = MB(seed)
    lights = M.emit(f"{name}Lt", light_rgb, light_str)
    mb.ring(radius - width * 0.5, radius + width * 0.5, width * 0.7, 128, metal)
    mb.ring(radius + width * 0.5, radius + width * 0.62, width * 0.25, 128, lights)
    for i in range(modules):
        a = math.tau * i / modules
        c = (radius * math.cos(a), radius * math.sin(a), 0)
        mb.box((width * 1.6, width * 2.2, width * 1.3), m=mtx(c, (0, 0, a)), mat=metal)
        mb.box((width * 0.5, width * 0.5, width * 0.18), m=mtx((c[0], c[1], width * 0.7), (0, 0, a)), mat=lights)
    if hub:
        mb.cyl(width * 1.6, width * 2.5, 16, mat=metal)
        for i in range(spokes):
            a = math.tau * (i + 0.5) / spokes
            mb.beam((0, 0, 0), (radius * math.cos(a), radius * math.sin(a), 0), width * 0.35, mat=metal)
    return kit.mb_object(mb, name, parent, rot_deg=rot_deg)


def wreck(name, length, parent, metal, dark, light_rgb, loc=(0, 0, 0), rot_deg=(0, 0, 0), broken=True, seed=3):
    """Derelict capital-ship hull: tapered spine, superstructure, engine bells, torn-open ribs."""
    rnd = random.Random(seed)
    mb = MB(seed)
    lt = M.emit(f"{name}Lt", light_rgb, 5.0)
    L = length
    cut = rnd.uniform(0.45, 0.62) if broken else 1.0
    sections = []
    for i in range(9):
        t = i / 8
        if t > cut:
            break
        w = L * (0.11 - 0.06 * t) * (1.0 + 0.15 * math.sin(t * 9))
        x = -L / 2 + L * t
        sections.append([(x, w * math.cos(a), w * 0.6 * math.sin(a)) for a in
                         [math.tau * k / 8 + math.pi / 8 for k in range(8)]])
    if len(sections) >= 2:
        mb.loft(sections, mat=metal)
    for i in range(6):
        x = -L / 2 + L * cut * (i + 0.5) / 6
        mb.box((L * 0.05, L * 0.08, L * 0.05), (x, 0, L * 0.06), mat=dark)
        if rnd.random() < 0.6:
            mb.box((L * 0.012, L * 0.012, L * 0.008), (x, L * 0.045, L * 0.09), mat=lt)
    mb.box((L * 0.14, L * 0.06, L * 0.09), (-L * 0.28, 0, L * 0.09), mat=metal)
    for k in (-1, 1):
        mb.cyl(L * 0.035, L * 0.07, 12, loc=(-L / 2 - L * 0.02, k * L * 0.05, 0), rot=(0, math.pi / 2, 0), mat=dark, r2=L * 0.045)
    if broken:
        xe = -L / 2 + L * cut
        for k in range(10):
            a = math.tau * k / 10
            p0 = (xe - L * 0.03, L * 0.06 * math.cos(a), L * 0.035 * math.sin(a))
            p1 = (xe + L * rnd.uniform(0.04, 0.12), L * 0.07 * math.cos(a) * rnd.uniform(0.8, 1.3),
                  L * 0.04 * math.sin(a) * rnd.uniform(0.8, 1.3))
            mb.beam(p0, p1, L * 0.008, mat=dark)
    return kit.mb_object(mb, name, parent, loc, rot_deg)


def mining_rig(name, parent, metal, light_rgb, loc, normal, scale=1.0, seed=5):
    """Drill derrick standing on a surface: base, lattice tower, arm, lamp."""
    mb = MB(seed)
    lt = M.emit(f"{name}Lt", light_rgb, 8.0)
    mb.cyl(0.11, 0.05, 8, loc=(0, 0, 0.0), mat=metal)
    truss(mb, (0, 0, 0), (0, 0, 0.42), 0.08, 4, metal)
    mb.box((0.26, 0.05, 0.05), (0.06, 0, 0.42), mat=metal)
    mb.cyl(0.02, 0.3, 6, loc=(0, 0, -0.1), mat=metal)
    mb.box((0.05, 0.05, 0.03), (0.18, 0, 0.45), mat=lt)
    mb.sphere(0.028, (0, 0, 0.46), mat=lt)
    o = kit.mb_object(mb, name, parent, loc, scale=scale)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector(normal).to_track_quat('Z', 'Y')
    return o


def hull_mat(name, base, dark, **kw):
    return hull(name, base, dark, **kw)
