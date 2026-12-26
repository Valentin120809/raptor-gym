# 1.77 (26 déc. 2026), cache v86 : les dinos gagnent des niveaux et évoluent

Demande de Valentin : le dino compagnon progresse en même temps que l'avatar quand il est choisi, avec de vraies évolutions.

## Niveaux
- À la fin d'une séance, le compagnon choisi gagne la même XP que l'avatar pour la séance (25, ou 50 avec un piment). C'est noté dans la séance : `w.pet`, `w.petX`. L'XP d'un dino = somme de ses séances (`petLv(id)`), donc supprimer une séance retire son XP, comme pour l'avatar.
- Les séances d'avant la 1.77 ne comptent pas ; chaque dino garde son niveau si on change de compagnon. Le compagnon qui compte est celui choisi à la fin de la séance. L'XP des quêtes va seulement à l'avatar.
- Courbe `AV.dinoXpFor` = 50 + 25 par niveau : niveau 3 après 5 séances ensemble, niveau 6 après 20.
- Récompenses (choix de Claude) : 20 griffes par niveau, coffre en bois à la 1re évolution, en argent à la forme ultime. `g.petLvl` retient le dernier niveau récompensé.

## Évolutions
- 3 formes par dino (`AV.DINO_FORMS`, niveaux 1 / 3 / 6) : `dino_<id>.png`, `dino_<id>_2.png`, `dino_<id>_3.png`. 36 dessins Gemini, largeurs dans `DINO_W`.
- Méthode : une planche de 6 dinos (fond #FF00FF, ×5) envoyée à Gemini, « stage 2 », puis « stage 3 » dans la même conversation ; 7 images en tout, quota non atteint. Image affichée 1:1 sur une toile plein écran, 2 captures, puis `dev/dino_extract.py` (grille de 4,16 px). Si Gemini tourne plus de 2 min, recharger la conversation.
- Dessins de base réparés : brachiosaure (trous dans les pattes), ptérodactyle (aile coupée), tricératops (bec coupé).
- Où : scène de l'avatar, ligne du compagnon sous l'XP, fiche du dino (toucher une carte : `petSheet`, bouton « Choisir comme compagnon »), fin de séance (`petAfter`), avatar du repos.
- Quêtes `q_evo` (1, 4, 10 évolutions) et titre « Dresseur de dinos ».

## Correctifs
- « Appliquer » une suggestion mettait la charge la plus lourde sur toutes les séries : chaque série garde maintenant son écart (`sug.ws`, `E.planSets`).
- Alternance par semaines : « semaine 2/5 » dans la carte de séance (`ex.altW`).

Test : `dev/t177.py`. Jamais testé sur le vrai iPhone.
