"""
item_icon_mats.py - procedural PBR material library for the item icons (Cycles).

All materials are node-built through prop_kit.NB; no external textures.
"""
from prop_kit import NB, mat_emit, mat_fakevol, mat_glass_thin, mat_hazard, mat_paint  # noqa: F401 (re-export)


def _sep(nb, co):
    return nb.n("ShaderNodeSeparateXYZ", ins={0: co})


def m_rock(name, c1, c2, bands=None, band_scale=3.0, band_dir='Z', vein=None, vein_scale=1.6, vein_width=0.03,
           vein_metal=1.0, vein_emit=0.0, vein_rough=0.2, speck=None, speck_scale=26, speck_metal=1.0,
           rough=0.78, bump=0.8, coat=0.0):
    """Rock body: fbm base, optional distorted strata bands, metallic/emissive veins, flecks."""
    nb = NB(name)
    co = nb.coord('Object')
    n1 = nb.noise(co, scale=2.2, detail=10, rough=0.6)
    base = nb.ramp(n1, [(0.3, tuple(c * 0.65 for c in c1)), (0.5, c1), (0.72, c2)])
    if bands:
        warp = nb.vmath('ADD', co, nb.vmath('SCALE', nb.noise(co, scale=1.6, detail=4, out='Color'), scale=0.35))
        s = _sep(nb, warp)
        axis = {'X': 0, 'Y': 1, 'Z': 2}[band_dir]
        w = nb.math('MULTIPLY', s.outputs[axis], band_scale)
        bn = nb.n("ShaderNodeTexNoise", noise_dimensions='1D', ins={'W': w, 'Scale': 1.0, 'Detail': 6, 'Roughness': 0.6})
        stops = [(i / (len(bands) - 1) * 0.5 + 0.25, c) for i, c in enumerate(bands)]
        bandc = nb.ramp(bn.outputs['Fac'], stops)
        base = nb.mix(0.78, base, bandc)
    pt = nb.geo('Pointiness')
    cav = nb.ramp(pt, [(0.44, (0.3, 0.3, 0.3)), (0.5, (1, 1, 1)), (0.57, (1.6, 1.6, 1.6))])
    base = nb.mix(1.0, base, cav, blend='MULTIPLY')
    base = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1, nb.ao(0.5)), 0.8), base, (0.01, 0.01, 0.012))
    height = nb.math('ADD', nb.math('MULTIPLY', nb.noise(co, scale=14, detail=10, rough=0.7), 0.6),
                     nb.math('MULTIPLY', nb.voronoi(co, scale=7, out='Distance'), 0.5))
    rgh = nb.math('ADD', nb.math('MULTIPLY', n1, 0.18), rough - 0.05)
    metal, emis, estr = 0.0, (0, 0, 0), 0.0
    if speck is not None:
        sp = nb.voronoi(co, scale=speck_scale, feature='F1', out='Distance')
        smask = nb.math('LESS_THAN', sp, 0.09)
        base = nb.mix(smask, base, speck)
        metal = nb.math('MULTIPLY', smask, speck_metal)
        rgh = nb.mix(smask, rgh, (0.25,) * 3)
    if vein is not None:
        vn = nb.noise(co, scale=vein_scale, detail=5, rough=0.55, distort=1.4)
        vd = nb.math('ABSOLUTE', nb.math('SUBTRACT', vn, 0.5))
        vmask = nb.ramp(vd, [(vein_width * 0.45, (1, 1, 1)), (vein_width, (0, 0, 0))])
        sparse = nb.ramp(nb.noise(co, scale=0.9, detail=2), [(0.38, (0, 0, 0)), (0.55, (1, 1, 1))])
        vmask = nb.math('MULTIPLY', vmask, sparse)
        vcol = nb.mix(nb.noise(co, scale=30), vein, tuple(min(1, c * 1.35 + 0.1) for c in vein))
        base = nb.mix(vmask, base, vcol)
        metal = nb.math('MAXIMUM', metal, nb.math('MULTIPLY', vmask, vein_metal)) if speck is not None else \
            nb.math('MULTIPLY', vmask, vein_metal)
        rgh = nb.mix(vmask, rgh, (vein_rough,) * 3)
        height = nb.math('ADD', height, nb.math('MULTIPLY', vmask, 0.35))
        if vein_emit > 0:
            emis = nb.mix(vmask, (0, 0, 0), vein)
            estr = vein_emit
    sh = nb.bsdf(Base_Color=base, Metallic=metal, Roughness=rgh, Emission_Color=emis, Emission_Strength=estr,
                 Coat_Weight=coat, Normal=nb.bump(height, bump, 0.06))
    return nb.done(sh)


