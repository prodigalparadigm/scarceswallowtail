"""The twelve plates. Run: python3 plates.py [draft|full] name name ..."""
import sys, time, os
from stage import *
from stage import noise
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'plates')
P = {}
def plate(f): P[f.__name__] = f; return f
def new(): s = Scene(); palette(s); return s
def mi(s, n): return s.names[n]
def px(cam, p, W): return project(cam, np.array(p, float))[0]*W0/W


@plate
def student(W, H):
    s = new(); s.box('road', (0, -.1, 0), (30, .1, 30), axis=(0, 0, 1)); s.box('stone', (0, .04, 5.2), (30, .06, 1.5), axis=(0, 0, 1))
    def house(x0, x1, z, h, holes, m='siding', roof=2.0):
        wall(s, m, 'z', z, x0, x1, 0, h, holes); s.box(m, ((x0+x1)/2, h/2, z+3.0), ((x1-x0)/2-.02, h/2, 2.4), axis=(0, 1, 0))
        s.box('roof', ((x0+x1)/2, h+roof*.42, z+1.1), ((x1-x0)/2+.22, .05, 1.75), .01, rot(0, -33), axis=(1, 0, 0)); s.box('trim', ((x0+x1)/2, h+.02, z-.16), ((x1-x0)/2+.2, .09, .12))
    # her doctor's office: shut, dark, the bracket empty
    house(.2, 5.2, 6.2, 5.0, [(.75, 1.75, 1.0, 2.5, 2, 3), (2.3, 3.2, .1, 2.45), (3.7, 4.7, 1.0, 2.5, 2, 3), (.75, 1.65, 3.3, 4.5, 2, 3), (2.3, 3.2, 3.3, 4.5, 2, 3), (3.75, 4.65, 3.3, 4.5, 2, 3)])
    s.box('dark', (2.7, 2.4, 6.36), (2.4, 2.35, .03)); s.box('wallshade', (2.75, 1.25, 6.22), (.42, 1.16, .03)); s.cap('brass', (3.05, 1.2, 6.16), (3.05, 1.2, 6.12), .03)
    for y in (.55, 1.25, 1.95): s.box('wood', (2.75, y, 6.18), (.31, .24, .01), .004)
    s.box('stone', (2.75, .2, 5.75), (.75, .1, .35)); s.box('trim', (2.75, 2.75, 5.95), (.8, .06, .35)); 
    s.cap('iron', (1.98, 3.02, 6.1), (1.98, 3.02, 4.75), .024); s.chain('iron', [(1.98, 2.62 + .4*math.sin(a), 6.05 - 1.0*(1-math.cos(a))) for a in np.linspace(0, 1.35, 7)], .016)
    for z in (5.55, 4.9): s.cap('iron', (1.98, 3.0, z), (1.98, 2.86, z), .010)
    # the rest of the street has somebody home
    house(-6.4, -.5, 6.5, 4.3, [(-5.7, -4.7, 1.0, 2.5, 2, 3), (-3.9, -3.0, .1, 2.4), (-2.3, -1.2, 1.0, 2.5, 2, 3), (-5.6, -4.7, 2.95, 3.95, 2, 2), (-2.2, -1.3, 2.95, 3.95, 2, 2)], 'wall')
    s.box('lit', (-3.5, 2.2, 6.75), (2.8, 1.9, .03)); s.box('wood', (-3.45, 1.25, 6.6), (.42, 1.15, .03))
    house(5.8, 11.5, 6.0, 4.4, [(6.3, 8.0, .9, 2.4, 4, 2), (8.6, 9.5, .1, 2.4), (6.5, 7.4, 3.0, 4.0, 2, 2)], 'wall'); s.box('lit', (8.6, 2.1, 6.2), (2.6, 1.9, .03))
    s.box('bookb', (7.15, 2.72, 5.45), (1.1, .03, .62), .01, rot(0, -24))
    house(-13, -7, 6.9, 4.0, [(-9.5, -8.5, 1.0, 2.4, 2, 3), (-9.4, -8.5, 2.8, 3.6, 2, 2), (-11.6, -10.6, 1.0, 2.4, 2, 3)], 'siding'); s.box('lit', (-10, 2, 7.1), (2.8, 1.8, .03))
    s.cap('iron', (-1.0, 0, 4.3), (-1.0, 3.1, 4.3), .05, .032); s.cap('iron', (-1.0, 0, 4.3), (-1.0, .45, 4.3), .10, .06); s.cyl('lit', (-1.0, 3.13, 4.3), (-1.0, 3.5, 4.3), .11); s.cap('iron', (-1.0, 3.52, 4.3), (-1.0, 3.66, 4.3), .15, .02)
    # she stands with her rescue bag
    f = (.86, 0, 1.5)
    pp.figure(s, f, 164, pp.stand(wrr=(-.265, .855, .0), har=(-.27, .76, .0), gr='grip', elr=(-.25, 1.12, -.03), wrl=(.16, 1.10, .20), ell=(.24, 1.14, -.05), knl=(.11, .5, .05), knr=(-.09, .5, -.02), hem=(0, .20, 0)), top='blue', skirt='grey', style='bun', hair='hairred', build=.86)
    R = rot(164); b0 = np.array(f) + R @ np.array([-.27, .52, .0]); s.box('cross', b0, (.075, .13, .22), .03, R); s.box('paper', b0 + R @ np.array([-.107, 0, 0]), (.002, .065, .02), 0, R); s.box('paper', b0 + R @ np.array([-.107, 0, 0]), (.002, .02, .065), 0, R)
    s.group(.008); s.chain('darkwood', [b0 + R @ np.array([0, .15 + .11*math.sin(a), .10*math.cos(a)]) for a in np.linspace(0, math.pi, 12)], .010, axis=(0, 1, 0)); s.end()
    c = camera((-.9, 1.7, -6.0), (.75, 1.66, 4), W, H, 60, .52)
    b = render(s, c, W, H, [((-.75, .55, -.55), .62, 10)], [((-1.0, 3.3, 3.95), 1.2, .3)], amb=.34)
    sun = (-.75, .55, -.55)
    splat(b, c, tree((13, 0, 9), 8, 3.2, 2, 34), mi(s, 'leafdk'), sun, .62, uid=1); splat(b, c, tree((-6.8, 0, 12), 9, 3.0, 3, 36), mi(s, 'leaf'), sun, .7, uid=2); splat(b, c, tree((5.4, 0, 13), 9.5, 2.6, 4, 30), mi(s, 'leaf'), sun, .7, uid=3)
    H_ = [(-3.45, 1.25, 6.4, 9), (-5.2, 1.75, 6.4, 1.9), (-1.75, 1.75, 6.4, 1.2), (-5.15, 3.45, 6.4, 3.4), (-1.75, 3.45, 6.4, 2.7), (7.15, 1.65, 5.9, 2.3), (9.05, 1.25, 5.9, 3.0), (6.95, 3.5, 5.9, 3.9), (-9, 1.7, 6.8, 1.6), (-8.95, 3.2, 6.8, 2.9), (-11.1, 1.7, 6.8, 2.2)]
    lights = lamplight(b, s, c, W, H, [((-1.0, 3.32, 4.3), .5, .4)] + [((x, y, z), t) for x, y, z, t in H_])
    hz = lambda x, z: 9 + 5*np.sin(x*.045+1) + 2.5*np.sin(x*.11) - .004*(z-60)**2
    land(b, c, hz, (-90, 90, 30, 90), .5, lambda x, z, y: (np.full(x.shape, mi(s, 'farhill')), np.zeros(x.shape)), sun, mats=s.mats)
    sky(b, mi(s, 'sky'), 0, .42, 4, .14)
    g = px(c, (2.0, 3.55, 5.2), W)
    return finish(b, s, W, H, 'p01', 'From behind, a young woman with a rescue bag stands in a village street at dusk. Lamps come on in every house but one, whose sign bracket is empty.', cam=c, over=lights + butterfly(g[0]-30, g[1]-10, 74, 28, .55))


