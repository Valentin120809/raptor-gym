# Test de la 1.36 : python3 dev/t136.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Onglet Réglages, recherche par synonymes, muscle secondaire, Corps → exercices d'un muscle, fiche dans le menu ⋯,
# durée des séances, dose de whey, recettes (macros + frigo), thèmes de saison, rappels (.ics), défis entre amis.
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8776'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
now = int(time.time() * 1000)
day = lambda n: time.strftime('%Y-%m-%d', time.localtime((now - n * 864e5) / 1000))
prog = {'id': 'p1', 'name': 'Haut / Bas', 'days': [
    {'id': 'd1', 'name': 'Haut', 'items': [
        {'exId': 'bench_press', 'sets': 3, 'min': 6, 'max': 10, 'inc': 2.5, 'rest': None, 'ss': False},
        {'exId': 'cable_row_neutral', 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False},
        {'exId': 'rear_delt_machine', 'sets': 3, 'min': 12, 'max': 15, 'inc': 2.5, 'rest': None, 'ss': False}]},
    {'id': 'd2', 'name': 'Bas', 'items': [{'exId': 'squat', 'sets': 4, 'min': 5, 'max': 8, 'inc': 5, 'rest': None, 'ss': False}]}]}
wk = {'id': 'w1', 'name': 'Haut', 'programId': 'p1', 'start': now - 864e5, 'end': now - 864e5 + 3600e3, 'exercises': [
    {'exId': 'bench_press', 'sets': [{'w': 80, 'r': 8, 'done': True}, {'w': 80, 'r': 7, 'done': True}]}]}
