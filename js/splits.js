// v1.15 : splits proposés en « créneaux » par muscle (l'utilisateur choisit l'exercice de chaque créneau),
// fourchettes de reps par défaut selon l'exercice, et programme conseillé à partir d'un questionnaire.
// Repères : 10 à 20 séries difficiles par muscle et par semaine (Schoenfeld 2017), chaque muscle
// 2 fois par semaine plutôt qu'une (Schoenfeld 2016) ; 6-10 reps sur les mouvements de base lourds,
// 10-20 sur l'isolation (même prise de muscle de 6 à 30 reps si on va près de l'échec, Schoenfeld 2017).

const T3 = (fr, en, it) => ({ fr, en, it });

// Créneau : muscle principal (m), catégorie conseillée (c), accents conseillés (f, null = sans accent),
// muscles qui excluent un exercice (excl), exercices exclus (not), fourchette par défaut (min, max)
export const SLOTS = {
  pec_c: { m: 'pecs', c: 'compound', f: ['pec_mid', 'pec_low'], min: 6, max: 10,
    name: T3('Pectoraux', 'Chest', 'Pettorali'), hint: T3('Développé (mouvement de base)', 'Press (main lift)', 'Distensioni (esercizio base)') },
  pec_up_c: { m: 'pecs', c: 'compound', f: ['pec_upper'], min: 8, max: 12,
    name: T3('Haut des pectoraux', 'Upper chest', 'Pettorali alti'), hint: T3('Développé incliné', 'Incline press', 'Distensioni inclinate') },
  pec_i: { m: 'pecs', c: 'isolation', min: 10, max: 15,
    name: T3('Pectoraux', 'Chest', 'Pettorali'), hint: T3('Écarté (isolation)', 'Fly (isolation)', 'Croci (isolamento)') },
  lats: { m: 'dos', f: ['back_lats'], min: 8, max: 12,
    name: T3('Grand dorsal', 'Lats', 'Gran dorsale'), hint: T3('Traction ou tirage, coudes le long du corps', 'Pull-up or pulldown, elbows close to your body', 'Trazioni o lat machine, gomiti vicini al corpo') },
  back_row: { m: 'dos', c: 'compound', f: [null, 'back_upper'], not: ['rack_pull'], min: 8, max: 12,
    name: T3('Dos (épaisseur)', 'Back (thickness)', 'Dorso (spessore)'), hint: T3('Rowing', 'Row', 'Rematore') },
  delt_ant_c: { m: 'delt_ant', c: 'compound', min: 6, max: 10,
    name: T3('Épaules (avant)', 'Front delts', 'Deltoidi anteriori'), hint: T3('Développé militaire ou épaules', 'Overhead press', 'Distensioni sopra la testa') },
  delt_lat: { m: 'delt_lat', c: 'isolation', min: 12, max: 20,
    name: T3('Épaules (côté)', 'Side delts', 'Deltoidi laterali'), hint: T3('Élévations latérales', 'Lateral raises', 'Alzate laterali') },
  delt_post: { m: 'delt_post', min: 12, max: 20,
    name: T3('Épaules (arrière)', 'Rear delts', 'Deltoidi posteriori'), hint: T3('Oiseau ou face pull', 'Reverse fly or face pull', 'Alzate posteriori o face pull') },
  bi: { m: 'biceps', c: 'isolation', min: 10, max: 15,
    name: T3('Biceps', 'Biceps', 'Bicipiti'), hint: T3('Curl', 'Curl', 'Curl') },
  tri: { m: 'triceps', c: 'isolation', min: 10, max: 15,
    name: T3('Triceps', 'Triceps', 'Tricipiti'), hint: T3('Extension ou barre au front', 'Extension or skull crusher', 'Estensioni o french press') },
  quad_c: { m: 'quads', c: 'compound', min: 6, max: 10,
    name: T3('Quadriceps', 'Quads', 'Quadricipiti'), hint: T3('Squat, presse ou fente (mouvement de base)', 'Squat, leg press or lunge (main lift)', 'Squat, pressa o affondi (esercizio base)') },
  quad_i: { m: 'quads', c: 'isolation', min: 10, max: 15,
    name: T3('Quadriceps', 'Quads', 'Quadricipiti'), hint: T3('Leg extension (isolation)', 'Leg extension (isolation)', 'Leg extension (isolamento)') },
  hinge: { m: 'ischios', c: 'compound', not: ['leg_press_high'], min: 6, max: 10,
    name: T3('Ischios et fessiers', 'Hamstrings and glutes', 'Femorali e glutei'), hint: T3('Soulevé de terre ou jambes tendues', 'Deadlift or Romanian deadlift', 'Stacco o stacco rumeno') },
  ham_curl: { m: 'ischios', c: 'isolation', min: 10, max: 15,
    name: T3('Ischio-jambiers', 'Hamstrings', 'Femorali'), hint: T3('Leg curl (isolation)', 'Leg curl (isolation)', 'Leg curl (isolamento)') },
  glutes: { m: 'fessiers', excl: ['quads', 'ischios'], min: 8, max: 12,
    name: T3('Fessiers', 'Glutes', 'Glutei'), hint: T3('Hip thrust ou pont', 'Hip thrust or bridge', 'Hip thrust o ponte') },
  calves: { m: 'mollets', min: 10, max: 15,
    name: T3('Mollets', 'Calves', 'Polpacci'), hint: T3('Mollets debout ou assis', 'Standing or seated calf raise', 'Calf in piedi o seduto') },
  abs: { m: 'abdos', min: 10, max: 15,
    name: T3('Abdominaux', 'Abs', 'Addominali'), hint: T3('Crunch, relevé de jambes ou gainage', 'Crunch, leg raise or plank', 'Crunch, sollevamento gambe o plank') },
  traps: { m: 'traps', min: 10, max: 15,
    name: T3('Trapèzes', 'Traps', 'Trapezi'), hint: T3('Shrug', 'Shrug', 'Scrollate') },
};

