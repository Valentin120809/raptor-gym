// v2.0 : chaque fiche proposée existe dans le carnet (titre identique). node --experimental-default-type=module dev/readcheck.mjs
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { FICHES, picks } from '../js/reading.js';
const s = gunzipSync(readFileSync(new URL('../carnet/carnet.gz', import.meta.url))).toString();
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('ÉCHEC ' + m); } };
const txt = x => x.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
for (const [id, [title]] of Object.entries(FICHES)) {
  const i = s.indexOf(`id="fiche-${id}"`), m = i >= 0 && s.slice(i).match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  ok(m && txt(m[1]) === txt(title), `fiche ${id} : « ${title} »`);
}
const GOALS = ['muscle', 'force', 'endu', 'fat', 'health', 'sleep', 'joint'], PRIO = ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'quads', 'ischios', 'fessiers', 'mollets', 'abdos'];
let n = 0, max = 0;
for (const lvl of ['b', 'i', 'a', null]) for (const goal of ['m', 'f', 'e', null]) for (const nut of ['lose', 'keep', 'gain', null]) for (const gear of [null, ['gym'], ['body'], ['pull', 'band']]) {
  const l = picks({ lvl, goal, nut, gear, suppGoals: GOALS, supps: ['creatine', 'whey', 'vitd', 'caffeine'], diet: 'vegan', prio: PRIO.slice(n % 8, n % 8 + 3) });
  const ids = l.flatMap(g => g.ids); n++; max = Math.max(max, ids.length);
  ok(ids.length >= 5 && ids.every(i => FICHES[i]) && new Set(ids).size === ids.length, `profil ${lvl} ${goal} ${nut} ${gear} : ${ids}`);
}
const min = picks({}).flatMap(g => g.ids);
ok(min.length >= 4, `profil vide : ${min}`);
console.log(`${n} profils, ${min.length} fiches sans réponse, ${max} au plus, ${bad} échec(s)`);
process.exit(bad ? 1 : 0);
