// v1.24 : « bonhomme animé » — un mannequin articulé montre le mouvement de chaque exercice, au rythme de son tempo.
// Vue de profil (tourné vers la droite) pour la plupart des exercices, vue de face pour ceux qui se font sur le côté
// (élévations latérales, écartés, abductions…). Une vingtaine de mouvements de base couvrent les 244 exercices.
// Pose « a » = fin de la montée (muscle contracté), pose « b » = fin de la descente (muscle étiré) :
// tempo [descente, pause bas, montée, pause haut] → a → b, pause, b → a, pause.

// ---------- Mannequin ----------
const LEN = { tr: 40, nk: 5, hd: 8.5, ua: 25, fa: 23, th: 33, sh: 32, ft: 11 };
const GROUND = 136;
const R = Math.PI / 180;
const D = a => [Math.sin(a * R), Math.cos(a * R)]; // angle 0 = vers le bas, 90 = vers l'avant (droite), 180 = vers le haut, 270 = vers l'arrière
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const ang = v => Math.atan2(v[0], v[1]) / R;
const lerp = (a, b, t) => a + (b - a) * t;
function mix(A, B, t) {
  const o = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k] ?? B[k], b = B[k] ?? A[k];
    if (Array.isArray(a)) o[k] = a.map((v, i) => typeof v === 'number' ? lerp(v, b[i], t) : (t < 0.5 ? v : b[i]));
    else if (typeof a === 'number') o[k] = lerp(a, b, t);
    else o[k] = t < 0.5 ? a : b;
  }
  return o;
}
// Bras / jambe à 2 segments : coude (ou genou) placé pour que la main (ou le pied) touche la cible ; s = sens du pli
function ik(base, target, a, b, s) {
  const v = sub(target, base); let d = Math.hypot(v[0], v[1]);
  d = Math.max(Math.abs(a - b) + 0.5, Math.min(a + b - 0.05, d));
  const phi = ang(v), al = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))) / R;
  const mid = add(base, D(phi + s * al), a);
  return [mid, add(mid, D(ang(sub(target, mid))), b)];
}
// Articulations de profil
function sideJoints(p) {
  const J = { hip: [0, 0], tr: p.tr };
  J.sho = add(J.hip, D(p.tr), LEN.tr);
  J.head = add(J.sho, D(p.tr + (p.nk || 0)), LEN.nk + LEN.hd);
  J.arm = add(J.sho, D(p.tr), p.el || 0);
  const leg = (th, sh, ft, k) => { J['kne' + k] = add(J.hip, D(th), LEN.th); J['ank' + k] = add(J['kne' + k], D(sh), LEN.sh); J['toe' + k] = add(J['ank' + k], D(ft ?? 90), LEN.ft); };
  leg(p.th, p.sh, p.ft, ''); leg(p.th2 ?? p.th, p.sh2 ?? p.sh, p.ft2 ?? p.ft, '2');
  // ancrage : une articulation à une position fixe
  const [j, x, y] = p.at; const off = sub([x, y], J[j]);
  for (const k in J) if (Array.isArray(J[k])) J[k] = add(J[k], off);
  // jambes en IK (pied posé sur une cible)
  if (p.foot) [J.kne, J.ank] = ik(J.hip, p.foot, LEN.th, LEN.sh, p.foot[2] || 1);
  if (p.foot2) [J.kne2, J.ank2] = ik(J.hip, p.foot2, LEN.th, LEN.sh, p.foot2[2] || 1);
  if (p.foot || p.foot2) { J.toe = add(J.ank, D(p.ft ?? 90), LEN.ft); J.toe2 = add(J.ank2, D(p.ft2 ?? p.ft ?? 90), LEN.ft); }
  // bras : main sur une cible (monde « hand » ou relative à l'épaule « hr »), sinon angles
  const arm = (k, ua, fa, hand, hr, s) => {
    const sc = p['as' + k] ?? p.as ?? 1;
    if (hand || hr) { const tg = hand ? hand : add(J.arm, hr); [J['elb' + k], J['wri' + k]] = ik(J.arm, tg, LEN.ua * sc, LEN.fa * sc, (hand || hr)[2] ?? s ?? 1); }
    else { J['elb' + k] = add(J.arm, D(ua), LEN.ua * sc); J['wri' + k] = add(J['elb' + k], D(fa), LEN.fa * sc); }
  };
  arm('', p.ua, p.fa, p.hand, p.hr);
  arm('2', p.ua2 ?? p.ua, p.fa2 ?? p.fa, p.hand2 ?? p.hand, p.hr2 ?? p.hr);
  return J;
}
// Articulations de face (bras : ab = écart vers le côté depuis le bas, hz = bras à hauteur d'épaule, de devant (0) à sur le côté (90))
function frontJoints(p) {
  const J = {}, cx = p.at[1], hy = p.at[2], lean = p.lean || 0;
  J.hip = [cx, hy];
  J.neck = add(J.hip, D(180 - lean), LEN.tr);
  J.head = add(J.neck, D(180 - lean - (p.hd || 0)), LEN.nk + LEN.hd);
  J.nk2 = add(J.neck, D(180 - lean - (p.hd || 0)), 6);
  const perp = D(90 - lean);
  for (const s of [1, -1]) {
    const k = s > 0 ? 'R' : 'L', sh = add(J.neck, perp, 12 * s), pe = add(J.hip, perp, 6.5 * s);
    J['sho' + k] = sh; J['pel' + k] = pe;
    const ab = p['ab' + k] ?? p.ab ?? 4, hz = p['hz' + k] ?? p.hz, el = p['el' + k] ?? p.el ?? 0, fz = p['fz' + k] ?? p.fz;
    if (hz != null) { // bras à hauteur d'épaule : longueur vue de face = cos de l'angle vers l'avant
      const L = (LEN.ua + LEN.fa) * Math.max(0.12, Math.sin(hz * R));
      J['elb' + k] = add(sh, [s, 0], L * LEN.ua / (LEN.ua + LEN.fa)); J['wri' + k] = add(sh, [s, 0], L);
    } else if (fz != null) { // coude au corps, avant-bras horizontal qui tourne (coiffe des rotateurs)
      J['elb' + k] = add(sh, D(s * 6), LEN.ua); J['wri' + k] = add(J['elb' + k], [s, 0], LEN.fa * Math.max(0.15, Math.sin(fz * R)));
    } else { J['elb' + k] = add(sh, D(s * ab - lean), LEN.ua); J['wri' + k] = add(J['elb' + k], D(s * (ab + el) - lean), LEN.fa * (p['fs' + k] ?? 1)); }
    const la = p['l' + k] ?? p.l ?? 3, kb = p['k' + k] ?? 0, lz = p['lz' + k] ?? p.lz;
    if (lz != null) { // assis vu de face : la cuisse vient vers nous (raccourcie), le tibia descend
      J['kne' + k] = add(pe, [s * LEN.th * Math.max(0.16, Math.sin(lz * R)), 3]); J['ank' + k] = add(J['kne' + k], [0, 1], LEN.sh);
    } else { J['kne' + k] = add(pe, D(s * la), LEN.th); J['ank' + k] = add(J['kne' + k], D(s * (la - kb)), LEN.sh); }
  }
  return J;
}

