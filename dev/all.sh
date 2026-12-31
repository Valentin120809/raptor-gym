#!/bin/bash
# Toute la suite de tests en parallèle (3 à la fois, 150 s max par test). Résultats : /tmp/res.txt, dernière ligne FIN.
cd "$(dirname "$0")/.."; export PLAYWRIGHT_BROWSERS_PATH=${PLAYWRIGHT_BROWSERS_PATH:-/opt/pw-browsers}; : > /tmp/res.txt
one() { out=$(timeout 150 python3 "$1" 2>&1); rc=$?; echo "== $1 rc=$rc $(echo "$out" | grep -E '^ÉCHEC|Error' | head -4 | tr '\n' '|')" >> /tmp/res.txt; }
export -f one
ls dev/smoke.py dev/welcome.py dev/nutri.py dev/t[12]*.py | xargs -P 3 -I{} bash -c 'one {}'
echo FIN >> /tmp/res.txt
