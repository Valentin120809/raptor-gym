// Logique pure de Raptor Gym (aucun accès au DOM) : testée dans tests/engine.test.mjs

// 1RM estimé (Epley), seulement pour 1 à 12 reps
export function epley(w, r) {
  w = +w; r = +r;
  if (!(w > 0) || !(r >= 1) || r > 12) return null;
  return w * (1 + r / 30);
}

export const roundTo = (x, step = 0.5) => Math.round(x / step) * step;

const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;

// Séries de travail validées (hors échauffement)
export function workSets(ex) {
  return (ex.sets || []).filter(s => s.done && s.type !== 'w' && num(s.r) > 0);
}

// Séances terminées contenant l'exercice, de la plus récente à la plus ancienne
export function sessionsFor(workouts, exId) {
  const out = [];
  const sorted = [...workouts].sort((a, b) => b.start - a.start);
  for (const w of sorted) {
    for (const e of w.exercises) {
      if (e.exId !== exId) continue;
      const sets = workSets(e);
      if (sets.length) out.push({ id: w.id, date: w.start, sets });
      break;
    }
  }
  return out;
}

function avgRpe(sets) {
  const v = sets.map(s => num(s.rpe)).filter(x => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

// Double progression. Renvoie null s'il n'y a pas d'historique.
// kind : 'load' (+charge), 'reps' (+1 rep), 'hold' (maintenir, ou -5 %)
export function suggest(sessions, { min = 8, max = 12, inc = 2.5, assist = false } = {}) {
  const dl = w => roundTo(Math.max(0, w * (assist ? 1.05 : 0.95)), 0.5);
  if (!sessions || !sessions.length) return null;
  const last = sessions[0].sets;
  const weight = Math.max(0, ...last.map(s => num(s.w) || 0));
  const reps = last.map(s => num(s.r));
  const rpe = avgRpe(last);
  const prevRpe = sessions[1] ? avgRpe(sessions[1].sets) : null;

  const tooHardTwice = rpe != null && prevRpe != null && rpe >= 9.5 && prevRpe >= 9.5;
  if (reps.some(r => r < min) || tooHardTwice) {
    return { kind: 'hold', weight, reps, deload: dl(weight) };
  }
  if (reps.every(r => r >= max) && (rpe == null || rpe <= 8.5)) {
    return { kind: 'load', weight: assist ? Math.max(0, weight - inc) : weight + inc, reps: reps.map(() => min) };
  }
  if (rpe == null || rpe <= 9) {
    return { kind: 'reps', weight, reps: reps.map(r => (r < max ? r + 1 : r)) };
  }
  return { kind: 'hold', weight, reps, deload: dl(weight) };
}

// Transforme une suggestion en valeurs pour n séries
export function planSets(sug, n, useDeload = false) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = sug.reps[Math.min(i, sug.reps.length - 1)];
    out.push({ w: useDeload ? sug.deload : sug.weight, r });
  }
  return out;
}

// Records d'un exercice à partir de ses séances
export function records(sessions) {
  let e1rm = 0, maxW = 0, bestVol = 0, bestSet = null;
  for (const s of sessions) for (const set of s.sets) {
    const w = num(set.w) || 0, r = num(set.r) || 0;
    const e = epley(w, r);
    if (e && e > e1rm) e1rm = e;
    if (w > maxW) maxW = w;
    if (w * r > bestVol) { bestVol = w * r; bestSet = { w, r }; }
  }
  return { e1rm, maxW, bestVol, bestSet };
}

export function bestE1rm(sets) {
  let b = 0;
  for (const s of sets) { const e = epley(s.w, s.r); if (e && e > b) b = e; }
  return b;
}

export function volume(workout) {
  let v = 0;
  for (const e of workout.exercises) for (const s of workSets(e)) v += (num(s.w) || 0) * (num(s.r) || 0);
  return v;
}

