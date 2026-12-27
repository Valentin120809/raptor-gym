# 1.95 (27 déc. 2026), cache v104 : des unités propres à chaque aliment

La liste d'unités dépend de l'aliment : tranche (jambon, blanc de poulet, pain, fromage), rondelle (saucisson, chorizo), part (pizza, tarte, gâteau, camembert), carré (chocolat), pot (yaourt, compote), canette, boîte (thon, sardines), dose ou boule (whey, glace), pièce. Les cuillères ne sont proposées que si l'aliment s'y prête (huiles, sauces, pâtes à tartiner, céréales, féculents cuits…). La saisie rapide comprend « 2 tranches de jambon », « 4 rondelles », « 2 pots », « 6 carrés ».

Les règles sont dans `SHAPES` et `spoonable` (js/engine.js), d'après le nom de l'aliment. Les poids d'une tranche, d'une pièce… sont des moyennes courantes, pas des mesures sourcées : les grammes restent affichés et modifiables.

Les lignes déjà enregistrées gardent leur unité. Jamais testé sur iPhone. Test : `dev/t195.py`.
