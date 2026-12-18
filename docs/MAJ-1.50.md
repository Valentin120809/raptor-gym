# MAJ 1.50 (16 déc. 2026) — bonhomme animé refait (cache v56)

Demande : « sur pas mal d'exos le bonhomme n'est pas bien placé, surtout les bras ; vérifie tout et mets en ligne ».

- Erreurs trouvées : coude plié à l'envers sur tous les développés au-dessus de la tête, squats, goblet, front squat, hack ; mollets inversés (descente = montée) ; kickback qui passait par le haut ; pompes et dips sur banc avec les mains en l'air ; pieds sous le sol ; landmine et câbles du mauvais côté ; leg curl couché sur le dos ; barre dessinée dans les mains au lieu du dos (fentes, bulgare, montées) ; développé épaules haltères debout au lieu d'assis.
- js/move.js réécrit : `sideJoints` (bras : `aw` / `aB` = coude et main en points, `hand`, `hr`, angles ; IK toujours dans le bon sens), `frontJoints` (directions [élévation, azimut] U / F / T / H, vue un peu plongeante, `w`/`h`/`p`/`k`/`f` + R/L), `poseAt` (variantes : `bar` barre sur le dos, `mac`, `u` côté au repos en unilatéral), `over` = matériel devant le corps, `vb` / `viewOf` = cadre.
- Vue de face maintenant : tractions, tirage vertical, shrugs, rowing menton, pallof, bûcheron, fentes latérales, oiseau buste penché. Nouveaux mouvements : chestinc, chestdec, rowmach, archer, calfpress, tibseat, lungelat, crunchseat, extrotlie, neckext, revflystand. `opt` passe par `data-o`.
- **Contrôle automatique : `node --experimental-default-type=module dev/movecheck.mjs`** (248 exercices × 11 instants : sens des coudes et genoux, longueurs, sol, cadre). À lancer après tout changement de move.js, plus dev/shot.py.
- Tests : movecheck, dev/t150.py (port 8790) et les 15 autres suites OK (t141 : contrôle de version élargi). Pas testé sur le vrai iPhone.
- Mise en ligne : commit 41a9afc, déploiement Pages « success ».
- Simplifications restantes : écarté décliné = même vue du dessus que l'écarté à plat ; sumo et barre hexagonale = même dessin que le soulevé de terre ; face pull et archer en raccourci.
