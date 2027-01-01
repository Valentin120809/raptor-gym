# v2.5 : fabrique le corps en 3D (mv3d/m.gz, mv3d/f.gz) à partir des fichiers CC0 de MakeHuman.
#   python3 -I dev/body3d/build.py <dossier avec base.obj, rigs_default*.mh*, targets_*.target> <dossier mv3d>
# Étapes : corps musclé → proportions du bonhomme de js/move.js (LEN) → 66 os → muscles peints → fichier compact compressé.
# Unités et repère de move.js : x = gauche du corps, y = haut, z = avant ; milieu des hanches en (0, 0, 0).
import sys, json, gzip, struct, os
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
LEN = dict(tr=40, ua=25, fa=23, th=33, sh=32)
P = lambda f: os.path.join(SRC, f)
SIDES = ('L', 'R')

def load():
    V, G, g = [], {}, None
    for l in open(P('base.obj')):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g = l.split()[1]; G.setdefault(g, [])
        elif l.startswith('f '): G[g].append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
    return np.array(V), G

def target(V, f, k=1.0):
    for l in open(P(f)):
        if l[0] != '#' and l.strip():
            a = l.split(); V[int(a[0])] += k * np.array([float(x) for x in a[1:4]])

# os gardés, et os de MakeHuman regroupés dedans
def bones():
    B = ['pel', 'sp5', 'sp4', 'sp3', 'sp2', 'sp1', 'nk', 'head']
    for s in SIDES: B += [b + s for b in ['cla', 'sho', 'ua1', 'ua2', 'fa1', 'fa2', 'hand', 'th1', 'th2', 'sh1', 'sh2', 'foot', 'toe']] + [f'f{i}{j}{s}' for i in range(1, 6) for j in range(1, 4)]
    return B
