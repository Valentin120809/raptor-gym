# 2.0 (31 déc. 2026), cache v109 — carnet en libre accès et « Tes lectures »

- Carnet en libre accès (demande de Valentin) : `carnet/carnet.gz` (83 fiches, gzip, non chiffré), listé dans sw.js (hors connexion). Code d'accès, `carnet.bin`, `acces.json` supprimés ; les clés gardées sur les téléphones sont effacées au lancement.
- « Tes lectures » : `js/reading.js` (`picks(profil)`) choisit une douzaine à une vingtaine de fiches selon niveau, objectif, muscles prioritaires, matériel, macros et compléments conseillés.
- La page s'ouvre au lancement si elle n'est jamais apparue (pas pendant une séance ni depuis une notification), et une fois quand les 4 questionnaires sont finis. Carte sur l'Accueil jusqu'à « Lu ». Ensuite : Réglages → À propos → « Mes lectures conseillées ».
- Une fiche cochée « J'ai lu cette fiche » dans le carnet (`carnet-lu`) est cochée dans la liste.
- Le niveau et l'objectif du questionnaire du programme sont gardés (`S.quizA`) ; sans eux, un sélecteur de niveau sur la page.
- Mettre à jour le contenu : `node dev/carnet_build.mjs ebook.html`, contrôle `dev/readcheck.mjs`. Source du 2.0 : page privée « Carnet : nouveau code » (artifact de Valentin).
- Pas testé sur un vrai iPhone. Tests : `dev/t200.py`, `node --experimental-default-type=module dev/readcheck.mjs`.