// Exercices conseillés pour un créneau (dans l'ordre de la liste fournie)
export function slotMatch(slot, e) {
  const s = SLOTS[slot]; if (!s || !e.primaryMuscles.includes(s.m)) return false;
  if (s.c && e.category !== s.c) return false;
  if (s.f && !s.f.includes(e.focus || null)) return false;
  if (s.excl && s.excl.some(x => e.primaryMuscles.includes(x))) return false;
  return !(s.not || []).includes(e.id);
}
export function slotLists(slot, list, ok) {
  const s = SLOTS[slot]; if (!s) return { rec: [], other: [] };
  const all = list.filter(e => e.primaryMuscles.includes(s.m));
  let rec = all.filter(e => slotMatch(slot, e)), other = all.filter(e => !slotMatch(slot, e));
  if (typeof ok === 'function') {
    // Matériel limité (v1.18 : selon « Mon matériel ») : les conseillés infaisables passent dans « Autres » ;
    // si aucun n'est faisable, on prend les autres faisables
    const can = rec.filter(ok);
    if (can.length) { other = [...other, ...rec.filter(e => !ok(e))]; rec = can; }
    else { rec = other.filter(ok); other = all.filter(e => !rec.includes(e)); }
  }
  return { rec, other };
}

// ---- Fourchette de reps, séries et repos par défaut selon l'exercice ----
const SMALL = ['delt_lat', 'delt_post', 'coiffe', 'mollets', 'abdos', 'obliques', 'avantbras', 'cou', 'moyen_fessier', 'adducteurs', 'tibial', 'dentele', 'flechisseurs', 'traps', 'rhomboides'];
const BIG = ['quads', 'pecs', 'dos', 'delt_ant', 'ischios', 'triceps'];
export function defRange(e) {
  if (!e) return { sets: 3, min: 8, max: 12, rest: 90 };
  if (e.timed) return { sets: 3, min: 30, max: 60, rest: 60 };
  const pm = e.primaryMuscles || [];
  if (e.category === 'compound') {
    if (/^(deadlift|rack_pull)/.test(e.id)) return { sets: 3, min: 5, max: 8, rest: 180 };
    if (pm.every(m => SMALL.includes(m))) return { sets: 3, min: 10, max: 15, rest: 90 };
    const heavy = ['barbell', 'smith'].includes(e.equipment) && pm.some(m => BIG.includes(m)) && !/lunge|bulgarian|step_up|upright/.test(e.id);
    if (heavy || (/^(pull_up|chin_up|dips)/.test(e.id) && !e.assist)) return { sets: 3, min: 6, max: 10, rest: 150 };
    return { sets: 3, min: 8, max: 12, rest: 120 };
  }
  if (pm.some(m => SMALL.includes(m))) return { sets: 3, min: 12, max: 20, rest: 60 };
  return { sets: 3, min: 10, max: 15, rest: 75 };
}
// Anciens repos (1.15) : `defRange().rest` et `slotRest` ne servent plus qu'à migrateRest (vieilles sauvegardes). Ne pas les corriger.
export const slotRest = (slot, min) => { const s = SLOTS[slot]; return min <= 6 ? 150 : s && s.c === 'compound' ? 120 : s && s.max >= 20 ? 60 : 75; };

