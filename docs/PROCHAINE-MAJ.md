# À faire à la prochaine MAJ de Raptor Gym

(Ne rien commencer avant que Valentin demande la MAJ.)

**Avant de commencer** : la 1.59 est en ligne (cache v66, prochaine version v67), voir docs/MAJ-1.59.md et worker/README.md ; avant : 1.58 (docs/MAJ-1.58.md), 1.57 (docs/MAJ-1.57.md et docs/COEFFICIENTS.md). Partir de GitHub. Règle (12 déc. 2026) : à chaque version, mettre en ligne directement, sans attendre que Valentin le demande. Relire la zone « Mes idées » du Google Doc de Valentin « fonctionnalitées / idee pour app sport valentin » (s'il le partage).

## Pistes après la 1.62
- « Voir la fiche » dans l'éditeur : jamais testé sur le vrai iPhone.
- `dev/t155.py` : 2 contrôles sur l'alternance par semaines échouent le 21 déc. 2026, aussi sans la 1.62 (le test dépend sans doute de la date du jour) ; à revoir.
- Éditeur de programme : « 1 séances par semaine » (singulier à corriger).

## Pistes après la 1.61
- Rappel de sauvegarde : jamais testé sur le vrai iPhone.
- `dev/smoke.py` : « carte de sauvegarde après 1 séance » échoue (déjà en 1.60) ; vérifier si la carte est juste repliée.

## Pistes après la 1.59
- Notifications : jamais testées sur le vrai iPhone (permission, réception écran verrouillé, toucher → ouverture, heure d'été). Si Valentin ne reçoit rien : regarder Cloudflare → raptor-gym-push → Logs, et le bouton « Envoyer une notification test ».
- Possibles suites : rappel « eau » qui s'arrête une fois l'objectif atteint, un abonnement par profil, rappel de pesée / photos, heures différentes selon le jour de la semaine.

## Pistes après la 1.58
- « Changer l'exo » : jamais testé sur le vrai iPhone. Possible suite : le même bouton pour une séance en cours (aujourd'hui seulement l'éditeur de programme, et « Faire plutôt » pour l'alternance).

## Pistes après la 1.57
- Coefficients (1.57) : estimations par rôle, pas des mesures ; demander à Valentin s'il veut ajuster des familles entières (ex. dips génériques, chin-ups, soulevé de terre). Le coach IA et le QCM de création de programme n'utilisent pas encore les séries directes / pondérées.
- Un exercice perso ou importé n'a pas de table : il garde l'ancien 1 / ½ (pas de réglage à la main pour un muscle non listé).

## Pistes après la 1.56
- Fréquence du programme (1× à 4×) : jamais testée sur le vrai iPhone. Possible suite : fréquence par séance (haut 2×, bas 1×), la donner au coach IA, la proposer dans le QCM de création.

## Pistes après la 1.55
- Alternance par semaines : jamais testée sur le vrai iPhone. Choix faits sans lui : 4 / 5 / 6 semaines proposées + autre durée (1 à 12) ; bloc compté depuis la 1re séance faite avec l'exercice en cours ; un changement à la main démarre un nouveau bloc. Codes Arnold x1 régénérés avec des blocs de 5 semaines (il peut changer).
- Arnold x2 : seules 3 fourchettes différaient du principal d'après le PDF (tractions 6–10, Arnold press 8–12, abduction 2 × 12–20) ; fentes bulgares (6–10 en x2, 8–12 en x1) et relevés de jambes à revérifier avec lui.
- Idée : afficher dans la carte de séance « semaine 2 / 5 » pour une alternance par semaines.

## Pistes après la 1.54
- Aliments Ciqual : noms italiens = noms anglais (traduire les plus courants si un ami italien s'en sert) ; portions par unité (« 1 yaourt ») pour les plus courants ; les montrer à l'IA par recherche locale plutôt que la liste entière.
- Décors dessinés par code : les refaire plus détaillés si Valentin trouve qu'ils détonnent à côté des anciens.
- À vérifier sur iPhone : interrupteurs des programmes (attribut `switch`, iOS 17.4+), polices Hiragino Mincho / Optima, verre givré de Glacier.
- Proposé : un seul programme actif à la fois en option ? (aujourd'hui plusieurs possibles.)

## Pistes après la 1.53
- Clean Girl : Valentin voulait « le même délire que l'appli de danse de Manon » ; jamais vue par Claude, interprétée « danse classique ». Lui demander une capture si ça ne colle pas.
- lb : calculateur de disques en livres (disques 45/35/25/10/5/2,5 lb) si un ami l'utilise ; choix kg/lb dans la page de bienvenue.
- À vérifier sur iPhone : polices Didot / Avenir Next Condensed, grille Néon qui défile, transition des couleurs du halo.

## Pistes après la 1.52
- Profils : à tester sur le vrai iPhone (rechargement de l'appli au changement, icône, photos par profil). Idée : un raccourci vers le changement de profil depuis l'accueil si Valentin s'en sert souvent.
- Alternance : l'appliquer aussi depuis une séance (« alterner la prochaine fois avec… ») si besoin.

## Proposé, en attente de sa réponse
- % de la semaine (13 déc.) : le calculer en séries validées / séries prévues du programme (aujourd'hui il baisse quand on choisit des exercices). Pas encore validé.

## Fait en 1.40 à 1.54 (ne plus refaire)
- 1.40 : réglage Caméra, muscles prioritaires du QCM, idées de repas IA.
- 1.41 : marques de compléments par prix, vérification de cohérence, photos d'exercices.
- 1.42 : fréquence des compléments, Tasty Crousty (estimé), seated row pronation, tirage archer, vidéos TikTok. Sigrossi abandonné (n'existe pas, dit Valentin).
- 1.43 : historique du coach IA, ordre des blocs (ajout en haut, séances en haut de l'accueil).
- 1.44 : compléments = comprimé / gélule / dose, nombre par jour, quantité par unité.
- 1.45 : « Besoin couvert · maximum X : OK » au lieu d'un pourcentage au-dessus de 100 %.
- 1.46 : « Développé militaire (haltères) » (ex « épaules haltères, debout ») + recherche.
- 1.47 : accueil accessible pendant une séance, « Reprendre » ; alerte avant de remplacer la séance en cours.
- 1.48 : résumé et conseils de l'IA après une séance.
- 1.49 : « Ma check-list » de défis (Corps → Records).
- 1.50 : bonhomme animé refait sur les 248 exercices.
- 1.51 : 7 esthétiques (accent d'esthétique activable), Réglages en 8 rubriques, accueil : 2 rappels visibles et le reste replié, Nutrition : « Outils » au lieu de « Calculateur ».
- 1.55 : alternance : séries / fourchette / repos propres à chaque exercice alterné, rythme « toutes les N semaines » ; dips focus pecs et focus triceps.
- 1.54 : 3 252 aliments Ciqual 2025, 7 décors d'avatar, esthétiques Cosmos / Zen / Glacier / Or, supersets (halo, liaison, A1/A2), programmes actifs / désactivés.
- 1.53 : halo par esthétique et par onglet (plus écrasé par Noël), décors plein écran par esthétique, Clean Girl danse classique, unité lb.
- 1.59 : vraies notifications (séance, repas, eau) par Web Push + Cloudflare Worker gratuit.
- 1.52 : plusieurs profils (3 max, en haut des Réglages, clé IA partagée) ; exercices en alternance dans un programme (A/B/C par séance faite, changement à la main en séance).

## Étoffer la partie Avatar (idée de Valentin, 20 déc. 2026, en attente de son choix)
Quêtes du jour / de la semaine qui tournent ; chaînes de quêtes avec titre ; titres et badges sous le nom ; quêtes liées à l'eau, aux micronutriments, à la check-list, aux muscles prioritaires ; boss du mois ; plus de dinos et de tenues par esthétique ; avatar qui s'entraîne pendant une séance ; un avatar par profil, défis entre amis par code.

## Autres pistes
- Check-list : cocher tout seul les défis de perf (exercice + kg + répétitions).
- Compter les comprimés cochés dans les jauges de micronutriments et le bilan du mois (proposé après la 1.44).
- Tasty Crousty : affiner les estimations si Valentin pèse une barquette (Daily / Original).
- Confirmer que « Archer » = l'exercice qu'il voulait.
- Marques pour protéine végétale, caséine, électrolytes (prix français fiables à trouver) ; revérifier les prix de js/brands.js tous les quelques mois.
- Plus de photos d'exercices (46 sans photo).
- Tester l'IA avec une vraie clé sur l'iPhone (analyse de repas, coach, idées de repas, analyse de séance).
- Pas / sommeil par raccourci iOS : bloqué (le raccourci ouvre Safari, données séparées de l'appli installée).
