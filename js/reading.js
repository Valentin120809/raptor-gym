// v2.0 : « Tes lectures » : quelles fiches du carnet proposer, d'après la personne et ses réponses aux questionnaires.
// Titres et questions copiés des fiches du carnet (en français, comme le carnet). Vérifié par dev/readcheck.mjs.
export const FICHES = {
  '1': ['Les bases de la musculation', 'Pourquoi soulever une charge rend-il plus fort ?'],
  '2': ['Les 6 mouvements fondamentaux', 'Comment se placer et respirer sur chaque mouvement ?'],
  '3': ['Échauffement et retour au calme', 'Que faire avant et après, et combien de temps ?'],
  '4': ['Séries, répétitions et intensité', 'Jusqu’où pousser une série ?'],
  '5': ['Les temps de repos', 'Combien attendre entre deux séries ?'],
  '6': ['La surcharge progressive', 'Quand et comment augmenter ?'],
  '8': ['Calories et balance énergétique', 'Pourquoi le poids monte-t-il ou descend-il ?'],
  '9': ['Les protéines', 'Combien, quand, dans quels aliments ?'],
  '10': ['Eau et électrolytes', 'Que perd-on en transpirant ?'],
  '11': ['Le sommeil', 'Que se passe-t-il la nuit pour le muscle ?'],
  '12': ['Courbatures, douleur ou blessure', 'Comment distinguer le normal de l’alerte ?'],
  '17': ['Tendons, ligaments, articulations', 'Pourquoi s’adaptent-ils moins vite que le muscle ?'],
  '23': ['Mobilité et étirements', 'Souplesse et mobilité : quelle différence ?'],
  '24': ['Glucides et fibres', 'À quoi servent l’index et la charge glycémiques ?'],
  '26': ['Vitamines et minéraux', 'Lesquels risquent de manquer ?'],
  '27': ['Pourquoi faire du cardio', 'Qu’est-ce qui change dans le cœur et les muscles ?'],
  '28': ['Fréquence cardiaque et zones', 'Comment trouver sa zone 2 ?'],
  '30': ['L’hypertrophie', 'Qu’est-ce qui déclenche la croissance du muscle ?'],
  '31': ['Volume et fréquence', 'Combien de séries par muscle et par semaine ?'],
  '32': ['Développer sa force', 'Pourquoi la force ne dépend-elle pas que de la taille ?'],
  '33': ['Système nerveux et fatigue', 'Qui lâche en premier : le nerf ou le muscle ?'],
  '35': ['Les types de split', 'Full body, upper/lower, PPL : lequel choisir ?'],
  '37': ['Construire son programme', 'Comment assembler tout ce qui précède ?'],
  '40': ['La prise de muscle', 'Quel surplus, à quelle vitesse ?'],
  '41': ['Perte de graisse et recomposition', 'Comment perdre du gras sans perdre de muscle ?'],
  '42': ['La créatine', 'Que fait-elle, pour qui, à quelle dose ?'],
  '43': ['La whey', 'Quand est-elle utile ?'],
  '44': ['La caféine', 'Quel effet, et quel prix sur le sommeil ?'],
  '45': ['Oméga-3, magnésium, vitamine D', 'Utiles à tous, ou seulement en cas de manque ?'],
  '46': ['Compléments secondaires', 'Collagène, probiotiques, BCAA, bêta-alanine : que disent les études ?'],
  '47': ['Cardio et musculation', 'L’un freine-t-il l’autre ?'],
  '48': ['Progresser sur le long terme', 'Plateau, deload, périodisation : que faire quand ça bloque ?'],
  '57': ['Lire une étude scientifique', 'Comment repérer une preuve solide ?'],
  'k1': ['Les bases de la callisthénie', 'Comment progresser sans ajouter de poids ?'],
  'k2': ['Les pompes', 'Quelles étapes de la pompe inclinée aux variantes difficiles ?'],
  'k3': ['Les tractions', 'Comment réussir la première, puis en faire plus ?'],
  'k5': ['Jambes et gainage au poids du corps', 'Comment rendre un exercice plus dur sans matériel ?'],
  'k6': ['Son programme de callisthénie', 'Comment assembler ces mouvements dans la semaine ?'],
  'a1': ['Pectoraux et dentelé antérieur', 'Où sont-ils, que font-ils, comment les travailler ?'],
  'a2': ['Grand dorsal et grand rond', 'Où sont-ils, que font-ils, comment les travailler ?'],
  'a4': ['Deltoïdes et coiffe des rotateurs', 'Où sont-ils, que font-ils, comment les travailler ?'],
  'a5': ['Biceps et avant-bras', 'Où sont-ils, que font-ils, comment les travailler ?'],
  'a6': ['Triceps', 'Où est-il, que fait-il, comment le travailler ?'],
  'a7': ['Abdominaux et obliques', 'Où sont-ils, que font-ils, comment les travailler ?'],
  'a9': ['Fessiers et abducteurs', 'Où sont-ils, que font-ils, comment les travailler ?'],
  'a10': ['Quadriceps', 'Où est-il, que fait-il, comment le travailler ?'],
  'a11': ['Ischio-jambiers et adducteurs', 'Où sont-ils, que font-ils, comment les travailler ?'],
  'a12': ['Mollets et tibial antérieur', 'Où sont-ils, que font-ils, comment les travailler ?'],
};

