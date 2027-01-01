// v1.24 : « bonhomme animé » — un mannequin articulé montre le mouvement de chaque exercice, au rythme de son tempo.
// v1.50 : toutes les poses refaites (coudes et genoux qui plient dans le bon sens, mains sur le matériel, pieds au sol) ;
// contrôle automatique : node dev/movecheck.mjs. Vue de profil (tourné vers la droite) pour la plupart des exercices, vue de face
// (un peu plongeante) pour ceux dont les bras ou les jambes bougent sur les côtés (tractions, élévations, écartés, abductions…).
// Pose « a » = fin de la montée (muscle contracté), pose « b » = fin de la descente (muscle étiré), « m » = passage au milieu (facultatif) :
// tempo [descente, pause bas, montée, pause haut] → a → b, pause, b → a, pause.

// ---------- Mannequin ----------
export const LEN = { tr: 40, nk: 5, hd: 8.5, ua: 25, fa: 23, th: 33, sh: 32, ft: 11 };
export const GROUND = 136;
const FLOOR = GROUND - 3; // hauteur de la cheville quand le pied est posé
const R = Math.PI / 180, TILT = 0.25; // TILT : vue de face légèrement plongeante (ce qui vient vers nous descend un peu)
const D = a => [Math.sin(a * R), Math.cos(a * R)]; // angle 0 = vers le bas, 90 = vers l'avant (droite), 180 = vers le haut, 270 = vers l'arrière
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const ang = v => Math.atan2(v[0], v[1]) / R;
const lerp = (a, b, t) => a + (b - a) * t;
function mix(A, B, t, M) {
  const o = {}, f = M ? (a, b, m) => a * (1 - t) * (1 - 2 * t) + m * 4 * t * (1 - t) + b * t * (2 * t - 1) : (a, b) => lerp(a, b, t);
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k] ?? B[k], b = B[k] ?? A[k], m = M?.[k];
    if (Array.isArray(a)) o[k] = a.map((v, i) => typeof v === 'number' ? (m ? f(v, b[i], m[i]) : lerp(v, b[i], t)) : (t < 0.5 ? v : b[i]));
    else if (typeof a === 'number') o[k] = m != null ? f(a, b, m) : lerp(a, b, t);
    else o[k] = t < 0.5 ? a : b;
  }
  return o;
}
// Bras / jambe à 2 segments : coude (ou genou) placé pour que la main (ou le pied) touche la cible ; s = sens du pli
// (de profil : bras = -1, jambe = +1, seuls sens possibles pour un vrai coude et un vrai genou)
function ik(base, target, a, b, s) {
  const v = sub(target, base); let d = Math.hypot(v[0], v[1]);
  d = Math.max(Math.abs(a - b) + 0.5, Math.min(a + b - 0.05, d));
  const phi = ang(v), al = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))) / R;
  const mid = add(base, D(phi + s * al), a);
  return [mid, add(mid, D(ang(sub(target, mid))), b)];
}
// Articulations de profil
export function sideJoints(p) {
  const J = { hip: [0, 0] };
  const up = D(p.tr), fw = D(p.tr - 90); // repère du buste : vers la tête / vers l'avant de la poitrine
  J.sho = add(J.hip, up, LEN.tr);
  J.head = add(J.sho, D(p.tr + (p.nk || 0)), LEN.nk + LEN.hd);
  J.arm = add(add(J.sho, up, p.el || 0), fw, p.pr || 0); // épaule qui monte (el) ou qui avance (pr)
  const leg = (th, sh, ft, k) => { J['kne' + k] = add(J.hip, D(th), LEN.th); J['ank' + k] = add(J['kne' + k], D(sh), LEN.sh); J['toe' + k] = add(J['ank' + k], D(ft ?? 90), LEN.ft); };
  leg(p.th ?? 0, p.sh ?? 0, p.ft, ''); leg(p.th2 ?? p.th ?? 0, p.sh2 ?? p.sh ?? 0, p.ft2 ?? p.ft, '2');
  // ancrage : une articulation à une position fixe
  const [j, x, y] = p.at, off = sub([x, y], J[j]);
  for (const k in J) J[k] = add(J[k], off);
  // jambes en IK (cheville posée sur une cible)
  const f2 = p.foot2 || (p.th2 == null ? p.foot : null);
  if (p.foot) { [J.kne, J.ank] = ik(J.hip, p.foot, LEN.th, LEN.sh, 1); J.toe = add(J.ank, D(p.ft ?? 90), LEN.ft); }
  if (f2) { [J.kne2, J.ank2] = ik(J.hip, f2, LEN.th, LEN.sh, 1); J.toe2 = add(J.ank2, D(p.ft2 ?? p.ft ?? 90), LEN.ft); }
  // bras : points donnés (aw = [coude x, y, main x, y] depuis l'épaule, y vers le haut ; aB = pareil mais dans le repère du buste,
  // [avant, haut] : sert aux bras écartés, vus en raccourci), main sur une cible (hand = à l'écran, hr = depuis l'épaule), sinon angles
  const arm = (k, q) => {
    const S = J.arm, W = (x, y) => [S[0] + x, S[1] - y], B = (f, u) => add(add(S, fw, f), up, u);
    if (q.aw) { J['elb' + k] = W(q.aw[0], q.aw[1]); J['wri' + k] = W(q.aw[2], q.aw[3]); }
    else if (q.aB) { J['elb' + k] = B(q.aB[0], q.aB[1]); J['wri' + k] = B(q.aB[2], q.aB[3]); }
    else if (q.hand && q.ew) { J['elb' + k] = W(q.ew[0], q.ew[1]); J['wri' + k] = [...q.hand]; }
    else if (q.hand || q.hr) [J['elb' + k], J['wri' + k]] = ik(S, q.hand || add(S, q.hr), LEN.ua, LEN.fa, -1);
    else { J['elb' + k] = add(S, D(q.ua ?? 0), LEN.ua); J['wri' + k] = add(J['elb' + k], D(q.fa ?? 0), LEN.fa); }
  };
  const near = { aw: p.aw, aB: p.aB, hand: p.hand, ew: p.ew, hr: p.hr, ua: p.ua, fa: p.fa };
  const far = { aw: p.aw2, aB: p.aB2, hand: p.hand2, ew: p.ew2, hr: p.hr2, ua: p.ua2, fa: p.fa2 };
  arm('', near); arm('2', Object.values(far).some(v => v != null) ? { ua: p.ua, fa: p.fa, ...JSON.parse(JSON.stringify(far)) } : near);
  if (p.hg != null) J.fin = add(J.wri, D(p.hg), 8); // main qui plie au poignet
  return J;
}
// Articulations de face. Directions [el, az] : el = 0 vers le bas, 90 à l'horizontale, 180 vers le haut ; az = 0 vers nous, 90 sur le côté, 180 derrière,
// négatif vers l'intérieur. U = bras, F = avant-bras, T = cuisse, H = tibia (suffixe R / L pour un seul côté ; R = à droite de l'écran).
const V3 = (d, s, len, tl = TILT) => { const e = d[0] * R, a = d[1] * R; return [s * len * Math.sin(e) * Math.sin(a), len * (Math.cos(e) + tl * Math.sin(e) * Math.cos(a))]; };
export function frontJoints(p) {
  const J = {}, [, cx, hy] = p.at, ln = (p.lean || 0) * R, pi = (p.pitch || 0) * R, hp = (p.hpitch ?? p.pitch ?? 0) * R, hl = ln + (p.hd || 0) * R;
  const upv = (l, q) => [Math.sin(l) * Math.cos(q), -Math.cos(l) * Math.cos(q) + TILT * Math.sin(q)];
  J.hip = [cx, hy];
  J.neck = add(J.hip, upv(ln, pi), LEN.tr);
  J.nk2 = add(J.neck, upv(hl, hp), 6);
  J.head = add(J.neck, upv(hl, hp), LEN.nk + LEN.hd);
  const perp = [Math.cos(ln), Math.sin(ln)];
  for (const s of [1, -1]) {
    const k = s > 0 ? 'R' : 'L';
    J['sho' + k] = add(add(J.neck, perp, 12 * s), [0, -(p.shr || 0)]); J['pel' + k] = add(J.hip, perp, 6.5 * s);
    J['kne' + k] = add(J['pel' + k], V3(p['T' + k] ?? p.T ?? [3, 90], s, LEN.th));
    J['ank' + k] = add(J['kne' + k], V3(p['H' + k] ?? p.H ?? p['T' + k] ?? p.T ?? [3, 90], s, LEN.sh));
  }
  if (p.rot) { // toute la silhouette pivote autour des pieds (gainage latéral, couché sur le côté)
    const c = [cx, hy + LEN.th + LEN.sh], a = p.rot * R, co = Math.cos(a), si = Math.sin(a);
    for (const k in J) { const v = sub(J[k], c); J[k] = [c[0] + v[0] * co - v[1] * si, c[1] + v[0] * si + v[1] * co]; }
  }
  for (const s of [1, -1]) {
    const k = s > 0 ? 'R' : 'L', S = J['sho' + k];
    for (const [q, j] of [['k', 'kne'], ['f', 'ank']]) if (p[q + k]) J[j + k] = [...p[q + k]]; // genou / pied à un point précis de l'écran
    // main sur une cible : h = depuis la base du cou, w = à l'écran ; 3e nombre = côté du coude (-1 vers le bas, +1 vers le haut / l'extérieur)
    const h = p['h' + k], w = p['w' + k] || (h ? [J.neck[0] + h[0], J.neck[1] + h[1], h[2]] : null);
    const q = p['p' + k], tl = p.tilt ?? TILT; // p = coude et main à des points précis de l'écran
    if (q) { J['elb' + k] = [q[0], q[1]]; J['wri' + k] = [q[2], q[3]]; }
    else if (w) [J['elb' + k], J['wri' + k]] = ik(S, w, LEN.ua, LEN.fa, s * (w[2] ?? -1));
    else { J['elb' + k] = add(S, V3(p['U' + k] ?? p.U ?? [6, 90], s, LEN.ua, tl)); J['wri' + k] = add(J['elb' + k], V3(p['F' + k] ?? p.F ?? p['U' + k] ?? p.U ?? [4, 90], s, LEN.fa, tl)); }
  }
  return J;
}

