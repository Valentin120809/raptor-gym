# 1.74 : récupération = heures depuis la séance + % mesuré (McLester 2003 : 0 / 40 / 80 %), heures mises à jour toutes seules
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8874'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; H = 36e5
done = lambda x, n=4: {'exId': x, 'notes': '', 'sets': [{'w': 40, 'r': 10, 'rpe': '', 'type': 'n', 'done': True}] * n}
wk = lambda i, ago, ex: {'id': i, 'start': now - (ago + 1) * H, 'end': now - ago * H, 'name': i, 'notes': '', 'exercises': ex}
it = lambda x: {'exId': x, 'sets': 4, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False}
def state(ws, lang='fr'):
    return {'v': 1, 'welcomeSeen': True, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True}, 'workouts': ws, 'nutri': {'log': {}},
            'programs': [{'id': 'p', 'name': 'P', 'days': [{'id': 'a', 'name': 'Bras', 'items': [it('barbell_curl')]}, {'id': 'b', 'name': 'Mollets', 'items': [it('standing_calf')]}]}]}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st):
            pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000 + 60)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8874/'); pg.clock.run_for(7000); return pg
        def rec(pg):
            pg.locator('.tabbar [data-tab="progress"]').click(); pg.clock.run_for(500); pg.locator('[data-a="wkView"][data-k="rec"]').click(); pg.clock.run_for(500)
        row = lambda pg, n: next((r for r in pg.eval_on_selector_all('.rec-row', 'l => l.map(x => x.innerText)') if r.startswith(n)), '')
        ws = [wk('1', 10, [done('barbell_curl')]), wk('2', 30, [done('standing_calf')]), wk('3', 50, [done('leg_curl')]), wk('4', 80, [done('crunch')]), wk('5', 100, [done('lateral_raise')]), wk('6', 5, [done('cable_pushdown', 1)])]
        pg = page(state(ws)); rec(pg); tx = pg.eval_on_selector_all('.rec-row', 'l => l.map(x => x.innerText)'); print(tx)
        ok('0 %' in row(pg, 'Biceps') and 'il y a 10 h' in row(pg, 'Biceps') and '40 % dans 38 h' in row(pg, 'Biceps'), '10 h : 0 %, 40 % dans 38 h')
        ok('40 % dans 18 h' in row(pg, 'Mollets'), '30 h : toujours 0 %, palier suivant'); ok('40 %' in row(pg, 'Ischio') and '80 % dans 22 h' in row(pg, 'Ischio'), '50 h : 40 %')
        ok('80 %' in row(pg, 'Abdo') and 'dans' not in row(pg, 'Abdo'), '80 h : 80 %, palier le plus haut'); ok(not row(pg, 'Épaule c') and not row(pg, 'Triceps'), 'plus de 96 h, ou 1 seule série : pas listé')
        if len(sys.argv) > 1: pg.screenshot(path=f'{sys.argv[1]}/rec.png', full_page=True)
        (pg.clock.fast_forward(3600_000), pg.clock.run_for(6000)); ok('il y a 11 h' in row(pg, 'Biceps') and '40 % dans 37 h' in row(pg, 'Biceps'), "1 h plus tard : mis à jour sans rien toucher")
        (pg.clock.fast_forward(17 * 3600_000), pg.clock.run_for(6000)); ok('40 %' in row(pg, 'Mollets').split('\n')[1] and '80 % dans 24 h' in row(pg, 'Mollets'), 'à 48 h pile : passe à 40 %')
        pg = page(state(ws)); m = lambda: pg.locator('#main').inner_text(); ok('récup. 0 % (10 h)' in m() and 'récup. 0 % (30 h)' in m(), 'accueil : % et heures par séance')
        if len(sys.argv) > 1: pg.screenshot(path=f'{sys.argv[1]}/home.png')
        (pg.clock.fast_forward(3660_000), pg.clock.run_for(6000)); ok('récup. 0 % (11 h)' in m(), 'accueil : heures mises à jour')
        pg.locator('[data-a="startEmpty"]').dispatch_event('click'); pg.clock.run_for(500)
        n = pg.locator('.sg-row').count(); t = pg.locator('.title-input'); t.fill('Test en cours'); (pg.clock.fast_forward(3660_000), pg.clock.run_for(6000)); ok(t.input_value() == 'Test en cours', 'jamais redessiné pendant une saisie')
        for lang, w in (('en', 'trained 10 h ago'), ('it', 'allenato 10 h fa')):
            pg = page(state(ws, lang)); rec(pg); tx = pg.locator('#main').inner_text(); ok(w in tx and 'McLester' in tx and 'undefined' not in tx, lang)
        ok(not errs, f'0 erreur JS {errs[:2]}'); b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
