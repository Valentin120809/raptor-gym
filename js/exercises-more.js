// Exercices supplémentaires et variantes (chaque variante est un exercice à part entière).
// B = nouvel exercice de base ; V = variante d'un exercice existant (nom de base + précision entre parenthèses).
// Les consignes d'une variante reprennent celles de l'exercice de base, précédées d'une note.

const C3 = [3, 1, 1, 0], I3 = [2, 0, 1, 1];

// Notes communes [fr, en, it]
const UNI_ARM = ['Un bras à la fois : commence par ton côté le plus faible, fais le même nombre de reps de l’autre côté et note le poids d’une seule main.', 'One arm at a time: start with your weaker side, match the reps on the other side and log the weight for one hand.', 'Un braccio alla volta: inizia dal lato più debole, fai le stesse ripetizioni dall’altro e annota il peso di una sola mano.'];
const UNI_LEG = ['Une jambe à la fois : commence par ton côté le plus faible, fais le même nombre de reps de l’autre côté et note la charge d’un seul côté.', 'One leg at a time: start with your weaker side, match the reps on the other side and log the load for one side.', 'Una gamba alla volta: inizia dal lato più debole, fai le stesse ripetizioni dall’altro e annota il carico di un solo lato.'];
const SMITH = ['Barre guidée : plus stable, mais la trajectoire est imposée. Le poids de la barre varie selon les machines, note toujours de la même façon.', 'Guided bar: more stable, but the path is fixed. Bar weight varies between machines, so log it the same way every time.', 'Bilanciere guidato: più stabile, ma la traiettoria è fissa. Il peso del bilanciere varia da macchina a macchina, annotalo sempre allo stesso modo.'];
const PAUSE = ['Marque un arrêt de 1 à 2 secondes en bas, sans relâcher la tension, avant de remonter.', 'Pause for 1–2 seconds at the bottom, staying tight, before coming up.', 'Fai una pausa di 1-2 secondi in basso, senza perdere tensione, prima di risalire.'];
const WEIGHTED = ['Ajoute du poids avec une ceinture de lest, un gilet ou un haltère. Note uniquement la charge ajoutée.', 'Add weight with a dip belt, vest or dumbbell. Log only the added load.', 'Aggiungi peso con cintura, giubbotto o manubrio. Annota solo il carico aggiunto.'];
const ASSIST = ['La machine porte une partie de ton poids. Note la charge d’assistance : plus elle baisse, plus tu progresses.', 'The machine supports part of your body weight. Log the assistance load: the lower it gets, the stronger you are.', 'La macchina sostiene parte del tuo peso. Annota il carico di assistenza: più scende, più stai migliorando.'];
const NEUTRAL = ['Paumes face à face : souvent plus confortable pour les épaules et les coudes.', 'Palms facing each other: often easier on the shoulders and elbows.', 'Palmi uno di fronte all’altro: spesso più comodo per spalle e gomiti.'];
const WIDE = ['Écarte davantage les mains : l’amplitude est plus courte et les épaules travaillent un peu plus.', 'Take a wider grip: shorter range of motion and a bit more shoulder work.', 'Presa più larga: escursione più corta e un po’ più di lavoro per le spalle.'];
const CLOSE = ['Rapproche les mains : l’exercice sollicite davantage les bras.', 'Bring your hands closer: the arms do more of the work.', 'Avvicina le mani: le braccia lavorano di più.'];
const SUPI = ['Paumes vers le haut (supination) : les biceps participent davantage.', 'Palms up (underhand grip): the biceps work more.', 'Palmi in su (presa supina): i bicipiti lavorano di più.'];
const CABLE = ['À la poulie, la tension reste constante sur toute l’amplitude.', 'On a cable the tension stays constant through the whole range.', 'Ai cavi la tensione resta costante per tutta l’escursione.'];
const MACHINE = ['À la machine, le mouvement est guidé : idéal pour pousser près de l’échec en sécurité.', 'On a machine the movement is guided: great for pushing close to failure safely.', 'Alla macchina il movimento è guidato: ideale per arrivare vicino al cedimento in sicurezza.'];
const EZ = ['La barre EZ, coudée, soulage les poignets.', 'The angled EZ bar is easier on the wrists.', 'Il bilanciere EZ, sagomato, alleggerisce i polsi.'];
const DB = ['Aux haltères, chaque bras travaille seul : l’amplitude est plus grande et les déséquilibres se voient.', 'With dumbbells each arm works on its own: more range of motion and imbalances show up.', 'Con i manubri ogni braccio lavora da solo: più escursione e gli squilibri si vedono.'];

