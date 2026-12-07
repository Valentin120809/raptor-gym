// v1.19, revu en v1.22 : guide des compléments alimentaires, rangés du plus utile au moins utile pour la plupart des gens.
// tier : 1 = utile à beaucoup de monde (si…), 2 = utile dans des cas précis, 3 = inutile ou à éviter.
// when = « quand en prendre » (affiché en premier) ; lvl = niveau de preuve (cadre ABCD de l'AIS) :
// A = prouvé dans certaines situations, B = prometteur, C = peu de preuves, D = à éviter (risques, dopage, inefficace).
// v1.22 : retirés car trop « niche » (compétition d'endurance) : bicarbonate de sodium, jus de betterave, jus de cerise, ashwagandha.
// Prix = repère moyen en France en 2026 pour un mois à la dose habituelle (relevés Decathlon / comparatifs, déc. 2026).
// Sources principales : AIS Sports Supplement Framework ; ISSN (créatine 2017, caféine 2021, bêta-alanine 2015 ;
// pré-workouts : Harty et al. 2018, Jagim et al. 2019) ; EFSA (limites caféine, vitamine D, zinc, magnésium : 250 mg/j en complément,
// apport conseillé 350/300 mg/j) ; SU.VI.MAX (apports en magnésium souvent insuffisants en France) ; ANSES (compléments pour
// sportifs 2016 et 2024, mélatonine 2018, synéphrine) ; Académie américaine de pédiatrie (moins de 18 ans).
const T3 = (fr, en, it) => ({ fr, en, it });

