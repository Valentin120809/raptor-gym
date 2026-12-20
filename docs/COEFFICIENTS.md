# Coefficients exercice × muscle (1.57)

Avant la 1.57 : muscle principal d'un exercice = 1 série, muscle secondaire = ½ série, pour tous les exercices.
Depuis la 1.57 : chaque couple exercice × muscle a son coefficient (table dans `js/coefs.js`, posée sur `ex.coef` par `buildCoefs`).

| Coefficient | Rôle | Exemple |
|---|---|---|
| 1 | muscle cible (série **directe**) | pecs sur développé couché |
| 0,5 | synergiste majeur | biceps sur tractions et tirages, triceps sur développés |
| 0,25 | synergiste mineur | biceps sur rowing coudes écartés et tirage archer |
| 0 | stabilisateur ou négligeable | biceps sur face pull, lombaires sur rowing |

Ce sont des **estimations par rôle dans le mouvement** (agoniste, synergiste, stabilisateur), pas des mesures. Rien n'est sourcé par étude : l'utilisateur peut changer chaque coefficient (Corps → Semaine → toucher un muscle → toucher le coefficient ; stocké dans `settings.coef = { exId: { muscle: valeur } }`, valeurs 0, 0,25, 0,5 ou 1).

## Où ça sert
- `E.muscleVolume` : séries faites pondérées (`w`) et directes (`d`) ; `E.muscleSets` = `w`.
- `E.programVolume` / `E.programTargets` : objectifs de la semaine (après le « / ») avec la même logique, fréquence du programme comprise.
- `E.weekProgress(done, targets, min, dDone, dTarget)` : ajoute `dDone` / `dTarget` par muscle.
- Écran Corps : liste des muscles (pondéré, et en dessous « dir. fait/prévu »), panneau du muscle choisi, feuille du muscle (prévu et fait, coefficient et séries pondérées de chaque exercice), fiche exercice (coefficient à côté du rôle), fiche du muscle (Anatomie), statistiques, récupération par muscle.
- Exercice sans table (perso, importé) : ancien repère, principal 1, secondaire ½.

## Ajouter un exercice
Ajouter son id dans une règle de `js/coefs.js` (ou une nouvelle `rule([...], { muscle: coef })`), puis `node --experimental-default-type=module dev/coefcheck.mjs` : il refuse tout muscle listé sans règle explicite, toute valeur hors 0 / 0,25 / 0,5 / 1 et tout exercice sans muscle à 1. `--table` affiche la matrice, `--diff` les changements par rapport à l'ancien ½.

