// v1.83 : bonus de la semaine qui changent, quêtes de boss, d'eau et de check-list, titre « Tueur de boss »
// v1.77 : les dinos compagnons gagnent des niveaux et évoluent (3 formes chacun)
// v1.21 : l'avatar existe en version masculine et féminine (même progression, seul le dessin change),
// coffres en bois / argent / or, piments (XP doublée à la prochaine séance), plus de dinos, d'objets et de quêtes.
// v1.20 : « Mon perso » en pixel art (dessins générés avec Gemini, recadrés dans img/av/).
// Un gars de la muscu qui se transforme au fil des séances (5 formes), des dinos à collectionner
// en battant ses propres records (exploits personnalisés), des accessoires, des décors et des coffres.
import { PX as WPX, PT as WPT, RIG_W, viewOf } from './wear.js';
const T3 = (fr, en, it) => ({ fr, en, it });

// ---- Formes : selon le nombre de séances terminées ----
export const STAGES = [
  { n: 0, name: T3('Débutant', 'Rookie', 'Principiante'), nameF: T3('Débutante', 'Rookie', 'Principiante') },
  { n: 5, name: T3('En forme', 'Fit', 'In forma'), nameF: T3('En forme', 'Fit', 'In forma') },
  { n: 15, name: T3('Costaud', 'Strong', 'Robusto'), nameF: T3('Costaude', 'Strong', 'Robusta') },
  { n: 35, name: T3('Baraqué', 'Jacked', 'Grosso'), nameF: T3('Baraquée', 'Jacked', 'Possente') },
  { n: 70, name: T3('Légende', 'Legend', 'Leggenda'), nameF: T3('Légende', 'Legend', 'Leggenda') },
];
export const stageName = (i, sex) => STAGES[i][sex === 'f' ? 'nameF' : 'name'];
export const stageOf = workouts => STAGES.reduce((k, s, i) => workouts >= s.n ? i : k, 0);

// ---- Niveaux : XP = 25 par séance + XP des quêtes ----
export const xpFor = lvl => 100 + 40 * (lvl - 1); // XP pour passer du niveau lvl au suivant
export function levelOf(xp) {
  let lvl = 1, rest = xp;
  while (rest >= xpFor(lvl)) { rest -= xpFor(lvl); lvl++; }
  return { lvl, rest, need: xpFor(lvl) };
}

// ---- Ce qui se débloque avec les niveaux (que du fun, jamais une fonction utile de l'appli) ----
export const UNLOCKS = [
  { lvl: 2, id: 'shop', name: T3('La boutique d’accessoires', 'The accessory shop', 'Il negozio di accessori') },
  { lvl: 3, id: 'bg', name: T3('Les décors', 'Backgrounds', 'Gli sfondi') },
  { lvl: 5, id: 'chest', name: T3('Ton premier coffre', 'Your first chest', 'Il tuo primo forziere') },
  { lvl: 7, id: 'victory', name: T3('La fête de fin de séance avec ton dino', 'The end-of-workout party with your dino', 'La festa di fine allenamento col tuo dino') },
  { lvl: 10, id: 'aura', name: T3('L’aura dorée', 'The golden aura', 'L’aura dorata') },
];
export const unlocked = (lvl, id) => lvl >= (UNLOCKS.find(u => u.id === id)?.lvl || 0);

// ---- Personnage : 5 formes × 5 vues (v1.26, dessins Gemini ; points d'accroche dans js/rig360.js) ----
// Hauteur à l'écran (en pixels « du gars » de la v1.20) : chaque forme est réduite ou agrandie à cette taille
export const SHOW_H = [103, 104, 105, 108, 110];
export const rigOf = (stage, sex, v = 0) => RIG_W[sex === 'f' ? 'f' : 'm'][stage][v];
// Rotation : 8 directions (0 face, 1 trois-quarts, 2 profil, 3 trois-quarts dos, 4 dos, puis 5-7 = miroir de 3-1)
export const DIRS = 8;
export const dirView = d => [0, 1, 2, 3, 4, 3, 2, 1][((d % 8) + 8) % 8];
export const dirMirror = d => ((d % 8) + 8) % 8 > 4;