export function addMore(EXERCISES) {
  const byId = id => EXERCISES.find(e => e.id === id);
  const L3 = a => ({ fr: a[0], en: a[1], it: a[2] });

  function B(id, name, eq, cat, region, pm, sm, ins, mis, tempo) {
    EXERCISES.push({
      id, name: L3(name), equipment: eq, category: cat, bodyRegion: region, primaryMuscles: pm, secondaryMuscles: sm,
      instructions: L3(ins), commonMistakes: L3(mis), tempo: tempo || (cat === 'compound' ? C3 : I3), videoQuery: name[1] + ' technique',
    });
  }
  function V(id, baseId, suffix, over = {}, note = null) {
    const b = byId(baseId);
    if (!b) throw new Error('base inconnue : ' + baseId);
    const nm = (base, suf) => { const m = base.match(/^(.*) \(([^()]*)\)$/); return m ? `${m[1]} (${m[2]}, ${suf})` : `${base} (${suf})`; };
    const name = over.full ? L3(over.full) : { fr: nm(b.name.fr, suffix[0]), en: nm(b.name.en, suffix[1]), it: nm(b.name.it, suffix[2]) };
    const ins = {}, mis = {};
    for (const [k, l] of [['fr', 0], ['en', 1], ['it', 2]]) {
      ins[k] = [...(note ? [note[l]] : []), ...((b.instructions[k] || b.instructions.fr) || [])];
      mis[k] = [...((b.commonMistakes[k] || b.commonMistakes.fr) || [])];
    }
    EXERCISES.push({
      id, name, equipment: over.eq || b.equipment, category: over.cat || b.category, bodyRegion: over.region || b.bodyRegion,
      primaryMuscles: over.pm || b.primaryMuscles, secondaryMuscles: over.sm || b.secondaryMuscles,
      instructions: ins, commonMistakes: mis, tempo: b.tempo, videoQuery: name.en + ' technique',
    });
  }
  const UA = ['unilatéral', 'single-arm', 'unilaterale'], UL = ['unilatéral', 'single-leg', 'unilaterale'];
  const SM = ['à la Smith machine', 'Smith machine', 'al Multipower'];

  // ===== Pectoraux =====
  B('decline_bench_press', ['Développé décliné (barre)', 'Decline bench press', 'Panca declinata'], 'barbell', 'compound', 'upper', ['pecs'], ['triceps', 'epaules'],
    [['Banc décliné de 15 à 30°, pieds calés sous les boudins.', 'Descends la barre vers le bas des pectoraux.', 'Pousse en gardant les omoplates serrées.'], ['Bench declined 15–30°, feet locked under the pads.', 'Lower the bar to your lower chest.', 'Press while keeping your shoulder blades squeezed.'], ['Panca declinata di 15-30°, piedi bloccati sotto i rulli.', 'Porta il bilanciere verso il basso petto.', 'Spingi mantenendo le scapole addotte.']],
    [['Descendre la barre vers le cou.'], ['Lowering the bar toward your neck.'], ['Portare il bilanciere verso il collo.']]);
  B('db_fly', ['Écarté (haltères)', 'Dumbbell fly', 'Croci con manubri'], 'dumbbell', 'isolation', 'upper', ['pecs'], ['epaules'],
    [['Allongé, haltères au-dessus de la poitrine, coudes légèrement fléchis.', 'Ouvre les bras en arc de cercle jusqu’à l’étirement des pectoraux.', 'Referme en gardant le même angle aux coudes.'], ['Lying down, dumbbells over your chest, elbows slightly bent.', 'Open your arms in an arc until your chest stretches.', 'Bring them back keeping the same elbow angle.'], ['Sdraiato, manubri sopra il petto, gomiti leggermente piegati.', 'Apri le braccia ad arco fino all’allungamento dei pettorali.', 'Richiudi mantenendo lo stesso angolo ai gomiti.']],
    [['Descendre trop bas avec des charges lourdes.'], ['Going too deep with heavy weights.'], ['Scendere troppo con carichi pesanti.']]);
  B('db_pullover', ['Pull-over (haltère)', 'Dumbbell pullover', 'Pullover con manubrio'], 'dumbbell', 'isolation', 'upper', ['pecs', 'dos'], ['triceps'],
    [['Haut du dos en travers d’un banc, un haltère tenu à deux mains au-dessus de la poitrine.', 'Descends l’haltère derrière la tête, bras presque tendus.', 'Ramène-le au-dessus de la poitrine.'], ['Upper back across a bench, one dumbbell held in both hands over your chest.', 'Lower it behind your head with arms almost straight.', 'Bring it back over your chest.'], ['Parte alta della schiena trasversale su una panca, un manubrio a due mani sopra il petto.', 'Porta il manubrio dietro la testa a braccia quasi tese.', 'Riportalo sopra il petto.']],
    [['Plier les coudes comme pour une extension triceps.'], ['Bending the elbows like a triceps extension.'], ['Piegare i gomiti come in un’estensione per tricipiti.']]);
  V('bench_press_wide', 'bench_press', ['prise large', 'wide grip', 'presa larga'], {}, WIDE);
  V('bench_press_paused', 'bench_press', ['pause en bas', 'paused', 'con fermo'], {}, PAUSE);
  V('bench_press_smith', 'bench_press', SM, { eq: 'smith' }, SMITH);
  V('incline_bench_smith', 'incline_bench_press', SM, { eq: 'smith' }, SMITH);
  V('decline_bench_smith', 'decline_bench_press', SM, { eq: 'smith' }, SMITH);
  V('db_bench_uni', 'db_bench_press', UA, {}, UNI_ARM);
  V('db_bench_neutral', 'db_bench_press', ['prise neutre', 'neutral grip', 'presa neutra'], {}, NEUTRAL);
  V('db_bench_decline', 'db_bench_press', ['banc décliné', 'decline', 'panca declinata'], {}, ['Banc décliné de 15 à 30° : le bas des pectoraux travaille davantage.', 'Bench declined 15–30°: more lower-chest work.', 'Panca declinata di 15-30°: lavora di più la parte bassa del petto.']);
  V('incline_db_uni', 'incline_db_press', UA, {}, UNI_ARM);
  V('incline_db_neutral', 'incline_db_press', ['prise neutre', 'neutral grip', 'presa neutra'], {}, NEUTRAL);
  V('chest_press_uni', 'machine_chest_press', UA, {}, UNI_ARM);
  V('chest_press_incline', 'machine_chest_press', ['inclinée', 'incline', 'inclinata'], {}, ['Version inclinée de la machine : vise le haut des pectoraux.', 'Incline version of the machine: targets the upper chest.', 'Versione inclinata della macchina: punta alla parte alta del petto.']);
  V('cable_fly_low_high', 'cable_fly', ['de bas en haut', 'low to high', 'dal basso verso l’alto'], {}, ['Poulies en bas : ramène les mains vers le haut, à hauteur du menton, pour viser le haut des pectoraux.', 'Pulleys low: bring your hands up to chin height to target the upper chest.', 'Cavi in basso: porta le mani verso l’alto, all’altezza del mento, per la parte alta del petto.']);
  V('cable_fly_high_low', 'cable_fly', ['de haut en bas', 'high to low', 'dall’alto verso il basso'], {}, ['Poulies en haut : ramène les mains vers le bas, devant le bassin, pour viser le bas des pectoraux.', 'Pulleys high: bring your hands down in front of your hips to target the lower chest.', 'Cavi in alto: porta le mani verso il basso, davanti al bacino, per la parte bassa del petto.']);
  V('cable_fly_uni', 'cable_fly', UA, {}, UNI_ARM);
  V('db_fly_incline', 'db_fly', ['banc incliné', 'incline', 'panca inclinata'], {}, ['Banc incliné à 30° : le haut des pectoraux travaille davantage.', 'Bench inclined at 30°: more upper-chest work.', 'Panca inclinata a 30°: lavora di più la parte alta del petto.']);
  V('incline_bench_close', 'incline_bench_press', [], { full: ['Développé incliné (barre, prise serrée)', 'Close-grip incline bench press', 'Panca inclinata (bilanciere, presa stretta)'], sm: ['triceps', 'epaules'] }, CLOSE);
  V('chest_press_decline', 'machine_chest_press', [], { full: ['Développé décliné (à la machine)', 'Decline chest press (machine)', 'Chest press declinata (alla macchina)'] }, ['Version déclinée de la machine : vise le bas des pectoraux.', 'Decline version of the machine: targets the lower chest.', 'Versione declinata della macchina: punta alla parte bassa del petto.']);
  V('db_fly_decline', 'db_fly', [], { full: ['Écarté (haltères, banc décliné)', 'Decline dumbbell fly', 'Croci con manubri (panca declinata)'] }, ['Banc décliné de 15 à 30°, pieds calés : le bas des pectoraux travaille davantage.', 'Bench declined 15–30°, feet locked in: more lower-chest work.', 'Panca declinata di 15-30°, piedi bloccati: lavora di più la parte bassa del petto.']);
  V('cable_fly_incline', 'cable_fly', [], { full: ['Écarté (à la poulie, banc incliné)', 'Incline cable fly', 'Croci ai cavi (panca inclinata)'] }, ['Banc incliné à 30° placé entre deux poulies basses : le haut des pectoraux reste sous tension du début à la fin.', 'Bench inclined at 30° between two low pulleys: the upper chest stays under tension all the way.', 'Panca inclinata a 30° tra due cavi bassi: la parte alta del petto resta in tensione per tutto il movimento.']);
  V('push_up_incline', 'push_up', [], { full: ['Pompes (mains surélevées)', 'Incline push-up (hands elevated)', 'Piegamenti (mani rialzate)'] }, ['Mains posées sur un banc ou une barre : plus facile, vise davantage le bas des pectoraux.', 'Hands on a bench or bar: easier, and more lower-chest work.', 'Mani su una panca o un bilanciere: più facile, più lavoro sulla parte bassa del petto.']);
  V('push_up_decline', 'push_up', ['pieds surélevés', 'feet elevated', 'piedi rialzati'], {}, ['Pieds posés sur un banc : plus difficile, vise le haut des pectoraux.', 'Feet on a bench: harder, and more upper-chest work.', 'Piedi su una panca: più difficile, più lavoro sulla parte alta del petto.']);
  V('push_up_knees', 'push_up', ['sur les genoux', 'on knees', 'sulle ginocchia'], {}, ['Genoux au sol : version plus facile pour débuter ou finir une série.', 'Knees on the floor: an easier version to start out or finish a set.', 'Ginocchia a terra: versione più facile per iniziare o finire una serie.']);
  V('push_up_diamond', 'push_up', ['mains serrées, diamant', 'diamond', 'a diamante'], { pm: ['triceps', 'pecs'] }, ['Mains rapprochées sous la poitrine, pouces et index formant un losange : les triceps travaillent beaucoup plus.', 'Hands together under your chest, thumbs and index fingers forming a diamond: much more triceps work.', 'Mani vicine sotto il petto, pollici e indici a forma di rombo: i tricipiti lavorano molto di più.']);
  V('push_up_weighted', 'push_up', ['lestées', 'weighted', 'zavorrati'], {}, ['Ajoute un disque sur le haut du dos ou un gilet lesté. Note uniquement la charge ajoutée.', 'Put a plate on your upper back or wear a weighted vest. Log only the added load.', 'Metti un disco sulla parte alta della schiena o un giubbotto zavorrato. Annota solo il carico aggiunto.']);
  V('dips_weighted', 'dips', ['lestés', 'weighted', 'zavorrati'], {}, WEIGHTED);
  V('dips_assisted', 'dips', ['assistés à la machine', 'assisted machine', 'assistiti alla macchina'], { eq: 'machine' }, ASSIST);
  // v1.55 : les deux façons de faire les dips, en exercices séparés (l'ancien « Dips » reste pour les anciennes données)
  V('dips_chest', 'dips', ['focus pecs, buste penché', 'chest focus, leaning forward', 'focus petto, busto inclinato'], { pm: ['pecs'], sm: ['triceps', 'epaules'] },
    ['Buste penché en avant (environ 30°), jambes vers l’arrière, coudes un peu écartés : les pectoraux font une plus grande part du travail, surtout leur partie basse.', 'Torso leaning forward (about 30°), legs back, elbows slightly flared: your chest does a bigger share of the work, especially the lower part.', 'Busto inclinato in avanti (circa 30°), gambe indietro, gomiti leggermente aperti: il petto fa una parte maggiore del lavoro, soprattutto la zona bassa.']);
  V('dips_triceps', 'dips', ['focus triceps, buste droit', 'triceps focus, upright', 'focus tricipiti, busto dritto'], { pm: ['triceps'], sm: ['pecs', 'epaules'] },
    ['Buste le plus droit possible, coudes serrés le long du corps, descente jusqu’à environ 90° aux coudes : les triceps font la plus grande part du travail.', 'Torso as upright as possible, elbows tucked in, lower to about 90° at the elbows: your triceps do most of the work.', 'Busto il più dritto possibile, gomiti stretti lungo il corpo, scendi fino a circa 90° ai gomiti: i tricipiti fanno la maggior parte del lavoro.']);

  // ===== Dos =====
  B('chin_up', ['Tractions (prise supination)', 'Chin-up', 'Trazioni presa supina'], 'bodyweight', 'compound', 'upper', ['dos', 'biceps'], ['avantbras'],
    [['Suspendu, paumes vers toi, mains à largeur d’épaules.', 'Tire jusqu’à passer le menton au-dessus de la barre.', 'Redescends bras tendus de façon contrôlée.'], ['Hang with palms facing you, hands shoulder-width apart.', 'Pull until your chin clears the bar.', 'Lower under control to straight arms.'], ['In sospensione, palmi verso di te, mani alla larghezza delle spalle.', 'Tira finché il mento supera la sbarra.', 'Scendi in modo controllato fino a braccia tese.']],
    [['Ne pas descendre jusqu’en bas.'], ['Not going all the way down.'], ['Non scendere fino in fondo.']]);
  B('tbar_row', ['Rowing T-bar', 'T-bar row', 'Rematore T-bar'], 'barbell', 'compound', 'upper', ['dos'], ['biceps', 'traps', 'lombaires'],
    [['À cheval sur la barre, buste penché, dos plat.', 'Tire la poignée vers le bas de la poitrine.', 'Redescends jusqu’à bras tendus.'], ['Straddle the bar, torso bent over, back flat.', 'Pull the handle to your lower chest.', 'Lower to straight arms.'], ['A cavallo del bilanciere, busto inclinato, schiena piatta.', 'Tira la maniglia verso il basso petto.', 'Scendi fino a braccia tese.']],
    [['Se redresser pour soulever plus lourd.'], ['Standing up to lift more weight.'], ['Raddrizzarsi per sollevare di più.']]);
  B('machine_row', ['Rowing (à la machine)', 'Machine row', 'Rematore alla macchina'], 'machine', 'compound', 'upper', ['dos'], ['biceps', 'traps'],
    [['Poitrine contre l’appui, bras tendus vers les poignées.', 'Tire les coudes vers l’arrière en serrant les omoplates.', 'Reviens lentement jusqu’à l’étirement.'], ['Chest against the pad, arms reaching for the handles.', 'Drive your elbows back, squeezing your shoulder blades.', 'Return slowly to the stretch.'], ['Petto contro l’appoggio, braccia tese verso le maniglie.', 'Porta i gomiti indietro stringendo le scapole.', 'Torna lentamente fino all’allungamento.']],
    [['Décoller la poitrine de l’appui.'], ['Lifting your chest off the pad.'], ['Staccare il petto dall’appoggio.']]);
  B('straight_arm_pulldown', ['Tirage bras tendus (à la poulie)', 'Straight-arm pulldown', 'Pulldown a braccia tese'], 'cable', 'isolation', 'upper', ['dos'], ['triceps'],
    [['Debout face à la poulie haute, bras presque tendus, buste légèrement penché.', 'Ramène la barre vers les cuisses en gardant les bras tendus.', 'Remonte lentement.'], ['Stand facing a high pulley, arms almost straight, leaning slightly forward.', 'Sweep the bar down to your thighs keeping your arms straight.', 'Return slowly.'], ['In piedi davanti al cavo alto, braccia quasi tese, busto leggermente inclinato.', 'Porta la barra verso le cosce tenendo le braccia tese.', 'Risali lentamente.']],
    [['Plier les coudes : ça devient un exercice de triceps.'], ['Bending the elbows: it turns into a triceps exercise.'], ['Piegare i gomiti: diventa un esercizio per tricipiti.']]);
  B('inverted_row', ['Rowing inversé', 'Inverted row', 'Rematore inverso'], 'bodyweight', 'compound', 'upper', ['dos'], ['biceps', 'traps'],
    [['Sous une barre basse, corps gainé et droit, talons au sol.', 'Tire la poitrine vers la barre.', 'Redescends bras tendus.'], ['Under a low bar, body braced and straight, heels on the floor.', 'Pull your chest to the bar.', 'Lower to straight arms.'], ['Sotto una sbarra bassa, corpo in tensione e dritto, talloni a terra.', 'Tira il petto verso la sbarra.', 'Scendi a braccia tese.']],
    [['Laisser tomber les hanches.'], ['Letting your hips sag.'], ['Far cadere i fianchi.']]);
  B('back_extension', ['Extension lombaire au banc', 'Back extension', 'Iperestensioni'], 'bodyweight', 'isolation', 'core', ['lombaires'], ['fessiers', 'ischios'],
    [['Hanches calées sur le banc à 45°, bras croisés sur la poitrine.', 'Descends le buste en gardant le dos plat.', 'Remonte jusqu’à l’alignement du corps.'], ['Hips on the 45° bench pad, arms crossed on your chest.', 'Lower your torso keeping your back flat.', 'Come up until your body is in line.'], ['Anche sull’appoggio della panca a 45°, braccia incrociate sul petto.', 'Scendi con il busto tenendo la schiena piatta.', 'Risali fino ad allineare il corpo.']],
    [['Monter trop haut en cambrant fort.'], ['Going too high and over-arching.'], ['Salire troppo inarcando molto.']]);
  B('good_morning', ['Good morning', 'Good morning', 'Good morning'], 'barbell', 'compound', 'lower', ['ischios', 'lombaires'], ['fessiers'],
    [['Barre sur le haut du dos, genoux légèrement fléchis.', 'Penche le buste en reculant les hanches, dos plat.', 'Remonte en poussant les hanches vers l’avant.'], ['Bar on your upper back, knees slightly bent.', 'Hinge forward by pushing your hips back, back flat.', 'Come up by driving your hips forward.'], ['Bilanciere sulla parte alta della schiena, ginocchia leggermente piegate.', 'Inclina il busto portando indietro le anche, schiena piatta.', 'Risali spingendo le anche in avanti.']],
    [['Arrondir le dos.'], ['Rounding your back.'], ['Arrotondare la schiena.']]);
  V('pull_up_weighted', 'pull_up', ['lestées', 'weighted', 'zavorrate'], {}, WEIGHTED);
  V('pull_up_assisted', 'pull_up', ['assistées à la machine', 'assisted machine', 'assistite alla macchina'], { eq: 'machine' }, ASSIST);
  V('pull_up_neutral', 'pull_up', ['prise neutre', 'neutral grip', 'presa neutra'], {}, NEUTRAL);
  V('pull_up_wide', 'pull_up', ['prise large', 'wide grip', 'presa larga'], {}, ['Mains bien plus larges que les épaules : l’amplitude est plus courte, le haut du dos travaille davantage.', 'Hands well outside your shoulders: shorter range, more upper-back work.', 'Mani ben più larghe delle spalle: escursione più corta, più lavoro per la parte alta della schiena.']);
  V('chin_up_weighted', 'chin_up', ['lestées', 'weighted', 'zavorrate'], {}, WEIGHTED);
  V('lat_pulldown_close', 'lat_pulldown', ['prise serrée neutre', 'close neutral grip', 'presa stretta neutra'], {}, NEUTRAL);
  V('lat_pulldown_supi', 'lat_pulldown', ['prise supination', 'underhand grip', 'presa supina'], { sm: ['biceps'] }, SUPI);
  V('lat_pulldown_uni', 'lat_pulldown', UA, {}, UNI_ARM);
  V('barbell_row_pendlay', 'barbell_row', ['Pendlay, depuis le sol', 'Pendlay', 'Pendlay'], {}, ['Buste à l’horizontale, la barre repose au sol entre chaque répétition : tire de façon explosive.', 'Torso parallel to the floor, the bar rests on the floor between reps: pull explosively.', 'Busto parallelo al pavimento, il bilanciere torna a terra a ogni ripetizione: tira in modo esplosivo.']);
  V('barbell_row_supi', 'barbell_row', ['prise supination', 'underhand grip', 'presa supina'], {}, SUPI);
  V('db_row_chest', 'db_row', [], { full: ['Rowing haltères (poitrine sur banc incliné)', 'Chest-supported dumbbell row', 'Rematore con manubri (petto su panca inclinata)'], sm: ['biceps', 'traps'] }, ['Allongé sur le ventre sur un banc incliné à 30°, tire les deux haltères en même temps : le bas du dos ne travaille pas.', 'Lie face down on a bench inclined at 30° and row both dumbbells at once: no lower-back strain.', 'Sdraiato a pancia in giù su una panca a 30°, tira i due manubri insieme: la zona lombare non lavora.']);
  V('cable_row_wide', 'cable_row', ['prise large', 'wide grip', 'presa larga'], {}, ['Barre large et coudes écartés : le haut du dos et l’arrière des épaules travaillent davantage.', 'Wide bar with elbows flared: more upper-back and rear-delt work.', 'Barra larga e gomiti aperti: più lavoro per la parte alta della schiena e i deltoidi posteriori.']);
  V('cable_row_uni', 'cable_row', UA, {}, UNI_ARM);
  V('machine_row_uni', 'machine_row', UA, {}, UNI_ARM);
  // v1.36 : prise neutre (demande de Valentin : « seated row prise neutre » pour le haut du dos)
  const NEU_ROW = ['Poignées parallèles (paumes face à face) assez larges, coudes un peu écartés du buste : le haut du dos (rhomboïdes, trapèzes moyens) et l’arrière des épaules travaillent davantage. Serre les omoplates en fin de mouvement.', 'Wide parallel handles (palms facing), elbows slightly flared: more upper-back (rhomboids, mid traps) and rear-delt work. Squeeze your shoulder blades at the end.', 'Maniglie parallele larghe (palmi uno di fronte all’altro), gomiti un po’ aperti: più lavoro per la parte alta della schiena (romboidi, trapezio medio) e i deltoidi posteriori. Stringi le scapole alla fine.'];
  V('cable_row_neutral', 'cable_row', ['prise neutre', 'neutral grip', 'presa neutra'], {}, NEU_ROW);
  V('machine_row_neutral', 'machine_row', ['prise neutre', 'neutral grip', 'presa neutra'], {}, NEU_ROW);
  // v1.42 (demandes de Valentin) : seated row en pronation pour le haut du dos ; « Archer » pour l'arrière d'épaule
  V('machine_row_pron', 'machine_row', ['prise pronation', 'overhand grip', 'presa prona'], {}, ['Poignées horizontales, paumes vers le sol, mains plus larges que les épaules : tire vers le bas des pectoraux, coudes écartés, et serre les omoplates (trapèzes, rhomboïdes, arrière d’épaule).', 'Horizontal handles, palms down, hands wider than your shoulders: pull to your lower chest with elbows flared and squeeze your shoulder blades (traps, rhomboids, rear delts).', 'Impugnature orizzontali, palmi verso il basso, mani più larghe delle spalle: tira verso la parte bassa del petto, gomiti aperti, e stringi le scapole (trapezi, romboidi, deltoidi posteriori).']);
  B('archer_pull', ['Tirage archer (à la poulie, unilatéral)', 'Archer pull (cable, single-arm)', 'Tirata dell’arciere (ai cavi, unilaterale)'], 'cable', 'isolation', 'upper', ['delt_post'], ['rhomboides', 'traps', 'dos', 'biceps'],
    [['Poulie réglée un peu au-dessus de l’épaule, poignée simple. Face à la machine, un pied en avant.', 'Tiens la poignée d’une main, bras tendu vers la poulie.', 'Tire comme pour bander un arc : coude haut et vers l’extérieur, main vers l’oreille, buste qui pivote un peu.', 'Serre une seconde, reviens lentement, puis change de côté.'],
      ['Set the pulley a bit above shoulder height with a single handle. Face the machine, one foot forward.', 'Hold the handle in one hand, arm straight toward the pulley.', 'Pull as if drawing a bow: elbow high and out, hand toward your ear, torso turning slightly.', 'Squeeze for a second, return slowly, then switch sides.'],
      ['Carrucola un po’ sopra la spalla, maniglia singola. Di fronte alla macchina, un piede avanti.', 'Tieni la maniglia con una mano, braccio teso verso la carrucola.', 'Tira come per tendere un arco: gomito alto e in fuori, mano verso l’orecchio, busto che ruota un po’.', 'Stringi un secondo, torna lentamente, poi cambia lato.']],
    [['Baisser le coude : le travail part dans le grand dorsal.', 'Tirer avec l’élan du buste.'], ['Dropping the elbow: the work moves to the lats.', 'Using torso momentum to pull.'], ['Abbassare il gomito: il lavoro passa al gran dorsale.', 'Tirare con lo slancio del busto.']]);
  V('tbar_row_chest', 'tbar_row', ['appui poitrine', 'chest-supported', 'con appoggio al petto'], { eq: 'machine' }, ['Version machine avec appui pour la poitrine : le bas du dos est soulagé.', 'Machine version with a chest pad: the lower back is spared.', 'Versione alla macchina con appoggio per il petto: la zona lombare è scaricata.']);
  V('deadlift_sumo', 'deadlift', ['sumo', 'sumo', 'sumo'], { pm: ['fessiers', 'quads', 'ischios'], sm: ['dos', 'lombaires', 'traps', 'avantbras'] }, ['Pieds très écartés, pointes vers l’extérieur, mains à l’intérieur des genoux : le buste reste plus droit.', 'Very wide stance, toes out, hands inside your knees: your torso stays more upright.', 'Piedi molto larghi, punte in fuori, mani all’interno delle ginocchia: il busto resta più dritto.']);
  V('rack_pull', 'deadlift', ['partiel depuis des cales', 'rack pull', 'parziale dai supporti'], { pm: ['dos', 'traps', 'lombaires'], sm: ['fessiers', 'ischios', 'avantbras'] }, ['La barre part à hauteur des genoux : amplitude réduite, charges plus lourdes, plus de travail pour le haut du dos.', 'The bar starts at knee height: shorter range, heavier loads, more upper-back work.', 'Il bilanciere parte all’altezza delle ginocchia: escursione ridotta, carichi più pesanti, più lavoro per la parte alta della schiena.']);
  V('deadlift_trapbar', 'deadlift', ['barre hexagonale', 'trap bar', 'trap bar'], { pm: ['quads', 'fessiers', 'ischios'] }, ['Tu te places à l’intérieur de la barre hexagonale, poignées neutres : le mouvement est entre le squat et le soulevé de terre.', 'You stand inside the hex bar with neutral handles: the lift sits between a squat and a deadlift.', 'Ti posizioni dentro il bilanciere esagonale, prese neutre: il movimento sta tra squat e stacco.']);
  V('back_extension_weighted', 'back_extension', ['lestée', 'weighted', 'zavorrata'], {}, ['Tiens un disque contre la poitrine. Note uniquement la charge ajoutée.', 'Hold a plate against your chest. Log only the added load.', 'Tieni un disco contro il petto. Annota solo il carico aggiunto.']);

  // ===== Épaules =====
  B('arnold_press', ['Développé Arnold', 'Arnold press', 'Arnold press'], 'dumbbell', 'compound', 'upper', ['epaules'], ['triceps'],
    [['Assis, haltères devant le visage, paumes vers toi.', 'Pousse au-dessus de la tête en tournant les paumes vers l’avant.', 'Redescends en refaisant la rotation inverse.'], ['Seated, dumbbells in front of your face, palms facing you.', 'Press overhead while turning your palms forward.', 'Lower while reversing the rotation.'], ['Seduto, manubri davanti al viso, palmi verso di te.', 'Spingi sopra la testa ruotando i palmi in avanti.', 'Scendi rifacendo la rotazione al contrario.']],
    [['Aller trop vite et perdre le contrôle de la rotation.'], ['Rushing and losing control of the rotation.'], ['Andare troppo veloce e perdere il controllo della rotazione.']]);
  B('front_raise', ['Élévations frontales', 'Front raise', 'Alzate frontali'], 'dumbbell', 'isolation', 'upper', ['epaules'], ['pecs'],
    [['Debout, haltères devant les cuisses.', 'Monte les bras devant toi jusqu’à hauteur d’épaules.', 'Redescends lentement.'], ['Standing, dumbbells in front of your thighs.', 'Raise your arms in front of you to shoulder height.', 'Lower slowly.'], ['In piedi, manubri davanti alle cosce.', 'Alza le braccia davanti a te fino all’altezza delle spalle.', 'Scendi lentamente.']],
    [['Se pencher en arrière.'], ['Leaning back.'], ['Inclinarsi all’indietro.']]);
  B('upright_row', ['Rowing menton', 'Upright row', 'Tirate al mento'], 'barbell', 'compound', 'upper', ['epaules', 'traps'], ['biceps'],
    [['Debout, barre devant les cuisses, mains à largeur d’épaules.', 'Tire la barre vers le haut en menant avec les coudes, jusqu’au bas de la poitrine.', 'Redescends lentement.'], ['Standing, bar in front of your thighs, hands shoulder-width apart.', 'Pull the bar up leading with your elbows, to your lower chest.', 'Lower slowly.'], ['In piedi, bilanciere davanti alle cosce, mani alla larghezza delle spalle.', 'Tira il bilanciere verso l’alto guidando con i gomiti, fino al basso petto.', 'Scendi lentamente.']],
    [['Mains trop serrées et barre trop haute : ça peut gêner les épaules.'], ['Hands too close and bar too high: it can bother your shoulders.'], ['Mani troppo strette e bilanciere troppo alto: può dare fastidio alle spalle.']]);
  B('machine_shoulder_press', ['Développé épaules (à la machine)', 'Machine shoulder press', 'Shoulder press alla macchina'], 'machine', 'compound', 'upper', ['epaules'], ['triceps'],
    [['Règle le siège pour que les poignées soient à hauteur d’épaules.', 'Pousse au-dessus de la tête sans verrouiller les coudes.', 'Redescends lentement.'], ['Set the seat so the handles are at shoulder height.', 'Press overhead without locking your elbows.', 'Lower slowly.'], ['Regola il sedile perché le maniglie siano all’altezza delle spalle.', 'Spingi sopra la testa senza bloccare i gomiti.', 'Scendi lentamente.']],
    [['Décoller le dos du dossier.'], ['Lifting your back off the pad.'], ['Staccare la schiena dallo schienale.']]);
  B('landmine_press', ['Développé landmine', 'Landmine press', 'Landmine press'], 'barbell', 'compound', 'upper', ['epaules', 'pecs'], ['triceps', 'abdos'],
    [['Un bout de barre calé au sol, l’autre tenu à hauteur d’épaule.', 'Pousse la barre vers l’avant et le haut.', 'Redescends à l’épaule.'], ['One end of the bar anchored on the floor, the other held at shoulder height.', 'Press the bar up and forward.', 'Lower it back to your shoulder.']
      , ['Un’estremità del bilanciere bloccata a terra, l’altra all’altezza della spalla.', 'Spingi il bilanciere in avanti e verso l’alto.', 'Riportalo alla spalla.']],
    [['Cambrer le bas du dos.'], ['Arching your lower back.'], ['Inarcare la zona lombare.']]);
  V('ohp_seated', 'ohp', ['assis', 'seated', 'da seduto'], {}, ['Assis, dos contre un dossier droit : moins de triche avec les jambes et le dos.', 'Seated against an upright back pad: less cheating with your legs and back.', 'Seduto contro uno schienale dritto: meno aiuto da gambe e schiena.']);
  V('ohp_smith', 'ohp', SM, { eq: 'smith' }, SMITH);
  V('push_press', 'ohp', ['push press, avec élan des jambes', 'push press', 'push press'], { sm: ['triceps', 'quads'] }, ['Plie légèrement les genoux puis tends-les d’un coup pour lancer la barre : charges plus lourdes que le développé strict.', 'Dip slightly at the knees then drive up to launch the bar: heavier loads than a strict press.', 'Piega leggermente le ginocchia e poi distendile di colpo per lanciare il bilanciere: carichi più pesanti della spinta stretta.']);
  V('db_shoulder_uni', 'db_shoulder_press', UA, {}, UNI_ARM);
  V('db_shoulder_standing', 'db_shoulder_press', ['debout', 'standing', 'in piedi'], {}, ['Debout, fessiers et abdos serrés : le tronc travaille aussi pour rester stable.', 'Standing with glutes and abs tight: your core works to stay stable.', 'In piedi, glutei e addominali contratti: anche il tronco lavora per restare stabile.']);
  V('machine_shoulder_uni', 'machine_shoulder_press', UA, {}, UNI_ARM);
  V('landmine_press_uni', 'landmine_press', UA, {}, UNI_ARM);
  V('lateral_raise_uni', 'lateral_raise', UA, {}, UNI_ARM);
  V('cable_lateral_raise', 'lateral_raise', ['à la poulie', 'cable', 'ai cavi'], { eq: 'cable' }, CABLE);
  V('cable_lateral_raise_uni', 'lateral_raise', ['à la poulie, unilatéral', 'single-arm cable', 'ai cavi, unilaterale'], { eq: 'cable' }, UNI_ARM);
  V('machine_lateral_raise', 'lateral_raise', ['à la machine', 'machine', 'alla macchina'], { eq: 'machine' }, MACHINE);
  V('lateral_raise_seated', 'lateral_raise', ['assis', 'seated', 'da seduto'], {}, ['Assis sur un banc : impossible de tricher avec l’élan des jambes.', 'Seated on a bench: no way to cheat with leg drive.', 'Seduto su una panca: impossibile barare con lo slancio delle gambe.']);
  V('front_raise_cable', 'front_raise', ['à la poulie', 'cable', 'ai cavi'], { eq: 'cable' }, CABLE);
  V('front_raise_uni', 'front_raise', UA, {}, UNI_ARM);
  V('rear_delt_machine', 'rear_delt_fly', ['à la machine, pec deck inversé', 'reverse pec deck', 'pectoral machine inversa'], { eq: 'machine' }, ['Assis face au dossier de la machine, bras tendus devant toi : écarte-les vers l’arrière.', 'Sit facing the machine pad, arms straight in front of you: sweep them back.', 'Seduto di fronte allo schienale, braccia tese davanti: aprile all’indietro.']);
  V('rear_delt_cable', 'rear_delt_fly', ['à la poulie', 'cable', 'ai cavi'], { eq: 'cable' }, CABLE);
  V('rear_delt_uni', 'rear_delt_fly', UA, {}, UNI_ARM);
  V('shrug_barbell', 'shrug', ['à la barre', 'barbell', 'con bilanciere'], { eq: 'barbell' }, ['Barre tenue devant les cuisses, mains à largeur d’épaules.', 'Hold the bar in front of your thighs, hands shoulder-width apart.', 'Bilanciere davanti alle cosce, mani alla larghezza delle spalle.']);
  V('shrug_machine', 'shrug', ['à la machine', 'machine', 'alla macchina'], { eq: 'machine' }, MACHINE);
  V('upright_row_cable', 'upright_row', ['à la poulie', 'cable', 'ai cavi'], { eq: 'cable' }, CABLE);
  V('upright_row_db', 'upright_row', ['haltères', 'dumbbells', 'manubri'], { eq: 'dumbbell' }, DB);

  // ===== Biceps et avant-bras =====
  B('incline_curl', ['Curl incliné (haltères)', 'Incline dumbbell curl', 'Curl su panca inclinata'], 'dumbbell', 'isolation', 'upper', ['biceps'], ['avantbras'],
    [['Assis sur un banc incliné à 45-60°, bras pendants derrière le buste.', 'Monte les haltères sans avancer les coudes.', 'Redescends jusqu’à l’étirement complet.'], ['Sit on a bench inclined at 45–60°, arms hanging behind your torso.', 'Curl up without moving your elbows forward.', 'Lower into a full stretch.'], ['Seduto su una panca inclinata a 45-60°, braccia che pendono dietro il busto.', 'Solleva i manubri senza portare avanti i gomiti.', 'Scendi fino all’allungamento completo.']],
    [['Décoller les épaules du banc.'], ['Lifting your shoulders off the bench.'], ['Staccare le spalle dalla panca.']]);
  B('concentration_curl', ['Curl concentré', 'Concentration curl', 'Curl di concentrazione'], 'dumbbell', 'isolation', 'upper', ['biceps'], [],
    [['Assis, coude calé contre l’intérieur de la cuisse.', 'Monte l’haltère vers l’épaule.', 'Redescends jusqu’à bras presque tendu.'], ['Seated, elbow braced against your inner thigh.', 'Curl the dumbbell toward your shoulder.', 'Lower until your arm is almost straight.'], ['Seduto, gomito appoggiato all’interno della coscia.', 'Solleva il manubrio verso la spalla.', 'Scendi fino a braccio quasi teso.']],
    [['Aider avec l’autre main ou le buste.'], ['Helping with your other hand or your torso.'], ['Aiutarsi con l’altra mano o il busto.']]);
  B('cable_curl', ['Curl (à la poulie)', 'Cable curl', 'Curl ai cavi'], 'cable', 'isolation', 'upper', ['biceps'], ['avantbras'],
    [['Face à la poulie basse, barre en main, coudes collés au corps.', 'Monte en pliant les coudes.', 'Redescends lentement.'], ['Facing a low pulley, bar in hand, elbows tucked.', 'Curl up by bending your elbows.', 'Lower slowly.'], ['Davanti al cavo basso, barra in mano, gomiti aderenti al corpo.', 'Solleva piegando i gomiti.', 'Scendi lentamente.']],
    [['Reculer le buste pour tricher.'], ['Leaning back to cheat.'], ['Inclinare il busto all’indietro per barare.']]);
  B('spider_curl', ['Spider curl', 'Spider curl', 'Spider curl'], 'dumbbell', 'isolation', 'upper', ['biceps'], [],
    [['Allongé sur le ventre sur un banc incliné, bras pendants à la verticale.', 'Monte les haltères en serrant les biceps en haut.', 'Redescends lentement.'], ['Lie face down on an incline bench, arms hanging straight down.', 'Curl up and squeeze your biceps at the top.', 'Lower slowly.'], ['Sdraiato a pancia in giù su una panca inclinata, braccia verticali.', 'Solleva i manubri contraendo i bicipiti in alto.', 'Scendi lentamente.']],
    [['Balancer les bras.'], ['Swinging your arms.'], ['Far oscillare le braccia.']]);
  B('reverse_curl', ['Curl prise inversée', 'Reverse curl', 'Curl a presa inversa'], 'barbell', 'isolation', 'upper', ['avantbras', 'biceps'], [],
    [['Debout, barre en pronation (paumes vers le bas).', 'Monte la barre en gardant les poignets droits.', 'Redescends lentement.'], ['Standing, overhand grip (palms down).', 'Curl the bar keeping your wrists straight.', 'Lower slowly.'], ['In piedi, presa prona (palmi in giù).', 'Solleva il bilanciere tenendo i polsi dritti.', 'Scendi lentamente.']],
    [['Laisser les poignets se casser.'], ['Letting your wrists bend.'], ['Lasciar piegare i polsi.']]);
  B('wrist_curl', ['Flexion des poignets (barre)', 'Wrist curl', 'Flessioni dei polsi'], 'barbell', 'isolation', 'upper', ['avantbras'], [],
    [['Avant-bras posés sur un banc, paumes vers le haut, poignets dans le vide.', 'Enroule les poignets vers le haut.', 'Redescends en laissant la barre rouler dans les doigts.'], ['Forearms on a bench, palms up, wrists over the edge.', 'Curl your wrists up.', 'Lower letting the bar roll into your fingers.'], ['Avambracci su una panca, palmi in su, polsi oltre il bordo.', 'Fletti i polsi verso l’alto.', 'Scendi lasciando rotolare il bilanciere nelle dita.']],
    [['Bouger les avant-bras.'], ['Moving your forearms.'], ['Muovere gli avambracci.']]);
  B('farmer_walk', ['Marche du fermier', 'Farmer’s walk', 'Camminata del contadino'], 'dumbbell', 'compound', 'upper', ['avantbras', 'traps'], ['abdos', 'quads'],
    [['Un haltère lourd dans chaque main, debout bien droit.', 'Marche à petits pas rapides, épaules basses et gainé.', 'Note la distance ou les secondes dans la colonne Reps.'], ['A heavy dumbbell in each hand, standing tall.', 'Walk with short quick steps, shoulders down and core tight.', 'Log the distance or seconds in the Reps column.'], ['Un manubrio pesante per mano, in piedi ben dritto.', 'Cammina a passi corti e rapidi, spalle basse e addome contratto.', 'Annota la distanza o i secondi nella colonna Rip.']],
    [['Se pencher sur le côté.'], ['Leaning to one side.'], ['Inclinarsi di lato.']]);
  V('barbell_curl_ez', 'barbell_curl', ['barre EZ', 'EZ bar', 'bilanciere EZ'], { eq: 'ezbar' }, EZ);
  V('db_curl_alt', 'db_curl', ['unilatéral, en alternance', 'alternating', 'alternato'], {}, ['Un bras après l’autre : l’autre bras se repose pendant ce temps. Note le poids d’une seule main.', 'One arm after the other while the other rests. Log the weight for one hand.', 'Un braccio dopo l’altro mentre l’altro riposa. Annota il peso di una sola mano.']);
  V('hammer_curl_rope', 'hammer_curl', ['à la poulie, corde', 'cable rope', 'ai cavi, corda'], { eq: 'cable' }, CABLE);
  V('hammer_curl_uni', 'hammer_curl', UA, {}, UNI_ARM);
  V('preacher_curl_db', 'preacher_curl', ['haltère, unilatéral', 'single-arm dumbbell', 'manubrio, unilaterale'], { eq: 'dumbbell' }, UNI_ARM);
  V('preacher_curl_machine', 'preacher_curl', ['à la machine', 'machine', 'alla macchina'], { eq: 'machine' }, MACHINE);
  V('preacher_curl_ez', 'preacher_curl', ['barre EZ', 'EZ bar', 'bilanciere EZ'], { eq: 'ezbar' }, EZ);
  V('cable_curl_uni', 'cable_curl', UA, {}, UNI_ARM);
  V('bayesian_curl', 'cable_curl', ['bayesian, bras derrière le corps', 'Bayesian', 'Bayesian'], {}, ['Dos à la poulie basse, un bras à la fois, coude légèrement derrière le corps : le biceps travaille en position étirée.', 'Back to a low pulley, one arm at a time, elbow slightly behind your body: the biceps works in a stretched position.', 'Di spalle al cavo basso, un braccio alla volta, gomito leggermente dietro il corpo: il bicipite lavora in allungamento.']);
  V('reverse_curl_ez', 'reverse_curl', ['barre EZ', 'EZ bar', 'bilanciere EZ'], { eq: 'ezbar' }, EZ);
  V('reverse_wrist_curl', 'wrist_curl', ['extension, paumes vers le bas', 'reverse', 'inversa'], {}, ['Paumes vers le bas : ce sont les extenseurs, sur le dessus de l’avant-bras, qui travaillent.', 'Palms down: the extensors on top of the forearm do the work.', 'Palmi in giù: lavorano gli estensori, sopra l’avambraccio.']);
  V('wrist_curl_db', 'wrist_curl', ['haltères', 'dumbbells', 'manubri'], { eq: 'dumbbell' }, DB);

  // ===== Triceps =====
  B('db_kickback', ['Kickback triceps (haltère)', 'Dumbbell kickback', 'Kickback con manubrio'], 'dumbbell', 'isolation', 'upper', ['triceps'], [],
    [['Buste penché, bras collé au corps, coude plié à 90°.', 'Tends le bras vers l’arrière.', 'Reviens lentement à 90°.'], ['Torso bent over, upper arm against your side, elbow bent at 90°.', 'Straighten your arm backward.', 'Return slowly to 90°.'], ['Busto inclinato, braccio aderente al corpo, gomito piegato a 90°.', 'Distendi il braccio all’indietro.', 'Torna lentamente a 90°.']],
    [['Laisser le coude descendre.'], ['Letting your elbow drop.'], ['Lasciar scendere il gomito.']]);
  B('bench_dip', ['Dips (entre deux bancs)', 'Bench dip', 'Dip tra due panche'], 'bodyweight', 'compound', 'upper', ['triceps'], ['pecs', 'epaules'],
    [['Mains sur un banc derrière toi, pieds sur le sol ou un autre banc.', 'Descends en pliant les coudes jusqu’à 90°.', 'Remonte en tendant les bras.'], ['Hands on a bench behind you, feet on the floor or another bench.', 'Lower by bending your elbows to 90°.', 'Push back up.'], ['Mani su una panca dietro di te, piedi a terra o su un’altra panca.', 'Scendi piegando i gomiti fino a 90°.', 'Risali distendendo le braccia.']],
    [['Descendre trop bas : ça force sur l’avant des épaules.'], ['Going too deep: it strains the front of the shoulders.'], ['Scendere troppo: sforza la parte anteriore delle spalle.']]);
  V('pushdown_rope', 'pushdown', ['corde', 'rope', 'corda'], {}, ['Avec une corde, écarte les mains en bas du mouvement.', 'With a rope, spread your hands apart at the bottom.', 'Con la corda, allarga le mani in fondo al movimento.']);
  V('pushdown_uni', 'pushdown', UA, {}, UNI_ARM);
  V('pushdown_supi', 'pushdown', ['prise supination', 'reverse grip', 'presa supina'], {}, ['Paumes vers le haut : plus léger, mais ça cible bien le chef médial du triceps.', 'Palms up: lighter, but it targets the medial head well.', 'Palmi in su: più leggero, ma lavora bene il capo mediale.']);
  V('overhead_ext_db', 'overhead_ext', ['haltère à deux mains', 'two-hand dumbbell', 'manubrio a due mani'], { eq: 'dumbbell' }, ['Assis, un haltère tenu à deux mains derrière la tête.', 'Seated, one dumbbell held in both hands behind your head.', 'Seduto, un manubrio tenuto a due mani dietro la testa.']);
  V('overhead_ext_db_uni', 'overhead_ext', ['haltère, unilatéral', 'single-arm dumbbell', 'manubrio, unilaterale'], { eq: 'dumbbell' }, UNI_ARM);
  V('overhead_ext_uni', 'overhead_ext', ['unilatéral à la poulie', 'single-arm cable', 'unilaterale ai cavi'], {}, UNI_ARM);
  V('skull_crusher_ez', 'skull_crusher', ['barre EZ', 'EZ bar', 'bilanciere EZ'], { eq: 'ezbar' }, EZ);
  V('skull_crusher_db', 'skull_crusher', ['haltères', 'dumbbells', 'manubri'], { eq: 'dumbbell' }, DB);
  V('close_grip_smith', 'close_grip_bench', SM, { eq: 'smith' }, SMITH);
  V('db_kickback_cable', 'db_kickback', [], { full: ['Kickback triceps à la poulie', 'Cable triceps kickback', 'Kickback per tricipiti ai cavi'], eq: 'cable' }, CABLE);
  V('bench_dip_weighted', 'bench_dip', ['lestés', 'weighted', 'zavorrati'], {}, ['Pose un disque sur les cuisses. Note uniquement la charge ajoutée.', 'Put a plate on your thighs. Log only the added load.', 'Metti un disco sulle cosce. Annota solo il carico aggiunto.']);

  // ===== Quadriceps =====
  B('hack_squat', ['Hack squat', 'Hack squat', 'Hack squat'], 'machine', 'compound', 'lower', ['quads'], ['fessiers'],
    [['Dos et épaules contre les appuis, pieds au milieu de la plateforme.', 'Descends le plus bas possible en gardant le dos collé.', 'Remonte en poussant dans les talons.'], ['Back and shoulders against the pads, feet mid-platform.', 'Lower as deep as you can keeping your back on the pad.', 'Drive back up through your heels.'], ['Schiena e spalle contro gli appoggi, piedi a metà pedana.', 'Scendi il più in basso possibile tenendo la schiena appoggiata.', 'Risali spingendo con i talloni.']],
    [['Décoller les talons.'], ['Heels lifting.'], ['Sollevare i talloni.']]);
  B('goblet_squat', ['Squat goblet', 'Goblet squat', 'Goblet squat'], 'dumbbell', 'compound', 'lower', ['quads', 'fessiers'], ['abdos'],
    [['Un haltère tenu contre la poitrine, pieds un peu plus larges que les épaules.', 'Descends entre les talons en gardant le buste droit.', 'Remonte en poussant dans le sol.'], ['One dumbbell held at your chest, feet slightly wider than shoulders.', 'Sit down between your heels keeping your torso upright.', 'Stand up by pushing through the floor.'], ['Un manubrio tenuto al petto, piedi un po’ più larghi delle spalle.', 'Scendi tra i talloni tenendo il busto dritto.', 'Risali spingendo nel pavimento.']],
    [['Arrondir le haut du dos.'], ['Rounding your upper back.'], ['Arrotondare la parte alta della schiena.']]);
  B('step_up', ['Montées sur banc', 'Step-up', 'Step-up'], 'dumbbell', 'compound', 'lower', ['quads', 'fessiers'], ['ischios'],
    [['Haltères en mains, un pied posé sur un banc ou une box.', 'Monte en poussant uniquement dans la jambe du dessus.', 'Redescends lentement.'], ['Dumbbells in hand, one foot on a bench or box.', 'Step up pushing only through the top leg.', 'Step down slowly.'], ['Manubri in mano, un piede su una panca o un box.', 'Sali spingendo solo con la gamba sopra.', 'Scendi lentamente.']],
    [['Pousser avec la jambe du bas.'], ['Pushing off the bottom leg.'], ['Spingere con la gamba sotto.']]);
  B('pistol_squat', ['Pistol squat', 'Pistol squat', 'Pistol squat'], 'bodyweight', 'compound', 'lower', ['quads', 'fessiers'], ['abdos'],
    [['Debout sur une jambe, l’autre tendue devant toi.', 'Descends le plus bas possible sur la jambe d’appui.', 'Remonte sans poser l’autre pied.'], ['Stand on one leg with the other straight in front of you.', 'Squat as low as you can on the standing leg.', 'Stand up without touching down the other foot.'], ['In piedi su una gamba, l’altra tesa davanti.', 'Scendi il più in basso possibile sulla gamba d’appoggio.', 'Risali senza appoggiare l’altro piede.']],
    [['Genou qui rentre vers l’intérieur.'], ['Knee caving in.'], ['Ginocchio che rientra.']]);
  B('sissy_squat', ['Sissy squat', 'Sissy squat', 'Sissy squat'], 'bodyweight', 'isolation', 'lower', ['quads'], [],
    [['Debout, tiens-toi à un support, monte sur la pointe des pieds.', 'Avance les genoux en penchant le corps en arrière, hanches tendues.', 'Remonte en contractant les quadriceps.'], ['Standing, hold a support and rise onto your toes.', 'Push your knees forward while leaning back, hips straight.', 'Come back up by squeezing your quads.'], ['In piedi, tieniti a un supporto e sali sulle punte.', 'Porta avanti le ginocchia inclinando il corpo indietro, anche tese.', 'Risali contraendo i quadricipiti.']],
    [['Plier les hanches.'], ['Bending at the hips.'], ['Piegare le anche.']]);
  V('squat_box', 'squat', ['sur box', 'box squat', 'su box'], {}, ['Descends jusqu’à t’asseoir brièvement sur un banc ou une box, sans relâcher, puis remonte.', 'Sit back until you briefly touch a bench or box, stay tight, then stand up.', 'Scendi fino a sederti brevemente su una panca o un box, senza rilassarti, poi risali.']);
  V('squat_paused', 'squat', ['pause en bas', 'paused', 'con fermo'], {}, PAUSE);
  V('squat_smith', 'squat', SM, { eq: 'smith' }, SMITH);
  V('squat_wide', 'squat', ['sumo, pieds larges', 'wide stance', 'sumo, piedi larghi'], { pm: ['quads', 'fessiers', 'adducteurs'] }, ['Pieds très écartés, pointes vers l’extérieur : les adducteurs et les fessiers travaillent davantage.', 'Very wide stance, toes out: more adductor and glute work.', 'Piedi molto larghi, punte in fuori: lavorano di più adduttori e glutei.']);
  V('front_squat_smith', 'front_squat', SM, { eq: 'smith' }, SMITH);
  V('leg_press_uni', 'leg_press', UL, {}, UNI_LEG);
  V('leg_press_high', 'leg_press', ['pieds hauts', 'high feet', 'piedi alti'], { pm: ['fessiers', 'ischios', 'quads'] }, ['Pieds en haut de la plateforme : les fessiers et les ischio-jambiers travaillent davantage.', 'Feet high on the platform: more glute and hamstring work.', 'Piedi in alto sulla pedana: lavorano di più glutei e femorali.']);
  V('leg_press_low', 'leg_press', ['pieds bas et serrés', 'low narrow feet', 'piedi bassi e stretti'], { pm: ['quads'] }, ['Pieds bas et rapprochés : les quadriceps travaillent davantage.', 'Feet low and close together: more quad work.', 'Piedi bassi e vicini: lavorano di più i quadricipiti.']);
  V('hack_squat_narrow', 'hack_squat', ['pieds serrés', 'narrow stance', 'piedi stretti'], {}, ['Pieds rapprochés et bas sur la plateforme : accent sur les quadriceps.', 'Feet close and low on the platform: focus on the quads.', 'Piedi vicini e bassi sulla pedana: accento sui quadricipiti.']);
  V('bulgarian_barbell', 'bulgarian_split_squat', ['à la barre', 'barbell', 'con bilanciere'], { eq: 'barbell' }, ['Barre sur le haut du dos : plus lourd, mais l’équilibre est plus délicat.', 'Bar on your upper back: heavier, but balance is trickier.', 'Bilanciere sulla parte alta della schiena: più pesante, ma l’equilibrio è più difficile.']);
  V('bulgarian_smith', 'bulgarian_split_squat', SM, { eq: 'smith' }, SMITH);
  V('lunge_static', 'lunge', ['sur place', 'split squat', 'sul posto'], {}, ['Pieds fixes, un devant l’autre : descends et remonte sans bouger les pieds.', 'Feet stay fixed, one in front of the other: lower and rise without stepping.', 'Piedi fermi, uno davanti all’altro: scendi e risali senza spostarli.']);
  V('lunge_reverse', 'lunge', ['arrière', 'reverse', 'indietro'], {}, ['Fais le pas en arrière plutôt qu’en avant : plus doux pour les genoux.', 'Step backward instead of forward: easier on the knees.', 'Fai il passo indietro invece che in avanti: più delicato per le ginocchia.']);
  V('lunge_barbell', 'lunge', ['à la barre', 'barbell', 'con bilanciere'], { eq: 'barbell' }, ['Barre sur le haut du dos : garde le buste bien droit.', 'Bar on your upper back: keep your torso upright.', 'Bilanciere sulla parte alta della schiena: tieni il busto dritto.']);
  V('lunge_lateral', 'lunge', ['latérales', 'lateral', 'laterali'], { pm: ['quads', 'adducteurs', 'fessiers'] }, ['Grand pas sur le côté, l’autre jambe reste tendue : les adducteurs travaillent aussi.', 'Big step to the side with the other leg straight: the adductors work too.', 'Grande passo laterale, l’altra gamba resta tesa: lavorano anche gli adduttori.']);
  V('leg_extension_uni', 'leg_extension', UL, {}, UNI_LEG);
  V('goblet_squat_kb', 'goblet_squat', ['kettlebell', 'kettlebell', 'kettlebell'], { eq: 'kettlebell' }, ['Tiens la kettlebell par les côtés de la poignée, contre la poitrine.', 'Hold the kettlebell by the sides of the handle against your chest.', 'Tieni il kettlebell ai lati della maniglia, contro il petto.']);
  V('step_up_barbell', 'step_up', ['à la barre', 'barbell', 'con bilanciere'], { eq: 'barbell' }, ['Barre sur le haut du dos : choisis une hauteur de banc stable.', 'Bar on your upper back: pick a stable bench height.', 'Bilanciere sulla parte alta della schiena: scegli una panca stabile.']);

  // ===== Ischio-jambiers, fessiers, adducteurs =====
  B('glute_bridge', ['Pont fessier', 'Glute bridge', 'Ponte per glutei'], 'bodyweight', 'isolation', 'lower', ['fessiers'], ['ischios'],
    [['Allongé sur le dos, genoux pliés, pieds à plat.', 'Monte les hanches en serrant les fessiers.', 'Redescends lentement.'], ['Lie on your back, knees bent, feet flat.', 'Drive your hips up squeezing your glutes.', 'Lower slowly.'], ['Sdraiato sulla schiena, ginocchia piegate, piedi a terra.', 'Solleva le anche contraendo i glutei.', 'Scendi lentamente.']],
    [['Pousser avec le bas du dos.'], ['Pushing with your lower back.'], ['Spingere con la zona lombare.']], [2, 0, 1, 1]);
  B('nordic_curl', ['Nordic curl', 'Nordic hamstring curl', 'Nordic curl'], 'bodyweight', 'isolation', 'lower', ['ischios'], ['fessiers'],
    [['À genoux, chevilles bloquées sous un support.', 'Penche-toi vers l’avant le plus lentement possible, corps droit.', 'Rattrape-toi avec les mains puis repousse pour remonter.'], ['Kneel with your ankles locked under a support.', 'Lean forward as slowly as possible, body straight.', 'Catch yourself with your hands and push back up.'], ['In ginocchio, caviglie bloccate sotto un supporto.', 'Inclinati in avanti il più lentamente possibile, corpo dritto.', 'Fermati con le mani e spingi per risalire.']],
    [['Plier les hanches.'], ['Bending at the hips.'], ['Piegare le anche.']], [4, 0, 1, 0]);
  B('cable_glute_kickback', ['Kickback fessier (à la poulie)', 'Cable glute kickback', 'Slanci per glutei ai cavi'], 'cable', 'isolation', 'lower', ['fessiers'], ['ischios'],
    [['Sangle à la cheville, face à la poulie basse.', 'Tends la jambe vers l’arrière en serrant le fessier.', 'Reviens lentement.'], ['Ankle strap on, facing a low pulley.', 'Kick your leg back squeezing your glute.', 'Return slowly.'], ['Cavigliera al piede, davanti al cavo basso.', 'Spingi la gamba indietro contraendo il gluteo.', 'Torna lentamente.']],
    [['Cambrer le bas du dos.'], ['Arching your lower back.'], ['Inarcare la zona lombare.']]);
  B('hip_abduction', ['Abduction de hanche (à la machine)', 'Hip abduction machine', 'Abductor machine'], 'machine', 'isolation', 'lower', ['fessiers'], [],
    [['Assis, cuisses contre les coussins extérieurs.', 'Écarte les jambes le plus loin possible.', 'Reviens lentement.'], ['Seated, thighs against the outer pads.', 'Push your legs apart as far as possible.', 'Return slowly.'], ['Seduto, cosce contro i cuscinetti esterni.', 'Apri le gambe il più possibile.', 'Torna lentamente.']],
    [['Laisser les charges claquer.'], ['Letting the weights slam.'], ['Far sbattere i pesi.']]);
  B('hip_adduction', ['Adduction de hanche (à la machine)', 'Hip adduction machine', 'Adductor machine'], 'machine', 'isolation', 'lower', ['adducteurs'], [],
    [['Assis, cuisses contre les coussins intérieurs, jambes écartées.', 'Rapproche les jambes.', 'Rouvre lentement jusqu’à l’étirement.'], ['Seated, thighs against the inner pads, legs apart.', 'Squeeze your legs together.', 'Open slowly to the stretch.'], ['Seduto, cosce contro i cuscinetti interni, gambe aperte.', 'Avvicina le gambe.', 'Riapri lentamente fino all’allungamento.']],
    [['Ouvrir trop vite et trop loin.'], ['Opening too fast and too wide.'], ['Aprire troppo velocemente e troppo.']]);
  B('copenhagen_plank', ['Gainage Copenhague', 'Copenhagen plank', 'Plank Copenhagen'], 'bodyweight', 'isolation', 'lower', ['adducteurs'], ['abdos'],
    [['Sur le côté, en appui sur l’avant-bras, la jambe du dessus posée sur un banc.', 'Monte les hanches et tiens la position.', 'Note les secondes dans la colonne Reps.'], ['On your side on one forearm, top leg resting on a bench.', 'Lift your hips and hold.', 'Log the seconds in the Reps column.'], ['Sul fianco, in appoggio sull’avambraccio, la gamba sopra su una panca.', 'Solleva le anche e tieni la posizione.', 'Annota i secondi nella colonna Rip.']],
    [['Laisser tomber les hanches.'], ['Letting your hips drop.'], ['Far cadere i fianchi.']]);
  B('kb_swing', ['Kettlebell swing', 'Kettlebell swing', 'Kettlebell swing'], 'kettlebell', 'compound', 'lower', ['fessiers', 'ischios'], ['lombaires', 'epaules'],
    [['Kettlebell entre les jambes, dos plat, hanches reculées.', 'Tends les hanches d’un coup pour projeter la kettlebell à hauteur de poitrine.', 'Laisse-la redescendre entre les jambes en reculant les hanches.'], ['Kettlebell between your legs, back flat, hips back.', 'Snap your hips forward to swing it to chest height.', 'Let it fall back between your legs as you push your hips back.'], ['Kettlebell tra le gambe, schiena piatta, anche indietro.', 'Distendi le anche di colpo per portarlo all’altezza del petto.', 'Lascialo tornare tra le gambe portando indietro le anche.']],
    [['Soulever avec les bras ou en squattant.'], ['Lifting with your arms or squatting it up.'], ['Sollevare con le braccia o facendo uno squat.']], [1, 0, 1, 0]);
  V('rdl_db', 'rdl', ['haltères', 'dumbbells', 'manubri'], { eq: 'dumbbell' }, DB);
  V('rdl_uni', 'rdl', ['unilatéral, haltère', 'single-leg dumbbell', 'unilaterale, manubrio'], { eq: 'dumbbell', sm: ['lombaires', 'abdos'] }, UNI_LEG);
  V('rdl_smith', 'rdl', SM, { eq: 'smith' }, SMITH);
  V('leg_curl_seated', 'leg_curl', ['assis', 'seated', 'da seduto'], {}, ['Assis, les ischio-jambiers travaillent en position plus étirée qu’allongé.', 'Seated, the hamstrings work in a more stretched position than lying.', 'Da seduto, i femorali lavorano più in allungamento che da sdraiato.']);
  V('leg_curl_lying', 'leg_curl', ['allongé', 'lying', 'da sdraiato'], {}, ['Allongé sur le ventre, hanches bien plaquées contre le banc.', 'Lying face down, hips pressed into the bench.', 'Sdraiato a pancia in giù, anche ben appoggiate alla panca.']);
  V('leg_curl_uni', 'leg_curl', ['debout, unilatéral', 'standing single-leg', 'in piedi, unilaterale'], {}, UNI_LEG);
  V('hip_thrust_machine', 'hip_thrust', ['à la machine', 'machine', 'alla macchina'], { eq: 'machine' }, MACHINE);
  V('hip_thrust_smith', 'hip_thrust', SM, { eq: 'smith' }, SMITH);
  V('hip_thrust_uni', 'hip_thrust', UL, { eq: 'bodyweight' }, UNI_LEG);
  V('glute_bridge_uni', 'glute_bridge', UL, {}, UNI_LEG);
  V('glute_bridge_barbell', 'glute_bridge', ['à la barre', 'barbell', 'con bilanciere'], { eq: 'barbell' }, ['Barre posée sur les hanches, avec une mousse pour le confort.', 'Bar resting on your hips with a pad for comfort.', 'Bilanciere sulle anche, con un’imbottitura per comodità.']);
  V('good_morning_smith', 'good_morning', SM, { eq: 'smith' }, SMITH);
  V('kb_swing_uni', 'kb_swing', UA, {}, UNI_ARM);
  V('hip_abduction_cable', 'hip_abduction', ['debout à la poulie', 'standing cable', 'in piedi ai cavi'], { eq: 'cable' }, ['Sangle à la cheville, de profil par rapport à la poulie basse : écarte la jambe sur le côté.', 'Ankle strap on, side-on to a low pulley: move your leg out to the side.', 'Cavigliera al piede, di lato rispetto al cavo basso: porta la gamba di lato.']);
  V('hip_adduction_cable', 'hip_adduction', ['debout à la poulie', 'standing cable', 'in piedi ai cavi'], { eq: 'cable' }, ['Sangle à la cheville, de profil par rapport à la poulie basse : ramène la jambe devant l’autre.', 'Ankle strap on, side-on to a low pulley: bring your leg across in front of the other.', 'Cavigliera al piede, di lato rispetto al cavo basso: porta la gamba davanti all’altra.']);

  // ===== Mollets =====
  V('standing_calf_uni', 'standing_calf', ['unilatéral, haltère', 'single-leg dumbbell', 'unilaterale, manubrio'], { eq: 'dumbbell' }, UNI_LEG);
  V('calf_press', 'standing_calf', ['à la presse', 'leg press', 'alla pressa'], {}, ['Sur la presse à cuisses, avant des pieds au bord de la plateforme, jambes tendues.', 'On the leg press, balls of your feet on the edge of the platform, legs straight.', 'Alla pressa, avampiedi sul bordo della pedana, gambe tese.']);
  V('standing_calf_smith', 'standing_calf', SM, { eq: 'smith' }, SMITH);
  V('seated_calf_uni', 'seated_calf', UL, {}, UNI_LEG);

  // ===== Abdominaux =====
  B('plank', ['Gainage (planche)', 'Plank', 'Plank'], 'bodyweight', 'isolation', 'core', ['abdos'], ['epaules'],
    [['En appui sur les avant-bras et la pointe des pieds, corps droit.', 'Serre les fessiers et rentre le nombril.', 'Note les secondes dans la colonne Reps.'], ['On your forearms and toes, body straight.', 'Squeeze your glutes and pull your belly button in.', 'Log the seconds in the Reps column.'], ['In appoggio su avambracci e punte dei piedi, corpo dritto.', 'Contrai i glutei e porta dentro l’ombelico.', 'Annota i secondi nella colonna Rip.']],
    [['Hanches trop hautes ou qui s’affaissent.'], ['Hips too high or sagging.'], ['Anche troppo alte o che cedono.']], [0, 0, 0, 0]);
  B('side_plank', ['Gainage latéral', 'Side plank', 'Plank laterale'], 'bodyweight', 'isolation', 'core', ['abdos'], ['epaules', 'fessiers'],
    [['Sur le côté, en appui sur un avant-bras, jambes tendues.', 'Monte les hanches pour aligner le corps.', 'Note les secondes dans la colonne Reps, puis change de côté.'], ['On your side on one forearm, legs straight.', 'Lift your hips to line up your body.', 'Log the seconds in the Reps column, then switch sides.'], ['Sul fianco, in appoggio su un avambraccio, gambe tese.', 'Solleva le anche per allineare il corpo.', 'Annota i secondi nella colonna Rip., poi cambia lato.']],
    [['Laisser tomber les hanches.'], ['Letting your hips drop.'], ['Far cadere i fianchi.']], [0, 0, 0, 0]);
  B('crunch', ['Crunch', 'Crunch', 'Crunch'], 'bodyweight', 'isolation', 'core', ['abdos'], [],
    [['Allongé sur le dos, genoux pliés, mains près des tempes.', 'Enroule le haut du buste en décollant les omoplates.', 'Redescends lentement.'], ['Lie on your back, knees bent, hands by your temples.', 'Curl your upper torso up, lifting your shoulder blades.', 'Lower slowly.'], ['Sdraiato sulla schiena, ginocchia piegate, mani vicino alle tempie.', 'Arrotola la parte alta del busto staccando le scapole.', 'Scendi lentamente.']],
    [['Tirer sur la nuque avec les mains.'], ['Pulling on your neck with your hands.'], ['Tirare il collo con le mani.']]);
  B('ab_wheel', ['Roulette abdominale', 'Ab wheel rollout', 'Ruota per addominali'], 'bodyweight', 'isolation', 'core', ['abdos'], ['dos', 'epaules'],
    [['À genoux, mains sur la roulette.', 'Roule vers l’avant en gardant le dos plat, aussi loin que tu contrôles.', 'Reviens en contractant les abdos.'], ['Kneel with your hands on the wheel.', 'Roll forward keeping your back flat, as far as you can control.', 'Come back by contracting your abs.'], ['In ginocchio, mani sulla ruota.', 'Rotola in avanti tenendo la schiena piatta, fin dove controlli.', 'Torna contraendo gli addominali.']],
    [['Creuser le bas du dos.'], ['Letting your lower back sag.'], ['Inarcare la zona lombare.']]);
  B('russian_twist', ['Russian twist', 'Russian twist', 'Russian twist'], 'bodyweight', 'isolation', 'core', ['abdos'], [],
    [['Assis, buste incliné en arrière, pieds décollés ou au sol.', 'Tourne le buste d’un côté puis de l’autre.', 'Compte une rep par côté.'], ['Seated, leaning back, feet off the floor or down.', 'Rotate your torso to one side then the other.', 'Count one rep per side.'], ['Seduto, busto inclinato indietro, piedi sollevati o a terra.', 'Ruota il busto da un lato e poi dall’altro.', 'Conta una ripetizione per lato.']],
    [['Ne bouger que les bras.'], ['Only moving your arms.'], ['Muovere solo le braccia.']]);
  B('pallof_press', ['Pallof press', 'Pallof press', 'Pallof press'], 'cable', 'isolation', 'core', ['abdos'], [],
    [['De profil par rapport à la poulie, poignée contre la poitrine.', 'Tends les bras devant toi sans laisser le buste tourner.', 'Ramène lentement, puis change de côté.'], ['Stand side-on to the cable, handle at your chest.', 'Press your arms straight out without letting your torso rotate.', 'Bring it back slowly, then switch sides.'], ['Di lato rispetto al cavo, maniglia al petto.', 'Distendi le braccia in avanti senza far ruotare il busto.', 'Riporta lentamente, poi cambia lato.']],
    [['Se laisser tourner vers la poulie.'], ['Getting pulled toward the cable.'], ['Farsi ruotare verso il cavo.']]);
  B('dead_bug', ['Dead bug', 'Dead bug', 'Dead bug'], 'bodyweight', 'isolation', 'core', ['abdos'], [],
    [['Sur le dos, bras tendus vers le plafond, genoux pliés à 90°.', 'Allonge un bras et la jambe opposée sans décoller le bas du dos.', 'Reviens et alterne.'], ['On your back, arms up, knees bent at 90°.', 'Extend one arm and the opposite leg without arching your lower back.', 'Return and alternate.'], ['Sulla schiena, braccia verso il soffitto, ginocchia a 90°.', 'Distendi un braccio e la gamba opposta senza staccare la zona lombare.', 'Torna e alterna.']],
    [['Creuser le dos.'], ['Arching your back.'], ['Inarcare la schiena.']], [2, 0, 2, 0]);
  B('lying_leg_raise', ['Relevé de jambes allongé', 'Lying leg raise', 'Sollevamento gambe da sdraiato'], 'bodyweight', 'isolation', 'core', ['abdos'], [],
    [['Allongé sur le dos, mains sous les fesses, jambes tendues.', 'Monte les jambes à la verticale.', 'Redescends sans toucher le sol.'], ['Lie on your back, hands under your hips, legs straight.', 'Raise your legs to vertical.', 'Lower without touching the floor.'], ['Sdraiato sulla schiena, mani sotto i glutei, gambe tese.', 'Solleva le gambe in verticale.', 'Scendi senza toccare il pavimento.']],
    [['Creuser le bas du dos en descendant.'], ['Arching your lower back on the way down.'], ['Inarcare la zona lombare scendendo.']]);
  B('cable_woodchop', ['Bûcheron (à la poulie)', 'Cable woodchop', 'Woodchop ai cavi'], 'cable', 'isolation', 'core', ['abdos'], ['epaules'],
    [['De profil, poignée à la poulie haute, bras tendus.', 'Tire en diagonale vers la hanche opposée en tournant le buste.', 'Reviens lentement, puis change de côté.'], ['Side-on, handle on the high pulley, arms straight.', 'Pull diagonally toward the opposite hip while rotating your torso.', 'Return slowly, then switch sides.'], ['Di lato, maniglia al cavo alto, braccia tese.', 'Tira in diagonale verso l’anca opposta ruotando il busto.', 'Torna lentamente, poi cambia lato.']],
    [['Tirer seulement avec les bras.'], ['Pulling only with your arms.'], ['Tirare solo con le braccia.']]);
  V('hanging_knee_raise', 'hanging_leg_raise', ['genoux pliés', 'knee raise', 'ginocchia piegate'], {}, ['Monte les genoux vers la poitrine : version plus facile.', 'Bring your knees to your chest: an easier version.', 'Porta le ginocchia al petto: versione più facile.']);
  V('captain_chair_raise', 'hanging_leg_raise', ['à la chaise romaine', 'captain’s chair', 'alla sedia romana'], { eq: 'machine' }, ['Avant-bras sur les appuis, dos contre le dossier : pas de balancement possible.', 'Forearms on the pads, back against the backrest: no swinging.', 'Avambracci sugli appoggi, schiena contro lo schienale: niente oscillazioni.']);
  V('crunch_decline', 'crunch', ['banc décliné', 'decline', 'panca declinata'], {}, ['Sur un banc décliné, pieds calés : plus difficile.', 'On a decline bench with feet locked in: harder.', 'Su una panca declinata, piedi bloccati: più difficile.']);
  V('crunch_machine', 'crunch', ['à la machine', 'machine', 'alla macchina'], { eq: 'machine' }, MACHINE);
  V('plank_weighted', 'plank', ['lestée', 'weighted', 'zavorrato'], {}, ['Un disque posé sur le haut du dos. Note les secondes dans Reps et la charge dans kg.', 'A plate on your upper back. Log seconds in Reps and the load in kg.', 'Un disco sulla parte alta della schiena. Annota i secondi in Rip. e il carico in kg.']);
  V('russian_twist_weighted', 'russian_twist', ['lesté', 'weighted', 'con peso'], { eq: 'dumbbell' }, ['Tiens un haltère ou un disque à deux mains.', 'Hold a dumbbell or a plate in both hands.', 'Tieni un manubrio o un disco a due mani.']);
  V('cable_crunch_kneeling_oblique', 'cable_crunch', ['obliques', 'oblique', 'obliqui'], {}, ['Enroule le buste en diagonale vers un genou, puis vers l’autre.', 'Crunch diagonally toward one knee, then the other.', 'Arrotola il busto in diagonale verso un ginocchio, poi verso l’altro.']);
  // ===== Coiffe des rotateurs, rhomboïdes, dentelé =====
  const BAND = ['Avec un élastique : la résistance augmente à mesure qu’il s’étire. Note la couleur ou la tension de l’élastique dans les notes.', 'With a band: resistance grows as it stretches. Note the band colour or tension in your notes.', 'Con un elastico: la resistenza aumenta man mano che si allunga. Annota il colore o la tensione nelle note.'];
  B('cable_external_rotation', ['Rotation externe (à la poulie)', 'Cable external rotation', 'Extrarotazione ai cavi'], 'cable', 'isolation', 'upper', ['coiffe'], ['epaules'],
    [['De profil, poulie à hauteur du coude, coude collé au corps et plié à 90°.', 'Tourne l’avant-bras vers l’extérieur sans décoller le coude.', 'Reviens lentement. Charge légère.'], ['Side-on, pulley at elbow height, elbow tucked and bent at 90°.', 'Rotate your forearm outward without moving your elbow away.', 'Return slowly. Keep it light.'], ['Di lato, cavo all’altezza del gomito, gomito aderente al corpo e piegato a 90°.', 'Ruota l’avambraccio verso l’esterno senza staccare il gomito.', 'Torna lentamente. Carico leggero.']],
    [['Charger trop lourd et tourner le buste.'], ['Going too heavy and twisting your torso.'], ['Caricare troppo e ruotare il busto.']], [2, 0, 2, 0]);
  B('cable_internal_rotation', ['Rotation interne (à la poulie)', 'Cable internal rotation', 'Intrarotazione ai cavi'], 'cable', 'isolation', 'upper', ['coiffe'], ['pecs'],
    [['De profil, poulie à hauteur du coude, coude collé au corps et plié à 90°.', 'Ramène l’avant-bras vers le ventre sans décoller le coude.', 'Reviens lentement. Charge légère.'], ['Side-on, pulley at elbow height, elbow tucked and bent at 90°.', 'Bring your forearm across to your stomach without moving your elbow away.', 'Return slowly. Keep it light.'], ['Di lato, cavo all’altezza del gomito, gomito aderente e piegato a 90°.', 'Porta l’avambraccio verso la pancia senza staccare il gomito.', 'Torna lentamente. Carico leggero.']],
    [['Décoller le coude du corps.'], ['Letting your elbow leave your side.'], ['Staccare il gomito dal corpo.']], [2, 0, 2, 0]);
  B('db_external_rotation', ['Rotation externe (haltère, allongé sur le côté)', 'Side-lying external rotation', 'Extrarotazione sdraiato su un fianco'], 'dumbbell', 'isolation', 'upper', ['coiffe'], ['epaules'],
    [['Allongé sur le côté, coude du dessus collé à la hanche et plié à 90°, haltère léger en main.', 'Monte l’haltère en tournant l’avant-bras vers le plafond.', 'Redescends lentement.'], ['Lie on your side, top elbow against your hip and bent at 90°, light dumbbell in hand.', 'Raise the dumbbell by rotating your forearm toward the ceiling.', 'Lower slowly.'], ['Sdraiato su un fianco, gomito sopra contro l’anca e piegato a 90°, manubrio leggero in mano.', 'Solleva il manubrio ruotando l’avambraccio verso il soffitto.', 'Scendi lentamente.']],
    [['Prendre un haltère trop lourd.'], ['Using a dumbbell that is too heavy.'], ['Usare un manubrio troppo pesante.']], [2, 0, 2, 0]);
  V('band_external_rotation', 'cable_external_rotation', ['élastique', 'band', 'elastico'], { eq: 'band' }, BAND);
  B('band_pull_apart', ['Pull-apart (élastique)', 'Band pull-apart', 'Pull-apart con elastico'], 'band', 'isolation', 'upper', ['epaules', 'rhomboides'], ['traps', 'coiffe'],
    [['Debout, élastique tenu bras tendus devant toi, à hauteur d’épaules.', 'Écarte les bras jusqu’à toucher la poitrine avec l’élastique, en serrant les omoplates.', 'Reviens lentement.'], ['Standing, band held at shoulder height with arms straight in front of you.', 'Pull your arms apart until the band touches your chest, squeezing your shoulder blades.', 'Return slowly.'], ['In piedi, elastico tenuto a braccia tese davanti, all’altezza delle spalle.', 'Apri le braccia finché l’elastico tocca il petto, stringendo le scapole.', 'Torna lentamente.']],
    [['Hausser les épaules.'], ['Shrugging your shoulders.'], ['Alzare le spalle.']]);
  V('face_pull_band', 'face_pull', ['élastique', 'band', 'elastico'], { eq: 'band' }, BAND);
  B('scap_pull_up', ['Tractions scapulaires', 'Scapular pull-up', 'Trazioni scapolari'], 'bodyweight', 'isolation', 'upper', ['rhomboides', 'traps'], ['dos'],
    [['Suspendu à la barre, bras tendus.', 'Sans plier les coudes, tire les omoplates vers le bas et l’arrière : le corps monte de quelques centimètres.', 'Relâche lentement.'], ['Hang from the bar with straight arms.', 'Without bending your elbows, pull your shoulder blades down and back: your body rises a few centimetres.', 'Release slowly.'], ['Appeso alla sbarra, braccia tese.', 'Senza piegare i gomiti, porta le scapole in basso e indietro: il corpo sale di qualche centimetro.', 'Rilascia lentamente.']],
    [['Plier les coudes.'], ['Bending your elbows.'], ['Piegare i gomiti.']], [2, 1, 1, 1]);
  B('scap_push_up', ['Pompes scapulaires', 'Scapular push-up', 'Piegamenti scapolari'], 'bodyweight', 'isolation', 'upper', ['dentele'], ['pecs'],
    [['En position de pompe, bras tendus.', 'Sans plier les coudes, laisse la poitrine descendre en rapprochant les omoplates.', 'Pousse le sol pour écarter les omoplates au maximum.'], ['In a push-up position with straight arms.', 'Without bending your elbows, let your chest sink as your shoulder blades come together.', 'Push the floor away to spread your shoulder blades as far as possible.'], ['In posizione di piegamento, braccia tese.', 'Senza piegare i gomiti, lascia scendere il petto avvicinando le scapole.', 'Spingi il pavimento per allontanare al massimo le scapole.']],
    [['Plier les coudes.'], ['Bending your elbows.'], ['Piegare i gomiti.']], [2, 0, 1, 1]);
  B('serratus_punch', ['Poussée du dentelé (à la poulie)', 'Cable serratus punch', 'Spinta del dentato ai cavi'], 'cable', 'isolation', 'upper', ['dentele'], ['pecs', 'epaules'],
    [['Dos à la poulie, poignée en main, bras tendu devant toi.', 'Sans plier le coude, pousse la main plus loin vers l’avant en avançant l’épaule.', 'Laisse l’épaule revenir lentement.'], ['Back to the pulley, handle in hand, arm straight in front of you.', 'Without bending your elbow, reach further forward by moving your shoulder blade forward.', 'Let your shoulder return slowly.'], ['Di spalle al cavo, maniglia in mano, braccio teso davanti.', 'Senza piegare il gomito, spingi la mano più avanti portando avanti la spalla.', 'Lascia tornare la spalla lentamente.']],
    [['Plier le coude comme pour un développé.'], ['Bending your elbow like a press.'], ['Piegare il gomito come in una spinta.']]);

  // ===== Cou =====
  const NECK = [['Allongé sur un banc, la tête dépasse du bout, un disque léger tenu sur le front avec une serviette.', 'Rentre le menton vers la poitrine lentement.', 'Reviens sans laisser la tête tomber en arrière.'], ['Lie on a bench with your head off the end, a light plate on your forehead over a towel.', 'Slowly tuck your chin to your chest.', 'Return without letting your head drop back.'], ['Sdraiato su una panca con la testa fuori dal bordo, un disco leggero sulla fronte con un asciugamano.', 'Porta lentamente il mento verso il petto.', 'Torna senza lasciar cadere la testa all’indietro.']];
  B('neck_flexion', ['Flexion du cou allongé', 'Lying neck flexion', 'Flessione del collo da sdraiato'], 'plate', 'isolation', 'upper', ['cou'], [], NECK,
    [['Aller vite ou charger lourd.'], ['Going fast or heavy.'], ['Andare veloce o caricare pesante.']], [2, 0, 2, 1]);
  B('neck_extension', ['Extension du cou allongé', 'Lying neck extension', 'Estensione del collo da sdraiato'], 'plate', 'isolation', 'upper', ['cou'], ['traps'],
    [['Allongé sur le ventre, la tête dépasse du banc, un disque léger tenu à l’arrière de la tête avec une serviette.', 'Relève la tête pour regarder devant toi.', 'Redescends lentement, menton vers la poitrine.'], ['Lie face down with your head off the bench, a light plate behind your head over a towel.', 'Lift your head to look forward.', 'Lower slowly, chin toward your chest.'], ['Sdraiato a pancia in giù con la testa fuori dalla panca, un disco leggero dietro la testa con un asciugamano.', 'Solleva la testa per guardare avanti.', 'Scendi lentamente, mento verso il petto.']],
    [['Basculer la tête trop loin en arrière.'], ['Tipping your head too far back.'], ['Portare la testa troppo indietro.']], [2, 0, 2, 1]);
  B('neck_lateral', ['Inclinaison latérale du cou', 'Lateral neck flexion', 'Flessione laterale del collo'], 'plate', 'isolation', 'upper', ['cou'], ['traps'],
    [['Allongé sur le côté, la tête dépasse du banc, un disque léger tenu sur la tempe.', 'Monte l’oreille vers l’épaule.', 'Redescends lentement, puis change de côté.'], ['Lie on your side with your head off the bench, a light plate held against your temple.', 'Bring your ear up toward your shoulder.', 'Lower slowly, then switch sides.'], ['Sdraiato su un fianco con la testa fuori dalla panca, un disco leggero sulla tempia.', 'Porta l’orecchio verso la spalla.', 'Scendi lentamente, poi cambia lato.']],
    [['Tourner la tête en même temps.'], ['Turning your head at the same time.'], ['Ruotare la testa contemporaneamente.']], [2, 0, 2, 1]);

  // ===== Obliques, fléchisseurs de hanche =====
  B('side_bend', ['Flexion latérale (haltère)', 'Dumbbell side bend', 'Piegamento laterale con manubrio'], 'dumbbell', 'isolation', 'core', ['obliques'], ['lombaires'],
    [['Debout, un haltère dans une main, l’autre main sur la hanche.', 'Penche-toi sur le côté de l’haltère, puis remonte en contractant le flanc opposé.', 'Fais toutes les reps puis change de côté.'], ['Standing, a dumbbell in one hand, the other hand on your hip.', 'Bend toward the dumbbell side, then come up by contracting the opposite side.', 'Do all reps, then switch sides.'], ['In piedi, un manubrio in una mano, l’altra mano sul fianco.', 'Piegati verso il lato del manubrio, poi risali contraendo il fianco opposto.', 'Fai tutte le ripetizioni poi cambia lato.']],
    [['Pencher le buste vers l’avant.'], ['Leaning forward.'], ['Inclinarsi in avanti.']]);
  V('side_bend_cable', 'side_bend', ['à la poulie', 'cable', 'ai cavi'], { eq: 'cable' }, CABLE);
  B('bicycle_crunch', ['Crunch vélo', 'Bicycle crunch', 'Crunch bicicletta'], 'bodyweight', 'isolation', 'core', ['obliques', 'abdos'], ['flechisseurs'],
    [['Sur le dos, mains près des tempes, jambes levées.', 'Amène un coude vers le genou opposé en tendant l’autre jambe.', 'Alterne en contrôlant ; compte une rep par côté.'], ['On your back, hands by your temples, legs raised.', 'Bring one elbow toward the opposite knee while extending the other leg.', 'Alternate under control; count one rep per side.'], ['Sulla schiena, mani vicino alle tempie, gambe sollevate.', 'Porta un gomito verso il ginocchio opposto distendendo l’altra gamba.', 'Alterna con controllo; conta una ripetizione per lato.']],
    [['Tirer sur la nuque.'], ['Pulling on your neck.'], ['Tirare il collo.']]);
  B('cable_knee_drive', ['Montée de genou (à la poulie)', 'Cable standing knee drive', 'Spinta del ginocchio ai cavi'], 'cable', 'isolation', 'lower', ['flechisseurs'], ['abdos'],
    [['Dos à la poulie basse, sangle à la cheville, debout bien droit.', 'Monte le genou devant toi jusqu’à hauteur de hanche.', 'Redescends lentement, puis change de jambe.'], ['Back to a low pulley, ankle strap on, standing tall.', 'Drive your knee up in front of you to hip height.', 'Lower slowly, then switch legs.'], ['Di spalle al cavo basso, cavigliera al piede, in piedi dritto.', 'Porta il ginocchio davanti a te fino all’altezza dell’anca.', 'Scendi lentamente, poi cambia gamba.']],
    [['Se pencher en arrière.'], ['Leaning back.'], ['Inclinarsi all’indietro.']]);
  V('band_knee_drive', 'cable_knee_drive', ['élastique', 'band', 'elastico'], { eq: 'band' }, BAND);

  // ===== Moyen fessier =====
  B('side_lying_abduction', ['Abduction allongé sur le côté', 'Side-lying hip abduction', 'Abduzione da sdraiato su un fianco'], 'bodyweight', 'isolation', 'lower', ['moyen_fessier'], ['fessiers'],
    [['Allongé sur le côté, jambes tendues dans l’alignement du corps.', 'Monte la jambe du dessus, pointe de pied légèrement vers le bas.', 'Redescends lentement, puis change de côté.'], ['Lie on your side, legs straight in line with your body.', 'Raise the top leg with your toes pointing slightly down.', 'Lower slowly, then switch sides.'], ['Sdraiato su un fianco, gambe tese in linea con il corpo.', 'Solleva la gamba sopra con la punta leggermente verso il basso.', 'Scendi lentamente, poi cambia lato.']],
    [['Amener la jambe vers l’avant.'], ['Letting the leg drift forward.'], ['Portare la gamba in avanti.']]);
  V('side_lying_abduction_band', 'side_lying_abduction', ['élastique', 'band', 'elastico'], { eq: 'band' }, BAND);
  B('band_lateral_walk', ['Marche latérale (élastique)', 'Banded lateral walk', 'Camminata laterale con elastico'], 'band', 'isolation', 'lower', ['moyen_fessier'], ['fessiers'],
    [['Élastique autour des genoux ou des chevilles, genoux légèrement fléchis.', 'Fais des pas sur le côté sans laisser les pieds se rapprocher.', 'Compte les pas dans la colonne Reps, puis repars dans l’autre sens.'], ['Band around your knees or ankles, knees slightly bent.', 'Step sideways without letting your feet come together.', 'Count steps in the Reps column, then go the other way.'], ['Elastico intorno alle ginocchia o alle caviglie, ginocchia leggermente piegate.', 'Fai passi laterali senza far avvicinare i piedi.', 'Conta i passi nella colonna Rip., poi torna nell’altro senso.']],
    [['Laisser les genoux rentrer.'], ['Letting your knees cave in.'], ['Far rientrare le ginocchia.']]);
  B('clamshell', ['Clamshell (élastique)', 'Banded clamshell', 'Clamshell con elastico'], 'band', 'isolation', 'lower', ['moyen_fessier'], ['fessiers'],
    [['Allongé sur le côté, genoux pliés, élastique au-dessus des genoux.', 'Écarte le genou du dessus en gardant les pieds collés.', 'Reviens lentement, puis change de côté.'], ['Lie on your side, knees bent, band above your knees.', 'Open your top knee while keeping your feet together.', 'Return slowly, then switch sides.'], ['Sdraiato su un fianco, ginocchia piegate, elastico sopra le ginocchia.', 'Apri il ginocchio sopra tenendo i piedi uniti.', 'Torna lentamente, poi cambia lato.']],
    [['Faire basculer le bassin en arrière.'], ['Rolling your pelvis backward.'], ['Ruotare il bacino all’indietro.']]);

  // ===== Tibial antérieur =====
  B('tibialis_raise', ['Relevé des pointes de pied', 'Tibialis raise', 'Sollevamento delle punte (tibiale)'], 'bodyweight', 'isolation', 'lower', ['tibial'], [],
    [['Dos contre un mur, talons à 30-50 cm du mur.', 'Relève les pointes de pied le plus haut possible.', 'Redescends lentement sans toucher le sol.'], ['Back against a wall, heels 30–50 cm from it.', 'Lift your toes as high as you can.', 'Lower slowly without touching the floor.'], ['Schiena contro un muro, talloni a 30-50 cm dal muro.', 'Solleva le punte dei piedi il più in alto possibile.', 'Scendi lentamente senza toccare il pavimento.']],
    [['Faire des rebonds rapides.'], ['Bouncing fast.'], ['Fare rimbalzi veloci.']]);
  V('tibialis_raise_weighted', 'tibialis_raise', ['assis, haltère sur les pieds', 'seated with dumbbell', 'seduto, manubrio sui piedi'], { eq: 'dumbbell' }, ['Assis au bout d’un banc, un haltère calé sur l’avant des pieds : relève les pointes.', 'Sit at the end of a bench with a dumbbell resting across your feet: lift your toes.', 'Seduto in fondo a una panca, un manubrio appoggiato sulle punte: solleva le punte.']);
}

