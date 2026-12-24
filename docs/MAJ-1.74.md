# 1.74 (24 déc. 2026), cache v83 : pourcentage de récupération mesuré, heures vivantes

Demandes de Valentin : « juste un pourcentage prouvé », et des heures qui s'actualisent au moins chaque heure.

- **% mesuré** (`RCV`, `recPct`) : part des pratiquants qui avaient retrouvé toutes leurs reps après ce délai. 24 h : 0 % ; 48 h : 40 % ; 72 h et 96 h : 80 %. Aucune valeur inventée entre deux : le dernier palier atteint reste affiché, avec le suivant (« 40 % dans 18 h »). Avant 24 h (pas mesuré) : 0 %.
- Source : McLester 2003 (10 hommes entraînés, 8 exercices, 3 séries à l'échec), chiffres donnés par Bishop, Jones et Woods 2008 (« Recovery From Training: A Brief Review », J Strength Cond Res). Limite : c'est un % de personnes, pas l'état de son muscle ; petit groupe ; dit dans la note de Corps → Récupération. Korak 2015 trouve 50 % à 24 h et 80 % à 48 h, mais accepte 1 rep de moins et ne fait que 2 séries : pas retenu (critère moins strict).
- `recovery()` renvoie `{ m, h, pct, next }`. L'ancien calcul (48 h / 72 h selon la taille du muscle, 10 séries = 0 %) est supprimé. Une séance compte à partir de 2 séries pondérées (choix) ; liste sur 96 h.
- Utilisé dans Corps → Récupération, l'accueil (« récup. 40 % (50 h) », muscle le plus récent de la séance, masqué dès 72 h), la séance vide et le coach IA.
- **Heures** (`recRoll`) : vérifiées chaque minute et au retour dans l'appli ; l'écran n'est redessiné que si une heure a changé, jamais pendant une saisie.
- Séance vide : le seuil de 48 h ne change pas (en moyenne, plus de baisse nette des reps à 48 h).

Test : `dev/t174.py`.
