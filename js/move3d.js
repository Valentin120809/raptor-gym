// v2.5 : le mouvement de chaque exercice en 3D (mannequin musclé, matériel, muscles en couleur, caméra tournable).
// La pose vient de js/pose3d.js. Chargé seulement quand une fiche d'exercice s'ouvre : mv3d/three.js (three.js, licence MIT) et mv3d/m.gz ou f.gz
// (corps MakeHuman, CC0, fabriqué par dev/body3d/build.py). Un seul contexte WebGL pour toute l'appli.
import { LEN, GROUND, MOVES, moveOf, phaseAt, props3 } from './move.js';
import { solve, cfgOf, floorOf, FLOOR3 as F0, add, sub, mul, dot, cross, len, norm, mid, mv, orth, ONE } from './pose3d.js';
let T = null, FLOOR3 = F0; const BODY = {}; // FLOOR3 : hauteur du sol, plus bas quand on est suspendu
export const can3d = () => { if (can3d.v == null) { try { const c = document.createElement('canvas'); can3d.v = typeof DecompressionStream !== 'undefined' && !!c.getContext('webgl2'); } catch { can3d.v = false; } } return can3d.v; };

// ---------- Corps ----------
async function loadBody(sex) {
  const f = sex === 'f' ? 'f' : 'm'; if (BODY[f]) return BODY[f];
  const r = await fetch(`mv3d/${f}.gz`); if (!r.ok) throw new Error('corps 3D ' + r.status);
  const raw = new Uint8Array(await r.arrayBuffer()), u = raw[0] === 0x1f && raw[1] === 0x8b ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : raw;
  const hl = new DataView(u.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hl))); let o = 4 + hl; const n = h.n, cut = l => u.slice(o, o += l);
  const q = new Int16Array(cut(n * 6).buffer), idx = new Uint16Array(cut(h.t * 6).buffer), si = cut(n * 4), sw = cut(n * 4), mi = cut(n * 3), mw = cut(n * 3), cl = cut(n);
  const g = new T.BufferGeometry(), pos = Float32Array.from(q, x => x / 32767 * h.lim);
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true));
  g.setAttribute('cl', new T.BufferAttribute(cl, 1, true)); g.setAttribute('hl', new T.BufferAttribute(new Uint8Array(n * 2), 2, true));
  return BODY[f] = { ...h, g, mi, mw };
}

