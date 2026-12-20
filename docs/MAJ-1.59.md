# Raptor Gym 1.59 (20 déc. 2026, cache v66)

Demande de Valentin : de vraies notifications (rappel de séance, repas, eau, façon Yazio) qui arrivent même appli fermée.

- **Serveur** : Cloudflare Worker `raptor-gym-push` + base D1 + cron toutes les 15 min, déployé depuis le dépôt (dossier `worker/`, Workers Builds). Gratuit, sans carte bancaire. Détails : `worker/README.md`. Les clés VAPID sont créées par le Worker au 1er appel et gardées dans D1 (jamais dans le dépôt).
- **Appli** : Réglages → Séance → « Notifications » (`A.pushOpen`, `pushView`). Interrupteur principal (demande la permission puis abonne l'appareil), séance (heure + jours), petit-déj / déjeuner / collation / dîner (heure + interrupteur), eau (plage + nombre par jour), bouton « Envoyer une notification test ». Le .ics du Calendrier reste en secours.
- **Envoyé au serveur** : abonnement push, fuseau, jours / heures / textes des rappels, et un simple « repas fait » (type + jour, rien d'autre). Désactiver = tout est supprimé côté serveur. Dit dans l'écran et dans LISEZMOI.md.
- **Repas déjà saisi** : le journal n'a pas de type de repas ; `pushWatchLog` devine le repas selon l'heure de l'ajout (fenêtre −90 / +150 min autour de l'heure réglée) et prévient le serveur pour qu'il n'envoie pas le rappel.
- **Toucher la notification** : `sw.js` (`push`, `notificationclick`) ouvre `./?add=lunch` etc. → Nutrition + ajout d'aliment, `?add=water` → Nutrition. Appli déjà ouverte : message `push-open`.
- **Profils** : l'appareil n'a qu'un abonnement ; le propriétaire est le dernier profil qui l'a activé (`raptorgym.pushOwner`), les autres profils affichent une note.
- Limites : un rappel peut arriver jusqu'à 15 min en retard ; 8 envois max par passage du cron (plan gratuit : 10 ms de CPU) ; jamais testé sur le vrai iPhone (iOS 16.4+, appli sur l'écran d'accueil).
- Tests : `dev/t159.py` (port 8799, faux Web Push + faux serveur), `worker/test/test.mjs` (29 contrôles : chiffrement, signature VAPID, heure d'été, doublons, purge, quota). Passent aussi : smoke, t136, t151, t152, t157, t158.
