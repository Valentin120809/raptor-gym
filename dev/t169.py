# 1.68 : glisser depuis le bord gauche = page précédente
import json, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8869'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
st = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': 'fr'}, 'programs': [], 'workouts': [], 'nutri': {'log': {}}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={'width': 393, 'height': 852}, has_touch=True, is_mobile=True).new_page(); errs = []
        pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8869/'); pg.wait_for_timeout(1500)
        cdp = pg.context.new_cdp_session(pg)
        def swipe(x0=8, y0=450, x1=300, y1=455):
            def ev(t, x, y): cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y}]})
            ev('touchStart', x0, y0)
            for i in range(1, 11): ev('touchMove', x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10); pg.wait_for_timeout(16)
            ev('touchEnd', 0, 0); pg.wait_for_timeout(800)
        sheets = lambda: pg.locator('.sheet-wrap.open').count()
        pg.locator('.tabbar [data-tab="settings"]').click(); pg.wait_for_timeout(500)
        pg.locator('[data-a="setOpen"][data-k="about"]').dispatch_event('click'); pg.wait_for_timeout(500)
        swipe(x0=150); ok(pg.locator('.set-h1').count() == 1, 'un glissé au milieu de l’écran ne fait rien')
        swipe(x1=50); ok(pg.locator('.set-h1').count() == 1, 'un petit glissé ne fait rien')
        swipe(); ok(pg.locator('.set-h1').count() == 0 and pg.locator('.set-hub').count() == 1, 'Réglages : retour au menu')
        ok(pg.evaluate("document.getElementById('main').style.transform") == '', 'page remise en place')
        pg.locator('.tabbar [data-tab="workout"]').click(); pg.wait_for_timeout(500)
        pg.locator('[data-a="openLib"]').first.dispatch_event('click') if pg.locator('[data-a="openLib"]').count() else pg.locator('[data-a="progCreate"]').first.dispatch_event('click')
        pg.wait_for_timeout(700); ok(sheets() == 1, 'feuille ouverte'); swipe(); ok(sheets() == 0, 'feuille fermée par le geste')
        pg.locator('.tabbar [data-tab="progress"]').click(); pg.wait_for_timeout(500)
        ok(not errs, f'aucune erreur JS {errs}')
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
