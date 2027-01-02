# À faire à la prochaine MAJ de Raptor Gym

(Ne rien commencer avant que Valentin demande la MAJ.)

**Avant de commencer** : la 2.7 est en ligne (cache v116, prochaine version v117), voir docs/MAJ-2.7.md. Partir de GitHub. Règle (12 déc. 2026) : à chaque version, mettre en ligne directement, sans attendre que Valentin le demande. Relire la zone « Mes idées » du Google Doc de Valentin « fonctionnalitées / idee pour app sport valentin » (s'il le partage).

## Pistes après la 2.7
- À voir sur le vrai iPhone : hauteur des écrans de bienvenue dans Safari, rangée d'esthétiques à faire glisser, espaces.
- Nouvel écran ou bloc : garder le rythme 12 / 24 / 8 px (règles « un seul rythme vertical » dans style.css) et vérifier à 375 × 667.

## Pistes après la 2.6
- À voir sur le vrai iPhone : micro du clavier pour « Dicter », notification de pesée, curseur de la fiche aliment, lisibilité du fondu.
- Données Santé (export, saisie, cases pas / kcal / sommeil / FC) : retirées en 2.7 à sa demande. Ne pas reproposer tant que ce n'est pas une connexion directe (impossible en web app).
- Apple Watch : impossible pour une web app.
- Seuils des signaux de séance choisis par Claude : à ajuster selon le ressenti de Valentin.

## Pistes après la 2.5
- 3D : à voir sur le vrai iPhone (fluidité, batterie, angle de départ de chaque exercice). Suites possibles : la 3D dans le comparateur et pendant la séance, mains qui se ferment sur la barre, mannequin dans le minuteur de repos.

## Pistes après la 2.4
- Shaker maison : jamais testé sur le vrai iPhone ; part des calories selon le moment choisie par Claude ; prix de la base à revérifier de temps en temps.

## Pistes après la 2.2
- « Tes lectures » : à voir sur le vrai iPhone (page, bouton en bas des fiches). Retour à attendre : assez dur de cocher « lu » ?

## Pistes après la 2.3
- Décors et transparence : à juger sur le vrai iPhone (lisibilité, fluidité du défilement avec le flou). Force réglable esthétique par esthétique : `LOOKS[x].fx` et `tr`.
- Idée proposée : décors d'avatar assortis (salle rose, salle de fonte, crypte).

## Pistes après la 2.0
- « Tes lectures » : choix des fiches fait par Claude, à ajuster selon le ressenti de Valentin ; jamais testé sur iPhone. Idées : la fiche 48 quand un exercice stagne, la fiche 5 pendant le repos.

## Retiré en 1.97
- Activité de l'app Santé et macros ajustées : essayé en 1.96, Valentin n'en veut pas. Ne pas reproposer (ni sommeil, ni suivi IA lié à ça).
- `dev/t157.py` échoue le lundi (données de test) : à corriger.

## Pistes après la 1.98
- Comparateur : jamais testé sur le vrai iPhone. Suite possible : « Remplacer dans mon programme » depuis le comparateur.

## Pistes après la 1.95
- Unités par aliment : poids moyens choisis par Claude (tranche de jambon 40 g, rondelle 5 g…), à ajuster selon ce que Valentin mange ; les noms inhabituels (produits scannés) peuvent n'avoir que les grammes.

## Pistes après la 1.93
- Exercices sans photo fidèle (47) : chercher une autre source libre si Valentin en veut plus.

## Pistes après la 1.92
- IA : essayer photo et texte avec la vraie clé sur l'iPhone ; en cas d'erreur, demander le message exact entre parenthèses.

## Pistes après la 1.91
- À vérifier sur iPhone : liste des unités. Poids des cuillères à ajuster si Valentin pèse les siennes (cuillère bombée = plus).

## Pistes après la 1.90
- À vérifier sur le vrai iPhone : hauteur de la barre du bas, haut de l’appli, taille des 12 mois (3 par ligne ; 2 par ligne si trop petit).

## Pistes après la 1.89
- À vérifier sur iPhone : animations, pastilles de l'Accueil. Critères de la série nutrition choisis par Claude.

## Pistes après la 1.88
- À vérifier sur le vrai iPhone : fluidité des sélecteurs de Corps, glisser la pastille au doigt, bulle de la barre d'onglets.
- Flamme : règle choisie par Claude (semaine finie sans le compte = éteinte). Pause faite en 1.89.

## Pistes après la 1.87
- Couleurs des rangs : laissées comme en 1.86, à décider avec Valentin (« pour les rangs c'est autre chose »).
- Sans repère : 7 exercices à l'élastique et la planche de Copenhague.

## Pistes après la 1.86
- Rangs : jamais testés sur iPhone. Suites possibles : évolution du rang dans le temps, muscle en retard ajouté d’un geste aux muscles prioritaires.

## Pistes après la 1.83
- Quêtes de la semaine, titre et quêtes de boss : jamais testés sur iPhone ; seuils et récompenses choisis par Claude.
- Marques : revérifier vitamine D, magnésium et oméga-3 (pas faits en 1.83), et le reste au printemps 2027.

## Pistes après la 1.82
- Bienvenue : homme / femme fait en 1.84. RIR / RPE et notifications de séance écartés (démarrage court), à rouvrir seulement si Valentin les demande.

## Pistes après la 1.80
- Boss du mois : en ligne le 27 déc. 2026, jamais testé sur iPhone. Choix faits par Claude, à ajuster selon le ressenti de Valentin : 80 % des séances attendues, dégâts 100 / 120 / 150, +50 pour un record, coffre en or. Titre et quêtes de boss : faits en 1.83.

## Décidé : pas de « repos plus long quand les reps chutent » (26 déc. 2026)
Demandé seulement si une source solide le justifie. Ce n'est pas le cas :
- Prouvé : un repos plus long fait garder plus de reps (ex. couché 1 min contre 2 à 5 min, PMID 24045632 ; 1 min contre 3 min, PMID 18076244). Déjà pris en compte dans les repos conseillés de la 1.71.
- Pas prouvé : que ça fasse plus de muscle au-delà de 90 s (Singer 2024, 9 études, doi 10.3389/fspor.2024.1429789 : rien de net). Souza-Junior 2011 (PMC3215636) : repos réduit de 2 min à 30 s, moins de volume, mais mêmes gains (sujets sous créatine).
- Aucune étude trouvée ne teste la règle « les reps chutent, donc allonger », ni ne donne un seuil. Repos choisi librement (3,7 min) contre 2 à 3 min : pas plus de reps (IJES 15(8), résumé de congrès).
- À rouvrir seulement si une étude teste cette règle.

## Pistes après la 1.77
- Dinos : rythme réglé par Valentin en 1.78 (8 et 30 séances) ; récompenses choisies par Claude ; jamais testés sur iPhone.

## Pistes après la 1.76
- Récupération : barème choisi (dose / 5, 24 à 96 h) à ajuster selon le ressenti de Valentin ; jamais testé sur iPhone.

## Pistes après la 1.75
- À vérifier sur iPhone : texte de la suggestion, durées du repos après échauffement.

## Pistes après la 1.73
- Séance vide : jamais testée sur le vrai iPhone.
- Récupération (1.74) : % mesuré partout, heures vivantes ; jamais testé sur le vrai iPhone.

## Pistes après la 1.71
- Repos du QCM endurance (45 à 75 s) laissés tels quels.

## Pistes après la 1.70
- Bouton « Mettre à jour » : à vérifier sur le vrai iPhone à la prochaine version (bandeau, rechargement, notifications toujours actives).

## Pistes après la 1.69
- À vérifier sur le vrai iPhone : défilement vers la série suivante après une coche, zones de toucher, sous-titres sur deux lignes.
- Pas traité : l'avatar du repos peut encore cacher la coche de la série d'après la suivante ; « L 34 g » peut se couper en fin de ligne dans les recettes.

## Pistes après la 1.67
- Carnet : jamais testé sur le vrai iPhone (lecteur plein écran, liens, hors connexion). Suites possibles : lien vers la fiche 48 quand un exercice stagne, fiche 5 pendant le repos.
- Rien n'est payant et rien ne doit l'être avant le 12 août 2027 (décision de Valentin, encore à réfléchir).

## Pistes après la 1.66
- Avatar pendant le repos : pas testé sur le vrai iPhone. Proposé aussi : records sur l'accueil.

## Pistes après la 1.65
- Titres de l'avatar : noms et seuils choisis sans lui, à ajuster s'il veut. Pas testés sur le vrai iPhone.
- Widget iPhone : Valentin a dit d'oublier (24 déc.).

## Pistes après la 1.64
- 1.64 : sélecteur « Séries prévues / Récupération » en haut de Corps → Semaine, à tester sur iPhone.
- Jamais testé sur le vrai iPhone : quêtes du jour, défis cochés tout seuls, compléments dans les jauges, % de la semaine.

## Pistes après la 1.62
- « Voir la fiche » dans l'éditeur : jamais testé sur le vrai iPhone.

## Pistes après la 1.61
- Rappel de sauvegarde : jamais testé sur le vrai iPhone.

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

## Étoffer la partie Avatar (idée de Valentin, 20 déc. 2026)
Fait en 1.63, 1.65, 1.66, 1.80 et 1.83 : quêtes du jour et de la semaine, titres, quêtes eau / micronutriments / check-list / muscles prioritaires, boss. Reste : plus de dinos et de tenues par esthétique, défis entre amis par code.

## Autres pistes
- Tasty Crousty : affiner les estimations si Valentin pèse une barquette (Daily / Original).
- Confirmer que « Archer » = l'exercice qu'il voulait.
- Revérifier les prix de js/brands.js tous les quelques mois.
- Photos d'exercices : 47 sans photo (voir docs/MAJ-1.93.md).
- Tester l'IA avec une vraie clé sur l'iPhone (analyse de repas, coach, idées de repas, analyse de séance).
- Pas / sommeil par raccourci iOS : abandonné (voir 1.97).
