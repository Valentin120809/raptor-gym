# Test v1.31-1.33 : python3 dev/nutri.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Un mois de journal simulé (sans poisson, peu de légumes) → bilan, vitamines et minéraux, recette, fast-food, questionnaires.
# Captures dans /tmp/nu_*.png
import json, os, subprocess, time
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8774'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
FOODS = {f['fr']: f for f in json.loads(subprocess.check_output(['node', '-e', "import('./js/data.js').then(m=>console.log(JSON.stringify(m.FOODS.map(f=>({fr:f.name.fr,kcal:f.kcal,p:f.p,c:f.c,f:f.f,fib:f.fib||0})))))"], cwd=root))}
def it(name, g):
    f = FOODS[name]; k = g / 100
    return {'name': name, 'ref': name, 'g': g, **{x: round(f[x] * k, 1) for x in ('kcal', 'p', 'c', 'f', 'fib')}}
DAY = [('Flocons d’avoine', 80), ('Lait demi-écrémé', 250), ('Banane', 120), ('Blanc de poulet cuit', 200), ('Riz blanc cuit', 300),
       ('Pâtes cuites', 300), ('Steak haché 5 % cuit', 150), ('Baguette', 120), ('Emmental', 30), ('Soda au cola', 330), ('Pomme', 150), ('Œuf entier', 120)]
