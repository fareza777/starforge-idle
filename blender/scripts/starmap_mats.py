"""
starmap_mats: procedural shaders for the star-map bodies (all node-based, no image textures).

Planet shaders expect a unit sphere (object coords +-1, see starmap_kit.sphere). Night-side
effects (city lights, aurora) use the shared key light direction from starmap_kit.key_dir(),
so call these only after starmap_kit.setup().
"""
from prop_kit import NB

import starmap_kit as kit


def _lit(nb, lo=-0.12, hi=0.25):
    """0 on the night side -> 1 on the day side (smooth terminator band)."""
    d = nb.vmath('DOT_PRODUCT', nb.geo('Normal'), tuple(kit.key_dir()))
    return nb.n("ShaderNodeMapRange", interpolation_type='SMOOTHSTEP',
                ins={0: d, 1: lo, 2: hi, 3: 0.0, 4: 1.0}).outputs[0]


def _smooth(nb, v, lo, hi):
    return nb.n("ShaderNodeMapRange", interpolation_type='SMOOTHSTEP',
                ins={0: v, 1: lo, 2: hi, 3: 0.0, 4: 1.0}).outputs[0]


def _co(nb, seed=0.0, scale=None):
    co = nb.coord('Object')
    if seed:
        co = nb.vmath('ADD', co, (seed * 1.37, seed * 2.11, seed * 0.73))
    if scale is not None:
        co = nb.vmath('MULTIPLY', co, scale)
    return co


def _additive(nb, color, strength):
    em = nb.emit(color, strength)
    add = nb.n("ShaderNodeAddShader")
    nb.nt.links.new(nb.n("ShaderNodeBsdfTransparent").outputs[0], add.inputs[0])
    nb.nt.links.new(em.outputs[0], add.inputs[1])
    return add


def _craters(nb, co, scale, amount):
    """Bowl craters with bright raised rims (height 0..1, ~0.6 = flat)."""
    d = nb.voronoi(co, scale=scale, out='Distance')
    keep = nb.math('GREATER_THAN', nb.voronoi(co, scale=scale, out='Color'), 0.45)
    prof = nb.ramp(d, [(0.0, (0.15, 0.15, 0.15)), (0.26, (0.45, 0.45, 0.45)), (0.31, (1.0, 1.0, 1.0)),
                       (0.42, (0.6, 0.6, 0.6)), (1.0, (0.6, 0.6, 0.6))])
    prof = nb.mix(nb.math('MULTIPLY', keep, amount), (0.6, 0.6, 0.6), prof)
    return nb.n("ShaderNodeSeparateColor", ins={0: prof}).outputs[0]


