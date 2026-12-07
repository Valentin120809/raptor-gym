// Garde l'appli en cache pour qu'elle marche sans réseau.
// Stratégie : réponse immédiate depuis le cache, mise à jour en arrière-plan.
const CACHE = 'raptor-gym-v24';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/engine.js', 'js/data.js', 'js/i18n.js', 'js/anatomy.js', 'js/content-tr.js', 'js/exercises-more.js', 'js/muscles-more.js', 'js/photos.js', 'js/foods-more.js', 'js/focus.js', 'js/fastfood.js', 'js/splits.js', 'js/gear.js', 'js/supps.js', 'js/scan.js', 'js/zxing.js', 'js/zxing_reader.wasm',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => fetch(new Request(f, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(f); return c.put(f, r); })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => cached || cache.match('index.html'));
    return cached || network;
  }));
});

// v1.16 (bêta) : toucher la notification de fin de repos rouvre l'appli
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(x => 'focus' in x);
    return c ? c.focus() : self.clients.openWindow('./');
  }));
});
