"""Scene model: signed-distance solids, lit and marched into plain buffers.
Nothing here reads a picture. Every plate starts as measurements in metres."""
import numpy as np, math
from numba import njit, prange

BOX, CAP, ELL, CYL, CONE, CUT = 0, 1, 2, 3, 4, 5   # CONE and CUT are cloth: flat at the hem
NC = 24   # type,mat,a3,b3,r1,r2,rot9,axis3,id


def rot(yaw=0, pitch=0, roll=0):
    y, p, r = (math.radians(v) for v in (yaw, pitch, roll))
    Y = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]])
    P = np.array([[1, 0, 0], [0, math.cos(p), -math.sin(p)], [0, math.sin(p), math.cos(p)]])
    R = np.array([[math.cos(r), -math.sin(r), 0], [math.sin(r), math.cos(r), 0], [0, 0, 1]])
    return Y @ P @ R


class Scene:
    def __init__(s):
        s.p, s.g, s.mats, s.names = [], [], [], {}
        s._open = None; s.faces = []; s.seams = []

    def mat(s, name, color, albedo=.8, sp=1., cross=1., kind=0, bump=0., emit=0., wash=.55, edge=1.):
        """kind 0 line, 1 foliage, 2 blank"""
        s.names[name] = len(s.mats)
        s.mats.append(dict(name=name, color=color, albedo=albedo, sp=sp, cross=cross, kind=kind,
                           bump=bump, emit=emit, wash=wash, edge=edge))

    def group(s, k=.0):
        s._open = [len(s.p), k]; return s

    def end(s):
        a, k = s._open; s._open = None
        s._close(a, len(s.p), k)

    def _close(s, a, b, k):
        P = np.array(s.p[a:b]); lo = np.full(3, 1e9); hi = -lo
        for q in P:
            if q[0] in (CAP, CYL, CONE):
                r = max(q[8], q[9])
                for e in (q[2:5], q[5:8]): lo = np.minimum(lo, e - r); hi = np.maximum(hi, e + r)
            else:
                h = np.abs(q[10:19].reshape(3, 3)) @ (q[5:8]*(max(1, q[9]) if q[0] == CUT else 1)) + q[8]
                lo = np.minimum(lo, q[2:5] - h); hi = np.maximum(hi, q[2:5] + h)
        s.g.append([a, b, k, *((lo + hi) / 2), *((hi - lo) / 2 + k)])

    def _add(s, t, m, a, b, r1, r2, R, axis):
        ax = np.array(axis, float) if axis is not None else np.array([0, 1., 0])
        q = np.zeros(NC); q[0] = t; q[1] = s.names[m]; q[2:5] = a; q[5:8] = b; q[8] = r1; q[9] = r2
        q[10:19] = R.ravel(); q[19:22] = ax; q[22] = len(s.p); s.p.append(q)
        if s._open is None: s._close(len(s.p) - 1, len(s.p), 0.)

    def box(s, m, c, h, r=.0, R=np.eye(3), axis=None): s._add(BOX, m, c, h, r, 0, R, axis)
    def ell(s, m, c, h, R=np.eye(3), axis=None): s._add(ELL, m, c, h, 0, 0, R, axis)
    def cap(s, m, a, b, r1, r2=None, axis=None):
        a, b = np.array(a, float), np.array(b, float); r2 = r1 if r2 is None else r2
        s._add(CAP, m, a, b, r1, r2, np.eye(3), axis if axis is not None else unit(b - a))
    def cyl(s, m, a, b, r, axis=None):
        a, b = np.array(a, float), np.array(b, float)
        s._add(CYL, m, a, b, r, r, np.eye(3), axis if axis is not None else unit(b - a))
    def cone(s, m, a, b, r1, r2, axis=None):
        a, b = np.array(a, float), np.array(b, float); s._add(CONE, m, a, b, r1, r2, np.eye(3), axis if axis is not None else unit(b - a))
    def cut(s, m, top, bot, w, d, flare, r, side, axis=None):
        """a tailored panel: w, d are half widths at the top, flare scales them at the hem"""
        top, bot = np.array(top, float), np.array(bot, float); u = unit(top - bot); x = unit(side - u*(side @ u)); R = np.stack([x, u, np.cross(x, u)], 1)
        s._add(CUT, m, (top+bot)/2, (w-r, max(np.linalg.norm(top-bot)/2 - r, .002), d-r), r, flare, R, axis if axis is not None else u)
    def chain(s, m, pts, r, axis=None):
        for a, b in zip(pts, pts[1:]): s.cap(m, a, b, r, axis=axis)


