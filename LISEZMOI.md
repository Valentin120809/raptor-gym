# Raptor Gym : le guide complet

Version 1.7, décembre 2026. Web app gratuite, sans compte, sans serveur, sans publicité, qui marche hors ligne.

---

# Partie 1 : ce qu'il faut savoir

## Ce que fait l'appli

**Séance**
- Démarrer une séance vide, depuis un programme, ou refaire une séance passée. Une séance en cours est reprise même si tu fermes l'appli.
- Pour chaque série : poids, reps (ou secondes pour le gainage), RPE de 1 à 10 par demi-points, type (normale, échauffement, dégressive, échec).
- Les valeurs de ta séance précédente s'affichent à côté ; un toucher les recopie.
- Supersets, notes par exercice et par séance, réordonner ou remplacer un exercice.
- Échauffement proposé automatiquement sur les gros exercices, calculé depuis ta charge de travail (par exemple 100 kg au squat : 20×10, 40×8, 60×5, 75×3, 90×1).
- Minuteur de repos lancé à chaque série validée, avec −15 s / +15 s. Deux boutons en haut de la séance coupent le son ou la vibration.
- L'écran reste allumé pendant la séance (réglable).
- À la fin : récapitulatif et nouveaux records.

**Surcharge progressive** : une suggestion discrète (+ charge, + 1 rep, garder ou −5 %) selon tes séries précédentes. Rien ne change sans que tu touches « Appliquer ». Pour les tractions et dips assistés, c'est inversé : moins d'assistance = progrès.

**Programmes** : crée, modifie et duplique tes programmes (séries, fourchette de reps, incrément, repos par exercice). 8 splits proposés à copier : Push/Pull/Legs, Upper/Lower, Full body 3 jours, Bro split, Arnold split, PHUL, PHAT, Push/Pull.

**Exercices** : 239 exercices et variantes, dont une trentaine unilatéraux. Chaque variante est un exercice à part, avec la précision entre parenthèses, par exemple « Développé couché (haltères, unilatéral) ». Chaque fiche contient :
- les muscles travaillés (en gras : les principaux). Touche une étiquette ou le dessin : tu restes sur la fiche, le dessin zoome sur ce muscle et son nom passe dans la couleur de l'appli. « Fiche complète du muscle » ouvre sa fiche détaillée, et « OK » te ramène à l'exercice ;
- l'exécution, les erreurs fréquentes et la respiration ;
- le tempo, avec une animation qui montre le rythme d'une répétition (descente, pause, montée, pause) en boucle ;
- tes records, la courbe de ton 1RM et ton historique ;
- un bouton qui ouvre des vidéos YouTube de l'exercice.

Tu peux aussi créer tes propres exercices.

**Anatomie** (onglet Exercices → Anatomie) : un corps réaliste de face et de dos. Touche un muscle pour zoomer dessus et voir son rôle, ses attaches, une explication et tous les exercices qui le travaillent. 24 muscles : cou, trapèzes, épaule avant, épaule côté, épaule arrière (les trois parties du deltoïde, séparées sur le dessin), coiffe des rotateurs, pectoraux, dentelé antérieur, dos, rhomboïdes, lombaires, biceps, triceps, avant-bras, abdos, obliques, fléchisseurs de hanche, fessiers, moyen fessier, quadriceps, adducteurs, ischio-jambiers, mollets, tibial antérieur.

La vue « 7 derniers jours » colore chaque muscle selon le nombre de séries de travail : gris = rien, rouge = 1 à 5 (trop peu), jaune = 6 à 9 (presque), vert = 10 à 20 (idéal), violet = plus de 20 (beaucoup).

**Outils** (onglet Séance) : calculateur de disques (dessine la barre chargée) et calculateur de 1RM (charge conseillée pour 1 à 12 reps).

**Progrès** : séances de la semaine, jours d'affilée et meilleure série, calendrier, volume par semaine, séries par muscle, records, poids et mensurations, historique. Ouvre une séance passée pour la modifier ou la refaire.

**Nutrition** : calcul des calories et des macros (formule de Mifflin-St Jeor). Tu indiques ta **date de naissance** (pas ton âge) : l'âge et tes objectifs se mettent à jour tout seuls chaque année. Le niveau d'activité est décrit en séances par semaine **et** en pas par jour. Ton nombre de pas moyen est dans l'app Santé. Le calculateur choisit lui-même les protéines (1,8 g/kg, 2 g/kg en perte de poids) et les lipides (25 % des calories) ; tu peux changer ces valeurs si tu veux. Journal du jour avec 127 aliments, saisie manuelle, ou saisie rapide en texte (« 150 g poulet, 200 g riz, 2 œufs ») que tu peux corriger avant d'ajouter.

**Réglages** (roue en haut à droite) : thème clair / sombre / auto, 11 couleurs + couleur perso, couleur de l'icône (identique à l'appli ou différente), langue (français, anglais, italien), minuteur, échauffement, vibrations, export / import des données.

