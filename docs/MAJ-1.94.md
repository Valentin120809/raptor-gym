# 1.94 (27 déc. 2026), cache v103 : onglets des fiches empilées

**Bug** : muscle → exercice → Muscles → fiche complète → « Comment il marche » : l'onglet était coché mais rien ne changeait. La 2e fiche muscle avait le même `id` que la 1re, cachée dessous, et le contenu partait dans celle du dessous. Pareil pour deux fiches exercice empilées.

**Corrigé** : `segSwap` cherche dans la feuille touchée ; le zoom vise la fiche du dessus ; en fermant une fiche empilée, celle du dessous retrouve son onglet et son muscle.

Test : `dev/t194.py`.
