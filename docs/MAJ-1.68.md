# 1.68 (24 déc. 2026), cache v77 — retour en glissant

Demande de Valentin : glisser le doigt du bord gauche vers la droite pour revenir à la page précédente, comme sur iPhone.

- Départ à moins de 28 px du bord ; validé au-delà de 35 % de la largeur ou d'un geste rapide ; la page suit le doigt.
- Sous-page des Réglages, séance en cours (retour Accueil), zoom muscle dans Corps, sous-vues des feuilles, fermeture des feuilles.
- Rien sur les formulaires à enregistrer (`UNSAVED`), les alertes et les menus.
- Code : `backTarget` + `touchstart` dans js/app.js. Test : dev/t169.py. Pas testé sur un vrai iPhone.
