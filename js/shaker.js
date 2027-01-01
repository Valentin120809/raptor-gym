// v2.4 : shaker maison (Nutrition), sur le modèle de la page de Valentin « Le shaker maison ». Calculs seuls, aucun affichage.
// La recette se règle avec ce que l'appli sait déjà (âge, objectif, poids, alimentation, lactose, aliments évités, caféine, santé,
// manques du bilan) et 5 réponses propres au shaker (moment, faim, ventre, blender, priorités).
// Ingrédients = noms français exacts de FOODS, en grammes : macros et micronutriments viennent de la liste, rien n'est recopié.
// Sources : protéines par prise 0,25 g/kg ou 20 à 40 g (ISSN, Jäger 2017, PMC5477153) ; lin : 20 g par jour au maximum à cause du cadmium (BfR) ;
// prix relevés par Valentin et Claude le 1er janv. 2027 (ordre de grandeur, à revérifier).

export const SH_SOY = 'Boisson au soja, nature, enrichie en calcium, préemballée', SH_COCOA = 'Cacao, sans sucres ajoutés, poudre soluble',
  SH_LF = 'Lait demi-écrémé (ou à teneur en matière grasse légèrement inférieure), UHT,  à teneur réduite en lactose';
const PRICE = { 'Whey (moyenne)': 0.87 / 25, 'Lait demi-écrémé': 0.28 / 250, 'Flocons d’avoine': 0.14 / 30, 'Graines de chia': 0.09 / 10, 'Graines de lin': 0.25 / 10 };

// Goûts : w = parfum de la poudre, c = couleur du liquide, f = aliments en plus, mix = blender obligatoire, t = points forts, no = famille d'allergène
export const FLAV = [
  { id: 'choco', w: 'choc', c: '#7a4e35', f: [[SH_COCOA, 8]], t: ['price', 'quick', 'taste', 'mg'] },
  { id: 'vanille', w: 'van', c: '#ead9b0', f: [], x: 'shxVan', t: ['quick', 'price'] },
  { id: 'menthe', w: 'choc', c: '#86624a', f: [[SH_COCOA, 6]], x: 'shxMint', t: ['quick', 'taste'] },
  { id: 'pepites', w: 'van', c: '#cfe0c3', f: [['Chocolat noir 70 %', 8]], x: 'shxMint1', t: ['taste'] },
  { id: 'fraise', w: 'van', c: '#f0a3b5', f: [['Fraises', 100]], mix: 1, t: ['complete', 'simple', 'taste', 'light', 'c'] },
  { id: 'framboise', w: 'van', c: '#d98293', f: [['Framboises', 80]], mix: 1, t: ['complete', 'simple', 'satiety', 'light', 'c', 'fib'] },
  { id: 'mangue', w: 'van', c: '#e9b44c', f: [['Mangue', 90]], mix: 1, t: ['complete', 'simple', 'c'] },
  { id: 'myrtille', w: 'van', c: '#9a86b8', f: [['Myrtilles', 80]], mix: 1, t: ['simple', 'light'] },
  { id: 'banane', w: 'choc', c: '#a27a4e', f: [['Banane', 80], [SH_COCOA, 5]], mix: 1, t: ['satiety', 'price', 'taste', 'simple'] },
  { id: 'pomme', w: 'van', c: '#d3b077', f: [['Pomme', 100]], x: 'shxCin', mix: 1, t: ['price', 'simple', 'light'] },
  { id: 'cacahuete', w: 'choc', c: '#95683d', f: [['Beurre de cacahuète', 12], [SH_COCOA, 5]], mix: 1, no: 'peanut', t: ['satiety', 'taste', 'gain'] },
  { id: 'noisette', w: 'choc', c: '#8a5f3c', f: [['Noisettes', 12], [SH_COCOA, 5]], mix: 1, no: 'nut', t: ['satiety', 'taste', 'gain'] },
  { id: 'cafe', w: 'van', c: '#ab8863', f: [], x: 'shxCof', t: ['quick', 'price'], caf: 1 },
];
export const flavOf = id => FLAV.find(x => x.id === id);

