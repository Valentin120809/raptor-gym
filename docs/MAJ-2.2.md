# 2.2 (31 déc. 2026), cache v111 — « Tes lectures » : « lu » en bas des fiches, page refaite

Demande : « vu » moins facile à toucher (sinon les gens le touchent et les fiches disparaissent), page esthétique avec « Commencer à lire », « lu » tout en bas des fiches, carnet à jour.

- Plus aucun bouton « Lu » sur la page de présentation ni sur l'Accueil.
- Page refaite : bandeau à la couleur de l'appli (nombre de fiches, barre de progression), liste numérotée (✓ quand c'est lu), bouton collé en bas « Commencer à lire » / « Continuer ma lecture » / « Relire depuis le début ».
- Une fiche n'est cochée qu'avec le bouton **tout en bas** d'elle : « J'ai lu · fiche suivante », puis « J'ai tout lu » (`show(…, {path})` et `addPath` dans `js/carnet.js`).
- La liste reste pour toujours : bibliothèque de l'Accueil → « Mes lectures conseillées » (et Réglages → À propos). La carte d'Accueil ne part que quand tout est lu.
- Fiches lues propres à chaque profil (`carnet-lu`, `carnet-lu.<id>`) et incluses dans la sauvegarde.
- Carnet : comparé à la page privée « Carnet de muscu » de Valentin, texte identique (83 fiches, Version 8), rien à changer.
- Pas testé sur un vrai iPhone. Test : `dev/t200.py`.
