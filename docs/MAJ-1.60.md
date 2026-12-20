# Raptor Gym 1.60 (20 déc. 2026, cache v67)

Demande de Valentin, deux retouches sur les notifications de la 1.59.

- **Une heure par jour de séance** : dans Réglages → Séance → Notifications, chaque jour coché a sa propre ligne d'heure (`p.session.times = {indexJour: 'HH:MM'}`, `sessTime(p, i)`, `C.pushDayTime`). `p.session.time` reste l'heure par défaut et devient la dernière heure choisie, pour les jours ajoutés ensuite. Changer l'heure d'un jour fige d'abord les heures des autres jours. Retirer un jour efface son heure.
- **Serveur inchangé** : `pushReminders` regroupe les jours qui ont la même heure en un seul rappel `session` (le Worker accepte déjà plusieurs heures pour un même type : clé `sub_id, kind, hhmm`). Au plus 7 rappels de séance + 4 repas + 8 eau = 19 ≤ 20.
- **Libellé des repas** : sous Petit-déjeuner / Déjeuner / Collation / Dîner, la ligne d'heure disait « Début de la séance » (texte `remAt` réutilisé par erreur depuis les rappels .ics). Nouvelle clé `pushAt` : « Heure du rappel ».
- Anciens réglages (une seule heure) : lus tels quels, tous les jours gardent l'ancienne heure.
- Test : `dev/t160.py` (port 8800). Passent aussi : t159, smoke, t151, t152.