// ---------- Matériel ----------
// v2.5 : pendant que REC est une liste, chaque élément dessiné y est aussi noté (type, position) : js/move3d.js s'en sert pour placer le matériel en 3D
let REC = null;
const rec = (o, fn) => { if (!REC) return fn(); REC.push(o); const q = REC; REC = null; try { return fn(); } finally { REC = q; } };
export function props3(mv, p, J, s) {
  const M = MOVES[mv.k], q = { ...p, ...mv.opt, foot: p.foot }; REC = [];
  try { M.props?.(J, mv.eq, q, s); M.over?.(J, mv.eq, q, s); return REC; } finally { REC = null; }
}
const C = (c, r, cls = 'mv-eq') => REC ? (REC.push({ t: 'c', c, r, cls }), '') : `<circle class="${cls}" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r}"/>`;
const Lsvg = (a, b, cls, w) => REC ? (REC.push({ t: 'l', a, b, cls, w }), '') : `<line class="${cls}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"${w ? ` stroke-width="${w}"` : ''}/>`;
const rect = (x, y, w, h, cls = 'mv-bench', rot = 0, rx = 2) => REC ? (REC.push({ t: 'r', x, y, w, h, cls }), '') : `<rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="${rx}"${rot ? ` transform="rotate(${rot} ${x} ${y + h / 2})"` : ''}/>`;
const plate = c => rec({ t: 'plate', c }, () => C(c, 11, 'mv-plate') + C(c, 3, 'mv-hub'));
const dumb = c => rec({ t: 'dumb', c }, () => `${C(c, 5.5, 'mv-plate')}${C(c, 1.8, 'mv-hub')}`);
const kettle = (c, dir = [0, 1]) => rec({ t: 'kettle', c, dir }, () => { const b = add(c, dir, 7); return `${Lsvg(c, b, 'mv-cable', 2)}${C(b, 6.5, 'mv-plate')}`; });
const handle = c => rec({ t: 'handle', c }, () => C(c, 3, 'mv-hub'));
const post = (x, y, w = 3) => Lsvg([x, y], [x, GROUND], 'mv-rail', w);
// poulie : toujours sur son montant, pour qu'on voie la machine (rx = montant décalé, relié par une potence)
const cable = (c, from, rx) => rec({ t: 'cable', c, from, rx }, () => `${rx != null ? Lsvg([rx, from[1]], from, 'mv-rail', 3) : ''}${Lsvg([rx ?? from[0], Math.min(from[1], 6)], [rx ?? from[0], GROUND], 'mv-rail', 4)}${Lsvg(from, c, 'mv-cable', 1.6)}${C(from, 3.5, 'mv-pulley')}${handle(c)}`);
const band = (c, from) => rec({ t: 'band', c, from }, () => `${Lsvg(from, c, 'mv-band', 2.6)}${handle(c)}`);
// objet tenu dans la main selon le matériel de l'exercice
function held(eq, c, o = {}) {
  if (eq === 'barbell' || eq === 'ezbar' || eq === 'smith') return plate(c);
  if (eq === 'dumbbell') return dumb(c);
  if (eq === 'kettlebell') return kettle(c, o.kdir);
  if (eq === 'plate') return rec({ t: 'disc', c }, () => C(c, 9, 'mv-plate') + C(c, 2.5, 'mv-hub'));
  if (eq === 'cable') return cable(c, o.from || [c[0] + 50, 10], o.rx);
  if (eq === 'band') return band(c, o.from || [c[0] + 50, GROUND]);
  if (eq === 'machine') return handle(c);
  return '';
}
const isBar = eq => eq === 'barbell' || eq === 'ezbar' || eq === 'smith';
const smithRails = (eq, x) => eq === 'smith' ? `${Lsvg([x - 14, 4], [x - 14, GROUND], 'mv-rail', 2.5)}${Lsvg([x + 14, 4], [x + 14, GROUND], 'mv-rail', 2.5)}` : '';
const flatBench = (x0, x1, y) => `${rect(x0, y, x1 - x0, 6)}${Lsvg([x0 + 6, y + 6], [x0 + 6, GROUND], 'mv-rail', 2.5)}${Lsvg([x1 - 6, y + 6], [x1 - 6, GROUND], 'mv-rail', 2.5)}`;
const seat = (x, y, w = 26) => `${rect(x - w / 2, y + 5, w, 6)}${Lsvg([x, y + 11], [x, GROUND], 'mv-rail', 3)}`;
// coussin le long du buste : derrière le dos (side = -1) ou contre la poitrine (side = 1)
const padAlong = (hip, tr, from, to, side, gap = 9) => { const f = D(tr - 90), u = D(tr); return rec({ t: 'pad', a: add(hip, u, from), b: add(hip, u, to), n: f, side }, () => Lsvg(add(add(hip, u, from), f, side * gap), add(add(hip, u, to), f, side * gap), 'mv-pad', 7)); };
const backPad = (hip, tr, len = 46) => padAlong(hip, tr, 2, len, -1, 8);
// rouleau posé sur l'avant (side = 1) ou l'arrière (side = -1) d'un segment, près de l'articulation « at »
const roller = (from, at, side, back = 4, gap = 7) => { const a = ang(sub(at, from)); return C(add(add(at, D(a), -back), D(a + 90 * side), gap), 4.5, 'mv-padc'); };
const box = (x, y, w) => rect(x, y, w, GROUND - y, 'mv-bench', 0, 2);
// bras de machine qui relie la poignée à son axe
const lever = (w, piv, px) => rec({ t: 'lever', w, piv, px }, () => `${px != null ? Lsvg(piv, [px, piv[1]], 'mv-rail', 4) + Lsvg([px, piv[1]], [px, GROUND], 'mv-rail', 4) : ''}${Lsvg(piv, w, 'mv-rail', 3)}${C(piv, 3.2, 'mv-pulley')}${handle(w)}`);
// vue de face : barre tenue à deux mains, portique, siège, câbles
const barFront = (J, half = 56, pl = 1) => { const y = (J.wriR[1] + J.wriL[1]) / 2, x = (J.wriR[0] + J.wriL[0]) / 2; return Lsvg([x - half, y], [x + half, y], 'mv-cable', 2.6) + (pl ? [-1, 1].map(s => rect(x + s * (half - 5) - 2.5, y - 11, 5, 22, 'mv-plate', 0, 2)).join('') : ''); };
const rig = (x0, x1, y, b = 162) => Lsvg([x0, y], [x0, b], 'mv-rail', 3) + Lsvg([x1, y], [x1, b], 'mv-rail', 3) + Lsvg([x0, y], [x1, y], 'mv-rail', 4);
const seatF = (J, w = 44) => rect(J.hip[0] - w / 2, J.hip[1] + 3, w, 6) + Lsvg([J.hip[0], J.hip[1] + 9], [J.hip[0], GROUND], 'mv-rail', 3);
const machineFront = J => `${rig(52, 168, 20, GROUND)}${Lsvg(add(J.hip, [0, -2]), J.neck, 'mv-pad', 20)}`;
function frontHeld(J, eq, p, froms = []) {
  return (p.uni ? ['R'] : ['R', 'L']).map((k, i) => { const w = J['wri' + k], f = froms[i] || [w[0], 8];
    return eq === 'cable' ? cable(w, f) : eq === 'band' ? band(w, f) : eq === 'machine' ? handle(w) : eq === 'kettlebell' ? kettle(w) : eq === 'plate' ? held('plate', w) : eq === 'dumbbell' || isBar(eq) ? dumb(w) : ''; }).join('');
}
const legTie = (J, eq, from) => eq === 'cable' ? cable(J.ankR, from) : eq === 'band' ? band(J.ankR, from) : eq === 'machine' ? C(add(J.ankR, [0, -4]), 4.5, 'mv-padc') : '';

