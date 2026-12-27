# 1.92 (27 déc. 2026), cache v101 : recherche d'aliments et IA

**Recherche** : dès qu'on tape, « Scanner / Saisie rapide / Manuelle / Recette / IA » disparaît ; « Chercher sur Open Food Facts » passe sous les résultats. Champ vide : tout revient.

**IA** (vérifiée sur la documentation et avec un service simulé, pas avec une vraie clé) : `openrouter/free` existe toujours et filtre les modèles qui lisent les images ; `qwen/qwen3.8-27b` (Groq) n'est pas retiré et lit les images, mais il est en « preview ». Corrigé : sur Groq, la demande réservait trop de jetons pour la limite de 8 000 par minute (probable erreur 413 sur une photo) → réflexion coupée et marge courte. Réponse illisible → 1 nouvel essai.

Test : `dev/t192.py`.
