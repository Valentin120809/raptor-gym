// Contrôle des coefficients exercice × muscle (1.57) : node --experimental-default-type=module dev/coefcheck.mjs [--table] [--diff]
//  - aucun couple (exercice, muscle listé) sans règle explicite ; valeurs seulement 0 / 0,25 / 0,5 / 1 ;
//  - chaque exercice a au moins un muscle à 1 (sinon aucune « série directe ») ;
//  --table : matrice complète ; --diff : changements par rapport à l'ancien « 1 principal / ½ secondaire », muscle par muscle.
import { EXERCISES, MUSCLES } from '../js/data.js';
import { buildCoefs, COEF_STEPS } from '../js/coefs.js';
const gaps = buildCoefs(EXERCISES);
let bad = 0;
const fail = m => { bad++; console.log('ÉCHEC ' + m); };
if (gaps.length) fail('sans règle : ' + gaps.join(', '));
for (const e of EXERCISES) {
  const all = [...e.primaryMuscles, ...e.secondaryMuscles];
  for (const m of all) if (!COEF_STEPS.includes(e.coef[m])) fail(`${e.id}:${m} = ${e.coef[m]}`);
  for (const m of Object.keys(e.coef)) if (!all.includes(m)) fail(`${e.id}:${m} hors des muscles listés`);
  if (!all.some(m => e.coef[m] === 1)) fail(`${e.id} : aucun muscle à 1`);
}
const old = (e, m) => e.primaryMuscles.includes(m) ? 1 : 0.5;
if (process.argv.includes('--table')) for (const e of EXERCISES) console.log(e.id.padEnd(30), Object.entries(e.coef).map(([m, v]) => `${m}=${v}`).join(' '));
if (process.argv.includes('--diff')) {
  const by = {};
  for (const e of EXERCISES) for (const [m, v] of Object.entries(e.coef)) { const o = old(e, m); (by[m] = by[m] || []).push({ id: e.id, o, v }); }
  for (const m of Object.keys(MUSCLES)) {
    const l = by[m] || [], ch = l.filter(x => x.o !== x.v), same = l.length - ch.length;
    console.log(`\n## ${MUSCLES[m].fr} (${m}) : ${l.length} exercices, ${ch.length} changés, ${same} inchangés`);
    const g = {}; ch.forEach(x => { (g[`${x.o} → ${x.v}`] = g[`${x.o} → ${x.v}`] || []).push(x.id); });
    for (const [k, ids] of Object.entries(g)) console.log(`  ${k} (${ids.length}) : ${ids.join(', ')}`);
  }
}
console.log(bad ? `${bad} problème(s)` : `OK : ${EXERCISES.length} exercices, ${EXERCISES.reduce((a, e) => a + Object.keys(e.coef).length, 0)} couples exercice × muscle`);
process.exit(bad ? 1 : 0);
