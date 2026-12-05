// Données de Raptor Gym : muscles, matériel, exercices, splits, aliments

export const MUSCLES = {
  pecs: { fr: 'Pectoraux', en: 'Chest', it: 'Pettorali' },
  dos: { fr: 'Dos', en: 'Back', it: 'Dorso' },
  traps: { fr: 'Trapèzes', en: 'Traps', it: 'Trapezi' },
  lombaires: { fr: 'Lombaires', en: 'Lower back', it: 'Lombari' },
  epaules: { fr: 'Épaules', en: 'Shoulders', it: 'Spalle' },
  biceps: { fr: 'Biceps', en: 'Biceps', it: 'Bicipiti' },
  triceps: { fr: 'Triceps', en: 'Triceps', it: 'Tricipiti' },
  avantbras: { fr: 'Avant-bras', en: 'Forearms', it: 'Avambracci' },
  abdos: { fr: 'Abdominaux', en: 'Abs', it: 'Addominali' },
  quads: { fr: 'Quadriceps', en: 'Quads', it: 'Quadricipiti' },
  ischios: { fr: 'Ischio-jambiers', en: 'Hamstrings', it: 'Femorali' },
  fessiers: { fr: 'Fessiers', en: 'Glutes', it: 'Glutei' },
  adducteurs: { fr: 'Adducteurs', en: 'Adductors', it: 'Adduttori' },
  mollets: { fr: 'Mollets', en: 'Calves', it: 'Polpacci' },
};

export const EQUIPMENT = {
  barbell: { fr: 'Barre', en: 'Barbell', it: 'Bilanciere' },
  dumbbell: { fr: 'Haltères', en: 'Dumbbells', it: 'Manubri' },
  cable: { fr: 'Poulie', en: 'Cable', it: 'Cavi' },
  machine: { fr: 'Machine', en: 'Machine', it: 'Macchina' },
  bodyweight: { fr: 'Poids du corps', en: 'Bodyweight', it: 'Corpo libero' },
  smith: { fr: 'Smith machine', en: 'Smith machine', it: 'Multipower' },
  ezbar: { fr: 'Barre EZ', en: 'EZ bar', it: 'Bilanciere EZ' },
  kettlebell: { fr: 'Kettlebell', en: 'Kettlebell', it: 'Kettlebell' },
  band: { fr: 'Élastique', en: 'Resistance band', it: 'Elastico' },
  plate: { fr: 'Disque', en: 'Weight plate', it: 'Disco' },
};

const C = [3, 1, 1, 0]; // tempo polyarticulaire
const I = [2, 0, 1, 1]; // tempo isolation

function X(id, fr, en, it, eq, cat, region, pm, sm, ins, mis, tempo) {
  return {
    id, name: { fr, en, it }, equipment: eq, category: cat, bodyRegion: region,
    primaryMuscles: pm, secondaryMuscles: sm,
    instructions: { fr: ins }, commonMistakes: { fr: mis },
    tempo: tempo || (cat === 'compound' ? C : I),
    videoQuery: en + ' technique',
  };
}

