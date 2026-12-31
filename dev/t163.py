# 1.63 : % de la semaine en séries, quêtes du jour, compléments dans les micronutriments, défi coché tout seul
import json, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8863'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = int(time.time() * 1000); day = time.strftime('%Y-%m-%d')
sets = [{'w': 80, 'r': 8, 'rpe': '', 'type': 'n', 'done': True}] * 3
st = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': 'fr', 'microOpen': True},
  'programs': [{'id': 'p', 'name': 'P', 'days': [{'id': 'd', 'name': 'J', 'items': [{'exId': 'bench_press', 'sets': 6, 'min': 6, 'max': 10, 'inc': 2.5}]}]}],
  'workouts': [{'id': 'w', 'name': 'J', 'programId': 'p', 'dayId': 'd', 'start': now - 1000, 'end': now, 'exercises': [{'exId': 'bench_press', 'sets': sets}]}],
  'checklist': [{'id': 'c', 'perf': {'exId': 'bench_press', 'w': 80, 'r': 8}, 'txt': 'x', 'at': 1, 'done': 0}],
  'game': {'v': 2, 'sex': 'm', 'eq': {'bg': 'bg_gym'}, 'owned': ['bg_gym'], 'claimed': {}, 'wk': {'ws': 0, 'ids': []}, 'dinos': [], 'feats': {}, 'lvlSeen': 9},
  'nutri': {'log': {}, 'mySupps': ['magnesium'], 'suppTaken': {day: ['magnesium']}, 'supU': {'magnesium': {'n': 2, 'a': 150, 'f': 'tab'}}}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 393, 'height': 852}); errs = []
        pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8863/'); pg.wait_for_timeout(1500)
        tab = lambda k: (pg.locator(f'[data-tab="{k}"]').first.click(), pg.wait_for_timeout(600))
        main = lambda: pg.locator('#main').inner_text()
        state = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        tab('progress'); ok('50 %' in main() or '50%' in main() or '50\u00a0%' in main(), 'semaine : 3 séries faites sur 6 = 50 %')
        tab('nutrition'); ok('300' in pg.locator('.mbar.micro[data-k="mg"]').inner_text(), 'jauge magnésium : 2 × 150 mg comptés')
        pg.locator('.mbar.micro[data-k="mg"]').click(); pg.wait_for_timeout(600)
        ok('venant de tes compléments' in pg.locator('.sheet-body').last.inner_text(), 'fiche : mention des compléments')
        pg.reload(); pg.wait_for_timeout(1500)
        tab('avatar'); ok('quêtes du jour' in main().lower(), 'section Quêtes du jour')
        n = pg.evaluate("document.querySelectorAll('.row.quest [data-id^=\"d_\"], .row.quest[data-id^=\"d_\"]').length"); ok(n == 3, f'3 quêtes du jour ({n})')
        pg.screenshot(path='/tmp/quest.png', full_page=True)
        c = pg.locator('.q-claim[data-id^="d_"]')
        if c.count():
            i = c.first.get_attribute('data-id'); c.first.click(); pg.wait_for_timeout(600)
            ok(i in state()['game']['dq']['ids'], 'quête du jour récupérée')
        pg.reload(); pg.wait_for_timeout(1500); tab('progress'); pg.locator('[data-a="pgSeg"][data-k="records"], .seg button:has-text("Records")').first.click(); pg.wait_for_timeout(500)
        pg.locator('[data-a="clOpen"]').click(); pg.wait_for_timeout(600)
        ok(state()['checklist'][0]['done'] > 0, 'défi coché tout seul')
        pg.locator('[data-a="clPerf"]').click(); pg.wait_for_timeout(700)
        pg.locator('#pklist [data-id="bench_press"]').first.click(); pg.wait_for_timeout(600)
        for v in ('100', '5'):
            pg.locator('.alert-wrap input').fill(v); pg.locator('.alert-wrap input').press('Enter'); pg.wait_for_timeout(600)
        s = state()
        ok(len(s['checklist']) == 2 and s['checklist'][1].get('perf') == {'exId': 'bench_press', 'w': 100, 'r': 5} and not s['checklist'][1]['done'], 'nouveau défi ajouté, pas encore atteint')
        pg.screenshot(path='/tmp/cl.png')
        ok(not errs, f'aucune erreur JS {errs[:2]}')
        b.close()
finally:
    srv.kill()
print(f'\n{len(bad)} ÉCHEC(S)' if bad else '\nTOUT OK'); sys.exit(bool(bad))
