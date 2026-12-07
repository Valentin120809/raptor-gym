// v1.19 : guide des compléments alimentaires. Classement inspiré du cadre ABCD de l'AIS (Institut australien du sport) :
// A = prouvé dans certaines situations, B = prometteur, C = peu de preuves, D = à éviter (risques, dopage, inefficace).
// Prix = repère moyen en France en 2026 pour un mois à la dose habituelle (relevés Decathlon / comparatifs, déc. 2026).
// Sources principales : AIS Sports Supplement Framework ; ISSN (créatine 2017, caféine 2021, bêta-alanine 2015) ;
// EFSA (limites caféine, vitamine D, zinc, magnésium) ; ANSES (compléments pour sportifs 2016 et 2024, mélatonine 2018,
// synéphrine) ; BfR (ashwagandha) ; Académie américaine de pédiatrie (moins de 18 ans).
const T3 = (fr, en, it) => ({ fr, en, it });

// goals : muscle, force, endu, fat, health, sleep, joint ; minor : 'no' (déconseillé avant 18 ans), 'doc' (avis médical), 'ok'
// avoid : situations où il faut s'en passer (kidney, heart, preg, meds, caffeine, thyroid)
export const SUPPS = [
  { id: 'creatine', ic: 'bolt', lvl: 'A', goals: ['muscle', 'force', 'endu'], price: [4, 10], minor: 'doc', avoid: ['kidney'],
    name: T3('Créatine monohydrate', 'Creatine monohydrate', 'Creatina monoidrato'),
    what: T3('Recharge plus vite l’énergie des efforts courts et intenses (séries de muscu, sprints).', 'Refuels energy faster for short, intense efforts (sets, sprints).', 'Ricarica più in fretta l’energia degli sforzi brevi e intensi (serie, scatti).'),
    gain: T3('Un peu plus de force et 1 à 2 reps de plus par série ; en moyenne environ 1 kg de masse maigre en plus en quelques semaines (en partie de l’eau dans le muscle). C’est le complément le plus étudié.', 'A bit more strength and 1–2 more reps per set; on average about 1 kg more lean mass within weeks (partly water inside the muscle). The most studied supplement.', 'Un po’ più di forza e 1-2 ripetizioni in più per serie; in media circa 1 kg di massa magra in più in poche settimane (in parte acqua nel muscolo). L’integratore più studiato.'),
    dose: T3('3 à 5 g par jour, tous les jours, à n’importe quelle heure. Pas besoin de « charge ».', '3–5 g a day, every day, any time. No loading needed.', '3-5 g al giorno, tutti i giorni, a qualsiasi ora. Nessun carico necessario.'),
    why: T3('Gain réel pour un prix minuscule. Encore plus utile si tu manges peu de viande ou de poisson (végétarien).', 'Real benefit for a tiny price. Even more useful if you eat little meat or fish (vegetarian).', 'Beneficio reale a un prezzo minimo. Ancora più utile se mangi poca carne o pesce (vegetariano).'),
    risk: T3('+1 à 2 kg sur la balance (eau). Gêne digestive si grosse dose d’un coup. À éviter en cas de maladie des reins. Aucun effet néfaste montré chez l’adulte en bonne santé. Prends de la monohydrate (label Creapure® = très pure), pas les formes « améliorées » plus chères.', '+1–2 kg on the scale (water). Stomach upset with big single doses. Avoid with kidney disease. No harm shown in healthy adults. Take monohydrate (Creapure® = very pure), not pricier “advanced” forms.', '+1-2 kg sulla bilancia (acqua). Fastidi digestivi con dosi grandi in una volta. Da evitare con malattie renali. Nessun danno dimostrato negli adulti sani. Prendi la monoidrato (Creapure® = molto pura), non le forme “avanzate” più care.') },
  { id: 'whey', ic: 'muscle', lvl: 'A', goals: ['muscle', 'force', 'fat'], price: [20, 40], minor: 'ok', avoid: [],
    name: T3('Whey (protéine de lait en poudre)', 'Whey (milk protein powder)', 'Whey (proteine del latte in polvere)'),
    what: T3('Des protéines pratiques, comme un aliment : un shaker = l’équivalent d’un steak.', 'Convenient protein, like a food: one shake ≈ one steak.', 'Proteine pratiche, come un alimento: uno shaker ≈ una bistecca.'),
    gain: T3('Aucun effet magique : elle aide seulement à atteindre tes protéines du jour, ce qui compte pour prendre ou garder du muscle.', 'No magic: it only helps you hit your daily protein, which matters to build or keep muscle.', 'Niente di magico: aiuta solo a raggiungere le proteine del giorno, che contano per costruire o mantenere muscolo.'),
    dose: T3('20 à 40 g quand ton alimentation ne suffit pas (après la séance ou à un repas trop léger).', '20–40 g when your diet falls short (after training or with a light meal).', '20-40 g quando l’alimentazione non basta (dopo l’allenamento o con un pasto leggero).'),
    why: T3('Utile seulement si tu as du mal à atteindre tes protéines avec la nourriture.', 'Only useful if you struggle to hit your protein with food.', 'Utile solo se fai fatica a raggiungere le proteine col cibo.'),
    risk: T3('Ballonnements si tu digères mal le lactose (prends une « isolate »). Allergie au lait : à éviter. Coûte plus cher que des œufs, du skyr ou du poulet.', 'Bloating if you handle lactose poorly (choose an isolate). Milk allergy: avoid. Pricier than eggs, skyr or chicken.', 'Gonfiore se digerisci male il lattosio (scegli un isolato). Allergia al latte: evitare. Costa più di uova, skyr o pollo.') },
  { id: 'veg_protein', ic: 'muscle', lvl: 'A', goals: ['muscle', 'force', 'fat'], price: [20, 35], minor: 'ok', avoid: [],
    name: T3('Protéine végétale (pois, riz…)', 'Plant protein (pea, rice…)', 'Proteine vegetali (pisello, riso…)'),
    what: T3('La même chose que la whey, sans produit laitier.', 'Same as whey, dairy-free.', 'Come la whey, senza latticini.'),
    gain: T3('Aide à atteindre tes protéines quand tu ne manges pas de produits animaux. Un mélange pois + riz est plus complet.', 'Helps hit your protein when you skip animal foods. A pea + rice blend is more complete.', 'Aiuta a raggiungere le proteine senza prodotti animali. Un mix pisello + riso è più completo.'),
    dose: T3('25 à 40 g quand l’alimentation ne suffit pas.', '25–40 g when your diet falls short.', '25-40 g quando l’alimentazione non basta.'),
    why: T3('Pour les végétariens et végétaliens, ou si le lait passe mal.', 'For vegetarians and vegans, or if dairy disagrees with you.', 'Per vegetariani e vegani, o se il latte non ti va bene.'),
    risk: T3('Goût plus terreux. Choisis une marque testée (métaux lourds possibles dans certaines poudres de riz).', 'Earthier taste. Pick a tested brand (some rice powders can contain heavy metals).', 'Gusto più terroso. Scegli una marca testata (alcune polveri di riso possono contenere metalli pesanti).') },
  { id: 'casein', ic: 'moon', lvl: 'A', goals: ['muscle'], price: [25, 40], minor: 'ok', avoid: [],
    name: T3('Caséine', 'Casein', 'Caseina'),
    what: T3('Protéine de lait qui se digère lentement.', 'Slow-digesting milk protein.', 'Proteina del latte a digestione lenta.'),
    gain: T3('Pas mieux que la whey sur la journée ; parfois prise le soir. Un fromage blanc ou un skyr fait exactement pareil.', 'No better than whey over the day; sometimes taken at night. Cottage cheese or skyr does the same.', 'Non meglio della whey sulla giornata; a volte presa la sera. Uno yogurt greco o skyr fa lo stesso.'),
    dose: T3('30 à 40 g le soir si tu manques de protéines.', '30–40 g in the evening if short on protein.', '30-40 g la sera se ti mancano proteine.'),
    why: T3('Seulement si tu n’arrives pas à atteindre tes protéines autrement.', 'Only if you can’t hit your protein otherwise.', 'Solo se non raggiungi le proteine in altro modo.'),
    risk: T3('Même chose que la whey (lactose, allergie au lait).', 'Same as whey (lactose, milk allergy).', 'Come la whey (lattosio, allergia al latte).') },
  { id: 'caffeine', ic: 'bolt', lvl: 'A', goals: ['force', 'endu', 'muscle'], price: [3, 8], minor: 'no', avoid: ['heart', 'preg', 'caffeine'],
    name: T3('Caféine', 'Caffeine', 'Caffeina'),
    what: T3('Réduit la sensation d’effort et de fatigue.', 'Lowers perceived effort and fatigue.', 'Riduce la sensazione di sforzo e fatica.'),
    gain: T3('Quelques % de performance en endurance, un petit plus en force et en répétitions. Un café fait déjà le travail.', 'A few % better endurance, a small boost in strength and reps. A coffee already does the job.', 'Qualche % in più di resistenza, un piccolo aiuto su forza e ripetizioni. Un caffè basta già.'),
    dose: T3('3 mg par kg (≈ 200 mg pour 70 kg) 30 à 60 min avant. Maximum 400 mg par jour pour un adulte, 200 mg d’un coup.', '3 mg per kg (≈ 200 mg at 70 kg) 30–60 min before. Max 400 mg a day for adults, 200 mg at once.', '3 mg per kg (≈ 200 mg a 70 kg) 30-60 min prima. Massimo 400 mg al giorno per un adulto, 200 mg in una volta.'),
    why: T3('Pour les séances dures ou le matin tôt, si tu la supportes bien.', 'For hard sessions or early mornings, if you tolerate it well.', 'Per sedute dure o la mattina presto, se la tolleri bene.'),
    risk: T3('Sommeil abîmé si prise moins de 6 h avant de dormir, nervosité, cœur qui s’emballe. À éviter : problème cardiaque ou de tension, grossesse (200 mg max), moins de 18 ans. Jamais de caféine en poudre pure (surdose facile).', 'Poor sleep if taken within 6 h of bedtime, jitters, racing heart. Avoid with heart or blood-pressure problems, pregnancy (200 mg max), under 18. Never pure caffeine powder (easy overdose).', 'Sonno disturbato se presa meno di 6 h prima di dormire, nervosismo, cuore accelerato. Da evitare con problemi cardiaci o di pressione, gravidanza (max 200 mg), sotto i 18 anni. Mai caffeina in polvere pura (sovradosaggio facile).') },
  { id: 'beta_alanine', ic: 'wave', lvl: 'A', goals: ['endu'], price: [8, 15], minor: 'no', avoid: [],
    name: T3('Bêta-alanine', 'Beta-alanine', 'Beta-alanina'),
    what: T3('Retarde la « brûlure » musculaire des efforts de 1 à 4 minutes.', 'Delays the muscle “burn” of 1–4 minute efforts.', 'Ritarda il “bruciore” muscolare degli sforzi da 1 a 4 minuti.'),
    gain: T3('Quelques % sur les efforts intenses de 1 à 4 min (circuits, 400 m, séries très longues). Peu d’effet sur la muscu classique.', 'A few % on intense 1–4 min efforts (circuits, 400 m, very long sets). Little effect on regular lifting.', 'Qualche % sugli sforzi intensi di 1-4 min (circuiti, 400 m, serie molto lunghe). Poco effetto sui pesi classici.'),
    dose: T3('4 à 6 g par jour en plusieurs prises, pendant au moins 4 semaines.', '4–6 g a day in split doses, for at least 4 weeks.', '4-6 g al giorno in più dosi, per almeno 4 settimane.'),
    why: T3('Pour l’endurance musculaire et les sports à efforts répétés.', 'For muscular endurance and repeated-effort sports.', 'Per la resistenza muscolare e gli sport a sforzi ripetuti.'),
    risk: T3('Fourmillements sur la peau (sans danger) : prends de petites doses. Pas assez de recul chez les moins de 18 ans.', 'Skin tingling (harmless): take small doses. Not enough data under 18.', 'Formicolio sulla pelle (innocuo): prendi piccole dosi. Pochi dati sotto i 18 anni.') },
  { id: 'nitrate', ic: 'wave', lvl: 'A', goals: ['endu'], price: [15, 40], minor: 'no', avoid: [],
    name: T3('Jus de betterave (nitrates)', 'Beetroot juice (nitrate)', 'Succo di barbabietola (nitrati)'),
    what: T3('Les nitrates aident les muscles à utiliser l’oxygène.', 'Nitrate helps muscles use oxygen.', 'I nitrati aiutano i muscoli a usare l’ossigeno.'),
    gain: T3('1 à 3 % en endurance chez les non-entraînés, moins chez les très entraînés.', '1–3% better endurance in untrained people, less in highly trained ones.', '1-3% di resistenza in più nei non allenati, meno nei molto allenati.'),
    dose: T3('Un shot concentré (≈ 6 à 8 mmol de nitrates) 2 à 3 h avant l’effort.', 'One concentrated shot (≈ 6–8 mmol nitrate) 2–3 h before.', 'Uno shot concentrato (≈ 6-8 mmol di nitrati) 2-3 h prima.'),
    why: T3('Pour les courses ou séances d’endurance importantes, pas pour tous les jours en muscu.', 'For key races or endurance sessions, not daily lifting.', 'Per gare o sedute di resistenza importanti, non per i pesi quotidiani.'),
    risk: T3('Urines roses (sans danger), gêne digestive. Le bain de bouche antiseptique annule l’effet.', 'Pink urine (harmless), stomach upset. Antiseptic mouthwash cancels the effect.', 'Urine rosa (innocuo), fastidi digestivi. Il collutorio antisettico annulla l’effetto.') },
  { id: 'bicarb', ic: 'wave', lvl: 'A', goals: ['endu'], price: [1, 3], minor: 'no', avoid: ['heart'],
    name: T3('Bicarbonate de sodium', 'Sodium bicarbonate', 'Bicarbonato di sodio'),
    what: T3('Tamponne l’acidité dans le muscle pendant les efforts très intenses.', 'Buffers muscle acidity during very intense efforts.', 'Tampona l’acidità muscolare negli sforzi molto intensi.'),
    gain: T3('Quelques % sur les efforts de 1 à 7 min à fond.', 'A few % on all-out 1–7 min efforts.', 'Qualche % sugli sforzi massimali da 1 a 7 min.'),
    dose: T3('0,2 à 0,3 g par kg, 1 à 3 h avant, avec un repas.', '0.2–0.3 g per kg, 1–3 h before, with a meal.', '0,2-0,3 g per kg, 1-3 h prima, con un pasto.'),
    why: T3('Pour des compétitions précises, à tester d’abord à l’entraînement.', 'For specific competitions, test it in training first.', 'Per gare precise, da provare prima in allenamento.'),
    risk: T3('Diarrhée et nausées fréquentes. Beaucoup de sel : à éviter en cas d’hypertension.', 'Frequent diarrhea and nausea. Lots of sodium: avoid with high blood pressure.', 'Diarrea e nausea frequenti. Molto sodio: da evitare con l’ipertensione.') },
  { id: 'electrolytes', ic: 'wave', lvl: 'A', goals: ['endu'], price: [5, 15], minor: 'ok', avoid: [],
    name: T3('Électrolytes / boisson d’effort', 'Electrolytes / sports drink', 'Elettroliti / bevanda sportiva'),
    what: T3('Remplacent l’eau, le sel et le sucre perdus pendant les longs efforts.', 'Replace water, salt and sugar lost in long efforts.', 'Reintegrano acqua, sale e zuccheri persi negli sforzi lunghi.'),
    gain: T3('Évite la baisse de performance due à la déshydratation au-delà d’1 h d’effort ou par forte chaleur.', 'Prevents dehydration-related drops beyond 1 h of effort or in heat.', 'Evita il calo dovuto alla disidratazione oltre 1 h di sforzo o con il caldo.'),
    dose: T3('Selon l’étiquette, pendant ou après les efforts longs.', 'Per label, during or after long efforts.', 'Secondo l’etichetta, durante o dopo gli sforzi lunghi.'),
    why: T3('Pour le cardio long ou la chaleur. Pour une séance de muscu d’1 h, l’eau suffit.', 'For long cardio or heat. For a 1 h lifting session, water is enough.', 'Per cardio lungo o caldo. Per 1 h di pesi basta l’acqua.'),
    risk: T3('Sucre en plus si tu n’en as pas besoin. Sinon sans risque à dose normale.', 'Extra sugar if you don’t need it. Otherwise safe at normal doses.', 'Zucchero in più se non serve. Altrimenti sicuro a dosi normali.') },
  { id: 'vitd', ic: 'sun', lvl: 'A', goals: ['health'], price: [2, 5], minor: 'doc', avoid: [],
    name: T3('Vitamine D', 'Vitamin D', 'Vitamina D'),
    what: T3('Os, muscles et défenses immunitaires ; fabriquée par la peau au soleil.', 'Bones, muscles and immunity; made by your skin in sunlight.', 'Ossa, muscoli e difese immunitarie; prodotta dalla pelle al sole.'),
    gain: T3('Aucun gain si tu n’en manques pas. En cas de manque (fréquent en hiver en France), corriger améliore la santé osseuse et peut aider la fonction musculaire.', 'No gain if you’re not low. If deficient (common in French winters), correcting it helps bones and may help muscle function.', 'Nessun guadagno se non sei carente. In caso di carenza (frequente d’inverno), correggerla aiuta le ossa e forse i muscoli.'),
    dose: T3('Souvent 1 000 à 2 000 UI par jour en hiver ; l’idéal est un dosage sanguin et l’avis d’un médecin. Ne dépasse pas 4 000 UI par jour sans suivi.', 'Often 1,000–2,000 IU a day in winter; ideally a blood test and a doctor’s advice. Don’t exceed 4,000 IU a day unsupervised.', 'Spesso 1.000-2.000 UI al giorno d’inverno; meglio un esame del sangue e il parere del medico. Non superare 4.000 UI al giorno senza controllo.'),
    why: T3('Si tu sors peu, as la peau foncée, ou en hiver.', 'If you rarely go outside, have darker skin, or in winter.', 'Se esci poco, hai la pelle scura, o d’inverno.'),
    risk: T3('Le surdosage est réel (calcium trop haut) : pas de grosses doses « au cas où ». Attention aux cumuls avec d’autres produits qui en contiennent.', 'Overdose is real (too much calcium): no big doses “just in case”. Watch for stacking with other products containing it.', 'Il sovradosaggio esiste (calcio troppo alto): niente dosi alte “per sicurezza”. Attenzione ai cumuli con altri prodotti.') },
  { id: 'omega3', ic: 'drop', lvl: 'B', goals: ['health', 'joint'], price: [8, 15], minor: 'ok', avoid: ['meds'],
    name: T3('Oméga-3 (huile de poisson ou d’algues)', 'Omega-3 (fish or algae oil)', 'Omega-3 (olio di pesce o di alghe)'),
    what: T3('Graisses utiles au cœur et au cerveau (EPA, DHA).', 'Fats good for the heart and brain (EPA, DHA).', 'Grassi utili per cuore e cervello (EPA, DHA).'),
    gain: T3('Bénéfices santé surtout si tu ne manges pas de poisson gras. Effet sur le muscle ou les courbatures : pas clair.', 'Health benefits mainly if you don’t eat oily fish. Effect on muscle or soreness: unclear.', 'Benefici per la salute soprattutto se non mangi pesce grasso. Effetto su muscoli o indolenzimento: incerto.'),
    dose: T3('250 mg à 1 g d’EPA + DHA par jour. Version algues pour les végétaliens.', '250 mg–1 g of EPA + DHA a day. Algae version for vegans.', '250 mg-1 g di EPA + DHA al giorno. Versione alghe per i vegani.'),
    why: T3('Si tu manges du poisson gras (saumon, sardine, maquereau) moins d’une fois par semaine.', 'If you eat oily fish (salmon, sardines, mackerel) less than once a week.', 'Se mangi pesce grasso (salmone, sardine, sgombro) meno di una volta a settimana.'),
    risk: T3('Renvois de poisson. Demande à un médecin si tu prends des anticoagulants. Manger du poisson gras 1 à 2 fois par semaine fait mieux et moins cher.', 'Fishy burps. Ask a doctor if you take blood thinners. Eating oily fish 1–2 times a week is better and cheaper.', 'Rigurgiti di pesce. Chiedi al medico se prendi anticoagulanti. Mangiare pesce grasso 1-2 volte a settimana è meglio e costa meno.') },
  { id: 'b12', ic: 'drop', lvl: 'A', goals: ['health'], price: [2, 5], minor: 'ok', avoid: [],
    name: T3('Vitamine B12', 'Vitamin B12', 'Vitamina B12'),
    what: T3('Indispensable au sang et aux nerfs ; on la trouve seulement dans les produits animaux.', 'Essential for blood and nerves; only found in animal foods.', 'Indispensabile per sangue e nervi; si trova solo nei prodotti animali.'),
    gain: T3('Évite une carence grave (fatigue, anémie, nerfs) chez les végétaliens.', 'Prevents a serious deficiency (fatigue, anemia, nerves) in vegans.', 'Evita una carenza grave (stanchezza, anemia, nervi) nei vegani.'),
    dose: T3('Par exemple 10 µg par jour ou 2 000 µg une fois par semaine (repère de la Vegan Society).', 'For example 10 µg a day or 2,000 µg once a week (Vegan Society guide).', 'Per esempio 10 µg al giorno o 2.000 µg una volta a settimana (indicazione Vegan Society).'),
    why: T3('Obligatoire si tu es végétalien ; à surveiller si tu es végétarien.', 'A must if you’re vegan; worth checking if vegetarian.', 'Obbligatoria se sei vegano; da controllare se vegetariano.'),
    risk: T3('Très sûre aux doses habituelles.', 'Very safe at usual doses.', 'Molto sicura alle dosi abituali.') },
  { id: 'iron', ic: 'drop', lvl: 'A', goals: ['health', 'endu'], price: [3, 8], minor: 'doc', avoid: [],
    name: T3('Fer', 'Iron', 'Ferro'),
    what: T3('Transporte l’oxygène dans le sang.', 'Carries oxygen in the blood.', 'Trasporta l’ossigeno nel sangue.'),
    gain: T3('Seulement en cas de carence prouvée par une prise de sang : là, l’énergie et l’endurance remontent nettement.', 'Only with a deficiency proven by a blood test: then energy and endurance clearly improve.', 'Solo con una carenza provata da un esame del sangue: allora energia e resistenza migliorano nettamente.'),
    dose: T3('Celle prescrite par le médecin après analyse.', 'As prescribed by a doctor after testing.', 'Quella prescritta dal medico dopo le analisi.'),
    why: T3('Fatigue inhabituelle, règles abondantes, alimentation végétale : fais doser d’abord.', 'Unusual fatigue, heavy periods, plant-based diet: get tested first.', 'Stanchezza insolita, mestruazioni abbondanti, dieta vegetale: fai prima le analisi.'),
    risk: T3('Jamais « au cas où » : l’excès de fer est toxique. Constipation, maux de ventre.', 'Never “just in case”: excess iron is toxic. Constipation, stomach pain.', 'Mai “per sicurezza”: il ferro in eccesso è tossico. Stitichezza, mal di pancia.') },
  { id: 'magnesium', ic: 'drop', lvl: 'C', goals: ['sleep', 'health'], price: [5, 10], minor: 'ok', avoid: ['kidney'],
    name: T3('Magnésium', 'Magnesium', 'Magnesio'),
    what: T3('Minéral utile aux muscles et aux nerfs.', 'Mineral used by muscles and nerves.', 'Minerale utile a muscoli e nervi.'),
    gain: T3('Pas d’effet sur la performance ni sur les crampes si tu n’en manques pas. Les oléagineux, le chocolat noir et les céréales complètes en apportent.', 'No effect on performance or cramps if you’re not low. Nuts, dark chocolate and whole grains provide it.', 'Nessun effetto su prestazioni o crampi se non sei carente. Frutta secca, cioccolato fondente e cereali integrali ne forniscono.'),
    dose: T3('Si besoin, 150 à 250 mg par jour (pas plus en complément).', 'If needed, 150–250 mg a day (no more as a supplement).', 'Se serve, 150-250 mg al giorno (non di più come integratore).'),
    why: T3('Seulement si ton alimentation en manque vraiment.', 'Only if your diet is truly low in it.', 'Solo se la tua alimentazione ne è davvero povera.'),
    risk: T3('Diarrhée au-delà de 250 mg. À éviter si tes reins fonctionnent mal.', 'Diarrhea above 250 mg. Avoid with poor kidney function.', 'Diarrea oltre i 250 mg. Da evitare se i reni funzionano male.') },
  { id: 'zinc', ic: 'drop', lvl: 'C', goals: ['health'], price: [3, 6], minor: 'ok', avoid: [],
    name: T3('Zinc (et ZMA)', 'Zinc (and ZMA)', 'Zinco (e ZMA)'),
    what: T3('Minéral de l’immunité ; le ZMA est un mélange zinc + magnésium + B6 vendu pour la testostérone.', 'Immune mineral; ZMA is a zinc + magnesium + B6 mix sold for testosterone.', 'Minerale dell’immunità; lo ZMA è un mix zinco + magnesio + B6 venduto per il testosterone.'),
    gain: T3('Aucun effet sur la testostérone ou le muscle si tu n’en manques pas.', 'No effect on testosterone or muscle if you’re not deficient.', 'Nessun effetto su testosterone o muscoli se non sei carente.'),
    dose: T3('Si carence : selon le médecin. Ne dépasse pas 25 mg par jour au long cours.', 'If deficient: per your doctor. Don’t exceed 25 mg a day long-term.', 'Se carente: secondo il medico. Non superare 25 mg al giorno a lungo.'),
    why: T3('Rarement utile : la viande, les fruits de mer et les graines en apportent.', 'Rarely useful: meat, seafood and seeds provide it.', 'Raramente utile: carne, frutti di mare e semi ne forniscono.'),
    risk: T3('Trop de zinc fait baisser le cuivre et l’immunité. Nausées.', 'Too much zinc lowers copper and immunity. Nausea.', 'Troppo zinco abbassa il rame e le difese. Nausea.') },
  { id: 'multivit', ic: 'drop', lvl: 'B', goals: ['health'], price: [5, 15], minor: 'ok', avoid: [],
    name: T3('Multivitamines', 'Multivitamins', 'Multivitaminici'),
    what: T3('Un peu de tout, en assurance.', 'A bit of everything, as insurance.', 'Un po’ di tutto, come assicurazione.'),
    gain: T3('Aucun gain de performance si tu manges varié. Peut dépanner pendant un régime très restreint.', 'No performance gain if you eat varied foods. Can help during a very restricted diet.', 'Nessun guadagno se mangi vario. Può aiutare durante una dieta molto restrittiva.'),
    dose: T3('1 par jour, aux doses proches des apports conseillés (évite les « méga-doses »).', '1 a day, at doses near recommended intakes (avoid “mega-doses”).', '1 al giorno, a dosi vicine a quelle raccomandate (evita le “mega-dosi”).'),
    why: T3('Seulement si ton alimentation est très limitée (régime strict, peu de fruits et légumes).', 'Only if your diet is very limited (strict diet, few fruits and vegetables).', 'Solo se la tua alimentazione è molto limitata (dieta rigida, poca frutta e verdura).'),
    risk: T3('Cumuls avec d’autres compléments (vitamine D, fer, zinc). Ne remplace pas les fruits et légumes.', 'Stacking with other supplements (vitamin D, iron, zinc). Doesn’t replace fruit and vegetables.', 'Cumuli con altri integratori (vitamina D, ferro, zinco). Non sostituisce frutta e verdura.') },
  { id: 'collagen', ic: 'joint', lvl: 'B', goals: ['joint'], price: [15, 25], minor: 'ok', avoid: [],
    name: T3('Collagène (+ vitamine C)', 'Collagen (+ vitamin C)', 'Collagene (+ vitamina C)'),
    what: T3('Apporte les briques des tendons et ligaments.', 'Provides the building blocks of tendons and ligaments.', 'Fornisce i mattoni di tendini e legamenti.'),
    gain: T3('Pistes prometteuses pour les tendons quand il est pris avant un exercice qui les sollicite ; preuves encore limitées. Aucun effet sur le muscle.', 'Promising for tendons when taken before tendon-loading exercise; evidence still limited. No effect on muscle.', 'Promettente per i tendini se preso prima di esercizi che li sollecitano; prove ancora limitate. Nessun effetto sul muscolo.'),
    dose: T3('10 à 15 g avec ≈ 50 mg de vitamine C, 30 à 60 min avant l’exercice.', '10–15 g with ≈ 50 mg vitamin C, 30–60 min before exercise.', '10-15 g con ≈ 50 mg di vitamina C, 30-60 min prima dell’esercizio.'),
    why: T3('Si tu reviens d’une douleur de tendon (en plus de la rééducation).', 'If you’re coming back from tendon pain (on top of rehab).', 'Se stai recuperando da un dolore al tendine (oltre alla riabilitazione).'),
    risk: T3('Peu de risques. Ne compte pas comme une vraie source de protéines pour le muscle.', 'Few risks. Doesn’t count as real protein for muscle.', 'Pochi rischi. Non conta come vera fonte di proteine per il muscolo.') },
  { id: 'tart_cherry', ic: 'moon', lvl: 'B', goals: ['sleep', 'joint'], price: [20, 40], minor: 'ok', avoid: [],
    name: T3('Jus de cerise acidulée (Montmorency)', 'Tart cherry juice (Montmorency)', 'Succo di amarena (Montmorency)'),
    what: T3('Riche en polyphénols, utilisé pour la récupération et le sommeil.', 'Rich in polyphenols, used for recovery and sleep.', 'Ricco di polifenoli, usato per recupero e sonno.'),
    gain: T3('Récupération un peu plus rapide après des efforts très durs ; effet sur le sommeil modeste. Preuves moyennes.', 'Slightly faster recovery after very hard efforts; modest effect on sleep. Moderate evidence.', 'Recupero un po’ più rapido dopo sforzi molto duri; effetto modesto sul sonno. Prove medie.'),
    dose: T3('≈ 30 ml de concentré 2 fois par jour, quelques jours autour d’un gros effort.', '≈ 30 ml of concentrate twice a day, a few days around a big effort.', '≈ 30 ml di concentrato 2 volte al giorno, qualche giorno attorno a un grande sforzo.'),
    why: T3('Pour une compétition ou une période d’entraînement très chargée, pas tous les jours.', 'For a competition or a very heavy training block, not every day.', 'Per una gara o un periodo molto carico, non tutti i giorni.'),
    risk: T3('Sucré et cher. Ne le prends pas en continu : bloquer l’inflammation en permanence pourrait freiner l’adaptation à l’entraînement.', 'Sugary and pricey. Don’t take it all the time: blocking inflammation constantly may blunt training adaptation.', 'Zuccherino e caro. Non prenderlo sempre: bloccare l’infiammazione di continuo potrebbe frenare l’adattamento.') },
  { id: 'melatonin', ic: 'moon', lvl: 'B', goals: ['sleep'], price: [3, 8], minor: 'no', avoid: ['preg', 'meds'],
    name: T3('Mélatonine', 'Melatonin', 'Melatonina'),
    what: T3('Hormone qui règle l’horloge du sommeil.', 'Hormone that sets your sleep clock.', 'Ormone che regola l’orologio del sonno.'),
    gain: T3('Aide surtout à s’endormir après un décalage horaire ; effet faible sur l’insomnie habituelle.', 'Mostly helps fall asleep after jet lag; weak effect on regular insomnia.', 'Aiuta soprattutto ad addormentarsi dopo il jet lag; effetto debole sull’insonnia abituale.'),
    dose: T3('0,5 à 1 mg, 30 min avant de dormir, sur une courte période.', '0.5–1 mg, 30 min before bed, short-term.', '0,5-1 mg, 30 min prima di dormire, per breve tempo.'),
    why: T3('Pour un décalage horaire. Pour mieux dormir au quotidien : écrans coupés, horaires réguliers et pas de caféine l’après-midi marchent mieux.', 'For jet lag. For everyday sleep: no screens, regular hours and no afternoon caffeine work better.', 'Per il jet lag. Per dormire meglio ogni giorno: niente schermi, orari regolari e niente caffeina il pomeriggio funzionano meglio.'),
    risk: T3('L’ANSES la déconseille aux enfants et ados, aux femmes enceintes ou qui allaitent, en cas de maladie inflammatoire ou auto-immune et avec certains médicaments. Somnolence : ne conduis pas après.', 'ANSES advises against it for children and teens, pregnant or breastfeeding women, inflammatory or autoimmune diseases and with some medicines. Drowsiness: don’t drive after.', 'L’ANSES la sconsiglia a bambini e adolescenti, donne in gravidanza o allattamento, malattie infiammatorie o autoimmuni e con alcuni farmaci. Sonnolenza: non guidare dopo.') },
  { id: 'ashwagandha', ic: 'moon', lvl: 'C', goals: ['sleep'], price: [10, 20], minor: 'no', avoid: ['preg', 'meds', 'thyroid'],
    name: T3('Ashwagandha', 'Ashwagandha', 'Ashwagandha'),
    what: T3('Plante vendue contre le stress, pour le sommeil et la testostérone.', 'Herb sold for stress, sleep and testosterone.', 'Pianta venduta contro lo stress, per il sonno e il testosterone.'),
    gain: T3('Petites études, souvent financées par les fabricants : effets faibles et incertains.', 'Small studies, often maker-funded: weak, uncertain effects.', 'Piccoli studi, spesso finanziati dai produttori: effetti deboli e incerti.'),
    dose: T3('Pas de dose sûre établie pour un usage sportif.', 'No established safe dose for sports use.', 'Nessuna dose sicura stabilita per l’uso sportivo.'),
    why: T3('Pas recommandée sans avis médical.', 'Not recommended without medical advice.', 'Non raccomandata senza parere medico.'),
    risk: T3('Atteintes du foie rapportées, effets sur la thyroïde ; l’institut allemand BfR met en garde. À éviter enceinte, avec un traitement ou un problème de thyroïde.', 'Liver injury reported, thyroid effects; Germany’s BfR warns against it. Avoid if pregnant, on medication or with thyroid issues.', 'Danni al fegato segnalati, effetti sulla tiroide; l’istituto tedesco BfR mette in guardia. Da evitare in gravidanza, con farmaci o problemi di tiroide.') },
  { id: 'citrulline', ic: 'bolt', lvl: 'C', goals: ['muscle', 'endu'], price: [15, 25], minor: 'no', avoid: [],
    name: T3('Citrulline (malate)', 'Citrulline (malate)', 'Citrullina (malato)'),
    what: T3('Vendue pour la « congestion » et quelques reps en plus.', 'Sold for the “pump” and a few extra reps.', 'Venduta per la “congestione” e qualche ripetizione in più.'),
    gain: T3('Résultats mitigés : parfois 1 ou 2 reps de plus, souvent rien.', 'Mixed results: sometimes 1–2 extra reps, often nothing.', 'Risultati contrastanti: a volte 1-2 ripetizioni in più, spesso niente.'),
    dose: T3('6 à 8 g de citrulline malate 1 h avant.', '6–8 g citrulline malate 1 h before.', '6-8 g di citrullina malato 1 h prima.'),
    why: T3('Facultative, à tester seulement si le reste est déjà en place.', 'Optional, only to try once the basics are in place.', 'Facoltativa, da provare solo se il resto è già a posto.'),
    risk: T3('Gêne digestive possible. Peu de risques à cette dose.', 'Possible stomach upset. Few risks at this dose.', 'Possibili fastidi digestivi. Pochi rischi a questa dose.') },
  { id: 'gainer', ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [30, 60], minor: 'ok', avoid: [],
    name: T3('Gainer', 'Mass gainer', 'Gainer'),
    what: T3('Poudre de sucres + protéines pour prendre du poids.', 'Sugar + protein powder to gain weight.', 'Polvere di zuccheri + proteine per prendere peso.'),
    gain: T3('Juste des calories en plus, chères. Un shaker maison (lait, flocons d’avoine, banane, beurre de cacahuète) fait pareil pour moins cher.', 'Just extra calories, expensive. A homemade shake (milk, oats, banana, peanut butter) does the same for less.', 'Solo calorie in più, care. Uno shake fatto in casa (latte, avena, banana, burro d’arachidi) fa lo stesso costando meno.'),
    dose: T3('Selon l’étiquette, souvent 1 dose par jour.', 'Per label, often 1 serving a day.', 'Secondo l’etichetta, spesso 1 dose al giorno.'),
    why: T3('Seulement si tu n’arrives vraiment pas à manger assez pour prendre du poids.', 'Only if you truly can’t eat enough to gain weight.', 'Solo se davvero non riesci a mangiare abbastanza per prendere peso.'),
    risk: T3('Beaucoup de sucres rapides, prise de gras facile.', 'Lots of fast sugars, easy fat gain.', 'Molti zuccheri rapidi, facile prendere grasso.') },
  { id: 'eaa', ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [25, 35], minor: 'ok', avoid: [],
    name: T3('EAA (acides aminés essentiels)', 'EAA (essential amino acids)', 'EAA (aminoacidi essenziali)'),
    what: T3('Les acides aminés que le corps ne fabrique pas, en poudre.', 'The amino acids your body can’t make, as powder.', 'Gli aminoacidi che il corpo non produce, in polvere.'),
    gain: T3('Aucun avantage si tu manges assez de protéines : une vraie protéine les contient déjà, pour moins cher.', 'No advantage if you eat enough protein: real protein already contains them, for less.', 'Nessun vantaggio se mangi abbastanza proteine: una vera proteina li contiene già, costando meno.'),
    dose: T3('≈ 10 g si tu ne peux pas manger de protéines autour de la séance.', '≈ 10 g if you can’t eat protein around training.', '≈ 10 g se non puoi mangiare proteine attorno all’allenamento.'),
    why: T3('Cas rares (estomac sensible, entraînement à jeun).', 'Rare cases (sensitive stomach, fasted training).', 'Casi rari (stomaco sensibile, allenamento a digiuno).'),
    risk: T3('Peu de risques, surtout du gaspillage d’argent.', 'Few risks, mostly wasted money.', 'Pochi rischi, soprattutto soldi sprecati.') },
  { id: 'bcaa', ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [20, 30], minor: 'ok', avoid: [],
    name: T3('BCAA', 'BCAA', 'BCAA'),
    what: T3('3 acides aminés (leucine, isoleucine, valine) vendus pour le muscle.', '3 amino acids (leucine, isoleucine, valine) sold for muscle.', '3 aminoacidi (leucina, isoleucina, valina) venduti per i muscoli.'),
    gain: T3('Inutiles si tu manges assez de protéines : seuls, ils ne suffisent pas à construire du muscle.', 'Useless if you eat enough protein: alone they can’t build muscle.', 'Inutili se mangi abbastanza proteine: da soli non bastano a costruire muscolo.'),
    dose: T3('Pas recommandé.', 'Not recommended.', 'Non raccomandato.'),
    why: T3('Mieux vaut mettre cet argent dans une vraie protéine ou dans la nourriture.', 'Better spend the money on real protein or food.', 'Meglio spendere i soldi in vere proteine o cibo.'),
    risk: T3('Peu de risques, mais aucun intérêt.', 'Few risks, but no point.', 'Pochi rischi, ma nessuna utilità.') },
  { id: 'glutamine', ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [15, 25], minor: 'ok', avoid: [],
    name: T3('Glutamine', 'Glutamine', 'Glutammina'),
    what: T3('Acide aminé vendu pour la récupération et l’immunité.', 'Amino acid sold for recovery and immunity.', 'Aminoacido venduto per recupero e immunità.'),
    gain: T3('Aucun effet montré sur le muscle ou la récupération chez les personnes en bonne santé.', 'No effect shown on muscle or recovery in healthy people.', 'Nessun effetto dimostrato su muscoli o recupero nelle persone sane.'),
    dose: T3('Pas recommandé.', 'Not recommended.', 'Non raccomandato.'),
    why: T3('Ton alimentation en apporte déjà beaucoup.', 'Your diet already provides plenty.', 'La tua alimentazione ne fornisce già molta.'),
    risk: T3('Peu de risques, mais aucun intérêt.', 'Few risks, but no point.', 'Pochi rischi, ma nessuna utilità.') },
  { id: 'hmb', ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [20, 30], minor: 'ok', avoid: [],
    name: T3('HMB', 'HMB', 'HMB'),
    what: T3('Dérivé de la leucine vendu contre la perte de muscle.', 'Leucine derivative sold against muscle loss.', 'Derivato della leucina venduto contro la perdita muscolare.'),
    gain: T3('Effets faibles ou nuls chez les personnes entraînées ; un peu chez les personnes âgées.', 'Weak or no effect in trained people; some in older adults.', 'Effetti deboli o nulli negli allenati; qualcosa negli anziani.'),
    dose: T3('Pas recommandé pour toi.', 'Not recommended for you.', 'Non raccomandato per te.'),
    why: T3('Les protéines et l’entraînement font bien mieux.', 'Protein and training do far better.', 'Proteine e allenamento funzionano molto meglio.'),
    risk: T3('Peu de risques.', 'Few risks.', 'Pochi rischi.') },
  { id: 'carnitine', ic: 'flame', lvl: 'C', goals: ['fat'], price: [15, 25], minor: 'ok', avoid: [],
    name: T3('L-carnitine', 'L-carnitine', 'L-carnitina'),
    what: T3('Vendue comme « brûle-graisse ».', 'Sold as a “fat burner”.', 'Venduta come “brucia grassi”.'),
    gain: T3('Ne fait pas perdre de gras chez les personnes en bonne santé.', 'Doesn’t cause fat loss in healthy people.', 'Non fa perdere grasso nelle persone sane.'),
    dose: T3('Pas recommandé.', 'Not recommended.', 'Non raccomandato.'),
    why: T3('Pour perdre du gras : un petit déficit de calories et des protéines suffisantes (voir le calculateur).', 'To lose fat: a small calorie deficit and enough protein (see the calculator).', 'Per perdere grasso: un piccolo deficit calorico e proteine sufficienti (vedi il calcolatore).'),
    risk: T3('Peu de risques, mais aucun intérêt.', 'Few risks, but no point.', 'Pochi rischi, ma nessuna utilità.') },
  { id: 'preworkout', ic: 'bolt', lvl: 'D', goals: ['force', 'muscle'], price: [25, 40], minor: 'no', avoid: ['heart', 'preg', 'caffeine', 'meds'],
    name: T3('Pré-workout (mélanges)', 'Pre-workout (blends)', 'Pre-workout (miscele)'),
    what: T3('Mélanges de caféine (souvent très dosée) et d’autres ingrédients.', 'Blends of (often high-dose) caffeine and other ingredients.', 'Miscele di caffeina (spesso molto dosata) e altri ingredienti.'),
    gain: T3('L’effet vient surtout de la caféine. Le reste est souvent sous-dosé ou caché dans des « formules exclusives ».', 'The effect mostly comes from caffeine. The rest is often under-dosed or hidden in “proprietary blends”.', 'L’effetto viene soprattutto dalla caffeina. Il resto è spesso sottodosato o nascosto in “formule esclusive”.'),
    dose: T3('Préfère un café ou une caféine pure en gélule, à dose connue.', 'Prefer coffee or plain caffeine pills at a known dose.', 'Preferisci un caffè o caffeina pura in capsule, a dose nota.'),
    why: T3('À éviter : tu ne sais pas vraiment ce que tu prends.', 'Avoid: you don’t really know what you’re taking.', 'Da evitare: non sai davvero cosa prendi.'),
    risk: T3('Palpitations, insomnie, anxiété ; produits parfois contaminés par des substances interdites (contrôle antidopage positif possible). Déconseillé avant 18 ans.', 'Palpitations, insomnia, anxiety; some products are contaminated with banned substances (possible failed doping test). Not before 18.', 'Palpitazioni, insonnia, ansia; prodotti talvolta contaminati da sostanze vietate (antidoping positivo possibile). Sconsigliato sotto i 18 anni.') },
  { id: 'fatburner', ic: 'flame', lvl: 'D', goals: ['fat'], price: [20, 40], minor: 'no', avoid: ['heart', 'preg', 'caffeine', 'meds'],
    name: T3('Brûleurs de graisse', 'Fat burners', 'Brucia grassi'),
    what: T3('Mélanges de stimulants (synéphrine, caféine, thé vert…) promettant de faire fondre le gras.', 'Stimulant blends (synephrine, caffeine, green tea…) promising to melt fat.', 'Miscele di stimolanti (sinefrina, caffeina, tè verde…) che promettono di sciogliere il grasso.'),
    gain: T3('Effet nul ou minuscule sur la perte de gras.', 'Zero or tiny effect on fat loss.', 'Effetto nullo o minimo sulla perdita di grasso.'),
    dose: T3('À éviter.', 'Avoid.', 'Da evitare.'),
    why: T3('Aucune bonne raison : le déficit calorique fait tout le travail.', 'No good reason: the calorie deficit does all the work.', 'Nessuna buona ragione: il deficit calorico fa tutto il lavoro.'),
    risk: T3('L’ANSES alerte sur les effets cardiaques (synéphrine surtout avec la caféine). Risques pour le cœur, le foie, et contamination possible.', 'ANSES warns about heart effects (synephrine especially with caffeine). Risks to heart and liver, and possible contamination.', 'L’ANSES avverte sugli effetti cardiaci (sinefrina soprattutto con caffeina). Rischi per cuore e fegato, possibile contaminazione.') },
  { id: 'testobooster', ic: 'flame', lvl: 'D', goals: ['muscle', 'force'], price: [25, 40], minor: 'no', avoid: ['meds'],
    name: T3('« Boosters de testostérone »', '“Testosterone boosters”', '“Booster di testosterone”'),
    what: T3('Plantes (tribulus, fenugrec, maca…) vendues pour augmenter la testostérone.', 'Herbs (tribulus, fenugreek, maca…) sold to raise testosterone.', 'Piante (tribulus, fieno greco, maca…) vendute per aumentare il testosterone.'),
    gain: T3('Aucun effet sur le muscle ou la force démontré.', 'No proven effect on muscle or strength.', 'Nessun effetto dimostrato su muscoli o forza.'),
    dose: T3('À éviter.', 'Avoid.', 'Da evitare.'),
    why: T3('Aucune : sommeil, alimentation et entraînement font le vrai travail.', 'None: sleep, food and training do the real work.', 'Nessuna: sonno, alimentazione e allenamento fanno il vero lavoro.'),
    risk: T3('Certains produits contiennent en cachette des hormones ou des substances dopantes, dangereuses surtout à l’adolescence.', 'Some products secretly contain hormones or doping agents, especially dangerous in teens.', 'Alcuni prodotti contengono di nascosto ormoni o sostanze dopanti, pericolose soprattutto negli adolescenti.') },
];
export const SUPP = Object.fromEntries(SUPPS.map(s => [s.id, s]));