// ---- v1.71 : repos conseillé, en secondes ----
// Muscle : plus de 60 s, rien de net à gagner au-delà de 90 s (Singer 2024, méta-analyse). Reps : gros écart entre 1 et
// 2 min, presque rien entre 2 et 3 min, au squat comme au leg extension (Rosa 2023) → 1:00 réservé aux petits gestes légers.
// Le palier exact de chaque exercice (masse musculaire, charge, essoufflement) reste un jugement, pas une mesure.
const R_180 = /^(deadlift|rack_pull|squat|front_squat|good_morning)|^rdl(_smith)?$/;
const R_150 = /^(leg_press|hack_squat)|^hip_thrust(_smith|_machine)?$/;
const R_90C = /^(upright_row|kb_swing|push_up_knees|push_up_incline)/; // polyarticulaires légers
const R_120I = /^(leg_extension|leg_curl|nordic_curl|sissy_squat|glute_bridge_barbell)/; // isolation, mais gros muscles des jambes
const R_60 = /^(plank$|side_plank|crunch$|crunch_decline|bicycle_crunch|dead_bug|pallof|russian_twist$|band_|face_pull_band|clamshell|side_lying|scap_|serratus|neck_|tibialis_raise$|cable_knee_drive)|rotation/; // gainage, élastique, coiffe, cou
const R_75M = ['delt_lat', 'delt_post', 'mollets', 'abdos', 'obliques', 'coiffe', 'dentele', 'flechisseurs', 'tibial', 'cou'];
function restBase(e) {
  const id = e.id, pm = e.primaryMuscles || [];
  if (id === 'farmer_walk') return 120;
  if (R_60.test(id)) return 60;
  if (e.timed) return 75;
  if (e.category === 'compound') {
    if (R_180.test(id)) return 180;
    if (R_150.test(id)) return id.endsWith('_uni') ? 120 : 150; // une jambe se repose pendant que l'autre travaille
    if (R_90C.test(id)) return 90;
    return defRange(e).rest >= 150 ? 150 : 120;
  }
  if (R_120I.test(id)) return id.endsWith('_uni') ? 90 : 120;
  if (/wrist_curl/.test(id) || (pm.length && pm.every(m => R_75M.includes(m)))) return 75;
  return 90;
}
const SLOT_REST = { pec_c: 150, delt_ant_c: 150, quad_c: 180, hinge: 180, glutes: 150, pec_up_c: 120, lats: 120, back_row: 120, quad_i: 120, ham_curl: 120, delt_lat: 75, delt_post: 75, calves: 75, abs: 75 };
// Femmes : récupération un peu plus rapide entre deux séries, surtout avec un repos court (Ratamess 2012, Mochizuki 2023),
// mais pas retrouvée partout (étude de 2024 au squat) et jamais testée sur des mois → baisse prudente,
// aucune sous 75 s, ni en charge très lourde (5 reps ou moins).
const REST_F = { 180: 150, 150: 120, 120: 105, 90: 75 };
export function autoRest(e, min, slot, sex) {
  let r = e ? restBase(e) : SLOT_REST[slot] || 90;
  const heavy = !(e && e.timed) && min != null && min <= 5;
  if (heavy) return Math.max(r, (e ? e.category === 'compound' : (SLOTS[slot]?.c === 'compound')) ? 180 : 120);
  return sex === 'f' ? REST_F[r] || r : r;
}
// v1.18 : effort conseillé en RIR (répétitions en réserve) selon l'exercice.
// Plus près de l'échec = un peu plus de muscle en moyenne (Robinson 2024), aller jusqu'à 0 ne fait pas mieux que 1-2
// (Refalo 2024) ; la force dépend peu de la distance à l'échec. Gros mouvements lourds : 2-3 (technique et fatigue).
export function rirTarget(e, min) {
  if (!e || e.timed) return null;
  if (e.category === 'compound') {
    const pm = e.primaryMuscles || [];
    const heavy = /^(deadlift|rack_pull|squat|front_squat|good_morning)/.test(e.id) || (min != null && min <= 5) ||
      (['barbell', 'smith'].includes(e.equipment) && pm.some(m => BIG.includes(m)) && !/curl|upright|shrug|wrist/.test(e.id));
    return heavy ? [2, 3] : [1, 2];
  }
  return [0, 2];
}

