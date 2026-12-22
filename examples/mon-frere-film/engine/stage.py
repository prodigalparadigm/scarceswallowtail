"""Rooms, weather and leaves: the parts every plate shares."""
import numpy as np, math
from numba import njit, prange
from scene import *
from engrave import *
from engrave import noise
import people as pp
W0, H0 = 1920, 820
SCALE = [1.]


def palette(s):
    pp.mats(s)
    M = s.mat
    M('wall', '#f0d9ab', .97, sp=1.25, cross=.7, wash=.5); M('wallshade', '#cfae78', .74, sp=1.1, wash=.6); M('trim', '#f7e8c8', 1., sp=1.1, cross=.6, wash=.5)
    M('floor', '#c99d63', .80, sp=1.15, cross=.8, wash=.55); M('wood', '#96663a', .55, sp=.95, wash=.7); M('darkwood', '#6b4527', .40, sp=.9, wash=.75)
    M('paper', '#fff6e2', 1.05, sp=1.3, cross=.5, wash=.7); M('china', '#fbf1dc', 1., sp=.8, cross=.7, wash=.7); M('brass', '#b9802f', .6, sp=.7, wash=.8); M('iron', '#4b4138', .34, sp=.75, wash=.75)
    M('bookr', '#a05330', .5, sp=.8, wash=.8); M('bookb', '#4c6884', .45, sp=.8, wash=.8); M('bookg', '#7d7a4a', .5, sp=.8, wash=.8)
    M('leaf', '#8b8a4c', .62, sp=1.1, kind=1, wash=.6, edge=.0); M('leafdk', '#6d6b3c', .46, sp=1.1, kind=1, wash=.7, edge=.0); M('leaffar', '#a9a26c', .74, sp=.95, kind=1, wash=.5, edge=0)
    M('autumn', '#bd7f4b', .70, sp=1.1, kind=1, wash=.5, edge=0); M('autumn2', '#cdb478', .80, sp=1.1, kind=1, wash=.5, edge=0)
    M('stone', '#c9b48d', .75, bump=.16, sp=1.0, wash=.55); M('turf', '#c3b062', .64, sp=1.0, kind=3, wash=.6, edge=.6); M('road', '#ead0a0', .95, sp=1.4, cross=.6, wash=.5); M('roof', '#8f7a63', .5, sp=.95, wash=.65); M('siding', '#f2e2c0', .93, sp=1.2, cross=.7, wash=.5)
    M('rubber', '#2b2219', .3, kind=2, wash=1., edge=1.3); M('dark', '#40352a', .16, sp=.9, wash=.8); M('lit', '#f6bf4d', 1., sp=2, cross=0, kind=2, emit=1., wash=.95); M('litsoft', '#fbe3a4', 1., sp=2, cross=0, kind=2, emit=1., wash=.7)
    M('glass', '#45423f', .3, sp=.8, cross=1, wash=.9); M('sky', '#f3c879', 1, sp=1.35, cross=0, wash=0, edge=0); M('night', '#3c4a5c', 1, sp=.95, cross=1, wash=.55, edge=0)
    M('grass', '#cfb469', .66, sp=1.35, cross=.5, wash=.6, edge=.7); M('field', '#e2bf6e', .62, sp=1.25, cross=.4, wash=.6, edge=.7); M('field2', '#bfae68', .60, sp=1.1, cross=.5, wash=.6, edge=.7)
    M('farhill', '#9aa2a0', .68, sp=1.15, cross=.3, wash=.5, edge=.8); M('river', '#7f9db4', .72, sp=1.5, cross=.2, wash=.7, edge=.9); M('cushion', '#8d5a3a', .5, sp=.9, wash=.75); M('cross', '#a63e1b', .5, sp=.9, wash=.95)


