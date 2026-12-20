# Raptor Gym 1.52 (20 déc. 2026, cache v58)

## Plusieurs profils (demande de Valentin : gérer aussi la partie de sa copine sur son téléphone)
- Réglages, tout en haut (au-dessus des 8 rubriques) : section « Profils ». 3 profils maximum. Toucher un autre profil → menu « Passer sur … / Renommer / Supprimer » ; profil actif → « Renommer » seulement (on ne supprime pas le profil en cours).
- Registre `localStorage['raptorgym.profiles']` = `{ cur, list: [{id, name}], ai }`. Le 1er profil `p0` garde la clé `raptorgym.v1` et la base photos `raptorgym-photos` (rien ne bouge pour qui n'a qu'un profil, le registre n'existe pas tant qu'on n'ajoute pas de profil). Les autres : `raptorgym.v1.<id>` et `raptorgym-photos-<id>` (`profKey`, `profDb`, `PH.useDb` appelé avant tout accès photo, `PH.dropDb` à la suppression).
- Changer de profil = `save()`, `PR.cur`, `location.reload()` (tout l'état du module repart propre) ; message « Profil : X » via `sessionStorage.rgProf`.
- Profil neuf = vide, page de bienvenue complète (langue, réglages, QCM). Thème, couleur, esthétique, langue, saisons, avatar, coach IA (discussions) : par profil. **Clé IA partagée** : `PR.ai` recopiée dans le registre par `save()` dès que `'ai' in PR`, et posée dans `S.ai` au chargement.
- Couleur de l'icône (script de index.html) : lit le profil actif dans le registre.
- Export / import : inchangés, ils portent sur le profil actif.
- Pas de code de verrouillage (choix fait).

## Exercices en alternance dans un programme
- Éditeur de programme : sous chaque exercice, petit lien « ⇄ Alterner avec un autre exercice » (choix filtré sur le muscle principal). Ensuite bloc « Une séance sur deux avec : » (ou « À tour de rôle avec : » à 3) avec des pastilles supprimables, « + » tant qu'on est sous 3 exercices, et « Prochaine séance : … ».
- Données : `item.alt = [exId, …]` (1 ou 2 en plus de `item.exId`). `altGroup(it)`.
- Rotation : `E.altNext(groupe, workouts)` (engine.js) regarde la séance la plus récente qui contient un exercice du groupe et prend le suivant ; aucune → le premier. Donc par séance faite, et un changement manuel en séance compte tout seul. L'historique, les records et la progression restent sur l'exercice vraiment fait.
- Séance : l'exercice garde `ex.alt` ; étiquette « ⇄ En alternance avec … » sur la carte et entrée « Faire plutôt : … » dans le menu ⋯ (`A.exAlt`, `altSwap` : mêmes séries de travail, fourchette, progression, repos ; confirmation si des séries sont déjà validées).
- Partage d'un programme : `x[8]` = alternances (`x[7]` = créneau ou null), relues par `payloadToProgram` (exercices inconnus retirés, 2 max).
- Choisir un autre exercice pour un créneau retire ce même exercice de l'alternance.

## Test
`dev/t152.py` (port 8792) : 106 vérifications en 3 langues.
