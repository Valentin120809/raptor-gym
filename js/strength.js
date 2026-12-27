// v1.86, complété en 1.87 : repères de force par exercice, pour les niveaux Débutant, Novice, Intermédiaire, Avancé, Élite.
// Source unique pour que les muscles soient comparables : strengthlevel.com, tables « By Bodyweight » (relevées le 27 déc. 2026).
// Là-bas : débutant = plus fort que 5 % des pratiquants, novice 20 %, intermédiaire 50 %, avancé 80 %, élite 95 % (données déclarées par les utilisateurs).
// m = homme (moyenne des lignes 160 et 170 lb, soit environ 75 kg), f = femme (130 et 140 lb, environ 61 kg). Haltères : poids d'UN haltère.
// k absent = 1RM estimé ÷ poids de corps ; 'bw' = poids du corps + lest ; 'reps' = répétitions ; 'sec' = secondes ; 'hand' = poids par main ÷ poids de corps.
// frac = part du poids du corps soulevée (pour convertir un lest en répétitions). est = repère moins fiable (affiché « ≈ »).
export const SL = {
  bench_press: { m: [0.685, 0.927, 1.224, 1.558, 1.915], f: [0.311, 0.515, 0.778, 1.1, 1.456] },
  incline_bench_press: { m: [0.603, 0.818, 1.076, 1.373, 1.688], f: [0.241, 0.415, 0.648, 0.937, 1.256] },
  db_bench_press: { m: [0.233, 0.352, 0.5, 0.676, 0.867], f: [0.111, 0.2, 0.311, 0.456, 0.619], est: true },
  incline_db_press: { m: [0.264, 0.364, 0.491, 0.633, 0.788], f: [0.126, 0.204, 0.307, 0.433, 0.574], est: true },
  machine_chest_press: { m: [0.479, 0.764, 1.13, 1.567, 2.048], f: [0.178, 0.348, 0.589, 0.893, 1.237], est: true },
  pec_deck: { m: [0.518, 0.782, 1.115, 1.509, 1.942], f: [0.211, 0.378, 0.607, 0.893, 1.215], est: true },
  barbell_row: { m: [0.582, 0.818, 1.1, 1.43, 1.785], f: [0.296, 0.474, 0.704, 0.978, 1.278] },
  tbar_row: { m: [0.458, 0.706, 1.027, 1.403, 1.818], f: [0.244, 0.437, 0.696, 1.019, 1.378] },
  db_row: { m: [0.233, 0.367, 0.536, 0.742, 0.97], f: [0.144, 0.233, 0.348, 0.481, 0.63], est: true },
  lat_pulldown: { m: [0.591, 0.812, 1.079, 1.385, 1.712], f: [0.378, 0.544, 0.752, 0.993, 1.259], est: true },
  cable_row: { m: [0.585, 0.818, 1.1, 1.43, 1.785], f: [0.352, 0.526, 0.748, 1.015, 1.304], est: true },
  machine_row: { m: [0.576, 0.897, 1.309, 1.803, 2.345], f: [0.341, 0.559, 0.844, 1.189, 1.574], est: true },
  ohp: { m: [0.4, 0.567, 0.776, 1.015, 1.279], f: [0.207, 0.337, 0.504, 0.711, 0.937] },
  db_shoulder_press: { m: [0.182, 0.276, 0.394, 0.53, 0.682], f: [0.1, 0.159, 0.241, 0.337, 0.444], est: true },
  machine_shoulder_press: { m: [0.352, 0.606, 0.952, 1.376, 1.845], f: [0.126, 0.274, 0.493, 0.77, 1.096], est: true },
  lateral_raise: { m: [0.064, 0.124, 0.209, 0.315, 0.442], f: [0.052, 0.093, 0.144, 0.211, 0.285], est: true },
  rear_delt_fly: { m: [0.039, 0.109, 0.218, 0.367, 0.542], f: [0.044, 0.089, 0.159, 0.248, 0.344], est: true },
  rear_delt_machine: { m: [0.355, 0.567, 0.836, 1.161, 1.521], f: [0.174, 0.304, 0.478, 0.689, 0.926], est: true },
  shrug_barbell: { m: [0.63, 1.033, 1.558, 2.194, 2.9], f: [0.285, 0.589, 1.022, 1.574, 2.215], est: true },
  shrug: { m: [0.2, 0.352, 0.552, 0.797, 1.076], f: [0.107, 0.222, 0.389, 0.604, 0.852], est: true },
  barbell_curl: { m: [0.267, 0.406, 0.585, 0.797, 1.03], f: [0.13, 0.237, 0.381, 0.567, 0.778], est: true },
  barbell_curl_ez: { m: [0.309, 0.436, 0.591, 0.767, 0.958], f: [0.185, 0.285, 0.419, 0.57, 0.741], est: true },
  db_curl: { m: [0.1, 0.176, 0.279, 0.406, 0.548], f: [0.063, 0.122, 0.196, 0.293, 0.4], est: true },
  hammer_curl: { m: [0.127, 0.203, 0.3, 0.415, 0.539], f: [0.078, 0.13, 0.196, 0.278, 0.367], est: true },
  preacher_curl: { m: [0.252, 0.388, 0.567, 0.776, 1.006], f: [0.141, 0.248, 0.389, 0.563, 0.756], est: true },
  pushdown: { m: [0.264, 0.452, 0.709, 1.018, 1.367], f: [0.148, 0.281, 0.467, 0.696, 0.967], est: true },
  pushdown_rope: { m: [0.209, 0.37, 0.582, 0.842, 1.136], f: [0.133, 0.244, 0.396, 0.581, 0.8], est: true },
  skull_crusher: { m: [0.242, 0.373, 0.539, 0.742, 0.964], f: [0.115, 0.207, 0.33, 0.485, 0.656], est: true },
  wrist_curl: { m: [0.085, 0.261, 0.548, 0.942, 1.418], f: [0.026, 0.141, 0.37, 0.704, 1.13], est: true },
  cable_crunch: { m: [0.318, 0.552, 0.867, 1.248, 1.679], f: [0.256, 0.47, 0.77, 1.144, 1.567], est: true },
  squat: { m: [0.915, 1.248, 1.658, 2.118, 2.615], f: [0.53, 0.819, 1.193, 1.637, 2.122] },
  front_squat: { m: [0.724, 0.991, 1.309, 1.679, 2.07], f: [0.511, 0.722, 0.989, 1.296, 1.63] },
  hack_squat: { m: [0.773, 1.267, 1.924, 2.709, 3.588], f: [0.404, 0.83, 1.444, 2.222, 3.126], est: true },
  leg_press: { m: [1.324, 2.009, 2.882, 3.909, 5.033], f: [0.815, 1.448, 2.311, 3.37, 4.567], est: true },
  leg_extension: { m: [0.6, 0.918, 1.324, 1.806, 2.333], f: [0.363, 0.626, 0.978, 1.411, 1.896], est: true },
  deadlift: { m: [1.097, 1.479, 1.945, 2.476, 3.039], f: [0.667, 1, 1.419, 1.915, 2.459] },
  rdl: { m: [0.797, 1.136, 1.561, 2.055, 2.588], f: [0.511, 0.77, 1.1, 1.485, 1.907] },
  leg_curl_seated: { m: [0.488, 0.739, 1.058, 1.436, 1.852], f: [0.315, 0.515, 0.778, 1.096, 1.448], est: true },
  leg_curl_lying: { m: [0.373, 0.576, 0.839, 1.145, 1.488], f: [0.248, 0.404, 0.6, 0.837, 1.1], est: true },
  hip_thrust: { m: [0.673, 1.176, 1.855, 2.685, 3.621], f: [0.581, 1.037, 1.652, 2.411, 3.27] },
  standing_calf: { m: [0.591, 1.091, 1.785, 2.642, 3.618], f: [0.352, 0.774, 1.396, 2.2, 3.137], est: true },
  seated_calf: { m: [0.379, 0.712, 1.176, 1.758, 2.418], f: [0.233, 0.556, 1.041, 1.674, 2.422], est: true },
  hip_abduction: { m: [0.476, 0.8, 1.224, 1.739, 2.318], f: [0.433, 0.733, 1.133, 1.619, 2.167], est: true },
  hip_adduction: { m: [0.515, 0.861, 1.318, 1.873, 2.494], f: [0.367, 0.659, 1.056, 1.541, 2.093], est: true },
  decline_bench_press: { m: [0.697, 0.964, 1.291, 1.667, 2.073], f: [0.311, 0.53, 0.822, 1.178, 1.574] },
  close_grip_bench: { m: [0.667, 0.888, 1.148, 1.448, 1.764], f: [0.337, 0.522, 0.759, 1.041, 1.348] },
  bench_press_smith: { m: [0.655, 0.897, 1.191, 1.524, 1.885], f: [0.27, 0.463, 0.719, 1.03, 1.378], est: true },
  cable_fly: { m: [0.094, 0.236, 0.452, 0.739, 1.079], f: [0.056, 0.148, 0.289, 0.478, 0.7], est: true },
  db_fly: { m: [0.097, 0.182, 0.297, 0.439, 0.606], f: [0.063, 0.115, 0.189, 0.278, 0.381], est: true },
  db_pullover: { m: [0.179, 0.291, 0.442, 0.621, 0.824], f: [0.115, 0.189, 0.296, 0.426, 0.57], est: true },
  straight_arm_pulldown: { m: [0.239, 0.424, 0.679, 0.988, 1.339], f: [0.178, 0.311, 0.489, 0.711, 0.959], est: true },
  db_row_chest: { m: [0.173, 0.297, 0.464, 0.67, 0.9], f: [0.119, 0.211, 0.333, 0.489, 0.663], est: true },
  barbell_row_pendlay: { m: [0.652, 0.873, 1.136, 1.433, 1.755], f: [0.415, 0.596, 0.815, 1.074, 1.352] },
  face_pull: { m: [0.188, 0.358, 0.591, 0.885, 1.221], f: [0.174, 0.322, 0.526, 0.778, 1.067], est: true },
  rear_delt_cable: { m: [0.033, 0.121, 0.279, 0.5, 0.77], f: [0.044, 0.115, 0.219, 0.356, 0.515], est: true },
  ohp_seated: { m: [0.43, 0.627, 0.876, 1.164, 1.479], f: [0.159, 0.304, 0.5, 0.748, 1.033] },
  push_press: { m: [0.518, 0.73, 0.988, 1.288, 1.606], f: [0.367, 0.522, 0.719, 0.941, 1.181] },
  arnold_press: { m: [0.127, 0.206, 0.306, 0.427, 0.567], f: [0.093, 0.137, 0.196, 0.27, 0.344], est: true },
  front_raise: { m: [0.052, 0.118, 0.218, 0.342, 0.494], f: [0.044, 0.089, 0.152, 0.233, 0.322], est: true },
  landmine_press: { m: [0.239, 0.439, 0.709, 1.052, 1.433], f: [0.137, 0.267, 0.452, 0.685, 0.948], est: true },
  upright_row: { m: [0.279, 0.479, 0.742, 1.061, 1.418], f: [0.185, 0.315, 0.485, 0.696, 0.933], est: true },
  upright_row_cable: { m: [0.27, 0.497, 0.806, 1.191, 1.627], f: [0.163, 0.33, 0.563, 0.863, 1.207], est: true },
  upright_row_db: { m: [0.091, 0.182, 0.306, 0.467, 0.648], f: [0.089, 0.144, 0.211, 0.3, 0.393], est: true },
  machine_lateral_raise: { m: [0.306, 0.5, 0.758, 1.064, 1.409], f: [0.133, 0.259, 0.43, 0.644, 0.889], est: true },
  cable_lateral_raise: { m: [0.036, 0.1, 0.203, 0.339, 0.506], f: [0.033, 0.085, 0.167, 0.278, 0.404], est: true },
  shrug_machine: { m: [0.727, 1.209, 1.842, 2.615, 3.473], f: [0.322, 0.737, 1.352, 2.159, 3.1], est: true },
  cable_curl: { m: [0.239, 0.418, 0.652, 0.939, 1.258], f: [0.122, 0.241, 0.404, 0.611, 0.844], est: true },
  cable_curl_uni: { m: [0.082, 0.182, 0.33, 0.521, 0.739], f: [0.048, 0.115, 0.219, 0.356, 0.515], est: true },
  incline_curl: { m: [0.118, 0.176, 0.248, 0.333, 0.424], f: [0.081, 0.126, 0.181, 0.248, 0.315], est: true },
  concentration_curl: { m: [0.112, 0.182, 0.273, 0.385, 0.509], f: [0.081, 0.13, 0.196, 0.278, 0.37], est: true },
  preacher_curl_machine: { m: [0.312, 0.494, 0.727, 1.006, 1.315], f: [0.141, 0.259, 0.422, 0.626, 0.856], est: true },
  reverse_curl: { m: [0.185, 0.321, 0.5, 0.721, 0.973], f: [0.115, 0.211, 0.344, 0.507, 0.696], est: true },
  reverse_wrist_curl: { m: [0.033, 0.188, 0.488, 0.924, 1.47], f: [0.022, 0.13, 0.352, 0.674, 1.085], est: true },
  wrist_curl_db: { m: [0.091, 0.194, 0.339, 0.53, 0.745], f: [0.048, 0.122, 0.241, 0.4, 0.585], est: true },
  overhead_ext: { m: [0.173, 0.324, 0.536, 0.803, 1.109], f: [0.093, 0.193, 0.341, 0.522, 0.737], est: true },
  overhead_ext_db: { m: [0.07, 0.152, 0.27, 0.418, 0.594], f: [0.056, 0.107, 0.185, 0.281, 0.393], est: true },
  skull_crusher_db: { m: [0.079, 0.152, 0.258, 0.391, 0.539], f: [0.048, 0.107, 0.193, 0.3, 0.422], est: true },
  db_kickback: { m: [0.058, 0.127, 0.23, 0.361, 0.512], f: [0.063, 0.107, 0.167, 0.233, 0.315], est: true },
  pushdown_supi: { m: [0.176, 0.358, 0.609, 0.933, 1.306], f: [0.107, 0.244, 0.452, 0.715, 1.03], est: true },
  squat_box: { m: [1.012, 1.433, 1.948, 2.545, 3.194], f: [0.622, 0.952, 1.378, 1.878, 2.426] },
  squat_smith: { m: [0.697, 1.042, 1.485, 2.006, 2.57], f: [0.359, 0.633, 1, 1.448, 1.952], est: true },
  goblet_squat: { m: [0.194, 0.336, 0.527, 0.764, 1.03], f: [0.167, 0.278, 0.426, 0.607, 0.807], est: true },
  bulgarian_split_squat: { m: [0.158, 0.27, 0.418, 0.6, 0.803], f: [0.115, 0.207, 0.333, 0.489, 0.667], est: true },
  lunge: { m: [0.115, 0.224, 0.379, 0.57, 0.791], f: [0.093, 0.181, 0.3, 0.459, 0.637], est: true },
  lunge_barbell: { m: [0.406, 0.676, 1.03, 1.458, 1.939], f: [0.322, 0.533, 0.811, 1.144, 1.519], est: true },
  deadlift_trapbar: { m: [1.233, 1.627, 2.106, 2.639, 3.209], f: [0.793, 1.122, 1.53, 1.996, 2.5] },
  deadlift_sumo: { m: [1.264, 1.688, 2.197, 2.77, 3.382], f: [0.781, 1.115, 1.533, 2.011, 2.53] },
  rack_pull: { m: [1.227, 1.724, 2.333, 3.039, 3.797], f: [0.87, 1.274, 1.785, 2.385, 3.033] },
  good_morning: { m: [0.348, 0.636, 1.036, 1.53, 2.091], f: [0.259, 0.463, 0.737, 1.074, 1.456], est: true },
  rdl_db: { m: [0.227, 0.37, 0.548, 0.77, 1.009], f: [0.17, 0.289, 0.444, 0.637, 0.848], est: true },
  cable_glute_kickback: { m: [0.076, 0.276, 0.621, 1.106, 1.7], f: [0.093, 0.233, 0.448, 0.733, 1.074], est: true },
  glute_bridge_barbell: { m: [0.494, 0.979, 1.661, 2.53, 3.524], f: [0.415, 0.863, 1.5, 2.307, 3.244], est: true },
  calf_press: { m: [1.012, 1.676, 2.552, 3.615, 4.8], f: [0.652, 1.248, 2.074, 3.119, 4.311], est: true },
  standing_calf_uni: { m: [0.109, 0.252, 0.467, 0.739, 1.061], f: [0.085, 0.196, 0.356, 0.563, 0.804], est: true },
  crunch_machine: { m: [0.358, 0.621, 0.976, 1.409, 1.897], f: [0.215, 0.411, 0.681, 1.022, 1.407], est: true },
  side_bend: { m: [0.109, 0.248, 0.452, 0.721, 1.033], f: [0.115, 0.207, 0.33, 0.485, 0.656], est: true },
  cable_woodchop: { m: [0.094, 0.242, 0.47, 0.776, 1.142], f: [0.093, 0.189, 0.326, 0.507, 0.715], est: true },
  cable_external_rotation: { m: [0.006, 0.088, 0.267, 0.548, 0.909], f: [0.026, 0.104, 0.233, 0.419, 0.644], est: true },
  db_external_rotation: { m: [0.018, 0.094, 0.227, 0.421, 0.667], f: [0.026, 0.085, 0.185, 0.319, 0.478], est: true },
  neck_flexion: { m: [0.024, 0.139, 0.367, 0.703, 1.127], f: [0.019, 0.13, 0.352, 0.681, 1.096], est: true },
  neck_extension: { m: [0.027, 0.152, 0.388, 0.73, 1.158], f: [0.044, 0.115, 0.23, 0.378, 0.556], est: true },
  // Poids du corps + lest : r = (ton poids + lest) × 1RM estimé ÷ ton poids
  pull_up: { k: 'bw', m: [0.97, 1.185, 1.43, 1.697, 1.979], f: [0.741, 0.926, 1.141, 1.381, 1.63] },
  chin_up: { k: 'bw', m: [0.994, 1.2, 1.439, 1.7, 1.967], f: [0.833, 0.993, 1.163, 1.352, 1.544] },
  dips: { k: 'bw', m: [1.042, 1.327, 1.661, 2.027, 2.415], f: [0.756, 0.996, 1.281, 1.607, 1.952] },
  // Répétitions d'affilée au poids du corps (0,5 = « moins de 1 » dans la source : 1 rep suffit pour Débutant)
  push_up: { k: 'reps', m: [5.5, 20, 39.5, 62, 86.5], f: [0.5, 7, 18, 31.5, 47], est: true },
  push_up_diamond: { k: 'reps', m: [1.5, 11, 24, 38, 53.5], f: [0.5, 5.5, 13, 23, 33], est: true },
  bench_dip: { k: 'reps', m: [0.8, 13.5, 31, 51.5, 74], f: [0.5, 9, 19.5, 32, 45.5], est: true },
  inverted_row: { k: 'reps', m: [0.5, 8.5, 20, 33, 47], f: [0.5, 6, 13, 21, 30], est: true },
  pistol_squat: { k: 'reps', m: [0.5, 5, 13, 23.5, 34.5], f: [0.5, 2.5, 9, 16, 23.5], est: true },
  sissy_squat: { k: 'reps', m: [0.5, 8, 21, 37.5, 55.5], f: [0.5, 5.5, 16, 28.5, 42.5], est: true },
  nordic_curl: { k: 'reps', m: [0.5, 1, 10, 19.5, 30.5], f: [0.5, 4, 13.5, 25, 38], est: true },
  glute_bridge: { k: 'reps', m: [0.5, 13, 39, 71, 107.5], f: [0.5, 11, 33.5, 61, 92], est: true },
  back_extension: { k: 'reps', m: [4.5, 15, 30, 46.5, 64.5], f: [5.5, 14, 24.5, 36.5, 49.5], est: true },
  crunch: { k: 'reps', m: [2, 22, 50.5, 84.5, 123], f: [0.5, 15, 42, 76, 115], est: true },
  crunch_decline: { k: 'reps', m: [0.5, 12.5, 29, 48.5, 70], f: [0.5, 10.6, 24.6, 41.2, 59.5], est: true },
  hanging_leg_raise: { k: 'reps', m: [0.8, 8.5, 17, 28, 39.5], f: [0.5, 7, 14, 23.5, 33.5], est: true },
  hanging_knee_raise: { k: 'reps', m: [0.5, 9, 21, 35, 50.5], f: [0.5, 7, 16.5, 27.5, 40], est: true },
  lying_leg_raise: { k: 'reps', m: [0.5, 12, 30.5, 52, 76.5], f: [0.5, 9, 26.5, 47, 70], est: true },
  ab_wheel: { k: 'reps', m: [0.5, 7, 21, 37.5, 56], f: [0.5, 5.5, 14, 26, 38.5], est: true },
  bicycle_crunch: { k: 'reps', m: [0.5, 14.5, 39, 69, 102.5], f: [0.5, 13.5, 36.5, 65, 96.5], est: true },
  side_lying_abduction: { k: 'reps', m: [0.5, 12, 33.5, 58.5, 86.5], f: [0.5, 10.5, 26, 44, 64], est: true },
  // Porté en marchant : poids par main, sans tenir compte de la durée
  farmer_walk: { k: 'hand', m: [0.112, 0.252, 0.461, 0.733, 1.052], f: [0.063, 0.167, 0.326, 0.533, 0.781], est: true },
  // Gainage : planche, percentiles 20, 50 et 80 mesurés chez 471 étudiants (Strand 2014, PMC4096102) ; 5 et 95 prolongés par Claude.
  plank: { k: 'sec', m: [50, 79, 110, 157, 235], f: [28, 48, 72, 108, 170], est: true },
  // Planche latérale : moyenne 83 s, écart-type 35 s, hommes et femmes ensemble (McGill 1999, cité par doi 10.1186/2045-709X-20-12), convertis en percentiles.
  side_plank: { k: 'sec', m: [25, 54, 83, 112, 141], f: [25, 54, 83, 112, 141], est: true },
};
// ===== Variantes sans table à elles : repère d'un mouvement proche, toujours « ≈ » =====
const like = (from, ids, q = 1, extra = {}) => ids.forEach(id => { const s = SL[from], x = v => Math.round(v * q * 1000) / 1000; SL[id] = { ...s, m: s.m.map(x), f: s.f.map(x), est: true, ...extra }; });
like('bench_press', ['bench_press_wide', 'bench_press_paused']);
like('incline_bench_press', ['incline_bench_smith', 'incline_bench_close']);
like('decline_bench_press', ['decline_bench_smith']);
like('close_grip_bench', ['close_grip_smith']);
like('db_bench_press', ['db_bench_uni', 'db_bench_neutral', 'db_bench_decline']);
like('incline_db_press', ['incline_db_uni', 'incline_db_neutral']);
like('machine_chest_press', ['chest_press_incline', 'chest_press_decline']);
like('cable_fly', ['cable_fly_low_high', 'cable_fly_high_low', 'cable_fly_incline']);
like('db_fly', ['db_fly_incline', 'db_fly_decline']);
like('barbell_row', ['barbell_row_supi']); like('tbar_row', ['tbar_row_chest']);
like('lat_pulldown', ['lat_pulldown_close', 'lat_pulldown_supi']);
like('cable_row', ['cable_row_wide', 'cable_row_neutral']); like('machine_row', ['machine_row_neutral', 'machine_row_pron']);
like('ohp_seated', ['ohp_smith']); like('db_shoulder_press', ['db_shoulder_uni', 'db_shoulder_standing']);
like('front_raise', ['front_raise_uni']); like('front_raise', ['front_raise_cable'], 1.5); // les deux bras sur une seule charge
like('lateral_raise', ['lateral_raise_uni', 'lateral_raise_seated']); like('cable_lateral_raise', ['cable_lateral_raise_uni']);
like('rear_delt_fly', ['rear_delt_uni']);
like('db_curl', ['db_curl_alt']); like('preacher_curl', ['preacher_curl_ez']); like('concentration_curl', ['preacher_curl_db', 'spider_curl']);
like('cable_curl', ['hammer_curl_rope']); like('cable_curl_uni', ['bayesian_curl']); like('hammer_curl', ['hammer_curl_uni']); like('reverse_curl', ['reverse_curl_ez']);
like('skull_crusher', ['skull_crusher_ez']); like('db_kickback', ['db_kickback_cable']);
like('squat', ['squat_paused', 'squat_wide']); like('front_squat', ['front_squat_smith']); like('goblet_squat', ['goblet_squat_kb']);
like('hack_squat', ['hack_squat_narrow']); like('leg_press', ['leg_press_high', 'leg_press_low']);
like('lunge', ['lunge_static', 'lunge_reverse', 'lunge_lateral', 'step_up']); like('lunge_barbell', ['bulgarian_barbell', 'bulgarian_smith', 'step_up_barbell']);
like('leg_curl_seated', ['leg_curl']); like('rdl', ['rdl_smith']); like('rdl_db', ['rdl_uni']); like('good_morning', ['good_morning_smith']);
like('hip_thrust', ['hip_thrust_machine', 'hip_thrust_smith']); like('goblet_squat', ['kb_swing']); like('goblet_squat', ['kb_swing_uni'], 0.5);
like('standing_calf', ['standing_calf_smith']);
like('side_bend', ['side_bend_cable']); like('cable_woodchop', ['pallof_press', 'cable_crunch_kneeling_oblique']);
like('cable_woodchop', ['russian_twist_weighted'], 0.5); like('neck_extension', ['neck_lateral']);
like('cable_external_rotation', ['cable_internal_rotation'], 1.4); // la rotation interne est environ 1,4 fois plus forte que l'externe
// Un seul côté sur machine ou poulie : la moitié du repère à deux côtés
[['machine_chest_press', 'chest_press_uni'], ['cable_fly', 'cable_fly_uni'], ['lat_pulldown', 'lat_pulldown_uni'], ['cable_row', 'cable_row_uni'], ['machine_row', 'machine_row_uni'],
  ['face_pull', 'archer_pull'], ['machine_shoulder_press', 'machine_shoulder_uni'], ['landmine_press', 'landmine_press_uni'], ['pushdown', 'pushdown_uni'], ['overhead_ext', 'overhead_ext_uni'],
  ['overhead_ext_db', 'overhead_ext_db_uni'], ['leg_press', 'leg_press_uni'], ['leg_extension', 'leg_extension_uni'], ['leg_curl_seated', 'leg_curl_uni'], ['seated_calf', 'seated_calf_uni'],
  ['hip_abduction', 'hip_abduction_cable'], ['hip_adduction', 'hip_adduction_cable']].forEach(([a, b]) => like(a, [b], 0.5));