@plate
def arithmetic(W, H):
    s = new(); s.box('darkwood', (.60, .73, 0), (.97, .028, .62), .008, axis=(0, 0, 1));      # she sits at its left end, on a chair, knees under it
    s.box('floor', (0, -.1, 0), (8, .1, 8), axis=(0, 0, 1))
    wall(s, 'wall', 'z', 1.5, -6, 6, 0, 4, [(1.25, 2.35, 1.05, 2.5, 2, 3)]); 
    for x in (-.31, 1.49):
        for z in (-.52, .52): s.box('darkwood', (x, .35, z), (.045, .36, .045))
    s.box('darkwood', (-2.35, 1.35, 1.25), (.62, 1.4, .18)); 
    for k in range(4):
        y = .35 + k*.62; s.box('dark', (-2.35, y+.28, 1.10), (.55, .26, .05)); x = -2.86; r = np.random.default_rng(k)
        while x < -1.86:
            w = r.uniform(.018, .04); h = r.uniform(.15, .22); s.box(['bookr', 'bookb', 'bookg', 'wood'][r.integers(4)], (x+w, y+.02+h, 1.06), (w*.95, h, .07), .002, axis=(1, 0, 0)); x += 2*w + (.09 if r.random() < .1 else 0)
    # the bill: the whole depth of the desk, and it stops at the edge
    y = .765; d = rot(-14) @ np.array([0, 0, -1.]); s.box('paper', np.array([.32, y, -.06]) + d*.05, (.17, .003, .44), 0, rot(-14))
    f = (-.62, 0, .16)
    chair(s, (-.70, 0, .18), -78, 'wood')
    pp.figure(s, f, -80, pp.sit(lean=.23, wrr=(.02, .81, .66), har=(.045, .80, .76), elr=(-.20, .80, .34), wrl=(.10, 1.03, .40), ell=(.17, .80, .42), hal=(.06, 1.10, .36), gl='grip', gr='grip'), top='blue', style='bun', build=.94, nod=32, headturn=8, eyes='down')
    # the pencil lies along the far side of her hand: the point ahead of it, the shaft behind it, none of it across
    Pw = lambda x, y, z: np.array(f) + rot(-80) @ np.array([x, y, -z]); s.cap('wood', Pw(.078, .786, .806), Pw(.094, .896, .624), .0060); s.cap('dark', Pw(.075, .771, .832), Pw(.078, .786, .806), .0015, .0054)
    top = books(s, (.93, .758, .20), 9, 5, 12); books(s, (1.25, .758, .10), 5, 8, -8); books(s, (-1.30, 0, .80), 13, 11, 5)
    # an oil lamp with a glass chimney
    L = np.array([.55, .758, .30]); s.cyl('brass', L, L+[0, .03, 0], .07); s.cap('brass', L+[0, .03, 0], L+[0, .10, 0], .022); s.ell('brass', L+[0, .14, 0], (.062, .045, .062)); s.cyl('brass', L+[0, .175, 0], L+[0, .20, 0], .030); s.cap('lit', L+[0, .235, 0], L+[0, .285, 0], .019, .005)
    mug(s, (.12, .758, .36), yaw=40)
    c = camera((.12, 1.50, -2.95), (.08, .79, .2), W, H, 62, .5)
    b = render(s, c, W, H, [((.4, .5, -.8), .10, 6)], [((.55, 1.08, .10), .85, .10)], amb=.17)
    out = b['M'] < 0; sky(b, mi(s, 'night'), .62, .82, 3, .06)
    fx = px(c, L+[0, .26, 0], W); W1, H1 = W, H; k = W/W0
    # the sheet as it is actually seen, less whatever lies on it: lamplight and figures keep to it
    C = [px(c, np.array([.32, y, -.06]) + d*.05 + rot(-14) @ np.array([u, .003, v]), W) for u, v in ((-.17, -.44), (.17, -.44), (.17, .44), (-.17, .44))]; X_, Y_ = np.meshgrid(np.arange(W), np.arange(H)); inside = b['M'] == mi(s, 'paper')
    for (x0, y0), (x1, y1) in zip(C, C[1:] + C[:1]): inside &= ((x1-x0)*(Y_*W0/W-y0) - (y1-y0)*(X_*W0/W-x0))*np.sign((C[1][0]-C[0][0])*(C[2][1]-C[1][1]) - (C[1][1]-C[0][1])*(C[2][0]-C[1][0])) > -60
    sheet = blob(inside.astype(float), .5, 0, '', eps=.4); lx, ly = px(c, L, W)
    pool = f'<defs><clipPath id="p02s">{sheet}</clipPath><radialGradient id="p02p" gradientUnits="userSpaceOnUse" cx="{lx:.0f}" cy="{ly:.0f}" r="300" gradientTransform="translate({lx:.0f} {ly:.0f}) scale(1 .62) translate({-lx:.0f} {-ly:.0f})"><stop offset="0" stop-color="#ffcf5e" stop-opacity=".8"/><stop offset=".34" stop-color="#fdcb62" stop-opacity=".62"/><stop offset=".62" stop-color="#f3c077" stop-opacity=".26"/><stop offset="1" stop-color="#b58a58" stop-opacity=".26"/></radialGradient></defs>'
    # figures on the bill: columns, not numerals anyone could read as a claim
    rows = []; R = rot(-14)
    for i in range(18):
        for j, (u0, u1) in enumerate(((-.14, -.03), (.0, .055), (.08, .14))):
            r = np.random.default_rng(i*7+j); u = u0
            while u < u1:
                a = np.array([.32, .770, -.06]) + R @ np.array([u, 0, .37-.046*i]); q = np.array([.32, .770, -.06]) + R @ np.array([u+.010, 0, .37-.046*i]); a, q = px(c, a, W), px(c, q, W); rows.append(f'M{a[0]:.1f} {a[1]:.1f}l{(q[0]-a[0])*r.uniform(.4,1):.1f} {r.uniform(-2.2,2.2):.1f}'); u += r.uniform(.013, .02)
    glow = f'<defs><radialGradient id="p02g"><stop offset="0" stop-color="#ffd873" stop-opacity=".85"/><stop offset=".3" stop-color="#fbc659" stop-opacity=".4"/><stop offset="1" stop-color="#f3b13f" stop-opacity="0"/></radialGradient></defs><circle class="gl" cx="{fx[0]:.0f}" cy="{fx[1]:.0f}" r="330" fill="url(#p02g)"/>'
    glass = f'<path d="M{fx[0]-20:.0f} {fx[1]+22:.0f}c-14 -22 -14 -44 2 -66l1 -36m34 102c14 -22 14 -44 -2 -66l-1 -36" fill="none" stroke="#4a3520" stroke-width="1.5" opacity=".75"/><style>.gl{{animation:gl 5s ease-in-out infinite alternate}}@keyframes gl{{from{{opacity:.8}}40%{{opacity:1}}70%{{opacity:.86}}to{{opacity:.98}}}}</style>'
    return finish(b, s, W, H, 'p02', 'By lamplight a student bends over a sheet of figures as long as her desk is deep. Books are stacked all around her.', cam=c, over=pool + f'<g clip-path="url(#p02s)"><rect width="1920" height="820" fill="url(#p02p)"/><path d="{"".join(rows)}" stroke="#35281a" stroke-width="1.5" fill="none" opacity=".85"/></g>' + glow + glass + butterfly(fx[0]+96, fx[1]-112, 66, -24, .5))


