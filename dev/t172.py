# 1.71 : repos conseillés par exercice et par sexe ; fiche, séance, choix à la main
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8872'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
def state(sex, lang='fr', avatar=False):
    it = lambda x, rest=None: {'exId': x, 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': rest, 'ss': False}
    s = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'mv3d': False, 'lang': lang, 'rest': 'auto', 'restV2': True}, 'workouts': [], 'nutri': {'log': {}},
         'programs': [{'id': 'p', 'name': 'P', 'days': [{'id': 'd', 'name': 'J', 'items': [it('squat'), it('hammer_curl'), it('lateral_raise'), it('bench_press', 240)]}]}]}
    if sex and not avatar: s['nutri']['profile'] = {'sex': sex}
    if avatar: s['game'] = {'sex': sex}
    return s
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st):
            pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8872/'); pg.wait_for_timeout(1200); return pg
        pg = page(state('m'))
        r = pg.evaluate("""async () => { const D = await import('/js/data.js'), S = await import('/js/splits.js');
          const f = (id, min, sex) => { const e = D.EXERCISES.find(x => x.id === id); return S.autoRest(e, min ?? S.defRange(e).min, null, sex); };
          const all = D.EXERCISES.map(e => [f(e.id, null, 'm'), f(e.id, null, 'f')]);
          return { all, one: ['deadlift', 'squat', 'bench_press', 'db_bench_press', 'leg_extension', 'barbell_curl', 'hammer_curl', 'lateral_raise', 'plank'].map(i => [f(i, null, 'm'), f(i, null, 'f')]),
            row: [f('machine_row_pron'), f('machine_row_neutral')], low: [f('squat', 3, 'f'), f('bench_press', 5, 'f'), f('barbell_curl', 5, 'f')],
            slot: [S.autoRest(null, 8, 'quad_c', 'm'), S.autoRest(null, 8, 'quad_c', 'f'), S.autoRest(null, 12, 'delt_lat', 'f'), S.autoRest(null, 8)] }; }""")
        ok(r['one'] == [[180, 180], [180, 150], [150, 120], [120, 105], [120, 105], [90, 75], [90, 75], [75, 75], [60, 60]], f"paliers homme / femme {r['one']}")
        ok(all(60 <= f <= m <= 180 for m, f in r['all']), 'tous les exercices entre 1:00 et 3:00, femme jamais au-dessus')
        ok(r['row'][0] == r['row'][1], 'rowing machine : pronation = prise neutre')
        ok(r['low'] == [180, 180, 120], f"5 reps ou moins : pas de baisse {r['low']}")
        ok(r['slot'] == [180, 150, 75, 90], f"créneaux vides {r['slot']}")
        def session(pg):
            pg.locator('.tabbar [data-tab="workout"]').click(); pg.wait_for_timeout(300)
            pg.locator('#main [data-a="startDay"]').first.dispatch_event('click'); pg.wait_for_timeout(700)
            return pg.locator('#main').inner_text()
        for sex, av, want in (('m', False, ['3:00', '1:30', '1:15', '4:00']), ('f', False, ['2:30', '1:15', '1:15', '4:00']), ('f', True, ['2:30', '1:15', '1:15', '4:00']), (None, False, ['3:00', '1:30', '1:15', '4:00'])):
            pg = page(state(sex, avatar=av)); txt = session(pg)
            ok(all(w in txt for w in want) and (sex != 'f' or '3:00' not in txt), f'séance, sexe {sex} (avatar {av}) : {want}')
        for lang, w in (('fr', 'Repos conseillé'), ('en', 'Recommended rest'), ('it', 'Recupero consigliato')):
            for sex, v, note in (('m', '3:00', False), ('f', '2:30', True)):
                pg = page(state(sex, lang))
                pg.evaluate("() => { const x = document.createElement('button'); x.dataset.a = 'exDetail'; x.dataset.id = 'squat'; x.id = 'tst'; document.querySelector('#main').append(x); }")
                pg.locator('#tst').dispatch_event('click'); pg.wait_for_timeout(700)
                pg.locator('[data-a="exWhy"][data-k="rest"]').click(); pg.wait_for_timeout(300) # v1.88 : 3 chiffres, toucher = l'explication
                t = pg.locator('.ex-fact.on').inner_text() + pg.locator('#exWhy').inner_text(); long = {'fr': 'femme', 'en': 'woman', 'it': 'donna'}[lang] in t
                ok(w in pg.locator('.sheet-wrap.open').last.inner_text() and v in t and long == note, f'{lang} {sex} : fiche squat {v}')
                if len(sys.argv) > 1 and lang == 'fr': pg.locator('#exWhy').scroll_into_view_if_needed(); pg.wait_for_timeout(400); pg.screenshot(path=f'{sys.argv[1]}/{sex}.png')
        ok(not errs, f'0 erreur JS {errs[:2]}')
        b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
