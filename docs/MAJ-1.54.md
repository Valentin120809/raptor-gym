# Raptor Gym 1.54 (20 déc. 2026, cache v61)

Demandes de Valentin : « plein d'aliments (riz thaï…), les 3000 plus mangés », « des décors dans l'avatar », « quelques esthétiques en plus », « bien voir les supersets, effet glowy selon l'esthétique », « choisir quel programme est actif ».

## Aliments (js/foods-ciqual.js, dev/ciqual2025_build.py)
- Aucune liste mondiale fiable des « 3000 aliments les plus mangés » n'existe. On a pris la **table Ciqual 2025 de l'Anses** (aliments les plus consommés en France, ~3 500 lignes) : 3 252 aliments ajoutés (hors aliments infantiles, « aliments moyens », doublons de la liste de base). Source : copie publique d'Open Food Facts (`external-data/ciqual/ciqual`, fichiers FR + ENG du 3 nov. 2025).
- Format : `[cat, fr, en, kcal, p, c, f, fib, micros|0]`. Nom italien = nom anglais. Nouvelle catégorie `misc` (épices, condiments, divers).
- Micronutriments : valeurs Ciqual ; « traces » = 0, « < x » = x/2 ; manquants = médiane du même sous-groupe Ciqual (estimation) ; pas de détail si plus de 12 valeurs sur 24 manquent (961 aliments, comptés « sans détail »). Fusionnés dans `MI` par micros.js.
- `f.cq = 1` : jamais dans la liste sans recherche (seulement une phrase « + 3 252 aliments… ») ; en recherche ou catégorie : section « Table Ciqual 2025 » après la liste de base, 120 lignes max (le début du nom passe d'abord). Saisie rapide : à égalité, la liste de base gagne ; nouveaux mots vides (avec, sans, aux, surgelé…). Exclus de l'IA (`FOOD_IDX` = liste de base, `FOOD_BASE_N`) et des « aliments les plus riches ».

## Décors d'avatar (img/av/bg_*.png, dev/bg_gen.py)
- Pixel art dessiné par code (212 × 112) : boutique = Sommet enneigé 240, Désert 240, Toit en ville la nuit 300, Jardin japonais 360 ; coffres = Fond marin, Aurore boréale (épiques), Base lunaire (légendaire).

## Esthétiques (11 au total)
- Cosmos (sombre imposé, étoiles qui scintillent, titres en dégradé), Zen (clair/sombre, vagues seigaiha, soleil vermillon, trait de pinceau sous le titre), Glacier (clair/sombre, cartes en verre givré, flocons), Or (sombre imposé, motif Art déco, titres dorés, ◆).
- Les images SVG en `data:` dans le CSS : encoder `#` en `%23` (sinon rien ne s'affiche).

## Supersets
- `ssInfo(liste, i)` → lettre (A, B…), position (A1/2) ; `ssCls`, `ssTag` utilisés en séance, dans l'éditeur de programme et dans l'historique.
- Carte : halo coloré, liaison dessinée entre les cartes, étiquette « Superset A » + pastille A1/2. Couleur `--ssc` : accent, sauf Néon (magenta, pulsation), Clean (lilas, double anneau), Mono (encre, double filet), Rétro (jaune, pastille qui clignote), Cosmos (cyan, bordure dégradée), Or (bordure dorée). Jurassic : pointillés. Avant, les ombres des esthétiques écrasaient la marque du superset.

## Programmes actifs
- `p.off = true` = désactivé. Interrupteur dans l'en-tête de chaque programme (onglet Séance) et dans l'éditeur. Désactivés : rangés sous « Voir les programmes désactivés ». Ne comptent plus pour la semaine (`followedProgram`) ni pour le coach IA (`activePrograms()`). Rien n'est effacé.

## Tests
`dev/t154.py` (port 8794). `dev/t151.py` attend maintenant 11 esthétiques.
