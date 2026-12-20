# Raptor Gym 1.57 (20 déc. 2026, cache v64)

Demande de Valentin : le ½ fixe des muscles secondaires est trop grossier (biceps 7,5/19 alors qu'il ne fait que 8 séries directes). Un coefficient par couple exercice × muscle.

- `js/coefs.js` (nouveau, listé dans sw.js) : règles par famille d'exercices, `buildCoefs` pose `ex.coef` ; 250 exercices, 725 couples. Détail et changements par muscle : `docs/COEFFICIENTS.md`. Contrôle : `dev/coefcheck.mjs`.
- engine.js : `coefOf`, `baseCoef`, `coefEdited`, `setCoefSource`, `muscleVolume` (pondéré + direct), `programVolume`, `weekProgress` avec directes.
- Corps : liste des muscles = pondéré fait/prévu + « dir. fait/prévu » dessous ; muscle choisi = ligne « dont X séries directes » + détail par exercice sous le corps ; feuille du muscle = prévu (× fréquence) et fait, coefficient et séries pondérées de chaque exercice. Toucher un coefficient ouvre le choix 1 / 0,5 / 0,25 / 0 (+ « valeur d'origine »), enregistré dans `settings.coef` (suit les sauvegardes).
- Les mêmes coefficients servent aux objectifs de la semaine, aux stats (muscles les plus travaillés) et à la récupération par muscle (avant : ½ aussi).
- Affichage des séries à 2 décimales (4,75).
- Choix faits sans lui : dips « génériques » = pecs 1 / triceps 0,5 (triceps 1 seulement sur « focus triceps » et dips entre bancs) ; tractions-chin-ups : biceps 0,5 ; soulevé de terre : lombaires 0,5, quads 0,5 ; abdos / lombaires en gainage de maintien = 0.
- Tests : dev/t157.py (port 8797) ; t156 adapté (la ligne du muscle a maintenant 2 lignes).