export const EXERCISES = [
  X('bench_press', 'Développé couché', 'Barbell bench press', 'Panca piana con bilanciere', 'barbell', 'compound', 'upper', ['pecs'], ['epaules', 'triceps'],
    ['Allongé sur le banc, omoplates serrées et pieds bien ancrés au sol.', 'Descends la barre de façon contrôlée jusqu’au bas des pectoraux.', 'Pousse vers le haut en gardant les poignets au-dessus des coudes.'],
    ['Faire rebondir la barre sur la poitrine.', 'Décoller les fesses du banc.']),
  X('incline_bench_press', 'Développé incliné à la barre', 'Incline barbell bench press', 'Panca inclinata con bilanciere', 'barbell', 'compound', 'upper', ['pecs'], ['epaules', 'triceps'],
    ['Règle le banc entre 30 et 45°.', 'Descends la barre vers le haut des pectoraux.', 'Pousse en gardant les omoplates serrées.'],
    ['Banc trop incliné : ce sont surtout les épaules qui travaillent.']),
  X('db_bench_press', 'Développé couché haltères', 'Dumbbell bench press', 'Panca piana con manubri', 'dumbbell', 'compound', 'upper', ['pecs'], ['epaules', 'triceps'],
    ['Haltères au-dessus de la poitrine, paumes vers les pieds.', 'Descends jusqu’à sentir l’étirement des pectoraux.', 'Remonte en rapprochant légèrement les haltères.'],
    ['Descendre trop vite.', 'Coudes écartés à 90° du corps.']),
  X('incline_db_press', 'Développé incliné haltères', 'Incline dumbbell press', 'Panca inclinata con manubri', 'dumbbell', 'compound', 'upper', ['pecs'], ['epaules', 'triceps'],
    ['Banc incliné à 30°, haltères au niveau du haut de la poitrine.', 'Pousse vers le haut et légèrement vers l’intérieur.', 'Redescends lentement.'],
    ['Cambrer fortement le bas du dos.']),
  X('machine_chest_press', 'Développé à la machine', 'Machine chest press', 'Chest press', 'machine', 'compound', 'upper', ['pecs'], ['epaules', 'triceps'],
    ['Règle le siège pour que les poignées soient à hauteur du milieu de la poitrine.', 'Pousse sans verrouiller complètement les coudes.', 'Reviens lentement jusqu’à l’étirement.'],
    ['Décoller le dos du dossier.']),
  X('cable_fly', 'Écarté à la poulie', 'Cable fly', 'Croci ai cavi', 'cable', 'isolation', 'upper', ['pecs'], ['epaules'],
    ['Poulies à hauteur d’épaules, un pas en avant.', 'Bras légèrement fléchis, ramène les mains devant toi en arc de cercle.', 'Reviens lentement jusqu’à l’étirement.'],
    ['Plier les coudes comme pour un développé.']),
  X('pec_deck', 'Pec deck', 'Pec deck', 'Pectoral machine', 'machine', 'isolation', 'upper', ['pecs'], ['epaules'],
    ['Dos collé au dossier, coudes à hauteur d’épaules.', 'Rapproche les bras devant toi.', 'Reviens lentement sans laisser les charges se toucher.'],
    ['Utiliser l’élan.']),
  X('dips', 'Dips', 'Dips', 'Dip alle parallele', 'bodyweight', 'compound', 'upper', ['pecs', 'triceps'], ['epaules'],
    ['En appui sur les barres, buste légèrement penché en avant.', 'Descends jusqu’à ce que les épaules soient au niveau des coudes.', 'Remonte en poussant fort.'],
    ['Descendre trop bas si les épaules font mal.']),
  X('push_up', 'Pompes', 'Push-up', 'Piegamenti', 'bodyweight', 'compound', 'upper', ['pecs'], ['triceps', 'epaules'],
    ['Mains un peu plus larges que les épaules, corps gainé.', 'Descends la poitrine près du sol.', 'Pousse en gardant le corps aligné.'],
    ['Laisser tomber les hanches.']),
  X('pull_up', 'Tractions', 'Pull-up', 'Trazioni alla sbarra', 'bodyweight', 'compound', 'upper', ['dos'], ['biceps', 'avantbras'],
    ['Suspendu, mains en pronation un peu plus larges que les épaules.', 'Tire les coudes vers le bas jusqu’à passer le menton au-dessus de la barre.', 'Redescends bras tendus de façon contrôlée.'],
    ['Faire des demi-répétitions.', 'Se balancer.']),
  X('lat_pulldown', 'Tirage vertical', 'Lat pulldown', 'Lat machine', 'cable', 'compound', 'upper', ['dos'], ['biceps'],
    ['Cuisses calées, mains larges sur la barre.', 'Tire la barre vers le haut de la poitrine en sortant la poitrine.', 'Remonte lentement jusqu’à l’étirement.'],
    ['Se pencher très en arrière.', 'Tirer derrière la nuque.']),
  X('barbell_row', 'Rowing barre', 'Barbell row', 'Rematore con bilanciere', 'barbell', 'compound', 'upper', ['dos'], ['biceps', 'lombaires', 'traps'],
    ['Buste penché à environ 45°, dos plat.', 'Tire la barre vers le nombril.', 'Redescends sans arrondir le dos.'],
    ['Arrondir le bas du dos.', 'Redresser le buste à chaque répétition.']),
  X('db_row', 'Rowing haltère un bras', 'One-arm dumbbell row', 'Rematore con manubrio', 'dumbbell', 'compound', 'upper', ['dos'], ['biceps'],
    ['Un genou et une main sur le banc, dos plat.', 'Tire l’haltère vers la hanche.', 'Redescends jusqu’à l’étirement.'],
    ['Tourner le buste pour tricher.']),
  X('cable_row', 'Tirage horizontal à la poulie', 'Seated cable row', 'Pulley basso', 'cable', 'compound', 'upper', ['dos'], ['biceps', 'traps'],
    ['Assis, dos droit, pieds calés.', 'Tire la poignée vers le ventre en serrant les omoplates.', 'Reviens en laissant les épaules s’avancer légèrement.'],
    ['Se balancer d’avant en arrière.']),
  X('deadlift', 'Soulevé de terre', 'Deadlift', 'Stacco da terra', 'barbell', 'compound', 'lower', ['ischios', 'fessiers', 'lombaires'], ['dos', 'traps', 'quads', 'avantbras'],
    ['Barre au-dessus du milieu des pieds, dos plat, poitrine sortie.', 'Pousse dans le sol et tends les hanches en gardant la barre contre les jambes.', 'Redescends en reculant d’abord les hanches.'],
    ['Arrondir le dos.', 'Éloigner la barre des jambes.'], [2, 1, 1, 0]),
  X('face_pull', 'Face pull', 'Face pull', 'Face pull', 'cable', 'isolation', 'upper', ['epaules'], ['traps'],
    ['Corde à hauteur du visage.', 'Tire vers le front en écartant les mains.', 'Reviens lentement.'],
    ['Charge trop lourde qui oblige à se pencher.']),
  X('ohp', 'Développé militaire', 'Overhead press', 'Lento avanti', 'barbell', 'compound', 'upper', ['epaules'], ['triceps', 'traps'],
    ['Debout, barre sur le haut de la poitrine, fessiers serrés.', 'Pousse la barre au-dessus de la tête en passant la tête légèrement en arrière.', 'Redescends jusqu’au haut de la poitrine.'],
    ['Cambrer fortement le dos.']),
  X('db_shoulder_press', 'Développé épaules haltères', 'Dumbbell shoulder press', 'Spinte con manubri', 'dumbbell', 'compound', 'upper', ['epaules'], ['triceps'],
    ['Assis, dos contre le dossier, haltères à hauteur d’oreilles.', 'Pousse au-dessus de la tête.', 'Redescends lentement.'],
    ['Descendre à peine.']),
  X('lateral_raise', 'Élévations latérales', 'Lateral raise', 'Alzate laterali', 'dumbbell', 'isolation', 'upper', ['epaules'], ['traps'],
    ['Debout, haltères le long du corps, coudes légèrement fléchis.', 'Monte les bras sur les côtés jusqu’à hauteur d’épaules.', 'Redescends lentement.'],
    ['Utiliser l’élan du corps.', 'Hausser les épaules.']),
  X('rear_delt_fly', 'Oiseau (arrière d’épaules)', 'Rear delt fly', 'Alzate posteriori', 'dumbbell', 'isolation', 'upper', ['epaules'], ['traps'],
    ['Buste penché, dos plat.', 'Écarte les bras sur les côtés.', 'Redescends lentement.'],
    ['Serrer les omoplates au lieu de travailler l’arrière des épaules.']),
  X('shrug', 'Shrugs', 'Dumbbell shrug', 'Scrollate', 'dumbbell', 'isolation', 'upper', ['traps'], ['avantbras'],
    ['Debout, haltères le long du corps.', 'Monte les épaules vers les oreilles.', 'Tiens une seconde puis redescends.'],
    ['Faire rouler les épaules.']),
  X('barbell_curl', 'Curl barre', 'Barbell curl', 'Curl con bilanciere', 'barbell', 'isolation', 'upper', ['biceps'], ['avantbras'],
    ['Debout, coudes collés au corps.', 'Monte la barre en pliant les coudes.', 'Redescends jusqu’à bras presque tendus.'],
    ['Balancer le buste.']),
  X('db_curl', 'Curl haltères', 'Dumbbell curl', 'Curl con manubri', 'dumbbell', 'isolation', 'upper', ['biceps'], ['avantbras'],
    ['Debout ou assis, paumes vers l’avant.', 'Monte en gardant les coudes fixes.', 'Redescends lentement.'],
    ['Avancer les coudes en fin de mouvement.']),
  X('hammer_curl', 'Curl marteau', 'Hammer curl', 'Curl a martello', 'dumbbell', 'isolation', 'upper', ['biceps'], ['avantbras'],
    ['Paumes face à face.', 'Monte en gardant les coudes collés.', 'Redescends lentement.'],
    ['Utiliser l’élan.']),
  X('preacher_curl', 'Curl au pupitre', 'Preacher curl', 'Curl alla panca Scott', 'barbell', 'isolation', 'upper', ['biceps'], ['avantbras'],
    ['Bras posés sur le pupitre.', 'Monte la barre sans décoller les bras.', 'Redescends jusqu’à bras presque tendus.'],
    ['Lâcher la charge en bas.']),
  X('pushdown', 'Extension triceps à la poulie', 'Triceps pushdown', 'Push down ai cavi', 'cable', 'isolation', 'upper', ['triceps'], [],
    ['Coudes collés au corps.', 'Pousse vers le bas jusqu’à bras tendus.', 'Remonte jusqu’à 90° environ.'],
    ['Décoller les coudes du corps.']),
  X('overhead_ext', 'Extension triceps au-dessus de la tête', 'Overhead triceps extension', 'Estensioni sopra la testa', 'cable', 'isolation', 'upper', ['triceps'], [],
    ['Dos à la poulie, corde derrière la tête.', 'Tends les bras vers l’avant et le haut.', 'Reviens lentement jusqu’à l’étirement.'],
    ['Écarter les coudes.']),
  X('skull_crusher', 'Barre au front', 'Skull crusher', 'French press', 'barbell', 'isolation', 'upper', ['triceps'], [],
    ['Allongé, barre au-dessus du visage.', 'Plie les coudes pour descendre la barre vers le front.', 'Tends les bras.'],
    ['Bouger les épaules en même temps que les coudes.']),
  X('close_grip_bench', 'Développé couché prise serrée', 'Close-grip bench press', 'Panca presa stretta', 'barbell', 'compound', 'upper', ['triceps'], ['pecs', 'epaules'],
    ['Mains à largeur d’épaules.', 'Descends la barre vers le bas de la poitrine, coudes près du corps.', 'Pousse.'],
    ['Mains trop serrées : ça fait mal aux poignets.']),
  X('squat', 'Squat', 'Back squat', 'Squat con bilanciere', 'barbell', 'compound', 'lower', ['quads', 'fessiers'], ['ischios', 'lombaires'],
    ['Barre sur le haut du dos, pieds largeur d’épaules.', 'Descends en poussant les genoux dans l’axe des pieds, dos droit.', 'Remonte en poussant dans le sol.'],
    ['Genoux qui rentrent vers l’intérieur.', 'Talons qui décollent.']),
  X('front_squat', 'Front squat', 'Front squat', 'Front squat', 'barbell', 'compound', 'lower', ['quads'], ['fessiers', 'abdos'],
    ['Barre sur l’avant des épaules, coudes hauts.', 'Descends en gardant le buste droit.', 'Remonte en gardant les coudes hauts.'],
    ['Laisser tomber les coudes.']),
  X('leg_press', 'Presse à cuisses', 'Leg press', 'Pressa', 'machine', 'compound', 'lower', ['quads', 'fessiers'], ['ischios'],
    ['Pieds largeur d’épaules au milieu de la plateforme.', 'Descends jusqu’à environ 90° aux genoux.', 'Pousse sans verrouiller les genoux.'],
    ['Décoller le bas du dos en bas du mouvement.']),
  X('rdl', 'Soulevé de terre roumain', 'Romanian deadlift', 'Stacco rumeno', 'barbell', 'compound', 'lower', ['ischios', 'fessiers'], ['lombaires'],
    ['Debout, barre en mains, genoux légèrement fléchis.', 'Recule les hanches en descendant la barre le long des jambes.', 'Remonte en serrant les fessiers.'],
    ['Arrondir le dos.', 'Plier trop les genoux.']),
  X('bulgarian_split_squat', 'Squat bulgare', 'Bulgarian split squat', 'Squat bulgaro', 'dumbbell', 'compound', 'lower', ['quads', 'fessiers'], ['ischios'],
    ['Pied arrière posé sur un banc.', 'Descends le genou arrière vers le sol.', 'Remonte en poussant dans le pied avant.'],
    ['Pied avant trop proche du banc.']),
  X('lunge', 'Fentes marchées', 'Walking lunge', 'Affondi camminati', 'dumbbell', 'compound', 'lower', ['quads', 'fessiers'], ['ischios'],
    ['Haltères en mains, grand pas en avant.', 'Descends le genou arrière près du sol.', 'Avance la jambe arrière pour le pas suivant.'],
    ['Pas trop courts.']),
  X('leg_extension', 'Leg extension', 'Leg extension', 'Leg extension', 'machine', 'isolation', 'lower', ['quads'], [],
    ['Genoux alignés avec l’axe de la machine.', 'Tends les jambes.', 'Redescends lentement.'],
    ['Donner des à-coups.']),
  X('leg_curl', 'Leg curl', 'Leg curl', 'Leg curl', 'machine', 'isolation', 'lower', ['ischios'], [],
    ['Genoux alignés avec l’axe de la machine.', 'Plie les jambes au maximum.', 'Reviens lentement.'],
    ['Décoller les hanches.']),
  X('hip_thrust', 'Hip thrust', 'Hip thrust', 'Hip thrust', 'barbell', 'compound', 'lower', ['fessiers'], ['ischios'],
    ['Haut du dos sur un banc, barre sur les hanches.', 'Monte les hanches jusqu’à l’alignement épaules-genoux.', 'Serre les fessiers en haut puis redescends.'],
    ['Cambrer le bas du dos en haut.'], [2, 0, 1, 1]),
  X('standing_calf', 'Mollets debout', 'Standing calf raise', 'Calf raise in piedi', 'machine', 'isolation', 'lower', ['mollets'], [],
    ['Avant des pieds sur la marche.', 'Monte le plus haut possible.', 'Descends jusqu’à l’étirement complet.'],
    ['Faire des rebonds rapides.']),
  X('seated_calf', 'Mollets assis', 'Seated calf raise', 'Calf raise da seduto', 'machine', 'isolation', 'lower', ['mollets'], [],
    ['Genoux sous les coussins.', 'Monte sur la pointe des pieds.', 'Descends jusqu’à l’étirement complet.'],
    ['Amplitude trop courte.']),
  X('cable_crunch', 'Crunch à la poulie', 'Cable crunch', 'Crunch ai cavi', 'cable', 'isolation', 'core', ['abdos'], [],
    ['À genoux face à la poulie, corde derrière la tête.', 'Enroule le buste vers le sol.', 'Reviens lentement.'],
    ['Tirer avec les bras.']),
  X('hanging_leg_raise', 'Relevé de jambes suspendu', 'Hanging leg raise', 'Sollevamento gambe alla sbarra', 'bodyweight', 'isolation', 'core', ['abdos'], [],
    ['Suspendu à une barre.', 'Monte les jambes en enroulant le bassin.', 'Redescends sans te balancer.'],
    ['Se balancer.']),
];

