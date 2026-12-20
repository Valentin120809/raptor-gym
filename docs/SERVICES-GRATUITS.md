# Services gratuits autorisés (12 déc. 2026)

**Règle de Valentin (remplace les anciens refus : IA, serveur, synchro, autres API)** : pour les prochaines MAJ, tout service externe est autorisé, seul critère = gratuit. « Fais un max de choses », dont la détection du repas en photo. (L'assistant IA est codé dans la 1.38.)

## Conditions d'âge vérifiées le 12 déc. 2026 (à corriger dans l'appli et LISEZMOI si besoin)
- **OpenRouter : 18 ans minimum, aucun accord parental prévu** (https://openrouter.ai/terms, mise à jour du 31 août 2026).
- **Groq Cloud : 18 ans minimum** (https://console.groq.com/docs/legal/services-agreement). L'accord parental ne vaut que pour le site groq.com, pas pour l'API.

## Pistes (recherche du 12 déc. 2026, à revérifier)
- **Mistral**, mode gratuit (vision) : 13 ans minimum, accord parental si mineur (mistral.ai/terms-of-use). Données utilisables pour l'entraînement sauf désactivation. Appel direct depuis le navigateur probablement bloqué (CORS, source tierce) → tester, sinon relais Cloudflare Worker gratuit (conditions d'âge Cloudflare à vérifier).
- **Gemini gratuit : écarté** (services payants obligatoires pour une appli proposée dans l'EEE ; 18 ans minimum).
- Clé API : jamais dans le dépôt public ; saisie dans Réglages ou secret du Worker ; exclue de l'export.
- Autres : USDA FoodData Central, raccourci iOS (pas / sommeil → presse-papiers → appli), vraies notifications (Web Push + Worker), sauvegarde auto et classement entre amis (Worker + base D1).
- **Cloudflare** (Workers + D1 + Cron, plan Free, aucune carte bancaire) : sert les notifications push depuis la 1.59 (100 000 requêtes/jour, 10 ms de CPU par exécution). Compte créé par Valentin. Voir worker/README.md.