// goals : muscle, force, endu, fat, health, sleep, joint ; minor : 'no' (déconseillé avant 18 ans), 'doc' (avis médical), 'ok'
// avoid : situations où il faut s'en passer (kidney, heart, preg, meds, caffeine, thyroid)
export const SUPPS = [
  { id: 'whey', tier: 1, ic: 'muscle', lvl: 'A', goals: ['muscle', 'force', 'fat'], price: [20, 40], minor: 'ok', avoid: [],
    name: T3('Whey (protéine de lait en poudre)', 'Whey (milk protein powder)', 'Whey (proteine del latte in polvere)'),
    when: T3('Si tu n’arrives pas à manger assez de protéines (objectif du calculateur) avec la nourriture.', 'If you can’t eat enough protein (calculator target) from food.', 'Se non riesci a mangiare abbastanza proteine (obiettivo del calcolatore) col cibo.'),
    what: T3('Des protéines pratiques, comme un aliment : un shaker = l’équivalent d’un steak.', 'Convenient protein, like a food: one shake ≈ one steak.', 'Proteine pratiche, come un alimento: uno shaker ≈ una bistecca.'),
    gain: T3('Aucun effet magique : elle aide seulement à atteindre tes protéines du jour, ce qui compte pour prendre ou garder du muscle.', 'No magic: it only helps you hit your daily protein, which matters to build or keep muscle.', 'Niente di magico: aiuta solo a raggiungere le proteine del giorno, che contano per costruire o mantenere muscolo.'),
    dose: T3('20 à 40 g quand ton alimentation ne suffit pas (après la séance ou à un repas trop léger).', '20–40 g when your diet falls short (after training or with a light meal).', '20-40 g quando l’alimentazione non basta (dopo l’allenamento o con un pasto leggero).'),
    risk: T3('Ballonnements si tu digères mal le lactose (prends une « isolate »). Allergie au lait : à éviter. Coûte plus cher que des œufs, du skyr ou du poulet.', 'Bloating if you handle lactose poorly (choose an isolate). Milk allergy: avoid. Pricier than eggs, skyr or chicken.', 'Gonfiore se digerisci male il lattosio (scegli un isolato). Allergia al latte: evitare. Costa più di uova, skyr o pollo.') },
  { id: 'creatine', tier: 1, ic: 'bolt', lvl: 'A', goals: ['muscle', 'force', 'endu'], price: [4, 10], minor: 'doc', avoid: ['kidney'],
    name: T3('Créatine monohydrate', 'Creatine monohydrate', 'Creatina monoidrato'),
    when: T3('Si tu fais de la muscu ou des sprints et veux un peu plus de force et de reps. Encore plus utile si tu manges peu de viande ou de poisson.', 'If you lift or sprint and want a bit more strength and reps. Even more useful if you eat little meat or fish.', 'Se fai pesi o scatti e vuoi un po’ più di forza e ripetizioni. Ancora più utile se mangi poca carne o pesce.'),
    what: T3('Recharge plus vite l’énergie des efforts courts et intenses (séries de muscu, sprints).', 'Refuels energy faster for short, intense efforts (sets, sprints).', 'Ricarica più in fretta l’energia degli sforzi brevi e intensi (serie, scatti).'),
    gain: T3('Un peu plus de force et 1 à 2 reps de plus par série ; en moyenne environ 1 kg de masse maigre en plus en quelques semaines (en partie de l’eau dans le muscle). C’est le complément le plus étudié.', 'A bit more strength and 1–2 more reps per set; on average about 1 kg more lean mass within weeks (partly water inside the muscle). The most studied supplement.', 'Un po’ più di forza e 1-2 ripetizioni in più per serie; in media circa 1 kg di massa magra in più in poche settimane (in parte acqua nel muscolo). L’integratore più studiato.'),
    dose: T3('3 à 5 g par jour, tous les jours, à n’importe quelle heure. Pas besoin de « charge ».', '3–5 g a day, every day, any time. No loading needed.', '3-5 g al giorno, tutti i giorni, a qualsiasi ora. Nessun carico necessario.'),
    risk: T3('+1 à 2 kg sur la balance (eau). Gêne digestive si grosse dose d’un coup. À éviter en cas de maladie des reins. Aucun effet néfaste montré chez l’adulte en bonne santé. Prends de la monohydrate (label Creapure® = très pure), pas les formes « améliorées » plus chères.', '+1–2 kg on the scale (water). Stomach upset with big single doses. Avoid with kidney disease. No harm shown in healthy adults. Take monohydrate (Creapure® = very pure), not pricier “advanced” forms.', '+1-2 kg sulla bilancia (acqua). Fastidi digestivi con dosi grandi in una volta. Da evitare con malattie renali. Nessun danno dimostrato negli adulti sani. Prendi la monoidrato (Creapure® = molto pura), non le forme “avanzate” più care.') },
  { id: 'vitd', tier: 1, ic: 'sun', lvl: 'A', goals: ['health'], price: [2, 5], minor: 'doc', avoid: [],
    name: T3('Vitamine D', 'Vitamin D', 'Vitamina D'),
    when: T3('Si tu sors peu en journée, surtout d’octobre à mars, ou si une prise de sang montre un manque.', 'If you rarely get daylight, especially October to March, or a blood test shows you’re low.', 'Se stai poco all’aperto di giorno, soprattutto da ottobre a marzo, o se un esame mostra una carenza.'),
    what: T3('Os, muscles et défenses immunitaires ; fabriquée par la peau au soleil.', 'Bones, muscles and immunity; made by your skin in sunlight.', 'Ossa, muscoli e difese immunitarie; prodotta dalla pelle al sole.'),
    gain: T3('Aucun gain si tu n’en manques pas. En cas de manque (fréquent en hiver en France), corriger améliore la santé osseuse et peut aider la fonction musculaire.', 'No gain if you’re not low. If deficient (common in French winters), correcting it helps bones and may help muscle function.', 'Nessun guadagno se non sei carente. In caso di carenza (frequente d’inverno), correggerla aiuta le ossa e forse i muscoli.'),
    dose: T3('Souvent 1 000 à 2 000 UI par jour en hiver ; l’idéal est un dosage sanguin et l’avis d’un médecin. Ne dépasse pas 4 000 UI par jour sans suivi.', 'Often 1,000–2,000 IU a day in winter; ideally a blood test and a doctor’s advice. Don’t exceed 4,000 IU a day unsupervised.', 'Spesso 1.000-2.000 UI al giorno d’inverno; meglio un esame del sangue e il parere del medico. Non superare 4.000 UI al giorno senza controllo.'),
    risk: T3('Le surdosage est réel (calcium trop haut) : pas de grosses doses « au cas où ». Attention aux cumuls avec d’autres produits qui en contiennent.', 'Overdose is real (too much calcium): no big doses “just in case”. Watch for stacking with other products containing it.', 'Il sovradosaggio esiste (calcio troppo alto): niente dosi alte “per sicurezza”. Attenzione ai cumuli con altri prodotti.') },
  { id: 'magnesium', tier: 1, ic: 'drop', lvl: 'A', goals: ['health', 'sleep'], price: [5, 10], minor: 'ok', avoid: ['kidney'],
    name: T3('Magnésium', 'Magnesium', 'Magnesio'),
    when: T3('Si tu manges peu d’oléagineux (amandes, noix), de légumineuses, de céréales complètes, de légumes verts ou de chocolat noir : c’est le cas de beaucoup de gens.', 'If you eat few nuts, legumes, whole grains, leafy greens or dark chocolate: that’s the case for many people.', 'Se mangi poca frutta secca, legumi, cereali integrali, verdure verdi o cioccolato fondente: è il caso di molte persone.'),
    what: T3('Minéral indispensable aux muscles, aux nerfs, au sommeil et à l’énergie (plus de 300 réactions du corps).', 'Essential mineral for muscles, nerves, sleep and energy (over 300 reactions in the body).', 'Minerale indispensabile per muscoli, nervi, sonno ed energia (oltre 300 reazioni nel corpo).'),
    gain: T3('Si tu en manques, combler le manque compte vraiment (fatigue, crampes, sommeil, récupération). Si ton alimentation en apporte déjà assez, en rajouter ne rend pas plus fort. Repère : environ 350 mg par jour pour un homme, 300 mg pour une femme (EFSA).', 'If you’re low, fixing it really matters (fatigue, cramps, sleep, recovery). If your diet already covers it, more won’t make you stronger. Guide: about 350 mg a day for men, 300 mg for women (EFSA).', 'Se ne sei carente, colmare la carenza conta davvero (stanchezza, crampi, sonno, recupero). Se la tua alimentazione ne fornisce già abbastanza, aggiungerne non ti rende più forte. Riferimento: circa 350 mg al giorno per un uomo, 300 mg per una donna (EFSA).'),
    dose: T3('150 à 250 mg par jour en complément, le soir (pas plus de 250 mg : limite de l’EFSA). Formes bien absorbées : bisglycinate ou citrate ; évite l’oxyde (mal absorbé, laxatif).', '150–250 mg a day as a supplement, in the evening (no more than 250 mg: EFSA limit). Well-absorbed forms: bisglycinate or citrate; avoid oxide (poorly absorbed, laxative).', '150-250 mg al giorno come integratore, la sera (non più di 250 mg: limite EFSA). Forme ben assorbite: bisglicinato o citrato; evita l’ossido (poco assorbito, lassativo).'),
    risk: T3('Diarrhée au-delà de 250 mg en complément. À éviter si tes reins fonctionnent mal. Commence par la nourriture : une poignée d’amandes, des lentilles, du pain complet ou un carré de chocolat noir en apportent déjà.', 'Diarrhea above 250 mg as a supplement. Avoid with poor kidney function. Start with food: a handful of almonds, lentils, wholemeal bread or a square of dark chocolate already provide some.', 'Diarrea oltre 250 mg come integratore. Da evitare se i reni funzionano male. Inizia dal cibo: una manciata di mandorle, lenticchie, pane integrale o un quadratino di cioccolato fondente ne forniscono già.') },
  { id: 'omega3', tier: 1, ic: 'drop', lvl: 'B', goals: ['health', 'joint'], price: [8, 15], minor: 'ok', avoid: ['meds'],
    name: T3('Oméga-3 (huile de poisson ou d’algues)', 'Omega-3 (fish or algae oil)', 'Omega-3 (olio di pesce o di alghe)'),
    when: T3('Si tu manges du poisson gras (saumon, sardine, maquereau) moins d’une fois par semaine.', 'If you eat oily fish (salmon, sardines, mackerel) less than once a week.', 'Se mangi pesce grasso (salmone, sardine, sgombro) meno di una volta a settimana.'),
    what: T3('Graisses utiles au cœur et au cerveau (EPA, DHA).', 'Fats good for the heart and brain (EPA, DHA).', 'Grassi utili per cuore e cervello (EPA, DHA).'),
    gain: T3('Bénéfices santé surtout si tu ne manges pas de poisson gras. Effet sur le muscle ou les courbatures : pas clair.', 'Health benefits mainly if you don’t eat oily fish. Effect on muscle or soreness: unclear.', 'Benefici per la salute soprattutto se non mangi pesce grasso. Effetto su muscoli o indolenzimento: incerto.'),
    dose: T3('250 mg à 1 g d’EPA + DHA par jour. Version algues pour les végétaliens.', '250 mg–1 g of EPA + DHA a day. Algae version for vegans.', '250 mg-1 g di EPA + DHA al giorno. Versione alghe per i vegani.'),
    risk: T3('Renvois de poisson. Demande à un médecin si tu prends des anticoagulants. Manger du poisson gras 1 à 2 fois par semaine fait mieux et moins cher.', 'Fishy burps. Ask a doctor if you take blood thinners. Eating oily fish 1–2 times a week is better and cheaper.', 'Rigurgiti di pesce. Chiedi al medico se prendi anticoagulanti. Mangiare pesce grasso 1-2 volte a settimana è meglio e costa meno.') },
  { id: 'caffeine', tier: 1, ic: 'bolt', lvl: 'A', goals: ['force', 'endu', 'muscle'], price: [3, 8], minor: 'no', avoid: ['heart', 'preg', 'caffeine'],
    name: T3('Caféine', 'Caffeine', 'Caffeina'),
    when: T3('Si tu veux un coup de boost avant une séance dure et que tu la supportes bien (un café suffit).', 'If you want a boost before a hard session and handle it well (a coffee is enough).', 'Se vuoi una spinta prima di una seduta dura e la tolleri bene (basta un caffè).'),
    what: T3('Réduit la sensation d’effort et de fatigue.', 'Lowers perceived effort and fatigue.', 'Riduce la sensazione di sforzo e fatica.'),
    gain: T3('Quelques % de performance en endurance, un petit plus en force et en répétitions. Un café fait déjà le travail.', 'A few % better endurance, a small boost in strength and reps. A coffee already does the job.', 'Qualche % in più di resistenza, un piccolo aiuto su forza e ripetizioni. Un caffè basta già.'),
    dose: T3('3 mg par kg (≈ 200 mg pour 70 kg) 30 à 60 min avant. Maximum 400 mg par jour pour un adulte, 200 mg d’un coup.', '3 mg per kg (≈ 200 mg at 70 kg) 30–60 min before. Max 400 mg a day for adults, 200 mg at once.', '3 mg per kg (≈ 200 mg a 70 kg) 30-60 min prima. Massimo 400 mg al giorno per un adulto, 200 mg in una volta.'),
    risk: T3('Sommeil abîmé si prise moins de 6 h avant de dormir, nervosité, cœur qui s’emballe. À éviter : problème cardiaque ou de tension, grossesse (200 mg max), moins de 18 ans. Jamais de caféine en poudre pure (surdose facile).', 'Poor sleep if taken within 6 h of bedtime, jitters, racing heart. Avoid with heart or blood-pressure problems, pregnancy (200 mg max), under 18. Never pure caffeine powder (easy overdose).', 'Sonno disturbato se presa meno di 6 h prima di dormire, nervosismo, cuore accelerato. Da evitare con problemi cardiaci o di pressione, gravidanza (max 200 mg), sotto i 18 anni. Mai caffeina in polvere pura (sovradosaggio facile).') },
  { id: 'veg_protein', tier: 2, ic: 'muscle', lvl: 'A', goals: ['muscle', 'force', 'fat'], price: [20, 35], minor: 'ok', avoid: [],
    name: T3('Protéine végétale (pois, riz…)', 'Plant protein (pea, rice…)', 'Proteine vegetali (pisello, riso…)'),
    when: T3('Si tu manques de protéines et que tu ne manges pas de produits laitiers (végétalien, lait qui passe mal).', 'If you’re short on protein and skip dairy (vegan, dairy disagrees with you).', 'Se ti mancano proteine e non mangi latticini (vegano, il latte non ti va bene).'),
    what: T3('La même chose que la whey, sans produit laitier.', 'Same as whey, dairy-free.', 'Come la whey, senza latticini.'),
    gain: T3('Aide à atteindre tes protéines quand tu ne manges pas de produits animaux. Un mélange pois + riz est plus complet.', 'Helps hit your protein when you skip animal foods. A pea + rice blend is more complete.', 'Aiuta a raggiungere le proteine senza prodotti animali. Un mix pisello + riso è più completo.'),
    dose: T3('25 à 40 g quand l’alimentation ne suffit pas.', '25–40 g when your diet falls short.', '25-40 g quando l’alimentazione non basta.'),
    risk: T3('Goût plus terreux. Choisis une marque testée (métaux lourds possibles dans certaines poudres de riz).', 'Earthier taste. Pick a tested brand (some rice powders can contain heavy metals).', 'Gusto più terroso. Scegli una marca testata (alcune polveri di riso possono contenere metalli pesanti).') },
  { id: 'preworkout', tier: 2, ic: 'bolt', lvl: 'B', goals: ['force', 'muscle'], price: [25, 40], minor: 'no', avoid: ['heart', 'preg', 'caffeine', 'meds'],
    name: T3('Pré-workout', 'Pre-workout', 'Pre-workout'),
    when: T3('Si tu veux un boost avant la séance et que la caféine te va bien : choisis une étiquette qui donne la dose de chaque ingrédient.', 'If you want a pre-session boost and caffeine suits you: pick a label that lists every ingredient’s dose.', 'Se vuoi una spinta prima della seduta e la caffeina ti va bene: scegli un’etichetta che indica la dose di ogni ingrediente.'),
    what: T3('Mélange pris avant la séance : surtout de la caféine, souvent avec de la citrulline, de la bêta-alanine ou de la créatine.', 'A blend taken before training: mostly caffeine, often with citrulline, beta-alanine or creatine.', 'Miscela presa prima dell’allenamento: soprattutto caffeina, spesso con citrullina, beta-alanina o creatina.'),
    gain: T3('Ça marche : plus d’énergie, de concentration et quelques reps en plus sur le moment (études sur ces mélanges). L’effet vient surtout de la caféine, donc un café fait presque pareil pour moins cher.', 'It works: more energy, focus and a few extra reps on the day (studies on these blends). The effect mostly comes from caffeine, so a coffee does nearly the same for less.', 'Funziona: più energia, concentrazione e qualche ripetizione in più sul momento (studi su queste miscele). L’effetto viene soprattutto dalla caffeina, quindi un caffè fa quasi lo stesso costando meno.'),
    dose: T3('1 dose 20 à 30 min avant, en commençant par une demi-dose. Vise 200 mg de caféine maximum par prise, pas après 16 h.', '1 serving 20–30 min before, starting with half. Aim for 200 mg of caffeine max per serving, not after 4 pm.', '1 dose 20-30 min prima, iniziando con mezza dose. Massimo 200 mg di caffeina per dose, non dopo le 16.'),
    risk: T3('Certains en mettent jusqu’à 400–600 mg de caféine par dose : palpitations, nervosité, mauvais sommeil. Fuis les « formules exclusives » (doses cachées) et les marques inconnues (produits interdits retrouvés dans certains). Compte la caféine du reste de ta journée. Déconseillé avant 18 ans, avec un problème de cœur ou de tension, enceinte.', 'Some pack 400–600 mg of caffeine per serving: palpitations, jitters, poor sleep. Avoid “proprietary blends” (hidden doses) and unknown brands (banned substances found in some). Count the rest of your day’s caffeine. Not before 18, with heart or blood-pressure problems, or pregnant.', 'Alcuni arrivano a 400-600 mg di caffeina per dose: palpitazioni, nervosismo, sonno scarso. Evita le “formule esclusive” (dosi nascoste) e le marche sconosciute (sostanze vietate trovate in alcune). Conta la caffeina del resto della giornata. Sconsigliato sotto i 18 anni, con problemi di cuore o pressione, in gravidanza.') },
  { id: 'b12', tier: 2, ic: 'drop', lvl: 'A', goals: ['health'], price: [2, 5], minor: 'ok', avoid: [],
    name: T3('Vitamine B12', 'Vitamin B12', 'Vitamina B12'),
    when: T3('Si tu es végétalien (obligatoire) ou végétarien (à surveiller).', 'If you’re vegan (a must) or vegetarian (worth checking).', 'Se sei vegano (obbligatoria) o vegetariano (da controllare).'),
    what: T3('Indispensable au sang et aux nerfs ; on la trouve seulement dans les produits animaux.', 'Essential for blood and nerves; only found in animal foods.', 'Indispensabile per sangue e nervi; si trova solo nei prodotti animali.'),
    gain: T3('Évite une carence grave (fatigue, anémie, nerfs) chez les végétaliens.', 'Prevents a serious deficiency (fatigue, anemia, nerves) in vegans.', 'Evita una carenza grave (stanchezza, anemia, nervi) nei vegani.'),
    dose: T3('Par exemple 10 µg par jour ou 2 000 µg une fois par semaine (repère de la Vegan Society).', 'For example 10 µg a day or 2,000 µg once a week (Vegan Society guide).', 'Per esempio 10 µg al giorno o 2.000 µg una volta a settimana (indicazione Vegan Society).'),
    risk: T3('Très sûre aux doses habituelles.', 'Very safe at usual doses.', 'Molto sicura alle dosi abituali.') },
  { id: 'iron', tier: 2, ic: 'drop', lvl: 'A', goals: ['health', 'endu'], price: [3, 8], minor: 'doc', avoid: [],
    name: T3('Fer', 'Iron', 'Ferro'),
    when: T3('Seulement si une prise de sang montre un manque (fatigue inhabituelle, règles abondantes, alimentation végétale).', 'Only if a blood test shows you’re low (unusual fatigue, heavy periods, plant-based diet).', 'Solo se un esame del sangue mostra una carenza (stanchezza insolita, mestruazioni abbondanti, dieta vegetale).'),
    what: T3('Transporte l’oxygène dans le sang.', 'Carries oxygen in the blood.', 'Trasporta l’ossigeno nel sangue.'),
    gain: T3('Seulement en cas de carence prouvée par une prise de sang : là, l’énergie et l’endurance remontent nettement.', 'Only with a deficiency proven by a blood test: then energy and endurance clearly improve.', 'Solo con una carenza provata da un esame del sangue: allora energia e resistenza migliorano nettamente.'),
    dose: T3('Celle prescrite par le médecin après analyse.', 'As prescribed by a doctor after testing.', 'Quella prescritta dal medico dopo le analisi.'),
    risk: T3('Jamais « au cas où » : l’excès de fer est toxique. Constipation, maux de ventre.', 'Never “just in case”: excess iron is toxic. Constipation, stomach pain.', 'Mai “per sicurezza”: il ferro in eccesso è tossico. Stitichezza, mal di pancia.') },
  { id: 'zinc', tier: 2, ic: 'drop', lvl: 'C', goals: ['health'], price: [3, 6], minor: 'ok', avoid: [],
    name: T3('Zinc (et ZMA)', 'Zinc (and ZMA)', 'Zinco (e ZMA)'),
    when: T3('Si tu manges peu de viande, de fruits de mer et de graines (végétalien), ou si une prise de sang montre un manque.', 'If you eat little meat, seafood and seeds (vegan), or a blood test shows you’re low.', 'Se mangi poca carne, frutti di mare e semi (vegano), o se un esame mostra una carenza.'),
    what: T3('Minéral de l’immunité ; le ZMA est un mélange zinc + magnésium + B6 vendu pour la testostérone.', 'Immune mineral; ZMA is a zinc + magnesium + B6 mix sold for testosterone.', 'Minerale dell’immunità; lo ZMA è un mix zinco + magnesio + B6 venduto per il testosterone.'),
    gain: T3('Si tu en manques (fréquent chez les végétaliens), combler le manque aide l’immunité et la peau. Sinon, aucun effet sur la testostérone ou le muscle, malgré la pub du ZMA.', 'If you’re low (common in vegans), fixing it helps immunity and skin. Otherwise, no effect on testosterone or muscle, despite ZMA marketing.', 'Se ne sei carente (frequente nei vegani), colmare la carenza aiuta difese e pelle. Altrimenti nessun effetto su testosterone o muscoli, nonostante la pubblicità dello ZMA.'),
    dose: T3('Si carence : selon le médecin. Ne dépasse pas 25 mg par jour au long cours.', 'If deficient: per your doctor. Don’t exceed 25 mg a day long-term.', 'Se carente: secondo il medico. Non superare 25 mg al giorno a lungo.'),
    risk: T3('Trop de zinc fait baisser le cuivre et l’immunité. Nausées.', 'Too much zinc lowers copper and immunity. Nausea.', 'Troppo zinco abbassa il rame e le difese. Nausea.') },
  { id: 'electrolytes', tier: 2, ic: 'wave', lvl: 'A', goals: ['endu'], price: [5, 15], minor: 'ok', avoid: [],
    name: T3('Électrolytes / boisson d’effort', 'Electrolytes / sports drink', 'Elettroliti / bevanda sportiva'),
    when: T3('Si tu fais du cardio de plus d’1 h ou que tu transpires beaucoup par forte chaleur. Pour 1 h de muscu, l’eau suffit.', 'If you do over 1 h of cardio or sweat a lot in heat. For 1 h of lifting, water is enough.', 'Se fai più di 1 h di cardio o sudi molto col caldo. Per 1 h di pesi basta l’acqua.'),
    what: T3('Remplacent l’eau, le sel et le sucre perdus pendant les longs efforts.', 'Replace water, salt and sugar lost in long efforts.', 'Reintegrano acqua, sale e zuccheri persi negli sforzi lunghi.'),
    gain: T3('Évite la baisse de performance due à la déshydratation au-delà d’1 h d’effort ou par forte chaleur.', 'Prevents dehydration-related drops beyond 1 h of effort or in heat.', 'Evita il calo dovuto alla disidratazione oltre 1 h di sforzo o con il caldo.'),
    dose: T3('Selon l’étiquette, pendant ou après les efforts longs.', 'Per label, during or after long efforts.', 'Secondo l’etichetta, durante o dopo gli sforzi lunghi.'),
    risk: T3('Sucre en plus si tu n’en as pas besoin. Sinon sans risque à dose normale.', 'Extra sugar if you don’t need it. Otherwise safe at normal doses.', 'Zucchero in più se non serve. Altrimenti sicuro a dosi normali.') },
  { id: 'multivit', tier: 2, ic: 'drop', lvl: 'B', goals: ['health'], price: [5, 15], minor: 'ok', avoid: [],
    name: T3('Multivitamines', 'Multivitamins', 'Multivitaminici'),
    when: T3('Si ton alimentation est très limitée (régime strict, peu de fruits et légumes).', 'If your diet is very limited (strict diet, few fruits and vegetables).', 'Se la tua alimentazione è molto limitata (dieta rigida, poca frutta e verdura).'),
    what: T3('Un peu de tout, en assurance.', 'A bit of everything, as insurance.', 'Un po’ di tutto, come assicurazione.'),
    gain: T3('Aucun gain de performance si tu manges varié. Peut dépanner pendant un régime très restreint.', 'No performance gain if you eat varied foods. Can help during a very restricted diet.', 'Nessun guadagno se mangi vario. Può aiutare durante una dieta molto restrittiva.'),
    dose: T3('1 par jour, aux doses proches des apports conseillés (évite les « méga-doses »).', '1 a day, at doses near recommended intakes (avoid “mega-doses”).', '1 al giorno, a dosi vicine a quelle raccomandate (evita le “mega-dosi”).'),
    risk: T3('Cumuls avec d’autres compléments (vitamine D, fer, zinc). Ne remplace pas les fruits et légumes.', 'Stacking with other supplements (vitamin D, iron, zinc). Doesn’t replace fruit and vegetables.', 'Cumuli con altri integratori (vitamina D, ferro, zinco). Non sostituisce frutta e verdura.') },
  { id: 'collagen', tier: 2, ic: 'joint', lvl: 'B', goals: ['joint'], price: [15, 25], minor: 'ok', avoid: [],
    name: T3('Collagène (+ vitamine C)', 'Collagen (+ vitamin C)', 'Collagene (+ vitamina C)'),
    when: T3('Si tu reviens d’une douleur de tendon, en plus de la rééducation.', 'If you’re coming back from tendon pain, on top of rehab.', 'Se stai recuperando da un dolore al tendine, oltre alla riabilitazione.'),
    what: T3('Apporte les briques des tendons et ligaments.', 'Provides the building blocks of tendons and ligaments.', 'Fornisce i mattoni di tendini e legamenti.'),
    gain: T3('Pistes prometteuses pour les tendons quand il est pris avant un exercice qui les sollicite ; preuves encore limitées. Aucun effet sur le muscle.', 'Promising for tendons when taken before tendon-loading exercise; evidence still limited. No effect on muscle.', 'Promettente per i tendini se preso prima di esercizi che li sollecitano; prove ancora limitate. Nessun effetto sul muscolo.'),
    dose: T3('10 à 15 g avec ≈ 50 mg de vitamine C, 30 à 60 min avant l’exercice.', '10–15 g with ≈ 50 mg vitamin C, 30–60 min before exercise.', '10-15 g con ≈ 50 mg di vitamina C, 30-60 min prima dell’esercizio.'),
    risk: T3('Peu de risques. Ne compte pas comme une vraie source de protéines pour le muscle.', 'Few risks. Doesn’t count as real protein for muscle.', 'Pochi rischi. Non conta come vera fonte di proteine per il muscolo.') },
  { id: 'beta_alanine', tier: 2, ic: 'wave', lvl: 'A', goals: ['endu'], price: [8, 15], minor: 'no', avoid: [],
    name: T3('Bêta-alanine', 'Beta-alanine', 'Beta-alanina'),
    when: T3('Si tu fais des efforts intenses de 1 à 4 min (circuits, séries très longues, sports de combat).', 'If you do intense 1–4 min efforts (circuits, very long sets, combat sports).', 'Se fai sforzi intensi di 1-4 min (circuiti, serie molto lunghe, sport da combattimento).'),
    what: T3('Retarde la « brûlure » musculaire des efforts de 1 à 4 minutes.', 'Delays the muscle “burn” of 1–4 minute efforts.', 'Ritarda il “bruciore” muscolare degli sforzi da 1 a 4 minuti.'),
    gain: T3('Quelques % sur les efforts intenses de 1 à 4 min (circuits, 400 m, séries très longues). Peu d’effet sur la muscu classique.', 'A few % on intense 1–4 min efforts (circuits, 400 m, very long sets). Little effect on regular lifting.', 'Qualche % sugli sforzi intensi di 1-4 min (circuiti, 400 m, serie molto lunghe). Poco effetto sui pesi classici.'),
    dose: T3('4 à 6 g par jour en plusieurs prises, pendant au moins 4 semaines.', '4–6 g a day in split doses, for at least 4 weeks.', '4-6 g al giorno in più dosi, per almeno 4 settimane.'),
    risk: T3('Fourmillements sur la peau (sans danger) : prends de petites doses. Pas assez de recul chez les moins de 18 ans.', 'Skin tingling (harmless): take small doses. Not enough data under 18.', 'Formicolio sulla pelle (innocuo): prendi piccole dosi. Pochi dati sotto i 18 anni.') },
  { id: 'melatonin', tier: 2, ic: 'moon', lvl: 'B', goals: ['sleep'], price: [3, 8], minor: 'no', avoid: ['preg', 'meds'],
    name: T3('Mélatonine', 'Melatonin', 'Melatonina'),
    when: T3('Seulement pour un décalage horaire, sur quelques jours.', 'Only for jet lag, for a few days.', 'Solo per il jet lag, per qualche giorno.'),
    what: T3('Hormone qui règle l’horloge du sommeil.', 'Hormone that sets your sleep clock.', 'Ormone che regola l’orologio del sonno.'),
    gain: T3('Aide surtout à s’endormir après un décalage horaire ; effet faible sur l’insomnie habituelle.', 'Mostly helps fall asleep after jet lag; weak effect on regular insomnia.', 'Aiuta soprattutto ad addormentarsi dopo il jet lag; effetto debole sull’insonnia abituale.'),
    dose: T3('0,5 à 1 mg, 30 min avant de dormir, sur une courte période.', '0.5–1 mg, 30 min before bed, short-term.', '0,5-1 mg, 30 min prima di dormire, per breve tempo.'),
    risk: T3('L’ANSES la déconseille aux enfants et ados, aux femmes enceintes ou qui allaitent, en cas de maladie inflammatoire ou auto-immune et avec certains médicaments. Somnolence : ne conduis pas après.', 'ANSES advises against it for children and teens, pregnant or breastfeeding women, inflammatory or autoimmune diseases and with some medicines. Drowsiness: don’t drive after.', 'L’ANSES la sconsiglia a bambini e adolescenti, donne in gravidanza o allattamento, malattie infiammatorie o autoimmuni e con alcuni farmaci. Sonnolenza: non guidare dopo.') },
  { id: 'casein', tier: 2, ic: 'moon', lvl: 'A', goals: ['muscle'], price: [25, 40], minor: 'ok', avoid: [],
    name: T3('Caséine', 'Casein', 'Caseina'),
    when: T3('Si tu manques de protéines le soir. Un fromage blanc ou un skyr fait exactement pareil.', 'If you’re short on protein in the evening. Cottage cheese or skyr does exactly the same.', 'Se ti mancano proteine la sera. Uno yogurt greco o skyr fa esattamente lo stesso.'),
    what: T3('Protéine de lait qui se digère lentement.', 'Slow-digesting milk protein.', 'Proteina del latte a digestione lenta.'),
    gain: T3('Pas mieux que la whey sur la journée ; parfois prise le soir. Un fromage blanc ou un skyr fait exactement pareil.', 'No better than whey over the day; sometimes taken at night. Cottage cheese or skyr does the same.', 'Non meglio della whey sulla giornata; a volte presa la sera. Uno yogurt greco o skyr fa lo stesso.'),
    dose: T3('30 à 40 g le soir si tu manques de protéines.', '30–40 g in the evening if short on protein.', '30-40 g la sera se ti mancano proteine.'),
    risk: T3('Même chose que la whey (lactose, allergie au lait).', 'Same as whey (lactose, milk allergy).', 'Come la whey (lattosio, allergia al latte).') },
  { id: 'gainer', tier: 2, ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [30, 60], minor: 'ok', avoid: [],
    name: T3('Gainer', 'Mass gainer', 'Gainer'),
    when: T3('Seulement si tu n’arrives vraiment pas à manger assez pour prendre du poids.', 'Only if you truly can’t eat enough to gain weight.', 'Solo se davvero non riesci a mangiare abbastanza per prendere peso.'),
    what: T3('Poudre de sucres + protéines pour prendre du poids.', 'Sugar + protein powder to gain weight.', 'Polvere di zuccheri + proteine per prendere peso.'),
    gain: T3('Juste des calories en plus, chères. Un shaker maison (lait, flocons d’avoine, banane, beurre de cacahuète) fait pareil pour moins cher.', 'Just extra calories, expensive. A homemade shake (milk, oats, banana, peanut butter) does the same for less.', 'Solo calorie in più, care. Uno shake fatto in casa (latte, avena, banana, burro d’arachidi) fa lo stesso costando meno.'),
    dose: T3('Selon l’étiquette, souvent 1 dose par jour.', 'Per label, often 1 serving a day.', 'Secondo l’etichetta, spesso 1 dose al giorno.'),
    risk: T3('Beaucoup de sucres rapides, prise de gras facile.', 'Lots of fast sugars, easy fat gain.', 'Molti zuccheri rapidi, facile prendere grasso.') },
  { id: 'citrulline', tier: 2, ic: 'bolt', lvl: 'C', goals: ['muscle', 'endu'], price: [15, 25], minor: 'no', avoid: [],
    name: T3('Citrulline (malate)', 'Citrulline (malate)', 'Citrullina (malato)'),
    when: T3('Facultative : à tester seulement si tout le reste (nourriture, sommeil, créatine) est déjà en place.', 'Optional: only try once everything else (food, sleep, creatine) is in place.', 'Facoltativa: da provare solo se tutto il resto (cibo, sonno, creatina) è già a posto.'),
    what: T3('Vendue pour la « congestion » et quelques reps en plus.', 'Sold for the “pump” and a few extra reps.', 'Venduta per la “congestione” e qualche ripetizione in più.'),
    gain: T3('Résultats mitigés : parfois 1 ou 2 reps de plus, souvent rien.', 'Mixed results: sometimes 1–2 extra reps, often nothing.', 'Risultati contrastanti: a volte 1-2 ripetizioni in più, spesso niente.'),
    dose: T3('6 à 8 g de citrulline malate 1 h avant.', '6–8 g citrulline malate 1 h before.', '6-8 g di citrullina malato 1 h prima.'),
    risk: T3('Gêne digestive possible. Peu de risques à cette dose.', 'Possible stomach upset. Few risks at this dose.', 'Possibili fastidi digestivi. Pochi rischi a questa dose.') },
  { id: 'bcaa', tier: 3, ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [20, 30], minor: 'ok', avoid: [],
    name: T3('BCAA', 'BCAA', 'BCAA'),
    when: T3('Jamais utile si tu manges assez de protéines : mets cet argent dans de la nourriture ou de la whey.', 'Never useful if you eat enough protein: spend the money on food or whey.', 'Mai utili se mangi abbastanza proteine: spendi i soldi in cibo o whey.'),
    what: T3('3 acides aminés (leucine, isoleucine, valine) vendus pour le muscle.', '3 amino acids (leucine, isoleucine, valine) sold for muscle.', '3 aminoacidi (leucina, isoleucina, valina) venduti per i muscoli.'),
    gain: T3('Inutiles si tu manges assez de protéines : seuls, ils ne suffisent pas à construire du muscle.', 'Useless if you eat enough protein: alone they can’t build muscle.', 'Inutili se mangi abbastanza proteine: da soli non bastano a costruire muscolo.'),
    dose: T3('Pas recommandé.', 'Not recommended.', 'Non raccomandato.'),
    risk: T3('Peu de risques, mais aucun intérêt.', 'Few risks, but no point.', 'Pochi rischi, ma nessuna utilità.') },
  { id: 'eaa', tier: 3, ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [25, 35], minor: 'ok', avoid: [],
    name: T3('EAA (acides aminés essentiels)', 'EAA (essential amino acids)', 'EAA (aminoacidi essenziali)'),
    when: T3('Rarement : estomac sensible ou entraînement à jeun sans pouvoir manger de protéines.', 'Rarely: sensitive stomach or fasted training with no way to eat protein.', 'Raramente: stomaco sensibile o allenamento a digiuno senza poter mangiare proteine.'),
    what: T3('Les acides aminés que le corps ne fabrique pas, en poudre.', 'The amino acids your body can’t make, as powder.', 'Gli aminoacidi che il corpo non produce, in polvere.'),
    gain: T3('Aucun avantage si tu manges assez de protéines : une vraie protéine les contient déjà, pour moins cher.', 'No advantage if you eat enough protein: real protein already contains them, for less.', 'Nessun vantaggio se mangi abbastanza proteine: una vera proteina li contiene già, costando meno.'),
    dose: T3('≈ 10 g si tu ne peux pas manger de protéines autour de la séance.', '≈ 10 g if you can’t eat protein around training.', '≈ 10 g se non puoi mangiare proteine attorno all’allenamento.'),
    risk: T3('Peu de risques, surtout du gaspillage d’argent.', 'Few risks, mostly wasted money.', 'Pochi rischi, soprattutto soldi sprecati.') },
  { id: 'glutamine', tier: 3, ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [15, 25], minor: 'ok', avoid: [],
    name: T3('Glutamine', 'Glutamine', 'Glutammina'),
    when: T3('Jamais utile chez une personne en bonne santé : ton alimentation en apporte déjà beaucoup.', 'Never useful for healthy people: your diet already provides plenty.', 'Mai utile nelle persone sane: la tua alimentazione ne fornisce già molta.'),
    what: T3('Acide aminé vendu pour la récupération et l’immunité.', 'Amino acid sold for recovery and immunity.', 'Aminoacido venduto per recupero e immunità.'),
    gain: T3('Aucun effet montré sur le muscle ou la récupération chez les personnes en bonne santé.', 'No effect shown on muscle or recovery in healthy people.', 'Nessun effetto dimostrato su muscoli o recupero nelle persone sane.'),
    dose: T3('Pas recommandé.', 'Not recommended.', 'Non raccomandato.'),
    risk: T3('Peu de risques, mais aucun intérêt.', 'Few risks, but no point.', 'Pochi rischi, ma nessuna utilità.') },
  { id: 'hmb', tier: 3, ic: 'muscle', lvl: 'C', goals: ['muscle'], price: [20, 30], minor: 'ok', avoid: [],
    name: T3('HMB', 'HMB', 'HMB'),
    when: T3('Pas pour toi si tu t’entraînes et manges assez de protéines (un peu d’effet seulement chez les personnes âgées).', 'Not for you if you train and eat enough protein (some effect only in older adults).', 'Non per te se ti alleni e mangi abbastanza proteine (un po’ di effetto solo negli anziani).'),
    what: T3('Dérivé de la leucine vendu contre la perte de muscle.', 'Leucine derivative sold against muscle loss.', 'Derivato della leucina venduto contro la perdita muscolare.'),
    gain: T3('Effets faibles ou nuls chez les personnes entraînées ; un peu chez les personnes âgées.', 'Weak or no effect in trained people; some in older adults.', 'Effetti deboli o nulli negli allenati; qualcosa negli anziani.'),
    dose: T3('Pas recommandé pour toi.', 'Not recommended for you.', 'Non raccomandato per te.'),
    risk: T3('Peu de risques.', 'Few risks.', 'Pochi rischi.') },
  { id: 'carnitine', tier: 3, ic: 'flame', lvl: 'C', goals: ['fat'], price: [15, 25], minor: 'ok', avoid: [],
    name: T3('L-carnitine', 'L-carnitine', 'L-carnitina'),
    when: T3('Jamais pour perdre du gras : un petit déficit de calories et assez de protéines font le travail.', 'Never for fat loss: a small calorie deficit and enough protein do the job.', 'Mai per perdere grasso: un piccolo deficit calorico e abbastanza proteine fanno il lavoro.'),
    what: T3('Vendue comme « brûle-graisse ».', 'Sold as a “fat burner”.', 'Venduta come “brucia grassi”.'),
    gain: T3('Ne fait pas perdre de gras chez les personnes en bonne santé.', 'Doesn’t cause fat loss in healthy people.', 'Non fa perdere grasso nelle persone sane.'),
    dose: T3('Pas recommandé.', 'Not recommended.', 'Non raccomandato.'),
    risk: T3('Peu de risques, mais aucun intérêt.', 'Few risks, but no point.', 'Pochi rischi, ma nessuna utilità.') },
  { id: 'fatburner', tier: 3, ic: 'flame', lvl: 'D', goals: ['fat'], price: [20, 40], minor: 'no', avoid: ['heart', 'preg', 'caffeine', 'meds'],
    name: T3('Brûleurs de graisse', 'Fat burners', 'Brucia grassi'),
    when: T3('Jamais : le déficit de calories fait tout le travail, ces produits ajoutent surtout des risques.', 'Never: the calorie deficit does all the work, these mostly add risks.', 'Mai: il deficit calorico fa tutto il lavoro, questi prodotti aggiungono soprattutto rischi.'),
    what: T3('Mélanges de stimulants (synéphrine, caféine, thé vert…) promettant de faire fondre le gras.', 'Stimulant blends (synephrine, caffeine, green tea…) promising to melt fat.', 'Miscele di stimolanti (sinefrina, caffeina, tè verde…) che promettono di sciogliere il grasso.'),
    gain: T3('Effet nul ou minuscule sur la perte de gras.', 'Zero or tiny effect on fat loss.', 'Effetto nullo o minimo sulla perdita di grasso.'),
    dose: T3('À éviter.', 'Avoid.', 'Da evitare.'),
    risk: T3('L’ANSES alerte sur les effets cardiaques (synéphrine surtout avec la caféine). Risques pour le cœur, le foie, et contamination possible.', 'ANSES warns about heart effects (synephrine especially with caffeine). Risks to heart and liver, and possible contamination.', 'L’ANSES avverte sugli effetti cardiaci (sinefrina soprattutto con caffeina). Rischi per cuore e fegato, possibile contaminazione.') },
  { id: 'testobooster', tier: 3, ic: 'flame', lvl: 'D', goals: ['muscle', 'force'], price: [25, 40], minor: 'no', avoid: ['meds'],
    name: T3('« Boosters de testostérone »', '“Testosterone boosters”', '“Booster di testosterone”'),
    when: T3('Jamais : sommeil, nourriture et entraînement font le vrai travail.', 'Never: sleep, food and training do the real work.', 'Mai: sonno, cibo e allenamento fanno il vero lavoro.'),
    what: T3('Plantes (tribulus, fenugrec, maca…) vendues pour augmenter la testostérone.', 'Herbs (tribulus, fenugreek, maca…) sold to raise testosterone.', 'Piante (tribulus, fieno greco, maca…) vendute per aumentare il testosterone.'),
    gain: T3('Aucun effet sur le muscle ou la force démontré.', 'No proven effect on muscle or strength.', 'Nessun effetto dimostrato su muscoli o forza.'),
    dose: T3('À éviter.', 'Avoid.', 'Da evitare.'),
    risk: T3('Certains produits contiennent en cachette des hormones ou des substances dopantes, dangereuses surtout à l’adolescence.', 'Some products secretly contain hormones or doping agents, especially dangerous in teens.', 'Alcuni prodotti contengono di nascosto ormoni o sostanze dopanti, pericolose soprattutto negli adolescenti.') },
];
export const SUPP = Object.fromEntries(SUPPS.map(s => [s.id, s]));

