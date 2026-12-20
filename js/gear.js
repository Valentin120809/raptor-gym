// v1.18 : matériel de l'utilisateur. Le choix est enregistré dans settings.gear :
// absent = pas encore demandé (tout est proposé), ['gym'] = salle de sport (tout), sinon la liste de ce qu'il a.
// Le poids du corps au sol est toujours possible.
const T3 = (fr, en, it) => ({ fr, en, it });

// Ordre d'affichage ; ic = nom de l'icône dans app.js
export const GEAR = {
  gym: { ic: 'gGym', name: T3('Salle de sport', 'Gym', 'Palestra'), sub: T3('Tout le matériel : machines, poulies, barres…', 'Everything: machines, cables, bars…', 'Tutto: macchine, cavi, bilancieri…') },
  db: { ic: 'gDb', name: T3('Haltères', 'Dumbbells', 'Manubri') },
  bb: { ic: 'gBb', name: T3('Barre et disques', 'Barbell and plates', 'Bilanciere e dischi') },
  rack: { ic: 'gRack', name: T3('Rack (support de barre)', 'Rack (barbell stand)', 'Rack (supporto bilanciere)') },
  bench: { ic: 'gBench', name: T3('Banc de musculation', 'Weight bench', 'Panca') },
  pull: { ic: 'gPull', name: T3('Barre de traction', 'Pull-up bar', 'Sbarra per trazioni') },
  dip: { ic: 'gDip', name: T3('Barres à dips', 'Dip bars', 'Parallele per dip') },
  band: { ic: 'gBand', name: T3('Élastiques', 'Resistance bands', 'Elastici') },
  kb: { ic: 'gKb', name: T3('Kettlebell', 'Kettlebell', 'Kettlebell') },
  ez: { ic: 'gEz', name: T3('Barre EZ', 'EZ bar', 'Bilanciere EZ') },
  cable: { ic: 'gCable', name: T3('Poulie', 'Cable pulley', 'Cavo / carrucola') },
};
export const GEAR_KEYS = Object.keys(GEAR);

// Matériel nécessaire selon la catégorie de l'exercice (tableau = l'un ou l'autre suffit)
const BASE = { barbell: 'bb', dumbbell: 'db', ezbar: 'ez', kettlebell: 'kb', band: 'band', cable: 'cable', machine: 'gym', smith: 'gym', plate: ['bb', 'db'], bodyweight: null };
// Besoins en plus, exercice par exercice
const RACK = ['squat', 'front_squat', 'squat_box', 'squat_paused', 'squat_wide', 'bench_press', 'incline_bench_press', 'close_grip_bench', 'decline_bench_press',
  'bench_press_wide', 'bench_press_paused', 'incline_bench_close', 'ohp', 'ohp_seated', 'push_press', 'good_morning', 'bulgarian_barbell', 'lunge_barbell', 'step_up_barbell', 'rack_pull'];
const BENCH = ['bench_press', 'incline_bench_press', 'close_grip_bench', 'decline_bench_press', 'bench_press_wide', 'bench_press_paused', 'incline_bench_close', 'ohp_seated',
  'skull_crusher', 'skull_crusher_ez', 'skull_crusher_db', 'preacher_curl', 'preacher_curl_db', 'preacher_curl_ez', 'hip_thrust', 'step_up_barbell',
  'db_bench_press', 'incline_db_press', 'db_fly', 'db_pullover', 'db_bench_uni', 'db_bench_neutral', 'db_bench_decline', 'incline_db_uni', 'incline_db_neutral',
  'db_fly_incline', 'db_fly_decline', 'db_row_chest', 'incline_curl', 'spider_curl', 'crunch_decline'];
const PULL = ['pull_up', 'chin_up', 'pull_up_weighted', 'pull_up_neutral', 'pull_up_wide', 'chin_up_weighted', 'hanging_leg_raise', 'hanging_knee_raise', 'scap_pull_up'];
const DIP = ['dips', 'dips_weighted', 'dips_chest', 'dips_triceps'];
const GYM = ['back_extension', 'back_extension_weighted', 'deadlift_trapbar'];
const EXTRA = {};
const add = (ids, need) => ids.forEach(id => { (EXTRA[id] = EXTRA[id] || []).push(need); });
add(RACK, 'rack'); add(BENCH, 'bench'); add(PULL, 'pull'); add(DIP, 'dip'); add(GYM, 'gym');
add(['inverted_row'], ['rack', 'dip', 'pull']); // une barre basse : rack, barres à dips ou barre de traction posée bas

// Liste des besoins d'un exercice
export function needsOf(e) {
  if (!e) return [];
  const b = BASE[e.equipment];
  return [...(b ? [b] : []), ...(EXTRA[e.id] || [])];
}
// L'utilisateur peut-il faire cet exercice avec son matériel ?
export function gearOk(gear, e) {
  if (!Array.isArray(gear) || !gear.length || gear.includes('gym')) return true;
  return needsOf(e).every(n => Array.isArray(n) ? n.some(x => gear.includes(x)) : gear.includes(n));
}
export const gearLimited = gear => Array.isArray(gear) && gear.length > 0 && !gear.includes('gym');
// Ancien choix du questionnaire (v1.16, par programme) → liste de matériel
export const LEGACY_EQ = { home: ['db', 'bb', 'rack', 'bench', 'ez', 'kb', 'band', 'pull', 'dip'], body: ['band', 'pull', 'dip'] };
