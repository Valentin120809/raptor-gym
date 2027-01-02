# v2.7 : bienvenue et questionnaires sur un écran d'iPhone, accent d'Iris, série nutrition, saisons, recomposition, ronds, espaces
import json, subprocess, sys, time, datetime as D, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; PORT = 8270; bad = []; errs = []
def ok(c, m):
    print(('OK   ' if c else 'ÉCHEC ') + m); bad.append(m) if not c else None
F = {'name': 'Banane', 'ref': 'Banane', 'g': 120, 'kcal': 107, 'p': 1.3, 'c': 24, 'f': 0.4, 'fib': 3}
def state(log, **kw):
    pr = lambda i, off: {'id': i, 'name': i, 'off': off, 'days': [{'id': 'd', 'name': 'Push', 'items': [{'exId': 'squat', 'sets': 3, 'min': 8, 'max': 12}]}]}
    s = {'v': 1, 'welcomeSeen': True, 'welcome': 'done', 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'programs': [pr('A', False), pr('B', True)], 'body': [],
         'settings': {'lang': 'fr', 'rest': 'auto', 'restV2': True, 'sex': 'm', 'gear': ['gym'], 'gearAsked': True, 'season': 'auto', 'hlTiles': False}, 'health': {'days': {}, 'ign': {'w': 70}}, 'nutri': {'log': {d: [dict(F)] for d in log}, 'targets': {'kcal': 2600, 'p': 140, 'c': 330, 'f': 75},
         'profile': {'sex': 'm', 'birth': '2000-06-15', 'height': 178, 'weight': 75, 'activity': 1.55, 'goal': 'recomp', 'rate': None, 'goalPct': 0, 'prot': 'auto', 'fat': 'auto'}}}
    s.update(kw); return s
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def page(st=None, when=None, w=393, h=759):
            pg = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', timezone_id='Europe/Paris').new_page(); pg.set_default_timeout(6000); pg.on('pageerror', lambda e: errs.append(str(e)))
            if when: pg.clock.install(time=D.datetime.fromisoformat(when + ':00+01:00'))
            if st: pg.add_init_script(f"if(!localStorage.getItem('raptorgym.v1'))localStorage.setItem('raptorgym.v1',{json.dumps(json.dumps(st))});")
            pg.goto(f'http://localhost:{PORT}/'); pg.wait_for_timeout(300)
            if when: pg.clock.run_for(1500)
            else: pg.wait_for_timeout(900)
            return pg
        S = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        tap = lambda pg, s: (pg.locator(s).last.dispatch_event('click'), pg.wait_for_timeout(420))
        # Bienvenue : rien à faire défiler (iPhone SE et iPhone 16 dans Safari)
        over = "(() => { const w = [...document.querySelectorAll('.sheet-wrap.open')].at(-1), m = w.querySelector('.ob-main') || w.querySelector('.sheet-body'); return m.scrollHeight - m.clientHeight })()"
        for w, h in ((375, 667), (393, 660)):
            pg = page(w=w, h=h)
            for n in ('langue', 'style', 'repos', 'fin du repos', 'écran allumé', 'pour bien démarrer'):
                if n == 'langue': bx = pg.locator('[data-a="wlSex"]').last.bounding_box(); ok(bx['y'] + bx['height'] < h - 70, f'{w}×{h} : « Tu es » visible sans défiler')
                if n == 'style':
                    tap(pg, '.lk[data-k="iris"]'); tap(pg, '[data-a="wlAcc"][data-k="look:lime"]'); a = S(pg)['settings']; c1 = pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()")
                    tap(pg, '[data-a="wlAcc"][data-k="#FF2D55"]'); s = S(pg)['settings']; c2 = pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()")
                    ok(a['irisAcc'] == 'lime' and s['lookAcc'] is False and c2.upper() == '#FF2D55' and c1 != c2, f'{w}×{h} : Iris, accent au choix ({c1}, {c2})'); tap(pg, '[data-a="wlAcc"][data-k="look:lav"]')
                v = pg.evaluate(over); ok(v <= 14, f'{w}×{h} : écran {n} ({v} px en trop)')
                if n != 'pour bien démarrer': tap(pg, '[data-a="wlNext"]')
            tap(pg, '[data-a="suppQuiz"]'); r = pg.evaluate("[...document.querySelectorAll('.sheet-wrap.open')].at(-1).querySelectorAll('.qz-opt').length + ' ' + [...[...document.querySelectorAll('.sheet-wrap.open')].at(-1).querySelectorAll('.qz-opt, .qz-opt *')].every(e => e.getBoundingClientRect().right <= innerWidth)")
            ok(r.endswith('true') and int(r.split()[0]) >= 3, f'{w}×{h} : « Mes compléments », réponses entières ({r})'); pg.context.close()
        # Série nutrition : le cas signalé (lundi et mardi notés, on est samedi 2 janvier)
        st = state(['2026-12-27', '2026-12-28', '2026-12-29']); pg = page(st, '2027-01-02T11:00'); pill = pg.locator('.gpill.fl.n b')
        ok(pill.inner_text() == '0', 'série nutrition : 0 après trois jours vides'); ok('health' not in S(pg) and 'hlTiles' not in S(pg)['settings'] and S(pg)['gap']['ign'] == {'w': 70}, 'anciennes données Santé effacées, choix gardés')
        # Saisons : plus rien du nouvel an le 2 janvier
        sea = lambda q: q.evaluate("document.documentElement.dataset.season || ''"); gar = lambda q: q.evaluate("getComputedStyle(document.querySelector('.tabbar'), '::before').content") not in ('none', 'normal')
        ok(sea(pg) == 'winter' and not gar(pg), '2 janvier : hiver, pas de guirlande')
        # Espaces : du bandeau au titre, et sous « Voir le programme désactivé »
        g = pg.evaluate("(() => { const r = s => document.querySelector(s).getBoundingClientRect(), a = r('.sb'), s = r('#main .sec'), o = r('.prog-off-btn'), n = r('[data-a=\"progCreate\"]'); return [s.top - a.bottom, n.top - o.bottom] })()"); ok(20 <= g[0] <= 28 and 8 <= g[1] <= 16, f'espaces réguliers sur l’Accueil {g}')
        # Ronds de la semaine, cases Santé retirées, recomposition
        pg.locator('[data-tab="nutrition"]').click(); pg.clock.run_for(600); ok(pg.locator('.wr svg.mv-svg').first.bounding_box()['width'] <= 28 and pg.locator('.dt-row').count() == 0, 'petits ronds de la semaine, plus de cases pas / sommeil')
        pg.context.close()
        for when, k, g0 in (('2026-12-25T10:00', 'noel', True), ('2026-12-30T10:00', 'winter', False), ('2026-12-31T10:00', 'newyear', False), ('2027-01-01T10:00', 'newyear', False)):
            q = page(st, when); ok(sea(q) == k and gar(q) == g0, f'{when[:10]} : {k}, guirlande {g0}')
            if when.startswith('2027-01-01'): q.clock.set_fixed_time(D.datetime.fromisoformat('2027-01-02T00:05:00+01:00')); q.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); q.wait_for_timeout(300); ok(sea(q) == 'winter', 'appli restée ouverte : le décor part à minuit')
            q.context.close()
        q = page(st); q.locator('[data-tab="settings"]').click(); tap(q, '[data-a="profileOpen"]'); x = q.locator('.px-acc').inner_text(); ok('− 250' in x and '150' in x, 'recomposition : −250 kcal et 2 g/kg'); tap(q, '[data-a="closeSheet"]'); q.wait_for_timeout(400)
        q.locator('[data-tab="workout"]').click(); tap(q, '[data-a="progCreate"]'); tap(q, '.sheet-wrap.open [data-a="quizOpen"]')
        for _ in range(3): tap(q, '.sheet-wrap.open .qz-opt')
        x = q.locator('.sheet-wrap.open').last.inner_text(); ok(all(k in x for k in ('Force', 'Hypertrophie', 'Endurance musculaire')), 'Trouver mon split : Force, Hypertrophie, Endurance musculaire')
        ok(not errs, 'aucune erreur JS ' + ' | '.join(errs[:3])); b.close()
finally: srv.kill()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)')); sys.exit(bool(bad))