// Mifflin-St Jeor × activité, puis objectif et macros
// Protéines automatiques : 1,8 g/kg, 2 g/kg en perte de poids pour mieux garder le muscle
export const autoProt = goalPct => (goalPct < 0 ? 2 : 1.8);
// protPerKg peut valoir 'auto' ; fatMode 'auto' = 25 % des calories, sans descendre sous 0,7 g/kg
export function macros({ sex, age, height, weight, activity, goalPct, protPerKg, fatPerKg, fatMode, fatPct }) {
  const bmr = 10 * weight + 6.25 * height - 5 * age + (sex === 'f' ? -161 : 5);
  const tdee = bmr * activity;
  const kcal = Math.round(tdee * (1 + goalPct / 100));
  const p = Math.round((protPerKg === 'auto' ? autoProt(goalPct) : protPerKg) * weight);
  const f = fatMode === 'auto' ? Math.max(Math.round(kcal * 0.25 / 9), Math.round(0.7 * weight))
    : fatMode === 'pct' ? Math.round(kcal * fatPct / 100 / 9) : Math.round(fatPerKg * weight);
  const c = Math.max(0, Math.round((kcal - 4 * p - 9 * f) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, p, f, c };
}

// Lundi 00:00 de la semaine d'une date
export function weekStart(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

// Nombre de semaines d'affilée avec au moins une séance
export function weekStreak(workouts, now = Date.now()) {
  const weeks = new Set(workouts.map(w => weekStart(w.start)));
  let cur = weekStart(now);
  if (!weeks.has(cur)) cur = shiftWeek(cur, -1);
  let n = 0;
  while (weeks.has(cur)) { n++; cur = shiftWeek(cur, -1); }
  return n;
}

function shiftWeek(ts, k) {
  const d = new Date(ts);
  d.setDate(d.getDate() + 7 * k);
  return weekStart(d.getTime());
}
export { shiftWeek };

// ---- Saisie rapide d'un repas en texte (analyse locale, sans IA) ----
export const normTxt = s => String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const STOP = new Set(['cuit', 'cuite', 'cuits', 'cuites', 'entier', 'moyenne', 'naturel', 'cooked', 'average', 'cotto', 'cotta', 'cotti', 'intero', 'media']);

export function parseMeal(text, foods, lang = 'fr') {
  const out = [];
  const kws = foods.map(f => [...new Set([f.name.fr, f.name[lang] || '', ...(f.k || [])].flatMap(n => normTxt(n).split(/[^a-z0-9]+/)))]
    .filter(w => w.length >= 3 && /[a-z]/.test(w) && !STOP.has(w)));
  for (const raw of String(text).split(/[,;\n+]|\s(?:et|and|e)\s/i)) {
    const s = normTxt(raw).trim();
    if (!s) continue;
    let best = null;
    foods.forEach((f, i) => {
      const kw = kws[i];
      const sc = kw.filter(w => s.includes(w)).length;
      if (!sc) return;
      const c = { i, sc, def: f.def ? 1 : 0, ratio: sc / kw.length, len: f.name.fr.length };
      const better = !best || c.sc > best.sc || (c.sc === best.sc && (c.def > best.def || (c.def === best.def && (c.ratio > best.ratio || (c.ratio === best.ratio && c.len < best.len)))));
      if (better) best = c;
    });
    if (!best) { out.push({ miss: raw.trim() }); continue; }
    const f = foods[best.i];
    const m = s.match(/(\d+(?:[.,]\d+)?)\s*(kg|grammes?|grams?|grammi|gr|g)?(?![a-z])/);
    const q = m ? parseFloat(m[1].replace(',', '.')) : null, unit = m && m[2];
    let g;
    if (q == null) g = f.u || 100;
    else if (unit && unit.startsWith('k')) g = q * 1000;
    else if (unit) g = q;
    else if (f.u && q <= 12) g = q * f.u;
    else g = q;
    out.push({ i: best.i, g: Math.round(g) });
  }
  return out;
}

// Séries de travail par muscle depuis une date (muscle principal = 1, secondaire = 0,5)
export function muscleSets(workouts, exById, since) {
  const c = {};
  for (const w of workouts) {
    if (w.start < since) continue;
    for (const e of w.exercises) {
      const ex = exById(e.exId), n = workSets(e).length;
      if (!n) continue;
      ex.primaryMuscles.forEach(m => { c[m] = (c[m] || 0) + n; });
      ex.secondaryMuscles.forEach(m => { c[m] = (c[m] || 0) + n / 2; });
    }
  }
  return c;
}

// Disques à mettre de chaque côté de la barre (méthode gloutonne)
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export function platesFor(target, bar = 20, plates = PLATES) {
  let side = (target - bar) / 2;
  if (!(side >= 0)) return { side: [], total: bar, exact: target === bar };
  const out = [];
  for (const p of plates) while (side >= p - 1e-9) { out.push(p); side -= p; }
  const total = bar + 2 * out.reduce((a, b) => a + b, 0);
  return { side: out, total: Math.round(total * 100) / 100, exact: Math.abs(total - target) < 1e-6 };
}

// Charge estimée pour un nombre de reps à partir d'un 1RM (Epley inversée)
export const loadForReps = (e1rm, reps) => e1rm / (1 + reps / 30);

// ---- Série de jours d'affilée avec au moins une séance ----
const dayNum = ts => { const d = new Date(ts); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); };
export function dayStreak(workouts, now = Date.now()) {
  const days = new Set(workouts.map(w => dayNum(w.start)));
  let d = dayNum(now);
  if (!days.has(d)) d--;
  let n = 0;
  while (days.has(d)) { n++; d--; }
  return n;
}
export function bestDayStreak(workouts) {
  const days = [...new Set(workouts.map(w => dayNum(w.start)))].sort((a, b) => a - b);
  let best = 0, cur = 0;
  days.forEach((d, i) => { cur = i && d === days[i - 1] + 1 ? cur + 1 : 1; best = Math.max(best, cur); });
  return best;
}

// ---- Séries d'échauffement proposées avant la première série de travail ----
// Barre : barre à vide puis paliers en % de la charge de travail ; arrondi selon le matériel.
const BAR = { barbell: 20, ezbar: 10, smith: 0 };
const STEP = { barbell: 2.5, ezbar: 2.5, smith: 2.5, dumbbell: 2, kettlebell: 4, machine: 5, cable: 2.5 };
export function warmupSets(work, equipment) {
  work = +work;
  if (!(work > 0) || equipment === 'bodyweight') return [];
  const bar = BAR[equipment] ?? 0, step = STEP[equipment] ?? 2.5;
  const plan = work >= 100 ? [[0.4, 8], [0.6, 5], [0.75, 3], [0.9, 1]]
    : work >= 60 ? [[0.5, 8], [0.7, 5], [0.85, 2]]
      : [[0.5, 10], [0.75, 5]];
  const out = [];
  if (bar && work >= bar + 20) out.push({ w: bar, r: 10 });
  for (const [pct, r] of plan) {
    const w = Math.max(bar, Math.round(work * pct / step) * step);
    const last = out.length ? out[out.length - 1].w : 0;
    if (w >= work || w <= last || w <= 0) continue;
    out.push({ w, r });
  }
  return out;
}

// Âge en années révolues à partir d'une date de naissance « AAAA-MM-JJ » (null si invalide)
export function ageFromBirth(birth, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth || '');
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]], n = new Date(now);
  let age = n.getFullYear() - y;
  if (n.getMonth() + 1 < mo || (n.getMonth() + 1 === mo && n.getDate() < d)) age--;
  return age >= 0 && age < 120 ? age : null;
}