// ---------- Matériel ----------
const C = (c, r, cls = 'mv-eq') => `<circle class="${cls}" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r}"/>`;
const Lsvg = (a, b, cls, w) => `<line class="${cls}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"${w ? ` stroke-width="${w}"` : ''}/>`;
const rect = (x, y, w, h, cls = 'mv-bench', rot = 0, rx = 2) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"${rot ? ` transform="rotate(${rot} ${x} ${y + h / 2})"` : ''}/>`;
const plate = c => C(c, 11, 'mv-plate') + C(c, 3, 'mv-hub');
const dumb = c => `${C(c, 5.5, 'mv-plate')}${C(c, 1.8, 'mv-hub')}`;
const kettle = (c, dir = [0, 1]) => { const b = add(c, dir, 7); return `${Lsvg(c, b, 'mv-cable', 2)}${C(b, 6.5, 'mv-plate')}`; };
const handle = c => C(c, 3, 'mv-hub');
// poulie : toujours sur son montant (colonne du vis-à-vis), pour qu'on voie la machine
const cable = (c, from) => `${Lsvg([from[0], Math.min(from[1], 6)], [from[0], GROUND], 'mv-rail', 4)}${Lsvg(from, c, 'mv-cable', 1.6)}${C(from, 3.5, 'mv-pulley')}${handle(c)}`;
const band = (c, from) => `${Lsvg(from, c, 'mv-band', 2.6)}${handle(c)}`;
// objet tenu dans la main selon le matériel de l'exercice
function held(eq, c, o = {}) {
  if (o.none) return '';
  if (eq === 'barbell' || eq === 'ezbar' || eq === 'smith') return plate(c);
  if (eq === 'dumbbell') return dumb(c);
  if (eq === 'kettlebell') return kettle(c, o.kdir);
  if (eq === 'plate') return C(c, 9, 'mv-plate') + C(c, 2.5, 'mv-hub');
  if (eq === 'cable') return cable(c, o.from || [c[0] + 50, 10]);
  if (eq === 'band') return band(c, o.from || [c[0] + 50, GROUND]);
  if (eq === 'machine') return handle(c);
  return '';
}
const smithRails = x => `${Lsvg([x - 14, 6], [x - 14, GROUND], 'mv-rail', 2.5)}${Lsvg([x + 14, 6], [x + 14, GROUND], 'mv-rail', 2.5)}`;
const bar = (x0, x1, y) => `${Lsvg([x0, y], [x1, y], 'mv-rail', 3)}${Lsvg([x0, y], [x0, GROUND], 'mv-rail', 2)}`;
const flatBench = (x0, x1, y) => `${rect(x0, y, x1 - x0, 6)}${Lsvg([x0 + 6, y + 6], [x0 + 6, GROUND], 'mv-rail', 2.5)}${Lsvg([x1 - 6, y + 6], [x1 - 6, GROUND], 'mv-rail', 2.5)}`;
const seat = (x, y, w = 26) => `${rect(x - w / 2, y + 5, w, 6)}${Lsvg([x, y + 11], [x, GROUND], 'mv-rail', 3)}`;
const backPad = (hip, tr, len = 46) => { const top = add(hip, D(tr), len), back = D(tr - 90); const a = add(hip, back, 6), b = add(top, back, 6); return Lsvg(a, b, 'mv-pad', 7); };
const machineFront = J => `${Lsvg([52, 18], [52, GROUND], 'mv-rail', 4)}${Lsvg([168, 18], [168, GROUND], 'mv-rail', 4)}${Lsvg([52, 22], [168, 22], 'mv-rail', 3)}${Lsvg(add(J.hip, [0, -2]), J.neck, 'mv-pad', 16)}`;
const box = (x, y, w) => rect(x, y, w, GROUND - y, 'mv-bench', 0, 2);

