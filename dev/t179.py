# 1.79 : surnom de chaque dino
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []; shots = sys.argv[1] if len(sys.argv) > 1 else None
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8879'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000
st = lambda lang='fr', **g: {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True}, 'nutri': {'log': {}}, 'workouts': [], 'programs': [],
    'active': {'id': 'a1', 'start': now - 36e5, 'name': 'Séance', 'notes': '', 'exercises': [{'exId': 'bench_press', 'notes': '', 'rest': None, 'min': 8, 'max': 12, 'inc': 2.5, 'prog': True, 'ss': False, 'sets': [{'w': 40, 'r': 10, 'rpe': '', 'type': 'n', 'done': True}]}]},
    'game': {'v': 2, 'petV': 2, 'name': '', 'sex': 'm', 'eq': {'bg': 'bg_gym'}, 'owned': ['bg_gym'], 'coins': 100, 'xp': 0, 'chests': 0, 'box': {'w': 0, 's': 0, 'g': 0}, 'pep': 0, 'claimed': {}, 'wk': {'ws': 0, 'ids': []}, 'lvlSeen': 99, 'dinos': ['raptor', 'trex'], 'pet': 'raptor', 'feats': {}, 'featN': 0, 'pullN': 0, **g}}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(s, w=393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, device_scale_factor=2, service_workers='block').new_page(); pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.clock.install(time=now / 1000 + 60); pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(s))});")
            pg.goto('http://localhost:8879/'); pg.clock.run_for(7000); return pg
        S = lambda pg: json.loads(pg.evaluate("localStorage.getItem('raptorgym.v1')"))['game']
        def fiche(pg, seg='dinos', i='raptor'):
            pg.locator('.tabbar [data-tab="avatar"]').click(); pg.clock.run_for(600); pg.locator(f'.seg [data-a="avSeg"][data-k="{seg}"]').click(); pg.clock.run_for(400)
            pg.locator(f'.dino-card[data-id="{i}"]').click(); pg.clock.run_for(700)
        def name(pg, v):
            pg.locator('[data-a="petRename"]').click(); pg.clock.run_for(200); pg.locator('.alert-in').fill(v); pg.locator('.alert [data-k="1"]').click(); pg.clock.run_for(400)
        def shot(pg, n):
            if shots: pg.wait_for_timeout(400); pg.screenshot(path=f'{shots}/{n}.png')
        pg = page(st()); fiche(pg); name(pg, '  Rex <b>&"  ')
        ok(S(pg)['petNm'] == {'raptor': 'Rex <b>&"'}, 'surnom enregistré, sans espaces autour')
        tx = pg.locator('.av-sheet').last.inner_text(); ok('Rex <b>&"' in tx and 'Raptor ·' in tx, 'fiche : surnom et espèce (HTML neutralisé)')
        pg.locator('.av-sheet [data-a="closeSheet"]').last.click(); pg.clock.run_for(700)
        ok('Rex <b>' in pg.locator('.dino-card[data-id="raptor"]').inner_text() and 'T-Rex' in pg.locator('.dino-card[data-id="trex"]').inner_text() and 'Rex <b>' in pg.locator('.pet-line').inner_text(), 'grille et ligne du compagnon')
        pg.reload(); pg.clock.run_for(7000); fiche(pg); ok('Rex <b>' in pg.locator('.pet-nm').inner_text(), 'gardé après réouverture')
        name(pg, 'x' * 40); ok(S(pg)['petNm']['raptor'] == 'x' * 20, '20 caractères maximum')
        name(pg, ''); ok(S(pg)['petNm'] == {} and pg.locator('.pet-nm').inner_text().strip() == 'Raptor', 'vide : retour au nom de l’espèce')
        pg.locator('[data-a="petRename"]').click(); pg.clock.run_for(200); pg.locator('.alert-in').fill('Zut'); pg.locator('.alert [data-k="0"]').click(); ok(S(pg)['petNm'] == {}, 'Annuler ne change rien')
        pg = page(st(petNm={'raptor': 'Croquette', 'trex': 'W' * 20}))
        if pg.locator('[data-a="finishWorkout"]').count() == 0: pg.locator('[data-a="wkResume"]').first.click(); pg.clock.run_for(500)
        pg.locator('[data-a="finishWorkout"]').first.click(); pg.clock.run_for(1500); ok('Croquette : +25 XP' in pg.locator('.pet-gain').inner_text(), 'fin de séance : surnom')
        for w in (320, 393):
            for lang in ('fr', 'en', 'it'):
                s = st(lang, petNm={'trex': 'W' * 20}, pet='trex'); s['active'] = None; pg = page(s, w); fiche(pg, i='trex'); shot(pg, f'fiche_{lang}_{w}')
                q = pg.evaluate("(() => { const o = s => [...document.querySelectorAll(s)].every(e => e.scrollWidth <= e.clientWidth + 1); return document.documentElement.scrollWidth <= innerWidth && o('.dino-card') && o('.pet-nm') && o('.pet-line') && o('.av-sheet .sheet-body'); })()")
                ok(q and 'undefined' not in pg.locator('body').inner_text(), f'surnom de 20 W, {lang} {w}px : rien ne déborde')
                if shots: pg.locator('.av-sheet [data-a="closeSheet"]').last.click(); pg.clock.run_for(700); shot(pg, f'grille_{lang}_{w}')
        ok(not errs, f'0 erreur JS {errs[:3]}'); b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