def m_cracks(name, rock, glow, strength=8.0, scale=2.2, width=0.05, rough=0.7, glow_hot=None):
    """Dark rock split by glowing fissures (voronoi edges)."""
    nb = NB(name)
    co = nb.coord('Object')
    warp = nb.vmath('ADD', co, nb.vmath('SCALE', nb.noise(co, scale=2.5, detail=4, out='Color'), scale=0.25))
    edge = nb.voronoi(warp, scale=scale, feature='DISTANCE_TO_EDGE')
    cm = nb.ramp(edge, [(width * 0.3, (1, 1, 1)), (width, (0, 0, 0))])
    n1 = nb.noise(co, scale=4, detail=8)
    base = nb.mix(n1, tuple(c * 0.5 for c in rock), rock)
    base = nb.mix(cm, base, (0.02, 0.01, 0.005))
    gcol = nb.mix(nb.ramp(edge, [(0.0, (1, 1, 1)), (width * 0.6, (0, 0, 0))]), glow, glow_hot or glow)
    h = nb.math('SUBTRACT', nb.math('MULTIPLY', n1, 0.5), nb.math('MULTIPLY', cm, 0.6))
    sh = nb.bsdf(Base_Color=base, Roughness=rough, Emission_Color=gcol,
                 Emission_Strength=nb.math('MULTIPLY', cm, strength), Normal=nb.bump(h, 0.6, 0.05))
    return nb.done(sh)


def m_metal(name, color, rough=0.28, brushed=None, film=0.0, film_ior=1.8, edge=0.3, aniso=0.0, grime=0.5,
            bump=0.12, coat=0.0, edge_col=(0.95, 0.95, 0.97)):
    """Metal with AO grime, bright worn edges; brushed='X'|'Y'|'Z' streaks along that axis."""
    nb = NB(name)
    co = nb.coord('Object')
    if brushed:
        st = {'X': (2.0, 60.0, 60.0), 'Y': (60.0, 2.0, 60.0), 'Z': (60.0, 60.0, 2.0)}[brushed]
        bco = nb.vmath('MULTIPLY', co, st)
        streak = nb.noise(bco, scale=3.0, detail=4, rough=0.5)
    else:
        streak = nb.noise(co, scale=60, detail=3)
    n1 = nb.noise(co, scale=7, detail=8)
    col = nb.mix(n1, tuple(c * 0.82 for c in color), color)
    col = nb.mix(nb.math('MULTIPLY', streak, 0.25), col, tuple(c * 0.7 for c in color))
    col = nb.mix(nb.math('MULTIPLY', nb.edge_mask(0.02, 6), edge), col, edge_col)
    col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1, nb.ao(0.3)), grime), col, (0.03, 0.03, 0.035))
    rgh = nb.math('ADD', nb.math('MULTIPLY', nb.math('ADD', n1, nb.math('MULTIPLY', streak, 0.6)), 0.14), rough - 0.1)
    ins = dict(Base_Color=col, Metallic=1.0, Roughness=rgh, Anisotropic=aniso, Coat_Weight=coat,
               Normal=nb.bump(streak, bump, 0.01))
    if film > 0:
        ins.update(Thin_Film_Thickness=nb.math('ADD', nb.math('MULTIPLY', n1, film * 0.6), film * 0.7),
                   Thin_Film_IOR=film_ior)
    return nb.done(nb.bsdf(**ins))


