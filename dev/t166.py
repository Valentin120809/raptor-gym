# 1.65 : titres sous le nom de l'avatar, 8 photos d'exercices en plus
import json, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8866'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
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
        pg.goto('http://localhost:8866/'); pg.wait_for_timeout(1500)
        pg.locator('[data-tab="avatar"]').first.click(); pg.wait_for_timeout(800)
        ok('Choisir un titre' in pg.locator('.av-title').inner_text(), 'bouton sous le nom')
        pg.locator('.av-title').click(); pg.wait_for_timeout(700)
        ok(pg.locator('.row.tt').count() == 10, '10 titres')
        ok(pg.locator('.row.tt[data-id]').count() == 1, 'seul « Pilier de salle » débloqué (12 séances)')
        pg.locator('.row.tt[data-id="workouts"]').click(); pg.wait_for_timeout(500)
        pg.screenshot(path='/tmp/t166_sheet.png')
        pg.reload(); pg.wait_for_timeout(1500); pg.locator('[data-tab="avatar"]').first.click(); pg.wait_for_timeout(800)
        ok('Pilier de salle · bronze' in pg.locator('.av-title').inner_text(), 'titre gardé après rechargement')
        pg.screenshot(path='/tmp/t166_av.png')
        ids = pg.evaluate("import('./js/exphotos.js').then(m => Object.values(m.EXP))")
        miss = [v for v in set(ids) if not os.path.isdir(f'/home/claude/fedb/exercises/{v}')] if os.path.isdir('/home/claude/fedb') else []
        ok(not miss, f'tous les dossiers photo existent {miss}')
        ok(not errs, f'aucune erreur JS {errs}')
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