// ---- Objets : slot, prix (griffes), rareté c/r/e/l, chest = seulement dans les coffres ----
const I = (id, slot, fr, en, it, price, rar, opt = {}) => ({ id, slot, name: T3(fr, en, it), price, rar, ...opt });
export const ITEMS = [
  I('it_band', 'head', 'Bandeau rouge', 'Red headband', 'Fascia rossa', 80, 'c'),
  I('it_cap', 'head', 'Casquette noire', 'Black cap', 'Cappellino nero', 100, 'c'),
  I('it_crown', 'head', 'Couronne de champion', 'Champion’s crown', 'Corona da campione', 0, 'l', { chest: 1 }),
  I('it_shades', 'eyes', 'Lunettes de soleil', 'Sunglasses', 'Occhiali da sole', 150, 'r'),
  I('it_medal', 'neck', 'Médaille d’or', 'Gold medal', 'Medaglia d’oro', 160, 'r'),
  I('it_chain', 'neck', 'Chaîne en or', 'Gold chain', 'Catena d’oro', 0, 'e', { chest: 1 }),
  I('it_belt', 'waist', 'Ceinture de force', 'Lifting belt', 'Cintura da sollevamento', 180, 'r'),
  I('it_cape', 'back', 'Cape de héros', 'Hero cape', 'Mantello da eroe', 0, 'e', { chest: 1 }),
  I('it_db', 'floor', 'Haltère', 'Dumbbell', 'Manubrio', 50, 'c'),
  I('it_kb', 'floor', 'Kettlebell', 'Kettlebell', 'Kettlebell', 70, 'c'),
  I('it_shaker', 'floor', 'Shaker', 'Shaker', 'Shaker', 50, 'c'),
  I('it_wrist', 'floor', 'Poignets éponge', 'Sweatbands', 'Polsini', 60, 'c'),
  I('it_gloves', 'floor', 'Gants de muscu', 'Lifting gloves', 'Guanti da palestra', 110, 'r'),
  I('it_shoes', 'floor', 'Baskets', 'Sneakers', 'Scarpe da ginnastica', 130, 'r'),
  I('it_trophy', 'floor', 'Trophée', 'Trophy', 'Trofeo', 0, 'l', { chest: 1 }),
  // v1.21
  I('it_bandp', 'head', 'Bandeau rose', 'Pink headband', 'Fascia rosa', 80, 'c'),
  I('it_beanie', 'head', 'Bonnet', 'Beanie', 'Berretto', 100, 'c'),
  I('it_spikes', 'head', 'Serre-tête crête de dino', 'Dino spikes headband', 'Cerchietto cresta di dino', 170, 'r'),
  I('it_viking', 'head', 'Casque de viking', 'Viking helmet', 'Elmo vichingo', 0, 'e', { chest: 1 }),
  I('it_laurel', 'head', 'Couronne de laurier', 'Laurel wreath', 'Corona d’alloro', 0, 'l', { chest: 1 }),
  I('it_glasses', 'eyes', 'Lunettes rondes', 'Round glasses', 'Occhiali tondi', 110, 'c'),
  I('it_star', 'eyes', 'Lunettes étoiles', 'Star glasses', 'Occhiali a stella', 160, 'r'),
  I('it_towel', 'neck', 'Serviette', 'Towel', 'Asciugamano', 90, 'c'),
  I('it_phones', 'neck', 'Casque audio', 'Headphones', 'Cuffie', 150, 'r'),
  I('it_tooth', 'neck', 'Collier dent de T-Rex', 'T-Rex tooth necklace', 'Collana con dente di T-Rex', 0, 'e', { chest: 1 }),
  I('it_fanny', 'waist', 'Banane', 'Belt bag', 'Marsupio', 130, 'r'),
  I('it_tbelt', 'waist', 'Ceinture de champion', 'Champion belt', 'Cintura da campione', 0, 'l', { chest: 1 }),
  I('it_bag', 'back', 'Sac de sport', 'Gym bag', 'Borsa da palestra', 140, 'r'),
  I('it_wings', 'back', 'Ailes de ptérodactyle', 'Pterodactyl wings', 'Ali di pterodattilo', 0, 'l', { chest: 1 }),
  I('it_bottle', 'floor', 'Gourde', 'Water bottle', 'Borraccia', 50, 'c'),
  I('it_rope', 'floor', 'Corde à sauter', 'Jump rope', 'Corda per saltare', 60, 'c'),
  I('it_pinkdb', 'floor', 'Haltère rose', 'Pink dumbbell', 'Manubrio rosa', 70, 'c'),
  I('it_mat', 'floor', 'Tapis de yoga', 'Yoga mat', 'Tappetino yoga', 80, 'c'),
  I('it_plate', 'floor', 'Disque de 20 kg', '20 kg plate', 'Disco da 20 kg', 90, 'c'),
  I('it_tub', 'floor', 'Pot de protéines', 'Protein tub', 'Barattolo di proteine', 100, 'r'),
  // v1.25 : tenues (débardeur + short recolorés sur le perso) — top / bot = couleurs ; null = couleur d'origine
  I('fit_red', 'fit', 'Tenue rouge', 'Red outfit', 'Completo rosso', 120, 'c', { top: '#D7263D' }),
  I('fit_green', 'fit', 'Tenue verte', 'Green outfit', 'Completo verde', 120, 'c', { top: '#2FA35A' }),
  I('fit_white', 'fit', 'Débardeur blanc', 'White tank top', 'Canotta bianca', 140, 'c', { top: '#EEF0F4' }),
  I('fit_black', 'fit', 'Tout en noir', 'All black', 'Tutto nero', 160, 'r', { top: '#2A2830' }),
  I('fit_pink', 'fit', 'Tenue rose', 'Pink outfit', 'Completo rosa', 160, 'r', { top: '#F06BA8', bot: '#3A2F45' }),
  I('fit_grey', 'fit', 'Short gris', 'Grey shorts', 'Pantaloncini grigi', 140, 'r', { bot: '#8A8F98' }),
  I('fit_raptor', 'fit', 'Tenue raptor', 'Raptor outfit', 'Completo raptor', 0, 'e', { chest: 1, top: '#5E8C3A', bot: '#C9A86A' }),
  I('fit_purple', 'fit', 'Tenue violette', 'Purple outfit', 'Completo viola', 0, 'e', { chest: 1, top: '#7C4DDB', bot: '#26203A' }),
  I('fit_gold', 'fit', 'Tenue de légende', 'Legend outfit', 'Completo leggendario', 0, 'l', { chest: 1, top: '#E8B923', bot: '#1E1E22' }),
  I('bg_gym', 'bg', 'Salle de muscu', 'Gym', 'Palestra', 0, 'c'),
  I('bg_beach', 'bg', 'Plage', 'Beach', 'Spiaggia', 220, 'r'),
  I('bg_jungle', 'bg', 'Jungle préhistorique', 'Prehistoric jungle', 'Giungla preistorica', 0, 'e', { chest: 1 }),
  I('bg_volcano', 'bg', 'Volcan', 'Volcano', 'Vulcano', 0, 'l', { chest: 1 }),
  // v1.22 : salles gagnées seulement avec des quêtes (pas en boutique ni dans les coffres), pour les deux avatars
  I('bg_garage', 'bg', 'Salle old school', 'Old school gym', 'Palestra old school', 0, 'r', { quest: 'q_wk_10' }),
  I('bg_neon', 'bg', 'Salle néon', 'Neon gym', 'Palestra al neon', 0, 'r', { quest: 'q_weeks_4' }),
  I('bg_studio', 'bg', 'Studio pastel', 'Pastel studio', 'Studio pastello', 0, 'e', { quest: 'q_wk_25' }),
  I('bg_roof', 'bg', 'Salle sur le toit', 'Rooftop gym', 'Palestra sul tetto', 0, 'l', { quest: 'q_wk_50' }),
  // v1.54 : décors en plus (pixel art dessiné par code, dev/bg_gen.py) : 4 en boutique, 3 dans les coffres
  I('bg_mountain', 'bg', 'Sommet enneigé', 'Snowy peaks', 'Vette innevate', 240, 'r'),
  I('bg_desert', 'bg', 'Désert', 'Desert', 'Deserto', 240, 'r'),
  I('bg_city', 'bg', 'Toit en ville la nuit', 'City rooftop at night', 'Tetto in città di notte', 300, 'r'),
  I('bg_sakura', 'bg', 'Jardin japonais', 'Japanese garden', 'Giardino giapponese', 360, 'e'),
  I('bg_ocean', 'bg', 'Fond marin', 'Ocean floor', 'Fondale marino', 0, 'e', { chest: 1 }),
  I('bg_aurora', 'bg', 'Aurore boréale', 'Northern lights', 'Aurora boreale', 0, 'e', { chest: 1 }),
  I('bg_space', 'bg', 'Base lunaire', 'Moon base', 'Base lunare', 0, 'l', { chest: 1 }),
];
export const ITEM = Object.fromEntries(ITEMS.map(x => [x.id, x]));
export const SLOTS_AV = ['fit', 'head', 'eyes', 'neck', 'waist', 'back', 'floor', 'bg'];
export const STARTER = ['bg_gym'];
export const RAR_COL = { c: '#8E8E93', r: '#2F6FE0', e: '#8B5CF6', l: '#D4A20B' };
// ---- Coffres (v1.21) : bois = 1 récompense, argent = 2, or = 3 ----
// Récompenses possibles : griffes, piments (XP doublée à la prochaine séance), objets (plus rares dans les meilleurs coffres)
export const CHESTS = [
  { id: 'w', img: 'chest_w', rar: 'c', name: T3('Coffre en bois', 'Wooden chest', 'Forziere di legno'), n: 1 },
  { id: 's', img: 'chest_s', rar: 'r', name: T3('Coffre en argent', 'Silver chest', 'Forziere d’argento'), n: 2 },
  { id: 'g', img: 'chest_g', rar: 'l', name: T3('Coffre en or', 'Gold chest', 'Forziere d’oro'), n: 3 },
];
export const CHEST = Object.fromEntries(CHESTS.map(c => [c.id, c]));
const pick = (pool, w, rnd) => { let r = rnd() * pool.reduce((a, x) => a + w(x), 0); for (const x of pool) { r -= w(x); if (r <= 0) return x; } return pool.at(-1); };
const randInt = (a, b, rnd) => a + Math.floor(rnd() * (b - a + 1) / 5) * 5;
// Objet tiré selon le coffre : bois → communs / rares ; argent → rares / épiques ; or → épiques / légendaires (exclusifs des coffres d'abord)
function chestItem(type, owned, rnd) {
  const ok = { w: ['c', 'r'], s: ['r', 'e'], g: ['e', 'l'] }[type];
  const free = ITEMS.filter(x => !owned.includes(x.id) && !x.quest);
  let pool = free.filter(x => ok.includes(x.rar) && (type === 'w' ? !x.chest : true));
  if (type === 'g' && pool.some(x => x.chest)) pool = pool.filter(x => x.chest);
  if (!pool.length) pool = free.filter(x => !x.chest || type !== 'w');
  if (!pool.length) return null;
  const w = x => ({ c: 4, r: 3, e: 2, l: 1.5 })[x.rar] * (x.chest ? 1.5 : 1);
  return pick(pool, w, rnd).id;
}
export function openChest(type, owned, rnd = Math.random) {
  const out = { coins: 0, pep: 0, items: [] }, mine = [...owned];
  const item = () => { const id = chestItem(type, mine, rnd); if (id) { out.items.push(id); mine.push(id); return true; } return false; };
  if (type === 'w') {
    const r = rnd();
    if (r < 0.15 && item()) return out;
    if (r < 0.40) { out.pep = 1; return out; }
    out.coins = randInt(30, 60, rnd); return out;
  }
  if (type === 's') {
    out.coins = randInt(80, 140, rnd);
    const r = rnd();
    if (r < 0.55 && item()) return out;
    if (r < 0.85) { out.pep = 2; return out; }
    out.coins += 100; return out;
  }
  out.coins = randInt(200, 300, rnd); out.pep = 3;
  if (!item()) out.coins += 300;
  return out;
}

