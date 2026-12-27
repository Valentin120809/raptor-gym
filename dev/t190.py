# 1.90 : régularité dans la flamme (12 mois en grand), calendrier, onglets de Corps, barre du bas, haut de l'appli
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 't189.py')).read().split("try:\n    with")[0].replace('8889', '8892').replace('# 1.89', '#'))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, w=393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, color_scheme='dark', timezone_id='Europe/Paris', service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8892/'); pg.clock.run_for(3000); return pg
        def tap(pg, s): pg.locator(s).last.click(); pg.clock.run_for(900)
        sheet = lambda pg: pg.locator('.sheet-wrap.open').last
        for w in (320, 393):
            pg = page(state(), w)
            box = pg.locator('.tabbar').bounding_box(); ok(round(852 - box['y'] - box['height']) == 10 and round(box['x']) == 21, f'{w} : barre du bas à 21 px des bords')
            tap(pg, '.gpill.fl.w'); s = sheet(pg)
            ok(s.locator('.ym').count() == 12 and s.locator('.ym-d.has').count() == 6, f'{w} : flamme → 12 mois, 6 jours de séance')
            ok(s.locator('.reg-strip > div').count() == 4 and s.locator('.fl-num').count() == 1 and s.locator('.stat').count() == 0, f'{w} : 5 chiffres en petit, sans cases')
            cell = s.locator('.ym-d').first.bounding_box()['width']; ok(cell >= 11, f'{w} : cases de {cell:.1f} px (avant : environ 5)')
            ok(s.locator('.sheet-body').evaluate('e => e.scrollWidth <= e.clientWidth'), f'{w} : pas de débordement')
            tap(pg, '.sheet-wrap.open .ym-d.has'); ok(sheet(pg).locator('[data-a="editWorkout"]').count() == 1, f'{w} : toucher un jour ouvre la séance')
        pg = page(state()); tap(pg, '.gpill.fl.n'); ok(sheet(pg).locator('.ym').count() == 12 and sheet(pg).locator('.ym-d.has').count() == 11, 'nutrition : 12 mois aussi')
        pg = page(state()); tap(pg, '.tabbar [data-tab="progress"]')
        a = pg.locator('.pg-seg').bounding_box(); c = pg.locator('.wk-seg').bounding_box(); gap = c['y'] - a['y'] - a['height']; ok(8 <= gap <= 26, f'Corps : {gap:.0f} px entre les deux bandes')
        ok(pg.locator('.wk-pad').evaluate("e => getComputedStyle(e, '::before').height") == '1px', 'barre fine entre les deux')
        tap(pg, '[data-a="progSeg"][data-k="history"]')
        h = pg.locator('.cal-head').bounding_box(); d = pg.locator('.cal-wd').first; top = d.bounding_box()['y'] + float(d.evaluate('e => parseFloat(getComputedStyle(e).paddingTop)')); ok(top - h['y'] - h['height'] >= 10, 'calendrier : air au-dessus des jours')
        tap(pg, '[data-a="regOpen"]'); ok(sheet(pg).locator('.ym').count() == 12, 'Historique → Régularité : même page')
        ok('transparent' in pg.locator('#halo').evaluate('e => getComputedStyle(e).maskImage') or 'rgba(0, 0, 0, 0)' in pg.locator('#halo').evaluate('e => getComputedStyle(e).maskImage'), 'haut : le décor part de la couleur du fond')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