// ---- Questionnaire : quels compléments pour moi ? ----
// a = { goals: [...], minor: bool, prot: 'yes'|'some'|'no', diet: 'omni'|'veg'|'vegan', fish: bool, sun: bool (dehors souvent), mg: bool (v1.22),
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
        const noDairy = a.diet === 'vegan' || a.lactose === true;
        if (id === 'whey' && a.diet === 'vegan') { put(no, id, 'whyVeganDairy'); break; }
        if (id === 'veg_protein' && !noDairy) { put(no, id, 'whyWheyInstead'); break; }
        // Lactose mal digéré (pas végétalien) : whey « isolate » conseillée, la protéine végétale reste une option (pas les deux à payer)
        if (id === 'veg_protein' && a.diet !== 'vegan' && (a.prot === 'no' || a.prot === 'some')) { put(maybe, id, 'whyLactoseVeg'); break; }
        if ((a.prot === 'no' || a.prot === 'some') && (g('muscle') || g('force') || g('fat'))) put(a.prot === 'no' ? yes : maybe, id, 'whyProtShort', ...(a.lactose === true ? [id === 'whey' ? 'whyIsolate' : 'whyLactoseVeg'] : []));
        else put(no, id, a.prot === 'yes' ? 'whyProtOk' : 'whyNotGoal');
        break;
      }
      case 'casein': put(no, id, 'whyCasein'); break;
      case 'caffeine':
        if (a.caf === 'none') put(no, id, 'whyNoCaf');
        else if (g('force') || g('endu') || g('muscle')) put(maybe, id, 'whyCaf');
        else put(no, id, 'whyNotGoal');
        break;
      case 'beta_alanine':
        put(g('endu') ? maybe : no, id, g('endu') ? 'whyEndu' : 'whyLiftOnly');
        break;
      case 'preworkout':
        // Surtout de la caféine : proposé à ceux qui la supportent, en rappelant qu'un café fait presque pareil
        if (a.caf !== 'ok') put(no, id, 'whyNoCaf');
        else if (g('force') || g('muscle') || g('endu')) put(maybe, id, 'whyPre');
        else put(no, id, 'whyNotGoal');
        break;
      case 'magnesium':
        // a.mg : 1 = mange souvent oléagineux / légumineuses / céréales complètes, 0 = rarement (absent dans les anciennes réponses)
        if (a.mg === false) put(yes, id, 'whyMg');
        else if (a.mg === true) put(no, id, 'whyMgOk');
        else put(maybe, id, 'whyMgUnk');
        break;
      case 'zinc':
        put(a.diet === 'vegan' ? maybe : no, id, a.diet === 'vegan' ? 'whyZinc' : 'whyZincOk');
        break;
      case 'electrolytes':
        // v1.29 : a.sweat = efforts de plus d'1 h ou grosse transpiration (absent dans les anciennes réponses)
        if (!g('endu')) put(no, id, 'whyWater');
        else if (a.sweat === false) put(no, id, 'whyElecShort');
        else put(maybe, id, 'whyElec');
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
      case 'melatonin':
        // v1.29 : a.sleepIss = 'onset' (s'endormir), 'wake' (réveils la nuit), 'jet' (décalage horaire, horaires décalés)
        if (!g('sleep')) put(no, id, 'whyNotGoal');
        else if (a.sleepIss === 'wake') put(no, id, 'whyMelatWake');
        else put(maybe, id, a.sleepIss === 'onset' ? 'whyMelatOnset' : 'whyMelat');
        break;
      case 'gainer':
        // v1.29 : seulement si on n'arrive pas à manger assez pour prendre du poids
        if (a.appetite === true && (g('muscle') || g('force'))) put(maybe, id, 'whyGainer');
        else put(no, id, 'whyWeak');
        break;
      case 'multivit':
        put(a.diet === 'vegan' || (a.prot === 'no' && g('fat')) ? maybe : no, id, 'whyMulti');
        break;
      default:
        put(no, id, s.lvl === 'C' ? 'whyWeak' : 'whyNotGoal');
    }
  }
  // Budget : les conseillés trop chers passent en « à voir » (les moins chers d'abord)
  const cost = x => SUPP[x.id].price[0], rank = x => SUPPS.indexOf(SUPP[x.id]);
  yes.sort((x, y) => cost(x) - cost(y));
  if (a.budget > 0) {
    let sum = 0;
    for (let i = 0; i < yes.length; i++) {
      sum += cost(yes[i]);
      if (sum > a.budget) { const [x] = yes.splice(i, 1); x.why.push('whyBudget'); maybe.unshift(x); sum -= cost(x); i--; }
    }
  }
  // v1.22 : affichage du plus utile au moins utile (ordre du guide)
  for (const l of [yes, maybe, no]) l.sort((x, y) => rank(x) - rank(y));
  return { yes, maybe, no };
}
// Coût mensuel [min, max] d'une liste
export const monthCost = list => list.reduce((s, x) => [s[0] + SUPP[x.id].price[0], s[1] + SUPP[x.id].price[1]], [0, 0]);
