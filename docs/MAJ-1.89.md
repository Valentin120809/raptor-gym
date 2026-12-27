# 1.89 (27 déc. 2026), cache v98 : pause, série nutrition, animations

**Pause** (`S.pauses` = `{ from, to, why, n }`, `to` nul = jusqu'à « Reprendre ») : vacances 🌴, malade 🤒, blessure 🩹, depuis aujourd'hui / lundi / la semaine dernière, 1 sem. à 1 mois ou libre. Jours en pause : ils ne comptent pas (sauf le 1er, pour ne pas « perdre » un jour) et l'objectif de la semaine baisse d'autant (`E.weekNeed`). `n` = la nutrition est aussi en pause (oui par défaut, sauf blessure). Rappels de séance (et de repas si `n`) coupés ; une pause datée qui finit ne les remet qu'à la prochaine ouverture de l'appli (le Worker n'a pas été changé).

**Série nutrition** 🥗 (`E.flame` réutilisée) : un jour compte si au moins 2 aliments sont notés (hors compléments), ou au choix si les protéines atteignent 90 % de l'objectif (`settings.nkMode`). Objectif 5 jours par semaine par défaut (`settings.nkGoal`, noté par semaine dans `S.nkGoals`). Pastille sur l'Accueil (sous la flamme) et dans Nutrition.

**Animations** : flamme qui vacille avec étincelles, salade qui sautille, emoji de pause (palmier qui se balance, etc.) avec flocons, chiffre qui défile, points de la semaine qui apparaissent puis ondulent quand elle est validée. Coupées si « Réduire les animations ».

Choix faits par Claude (critères et objectif nutrition, emojis) : à ajuster. Jamais testé sur iPhone. Tests : `dev/t189.py`, `dev/flamecheck.mjs`.