@plate
def left(W, H):
    s = new(); s.box('floor', (0, -.1, 0), (8, .1, 8), axis=(0, 0, 1)); wall(s, 'wall', 'z', 2.2, -5, 5, 0, 3.4, [(1.75, 2.75, 0, 2.25)]); wall(s, 'wall', 'x', -2.7, -5, 2.2, 0, 3.4, [(.1, 1.6, .95, 2.6, 3, 4)])
    s.box('trim', (0, .09, 2.09), (5, .09, .02)); s.box('trim', (-2.59, .09, 0), (.02, .09, 2.2))
    s.box('wallshade', (2.2, 1.5, 4.2), (3, 2, .05)); s.box('wood', (2.76, 1.1, 2.62), (.025, 1.1, .46), axis=(0, 1, 0))
    # peg rail, one coat
    s.box('wood', (.75, 1.78, 2.08), (.62, .05, .018))
    for x in (.3, .75, 1.2): s.cap('brass', (x, 1.77, 2.06), (x, 1.81, 1.98), .012)
    s.group(.05); X = .75; s.cap('coat', (X-.02, 1.72, 2.0), (X-.13, 1.60, 1.98), .045, .05, axis=(0, 1, 0)); s.cap('coat', (X+.02, 1.72, 2.0), (X+.13, 1.60, 1.98), .045, .05, axis=(0, 1, 0))
    s.cap('coat', (X-.05, 1.60, 1.98), (X-.08, .78, 1.98), .10, .13, axis=(1, .2, 0)); s.cap('coat', (X+.05, 1.60, 1.98), (X+.09, .78, 1.98), .10, .13, axis=(1, .2, 0)); s.end()
    for g in (-1, 1): s.cap('coat', (X+.15*g, 1.58, 1.96), (X+.21*g, 1.02, 1.93), .05, .045, axis=(1, 0, 0))
    # the couch
    s.box('china', (-1.05, .74, 1.55), (.92, .055, .34), .03, axis=(0, 0, 1)); s.box('china', (-1.86, .90, 1.55), (.26, .045, .34), .03, rot(0, 0, -34), axis=(0, 0, 1))
    for x in (-1.75, -.25):
        for z in (1.28, 1.82): s.cap('iron', (x, .68, z), (x, 0, z), .018)
    s.box('iron', (-1.0, .66, 1.55), (.86, .02, .32))
    # the desk, lost under the forms
    table(s, (1.0, 0, -.25), 1.0, .46, .75, 'wood')
    for i, (x, z, h) in enumerate(((.22, .0, .42), (.50, .05, .66), (.80, .0, .30), (1.08, .05, .80), (1.36, -.02, .52), (1.66, .04, .36), (.30, -.42, .10), (1.62, -.40, .20))): sheets(s, (x, .755, z-.12), h, i, 0)
    for i, (x, z, h) in enumerate(((2.35, -.3, .5), (2.62, .1, .3), (-.35, -.35, .22))): sheets(s, (x, 0, z), h, 30+i, 20*i)
    r = np.random.default_rng(4)
    for k in range(9): s.box('paper', (r.uniform(-.9, .1), .004+.002*k, r.uniform(-1.1, .3)), (.105, .001, .14), 0, rot(r.uniform(0, 180)))
    # the stethoscope, left in the one clear space
    Q = np.array([.98, .755, -.50]); sheets(s, Q, .155, 77, 0, .185, .125); yt = Q[1] + .172; fz = Q[2] - .152
    tube = lambda pts, r=.0125: (s.group(.004), s.chain('rubber', [Q*[1, 0, 0] + np.array(v) for v in pts], r), s.end())
    tube([(.115*math.cos(a) - .02, yt, Q[2] + .02 + .085*math.sin(a)) for a in np.linspace(-.5, 3.6, 12)], .0085)                    # the two ear tubes, sprung apart on top
    tube([(.075, yt, Q[2] - .03), (.045, yt, Q[2] - .10), (.030, yt - .004, fz + .012), (.026, yt - .035, fz), (.034, yt - .095, fz - .006), (.015, yt - .142, fz - .008), (-.030, yt - .150, fz - .008), (-.062, yt - .118, fz - .008), (-.070, yt - .080, fz - .008)])
    tube([(-.118, yt, Q[2] - .02), (-.06, yt, Q[2] - .075), (.030, yt - .002, fz + .02)], .0085)
    s.cyl('rubber', Q*[1, 0, 0] + [-.072, yt - .058, fz + .004], Q*[1, 0, 0] + [-.072, yt - .058, fz - .016], .040); s.cyl('brass', Q*[1, 0, 0] + [-.072, yt - .058, fz - .012], Q*[1, 0, 0] + [-.072, yt - .058, fz - .022], .029)
    chair(s, (1.95, 0, -1.05), 160, 'wood')
    c = camera((.75, 1.62, -4.2), (-.05, .98, .6), W, H, 62, .5)
    b = render(s, c, W, H, [((-.80, .50, -.12), .85, 26)], amb=.40)
    sky(b, mi(s, 'sky'), 0, .1, 4, .05)
    g = px(c, (-2.5, 1.25, .75), W)
    return finish(b, s, W, H, 'p03', 'An empty examining room. A white coat hangs alone on a peg rail, and the desk has disappeared under towers of forms with a stethoscope lying in front of them.', cam=c, over=butterfly(g[0]+26, g[1]-60, 64, 35, .5, 5))


@plate
def patient(W, H):
    s = new(); s.box('floor', (0, -.1, 0), (8, .1, 8), axis=(0, 0, 1)); wall(s, 'wall', 'z', 1.7, -6, 6, 0, 3.6, [(.75, 1.95, 1.05, 2.35, 2, 2)])
    s.box('trim', (0, .10, 1.59), (6, .10, .02)); s.box('trim', (1.35, 1.0, 1.52), (.72, .025, .11))
    # work coat hook, tools, calendarless wall
    s.box('wood', (-1.75, 1.75, 1.58), (.62, .045, .02)); 
    s.cap('wood', (-2.12, 1.70, 1.52), (-2.12, 1.22, 1.52), .018); s.box('iron', (-2.12, 1.70, 1.52), (.10, .035, .032), .006)
    s.box('iron', (-1.75, 1.42, 1.54), (.075, .27, .006), 0, rot(0, 0, 6)); s.box('wood', (-1.72, 1.72, 1.54), (.09, .07, .02), .01)
    s.chain('iron', [(-1.38 + .10*math.cos(a), 1.56 + .13*math.sin(a), 1.53) for a in np.linspace(0, 6.28, 13)], .014)
    table(s, (.25, 0, .15), .85, .45, .75, 'wood'); s.cyl('china', (-.12, .752, -.10), (-.12, .765, -.10), .13); mug(s, (.42, .752, .02), .05, .10, 0)
    s.box('iron', (.78, .86, .18), (.16, .085, .085), .015, rot(12)); s.cyl('iron', (.63, .955, .15), (.94, .955, .215), .075); s.chain('dark', [(.72, .99+.0, .165), (.74, 1.06, .17), (.85, 1.06, .195), (.87, .99, .20)], .008)
    # Jack, asleep on his own hand, boots half off
    f = (-.86, 0, .02); chair(s, (-.94, 0, .03), -66, 'wood', w=.25)
    F, U = unit([-1, .42, -.10]), unit([-.10, .02, -1]); zb = -F; U = unit(U - zb*(U @ zb))
    pp.figure(s, f, -66, pp.sit(lean=.0, pel=(0, .56, .0), neck=(0, 1.005, .245), head=(.01, .952, .425), elr=(-.30, .81, .34), wrr=(.02, .805, .565), har=(.12, .80, .60), ell=(.30, .81, .36), wrl=(.06, .81, .44), hal=(-.02, .80, .42), anl=(.15, .08, .56), anr=(-.17, .08, .30), knr=(-.14, .54, .42)), headR=np.stack([np.cross(U, zb), U, zb], 1), top='jacket', hair='hairgrey', style='curly', beard=True, build=1.2, belly=.055, eyes='closed')
    chair(s, (1.45, 0, .35), 80, 'wood')
    for x, z, a in ((-1.35, -.35, 20), (-1.16, -.55, -35)):
        R = rot(a); s.group(.03); s.cap('boot', (x, .05, z), np.array([x, .05, z]) + R @ np.array([.17, 0, 0]), .052, .048, axis=(1, 0, 0)); s.cap('boot', (x, .06, z), (x-.01, .25, z), .056, .064, axis=(0, 1, 0)); s.end(); s.cyl('dark', (x-.01, .305, z), (x-.01, .318, z), .05)
    c = camera((.12, 1.42, -2.95), (.02, .86, .2), W, H, 62, .5)
    b = render(s, c, W, H, [((.42, .42, .62), .8, 24), ((.55, .5, -.8), .34, 6)], amb=.24)
    hz = lambda x, z: 1.2 + 1.6*np.sin(x*.11+.6) + .5*np.sin(x*.4); land(b, c, hz, (-40, 60, 18, 40), .3, lambda x, z, y: (np.full(x.shape, mi(s, 'farhill')), np.zeros(x.shape)), (.4, .3, .6), mats=s.mats, hatch='field')
    sky(b, mi(s, 'sky'), .0, .3, 6, .1)
    g = px(c, (1.62, 1.22, 1.4), W)
    return finish(b, s, W, H, 'p04', 'First light in a kitchen. A heavy-set man in a work jacket has fallen asleep at the table on his folded arms, beside an empty plate, a mug of coffee and his packed bag.', cam=c, over=butterfly(g[0], g[1]-10, 60, -30, .45, 5) + steam(*px(c, (.42, .87, .02), W), 60))