def wall(s, m, plane, at, u0, u1, y0, y1, holes=(), th=.09, trim='trim', bars=(3, 4), sill=True, door=False):
    """plane 'z' faces the viewer, 'x' runs away from them. holes: (u0,u1,y0,y1[,cols,rows])"""
    def bx(mm, a, b, c, d, t=th, o=0., r=0., axis=(0, 1, 0)):
        if b - a < 1e-4 or d - c < 1e-4: return
        C, HH = ((a+b)/2, (c+d)/2, at+o), ((b-a)/2, (d-c)/2, t)
        if plane == 'x': C, HH = (C[2], C[1], C[0]), (HH[2], HH[1], HH[0])
        s.box(mm, C, HH, r, axis=axis)
    s.group(.0002); us = sorted({u0, u1, *[h[0] for h in holes], *[h[1] for h in holes]})
    for a, b in zip(us, us[1:]):        # windows may stand one above another
        y = y0
        for h in sorted((h for h in holes if h[0] < (a+b)/2 < h[1]), key=lambda h: h[2]): bx(m, a, b, y, h[2]); y = h[3]
        bx(m, a, b, y, y1)
    s.end()
    for h in holes:
        a, b, c, d = h[:4]; f = .05
        s.group(.0002)
        for q in ((a-f, a+.02, c-f, d+f), (b-.02, b+f, c-f, d+f), (a-f, b+f, d-.02, d+f)) + (() if c <= y0 + .01 else ((a-f, b+f, c-f, c+.02),)): bx(trim, *q, t=th+.025)
        s.end()
        if len(h) > 4:
            nc, nr = h[4], h[5]; s.group(.0002)
            for k in range(1, nc): x = a + (b-a)*k/nc; bx(trim, x-.014, x+.014, c, d, t=.02)
            for k in range(1, nr): y = c + (d-c)*k/nr; bx(trim, a, b, y-.014, y+.014, t=.02)
            s.end()


def chair(s, at, yaw, m='wood', h=.46, w=.22, arms=False, back=.50, seat=None):
    R = rot(yaw); L = lambda x, y, z: np.array(at, float) + R @ np.array([x, y, -z])
    s.box(seat or m, L(0, h, 0), (w, .022, w*.98), .012, R, axis=(0, 0, 1))
    for x in (-1, 1):
        s.cap(m, L(x*w*.9, h, w*.85), L(x*w*.96, 0, w*.95), .021, .017); s.cap(m, L(x*w*.9, h, -w*.88), L(x*w*.96, 0, -w*1.05), .021, .017)
        s.cap(m, L(x*w*.9, h, -w*.88), L(x*w*.92, h+back, -w*1.15), .020, .017)
        s.cap(m, L(x*w*.93, h*.45, w*.88), L(x*w*.93, h*.45, -w*.95), .012)
        if arms: s.cap(m, L(x*w*1.02, h+.22, -w), L(x*w*1.08, h+.22, w*.9), .020); s.cap(m, L(x*w*1.08, h+.22, w*.85), L(x*w*.95, h, w*.8), .016)
    s.box(m, L(0, h+back-.03, -w*1.14), (w*.95, .045, .012), .008, R)
    for k in (-.55, -.18, .18, .55): s.cap(m, L(k*w, h, -w*.9), L(k*w, h+back-.05, -w*1.12), .010)


def table(s, at, hx, hz, h=.74, m='wood', yaw=0, leg=.032):
    R = rot(yaw); L = lambda x, y, z: np.array(at, float) + R @ np.array([x, y, z])
    s.box(m, L(0, h-.02, 0), (hx, .018, hz), .006, R, axis=(0, 0, 1)); s.box(m, L(0, h-.09, 0), (hx*.92, .05, hz*.88), .003, R)
    for x in (-1, 1):
        for z in (-1, 1): s.box(m, L(x*hx*.9, h/2-.03, z*hz*.86), (leg, h/2-.03, leg), .004, R)


def mug(s, at, r=.042, h=.095, yaw=0, m='china'):
    a = np.array(at, float); s.cyl(m, a, a + [0, h, 0], r); s.cyl('dark', a + [0, h-.004, 0], a + [0, h+.002, 0], r*.84)
    d = rot(yaw) @ np.array([1., 0, 0]); s.group(.006); s.chain(m, [a + d*(r - .003 + .031*math.sin(t)) + [0, h*.5 + .030*math.cos(t), 0] for t in np.linspace(0, math.pi, 12)], .0068, axis=(0, 1, 0)); s.end()


