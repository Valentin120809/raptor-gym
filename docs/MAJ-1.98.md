# Raptor Gym 1.98 (30 déc. 2026, cache v107)

Demande de Valentin : voir la part de chaque muscle sur un exercice, et comparer deux exercices.

- Fiche exercice → Muscles : liste « La part de chaque muscle » (`shareBlock`, `musShare`) : barre = coefficient (1.57), % = coefficient / somme des coefficients de l'exercice (arrondis à 100 %). Toucher une ligne choisit le muscle. Bouton « Comparer avec un autre exercice ».
- Comparateur (`cmpView`, état `xc`, actions `A.xcOpen/xcPick/xcChange/xcBack`, classes `.cmp-*`) : aussi en haut de la bibliothèque (Séance). Deux bonshommes, « En bref », muscle par muscle (×, %, barre), type, matériel, accent, reps, repos, RIR, 1RM estimé, nombre de séances.
- Ces parts sont des estimations (rôle dans le mouvement), pas des mesures : c'est écrit sous les listes. Entre deux exercices, c'est le × qui compte (le % dépend du nombre de muscles de l'exercice).
- Test : dev/t198.py (port 8826).