# --------------------------------------------------------------------------------------------
# Planet surfaces
# --------------------------------------------------------------------------------------------
def terrain(name, stops, scale=2.0, detail=12.0, distort=0.3, seed=0.0, sea=None, sea_rough=0.18,
            ice=None, ice_col=(0.92, 0.96, 1.0), crater=0.0, crater_scale=7.0, bump=0.35, rough=0.75,
            city=None, city_str=6.0, cracks=None, metallic=0.0, coat=0.0):
    """Rocky / oceanic world. stops: ramp over the height noise (ocean -> land -> peaks).
    sea: height below which the surface is glossy water. ice: polar cap latitude (0..1).
    city: (rgb) night-side city lights on land. cracks: (rgb, strength, width, scale) glowing
    fissures (lava, energy)."""
    nb = NB(name)
    co = _co(nb, seed)
    warp = nb.noise(co, scale=scale * 0.6, detail=3, distort=0.0, out='Color')
    cw = nb.vmath('ADD', co, nb.vmath('MULTIPLY', nb.vmath('SUBTRACT', warp, (0.5, 0.5, 0.5)), (distort,) * 3))
    h = nb.noise(cw, scale=scale, detail=detail, rough=0.6)
    col = nb.ramp(h, stops)
    height = h
    if crater > 0:
        cr = _craters(nb, co, crater_scale, crater)
        cr2 = _craters(nb, _co(nb, seed + 5.0), crater_scale * 2.3, crater * 0.8)
        crs = nb.math('MULTIPLY', nb.math('ADD', cr, cr2), 0.5)
        col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 0.6, crs), 1.2, clamp=True), col, (0.05, 0.045, 0.04), 'MULTIPLY')
        col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', crs, 0.75), 1.6, clamp=True), col, (1, 1, 1), 'SCREEN')
        height = nb.math('ADD', height, nb.math('MULTIPLY', crs, 0.8))
    rgh = rough
    land = None
    if sea is not None:
        land = _smooth(nb, h, sea - 0.005, sea + 0.01)
        rgh = nb.math('ADD', nb.math('MULTIPLY', land, rough - sea_rough), sea_rough)
        height = nb.math('MAXIMUM', h, sea)
    if ice is not None:
        z = nb.math('ABSOLUTE', nb.n("ShaderNodeSeparateXYZ", ins={0: nb.coord('Object')}).outputs[2])
        z = nb.math('ADD', z, nb.math('MULTIPLY', nb.math('SUBTRACT', h, 0.5), 0.35))
        cap = _smooth(nb, z, ice, ice + 0.04)
        col = nb.mix(cap, col, ice_col)
        if not isinstance(rgh, float):
            rgh = nb.math('MAXIMUM', rgh, nb.math('MULTIPLY', cap, 0.5))
    emis = None
    if city is not None:
        night = nb.math('SUBTRACT', 1.0, _lit(nb, -0.25, 0.12))
        cells = nb.voronoi(nb.vmath('MULTIPLY', co, (1, 1, 1)), scale=38.0, out='Distance')
        dots = nb.math('LESS_THAN', cells, 0.16)
        clusters = _smooth(nb, nb.noise(co, scale=5.0, detail=4), 0.48, 0.62)
        lights = nb.math('MULTIPLY', dots, clusters)
        if land is not None:
            lights = nb.math('MULTIPLY', lights, land)
        emis = (city, nb.math('MULTIPLY', nb.math('MULTIPLY', lights, night), city_str * 0.5))
    if cracks is not None:
        c_rgb, c_str, c_w, c_scale = cracks
        e = nb.n("ShaderNodeTexVoronoi", feature='DISTANCE_TO_EDGE',
                 ins={'Vector': cw, 'Scale': c_scale}).outputs['Distance']
        wmod = nb.math('MULTIPLY', nb.noise(co, scale=3.0, detail=3), c_w * 2.0)
        crack = nb.math('SUBTRACT', 1.0, _smooth(nb, e, 0.0, wmod))
        crack = nb.math('MULTIPLY', crack, _smooth(nb, nb.noise(co, scale=2.2, detail=2), 0.44, 0.58))
        col = nb.mix(crack, col, (0.02, 0.01, 0.01))
        height = nb.math('SUBTRACT', height, nb.math('MULTIPLY', crack, 0.3))
        cs = nb.math('MULTIPLY', crack, c_str * 0.5)
        if emis is None:
            emis = (c_rgb, cs)
        else:
            emis = (nb.mix(crack, emis[0], c_rgb), nb.math('ADD', emis[1], cs))
    shader = nb.bsdf(Base_Color=col, Roughness=rgh, Metallic=metallic,
                     Normal=nb.bump(height, bump, 0.02))
    if coat > 0:
        shader.inputs['Coat Weight'].default_value = coat
    if emis is not None:
        nb._plug(shader.inputs['Emission Color'], emis[0])
        nb._plug(shader.inputs['Emission Strength'], emis[1])
    return nb.done(shader)