def books(s, at, n, seed=0, yaw=0, w=.13, d=.095):
    r = np.random.default_rng(seed); y = at[1]
    for k in range(n):
        h = r.uniform(.014, .028); R = rot(yaw + r.uniform(-14, 14)); c = np.array([at[0] + r.uniform(-.012, .012), y + h, at[2]]); f = r.uniform(.85, 1.1)
        s.box(['bookr', 'bookb', 'bookg', 'darkwood'][r.integers(4)], c, (w*f, h, d*f), .002, R); s.box('paper', c - R @ np.array([0, 0, .006]), (w*f*.97, h*.72, d*f), .0, R); y += 2*h
    return y


def sheets(s, at, h, seed=0, yaw=0, w=.105, d=.14):
    """a tower of forms"""
    r = np.random.default_rng(seed); y = at[1]; ox = oz = 0
    while y < at[1] + h:
        t = r.uniform(.012, .034); ox += r.uniform(-.012, .012); oz += r.uniform(-.008, .008)
        s.box('paper', (at[0]+ox, y+t, at[2]+oz), (w, t*.93, d), .0, rot(yaw + r.uniform(-9, 9)), axis=(0, 1, 0)); y += 2*t


# ------------------------------------------------------------ painted into the buffers
def splat(b, cam, balls, mat, sun, albedo, seed=0, amb=.36, uid=None):
    """Leaf masses: worn spheres, depth-tested against everything else."""
    H, W = b['M'].shape; nz = noise(H, W, 5*SCALE[0]+1, 77) + .7*noise(H, W, 13*SCALE[0]+1, 78); sun = unit(sun)
    order = sorted(balls, key=lambda q: -np.linalg.norm(np.array(q[:3]) - cam['eye']))
    low = min(q[1]-q[3] for q in balls); hi = max(q[1]+q[3] for q in balls)
    for x, y, z, r in order:
        p, d = project(cam, np.array([x, y, z]))
        if d <= .2: continue
        rp = cam['foc']*r/d; a0, a1 = int(max(p[1]-rp*1.6, 0)), int(min(p[1]+rp*1.6+1, H)); c0, c1 = int(max(p[0]-rp*1.6, 0)), int(min(p[0]+rp*1.6+1, W))
        if a0 >= a1 or c0 >= c1: continue
        yy, xx = np.mgrid[a0:a1, c0:c1]; u, v = (xx-p[0])/rp, -(yy-p[1])/rp; q = np.sqrt(u*u + v*v)*(1 + .16*nz[a0:a1, c0:c1])
        w = np.sqrt(np.clip(1 - q*q, 0, 1)); T = np.linalg.norm(np.array([x, y, z]) - cam['eye']) - r*w
        on = (q < 1) & (T < b['T'][a0:a1, c0:c1]); n = cam['R'] @ np.stack([u, v, -w]).reshape(3, -1); l = np.clip(sun @ n, 0, 1).reshape(u.shape)
        h = np.clip((y + v*r - low)/(hi - low + 1e-6), 0, 1)
        lum = albedo*(amb*(.45 + .75*h) + .95*l*(.6 + .4*h) - .17*(q > .82))
        for k, val in (('T', T), ('lum', lum)): b[k][a0:a1, c0:c1][on] = val[on]
        b['M'][a0:a1, c0:c1][on] = mat; b['rid'][a0:a1, c0:c1][on] = 900000 + (uid or 0)
        b['dir'][a0:a1, c0:c1][on] = np.stack([-v, u], -1)[on]


def tree(at, h, w, seed=0, n=30, trunk=.32):
    r = np.random.default_rng(seed); o = []
    for _ in range(n):
        a, e = r.uniform(0, 6.283), r.uniform(-.7, 1.35); k = r.uniform(.45, 1)
        y = trunk*h + (1-trunk)*h*(.45 + .42*math.sin(e)*k); o.append((at[0] + w*.62*k*math.cos(a)*math.cos(e), at[1] + y, at[2] + w*.62*k*math.sin(a)*math.cos(e), w*r.uniform(.20, .36)))
    return o


