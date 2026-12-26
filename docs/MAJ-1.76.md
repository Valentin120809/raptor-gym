# 1.76 (26 déc. 2026), cache v85 : récupération selon les séries faites

Demande de Valentin : 3 séries en aide ne doivent pas mettre un muscle à 0 % comme 3 séries directes ; comprendre les %.

- `recovery()` : dose par muscle et par séance = somme séries × coefficient (1.57) × effort (RPE ≥ 9 ou non noté : 1 ; 8 : 0,85 ; 7 : 0,7 ; moins : 0,5). Dose < 0,5 ignorée. Fatigue initiale = min(1, dose / 5), retour linéaire en `recT(dose)` h (≤0,5 : 24 ; 1,5 : 48 ; 3 : 72 ; 6+ : 96). Les séances se cumulent. « Prêt » = 80 %.
- **Estimation choisie, pas mesurée** (remplace le % de McLester 1.74). Repères : McLester 2003 ; Soares 2015 (8 séries : force des fléchisseurs -15 % après rowing, -27 % après curl) ; Morán-Navarro 2017 (échec = récupération plus lente).
- Renvoie `{ m, pct, wait, h, hard, sets, src }`. Accueil (`dayReady`) : muscles à coefficient 1 de la séance, « attends X h (muscle) » ou « muscles prêts ». Séance vide : seuil 48 h inchangé (`hard` = séance avec dose ≥ 2).

Test : `dev/t176.py` (remplace t174).
