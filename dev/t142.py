# Test de la 1.42 : python3 dev/t142.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Fréquence des compléments, Tasty Crousty, seated row pronation, tirage archer, boutons YouTube / TikTok, 3 langues.
import json, os, subprocess, time, sys
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8782'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
NOW = int(time.mktime((2026, 12, 12, 12, 0, 0, 0, 0, -1)) * 1000)  # samedi
def state(lang):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'lastBackup': NOW, 'recapSeen': NOW, 'programs': [], 'workouts': [], 'custom': [], 'body': [],
            'nutri': {'profile': {'sex': 'm', 'birth': '2000-08-12', 'height': 178, 'weight': 70, 'activity': 1.55}, 'targets': {'kcal': 2600, 'p': 150, 'c': 300, 'f': 80, 'fib': 35},
                      'log': {}, 'mySupps': ['vitd', 'creatine'], 'supF': {'vitd': 'w1'}, 'suppTaken': {'2026-12-07': ['vitd']}},
            'settings': {'lang': lang, 'form': False, 'mch': False, 'gear': ['gym'], 'gearAsked': True}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang, done, once, est in [('fr', 'Déjà pris cette semaine (lundi)', '1 × par semaine', 'estimé'), ('en', 'Already taken this week (Monday)', 'Once a week', 'estimate'), ('it', 'Già preso questa settimana (lunedì)', '1 × a settimana', 'stima')]:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(m.text))
            pg.clock.set_fixed_time(NOW / 1000)
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8782/'); pg.wait_for_timeout(1500)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1')).nutri")
            top = lambda: pg.locator('.sheet-wrap.open').last
            pg.locator('[data-tab="nutrition"]').first.click(); pg.wait_for_timeout(600)
            vit = pg.locator('#main .sd-row').filter(has=pg.locator('[data-id="vitd"]'))
            ok(done in vit.inner_text() and 'sd-done' in vit.get_attribute('class'), f'{lang} : vitamine D grisée, déjà prise lundi')
            if lang == 'fr': vit.locator('xpath=..').screenshot(path='/tmp/t142_supps.png')
            # Cocher quand même puis décocher
            vit.locator('.sd-hit').click(); pg.wait_for_timeout(300)
            ok(st()['suppTaken'].get('2026-12-12') == ['vitd'] and '1/1' in vit.inner_text(), f'{lang} : cochée aujourd’hui → 1/1')
            vit.locator('.sd-hit').click(); pg.wait_for_timeout(300)
            # Réglage de la fréquence
            pg.locator('#main [data-a="sdEdit"]').click(); pg.wait_for_timeout(500)
            cap = top().locator('[data-a="sdFreq"][data-id="vitd"]')
            ok(cap.inner_text().strip() == once, f'{lang} : bouton de fréquence « {cap.inner_text()} »')
            if lang == 'fr': top().screenshot(path='/tmp/t142_edit.png')
            top().locator('[data-a="sdFreq"][data-id="creatine"]').click(); pg.wait_for_timeout(500)
            ok(pg.locator('.menu-wrap button').count() >= 5, f'{lang} : 5 choix de fréquence')
            pg.locator('.menu-wrap button').nth(2).click(); pg.wait_for_timeout(500)
            ok(st()['supF'].get('creatine') == 'w2', f'{lang} : créatine 2 × par semaine enregistrée')
            top().locator('[data-a="sdFreq"][data-id="creatine"]').click(); pg.wait_for_timeout(500)
            pg.locator('.menu-wrap button').nth(0).click(); pg.wait_for_timeout(500)
            ok('creatine' not in st()['supF'], f'{lang} : retour à chaque jour')
            top().locator('[data-a="closeSheet"]').last.click(); pg.wait_for_timeout(500)
            # Tasty Crousty
            pg.locator('#main [data-a="addFood"]').first.click(); pg.wait_for_timeout(600)
            top().locator('.ff-chip', has_text='Tasty Crousty').click(); pg.wait_for_timeout(600)
            ok(top().locator('.seg').count() == 0, f'{lang} : pas de sélecteur de formule')
            top().locator('[data-a="ffPick"][data-k="main"]').click(); pg.wait_for_timeout(400)
            ok(top().locator('[data-a="ffSet"]').count() >= 6, f'{lang} : 6 barquettes')
            top().locator('[data-a="ffSet"]', has_text='Original mixte').click(); pg.wait_for_timeout(400)
            ok('1' in top().inner_text() and '500 kcal' in top().inner_text().replace(' ', '').replace('\xa0', '').replace('1 ', '1').replace(',', ''), f'{lang} : total 1500 kcal')
            if lang == 'fr': top().screenshot(path='/tmp/t142_tasty.png')
            top().locator('[data-a="ffAdd"]').click(); pg.wait_for_timeout(700)
            it = st()['log']['2026-12-12'][-1]
            ok(it['kcal'] == 1500 and it['p'] == 55 and len(it.get('mi', [])) == 24 and est in it['name'], f'{lang} : ajouté au journal avec micronutriments ({it["name"]})')
            ok(not errs, f'{lang} : 0 erreur JS {errs[:3]}')
            ctx.close()
        ctx = b.new_context(); pg = ctx.new_page(); pg.goto('http://localhost:8782/'); pg.wait_for_timeout(1000)
        r = pg.evaluate("""Promise.all([import('./js/data.js'), import('./js/move.js')]).then(([d, m]) => ['machine_row_pron', 'archer_pull'].map(id => { const e = d.EXERCISES.find(x => x.id === id); return e && [e.name.fr, e.primaryMuscles, e.secondaryMuscles, m.moveOf(e)] }))""")
        print(r)
        ok(all(r) and r[0][1] == ['rhomboides', 'traps'] and r[1][1] == ['delt_post'], 'les 2 nouveaux exercices et leurs muscles')
        sw = pg.evaluate("fetch('./sw.js').then(r => r.text())")
        ok(int(__import__('re').search(r"raptor-gym-v(\d+)", sw).group(1)) >= 48, 'sw.js : cache v48 ou plus')
        b.close()
finally:
    srv.terminate()
print('\nTOUT EST VERT' if not bad else f'\n{len(bad)} ÉCHEC(S)')
sys.exit(1 if bad else 0)
