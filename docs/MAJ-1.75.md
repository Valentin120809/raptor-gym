# 1.75 (26 déc. 2026), cache v84 : +1 rep sur une seule série, repos après échauffement

- `E.suggest` (kind `reps`) : +1 rep sur UNE série, la plus faible sous le haut de la fourchette (la dernière à égalité), `set` = son rang ; `count` = séries de travail en cours ; `set` -1 = rien à ajouter (texte `sugSame`). Avant : +1 sur chaque série. Choix de conception : la double progression n'impose ni l'un ni l'autre ; inconvénient : montée en charge plus lente si on ne fait que le minimum.
- Repos après un échauffement : 60 s si la série suivante est un échauffement, sinon 120 s (jamais plus que le repos de l'exercice). Avant : 60 s partout. Repère : protocole NSCA du test 1RM (1 min puis 2 min), https://www.hprc-online.org/articles/one-rep-max-for-strength (protocole de test, pas une étude sur l'hypertrophie).
- Test `dev/t175.py`. Jamais testé sur iPhone.
