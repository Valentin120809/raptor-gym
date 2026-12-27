// 1.88 : la flamme suit les séances prévues. node --experimental-default-type=module dev/flamecheck.mjs
import { flame } from '../js/engine.js';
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
process.exit(bad ? 1 : 0);
