# Test de la 1.40 : python3 dev/t140.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Muscles prioritaires du QCM (séries sans → avec), réglage Caméra (dans l'appli / appareil photo iPhone) pour le scanner
# et l'IA, idées de repas par l'IA (réponse simulée : aliments évités et inconnus retirés, macros recalculées), 3 langues.
import json, os, re, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8780'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
NOW = int(time.mktime((2026, 12, 12, 12, 0, 0, 0, 0, -1)) * 1000)
state = {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'lastBackup': NOW, 'recapSeen': NOW, 'programs': [], 'workouts': [], 'custom': [], 'body': [],
         'ai': {'prov': 'openrouter', 'key': 'sk-or-test', 'model': 'openrouter/free'},
         'nutri': {'profile': {'sex': 'm', 'birth': '2009-08-12', 'height': 178, 'weight': 70, 'activity': 1.55}, 'targets': {'kcal': 2600, 'p': 150, 'c': 300, 'f': 80, 'fib': 35}, 'log': {},
                   'ban': {'Cacahuètes grillées': 'allergy'}},
         'settings': {'lang': 'fr', 'form': False, 'mch': False, 'gear': ['gym'], 'gearAsked': True}}
# Index dans FOODS : 0 = Blanc de poulet cuit, 15 = Riz blanc cuit, 25 = Brocoli cuit, 32 = Huile d'olive, 112 = Cacahuètes grillées (évitées)
IDEAS = {'ideas': [
    {'name': 'Bol poulet riz brocoli', 'min': 20, 'ing': [{'ref': 0, 'g': 150}, {'ref': 15, 'g': 200}, {'ref': 25, 'g': 120}, {'ref': 32, 'g': 10}], 'steps': ['Cuire le riz.', 'Poêler le poulet.', 'Servir avec le brocoli.']},
    {'name': 'Poulet cacahuètes', 'min': 15, 'ing': [{'ref': 0, 'g': 150}, {'ref': 112, 'g': 30}], 'steps': ['Mélanger.']},
    {'name': 'Plat inconnu', 'min': 10, 'ing': [{'ref': 99999, 'g': 100}, {'ref': 15, 'g': 150}], 'steps': ['?']}]}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