// ---- Splits proposés ----
const ex = id => EXERCISES.find(e => e.id === id);
function it(exId, sets, min, max) {
  const e = ex(exId);
  const rest = min <= 5 ? 180 : e.category === 'compound' ? 120 : 75;
  return { exId, sets, min, max, inc: e.bodyRegion === 'lower' ? 5 : 2.5, rest };
}
const D = (fr, en, it_, items) => ({ name: { fr, en, it: it_ }, items });

export const SPLITS = [
  { id: 'ppl', name: { fr: 'Push / Pull / Legs', en: 'Push / Pull / Legs', it: 'Push / Pull / Legs' },
    desc: { fr: '3 jours, à faire 1 ou 2 fois par semaine', en: '3 days, run once or twice a week', it: '3 giorni, 1 o 2 volte a settimana' }, days: [
      D('Push', 'Push', 'Push', [it('bench_press', 4, 6, 10), it('incline_db_press', 3, 8, 12), it('ohp', 3, 6, 10), it('lateral_raise', 3, 12, 15), it('pushdown', 3, 10, 15), it('overhead_ext', 2, 10, 15)]),
      D('Pull', 'Pull', 'Pull', [it('pull_up', 4, 6, 10), it('barbell_row', 3, 6, 10), it('cable_row', 3, 10, 12), it('face_pull', 3, 12, 15), it('barbell_curl', 3, 8, 12), it('hammer_curl', 2, 10, 15)]),
      D('Legs', 'Legs', 'Legs', [it('squat', 4, 5, 8), it('rdl', 3, 8, 10), it('leg_press', 3, 10, 12), it('leg_curl', 3, 10, 15), it('standing_calf', 4, 10, 15)]),
    ] },
  { id: 'ul', name: { fr: 'Upper / Lower', en: 'Upper / Lower', it: 'Upper / Lower' },
    desc: { fr: '4 jours par semaine', en: '4 days a week', it: '4 giorni a settimana' }, days: [
      D('Haut A', 'Upper A', 'Parte alta A', [it('bench_press', 4, 6, 8), it('barbell_row', 4, 6, 8), it('ohp', 3, 8, 10), it('lat_pulldown', 3, 10, 12), it('db_curl', 2, 10, 12), it('pushdown', 2, 10, 12)]),
      D('Bas A', 'Lower A', 'Parte bassa A', [it('squat', 4, 6, 8), it('rdl', 3, 8, 10), it('leg_extension', 3, 12, 15), it('leg_curl', 3, 12, 15), it('standing_calf', 4, 10, 15)]),
      D('Haut B', 'Upper B', 'Parte alta B', [it('incline_db_press', 4, 8, 12), it('pull_up', 4, 6, 10), it('db_shoulder_press', 3, 10, 12), it('cable_row', 3, 10, 12), it('lateral_raise', 3, 12, 15), it('hammer_curl', 2, 10, 12)]),
      D('Bas B', 'Lower B', 'Parte bassa B', [it('deadlift', 3, 4, 6), it('bulgarian_split_squat', 3, 8, 12), it('leg_press', 3, 10, 15), it('hip_thrust', 3, 8, 12), it('seated_calf', 4, 12, 15)]),
    ] },
  { id: 'fb3', name: { fr: 'Full body 3 jours', en: 'Full body 3 days', it: 'Full body 3 giorni' },
    desc: { fr: 'Tout le corps à chaque séance, 3 fois par semaine', en: 'Whole body each session, 3 times a week', it: 'Tutto il corpo, 3 volte a settimana' }, days: [
      D('Séance A', 'Day A', 'Giorno A', [it('squat', 3, 6, 8), it('bench_press', 3, 6, 8), it('barbell_row', 3, 8, 10), it('lateral_raise', 2, 12, 15), it('barbell_curl', 2, 10, 12)]),
      D('Séance B', 'Day B', 'Giorno B', [it('deadlift', 3, 4, 6), it('ohp', 3, 6, 8), it('lat_pulldown', 3, 10, 12), it('leg_curl', 3, 10, 12), it('pushdown', 2, 10, 12)]),
      D('Séance C', 'Day C', 'Giorno C', [it('leg_press', 3, 10, 12), it('incline_db_press', 3, 8, 12), it('db_row', 3, 8, 12), it('hip_thrust', 3, 8, 12), it('cable_crunch', 3, 10, 15)]),
    ] },
  { id: 'bro', name: { fr: 'Bro split 5 jours', en: 'Bro split 5 days', it: 'Bro split 5 giorni' },
    desc: { fr: 'Un groupe musculaire par jour', en: 'One muscle group per day', it: 'Un gruppo muscolare al giorno' }, days: [
      D('Pectoraux', 'Chest', 'Pettorali', [it('bench_press', 4, 6, 10), it('incline_db_press', 3, 8, 12), it('cable_fly', 3, 12, 15), it('dips', 3, 8, 12)]),
      D('Dos', 'Back', 'Dorso', [it('deadlift', 3, 4, 6), it('pull_up', 4, 6, 10), it('barbell_row', 3, 8, 10), it('cable_row', 3, 10, 12)]),
      D('Épaules', 'Shoulders', 'Spalle', [it('ohp', 4, 6, 10), it('lateral_raise', 4, 12, 15), it('rear_delt_fly', 3, 12, 15), it('shrug', 3, 10, 15)]),
      D('Jambes', 'Legs', 'Gambe', [it('squat', 4, 6, 10), it('leg_press', 3, 10, 12), it('rdl', 3, 8, 10), it('leg_extension', 3, 12, 15), it('leg_curl', 3, 12, 15), it('standing_calf', 4, 10, 15)]),
      D('Bras', 'Arms', 'Braccia', [it('barbell_curl', 3, 8, 12), it('close_grip_bench', 3, 6, 10), it('preacher_curl', 3, 10, 12), it('skull_crusher', 3, 10, 12), it('hammer_curl', 2, 10, 15), it('pushdown', 2, 12, 15)]),
    ] },
  { id: 'arnold', name: { fr: 'Arnold split', en: 'Arnold split', it: 'Arnold split' },
    desc: { fr: '3 jours, à faire 2 fois par semaine', en: '3 days, run twice a week', it: '3 giorni, 2 volte a settimana' }, days: [
      D('Pectoraux + Dos', 'Chest + Back', 'Pettorali + Dorso', [it('bench_press', 4, 6, 10), it('pull_up', 4, 6, 10), it('incline_db_press', 3, 8, 12), it('barbell_row', 3, 8, 10), it('cable_fly', 3, 12, 15), it('cable_row', 3, 10, 12)]),
      D('Épaules + Bras', 'Shoulders + Arms', 'Spalle + Braccia', [it('ohp', 4, 6, 10), it('lateral_raise', 3, 12, 15), it('rear_delt_fly', 3, 12, 15), it('barbell_curl', 3, 8, 12), it('skull_crusher', 3, 8, 12), it('hammer_curl', 2, 10, 12)]),
      D('Jambes', 'Legs', 'Gambe', [it('squat', 4, 6, 10), it('rdl', 3, 8, 10), it('leg_press', 3, 10, 12), it('leg_curl', 3, 12, 15), it('standing_calf', 4, 10, 15), it('hanging_leg_raise', 3, 10, 15)]),
    ] },
  { id: 'phul', name: { fr: 'PHUL', en: 'PHUL', it: 'PHUL' },
    desc: { fr: 'Force + hypertrophie, haut/bas, 4 jours', en: 'Power + hypertrophy, upper/lower, 4 days', it: 'Forza + ipertrofia, 4 giorni' }, days: [
      D('Haut force', 'Upper power', 'Alta forza', [it('bench_press', 4, 3, 5), it('barbell_row', 4, 3, 5), it('ohp', 3, 5, 8), it('lat_pulldown', 3, 6, 10), it('barbell_curl', 2, 6, 10), it('skull_crusher', 2, 6, 10)]),
      D('Bas force', 'Lower power', 'Bassa forza', [it('squat', 4, 3, 5), it('deadlift', 3, 3, 5), it('leg_press', 3, 10, 15), it('leg_curl', 3, 6, 10), it('standing_calf', 4, 6, 10)]),
      D('Haut volume', 'Upper hypertrophy', 'Alta ipertrofia', [it('incline_db_press', 4, 8, 12), it('cable_fly', 3, 10, 15), it('cable_row', 4, 8, 12), it('lateral_raise', 4, 10, 15), it('db_curl', 3, 10, 15), it('pushdown', 3, 10, 15)]),
      D('Bas volume', 'Lower hypertrophy', 'Bassa ipertrofia', [it('front_squat', 4, 8, 12), it('lunge', 3, 10, 12), it('leg_extension', 3, 12, 15), it('leg_curl', 3, 12, 15), it('seated_calf', 4, 12, 15)]),
    ] },
  { id: 'phat', name: { fr: 'PHAT', en: 'PHAT', it: 'PHAT' },
    desc: { fr: 'Force + hypertrophie, 5 jours', en: 'Power + hypertrophy, 5 days', it: 'Forza + ipertrofia, 5 giorni' }, days: [
      D('Haut force', 'Upper power', 'Alta forza', [it('barbell_row', 3, 3, 5), it('pull_up', 2, 6, 10), it('bench_press', 3, 3, 5), it('dips', 2, 6, 10), it('ohp', 3, 6, 10), it('barbell_curl', 3, 6, 10), it('skull_crusher', 3, 6, 10)]),
      D('Bas force', 'Lower power', 'Bassa forza', [it('squat', 3, 3, 5), it('leg_press', 2, 6, 10), it('leg_curl', 2, 6, 10), it('standing_calf', 3, 6, 10)]),
      D('Dos + Épaules', 'Back + Shoulders', 'Dorso + Spalle', [it('cable_row', 3, 8, 12), it('lat_pulldown', 3, 10, 15), it('db_row', 2, 12, 15), it('db_shoulder_press', 3, 8, 12), it('lateral_raise', 3, 12, 20), it('shrug', 2, 12, 15)]),
      D('Bas volume', 'Lower hypertrophy', 'Bassa ipertrofia', [it('front_squat', 3, 8, 12), it('bulgarian_split_squat', 3, 8, 12), it('leg_extension', 3, 12, 20), it('rdl', 3, 8, 12), it('leg_curl', 2, 12, 20), it('seated_calf', 4, 10, 15)]),
      D('Pectoraux + Bras', 'Chest + Arms', 'Pettorali + Braccia', [it('db_bench_press', 3, 8, 12), it('incline_db_press', 3, 8, 12), it('cable_fly', 2, 12, 15), it('preacher_curl', 3, 8, 12), it('db_curl', 2, 12, 15), it('overhead_ext', 3, 8, 12), it('pushdown', 2, 12, 15)]),
    ] },
  { id: 'pp', name: { fr: 'Push / Pull', en: 'Push / Pull', it: 'Push / Pull' },
    desc: { fr: '2 jours en alternance, 4 séances par semaine', en: '2 alternating days, 4 sessions a week', it: '2 giorni alternati, 4 sedute a settimana' }, days: [
      D('Push', 'Push', 'Push', [it('bench_press', 4, 6, 10), it('squat', 4, 6, 10), it('ohp', 3, 8, 10), it('leg_extension', 3, 12, 15), it('pushdown', 3, 10, 15), it('standing_calf', 3, 10, 15)]),
      D('Pull', 'Pull', 'Pull', [it('deadlift', 3, 4, 6), it('pull_up', 4, 6, 10), it('barbell_row', 3, 8, 10), it('leg_curl', 3, 10, 15), it('barbell_curl', 3, 8, 12), it('face_pull', 3, 12, 15)]),
    ] },
];

