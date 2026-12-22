# Raptor Gym 1.64 (22 déc. 2026, cache v71)

- Corps → Semaine : sélecteur en haut « Séries prévues / Récupération » (`A.wkView`, `wkView`, `WKVIEWS`, `.wk-seg`) au lieu du bouton « Récupération » replié tout en bas.
- La vue Récupération est ouverte directement (corps, liste, note) ; « Séries prévues » est la vue au lancement. `A.recToggle` et `settings.recOpen` ne servent plus.
- Tests : `dev/t137.py`, `dev/t138.py` adaptés.
