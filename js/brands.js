// v1.83 (27 déc. 2026) : prix de la whey et de la créatine revérifiés, protéine végétale, caséine et électrolytes ajoutés (sources : docs/MAJ-1.83.md)
// v1.41 : marques reconnues pour les compléments les plus utiles, rangées par prix.
// Repères relevés en ligne en 2026 (comparatifs Darwin Nutrition, Quentin Fitlife, EDP Nutrition, sites et fiches Decathlon) ;
// ces sites touchent souvent une commission : on n'a gardé que des marques citées par plusieurs sources ou testées par lots.
// Les prix changent souvent (promotions fréquentes, surtout MyProtein) : l'appli dit toujours « environ » et « vérifie avant d'acheter ».
// Ligne = [niveau, marque, produit {fr,en,it}, prix affiché {fr,en,it}, remarque {fr,en,it}]
// niveau : 'eco' = petit prix, 'mid' = bon rapport qualité-prix, 'top' = haut de gamme. Aucun lien, aucun code promo.
const T3 = (fr, en, it) => ({ fr, en, it });

export const BRANDS = {
  whey: [
    ['eco', 'MyProtein', T3('Impact Whey (concentrée)', 'Impact Whey (concentrate)', 'Impact Whey (concentrata)'), T3('~34–37 €/kg, moins en promo', '~€34–37/kg, less on sale', '~34–37 €/kg, meno in offerta'), T3('Promos presque permanentes : n’achète jamais au prix plein.', 'Near-constant sales: never pay full price.', 'Offerte quasi continue: non pagare mai il prezzo pieno.')],
    ['mid', 'Nutrimuscle', T3('Whey native', 'Native whey', 'Whey nativa'), T3('~38 €/kg', '~€38/kg', '~38 €/kg'), T3('Lait français, analyses publiées.', 'French milk, published lab tests.', 'Latte francese, analisi pubblicate.')],
    ['mid', 'Decathlon', T3('Whey protéine (concentrée)', 'Whey protein (concentrate)', 'Whey protein (concentrata)'), T3('~47 €/kg', '~€47/kg', '~47 €/kg'), T3('En magasin tout de suite, mais son prix a bien monté.', 'Available in store, but its price has gone up a lot.', 'Subito in negozio, ma il prezzo è salito parecchio.')],
    ['top', 'Nutripure', T3('Whey isolate native', 'Native whey isolate', 'Whey isolata nativa'), T3('~47 €/kg en 4 kg, ~60 €/kg en petit', '~€47/kg in 4 kg, ~€60/kg in a small pack', '~47 €/kg da 4 kg, ~60 €/kg formato piccolo'), T3('Très riche en protéines, lait français.', 'Very high protein, French milk.', 'Molto ricca di proteine, latte francese.')],
    ['top', 'AM Nutrition', T3('Pure Whey isolate native', 'Pure Whey native isolate', 'Pure Whey isolato nativo'), T3('~58 €/kg', '~€58/kg', '~58 €/kg'), T3('Isolate : moins de lactose.', 'Isolate: less lactose.', 'Isolato: meno lattosio.')],
    ['top', 'Nutri&Co', T3('Whey isolate native', 'Native whey isolate', 'Whey isolato nativo'), T3('~61–67 €/kg', '~€61–67/kg', '~61–67 €/kg'), T3('Presque sans lactose, analyses publiées, mais la plus chère.', 'Almost lactose-free, published lab tests, but the priciest.', 'Quasi senza lattosio, analisi pubblicate, ma la più cara.')]
  ],
  creatine: [
    ['eco', 'Decathlon', T3('Créatine Creapure® 300 g', 'Creapure® creatine 300 g', 'Creatina Creapure® 300 g'), T3('~22 € (≈ 7 €/mois)', '~€22 (≈ €7/month)', '~22 € (≈ 7 €/mese)'), T3('Meilleur prix au gramme relevé.', 'Best price per gram found.', 'Miglior prezzo al grammo trovato.')],
    ['mid', 'AM Nutrition', T3('Créatine Creapure® 500 g', 'Creapure® creatine 500 g', 'Creatina Creapure® 500 g'), T3('~40 € (≈ 8 €/mois)', '~€40 (≈ €8/month)', '~40 € (≈ 8 €/mese)'), T3('Gros pot, presque 6 mois.', 'Big tub, almost 6 months.', 'Barattolo grande, quasi 6 mesi.')],
    ['top', 'Nutripure', T3('Créatine Creapure® 150 g', 'Creapure® creatine 150 g', 'Creatina Creapure® 150 g'), T3('~15 € (≈ 10 €/mois)', '~€15 (≈ €10/month)', '~15 € (≈ 10 €/mese)'), T3('Toutes les Creapure® sortent de la même usine : inutile de payer plus.', 'All Creapure® comes from the same factory: no need to pay more.', 'Tutta la Creapure® esce dalla stessa fabbrica: inutile pagare di più.')]
  ],
  vitd: [
    ['eco', 'Nutri&Co', T3('Vitamine D3 en gouttes (lanoline)', 'Vitamin D3 drops (lanolin)', 'Vitamina D3 in gocce (lanolina)'), T3('~12 € (≈ 2,40 €/mois)', '~€12 (≈ €2.40/month)', '~12 € (≈ 2,40 €/mese)'), T3('Huile + D3, rien d’autre ; environ 5 mois.', 'Oil + D3, nothing else; about 5 months.', 'Olio + D3, nient’altro; circa 5 mesi.')],
    ['mid', 'Nutri&Co', T3('Vitamine D3 végétale (lichen)', 'Plant vitamin D3 (lichen)', 'Vitamina D3 vegetale (lichene)'), T3('~20 € (≈ 4 €/mois)', '~€20 (≈ €4/month)', '~20 € (≈ 4 €/mese)'), T3('Version végane.', 'Vegan version.', 'Versione vegana.')]
  ],
  magnesium: [
    ['eco', 'Novoma', T3('Bisglycinate en poudre 250 g', 'Bisglycinate powder 250 g', 'Bisglicinato in polvere 250 g'), T3('~20 € (≈ 5 €/mois)', '~€20 (≈ €5/month)', '~20 € (≈ 5 €/mese)'), T3('200 mg par dose : pile dans la limite conseillée.', '200 mg per dose: right within the advised limit.', '200 mg a dose: giusto nel limite consigliato.')],
    ['eco', 'Natural Elements', T3('Bisglycinate, 180 gélules', 'Bisglycinate, 180 capsules', 'Bisglicinato, 180 capsule'), T3('~14 € (≈ 5–7 €/mois)', '~€14 (≈ €5–7/month)', '~14 € (≈ 5–7 €/mese)'), T3('Étiquette : 3 gélules = 300 mg ; 2 gélules suffisent (200 mg).', 'Label: 3 capsules = 300 mg; 2 are enough (200 mg).', 'Etichetta: 3 capsule = 300 mg; ne bastano 2 (200 mg).')],
    ['mid', 'Novoma', T3('Bisglycinate + taurine + B6, 120 gélules', 'Bisglycinate + taurine + B6, 120 capsules', 'Bisglicinato + taurina + B6, 120 capsule'), T3('~21 € (≈ 15 €/mois)', '~€21 (≈ €15/month)', '~21 € (≈ 15 €/mese)'), T3('Plus pratique, plus cher ; la taurine et la B6 ne sont pas indispensables.', 'Handier, pricier; taurine and B6 aren’t essential.', 'Più pratico, più caro; taurina e B6 non sono indispensabili.')]
  ],
  omega3: [
    ['eco', 'Nutri&Co', T3('Oméga-3 EPAX®', 'Omega-3 EPAX®', 'Omega-3 EPAX®'), T3('~15–20 € (≈ 17 €/mois)', '~€15–20 (≈ €17/month)', '~15–20 € (≈ 17 €/mese)'), T3('Petits poissons (moins de métaux lourds), huile peu oxydée.', 'Small fish (fewer heavy metals), low-oxidation oil.', 'Pesci piccoli (meno metalli pesanti), olio poco ossidato.')],
    ['mid', 'Nutripure', T3('Oméga-3 EPAX®', 'Omega-3 EPAX®', 'Omega-3 EPAX®'), T3('~26 €/mois (~16 € en grand format)', '~€26/month (~€16 in a big pack)', '~26 €/mese (~16 € formato grande)'), T3('Très dosé en EPA + DHA.', 'High EPA + DHA dose.', 'Molto dosato in EPA + DHA.')],
    ['top', 'Nutrimuscle', T3('Oméga-3 EPAX®', 'Omega-3 EPAX®', 'Omega-3 EPAX®'), T3('~30 €', '~€30', '~30 €'), T3('Le plus concentré (4 capsules par jour), oxydation très basse.', 'Most concentrated (4 capsules a day), very low oxidation.', 'Il più concentrato (4 capsule al giorno), ossidazione molto bassa.')]
  ],
  veg_protein: [
    ['eco', 'MyProtein', T3('Isolat de protéine de pois, 2,7 kg', 'Pea protein isolate, 2.7 kg', 'Proteine isolate di pisello, 2,7 kg'), T3('~15–20 €/kg', '~€15–20/kg', '~15–20 €/kg'), T3('Pois seul, sans arôme : goût terreux, assez salé.', 'Pea only, unflavoured: earthy taste, fairly salty.', 'Solo pisello, senza aromi: gusto terroso, piuttosto salato.')],
    ['mid', 'Nutripure', T3('Protéine végétale bio (pois + riz), 750 g', 'Organic plant protein (pea + rice), 750 g', 'Proteine vegetali bio (pisello + riso), 750 g'), T3('~40–43 €/kg', '~€40–43/kg', '~40–43 €/kg'), T3('Mélange pois + riz, fabriqué en France.', 'Pea + rice blend, made in France.', 'Mix pisello + riso, prodotto in Francia.')],
    ['mid', 'Dynveo', T3('Protéines végétales bio (pois, riz, courge, chanvre), 1 kg', 'Organic plant protein (pea, rice, pumpkin, hemp), 1 kg', 'Proteine vegetali bio (pisello, riso, zucca, canapa), 1 kg'), T3('~45 €/kg', '~€45/kg', '~45 €/kg'), T3('Certificat d’analyse par lot, métaux lourds compris : le meilleur choix sur ce point.', 'Lab certificate per batch, heavy metals included: the best pick on that point.', 'Certificato di analisi per lotto, metalli pesanti compresi: la scelta migliore su questo punto.')],
    ['top', 'Nutri&Co', T3('Protéine végétale bio, 500 g', 'Organic plant protein, 500 g', 'Proteine vegetali bio, 500 g'), T3('~60 €/kg', '~€60/kg', '~60 €/kg'), T3('Seulement 61 % de protéines : chère pour ce qu’elle apporte.', 'Only 61% protein: pricey for what you get.', 'Solo 61% di proteine: cara per quello che dà.')]
  ],
  casein: [
    ['eco', 'Applied Nutrition', T3('100% Casein, 1,8 kg', '100% Casein, 1.8 kg', '100% Casein, 1,8 kg'), T3('~32 €/kg', '~€32/kg', '~32 €/kg'), T3('Contrôlée antidopage (Informed Sport) ; contient des édulcorants.', 'Anti-doping tested (Informed Sport); contains sweeteners.', 'Controllata antidoping (Informed Sport); contiene edulcoranti.')],
    ['mid', 'Nutrimuscle', T3('Caséine micellaire native, 1 kg', 'Native micellar casein, 1 kg', 'Caseina micellare nativa, 1 kg'), T3('~41–43 €/kg', '~€41–43/kg', '~41–43 €/kg'), T3('Première de plusieurs comparatifs, analyses publiées.', 'Top of several reviews, published lab tests.', 'Prima in diversi confronti, analisi pubblicate.')],
    ['top', 'MyProtein', T3('Caséine micellaire sans arôme, 900 g', 'Unflavoured micellar casein, 900 g', 'Caseina micellare senza aromi, 900 g'), T3('~37–50 €/kg selon les promos', '~€37–50/kg depending on sales', '~37–50 €/kg secondo le offerte'), T3('Caséine seule, sans édulcorant ni arôme.', 'Casein only, no sweetener or flavouring.', 'Solo caseina, senza edulcoranti né aromi.')]
  ],
  electrolytes: [
    ['eco', 'Bulk', T3('Électrolytes en poudre, nature, 500 g', 'Electrolyte powder, unflavoured, 500 g', 'Elettroliti in polvere, neutri, 500 g'), T3('~35 € (≈ 0,14 € la dose)', '~€35 (≈ €0.14 per dose)', '~35 € (≈ 0,14 € a dose)'), T3('517 mg de sodium par dose, sans sucre ni édulcorant.', '517 mg sodium per dose, no sugar or sweetener.', '517 mg di sodio a dose, senza zucchero né edulcoranti.')],
    ['eco', 'Decathlon', T3('Tablettes effervescentes sans sucre', 'Sugar-free effervescent tablets', 'Compresse effervescenti senza zucchero'), T3('~0,30–0,35 € la tablette', '~€0.30–0.35 per tablet', '~0,30–0,35 € a compressa'), T3('Environ 250 mg de sodium, en magasin.', 'About 250 mg sodium, available in store.', 'Circa 250 mg di sodio, in negozio.')],
    ['mid', 'Nutri&Co', T3('Électrolytes, 15 comprimés', 'Electrolytes, 15 tablets', 'Elettroliti, 15 compresse'), T3('~9,90 € (≈ 0,66 € le comprimé)', '~€9.90 (≈ €0.66 per tablet)', '~9,90 € (≈ 0,66 € a compressa)'), T3('300 mg de sodium et 300 mg de potassium, sans sucre.', '300 mg sodium and 300 mg potassium, sugar-free.', '300 mg di sodio e 300 mg di potassio, senza zucchero.')]
  ]
};
