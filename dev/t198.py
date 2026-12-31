# Test de la 1.98 : part de chaque muscle sur la fiche et comparateur de deux exercices.
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8826'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
state = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'custom': [], 'body': [], 'workouts': [], 'programs': [],
         'settings': {'lang': 'fr', 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off'}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8826/'); pg.wait_for_timeout(1500)
        def tap(sel, w=700): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
        top = lambda: pg.locator('.sheet-wrap.open').last
        tap('[data-tab="workout"]'); tap('#main [data-a="openLib"]', 900)
        ok(top().locator('[data-a="xcOpen"]').count() == 1, 'bouton « Comparer » dans la bibliothèque')
        tap('.sheet-wrap.open [data-a="xcOpen"]', 900)
        top().locator('[data-in="xcSearch"]').fill('développé couché'); pg.wait_for_timeout(400)
        tap('.sheet-wrap.open [data-a="xcPick"][data-id="bench_press"]')
        ok(top().locator('.sec').first.inner_text().lower().startswith('même muscle cible'), 'le 2e choix propose d’abord le même muscle')
        tap('.sheet-wrap.open [data-a="xcPick"][data-id="dips"]', 900)
        rows = top().locator('.cmp-mus')
        ok(rows.count() == 3, f'3 muscles comparés ({rows.count()})')
        pct = lambda side: [int(x.replace('%', '').strip()) for x in top().locator(f'.cmp-line.{side} b').all_inner_texts()]
        ok(sum(pct('a')) == 100 and sum(pct('b')) == 100, f'les parts font 100 % ({pct("a")} / {pct("b")})')
        pg.screenshot(path='/tmp/t198a.png')
        top().locator('.sheet-body').evaluate('e => e.scrollTop = 520'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/t198b.png')
        tap('.sheet-wrap.open [data-a="xcChange"][data-k="b"]')
        ok(top().locator('[data-a="xcBack"]').count() == 1, '« Changer » : retour possible')
        tap('.sheet-wrap.open [data-a="xcBack"]')
        tap('.sheet-wrap.open .cmp-name[data-id="dips"]', 900); tap_mus = '.sheet-wrap.open:last-of-type [data-a="exTab"][data-k="mus"]'
        top().locator('[data-a="exTab"][data-k="mus"]').dispatch_event('click'); pg.wait_for_timeout(700)
        sh = [int(x.replace('%', '').strip()) for x in top().locator('.sh-row b').all_inner_texts()]
        ok(len(sh) == 3 and sum(sh) == 100, f'fiche : part de chaque muscle ({sh})')
        top().locator('.sh-list').scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/t198c.png')
        top().locator('.sh-row').nth(1).dispatch_event('click'); pg.wait_for_timeout(600)
        ok(top().locator('.sh-row.on').count() == 1, 'toucher une ligne choisit le muscle')
        top().locator('[data-a="xcOpen"]').dispatch_event('click'); pg.wait_for_timeout(900)
        ok('Dips' in top().locator('.foot').first.inner_text(), 'depuis la fiche : le 1er exercice est déjà choisi')
        pg.evaluate("document.documentElement.classList.add('dark')")
        ok(not errs, f'aucune erreur JS ({errs[:2]})')
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'))
