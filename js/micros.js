// v1.32 : vitamines et minéraux. Valeurs des aliments : table Ciqual CALNUT 2020 (Anses), voir micro-data.js.
// Besoins : références nutritionnelles de l'Anses (avis de mars 2021, « Les références nutritionnelles en vitamines et minéraux ») :
// RNP quand elle existe, sinon apport satisfaisant (AS). Ados = 11-17 ans (valeurs des 15-17 ans), adultes = 18 ans et plus.
// Sel : maximum de 5 g/j (OMS). Oméga-3 : EPA + DHA (Anses 2011, 500 mg/j adulte, 250 mg/j ado).
// v1.33 : bilan sur 30 jours (jours « complets » seulement) et conseils (aliments, puis compléments si ça vaut le coup).
import { MI, MIF } from './micro-data.js';
import { CQ } from './foods-ciqual.js';
// v1.54 : micronutriments des aliments Ciqual 2025 (0 = pas de détail : l'aliment compte comme « sans détail »)
CQ.forEach(r => { if (r[8] && !MI[r[1]]) MI[r[1]] = r[8]; });
export { MI, MIF };
const T3 = (fr, en, it) => ({ fr, en, it });

// Ordre des valeurs dans MI / MIF
export const MK = ['ca', 'fe', 'mg', 'k', 'zn', 'p', 'i', 'se', 'cu', 'mn', 'na', 'a', 'd', 'e', 'vk', 'c', 'b1', 'b2', 'b3', 'b5', 'b6', 'b9', 'b12', 'o3'];

