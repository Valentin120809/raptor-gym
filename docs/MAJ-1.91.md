# 1.91 (27 déc. 2026), cache v100 : quantités en cuillères et autres mesures

Partout où l'on saisit une quantité (ajout d'un aliment, « Modifier la quantité » du journal, saisie rapide, recette, résultats IA), une liste d'unités est à côté du nombre : g, c. à café, c. à soupe, et selon l'aliment pièce, portion, paquet, poignée, verre, bol, ml, cl. Les grammes obtenus sont affichés ; la dernière unité choisie pour un aliment est reproposée. La saisie rapide comprend « grande cuillère » et « petite cuillère ».

Poids : `E.spoonG` = USDA FoodData Central (1 tbsp, cuillère rase de 15 ml ; mayo 14 g, miel 21 g, sucre 12,5 g, farine 8 g…), café = un tiers. Huile : repère français 10 g / 5 g (inchangé). Aliment sans valeur : 15 g / 5 g (ordre de grandeur, pas une mesure). Verre 200, poignée 30, bol 40 à 250 g : valeurs déjà utilisées par la saisie rapide.

Jamais testé sur iPhone (roue de choix, largeur des lignes). Test : `dev/t191.py`.
