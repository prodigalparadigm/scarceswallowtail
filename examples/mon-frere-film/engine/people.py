"""Figures. Built from joints, never from a person: nobody here is anyone."""
import numpy as np, math
from scene import rot, unit
V = lambda *a: np.array(a, float)


def mats(s):
    s.mat('skin', '#e9bd8d', 1.12, sp=.66, cross=.45, wash=.6, emit=.07); s.mat('hand', '#e9bd8d', 1.12, kind=2, wash=.6, emit=.07, edge=1.15)
    s.mat('hairdark', '#4a3423', .34, sp=.68, wash=.75); s.mat('hairgrey', '#a79c8a', .62, sp=.68, wash=.6)
    s.mat('hairred', '#8a5530', .45, sp=.68, wash=.7)
    s.mat('jacket', '#d2902f', .66, sp=.9, bump=.30, wash=.8); s.mat('blue', '#4f6b86', .48, sp=.9, bump=.24, wash=.75)
    s.mat('coat', '#fbf3e2', .97, sp=1.0, bump=.24, cross=.8, wash=.6); s.mat('shirt', '#f1e4c8', .85, sp=.9, bump=.2, wash=.6)
    s.mat('rust', '#ad5a36', .55, sp=.9, bump=.24, wash=.75); s.mat('grey', '#8b8577', .55, sp=.9, bump=.24, wash=.6)
    s.mat('trouser', '#7a6144', .47, sp=.9, bump=.26, wash=.7); s.mat('boot', '#5b3f28', .34, sp=.7, wash=.8)


