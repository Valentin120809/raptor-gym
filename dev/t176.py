# 1.76 : récupération estimée d'après les séries (coefficient × effort) ; développé couché ≠ isolation
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8876'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; H = 36e5
done = lambda x, n=3, rpe='': {'exId': x, 'notes': '', 'sets': [{'w': 40, 'r': 10, 'rpe': rpe, 'type': 'n', 'done': True}] * n}
it = lambda x: {'exId': x, 'sets': 4, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False}
def state(ex, ago=0, lang='fr'):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True}, 'nutri': {'log': {}},
            'workouts': [{'id': '1', 'start': now - (ago + 1) * H, 'end': now - ago * H, 'name': 's', 'notes': '', 'exercises': ex}],
            'programs': [{'id': 'p', 'name': 'P', 'days': [{'id': 'a', 'name': 'Pecs', 'items': [it('bench_press')]}, {'id': 'b', 'name': 'Mollets', 'items': [it('standing_calf')]}]}]}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st):
            pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000 + 60)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8876/'); pg.clock.run_for(7000); return pg
        def rec(st):
            pg = page(st); pg.locator('.tabbar [data-tab="progress"]').click(); pg.clock.run_for(500); pg.locator('[data-a="wkView"][data-k="rec"]').click(); pg.clock.run_for(500)
            rows = pg.eval_on_selector_all('.rec-row', 'l => l.map(x => x.innerText.split("\\n").map(s => s.trim()).filter(Boolean))')
            return pg, {r[0]: int(r[1].replace('%', '').strip()) for r in rows}
        pg, a = rec(state([done('bench_press')])); print(a)
        ok(a['Pectoraux'] == 40 and a['Triceps'] == 70, '3 séries de couché : pecs 40 %, triceps 70 %')
        if len(sys.argv) > 1: pg.screenshot(path=f'{sys.argv[1]}/rec.png', full_page=True)
        _, c = rec(state([done('bench_press', 6)])); ok(c['Pectoraux'] == 0 and c['Triceps'] == 40, '6 séries : pecs 0 %, triceps 40 %')
        _, d = rec(state([done('bench_press', 3, 7)])); ok(d['Pectoraux'] > a['Pectoraux'], 'loin de l’échec : moins de fatigue')
        _, e = rec(state([done('bench_press')], 50)); ok('Pectoraux' in e and e['Pectoraux'] >= 80, '50 h après : pecs prêts')
        pg = page(state([done('bench_press')])); tx = pg.locator('#main').inner_text(); ok('attends' in tx and '(Pectoraux)' in tx and 'muscles prêts' in tx, 'accueil : attente ou prêt')
        if len(sys.argv) > 1: pg.screenshot(path=f'{sys.argv[1]}/home.png')
        for lang in ('en', 'it'):
            pg, _ = rec(state([done('bench_press')], 0, lang)); ok('undefined' not in pg.locator('#main').inner_text(), lang)
        ok(not errs, f'0 erreur JS {errs[:2]}'); b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
