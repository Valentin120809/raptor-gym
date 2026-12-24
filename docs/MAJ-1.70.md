# 1.70 (24 déc. 2026), cache v79 : bouton « Mettre à jour »

Demande de Valentin : le même bandeau que dans l'appli de danse de Manon (plie-et-plume).

- Au lancement et au retour dans l'appli, `updCheck` lit `sw.js?verif=…` en ligne (jamais le cache) et compare `VERSION`. Plus récente : bandeau `#upd` « Nouvelle version », bouton « Mettre à jour », croix (caché jusqu'au prochain lancement). Jamais pendant une séance, caché derrière une feuille ouverte.
- Réglages → À propos : « Rechercher une mise à jour » (ou « Mettre à jour »).
- `A.updGo` attend que le service worker actif réponde avec la nouvelle version (message `version`), puis recharge. Au bout d'environ 40 s sans succès : message, l'appli reste sur l'ancienne.
- **Ne jamais désinscrire le service worker** (ce que fait l'appli de Manon) : cela supprimerait l'abonnement aux notifications.
- À chaque version : changer `VERSION` dans `js/app.js` ET `sw.js` (contrôlé par `dev/t171.py`), plus `CACHE`.
- Le bouton n'apparaît qu'à partir de la version qui suit la 1.70. Pas testé sur un vrai iPhone.
