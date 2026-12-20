# Serveur de notifications (Cloudflare Worker)

Envoie les rappels de l'appli (séance, repas, eau) par Web Push. Gratuit : Worker + cron toutes les 15 min + base D1.

- `src/index.js` : le Worker (routes `/subscribe`, `/unsubscribe`, `/done`, `GET /` = clé publique VAPID ; cron).
- `schema.sql` : tables D1 (déjà créées dans la base `raptor-gym-db`).
- `wrangler.jsonc` : nom, liaison D1 `DB`, cron. Déployé par Cloudflare (Workers Builds) à chaque push sur main, dossier racine `worker`.
- Clés VAPID : créées par le Worker au premier appel et gardées dans la table `kv` de D1 (rien dans ce dépôt public).
- Données reçues : adresse d'abonnement push et ses clés de chiffrement, fuseau horaire, rappels (type, heure, jours, texte), repas marqués « fait » (3 jours). Rien d'autre.
- Test local (Node 22) : `node --experimental-sqlite worker/test/test.mjs`.
- Premier déploiement : 20 déc. 2026 (Workers Builds, dossier racine `worker`).
