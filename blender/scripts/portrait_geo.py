"""
Portrait geometry kit — parametric surface "forms" and armour-plate patches.

A Form maps (u, v) angles to a surface point (ellipsoid with a per-character deform, or a
frustum). `patch()` cuts a clean region out of a form (curved borders allowed, because the
v-range may be a function of u), lifts it off the surface along the normal and solidifies it,
so plates stack in layers with real seams and bevelled edges.
"""
import math

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

D2R = math.pi / 180.0


class Form:
    """Parametric surface. kind='ellipsoid': u=azimuth (0 = front/-Y, +u toward +X), v=elevation.
    kind='frustum': u=azimuth, v in degrees 0..90 maps to height 0..1."""

    def __init__(self, center, radii, deform=None, kind='ellipsoid', rot=(0.0, 0.0, 0.0), top_radii=None,
                 height=0.0, exp=(1.0, 1.0)):
        self.center = Vector(center)
        self.radii = radii
        self.deform = deform
        self.kind = kind
        self.rot = Euler([r * D2R for r in rot]).to_matrix()
        self.top_radii = top_radii or radii
        self.height = height
        self.exp = exp  # superellipsoid exponents (horizontal, vertical); < 1 = boxier

    def local(self, u, v):
        """u, v in radians -> local point."""
        if self.kind == 'frustum':
            t = v / (math.pi * 0.5)
            rx = self.radii[0] + (self.top_radii[0] - self.radii[0]) * t
            ry = self.radii[1] + (self.top_radii[1] - self.radii[1]) * t
            p = Vector((math.sin(u) * rx, -math.cos(u) * ry, t * self.height))
        else:
            eh, ev = self.exp
            cv = _spow(math.cos(v), ev)
            p = Vector((_spow(math.sin(u), eh) * cv * self.radii[0], -_spow(math.cos(u), eh) * cv * self.radii[1],
                        _spow(math.sin(v), ev) * self.radii[2]))
        if self.deform:
            p = self.deform(u, v, p)
        return p

    def frame(self, u, v, lift=0.0):
        """World position, outward normal and u-tangent at (u, v) in degrees."""
        ur, vr = u * D2R, v * D2R
        e = 0.002
        p = self.local(ur, vr)
        du = self.local(ur + e, vr) - self.local(ur - e, vr)
        dv = self.local(ur, vr + e) - self.local(ur, vr - e)
        n = du.cross(dv)
        if n.length < 1e-9:  # pole
            n = p.copy()
        n.normalize()
        if du.length < 1e-9:
            du = Vector((1, 0, 0))
        du.normalize()
        p = p + n * lift
        return self.center + self.rot @ p, self.rot @ n, self.rot @ du

    def point(self, u, v, lift=0.0):
        return self.frame(u, v, lift)[0]


def _spow(w, e):
    return math.copysign(abs(w) ** e, w) if e != 1.0 else w


def _val(x, u):
    return x(u) if callable(x) else x