// ---- Dinos à collectionner : chacun se gagne avec un défi (st = statistiques, voir app.js gameStats) ----
const D = (id, rar, fr, en, it, how, get, goal) => ({ id, rar, name: T3(fr, en, it), how, get, goal });
export const DINOS = [
  D('raptor', 'c', 'Raptor', 'Raptor', 'Raptor', T3('Termine ta première séance', 'Finish your first workout', 'Termina il tuo primo allenamento'), s => s.workouts, 1),
  D('trice', 'c', 'Tricératops', 'Triceratops', 'Triceratopo', T3('Réussis 3 exploits', 'Complete 3 feats', 'Completa 3 imprese'), s => s.feats, 3),
  D('stego', 'c', 'Stégosaure', 'Stegosaurus', 'Stegosauro', T3('Fais 300 séries de travail', 'Do 300 working sets', 'Fai 300 serie allenanti'), s => s.sets, 300),
  D('ptero', 'r', 'Ptérodactyle', 'Pterodactyl', 'Pterodattilo', T3('Réussis un exploit aux tractions', 'Complete a pull-up feat', 'Completa un’impresa alle trazioni'), s => s.pullFeats, 1),
  D('blue', 'r', 'Raptor bleu', 'Blue raptor', 'Raptor blu', T3('4 semaines d’affilée avec au moins une séance', '4 weeks in a row with at least one workout', '4 settimane di fila con almeno un allenamento'), s => s.weeks, 4),
  D('anky', 'r', 'Ankylosaure', 'Ankylosaurus', 'Anchilosauro', T3('Soulève 20 000 kg au total', 'Lift 20,000 kg in total', 'Solleva 20.000 kg in totale'), s => s.kg, 20000),
  D('trex', 'e', 'T-Rex', 'T-Rex', 'T-Rex', T3('Bats 10 records', 'Beat 10 records', 'Batti 10 record'), s => s.prs, 10),
  D('spino', 'e', 'Spinosaure', 'Spinosaurus', 'Spinosauro', T3('Réussis 12 exploits', 'Complete 12 feats', 'Completa 12 imprese'), s => s.feats, 12),
  D('brachio', 'e', 'Brachiosaure', 'Brachiosaurus', 'Brachiosauro', T3('Termine 50 séances', 'Finish 50 workouts', 'Termina 50 allenamenti'), s => s.workouts, 50),
  // v1.21 : bébés (vite gagnés), maman raptor, et 4 nouvelles espèces
  D('braptor', 'c', 'Bébé raptor', 'Baby raptor', 'Cucciolo di raptor', T3('Fais 2 séances dans la même semaine', 'Do 2 workouts in the same week', 'Fai 2 allenamenti nella stessa settimana'), s => s.bestWeek, 2),
  D('btrex', 'c', 'Bébé T-Rex', 'Baby T-Rex', 'Cucciolo di T-Rex', T3('Bats ton premier record', 'Beat your first record', 'Batti il tuo primo record'), s => s.prs, 1),
  D('btrice', 'c', 'Bébé tricératops', 'Baby triceratops', 'Cucciolo di triceratopo', T3('Note tes repas 3 jours', 'Log your meals on 3 days', 'Annota i pasti per 3 giorni'), s => s.nutriDays, 3),
  D('mraptor', 'r', 'Maman raptor', 'Mama raptor', 'Mamma raptor', T3('Fais éclore les 3 bébés', 'Hatch the 3 babies', 'Fai schiudere i 3 cuccioli'), s => s.babies, 3),
  D('pachy', 'r', 'Pachycéphalosaure', 'Pachycephalosaurus', 'Pachicefalosauro', T3('Termine 10 séances', 'Finish 10 workouts', 'Termina 10 allenamenti'), s => s.workouts, 10),
  D('para', 'r', 'Parasaurolophus', 'Parasaurolophus', 'Parasaurolofo', T3('Fais 2 000 reps au total', 'Do 2,000 reps in total', 'Fai 2.000 ripetizioni in totale'), s => s.reps, 2000),
  D('dilo', 'e', 'Dilophosaure', 'Dilophosaurus', 'Dilofosauro', T3('Essaie 25 exercices différents', 'Try 25 different exercises', 'Prova 25 esercizi diversi'), s => s.exN, 25),
  D('diplo', 'e', 'Diplodocus', 'Diplodocus', 'Diplodoco', T3('Soulève 100 000 kg au total', 'Lift 100,000 kg in total', 'Solleva 100.000 kg in totale'), s => s.kg, 100000),
  D('gold', 'l', 'Raptor doré', 'Golden raptor', 'Raptor dorato', T3('Collectionne 12 autres dinos', 'Collect 12 other dinos', 'Colleziona altri 12 dino'), s => s.dinos, 12),
];
export const BABIES = ['braptor', 'btrex', 'btrice'];
export const DINO = Object.fromEntries(DINOS.map(d => [d.id, d]));

