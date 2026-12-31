# 1.66 : avatar au-dessus du minuteur de repos
import json, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8867'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = int(time.time() * 1000)
ws = [{'id': f'w{i}', 'name': 'J', 'start': now - i * 3600000, 'end': now - i * 3600000 + 1000, 'exercises': [{'exId': 'bench_press', 'sets': [{'w': 80, 'r': 8, 'type': 'n', 'done': True}]}]} for i in range(12)]
st = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': 'fr'}, 'programs': [], 'workouts': ws,
  'game': {'v': 2, 'sex': 'm', 'eq': {'bg': 'bg_gym'}, 'owned': ['bg_gym'], 'claimed': {}, 'wk': {'ws': 0, 'ids': []}, 'dinos': [], 'feats': {}, 'lvlSeen': 99}, 'nutri': {'log': {}}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 393, 'height': 852}); errs = []
        pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8867/'); pg.wait_for_timeout(1500)
        pg.evaluate("""(() => { const s = JSON.parse(localStorage.getItem('raptorgym.v1')); s.timer = { end: Date.now() + 90000, total: 90, ex: null }; s.game.dinos = ['raptor']; s.game.pet = 'raptor'; localStorage.setItem('raptorgym.v1', JSON.stringify(s)); })()""")
        pg.reload(); pg.wait_for_timeout(1800)
        ok(pg.locator('#timer .buddy canvas').count() > 0, 'avatar présent au-dessus du minuteur')
        pg.screenshot(path='/tmp/t167.png')
        pg.locator('[data-a="timerAdd"][data-s="15"]').click(); ok(True, 'bouton +15 toujours utilisable')
        pg.locator('[data-a="timerStop"]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('.buddy').count() == 0, 'disparaît avec le minuteur')
        ok(not errs, f'aucune erreur JS {errs}')
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