def hedge(p0, p1, r, n, seed=0):
    g = np.random.default_rng(seed); p0, p1 = np.array(p0, float), np.array(p1, float)
    return [(*(p0 + (p1-p0)*t + g.normal(0, r*.35, 3)*[1, .5, 1]), r*g.uniform(.6, 1.2)) for t in np.linspace(0, 1, n)]


def sky(b, mat, lo=.0, hi=.35, seed=1, clouds=.18, power=1.2, only=None):
    H, W = b['M'].shape; m = b['M'] < 0
    if only is not None: m &= only
    y = np.linspace(0, 1, H)[:, None]; n = gf(np.random.default_rng(seed).standard_normal((H, W)), (H*.022, H*.17)); n /= n.std()
    d = hi + (lo - hi)*y**(1/power) + clouds*np.clip(n - .3, 0, 2)
    lum = np.clip(1 - np.clip(d, 0, .98), 0, 1)**(1/.8); lum = np.broadcast_to(lum, (H, W))
    b['lum'][m] = lum[m]; b['M'][m] = mat; b['rid'][m] = 990000; b['T'][m] = 9e5
    b['dir'][m] = np.stack([np.ones((H, W)), .06*np.gradient(gf(n, 9*SCALE[0]+1), axis=0)*H*.1], -1)[m]


@njit(parallel=True, fastmath=True)
def _land(Z, x0, z0, dx, W, H, eye, R, foc, cx, cy, far):
    T = np.full((H, W), 1e6, np.float32); X = np.zeros((H, W, 3), np.float32); n, m = Z.shape
    def ht(x, z):
        a, b = (x-x0)/dx, (z-z0)/dx
        if a < 0 or b < 0 or a >= m-1 or b >= n-1: return -1e3
        i, j = int(b), int(a); f, g = b-i, a-j
        return (Z[i,j]*(1-g) + Z[i,j+1]*g)*(1-f) + (Z[i+1,j]*(1-g) + Z[i+1,j+1]*g)*f
    for v in prange(H):
        for u in range(W):
            a, b = (u+.5-cx)/foc, -(v+.5-cy)/foc
            rx = R[0,0]*a + R[0,1]*b + R[0,2]; ry = R[1,0]*a + R[1,1]*b + R[1,2]; rz = R[2,0]*a + R[2,1]*b + R[2,2]
            l = math.sqrt(rx*rx+ry*ry+rz*rz); rx /= l; ry /= l; rz /= l; t = .3; pt = 0.
            while t < far:
                hh = ht(eye[0]+rx*t, eye[2]+rz*t)
                if hh < -900: pt = t; t += .5; continue
                g = eye[1]+ry*t - hh
                if g < 0:
                    lo, hi = pt, t
                    for _ in range(14):
                        c = (lo+hi)/2
                        if eye[1]+ry*c < ht(eye[0]+rx*c, eye[2]+rz*c): hi = c
                        else: lo = c
                    T[v,u] = hi; X[v,u,0] = eye[0]+rx*hi; X[v,u,1] = eye[1]+ry*hi; X[v,u,2] = eye[2]+rz*hi; break
                pt = t; t += max(.004*t, min(g, 900.)*.35, .02)
    return T, X