def gas_giant(name, stops, bands=6.0, warp=0.25, turb=0.08, seed=0.0, storm=None, rough=0.55):
    """Banded gas giant: noise-warped latitude bands + longitudinal shear streaks.
    storm=(dir xyz, radius, rgb, rgb_eye) adds an oval vortex storm."""
    nb = NB(name)
    co = _co(nb, seed)
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    w = nb.noise(co, scale=1.6, detail=6, distort=1.5)
    lat = nb.math('ADD', sep.outputs[2], nb.math('MULTIPLY', nb.math('SUBTRACT', w, 0.5), warp))
    shear = nb.n("ShaderNodeMapping", ins={'Vector': co, 'Scale': (1.2, 1.2, 14.0)})
    streak = nb.noise(shear.outputs[0], scale=2.5, detail=10, rough=0.65, distort=0.6)
    lat = nb.math('ADD', lat, nb.math('MULTIPLY', nb.math('SUBTRACT', streak, 0.5), turb))
    bandv = nb.n("ShaderNodeCombineXYZ", ins={0: 0.0, 1: 0.0, 2: nb.math('MULTIPLY', lat, bands)})
    b = nb.noise(bandv.outputs[0], scale=1.0, detail=4, rough=0.5)
    col = nb.ramp(b, stops)
    col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', streak, 0.45), 0.6, clamp=True), col, (1, 1, 1), 'SOFT_LIGHT')
    if storm is not None:
        sdir, srad, s_rgb, s_eye = storm
        nrm = nb.vmath('NORMALIZE', nb.coord('Object'))
        d = nb.vmath('DISTANCE', nrm, tuple(sdir))
        ang = nb.math('ARCTAN2', nb.n("ShaderNodeSeparateXYZ", ins={0: nrm}).outputs[2],
                      nb.n("ShaderNodeSeparateXYZ", ins={0: nrm}).outputs[0])
        spiral = nb.math('SINE', nb.math('ADD', nb.math('MULTIPLY', d, 60.0), nb.math('MULTIPLY', ang, 3.0)))
        core = nb.math('SUBTRACT', 1.0, _smooth(nb, d, srad * 0.25, srad))
        ring = nb.math('MULTIPLY', core, nb.math('ADD', nb.math('MULTIPLY', spiral, 0.25), 0.75))
        col = nb.mix(ring, col, s_rgb)
        col = nb.mix(nb.math('SUBTRACT', 1.0, _smooth(nb, d, 0.0, srad * 0.3)), col, s_eye)
    return nb.done(nb.bsdf(Base_Color=col, Roughness=rough, Normal=nb.bump(b, 0.08, 0.02)))


def faceted(name, base, edge_rgb, glow_rgb=None, glow_str=6.0, scale=5.0, rough=0.08, metallic=0.2,
            seed=0.0, coat=1.0, tints=None):
    """Glassy faceted crust (obsidian / crystal): voronoi cells each get their own normal tilt so
    facets catch the key light independently; optional glowing seams between facets."""
    nb = NB(name)
    co = _co(nb, seed)
    vor = nb.n("ShaderNodeTexVoronoi", feature='F1', ins={'Vector': co, 'Scale': scale, 'Randomness': 1.0})
    cell = vor.outputs['Color']
    tilt = nb.vmath('MULTIPLY', nb.vmath('SUBTRACT', cell, (0.5, 0.5, 0.5)), (0.9, 0.9, 0.9))
    nrm = nb.vmath('NORMALIZE', nb.vmath('ADD', nb.geo('Normal'), tilt))
    tone = nb.n("ShaderNodeSeparateColor", ins={0: cell}).outputs[0]
    col = nb.mix(tone, base, edge_rgb) if tints is None else nb.ramp(tone, tints)
    edge = nb.n("ShaderNodeTexVoronoi", feature='DISTANCE_TO_EDGE',
                ins={'Vector': co, 'Scale': scale}).outputs['Distance']
    seam = nb.math('SUBTRACT', 1.0, _smooth(nb, edge, 0.0, 0.022))
    shader = nb.bsdf(Base_Color=col, Roughness=rough, Metallic=metallic, Normal=nrm)
    shader.inputs['Coat Weight'].default_value = coat
    if glow_rgb is not None:
        m = _smooth(nb, nb.noise(co, scale=1.6, detail=3), 0.54, 0.62)
        nb._plug(shader.inputs['Emission Color'], glow_rgb)
        nb._plug(shader.inputs['Emission Strength'], nb.math('MULTIPLY', nb.math('MULTIPLY', seam, m), glow_str * 0.5))
    return nb.done(shader)


