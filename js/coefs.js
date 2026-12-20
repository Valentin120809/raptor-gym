// v1.57 : coefficient de chaque couple exercice × muscle (remplace le « ½ série » fixe des muscles secondaires).
//   1    = muscle cible principal de l'exercice
//   0,5  = synergiste majeur (il fait une vraie part du travail : biceps sur tractions, triceps sur développés et dips…)
//   0,25 = synergiste mineur (il aide sur une partie du mouvement : biceps sur rowing coudes écartés, delt. latéral sur un développé…)
//   0    = stabilisateur ou contribution négligeable (travail isométrique de maintien : lombaires sur rowing, abdos sur un développé…)
// Ce sont des ESTIMATIONS par rôle dans le mouvement (agoniste / synergiste / stabilisateur), pas des mesures : l'utilisateur
// peut en changer un à la main (Corps → Semaine → muscle). Seuls les muscles déjà listés pour l'exercice (data.js) reçoivent un coefficient.
// Les règles s'appliquent dans l'ordre : une règle plus bas écrase celle du dessus. Muscle principal sans règle = 1.
// Vérification : `node --experimental-default-type=module dev/coefcheck.mjs` (aucun muscle sans coefficient explicite).

export const COEF_STEPS = [0, 0.25, 0.5, 1];

const R = []; // [ids, { muscle: coefficient }]
const rule = (ids, c) => R.push([ids, c]);

// ===== Pecs : développés =====
rule(['bench_press', 'bench_press_paused', 'bench_press_smith', 'db_bench_press', 'db_bench_uni', 'db_bench_neutral', 'machine_chest_press', 'chest_press_uni'], { delt_ant: .5, triceps: .5 });
rule(['bench_press_wide'], { delt_ant: .5, triceps: .25 });                       // prise large : les triceps travaillent moins
rule(['incline_bench_press', 'incline_bench_smith', 'incline_db_press', 'incline_db_uni', 'incline_db_neutral', 'chest_press_incline', 'incline_bench_close'], { delt_ant: .5, triceps: .5 });
rule(['decline_bench_press', 'decline_bench_smith', 'db_bench_decline', 'chest_press_decline'], { delt_ant: .25, triceps: .5 }); // décliné : moins d'épaule
rule(['close_grip_bench', 'close_grip_smith'], { triceps: 1, pecs: .5, delt_ant: .25 });
// Écartés : les pecs travaillent bras presque tendus, l'épaule aide peu (plus en montant vers le haut)
rule(['cable_fly', 'pec_deck', 'db_fly', 'cable_fly_high_low', 'cable_fly_uni', 'db_fly_decline'], { delt_ant: .25 });
rule(['cable_fly_low_high', 'db_fly_incline', 'cable_fly_incline'], { delt_ant: .5 });
// Pompes
rule(['push_up', 'push_up_incline', 'push_up_decline', 'push_up_knees', 'push_up_weighted'], { triceps: .5, delt_ant: .5, dentele: .25 });
rule(['push_up_diamond'], { triceps: 1, pecs: .5, delt_ant: .5 });
// Dips : pecs / triceps selon l'inclinaison du buste ; version « entre deux bancs » = triceps
rule(['dips', 'dips_weighted', 'dips_assisted', 'dips_chest'], { pecs: 1, triceps: .5, delt_ant: .25 });
rule(['dips_triceps'], { triceps: 1, pecs: .5, delt_ant: .25 });
rule(['bench_dip', 'bench_dip_weighted'], { triceps: 1, pecs: .25, delt_ant: .25 });
rule(['db_pullover'], { pecs: 1, dos: 1, triceps: .25, dentele: .25 });
rule(['landmine_press', 'landmine_press_uni'], { delt_ant: 1, pecs: .5, triceps: .5, delt_lat: .25, dentele: .25, abdos: 0, obliques: 0 });