def m_plastic(name, color, rough=0.42, coat=0.2, sss=0.0):
    nb = NB(name)
    co = nb.coord('Object')
    n1 = nb.noise(co, scale=10, detail=6)
    col = nb.mix(nb.math('MULTIPLY', n1, 0.3), color, tuple(c * 0.8 for c in color))
    col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1, nb.ao(0.25)), 0.5), col, (0.02, 0.02, 0.025))
    return nb.done(nb.bsdf(Base_Color=col, Roughness=nb.math('ADD', nb.math('MULTIPLY', n1, 0.1), rough),
                           Coat_Weight=coat, Coat_Roughness=0.1, Subsurface_Weight=sss,
                           Normal=nb.bump(nb.noise(co, scale=80, detail=2), 0.05, 0.01)))


def m_rubber(name, color=(0.02, 0.021, 0.024)):
    nb = NB(name)
    co = nb.coord('Object')
    return nb.done(nb.bsdf(Base_Color=color, Roughness=0.68,
                           Normal=nb.bump(nb.noise(co, scale=120, detail=3), 0.15, 0.01)))


def m_crystal(name, color, inner, emit=3.0, trans=0.6, rough=0.04, power=1.6, film=0.0, ior=1.55):
    """Translucent gem: tinted transmission, glowing core, glossy coat."""
    nb = NB(name)
    co = nb.coord('Object')
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.45})
    core = nb.math('POWER', nb.math('SUBTRACT', 1.0, lw.outputs['Facing'], clamp=True), power)
    n1 = nb.noise(co, scale=3.5, detail=6, distort=0.5)
    core = nb.math('MULTIPLY', core, nb.math('ADD', nb.math('MULTIPLY', n1, 0.9), 0.55))
    ins = dict(Base_Color=color, Roughness=rough, Transmission_Weight=trans, IOR=ior, Coat_Weight=0.6,
               Emission_Color=inner, Emission_Strength=nb.math('MULTIPLY', core, emit),
               Normal=nb.bump(nb.noise(co, scale=25, detail=4), 0.04, 0.01))
    if film > 0:
        ins.update(Thin_Film_Thickness=film, Thin_Film_IOR=1.45)
    return nb.done(nb.bsdf(**ins))


def m_glass(name, tint=(0.85, 0.95, 1.0), rough=0.02, ior=1.45):
    nb = NB(name)
    return nb.done(nb.bsdf(Base_Color=tint, Roughness=rough, IOR=ior, Transmission_Weight=1.0))


def m_liquid(name, color, emit=0.0, glow=None):
    nb = NB(name)
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.4})
    core = nb.math('SUBTRACT', 1.0, lw.outputs['Facing'], clamp=True)
    return nb.done(nb.bsdf(Base_Color=color, Roughness=0.05, Transmission_Weight=0.7, IOR=1.33,
                           Subsurface_Weight=0.3, Emission_Color=glow or color,
                           Emission_Strength=nb.math('MULTIPLY', core, emit)))


def m_volume(name, color, density=6.0, emit=3.0, scale=3.0, contrast=0.55, emit_color=None):
    """Glowing smoke/nebula for the inside of glass."""
    nb = NB(name)
    co = nb.coord('Object')
    warp = nb.vmath('ADD', co, nb.vmath('SCALE', nb.noise(co, scale=1.5, detail=3, out='Color'), scale=0.6))
    n = nb.noise(warp, scale=scale, detail=8, rough=0.6, distort=1.2)
    d = nb.ramp(n, [(contrast - 0.15, (0, 0, 0)), (contrast + 0.2, (1, 1, 1))])
    vol = nb.n("ShaderNodeVolumePrincipled", ins={'Color': color, 'Density': nb.math('MULTIPLY', d, density),
                                                    'Emission Color': emit_color or color,
                                                    'Emission Strength': nb.math('MULTIPLY', d, emit)})
    nb.nt.links.new(vol.outputs[0], nb.out.inputs['Volume'])
    return nb.mat