FLD = np.random.default_rng(12).uniform([-60, 0], [60, 95], (95, 2))
def cells(x, z, pts=FLD):
    from scipy.spatial import cKDTree
    q = np.stack([x + 1.2*np.sin(z*.3), z + 1.2*np.sin(x*.27)], -1); d, i = cKDTree(pts).query(np.nan_to_num(q.reshape(-1, 2)), k=2); return i[:, 0].reshape(x.shape), (d[:, 1]-d[:, 0]).reshape(x.shape)
def riverx(z): return 21 + 7*np.sin(z*.105 + .7) + .10*z


@plate
def neighbors(W, H):
    s = new()
    def hf(x, z):
        r = np.clip(np.abs(x - riverx(z))/9, 0, 1); h = 1.3*np.sin(x*.16+.5)*np.cos(z*.13) + .9*np.sin(x*.07 - z*.10) + .35*np.sin(x*.34+z*.21)
        mid = np.exp(-((x+1)**2/110 + (z-32)**2/70)); far = np.clip((z-66)/22, 0, 1.6)**1.3*(7.5 + 3.4*np.sin(x*.085+.4) + 1.6*np.sin(x*.19+2))
        return ((h + 1.6)*(1-mid) + 1.7*mid)*r**.8 + far*np.clip(r+.35, 0, 1)
    def mf(x, z, y):
        i, e = cells(x, z); m = np.where(i % 3 == 0, mi(s, 'field2'), np.where(i % 3 == 1, mi(s, 'field'), mi(s, 'grass'))); far = z > 72; m = np.where(far, mi(s, 'farhill'), m); i = np.where(far, 1500, i); rv = np.abs(x - riverx(z)) < 2.1
        return np.where(rv, mi(s, 'river'), m), np.where(rv, 1600, i)
    G = lambda x, z, up=0: ground(None, np.array(float(x)), np.array(float(z)), hf, up)
    C = G(-1, 32); H4 = [(-34, 62), (30.5, 66), (-18.5, 19), (17, 16)]
    def block(p, w, h, d, m='wall', roof='roof', yaw=0, lit=False):
        R = rot(yaw); p = np.array(p); s.box(m, p + [0, h/2, 0], (w/2, h/2+.3, d/2), 0, R)
        for g in (-1, 1): s.box(roof, p + R @ np.array([0, h + d*.18, g*d*.26]), (w/2+.15, .06, d*.34), 0, R @ rot(0, 34*g), axis=(1, 0, 0))
        for k in np.arange(-w/2+.5, w/2-.2, .75):
            for y in np.arange(.7, h-.2, .95): s.box('lit' if lit else 'dark', p + R @ np.array([k, y, -d/2]), (.17, .26, .03), 0, R)
    block(C + [0, 0, 0], 6.2, 2.9, 2.8, 'trim', 'cross', lit=True); block(C + [4.6, 0, .8], 3.2, 2.0, 2.4, 'trim', 'cross', lit=True); s.box('trim', C + [0, 3.6, 0], (.5, .9, .5)); s.cap('cross', C + [0, 4.4, 0], C + [0, 5.7, 0], .75, .03)
    for k, (x, z) in enumerate(H4):
        p = G(x, z); u = 1 if z > 40 else .62; block(p, 5.2*u, 4.2*u, 2.8*u, 'siding'); block(p + [4.4*u, 0, .5], 3.4*u, 2.7*u, 2.4*u, 'siding'); block(p + [-4*u, 0, .2], 2.4*u, 2.2*u, 2*u, 'wall')
    c = camera((0, 21, -17), (0, 1.5, 33), W, H, 58, .52); sun = (-.7, .55, -.35)
    b = render(s, c, W, H, [(sun, .75, 10)], amb=.34, far=200); land(b, c, hf, (-90, 90, -14, 110), .3, mf, sun, mats=s.mats, hatch='field')
    r = np.random.default_rng(5); balls = []; near = [(-1, 32), *H4]
    # hedgerows along the field edges
    x = r.uniform(-58, 58, 9000); z = r.uniform(-6, 72, 9000); _i, e = cells(x, z); ok = (e < .55) & (np.abs(x-riverx(z)) > 3) & (noise(300, 300, 14, 3)[(z*3+30).astype(int), (x*2+130).astype(int)] > -.35)
    for q in near: ok &= (x-q[0]-1)**2/60 + (z-q[1])**2/14 > 1
    for a, d in list(zip(x[ok], z[ok]))[:620]: k = r.uniform(.45, .95); balls.append((*G(a, d, k*.7), k))
    for q in near[1:]:
        for _ in range(12): a, k = r.uniform(0, 6.28), r.uniform(.8, 1.4); balls.append((*G(q[0] + 7*math.cos(a), q[1] + 1 + 3.2*abs(math.sin(a)), k*.7), k))
    for i, q in enumerate(balls): splat(b, c, [q], mi(s, 'leafdk' if i % 3 else 'leaf'), sun, .72, uid=i % 7)
    sky(b, mi(s, 'sky'), 0, .25, 4, .08)
    # four roads. Each one stops at the gate, not on the roof.
    roads = []; mids = [[(-27, 53), (-21, 55), (-15, 45), (-9, 38)], [(23, 58), (15, 57), (12, 46), (10, 37)], [(-15.5, 23), (-13, 26), (-9, 21), (-6, 27)], [(12, 19), (13.5, 23), (7, 23), (5, 27)]]
    from scipy.interpolate import splprep, splev
    for q, m in zip(H4, mids):
        k = 1 if q[1] > 40 else -1; st = (q[0] + (3.5 if q[0] < 0 else -3.5), q[1] - 2.6 if q[1] > 40 else q[1] + 2.4); en = ((-5.2 if q[0] < 0 else 6.6), 31.6) if k > 0 else (-1 + (-1.6 if q[0] < 0 else 3.0), 29.6); pp_ = np.array([st, *m, en]); t, _ = splprep(pp_.T, s=0); u = np.array(splev(np.linspace(0, 1, 60), t)); w, _d = project(c, ground(None, u[0], u[1], hf, .12)); w = w*W0/W
        roads.append('M' + 'L'.join(f'{a:.1f} {d:.1f}' for a, d in w))
    over = ''.join(f'<path d="{d}" fill="none" stroke="#fdf3de" stroke-width="9" stroke-linecap="round" opacity=".85"/>' for d in roads) + ''.join(f'<path class="rd" style="animation-delay:{.5+.6*i:.1f}s" pathLength="1" d="{d}" fill="none" stroke="#a63e1b" stroke-width="4.6" stroke-linecap="round"/>' for i, d in enumerate(roads))
    over += '<style>.rd{stroke-dasharray:1.02;stroke-dashoffset:0;animation:rd 1.7s ease both}@keyframes rd{from{stroke-dashoffset:1.02}to{stroke-dashoffset:0}}</style>'
    g = px(c, G(-1, 32, 11), W); return finish(b, s, W, H, 'p05', 'A river valley seen from the air. Four hospitals stand far out at its corners, and a long winding road runs from each to one new building in the middle.', cam=c, over=over + butterfly(g[0]+190, g[1]+10, 84, 24, .6))


