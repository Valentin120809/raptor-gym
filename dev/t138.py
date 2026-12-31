# Test de la 1.38 : python3 dev/t138.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# IA (réglages, test de clé, repas décrit, étiquette, coach) avec des réponses simulées, recherche Open Food Facts simulée,
# photos d'exercices, niveaux de force, récupération sur le corps, séance « prête », Ton année, minuteur d'intervalles,
# tendance du poids, masse grasse, liste de courses, image de partage, sauvegarde sans clé, 3 langues. Date figée au 12 déc. 2026.
import json, os, re, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8778'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
NOW = int(time.mktime((2026, 12, 12, 12, 0, 0, 0, 0, -1)) * 1000)
def wk(i, h, ex, w=60):
    return {'id': 'w%d' % i, 'name': 'Séance %d' % i, 'start': NOW - h * 36e5, 'end': NOW - h * 36e5 + 3600e3,
            'exercises': [{'exId': e, 'sets': [{'w': w + i, 'r': 8, 'done': True, 'type': 'n'}] * 4} for e in ex]}
ws = [wk(i, 10 + (29 - i) * 72, ['bench_press', 'squat'] if i % 2 else ['deadlift', 'barbell_row']) for i in range(30)]
prog = {'id': 'p1', 'name': 'Mon programme', 'days': [{'id': 'd1', 'name': 'Haut', 'items': [{'exId': 'bench_press', 'sets': 3, 'min': 6, 'max': 10}, {'exId': 'barbell_row', 'sets': 3, 'min': 8, 'max': 12}]}]}
body = [{'id': 'b%d' % i, 'ts': NOW - (30 - i * 5) * 864e5, 'w': 72 - i * 0.3, 'waist': 80, 'neck': 37, 'chest': '', 'arm': '', 'thigh': ''} for i in range(7)]
state = {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'lastBackup': NOW, 'recapSeen': NOW, 'programs': [prog], 'workouts': ws, 'custom': [], 'body': body,
         'nutri': {'profile': {'sex': 'm', 'birth': '2009-08-12', 'height': 178, 'weight': 70, 'activity': 1.55, 'goal': 'lose', 'rate': 0.5}, 'targets': {'kcal': 2600, 'p': 150, 'c': 300, 'f': 80, 'fib': 35}, 'log': {}},
         'settings': {'lang': 'fr', 'form': False, 'mch': False}}