// ref : [ado, adulte] pour m (garçon / homme) et f (fille / femme) ; per : besoin calculé à partir des kcal (mg par 1000 kcal)
// alert : compte dans le bilan des manques ; max : limite à ne pas dépasser (sel) ; supp : complément du guide (supps.js)
// g : 'min' | 'vit' | 'other' ; unit affichée
export const NUTR = [
  { k: 'ca', g: 'min', u: 'mg', ref: { m: [1150, 1000], f: [1150, 1000] }, alert: true,
    name: T3('Calcium', 'Calcium', 'Calcio'),
    role: T3('Os et dents solides, contraction des muscles (dont le cœur), transmission nerveuse.', 'Strong bones and teeth, muscle contraction (heart included), nerve signals.', 'Ossa e denti forti, contrazione muscolare (cuore compreso), segnali nervosi.'),
    src: T3('Produits laitiers, fromages, eaux riches en calcium (Hépar, Contrex, Courmayeur), sardines avec arêtes, amandes, chou, tofu au calcium.', 'Dairy, cheese, calcium-rich mineral waters, sardines with bones, almonds, cabbage, calcium-set tofu.', 'Latticini, formaggi, acque ricche di calcio, sardine con le lische, mandorle, cavolo, tofu al calcio.'),
    note: T3('950 mg à partir de 25 ans. L’eau du robinet et les eaux minérales en apportent aussi (non comptées).', '950 mg from age 25. Tap and mineral water also provide some (not counted).', '950 mg dai 25 anni. Anche l’acqua del rubinetto e le acque minerali ne apportano (non contate).') },
  { k: 'fe', g: 'min', u: 'mg', ref: { m: [11, 11], f: [11, 11] }, alert: true, supp: 'iron',
    name: T3('Fer', 'Iron', 'Ferro'),
    role: T3('Transporte l’oxygène dans le sang (hémoglobine) et les muscles : un manque fatigue et essouffle vite.', 'Carries oxygen in blood (hemoglobin) and muscles: a shortage makes you tired and breathless.', 'Trasporta l’ossigeno nel sangue (emoglobina) e nei muscoli: una carenza stanca e affanna.'),
    src: T3('Boudin noir, foie, viande rouge, moules (fer bien absorbé) ; lentilles, pois chiches, tofu, épinards (mieux absorbé avec de la vitamine C).', 'Black pudding, liver, red meat, mussels (well absorbed); lentils, chickpeas, tofu, spinach (better absorbed with vitamin C).', 'Sanguinaccio, fegato, carne rossa, cozze (ben assorbito); lenticchie, ceci, tofu, spinaci (meglio con vitamina C).'),
    note: T3('Filles et femmes aux règles abondantes : 13 mg (ados) à 16 mg (adultes). Thé et café au repas freinent l’absorption.', 'Girls and women with heavy periods: 13 mg (teens) to 16 mg (adults). Tea and coffee with meals reduce absorption.', 'Ragazze e donne con mestruazioni abbondanti: 13 mg (adolescenti) - 16 mg (adulte). Tè e caffè ai pasti ne riducono l’assorbimento.') },
  { k: 'mg', g: 'min', u: 'mg', ref: { m: [295, 380], f: [225, 300] }, alert: true, supp: 'magnesium',
    name: T3('Magnésium', 'Magnesium', 'Magnesio'),
    role: T3('Fonctionnement des muscles et des nerfs, production d’énergie, sommeil ; on en perd un peu en transpirant.', 'Muscle and nerve function, energy production, sleep; some is lost in sweat.', 'Funzione di muscoli e nervi, produzione di energia, sonno; se ne perde un po’ col sudore.'),
    src: T3('Oléagineux (amandes, noix de cajou), graines, légumineuses, céréales complètes, chocolat noir, eaux riches en magnésium.', 'Nuts (almonds, cashews), seeds, pulses, whole grains, dark chocolate, magnesium-rich waters.', 'Frutta secca (mandorle, anacardi), semi, legumi, cereali integrali, cioccolato fondente, acque ricche di magnesio.') },
  { k: 'k', g: 'min', u: 'mg', ref: { m: [3500, 3500], f: [3500, 3500] }, alert: true,
    name: T3('Potassium', 'Potassium', 'Potassio'),
    role: T3('Équilibre de l’eau dans le corps, contraction des muscles, tension artérielle (il compense une partie du sel).', 'Body water balance, muscle contraction, blood pressure (it offsets part of the salt).', 'Equilibrio dell’acqua, contrazione muscolare, pressione (compensa in parte il sale).'),
    src: T3('Fruits et légumes (banane, avocat, pomme de terre, épinards), légumineuses, fruits secs.', 'Fruit and vegetables (banana, avocado, potato, spinach), pulses, dried fruit.', 'Frutta e verdura (banana, avocado, patata, spinaci), legumi, frutta secca.'),
    note: T3('Jamais de complément de potassium sans avis médical : trop de potassium est dangereux pour le cœur.', 'Never take potassium supplements without medical advice: too much is dangerous for the heart.', 'Mai integratori di potassio senza parere medico: troppo è pericoloso per il cuore.') },
  { k: 'zn', g: 'min', u: 'mg', ref: { m: [14.2, 11.7], f: [11.9, 9.3] }, alert: true, supp: 'zinc',
    name: T3('Zinc', 'Zinc', 'Zinco'),
    role: T3('Défenses immunitaires, cicatrisation, croissance, fabrication des protéines et de la testostérone.', 'Immunity, wound healing, growth, making proteins and testosterone.', 'Difese immunitarie, cicatrizzazione, crescita, produzione di proteine e testosterone.'),
    src: T3('Huîtres, viande rouge, fromages, graines de courge, légumineuses, céréales complètes.', 'Oysters, red meat, cheese, pumpkin seeds, pulses, whole grains.', 'Ostriche, carne rossa, formaggi, semi di zucca, legumi, cereali integrali.'),
    note: T3('Besoin plus élevé si on mange beaucoup de céréales complètes et de légumineuses (leurs phytates freinent l’absorption) : valeur moyenne utilisée.', 'Higher need if you eat lots of whole grains and pulses (their phytates reduce absorption): average value used.', 'Fabbisogno più alto se si mangiano molti cereali integrali e legumi (i fitati ne riducono l’assorbimento): valore medio usato.') },
  { k: 'p', g: 'min', u: 'mg', ref: { m: [640, 550], f: [640, 550] }, alert: true,
    name: T3('Phosphore', 'Phosphorus', 'Fosforo'),
    role: T3('Os (avec le calcium), énergie des cellules (ATP).', 'Bones (with calcium), cell energy (ATP).', 'Ossa (con il calcio), energia delle cellule (ATP).'),
    src: T3('Presque partout : viandes, poissons, produits laitiers, céréales, légumineuses. Les manques sont très rares.', 'Almost everywhere: meat, fish, dairy, grains, pulses. Shortages are very rare.', 'Quasi ovunque: carne, pesce, latticini, cereali, legumi. Le carenze sono rarissime.') },
  { k: 'i', g: 'min', u: 'µg', ref: { m: [130, 150], f: [130, 150] }, alert: false,
    name: T3('Iode', 'Iodine', 'Iodio'),
    role: T3('Hormones de la thyroïde, qui règlent la dépense d’énergie et la croissance.', 'Thyroid hormones, which set energy use and growth.', 'Ormoni tiroidei, che regolano il consumo di energia e la crescita.'),
    src: T3('Sel iodé, poissons et fruits de mer, produits laitiers, œufs.', 'Iodised salt, fish and seafood, dairy, eggs.', 'Sale iodato, pesce e frutti di mare, latticini, uova.'),
    note: T3('Le sel iodé de ta cuisine n’est pas compté : ce chiffre sous-estime souvent tes apports. Pas d’alerte pour l’iode.', 'The iodised salt you cook with isn’t counted: this often underestimates your intake. No alert for iodine.', 'Il sale iodato della tua cucina non è contato: spesso sottostima i tuoi apporti. Nessun avviso per lo iodio.') },
  { k: 'se', g: 'min', u: 'µg', ref: { m: [70, 70], f: [70, 70] }, alert: true,
    name: T3('Sélénium', 'Selenium', 'Selenio'),
    role: T3('Protège les cellules (antioxydant), thyroïde, défenses immunitaires.', 'Protects cells (antioxidant), thyroid, immunity.', 'Protegge le cellule (antiossidante), tiroide, difese immunitarie.'),
    src: T3('Noix du Brésil (1 ou 2 suffisent), poissons, fruits de mer, œufs, viandes.', 'Brazil nuts (1 or 2 is enough), fish, seafood, eggs, meat.', 'Noci del Brasile (1-2 bastano), pesce, frutti di mare, uova, carne.'),
    note: T3('Pas de complément : l’excès est toxique (cheveux, ongles).', 'No supplement: too much is toxic (hair, nails).', 'Niente integratori: l’eccesso è tossico (capelli, unghie).') },
  { k: 'cu', g: 'min', u: 'mg', ref: { m: [1.5, 1.9], f: [1.1, 1.5] }, alert: true,
    name: T3('Cuivre', 'Copper', 'Rame'),
    role: T3('Utilisation du fer, formation des globules rouges, défenses, tissus (peau, vaisseaux).', 'Iron use, red blood cells, immunity, tissues (skin, vessels).', 'Uso del ferro, globuli rossi, difese, tessuti (pelle, vasi).'),
    src: T3('Foie, fruits de mer, oléagineux, chocolat noir, légumineuses, céréales complètes.', 'Liver, seafood, nuts, dark chocolate, pulses, whole grains.', 'Fegato, frutti di mare, frutta secca, cioccolato fondente, legumi, cereali integrali.') },
  { k: 'mn', g: 'min', u: 'mg', ref: { m: [3, 2.8], f: [3, 2.5] }, alert: false,
    name: T3('Manganèse', 'Manganese', 'Manganese'),
    role: T3('Os, cartilages, utilisation des glucides et des graisses.', 'Bones, cartilage, use of carbs and fats.', 'Ossa, cartilagini, uso di carboidrati e grassi.'),
    src: T3('Céréales complètes, oléagineux, légumineuses, thé. Les manques sont rarissimes.', 'Whole grains, nuts, pulses, tea. Shortages are extremely rare.', 'Cereali integrali, frutta secca, legumi, tè. Carenze rarissime.') },
  { k: 'a', g: 'vit', u: 'µg', ref: { m: [750, 750], f: [650, 650] }, alert: true,
    name: T3('Vitamine A', 'Vitamin A', 'Vitamina A'),
    role: T3('Vision (surtout la nuit), peau, défenses immunitaires.', 'Vision (especially at night), skin, immunity.', 'Vista (soprattutto di notte), pelle, difese immunitarie.'),
    src: T3('Foie, beurre, œufs, fromages ; carotte, patate douce, épinards, courge, mangue (bêta-carotène).', 'Liver, butter, eggs, cheese; carrot, sweet potato, spinach, squash, mango (beta-carotene).', 'Fegato, burro, uova, formaggi; carota, patata dolce, spinaci, zucca, mango (beta-carotene).'),
    note: T3('Compté en équivalents rétinol (rétinol + bêta-carotène ÷ 6). Pas de complément : l’excès de rétinol est toxique.', 'Counted as retinol equivalents (retinol + beta-carotene ÷ 6). No supplement: too much retinol is toxic.', 'Contata in equivalenti di retinolo (retinolo + beta-carotene ÷ 6). Niente integratori: l’eccesso di retinolo è tossico.') },
  { k: 'd', g: 'vit', u: 'µg', ref: { m: [15, 15], f: [15, 15] }, alert: false, supp: 'vitd',
    name: T3('Vitamine D', 'Vitamin D', 'Vitamina D'),
    role: T3('Absorption du calcium (os), muscles, défenses immunitaires.', 'Calcium absorption (bones), muscles, immunity.', 'Assorbimento del calcio (ossa), muscoli, difese immunitarie.'),
    src: T3('Surtout le soleil sur la peau (15-20 min par jour de printemps à l’automne) ; poissons gras, œufs, produits enrichis.', 'Mostly sun on your skin (15-20 min a day from spring to autumn); oily fish, eggs, fortified foods.', 'Soprattutto il sole sulla pelle (15-20 min al giorno da primavera ad autunno); pesce grasso, uova, prodotti arricchiti.'),
    note: T3('L’alimentation n’en apporte presque jamais assez : c’est normal d’être bas ici. Ce qui compte, c’est le soleil, et un complément d’octobre à mars si besoin.', 'Food almost never provides enough: being low here is normal. What matters is sunlight, plus a supplement from October to March if needed.', 'L’alimentazione non ne fornisce quasi mai abbastanza: è normale essere bassi qui. Conta il sole, più un integratore da ottobre a marzo se serve.') },
  { k: 'e', g: 'vit', u: 'mg', ref: { m: [10, 10], f: [8, 9] }, alert: true,
    name: T3('Vitamine E', 'Vitamin E', 'Vitamina E'),
    role: T3('Protège les graisses des cellules (antioxydant).', 'Protects cell fats (antioxidant).', 'Protegge i grassi delle cellule (antiossidante).'),
    src: T3('Huiles (tournesol, colza), amandes, noisettes, graines de tournesol, avocat.', 'Oils (sunflower, rapeseed), almonds, hazelnuts, sunflower seeds, avocado.', 'Oli (girasole, colza), mandorle, nocciole, semi di girasole, avocado.') },
  { k: 'vk', g: 'vit', u: 'µg', ref: { m: [45, 79], f: [45, 79] }, alert: true,
    name: T3('Vitamine K', 'Vitamin K', 'Vitamina K'),
    role: T3('Coagulation du sang, os.', 'Blood clotting, bones.', 'Coagulazione del sangue, ossa.'),
    src: T3('Légumes verts (épinards, chou, brocoli, salade), huile de colza.', 'Green vegetables (spinach, cabbage, broccoli, lettuce), rapeseed oil.', 'Verdure verdi (spinaci, cavolo, broccoli, insalata), olio di colza.'),
    note: T3('Sous anticoagulant, ne change pas brusquement ta quantité de légumes verts sans en parler au médecin.', 'If you take blood thinners, don’t suddenly change how much green veg you eat without asking your doctor.', 'Se prendi anticoagulanti, non cambiare di colpo la quantità di verdure verdi senza parlarne al medico.') },
  { k: 'c', g: 'vit', u: 'mg', ref: { m: [100, 110], f: [100, 110] }, alert: true,
    name: T3('Vitamine C', 'Vitamin C', 'Vitamina C'),
    role: T3('Défenses, cicatrisation, collagène (tendons, peau), aide à absorber le fer des végétaux.', 'Immunity, healing, collagen (tendons, skin), helps absorb plant iron.', 'Difese, cicatrizzazione, collagene (tendini, pelle), aiuta ad assorbire il ferro vegetale.'),
    src: T3('Poivron, kiwi, agrumes, fraises, brocoli, chou (crus ou peu cuits : la cuisson en détruit une partie).', 'Peppers, kiwi, citrus, strawberries, broccoli, cabbage (raw or lightly cooked: cooking destroys some).', 'Peperoni, kiwi, agrumi, fragole, broccoli, cavolo (crudi o poco cotti: la cottura ne distrugge una parte).') },
  { k: 'b1', g: 'vit', u: 'mg', per: 0.418, ref: { m: [1.35, 1.2], f: [1.07, 0.97] }, alert: true,
    name: T3('Vitamine B1', 'Vitamin B1', 'Vitamina B1'),
    role: T3('Transforme les glucides en énergie, nerfs.', 'Turns carbs into energy, nerves.', 'Trasforma i carboidrati in energia, nervi.'),
    src: T3('Porc, céréales complètes, légumineuses, graines, levure.', 'Pork, whole grains, pulses, seeds, yeast.', 'Maiale, cereali integrali, legumi, semi, lievito.'),
    note: T3('Besoin calculé d’après tes calories (0,1 mg par mégajoule).', 'Need based on your calories (0.1 mg per megajoule).', 'Fabbisogno calcolato sulle tue calorie (0,1 mg per megajoule).') },
  { k: 'b2', g: 'vit', u: 'mg', ref: { m: [1.6, 1.6], f: [1.6, 1.6] }, alert: true,
    name: T3('Vitamine B2', 'Vitamin B2', 'Vitamina B2'),
    role: T3('Production d’énergie, peau, yeux.', 'Energy production, skin, eyes.', 'Produzione di energia, pelle, occhi.'),
    src: T3('Produits laitiers, œufs, foie, amandes, champignons.', 'Dairy, eggs, liver, almonds, mushrooms.', 'Latticini, uova, fegato, mandorle, funghi.') },
  { k: 'b3', g: 'vit', u: 'mg', per: 6.7, ref: { m: [20.8, 18.5], f: [15.6, 14.9] }, alert: false,
    name: T3('Vitamine B3', 'Vitamin B3', 'Vitamina B3'),
    role: T3('Production d’énergie, peau, système nerveux.', 'Energy production, skin, nervous system.', 'Produzione di energia, pelle, sistema nervoso.'),
    src: T3('Viandes, volailles, poissons, cacahuètes, céréales complètes ; le corps en fabrique aussi à partir des protéines.', 'Meat, poultry, fish, peanuts, whole grains; the body also makes it from protein.', 'Carne, pollame, pesce, arachidi, cereali integrali; il corpo la produce anche dalle proteine.'),
    note: T3('Compté en équivalents niacine, avec une estimation de ce que le corps fabrique à partir des protéines. Manque rarissime : pas d’alerte.', 'Counted as niacin equivalents, with an estimate of what the body makes from protein. Shortage is extremely rare: no alert.', 'Contata in equivalenti di niacina, con una stima di quanto il corpo produce dalle proteine. Carenza rarissima: nessun avviso.') },
  { k: 'b5', g: 'vit', u: 'mg', ref: { m: [6, 6], f: [5, 5] }, alert: false,
    name: T3('Vitamine B5', 'Vitamin B5', 'Vitamina B5'),
    role: T3('Production d’énergie, fabrication des hormones.', 'Energy production, hormone production.', 'Produzione di energia e di ormoni.'),
    src: T3('Présente dans presque tous les aliments (foie, œufs, champignons, céréales). Manque rarissime.', 'Found in almost every food (liver, eggs, mushrooms, grains). Shortage is extremely rare.', 'Presente in quasi tutti gli alimenti (fegato, uova, funghi, cereali). Carenza rarissima.') },
  { k: 'b6', g: 'vit', u: 'mg', ref: { m: [1.7, 1.7], f: [1.6, 1.6] }, alert: true,
    name: T3('Vitamine B6', 'Vitamin B6', 'Vitamina B6'),
    role: T3('Utilisation des protéines, globules rouges, nerfs.', 'Protein use, red blood cells, nerves.', 'Uso delle proteine, globuli rossi, nervi.'),
    src: T3('Volaille, poissons, pommes de terre, banane, pois chiches, céréales complètes.', 'Poultry, fish, potatoes, banana, chickpeas, whole grains.', 'Pollame, pesce, patate, banana, ceci, cereali integrali.') },
  { k: 'b9', g: 'vit', u: 'µg', ref: { m: [330, 330], f: [330, 330] }, alert: true,
    name: T3('Vitamine B9 (folates)', 'Vitamin B9 (folate)', 'Vitamina B9 (folati)'),
    role: T3('Renouvellement des cellules, globules rouges ; essentielle en début de grossesse.', 'Cell renewal, red blood cells; essential in early pregnancy.', 'Rinnovo delle cellule, globuli rossi; essenziale a inizio gravidanza.'),
    src: T3('Légumes verts à feuilles, légumineuses (lentilles, pois chiches), foie, avocat, agrumes.', 'Leafy greens, pulses (lentils, chickpeas), liver, avocado, citrus.', 'Verdure a foglia, legumi (lenticchie, ceci), fegato, avocado, agrumi.'),
    note: T3('Femmes qui pourraient être enceintes : 600 µg et un complément conseillé par le médecin.', 'Women who could become pregnant: 600 µg and a supplement advised by a doctor.', 'Donne che potrebbero rimanere incinte: 600 µg e un integratore consigliato dal medico.') },
  { k: 'b12', g: 'vit', u: 'µg', ref: { m: [2.5, 4], f: [2.5, 4] }, alert: true, supp: 'b12',
    name: T3('Vitamine B12', 'Vitamin B12', 'Vitamina B12'),
    role: T3('Nerfs, globules rouges ; un manque met des mois à apparaître mais peut abîmer les nerfs.', 'Nerves, red blood cells; a shortage takes months to show but can damage nerves.', 'Nervi, globuli rossi; una carenza impiega mesi a comparire ma può danneggiare i nervi.'),
    src: T3('Seulement dans les produits animaux : viandes, poissons, œufs, produits laitiers (ou aliments enrichis).', 'Only in animal foods: meat, fish, eggs, dairy (or fortified foods).', 'Solo nei prodotti animali: carne, pesce, uova, latticini (o alimenti arricchiti).'),
    note: T3('Végétaliens : complément indispensable, quoi que dise ce calcul.', 'Vegans: a supplement is essential, whatever this calculation says.', 'Vegani: integratore indispensabile, qualunque cosa dica questo calcolo.') },
  { k: 'o3', g: 'other', u: 'mg', ref: { m: [250, 500], f: [250, 500] }, alert: true, supp: 'omega3',
    name: T3('Oméga-3 (EPA + DHA)', 'Omega-3 (EPA + DHA)', 'Omega-3 (EPA + DHA)'),
    role: T3('Cœur, cerveau, yeux ; peuvent aider contre l’inflammation.', 'Heart, brain, eyes; may help with inflammation.', 'Cuore, cervello, occhi; possono aiutare contro l’infiammazione.'),
    src: T3('Poissons gras : sardine, maquereau, saumon, hareng (1 à 2 fois par semaine).', 'Oily fish: sardines, mackerel, salmon, herring (1 to 2 times a week).', 'Pesce grasso: sardine, sgombro, salmone, aringa (1-2 volte a settimana).'),
    note: T3('Le colza, les noix et le lin apportent un autre oméga-3 (ALA), que le corps transforme très peu en EPA/DHA : il n’est pas compté ici.', 'Rapeseed, walnuts and flax provide another omega-3 (ALA), which the body converts very little into EPA/DHA: not counted here.', 'Colza, noci e lino forniscono un altro omega-3 (ALA), che il corpo trasforma pochissimo in EPA/DHA: non contato qui.') },
  { k: 'na', g: 'other', u: 'g', max: 5, alert: false,
    name: T3('Sel', 'Salt', 'Sale'),
    role: T3('Le sodium du sel règle l’eau du corps ; en excès, il fait monter la tension. Ici c’est un maximum, pas un objectif.', 'Sodium in salt regulates body water; too much raises blood pressure. This is a maximum, not a target.', 'Il sodio del sale regola l’acqua del corpo; in eccesso alza la pressione. È un massimo, non un obiettivo.'),
    src: T3('Pain, charcuterie, fromages, plats préparés, fast-food, chips, sauces.', 'Bread, cured meats, cheese, ready meals, fast food, crisps, sauces.', 'Pane, salumi, formaggi, piatti pronti, fast food, patatine, salse.'),
    note: T3('Maximum conseillé par l’OMS : 5 g par jour. Le sel ajouté en cuisine ou à table n’est pas compté. Sportif qui transpire beaucoup : un peu plus, sans excès.', 'WHO maximum: 5 g a day. Salt added while cooking or at the table isn’t counted. Athletes who sweat a lot: a bit more, without overdoing it.', 'Massimo OMS: 5 g al giorno. Il sale aggiunto in cucina o a tavola non è contato. Sportivi che sudano molto: un po’ di più, senza esagerare.') },
];
export const NUT = Object.fromEntries(NUTR.map(n => [n.k, n]));
const IX = Object.fromEntries(MK.map((k, i) => [k, i]));

