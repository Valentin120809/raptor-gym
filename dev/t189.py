# 1.89 : pause de la flamme, série nutrition, animations
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8889'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; H = 36e5 # mardi 16 juin 2026
mk = lambda x: {'exId': x, 'notes': '', 'sets': [{'w': 50, 'r': 8, 'rpe': '', 'type': 'n', 'done': True}] * 3}
def day(d): return time.strftime('%Y-%m-%d', time.gmtime((now - d * 24 * H) / 1000))
def state(lang='fr', **k):
    ws = [{'id': str(i), 'start': now - d * H, 'end': now - d * H + H, 'name': 's', 'notes': '', 'exercises': [mk('squat')]} for i, d in enumerate([26, 98, 170, 195, 220, 340])]
    it = {'ref': 'x', 'name': 'Poulet', 'g': 150, 'kcal': 250, 'p': 46, 'c': 0, 'f': 6, 'fib': 0}
    log = {day(d): [it, it] for d in range(0, 12) if d != 3}
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True, 'look': 'beast', 'sex': 'm'}, 'nutri': {'log': log, 'targets': {'kcal': 2500, 'p': 150, 'c': 300, 'f': 70, 'fib': 35}}, 'workouts': ws,
            'programs': [{'id': 'p', 'name': 'P', 'days': [{'id': a, 'name': a, 'items': [{'exId': 'squat', 'sets': 3, 'min': 8, 'max': 12}]} for a in 'abc']}], **k}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, w=393, motion='no-preference'):
            pg = b.new_context(viewport={'width': w, 'height': 852}, color_scheme='dark', timezone_id='Europe/Paris', service_workers='block', reduced_motion=motion).new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8889/'); pg.clock.run_for(3000); return pg
        def tap(pg, s): pg.locator(s).last.click(); pg.clock.run_for(900)
        sheet = lambda pg: pg.locator('.sheet-wrap.open').last
        get = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        close = lambda pg: tap(pg, '.sheet-wrap.open [data-a="closeSheet"]')
        pg = page(state())
        w, n = pg.locator('.gpill.fl.w'), pg.locator('.gpill.fl.n')
        ok(w.count() == 1 and n.count() == 1 and '🥗' in n.inner_text(), 'accueil : flamme et série nutrition')
        before = [w.locator('b').inner_text(), n.locator('b').inner_text()]; print(before)
        ok(before[1] == '3', 'nutrition : 3 jours d’affilée, le jour vide a cassé la série (2.7)')
        ok(w.locator('svg').evaluate('e => getComputedStyle(e).animationName') == 'flicker', 'flamme animée')
        w.click(); pg.clock.run_for(1200); s = sheet(pg)
        ok(s.locator('.fl-sparks i').count() == 7 and s.locator('.fl-num').inner_text() == before[0], 'étincelles, chiffre à la bonne valeur')
        ok(s.locator('[data-a="pauseNew"]').count() == 3, '3 sortes de pause')
        tap(pg, '[data-a="pauseNew"][data-k="vac"]'); ok(sheet(pg).locator('input.switch').is_checked(), 'vacances : nutrition en pause aussi')
        tap(pg, '[data-a="pauseGo"]'); st = get(pg)
        ok(len(st['pauses']) == 1 and st['pauses'][0]['to'] is None and st['pauses'][0]['n'] is True, 'pause enregistrée')
        s = sheet(pg); ok(s.locator('.fl-hero.paused').count() == 1 and s.locator('.fl-snow i').count() == 7 and '🌴' in s.locator('.pz-card').inner_text(), 'feuille en pause : neige et palmier')
        close(pg); ok('🌴' in w.inner_text() and '🌴' in n.inner_text() and '/' not in w.inner_text(), 'accueil : les deux en pause')
        frozen = w.locator('b').inner_text()
        pg.clock.fast_forward(10 * 24 * 3600 * 1000); pg.reload(); pg.clock.run_for(3000)
        ok(frozen == before[0] and pg.locator('.gpill.fl.w b').inner_text() == frozen, f'en pause et 10 jours plus tard : toujours {before[0]}')
        tap(pg, '.gpill.fl.w'); tap(pg, '[data-a="pauseEnd"]'); st = get(pg)
        ok(st['pauses'][0]['to'] is not None and sheet(pg).locator('.fl-hero.paused').count() == 0, 'reprendre')
        ok(int(sheet(pg).locator('.fl-hero b').inner_text()) >= int(frozen), 'après la reprise : rien de perdu')
        close(pg)
        # pause pour blessure : la nutrition continue
        pg = page(state()); tap(pg, '.gpill.fl.w'); tap(pg, '[data-a="pauseNew"][data-k="inj"]'); tap(pg, '[data-a="pauseLen"][data-k="7"]'); tap(pg, '[data-a="pauseGo"]')
        st = get(pg); ok(st['pauses'][0]['n'] is False and st['pauses'][0]['to'] - st['pauses'][0]['from'] == 7 * 24 * H, 'blessure 7 jours, nutrition non')
        close(pg); ok('🩹' in pg.locator('.gpill.fl.w').inner_text() and '🥗' in pg.locator('.gpill.fl.n').inner_text(), 'seule la flamme est en pause')
        # feuille nutrition
        tap(pg, '.gpill.fl.n'); x = sheet(pg).inner_text(); ok('affilée' in x and sheet(pg).locator('.fl-emo.salad').count() == 1, 'feuille nutrition')
        ok(sheet(pg).locator('.fl-days span').count() == 7 and sheet(pg).locator('.fl-days .on').count() == 6 and sheet(pg).locator('[data-a="nutGoal"]').count() == 0, '7 derniers jours : 6 notés, 1 vide')
        v1 = sheet(pg).locator('.fl-hero b').inner_text(); tap(pg, '[data-a="nutMode"][data-k="prot"]'); x = sheet(pg).inner_text()
        ok('90' in x and sheet(pg).locator('.fl-hero b').inner_text() == '0', 'mode protéines (2 × 46 g < 135 g) : 0')
        tap(pg, '[data-a="nutMode"][data-k="log"]'); close(pg)
        tap(pg, '.tabbar [data-tab="nutrition"]'); ok(pg.locator('.lt .gpill.fl.n').count() == 1, 'onglet Nutrition : la série est là')
        for lang in ['fr', 'en', 'it']:
            g = page(state(lang), 320); ok(g.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{lang} 320 px : accueil')
            tap(g, '.gpill.fl.w'); x = sheet(g).inner_text(); tap(g, '[data-a="pauseNew"][data-k="sick"]'); x += sheet(g).inner_text(); close(g); close(g); tap(g, '.gpill.fl.n'); x += sheet(g).inner_text()
            ok('undefined' not in x and ' pz' not in x and ' nk' not in x and sheet(g).locator('.sheet-body').evaluate('e => e.scrollWidth <= e.clientWidth'), f'{lang} 320 px : textes et largeur')
        r = page(state(), motion='reduce'); tap(r, '.gpill.fl.w'); ok(not r.locator('.fl-sparks').is_visible(), 'moins d’animations : pas d’étincelles')
        z = page({**state(), 'workouts': [], 'programs': [], 'nutri': {'log': {}}}); ok(z.locator('.gpill.fl').count() == 0, 'appli vide : rien')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