def land(b, cam, hfun, ext, dx, matfun, sun, amb=.42, far=400., mats=None, hatch=None, uid=950000):
    """hfun(X,Z)->height; matfun(X,Z,Y)->(material index, field id)"""
    H, W = b['M'].shape; x0, x1, z0, z1 = ext; gx, gz = np.meshgrid(np.arange(x0, x1, dx), np.arange(z0, z1, dx)); Z = hfun(gx, gz)
    T, X = _land(Z, x0, z0, dx, W, H, cam['eye'], cam['R'], cam['foc'], cam['cx'], cam['cy'], far); on = (T < b['T']) & (T < 1e5)
    x, z = X[..., 0], X[..., 2]; e = dx*1.5; hx = (hfun(x+e, z) - hfun(x-e, z))/(2*e); hz = (hfun(x, z+e) - hfun(x, z-e))/(2*e)
    n = np.stack([-hx, np.ones_like(hx), -hz], -1); n /= np.linalg.norm(n, axis=-1)[..., None]
    M, F = matfun(x, z, X[..., 1]); alb = np.array([m['albedo'] for m in mats])[M]
    l = np.clip(n @ unit(sun), 0, 1); lum = alb*(amb + (1.15-amb)*l)
    t = np.stack([np.cos(F*2.399), np.zeros_like(x), np.sin(F*2.399)], -1) if hatch == 'field' else np.cross(n, [0, 1., 0]) + np.array([.02, 0, 0])
    t[..., 1] = t[..., 0]*hx + t[..., 2]*hz
    a, _ = project(cam, X); c, _ = project(cam, X + t*.02); d = c - a
    b['T'][on] = T[on]; b['X'][on] = X[on]; b['N'][on] = n[on]; b['M'][on] = M[on]; b['lum'][on] = lum[on]; b['dir'][on] = d[on]; b['rid'][on] = (uid + M*2000 + (F % 1999)).astype(int)[on]
    return X


def ground(cam, x, z, hfun, up=0): return np.stack([x, hfun(np.asarray(x, float), np.asarray(z, float)) + up, z], -1)


