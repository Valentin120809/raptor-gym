# Test de la 2.4 : python3 dev/t240.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers) ; captures si SHOT=dossier
# Shaker maison : questionnaire, recette selon le profil (âge, lactose, végétalien, allergies, santé), journal, recettes, courses, 3 langues.
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8940'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
bad = []; errs = []; SHOT = os.environ.get('SHOT'); Y = time.localtime().tm_year
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
def state(lang='fr', nutri=None, supp=None, **s):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'custom': [], 'body': [], 'programs': [], 'suppA': supp, 'nutri': dict({'profile': None, 'targets': None, 'log': {}}, **(nutri or {})), 'settings': dict({'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off'}, **s)}
def prof(age, goal='keep', kg=72, sex='m'): return {'sex': sex, 'birth': f'{Y-age-1}-06-15', 'height': 178, 'weight': kg, 'activity': 1.55, 'goal': goal, 'rate': 0.25, 'goalPct': 0, 'prot': 'auto', 'fat': 'auto'}
TG = {'kcal': 2600, 'p': 135, 'c': 330, 'f': 75, 'fib': 35}; SU = {'goals': ['muscle'], 'minor': False, 'diet': 'omni', 'prot': 'some', 'lactose': False, 'caf': 'ok', 'health': [], 'budget': 30}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def page(st, w=393, scheme='dark'):
            pg = b.new_context(viewport={'width': w, 'height': 852}, color_scheme=scheme, service_workers='block', device_scale_factor=2 if SHOT else 1).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});"); pg.goto('http://localhost:8940/'); pg.wait_for_timeout(700); return pg
        tap = lambda pg, s, w=300: (pg.locator(s).last.dispatch_event('click'), pg.wait_for_timeout(w))
        S = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        shot = lambda pg, n: SHOT and pg.screenshot(path=f'{SHOT}/{n}.png')
        body = lambda pg: pg.locator('.sheet').last.inner_text()
        def run(pg, when='bf', hungry=0, belly=0, blend=1, prio=()):
            tap(pg, '[data-tab="nutrition"]'); tap(pg, '#main [data-a="shOpen"]', 500)
            for v in [when, hungry, belly, blend]: tap(pg, f'.sheet [data-a="shPick"][data-v="{v}"]', 420)
            for k in prio: tap(pg, f'.sheet [data-a="shPick"][data-v="{k}"]', 120)
            tap(pg, '.sheet [data-a="shNext"]', 500)
        ings = lambda pg: pg.evaluate("[...document.querySelectorAll('.shk-it .row')].map(r => r.innerText.replace(/\\s+/g, ' ').trim())")
        # adulte, muscle
        pg = page(state(nutri={'profile': prof(25, 'gain'), 'targets': TG}, supp=SU, look='beast')); tap(pg, '[data-tab="nutrition"]'); tap(pg, '#main [data-a="shOpen"]', 500); shot(pg, 'sh-quiz')
        ok(pg.locator('[data-a="shPick"][data-v="meal"]').count() == 1, 'adulte : « à la place d’un repas » proposé'); tap(pg, '.sheet [data-a="closeSheet"]', 500)
        run(pg, prio=('taste', 'satiety')); L = ings(pg); shot(pg, 'sh-adulte'); print('   ', L)
        ok(any('Whey' in x for x in L) and any('Créatine' in x for x in L), 'adulte muscle : whey, et créatine conseillée par le questionnaire')
        ok(S(pg)['nutri']['shk']['q']['prio'] == ['taste', 'satiety'], 'priorités gardées dans l’ordre')
        tap(pg, '[data-a="shIt"][data-k="seed"]'); ok(pg.locator('.shk-why').count() == 1, 'toucher un ingrédient explique pourquoi'); tap(pg, '[data-a="shOff"]'); ok(pg.locator('.shk-it.off').count() == 1 and S(pg)['nutri']['shk']['off'] == ['seed'], 'graines retirées'); tap(pg, '[data-a="shOff"]')
        pg.locator('.sheet-body').last.evaluate('e => e.scrollTop = 420'); pg.wait_for_timeout(200); shot(pg, 'sh-adulte2')
        k0 = pg.locator('.shk-nums b').first.inner_text(); tap(pg, '[data-a="shFl"][data-k="fraise"]'); ok('Fraises' in ' '.join(ings(pg)) and pg.locator('.shk-nums b').first.inner_text() != '', f'goût changé ({k0} → {pg.locator(".shk-nums b").first.inner_text()} kcal)')
        tap(pg, '[data-a="shTab"][data-k="n"]', 500); ok(pg.locator('.shk-mic .mbar').count() == 7, 'apports : 7 micronutriments'); shot(pg, 'sh-apports')
        tap(pg, '[data-a="shTab"][data-k="me"]', 500); shot(pg, 'sh-pourtoi'); tap(pg, '[data-a="shPowd"][data-k="0"]'); tap(pg, '[data-a="shTab"][data-k="r"]', 500); ok(any('Skyr' in x for x in ings(pg)), 'sans poudre : skyr'); tap(pg, '[data-a="shTab"][data-k="me"]', 500); tap(pg, '[data-a="shPowd"][data-k="1"]'); tap(pg, '[data-a="shTab"][data-k="r"]', 500)
        tap(pg, '[data-a="shSave"]'); tap(pg, '[data-a="shShop"]'); tap(pg, '[data-a="shLog"]', 700); st = S(pg); lg = list(st['nutri']['log'].values())[0]
        ok(len(lg) == 2 and lg[0]['name'] == 'Shaker fraise' and lg[0].get('mi') and lg[1]['ref'] == 'Whey (moyenne)', 'journal : shaker avec ses micronutriments, et la whey à part'); ok(len(st['nutri']['recipes']) == 1 and len(st['nutri']['shop']) >= 4, 'recette enregistrée et courses'); ok(pg.locator('.sheet-wrap.open').count() == 0, 'retour à Nutrition')
        tap(pg, '#main [data-a="shOpen"]', 500); ok(pg.locator('.shk-hero').count() == 1, 'réouverture directe sur la recette'); pg.context.close()
        # 17 ans
        pg = page(state(nutri={'profile': prof(16, 'lose'), 'targets': TG}, supp={**SU, 'minor': True})); tap(pg, '[data-tab="nutrition"]'); tap(pg, '#main [data-a="shOpen"]', 500); ok(pg.locator('[data-a="shPick"][data-v="meal"]').count() == 0, 'moins de 18 ans : jamais à la place d’un repas'); tap(pg, '.sheet [data-a="closeSheet"]', 500)
        run(pg, 'bf'); L = ings(pg); print('   ', L); ok(any('Skyr' in x for x in L) and not any('Créatine' in x or 'Whey' in x for x in L), 'moins de 18 ans : nourriture d’abord, pas de créatine'); ok('médecin' in body(pg), 'moins de 18 ans : avis médical'); shot(pg, 'sh-mineur'); pg.context.close()
        # végétalien, arachide, sans blender ; lait ; reins
        pg = page(state(nutri={'ban': {'Cacahuètes grillées': 'allergy'}}, supp={**SU, 'diet': 'vegan'})); run(pg); L = ' '.join(ings(pg)); ok('Protéine végétale' in L and 'soja' in L and 'Lait' not in L, 'végétalien : aucun produit laitier'); ok(pg.locator('[data-k="cacahuete"]').count() == 0, 'allergie arachide : goût retiré'); pg.context.close()
        pg = page(state(nutri={'ban': {'Lait entier': 'allergy', 'Tofu ferme': 'allergy'}}, supp=SU)); run(pg); L = ' '.join(ings(pg)); ok('Lait demi' not in L and 'soja' not in L and 'Whey' not in L and 'avoine' in L, 'allergies lait + soja : boisson à l’avoine, pas de whey'); ok('allergie' in body(pg), 'allergie : lire les étiquettes'); pg.context.close()
        pg = page(state(supp={**SU, 'lactose': True})); run(pg, blend=0); L = ' '.join(ings(pg)); ok('isolate' in L and 'sans lactose' in L and 'Farine' in L, 'lactose + sans blender : isolate, lait sans lactose, farine d’avoine'); ok(pg.locator('[data-k="fraise"]').count() == 0, 'sans blender : pas de fruits'); pg.context.close()
        pg = page(state(supp={**SU, 'health': ['kidney']})); run(pg, 'meal'); L = ' '.join(ings(pg)); ok('Whey' not in L and 'Créatine' not in L and 'médecin' in body(pg), 'reins : ni poudre ni créatine, avis médical'); pg.context.close()
        for lang in ['en', 'it', 'fr']:
            pg = page(state(lang, nutri={'profile': prof(30), 'targets': TG}, supp=SU), w=320, scheme='light'); run(pg, 'snack', 1, 1, 1, ('complete',)); txt = ''
            for i in range(pg.locator('.shk-it').count()): pg.locator('.shk-it .row').nth(i).dispatch_event('click'); pg.wait_for_timeout(60); txt += body(pg)
            for k in ['n', 'me']: tap(pg, f'[data-a="shTab"][data-k="{k}"]', 400); txt += body(pg); ok(pg.evaluate("(e => e.scrollWidth <= e.clientWidth)([...document.querySelectorAll('.sheet-body')].at(-1))"), f'{lang} 320 px : onglet {k} sans débordement')
            import re; m = re.findall(r'\bsh[a-zA-Z_]{2,}[A-Z]\w*|undefined|NaN|\{\d\}', txt); ok(not m, f'{lang} : textes complets {m[:4]}'); pg.context.close()
        sw = open(f'{root}/sw.js').read(); ok("'js/shaker.js'" in sw, 'shaker.js dans sw.js'); ok(not errs, f'aucune erreur {errs[:3]}'); b.close()
finally: srv.kill()
print('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
