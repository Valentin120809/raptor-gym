# 1.99 : splits du créateur (cache v108)

Demande de Valentin : une catégorie « Splits du créateur de l’appli » dans les programmes proposés, avec ses deux programmes Arnold x2 et Arnold x1.

- Données : `CREATOR` à la fin de `js/splits.js` = contenu de ses codes de partage « RG0: » (exercices, alternances, supersets, repos, fréquence).
- Écran : `A.creatorPreview` / `creatorDay` / `A.copyCreator` dans app.js, liste dans `A.progCreate`. L’ajout passe par `E.payloadToProgram`, comme un programme reçu.
- Pour mettre à jour un split : décoder son nouveau code et remplacer les lignes de `CREATOR`.
- Test : `dev/t199.py` (les programmes ajoutés sont identiques aux codes d’origine).
