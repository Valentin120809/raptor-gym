// v2.7 : le profil comparé à ce qui est vraiment noté dans l'appli (pesées, séances), et repères du niveau d'activité.
// (Jusqu'à la 2.6 : js/health.js, avec l'export de l'app Santé, retiré à la demande de Valentin : pas de connexion directe possible depuis une web app.)
const r1 = v => Math.round(v * 10) / 10;

// ---------- Niveau d'activité ----------
export const ACTS = [1.2, 1.375, 1.55, 1.725, 1.9];
export const stepLevel = s => s < 5000 ? 0 : s < 7500 ? 1 : s < 10000 ? 2 : s < 12500 ? 3 : 4;
export const sessLevel = n => n < 0.5 ? 0 : n < 3 ? 1 : n < 5.5 ? 2 : 3;
// Les mêmes repères que le calculateur : pas par jour et séances par semaine ; entre deux niveaux, le plus bas (surestimer est l'erreur la plus courante)
export function actFrom(steps, sess) {
  if (!(steps > 0)) return sess == null ? null : ACTS[sessLevel(sess)];
  return ACTS[sess == null ? stepLevel(steps) : Math.floor((stepLevel(steps) + sessLevel(sess)) / 2)];
}

// ---------- Écarts ----------
// pr : profil ; real : { w : moyenne des pesées récentes, wn, sess : séances par semaine vraiment faites } ; sess : séances déclarées ; ign : écarts déjà refusés
// Renvoie [{ k: 'w' | 'sess', mine, real, fix: {champ: valeur}, n }]
export function compare({ pr, real = {}, sess = null, ign = {} }) {
  if (!pr) return [];
  const out = [], put = (k, mine, v, fix, x = {}) => { if (ign[k] == null || Math.abs(ign[k] - v) > 1) out.push({ k, mine, real: v, fix, ...x }); };
  if (real.w > 0 && pr.weight > 0 && Math.abs(real.w - pr.weight) >= Math.max(1, pr.weight * 0.015)) put('w', +pr.weight, r1(real.w), { weight: r1(real.w) }, { n: real.wn });
  if (sess != null && real.sess != null && Math.abs(real.sess - sess) >= 1.5) put('sess', sess, r1(real.sess), { sess: Math.max(1, Math.min(7, Math.round(real.sess))) });
  return out;
}