# ------------------------------------------------------------ features
def features(s, b, cam, W):
    """Eyelids, nose, mouth: laid on the surface of the head, then kept only
    where the viewer can see that surface."""
    P = np.array(s.p); G = np.array(s.g, float); skin = s.names['skin']; H = b['M'].shape[0]; o = []; f = W0/W
    for hc, HR, z, eyes, mouth, old, beard, hair, glasses in s.faces:
        fw = HR @ np.array([0, 0, -1.])
        def on(pts):
            r = []
            for x, y in pts:
                q = hc + HR @ (np.array([x, y, 0.])*z) + fw*.24*z; t = 0; ok = False
                for _ in range(40):
                    d, i = dist(P, G, *(q - fw*t), True)
                    if d < .0006: ok = int(P[i, 1]) == skin or (beard and P[i, 1] == s.names[hair]); break
                    t += d
                    if t > .3*z: break
                w = q - fw*t; (u, v), dp = project(cam, w); u, v = float(u), float(v)
                if ok and 1 < u < W-2 and 1 < v < H-2: ok = np.linalg.norm(w - cam['eye']) < b['T'][int(v), int(u)] + .014*z
                else: ok = False
                r.append((u*f, v*f, ok))
            return r
        k = f*cam['foc']*z/project(cam, hc)[1]/1000      # pixels per millimetre
        def ink(pts, mm, col=INK, op=1.):
            seg = []; r = on(pts) + [(0, 0, False)]
            for u, v, ok in r:
                if ok: seg.append((u, v))
                else:
                    if len(seg) > 1: o.append(f'<path d="{path(np.array(seg))}" stroke="{col}" stroke-width="{max(mm*k, .7):.2f}" opacity="{op}"/>')
                    seg = []
        for g in (-1, 1):
            L = np.linspace(0, 1, 7); X = [g*(.015 + .034*t) for t in L]
            if eyes == 'closed': ink([(x, .006 - .007*math.sin(math.pi*t)) for x, t in zip(X, L)], 3.2); ink([(g*(.017+.028*t), .017 + .003*math.sin(math.pi*t)) for t in L], 1.3, op=.7)
            else:
                dn = -.004 if eyes == 'down' else 0
                ink([(x, .008 + dn + .0085*math.sin(math.pi*t**.85)) for x, t in zip(X, L)], 3.4); ink([(g*(.031+.002*t), .013 + dn*1.2 - .0085*t) for t in (0, .5, 1)], 6.2)
                ink([(g*(.022+.022*t), .001 + dn*.6 - .002*math.sin(math.pi*t)) for t in L], 1.2, op=.65); ink([(g*(.017+.030*t), .022 + .004*math.sin(math.pi*t)) for t in L], 1.1, op=.6)
            ink([(g*(.012+.044*t), .034 + .007*math.sin(math.pi*t**.8) + (.002 if eyes == 'down' else 0)*(1-t)) for t in L], 5.2 if not old else 5.8, '#4a3423' if 'grey' not in hair else '#7d7263')
            ink([(g*(.0135+.004*math.sin(3.1*t)), -.018 - .015*t) for t in L[::2]], 2.4); ink([(g*(.004+.007*t), -.035 - .001*math.sin(math.pi*t)) for t in L[::2]], 2.6)
            if old: ink([(g*(.022+.014*t), -.030 - .022*t) for t in L], 1.5, op=.7); ink([(g*(.052+.010*t), .008 - .004*t) for t in L[::3]], 1.1, op=.6)
        if glasses:
            for g in (-1, 1): ink([(g*.032 + .0215*math.cos(a), .004 + .0185*math.sin(a)) for a in np.linspace(0, 6.2832, 15)], 2.3)
            ink([(.011*t, .009 + .003*(1-t*t)) for t in (-1, 0, 1)], 2.3); [ink([(g*(.053 + .020*t), .008) for t in (0, .3, .6, 1)], 2.0) for g in (-1, 1)]
        ink([(.0085, .020 - .034*t) for t in np.linspace(0, 1, 5)], 1.5, op=.55)
        m = np.linspace(-1, 1, 9); ink([(.021*t, -.0585 + mouth*.008*t*t - .0012*math.cos(t*6)) for t in m], 2.9)
        if mouth > .8: ink([(.017*t, -.0605 - .007*(1-t*t)) for t in m], 2.0)
        elif not beard: ink([(.010*t, -.069 - .0015*(1-t*t)) for t in m], 1.5, op=.7)
    for pts, fr, m, mm in s.seams:
        seg = []; k = s.names[m]; dense = [a + (e-a)*t for a, e in zip(pts, pts[1:]) for t in np.linspace(0, 1, 4)]
        def flush():
            if len(seg) > 2: o.append(f'<path d="{path(np.array(seg))}" stroke="{INK}" stroke-width="{max(mm*cam["foc"]*f/project(cam, pts[0])[1]*.0032, .8):.2f}" opacity=".9"/>')
            seg.clear()
        for q in dense:
            t = 0.; q = q + fr*.45; ok = False
            for _ in range(50):
                d, i = dist(P, G, *(q - fr*t), True)
                if d < .0008: ok = P[i, 1] == k; break
                t += d
                if t > .6: break
            w = q - fr*t; (u, v), dp = project(cam, w)
            if ok and 1 < u < W-2 and 1 < v < H-2 and np.linalg.norm(w - cam['eye']) < b['T'][int(v), int(u)] + .02: seg.append((float(u)*f, float(v)*f))
            else: flush()
        flush()
    return f'<g fill="none" stroke-linecap="round" stroke-linejoin="round">{"".join(o)}</g>'


