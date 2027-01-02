# 2.7 (2 janv. 2027), cache v116 : retours de Valentin sur la 2.6

- **Série nutrition** (bug) : elle affichait 6 jours le samedi alors que rien n'était noté depuis le mardi. Cause : elle reprenait la règle de la flamme (jours du calendrier qui défilent tant que la semaine peut encore atteindre son objectif, 5 jours sur 7). Maintenant `E.dayStreak` : jours d'affilée avec au moins 1 aliment (ou les protéines atteintes) ; un jour vide la remet à 0 ; aujourd'hui pas encore noté ne casse rien ; les jours de pause sont sautés. L'objectif par semaine (`nkGoal`, `S.nkGoals`) n'existe plus. La flamme des séances garde la règle demandée en 1.88 (séances prévues par semaine).
- **Bienvenue** : chaque écran tient sans défiler (testé 375 × 667 et 393 × 660). Langue, poids et sexe en trois lignes ; esthétiques en rangée à glisser (`.lk-row`, `data-sx` = position gardée par `refreshSheet`) ; couleur toujours au choix, accents d'Iris compris (`A.wlAcc`) ; 4 étapes et boutons fixes.
- **Questionnaires** : réponses entières (les colonnes `1fr` débordaient : `minmax(0, 1fr)`, et une seule colonne pour « Mes compléments »), plus compactes dès 4 réponses, bouton de validation collé en bas (`.act-stick`).
- **Trouver mon split** : Hypertrophie, Force, Endurance musculaire.
- **Recomposition** : petit déficit (10 % des dépenses, 250 kcal au plus) et 2 g/kg de protéines ; maintien avant 18 ans ou IMC sous 20 (`planDelta`). Sources : Vargas-Molina 2026 (10.1007/s00421-026-06209-6), Murphy et Koehler 2022, Barakat 2020.
- **Saisons** : nouvel an le 31 décembre et le 1er janvier seulement, guirlande du 1er au 26 décembre seulement, décor retiré à minuit même si l'appli reste ouverte (`dayRoll`).
- **Données Santé retirées** : export, saisie, cases pas / kcal / sommeil / FC, signaux qui en dépendaient, envoi au coach. `js/health.js` → `js/gaps.js`. Reste : l'écart entre le profil et les pesées ou les séances notées dans l'appli, corrigé depuis « Ton profil » (`S.gap`).
- **Ronds de la semaine** : 26 px au lieu de 36.
- **Espaces** : un seul rythme, 12 px entre deux blocs, 24 px avant un titre, 8 px après (`.pad`, `.sec`, `.group`, `.foot`, `.top`).

Tests : `dev/t270.py`, `dev/flamecheck.mjs`, `dev/t260.py`, `dev/t189.py`, `dev/welcome.py`. Pas essayé sur un vrai iPhone.