// ---------- Matériel : formes réutilisées d'une image à l'autre ----------
class Kit {
  constructor(scene, mats) { this.s = scene; this.m = mats; this.pool = {}; this.geo = { cyl: new T.CylinderGeometry(1, 1, 1, 24), ball: new T.SphereGeometry(1, 20, 14), box: new T.BoxGeometry(1, 1, 1), tor: new T.TorusGeometry(1, 0.14, 10, 32) }; }
  begin() { for (const k in this.pool) this.pool[k].n = 0; }
  end() { for (const k in this.pool) { const p = this.pool[k]; p.l.forEach((m, i) => { m.visible = i < p.n; }); } }
  get(g, mat) { const p = this.pool[g + mat] ??= { l: [], n: 0 }; let m = p.l[p.n]; if (!m) { m = new T.Mesh(this.geo[g], this.m[mat]); m.matrixAutoUpdate = false; m.castShadow = true; m.receiveShadow = mat !== 'cable'; p.l.push(m); this.s.add(m); } p.n++; return m; }
  put(m, X, Y, Z, c) { m.matrix.set(X[0], Y[0], Z[0], c[0], X[1], Y[1], Z[1], c[1], X[2], Y[2], Z[2], c[2], 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true; }
  cyl(a, b, r, mat = 'metal') { const d = sub(b, a), l = len(d); if (l < 0.01) return; const y = mul(d, 1 / l), x = orth([0.3, 0.2, 0.9], y); this.put(this.get('cyl', mat), mul(x, r), d, mul(cross(x, y), r), mid(a, b)); }
  ball(c, r, mat = 'metal') { this.put(this.get('ball', mat), [r, 0, 0], [0, r, 0], [0, 0, r], c); }
  // boîte : c centre, s tailles, y et z axes (facultatifs)
  box(c, s, mat = 'pad', y = [0, 1, 0], z = [0, 0, 1]) { y = norm(y); z = orth(z, y); this.put(this.get('box', mat), mul(cross(y, z), s[0]), mul(y, s[1]), mul(z, s[2]), c); }
  disc(c, ax, r, w, mat = 'plate') { const d = mul(norm(ax), w / 2); this.cyl(sub(c, d), add(c, d), r, mat); }
  ring(c, ax, r, mat = 'metal') { const z = norm(ax), x = orth([0.1, 1, 0.2], z); this.put(this.get('tor', mat), mul(x, r), mul(cross(z, x), r), mul(z, r), c); }
  // objets de salle
  bar(c, ax = [1, 0, 0], half = 60, plates = 1, r = 11.5) { ax = norm(ax); this.cyl(add(c, ax, -half), add(c, ax, half), 0.75); if (plates) for (const s of [1, -1]) { this.cyl(add(c, ax, s * (half - 14)), add(c, ax, s * half), 1.25); this.disc(add(c, ax, s * (half - 11)), ax, r, 2.6); this.disc(add(c, ax, s * (half - 7.8)), ax, r * 0.8, 2.2); this.disc(add(c, ax, s * (half - 12.8)), ax, 2, 1, 'metal'); } }
  bell(c, ax, h = 4.6) { ax = norm(ax); this.cyl(add(c, ax, -h), add(c, ax, h), 0.85); for (const s of [1, -1]) { this.disc(add(c, ax, s * (h + 2.1)), ax, 4.4, 4); this.disc(add(c, ax, s * (h + 4.7)), ax, 3.4, 1.4); } }
  kettle(c, dn) { this.ring(add(c, dn, 2.2), cross(dn, [0.01, 0, 1]), 3.1); this.ball(add(c, dn, 9), 5.6, 'plate'); }
  post(x, z, y0, y1, r = 1.5) { this.cyl([x, y0, z], [x, y1, z], r, 'rail'); }
  tower(x, z, y) { const top = Math.max(108, y + 5); this.box([x, (top + FLOOR3) / 2, z], [5, top - FLOOR3, 5], 'rail'); this.box([x, FLOOR3 + 1, z], [22, 2, 22], 'rail'); this.ball([x, y, z], 2.6, 'metal'); }
}

// ---------- Matériel des exercices vus de profil : relevé dans props() de move.js puis épaissi ----------
const P3 = q => [0, GROUND - q[1], q[0] - 110];
const WIDE = { hack: 17, hinge: 30 };
function gearSide(K, Q) {
  const { m, c, P, s, uni } = Q, eq = m.eq, J = Q.J, isBar = eq === 'barbell' || eq === 'ezbar' || eq === 'smith', k = m.k;
  const near = (p, q, d = 3) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d, GL = Q.G[0], GR = Q.G[1], M = mid(GL, GR), one = uni || ONE.has(k);
  const hands = one ? [1] : [1, 0], wl = WIDE[k] || 11, atHand = p => near(p, J.wri, 6) || (J.fin && near(p, J.fin, 6));
  if (k === 'chair') return chair3(K, Q);
  const gl = (a, b) => { const mn = Math.max(FLOOR3, 0); return [a, b].map(p => p[1] <= 1 ? [p[0], FLOOR3, p[2]] : p); };
  for (const o of props3(m, P, J, s)) {
    if (o.t === 'l') {
      let [a, b] = gl(P3(o.a), P3(o.b)); const w = o.w || 3;
      if (o.cls === 'mv-rail') {
        const smith = eq === 'smith' && Math.abs(o.a[0] - o.b[0]) < 0.1 && o.a[1] < 6, solo = ['row', 'rowchest', 'landmine'].includes(k) && w >= 4;
        const X = smith ? [38, -38] : k === 'dips' || k === 'dipschest' || k === 'dipsup' ? [at(c.gx, s), -at(c.gx, s)] : k === 'invrow' ? [52, -52] : k === 'hinge' ? [36, -36] : Math.max(a[1], b[1]) > 62 ? [0] : solo ? [0] : [wl, -wl];
        for (const x of X) K.cyl([x, a[1], a[2]], [x, b[1], b[2]], Math.max(1, w * 0.36), 'rail');
      } else if (o.cls === 'mv-pad') { const d = norm(sub(b, a)); K.box(mid(a, b), [k === 'chair' ? 15 : 28, len(sub(b, a)) + 4, Math.max(3.4, w * 0.6)], 'pad', d, orth([0, 0.3, 1], d)); }
      else if (o.cls === 'mv-band') K.cyl(a, b, 0.9, 'band');
      else if (o.cls === 'mv-cable') K.cyl(a, b, 0.5, 'cable');
      else K.cyl(a, b, 1, 'rail');
    } else if (o.t === 'pad') {
      const n = [0, -o.n[1], o.n[0]], a = P3(o.a), b = P3(o.b), d = norm(sub(b, a)), g = o.side * (o.side < 0 ? 12.2 : 12.6); // le dos et la poitrine sont plus épais que le bonhomme 2D
      K.box(add(mid(a, b), n, g), [27, len(sub(b, a)) + 8, 5.5], 'pad', d, n);
    } else if (o.t === 'r') {
      const h = Math.max(o.h, 2), low = o.y + o.h >= GROUND - 1, z = o.x + o.w / 2 - 110, top = GROUND - o.y - (k === 'benchdip' || k === 'bulgarian' || low ? 1.5 : 4.5);
      if (low) K.box([0, (top + FLOOR3) / 2, z], [k === 'stepup' || k === 'squat' ? 40 : 34, Math.max(0.8, top - FLOOR3), o.w], h < 4 ? 'rail' : 'pad');
      else K.box([0, top - 2.6, z], [o.w > 40 ? 27 : 32, 5.2, o.w], 'pad');
    } else if (o.t === 'c') {
      const q = P3(o.c);
      if (o.cls === 'mv-padc') K.cyl([-17, q[1], q[2]], [17, q[1], q[2]], 3.6, 'pad');
      else if (o.cls === 'mv-plate') { if (k === 'wheel') { K.disc([0, M[1], M[2]], [1, 0, 0], 8.5, 4.5, 'plate'); K.cyl([-12, M[1], M[2]], [12, M[1], M[2]], 0.9); } else K.disc(add(Q.hip, mv(Q.Rc, [0, 24, -13])), Q.Rc[2], 11, 3); }
      else if (o.cls === 'mv-pulley' && k === 'invrow') K.bar(M, [1, 0, 0], 52, 0);
      else if (o.cls !== 'mv-hub') K.ball(q, 2.2, 'rail');
    } else if (o.t === 'plate') {
      const bar = isBar && (atHand(o.c) || Q.onBack || Q.front);
      if (k === 'landmine' || o.c && k === 'row' && m.opt.id === 'tbar_row' || k === 'rowchest') { const q = P3(o.c); K.disc([0, q[1] + (k === 'landmine' ? 4 : -6), q[2]], k === 'landmine' ? [0, -0.5, 1] : [0, 0.2, 1], 10, 4); }
      else if (bar) { const id = m.opt.id; if (id === 'deadlift_trapbar') trap(K, M); else K.bar(M, sub(GL, GR), eq === 'ezbar' ? 42 : 62, 1, k === 'hinge' ? 10.5 : eq === 'ezbar' ? 8 : 11.5); }
      else if (isBar) { const q = add(Q.hip, mv(Q.Rp, [0, k === 'bridge' ? 3 : 3, 12])); K.bar(q, [1, 0, 0], 62, 1); K.cyl(add(q, [-13, 0, 0]), add(q, [13, 0, 0]), 2.6, 'pad'); }
      else { const q = P3(o.c); for (const x of [25, -25]) K.disc([x, q[1], q[2]], [1, 0, 0], 11, 4); if (k === 'hack') K.cyl([-25, q[1], q[2]], [25, q[1], q[2]], 1.2); }
    } else if (o.t === 'disc') K.disc(k === 'backext' ? add(Q.ms, mv(Q.Rc, [0, -14, 13])) : k === 'neck' || k === 'neckext' ? add(Q.p.head, mv(Q.Rh, [0, 7.5, k === 'neck' ? 9 : -9.5])) : k === 'benchdip' ? add(mid(mid(Q.H[0], Q.K[0], 0.4), mid(Q.H[1], Q.K[1], 0.4)), [0, 8.5, 0]) : add(Q.hip, [0, -14, 8]), k === 'neck' || k === 'neckext' ? Q.Rh[2] : k === 'backext' ? Q.Rc[2] : k === 'benchdip' ? [0, 1, 0] : [0, 0, 1], k.startsWith('neck') ? 8 : 10, 3);
    else if (o.t === 'dumb') {
      if (k === 'tibseat') { const q = mid(Q.toe[0], Q.toe[1]); K.bell(add(q, [0, -3, 2]), [1, 0, 0], 6); }
      else if (c.cup) { const dn = k === 'goblet' ? [0, -1, 0] : k === 'pullover' || k === 'overhead' ? norm(sub(Q.W[1], Q.E[1])) : [0, -1, 0]; const b = add(M, dn, k === 'goblet' ? 3 : 7); K.bell(b, dn, 4.6); }
      else for (const i of hands) K.bell(Q.G[i], Q.hb[i].th);
    } else if (o.t === 'kettle') { const a = one || uni ? GR : M, d = k === 'goblet' ? [0, -1, 0] : norm(sub(a, mid(Q.E[0], Q.E[1]))); K.kettle(uni ? GR : M, k === 'swing' ? norm(add(Q.hb[1].al, [0, 0, 0])) : d); }
    else if (o.t === 'cable' || o.t === 'band') {
      const fr = P3(o.from), ank = o.c === J.ank || near(o.c, J.ank, 2), x = ank ? -9 : one ? Q.G[1][0] : 0, f = [x, Math.max(FLOOR3 + 3, fr[1]), fr[2]], e = ank ? add(Q.A[1], [0, 1, 0]) : one ? GR : M, mat = o.t === 'band' ? 'band' : 'cable';
      { const z = o.rx != null ? o.rx - 110 : f[2] + Math.sign(f[2] || 1) * 5; K.tower(x, z, f[1]); if (o.rx != null) K.cyl([x, f[1], z], f, 1.3, 'rail'); K.ball(f, 2.2); }
      if (ank) { K.cyl(f, e, 0.45, mat); K.cyl(add(Q.A[1], [0, 0, 0]), add(Q.A[1], norm(sub(Q.K[1], Q.A[1])), 3), 4.2, 'band'); }
      else if (one) { K.cyl(f, e, 0.45, mat); K.cyl(add(e, Q.hb[1].th, -4.5), add(e, Q.hb[1].th, 4.5), 0.9); }
      else if (/rope/.test(m.opt.id) || ['facepull', 'cablecrunch', 'overhead'].includes(k)) { const u = add(M, norm(sub(f, M)), k === 'facepull' ? 9 : 12); K.cyl(f, u, 0.45, mat); for (const i of [0, 1]) K.cyl(u, add(Q.G[i], norm(sub(Q.G[i], u)), 4), 0.85, mat === 'band' ? 'band' : 'rope'); }
      else if (c.t === 'n' && k === 'rowcable') { const u = add(M, norm(sub(f, M)), 9); K.cyl(f, u, 0.45, mat); for (const i of [0, 1]) { K.cyl(add(Q.G[i], Q.hb[i].th, -4.5), add(Q.G[i], Q.hb[i].th, 4.5), 0.9); K.cyl(add(Q.G[i], Q.hb[i].th, 4.5), u, 0.7); } }
      else { K.cyl(f, M, 0.45, mat); K.bar(M, sub(GL, GR), Math.max(12, Math.abs(GL[0]) + 7), 0); }
    } else if (o.t === 'handle') { if (['rowchest', 'row'].includes(k)) K.bar(M, sub(GL, GR), 12, 0); else for (const i of hands) K.cyl(add(Q.G[i], Q.hb[i].th, -5), add(Q.G[i], Q.hb[i].th, 5), 1.1); }
    else if (o.t === 'lever') {
      const q = P3(o.piv), hip = k === 'hipthrust';
      for (const i of hip ? [0, 1] : hands) { const sg = i ? -1 : 1, g = hip ? add(Q.hip, mv(Q.Rp, [sg * 20, 3, 13])) : Q.G[i], x = hip ? sg * 24 : sg * Math.max(Math.abs(Q.G[i][0]), 21) + sg * 6, pv = [x, q[1], q[2]]; K.cyl(pv, [x, g[1], g[2]], 1.5, 'rail'); K.cyl([x, g[1], g[2]], add(g, [-sg * 4.5, 0, 0]), 1.1); K.ball(pv, 2.4); if (!hip && Math.abs(Q.hb[i].th[0]) < 0.8) K.cyl(add(g, Q.hb[i].th, -4.5), add(g, Q.hb[i].th, 4.5), 1.1); if (o.px != null) { K.cyl(pv, [x, q[1], o.px - 110], 1.5, 'rail'); K.cyl([x, q[1], o.px - 110], [x, FLOOR3, o.px - 110], 1.6, 'rail'); } }
      if (hip) K.box(add(Q.hip, mv(Q.Rp, [0, 3, 13])), [40, 5, 6], 'pad', Q.Rp[1], Q.Rp[2]);
    }
  }
}
function chair3(K, Q) { const b = add(Q.ms, [0, -17, -13]); K.box(b, [26, 46, 5], 'pad'); for (const i of [0, 1]) { const sg = i ? -1 : 1, e = Q.E[i], w = Q.W[i], d = norm(sub(w, e)), q = add(mid(e, w, 0.45), [0, -5.5, 0]); K.box(q, [8, 4, 28], 'pad', [0, 1, 0], d); K.cyl(add(q, [0, -2, -12]), [q[0], q[1] - 2, b[2] - 5], 1.5, 'rail'); K.cyl([q[0], FLOOR3, b[2] - 5], [q[0], b[1] + 24, b[2] - 5], 1.8, 'rail'); K.cyl(add(Q.G[i], [0, -6, 0]), add(Q.G[i], [0, 5, 0]), 1.1); K.cyl(add(Q.G[i], [0, -6, 0]), add(q, [0, -3, 8]), 1, 'rail'); K.cyl([q[0], FLOOR3 + 1, b[2] - 5], [q[0], FLOOR3 + 1, b[2] + 30], 1.5, 'rail'); } K.cyl([19, b[1] + 18, b[2] - 5], [-19, b[1] + 18, b[2] - 5], 1.6, 'rail'); }
const at = (x, s) => Array.isArray(x) ? x[0] + (x[1] - x[0]) * s : x ?? 0;
function trap(K, M) { const y = M[1], w = 22; for (const s of [1, -1]) { K.cyl([s * w, y, M[2] - 16], [s * w, y, M[2] + 16], 0.9); for (const z of [1, -1]) K.cyl([s * w, y, M[2] + z * 16], [s * 32, y, M[2]], 0.9); K.cyl([s * 32, y, M[2]], [s * 54, y, M[2]], 1); K.disc([s * 43, y, M[2]], [1, 0, 0], 10.5, 3); } for (const z of [1, -1]) K.cyl([w, y, M[2] + z * 16], [-w, y, M[2] + z * 16], 0.9); }

// ---------- Matériel des exercices vus de face ----------
const grip = (K, Q, i, l = 4.6) => K.cyl(add(Q.G[i], Q.hb[i].th, -l), add(Q.G[i], Q.hb[i].th, l), 1);
const cab = (K, to, from, o = {}) => { const z = from[2], x = from[0] + Math.sign(from[0] || 1) * 5; K.tower(o.x ?? x, o.z ?? z, from[1]); K.ball(from, 2.2); K.cyl(from, to, 0.45, o.band ? 'band' : 'cable'); };
const seat3 = (K, Q, back = 1, w = 32) => { const h = Q.hip; K.box([0, h[1] - 11.5, 5], [w, 5, 32], 'pad'); K.cyl([0, h[1] - 13, 2], [0, FLOOR3, 2], 2.6, 'rail'); K.box([0, FLOOR3 + 0.9, 2], [26, 1.8, 30], 'rail'); if (back) { const u = Q.Rc[1], f = Q.Rc[2]; K.box(add(add(h, u, 24), f, -13), [26, 46, 5], 'pad', u, f); K.cyl(add(add(h, u, 30), f, -16), [0, FLOOR3, -24], 1.8, 'rail'); } };
const tool = (K, Q, is = [0, 1]) => { const eq = Q.m.eq; for (const i of is) eq === 'kettlebell' ? K.kettle(Q.G[i], [0, -1, 0]) : eq === 'dumbbell' ? K.bell(Q.G[i], Q.hb[i].th) : grip(K, Q, i); };
const rig3 = (K, y, z, w = 62) => { for (const s of [1, -1]) { K.cyl([s * w, FLOOR3, z - 10], [s * w, y, z - 10], 2, 'rail'); K.cyl([s * w, y, z - 10], [s * w, y, z], 1.6, 'rail'); } K.cyl([-w, y, z], [w, y, z], 1.1); };
const FRONT = {
  lungelat: (K, Q) => tool(K, Q),
  abduct: (K, Q) => { const a = Q.A[0]; cab(K, a, [-58, 3, 0]); K.cyl(add(a, [0, -1.5, 0]), add(a, [0, 2, 0]), 4.4, 'band'); },
  adduct: (K, Q) => { const a = Q.A[0]; cab(K, a, [72, 3, 0]); K.cyl(add(a, [0, -1.5, 0]), add(a, [0, 2, 0]), 4.4, 'band'); },
  abductseat: (K, Q) => { seat3(K, Q, 1, 24); const inn = Q.m.k === 'adductseat' ? -1 : 1; for (const i of [0, 1]) { const sg = i ? -1 : 1, d = norm(sub(Q.K[i], Q.H[i])), n = norm(cross([0, 1, 0], d)), o = mul(n, inn * 8.5 * (n[0] * sg > 0 ? 1 : -1)), q = add(Q.K[i], add(o, d, -3)); K.box(q, [4, 11, 13], 'pad', [0, 1, 0], d); K.cyl(add(q, [0, -5, 0]), [sg * 5, Q.hip[1] - 14, 10], 1.3, 'rail'); } },
  latwalk: (K, Q) => K.cyl(add(Q.K[0], [3, 3, 0]), add(Q.K[1], [-3, 3, 0]), 1.4, 'band'),
  fly: (K, Q) => { const p = Q.P.path ?? Q.m.opt.path, y = p === 'up' ? 6 : p === 'down' ? 124 - 8 : 102 - 4; for (const i of Q.uni ? [0] : [0, 1]) { const sg = i ? -1 : 1; cab(K, Q.G[i], [sg * 78, Math.min(y, 104), -12]); grip(K, Q, i); } },
  flyseat: (K, Q) => { seat3(K, Q); for (const i of [0, 1]) { const sg = i ? -1 : 1, t = [sg * 22, 104, -6]; K.cyl(t, [Q.G[i][0], 104, Q.G[i][2]], 1.6, 'rail'); K.cyl([Q.G[i][0], 104, Q.G[i][2]], add(Q.G[i], [0, -5, 0]), 1.3, 'rail'); K.ball(t, 2.6); } K.cyl([-22, 104, -6], [22, 104, -6], 1.8, 'rail'); K.box([0, 52, -24], [30, 108, 6], 'rail'); },
  flyinc: (K, Q) => { const u = Q.Rc[1], f = Q.Rc[2]; K.box(add(add(Q.hip, u, 26), f, -13), [26, 60, 5], 'pad', u, f); K.box([0, Q.hip[1] - 11.5, 8], [26, 5, 26], 'pad'); K.cyl([0, Q.hip[1] - 13, 6], [0, FLOOR3, 6], 2.2, 'rail'); K.cyl(add(add(Q.hip, u, 40), f, -15), [0, FLOOR3, -34], 2, 'rail'); if (Q.m.eq === 'cable') for (const i of [0, 1]) { cab(K, Q.G[i], [(i ? -1 : 1) * 78, 6, -20]); grip(K, Q, i); } else tool(K, Q); },
  latraise: (K, Q) => { if (Q.m.eq === 'cable') for (const i of Q.uni ? [0] : [0, 1]) { cab(K, Q.G[i], [(i ? 1 : -1) * 66, 4, i ? -5 : -11]); grip(K, Q, i); } else tool(K, Q, Q.uni ? [0] : [0, 1]); },
  latraiseseat: (K, Q) => { seat3(K, Q, 0); tool(K, Q); },
  latraisemach: (K, Q) => { seat3(K, Q); for (const i of [0, 1]) { const sg = i ? -1 : 1, pv = [sg * 20, Q.ms[1] + 1, -16], o = norm(sub(Q.E[i], Q.S[i])), n = orth([sg, 0.4, 0], o), q = add(mid(Q.S[i], Q.E[i], 0.86), n, 7.5); K.cyl(q, add(q, [0, 0, 11]), 3.2, 'pad'); K.cyl(add(q, n, 2), add(add(q, n, 2), [0, 0, -16]), 1.2, 'rail'); K.cyl(add(add(q, n, 2), [0, 0, -16]), pv, 1.4, 'rail'); K.ball(pv, 2.6); } K.box([0, 50, -25], [34, 105, 6], 'rail'); },
  upright: (K, Q) => { const M = mid(Q.G[0], Q.G[1]); if (Q.m.eq === 'cable') { cab(K, M, [0, 3, 34], { x: 0, z: 40 }); K.bar(M, [1, 0, 0], 20, 0); } else if (Q.m.eq === 'barbell') K.bar(M, [1, 0, 0], 60); else tool(K, Q); },
  shrug: (K, Q) => { const M = mid(Q.G[0], Q.G[1]); if (Q.m.eq === 'barbell') K.bar(M, [1, 0, 0], 62); else if (Q.m.eq === 'machine') for (const i of [0, 1]) { const sg = i ? -1 : 1, x = sg * 30; K.cyl([x, Q.G[i][1], -34], [x, Q.G[i][1], 20], 1.6, 'rail'); K.cyl([x, Q.G[i][1], Q.G[i][2]], add(Q.G[i], [-sg * 5, 0, 0]), 1.1); K.cyl([x, FLOOR3, -34], [x, 66, -34], 2, 'rail'); K.disc([x + sg * 6, Q.G[i][1], 16], [1, 0, 0], 11, 5); } else tool(K, Q); },
  pullup: (K, Q) => { const M = mid(Q.G[0], Q.G[1]), id = Q.m.opt.id; rig3(K, M[1], M[2] - (/neutral/.test(id) ? 9 : 0)); if (/neutral/.test(id)) for (const i of [0, 1]) K.cyl(add(Q.G[i], [0, 0, -9]), add(Q.G[i], [0, 0, 7]), 1.1); if (Q.m.opt.assist) { const k = mid(Q.K[0], Q.K[1]); K.box(add(k, [0, -7.5, -6]), [34, 4, 22], 'pad'); K.cyl(add(k, [17, -8, -6]), [62, k[1] - 8, -10], 1.5, 'rail'); } if (Q.m.opt.weighted) { const h = Q.hip, d = [0, h[1] - 32, 12]; for (const s of [1, -1]) K.cyl([s * 10, h[1] + 4, 9], d, 0.5, 'cable'); K.disc(add(d, [0, -5, 0]), [0, 0, 1], 10, 3); } },
  pulldown: (K, Q) => { const M = Q.uni ? Q.G[0] : mid(Q.G[0], Q.G[1]), id = Q.m.opt.id; seat3(K, Q, 0); K.cyl(add(mid(Q.K[0], Q.K[1]), [-20, 9, -5]), add(mid(Q.K[0], Q.K[1]), [20, 9, -5]), 4, 'pad'); const top = [M[0], 140, M[2]]; K.cyl(top, M, 0.45, 'cable'); K.ball(top, 2.6); K.cyl(top, [0, 142, 46], 1.8, 'rail'); K.box([0, 70, 48], [8, 144, 6], 'rail'); K.cyl([0, Q.K[0][1] + 9, Q.K[0][2] - 5], [0, Q.K[0][1] + 9, 48], 1.5, 'rail'); if (Q.uni) grip(K, Q, 0); else if (/close/.test(id)) { for (const i of [0, 1]) { K.cyl(add(Q.G[i], [0, 0, -5]), add(Q.G[i], [0, 0, 5]), 1); K.cyl(add(Q.G[i], [0, 0, -5]), add(M, [0, 7, 0]), 0.7); K.cyl(add(Q.G[i], [0, 0, 5]), add(M, [0, 7, 0]), 0.7); } } else K.bar(M, [1, 0, 0], /wide|^lat_pulldown$/.test(id) ? 50 : 32, 0); },
  scapup: (K, Q) => { const M = mid(Q.G[0], Q.G[1]); rig3(K, M[1], M[2]); },
  reversefly: (K, Q) => tool(K, Q, Q.uni ? [0] : [0, 1]),
  revflystand: (K, Q) => { if (Q.m.eq === 'band') K.cyl(Q.G[0], Q.G[1], 0.9, 'band'); else for (const i of [0, 1]) { cab(K, Q.G[i], [(i ? 1 : -1) * 60, 96, 40]); grip(K, Q, i); } },
  revflyseat: (K, Q) => { const h = Q.hip; K.box([0, h[1] - 11.5, 5], [30, 5, 30], 'pad'); K.cyl([0, h[1] - 13, 2], [0, FLOOR3, 2], 2.4, 'rail'); K.box([0, h[1] + 30, 15], [20, 30, 5], 'pad'); K.cyl([0, h[1] + 30, 17], [0, h[1] + 30, 40], 1.8, 'rail'); K.box([0, 52, 42], [26, 108, 6], 'rail'); for (const i of [0, 1]) { const sg = i ? -1 : 1, t = [sg * 18, 104, 8]; K.cyl(t, [Q.G[i][0], 104, Q.G[i][2]], 1.6, 'rail'); K.cyl([Q.G[i][0], 104, Q.G[i][2]], add(Q.G[i], [0, -5, 0]), 1.3, 'rail'); K.cyl(t, [sg * 10, 104, 42], 1.6, 'rail'); K.ball(t, 2.6); } },
  copenhagen: (K, Q) => { const y = Q.A[0][1] - 5, z = 0; K.box([Q.A[0][0], y - 3, z], [30, 5, 60], 'pad'); for (const s of [1, -1]) K.cyl([Q.A[0][0], y - 4, z + s * 22], [Q.A[0][0], FLOOR3, z + s * 22], 1.8, 'rail'); },
  twist: (K, Q) => { if (Q.m.eq === 'dumbbell') { const M = mid(Q.G[0], Q.G[1]); K.bell(M, norm(sub(Q.G[0], Q.G[1])), 4); } },
  pallof: (K, Q) => { const M = mid(Q.G[0], Q.G[1]); cab(K, M, [-78, M[1], M[2] * 0.4]); K.cyl(add(M, [0, -3, 0]), add(M, [0, 3, 0]), 1); },
  woodchop: (K, Q) => { const M = mid(Q.G[0], Q.G[1]); cab(K, M, [-72, 104, 10]); K.cyl(add(M, [0, -3, 0]), add(M, [0, 3, 0]), 1); },
  sidebend: (K, Q) => { if (Q.m.eq === 'cable') { cab(K, Q.G[0], [74, 4, 0]); grip(K, Q, 0); } else tool(K, Q, [0]); },
  extrot: (K, Q) => { cab(K, Q.G[0], [-70, Q.G[0][1], 14], { band: Q.m.eq === 'band' }); grip(K, Q, 0); },
  introt: (K, Q) => { cab(K, Q.G[0], [78, Q.G[0][1], 14]); grip(K, Q, 0); },
  extrotlie: (K, Q) => tool(K, Q, [0]),
  neckside: (K, Q) => { K.box([Q.hip[0] - 34, Q.hip[1] - 16.5, 0], [112, 5, 30], 'pad'); for (const x of [-80, 14]) K.cyl([Q.hip[0] + x, Q.hip[1] - 18, 0], [Q.hip[0] + x, FLOOR3, 0], 2, 'rail'); K.disc(add(Q.p.head, mv(Q.Rh, [9.5, 8, 2])), Q.Rh[0], 8, 3); },
  abductlie: (K, Q) => { if (Q.m.eq === 'band') ringBand(K, Q); }, clamshell: (K, Q) => ringBand(K, Q),
};
FRONT.adductseat = FRONT.abductseat;
function ringBand(K, Q) { const a = add(Q.K[0], norm(sub(Q.H[0], Q.K[0])), 5), b = add(Q.K[1], norm(sub(Q.H[1], Q.K[1])), 5); for (const z of [6, -6]) K.cyl(add(a, [0, 3, z]), add(b, [0, -3, z]), 1, 'band'); }

// ---------- Scène ----------
const BACK = new Set(['traps', 'delt_post', 'coiffe', 'dos', 'rhomboides', 'lombaires', 'triceps', 'fessiers', 'moyen_fessier', 'ischios', 'mollets']);
export const VIEWS = { face: [0, 0.06], side: [-90, 0.04], back: [180, 0.06], top: [0, 1.5] };
let V = null; // un seul moteur
class Engine {
  constructor() {
    this.r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); this.el = this.r.domElement; this.el.className = 'm3-cv';
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05;
    this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(28, 1, 5, 1500);
    this.hemi = new T.HemisphereLight(0xffffff, 0x8890a0, 1.5); this.s.add(this.hemi);
    const key = this.key = new T.DirectionalLight(0xffffff, 2.6); key.position.set(-70, 170, 110); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const c = key.shadow.camera; c.left = c.bottom = -115; c.right = c.top = 115; c.near = 20; c.far = 420; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.6; key.shadow.radius = 5; this.s.add(key, key.target);
    const rim = this.rim = new T.DirectionalLight(0xffffff, 1.5); rim.position.set(90, 90, -120); this.s.add(rim);
    const std = (o) => new T.MeshStandardMaterial(o);
    this.mats = { metal: std({ color: 0xb9bec8, metalness: 0.55, roughness: 0.32 }), rail: std({ color: 0x6d7480, metalness: 0.25, roughness: 0.5 }), plate: std({ color: 0x25272d, metalness: 0.1, roughness: 0.6 }), pad: std({ color: 0x3a3d46, roughness: 0.75 }), cable: std({ color: 0x9aa0ab, roughness: 0.6 }), rope: std({ color: 0x55504a, roughness: 0.95 }), band: std({ color: 0xff3344, roughness: 0.6 }) };
    this.kit = new Kit(this.s, this.mats);
    const fl = new T.Mesh(new T.CircleGeometry(150, 64), new T.ShadowMaterial({ opacity: 0.22 })); fl.rotation.x = -Math.PI / 2; fl.position.y = FLOOR3; fl.receiveShadow = true; this.s.add(fl); this.floor = fl;
    this.uni = { uAcc: { value: new T.Color(0xff3344) }, uAcc2: { value: new T.Color(0xff99aa) }, uSkin: { value: new T.Color(0xc4c8d0) }, uCl: { value: new T.Color(0x2e313a) } };
    const sk = this.skin = std({ color: 0xffffff, roughness: 0.62, metalness: 0 });
    sk.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float cl; attribute vec2 hl; varying float vCl; varying vec2 vHl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCl = cl; vHl = hl;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCl; varying vec2 vHl; uniform vec3 uAcc, uAcc2, uSkin, uCl;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        float fc = max(fwidth(vCl), 0.01), c1 = smoothstep(0.5 - fc, 0.5 + fc, vCl);
        vec3 base = mix(uSkin, uCl, c1);
        float p = smoothstep(0.38, 0.62, vHl.x), q = smoothstep(0.38, 0.62, vHl.y) * (1.0 - p);
        base = mix(base, mix(uAcc2, uCl, c1 * 0.72), q * 0.8); base = mix(base, mix(uAcc, uCl, c1 * 0.38), p * 0.94);
        diffuseColor.rgb = base;`); };
    this.az = this.el_ = 0; this.goal = [0, 0]; this.zoom = this.zoomG = 1; this.D = this.Dg = 300; this.speed = 1; this.play = true; this.t = 0; this.mesh = {};
    this.el.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    this.el.addEventListener('webglcontextrestored', () => { this.lost = false; this.dirty = true; });
  }
  body(B) {
    for (const k in this.mesh) this.mesh[k].visible = false;
    const key = B === BODY.f ? 'f' : 'm';
    if (!this.mesh[key]) { const bones = B.bones.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), m = new T.SkinnedMesh(B.g, this.skin); m.bindMode = 'detached'; m.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), new T.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.bones = bones; this.mesh[key] = m; this.s.add(m); }
    this.cur = this.mesh[key]; this.cur.visible = true; this.B = B;
  }
  // couleurs de l'appli : accent et fond de la carte
  theme(css) { const g = k => css.getPropertyValue(k).trim(), dark = lum(g('--label')) > 0.5, c = new T.Color(); const set = (u, v) => { try { u.value.set(v); } catch { } };
    set(this.uni.uAcc, hex(g('--accent') || '#e5484d')); this.uni.uAcc2.value.copy(this.uni.uAcc.value).lerp(c.set(dark ? 0xb9bdc8 : 0xe9ebf0), 0.5); this.mats.band.color.copy(this.uni.uAcc.value);
    this.uni.uSkin.value.set(dark ? 0xa9adb8 : 0xc9ccd4); this.uni.uCl.value.set(dark ? 0x23252c : 0x3a3e49); this.mats.pad.color.set(dark ? 0x4a4e59 : 0x3a3d46); this.mats.plate.color.set(dark ? 0x33363e : 0x25272d); this.mats.rail.color.set(dark ? 0x8a919e : 0x6d7480); this.floor.material.opacity = dark ? 0.45 : 0.2; this.hemi.intensity = dark ? 1.25 : 1.6; this.dirty = true; }
  load(e, B, o = {}) {
    this.body(B); this.e = e; this.m = moveOf(e); this.M = MOVES[this.m.k]; const mi = B.muscles, pr = new Set((o.primary || e.primaryMuscles || []).map(x => mi.indexOf(x))), se = new Set((o.secondary || e.secondaryMuscles || []).map(x => mi.indexOf(x)));
    const h = B.g.attributes.hl, a = h.array; for (let i = 0; i < B.n; i++) { let p = 0, q = 0; for (let j = 0; j < 3; j++) { const k = B.mi[i * 3 + j], w = B.mw[i * 3 + j]; if (pr.has(k)) p = Math.max(p, w); else if (se.has(k)) q = Math.max(q, w); } a[i * 2] = p; a[i * 2 + 1] = q; } h.needsUpdate = true;
    const T0 = e.tempo || [2, 0, 1, 0]; this.tp = this.M.timed ? (this.M.walk ? [0.55, 0, 0.55, 0] : [2.4, 0, 2.4, 0]) : T0.some(x => x > 0) ? T0 : [2, 0, 1, 0];
    FLOOR3 = floorOf(this.m, B); this.floor.position.y = FLOOR3;
    // cadrage : tout le mouvement tient dans l'image
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of [0, 0.5, 1]) { const Q = solve(this.m, s, B), pts = [[Q.p.head, 15], ...Q.G.map(x => [x, 7]), ...Q.A.map(x => [x, 8]), ...Q.toe.map(x => [x, 6]), ...Q.K.map(x => [x, 7]), ...Q.E.map(x => [x, 6]), [Q.hip, 13]]; for (const [p, r] of pts) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], p[j] - r); hi[j] = Math.max(hi[j], p[j] + r); } }
    const g0 = [...lo], g1 = [...hi]; this.cur ??= null; for (const s of [0, 1]) { this.pose(s); for (const k in this.kit.pool) this.kit.pool[k].l.forEach(x => { if (!x.visible) return; const e = x.matrix.elements; for (let j = 0; j < 3; j++) { const ext = (Math.abs(e[j]) + Math.abs(e[4 + j]) + Math.abs(e[8 + j])) * 0.5, c = e[12 + j], m = j === 1 ? 14 : 20; g0[j] = Math.max(lo[j] - m, Math.min(g0[j], c - ext)); g1[j] = Math.min(hi[j] + m, Math.max(g1[j], c + ext)); } }); }
    for (let j = 0; j < 3; j++) { lo[j] = g0[j]; hi[j] = g1[j]; }
    this.ct = mid(lo, hi); this.size = sub(hi, lo); const back = (o.primary || e.primaryMuscles || []).filter(x => BACK.has(x)).length * 2 > (o.primary || e.primaryMuscles || []).length;
    const lie = Math.abs(this.size[2]) > this.size[1] * 1.25; const fc = this.m.eq === 'cable' && !this.M.front && ['curl', 'facepull', 'archer', 'pushdown', 'straightarm', 'rowcable', 'cablecrunch'].includes(this.m.k);
    this.home = CAM[this.m.k] || [this.M.front && this.m.k !== 'flybench' ? (back ? 150 : 28) : back ? (fc ? -112 : -128) : fc ? -72 : -48, lie ? 0.36 : 0.16]; this.view(null); this.t = 0; this.zoom = 1; this.last = -1; [this.az, this.el_] = this.goal; this.D = this.Dg; this.dirty = true;
  }
  view(k) { this.free = false; const v = k ? VIEWS[k] : this.home; let a = v[0] * Math.PI / 180; a += Math.round((this.az - a) / 2 / Math.PI) * 2 * Math.PI; this.goal = [a, v[1]]; this.zoomG = 1; this.Dg = this.fit(a, v[1]); this.vw = k || ''; }
  // distance pour que tout tienne dans l'image, vu sous cet angle
  fit(az, el) { const ty = Math.tan(14 * Math.PI / 180), tx = ty * this.cam.aspect, h = mul(this.size, 0.5), f = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], x = [Math.cos(az), 0, -Math.sin(az)], y = cross(f, x); let D = 60;
    for (let i = 0; i < 8; i++) { const p = [i & 1 ? h[0] : -h[0], i & 2 ? h[1] : -h[1], i & 4 ? h[2] : -h[2]]; D = Math.max(D, dot(p, f) + Math.max(Math.abs(dot(p, x)) / tx, Math.abs(dot(p, y)) / ty)); } return D * 1.03; }
  resize(w, h) { const dpr = Math.min(this.maxPx || 2, devicePixelRatio || 1); if (this.w === w && this.h === h && this.dpr === dpr) return; this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; if (this.size) { this.Dg = this.D = this.fit(...this.goal); } }
  pose(s) {
    const Q = this.Q = solve(this.m, s, this.B), B = this.B, b = this.cur.bones;
    B.bones.forEach((n, i) => { const R = Q.R[n], p = sub(Q.p[n], mv(R, B.rest[n])); b[i].matrixWorld.set(R[0][0], R[1][0], R[2][0], p[0], R[0][1], R[1][1], R[2][1], p[1], R[0][2], R[1][2], R[2][2], p[2], 0, 0, 0, 1); });
    this.kit.begin(); if (this.M.front && this.m.k !== 'flybench') FRONT[this.m.k]?.(this.kit, Q); else gearSide(this.kit, Q); this.kit.end();
  }
  camera() {
    const D = this.D / this.zoom, ce = Math.cos(this.el_);
    this.cam.position.set(this.ct[0] + Math.sin(this.az) * ce * D, this.ct[1] + Math.sin(this.el_) * D, this.ct[2] + Math.cos(this.az) * ce * D); this.cam.up.set(0, 1, 0); if (this.el_ > 1.3) { const k = Math.min(1, (this.el_ - 1.3) / 0.2); this.cam.up.set(-Math.sin(this.az) * k, 1 - k, -Math.cos(this.az) * k).normalize(); } this.cam.lookAt(...this.ct);
    this.key.target.position.set(this.ct[0], 30, this.ct[2]); this.key.position.set(this.ct[0] - 70, 190, this.ct[2] + 100);
  }
  render() { this.camera(); this.r.render(this.s, this.cam); }
}
const CAM = { abductseat: [28, 0.2], pulldown: [140, 0.14], upright: [40, 0.14], clamshell: [150, 0.5], abductlie: [150, 0.35] };
let PX = null;
const px = v => { PX ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); PX.clearRect(0, 0, 1, 1); PX.fillStyle = '#888'; PX.fillStyle = v || '#888'; PX.fillRect(0, 0, 1, 1); return [...PX.getImageData(0, 0, 1, 1).data]; };
const hex = v => '#' + px(v).slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join('');
const lum = v => { const m = px(v); return (m[0] * 0.3 + m[1] * 0.59 + m[2] * 0.11) / 255; };

// ---------- Utilisation ----------
export async function engine(sex) { T ??= await import('../mv3d/three.js'); const B = await loadBody(sex); V ??= new Engine(); return { V, B }; }
export const prefetch = sex => ['three.js', sex === 'f' ? 'f.gz' : 'm.gz'].reduce((p, f) => p.then(() => fetch(`mv3d/${f}`)).then(x => x.blob()), Promise.resolve()).catch(() => {});
// Affiche le mouvement de l'exercice e dans la boîte. o = { sex, free (plein écran : tous les gestes), onTick(phase, position 0 à 1), onState(joue, vitesse, vue) }
// Le moteur passe de boîte en boîte : une fiche ouverte par-dessus le prend, et le rend à celle du dessous en se fermant.
const STACK = []; let running = false;
export async function mount(box, e, o = {}) {
  const { B } = await engine(o.sex); if (!box.isConnected) return null;
  const h = { box, e, o, B, t: 0, play: o.play ?? !matchMedia('(prefers-reduced-motion: reduce)').matches, speed: o.speed || 1, seen: true };
  h.api = { toggle: v => { h.play = v ?? !h.play; say(h); }, speed: v => { h.speed = v; say(h); }, view: k => { V.view(k); say(h); }, state: () => ({ play: h.play, speed: h.speed, t: h.t, view: V.vw }), engine: () => V, seek: s => { h.play = false; h.fix = s; V.dirty = true; say(h); } };
  gestures(h); STACK.push(h); grab(h); if (!running) { running = true; let last = performance.now(); const loop = now => { const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now; slow(raw); running = tick(dt); if (running) requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  return h.api;
}
// téléphone trop lent (moins de 24 images par seconde en moyenne sur 40 images) : image moins fine, puis sans ombres
let nf = 0, sf = 0;
function slow(dt) { if (document.hidden || dt > 1) return; sf += dt; if (++nf < 40) return; const a = sf / nf; nf = sf = 0; if (a < 1 / 24 || V.cut > 1) return; V.cut = (V.cut || 0) + 1; if (V.cut === 1) V.maxPx = 1; else { V.key.castShadow = false; } V.dirty = true; }
const say = h => h.o.onState?.(h.play, h.speed, V.vw);
function grab(h) { V.holder = h; h.box.appendChild(V.el); V.size = null; V.resize(h.box.clientWidth, h.box.clientHeight); V.load(h.e, h.B); V.theme(getComputedStyle(h.box)); h.ro?.disconnect(); say(h); }
function tick(dt) {
  while (STACK.length && !STACK.at(-1).box.isConnected) STACK.pop();
  const h = STACK.at(-1); if (!h) { V.holder = null; V.el.remove(); return false; }
  if (V.holder !== h) grab(h);
  if (document.hidden || V.lost) return true;
  const w = h.box.clientWidth, hh = h.box.clientHeight; if (!w || !hh) return true; V.resize(w, hh);
  const r = h.box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return true;
  const T0 = V.tp.reduce((a, b) => a + b, 0); if (h.play) { h.fix = null; h.t += dt * h.speed; }
  const { s, i } = phaseAt(V.tp, h.t), q = h.fix ?? s;
  if (q !== V.last || V.dirty) { V.pose(q); V.last = q; V.need = true; }
  if (h.play || V.dirty) h.o.onTick?.(i, (h.t % T0) / T0);
  const k = 1 - Math.exp(-dt * 9), g = V.goal; if (V.free) { for (const j of ['va', 've']) V[j] *= Math.exp(-dt * 5); if (!h.down) { V.az += V.va * dt; if (Math.abs(V.va) > 0.02) V.need = true; } }
  else for (const [n, v] of [['az', g[0]], ['el_', g[1]], ['D', V.Dg], ['zoom', V.zoomG]]) if (Math.abs(V[n] - v) > 1e-3) { V[n] += (v - V[n]) * k; V.need = true; }
  if (V.need || V.dirty) { V.render(); V.need = V.dirty = false; if (!h.ready) { h.ready = true; h.box.classList.add('on'); h.o.onReady?.(); } }
  return true;
}
// 1 doigt = tourner (dans la fiche, seulement de gauche à droite pour pouvoir faire défiler), 2 doigts = zoomer, toucher = pause
function gestures(h) {
  const b = h.box, P = new Map(); let x0, y0, lx, ly, t0, lock = false, d0 = 0, z0 = 1, lt = 0, tapT = 0;
  const free = () => { V.free = true; V.zoomG = V.zoom; V.vw = '-'; say(h); };
  b.addEventListener('pointerdown', e => { if (V?.holder !== h || e.target.closest('button')) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { x0 = lx = e.clientX; y0 = ly = e.clientY; t0 = lt = performance.now(); lock = false; h.down = true; V.va = V.ve = 0; } else if (P.size === 2 && h.o.free) { const [p, q] = [...P.values()]; d0 = Math.hypot(p[0] - q[0], p[1] - q[1]); z0 = V.zoom; if (!V.free) free(); lock = true; } });
  b.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || V?.holder !== h) return; P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size >= 2) { if (h.o.free) { const [p, q] = [...P.values()]; V.zoom = V.zoomG = Math.max(0.7, Math.min(3.2, z0 * Math.hypot(p[0] - q[0], p[1] - q[1]) / (d0 || 1))); V.need = true; } return; }
    const dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now();
    if (!lock) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return; if (!h.o.free && Math.abs(e.clientY - y0) > Math.abs(e.clientX - x0)) { P.clear(); h.down = false; return; } lock = true; const sh = b.closest('.sheet'); if (sh) sh.rot3d = true; try { b.setPointerCapture(e.pointerId); } catch { } free(); lx = e.clientX; ly = e.clientY; return; }
    const k = Math.PI * 1.15 / Math.max(260, b.clientWidth); V.az -= dx * k; if (h.o.free) V.el_ = Math.max(-0.45, Math.min(1.5, V.el_ + dy * k)); V.va = -dx * k / Math.max(0.008, (now - lt) / 1000) * 0.5 + (V.va || 0) * 0.5; V.ve = 0; lt = now; lx = e.clientX; ly = e.clientY; V.need = true;
  });
  const up = e => { if (!P.delete(e.pointerId)) return; if (P.size) { const q = [...P.values()][0]; [lx, ly] = q; return; } h.down = false; const sh = b.closest('.sheet'); if (sh) setTimeout(() => { sh.rot3d = false; }, 0); const now = performance.now(); if (now - lt > 90) V.va = 0; V.va = Math.max(-5, Math.min(5, V.va || 0));
    if (!lock && e.type === 'pointerup' && now - t0 < 350) { if (h.o.free && now - tapT < 320) { tapT = 0; h.api.view(null); h.api.toggle(true); } else { tapT = now; h.api.toggle(); } } };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  if (h.o.free) b.addEventListener('wheel', e => { e.preventDefault(); if (!V.free) free(); V.zoom = V.zoomG = Math.max(0.7, Math.min(3.2, V.zoom * Math.exp(-e.deltaY * 0.0015))); V.need = true; }, { passive: false });
}
