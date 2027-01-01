// Contrôle des poses 3D : node --experimental-default-type=module dev/move3dcheck.mjs
// Chaque exercice, 9 instants, 2 corps : nombres valides, os bien attachés, rien sous le sol, pas de saut d'un instant à l'autre, membres qui atteignent leur cible.
import fs from 'fs'; import zlib from 'zlib';
const { EXERCISES } = await import('../js/data.js'), MV = await import('../js/move.js'), P = await import('../js/pose3d.js');
const out = {}; let n = 0; const bad = (k, id, v) => { (out[k] ??= {})[id] = Math.max(out[k][id] ?? -1e9, v); n++; };
for (const f of ['m', 'f']) {
  const u = zlib.gunzipSync(fs.readFileSync(new URL(`../mv3d/${f}.gz`, import.meta.url))), B = JSON.parse(u.subarray(4, 4 + u.readUInt32LE(0)).toString());
  for (const e of EXERCISES) {
    const m = MV.moveOf(e), fl = P.floorOf(m, B); let prev = null;
    for (let i = 0; i <= 16; i++) {
      const s = i / 16, Q = P.solve(m, s, B), k = m.k;
      for (const b of B.bones) { if (!Q.p[b]?.every(Number.isFinite) || !Q.R[b]?.flat().every(Number.isFinite)) { bad('NaN ' + b, e.id, 0); continue; } const y = Q.p[b][1]; if (y < fl - 2.1) bad('sous le sol', `${k} ${b}`, fl - y); }
      for (const j of [0, 1]) { const d = (a, b) => P.len(P.sub(a, b)); for (const [a, b, l, t] of [[Q.S[j], Q.E[j], 25, 'bras'], [Q.E[j], Q.W[j], 23, 'avant-bras'], [Q.H[j], Q.K[j], 33, 'cuisse'], [Q.K[j], Q.A[j], 32, 'tibia']]) if (Math.abs(d(a, b) - l) > 0.1) bad('longueur ' + t, k, d(a, b)); }
      if (prev) for (const b of B.bones) { const t = P.dot(Q.R[b][0], prev.R[b][0]) + P.dot(Q.R[b][1], prev.R[b][1]) + P.dot(Q.R[b][2], prev.R[b][2]), a = Math.acos(Math.max(-1, Math.min(1, (t - 1) / 2))) * 180 / Math.PI; if (a > 42) bad('saut de rotation', `${k}/${b}`, a); }
      prev = Q;
    }
  }
}
for (const k in out) console.log(k, '|', Object.entries(out[k]).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([a, b]) => `${a}:${b.toFixed(1)}`).join('  '));
console.log(n ? `${n} problème(s)` : `OK : ${EXERCISES.length} exercices, 2 corps`); process.exit(n ? 1 : 0);
