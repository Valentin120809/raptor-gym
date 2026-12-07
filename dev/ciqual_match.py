import csv,json,re,unicodedata
rows=[r for r in csv.DictReader(open('calnut.csv',encoding='utf-8')) if r['HYPOTH']=='MB']
def num(s):
    s=(s or '').replace(',','.').strip()
    try: return float(s)
    except: return None
cal={r['alim_code']:r for r in rows}
def norm(s):
    s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    s=s.replace('œ','oe').replace('’',"'")
    return [w.rstrip('s') for w in re.findall(r"[a-z0-9]+",s) if len(w)>1 and w not in ('de','du','la','le','les','au','aux','en','et','a','avec','ou','sans','type','aliment','moyen','un','une','des')]
foods=json.load(open('/tmp/foods.json'))
idx=[(c,set(norm(r['FOOD_LABEL'])),num(r['nrj_kcal']) or 0,r['FOOD_LABEL']) for c,r in cal.items()]
out=[]
for f in foods:
    q=set(norm(f['fr']))
    best=[]
    for c,toks,kc,lab in idx:
        inter=len(q&toks)
        if not inter: continue
        s=inter/len(q) - 0.05*len(toks-q)/max(1,len(toks)) - 0.25*abs(kc-f['kcal'])/max(f['kcal'],50)
        best.append((s,c,lab,kc))
    best.sort(reverse=True)
    out.append({'fr':f['fr'],'kcal':f['kcal'],'cands':[(c,lab,kc) for s,c,lab,kc in best[:4]]})
json.dump(out,open('cands.json','w'),ensure_ascii=False)
for i,o in enumerate(out):
    c=o['cands']
    print(i,o['fr'],o['kcal'],'|',' || '.join(f"{x[0]}:{x[1][:55]}:{x[2]:.0f}" for x in c[:3]))