// ---- Ajoute les nouveaux muscles aux exercices existants qui les font travailler ----
export function refineMuscles(EXERCISES) {
  const m = (id, pats) => pats.some(p => p.endsWith('*') ? id.startsWith(p.slice(0, -1)) : id === p);
  const addSec = (pats, mu) => EXERCISES.forEach(e => { if (m(e.id, pats) && !e.primaryMuscles.includes(mu) && !e.secondaryMuscles.includes(mu)) e.secondaryMuscles = [...e.secondaryMuscles, mu]; });
  const setPrim = (pats, pm, sm) => EXERCISES.forEach(e => { if (m(e.id, pats)) { e.primaryMuscles = pm; e.secondaryMuscles = [...new Set([...sm, ...e.secondaryMuscles.filter(x => !pm.includes(x))])]; } });
  // Deltoïde : côté pour les élévations latérales et le rowing menton, arrière pour l'oiseau et les face pulls, avant pour le reste (développés, pompes…)
  const LAT = ['lateral_raise*', 'cable_lateral_raise*', 'machine_lateral_raise', 'upright_row*'];
  const POST = ['rear_delt*', 'face_pull*', 'band_pull_apart', 'db_external_rotation', 'cable_external_rotation', 'band_external_rotation'];
  const OVERHEAD = ['ohp*', 'push_press', 'db_shoulder*', 'machine_shoulder*', 'arnold_press', 'landmine_press*'];
  EXERCISES.forEach(e => {
    const to = m(e.id, LAT) ? 'delt_lat' : m(e.id, POST) ? 'delt_post' : 'delt_ant';
    const sw = arr => [...new Set(arr.map(x => x === 'epaules' ? to : x))];
    e.primaryMuscles = sw(e.primaryMuscles); e.secondaryMuscles = sw(e.secondaryMuscles).filter(x => !e.primaryMuscles.includes(x));
  });
  addSec(OVERHEAD, 'delt_lat');
  addSec(['barbell_row*', 'cable_row_wide', 'inverted_row', 'tbar_row*', 'machine_row*', 'db_row*'], 'delt_post');
  setPrim(['russian_twist*', 'cable_woodchop', 'side_plank', 'pallof_press', 'cable_crunch_kneeling_oblique'], ['obliques'], ['abdos']);
  setPrim(['hip_abduction*'], ['moyen_fessier'], ['fessiers']);
  addSec(['plank*', 'ab_wheel', 'hanging_leg_raise', 'hanging_knee_raise', 'captain_chair_raise', 'dead_bug', 'farmer_walk', 'landmine_press*'], 'obliques');
  addSec(['hanging_leg_raise', 'hanging_knee_raise', 'captain_chair_raise', 'lying_leg_raise', 'dead_bug'], 'flechisseurs');
  addSec(['side_plank', 'pistol_squat', 'step_up*', 'bulgarian*', 'lunge_lateral', 'rdl_uni'], 'moyen_fessier');
  addSec(['barbell_row*', 'db_row*', 'cable_row*', 'machine_row*', 'tbar_row*', 'inverted_row', 'face_pull*', 'rear_delt*'], 'rhomboides');
  addSec(['face_pull*', 'rear_delt*'], 'coiffe');
  addSec(['push_up', 'push_up_decline', 'push_up_knees', 'push_up_weighted', 'ohp*', 'push_press', 'db_shoulder*', 'machine_shoulder*', 'landmine_press*', 'db_pullover', 'arnold_press'], 'dentele');
  addSec(['lunge_lateral', 'squat_wide', 'deadlift_sumo'], 'adducteurs');
  // v1.23 : relecture exercice par exercice (demande de Valentin : « quel exo appartient à quel muscle »)
  // Squats, presses, fentes, montées sur banc : le grand adducteur travaille beaucoup (il étend la hanche en bas du mouvement),
  // les ischios presque pas (ils s'allongent d'un côté et se raccourcissent de l'autre) : Kubo 2019, squat complet 10 semaines =
  // adducteurs et fessiers plus gros, ischios inchangés.
  const SQ = ['squat', 'squat_box', 'squat_paused', 'squat_smith', 'squat_wide', 'front_squat*', 'goblet_squat*', 'hack_squat*', 'leg_press', 'leg_press_uni', 'leg_press_low', 'bulgarian*', 'lunge*', 'step_up*', 'pistol_squat'];
  EXERCISES.forEach(e => { if (m(e.id, SQ)) e.secondaryMuscles = e.secondaryMuscles.filter(x => x !== 'ischios'); });
  addSec(SQ, 'adducteurs');
  addSec(['leg_press_low'], 'fessiers');
  setPrim(['leg_press_high'], ['fessiers', 'quads'], ['ischios', 'adducteurs']); // pieds hauts : plus de hanche, mais les ischios restent secondaires
  // Curl marteau : le long supinateur (avant-bras) et le brachial font l'essentiel du travail, autant que le biceps
  setPrim(['hammer_curl*'], ['biceps', 'avantbras'], []);
  // Tractions et tirages verticaux : les rhomboïdes rapprochent les omoplates à chaque rep
  addSec(['pull_up*', 'chin_up*', 'lat_pulldown*'], 'rhomboides');
  addSec(['cable_row*'], 'delt_post');
  // Rowings coudes écartés : le haut du dos (rhomboïdes, trapèzes moyens, arrière d'épaule) passe au premier plan
  setPrim(['cable_row_wide', 'inverted_row'], ['dos', 'rhomboides'], ['biceps', 'traps', 'delt_post']);
  // v1.36 : prise neutre large = haut du dos au premier plan ; oiseau / face pull / pull-apart : trapèzes moyens et bas en secondaire
  setPrim(['cable_row_neutral', 'machine_row_neutral'], ['dos', 'rhomboides'], ['traps', 'biceps', 'delt_post']);
  addSec(['rear_delt*', 'face_pull*', 'band_pull_apart'], 'traps');
  setPrim(['machine_row_pron'], ['rhomboides', 'traps'], ['dos', 'delt_post', 'biceps']); // v1.42
  // Leg curl : les jumeaux (mollets) aident à plier le genou
  addSec(['leg_curl*'], 'mollets');
  // Kettlebell swing : les épaules ne poussent pas (la cloche monte grâce aux hanches) ; la prise travaille
  EXERCISES.forEach(e => { if (m(e.id, ['kb_swing*'])) e.secondaryMuscles = e.secondaryMuscles.filter(x => x !== 'delt_ant'); });
  addSec(['kb_swing*'], 'avantbras');
  addSec(['copenhagen_plank'], 'obliques');
  // Exercices particuliers : assistance (moins de charge = plus dur) et exercices chronométrés
  EXERCISES.forEach(e => {
    if (/_assisted$/.test(e.id)) e.assist = true;
    if (['plank', 'plank_weighted', 'side_plank', 'copenhagen_plank', 'farmer_walk'].includes(e.id)) e.timed = true;
  });
  // Noms complets fixés à la main quand la règle « Base (précision) » donnerait un nom faux
  const ren = {
    db_shoulder_standing: ['Développé militaire (haltères)', 'Dumbbell military press', 'Lento avanti con manubri'],
    close_grip_bench: ['Développé couché (prise serrée)', 'Bench press (close grip)', 'Panca piana (presa stretta)'],
    close_grip_smith: ['Développé couché (prise serrée, à la Smith machine)', 'Bench press (close grip, Smith machine)', 'Panca piana (presa stretta, al Multipower)'],
    db_row: ['Rowing (haltère, unilatéral)', 'Dumbbell row (single-arm)', 'Rematore con manubrio (unilaterale)'],
    db_row_chest: ['Rowing (haltères, poitrine sur banc incliné)', 'Dumbbell row (both arms, chest-supported)', 'Rematore con manubri (due braccia, petto su panca inclinata)'],
    reverse_curl: ['Curl (barre, prise inversée)', 'Barbell curl (reverse grip)', 'Curl con bilanciere (presa inversa)'],
    reverse_curl_ez: ['Curl (barre EZ, prise inversée)', 'EZ bar curl (reverse grip)', 'Curl con bilanciere EZ (presa inversa)'],
    barbell_curl_ez: ['Curl (barre EZ)', 'EZ bar curl', 'Curl con bilanciere EZ'],
    db_kickback_cable: ['Kickback triceps (à la poulie)', 'Triceps kickback (cable)', 'Kickback per tricipiti (ai cavi)'],
    hip_abduction_cable: ['Abduction de hanche (debout, à la poulie)', 'Hip abduction (standing cable)', 'Abduzione dell’anca (in piedi, ai cavi)'],
    hip_adduction_cable: ['Adduction de hanche (debout, à la poulie)', 'Hip adduction (standing cable)', 'Adduzione dell’anca (in piedi, ai cavi)'],
    band_external_rotation: ['Rotation externe (élastique)', 'External rotation (band)', 'Extrarotazione (elastico)'],
    band_knee_drive: ['Montée de genou (élastique)', 'Standing knee drive (band)', 'Spinta del ginocchio (elastico)'],
    side_bend_cable: ['Flexion latérale (à la poulie)', 'Side bend (cable)', 'Piegamento laterale (ai cavi)'],
    calf_press: ['Mollets (à la presse)', 'Calf raise (leg press)', 'Polpacci (alla pressa)'],
    lunge_static: ['Fentes (sur place)', 'Split squat', 'Affondi (sul posto)'],
    lunge_reverse: ['Fentes (arrière)', 'Reverse lunge', 'Affondi (indietro)'],
    lunge_lateral: ['Fentes (latérales)', 'Lateral lunge', 'Affondi (laterali)'],
    captain_chair_raise: ['Relevé de jambes (chaise romaine)', 'Leg raise (captain’s chair)', 'Sollevamento gambe (sedia romana)'],
    crunch_machine: ['Crunch (à la machine)', 'Crunch (machine)', 'Crunch (alla macchina)'],
    incline_bench_smith: ['Développé incliné (à la Smith machine)', 'Incline bench press (Smith machine)', 'Panca inclinata (al Multipower)'],
    decline_bench_smith: ['Développé décliné (à la Smith machine)', 'Decline bench press (Smith machine)', 'Panca declinata (al Multipower)'],
    chest_press_incline: ['Développé incliné (à la machine)', 'Incline chest press (machine)', 'Chest press inclinata (alla macchina)'],
    db_bench_decline: ['Développé décliné (haltères)', 'Decline bench press (dumbbells)', 'Panca declinata (manubri)'],
    overhead_ext_db: ['Extension triceps au-dessus de la tête (haltère, deux mains)', 'Overhead triceps extension (dumbbell, two hands)', 'Estensioni sopra la testa (manubrio, due mani)'],
    overhead_ext_db_uni: ['Extension triceps au-dessus de la tête (haltère, unilatéral)', 'Overhead triceps extension (dumbbell, single-arm)', 'Estensioni sopra la testa (manubrio, unilaterale)'],
    overhead_ext_uni: ['Extension triceps au-dessus de la tête (à la poulie, unilatéral)', 'Overhead triceps extension (cable, single-arm)', 'Estensioni sopra la testa (ai cavi, unilaterale)'],
    reverse_wrist_curl: ['Extension des poignets (barre)', 'Reverse wrist curl', 'Estensioni dei polsi (bilanciere)'],
    wrist_curl_db: ['Flexion des poignets (haltères)', 'Wrist curl (dumbbells)', 'Flessioni dei polsi (manubri)'],
  };
  EXERCISES.forEach(e => { const r = ren[e.id]; if (r) e.name = { fr: r[0], en: r[1], it: r[2] }; });
  // Mots-clés de recherche : on cherche souvent « couché incliné » ou « bench incliné »
  EXERCISES.forEach(e => {
    const f = e.name.fr;
    if (/^Développé (incliné|décliné)/.test(f)) e.k = ['développé couché', 'bench', 'banc ' + (f.includes('incliné') ? 'incliné' : 'décliné')];
    else if (/^Développé couché/.test(f)) e.k = ['bench', 'banc plat'];
    else if (/banc (incliné|décliné)/.test(f) && e.primaryMuscles.includes('pecs')) e.k = ['bench'];
  });
  // v1.36 : synonymes courants (demande de Valentin : « pec fly à la machine » doit trouver le pec deck)
  const SYN = [
    [['pec_deck*'], ['pec fly', 'pec deck', 'butterfly', 'fly machine', 'chest fly', 'écarté machine']],
    [['rear_delt_machine'], ['reverse pec fly', 'reverse fly', 'pec deck inversé', 'reverse pec deck', 'rear delt machine', 'trapèzes', 'haut du dos']],
    [['rear_delt*'], ['reverse fly', 'oiseau', 'rear delt', 'arrière épaule']],
    [['cable_row*'], ['seated row', 'seated cable row', 'tirage bas', 'rowing assis', 'tirage assis', 'low row']],
    [['machine_row*'], ['seated row', 'rowing assis', 'row machine', 'tirage assis']],
    [['machine_row_pron'], ['seated row', 'rowing assis', 'tirage assis', 'pronation', 'prise pronation', 'trapèzes', 'haut du dos']],
    [['archer_pull'], ['archer', 'arc', 'archer row', 'rear delt', 'arrière épaule', 'oiseau']],
    [['cable_row_neutral', 'machine_row_neutral'], ['prise neutre', 'neutral', 'v grip', 'poignée triangle', 'trapèzes', 'haut du dos']],
    [['bench_press*', 'close_grip_bench*'], ['dc', 'développé couché', 'bench press']],
    [['incline_bench_press', 'incline_bench_close', 'incline_bench_smith', 'incline_db_press', 'incline_db_neutral', 'incline_db_uni', 'chest_press_incline'], ['di', 'développé incliné']],
    [['deadlift*'], ['sdt', 'soulevé de terre', 'deadlift']],
    [['rdl*'], ['sdt jambes tendues', 'roumain', 'romanian']],
    [['leg_press*'], ['presse', 'presse à cuisses', 'leg press']],
    [['hammer_curl*'], ['curl marteau', 'hammer']],
    [['preacher*'], ['pupitre', 'larry scott', 'preacher']],
    [['skull*'], ['barre au front', 'skull crusher']],
    [['lat_pulldown*'], ['tirage vertical', 'tirage poitrine', 'lat pulldown']],
    [['ohp*'], ['développé militaire', 'overhead press', 'press épaules']],
    [['db_shoulder*'], ['développé militaire', 'military press', 'overhead press', 'press épaules']],
    [['pull_up*'], ['tractions', 'pull up']],
    [['lateral_raise*', 'cable_lateral_raise*', 'machine_lateral_raise'], ['élévations latérales', 'lat raise', 'side raise']],
    [['hip_thrust*'], ['hip thrust', 'pont fessier']],
  ];
  EXERCISES.forEach(e => SYN.forEach(([pats, kw]) => { if (m(e.id, pats)) e.k = [...new Set([...(e.k || []), ...kw])]; }));
}