// ---- Splits proposés ----
const I = (slot, sets, min, max) => ({ slot, sets, min: min ?? SLOTS[slot].min, max: max ?? SLOTS[slot].max });
const D = (fr, en, it, items) => ({ name: T3(fr, en, it), items });
export const SPLITS = [
  { id: 'fb2', name: T3('Full body 2 jours', 'Full body 2 days', 'Full body 2 giorni'),
    desc: T3('Tout le corps à chaque séance, 2 fois par semaine', 'Whole body each session, twice a week', 'Tutto il corpo, 2 volte a settimana'), days: [
      D('Séance A', 'Day A', 'Giorno A', [I('quad_c', 3), I('pec_c', 3), I('lats', 3), I('ham_curl', 2), I('delt_lat', 3), I('bi', 2), I('tri', 2)]),
      D('Séance B', 'Day B', 'Giorno B', [I('hinge', 3), I('pec_up_c', 3), I('back_row', 3), I('quad_c', 3, 8, 12), I('delt_lat', 3), I('calves', 3), I('abs', 2)]),
    ] },
  { id: 'fb3', name: T3('Full body 3 jours', 'Full body 3 days', 'Full body 3 giorni'),
    desc: T3('Tout le corps, 3 fois par semaine : idéal pour débuter', 'Whole body, 3 times a week: ideal to start', 'Tutto il corpo, 3 volte a settimana: ideale per iniziare'), days: [
      D('Séance A', 'Day A', 'Giorno A', [I('quad_c', 3), I('pec_c', 3), I('back_row', 3), I('ham_curl', 2), I('delt_lat', 3), I('bi', 2)]),
      D('Séance B', 'Day B', 'Giorno B', [I('hinge', 3), I('delt_ant_c', 3), I('lats', 3), I('quad_i', 2), I('tri', 2), I('calves', 3)]),
      D('Séance C', 'Day C', 'Giorno C', [I('quad_c', 3, 8, 12), I('pec_up_c', 3), I('lats', 3), I('glutes', 3), I('delt_lat', 3), I('abs', 3)]),
    ] },
  { id: 'ul', name: T3('Haut / Bas', 'Upper / Lower', 'Parte alta / bassa'),
    desc: T3('4 jours par semaine, chaque muscle 2 fois', '4 days a week, each muscle twice', '4 giorni a settimana, ogni muscolo 2 volte'), days: [
      D('Haut A', 'Upper A', 'Parte alta A', [I('pec_c', 4), I('back_row', 3, 6, 10), I('delt_ant_c', 3, 8, 12), I('lats', 3), I('delt_lat', 3), I('tri', 2), I('bi', 2)]),
      D('Bas A', 'Lower A', 'Parte bassa A', [I('quad_c', 3), I('hinge', 3, 8, 10), I('quad_i', 3), I('ham_curl', 3), I('calves', 3), I('abs', 3)]),
      D('Haut B', 'Upper B', 'Parte alta B', [I('pec_up_c', 4), I('lats', 3, 6, 10), I('back_row', 3), I('delt_lat', 3), I('delt_post', 2), I('tri', 2), I('bi', 2)]),
      D('Bas B', 'Lower B', 'Parte bassa B', [I('hinge', 3), I('quad_c', 3, 8, 12), I('glutes', 3), I('ham_curl', 3), I('quad_i', 2), I('calves', 3)]),
    ] },
  { id: 'ppl', name: T3('Push / Pull / Legs', 'Push / Pull / Legs', 'Push / Pull / Legs'),
    desc: T3('3 jours à faire 1 fois (3 séances) ou 2 fois par semaine (6 séances)', '3 days, once (3 sessions) or twice a week (6 sessions)', '3 giorni, 1 volta (3 sedute) o 2 volte a settimana (6 sedute)'), days: [
      D('Push', 'Push', 'Push', [I('pec_c', 3), I('delt_ant_c', 3, 8, 12), I('pec_up_c', 3), I('delt_lat', 3), I('tri', 3)]),
      D('Pull', 'Pull', 'Pull', [I('lats', 3, 6, 10), I('back_row', 3), I('lats', 2, 10, 15), I('delt_post', 3), I('bi', 3)]),
      D('Legs', 'Legs', 'Legs', [I('quad_c', 3), I('hinge', 3, 8, 10), I('quad_i', 3), I('ham_curl', 3), I('calves', 3), I('abs', 3)]),
    ] },
  { id: 'ulppl', name: T3('Haut / Bas + Push / Pull / Legs', 'Upper / Lower + Push / Pull / Legs', 'Alta / Bassa + Push / Pull / Legs'),
    desc: T3('5 jours par semaine, chaque muscle 2 fois', '5 days a week, each muscle twice', '5 giorni a settimana, ogni muscolo 2 volte'), days: [
      D('Haut', 'Upper', 'Parte alta', [I('pec_c', 3), I('back_row', 3, 6, 10), I('lats', 3), I('delt_lat', 3), I('bi', 2), I('tri', 2)]),
      D('Bas', 'Lower', 'Parte bassa', [I('quad_c', 3), I('hinge', 3), I('quad_i', 2), I('ham_curl', 2), I('calves', 3)]),
      D('Push', 'Push', 'Push', [I('pec_up_c', 3), I('delt_ant_c', 3, 8, 12), I('pec_i', 2), I('delt_lat', 3), I('tri', 3)]),
      D('Pull', 'Pull', 'Pull', [I('lats', 3), I('back_row', 3), I('delt_post', 3), I('bi', 3)]),
      D('Legs', 'Legs', 'Legs', [I('quad_c', 3, 8, 12), I('glutes', 3), I('ham_curl', 3), I('quad_i', 2), I('calves', 3), I('abs', 3)]),
    ] },
  { id: 'arnold', name: T3('Arnold split', 'Arnold split', 'Arnold split'),
    desc: T3('3 jours à faire 2 fois par semaine (6 séances), accent sur le haut du corps', '3 days run twice a week (6 sessions), upper-body focus', '3 giorni, 2 volte a settimana (6 sedute), parte alta'), days: [
      D('Pectoraux + Dos', 'Chest + Back', 'Pettorali + Dorso', [I('pec_c', 3), I('lats', 3), I('pec_up_c', 3), I('back_row', 3), I('pec_i', 2), I('abs', 3)]),
      D('Épaules + Bras', 'Shoulders + Arms', 'Spalle + Braccia', [I('delt_ant_c', 3), I('delt_lat', 3), I('delt_post', 2), I('bi', 3), I('tri', 3)]),
      D('Jambes', 'Legs', 'Gambe', [I('quad_c', 3), I('hinge', 3), I('quad_i', 2), I('ham_curl', 3), I('calves', 3)]),
    ] },
  { id: 'phul', name: T3('PHUL', 'PHUL', 'PHUL'),
    desc: T3('Force + volume, haut / bas, 4 jours (pour les confirmés)', 'Power + hypertrophy, upper / lower, 4 days (experienced)', 'Forza + ipertrofia, alta / bassa, 4 giorni (esperti)'), days: [
      D('Haut force', 'Upper power', 'Alta forza', [I('pec_c', 3, 4, 6), I('back_row', 3, 4, 6), I('delt_ant_c', 3, 6, 8), I('lats', 3, 6, 10), I('bi', 2, 6, 10), I('tri', 2, 6, 10)]),
      D('Bas force', 'Lower power', 'Bassa forza', [I('quad_c', 3, 4, 6), I('hinge', 3, 4, 6), I('quad_c', 3, 10, 15), I('ham_curl', 3, 6, 10), I('calves', 3, 6, 10)]),
      D('Haut volume', 'Upper hypertrophy', 'Alta ipertrofia', [I('pec_up_c', 3), I('pec_i', 3), I('back_row', 3), I('lats', 3, 10, 12), I('delt_lat', 3), I('bi', 2), I('tri', 2)]),
      D('Bas volume', 'Lower hypertrophy', 'Bassa ipertrofia', [I('quad_c', 3, 8, 12), I('glutes', 3), I('quad_i', 3, 12, 15), I('ham_curl', 3, 12, 15), I('calves', 3, 12, 15), I('abs', 3)]),
    ] },
  { id: 'bro', name: T3('Bro split 5 jours', 'Bro split 5 days', 'Bro split 5 giorni'),
    desc: T3('Un groupe musculaire par jour (chaque muscle 1 fois par semaine)', 'One muscle group per day (each muscle once a week)', 'Un gruppo muscolare al giorno (ogni muscolo 1 volta a settimana)'), days: [
      D('Pectoraux', 'Chest', 'Pettorali', [I('pec_c', 4), I('pec_up_c', 3), I('pec_c', 3, 8, 12), I('pec_i', 3)]),
      D('Dos', 'Back', 'Dorso', [I('lats', 4, 6, 10), I('back_row', 3), I('lats', 3, 10, 12), I('back_row', 3, 10, 12), I('traps', 3)]),
      D('Épaules', 'Shoulders', 'Spalle', [I('delt_ant_c', 4), I('delt_lat', 4), I('delt_post', 3), I('delt_lat', 3)]),
      D('Jambes', 'Legs', 'Gambe', [I('quad_c', 4), I('hinge', 3, 8, 10), I('quad_c', 3, 10, 12), I('quad_i', 3, 12, 15), I('ham_curl', 3), I('calves', 4)]),
      D('Bras', 'Arms', 'Braccia', [I('bi', 3, 8, 12), I('tri', 3, 8, 12), I('bi', 3), I('tri', 3), I('abs', 3)]),
    ] },
];