// Allergies déclarées dans « Aliments évités » → familles
const FAM = { dairy: /(^|\s)lait(?! d’amande| de coco| de soja)|yaourt|skyr|fromage|whey|caséine|crème fra|mozzarella|emmental|parmesan/i, peanut: /cacahu|arachid/i, nut: /noisette|amande|(^|\s)noix|cajou|pécan|pistache/i, soy: /soja|tofu|tempeh|edamame/i, gluten: /pain|baguette|pâtes|blé|semoule|gluten/i };
export function families(ban) {
  const o = {};
  for (const n in ban || {}) if (ban[n] === 'allergy') for (const k in FAM) if (FAM[k].test(n) && !(k === 'dairy' && /soja/i.test(n))) o[k] = true;
  return o;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r5 = v => Math.round(v / 5) * 5;

// Goûts possibles, du plus adapté au moins adapté
export function flavours(a) {
  const fam = families(a.ban), pr = a.prio || [], low = a.low || [];
  return FLAV.filter(x => !(x.mix && !a.blend) && !(x.no && fam[x.no]) && !x.f.some(([n]) => a.ban?.[n]))
    .map((x, i) => {
      let s = -i * 0.05;
      pr.forEach((k, j) => { if (x.t.includes(k)) s += 3 - j; });
      if (a.hungry && x.t.includes('satiety')) s += 1;
      if (a.goal === 'lose' && x.t.includes('light')) s += 1;
      if (a.goal === 'gain' && x.t.includes('gain')) s += 1;
      if (low.includes('c') && x.t.includes('c')) s += 1.5;
      if (low.includes('mg') && x.t.includes('mg')) s += 1;
      if (x.caf) s -= a.minor || a.caf === 'none' ? 3 : 1;
      if (a.belly && x.t.includes('fib')) s -= 1.5;
      return { ...x, s };
    }).sort((p, q) => q.s - p.s);
}

// a = { minor, kg, goal: lose|keep|gain, kcal, p (objectifs du jour), diet, lactose, ban, caf, health, muscle, protOk, crea, low,
//       when: bf|snack|meal, hungry, belly, blend, prio: [3 max], powder: true|false|null (null = choisi pour toi), fl, off: [] }
// food(nom) → aliment de la liste. Renvoie { ing, fl, list, powder, notes, tp, price }
export function build(a, food) {
  const fam = families(a.ban), h = k => (a.health || []).includes(k), ok = n => food(n) && !a.ban?.[n];
  const noDairy = a.diet === 'vegan' || fam.dairy, when = a.minor && a.when === 'meal' ? 'bf' : a.when || 'bf';
  const list = flavours(a), fl = list.find(x => x.id === a.fl) || list[0];
  const notes = [], care = h('kidney') || h('preg') || h('meds');

  // Boisson
  const drink = (noDairy ? [fam.soy ? null : SH_SOY, 'Boisson à l’avoine', 'Lait d’amande sans sucre'] : a.lactose ? [SH_LF, fam.soy ? null : SH_SOY, 'Boisson à l’avoine'] : ['Lait demi-écrémé', 'Lait écrémé', 'Lait entier', fam.soy ? null : SH_SOY, 'Boisson à l’avoine']).find(n => n && ok(n)) || 'Boisson à l’avoine';
  // Protéines : poudre, ou laitage riche en protéines
  const pows = (noDairy ? ['Protéine végétale (moyenne)'] : ['Whey (moyenne)', 'Protéine végétale (moyenne)']).filter(ok);
  const plain = (noDairy ? [fam.soy ? null : 'Yaourt au soja nature'] : a.lactose ? [] : ['Skyr', 'Yaourt grec 0 %', 'Fromage blanc 0 %']).filter(n => n && ok(n));
  let why = '';
  const auto = !pows.length ? false : !plain.length ? true : (care ? (why = 'shwCare', false) : a.minor ? (why = 'shwMinor', false) : (a.prio || [])[0] === 'simple' ? (why = 'shwSimple', false) : a.protOk ? (why = 'shwProtOk', false) : true);
  const can = pows.length > 0 && plain.length > 0, powder = can && a.powder != null ? a.powder : auto, prot = powder ? pows[0] : plain[0];
  if (can && a.powder != null) why = '';
  // Objectifs du shaker : part de la journée selon le moment
  const SK = { bf: 0.22, snack: 0.15, meal: 0.3 }, SP = { bf: 0.25, snack: 0.2, meal: 0.33 }, DK = { lose: 330, keep: 400, gain: 540 };
  let T = a.kcal ? a.kcal * SK[when] : DK[a.goal || 'keep'] * { bf: 1, snack: 0.75, meal: 1.25 }[when];
  T = clamp(T, 220, 800);
  const tp = Math.round(clamp(Math.max(20, 0.25 * (a.kg || 70), a.p ? a.p * SP[when] : 0), 20, a.minor || care ? 30 : 40));
  const off = a.off || [], seedN = ['Graines de chia', 'Graines de lin'].find(ok), seedG = a.belly ? 5 : 10;
  const seed = seedN && !off.includes('seed'), fx = fl.f;
  const kc = (n, g) => (food(n)?.kcal || 0) * g / 100, pr = (n, g) => (food(n)?.p || 0) * g / 100;
  // jamais de portion réduite avant 18 ans ou en cas de problème de santé ; 60 g d'avoine au plus (sinon ce n'est plus buvable) :
  // au-delà, c'est le lait puis une banane qui complètent
  const oatN = ok('Flocons d’avoine') ? 'Flocons d’avoine' : null, lo = when === 'snack' ? 20 : a.minor || care ? 30 : 20, hi = a.blend ? 60 : 40;
  let milk = prot && !powder ? 200 : 250, oat = 0, pg = 0, plus = 0;
  const canBan = a.blend && ok('Banane') && fl.id !== 'banane';
  const calc = () => {
    const base = [...fx, ...(seed ? [[seedN, seedG]] : []), [drink, milk], ...(plus ? [['Banane', plus]] : [])];
    const K = base.reduce((s, [n, g]) => s + kc(n, g), 0), P = base.reduce((s, [n, g]) => s + pr(n, g), 0);
    oat = oatN ? 30 : 0;
    for (let i = 0; i < 4; i++) {
      if (prot) {
        const miss = (tp - P - (oatN ? pr(oatN, oat) : 0)) / (food(prot).p / 100);
        pg = powder ? clamp(r5(miss), 15, a.minor || care ? 25 : 35) : clamp(Math.round(miss / 25) * 25, 100, 200);
      }
      if (oatN) oat = clamp(r5((T - K - (prot ? kc(prot, pg) : 0)) / (food(oatN).kcal / 100)) + (a.hungry ? 10 : 0), lo, hi);
    }
    return T - K - (prot ? kc(prot, pg) : 0) - (oatN ? kc(oatN, oat) : 0);
  };
  let left = calc();
  if (left > 50) { milk = prot && !powder ? 250 : 300; left = calc(); }
  if (left > 70 && canBan) { plus = left > 120 ? 120 : 80; left = calc(); }
  const ing = [], put = (id, n, g, why2, o = {}) => ing.push({ id, n, g, why: why2.filter(Boolean), price: n && PRICE[n] && !(id === 'prot' && a.lactose) ? PRICE[n] * g : null, ...o });
  if (prot) put('prot', prot, pg, [powder ? 'shiPow' : noDairy ? 'shiSoyY' : 'shiSkyr', why, powder && a.lactose && !noDairy ? 'shiIso' : '', powder && noDairy ? 'shiVeg' : '', powder && fam.soy ? 'shiLec' : ''], { lab: powder ? (prot === 'Whey (moyenne)' ? (a.lactose ? 'shlIso' : 'shlWhey') : 'shlVeg') : '', wf: powder ? fl.w : '' });
  put('drink', drink, milk, [drink === SH_LF ? 'shiLf' : drink === SH_SOY ? 'shiSoy' : /avoine|amande/.test(drink) ? 'shiOatD' : 'shiMilk'], { ml: 1, lab: drink === SH_LF ? 'shlLf' : drink === SH_SOY ? 'shlSoy' : '' });
  if (oatN) put('oat', oatN, oat, ['shiOat', a.kcal ? 'shiOatT' : 'shiOatD0', a.hungry ? 'shiOatH' : '', fam.gluten ? 'shiGf' : ''], { lab: a.blend ? '' : 'shlOatF' });
  if (plus) put('plus', 'Banane', plus, ['shiPlus']);
  fx.forEach(([n, g], i) => put('fl' + i, n, g, [i ? 'shiCoco' : { 'Chocolat noir 70 %': 'shiChips', 'Beurre de cacahuète': 'shiPb', Noisettes: 'shiHz', Banane: 'shiBan' }[n] || (n === SH_COCOA ? 'shiCoco' : 'shiFruit')], { lab: n === SH_COCOA ? 'shlCoco' : '' }));
  if (fl.x) { const dec = fl.caf && (a.minor || h('preg') || ['none', 'sens'].includes(a.caf)); put('x', null, 0, [fl.x + 'W', dec ? 'shxDecW' : ''], { lab: dec ? 'shxDec' : fl.x, q: fl.x + 'Q' }); }
  if (seedN) put('seed', seedN, seedG, [seedN === 'Graines de lin' ? 'shiLin' : 'shiChia', a.belly ? 'shiBelly' : ''], { opt: 1, off: !seed });
  if (a.crea && !a.minor && !care) put('crea', null, 0, ['shiCrea'], { lab: 'shlCrea', q: 'shqCrea', opt: 1, off: off.includes('crea') });
  put('ice', null, 0, ['shiIce'], { lab: 'shlIce', q: 'shqIce' });
  if (a.minor) notes.push('shnMinor');
  if (care) notes.push('shnCare');
  if (when === 'meal') notes.push('shnMeal');
  if (Object.keys(fam).length) notes.push('shnAll');
  return { ing, fl, list, powder, canPow: can, notes, tp, T: Math.round(T), when, price: ing.filter(x => !x.off && x.n).every(x => x.price != null || /^fl|plus/.test(x.id)) ? ing.filter(x => !x.off).reduce((s, x) => s + (x.price || 0), 0) : null };
}