# ------------------------------------------------------------ lamplight
def lamplight(b, s, cam, W, H, windows):
    """windows: [(centre xyz, seconds, size=1)]. Cuts every lit pane out of the still plate,
    leaves dusk glass there, and hands back the light to be laid over it in time.
    The panes are read off the finished picture, so a branch in front of a
    window stays in front of it."""
    lit = b['M'] == s.names['lit']; ys, xs = np.nonzero(lit); C, z = project(cam, np.array([w[0] for w in windows], float)); f = W0/W; vig = gf(vignette(W, H), 8)
    size = np.array([w[2] if len(w) > 2 else 1. for w in windows]); own = np.argmin(((xs[:, None] - C[:, 0])**2 + (ys[:, None] - C[:, 1])**2)/size**2, 1) if len(xs) else np.zeros(0, int); o = []; n = 0
    for k, t in enumerate(w[1] for w in windows):
        m = own == k
        if m.sum() < 12: continue
        y0, y1, x0, x1 = ys[m].min(), ys[m].max()+1, xs[m].min(), xs[m].max()+1; F = np.zeros((y1-y0+4, x1-x0+4)); F[ys[m]-y0+2, xs[m]-x0+2] = 1; V = vig[y0:y1, x0:x1].mean(0); fill = '#f6bf4d'
        if V.min() < .97:      # a window at the worn edge of the plate wears with it
            fill = f'url(#lw{int(C[k, 0])}{k})'; o.append(f'<linearGradient id="lw{int(C[k, 0])}{k}">' + ''.join(f'<stop offset="{q:.2f}" stop-color="#f6bf4d" stop-opacity="{V[int(q*(len(V)-1))]:.2f}"/>' for q in np.linspace(0, 1, 6)) + '</linearGradient>')
        p = blob(F, .5, 0, f'fill="{fill}"', eps=.2)
        if p: o.append(f'<g class="wl" style="animation-delay:{t:.2f}s" transform="translate({(x0-2)*f:.1f} {(y0-2)*f:.1f}) scale({f:g})">{p}</g>'); n += 1
    b['M'][lit] = s.names['glass']; b['lum'][lit] = .30; print('   windows that can light:', n, 'of', len(windows))
    return '<style>.wl{animation:wl 1.1s ease both}@keyframes wl{from{opacity:0}35%{opacity:.55}to{opacity:1}}</style>' + ''.join(o)


# ------------------------------------------------------------ the butterfly
def _wing():
    """One pair of right wings, 100 units wide. Cut from its own measurements."""
    fore = 'M2 -6C14 -30 44 -56 88 -62C97 -62 100 -56 96 -48C88 -30 76 -12 62 2C44 8 18 6 3 0Z'
    hind = 'M3 -1C20 2 46 2 60 4C66 12 65 20 60 25C60 31 55 35 50 36C48 42 42 44 38 44C39 58 46 72 52 84C54 90 47 92 44 86C38 72 32 58 29 47C22 46 17 42 15 36C10 26 5 12 3 -1Z'
    o = [f'<path d="{hind}" fill="#f3d98a" stroke="#241c12" stroke-width="1.4"/>', f'<path d="{fore}" fill="#f6dc8d" stroke="#241c12" stroke-width="1.6"/>']
    o.append('<path fill="#241c12" d="M88 -62C97 -62 100 -56 96 -48C88 -30 76 -12 62 2L54 4C66 -10 78 -30 84 -46C86 -52 84 -57 78 -60ZM60 4C66 12 65 20 60 25C60 31 55 35 50 36C48 42 42 44 38 44C39 58 46 72 52 84C54 90 47 92 44 86C38 72 32 58 29 47L25 46C27 40 32 38 38 34C46 30 52 20 52 5Z"/>')
    for d in ('M18 -26C20 -18 20 -8 17 3L22 4C26 -8 26 -20 24 -32Z', 'M32 -39C35 -28 34 -12 29 4L35 5C41 -10 42 -28 39 -44Z', 'M47 -49C49 -38 47 -26 43 -15L47 -14C53 -26 55 -40 53 -52Z', 'M61 -55C63 -46 60 -36 55 -27L59 -25C66 -36 69 -48 67 -57Z', 'M2 -6C8 -16 14 -22 18 -26L16 -20C12 -13 8 -8 4 -2Z', 'M15 3C18 14 20 26 20 38L24 40C25 28 24 14 21 4Z'):
        o.append(f'<path fill="#241c12" d="{d}"/>')
    for t in np.linspace(0, 1, 8): o.append(f'<ellipse cx="{90-29*t:.1f}" cy="{-52+50*t:.1f}" rx="2.6" ry="1.7" fill="#f6dc8d" transform="rotate({-58+12*t:.0f} {90-29*t:.1f} {-52+50*t:.1f})"/>')
    for x, y, a in ((56, 13, 80), (54, 22, 62), (47, 30, 44), (39, 36, 30)): o.append(f'<ellipse cx="{x}" cy="{y}" rx="4.2" ry="2.5" fill="#4f7ba6" transform="rotate({a} {x} {y})"/>')
    o.append('<ellipse cx="28" cy="41" rx="4.2" ry="3.4" fill="#c9572a"/>')
    o.append('<path fill="none" stroke="#6d5320" stroke-width=".6" d="M4 -4C30 -14 60 -30 84 -50M4 -3C30 -8 54 -14 74 -22M4 -5C26 -24 52 -44 80 -57M4 1C16 12 28 22 34 34M5 0C24 8 40 14 50 22M4 2C10 16 16 28 20 38"/>')
    return ''.join(o)