// ---- Aliments : valeurs moyennes pour 100 g (kcal, protéines, glucides, lipides) ----
const F = (fr, en, it_, kcal, p, c, f) => ({ name: { fr, en, it: it_ }, kcal, p, c, f });
export const FOODS = [
  F('Blanc de poulet cuit', 'Chicken breast, cooked', 'Petto di pollo cotto', 165, 31, 0, 3.6),
  F('Escalope de dinde cuite', 'Turkey cutlet, cooked', 'Fesa di tacchino cotta', 135, 29, 0, 1.7),
  F('Steak haché 5 % cuit', 'Lean ground beef 5%, cooked', 'Macinato magro 5% cotto', 137, 21, 0, 5.5),
  F('Saumon cuit', 'Salmon, cooked', 'Salmone cotto', 206, 22, 0, 12.4),
  F('Thon au naturel', 'Canned tuna in water', 'Tonno al naturale', 116, 26, 0, 1),
  F('Jambon blanc', 'Cooked ham', 'Prosciutto cotto', 115, 20, 1, 3.5),
  F('Œuf entier', 'Whole egg', 'Uovo intero', 143, 12.6, 0.7, 9.5),
  F('Blanc d’œuf', 'Egg white', 'Albume', 52, 10.9, 0.7, 0.2),
  F('Tofu ferme', 'Firm tofu', 'Tofu compatto', 144, 17.3, 2.8, 8.7),
  F('Skyr', 'Skyr', 'Skyr', 63, 11, 4, 0.2),
  F('Fromage blanc 0 %', 'Fat-free quark', 'Formaggio fresco magro', 46, 7.6, 3.9, 0.1),
  F('Yaourt grec', 'Greek yogurt', 'Yogurt greco', 97, 9, 4, 5),
  F('Lait demi-écrémé', 'Semi-skimmed milk', 'Latte parzialmente scremato', 46, 3.3, 4.8, 1.6),
  F('Emmental', 'Emmental cheese', 'Emmental', 380, 28, 0, 30),
  F('Whey (moyenne)', 'Whey protein (average)', 'Proteine whey (media)', 380, 78, 8, 5),
  F('Riz blanc cuit', 'White rice, cooked', 'Riso bianco cotto', 130, 2.7, 28, 0.3),
  F('Riz complet cuit', 'Brown rice, cooked', 'Riso integrale cotto', 123, 2.7, 25.6, 1),
  F('Pâtes cuites', 'Pasta, cooked', 'Pasta cotta', 158, 5.8, 31, 0.9),
  F('Pomme de terre cuite', 'Potato, boiled', 'Patata lessa', 86, 1.7, 20, 0.1),
  F('Patate douce cuite', 'Sweet potato, cooked', 'Patata dolce cotta', 90, 2, 20.7, 0.2),
  F('Flocons d’avoine', 'Rolled oats', 'Fiocchi d’avena', 379, 13.2, 67.7, 6.5),
  F('Pain complet', 'Wholemeal bread', 'Pane integrale', 247, 13, 41, 3.4),
  F('Baguette', 'Baguette', 'Baguette', 270, 9, 56, 1.3),
  F('Lentilles cuites', 'Lentils, cooked', 'Lenticchie cotte', 116, 9, 20, 0.4),
  F('Pois chiches cuits', 'Chickpeas, cooked', 'Ceci cotti', 164, 8.9, 27.4, 2.6),
  F('Brocoli cuit', 'Broccoli, cooked', 'Broccoli cotti', 35, 2.4, 7.2, 0.4),
  F('Haricots verts cuits', 'Green beans, cooked', 'Fagiolini cotti', 35, 1.9, 7.9, 0.3),
  F('Banane', 'Banana', 'Banana', 89, 1.1, 22.8, 0.3),
  F('Pomme', 'Apple', 'Mela', 52, 0.3, 13.8, 0.2),
  F('Avocat', 'Avocado', 'Avocado', 160, 2, 8.5, 14.7),
  F('Amandes', 'Almonds', 'Mandorle', 579, 21, 21.6, 49.9),
  F('Beurre de cacahuète', 'Peanut butter', 'Burro di arachidi', 588, 25, 20, 50),
  F('Huile d’olive', 'Olive oil', 'Olio d’oliva', 884, 0, 0, 100),
  F('Chocolat noir 70 %', 'Dark chocolate 70%', 'Cioccolato fondente 70%', 598, 7.8, 45.9, 42.6),
  F('Miel', 'Honey', 'Miele', 304, 0.3, 82.4, 0),
  // Viandes et charcuterie (cuites)
  F('Cuisse de poulet sans peau cuite', 'Chicken thigh, skinless, cooked', 'Coscia di pollo senza pelle cotta', 179, 24.8, 0, 8.2),
  F('Steak haché 15 % cuit', 'Ground beef 15%, cooked', 'Macinato 15% cotto', 250, 25.9, 0, 15.4),
  F('Bœuf rumsteck cuit', 'Beef rump steak, cooked', 'Scamone di manzo cotto', 170, 29, 0, 6),
  F('Filet mignon de porc cuit', 'Pork tenderloin, cooked', 'Filetto di maiale cotto', 143, 26, 0, 3.5),
  F('Jambon cru', 'Cured ham', 'Prosciutto crudo', 250, 26, 0.5, 16),
  F('Saucisse de Strasbourg', 'Frankfurter sausage', 'Würstel', 270, 12, 2, 24),
  F('Blanc de dinde (tranches)', 'Sliced turkey breast', 'Fesa di tacchino a fette', 105, 21, 1, 1.8),
  // Poissons et fruits de mer (cuits)
  F('Cabillaud cuit', 'Cod, cooked', 'Merluzzo cotto', 105, 22.8, 0, 0.9),
  F('Crevettes cuites', 'Shrimp, cooked', 'Gamberi cotti', 99, 24, 0.2, 0.3),
  F('Sardines à l’huile égouttées', 'Sardines in oil, drained', 'Sardine sott’olio sgocciolate', 208, 24.6, 0, 11.5),
  F('Maquereau cuit', 'Mackerel, cooked', 'Sgombro cotto', 262, 23.9, 0, 17.8),
  F('Truite cuite', 'Trout, cooked', 'Trota cotta', 168, 23.8, 0, 7.4),
  F('Thon à l’huile égoutté', 'Tuna in oil, drained', 'Tonno sott’olio sgocciolato', 198, 29, 0, 8.2),
  // Produits laitiers et œufs
  F('Fromage blanc 3 %', 'Quark 3%', 'Formaggio fresco 3%', 74, 7.5, 3.8, 3.2),
  F('Yaourt nature', 'Plain yogurt', 'Yogurt bianco', 61, 3.5, 4.7, 3.3),
  F('Yaourt aux fruits', 'Fruit yogurt', 'Yogurt alla frutta', 95, 3.5, 15, 2.5),
  F('Lait entier', 'Whole milk', 'Latte intero', 64, 3.2, 4.7, 3.6),
  F('Lait écrémé', 'Skimmed milk', 'Latte scremato', 34, 3.4, 5, 0.1),
  F('Boisson au soja', 'Soy drink', 'Bevanda di soia', 40, 3.3, 2, 2),
  F('Boisson à l’avoine', 'Oat drink', 'Bevanda d’avena', 46, 1, 7.5, 1.5),
  F('Cottage cheese', 'Cottage cheese', 'Fiocchi di latte', 98, 11.1, 3.4, 4.3),
  F('Mozzarella', 'Mozzarella', 'Mozzarella', 245, 18, 1, 19),
  F('Comté', 'Comté cheese', 'Comté', 410, 27, 0, 34),
  F('Camembert', 'Camembert', 'Camembert', 300, 19.8, 0.5, 24.3),
  F('Parmesan', 'Parmesan', 'Parmigiano', 392, 35.8, 3.2, 25.8),
  F('Feta', 'Feta', 'Feta', 264, 14.2, 4.1, 21.3),
  F('Ricotta', 'Ricotta', 'Ricotta', 174, 11.3, 3, 13),
  F('Crème fraîche épaisse', 'Crème fraîche', 'Panna acida densa', 292, 2.4, 2.8, 30),
  F('Beurre', 'Butter', 'Burro', 717, 0.9, 0.1, 81),
  // Féculents et céréales
  F('Quinoa cuit', 'Quinoa, cooked', 'Quinoa cotta', 120, 4.4, 21.3, 1.9),
  F('Semoule cuite', 'Couscous, cooked', 'Cous cous cotto', 112, 3.8, 23.2, 0.2),
  F('Boulgour cuit', 'Bulgur, cooked', 'Bulgur cotto', 83, 3.1, 18.6, 0.2),
  F('Pâtes complètes cuites', 'Whole-wheat pasta, cooked', 'Pasta integrale cotta', 124, 5.3, 26.5, 0.5),
  F('Frites', 'French fries', 'Patatine fritte', 312, 3.4, 41.4, 14.7),
  F('Pain de mie', 'Sandwich bread', 'Pancarré', 266, 8.9, 49.4, 3.3),
  F('Tortilla de blé', 'Flour tortilla', 'Tortilla di frumento', 312, 8.3, 51.6, 8),
  F('Corn flakes', 'Corn flakes', 'Corn flakes', 357, 7.5, 84, 0.4),
  F('Muesli', 'Muesli', 'Muesli', 363, 10, 66, 6),
  F('Granola', 'Granola', 'Granola', 471, 10, 64, 20),
  F('Galettes de riz', 'Rice cakes', 'Gallette di riso', 387, 8.2, 81.5, 2.8),
  F('Croissant', 'Croissant', 'Croissant', 406, 8.2, 45.8, 21),
  F('Pain au chocolat', 'Pain au chocolat', 'Pain au chocolat', 420, 7.5, 46, 23),
  F('Biscottes', 'Rusks', 'Fette biscottate', 410, 11, 74, 7),
  // Légumineuses et protéines végétales
  F('Haricots rouges cuits', 'Kidney beans, cooked', 'Fagioli rossi cotti', 127, 8.7, 22.8, 0.5),
  F('Haricots blancs cuits', 'White beans, cooked', 'Fagioli bianchi cotti', 139, 9.7, 25, 0.4),
  F('Petits pois cuits', 'Green peas, cooked', 'Piselli cotti', 84, 5.4, 15.6, 0.2),
  F('Edamame', 'Edamame', 'Edamame', 121, 11.9, 8.9, 5.2),
  F('Houmous', 'Hummus', 'Hummus', 166, 7.9, 14.3, 9.6),
  F('Tempeh', 'Tempeh', 'Tempeh', 192, 20.3, 7.6, 10.8),
  // Légumes
  F('Carotte', 'Carrot', 'Carota', 41, 0.9, 9.6, 0.2),
  F('Tomate', 'Tomato', 'Pomodoro', 18, 0.9, 3.9, 0.2),
  F('Concombre', 'Cucumber', 'Cetriolo', 15, 0.7, 3.6, 0.1),
  F('Salade verte', 'Lettuce', 'Lattuga', 15, 1.4, 2.9, 0.2),
  F('Épinards cuits', 'Spinach, cooked', 'Spinaci cotti', 23, 3, 3.8, 0.3),
  F('Courgette cuite', 'Zucchini, cooked', 'Zucchine cotte', 17, 1.2, 3.1, 0.3),
  F('Poivron rouge', 'Red bell pepper', 'Peperone rosso', 31, 1, 6, 0.3),
  F('Champignons de Paris', 'White mushrooms', 'Champignon', 22, 3.1, 3.3, 0.3),
  F('Chou-fleur cuit', 'Cauliflower, cooked', 'Cavolfiore cotto', 23, 1.8, 4.1, 0.5),
  F('Maïs doux', 'Sweet corn', 'Mais dolce', 86, 3.3, 19, 1.4),
  F('Oignon', 'Onion', 'Cipolla', 40, 1.1, 9.3, 0.1),
  // Fruits
  F('Orange', 'Orange', 'Arancia', 47, 0.9, 11.8, 0.1),
  F('Clémentine', 'Clementine', 'Clementina', 47, 0.9, 12, 0.2),
  F('Poire', 'Pear', 'Pera', 57, 0.4, 15, 0.1),
  F('Kiwi', 'Kiwi', 'Kiwi', 61, 1.1, 14.7, 0.5),
  F('Fraises', 'Strawberries', 'Fragole', 32, 0.7, 7.7, 0.3),
  F('Myrtilles', 'Blueberries', 'Mirtilli', 57, 0.7, 14.5, 0.3),
  F('Raisin', 'Grapes', 'Uva', 69, 0.7, 18, 0.2),
  F('Mangue', 'Mango', 'Mango', 60, 0.8, 15, 0.4),
  F('Ananas', 'Pineapple', 'Ananas', 50, 0.5, 13, 0.1),
  F('Pêche', 'Peach', 'Pesca', 39, 0.9, 9.5, 0.3),
  F('Pastèque', 'Watermelon', 'Anguria', 30, 0.6, 7.6, 0.2),
  F('Dattes', 'Dates', 'Datteri', 277, 1.8, 75, 0.2),
  F('Abricots secs', 'Dried apricots', 'Albicocche secche', 241, 3.4, 62.6, 0.5),
  F('Raisins secs', 'Raisins', 'Uvetta', 299, 3.1, 79, 0.5),
  F('Compote sans sucres ajoutés', 'Unsweetened applesauce', 'Composta senza zuccheri aggiunti', 42, 0.2, 11.3, 0.1),
  // Fruits à coque, graines et matières grasses
  F('Noix', 'Walnuts', 'Noci', 654, 15.2, 13.7, 65.2),
  F('Noix de cajou', 'Cashews', 'Anacardi', 553, 18.2, 30.2, 43.9),
  F('Cacahuètes grillées', 'Roasted peanuts', 'Arachidi tostate', 585, 24.4, 21.3, 49.7),
  F('Noisettes', 'Hazelnuts', 'Nocciole', 628, 15, 16.7, 60.8),
  F('Graines de chia', 'Chia seeds', 'Semi di chia', 486, 16.5, 42.1, 30.7),
  F('Beurre d’amande', 'Almond butter', 'Burro di mandorle', 614, 21, 19, 55.5),
  F('Huile de colza', 'Rapeseed oil', 'Olio di colza', 884, 0, 0, 100),
  // Sucré, plats et boissons
  F('Pâte à tartiner chocolat-noisette', 'Chocolate hazelnut spread', 'Crema spalmabile al cacao e nocciole', 539, 6.3, 57.5, 30.9),
  F('Chocolat au lait', 'Milk chocolate', 'Cioccolato al latte', 535, 7.7, 59, 29.7),
  F('Confiture', 'Jam', 'Marmellata', 250, 0.4, 62, 0.1),
  F('Sucre', 'Sugar', 'Zucchero', 400, 0, 100, 0),
  F('Glace à la vanille', 'Vanilla ice cream', 'Gelato alla vaniglia', 207, 3.5, 23.6, 11),
  F('Chips', 'Potato chips', 'Patatine in busta', 536, 7, 53, 34.6),
  F('Pizza margherita', 'Margherita pizza', 'Pizza margherita', 250, 11, 30, 9),
  F('Barre protéinée (moyenne)', 'Protein bar (average)', 'Barretta proteica (media)', 350, 30, 35, 10),
  F('Jus d’orange', 'Orange juice', 'Succo d’arancia', 45, 0.7, 10.4, 0.2),
  F('Soda au cola', 'Cola', 'Cola', 42, 0, 10.6, 0),
];