def m_holo(name, color, strength=3.0, grid=10.0, alpha=0.35, line=0.04):
    """Hologram sheet: faint transparent fill + bright grid lines (UV/Generated space)."""
    nb = NB(name)
    gen = nb.coord('Generated')
    s = _sep(nb, nb.vmath('MULTIPLY', gen, (grid, grid, grid)))
    fx = nb.math('ABSOLUTE', nb.math('SUBTRACT', nb.math('FRACT', s.outputs[0]), 0.5))
    fy = nb.math('ABSOLUTE', nb.math('SUBTRACT', nb.math('FRACT', s.outputs[1]), 0.5))
    lines = nb.math('GREATER_THAN', nb.math('MAXIMUM', fx, fy), 0.5 - line)
    fac = nb.math('ADD', nb.math('MULTIPLY', lines, 0.75), alpha, clamp=True)
    em = nb.emit(color, nb.math('ADD', nb.math('MULTIPLY', lines, strength), strength * 0.35))
    return nb.done(nb.mixs(fac, nb.n("ShaderNodeBsdfTransparent"), em))


def m_pcb(name, color=(0.02, 0.18, 0.12), rough=0.35):
    nb = NB(name)
    co = nb.coord('Object')
    n1 = nb.noise(co, scale=30, detail=4)
    col = nb.mix(nb.math('MULTIPLY', n1, 0.3), color, tuple(c * 0.6 for c in color))
    vias = nb.voronoi(co, scale=34, feature='F1', out='Distance')
    vmask = nb.math('LESS_THAN', vias, 0.06)
    col = nb.mix(nb.math('MULTIPLY', vmask, 0.8), col, (0.9, 0.62, 0.25))
    return nb.done(nb.bsdf(Base_Color=col, Roughness=rough, Coat_Weight=0.6, Coat_Roughness=0.15,
                           Metallic=nb.math('MULTIPLY', vmask, 0.8)))


def m_carbon(name, tint=(0.03, 0.032, 0.036), scale=40.0):
    nb = NB(name)
    co = nb.coord('Object')
    chk = nb.n("ShaderNodeTexChecker", ins={'Vector': co, 'Scale': scale, 'Color1': (1, 1, 1, 1), 'Color2': (0, 0, 0, 1)})
    f = chk.outputs['Fac']
    col = nb.mix(f, tint, tuple(c * 2.4 for c in tint))
    return nb.done(nb.bsdf(Base_Color=col, Roughness=0.32, Coat_Weight=1.0, Coat_Roughness=0.05,
                           Anisotropic=0.8, Anisotropic_Rotation=nb.math('MULTIPLY', f, 0.25),
                           Normal=nb.bump(f, 0.08, 0.005)))


def m_frost(name, base, frost=(0.86, 0.93, 1.0), amount=0.55, metal=0.6):
    """Metal or glass coated in patchy hoar-frost."""
    nb = NB(name)
    co = nb.coord('Object')
    n = nb.noise(co, scale=3.0, detail=10, rough=0.7)
    fm = nb.ramp(n, [(1.0 - amount - 0.08, (0, 0, 0)), (1.0 - amount + 0.08, (1, 1, 1))])
    fine = nb.noise(co, scale=90, detail=4)
    col = nb.mix(fm, base, nb.mix(fine, frost, (1, 1, 1)))
    rgh = nb.mix(fm, (0.25,) * 3, (0.75,) * 3)
    h = nb.math('MULTIPLY', fm, nb.math('ADD', fine, 0.4))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=nb.math('MULTIPLY', nb.math('SUBTRACT', 1, fm), metal),
                           Roughness=rgh, Subsurface_Weight=nb.math('MULTIPLY', fm, 0.4),
                           Normal=nb.bump(h, 0.5, 0.02)))