// ---- Niveaux des dinos (v1.77) : le compagnon choisi gagne la même XP que l'avatar à chaque séance finie avec lui ----
// v1.78 : niveau 3 après 8 séances ensemble, niveau 6 après 30 (25 XP par séance ; 5 et 20 en 1.77, courbe gardée pour la reprise)
export const DINO_FORMS = [
  { lvl: 1, name: T3('Forme de base', 'Base form', 'Forma base') },
  { lvl: 3, name: T3('Évolué', 'Evolved', 'Evoluto') },
  { lvl: 6, name: T3('Forme ultime', 'Ultimate form', 'Forma suprema') },
];
export const dinoXpFor = lvl => 80 + 35 * (lvl - 1);
const dinoXpFor177 = lvl => 50 + 25 * (lvl - 1);
export function dinoLevel(xp, need = dinoXpFor) {
  let lvl = 1, rest = Math.max(0, +xp || 0);
  while (rest >= need(lvl)) { rest -= need(lvl); lvl++; }
  return { lvl, rest, need: need(lvl), form: DINO_FORMS.reduce((k, f, i) => lvl >= f.lvl ? i : k, 0) };
}
export const dinoXpAt = lvl => { let x = 0; for (let l = 1; l < lvl; l++) x += dinoXpFor(l); return x; }; // XP totale pour atteindre un niveau
// XP offerte pour qu'un dino de la 1.77 garde son niveau et sa part de barre avec la nouvelle courbe
export function dinoCatchUp(xp) {
  const o = dinoLevel(xp, dinoXpFor177);
  return Math.max(0, Math.round(dinoXpAt(o.lvl) + o.rest / o.need * dinoXpFor(o.lvl)) - xp);
}

// ---- Boss du mois (v1.80) : un par mois civil, janvier à décembre, toujours le même mois ; images boss_<id>.png (tournées vers la gauche) ----
const B = (id, fr, en, it, sub) => ({ id, name: T3(fr, en, it), sub });
export const BOSSES = [
  B('mammoth', 'Mammouth des glaces', 'Ice mammoth', 'Mammut dei ghiacci', T3('Ses défenses gèlent tout ce qu’elles touchent.', 'Its tusks freeze whatever they touch.', 'Le sue zanne congelano tutto.')),
  B('smilo', 'Smilodon balafré', 'Scarred smilodon', 'Smilodonte sfregiato', T3('Trente ans de combats, aucune défaite.', 'Thirty years of fights, not one defeat.', 'Trent’anni di lotte, nessuna sconfitta.')),
  B('boa', 'Titanoboa', 'Titanoboa', 'Titanoboa', T3('Il serre plus fort que toi au soulevé de terre.', 'It grips harder than you do on deadlifts.', 'Stringe più forte di te nello stacco.')),
  B('ptera', 'Ptérosaure des tempêtes', 'Storm pterosaur', 'Pterosauro delle tempeste', T3('Un battement d’ailes et les haltères s’envolent.', 'One wingbeat and the dumbbells fly away.', 'Un battito d’ali e i manubri volano via.')),
  B('iron', 'Golem de fonte', 'Cast iron golem', 'Golem di ghisa', T3('Fait de tous les disques jamais rangés.', 'Made of every plate nobody put back.', 'Fatto di tutti i dischi mai rimessi a posto.')),
  B('mosa', 'Mosasaure des abysses', 'Abyssal mosasaur', 'Mosasauro degli abissi', T3('Il remonte des profondeurs une fois par an.', 'It rises from the deep once a year.', 'Risale dagli abissi una volta l’anno.')),
  B('lava', 'T-Rex de lave', 'Lava T-Rex', 'T-Rex di lava', T3('Même son échauffement brûle.', 'Even its warm-up burns.', 'Brucia perfino il suo riscaldamento.')),
  B('scorp', 'Scorpion géant', 'Giant scorpion', 'Scorpione gigante', T3('Deux pinces, un dard, zéro jour de repos.', 'Two claws, one sting, zero rest days.', 'Due chele, un pungiglione, zero riposo.')),
  B('giga', 'Giganotosaure', 'Giganotosaurus', 'Giganotosauro', T3('Il regarde les T-Rex de haut.', 'It looks down on T-Rexes.', 'Guarda i T-Rex dall’alto.')),
  B('bones', 'Dino squelette', 'Skeleton dino', 'Dino scheletro', T3('Plus de muscles, mais toujours affamé.', 'No muscles left, but still hungry.', 'Niente muscoli, ma sempre affamato.')),
  B('bear', 'Ours des cavernes', 'Cave bear', 'Orso delle caverne', T3('Tu l’as réveillé pendant sa prise de masse.', 'You woke it up during its bulk.', 'L’hai svegliato durante la sua massa.')),
  B('yeti', 'Yéti des sommets', 'Summit yeti', 'Yeti delle vette', T3('Il s’entraîne dehors, en décembre, sans gants.', 'It trains outside, in December, without gloves.', 'Si allena fuori, a dicembre, senza guanti.')),
];
export const BOSS_DMG = [100, 120, 150]; // dégâts d'une séance selon la forme du dino compagnon
export const BOSS_CRIT = 50;             // en plus si un record est battu dans la séance
// PV fixés à l'arrivée du boss : 80 % des séances que l'on ferait d'ici la fin du mois au rythme des 4 dernières semaines (perWeek)
export const bossHp = (perWeek, daysLeft) => 100 * Math.max(1, Math.round(Math.min(6, Math.max(1, perWeek)) * daysLeft / 7 * 0.8));
export const bossHtml = (id, w = 120, cls = '') => spr('boss_' + id, `height:auto;width:${px(w)}`, 'boss' + (cls ? ' ' + cls : ''));

