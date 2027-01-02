# Test de la 1.60 : python3 dev/t160.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Notifications 1.60 : une heure par jour de séance ; libellé « Heure du rappel » (et plus « Début de la séance ») sous les repas.
import json, os, subprocess, time
from datetime import datetime
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8800'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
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
                if req.method == 'GET': route.fulfill(status=200, headers=hd, body=json.dumps({'ok': True, 'vapid': VAPID}))
                else: route.fulfill(status=200, headers=hd, body='{"ok":true}')
            ctx.route(W + '/**', handler)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(FAKE)
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.clock.install(time=datetime(2026, 12, 21, 12, 40))
            pg.goto('http://localhost:8800/'); pg.wait_for_timeout(1500)
            def tap(sel, w=500): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
            top = lambda: pg.locator('.sheet-wrap.open').last
            def adv(ms): pg.clock.run_for(ms); pg.wait_for_timeout(300)
            def last(): return [c for c in calls if c[1] == '/subscribe'][-1][2]['reminders']
            tap('[data-tab="settings"]', 600); tap('[data-a="setOpen"][data-k="session"]', 600); tap('#main [data-a="pushOpen"]', 700)
            top().locator('[data-c="pushMaster"]').evaluate("e => { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }"); pg.wait_for_timeout(1200)
            txt = top().inner_text()
            ok(top().locator('[data-c="pushDayTime"]').count() == 3, f'{lang} : une ligne d’heure par jour de séance (3)')
            ok(top().locator('[data-c="pushTime"][data-k="session"]').count() == 0, f'{lang} : plus d’heure unique pour la séance')
            labs = pg.evaluate("[...document.querySelectorAll('.sheet-wrap.open [data-c=\"pushTime\"]:not([data-k=backup]):not([data-k=weigh])')].map(i => i.closest('label').querySelector('span').textContent)")
            ok(len(labs) == 3 and all(l == {'fr': 'Heure du rappel', 'en': 'Reminder time', 'it': 'Ora del promemoria'}[lang] for l in labs), f'{lang} : libellé des repas {labs}')
            ok('Début de la séance' not in txt and 'Workout start' not in txt and 'Inizio allenamento' not in txt, f'{lang} : plus de « début de la séance » dans l’écran')
            rem = last(); ss = [r for r in rem if r['kind'] == 'session']
            ok(len(ss) == 1 and ss[0]['time'] == '18:00' and ss[0]['days'] == '1,3,5', f'{lang} : au départ une seule heure pour lun/mer/ven')
            # lundi à 07:00 : deux rappels de séance distincts
            t = top().locator('[data-c="pushDayTime"][data-i="0"]'); t.fill('07:00'); t.dispatch_event('change'); pg.wait_for_timeout(200); adv(2000)
            ss = sorted([(r['time'], r['days']) for r in last() if r['kind'] == 'session'])
            ok(ss == [('07:00', '1'), ('18:00', '3,5')], f'{lang} : lundi 07:00, mercredi/vendredi 18:00 {ss}')
            # vendredi à 07:00 aussi : lundi et vendredi regroupés
            t = top().locator('[data-c="pushDayTime"][data-i="4"]'); t.fill('07:00'); t.dispatch_event('change'); pg.wait_for_timeout(200); adv(2000)
            ss = sorted([(r['time'], r['days']) for r in last() if r['kind'] == 'session'])
            ok(ss == [('07:00', '1,5'), ('18:00', '3')], f'{lang} : regroupement des jours à la même heure {ss}')
            # on ajoute le samedi : prend la dernière heure choisie ; on retire le lundi : sa ligne disparaît
            top().locator('[data-a="pushDay"][data-i="5"]').dispatch_event('click'); pg.wait_for_timeout(300)
            ok(top().locator('[data-c="pushDayTime"][data-i="5"]').input_value() == '07:00', f'{lang} : nouveau jour = dernière heure choisie')
            top().locator('[data-a="pushDay"][data-i="0"]').dispatch_event('click'); pg.wait_for_timeout(300); adv(2000)
            ss = sorted([(r['time'], r['days']) for r in last() if r['kind'] == 'session'])
            ok(top().locator('[data-c="pushDayTime"][data-i="0"]').count() == 0 and ss == [('07:00', '5,6'), ('18:00', '3')], f'{lang} : lundi retiré {ss}')
            # les repas ne sont pas touchés
            ok(sorted(r['kind'] for r in last() if r['kind'] != 'session') == ['breakfast', 'dinner', 'lunch'], f'{lang} : repas inchangés')
            ok(not errs, f'{lang} : aucune erreur JS {errs}')
            ctx.close()
        # ancien réglage (une seule heure, pas de « times ») : toujours lu
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, is_mobile=True, has_touch=True, service_workers='block')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        st = state('fr'); st['settings']['push'] = {'on': False, 'session': {'on': True, 'time': '19:15', 'days': [1, 3]}}
        pg.add_init_script("if (!sessionStorage.x) { localStorage.setItem('raptorgym.v1', " + json.dumps(json.dumps(st)) + "); sessionStorage.x = 1; }")
        pg.goto('http://localhost:8800/'); pg.wait_for_timeout(1500)
        ok(not errs, f'ancien réglage : aucune erreur JS {errs}')
        b.close()
finally:
    srv.terminate()
print('\nTOUT PASSE' if not bad else f'\n{len(bad)} ÉCHEC(S)'); raise SystemExit(1 if bad else 0)
