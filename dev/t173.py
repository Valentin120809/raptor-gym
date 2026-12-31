# 1.72, 1.73 : séance vide = exercices manqués, muscles prioritaires, muscles sous 10 séries
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8873'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = int(time.time() * 1000); D = 864e5
it = lambda x, n=3, **k: {'exId': x, 'sets': n, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False, **k}
done = lambda x, n=4: {'exId': x, 'notes': '', 'sets': [{'w': 40, 'r': 10, 'rpe': '', 'type': 'n', 'done': True}] * n}
prog = {'id': 'p', 'name': 'P', 'days': [
    {'id': 'a', 'name': 'Haut', 'items': [it('bench_press', 4), it('lat_pulldown', 4), it('barbell_curl', 4), it('lateral_raise', 4, alt=['cable_lateral_raise'])]},
    {'id': 'b', 'name': 'Bas', 'items': [it('squat', 4), it('leg_curl', 3), it('calf_raise_standing', 3)]}]}
wk = lambda i, day, ago, ex, **k: {'id': i, 'start': now - ago * D, 'end': now - ago * D + 36e5, 'name': day, 'programId': 'p', 'dayId': day, 'notes': '', 'exercises': ex, **k}
def state(ws, prio=None, lang='fr', programs=None):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True, **({'prio': prio} if prio else {})}, 'workouts': ws, 'nutri': {'log': {}}, 'programs': [prog] if programs is None else programs}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, start=True):
            pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8873/'); pg.wait_for_timeout(1100)
            if start: pg.locator('[data-a="startEmpty"]').dispatch_event('click'); pg.wait_for_timeout(500)
            return pg
        keys = lambda pg: pg.eval_on_selector_all('.sg-main', 'l => l.map(x => x.dataset.k)')
        st = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        shot = lambda pg, n: len(sys.argv) > 1 and pg.screenshot(path=f'{sys.argv[1]}/{n}.png', full_page=True)
        A = wk('1', 'a', 3, [done('bench_press', 4), done('lat_pulldown', 4)])
        pg = page(state([A], ['triceps'])); k = keys(pg); print(k, pg.locator('#main').inner_text()); shot(pg, 'fr')
        ok(k[:2] == ['x:barbell_curl', 'x:lateral_raise'], 'exercices manqués proposés en premier')
        ok('p:triceps' in k, 'muscle prioritaire proposé'); ok('l:mollets' in k and 'l:triceps' not in k, 'muscles sous 10 séries, sans doublon')
        ids = pg.eval_on_selector_all('.sg-row', "l => l.map(x => x.querySelector('b').innerText)"); ok(len(ids) == len(set(ids)), 'jamais deux fois le même exercice')
        pg.locator('.sg-main[data-k="x:barbell_curl"]').click(); pg.locator('.sg-main[data-k="p:triceps"]').click(); pg.wait_for_timeout(300); bx = pg.locator('.sg-go').bounding_box(); ok(bx['y'] + bx['height'] < 790, f'bouton Ajouter toujours visible {bx}'); len(sys.argv) > 1 and pg.screenshot(path=f'{sys.argv[1]}/sel.png')
        pg.locator('[data-a="sgAdd"]').click(); pg.wait_for_timeout(500)
        ex = st(pg)['active']['exercises']
        ok(len(ex) == 2 and ex[0]['exId'] == 'barbell_curl' and len(ex[0]['sets']) == 4 and ex[0]['from'] == 'p' and 'from' not in ex[1], 'ajout avec les séries du programme'); shot(pg, 'added')
        ok(not keys(pg), 'idées repliées après ajout')
        pg.locator('[data-a="sgShow"]').click(); pg.wait_for_timeout(300); ok(keys(pg)[0] == 'x:lateral_raise', 'le manqué ajouté disparaît de la liste')
        ok('p:triceps' not in keys(pg), 'muscle déjà travaillé dans la séance : plus proposé')
        kk = next(x for x in keys(pg) if x[0] in 'pl'); pg.locator(f'[data-a="sgSwap"][data-k="{kk}"]').click(); pg.wait_for_timeout(500)
        new = pg.locator('#spklist [data-a="pkPick"]').nth(2); nid = new.get_attribute('data-id'); new.click(); pg.wait_for_timeout(700)
        ok(pg.locator(f'[data-a="sgSwap"][data-k="{kk}"]').get_attribute('data-id') == nid and pg.locator(f'.sg-main[data-k="{kk}"]').get_attribute('aria-pressed') == 'true', "changer l'exercice proposé")
        # Terminer : le rattrapage est gardé, et n'est plus proposé
        pg.evaluate("() => { const s = JSON.parse(localStorage.getItem('raptorgym.v1')); s.active.exercises[0].sets.forEach(x => { x.done = true; x.w = 30; x.r = 10; }); s.active.exercises.length = 1; localStorage.setItem('raptorgym.v1', JSON.stringify(s)); }")
        s2 = st(pg); pg2 = page(s2, False); pg2.locator('[data-a="finishWorkout"]').click(); pg2.wait_for_timeout(800)
        ok(st(pg2)['workouts'][-1]['exercises'][0].get('from') == 'p', 'rattrapage enregistré')
        pg = page(st(pg2)); ok(keys(pg)[0] == 'x:lateral_raise', 'exercice rattrapé : plus proposé')
        # Cas où rien n'est manqué
        miss = lambda ws: [x for x in keys(page(state(ws))) if x[0] == 'x']
        ok(miss([wk('1', 'a', 9, [done('bench_press')])]) == [], 'séance de plus de 7 jours : ignorée')
        ok(miss([A, wk('2', 'a', 1, [done(x) for x in ('bench_press', 'lat_pulldown', 'barbell_curl', 'cable_lateral_raise')])]) == [], 'refaits depuis (alternance comprise)')
        ok(miss([wk('1', 'a', 2, [done(x) for x in ('db_bench_press', 'lat_pulldown', 'barbell_curl', 'lateral_raise')])]) == [], 'exercice remplacé en séance : pas manqué')
        ok(miss([wk('1', 'a', 2, [done('bench_press')], plan=['bench_press', 'barbell_curl'])]) == ['x:barbell_curl'], 'exercice ajouté au programme après la séance : pas réclamé')
        # 1.73 : séries manquantes
        def part(ws):
            pg = page(state(ws)); return {k: v for k, v in pg.eval_on_selector_all('.sg-main', 'l => l.map(x => [x.dataset.k, x.innerText])') if k[0] == 'x'}
        full = [done('lat_pulldown'), done('barbell_curl'), done('lateral_raise')]
        P1 = wk('1', 'a', 3, [done('bench_press', 1), *full])
        r = part([P1]); ok(list(r) == ['x:bench_press'] and '3 × 8–12' in r['x:bench_press'] and '1 série sur 4' in r['x:bench_press'], f'1 série sur 4 : les 3 autres proposées {r}')
        free = lambda n: {'id': 'f', 'start': now - D, 'end': now - D + 36e5, 'name': 'Libre', 'notes': '', 'exercises': [done('bench_press', n)]}
        r = part([P1, free(2)]); ok('1 × 8–12' in r.get('x:bench_press', ''), 'rattrapage partiel : il reste 1 série')
        ok(part([P1, free(3)]) == {}, 'rattrapage complet : rien')
        r = part([wk('1', 'a', 3, [done('db_bench_press', 3), *full])]); ok(list(r) == ['x:db_bench_press'] and '1 × ' in r['x:db_bench_press'], "remplaçant pas fini : c'est lui qui est proposé")
        r = part([wk('1', 'a', 3, [done('bench_press', 3), *full], plan=['bench_press', 'lat_pulldown', 'barbell_curl', 'lateral_raise'], planN={'bench_press': 3})]); ok(r == {}, 'série ajoutée au programme après la séance : pas réclamée')
        s3 = state([P1]); s3['light'] = {'bench_press': now + D}; ok(not [x for x in keys(page(s3)) if x[0] == 'x'], 'semaine légère : pas réclamée')
        # 1.73 : 48 h au lieu d'un pourcentage
        near = lambda h: {'id': 'n', 'start': now - (h + 1) * 36e5, 'end': now - h * 36e5, 'name': 'Libre', 'notes': '', 'exercises': [done('leg_curl', 3), done('leg_curl', 1)]}
        isc = lambda h: (lambda x: (x['settings'].update(sgNo={'ex': [], 'm': ['delt_post', 'abdos', 'mollets', 'triceps', 'pecs', 'dos', 'delt_lat', 'biceps', 'quads', 'fessiers']}), 'l:ischios' in keys(page(x)))[1])(state([A, near(h)]))
        ok(not isc(30) and isc(50), 'muscle travaillé il y a 30 h : laissé de côté ; 50 h : proposé')
        pg = page(state([A, near(30)], ['ischios'])); tx = pg.locator('.sg-main[data-k="p:ischios"]').inner_text(); ok('travaillé il y a 30 h (' in tx, 'priorité : heures et %')
        # 1.73 : ne plus proposer
        pg = page(state([A])); pick = lambda k, i: (pg.locator(f'[data-a="sgHideEx"][data-k="{k}"]').click(), pg.wait_for_timeout(400), pg.locator('.alert-btns button').nth(i).click(), pg.wait_for_timeout(500))
        n0 = pg.locator('.sg-main[data-k="l:mollets"] b').inner_text(); pg.locator('[data-a="sgHideEx"][data-k="l:mollets"]').click(); pg.wait_for_timeout(400); shot(pg, 'never'); pg.locator('.alert-btns button').nth(1).click(); pg.wait_for_timeout(500)
        ok(pg.locator('.sg-main[data-k="l:mollets"] b').inner_text() != n0, 'exercice masqué : un autre pour le même muscle')
        pick('l:mollets', 2); ok('l:mollets' not in keys(pg), 'muscle masqué')
        pick('x:barbell_curl', 0); ok('x:barbell_curl' in keys(pg), 'annuler ne change rien')
        pick('x:barbell_curl', 1); ok('x:barbell_curl' not in keys(pg) and st(pg)['programs'][0]['days'][0]['items'][2]['exId'] == 'barbell_curl', 'manqué masqué, programme intact'); shot(pg, 'rows')
        pg = page(st(pg), False); pg.locator('.tabbar [data-tab="settings"]').click(); pg.locator('[data-a="setOpen"][data-k="program"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="sgNoOpen"]').click(); pg.wait_for_timeout(500); ok(pg.locator('[data-a="sgBackOn"]').count() == 3, 'liste des masqués'); shot(pg, 'list')
        pg.locator('[data-a="sgBackOn"][data-id="barbell_curl"]').click(); pg.wait_for_timeout(300); ok(st(pg)['settings']['sgNo']['ex'] != [] and 'barbell_curl' not in st(pg)['settings']['sgNo']['ex'], 'reproposer')
        # Priorités : choix en séance, 3 maximum, réglages ; appli neuve
        pg = page(state([], programs=[])); ok(keys(pg) == [], 'aucune donnée : pas de reproche'); shot(pg, 'neuf')
        pg.locator('[data-a="prioOpen"]').click(); pg.wait_for_timeout(500)
        for v in ('pecs', 'dos', 'biceps', 'abdos'): pg.locator(f'[data-a="prioPick"][data-v="{v}"]').click()
        ok(st(pg)['settings']['prio'] == ['pecs', 'dos', 'biceps'], '3 priorités au plus'); shot(pg, 'prio')
        pg.locator('.sheet-wrap.open [data-a="closeSheet"]').last.click(); pg.wait_for_timeout(700); ok(keys(pg) == ['p:pecs', 'p:dos', 'p:biceps'], 'priorités proposées tout de suite'); shot(pg, 'neufprio')
        pg = page(state([A], ['pecs']), False); pg.locator('.tabbar [data-tab="settings"]').click(); pg.locator('[data-a="setOpen"][data-k="program"]').click(); pg.wait_for_timeout(300)
        ok('Pectoraux' in pg.locator('[data-a="prioOpen"]').inner_text(), 'réglage Mes priorités')
        for lang, w in (('en', 'To catch up'), ('it', 'Da recuperare')):
            tx = page(state([A], ['pecs'], lang)).locator('#main').inner_text(); ok(w.lower() in tx.lower() and 'undefined' not in tx and 'sg' not in tx.split(), lang)
        pg = page(state([A]), False); pg.locator('[data-a="startDay"]').first.dispatch_event('click'); pg.wait_for_timeout(500)
        ok(not pg.locator('.sg-more, .sg-row').count() and st(pg)['active']['plan'][0] == 'bench_press', 'séance du programme inchangée')
        ok(not errs, f'0 erreur JS {errs[:2]}')
        b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