## Ce que l'appli ne peut pas faire (limites d'une web app gratuite)
- Pas d'Apple Watch, pas de fréquence cardiaque, pas de Live Activity.
- iPhone verrouillé ou appli en arrière-plan : le minuteur reste juste, mais le son et la vibration n'arrivent qu'en rouvrant l'appli. L'option « Écran allumé » évite la mise en veille pendant la séance.
- La vibration de fin de repos peut ne pas fonctionner : Safari sur iPhone ne gère presque pas la vibration des sites web. Le son marche, sauf en mode silencieux.
- Pas de vidéo ni d'animation de démonstration intégrée pour chaque exercice : il faudrait filmer ou acheter 239 vidéos (l'appli deviendrait très lourde), ou intégrer des vidéos YouTube choisies une par une, qui ne marcheraient pas hors ligne et pourraient disparaître. Le bouton YouTube de chaque fiche ouvre directement les démonstrations.
- Pas d'IA pour les repas : la saisie rapide reconnaît les 127 aliments de la liste, sans internet.
- Les valeurs nutritionnelles sont des moyennes. Pour un produit précis, utilise la saisie manuelle avec l'étiquette.

## Tes données
- Tout est enregistré **uniquement sur ton iPhone**, dans l'appli. Rien n'est envoyé nulle part.
- **Si tu supprimes l'icône de l'écran d'accueil, tes données sont effacées.**
- Fais régulièrement Réglages → « Exporter mes données » et range le fichier dans Fichiers ou iCloud Drive. « Importer une sauvegarde » les remet.
- Le code de l'appli est public sur GitHub, mais tes séances ne le sont pas.

## Changer l'icône
L'iPhone fixe l'icône au moment de l'ajout sur l'écran d'accueil. Pour la changer : choisis la couleur dans Réglages, exporte tes données, supprime l'appli, rajoute-la depuis Safari, puis importe tes données.

## Mettre à jour l'appli plus tard
1. Sur GitHub, ouvre ton dépôt `raptor-gym` → « Add file » → « Upload files ».
2. Glisse **tous** les fichiers et dossiers de la nouvelle version, puis « Commit changes ».
3. Attends 1 à 2 minutes, puis ferme et rouvre l'appli deux fois sur l'iPhone : la première ouverture télécharge la mise à jour, la deuxième l'affiche.

---

# Partie 2 : mettre l'appli sur ton iPhone

À faire une seule fois, depuis ton PC, en 10 à 15 minutes environ.

## 1. Préparer les fichiers
Fais un clic droit sur `raptor-gym.zip` → « Extraire tout ». Tu obtiens un dossier avec `index.html`, `sw.js`, `manifest.webmanifest`, `LISEZMOI.md` et les dossiers `css`, `js` et `icons`.

## 2. Créer un compte GitHub
Va sur github.com → « Sign up ». Choisis un pseudo simple : il apparaîtra dans l'adresse de ton appli.

## 3. Créer le dépôt
En haut à droite : « + » → « New repository ».
- Repository name : `raptor-gym`
- Coche **Public** (obligatoire pour l'hébergement gratuit)
- Clique sur « Create repository ».

## 4. Envoyer les fichiers
1. Sur la page du dépôt, clique sur le lien **« uploading an existing file »**.
2. Ouvre le dossier extrait, sélectionne **tout son contenu** (Ctrl + A) et glisse-le dans la page. Les dossiers `css`, `js` et `icons` doivent apparaître dans la liste.
3. Clique sur **« Commit changes »** en bas.
4. Vérifie que `index.html` est à la racine du dépôt, pas dans un sous-dossier.

## 5. Mettre l'appli en ligne
Dans le dépôt : **Settings** → **Pages** (menu de gauche).
- Source : **Deploy from a branch**
- Branch : **main** et **/ (root)** → **Save**

Attends 1 à 2 minutes puis recharge la page. L'adresse s'affiche en haut : `https://TON-PSEUDO.github.io/raptor-gym/`. Ouvre-la sur ton PC pour vérifier que l'appli s'affiche.

## 6. Installer sur l'iPhone
1. Ouvre l'adresse dans **Safari** (pas Chrome).
2. Touche le bouton **Partager** → **« Sur l'écran d'accueil »**.
3. Laisse **« Ouvrir en tant qu'app web »** activé → **« Ajouter »**.
4. Ouvre Raptor Gym depuis l'écran d'accueil, puis ferme-la et rouvre-la une fois : elle est alors disponible hors ligne.

## 7. Premiers réglages conseillés
1. Réglages : choisis ton thème et ta couleur.
2. Nutrition → « Calculer mes objectifs » : date de naissance, taille, poids, objectif et activité.
3. Programmes : copie un split proposé ou crée ton programme.
4. Vérifie que ton iPhone n'est pas en mode silencieux si tu veux le son du minuteur.

## En cas de problème
- **Page 404 sur l'adresse** : attends encore quelques minutes, et vérifie que `index.html` est bien à la racine du dépôt et que Pages est sur `main` / `(root)`.
- **L'appli ne se met pas à jour** : ferme-la complètement deux fois (balaye-la vers le haut dans le sélecteur d'apps).
- **Pas de son à la fin du repos** : coupe le mode silencieux, vérifie le bouton « Son » en haut de la séance et garde l'appli ouverte.

---

Dessin anatomique : react-native-body-highlighter, licence MIT, © 2022 ELABBASSI Hicham.
