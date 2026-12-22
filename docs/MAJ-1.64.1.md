# 1.64.1 (22 déc. 2026, cache v72) — saisie rapide des repas

Bug signalé : « 4 tartines » comptait 4 g. Corrigé dans `E.parseMeal` :
- tartines / tranches de pain = 30 g (mie 25 g), avec la garniture écrite (beurre, confiture, Nutella, miel…) ;
- un petit nombre sans unité n'est plus lu comme des grammes : poids d'une pièce (`f.u` / `f.pc`), sinon « Écris le poids en grammes » ;
- « deux », « x4 », « 1/2 », cuillères, verre, bol, poignée, carré de chocolat ;
- « 1,5 l » n'est plus coupé à la virgule ; « de » ne fait plus trouver n'importe quel aliment ; « tomates » ne compte plus deux fois ; « eau » = eau du robinet.

Limites : « crêpes au Nutella » oublie la garniture ; les menus de fast-food passent par leur icône, pas par le texte.
Poids des pièces et mesures : repères moyens, modifiables avant d'ajouter. Test : `dev/t164.py`.