// ---- Dessin (HTML + sprites en pixel art, agrandis sans flou) ----
const spr = (src, st, cls = '') => `<img class="spr${cls ? ' ' + cls : ''}" src="img/av/${src}.png" alt="" draggable="false" style="${st}">`;
const px = v => `${Math.round(v * 10) / 10}px`;
// Objets posés au sol (v1.23 : les accessoires portés sont dessinés par js/wear.js) : point (x, y) en pixels natifs, largeur, ancrage
// k = pixels natifs de l'avatar par pixel « du gars » (même taille à l'écran pour les deux versions)
function accPos(id, r, k = 1) {
  const fw = FLOOR_W[id] || 20;
  return [-3, r.h, fw * k, -100, -100]; // à gauche des pieds
}
const FLOOR_W = { it_db: 26, it_kb: 15, it_shaker: 11, it_wrist: 20, it_gloves: 24, it_shoes: 26, it_trophy: 19, it_bottle: 9, it_rope: 22, it_plate: 18, it_pinkdb: 24, it_mat: 22, it_tub: 13 };
// Personnage habillé ; u = taille d'un pixel natif à l'écran
// v1.23 : le perso et ses accessoires portés sont peints dans une toile (js/wear.js) sur la même grille de pixels ;
// view = 0..4 (v1.26 : face, trois-quarts, profil, trois-quarts dos, dos). Seuls les objets posés au sol restent des images à côté des pieds.
const WEAR_SLOTS = ['head', 'eyes', 'neck', 'waist', 'back', 'fit'];
export const wearKey = (stage, eq = {}, sex = 'm', view = 0) => [stage, sex === 'f' ? 'f' : 'm', String(viewOf(view)), ...WEAR_SLOTS.map(k => ITEM[eq[k]] ? eq[k] : '')].join('|');
// turn = true : les 5 vues sont peintes d'un coup (une seule visible), la rotation ne fait que changer de toile
export function heroHtml(stage, eq = {}, u = 2, { aura = false, sex = 'm', view = 0, dir = null, turn = false } = {}) {
  const r = rigOf(stage, sex), k = SHOW_H[stage] / r.h; // même hauteur à l'écran pour toutes les formes
  const uu = u * k, d = dir == null ? (viewOf(view) === 4 ? 4 : viewOf(view)) : dir, vis = dirView(d);
  const floor = eq.floor && ITEM[eq.floor] ? (() => { const [x, y, w, tx, ty] = accPos(eq.floor, r, 1 / k); return spr(eq.floor, `left:${px(x * uu)};top:${px(y * uu)};width:${px(w * uu)};transform:translate(${tx}%,${ty}%)`, 'acc'); })() : '';
  const cv = v => {
    const rv = rigOf(stage, sex, v), cw = rv.w + 2 * WPX, ch = rv.h + WPT + 2;
    return `<canvas class="spr wear" data-v="${v}" data-wear="${wearKey(stage, eq, sex, v)}" width="${cw}" height="${ch}"${v === vis ? '' : ' hidden'} style="left:${px((r.ncx - rv.ncx - WPX) * uu)};top:${px((r.h - rv.h - WPT) * uu)};width:${px(cw * uu)};height:${px(ch * uu)}"></canvas>`;
  };
  return `<div class="rig${aura ? ' aura' : ''}" style="width:${px(r.w * uu)};height:${px(r.h * uu)}"><div class="spin${dirMirror(d) ? ' mir' : ''}" style="transform-origin:${px(r.ncx * uu)} 50%">${turn ? [0, 1, 2, 3, 4].map(cv).join('') : cv(vis)}</div>${floor}</div>`;
}
// Largeur affichée (en pixels « du gars ») des 3 formes (v1.77) : les bébés restent plus petits que les adultes
const DINO_W = { raptor: [68, 80, 83], blue: [69, 83, 88], trex: [66, 85, 90], trice: [74, 92, 98], ptero: [88, 92, 98], stego: [81, 90, 97], anky: [72, 72, 79], spino: [90, 92, 98], brachio: [73, 92, 98], gold: [75, 92, 98], braptor: [46, 61, 68], btrex: [42, 59, 62], btrice: [48, 75, 86], mraptor: [66, 81, 87], para: [66, 92, 98], pachy: [62, 90, 93], dilo: [64, 91, 96], diplo: [80, 92, 98] };
// form = 0, 1 ou 2 : fichiers dino_<id>.png, dino_<id>_2.png, dino_<id>_3.png (évolutions dessinées par Gemini)
export const dinoHtml = (id, u = 2, cls = '', form = 0) => spr('dino_' + id + (form ? '_' + (form + 1) : ''), `height:auto;width:${px((DINO_W[id]?.[form] || 70) * u)}`, 'dino' + (cls ? ' ' + cls : ''));
const fitSvg = x => `<svg class="it fit-ic" viewBox="0 0 40 44" aria-hidden="true"><path d="M12 3h4c1 3 7 3 8 0h4l1 5c0 4 3 5 3 9v10H8V17c0-4 3-5 3-9z" fill="${x.top || '#3A5FCD'}" stroke="rgba(0,0,0,.35)" stroke-width="1.4"/><path d="M8 28h24v8l-3 6h-7l-2-5-2 5h-7l-3-6z" fill="${x.bot || '#232228'}" stroke="rgba(0,0,0,.35)" stroke-width="1.4"/></svg>`;
export const itemHtml = (id, cls = '') => ITEM[id]?.slot === 'fit' ? fitSvg(ITEM[id]).replace('class="it fit-ic"', `class="it fit-ic ${cls}"`) : spr(id, '', 'it ' + cls);
// Scène complète : décor + personnage + dino compagnon
export function sceneHtml(g, stage, { u = 2.2, aura = false, cls = '', view = 0, dir = null, turn = false, petForm = 0 } = {}) {
  const bg = g.eq?.bg || 'bg_gym', d = dir == null ? viewOf(view) : dir, back = [3, 4, 5].includes(((d % 8) + 8) % 8);
  return `<div class="av-scene ${cls}" style="background-image:url(img/av/${bg}.png)"><div class="av-ground${g.pet && petForm ? ' evo' : ''}">${heroHtml(stage, g.eq, u, { aura, sex: g.sex, dir: d, turn })}${g.pet ? dinoHtml(g.pet, u * 0.8, 'pet' + (back ? ' back' : ''), petForm) : ''}</div></div>`;
}