def m_widman(name, color, rim_rock=None):
    """Polished meteorite face: Widmanstatten lamellae from three crossed band sets."""
    nb = NB(name)
    co = nb.coord('Object')
    warp = nb.vmath('ADD', co, nb.vmath('SCALE', nb.noise(co, scale=2.2, detail=4, out='Color'), scale=0.16))
    acc = None
    for rot, fq in (((1.0, 0.0, 0.3), 2.6), ((0.5, 0.866, -0.2), 3.3), ((-0.5, 0.866, 0.1), 2.9)):
        d = nb.vmath('DOT_PRODUCT', warp, rot)
        jit = nb.math('MULTIPLY', nb.noise(warp, scale=1.5, detail=2), 0.6)
        b = nb.math('ABSOLUTE', nb.math('SUBTRACT', nb.math('FRACT', nb.math('ADD', nb.math('MULTIPLY', d, fq), jit)), 0.5))
        b = nb.math('GREATER_THAN', b, 0.36)
        acc = b if acc is None else nb.math('MAXIMUM', acc, b)
    patch = nb.ramp(nb.noise(co, scale=5, detail=3), [(0.4, (0, 0, 0)), (0.6, (1, 1, 1))])
    col = nb.mix(nb.math('MULTIPLY', acc, 0.12), color, tuple(min(1, c * 1.3 + 0.05) for c in color))
    col = nb.mix(nb.math('MULTIPLY', patch, 0.25), col, tuple(c * 0.75 for c in color))
    rgh = nb.mix(acc, (0.1,) * 3, (0.22,) * 3)
    return nb.done(nb.bsdf(Base_Color=col, Metallic=1.0, Roughness=rgh, Thin_Film_Thickness=nb.math('ADD', nb.math('MULTIPLY', acc, 120.0), 420.0),
                           Thin_Film_IOR=1.7))


def m_disk(name, inner, outer, strength=6.0, r0=0.6, r1=2.0, alpha=0.95):
    """Accretion disk: hot inner edge -> cool outer, streaky spiral, transparent gaps."""
    nb = NB(name)
    co = nb.coord('Object')
    rad = nb.vmath('LENGTH', co)
    t = nb.n("ShaderNodeMapRange", ins={0: rad, 1: r0, 2: r1, 3: 0.0, 4: 1.0}).outputs[0]
    s = _sep(nb, co)
    ang = nb.math('ARCTAN2', s.outputs[1], s.outputs[0])
    spiral = nb.math('ADD', ang, nb.math('MULTIPLY', t, 6.0))
    sv = nb.n("ShaderNodeCombineXYZ", ins={0: nb.math('MULTIPLY', spiral, 1.5), 1: nb.math('MULTIPLY', t, 14.0), 2: 0.0})
    streak = nb.noise(sv, scale=1.2, detail=6, rough=0.6)
    col = nb.ramp(t, [(0.0, (1, 1, 1)), (0.12, inner), (0.7, outer), (1.0, tuple(c * 0.3 for c in outer))])
    fade = nb.ramp(t, [(0.0, (1, 1, 1)), (0.6, (0.8, 0.8, 0.8)), (1.0, (0, 0, 0))])
    fac = nb.math('MULTIPLY', nb.math('MULTIPLY', fade, nb.math('ADD', nb.math('MULTIPLY', streak, 1.3), -0.05)), alpha, clamp=True)
    em = nb.emit(col, nb.math('MULTIPLY', nb.math('ADD', streak, 0.4), strength))
    return nb.done(nb.mixs(fac, nb.n("ShaderNodeBsdfTransparent"), em))


def m_rim_glow(name, color, strength=4.0, power=2.5, opacity=1.0):
    """Transparent shell with a glowing fresnel limb (auras, fields)."""
    nb = NB(name)
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.5})
    fac = nb.math('MULTIPLY', nb.math('POWER', lw.outputs['Facing'], power), opacity, clamp=True)
    return nb.done(nb.mixs(fac, nb.n("ShaderNodeBsdfTransparent"), nb.emit(color, strength)))