// ---------- Mouvements ----------
// at = articulation ancrée [nom, x, y] ; hl = segments mis en couleur ; props(J, eq, p, s) = matériel dessiné ;
// bar = pose des bras quand l'exercice se fait avec une barre sur le dos ; u = côté qui ne travaille pas en version unilatérale ;
// vb = [haut, hauteur] du cadre
const ST = { tr: 180, ua: 0, fa: 4, th: 0, sh: 0, ft: 90, at: ['ank', 112, FLOOR] }; // debout
const S = o => ({ ...ST, ...o });
const both = (c, a, b) => ({ a: { ...c, ...a }, b: { ...c, ...b } });
const noArm = ({ ua, fa, ...r }) => r;
const LEGS = ['th', 'sh'], ARMS = ['ua', 'fa'];
const BACKBAR = { aB: [-8, -17, -5, 3] }; // mains sur la barre posée sur les trapèzes, coudes vers le bas
const TEMPLES = { aB: [14, 5, 7, 20] }; // mains près des tempes
const CROSSED = { aB: [11, -17, 8, -4] }; // bras croisés sur la poitrine
const HIPS = { UL: [32, 90], FL: [48, -75] }; // main gauche (écran) sur la hanche
const onHips = { U: [32, 90], F: [48, -75] };
const SIDE2 = { ua2: -6, fa2: 18 }; // bras du fond relâché
const SUPINE = { tr: 270, ft: 90, at: ['hip', 128, 98], foot: [158, FLOOR] }; // allongé sur le banc, pieds au sol
const SEATF = { at: ['f', 110, 98], T: [84, 18], H: [4, 20] }; // assis, de face
const TALL = [-26, 172];
const PUSH = { a: { hr: [3, -47.5] }, b: { hr: [11, -3] } }; // développé au-dessus de la tête : coude sous la main, vers l'avant
const DX = o => o.grip === 'wide' ? 38 : o.grip === 'close' ? 20 : 30; // écart des mains (tractions, tirage vertical)
const reach = dx => Math.sqrt(47.9 ** 2 - (dx - 12) ** 2);
const hangAt = (o, neck, x = {}) => ({ at: ['f', 110, neck + LEN.tr], wR: [110 + DX(o), 8, -1], wL: [110 - DX(o), 8, -1], T: [3, 90], H: o.assist ? [80, 180] : [22, 180], ...x });
const PRONE45 = { tr: 135, ft: 15, at: ['hip', 98, 94], foot: [49, 124] }; // allongé à plat ventre sur un banc incliné
const pronePad = J => padAlong(J.hip, 135, -4, 42, 1, 9.5) + Lsvg([124, 92], [124, GROUND], 'mv-rail', 3) + Lsvg([108, GROUND], [150, GROUND], 'mv-rail', 3);
const PRESS45 = { tr: 238, nk: -16, at: ['hip', 68, 108], ft: 202, hand: [82, 106] }; // presse à cuisses (chariot incliné)
const pfoot = (x, y, o) => add([x, y], D(202), o.foot || 0);
const sled = c => { const u = D(22), n = D(120), q = add(c, n, 5); return Lsvg([104, 112], [204, 54], 'mv-rail', 4) + post(200, 56) + Lsvg(add(q, u, 17), add(q, u, -17), 'mv-pad', 6) + Lsvg(add(q, n, 2), add(q, n, 26), 'mv-rail', 4) + plate(add(q, n, 26)); };
const pressSeat = J => seat(J.hip[0] + 2, J.hip[1] + 1, 30) + backPad(J.hip, 238, 50) + Lsvg([44, 104], [44, GROUND], 'mv-rail', 3);
const CALF = { th: 0, sh: 0 };
const FLYU = { open: { U: [86, 86], F: [86, 80] }, shut: { U: [76, 16], F: [82, -34] } }; // écartés : bras ouverts / mains devant la poitrine
export const MOVES = {
  // --- Jambes ---
  squat: { hl: LEGS, ...both(noArm(ST), BACKBAR, { tr: 142, th: 96, sh: -34, ...BACKBAR }),
    props: (J, eq, p) => (p.id === 'squat_box' ? box(78, 116, 30) : '') + smithRails(eq, 112) + (eq === 'dumbbell' || eq === 'kettlebell' ? '' : plate(J.wri)) },
  goblet: { hl: LEGS, ...both(noArm(ST), { aB: [5, -21, 13, -3] }, { tr: 152, th: 98, sh: -32, aB: [5, -21, 13, -3] }), props: (J, eq) => held(eq, J.wri, { kdir: [0, 0.7] }) },
  frontsq: { hl: LEGS, ...both(noArm(ST), { aB: [22, -5, 6, 2] }, { tr: 156, th: 100, sh: -36, aB: [22, -5, 6, 2] }), props: (J, eq) => smithRails(eq, 118) + plate(J.wri) },
  hack: { hl: LEGS, ...both({ tr: 205, ft: 106, foot: [166, 120], aB: [12, -19, 9, 3] }, { at: ['hip', 130, 69] }, { at: ['hip', 146, 103] }),
    props: J => Lsvg([96, 18], [150, 134], 'mv-rail', 4) + backPad(J.hip, 205, 48) + Lsvg([154, 127], [190, 117], 'mv-pad', 6) + post(184, 120) + plate(add(J.sho, D(295), 12)) },
  pistol: { hl: LEGS, a: S({ th2: 72, sh2: 72, ft2: 160, ua: 86, fa: 90 }), b: S({ tr: 150, th: 105, sh: -38, th2: 92, sh2: 92, ft2: 180, ua: 78, fa: 84 }) },
  sissy: { hl: LEGS, ...both({ ft: 90, ua: 84, fa: 90, at: ['toe', 124, FLOOR] }, { tr: 180, th: 0, sh: 0 }, { tr: 224, th: 46, sh: -58, ft: 44 }) },
  legpress: { hl: LEGS, a: o => ({ ...PRESS45, foot: pfoot(122, 74, o) }), b: o => ({ ...PRESS45, foot: pfoot(103, 85, o) }),
    u: { foot2: [103, 85] }, props: (J, eq, p) => pressSeat(J) + sled(p.foot) },
  lunge: { hl: LEGS, ...both({ ...ST, at: ['ank', 134, FLOOR] }, { th: 12, sh: -4, th2: -24, sh2: -26, ft2: 62 }, { th: 82, sh: -8, th2: -4, sh2: -100, ft2: 16 }), bar: BACKBAR,
    props: (J, eq) => smithRails(eq, J.sho[0]) + held(eq, J.wri) },
  lungelat: { hl: LEGS, front: 1, a: { at: ['f', 110, 72], fR: [142, FLOOR], kR: [129, 103], fL: [78, FLOOR], kL: [91, 103], U: [6, 90], F: [4, 90] }, b: { at: ['f', 131, 97], lean: 4, pitch: 28, fR: [146, FLOOR], kR: [160, 106], fL: [68, FLOOR], kL: [97, 115], U: [8, 40], F: [6, 40] },
    props: (J, eq, p) => frontHeld(J, eq, p) },
  bulgarian: { hl: LEGS, ...both({ ...ST, at: ['ank', 142, FLOOR], foot2: [86, 98] }, { th: 14, sh: -6, ft2: 306 }, { tr: 172, ft2: 276, th: 88, sh: -10 }), bar: BACKBAR,
    props: (J, eq) => flatBench(54, 96, 103) + smithRails(eq, J.sho[0]) + held(eq, J.wri) },
  stepup: { hl: LEGS, ...both({ ...ST, at: ['ank', 132, 114] }, { foot2: [124, 114] }, { tr: 168, th: 80, sh: -12, foot2: [98, FLOOR] }), bar: BACKBAR, vb: [-18, 164],
    props: (J, eq) => box(116, 117, 38) + held(eq, J.wri) },
  hinge: { hl: ['th', 'tr'], a: S({ hr: [6, 47] }), b: S({ tr: 119, th: 75, sh: -23, hr: [-5, 47.2] }),
    props: (J, eq, p) => (p.range < 1 ? post(140, 30, 4) + Lsvg([104, 92], [140, 92], 'mv-rail', 4) : '') + held(eq, J.wri) },
  rdl: { hl: ['th', 'tr'], a: S({ hr: [6, 47] }), b: S({ tr: 101, th: 20, sh: -6, hr: [-16, 45] }), u: { a: { th2: 0, sh2: 0, ft2: 90 }, b: { th2: -74, sh2: -78, ft2: 12 } },
    props: (J, eq) => smithRails(eq, 122) + held(eq, J.wri) },
  goodmorning: { hl: ['th', 'tr'], a: { ...noArm(ST), ...BACKBAR }, b: { ...noArm(ST), tr: 102, th: 20, sh: -6, ...BACKBAR }, props: (J, eq) => smithRails(eq, 132) + plate(J.wri) },
  swing: { hl: ['th', 'tr'], a: S({ ua: 84, fa: 90 }), b: S({ tr: 118, th: 50, sh: -22, ua: -26, fa: -22 }), u: { a: { ua2: -20, fa2: 10 }, b: { ua2: -50, fa2: -20 } }, props: (J, eq) => held(eq, J.wri, { kdir: D(ang(sub(J.wri, J.elb))) }) },
  backext: { hl: ['tr'], ...both({ th: -42, sh: -42, ft: 48, at: ['ank', 48, 118], ...CROSSED }, { tr: 138 }, { tr: 62 }),
    props: (J, eq, p) => { const u = D(138), f = D(48), m = add(add(J.hip, u, -12), f, 9); return Lsvg(add(m, u, -9), add(m, u, 9), 'mv-pad', 8) + Lsvg(m, [m[0] - 4, GROUND], 'mv-rail', 3) + Lsvg([44, GROUND], [130, GROUND], 'mv-rail', 3) + Lsvg([54, 124], [m[0] - 4, 112], 'mv-rail', 3) + roller(J.kne, J.ank, -1) + (p.weighted ? held('plate', J.wri) : ''); } },
  hipthrust: { hl: ['th'], ...both({ ft: 90, foot: [135, FLOOR], at: ['sho', 60, 96] }, { tr: 270, nk: -28, aB: [1, -22, 10, -40] }, { tr: 236, nk: -18, aB: [3, -22, 10, -40] }), u: { a: { th2: 96, sh2: 96, ft2: 184 }, b: { th2: 128, sh2: 108, ft2: 190 } },
    props: (J, eq, p) => flatBench(22, 66, 101) + (isBar(eq) ? plate(add(J.hip, D(p.tr - 90), 11)) : eq === 'machine' ? (c => Lsvg(add(c, [-10, 0]), add(c, [10, 0]), 'mv-pad', 7) + lever(c, [176, 112], 176))(add(J.hip, D(p.tr - 90), 9)) : '') },
  bridge: { hl: ['th'], ...both({ ft: 90, foot: [126, FLOOR], at: ['sho', 54, 130], aw: [22, -2, 44, -2] }, { tr: 296 }, { tr: 270 }), u: { a: { th2: 116, sh2: 116, ft2: 206 }, b: { th2: 130, sh2: 118, ft2: 206 } },
    bar: { aw: null, aB: [3, -22, 10, -40] }, props: (J, eq, p) => isBar(eq) ? plate(add(J.hip, D(p.tr - 90), 11)) : '' },
  legext: { hl: LEGS, ...both({ tr: 192, at: ['hip', 82, 94], hand: [92, 92] }, { th: 92, sh: 86, ft: 172 }, { th: 92, sh: 2, ft: 94 }), u: { sh2: 2, ft2: 94 },
    props: J => seat(J.hip[0] + 10, J.hip[1], 34) + backPad(J.hip, 192, 44) + Lsvg([110, 104], add(J.ank, [0, -3]), 'mv-rail', 3) + roller(J.kne, J.ank, 1) },
  legcurl: { hl: LEGS, ...both({ tr: 90, nk: 12, th: 270, at: ['hip', 112, 92], ua: 22, fa: 100 }, { sh: 168, ft: 250 }, { sh: 268, ft: 356 }), u: { sh2: 268, ft2: 356 },
    props: J => flatBench(80, 170, 98) + handle(J.wri) + Lsvg(J.wri, [164, 108], 'mv-rail', 3) + roller(J.kne, J.ank, -1) },
  legcurlseat: { hl: LEGS, ...both({ tr: 192, at: ['hip', 82, 94], hand: [104, 82] }, { th: 92, sh: -18, ft: 72 }, { th: 92, sh: 82, ft: 170 }),
    props: J => seat(J.hip[0] + 10, J.hip[1], 34) + backPad(J.hip, 192, 44) + Lsvg([110, 104], add(J.ank, [0, 3]), 'mv-rail', 3) + roller(J.kne, J.ank, -1) + C([106, 84], 4.5, 'mv-padc') },
  legcurlstand: { hl: LEGS, ...both({ ...noArm(ST), tr: 168, th2: 4, sh2: -4, ft2: 90, at: ['ank2', 108, FLOOR], hand: [146, 62] }, { th: 2, sh: 254, ft: 340 }, { th: 4, sh: 356, ft: 450 }),
    props: J => post(146, 58) + Lsvg([126, 88], [126, 104], 'mv-pad', 7) + Lsvg([126, 96], [146, 96], 'mv-rail', 3) + roller(J.kne, J.ank, -1) },
  nordic: { hl: ['th'], ...both({ sh: 270, ft: 290, at: ['kne', 104, 131] }, { tr: 180, th: 0, ua: 20, fa: 140 }, { tr: 116, th: -64, ua: 60, fa: 130 }),
    props: J => C(add(J.ank, [0, -8]), 4.5, 'mv-padc') + rect(J.ank[0] - 12, GROUND - 1, 60, 3) },
  calf: { hl: ['sh'], ...both({ ...ST, at: ['toe', 122, 121] }, { ft: 50 }, { ft: 116 }), vb: [-16, 162], bar: BACKBAR, mac: { aB: [12, -19, 11, 1] }, u: { th2: -4, sh2: -60, ft2: 20 },
    props: (J, eq) => box(117, 124, 30) + smithRails(eq, J.sho[0]) + (eq === 'machine' ? Lsvg(add(J.sho, [-2, -7]), add(J.sho, [12, -7]), 'mv-pad', 7) + Lsvg(add(J.sho, [12, -7]), [150, J.sho[1] - 7], 'mv-rail', 3) + post(150, -8, 4) : '') + held(eq, J.wri) },
  calfpress: { hl: ['sh'], ...both({ ...PRESS45, foot: [121, 75] }, { ft: 174 }, { ft: 226 }),
    props: J => pressSeat(J) + sled(add(J.toe, D(202), -8)) },
  calfseat: { hl: ['sh'], ...both({ tr: 178, at: ['hip', 84, 94] }, { foot: [121, 116.5], ft: 54, hand: [110, 74] }, { foot: [120, 127.5], ft: 113, hand: [110, 81] }),
    props: J => box(124, 126, 26) + seat(J.hip[0], J.hip[1], 30) + Lsvg(add(J.kne, [-12, -8]), add(J.kne, [2, -8]), 'mv-pad', 7) + Lsvg(add(J.kne, [2, -8]), [168, 84], 'mv-rail', 3) + post(168, 84) },
  tibialis: { hl: ['sh'], ...both({ ...ST, at: ['ank', 128, FLOOR], th: 12, sh: 10 }, { ft: 128 }, { ft: 92 }), props: () => Lsvg([108, 8], [108, GROUND], 'mv-rail', 4) },
  tibseat: { hl: ['sh'], ...both({ tr: 186, th: 90, sh: 2, at: ['hip', 84, 92], hand: [82, 91] }, { ft: 112 }, { ft: 62 }), props: J => flatBench(50, 108, 98) + dumb(add(J.toe, D(ang(sub(J.toe, J.ank)) + 90), 6)) },
  abduct: { hl: LEGS, front: 1, one: 1, a: { at: ['f', 106, 69], lean: -5, TR: [36, 90], TL: [0, 90], ...onHips }, b: { at: ['f', 106, 69], TR: [2, 90], TL: [1, 90], ...onHips }, props: (J, eq) => legTie(J, eq, [24, GROUND - 5]) },
  adduct: { hl: LEGS, front: 1, one: 1, a: { at: ['f', 104, 69], TR: [14, -90], TL: [2, 90], ...onHips }, b: { at: ['f', 104, 69], lean: -3, TR: [30, 90], TL: [2, 90], ...onHips }, props: (J, eq) => legTie(J, eq, [196, GROUND - 5]) },
  abductseat: { hl: ['th'], front: 1, a: { ...SEATF, at: ['f', 110, 90], T: [84, 56], H: [4, 56], U: [16, 90], F: [22, 20] }, b: { ...SEATF, at: ['f', 110, 90], T: [84, 8], H: [4, 8], U: [16, 90], F: [22, 20] },
    props: J => machineFront(J) + seatF(J, 40) + C(add(J.kneR, [8, 0]), 4.5, 'mv-padc') + C(add(J.kneL, [-8, 0]), 4.5, 'mv-padc') },
  latwalk: { hl: ['th'], front: 1, a: { at: ['f', 116, 73], pitch: 14, fR: [146, FLOOR], kR: [136, 104], fL: [92, FLOOR], kL: [99, 103], ...onHips }, b: { at: ['f', 104, 73], pitch: 14, fR: [120, FLOOR], kR: [119, 103], fL: [92, FLOOR], kL: [90, 103], ...onHips },
    props: J => Lsvg(J.kneR, J.kneL, 'mv-band', 3) },
  // --- Poussées ---
  bench: { hl: ARMS, ...both(SUPINE, { aB: [25, -2, 48, -3] }, { aB: [-8, -16, 14.5, -16] }), u: { aB2: [3, -24, 8, -44] },
    props: (J, eq) => flatBench(50, 140, 102) + smithRails(eq, 98) + held(eq, J.wri) },
  incline: { hl: ARMS, ...both({ ...SUPINE, tr: 236 }, { aw: [3, 24.5, 4, 47.5] }, { aw: [15, -13, 14, 9.5] }), u: { aw2: [12, -20, 30, -26] },
    props: (J, eq) => smithRails(eq, 104) + seat(J.hip[0], J.hip[1] - 1, 30) + backPad(J.hip, 236, 52) + Lsvg([98, 88], [98, GROUND], 'mv-rail', 3) + held(eq, J.wri) },
  decline: { hl: ARMS, ...both({ tr: 286, th: 118, sh: 36, ft: 120, at: ['hip', 122, 90] }, { aw: [4, 24.5, 6, 47.5] }, { aw: [17, -5, 15, 17.5] }), u: { aw2: [20, 12, 38, 18] },
    props: (J, eq) => smithRails(eq, 94) + padAlong(J.hip, 286, -2, 54, -1, 8) + Lsvg([78, 112], [78, GROUND], 'mv-rail', 3) + Lsvg([126, 98], [126, GROUND], 'mv-rail', 3) + roller(J.kne, J.ank, 1) + Lsvg([126, 100], add(J.ank, [-2, 6]), 'mv-rail', 3) + held(eq, J.wri) },
  chestpress: { hl: ARMS, ...both({ tr: 188, th: 90, at: ['hip', 84, 96], foot: [116, FLOOR - 1] }, { aw: [24.5, -5, 47, -6] }, { aw: [-11, -15, 11.5, -11] }), u: { aw2: [-6, -22, 12, -34] },
    props: (J, eq) => seat(J.hip[0] + 6, J.hip[1], 30) + backPad(J.hip, 188, 46) + (eq === 'cable' ? held('cable', J.wri, { from: [30, 50] }) : lever(J.wri, [94, 10], 54)) },
  chestinc: { hl: ARMS, ...both({ tr: 206, th: 92, at: ['hip', 88, 96], foot: [120, FLOOR - 1] }, { aw: [18, 16.5, 34, 33] }, { aw: [-2, -17, 12, 1] }), m: { aw: [13, 1, 25, 18] },
    props: J => seat(J.hip[0] + 6, J.hip[1], 30) + backPad(J.hip, 206, 46) + lever(J.wri, [66, 14], 40) },
  chestdec: { hl: ARMS, ...both({ tr: 190, th: 90, at: ['hip', 84, 96], foot: [116, FLOOR - 1] }, { aw: [20, -15, 38, -28] }, { aw: [-14, -10, 8, -16] }),
    props: J => seat(J.hip[0] + 6, J.hip[1], 30) + backPad(J.hip, 190, 46) + lever(J.wri, [94, 10], 50) },
  pushup: { hl: ARMS, ...both({ ft: 10, nk: 10, at: ['toe', 40, GROUND - 1], hand: [138, GROUND - 2] }, { tr: 111.5, th: 291.5, sh: 291.5 }, { tr: 94, th: 274, sh: 274 }),
    props: (J, eq, p) => p.weighted ? C(add(add(J.hip, D(p.tr), 22), D(p.tr + 90), 11), 7, 'mv-plate') : '' },
  pushupknee: { hl: ARMS, ...both({ sh: 270, ft: 290, nk: 10, at: ['kne', 78, 131], hand: [138, GROUND - 2] }, { tr: 128, th: 308 }, { tr: 101, th: 281 }) },
  pushupinc: { hl: ARMS, ...both({ ft: 10, nk: 8, at: ['toe', 46, GROUND - 1], hand: [134, 101] }, { tr: 130.5, th: 310.5, sh: 310.5 }, { tr: 113, th: 293, sh: 293 }), props: () => flatBench(120, 164, 104) },
  pushupdec: { hl: ARMS, ...both({ ft: 8, nk: 12, at: ['toe', 40, 101], hand: [144, GROUND - 2] }, { tr: 91.5, th: 271.5, sh: 271.5 }, { tr: 75, th: 255, sh: 255 }), props: () => flatBench(16, 54, 103) },
  dips: { hl: ARMS, vb: [-18, 164], ...both({ hand: [112, 60], ft: 50 }, { tr: 174, th: 10, sh: -44, at: ['sho', 110, 13] }, { tr: 156, th: 18, sh: -64, at: ['sho', 117, 45] }),
    props: (J, eq, p) => Lsvg([90, 63], [132, 63], 'mv-rail', 4) + post(90, 63) + (p.assist ? Lsvg(add(J.kne, [-18, 6]), add(J.kne, [8, 6]), 'mv-pad', 7) + Lsvg(add(J.kne, [8, 6]), [168, J.kne[1] + 6], 'mv-rail', 3) + post(168, 10, 4) : '') + (p.weighted ? Lsvg(J.hip, add(J.hip, [8, 16]), 'mv-cable', 2) + held('plate', add(J.hip, [8, 20])) : '') },
  // v1.55 : dips focus pecs (buste penché) et focus triceps (buste droit)
  dipschest: { hl: ARMS, vb: [-18, 164], ...both({ hand: [112, 60], ft: 50 }, { tr: 164, th: 14, sh: -40, at: ['sho', 113, 14] }, { tr: 144, th: 24, sh: -58, at: ['sho', 120, 44] }),
    props: (J, eq, p) => Lsvg([90, 63], [132, 63], 'mv-rail', 4) + post(90, 63) + (p.assist ? Lsvg(add(J.kne, [-18, 6]), add(J.kne, [8, 6]), 'mv-pad', 7) + Lsvg(add(J.kne, [8, 6]), [168, J.kne[1] + 6], 'mv-rail', 3) + post(168, 10, 4) : '') + (p.weighted ? Lsvg(J.hip, add(J.hip, [8, 16]), 'mv-cable', 2) + held('plate', add(J.hip, [8, 20])) : '') },
  dipsup: { hl: ARMS, vb: [-18, 164], ...both({ hand: [112, 60], ft: 50 }, { tr: 179, th: 6, sh: -46, at: ['sho', 112, 13] }, { tr: 171, th: 12, sh: -66, at: ['sho', 114, 46] }),
    props: (J, eq, p) => Lsvg([90, 63], [132, 63], 'mv-rail', 4) + post(90, 63) + (p.assist ? Lsvg(add(J.kne, [-18, 6]), add(J.kne, [8, 6]), 'mv-pad', 7) + Lsvg(add(J.kne, [8, 6]), [168, J.kne[1] + 6], 'mv-rail', 3) + post(168, 10, 4) : '') + (p.weighted ? Lsvg(J.hip, add(J.hip, [8, 16]), 'mv-cable', 2) + held('plate', add(J.hip, [8, 20])) : '') },
  benchdip: { hl: ARMS, ...both({ ft: 130, foot: [124, 99], hand: [54, 100] }, { tr: 186, at: ['sho', 62, 53] }, { tr: 184, at: ['sho', 62, 77] }),
    props: (J, eq, p) => flatBench(20, 60, 102) + flatBench(112, 156, 103) + (p.weighted ? held('plate', add(add(J.hip, sub(J.kne, J.hip), 0.45), [2, -13])) : '') },
  fly: { hl: ARMS, front: 1,
    a: o => ({ at: ['f', 110, 69], pitch: 8, TR: [8, 90], TL: [8, 90], ...(o.path === 'up' ? { U: [84, 18], F: [112, -38] } : o.path === 'down' ? { U: [42, 24], F: [46, -46] } : FLYU.shut), ...(o.uni ? HIPS : {}) }),
    b: o => ({ at: ['f', 110, 69], pitch: 8, TR: [8, 90], TL: [8, 90], ...(o.path === 'up' ? { U: [46, 84], F: [52, 78] } : o.path === 'down' ? { U: [104, 86], F: [108, 80] } : FLYU.open), ...(o.uni ? HIPS : {}) }),
    props: (J, eq, p) => frontHeld(J, eq, p, p.path === 'up' ? [[200, 130], [20, 130]] : p.path === 'down' ? [[200, 12], [20, 12]] : [[200, 34], [20, 34]]) },
  flyseat: { hl: ARMS, front: 1, a: { ...SEATF, at: ['f', 110, 90], ...FLYU.shut }, b: { ...SEATF, at: ['f', 110, 90], ...FLYU.open }, props: J => machineFront(J) + seatF(J) + [1, -1].map(s => lever(J[s > 0 ? 'wriR' : 'wriL'], [110 + s * 34, 20])).join('') },
  // écarté incliné : vu de face, assis sur le banc, les bras s'ouvrent puis se referment au-dessus de la poitrine
  flyinc: { hl: ARMS, front: 1, a: { ...SEATF, at: ['f', 110, 92], pitch: -38, hpitch: -20, U: [150, 24], F: [160, -50] }, b: { ...SEATF, at: ['f', 110, 92], pitch: -38, hpitch: -20, U: [88, 88], F: [104, 84] },
    props: (J, eq, p) => Lsvg(add(J.hip, [0, -2]), add(J.neck, [0, -6]), 'mv-pad', 26) + seatF(J, 40) + frontHeld(J, eq, p, [[200, 128], [20, 128]]) },
  // écarté allongé : vu du dessus
  flybench: { hl: ARMS, front: 1, top: 1, ...both({ at: ['f', 178, 8], rot: -90, TR: [10, 90], TL: [10, 90] }, { pR: [77, 53, 82, 69], pL: [77, 93, 82, 77] }, { pR: [77, 37, 81, 15], pL: [77, 109, 81, 131] }),
    props: (J, eq, p) => rect(46, 60, 84, 26, 'mv-bench', 0, 5) + frontHeld(J, eq, p) },
  ohp: { hl: ARMS, vb: TALL, a: S(PUSH.a), b: S(PUSH.b), u: SIDE2, props: (J, eq) => smithRails(eq, 120) + held(eq, J.wri) },
  ohpseat: { hl: ARMS, vb: [-10, 156], ...both({ tr: 182, th: 90, at: ['hip', 96, 96], foot: [128, FLOOR - 1] }, PUSH.a, PUSH.b), u: { ua2: 10, fa2: 50 },
    props: (J, eq) => seat(J.hip[0] + 4, J.hip[1], 30) + backPad(J.hip, 182, 48) + (eq === 'machine' ? lever(J.wri, [66, 44], 60) : smithRails(eq, 104) + held(eq, J.wri)) },
  pushpress: { hl: ['ua', 'fa', 'th'], vb: TALL, a: S(PUSH.a), b: S({ th: 30, sh: -24, ...PUSH.b }), props: (J, eq) => held(eq, J.wri) },
  landmine: { hl: ARMS, vb: [-16, 162], ...both({ ...noArm(ST), at: ['ank', 72, FLOOR] }, { tr: 172, hr: [35, -32] }, { tr: 176, hr: [13, -2] }), u: SIDE2,
    props: J => { const piv = [206, GROUND - 3], v = sub(piv, J.wri), L = Math.hypot(...v); return Lsvg(piv, add(J.wri, v, -6 / L), 'mv-rail', 4) + C(piv, 4, 'mv-pulley') + plate(add(J.wri, v, 15 / L)); } },
  latraise: { hl: ['ua'], front: 1, a: o => ({ at: ['f', 110, 69], U: [86, 80], F: [90, 66], ...(o.uni ? HIPS : {}) }), b: o => ({ at: ['f', 110, 69], U: [10, 90], F: [10, 50], ...(o.uni ? HIPS : {}) }),
    props: (J, eq, p) => frontHeld(J, eq, p, [[24, GROUND - 5], [196, GROUND - 5]]) },
  latraiseseat: { hl: ['ua'], front: 1, a: { ...SEATF, at: ['f', 110, 90], U: [86, 80], F: [90, 66] }, b: { ...SEATF, at: ['f', 110, 90], U: [10, 90], F: [10, 50] }, props: (J, eq, p) => seatF(J) + frontHeld(J, eq, p) },
  latraisemach: { hl: ['ua'], front: 1, a: { ...SEATF, at: ['f', 110, 90], U: [88, 88], F: [88, 4] }, b: { ...SEATF, at: ['f', 110, 90], U: [14, 90], F: [84, 4] },
    props: J => machineFront(J) + seatF(J) + [['R', 1], ['L', -1]].map(([k, s]) => Lsvg([110 + s * 30, 42], add(J['elb' + k], [s * 3, -2]), 'mv-rail', 3) + C([110 + s * 30, 42], 3.2, 'mv-pulley') + C(add(J['elb' + k], [s * 5, -3]), 5, 'mv-padc')).join('') },
  frontraise: { hl: ['ua'], a: S({ ua: 86, fa: 92 }), b: S({ ua: 6, fa: 12 }), u: SIDE2, props: (J, eq) => held(eq, J.wri, { from: [40, GROUND - 5] }) },
  upright: { hl: ['ua'], front: 1, a: { at: ['f', 110, 69], U: [98, 72], F: [56, -76] }, b: { at: ['f', 110, 69], U: [8, 90], F: [10, -60] },
    props: (J, eq, p) => eq === 'cable' ? cable([110, J.wriR[1]], [110, GROUND - 5], 150) + barFront(J, 24, 0) : isBar(eq) ? barFront(J) : frontHeld(J, eq, p) },
  shrug: { hl: ['trap'], front: 1, ...both({ at: ['f', 110, 69], U: [8, 90], F: [5, 80] }, { shr: 8 }, { shr: -2 }),
    props: (J, eq, p) => isBar(eq) ? barFront(J, 60) : (eq === 'machine' ? rig(62, 158, 60, GROUND) + Lsvg([62, J.wriR[1]], [158, J.wriR[1]], 'mv-rail', 3) : '') + frontHeld(J, eq, p) },
  pullover: { hl: ['ua'], ...both(SUPINE, { ua: 176, fa: 184 }, { ua: 248, fa: 272 }), props: (J, eq) => flatBench(64, 140, 102) + held(eq, J.wri) },
  serratus: { hl: ['ua', 'fa'], a: S({ pr: 8, ua: 87, fa: 90 }), b: S({ pr: -3, ua: 87, fa: 90 }), u: SIDE2, uall: 1, props: (J, eq) => held(eq, J.wri, { from: [24, 46] }) },
  // --- Tirages ---
  pullup: { hang: 1, vb: [-18, 184], hl: ['ua', 'fa', 'tr'], front: 1, a: o => hangAt(o, 11), b: o => hangAt(o, 8 + reach(DX(o))),
    props: (J, eq, p) => rig(46, 174, 8) + (p.assist ? Lsvg([88, J.kneR[1] + 7], [132, J.kneR[1] + 7], 'mv-pad', 8) + Lsvg([132, J.kneR[1] + 7], [174, J.kneR[1] + 7], 'mv-rail', 3) : '') + (p.weighted ? Lsvg(J.hip, add(J.hip, [0, 24]), 'mv-cable', 2) : ''),
    over: (J, eq, p) => p.weighted ? held('plate', add(J.hip, [0, 30])) : '' },
  pulldown: { hl: ['ua', 'fa', 'tr'], front: 1, vb: [-32, 178],
    a: o => ({ ...SEATF, at: ['f', 110, 90], pitch: -8, wR: [110 + (o.uni ? 24 : DX(o)), 54, -1], wL: [110 - DX(o), 54, -1], ...(o.uni ? HIPS : {}), ...(o.uni ? { wL: null } : {}) }),
    b: o => ({ ...SEATF, at: ['f', 110, 90], wR: [110 + (o.uni ? 24 : DX(o)), 50 - reach(o.uni ? 24 : DX(o)), -1], wL: [110 - DX(o), 50 - reach(DX(o)), -1], ...(o.uni ? HIPS : {}), ...(o.uni ? { wL: null } : {}) }),
    props: (J, eq, p) => rig(52, 168, -10, GROUND) + seatF(J) + (p.uni ? Lsvg(J.wriR, [J.wriR[0], -10], 'mv-cable', 1.6) + C([J.wriR[0], -8], 3.5, 'mv-pulley') + handle(J.wriR) : Lsvg([110, J.wriR[1] - 4], [110, -10], 'mv-cable', 1.6) + C([110, -8], 3.5, 'mv-pulley') + Lsvg([110 - DX(p) - 8, J.wriR[1]], [110 + DX(p) + 8, J.wriR[1]], 'mv-cable', 3)),
    over: J => Lsvg([84, J.kneR[1] - 7], [136, J.kneR[1] - 7], 'mv-pad', 7) },
  straightarm: { hl: ['ua'], a: S({ tr: 162, th: 12, sh: -8, ua: 6, fa: 14 }), b: S({ tr: 156, th: 14, sh: -10, ua: 112, fa: 122 }), props: (J, eq) => held(eq, J.wri, { from: [178, 14] }) },
  row: { hl: ['ua', 'tr'],
    a: o => S(o.deep ? { tr: 98, th: 50, sh: -28, hr: [-14, 16] } : { tr: 116, th: 34, sh: -18, hr: [-16, 17] }), b: o => S(o.deep ? { tr: 98, th: 50, sh: -28, hr: [0, 47.4] } : { tr: 116, th: 34, sh: -18, hr: [0, 47.4] }),
    props: (J, eq, p) => p.id === 'tbar_row' ? (q => Lsvg([30, GROUND - 2], q, 'mv-rail', 4) + C([30, GROUND - 2], 4, 'mv-pulley') + plate(q) + handle(J.wri))(add(J.wri, sub(J.wri, [30, GROUND - 2]), 0.14)) : held(eq, J.wri) },
  rowdb: { hl: ['ua', 'tr'], ...both({ tr: 98, th: 4, sh: -4, ft: 90, th2: 30, sh2: 270, ft2: 290, at: ['ank', 74, FLOOR], hand2: [126, 98] }, { hr: [-18, 13] }, { hr: [2, 47] }),
    props: (J, eq) => flatBench(44, 152, 101) + held(eq, J.wri) },
  rowcable: { hl: ['ua', 'tr'], ...both({ th: 98, sh: 80, ft: 172, at: ['hip', 74, 110] }, { tr: 184, hr: [12, 25] }, { tr: 164, hr: [46, 12] }), u: { ua2: 24, fa2: 62 },
    props: J => rect(54, 114, 42, 6) + post(74, 120) + held('cable', J.wri, { from: [198, 92] }) + Lsvg(add(J.ank, [7, -12]), add(J.ank, [7, 10]), 'mv-pad', 5) + Lsvg(add(J.ank, [10, 0]), [198, 118], 'mv-rail', 3) },
  rowmach: { hl: ['ua', 'tr'], ...both({ tr: 176, th: 88, at: ['hip', 80, 96], foot: [110, FLOOR - 1] }, { hr: [8, 18] }, { hr: [46, 8] }), u: { aw2: [18, -17, 40, -11] },
    props: J => seat(J.hip[0], J.hip[1], 30) + padAlong(J.hip, 176, 16, 38, 1, 11) + Lsvg([98, 72], [132, 84], 'mv-rail', 3) + post(132, 84) + lever(J.wri, [160, 118]) + post(160, 118) },
  rowchest: { hl: ['ua', 'tr'], ...both(PRONE45, { hr: [-16, 14] }, { hr: [1, 47.4] }),
    props: (J, eq) => pronePad(J) + (eq === 'machine' ? (q => Lsvg([44, 126], q, 'mv-rail', 4) + C([44, 126], 4, 'mv-pulley') + plate(q) + handle(J.wri))(add(J.wri, sub(J.wri, [44, 126]), 0.16)) : held(eq, J.wri)) },
  invrow: { hl: ['ua', 'tr'], ...both({ ft: 170, hand: [100, 68], at: ['ank', 186, 131] }, { tr: 241, th: 61, sh: 61, ft: 150, nk: -6, ew: [13, -10] }, { tr: 258.5, th: 78.5, sh: 78.5, nk: -6, ew: [9, 23] }),
    props: J => post(100, 30, 4) + C(J.wri, 5, 'mv-pulley') },
  facepull: { hl: ['ua', 'fa'], a: S({ aw: [-12, 3, 7, 13] }), b: S({ aw: [24.5, 2, 47, 5] }), props: (J, eq) => held(eq === 'band' ? 'band' : 'cable', J.wri, { from: [200, 16] }) },
  archer: { hl: ['ua', 'fa'], ...both({ ...noArm(ST), th: 14, sh: 4, th2: -14, sh2: -22, ft2: 70, aw2: [24, -6, 46, -2], at: ['hip', 104, 70] }, { tr: 183, aw: [-23, 4, -2, 7] }, { tr: 176, aw: [24, 6, 46, 12] }), props: (J, eq) => held(eq, J.wri, { from: [200, 12] }) },
  // oiseau : buste penché vers nous, les bras s'ouvrent sur les côtés
  reversefly: { hl: ['ua'], front: 1, a: o => ({ at: ['f', 110, 73], pitch: 50, hpitch: 28, T: [14, 60], H: [8, 170], U: [84, 92], F: [78, 84], ...(o.uni ? { UL: [14, 60], FL: [30, -60] } : {}) }), b: o => ({ at: ['f', 110, 73], pitch: 50, hpitch: 28, T: [14, 60], H: [8, 170], U: [6, 60], F: [8, -20], ...(o.uni ? { UL: [14, 60], FL: [30, -60] } : {}) }), props: (J, eq, p) => frontHeld(J, eq, p) },
  // oiseau debout (poulies croisées, élastique) : bras devant → sur les côtés
  revflystand: { hl: ['ua'], front: 1, a: { at: ['f', 110, 69], U: [88, 92], F: [88, 86] }, b: { at: ['f', 110, 69], U: [86, 10], F: [88, -22] },
    props: (J, eq, p) => eq === 'band' ? Lsvg(J.wriL, J.wriR, 'mv-band', 3) : frontHeld(J, eq, p, [[20, 20], [200, 20]]) },
  revflyseat: { hl: ['ua'], front: 1, a: { ...SEATF, at: ['f', 110, 90], U: [88, 92], F: [88, 86] }, b: { ...SEATF, at: ['f', 110, 90], U: [86, 12], F: [88, -10] }, props: J => machineFront(J) + seatF(J) + [1, -1].map(s => lever(J[s > 0 ? 'wriR' : 'wriL'], [110 + s * 34, 20])).join('') },
  // --- Bras ---
  curl: { hl: ['fa'], a: S({ ua: 12, fa: 148 }), b: S({ ua: 2, fa: 8 }), u: { ua2: 2, fa2: 8 }, props: (J, eq) => held(eq, J.wri, { from: [156, GROUND - 5] }) },
  bayesian: { hl: ['fa'], a: S({ ua: -16, fa: 118 }), b: S({ ua: -26, fa: -20 }), u: SIDE2, uall: 1, props: (J, eq) => held(eq, J.wri, { from: [30, 122] }) },
  curlincline: { hl: ['fa'], ...both({ tr: 216, th: 92, at: ['hip', 92, 96], foot: [126, FLOOR - 1] }, { ua: 0, fa: 132 }, { ua: -8, fa: -2 }),
    props: (J, eq) => seat(J.hip[0] + 4, J.hip[1], 30) + backPad(J.hip, 216, 52) + held(eq, J.wri) },
  preacher: { hl: ['fa'], ...both({ tr: 166, at: ['hip', 72, 100], foot: [100, FLOOR - 1] }, { ua: 48, fa: 160 }, { ua: 48, fa: 60 }), u: { ua2: 40, fa2: 52 },
    props: (J, eq) => { const n = D(-42), a = add(add(J.sho, D(48), 6), n, 7), b = add(add(J.sho, D(48), 34), n, 7); return seat(J.hip[0], J.hip[1], 28) + Lsvg(a, b, 'mv-pad', 7) + Lsvg(add(b, D(48), -8), [b[0] - 6, GROUND], 'mv-rail', 3) + (eq === 'machine' ? lever(J.wri, add(J.elb, [0, 2])) : held(eq, J.wri)); } },
  concentration: { hl: ['fa'], ...both({ tr: 142, at: ['hip', 78, 98], foot: [106, FLOOR - 1], hand2: [110, 92] }, { ua: 10, fa: 146 }, { ua: 10, fa: 14 }), props: (J, eq) => seat(J.hip[0], J.hip[1], 30) + held(eq, J.wri) },
  spider: { hl: ['fa'], ...both(PRONE45, { ua: 8, fa: 140 }, { ua: 2, fa: 8 }), props: (J, eq) => pronePad(J) + held(eq, J.wri) },
  wrist: { hl: ['fa', 'hg'], ...both({ tr: 158, at: ['hip', 78, 97], foot: [110, FLOOR - 1], ua: 16, fa: 88 }, { hg: 148 }, { hg: 40 }), props: (J, eq) => seat(J.hip[0], J.hip[1], 30) + held(eq, J.fin) },
  pushdown: { hl: ['fa'], a: S({ tr: 172, ua: 2, fa: 8 }), b: S({ tr: 172, ua: 6, fa: 116 }), u: SIDE2, props: (J, eq) => held(eq === 'band' ? 'band' : 'cable', J.wri, { from: [J.sho[0] + 26, 8], rx: J.sho[0] + 52 }) },
  overhead: { hl: ['fa'], vb: TALL, a: S({ ua: 176, fa: 182 }), b: S({ ua: 182, fa: 312 }), u: SIDE2, props: (J, eq) => held(eq, J.wri, { from: [34, 128] }) },
  skull: { hl: ['fa'], ...both(SUPINE, { ua: 188, fa: 194 }, { ua: 192, fa: 302 }), props: (J, eq) => flatBench(50, 140, 102) + held(eq, J.wri) },
  kickback: { hl: ['fa'], ...both({ ...noArm(ST), tr: 116, th: 34, sh: -18, ua: 266, hr2: [8, 40] }, { fa: 272 }, { fa: 362 }), props: (J, eq) => held(eq, J.wri, { from: [190, 96] }) },
  // --- Tronc ---
  crunch: { hl: ['tr'], ...both({ at: ['hip', 108, 128], foot: [146, FLOOR], ...TEMPLES }, { tr: 240, nk: -14 }, { tr: 268, nk: -2 }) },
  crunchdecl: { hl: ['tr'], ...both({ th: 112, sh: 30, ft: 116, at: ['hip', 112, 98], ...TEMPLES }, { tr: 232, nk: -14 }, { tr: 284, nk: -2 }),
    props: J => padAlong(J.hip, 285, -4, 56, -1, 8) + Lsvg([66, 118], [66, GROUND], 'mv-rail', 3) + Lsvg([116, 108], [116, GROUND], 'mv-rail', 3) + Lsvg([116, 110], add(J.ank, [-2, 7]), 'mv-rail', 3) + roller(J.kne, J.ank, 1) },
  cablecrunch: { hl: ['tr'], ...both({ sh: 270, ft: 290, at: ['kne', 96, 131], aB: [16, -6, 10, 11] }, { tr: 112, nk: -12, th: 12 }, { tr: 166, nk: 0, th: 4 }), props: (J, eq) => held(eq, J.wri, { from: [164, 8] }) },
  crunchseat: { hl: ['tr'], ...both({ at: ['hip', 86, 96], foot: [120, FLOOR - 1], aB: [14, 1, 9, 14] }, { tr: 142, nk: -14 }, { tr: 188, nk: 0 }),
    props: J => seat(J.hip[0] + 4, J.hip[1], 34) + backPad(J.hip, 190, 46) + lever(J.wri, [78, 14], 50) },
  hangraise: { hang: 1, hl: ['th', 'tr'], ...both({ at: ['sho', 110, 55], hand: [112, 8] }, { tr: 174, th: 94, sh: 92, ft: 170 }, { tr: 180, th: 2, sh: 0, ft: 70 }), props: () => rig(60, 160, 8) },
  hangknee: { hang: 1, hl: ['th', 'tr'], ...both({ at: ['sho', 110, 55], hand: [112, 8], ft: 80 }, { tr: 172, th: 112, sh: 8 }, { tr: 180, th: 2, sh: -4 }), props: () => rig(60, 160, 8) },
  chair: { hl: ['th', 'tr'], vb: [-8, 154], ...both({ at: ['sho', 106, 24], ua: 4, fa: 92, ft: 80 }, { tr: 178, th: 108, sh: 6 }, { tr: 180, th: 2, sh: -4 }),
    props: J => Lsvg([96, 22], [96, 66], 'mv-pad', 8) + post(90, 14, 4) + Lsvg(add(J.elb, [-6, 7]), add(J.wri, [0, 7]), 'mv-pad', 6) + Lsvg([90, J.elb[1] + 9], add(J.wri, [0, 9]), 'mv-rail', 3) + Lsvg(J.wri, add(J.wri, [0, 8]), 'mv-rail', 3) },
  legraise: { hl: ['th', 'tr'], ...both({ tr: 270, at: ['hip', 112, 128], aw: [24, -4, 46, -4] }, { th: 178, sh: 176, ft: 260 }, { th: 96, sh: 94, ft: 178 }) },
  plank: { hl: ['tr'], timed: 1, ...both({ ft: 10, ua: 0, fa: 90, at: ['toe', 42, GROUND - 1] }, { tr: 98.6, th: 278.6, sh: 278.6 }, { tr: 97.4, th: 277.4, sh: 277.4 }),
    props: (J, eq, p) => p.weighted ? C(add(add(J.hip, D(p.tr), 16), D(p.tr + 90), 11), 7, 'mv-plate') : '' },
  sideplank: { hl: ['tr'], timed: 1, front: 1, ...both({ at: ['f', 40, 60], UR: [0, 90], FR: [97, 60], UL: [180, 90], FL: [180, 90], T: [1, 90], H: [1, 90] }, { rot: 74 }, { rot: 75.2 }) },
  copenhagen: { hl: ['th'], timed: 1, front: 1, ...both({ at: ['f', 46, 38], UR: [0, 90], FR: [97, 60], UL: [60, 90], FL: [50, -60], TL: [1, 90], TR: [2, 90] }, { rot: 86 }, { rot: 87 }), props: () => flatBench(22, 66, 102) },
  wheel: { hl: ['tr'], ...both({ sh: 270, ft: 290, at: ['kne', 74, 131] }, { tr: 120, th: 8, hand: [106, 125] }, { tr: 102, th: -60, hand: [180, 125] }), props: J => C(J.wri, 9, 'mv-plate') + C(J.wri, 2.5, 'mv-hub') },
  twist: { hl: ['tr'], front: 1, ...both({ at: ['f', 110, 118], pitch: -34, hpitch: -10, T: [122, 16], H: [64, 10] }, { lean: 5, hR: [26, 30, 1], hL: [22, 30, 1] }, { lean: -5, hR: [-22, 30, 1], hL: [-26, 30, 1] }),
    over: (J, eq) => eq === 'dumbbell' ? dumb([(J.wriR[0] + J.wriL[0]) / 2, (J.wriR[1] + J.wriL[1]) / 2]) : '' },
  pallof: { hl: ['tr'], front: 1, a: { at: ['f', 110, 69], tilt: 0.45, T: [8, 90], U: [76, 4], F: [80, -24] }, b: { at: ['f', 110, 69], tilt: 0.45, T: [8, 90], U: [24, 80], F: [124, -62] }, props: (J, eq) => held(eq, [110, J.wriR[1]], { from: [22, 46] }) },
  woodchop: { hl: ['tr'], front: 1, a: { at: ['f', 112, 71], lean: 8, TR: [16, 60], TL: [14, 90], HL: [14, 90], HR: [4, 90], hR: [26, 34, 1], hL: [22, 32, 1] }, b: { at: ['f', 108, 69], lean: -4, T: [10, 90], hR: [-26, -22, 1], hL: [-30, -24, -1] }, props: (J, eq) => held(eq, J.wriL, { from: [20, 8] }) },
  deadbug: { hl: ['tr'], ...both({ tr: 270, at: ['hip', 112, 128], th: 178, sh: 90, ft: 178 }, { ua: 178, fa: 182, ua2: 178, fa2: 182, th2: 178, sh2: 90, ft2: 178 }, { ua: 256, fa: 264, ua2: 178, fa2: 182, th2: 100, sh2: 96, ft2: 180 }) },
  bicycle: { hl: ['tr'], ...both({ tr: 242, nk: -14, at: ['hip', 112, 128], ...TEMPLES }, { th: 160, sh: 66, ft: 150, th2: 106, sh2: 100, ft2: 160 }, { th: 106, sh: 100, ft: 160, th2: 160, sh2: 66, ft2: 150 }) },
  sidebend: { hl: ['tr'], front: 1, a: { at: ['f', 110, 69], lean: -12, UR: [6, 90], FR: [2, 90], ...HIPS }, b: { at: ['f', 110, 69], lean: 20, UR: [6, 90], FR: [2, 90], ...HIPS }, props: (J, eq) => frontHeld(J, eq, { uni: 1 }, [[200, GROUND - 5]]) },
  kneedrive: { hl: ['th'], ...both({ ...ST, at: ['ank2', 112, FLOOR], th2: 0, sh2: 0, ft2: 90 }, { th: 100, sh: 6, ft: 96, ua: -20, fa: 60 }, { th: -20, sh: -34, ft: 56, ua: 10, fa: 70 }), props: (J, eq) => eq === 'band' ? band(J.ank, [24, GROUND - 5]) : cable(J.ank, [24, GROUND - 5]) },
  kick: { hl: ['th'], ...both({ ...noArm(ST), th2: 8, sh2: -6, ft2: 90, at: ['ank2', 104, FLOOR], hand: [150, 60] }, { tr: 150, th: -44, sh: -48, ft: 40 }, { tr: 158, th: 14, sh: -2, ft: 90 }), props: J => post(152, 56) + cable(J.ank, [190, GROUND - 5]) },
  scapup: { hang: 1, hl: ['tr'], front: 1, ...both({ wR: [139, 8, -1], wL: [81, 8, -1], T: [3, 90], H: [22, 180] }, { at: ['f', 110, 88.8], shr: -4 }, { at: ['f', 110, 98.6], shr: 5.8 }), props: () => rig(46, 174, 8) },
  scappush: { hl: ['tr'], ...both({ ft: 10, nk: 8, at: ['toe', 40, GROUND - 1], hand: [140, GROUND - 2] }, { tr: 114, th: 294, sh: 294, pr: 5 }, { tr: 108.8, th: 288.8, sh: 288.8, pr: -4 }) },
  extrot: { hl: ['fa'], front: 1, one: 1, a: { at: ['f', 110, 69], UR: [5, 90], FR: [88, 78], ...HIPS }, b: { at: ['f', 110, 69], UR: [5, 90], FR: [88, -48], ...HIPS }, props: (J, eq) => frontHeld(J, eq, { uni: 1 }, [[22, 60]]) },
  introt: { hl: ['fa'], front: 1, one: 1, a: { at: ['f', 110, 69], UR: [5, 90], FR: [88, -48], ...HIPS }, b: { at: ['f', 110, 69], UR: [5, 90], FR: [88, 78], ...HIPS }, props: (J, eq) => frontHeld(J, eq, { uni: 1 }, [[200, 60]]) },
  // couché sur le côté : le bras du dessus tourne, coude calé sur la hanche
  extrotlie: { hl: ['fa'], front: 1, one: 1, ...both({ at: ['f', 184, 56], rot: -90, T: [2, 90], wL: [30, 130, 1] }, { UR: [80, 90], FR: [158, 20] }, { UR: [80, 90], FR: [40, 0] }), props: (J, eq) => frontHeld(J, eq, { uni: 1 }) },
  neck: { hl: ['hd'], ...both(SUPINE, { nk: -36, aB: [21, 4, 17, 20] }, { nk: 12, aB: [19, 5, 13, 22] }), props: J => flatBench(86, 142, 102) , over: (J, eq, p) => held('plate', add(J.head, D(p.tr + p.nk - 90), 11)) },
  neckext: { hl: ['hd'], ...both({ tr: 90, th: 270, sh: 270, ft: 300, at: ['hip', 92, 94] }, { nk: 36, aB: [6, 15, -8, 22] }, { nk: -26, aB: [12, 14, -4, 24] }), props: () => flatBench(34, 128, 100), over: (J, eq, p) => held('plate', add(J.head, D(p.tr + p.nk + 90), 11)) },
  neckside: { hl: ['hd'], front: 1, ...both({ at: ['f', 176, 28], rot: -90, T: [2, 90], UL: [40, 90], FL: [70, -60], UR: [150, -60] }, { hd: 26, wR: [58, 64, 1] }, { hd: -22, wR: [56, 80, 1] }), props: () => flatBench(64, 176, 108), over: J => held('plate', add(J.head, [0, -10])) },
  farmer: { hl: ['fa', 'tr'], timed: 1, walk: 1, ...both({ tr: 178, ua: 0, fa: 4, at: ['hip', 110, 70] }, { th: 20, sh: 8, ft: 98, th2: -14, sh2: -34, ft2: 60 }, { th: -14, sh: -34, ft: 60, th2: 20, sh2: 8, ft2: 98 }), props: (J, eq) => held(eq, J.wri) },
  abductlie: { hl: LEGS, front: 1, one: 1, ...both({ at: ['f', 184, 56], rot: -90, TL: [2, 90], wL: [30, 130, 1], UR: [60, 60], FR: [85, 40] }, { TR: [38, 90] }, { TR: [0, 90] }), props: (J, eq) => eq === 'band' ? Lsvg(J.kneR, J.kneL, 'mv-band', 3) : '' },
  // pieds collés, le genou du dessus s'ouvre
  clamshell: { hl: LEGS, front: 1, one: 1, ...both({ at: ['f', 184, 56], rot: -90, kL: [149, 129], fL: [170, 130], fR: [168, 121], wL: [30, 130, 1], UR: [60, 60], FR: [85, 40] }, { kR: [147, 97.5] }, { kR: [149, 118] }), props: (J, eq) => eq === 'band' ? Lsvg(J.kneR, J.kneL, 'mv-band', 3) : '' },
};
// v2.5 : écarté couché, vu de profil (pour la 3D seulement)
MOVES.flybench3 = { ...both(SUPINE, { aB: [24.5, 1, 47, 1] }, { aB: [-5, -1, 8, -1] }), props: (J, eq) => flatBench(50, 140, 102) + held(eq, J.wri) };
MOVES.flydecl3 = { ...both({ tr: 286, th: 118, sh: 36, ft: 120, at: ['hip', 122, 90] }, { aB: [24.5, 1, 47, 1] }, { aB: [-5, -1, 8, -1] }), props: (J, eq) => MOVES.decline.props(J, eq) };
MOVES.adductseat = { ...MOVES.abductseat, a: MOVES.abductseat.b, b: MOVES.abductseat.a, props: J => machineFront(J) + seatF(J, 40), over: J => C(add(J.kneR, [-7, 0]), 4, 'mv-padc') + C(add(J.kneL, [7, 0]), 4, 'mv-padc') };

