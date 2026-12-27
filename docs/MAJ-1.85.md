# 1.85 (27 déc. 2026), cache v94 : couleurs continues

Demande de Valentin : des couleurs plus fluides sur le bonhomme (séries prévues et récupération), avec une barre de 1 à 100 %.

- `scaleCol(pct)` mélange les couleurs de `SCALE` : rose 0 %, fuchsia 25 %, violet 50 %, bleu 75 %, vert 100 %, vert foncé à 150 % et plus. Pas de rouge → jaune → vert, car le milieu serait orange.
- `scaleBar({ mark, ready })` : barre sous le bonhomme ; `mark` = muscle choisi, `ready` = seuil « prêt » (80 %).
- `bodySvg` : option `fill` (muscle → couleur), posée en style ; les classes `p0`-`p4`, `px`, `rv0`-`rv3` restent.
- Séries prévues : 0 série = gris, hors programme = couleur d'accent claire, % ajouté dans la liste des muscles, anneau de la même couleur.
- Récupération : un muscle reposé est vert (100 %) au lieu de gris.
- Jamais testé sur iPhone. Test : `dev/t185.py`.