def gem(name, base, glow_rgb, glow_str=3.0):
    """Saturated glassy crystal for flat-shaded gems: each facet catches the key light, and an
    internal glow is strongest on facets facing the camera."""
    nb = NB(name)
    f = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.5}).outputs['Facing']
    inner = nb.math('POWER', nb.math('SUBTRACT', 1.0, f), 1.5)
    col = nb.mix(f, base, tuple(min(1.0, c * 1.4 + 0.15) for c in base))
    shader = nb.bsdf(Base_Color=col, Roughness=0.06, Metallic=0.0)
    shader.inputs['Coat Weight'].default_value = 1.0
    nb._plug(shader.inputs['Emission Color'], glow_rgb)
    nb._plug(shader.inputs['Emission Strength'], nb.math('MULTIPLY', nb.math('ADD', inner, 0.25), glow_str))
    return nb.done(shader)


def ice(name, base=(0.72, 0.86, 0.95), deep=(0.12, 0.35, 0.62), crack_rgb=(0.3, 0.85, 1.0),
        crack_str=1.5, scale=3.0, seed=0.0):
    nb = NB(name)
    co = _co(nb, seed)
    h = nb.noise(co, scale=scale, detail=10, rough=0.6, distort=0.4)
    col = nb.ramp(h, [(0.3, deep), (0.55, base), (0.75, (0.97, 0.99, 1.0))])
    e = nb.n("ShaderNodeTexVoronoi", feature='DISTANCE_TO_EDGE', ins={'Vector': co, 'Scale': scale * 2.2}).outputs[0]
    crack = nb.math('SUBTRACT', 1.0, _smooth(nb, e, 0.0, 0.018))
    crack = nb.math('MULTIPLY', crack, _smooth(nb, nb.noise(co, scale=1.5, detail=3), 0.5, 0.6))
    col = nb.mix(nb.math('MULTIPLY', crack, 0.8), col, deep)
    shader = nb.bsdf(Base_Color=col, Roughness=nb.math('ADD', nb.math('MULTIPLY', h, 0.3), 0.15),
                     Normal=nb.bump(nb.math('SUBTRACT', h, nb.math('MULTIPLY', crack, 0.4)), 0.3, 0.02))
    shader.inputs['Coat Weight'].default_value = 0.6
    nb._plug(shader.inputs['Emission Color'], crack_rgb)
    nb._plug(shader.inputs['Emission Strength'], nb.math('MULTIPLY', crack, crack_str))
    return nb.done(shader)