// ---------- Quel mouvement pour quel exercice ----------
const RULES = [
  [/^(back_extension|reverse_hyper)/, 'backext'], [/^good_morning/, 'goodmorning'], [/^kb_swing/, 'swing'],
  [/^(rdl|stiff)/, 'rdl'], [/^(deadlift|rack_pull)/, 'hinge'],
  [/^front_squat/, 'frontsq'], [/^goblet/, 'goblet'], [/^hack_squat/, 'hack'], [/^pistol/, 'pistol'], [/^sissy/, 'sissy'],
  [/^(squat|box_squat)/, 'squat'], [/^leg_press/, 'legpress'], [/^calf_press/, 'calfpress'],
  [/^bulgarian/, 'bulgarian'], [/^step_up/, 'stepup'], [/^lunge_lateral/, 'lungelat'], [/^lunge/, 'lunge'],
  [/^(hip_thrust)/, 'hipthrust'], [/^glute_bridge/, 'bridge'], [/^cable_glute_kickback/, 'kick'],
  [/^leg_extension/, 'legext'], [/^leg_curl_seated/, 'legcurlseat'], [/^leg_curl_uni/, 'legcurlstand'], [/^leg_curl/, 'legcurl'], [/^nordic/, 'nordic'],
  [/^seated_calf/, 'calfseat'], [/^standing_calf/, 'calf'], [/^tibialis_raise_weighted/, 'tibseat'], [/^tibialis/, 'tibialis'],
  [/^clamshell/, 'clamshell'], [/^side_lying_abduction/, 'abductlie'], [/^hip_abduction_cable/, 'abduct'], [/^hip_abduction/, 'abductseat'], [/^hip_adduction_cable/, 'adduct'], [/^hip_adduction/, 'adductseat'], [/^band_lateral_walk/, 'latwalk'],
  [/^copenhagen/, 'copenhagen'],
  [/^(machine_chest_press|chest_press_uni)$/, 'chestpress'], [/^chest_press_incline/, 'chestinc'], [/^chest_press_decline/, 'chestdec'],
  [/incline_bench|incline_db/, 'incline'], [/decline_bench|db_bench_decline/, 'decline'],
  [/^(bench_press|db_bench|close_grip)/, 'bench'],
  [/^db_fly_incline/, 'flyinc'], [/^db_fly/, 'flybench'], [/^pec_deck/, 'flyseat'], [/^cable_fly_incline/, 'flyinc'], [/^cable_fly/, 'fly'], [/^push_up_knees/, 'pushupknee'], [/^push_up_incline/, 'pushupinc'], [/^push_up_decline/, 'pushupdec'], [/^push_up/, 'pushup'],
  [/^bench_dip/, 'benchdip'], [/^dips_chest/, 'dipschest'], [/^dips_triceps/, 'dipsup'], [/^dips/, 'dips'], [/^db_pullover/, 'pullover'],
  [/^push_press/, 'pushpress'], [/^landmine/, 'landmine'], [/^db_shoulder_standing/, 'ohp'], [/^(ohp_seated|machine_shoulder|arnold|db_shoulder)/, 'ohpseat'], [/^ohp/, 'ohp'],
  [/^lateral_raise_seated/, 'latraiseseat'], [/^machine_lateral_raise/, 'latraisemach'], [/^(lateral_raise|cable_lateral_raise)/, 'latraise'], [/^front_raise/, 'frontraise'], [/^upright_row/, 'upright'], [/^shrug/, 'shrug'],
  [/^rear_delt_machine/, 'revflyseat'], [/^(rear_delt_cable|band_pull_apart)/, 'revflystand'], [/^rear_delt/, 'reversefly'], [/^archer_pull/, 'archer'], [/^face_pull/, 'facepull'],
  [/^scap_pull_up/, 'scapup'], [/^scap_push_up/, 'scappush'], [/^serratus/, 'serratus'],
  [/^(pull_up|chin_up)/, 'pullup'], [/^lat_pulldown/, 'pulldown'], [/^straight_arm/, 'straightarm'],
  [/^inverted_row/, 'invrow'], [/^machine_row/, 'rowmach'], [/^cable_row/, 'rowcable'], [/^(db_row_chest|tbar_row_chest)/, 'rowchest'], [/^db_row/, 'rowdb'], [/^(barbell_row|tbar_row)/, 'row'],
  [/^bayesian/, 'bayesian'], [/^incline_curl/, 'curlincline'], [/^preacher/, 'preacher'], [/^concentration/, 'concentration'], [/^spider/, 'spider'],
  [/^(reverse_wrist_curl|wrist_curl)/, 'wrist'], [/curl/, 'curl'],
  [/^(pushdown)/, 'pushdown'], [/^overhead_ext/, 'overhead'], [/^skull/, 'skull'], [/kickback/, 'kickback'],
  [/^cable_crunch/, 'cablecrunch'], [/^crunch_machine/, 'crunchseat'], [/^crunch_decline/, 'crunchdecl'], [/^bicycle/, 'bicycle'], [/^crunch/, 'crunch'],
  [/^hanging_leg_raise/, 'hangraise'], [/^hanging_knee/, 'hangknee'], [/^captain/, 'chair'], [/^lying_leg_raise/, 'legraise'],
  [/^side_plank/, 'sideplank'], [/^plank/, 'plank'], [/^ab_wheel/, 'wheel'], [/^russian_twist/, 'twist'], [/^pallof/, 'pallof'], [/^cable_woodchop/, 'woodchop'], [/^dead_bug/, 'deadbug'],
  [/^side_bend/, 'sidebend'], [/knee_drive/, 'kneedrive'],
  [/^db_external_rotation/, 'extrotlie'], [/external_rotation/, 'extrot'], [/internal_rotation/, 'introt'], [/^neck_lateral/, 'neckside'], [/^neck_extension/, 'neckext'], [/^neck/, 'neck'], [/^farmer/, 'farmer'],
];
// exercices perso : selon le muscle principal
const BY_MUSCLE = { pecs: 'bench', dos: 'pulldown', rhomboides: 'row', delt_ant: 'ohp', delt_lat: 'latraise', delt_post: 'reversefly', traps: 'shrug', biceps: 'curl', triceps: 'pushdown', avantbras: 'wrist',
  quads: 'squat', ischios: 'legcurl', fessiers: 'hipthrust', moyen_fessier: 'abduct', adducteurs: 'adduct', mollets: 'calf', abdos: 'crunch', obliques: 'sidebend', lombaires: 'backext',
  flechisseurs: 'legraise', coiffe: 'extrot', dentele: 'serratus', cou: 'neck', tibial: 'tibialis' };
