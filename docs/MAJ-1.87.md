# 1.87 (27 déc. 2026), cache v96 : couleurs assorties à l'esthétique, rangs complets

Retours de Valentin : couleurs de la 1.85 mal choisies et trop nombreuses, à assortir à l'esthétique ; trop de muscles sans rang.

**Couleurs** (séries prévues, récupération)
- `LOOKS[x].sc` = [clair, sombre], 3 couleurs voisines du minimum au maximum, posées en `--sc0/1/2` par `applyTheme()`. Classique, ou accent d'esthétique coupé : dégradé tiré de la couleur d'accent (`:root` en fin de style.css).
- Plus de 100 % = maximum. « Hors programme » = contour pointillé. Récupération : plus de texte rouge ou vert.
- Rangs : couleurs de la 1.86 gardées (`RANK_SC`, `rankCol`), Valentin dit que c'est un autre sujet.

**Rangs**
- `js/strength.js` : 242 exercices sur 250. Tables strengthlevel.com pour 121, le reste repris d'un mouvement proche avec un facteur (`like()`), toujours « ≈ ». Choix des facteurs : Claude (un côté = la moitié ; rotation interne = 1,4 × externe ; pompes : part du poids du corps, Ebben 2011).
- Tractions, dips : poids du corps + lest (ou − assistance). Poids du corps : répétitions. Gainage : secondes (Strand 2014 ; McGill 1999). Marche du fermier : poids par main.
- Séries de 13 à 30 reps comptées avec la formule d'Epley, marquées « ≈ » (la source suit à peu près la même courbe pour les dips et les tractions).
- Muscle sans exercice direct : rang « indirect » d'après un exercice où il aide (0,5 puis 0,25). Le résumé point fort / en retard ne prend que les rangs directs.
- Sans rang (`SL_NONE`) : 7 exercices à l'élastique (résistance inconnue), planche de Copenhague (aucune norme trouvée).
- Ordre de grandeur seulement : dentelé, fléchisseurs de hanche, tibial, cou, coiffe.
- Jamais testé sur iPhone. Tests : `dev/t185.py`, `dev/t186.py`, `dev/strengthcheck.mjs`.
