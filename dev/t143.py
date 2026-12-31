# Test de la 1.43 : python3 dev/t143.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Historique des discussions du coach (ancienne discussion reprise, nouvelle, recherche, renommer, supprimer) et ajout en haut des listes.
import json, os, subprocess, time, sys
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8783'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
NOW = int(time.mktime((2026, 12, 12, 12, 0, 0, 0, 0, -1)) * 1000)
def state(lang):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'lastBackup': NOW, 'recapSeen': NOW, 'workouts': [], 'custom': [], 'body': [],
            'programs': [{'id': 'p1', 'name': 'Programme', 'days': [{'id': 'd1', 'name': 'Haut', 'items': [{'exId': 'bench', 'sets': 3, 'min': 6, 'max': 10}]}]}],
            'ai': {'prov': 'openrouter', 'key': 'test', 'model': 'openrouter/free'}, 'aiChat': [{'role': 'user', 'content': 'Ancienne question sur le squat'}, {'role': 'assistant', 'content': 'Ancienne réponse'}],
            'nutri': {'targets': {'kcal': 2600, 'p': 150, 'c': 300, 'f': 80, 'fib': 35}, 'mySupps': ['creatine'],
                      'log': {'2026-12-12': [{'name': 'Riz blanc cuit', 'ref': 'Riz blanc cuit', 'g': 200, 'kcal': 260, 'p': 5, 'c': 57, 'f': 1, 'fib': 1}]}},
            'settings': {'lang': lang, 'form': False, 'mch': False, 'gear': ['gym'], 'gearAsked': True}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
def fake(route):
    q = json.loads(route.request.post_data)['messages'][-1]['content']
    route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'choices': [{'message': {'content': 'Réponse à : ' + q}}]}))
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
            ctx.route('https://openrouter.ai/**', fake)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(m.text))
            pg.clock.set_fixed_time(NOW / 1000)
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8783/'); pg.wait_for_timeout(1500)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            top = lambda: pg.locator('.sheet-wrap.open').last
            y = lambda sel: pg.locator(sel).first.bounding_box()['y']
            # Accueil : séances du programme avant les outils, séance vide dessous
            ok(y('#main [data-a="startDay"]') < y('#main [data-a="startEmpty"]') < y('#main .tiles'), f'{lang} : accueil = séances, puis séance vide, puis outils')
            if lang == 'fr': pg.screenshot(path='/tmp/t143_home.png')
            # Coach : ancienne discussion reprise
            pg.locator('#main [data-a="coachOpen"]').click(); pg.wait_for_timeout(600)
            ok('Ancienne question' in top().inner_text() and len(st()['aiChats']) == 1 and 'aiChat' not in st(), f'{lang} : ancienne discussion gardée')
            top().locator('[data-a="coachNew"]').click(); pg.wait_for_timeout(300)
            ok(top().locator('.bub').count() == 0, f'{lang} : nouvelle discussion vide')
            top().locator('#coachTxt').fill('Question sur les tractions'); top().locator('[data-a="coachSend"]').click(); pg.wait_for_timeout(900)
            s = st(); ok(len(s['aiChats']) == 2 and len(s['aiChats'][0]['msgs']) == 2 and 'Réponse à' in s['aiChats'][0]['msgs'][1]['content'], f'{lang} : 2e discussion enregistrée avec la réponse')
            top().locator('[data-a="coachHist"]').click(); pg.wait_for_timeout(600)
            ok(top().locator('[data-a="coachPick"]').count() == 2, f'{lang} : 2 discussions dans l’historique')
            if lang == 'fr': pg.screenshot(path='/tmp/t143_hist.png')
            top().locator('[data-a="coachPick"]', has_text='squat').click(); pg.wait_for_timeout(700)
            ok('Ancienne réponse' in top().inner_text(), f'{lang} : ancienne discussion rouverte')
            top().locator('[data-a="coachHist"]').click(); pg.wait_for_timeout(600)
            top().locator('[data-a="coachMore"]').first.click(); pg.wait_for_timeout(400)
            pg.locator('.menu-wrap button').nth(0).click(); pg.wait_for_timeout(400)
            pg.locator('.alert-in').fill('Mes tractions'); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(400)
            ok('Mes tractions' in top().inner_text(), f'{lang} : renommée')
            top().locator('[data-a="coachMore"]').first.click(); pg.wait_for_timeout(400)
            pg.locator('.menu-wrap button').nth(1).click(); pg.wait_for_timeout(500)
            ok(top().locator('[data-a="coachPick"]').count() == 1 and len(st()['aiChats']) == 1, f'{lang} : supprimée')
            top().locator('[data-a="coachWipe"]').click(); pg.wait_for_timeout(400)
            pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(500)
            ok(st()['aiChats'] == [], f'{lang} : tout effacé')
            top().locator('[data-a="closeSheet"]').last.click(); pg.wait_for_timeout(500)
            ok(top().locator('.bub').count() == 0, f'{lang} : coach revenu à une discussion vide')
            top().locator('[data-a="closeSheet"]').last.click(); pg.wait_for_timeout(500)
            # Nutrition : ajouter au-dessus des aliments saisis, eau sous le journal
            pg.locator('[data-tab="nutrition"]').first.click(); pg.wait_for_timeout(600)
            ok(y('#main [data-a="addFood"]') < y('#main [data-a="foodMenu"]') < y('#main .sd-row') < y('#main .wt'), f'{lang} : ajouter, puis aliments, compléments, eau')
            if lang == 'fr':
                pg.locator('#main [data-a="addFood"]').first.evaluate('e => e.scrollIntoView()'); pg.evaluate('window.scrollBy(0, -200)'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/t143_nutri.png')
            pg.locator('#main [data-a="shopOpen"]').click(); pg.wait_for_timeout(600)
            top().locator('[data-a="shopNew"]').click(); pg.wait_for_timeout(300); pg.locator('.alert-in').fill('Sel'); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(500)
            ok(top().locator('[data-a="shopNew"]').bounding_box()['y'] < top().locator('[data-a="shopTog"]').bounding_box()['y'], f'{lang} : courses, ajouter en haut')
            ok(not errs, f'{lang} : aucune erreur {errs[:3]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('TOUT EST BON' if not bad else f'{len(bad)} échec(s)'); sys.exit(1 if bad else 0)
