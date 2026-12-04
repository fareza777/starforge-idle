"""
Deep-Void uncharted worlds (uncharted_01..06) and random map anomalies (cache, rift, signal).
Darker, colder lighting than the charted sectors: dim key, strong coloured rim.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector

import starmap_bodies as B
import starmap_kit as kit
import starmap_mats as M
from mega_kit import MB, hull, mtx, truss
from prop_kit import crystal, orient, tube


def _deep(rim_col, key_e=1.6, rim_e=2.6):
    kit.setup(key_e=key_e, key_col=(0.8, 0.85, 1.0), rim_col=rim_col, rim_e=rim_e, fill_e=0.05,
              ambient=(0.008, 0.01, 0.02))


def _fracture(seed, cuts, radius, outer_mat, inner_mat, gap=0.12, normals=None):
    """Split a sculpted sphere into chunks with random planes (or the given plane normals);
    caps get inner_mat."""
    from prop_kit import rock_mesh
    src = rock_mesh("FracSrc", seed, radius=radius, squash=(1, 1, 1), subdiv=5, rough=0.08, craters=6)
    base = bmesh.new()
    base.from_mesh(src.data)
    bpy.data.objects.remove(src)
    rnd = random.Random(seed)
    pieces = [base]
    for ci in range(cuts):
        no = (Vector(normals[ci]) if normals else
              Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))).normalized()
        co = no * rnd.uniform(-0.2, 0.2) * radius
        nxt = []
        for bm in pieces:
            for keep_outer in (False, True):
                b = bm.copy()
                geom = b.verts[:] + b.edges[:] + b.faces[:]
                res = bmesh.ops.bisect_plane(b, geom=geom, plane_co=co, plane_no=no, dist=1e-5,
                                             clear_inner=keep_outer, clear_outer=not keep_outer)
                cut_edges = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
                if len(b.faces) < 8:
                    b.free()
                    continue
                if cut_edges:
                    f = bmesh.ops.holes_fill(b, edges=cut_edges, sides=0)
                    for face in f['faces']:
                        face.material_index = 1
                nxt.append(b)
            bm.free()
        pieces = nxt
    objs = []
    for i, bm in enumerate(pieces):
        c = sum((v.co for v in bm.verts), Vector()) / max(1, len(bm.verts))
        bmesh.ops.translate(bm, vec=-c, verts=bm.verts)
        me = bpy.data.meshes.new(f"Chunk{i}")
        bm.to_mesh(me)
        bm.free()
        me.materials.append(outer_mat)
        me.materials.append(inner_mat)
        for p in me.polygons:
            p.use_smooth = p.material_index == 0
        o = kit.link(bpy.data.objects.new(f"Chunk{i}", me))
        o.location = c + c.normalized() * gap * rnd.uniform(0.7, 1.4)
        o.rotation_euler = (rnd.uniform(-0.15, 0.15), rnd.uniform(-0.15, 0.15), rnd.uniform(-0.15, 0.15))
        objs.append(o)
    return objs


def u01_shattered_world():
    """Shattered Precursor World: a dark moon split into a few large drifting plates whose
    broken faces glow cyan around a blazing exposed core."""
    _deep((0.35, 0.92, 1.0), key_e=2.8, rim_e=3.6)
    outer = M.terrain("ShellM", [(0.3, (0.06, 0.07, 0.09)), (0.6, (0.2, 0.22, 0.26)), (0.8, (0.42, 0.45, 0.5))],
                      crater=0.8, crater_scale=4.0, seed=21.0, bump=0.5, rough=0.45, coat=0.4)
    inner = M.terrain("InnerM", [(0.3, (0.1, 0.55, 0.7)), (0.7, (0.4, 0.95, 1.0))],
                      cracks=((0.6, 1.0, 1.0), 16.0, 0.05, 5.0), seed=3.0, rough=0.3)
    # cut planes contain the view axis, so the plates part in screen space and bare the core
    _fracture(101, 2, 1.2, outer, inner, gap=0.4,
              normals=[kit.cam_pos(1.0, 0.35, 0.0), kit.cam_pos(-0.3, 1.0, 0.0)])
    kit.sphere("Core", 0.55, M.star("CoreM", [(0.2, (0.05, 0.6, 0.9)), (0.6, (0.4, 0.95, 1.0)), (0.9, (0.9, 1, 1))], 6.5))
    B.glow_ball("CoreGlow", (0, 0, 0), 3.6, (0.25, 0.85, 1.0), 2.0, 2.4)
    rocks = kit.rock_meshes("Frag", 3, 102, subdiv=3)
    rnd = random.Random(5)
    for i in range(7):
        a = math.tau * i / 7 + rnd.uniform(-0.3, 0.3)
        p = kit.cam_pos(1.95 * math.cos(a), 1.5 * math.sin(a), rnd.uniform(-0.4, 0.4))
        kit.instance(f"Frag{i}", rocks[i % 3], outer, p, (rnd.random() * 6, 0, rnd.random() * 6), rnd.uniform(0.1, 0.16))


def u02_prism_moon():
    """Bioluminescent Prism Moon: a dark moon veined with glowing emerald channels, crowned by
    emerald-violet crystal spires that light its night side."""
    _deep((0.3, 1.0, 0.65), key_e=1.8)
    surf = M.terrain("PrismMoonM", [(0.3, (0.01, 0.03, 0.03)), (0.6, (0.05, 0.1, 0.09)), (0.8, (0.15, 0.2, 0.2))],
                     cracks=((0.2, 1.0, 0.6), 8.0, 0.05, 2.5), crater=0.6, seed=31.0, bump=0.5)
    root, body = B.planet("PrismMoon", 1.15, surf, rot_deg=(10, 0, 0), atmo=((0.25, 1.0, 0.6), 1.6, 4.0),
                          halo=((0.25, 1.0, 0.6), 0.08, 0.9))
    em = M.faceted("Emerald", (0.02, 0.4, 0.2), (0.4, 1.0, 0.6), (0.3, 1.0, 0.6), 6.0, scale=2.5, rough=0.04,
                   tints=[(0.0, (0.02, 0.35, 0.18)), (0.6, (0.2, 0.85, 0.5)), (1.0, (0.6, 0.3, 1.0))])
    vi = M.faceted("Violet", (0.25, 0.05, 0.5), (0.7, 0.4, 1.0), (0.75, 0.4, 1.0), 6.0, scale=2.5, rough=0.04)
    rnd = random.Random(32)
    for i in range(14):
        n = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, -0.2), rnd.uniform(-0.6, 1))).normalized()
        for k in range(3):
            c = crystal(f"PS{i}_{k}", r=0.06, h=rnd.uniform(0.25, 0.7) * (1 - 0.3 * k), tip=0.15,
                        mat=em if (i + k) % 3 else vi, seed=i * 5 + k)
            nn = (n + Vector((rnd.gauss(0, 0.2), rnd.gauss(0, 0.2), rnd.gauss(0, 0.2)))).normalized()
            orient(c, n * 1.15, nn, roll=rnd.uniform(0, 6), sink=0.05)
    kit.card("Spores", (0, 0.3, 0), 5.0, M.nebula("SporeM", [(0, (0, 0, 0)), (0.5, (0.05, 0.5, 0.3)), (1, (0.4, 0.2, 0.8))],
                                                   0.45, 2.4, 9.0, 1.8))


def u03_forge_vault():
    """Ancient Dyson Forge Vault: a gilded octahedral fortress sealed inside two crossed
    titanium rings, amber forge-light leaking from its seams."""
    _deep((1.0, 0.7, 0.3), key_e=2.0)
    bm = bmesh.new()
    pts = [(1.25, 0, 0), (-1.25, 0, 0), (0, 1.25, 0), (0, -1.25, 0), (0, 0, 1.45), (0, 0, -1.45)]
    vs = [bm.verts.new(p) for p in pts]
    for a, b, c in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)):
        bm.faces.new((vs[a], vs[b], vs[c]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True)
    res = bmesh.ops.inset_individual(bm, faces=bm.faces[:], thickness=0.04, depth=-0.03)
    for f in res['faces']:
        f.material_index = 1
    me = bpy.data.meshes.new("Vault")
    bm.to_mesh(me)
    bm.free()
    plate = hull("VaultPlate", (0.55, 0.42, 0.18), (0.12, 0.08, 0.04), metallic=0.6, rough=0.35, panel=6.0,
                 accent=((0.15, 0.13, 0.12), 0.4))
    me.materials.append(plate)
    me.materials.append(M.emit("VaultSeam", (1.0, 0.5, 0.12), 4.0))
    v = kit.link(bpy.data.objects.new("Vault", me))
    v.rotation_euler = (math.radians(-8), math.radians(10), math.radians(32))
    ti = hull("Titanium", (0.5, 0.52, 0.56), (0.12, 0.13, 0.15), metallic=0.6, rough=0.35, panel=10.0)
    lt = M.emit("VaultLt", (1.0, 0.6, 0.2), 8.0)
    for i, rot in enumerate(((70, 0, -30), (70, 0, 40))):
        mb = MB(33 + i)
        R = 1.95 - 0.12 * i
        mb.ring(R - 0.07, R + 0.07, 0.12, 128, ti)
        for k in range(16):
            a = math.tau * k / 16
            mb.box((0.06, 0.18, 0.16), m=mtx((R * math.cos(a), R * math.sin(a), 0), (0, 0, a)), mat=ti)
            if k % 2 == 0:
                mb.box((0.03, 0.08, 0.02), m=mtx((R * math.cos(a), R * math.sin(a), 0.085), (0, 0, a)), mat=lt)
        kit.mb_object(mb, f"VRing{i}", None, rot_deg=rot)
    B.glow_ball("VaultGlow", (0, 0, 0), 3.6, (1.0, 0.55, 0.2), 0.35, 2.5)


def u04_cryo_tomb():
    """Cryo-Singularity Tomb: a frozen ghost planet bleeding frost into a tiny singularity that
    hangs off its limb, lensing the starlight around it."""
    _deep((0.5, 0.8, 1.0), key_e=1.5)
    surf = M.ice("GhostIce", base=(0.55, 0.65, 0.72), deep=(0.08, 0.14, 0.22), crack_rgb=(0.35, 0.75, 1.0),
                 crack_str=1.8, scale=2.2, seed=4.0)
    root, _ = B.planet("Ghost", 1.12, surf, loc=(-0.35, 0.3, 0.15), atmo=((0.55, 0.8, 1.0), 1.8, 4.0),
                       halo=((0.5, 0.75, 1.0), 0.09, 0.9), cloud=M.clouds("Frost", (0.8, 0.9, 1.0), cover=0.6, scale=5.0))
    s = kit.cam_pos(1.45, -0.6, 0.6)
    stops = [(0.0, (0.9, 0.97, 1.0)), (0.4, (0.4, 0.75, 1.0)), (1.0, (0.1, 0.2, 0.5))]
    B.black_hole("Tomb", 0.26, stops, (0.7, 0.9, 1.0), disk_out=0.85, disk_tilt=(12, 20, 0), disk_str=6.0, loc=s)
    pts = []
    for k in range(10):
        t = k / 9
        p = kit.cam_pos(-0.35 + 0.9 * math.cos(-0.5 - 0.6 * t) * (1 - t) + 1.45 * t,
                        0.3 + 0.9 * math.sin(-0.5 - 0.6 * t) * (1 - t) - 0.6 * t, 0.9 * (1 - t) + 0.6 * t)
        pts.append(tuple(p))
    kit.glow_only(tube("FrostStream", pts, 0.03, M.emit("FrostM", (0.6, 0.85, 1.0), 4.0),
                       taper=[1.5 - 1.2 * k / 9 for k in range(10)]))


def u05_solar_crucible():
    """Solar Crucible World: a molten forge world before a swollen dying red giant, orbital
    collectors siphoning white-hot plasma from its crust."""
    _deep((1.0, 0.35, 0.15), key_e=1.4)
    B.glow_ball("Giant", kit.cam_pos(0.9, 0.75, -4.0), 4.4, (1.0, 0.22, 0.08), 0.9, 1.6)
    kit.sphere("GiantBody", 1.25, M.star("GiantM", [(0.2, (0.12, 0.0, 0.0)), (0.55, (0.45, 0.02, 0.0)),
                                                     (0.9, (0.85, 0.12, 0.02))], 1.7, scale=1.6),
               loc=kit.cam_pos(1.05, 0.85, -5.0))
    surf = M.terrain("CrucibleM", [(0.3, (0.03, 0.015, 0.01)), (0.55, (0.12, 0.05, 0.03)), (0.75, (0.25, 0.12, 0.08))],
                     cracks=((1.0, 0.45, 0.08), 16.0, 0.028, 2.2), seed=51.0, bump=0.6)
    root, _ = B.planet("Crucible", 1.0, surf, loc=(-0.45, -0.6, -0.3), atmo=((1.0, 0.4, 0.15), 2.0),
                       halo=((1.0, 0.35, 0.1), 0.09, 1.1))
    metal = hull("Siphon", (0.4, 0.36, 0.34), (0.1, 0.08, 0.08), panel=8.0)
    beam = M.emit("SiphonBeam", (1.0, 0.7, 0.35), 9.0)
    lt = M.emit("SiphonLt", (1.0, 0.5, 0.15), 10.0)
    for i, d in enumerate([(-0.9, -0.4, 0.6), (0.6, -0.65, 0.75), (0.85, -0.5, -0.3)]):
        n = Vector(d).normalized()
        c = Vector((-0.45, -0.6, -0.3)) + n * 1.65
        mb = MB(50 + i)
        mb.cyl(0.08, 0.2, 10, mat=metal)
        mb.box((0.5, 0.05, 0.03), mat=metal)
        mb.sphere(0.04, (0, 0, -0.12), mat=lt, segs=8, rings=4)
        o = kit.mb_object(mb, f"Collector{i}", None, tuple(c))
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = n.to_track_quat('Z', 'Y')
        surf_p = Vector((-0.45, -0.6, -0.3)) + n * 1.02
        kit.glow_only(tube(f"Siphon{i}", [tuple(surf_p), tuple((surf_p + c) / 2 + n * 0.05), tuple(c - n * 0.1)],
                           0.02, beam, taper=[1.6, 1.0, 0.6]))


def u06_omega_sphere():
    """Omega Precursor Sanctum: a black quantum sphere traced with violet circuitry, wrapped in
    partial harmonic barrier shells and a churning void storm."""
    _deep((0.7, 0.4, 1.0), key_e=1.4, rim_e=3.0)
    for i, (sz, loc, seed) in enumerate([(5.0, (0, 0.6, 0), 2.0), (4.2, (0.3, 0.4, -0.2), 6.0)]):
        kit.card(f"Storm{i}", loc, sz, M.nebula(f"StormM{i}", [(0, (0, 0, 0)), (0.5, (0.25, 0.05, 0.45)),
                                                                (1, (0.6, 0.3, 1.0))], 0.6, 2.6, seed, 1.6, cut=0.4))
    from mega_kit import circuit_metal
    core = circuit_metal("OmegaCore", (0.04, 0.03, 0.07), (0.01, 0.01, 0.02), (0.75, 0.4, 1.0), 3.0, 5.0, 0.3)
    root, _ = B.planet("OmegaSphere", 1.05, core, atmo=((0.7, 0.4, 1.0), 2.0, 4.0), halo=((0.6, 0.3, 1.0), 0.1, 1.2))
    for i, (R, rot, arc) in enumerate(((1.45, (60, 10, 0), 4.2), (1.7, (-35, 50, 20), 3.6), (1.95, (80, -20, 60), 4.6))):
        mat = M.emit(f"Barrier{i}", (0.75, 0.45, 1.0) if i != 1 else (1.0, 0.8, 0.4), 6.0)
        mb = MB(60 + i)
        mb.torus(R, 0.012, 160, 6, mat=mat, arc=(0.0, arc))
        for k in range(5):
            a = arc * k / 4
            mb.sphere(0.035, (R * math.cos(a), R * math.sin(a), 0), mat=mat, segs=8, rings=4)
        kit.glow_only(kit.mb_object(mb, f"Barrier{i}", None, rot_deg=rot))
    kit.glow_only(kit.sphere("Shell", 1.32, M.rim_glow("ShellM", (0.6, 0.35, 1.0), 1.4, 3.0)))


# --------------------------------------------------------------------------------------------
# Anomalies
# --------------------------------------------------------------------------------------------
def anomaly_cache():
    """Drifting supply cache: armoured cargo container with gold bands and hazard stripes,
    a blinking beacon mast and loose crates."""
    kit.setup(rim_col=(1.0, 0.8, 0.35), rim_e=3.0, key_e=4.2, fill_e=0.4)
    from prop_kit import mat_hazard
    body = hull("Cargo", (0.38, 0.44, 0.52), (0.1, 0.12, 0.15), panel=5.0, wear=0.7)
    gold = hull("CargoGold", (1.0, 0.75, 0.25), (0.4, 0.25, 0.05), metallic=0.55, rough=0.35)
    haz = mat_hazard("Haz", (1.0, 0.7, 0.05), (0.03, 0.03, 0.035), scale=9.0)
    beacon = M.emit("Beacon", (1.0, 0.8, 0.3), 30.0)
    mb = MB(70)
    mb.box((2.3, 1.1, 1.05), mat=body)
    for x in (-0.9, -0.3, 0.3, 0.9):
        mb.box((0.12, 1.18, 1.13), (x, 0, 0), mat=gold)
    mb.box((2.36, 0.2, 0.14), (0, 0, 0.5), mat=haz)
    mb.box((0.5, 0.3, 0.05), (-0.6, -0.56, 0.1), mat=haz)
    for sx in (-1, 1):
        mb.box((0.12, 0.7, 0.7), (sx * 1.2, 0, 0), mat=gold)
    truss(mb, (0.5, 0, 0.52), (0.5, 0, 1.15), 0.08, 4, gold)
    mb.sphere(0.07, (0.5, 0, 1.2), mat=beacon, segs=12, rings=6)
    kit.mb_object(mb, "Cache", None, rot_deg=(14, -18, 24), scale=1.18)
    bpy.context.view_layer.update()
    tip = bpy.data.objects["Cache"].matrix_world @ Vector((0.5, 0, 1.2))
    B.glow_ball("BeaconGlow", tip, 1.4, (1.0, 0.8, 0.35), 2.5, 3.0)
    for i, (loc, s) in enumerate((((-1.75, -0.8, -0.9), 0.32), ((1.8, -0.5, -0.75), 0.24), ((-1.6, 0.2, 0.9), 0.2))):
        m2 = MB(80 + i)
        m2.box((1, 1, 1), mat=body)
        m2.box((1.05, 0.2, 1.05), mat=gold)
        kit.mb_object(m2, f"Crate{i}", None, loc, (i * 30 + 10, i * 50, i * 20), scale=s)
    B.glow_ball("CacheAura", (0, 0, 0), 4.6, (1.0, 0.75, 0.3), 0.25, 2.5)


def anomaly_rift():
    """Quantum energy rift: a jagged tear in space, white-hot edges around a violet sub-space
    vortex, crackling arcs and drifting debris."""
    kit.setup(rim_e=0.0, key_e=1.5)
    rnd = random.Random(90)
    n = 28
    pts = []
    for i in range(n):
        t = i / n * math.tau
        w = 0.62 * abs(math.sin(t)) ** 0.8 + 0.06
        jag = rnd.uniform(0.75, 1.25)
        pts.append((2.05 * math.cos(t) * (1 + 0.05 * rnd.uniform(-1, 1)), w * math.sin(t) * jag))
    bm = bmesh.new()
    vs = [bm.verts.new((x / 2.05, y / 2.05, 0)) for x, y in pts]
    centre = bm.verts.new((0, 0, 0))
    for i in range(n):
        bm.faces.new((vs[i], vs[(i + 1) % n], centre))
    me = bpy.data.meshes.new("Tear")
    bm.to_mesh(me)
    bm.free()
    from mega_kit import vortex
    me.materials.append(vortex("TearM", [(0.0, (0.0, 0.0, 0.02)), (0.15, (0.15, 0.02, 0.35)), (0.45, (0.55, 0.2, 1.0)),
                                         (0.8, (0.3, 0.9, 1.0)), (1.0, (0.9, 1.0, 1.0))], 4.0, 5.0, 0.05, 3.0, 2.0))
    tear = kit.link(bpy.data.objects.new("Tear", me))
    tear.matrix_world = kit._state["cam_rot"].to_4x4()
    from mathutils import Matrix
    tear.matrix_world = tear.matrix_world @ Matrix.Rotation(math.radians(28), 4, 'Z') @ Matrix.Diagonal((2.05, 2.05, 2.05, 1))
    kit.glow_only(tear)
    rot = math.radians(28)
    edge_pts = [kit.cam_pos(x * math.cos(rot) - y * math.sin(rot), x * math.sin(rot) + y * math.cos(rot), 0.02)
                for x, y in pts]
    edge = M.emit("TearEdge", (0.45, 0.9, 1.0), 8.0)
    kit.glow_only(tube("Edge", [tuple(p) for p in edge_pts + edge_pts[:1]], 0.014, edge))
    B.glow_ball("RiftGlow", (0, 0, 0), 4.8, (0.45, 0.35, 1.0), 0.9, 2.2)
    B.glow_ball("RiftCore", (0, 0, 0), 2.0, (0.4, 0.9, 1.0), 1.4, 2.0)
    sparks = MB(92)
    spark = M.emit("Spark", (0.55, 0.9, 1.0), 12.0)
    for k in range(40):
        a = rnd.uniform(0, math.tau)
        rr = rnd.uniform(0.5, 2.2)
        sparks.sphere(rnd.uniform(0.008, 0.022), tuple(kit.cam_pos(rr * math.cos(a), rr * math.sin(a) * 0.6,
                                                                   rnd.uniform(-0.3, 0.3))), mat=spark, segs=6, rings=3)
    kit.glow_only(kit.mb_object(sparks, "Sparks", None))
    rocks = kit.rock_meshes("RiftRock", 3, 91, subdiv=2)
    rm = M.rock("RiftRockM", (0.2, 0.2, 0.28), (0.04, 0.04, 0.06), emit_rgb=(0.5, 0.4, 1.0), emit_str=3.0)
    for i in range(12):
        a = rnd.uniform(0, math.tau)
        rr = rnd.uniform(1.0, 2.1)
        kit.instance(f"RR{i}", rocks[i % 3], rm, kit.cam_pos(rr * math.cos(a), rr * math.sin(a) * 0.7, rnd.uniform(-0.4, 0.4)),
                     (rnd.random() * 6, rnd.random() * 6, 0), rnd.uniform(0.04, 0.1))


def anomaly_signal():
    """Encrypted precursor beacon: a derelict relay array (mast, dish, solar vanes) pulsing
    emerald signal rings into space."""
    kit.setup(rim_col=(0.3, 1.0, 0.6), rim_e=2.6, key_e=2.8)
    metal = hull("Relay", (0.42, 0.46, 0.5), (0.1, 0.11, 0.13), panel=8.0, wear=0.8)
    dark = hull("RelayDk", (0.14, 0.15, 0.17), (0.04, 0.04, 0.05), panel=10.0)
    lt = M.emit("RelayLt", (0.3, 1.0, 0.6), 12.0)
    panel = M.faceted("Vane", (0.02, 0.08, 0.12), (0.1, 0.3, 0.4), (0.2, 1.0, 0.6), 1.5, scale=30, metallic=0.7)
    mb = MB(95)
    mb.cyl(0.18, 1.3, 12, mat=dark)
    mb.cyl(0.26, 0.2, 12, loc=(0, 0, -0.55), mat=metal)
    mb.lathe([(0.02, 0.62), (0.45, 0.72), (0.78, 0.92), (0.82, 0.95)], 48, mat=metal)
    mb.cyl(0.03, 0.45, 8, loc=(0, 0, 0.95), mat=metal)
    mb.sphere(0.07, (0, 0, 1.2), mat=lt, segs=12, rings=6)
    for sx in (-1, 1):
        truss(mb, (sx * 0.18, 0, -0.2), (sx * 0.6, 0, -0.2), 0.06, 3, metal)
        mb.box((0.95, 0.02, 0.42), (sx * 1.1, 0, -0.2), mat=panel)
    for z in (-0.35, 0.0, 0.3):
        mb.ring(0.18, 0.2, 0.03, 24, lt, m=mtx((0, 0, z)))
    kit.mb_object(mb, "Relay", None, rot_deg=(-62, 0, -28), loc=(0.1, 0, -0.25))
    bpy.context.view_layer.update()
    relay = bpy.data.objects["Relay"]
    axis = relay.matrix_world.to_3x3() @ Vector((0, 0, 1))
    tip = relay.matrix_world @ Vector((0, 0, 1.2))
    for i in range(4):
        R = 0.45 + 0.42 * i
        mat = M.emit(f"Wave{i}", (0.3, 1.0, 0.6), 7.0 * (1 - i * 0.2))
        mb2 = MB(96 + i)
        mb2.torus(R, 0.014 + 0.004 * i, 128, 6, mat=mat)
        o = kit.mb_object(mb2, f"Wave{i}", None, tuple(tip + axis * (0.12 + 0.28 * i)))
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = axis.to_track_quat('Z', 'Y')
        kit.glow_only(o)
    B.glow_ball("SignalGlow", tip, 2.4, (0.3, 1.0, 0.6), 1.2, 2.5)


BUILDERS = {
    "uncharted_01": u01_shattered_world, "uncharted_02": u02_prism_moon, "uncharted_03": u03_forge_vault,
    "uncharted_04": u04_cryo_tomb, "uncharted_05": u05_solar_crucible, "uncharted_06": u06_omega_sphere,
    "anomaly_cache": anomaly_cache, "anomaly_rift": anomaly_rift, "anomaly_signal": anomaly_signal,
}
