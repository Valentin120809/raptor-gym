# 1.86 : rangs par muscle (force ÷ poids de corps), classement du plus fort au plus en retard
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []; shots = sys.argv[1] if len(sys.argv) > 1 else ''
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8886'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; H = 36e5
done = lambda x, w, r=5, n=3: {'exId': x, 'notes': '', 'sets': [{'w': w, 'r': r, 'rpe': '', 'type': 'n', 'done': True}] * n}
def state(lang='fr', bw=75, sex='m', ex=None):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True, **({'sex': sex} if sex else {})}, 'nutri': {'log': {}}, 'programs': [],
            'body': [{'id': 'b', 'ts': now - 99 * H, 'w': bw}] if bw else [], 'workouts': [{'id': '1', 'start': now - 200 * H, 'end': now - 199 * H, 'name': 's', 'notes': '', 'exercises': ex}] if ex else []}
EX = [done('bench_press', 90), done('squat', 80), done('lateral_raise', 6, 10), done('barbell_curl', 30, 8), done('leg_extension', 40, 15)]
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, scheme='light', w=393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, color_scheme=scheme, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8886/'); pg.clock.run_for(7000)
            pg.locator('.tabbar [data-tab="progress"]').click(); pg.clock.run_for(500); pg.locator('[data-a="wkView"][data-k="rank"]').click(); pg.clock.run_for(500); return pg
        names = lambda pg: pg.locator('.mrk-m').all_inner_texts()
        pg = page(state(ex=EX)); n = names(pg); print(n, pg.locator('.mrk-l').all_inner_texts())
        ok(n[0] == 'Pectoraux', 'couché 90 × 5 à 75 kg : pecs premiers, même si le squat est presque aussi lourd')
        ok('Intermédiaire' in pg.locator('.mrk-l').nth(0).inner_text() and '≈' not in pg.locator('.mrk-l').nth(0).inner_text(), 'pecs : intermédiaire, sans ≈ (barre)')
        row = lambda pg, m: pg.locator('.mrk-row', has=pg.locator('.mrk-m', has_text=m)).first.inner_text().replace('\n', ' | ')
        ok({'Quadriceps', 'Fessiers', 'Triceps'} <= set(n) and 'indirect' in row(pg, 'Triceps') and '≈' in row(pg, 'Triceps'), 'triceps sans exercice direct : rang indirect ≈')
        ok('indirect' not in row(pg, 'Pectoraux') and 'indirect' not in row(pg, 'Quadriceps'), 'muscle visé : rang direct')
        i = [k for k, x in enumerate(n) if x == 'Biceps'][0]; ok('≈' in pg.locator('.mrk-l').nth(i).inner_text(), 'biceps : ≈ estimation (isolation)')
        w = pg.eval_on_selector_all('.mrk-row .rec-bar i', 'l => l.map(x => parseFloat(x.style.width))'); ok(w == sorted(w, reverse=True), 'classé du plus fort au plus en retard')
        ok(pg.locator('.mrk-body .m[data-k="pecs"]').first.evaluate('e => e.style.fill').startswith('rgb'), 'bonhomme coloré')
        ok(pg.locator('.mrk-top .stat').count() == 2, 'point fort et muscle en retard')
        if shots: pg.screenshot(path=f'{shots}/rank_light.png', full_page=True); page(state(ex=EX), 'dark').screenshot(path=f'{shots}/rank_dark.png', full_page=True)
        pg.locator('.mrk-row').first.click(); pg.clock.run_for(600); ok(pg.locator('.sl-card').count() == 1, 'toucher un rang ouvre la fiche avec le niveau de force')
        z = page(state(ex=[done('pull_up', 0, 10), done('dips_weighted', 20, 6), done('push_up', 0, 25), done('lateral_raise', 8, 18), done('plank', 0, 120), done('dips_assisted', 20, 8), done('captain_chair_raise', 0, 12)]))
        r = {m: row(z, m) for m in ['Grand dorsal', 'Pectoraux', 'Épaule côté', 'Abdominaux']}; print(r)
        ok('ton poids + 25 kg' in r['Grand dorsal'] and 'Novice' in r['Grand dorsal'], 'tractions : poids du corps compté')
        ok('Dips' in r['Pectoraux'] and 'ton poids + 39 kg' in r['Pectoraux'], 'dips lestés : poids du corps + lest')
        ok('≈' in r['Épaule côté'] and 'Élévations' in r['Épaule côté'], 'série de 18 reps comptée, avec ≈')
        ok('s' in r['Abdominaux'] and 'Planche' in r['Abdominaux'] or 'Gainage' in r['Abdominaux'], 'planche : secondes')
        e = page(state(ex=[done('band_pull_apart', 0, 15)])); ok(e.locator('.mrk-row').count() == 0, 'élastique : pas de rang')
        more = state(ex=[done('bench_press', 90, 5, 12)] + EX[1:]); ok(names(page(more)) == n, 'plus de séries ne change pas les rangs')
        f = page(state(ex=EX, sex='f')); ok('Avancé' in f.locator('.mrk-l').nth(0).inner_text() or 'Élite' in f.locator('.mrk-l').nth(0).inner_text(), 'repères femme utilisés')
        ok('homme' in page(state(ex=EX, sex='')).locator('#main').inner_text(), 'sexe inconnu : c’est dit')
        ok('Ajoute ton poids' in page(state(ex=EX, bw=0)).locator('#main').inner_text(), 'sans poids : demande le poids')
        ok(page(state()).locator('.mrk-row').count() == 0, 'aucune séance : pas de rang, exercices proposés')
        for lang in ['en', 'it']:
            g = page(state(lang, ex=EX), w=320); x = g.locator('#main').inner_text(); ok('mrk' not in x and 'undefined' not in x and g.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{lang} en 320 px : textes et largeur')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