// ===== Épaules =====
rule(['ohp', 'ohp_seated', 'ohp_smith', 'db_shoulder_press', 'db_shoulder_uni', 'db_shoulder_standing', 'machine_shoulder_press', 'machine_shoulder_uni', 'arnold_press'], { delt_ant: 1, triceps: .5, delt_lat: .5, traps: .25, dentele: .25 });
rule(['push_press'], { delt_ant: 1, triceps: .5, delt_lat: .5, traps: .25, dentele: .25, quads: 0 }); // l'élan des jambes dure un instant : pas de série de quadriceps
rule(['front_raise', 'front_raise_cable', 'front_raise_uni'], { delt_ant: 1, pecs: .25 });
rule(['lateral_raise', 'lateral_raise_uni', 'lateral_raise_seated', 'cable_lateral_raise', 'cable_lateral_raise_uni', 'machine_lateral_raise'], { delt_lat: 1, traps: .25 });
rule(['upright_row', 'upright_row_cable', 'upright_row_db'], { delt_lat: 1, traps: 1, biceps: .25 });
rule(['rear_delt_fly', 'rear_delt_machine', 'rear_delt_cable', 'rear_delt_uni'], { delt_post: 1, rhomboides: .5, traps: .5, coiffe: .25 });
rule(['face_pull', 'face_pull_band'], { delt_post: 1, traps: .5, rhomboides: .5, coiffe: .5 }); // la rotation externe fait vraiment travailler la coiffe
rule(['band_pull_apart'], { delt_post: 1, rhomboides: .5, traps: .5, coiffe: .25 });
rule(['shrug', 'shrug_barbell', 'shrug_machine'], { traps: 1, avantbras: .25 });

// ===== Dos : tractions et tirages verticaux =====
rule(['pull_up', 'pull_up_weighted', 'pull_up_assisted', 'pull_up_neutral'], { dos: 1, biceps: .5, avantbras: .25, rhomboides: .25 });
rule(['pull_up_wide'], { dos: 1, biceps: .25, avantbras: .25, rhomboides: .25 });  // prise large : les biceps aident moins
rule(['chin_up', 'chin_up_weighted'], { dos: 1, biceps: .5, avantbras: .25, rhomboides: .25 }); // supination : biceps très actifs, mais la cible reste le dos
rule(['lat_pulldown', 'lat_pulldown_close', 'lat_pulldown_supi', 'lat_pulldown_uni'], { dos: 1, biceps: .5, rhomboides: .25 });
rule(['straight_arm_pulldown'], { dos: 1, triceps: .25 });

// ===== Dos : rowings =====
// Coudes près du corps / prise neutre ou supination / appui : les biceps aident (0,5), l'arrière d'épaule peu (0,25)
rule(['barbell_row', 'barbell_row_pendlay', 'barbell_row_supi', 'tbar_row', 'tbar_row_chest', 'db_row', 'db_row_chest', 'cable_row', 'cable_row_uni', 'machine_row', 'machine_row_uni'],
  { dos: 1, biceps: .5, traps: .5, delt_post: .25, rhomboides: .5, lombaires: 0 });
rule(['cable_row_neutral', 'machine_row_neutral'], { dos: 1, rhomboides: 1, traps: .5, biceps: .5, delt_post: .25 });
rule(['inverted_row'], { dos: 1, rhomboides: 1, biceps: .5, traps: .5, delt_post: .5 });
// Coudes écartés : dos du haut et arrière d'épaule, les biceps ne font presque rien (0,25)
rule(['cable_row_wide'], { dos: 1, rhomboides: 1, biceps: .25, traps: .5, delt_post: .5 });
rule(['machine_row_pron'], { rhomboides: 1, traps: 1, dos: .5, delt_post: .5, biceps: .25 });
rule(['archer_pull'], { delt_post: 1, rhomboides: .5, traps: .5, dos: .5, biceps: .25 });
rule(['scap_pull_up'], { rhomboides: 1, traps: 1, dos: .25 });

