// v2.6 : données de l'app Santé d'Apple. Une web app ne peut pas lire Santé en direct (HealthKit est réservé aux applis natives) :
// on lit ici le fichier que Santé sait exporter (exportation.zip ou .xml), sur le téléphone, sans rien envoyer.
// Fichier sans accès à l'état de l'appli : tout est testable avec node (dev/healthcheck.mjs).

const MIN = 60e3, DAY = 864e5, SLOT = 15; // tranches de 15 min
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const r1 = v => Math.round(v * 10) / 10;
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

// ---------- Lecture du zip (répertoire central, zip64) ----------
const u16 = (v, o) => v.getUint16(o, true), u32 = (v, o) => v.getUint32(o, true), u64 = (v, o) => Number(v.getBigUint64(o, true));
async function zipEntry(file) {
  const tail = Math.min(file.size, 66000), v = new DataView(await file.slice(file.size - tail).arrayBuffer());
  let e = -1; for (let i = tail - 22; i >= 0; i--) if (u32(v, i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('format');
  let size = u32(v, e + 12), off = u32(v, e + 16);
  if (off === 0xffffffff || size === 0xffffffff) { // zip64
    let l = -1; for (let i = e - 20; i >= 0; i--) if (u32(v, i) === 0x07064b50) { l = i; break; }
    if (l < 0) throw new Error('format');
    const p = u64(v, l + 8), z = new DataView(await file.slice(p, p + 56).arrayBuffer());
    if (u32(z, 0) !== 0x06064b50) throw new Error('format');
    size = u64(z, 40); off = u64(z, 48);
  }
  const buf = await file.slice(off, off + size).arrayBuffer(), c = new DataView(buf), td = new TextDecoder(); let best = null, o = 0;
  while (o + 46 <= c.byteLength && u32(c, o) === 0x02014b50) {
    const nl = u16(c, o + 28), xl = u16(c, o + 30), cl = u16(c, o + 32), name = td.decode(new Uint8Array(buf, o + 46, nl));
    const f = { name, method: u16(c, o + 10), csize: u32(c, o + 20), size: u32(c, o + 24), at: u32(c, o + 42) };
    for (let x = o + 46 + nl, end = x + xl; x + 4 <= end;) { // champ zip64
      const id = u16(c, x), ln = u16(c, x + 2); let q = x + 4;
      if (id === 1) { if (f.size === 0xffffffff) { f.size = u64(c, q); q += 8; } if (f.csize === 0xffffffff) { f.csize = u64(c, q); q += 8; } if (f.at === 0xffffffff) f.at = u64(c, q); }
      x += 4 + ln;
    }
    // le nom du fichier suit la langue de l'iPhone (export.xml, exportation.xml…) : on prend le plus gros .xml qui n'est pas le dossier médical (cda)
    if (/\.xml$/i.test(name) && !/cda/i.test(name) && (!best || f.size > best.size)) best = f;
    o += 46 + nl + xl + cl;
  }
  if (!best) throw new Error('noxml');
  const h = new DataView(await file.slice(best.at, best.at + 30).arrayBuffer());
  const start = best.at + 30 + u16(h, 26) + u16(h, 28);
  return { ...best, blob: file.slice(start, start + best.csize) };
}

// ---------- Lecture du XML en flux (les exports font souvent plusieurs centaines de Mo) ----------
const TYPES = { HKQuantityTypeIdentifierStepCount: 'steps', HKQuantityTypeIdentifierActiveEnergyBurned: 'kcal', HKQuantityTypeIdentifierBasalEnergyBurned: 'basal', HKQuantityTypeIdentifierRestingHeartRate: 'hr', HKQuantityTypeIdentifierHeartRateVariabilitySDNN: 'hrv', HKQuantityTypeIdentifierBodyMass: 'w', HKQuantityTypeIdentifierHeight: 'h', HKQuantityTypeIdentifierBodyFatPercentage: 'fat', HKCategoryTypeIdentifierSleepAnalysis: 'sleep' };
const REC = new RegExp(`<Record type="(${Object.keys(TYPES).join('|')})"((?:[^">]|"[^"]*")*)>`, 'g');
const attr = (s, k) => { const i = s.indexOf(` ${k}="`); if (i < 0) return ''; const a = i + k.length + 3; return s.slice(a, s.indexOf('"', a)); };
// « 2026-12-30 08:10:11 +0100 » : on garde l'heure telle qu'écrite (celle du téléphone), sans la convertir
const loc = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16), +s.slice(17, 19));
const dayOf = ms => new Date(ms).toISOString().slice(0, 10);

