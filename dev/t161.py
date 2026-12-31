# Test de la 1.61 : python3 dev/t161.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Rappel de sauvegarde par notification.
import json, os, subprocess, time
from datetime import datetime
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8801'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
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
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, is_mobile=True, has_touch=True, service_workers='block', timezone_id='Europe/Paris')
            calls = []
            def handler(route, req):
                body = req.post_data
                calls.append((req.url.replace(W, ''), json.loads(body) if body else None))
                hd = {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'}
                route.fulfill(status=200, headers=hd, body=json.dumps({'ok': True, 'vapid': VAPID}))
            ctx.route(W + '/**', handler)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(FAKE)
            st = state(lang); st['lastBackup'] = int(datetime(2026, 12, 20, 12).timestamp() * 1000)
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8801/'); pg.wait_for_timeout(1500)
            def tap(sel, w=600): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
            top = lambda: pg.locator('.sheet-wrap.open').last
            def bk(): return [r for r in [c for c in calls if c[0] == '/subscribe'][-1][1]['reminders'] if r['kind'] == 'backup']
            tap('[data-tab="settings"]'); tap('[data-a="setOpen"][data-k="session"]'); tap('#main [data-a="pushOpen"]')
            top().locator('[data-c="pushMaster"]').evaluate("e => { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }"); pg.wait_for_timeout(1200)
            r = bk()
            ok(len(r) == 1 and r[0]['days'] == '7' and r[0]['time'] == '18:00' and r[0]['from'] == '2027-01-03', f'{lang} : dimanche 18:00, à partir du 3 janvier {r}')
            top().locator('[data-c="pushBackupDay"]').select_option('2'); pg.wait_for_timeout(2200)
            ok(bk()[0]['days'] == '3', f'{lang} : jour changé')
            top().locator('[data-c="pushOn"][data-k="backup"]').evaluate("e => { e.checked = false; e.dispatchEvent(new Event('change', { bubbles: true })); }"); pg.wait_for_timeout(2200)
            ok(bk() == [] and top().locator('[data-c="pushBackupDay"]').count() == 0, f'{lang} : interrupteur coupé')
            pg.goto('http://localhost:8801/?add=backup'); pg.wait_for_timeout(2500)
            ok(pg.locator('#main [data-a="exportData"]').count() > 0, f'{lang} : la notification ouvre Réglages → Données')
            ok(not errs, f'{lang} : aucune erreur JS {errs}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\nTOUT PASSE' if not bad else f'\n{len(bad)} ÉCHEC(S)'); raise SystemExit(1 if bad else 0)