// ---- Questionnaire : programme conseillé ----
// a = { days: 2-6, lvl: 'b' | 'i' | 'a', dur: 45 | 60 | 90, goal: 'm' | 'f' | 'e' (endurance, v1.18 ; ancien 't'),
//       prio: [muscles à faire progresser, 3 au plus] }
// Pour chaque priorité : muscles qui font « travailler ce jour-là » (m) et créneau ajouté (add)
// main = muscle compté pour la cible de séries ; first = l'exercice prioritaire peut passer en début de séance
export const PRIO = {
  pecs: { m: ['pecs'], add: 'pec_i', main: 'pecs', first: 1 }, dos: { m: ['dos'], add: 'lats', main: 'dos', first: 1 },
  epaules: { m: ['delt_ant', 'delt_lat', 'delt_post'], add: 'delt_lat', main: 'delt_lat', first: 1 },
  biceps: { m: ['biceps', 'dos'], add: 'bi', main: 'biceps', first: 1, syn: ['dos'] }, triceps: { m: ['triceps', 'pecs'], add: 'tri', main: 'triceps', first: 1, syn: ['pecs', 'delt_ant'] },
  quads: { m: ['quads'], add: 'quad_i', main: 'quads', first: 1 }, ischios: { m: ['ischios'], add: 'ham_curl', main: 'ischios', first: 1 },
  fessiers: { m: ['fessiers', 'quads', 'ischios'], add: 'glutes', main: 'fessiers', first: 1 },
  // Mollets et abdos restent en fin de séance (les abdos fatigués gênent le gainage des gros mouvements)
  mollets: { m: ['mollets', 'quads', 'ischios'], add: 'calves', main: 'mollets' }, abdos: { m: ['abdos', 'quads', 'ischios'], add: 'abs', main: 'abdos' },
};
// v1.40 : vraie spécialisation. Cible de séries directes par semaine pour un muscle prioritaire selon le niveau
// (plus de séries = plus de muscle, avec des rendements décroissants : Pelland 2024 ; au moins 2 séances par semaine),
// au plus ~9 séries directes par séance (au-delà de ~11 séries par séance, plus de gain mesurable : Remmert 2025),
// exercice prioritaire placé tôt (ce qui est fait en premier progresse plus en force ; hypertrophie semblable : Nunes 2021),
// et un peu moins de séries sur les muscles non prioritaires pour garder la durée de séance.
const PRIO_TARGET = { b: 10, i: 14, a: 18 }, PRIO_MAX = 20, PRIO_DAY = 9;
const mainSets = (day, m) => day.items.reduce((n, x) => n + (SLOTS[x.slot].m === m ? x.sets : 0), 0);
const totSets = day => day.items.reduce((n, x) => n + x.sets, 0);
function applyPrio(days, keys, lvl, dur) {
  const budget = days.map(d => totSets(d) + (+dur <= 45 ? 1 : 2));
  const mains = keys.map(k => PRIO[k].main);
  for (const k of keys) {
    const pr = PRIO[k], m = pr.main;
    const base = days.reduce((n, d) => n + mainSets(d, m), 0);
    // Plusieurs priorités : un peu moins pour chacune (2 séries de moins par priorité en plus)
    const target = Math.min(PRIO_MAX, Math.max(base + 4, (PRIO_TARGET[lvl] || PRIO_TARGET.i) - 2 * (keys.length - 1) - (SMALL.includes(m) && m !== 'delt_lat' ? 2 : 0)));
    // Jours où le muscle travaille déjà ; au moins 2 jours par semaine si le programme en a 2 ou plus
    let cand = days.filter(d => d.items.some(x => pr.m.includes(SLOTS[x.slot].m)));
    if (cand.length < 2) {
      const rest = days.filter(d => !cand.includes(d)).sort((a, b) => totSets(a) - totSets(b));
      cand = [...cand, ...rest.slice(0, 2 - cand.length)];
    }
    let need = target - base, guard = 0;
    while (need > 0 && guard++ < 40) {
      let moved = false;
      for (const d of [...cand].sort((a, b) => mainSets(a, m) - mainSets(b, m))) {
        if (need <= 0) break;
        if (mainSets(d, m) >= PRIO_DAY) continue;
        // 4 séries au plus par exercice ; au-delà, un 2e exercice pour ce muscle (2 au plus du même créneau)
        const own = d.items.filter(x => SLOTS[x.slot].m === m && x.sets < 4).sort((a, b) => a.sets - b.sets)[0];
        const nAdd = d.items.filter(x => x.slot === pr.add).length;
        if (!own && nAdd < 2 && mainSets(d, m) + 2 <= PRIO_DAY) { d.items.push({ ...I(pr.add, 2), prio: 1 }); need -= 2; moved = true; }
        else if (own) { own.sets++; own.prio = 1; need--; moved = true; }
      }
      if (!moved) break;
    }
    // L'exercice prioritaire passe tôt : en 1er si c'est un mouvement de base, juste après le 1er sinon
    if (pr.first) for (const d of cand) {
      const i = d.items.findIndex(x => SLOTS[x.slot].m === m); if (i < 0) continue;
      // Bras : les jours où ils aident déjà un gros mouvement (biceps et dos…), après les mouvements de base
      // pour ne pas les fatiguer avant ; sinon en 1er
      const x = d.items[i], comp = d.items.map((y, j) => SLOTS[y.slot].c === 'compound' ? j : -1).filter(j => j >= 0 && j !== i);
      const pos = pr.syn ? (d.items.some(y => pr.syn.includes(SLOTS[y.slot].m)) ? Math.min(i, Math.max(-1, ...comp.filter(j => j < i)) + 1) : 0)
        : SLOTS[x.slot].c === 'compound' || i === 0 ? 0 : 1;
      if (i > pos) { d.items.splice(i, 1); d.items.splice(pos, 0, x); }
      x.prio = 1;
    }
  }
  // Épaules prioritaires : l'arrière d'épaule au moins une fois par semaine
  if (keys.includes('epaules') && !days.some(d => d.items.some(x => x.slot === 'delt_post'))) {
    const up = days.filter(d => d.items.some(x => ['pecs', 'dos', 'delt_ant'].includes(SLOTS[x.slot].m))).sort((a, b) => totSets(a) - totSets(b))[0];
    if (up) up.items.push({ ...I('delt_post', 2), prio: 1 });
  }
  // Durée : on retire des séries aux muscles non prioritaires (jamais sous 3 séries pour un mouvement de base,
  // ni sous 2 pour l'isolation) ; si ça ne suffit pas, la séance dure un peu plus
  days.forEach((d, i) => {
    let guard = 0;
    while (totSets(d) > budget[i] && guard++ < 30) {
      const cut = d.items.filter(x => !mains.includes(SLOTS[x.slot].m) && x.sets > (SLOTS[x.slot].c === 'compound' || BIG.includes(SLOTS[x.slot].m) ? 3 : 2)).sort((a, b) => b.sets - a.sets || d.items.indexOf(b) - d.items.indexOf(a))[0];
      if (!cut) break;
      cut.sets--;
    }
  });
}
const UPPER = ['pecs', 'dos', 'epaules', 'biceps', 'triceps'], LOWER = ['quads', 'ischios', 'fessiers', 'mollets'];
const prioList = p => (Array.isArray(p) ? p : p ? [p] : []).filter(k => PRIO[k]);
export function quizSplit(a) {
  const d = +a.days, pr = prioList(a.prio);
  if (d <= 2) return 'fb2';
  if (d === 3) return 'fb3';
  if (d === 4) return a.lvl === 'a' && a.dur >= 60 ? 'phul' : 'ul';
  if (d === 5) return 'ulppl';
  const up = pr.filter(k => UPPER.includes(k)).length, lo = pr.filter(k => LOWER.includes(k)).length;
  return up && up > lo && a.lvl !== 'b' ? 'arnold' : 'ppl6';
}
// Renvoie { id, split, days: [{ name: {fr,en,it}, items: [I] }] } prêt à copier
export function quizPlan(a, o = {}) {
  const id = quizSplit(a);
  const sp = SPLITS.find(s => s.id === (id === 'ppl6' ? 'ppl' : id));
  let days = sp.days.map(day => ({ name: { ...day.name }, items: day.items.map(x => ({ ...x })) }));
  // 6 jours : chaque jour du split est fait 2 fois (A puis B, pour varier les exercices)
  if (id === 'ppl6' || id === 'arnold') {
    const suf = k => n => Object.fromEntries(Object.entries(n).map(([l, v]) => [l, v + ' ' + k]));
    days = [...days.map(x => ({ name: suf('A')(x.name), items: x.items })), ...days.map(x => ({ name: suf('B')(x.name), items: x.items.map(y => ({ ...y })) }))];
  }
  // Objectif : force = charges lourdes sur les gros mouvements (v1.16) ; endurance musculaire = séries longues
  // et repos courts (v1.18, repère ACSM : plus de 15 reps, moins de 90 s de repos)
  const goal = a.goal === 't' ? 'e' : a.goal;
  const GOAL = { f: [[4, 6], [8, 12], [10, 15]], e: [[12, 15], [15, 20], [15, 25]] }[goal];
  const END_REST = [75, 60, 45];
  for (const day of days) {
    if (+a.dur <= 45) { day.items = day.items.slice(0, 5); day.items.forEach(x => { x.sets = Math.min(x.sets, 3); }); }
    else if (+a.dur >= 90) day.items.slice(0, 2).forEach(x => { x.sets = Math.min(5, x.sets + 1); });
  }
  if (!o.noPrio) applyPrio(days, prioList(a.prio), a.lvl, a.dur);
  for (const day of days) {
    // Objectif avant la règle débutant : un débutant en « force » garde 6-10 reps le temps d'apprendre les gestes
    if (GOAL) day.items.forEach(x => {
      const s = SLOTS[x.slot], k = s.max >= 20 || SMALL.includes(s.m) ? 2 : s.c === 'compound' || (!s.c && BIG.includes(s.m)) ? 0 : 1;
      [x.min, x.max] = GOAL[k];
      if (goal === 'e') x.rest = END_REST[k];
    });
    if (a.lvl === 'b') day.items.forEach(x => { if (x.min < 6) { x.min = 6; x.max = Math.max(x.max, 10); } });
  }
  return { id, split: sp, days };
}
// Séries par semaine et par muscle principal d'un créneau (pour l'écran de résultat)
export function weeklySlotSets(days) {
  const out = {};
  for (const d of days) for (const x of d.items) { const m = SLOTS[x.slot]?.m; if (m) out[m] = (out[m] || 0) + x.sets; }
  return out;
}

