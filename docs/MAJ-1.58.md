# Raptor Gym 1.58 (20 déc. 2026, cache v65)

Demande de Valentin : dans l'éditeur d'un programme, un bouton « Changer l'exo » pour remplacer un exercice de la séance par un autre.

- Éditeur de programme : bouton `.pi-swap` (`A.piSwap`) sous le nom de chaque exercice choisi librement. Il ouvre le choix d'exercice (`openPicker`, déjà filtré sur le muscle principal de l'exo, « Tous » pour élargir) et remplace l'exo. Les exercices issus d'un créneau (QCM / splits) gardent leur sélecteur « Changer d'exercice » (`A.piPick`) : pas de doublon.
- On garde séries, fourchette de reps, repos et lien superset ; le pas de charge passe à celui du nouvel exo (`setSlotEx`). Si le nouvel exo est déjà dans l'alternance de l'ancien, il en est retiré.
- Changement d'un exo chronométré (planche…) vers un exo à reps : fourchette recalculée (`defRange`), plus de « 30–60 » en reps. Corrigé dans `setSlotEx` (valable aussi pour les créneaux).
- Textes `swapEx`, `swapDone` (FR/EN/IT). Version affichée : 1.58.
- Test : `dev/t158.py` (port 8798). Passent aussi : t152, t155, t156, t157, smoke.
- Pas fait : changer l'exo d'une séance en cours (pendant l'entraînement) ; « Faire plutôt » en séance sert déjà pour l'alternance.