def grp(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''; n = b[:-2] if s else b
    if n in ('root', 'pelvis'): return 'pel'
    if n.startswith('spine0'): return 'sp' + n[-1]
    if n == 'breast': return 'sp2'
    if n.startswith('neck'): return 'nk'
    for a, c in dict(clavicle='cla', shoulder01='sho', upperarm01='ua1', upperarm02='ua2', lowerarm01='fa1', lowerarm02='fa2', wrist='hand', upperleg01='th1', upperleg02='th2', lowerleg01='sh1', lowerleg02='sh2', foot='foot').items():
        if n == a: return c + s
    if n.startswith('metacarpal'): return 'hand' + s
    if n.startswith('finger'): return 'f' + n[6] + n[8] + s
    if n.startswith('toe'): return 'toe' + s
    return 'head'

def build(sex):
    V, G = load()
    T = 'targets_macrodetails_'
    target(V, T + f'universal-{sex}-young-maxmuscle-averageweight.target', 1.0 if sex == 'male' else 0.8)
    target(V, T + f'caucasian-{sex}-young.target')
    k = 1.0 if sex == 'male' else 0.55
    for s in 'lr':
        for z, f in (('upperarm-muscle', 1), ('upperarm-shoulder-muscle', .8), ('lowerarm-muscle', .7), ('upperleg-muscle', .9), ('lowerleg-muscle', .9)): target(V, f'targets_armslegs_{s}-{z}-incr.target', k * f)
    for f, z in ((1, 'torso_torso-muscle-dorsi-incr'), (1 if sex == 'male' else 0, 'torso_torso-muscle-pectoral-incr'), (1, 'stomach_stomach-tone-incr'), (.25, 'torso_torso-vshape-incr'), (.35, 'neck_neck-scale-horiz-incr'), (.25, 'neck_neck-scale-depth-incr')): target(V, f'targets_{z}.target', k * f)
    for z in ('nipple-size-decr', 'nipple-point-decr'): target(V, f'targets_breast_{z}.target')
    rig = json.load(open(P('rigs_default.mhskel')))
    J = {k: V[v].mean(0) for k, v in rig['joints'].items()}
    H = lambda b, e='head': J[f'{b}____{e}']
    BN = bones(); BI = {b: i for i, b in enumerate(BN)}
    W = np.zeros((len(V), len(BN)))
    for b, l in json.load(open(P('rigs_default_weights.mhw')))['weights'].items():
        for i, w in l: W[i, BI[grp(b)]] += w
    # yeux du modèle : suivent la tête
    eyes = [f for k in ('helper-l-eye', 'helper-r-eye') for f in G[k]]
    for f in eyes:
        for i in f: W[i] = 0; W[i, BI['head']] = 1
    faces = G['body'] + eyes
    used = sorted({i for f in faces for i in f}); re = {v: i for i, v in enumerate(used)}
    W = W[used]; X = V[used].copy(); W /= W.sum(1, keepdims=True)
    # --- proportions du bonhomme ---
    hip = (H('upperleg01.L') + H('upperleg01.R')) / 2; sho = (H('upperarm01.L') + H('upperarm01.R')) / 2
    U = LEN['tr'] / (sho[1] - hip[1])
    heads = {'pel': H('root'), 'sp5': H('spine05'), 'sp4': H('spine04'), 'sp3': H('spine03'), 'sp2': H('spine02'), 'sp1': H('spine01'), 'nk': H('neck01'), 'head': H('head')}
    par = {'pel': None, 'sp5': 'pel', 'sp4': 'sp5', 'sp3': 'sp4', 'sp2': 'sp3', 'sp1': 'sp2', 'nk': 'sp1', 'head': 'nk'}
    for s in SIDES:
        q = '.' + s
        for a, b, c in [('cla', 'clavicle', 'sp1'), ('sho', 'shoulder01', 'cla' + s), ('ua1', 'upperarm01', 'sho' + s), ('ua2', 'upperarm02', 'ua1' + s), ('fa1', 'lowerarm01', 'ua2' + s), ('fa2', 'lowerarm02', 'fa1' + s), ('hand', 'wrist', 'fa2' + s), ('th1', 'upperleg01', 'pel'), ('th2', 'upperleg02', 'th1' + s), ('sh1', 'lowerleg01', 'th2' + s), ('sh2', 'lowerleg02', 'sh1' + s), ('foot', 'foot', 'sh2' + s), ('toe', 'toe2-1', 'foot' + s)]:
            heads[a + s] = H(b + q); par[a + s] = c
        for i in range(1, 6):
            for j in range(1, 4): heads[f'f{i}{j}{s}'] = H(f'finger{i}-{j}{q}'); par[f'f{i}{j}{s}'] = f'f{i}{j-1}{s}' if j > 1 else 'hand' + s
    unit = lambda v: v / np.linalg.norm(v)
    S = {b: np.eye(3) * U for b in BN}
    def seg(names, a, b, L, r):
        d = unit(b - a); k = L / np.linalg.norm(b - a); A = np.outer(d, d)
        for n in names: S[n] = A * k + (np.eye(3) - A) * U * r
    for s in SIDES:
        q = '.' + s
        seg(['ua1' + s, 'ua2' + s], H('upperarm01' + q), H('lowerarm01' + q), LEN['ua'], .98)
        seg(['fa1' + s, 'fa2' + s], H('lowerarm01' + q), H('wrist' + q), LEN['fa'], .96)
        seg(['th1' + s, 'th2' + s], H('upperleg01' + q), H('lowerleg01' + q), LEN['th'], .93)
        seg(['sh1' + s, 'sh2' + s], H('lowerleg01' + q), H('foot' + q), LEN['sh'], .9)
        for b in BN:
            if b[-1] == s and (b.startswith('f') and b[1].isdigit() or b.startswith('hand')): S[b] = np.eye(3) * U * .92
        for b in ('foot', 'toe'): S[b + s] = np.eye(3) * U * .88
    S['head'] = np.eye(3) * U * .93
    N = {}
    for b in BN: N[b] = (heads[b] - hip) * U if par[b] is None else N[par[b]] + S[par[b]] @ (heads[b] - heads[par[b]])
    Y = np.zeros_like(X)
    for b in BN:
        w = W[:, BI[b]]; k = w > 0
        if k.any(): Y[k] += w[k, None] * (N[b] + (X[k] - heads[b]) @ S[b].T)
    # bouts utiles : extrémité du pied, milieu des phalanges
    F = np.array([[re[i] for i in f] for f in faces])
    return dict(V=Y, F=F, W=W, BN=BN, BI=BI, N=N, sex=sex, nEye=len(eyes), neye0=len(used))

def pack(m, f):
    n = len(m['V']); V = m['V']
    lim = np.abs(V).max() * 1.0001; q = np.round(V / lim * 32767).astype('<i2')
    o = np.argsort(-m['W'], 1)[:, :4]; w = np.take_along_axis(m['W'], o, 1); w /= w.sum(1, keepdims=True); w8 = np.floor(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    F = m["F"]; tri = np.concatenate([F[:, [0, 1, 2]], F[F[:, 2] != F[:, 3]][:, [0, 2, 3]]]).astype("<u2")
    mi, mw = m['MI'].astype('u1'), np.round(m['MW'] * 255).astype('u1')
    head = json.dumps(dict(n=n, t=len(tri), lim=float(lim), bones=m['BN'], rest={k: [round(float(x), 3) for x in v] for k, v in m['N'].items()}, muscles=m['ML'])).encode()
    head += b' ' * (-len(head) % 4)
    raw = struct.pack('<I', len(head)) + head + q.tobytes() + tri.tobytes() + o.astype('u1').tobytes() + w8.astype('u1').tobytes() + mi.tobytes() + mw.tobytes() + np.round(m['CL'] * 255).astype('u1').tobytes()
    b = gzip.compress(raw, 9, mtime=0); open(os.path.join(OUT, f), 'wb').write(b); print(f, n, 'sommets', len(tri), 'triangles', len(raw), '→', len(b))

if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from paint import paint
    os.makedirs(OUT, exist_ok=True)
    for sex, f in (('male', 'm.gz'), ('female', 'f.gz')):
        m = build(sex); paint(m)
        for k in ('pel', 'sp1', 'head', 'shoL', 'ua1L', 'fa1L', 'handL', 'th1L', 'sh1L', 'footL', 'toeL'): print(k, m['N'][k].round(1), end=' ')
        print('\nbas', m['V'].min(0).round(1), 'haut', m['V'].max(0).round(1)); pack(m, f)
