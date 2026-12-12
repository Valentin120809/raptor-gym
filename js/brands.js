// v1.41 : marques reconnues pour les compléments les plus utiles, rangées par prix.
// Repères relevés en ligne en 2026 (comparatifs Darwin Nutrition, Quentin Fitlife, EDP Nutrition, sites et fiches Decathlon) ;
// ces sites touchent souvent une commission : on n'a gardé que des marques citées par plusieurs sources ou testées par lots.
// Les prix changent souvent (promotions fréquentes, surtout MyProtein) : l'appli dit toujours « environ » et « vérifie avant d'acheter ».
// Ligne = [niveau, marque, produit {fr,en,it}, prix affiché {fr,en,it}, remarque {fr,en,it}]
// niveau : 'eco' = petit prix, 'mid' = bon rapport qualité-prix, 'top' = haut de gamme. Aucun lien, aucun code promo.
const T3 = (fr, en, it) => ({ fr, en, it });

export const BRANDS = {
  whey: [
    ['eco', 'MyProtein', T3('Impact Whey (concentrée)', 'Impact Whey (concentrate)', 'Impact Whey (concentrata)'), T3('~18 €/kg en promo, ~30 €/kg sinon', '~€18/kg on sale, ~€30/kg otherwise', '~18 €/kg in offerta, ~30 €/kg altrimenti'), T3('Promos presque permanentes : n’achète jamais au prix plein.', 'Near-constant sales: never pay full price.', 'Offerte quasi continue: non pagare mai il prezzo pieno.')],
    ['eco', 'Decathlon', T3('Whey protéine (concentrée)', 'Whey protein (concentrate)', 'Whey protein (concentrata)'), T3('~33–36 €/kg', '~€33–36/kg', '~33–36 €/kg'), T3('Fabriquée en France, en magasin tout de suite.', 'Made in France, available in store.', 'Prodotta in Francia, subito in negozio.')],
    ['mid', 'Nutrimuscle', T3('Whey native', 'Native whey', 'Whey nativa'), T3('~39 €/kg', '~€39/kg', '~39 €/kg'), T3('Lait français, analyses publiées.', 'French milk, published lab tests.', 'Latte francese, analisi pubblicate.')],
    ['mid', 'AM Nutrition', T3('Pure Whey isolate native', 'Pure Whey native isolate', 'Pure Whey isolato nativo'), T3('~43 €/kg', '~€43/kg', '~43 €/kg'), T3('Isolate : moins de lactose.', 'Isolate: less lactose.', 'Isolato: meno lattosio.')],
    ['top', 'Nutripure', T3('Whey native', 'Native whey', 'Whey nativa'), T3('~46 €/kg', '~€46/kg', '~46 €/kg'), T3('Très riche en protéines, sans additifs inutiles.', 'Very high protein, no needless additives.', 'Molto ricca di proteine, senza additivi inutili.')],
    ['top', 'Nutri&Co', T3('Whey isolate native', 'Native whey isolate', 'Whey isolato nativo'), T3('~50 €/kg', '~€50/kg', '~50 €/kg'), T3('Sans lactose, très bien notée, mais la plus chère.', 'Lactose-free, top rated, but the priciest.', 'Senza lattosio, molto apprezzata, ma la più cara.')]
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
  ]
};
