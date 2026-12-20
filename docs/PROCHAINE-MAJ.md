# À faire à la prochaine MAJ de Raptor Gym

(Ne rien commencer avant que Valentin demande la MAJ.)

**Avant de commencer** : la 1.54 est en ligne (cache v61, prochaine version v62), voir docs/MAJ-1.54.md. Partir de GitHub. Règle (12 déc. 2026) : à chaque version, mettre en ligne directement, sans attendre que Valentin le demande. Relire la zone « Mes idées » du Google Doc de Valentin « fonctionnalitées / idee pour app sport valentin » (s'il le partage).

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
- 1.54 : 3 252 aliments Ciqual 2025, 7 décors d'avatar, esthétiques Cosmos / Zen / Glacier / Or, supersets (halo, liaison, A1/A2), programmes actifs / désactivés.
- 1.53 : halo par esthétique et par onglet (plus écrasé par Noël), décors plein écran par esthétique, Clean Girl danse classique, unité lb.
- 1.52 : plusieurs profils (3 max, en haut des Réglages, clé IA partagée) ; exercices en alternance dans un programme (A/B/C par séance faite, changement à la main en séance).

## Rappels de séance par une vraie notification de l'appli (demande de Valentin, 12 déc. 2026)
Aujourd'hui (1.36) : fichier .ics ajouté au Calendrier, donc l'alerte vient du Calendrier et pas de l'appli.
- Une web app ne peut pas programmer seule une notification quand elle est fermée : il faut Web Push + un petit serveur qui envoie à l'heure.
- iPhone : iOS 16.4 ou plus, appli ajoutée à l'écran d'accueil, permission demandée après un toucher.
- Piste gratuite : Cloudflare Worker + Cron Trigger (5 par compte en gratuit, 100 000 requêtes/jour, 10 ms de CPU par exécution : tester que la signature VAPID et le chiffrement tiennent) + base D1 pour les abonnements. Heures du cron en UTC : gérer Europe/Paris et le changement d'heure.
- **Bloqué : Valentin doit créer le compte Cloudflare lui-même** (revérifier les conditions d'âge à l'inscription).
- Envoyé au serveur : abonnement push, jours, heure, fuseau, rien d'autre. Le dire dans l'appli et LISEZMOI.md. Désactiver le rappel = supprimer les données du serveur.
- Clé privée VAPID : secret du Worker, jamais dans le dépôt public.
- Garder le .ics en solution de secours ; dire à l'utilisateur de supprimer les anciens évènements du Calendrier (sinon double alerte).
- Modèle conseillé : Opus 5.5, effort élevé.

## Autres pistes
- Check-list : cocher tout seul les défis de perf (exercice + kg + répétitions).
- Compter les comprimés cochés dans les jauges de micronutriments et le bilan du mois (proposé après la 1.44).
- Tasty Crousty : affiner les estimations si Valentin pèse une barquette (Daily / Original).
- Confirmer que « Archer » = l'exercice qu'il voulait.
- Marques pour protéine végétale, caséine, électrolytes (prix français fiables à trouver) ; revérifier les prix de js/brands.js tous les quelques mois.
- Plus de photos d'exercices (46 sans photo).
- Tester l'IA avec une vraie clé sur l'iPhone (analyse de repas, coach, idées de repas, analyse de séance).
- Pas / sommeil par raccourci iOS : bloqué (le raccourci ouvre Safari, données séparées de l'appli installée).
