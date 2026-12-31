# 1.78 : évolutions plus longues, sans régression pour un dino déjà évolué en 1.77
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8878'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; D = 864e5
def wk(i, pet='raptor', x=25): return {'id': f'{pet}{i}', 'start': now - (60 - i) * D - 36e5, 'end': now - (60 - i) * D, 'name': 's', 'notes': '', 'pet': pet, 'petX': x, 'exercises': [{'exId': 'bench_press', 'notes': '', 'sets': [{'w': 40, 'r': 10, 'rpe': '', 'type': 'n', 'done': True}]}]}
def state(w, **g): return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': 'fr', 'rest': 'auto', 'restV2': True}, 'nutri': {'log': {}}, 'workouts': w, 'programs': [], 'game': {'v': 2, 'name': '', 'sex': 'm', 'eq': {'bg': 'bg_gym'}, 'owned': ['bg_gym'], 'coins': 100, 'xp': 0, 'chests': 0, 'box': {'w': 0, 's': 0, 'g': 0}, 'pep': 0, 'claimed': {}, 'wk': {'ws': 0, 'ids': []}, 'lvlSeen': 99, 'dinos': ['raptor', 'trex'], 'pet': 'raptor', 'feats': {}, 'featN': 0, 'pullN': 0, **g}}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def sheet(st):
            pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.clock.install(time=now / 1000 + 60); pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8878/'); pg.clock.run_for(7000); return look(pg)
        def look(pg):
            pg.locator('.tabbar [data-tab="avatar"]').click(); pg.clock.run_for(600); pg.locator('.pet-line').click(); pg.clock.run_for(600)
            return pg, pg.locator('.pet-big img').get_attribute('src'), pg.locator('.av-sheet').last.inner_text()
        for n, form, lvl in ((4, '', 2), (5, '_2', 3), (6, '_2', 3), (20, '_3', 6), (24, '_3', 6)):
            pg, src, tx = sheet(state([wk(i) for i in range(n)]))
            ok(f'dino_raptor{form}.png' in src and f'Niveau {lvl}' in tx, f'1.77, {n} séances : niveau {lvl} et forme gardés')
            pg.reload(); pg.clock.run_for(7000); _, s2, t2 = look(pg); ok(s2 == src and t2 == tx, '  rouvrir ne change rien (XP offerte une seule fois)')
        for n, form, txt in ((0, '', 'niveau 3, dans 8 séances'), (7, '', 'dès la prochaine séance'), (8, '_2', 'niveau 6, dans 22 séances'), (29, '_2', 'dès la prochaine séance'), (30, '_3', 'forme ultime')):
            pg, src, tx = sheet(state([wk(i) for i in range(n)], petV=2))
            ok(f'dino_raptor{form}.png' in src and txt in tx, f'nouvelle courbe, {n} séances : {txt}')
        ok(not errs, f'0 erreur JS {errs[:3]}'); b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
