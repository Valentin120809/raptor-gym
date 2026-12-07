// v1.20 : « Mon perso » en pixel art (dessins générés avec Gemini, recadrés dans img/av/).
// Un gars de la muscu qui se transforme au fil des séances (5 formes), des dinos à collectionner
// en battant ses propres records (exploits personnalisés), des accessoires, des décors et des coffres.
const T3 = (fr, en, it) => ({ fr, en, it });

// ---- Formes : selon le nombre de séances terminées ----
export const STAGES = [
  { n: 0, name: T3('Débutant', 'Rookie', 'Principiante') },
  { n: 5, name: T3('En forme', 'Fit', 'In forma') },
  { n: 15, name: T3('Costaud', 'Strong', 'Robusto') },
  { n: 35, name: T3('Baraqué', 'Jacked', 'Grosso') },
  { n: 70, name: T3('Légende', 'Legend', 'Leggenda') },
];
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

// ---- Personnage : 5 sprites (img/av/hero0..4.png) et points d'accroche des accessoires (en pixels natifs) ----
// hx = centre de la tête, ex = centre des yeux, n = cou, wy = taille (haut du short), ww = largeur du short, sy/sw = épaules
export const RIG = [
  { w: 32, h: 103, hx: 15.5, ex: 14, nx: 15, ny: 22, wy: 56, ww: 23, sy: 25, sw: 20 },
  { w: 38, h: 104, hx: 19.5, ex: 18, nx: 18.5, ny: 22, wy: 54, ww: 25, sy: 25, sw: 26 },
  { w: 44, h: 105, hx: 22.5, ex: 21, nx: 22, ny: 21, wy: 50, ww: 26, sy: 24, sw: 30 },
  { w: 49, h: 108, hx: 25.5, ex: 24, nx: 25, ny: 21, wy: 52, ww: 31, sy: 23, sw: 36 },
  { w: 55, h: 110, hx: 27.5, ex: 26, nx: 27, ny: 20, wy: 54, ww: 33, sy: 22, sw: 40 },
];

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
  I('bg_gym', 'bg', 'Salle de muscu', 'Gym', 'Palestra', 0, 'c'),
  I('bg_beach', 'bg', 'Plage', 'Beach', 'Spiaggia', 220, 'r'),
  I('bg_jungle', 'bg', 'Jungle préhistorique', 'Prehistoric jungle', 'Giungla preistorica', 0, 'e', { chest: 1 }),
  I('bg_volcano', 'bg', 'Volcan', 'Volcano', 'Vulcano', 0, 'l', { chest: 1 }),
];
export const ITEM = Object.fromEntries(ITEMS.map(x => [x.id, x]));
export const SLOTS_AV = ['head', 'eyes', 'neck', 'waist', 'back', 'floor', 'bg'];
export const STARTER = ['bg_gym'];
export const RAR_COL = { c: '#8E8E93', r: '#2F6FE0', e: '#8B5CF6', l: '#D4A20B' };
// Coffre : objet « coffre » pas encore possédé (légendaire plus rare), sinon un objet de la boutique, sinon des griffes
export function openChest(owned, rnd = Math.random) {
  let pool = ITEMS.filter(x => x.chest && !owned.includes(x.id));
  if (!pool.length) pool = ITEMS.filter(x => !owned.includes(x.id));
  if (!pool.length) return { coins: 150 };
  const w = x => ({ l: 1, e: 2, r: 3, c: 3 })[x.rar];
  let r = rnd() * pool.reduce((a, x) => a + w(x), 0);
  for (const x of pool) { r -= w(x); if (r <= 0) return { item: x.id }; }
  return { item: pool.at(-1).id };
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
  D('gold', 'l', 'Raptor doré', 'Golden raptor', 'Raptor dorato', T3('Collectionne les 9 autres dinos', 'Collect the 9 other dinos', 'Colleziona gli altri 9 dino'), s => s.dinos, 9),
];
export const DINO = Object.fromEntries(DINOS.map(d => [d.id, d]));

