# Mise en ligne : plan B et cas particuliers

La méthode principale (git push) est dans CLAUDE.md. Ce fichier sert quand elle n'est pas possible.

## Session neuve
`git clone` du dépôt (contient dev/ et dev/fixtures/). Playwright : `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`. Le shell n'atteint ni les API d'IA ni Open Food Facts (tests simulés). free-exercise-db : `git clone --depth 1 --filter=blob:none --sparse https://github.com/yuhonas/free-exercise-db.git` puis `git sparse-checkout set dist` (`add exercises/<Dossier>` pour les photos).

## Plan B : Claude in Chrome
Le Chrome de Valentin est connecté à GitHub (si l'extension n'est pas connectée, le dire et attendre).
- Page d'envoi : `https://github.com/Valentin120809/raptor-gym/upload/main/<dossier>` (ex. `/js`, `/img/av`, `/dev`, ou `/upload/main` pour sw.js et LISEZMOI.md).
- `find` le champ fichier puis `file_upload` : 32 fichiers et 3,8 Mo au maximum par envoi.
- Message de commit : setter natif de `#commit-summary-input` + évènement `input`, après ~2,5 s d'attente ; ne pas taper au clavier dans la page (le raccourci « s » ouvre la recherche GitHub).
- « Commit changes » : `find` du bouton, `scroll_to`, clic sur la `ref` (pas de clic par JavaScript : un commit a été perdu comme ça). Attendre ~10-15 s par commit, sans changer de page, et vérifier que les fichiers sont dans le dossier. **Envoyer sw.js en dernier.**
- Supprimer un fichier : `https://github.com/Valentin120809/raptor-gym/delete/main/<chemin>`, bouton « Commit changes… » puis « Commit changes » dans la boîte (attendre ~2 s après chaque étape).
- Vérifier sur `/actions` qu'un run « pages build and deployment » part après le commit de sw.js. Les runs « cancelled » sont normaux quand un commit plus récent arrive. Run bloqué « in progress » plus de 5 min : ouvrir le run → « Cancel workflow ». Run jamais lancé : renvoyer sw.js avec une ligne de commentaire en plus.
- Fermer l'onglet Chrome à la fin.
- Vérification en ligne par Chrome : fetch depuis `https://valentin120809.github.io/` (page « Site not found », normal), pas depuis une page sous /raptor-gym/ (l'ancien service worker répondrait avec son cache) ; `cache: 'no-store'`, `?t=Date.now()` ; comparer les longueurs avec `node -e "…readFileSync(f,'utf8').length"` ou `python3 len(open(f,encoding='utf-8').read())` (pas `wc -m`) ; pas de boucle d'attente de plus de 40 s ; les fetch vers d'autres sites échouent depuis les navigateurs pilotés.

## Plusieurs conversations en parallèle
2 au maximum, réparties par fichiers. Une seule choisit le numéro de version et le cache sw.js. Une seule pousse à la fois, et la seconde refait un `git fetch` avant. Chacune écrit son propre `docs/MAJ-x.md` et dit ce qui est en ligne ou non. Une mise en ligne envoie des fichiers entiers : la dernière à envoyer `app.js` écrase l'autre sans erreur. Toujours partir du GitHub à jour (`git fetch origin main` puis `git log HEAD..FETCH_HEAD`).
