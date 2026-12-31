# Test de la 1.37 : python3 dev/t137.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Saisons (bandeau animé, halo, calendrier de l'Avent, défi du mois), forme du jour, récupération, statistiques, régularité,
# semaine en anneaux, eau, import Strong / Hevy, réglages, 3 langues. Date figée au 12 déc. 2026 (Noël).
import json, os, re, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8777'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
NOW = int(time.mktime((2026, 12, 12, 12, 0, 0, 0, 0, -1)) * 1000)
day = lambda n: time.strftime('%Y-%m-%d', time.localtime((NOW - n * 864e5) / 1000))
def wk(i, h, ex):
    return {'id': 'w%d' % i, 'name': 'Séance %d' % i, 'start': NOW - h * 36e5, 'end': NOW - h * 36e5 + 3600e3,
            'exercises': [{'exId': e, 'sets': [{'w': 60, 'r': 10, 'done': True, 'type': 'n'}] * 4} for e in ex]}
ws = [wk(i, i * 40 + 20, ['bench_press', 'squat'] if i % 2 else ['deadlift', 'db_curl']) for i in range(30)]
game = {'v': 2, 'name': 'Val', 'sex': 'm', 'eq': {'bg': 'bg_gym'}, 'owned': [], 'coins': 100, 'xp': 0, 'chests': 0, 'box': {'w': 0, 's': 0, 'g': 0}, 'pep': 0,
        'claimed': {}, 'wk': {'ws': 0, 'ids': []}, 'lvlSeen': 1, 'dinos': [], 'pet': '', 'feats': {}, 'featN': 0, 'pullN': 0}
