# 1.64.2 (22 déc. 2026), cache v73 — IA : nouveaux essais automatiques

Signalé : photo du repas → « Le service a renvoyé une erreur. (Provider returned error) » deux fois. Cause exacte non observée (probablement le fournisseur du modèle gratuit en panne ou saturé).
`aiCall` : erreur fournisseur, 408, 429 (hors quota du jour) ou 5xx → 2 nouveaux essais (1,5 s puis 3 s) ; un modèle `:free` passe à `openrouter/free`. Après 3 échecs : message `aiE_busy`. Test dev/t165.py (réponses simulées) ; jamais vérifié avec la vraie panne.
