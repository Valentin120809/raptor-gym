# 1.85, 1.87 : dégradé assorti à l'esthétique, de 1 à 100 %, sur le bonhomme des séries prévues et de la récupération
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8885'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; H = 36e5
done = lambda x, n: {'exId': x, 'notes': '', 'sets': [{'w': 40, 'r': 10, 'rpe': '', 'type': 'n', 'done': True}] * n}
it = lambda x, n: {'exId': x, 'sets': n, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False}
def state(lang): return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True, 'musList': True}, 'nutri': {'log': {}},
    'workouts': [{'id': '1', 'start': now - 2 * H, 'end': now - H, 'name': 's', 'notes': '', 'programId': 'p', 'exercises': [done('bench_press', 4), done('squat', 1), done('barbell_curl', 6)]}],
    'programs': [{'id': 'p', 'name': 'P', 'days': [{'id': 'a', 'name': 'J', 'items': [it('bench_press', 4), it('squat', 4), it('barbell_curl', 3), it('standing_calf', 4)]}]}]}
FILL = 'e => e.style.fill'
FULL = 'color-mix(in srgb, var(--sc2) 100%, var(--sc1))'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        for lang in ['fr', 'en', 'it']:
            pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))});")
            pg.goto('http://localhost:8885/'); pg.clock.run_for(7000)
            pg.locator('.tabbar [data-tab="progress"]').click(); pg.clock.run_for(500)
            fill = lambda k, root='.wk-fig': pg.locator(f'{root} .m[data-k="{k}"]').first.evaluate(FILL)
            ok(fill('pecs') == FULL, f'{lang} : 4 séries sur 4 = maximum')
            ok(fill('quads') .startswith('color-mix(in srgb, var(--sc1) 50%'), f'{lang} : 1 série sur 4 = entre minimum et milieu')
            ok(fill('biceps') == FULL, f'{lang} : 6 séries sur 3 = maximum')
            ok(fill('mollets') == '', f'{lang} : muscle pas commencé = gris')
            ok(pg.locator('.wk-hero .scale-bar').count() == 1 and '100 %' in pg.locator('.wk-hero .scale-tk').inner_text(), f'{lang} : barre 1 à 100 %')
            ok('25 %' in pg.locator('.mrow[data-k="quads"] .mrow-pct').inner_text(), f'{lang} : % dans la liste')
            pg.locator('.wk-fig .m[data-k="quads"]').first.dispatch_event('click'); pg.clock.run_for(900)
            ok('left: 25%' in (pg.locator('.scale-mark').get_attribute('style') or '').replace('left:25', 'left: 25'), f'{lang} : repère sur la barre pour le muscle choisi')
            pg.locator('[data-a="wkView"][data-k="rec"]').click(); pg.clock.run_for(500)
            cols = pg.eval_on_selector_all('.rcb .m', 'l => l.map(e => e.style.fill)')
            ok(all(re.match(r'color-mix\(', c) for c in cols) and len(set(cols)) >= 4, f'{lang} : récupération, une couleur par % ({len(set(cols))} teintes)')
            ok(fill('mollets', '.rcb') == FULL, f'{lang} : muscle reposé = maximum')
            ok('80' in pg.locator('.rcb .scale-rd').inner_text(), f'{lang} : seuil « prêt » à 80 % sur la barre')
        seen = set()
        for lk in ['classic', 'iris', 'beast', 'gymbro', 'gymgirl', 'clean', 'goth', 'neon', 'jurassic', 'mono', 'retro', 'cosmos', 'zen', 'glace', 'luxe']:
            st = state('fr'); st['settings']['look'] = lk
            pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000)
            pg.add_init_script(f"localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8885/'); pg.clock.run_for(7000); pg.locator('.tabbar [data-tab="progress"]').click(); pg.clock.run_for(900)
            c = [pg.locator(f'.wk-fig .m[data-k="{k}"]').first.evaluate('e => getComputedStyle(e).fill') for k in ['quads', 'pecs']]; seen.add(tuple(c))
            ok(c[0] != c[1] and 'none' not in c, f'{lk} : dégradé {c}')
        ok(len(seen) == 15, 'chaque esthétique a ses couleurs')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
