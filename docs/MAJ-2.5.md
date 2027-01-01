# 2.5 (1er janv. 2027), cache v114 — mouvement des exercices en 3D

Demande : un mannequin réaliste dans les fiches, qu'on tourne et qu'on regarde sous tous les angles, avec les muscles travaillés en couleur. Fait pour les 250 exercices.

- **Fiche d'un exercice** : le mannequin 3D remplace le bonhomme 2D dès qu'il est chargé. Face / Profil / Dos / Dessus, pause, vitesse 1× / 0,5× / 0,25×, glisser pour tourner. Plein écran : incliner, zoomer, légende des muscles, toucher deux fois = vue de départ. La barre du tempo suit la 3D.
- Muscles principaux à la couleur d'accent, secondaires plus pâles. Corps homme ou femme selon `mySex()`.
- **Réglages → Apparence → Mouvement en 3D** (`settings.mv3d`, actif de base). Sans WebGL 2, hors connexion avant le 1er chargement ou réglage coupé : bonhomme 2D.
- **Poids** : environ 600 Ko, téléchargés une seule fois (12 s après l'ouverture ou à la 1re fiche), gardés par le service worker dans un cache à part, `C3D`, qui survit aux versions. **Si un fichier de `mv3d/` change : changer le nom de `C3D` dans sw.js.**
- `js/pose3d.js` : `solve(m, s, B)` tire la pose 3D de la pose 2D de `js/move.js` (`REC`, `props3`), donc une seule source de mouvement. Table `M3` = écart des mains, des pieds, rotation. `js/move3d.js` : moteur, matériel (`Kit`), caméra (`CAM`, `VIEWS`), gestes. Un seul moteur passe de fiche en fiche (`STACK`).
- Corps : `dev/body3d/` (MakeHuman, CC0) ; three.js 0.188.0 (MIT) ; voir `mv3d/LICENCES.txt`.
- Réparé au passage : presse pieds hauts / pieds bas, le plateau du bonhomme 2D ne suivait pas les pieds.
- Aide visuelle, pas un modèle biomécanique : les consignes écrites restent la référence.
- Pas testé sur un vrai iPhone (fluidité, batterie). Tests : `dev/t250.py`, `dev/move3dcheck.mjs`.