// Poids moyen d'une unité, pour « 2 œufs », « 1 banane »…
const UNIT_G = { 'Œuf entier': 55, 'Pomme de terre cuite': 150, 'Soda au cola': 330, 'Blanc d’œuf': 33, 'Banane': 120, 'Pomme': 150, 'Avocat': 140, 'Yaourt grec': 150, 'Skyr': 150,
  'Yaourt nature': 125, 'Yaourt aux fruits': 125, 'Orange': 130, 'Clémentine': 75, 'Poire': 170, 'Kiwi': 75, 'Pêche': 150, 'Dattes': 24,
  'Croissant': 60, 'Pain au chocolat': 70, 'Pain de mie': 25, 'Tortilla de blé': 60, 'Galettes de riz': 9, 'Biscottes': 9, 'Barre protéinée (moyenne)': 60, 'Saucisse de Strasbourg': 35 };
FOODS.forEach(f => { if (UNIT_G[f.name.fr]) f.u = UNIT_G[f.name.fr]; });
// Aliment choisi en priorité quand le texte est ambigu (« lait », « riz », « pain »…) et mots-clés en plus
const DEF = ['Lait demi-écrémé', 'Riz blanc cuit', 'Baguette', 'Œuf entier', 'Blanc de poulet cuit', 'Pâtes cuites', 'Yaourt nature', 'Thon au naturel'];
const KW = { 'Baguette': ['pain'], 'Pomme de terre cuite': ['patate', 'patates'], 'Steak haché 5 % cuit': ['steak'], 'Pâte à tartiner chocolat-noisette': ['nutella'], 'Soda au cola': ['coca'], 'Whey (moyenne)': ['proteine', 'shaker'] };
FOODS.forEach(f => { if (DEF.includes(f.name.fr)) f.def = true; if (KW[f.name.fr]) f.k = KW[f.name.fr]; });
// Catégories, fibres et aliments en plus (js/foods-more.js)
FOODS.forEach(f => {
  const o = OLD[f.name.fr]; f.cat = o ? o[0] : 'dish'; f.fib = o ? o[1] : 0;
  // Les premiers aliments venaient de tables où les fibres sont comptées dans les glucides (convention américaine) :
  // si les calories correspondent à cette convention, on retire les fibres des glucides (convention des étiquettes européennes)
  if (f.fib > 0) {
    const us = Math.abs(4 * f.p + 4 * f.c + 9 * f.f - f.kcal), eu = Math.abs(4 * f.p + 4 * f.c + 9 * f.f + 2 * f.fib - f.kcal);
    if (us < eu) f.c = Math.max(0, Math.round((f.c - f.fib) * 10) / 10);
  }
});
MORE.forEach(([cat, fr, en, it_, kcal, p, c, fat, fib, u, k]) => {
  const f = { name: { fr, en, it: it_ }, kcal, p, c, f: fat, fib, cat };
  if (u) f.u = u;
  if (k) f.k = k;
  FOODS.push(f);
});
export { FOOD_CATS };