// Muscle prioritaire du questionnaire du programme → fiche de l'atlas
const PRIO_F = { pecs: 'a1', dos: 'a2', epaules: 'a4', biceps: 'a5', triceps: 'a6', quads: 'a10', ischios: 'a11', fessiers: 'a9', mollets: 'a12', abdos: 'a7' };
// Complément conseillé par le questionnaire → fiche qui l'explique
const SUPP_F = { creatine: '42', whey: '43', casein: '43', veg_protein: '43', gainer: '43', caffeine: '44', preworkout: '44', omega3: '45', magnesium: '45', vitd: '45',
  electrolytes: '10', b12: '26', iron: '26', zinc: '26', multivit: '26', collagen: '46', beta_alanine: '46', citrulline: '46', bcaa: '46', eaa: '46' };

// p = { lvl: 'b'|'i'|'a'|null, goal: 'm'|'f'|'e'|null (programme), nut: 'lose'|'keep'|'gain'|null (macros),
//       suppGoals: [], supps: [] (conseillés), diet: 'omni'|'veg'|'vegan'|null, prio: [], gear: []|null }
// Renvoie [{ g: groupe, ids: [fiches] }], sans doublon : une vingtaine de fiches au plus, pas tout le carnet.
export function picks(p) {
  const out = [], used = new Set();
  const add = (g, ids, max) => { const l = [...new Set(ids.filter(id => FICHES[id] && !used.has(id)))].slice(0, max); if (!l.length) return; l.forEach(i => used.add(i)); out.push({ g, ids: l }); };
  const goals = new Set(p.suppGoals || []), has = k => (p.gear || []).includes(k);
  const muscle = p.goal === 'm' || goals.has('muscle') || p.nut === 'gain' || p.nut === 'recomp';
  const force = p.goal === 'f' || goals.has('force');
  const endu = p.goal === 'e' || goals.has('endu');
  const lose = p.nut === 'lose' || p.nut === 'recomp' || goals.has('fat');
  if (p.lvl === 'b') add('start', ['1', '2', '4', '6'], 4);
  else if (p.lvl === 'a') add('solid', ['48', '57', '33'], 3);
  else add('solid', ['4', '6', '31'], 3);
  // 2 objectifs au plus : d'abord celui du questionnaire du programme
  const obj = [['m', muscle, 'muscle', ['30', '31', p.nut === 'gain' ? '40' : '9']], ['f', force, 'force', ['32', '5', '48']], ['e', endu, 'endu', ['27', '28', '47']], ['l', lose, 'lose', ['41', '8']]];
  obj.filter(o => o[1]).sort((x, y) => (y[0] === p.goal) - (x[0] === p.goal)).slice(0, 2).forEach(o => add(o[2], o[3], 2));
  add('prio', (p.prio || []).map(k => PRIO_F[k]), 3);
  // Ni salle, ni haltères, ni barre : la partie callisthénie
  if (p.gear?.length && !has('gym') && !has('db') && !has('bb')) add('body', ['k1', 'k2', has('pull') ? 'k3' : 'k5'], 3);
  const veg = p.diet === 'veg' || p.diet === 'vegan';
  add('food', [muscle || lose ? '9' : null, veg ? '26' : null, p.nut ? '8' : null, '24'], 2);
  add('supp', (p.supps || []).map(id => SUPP_F[id]), 2);
  add('rest', [goals.has('sleep') ? '11' : null, goals.has('joint') ? '17' : null, goals.has('joint') ? '23' : null, p.lvl === 'b' ? '11' : null, '12'], 2);
  return out;
}
