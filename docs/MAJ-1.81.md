# 1.81 (27 déc. 2026), cache v90 — carnet à 83 fiches, nouveau code

- Carnet : 83 fiches (ajout de « A0. Les plans de mouvement »).
- Nouveau code d'accès, donc nouvelle clé (`carnet/acces.json` et `carnet/carnet.bin` refaits). L'ancien code ne marche plus.
- Un téléphone resté ouvert avec l'ancienne clé se verrouille au premier essai et affiche « Le code a changé ».
- Le code a été choisi et le carnet chiffré sur l'appareil de Valentin ; il n'est écrit nulle part ici.
- Pas testé sur un vrai iPhone.

Test : `dev/t168.py` (sans code : ancienne clé ; avec `CARNET_CODE=…` : tout).