def bigwindow(s, z, x0, x1, y0=.55, y1=3.3, cols=7, rows=4, L=-9, R=9, m='wall'):
    wall(s, m, 'z', z, L, R, 0, 4.2, [(x0, x1, y0, y1, cols, rows)]); s.box('trim', ((x0+x1)/2, y0-.05, z-.14), ((x1-x0)/2+.1, .03, .14))


GT = lambda z: ((-5.2, z, 5.6, 1.9), (6.0, z+2, 6.2, 2.1), (-10, z+7, 6, 2.4), (11, z+6, 6, 2.6), (1.4, z+16, 5, 2.2), (-3.0, z+18, 5, 2.4))
def trunks(s, z=9):
    for x, q, h, w in GT(z): s.cap('darkwood', (x, -2.6, q), (x+.1, h*.55, q), .035*h, .018*h); s.cap('darkwood', (x+.1, h*.4, q), (x+.7, h*.68, q), .016*h, .008*h)


def garden(b, c, s, sun, seed=1, z=9):
    """what the big window looks out on"""
    hf = lambda x, q: -.9 + .4*np.sin(x*.12+1) + np.clip((q-20)/30, 0, 1)*(4 + 2*np.sin(x*.06+.8))
    land(b, c, hf, (-60, 60, 3, 75), .25, lambda x, q, y: (np.where(q > 34, mi(s, 'farhill'), np.where(q > 17, mi(s, 'field'), mi(s, 'grass'))), np.where(q > 34, 3, np.where(q > 17, 2, 1))), sun, mats=s.mats)
    for k, (x, q, h, w) in enumerate(GT(z)): splat(b, c, tree((x, -.2, q), h, w, seed+k, 32, .25), mi(s, 'leaf' if k % 2 else 'leaffar'), sun, .86, amb=.5, uid=20+k)
    sky(b, mi(s, 'sky'), 0, .16, seed, .16)


@plate
def door(W, H):
    s = new(); s.box('floor', (0, -.1, -2.9), (9, .1, 6.0), axis=(1, 0, 0)); wall(s, 'wall', 'z', 3.0, -8, 8, 0, 4.2, [(-.75, .75, 0, 2.75), (-3.6, -1.75, .75, 2.75, 4, 3), (1.75, 3.6, .75, 2.75, 4, 3)])
    s.box('trim', (0, .1, 2.89), (.0, .0, .0)); s.box('wood', (1.09, 1.36, 2.42), (.025, 1.34, .55), .003, rot(-35), axis=(0, 1, 0)); s.cap('brass', (1.31, 1.2, 1.98), (1.23, 1.2, 1.93), .025); s.box('stone', (0, -.12, 4.2), (1.5, .1, 1.3), axis=(0, 0, 1));
    # Jack on the sill, half turned to go
    pp.figure(s, (.02, 0, 2.95), 12, pp.stand(lean=.02, wrl=(.10, .98, .27), ell=(.27, 1.10, .02), wrr=(-.10, .98, .27), elr=(-.27, 1.10, .02), hal=(.03, .955, .31), har=(-.03, .955, .31), gl='cup', gr='cup', anl=(.13, .08, -.16), knl=(.12, .5, -.02), anr=(-.12, .08, .10), knr=(-.12, .5, .09)), top='jacket', hair='hairgrey', style='curly', beard=True, build=1.2, belly=.075, headturn=-62, nod=6)
    q = np.array([.02, .93, 2.95]) + rot(12) @ np.array([0, 0, -.345]); s.group(.02); s.ell('bookg', q, (.105, .045, .075), rot(12, 25)); s.ell('bookg', q + [0, -.035, -.045], (.075, .010, .055), rot(12, 25)); s.end()   # his cap, turned in his hands
    # she comes across the floor to him with her hand out
    pp.figure(s, (-1.55, 0, 1.05), 212, pp.stand(lean=.05, wrr=(-.17, 1.13, .50), elr=(-.24, 1.13, .22), har=(-.16, 1.15, .62), gr='open', wrl=(.22, .90, .10), hem=(0, .16, .02), anl=(.11, .08, .14), anr=(-.10, .08, -.16)), top='blue', skirt='grey', style='bob', hair='hairred', build=.95)
    table(s, (2.35, 0, 1.5), .55, .4, .74, 'wood'); mug(s, (2.2, .752, 1.45)); mug(s, (2.5, .752, 1.55), yaw=150); chair(s, (3.15, 0, 1.4), 70); chair(s, (-3.4, 0, 1.9), -30)
    s.cyl('stone', (-2.65, 0, 2.55), (-2.65, .42, 2.55), .2)
    c = camera((-.15, 1.62, -3.9), (0, 1.22, 3), W, H, 58, .5); sun = (.22, .52, .82)
    b = render(s, c, W, H, [(sun, 1.0, 26), ((-.3, .5, -.8), .20, 0)], amb=.36); splat(b, c, [(-2.65+.2*math.cos(k*2.4)*(k % 3)*.6, .55+.09*k, 2.55, .19) for k in range(9)], mi(s, 'leaf'), (.2, .5, -.6), .7, uid=9)
    garden(b, c, s, (.2, .6, -.4), 5); g = px(c, (.98, 2.1, 3.0), W)
    return finish(b, s, W, H, 'p06', 'Seen from inside: a heavy-set man has stopped in a sunlit doorway with his cap in his hands, looking away, and a woman crosses the floor to him with her hand held out.', cam=c, over=butterfly(g[0]+22, g[1]-20, 70, 26, .55))


def pair_at_window(W, H, uid, title, second):
    s = new(); s.box('floor', (0, -.1, -3.9), (12, .1, 6), axis=(1, 0, 0)); trunks(s); bigwindow(s, 2.1, -3.3, 3.3, .62, 3.7, 7, 4)
    table(s, (0, 0, .55), .62, .42, .74)
    for x in (-1, 1): chair(s, (1.02*x, 0, .55), 90*x if x > 0 else -90, 'wood', w=.24)
    if not second:
        pp.figure(s, (-1.0, 0, .55), -88, pp.sit(lean=.13, wrl=(.092, .80, .56), wrr=(-.092, .80, .56), ell=(.25, .76, .26), elr=(-.25, .76, .26), hal=(.078, .808, .66), har=(-.078, .808, .66), gl='cup', gr='cup'), top='jacket', hair='hairgrey', style='curly', beard=True, build=1.2, belly=.075, nod=16, eyes='down', mouth=-.5)
        pp.figure(s, (1.0, 0, .55), 88, pp.sit(lean=.12, wrl=(.12, .79, .50), ell=(.23, .75, .24), wrr=(-.13, .79, .60), elr=(-.23, .76, .28), hem=(0, .20, .40)), top='blue', hair='hairred', style='bob', build=.95, nod=4, mouth=.5)
        mug(s, (-.335, .752, .55), .046, .10, 90); mug(s, (.20, .752, .42), yaw=30); s.box('paper', (.26, .748, .72), (.105, .002, .14), 0, rot(70))
    else:   # ten years on. He sits up; she leans back, laughing; the coat is over the chair.
        pp.figure(s, (-1.0, 0, .55), -80, pp.sit(lean=-.01, wrl=(.13, .80, .46), ell=(.25, .76, .18), wrr=(-.26, 1.06, .40), elr=(-.27, .80, .24), har=(-.256, 1.155, .458), gr='open', hal=(.10, .81, .56)), top='jacket', hair='hairgrey', style='curly', beard=True, build=1.02, belly=.0, nod=-4, mouth=1)
        pp.figure(s, (1.0, 0, .55), 80, pp.sit(lean=-.03, wrl=(.10, .80, .48), ell=(.23, .77, .20), wrr=(-.12, .62, .30), elr=(-.24, .78, .08)), top='blue', hair='hairdark', style='bun', build=.94, nod=-6, mouth=1)
        s.group(.03); s.cap('coat', (1.30, .95, .36), (1.30, .95, .74), .045, axis=(0, 1, 0)); s.box('coat', (1.33, .66, .55), (.02, .28, .19), .02, rot(0, 0, 4), axis=(0, 0, 1)); s.end()
        mug(s, (-.26, .752, .38), yaw=200); mug(s, (.24, .752, .42), yaw=30)
        s.cyl('wood', (4.15, 2.45, 2.02), (4.15, 2.45, 1.92), .30); s.cyl('paper', (4.15, 2.45, 1.95), (4.15, 2.45, 1.905), .25); s.cap('dark', (4.15, 2.45, 1.89), (4.15, 2.63, 1.89), .010); s.cap('dark', (4.15, 2.45, 1.89), (4.26, 2.39, 1.89), .012)
    s.cyl('stone', (-3.05, 0, 1.5), (-3.05, .40, 1.5), .19)
    c = camera((0, 1.46, -4.0), (0, 1.18, 1), W, H, 57, .5); sun = (-.42 if not second else .42, .62, .66)
    b = render(s, c, W, H, [(sun, .95, 26), ((-.2, .45, -.9), .30, 0)], amb=.36)
    splat(b, c, [(-3.05+.16*math.cos(k*2.4)*(k % 3), .5+.10*k, 1.5, .17) for k in range(9)], mi(s, 'leaf'), (.2, .5, -.6), .7, uid=9); garden(b, c, s, (-.3, .6, -.5), 5 if not second else 8)
    over = steam(*(px(c, (-.335 if not second else -.26, .87, .5), W)), 84) + steam(*(px(c, (.22, .87, .42), W)), 84, 2)
    g = px(c, (.95, 2.12, 2.0), W); over += butterfly(g[0], g[1], 78, 24, .55)
    if second: over += butterfly(g[0]-330, g[1]-28, 58, -18, .5, 2.9) + butterfly(g[0]+250, g[1]+52, 48, 30, .5, 3.9)
    return finish(b, s, W, H, uid, title, cam=c, over=over)


