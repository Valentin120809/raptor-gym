# Test de la 1.59 : python3 dev/t159.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Notifications : écran Réglages, abonnement (faux Web Push), envoi des rappels au serveur (faux), « repas fait », ouverture ?add=.
import json, os, subprocess, time
from datetime import datetime
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8799'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
W = 'https://raptor-gym-push.925th8zhmz.workers.dev'
def state(lang):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'custom': [], 'body': [], 'workouts': [], 'programs': [],
            'settings': {'lang': lang, 'mch': False, 'season': 'off', 'accent': '#0A84FF'}}
# Faux navigateur : permission « default », Web Push simulé, service worker simulé
FAKE = """
window.__perm = 'default'; window.__unsub = 0;
Object.defineProperty(Notification, 'permission', { get: () => window.__perm, configurable: true });
Notification.requestPermission = async () => { window.__perm = 'granted'; return 'granted'; };
if (!('PushManager' in window)) window.PushManager = function () {};
const reg = { sub: null, pushManager: {
  getSubscription: async () => reg.sub,
  subscribe: async o => { window.__subKeyLen = new Uint8Array(o.applicationServerKey).length; reg.sub = { endpoint: 'https://web.push.apple.com/TESTENDPOINT', options: { applicationServerKey: o.applicationServerKey },
    toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'PPP', auth: 'AAA' } }; }, async unsubscribe() { window.__unsub++; reg.sub = null; return true; } }; return reg.sub; } } };
Object.defineProperty(navigator.serviceWorker, 'ready', { get: () => Promise.resolve(reg), configurable: true });
"""
VAPID = 'BG6IAnNX9iQzT0N3jXKWBMlcF0-sjc8bAcXeob3wfcfSw-w4-W3a8Fiw6Cb9MYzhpAyxmqCjgi8fPMOX8fRXyJ4'
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
TXT = {'fr': ('Notifications', 'Activer les notifications'), 'en': ('Notifications', 'Turn on notifications'), 'it': ('Notifiche', 'Attiva le notifiche')}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block', timezone_id='Europe/Paris')
            calls = []
            def handler(route, req):
                body = req.post_data
                calls.append((req.method, req.url.replace(W, ''), json.loads(body) if body else None))
                hd = {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'}
                if req.url.endswith('/test'): route.fulfill(status=200, headers=hd, body='{"ok":true,"status":201}')
                elif req.method == 'GET': route.fulfill(status=200, headers=hd, body=json.dumps({'ok': True, 'vapid': VAPID}))
                else: route.fulfill(status=200, headers=hd, body='{"ok":true}')
            ctx.route(W + '/**', handler)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(FAKE)
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.clock.install(time=datetime(2026, 12, 21, 12, 40))
            pg.goto('http://localhost:8799/'); pg.wait_for_timeout(1500)
            def tap(sel, w=500): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
            top = lambda: pg.locator('.sheet-wrap.open').last
            def adv(ms): pg.clock.run_for(ms); pg.wait_for_timeout(300)
            ls = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            tap('[data-tab="settings"]', 600); tap('[data-a="setOpen"][data-k="session"]', 600)
            row = pg.locator('#main [data-a="pushOpen"]')
            ok(row.count() == 1 and TXT[lang][0] in row.inner_text(), f'{lang} : rangée Notifications dans Réglages > Séance')
            tap('#main [data-a="pushOpen"]', 700)
            sw = top().locator('[data-c="pushMaster"]')
            ok(sw.count() == 1 and not sw.is_checked() and TXT[lang][1] in top().inner_text(), f'{lang} : interrupteur principal, éteint de base')
            # --- activation : permission demandée, abonnement, envoi au serveur
            sw.evaluate("e => { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }"); pg.wait_for_timeout(1200)
            ok(pg.evaluate('window.__perm') == 'granted' and pg.evaluate('window.__subKeyLen') == 65, f'{lang} : permission accordée, clé VAPID de 65 octets envoyée à l’abonnement')
            sub = [c for c in calls if c[1] == '/subscribe']
            ok(len(sub) == 1, f'{lang} : un envoi /subscribe ({len(sub)})')
            rem = sub[0][2]['reminders'] if sub else []
            kinds = sorted(r['kind'] for r in rem)
            ok(kinds == ['breakfast', 'dinner', 'lunch', 'session'], f'{lang} : rappels par défaut {kinds}')
            s0 = next((r for r in rem if r['kind'] == 'session'), {})
            ok(s0.get('time') == '18:00' and s0.get('days') == '1,3,5' and s0.get('url') == './', f'{lang} : séance 18:00 lun/mer/ven')
            l0 = next((r for r in rem if r['kind'] == 'lunch'), {})
            ok(l0.get('url') == './?add=lunch' and l0.get('title') and l0.get('body'), f'{lang} : déjeuner avec lien ?add=lunch et textes ({l0.get("title")})')
            ok(sub and sub[0][2]['tz'] == 'Europe/Paris' and sub[0][2]['subscription']['endpoint'].endswith('TESTENDPOINT'), f'{lang} : fuseau et abonnement envoyés')
            ok(top().locator('[data-c="pushOn"][data-k="water"]').count() == 1 and top().locator('[data-a="pushTest"]').count() == 1, f'{lang} : réglages visibles une fois activé')
            # --- eau : 5 rappels répartis de 08:00 à 21:00
            top().locator('[data-c="pushOn"][data-k="water"]').evaluate("e => { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }"); pg.wait_for_timeout(300)
            adv(2000)
            sub = [c for c in calls if c[1] == '/subscribe']; rem = sub[-1][2]['reminders']
            wt = [r['time'] for r in rem if r['kind'] == 'water']
            ok(wt == ['08:00', '11:15', '14:30', '17:45', '21:00'], f'{lang} : eau, 5 rappels répartis {wt}')
            # --- heure du déjeuner changée, collation activée
            t = top().locator('[data-c="pushTime"][data-k="lunch"]'); t.fill('13:00'); t.dispatch_event('change'); pg.wait_for_timeout(200)
            top().locator('[data-c="pushOn"][data-k="snack"]').evaluate("e => { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }"); pg.wait_for_timeout(300)
            adv(2000)
            rem = [c for c in calls if c[1] == '/subscribe'][-1][2]['reminders']
            ok(next(r for r in rem if r['kind'] == 'lunch')['time'] == '13:00' and any(r['kind'] == 'snack' for r in rem), f'{lang} : heure du déjeuner et collation pris en compte')
            # --- jours de séance : on retire le mercredi
            top().locator('[data-a="pushDay"][data-i="2"]').dispatch_event('click'); pg.wait_for_timeout(300); adv(2000)
            rem = [c for c in calls if c[1] == '/subscribe'][-1][2]['reminders']
            ok(next(r for r in rem if r['kind'] == 'session')['days'] == '1,5', f'{lang} : séance lun/ven')
            # --- test
            top().locator('[data-a="pushTest"]').dispatch_event('click'); pg.wait_for_timeout(600)
            tc = [c for c in calls if c[1] == '/test']
            ok(len(tc) == 1 and tc[0][2]['endpoint'].endswith('TESTENDPOINT') and tc[0][2]['body'], f'{lang} : notification test demandée')
            # --- repas ajouté vers 12:40 (déjeuner réglé à 13:00 : fenêtre -90 / +150 min) -> « fait »
            top().locator('.sheet-head [data-a="closeSheet"]').dispatch_event('click'); pg.wait_for_timeout(500)
            tap('[data-tab="nutrition"]', 600); tap('#main [data-a="addFood"]', 700)
            tap('.sheet-wrap.open [data-a="foodManual"]', 500)
            pg.locator('#mName').fill('Test'); pg.locator('#mKcal').fill('500')
            tap('.sheet-wrap.open .sheet-head [data-a="foodAdd"]', 800)
            dn = [c for c in calls if c[1] == '/done']
            ok(len(dn) == 1 and dn[0][2]['kind'] == 'lunch' and dn[0][2]['day'] == '2026-12-21' and dn[0][2]['endpoint'].endswith('TESTENDPOINT'), f'{lang} : repas ajouté → « déjeuner fait » envoyé ({dn})')
            ok(set(dn[0][2].keys()) == {'endpoint', 'kind', 'day'} if dn else False, f'{lang} : seul « fait » est envoyé, aucune donnée de repas')
            # --- désactivation : désabonnement et suppression côté serveur
            tap('[data-tab="settings"]', 600)
            if pg.locator('#main [data-a="pushOpen"]').count() == 0: tap('[data-a="setOpen"][data-k="session"]', 600)
            tap('#main [data-a="pushOpen"]', 700)
            top().locator('[data-c="pushMaster"]').evaluate("e => { e.checked = false; e.dispatchEvent(new Event('change', { bubbles: true })); }"); pg.wait_for_timeout(800)
            ok(any(c[1] == '/unsubscribe' for c in calls) and pg.evaluate('window.__unsub') == 1, f'{lang} : désactivation → /unsubscribe et abonnement supprimé')
            ok(ls()['settings']['push']['on'] is False and pg.evaluate("localStorage.getItem('raptorgym.pushOwner')") is None, f'{lang} : réglage éteint, propriétaire effacé')
            ok(not errs, f'{lang} : aucune erreur JS {errs}')
            ctx.close()
        # --- ouverture depuis une notification : ?add=lunch ouvre l'ajout d'aliment, ?add=water ouvre Nutrition
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, is_mobile=True, has_touch=True, service_workers='block')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("if (!sessionStorage.x) { localStorage.setItem('raptorgym.v1', " + json.dumps(json.dumps(state('fr'))) + "); sessionStorage.x = 1; }")
        pg.goto('http://localhost:8799/?add=lunch'); pg.wait_for_timeout(2200)
        ok(pg.locator('.sheet-wrap.open [data-a="foodManual"]').count() == 1, '?add=lunch : la feuille d’ajout d’aliment s’ouvre')
        ok('add=' not in pg.url, f'?add=lunch : l’adresse est nettoyée ({pg.url})')
        pg.goto('http://localhost:8799/?add=water'); pg.wait_for_timeout(2200)
        ok(pg.locator('.sheet-wrap.open').count() == 0 and pg.locator('#main [data-a="waterAdd"]').count() > 0, '?add=water : onglet Nutrition avec la jauge d’eau')
        ok(not errs, f'ouverture par lien : aucune erreur JS {errs}')
        b.close()
finally:
    srv.terminate()
print('\nTOUT PASSE' if not bad else f'\n{len(bad)} ÉCHEC(S)'); raise SystemExit(1 if bad else 0)
