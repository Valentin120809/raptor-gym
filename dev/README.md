# Outils de test (pas utilisés par l'appli)

- `smoke.py` : test rapide de toute l'appli (onglets FR/EN/IT, carte de sauvegarde, fiche exercice animée, 0 erreur JS).
- `shot.py` + `mvsheet.html` : planche des animations de tous les exercices (début, milieu, fin) pour vérifier les mouvements et le matériel.
  `BIG=1 python3 dev/shot.py /tmp/x.png "^cable_row"` (filtre = expression régulière sur l'id) ; `MID=1 … "" 0 30` = 30 premiers exercices.

Lancer depuis la racine du dépôt avec `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.
- `t137.py` (1.37 : bandeau de saison, calendrier de l'Avent, défi du mois, forme du jour, récupération, statistiques, régularité, anneaux, eau, import Strong / Hevy avec dev/fixtures/*.csv ; date figée au 12 déc. 2026 ; port 8777 ; captures /tmp/t137_*.png)
- `t138.py` (1.38 : assistant IA simulé (réglages, test de clé, repas décrit, étiquette, coach), recherche Open Food Facts simulée, photos d'exercices, niveaux de force, corps coloré par la récupération, séance « prête à X % », Ton année, minuteur d'intervalles, tendance du poids, masse grasse, liste de courses, image de partage, modifier une quantité, recopier les repas d'un jour, sauvegarde sans clé, 3 langues ; date figée au 12 déc. 2026 ; port 8778 ; captures /tmp/t138_*.png). Les appels réseau (openrouter.ai, Open Food Facts, raw.githubusercontent.com) sont interceptés par `page.route`.
- `t140.py` (1.40 : priorités du QCM, réglage Caméra, idées IA simulées ; port 8780).
- `t142.py` (1.42 : fréquence des compléments, Tasty Crousty, 2 exercices, boutons YouTube / TikTok, sw.js v48 ou plus, 3 langues ; port 8782)
- `t141.py` (1.41 : marques de compléments par prix dans la fiche du guide et sous le résultat du questionnaire, version 1.41, 3 photos d'exercices en plus, sw.js v47, 3 langues ; port 8781 ; captures /tmp/t141_*.png).
- `t143.py` (1.43 : historique des discussions du coach (IA simulée), ajout en haut des listes, ordre de l'accueil et de Nutrition, 3 langues ; port 8783 ; captures /tmp/t143_*.png).
- `movecheck.mjs` (1.50 : contrôle de toutes les animations, à lancer après tout changement de js/move.js : `node --experimental-default-type=module dev/movecheck.mjs` ; sens des coudes et des genoux, longueur des membres, sol, cadre).
- `t260.py` (port 8260 : tout ce qu'apporte la 2.6, sans les données Santé retirées). `t270.py` (port 8270 : écrans de la bienvenue sans défilement, série nutrition, saisons, recomposition, espaces). `flamecheck.mjs` couvre aussi la série nutrition et la recomposition.
- `move3dcheck.mjs` (2.5 : poses 3D des 250 exercices, 2 corps : longueurs, sol, sauts). `t250.py` (port 8950 : la 3D dans l'appli ; `SHOT=dossier` pour des captures). `body3d/` : `build.py <données MakeHuman> mv3d` fabrique les corps, `three-entry.js` liste ce que l'appli prend dans three.js (esbuild).
- `t151.py` (1.51 : 8 rubriques des Réglages, 7 esthétiques (accent suivi ou non, thème imposé, relance), accueil à 2 rappels, 3 langues ; port 8791 ; captures /tmp/t151_*.png).
- `t152.py` (1.52 : profils (création, bascule, icône, clé IA partagée, 3 max, renommer, supprimer) et exercices en alternance (rotation, changement en séance, éditeur, partage) ; 3 langues ; port 8792).
- `t150.py` (1.50 : fiche de 12 exercices en thème sombre, bonhomme dans son cadre et animé sans erreur pour chaque mouvement ; port 8790 ; captures /tmp/t150_*.png).