// ---- Anatomie : rôle, origine (attache fixe) et insertion (attache mobile) ----
const M = (fn, origin, insertion, description) => ({ fn: { fr: fn }, origin: { fr: origin }, insertion: { fr: insertion }, description: { fr: description } });
export const MUSCLE_INFO = {
  pecs: M('Rapproche le bras du corps et le pousse vers l’avant (adduction, flexion et rotation interne de l’épaule).', 'Moitié interne de la clavicule, sternum et cartilages des 6 premières côtes.', 'Haut de l’humérus, sur le bord externe de la gouttière bicipitale.', 'Le grand pectoral a un faisceau haut (claviculaire), plus sollicité au développé incliné, et un faisceau bas (sterno-costal), plus sollicité au développé couché et aux dips.'),
  dos: M('Tire le bras vers le bas et vers l’arrière (extension, adduction et rotation interne de l’épaule).', 'Vertèbres de T7 à L5 (par le fascia thoraco-lombaire), crête iliaque et dernières côtes.', 'Haut de l’humérus, au fond de la gouttière bicipitale.', 'Le grand dorsal est le plus large muscle du dos : c’est lui qui donne la forme en V. Avec lui travaillent le grand rond et les rhomboïdes, entre les omoplates.'),
  traps: M('Monte, rapproche et abaisse les omoplates.', 'Base du crâne (occipital), ligament de la nuque et vertèbres de C7 à T12.', 'Tiers externe de la clavicule, acromion et épine de l’omoplate.', 'Le trapèze a trois parties : le haut (shrugs), le milieu (rowings, face pulls) et le bas, qui stabilise l’omoplate quand les bras montent au-dessus de la tête.'),
  lombaires: M('Redresse la colonne et la garde droite pendant l’effort (extension et gainage du rachis).', 'Sacrum, crête iliaque et vertèbres lombaires.', 'Côtes, vertèbres plus hautes et base du crâne.', 'Les érecteurs du rachis sont deux colonnes de muscles le long de la colonne. Au soulevé de terre et au squat, ils travaillent surtout pour empêcher le dos de s’arrondir.'),
  epaules: M('Monte le bras sur le côté (abduction) ; l’avant le monte devant, l’arrière le tire derrière.', 'Tiers externe de la clavicule, acromion et épine de l’omoplate.', 'Face externe de l’humérus (tubérosité deltoïdienne).', 'Le deltoïde a trois faisceaux : antérieur (développés), latéral (élévations latérales, qui élargissent les épaules) et postérieur (oiseau, face pull).'),
  biceps: M('Plie le coude et tourne la paume vers le haut (supination).', 'Chef long : au-dessus de la cavité de l’épaule. Chef court : processus coracoïde de l’omoplate.', 'Tubérosité du radius, juste sous le coude.', 'Le biceps travaille au maximum paume vers le haut. Le curl marteau sollicite davantage le brachial et le brachio-radial, situés dessous et sur l’avant-bras.'),
  triceps: M('Tend le coude ; le chef long aide aussi à ramener le bras en arrière.', 'Chef long : sous la cavité de l’épaule. Chefs latéral et médial : arrière de l’humérus.', 'Olécrane, la pointe du coude.', 'Le triceps fait environ deux tiers du volume du bras. Le chef long est le plus étiré bras au-dessus de la tête, d’où l’intérêt des extensions au-dessus de la tête.'),
  avantbras: M('Plie et tend le poignet et les doigts : c’est la force de la poigne.', 'Fléchisseurs : épicondyle interne du coude. Extenseurs : épicondyle externe.', 'Os du poignet, de la main et des doigts.', 'Ils travaillent dans tous les tirages et le soulevé de terre, dès qu’il faut tenir une charge.'),
  abdos: M('Enroule le buste vers le bassin et gaine le tronc.', 'Pubis.', 'Cartilages des 5e à 7e côtes et bas du sternum (processus xiphoïde).', 'Le grand droit forme les « tablettes ». Les obliques et le transverse, plus profonds, gainent le tronc et le protègent pendant les mouvements lourds.'),
  quads: M('Tend le genou ; le droit fémoral aide aussi à lever la cuisse.', 'Droit fémoral : bassin (épine iliaque antéro-inférieure). Les trois vastes : fémur.', 'Rotule, puis tibia par le tendon rotulien.', 'Le quadriceps a quatre chefs : droit fémoral, vaste latéral, vaste médial et vaste intermédiaire. C’est le muscle principal du squat, de la presse et du leg extension.'),
  ischios: M('Plie le genou et tend la hanche (ramène la cuisse en arrière).', 'Tubérosité ischiatique (l’os sur lequel on s’assoit) ; le chef court du biceps fémoral part du fémur.', 'Haut du tibia et de la fibula, derrière le genou.', 'Trois muscles : biceps fémoral, semi-tendineux et semi-membraneux. Le soulevé de terre roumain les travaille en étirement par la hanche, le leg curl par le genou.'),
  fessiers: M('Tend la hanche et tourne la cuisse vers l’extérieur.', 'Arrière de l’os iliaque, sacrum et coccyx.', 'Haut du fémur (tubérosité glutéale) et bandelette ilio-tibiale.', 'Le grand fessier est le muscle le plus volumineux du corps. Il travaille fort au hip thrust, au squat profond et aux fentes.'),
  adducteurs: M('Rapprochent la cuisse de l’axe du corps (adduction de hanche) et stabilisent le bassin ; le grand adducteur aide aussi à tendre la hanche.', 'Pubis et ischion (branche ischio-pubienne du bassin).', 'Face interne et arrière du fémur (ligne âpre) ; le gracile descend jusqu’au tibia.', 'Groupe de cinq muscles à l’intérieur de la cuisse : long, court et grand adducteur, pectiné et gracile. Ils travaillent beaucoup au squat profond ou pieds larges, aux fentes latérales et à la machine à adducteurs.'),
  mollets: M('Tend la cheville pour monter sur la pointe des pieds (flexion plantaire).', 'Gastrocnémien : bas du fémur, au-dessus du genou. Soléaire : haut du tibia et de la fibula.', 'Calcanéus (talon), par le tendon d’Achille.', 'Le triceps sural réunit le gastrocnémien, plus sollicité jambes tendues (mollets debout), et le soléaire, plus sollicité genoux pliés (mollets assis).'),
};