// Besoins du jour selon le profil des macros (sexe, date de naissance) et l'objectif de kcal
// v1.34 : 3 tranches d'âge (11-14 ans, 15-17 ans, 18 ans et plus) au lieu de 2. Valeurs des 11-14 ans : Anses 2021
// (résumé Nestlé Nutripro de nov. 2021, vérifié le 7 déc. 2026) ; B1 et B3 dépendent de l'énergie (valeurs moyennes à 13 ans si pas d'objectif kcal).
// Moins de 11 ans : valeurs des 11-14 ans. Sexe : profil des macros, sinon sexe de l'avatar ; âge inconnu = adulte.
const Y1114 = { ca: 1150, fe: 11, mg: 265, k: 2700, zn: 10.7, p: 640, i: 120, se: 55, cu: 1.3, mn: 2, a: 600, d: 15, e: 10, vk: 45, c: 70, b1: [1.1, 1.0], b2: 1.4, b3: [17.1, 14.5], b5: 6, b6: 1.4, b9: 270, b12: 2.5, o3: 250 };
export function needs(profile, kcal, ageOf, sexAlt) {
  const age = profile?.birth ? ageOf(profile.birth) : null;
  const sex = (profile?.sex || sexAlt) === 'f' ? 'f' : 'm';
  const band = age == null || age >= 18 ? 'adult' : age < 15 ? 'young' : 'teen';
  const out = {};
  for (const n of NUTR) {
    if (n.max) { out[n.k] = n.max; continue; }
    let v = band === 'young' ? Y1114[n.k] : n.ref[sex][band === 'teen' ? 0 : 1];
    if (Array.isArray(v)) v = v[sex === 'f' ? 1 : 0];
    if (n.k === 'ca' && age != null && age >= 25) v = 950;
    if (n.per && kcal) v = Math.round(n.per * kcal / 10) / 100; // b1 : 0,1 mg/MJ = 0,418 mg/1000 kcal ; b3 : 6,7 mg/1000 kcal
    out[n.k] = v;
  }
  return { v: out, known: !!(profile?.sex && age != null), sexKnown: !!(profile?.sex || sexAlt), sex, age, band, teen: band !== 'adult' };
}

