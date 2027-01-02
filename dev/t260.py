# v2.6 (2.7 : données Santé retirées) : Iris, fondu, profil et recomposition, nutrition (donut / ronds / barres, 4 ajouts, fiche), signaux, pesée, repos et reps à soi
import json, subprocess, sys, time, datetime as D, os, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; PORT = 8260; bad = []; errs = []
def ok(c, m):
    print(('OK   ' if c else 'ÉCHEC ') + m); bad.append(m) if not c else None
day = lambda i: (D.date.today() - D.timedelta(days=i)).isoformat()
NOW = time.time() * 1000
def state(lang='fr', **kw):
    it = lambda x: {'exId': x, 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False}
    F = [{'name': 'Banane', 'ref': 'Banane', 'g': 120, 'kcal': 107, 'p': 1.3, 'c': 24, 'f': 0.4, 'fib': 3}, {'name': 'Riz blanc cuit', 'ref': 'Riz blanc cuit', 'g': 200, 'kcal': 260, 'p': 5.4, 'c': 57, 'f': 0.6, 'fib': 0.8}]
    s = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'recapSeen': NOW, 'lastBackup': NOW, 'workouts': [], 'custom': [], 'goals': {}, 'body': [{'id': f'b{k}', 'ts': NOW - (k + 1) * 3 * 864e5, 'w': 75 - k * .1} for k in range(8)],
         'programs': [{'id': 'p1', 'name': 'PPL', 'days': [{'id': 'd0', 'name': 'Push', 'items': [it('bench_press'), it('lateral_raise')]}]}], 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True, 'sex': 'm', 'weigh': {'days': [0, 1, 2, 3, 4, 5, 6]}},
         'nutri': {'log': {day(i): [dict(x) for x in F] for i in range(3)}, 'targets': {'kcal': 2600, 'p': 140, 'c': 330, 'f': 75}, 'profile': {'sex': 'm', 'birth': '2000-06-15', 'height': 178, 'weight': 70, 'activity': 1.55, 'goal': 'keep', 'rate': None, 'goalPct': 0, 'prot': 'auto', 'fat': 'auto'}},
         'form': {day(0): {'v': 35}}, 'health': {'days': {day(1): {'steps': 3000}}}}
    s.update(kw); return s
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def page(st, hour=None):
            cx = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block'); pg = cx.new_page(); pg.set_default_timeout(6000); pg.on('pageerror', lambda e: errs.append(str(e)))
            if hour is not None: pg.clock.install(time=D.datetime.now().replace(hour=hour, minute=5))
            pg.add_init_script(f"if(!localStorage.getItem('raptorgym.v1'))localStorage.setItem('raptorgym.v1',{json.dumps(json.dumps(st))});"); pg.goto(f'http://localhost:{PORT}/'); pg.wait_for_timeout(600); return pg
        st = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        def tap(pg, s, w=420): pg.locator(s).last.dispatch_event('click'); pg.wait_for_timeout(w)
        top = lambda pg: pg.locator('.sheet-wrap').last
        for lang in ('fr', 'en', 'it'):
            pg = page(state(lang)); n = lambda s: pg.locator(s).count()
            # Iris et fondu
            tap(pg, '[data-tab="settings"]'); tap(pg, '[data-a="setOpen"][data-k="look"]'); tap(pg, '.lk[data-k="iris"]')
            ok(pg.evaluate("document.documentElement.dataset.look") == 'iris', f'{lang} : Iris appliquée'); f0 = pg.evaluate("document.documentElement.dataset.fade"); tap(pg, '[data-a="setFade"][data-k="2"]')
            ok(pg.evaluate("document.documentElement.dataset.fade") == '2' and f0 == '1' and st(pg)['settings']['fade'] == 2, f'{lang} : fondu réglable'); tap(pg, '[data-a="setIrisAcc"][data-k="mint"]')
            ok(pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()").upper() in ('#12796A', '#7BE0C3'), f'{lang} : accent menthe')
            # Nutrition
            tap(pg, '[data-tab="nutrition"]'); ok(n('.mv .mv-svg') == 1 and n('.wr .mv-svg') == 7, f'{lang} : donut du jour et 7 ronds de la semaine'); ok(pg.locator('.wr .mv-svg').first.locator('circle').count() >= 1 and pg.locator('.wr.on .mv-svg circle').count() >= 3, f'{lang} : les 3 macros dans le rond du jour')
            tap(pg, '[data-a="macViz"][data-k="rings"]'); ok(n('.mv .mv-svg circle') == 8 and st(pg)['settings']['macViz'] == 'rings', f'{lang} : ronds'); tap(pg, '[data-a="macViz"][data-k="bars"]'); ok(n('.macros .mbar') >= 4, f'{lang} : barres'); tap(pg, '[data-a="macViz"][data-k="donut"]')
            ok(n('.dt-row') == 0 and 'health' not in st(pg), f'{lang} : plus de cases ni de données Santé')
            tap(pg, '#main [data-a="addFood"]'); ok(top(pg).locator('.aw button').count() == 4, f'{lang} : 4 façons d’ajouter'); m = len(st(pg)['nutri']['log'][day(0)]); tap(pg, '[data-a="fqAdd"][data-k="ref:Banane"]'); L = st(pg)['nutri']['log'][day(0)]; ok(len(L) == m + 1 and L[-1].get('m') in ('bf', 'lunch', 'snack', 'dinner'), f'{lang} : récent ajouté en un toucher, dans un repas')
            tap(pg, '[data-a="fqOpen"][data-k="ref:Banane"]'); ok(top(pg).locator('.fi-b').count() == 3 and top(pg).locator('.fi-mi .mbar').count() >= 1, f'{lang} : fiche aliment, macros et micros'); ok(top(pg).locator('.fi-mi .mbar').first.inner_text().lower()[:5] not in ('sélén', 'selen', 'iode', 'iodin', 'iodio'), f'{lang} : valeur « moins de » pas mise en avant')
            k0 = top(pg).locator('.fi-kc .px-n').inner_text(); top(pg).locator('#fGrams').fill('240'); pg.wait_for_timeout(200); ok(top(pg).locator('.fi-kc .px-n').inner_text() != k0, f'{lang} : jauges en direct'); tap(pg, '[data-a="foodFav"]'); ok(st(pg)['nutri']['fav'] == ['ref:Banane'], f'{lang} : favori'); tap(pg, '[data-a="foodAdd"]'); ok(st(pg)['nutri']['log'][day(0)][-1]['g'] == 240, f'{lang} : ajouté depuis la fiche')
            while n('.sheet-wrap'): tap(pg, '[data-a="closeSheet"]', 600)
            # Profil, recomposition, écarts
            tap(pg, '[data-tab="settings"]'); pg.locator('[data-a="setOpen"][data-k=""]').count() and tap(pg, '[data-a="setOpen"][data-k=""]'); tap(pg, '[data-a="profileOpen"]'); tap(pg, '[data-a="pfGoal"][data-k="recomp"]'); ok(st(pg)['nutri']['profile']['goal'] == 'recomp', f'{lang} : recomposition'); tap(pg, '[data-a="closeSheet"]', 600)
            ok(n('[data-a="healthOpen"]') == 0, f'{lang} : plus de page Santé'); tap(pg, '[data-a="profileOpen"]'); k0 = st(pg)['nutri']['targets']['kcal']; ok(top(pg).locator('[data-a="gapFix"]').count() == 1, f'{lang} : écart de poids signalé dans le profil'); tap(pg, '[data-a="gapFix"]'); s = st(pg); ok(abs(s['nutri']['profile']['weight'] - 74.9) < .6 and s['nutri']['targets']['kcal'] != k0 and top(pg).locator('[data-a="gapFix"]').count() == 0, f'{lang} : profil et calories corrigés'); tap(pg, '[data-a="closeSheet"]', 600)
            # Séance : signaux, repos et répétitions
            tap(pg, '[data-tab="workout"]'); tap(pg, '[data-a="startDay"]'); ok(n('.sig') == 1, f'{lang} : signaux pris en compte'); tap(pg, '[data-a="sigTog"]'); ok(n('.sig-l > div') >= 1, f'{lang} : détail des signaux')
            nS = lambda: [len(x['sets']) for x in st(pg)['active']['exercises']]; a = nS(); tap(pg, '[data-a="sigLight"]'); c = nS(); tap(pg, '[data-a="sigFull"]'); ok(c == [x - 1 for x in a] and nS() == a, f'{lang} : séance allégée puis remise')
            pg.evaluate("document.querySelector('.ex-card [data-a=exDetail]').click()"); pg.wait_for_timeout(700); tap(pg, '[data-a="xOpen"]'); r0 = top(pg).locator('.px-n').first.inner_text(); tap(pg, '[data-a="xStep"][data-f="rest"][data-d="1"]'); tap(pg, '[data-a="xStep"][data-f="min"][data-d="-1"]'); s = st(pg); x = s['exSet']['bench_press']; e = s['active']['exercises'][0]
            ok(x['min'] == 7 and e['min'] == 7 and e['rest'] == x['rest'] and top(pg).locator('.x-tag').count() == 2, f'{lang} : choix appliqué à la séance, étiquette affichée')
            tap(pg, '[data-a="xBack"][data-k="rest"]'); ok(top(pg).locator('.px-n').first.inner_text() == r0 and st(pg)['active']['exercises'][0]['rest'] is None, f'{lang} : retour au repos conseillé'); tap(pg, '[data-a="closeSheet"]', 600); tap(pg, '[data-a="closeSheet"]', 600)
            ok(pg.locator('.ex-card').first.locator('.x-tag').count() == 1, f'{lang} : « Ton choix » sur la carte de séance')
            pg.context.close()
        # Pesée : carte du matin, moyenne, courbe
        pg = page(state(), 8); ok(pg.locator('.wg').count() == 1, 'matin de pesée : carte sur l’Accueil'); pg.locator('#wgIn').fill('74,8'); tap(pg, '[data-a="wgSave"]'); ok(st(pg)['body'][-1]['w'] == 74.8 and pg.locator('.wg').count() == 0, 'poids noté, la carte disparaît')
        tap(pg, '[data-tab="progress"]'); tap(pg, '#main [data-k="body"]'); ok(pg.locator('.wgc path').count() == 2 and pg.locator('.wg-raw').count() >= 8, 'courbe : moyenne 7 jours et pesées'); tap(pg, '[data-a="wgOpen"]'); tap(pg, '[data-a="wgFreq"][data-k="3"]'); ok(st(pg)['settings']['weigh']['days'] == [0, 2, 4], 'fréquence 3 matins'); pg.context.close()
        pg = page(state(), 19); ok(pg.locator('.wg').count() == 0, 'pas de rappel de pesée le soir'); pg.context.close()
        ok(not errs, 'aucune erreur JS ' + ' | '.join(errs[:3])); b.close()
finally: srv.kill()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)')); sys.exit(bool(bad))
