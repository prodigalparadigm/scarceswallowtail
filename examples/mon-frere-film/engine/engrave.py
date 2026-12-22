"""The burin. Takes the buffers and cuts them into vector lines that swell in
shadow and thin out in light, following the form."""
import numpy as np, math
from numba import njit
from scipy.ndimage import gaussian_filter as gf, map_coordinates, find_objects
import contourpy

INK = '#35281a'


def noise(H, W, scale, seed):
    r = np.random.default_rng(seed); n = gf(r.standard_normal((H//2+1, W//2+1)), scale/2)
    n = np.repeat(np.repeat(n, 2, 0), 2, 1)[:H, :W]; return n/(n.std() + 1e-9)


@njit(fastmath=True)
def lines(D, U, V, R, sep, seeds, step, minlen, dark_min):
    """Evenly spaced streamlines. sep is a per-pixel spacing."""
    H, W = D.shape; cell = 2.
    gh, gw = int(H/cell)+2, int(W/cell)+2
    head = np.full((gh, gw), -1, np.int64); cap = 6000000
    nx = np.empty(cap, np.float32); ny = np.empty(cap, np.float32); nn = np.empty(cap, np.int64); own = np.empty(cap, np.int32); cnt = 0
    out = np.empty((cap, 2), np.float32); starts = [0]; no = 0; lid = 0
    buf = np.empty((4000, 2), np.float32)

    def free(x, y, d, me, r):
        k = int(d/cell) + 1; ci, cj = int(y/cell), int(x/cell)
        for i in range(max(ci-k, 0), min(ci+k+1, gh)):
            for j in range(max(cj-k, 0), min(cj+k+1, gw)):
                q = head[i, j]
                while q >= 0:
                    if own[q] != me and (nx[q]-x)**2 + (ny[q]-y)**2 < d*d and R[int(ny[q]), int(nx[q])] == r: return False
                    q = nn[q]
        return True

    for s in range(seeds.shape[0]):
        x0, y0 = seeds[s, 0], seeds[s, 1]; i, j = int(y0), int(x0)
        if D[i, j] < dark_min: continue
        r = R[i, j]
        if not free(x0, y0, sep[i, j], -9, r): continue
        a = 2000; b = 2000; buf[a, 0] = x0; buf[a, 1] = y0
        for sg in (1., -1.):
            x, y = x0, y0; pu, pv = U[i, j]*sg, V[i, j]*sg
            for _ in range(900):
                ii, jj = int(y), int(x); u, v = U[ii, jj], V[ii, jj]
                if u*pu + v*pv < 0: u = -u; v = -v
                if u*pu + v*pv < .55: break
                x += u*step; y += v*step
                if x < 1 or y < 1 or x >= W-1 or y >= H-1: break
                ii, jj = int(y), int(x)
                if R[ii, jj] != r or D[ii, jj] < dark_min: break
                if not free(x, y, sep[ii, jj]*.62, -9, r): break
                pu, pv = u, v
                if sg > 0: b += 1; buf[b, 0] = x; buf[b, 1] = y
                else: a -= 1; buf[a, 0] = x; buf[a, 1] = y
        if (b - a)*step < minlen: continue
        for q in range(a, b+1):
            X, Y = buf[q, 0], buf[q, 1]; ci, cj = int(Y/cell), int(X/cell)
            nx[cnt] = X; ny[cnt] = Y; own[cnt] = lid; nn[cnt] = head[ci, cj]; head[ci, cj] = cnt; cnt += 1
            out[no, 0] = X; out[no, 1] = Y; no += 1
        starts.append(no); lid += 1
        if cnt > cap - 5000: break
    return out[:no], np.array(starts)


@njit
def rdp_keep(p, eps):
    n = len(p); keep = np.zeros(n, np.bool_); keep[0] = keep[n-1] = True
    st = [(0, n-1)]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        dx, dy = p[b, 0]-p[a, 0], p[b, 1]-p[a, 1]; L = math.sqrt(dx*dx+dy*dy) + 1e-9; m = 0.; k = -1
        for i in range(a+1, b):
            d = abs(dx*(p[i, 1]-p[a, 1]) - dy*(p[i, 0]-p[a, 0]))/L if L > 1e-3 else math.sqrt((p[i,0]-p[a,0])**2+(p[i,1]-p[a,1])**2)
            if d > m: m = d; k = i
        if m > eps: keep[k] = True; st.append((a, k)); st.append((k, b))
    return keep


def num(v):
    s = f'{v:.1f}'
    if s.endswith('.0'): s = s[:-2]
    if s.startswith('0.'): s = s[1:]
    elif s.startswith('-0.'): s = '-' + s[2:]
    return '0' if s in ('', '-0', '-') else s


def path(p, close=False):
    q = np.round(p, 1); o = [f'M{num(q[0,0])} {num(q[0,1])}l']; d = np.diff(q, axis=0); first = True
    for a, b in d:
        a, b = num(a), num(b)
        o.append((a if first or a[0] == '-' else ' ' + a) + (b if b[0] == '-' else ' ' + b)); first = False
    return ''.join(o) + ('z' if close else '')


def resample_dir(dirv, rid, M, rng_seed, wob=.05):
    """Smooth the direction field as a tensor, inside each region only."""
    H, W = rid.shape; n = np.linalg.norm(dirv, axis=-1) + 1e-9; u, v = dirv[..., 0]/n, dirv[..., 1]/n
    a, b = u*u - v*v, 2*u*v
    A, B = np.zeros((H, W)), np.zeros((H, W)); ids = np.unique(rid, return_inverse=True)[1].reshape(H, W)
    for k, sl in enumerate(find_objects(ids + 1)):
        if sl is None: continue
        sl = tuple(slice(max(q.start-6, 0), q.stop+6) for q in sl); m = (ids[sl] == k)
        w = gf(m.astype(float), 5) + 1e-6
        A[sl] += m*gf(a[sl]*m, 5)/w; B[sl] += m*gf(b[sl]*m, 5)/w
    th = .5*np.arctan2(B, A) + wob*.5*noise(H, W, 34, rng_seed)
    return np.cos(th), np.sin(th)


def engrave(b, mats, W, H, sp=3.7, seed=1, dark=None, vig=None, gain=1., outline=1.15, ink=INK, crease=True):
    """returns dict of svg fragments: wash, tone, hatch, edge"""
    rng = np.random.default_rng(seed); M, rid = b['M'], b['rid']
    if dark is None: dark = 1 - np.clip(b['lum'], 0, 1)**.8
    dark = np.clip(dark*gain, 0, 1)
    if vig is None: vig = np.ones((H, W))
    grain = 1 + .035*noise(H, W, 5, seed+5)
    D = np.clip(dark*vig*grain, 0, 1)
    U, V = resample_dir(b['dir'], rid, M, seed+9)
    kind = np.array([m['kind'] for m in mats] + [2])[M]; mult = np.array([m['sp'] for m in mats] + [1.])[M]
    crs = np.array([m['cross'] for m in mats] + [0.])[M]
    svg = {}
    # ---- hatch, up to three passes
    nseed = int(W*H/9); buckets = {}
    def cut(field, u, v, sep, lo, amp, seedn, base=.35, wmax=.80):
        s = np.stack([rng.uniform(1, W-2, seedn), rng.uniform(1, H-2, seedn)], 1).astype(np.float32)
        pts, st = lines(field.astype(np.float32), u.astype(np.float32), v.astype(np.float32), rid.astype(np.int64), sep.astype(np.float32), s, 1.6, 9., lo)
        for a, c in zip(st, st[1:]):
            p = pts[a:c]; f = field[p[:, 1].astype(int), p[:, 0].astype(int)]; se = sep[p[:, 1].astype(int), p[:, 0].astype(int)]
            w = np.clip((base + amp*np.clip(f - lo, 0, 1)*se), .3, wmax*se)
            e = np.minimum(np.arange(len(p)), np.arange(len(p))[::-1])/5.; w = np.maximum(w*np.clip(.35 + e, 0, 1), .3)
            w = np.convolve(np.pad(w, 3, 'edge'), np.ones(7)/7, 'valid'); q = np.maximum(np.round(w/.35), 1).astype(int)
            i = 0
            while i < len(p) - 1:
                j = i + 1
                while j < len(p) - 1 and (q[j] == q[i] or j - i < 3): j += 1
                seg = p[i:j+1]; seg = seg[rdp_keep(seg.astype(np.float64), .22)]
                buckets.setdefault(int(q[i]), []).append(path(seg)); i = j
    line = (kind == 0)
    cut(np.where(line, D, 0), U, V, sp*mult, .17, .72, nseed)
    d2 = np.where(line, D*np.minimum(crs, 1.15), 0); a = math.radians(58)
    cut(d2, U*math.cos(a)-V*math.sin(a), U*math.sin(a)+V*math.cos(a), sp*mult*1.08, .50, .55, nseed)
    a = math.radians(-48)
    cut(d2, U*math.cos(a)-V*math.sin(a), U*math.sin(a)+V*math.cos(a), sp*mult*1.15, .74, .7, nseed//2)
    meadow = blades(np.where((kind == 3) & (vig > .2), np.maximum(D, .16), 0), np.where(M < 0, 1e6, b['T']), rng, vig, W, H) if (kind == 3).any() else ''
    if (kind == 1).any(): leaves(np.where(kind == 1, D, 0), dark, vig, mult, rng, buckets, W, H, sp)
    svg['hatch'] = meadow + ''.join(f'<path stroke-width="{k*.35:.2f}" d="{"".join(v)}"/>' for k, v in sorted(buckets.items()))
    # ---- outlines, kept only on the nearer side of an edge
    T = np.where(M < 0, 1e6, b['T']); ew = np.array([m['edge'] for m in mats] + [0.]); E = {}
    ids = np.unique(rid, return_inverse=True)[1].reshape(H, W); uq = np.unique(rid)
    for k, sl in enumerate(find_objects(ids + 1)):
        if sl is None or uq[k] < 0: continue
        sl = tuple(slice(max(q.start-4, 0), q.stop+4) for q in sl); m = ids[sl] == k; area = m.sum()
        if area < 14: continue
        e = ew[M[sl][m][0]]
        if e <= 0: continue
        for c in contourpy.contour_generator(z=gf(m.astype(float), .8)).lines(.5):
            if len(c) < 6: continue
            p = c + [sl[1].start, sl[0].start]; x = np.clip(p[:, 0], 2, W-3); y = np.clip(p[:, 1], 2, H-3)
            t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; nx, ny = -t[:, 1], t[:, 0]
            def at(F, s): return F[np.clip(np.round(y+ny*s).astype(int), 0, H-1), np.clip(np.round(x+nx*s).astype(int), 0, W-1)]
            i1, i2 = at(ids, 2.4), at(ids, -2.4); t1, t2 = at(T, 2.4), at(T, -2.4)
            mine = np.where(i1 == k, t1, t2); oth = np.where(i1 == k, t2, t1)
            jump = (oth - mine)/np.maximum(mine, .1)
            on = (jump > -.004) & (p[:, 0] > 3) & (p[:, 1] > 3) & (p[:, 0] < W-4) & (p[:, 1] < H-4)
            vv = at(vig, 0); dd = np.maximum(at(dark, 2.4), at(dark, -2.4))
            w = outline*e*np.where(jump > .03, 1.25, .72)*(.62 + .7*dd)*np.clip(vv*1.5 - .25, 0, 1)
            w *= 1 + .22*np.sin(np.arange(len(p))*.045 + k); w = np.convolve(np.pad(w, 5, 'edge'), np.ones(11)/11, 'valid')
            q = np.round(w/.35).astype(int); q[~on] = 0; i = 0
            while i < len(p) - 1:
                j = i + 1
                while j < len(p) - 1 and q[j] == q[i]: j += 1
                if q[i] > 0 and j - i > 2:
                    seg = p[i:j+1].astype(np.float64); E.setdefault(int(q[i]), []).append(path(seg[rdp_keep(seg, .25)]))
                i = j
    svg['edge'] = ''.join(f'<path stroke-width="{k*.35:.2f}" d="{"".join(v)}"/>' for k, v in sorted(E.items()))
    # ---- colour, laid under the line like a hand tint
    o = []
    for k, m in enumerate(mats):
        if m['wash'] <= 0: continue
        o.append(blob((M == k)*1., .5, 1., f'fill="{m["color"]}" fill-opacity="{m["wash"]}"', vig))
    sh = gf(dark*(M >= 0), 1.6)
    for lv, op in ((.36, .13), (.54, .17), (.72, .22), (.86, .26)): o.append(blob(sh, lv, 0, f'fill="#4a3218" fill-opacity="{op}"', vig))
    svg['wash'] = ''.join(o)
    return svg


def blob(F, lv, sig, attr, vig=None, eps=.45):
    F = gf(F, sig) if sig else F
    F = np.pad(F, 1); g = contourpy.contour_generator(z=F, fill_type='OuterOffset'); d = []
    polys, offs = g.filled(lv, 1e9)
    for p, of in zip(polys, offs):
        for a, c in zip(of, of[1:]):
            q = p[a:c].astype(np.float64) - 1
            if len(q) < 8: continue
            x, y = q[:, 0], q[:, 1]
            if abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) < 40: continue
            # a closed ring needs two anchors before it can be simplified
            h = len(q)//2; k = np.r_[rdp_keep(q[:h+1], eps)[:-1], rdp_keep(q[h:], eps)]
            d.append(path(q[k], True))
    return f'<path fill-rule="evenodd" {attr} d="{"".join(d)}"/>' if d else ''


def leaves(D, dark, vig, mult, rng, buckets, W, H, sp):
    """Foliage is not hatched; it is cut as small turning leaf strokes."""
    n = int((D > 0).sum()/9); ys, xs = np.nonzero(D > .05)
    if not len(ys): return
    k = rng.choice(len(ys), min(n, len(ys)), replace=False); gx, gy = np.gradient(gf(D, 3))[::-1]
    occ = {}
    for i in k:
        x, y = xs[i], ys[i]; d = D[y, x]; s = sp*.62*mult[y, x]; c = (int(x/(s*1.15)), int(y/(s*1.15)))
        if occ.get(c, 0) >= (1 if d < .55 else 2 if d < .78 else 3) or rng.random() > .10 + d*1.35: continue
        occ[c] = occ.get(c, 0) + 1
        a = math.atan2(gy[y, x], gx[y, x]) + rng.normal(0, .8) + math.pi/2; r = s*rng.uniform(.7, 1.25); t = np.linspace(-1.25, 1.25, 5)*rng.uniform(.8, 1.3)
        p = np.stack([x + r*np.cos(a+t), y + r*.8*np.sin(a+t)], 1)
        if p.min() < 1 or p[:, 0].max() > W-1 or p[:, 1].max() > H-1: continue
        buckets.setdefault(int(np.clip(round((.5 + 1.3*d)/.35), 1, 6)), []).append(path(p))


def blades(D, T, rng, vig, W, H):
    """A meadow. Tapered blades in tufts, no two the same height, each one curved;
    some fold over, some cross, a few carry seed. Laid down from back to front in
    four greens and the ink, so that near blades stand in front of far ones."""
    ys, xs = np.nonzero(D > .05)
    if not len(ys): return ''
    k = W/1920; tuft = gf(rng.standard_normal((H, W)), 13*k); tuft /= tuft.std(); wind = gf(rng.standard_normal((H//8+1, W//8+1)), 11*k); wind /= wind.std()
    L = np.clip(k*135/np.maximum(T[ys, xs], .5), 3.2*k, 46*k); p = np.clip(1 + .55*tuft[ys, xs], .15, 2.4)/np.maximum(L*.27, 4.2*k)**2; n = int(min(p.sum(), 9500)); pick = rng.choice(len(ys), n, replace=False, p=p/p.sum()); pick = pick[np.argsort(ys[pick])]
    out, bands = [], 26; SH = ('#4a3b22', '#7f7a40', '#9c9450', '#b5a75a', '#ead9a0')
    for part in np.array_split(pick, bands):
        G = {}
        for i in part:
            x, y, l, d = float(xs[i]), float(ys[i]), L[i], D[ys[i], xs[i]]
            if rng.random() > np.clip(vig[ys[i], xs[i]]*1.5 - .25, 0, 1): continue
            h = l*float(np.clip(rng.lognormal(-.12, .45), .3, 2.3)); lean = (.22*wind[ys[i]//8, xs[i]//8] + rng.normal(0, .34))*h; far = l < 8*k; w = (.55 if far else .034*l + .4*k)*rng.uniform(.7, 1.25)
            tx, ty = x + lean, y - h*math.sqrt(max(1 - (lean/h)**2*.5, .3)); cx, cy = x + lean*rng.uniform(-.1, .3), y - h*rng.uniform(.5, .75); kind = rng.random()
            if not far and kind < .16: s_ = 1 if lean > 0 else -1; cx, cy = x + lean*.35, y - h*1.02; tx, ty = x + lean + s_*h*rng.uniform(.15, .38), y - h*rng.uniform(.45, .78)       # folded over
            if min(tx, x) < 2 or max(tx, x) > W-3 or ty < 2: continue
            if T[int(ty), int(tx)] < T[ys[i], xs[i]] - .35 or T[int(cy), int(np.clip(cx, 0, W-1))] < T[ys[i], xs[i]] - .35: continue           # never across a boot
            c = SH[rng.choice(5, p=(.13 + .2*min(d, 1), .22, .27 - .1*min(d, 1), .22 - .05*min(d, 1), .16 - .05*min(d, 1)))]
            G.setdefault(c, []).append(f'M{x:.1f} {y:.1f}Q{cx-w:.1f} {cy:.1f} {tx:.1f} {ty:.1f}Q{cx+w:.1f} {cy:.1f} {x:.1f} {y:.1f}z')
            if l > 15*k and rng.random() < .035:      # a stalk gone to seed
                hh = l*rng.uniform(1.5, 2.1); ex = x + lean*.6 + .1*hh; ey = y - hh
                if ey > 2 and 2 < ex < W-3 and T[int(ey), int(ex)] >= T[ys[i], xs[i]] - .35:
                    q = [f'M{x-.45:.1f} {y:.1f}Q{x+lean*.1:.1f} {y-hh*.6:.1f} {ex:.1f} {ey:.1f}Q{x+lean*.1+.9:.1f} {y-hh*.6:.1f} {x+.45:.1f} {y:.1f}z']; ux, uy = (ex - x - lean*.1)/hh, -.4
                    m = math.hypot(ux, uy); ux, uy = ux/m, uy/m
                    for g in range(7):
                        a, b_ = ex - ux*g*l*.075, ey - uy*g*l*.075; sd = 1 if g % 2 else -1; r = l*(.075 + .012*min(g, 3)); q.append(f'M{a:.1f} {b_:.1f}q{(ux*.2+sd*.75)*r:.1f} {(uy*.2-.2)*r:.1f} {(ux*1.2+sd*.5)*r:.1f} {uy*1.5*r:.1f}q{-sd*.7*r:.1f} {.1*r:.1f} {-(ux*1.2+sd*.5)*r:.1f} {-uy*1.5*r:.1f}z')
                    G.setdefault('#6b4f28', []).extend(q)
        out += [f'<path fill="{c}" stroke="none" d="{"".join(v)}"/>' for c, v in sorted(G.items(), reverse=True)]
    return ''.join(out)


def vignette(W, H, l=.045, r=.045, t=.06, b=.12, seed=3, rag=.3):
    x = np.linspace(0, 1, W)[None]; y = np.linspace(0, 1, H)[:, None]; n = noise(H, W, W*.004, seed)*.007*rag/.3 + noise(H, W, W*.055, seed+1)*.006*rag/.3
    def ed(v, w): return np.clip(v/w, 0, 1) if w > 0 else np.ones_like(v)
    f = ed(x + n, l)*ed(1-x + n, r)*ed(y + n*1.8, t)*ed(1-y + n*1.8, b)
    return f*f*(3 - 2*f)


def document(svg, W, H, vig, over='', under='', title='', css='', uid='p'):
    """Assemble. The tint is masked by the same worn edge the lines keep."""
    m = ''.join(blob(vig, lv, 2, f'fill="#fff" fill-opacity="{o}"', eps=1.2) for lv, o in ((.12, .3), (.35, .35), (.6, .45), (.85, 1)))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="820" viewBox="0 0 {W} {H}" role="img" aria-label="{title}">'
            f'<defs><filter id="{uid}b" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="12"/></filter>'
            f'<mask id="{uid}m" maskUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><g filter="url(#{uid}b)">{m}</g></mask></defs><style>{css}</style>'
            f'<g mask="url(#{uid}m)">{under}{svg["wash"]}</g>'
            f'<g fill="none" stroke="{INK}" stroke-linecap="round" stroke-linejoin="round">{svg["hatch"]}{svg["edge"]}</g>{over}</svg>')