// Micronutriments d'une ligne du journal (quantités absolues), ou null si inconnus
// x.mi : enregistré à l'ajout (recettes, fast-food) ; x.ref : aliment de la liste (recalculé, marche aussi pour les anciens journaux)
export function itemMicros(x) {
  if (x.mi) return x.mi;
  const m = x.ref && MI[x.ref];
  if (!m || !x.g) return null;
  const k = x.g / 100;
  return m.map(v => v * k);
}
// Somme d'une journée : valeurs (unités de NUTR), kcal comptées / sans détail
export function dayMicros(log) {
  const s = MK.map(() => 0); let kcalIn = 0, kcalOut = 0, p = 0;
  for (const x of log || []) {
    const m = itemMicros(x);
    if (!m) { kcalOut += +x.kcal || 0; continue; }
    kcalIn += +x.kcal || 0; p += +x.p || 0;
    m.forEach((v, i) => { s[i] += v || 0; });
  }
  const v = {};
  for (const n of NUTR) v[n.k] = s[IX[n.k]];
  v.na = s[IX.na] * 2.5 / 1000; // sodium (mg) → sel (g)
  v.b3 = s[IX.b3] + p / 6; // équivalents niacine ≈ niacine + tryptophane des protéines (≈ 1 % des protéines ÷ 60)
  return { v, kcalIn, kcalOut };
}
export const sumMicros = list => { const s = MK.map(() => 0); for (const m of list) if (m) m.forEach((v, i) => { s[i] += v || 0; }); return s; };

// ---- Bilan (v1.33) ----
// Jour « complet » : assez de kcal avec détail (≥ 70 % de l'objectif, ou 1 200 kcal sans objectif) et ≥ 80 % des kcal détaillées
export const BILAN_DAYS = 30, BILAN_MIN = 20;
export function completeDay(d, kcalTarget) {
  const tot = d.kcalIn + d.kcalOut;
  return tot > 0 && d.kcalIn >= (kcalTarget ? 0.7 * kcalTarget : 1200) && d.kcalIn / tot >= 0.8;
}
// days = [{ v, kcalIn, kcalOut }] des jours complets ; renvoie la moyenne / besoin et le niveau de chaque nutriment
export function bilan(days, need) {
  const res = [];
  for (const n of NUTR) {
    const avg = days.length ? days.reduce((a, d) => a + (d.v[n.k] || 0), 0) / days.length : 0;
    const r = need[n.k] ? avg / need[n.k] : 0;
    const lvl = n.max ? (r > 1 ? 'over' : 'ok') : r < 0.7 ? 'low' : r < 0.9 ? 'tight' : 'ok';
    res.push({ n, avg, r, lvl });
  }
  return res;
}