state = {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'lastBackup': now, 'programs': [prog], 'workouts': [wk], 'custom': [], 'body': [],
         'nutri': {'profile': None, 'targets': {'kcal': 2600, 'p': 150, 'c': 300, 'f': 80, 'fib': 35}, 'log': {day(0): [{'name': 'Test', 'g': 100, 'kcal': 500, 'p': 20, 'c': 60, 'f': 15, 'fib': 3}]}, 'mySupps': ['whey', 'creatine'], 'ban': {'Thon au naturel': 'no'}},
         'settings': {'lang': 'fr', 'musList': True}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, accept_downloads=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8776/'); pg.wait_for_timeout(1200)
        main = lambda: pg.locator('#main').inner_text()
        top = lambda: pg.locator('.sheet-wrap.open').last
        close = lambda: (top().locator('.sheet-head [data-a="closeSheet"]').first.click(), pg.wait_for_timeout(450))
        def menu_pick(txt):
            pg.locator('.menu-wrap button', has_text=txt).first.click(); pg.wait_for_timeout(450)
        # Accueil : durée prévue
        ok('~' in main() and 'min' in main(), 'Accueil : durée prévue des séances')
        # Réglages
        pg.locator('[data-tab="settings"]').click(); pg.wait_for_timeout(500)
        ok('APPARENCE' in main().upper() and '2.' in main(), 'onglet Réglages affiché (menu des rubriques, 1.51)')
        pg.locator('#main [data-a="setOpen"][data-k="look"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="setTheme"][data-k="dark"]').click(); pg.wait_for_timeout(300)
        ok(pg.evaluate("document.documentElement.classList.contains('dark')"), 'thème sombre depuis l’onglet')
        ok(pg.locator('[data-a="setTheme"][data-k="dark"].on').count() == 1, 'la page Réglages se redessine')
        pg.locator('[data-a="seaTry"]').click(); pg.wait_for_timeout(300); menu_pick('Noël')
        ok(pg.evaluate("document.documentElement.dataset.season") == 'noel' and pg.locator('#season i').count() > 5, 'aperçu Noël : décor + flocons')
        pg.screenshot(path='/tmp/t136_noel.png')
        pg.locator('[data-a="seaTry"]').click(); pg.wait_for_timeout(300); menu_pick('Halloween')
        pg.screenshot(path='/tmp/t136_halloween.png')
        pg.locator('[data-a="setSeason"][data-k="off"]').click(); pg.wait_for_timeout(300)
        ok(pg.evaluate("document.documentElement.dataset.season") is None and pg.locator('#season').count() == 0, 'thème de saison désactivé')
        pg.locator('[data-a="setSeason"][data-k="auto"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="setTheme"][data-k="light"]').click(); pg.wait_for_timeout(300)
        # Rappels (rubrique Séance et minuteur depuis la 1.51)
        pg.locator('#main [data-a="setOpen"][data-k=""]').click(); pg.wait_for_timeout(300)
        pg.locator('#main [data-a="setOpen"][data-k="session"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="remindOpen"]').click(); pg.wait_for_timeout(500)
        pg.locator('.rm-day[data-i="5"]').click(); pg.wait_for_timeout(200)
        with pg.expect_download() as dl:
            top().locator('[data-a="rmMake"]').click()
        path = dl.value.path(); ics = open(path, encoding='utf-8').read()
        ok(ics.count('BEGIN:VEVENT') == 4 and 'RRULE:FREQ=WEEKLY;BYDAY=SA' in ics and 'TRIGGER:-PT15M' in ics, 'rappels : .ics avec 4 jours, répétition et alerte')
        pg.wait_for_timeout(500)
        ok('18:00' in main(), 'rappels : résumé dans Réglages')
        pg.screenshot(path='/tmp/t136_settings.png', full_page=True)
        # Recherche par synonymes + muscle secondaire
        pg.locator('[data-tab="workout"]').click(); pg.wait_for_timeout(400)
        pg.locator('[data-a="openLib"]').click(); pg.wait_for_timeout(500)
        srch = top().locator('input[type="search"]')
        srch.fill('pec fly à la machine'); pg.wait_for_timeout(300)
        first = top().locator('#exlist .row-title').first.inner_text()
        ok(first == 'Pec deck', f'« pec fly à la machine » → {first}')
        srch.fill('seated row'); pg.wait_for_timeout(300)
        ok('prise neutre' in top().locator('#exlist').inner_text(), '« seated row » trouve la prise neutre')
        srch.fill('reverse pec fly'); pg.wait_for_timeout(300)
        ok('Oiseau' in top().locator('#exlist .row-title').first.inner_text(), '« reverse pec fly » → oiseau machine')
        srch.fill(''); pg.wait_for_timeout(200)
        top().locator('[data-a="exMuscle"][data-k="traps"]').click(); pg.wait_for_timeout(400)
        lt = top().locator('#exlist').inner_text()
        ok('LE SOLLICITENT AUSSI' in lt.upper() and 'Oiseau' in lt, 'trapèzes : section « Le sollicitent aussi » avec l’oiseau')
        close()
        # Corps : toucher un muscle de la liste
        pg.locator('[data-tab="progress"]').click(); pg.wait_for_timeout(500)
        pg.locator('.mrow[data-k="delt_post"]').first.click(); pg.wait_for_timeout(600)
        st = top().inner_text()
        ok('Haut / Bas' in st and 'Oiseau' in st and '×1' in st, 'Corps → arrière d’épaule : exercices du programme (1.57 : coefficient ×1 au lieu de « principal »)')
        pg.screenshot(path='/tmp/t136_mus.png')
        close()
        ok(pg.locator('.wk-btns [data-a="musEx"]').count() == 1, 'bouton Exercices dans le panneau du muscle')
        pg.locator('[data-a="musAll"]').first.click(); pg.wait_for_timeout(500)
        ok(top().locator('[data-a="musEx"]').count() >= 20, 'Tous les exercices, muscle par muscle')
        close()
        # Défis
        pg.locator('[data-a="progSeg"][data-k="records"]').click(); pg.wait_for_timeout(400)
        pg.locator('[data-a="chOpen"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="chNew"]').click(); pg.wait_for_timeout(300); menu_pick('Meilleur record')
        pg.locator('.alert-in').fill('Valentin'); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(500)
        top().locator('input[type="search"]').fill('développé couché'); pg.wait_for_timeout(300)
        top().locator('#pklist [data-a="pkPick"][data-id="bench_press"]').click(); pg.wait_for_timeout(900)
        ctxt = ' '.join(pg.locator('.sheet-wrap.open').nth(i).inner_text() for i in range(pg.locator('.sheet-wrap.open').count()))
        ok('Record' in ctxt and '101,3' in ctxt, 'défi créé (1RM estimé Epley 80 × 8 = 101,3 kg)')
        code = pg.evaluate("""(async () => { const st = JSON.parse(localStorage.getItem('raptorgym.v1')); const c = st.challenges[0];
          const obj = { d: 1, id: c.id, ty: c.ty, ex: c.ex, w: 0, ws: c.ws, by: 'Valentin', n: 'Manon', v: 102.5, at: Date.now() };
          return 'RG0:' + btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, ''); })()""")
        pg.wait_for_timeout(300)
        for _ in range(4):
            if pg.locator('.sheet-wrap.open').count() == 0: break
            pg.keyboard.press('Escape'); pg.evaluate("document.querySelectorAll('.menu-wrap,.alert-wrap').forEach(x=>x.remove())")
            if pg.locator('.sheet-wrap.open').count(): close()
        pg.locator('[data-a="chOpen"]').click(); pg.wait_for_timeout(400)
        top().locator('[data-a="openImport"]').click(); pg.wait_for_timeout(400)
        pg.locator('#impTxt').fill('Regarde mon score ! ' + code)
        top().locator('[data-a="doImport"]').click(); pg.wait_for_timeout(900)
        dt = top().inner_text()
        ok('Manon' in dt and '102,5' in dt and 'mène' in dt, 'code reçu : score de Manon ajouté, elle mène')
        pg.screenshot(path='/tmp/t136_defi.png')
        while pg.locator('.sheet-wrap.open').count(): close()
        # Nutrition : whey + recettes
        pg.locator('[data-tab="nutrition"]').click(); pg.wait_for_timeout(500)
        pg.locator('[data-a="sdTick"][data-id="whey"]').click(); pg.wait_for_timeout(400)
        ok('Whey' in main() and '614' in main(), 'whey cochée : ligne au journal (500 + 114 kcal)')
        pg.locator('[data-a="sdDoseSet"][data-id="whey"]').click(); pg.wait_for_timeout(300)
        pg.locator('.alert-in').fill('40'); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(400)
        ok('652' in main(), 'dose 40 g : journal recalculé (500 + 152 kcal)')
        pg.locator('[data-a="sdTick"][data-id="whey"]').click(); pg.wait_for_timeout(400)
        ok('Whey' not in pg.locator('.group').nth(1).inner_text() and '500' in main(), 'whey décochée : ligne retirée')
        pg.locator('[data-a="recIdeas"]').click(); pg.wait_for_timeout(500)
        rt = top().inner_text()
        ok('Il te reste 2' in rt and 'kcal' in rt, 'recettes : macros qui restent')
        ok('1 recette cachée' in rt or 'recettes cachées' in rt, 'recettes avec le thon (évité) cachées')
        pg.screenshot(path='/tmp/t136_rx.png')
        top().locator('[data-a="rxOpen"]').first.click(); pg.wait_for_timeout(500)
        dt = top().inner_text()
        ok('INGRÉDIENTS' in dt.upper() and 'PRÉPARATION' in dt.upper(), 'fiche recette')
        pg.screenshot(path='/tmp/t136_rxd.png', full_page=False)
        top().locator('[data-a="rxLog"]').click(); pg.wait_for_timeout(600)
        ok(pg.locator('#main .group').nth(2).locator('.row').count() >= 2, 'recette ajoutée au journal')  # 1.37 : le bloc Eau est avant le journal
        pg.locator('[data-a="recIdeas"]').click(); pg.wait_for_timeout(400)
        top().locator('[data-a="rxMode"][data-k="fridge"]').click(); pg.wait_for_timeout(300)
        top().locator('[data-a="rxFridge"]').click(); pg.wait_for_timeout(400)
        for n in ['Galettes de riz', 'Beurre de cacahuète', 'Banane']:
            top().locator(f'[data-a="rxHave"][data-n="{n}"]').click(); pg.wait_for_timeout(150)
        close()
        ft = top().inner_text()
        ok('Galettes de riz, beurre de cacahuète' in ft and 'TU PEUX FAIRE (1)' in ft.upper(), 'frigo : 1 recette faisable')
        pg.screenshot(path='/tmp/t136_fridge.png')
        while pg.locator('.sheet-wrap.open').count(): close()
        # Séance : menu ⋯ → fiche
        pg.locator('[data-tab="workout"]').click(); pg.wait_for_timeout(400)
        pg.locator('[data-a="startDay"]').first.click(); pg.wait_for_timeout(700)
        pg.locator('[data-a="exMenu"]').first.click(); pg.wait_for_timeout(300); menu_pick('Voir la fiche')
        ok(pg.locator('.mv-card svg.mv-fig, .mv-card .m3-cv').count() == 1, 'menu ⋯ → fiche de l’exercice')
        close()
        ok(pg.locator('[data-a="exMenu"]').count() >= 3, 'la séance continue')
        for lang in ['en', 'it']:
            pg.locator('[data-tab="settings"]').click(); pg.wait_for_timeout(300)
            pg.locator('#main [data-a="setOpen"][data-k="device"]').click(); pg.wait_for_timeout(300)
            pg.locator(f'[data-a="setLang"][data-k="{lang}"]').click(); pg.wait_for_timeout(400)
            for tb in ['progress', 'nutrition', 'settings']:
                pg.locator(f'[data-tab="{tb}"]').click(); pg.wait_for_timeout(300)
            pg.locator('[data-a="recIdeas"]').count() or pg.locator('[data-tab="nutrition"]').click()
        ok(not errs, f'0 erreur JS {errs[:3]}')
        b.close()
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