// ===== Chaîne postérieure =====
rule(['deadlift'], { ischios: 1, fessiers: 1, lombaires: .5, quads: .5, traps: .5, dos: .25, avantbras: .25 });
rule(['deadlift_sumo'], { fessiers: 1, quads: .5, ischios: .5, adducteurs: .5, lombaires: .5, traps: .5, dos: .25, avantbras: .25 });
rule(['deadlift_trapbar'], { quads: 1, fessiers: 1, ischios: .5, traps: .5, dos: .25, avantbras: .25 });
rule(['rack_pull'], { traps: 1, lombaires: 1, dos: .5, fessiers: .5, ischios: .25, avantbras: .25 });
rule(['rdl', 'rdl_db', 'rdl_smith'], { ischios: 1, fessiers: 1, lombaires: .5 });
rule(['rdl_uni'], { ischios: 1, fessiers: 1, lombaires: .5, moyen_fessier: .25, abdos: 0 });
rule(['good_morning', 'good_morning_smith'], { ischios: 1, lombaires: 1, fessiers: .5 });
rule(['back_extension', 'back_extension_weighted'], { lombaires: 1, fessiers: .5, ischios: .5 });
rule(['hip_thrust', 'hip_thrust_machine', 'hip_thrust_smith', 'hip_thrust_uni', 'glute_bridge', 'glute_bridge_uni', 'glute_bridge_barbell'], { fessiers: 1, ischios: .25 });
rule(['cable_glute_kickback'], { fessiers: 1, ischios: .25 });
rule(['nordic_curl'], { ischios: 1, fessiers: 0 });
rule(['kb_swing', 'kb_swing_uni'], { fessiers: 1, ischios: 1, lombaires: .25, avantbras: 0 });

// ===== Jambes =====
rule(['squat', 'squat_box', 'squat_paused', 'squat_smith'], { quads: 1, fessiers: 1, adducteurs: .5, lombaires: 0 });
rule(['squat_wide'], { quads: 1, fessiers: 1, adducteurs: 1, lombaires: 0 });
rule(['front_squat', 'front_squat_smith'], { quads: 1, fessiers: .5, adducteurs: .25, abdos: 0 });
rule(['hack_squat'], { quads: 1, fessiers: .5, adducteurs: .25 });
rule(['hack_squat_narrow'], { quads: 1, fessiers: .25, adducteurs: .25 });
rule(['goblet_squat', 'goblet_squat_kb'], { quads: 1, fessiers: .5, adducteurs: .25, abdos: 0 });
rule(['leg_press', 'leg_press_uni'], { quads: 1, fessiers: .5, adducteurs: .25 });
rule(['leg_press_high'], { fessiers: 1, quads: 1, ischios: .25, adducteurs: .5 });
rule(['leg_press_low'], { quads: 1, fessiers: .25, adducteurs: .25 });
rule(['bulgarian_split_squat', 'bulgarian_barbell', 'bulgarian_smith'], { quads: 1, fessiers: 1, moyen_fessier: .25, adducteurs: .25 });
rule(['lunge', 'lunge_static', 'lunge_reverse', 'lunge_barbell'], { quads: 1, fessiers: 1, adducteurs: .25 });
rule(['lunge_lateral'], { quads: 1, adducteurs: 1, fessiers: .5, moyen_fessier: .25 });
rule(['step_up', 'step_up_barbell'], { quads: 1, fessiers: 1, moyen_fessier: .25, adducteurs: 0 });
rule(['pistol_squat'], { quads: 1, fessiers: 1, moyen_fessier: .25, adducteurs: 0, abdos: 0 });
rule(['sissy_squat', 'leg_extension', 'leg_extension_uni'], { quads: 1 });
rule(['leg_curl', 'leg_curl_seated', 'leg_curl_lying', 'leg_curl_uni'], { ischios: 1, mollets: .25 });
rule(['standing_calf', 'seated_calf', 'standing_calf_uni', 'calf_press', 'standing_calf_smith', 'seated_calf_uni', 'tibialis_raise', 'tibialis_raise_weighted'], {});
rule(['hip_abduction'], { moyen_fessier: 1, fessiers: .5 });
rule(['hip_abduction_cable', 'side_lying_abduction', 'side_lying_abduction_band', 'band_lateral_walk', 'clamshell'], { moyen_fessier: 1, fessiers: .25 });
rule(['hip_adduction', 'hip_adduction_cable'], { adducteurs: 1 });
rule(['copenhagen_plank'], { adducteurs: 1, obliques: .5, abdos: .25 });

