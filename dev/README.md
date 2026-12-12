# Outils de test (pas utilisés par l'appli)

- `smoke.py` : test rapide de toute l'appli (onglets FR/EN/IT, carte de sauvegarde, fiche exercice animée, 0 erreur JS).
- `shot.py` + `mvsheet.html` : planche des animations de tous les exercices (début, milieu, fin) pour vérifier les mouvements et le matériel.
  `BIG=1 python3 dev/shot.py /tmp/x.png "^cable_row"` (filtre = expression régulière sur l'id) ; `MID=1 … "" 0 30` = 30 premiers exercices.

Lancer depuis la racine du dépôt avec `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.
- `t137.py` (1.37 : bandeau de saison, calendrier de l'Avent, défi du mois, forme du jour, récupération, statistiques, régularité, anneaux, eau, import Strong / Hevy avec dev/fixtures/*.csv ; date figée au 12 déc. 2026 ; port 8777 ; captures /tmp/t137_*.png)
