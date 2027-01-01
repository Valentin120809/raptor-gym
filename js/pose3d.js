// v2.5 : pose du mannequin 3D. Reprend les poses de js/move.js (vue de profil ou de face, en 2D), retrouve la 3e dimension,
// puis calcule la position et la rotation de chaque os. Aucun dessin ici (voir js/move3d.js). Contrôle : node dev/move3dcheck.mjs.
// Repère : x = gauche du corps, y = haut, z = avant ; le sol est à y = FLOOR3. Côté 0 = gauche du corps (x > 0), 1 = droite.
import { LEN, GROUND, MOVES, poseAt, sideJoints } from './move.js';
export const FLOOR3 = -2.6;
// suspendu (tractions, dips) : le sol descend sous les pieds
export const floorOf = (m, B) => { let y = FLOOR3; if (MOVES[m.k].hang || /^dips/.test(m.k)) for (const s of [0, 0.5, 1]) { const Q = solve(m, s, B); for (const q of [...Q.toe, ...Q.A, ...Q.K]) y = Math.min(y, q[1] - 7); } return y; };
const RD = Math.PI / 180;
// ---------- Petits calculs ----------
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mid = (a, b, t = 0.5) => add(mul(a, 1 - t), b, t);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const orth = (a, d) => { const v = sub(a, mul(d, dot(a, d))); return len(v) < 1e-4 ? norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])) : norm(v); };
// matrices 3×3 rangées par colonnes
export const mv = (M, p) => [M[0][0] * p[0] + M[1][0] * p[1] + M[2][0] * p[2], M[0][1] * p[0] + M[1][1] * p[1] + M[2][1] * p[2], M[0][2] * p[0] + M[1][2] * p[1] + M[2][2] * p[2]];
const mm = (A, B) => [mv(A, B[0]), mv(A, B[1]), mv(A, B[2])], tr_ = M => [0, 1, 2].map(i => [M[0][i], M[1][i], M[2][i]]);
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const basis = (d, h) => { const q = orth(h, d); return [d, q, cross(d, q)]; };
export const rotAx = (a, t) => { const c = Math.cos(t), s = Math.sin(t), k = 1 - c, [x, y, z] = a; return [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]; };
const swing = (a, b) => { const x = cross(a, b), s = len(x), c = dot(a, b); return s < 1e-5 ? (c > 0 ? I3 : rotAx(orth([0, 0, 1], a), Math.PI)) : rotAx(mul(x, 1 / s), Math.atan2(s, c)); }; // plus petite rotation de a vers b
const quat = M => { const [a, b, c] = M, t = a[0] + b[1] + c[2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(b[2] - c[1]) / s, (c[0] - a[2]) / s, (a[1] - b[0]) / s, s / 4]; }
  else if (a[0] > b[1] && a[0] > c[2]) { const s = Math.sqrt(1 + a[0] - b[1] - c[2]) * 2; q = [s / 4, (b[0] + a[1]) / s, (c[0] + a[2]) / s, (b[2] - c[1]) / s]; }
  else if (b[1] > c[2]) { const s = Math.sqrt(1 + b[1] - a[0] - c[2]) * 2; q = [(b[0] + a[1]) / s, s / 4, (c[1] + b[2]) / s, (c[0] - a[2]) / s]; }
  else { const s = Math.sqrt(1 + c[2] - a[0] - b[1]) * 2; q = [(c[0] + a[2]) / s, (c[1] + b[2]) / s, s / 4, (a[1] - b[0]) / s]; }
  return q; };
const mat = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
export const slerp = (A, B, t) => { const a = quat(A); let b = quat(B), c = a.reduce((s, x, i) => s + x * b[i], 0); if (c < 0) { b = b.map(x => -x); c = -c; } const q = a.map((x, i) => c > 0.9995 ? lerp(x, b[i], t) : (Math.sin((1 - t) * Math.acos(c)) * x + Math.sin(t * Math.acos(c)) * b[i]) / Math.sin(Math.acos(c))), l = Math.hypot(...q); return mat(q.map(x => x / l)); };
// angle 2D de move.js (0 = bas, 90 = avant, 180 = haut) → direction 3D dans le plan de profil
const D3 = a => [0, -Math.cos(a * RD), Math.sin(a * RD)];
// direction [el, az] de move.js (vue de face) → 3D ; s = +1 à gauche du corps
const V3 = (d, s) => { const e = d[0] * RD, a = d[1] * RD; return [s * Math.sin(e) * Math.sin(a), -Math.cos(e), Math.sin(e) * Math.cos(a)]; };
// membre à 2 segments : pole = côté vers lequel pointe le coude ou le genou
function limb(A, T, a, b, pole) {
  const v = sub(T, A), L = len(v), c = mul(v, 1 / (L || 1)), d = clamp(L, Math.abs(a - b) + 0.5, a + b - 0.06), x = (a * a + d * d - b * b) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x)), p = orth(pole, c);
  return { m: add(add(A, c, x), p, y), e: add(A, c, d), h: norm(cross(p, c)) };
}
const at2 = (x, s) => Array.isArray(x) ? lerp(x[0], x[1], s) : x;

