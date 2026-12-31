# 1.70 : bandeau « Nouvelle version » : vraie mise à jour d'une copie du site, de 1.70 à 9.9 (service worker réel)
import json, os, re, shutil, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
rd = lambda f: open(f, encoding='utf-8').read()
V = re.search(r"const VERSION = '([\d.]+)'", rd(root + '/js/app.js'))[1]
ok(V == re.search(r"const VERSION = '([\d.]+)'", rd(root + '/sw.js'))[1], f'même version dans app.js et sw.js ({V})')
site = tempfile.mkdtemp() + '/s'
shutil.copytree(root, site, ignore=shutil.ignore_patterns('.git', 'dev', 'docs', 'worker', 'node_modules'))
def publish(v, cache):
    for f in ('/js/app.js', '/sw.js'):
        s = re.sub(r"const VERSION = '[\d.]+'", f"const VERSION = '{v}'", rd(site + f)); s = re.sub(r"const CACHE = '[\w-]+'", f"const CACHE = '{cache}'", s)
        open(site + f, 'w', encoding='utf-8').write(s)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8871'], cwd=site, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
st = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': 'fr'}, 'programs': [], 'workouts': [], 'nutri': {'log': {}}, 'temoin': 42}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 393, 'height': 852}, has_touch=True, is_mobile=True); pg = cx.new_page(); errs = []
        pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
        U = 'http://localhost:8871/'
        pg.goto(U); pg.evaluate('navigator.serviceWorker.ready.then(() => 1)'); pg.wait_for_timeout(2500)
        ok(pg.locator('#upd').count() == 0, 'à jour : pas de bandeau')
        about = lambda: (pg.locator('.tabbar [data-tab="settings"]').click(), pg.wait_for_timeout(400), pg.locator('[data-a="setOpen"][data-k="about"]').dispatch_event('click'), pg.wait_for_timeout(400))
        about(); pg.locator('[data-a="updSearch"]').click(); pg.wait_for_timeout(500)
        ok('à jour' in pg.locator('#toast').inner_text(), 'recherche à la main : « à jour »')
        publish('9.9', 'raptor-gym-v999')
        pg.locator('[data-a="updSearch"]').click(); pg.locator('#upd').wait_for()
        ok('9.9' in pg.locator('#upd').inner_text() and V in pg.locator('#upd').inner_text(), 'bandeau avec les 2 numéros')
        ok(pg.locator('#main [data-a="updGo"]').count() == 1, 'bouton aussi dans À propos')
        if len(sys.argv) > 1: pg.wait_for_timeout(2500); pg.screenshot(path=sys.argv[1] + '/a.png'); pg.locator('.tabbar [data-tab="workout"]').click(); pg.wait_for_timeout(600); pg.screenshot(path=sys.argv[1] + '/b.png')
        pg.locator('.upd-x').click(); ok(pg.locator('#upd').count() == 0, 'croix : bandeau fermé')
        about()
        pg.evaluate("() => { const o = ServiceWorkerRegistration.prototype.unregister; ServiceWorkerRegistration.prototype.unregister = function () { localStorage.desinscrit = 1; return o.call(this); }; }")
        with pg.expect_navigation(timeout=60000): pg.locator('#main [data-a="updGo"]').click()
        pg.wait_for_timeout(2500); about()
        ok('9.9' in pg.locator('#main').inner_text(), 'nouvelle version affichée après un seul toucher')
        ok(pg.locator('#upd').count() == 0, 'plus de bandeau')
        ok(pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1')).temoin") == 42, 'données gardées')
        ok(pg.evaluate('localStorage.desinscrit') is None, 'service worker gardé (notifications)')
        ok(pg.evaluate('caches.keys()') == ['raptor-gym-v999'], 'ancien cache supprimé')
        # pendant une séance : rien ne s'affiche ; après : le bandeau arrive
        publish('9.10', 'raptor-gym-v1000')
        pg.locator('.tabbar [data-tab="workout"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="startEmpty"]').first.dispatch_event('click'); pg.wait_for_timeout(500)
        pg.reload(); pg.wait_for_timeout(3000)
        ok(pg.evaluate("!!JSON.parse(localStorage.getItem('raptorgym.v1')).active"), 'séance en cours')
        ok(pg.locator('#upd').count() == 0, 'séance en cours : pas de bandeau')
        # version en ligne incomplète (un fichier manque) : l'appli garde l'ancienne et le dit, sans recharger
        s = rd(site + '/sw.js'); open(site + '/sw.js', 'w', encoding='utf-8').write(s.replace("'js/app.js',", "'js/app.js', 'js/absent.js',").replace('v1000', 'v1001').replace('9.10', '9.11'))
        pg.evaluate("() => { const k = 'raptorgym.v1', s = JSON.parse(localStorage.getItem(k)); s.active = null; localStorage.setItem(k, JSON.stringify(s)); }")
        pg.reload(); pg.locator('#upd .upd-go').wait_for(timeout=15000); pg.evaluate('() => { window.memePage = 1; }')
        pg.locator('#upd .upd-go').click(); pg.wait_for_timeout(500)
        ok(pg.locator('#upd .upd-go').is_disabled(), 'bouton grisé pendant le téléchargement')
        pg.locator('#upd .upd-x').wait_for(timeout=60000)
        ok(pg.evaluate('window.memePage') == 1 and 'réessaie' in pg.locator('#toast').inner_text(), 'mise à jour impossible : message, appli intacte')
        ok(not errs, f'aucune erreur JS {errs}')
finally:
    srv.terminate(); shutil.rmtree(os.path.dirname(site), ignore_errors=True)
sys.exit(1 if bad else 0)
