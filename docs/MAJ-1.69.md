# 1.69 (24 déc. 2026), cache v78 : corrections et finitions

Demande de Valentin : « Améliore l'application telle qu'elle est déjà ». Aucune nouvelle fonction.

## Bugs corrigés (reproduits sur la 1.68 avec dev/t170.py)
- Supersets : supprimer ou déplacer un exercice pouvait lier deux exercices au hasard (séance, éditeur, modification d'une séance). Un superset se déplace maintenant en bloc ; remplacer un exercice garde le lien.
- Nombres de 1 000 et plus : « 1 200 » était lu « 1 » (recette entière de 1 200 g ajoutée comme 1 g).
- Livres : une série cochée après une saisie, ou une séance modifiée, enregistrait des lb comme des kg. Colonne « Préc. », historique, comparaison et partage passent aussi en lb.
- Nutrition restait sur la veille si l'appli était restée ouverte la nuit.
- Grille « Régularité » : jours d'hiver décalés d'une case quand on la regarde en été (corrigé d'après le code, pas de test).

## Sécurité des saisies
- Modifier une séance, une recette ou des mensurations : demande avant de fermer si quelque chose a changé.
- « Retirer » une série validée demande confirmation.
- Le champ en cours est enregistré avant toute action (Safari ne le valide pas toujours).

## Affichage et vitesse
- Après une coche, la série suivante remonte au-dessus du minuteur et de l'avatar.
- Sous-titres sur deux lignes, alignés sous le titre ; chiffres jamais coupés (`--n`) ; dates du graphique lisibles.
- Zones de toucher plus grandes en séance ; interrupteurs dessinés pour Android et iOS avant 17.4.
- Historique : 40 séances puis « Voir les plus anciennes » ; texte de recherche des aliments calculé une fois.