def rock(name, base, dark, accent=None, scale=4.0, rough=0.82, metallic=0.0, crater=0.6, seed=0.0,
         emit_rgb=None, emit_str=0.0):
    """Asteroid / moon rock: fbm tone, pointiness-based edge highlights, cavity darkening.
    accent=(rgb, amount): mineral veins. emit_rgb: hot seams."""
    nb = NB(name)
    co = _co(nb, seed)
    n1 = nb.noise(co, scale=scale, detail=10, rough=0.62)
    col = nb.mix(n1, dark, base)
    pt = nb.geo('Pointiness')
    edge = _smooth(nb, pt, 0.5, 0.58)
    cav = nb.math('SUBTRACT', 1.0, _smooth(nb, pt, 0.42, 0.5))
    col = nb.mix(nb.math('MULTIPLY', cav, 0.7), col, tuple(c * 0.25 for c in dark))
    col = nb.mix(nb.math('MULTIPLY', edge, 0.35), col, tuple(min(1, c * 1.6 + 0.08) for c in base))
    height = n1
    if crater > 0:
        cr = _craters(nb, co, scale * 1.4, crater)
        col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 0.6, cr), 1.0, clamp=True), col, (0, 0, 0))
        height = nb.math('ADD', height, cr)
    met = metallic
    if accent is not None:
        a_rgb, amt = accent
        v = nb.noise(co, scale=scale * 0.45, detail=5, rough=0.55, distort=0.8)
        ridge = nb.math('ABSOLUTE', nb.math('SUBTRACT', v, 0.5))
        vein = nb.math('SUBTRACT', 1.0, _smooth(nb, ridge, 0.0, 0.03 * amt))
        vein = nb.math('MULTIPLY', vein, _smooth(nb, nb.noise(co, scale=1.3, detail=2), 0.4, 0.55))
        col = nb.mix(vein, col, a_rgb)
        met = nb.math('ADD', nb.math('MULTIPLY', vein, 0.85), metallic)
    shader = nb.bsdf(Base_Color=col, Roughness=rough, Metallic=met,
                     Normal=nb.bump(height, 0.45, 0.02))
    if emit_rgb is not None:
        e = nb.n("ShaderNodeTexVoronoi", feature='DISTANCE_TO_EDGE', ins={'Vector': co, 'Scale': scale}).outputs[0]
        seam = nb.math('SUBTRACT', 1.0, _smooth(nb, e, 0.0, 0.035))
        seam = nb.math('MULTIPLY', seam, _smooth(nb, nb.noise(co, scale=1.8, detail=3), 0.55, 0.62))
        nb._plug(shader.inputs['Emission Color'], emit_rgb)
        nb._plug(shader.inputs['Emission Strength'], nb.math('MULTIPLY', seam, emit_str * 0.5))
    return nb.done(shader)


def city_world(name, base=(0.05, 0.05, 0.06), grid_rgb=(1.0, 0.72, 0.28), grid_str=3.0, n=34.0,
               accent=(0.3, 0.85, 1.0), sea_rgb=(0.01, 0.03, 0.06)):
    """Ecumenopolis: dark metal plating, a longitude/latitude street grid with brighter highways,
    lit districts (dim by day, blazing on the night side) and a few dark artificial seas."""
    nb = NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    lon = nb.math('ARCTAN2', sep.outputs[1], sep.outputs[0])
    lat = nb.math('ARCSINE', nb.math('MINIMUM', nb.math('MAXIMUM', sep.outputs[2], -1.0), 1.0))

    def lines(v, k, w):
        return nb.math('SUBTRACT', 1.0, _smooth(nb, nb.math('ABSOLUTE', nb.math('SINE', nb.math('MULTIPLY', v, k))), 0.0, w))
    street = nb.math('MAXIMUM', lines(lon, n, 0.1), lines(lat, n, 0.1))
    hw_mask = _smooth(nb, nb.noise(co, scale=2.5, detail=3), 0.45, 0.55)
    highway = nb.math('MULTIPLY', nb.math('MAXIMUM', lines(lon, n / 6, 0.04), lines(lat, n / 6, 0.04)), hw_mask)
    district = _smooth(nb, nb.noise(co, scale=3.5, detail=6), 0.42, 0.6)
    sea = _smooth(nb, nb.noise(nb.vmath('ADD', co, (7, 3, 1)), scale=1.5, detail=4), 0.62, 0.65)
    tone = nb.noise(co, scale=40.0, detail=2)
    col = nb.mix(tone, base, tuple(min(1, c * 3.0) for c in base))
    col = nb.mix(sea, col, sea_rgb)
    lights = nb.math('MAXIMUM', nb.math('MULTIPLY', street, district), highway)
    lights = nb.math('MULTIPLY', lights, nb.math('SUBTRACT', 1.0, sea))
    night = nb.math('ADD', nb.math('MULTIPLY', nb.math('SUBTRACT', 1.0, _lit(nb, -0.3, 0.2)), 0.8), 0.2)
    ecol = nb.mix(nb.math('MULTIPLY', highway, 0.0), grid_rgb, accent)
    ecol = nb.mix(_smooth(nb, nb.noise(co, scale=2.0, detail=2), 0.6, 0.66), ecol, accent)
    shader = nb.bsdf(Base_Color=col, Roughness=nb.math('ADD', nb.math('MULTIPLY', sea, -0.3), 0.45), Metallic=0.6,
                     Normal=nb.bump(nb.math('ADD', tone, nb.math('MULTIPLY', street, -0.5)), 0.2, 0.01))
    nb._plug(shader.inputs['Emission Color'], ecol)
    nb._plug(shader.inputs['Emission Strength'], nb.math('MULTIPLY', nb.math('MULTIPLY', lights, night), grid_str))
    return nb.done(shader)


