// v2.5 : mouvement en 3D dans les fiches d'exercice (dossier mv3d/, gardé dans son propre cache)
// v2.4 : shaker maison dans Nutrition
// v2.3 : décors en image pour 13 esthétiques, transparence des cartes, Gym Girl et Gym Bro refaits
// v2.1 : esthétiques Gym Girl, Gym Bro et Goth (+ 3 polices)
// v1.83 : bonus de la semaine qui changent, quêtes et titre de boss, marques de compléments à jour
// v1.80 : boss du mois (12 dessins)
// v1.79 : surnom pour chaque dino
// v1.78 : évolutions des dinos plus longues (8 et 30 séances)
// v1.77 : niveaux et évolutions des dinos (36 dessins de plus)
// v1.70 : bandeau « Nouvelle version » et bouton « Mettre à jour » (l'appli lit VERSION ci-dessous)
// v1.69 : corrections (saisies, supersets, livres, 1 000 g et plus, minuit) et finitions d'affichage
// v1.68 : glisser depuis le bord gauche pour revenir en arrière
// v2.0 : carnet de muscu en libre accès, listé : lisible hors connexion
// v1.59 : vraies notifications (Web Push : évènement push, clic qui ouvre l'appli au bon endroit)
// v1.54 : 3 250 aliments Ciqual 2025, 7 décors, 4 esthétiques, supersets visibles, programmes actifs
// v1.52 : plusieurs profils (3 max), exercices en alternance dans un programme
// v1.50 : bonhomme animé refait (bras, jambes et matériel bien placés)
// v1.43 : historique du coach IA, ajout en haut des listes
// v1.42 : fréquence des compléments, Tasty Crousty, 2 exercices, vidéos TikTok
// v1.38.1 (réponse vide de l'IA) ; v1.38 (IA, photos d'exercices, minuteur, Ton année…)
// Garde l'appli en cache pour qu'elle marche sans réseau.
// Stratégie : réponse immédiate depuis le cache, mise à jour en arrière-plan.
const VERSION = '2.6'; // la même que dans js/app.js
const CACHE = 'raptor-gym-v115';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'fonts/barlow-condensed.woff2', 'fonts/bebas-neue.woff2', 'fonts/pirata-one.woff2', 'fonts/instrument-serif.woff2', 'fonts/geist.woff2', 'fonts/geist-mono.woff2',
  'js/app.js', 'js/carnet.js', 'js/reading.js', 'js/shaker.js', 'js/health.js', 'js/move3d.js', 'js/pose3d.js', 'carnet/carnet.gz', 'js/engine.js', 'js/data.js', 'js/i18n.js', 'js/anatomy.js', 'js/content-tr.js', 'js/exercises-more.js', 'js/coefs.js', 'js/muscles-more.js', 'js/photos.js', 'js/foods-more.js', 'js/focus.js', 'js/fastfood.js', 'js/splits.js', 'js/strength.js', 'js/gear.js', 'js/supps.js', 'js/micros.js', 'js/micro-data.js', 'js/foods-ciqual.js', 'js/recipes.js', 'js/exphotos.js', 'js/brands.js', 'js/avatar.js', 'js/wear.js', 'js/rig360.js', 'js/move.js', 'js/scan.js', 'js/zxing.js', 'js/zxing_reader.wasm',
  'img/av/boss_mammoth.png', 'img/av/boss_smilo.png', 'img/av/boss_boa.png', 'img/av/boss_ptera.png', 'img/av/boss_iron.png', 'img/av/boss_mosa.png', 'img/av/boss_lava.png', 'img/av/boss_scorp.png', 'img/av/boss_giga.png', 'img/av/boss_bones.png', 'img/av/boss_bear.png', 'img/av/boss_yeti.png',
  'img/av/bg_beach.png', 'img/av/bg_garage.png', 'img/av/bg_gym.png', 'img/av/bg_neon.png', 'img/av/bg_roof.png', 'img/av/bg_studio.png', 'img/av/bg_jungle.png', 'img/av/bg_volcano.png', 'img/av/bg_mountain.png', 'img/av/bg_desert.png', 'img/av/bg_city.png', 'img/av/bg_sakura.png', 'img/av/bg_ocean.png', 'img/av/bg_aurora.png', 'img/av/bg_space.png', 'img/av/chest_g.png', 'img/av/chest_s.png', 'img/av/chest_w.png', 'img/av/dino_raptor_2.png', 'img/av/dino_raptor_3.png', 'img/av/dino_blue_2.png', 'img/av/dino_blue_3.png', 'img/av/dino_trex_2.png', 'img/av/dino_trex_3.png', 'img/av/dino_trice_2.png', 'img/av/dino_trice_3.png', 'img/av/dino_ptero_2.png', 'img/av/dino_ptero_3.png', 'img/av/dino_stego_2.png', 'img/av/dino_stego_3.png', 'img/av/dino_anky_2.png', 'img/av/dino_anky_3.png', 'img/av/dino_spino_2.png', 'img/av/dino_spino_3.png', 'img/av/dino_brachio_2.png', 'img/av/dino_brachio_3.png', 'img/av/dino_gold_2.png', 'img/av/dino_gold_3.png', 'img/av/dino_braptor_2.png', 'img/av/dino_braptor_3.png', 'img/av/dino_btrex_2.png', 'img/av/dino_btrex_3.png', 'img/av/dino_btrice_2.png', 'img/av/dino_btrice_3.png', 'img/av/dino_mraptor_2.png', 'img/av/dino_mraptor_3.png', 'img/av/dino_para_2.png', 'img/av/dino_para_3.png', 'img/av/dino_pachy_2.png', 'img/av/dino_pachy_3.png', 'img/av/dino_dilo_2.png', 'img/av/dino_dilo_3.png', 'img/av/dino_diplo_2.png', 'img/av/dino_diplo_3.png', 'img/av/dino_anky.png', 'img/av/dino_blue.png', 'img/av/dino_brachio.png', 'img/av/dino_braptor.png', 'img/av/dino_btrex.png', 'img/av/dino_btrice.png', 'img/av/dino_dilo.png', 'img/av/dino_diplo.png', 'img/av/dino_gold.png', 'img/av/dino_mraptor.png', 'img/av/dino_pachy.png', 'img/av/dino_para.png', 'img/av/dino_ptero.png', 'img/av/dino_raptor.png', 'img/av/dino_spino.png', 'img/av/dino_stego.png', 'img/av/dino_trex.png', 'img/av/dino_trice.png', 'img/av/egg.png', 'img/av/egg_hatch.png', 'img/av/hero0_1.png', 'img/av/hero0_2.png', 'img/av/hero0_3.png', 'img/av/hero0_4.png', 'img/av/hero1_1.png', 'img/av/hero1_2.png', 'img/av/hero1_3.png', 'img/av/hero1_4.png', 'img/av/hero2_1.png', 'img/av/hero2_2.png', 'img/av/hero2_3.png', 'img/av/hero2_4.png', 'img/av/hero3_1.png', 'img/av/hero3_2.png', 'img/av/hero3_3.png', 'img/av/hero3_4.png', 'img/av/hero4_1.png', 'img/av/hero4_2.png', 'img/av/hero4_3.png', 'img/av/hero4_4.png', 'img/av/heroF0_1.png', 'img/av/heroF0_2.png', 'img/av/heroF0_3.png', 'img/av/heroF0_4.png', 'img/av/heroF1_1.png', 'img/av/heroF1_2.png', 'img/av/heroF1_3.png', 'img/av/heroF1_4.png', 'img/av/heroF2_1.png', 'img/av/heroF2_2.png', 'img/av/heroF2_3.png', 'img/av/heroF2_4.png', 'img/av/heroF3_1.png', 'img/av/heroF3_2.png', 'img/av/heroF3_3.png', 'img/av/heroF3_4.png', 'img/av/heroF4_1.png', 'img/av/heroF4_2.png', 'img/av/heroF4_3.png', 'img/av/heroF4_4.png', 'img/av/hero0.png', 'img/av/hero1.png', 'img/av/hero2.png', 'img/av/hero3.png', 'img/av/hero4.png', 'img/av/heroF0.png', 'img/av/heroF1.png', 'img/av/heroF2.png', 'img/av/heroF3.png', 'img/av/heroF4.png', 'img/av/it_bag.png', 'img/av/it_band.png', 'img/av/it_bandp.png', 'img/av/it_beanie.png', 'img/av/it_belt.png', 'img/av/it_bottle.png', 'img/av/it_cap.png', 'img/av/it_cape.png', 'img/av/it_chain.png', 'img/av/it_chest.png', 'img/av/it_crown.png', 'img/av/it_db.png', 'img/av/it_fanny.png', 'img/av/it_glasses.png', 'img/av/it_gloves.png', 'img/av/it_kb.png', 'img/av/it_laurel.png', 'img/av/it_mat.png', 'img/av/it_medal.png', 'img/av/it_pep.png', 'img/av/it_phones.png', 'img/av/it_pinkdb.png', 'img/av/it_plate.png', 'img/av/it_rope.png', 'img/av/it_shades.png', 'img/av/it_shaker.png', 'img/av/it_shoes.png', 'img/av/it_spikes.png', 'img/av/it_star.png', 'img/av/it_tbelt.png', 'img/av/it_tooth.png', 'img/av/it_towel.png', 'img/av/it_trophy.png', 'img/av/it_tub.png', 'img/av/it_viking.png', 'img/av/it_wings.png', 'img/av/it_wrist.png',
  'img/look/beast.webp', 'img/look/clean-l.webp', 'img/look/clean.webp', 'img/look/cosmos.webp', 'img/look/iris.webp', 'img/look/iris-l.webp', 'img/look/glace-l.webp', 'img/look/glace.webp', 'img/look/goth.webp', 'img/look/gymbro.webp', 'img/look/gymgirl-l.webp', 'img/look/gymgirl.webp', 'img/look/jurassic.webp', 'img/look/luxe.webp', 'img/look/mono-l.webp', 'img/look/mono.webp', 'img/look/neon.webp', 'img/look/retro.webp', 'img/look/zen-l.webp', 'img/look/zen.webp',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