export function collector(days = 60, now = Date.now()) {
  const from = key(new Date(now - days * DAY)), yearAgo = key(new Date(now - 366 * DAY)), sum = { steps: {}, kcal: {}, basal: {} }, pt = { hr: {}, hrv: {} }, sleep = {}, W = {}, last = {}; let n = 0;
  return {
    add(type, a) {
      const k = TYPES[type], st = attr(a, 'startDate'); if (!k || st.length < 19) return;
      const d0 = st.slice(0, 10), v = parseFloat(attr(a, 'value')), un = attr(a, 'unit');
      if (k === 'w') { if (d0 < yearAgo || !(v > 0)) return; const kg = /lb/i.test(un) ? v * 0.45359237 : un === 'g' ? v / 1000 : un === 'st' ? v * 6.35029 : v; if (!W[d0] || st < W[d0].s) W[d0] = { s: st, ts: loc(st), kg: r1(kg) }; n++; return; } // la 1re pesée du jour (le matin)
      if (k === 'h' || k === 'fat') { if (!(v > 0) || (last[k] && last[k].s > st)) return; last[k] = { s: st, v: k === 'fat' ? r1(v <= 1 ? v * 100 : v) : Math.round(un === 'm' ? v * 100 : un === 'ft' ? v * 30.48 : un === 'in' ? v * 2.54 : v) }; n++; return; }
      if (d0 < from) return;
      const t0 = loc(st), t1 = Math.max(t0, loc(attr(a, 'endDate') || st));
      if (k === 'sleep') {
        if (!/Asleep/.test(attr(a, 'value')) || t1 - t0 > 20 * 36e5) return;
        const h = new Date(t0).getUTCHours(), d = dayOf(h >= 18 ? t0 + 8 * 36e5 : t0); // la nuit compte pour le jour du réveil
        (sleep[d] ||= []).push([t0, t1]); n++; return;
      }
      if (!(v >= 0)) return; n++;
      if (k === 'hr' || k === 'hrv') { (pt[k][d0] ||= []).push(v); return; }
      const val = k !== 'steps' && /kJ/i.test(un) ? v / 4.184 : v, src = attr(a, 'sourceName');
      // réparti par tranches de 15 min et par appareil : l'iPhone et la montre comptent les mêmes pas, on ne les additionne pas
      const dur = t1 - t0, put = (ms, q) => { const d = dayOf(ms), m = Math.floor((ms % DAY) / MIN / SLOT), o = (sum[k][d] ||= {}); (o[src] ||= new Float64Array(96))[m] += q; };
      if (dur <= SLOT * MIN || dur > DAY) put(t0, val);
      else for (let t = t0; t < t1;) { const e = Math.min(t1, (Math.floor(t / (SLOT * MIN)) + 1) * SLOT * MIN); put(t, val * (e - t) / dur); t = e; }
    },
    done() {
      const out = {}, set = (d, k, v) => { if (v > 0 && d >= from) (out[d] ||= {})[k] = v; };
      for (const k of ['steps', 'kcal', 'basal']) for (const [d, o] of Object.entries(sum[k])) { const s = Object.values(o); let tot = 0; for (let i = 0; i < 96; i++) tot += Math.max(...s.map(x => x[i])); set(d, k, Math.round(tot)); }
      for (const k of ['hr', 'hrv']) for (const [d, l] of Object.entries(pt[k])) set(d, k, Math.round(mean(l)));
      for (const [d, l] of Object.entries(sleep)) { l.sort((a, b) => a[0] - b[0]); let tot = 0, end = 0; for (const [a, b] of l) { if (b > end) { tot += b - Math.max(a, end); end = b; } } set(d, 'sleep', Math.round(tot / MIN)); }
      return { days: out, weights: Object.values(W).sort((a, b) => a.ts - b.ts).map(x => ({ day: x.s.slice(0, 10), kg: x.kg })), h: last.h?.v || null, fat: last.fat?.v || null, n };
    },
  };
}

