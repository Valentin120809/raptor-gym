// 1.88 : la flamme suit les séances prévues. node --experimental-default-type=module dev/flamecheck.mjs
import { flame, dayStreak, dayNum, macros } from '../js/engine.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const d = (day, h = 18) => ({ start: new Date(2026, 5, day, h).getTime() }), at = (day, h = 20) => new Date(2026, 5, day, h).getTime(); // 1er juin 2026 = lundi
const f = (days, goal, now) => { const r = flame(days.map(x => d(x)), typeof goal === 'function' ? goal : () => goal, at(now)); return `${r.cur}/${r.best}`; };
ok(f([], 3, 10) === '0/0', 'aucune séance : 0');
ok(f([1, 3, 5], 3, 7) === '7/7', '3 séances sur 3, le dimanche : 7 jours, les repos ne cassent rien');
ok(f([1, 3, 5], 3, 8) === '8/8', 'lundi suivant sans séance encore : toujours allumée');
ok(f([1, 3, 5, 8, 10], 3, 14) === '14/14', 'semaine en cours pas finie (2 sur 3) : toujours allumée');
ok(f([1, 3, 5, 8, 10], 3, 15) === '0/7', 'semaine finie à 2 sur 3 : éteinte, le record reste');
ok(f([1, 3, 5, 8, 10, 16], 3, 17) === '2/7', 'nouvelle flamme dès la séance suivante');
ok(f([1, 3, 5], 3, 15) === '0/7', 'une semaine entière sans séance : éteinte');
ok(f([5, 8, 10, 12], 3, 14) === '10/10', 'première semaine commencée un vendredi : objectif au prorata');
ok(f([1, 3, 5, 8, 10], w => (w < at(7) ? 3 : 2), 15) === '15/15', 'objectif propre à chaque semaine');
ok(f([1, 2, 3, 4, 5, 6, 7], 3, 7) === '7/7', 'plus que prévu : pas de bonus ni de malus');
{ const o = new Date(2026, 9, 19, 18).getTime(), r = flame([0, 2, 4, 7, 9, 11].map(k => ({ start: new Date(2026, 9, 19 + k, 18).getTime() })), () => 3, new Date(2026, 10, 1, 20).getTime()); ok(r.cur === 14 && o, "changement d'heure d'octobre : 14 jours"); }
// 2.7 : série nutrition, en jours d'affilée (elle affichait 6 jours le samedi alors que rien n'était noté depuis le mardi)
const n = (days, now, pz = []) => { const r = dayStreak(days.map(x => dayNum(at(x))), at(now), k => pz.some(x => dayNum(at(x)) === k)); return `${r.cur}/${r.best}`; };
ok(n([], 5) === '0/0', 'nutrition : rien de noté, 0');
ok(n([1, 2], 6) === '0/2', 'nutrition : lundi et mardi notés, le samedi : 0, record 2');
ok(n([1, 2], 3) === '2/2', 'nutrition : aujourd’hui pas encore noté, la série tient');
ok(n([1, 2], 4) === '0/2', 'nutrition : un jour entier sans rien la casse');
ok(n([1, 2, 3, 5, 6], 6) === '2/3', 'nutrition : repart après un trou');
ok(n([1, 2, 6], 6, [3, 4, 5]) === '3/3', 'nutrition : les jours de pause ne cassent rien et ne comptent pas');
ok(n([1, 2], 6, [3, 4, 5, 6, 7]) === '2/2', 'nutrition : en pause, la série reste');
// 2.7 : recomposition = petit déficit, sauf mineur ou poids bas
const m = (o) => macros({ sex: 'm', age: 20, height: 178, weight: 75, activity: 1.55, goal: 'recomp', protPerKg: 'auto', fatMode: 'auto', ...o });
{ const r = m({}); ok(r.plan.delta === -250 && r.kcal === Math.round(r.tdee) - 250 || Math.abs(r.kcal - r.tdee + 250) <= 1, 'recomposition : −250 kcal'); ok(r.p === 150, 'recomposition : 2 g de protéines par kg'); }
ok(m({ age: 17 }).plan.delta === 0 && m({ weight: 60 }).plan.delta === 0, 'recomposition : maintien avant 18 ans ou avec un poids bas');
ok(m({ sex: 'f', height: 160, weight: 55, activity: 1.2 }).plan.delta >= -160, 'recomposition : 10 % au plus pour une petite dépense');
process.exit(bad ? 1 : 0);
