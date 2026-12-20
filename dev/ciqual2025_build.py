# Outil de la 1.54 : génère js/foods-ciqual.js depuis la table Ciqual 2025 de l'Anses.
# Source : copie publique d'Open Food Facts (dépôt openfoodfacts/openfoodfacts-server, dossier external-data/ciqual/ciqual),
#   git clone --depth 1 --filter=blob:none --sparse https://github.com/openfoodfacts/openfoodfacts-server.git /tmp/offs
#   (cd /tmp/offs && git sparse-checkout set external-data/ciqual)
# Lancer depuis la racine : python3 dev/ciqual2025_build.py /tmp/offs/external-data/ciqual/ciqual
# Valeurs « traces » = 0, « < x » = x / 2, « - » = manquant. Micronutriments manquants = médiane du même sous-groupe Ciqual
# (sinon du groupe) ; aliment sans détail si plus de 12 des 24 valeurs manquent. Aliments infantiles et « aliments moyens » exclus.
import csv, sys, json, re, statistics, os
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/offs/external-data/ciqual/ciqual'
fr = list(csv.reader(open(f'{D}/CIQUAL2025_FR_2025_11_03.csv', encoding='utf-8'), delimiter='\t'))
en = list(csv.reader(open(f'{D}/CIQUAL2025_ENG_2025_11_03.csv', encoding='utf-8'), delimiter='\t'))
H = [re.sub(r'\s+', ' ', h) for h in fr[0]]
def col(*keys):
    for i, h in enumerate(H):
        if all(k in h for k in keys): return i
    raise SystemExit('colonne introuvable : ' + ' / '.join(keys))
EN = {r[6]: r[7] for r in en[1:]}
C = dict(kcal=col('Règlement', 'kcal'), p=col('Protéines', 'Jones'), c=col('Glucides'), f=col('Lipides'), fib=col('Fibres'),
         ca=col('Calcium'), fe=col('Fer (mg'), mg=col('Magnésium'), k=col('Potassium'), zn=col('Zinc'), ph=col('Phosphore'), i=col('Iode'),
         se=col('Sélénium'), cu=col('Cuivre'), mn=col('Manganèse'), na=col('Sodium'), aer=col('équivalents rétinol'), ret=col('Rétinol'), bc=col('Beta-Carotène'),
         d=col('Vitamine D (µg'), e=col('Alpha-tocophérol'), ev=col('Vitamine E (mg'), k1=col('K1'), k2=col('K2'), vc=col('Vitamine C'), b1=col('B1'), b2=col('B2'),
         b3=col('B3'), b5=col('B5'), b6=col('Vitamine B6'), b9=col('Folates totaux (µg'), b12=col('B12'), epa=col('EPA'), dha=col('DHA'))
def num(s):
    s = (s or '').strip().replace(',', '.')
    if s in ('', '-'): return None
    if s.lower() == 'traces': return 0.0
    if s.startswith('<'):
        try: return float(s[1:].strip()) / 2
        except ValueError: return None
    try: return float(s)
    except ValueError: return None
def micro(r):
    g = lambda k: num(r[C[k]])
    a = g('aer')
    if a is None and (g('ret') is not None or g('bc') is not None): a = (g('ret') or 0) + (g('bc') or 0) / 6
    e = g('e') if g('e') is not None else g('ev')
    vk = None if g('k1') is None and g('k2') is None else (g('k1') or 0) + (g('k2') or 0)
    o3 = None if g('epa') is None and g('dha') is None else ((g('epa') or 0) + (g('dha') or 0)) * 1000
    return [g('ca'), g('fe'), g('mg'), g('k'), g('zn'), g('ph'), g('i'), g('se'), g('cu'), g('mn'), g('na'), a, g('d'), e, vk, g('vc'),
            g('b1'), g('b2'), g('b3'), g('b5'), g('b6'), g('b9'), g('b12'), o3]
CAT = {'01': 'dish', '04': 'meat', '05': 'dairy', '06': 'drink', '07': 'sweet', '08': 'sweet', '09': 'fat'}
SUB = {'0201': 'veg', '0202': 'starch', '0203': 'legume', '0204': 'fruit', '0205': 'nuts', '0303': 'sweet', '1001': 'fat', '1010': 'legume', '1009': 'legume'}
def cat(r):
    if r[1] in SUB: return SUB[r[1]]
    if r[0] == '03': return 'starch'
    if r[0] == '10': return 'misc'
    return CAT.get(r[0], 'misc')
def r3(x):
    if not x: return 0
    from math import log10, floor
    d = max(0, 2 - int(floor(log10(abs(x)))))
    v = round(x, d)
    return int(v) if v == int(v) else v
rows = [r for r in fr[1:] if r[0] not in ('00', '11') and 'aliment moyen' not in r[7].lower() and r[7].strip()]
mic = {r[6]: micro(r) for r in rows}
def med(key_of, k):
    out = {}
    for r in rows:
        v = mic[r[6]][k]
        if v is not None: out.setdefault(key_of(r), []).append(v)
    return {g: statistics.median(v) for g, v in out.items()}
MED = [(med(lambda r: r[2], k), med(lambda r: r[1], k), med(lambda r: r[0], k)) for k in range(24)]
base = set(json.loads(sys.stdin.read())) if not sys.stdin.isatty() else set()
out, nomi, seen = [], 0, set()
for r in rows:
    p, c, f, fib = (num(r[C[k]]) for k in ('p', 'c', 'f', 'fib'))
    kcal = num(r[C['kcal']])
    if kcal is None and p is None and c is None and f is None: continue
    p, c, f, fib = p or 0, c or 0, f or 0, fib or 0
    if kcal is None: kcal = 4 * p + 4 * c + 9 * f + 2 * fib
    name = r[7].strip().replace("'", '’')
    name = name[0].upper() + name[1:]
    if name in base or name in seen: continue
    seen.add(name)
    m = mic[r[6]]
    miss = sum(v is None for v in m)
    if miss > 12: mi = 0; nomi += 1
    else:
        mi = []
        for k, v in enumerate(m):
            if v is None:
                a, b, g = MED[k]
                v = a.get(r[2], b.get(r[1], g.get(r[0], 0)))
            mi.append(r3(v))
    eng = (EN.get(r[6]) or name).strip().replace("'", '’')
    out.append([cat(r), name, eng[0].upper() + eng[1:], round(kcal), r3(p), r3(c), r3(f), r3(fib), mi])
js = ('// v1.54 : aliments de la table Ciqual 2025 de l’Anses (copie publique d’Open Food Facts, dossier external-data/ciqual/ciqual).\n'
      '// « Anses. 2025. Table de composition nutritionnelle des aliments Ciqual. » Généré par dev/ciqual2025_build.py.\n'
      '// [catégorie, nom fr, nom en, kcal, protéines, glucides, lipides, fibres (pour 100 g), micronutriments dans l’ordre MK ou 0]\n'
      '// Micronutriments manquants dans la table = médiane du même sous-groupe Ciqual (estimation) ; 0 = pas de détail.\n'
      'export const CQ = [\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out) + '\n];\n')
open('js/foods-ciqual.js', 'w').write(js)
print(len(out), 'aliments,', nomi, 'sans micronutriments,', round(len(js) / 1024), 'Ko')
