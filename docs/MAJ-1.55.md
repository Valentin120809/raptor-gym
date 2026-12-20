# Raptor Gym 1.55 (20 déc. 2026, cache v62)

Demandes de Valentin (après l'import des programmes « Arnold x1 » et « Arnold x2 ») : « je veux pas que les alternances gardent les séries et la fourchette de l'exo principal », « les deux versions de dips », « un choix quand on clique sur l'alternance : de séance en séance ou un nombre de semaines après la première séance ».

## Réglages propres à chaque exercice alterné
- `item.alt` reste une liste d'ids (rétrocompatible). Nouveau `item.altSet[id] = { sets, min, max, inc, rest }`. Absent (anciennes données, anciens codes) : réglages de l'exercice principal (`altCfg`).
- Nouvelle alternance (`A.piAlt`) : même nombre de séries que le principal, fourchette logique du nouvel exercice (`defRange`), incrément `defInc`.
- Éditeur : les champs du principal d'abord, puis le bloc « En alternance » avec une ligne par exercice alterné (nom, ×, séries / reps / + kg / repos). `C.piField` reconnaît `data-alt` (mise à jour sur place, clavier iPhone gardé).
- Séance : `ex.altCfg` garde les réglages de chaque exercice du groupe ; « Faire plutôt » (`altSwap`) prend ceux de l'exercice choisi.

## Rythme de l'alternance
- Bouton en haut du bloc : « À chaque séance » ou « Toutes les 4 / 5 / 6 semaines » ou « Autre nombre de semaines… » (1 à 12). `item.altMode = { by: 'weeks', n }`, absent = à chaque séance.
- `E.altInfo(groupe, séances, mode)` lit l'historique : exercice en cours = celui de la dernière séance du groupe ; le bloc commence à la 1re séance de la suite de séances faites avec lui ; au bout de 7 × n jours (au jour près), on passe au suivant. Un changement à la main en séance démarre donc un nouveau bloc. Pas de date stockée.
- L'éditeur affiche « Prochaine séance : X · change dans N jours ».

## Dips
- `dips_chest` « Dips (focus pecs, buste penché) » (pecs ; triceps, épaules) et `dips_triceps` « Dips (focus triceps, buste droit) » (triceps ; pecs, épaules), variantes de `dips` (gardé pour les anciennes données). Animations `dipschest` / `dipsup` (move.js), photos free-exercise-db (Dips - Chest Version / Triceps Version), barres à dips dans gear.js, `dips_chest` dans le focus « bas des pectoraux ».

## Partage
- x[8] = ids (inchangé), x[9] = réglages [séries, min, max, incrément, repos] (null si absents), x[10] = semaines par bloc. Une ancienne version de l'appli ignore x[9] et x[10] (et retire les ids qu'elle ne connaît pas, comme `dips_chest`).

## Tests
`dev/t155.py` (port 8795). Codes Arnold x1 (alternance toutes les 5 semaines) et x2 (à chaque séance) régénérés dans la conversation, avec dips pecs / triceps.