log = {}
for i in range(30):
    d = (datetime.now() - timedelta(days=i)).strftime('%Y-%m-%d')
    if i % 6 == 5: continue  # quelques jours non remplis
    log[d] = [it(n, g) for n, g in DAY]
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
state = {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': 'fr', 'gear': ['gym']},
         'programs': [{'id': 'p1', 'name': 'PPL', 'days': []}],
         'nutri': {'log': log, 'profile': {'sex': 'm', 'birth': '2009-08-12', 'height': 178, 'weight': 72, 'activity': 1.55, 'goal': 'keep'},
                   'targets': {'kcal': 2800, 'p': 140, 'c': 380, 'f': 80, 'fib': 39}}}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8774/'); pg.wait_for_timeout(1300)
        st = lambda: json.loads(pg.evaluate("localStorage.getItem('raptorgym.v1')"))
        top = lambda: pg.locator('.sheet-wrap.open').last
        main = pg.locator('#app, main').first.inner_text()
        ok('Bilan nutrition' in main, 'Accueil : carte du bilan (' + (main.split('Bilan nutrition')[1][:90].replace('\n', ' ') if 'Bilan nutrition' in main else '-') + ')')
        pg.screenshot(path='/tmp/nu_accueil.png')
        pg.locator('.sug-btn[data-a="bilanOpen"]').first.click(); pg.wait_for_timeout(700)
        t = top().inner_text()
        ok('À SURVEILLER' in t.upper() and 'prise de sang' in t, 'bilan : manques + avertissements')
        pg.screenshot(path='/tmp/nu_bilan.png', full_page=False)
        top().locator('.sheet-body').evaluate('e => e.scrollTop = 520'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/nu_bilan2.png')
        top().locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(500)
        pg.locator('[data-tab="nutrition"]').first.click(); pg.wait_for_timeout(600)
        pg.locator('[data-a="microToggle"]').click(); pg.wait_for_timeout(500)
        ok(pg.locator('button.mbar.micro').count() == 24, f"Nutrition : 24 jauges ({pg.locator('button.mbar.micro').count()})")
        pg.locator('[data-a="microToggle"]').scroll_into_view_if_needed(); pg.evaluate('window.scrollBy(0, -60)'); pg.wait_for_timeout(300)
        pg.screenshot(path='/tmp/nu_micros.png')
        pg.locator('[data-a="microSpan"][data-k="w"]').click(); pg.wait_for_timeout(500)
        ok('sur les 7 derniers' in pg.locator('.micro-notes').inner_text(), 'moyenne 7 jours')
        # v1.34 : moyenne sur 30 jours + besoins selon l'âge et le sexe
        pg.locator('[data-a="microSpan"][data-k="m"]').click(); pg.wait_for_timeout(500)
        notes = pg.locator('.micro-notes').inner_text()
        ok('sur les 30 derniers' in notes, 'moyenne 30 jours (' + notes.split('\n')[0] + ')')
        ok('Micronutriments' in pg.locator('[data-a="microToggle"]').inner_text(), 'titre « Micronutriments »')
        ok('garçon de 15 à 17 ans' in notes, 'besoins calculés pour un garçon de 15-17 ans')
        pg.screenshot(path='/tmp/nu_micros30.png')
        pg.locator('button.mbar.micro[data-k="fe"]').click(); pg.wait_for_timeout(500)
        t = top().inner_text(); ok('À QUOI ÇA SERT' in t.upper() and 'garçon de 15 à 17 ans' in t and 'sur les 30 derniers' in t, 'fiche Fer (besoin ado garçon, moyenne 30 jours)')
        pg.screenshot(path='/tmp/nu_fer.png')
        top().locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(500)
        # ---- Recette ----
        pg.locator('[data-a="addFood"]').first.click(); pg.wait_for_timeout(500)
        top().locator('[data-a="fqTab"][data-k="recipes"]').click(); pg.wait_for_timeout(200); top().locator('[data-a="recNew"]').click(); pg.wait_for_timeout(500)
        top().locator('[data-in="recName"]').fill('Chili maison')
        top().locator('#rcText').fill('500 g steak haché 5 %, 400 g haricots rouges, 400 g riz blanc cuit, 300 g tomate')
        top().locator('[data-a="recParse"]').click(); pg.wait_for_timeout(500)
        ok(top().locator('[data-c="recG"]').count() == 4, f"recette : 4 ingrédients lus ({top().locator('[data-c=\"recG\"]').count()})")
        top().locator('[data-in="recSearch"]').fill('huile olive'); pg.wait_for_timeout(300)
        top().locator('[data-a="recAddFood"]').first.click(); pg.wait_for_timeout(400)
        g = top().locator('[data-c="recG"]').last; g.fill('20'); g.dispatch_event('change'); pg.wait_for_timeout(400)
        c = top().locator('[data-c="recCooked"]'); c.fill('1500'); c.dispatch_event('change'); pg.wait_for_timeout(300)
        pr = top().locator('[data-c="recParts"]'); pr.fill('5'); pr.dispatch_event('change'); pg.wait_for_timeout(300)
        pg.screenshot(path='/tmp/nu_recette.png')
        top().locator('[data-a="recSave"]').click(); pg.wait_for_timeout(600)
        t = top().inner_text()
        ok('Chili maison' in t and 'Toute la recette' in t, 'recette enregistrée → fiche de portion')
        gv = top().locator('#fGrams').input_value(); ok(gv == '300', f'portion par défaut = 1/5 de 1 500 g ({gv})')
        top().locator('[data-a="foodPortion"]').nth(3).click(); pg.wait_for_timeout(200)  # ¼
        pg.screenshot(path='/tmp/nu_portion.png')
        top().locator('[data-a="foodAdd"]').click(); pg.wait_for_timeout(600)
        today = datetime.now().strftime('%Y-%m-%d'); last = st()['nutri']['log'][today][-1]
        ok(last.get('rec') and last['g'] == 375 and len(last.get('mi', [])) == 24, f"journal : 375 g de recette avec 24 micronutriments ({last.get('g')}, {len(last.get('mi', []))})")
        # ---- Fast-food ----
        pg.locator('[data-a="addFood"]').first.click(); pg.wait_for_timeout(500)
        top().locator('[data-a="ffOpen"]').first.click(); pg.wait_for_timeout(500)
        top().locator('[data-a="ffFmt"]').last.click(); pg.wait_for_timeout(300)  # à la carte
        top().locator('[data-a="ffPick"][data-k="main"]').click(); pg.wait_for_timeout(300)
        top().locator('[data-a="ffSet"]').nth(1).click(); pg.wait_for_timeout(300)
        top().locator('.sheet-head [data-a="ffAdd"]').click(); pg.wait_for_timeout(600)
        last = st()['nutri']['log'][today][-1]
        ok(len(last.get('mi', [])) == 24, 'fast-food : micronutriments enregistrés (' + last['name'][:40] + ')')
        # ---- Questionnaires ----
        pg.locator('[data-tab="settings"]').first.click(); pg.wait_for_timeout(500)  # 1.36 : Réglages = onglet
        pg.locator('#main [data-a="setOpen"][data-k="program"]').click(); pg.wait_for_timeout(400)  # 1.51 : rubriques
        q = pg.locator('#main .qzs [data-a="qzsMenu"][data-k="gear"]'); q.scroll_into_view_if_needed(); q.click(); pg.wait_for_timeout(400)
        pg.locator('.menu-wrap button.destructive').click(); pg.wait_for_timeout(400)
        pg.locator('.alert-wrap button, .ask-wrap button, [class*="alert"] button').filter(has_text='Réinitialiser').last.click(); pg.wait_for_timeout(500)
        ok(st()['settings'].get('gear') is None, 'questionnaire matériel réinitialisé')
        pg.locator('#main .qzs').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/nu_qzs.png')
        for lang in ['en', 'it']:
            pg.evaluate(f"(() => {{ const s = JSON.parse(localStorage.getItem('raptorgym.v1')); s.settings.lang = '{lang}'; localStorage.setItem('raptorgym.v1', JSON.stringify(s)); }})()")
            pg.reload(); pg.wait_for_timeout(900); pg.locator('[data-tab="nutrition"]').first.click(); pg.wait_for_timeout(400)
            ok(pg.locator('button.mbar.micro').count() == 24, f'{lang} : jauges affichées')
        ok(not errs, f'0 erreur JS {errs[:3]}')
        b.close()
finally:
    srv.terminate()
print('TOUT EST OK' if not bad else f'{len(bad)} échec(s)')
