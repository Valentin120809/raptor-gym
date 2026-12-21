# Raptor Gym 1.61 (21 déc. 2026, cache v68)

Demande de Valentin : une notification qui rappelle d'exporter ses données.

- Réglages → Séance → Notifications → **Sauvegarde** (activé de base, dimanche 18:00 ; jour et heure au choix). `p.backup = {on, time, day}` (0 = lundi), `C.pushBackupDay`.
- Envoyé seulement à partir de 14 jours après le dernier export (`from`), puis une fois par semaine tant qu'on n'a pas exporté. Aucun rappel sans export ni séance. L'export et la fin d'une séance relancent `pushSync`.
- Toucher la notification (`./?add=backup`) ouvre Réglages → Données ; iOS impose de toucher « Exporter » soi-même.
- Worker : type `backup`, date `from` rangée dans la table `kv` (`from:<id>`, pas de changement de schéma), effacée au désabonnement.
- Tests : `dev/t161.py` (port 8801), `worker/test/test.mjs`. `dev/smoke.py` échoue sur « carte de sauvegarde après 1 séance », déjà avant cette version (à revoir).