// ---------- Mouvements ----------
// at = articulation ancrée [nom, x, y] ; hl = segments mis en couleur ; props(J, eq, p) = matériel dessiné
const ST = { tr: 180, ua: 0, fa: 0, th: 0, sh: 0, ft: 90, at: ['ank', 112, GROUND - 3] }; // debout
const S = o => ({ ...ST, ...o });
const LEGS = ['th', 'sh'], ARMS = ['ua', 'fa'];
export const MOVES = {
  // --- Jambes ---
  squat: { hl: LEGS, a: S({ hr: [-6, -2, -1] }), b: S({ tr: 142, th: 96, sh: -34, hr: [-6, -2, -1] }),
    props: (J, eq) => (eq === 'smith' ? smithRails(J.sho[0] - 4) : '') + (eq === 'dumbbell' || eq === 'kettlebell' ? '' : plate(add(add(J.sho, D(J.tr + 90), 5), [0, 2]))) },
  goblet: { hl: LEGS, a: S({ hr: [10, 18, 1] }), b: S({ tr: 150, th: 98, sh: -30, hr: [10, 18, 1] }), props: (J, eq) => held(eq, J.wri, { kdir: [0, 0.6] }) },
  frontsq: { hl: LEGS, a: S({ hr: [6, -3, 1] }), b: S({ tr: 158, th: 100, sh: -36, hr: [6, -3, 1] }), props: (J, eq) => (eq === 'smith' ? smithRails(J.sho[0] + 4) : '') + plate(add(J.sho, [6, -2])) },
  hack: { hl: LEGS, a: S({ tr: 195, hr: [-4, 10, -1] }), b: S({ tr: 172, th: 100, sh: -22, hr: [-4, 10, -1] }), props: (J, eq, p) => backPad(J.hip, p.tr, 50) + plate(add(add(J.sho, D(p.tr + 90), 5), [0, 2])) },
  pistol: { hl: LEGS, a: S({ th2: 75, sh2: 85, ua: 90, fa: 90 }), b: S({ tr: 140, th: 105, sh: -38, th2: 92, sh2: 92, ua: 80, fa: 85 }) },
  sissy: { hl: LEGS, a: S({ ft: 90, ua: 90, fa: 90 }), b: S({ tr: 200, th: 55, sh: -52, ft: 118, ua: 100, fa: 100 }) },
  legpress: { hl: LEGS, a: { tr: 218, th: 126, sh: 126, ft: 216, ua: 30, fa: 80, at: ['hip', 72, 104] }, b: { tr: 218, th: 168, sh: 62, ft: 216, ua: 30, fa: 80, at: ['hip', 72, 104] },
    props: (J, eq, p) => seat(J.hip[0], J.hip[1], 30) + backPad(J.hip, 218, 50) + Lsvg(add(J.ank, D(p.th + 90), 12), add(J.ank, D(p.th - 90), 14), 'mv-pad', 5) },
  lunge: { hl: LEGS, a: { ...ST, at: ['ank', 132, GROUND - 3], th: 12, sh: -4, th2: -24, sh2: -24, ft2: 60 }, b: { ...ST, at: ['ank', 132, GROUND - 3], th: 86, sh: -8, th2: -6, sh2: -96, ft2: 10 },
    props: (J, eq) => held(eq, J.wri) },
  bulgarian: { hl: LEGS, a: { ...ST, at: ['ank', 140, GROUND - 3], th: 14, sh: -6, th2: -28, sh2: -70, ft2: 20 }, b: { ...ST, at: ['ank', 140, GROUND - 3], th: 92, sh: -12, th2: 2, sh2: -124, ft2: -30 },
    props: (J, eq) => rect(40, 104, 46, 6) + Lsvg([52, 110], [52, GROUND], 'mv-rail', 2.5) + held(eq, J.wri) },
  stepup: { hl: LEGS, a: { ...ST, at: ['ank', 128, 110], th2: 6, sh2: 14 }, b: { ...ST, at: ['ank', 128, 110], th: 78, sh: -12, foot2: [100, GROUND - 3, 1] },
    props: (J, eq) => box(116, 113, 34) + held(eq, J.wri) },
  hinge: { hl: ['th', 'tr'], a: S({}), b: S({ tr: 112, th: 66, sh: -26 }), props: (J, eq, p) => (p.range < 1 ? Lsvg([146, 30], [146, GROUND], 'mv-rail', 4) + Lsvg([128, GROUND - 46], [158, GROUND - 46], 'mv-rail', 3) : '') + held(eq, J.wri) },
  rdl: { hl: ['th', 'tr'], a: S({}), b: S({ tr: 98, th: 18, sh: -8 }), props: (J, eq) => held(eq, J.wri) },
  goodmorning: { hl: ['th', 'tr'], a: S({ hr: [-6, -2, -1] }), b: S({ tr: 100, th: 12, sh: -6, hr: [-6, -2, -1] }), props: (J, eq) => (eq === 'smith' ? smithRails(J.sho[0]) : '') + plate(add(add(J.sho, D(J.tr + 90), 5), [0, 2])) },
  swing: { hl: ['th', 'tr'], a: S({ ua: 90, fa: 90 }), b: S({ tr: 118, th: 50, sh: -22, ua: -28, fa: -30 }), props: (J, eq) => held(eq === 'kettlebell' ? 'kettlebell' : eq, J.wri, { kdir: D(ang(sub(J.wri, J.elb))) }) },
  backext: { hl: ['tr'], a: { tr: 140, th: -40, sh: -40, ft: 50, ua: -30, fa: 130, at: ['ank', 50, 118] }, b: { tr: 58, th: -40, sh: -40, ft: 50, ua: -60, fa: 90, at: ['ank', 50, 118] },
    props: J => Lsvg(add(J.hip, [-10, 8]), add(J.hip, [10, -8]), 'mv-pad', 7) + Lsvg([J.ank[0], J.ank[1] + 6], [J.hip[0] + 4, GROUND], 'mv-rail', 3) },
  hipthrust: { hl: ['th'], a: { tr: 270, th: 90, sh: 4, ft: 90, ua: 300, fa: 270, at: ['sho', 60, 98] }, b: { tr: 238, th: 122, sh: 20, ft: 90, ua: 300, fa: 270, at: ['sho', 60, 98] },
    props: (J, eq) => flatBench(22, 66, 101) + (eq === 'barbell' || eq === 'smith' ? plate(add(J.hip, [0, -12])) : eq === 'machine' ? Lsvg(add(J.hip, [-10, -7]), add(J.hip, [10, -7]), 'mv-pad', 6) : '') },
  bridge: { hl: ['th'], a: { tr: 292, th: 104, sh: 12, ft: 90, ua: 300, fa: 300, at: ['sho', 56, GROUND - 6] }, b: { tr: 270, th: 62, sh: 30, ft: 90, ua: 270, fa: 270, at: ['sho', 56, GROUND - 6] },
    props: (J, eq) => eq === 'barbell' ? plate(add(J.hip, [0, -12])) : '' },
  legext: { hl: ['th', 'sh'], a: { tr: 190, th: 90, sh: 88, ft: 180, ua: 8, fa: 70, at: ['hip', 82, 96] }, b: { tr: 190, th: 90, sh: 8, ft: 100, ua: 8, fa: 70, at: ['hip', 82, 96] },
    props: J => seat(J.hip[0] + 10, J.hip[1], 34) + backPad(J.hip, 190, 42) + C(add(J.ank, [3, -2]), 4.5, 'mv-padc') },
  legcurl: { hl: ['th', 'sh'], a: { tr: 270, th: 90, sh: 198, ft: 270, ua: 250, fa: 250, at: ['hip', 100, 92] }, b: { tr: 270, th: 90, sh: 92, ft: 180, ua: 250, fa: 250, at: ['hip', 100, 92] },
    props: J => flatBench(50, 140, 98) + C(add(J.ank, [-2, -5]), 4.5, 'mv-padc') },
  legcurlseat: { hl: ['th', 'sh'], a: { tr: 185, th: 90, sh: -12, ft: 60, ua: 30, fa: 90, at: ['hip', 82, 98] }, b: { tr: 185, th: 90, sh: 86, ft: 170, ua: 30, fa: 90, at: ['hip', 82, 98] },
    props: J => seat(J.hip[0] + 10, J.hip[1], 34) + backPad(J.hip, 190, 42) + C(add(J.ank, [2, -6]), 4.5, 'mv-padc') + C(add(J.kne, [0, -8]), 4.5, 'mv-padc') },
  legcurlstand: { hl: ['th', 'sh'], a: { ...ST, th: 4, sh: 204, ft: 290, th2: 0, sh2: 0, at: ['ank2', 112, GROUND - 3], hand: [140, 64, 1] }, b: { ...ST, th: 2, sh: 2, ft: 90, th2: 0, sh2: 0, at: ['ank2', 112, GROUND - 3], hand: [140, 64, 1] },
    props: J => Lsvg([146, 60], [146, GROUND], 'mv-rail', 3) + C(add(J.ank, [-3, -4]), 4.5, 'mv-padc') },
  nordic: { hl: ['th'], a: { tr: 180, th: 0, sh: 270, ft: 0, ua: 20, fa: 150, at: ['kne', 110, GROUND - 4] }, b: { tr: 118, th: -62, sh: 270, ft: 0, ua: 70, fa: 110, at: ['kne', 110, GROUND - 4] },
    props: J => C(add(J.ank, [0, -6]), 4, 'mv-padc') + rect(J.kne[0] - 8, GROUND - 3, 70, 4) },
  calf: { hl: ['sh'], a: { ...ST, ft: 128, at: ['toe', 122, GROUND - 13] }, b: { ...ST, ft: 70, at: ['toe', 122, GROUND - 13] },
    props: (J, eq) => box(112, GROUND - 10, 24) + held(eq, J.wri) },
  calfseat: { hl: ['sh'], a: { tr: 180, th: 90, sh: 0, ft: 128, ua: 60, fa: 90, at: ['toe', 128, GROUND - 13] }, b: { tr: 180, th: 90, sh: 0, ft: 72, ua: 60, fa: 90, at: ['toe', 128, GROUND - 13] },
    props: J => box(118, GROUND - 10, 24) + seat(J.hip[0], J.hip[1], 30) + C(add(J.kne, [-2, -7]), 4.5, 'mv-padc') },
  tibialis: { hl: ['sh'], a: { ...ST, tr: 186, ft: 124 }, b: { ...ST, tr: 186, ft: 90 }, props: J => Lsvg([J.hip[0] - 8, 16], [J.hip[0] - 8, GROUND], 'mv-rail', 3) },
  abduct: { hl: ['th', 'sh'], front: 1, a: { at: ['f', 110, 70], lR: 38 }, b: { at: ['f', 110, 70], lR: 4 }, props: (J, eq) => frontCable(J, eq, 'ankR', [190, GROUND - 4]) },
  adduct: { hl: ['th', 'sh'], front: 1, a: { at: ['f', 110, 70], lR: -10 }, b: { at: ['f', 110, 70], lR: 30 }, props: (J, eq) => frontCable(J, eq, 'ankR', [190, GROUND - 4]) },
  abductseat: { hl: ['th'], front: 1, a: { at: ['f', 110, 98], lz: 62, ab: 22, el: 30 }, b: { at: ['f', 110, 98], lz: 14, ab: 22, el: 30 },
    props: J => rect(84, 100, 52, 6) + Lsvg([110, 106], [110, GROUND], 'mv-rail', 3) },
  latwalk: { hl: ['th'], front: 1, a: { at: ['f', 104, 70], lR: 22, lL: 6 }, b: { at: ['f', 116, 70], lR: 6, lL: 22 }, props: J => Lsvg(J.kneR, J.kneL, 'mv-band', 2.4) },
  // --- Poussées ---
  bench: { hl: ['ua', 'fa'], a: { tr: 270, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], hand: [88, 50, -1] }, b: { tr: 270, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], hand: [94, 86, -1] },
    props: (J, eq, p) => flatBench(50, 140, 102) + held(eq, J.wri) + (eq === 'smith' ? smithRails(J.wri[0]) : '') },
  incline: { hl: ['ua', 'fa'], a: { tr: 236, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], hand: [100, 34, -1] }, b: { tr: 236, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], hand: [104, 68, -1] },
    props: (J, eq) => flatBench(100, 140, 102) + backPad(J.hip, 236, 52) + held(eq, J.wri) + (eq === 'smith' ? smithRails(J.wri[0]) : '') },
  decline: { hl: ['ua', 'fa'], a: { tr: 288, th: 120, sh: 40, ft: 110, at: ['hip', 124, 92], hand: [92, 62, -1] }, b: { tr: 288, th: 120, sh: 40, ft: 110, at: ['hip', 124, 92], hand: [96, 96, -1] },
    props: (J, eq) => Lsvg(add(J.sho, [-6, 8]), add(J.hip, [10, 5]), 'mv-pad', 6) + Lsvg([110, 104], [110, GROUND], 'mv-rail', 2.5) + held(eq, J.wri) + (eq === 'smith' ? smithRails(J.wri[0]) : '') },
  chestpress: { hl: ['ua', 'fa'], a: { tr: 188, th: 90, sh: 0, ft: 90, at: ['hip', 84, 98], hr: [44, 4, 1] }, b: { tr: 188, th: 90, sh: 0, ft: 90, at: ['hip', 84, 98], hr: [6, 6, 1] },
    props: (J, eq) => seat(J.hip[0] + 6, J.hip[1], 30) + backPad(J.hip, 188, 46) + (eq === 'cable' ? held('cable', J.wri, { from: [30, 34] }) : Lsvg([J.hip[0] + 66, 20], [J.hip[0] + 66, GROUND], 'mv-rail', 4) + Lsvg(J.wri, [J.hip[0] + 66, J.wri[1] - 4], 'mv-rail', 3) + handle(J.wri)) },
  pushup: { hl: ['ua', 'fa'], a: { tr: 117, th: 297, sh: 297, ft: 10, at: ['toe', 42, GROUND - 1], hand: [138, GROUND - 2, -1] }, b: { tr: 98, th: 278, sh: 278, ft: 6, at: ['toe', 42, GROUND - 1], hand: [138, GROUND - 2, -1] },
    props: (J, eq, p) => p.weighted ? rect(J.hip[0] - 12, J.hip[1] - 12, 22, 6, 'mv-plate') : '' },
  pushupknee: { hl: ['ua', 'fa'], a: { tr: 128, th: 300, sh: 270, ft: 0, at: ['kne', 78, GROUND - 4], hand: [124, GROUND - 2, -1] }, b: { tr: 104, th: 285, sh: 270, ft: 0, at: ['kne', 78, GROUND - 4], hand: [124, GROUND - 2, -1] } },
  pushupinc: { hl: ['ua', 'fa'], a: { tr: 132, th: 312, sh: 312, ft: 10, at: ['toe', 50, GROUND - 1], hand: [140, 102, -1] }, b: { tr: 118, th: 298, sh: 298, ft: 8, at: ['toe', 50, GROUND - 1], hand: [140, 102, -1] },
    props: () => flatBench(124, 168, 104) },
  pushupdec: { hl: ['ua', 'fa'], a: { tr: 104, th: 284, sh: 284, ft: 0, at: ['toe', 40, 100], hand: [142, GROUND - 2, -1] }, b: { tr: 88, th: 268, sh: 268, ft: 0, at: ['toe', 40, 100], hand: [142, GROUND - 2, -1] },
    props: () => flatBench(16, 56, 103) },
  dips: { hl: ['ua', 'fa'], a: { tr: 176, th: 10, sh: -40, ft: 60, at: ['sho', 108, 40], hand: [112, 86, 1] }, b: { tr: 158, th: 20, sh: -50, ft: 50, at: ['sho', 104, 68], hand: [112, 86, 1] },
    props: (J, eq, p) => bar(96, 140, 88) + (p.assist ? rect(J.kne[0] - 10, J.kne[1] + 2, 24, 5, 'mv-pad') : '') },
  benchdip: { hl: ['ua', 'fa'], a: { tr: 180, th: 84, sh: 6, ft: 90, at: ['ank', 176, GROUND - 3], hand: [62, 100, 1] }, b: { tr: 176, th: 62, sh: 30, ft: 90, at: ['ank', 176, GROUND - 3], hand: [62, 100, 1] },
    props: () => flatBench(30, 72, 102) },
  fly: { hl: ['ua', 'fa'], front: 1, a: { at: ['f', 110, 82], hz: 14, l: 14 }, b: { at: ['f', 110, 82], hz: 90, l: 14 },
    props: (J, eq) => frontHeld(J, eq, ['wriR', 'wriL'], [[200, 34], [20, 34]]) },
  ohp: { hl: ['ua', 'fa'], a: S({ hr: [3, -47, 1] }), b: S({ hr: [8, -4, 1] }), props: (J, eq) => held(eq, J.wri) + (eq === 'smith' ? smithRails(J.wri[0]) : '') },
  ohpseat: { hl: ['ua', 'fa'], a: { tr: 182, th: 90, sh: 0, ft: 90, at: ['hip', 98, 98], hr: [3, -47, 1] }, b: { tr: 182, th: 90, sh: 0, ft: 90, at: ['hip', 98, 98], hr: [8, -4, 1] },
    props: (J, eq) => seat(J.hip[0] + 4, J.hip[1], 30) + backPad(J.hip, 182, 48) + held(eq === 'cable' ? 'cable' : eq === 'machine' ? 'machine' : eq, J.wri) + (eq === 'smith' ? smithRails(J.wri[0]) : '') },
  pushpress: { hl: ['ua', 'fa', 'th'], a: S({ hr: [3, -47, 1] }), b: S({ tr: 176, th: 24, sh: -20, hr: [8, -4, 1] }), props: (J, eq) => held(eq, J.wri) },
  landmine: { hl: ['ua', 'fa'], a: S({ tr: 172, hr: [34, -32, 1] }), b: S({ tr: 172, hr: [12, 2, 1] }), props: J => Lsvg([24, GROUND - 2], J.wri, 'mv-rail', 3.5) + plate(add([24, GROUND - 2], sub(J.wri, [24, GROUND - 2]), 1.08)) },
  latraise: { hl: ['ua'], front: 1, a: { at: ['f', 110, 70], ab: 86, el: 4 }, b: { at: ['f', 110, 70], ab: 10, el: 2 }, props: (J, eq) => frontHeld(J, eq, ['wriR', 'wriL'], [[196, GROUND - 4], [24, GROUND - 4]]) },
  latraiseseat: { hl: ['ua'], front: 1, a: { at: ['f', 110, 98], ab: 86, el: 4, lz: 30 }, b: { at: ['f', 110, 98], ab: 10, el: 2, lz: 30 },
    props: (J, eq) => rect(88, 100, 44, 6) + Lsvg([110, 106], [110, GROUND], 'mv-rail', 3) + frontHeld(J, eq, ['wriR', 'wriL'], []) },
  frontraise: { hl: ['ua'], a: S({ ua: 90, fa: 90 }), b: S({ ua: 6, fa: 6 }), props: (J, eq) => held(eq, J.wri, { from: [40, GROUND - 4] }) },
  upright: { hl: ['ua'], a: S({ hr: [6, 4, -1] }), b: S({ hr: [4, 46, -1] }), props: (J, eq) => held(eq, J.wri, { from: [120, GROUND - 4] }) },
  shrug: { hl: ['tr'], a: S({ el: 6 }), b: S({ el: -1 }), props: (J, eq) => held(eq, J.wri) },
  pullover: { hl: ['ua', 'tr'], a: { tr: 270, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], ua: 172, fa: 172 }, b: { tr: 270, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], ua: 262, fa: 266 },
    props: (J, eq) => flatBench(60, 140, 102) + held(eq, J.wri) },
  serratus: { hl: ['ua'], a: S({ hr: [48, 6, 1] }), b: S({ hr: [40, 6, 1] }), props: (J, eq) => held(eq, J.wri, { from: [24, 60] }) },
  // --- Tirages ---
  pullup: { hang: 1, hl: ['ua', 'fa', 'tr'], a: { tr: 182, th: 8, sh: -34, ft: 60, at: ['sho', 112, 22], hand: [116, 8, -1] }, b: { tr: 180, th: 6, sh: -30, ft: 60, at: ['sho', 112, 52], hand: [116, 8, -1] },
    props: (J, eq, p) => bar(80, 150, 8) + (p.assist ? rect(J.kne[0] - 12, J.kne[1] + 2, 26, 5, 'mv-pad') : '') + (p.weighted ? C(add(J.hip, [4, 14]), 7, 'mv-plate') : '') },
  pulldown: { hl: ['ua', 'fa', 'tr'], a: { tr: 192, th: 90, sh: 0, ft: 90, at: ['hip', 98, 100], hr: [10, 8, -1] }, b: { tr: 186, th: 90, sh: 0, ft: 90, at: ['hip', 98, 100], hr: [4, -46, -1] },
    props: J => seat(J.hip[0] + 6, J.hip[1], 30) + C(add(J.kne, [0, -6]), 4.5, 'mv-padc') + `${Lsvg([J.wri[0] - 14, J.wri[1]], [J.wri[0] + 14, J.wri[1]], 'mv-rail', 3)}${Lsvg(J.wri, [J.wri[0], 4], 'mv-cable', 1.6)}${C([J.wri[0], 4], 3.5, 'mv-pulley')}` },
  straightarm: { hl: ['ua'], a: S({ tr: 160, th: 12, sh: -8, ua: 8, fa: 8 }), b: S({ tr: 160, th: 12, sh: -8, ua: 124, fa: 124 }), props: (J, eq) => held(eq, J.wri, { from: [J.sho[0] + 56, 8] }) },
  row: { hl: ['ua', 'tr'], a: S({ tr: 112, th: 26, sh: -14, hr: [-14, 26, -1] }), b: S({ tr: 112, th: 26, sh: -14, hr: [2, 46, -1] }), props: (J, eq) => held(eq, J.wri) },
  rowdb: { hl: ['ua', 'tr'], a: { tr: 98, th: 0, sh: -6, ft: 90, th2: 82, sh2: 270, ft2: 0, at: ['ank', 70, GROUND - 3], hr: [-14, 24, -1], hand2: [126, 98, 1] }, b: { tr: 98, th: 0, sh: -6, ft: 90, th2: 82, sh2: 270, ft2: 0, at: ['ank', 70, GROUND - 3], hr: [2, 44, -1], hand2: [126, 98, 1] },
    props: (J, eq) => flatBench(80, 150, 100) + held(eq, J.wri) },
  rowcable: { hl: ['ua', 'tr'], a: { tr: 184, th: 84, sh: 96, ft: 180, at: ['hip', 82, 112], hr: [12, 22, -1] }, b: { tr: 158, th: 84, sh: 96, ft: 180, at: ['hip', 82, 112], hr: [46, 8, -1] },
    props: (J, eq) => rect(64, 116, 40, 6) + Lsvg([84, 122], [84, GROUND], 'mv-rail', 3) + held('cable', J.wri, { from: [196, 108] }) + Lsvg(add(J.ank, [4, -10]), add(J.ank, [10, 10]), 'mv-pad', 4) },
  rowchest: { hl: ['ua', 'tr'], a: { tr: 150, th: 72, sh: 0, ft: 90, at: ['hip', 82, 100], hr: [-12, 22, -1] }, b: { tr: 150, th: 72, sh: 0, ft: 90, at: ['hip', 82, 100], hr: [14, 44, -1] },
    props: (J, eq) => Lsvg(add(J.hip, [14, -2]), add(J.sho, [14, 2]), 'mv-pad', 7) + seat(J.hip[0], J.hip[1], 26) + held(eq, J.wri) },
  invrow: { hl: ['ua', 'tr'], a: { tr: 116, th: 296, sh: 296, ft: 180, at: ['ank', 34, GROUND - 4], hand: [140, 66, -1] }, b: { tr: 98, th: 278, sh: 278, ft: 180, at: ['ank', 34, GROUND - 4], hand: [140, 66, -1] },
    props: () => bar(110, 176, 66) },
  facepull: { hl: ['ua'], a: S({ hr: [4, -10, -1] }), b: S({ hr: [46, 0, 1] }), props: (J, eq) => held(eq === 'band' ? 'band' : 'cable', J.wri, { from: [200, 30] }) },
  reversefly: { hl: ['ua'], front: 1, a: { at: ['f', 110, 70], hz: 90 }, b: { at: ['f', 110, 70], hz: 14 },
    props: (J, eq) => frontHeld(J, eq, ['wriR', 'wriL'], [[200, 34], [20, 34]]) },
  // --- Bras ---
  curl: { hl: ['fa'], a: S({ ua: 6, fa: 156 }), b: S({ ua: 4, fa: 4 }), props: (J, eq) => held(eq, J.wri, { from: [150, GROUND - 4] }) },
  bayesian: { hl: ['fa'], a: S({ ua: -24, fa: 132 }), b: S({ ua: -24, fa: -24 }), props: (J, eq) => held(eq, J.wri, { from: [30, 118] }) },
  curlincline: { hl: ['fa'], a: { tr: 214, th: 92, sh: 10, ft: 90, at: ['hip', 86, 100], ua: -6, fa: 128 }, b: { tr: 214, th: 92, sh: 10, ft: 90, at: ['hip', 86, 100], ua: -6, fa: -4 },
    props: (J, eq) => seat(J.hip[0] + 4, J.hip[1], 30) + backPad(J.hip, 214, 52) + held(eq, J.wri) },
  preacher: { hl: ['fa'], a: { tr: 168, th: 90, sh: 0, ft: 90, at: ['hip', 70, 104], ua: 52, fa: 172 }, b: { tr: 168, th: 90, sh: 0, ft: 90, at: ['hip', 70, 104], ua: 52, fa: 70 },
    props: (J, eq) => seat(J.hip[0] + 4, J.hip[1], 26) + Lsvg(add(J.arm, D(52), 2), add(J.arm, D(52), 28), 'mv-pad', 6) + Lsvg([96, 98], [96, GROUND], 'mv-rail', 3) + held(eq, J.wri) },
  concentration: { hl: ['fa'], a: { tr: 150, th: 84, sh: 0, ft: 90, at: ['hip', 80, 104], ua: 14, fa: 168 }, b: { tr: 150, th: 84, sh: 0, ft: 90, at: ['hip', 80, 104], ua: 14, fa: 16 },
    props: (J, eq) => seat(J.hip[0], J.hip[1], 30) + held(eq, J.wri) },
  spider: { hl: ['fa'], a: { tr: 132, th: 20, sh: -6, ft: 90, at: ['ank', 82, GROUND - 3], ua: 2, fa: 150 }, b: { tr: 132, th: 20, sh: -6, ft: 90, at: ['ank', 82, GROUND - 3], ua: 2, fa: 4 },
    props: (J, eq) => backPad(J.hip, 132, 46) + held(eq, J.wri) },
  wrist: { hl: ['fa'], a: { tr: 170, th: 90, sh: 0, ft: 90, at: ['hip', 80, 104], ua: 30, fa: 92, as: 1 }, b: { tr: 170, th: 90, sh: 0, ft: 90, at: ['hip', 80, 104], ua: 30, fa: 92 },
    props: (J, eq, p, s) => seat(J.hip[0], J.hip[1], 30) + held(eq, add(J.wri, D(s < 0.5 ? 150 : 40), 6)) },
  pushdown: { hl: ['fa'], a: S({ tr: 172, ua: 4, fa: 6 }), b: S({ tr: 172, ua: 4, fa: 150 }), props: (J, eq) => held(eq === 'band' ? 'band' : 'cable', J.wri, { from: [J.sho[0] + 18, 6] }) },
  overhead: { hl: ['fa'], a: S({ ua: 172, fa: 174 }), b: S({ ua: 172, fa: 344 }), props: (J, eq) => held(eq, J.wri, { from: [30, 130] }) },
  skull: { hl: ['fa'], a: { tr: 270, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], ua: 192, fa: 186 }, b: { tr: 270, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], ua: 196, fa: 296 },
    props: (J, eq) => flatBench(50, 140, 102) + held(eq, J.wri) },
  kickback: { hl: ['fa'], a: S({ tr: 110, th: 24, sh: -14, ua: 262, fa: 268 }), b: S({ tr: 110, th: 24, sh: -14, ua: 262, fa: 4 }), props: (J, eq) => held(eq, J.wri, { from: [180, GROUND - 4] }) },
  // --- Tronc ---
  crunch: { hl: ['tr'], a: { tr: 232, nk: -16, th: 140, sh: 40, ft: 90, at: ['hip', 112, GROUND - 7], ua: 120, fa: 300 }, b: { tr: 268, nk: 0, th: 140, sh: 40, ft: 90, at: ['hip', 112, GROUND - 7], ua: 150, fa: 320 } },
  crunchdecl: { hl: ['tr'], a: { tr: 218, nk: -16, th: 120, sh: 30, ft: 80, at: ['hip', 112, 104], ua: 120, fa: 300 }, b: { tr: 285, nk: 0, th: 120, sh: 30, ft: 80, at: ['hip', 112, 104], ua: 150, fa: 320 },
    props: J => Lsvg(add(J.sho, [-6, 6]), add(J.hip, [6, 5]), 'mv-pad', 6) },
  cablecrunch: { hl: ['tr'], a: { tr: 108, nk: -10, th: 0, sh: 270, ft: 0, at: ['kne', 108, GROUND - 4], hr: [12, -10, 1] }, b: { tr: 168, nk: 0, th: 0, sh: 270, ft: 0, at: ['kne', 108, GROUND - 4], hr: [12, -10, 1] },
    props: (J, eq) => eq === 'machine' ? '' : held('cable', J.wri, { from: [J.wri[0] + 12, 4] }) },
  hangraise: { hang: 1, hl: ['th', 'tr'], a: { tr: 180, th: 96, sh: 96, ft: 180, at: ['sho', 110, 54], hand: [112, 8, -1] }, b: { tr: 180, th: 2, sh: 2, ft: 90, at: ['sho', 110, 54], hand: [112, 8, -1] },
    props: () => bar(80, 150, 8) },
  hangknee: { hang: 1, hl: ['th', 'tr'], a: { tr: 176, th: 104, sh: 4, ft: 90, at: ['sho', 110, 54], hand: [112, 8, -1] }, b: { tr: 180, th: 2, sh: -4, ft: 90, at: ['sho', 110, 54], hand: [112, 8, -1] },
    props: () => bar(80, 150, 8) },
  chair: { hl: ['th', 'tr'], a: { tr: 178, th: 104, sh: 4, ft: 90, at: ['sho', 110, 56], ua: 20, fa: 92 }, b: { tr: 180, th: 2, sh: -4, ft: 90, at: ['sho', 110, 56], ua: 20, fa: 92 },
    props: J => backPad(J.hip, 180, 50) + Lsvg(add(J.elb, [-6, 2]), add(J.wri, [2, 2]), 'mv-pad', 5) },
  legraise: { hl: ['th', 'tr'], a: { tr: 270, th: 176, sh: 176, ft: 270, ua: 274, fa: 274, at: ['hip', 116, GROUND - 7] }, b: { tr: 270, th: 92, sh: 92, ft: 180, ua: 274, fa: 274, at: ['hip', 116, GROUND - 7] } },
  plank: { hl: ['tr'], timed: 1, a: { tr: 101, th: 281, sh: 281, ft: 10, ua: 0, fa: 90, at: ['toe', 42, GROUND - 1] }, b: { tr: 99, th: 279, sh: 279, ft: 10, ua: 0, fa: 90, at: ['toe', 42, GROUND - 1] },
    props: (J, eq, p) => p.weighted ? rect(J.hip[0] - 12, J.hip[1] - 12, 22, 6, 'mv-plate') : '' },
  sideplank: { hl: ['tr'], timed: 1, front: 1, a: { at: ['f', 46, GROUND - 65], rot: 72, abR: 72, elR: 18, fsR: 0.35, abL: 168, elL: 0, l: 1 }, b: { at: ['f', 46, GROUND - 65], rot: 71, abR: 71, elR: 18, fsR: 0.35, abL: 166, elL: 0, l: 1 } },
  copenhagen: { hl: ['th'], timed: 1, front: 1, a: { at: ['f', 50, 100 - 65], rot: 58, abR: 58, elR: 18, fsR: 0.35, abL: 30, elL: -120, l: 1 }, b: { at: ['f', 50, 100 - 65], rot: 57, abR: 57, elR: 18, fsR: 0.35, abL: 30, elL: -120, l: 1 },
    props: () => flatBench(26, 74, 102) },
  wheel: { hl: ['tr'], a: { tr: 132, th: 10, sh: 270, ft: 0, at: ['kne', 74, GROUND - 4], hand: [124, GROUND - 10, -1] }, b: { tr: 104, th: -62, sh: 270, ft: 0, at: ['kne', 74, GROUND - 4], hand: [174, GROUND - 10, -1] },
    props: J => C(add(J.wri, [0, 3]), 7, 'mv-plate') + C(add(J.wri, [0, 3]), 2, 'mv-hub') },
  twist: { hl: ['tr'], front: 1, a: { at: ['f', 110, 104], lean: -8, lz: 34, ab: 30, el: 70, abR: 64, elR: 40 }, b: { at: ['f', 110, 104], lean: 8, lz: 34, ab: 64, el: 40, abR: 30, elR: 70 },
    props: (J, eq) => eq === 'dumbbell' ? dumb([(J.wriR[0] + J.wriL[0]) / 2, (J.wriR[1] + J.wriL[1]) / 2]) : '' },
  pallof: { hl: ['tr'], a: S({ hr: [46, 10, 1] }), b: S({ hr: [8, 14, 1] }), props: (J, eq) => held('cable', J.wri, { from: [20, 66] }) },
  woodchop: { hl: ['tr'], a: S({ tr: 172, th: 10, sh: -8, hr: [36, 42, 1] }), b: S({ tr: 186, hr: [-30, -34, 1] }), props: J => held('cable', J.wri, { from: [26, 6] }) },
  deadbug: { hl: ['tr'], a: { tr: 270, th: 180, sh: 90, ft: 180, ua: 180, fa: 180, ua2: 180, fa2: 180, at: ['hip', 116, GROUND - 7] }, b: { tr: 270, th: 96, sh: 94, ft: 180, th2: 180, sh2: 90, ua: 262, fa: 266, ua2: 180, fa2: 180, at: ['hip', 116, GROUND - 7] } },
  bicycle: { hl: ['tr'], a: { tr: 238, nk: -12, th: 156, sh: 64, th2: 104, sh2: 100, ft: 120, ua: 120, fa: 300, at: ['hip', 116, GROUND - 7] }, b: { tr: 238, nk: -12, th: 104, sh: 100, th2: 156, sh2: 64, ft: 120, ua: 120, fa: 300, at: ['hip', 116, GROUND - 7] } },
  sidebend: { hl: ['tr'], front: 1, a: { at: ['f', 110, 70], lean: -16, abR: 4, abL: 4 }, b: { at: ['f', 110, 70], lean: 18, abR: 4, abL: 4 }, props: (J, eq) => frontHeld(J, eq, ['wriR'], [[200, GROUND - 4]]) },
  kneedrive: { hl: ['th'], a: { ...ST, at: ['ank2', 112, GROUND - 3], th: 100, sh: 0, th2: 0, sh2: 0 }, b: { ...ST, at: ['ank2', 112, GROUND - 3], th: -24, sh: -24, th2: 0, sh2: 0 },
    props: (J, eq) => eq === 'band' ? band(J.ank, [24, GROUND - 4]) : cable(J.ank, [24, GROUND - 4]) },
  scapup: { hang: 1, hl: ['tr'], a: { tr: 180, th: 6, sh: -30, ft: 60, at: ['sho', 112, 50], hand: [116, 8, -1], el: 4 }, b: { tr: 180, th: 6, sh: -30, ft: 60, at: ['sho', 112, 56], hand: [116, 8, -1], el: -2 }, props: () => bar(80, 150, 8) },
  scappush: { hl: ['tr'], a: { tr: 119, th: 299, sh: 299, ft: 10, at: ['toe', 42, GROUND - 1], hand: [138, GROUND - 2, -1] }, b: { tr: 115, th: 295, sh: 295, ft: 10, at: ['toe', 42, GROUND - 1], hand: [138, GROUND - 2, -1] } },
  extrot: { hl: ['fa'], front: 1, a: { at: ['f', 110, 70], fzR: 90 }, b: { at: ['f', 110, 70], fzR: 12 }, props: (J, eq) => frontHeld(J, eq, ['wriR'], [[24, 56]]) },
  introt: { hl: ['fa'], front: 1, a: { at: ['f', 110, 70], fzR: 12 }, b: { at: ['f', 110, 70], fzR: 90 }, props: (J, eq) => frontHeld(J, eq, ['wriR'], [[200, 56]]) },
  neck: { hl: ['tr'], a: { tr: 270, nk: -36, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], ua: 300, fa: 240 }, b: { tr: 270, nk: 8, th: 80, sh: 20, ft: 90, at: ['hip', 128, 98], ua: 300, fa: 240 },
    props: J => flatBench(68, 140, 102) + C(add(J.head, [0, -9]), 7, 'mv-plate') },
  neckside: { hl: ['tr'], front: 1, a: { at: ['f', 110, 70], hd: 22 }, b: { at: ['f', 110, 70], hd: -10 } },
  farmer: { hl: ['fa', 'tr'], timed: 1, walk: 1, a: { ...ST, th: 18, sh: 0, th2: -16, sh2: -14, ft2: 60 }, b: { ...ST, th: -16, sh: -14, ft: 60, th2: 18, sh2: 0, ft2: 90 }, props: (J, eq) => held(eq, J.wri) },
};
// Câble / élastique vu de face, accroché à une articulation
function frontCable(J, eq, j, from) { return eq === 'cable' ? cable(J[j], from) : eq === 'band' ? band(J[j], from) : eq === 'machine' ? C(add(J[j], [0, -4]), 4.5, 'mv-padc') : ''; }
function frontHeld(J, eq, js, froms) { return js.map((j, i) => eq === 'cable' ? cable(J[j], froms[i] || [J[j][0], 8]) : eq === 'band' ? band(J[j], froms[i] || [J[j][0], GROUND]) : eq === 'machine' ? handle(J[j]) : eq === 'dumbbell' || eq === 'kettlebell' ? dumb(J[j]) : '').join(''); }