export function moveOf(e) {
  if (!e) return null;
  const id = e.id || '', k = (RULES.find(([re]) => re.test(id)) || [])[1] || BY_MUSCLE[e.primaryMuscles?.[0]] || 'curl';
  const opt = { id: /^[a-z0-9_]+$/.test(id) ? id : '', weighted: /weighted|lest/.test(id), assist: /assisted/.test(id), range: /^rack_pull/.test(id) ? 0.55 : 1, uni: /_uni$/.test(id) };
  if (/^(pull_up|lat_pulldown)_wide/.test(id)) opt.grip = 'wide';
  if (/^(chin_up|pull_up_neutral|lat_pulldown_(close|supi))/.test(id)) opt.grip = 'close';
  if (id === 'cable_fly_low_high') opt.path = 'up';
  if (id === 'cable_fly_high_low') opt.path = 'down';
  if (id === 'leg_press_high') opt.foot = 7;
  if (id === 'leg_press_low') opt.foot = -6;
  if (id === 'barbell_row_pendlay') opt.deep = true;
  return { k, eq: e.equipment, opt };
}

// ---------- Dessin ----------
const SEG = { tr: 11, ua: 7.5, fa: 6.5, th: 10, sh: 8, ft: 5.5, hg: 6 };
// Pose à l'instant s (0 = a, 1 = b), avec les adaptations du matériel et du côté qui ne travaille pas
export function poseAt(mv, s) {
  const M = MOVES[mv.k], o = mv.opt || {}, get = q => typeof q === 'function' ? q(o, mv.eq) : q;
  const x = { ...(isBar(mv.eq) ? M.bar : null), ...(mv.eq === 'machine' ? M.mac : null) }, u = (o.uni || M.uall) && M.u ? M.u : {}, { a: ua, b: ub, ...uc } = u;
  const clean = q => Object.fromEntries(Object.entries(q).filter(([, v]) => v != null));
  return mix(clean({ ...get(M.a), ...x, ...uc, ...ua }), clean({ ...get(M.b), ...x, ...uc, ...ub }), s * (o.range ?? 1), M.m);
}
function drawSide(p, M, eq, opt, s) {
  const J = sideJoints(p), hl = new Set(M.hl || []), far = (a, b, k) => Lsvg(J[a], J[b], 'mv-far', SEG[k]);
  const near = (a, b, k) => Lsvg(J[a], J[b], hl.has(k) ? 'mv-hl' : 'mv-body', SEG[k]);
  let h = '';
  // membres du côté opposé (derrière), un peu décalés
  h += `<g transform="translate(-2.5 -1.5)">${far('hip', 'kne2', 'th')}${far('kne2', 'ank2', 'sh')}${far('ank2', 'toe2', 'ft')}${far('arm', 'elb2', 'ua')}${far('elb2', 'wri2', 'fa')}</g>`;
  h += near('hip', 'sho', 'tr') + Lsvg(J.sho, J.head, 'mv-body', 5) + C(J.head, LEN.hd, hl.has('hd') ? 'mv-headhl' : 'mv-head');
  h += near('hip', 'kne', 'th') + near('kne', 'ank', 'sh') + near('ank', 'toe', 'ft');
  const q = { ...p, ...opt, foot: p.foot }; // v2.5 : opt.foot (presse pieds hauts / bas) ne remplace plus la position du pied
  h += near('arm', 'elb', 'ua') + near('elb', 'wri', 'fa') + (J.fin ? near('wri', 'fin', 'hg') : C(J.wri, 3.4, 'mv-hand'));
  return { body: h + (M.over ? M.over(J, eq, q, s) : ''), props: M.props ? M.props(J, eq, q, s) : '' };
}
function drawFront(p, M, eq, opt, s) {
  const J = frontJoints(p);
  const hl = new Set(M.hl || []), one = M.one || opt?.uni; // un seul côté travaille : seul lui est en couleur
  const seg = (a, b, k) => Lsvg(J[a], J[b], hl.has(k) && !(one && a.endsWith('L')) ? 'mv-hl' : 'mv-body', SEG[k] * 0.95);
  let h = '';
  for (const k of ['L', 'R']) h += seg('kne' + k, 'ank' + k, 'sh') + seg('pel' + k, 'kne' + k, 'th');
  h += Lsvg(J.pelL, J.pelR, 'mv-body', 10) + Lsvg(J.hip, J.neck, hl.has('tr') ? 'mv-hl' : 'mv-body', 16) + Lsvg(J.neck, J.nk2, 'mv-body', 5);
  for (const k of ['L', 'R']) h += Lsvg(J.neck, J['sho' + k], 'mv-body', 9) + (hl.has('trap') ? Lsvg(J.nk2, J['sho' + k], 'mv-hl', 6) : '');
  h += C(J.head, LEN.hd, hl.has('hd') ? 'mv-headhl' : 'mv-head');
  for (const k of ['L', 'R']) h += seg('sho' + k, 'elb' + k, 'ua') + seg('elb' + k, 'wri' + k, 'fa') + C(J['wri' + k], 3.4, 'mv-hand');
  const q = { ...p, ...opt, foot: p.foot }; // v2.5 : opt.foot (presse pieds hauts / bas) ne remplace plus la position du pied
  return { body: h + (M.over ? M.over(J, eq, q, s) : ''), props: M.props ? M.props(J, eq, q, s) : '' };
}
export function frame(mv, s) {
  const M = MOVES[mv.k]; if (!M) return '';
  const { body, props } = (M.front ? drawFront : drawSide)(poseAt(mv, s), M, mv.eq, mv.opt, s);
  // le matériel passe derrière le corps (la tête et les mains restent visibles), sauf « over »
  return `${M.hang || M.top ? '' : `<line class="mv-ground" x1="8" y1="${GROUND + 0.5}" x2="212" y2="${GROUND + 0.5}"/>`}${props}${body}`;
}
// ---------- Animation au rythme du tempo ----------
const ease = t => 0.5 - Math.cos(Math.PI * t) / 2;
// s(t) : 0 = contracté (a), 1 = étiré (b) ; renvoie aussi la phase en cours
export function phaseAt(tp, t) {
  const T = tp.reduce((a, b) => a + b, 0);
  if (!(T > 0)) return { s: 0, i: 0 };
  let x = t % T;
  if (x < tp[0]) return { s: ease(x / tp[0]), i: 0 }; x -= tp[0];
  if (x < tp[1]) return { s: 1, i: 1 }; x -= tp[1];
  if (x < tp[2]) return { s: 1 - ease(x / tp[2]), i: 2 }; x -= tp[2];
  return { s: 0, i: 3 };
}
export const viewOf = mv => { const M = MOVES[mv.k], [y, h] = M?.vb || (M?.hang ? [-14, 180] : mv.eq === 'cable' || mv.eq === 'machine' ? [-14, 160] : [0, 146]); // place en haut à gauche pour la pastille de phase
  return `0 ${y} 220 ${h}`; };
