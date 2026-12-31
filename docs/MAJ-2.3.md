# 2.3 (31 déc. 2026), cache v112 — décors plein écran et transparence

Demande : des motifs moins « bruts de décoffrage », pousser chaque délire sans dénaturer l'appli, un fond plus grand qu'un coin, une transparence dosée ; Gym Bro (« on distingue pas que c'est un poids ») et Gym Girl (« plus girl que gym ») à revoir.

- **13 décors** dans `img/look/` (18 images avec les versions claires, environ 0,5 Mo, hors connexion). Gym Bro, Gym Girl, Beast : vrai matériel rendu en 3D. Clean Girl : satin et perles. Gothique : cathédrale sous la lune. Néon, Jurassic, Cosmos, Zen, Glacier, Or, Mono, Rétro : scènes complètes.
- **Gym Girl** : cœurs, police ronde et titres en dégradé retirés ; haltères, kettlebell, disques, titres de maillot (Barlow Condensed), un cœur gravé sur les disques.
- **Halo** : quatre lueurs sur toute la page (toutes les esthétiques, Classique compris).
- **Transparence** (Réglages → Apparence) : Non / Légère (de base) / Marquée. Dosage propre à chaque esthétique, plus discret pendant la séance. Pas en Classique, Mono, Rétro.
- Pastilles d'icône de l'accueil : une forme par esthétique (disque, arche, hexagone de glace, planète…). Feuilles et sélecteurs sombres : couleurs de l'esthétique au lieu du gris d'iOS.
- Vignettes du choix d'esthétique : le vrai décor. Corrigé au passage : la police des vignettes n'était pas appliquée (guillemets dans l'attribut style).
- Refaire une image : `dev/looks/build.py` (mode d'emploi en tête du fichier).
- Pas testé sur un vrai iPhone. Test : `dev/t230.py`.