// Fichiers de la 3D (1,4 Mo) : gardés d'une version à l'autre, téléchargés à part par l'appli (M3.prefetch). Un de ces fichiers change : changer C3D.
const C3D = 'raptor-3d-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => fetch(new Request(f, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(f); return c.put(f, r); })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== C3D).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).searchParams.has('verif')) return; // recherche de mise à jour : toujours internet, jamais le cache
  if (/\/mv3d\//.test(new URL(req.url).pathname)) { e.respondWith(caches.open(C3D).then(async c => await c.match(req, { ignoreSearch: true }) || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))); return; }
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => cached || cache.match('index.html'));
    return cached || network;
  }));
});

// v1.70 : l'appli demande quelle version est vraiment en service avant de se recharger
self.addEventListener('message', e => { if (e.data && e.data.type === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); });

// v1.16 (bêta) : toucher la notification de fin de repos rouvre l'appli
// v1.59 : toucher un rappel du serveur ouvre l'appli au bon endroit (data.url, ex. ./?add=lunch)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Raptor Gym', {
    body: d.body || '', tag: 'rg-' + (d.kind || 'push'), renotify: true,
    icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data && e.notification.data.url;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(x => 'focus' in x);
    if (c) { if (url) c.postMessage({ type: 'push-open', url }); return c.focus(); }
    return self.clients.openWindow(url ? new URL(url, self.registration.scope).href : './');
  }));
});
// 1.49
// relance du déploiement 1.98