export async function read(file, { onProgress = () => {}, days = 60, now = Date.now() } = {}) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer()), zip = head[0] === 0x50 && head[1] === 0x4b;
  let stream, total;
  if (zip) {
    const e = await zipEntry(file); total = e.size || e.csize * 12; stream = e.blob.stream();
    if (e.method === 8) { if (typeof DecompressionStream === 'undefined') throw new Error('old'); stream = stream.pipeThrough(new DecompressionStream('deflate-raw')); } else if (e.method) throw new Error('format');
  } else { total = file.size; stream = file.stream(); }
  const col = collector(days, now), rd = stream.getReader(), td = new TextDecoder(); let buf = '', got = 0, seen = false;
  const scan = end => {
    let m, at = 0; REC.lastIndex = 0;
    while ((m = REC.exec(buf))) { col.add(m[1], m[2]); at = REC.lastIndex; }
    if (end) return;
    const k = buf.lastIndexOf('<'); buf = buf.slice(Math.max(at, k < 0 ? buf.length : k)); // garde la balise coupée en deux
  };
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    got += value.byteLength; buf += td.decode(value, { stream: true });
    if (!seen && buf.length > 200) { seen = true; if (!/<\?xml|<HealthData/.test(buf.slice(0, 4000))) { rd.cancel(); throw new Error('format'); } }
    if (buf.length > 1e6) { scan(); onProgress(Math.min(1, got / total)); await new Promise(r => setTimeout(r)); }
  }
  buf += td.decode(); scan(true); onProgress(1);
  const out = col.done(); if (!out.n) throw new Error('empty');
  return out;
}

// ---------- Moyennes ----------
// n derniers jours complets (aujourd'hui, pas fini, ne compte pas) qui ont la donnée
export function avg(days, k, n = 28, today = key(new Date())) {
  const from = key(new Date(new Date(today + 'T12:00').getTime() - n * DAY)), l = Object.entries(days || {}).filter(([d, x]) => d >= from && (d < today || k === 'sleep' || k === 'hr' || k === 'hrv') && d <= today && x[k] > 0).map(([, x]) => x[k]);
  return { v: mean(l), n: l.length };
}

// ---------- Niveau d'activité ----------
export const ACTS = [1.2, 1.375, 1.55, 1.725, 1.9];
export const stepLevel = s => s < 5000 ? 0 : s < 7500 ? 1 : s < 10000 ? 2 : s < 12500 ? 3 : 4;
export const sessLevel = n => n < 0.5 ? 0 : n < 3 ? 1 : n < 5.5 ? 2 : 3;
// Les mêmes repères que le calculateur : pas par jour et séances par semaine ; entre deux niveaux, le plus bas (surestimer est l'erreur la plus courante)
export function actFrom(steps, sess) {
  if (!(steps > 0)) return sess == null ? null : ACTS[sessLevel(sess)];
  return ACTS[sess == null ? stepLevel(steps) : Math.floor((stepLevel(steps) + sessLevel(sess)) / 2)];
}
// Avec la dépense mesurée (active + repos) : le niveau le plus proche, à un cran au plus de celui des pas (une montre se trompe souvent de 15 à 20 %)
export function actFromEnergy(tot, bmr, base) {
  if (!(tot > bmr * 1.05) || !(bmr > 0)) return base;
  const i = ACTS.indexOf(base), e = ACTS.reduce((b, a, j) => Math.abs(a * bmr - tot) < Math.abs(ACTS[b] * bmr - tot) ? j : b, 0);
  return i < 0 ? ACTS[e] : ACTS[Math.max(i - 1, Math.min(i + 1, e))];
}

