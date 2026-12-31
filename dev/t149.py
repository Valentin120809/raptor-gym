# Test de la 1.49 : python3 dev/t149.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Check-list de défis (Corps → Records).
import json, os, subprocess, time, sys
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8787'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
EX = 'db_shoulder_standing'
def state(lang):
    day = {'id': 'd1', 'name': 'Jour test', 'items': [{'exId': EX, 'sets': 2, 'min': 8, 'max': 12, 'inc': 2, 'rest': None, 'ss': False}]}
    old = {'id': 'w0', 'start': 1765000000000, 'end': 1765003000000, 'name': 'Jour test', 'programId': 'p1', 'dayId': 'd1', 'notes': '',
           'exercises': [{'exId': EX, 'notes': '', 'sets': [{'w': 18, 'r': 9, 'rpe': 8, 'type': 'n', 'done': True}]}]}
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [old], 'custom': [], 'body': [], 'programs': [{'id': 'p1', 'name': 'Prog', 'days': [day]}],
            'ai': {'prov': 'openrouter', 'key': 'test', 'model': '', 'url': ''}, 'settings': {'lang': lang, 'form': False, 'mch': False, 'gear': ['gym'], 'gearAsked': True}}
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
            pg.goto('http://localhost:8787/'); pg.wait_for_timeout(1500)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            def tap(sel, w=600): pg.locator(sel).first.click(force=True); pg.wait_for_timeout(w)
            def open_cl():
                tap('[data-tab="progress"]'); tap('[data-k="records"]'); tap('[data-a="clOpen"]', 900)
            def typed(v):
                pg.locator('.alert-in').fill(v); tap('.alert-btns [data-k="1"]')
            open_cl()
            ok(pg.locator('.sheet-wrap.open [data-a="clIdea"]').count() == 4, f'{lang} : idées quand la liste est vide')
            tap('.sheet-wrap.open [data-a="clAdd"]'); typed('Squat 100 kg <img src=x>')
            tap('.sheet-wrap.open [data-a="clAdd"]'); typed('Courir 5 km')
            ok(len(st()['checklist']) == 2 and pg.locator('.cl-row').count() == 2 and pg.locator('.cl-row img').count() == 0, f'{lang} : 2 défis ajoutés, HTML neutralisé')
            tap('.sheet-wrap.open [data-a="clToggle"]')
            ok(pg.locator('.cl-row.done').count() == 1 and st()['checklist'][0]['done'] > 0, f'{lang} : coché')
            tap('.sheet-wrap.open .cl-row:not(.done) [data-a="clEdit"]'); typed('Courir 10 km')
            ok(st()['checklist'][1]['txt'] == 'Courir 10 km', f'{lang} : modifié')
            if lang == 'fr': pg.screenshot(path='/tmp/t149.png')
            tap('.sheet-wrap.open .cl-row.done [data-a="clDel"]'); tap('.alert-btns [data-k="1"]')
            ok(len(st()['checklist']) == 1, f'{lang} : supprimé')
            pg.reload(); pg.wait_for_timeout(1500); open_cl()
            ok(pg.locator('.cl-row').count() == 1, f'{lang} : gardé après relance')
            ok(not errs, f'{lang} : aucune erreur {errs[:3]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
