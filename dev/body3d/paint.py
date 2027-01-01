# Muscles peints, relief et tenue : tout est calculé à partir de la position de chaque point sur le corps au repos.
# Une zone = une fonction « distance au bord » (positive à l'intérieur, en unités du bonhomme ≈ 1,3 cm) ; le relief gonfle chaque zone depuis son bord.
import numpy as np
ML = ['cou', 'traps', 'delt_ant', 'delt_lat', 'delt_post', 'coiffe', 'pecs', 'dentele', 'dos', 'rhomboides', 'lombaires', 'biceps', 'triceps', 'avantbras', 'abdos', 'obliques', 'flechisseurs', 'fessiers', 'moyen_fessier', 'quads', 'adducteurs', 'ischios', 'mollets', 'tibial']
RD = np.pi / 180
mn = lambda *a: np.minimum.reduce(np.broadcast_arrays(*a))
mx = lambda *a: np.maximum.reduce(np.broadcast_arrays(*a))

def normals(V, F):
    N = np.zeros_like(V); n = np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 1]])
    for j in range(4): np.add.at(N, F[:, j], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)

# coupe en 4 les faces du tronc et des membres (pas la tête, les mains ni les pieds, déjà fins)
def subdivide(m):
    V, F, W, BI = m['V'], m['F'], m['W'], m['BI']; NV = normals(V, F)
    fine = W[:, BI['head']].copy()
    for b, i in BI.items():
        if b.startswith(('hand', 'foot', 'toe')) or (b[0] == 'f' and b[1].isdigit()): fine += W[:, i]
    sub = fine[F].mean(1) < .5
    E, vs, ws, n = {}, [], [], len(V)
    def mid(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in E:
            p = (V[a] + V[b]) / 2; q = sum(p - np.dot(p - V[i], NV[i]) * NV[i] for i in (a, b)) / 2
            E[k] = n + len(vs); vs.append(p * .3 + q * .7); ws.append((W[a] + W[b]) / 2)
        return E[k]
    Q, T = [], []
    for f in F[sub]:
        e = [mid(f[i], f[(i + 1) % 4]) for i in range(4)]
        p = (vs[e[0] - n] + vs[e[1] - n] + vs[e[2] - n] + vs[e[3] - n]) / 4; c = n + len(vs); vs.append(p); ws.append(W[f].mean(0))
        for i in range(4): Q.append([f[i], e[i], c, e[i - 1]])
    for f in F[~sub]:
        poly = []
        for i in range(4):
            poly.append(f[i]); k = (min(f[i], f[(i + 1) % 4]), max(f[i], f[(i + 1) % 4]))
            if k in E: poly.append(E[k])
        if len(poly) == 4: Q.append(poly); continue
        c = n + len(vs); vs.append(V[f].mean(0)); ws.append(W[f].mean(0))
        for i in range(len(poly)): T.append([poly[i], poly[(i + 1) % len(poly)], c, c])
    m['V'] = np.vstack([V, vs]); m['W'] = np.vstack([W, ws]); m['F'] = np.array(Q + T)

def smooth(V, F, mask, it, k=.5):
    a = np.concatenate([F[:, j] for j in range(4)]); b = np.concatenate([F[:, (j + 1) % 4] for j in range(4)]); ok = a != b; a, b = a[ok], b[ok]
    c = np.zeros(len(V)); np.add.at(c, a, 1); np.add.at(c, b, 1); c = np.maximum(c, 1)
    for _ in range(it):
        s = np.zeros_like(V); np.add.at(s, a, V[b]); np.add.at(s, b, V[a])
        V = V + (s / c[:, None] - V) * (k * mask)[:, None]
    return V

def zones(m):
    V, W, BI, N = m['V'], m['W'], m['BI'], m['N']
    wt = lambda *p: sum(W[:, BI[b + s]] for b in p for s in 'LR')
    sgn = np.where(V[:, 0] >= 0, 1., -1.); X = np.abs(V[:, 0]); Y = V[:, 1]; Z = V[:, 2]
    hand = wt('hand') + sum(W[:, i] for b, i in BI.items() if b[0] == 'f' and b[1].isdigit()); fore = wt('fa1', 'fa2'); arm = wt('ua1', 'ua2', 'fa1', 'fa2') + hand
    leg = wt('th1', 'th2', 'sh1', 'sh2', 'foot', 'toe'); shin = wt('sh1', 'sh2'); foot = wt('foot', 'toe'); head = W[:, BI['head']]
    A = np.stack([X, Y, Z], 1)
    def seg(a, b, front):
        a, b = N[a + 'L'], N[b + 'L']; L = np.linalg.norm(b - a); d = (b - a) / L; f = np.array(front, float); f -= d * f.dot(d); f /= np.linalg.norm(f); l = np.cross(d, f); l = l if l[0] > 0 else -l
        r = A - a; t = r @ d / L; pf, pl = r @ f, r @ l
        return t, np.degrees(np.arctan2(pl, pf)), np.hypot(pf, pl), L
    ang = lambda p, c: (p - c + 180) % 360 - 180
    tu, pu, ru, Lu = seg('ua1', 'fa1', (0, 0, 1)); tf, pf, rf, Lf = seg('fa1', 'hand', (0, 1, 0)); tt, pt, rt, Lt = seg('th1', 'sh1', (0, 0, 1)); ts, ps, rs, Ls = seg('sh1', 'foot', (0, 0, 1))
    arc = lambda p, c, half, r: (half - np.abs(ang(p, c))) * RD * np.maximum(r, 2.5)   # distance au bord d'un secteur
    isarm = (arm - .5) * 14; isleg = (leg - .5) * 14; isfore = (fore - .5) * 14; isshin = (shin - .5) * 14
    zc = np.interp(Y, [-10, 0, 15, 30, 42, 50], [-1, -1.5, -.5, 0, -.5, 0]); phi = np.degrees(np.arctan2(X, Z - zc)); rr = np.hypot(X, Z - zc)
    front = (88 - phi) * RD * rr; back = -front
    Zs = {}
    female = m['sex'] == 'female'
    # épaule : 3 faisceaux, bords vers la poitrine (sillon) et vers l'omoplate, pointe aux 45 % du bras
    groove = X - 11.2 - (45.5 - Y) * .42; rear = X - 11.5 - (43 - Y) * .55
    cap = mn((.50 - np.abs(ang(pu, 82)) / 165 * .34 - tu) * Lu, 49.5 - Y, np.where(ang(pu, 82) < 0, groove, rear), Y - 25, 10 - X * 0 + 0)
    cap = mn(cap, (.62 - arm * 0) * 20)
    Zs['delt_ant'] = mn(cap, (52 - pu) * RD * ru, (pu + 75) * RD * ru)
    Zs['delt_lat'] = mn(cap, arc(pu, 84, 32, ru))
    Zs['delt_post'] = mn(cap, mx((ang(pu, 116)) * RD * ru, 0 * X - 9), arc(pu, 168, 54, ru))
    # bras
    Zs['biceps'] = mn(arc(pu, -2, 74, ru), (tu - .2) * Lu, (1.0 - tu) * Lu, -cap + .6, isarm + 2, -isfore + 3)
    Zs['triceps'] = mn(arc(pu, 172, 84, ru), (tu - .14) * Lu, (.97 - tu) * Lu, -cap + .6, isarm + 2, -isfore + 2)
    Zs['avantbras'] = mn((tf - .03) * Lf, (.94 - tf) * Lf, isfore + 3, -(hand - .5) * 14)
    # tronc, devant
    pb = np.interp(X, [0, 4, 9, 14, 18], [31.5, 30, 29.3, 31, 34.5]); pt_ = np.interp(X, [0, 4, 9, 13], [43.5, 44.5, 45.2, 46])
    Zs['pecs'] = mn(Y - pb, pt_ - Y, X - .25, -groove + .4, (78 - phi) * RD * rr, 3 - isarm)
    ab = mn(6.3 - X, pb - .4 - Y, Y + 5, front, X - .12)
    for y in (24, 17.8, 11.5): ab = mn(ab, np.abs(Y - y) * 1.1 + .18)   # tablettes
    Zs['abdos'] = ab
    Zs['dentele'] = mn(Y - 21 - (phi - 50) * .02, np.minimum(pb - .5, 34) - Y, (phi - 46) * RD * rr, (98 - phi) * RD * rr, X - 6.8, 3 - isarm)
    Zs['obliques'] = mn(X - 6.5, Y - 1.5 - np.clip(X - 7, 0, 9) * .45, 21 + (phi - 50) * .02 - Y, (124 - phi) * RD * rr, 3 - isarm)
    Zs['flechisseurs'] = mn(Y + 9 - (X - 4) * .35, 2.5 + X * .15 - Y, X - 2.6, 11.5 - X, front)
    # tronc, derrière
    lowtrap = np.interp(Y, [20, 24, 30, 36, 40, 44, 47], [0, 1.2, 2.2, 2.8, 8, 13.5, 13.5])
    Zs['traps'] = mx(mn(lowtrap - X, Y - 20.5, back, 48 - Y), mn(Y - 44.2, 13.5 - X, 57 - Y - X * .2, 6 - Z + (0 if female else 1), (phi - 62) * RD * np.maximum(rr, 3), (.6 - head) * 9))
    Zs['rhomboides'] = mn(X - np.interp(Y, [30, 36, 40], [2.3, 2.9, 3]), 7.6 - X, Y - 29.5, 40.5 - Y + (7.6 - X) * .0, lowtrap * 0 + 9, back)
    Zs['coiffe'] = mn(X - 7.9, 42.5 - Y - (X - 8) * -.05, Y - 32.5 - (X - 8) * .05, back, -rear + .3, 3 - isarm, 17 - X)
    Zs['dos'] = mn(np.interp(Y, [10, 20, 31, 33], [10, 20, 31.8, 33.4]) * 0 + np.interp(X, [0, 2, 8, 16, 20], [20, 28.8, 31.8, 33.5, 36]) - Y, X - np.interp(Y, [8, 14, 20, 30], [7.5, 4.9, 4.2, 2.2]), Y - 9 - np.clip(9 - X, 0, 9) * .2, (phi - 99) * RD * rr, 3 - isarm)
    Zs['lombaires'] = mn(np.interp(Y, [0, 8, 14, 21, 26], [3, 4.8, 4.8, 4, 1.2]) - X, X - .3, Y + .5 - X * .5, np.interp(X, [0, 1.2, 4], [20, 24, 26]) - Y, back)
    # bassin et cuisses
    Zs['moyen_fessier'] = mn(Y - 1.2 + (phi - 120) * .05, 9.5 - Y, (phi - 72) * RD * rr, (142 - phi) * RD * rr)
    Zs['fessiers'] = mn(np.interp(X, [0, 3, 9, 15], [7, 7.5, 4.8, .5]) - Y, Y + 10.2 - np.clip(X - 9, 0, 9) * .3, X - .4, (phi - 104) * RD * rr)
    inn = np.interp(tt, [0, .15, .5, .9, 1], [-8, -18, -48, -88, -92])
    top = -Y - np.interp(pt, [-60, 0, 90], [6, 2.5, -2])
    Zs['quads'] = mn(np.where(ang(pt, 30) < 0, ang(pt, 30) + 30 - inn, 78 - ang(pt, 30)) * RD * rt, top, (.97 - tt) * Lt, isleg + 7)
    Zs['adducteurs'] = mn((inn - 2 - pt) * RD * rt, (pt + 114) * RD * rt, (.72 - tt) * Lt, -Y - 3.5, isleg + 7, np.where(pt > 0, -9, 9))
    Zs['ischios'] = mn(np.where(ang(pt, 180) > 0, ang(pt, -116) * -1 , ang(pt, 110)) * RD * rt, -Y - 9.5, (1.0 - tt) * Lt, isleg + 3, -isshin + 3)
    Zs['mollets'] = mn(np.where(ang(ps, -170) > 0, -ang(ps, -58), ang(ps, 74)) * RD * rs, (ts + .01) * Ls, (.93 - ts) * Ls, isshin + 3, -(foot - .4) * 14)
    Zs['tibial'] = mn(arc(ps, 38, 34, rs), (ts - .08) * Ls, (.92 - ts) * Ls, isshin, -(foot - .4) * 14)
    nk = W[:, BI['nk']]
    Zs['cou'] = mn(Y - 46.5 - np.clip(X - 3, 0, 9) * .6, (.5 - head) * 12, 8.5 - X, -Zs['traps'] + .3, 60 - Y)
    for k in Zs: 
        if k not in ('biceps', 'triceps', 'avantbras', 'delt_ant', 'delt_lat', 'delt_post'): Zs[k] = mn(Zs[k], 4 - isarm * .8)
    # tenue : short (et brassière)
    short = mn(4.5 - Y, (.44 - tt) * Lt, 6 - isarm)
    cl = np.where(Y > -3, mn(4.5 - Y, 6 - isarm, -isarm), mn((.44 - tt) * Lt, mx(isleg + 8, -isarm), -isarm))
    if female:
        neck = np.interp(X, [0, 4.5, 6], [39, 42, 60]); arm_ = np.interp(Y, [24, 33, 38, 47], [99, 99, 12.2, 10.5])
        top_ = mn(Y - 24.5, neck - Y, arm_ - X, -isarm + 1, 47.5 - Y)
        cl = mx(cl, top_)
    return Zs, cl

def paint(m):
    subdivide(m); V, F = m['V'], m['F']
    Zs, cl = zones(m); m['ML'] = ML
    fem = m['sex'] == 'female'
    # tissu : lissé (aucun détail du corps dessous) puis décollé de la peau
    inside = np.clip(cl / .8, 0, 1)
    V = smooth(V, F, inside, 26 if not fem else 20)
    chest = np.clip(Zs['pecs'] / 1.5 + .3, 0, 1) * (1 - inside); V = smooth(V, F, chest, 14)
    Nn = normals(V, F)
    # relief des muscles : bosse douce depuis le bord de chaque zone ; creux entre deux zones
    amp = dict(abdos=.85, pecs=.6, delt_ant=.6, delt_lat=.6, delt_post=.6, biceps=.7, triceps=.7, quads=.6, mollets=.5, ischios=.6, dentele=.35, obliques=.3, dos=.5, traps=.45, rhomboides=.3, coiffe=.45, lombaires=.5, avantbras=.35, adducteurs=.4, tibial=.35, cou=.1, flechisseurs=.1, fessiers=.3, moyen_fessier=.25)
    D = np.zeros(len(V))
    for k, f in Zs.items():
        d = np.clip(f / 2.2, 0, 1); D = np.maximum(D, amp[k] * (1 - (1 - d) ** 2))
    V = V + Nn * ((D * (.75 if fem else 1.15) - .25) * (1 - inside * .75) * (1 - np.clip(m['W'][:, m['BI']['head']] * 2, 0, 1)) + np.clip(cl / .5, 0, 1) * .5)[:, None]
    V = smooth(V, F, np.ones(len(V)) * (np.clip(D, 0, .1) * 10), 1, .35)
    m['V'] = V
    M = np.stack([np.clip(Zs[k] / 1.1 + .5, 0, 1) for k in ML], 1)
    o = np.argsort(-M, 1)[:, :3]; m['MI'] = o; m['MW'] = np.take_along_axis(M, o, 1); m['CL'] = np.clip(cl / 4 + .5, 0, 1)