def _link(name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat is not None:
        me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    return ob


def _finish(ob, thick=0.0, bevel=0.0, segs=2, angle=35.0, subsurf=0):
    if thick:
        s = ob.modifiers.new('Solid', 'SOLIDIFY')
        s.thickness = thick
        s.offset = -1.0
        s.use_even_offset = True
    if bevel:
        b = ob.modifiers.new('Bevel', 'BEVEL')
        b.width = bevel
        b.segments = segs
        b.limit_method = 'ANGLE'
        b.angle_limit = angle * D2R
        b.harden_normals = True
    if subsurf:
        ss = ob.modifiers.new('Sub', 'SUBSURF')
        ss.levels = subsurf
        ss.render_levels = subsurf
    return ob


def patch(name, form, u0, u1, v_lo, v_hi, mat, lift=0.0, thick=0.006, bevel=0.0012, step=2.5,
          smooth=True, segs=2, flip=False):
    """Plate cut from a form. u0/u1 in degrees, v_lo/v_hi degrees or callables of u (degrees)."""
    nu = max(2, int(abs(u1 - u0) / step))
    vs = [_val(v_hi, u0) - _val(v_lo, u0), _val(v_hi, u1) - _val(v_lo, u1),
          _val(v_hi, (u0 + u1) * 0.5) - _val(v_lo, (u0 + u1) * 0.5)]
    nv = max(2, int(max(abs(x) for x in vs) / step))
    bm = bmesh.new()
    grid = []
    for i in range(nu + 1):
        u = u0 + (u1 - u0) * i / nu
        lo, hi = _val(v_lo, u), _val(v_hi, u)
        col = []
        for j in range(nv + 1):
            v = lo + (hi - lo) * j / nv
            col.append(bm.verts.new(form.point(u, v, lift)))
        grid.append(col)
    for i in range(nu):
        for j in range(nv):
            q = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
            if flip:
                q.reverse()
            try:
                bm.faces.new(q)
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    degenerate = [f for f in bm.faces if f.calc_area() < 1e-12]
    if degenerate:
        bmesh.ops.delete(bm, geom=degenerate, context='FACES')
    ob = _link(name, bm, mat, smooth)
    return _finish(ob, thick, bevel, segs)


def strip(name, form, pts, width, mat, lift=0.0, thick=0.003, bevel=0.0008, samples=4):
    """Thin trim strip following a poly-line of (u, v) degrees on a form (piping, gold trim, lines)."""
    bm = bmesh.new()
    dense = []
    for a, b in zip(pts[:-1], pts[1:]):
        for k in range(samples):
            t = k / samples
            dense.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    dense.append(pts[-1])
    rows = []
    for idx, (u, v) in enumerate(dense):
        p, n, _ = form.frame(u, v, lift)
        nxt = dense[min(idx + 1, len(dense) - 1)]
        prv = dense[max(idx - 1, 0)]
        tdir = form.point(*nxt, lift) - form.point(*prv, lift)
        if tdir.length < 1e-9:
            tdir = Vector((1, 0, 0))
        side = n.cross(tdir).normalized() * (width * 0.5)
        rows.append((bm.verts.new(p - side), bm.verts.new(p + side)))
    for (a0, a1), (b0, b1) in zip(rows[:-1], rows[1:]):
        try:
            bm.faces.new((a0, b0, b1, a1))
        except ValueError:
            pass
    ob = _link(name, bm, mat, True)
    return _finish(ob, thick, bevel, 2, 40.0)


# ----------------------------------------------------------------------------- placed primitives

def basis(normal, tangent=None):
    z = Vector(normal).normalized()
    t = Vector(tangent) if tangent is not None else Vector((1, 0, 0))
    if abs(t.dot(z)) > 0.98:
        t = Vector((0, 0, 1)) if abs(z.z) < 0.9 else Vector((1, 0, 0))
    x = (t - z * t.dot(z)).normalized()
    y = z.cross(x)
    return Matrix((x, y, z)).transposed()


def _place(ob, loc, rot):
    if isinstance(rot, Matrix):
        m = rot.to_4x4()
    else:
        m = Euler([r * D2R for r in rot]).to_matrix().to_4x4()
    ob.matrix_world = Matrix.Translation(Vector(loc)) @ m
    return ob


def box(name, loc, size, mat, rot=(0, 0, 0), bevel=0.0015, segs=2, taper=None):
    """Box with dims `size`; taper=(sx, sy) scales the +Z face for wedge shapes."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        if taper and v.co.z > 0:
            v.co.x *= taper[0]
            v.co.y *= taper[1]
    ob = _link(name, bm, mat, True)
    _place(ob, loc, rot)
    return _finish(ob, 0, bevel, segs, 30.0)


def cyl(name, loc, radius, depth, mat, rot=(0, 0, 0), verts=32, bevel=0.0012, r2=None, segs=2):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=radius,
                          radius2=radius if r2 is None else r2, depth=depth)
    ob = _link(name, bm, mat, True)
    _place(ob, loc, rot)
    return _finish(ob, 0, bevel, segs, 30.0)


def ring(name, loc, r_out, width, depth, mat, rot=(0, 0, 0), verts=96, bevel=0.0012):
    """Flat annulus/ring with rectangular profile (gimbal rings, collars, lens bezels)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=verts, radius1=r_out, radius2=r_out,
                          depth=depth)
    ob = _link(name, bm, mat, True)
    _place(ob, loc, rot)
    s = ob.modifiers.new('Solid', 'SOLIDIFY')
    s.thickness = width
    s.offset = -1.0
    s.use_even_offset = True
    return _finish(ob, 0, bevel, 2, 30.0)