// ---------- Quel mouvement pour quel exercice ----------
const RULES = [
  [/^(back_extension|reverse_hyper)/, 'backext'], [/^good_morning/, 'goodmorning'], [/^kb_swing/, 'swing'],
  [/^(rdl|stiff)/, 'rdl'], [/^(deadlift|rack_pull)/, 'hinge'],
  [/^front_squat/, 'frontsq'], [/^goblet/, 'goblet'], [/^hack_squat/, 'hack'], [/^pistol/, 'pistol'], [/^sissy/, 'sissy'],
  [/^(squat|box_squat)/, 'squat'], [/^leg_press/, 'legpress'], [/^calf_press/, 'calf'],
  [/^bulgarian/, 'bulgarian'], [/^step_up/, 'stepup'], [/^lunge/, 'lunge'],
  [/^(hip_thrust)/, 'hipthrust'], [/^glute_bridge/, 'bridge'], [/^cable_glute_kickback/, 'legcurlstand_kick'],
  [/^leg_extension/, 'legext'], [/^leg_curl_seated/, 'legcurlseat'], [/^leg_curl_uni/, 'legcurlstand'], [/^leg_curl/, 'legcurl'], [/^nordic/, 'nordic'],
  [/^seated_calf/, 'calfseat'], [/^standing_calf/, 'calf'], [/^tibialis/, 'tibialis'],
  [/^clamshell/, 'clamshell'], [/^side_lying_abduction/, 'abductlie'], [/^hip_abduction_cable/, 'abduct'], [/^hip_abduction/, 'abductseat'], [/^hip_adduction_cable/, 'adduct'], [/^hip_adduction/, 'adductseat'], [/^band_lateral_walk/, 'latwalk'],
  [/^copenhagen/, 'copenhagen'],
  [/^(machine_chest_press|chest_press_uni)$/, 'chestpress'],
  [/incline_bench|incline_db|chest_press_incline/, 'incline'], [/decline_bench|db_bench_decline|chest_press_decline/, 'decline'],
  [/^(bench_press|db_bench|close_grip)/, 'bench'],
  [/^db_fly_incline/, 'flyinc'], [/^db_fly_decline/, 'flydec'], [/^db_fly/, 'flybench'], [/^pec_deck/, 'flyseat'], [/^cable_fly/, 'fly'], [/^push_up_knees/, 'pushupknee'], [/^push_up_incline/, 'pushupinc'], [/^push_up_decline/, 'pushupdec'], [/^push_up/, 'pushup'],
  [/^bench_dip/, 'benchdip'], [/^dips/, 'dips'], [/^db_pullover/, 'pullover'],
  [/^push_press/, 'pushpress'], [/^landmine/, 'landmine'], [/^(ohp_seated|machine_shoulder|arnold)/, 'ohpseat'], [/^(ohp|db_shoulder)/, 'ohp'],
  [/^lateral_raise_seated/, 'latraiseseat'], [/^machine_lateral_raise/, 'latraisemach'], [/^(lateral_raise|cable_lateral_raise)/, 'latraise'], [/^front_raise/, 'frontraise'], [/^upright_row/, 'upright'], [/^shrug/, 'shrug'],
  [/^rear_delt_machine/, 'revflyseat'], [/^(rear_delt|band_pull_apart)/, 'reversefly'], [/^(face_pull|archer_pull)/, 'facepull'],
  [/^scap_pull_up/, 'scapup'], [/^scap_push_up/, 'scappush'], [/^serratus/, 'serratus'],
  [/^(pull_up|chin_up)/, 'pullup'], [/^lat_pulldown/, 'pulldown'], [/^straight_arm/, 'straightarm'],
  [/^inverted_row/, 'invrow'], [/^(cable_row|machine_row)/, 'rowcable'], [/^(db_row_chest|tbar_row_chest)/, 'rowchest'], [/^db_row/, 'rowdb'], [/^(barbell_row|tbar_row)/, 'row'],
  [/^bayesian/, 'bayesian'], [/^incline_curl/, 'curlincline'], [/^preacher/, 'preacher'], [/^concentration/, 'concentration'], [/^spider/, 'spider'],
  [/^(reverse_wrist_curl|wrist_curl)/, 'wrist'], [/curl/, 'curl'],
  [/^(pushdown)/, 'pushdown'], [/^overhead_ext/, 'overhead'], [/^skull/, 'skull'], [/kickback/, 'kickback'],
  [/^cable_crunch_kneeling_oblique/, 'cablecrunch'], [/^cable_crunch|^crunch_machine/, 'cablecrunch'], [/^crunch_decline/, 'crunchdecl'], [/^bicycle/, 'bicycle'], [/^crunch/, 'crunch'],
  [/^hanging_leg_raise/, 'hangraise'], [/^hanging_knee/, 'hangknee'], [/^captain/, 'chair'], [/^lying_leg_raise/, 'legraise'],
  [/^side_plank/, 'sideplank'], [/^plank/, 'plank'], [/^ab_wheel/, 'wheel'], [/^russian_twist/, 'twist'], [/^pallof/, 'pallof'], [/^cable_woodchop/, 'woodchop'], [/^dead_bug/, 'deadbug'],
  [/^side_bend/, 'sidebend'], [/knee_drive/, 'kneedrive'],
  [/external_rotation/, 'extrot'], [/internal_rotation/, 'introt'], [/^neck_lateral/, 'neckside'], [/^neck/, 'neck'], [/^farmer/, 'farmer'],
];
// exercices perso : selon le muscle principal
const BY_MUSCLE = { pecs: 'bench', dos: 'pulldown', rhomboides: 'row', delt_ant: 'ohp', delt_lat: 'latraise', delt_post: 'reversefly', traps: 'shrug', biceps: 'curl', triceps: 'pushdown', avantbras: 'wrist',
  quads: 'squat', ischios: 'legcurl', fessiers: 'hipthrust', moyen_fessier: 'abduct', adducteurs: 'adduct', mollets: 'calf', abdos: 'crunch', obliques: 'sidebend', lombaires: 'backext',
  flechisseurs: 'legraise', coiffe: 'extrot', dentele: 'serratus', cou: 'neck', tibial: 'tibialis' };