def unit(v):
    v = np.array(v, float); n = np.linalg.norm(v); return v / n if n else v


@njit(fastmath=True, inline='always')
def prim(q, x, y, z):
    t = q[0]
    if t == 0 or t == 2 or t == 5:
        dx, dy, dz = x - q[2], y - q[3], z - q[4]
        lx = q[10]*dx + q[13]*dy + q[16]*dz
        ly = q[11]*dx + q[14]*dy + q[17]*dz
        lz = q[12]*dx + q[15]*dy + q[18]*dz
        if t == 5:
            k = 1. + (q[9]-1.)*min(max(.5 - .5*ly/q[6], 0.), 1.)
            ax, ay, az = abs(lx) - q[5]*k, abs(ly) - q[6], abs(lz) - q[7]*k
            return .93*(math.sqrt(max(ax, 0.)**2 + max(ay, 0.)**2 + max(az, 0.)**2) + min(max(ax, max(ay, az)), 0.) - q[8])
        if t == 0:
            ax, ay, az = abs(lx) - q[5], abs(ly) - q[6], abs(lz) - q[7]
            o = math.sqrt(max(ax, 0.)**2 + max(ay, 0.)**2 + max(az, 0.)**2)
            return o + min(max(ax, max(ay, az)), 0.) - q[8]
        a, b, c = lx/q[5], ly/q[6], lz/q[7]
        k0 = math.sqrt(a*a + b*b + c*c)
        a, b, c = a/q[5], b/q[6], c/q[7]
        k1 = math.sqrt(a*a + b*b + c*c) + 1e-9
        return k0*(k0 - 1.)/k1 if k0 > 1e-6 else -min(q[5], min(q[6], q[7]))
    bx, by, bz = q[5]-q[2], q[6]-q[3], q[7]-q[4]
    px, py, pz = x-q[2], y-q[3], z-q[4]
    bb = bx*bx + by*by + bz*bz + 1e-12
    h = (px*bx + py*by + pz*bz)/bb
    if t == 1:
        h = min(max(h, 0.), 1.)
        return math.sqrt((px-bx*h)**2 + (py-by*h)**2 + (pz-bz*h)**2) - (q[8] + (q[9]-q[8])*h)
    L = math.sqrt(bb)
    rad = math.sqrt((px-bx*h)**2 + (py-by*h)**2 + (pz-bz*h)**2) - (q[8] if t == 3 else q[8] + (q[9]-q[8])*min(max(h, 0.), 1.))
    ax = abs(h - .5)*L - .5*L
    return min(max(rad, ax), 0.) + math.sqrt(max(rad, 0.)**2 + max(ax, 0.)**2)


@njit(fastmath=True)
def dist(P, G, x, y, z, who):
    best = 1e9; bi = -1
    for i in range(G.shape[0]):
        g = G[i]
        ax = max(abs(x-g[3]) - g[6], 0.); ay = max(abs(y-g[4]) - g[7], 0.); az = max(abs(z-g[5]) - g[8], 0.)
        lb = math.sqrt(ax*ax + ay*ay + az*az)
        if lb >= best: continue
        k = g[2]; d = 1e9; near = 1e9; ni = -1
        for j in range(int(g[0]), int(g[1])):
            e = prim(P[j], x, y, z)
            if e < near: near = e; ni = j
            if k > 0 and d < 1e8:
                h = max(k - abs(d - e), 0.)/k; d = min(d, e) - h*h*k*.25
            else: d = min(d, e)
        if d < best: best = d; bi = ni
    if who: return best, bi
    return best, -1