@plate
def window(W, H): return pair_at_window(W, H, 'p07', 'A great window full of trees and sun. In front of it a heavy-set man and a woman sit across a small table from each other over coffee.', False)


@plate
def team(W, H):
    s = new(); s.box('floor', (0, -.1, -2.6), (12, .1, 6), axis=(1, 0, 0)); trunks(s); bigwindow(s, 3.4, -1.0, 4.6, .62, 3.4, 6, 4); s.box('wood', (-2.9, 1.0, 3.15), (.95, 1.0, .17))
    for k in range(3):
        y = .16 + k*.62; s.box('dark', (-2.9, y+.27, 2.99), (.88, .26, .03)); x = -3.74; r = np.random.default_rng(k+3)
        while x < -2.1: w = r.uniform(.02, .045); h = r.uniform(.15, .22); s.box(['bookr', 'bookb', 'bookg', 'darkwood'][r.integers(4)], (x+w, y+.02+h, 2.96), (w*.95, h, .06), .002, axis=(1, 0, 0)); x += 2*w + (.1 if r.random() < .12 else 0)
    s.cyl('cushion', (0, -.02, 1.15), (0, .008, 1.15), 2.05, axis=(0, 0, 1))
    J = dict(top='jacket', hair='hairgrey', style='curly', beard=True, build=1.18, belly=.06)
    # Jack, with his coffee. Dr. Guest has the chair beside him.
    chair(s, (-1.52, 0, .55), -66, 'wood', arms=True, w=.29, seat='cushion')
    pp.figure(s, (-1.48, 0, .53), -64, pp.sit(lean=.03, wrr=(-.092, .74, .36), elr=(-.29, .75, .06), har=(-.078, .752, .46), gl='cup', gr='cup', wrl=(.092, .73, .36), ell=(.29, .75, .06), hal=(.078, .742, .46), anl=(.17, .08, .40), anr=(-.17, .08, .54)), nod=2, mouth=.2, **J)
    mug(s, np.array([-1.48, .70, .53]) + rot(-64) @ np.array([0, 0, -.455]), .044, .10, 60)
    chair(s, (-.98, 0, 1.92), -14, 'wood')
    pp.figure(s, (-.96, 0, 1.90), -16, pp.sit(lean=.10, wrl=(.09, .68, .38), wrr=(-.07, .69, .40), ell=(.25, .74, .15), elr=(-.25, .74, .15), hal=(-.02, .67, .43), har=(.03, .66, .43), anl=(.09, .08, .30), anr=(-.12, .08, .50)), top='coat', coat=True, hair='hairdark', style='bun', build=.94, collar='blue', headturn=32, nod=4, mouth=.7)
    # two students: one listens, one writes
    for x, z, a, ht, t, h_, st, ey, nd in ((.02, 2.28, 3, 24, 'rust', 'hairred', 'bob', 'open', 2), (1.02, 1.98, 30, 6, 'blue', 'hairdark', 'curly', 'down', 20)):
        chair(s, (x, 0, z+.02), a, 'wood'); wr = ey == 'down'
        pp.figure(s, (x, 0, z), a, pp.sit(lean=.10 if wr else .02, wrl=(.13, .72, .34), wrr=(-.06, .76, .36) if wr else (-.13, .70, .35), ell=(.25, .75, .10), elr=(-.25, .75, .10), har=(-.01, .74, .44) if wr else (-.08, .67, .42), hal=(.05, .70, .41), gr='grip' if wr else 'rest', anl=(.13, .08, .36), anr=(-.13, .08, .48)), top=t, hair=h_, style=st, build=.97, headturn=ht, nod=nd, eyes=ey, mouth=.4)
        R = rot(a); q = np.array([x, .715 if wr else .69, z]) + R @ np.array([.0, 0, -.45]); Rb = R @ rot(0, 16); s.box('bookb', q - [0, .008, 0], (.125, .006, .088), 0, Rb); s.box('paper', q, (.118, .006, .080), 0, Rb)
        if wr: s.cap('wood', q + R @ np.array([.030, .008, .050]), q + R @ np.array([.048, .165, .120]), .006)      # the pen, behind her hand
    # Dr. Perkins leans in, one hand open
    chair(s, (1.60, 0, .55), 68, 'wood', arms=True, w=.29, seat='cushion')
    pp.figure(s, (1.55, 0, .53), 66, pp.sit(lean=.17, wrl=(.10, .67, .45), ell=(.24, .72, .22), hal=(.02, .63, .50), wrr=(-.16, .86, .52), elr=(-.25, .73, .26), har=(-.12, .90, .62), gr='open', anl=(.16, .08, .50), anr=(-.15, .08, .38)), top='coat', coat=True, hair='hairgrey', style='short', glasses=True, collar='blue', mouth=.6)
    c = camera((0, 1.60, -3.55), (0, .80, 1.3), W, H, 56, .49)
    b = render(s, c, W, H, [((.35, .62, .62), .75, 24), ((-.35, .55, -.8), .42, 0)], amb=.38); garden(b, c, s, (-.3, .6, -.5), 9); g = px(c, (3.0, 1.9, 3.3), W)
    return finish(b, s, W, H, 'p08', 'A heavy-set man and an older doctor in a white coat sit across a round rug at the same height. The younger doctor has the chair beside him, and two students complete the circle.', cam=c, over=butterfly(g[0], g[1], 72, 24, .55) + steam(*px(c, np.array([-1.48, .82, .53]) + rot(-64) @ np.array([0, 0, -.455]), W), 60))