export function moveOf(e) {
  if (!e) return null;
  let k = (RULES.find(([re]) => re.test(e.id)) || [])[1];
  const opt = { weighted: /weighted|lest/.test(e.id), assist: /assisted/.test(e.id), range: /^rack_pull/.test(e.id) ? 0.55 : 1 };
  if (k === 'legcurlstand_kick') k = 'kick';
  if (!k) k = BY_MUSCLE[e.primaryMuscles?.[0]] || 'curl';
  return { k, eq: e.equipment, opt };
}
// v1.27 : écarté allongé sur le banc, vu du dessus (bras qui s'ouvrent sur les côtés)
MOVES.flybench = { hl: ['ua', 'fa'], front: 1, top: 1, a: { at: ['f', 178, 12], rot: -90, hz: 12, l: 10, k: 0 }, b: { at: ['f', 178, 12], rot: -90, hz: 88, el: 10, l: 10 },
  props: (J, eq) => `${rect(Math.min(J.head[0], J.hip[0]) - 12, J.hip[1] - 13, Math.abs(J.hip[0] - J.head[0]) + 26, 26, 'mv-bench', 0, 5)}` + frontHeld(J, eq, ['wriR', 'wriL'], []) };
// v1.27 : abduction allongé sur le côté (jambe du dessus qui monte), vu de face
MOVES.abductlie = { hl: ['th', 'sh'], front: 1, a: { at: ['f', 184, GROUND - 82], rot: -90, lR: 40, lL: 0, abL: 170, elL: 20, abR: 8 }, b: { at: ['f', 184, GROUND - 82], rot: -90, lR: 2, lL: 0, abL: 170, elL: 20, abR: 8 },
  props: (J, eq) => eq === 'band' ? Lsvg(J.kneR, J.kneL, 'mv-band', 2.6) : '' };