## Changements par rapport à l'ancien calcul, muscle par muscle
(`ancien → nouveau (nombre d'exercices) : ids` ; l'ancien = 1 pour un muscle principal, 0,5 pour un secondaire)

## Cou (cou) : 3 exercices, 0 changés, 3 inchangés

## Trapèzes (traps) : 46 exercices, 12 changés, 34 inchangés
  0.5 → 0.25 (11) : ohp, lateral_raise, ohp_seated, ohp_smith, lateral_raise_uni, cable_lateral_raise, cable_lateral_raise_uni, machine_lateral_raise, lateral_raise_seated, neck_extension, neck_lateral
  1 → 0.5 (1) : farmer_walk

## Épaule avant (deltoïde antérieur) (delt_ant) : 65 exercices, 25 changés, 40 inchangés
  0.5 → 0.25 (20) : cable_fly, pec_deck, dips, close_grip_bench, decline_bench_press, db_fly, decline_bench_smith, db_bench_decline, cable_fly_high_low, cable_fly_uni, chest_press_decline, db_fly_decline, dips_weighted, dips_assisted, dips_chest, dips_triceps, bench_dip, close_grip_smith, bench_dip_weighted, serratus_punch
  0.5 → 0 (5) : plank, side_plank, ab_wheel, cable_woodchop, plank_weighted

## Épaule côté (deltoïde latéral) (delt_lat) : 21 exercices, 2 changés, 19 inchangés
  0.5 → 0.25 (2) : landmine_press, landmine_press_uni

## Épaule arrière (deltoïde postérieur) (delt_post) : 27 exercices, 16 changés, 11 inchangés
  0.5 → 0.25 (16) : barbell_row, db_row, cable_row, tbar_row, machine_row, barbell_row_pendlay, barbell_row_supi, db_row_chest, cable_row_uni, machine_row_uni, cable_row_neutral, machine_row_neutral, tbar_row_chest, cable_external_rotation, db_external_rotation, band_external_rotation

## Coiffe des rotateurs (coiffe) : 11 exercices, 5 changés, 6 inchangés
  0.5 → 0.25 (5) : rear_delt_fly, rear_delt_machine, rear_delt_cable, rear_delt_uni, band_pull_apart

## Pectoraux (pecs) : 53 exercices, 11 changés, 42 inchangés
  1 → 0.5 (3) : push_up_diamond, landmine_press, landmine_press_uni
  0.5 → 0.25 (7) : front_raise, front_raise_cable, front_raise_uni, bench_dip, bench_dip_weighted, cable_internal_rotation, serratus_punch
  0.5 → 0 (1) : scap_push_up

## Dentelé antérieur (dentele) : 19 exercices, 17 changés, 2 inchangés
  0.5 → 0.25 (17) : push_up, ohp, db_shoulder_press, db_pullover, push_up_decline, push_up_knees, push_up_weighted, arnold_press, machine_shoulder_press, landmine_press, ohp_seated, ohp_smith, push_press, db_shoulder_uni, db_shoulder_standing, machine_shoulder_uni, landmine_press_uni

## Grand dorsal (dos) : 36 exercices, 6 changés, 30 inchangés
  0.5 → 0.25 (5) : deadlift, deadlift_sumo, deadlift_trapbar, ab_wheel, scap_pull_up
  1 → 0.5 (1) : rack_pull

## Rhomboïdes (rhomboides) : 36 exercices, 12 changés, 24 inchangés
  0.5 → 0.25 (11) : pull_up, lat_pulldown, chin_up, pull_up_weighted, pull_up_assisted, pull_up_neutral, pull_up_wide, chin_up_weighted, lat_pulldown_close, lat_pulldown_supi, lat_pulldown_uni
  1 → 0.5 (1) : band_pull_apart

## Lombaires (lombaires) : 25 exercices, 15 changés, 10 inchangés
  0.5 → 0 (10) : barbell_row, squat, tbar_row, barbell_row_pendlay, barbell_row_supi, tbar_row_chest, squat_box, squat_paused, squat_smith, squat_wide
  1 → 0.5 (1) : deadlift
  0.5 → 0.25 (4) : kb_swing, kb_swing_uni, side_bend, side_bend_cable

## Biceps (biceps) : 50 exercices, 11 changés, 39 inchangés
  1 → 0.5 (4) : chin_up, chin_up_weighted, reverse_curl, reverse_curl_ez
  0.5 → 0.25 (7) : pull_up_wide, cable_row_wide, machine_row_pron, archer_pull, upright_row, upright_row_cable, upright_row_db

## Triceps (triceps) : 62 exercices, 6 changés, 56 inchangés
  1 → 0.5 (3) : dips, dips_weighted, dips_assisted
  0.5 → 0.25 (3) : db_pullover, bench_press_wide, straight_arm_pulldown

## Avant-bras (avantbras) : 37 exercices, 31 changés, 6 inchangés
  0.5 → 0.25 (26) : pull_up, deadlift, shrug, barbell_curl, db_curl, preacher_curl, chin_up, pull_up_weighted, pull_up_assisted, pull_up_neutral, pull_up_wide, chin_up_weighted, deadlift_sumo, rack_pull, deadlift_trapbar, shrug_barbell, shrug_machine, incline_curl, cable_curl, barbell_curl_ez, db_curl_alt, preacher_curl_db, preacher_curl_machine, preacher_curl_ez, cable_curl_uni, bayesian_curl
  1 → 0.5 (3) : hammer_curl, hammer_curl_rope, hammer_curl_uni
  0.5 → 0 (2) : kb_swing, kb_swing_uni

## Abdominaux (abdos) : 31 exercices, 12 changés, 19 inchangés
  0.5 → 0 (9) : front_squat, landmine_press, landmine_press_uni, farmer_walk, goblet_squat, pistol_squat, front_squat_smith, goblet_squat_kb, rdl_uni
  0.5 → 0.25 (3) : copenhagen_plank, side_plank, pallof_press

## Obliques (obliques) : 20 exercices, 10 changés, 10 inchangés
  0.5 → 0.25 (7) : hanging_leg_raise, plank, ab_wheel, dead_bug, hanging_knee_raise, captain_chair_raise, plank_weighted
  0.5 → 0 (3) : landmine_press, landmine_press_uni, farmer_walk

## Fléchisseurs de hanche (flechisseurs) : 8 exercices, 2 changés, 6 inchangés
  0.5 → 0.25 (2) : dead_bug, bicycle_crunch

## Fessiers (fessiers) : 56 exercices, 14 changés, 42 inchangés
  1 → 0.5 (5) : leg_press, goblet_squat, leg_press_uni, lunge_lateral, goblet_squat_kb
  0.5 → 0.25 (7) : leg_press_low, hack_squat_narrow, hip_abduction_cable, side_lying_abduction, side_lying_abduction_band, band_lateral_walk, clamshell
  0.5 → 0 (2) : nordic_curl, side_plank

## Moyen fessier (moyen_fessier) : 15 exercices, 8 changés, 7 inchangés
  0.5 → 0.25 (8) : bulgarian_split_squat, step_up, pistol_squat, bulgarian_barbell, bulgarian_smith, lunge_lateral, step_up_barbell, rdl_uni

## Quadriceps (quads) : 34 exercices, 3 changés, 31 inchangés
  1 → 0.5 (1) : deadlift_sumo
  0.5 → 0 (2) : push_press, farmer_walk

## Adducteurs (adducteurs) : 30 exercices, 19 changés, 11 inchangés
  0.5 → 0.25 (16) : front_squat, leg_press, bulgarian_split_squat, lunge, hack_squat, goblet_squat, front_squat_smith, leg_press_uni, leg_press_low, hack_squat_narrow, bulgarian_barbell, bulgarian_smith, lunge_static, lunge_reverse, lunge_barbell, goblet_squat_kb
  0.5 → 0 (3) : step_up, pistol_squat, step_up_barbell

## Ischio-jambiers (ischios) : 28 exercices, 12 changés, 16 inchangés
  0.5 → 0.25 (10) : hip_thrust, rack_pull, leg_press_high, glute_bridge, cable_glute_kickback, hip_thrust_machine, hip_thrust_smith, hip_thrust_uni, glute_bridge_uni, glute_bridge_barbell
  1 → 0.5 (2) : deadlift_sumo, deadlift_trapbar

## Mollets (mollets) : 10 exercices, 4 changés, 6 inchangés
  0.5 → 0.25 (4) : leg_curl, leg_curl_seated, leg_curl_lying, leg_curl_uni

## Tibial antérieur (tibial) : 2 exercices, 0 changés, 2 inchangés
OK : 250 exercices, 725 couples exercice × muscle
