# 1.71 (24 déc. 2026), cache v80 : repos conseillés revus, homme / femme

Demande de Valentin : revoir tous les repos conseillés, et les adapter au sexe si la différence est notable.

| Palier | Homme | Femme |
|---|---|---|
| Soulevé de terre, rack pull | 3:00 | 3:00 (fourchette dès 5 reps : charge lourde) |
| Squats barre / Smith, RDL barre, good morning | 3:00 | 2:30 |
| Développés barre, tractions, dips, rowing barre, presse, hack squat, hip thrust chargé | 2:30 | 2:00 |
| Autres polyarticulaires, leg extension, leg curl, nordic, sissy squat, farmer walk | 2:00 | 1:45 |
| Bras, écartés, shrugs, adducteurs / abducteurs, versions légères, isolation jambes sur une jambe | 1:30 | 1:15 |
| Épaules côté / arrière, mollets, abdos chargés, avant-bras | 1:15 | 1:15 |
| Gainage, élastique, coiffe, cou | 1:00 | 1:00 |

- 5 reps ou moins : au moins 3:00 (polyarticulaire) ou 2:00 (isolation), sans baisse pour les femmes.
- Sexe : `mySex()` (profil des macros, sinon avatar, sinon homme). Un repos choisi à la main n'est jamais modifié.
- `defRange().rest` et `slotRest` gardent les ANCIENNES valeurs, pour `migrateRest` seulement.
- Fiche exercice : section « Repos conseillé » (`#exRest`).

Sources : Singer 2024 (méta-analyse, muscle : plus de 60 s, rien de net au-delà de 90 s) ; Rosa 2023 (reps : 1 min nettement moins bien que 2-3 min, squat et leg extension) ; Men 2026 (force : effet incertain) ; femmes : Ratamess 2012 et Mochizuki 2023 (récupèrent mieux avec un repos court), Grgic et Schoenfeld 2019 (« spéculatif », aucune étude longue), étude de 2024 PMID 38347629 (pas de différence de fatigue au squat). Les paliers exacts sont un jugement à partir de ces études.
