# Test de la 1.58 : python3 dev/t158.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Bouton « Changer l'exo » dans l'éditeur d'un programme : choix d'un autre exercice, réglages gardés.
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8798'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
def it(ex, sets, mn, mx, rest=None, **kw): return {'exId': ex, 'sets': sets, 'min': mn, 'max': mx, 'inc': 2.5, 'rest': rest, 'ss': False, **kw}
def state(lang):
    prog = {'id': 'p1', 'name': 'Test', 'days': [
        {'id': 'd1', 'name': 'Haut', 'items': [
            it('bench_press', 5, 8, 12, 90, alt=['pec_deck'], altSet={'pec_deck': {'sets': 3, 'min': 10, 'max': 15, 'inc': 2.5, 'rest': None}}),
            it('hanging_leg_raise', 3, 6, 10),
            {'slot': 'pec_c', **it('bench_press', 4, 6, 10)}]}]}
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'custom': [], 'body': [], 'workouts': [], 'programs': [prog],
            'settings': {'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off', 'accent': '#0A84FF'}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
LAB = {'fr': 'Changer l’exo', 'en': 'Change exercise', 'it': 'Cambia esercizio'}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8798/'); pg.wait_for_timeout(1500)
            ls = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            items = lambda: ls()['programs'][0]['days'][0]['items']
            def tap(sel, w=500): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
            tap('[data-tab="workout"]', 500); tap('#main [data-a="editProgram"]', 800)
            sw = pg.locator('.sheet-wrap.open .pi-swap')
            ok(sw.count() == 2, f'{lang} : 2 boutons (exercices libres), pas sur le créneau ({sw.count()})')
            ok(sw.first.inner_text().strip() == LAB[lang], f'{lang} : libellé « {sw.first.inner_text().strip()} »')
            # 1) développé couché (avec alternance sur pec deck) -> pec deck : réglages gardés, alternance nettoyée
            tap('.sheet-wrap.open .pi-swap[data-ii="0"]', 800)
            ok(pg.locator('.sheet-wrap.open [data-a="pkPick"][data-id="pec_deck"]').count() == 1, f'{lang} : le choix d’exercice s’ouvre (muscle de l’exo déjà filtré)')
            tap('.sheet-wrap.open [data-a="pkPick"][data-id="pec_deck"]', 900)
            x = items()[0]
            ok(x['exId'] == 'pec_deck' and x['sets'] == 5 and x['min'] == 8 and x['max'] == 12 and x['rest'] == 90, f'{lang} : exo changé, séries / reps / repos gardés ({x})')
            ok('alt' not in x and 'altSet' not in x, f'{lang} : l’alternance qui contenait le nouvel exo est retirée')
            ok('pec_deck' not in [i['exId'] for i in items()[1:2]] and len(items()) == 3 and items()[2].get('slot') == 'pec_c', f'{lang} : les autres exercices ne bougent pas')
            ok('pec deck' in pg.locator('.sheet-wrap.open .pi').first.locator('.pi-name').inner_text().lower() or 'pec' in pg.locator('.sheet-wrap.open .pi').first.locator('.pi-name').inner_text().lower(), f'{lang} : le nom affiché est celui du nouvel exo')
            # 2) exo à reps -> exo chronométré : fourchette en secondes
            tap('.sheet-wrap.open .pi-swap[data-ii="1"]', 800)
            ok(pg.locator('.sheet-wrap.open [data-a="pkPick"][data-id="plank"]').count() == 1, f'{lang} : planche proposée')
            tap('.sheet-wrap.open [data-a="pkPick"][data-id="plank"]', 900)
            x = items()[1]
            ok(x['exId'] == 'plank' and x['min'] == 30 and x['max'] == 60 and x['sets'] == 3, f'{lang} : exo chronométré -> 30–60 s ({x})')
            # 3) retour à un exo à reps : plus de 30–60
            tap('.sheet-wrap.open .pi-swap[data-ii="1"]', 800)
            tap('.sheet-wrap.open [data-a="pkPick"][data-id="hanging_leg_raise"]', 900)
            x = items()[1]
            ok(x['exId'] == 'hanging_leg_raise' and x['max'] < 30, f'{lang} : retour à un exo à reps = fourchette en reps ({x["min"]}–{x["max"]})')
            # 4) annuler le choix : rien ne change
            before = json.dumps(items(), sort_keys=True)
            tap('.sheet-wrap.open .pi-swap[data-ii="0"]', 800)
            tap('.sheet-wrap.open [data-a="closeSheet"]', 600)
            ok(json.dumps(items(), sort_keys=True) == before and pg.locator('.sheet-wrap.open .pi-swap').count() == 2, f'{lang} : annuler ne change rien')
            # 5) choisir le même exo : rien ne change
            tap('.sheet-wrap.open .pi-swap[data-ii="0"]', 800)
            if pg.locator('.sheet-wrap.open [data-a="pkPick"][data-id="pec_deck"]').count():
                tap('.sheet-wrap.open [data-a="pkPick"][data-id="pec_deck"]', 800)
            ok(json.dumps(items(), sort_keys=True) == before, f'{lang} : choisir le même exo ne change rien')
            ok(not errs, f'{lang} : aucune erreur JS ({errs[:2]})')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'))