state = {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'lastBackup': NOW, 'recapSeen': NOW, 'programs': [], 'workouts': ws, 'custom': [], 'body': [], 'game': game,
         'mch': {'m': '2026-12', 'target': 6, 'claimed': False},
         'nutri': {'profile': None, 'targets': {'kcal': 2600, 'p': 150, 'c': 300, 'f': 80, 'fib': 35}, 'log': {day(i): [{'name': 'Test', 'g': 100, 'kcal': 2000 + 200 * i, 'p': 20, 'c': 60, 'f': 15, 'fib': 3}] for i in range(3)}},
         'settings': {'lang': 'fr'}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.clock.set_fixed_time(NOW / 1000)
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8777/'); pg.wait_for_timeout(1500)
        st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        main = lambda: pg.locator('#main').inner_text()
        top = lambda: pg.locator('.sheet-wrap.open').last
        close = lambda: (top().locator('.sheet-head [data-a="closeSheet"]').first.click(), pg.wait_for_timeout(450))
        # Accueil : bandeau de Noël, halo, guirlande
        ok(pg.locator('.sb.sb-noel').count() == 1 and 'Noël dans 13 jours' in main(), 'bandeau de Noël avec compte à rebours')
        ok(pg.locator('.sb-scene .bulb').count() > 10 and pg.locator('.sb-scene .sf').count() > 20, 'scène animée (guirlande du sapin, neige)')
        ok(pg.evaluate("document.documentElement.dataset.halo") == '1' and pg.locator('#halo').count() == 1, 'halo de couleur')
        ok(pg.evaluate("getComputedStyle(document.querySelector('.tabbar'), '::before').content") != 'none', 'guirlande sur la barre d’onglets')
        pg.screenshot(path='/tmp/t137_home.png')
        # Calendrier de l'Avent
        pg.locator('[data-a="adventOpen"]').click(); pg.wait_for_timeout(500)
        ok(top().locator('.adv').count() == 24 and top().locator('.adv.now').count() == 1, 'calendrier : 24 cases, celle du jour en avant')
        pg.screenshot(path='/tmp/t137_advent.png')
        c0 = st()['game']['coins']
        top().locator('.adv.now').click(force=True); pg.wait_for_timeout(900)
        s = st(); ok(12 in s['advent']['open'] and s['game']['coins'] == c0 + 20 and s['game']['box']['w'] == 1, 'case 12 ouverte : griffes + coffre en bois')
        top().locator('.adv[data-d="3"]').click(); pg.wait_for_timeout(900)
        ok(3 in st()['advent']['open'], 'case ratée (3) rattrapée')
        top().locator('.adv[data-d="20"]').click(force=True); pg.wait_for_timeout(600)
        ok(20 not in st()['advent']['open'], 'case future (20) fermée')
        close()
        # Défi du mois
        ok(pg.locator('.sb-ch.win').count() == 1, 'défi du mois réussi (6 séances) → bouton Récupérer')
        pg.locator('[data-a="mchOpen"]').first.click(force=True); pg.wait_for_timeout(500)
        pg.screenshot(path='/tmp/t137_mch.png')
        top().locator('[data-a="mchClaim"]').click(); pg.wait_for_timeout(700)
        s = st(); ok(s['mch']['claimed'] and s['game']['box']['g'] == 1, 'récompense du défi : coffre en or (décembre)')
        close()
        # Forme du jour
        pg.locator('[data-a="formOpen"]').first.click(); pg.wait_for_timeout(400)
        for k, i in (('s', 2), ('e', 3), ('c', 2)):
            top().locator(f'.fq[data-k="{k}"][data-i="{i}"]').click(); pg.wait_for_timeout(200)
        ok(top().locator('.fg-res').count() == 1, 'forme : score affiché avant d’enregistrer')
        pg.screenshot(path='/tmp/t137_form.png')
        top().locator('[data-a="formSave"]').click(); pg.wait_for_timeout(500)
        f = st()['form'][day(0)]; ok(f['v'] == 36 + 28 + 19, f'forme enregistrée (score {f["v"]})')
        ok(pg.locator('.fg-card').count() == 1 and 'Bonne forme' in main(), 'carte « Forme du jour » sur l’Accueil')
        pg.screenshot(path='/tmp/t137_formcard.png')
        # Corps : récupération, statistiques, régularité
        pg.locator('[data-tab="progress"]').click(); pg.wait_for_timeout(500)
        pg.locator('[data-a="wkView"][data-k="rec"]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('.rec-row').count() >= 2, 'récupération par muscle')
        pg.locator('[data-a="progSeg"][data-k="history"]').click(); pg.wait_for_timeout(400)
        pg.locator('[data-a="statsOpen"]').click(); pg.wait_for_timeout(500)
        ok(top().locator('.stt').count() == 6 and top().locator('.chart-svg rect').count() == 12, 'statistiques : 6 tuiles + 12 semaines')
        top().locator('[data-a="stPer"][data-k="1y"]').click(); pg.wait_for_timeout(300)
        top().locator('[data-a="stMet"][data-k="vol"]').click(); pg.wait_for_timeout(300)
        ok(top().locator('.chart-svg rect').count() == 12 and 'kg' in top().inner_text(), 'statistiques : 1 an, tonnage')
        pg.screenshot(path='/tmp/t137_stats.png'); close()
        pg.locator('[data-a="regOpen"]').click(); pg.wait_for_timeout(500)
        ok(top().locator('.ym').count() == 12 and top().locator('.ym-d.has').count() >= 20, 'régularité : 12 derniers mois')
        pg.screenshot(path='/tmp/t137_reg.png'); close()
        # Nutrition : anneaux + eau
        pg.locator('[data-tab="nutrition"]').click(); pg.wait_for_timeout(500)
        ok(pg.locator('.wr').count() == 7, 'semaine en anneaux')
        pg.locator(f'.wr[data-k="{day(1)}"]').click(); pg.wait_for_timeout(300)
        ok('Hier' in pg.locator('.day-nav').inner_text(), 'toucher un anneau → ce jour-là')
        pg.locator(f'.wr[data-k="{day(0)}"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="waterAdd"][data-k="250"]').click(); pg.wait_for_timeout(200)
        pg.locator('[data-a="waterAdd"][data-k="250"]').click(); pg.wait_for_timeout(200)
        ok(st()['nutri']['water'][day(0)] == 500 and pg.locator('.wt-cups i.on').count() == 2, 'eau : +250 ml ×2')
        pg.locator('[data-a="waterGoalSet"]').click(); pg.wait_for_timeout(300)
        pg.locator('.alert-in').fill('3'); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(300)
        ok(st()['nutri']['waterGoal'] == 3000 and '/ 3 L' in main(), 'eau : objectif perso 3 L')
        pg.screenshot(path='/tmp/t137_nut.png')
        # Import Strong puis Hevy
        pg.locator('[data-tab="settings"]').click(); pg.wait_for_timeout(400)
        pg.locator('#main [data-a="setOpen"][data-k="data"]').click(); pg.wait_for_timeout(300)
        n0 = len(st()['workouts'])
        pg.locator('input[data-c="importCsv"]').set_input_files(os.path.join(root, 'dev/fixtures/strong.csv')); pg.wait_for_timeout(700)
        txt = top().inner_text()
        ok('Strong' in txt and 'Développé couché' in txt and 'Nouvel exercice perso' in txt, 'import Strong : aperçu et correspondances')
        pg.screenshot(path='/tmp/t137_imp.png')
        top().locator('[data-a="impGo"]').click(); pg.wait_for_timeout(500)
        s = st(); new = [w for w in s['workouts'] if w.get('imported') == 'Strong']
        push = [w for w in new if w['name'] == 'Push day'][0]
        ok(len(new) == 2 and push['exercises'][0]['exId'] == 'bench_press' and push['exercises'][0]['sets'][0]['type'] == 'w' and push['end'] - push['start'] == 65 * 60000, 'import Strong : 2 séances, développé couché, échauffement, durée')
        ok(any(c['name']['fr'].startswith('Zottman') for c in s['custom']) and not any('Running' in c['name']['fr'] for c in s['custom']), 'import Strong : exercice perso créé, cardio ignoré')
        pg.locator('input[data-c="importCsv"]').set_input_files(os.path.join(root, 'dev/fixtures/strong.csv')); pg.wait_for_timeout(700)
        ok('déjà présentes' in top().inner_text(), 'réimport : doublons ignorés'); close()
        pg.locator('input[data-c="importCsv"]').set_input_files(os.path.join(root, 'dev/fixtures/hevy.csv')); pg.wait_for_timeout(700)
        top().locator('[data-a="impGo"]').click(); pg.wait_for_timeout(500)
        hv = [w for w in st()['workouts'] if w.get('imported') == 'Hevy']
        ok(len(hv) == 1 and hv[0]['exercises'][0]['exId'] == 'lat_pulldown' and hv[0]['exercises'][0]['sets'][0]['type'] == 'w', 'import Hevy : tirage vertical + échauffement')
        # Réglages
        pg.locator('[data-tab="settings"]').click(); pg.wait_for_timeout(300)  # 1.51 : retour au menu des rubriques
        ok(re.search(r'1\.(3[7-9]|[4-9]\d)|[2-9]\.\d', main()) is not None, 'version 1.37 ou plus')
        pg.locator('#main [data-a="setOpen"][data-k="look"]').click(); pg.wait_for_timeout(300)
        pg.locator('input[data-c="setSeaBanner"]').uncheck(); pg.wait_for_timeout(200)
        pg.locator('input[data-c="setHalo"]').uncheck(); pg.wait_for_timeout(200)
        ok(pg.locator('#halo').count() == 0, 'halo désactivé')
        pg.locator('[data-tab="workout"]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('.sb').count() == 0 and pg.locator('.mch-card').count() == 1, 'sans bandeau : défi du mois en petite carte')
        pg.locator('[data-tab="settings"]').click(); pg.wait_for_timeout(300)
        pg.locator('#main [data-a="setOpen"][data-k="look"]').click(); pg.wait_for_timeout(300)
        pg.locator('input[data-c="setSeaBanner"]').check(); pg.locator('input[data-c="setHalo"]').check(); pg.wait_for_timeout(200)
        # Tous les thèmes de saison (aperçu)
        for i in range(1, 10):
            pg.locator('[data-a="seaTry"]').click(); pg.wait_for_timeout(300)
            pg.locator('.menu-wrap button').nth(i).click(); pg.wait_for_timeout(300)
            pg.locator('[data-tab="workout"]').click(); pg.wait_for_timeout(500)
            ok(pg.locator('.sb .sb-scene').count() == 1, 'aperçu du thème %d' % i)
            pg.locator('[data-tab="settings"]').click(); pg.wait_for_timeout(300)
            pg.locator('#main [data-a="setOpen"][data-k="look"]').click(); pg.wait_for_timeout(300)
        # 3 langues, tous les onglets
        for lg in ('en', 'it', 'fr'):
            pg.locator('[data-tab="settings"]').click(); pg.wait_for_timeout(300)
            pg.locator('#main [data-a="setOpen"][data-k="device"]').click(); pg.wait_for_timeout(300)
            pg.locator(f'[data-a="setLang"][data-k="{lg}"]').click(); pg.wait_for_timeout(300)
            for tb in ('workout', 'progress', 'nutrition', 'settings'):  # Avatar : déjà couvert par smoke.py (feuille de niveau qui s'ouvre)
                pg.locator(f'[data-tab="{tb}"]').click(); pg.wait_for_timeout(350)
            ok(True, 'langue ' + lg)
        ok(not errs, 'aucune erreur JS ' + str(errs[:3]))
        b.close()
finally:
    srv.kill()
print('\n' + ('TOUT EST BON' if not bad else f'{len(bad)} échec(s) : ' + ' | '.join(bad)))