def figure(s, at, face, pose, top='jacket', leg='trouser', hair='hairdark', style='short', build=1., belly=0., size=1.,
           coat=False, skirt=None, beard=False, collar='shirt', headturn=0, nod=0, tilt=0, glasses=False, shoe='boot', eyes='open', mouth=0., old=False, headR=None):
    """at: ground/pelvis-plan origin, face: yaw in degrees (0 looks toward -z, the viewer).
    pose: joints in body space, x to the figure's left, y up, z forward."""
    R = rot(face)
    def w(p): return np.array(at, float) + R @ (V(p[0], p[1], -p[2])*size)
    J = {k: v if isinstance(v, str) else w(v) for k, v in pose.items()}; b = build; z = size
    up = unit(J['neck'] - J['pel']); side = R @ V(1, 0, 0); fwd = R @ V(0, 0, -1); f2 = unit(np.cross(side, up)); f2 = f2 if f2 @ fwd > 0 else -f2
    # ---- the clothes are cut, not blown: square at the shoulder, flat at the hem
    sit_ = abs(unit((J['knl']+J['knr'])/2 - J['pel'])[1]) < .5; bw = b**.75
    shl, shr = J['neck'] - up*.086*z + side*.186*bw*z, J['neck'] - up*.086*z - side*.186*bw*z
    chest = J['neck'] - up*.20*z; wa = J['neck'] + (J['pel'] - J['neck'])*.66
    T = np.stack([side, up, f2], 1); bias = unit(up + .22*side)
    s.group(.035*z)
    s.cut(top, J['neck'] - up*.030*z, wa, .178*bw*z, .108*bw*z, .90, .050*z, side, axis=bias)                      # yoke to waist
    hem = J['pel'] - up*(.035 if sit_ else .085)*z
    if coat and not skirt and not sit_: s.cut(top, wa + up*.07*z, J['pel'] + (lambda d: d - f2*(d @ f2)*.7)((J['knl']+J['knr'])/2 - J['pel'])*.88, .160*bw*z, .104*bw*z, 1.24, .016*z, side, axis=bias)
    else: s.cut(top, wa + up*.07*z, hem, .160*bw*z, .110*bw*z, 1.08, .022*z, side, axis=bias)                               # waist to hem
    if belly: s.ell(top, wa - up*.035*z + f2*belly*.42*z, V(.150*bw, .165, .100*bw + belly*.72)*z, T, axis=bias)
    for q in (shl, shr): s.cap(top, J['neck'] - up*.050*z, q, .050*z, .056*z*bw, axis=bias)
    s.cap(top, J['neck'] - up*.06*z, J['neck'] + up*.004*z, .072*z*bw, .058*z, axis=up)
    s.end()
    for q, sh in (('l', shl), ('r', shr)):         # sleeves keep their width to the cuff
        sh = J.get('sh'+q, sh); el, wr = J['el'+q], J['wr'+q]; s.group(.018*z)
        s.cap(top, sh, el, .060*z*bw, .055*z*bw, axis=unit(unit(el-sh) + .25*fwd)); s.cone(top, el, wr + (el-wr)*.04, .055*z*bw, .050*z*bw**.5, axis=unit(unit(wr-el) + .25*up)); s.cap(top, el, el + (wr-el)*.02, .055*z*bw); s.end()
    if coat and not skirt and sit_:
        s.group(.03*z)
        if sit_:
            for q, sg in (('l', 1), ('r', -1)):
                kn = J['kn'+q]; hp = J['pel'] + side*.088*sg*z; s.cone(top, hp, hp + (kn-hp)*.74, .100*z*bw, .094*z, axis=unit(unit(kn-hp) + .3*side))
        s.end()
    if skirt:
        hm = J.get('hem', (J['anl'] + J['anr'])/2 + V(0, .10, 0)*z); s.group(.05*z)
        if sit_:
            km = (J['knl']+J['knr'])/2
            for sg in (1, -1): s.cap(skirt, J['pel'] + side*.07*sg*z, km + side*.085*sg*z, .092*z, .082*z, axis=side)
            s.cut(skirt, km + V(0, .03, 0)*z, hm, .165*z, .085*z, 1.12, .02*z, side, axis=side)
        else: s.cut(skirt, J['pel'] + up*.05*z, hm, .148*z*bw, .094*z*bw, 1.55, .050*z, side, axis=unit(side + .25*up))
        s.end()
    else:
        for q, sg in (('l', 1), ('r', -1)):
            hp = J['pel'] + side*.080*sg*z*bw - (0 if sit_ else up*.045*z); kn, an = J['kn'+q], J['an'+q]; hp = kn + (hp-kn)*.22 if coat and not sit_ else hp; s.group(.03*z)   # nothing walks through a coat
            s.cap(leg, hp, kn, .086*z*bw, .070*z*bw, axis=unit(unit(kn-hp) + .3*side)); s.cone(leg, kn, an + V(0, .0, 0), .070*z*bw, .066*z*bw**.5, axis=unit(unit(an-kn) + .3*side)); s.end()
    # seams, drawn on the cloth later: a front edge, and patch pockets on a work jacket
    if top in ('jacket', 'coat', 'rust', 'blue'):
        def on(x, y): return J['neck'] - up*y*z + side*x*z
        L = np.linspace(.055 if not coat else .22, (J['neck'] - hem) @ up/z - .004, 14); s.seams.append(([on(.004, y) for y in L], f2, top, 1.5))
        if coat and not sit_: s.seams.append(([J['pel'] + side*.004*z - up*y*z for y in np.linspace(.09, .36, 8)], f2, top, 1.5))
        if top == 'jacket':
            for sg in (-1, 1):
                x0, x1 = .050*sg, .115*sg; s.seams.append(([on(x0, .185), on(x1, .185), on(x1, .262), on((x0+x1)/2, .275), on(x0, .262), on(x0, .185)], f2, top, 1.15)); s.seams.append(([on(x0, .203), on(x1, .203)], f2, top, .95))
    for q in 'lr':
        t = J.get('to'+q, J['an'+q] + fwd*.165*z - V(0, .035, 0)*z); s.group(.03*z)
        s.cap(shoe, J['an'+q] + V(0, .02, 0)*z, J['an'+q] - V(0, .035, 0)*z, .054*z, .050*z, axis=side); s.cap(shoe, J['an'+q] - V(0, .035, 0)*z, t, .047*z, .044*z, axis=side); s.end()
        # a hand is a mitten: one clean shape and a thumb. No fingers are ever drawn, so none can be wrong.
        # J['gl'], J['gr']: 'rest' (the default), 'cup' round a mug, 'grip' on a pen or under a chin, 'open' held out
        wr, el = J['wr'+q], J['el'+q]; ha = J.get('ha'+q, wr + unit(wr - el)*.10*z); hd = unit(ha - wr); sg = 1 if q == 'l' else -1; how = J.get('g'+q, 'rest')
        dn, ri = max(-(hd @ up), 0)**2, max(hd @ up, 0)**2; flat = 1 - dn - ri; inn = -side*sg; lo = min(1, 2.4*dn)      # an arm that hangs or swings turns its thumb to the front
        td = up if how == 'cup' else flat*(.35*inn + up) + ri*fwd*2 + dn*fwd if how == 'open' else (1-lo)*(flat*(inn + .45*up) + ri*inn) + lo*fwd; td = unit(td - hd*(td @ hd) + 1e-6)
        n = np.cross(hd, td); want = inn if how == 'cup' or (how == 'open' and ri > .5) else (1-lo)*(-up*flat + fwd*ri) + lo*inn; n = n if n @ want > 0 else -n      # the way the palm faces
        ln, cu, sp = dict(rest=(1., .012, .30), cup=(1.0, .024, .0), grip=(.70, .020, .16), open=(1.08, .003, .72))[how]; hz = z*1.06
        w0 = wr; wr = wr + hd*.022*z if how == 'open' else wr      # a hand held out clears its cuff
        A = np.stack([td, n, np.cross(td, n)], 1); mid = wr + hd*.052*hz; tip = wr + hd*.052*hz*(1 + .95*ln) + n*cu*hz; f_ = unit(tip - mid); B = np.stack([unit(td - f_*(td @ f_)), np.cross(f_, unit(td - f_*(td @ f_))), f_], 1)
        s.group(.022*z); s.cap('hand', wr - (hd*.01 if how != 'open' else unit(wr - el)*.045)*z, mid, .026*hz, .030*hz); s.ell('hand', mid, (.039*hz, .025*hz, .046*hz), A); s.ell('hand', tip, (.035*hz, .021*hz, .048*ln*hz), B); s.end()
        t0 = wr + hd*(.044 if how == 'open' else .026)*hz + td*.028*hz + n*.006*hz; t1 = t0 + unit(hd + td*(.35 + sp*1.5))*.036*hz + n*.004*hz; s.group(.010*z); s.cap('hand', t0, t1, .0150*hz, .0145*hz); s.cap('hand', t1, t1 + unit(hd + td*sp*.5)*.024*hz + n*cu*.5*hz, .0145*hz, .0120*hz); s.end()
        wr = w0
        if how == 'open': s.cone(collar if coat else top, wr + (el-wr)*.05, wr - unit(el-wr)*.026*z, .041*z, .039*z, axis=unit(el-wr))      # and the shirt band closes round the wrist
        s.cone(collar if coat else top, wr + (el-wr)*.10, wr - (el-wr)*.015, .044*z if coat else .053*z*bw**.5, .044*z if coat else .053*z*bw**.5, axis=unit(el-wr))
    # ---- head
    HR = R @ rot(headturn, -nod, tilt) if headR is None else R @ headR; hc = J['head']
    def h(x, y, d): return hc + HR @ (V(x, y, -d)*z)
    HA = HR @ unit(V(.75, 1, .35))     # skin is cut on the slant, round the cheek
    s.faces.append((hc, HR, z, eyes, mouth, old or 'grey' in hair, beard, hair, glasses))
    s.group(.02*z)
    s.cap('skin', J['neck'] - up*.02*z, hc - HA*.055*z - (HR @ V(0, 0, -1))*.012*z, .056*z*b**.5, .052*z*b**.5)
    s.ell('skin', h(0, .028, -.008), V(.074, .088, .092)*z, HR, axis=HA)            # skull
    s.ell('skin', h(0, -.040, .026), V(.056, .066, .062)*z*V(b**.4, 1, 1), HR, axis=HA)            # jaw and cheek
    s.ell('skin', h(0, -.088, .058), V(.024, .018, .022)*z, HR, axis=HA)            # chin
    s.cap('skin', h(0, .018, .084), h(0, -.026, .106), .009*z, .014*z)               # nose
    s.cap('skin', h(-.034, .030, .073), h(.034, .030, .073), .012*z)                 # brow
    s.cap('skin', h(-.017, -.058, .083), h(.017, -.058, .083), .008*z)               # lips
    for g in (-1, 1): s.ell('skin', h(.075*g, -.006, -.004), V(.012, .030, .019)*z, HR, axis=HA)
    s.end()
    rng = np.random.default_rng(int(abs(hc[0]*991 + hc[2]*77)) + len(hair)); s.group(.018*z)
    s.ell(hair, h(0, .052, -.028), V(.085, .083, .094)*z, HR, axis=HR @ V(1, 0, 0))
    s.ell(hair, h(0, .005, -.056), V(.080, .080, .062)*z, HR, axis=HR @ V(1, 0, 0))
    if style in ('short', 'curly'):
        for _ in range(26 if style == 'curly' else 16):
            a, e = rng.uniform(0, 6.283), rng.uniform(.15, 1.4); d = V(math.cos(a)*math.cos(e), math.sin(e), math.sin(a)*math.cos(e))
            if d[2] > .35 and d[1] < .72: continue
            s.ell(hair, h(d[0]*.082, .042 + d[1]*.082, -.022 + d[2]*.090), V(1, 1, 1)*rng.uniform(.018, .027)*z, HR, axis=HR @ unit(V(-d[2], .2, d[0])))
    if style == 'bun':
        s.ell(hair, h(0, .100, -.100), V(.058, .054, .052)*z, HR, axis=HR @ V(.6, 1, 0))
        for k in range(6): a = k*1.05; s.ell(hair, h(.030*math.cos(a), .100 + .032*math.sin(a), -.128), V(.027, .020, .020)*z, HR @ rot(0, 0, k*60), axis=HR @ unit(V(math.cos(a), math.sin(a), 0)))
        s.ell(hair, h(.052, .058, .044), V(.036, .034, .044)*z, HR, axis=HR @ V(1, .3, 0)); s.ell(hair, h(-.052, .058, .044), V(.036, .034, .044)*z, HR, axis=HR @ V(-1, .3, 0))
    if style == 'bob':
        for g in (-1, 1): s.ell(hair, h(.068*g, -.02, -.02), V(.026, .085, .062)*z, HR, axis=HR @ V(1, 0, 0)); s.ell(hair, h(.045*g, .068, .045), V(.042, .030, .044)*z, HR, axis=HR @ V(1, 0, 0))
    s.end()
    if beard:
        s.group(.02*z); s.ell(hair, h(0, -.082, .038), V(.057, .046, .054)*z, HR, axis=HR @ V(1, 0, 0))
        for g in (-1, 1): s.ell(hair, h(.056*g, -.042, .022), V(.018, .046, .034)*z, HR, axis=HR @ V(1, 0, 0)); s.cap(hair, h(.028*g, -.050, .082), h(.004*g, -.042, .094), .009*z)
        s.end()
    if collar and not coat:
        for g in (-1, 1): s.box(top, J['neck'] + up*.012*z + side*.045*g*z + f2*.052*z, V(.034, .008, .030)*z, .008*z, T @ rot(25*g, 40, -30*g), axis=side)
    if coat:   # lapels, and the shirt between them
        s.group(.0); s.ell(collar, chest + f2*(.072*bw)*z + up*.085*z, V(.036, .115, .040)*z, T, axis=side); s.end()
        for g in (-1, 1): s.box(top, chest + f2*(.107*bw)*z + up*.075*z + side*.036*g*z, V(.013, .092, .003)*z, .004*z, T @ rot(20*g, -6, -17*g), axis=side)
    return J


def stand(lean=0, **k):
    p = dict(pel=(0, .93, 0), neck=(0, 1.45, .02+lean), head=(0, 1.605, .045+lean), ell=(.248, 1.11, -.035), elr=(-.248, 1.11, -.035), wrl=(.262, .855, .055), wrr=(-.262, .855, .055),
             knl=(.10, .50, .02), knr=(-.10, .50, .03), anl=(.12, .08, -.03), anr=(-.12, .08, .0)); p.update(k); return p

def sit(h=.47, lean=.0, **k):
    p = dict(pel=(0, h+.09, 0), neck=(0, h+.60, .03+lean), head=(0, h+.755, .065+lean*1.15), ell=(.245, h+.29, .05+lean*.6), elr=(-.245, h+.29, .05+lean*.6), wrl=(.17, h+.19, .30), wrr=(-.17, h+.19, .30),
             knl=(.13, h+.07, .44), knr=(-.13, h+.07, .44), anl=(.14, .08, .42), anr=(-.14, .08, .47)); p.update(k); return p
