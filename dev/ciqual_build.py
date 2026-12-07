import csv,json
rows={r['alim_code']:r for r in csv.DictReader(open('calnut.csv',encoding='utf-8')) if r['HYPOTH']=='MB'}
def num(s):
    s=(s or '').replace(',','.').strip()
    try: return float(s)
    except: return 0.0
KEYS=['ca','fe','mg','k','zn','p','i','se','cu','mn','na','a','d','e','vk','c','b1','b2','b3','b5','b6','b9','b12','o3']
def vec(code):
    r=rows[str(code)]; g=lambda c: num(r[c])
    return [g('calcium_mg'),g('fer_mg'),g('magnesium_mg'),g('potassium_mg'),g('zinc_mg'),g('phosphore_mg'),g('iode_mcg'),g('selenium_mcg'),g('cuivre_mg'),g('manganese_mg'),g('sodium_mg'),
            g('retinol_mcg')+g('beta_carotene_mcg')/6,g('vitamine_d_mcg'),g('vitamine_e_mg'),g('vitamine_k1_mcg')+g('vitamine_k2_mcg'),g('vitamine_c_mg'),g('vitamine_b1_mg'),g('vitamine_b2_mg'),g('vitamine_b3_mg'),g('vitamine_b5_mg'),g('vitamine_b6_mg'),g('vitamine_b9_mcg'),g('vitamine_b12_mcg'),(g('ag_20_5_epa_g')+g('ag_20_6_dha_g'))*1000]
def kcal(code): return num(rows[str(code)]['nrj_kcal'])
def spec_vec(spec):
    if isinstance(spec,int): return vec(spec), kcal(spec), [rows[str(spec)]['FOOD_LABEL']]
    v=[0]*len(KEYS); k=0; labs=[]
    for c,w in spec:
        x=vec(c); v=[a+b*w for a,b in zip(v,x)]; k+=kcal(c)*w; labs.append(f"{w}×{rows[str(c)]['FOOD_LABEL'][:30]}")
    return v,k,labs
def r3(x):
    if x==0: return 0
    from math import log10,floor
    d=max(0,2-int(floor(log10(abs(x)))))
    return round(x,d)