// Muscles profonds sans aucune table : ordre de grandeur seulement
like('cable_fly', ['serratus_punch'], 0.5); like('cable_glute_kickback', ['cable_knee_drive']); like('standing_calf_uni', ['tibialis_raise_weighted'], 0.5);
// Tractions et dips
like('pull_up', ['pull_up_weighted', 'pull_up_wide']); like('chin_up', ['chin_up_weighted', 'pull_up_neutral']); like('dips', ['dips_weighted', 'dips_chest', 'dips_triceps']);
SL.pull_up_weighted.est = SL.chin_up_weighted.est = SL.dips_weighted.est = false;
like('pull_up', ['pull_up_assisted']); like('dips', ['dips_assisted']);
// Pompes : part du poids du corps soulevée 0,64 (normales), 0,74 (pieds surélevés), 0,55 (mains surélevées), 0,49 (genoux) : Ebben 2011.
// Même effort total qu'une pompe normale → nombre de reps équivalent.
SL.push_up.frac = 0.64;
const pushAs = f => v => Math.max(0.5, Math.round(10 * 30 * ((1 + v / 30) * 0.64 / f - 1)) / 10);
[['push_up_decline', 0.74], ['push_up_incline', 0.55], ['push_up_knees', 0.49]].forEach(([id, f]) => { const s = SL.push_up; SL[id] = { ...s, m: s.m.map(pushAs(f)), f: s.f.map(pushAs(f)), frac: f }; });
like('push_up', ['push_up_weighted']); like('bench_dip', ['bench_dip_weighted'], 1, { frac: 0.7 }); like('back_extension', ['back_extension_weighted'], 1, { frac: 0.6 });
like('push_up', ['scap_push_up']); like('inverted_row', ['scap_pull_up']); like('hanging_knee_raise', ['captain_chair_raise']); like('lying_leg_raise', ['dead_bug']);
like('bicycle_crunch', ['russian_twist']); like('glute_bridge', ['glute_bridge_uni', 'hip_thrust_uni'], 0.5);
SL.tibialis_raise = { k: 'reps', m: [3.5, 14, 30, 48, 68], f: [0.5, 8, 22, 38, 56], est: true }; // la moitié des mollets au poids du corps
like('plank', ['plank_weighted']);
// Sans repère honnête possible : exercices à l'élastique (résistance inconnue) et planche de Copenhague (aucune norme trouvée)
export const SL_NONE = ['band_pull_apart', 'face_pull_band', 'side_lying_abduction_band', 'band_lateral_walk', 'clamshell', 'band_external_rotation', 'band_knee_drive', 'copenhagen_plank'];
// Les 5 mouvements de l'écran « Niveau de force »
export const SL_MAIN = ['bench_press', 'squat', 'deadlift', 'ohp', 'barbell_row'];