def sphere(name, loc, radius, mat, scale=(1, 1, 1), rot=(0, 0, 0), seg=32):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=radius)
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    ob = _link(name, bm, mat, True)
    return _place(ob, loc, rot)


def ico(name, loc, radius, mat, scale=(1, 1, 1), rot=(0, 0, 0), sub=1, smooth=False, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=radius)
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    ob = _link(name, bm, mat, smooth)
    _place(ob, loc, rot)
    return _finish(ob, 0, bevel, 2, 20.0) if bevel else ob


def torus(name, loc, major, minor, mat, rot=(0, 0, 0), maj_seg=96, min_seg=16):
    bm = bmesh.new()
    verts = []
    for i in range(maj_seg):
        a = 2 * math.pi * i / maj_seg
        ring_v = []
        for j in range(min_seg):
            b = 2 * math.pi * j / min_seg
            r = major + minor * math.cos(b)
            ring_v.append(bm.verts.new((r * math.cos(a), r * math.sin(a), minor * math.sin(b))))
        verts.append(ring_v)
    for i in range(maj_seg):
        for j in range(min_seg):
            a, b = verts[i], verts[(i + 1) % maj_seg]
            bm.faces.new((a[j], b[j], b[(j + 1) % min_seg], a[(j + 1) % min_seg]))
    ob = _link(name, bm, mat, True)
    return _place(ob, loc, rot)


def on(form, u, v, lift=0.0):
    """(location, rotation-matrix) to sit an object on a form surface, Z along the normal."""
    p, n, t = form.frame(u, v, lift)
    return p, basis(n, t)


def rivets(name, form, uvs, mat, lift=0.0, radius=0.0035, height=0.003):
    """Dome-head bolts on a surface — one shared mesh, many objects."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=radius)
    for v in bm.verts:
        v.co.z *= height / radius
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    for k, (u, v) in enumerate(uvs):
        ob = bpy.data.objects.new(f'{name}{k}', me)
        bpy.context.scene.collection.objects.link(ob)
        p, rot = on(form, u, v, lift)
        _place(ob, p, rot)


def tube(name, pts, radius, mat, res=10, caps=True, taper=None, ribbed_uv=False):
    """Bezier tube through world points (hoses, cables, antennae)."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.resolution_u = res
    cu.use_fill_caps = caps
    if ribbed_uv and hasattr(cu, 'use_uv_as_generated'):
        cu.use_uv_as_generated = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = Vector(p)
        bp.handle_left_type = 'AUTO'
        bp.handle_right_type = 'AUTO'
    if taper:
        for bp, r in zip(sp.bezier_points, taper):
            bp.radius = r
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    cu.materials.append(mat)
    return ob


def text(name, body, loc, rot, size, mat, extrude=0.0008, align='CENTER'):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.extrude = extrude
    cu.align_x = align
    cu.align_y = 'CENTER'
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    cu.materials.append(mat)
    return _place(ob, loc, rot)


def mirror_u(u0, u1):
    """Return the mirrored u-range (character's other side)."""
    return -u1, -u0
