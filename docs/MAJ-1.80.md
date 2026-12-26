# 1.80, cache v89 : le boss du mois

Demande de Valentin : un boss à battre avec son dino, qui perd des PV à chaque séance, un coffre en récompense, un nouveau chaque mois.

- 12 boss (`AV.BOSSES`, janvier à décembre), images `boss_<id>.png` dessinées par Gemini, tournées vers la gauche.
- Une séance finie avec un compagnon = un coup : 100 PV (forme de base), 120 (évolué), 150 (forme ultime), +50 si un record est battu. Noté dans la séance (`w.bk` = mois, `w.bd` = dégâts) : la supprimer rend les PV.
- PV fixés à l'arrivée (`g.boss = { k, hp }`, `AV.bossHp`) : 80 % des séances attendues d'ici la fin du mois au rythme des 4 dernières semaines (1 à 6 par semaine ; 3 si moins de 2 semaines d'historique). Arrivé en cours de mois, il a donc moins de PV.
- Vaincu : coffre en or, une seule fois par mois (`g.bossWon`). Pas vaincu : il s'en va, rien n'est perdu.
- Où : carte sous l'avatar, fiche (dégâts, attaques du mois, collection des 12), fin de séance.
- Choix de Claude : les 12 boss, les dégâts, le calcul des PV, le coffre en or.
- Corrigé : le texte du repos pour une femme donnait un seuil (« plus de 2 reps ») sans source.

Test : `dev/t180.py`.

Dessins : 2 planches Gemini de 6 (fond #FF00FF, 1248 × 832), capturées 1:1 puis `PRE=boss dev/dino_extract.py … 4.005` (forcer la grille à 4,005 px : la détection automatique tombe parfois sur le double). Le script retire maintenant la teinte rose des bords. Quota Gemini atteint entre les deux planches (environ 25 min d'attente).