@njit(fastmath=True)
def shadow(P, G, x, y, z, lx, ly, lz, far, soft):
    t = .015; res = 1.
    for _ in range(90):
        d, _i = dist(P, G, x+lx*t, y+ly*t, z+lz*t, False)
        if d < .0008: return 0.
        res = min(res, soft*d/t); t += max(d, .006)
        if t > far: break
    return res


@njit(parallel=True, fastmath=True)
def march(P, G, W, H, cam, R, foc, cx, cy, far, dirs, dcol, dsoft, pts, pcol, bump):
    T = np.full((H, W), 1e6, np.float32); I = np.full((H, W), -1, np.int32)
    N = np.zeros((H, W, 3), np.float32); L = np.zeros((H, W), np.float32); A = np.ones((H, W), np.float32)
    X = np.zeros((H, W, 3), np.float32)
    for v in prange(H):
        for u in range(W):
            a, b = (u + .5 - cx)/foc, -(v + .5 - cy)/foc
            rx = R[0,0]*a + R[0,1]*b + R[0,2]; ry = R[1,0]*a + R[1,1]*b + R[1,2]; rz = R[2,0]*a + R[2,1]*b + R[2,2]
            n = math.sqrt(rx*rx + ry*ry + rz*rz); rx /= n; ry /= n; rz /= n
            t = .05; hit = False
            for _ in range(170):
                d, _i = dist(P, G, cam[0]+rx*t, cam[1]+ry*t, cam[2]+rz*t, False)
                if d < .0004*max(t, 1.): hit = True; break
                t += d
                if t > far: break
            if not hit: continue
            x, y, z = cam[0]+rx*t, cam[1]+ry*t, cam[2]+rz*t
            _d, i = dist(P, G, x, y, z, True)
            e = .0012*max(t*.4, 1.)
            nx = dist(P, G, x+e, y, z, False)[0] - dist(P, G, x-e, y, z, False)[0]
            ny = dist(P, G, x, y+e, z, False)[0] - dist(P, G, x, y-e, z, False)[0]
            nz = dist(P, G, x, y, z+e, False)[0] - dist(P, G, x, y, z-e, False)[0]
            n = math.sqrt(nx*nx + ny*ny + nz*nz) + 1e-12; nx /= n; ny /= n; nz /= n
            T[v,u] = t; I[v,u] = i; N[v,u,0] = nx; N[v,u,1] = ny; N[v,u,2] = nz
            X[v,u,0] = x; X[v,u,1] = y; X[v,u,2] = z
            bm = bump[int(P[i,1])]
            if bm > 0:   # cloth: folds, as a disturbance of the normal only
                f = 17.
                nx += bm*math.sin(f*(y*1.3 + .6*math.sin(9*x) + .5*z)); ny += bm*.6*math.sin(f*(x + .7*math.sin(8*y+2*z)))
                nz += bm*math.sin(f*.8*(y*.9 - x + .5*math.sin(11*z)))
                n = math.sqrt(nx*nx + ny*ny + nz*nz); nx /= n; ny /= n; nz /= n
            sx, sy, sz = x + N[v,u,0]*.004, y + N[v,u,1]*.004, z + N[v,u,2]*.004
            ao = 0.; w = 1.
            for q in range(1, 6):
                h = .045*q*q*.6
                ao += w*(h - dist(P, G, x+N[v,u,0]*h, y+N[v,u,1]*h, z+N[v,u,2]*h, False)[0])/h; w *= .72
            A[v,u] = max(0., 1 - ao*.36)
            s = 0.
            for q in range(dirs.shape[0]):
                c = nx*dirs[q,0] + ny*dirs[q,1] + nz*dirs[q,2]
                if c > 0: s += dcol[q]*c*(shadow(P, G, sx, sy, sz, dirs[q,0], dirs[q,1], dirs[q,2], 40., dsoft[q]) if dsoft[q] > 0 else 1.)
            for q in range(pts.shape[0]):
                lx, ly, lz = pts[q,0]-x, pts[q,1]-y, pts[q,2]-z
                r = math.sqrt(lx*lx + ly*ly + lz*lz); lx /= r; ly /= r; lz /= r
                c = nx*lx + ny*ly + nz*lz
                if c > 0: s += pcol[q]*c/(.25 + r*r)*shadow(P, G, sx, sy, sz, lx, ly, lz, r - pts[q,3], 14.)
            L[v,u] = s
    return T, I, N, L, A, X


