# 1.90 (27 déc. 2026), cache v99 : retours sur captures

**Flamme = Régularité** : `flameView(kind)` montre la flamme en compact, les 4 autres chiffres en petit (`.reg-strip`), puis les 12 derniers mois en mini calendriers 3 par ligne (`yearGrid`, `.ym`). La grille SVG d'une année et la ligne « Régularité » de la feuille sont parties ; `A.regOpen` (Historique) ouvre la même page. Même chose pour la nutrition.

**Calendrier** : plus d'air entre le mois et les lettres des jours.

**Corps** : les deux bandes d'onglets rapprochées, barre fine entre les deux (`.wk-pad::before`).

**Barre du bas** : `--tabb` (≈ 22 px du bas sur iPhone au lieu de 44, 21 px des côtés), comme Instagram et l'App Store. Minuteur, bouton de la séance vide et marge de page calés dessus.

**Haut de l'appli** : halo et décor apparaissent en fondu depuis la couleur de fond (la zone de l'heure n'a plus de bord net), fondu aussi sous le contenu qui défile. Le réglage de la barre d'état d'iOS n'a pas été changé (le changer peut obliger à réinstaller l'icône, ce qui efface les données).

Jamais testé sur iPhone. Test : `dev/t190.py`.