// ---- Dessin (HTML + sprites en pixel art, agrandis sans flou) ----
const spr = (src, st, cls = '') => `<img class="spr${cls ? ' ' + cls : ''}" src="img/av/${src}.png" alt="" draggable="false" style="${st}">`;
const px = v => `${Math.round(v * 10) / 10}px`;
// Accroche de chaque accessoire : point (x, y) en pixels natifs, largeur, et ancrage (centre, bas ou haut)
function accPos(id, r) {
  switch (id) {
    case 'it_band': return [r.hx, 8.5, 19, -50, -50];
    case 'it_cap': return [r.hx + 1.5, 11, 23, -50, -100];
    case 'it_crown': return [r.hx, 4, 15, -50, -100];
    case 'it_shades': return [r.ex, 13.5, 16, -50, -50];
    case 'it_medal': return [r.nx, r.ny - 1, 10, -50, 0];
    case 'it_chain': return [r.nx, r.ny - 1, 14, -50, 0];
    case 'it_belt': return [r.nx, r.wy, r.ww, -50, -50];
    case 'it_cape': return [r.nx + r.sw * 0.3, r.sy - 2, r.sw * 1.6, -50, 0];
  }
  const fw = { it_db: 26, it_kb: 15, it_shaker: 11, it_wrist: 20, it_gloves: 24, it_shoes: 26, it_trophy: 19 }[id] || 20;
  return [-3, r.h, fw, -100, -100]; // objets posés au sol, à gauche des pieds
}
// Personnage habillé ; u = taille d'un pixel natif à l'écran
export function heroHtml(stage, eq = {}, u = 2, { aura = false } = {}) {
  const r = RIG[stage], acc = id => { const [x, y, w, tx, ty] = accPos(id, r); return spr(id, `left:${px(x * u)};top:${px(y * u)};width:${px(w * u)};transform:translate(${tx}%,${ty}%)`, 'acc'); };
  const back = eq.back ? acc(eq.back) : '', front = ['floor', 'waist', 'neck', 'eyes', 'head'].map(k => eq[k] ? acc(eq[k]) : '').join('');
  return `<div class="rig${aura ? ' aura' : ''}" style="width:${px(r.w * u)};height:${px(r.h * u)}">${back}${spr('hero' + stage, `width:${px(r.w * u)}`, 'body')}${front}</div>`;
}
export const dinoHtml = (id, u = 2, cls = '') => spr('dino_' + id, `height:auto;width:${px({ raptor: 68, blue: 69, trex: 66, trice: 73, ptero: 82, stego: 81, anky: 72, spino: 90, brachio: 73, gold: 75 }[id] * u)}`, 'dino' + (cls ? ' ' + cls : ''));
export const itemHtml = (id, cls = '') => spr(id, '', 'it ' + cls);
// Scène complète : décor + personnage + dino compagnon
export function sceneHtml(g, stage, { u = 2.2, aura = false, cls = '' } = {}) {
  const bg = g.eq?.bg || 'bg_gym';
  return `<div class="av-scene ${cls}" style="background-image:url(img/av/${bg}.png)"><div class="av-ground">${heroHtml(stage, g.eq, u, { aura })}${g.pet ? dinoHtml(g.pet, u * 0.8, 'pet') : ''}</div></div>`;
}