// v1.27 : machines assises vues de face (adducteurs, pec deck, oiseau, élévations)
MOVES.adductseat = { ...MOVES.abductseat, a: MOVES.abductseat.b, b: MOVES.abductseat.a, props: J => rect(84, 100, 52, 6) + Lsvg([110, 106], [110, GROUND], 'mv-rail', 3) + C(add(J.kneR, [-4, 0]), 4, 'mv-padc') + C(add(J.kneL, [4, 0]), 4, 'mv-padc') };
const seatFront = (M, extra) => ({ ...M, a: { ...M.a, at: ['f', 110, 98], lz: 30 }, b: { ...M.b, at: ['f', 110, 98], lz: 30 },
  props: (J, eq) => machineFront(J) + rect(88, 100, 44, 6) + Lsvg([110, 106], [110, GROUND], 'mv-rail', 3) + frontHeld(J, 'machine', ['wriR', 'wriL'], []) });
MOVES.flyseat = seatFront(MOVES.fly); MOVES.revflyseat = seatFront(MOVES.reversefly); MOVES.latraisemach = seatFront(MOVES.latraiseseat);
// Kickback fessier (à la poulie) : jambe tendue vers l'arrière
MOVES.kick = { hl: ['th'], a: { ...ST, tr: 166, th: -40, sh: -44, ft: 40, th2: 0, sh2: 0, at: ['ank2', 112, GROUND - 3], hand: [144, 60, 1] }, b: { ...ST, tr: 170, th: 8, sh: 2, ft: 90, th2: 0, sh2: 0, at: ['ank2', 112, GROUND - 3], hand: [144, 60, 1] },
  props: J => Lsvg([150, 54], [150, GROUND], 'mv-rail', 3) + cable(J.ank, [190, GROUND - 4]) };

