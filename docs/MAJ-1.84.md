# 1.84 (27 déc. 2026), cache v93 : homme / femme à la bienvenue

- Premier écran (langue, kg / lb) : choix « Tu es » Homme / Femme, facultatif, sans écran en plus.
- Sert aux repos conseillés, à l'avatar, à l'eau et aux micronutriments ; préremplit le calcul des macros. Lecture : `knownSex()` (profil des macros, sinon avatar, sinon `settings.sex`), `mySex()` = défaut « homme ».
- Claude a choisi (Valentin : « fais ce que tu penses être le mieux ») de ne pas ajouter RIR / RPE ni les notifications, pour garder un démarrage court. Ils restent dans Réglages.
- Jamais testé sur iPhone. Test : `dev/welcome.py`.