export const moveHtml = e => {
  const mv = moveOf(e); if (!mv) return '';
  return `<svg class="mv-fig" viewBox="${viewOf(mv)}" role="img" data-k="${mv.k}" data-eq="${mv.eq}" data-o="${encodeURIComponent(JSON.stringify(mv.opt))}">${frame(mv, MOVES[mv.k]?.timed ? 0.5 : 0)}</svg>`;
};
export function startMove(wrap, tp, onPhase) {
  const svg = wrap.querySelector('svg.mv-fig'); if (!svg) return;
  const mv = { k: svg.dataset.k, eq: svg.dataset.eq, opt: JSON.parse(decodeURIComponent(svg.dataset.o || '%7B%7D')) };
  const M = MOVES[mv.k]; if (!M) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { svg.innerHTML = frame(mv, 0.5); return; }
  const t0 = performance.now(); let last = -1, lastPh = -1, lastT = 0;
  const T = M.timed ? (M.walk ? [0.55, 0, 0.55, 0] : [2.4, 0, 2.4, 0]) : (tp.some(x => x > 0) ? tp : [2, 0, 1, 0]);
  const loop = now => {
    if (!svg.isConnected) return;
    if (now - lastT > 30) {
      lastT = now;
      const { s, i } = phaseAt(T, (now - t0) / 1000);
      if (Math.abs(s - last) > 0.002 || last < 0) { svg.innerHTML = frame(mv, s); last = s; }
      if (i !== lastPh) { lastPh = i; if (onPhase && !M.timed) onPhase(i); }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
