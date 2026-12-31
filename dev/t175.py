# 1.75 : +1 rep sur une seule série ; repos après échauffement 1 min, puis 2 min max avant la 1re série de travail
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8875'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; H = 36e5
done = lambda rs: {'exId': 'bench_press', 'notes': '', 'sets': [{'w': 60, 'r': r, 'rpe': '', 'type': 'n', 'done': True} for r in rs]}
st = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': 'fr', 'rest': 'auto', 'restV2': True, 'notifAsked': True, 'restNotif': False},
      'workouts': [{'id': '1', 'start': now - 73 * H, 'end': now - 72 * H, 'name': 'x', 'notes': '', 'exercises': [done([10, 9, 8])]}], 'nutri': {'log': {}},
      'programs': [{'id': 'p', 'name': 'P', 'days': [{'id': 'a', 'name': 'Pecs', 'items': [{'exId': 'bench_press', 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False}]}]}]}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
        pg.goto('http://localhost:8875/'); pg.wait_for_timeout(1500)
        r = pg.evaluate("""async () => { const E = await import('./js/engine.js'); const f = (rs, o = {}, rpe = '') => { const x = E.suggest([{ sets: rs.map(r => ({ w: 60, r, rpe })) }], o); return [x.kind, x.reps, x.set]; };
          return [f([10, 9, 8]), f([10, 10, 10]), f([12, 11, 12]), f([9, 10, 10]), f([10, 9, 8], { count: 4 }), f([10, 10, 9, 9], { count: 3 }), f([12, 12, 12], {}, 9), f([12, 12, 12])]; }""")
        want = [['reps', [10, 9, 9], 2], ['reps', [10, 10, 11], 2], ['reps', [12, 12, 12], 1], ['reps', [10, 10, 10], 0], ['reps', [10, 9, 8, 9], 3], ['reps', [10, 10, 10], 2], ['reps', [12, 12, 12], -1]]
        for got, w in zip(r, want): ok(got == w, f'{got} attendu {w}')
        ok(r[7][0] == 'load', 'haut de la fourchette partout : +charge, comme avant')
        pg.locator('[data-a="startDay"], [data-a="startWorkout"]').first.dispatch_event('click'); pg.wait_for_timeout(800)
        tx = pg.locator('#main .sug').first.inner_text(); ok('+1 rep sur la série 3' in tx, tx)
        pg.locator('[data-a="applySug"]').first.click(); pg.wait_for_timeout(300)
        v = pg.eval_on_selector_all('#main [data-c="setR"]', 'l => l.map(x => x.value)'); ok(v == ['10', '9', '9'], f'appliqué {v}')
        pg.locator('[data-a="addWarmup"]').click(); pg.wait_for_timeout(300)
        n = pg.locator('#main .set-type.t-w').count(); ok(n >= 2, f'{n} échauffements')
        def rest(j):
            pg.locator(f'#main .check[data-j="{j}"]').click(); pg.wait_for_timeout(250)
            return pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1')).timer.total")
        got = [rest(j) for j in range(n + 1)]; print(got)
        ok(got[:n - 1] == [60] * (n - 1), 'entre échauffements : 1 min')
        ok(got[n - 1] == 120, 'avant la 1re série de travail : 2 min'); ok(got[n] > 120, 'série de travail : repos normal')
        ok(not errs, f'0 erreur JS {errs[:2]}'); b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
