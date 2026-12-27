# 1.88 (27 déc. 2026), cache v97 : couleurs, flamme, fiches plus courtes, bulle des onglets

Retours de Valentin sur la 1.87, avec une capture de la barre d'onglets.

**Barre d'onglets** : le carré derrière la bulle venait d'un fond (et d'un trait) posé sur le bouton actif par 9 esthétiques. Le bouton actif n'a plus ni fond ni ombre, la couleur est dans la bulle (`.tab-lens`). Nouvelle esthétique : ne jamais styler `.tabbar button.on` avec un fond.

**Couleurs du bonhomme** : `LOOKS[x].sc` parcourt une portion courte du spectre (2 ou 3 couleurs voisines, plus clair ou plus foncé vers 100 %) qui va avec l'esthétique sans reprendre sa couleur. Toujours posé par `applyTheme()`, Classique compris. Beast : violet-bleu vers glacier (un essai violet vers rose jurait avec le rouge). Rangs : couleurs et calcul inchangés.

**Sélecteurs de Corps** : `segSwap(el, id, html)` déplace la pastille tout de suite puis ne remplace que le contenu (`#pgIn`, `#wkIn`), au lieu de redessiner la page. Classe `seg-drag` : la pastille suit le doigt. En thème sombre, le bouton actif gardait un fond en plus de la pastille (deux pavés pendant le glissement, dans tous les sélecteurs de l'appli) : corrigé.

**Semaine** : « séances », « kg soulevés » et l'anneau ouvrent le détail (`A.wkInfo`) : par séance, kilos par exercice, comparaison avec la semaine dernière au même moment.

**Flamme** (`E.flame`, remplace `dayStreak` / `bestDayStreak`)
- Avant : jours d'affilée avec une séance, donc un jour de repos prévu l'éteignait. Maintenant : jours depuis la 1re séance de la série, tant que chaque semaine finie a eu ses séances prévues.
- Séances prévues = séances non vides du programme suivi × sa fréquence, ou choix à la main (`settings.wkGoal`). Sans programme actif : 1. Noté chaque semaine dans `S.wkGoals` pour qu'un programme modifié ne change pas le passé ; avant la 1.88, on prend le programme suivi cette semaine-là.
- Semaine de reprise : objectif au prorata des jours restants. Sert aussi à Régularité et à « Ton année ».
- Accueil : petite pastille en haut à droite (jours, puis séances faites / prévues). Toucher = détail et réglage (`A.flameOpen`).

**Historique** : calendrier tout en haut ; toucher un jour coché ouvre sa séance (`A.calDay`).

**Fiches** (rien de retiré)
- Exercice : onglets Exécution / Muscles / Mes perfs (`exTab`), effort + repos + tempo en 3 cases dont l'explication s'ouvre au toucher (`exWhy`). Depuis les records, les niveaux de force et les rangs, la fiche s'ouvre sur Mes perfs (`data-v="perf"`).
- Muscle : onglets Exercices / Comment il marche (`musTab`) ; exercices du programme d'abord ; listes longues repliées (`capped`, `A.capMore`), aussi dans Corps → muscle → Exercices.

Jamais testé sur iPhone. Tests : `dev/t188.py`, `dev/flamecheck.mjs`.
