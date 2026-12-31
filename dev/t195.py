# 1.95 : les unités dépendent de l'aliment (tranche, rondelle, pot, carré…)
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8895'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
bad = 0
def ok(c, m):
    global bad
    bad += not c; print('ok ' if c else 'KO ', m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        pg = b.new_context(viewport={'width': 320, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        # une ancienne ligne « jambon en cuillères » (1.91) doit rester modifiable
        pg.add_init_script("if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', JSON.stringify({v: 1, welcomeSeen: true, reading: { shown: true, full: true, ok: true }, setupHide: true, settings: {lang: 'fr', sex: 'm'}, nutri: {log: {}}, workouts: []}));")
        pg.goto('http://localhost:8895/'); pg.wait_for_timeout(900)
        def tap(s): pg.locator(s).first.click(); pg.wait_for_timeout(450)
        log = lambda: list(pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1')).nutri.log").values())[0]
        def pick(q, name):
            tap('[data-a="addFood"]'); pg.fill('[data-in="foodSearch"]', q); pg.wait_for_timeout(400)
            pg.locator('[data-a="foodPick"]').filter(has_text=name).first.click(); pg.wait_for_timeout(500)
            return pg.locator('#fUnit option').all_inner_texts()
        tap('[data-tab="nutrition"]')
        for q, name, units in [('jambon de poulet', 'Jambon de poulet', ['g', 'tranche']), ('saucisson sec', 'Saucisson sec', ['g', 'rondelle']),
                               ('chocolat noir 70', 'Chocolat noir 70 %', ['g', 'carré']), ('yaourt nature', 'Yaourt nature', ['g', 'pot', 'c. à café', 'c. à soupe', 'bol'])]:
            o = pick(q, name); ok(o == units, f'{name} : {o}'); tap('[data-a="foodBack"]'); tap('[data-a="sheetClose"]') if pg.locator('[data-a="sheetClose"]').count() else pg.reload()
            pg.wait_for_timeout(600); tap('[data-tab="nutrition"]')
        pick('jambon de poulet', 'Jambon de poulet'); pg.select_option('#fUnit', 'slice'); pg.wait_for_timeout(200)
        tap('[data-a="foodCount"][data-n="3"]'); pg.screenshot(path='/tmp/t195-pick.png'); tap('[data-a="foodAdd"]')
        x = log()[-1]; ok((x['g'], x['un'], x['q']) == (120, 'slice', 3), f"3 tranches = {x['g']} g")
        ok('3 tranches · 120 g' in pg.inner_text('#main'), 'journal')
        pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('raptorgym.v1')); const l = Object.values(s.nutri.log)[0]; Object.assign(l[0], {un: 'tbsp', q: 8}); localStorage.setItem('raptorgym.v1', JSON.stringify(s)); })()")
        pg.reload(); pg.wait_for_timeout(900); tap('[data-tab="nutrition"]'); tap('[data-a="foodMenu"]'); pg.get_by_text('Modifier la quantité').click(); pg.wait_for_timeout(400)
        ok((pg.input_value('.alert-in'), pg.input_value('.alert-un')) == ('8', 'tbsp'), 'ancienne unité gardée à la modification')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
