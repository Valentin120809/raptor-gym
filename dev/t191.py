# 1.91 : quantités en grammes, cuillères, pièce, verre… (ajout, journal, saisie rapide, recette)
import os, subprocess, sys, json, time
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8893'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
bad = 0
def ok(c, m):
    global bad
    bad += not c; print('ok ' if c else 'KO ', m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        for w in (320, 393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, color_scheme='dark', service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', JSON.stringify({v: 1, welcomeSeen: true, reading: { shown: true, full: true, ok: true }, setupHide: true, settings: {lang: 'fr', sex: 'm'}, nutri: {log: {}}, workouts: []}));")
            pg.goto('http://localhost:8893/'); pg.wait_for_timeout(900)
            def tap(s): pg.locator(s).first.click(); pg.wait_for_timeout(450)
            log = lambda: list(pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1')).nutri.log").values())[0]
            tap('[data-tab="nutrition"]'); tap('[data-a="addFood"]')
            pg.fill('[data-in="foodSearch"]', 'mayonnaise'); pg.wait_for_timeout(400)
            pg.locator('[data-a="foodPick"]').filter(has_text='Mayonnaise').first.click(); pg.wait_for_timeout(500)
            opts = pg.locator('#fUnit option').all_inner_texts(); ok(opts[:3] == ['g', 'c. à café', 'c. à soupe'], f'{w} : unités {opts}')
            pg.select_option('#fUnit', 'tbsp'); pg.wait_for_timeout(200)
            ok(pg.input_value('#fGrams') == '1' and '14 g · 95 kcal' in pg.inner_text('#fRes'), f"{w} : 1 c. à soupe → {pg.inner_text('#fRes')}")
            tap('[data-a="foodCount"][data-n="2"]'); ok('28 g' in pg.inner_text('#fRes'), f'{w} : puce « 2 »')
            pg.screenshot(path=f'/tmp/t191-pick-{w}.png')
            tap('[data-a="foodAdd"]'); x = log()[-1]; ok((x['g'], x['un'], x['q']) == (28, 'tbsp', 2), f'{w} : enregistré {x["g"]} g')
            ok('2 c. à soupe · 28 g' in pg.inner_text('#main'), f'{w} : journal')
            # Modifier la quantité
            tap('[data-a="foodMenu"]'); pg.get_by_text('Modifier la quantité').click(); pg.wait_for_timeout(400)
            ok(pg.input_value('.alert-in') == '2' and pg.input_value('.alert-un') == 'tbsp', f'{w} : unité gardée')
            pg.select_option('.alert-un', 'tsp'); pg.fill('.alert-in', '3'); pg.screenshot(path=f'/tmp/t191-edit-{w}.png'); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(400)
            x = log()[-1]; ok((x['g'], x['un'], x['q']) == (14, 'tsp', 3) and abs(x['kcal'] - 95) < 2, f'{w} : 3 c. à café → {x["g"]} g, {x["kcal"]} kcal')
            # Unité retenue pour cet aliment
            tap('[data-a="addFood"]'); pg.fill('[data-in="foodSearch"]', 'mayonnaise'); pg.wait_for_timeout(400)
            pg.locator('[data-a="foodPick"]').filter(has_text='Mayonnaise').first.click(); pg.wait_for_timeout(500)
            ok(pg.input_value('#fUnit') == 'tbsp' and pg.input_value('#fGrams') == '2', f'{w} : dernière unité proposée')
            tap('[data-a="foodBack"]'); pg.fill('[data-in="foodSearch"]', ''); pg.wait_for_timeout(300); tap('[data-a="foodQuick"]')
            pg.fill('#qText', '1 grande cuillère de mayo, 2 cuillères à café de miel, 100 g de riz'); tap('[data-a="quickParse"]')
            u = [e.input_value() for e in pg.locator('.qrow select').all()]; ok(u == ['tbsp', 'tsp', 'g'], f'{w} : saisie rapide {u}')
            pg.locator('.qrow select').nth(2).select_option('bowl'); pg.wait_for_timeout(400)
            ok(pg.locator('.qrow input').nth(2).input_value() == '1' and '200 g' in pg.locator('.qrow').nth(2).inner_text(), f'{w} : riz → 1 bol')
            ok(pg.locator('.sheet-wrap.open .sheet-body').last.evaluate('e => e.scrollWidth <= e.clientWidth'), f'{w} : pas de débordement')
            pg.screenshot(path=f'/tmp/t191-quick-{w}.png')
            tap('[data-a="quickAdd"]'); ok([(x.get('un'), x['g']) for x in log()[-3:]] == [('tbsp', 14), ('tsp', 14), ('bowl', 200)], f'{w} : {[(x.get("un"), x["g"]) for x in log()[-3:]]}')
            # Recette
            tap('[data-a="addFood"]'); tap('[data-a="recNew"]'); pg.fill('#rcText', '2 cuillères à soupe de mayonnaise'); tap('[data-a="recParse"]')
            ok(pg.locator('.rec-sheet .qrow select').input_value() == 'tbsp', f'{w} : recette en cuillères')
            pg.locator('.rec-sheet .qrow input').fill('3'); pg.locator('.rec-sheet .qrow input').press('Tab'); pg.wait_for_timeout(400)
            ok('286 kcal' in pg.locator('.rec-sheet .qrow').inner_text(), f"{w} : 3 c. à soupe = {pg.locator('.rec-sheet .qrow').inner_text()!r}")
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
