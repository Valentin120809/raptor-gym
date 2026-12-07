import json,re
exec(open('build.py').read()); exec(open('overrides.py').read())
P=json.load(open('/tmp/ff.json'))
BURGER=O[322]; CHICK=[[7259,0.4],[36027,0.4],[25604,0.1],[11054,0.05]]; FISH=[[7259,0.45],[26030,0.4],[11054,0.05]]
VEG=[[7259,0.45],[20914,0.35],[25604,0.1]]
def rule(slot,n):
    l=n.lower()
    if slot=='drink' or slot in('boisson',):
        if re.search(r'eau|vittel|cristaline|evian|sans.sucre|z[ée]ro|espresso|caf[ée]',l): return 0
        if re.search(r'shake|milk',l): return 19122
        if re.search(r'jus|orange juice|tropicana|minute maid',l) and 'oasis' not in l: return 2070
        return 18018
    if re.search(r'espresso|caf[ée] allong',l): return 0
    if re.search(r'sundae|mcflurry|fusion|glace|cornet|sunday|kream|mania|softy',l) and slot!='sauce': return 39515
    if re.search(r'shake',l): return 19122
    if re.search(r'cookie',l): return 24684
    if re.search(r'donut|mcpops|beignet|churros',l): return 23880
    if re.search(r'muffin|brownie|cake|moelleux|fondant',l) and 'cheese' not in l: return 23950
    if re.search(r'cheesecake',l): return 19689
    if re.search(r'apple pie|chausson|pie',l): return 23480
    if re.search(r'pomme|fruit|ananas|compote',l) and slot=='dessert': return 13039
    if slot=='sauce':
        if 'ketchup' in l: return 11008
        if re.search(r'barbecue|bbq|chinoise|aigre|curry|moutarde|miel|sweet|samoura|alg|salsa',l): return 11100
        return 11054
    if re.search(r'tacos',l): return O[325]
    if re.search(r'cobette|ma[iï]s',l): return 20066
    if re.search(r'tomate',l): return 20047
    if re.search(r'frite|fries|potato|potatoes|wedges|gaufrette|rustique',l): return 4032
    if re.search(r'onion',l): return [[20035,0.3],[4032,0.6]]
    if re.search(r'chili cheese|mozza|cheese ×|cheese x',l): return [[12726,0.3],[36027,0.6]]
    if re.search(r'salade',l) and slot=='side': return 25604
    if re.search(r'carotte',l): return 20009
    if re.search(r'salade|bowl',l): return O[316]
    if re.search(r'wing',l): return 36033
    if re.search(r'fish|poisson|colin',l): return FISH
    if re.search(r'nugget|tender|strip|bucket|pilon|dips',l) and 'burger' not in l: return 36027
    if re.search(r'tacos',l): return O[325]
    if re.search(r'wrap|twist',l): return O[330]
    if re.search(r'croque',l): return O[297]
    if re.search(r'veggie|plant|végé|vege',l): return VEG
    if re.search(r'fish|poisson|colin',l): return FISH
    if re.search(r'chicken|poulet|crispy|krunchy|colonel|boxmaster|tower|kentucky|louisiane|cbo|cbk|zinger|giant|suprem',l): return CHICK
    return BURGER
MIF={}; rep=[]
for slot,n,k in P:
    sp=rule(slot,n)
    if sp==0 or not k: MIF[n]=[0]*len(KEYS); rep.append(f'{slot}|{n}|0'); continue
    v,kc,labs=spec_vec(sp); f=k/kc
    MIF[n]=[r3(x*f) for x in v]; rep.append(f'{slot}|{n}|{k}|{labs[0][:40]}')
json.dump(MIF,open('mif.json','w'),ensure_ascii=False)
print('\n'.join(rep[140:]))
print(len(MIF))
