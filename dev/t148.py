# Test de la 1.48 : python3 dev/t148.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Résumé et conseils de l'IA après une séance (IA simulée).
import json, os, subprocess, time, sys
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8786'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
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
            sent = []; mode = {'fail': True}
            def route(r):
                sent.append(json.loads(r.request.post_data))
                if mode['fail']: r.fulfill(status=429, content_type='application/json', body='{"error":{"message":"limit"}}', headers={'Access-Control-Allow-Origin': '*'})
                else: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'choices': [{'message': {'content': '**Résumé**\nBonne séance <img src=x onerror=alert(1)>.\n**Points forts**\n- +2 kg'}}]}))
            ctx.route('https://openrouter.ai/**', route)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8786/'); pg.wait_for_timeout(1500)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            def tap(sel, w=600): pg.locator(sel).first.click(force=True); pg.wait_for_timeout(w)
            tap('[data-a="startDay"]')
            for j in (0, 1):
                pg.locator('[data-c="setW"]').nth(j).fill('20'); pg.locator('[data-c="setR"]').nth(j).fill('10'); tap(f'[data-a="toggleSet"][data-j="{j}"]')
            tap('[data-a="finishWorkout"]', 1200)
            ok(pg.locator('.ws-box [data-a="wsAsk"]').count() == 1 and not sent, f'{lang} : proposé, rien d\'envoyé sans toucher')
            tap('.ws-box [data-a="wsAsk"]', 5500)
            ok(pg.locator('.ws-err').count() == 1 and pg.locator('.ws-box [data-a="wsAsk"]').count() == 1, f'{lang} : erreur affichée, on peut réessayer')
            mode['fail'] = False; tap('.ws-box [data-a="wsAsk"]', 5500)
            ok(pg.locator('.ws-txt b').count() == 2 and pg.locator('.ws-txt img').count() == 0, f'{lang} : résumé affiché, HTML neutralisé')
            u = sent[-1]['messages'][-1]['content']
            ok('20x10' in u and '18x9@RPE8' in u and 'program: 2 sets of 8-12' in u, f'{lang} : séance, précédente et programme envoyés')
            if lang == 'fr': pg.locator('.ws-box').evaluate("e => e.scrollIntoView({block: 'center'})"); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/t148.png')
            ok(st()['workouts'][-1]['ai']['txt'].startswith('**Résumé'), f'{lang} : gardé dans la séance')
            pg.reload(); pg.wait_for_timeout(1500)
            tap(f'[data-a="openWorkout"]')
            ok(pg.locator('.sheet-wrap.open .ws-txt').count() == 1, f'{lang} : visible dans la séance passée')
            tap('.sheet-wrap.open [data-a="editWorkout"]'); tap('.sheet-wrap.open [data-a="saveEdit"]', 900)
            ok('ai' not in st()['workouts'][-1], f'{lang} : effacé si la séance est modifiée')
            ok(not errs, f'{lang} : aucune erreur {errs[:3]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
