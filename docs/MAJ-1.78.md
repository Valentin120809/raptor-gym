# 1.78 (26 déc. 2026), cache v87 : des dinos plus longs à faire évoluer

Demande de Valentin : 1re évolution vers 8 séances (au lieu de 5), forme ultime vers 30 (au lieu de 20), sans régression.

- Courbe `AV.dinoXpFor` = 80 + 35 par niveau : niveau 3 à 195 XP (8 séances), niveau 6 à 750 XP (30 séances). Un piment compte toujours double.
- Dino déjà monté en 1.77 : il garde son niveau, sa forme et sa part de barre. `gameFix` lui offre une seule fois l'XP qui manque (`g.petAdd[id]`, calculée par `AV.dinoCatchUp` avec l'ancienne courbe ; `g.petV = 2` = déjà fait). Vaut aussi pour une sauvegarde de la 1.77 importée.
- Ajout : la fiche du dino dit dans combien de séances arrive la prochaine évolution.

Test : `dev/t178.py` (et `dev/t177.py` mis à jour).
