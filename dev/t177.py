# 1.77 : niveaux et évolutions des dinos, charges dégressives gardées par « Appliquer », semaine k/n d'une alternance
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []; shots = sys.argv[1] if len(sys.argv) > 1 else None
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8877'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; D = 864e5
ws = lambda *l: [{'w': w, 'r': r, 'rpe': '', 'type': 'n', 'done': True} for w, r in l]
def wk(i, ago, ex='bench_press', sets=None, **o): return {'id': str(i), 'start': now - ago * D - 36e5, 'end': now - ago * D, 'name': 's', 'notes': '', 'exercises': [{'exId': ex, 'notes': '', 'sets': sets or ws((40, 10))}], **o}
def state(workouts, game=None, lang='fr', **o):
    g = {'v': 2, 'name': '', 'sex': 'm', 'petV': 2, 'eq': {'bg': 'bg_gym'}, 'owned': ['bg_gym'], 'coins': 100, 'xp': 0, 'chests': 0, 'box': {'w': 0, 's': 0, 'g': 0}, 'pep': 0, 'claimed': {}, 'wk': {'ws': 0, 'ids': []}, 'lvlSeen': 99, 'dinos': ['raptor', 'trex'], 'pet': 'raptor', 'feats': {}, 'featN': 0, 'pullN': 0, **(game or {})}
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True}, 'nutri': {'log': {}}, 'workouts': workouts, 'programs': [], 'game': g, **o}
act = lambda: {'id': 'a1', 'start': now - 36e5, 'name': 'Séance', 'notes': '', 'exercises': [{'exId': 'bench_press', 'notes': '', 'rest': None, 'min': 8, 'max': 12, 'inc': 2.5, 'prog': True, 'ss': False, 'sets': ws((40, 10))}]}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, w=393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, device_scale_factor=2, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('requestfailed', lambda r: errs.append('réseau ' + r.url) if 'img/av' in r.url else None)
            pg.on('response', lambda r: errs.append('404 ' + r.url) if r.status == 404 and 'img/av' in r.url else None)
            pg.clock.install(time=now / 1000 + 60)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8877/'); pg.clock.run_for(7000); return pg
        S = lambda pg: json.loads(pg.evaluate("localStorage.getItem('raptorgym.v1')"))
        def shot(pg, n, full=False):
            if shots: pg.wait_for_timeout(500); pg.screenshot(path=f'{shots}/{n}.png', full_page=full)
        def avatar(pg, seg=None):
            pg.locator('.tabbar [data-tab="avatar"]').click(); pg.clock.run_for(600)
            if seg: pg.locator(f'.seg [data-a="avSeg"][data-k="{seg}"]').click(); pg.clock.run_for(400)
        def finish(st, ws_=None):
            st['active'] = act(); pg = page(st)
            if pg.locator('[data-a="finishWorkout"]').count() == 0: pg.locator('[data-a="wkResume"]').first.click(); pg.clock.run_for(500)
            pg.locator('[data-a="finishWorkout"]').first.click(); pg.clock.run_for(1500); return pg
        old = [wk(i, 30 - i) for i in range(10)]
        # 1. anciennes séances : pas comptées
        pg = page(state(old)); avatar(pg)
        ok('Niveau 1' in pg.locator('.pet-line').inner_text(), 'les anciennes séances ne comptent pas'); shot(pg, 'avatar')
        # 2. une séance avec le raptor
        pg = finish(state(old)); g = S(pg)
        ok(g['workouts'][-1].get('pet') == 'raptor' and g['workouts'][-1]['petX'] == 25, 'séance : +25 XP au compagnon')
        ok('Raptor : +25 XP' in pg.locator('.pet-gain').inner_text(), 'fin de séance : gain affiché'); shot(pg, 'gain')
        # 3. piment : 50 XP ; avec 2 séances avant, niveau 2, 20 griffes
        pg = finish(state(old + [wk(90 + i, 5 - i, pet='raptor', petX=25) for i in range(2)], {'pep': 1})); g = S(pg)
        ok(g['workouts'][-1]['petX'] == 50 and g['game']['petLvl']['raptor'] == 2 and g['game']['coins'] == 120, 'piment : 50 XP, niveau 2, +20 griffes')
        ok('niveau 2' in pg.locator('.pet-gain').inner_text(), 'niveau annoncé')
        # 4. 8e séance ensemble (1.78) : évolution
        four = old + [wk(100 + i, 9 - i, pet='raptor', petX=25) for i in range(7)]
        pg = finish(state(four, {'petLvl': {'raptor': 2}})); g = S(pg)
        ok(pg.locator('.pet-evo').count() == 1 and 'dino_raptor_2.png' in pg.locator('.pet-evo .new').get_attribute('src'), '8e séance : évolution')
        ok(g['game']['box']['w'] == 1 and g['game']['coins'] == 120, 'évolution : coffre en bois'); pg.clock.run_for(4000)
        if shots: pg.wait_for_timeout(3000)
        shot(pg, 'evo')
        # 5. 30e séance : forme ultime ; sans compagnon : rien ; changer garde le niveau
        nt = [wk(200 + i, 40 - i, pet='raptor', petX=25) for i in range(29)]
        pg = finish(state(nt, {'petLvl': {'raptor': 5}})); ok('dino_raptor_3.png' in pg.locator('.pet-evo .new').get_attribute('src') and S(pg)['game']['box']['s'] == 1, '30e séance : forme ultime, coffre en argent')
        pg = finish(state(old, {'pet': ''})); ok('pet' not in S(pg)['workouts'][-1] and pg.locator('.pet-gain').count() == 0, 'sans compagnon : aucun gain')
        full = nt + [wk(300, 1, pet='raptor', petX=25), wk(301, 0.5, pet='trex', petX=25)]
        pg = page(state(full)); avatar(pg, 'dinos')
        cards = pg.eval_on_selector_all('.dino-card.own', 'l => l.map(x => [x.dataset.id, x.innerText, x.querySelector("img").getAttribute("src")])')
        r = {c[0]: c for c in cards}; ok('Niv. 6' in r['raptor'][1] and '_3.png' in r['raptor'][2] and 'Niv. 1' in r['trex'][1], 'chaque dino a son niveau'); shot(pg, 'dinos', True)
        pg.locator('.dino-card[data-id="trex"]').click(); pg.clock.run_for(800)
        tx = pg.locator('.pet-forms').inner_text(); ok('Forme ultime' in tx and '1 séance ensemble' in pg.locator('.av-sheet, .sheet').last.inner_text(), 'fiche du dino'); shot(pg, 'fiche')
        pg.locator('[data-a="petPick"]').click(); pg.clock.run_for(800); ok(S(pg)['game']['pet'] == 'trex', 'compagnon changé')
        avatar(pg, 'quests'); ok('évolutions de dinos' in pg.locator('#main').inner_text() or 'Faire évoluer' in pg.locator('#main').inner_text(), 'quête d’évolution')
        # 6. toutes les formes dans la scène, sans débordement
        for w in (320, 393):
            for d in ('ptero', 'spino', 'brachio', 'diplo'):
                l = [wk(400 + i, 40 - i, pet=d, petX=25) for i in range(30)] + [wk(500 + i, 60 - i) for i in range(60)]
                pg = page(state(l, {'dinos': [d], 'pet': d}), w); avatar(pg)
                q = pg.evaluate("(() => { const s = document.querySelector('.av-scene').getBoundingClientRect(), p = document.querySelector('.av-ground .pet').getBoundingClientRect(), r = document.querySelector('.av-ground .rig').getBoundingClientRect(); return [s.right - p.right, r.left - s.left, document.documentElement.scrollWidth - innerWidth]; })()")
                ok(q[0] > -14 and q[1] > -6 and q[2] <= 0, f'{d} {w}px : marges {[round(x) for x in q]}'); shot(pg, f'scene_{d}_{w}')
        # 7. charges dégressives
        r = pg.evaluate("""async () => { const E = await import('./js/engine.js'); const s = (...l) => [{ date: 1, sets: l.map(([w, r]) => ({ w, r, rpe: '' })) }];
          const f = (x, o = {}, d) => { const g = o.light ? E.lightWeek(x, o) : E.suggest(x, o); return [g.kind, ...E.planSets(g, o.n || x[0].sets.length, d).map(p => p.w)]; };
          return [f(s([80, 9], [75, 10], [70, 11])), f(s([80, 12], [75, 12], [70, 12])), f(s([80, 6], [75, 8])), f(s([80, 6], [75, 8]), {}, true), f(s([80, 9], [80, 9]), { n: 3 }), f(s([80, 9], [60, 9]), { light: 1 }), f(s([0, 9], [0, 9]))]; }""")
        print(r); ok(r[0] == ['reps', 80, 75, 70] and r[1] == ['load', 82.5, 77.5, 72.5] and r[2] == ['hold', 80, 75] and r[4] == ['reps', 80, 80, 80] and r[6] == ['reps', 0, 0], '« Appliquer » garde les charges dégressives')
        ok(r[3][1] == 76 and r[3][2] < 72 and r[5][1] > r[5][2], '−5 % et semaine légère : proportionnels')
        # 8. alternance : semaine k / n
        prog = [{'id': 'p', 'name': 'P', 'days': [{'id': 'd', 'name': 'Haut', 'items': [{'exId': 'bench_press', 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False, 'alt': ['incline_db_press'], 'altMode': {'by': 'weeks', 'n': 5}}]}]}]
        for ago, k in ((8, 2), (0.5, 1), (34, 5), (36, 1)):
            pg = page(state([wk(1, ago)], programs=prog)); pg.locator('[data-a="startDay"]').first.click(); pg.clock.run_for(800)
            ok(f'semaine {k}/5' in pg.locator('.alt-tag').inner_text(), f'alternance, {ago} j : semaine {k}/5')
        for lang in ('en', 'it'):
            pg = page(state(full, lang=lang)); avatar(pg, 'dinos'); pg.locator('.dino-card[data-id="raptor"]').click(); pg.clock.run_for(600)
            ok('undefined' not in pg.locator('body').inner_text(), lang)
        ok(not errs, f'0 erreur JS ni image manquante {errs[:3]}'); b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
