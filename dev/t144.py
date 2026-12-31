# Test de la 1.44 : python3 dev/t144.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Compléments : forme, nombre par jour, quantité par comprimé, vitamine D en UI, alerte de seuil.
import json, os, subprocess, time, sys
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8784'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
def state(lang):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'custom': [], 'body': [], 'programs': [],
            'nutri': {'targets': {'kcal': 2600, 'p': 150, 'c': 300, 'f': 80, 'fib': 35}, 'mySupps': ['omega3', 'magnesium', 'vitd', 'creatine', 'multivit', 'whey'], 'log': {}},
            'settings': {'lang': lang, 'form': False, 'mch': False, 'gear': ['gym'], 'gearAsked': True}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8784/'); pg.wait_for_timeout(1500)
            pg.locator('[data-a="goTab"][data-tab="nutrition"]').click(); pg.wait_for_timeout(600)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")['nutri']
            top = lambda: pg.locator('.sheet-wrap.open').last
            def openS(i): pg.locator(f'[data-a="suOpen"][data-id="{i}"]').click(); pg.wait_for_timeout(600)
            def close(): top().locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(600)
            openS('magnesium'); top().locator('[data-a="suN"][data-k="1"]').click(); pg.wait_for_timeout(200)
            top().locator('[data-in="suAmt"]').fill('150'); pg.wait_for_timeout(200)
            ok(st()['supU']['magnesium'] == {'n': 2, 'a': 150, 'f': 'tab'}, f'{lang} : magnésium 2 × 150 enregistré')
            ok('300' in top().inner_text() and top().locator('.su-warn').count() == 1, f'{lang} : total 300 mg et alerte > 250')
            if lang == 'fr': pg.screenshot(path='/tmp/t144_mg.png')
            close()
            openS('vitd'); top().locator('[data-a="suIu"][data-k="1"]').click(); pg.wait_for_timeout(300)
            top().locator('[data-in="suAmt"]').fill('1000'); pg.wait_for_timeout(200)
            ok(st()['supU']['vitd']['a'] == 25, f'{lang} : 1000 UI = 25 µg'); close()
            openS('omega3'); top().locator('[data-a="suForm"][data-k="cap"]').click(); pg.wait_for_timeout(300)
            top().locator('[data-a="suN"][data-k="1"]').click(); pg.wait_for_timeout(300)
            top().locator('[data-in="suAmt"]').fill('1,5'); top().locator('[data-in="suAmt"]').fill('500')
            cov = {'fr': 'Besoin couvert · maximum', 'en': 'Need covered · maximum', 'it': 'Fabbisogno coperto · massimo'}[lang]
            tt = lambda: pg.locator('#suTot').inner_text()
            ok(cov in tt() and '%' not in tt(), f'{lang} : oméga-3 couvert, sans pourcentage')
            if lang == 'fr': pg.screenshot(path='/tmp/t145_o3.png')
            top().locator('[data-in="suAmt"]').fill('3000')
            ok(cov not in tt() and pg.locator('#suTot .su-warn').count() == 1, f'{lang} : au-dessus du maximum = alerte seule')
            top().locator('[data-in="suAmt"]').fill('50')
            ok('%' in tt(), f'{lang} : sous le besoin = pourcentage gardé')
            top().locator('[data-in="suAmt"]').fill('500'); close()
            openS('multivit'); ok(top().locator('[data-in="suAmt"]').count() == 0, f'{lang} : multivitamines = nombre seul'); top().locator('[data-a="suN"][data-k="-1"]').click(); close()
            ok(pg.locator('[data-a="sdDoseSet"]').count() == 1, f'{lang} : whey garde sa dose en grammes')
            txt = pg.locator('#main').inner_text()
            ok('× 150 mg = 300 mg' in txt and '× 500 mg' in txt, f'{lang} : résumé sur la ligne du jour')
            pg.reload(); pg.wait_for_timeout(1200)
            ok(st()['supU']['omega3'] == {'n': 2, 'a': 500, 'f': 'cap'}, f'{lang} : gardé après relance')
            pg.locator('[data-a="goTab"][data-tab="nutrition"]').click(); pg.wait_for_timeout(600)
            if lang == 'fr':
                pg.locator('[data-a="suOpen"]').nth(3).evaluate("e => e.scrollIntoView({block: 'center'})"); pg.screenshot(path='/tmp/t144_list.png')
            ok(not errs, f'{lang} : aucune erreur {errs[:3]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('TOUT VERT' if not bad else f'{len(bad)} échec(s)'); sys.exit(1 if bad else 0)
