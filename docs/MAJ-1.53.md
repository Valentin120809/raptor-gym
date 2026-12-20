# Raptor Gym 1.53 (20 déc. 2026, cache v59)

Retours de Valentin sur la 1.51/1.52 : « le halo de couleur reste toujours le même », « Clean Girl façon l'appli de danse de Manon », « pousse les esthétiques plus loin », « propose les lbs ».

## Halo
- Cause : en décembre, le halo de saison (Noël) passait devant celui de l'esthétique, et l'esthétique n'avait qu'une paire de couleurs pour tous les onglets.
- Maintenant (`applyHalo`) : esthétique avec son accent → `LOOKS[x].halos[onglet]` (5 paires par esthétique) ; sinon saison → couleur de saison mêlée à celle de l'onglet ; sinon `HALO_TAB`. Mono : jamais de halo (même en saison). Le bandeau et la guirlande de saison restent.
- Couleurs animées (`@property --h1/--h2`, transition 0,7 s).

## Esthétiques poussées
- Nouveau calque plein écran `#lookfx` (créé par `applyTheme`, z-index -1, motif en `::before`/`::after`) : Beast = rayures d'acier + lueur rouge du sol ; Clean = taches roses/lilas + reflet satiné ; Néon = sol en grille synthwave qui défile + lignes de balayage ; Jurassic = courbes de niveau (carte de l'île) ; Mono = grain de papier ; Rétro = lignes cathodiques + damier.
- Ornement sous le grand titre (`.lt h1::before`, le `::after` est pris par l'emoji de saison) : Beast barre rouge biseautée, Clean ruban à nœud, Jurassic 3 griffures, Rétro pointillés pixel.
- Clean Girl version danse classique : titres Didot italique, texte Avenir Next, en-têtes de section très espacés avec filet rose, chiffres Didot, perle sous l'onglet actif. (Pas vu l'appli de Manon : interprété « danse classique », à ajuster.)
- Beast : titres condensés énormes, « // » devant les sections ; Néon : titres et chiffres lumineux ; Mono : filet sous le titre, petites capitales ; Rétro : double ombre, « ▶ » devant les sections, onglet actif en jaune.
- Sous-titres des esthétiques réécrits.

## Unité lb
- Réglages → Suivi et unités → Poids : kg / lb (`settings.unit`). **Tout reste enregistré en kg.**
- Aides (app.js, après `nf`) : `LBK`, `isLb`, `uW` (unité), `wv` (kg → affiché), `nw` (nombre formaté), `kw` (nombre + unité), `wIn` (saisie → kg, 3 décimales).
- `t()` : en lb, tout argument placé juste avant « kg » dans un texte i18n (`{0} kg`) est converti et l'unité devient lb ; `LB_WORD` = textes où « kg » est un simple libellé. **Donc passer à `t()` des nombres en kg (`nf(x)`), jamais déjà convertis.**
- Convertis : séance (colonne, champs, précédent, suggestions, échauffement), éditeur de séance, historique, records, objectifs, défis, comparaison, bilans, poids du corps, calculateur de 1RM, calculateur de macros et QCM des macros (poids, kilos à perdre : pas de 1 lb), statistiques, partage en image, incrément (défaut 5 / 10 lb).
- Restent en kg : calculateur de disques (disques réels), g/kg de protéines, textes avec un nombre écrit en dur, données envoyées à l'IA, tonnage de « Ton année ».

## Test
`dev/t153.py` (port 8793) : halo par esthétique et par onglet malgré Noël, décor posé, Clean en italique, lb (affichage, saisie 100 lb → 45,359 kg, aucun « kg » restant en séance), 3 langues.
