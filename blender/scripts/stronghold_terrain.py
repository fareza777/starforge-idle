"""
Stronghold terrain — the 5 biome hex tiles + fog-of-war tile.

Each tile is one displaced mesh: a finely subdivided flat-top hex top (radius 0.985, top ~0.275)
sculpted by a per-biome height field (craters, cracks, ice plates, dunes, crystal facets) with a
rounded rim, and stratified cliff walls stepping down to z=0. Masks computed alongside the
height field (crack / patch / cavity) are stored as mesh attributes so the shader lights the
exact same cracks the geometry carves. Small scatter (pebbles, shards, moss nodules) sits on the
height field. The silhouette never exceeds radius 0.985 so tiles still abut seamlessly.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector, noise

import prop_kit as pk
import stronghold_kit as sk

TILE_R = 0.985
TOP_Z = 0.258
APOTHEM = TILE_R * math.cos(math.pi / 6)
SUBDIV = 7  # 6 * 4^7 top triangles (~1.5 px edges at 512)


def hex_dist(x, y, radius=None):
    """0 at centre, 1 on the hex boundary (flat-top)."""
    d = 0.0
    for k in range(3):
        a = math.pi / 6 + k * math.pi / 3
        d = max(d, abs(x * math.cos(a) + y * math.sin(a)))
    return d / (APOTHEM if radius is None else radius * math.cos(math.pi / 6))


def smooth(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def fbm(x, y, s, octaves=5, off=0.0):
    return noise.fractal(Vector((x * s + off, y * s - off, off * 0.7)), 0.6, 2.0, octaves)


def vor(x, y, s, off=0.0):
    (d1, d2, *_), pts = noise.voronoi(Vector((x * s + off, y * s + off * 0.3, 0.37)), distance_metric='DISTANCE')
    return d1, d2, pts[0]


def cell_rand(p):
    return (math.sin(p.x * 12.9898 + p.y * 78.233 + p.z * 37.719) * 43758.5453) % 1.0


# ----------------------------------------------------------------------------- height fields
# each returns (height_offset, crack 0..1, patch 0..1)

def h_frontier(x, y):
    h = fbm(x, y, 2.2, 5, 3.1) * 0.018 + fbm(x, y, 9.0, 3, 1.7) * 0.005
    for cx, cy, r, d in ((-0.4, -0.3, 0.17, 0.045), (0.44, 0.18, 0.11, 0.03), (0.05, 0.52, 0.08, 0.018),
                         (-0.56, 0.24, 0.06, 0.016), (0.3, -0.52, 0.07, 0.018), (-0.1, -0.62, 0.04, 0.01)):
        t = math.hypot(x - cx, y - cy) / r
        if t < 1.0:
            h -= d * (1 - t * t)
        elif t < 1.7:
            h += d * 0.5 * math.sin((t - 1.0) / 0.7 * math.pi)
    d1, d2, _ = vor(x, y, 4.0, 2.0)
    edge = d2 - d1
    crack = max(0.0, 1.0 - edge / 0.05) * smooth(0.45, 0.7, noise.noise(Vector((x * 3, y * 3, 5.0))) * 0.5 + 0.5)
    h -= crack * 0.01
    dust = smooth(0.1, 0.5, fbm(x, y, 1.6, 3, 7.7) * 0.5 + 0.5)
    return h, crack, dust


def h_cryo(x, y):
    d1, d2, p = vor(x, y, 3.2, 4.4)
    edge = d2 - d1
    plate = (cell_rand(p) - 0.5) * 0.014
    h = plate + fbm(x, y, 3.0, 4, 2.2) * 0.005
    crack = max(0.0, 1.0 - edge / 0.045)
    h -= crack * 0.012
    snow = smooth(0.42, 0.68, fbm(x, y, 2.0, 4, 9.1) * 0.5 + 0.5)
    h += snow * 0.008
    return h, crack, snow


def h_solar(x, y):
    u = x * 0.8 + y * 0.6
    w = noise.noise(Vector((x * 2.2, y * 2.2, 1.3))) * 0.6
    ph = (u * 7.0 + w) % 1.0
    dune = (ph / 0.72) if ph < 0.72 else (1.0 - ph) / 0.28  # long windward slope, steep lee face
    h = (dune - 0.5) * 0.036 + fbm(x, y, 6.0, 3, 4.4) * 0.004
    d1, d2, _ = vor(x, y, 2.6, 8.0)
    crack = max(0.0, 1.0 - (d2 - d1) / 0.04) * smooth(0.35, 0.6, noise.noise(Vector((x * 2, y * 2, 9.0))) * 0.5 + 0.5)
    basalt = smooth(0.15, 0.4, fbm(x, y, 1.8, 3, 6.6) * 0.5 + 0.5)
    h = h * (1 - basalt * 0.7) - crack * 0.01
    return h, crack, basalt


def h_emerald(x, y):
    h = fbm(x, y, 2.6, 6, 5.5) * 0.013
    d1, d2, _ = vor(x, y, 5.0, 1.1)
    crack = max(0.0, 1.0 - (d2 - d1) / 0.04) * 0.6
    h -= crack * 0.008
    moss = smooth(0.1, 0.4, fbm(x, y, 2.4, 5, 12.0) * 0.5 + 0.5 - 0.1)
    h += moss * 0.009
    return h, crack, moss


def h_void(x, y):
    d1, d2, p = vor(x, y, 5.5, 6.6)
    r = cell_rand(p)
    # faceted crystal plates: each cell is a gently tilted plane
    tx, ty = math.cos(r * 40.0), math.sin(r * 40.0)
    px, py = (p.x - 6.6) / 5.5, (p.y - 6.6 * 0.3) / 5.5
    h = (r - 0.5) * 0.01 + ((x - px) * tx + (y - py) * ty) * 0.06
    crack = max(0.0, 1.0 - (d2 - d1) / 0.03)
    h -= crack * 0.01
    fiss = smooth(0.62, 0.8, noise.noise(Vector((x * 1.7, y * 1.7, 3.3))) * 0.5 + 0.5)
    return h, crack * (0.35 + fiss), fiss


BIOMES = {
    "frontier": dict(fn=h_frontier,
                     low=(0.07, 0.03, 0.018), mid=(0.24, 0.095, 0.04), high=(0.42, 0.2, 0.095), patch=(0.36, 0.2, 0.11),
                     crack=(0.05, 0.025, 0.015), glow=None, rough=0.86, metal=0.0, coat=0.0,
                     strata=[(0.24, 0.1, 0.06), (0.12, 0.06, 0.04), (0.33, 0.17, 0.09), (0.09, 0.05, 0.035)],
                     accent=(1.0, 0.5, 0.1)),
    "cryo": dict(fn=h_cryo,
                 low=(0.02, 0.08, 0.2), mid=(0.07, 0.24, 0.46), high=(0.22, 0.48, 0.72), patch=(0.6, 0.72, 0.85),
                 crack=(0.02, 0.25, 0.55), glow=((0.1, 0.65, 1.0), 3.0, 0.0), rough=0.08, metal=0.0, coat=1.0,
                 strata=[(0.1, 0.22, 0.36), (0.05, 0.11, 0.2), (0.25, 0.45, 0.62), (0.04, 0.08, 0.15)],
                 accent=(0.2, 0.75, 1.0)),
    "solar": dict(fn=h_solar,
                  low=(0.3, 0.1, 0.035), mid=(0.62, 0.27, 0.08), high=(0.85, 0.5, 0.2), patch=(0.07, 0.04, 0.04),
                  crack=(1.0, 0.32, 0.03), glow=((1.0, 0.35, 0.04), 7.0, 0.0), rough=0.8, metal=0.0, coat=0.0,
                  strata=[(0.3, 0.1, 0.05), (0.12, 0.05, 0.04), (0.45, 0.2, 0.08), (0.08, 0.035, 0.03)],
                  accent=(1.0, 0.4, 0.05)),
    "emerald": dict(fn=h_emerald,
                    low=(0.015, 0.025, 0.022), mid=(0.045, 0.07, 0.06), high=(0.1, 0.13, 0.11), patch=(0.03, 0.2, 0.08),
                    crack=(0.01, 0.015, 0.012), glow=((0.1, 1.0, 0.45), 0.0, 1.6), rough=0.75, metal=0.0, coat=0.0,
                    strata=[(0.1, 0.14, 0.12), (0.05, 0.07, 0.07), (0.16, 0.2, 0.16), (0.035, 0.05, 0.05)],
                    accent=(0.1, 1.0, 0.5)),
    "void": dict(fn=h_void,
                 low=(0.008, 0.006, 0.02), mid=(0.025, 0.018, 0.055), high=(0.07, 0.05, 0.14), patch=(0.05, 0.025, 0.11),
                 crack=(0.55, 0.2, 1.0), glow=((0.62, 0.25, 1.0), 12.0, 0.0), rough=0.18, metal=0.25, coat=0.7,
                 strata=[(0.08, 0.06, 0.16), (0.035, 0.03, 0.08), (0.13, 0.09, 0.24), (0.025, 0.02, 0.05)],
                 accent=(0.65, 0.3, 1.0)),
}


# ----------------------------------------------------------------------------- materials

def terrain_top_mat(name, B):
    nb = pk.NB(name)
    co = nb.coord('Object')
    crack = nb.n("ShaderNodeAttribute", attribute_type='GEOMETRY', attribute_name='crack').outputs['Fac']
    patch = nb.n("ShaderNodeAttribute", attribute_type='GEOMETRY', attribute_name='patch').outputs['Fac']
    hgt = nb.n("ShaderNodeAttribute", attribute_type='GEOMETRY', attribute_name='hgt').outputs['Fac']
    n1 = nb.noise(co, scale=7.0, detail=10, rough=0.62, distort=0.3)
    n2 = nb.noise(co, scale=38.0, detail=6, rough=0.6)
    tone = nb.math('ADD', nb.math('MULTIPLY', hgt, 0.7), nb.math('MULTIPLY', n1, 0.5))
    col = nb.ramp(tone, [(0.2, B["low"]), (0.5, B["mid"]), (0.85, B["high"])])
    col = nb.mix(nb.math('MULTIPLY', patch, 0.55, clamp=True), col, B["patch"])
    speck = nb.math('GREATER_THAN', n2, 0.64)
    col = nb.mix(nb.math('MULTIPLY', speck, 0.35), col, tuple(c * 0.5 for c in B["low"]))
    crack_s = nb.math('POWER', crack, 1.5)
    col = nb.mix(crack_s, col, B["crack"])
    col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1.0, nb.ao(0.08)), 0.7), col, (0.01, 0.01, 0.012))
    ins = dict(Base_Color=col, Roughness=nb.math('ADD', nb.math('MULTIPLY', n2, 0.15), B["rough"] - 0.05),
               Metallic=B["metal"], Coat_Weight=B["coat"], Coat_Roughness=0.05,
               Normal=nb.bump(nb.math('ADD', nb.math('MULTIPLY', n2, 0.5), n1), 0.35, 0.004))
    if B["glow"]:
        g_rgb, g_crack, g_patch = B["glow"]
        ins["Emission_Color"] = g_rgb
        flick = nb.math('ADD', nb.math('MULTIPLY', nb.noise(co, scale=5.0, detail=2), 1.2), 0.2)
        em = nb.math('MULTIPLY', nb.math('MULTIPLY', nb.math('POWER', crack, 2.5), flick), g_crack)
        if g_patch:
            fine = nb.n("ShaderNodeMapRange", ins={0: nb.noise(co, scale=18.0, detail=6, rough=0.6),
                                                   1: 0.5, 2: 0.78, 3: 0.0, 4: 1.0}).outputs[0]
            moss = nb.math('MULTIPLY', nb.math('POWER', patch, 6.0), nb.math('POWER', fine, 2.5))
            em = nb.math('ADD', em, nb.math('MULTIPLY', moss, g_patch))
        ins["Emission_Strength"] = em
    if name.endswith("cryo"):
        ins["Subsurface_Weight"] = 0.35
        ins["Subsurface_Radius"] = (0.2, 0.5, 1.0)
        ins["Subsurface_Scale"] = 0.02
    return nb.done(nb.bsdf(**ins))


def strata_mat(name, B):
    """Layered cliff rock: distorted Z bands in four strata tones, cracks, darker toward the base."""
    nb = pk.NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    z = sep.outputs['Z']
    warp = nb.math('MULTIPLY', nb.noise(co, scale=6.0, detail=4), 0.03)
    zz = nb.math('ADD', z, warp)
    s = B["strata"]
    band = nb.ramp(zz, [(0.0, s[3]), (0.05, s[1]), (0.085, s[2]), (0.12, s[0]), (0.16, s[1]),
                        (0.2, s[2]), (0.235, s[0]), (0.27, s[2])], interp='CONSTANT')
    n = nb.noise(co, scale=22.0, detail=8, rough=0.65)
    col = nb.mix(nb.math('MULTIPLY', n, 0.6), band, tuple(c * 0.4 for c in s[1]), 'MULTIPLY')
    vor = nb.voronoi(co, scale=9.0, feature='DISTANCE_TO_EDGE')
    cr = nb.math('LESS_THAN', vor, 0.03)
    col = nb.mix(nb.math('MULTIPLY', cr, 0.7), col, (0.01, 0.01, 0.01))
    shade = nb.n("ShaderNodeMapRange", ins={0: z, 1: 0.0, 2: 0.2, 3: 0.35, 4: 1.0})
    col = nb.mix(1.0, col, shade.outputs[0], 'MULTIPLY')
    h = nb.math('ADD', n, nb.math('MULTIPLY', cr, -0.6))
    return nb.done(nb.bsdf(Base_Color=col, Roughness=0.8, Normal=nb.bump(h, 0.55, 0.01)))


# ----------------------------------------------------------------------------- mesh

def build_tile(kind, top_mat, side_mat, fn, radius=TILE_R):
    bm = bmesh.new()
    c = bm.verts.new((0, 0, 0))
    ring = [bm.verts.new(p) for p in sk.hex_pts(radius)]
    for k in range(6):
        bm.faces.new((c, ring[k], ring[(k + 1) % 6]))
    for _ in range(SUBDIV):
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    crack_l = bm.verts.layers.float.new('crack')
    patch_l = bm.verts.layers.float.new('patch')
    hgt_l = bm.verts.layers.float.new('hgt')
    border = []
    for v in bm.verts:
        x, y = v.co.x, v.co.y
        d = hex_dist(x, y, radius)
        h, crack, patch = fn(x, y)
        fall = 1.0 - smooth(0.88, 0.99, d)
        rim = smooth(0.93, 1.0, d)
        v.co.z = TOP_Z + h * fall - rim * rim * 0.024
        v[crack_l] = crack * fall
        v[patch_l] = patch
        v[hgt_l] = 0.5 + h * 25.0
        if d > 0.9995:
            border.append(v)
    border.sort(key=lambda v: math.atan2(v.co.y, v.co.x))
    for f in bm.faces:
        f.material_index = 0
        f.smooth = True
    # stratified cliff walls: rings from the rim down to z=0 with ledges and inward rock noise
    levels = [TOP_Z - 0.024 - i * (TOP_Z - 0.024) / 26 for i in range(1, 27)]
    ledges = (0.2, 0.135, 0.07)
    prev = border
    rng_off = random.Random(kind).uniform(0, 50)
    for z in levels:
        cur = []
        for v in border:
            x, y = v.co.x, v.co.y
            a = math.atan2(y, x)
            ledge = sum(0.012 * max(0.0, 1.0 - abs(z - lz) / 0.012) for lz in ledges)
            rock = (noise.noise(Vector((a * 4.0 + rng_off, z * 18.0, 1.0))) * 0.5 + 0.5) * 0.012
            rock += (noise.noise(Vector((a * 16.0, z * 60.0, rng_off))) * 0.5 + 0.5) * 0.004
            k = 1.0 - (ledge + rock) / radius
            nv = bm.verts.new((x * k, y * k, max(0.0, z)))
            nv[crack_l], nv[patch_l], nv[hgt_l] = 0.0, 0.0, 0.5
            cur.append(nv)
        for i in range(len(border)):
            j = (i + 1) % len(border)
            f = bm.faces.new((prev[i], cur[i], cur[j], prev[j]))
            f.material_index = 1
            f.smooth = True
        prev = cur
    bottom = bm.faces.new(prev[::-1])
    bottom.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(f"Tile_{kind}")
    bm.to_mesh(me)
    bm.free()
    # bake float layers into point attributes the shader can read
    me.materials.append(top_mat)
    me.materials.append(side_mat)
    obj = bpy.data.objects.new(f"Tile_{kind}", me)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def ground_z(fn, x, y):
    d = hex_dist(x, y)
    h, _, _ = fn(x, y)
    return TOP_Z + h * (1.0 - smooth(0.88, 0.99, d))


def scatter(fn, seed, count, rmin, rmax, max_d=0.85, avoid_center=0.0):
    rnd = random.Random(seed)
    out = []
    while len(out) < count:
        x, y = rnd.uniform(-0.9, 0.9), rnd.uniform(-0.8, 0.8)
        d = hex_dist(x, y)
        if d > max_d or math.hypot(x, y) < avoid_center:
            continue
        out.append((x, y, ground_z(fn, x, y), rnd.uniform(rmin, rmax), rnd.random()))
    return out


def pebbles(mb, fn, seed, count, rmin, rmax, mat, max_d=0.85, flat=0.55, avoid_center=0.0):
    for x, y, z, r, u in scatter(fn, seed, count, rmin, rmax, max_d, avoid_center):
        # keep the back rim low so the tile's top bbox edge stays put
        if y > 0.55:
            r *= 0.6
        mb.sphere(r, loc=(x, y, z + r * flat * 0.25), mat=mat, segs=7, rings=4)


def shard(mb, x, y, z, r, h, mat, lean=(0.0, 0.0), spin=0.0, sides=5):
    m = sk.mtx((x, y, z - 0.01), (lean[0], lean[1], spin))
    mb.cyl(r, h * 0.7, sides, m=m @ sk.mtx((0, 0, h * 0.35)), mat=mat, r2=r * 0.75)
    mb.cyl(r * 0.75, h * 0.3, sides, m=m @ sk.mtx((0, 0, h * 0.85)), mat=mat, r2=0.0005)


# ----------------------------------------------------------------------------- tiles

def bake_hex(kind):
    sk.reset_iso_scene(ortho_scale=2.55, target_z=0.14)
    B = BIOMES[kind]
    fn = B["fn"]
    top = terrain_top_mat(f"Top_{kind}", B)
    side = strata_mat(f"Strata_{kind}", B)
    build_tile(kind, top, side, fn)
    rock = pk.mat_paint(f"Rock_{kind}", B["mid"], wear=0.2, rough=0.8)
    mb = sk.MB(7)
    if kind == "frontier":
        pebbles(mb, fn, 11, 55, 0.006, 0.02, rock, avoid_center=0.3)
        dark = pk.mat_paint("Basalt", (0.1, 0.06, 0.045), wear=0.1, rough=0.7)
        for x, y, z, r, u in scatter(fn, 4, 4, 0.03, 0.05, 0.8, 0.45):
            mb.sphere(r if y < 0.5 else r * 0.6, loc=(x, y, z), mat=dark, segs=6, rings=4)
    elif kind == "cryo":
        ice = sk.m_glass("IceShard", (0.55, 0.85, 1.0))
        ice_core = sk.m_emit("IceCore", (0.2, 0.7, 1.0), 2.0)
        for i, (x, y, z, r, u) in enumerate(scatter(fn, 5, 9, 0.012, 0.026, 0.82, 0.4)):
            h = r * (4.5 if y < 0.4 else 2.2)
            shard(mb, x, y, z, r, h, ice if i % 3 else ice_core, (u - 0.5, 0.3 * (u - 0.4)), u * 6)
        pebbles(mb, fn, 6, 25, 0.005, 0.014, pk.mat_paint("Snow", (0.85, 0.9, 0.96), wear=0.0, rough=0.6))
    elif kind == "solar":
        slag = pk.mat_paint("Obsidian", (0.03, 0.025, 0.03), wear=0.0, rough=0.25)
        pebbles(mb, fn, 9, 35, 0.006, 0.018, slag, avoid_center=0.35)
        hot = sk.m_emit("Ember", (1.0, 0.35, 0.03), 5.0)
        for x, y, z, r, u in scatter(fn, 13, 18, 0.004, 0.008, 0.82):
            mb.sphere(r, loc=(x, y, z), mat=hot, segs=6, rings=3)
    elif kind == "emerald":
        glow = sk.m_emit("BioGlow", (0.12, 1.0, 0.5), 4.0)
        cap = sk.m_emit("BioCap", (0.3, 1.0, 0.8), 2.5)
        lichen = pk.mat_paint("Lichen", (0.08, 0.3, 0.16), wear=0.0, rough=0.9)
        for x, y, z, r, u in scatter(fn, 21, 70, 0.006, 0.014, 0.86):
            mb.sphere(r, loc=(x, y, z), mat=lichen, segs=6, rings=4)
        for i, (x, y, z, r, u) in enumerate(scatter(fn, 22, 26, 0.004, 0.009, 0.84)):
            hh = 0.02 + u * 0.02 if y < 0.5 else 0.012
            mb.cyl(r * 0.35, hh, 5, loc=(x, y, z + hh / 2), mat=lichen)
            mb.sphere(r, loc=(x, y, z + hh), mat=glow if i % 2 else cap, segs=6, rings=4)
        pebbles(mb, fn, 23, 20, 0.008, 0.02, rock, avoid_center=0.3)
    elif kind == "void":
        crys = pk.mat_paint("VoidGlass", (0.06, 0.03, 0.12), wear=0.0, rough=0.1)
        vglow = sk.m_emit("VoidGlow", (0.62, 0.25, 1.0), 4.0)
        for i, (x, y, z, r, u) in enumerate(scatter(fn, 31, 12, 0.01, 0.022, 0.82, 0.38)):
            h = r * (4.0 if y < 0.45 else 1.8)
            shard(mb, x, y, z, r, h, vglow if i % 4 == 0 else crys, (u - 0.5, (u - 0.5) * 0.6), u * 5, 4)
        pebbles(mb, fn, 32, 25, 0.005, 0.012, crys)
    if mb.bm.verts:
        mb.finish(f"Scatter_{kind}", smooth_angle=30.0)
    sk.render_asset(f"hex_{kind}", glow=0.4, contain=True)


def bake_fog():
    """Unrevealed tile: dark basalt plinth smothered in rolling mist with a faint scanner glint.
    Same footprint as the v2 fog plate (radius 0.97, fog top ~0.29)."""
    sk.reset_iso_scene(ortho_scale=2.55, target_z=0.18)
    B = dict(BIOMES["frontier"])
    B.update(low=(0.02, 0.03, 0.05), mid=(0.05, 0.07, 0.1), high=(0.1, 0.13, 0.18), patch=(0.06, 0.08, 0.12),
             crack=(0.02, 0.06, 0.12), glow=((0.15, 0.6, 1.0), 1.5, 0.0),
             strata=[(0.06, 0.08, 0.12), (0.03, 0.04, 0.06), (0.09, 0.11, 0.16), (0.02, 0.025, 0.04)])
    build_tile("fog", terrain_top_mat("Top_fog", B), strata_mat("Strata_fog", B), h_frontier, radius=0.97)
    # mist: a Cycles volume filling a soft hex-shaped slab above the ground
    mist = pk.NB("Mist")
    co = mist.coord('Object')
    sep = mist.n("ShaderNodeSeparateXYZ", ins={0: co})
    rad = mist.vmath('LENGTH', mist.n("ShaderNodeCombineXYZ", ins={0: sep.outputs['X'], 1: sep.outputs['Y']}).outputs[0])
    edge = mist.n("ShaderNodeMapRange", ins={0: rad, 1: 0.6, 2: 0.9, 3: 1.0, 4: 0.0}).outputs[0]
    lump = mist.noise(co, scale=3.2, detail=3, rough=0.5, distort=0.3)
    fine = mist.noise(co, scale=11.0, detail=6, rough=0.6)
    # cloud-top height varies with low-frequency noise -> billowing banks instead of a flat lid
    topz = mist.n("ShaderNodeMapRange", ins={0: lump, 1: 0.35, 2: 0.68, 3: 0.285, 4: 0.37}).outputs[0]
    topz = mist.math('ADD', topz, mist.math('MULTIPLY', mist.math('SUBTRACT', fine, 0.5), 0.03))
    topz = mist.math('SUBTRACT', topz, mist.math('MULTIPLY', mist.math('SUBTRACT', 1.0, edge), 0.09))
    body = mist.math('MULTIPLY', mist.math('SUBTRACT', topz, sep.outputs['Z']), 45.0, clamp=True)
    dens = mist.math('MULTIPLY', mist.math('MULTIPLY', body, mist.math('POWER', edge, 0.6)), 90.0)
    vol = mist.n("ShaderNodeVolumePrincipled", ins={'Color': (0.78, 0.84, 0.94), 'Density': dens,
                                                     'Anisotropy': 0.3, 'Emission Color': (0.25, 0.4, 0.65),
                                                     'Emission Strength': 0.0})
    mist.nt.links.new(vol.outputs[0], mist.out.inputs['Volume'])
    mb = sk.MB(3)
    mb.loft([sk.hex_pts(0.93, 0.25), sk.hex_pts(0.93, 0.38)], mat=mist.mat)
    mb.finish("Mist", smooth_angle=10.0)
    ring = sk.m_emit("ScanRing", (0.15, 0.6, 1.0), 3.0)
    mb2 = sk.MB(4)
    mb2.torus(0.26, 0.006, 64, 6, mat=ring, m=sk.mtx((0, 0, 0.335)), arc=(0.3, 2.6))
    mb2.torus(0.26, 0.006, 64, 6, mat=ring, m=sk.mtx((0, 0, 0.335)), arc=(3.4, 5.7))
    mb2.sphere(0.018, loc=(0, 0, 0.335), mat=sk.m_emit("ScanDot", (1.0, 0.7, 0.15), 6.0))
    mb2.finish("Scanner")
    sk.render_asset("feat_fog_cloud", glow=0.35, contain=True)


def bake_all_terrain(names=None):
    for kind in BIOMES:
        if names is None or f"hex_{kind}" in names:
            bake_hex(kind)
    if names is None or "feat_fog_cloud" in names:
        bake_fog()
