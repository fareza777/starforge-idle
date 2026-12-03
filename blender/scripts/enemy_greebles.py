"""
Greeble library for enemy sprites: turrets, engines with exhaust plumes, vents, pipes,
antennae, sensor domes, hangar mouths, radiator fins, girder trusses and raycast-placed
armour-plate / greeble fields. Everything takes a Kit and a palette dict from palette().
"""
import math

from mathutils import Euler, Quaternion, Vector

from enemy_kit import (
    mat_glass,
    mat_glow,
    mat_metal,
    mat_paint,
    mat_plume,
)


def palette(hull, accent, dark="#1b1d24", glow="#ff5a3c", glass=None, plume=None, nav="#ff2a2a",
            hull2=None, metal="#5c6170", panel=1.0, wear=1.0):
    """Material set for one ship. Colours are sRGB hex."""
    return {
        "hull": mat_paint("Hull", hull, panel=panel, wear=wear),
        "hull2": mat_paint("Hull2", hull2 or hull, panel=panel * 1.3, wear=wear),
        "accent": mat_paint("Accent", accent, panel=panel * 1.2, wear=wear * 1.2, metallic=0.25),
        "dark": mat_paint("Dark", dark, panel=panel * 1.6, wear=0.6, metallic=0.55, rough=0.5),
        "metal": mat_metal("Metal", metal),
        "glow": mat_glow("Glow", glow, 3.2),
        "glow_soft": mat_glow("GlowSoft", glow, 1.4),
        "glass": mat_glass("Glass", glass or glow, 1.1),
        "plume": mat_plume("Plume", plume or glow, 3.0),
        "nav": mat_glow("Nav", nav, 4.0),
    }


def _orient(ob, normal, yaw=0.0):
    q = Vector(normal).to_track_quat("Z", "Y") if normal is not None else Quaternion()
    qy = Euler((0, 0, math.radians(yaw))).to_quaternion()
    ob.rotation_euler = (q @ qy).to_euler()
    return ob


def _rotxy(x, y, yaw):
    a = math.radians(yaw)
    return x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)


def _z(k, x, y, z):
    if z is not None:
        return z
    s = k.surface(x, y)
    return s[0] if s else 0.0


# ------------------------------------------------------------------ weapons / engines

def turret(k, P, x, y, z=None, r=0.25, barrels=2, blen=0.7, yaw=0.0, mat=None, heavy=False):
    """Barbette + angular gun house + barrels. yaw 0 = barrels toward -Y (forward)."""
    z = _z(k, x, y, z)
    m = mat or P["hull2"]
    k.cyl(r * 1.15, 0.12, (x, y, z + 0.03), mat=P["dark"], seg=24, surf=False)
    k.cyl(r * 1.02, 0.05, (x, y, z + 0.1), mat=P["metal"], seg=24, surf=False)
    hx = [(-r * 0.85, r * 0.9), (-r * 0.95, -r * 0.2), (-r * 0.6, -r * 0.95), (r * 0.6, -r * 0.95),
          (r * 0.95, -r * 0.2), (r * 0.85, r * 0.9)]
    pts = [_rotxy(px, py, yaw) for px, py in hx]
    k.prism([(x + px, y + py) for px, py in pts], r * 0.55, (0, 0, z + 0.12 + r * 0.27), mat=m,
            bevel=r * 0.08, top_scale=0.78, surf=False)
    bz = z + 0.16 + r * 0.25
    gap = r * (0.9 if heavy else 0.7) / max(1, barrels - 1) if barrels > 1 else 0
    for i in range(barrels):
        off = (i - (barrels - 1) / 2) * gap
        sx_, sy_ = _rotxy(off, -r * 0.5, yaw)
        mx, my = _rotxy(off, -r * 0.7 - blen, yaw)
        k.beam((x + sx_, y + sy_, bz), (x + mx, y + my, bz), r * (0.16 if heavy else 0.12), P["dark"], 12)
        cx_, cy_ = _rotxy(off, -r * 0.7 - blen * 0.55, yaw)
        k.beam((x + cx_, y + cy_, bz), (x + (cx_ + mx) / 2, y + (cy_ + my) / 2, bz),
               r * (0.2 if heavy else 0.16), P["metal"], 12)
        k.sphere(r * (0.13 if heavy else 0.1), (x + mx, y + my, bz), P["glow"], seg=10, surf=False)
    k.cyl(r * 0.2, 0.05, (x + _rotxy(0, r * 0.35, yaw)[0], y + _rotxy(0, r * 0.35, yaw)[1], z + 0.12 + r * 0.55),
          mat=P["glass"], seg=12, surf=False)