calls = []
def ai_route(route):
    req = route.request
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST'})
    body = json.loads(req.post_data or '{}'); calls.append(body)
    msgs = json.dumps(body.get('messages'), ensure_ascii=False)
    content = json.dumps(IDEAS) if 'sports nutrition cook' in msgs else '{"items":[]}'
    route.fulfill(status=200, headers={'access-control-allow-origin': '*', 'content-type': 'application/json'}, body=json.dumps({'choices': [{'message': {'content': content}}]}))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(m.text))
        pg.route('https://openrouter.ai/**', ai_route)
        pg.clock.set_fixed_time(NOW / 1000)
        # Compte les demandes de caméra (getUserMedia)
        pg.add_init_script("""(() => { const md = navigator.mediaDevices; if (!md) return; const g = md.getUserMedia.bind(md); window.__gum = 0;
          md.getUserMedia = c => { window.__gum++; return g(c); }; })();""")
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8780/'); pg.wait_for_timeout(1500)
        st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        gum = lambda: pg.evaluate('window.__gum')
        main = lambda: pg.locator('#main').inner_text()
        top = lambda: pg.locator('.sheet-wrap.open').last
        close = lambda: (top().locator('[data-a="closeSheet"]').last.click(), pg.wait_for_timeout(450))
        tabgo = lambda k: (pg.locator(f'[data-tab="{k}"]').first.click(), pg.wait_for_timeout(400))
        # ---- QCM programme : muscles prioritaires ----
        pg.locator('[data-a="progCreate"]').click(); pg.wait_for_timeout(450)
        top().locator('[data-a="quizOpen"]').click(); pg.wait_for_timeout(450)
        for v in ['4', 'i', '60', 'm']:
            top().locator(f'[data-a="qzPick"][data-v="{v}"]').click(); pg.wait_for_timeout(450)
        ok('Chaque muscle choisi a nettement plus de séries' in top().inner_text(), 'QCM : explication des priorités à jour')
        top().locator('[data-a="qzPick"][data-v="biceps"]').click(); pg.wait_for_timeout(250)
        top().locator('[data-a="qzNext"]').click(); pg.wait_for_timeout(600)
        txt = top().inner_text()
        m = re.search(r'Biceps\s*\n?Séries/semaine : sans → avec\s*\n?(\d+) → (\d+)', txt)
        ok('Effet des priorités' in txt and m and int(m.group(2)) >= int(m.group(1)) + 6, 'résultat : biceps sans → avec %s' % (str(m.groups()) if m else repr(txt[txt.find('Effet'):txt.find('Effet') + 120])))
        pg.screenshot(path='/tmp/t140_prio.png')
        top().locator('[data-a="qzCreate"]').click(); pg.wait_for_timeout(700)
        s = st(); bi = sum(x['sets'] for d in s['programs'][0]['days'] for x in d['items'] if x['slot'] == 'bi')
        ok(bi == int(m.group(2)) if m else False, 'programme créé avec les séries de biceps annoncées (%d)' % bi)
        while pg.locator('.sheet-wrap.open').count(): close()
        # ---- Réglages : caméra ----
        tabgo('settings')
        pg.locator('#main [data-a="setOpen"][data-k="device"]').click(); pg.wait_for_timeout(300)  # 1.51 : rubriques
        ok('Caméra' in main() and 'Appareil photo iPhone' in main(), 'Réglages : section Caméra')
        pg.locator('#main [data-a="setCamMode"][data-k="ios"]').click(); pg.wait_for_timeout(300)
        ok(st()['settings'].get('camMode') == 'ios', 'réglage « Appareil photo iPhone » enregistré')
        # ---- Scanner en mode iPhone : pas de demande de caméra ----
        tabgo('nutrition'); g0 = gum()
        pg.locator('[data-a="addFood"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="scanOpen"]').click(); pg.wait_for_timeout(900)
        ok(gum() == g0 and top().locator('.scan-box.off').count() == 1 and 'Touche « Photo »' in top().inner_text(), 'scanner (mode iPhone) : aucune demande de caméra, bouton Photo')
        close()
        # ---- IA en mode iPhone ----
        top().locator('[data-a="aiMenu"]').click(); pg.wait_for_timeout(800)
        ok(gum() == g0 and top().locator('.cam-ios').count() == 1 and top().locator('#camNative').count() == 1, 'IA (mode iPhone) : aucune demande de caméra, appareil photo iOS au déclencheur')
        pg.screenshot(path='/tmp/t140_camios.png')
        with pg.expect_file_chooser(timeout=4000) as fc: top().locator('[data-a="camShot"]').click()
        ok(fc.value is not None, 'déclencheur → sélecteur de l’appareil photo')
        close(); close()
        # ---- Retour au mode « dans l'appli » : la caméra se lance ----
        tabgo('settings'); pg.locator('#main [data-a="setOpen"][data-k="device"]').click(); pg.wait_for_timeout(300); pg.locator('#main [data-a="setCamMode"][data-k="live"]').click(); pg.wait_for_timeout(300)
        tabgo('nutrition'); pg.locator('[data-a="addFood"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="aiMenu"]').click(); pg.wait_for_timeout(1200)
        ok(gum() == g0 + 1 and top().locator('.cam-ios').count() == 0, 'mode « dans l’appli » : vidéo en direct')
        close(); close()
        # ---- Idées de repas par l'IA ----
        pg.locator('[data-a="recIdeas"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-a="rxMode"][data-k="ai"]').click(); pg.wait_for_timeout(400)
        ok(top().locator('[data-a="rxAiGo"]').count() == 1 and 'Visé pour ce repas' in top().inner_text(), 'Idées IA : objectif du repas + bouton')
        top().locator('#rxAiWish').fill('rapide'); n0 = len(calls)
        top().locator('[data-a="rxAiGo"]').click(); pg.wait_for_timeout(1200)
        sysmsg = calls[-1]['messages'][0]['content'] if len(calls) > n0 else ''
        ok('NEVER use these foods' in sysmsg and 'Cacahuètes grillées' in sysmsg and 'Wish: rapide' in json.dumps(calls[-1]['messages'], ensure_ascii=False), 'prompt : aliments évités, liste de référence, envie')
        rows = top().locator('[data-a="rxOpen"]')
        ok(rows.count() == 1 and 'Bol poulet riz brocoli' in top().inner_text() and '2 idées retirées' in top().inner_text(), 'idée avec aliment évité et idée inconnue retirées par l’appli')
        pg.screenshot(path='/tmp/t140_rxai.png')
        rows.first.click(); pg.wait_for_timeout(500)
        ok('Recette inventée par l’IA' in top().inner_text() and 'Cuire le riz.' in top().inner_text(), 'fiche de l’idée : étapes + avertissement')
        top().locator('[data-a="rxLog"]').click(); pg.wait_for_timeout(500)
        lg = st()['nutri']['log']['2026-12-12'][-1]
        # Recalcul par l'appli (valeurs de la base) : 150 g poulet + 200 g riz + 120 g brocoli + 10 g huile
        foods = pg.evaluate("import('./js/data.js').then(m => [0, 15, 25, 32].map(i => m.FOODS[i]))")
        want = round(sum(f['kcal'] * g / 100 for f, g in zip(foods, [150, 200, 120, 10])))
        ok(abs(lg['kcal'] - want) <= 2 and lg['g'] == 480, 'ajout au journal : macros recalculées par l’appli (%s kcal, attendu %d)' % (lg['kcal'], want))
        # ---- Langues ----
        for lang, word in [('en', 'Camera'), ('it', 'Fotocamera')]:
            tabgo('settings'); pg.locator('#main [data-a="setOpen"][data-k="device"]').click(); pg.wait_for_timeout(300); pg.locator(f'#main [data-a="setLang"][data-k="{lang}"]').click(); pg.wait_for_timeout(400)
            ok(word in main(), f'{lang} : section caméra traduite')
        ok(not errs, '0 erreur JS %s' % errs[:3])
        b.close()
finally:
    srv.terminate()
print('\nTOUT EST VERT' if not bad else '\n%d échec(s) : %s' % (len(bad), ', '.join(bad)))
