# 1.67 : carnet chiffré, ouvert par un code. Code de test : CARNET_CODE=XXXX python3 dev/t168.py (jamais écrit ici, dépôt public)
import json, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); code = os.environ.get('CARNET_CODE', '')
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8868'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
st = {'v': 1, 'welcomeSeen': True, 'setupHide': True, 'settings': {'lang': 'fr'}, 'programs': [], 'workouts': [], 'nutri': {'log': {}}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
def saisir(pg, c):
    pg.locator('[data-a="carnetCode"]').click(); pg.locator('.alert-in').fill(c); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(3500)
raw = open(os.path.join(root, 'carnet/carnet.bin'), 'rb').read()
ok(b'fiche' not in raw and b'<html' not in raw, 'fichier illisible sans la clé')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 393, 'height': 852}); pg = cx.new_page(); errs = []
        pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
        pg.goto('http://localhost:8868/'); pg.wait_for_timeout(1500)
        ok(pg.locator('[data-a="carnetOpen"]').count() == 0, 'accueil : rien sans code')
        tab = lambda k: (pg.locator(f'#tabbar [data-tab="{k}"]').click(), pg.wait_for_timeout(400))
        tab('settings'); pg.locator('[data-a="setOpen"][data-k="about"]').click(); pg.wait_for_timeout(300)
        saisir(pg, 'AAAA-BBBB-CCCC-DDDD'); ok(pg.locator('[data-a="carnetOpen"]').count() == 0, 'mauvais code refusé')
        if code:
            saisir(pg, code.lower().replace('-', ' ')); ok(pg.locator('[data-a="carnetOpen"]').count() == 1, 'bon code accepté (minuscules, espaces)')
            pg.screenshot(path='/tmp/t168a.png')
            pg.locator('[data-a="carnetOpen"]').click(); pg.wait_for_timeout(1500); fr = pg.frame_locator('.carnet-wrap iframe')
            ok(fr.locator('#accueil h1').is_visible(), 'le carnet s’ouvre'); fr.locator('#q').fill('maigrir'); pg.wait_for_timeout(400)
            ok(fr.locator('#res li').count() > 2, 'la recherche marche'); fr.locator('#res li a').first.click(); pg.wait_for_timeout(300)
            ok(fr.locator('.fiche:not([hidden]) h1').is_visible(), 'une fiche s’ouvre'); pg.screenshot(path='/tmp/t168b.png')
            pg.locator('.carnet-bar button').click(); ok(pg.locator('.carnet-wrap').count() == 0, 'fermeture')
            tab('workout'); ok(pg.locator('[data-a="carnetOpen"]').count() == 1, 'accueil : entrée du carnet'); pg.locator('[data-a="carnetOpen"]').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/t168c.png')
            pg.locator('[data-a="openLib"]').click(); pg.wait_for_timeout(500); pg.locator('[data-a="exDetail"][data-id="bench_press"]').first.click(); pg.wait_for_timeout(700)
            pg.locator('[data-a="exTab"][data-k="mus"]').click(); pg.wait_for_timeout(500)
            l = pg.locator('.sheet [data-a="carnetOpen"]'); ok('Pectoraux' in l.inner_text(), 'lien : nom du muscle'); l.scroll_into_view_if_needed(); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/t168d.png'); l.click(); pg.wait_for_timeout(1200)
            ok(fr.locator('#fiche-a1 h1').is_visible(), 'développé couché → fiche A1'); ok(fr.locator('html').get_attribute('data-theme') == ('dark' if pg.evaluate("document.documentElement.classList.contains('dark')") else 'light'), 'thème identique à l’appli'); pg.screenshot(path='/tmp/t168e.png'); pg.locator('.carnet-bar button').click()
            ok('raptorgym.carnet' not in pg.evaluate("localStorage.getItem('raptorgym.v1')") and pg.evaluate("!localStorage.getItem('raptorgym.v1').includes(localStorage.getItem('raptorgym.carnet'))"), 'clé absente des données exportées')
            pg.wait_for_timeout(5500); pg.reload(); pg.wait_for_timeout(1500); cx.set_offline(True); srv.terminate(); srv.wait()
            pg.locator('#main [data-a="carnetOpen"]').click(); pg.wait_for_timeout(1500); ok(pg.locator('.carnet-wrap').count() == 1, 'marche hors connexion'); pg.locator('.carnet-bar button').click()
            tab('settings'); pg.locator('[data-a="setOpen"][data-k="about"]').click(); pg.locator('[data-a="carnetLock"]').click(); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(400)
            ok(pg.locator('[data-a="carnetCode"]').count() == 1 and pg.evaluate("localStorage.getItem('raptorgym.carnet')") is None, 'verrouillage')
        if srv.poll() is not None:
            srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8868'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
        # 1.81 : un téléphone resté ouvert avec l'ancienne clé se verrouille et redemande le code
        cx2 = b.new_context(viewport={'width': 393, 'height': 852}); q = cx2.new_page(); q.set_default_timeout(8000); q.on('pageerror', lambda e: errs.append(str(e)))
        q.add_init_script(f"if (!sessionStorage.getItem('x')) {{ sessionStorage.setItem('x','1'); localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))}); localStorage.setItem('raptorgym.carnet', btoa('x'.repeat(32))); }}")
        q.goto('http://localhost:8868/'); q.wait_for_timeout(1500); q.locator('#main [data-a="carnetOpen"]').click(); q.wait_for_timeout(2000)
        ok(q.locator('.carnet-wrap').count() == 0 and q.evaluate("localStorage.getItem('raptorgym.carnet')") is None, 'ancienne clé : verrouillé')
        ok('code a changé' in q.inner_text('body') and q.locator('#main [data-a="carnetOpen"]').count() == 0, 'ancienne clé : message, entrée retirée')
        ok(not errs, f'aucune erreur JS {errs}')
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