def m_edge_glow(name, body, glow, strength=6.0, power=3.0, rough=0.15, metal=0.3):
    """Dark glossy body whose silhouette edges glow (obsidian / graviton shards)."""
    nb = NB(name)
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.4})
    f = nb.math('POWER', lw.outputs['Facing'], power)
    co = nb.coord('Object')
    n = nb.noise(co, scale=6, detail=6)
    return nb.done(nb.bsdf(Base_Color=body, Roughness=rough, Metallic=metal, Coat_Weight=1.0, Coat_Roughness=0.02,
                           Emission_Color=glow, Emission_Strength=nb.math('MULTIPLY', nb.math('MULTIPLY', f, strength),
                                                                          nb.math('ADD', n, 0.5)),
                           Normal=nb.bump(n, 0.15, 0.02)))


def m_gradient_emit(name, c0, c1, axis=2, lo=-1.0, hi=1.0, strength=5.0):
    nb = NB(name)
    s = _sep(nb, nb.coord('Object'))
    t = nb.n("ShaderNodeMapRange", ins={0: s.outputs[axis], 1: lo, 2: hi, 3: 0.0, 4: 1.0}).outputs[0]
    return nb.done(nb.emit(nb.ramp(t, [(0.0, c0), (1.0, c1)]), strength))


def m_label(name, base, band, stripes=3, rough=0.4, metal=0.2, axis=2, scale=1.0):
    """Painted can/cylinder body with horizontal colour bands along an axis."""
    nb = NB(name)
    co = nb.coord('Object')
    s = _sep(nb, co)
    w = nb.math('SINE', nb.math('MULTIPLY', s.outputs[axis], stripes * 3.14159 * scale))
    m = nb.math('GREATER_THAN', w, 0.35)
    col = nb.mix(m, base, band)
    n1 = nb.noise(co, scale=12, detail=8)
    col = nb.mix(nb.math('MULTIPLY', nb.math('SUBTRACT', 1, nb.ao(0.25)), 0.6), col, (0.02, 0.02, 0.025))
    w2 = nb.math('MULTIPLY', nb.edge_mask(0.02, 6), nb.noise(co, scale=14), clamp=True)
    col = nb.mix(w2, col, (0.7, 0.7, 0.72))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=nb.math('ADD', nb.math('MULTIPLY', w2, 0.8), metal, clamp=True),
                           Roughness=nb.math('ADD', nb.math('MULTIPLY', n1, 0.15), rough), Coat_Weight=0.3))


def m_rusty_steel(name, steel=(0.36, 0.3, 0.26), rust=(0.32, 0.1, 0.03), amount=0.45, rough=0.38):
    """Dark warm iron: brushed steel with patchy rust that gathers in cavities and edges."""
    nb = NB(name)
    co = nb.coord('Object')
    n = nb.noise(co, scale=3.2, detail=10, rough=0.65)
    cav = nb.math('SUBTRACT', 1, nb.ao(0.25))
    m = nb.math('ADD', n, nb.math('MULTIPLY', nb.math('ADD', cav, nb.edge_mask(0.03, 5)), 0.35))
    rm = nb.ramp(m, [(1.0 - amount - 0.05, (0, 0, 0)), (1.0 - amount + 0.1, (1, 1, 1))])
    fine = nb.noise(co, scale=45, detail=6)
    streak = nb.noise(nb.vmath('MULTIPLY', co, (2.0, 60.0, 60.0)), scale=3.0, detail=4)
    st = nb.mix(nb.math('MULTIPLY', streak, 0.4), steel, tuple(c * 0.65 for c in steel))
    rc = nb.mix(fine, rust, tuple(min(1, c * 1.8) for c in rust))
    col = nb.mix(rm, st, rc)
    return nb.done(nb.bsdf(Base_Color=col, Metallic=nb.math('SUBTRACT', 1, rm),
                           Roughness=nb.mix(rm, (rough,) * 3, (0.85,) * 3),
                           Normal=nb.bump(nb.math('ADD', nb.math('MULTIPLY', rm, fine), nb.math('MULTIPLY', streak, 0.2)), 0.35, 0.02)))


