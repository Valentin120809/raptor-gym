// Contrôle des repères de force (1.87) : node --experimental-default-type=module dev/strengthcheck.mjs
// Chaque exercice a un repère (js/strength.js) ou figure dans SL_NONE avec sa raison ; seuils croissants ; aucun id inconnu.
import { EXERCISES, MUSCLES } from '../js/data.js';
import { SL, SL_NONE } from '../js/strength.js';
let bad = 0; const fail = m => { bad++; console.log('ÉCHEC ' + m); }, ids = new Set(EXERCISES.map(e => e.id));
for (const e of EXERCISES) if (!SL[e.id] && !SL_NONE.includes(e.id)) fail('sans repère : ' + e.id);
for (const [id, s] of Object.entries(SL)) {
  if (!ids.has(id)) fail('id inconnu : ' + id);
  for (const k of ['m', 'f']) if (s[k].length !== 5 || s[k].some((v, i) => !(v > 0) || (i && v < s[k][i - 1]))) fail(`seuils ${id}.${k} : ${s[k]}`);
}
for (const m of Object.keys(MUSCLES)) if (!EXERCISES.some(e => SL[e.id] && e.coef[m] === 1)) fail('muscle sans repère : ' + m);
console.log(bad ? `${bad} problème(s)` : `OK : ${Object.keys(SL).length} exercices avec repère, ${SL_NONE.length} sans`);
process.exit(bad ? 1 : 0);
