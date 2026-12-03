"""
Shared bust anatomy for the humanoid portraits: undersuit neck, torso base, layered pauldrons,
helmet under-shell + recessed visor, ribbons (scarf/cape tails) and chain links.
Every humanoid is fully sealed: the under-shell closes the whole head, the visor is opaque.
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

import portrait_geo as G

HEAD = Vector((0.0, 0.0, 1.62))


def neck(mat, r=0.058, z0=1.36, z1=1.56):
    G.cyl('Neck', (0, 0.012, (z0 + z1) * 0.5), r, z1 - z0, mat, verts=48, bevel=0)


def _torso_deform(u, v, p):
    """Slope the top from the neck base down to the shoulders (trapezius)."""
    if p.z > 0:
        k = min(1.0, abs(p.x) / 0.2)
        p.z -= 0.085 * k * k * min(1.0, p.z / 0.2)
    return p


def torso(mat, w=0.215, d=0.12, h=0.28, center=(0.0, 0.025, 1.17), deform=None):
    """Undersuit torso (boxy superellipsoid with sloped shoulders). Returns the chest Form for plates."""
    f = G.Form(center, (w, d, h), deform or _torso_deform, exp=(0.75, 0.62))
    G.patch('TorsoSuit', f, -180, 180, -89, 89, mat, thick=0, bevel=0, step=4)
    return f


def shoulder_form(side, center=(0.215, 0.025, 1.365), radii=(0.1, 0.115, 0.085), tilt=22.0, scale=1.0):
    c = (center[0] * side, center[1], center[2])
    r = tuple(x * scale for x in radii)
    return G.Form(c, r, rot=(0.0, -tilt * side, 0.0))


def pauldron(side, mats, layers=3, scale=1.0, lift=0.012, tilt=22.0, center=(0.215, 0.025, 1.365),
             radii=(0.1, 0.115, 0.085), trim=None, step=4.0, smooth=True):
    """Layered lames: the cap on top, lower lames progressively larger and lower (roof-tile overlap).
    mats: list cycled per layer. Returns list of forms (cap first)."""
    forms = []
    v_ranges = [(38, 90), (12, 46), (-14, 20), (-36, -6)][:layers]
    for k, (v0, v1) in enumerate(v_ranges):
        f = shoulder_form(side, center, radii, tilt, scale * (1.0 + 0.07 * k))
        m = mats[k % len(mats)]
        G.patch(f'Pauldron{side}_{k}', f, -150, 150, v0, v1, m, lift=lift, thick=0.007, bevel=0.0016, step=step,
                smooth=smooth)
        if trim is not None:
            G.patch(f'PauldronTrim{side}_{k}', f, -150, 150, v0, v0 + 3.0, trim, lift=lift + 0.002, thick=0.004,
                    bevel=0.0008, step=step, smooth=smooth)
        forms.append(f)
    return forms


def arm(side, suit_mat, armor_mat, trim_mat=None, shoulder=(0.215, 0.025, 1.365), scale=1.0, splay=11.0):
    """Upper arm hanging from under the pauldron down past the frame edge: tapered undersuit sleeve,
    faceted rerebrace armor plate and a trim band, so the bust reads as a body, not floating shoulders."""
    s = scale
    length = 0.46 * s
    top = Vector((shoulder[0] * side * (0.98 + 0.12 * (s - 1.0)), shoulder[1], shoulder[2] - 0.03 * s))
    lean = math.radians(splay)
    axis = Vector((math.sin(lean) * side, 0.0, -math.cos(lean)))  # shoulder -> elbow, splayed outward
    rot = (0.0, -splay * side, 0.0)

    def at(t):
        return top + axis * (length * t)

    G.cyl(f'ArmSleeve{side}', at(0.5), 0.058 * s, length, suit_mat, rot=rot, verts=40, r2=0.074 * s, bevel=0)
    G.cyl(f'ArmPlate{side}', at(0.56), 0.068 * s, 0.2 * s, armor_mat, rot=rot, verts=10, r2=0.078 * s,
          bevel=0.003)
    G.cyl(f'ArmCuff{side}', at(0.78), 0.066 * s, 0.035 * s, armor_mat, rot=rot, verts=10, r2=0.069 * s,
          bevel=0.002)
    if trim_mat is not None:
        G.cyl(f'ArmTrim{side}', at(0.43), 0.08 * s, 0.016 * s, trim_mat, rot=rot, verts=40, bevel=0.001)


def helmet_core(form, under_mat, visor_mat, visor_u, visor_lo, visor_hi, visor_lift=0.003, step=2.0):
    """Closed dark under-shell + recessed opaque visor patch."""
    G.patch('HelmUnder', form, -180, 180, -89.5, 89.5, under_mat, thick=0, bevel=0, step=3.0)
    G.patch('Visor', form, -visor_u, visor_u, visor_lo, visor_hi, visor_mat, lift=visor_lift, thick=0.004,
            bevel=0.001, step=step)


def ribbon(name, pts, width, mat, up=(0.0, 0.0, 1.0), twist=None, thick=0.003, widths=None):
    """Flat cloth ribbon through world points (scarf tails, cape edges). `up` sets the ribbon plane."""
    bm = bmesh.new()
    rows = []
    n = len(pts)
    for i, p in enumerate(pts):
        p = Vector(p)
        a = Vector(pts[max(i - 1, 0)])
        b = Vector(pts[min(i + 1, n - 1)])
        t = (b - a).normalized()
        side = t.cross(Vector(up)).normalized()
        if twist:
            ang = twist[i]
            side = (side * math.cos(ang) + Vector(up).normalized() * math.sin(ang)).normalized()
        wv = (widths[i] if widths else width) * 0.5
        rows.append((bm.verts.new(p - side * wv), bm.verts.new(p + side * wv)))
    for (a0, a1), (b0, b1) in zip(rows[:-1], rows[1:]):
        bm.faces.new((a0, b0, b1, a1))
    ob = G._link(name, bm, mat, True)
    s = ob.modifiers.new('Sub', 'SUBSURF')
    s.levels = s.render_levels = 2
    return G._finish(ob, thick, 0.0)


def chain(name, pts, mat, link_len=0.026, wire=0.0042):
    """Heavy chain along a poly-line of world points (alternating link orientation)."""
    links = []
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = Vector(a), Vector(b)
        steps = max(1, int((b - a).length / (link_len * 0.78)))
        for k in range(steps):
            links.append((a + (b - a) * (k / steps), (b - a).normalized()))
    for i, (p, d) in enumerate(links):
        z = d.cross(Vector((0.0, 0.0, 1.0)) if abs(d.z) < 0.95 else Vector((1.0, 0.0, 0.0))).normalized()
        x = d.cross(z).normalized()
        if i % 2:
            x, z = z, -x
        rot = Matrix((x, d, z)).transposed().to_4x4()
        ob = G.torus(f'{name}{i}', p, link_len * 0.32, wire, mat, maj_seg=20, min_seg=8)
        ob.matrix_world = Matrix.Translation(p) @ rot @ Matrix.Diagonal((1.0, 1.55, 1.0, 1.0))


def _qbez(a, c, b, t):
    return a * (1 - t) ** 2 + c * (2 * t * (1 - t)) + b * (t * t)


def claw_fin(name, loc, rot, length, height, mat, thick=0.006, hook=0.5, base=0.45, bevel=0.0012):
    """Hooked talon fin in the local YZ plane (extruded along X): thick root, curved pointed tip
    sweeping back toward +Y."""
    bm = bmesh.new()
    p0 = Vector((0, 0, 0))
    tip = Vector((0, length, height))
    p1 = Vector((0, length * base, 0))
    up_c = Vector((0, length * (0.15 + 0.1 * hook), height * (0.95 + 0.2 * hook)))
    lo_c = Vector((0, length * (0.95 - 0.1 * hook), height * (0.2 + 0.2 * hook)))
    segs = 14
    prof = [_qbez(p0, up_c, tip, i / segs) for i in range(segs + 1)]
    prof += [_qbez(tip, lo_c, p1, i / segs) for i in range(1, segs + 1)]
    front = [bm.verts.new(p + Vector((-thick * 0.5, 0, 0))) for p in prof]
    back = [bm.verts.new(p + Vector((thick * 0.5, 0, 0))) for p in prof]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    m = len(prof)
    for i in range(m):
        j = (i + 1) % m
        bm.faces.new((front[i], back[i], back[j], front[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = G._link(name, bm, mat, False)
    G._place(ob, loc, rot)
    return G._finish(ob, 0, bevel, 2, 30.0)


def blade(name, loc, rot, length, height, mat, thick=0.006, sweep=0.35, bevel=0.0012, notch=0.0):
    """Straight geometric crest blade: a tall trapezoid fin, leading edge swept back."""
    bm = bmesh.new()
    prof = [Vector((0, 0, 0)), Vector((0, length * sweep, height)), Vector((0, length, height * 0.72)),
            Vector((0, length * (1.0 - notch * 0.2), 0))]
    front = [bm.verts.new(p + Vector((-thick * 0.5, 0, 0))) for p in prof]
    back = [bm.verts.new(p + Vector((thick * 0.5, 0, 0))) for p in prof]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((front[i], back[i], back[j], front[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = G._link(name, bm, mat, False)
    G._place(ob, loc, rot)
    return G._finish(ob, 0, bevel, 2, 30.0)