# --------------------------------------------------------------------------------------------
# Atmosphere, clouds, rings
# --------------------------------------------------------------------------------------------
def atmo_shell(name, rgb, strength=3.0, power=3.5, night_floor=0.02, haze=0.06):
    """Additive fresnel scattering on a shell ~1.03x the planet: bright limb on the day side."""
    nb = NB(name)
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.5})
    rim = nb.math('POWER', lw.outputs['Facing'], power)
    rim = nb.math('ADD', rim, nb.math('MULTIPLY', lw.outputs['Facing'], haze))
    lit = nb.math('ADD', nb.math('MULTIPLY', _lit(nb, -0.25, 0.3), 1.0 - night_floor), night_floor)
    lit = nb.math('POWER', lit, 1.5)
    return nb.done(_additive(nb, rgb, nb.math('MULTIPLY', nb.math('MULTIPLY', rim, lit), strength * 0.6)))


def halo_card(name, rgb, r_frac, width=0.12, strength=2.0, lit_bias=0.94):
    """Limb glow outside the disc on a camera card placed at the planet centre (the planet hides
    the inside). r_frac = planet radius / (card size / 2)."""
    nb = NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    r = nb.math('MULTIPLY', nb.vmath('LENGTH', co), 2.0)
    out = nb.math('MAXIMUM', nb.math('SUBTRACT', r, r_frac), 0.0)
    fall = nb.math('EXPONENT', nb.math('MULTIPLY', out, -1.0 / width))
    edge = nb.math('SUBTRACT', 1.0, _smooth(nb, r, 0.82, 0.99))
    lx, ly = kit.key_screen()
    d = nb.math('ADD', nb.math('MULTIPLY', sep.outputs[0], lx), nb.math('MULTIPLY', sep.outputs[1], ly))
    d = nb.math('DIVIDE', d, nb.math('MAXIMUM', nb.math('MULTIPLY', r, 0.5), 0.001))
    lit = nb.math('POWER', nb.math('MULTIPLY', nb.math('ADD', d, 1.0), 0.5), 1.6)
    lit = nb.math('ADD', nb.math('MULTIPLY', lit, lit_bias), 1.0 - lit_bias)
    inten = nb.math('MULTIPLY', nb.math('MULTIPLY', fall, edge), nb.math('MULTIPLY', lit, strength * 0.7))
    return nb.done(_additive(nb, rgb, inten))


def clouds(name, rgb=(0.95, 0.97, 1.0), cover=0.55, scale=3.0, seed=3.0, distort=0.8, storm_rgb=None):
    nb = NB(name)
    co = _co(nb, seed)
    sh = nb.n("ShaderNodeMapping", ins={'Vector': co, 'Scale': (1.0, 1.0, 2.2)})
    n = nb.noise(sh.outputs[0], scale=scale, detail=12, rough=0.6, distort=distort)
    a = _smooth(nb, n, cover, cover + 0.12)
    col = rgb if storm_rgb is None else nb.mix(_smooth(nb, n, cover + 0.12, cover + 0.25), rgb, storm_rgb)
    surf = nb.bsdf(Base_Color=col, Roughness=0.95)
    return nb.done(nb.mixs(a, nb.n("ShaderNodeBsdfTransparent"), surf))