// ---- Questionnaire : quels compléments pour moi ? ----
// a = { goals: [...], minor: bool, prot: 'yes'|'some'|'no', diet: 'omni'|'veg'|'vegan', fish: bool, sun: bool (dehors souvent),
//       caf: 'ok'|'sens'|'none', health: ['kidney','heart','preg','meds','thyroid'], budget: 10|30|60|0 (0 = peu importe) }
// Renvoie { yes: [{ id, why }], maybe: [...], no: [...] } ; why = clés de texte (dans i18n) expliquant le choix
export function suppAdvice(a) {
  const yes = [], maybe = [], no = [];
  const g = k => (a.goals || []).includes(k), h = k => (a.health || []).includes(k);
  const put = (list, id, ...why) => list.push({ id, why });
  for (const s of SUPPS) {
    const id = s.id, bad = s.avoid.filter(k => h(k) || (k === 'caffeine' && a.caf === 'sens'));
    if (s.lvl === 'D') { put(no, id, 'whyAvoid'); continue; }
    if (bad.length) { put(no, id, 'whyHealth'); continue; }
    if (a.minor && s.minor === 'no') { put(no, id, 'whyMinor'); continue; }
    switch (id) {
      case 'creatine':
        if (g('muscle') || g('force')) put(a.minor ? maybe : yes, id, a.minor ? 'whyMinorDoc' : 'whyCrea', ...(a.diet !== 'omni' ? ['whyCreaVeg'] : []));
        else if (g('endu')) put(maybe, id, a.minor ? 'whyMinorDoc' : 'whyCreaEndu');
        else put(no, id, 'whyNotGoal');
        break;
      case 'whey': case 'veg_protein': {
        // Whey pour ceux qui mangent des produits laitiers, protéine végétale pour les végétaliens
        if (id === 'whey' && a.diet === 'vegan') { put(no, id, 'whyVeganDairy'); break; }
        if (id === 'veg_protein' && a.diet !== 'vegan') { put(no, id, 'whyWheyInstead'); break; }
        if ((a.prot === 'no' || a.prot === 'some') && (g('muscle') || g('force') || g('fat'))) put(a.prot === 'no' ? yes : maybe, id, 'whyProtShort');
        else put(no, id, a.prot === 'yes' ? 'whyProtOk' : 'whyNotGoal');
        break;
      }
      case 'casein': put(no, id, 'whyCasein'); break;
      case 'caffeine':
        if (a.caf === 'none') put(no, id, 'whyNoCaf');
        else if (g('force') || g('endu') || g('muscle')) put(maybe, id, 'whyCaf');
        else put(no, id, 'whyNotGoal');
        break;
      case 'beta_alanine': case 'nitrate': case 'bicarb':
        put(g('endu') ? maybe : no, id, g('endu') ? 'whyEndu' : 'whyLiftOnly');
        break;
      case 'electrolytes':
        put(g('endu') ? maybe : no, id, g('endu') ? 'whyElec' : 'whyWater');
        break;
      case 'vitd':
        if (!a.sun) put(a.minor ? maybe : yes, id, 'whySun', 'whyTest');
        else put(maybe, id, 'whyWinter');
        break;
      case 'omega3':
        put(a.fish ? no : maybe, id, a.fish ? 'whyFishOk' : 'whyFish');
        break;
      case 'b12':
        put(a.diet === 'vegan' ? yes : a.diet === 'veg' ? maybe : no, id, a.diet === 'omni' ? 'whyB12Omni' : 'whyB12');
        break;
      case 'iron':
        put(a.diet !== 'omni' || a.sex === 'f' ? maybe : no, id, a.diet !== 'omni' || a.sex === 'f' ? 'whyIron' : 'whyTestOnly');
        break;
      case 'collagen':
        put(g('joint') ? maybe : no, id, g('joint') ? 'whyJoint' : 'whyNotGoal');
        break;
      case 'tart_cherry':
        put(g('sleep') || g('joint') ? maybe : no, id, g('sleep') || g('joint') ? 'whyCherry' : 'whyNotGoal');
        break;
      case 'melatonin':
        put(g('sleep') ? maybe : no, id, g('sleep') ? 'whyMelat' : 'whyNotGoal');
        break;
      case 'multivit':
        put(a.diet === 'vegan' || (a.prot === 'no' && g('fat')) ? maybe : no, id, 'whyMulti');
        break;
      default:
        put(no, id, s.lvl === 'C' ? 'whyWeak' : 'whyNotGoal');
    }
  }
  // Budget : les conseillés trop chers passent en « à voir » (les moins chers d'abord)
  const cost = x => SUPP[x.id].price[0];
  yes.sort((x, y) => cost(x) - cost(y)); maybe.sort((x, y) => cost(x) - cost(y));
  if (a.budget > 0) {
    let sum = 0;
    for (let i = 0; i < yes.length; i++) {
      sum += cost(yes[i]);
      if (sum > a.budget) { const [x] = yes.splice(i, 1); x.why.push('whyBudget'); maybe.unshift(x); sum -= cost(x); i--; }
    }
  }
  return { yes, maybe, no };
}
// Coût mensuel [min, max] d'une liste
export const monthCost = list => list.reduce((s, x) => [s[0] + SUPP[x.id].price[0], s[1] + SUPP[x.id].price[1]], [0, 0]);