@plate
def whotheyare(W, H):
    s = new(); s.box('floor', (0, -.1, 3), (9, .1, 14), axis=(1, 0, 0)); s.box('trim', (0, 3.35, 3), (9, .05, 14), axis=(1, 0, 0))
    wall(s, 'wall', 'x', 1.75, -4, 11, 0, 3.4, [(-1.6, -.2, .7, 2.75, 3, 4), (.9, 2.3, .7, 2.75, 3, 4), (3.4, 4.8, .7, 2.75, 3, 4), (5.9, 7.3, .7, 2.75, 3, 4), (8.4, 9.8, .7, 2.75, 3, 4)])
    wall(s, 'wall', 'x', -1.75, -4, 11, 0, 3.4, [(1.1, 2.1, 0, 2.3), (6.0, 7.0, 0, 2.3)]); s.box('wood', (-1.80, 1.14, 1.6), (.03, 1.13, .49), axis=(0, 1, 0)); s.box('wood', (-1.80, 1.14, 6.5), (.03, 1.13, .49), axis=(0, 1, 0))
    wall(s, 'wall', 'z', 11, -1.8, 1.8, 0, 3.4, [(-.8, .8, 0, 2.6, 2, 1)])
    # the peg rail again, and this time every peg is empty
    s.box('wood', (-1.63, 1.75, 3.9), (.018, .05, .75)); [s.cap('brass', (-1.60, 1.74, z), (-1.53, 1.79, z), .012) for z in (3.3, 3.7, 4.1, 4.5)]
    walkA = dict(anl=(.10, .10, .26), knl=(.10, .53, .20), anr=(-.10, .16, -.30), knr=(-.10, .50, -.02), wrl=(.24, .90, -.14), ell=(.25, 1.13, -.10), wrr=(-.24, .93, .20), elr=(-.25, 1.12, .0), tol=(.10, .10, .42), tor=(-.10, .06, -.16))
    walkB = dict(anr=(-.10, .10, .26), knr=(-.10, .53, .20), anl=(.10, .16, -.30), knl=(.10, .50, -.02), wrr=(-.22, .90, -.12), elr=(-.24, 1.13, -.08), wrl=(.16, 1.12, .22), ell=(.24, 1.12, .0), tor=(-.10, .10, .42), tol=(.10, .06, -.16))
    pp.figure(s, (-.48, 0, 2.0), 176, pp.stand(lean=.02, **walkA), top='coat', coat=True, hair='hairgrey', style='short', glasses=True, headturn=42, size=1.05)
    pp.figure(s, (.46, 0, 2.12), 184, pp.stand(lean=.02, **walkB), top='coat', coat=True, hair='hairdark', style='bun', build=.93, headturn=-40, size=.97)
    s.box('bookb', (.36, 1.08, 2.36), (.11, .15, .02), .004, rot(10, -20))
    c = camera((0, 1.55, -2.7), (0, 1.0, 4), W, H, 65, .49); b = render(s, c, W, H, [((.72, .55, .12), .95, 24), ((-.2, .4, -.9), .26, 0)], amb=.38)
    garden(b, c, s, (.5, .6, -.3), 12, 14); g = px(c, (.05, 2.35, 3.4), W)
    return finish(b, s, W, H, 'p09', 'Two doctors in white coats, an older man and a younger woman, walk away down a sunlit corridor, turned toward each other in talk. Every peg on the coat rail is empty.', cam=c, over=butterfly(g[0], g[1], 64, 10, .7))


def valley(kind):
    def rv(z): return 16*np.sin(z*.030+.4)*np.clip(z/60, .3, 1) + 14
    def hf(x, z):
        far = np.clip((z-95)/70, 0, 1.5)**1.2*(17 + 8*np.sin(x*.026+.7) + 4*np.sin(x*.06+2)); r = np.clip(np.abs(x-rv(z))/16, 0, 1); h = 1.1*np.sin(x*.08+1)*np.cos(z*.07) + .5*np.sin(x*.19+z*.1) + 1.4; r = np.where(z > 92, np.clip(r + (z-92)/14, 0, 1), r); return h*r + far
    return rv, hf


@plate
def place(W, H):
    s = new(); rv, h0 = valley(0)
    hf = lambda x, z: h0(x, z)*np.clip((np.abs(x)/34)**2 + ((z-34)/18)**2 - .25, 0, 1) + 1.6*np.clip(1.25-(np.abs(x)/34)**2 - ((z-34)/18)**2, 0, 1)
    wins, big = [], []
    def hall(x, z, w, h, d, wing=0):
        y = float(hf(np.array(float(x)), np.array(float(z)))); p = np.array([x, y, z]); s.box('trim', p + [0, h/2, 0], (w/2, h/2+.5, d/2), axis=(0, 1, 0)); s.box('stone', p + [0, .3, 0], (w/2+.12, .35, d/2+.12))
        for g in (-1, 1): s.box('roof', p + [0, h + d*.17, g*d*.26], (w/2+.35, .10, d*.33), 0, rot(0, 33*g), axis=(1, 0, 0))
        n = int(w/1.7); 
        for k in range(n):
            u = -w/2 + w*(k+.5)/n
            for j in range(int(h/2.2)):
                if abs(u) < 1.3 and j == 0 and wing: continue
                q = p + [u, 1.45 + 2.15*j, -d/2]; s.box('trim', q, (.50, .74, .06)); (None if wing and abs(u) < 1.95 else wins.append(q - [0, 0, .09])); s.box('lit', q - [0, 0, .05], (.38, .62, .04)); s.box('trim', q - [0, 0, .08], (.03, .62, .03)); s.box('trim', q - [0, 0, .08], (.38, .03, .03))
        if wing:
            s.box('trim', p + [0, h/2+.3, -d/2-.5], (1.9, h/2+.6, .5)); 
            for g in (-1, 1): s.box('roof', p + [g*1.05, h+1.45, -d/2-.3], (1.25, .08, .95), 0, rot(0, 0, -33*g), axis=(0, 0, 1))
            big.append(p + [0, h*.62, -d/2-1.05]); s.box('lit', p + [0, h*.62, -d/2-1.02], (1.15, 1.55, .03)); [s.box('trim', p + [u, h*.62, -d/2-1.06], (.035, 1.55, .03)) for u in (-.4, .4)]; [s.box('trim', p + [0, h*.62+u, -d/2-1.06], (1.15, .035, .03)) for u in (-.5, .5)]; s.box('wood', p + [0, 1.05, -d/2-1.02], (.62, 1.1, .05))
            for u in (-w*.33, w*.33): s.box('stone', p + [u, h+2.2, .3], (.35, .9, .35))
        return p
    A = hall(-13, 36, 19, 6.8, 7, 1); B = hall(13.5, 40, 15, 4.8, 6.5, 1); hall(-27, 41, 7, 3.6, 5); hall(25.5, 45, 6, 3.2, 4.5)
    c = camera((0, 9.5, -14), (0, 7.2, 40), W, H, 62, .53); sun = (.55, .38, .45); fr = (-.35, .6, -.7)
    b = render(s, c, W, H, [(fr, .55, 8)], amb=.36, far=200)
    def mf(x, z, y):
        i, e = cells(x*.8, z*.62); path_ = np.abs(x - 2.5*np.sin(z*.16) - .1*(z-10)) < (.55 + .012*z); path_ &= z < 31; yard = (z > 8) & (z < 62) & (np.abs(x) < 46)
        m = np.where(z > 104, mi(s, 'farhill'), np.where(yard, mi(s, 'turf'), np.where(i % 2, mi(s, 'field'), mi(s, 'field2')))); f = np.where(z > 104, 1500, np.where(yard, 1400, i)); riv = (np.abs(x - rv(z)) < 3.6) & (z > 62) & (z < 100)
        m = np.where(riv, mi(s, 'river'), np.where(path_, mi(s, 'road'), m)); return m, np.where(riv, 1600, np.where(path_, 1700, f))
    land(b, c, hf, (-190, 190, -4, 210), .6, mf, (-.5, .5, -.3), mats=s.mats)
    r = np.random.default_rng(8); G = lambda x, z: float(hf(np.array(float(x)), np.array(float(z)))); T = [(-36, 38, 11, 4.2), (-20.5, 47, 11, 4), (2.2, 48, 12, 4.2), (34, 43, 11, 4.4), (-31, 27, 8, 3.2), (24, 29, 6.5, 2.7), (-2, 60, 9, 4), (42, 52, 12, 5), (-46, 50, 12, 5), (15, 58, 10, 4)]
    for k, (x, z, h, w) in enumerate(T): splat(b, c, tree((x, G(x, z), z), h, w, k+40, 34, .18), mi(s, 'leaf' if k % 2 else 'leafdk'), (-.6, .55, -.45), .76, uid=30+k)
    for k in range(230):
        x, z = r.uniform(-120, 120), r.uniform(63, 128)
        if abs(x-rv(z)) > 6: q = r.uniform(.9, 2.3); splat(b, c, [(x, G(x, z)+q*.6, z, q)], mi(s, 'leaffar'), (-.6, .55, -.45), .82, uid=k % 9)
    for k, (x, z) in enumerate(((-17, 30.5), (-9, 30.5), (9.5, 35), (17.5, 35), (-21, 31), (21, 36))): splat(b, c, [(x+q*.8, G(x, z)+.5, z, .72) for q in range(-1, 2)], mi(s, 'leafdk'), (-.6, .55, -.45), .72, uid=60+k)
    splat(b, c, tree((-13.5, G(-13.5, 9), 9), 17, 5.2, 71, 60, .42), mi(s, 'leafdk'), (-.4, .6, -.4), .66, uid=80)
    # One lamp by the school's front door. A breath. Then the rest, and the two great windows last.
    first = min(range(len(wins)), key=lambda i: np.linalg.norm(wins[i] - (A + [2.9, 1.4, -3.5]))); rest = [i for i in np.random.default_rng(21).permutation(len(wins)) if i != first]
    when = [(wins[first], 1.4)] + [(wins[i], 2.35 + 3.3*(q/len(rest))**.72) for q, i in enumerate(rest)] + [(big[1], 5.75, 2.4), (big[0], 6.25, 2.4)]
    lights = lamplight(b, s, c, W, H, when)
    sky(b, mi(s, 'sky'), .0, .5, 11, .22); t = [px(c, (-13.5 + q, G(-13.5, 9) + y, 9), W) for q, y in ((-.35, 0), (-.18, 7.6), (.18, 7.6), (.38, 0))]
    trunk = '<path d="M' + 'L'.join(f'{a:.0f} {d:.0f}' for a, d in t) + 'z" fill="#6b4a2c" stroke="#35281a" stroke-width="1.6"/>'
    return finish(b, s, W, H, 'p10', 'Dusk in a wide valley. A medical school and a teaching hospital stand side by side among trees and a path leads up to them. Their windows are dark, and come alight one by one.', cam=c, over=lights + butterfly(1130, 150, 92, 24, .6) + butterfly(1420, 236, 54, -20, .5, 2.9) + butterfly(770, 214, 46, 32, .5, 3.9))