def m_heat_tint(name, base=(0.72, 0.78, 0.86), axis=0, lo=-1.0, hi=1.0, t0=180.0, t1=520.0, rough=0.24):
    """Titanium with anodized / heat-tint bands: thin-film thickness ramps along an object axis."""
    nb = NB(name)
    co = nb.coord('Object')
    s_ = _sep(nb, nb.vmath('ADD', co, nb.vmath('SCALE', nb.noise(co, scale=2.0, detail=3, out='Color'), scale=0.12)))
    u = nb.n("ShaderNodeMapRange", ins={0: s_.outputs[axis], 1: lo, 2: hi, 3: 0.0, 4: 1.0}).outputs[0]
    t = nb.n("ShaderNodeMapRange", ins={0: u, 1: 0.0, 2: 1.0, 3: t0, 4: t1}).outputs[0]
    streak = nb.noise(nb.vmath('MULTIPLY', co, (2.0, 60.0, 60.0)), scale=3.0, detail=4)
    tint = nb.ramp(u, [(0.0, base), (0.3, (0.8, 0.66, 0.4)), (0.55, (0.5, 0.32, 0.8)), (0.8, (0.25, 0.45, 0.95)),
                       (1.0, (0.45, 0.65, 0.95))])
    col = nb.mix(nb.math('MULTIPLY', streak, 0.25), tint, (0.3, 0.32, 0.4))
    return nb.done(nb.bsdf(Base_Color=col, Metallic=1.0, Roughness=nb.math('ADD', nb.math('MULTIPLY', streak, 0.1), rough),
                           Thin_Film_Thickness=t, Thin_Film_IOR=2.1, Normal=nb.bump(streak, 0.08, 0.01)))


def m_cracked_screen(name, glow=(0.15, 0.85, 1.0), strength=4.0, scale=3.0):
    """Shattered glowing display: bright emissive panes split by dark fracture lines."""
    nb = NB(name)
    co = nb.coord('Object')
    edge = nb.voronoi(co, scale=scale, feature='DISTANCE_TO_EDGE')
    crack = nb.ramp(edge, [(0.015, (1, 1, 1)), (0.04, (0, 0, 0))])
    flick = nb.ramp(nb.voronoi(co, scale=scale, feature='F1', out='Color'), [(0.0, (0.35, 0.35, 0.35)), (1.0, (1, 1, 1))])
    lines = nb.math('GREATER_THAN', nb.math('FRACT', nb.math('MULTIPLY', _sep(nb, co).outputs[1], 40.0)), 0.55)
    e = nb.math('MULTIPLY', nb.math('MULTIPLY', nb.math('SUBTRACT', 1, crack), flick),
                nb.math('ADD', nb.math('MULTIPLY', lines, 0.35), 0.65))
    return nb.done(nb.bsdf(Base_Color=(0.01, 0.015, 0.02), Roughness=0.08, Coat_Weight=1.0, Emission_Color=glow,
                           Emission_Strength=nb.math('MULTIPLY', e, strength)))


def m_gel(name, color=(0.15, 0.85, 0.25), glow=(0.35, 1.0, 0.3), emit=1.5):
    """Translucent gel: transmission + subsurface with a glowing core."""
    nb = NB(name)
    lw = nb.n("ShaderNodeLayerWeight", ins={'Blend': 0.45})
    core = nb.math('POWER', nb.math('SUBTRACT', 1.0, lw.outputs['Facing'], clamp=True), 1.6)
    co = nb.coord('Object')
    return nb.done(nb.bsdf(Base_Color=color, Roughness=0.08, Transmission_Weight=0.2, IOR=1.36,
                           Subsurface_Weight=0.6, Subsurface_Radius=(0.1, 1.0, 0.15), Subsurface_Scale=0.15,
                           Coat_Weight=1.0, Coat_Roughness=0.03, Emission_Color=glow,
                           Emission_Strength=nb.math('MULTIPLY', core, emit),
                           Normal=nb.bump(nb.noise(co, scale=8, detail=3), 0.08, 0.02)))
