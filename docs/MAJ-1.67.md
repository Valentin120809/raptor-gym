# 1.67 (24 déc. 2026), cache v76 — carnet de muscu réservé

- Réglages → À propos → « Code d'accès ». Avec le bon code : « Carnet de muscu » sur l'accueil (sous la bibliothèque), et un lien vers la fiche de l'atlas dans chaque fiche d'exercice. Sans code, rien d'autre n'apparaît.
- Le dépôt est public : le carnet est chiffré (`carnet/carnet.bin`, AES-256-GCM). Le code (16 caractères au moins) ouvre la clé dans `carnet/acces.json` (PBKDF2, 600 000 tours). Clé gardée dans localStorage `raptorgym.carnet[.<profil>]`, hors de `S` : jamais exportée ni partagée.
- Plusieurs codes possibles pour le même contenu (`dev/carnet_build.mjs ajout`) : c'est la porte laissée ouverte à une vente plus tard. Limite : un code donné peut être transmis à d'autres ; pour vendre, il faudra des comptes et un serveur (le Worker Cloudflare peut servir).
- Mettre à jour le contenu : `CARNET_CODE=… node dev/carnet_build.mjs maj ebook.html`, puis changer CACHE. L'e-book se fabrique dans le projet Claude « Carnet de muscu » (`claude/carnet-sources.tar.xz.b64`).
- Retirer un code n'empêche pas un téléphone déjà ouvert de lire : refaire une clé avec `init`.
- `carnet/` n'est pas dans la liste de sw.js : gardé hors connexion seulement chez qui a ouvert le carnet.
- Test : `CARNET_CODE=… python3 dev/t168.py`.
