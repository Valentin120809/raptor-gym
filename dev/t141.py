# Test de la 1.41 : python3 dev/t141.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Marques de compléments par prix (fiche du guide + résultat du questionnaire), version affichée, 3 photos d'exercices en plus, 3 langues.
import json, os, re, subprocess, time, sys
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8781'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
NOW = int(time.mktime((2026, 12, 12, 12, 0, 0, 0, 0, -1)) * 1000)
def state(lang):
    return {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'lastBackup': NOW, 'recapSeen': NOW, 'programs': [], 'workouts': [], 'custom': [], 'body': [],
            'suppA': {'goals': ['muscle'], 'minor': False, 'sex': 'm', 'prot': 'yes', 'diet': 'omni', 'budget': 0, 'health': []},
            'nutri': {'profile': {'sex': 'm', 'birth': '2000-08-12', 'height': 178, 'weight': 70, 'activity': 1.55}, 'targets': {'kcal': 2600, 'p': 150, 'c': 300, 'f': 80, 'fib': 35}, 'log': {}},
            'settings': {'lang': lang, 'form': False, 'mch': False, 'gear': ['gym'], 'gearAsked': True}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang, title, brand_word in [('fr', 'Marques reconnues', 'Marques :'), ('en', 'Trusted brands', 'Brands:'), ('it', 'Marche affidabili', 'Marche:')]:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(m.text))
            pg.route('https://raw.githubusercontent.com/**', lambda r: r.fulfill(status=200, content_type='image/jpeg', body=b''))
            pg.clock.set_fixed_time(NOW / 1000)
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8781/'); pg.wait_for_timeout(1500)
            top = lambda: pg.locator('.sheet-wrap.open').last
            pg.locator('[data-tab="nutrition"]').first.click(); pg.wait_for_timeout(500)
            # Guide → Whey : 6 marques rangées petit prix → haut de gamme
            pg.locator('#main [data-a="suppGuide"]').first.click(); pg.wait_for_timeout(500)
            top().locator('[data-a="suppOpen"][data-id="whey"]').first.click(); pg.wait_for_timeout(500)
            txt = top().inner_text()
            ok(title in txt, f'{lang} : section des marques dans la fiche Whey')
            rows = top().locator('.br-row')
            ok(rows.count() == 6, f'{lang} : 6 marques de whey ({rows.count()})')
            lv = [rows.nth(i).locator('.br-lv').get_attribute('class').split()[-1] for i in range(rows.count())]
            ok(lv == sorted(lv, key=['br-eco', 'br-mid', 'br-top'].index), f'{lang} : rangées du moins cher au plus cher {lv}')
            ok('MyProtein' in txt and 'Nutri&Co' in txt, f'{lang} : MyProtein et Nutri&Co présents')
            if lang == 'fr':
                top().screenshot(path='/tmp/t141_whey.png')
            # Complément sans marques (BCAA) : pas de section
            top().locator('[data-a="closeSheet"]').last.click(); pg.wait_for_timeout(450)
            top().locator('[data-a="suppOpen"][data-id="bcaa"]').first.click(); pg.wait_for_timeout(450)
            ok(title not in top().inner_text(), f'{lang} : pas de marques pour les BCAA (inutiles)')
            top().locator('[data-a="closeSheet"]').last.click(); pg.wait_for_timeout(450)
            top().locator('[data-a="closeSheet"]').last.click(); pg.wait_for_timeout(450)
            # Résultat du questionnaire : ligne « Marques : … » sous la créatine
            pg.locator('#main [data-a="suppResult"]').first.click(); pg.wait_for_timeout(700)
            crea = top().locator('[data-a="suppOpen"][data-id="creatine"]').first
            ok(crea.count() == 1 and brand_word in crea.inner_text() and 'Decathlon' in crea.inner_text(), f'{lang} : marques sous la créatine dans le résultat')
            if lang == 'fr':
                top().screenshot(path='/tmp/t141_res.png')
            top().locator('[data-a="closeSheet"]').last.click(); pg.wait_for_timeout(450)
            # Version
            pg.locator('[data-tab="settings"]').first.click(); pg.wait_for_timeout(500)
            pg.locator('#main [data-a="setOpen"][data-k="about"]').click(); pg.wait_for_timeout(400)  # 1.51 : rubriques
            ok(re.search(r'1\.(4[1-9]|[5-9]\d)|2\.\d', pg.locator('#main').inner_text()) is not None, f'{lang} : version 1.41 ou plus dans À propos')
            ok(not errs, f'{lang} : 0 erreur JS {errs[:3]}')
            ctx.close()
        # Photos ajoutées
        ctx = b.new_context(); pg = ctx.new_page(); pg.goto('http://localhost:8781/'); pg.wait_for_timeout(800)
        r = pg.evaluate("import('./js/exphotos.js').then(m => [Object.keys(m.EXP).length, m.EXP.lateral_raise_uni, m.EXP.cable_curl_uni, m.EXP.pushdown_uni])")
        ok(r == [203, 'One-Arm_Side_Laterals', 'Standing_One-Arm_Cable_Curl', 'Cable_One_Arm_Tricep_Extension'], f'photos : {r}')
        sw = pg.evaluate("fetch('./sw.js').then(r => r.text())")
        ok(int(re.search(r"raptor-gym-v(\d+)", sw).group(1)) >= 47 and "js/brands.js" in sw, 'sw.js : cache v47 et brands.js listé')
        b.close()
finally:
    srv.terminate()
print('\nTOUT EST VERT' if not bad else f'\n{len(bad)} ÉCHEC(S)')
sys.exit(1 if bad else 0)
