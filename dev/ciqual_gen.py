# Outil de la 1.32 : régénère js/micro-data.js. Voir MAJ-1.32-33.md (table CALNUT clonée depuis openfoodfacts-server, dossier external-data/ciqual).
import json
exec(open('build.py').read()); exec(open('overrides.py').read())
c=json.load(open('cands.json')); foods=json.load(open('/tmp/foods.json'))
MI={}; rep=[]
for i,f in enumerate(foods):
    sp=O.get(i,'auto')
    if sp=='auto':
        if not c[i]['cands']: rep.append(f'!! {i} {f["fr"]} SANS'); continue
        sp=int(c[i]['cands'][0][0])
    if sp is None: rep.append(f'-- {i} {f["fr"]}: inconnu'); continue
    v,k,labs=spec_vec(sp)
    MI[f['fr']]=[r3(x) for x in v]
    flag='  <<' if abs(k-f['kcal'])>0.35*max(f['kcal'],40) else ''
    rep.append(f'{i} {f["fr"]} {f["kcal"]} → {k:.0f} {" + ".join(labs)[:90]}{flag}')
json.dump(MI,open('mi.json','w'),ensure_ascii=False)
print('\n'.join(rep))
print(len(MI))