// ---------- Ce que la vue 2D ne dit pas ----------
// gx = écart de chaque main au milieu du corps ; t = où pointe le pouce (m intérieur, l extérieur, f avant, b arrière, u haut, d bas, n neutre ; capitale = par rapport au sol) ;
// st = écart de chaque pied ; to = pieds ouverts (degrés) ; ko = genoux vers l'extérieur ; open = mains ouvertes ; G = la main se cale sur la barre ;
// pel = angle du bassin quand le dos s'enroule ; adj = petites corrections de la pose 2D ; el = coudes écartés ; eyes = tête
const BAR = { gx: 20, t: 'm' }, BELL = { t: 'n' };
const PRESS = { t: 'm' };
const KN = { st: 11 };
const ALT = { flybench: 'flybench3' }; // écarté couché : move.js le montre vu du dessus, ici on reprend une pose de profil
export const M3 = {
  flybench3: { gx: [7, 55], t: 'u', st: 17, to: 20 }, flydecl3: { gx: [7, 55], t: 'u', st: 8 },
  squat: { st: 15, to: 22, ko: 10, back: 25 }, goblet: { st: 15, to: 22, ko: 12, gx: 3.4, t: 'b', cup: 1 }, frontsq: { st: 15, to: 20, ko: 10, front: 15 },
  hack: { st: 12, to: 12, ko: 4, gx: 17, t: 'm' }, pistol: { st: 4, gx: 9, t: 'u', open: 1, st2: 7 }, sissy: { gx: 12, t: 'm', open: 1 },
  legpress: { st: 12, to: 10, ko: 5, gx: 19, t: 'f' }, lunge: { st: 8, t: 'n', back: 24 }, bulgarian: { st: 8, t: 'n', back: 24 }, stepup: { st: 8, t: 'n', back: 24 },
  lungelat: { t: 'n' },
  hinge: { st: 10, to: 10, gx: 19, t: 'm', ko: 2, adj: { b: { tr: 122, th: 70, sh: -18 } } }, rdl: { st: 9, to: 6, gx: 18, t: 'm' }, goodmorning: { st: 12, to: 12, back: 24 },
  swing: { st: 16, to: 20, ko: 6, gx: 2.6, t: 'm' }, backext: { gx: 3, t: 'u', open: 1, st: 8 }, hipthrust: { st: 13, to: 12, ko: 4, gx: 20, t: 'm', hh: 1 }, bridge: { st: 11, to: 6, gx: 20, t: 'm', open: 1 },
  legext: { st: 9, gx: 17, t: 'f' }, legcurl: { st: 9, gx: 15, t: 'm' }, legcurlseat: { st: 9, gx: 13, t: 'm' }, legcurlstand: { st: 8, gx: 12, t: 'u' }, nordic: { st: 9, gx: 12, t: 'm', open: 1 },
  calf: { st: 9, back: 24, mac: { gx: 16, t: 'm' }, t: 'n' }, calfpress: { st: 10, gx: 19, t: 'f' }, calfseat: { st: 10, gx: 11, t: 'm' }, tibialis: { st: 9, open: 1, t: 'f' }, tibseat: { st: 5, gx: 18, t: 'm', open: 1 },
  bench: { gx: 23, t: 'm', st: 17, to: 20, flare: 1 }, incline: { gx: 23, t: 'm', st: 17, to: 20 }, decline: { gx: 23, t: 'm', st: 8 },
  chestpress: { st: 13, to: 10, t: 'm', gx: [17, 25] }, chestinc: { st: 13, to: 10, t: 'm', gx: [16, 24] }, chestdec: { st: 13, to: 10, t: 'm', gx: [17, 24] },
  pushup: { gx: 20, st: 5, flat: 1, el: 8 }, pushupknee: { gx: 20, st: 7, flat: 1, el: 8 }, pushupinc: { gx: 20, st: 5, flat: 1, el: 8 }, pushupdec: { gx: 20, st: 5, flat: 1, el: 8 },
  dips: { gx: 20, dip: 1, st: 7, el: 3 }, dipschest: { gx: 22, dip: 1, st: 7, el: 7 }, dipsup: { gx: 18, dip: 1, st: 7, el: 1 }, benchdip: { gx: 17, flat: 1, st: 7 },
  ohp: { gx: 21, t: 'm', st: 11, to: 8 }, ohpseat: { gx: 21, t: 'm', st: 15, to: 15 }, pushpress: { gx: 21, t: 'm', st: 12, to: 10, ko: 2 }, landmine: { gx: 4, t: 'n', st: 11, adj: {} },
  frontraise: { gx: 14, t: 'm' }, pullover: { gx: 2.6, t: 'b', st: 17, to: 20, cup: 1 }, serratus: { t: 'm', gx: 11, st: 10 },
  straightarm: { gx: 17, t: 'm' }, row: { gx: 20, t: 'm', st: 11, to: 8 }, rowdb: { t: 'n', gx: 17, gx2: 15, st: 9, flat2: 1 }, rowcable: { gx: 5, t: 'n', st: 9 }, rowmach: { gx: 17, t: 'n', st: 12 }, rowchest: { t: 'n', gx: 18, st: 9 },
  invrow: { gx: 21, t: 'm', st: 7, G: 1 }, facepull: { t: 'u', gx: [21, 7] }, archer: { t: 'm', gx: [8, 6], gx2: 10, st: 10 },
  curl: { gx: 17, t: 'l', st: 9 }, bayesian: { t: 'l', gx: 16 }, curlincline: { gx: 21, t: 'l', st: 14, to: 10 }, preacher: { gx: 13, t: 'l', st: 15, to: 12 }, concentration: { gx: 6, t: 'l', st: 17, to: 18, ko: 3, gx2: 15, open2: 1 }, spider: { gx: 16, t: 'l', st: 9 },
  wrist: { gx: 10, t: 'l', st: 11 }, pushdown: { gx: 12, t: 'm', st: 9 }, overhead: { gx: 5, t: 'n', st: 9 }, skull: { gx: 11, t: 'm', st: 17, to: 20, el: -3 }, kickback: { gx: 16, t: 'n', st: 9 },
  crunch: { pel: [270, 269], gx: 9, t: 'd', open: 1, temple: 1, st: 10 }, crunchdecl: { pel: [272, 284], temple: 1, open: 1, st: 9, t: 'd' }, cablecrunch: { pel: [158, 170], gx: 7, t: 'n', st: 9 }, crunchseat: { pel: [184, 189], gx: 13, t: 'n', st: 11 },
  hangraise: { pel: [206, 181], gx: 20, t: 'm', G: 1, st: 7 }, hangknee: { pel: [208, 181], gx: 20, t: 'm', G: 1, st: 7 }, chair: { pel: [206, 181], gx: 18, t: 'u', st: 7, el: 2 }, legraise: { pel: [282, 270], gx: 17, flat: 1, st: 6 },
  plank: { gx: 13, t: 'u', st: 6, el: 0 }, wheel: { gx: 8, t: 'm', st: 8, adj: {} }, deadbug: { gx: 16, t: 'n', open: 1, st: 9 }, bicycle: { pel: [270, 270], temple: 1, open: 1, t: 'd', st: 9 },
  kneedrive: { st: 8, t: 'n' }, kick: { st: 8, gx: 12, t: 'm' }, scappush: { gx: 18, st: 5, flat: 1 }, neck: { gx: 7, t: 'd', open: 1, st: 17, to: 20 }, neckext: { gx: 8, t: 'd', open: 1, st: 8 }, farmer: { gx: 21, t: 'f', st: 8 },
  // vue de face
  abduct: { hips: 'LR' }, adduct: { hips: 'LR' }, abductseat: { t: 'f', open: 0 }, latwalk: { hips: 'LR' },
  fly: { t: 'u', hips: 'u' }, flyseat: { t: 'u' }, flyinc: { t: 'm' }, latraise: { t: 'f', hips: 'u' }, latraiseseat: { t: 'f' }, latraisemach: { t: 'u' },
  upright: { t: 'm' }, shrug: { t: 'f' }, pullup: { t: 'm', G: 1, wz: 0, dz: [-9, -1], dy: [0, -6], ft: 40 }, pulldown: { t: 'm', G: 1, wz: [9, 7] }, scapup: { t: 'm', G: 1, dz: [-3, -2], dy: [-6, -6], ft: 40 },
  reversefly: { t: 'f' }, revflystand: { t: 'u' }, revflyseat: { t: 'u' }, sideplank: { flatR: 1 }, copenhagen: { flatR: 1 }, twist: { yaw: [38, -38], t: 'n' }, pallof: { t: 'n' }, woodchop: { yaw: [30, -30], t: 'n' }, sidebend: { t: 'f', hips: 'R' },
  extrot: { t: 'u', hips: 'R' }, introt: { t: 'u', hips: 'R' }, extrotlie: {}, neckside: {}, abductlie: {}, clamshell: {},
};
// selon l'exercice : prise et matériel
export function cfgOf(m) {
  const id = m.opt?.id || '', c = { ...(M3[m.k] || {}) }, bar = ['barbell', 'ezbar', 'smith'].includes(m.eq);
  if (m.eq === 'machine' && c.mac) Object.assign(c, c.mac);
  if (/hammer|neutral|rope|trapbar/.test(id)) c.t = 'n';
  if (/reverse_curl|reverse_wrist/.test(id)) c.t = 'm';
  if (/supi|chin_up/.test(id) && m.k !== 'curl') c.t = 'l';
  if (/wide/.test(id) && ['bench', 'row', 'rowcable'].includes(m.k)) { c.gx = m.k === 'bench' ? 29 : 23; c.t = 'm'; }
  if (/close_grip|bench_close|diamond/.test(id)) c.gx = id.includes('diamond') ? 4.5 : 14;
  if (/diamond/.test(id)) c.el = 2;
  if (/sumo/.test(id)) Object.assign(c, { st: 27, to: 42, ko: 16, gx: 11 });
  if (/squat_wide/.test(id)) Object.assign(c, { st: 23, to: 34, ko: 20 });
  if (/hack_squat_narrow/.test(id)) c.st = 8;
  if (/trapbar/.test(id)) c.gx = 22;
  if (id === 'rdl_db' || id === 'rdl_uni') c.gx = 15;
  if (/^db_curl|cable_curl_uni|hammer_curl/.test(id)) c.gx = m.eq === 'cable' ? 8 : 20;
  if (id === 'hammer_curl_rope') c.gx = 7;
  if (id === 'skull_crusher_db' || id === 'preacher_curl_db') { c.gx = 14; if (m.k === 'skull') c.t = 'n'; }
  if (id === 'overhead_ext_db') Object.assign(c, { gx: 2.6, t: 'b', cup: 1 });
  if (/overhead_ext.*uni/.test(id)) c.gx = 12;
  if (id === 'pushdown_rope') c.gx = [14, 7];
  if (id === 'pushdown_uni') c.gx = 15;
  if (id === 'arnold_press') c.t2 = ['m', 'l'];
  if (/machine_row_pron/.test(id)) { c.t = 'm'; c.gx = 22; }
  if (id === 'cable_row' ) c.gx = 5;
  if (/cable_row_uni/.test(id)) c.gx = 12;
  if (/tbar_row/.test(id)) Object.assign(c, { gx: 7, t: 'n' });
  if (id === 'kb_swing_uni') c.gx = 5;
  if (id === 'goblet_squat_kb') Object.assign(c, { t: 'u', gx: 6, cup: 0 });
  if (/front_raise_uni/.test(id)) c.gx = 14;
  if (/wrist_curl_db/.test(id)) c.gx = 13;
  // haltères aux poussées : écart donné par le raccourci de la vue de profil
  if (m.eq === 'dumbbell' && ['bench', 'incline', 'decline', 'ohp', 'ohpseat'].includes(m.k)) { c.gx = m.k.startsWith('ohp') ? [16, 29] : [16, 30]; if (/neutral/.test(id)) c.gx = [16, 22]; }
  return c;
}