def ring_bands(name, r_in, r_out, stops, density_stops, opacity=0.9, seed=0.0, freq=18.0, rough=0.8,
               emit_rgb=None, emit_str=0.0):
    """Planetary ring: t = (r - r_in)/(r_out - r_in) drives colour and density ramps; fine 1D
    noise adds ringlets; transparency is real, so the planet shadow falls across it."""
    nb = NB(name)
    co = nb.coord('Object')
    r = nb.vmath('LENGTH', nb.vmath('MULTIPLY', co, (1, 1, 0)))
    t = nb.math('DIVIDE', nb.math('SUBTRACT', r, r_in), r_out - r_in)
    v = nb.n("ShaderNodeCombineXYZ", ins={0: nb.math('MULTIPLY', t, freq), 1: seed, 2: 0.0})
    fine = nb.noise(v.outputs[0], scale=1.0, detail=6, rough=0.7)
    col = nb.ramp(t, stops)
    col = nb.mix(nb.math('MULTIPLY', fine, 0.5), col, (0.0, 0.0, 0.0), 'OVERLAY')
    dens = nb.n("ShaderNodeSeparateColor", ins={0: nb.ramp(t, density_stops)}).outputs[0]
    dens = nb.math('MULTIPLY', dens, nb.math('ADD', nb.math('MULTIPLY', fine, 0.9), 0.35))
    alpha = nb.math('MULTIPLY', dens, opacity, clamp=True)
    surf = nb.bsdf(Base_Color=col, Roughness=rough)
    if emit_rgb is not None:
        nb._plug(surf.inputs['Emission Color'], emit_rgb)
        nb._plug(surf.inputs['Emission Strength'], nb.math('MULTIPLY', dens, emit_str))
    return nb.done(nb.mixs(alpha, nb.n("ShaderNodeBsdfTransparent"), surf))


# --------------------------------------------------------------------------------------------
# Stars, glows, nebulae
# --------------------------------------------------------------------------------------------
def star(name, stops, strength=9.0, scale=2.6, seed=0.0):
    """Plasma surface: distorted fbm + voronoi granulation, hot centre, cooler limb."""
    nb = NB(name)
    co = _co(nb, seed)
    n1 = nb.noise(co, scale=scale, detail=14, rough=0.68, distort=1.4, out='Color')
    gran = nb.voronoi(n1, scale=16.0, out='Distance')
    n1f = nb.n("ShaderNodeSeparateColor", ins={0: n1}).outputs[0]
    heat = nb.math('ADD', nb.math('MULTIPLY', n1f, 1.1), nb.math('MULTIPLY', gran, 0.7))
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.35})
    centre = nb.math('SUBTRACT', 1.0, lw.outputs['Facing'])
    heat = nb.math('ADD', nb.math('MULTIPLY', centre, 0.55), nb.math('MULTIPLY', heat, 0.5))
    col = nb.ramp(heat, stops)
    k = strength * 0.42
    return nb.done(nb.emit(col, nb.math('ADD', nb.math('MULTIPLY', heat, k), k * 0.25)))


def corona(name, rgb, r_frac=0.5, strength=3.0, falloff=0.18, rays=0.6, ray_freq=14.0, seed=0.0, outer=0.97):
    """Radial corona on a camera card: exponential falloff beyond the disc + angular ray streaks."""
    nb = NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    r = nb.math('MULTIPLY', nb.vmath('LENGTH', co), 2.0)
    ang = nb.math('ARCTAN2', sep.outputs[1], sep.outputs[0])
    v = nb.n("ShaderNodeCombineXYZ", ins={0: nb.math('COSINE', ang), 1: nb.math('SINE', ang),
                                           2: nb.math('MULTIPLY', r, 0.6)})
    streak = nb.noise(nb.vmath('ADD', v.outputs[0], (seed, seed, 0)), scale=ray_freq * 0.25, detail=6, rough=0.6)
    streak = nb.math('ADD', nb.math('MULTIPLY', _smooth(nb, streak, 0.42, 0.72), rays), 1.0 - rays)
    out = nb.math('MAXIMUM', nb.math('SUBTRACT', r, r_frac * 0.92), 0.0)
    fall = nb.math('EXPONENT', nb.math('MULTIPLY', out, -1.0 / falloff))
    fall = nb.math('MULTIPLY', fall, nb.math('SUBTRACT', 1.0, _smooth(nb, r, outer * 0.75, outer)))
    return nb.done(_additive(nb, rgb, nb.math('MULTIPLY', nb.math('MULTIPLY', fall, streak), strength)))