MEAL = {'items': [{'name': 'Pâtes bolognaise', 'g': 350, 'kcal': 520, 'p': 24, 'c': 70, 'f': 15, 'fib': 5, 'ref': -1}, {'name': 'Pomme', 'g': 150, 'kcal': 80, 'p': 0.4, 'c': 18, 'f': 0.3, 'fib': 3, 'ref': 0}], 'note': 'Portion estimée.'}
LAB = {'name': 'Skyr nature', 'brand': 'Siggi', 'per100': {'kcal': 63, 'p': 11, 'c': 4, 'f': 0.2, 'fib': 0}, 'serving': 150}
OFF = {'products': [{'code': '3033490004743', 'product_name': 'Skyr nature', 'brands': 'Danone', 'nutriments': {'energy-kcal_100g': 59, 'proteins_100g': 10, 'carbohydrates_100g': 4, 'fat_100g': 0.2, 'fiber_100g': 0}, 'serving_quantity': 150}]}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
calls = []
EMPTY = [0]
def ai_route(route):
    req = route.request
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST'})
    body = json.loads(req.post_data or '{}'); calls.append(body)
    msgs = json.dumps(body.get('messages'))
    if EMPTY[0] > 0:  # 1.38.1 : réponse vide (réflexion qui a tout consommé)
        EMPTY[0] -= 1
        return route.fulfill(status=200, headers={'access-control-allow-origin': '*', 'content-type': 'application/json'}, body=json.dumps({'choices': [{'finish_reason': 'length', 'message': {'content': None}}]}))
    if 'single word OK' in msgs: content = 'OK'
    elif 'nutrition facts label' in msgs: content = json.dumps(LAB)
    elif 'Raptor Coach' in msgs: content = 'Bonne séance ! **Ajoute 2,5 kg** la prochaine fois.'
    else: content = '```json\n' + json.dumps(MEAL) + '\n```'
    route.fulfill(status=200, headers={'access-control-allow-origin': '*', 'content-type': 'application/json'}, body=json.dumps({'choices': [{'message': {'content': content}}]}))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, accept_downloads=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(m.text))
        pg.route('https://openrouter.ai/**', ai_route)
        pg.route('https://world.openfoodfacts.org/**', lambda r: r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'content-type': 'application/json'}, body=json.dumps(OFF)))
        pg.route('https://raw.githubusercontent.com/**', lambda r: r.fulfill(status=200, headers={'content-type': 'image/png'}, body=open(os.path.join(root, 'icons/icon-192.png'), 'rb').read()))
        pg.clock.set_fixed_time(NOW / 1000)
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8778/'); pg.wait_for_timeout(1500)
        st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        main = lambda: pg.locator('#main').inner_text()
        top = lambda: pg.locator('.sheet-wrap.open').last
        close = lambda: (top().locator('[data-a="closeSheet"]').last.click(), pg.wait_for_timeout(450))
        tabgo = lambda k: (pg.locator(f'[data-tab="{k}"]').first.click(), pg.wait_for_timeout(400))
        # ---- Accueil ----
        ok(pg.locator('.tiles .tile').count() == 6, 'Accueil : 6 outils (minuteur et coach en plus)')
        ok('Ton année 2026 est prête' in main(), 'carte « Ton année » en décembre')
        ok(re.search(r'attends \d+ h|muscles prêts', main()) is not None, 'séance du programme : « prêt à X % » (récupération)')
        pg.screenshot(path='/tmp/t138_home.png', full_page=True)
        # Ton année
        pg.locator('.sug [data-a="yrOpen"]').click(); pg.wait_for_timeout(600)
        ok(top().locator('.yr-sheet .yr-big').count() == 1 and top().locator('.yr-bars i').count() >= 7, 'Ton année : histoire en plusieurs écrans')
        pg.screenshot(path='/tmp/t138_yr1.png')
        for _ in range(15):
            if top().locator('[data-a="yrShare"]').count(): break
            top().locator('.yr-tap.r').click(); pg.wait_for_timeout(250)
        ok(top().locator('[data-a="yrShare"]').count() == 1, 'dernier écran avec « Partager en image »')
        with pg.expect_download(timeout=8000) as dl: top().locator('[data-a="yrShare"]').click()
        ok(dl.value.suggested_filename == 'raptor-gym-2026.png', 'image de l’année téléchargée')
        pg.screenshot(path='/tmp/t138_yr2.png')
        top().locator('.yr-x').click(); pg.wait_for_timeout(500)
        ok(st().get('wrapSeen') == 2026 and 'Ton année 2026 est prête' not in main(), 'carte masquée une fois vue')
        # Minuteur d'intervalles
        pg.locator('.tile[data-a="ivOpen"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="ivMode"][data-k="custom"]').click(); pg.wait_for_timeout(200)
        ok('Durée totale' in top().inner_text(), 'minuteur perso : durée totale affichée')
        top().locator('[data-a="ivStep"][data-k="prep"][data-d="-5"]').click(); top().locator('[data-a="ivStep"][data-k="prep"][data-d="-5"]').click(); pg.wait_for_timeout(150)
        pg.clock.install(time=NOW / 1000)
        top().locator('[data-a="ivStart"]').click(); pg.wait_for_timeout(300)
        pg.clock.run_for(3000); pg.wait_for_timeout(300)
        ok(top().locator('.iv-run.ph-work').count() == 1 and top().locator('#ivNum').inner_text() in ('0:17', '0:18'), 'minuteur lancé : phase effort qui décompte (' + top().locator('#ivNum').inner_text() + ')')
        pg.screenshot(path='/tmp/t138_iv.png')
        top().locator('[data-a="ivPause"]').click(); pg.wait_for_timeout(200)
        n1 = top().locator('#ivNum').inner_text(); pg.clock.run_for(3000); pg.wait_for_timeout(200)
        ok(top().locator('#ivNum').inner_text() == n1, 'pause : le temps ne bouge plus')
        top().locator('[data-a="ivEnd"]').click(); pg.wait_for_timeout(200)
        ok(top().locator('[data-a="ivStart"]').count() == 1, 'arrêt : retour aux réglages du minuteur')
        close()
        pg.clock.set_fixed_time(NOW / 1000)
        # Coach sans clé → proposition de configurer
        pg.locator('.tile[data-a="coachOpen"]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('.alert-wrap').count() == 1, 'coach sans clé : alerte « pas encore branché »')
        pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(500)
        # ---- Réglages IA ----
        ok(top().locator('[data-a="aiProv"]').count() == 3, 'réglage IA : OpenRouter / Groq / Autre')
        inp = top().locator('input[data-k="key"]'); inp.fill('sk-or-test-123'); inp.dispatch_event('change'); pg.wait_for_timeout(300)
        ok(st()['ai']['key'] == 'sk-or-test-123', 'clé enregistrée sur le téléphone')
        top().locator('[data-a="aiTestGo"]').click(); pg.wait_for_timeout(800)
        ok('Ça marche' in top().inner_text(), 'test de la clé : réponse reçue')
        ok(calls and calls[-1]['model'] == 'openrouter/free', 'modèle gratuit par défaut (openrouter/free)')
        ok(calls[-1]['max_tokens'] >= 3000 and calls[-1].get('reasoning') == {'effort': 'low'}, '1.38.1 : marge de tokens et réflexion réduite')
        n0 = len(calls); EMPTY[0] = 1
        top().locator('[data-a="aiTestGo"]').click(); pg.wait_for_timeout(1000)
        ok('Ça marche' in top().inner_text() and len(calls) == n0 + 2, '1.38.1 : réponse vide → nouvel essai réussi')
        n0 = len(calls); EMPTY[0] = 2
        top().locator('[data-a="aiTestGo"]').click(); pg.wait_for_timeout(1000)
        ok('Réponse vide' in top().inner_text() and len(calls) == n0 + 2, '1.38.1 : deux réponses vides → message, pas de boucle')
        top().locator('[data-a="aiTestGo"]').click(); pg.wait_for_timeout(800)
        pg.screenshot(path='/tmp/t138_aisetup.png')
        close()
        # Coach avec clé
        pg.locator('.tile[data-a="coachOpen"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="coachAsk"][data-k="1"]').click(); pg.wait_for_timeout(900)
        ok(top().locator('.bub.ai b').count() >= 1 and 'Ajoute 2,5 kg' in top().inner_text(), 'coach : question envoyée, réponse affichée')
        ok('Mon programme' in json.dumps(calls[-1]['messages'][0]), 'coach : le programme est donné en contexte')
        pg.screenshot(path='/tmp/t138_coach.png')
        close()
        # ---- Fiche exercice : photos + niveau de force ----
        pg.evaluate("document.querySelector('[data-a=\"openLib\"]').click()"); pg.wait_for_timeout(500)
        top().locator('input[type="search"]').fill('développé couché'); pg.wait_for_timeout(300)
        top().locator('[data-a="exDetail"][data-id="bench_press"]').first.click(); pg.wait_for_timeout(700)
        ok(top().locator('.xp-card img').count() == 2 and 'free-exercise-db' in top().locator('.xp-card img').first.get_attribute('src'), 'fiche : 2 photos de démonstration')
        top().locator('.xp-card').scroll_into_view_if_needed(); pg.wait_for_timeout(300)
        pg.screenshot(path='/tmp/t138_ex.png')
        top().locator('[data-a="exTab"][data-k="perf"]').click(); pg.wait_for_timeout(500) # v1.88 : fiche en onglets
        txt = top().inner_text()
        ok('Niveau de force' in txt and ('Intermédiaire' in txt or 'Novice' in txt or 'Avancé' in txt), 'fiche : niveau de force calculé')
        close(); close()
        # ---- Corps ----
        tabgo('progress')
        pg.locator('[data-a="wkView"][data-k="rec"]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('.rcb svg.body').count() == 2 and pg.locator('.rcb .m.rv1, .rcb .m.rv2, .rcb .m.rv3').count() > 0, 'récupération : corps coloré')
        ok(pg.locator('.wk-hero').count() == 0, 'récupération : les séries sont masquées')
        pg.screenshot(path='/tmp/t138_recview.png')
        pg.locator('[data-a="wkView"][data-k="sets"]').click(); pg.wait_for_timeout(300)
        ok(pg.locator('.wk-hero').count() == 1 and pg.locator('.rcb').count() == 0, 'retour aux séries prévues')
        pg.locator('[data-a="wkView"][data-k="rec"]').click(); pg.wait_for_timeout(300)
        pg.locator('.rcb').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/t138_rec.png')
        pg.locator('[data-a="progSeg"][data-k="records"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="slOpen"]').click(); pg.wait_for_timeout(500)
        ok(top().locator('.sl-row').count() == 5 and top().locator('.sl-row .sl-bar').count() >= 3, 'niveaux de force : 5 mouvements')
        pg.screenshot(path='/tmp/t138_sl.png'); close()
        pg.locator('[data-a="progSeg"][data-k="history"]').click(); pg.wait_for_timeout(300)
        ok('Ton année 2026' in main(), 'Historique : entrée « Ton année »')
        pg.locator('[data-a="progSeg"][data-k="body"]').click(); pg.wait_for_timeout(300)
        m = main(); ok('Tendance du poids' in m and 'kg/sem.' in m, 'tendance du poids')
        ok('Masse grasse estimée' in m and '%' in m, 'masse grasse estimée (US Navy)')
        pg.screenshot(path='/tmp/t138_body.png', full_page=True)
        pg.locator('[data-a="addBody"]').click(); pg.wait_for_timeout(400)
        ok(top().locator('#bneck').count() == 1 and top().locator('#bhips').count() == 1, 'nouvelle mesure : cou et hanches')
        top().locator('#bneck').fill('38'); top().locator('#bwaist').fill('81'); top().locator('[data-a="saveBody"]').click(); pg.wait_for_timeout(400)
        ok(st()['body'][-1]['neck'] == 38, 'mesure du cou enregistrée')
        # ---- Séance : image ----
        pg.locator('[data-a="progSeg"][data-k="history"]').click(); pg.wait_for_timeout(300)
        pg.locator('#main [data-a="openWorkout"]').first.click(); pg.wait_for_timeout(500)
        with pg.expect_download(timeout=8000) as dl: top().locator('[data-a="shareImg"]').click()
        ok(dl.value.suggested_filename.startswith('seance-'), 'séance : image de partage créée')
        dl.value.save_as('/tmp/t138_share.png'); close()
        # ---- Nutrition : IA (texte + étiquette), Open Food Facts, courses ----
        tabgo('nutrition')
        pg.locator('[data-a="addFood"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="aiMenu"]').click(); pg.wait_for_timeout(300)
        ok(top().locator('.cam #camV').count() == 1 and top().locator('.cam-gal').count() == 1, 'IA : la caméra s’ouvre directement, photothèque en bas à gauche')
        pg.wait_for_timeout(600); pg.screenshot(path='/tmp/t139_cam.png')
        n0 = len(calls); top().locator('[data-a="camShot"]').click(); pg.wait_for_timeout(1200)
        ok(len(calls) == n0 + 1 and 'data:image/jpeg' in json.dumps(calls[-1]['messages']) and top().locator('.ai-img').count() == 1, 'photo prise dans l’appli et analysée')
        top().locator('[data-a="aiPickAgain"]').click(); pg.wait_for_timeout(600)
        top().locator('[data-a="camMode"][data-k="text"]').click(); pg.wait_for_timeout(500)
        top().locator('#aiTxt').fill('des pâtes bolognaise et une pomme'); top().locator('[data-a="aiTextGo"]').click(); pg.wait_for_timeout(900)
        ok(top().locator('.qrow').count() == 2 and top().locator('.role-tag', has_text='valeurs Ciqual').count() == 1, 'repas décrit : 2 aliments, 1 reconnu dans la liste')
        ok('reference list' in json.dumps(calls[-1]['messages'][0]) and calls[-1].get('response_format', {}).get('type') == 'json_object', 'prompt avec la liste d’aliments + réponse JSON demandée')
        pg.screenshot(path='/tmp/t138_aimeal.png')
        g = top().locator('input[data-c="aiG"]').first; g.fill('175'); g.dispatch_event('change'); pg.wait_for_timeout(300)
        top().locator('[data-a="aiAdd"]').click(); pg.wait_for_timeout(500)
        lg = st()['nutri']['log']['2026-12-12']
        ok(len(lg) == 2 and lg[0]['g'] == 175 and lg[0]['kcal'] == 260 and lg[1].get('ref'), 'ajout : grammes corrigés (175 g → 260 kcal) + aliment Ciqual')
        pg.locator('[data-a="addFood"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="aiMenu"]').click(); pg.wait_for_timeout(300)
        top().locator('[data-a="camMode"][data-k="label"]').click(); pg.wait_for_timeout(200)
        top().locator('#aiFile').set_input_files(os.path.join(root, 'icons/icon-512.png')); pg.wait_for_timeout(1200)
        ok(top().locator('input[data-c="aiLab"]').count() == 5 and top().locator('#aiLabG').input_value() == '150', 'étiquette lue : valeurs pour 100 g + portion')
        ok(any(isinstance(x.get('content'), list) and any(c.get('type') == 'image_url' for c in x['content']) for x in calls[-1]['messages']), 'photo envoyée en image (data URL)')
        top().locator('[data-a="aiLabAdd"]').click(); pg.wait_for_timeout(400)
        lg = st()['nutri']['log']['2026-12-12']; ok(len(lg) == 3 and lg[-1]['p'] == 16.5, 'produit de l’étiquette ajouté (150 g → 16,5 g de protéines)')
        pg.locator('[data-a="addFood"]').click(); pg.wait_for_timeout(500)
        top().locator('input[type="search"]').fill('skyr'); pg.wait_for_timeout(300)
        top().locator('[data-a="offGo"]').click(); pg.wait_for_timeout(800)
        ok(top().locator('[data-a="offPick"]').count() == 1, 'Open Food Facts : produit trouvé par son nom')
        top().locator('[data-a="offPick"]').click(); pg.wait_for_timeout(400)
        ok(top().locator('#fGrams').input_value() == '150', 'produit ouvert avec sa portion')
        top().locator('[data-a="foodAdd"]').click(); pg.wait_for_timeout(400)
        s = st(); ok(len(s['nutri']['log']['2026-12-12']) == 4 and '3033490004743' in s['nutri']['scanned'], 'produit ajouté et gardé dans « Produits scannés »')
        # Journal : modifier la quantité, reprendre les repas d'un autre jour
        pg.locator('#main [data-a="foodMenu"][data-k="0"]').click(); pg.wait_for_timeout(300)
        pg.locator('.menu-wrap button', has_text='Modifier la quantité').click(); pg.wait_for_timeout(300)
        pg.locator('.alert-in').fill('350'); pg.locator('.alert-btns [data-k="1"]').click(); pg.wait_for_timeout(300)
        it0 = st()['nutri']['log']['2026-12-12'][0]; ok(it0['g'] == 350 and it0['kcal'] == 520, 'quantité modifiée : 175 → 350 g, kcal recalculées')
        pg.locator('[data-a="nMove"][data-k="-1"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="copyDay"]').click(); pg.wait_for_timeout(300)
        pg.locator('.menu-wrap .menu-box button').first.click(); pg.wait_for_timeout(300)
        ok(len(st()['nutri']['log'].get('2026-12-11', [])) == 4, 'repas d’un autre jour recopiés')
        pg.locator('[data-a="nMove"][data-k="1"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="recIdeas"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="rxOpen"]').first.click(); pg.wait_for_timeout(400)
        top().locator('[data-a="shopAddRx"]').click(); pg.wait_for_timeout(300)
        n = len(st()['nutri'].get('shop', [])); ok(n >= 2, f'recette → liste de courses ({n} articles)')
        top().locator('[data-a="shopAddRx"]').click(); pg.wait_for_timeout(300)
        ok(len(st()['nutri']['shop']) == n, 'même recette 2 fois : quantités additionnées, pas de doublon')
        pg.keyboard.press('Escape'); pg.evaluate("document.querySelectorAll('.sheet-wrap').forEach(w => w.remove())"); pg.wait_for_timeout(200)
        tabgo('workout'); tabgo('nutrition')
        pg.locator('[data-a="shopOpen"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="shopTog"]').first.click(); pg.wait_for_timeout(300)
        ok(sum(1 for x in st()['nutri']['shop'] if x['done']) == 1, 'liste de courses : article coché')
        pg.screenshot(path='/tmp/t138_shop.png'); close()
        # ---- Sauvegarde : pas de clé IA dedans ----
        tabgo('settings')
        ok('Assistant IA' in main() and re.search(r"1\.(39|[4-9]\d)|[2-9]\.\d", main()), 'Réglages : IA, version (menu des rubriques, 1.51)')
        pg.locator('#main [data-a="setOpen"][data-k="session"]').click(); pg.wait_for_timeout(300)
        ok('Photos des exercices' in main(), 'Réglages : photos des exercices (rubrique Séance)')
        pg.locator('#main [data-a="setOpen"][data-k=""]').click(); pg.wait_for_timeout(300)
        pg.locator('#main [data-a="setOpen"][data-k="data"]').click(); pg.wait_for_timeout(300)
        with pg.expect_download(timeout=8000) as dl: pg.locator('#main [data-a="exportData"]').first.click()
        dl.value.save_as('/tmp/t138_backup.json'); bk = json.load(open('/tmp/t138_backup.json'))
        ok(bk.get('ai', {}).get('key') == '' and 'sk-or' not in open('/tmp/t138_backup.json').read(), 'sauvegarde sans la clé de l’IA')
        # ---- 3 langues ----
        for lang in ('en', 'it'):
            tabgo('settings'); pg.locator('#main [data-a="setOpen"][data-k="device"]').click(); pg.wait_for_timeout(300)
            pg.locator(f'[data-a="setLang"][data-k="{lang}"]').click(); pg.wait_for_timeout(400)
            txt = main(); tabgo('nutrition'); pg.locator('[data-a="addFood"]').click(); pg.wait_for_timeout(400)
            txt += top().inner_text(); close(); tabgo('workout'); txt += main(); tabgo('settings')
            raw = [k for k in ('aiSec', 'aiRow', 'ivTitle', 'coachTitle', 'shopTitle', 'yrCard', 'xphSet', 'rdyPct') if k in txt]
            ok(not raw, f'{lang} : pas de clé de traduction brute {raw}')
        tabgo('settings'); pg.locator('#main [data-a="setOpen"][data-k="device"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-a="setLang"][data-k="fr"]').click(); pg.wait_for_timeout(300)
        ok(not errs, 'aucune erreur JS ' + str(errs[:3]))
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST VERT' if not bad else f'{len(bad)} ÉCHEC(S) : ' + ' | '.join(bad)))
