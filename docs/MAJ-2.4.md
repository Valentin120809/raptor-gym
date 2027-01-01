# 2.4 (1er janv. 2027), cache v113 — shaker maison

Demande : dans Nutrition, un shaker comme la page « Le shaker maison » de Valentin, mais réglé sur les réponses déjà données par chacun.

- **Nutrition → Outils → Shaker maison** : 5 questions (moment, faim, ventre, blender, priorités dans l'ordre), puis la recette. 3 onglets : Recette, Apports, Pour toi.
- Repris sans rien redemander : âge, objectif, calories et protéines du jour, poids, alimentation, lactose, aliments évités et allergies, caféine, santé, créatine conseillée, manques du bilan (`shIn()` dans app.js).
- Calculs dans `js/shaker.js` (`FLAV`, `flavours`, `build`) : part des calories du jour selon le moment (petit-déj 22 %, collation 15 %, repas 30 % : choix de Claude), protéines ≥ 0,25 g/kg ou 20 g par prise (ISSN 2017, PMC5477153), 60 g d'avoine au plus, puis lait et banane. 13 goûts classés selon la personne, macros et micronutriments tirés de FOODS.
- **Moins de 18 ans** : jamais « à la place d'un repas », portion jamais réduite, nourriture avant la poudre (réglable), pas de créatine, avis d'un médecin. Reins, grossesse ou traitement : ni poudre ni créatine de base, avis médical.
- Chia avant le lin (moins de cadmium) ; lin : 20 g par jour au maximum (BfR).
- Journal : une ligne pour le shaker avec ses micronutriments, une pour la poudre (micronutriments inconnus). Aussi : enregistrer en recette, liste de courses.
- Prix : ceux de la page de Valentin (1er janv. 2027), affichés seulement si toute la base est connue.
- Pas testé sur un vrai iPhone. Test : `dev/t240.py`.