WING = _wing()
FLY_CSS = ('.fw{transform-box:fill-box;transform-origin:0 50%;animation:fw var(--t,3.4s) ease-in-out infinite}@keyframes fw{0%,38%,100%{transform:scaleX(1)}19%{transform:scaleX(.34)}}'
           '.fd{animation:fd 9s ease-in-out infinite alternate}@keyframes fd{from{transform:translate(-14px,7px)}to{transform:translate(16px,-11px)}}')


def butterfly(x, y, size, turn=20, fold=.8, t=3.4, drift=True):
    """x,y centre in plate pixels; size is the wingspan."""
    k = size/200
    g = (f'<g transform="translate({x} {y}) rotate({turn}) scale({k:.3f})"><g><g class="fw" style="--t:{t}s">{WING}</g></g><g transform="scale({-fold} 1)"><g class="fw" style="--t:{t}s">{WING}</g></g>'
         '<path d="M0 -14C4 -10 4 6 2.5 26C1.5 32 -1.5 32 -2.5 26C-4 6 -4 -10 0 -14Z" fill="#2a2116"/><path d="M1 -13C5 -26 12 -36 20 -42M-1 -13C-5 -26 -12 -36 -20 -42" fill="none" stroke="#2a2116" stroke-width="1.4" stroke-linecap="round"/></g>')
    return f'<g class="fd" style="animation-duration:{t*2.9:.1f}s">{g}</g>' if drift else g


def steam(x, y, h=70, seed=0):
    o = []
    for k in range(3):
        a = (k-1)*9; o.append(f'<path class="st" style="animation-delay:{-k*1.7-seed:.1f}s" d="M{x+a} {y}c{-10-k*2} {-h*.25:.0f} {12+k*2} {-h*.4:.0f} 1 {-h*.62:.0f}s{8-k*5} {-h*.3:.0f} {2+k*2} {-h*.42:.0f}"/>')
    return f'<g fill="none" stroke="#7b6750" stroke-width="1.7" stroke-linecap="round">{"".join(o)}</g>'
STEAM_CSS = '.st{stroke-dasharray:46 90;animation:st 6s linear infinite}@keyframes st{from{stroke-dashoffset:136;opacity:0}25%{opacity:.75}75%{opacity:.5}to{stroke-dashoffset:0;opacity:0}}'
CSS = FLY_CSS + STEAM_CSS + '@media (prefers-reduced-motion:reduce){*{animation:none!important}.st{stroke-dasharray:none}}'


def finish(b, s, W, H, uid, title, over='', cam=None, under='', vg=None, expo=1.22, **k):
    b['lum'] = np.where(b['rid'] == 990000, b['lum'], b['lum']*expo)
    ink = features(s, b, cam, W) if s.faces else ''
    vg = vignette(W, H) if vg is None else vg
    f = W/W0
    g = engrave(b, s.mats, W, H, sp=k.pop('sp', 3.7)*(1 if f == 1 else .8), outline=k.pop('outline', 1.15)*(1 if f == 1 else .75), vig=vg, **k)
    doc = document(g, W, H, vg, over=(f'<g transform="scale({f})">{ink}</g>' if f != 1 else ink), under=under, title=title, uid=uid)
    fx = f'<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="820" viewBox="0 0 {W0} {H0}" aria-hidden="true"><style>{CSS}</style>{over}</svg>'
    return doc, fx