def engine(k, P, x, y, z, r, length=None, plume=None, mat=None):
    """Nozzle bell facing +Y with collar rings and a fading exhaust plume behind it."""
    length = length or r * 1.6
    plume = r * 1.8 if plume is None else plume
    m = mat or P["dark"]
    k.cyl_y(r * 0.82, length, (x, y + length / 2, z), m, 24, 0.012, r2=r)
    k.cyl_y(r * 1.08, length * 0.18, (x, y + length * 0.25, z), P["metal"], 24, 0.01)
    k.cyl_y(r * 1.04, length * 0.12, (x, y + length * 0.95, z), P["accent"], 24, 0.008)
    k.cyl_y(r * 0.78, 0.04, (x, y + length + 0.01, z), P["glow"], 24, 0.0)
    if plume > 0:
        ob = k.cyl_y(r * 0.8, plume, (x, y + length + plume / 2, z), P["plume"], 20, 0.0, r2=r * 0.1)
        ob["nofit"] = True


def missile_rack(k, P, x, y, z, nx, ny, cell=0.13, yaw=0.0):
    """Grid of missile cells: dark tubes with glowing warhead caps."""
    k.box((nx * cell + 0.06, ny * cell + 0.06, 0.08), (x, y, z), (0, 0, yaw), P["dark"], 0.015)
    for i in range(nx):
        for j in range(ny):
            px, py = _rotxy((i - (nx - 1) / 2) * cell, (j - (ny - 1) / 2) * cell, yaw)
            k.cyl(cell * 0.36, 0.06, (x + px, y + py, z + 0.05), mat=P["glow_soft"] if (i + j) % 2 else P["metal"],
                  seg=10, bevel=0, surf=False)


# ------------------------------------------------------------------ surface detail

def vents(k, P, x, y, z=None, w=0.4, l=0.3, n=5, yaw=0.0, glow=False):
    z = _z(k, x, y, z)
    k.box((w, l, 0.05), (x, y, z + 0.01), (0, 0, yaw), P["dark"], 0.01, surf=False)
    for i in range(n):
        px, py = _rotxy(0, (i - (n - 1) / 2) * l / n, yaw)
        k.box((w * 0.9, l / n * 0.45, 0.05), (x + px, y + py, z + 0.035), (0, 0, yaw),
              P["glow_soft"] if glow else P["metal"], 0.0, surf=False)


def pipes(k, P, pts, r=0.035, mat=None):
    m = mat or P["metal"]
    for a, b in zip(pts, pts[1:]):
        k.beam(a, b, r, m)
    for p in pts:
        k.sphere(r * 1.5, p, m, seg=10, surf=False)


def antenna(k, P, x, y, z=None, h=0.6, lean=(0, 0)):
    z = _z(k, x, y, z)
    top = (x + lean[0], y + lean[1], z + h)
    k.cyl(0.05, 0.06, (x, y, z + 0.03), mat=P["metal"], seg=10, surf=False)
    k.beam((x, y, z), top, 0.014, P["metal"])
    k.sphere(0.035, top, P["nav"], seg=8, surf=False)


def dome(k, P, x, y, z=None, r=0.2, mat=None):
    z = _z(k, x, y, z)
    k.cyl(r * 1.25, 0.08, (x, y, z + 0.03), mat=P["metal"], seg=24, surf=False)
    k.sphere(r, (x, y, z + 0.06), mat or P["glass"], scale=(1, 1, 0.7), seg=24, surf=False)


def lights(k, P, pts, r=0.04, mat=None):
    for p in pts:
        k.sphere(r, p, mat or P["nav"], seg=8, surf=False)


def conduit(k, P, p0, p1, w=0.05, mat=None):
    """Glowing power line laid on the hull between two 3D points."""
    k.bar(p0, p1, w, 0.03, mat or P["glow"], 0.0, surf=False)


def hangar(k, P, x, y, z, w, l, yaw=0.0):
    """Recessed launch bay: framed dark mouth with a lit back wall and guide lights."""
    k.box((w + 0.12, l + 0.12, 0.1), (x, y, z), (0, 0, yaw), P["accent"], 0.015, surf=False)
    k.box((w, l, 0.1), (x, y, z + 0.02), (0, 0, yaw), P["dark"], 0.005, surf=False)
    bx, by = _rotxy(0, l * 0.42, yaw)
    k.box((w * 0.85, 0.04, 0.03), (x + bx, y + by, z + 0.08), (0, 0, yaw), P["glow"], 0, surf=False)
    for i in range(4):
        for sx in (-1, 1):
            px, py = _rotxy(sx * w * 0.4, -l * 0.4 + i * l * 0.22, yaw)
            k.sphere(0.022, (x + px, y + py, z + 0.08), P["glow"], seg=6, surf=False)


