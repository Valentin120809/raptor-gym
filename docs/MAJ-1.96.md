# 1.96 — Importer ma journée, macros ajustées à l'activité (28 déc. 2026)

- Nutrition → « Importer ma journée » : lit le texte copié par un raccourci iPhone (`date=`, `pas=`, `kcal=`, listes additionnées). Saisie à la main possible. La web app n'a pas accès à HealthKit.
- Objectif du jour = objectif habituel + 72 % de l'écart avec l'activité habituelle (Careau 2021, PMID 34453886), entre −300 et +500 kcal, jamais sous le métabolisme de base ; l'écart va dans les glucides.
- Habitude = moyenne des journées complètes des 28 jours précédents (dès 7) ; avant, déduite du niveau d'activité (métabolisme × (0,9 × niveau − 1), ou pas typiques du niveau).
- Journée pas finie (importée avant 20 h le jour même) : l'objectif peut seulement monter.
- Sans montre : les pas (0,0004 kcal par pas et par kg, estimation).
- Choix de Claude, à ajuster : plafonds, 20 h, 7 jours.
- Pas fait : sommeil, suivi IA.
- `dev/t157.py` échoue le lundi, déjà avant cette version (données de test tombées dans la semaine passée).
