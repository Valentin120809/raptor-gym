// Contrôle des animations : node --experimental-default-type=module dev/movecheck.mjs
// Chaque exercice, 11 instants : sens et amplitude des coudes / genoux, longueur des segments, rien sous le sol, rien hors du cadre.
const { EXERCISES } = await import('../js/data.js'); const MV = await import('../js/move.js');
const { LEN, GROUND, MOVES } = MV, H = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), ang = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
const w = x => ((x + 180) % 360 + 360) % 360 - 180, out = {}; let n = 0;
for (const e of EXERCISES) {
  const mv = MV.moveOf(e), M = MOVES[mv.k]; if (!M) { console.log('SANS MOUVEMENT', e.id); n++; continue; }
  const [, top, , h] = MV.viewOf(mv).split(' ').map(Number), bad = (m, s, v) => { const k = `${mv.k} · ${m}`; (out[k] ??= { ids: new Set(), v: [] }).ids.add(e.id); out[k].v.push(`${s}:${v.toFixed(0)}`); };
  for (let i = 0; i <= 10; i++) {
    const s = i / 10, p = MV.poseAt(mv, s), J = M.front ? MV.frontJoints(p) : MV.sideJoints(p), floor = M.top ? 999 : M.hang ? 164 : GROUND + 1;
    for (const k in J) { const r = /^head/.test(k) ? LEN.hd : 2; if (!J[k].every(Number.isFinite)) bad('NaN ' + k, s, 0); if (J[k][1] > floor + (/toe|ank|wri|fin/.test(k) ? 1 : -1)) bad('sous le sol ' + k, s, J[k][1]); if (J[k][1] - r < top) bad('hors cadre haut ' + k, s, J[k][1]); if (J[k][0] < 4 || J[k][0] > 216) bad('hors cadre côté ' + k, s, J[k][0]); }
    for (const k of M.front ? ['R', 'L'] : ['', '2']) {
      const S = M.front ? J['sho' + k] : J.arm, P = M.front ? J['pel' + k] : J.hip;
      for (const [a, b, l, m] of [[S, J['elb' + k], LEN.ua, 'bras'], [J['elb' + k], J['wri' + k], LEN.fa, 'avant-bras'], [P, J['kne' + k], LEN.th, 'cuisse'], [J['kne' + k], J['ank' + k], LEN.sh, 'tibia']]) { const d = H(a, b); if (d > l * 1.08) bad(`${m}${k} trop long`, s, d); if (!M.front && d < l * 0.38 && !['facepull', 'archer'].includes(mv.k)) bad(`${m}${k} écrasé`, s, d); }
      if (M.front) continue;
      const tr = ang(J.hip, J.sho), el = w(ang(J['elb' + k], J['wri' + k]) - ang(S, J['elb' + k])), kn = w(ang(J.hip, J['kne' + k]) - ang(J['kne' + k], J['ank' + k])), hp = w(ang(J.hip, J['kne' + k]) - tr + 180), ft = w(ang(J['ank' + k], J['toe' + k]) - ang(J['kne' + k], J['ank' + k]));
      // bras tournés vers l'extérieur (barre sur le dos, face pull, tirage à l'arc) : le pli sort du plan, pas de contrôle
      if ((el < -3 || el > 170) && el > -155 && !['facepull', 'archer'].includes(mv.k)) bad('coude' + k, s, el); if (kn < -3 || kn > 150) bad('genou' + k, s, kn); if (hp < -37 || hp > 138) bad('hanche' + k, s, hp); if (ft < 12 || ft > 140) bad('cheville' + k, s, ft);
    }
  }
}
for (const k in out) { n++; console.log(k, '|', [...out[k].ids].slice(0, 4).join(','), '|', [...new Set(out[k].v)].slice(0, 11).join(' ')); }
console.log(n ? n + ' problème(s)' : 'OK : ' + EXERCISES.length + ' exercices');