// ===== Bras =====
rule(['barbell_curl', 'barbell_curl_ez', 'db_curl', 'db_curl_alt', 'preacher_curl', 'preacher_curl_db', 'preacher_curl_machine', 'preacher_curl_ez', 'incline_curl', 'cable_curl', 'cable_curl_uni', 'bayesian_curl'], { biceps: 1, avantbras: .25 });
rule(['concentration_curl', 'spider_curl'], { biceps: 1 });
rule(['hammer_curl', 'hammer_curl_rope', 'hammer_curl_uni'], { biceps: 1, avantbras: .5 });
rule(['reverse_curl', 'reverse_curl_ez'], { avantbras: 1, biceps: .5 });
rule(['wrist_curl', 'wrist_curl_db', 'reverse_wrist_curl'], { avantbras: 1 });
rule(['farmer_walk'], { avantbras: 1, traps: .5, abdos: 0, quads: 0, obliques: 0 });
rule(['pushdown', 'pushdown_rope', 'pushdown_uni', 'pushdown_supi', 'overhead_ext', 'overhead_ext_db', 'overhead_ext_db_uni', 'overhead_ext_uni', 'skull_crusher', 'skull_crusher_ez', 'skull_crusher_db', 'db_kickback', 'db_kickback_cable'], { triceps: 1 });

// ===== Tronc =====
rule(['cable_crunch', 'crunch', 'crunch_decline', 'crunch_machine'], { abdos: 1 });
rule(['hanging_leg_raise', 'hanging_knee_raise', 'captain_chair_raise'], { abdos: 1, flechisseurs: .5, obliques: .25 });
rule(['lying_leg_raise'], { abdos: 1, flechisseurs: .5 });
rule(['dead_bug'], { abdos: 1, obliques: .25, flechisseurs: .25 });
rule(['plank', 'plank_weighted'], { abdos: 1, obliques: .25, delt_ant: 0 });
rule(['side_plank'], { obliques: 1, abdos: .25, moyen_fessier: .5, fessiers: 0, delt_ant: 0 });
rule(['ab_wheel'], { abdos: 1, obliques: .25, dos: .25, delt_ant: 0 });
rule(['russian_twist', 'russian_twist_weighted', 'cable_crunch_kneeling_oblique'], { obliques: 1, abdos: .5 });
rule(['pallof_press'], { obliques: 1, abdos: .25 });
rule(['cable_woodchop'], { obliques: 1, abdos: .5, delt_ant: 0 });
rule(['side_bend', 'side_bend_cable'], { obliques: 1, lombaires: .25 });
rule(['bicycle_crunch'], { obliques: 1, abdos: 1, flechisseurs: .25 });
rule(['cable_knee_drive', 'band_knee_drive'], { flechisseurs: 1, abdos: .5 });

// ===== Coiffe, dentelé, cou =====
rule(['cable_external_rotation', 'db_external_rotation', 'band_external_rotation'], { coiffe: 1, delt_post: .25 });
rule(['cable_internal_rotation'], { coiffe: 1, pecs: .25 });
rule(['scap_push_up'], { dentele: 1, pecs: 0 });
rule(['serratus_punch'], { dentele: 1, pecs: .25, delt_ant: .25 });
rule(['neck_flexion'], { cou: 1 });
rule(['neck_extension', 'neck_lateral'], { cou: 1, traps: .25 });

// Calcule e.coef (muscle → coefficient) pour chaque exercice de la liste ; renvoie les (exercice, muscle) sans règle (contrôle).
export function buildCoefs(EXERCISES) {
  const gaps = [];
  for (const e of EXERCISES) {
    const c = {};
    e.primaryMuscles.forEach(m => { c[m] = 1; });
    e.secondaryMuscles.forEach(m => { c[m] = undefined; });
    const listed = new Set([...e.primaryMuscles, ...e.secondaryMuscles]);
    for (const [ids, rc] of R) if (ids.includes(e.id)) for (const [m, v] of Object.entries(rc)) if (listed.has(m)) c[m] = v;
    for (const m of e.secondaryMuscles) if (c[m] === undefined) { c[m] = .5; gaps.push(`${e.id}:${m}`); } // sans règle : l'ancien ½
    e.coef = c;
  }
  return gaps;
}
