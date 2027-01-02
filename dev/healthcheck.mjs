// Contrôle de js/health.js avec un faux export de Santé : node --experimental-default-type=module dev/healthcheck.mjs
import zlib from 'node:zlib';
import * as H from '../js/health.js';
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'OK  ' : 'ÉCHEC ') + m + (c || x === undefined ? '' : ' → ' + JSON.stringify(x))); if (!c) bad++; };
const now = new Date(2026, 11, 30, 9).getTime();
const rec = (t, v, s, e, src = 'iPhone', u = 'count') => `<Record type="${t}" sourceName="${src}" sourceVersion="26.2" device="&lt;&lt;HKDevice: 0x28&gt;, name:${src}, a > b&gt;" unit="${u}" creationDate="${s}" startDate="${s}" endDate="${e}" value="${v}"/>\n`;
const Q = 'HKQuantityTypeIdentifier';
let x = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE HealthData [\n<!ELEMENT HealthData ANY>\n]>\n<HealthData locale="fr_FR">\n<Me HKCharacteristicTypeIdentifierBiologicalSex="HKBiologicalSexMale"/>\n`;
for (let d = 1; d <= 29; d++) {
  const D = `2026-12-${String(d).padStart(2, '0')}`;
  x += rec(Q + 'StepCount', 3000, `${D} 08:00:00 +0100`, `${D} 08:10:00 +0100`) + rec(Q + 'StepCount', 3100, `${D} 08:01:00 +0100`, `${D} 08:09:00 +0100`, 'Apple Watch') + rec(Q + 'StepCount', 1000, `${D} 12:00:00 +0100`, `${D} 13:00:00 +0100`);
  x += rec(Q + 'ActiveEnergyBurned', 300, `${D} 18:00:00 +0100`, `${D} 18:10:00 +0100`, 'Apple Watch', 'kcal') + rec(Q + 'BasalEnergyBurned', 7531.2, `${D} 00:00:00 +0100`, `${D} 23:59:00 +0100`, 'Apple Watch', 'kJ');
  x += rec(Q + 'RestingHeartRate', d === 29 ? 70 : 55 + d % 3, `${D} 07:00:00 +0100`, `${D} 07:00:00 +0100`, 'Apple Watch', 'count/min') + rec(Q + 'HeartRateVariabilitySDNN', 60 + d % 5, `${D} 03:00:00 +0100`, `${D} 03:01:00 +0100`, 'Apple Watch', 'ms');
  const P = d > 1 ? `2026-12-${String(d - 1).padStart(2, '0')}` : '2026-11-30';
  for (const [v, a, b] of [['HKCategoryValueSleepAnalysisInBed', `${P} 22:30:00 +0100`, `${D} 07:00:00 +0100`], ['HKCategoryValueSleepAnalysisAsleepCore', `${P} 23:00:00 +0100`, `${D} 02:00:00 +0100`], ['HKCategoryValueSleepAnalysisAsleepREM', `${D} 01:30:00 +0100`, `${D} 06:00:00 +0100`], ['HKCategoryValueSleepAnalysisAwake', `${D} 06:00:00 +0100`, `${D} 06:30:00 +0100`]]) x += rec('HKCategoryTypeIdentifierSleepAnalysis', v, a, b, 'Apple Watch').replace(' unit="count"', '');
}
x += rec(Q + 'StepCount', 99999, '2024-01-01 08:00:00 +0100', '2024-01-01 08:10:00 +0100') + rec(Q + 'BodyMass', 160, '2026-12-20 07:00:00 +0100', '2026-12-20 07:00:00 +0100', 'Balance', 'lb') + rec(Q + 'BodyMass', 75, '2026-12-28 07:00:00 +0100', '2026-12-28 07:00:00 +0100', 'Balance', 'kg') + rec(Q + 'BodyMass', 76, '2026-12-28 21:00:00 +0100', '2026-12-28 21:00:00 +0100', 'Balance', 'kg');
x += rec(Q + 'Height', 1.8, '2026-01-01 07:00:00 +0100', '2026-01-01 07:00:00 +0100', 'iPhone', 'm') + rec(Q + 'BodyFatPercentage', 0.16, '2026-12-28 07:00:00 +0100', '2026-12-28 07:00:00 +0100', 'Balance', '%') + '</HealthData>';
function zip(files) { // petit zip fait à la main
  const L = [], C = []; let o = 0;
  for (const [n, t, m = 8] of files) { const nb = Buffer.from(n), raw = Buffer.from(t), dt = m ? zlib.deflateRawSync(raw) : raw, h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(m, 8); h.writeUInt16LE(nb.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(m, 10); c.writeUInt32LE(dt.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(o, 42);
    L.push(h, nb, dt); C.push(c, nb); o += 30 + nb.length + dt.length; }
  const cd = Buffer.concat(C), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(o, 16); return new Blob([...L, cd, e]);
}
if (process.argv[2]) { (await import('node:fs')).writeFileSync(process.argv[2], Buffer.from(await zip([['apple_health_export/export_cda.xml', '<x/>'.repeat(99999)], ['apple_health_export/exportation.xml', x]]).arrayBuffer())); console.log('export écrit'); process.exit(); }
for (const [nm, f] of [['zip', zip([['apple_health_export/export_cda.xml', '<x/>'.repeat(99999)], ['apple_health_export/exportation.xml', x]])], ['zip sans compression', zip([['a/export.xml', x, 0]])], ['xml', new Blob([x])]]) {
  const r = await H.read(f, { now }), d = r.days['2026-12-15'];
  ok(d.steps === 4100, nm + ' : pas de l’iPhone et de la montre non additionnés (3 100 + 1 000)', d); ok(d.kcal === 300 && d.basal === 1800, nm + ' : kcal actives et repos (kJ convertis)', d);
  ok(d.sleep === 420, nm + ' : 7 h de sommeil, chevauchements comptés une fois, « au lit » et « éveillé » exclus', d.sleep); ok(d.hr === 55 && d.hrv === 60, nm + ' : FC de repos et variabilité', d);
  ok(r.weights.length === 2 && r.weights[0].kg === 72.6 && r.weights[1].kg === 75, nm + ' : pesées (lb converties, 1re du jour)', r.weights); ok(r.h === 180 && r.fat === 16, nm + ' : taille et masse grasse', [r.h, r.fat]); ok(!r.days['2024-01-01'], nm + ' : vieux jours ignorés');
}
for (const [b, m] of [[new Blob(['bonjour'.repeat(99)]), 'format'], [zip([['a.txt', 'x']]), 'noxml'], [new Blob(['<?xml version="1.0"?><HealthData>' + ' '.repeat(300) + '</HealthData>']), 'empty']]) { let e = ''; try { await H.read(b, { now }); } catch (z) { e = z.message; } ok(e === m, `mauvais fichier : erreur « ${m} »`, e); }
const R = await H.read(new Blob([x]), { now }), today = '2026-12-30', pr = { weight: 70, height: 178, activity: 1.725, steps: 12000, bf: 12 };
let c = H.compare({ pr, days: R.days, h: R.h, fat: R.fat, real: { w: 75, wn: 3, sess: 4 }, sess: 4, today, bmr: 1750 });
ok(c.map(i => i.k).join() === 'w,h,fat,act', 'écarts trouvés : poids, taille, masse grasse, activité', c); ok(c.find(i => i.k === 'act').fix.activity === 1.2 || c.find(i => i.k === 'act').fix.activity === 1.375, 'niveau d’activité corrigé vers le bas', c.at(-1));
ok(!H.compare({ pr: { weight: 75, height: 180, activity: c.at(-1).fix.activity, steps: 4100 }, days: R.days, h: R.h, real: { w: 75, sess: 4 }, sess: 4, today, bmr: 1750 }).length, 'plus aucun écart une fois corrigé');
ok(!H.compare({ pr, days: R.days, h: R.h, fat: R.fat, real: { w: 75, sess: 4 }, sess: 4, today, bmr: 1750, ign: { w: 75, h: 180, fat: 16, act: c.at(-1).real } }).length, 'écart refusé : plus signalé tant qu’il ne change pas');
ok(H.compare({ pr: { weight: 75, activity: 1.55 }, real: { w: 75, sess: 2 }, sess: 4, today })[0]?.fix.sess === 2, 'séances déclarées ≠ séances faites');
ok(H.actFrom(8000, 4) === 1.55 && H.actFrom(4000, 4) === 1.375 && H.actFrom(13000, 6) === 1.725 && H.actFrom(0, 0) === 1.2, 'niveau d’activité selon pas et séances'); ok(H.actFromEnergy(3600, 1800, 1.375) === 1.55, 'dépense de la montre : un cran au plus');
ok(H.vsMe(R.days, 'hr', '2026-12-29').st === 'low' && H.vsMe(R.days, 'hr', '2026-12-28').st === 'ok', 'FC de repos haute par rapport à soi', H.vsMe(R.days, 'hr', '2026-12-29'));
ok(H.sleepState(350) === 'low' && H.sleepState(400) === 'mid' && H.sleepState(480) === 'ok', 'états du sommeil');
console.log(bad ? `${bad} ÉCHEC(S)` : 'TOUT EST OK'); process.exit(bad ? 1 : 0);
