# Raptor Gym 1.56 (20 déc. 2026, cache v63)

Demande de Valentin : « si on a un split sur 3 séances, pouvoir mettre qu'on le fait 2× dans la semaine (ou 3× pour un haut / bas ×3) et que les séries soient comptées en conséquence ».

## Fréquence du programme
- Nouveau champ `program.freq` (1 à 4, absent = 1). `E.progFreq(p)` le lit et le borne (arrondi, 1 si invalide).
- `E.programTargets` multiplie toutes les séries prévues par `progFreq` (muscles principaux, secondaires à moitié, créneaux encore vides compris). Donc bonhomme de la semaine, anneau « % de la semaine » et liste « séries par muscle » (Corps → Semaine) utilisent l'objectif multiplié. Les séries faites (`muscleSets`) sont déjà celles des vraies séances : rien à changer.
- Éditeur de programme : bloc « Fois par semaine » (1× 2× 3× 4×) sous « Programme actif » ; ligne « 4 séances par semaine (2 séances × 2) » et avertissement au-dessus de 7. `A.progFreq`. Un retour à 1× retire le champ.
- Accueil : étiquette « 2× / sem. » à côté du nom du programme (aussi dans la liste des programmes désactivés). Copie de programme : `freq` gardé.
- Partage : `pl.f` seulement si > 1 (un code 1× est identique à avant) ; ancien code = 1× ; valeur aberrante plafonnée à 4. Une ancienne version de l'appli ignore `f`.

## Choix faits sans lui
- La fréquence est au niveau du programme (pas par séance) : couvre « A/B/C ×2 » et « Haut / Bas ×3 ». Si besoin d'un rythme inégal (ex. haut 2×, bas 1×), il faudra une fréquence par séance.
- Le QCM de création n'y touche pas (chaque séance générée = 1× par semaine). Le coach IA ne reçoit pas encore la fréquence.

## Tests
`dev/t156.py` (port 8796) : logique pure + éditeur / Corps dans les 3 langues. smoke, t147, t152, t154, t155 relancés : OK.
