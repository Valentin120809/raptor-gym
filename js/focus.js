// Accent d'un exercice : la portion du muscle qu'il fait le plus travailler.
// Seulement quand c'est prouvé ou solide. Niveaux : 'grow' = mesuré sur la prise de muscle (IRM, échographie),
// 'emg' = mesuré sur l'activité électrique du muscle, 'anat' = découle de l'anatomie (trajet du muscle).
// Rien pour le grand fessier (haut/bas : hip thrust et squat le font grossir pareil, Plotkin 2023),
// ni pour « l'intérieur des pecs », « le bas des abdos » ou « le pic du biceps » (pas de preuve).
// m = muscle concerné ; short = précision courte pour les listes ; why = explication [fr, en, it].

const F3 = a => ({ fr: a[0], en: a[1], it: a[2] });
const D = (m, lvl, label, short, why, ids) => ({ m, lvl, label: F3(label), short: F3(short), why: F3(why), ids });

export const FOCUS = {
  pec_upper: D('pecs', 'emg',
    ['Haut des pectoraux (faisceau claviculaire)', 'Upper chest (clavicular head)', 'Parte alta del petto (fascio clavicolare)'],
    ['haut', 'upper', 'alto'],
    ['Les bras montent vers l’avant : la partie du pec attachée à la clavicule travaille plus qu’à plat.', 'Your arms travel up and forward: the part of the pec attached to the collarbone works harder than on a flat bench.', 'Le braccia salgono in avanti: la parte del pettorale attaccata alla clavicola lavora più che in piano.'],
    ['incline_bench_press', 'incline_db_press', 'incline_bench_smith', 'incline_db_uni', 'incline_db_neutral', 'chest_press_incline', 'incline_bench_close', 'db_fly_incline', 'cable_fly_incline', 'cable_fly_low_high', 'push_up_decline']),
  pec_mid: D('pecs', 'emg',
    ['Milieu et bas des pectoraux (faisceau sterno-costal)', 'Mid and lower chest (sternocostal head)', 'Parte centrale e bassa del petto (fascio sternocostale)'],
    ['milieu-bas', 'mid-lower', 'centro-basso'],
    ['À plat, c’est la plus grande partie du pec, attachée au sternum et aux côtes, qui travaille le plus.', 'On a flat bench, the largest part of the pec, attached to the breastbone and ribs, does most of the work.', 'In piano lavora soprattutto la parte più grande del pettorale, attaccata allo sterno e alle costole.'],
    ['bench_press', 'db_bench_press', 'machine_chest_press', 'bench_press_wide', 'bench_press_paused', 'bench_press_smith', 'db_bench_uni', 'db_bench_neutral', 'chest_press_uni', 'db_fly', 'cable_fly', 'cable_fly_uni', 'pec_deck', 'push_up', 'push_up_knees', 'push_up_weighted']),
  pec_low: D('pecs', 'emg',
    ['Bas des pectoraux', 'Lower chest', 'Parte bassa del petto'],
    ['bas', 'lower', 'basso'],
    ['Les bras descendent vers le bas du corps : le bas du pec travaille un peu plus qu’à plat (écart faible).', 'Your arms travel down toward your hips: the lower pec works a little more than on a flat bench (small difference).', 'Le braccia scendono verso il basso: la parte bassa del pettorale lavora un po’ più che in piano (differenza piccola).'],
    ['decline_bench_press', 'decline_bench_smith', 'db_bench_decline', 'chest_press_decline', 'db_fly_decline', 'cable_fly_high_low', 'push_up_incline', 'dips', 'dips_weighted', 'dips_assisted', 'dips_chest']),
  back_lats: D('dos', 'anat',
    ['Largeur du dos (forme en V)', 'Back width (V shape)', 'Ampiezza della schiena (forma a V)'],
    ['largeur', 'width', 'ampiezza'],
    ['Les coudes descendent le long du corps : c’est le geste du grand dorsal, le muscle qui donne la forme en V.', 'Your elbows come down close to your body: that is the lats’ movement, the muscle behind the V shape.', 'I gomiti scendono lungo il corpo: è il movimento del gran dorsale, il muscolo della forma a V.'],
    ['pull_up', 'lat_pulldown', 'pull_up_weighted', 'pull_up_assisted', 'pull_up_neutral', 'pull_up_wide', 'lat_pulldown_close', 'lat_pulldown_supi', 'lat_pulldown_uni', 'chin_up', 'chin_up_weighted', 'straight_arm_pulldown', 'db_row']),
  back_upper: D('rhomboides', 'anat',
    ['Haut du dos (rhomboïdes, trapèzes moyens, arrière d’épaule)', 'Upper back (rhomboids, mid traps, rear delts)', 'Parte alta della schiena (romboidi, trapezio medio, deltoide posteriore)'],
    ['haut du dos', 'upper back', 'alta'],
    ['Les coudes s’écartent du corps en tirant : ce sont surtout les muscles entre les omoplates et l’arrière d’épaule qui travaillent, le grand dorsal moins.', 'Your elbows flare out as you pull: the muscles between your shoulder blades and the rear delts do most of the work, the lats less.', 'I gomiti si allargano mentre tiri: lavorano soprattutto i muscoli tra le scapole e il deltoide posteriore, meno il gran dorsale.'],
    ['cable_row_wide', 'inverted_row']),
  tri_long: D('triceps', 'grow',
    ['Longue portion du triceps', 'Triceps long head', 'Capo lungo del tricipite'],
    ['longue portion', 'long head', 'capo lungo'],
    ['Bras au-dessus de la tête, la longue portion (attachée à l’omoplate) est étirée. En 12 semaines, le triceps a plus grossi qu’avec les extensions bras le long du corps, surtout cette portion, même avec moins de poids.', 'With your arms overhead the long head (attached to the shoulder blade) is stretched. Over 12 weeks the triceps grew more than with pushdowns, especially this head, even with less weight.', 'Con le braccia sopra la testa il capo lungo (attaccato alla scapola) è allungato. In 12 settimane il tricipite è cresciuto più che con le spinte in basso, soprattutto questo capo, anche con meno peso.'],
    ['overhead_ext', 'overhead_ext_db', 'overhead_ext_db_uni', 'overhead_ext_uni']),
  bi_long: D('biceps', 'anat',
    ['Biceps en position étirée (surtout la longue portion)', 'Biceps in a stretched position (mostly the long head)', 'Bicipite in allungamento (soprattutto il capo lungo)'],
    ['étiré', 'stretched', 'allungato'],
    ['Le bras passe derrière le corps : la longue portion, attachée au-dessus de l’épaule, est plus étirée. Logique, mais pas encore mesuré sur la prise de muscle.', 'Your arm is behind your body: the long head, attached above the shoulder, is more stretched. Makes sense, but not yet measured on muscle growth.', 'Il braccio è dietro il corpo: il capo lungo, attaccato sopra la spalla, è più allungato. Logico, ma non ancora misurato sulla crescita.'],
    ['incline_curl', 'bayesian_curl']),
  bi_brach: D('biceps', 'anat',
    ['Brachial et brachio-radial', 'Brachialis and brachioradialis', 'Brachiale e brachioradiale'],
    ['brachial', 'brachialis', 'brachiale'],
    ['Pouce vers le haut ou paume vers le bas, le biceps tire moins (il sert aussi à tourner la paume vers le haut) : le brachial, sous le biceps, et le brachio-radial, sur l’avant-bras, prennent le relais.', 'Thumb up or palm down, the biceps pulls less (it also turns the palm up): the brachialis, under the biceps, and the brachioradialis, on the forearm, take over.', 'Pollice in su o palmo in giù, il bicipite tira meno (serve anche a girare il palmo in su): subentrano il brachiale, sotto il bicipite, e il brachioradiale, sull’avambraccio.'],
    ['hammer_curl', 'hammer_curl_rope', 'hammer_curl_uni', 'reverse_curl', 'reverse_curl_ez']),
  quad_rf: D('quads', 'grow',
    ['Droit fémoral (le quadriceps qui passe par la hanche)', 'Rectus femoris (the quad that crosses the hip)', 'Retto femorale (il quadricipite che passa dall’anca)'],
    ['droit fémoral', 'rectus femoris', 'retto femorale'],
    ['Le squat et la presse le font très peu grossir, car il se raccourcit côté hanche pendant qu’il s’allonge côté genou. Ici la hanche reste tendue : il travaille à fond.', 'Squats and leg presses barely grow it, because it shortens at the hip while it lengthens at the knee. Here the hip stays straight, so it works fully.', 'Squat e pressa lo fanno crescere pochissimo, perché si accorcia all’anca mentre si allunga al ginocchio. Qui l’anca resta distesa: lavora al massimo.'],
    ['leg_extension', 'leg_extension_uni', 'sissy_squat']),
  quad_vasti: D('quads', 'grow',
    ['Vastes (les 3 quadriceps qui ne passent que par le genou)', 'Vasti (the 3 quads that only cross the knee)', 'Vasti (i 3 quadricipiti che passano solo dal ginocchio)'],
    ['vastes', 'vasti', 'vasti'],
    ['En 10 semaines de squat, les vastes, les adducteurs et le grand fessier ont grossi, mais pas le droit fémoral : ajoute du leg extension pour lui.', 'After 10 weeks of squats the vasti, adductors and glutes grew, but not the rectus femoris: add leg extensions for it.', 'Dopo 10 settimane di squat sono cresciuti vasti, adduttori e grande gluteo, ma non il retto femorale: aggiungi la leg extension.'],
    ['squat', 'squat_box', 'squat_paused', 'squat_smith', 'front_squat', 'front_squat_smith', 'hack_squat', 'hack_squat_narrow', 'leg_press', 'leg_press_uni', 'leg_press_low', 'goblet_squat', 'goblet_squat_kb']),
  ham_hip: D('ischios', 'grow',
    ['Ischios qui passent par la hanche (semi-tendineux, semi-membraneux, longue portion du biceps fémoral)', 'Hamstrings that cross the hip (semitendinosus, semimembranosus, biceps femoris long head)', 'Ischiocrurali che passano dall’anca (semitendinoso, semimembranoso, capo lungo del bicipite femorale)'],
    ['hanche pliée', 'hip flexed', 'anca flessa'],
    ['Assis, la hanche pliée étire ces ischios. En 12 semaines, le volume des ischios a pris 14 % contre 9 % au leg curl allongé.', 'Seated, the bent hip stretches these hamstrings. Over 12 weeks hamstring volume rose 14% versus 9% with lying leg curls.', 'Da seduto, l’anca flessa allunga questi ischiocrurali. In 12 settimane il loro volume è salito del 14% contro il 9% da sdraiato.'],
    ['leg_curl_seated']),
  ham_hinge: D('ischios', 'grow',
    ['Longue portion du biceps fémoral et semi-membraneux', 'Biceps femoris long head and semimembranosus', 'Capo lungo del bicipite femorale e semimembranoso'],
    ['côté hanche', 'hip side', 'lato anca'],
    ['Les mouvements de hanche (buste qui se penche, jambes presque tendues) font surtout grossir ces deux ischios, mesuré à l’IRM sur l’extension de hanche à 45°, un geste proche.', 'Hip-hinge movements (torso tipping forward, legs nearly straight) mostly grow these two hamstrings, measured by MRI on the 45° hip extension, a similar movement.', 'I movimenti d’anca (busto che si piega, gambe quasi tese) fanno crescere soprattutto questi due ischiocrurali, misurato con la risonanza sull’estensione d’anca a 45°, un gesto simile.'],
    ['rdl', 'rdl_db', 'rdl_uni', 'rdl_smith', 'good_morning', 'good_morning_smith']),
  ham_nordic: D('ischios', 'grow',
    ['Semi-tendineux et courte portion du biceps fémoral', 'Semitendinosus and biceps femoris short head', 'Semitendinoso e capo breve del bicipite femorale'],
    ['semi-tendineux', 'semitendinosus', 'semitendinoso'],
    ['En 10 semaines, le nordic curl a surtout fait grossir ces deux muscles (mesuré à l’IRM).', 'Over 10 weeks the Nordic curl mostly grew these two muscles (measured by MRI).', 'In 10 settimane il nordic curl ha fatto crescere soprattutto questi due muscoli (misurato con la risonanza).'],
    ['nordic_curl']),
  calf_sol: D('mollets', 'anat',
    ['Soléaire', 'Soleus', 'Soleo'],
    ['soléaire', 'soleus', 'soleo'],
    ['Genou plié, les jumeaux (gastrocnémien, qui passent aussi par le genou) sont relâchés : c’est le soléaire, en dessous, qui fait le travail.', 'With your knee bent, the gastrocnemius (which also crosses the knee) is slack: the soleus underneath does the work.', 'Con il ginocchio piegato i gemelli (gastrocnemio, che passa anche dal ginocchio) sono rilassati: lavora il soleo, sotto.'],
    ['seated_calf', 'seated_calf_uni']),
  calf_gas: D('mollets', 'anat',
    ['Jumeaux (gastrocnémien) et soléaire', 'Gastrocnemius and soleus', 'Gemelli (gastrocnemio) e soleo'],
    ['jumeaux', 'gastrocnemius', 'gemelli'],
    ['Genou tendu, les jumeaux, la partie visible du mollet, sont étirés et travaillent à fond avec le soléaire.', 'With your knee straight, the gastrocnemius, the visible part of the calf, is stretched and works fully along with the soleus.', 'Con il ginocchio teso i gemelli, la parte visibile del polpaccio, sono allungati e lavorano a fondo insieme al soleo.'],
    ['standing_calf', 'standing_calf_uni', 'calf_press', 'standing_calf_smith']),
};

export function applyFocus(EXERCISES) {
  for (const [k, f] of Object.entries(FOCUS)) for (const id of f.ids) {
    const e = EXERCISES.find(x => x.id === id);
    if (!e) throw new Error('accent : exercice inconnu ' + id);
    if (e.focus) throw new Error('accent : deux accents pour ' + id);
    if (!e.primaryMuscles.includes(f.m)) throw new Error(`accent : ${id} n'a pas ${f.m} en muscle principal`);
    e.focus = k;
  }
}