// ---- Quêtes ----
// st = { workouts, sets, kg, prs, weeks, nutriDays, has: {program, gear, macros, supps, body, photo, food},
//        wk: { sessions, ring, sets, nutri } }
// Récompense : c = griffes, x = XP, ch = coffres
const Q = (id, grp, fr, en, it, get, goal, c, x, ch = 0) => ({ id, grp, name: T3(fr, en, it), get, goal, c, x, ch });
const MIL = (grp, base, list, get, mk) => list.map(([g, c, x, ch], i) => Q(`${base}_${g}`, grp, ...mk(g), get, g, c, x, ch));
export const QUESTS = [
  // Pour bien démarrer (une seule fois)
  Q('st_workout', 'start', 'Terminer ta première séance', 'Finish your first workout', 'Termina il tuo primo allenamento', s => s.workouts, 1, 40, 30),
  Q('st_program', 'start', 'Créer un programme', 'Create a program', 'Crea un programma', s => +s.has.program, 1, 30, 20),
  Q('st_gear', 'start', 'Indiquer ton matériel', 'Set your equipment', 'Indica la tua attrezzatura', s => +s.has.gear, 1, 20, 15),
  Q('st_macros', 'start', 'Calculer tes macros', 'Calculate your macros', 'Calcola i tuoi macro', s => +s.has.macros, 1, 30, 20),
  Q('st_food', 'start', 'Noter un repas', 'Log a meal', 'Annota un pasto', s => +s.has.food, 1, 20, 15),
  Q('st_supps', 'start', 'Faire le questionnaire des compléments', 'Take the supplement questionnaire', 'Fai il questionario integratori', s => +s.has.supps, 1, 20, 15),
  Q('st_body', 'start', 'Noter ton poids', 'Log your weight', 'Annota il tuo peso', s => +s.has.body, 1, 20, 15),
  Q('st_photo', 'start', 'Prendre une photo de progression', 'Take a progress photo', 'Scatta una foto dei progressi', s => +s.has.photo, 1, 30, 20),
  Q('st_pr', 'start', 'Battre ton premier record', 'Beat your first record', 'Batti il tuo primo record', s => s.prs, 1, 40, 30),
  // Objectifs au long cours
  ...MIL('long', 'q_wk', [[3, 40, 30], [5, 60, 40], [10, 100, 60, 1], [25, 150, 90], [50, 250, 150, 1], [100, 400, 250, 1], [150, 500, 300], [200, 600, 400, 1], [300, 800, 500, 1]], s => s.workouts, g => [`${g} séances terminées`, `${g} workouts done`, `${g} allenamenti completati`]),
  ...MIL('long', 'q_sets', [[50, 40, 30], [200, 80, 50], [500, 150, 90, 1], [1000, 250, 150], [2500, 450, 300, 1]], s => s.sets, g => [`${g.toLocaleString('fr-FR')} séries de travail`, `${g.toLocaleString('en-GB')} working sets`, `${g.toLocaleString('it-IT')} serie allenanti`]),
  ...MIL('long', 'q_kg', [[1000, 40, 30], [10000, 100, 60], [50000, 200, 120, 1], [100000, 300, 200], [250000, 450, 300, 1], [500000, 700, 450, 1]], s => s.kg, g => [`${g.toLocaleString('fr-FR')} kg soulevés au total`, `${g.toLocaleString('en-GB')} kg lifted in total`, `${g.toLocaleString('it-IT')} kg sollevati in totale`]),
  ...MIL('long', 'q_pr', [[5, 60, 40], [15, 120, 80, 1], [30, 200, 130], [60, 350, 220, 1]], s => s.prs, g => [`${g} records battus`, `${g} records beaten`, `${g} record battuti`]),
  ...MIL('long', 'q_weeks', [[2, 50, 30], [4, 90, 60], [8, 160, 100, 1], [12, 220, 140], [26, 400, 260, 1], [52, 800, 500, 1]], s => s.weeks, g => [`${g} semaines d’affilée avec au moins une séance`, `${g} weeks in a row with at least one workout`, `${g} settimane di fila con almeno un allenamento`]),
  ...MIL('long', 'q_food', [[7, 50, 30], [30, 120, 80, 1], [100, 300, 200, 1]], s => s.nutriDays, g => [`${g} jours de repas notés`, `${g} days of meals logged`, `${g} giorni di pasti annotati`]),
  // Bonus de la semaine (remis à zéro chaque lundi, jamais de pénalité)
  Q('w_s2', 'week', '2 séances cette semaine', '2 workouts this week', '2 allenamenti questa settimana', s => s.wk.sessions, 2, 40, 30),
  Q('w_s3', 'week', '3 séances cette semaine', '3 workouts this week', '3 allenamenti questa settimana', s => s.wk.sessions, 3, 60, 40),
  Q('w_sets', 'week', '30 séries de travail cette semaine', '30 working sets this week', '30 serie allenanti questa settimana', s => s.wk.sets, 30, 50, 30),
  Q('w_ring50', 'week', 'Remplir l’anneau de la semaine à 50 %', 'Fill the week ring to 50%', 'Riempi l’anello della settimana al 50%', s => s.wk.ring, 50, 40, 30),
  Q('w_ring100', 'week', 'Remplir l’anneau de la semaine à 100 %', 'Fill the week ring to 100%', 'Riempi l’anello della settimana al 100%', s => s.wk.ring, 100, 90, 60, 1),
  Q('w_food', 'week', 'Noter tes repas 3 jours cette semaine', 'Log your meals 3 days this week', 'Annota i pasti 3 giorni questa settimana', s => s.wk.nutri, 3, 40, 30),
];
export const QUEST = Object.fromEntries(QUESTS.map(q => [q.id, q]));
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