@plate
def tenyears(W, H):
    s = new(); rv, h0 = valley(1); top = 24.
    ridge = lambda x: top + .25*x + .16*np.sin(x*.7+.3) + .035*np.sin(x*2.3)
    hf = lambda x, z: np.where(z < 6.5, ridge(x) - np.clip(z-1.6, 0, 9)**1.6*1.1 - np.clip(-z-1.0, 0, 9)*.35 + .05*np.sin(x*5+z*3), h0(x, z-6))
    f = (-.62, float(ridge(-.62)) + .02, .3); gy = lambda x: float(ridge(x)) - f[1]
    # Jack, lighter, going uphill: weight over the front foot, back heel just lifting, arms easy
    g_ = lambda d: float(ridge(f[0] + d)) - f[1]
    pp.figure(s, f, -80, pp.stand(pel=(0, .945, .03), neck=(0, 1.455, .105), head=(0, 1.612, .150), knl=(.09, .575, .31), anl=(.09, .09 + g_(.33), .33), tol=(.09, .075 + g_(.50), .50), knr=(-.09, .485, -.085), anr=(-.09, .175 + g_(-.40), -.40), tor=(-.09, .055 + g_(-.27), -.27), elr=(-.25, 1.145, .055), wrr=(-.225, .975, .285), ell=(.25, 1.135, -.125), wrl=(.25, .895, -.215)), top='jacket', hair='hairgrey', style='curly', beard=True, build=1.02, nod=-8, mouth=.8)
    for x, z, r in ((-2.7, .9, .34), (-3.15, .6, .24), (3.7, -.75, .20)): s.group(.05); s.ell('stone', (x, float(ridge(x))+r*.12, z), (r, r*.62, r*.8), rot(x*40, 0, 14)); s.ell('stone', (x+r*.5, float(ridge(x))+r*.05, z-.1), (r*.7, r*.46, r*.6), rot(x*70)); s.end()
    tx = -5.2; ty = float(ridge(tx)); s.group(.12); s.cap('darkwood', (tx, ty-.2, .9), (tx+.18, ty+2.1, .9), .24, .16); s.cap('darkwood', (tx+.18, ty+2.1, .9), (tx+1.35, ty+3.3, .8), .13, .06); s.cap('darkwood', (tx+.18, ty+2.1, .9), (tx-.5, ty+3.6, .9), .14, .07); s.end()
    c = camera((.45, ridge(0)+1.6, -4.6), (.45, ridge(0)+.66, 2), W, H, 63, .47); sun = (-.45, .62, -.55); b = render(s, c, W, H, [(sun, .85, 10)], amb=.34, far=100)
    def mf(x, z, y):
        i, e = cells(x*.45, z*.45); n = z < 6.5; m = np.where(z > 101, mi(s, 'farhill'), np.where(i % 3 == 0, mi(s, 'field2'), np.where(i % 3 == 1, mi(s, 'field'), mi(s, 'grass')))); riv = (np.abs(x-rv(z-6)) < 4.2) & (z > 6.5) & (z < 104); m = np.where(riv, mi(s, 'river'), m); tr = np.abs(z-.15-.1*np.sin(x*2)) < .55
        return np.where(n, np.where(tr, mi(s, 'road'), mi(s, 'turf')), m), np.where(n, np.where(tr, 1700, 1701), np.where(riv, 1600, np.where(z > 101, 1500, i)))
    X = land(b, c, hf, (-200, 200, -5, 230), .25, mf, (-.6, .5, -.3), mats=s.mats); r = np.random.default_rng(6); G = lambda x, z: float(hf(np.array(float(x)), np.array(float(z))))
    for k in range(330):
        x, z = r.uniform(-110, 120), r.uniform(26, 125)
        if abs(x-rv(z-6)) > 6: q = r.uniform(.8, 2.0); splat(b, c, [(x, G(x, z)+q*.6, z, q)], mi(s, ['leaffar', 'autumn2', 'leaffar', 'autumn'][k % 4]), sun, .84, uid=k % 9)
    A = [(tx + r.uniform(-1.6, 3.0), ty + 3.1 + r.normal(0, .55), .9 + r.normal(0, .5), r.uniform(.22, .46)) for _ in range(64)]
    splat(b, c, A[:36], mi(s, 'autumn'), sun, .78, uid=81); splat(b, c, A[36:], mi(s, 'autumn2'), sun, .9, uid=82)
    for k, x in enumerate((-4.6, -3.4, -2.2)): splat(b, c, hedge((x-.5, float(ridge(x-.5))+.12, .9), (x+.6, float(ridge(x+.6))+.12, 1.0), .24, 8, k), mi(s, 'autumn' if k % 2 else 'autumn2'), sun, .8, uid=83+k)
    sky(b, mi(s, 'sky'), .0, .34, 15, .24)
    return finish(b, s, W, H, 'p11', 'Autumn, high above the river. The same man, lighter and upright, walks uphill along the ridge.', cam=c, over=butterfly(1190, 250, 104, 30, .6) + butterfly(1420, 170, 62, 12, .5, 2.9) + butterfly(1330, 380, 50, 38, .5, 3.9))


@plate
def howheknows(W, H): return pair_at_window(W, H, 'p12', 'The same great window ten years on. The same man, lighter, tells a story with one hand in the air; the doctor sits across from him, her white coat hung over her chair.', True)


if __name__ == '__main__':
    mode = sys.argv[1]; out = OUT; W, H = (1920, 820) if mode == 'full' else (960, 410); SCALE[0] = W/1920
    if mode == 'draft': import tempfile; out = os.path.join(tempfile.gettempdir(), 'plates-draft'); os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or list(P):
        t = time.time(); d, fx = P[n](W, H); open(f'{out}/{n}.svg', 'w').write(d); open(f'{out}/{n}.fx.svg', 'w').write(fx); print(n, f'{time.time()-t:.1f}s', len(d)//1024, 'KB', flush=True)