// ---- v1.99 : splits du créateur de l'appli (programmes de Valentin, exercices déjà choisis) ----
// `d` = contenu d'un code de partage « RG0: » : [exercice, séries, min, max, incrément, repos, superset, créneau,
// alternance, réglages de l'alternance, semaines par bloc]. Copié par payloadToProgram, comme un programme reçu.
export const CREATOR = [
  { id: 'arnold_x2', name: 'Arnold x2', f: 2,
    desc: T3('3 séances à faire 2 fois par semaine (6 séances)', '3 sessions, each done twice a week (6 sessions)', '3 sedute, ognuna 2 volte a settimana (6 sedute)'), days: [
      { name: T3('A - Pecs / Dos', 'A - Chest / Back', 'A - Pettorali / Dorso'), i: [
        ['incline_bench_smith', 3, 6, 10, 2.5, 150, 0],
        ['lat_pulldown_uni', 3, 8, 12, 2.5, 150, 0, null, ['pull_up'], [[3, 6, 10, 2.5, 150]]],
        ['bench_press', 2, 6, 10, 2.5, 150, 0, null, ['dips_chest'], [[2, 6, 10, 2.5, 150]]],
        ['machine_row_pron', 3, 8, 12, 2.5, 150, 0],
        ['cable_fly_incline', 2, 10, 15, 2.5, 90, 0],
        ['cable_row_neutral', 2, 8, 12, 2.5, null, 0],
        ['face_pull', 2, 12, 20, 2.5, 90, 0],
      ] },
      { name: T3('B - Épaules / Bras', 'B - Shoulders / Arms', 'B - Spalle / Braccia'), i: [
        ['db_shoulder_standing', 2, 6, 10, 2.5, 150, 0],
        ['cable_lateral_raise_uni', 4, 12, 20, 2.5, 90, 0],
        ['archer_pull', 3, 12, 20, 2.5, 90, 0],
        ['dips_triceps', 2, 6, 10, 2.5, 150, 0, null, ['overhead_ext'], [[2, 10, 15, 2.5, 150]]],
        ['incline_curl', 2, 10, 15, 2.5, 90, 0, null, ['bayesian_curl'], [[2, 10, 15, 2.5, 90]]],
        ['overhead_ext', 2, 10, 15, 2.5, 90, 0, null, ['pushdown_uni'], [[2, 10, 15, 2.5, 90]]],
        ['hammer_curl', 2, 10, 15, 2.5, 90, 0],
        ['crunch_machine', 3, 12, 20, 2.5, null, 0, null, ['crunch_decline'], [[3, 12, 20, 2.5, null]]],
      ] },
      { name: T3('C - Jambes', 'C - Legs', 'C - Gambe'), i: [
        ['hack_squat', 3, 6, 10, 5, 150, 0, null, ['leg_press_low'], [[3, 8, 12, 5, 150]]],
        ['back_extension_weighted', 3, 8, 12, 2.5, 150, 0],
        ['leg_extension', 3, 12, 15, 5, 90, 0],
        ['leg_curl_seated', 3, 10, 15, 5, 90, 0, null, ['leg_curl_lying'], [[3, 10, 15, 5, 90]]],
        ['hip_abduction', 3, 12, 20, 5, 90, 0],
        ['standing_calf', 4, 10, 15, 5, 90, 0, null, ['calf_press'], [[4, 10, 15, 5, 90]]],
        ['crunch_machine', 3, 12, 20, 2.5, 90, 0, null, ['hanging_leg_raise'], [[3, 10, 15, 2.5, 90]]],
      ] },
    ] },
  { id: 'arnold_x1', name: 'Arnold x1',
    desc: T3('3 séances à faire 1 fois par semaine, plus longues', '3 longer sessions, each done once a week', '3 sedute più lunghe, ognuna 1 volta a settimana'), days: [
      { name: T3('Pecs / Dos', 'Chest / Back', 'Pettorali / Dorso'), i: [
        ['incline_bench_smith', 4, 6, 10, 2.5, 150, 0],
        ['lat_pulldown_uni', 4, 8, 12, 2.5, 150, 0, null, ['pull_up'], [[4, 3, 6, 2.5, 150]], 5],
        ['bench_press', 3, 6, 10, 2.5, 150, 0, null, ['dips_chest'], [[3, 6, 10, 2.5, 150]], 5],
        ['machine_row_pron', 3, 8, 12, 2.5, 150, 0],
        ['pec_deck', 3, 10, 15, 2.5, 90, 0],
        ['cable_row_neutral', 3, 8, 12, 2.5, 150, 0],
        ['face_pull', 3, 12, 20, 2.5, 90, 0],
        ['standing_calf', 3, 10, 15, 5, 90, 0],
        ['hanging_leg_raise', 4, 10, 15, 2.5, 90, 0],
        ['cable_lateral_raise_uni', 2, 12, 20, 2.5, 90, 0],
      ] },
      { name: T3('Épaules / Bras', 'Shoulders / Arms', 'Spalle / Braccia'), i: [
        ['db_shoulder_standing', 3, 6, 10, 2.5, 150, 0],
        ['cable_lateral_raise_uni', 4, 12, 20, 2.5, 90, 1],
        ['archer_pull', 3, 12, 20, 2.5, 90, 0, null, ['rear_delt_machine'], [[3, 12, 20, 2.5, 90]], 5],
        ['dips_triceps', 3, 6, 10, 2.5, 150, 1, null, ['pushdown_rope'], [[3, 10, 15, 2.5, 90]], 5],
        ['incline_curl', 3, 10, 15, 2.5, 90, 0, null, ['bayesian_curl'], [[3, 10, 15, 2.5, 90]], 5],
        ['overhead_ext_uni', 3, 10, 15, 2.5, 90, 1],
        ['hammer_curl', 3, 10, 15, 2.5, 90, 0],
        ['crunch_machine', 3, 10, 15, 2.5, 90, 0, null, ['crunch_decline'], [[3, 10, 15, 2.5, 90]], 5],
        ['leg_curl_lying', 3, 10, 15, 5, 90, 0],
      ] },
      { name: T3('Jambes', 'Legs', 'Gambe'), i: [
        ['deadlift', 3, 5, 5, 2.5, 180, 0, null, ['back_extension_weighted'], [[3, 8, 12, 5, 150]], 12],
        ['hack_squat', 4, 6, 10, 5, 150, 0, null, ['leg_press_low'], [[4, 8, 12, 5, 150]], 5],
        ['leg_press_uni', 3, 8, 12, 5, 90, 0],
        ['leg_curl_seated', 4, 10, 15, 5, 90, 0],
        ['leg_extension', 3, 12, 15, 5, 90, 0],
        ['hip_abduction', 3, 12, 20, 5, 90, 0],
        ['standing_calf', 3, 10, 15, 5, 90, 0],
        ['crunch_machine', 3, 12, 20, 2.5, 90, 0, null, ['crunch_decline'], [[3, 12, 20, 2.5, 90]], 5],
        ['cable_lateral_raise_uni', 3, 12, 20, 2.5, 90, 0],
        ['archer_pull', 2, 12, 20, 2.5, 90, 0, null, ['rear_delt_machine'], [[2, 12, 20, 2.5, 90]], 5],
      ] },
    ] },
];