// ---- Quêtes ----
// st = { workouts, sets, kg, prs, weeks, nutriDays, has: {program, gear, macros, supps, body, photo, food},
//        wk: { sessions, ring, sets, nutri } }
// Récompense : c = griffes, x = XP, ch = coffre ('w' bois, 's' argent, 'g' or)
const Q = (id, grp, fr, en, it, get, goal, c, x, ch = 0, show) => ({ id, grp, name: T3(fr, en, it), get, goal, c, x, ch, show });
const MIL = (grp, base, list, get, mk) => list.map(([g, c, x, ch], i) => Q(`${base}_${g}`, grp, ...mk(g), get, g, c, x, ch));
const nfr = g => g.toLocaleString('fr-FR'), nen = g => g.toLocaleString('en-GB'), nit = g => g.toLocaleString('it-IT');
export const QUESTS = [
  // Pour bien démarrer (une seule fois)
  Q('st_workout', 'start', 'Terminer ta première séance', 'Finish your first workout', 'Termina il tuo primo allenamento', s => s.workouts, 1, 40, 30),
  Q('st_program', 'start', 'Créer un programme', 'Create a program', 'Crea un programma', s => +s.has.program, 1, 30, 20),
  Q('st_fromprog', 'start', 'Faire une séance de ton programme', 'Do a workout from your program', 'Fai un allenamento del tuo programma', s => +s.has.fromProg, 1, 30, 20),
  Q('st_gear', 'start', 'Indiquer ton matériel', 'Set your equipment', 'Indica la tua attrezzatura', s => +s.has.gear, 1, 20, 15),
  Q('st_macros', 'start', 'Calculer tes macros', 'Calculate your macros', 'Calcola i tuoi macro', s => +s.has.macros, 1, 30, 20),
  Q('st_food', 'start', 'Noter un repas', 'Log a meal', 'Annota un pasto', s => +s.has.food, 1, 20, 15),
  Q('st_scan', 'start', 'Scanner le code-barres d’un aliment', 'Scan a food barcode', 'Scansiona il codice a barre di un alimento', s => +s.has.scan, 1, 20, 15),
  Q('st_supps', 'start', 'Faire le questionnaire des compléments', 'Take the supplement questionnaire', 'Fai il questionario integratori', s => +s.has.supps, 1, 20, 15),
  Q('st_body', 'start', 'Noter ton poids', 'Log your weight', 'Annota il tuo peso', s => +s.has.body, 1, 20, 15),
  Q('st_photo', 'start', 'Prendre une photo de progression', 'Take a progress photo', 'Scatta una foto dei progressi', s => +s.has.photo, 1, 30, 20),
  Q('st_name', 'start', 'Donner un nom à ton avatar', 'Name your avatar', 'Dai un nome al tuo avatar', s => +s.has.named, 1, 15, 10),
  Q('st_pr', 'start', 'Battre ton premier record', 'Beat your first record', 'Batti il tuo primo record', s => s.prs, 1, 40, 30, 'w'),
  // Objectifs au long cours
  ...MIL('long', 'q_wk', [[3, 40, 30], [5, 60, 40], [10, 100, 60, 'w'], [25, 150, 90], [50, 250, 150, 's'], [100, 400, 250, 's'], [150, 500, 300], [200, 600, 400, 'g'], [300, 800, 500, 'g']], s => s.workouts, g => [`${g} séances terminées`, `${g} workouts done`, `${g} allenamenti completati`]),
  ...MIL('long', 'q_sets', [[50, 40, 30], [200, 80, 50], [500, 150, 90, 'w'], [1000, 250, 150], [2500, 450, 300, 's']], s => s.sets, g => [`${nfr(g)} séries de travail`, `${nen(g)} working sets`, `${nit(g)} serie allenanti`]),
  ...MIL('long', 'q_reps', [[500, 40, 30], [2000, 90, 60, 'w'], [5000, 180, 110], [15000, 350, 220, 's'], [40000, 600, 400, 'g']], s => s.reps, g => [`${nfr(g)} reps au total`, `${nen(g)} reps in total`, `${nit(g)} ripetizioni in totale`]),
  ...MIL('long', 'q_kg', [[1000, 40, 30], [10000, 100, 60], [50000, 200, 120, 'w'], [100000, 300, 200], [250000, 450, 300, 's'], [500000, 700, 450, 'g']], s => s.kg, g => [`${nfr(g)} kg soulevés au total`, `${nen(g)} kg lifted in total`, `${nit(g)} kg sollevati in totale`]),
  ...MIL('long', 'q_pr', [[5, 60, 40], [15, 120, 80, 'w'], [30, 200, 130], [60, 350, 220, 's']], s => s.prs, g => [`${g} records battus`, `${g} records beaten`, `${g} record battuti`]),
  ...MIL('long', 'q_feat', [[3, 50, 30], [10, 120, 80, 'w'], [25, 250, 160, 's'], [50, 450, 300, 'g']], s => s.feats, g => [`${g} exploits réussis`, `${g} feats completed`, `${g} imprese completate`]),
  ...MIL('long', 'q_ex', [[10, 40, 30], [25, 100, 60, 'w'], [50, 200, 120, 's']], s => s.exN, g => [`${g} exercices différents essayés`, `${g} different exercises tried`, `${g} esercizi diversi provati`]),
  ...MIL('long', 'q_weeks', [[2, 50, 30], [4, 90, 60], [8, 160, 100, 'w'], [12, 220, 140], [26, 400, 260, 's'], [52, 800, 500, 'g']], s => s.weeks, g => [`${g} semaines d’affilée avec au moins une séance`, `${g} weeks in a row with at least one workout`, `${g} settimane di fila con almeno un allenamento`]),
  ...MIL('long', 'q_dino', [[3, 50, 30], [8, 150, 90, 'w'], [13, 300, 200, 's']], s => s.dinoAll, g => [`${g} dinos dans ta collection`, `${g} dinos in your collection`, `${g} dino nella tua collezione`]),
  ...MIL('long', 'q_evo', [[1, 60, 40, 'w'], [4, 150, 90, 's'], [10, 300, 200, 'g']], s => s.evo, g => g === 1 ? ['Faire évoluer un dino', 'Evolve a dino', 'Fai evolvere un dino'] : [`${g} évolutions de dinos`, `${g} dino evolutions`, `${g} evoluzioni di dino`]),
  ...MIL('long', 'q_food', [[7, 50, 30], [30, 120, 80, 'w'], [100, 300, 200, 's']], s => s.nutriDays, g => [`${g} jours de repas notés`, `${g} days of meals logged`, `${g} giorni di pasti annotati`]),
  ...MIL('long', 'q_body', [[4, 40, 30], [12, 90, 60, 'w'], [30, 180, 120]], s => s.bodyN, g => [`Noter ton poids ${g} fois`, `Log your weight ${g} times`, `Annota il tuo peso ${g} volte`]),
  // v1.83
  ...MIL('long', 'q_boss', [[1, 80, 50, 'w'], [3, 150, 100, 's'], [6, 300, 200, 's'], [12, 800, 500, 'g']], s => s.bosses, g => g === 1 ? ['Battre le boss du mois', 'Beat the boss of the month', 'Sconfiggi il boss del mese'] : [`Battre ${g} boss différents`, `Beat ${g} different bosses`, `Sconfiggi ${g} boss diversi`]),
  ...MIL('long', 'q_water', [[7, 40, 30], [30, 120, 80, 'w'], [90, 250, 160, 's']], s => s.waterDays, g => [`Objectif d’eau atteint ${g} jours`, `Water goal reached on ${g} days`, `Obiettivo d’acqua raggiunto per ${g} giorni`]).map(q => ({ ...q, show: s => s.has.water })),
  ...MIL('long', 'q_check', [[1, 40, 30], [5, 120, 80, 'w'], [15, 250, 160, 's']], s => s.checks, g => g === 1 ? ['Réussir un défi de ta check-list', 'Complete a challenge from your checklist', 'Completa una sfida della tua check-list'] : [`${g} défis de ta check-list réussis`, `${g} checklist challenges completed`, `${g} sfide della check-list completate`]),
  // v1.63 : quêtes du jour (3 tirées chaque jour parmi celles qui te concernent)
  Q('d_workout', 'day', 'Faire une séance aujourd’hui', 'Do a workout today', 'Fai un allenamento oggi', s => s.day.sessions, 1, 15, 15),
  Q('d_sets', 'day', '12 séries de travail aujourd’hui', '12 working sets today', '12 serie allenanti oggi', s => s.day.sets, 12, 15, 15),
  Q('d_food', 'day', 'Noter 3 aliments aujourd’hui', 'Log 3 foods today', 'Annota 3 alimenti oggi', s => s.day.foods, 3, 10, 10),
  Q('d_prot', 'day', 'Atteindre tes protéines du jour', 'Hit today’s protein goal', 'Raggiungi le proteine di oggi', s => s.day.prot, 1, 15, 15, 0, s => s.has.macros),
  Q('d_water', 'day', 'Boire ton objectif d’eau', 'Drink your water goal', 'Bevi il tuo obiettivo d’acqua', s => s.day.water, 1, 10, 10),
  Q('d_supps', 'day', 'Cocher un de tes compléments', 'Tick one of your supplements', 'Spunta un tuo integratore', s => s.day.supps, 1, 5, 5, 0, s => s.has.mySupps),
  // Bonus de la semaine (remis à zéro chaque lundi, jamais de pénalité). v1.83 : les 3 de WEEK_FIX tout le temps + WEEK_N tirés parmi les autres
  Q('w_s2', 'week', '2 séances cette semaine', '2 workouts this week', '2 allenamenti questa settimana', s => s.wk.sessions, 2, 40, 30),
  Q('w_s3', 'week', '3 séances cette semaine', '3 workouts this week', '3 allenamenti questa settimana', s => s.wk.sessions, 3, 60, 40),
  Q('w_s4', 'week', '4 séances cette semaine', '4 workouts this week', '4 allenamenti questa settimana', s => s.wk.sessions, 4, 80, 50, 'w'),
  Q('w_sets', 'week', '30 séries de travail cette semaine', '30 working sets this week', '30 serie allenanti questa settimana', s => s.wk.sets, 30, 50, 30),
  Q('w_pr', 'week', 'Battre un record cette semaine', 'Beat a record this week', 'Batti un record questa settimana', s => s.wk.prs, 1, 50, 30),
  Q('w_new', 'week', 'Essayer un nouvel exercice cette semaine', 'Try a new exercise this week', 'Prova un nuovo esercizio questa settimana', s => s.wk.newEx, 1, 30, 20),
  Q('w_ring50', 'week', 'Remplir l’anneau de la semaine à 50 %', 'Fill the week ring to 50%', 'Riempi l’anello della settimana al 50%', s => s.wk.ring, 50, 40, 30),
  Q('w_ring100', 'week', 'Remplir l’anneau de la semaine à 100 %', 'Fill the week ring to 100%', 'Riempi l’anello della settimana al 100%', s => s.wk.ring, 100, 90, 60, 'w'),
  Q('w_food', 'week', 'Noter tes repas 3 jours cette semaine', 'Log your meals 3 days this week', 'Annota i pasti 3 giorni questa settimana', s => s.wk.nutri, 3, 40, 30),
  Q('w_prot', 'week', 'Atteindre ton objectif de protéines 3 jours', 'Hit your protein goal on 3 days', 'Raggiungi l’obiettivo di proteine per 3 giorni', s => s.wk.prot, 3, 50, 30, 0, s => s.has.macros),
  Q('w_body', 'week', 'Noter ton poids cette semaine', 'Log your weight this week', 'Annota il tuo peso questa settimana', s => s.wk.body, 1, 20, 15),
  // v1.83 (WEEK_NEW : pas montrés la semaine de la mise à jour, où l'ancienne liste reste entière)
  Q('w_ex6', 'week', '6 exercices différents cette semaine', '6 different exercises this week', '6 esercizi diversi questa settimana', s => s.wk.exN, 6, 40, 30),
  Q('w_boss', 'week', 'Attaquer 2 fois le boss du mois', 'Attack the boss of the month twice', 'Attacca 2 volte il boss del mese', s => s.wk.boss, 2, 50, 30, 0, s => s.has.boss),
  Q('w_prio', 'week', '10 séries pour un muscle prioritaire', '10 sets for a priority muscle', '10 serie per un muscolo prioritario', s => s.wk.prio, 10, 60, 40, 0, s => s.has.prio),
  Q('w_water', 'week', 'Atteindre ton objectif d’eau 4 jours', 'Hit your water goal on 4 days', 'Raggiungi l’obiettivo d’acqua per 4 giorni', s => s.wk.water, 4, 40, 30, 0, s => s.has.water),
  Q('w_micro', 'week', '10 micronutriments couverts le même jour', '10 micronutrients covered on the same day', '10 micronutrienti coperti nello stesso giorno', s => s.wk.micro, 10, 50, 30, 0, s => s.has.food),
  Q('w_supps', 'week', 'Cocher un complément 4 jours', 'Tick a supplement on 4 days', 'Spunta un integratore per 4 giorni', s => s.wk.supps, 4, 30, 20, 0, s => s.has.mySupps),
  Q('w_check', 'week', 'Réussir un défi de ta check-list', 'Complete a challenge from your checklist', 'Completa una sfida della tua check-list', s => s.wk.check, 1, 60, 40, 0, s => s.has.check),
];
export const WEEK_FIX = ['w_s2', 'w_s3', 'w_s4'], WEEK_N = 4;
export const WEEK_NEW = ['w_ex6', 'w_boss', 'w_prio', 'w_water', 'w_micro', 'w_supps', 'w_check'];
export const QUEST = Object.fromEntries(QUESTS.map(q => [q.id, q]));
// v1.22 : quêtes qui offrent une salle (décor)
ITEMS.filter(x => x.quest).forEach(x => { if (QUEST[x.quest]) QUEST[x.quest].bg = x.id; else throw new Error('quête inconnue ' + x.quest); });
// v1.65 : titres à afficher sous le nom, 3 rangs (bronze, argent, or), calculés sur les statistiques
const TT = (id, fr, en, it, get, tiers, how) => ({ id, name: T3(fr, en, it), get, tiers, how: T3(...how) });
export const TITLES = [
  TT('workouts', 'Pilier de salle', 'Gym regular', 'Colonna della palestra', s => s.workouts, [10, 50, 200], ['séances terminées', 'workouts done', 'allenamenti completati']),
  TT('weeks', 'Flamme continue', 'Unbroken flame', 'Fiamma continua', s => s.weeks, [4, 12, 52], ['semaines d’affilée', 'weeks in a row', 'settimane di fila']),
  TT('kg', 'Force de la nature', 'Force of nature', 'Forza della natura', s => s.kg, [10000, 100000, 500000], ['soulevés au total', 'lifted in total', 'sollevati in totale']),
  TT('reps', 'Moteur à reps', 'Rep machine', 'Motore da ripetizioni', s => s.reps, [2000, 15000, 40000], ['reps au total', 'reps in total', 'ripetizioni in totale']),
  TT('prs', 'Chasse aux records', 'Record hunter', 'Caccia ai record', s => s.prs, [5, 30, 60], ['records battus', 'records beaten', 'record battuti']),
  TT('ex', 'Touche-à-tout', 'All-rounder', 'Tuttofare', s => s.exN, [10, 25, 50], ['exercices différents', 'different exercises', 'esercizi diversi']),
  TT('food', 'Carnet nickel', 'Spotless log', 'Diario impeccabile', s => s.nutriDays, [7, 30, 100], ['jours de repas notés', 'days of meals logged', 'giorni di pasti annotati']),
  TT('dino', 'Meute de dinos', 'Dino pack', 'Branco di dino', s => s.dinoAll, [3, 8, 13], ['dinos dans la collection', 'dinos in the collection', 'dino nella collezione']),
  TT('evo', 'Dresseur de dinos', 'Dino trainer', 'Addestratore di dino', s => s.evo, [1, 4, 10], ['évolutions de dinos', 'dino evolutions', 'evoluzioni di dino']),
  TT('boss', 'Tueur de boss', 'Boss slayer', 'Ammazzaboss', s => s.bosses, [1, 6, 12], ['boss différents vaincus', 'different bosses defeated', 'boss diversi sconfitti']),
];
export const titleRank = (x, st) => x.tiers.filter(n => x.get(st) >= n).length;

// Phrases quand on touche l'avatar : soutien, jamais de pression
export const CHEERS = [
  T3('Chaque séance compte, même les petites.', 'Every workout counts, even the small ones.', 'Ogni allenamento conta, anche quelli piccoli.'),
  T3('Le repos fait aussi pousser le muscle.', 'Rest builds muscle too.', 'Anche il riposo fa crescere i muscoli.'),
  T3('Pas besoin d’être parfait, juste régulier.', 'No need to be perfect, just consistent.', 'Non serve essere perfetti, solo costanti.'),
  T3('Bois de l’eau, champion.', 'Drink some water, champ.', 'Bevi un po’ d’acqua, campione.'),
  T3('Une semaine ratée ne change rien. On repart.', 'A missed week changes nothing. Let’s go again.', 'Una settimana saltata non cambia nulla. Si riparte.'),
  T3('Fier de toi.', 'Proud of you.', 'Fiero di te.'),
  T3('Dors bien ce soir, c’est là que ça se construit.', 'Sleep well tonight, that’s when it builds.', 'Dormi bene stanotte, è lì che si costruisce.'),
  T3('Technique d’abord, charge ensuite.', 'Technique first, weight second.', 'Prima la tecnica, poi il carico.'),
];