def nebula(name, stops, strength=1.5, scale=2.2, seed=0.0, falloff=2.0, detail=10.0, cut=0.35):
    """Soft cloud wisp on a camera card: fbm density x radial falloff -> colour ramp (additive)."""
    nb = NB(name)
    co = _co(nb, seed)
    r = nb.math('MULTIPLY', nb.vmath('LENGTH', nb.coord('Object')), 2.0)
    rad = nb.math('POWER', nb.math('SUBTRACT', 1.0, r, clamp=True), falloff)
    n = nb.noise(co, scale=scale, detail=detail, rough=0.62, distort=0.9)
    dens = nb.math('MULTIPLY', _smooth(nb, n, cut, cut + 0.35), rad)
    col = nb.ramp(dens, stops)
    return nb.done(_additive(nb, col, nb.math('MULTIPLY', dens, strength)))


def glow(name, rgb, strength=2.0, power=2.0):
    """Radial soft glow card (centre bright -> 0 at card edge)."""
    nb = NB(name)
    r = nb.math('MULTIPLY', nb.vmath('LENGTH', nb.coord('Object')), 2.0)
    fac = nb.math('POWER', nb.math('SUBTRACT', 1.0, r, clamp=True), power)
    return nb.done(_additive(nb, rgb, nb.math('MULTIPLY', fac, strength)))


def rim_glow(name, rgb, strength=2.0, power=2.5, facing=False):
    """See-through additive shell glow: bright at grazing angles (facing=False) or centre."""
    nb = NB(name)
    f = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.5}).outputs['Facing']
    if facing:
        f = nb.math('SUBTRACT', 1.0, f)
    return nb.done(_additive(nb, rgb, nb.math('MULTIPLY', nb.math('POWER', f, power), strength)))


def energy_band(name, rgb, strength=4.0, freq=24.0, axis=0, soft=True):
    """Emissive band with travelling pulses along an object axis (beams, jets, signal rings)."""
    nb = NB(name)
    co = nb.coord('Object')
    sep = nb.n("ShaderNodeSeparateXYZ", ins={0: co})
    p = nb.math('SINE', nb.math('MULTIPLY', sep.outputs[axis], freq))
    p = nb.math('ADD', nb.math('MULTIPLY', p, 0.35), 0.65)
    if soft:
        f = nb.math('SUBTRACT', 1.0, nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.4}).outputs['Facing'])
        p = nb.math('MULTIPLY', p, nb.math('POWER', f, 1.5))
    return nb.done(_additive(nb, rgb, nb.math('MULTIPLY', p, strength)))


EMIT_K = 0.35  # AgX turns strong emission white; keep line/light emitters coloured


def emit(name, rgb, strength=6.0):
    nb = NB(name)
    return nb.done(nb.emit(rgb, strength * EMIT_K))


def void_black(name, rim_rgb=(0.4, 0.2, 0.9), rim_str=0.6):
    """Near-black opaque body (event horizon / void planet) with a faint coloured edge sheen."""
    nb = NB(name)
    f = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.3}).outputs['Facing']
    e = nb.emit(rim_rgb, nb.math('MULTIPLY', nb.math('POWER', f, 4.0), rim_str))
    b = nb.bsdf(Base_Color=(0.0, 0.0, 0.0), Roughness=0.2)
    b.inputs['Coat Weight'].default_value = 0.0
    add = nb.n("ShaderNodeAddShader")
    nb.nt.links.new(b.outputs[0], add.inputs[0])
    nb.nt.links.new(e.outputs[0], add.inputs[1])
    return nb.done(add)