// Traductions anglaises et italiennes des consignes et des fiches muscles
import { EX_TR, MUSCLE_TR } from './content-tr.js';
EXERCISES.forEach(e => {
  const tr = EX_TR[e.id]; if (!tr) return;
  Object.assign(e.instructions, { en: tr[0], it: tr[2] });
  Object.assign(e.commonMistakes, { en: tr[1], it: tr[3] });
});
for (const lang of ['en', 'it']) for (const [k, v] of Object.entries(MUSCLE_TR[lang])) {
  const m = MUSCLE_INFO[k];
  [m.fn[lang], m.origin[lang], m.insertion[lang], m.description[lang]] = v;
}

// Exercices supplémentaires et variantes
import { addMore, refineMuscles } from './exercises-more.js';
import { FOCUS, applyFocus } from './focus.js';
import { FOOD_CATS, OLD, MORE } from './foods-more.js';
import { MUSCLES_MORE, MUSCLE_ORDER } from './muscles-more.js';
for (const [k, v] of Object.entries(MUSCLES_MORE)) {
  MUSCLES[k] = { fr: v.name[0], en: v.name[1], it: v.name[2] };
  const f = l => ({ fr: v.fr[l], en: v.en[l], it: v.it[l] });
  MUSCLE_INFO[k] = { fn: f(0), origin: f(1), insertion: f(2), description: f(3) };
}
// « Épaules » est remplacé par les trois faisceaux du deltoïde (avant, côté, arrière)
delete MUSCLES.epaules; delete MUSCLE_INFO.epaules;
// Réordonne les muscles de haut en bas du corps
const _m = { ...MUSCLES };
for (const k of Object.keys(MUSCLES)) delete MUSCLES[k];
for (const k of [...MUSCLE_ORDER, ...Object.keys(_m).filter(k => !MUSCLE_ORDER.includes(k))]) MUSCLES[k] = _m[k];
// Noms français : la variante de matériel d'un mouvement va entre parenthèses (avant de créer les variantes)
const FR_NAMES = { incline_bench_press: 'Développé incliné (barre)', db_bench_press: 'Développé couché (haltères)', incline_db_press: 'Développé incliné (haltères)',
  machine_chest_press: 'Développé couché (à la machine)', cable_fly: 'Écarté (à la poulie)', cable_row: 'Tirage horizontal (à la poulie)', lat_pulldown: 'Tirage vertical (à la poulie)',
  barbell_row: 'Rowing (barre)', db_shoulder_press: 'Développé épaules (haltères)', barbell_curl: 'Curl (barre)', db_curl: 'Curl (haltères)',
  pushdown: 'Extension triceps (à la poulie)', cable_crunch: 'Crunch (à la poulie)' };
EXERCISES.forEach(e => { if (FR_NAMES[e.id]) e.name.fr = FR_NAMES[e.id]; });
FR_NAMES.overhead_ext = 'Extension triceps au-dessus de la tête (à la poulie)';
EXERCISES.forEach(e => { if (e.id === 'overhead_ext') e.name.fr = FR_NAMES.overhead_ext; });
// Anglais et italien : noms neutres pour que les variantes (Smith machine…) ne se contredisent pas
const EN_IT = { bench_press: ['Bench press', 'Panca piana'], incline_bench_press: ['Incline bench press', 'Panca inclinata'], squat: ['Squat', 'Squat'], ohp: ['Overhead press', 'Lento avanti'] };
EXERCISES.forEach(e => { const r = EN_IT[e.id]; if (r) { e.name.en = r[0]; e.name.it = r[1]; } });
addMore(EXERCISES);
refineMuscles(EXERCISES);
applyFocus(EXERCISES);
export { FOCUS };