def camera(eye, look, W, H, fov, cy=.5):
    eye, look = np.array(eye, float), np.array(look, float)
    f = unit(look - eye); r = unit(np.cross([0, 1, 0], f)); up = np.cross(f, r)
    return dict(eye=eye, R=np.stack([r, up, f], 1), foc=.5*W/math.tan(math.radians(fov)/2), cx=W/2, cy=H*cy)


def project(cam, X):
    q = (np.asarray(X, float) - cam['eye']) @ cam['R']
    return np.stack([cam['cx'] + cam['foc']*q[..., 0]/q[..., 2], cam['cy'] - cam['foc']*q[..., 1]/q[..., 2]], -1), q[..., 2]


def render(s, cam, W, H, suns=(), lamps=(), amb=.35, far=60.):
    """suns: (dir, strength, softness)   lamps: (xyz, strength, own radius)"""
    P = np.array(s.p); G = np.array(s.g, float)
    d = np.array([unit(q[0]) for q in suns]).reshape(-1, 3); dc = np.array([q[1] for q in suns], float); ds = np.array([q[2] for q in suns], float)
    l = np.array([[*q[0], q[2]] for q in lamps], float).reshape(-1, 4); lc = np.array([q[1] for q in lamps], float)
    bump = np.array([m['bump'] for m in s.mats], float)
    T, I, N, L, A, X = march(P, G, W, H, cam['eye'], cam['R'], cam['foc'], cam['cx'], cam['cy'], far, d, dc, ds, l, lc, bump)
    M = np.where(I >= 0, P[I, 1].astype(int), -1)
    alb = np.array([m['albedo'] for m in s.mats] + [1.]); em = np.array([m['emit'] for m in s.mats] + [0.])
    lum = alb[M]*(amb*A + L*(.55 + .45*A)) + em[M]
    lum[M < 0] = 1.
    Q = P[I]
    ax = Q[..., 19:22]; t = np.cross(N, ax); ln = np.linalg.norm(t, axis=-1)
    alt = np.cross(N, np.array([1., 0, 0])); bad = ln < .25
    t[bad] = alt[bad]
    # screen direction of the engraved line: the tangent, projected
    a, _ = project(cam, X); b, _ = project(cam, X + t*.004)
    v = b - a; v[M < 0] = [1, 0]
    face = np.where((Q[..., 0] == BOX) & (I >= 0), _face(N, Q), 0)
    grp = np.zeros(len(P) + 1, int)
    for gi, g in enumerate(s.g): grp[int(g[0]):int(g[1])] = gi
    gid = grp[I]
    rid = np.where(I < 0, -1, np.where(np.array([g[2] for g in s.g])[gid] > 0, 100000 + gid*200 + M, I*8 + face))
    return dict(T=T, M=M, rid=rid, lum=lum, dir=v, N=N, X=X, gid=np.where(I < 0, -1, gid), I=I)


def _face(N, Q):
    R = Q[..., 10:19].reshape(*Q.shape[:-1], 3, 3)
    l = np.einsum('...ji,...j->...i', R, N); k = np.abs(l).argmax(-1)
    return k*2 + (np.take_along_axis(l, k[..., None], -1)[..., 0] > 0) + 1
