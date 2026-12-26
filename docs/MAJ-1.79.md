# 1.79 (26 déc. 2026), cache v88 : un surnom pour chaque dino

Demande de Valentin.

- Fiche du dino (toucher sa carte ou la ligne sous l'avatar) : toucher le nom pour le changer. 20 caractères maximum, vide = nom de l'espèce. L'espèce reste écrite dessous.
- Le surnom remplace le nom partout : grille des dinos, ligne du compagnon, fin de séance (XP, niveau, évolution), messages. Code : `petName(id)`, données `g.petNm[id]` (donc dans la sauvegarde et par profil).

Test : `dev/t179.py`.