def radiator(k, P, x, y0, y1, z, n, h=0.5, w=0.035, side=1, mat=None, hot=None):
    """Row of thin radiator fins standing out along +-X; hot = emissive edge material."""
    for i in range(n):
        y = y0 + (y1 - y0) * i / max(1, n - 1)
        k.box((h, w, 0.08), (x + side * h / 2, y, z), (0, 0, 0), mat or P["metal"], 0.005, surf=False)
        if hot:
            k.box((h * 0.5, w * 1.05, 0.085), (x + side * h * 0.72, y, z + 0.004), (0, 0, 0), hot, 0, surf=False)


def girder(k, P, p0, p1, w=0.18, h=0.06, n=6, mat=None):
    """Open lattice truss (exposed structure) between two points in XY at p0's Z."""
    m = mat or P["metal"]
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0)
    side = Vector((-d.y, d.x, 0)).normalized() * (w / 2)
    a0, a1, b0, b1 = p0 + side, p1 + side, p0 - side, p1 - side
    k.bar(a0, a1, 0.035, h, m)
    k.bar(b0, b1, 0.035, h, m)
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        pa = a0.lerp(a1, t0) if i % 2 == 0 else b0.lerp(b1, t0)
        pb = b0.lerp(b1, t1) if i % 2 == 0 else a0.lerp(a1, t1)
        k.bar(pa, pb, 0.025, h * 0.8, m, 0.0)


def plate_field(k, P, x0, x1, y0, y1, nx, ny, mats, thick=0.04, gap=0.035, mirror=True, skip=0.15,
                taper=0.9, mask=None, yaw_jitter=0.0):
    """Raised armour plates conforming to the hull top (raycast), with seams between them."""
    cw, ch = (x1 - x0) / nx, (y1 - y0) / ny
    for i in range(nx):
        for j in range(ny):
            if k.rng.random() < skip:
                continue
            cx, cy = x0 + (i + 0.5) * cw, y0 + (j + 0.5) * ch
            if mask and not mask(cx, cy):
                continue
            s = k.surface(cx, cy)
            if s is None:
                continue
            m = mats[k.rng.randrange(len(mats))]
            hgt = thick * k.rng.uniform(0.8, 1.6)
            for sx in ((1, -1) if mirror else (1,)):
                ob = k.box((cw - gap, ch - gap, hgt), (cx * sx, cy, s[0] + hgt * 0.3), mat=m, bevel=0.008,
                           taper=(taper, taper), surf=True)
                nrm = Vector((s[1].x * sx, s[1].y, s[1].z))
                _orient(ob, nrm, k.rng.uniform(-yaw_jitter, yaw_jitter))


def greeble_field(k, P, x0, x1, y0, y1, count, mirror=True, size=(0.06, 0.18), mask=None):
    """Scatter small tech parts (boxes, tanks, vents, caps) on the hull top."""
    for _ in range(count):
        x, y = k.rng.uniform(x0, x1), k.rng.uniform(y0, y1)
        if mask and not mask(x, y):
            continue
        s = k.surface(x, y)
        if s is None:
            continue
        kind = k.rng.random()
        sz = k.rng.uniform(*size)
        for sx in ((1, -1) if mirror else (1,)):
            loc = (x * sx, y, s[0])
            nrm = Vector((s[1].x * sx, s[1].y, s[1].z))
            if kind < 0.45:
                ob = k.box((sz, sz * k.rng.uniform(0.6, 2.2), sz * 0.45), loc, mat=k.rng.choice(
                    (P["dark"], P["metal"], P["hull2"])), bevel=0.006, surf=False)
            elif kind < 0.7:
                ob = k.cyl(sz * 0.45, sz * 0.4, loc, mat=P["metal"], seg=12, bevel=0.004, surf=False)
            elif kind < 0.88:
                ob = k.box((sz * 1.2, sz * 0.8, sz * 0.18), loc, mat=P["dark"], bevel=0.004, surf=False)
            else:
                ob = k.sphere(sz * 0.18, loc, P["nav"] if k.rng.random() < 0.4 else P["glow_soft"], seg=8,
                              surf=False)
            _orient(ob, nrm, k.rng.choice((0, 90)))


def crystal(k, mat, loc, length, r, rot=(0, 0, 0), seg=6):
    """Elongated bipyramid crystal along local Y (rot in degrees, applied XYZ)."""
    d = Euler([math.radians(a) for a in rot]).to_matrix() @ Vector((0, 1, 0))
    c = Vector(loc)
    k.cyl(r, length * 0.6, c + d * length * 0.3, (rot[0] - 90, rot[1], rot[2]), mat, seg, 0.0, r2=0.0,
          surf=False)
    k.cyl(r, length * 0.4, c - d * length * 0.2, (rot[0] + 90, rot[1], rot[2]), mat, seg, 0.0, r2=0.0,
          surf=False)
