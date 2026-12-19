# MAJ 1.51 (20 déc. 2026) : esthétiques + audit de la logique (cache v57)

Demande : « différentes esthétiques (go muscu pro max, clean girl, power…), avec ou non les couleurs d'accent de chaque esthétique, et revoir toute l'appli (logique, placement) ».

## Esthétiques
- 7 ambiances dans Réglages → Apparence : Classique, Beast Mode (noir / rouge, majuscules italiques), Clean Girl (crème / rose poudré, très arrondi), Néon (presque noir, lueur cyan), Jurassic (jungle, vert acide), Mono (papier et encre, titres à empattements, sans halo), Rétro 16-bit (police à chasse fixe, contours noirs épais).
- Chaque esthétique = palette claire et/ou sombre + couleur d'accent + police + arrondis + halo (table `LOOKS` dans js/app.js, posée par `applyTheme()` en variables CSS) ; formes, bordures, titres : `html[data-look="…"]` à la fin de css/style.css.
- Interrupteur « Couleur d'accent de l'esthétique » (activé de base) : coupé, la couleur d'accent choisie par l'utilisateur reste partout ; la ligne des pastilles est grisée tant que l'accent suit l'esthétique.
- Beast Mode, Néon, Jurassic, Rétro imposent le thème sombre ; Clean Girl et Mono suivent Auto / Clair / Sombre. Les saisons passent par-dessus (halo de saison prioritaire).
- Texte sur fond d'accent : `var(--onacc, #fff)` (accents clairs comme le cyan ou le vert acide demandent du texte foncé).
- Le logo de l'écran d'accueil ne suit pas l'esthétique (il suit `settings.accent`).

## Audit
- Réglages : une page de ~9 600 px → menu de 8 rubriques + sous-pages (`SET_PAGES`, marqueurs `<!--P:x-->`). Toucher l'onglet Réglages dans une sous-page ramène au menu.
- Accueil : jusqu'à 5 cartes de rappel (forme, bilan micronutriments, bilan de semaine, stagnation, sauvegarde, Ton année) repoussaient la bibliothèque : 2 visibles, « Voir N autres rappels » déplie.
- Nutrition : section « Calculateur » renommée « Outils » (elle contient aussi le bilan du mois, les aliments évités, les courses) ; icône du bilan = bilan et plus la goutte.
- Pas fait (à proposer) : % de la semaine en séries validées / séries prévues ; fusionner les deux points d'entrée « Calculer mes objectifs » de Nutrition.

## Tests
- Nouveau `dev/t151.py`. Adaptés aux rubriques : welcome, nutri, t136, t137, t138, t140, t141.
- Pas testé sur le vrai iPhone : rendu des polices (ui-rounded, Avenir Next Condensed, ui-serif), flou et ombres, thème de barre d'état.
