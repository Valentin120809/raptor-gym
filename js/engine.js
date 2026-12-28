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

// Séries comptées (v1.17) : validées hors échauffement, même sans reps ni poids notés (séries par muscle, bilans)
export function countSets(ex) {
  return (ex.sets || []).filter(s => s.done && s.type !== 'w').length;
}

// Séances terminées contenant l'exercice, de la plus récente à la plus ancienne
export function sessionsFor(workouts, exId) {
  const out = [];
  const sorted = [...workouts].sort((a, b) => b.start - a.start);
  for (const w of sorted) {
    for (const e of w.exercises) {
      if (e.exId !== exId) continue;
      const sets = workSets(e);
      if (sets.length) out.push({ id: w.id, date: w.start, sets, notes: e.notes || '' });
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
export function suggest(sessions, { min = 8, max = 12, inc = 2.5, assist = false, count = 0 } = {}) {
  const dl = w => roundTo(Math.max(0, w * (assist ? 1.05 : 0.95)), 0.5);
  if (!sessions || !sessions.length) return null;
  const last = sessions[0].sets;
  const weight = Math.max(0, ...last.map(s => num(s.w) || 0));
  const reps = last.map(s => num(s.r));
  const ws = last.map(s => num(s.w) || 0); // charge de chaque série (v1.77 : dégressif gardé par planSets)
  const rpe = avgRpe(last);
  const prevRpe = sessions[1] ? avgRpe(sessions[1].sets) : null;

  const tooHardTwice = rpe != null && prevRpe != null && rpe >= 9.5 && prevRpe >= 9.5;
  if (reps.some(r => r < min) || tooHardTwice) {
    return { kind: 'hold', weight, reps, ws, deload: dl(weight) };
  }
  if (reps.every(r => r >= max) && (rpe == null || rpe <= 8.5)) {
    return { kind: 'load', weight: assist ? Math.max(0, weight - inc) : weight + inc, reps: reps.map(() => min), ws };
  }
  if (rpe == null || rpe <= 9) {
    // v1.75 : +1 rep sur UNE seule série (la plus faible sous le haut de la fourchette, la dernière à égalité)
    const n = count || reps.length;
    const out = Array.from({ length: n }, (_, i) => reps[Math.min(i, reps.length - 1)]);
    let set = -1;
    out.forEach((r, i) => { if (r < max && (set < 0 || r <= out[set])) set = i; });
    if (set >= 0) out[set]++;
    return { kind: 'reps', weight, reps: out, set, ws };
  }
  return { kind: 'hold', weight, reps, ws, deload: dl(weight) };
}

// v1.25 : stagnation. Les n dernières séances d'un exercice (les plus récentes en premier) ne battent pas
// la meilleure performance d'avant (1RM estimé, ou reps max au poids du corps) → stagne. Seulement si l'exercice
// a été fait récemment (21 jours) et s'il y a au moins n + 1 séances.
export function stall(sessions, { n = 3, now = Date.now(), recent = 21 * 864e5 } = {}) {
  if (!sessions || sessions.length < n + 1 || now - sessions[0].date > recent) return null;
  const score = s => { const e = bestE1rm(s.sets); return e > 0 ? e : Math.max(0, ...s.sets.map(x => num(x.r) || 0)); };
  const last = sessions.slice(0, n).map(score), before = Math.max(...sessions.slice(n, n + 8).map(score));
  if (!(before > 0) || Math.max(...last) > before + 0.01) return null;
  return { best: before, since: sessions[n - 1].date };
}
// Semaine légère : −10 % de charge (arrondi), mêmes reps que la dernière fois, une série de moins
export function lightWeek(sessions, { inc = 2.5, assist = false } = {}) {
  if (!sessions || !sessions.length) return null;
  const last = sessions[0].sets, w = Math.max(0, ...last.map(s => num(s.w) || 0));
  const step = Math.min(inc, 2.5) || 2.5;
  return { kind: 'light', weight: roundTo(assist ? w * 1.1 : w * 0.9, step), reps: last.map(s => num(s.r) || 0), ws: last.map(s => num(s.w) || 0), drop: last.length > 2 ? 1 : 0 };
}

// Transforme une suggestion en valeurs pour n séries
// v1.77 : séries à charges différentes (80 / 75 / 70 kg) : chaque série garde son écart avec la plus lourde
export function planSets(sug, n, useDeload = false) {
  const out = [], top = useDeload ? sug.deload : sug.weight, ws = sug.ws || [], max = Math.max(0, ...ws);
  const wOf = i => {
    const w = ws[Math.min(i, ws.length - 1)];
    if (!(w > 0) || w === max) return top;
    return sug.kind === 'light' || useDeload ? roundTo(w * top / max, 0.5) : Math.max(0, roundTo(w + top - max, 0.25));
  };
  for (let i = 0; i < n; i++) {
    const r = sug.reps[Math.min(i, sug.reps.length - 1)];
    out.push({ w: wOf(i), r });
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
// v1.18 : objectif (goal 'lose' | 'keep' | 'gain') et rythme (rate, % du poids par semaine) à la place d'un % des calories.
// 1 kg ≈ 7 700 kcal (repère courant). Perte : jamais plus de 25 % des dépenses ni sous le métabolisme de base.
export function planDelta({ goal, rate, weight, tdee, bmr }) {
  if ((goal !== 'lose' && goal !== 'gain') || !(rate > 0)) return { delta: 0, capped: false, rate: 0 };
  const raw = (rate / 100) * weight * 7700 / 7;
  if (goal === 'gain') return { delta: Math.round(raw), capped: false, rate };
  const max = Math.max(0, Math.min(tdee * 0.25, tdee - bmr)), d = Math.min(raw, max);
  return { delta: -Math.round(d), capped: d < raw - 1, rate: raw ? rate * d / raw : 0 };
}
// Semaines pour perdre / prendre kg au rythme donné (% du poids par semaine)
export function weeksFor(kg, rate, weight) {
  if (!(kg > 0) || !(rate > 0) || !(weight > 0)) return null;
  return Math.max(1, Math.ceil(kg / (weight * rate / 100)));
}
export function macros({ sex, age, height, weight, activity, goalPct = 0, goal, rate, protPerKg, fatPerKg, fatMode, fatPct }) {
  const bmr = 10 * weight + 6.25 * height - 5 * age + (sex === 'f' ? -161 : 5);
  const tdee = bmr * activity;
  const plan = goal ? planDelta({ goal, rate, weight, tdee, bmr }) : null;
  const kcal = Math.round(plan ? tdee + plan.delta : tdee * (1 + goalPct / 100));
  const sign = plan ? plan.delta : goalPct;
  const p = Math.round((protPerKg === 'auto' ? autoProt(sign) : protPerKg) * weight);
  const f = fatMode === 'auto' ? Math.max(Math.round(kcal * 0.25 / 9), Math.round(0.7 * weight))
    : fatMode === 'pct' ? Math.round(kcal * fatPct / 100 / 9) : Math.round(fatPerKg * weight);
  const c = Math.max(0, Math.round((kcal - 4 * p - 9 * f) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, p, f, c, fib: fiberTarget(kcal), plan };
}
// Fibres : 14 g pour 1 000 kcal (repère des Dietary Guidelines for Americans), soit environ 30 g par jour pour 2 100 kcal
export function fiberTarget(kcal) {
  return Math.round(14 * kcal / 1000);
}

// ---- v1.96 : journée importée de l'app Santé (raccourci iPhone → presse-papiers) ----
// Texte attendu : « date=2026-12-28 », « pas=… » et « kcal=… » (une valeur, ou une par ligne : on les additionne)
export function parseHealth(text, lang = 'fr') {
  const out = {}; let key = null, date = null;
  for (const line of String(text || '').slice(0, 2e5).split(/\r\n|\r|\n/)) {
    const m = /^\s*(date|pas|steps|passi|kcal)\s*[=:](.*)$/i.exec(line);
    let v = line;
    if (m) { const k = m[1].toLowerCase(); key = k === 'date' || k === 'kcal' ? k : 'steps'; v = m[2]; }
    if (key === 'date') {
      const d = /(\d{4})-(\d{2})-(\d{2})/.exec(v), e = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(v);
      if (d) date = `${d[1]}-${d[2]}-${d[3]}`; else if (e) date = `${e[3]}-${e[2].padStart(2, '0')}-${e[1].padStart(2, '0')}`; else if (m && v.trim()) date = '?';
      continue;
    }
    if (!key) continue;
    const kj = key === 'kcal' && /kj/i.test(v);
    let s = v.replace(/[\s\u00a0\u202f]/g, '').replace(/[a-zàéè]+\.?$/i, '');
    if (!/^\d[\d.,]*$/.test(s)) continue;
    if (key === 'steps' && /^\d{1,3}([.,]\d{3})+$/.test(s) || lang === 'en' && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(lang === 'en' ? /,/g : /[.,]/g, '');
    else if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else s = s.replace(',', '.');
    const n = parseFloat(s);
    if (isFinite(n)) out[key] = (out[key] || 0) + (kj ? n / 4.184 : n);
  }
  const steps = Math.round(out.steps || 0), kcal = Math.round(out.kcal || 0);
  if ((!steps && !kcal) || steps > 150000 || kcal > 10000 || date === '?') return null;
  return { date, ...(steps ? { steps } : {}), ...(kcal ? { kcal } : {}) };
}
// Ajustement des calories du jour. L'activité habituelle est déjà dans l'objectif (niveau d'activité) :
// on ne compte que l'écart avec l'habitude, pour ne rien compter deux fois.
export const HEALTH_SHARE = 0.72; // compensation : ~72 % des kcal d'activité en plus sont vraiment dépensées en plus (Careau 2021, 1 754 adultes)
export const HEALTH_MIN = 7, HEALTH_UP = 500, HEALTH_DOWN = 300, HEALTH_HOUR = 20;
const LEVEL_STEPS = { 1.2: 4000, 1.375: 6250, 1.55: 8750, 1.725: 11250, 1.9: 13000 }; // milieux des fourchettes affichées dans le calcul
const STEP_KCAL = 0.0004; // kcal nettes par pas et par kg (marche : ~0,5 kcal/kg/km, ~1 300 pas par km)
// Journée complète : importée le soir même (à partir de 20 h) ou un autre jour
export function healthDone(day, at) {
  const d = new Date(at), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return k > day || d.getHours() >= HEALTH_HOUR;
}
export function activityAdjust(all, day, { activity, bmr, weight }) {
  const e = all?.[day]; if (!e || !(bmr > 0)) return null;
  const src = e.kcal ? 'kcal' : 'steps', from = new Date(day + 'T12:00').getTime() - 28.5 * 864e5;
  const prev = Object.keys(all).filter(k => k < day && new Date(k + 'T12:00').getTime() >= from && all[k][src] && healthDone(k, all[k].at)).map(k => all[k][src]);
  const avg = prev.length >= HEALTH_MIN;
  // Avant 7 journées : habitude déduite du niveau choisi (dépense = métabolisme + 10 % de digestion + activité)
  const ref = avg ? prev.reduce((a, b) => a + b, 0) / prev.length
    : src === 'kcal' ? bmr * Math.max(0, 0.9 * activity - 1) : LEVEL_STEPS[activity] || 8750;
  const diff = (e[src] - ref) * (src === 'kcal' ? 1 : STEP_KCAL * weight);
  const partial = !healthDone(day, e.at);
  let delta = Math.max(-HEALTH_DOWN, Math.min(HEALTH_UP, diff * HEALTH_SHARE));
  if (partial) delta = Math.max(0, delta); // journée pas finie : on n'enlève rien
  return { delta: Math.round(delta / 10) * 10 || 0, ref: Math.round(ref), src, avg, n: prev.length, partial };
}
// Les calories en plus ou en moins vont dans les glucides (carburant de l'effort) ; jamais sous le métabolisme de base
export function adjustTargets(base, delta, bmr) {
  const kcal = Math.max(Math.min(base.kcal, bmr), base.kcal + delta), d = kcal - base.kcal;
  const c = Math.max(0, Math.round(base.c + d / 4));
  return { ...base, kcal, c, fib: fiberTarget(kcal), adj: d };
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
const STOP = new Set(['de', 'du', 'la', 'le', 'au', 'en', 'et', 'ou', 'cuit', 'cuite', 'cuits', 'cuites', 'entier', 'moyenne', 'naturel', 'cooked', 'average', 'cotto', 'cotta', 'cotti', 'intero', 'media',
  // v1.54 : petits mots des noms de la table Ciqual (« Riz thaï, cuit, sans sel ajouté ») qui ne désignent pas l'aliment
  'avec', 'sans', 'aux', 'des', 'les', 'pour', 'non', 'sale', 'salee', 'ajoute', 'nature', 'preemballe', 'preemballee', 'type', 'moyen',
  'raw', 'with', 'without', 'added', 'and', 'for', 'prepacked', 'plain', 'ajoutee', 'appertise', 'appertisee', 'surgele', 'surgelee', 'egoutte', 'egouttee', 'frozen', 'canned', 'drained']);

// v1.64.1 : « 4 tartines » = 4 tranches de pain (30 g, pain de mie 25 g), avec la garniture si elle est écrite
const TOPPINGS = [[/nutella|pate a tartiner|chocolat/, 'Pâte à tartiner chocolat-noisette', 15], [/confiture|\bjam\b|marmellata/, 'Confiture', 15],
  [/cacahu|peanut|arachidi/, 'Beurre de cacahuète', 15], [/amande|almond|mandorle/, 'Beurre d’amande', 15], [/\bmiel\b|honey|\bmiele\b/, 'Miel', 10],
  [/beurre(?! (de|d) )|\bbutter\b(?<!peanut butter)(?<!almond butter)|\bburro\b(?! di)/, 'Beurre', 10]];
function tartines(s, foods) {
  if (!/(^| )(tartines?|tranches? (de )?pain)( |$)/.test(s) || /craquant/.test(s)) return null;
  const at = n => foods.findIndex(f => f.name.fr === n);
  const bread = /\bmie\b/.test(s) ? 'Pain de mie' : /complet/.test(s) ? 'Pain complet' : /seigle/.test(s) ? 'Pain de seigle' : 'Baguette';
  const i = at(bread);
  if (i < 0) return null;
  const m = s.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|grammes?)?(?![a-z])/), q = m ? parseFloat(m[1].replace(',', '.')) : 1;
  const grams = !!(m && m[2]) || q > 20, per = foods[i].u || 30, n = grams ? Math.max(1, Math.round(q / per)) : q;
  const out = [{ i, g: Math.round(grams ? q : q * per) }];
  for (const [re, name, g] of TOPPINGS) if (re.test(s) && at(name) >= 0) out.push({ i: at(name), g: Math.round(n * g) });
  return out;
}

// v1.64.1 : quantités écrites autrement (« deux », « x4 », « 1/2 ») et mesures de cuisine (cuillère, verre, bol…)
const NUMS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12 };
const spellNums = raw => normTxt(raw).trim().replace(/½/g, ' 0.5 ').replace(/(\d+)\s*\/\s*(\d+)/g, (m, a, b) => (+b ? String(Math.round(a / b * 100) / 100) : m))
  .replace(/\bx\s*(\d+)\b|\b(\d+)\s*x\b/g, (m, a, b) => ` ${a || b} `).trim()
  .replace(/^(?:une? )?demie?[ -](?!ecreme)/, '0.5 ').replace(/^(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze)(?= )/, w => NUMS[w]);
// v1.91 : mesures de cuisine, les mêmes pour la saisie rapide et les listes « unité » de la nutrition.
// Poids d'une cuillère à soupe (g) : USDA FoodData Central (mesures « 1 tbsp », cuillère rase de 15 ml), cuillère à café = un tiers.
// Huile : repère français 10 g (soupe) et 5 g (café), déjà utilisé avant. Aliment hors liste : 15 g et 5 g (ordre de grandeur de l'eau).
const TBSP = [[/mayonnaise/, 14], [/^(beurre)$|^beurre (doux|demi|sale)|margarine/, 14], [/^beurre d|pate a tartiner|puree d.amande/, 16], [/^miel/, 21], [/confiture|marmelade|gelee de/, 20],
  [/sirop/, 20], [/sucre glace/, 7.5], [/^sucre/, 12.5], [/^farine/, 8], [/flocon|muesli|granola/, 5.5], [/cacao en poudre|poudre de cacao|cacao non sucre/, 5.5], [/ketchup/, 17], [/sauce soja/, 16],
  [/chia/, 12], [/sesame/, 9], [/parmesan|fromage rape|emmental rape/, 5]];
export function spoonG(f, kind) {
  const n = normTxt(f?.name?.fr || '').trim();
  if (/^huile/.test(n)) return kind === 'tsp' ? 5 : 10;
  const tb = TBSP.find(([re]) => re.test(n))?.[1];
  if (!tb) return kind === 'tsp' ? 5 : 15;
  return kind === 'tsp' ? Math.round(tb / 3 * 10) / 10 : tb;
}
const bowlG = n => (/cereale|muesli|granola|corn|flocon/.test(n) ? 40 : /riz|pate|semoule|quinoa|boulgour/.test(n) ? 200 : 250);
// v1.95 : les unités dépendent de l'aliment (tranches pour le jambon, rondelles pour le saucisson, pot pour le yaourt…).
// Poids d'une tranche, d'une pièce… : poids moyens courants du commerce (ordre de grandeur, les grammes restent affichés et modifiables).
const COOKED_DISH = /sandwich|pizza|salade|soupe|veloute|gratin|crepe|galette|quiche|tarte|wrap|feuillete|croque|panini|burger|sauce|endive|^pates|^riz|pane\b|croissant|gout|saveur|arome|puree|farci|bouchee|cake sale|quenelle|provencale|^fish/;
// [motif sur le nom (sans accents), unité, grammes pour 1] ; la première règle trouvée l'emporte pour une même unité
const SHAPES = [
  [/saucisson|chorizo|salami|rosette|pepperoni/, 'round', 5],
  [/jambon (cru|sec|serrano|de bayonne|de parme|de savoie|d.auvergne|iberique)|coppa|bresaola|speck|viande des grisons|prosciutto crudo/, 'slice', 15],
  [/^bacon|poitrine (fumee|de porc fumee)|pancetta/, 'slice', 15],
  [/mortadelle/, 'slice', 20],
  [/jambon|blanc de (poulet|dinde|volaille)/, 'slice', 40],
  [/(saumon|truite).*fume/, 'slice', 35],
  [/^roti |gigot|rosbif|roast ?beef/, 'slice', 45],
  [/^(terrine|mousse de (foie|canard)|foie gras|rillettes)\b/, 'slice', 50],
  [/^pain d.epices/, 'slice', 20],
  [/^pain de mie/, 'slice', 25],
  [/^(baguette|pain (complet|de seigle|de campagne|aux cereales|de mie|blanc|au levain|de son|aux noix)|pain$|pain,|brioche)/, 'slice', 30],
  [/^(emmental|comte|gruyere|cheddar|raclette|gouda|edam|mimolette|cantal|maasdam|beaufort|abondance|morbier|saint.nectaire|tomme)\b(?!.*rape)/, 'slice', 25],
  [/^(ananas)(?!.*(jus|boite|sirop|sec|confit))/, 'slice', 80],
  [/^pasteque/, 'slice', 250],
  [/^melon/, 'slice', 150],
  [/^(pizza|quiche|tarte)\b/, 'part', 120],
  [/^(gateau|cake|cheesecake|flan patissier|fondant|clafoutis|far\b)/, 'part', 80],
  [/^(camembert|brie|roquefort|bleu|reblochon|munster|buche de chevre|chevre\b|fromage de chevre|feta)/, 'part', 30],
  [/^chocolat (noir|au lait|blanc)/, 'square', 5],
  [/^(yaourt|yogourt|skyr)(?!.*(boire|glace))/, 'pot', 125],
  [/^petit.suisse/, 'pot', 60],
  [/^compote/, 'pot', 100],
  [/^creme (dessert|caramel|brulee)|^mousse au chocolat|^riz au lait|^flan (aux oeufs|vanille|caramel|nappe)/, 'pot', 100],
  [/^fromage blanc/, 'pot', 100],
  [/^(soda|cola|the glace|limonade|biere|boisson energisante|boisson gazeuse)/, 'can', 330],
  [/^thon (au naturel|a l.huile|.*appertise|.*en boite)/, 'tin', 140],
  [/^(sardines?|maquereaux?)\b.*(huile|tomate|appertise|boite)/, 'tin', 95],
  [/^(whey|caseine|gainer|proteine vegetale|proteine en poudre)/, 'scoop', 30],
  [/^(glace|sorbet|creme glacee)/, 'scoop', 50],
  [/^(steak hache|steak vegetal)/, 'piece', 100],
  [/^(blanc de poulet cuit|poulet, filet|escalope)(?!.*(pane|milanaise))/, 'piece', 120],
  [/^(saumon|cabillaud|colin|merlu|truite|dorade|bar)\b(?!.*(fume|cru|conserve|rillettes))/, 'piece', 125],
  [/^tomate(?!.*(sechee|concentre|coulis|pulpe|jus|sauce|puree|cerise|concassee|pelee))/, 'piece', 120],
  [/^carotte(?!.*(rape|jus|puree|deshydrat))/, 'piece', 80],
  [/^oignon(?!.*(seche|poudre|frit))/, 'piece', 100],
  [/^courgette/, 'piece', 200],
  [/^concombre/, 'piece', 300],
  [/^poivron/, 'piece', 150],
  [/^(fraise)s?\b(?!.*(sirop|sorbet|confiture))/, 'piece', 12],
  [/^olives?\b(?!.*huile)/, 'piece', 4],
  [/^abricot(?!.*(sec|sirop|confiture))/, 'piece', 40],
  [/^mangue(?!.*(sech|sirop))/, 'piece', 300]];
// Aliments qui se prennent à la cuillère (à part les matières grasses, sauces, épices et compléments)
const SPOON = /^(huile|beurre|margarine|miel|confiture|marmelade|gelee|sirop|sucre|farine|fecule|semoule|riz|quinoa|boulgour|pates? a tartiner|puree|flocon|son d|muesli|granola|cereale|cacao|chocolat en poudre|poudre|compote|yaourt|yogourt|skyr|fromage blanc|fromage frais|cottage|ricotta|mascarpone|creme|parmesan|graine|houmous|tahini|lentille|pois\b|haricots (rouges|blancs|noirs)|petits pois|mais\b|sauce|mayonnaise|ketchup|moutarde|vinaigr|vinaigrette|pesto|harissa|tapenade|levure|sel\b|cafe (moulu|soluble|en poudre))|rape|en poudre/;
function spoonable(n, cat) {
  if (/^olive/.test(n)) return false;
  if (/^barre|\(lu\)/.test(n)) return false;
  if (cat === 'fat' || cat === 'misc' || cat === 'sup') return !/(cube|sachet|feuille|gousse)/.test(n);
  if (/barre|biscuit|gateau|sandwich|pizza|salade|^pates? (?!a tartiner)(?!.*cuit)|galette/.test(n)) return false;
  return SPOON.test(n) || /^pates\b.*cuit|beurre de|puree d/.test(n);
}
// Unités proposées pour un aliment : [clé, grammes pour 1]
export function unitsFor(f) {
  const n = normTxt(f?.name?.fr || '').trim(), cat = f?.cat;
  const out = [['g', 1]], add = (k, g) => { if (!out.some(u => u[0] === k)) out.push([k, g]); };
  const piece = f?.u || f?.pc, liquid = cat === 'drink' || /^(lait(?!.*poudre)|boisson|jus|soupe|veloute|eau|smoothie|kefir)\b/.test(n);
  // « Pâté » et « pâte » s'écrivent pareil sans accents
  const sn = /^pâté/i.test(f?.name?.fr || '') ? 'terrine ' + n : n;
  const shapes = SHAPES.filter(([re, k]) => re.test(sn) && !(['slice', 'round', 'piece'].includes(k) && COOKED_DISH.test(sn)));
  if (f?.prod && piece) add('serv', piece);
  // le poids d'une unité déjà connu pour cet aliment (pain de mie 25 g, pot de skyr 150 g…) passe avant la moyenne,
  // sauf pour une part : le poids connu est alors celui de la pizza entière, proposée aussi en « pièce »
  shapes.forEach(([, k, g], i) => add(k, !i && piece && !f.prod && k !== 'part' ? piece : g));
  if (piece && !f.prod && (!shapes.length || shapes[0][1] === 'part')) add('piece', piece);
  if (f?.pack && f.pack !== piece) add('pack', f.pack);
  if (spoonable(n, cat) && !shapes.some(([, k]) => k === 'slice' || k === 'round')) { add('tsp', spoonG(f, 'tsp')); add('tbsp', spoonG(f, 'tbsp')); }
  const cereal = /cereale|muesli|granola|corn flakes|flocon/.test(n) && !/^(pain|barre|biscuit)|\(lu\)/.test(n);
  if ((cat === 'nuts' && !/beurre|puree|tahini|pate|farine|poudre|huile/.test(n)) || cereal || /raisins secs|abricots secs|cranberr|^(tortilla )?chips|bonbon|pop.?corn/.test(n)) add('hand', 30);
  if (liquid) add('glass', 200);
  if (liquid || cereal || /yaourt|fromage blanc|skyr|compote|salade/.test(n) || (/^(riz|pates|semoule|quinoa|boulgour)\b/.test(n) && /cuit/.test(n))) add('bowl', bowlG(n));
  if (liquid) { add('ml', 1); add('cl', 10); }
  return out;
}
export const unitG = (f, un) => un === 'glass' ? 200 : un === 'bowl' ? bowlG(normTxt(f?.name?.fr || '')) : un === 'hand' ? 30 : un === 'tsp' || un === 'tbsp' ? spoonG(f, un) : unitsFor(f).find(u => u[0] === un)?.[1] || 1;
export const qtyG = (f, un, q) => { const g = q * unitG(f, un); return g < 10 ? Math.round(g * 10) / 10 : Math.round(g); };
const MEASURES = [
  [/\b(?:cuillere?s?|cuil\.?|c\.?) ?a\.? ?(?:soupe|s\b\.?)|\bcas\b|\b(?:grandes?|grosses?) cuill?ere?e?s?\b/, 'tbsp'],
  [/\b(?:cuillere?s?|cuil\.?|c\.?) ?a\.? ?(?:cafe|c\b\.?)|\bcac\b|\bpetites? cuill?ere?e?s?\b/, 'tsp'],
  [/\bcuill?ere?e?s?\b/, 'tbsp'],
  [/\bverres?\b/, 'glass'],
  [/\bbols?\b/, 'bowl'],
  [/\bpoignees?\b/, 'hand'],
  [/\brondelles?\b/, 'round'],
  [/\bpots?\b(?! au)/, 'pot'],
  [/\bcanettes?\b/, 'can'],
  [/\bboites?\b/, 'tin'],
  [/\b(?:dosettes?|boules?|scoops?)\b/, 'scoop'],
  [/\bcarres?\b(?=.*chocolat)/, 'square']];

export function parseMeal(text, foods, lang = 'fr') {
  const out = [];
  const words = (list, min = 3) => [...new Set(list.flatMap(n => normTxt(n).split(/[^a-z0-9]+/)))].filter(w => w.length >= min && /[a-z]/.test(w) && !STOP.has(w));
  // Mots du nom et mots-clés à part : un mot-clé trouvé (« patate », « pain ») désigne l'aliment entier
  const names = foods.map(f => words([f.name.fr, f.name[lang] || ''])), alias = foods.map(f => words(f.k || [], 2)); // mots-clés : 2 lettres suffisent (« bn »)
  const kws = foods.map((f, i) => [...new Set([...names[i], ...alias[i]])]);
  // Un mot compte s'il commence un mot du texte (« pommes » contient « pomme », mais « steak » ne contient pas « tea »)
  const has = (s, w) => s.startsWith(w) || s.includes(' ' + w);
  // La virgule d'un nombre (« 1,5 l ») ne sépare pas deux aliments
  for (const raw of String(text).split(/[;\n+]|,(?!\d)|(?<!\d),|\s(?:et|and|e)\s/i)) {
    let s = spellNums(raw).replace(/[^a-z0-9.,]+/g, ' ').trim();
    if (!s) continue;
    const t = tartines(s, foods);
    if (t) { out.push(...t); continue; }
    let isSlice = false;
    const me = MEASURES.find(([re]) => re.test(s)), words0 = s;
    if (me) s = s.replace(me[0], ' ').replace(/ +/g, ' ').trim();
    if (/(^| )(tranches?|slices?|fett[ae])( |$)/.test(s)) s = `${s.replace(/(^| )(tranches?|slices?|fett[ae])(?= |$)/g, ' ').trim()}`, isSlice = true;
    let best = null;
    foods.forEach((f, i) => {
      const kw = kws[i];
      // singulier et pluriel d'un même mot (« tomate », « tomates ») comptent une seule fois
      const once = l => l.filter(w => has(s, w)).filter((w, _, a) => !a.includes(`${w}s`)).length;
      const sc = once(kw);
      if (!sc) return;
      const nm = once(names[i]), al = alias[i].some(w => has(s, w));
      const c = { i, sc, def: f.def ? 1 : 0, base: f.cq ? 0 : 1, ratio: al ? 1 : nm / Math.max(1, names[i].length), len: f.name.fr.length };
      const better = !best || c.sc > best.sc || (c.sc === best.sc && (c.def > best.def || (c.def === best.def && (c.base > best.base || (c.base === best.base && (c.ratio > best.ratio || (c.ratio === best.ratio && c.len < best.len)))))));
      if (better) best = c;
    });
    if (!best) { out.push({ miss: raw.trim() }); continue; }
    const f = foods[best.i];
    const m = s.match(/(\d+(?:[.,]\d+)?)\s*(kg|grammes?|grams?|grammi|gr|g|ml|cl|l)?(?![a-z])/);
    const q = m ? parseFloat(m[1].replace(',', '.')) : null, unit = m && m[2];
    let g, un = null;
    const slice = isSlice, pc = f.pc || f.u;
    const own = k => unitsFor(f).some(u => u[0] === k);
    if (slice && !unit && own('slice')) { un = 'slice'; g = (q ?? 1) * unitG(f, un); }
    else if (me && !unit) {
      if (me[1] === 'square') { un = 'square'; g = (q ?? 1) * 5; }
      else if (['round', 'pot', 'can', 'tin', 'scoop'].includes(me[1]) && !own(me[1])) g = (q ?? 1) * (pc || 100);
      else { un = me[1]; g = (q ?? 1) * (un === 'bowl' ? bowlG(words0) : unitG(f, un)); }
    }
    else if (q == null) g = f.u || 100;
    else if (unit === 'kg' || unit === 'l') g = q * 1000;
    else if (unit === 'cl') g = q * 10;
    else if (unit) g = q;
    else if (pc && q <= (pc <= 30 ? 30 : 12)) g = q * pc;
    // Un petit nombre sans unité n'est jamais des grammes : 0 = « à préciser »
    else g = q <= 12 ? 0 : q;
    out.push(un ? { i: best.i, g: Math.round(g), un, q: q ?? 1 } : { i: best.i, g: Math.round(g) });
  }
  return out;
}

// v1.57 : coefficient exercice × muscle (1 cible, 0,5 synergiste majeur, 0,25 mineur, 0 stabilisateur ; table dans coefs.js,
// posée sur chaque exercice dans `ex.coef`). L'utilisateur peut en changer un à la main : source des ajustements = setCoefSource(() => ({ [exId]: { [muscle]: valeur } })).
// Exercice sans table (perso, importé) : ancien repère, principal = 1 et secondaire = ½.
const COEF_OK = [0, 0.25, 0.5, 1];
let coefOvr = () => null;
export const setCoefSource = fn => { coefOvr = typeof fn === 'function' ? fn : () => null; };
export const coefMuscles = ex => [...new Set([...(ex?.primaryMuscles || []), ...(ex?.secondaryMuscles || [])])];
export function baseCoef(ex, m) {
  const c = ex?.coef?.[m];
  if (COEF_OK.includes(c)) return c;
  return ex?.primaryMuscles?.includes(m) ? 1 : ex?.secondaryMuscles?.includes(m) ? 0.5 : 0;
}
export function coefOf(ex, m) {
  const o = coefOvr()?.[ex?.id]?.[m];
  return COEF_OK.includes(o) ? o : baseCoef(ex, m);
}
export const coefEdited = (ex, m) => COEF_OK.includes(coefOvr()?.[ex?.id]?.[m]) && coefOvr()[ex.id][m] !== baseCoef(ex, m);

// Séries de travail par muscle depuis une date : w = séries pondérées (séries × coefficient), d = séries directes (coefficient 1)
export function muscleVolume(workouts, exById, since) {
  const w = {}, d = {};
  for (const wk of workouts) {
    if (wk.start < since) continue;
    for (const e of wk.exercises) {
      const ex = exById(e.exId), n = countSets(e);
      if (!n) continue;
      for (const m of coefMuscles(ex)) {
        const c = coefOf(ex, m); if (!c) continue;
        w[m] = (w[m] || 0) + n * c;
        if (c === 1) d[m] = (d[m] || 0) + n;
      }
    }
  }
  return { w, d };
}
export const muscleSets = (workouts, exById, since) => muscleVolume(workouts, exById, since).w;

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

// ---- Flamme ----
export const dayNum = ts => { const d = new Date(ts); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); };
// Flamme = jours écoulés depuis la 1re séance de la série, tant que chaque semaine finie a eu ses séances prévues (1.88).
// Les jours de repos ne la cassent pas. Semaine de (re)prise, commencée en cours de route : objectif réduit au prorata.
// v1.89 : paused(jour) = jour en pause (vacances, maladie, blessure) : il ne compte pas et réduit l'objectif de la semaine.
// Sert aussi à la flamme nutrition : items = un par jour réussi.
export function weekNeed(goal, wk, from = null, paused = () => false) {
  const d0 = dayNum(wk), a = from == null ? 0 : Math.max(0, dayNum(from) - d0);
  let act = 0; for (let i = a; i < 7; i++) if (!paused(d0 + i)) act++;
  const n = Math.min(act, Math.round(goal * act / 7));
  return from != null && act ? Math.max(1, n) : n;
}
export function flame(items, goalOf, now = Date.now(), paused = () => false) {
  const by = {}; items.forEach(w => { if (w.start <= now) (by[weekStart(w.start)] ||= []).push(w.start); });
  const cur = weekStart(now), weeks = Object.keys(by).map(Number).sort((a, b) => a - b);
  if (!weeks.length) return { cur: 0, best: 0 };
  let start = null, best = 0, idle = true;
  const len = end => { if (start == null) return 0; let n = 0; for (let d = dayNum(start); d <= dayNum(end); d++) if (!paused(d) || !paused(d - 1)) n++; return n; };
  for (let wk = weeks[0]; wk <= cur; wk = shiftWeek(wk, 1)) {
    const t = by[wk] || [], first = t.length ? Math.min(...t) : 0;
    if (wk === cur) { if (t.length && start == null) start = first; break; }
    const need = weekNeed(goalOf(wk), wk, idle && t.length ? first : null, paused);
    if (t.length >= need) { if (t.length && start == null) start = first; best = Math.max(best, len(shiftWeek(wk, 1) - 432e5)); }
    else start = null;
    idle = !t.length;
  }
  const c = len(now); return { cur: c, best: Math.max(best, c) };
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

// ---- Notes : rappel de la dernière note laissée sur un exercice (note d'exercice + notes de séries) ----
export function lastNote(workouts, exId) {
  const w = [...workouts].sort((a, b) => b.start - a.start).find(x => x.exercises.some(e => e.exId === exId));
  if (!w) return null;
  const e = w.exercises.find(x => x.exId === exId);
  const parts = [e.notes, ...(e.sets || []).map(s => s.note)].map(x => String(x || '').trim()).filter(Boolean);
  return parts.length ? { date: w.start, text: parts.join(' · ') } : null;
}

// ---- Rappel de sauvegarde : au moins 3 séances, dernière sauvegarde (ou 1re séance) il y a plus de 30 jours,
// et pas de rappel ignoré dans les 7 derniers jours
export function backupDue({ now = Date.now(), last = 0, snooze = 0, count = 0, first = 0 }) {
  // v1.27 : dès la 1re séance si jamais sauvegardé, puis toutes les 2 semaines
  if (count < 1) return false;
  if (last && now - last < 14 * 864e5) return false;
  return !(snooze && now - snooze < 7 * 864e5);
}

// ---- Comparaison de deux séances (la plus ancienne en « a ») ----
const setVol = sets => sets.reduce((v, s) => v + (num(s.w) || 0) * (num(s.r) || 0), 0);
export function compareWorkouts(w1, w2) {
  const [a, b] = w1.start <= w2.start ? [w1, w2] : [w2, w1];
  const ids = [...new Set([...b.exercises.map(e => e.exId), ...a.exercises.map(e => e.exId)])];
  const exercises = ids.map(exId => {
    const ea = a.exercises.find(e => e.exId === exId), eb = b.exercises.find(e => e.exId === exId);
    const sa = ea ? workSets(ea) : [], sb = eb ? workSets(eb) : [];
    return { exId, a: sa, b: sb, volA: setVol(sa), volB: setVol(sb), e1A: bestE1rm(sa), e1B: bestE1rm(sb) };
  });
  const nSets = w => w.exercises.reduce((n, e) => n + countSets(e), 0);
  return { a, b, exercises, volA: volume(a), volB: volume(b), setsA: nSets(a), setsB: nSets(b), durA: a.end - a.start, durB: b.end - b.start };
}

// ---- Bilan d'une semaine (lundi → dimanche) ----
export function weekRecap(workouts, exById, ws) {
  const we = shiftWeek(ws, 1), pws = shiftWeek(ws, -1);
  const inW = workouts.filter(w => w.start >= ws && w.start < we).sort((a, b) => a.start - b.start);
  const prevW = workouts.filter(w => w.start >= pws && w.start < ws);
  const before = workouts.filter(w => w.start < ws);
  const prs = [];
  for (const id of new Set(inW.flatMap(w => w.exercises.map(e => e.exId)))) {
    const ex = exById(id);
    if (ex.assist || ex.timed) continue;
    const prev = records(sessionsFor(before, id)).e1rm, now = records(sessionsFor(inW, id)).e1rm;
    if (prev > 0 && now > prev + 0.01) prs.push({ exId: id, e1rm: now, prev });
  }
  prs.sort((a, b) => (b.e1rm - b.prev) - (a.e1rm - a.prev));
  const sum = (l, f) => l.reduce((a, w) => a + f(w), 0);
  return {
    workouts: inW, count: inW.length, duration: sum(inW, w => w.end - w.start),
    volume: sum(inW, volume), prevVolume: sum(prevW, volume), prevCount: prevW.length,
    sets: sum(inW, w => w.exercises.reduce((n, e) => n + countSets(e), 0)),
    prs, muscles: muscleSets(inW, exById, ws),
  };
}

// ---- Partage d'un programme ou d'une séance : code texte « RG0: » (JSON en base64 compatible URL) ----
export function b64u(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unb64u(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const s = atob(str), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
export const encodeShare = obj => 'RG0:' + b64u(new TextEncoder().encode(JSON.stringify(obj)));
export function decodeShare(text) {
  const m = /RG0:([A-Za-z0-9_-]+)/.exec(String(text || ''));
  if (!m) return null;
  try { return JSON.parse(new TextDecoder().decode(unb64u(m[1]))); } catch (e) { return null; }
}
// Programme → contenu à partager (exercices perso utilisés inclus)
export function programPayload(p, customs = []) {
  const used = new Set(p.days.flatMap(d => d.items.flatMap(it => [it.exId, ...(it.alt || [])])));
  return { k: 'p', n: p.name, ...(progFreq(p) > 1 ? { f: progFreq(p) } : {}), d: p.days.map(d => ({ n: d.name, i: d.items.map(it => { const x = [it.exId || null, it.sets, it.min, it.max, it.inc, it.rest ?? null, it.ss ? 1 : 0]; if (it.slot) x.push(it.slot); if (it.alt?.length) { x[7] = it.slot || null; x[8] = it.alt; x[9] = it.alt.map(a => { const c = it.altSet?.[a]; return c ? [c.sets, c.min, c.max, c.inc, c.rest ?? null] : null; }); const n = altWeeks(it.altMode); if (n) x[10] = n; } return x; }) })),
    c: customs.filter(c => used.has(c.id)) };
}
// Séance terminée → programme d'un jour (séries de travail, plage de reps réalisée)
export function workoutPayload(w, customs = [], incFor = () => 2.5) {
  const items = w.exercises.map(e => {
    const ws = workSets(e), reps = ws.map(s => num(s.r)).filter(r => r > 0);
    if (!reps.length) return null;
    return { exId: e.exId, sets: ws.length, min: Math.min(...reps), max: Math.max(...reps), inc: incFor(e.exId), rest: null, ss: !!e.ss };
  }).filter(Boolean);
  return programPayload({ name: w.name, days: [{ name: w.name, items }] }, customs);
}
// Contenu reçu → programme prêt à enregistrer (valeurs vérifiées, exercices inconnus retirés)
// Créneau par muscle (v1.15) : x[7] = créneau ; x[0] peut être vide tant que l'exercice n'est pas choisi
export function payloadToProgram(pl, known, newId, slotOk = () => false) {
  if (!pl || pl.k !== 'p' || !Array.isArray(pl.d)) return null;
  const n = (v, lo, hi, d) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const days = pl.d.filter(d => d && Array.isArray(d.i)).map((d, k) => {
    const items = d.i.filter(x => Array.isArray(x)).map(x => {
      const slot = typeof x[7] === 'string' && slotOk(x[7]) ? x[7] : null;
      const exId = x[0] != null && known(x[0]) ? x[0] : null;
      return exId || slot ? { x, slot, exId } : null;
    }).filter(Boolean).map(({ x, slot, exId }) => {
      const min = Math.round(n(x[2], 1, 100, 8)), max = Math.max(min, Math.round(n(x[3], 1, 100, 12)));
      const it = { ...(slot ? { slot } : {}), exId, sets: Math.round(n(x[1], 1, 20, 3)), min, max, inc: n(x[4], 0, 50, 2.5), rest: x[5] == null ? null : Math.round(n(x[5], 15, 600, 90)), ss: !!x[6] };
      // v1.52 : x[8] = exercices en alternance ; v1.55 : x[9] = leurs réglages [séries, min, max, incrément, repos], x[10] = semaines par bloc
      // (anciens codes : pas de x[9] → réglages de l'exercice principal ; pas de x[10] → à chaque séance)
      const raw = exId && Array.isArray(x[8]) ? x[8] : [], cfg = Array.isArray(x[9]) ? x[9] : [], alt = [], altSet = {};
      raw.forEach((a, k) => {
        if (typeof a !== 'string' || a === exId || !known(a) || alt.includes(a) || alt.length >= 2) return;
        alt.push(a);
        const c = cfg[k];
        if (Array.isArray(c)) { const mn = Math.round(n(c[1], 1, 100, it.min)); altSet[a] = { sets: Math.round(n(c[0], 1, 20, it.sets)), min: mn, max: Math.max(mn, Math.round(n(c[2], 1, 100, it.max))), inc: n(c[3], 0, 50, it.inc), rest: c[4] == null ? null : Math.round(n(c[4], 15, 600, 90)) }; }
      });
      if (alt.length) { it.alt = alt; if (Object.keys(altSet).length) it.altSet = altSet; if (x[10] != null && +x[10] > 0) it.altMode = { by: 'weeks', n: altWeeks({ by: 'weeks', n: x[10] }) }; }
      return it;
    });
    items.forEach((it, i) => { if (i === items.length - 1) it.ss = false; });
    return { id: newId(), name: String(d.n || '').slice(0, 60) || String(k + 1), items };
  }).filter(d => d.items.length);
  // v1.56 : pl.f = fois par semaine (anciens codes : absent = 1)
  const f = progFreq({ freq: pl.f });
  return days.length ? { id: newId(), name: String(pl.n || '').slice(0, 60) || 'Programme', ...(f > 1 ? { freq: f } : {}), days } : null;
}

// v1.18 : séries prévues par semaine et par muscle d'après un programme (chaque jour fait une fois par semaine).
// v1.57 : exercice choisi = séries × coefficient de chaque muscle (1 cible, 0,5 / 0,25 synergiste, 0 stabilisateur) ; w = séries pondérées,
// d = séries directes (coefficient 1). Créneau encore vide : le muscle du créneau, en direct. slotMuscle(slot) renvoie ce muscle.
// v1.56 : le programme peut être fait 1 à 4 fois par semaine (`program.freq`, absent = 1 : Arnold x2 = 2, Haut / Bas x3 = 3) ;
// toutes les séries prévues par semaine sont multipliées par cette fréquence.
export const progFreq = p => Math.min(4, Math.max(1, Math.round(+p?.freq) || 1));
export function programVolume(program, exById, slotMuscle) {
  const w = {}, d = {}, f = progFreq(program);
  for (const day of program?.days || []) for (const it of day.items || []) {
    const n = +it.sets || 0; if (!n) continue;
    if (it.exId) {
      const e = exById(it.exId);
      for (const m of coefMuscles(e)) { const c = coefOf(e, m); if (!c) continue; w[m] = (w[m] || 0) + n * c * f; if (c === 1) d[m] = (d[m] || 0) + n * f; }
    } else { const m = slotMuscle(it.slot); if (m) { w[m] = (w[m] || 0) + n * f; d[m] = (d[m] || 0) + n * f; } }
  }
  return { w, d };
}
export const programTargets = (program, exById, slotMuscle) => programVolume(program, exById, slotMuscle).w;
// Avancement de la semaine : par muscle (ratio fait / prévu) et global (séries faites plafonnées à l'objectif)
// v1.57 : dDone / dTarget = séries directes (coefficient 1) faites / prévues, si on les passe
export function weekProgress(done, targets, min = 2, dDone = {}, dTarget = {}) {
  const per = {};
  let sumT = 0, sumD = 0;
  for (const [m, tg] of Object.entries(targets)) {
    if (!(tg >= min)) continue;
    const d = done[m] || 0;
    per[m] = { done: d, target: tg, r: d / tg, dDone: dDone[m] || 0, dTarget: dTarget[m] || 0 };
    sumT += tg; sumD += Math.min(d, tg);
  }
  return { per, pct: sumT ? Math.round(100 * sumD / sumT) : 0 };
}
// Niveau de couleur : 0 rien, 1 moins de la moitié, 2 presque, 3 objectif atteint, 4 bien au-delà (≥ 150 %)
export const progLvl = r => r <= 0 ? 0 : r < 0.5 ? 1 : r < 1 ? 2 : r < 1.5 ? 3 : 4;

// v1.52 : exercices en alternance (A, B, C…) : on regarde lequel du groupe a été fait en dernier et on passe au suivant.
// Le changement fait à la main en séance compte donc tout seul ; jamais fait → le premier.
// v1.55 : mode = { by: 'weeks', n } : on garde le même exercice pendant n semaines, comptées depuis la 1re séance
// du bloc en cours (suite de séances faites avec ce même exercice), puis on passe au suivant. Sans mode : à chaque séance.
const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const altWeeks = m => m && m.by === 'weeks' ? Math.min(12, Math.max(1, Math.round(+m.n) || 4)) : 0;
export function altInfo(group, workouts, mode, now = Date.now()) {
  if (!group || group.length < 2) return { next: group?.[0] ?? null };
  const hist = [];
  for (const w of workouts || []) {
    if (!Number.isFinite(w?.start)) continue;
    const e = (w.exercises || []).find(x => group.includes(x.exId));
    if (e) hist.push({ s: w.start, id: e.exId });
  }
  if (!hist.length) return { next: group[0], fresh: true };
  hist.sort((a, b) => b.s - a.s);
  const cur = hist[0].id, rot = group[(group.indexOf(cur) + 1) % group.length], n = altWeeks(mode);
  if (!n) return { next: rot, cur };
  let from = hist[0].s;
  for (const h of hist) { if (h.id !== cur) break; from = h.s; }
  const days = Math.round((day0(now) - day0(from)) / 864e5), need = 7 * n;
  return days >= need ? { next: rot, cur, from, left: 0 } : { next: cur, cur, from, left: need - days };
}
export const altNext = (group, workouts, mode, now) => altInfo(group, workouts, mode, now).next;

// ---- Supersets (v1.69) : `x.ss` = relié au suivant ----
// Déplacer d'un cran : à l'intérieur d'un superset les deux exercices s'échangent ; sinon le superset bouge en bloc
// (et un exercice seul passe par-dessus un superset entier). Avant, un déplacement ou une suppression pouvait lier deux exercices au hasard.
const setSs = (x, v) => { if (v || x.ss) x.ss = !!v; };
export function moveLinked(list, i, dir) {
  const j = i + dir;
  if (!list[i] || !list[j]) return list;
  setSs(list.at(-1), false);
  const block = k => { let a = k, b = k; while (a > 0 && list[a - 1].ss) a--; while (b < list.length - 1 && list[b].ss) b++; return [a, b]; };
  const [a, b] = block(i);
  if (j >= a && j <= b) {
    const si = list[i].ss, sj = list[j].ss;
    [list[i], list[j]] = [list[j], list[i]];
    setSs(list[i], si); setSs(list[j], sj);
    return list;
  }
  const [c, d] = block(j), lo = Math.min(a, c), hi = Math.max(b, d), mid = Math.max(a, c);
  list.splice(lo, hi - lo + 1, ...list.slice(mid, hi + 1), ...list.slice(lo, mid));
  return list;
}
export function removeLinked(list, i) {
  if (!list[i]) return list;
  if (i > 0 && !list[i].ss) setSs(list[i - 1], false); // dernier du superset : le précédent n'est plus relié à personne
  list.splice(i, 1);
  if (list.length) setSs(list.at(-1), false);
  return list;
}

// ---- Exercices et séries manqués (v1.72, séries depuis la v1.73) ----
// Séances faites depuis `since` avec un programme : ce qui était prévu ce jour-là, pas fait, et pas rattrapé depuis.
// progOf(id) → programme suivi (null = supprimé ou désactivé). Un exercice ajouté en séance pour le même muscle compte comme
// un remplacement (ses séries comptent). Refait depuis dans une séance de programme : on passe à autre chose ; dans une séance
// vide : seules les séries faites sont retirées. w.plan / w.planN = exercices et séries prévus au début de la séance
// (évite de réclamer ce qui a été ajouté au programme après coup).
// Résultat : left = séries à faire, id = exercice commencé (null si rien n'a été fait).
export function missedItems(workouts, progOf, exById, since) {
  const recent = workouts.filter(w => w.start >= since).sort((a, b) => b.start - a.start), out = [], seen = new Set();
  const setsBy = w => { const o = {}; for (const e of w.exercises || []) { const n = countSets(e); if (n) o[e.exId] = (o[e.exId] || 0) + n; } return o; };
  const sum = (o, ids) => ids.reduce((a, id) => a + (o[id] || 0), 0);
  for (const w of recent) {
    const p = w.programId && progOf(w.programId), day = p && p.days.find(d => d.id === w.dayId);
    if (!day) continue;
    const group = it => [it.exId, ...(it.alt || [])];
    const items = day.items.filter(it => it.exId && (!w.plan || group(it).some(id => w.plan.includes(id))));
    const planned = new Set(items.flatMap(group)), did = setsBy(w), extra = Object.keys(did).filter(id => !planned.has(id));
    const later = workouts.filter(x => x.start > w.start).map(x => ({ prog: !!x.programId, did: setsBy(x) }));
    for (const it of items) {
      const g = group(it);
      if (g.some(id => seen.has(id)) || later.some(x => x.prog && sum(x.did, g))) continue;
      let id = g.find(x => did[x]) || null, done = sum(did, g);
      const now = +(id && id !== it.exId && it.altSet?.[id]?.sets || it.sets) || 0, start = w.planN?.[it.exId];
      const want = start ? Math.min(now, start) : now;
      if (done < want) {
        const pm = exById(it.exId)?.primaryMuscles || [], k = extra.findIndex(x => (exById(x)?.primaryMuscles || []).some(m => pm.includes(m)));
        if (k >= 0) { const x = extra.splice(k, 1)[0]; done += did[x]; id = x; }
      }
      const left = want - done - later.reduce((a, x) => a + sum(x.did, id && !g.includes(id) ? [...g, id] : g), 0);
      if (left <= 0) continue;
      g.forEach(x => seen.add(x));
      out.push({ it, day, program: p, date: w.start, id, left, want });
    }
  }
  return out;
}
