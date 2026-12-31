# Test de la 1.62 : « Voir la fiche » depuis l'éditeur de programme (exos libres, créneaux, alternés).
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8802'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
def it(ex, **kw): return {'exId': ex, 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False, **kw}
items = [it('bench_press', alt=['pec_deck'], altSet={'pec_deck': {'sets': 3, 'min': 10, 'max': 15, 'inc': 2.5, 'rest': None}}),
         it('hanging_leg_raise'), {'slot': 'pec_c', **it('bench_press')}]
state = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'custom': [], 'body': [], 'workouts': [],
         'programs': [{'id': 'p1', 'name': 'Test', 'days': [{'id': 'd1', 'name': 'Haut', 'items': items}]}],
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
        pg.goto('http://localhost:8802/'); pg.wait_for_timeout(1500)
        def tap(sel, w=700): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
        tap('[data-tab="workout"]'); tap('#main [data-a="editProgram"]', 900)
        ok(pg.locator('.sheet-wrap.open .pi-card').count() == 3, 'un bouton « Voir la fiche » par exercice (créneau compris)')
        ok(pg.locator('.sheet-wrap.open .alt-name').count() == 1, 'le nom de l’exercice alterné est touchable')
        pg.screenshot(path='/tmp/t162.png')
        prog = lambda: pg.evaluate("localStorage.getItem('raptorgym.v1')")
        before = json.dumps(json.loads(prog())['programs'])
        for sel, nom in [('.sheet-wrap.open .pi-card >> nth=1', 'relevé de jambes'), ('.sheet-wrap.open .alt-name', 'pec deck')]:
            tap(sel, 1000)
            ok(pg.locator('.sheet-wrap.open').count() == 2, f'{nom} : la fiche s’ouvre par-dessus l’éditeur')
            tap('.sheet-wrap.open [data-a="exTab"][data-k="mus"]', 500) # v1.88 : fiche en onglets
            ok(pg.locator('.sheet-wrap.open').last.locator('.ex-fig').count() == 1, f'{nom} : muscles affichés')
            pg.locator('.sheet-wrap.open').last.locator('.sheet-head [data-a="closeSheet"]').dispatch_event('click'); pg.wait_for_timeout(700)
            ok(pg.locator('.sheet-wrap.open .pi-card').count() == 3, f'{nom} : « OK » ramène à l’éditeur')
        ok(json.dumps(json.loads(prog())['programs']) == before, 'le programme n’a pas changé')
        ok(not errs, f'aucune erreur JS ({errs[:2]})')
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'))
