# Test rapide de l'appli : python3 dev/smoke.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Onglets, libellés, carte de sauvegarde, bibliothèque + fiche exercice animée, FR/EN/IT, 0 erreur JS.
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8772'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
now = int(time.time() * 1000)
state = {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [{'id': 'w1', 'name': 'Test', 'start': now - 2 * 864e5, 'end': now - 2 * 864e5 + 3600e3, 'exercises': []}]}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang, tabs in [('fr', ['Accueil', 'Corps', 'Réglages']), ('en', ['Home', 'Body', 'Settings']), ('it', ['Home', 'Corpo', 'Impostazioni'])]:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
            st = dict(state); st['settings'] = {'lang': lang, 'mv3d': False}
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8772/'); pg.wait_for_timeout(1200)
            bar = pg.locator('.tabbar, nav').first.inner_text()
            ok(all(t in bar for t in tabs), f'{lang} : onglets {tabs} ({bar.split()})')
            if lang == 'fr':
                if pg.locator('[data-a="homeMore"]').count(): pg.locator('[data-a="homeMore"]').first.click(); pg.wait_for_timeout(400)
                ok(pg.locator('[data-a="snoozeBackup"]').count() == 1, 'carte de sauvegarde après 1 séance')
                for tab in ['progress', 'nutrition', 'avatar', 'settings', 'workout']:
                    pg.locator(f'[data-tab="{tab}"]').first.click(); pg.wait_for_timeout(500)
                pg.locator('[data-a="openLib"]').first.click(); pg.wait_for_timeout(500)
                pg.locator('input[type="search"], .search input').first.fill('tirage horizontal'); pg.wait_for_timeout(400)
                pg.locator('#exlist [data-a="exDetail"], #exlist [data-a="exPick"], #exlist .row').first.click(); pg.wait_for_timeout(600)
                svg = pg.locator('svg.mv-fig').first
                ok(svg.count() == 1, 'fiche exercice : bonhomme présent (' + (svg.get_attribute('data-k') or '?') + ')')
                a = svg.inner_html(); pg.wait_for_timeout(900); b2 = svg.inner_html()
                ok(a != b2, "l'animation bouge")
                pg.screenshot(path='/tmp/smoke_fiche.png')
            ok(not errs, f'{lang} : 0 erreur JS {errs[:3]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