// ---------- Dessin ----------
const SEG = { tr: 11, ua: 7.5, fa: 6.5, th: 10, sh: 8, ft: 5.5 };
function drawSide(p, M, eq, opt, s) {
  const J = sideJoints(p), hl = new Set(M.hl || []), far = (a, b, k) => Lsvg(J[a], J[b], 'mv-far', SEG[k]);
  const near = (a, b, k) => Lsvg(J[a], J[b], hl.has(k) ? 'mv-hl' : 'mv-body', SEG[k]);
  let h = '';
  // membres du côté opposé (derrière), un peu décalés
  h += `<g transform="translate(-2.5 -1.5)">${far('hip', 'kne2', 'th')}${far('kne2', 'ank2', 'sh')}${far('ank2', 'toe2', 'ft')}${far('arm', 'elb2', 'ua')}${far('elb2', 'wri2', 'fa')}</g>`;
  h += near('hip', 'sho', 'tr') + Lsvg(J.sho, J.head, 'mv-body', 5) + C(J.head, LEN.hd, hl.has('hd') ? 'mv-headhl' : 'mv-head');
  h += near('hip', 'kne', 'th') + near('kne', 'ank', 'sh') + near('ank', 'toe', 'ft');
  const props = M.props ? M.props(J, eq, { ...p, ...opt }, s) : '';
  h += near('arm', 'elb', 'ua') + near('elb', 'wri', 'fa') + C(J.wri, 3.4, 'mv-hand');
  return { body: h, props };
}
function drawFront(p, M, eq, opt) {
  const J = frontJoints(p);
  if (p.rot) { // toute la silhouette pivote autour des pieds (gainage latéral)
    const c = [p.at[1], p.at[2] + LEN.th + LEN.sh], a = p.rot * R, co = Math.cos(a), si = Math.sin(a);
    for (const k in J) { const v = sub(J[k], c); J[k] = [c[0] + v[0] * co - v[1] * si, c[1] + v[0] * si + v[1] * co]; }
  }
  const hl = new Set(M.hl || []), seg = (a, b, k) => Lsvg(J[a], J[b], hl.has(k) ? 'mv-hl' : 'mv-body', SEG[k] * 0.95);
  let h = Lsvg(J.pelL, J.pelR, 'mv-body', 10) + Lsvg(J.hip, J.neck, hl.has('tr') ? 'mv-hl' : 'mv-body', 16) + Lsvg(J.shoL, J.shoR, 'mv-body', 9);
  h += Lsvg(J.neck, J.nk2, 'mv-body', 5) + C(J.head, LEN.hd, 'mv-head');
  for (const k of ['L', 'R']) h += seg('pel' + k, 'kne' + k, 'th') + seg('kne' + k, 'ank' + k, 'sh') + seg('sho' + k, 'elb' + k, 'ua') + seg('elb' + k, 'wri' + k, 'fa') + C(J['wri' + k], 3.4, 'mv-hand');
  return { body: h, props: M.props ? M.props(J, eq, { ...p, ...opt }) : '' };
}
export function frame(mv, s) {
  const M = MOVES[mv.k]; if (!M) return '';
  const p = mix(M.a, M.b, s * (mv.opt?.range ?? 1));
  const { body, props } = M.front ? drawFront(p, M, mv.eq, mv.opt) : drawSide(p, M, mv.eq, mv.opt, s);
  // tout le matériel passe derrière le corps (la tête et les mains restent visibles)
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
export const moveHtml = e => {
  const mv = moveOf(e); if (!mv) return '';
  return `<svg class="mv-fig" viewBox="0 0 220 ${MOVES[mv.k]?.hang ? 166 : 146}" role="img" data-k="${mv.k}" data-eq="${mv.eq}" data-w="${mv.opt.weighted ? 1 : 0}" data-as="${mv.opt.assist ? 1 : 0}" data-r="${mv.opt.range}">${frame(mv, MOVES[mv.k]?.timed ? 0.5 : 0)}</svg>`;
};
export function startMove(wrap, tp, onPhase) {
  const svg = wrap.querySelector('svg.mv-fig'); if (!svg) return;
  const mv = { k: svg.dataset.k, eq: svg.dataset.eq, opt: { weighted: svg.dataset.w === '1', assist: svg.dataset.as === '1', range: +(svg.dataset.r || 1) } };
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

// v1.28 : écarté incliné / décliné vu de profil (banc incliné, bras presque tendus qui descendent en arc)
const noHand = ({ hand, ...r }) => r;
MOVES.flyinc = { ...MOVES.incline, a: { ...noHand(MOVES.incline.a), hr: [2, -45, -1] }, b: { ...noHand(MOVES.incline.b), hr: [14, -26, -1] } };
MOVES.flydec = { ...MOVES.decline, a: { ...noHand(MOVES.decline.a), hr: [2, -45, -1] }, b: { ...noHand(MOVES.decline.b), hr: [14, -26, -1] } };
// v1.28 : clamshell = couché sur le côté, genoux pliés, le genou du dessus s'ouvre (pieds restent collés), élastique aux genoux
MOVES.clamshell = { hl: ['th', 'sh'], front: 1, a: { at: ['f', 184, GROUND - 82], rot: -90, lR: 62, kR: 110, lL: 30, kL: 60, abL: 170, elL: 20, abR: 8 }, b: { at: ['f', 184, GROUND - 82], rot: -90, lR: 30, kR: 60, lL: 30, kL: 60, abL: 170, elL: 20, abR: 8 },
  props: (J, eq) => eq === 'band' ? Lsvg(J.kneR, J.kneL, 'mv-band', 2.6) : '' };
