# 1.83 (27 déc. 2026), cache v92 : quêtes qui tournent, boss, marques à jour

Demande de Valentin : « Fait tout » (la liste des pistes en attente).

- Bonus de la semaine : 3 quêtes de séances fixes (`AV.WEEK_FIX`) + 4 tirées chaque lundi (`weekPicks`, `g.wkPick = { ws, ids }`), jamais les 4 de la semaine d'avant s'il en reste assez. La semaine de la mise à jour garde l'ancienne liste entière (`g.wkFrom`, posé dans `weekPicks` car le 1er affichage passe avant `gameFix`).
- 7 nouvelles quêtes de semaine : 6 exercices, boss attaqué 2 fois, 10 séries pondérées pour un muscle prioritaire, eau 4 jours, 10 micronutriments le même jour (90 % du besoin, comme les jauges vertes, sel exclu), compléments 4 jours, défi de la check-list. Tirées seulement si elles concernent la personne (`show`).
- Quêtes au long cours : boss différents (1 / 3 / 6 / 12), eau (7 / 30 / 90 jours ; l'appli garde 120 jours d'eau), check-list (1 / 5 / 15).
- Titre « Tueur de boss » (1 / 6 / 12 boss différents ; le même mois deux années de suite compte une fois).
- « Séries de quêtes avec titre » : déjà couvert par les objectifs à paliers et les titres à 3 rangs, rien ajouté.
- `gameStats` : les calculs lourds sont paresseux (getters), lus seulement si la quête est affichée.
- Choix de Claude : seuils et récompenses.

## Marques (js/brands.js), relevé du 27 déc. 2026
Protéine végétale, caséine, électrolytes ajoutés ; prix de la whey corrigés (nette hausse) ; créatine revérifiée, inchangée. Vitamine D, magnésium et oméga-3 : PAS revérifiés. Fourchette mensuelle de la whey : 30 à 55 € (≈ 30 g par jour à 34–60 €/kg).
Sources : topmuscu.fr (vegan, caséine, whey), nutriton-sante.com (végétales, analyses Dynveo), temple-de-la-whey.com (prix du 3 déc.), nocsy.fr et whey-isolate.fr (Nutri&Co), darwin-nutrition.fr et fitness-land.fr (créatine), touteslesbox.fr et meilleurs-electrolytes.com (électrolytes). Ces sites touchent souvent une commission.

## Regardé, pas changé
- Tasty Crousty : toujours aucune valeur officielle ; les estimations en ligne vont de 1 000 à 1 750 kcal la barquette, la nôtre (1 500 pour 750 g) est dedans.

Test : `dev/t183.py`.
