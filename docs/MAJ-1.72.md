# 1.72 (24 déc. 2026), cache v81 : idées d'exercices dans la séance vide

Demande de Valentin : « Démarrer une séance vide » doit proposer les exercices manqués de la semaine, ou des exercices pour ses muscles prioritaires, ou pour ceux où son programme manque de séries.

- **À rattraper** (`E.missedItems`) : exercices prévus dans les séances de programme faites ces 7 derniers jours (glissants), mais pas faits. Avec les séries, reps et repos du programme. Pas proposé si : refait depuis (alternance comprise), remplacé en séance par un exercice du même muscle, programme désactivé, exercice ajouté au programme après la séance (`w.plan`, enregistré au démarrage). Un exercice commencé (au moins 1 série) n'est pas « manqué ». Une séance entière pas faite n'est pas listée (elle se lance depuis l'accueil).
- **Muscles prioritaires** : `settings.prio` (clés de `PRIO`, 3 au plus), rempli par le questionnaire de programme (avant, le choix n'était pas gardé), modifiable dans la séance vide et dans Réglages → Programme (`A.prioOpen`). Proposés tant que le muscle est sous 20 séries par semaine.
- **Pas assez de séries** : muscles sous 10 séries pondérées par semaine (écart d'au moins 1,5), 4 au plus. Compte = programme suivi + ce qui est fait en dehors sur 7 jours + séance en cours ; sans programme : 7 derniers jours. Muscle récupéré à moins de 50 % : pas proposé (pour les deux autres listes : mention « récupéré à x % »).
- Exercice choisi (`sgPick`) : cible du muscle (coef 1), matériel dispo, d'abord ceux déjà connus. Bouton pour le changer (`A.sgSwap`).
- Après l'ajout, la liste se replie en « Idées d'exercices ». Rien ne change pour une séance de programme (`S.active.free` seulement).
- Un exercice rattrapé garde `from` = id du programme : il compte dans le % de la semaine (`weekData`).

Seuils 10 et 20 : repère déjà utilisé dans l'appli (Schoenfeld 2017). Le 50 % de récupération est un choix, pas une mesure. Test : `dev/t173.py`.
