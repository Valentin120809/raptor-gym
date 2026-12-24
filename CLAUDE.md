# Raptor Gym — instructions pour Claude Code

Appli de musculation (PWA en HTML / CSS / JavaScript, sans framework ni serveur), faite pour Valentin (iPhone) et partageable à des amis : chacun garde ses données sur son téléphone. En ligne : https://valentin120809.github.io/raptor-gym/ (GitHub Pages, branche main, racine).

**Le dépôt est public** : ne jamais y mettre de clé d'API, de mot de passe ni d'information personnelle. Le texte du carnet de muscu et son code d'accès n'y vont jamais en clair (seulement `carnet/carnet.bin`, chiffré).

## Statut
- Version **1.68 en ligne** (24 déc. 2026), cache `raptor-gym-v77` dans sw.js. Prochaine version : **cache v78**. Numéro affiché dans Réglages → À propos : '1.68'. 1.68 = glisser depuis le bord gauche pour revenir en arrière (`backTarget` ; nouveau bouton retour : `data-a` finissant par `Back` ; nouveau formulaire à enregistrer : l'ajouter à `UNSAVED` ; `docs/MAJ-1.68.md`, test `dev/t169.py`). Avant : 1.67 = carnet de muscu chiffré, ouvert par un code (`js/carnet.js`, `carnet/`, `A.carnetCode/carnetOpen/carnetLock` ; `docs/MAJ-1.67.md`, test `dev/t168.py`). Avant : 1.66 = avatar qui s'entraîne au-dessus du minuteur de repos (`buddyHtml`, `settings.restBuddy` ; `docs/MAJ-1.66.md`, test `dev/t167.py`). Avant : 1.65 = titres sous le nom de l'avatar (`AV.TITLES`, `S.game.title`) et 8 photos d'exercices (`docs/MAJ-1.65.md`, test `dev/t166.py`). Avant : 1.64.2 = IA : nouveaux essais automatiques si le service est en panne ou saturé (`docs/MAJ-1.64.2.md`, test `dev/t165.py`). Avant : 1.64.1 = saisie rapide des repas corrigée (`E.parseMeal` : tartines, mesures de cuisine, `f.pc` ; `docs/MAJ-1.64.1.md`, test `dev/t164.py`). Avant : 1.64 = Corps → Semaine : sélecteur en haut « Séries prévues / Récupération » (`A.wkView` ; `docs/MAJ-1.64.md`). Avant : 1.63 = quêtes du jour, compléments dans les micronutriments, défis cochés tout seuls, % de la semaine en séries (`docs/MAJ-1.63.md`, test `dev/t163.py`). Avant : 1.62 = « Voir la fiche » depuis l'éditeur de programme (`.pi-card`, `.alt-name` → `A.exDetail` ; `docs/MAJ-1.62.md`, test `dev/t162.py`). Avant : 1.61 = notification de rappel de sauvegarde (`p.backup`, type `backup` dans le Worker ; `docs/MAJ-1.61.md`, test `dev/t161.py`). Avant : 1.60 = notifications de séance avec une heure par jour (`p.session.times`, `sessTime`, `C.pushDayTime`, rappels regroupés par heure dans `pushReminders`, Worker inchangé) + libellé `pushAt` sous les repas ; `docs/MAJ-1.60.md`, test `dev/t160.py`. Avant : 1.59 = vraies notifications (séance, repas, eau) : Web Push + Cloudflare Worker gratuit déployé depuis `worker/` (Workers Builds sur main ; `worker/README.md`), écran Réglages → Séance → Notifications (`A.pushOpen`, `pushView`, `pushSync`, `pushWatchLog`, `pushGo`), `push` et `notificationclick` dans sw.js, liens `?add=lunch` / `?add=water` ; `docs/MAJ-1.59.md`, tests `dev/t159.py` et `node --experimental-sqlite worker/test/test.mjs`. Avant : 1.58 = bouton « Changer l'exo » dans l'éditeur de programme (`A.piSwap`, `.pi-swap`, réglages gardés ; `docs/MAJ-1.58.md`, test `dev/t158.py`). Avant : 1.57 = coefficient par exercice et par muscle à la place du ½ fixe (`js/coefs.js`, `ex.coef`, `E.coefOf` / `muscleVolume` / `programVolume`, séries pondérées et directes dans Corps, réglage à la main `settings.coef` ; `docs/MAJ-1.57.md`, `docs/COEFFICIENTS.md`, contrôle `dev/coefcheck.mjs`, test `dev/t157.py`). Avant : 1.56 = programme fait 1× à 4× par semaine (`program.freq`, `E.progFreq`, séries prévues multipliées, éditeur, partage `pl.f` ; `docs/MAJ-1.56.md`, test `dev/t156.py`). Avant : 1.55 = alternance : réglages propres à chaque exercice alterné (`item.altSet`), rythme « à chaque séance » / « toutes les N semaines » (`item.altMode`, `E.altInfo`), dips focus pecs / focus triceps (`docs/MAJ-1.55.md`, test `dev/t155.py`). Avant : 1.54 = 3 252 aliments Ciqual 2025 (`js/foods-ciqual.js`), 7 décors d'avatar, 4 esthétiques (Cosmos, Zen, Glacier, Or), supersets bien visibles, programmes actifs / désactivés (`docs/MAJ-1.54.md`, test `dev/t154.py`).
- Quoi faire ensuite : `docs/PROCHAINE-MAJ.md`.
- Jamais testé sur un vrai iPhone : tout ce qui touche à la caméra, au son pendant le repos, aux notifications, au partage iOS, aux animations de saison, et tout appel à une vraie IA (les tests simulent la réponse).
- Historique des versions : `docs/README.md`.

## Façon de travailler avec Valentin
- Il débute en programmation : tutoie-le, en français, ton direct. Explique en 2-3 phrases ce que tu fais et pourquoi.
- **Avant de commencer une tâche, dis quel modèle et quel effort il devrait choisir.** Sonnet 5.5 en effort moyen : petits bugs, affichage, ajout d'exercices ou d'aliments. Opus 5.5 en effort élevé : grosses nouveautés sur plusieurs fichiers, sources scientifiques ou nutritionnelles, bugs qui résistent. (Pas besoin de le redire quand il demande « ajoute un max de nouveautés, en ligne direct ».)
- Une fonctionnalité à la fois, tester avant de livrer, réponses courtes (il surveille son quota).
- Lui proposer de nouvelles fonctionnalités.
- **Règle permanente** : à chaque version, mettre en ligne directement, sans attendre qu'il le demande.
- À la fin de chaque version : mettre à jour ce fichier (statut), écrire `docs/MAJ-x.md` (court) et `docs/PROCHAINE-MAJ.md`.
- N'ajouter dans l'appli que ce qui est prouvé ou solide (nutrition, muscles), avec la source. Tout service externe est permis s'il est gratuit (« 0 € dépensé ») : `docs/SERVICES-GRATUITS.md`.
- Design : style iOS « Liquid Glass », contrôles fluides, appli bien rangée (fonctions de niche discrètes), jamais d'orange (accent ni lipides). Références : `docs/REFERENCE-DESIGN-TEKIO.md`.

## Mettre en ligne
1. Partir du dépôt à jour (`git fetch`). Une seule conversation à la fois pousse sur main.
2. Changer `CACHE` dans sw.js et y lister tout nouveau fichier JS ou image.
3. Un seul commit, puis `git -c push.negotiate=true push origin HEAD:main`.
4. Vérifier : WebFetch de `https://valentin120809.github.io/raptor-gym/sw.js?v=<x>` (paramètre obligatoire, attendre ~1 min ; curl depuis le shell est refusé).
5. Site encore ancien après 2-3 min : `gh api repos/Valentin120809/raptor-gym/actions/runs`. Si le déploiement a échoué, pousser un nouveau commit (une ligne de commentaire dans sw.js) plutôt que relancer le run. Prévenir Valentin.
6. Dire à Valentin d'ouvrir l'appli, de la fermer complètement, de la rouvrir (la nouvelle version s'applique au 2e lancement ; ses données restent).
7. Livrer aussi un zip des fichiers modifiés (copie de secours).

Plan B (Chrome + page d'envoi de GitHub), conversations en parallèle : `docs/MISE-EN-LIGNE.md`.

## Pièges du code
- Tous les textes sont dans `js/i18n.js` en `[fr, en, it]` ; jamais de texte en dur dans les vues ; pluriel par `tn(clé, n)` (`clé1` = singulier).
- **Une action `A.xxx` ou `C.xxx` définie deux fois écrase la première sans erreur.** Vérifier : `grep -o "^A\.[a-zA-Z]*" js/app.js | sort | uniq -d`. Déclarations en double : `grep -oE "^(const|let|function|async function|class) [A-Za-z_$][A-Za-z0-9_$]*" js/app.js | awk '{print $NF}' | sort | uniq -d`. Syntaxe : `cp js/app.js /tmp/a.mjs && node --check /tmp/a.mjs`.
- Un handler `C.xxx` ne doit pas détruire le champ en cours de saisie (sinon le clavier iPhone se ferme) : mise à jour sur place, ou `refreshSheet` (qui rend le focus).
- **Nouvel exercice : lui donner ses coefficients (1.57)** : id dans une règle de `js/coefs.js`, puis `node --experimental-default-type=module dev/coefcheck.mjs` (refuse un muscle listé sans règle). Séries par muscle = séries × coefficient (`E.coefOf`), jamais « ½ » en dur.
- Nouvel exercice : règle dans `RULES` de `js/move.js` (la plus précise en premier), puis `node --experimental-default-type=module dev/movecheck.mjs` et `dev/shot.py`. Chaque variante est un exercice à part, la précision entre parenthèses.
- Nouvel aliment : ligne dans `MI` (`js/micro-data.js`) ; nouveau produit de fast-food : ligne dans `MIF`. Table Ciqual 2025 (1.54) : `js/foods-ciqual.js`, régénérée par `dev/ciqual2025_build.py` ; ces aliments ont `f.cq` (jamais envoyés à l'IA, jamais listés sans recherche).
- Supersets (1.54) : `ssInfo` / `ssCls` / `ssTag` ; couleur `--ssc` par esthétique en fin de style.css. Programme désactivé : `p.off` (utiliser `activePrograms()`).
- Nouveau fichier JS ou image : à lister dans sw.js (le dossier `dev/` et `docs/` n'y sont pas).
- **Esthétiques (1.51)** : table `LOOKS` dans app.js (palette claire/sombre, accent, police, arrondis, halo) posée par `applyTheme()` en variables CSS inline ; formes et bordures sous `html[data-look="…"]` à la fin de style.css. Texte sur fond d'accent = `var(--onacc, #fff)` (jamais `#fff` en dur). Nouvelle esthétique : entrée dans `LOOKS` + `LOOK_ORDER`, clés `look_x` / `lookSub_x`, bloc CSS, test `dev/t151.py`. Réglages = menu + sous-pages : marqueurs `<!--P:rubrique-->` dans `settingsHtml()`, rubriques dans `SET_PAGES` ; un test qui cherche un réglage doit d'abord ouvrir la rubrique (`[data-a="setOpen"][data-k="…"]`).
- Pas de `data-tab` sur `<html>` (le halo utilise `data-htab`). Règle CSS globale sur les `svg` (22 px, trait) : mettre `stroke: none` / `height: auto` sur les SVG de scène, de jauge et de grille.
- **Unité lb (1.53)** : tout est stocké en kg. Afficher un poids avec `kw(kg)` / `nw(kg)`, lire une saisie avec `wIn(valeur)`, unité `uW()`. `t()` convertit seul les `{n} kg` des textes : lui passer des nombres en kg.
- État de l'appli : localStorage `raptorgym.v1` (1er profil ; les autres profils : `raptorgym.v1.<id>`, registre `raptorgym.profiles`) ; photos dans IndexedDB (une base par profil). Ne jamais lire `raptorgym.v1` en dur : utiliser `KEY`. La clé IA et les discussions du coach ne sont jamais exportées.

## Serveur de notifications (1.59)
- Dossier `worker/` : Cloudflare Worker `raptor-gym-push` (https://raptor-gym-push.925th8zhmz.workers.dev), D1, cron 15 min. **Un push sur main qui touche `worker/` redéploie le Worker** (Workers Builds, dossier racine `worker`). Les clés VAPID sont dans la table D1 `kv`, jamais dans le dépôt. Avant de toucher au Worker : `node --experimental-sqlite worker/test/test.mjs`.
- Les rappels sont recalculés par l'appli (`pushReminders`) et renvoyés au serveur à chaque changement (`pushSync`) ; le serveur ne connaît ni séances ni repas.

## Tests
Depuis la racine : `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 dev/<test>.py` (smoke, welcome, nutri, t135 à t159, chaque test a son port). `node --experimental-default-type=module dev/movecheck.mjs` pour les animations. Toutes les suites : `bash dev/all.sh` en arrière-plan (parallèle, limite de temps par test, résultat dans /tmp/res.txt) ; ne jamais attendre avec un long `sleep`. Tout état de test injecté dans localStorage doit avoir `welcomeSeen: true` et `setupHide: true`. Détails et pièges : `docs/ARCHITECTURE.md`.

## Où trouver le reste
- `docs/ARCHITECTURE.md` : contexte, limites de la web app, fichiers et fonctions de chaque module, repères fonctionnels, vérification complète.
- `docs/MISE-EN-LIGNE.md` : plan B et cas particuliers de déploiement.
- `docs/PROCHAINE-MAJ.md`, `docs/SERVICES-GRATUITS.md`, `docs/REFERENCE-DESIGN-TEKIO.md`.
- `docs/MAJ-1.26.md` (avatar 360°), `docs/MAJ-1.33.md` (données de micronutriments), `docs/MAJ-1.40.md` (priorités du questionnaire), `docs/MAJ-1.50.md` (bonhomme animé), `docs/MAJ-1.51.md` (esthétiques, Réglages en rubriques), `docs/MAJ-1.52.md` (profils, alternance), `docs/MAJ-1.53.md` (halo, décors, lb), `docs/MAJ-1.54.md` (Ciqual 2025, décors, esthétiques, supersets, programmes actifs), `docs/MAJ-1.55.md` (alternance par exercice et par semaines, dips), `docs/MAJ-1.56.md` (fréquence du programme par semaine).
- `LISEZMOI.md` : guide utilisateur ; `dev/README.md` : outils de test.
