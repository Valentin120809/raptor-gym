# 1.86 (27 déc. 2026), cache v95 : rangs par muscle

Demande de Valentin : un rang par muscle, et les muscles classés les uns par rapport aux autres.

- Corps → Semaine → « Rangs » : bonhomme coloré, point fort et muscle en retard, classement, muscles sans rang avec les exercices à faire.
- Rang = meilleur niveau parmi les exercices qui ciblent le muscle (coefficient 1) : 1RM estimé (séries de 1 à 12 reps, tout l'historique) ÷ poids actuel, selon le sexe. Le nombre de séries ne compte pas. On compare la position entre les niveaux (`slPos`, 0 à 100), pas les kilos.
- `js/strength.js` : repères de 44 exercices (+ 3 variantes), tous de strengthlevel.com (tables « By Bodyweight », lignes 160-170 lb homme et 130-140 lb femme, relevées le 27 déc. 2026). Niveaux = plus fort que 5, 20, 50, 80, 95 % des utilisateurs du site. Données déclarées, pas une étude.
- Les 5 mouvements de « Niveau de force » (1.38) passent sur la même source : leurs seuils changent, un niveau affiché avant peut bouger. La fiche des autres exercices avec repère montre aussi le niveau.
- Limites : ratio pris vers 75 kg (homme) et 61 kg (femme), moins juste loin de ces poids ; `est` (≈) pour isolation, haltères et machines ; haltères = poids d'un seul ; pas de repère pour lombaires, obliques, coiffe, rhomboïdes, dentelé, tibial, cou, fléchisseurs ; tractions et dips non comptés.
- Jamais testé sur iPhone. Test : `dev/t186.py`.