// ---------- Pose ----------
export function solve(m, s, B) {
  if (ALT[m.k]) m = { ...m, k: m.opt?.id === 'db_fly_decline' ? 'flydecl3' : ALT[m.k] };
  const M = MOVES[m.k], c = cfgOf(m), rs = B.rest, P = poseAt(m, s), uni = !!m.opt?.uni;
  if (c.adj) for (const k of ['a', 'b']) if (c.adj[k]) for (const j in c.adj[k]) { const w = k === 'a' ? 1 - s : s, b0 = poseAt(m, k === 'a' ? 0 : 1)[j]; P[j] += (c.adj[k][j] - b0) * w; }
  const Q = { m, c, s, P, uni, R: {}, p: {}, S: [], E: [], W: [], G: [], H: [], K: [], A: [], hb: [], toe: [] };
  const hw = rs.th1L[0], X = [1, 0, 0];
  let Rc, Rp, Rh, hip, J = null, rotZ = null;
  const ms0 = [0, LEN.tr, rs.ua1L[2]];
  if (!M.front) {
    J = sideJoints(P); const p3 = q => [0, GROUND - q[1], q[0] - 110], fr = a => [X, D3(a), D3(a - 90)];
    let chest = P.tr, pel = P.tr;
    if (c.pel) { pel = at2(c.pel, s); chest = pel + (P.tr - pel) * 1.6; }
    Rc = fr(chest); Rp = fr(pel); Rh = fr(chest + (P.nk || (P.tr < 180 && m.k !== 'backext' ? (180 - P.tr) * 0.5 * smooth((P.tr - 80) / 25) : 0))); hip = p3(J.hip); Q.p3 = p3;
  } else {
    const [, cx, hy] = P.at, l = (P.lean || 0) * RD, q = (P.pitch || 0) * RD, fr = (l_, q_) => { const u = [Math.sin(l_) * Math.cos(q_), Math.cos(l_) * Math.cos(q_), Math.sin(q_)], f = orth([0, 0, 1], u); return [cross(u, f), u, f]; };
    hip = [cx - 110, GROUND - hy, at2(c.dz || 0, s)]; hip[1] += at2(c.dy || 0, s);
    Rc = fr(l, q); Rp = Rc; Rh = fr(l + (P.hd || 0) * RD, (P.hpitch ?? P.pitch ?? 0) * RD);
    if (c.yaw) { const y = at2(c.yaw, s) * RD; Rc = mm(rotAx(Rc[1], y), Rc); Rh = mm(rotAx(Rh[1], y * 0.5), Rh); }
    if (P.rot) { rotZ = rotAx([0, 0, 1], -P.rot * RD); const ct = [cx - 110, GROUND - hy - LEN.th - LEN.sh, hip[2]]; hip = add(ct, mv(rotZ, sub(hip, ct))); Rc = mm(rotZ, Rc); Rp = mm(rotZ, Rp); Rh = mm(rotZ, Rh); }
    c.own3?.(Q);
  }
  // colonne : le bassin et la poitrine peuvent avoir des angles différents, les vertèbres font la courbe
  const setSpine = h => {
    Q.R.pel = Rp; Q.p.pel = add(h, mv(Rp, rs.pel)); let pv = 'pel';
    for (const [b, t] of [['sp5', 0.2], ['sp4', 0.45], ['sp3', 0.7], ['sp2', 0.9], ['sp1', 1]]) { Q.p[b] = add(Q.p[pv], mv(Q.R[pv], sub(rs[b], rs[pv]))); Q.R[b] = Rp === Rc ? Rc : slerp(Rp, Rc, t); pv = b; }
    Q.p.nk = add(Q.p.sp1, mv(Rc, sub(rs.nk, rs.sp1))); Q.R.nk = slerp(Rc, Rh, 0.5); Q.p.head = add(Q.p.nk, mv(Q.R.nk, sub(rs.head, rs.nk))); Q.R.head = Rh;
    Q.ms = add(Q.p.sp1, mv(Rc, sub(ms0, rs.sp1)));
  };
  setSpine(hip);
  let shift = [0, 0, 0];
  if (J && (P.at[0] === 'sho' || (c.pel && P.at[0] !== 'hip' && P.at[0] !== 'kne'))) { shift = sub(Q.p3(J.sho), Q.ms); shift = add(shift, mul(Rc[2], rs.ua1L[2])); hip = add(hip, shift); setSpine(hip); }
  Q.hip = hip; Q.Rc = Rc; Q.Rp = Rp; Q.Rh = Rh; Q.J = J;
  const ms = Q.ms, up = Rc[1], fw = Rc[2], xc = Rc[0];
  // ---------- bras ----------
  for (const i of [0, 1]) {
    const sg = i ? -1 : 1, sf = i ? 'R' : 'L', S0 = rs['ua1' + sf], C0 = rs['cla' + sf], chest = q => add(Q.p.sp1, mv(Rc, sub(q, rs.sp1)));
    const base = chest(S0), cla = chest(C0), isB = J && i === 0, k = isB ? '2' : '';
    let W, E, abs = false, hk = M.front ? (i ? 'L' : 'R') : '', pole = null, el = P.el || 0, pr = P.pr || 0, barG = !!c.G, tMode = c.t || 'n', open = c.open, dir = null, flat = c.flat, gx = c.gx;
    const off = (u, f, x = 0) => add(add(add(base, up, u), fw, f), xc, x * sg);
    if (J) {
      const e2 = J['elb' + k] || J.elb, w2 = J['wri' + k] || J.wri, d2 = q => [0, J.arm[1] - q[1], q[0] - J.arm[0]], de = d2(e2), dw = d2(w2);
      const own = isB && (P.hand2 || P.hr2 || P.aw2 || P.aB2 || P.ua2 != null); // bras gauche avec sa propre pose
      if (isB) { if (c.gx2 != null) gx = c.gx2; else if (own && P.ua2 != null) gx = null; if (c.flat2 && own) flat = 1; if (c.open2 && own) open = 1; if (own && uni) { barG = false; if (P.aw2 || P.aB2) { open = 1; } } }
      abs = !!(isB && own ? P.hand2 : P.hand) ; if (P.aw || P.aB) abs = false;
      const out = Math.sqrt(Math.max(0, LEN.ua ** 2 - de[1] ** 2 - de[2] ** 2)), fl = Math.sqrt(Math.max(0, LEN.fa ** 2 - (dw[1] - de[1]) ** 2 - (dw[2] - de[2]) ** 2));
      const ex = Math.max(out, 2.2) + (c.el || 0); E = add(base, [sg * ex, de[1], de[2]]);
      W = abs ? Q.p3(w2) : add(base, [0, dw[1], dw[2]]); W[0] = gx != null ? sg * at2(gx, s) : base[0] + sg * (ex - fl * 0.8 + (out < 6 ? 2.5 : 0));
      if (c.temple) { W = off(13, 6.5, -6.5); E = off(3, 4, 22); flat = 0; dir = norm(add(add(mul(up, 0.75), xc, -0.35 * sg), fw, -0.5)); tMode = 'd'; }
      const aB = P.aB && P.aB[0] === -8 && P.aB[1] === -17;
      if (aB && c.back) { W = off(4.2, -9.5); W[0] = sg * c.back; E = add(off(-22, -16), [sg * 9, 0, 0]); barG = true; tMode = 'm'; gx = 1; Q.onBack = 1; }
      if (c.front && P.aB) { W = off(3.5, 9.5); W[0] = sg * c.front; E = off(-3, 24, 3); tMode = 'm'; open = 0.5; Q.front = 1; dir = norm(add(mul(fw, -1), up, 0.45)); barG = true; }
      if (c.cup && m.eq === 'dumbbell') { dir = m.k === 'goblet' ? norm(add(mul(up, 1), fw, 0.25)) : null; open = 0.6; }
      if (m.k === 'crunch' || m.k === 'bicycle') flat = 0;
    } else {
      const U = P['U' + hk] ?? P.U, F = P['F' + hk] ?? P.F ?? U, h = P['h' + hk], w = P['w' + hk], q = P['p' + hk], dflt = !U && !h && !w && !q, sd = i ? -1 : 1;
      const onHip = c.hips && (c.hips.includes(hk === 'R' ? 'L' : 'R') ? false : c.hips === 'LR' || (c.hips === 'u' ? uni && hk === 'L' : hk === 'L')) || c.hips === 'LR';
      if (onHip) { W = add(hip, mv(Rp, [sg * 15.5, 11.5, 1])); E = off(-16, -7, 17); dir = norm([-sg * 0.55, -0.45, 0.7]); tMode = 'b'; open = 0.45; barG = false; }
      else if (q) { E = [q[0] - 110, GROUND - q[1], 0]; W = [q[2] - 110, GROUND - q[3], 0]; }
      else if (w || h) {
        W = w ? [w[0] - 110, GROUND - w[1], at2(c.wz || 0, s)] : add(add(ms, [h[0], -h[1], 0]), fw, 20); if (w && c.dy && m.k !== 'pullup' && m.k !== 'scapup') W[1] += at2(c.dy, s);
        const b = (w || h)[2] ?? -1; E = add(base, [sg * 14, b * 14, -3]); if (h) E = add(mid(base, W), [sg * 9, -9, 0]);
      } else { const u3 = V3(U || [6, 90], sd), f3 = V3(F || U || [4, 90], sd); E = add(base, u3, LEN.ua); W = add(E, f3, LEN.fa); }
      if (c.flatR && hk === 'R') { flat = 0; tMode = 'U'; }
    }
    c.arm3?.(Q, i, { set: (w, e, d, t) => { if (w) W = w; if (e) E = e; if (d) dir = d; if (t) tMode = t; }, base, off, hip, Rp });
    if (c.arm && !J) { const r = c.arm(Q, i, { base, off }); if (r) { W = r.W || W; E = r.E || E; dir = r.dir || dir; tMode = r.t || tMode; open = r.open ?? open; } }
    const own3 = ARMS[m.k]?.(Q, i, { base, off, W, E, hk, sg }); if (own3) { W = own3.W || W; E = own3.E || E; dir = own3.dir || dir; tMode = own3.t || tMode; open = own3.open ?? open; flat = own3.flat ?? flat; barG = own3.G ?? barG; }
    // omoplate : monte quand le bras se lève, avance quand il pousse, recule quand il tire
    const a = norm(sub(mid(E, W, 0.35), base)), au = dot(a, up), af = dot(a, fw);
    const e1 = smooth((au + 0.15) / 1.15) * 5 + el + (P.shr || 0), f1 = (af > 0 ? af * 2 : af * 2.5) * (1 - 0.6 * Math.max(0, au)) + pr;
    const want = add(add(add(base, up, e1), fw, f1), xc, -sg * smooth((au - 0.2) / 0.8) * 2.5);
    const Rcl = mm(swing(norm(mv(Rc, sub(S0, C0))), norm(sub(want, cla))), Rc), S = add(cla, mv(Rcl, sub(S0, C0)));
    if (!abs && !barG && !flat && !c.temple && !(P['w' + hk])) { const d = sub(S, base); W = add(W, d); E = add(E, d); if (J && gx != null) W[0] = sg * at2(gx, s); }
    // main : sens de la prise
    const tvec = (t, d) => { const o = { m: mul(xc, -sg), l: mul(xc, sg), f: fw, b: mul(fw, -1), u: up, d: mul(up, -1), F: [0, 0, 1], U: [0, 1, 0], D: [0, -1, 0], M: [-sg, 0, 0] }; return t === 'n' ? cross(mul(xc, -1), d) : o[t]; };
    const chord = norm(sub(W, S)), eP = sub(E, S), eO = sub(eP, mul(chord, dot(eP, chord)));
    pole = OUT.has(m.k) ? add(eO, add(mul(cross(chord, mul(xc, -1)), 0.25), xc, sg), 8) : add(eO, add(cross(chord, mul(xc, -1)), xc, 0.3 * sg), 0.9);
    let L = limb(S, W, LEN.ua, LEN.fa, pole), al, th;
    const setHand = () => {
      const fd = norm(sub(L.e, L.m)); al = dir || fd;
      if (c.dip) al = norm([sg, 0.05, 0.1]);
      if (flat) al = norm([sg * (flat2(m.k) ? 0.1 : 0.16), -0.02, 1]);
      if (P.hg != null && J) al = D3(P.hg);
      th = c.t2 ? add(mul(tvec(c.t2[0], al), Math.cos(Math.PI * s)), tvec('b', al), Math.sin(Math.PI * s)) : tvec(c.dip ? 'F' : flat ? 'M' : tMode, al);
      th = orth(th, al); return cross(al, th).map(x => x * sg);
    };
    if (!open && !barG && !flat && !c.dip && ((i === 0 && (uni || ONE.has(m.k))) || IDLE.has(m.k) && !(m.k === 'calf' && m.eq !== 'machine'))) open = 0.55;
    const GA = open ? 4 : 5.4, GP = 1.9;
    let pa = setHand();
    const target = W;
    if (barG || c.dip) for (let n = 0; n < 4; n++) { const w = add(add(target, al, -GA), pa, -GP); L = limb(S, w, LEN.ua, LEN.fa, pole); pa = setHand(); }
    Q.S[i] = S; Q.E[i] = L.m; Q.W[i] = L.e; Q.G[i] = add(add(L.e, al, GA), pa, GP); Q.hb[i] = { al, th, pa }; Q.open = Q.open || []; Q.open[i] = open === true || open === 1 || flat ? 1 : open || 0; if (flat) Q.open[i] = 1.2;
    // os du bras
    const R = Q.R, p = Q.p; p['cla' + sf] = cla; R['cla' + sf] = Rcl; p['sho' + sf] = add(cla, mv(Rcl, sub(rs['sho' + sf], C0)));
    const d0 = norm(sub(rs['fa1' + sf], S0)), f0 = norm(sub(rs['hand' + sf], rs['fa1' + sf])), h0 = norm(cross(d0, f0)), d = norm(sub(L.m, S)), f = norm(sub(L.e, L.m));
    const sw = mm(swing(norm(mv(Rc, d0)), d), Rc), full = mm(basis(d, L.h), tr_(basis(d0, h0)));
    R['sho' + sf] = slerp(Rcl, sw, 0.3); R['ua1' + sf] = slerp(sw, full, 0.5); R['ua2' + sf] = full;
    p['ua1' + sf] = S; p['ua2' + sf] = mid(S, L.m, len(sub(rs['ua2' + sf], S0)) / LEN.ua);
    const Rf = mm(basis(f, L.h), tr_(basis(f0, h0)));
    const a0 = norm(sub(rs['f31' + sf], rs['hand' + sf])), t0 = orth(sub(rs['f21' + sf], rs['f51' + sf]), a0), Rhd = mm(basis(al, th), tr_(basis(a0, t0)));
    // l'avant-bras suit la rotation de la main, seulement autour de son axe
    const tw = mm(swing(norm(mv(Rhd, f0)), f), Rhd);
    const ref = orth([0.3, 0.9, 0.3], f0), ra = mv(Rf, ref), rb = mv(tw, ref); let ta = Math.atan2(dot(cross(ra, rb), f), dot(ra, rb)); if (ta * sg > 140 * RD) ta -= sg * 2 * Math.PI; Q.tw = Q.tw || []; // jamais de demi-tour par le mauvais côté
    Q.tw[i] = ta * sg / RD;
    R['fa1' + sf] = mm(rotAx(f, ta * 0.3), Rf); R['fa2' + sf] = mm(rotAx(f, ta * 0.78), Rf); p['fa1' + sf] = L.m; p['fa2' + sf] = mid(L.m, L.e, len(sub(rs['fa2' + sf], rs['fa1' + sf])) / LEN.fa);
    R['hand' + sf] = Rhd; p['hand' + sf] = L.e;
    // doigts : fermés sur la barre, à plat ou détendus
    const op = Q.open[i], pa0 = cross(a0, t0).map(x => x * sg), ax = norm(cross(a0, pa0)), cl = op > 1 ? [-6, -8, -4] : [lerp(66, 12, op), lerp(78, 14, op), lerp(48, 8, op)];
    for (let n = 2; n <= 5; n++) { let pv = 'hand' + sf, Rv = Rhd; for (let j = 1; j <= 3; j++) { const b = `f${n}${j}${sf}`; p[b] = add(p[pv], mv(R[pv], sub(rs[b], rs[pv]))); Rv = mm(Rv, rotAx(ax, cl[j - 1] * RD)); R[b] = Rv; pv = b; } }
    { let pv = 'hand' + sf, Rv = Rhd; const oa = norm(add(a0, t0, 0.2)), fx = norm(cross(a0, pa0)); for (let j = 1; j <= 3; j++) { const b = `f1${j}${sf}`; p[b] = add(p[pv], mv(R[pv], sub(rs[b], rs[pv]))); const g = 1 - Math.min(1, op); if (j === 1) Rv = mm(Rv, mm(rotAx(oa, sg * TH[0] * g * RD), rotAx(t0, sg * TH[1] * g * RD))); else Rv = mm(Rv, mm(rotAx(pa0, sg * TH[2] * g * RD), rotAx(oa, sg * TH[3] * g * RD))); R[b] = Rv; pv = b; } }
  }
  // ---------- jambes ----------
  for (const i of [0, 1]) {
    const sg = i ? -1 : 1, sf = i ? 'R' : 'L', H = add(hip, mv(Rp, rs['th1' + sf])); let K, A, td, tu, pole, toeFlat = 0;
    if (J) {
      const k = i === 0 ? '2' : '', k3 = Q.p3(J['kne' + k]), a3 = Q.p3(J['ank' + k]), ft = (i === 0 ? P.ft2 : null) ?? P.ft ?? 90, st = i === 0 && c.st2 != null ? c.st2 : c.st ?? 9.5;
      const f3 = i === 0 ? P.foot2 || (P.th2 == null ? P.foot : null) : P.foot;
      if (!f3) { k3[1] += shift[1]; k3[2] += shift[2]; a3[1] += shift[1]; a3[2] += shift[2]; }
      A = [sg * st, a3[1], a3[2]]; const bend = Math.hypot(k3[1] - (hip[1] + a3[1]) / 2, k3[2] - (hip[2] + a3[2]) / 2) / 33;
      K = [sg * (lerp(rs['th1' + sf][0] * sg, st, 0.5) + (c.ko || 0) * clamp(bend * 1.3)), k3[1], k3[2]];
      const y = (c.to ?? 6) * RD * (ft > 60 && ft < 130 ? 1 : 0.4); td = D3(ft); td = norm([sg * Math.sin(y) * Math.hypot(td[1], td[2]), td[1], td[2] * Math.cos(y)]); tu = D3(ft + 90);
      toeFlat = ft < 88 && ft > -10 ? smooth((11 + (m.k === 'pushupdec' ? 36 : 0) - a3[1] + Math.cos(ft * RD) * LEN.ft) / 5) : 0;
      pole = sub(K, mid(H, A)); { const ch = norm(sub(A, H)); pole = add(sub(pole, mul(ch, dot(pole, ch))), cross(ch, [-1, 0, 0]), -1.2); }
    } else {
      const hk = i ? 'L' : 'R', T = P['T' + hk] ?? P.T ?? [3, 90], h_ = P['H' + hk] ?? P.H ?? T, rz = v => rotZ ? mv(rotZ, v) : v;
      const tv = rz(V3(T, sg)), hv = rz(V3(h_, sg)); K = add(H, tv, LEN.th); A = add(K, hv, LEN.sh);
      pole = add(cross(hv, tv), [0, 0, 0]); // normale du pli
      const out = clamp(Math.abs(T[1]) > 90 ? 0 : (T[0] > 12 ? T[1] : 20), 0, 60) * 0.5 + 6, y = out * RD, ft = (c.ft ?? 90) * RD;
      td = [sg * Math.sin(y) * Math.sin(ft), -Math.cos(ft), Math.cos(y) * Math.sin(ft)]; tu = [0, Math.sin(ft), Math.cos(ft)]; td = rz(td); tu = rz(tu);
      const fx = P['f' + hk], kx = P['k' + hk];
      if (fx) A = [fx[0] - 110, GROUND - fx[1], 0]; if (kx) { const kk = [kx[0] - 110, GROUND - kx[1], 0], a = len(sub([H[0], H[1], 0], kk)), z = Math.sqrt(Math.max(0, LEN.th ** 2 - a * a)); K = [kk[0], kk[1], z]; } else if (fx) K = add(mid(H, A), [0, 0, 8]);
      if (!fx && kx) A = add(K, norm(sub(A, K)), LEN.sh);
      const ch = norm(sub(A, H)); const kn = sub(K, mid(H, A)); pole = add(sub(kn, mul(ch, dot(kn, ch))), rotZ ? rz([0, 0, 1]) : orth([0, 0, 1], ch), fx ? 5 : 0.8);
    }
    const o3 = LEGS3[m.k]?.(Q, i, { H, K, A, sg }); if (o3) { K = o3.K || K; A = o3.A || A; td = o3.td || td; tu = o3.tu || tu; if (o3.pole) pole = o3.pole; }
    const L = limb(H, A, LEN.th, LEN.sh, pole); A = L.e; K = L.m;
    Q.H[i] = H; Q.K[i] = K; Q.A[i] = A;
    const R = Q.R, p = Q.p, d0 = norm(sub(rs['sh1' + sf], rs['th1' + sf])), e0 = norm(sub(rs['foot' + sf], rs['sh1' + sf])), d = norm(sub(K, H)), e = norm(sub(A, K));
    const full = mm(basis(d, L.h), tr_(basis(d0, X))), sw = mm(swing(norm(mv(Rp, d0)), d), Rp), Rs = mm(basis(e, L.h), tr_(basis(e0, X)));
    R['th1' + sf] = slerp(sw, full, 0.5); R['th2' + sf] = full; R['sh1' + sf] = Rs; p['th1' + sf] = H; p['th2' + sf] = mid(H, K, len(sub(rs['th2' + sf], rs['th1' + sf])) / LEN.th); p['sh1' + sf] = K; p['sh2' + sf] = mid(K, A, len(sub(rs['sh2' + sf], rs['sh1' + sf])) / LEN.sh);
    td = norm(td); tu = orth(tu, td); const Rt = [cross(tu, td), tu, td]; R['foot' + sf] = Rt; p['foot' + sf] = A;
    R['sh2' + sf] = slerp(Rs, mm(swing(norm(mv(Rt, e0)), e), Rt), 0.35);
    p['toe' + sf] = add(A, mv(Rt, sub(rs['toe' + sf], rs['foot' + sf]))); R['toe' + sf] = Rt;
    if (toeFlat > 0) { const t = norm(mid(td, norm([td[0], 0, Math.max(0.3, td[2])]), toeFlat)), u = orth([0, 1, 0], t); R['toe' + sf] = [cross(u, t), u, t]; }
    Q.toe[i] = p['toe' + sf];
  }
  return Q;
}
// mains vides : doigts détendus plutôt qu'un poing
const IDLE = new Set(['kneedrive', 'deadbug', 'tibialis', 'kick', 'calf']);
const flat2 = k => k === 'benchdip' || k === 'legraise';
const OUT = new Set(['bench', 'incline', 'decline', 'chestpress', 'chestinc', 'chestdec', 'pushup', 'pushupknee', 'pushupinc', 'pushupdec', 'ohp', 'ohpseat', 'pushpress', 'flybench3', 'flydecl3', 'scappush', 'facepull', 'invrow', 'pullup', 'pulldown', 'scapup']); // coudes qui s'ouvrent sur les côtés
export const TH = [55, 10, 30, 12]; // pouce qui se referme : autour de la main, vers la paume, flexion, rotation
export const ONE = new Set(['rowdb', 'concentration', 'serratus', 'bayesian', 'archer', 'extrot', 'introt', 'extrotlie', 'sidebend']); // un seul bras tient la charge
// bras et jambes à placer à part (positions que la vue 2D simplifie trop)
const L2 = (a, b, s) => [lerp(a[0], b[0], s), lerp(a[1], b[1], s)];
const dirs = (shut, open) => (Q, i, o) => { if (Q.uni && i === 1) return null; const sg = o.sg, e = add(o.base, V3(L2(shut[0], open[0], Q.s), sg), LEN.ua); return { E: e, W: add(e, V3(L2(shut[1], open[1], Q.s), sg), LEN.fa) }; };
const FLY = { '': dirs([[80, 5], [85, -27]], [[86, 84], [87, 76]]), up: dirs([[88, 8], [112, -30]], [[46, 80], [52, 72]]), down: dirs([[44, 18], [52, -34]], [[102, 84], [106, 74]]) };
// deux mains l'une contre l'autre sur la même poignée
const both2 = (Q, i, o, p) => { const c = add(add(add(Q.ms, Q.Rc[1], p[1]), Q.Rc[2], p[2]), Q.Rc[0], p[0]); return { W: add(c, Q.Rc[0], o.sg * 2.6), E: add(add(o.base, Q.Rc[0], o.sg * 9), Q.Rc[1], -18) }; };
export const ARMS = {
  fly: (Q, i, o) => FLY[Q.m.opt.path || ''](Q, i, o), flyseat: FLY[''],
  twist: (Q, i, o) => both2(Q, i, o, [0, -22, 27]), pallof: (Q, i, o) => both2(Q, i, o, [0, -9, lerp(42, 15, Q.s)]), woodchop: (Q, i, o) => both2(Q, i, o, [lerp(4, -4, Q.s), lerp(-34, 18, Q.s), lerp(27, 32, Q.s)]),
  // tête posée sur le bras du dessous, l'autre main au sol devant
}, LEGS3 = {};