// ---------- Comparaison avec ce que la personne a déclaré ----------
// pr : profil ; d : jours de Santé ; real : { w : moyenne des pesées récentes, wn, sess : séances par semaine vraiment faites } ; ign : écarts déjà refusés
// Renvoie [{ k, mine, real, fix: {champ: valeur}, n }]
export function compare({ pr, days = {}, h = null, fat = null, real = {}, sess = null, ign = {}, today, bmr = null }) {
  if (!pr) return [];
  const out = [], put = (k, mine, v, fix, x = {}) => { if (ign[k] == null || Math.abs(ign[k] - v) > ({ act: 0.01, w: 1, h: 1, sess: 1, fat: 2 })[k]) out.push({ k, mine, real: v, fix, ...x }); };
  if (real.w > 0 && pr.weight > 0 && Math.abs(real.w - pr.weight) >= Math.max(1, pr.weight * 0.015)) put('w', +pr.weight, r1(real.w), { weight: r1(real.w) }, { n: real.wn });
  if (h > 0 && pr.height > 0 && Math.abs(h - pr.height) >= 2) put('h', +pr.height, h, { height: h });
  if (fat > 0 && pr.bf > 0 && Math.abs(fat - pr.bf) >= 3) put('fat', +pr.bf, fat, { bf: fat });
  const s = avg(days, 'steps', 28, today), ac = avg(days, 'kcal', 28, today), ba = avg(days, 'basal', 28, today), doneS = real.sess ?? sess;
  if (s.n >= 5) {
    let a = actFrom(s.v, doneS); const tot = ac.n >= 5 && ba.n >= 5 ? ac.v + ba.v : null;
    if (tot && bmr) a = actFromEnergy(tot, bmr, a);
    if (doneS >= 1) a = Math.max(a, ACTS[1]); // « sédentaire » veut dire aucune séance
    const st = Math.round(s.v / 100) * 100;
    if (a !== pr.activity) put('act', pr.activity, a, { activity: a, steps: st }, { steps: st, was: pr.steps || null, tot: tot && Math.round(tot), n: s.n });
    else if (pr.steps > 0 && stepLevel(pr.steps) !== stepLevel(st) && Math.abs(pr.steps - st) >= 1500) put('act', pr.activity, a, { steps: st }, { steps: st, was: pr.steps, same: true, n: s.n });
  }
  if (sess != null && real.sess != null && Math.abs(real.sess - sess) >= 1.5) put('sess', sess, r1(real.sess), { sess: Math.max(1, Math.min(7, Math.round(real.sess))) });
  return out;
}

// ---------- Signaux d'une séance ----------
// Chaque signal : { k, v, sub, st: 'ok' | 'mid' | 'low' }. Sommeil : ≤ 6 h = perte de sommeil (Craven 2022, méta-analyse : force −2,9 % en moyenne).
export const sleepState = min => min == null ? null : min <= 360 ? 'low' : min < 420 ? 'mid' : 'ok';
// FC de repos ou variabilité comparée à SA moyenne (jamais à celle des autres)
export function vsMe(days, k, today, n = 28) {
  const cur = days?.[today]?.[k] || days?.[key(new Date(new Date(today + 'T12:00').getTime() - DAY))]?.[k]; if (!cur) return null;
  const from = key(new Date(new Date(today + 'T12:00').getTime() - n * DAY)), l = Object.entries(days).filter(([d, x]) => d >= from && d < today && x[k] > 0).map(([, x]) => x[k]);
  if (l.length < 7) return { v: cur, diff: null, st: null, n: l.length };
  const m = mean(l), sd = Math.sqrt(mean(l.map(x => (x - m) ** 2))) || 1, z = (cur - m) / Math.max(sd, k === 'hr' ? 1.5 : 3) * (k === 'hr' ? -1 : 1);
  return { v: cur, diff: Math.round(cur - m), st: z < -1.5 ? 'low' : z < -1 ? 'mid' : 'ok', n: l.length };
}
