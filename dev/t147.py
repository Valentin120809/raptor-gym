# Test de la 1.47 : python3 dev/t147.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Revenir à l'accueil pendant une séance, la reprendre, en démarrer une autre.
import json, os, subprocess, time, sys
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8785'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
def state(lang):
    day = {'id': 'd1', 'name': 'Jour test', 'items': [{'exId': 'db_shoulder_standing', 'sets': 3, 'min': 8, 'max': 12, 'inc': 2, 'rest': None, 'ss': False}]}
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'custom': [], 'body': [], 'programs': [{'id': 'p1', 'name': 'Prog', 'days': [day]}],
            'settings': {'lang': lang, 'form': False, 'mch': False, 'gear': ['gym'], 'gearAsked': True}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8785/'); pg.wait_for_timeout(1500)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            def tap(sel, w=500): pg.locator(sel).first.click(force=True); pg.wait_for_timeout(w)
            def alert(k): tap(f'.alert-btns [data-k="{k}"]')
            tap('[data-a="startDay"]')
            pg.locator('[data-c="setW"]').first.fill('20'); pg.locator('[data-c="setW"]').first.blur()
            wid = st()['active']['id']
            tap('[data-a="wkHome"]')
            ok(pg.locator('.wk-resume').count() == 1 and pg.locator('.ex-card').count() == 0 and pg.locator('[data-a="openLib"]').count() == 1, f'{lang} : accueil visible pendant la séance')
            if lang == 'fr': pg.screenshot(path='/tmp/t147_home.png')
            tap('[data-a="wkResume"]')
            ok(pg.locator('.ex-card').count() == 1 and pg.locator('[data-c="setW"]').first.input_value() == '20', f'{lang} : reprise avec le poids saisi')
            if lang == 'fr': pg.screenshot(path='/tmp/t147_wk.png')
            tap('[data-a="goTab"][data-tab="workout"]')
            ok(pg.locator('.wk-resume').count() == 1, f'{lang} : second toucher sur l\'onglet = accueil')
            tap('[data-a="goTab"][data-tab="nutrition"]'); tap('[data-a="goTab"][data-tab="workout"]')
            ok(pg.locator('.wk-resume').count() == 1, f'{lang} : accueil gardé en changeant d\'onglet')
            tap('[data-a="startEmpty"]'); alert(0)
            ok(st()['active']['id'] == wid and pg.locator('.wk-resume').count() == 1, f'{lang} : annuler ne touche à rien')
            tap('[data-a="startDay"]'); alert(1)
            ok(st()['active']['id'] == wid and pg.locator('.ex-card').count() == 1, f'{lang} : « Reprendre » depuis l\'alerte')
            tap('[data-a="wkHome"]'); tap('[data-a="startEmpty"]'); alert(2)
            ok(st()['active']['id'] != wid and pg.locator('.wk-back').count() == 1, f'{lang} : remplacer démarre la nouvelle')
            pg.reload(); pg.wait_for_timeout(1200)
            ok(pg.locator('.wk-back').count() == 1, f'{lang} : à la relance on revient sur la séance')
            ok(not errs, f'{lang} : aucune erreur {errs[:3]}')
            # Modifier la séance en cours ne doit jamais toucher au programme
            before = st()['programs']
            tap('[data-a="cancelWorkout"]'); alert(1)
            tap('[data-a="startDay"]')
            def menu(label_i):
                tap('[data-a="exMenu"]'); pg.locator('.menu-wrap button').nth(label_i).click(force=True); pg.wait_for_timeout(600)
            tap('[data-a="addSet"]'); tap('[data-a="delSet"]'); tap('[data-a="addSet"]')
            tap('[data-a="restPick"]'); pg.locator('.menu-wrap button').nth(2).click(force=True); pg.wait_for_timeout(500)
            menu(2)  # remplacer (fiche, repos et répétitions, remplacer, retirer)
            pg.locator('.sheet-wrap.open').last.locator('[data-a="pick"], [data-a="pickOne"], .row[data-id]').first.click(force=True); pg.wait_for_timeout(700)
            swapped = st()['active']['exercises'][0]['exId']
            ok(swapped != 'db_shoulder_standing', f'{lang} : exercice remplacé dans la séance ({swapped})')
            pg.locator('[data-c="setR"]').first.fill('10'); pg.locator('[data-c="setW"]').first.fill('30'); tap('[data-a="toggleSet"]')
            tap('[data-a="finishWorkout"]'); alert(1); pg.wait_for_timeout(600)
            ok(st()['programs'] == before and len(st()['workouts']) == 1, f'{lang} : programme inchangé après remplacement et fin')
            ok(not errs, f'{lang} : aucune erreur {errs[:3]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
