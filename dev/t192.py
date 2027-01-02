# 1.92 : pendant une recherche d'aliment, seulement les résultats ; IA : réglages Groq et nouvel essai si réponse illisible (service simulé)
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8894'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
bad, calls, queue = [], [], []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST', 'content-type': 'application/json'}
def ai(route):
    if route.request.method == 'OPTIONS': return route.fulfill(status=204, headers=H)
    calls.append(json.loads(route.request.post_data))
    status, body = queue.pop(0)
    route.fulfill(status=status, headers=H, body=json.dumps(body))
say = lambda s: (200, {'choices': [{'message': {'content': s}}]})
meal = json.dumps({'items': [{'name': 'Riz', 'g': 200, 'kcal': 260, 'p': 5, 'c': 56, 'f': 1, 'fib': 1, 'ref': -1}], 'note': ''})
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(prov):
            st = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'ai': {'prov': prov, 'key': 'test'}, 'settings': {'lang': 'fr', 'sex': 'm'}, 'nutri': {'log': {}}, 'workouts': []}
            pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.route('https://openrouter.ai/**', ai); pg.route('https://api.groq.com/**', ai)
            pg.add_init_script(f"localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))})")
            pg.goto('http://localhost:8894/'); pg.wait_for_timeout(1000)
            pg.locator('[data-tab="nutrition"]').first.click(); pg.wait_for_timeout(400)
            pg.locator('[data-a="addFood"]').first.click(); pg.wait_for_timeout(500)
            return pg
        pg = page('openrouter'); rows = lambda: pg.locator('#flist [data-a="scanOpen"], #flist [data-a="foodQuick"], #flist [data-a="foodManual"], #flist [data-a="foodDictate"], #flist [data-a="aiMenu"]').count()
        ok(rows() == 5, 'champ vide : les 5 façons d’ajouter')
        for q in ('mayo', 'jsizo'):
            pg.fill('[data-in="foodSearch"]', q); pg.wait_for_timeout(300)
            ok(rows() == 0, f'recherche « {q} » : section masquée')
            ok(pg.locator('#flist [data-a="offGo"]').count() == 1, 'Open Food Facts reste proposé')
        pg.fill('[data-in="foodSearch"]', 'mayo'); pg.wait_for_timeout(300)
        ok(pg.locator('#flist .row').first.get_attribute('data-a') == 'foodPick', 'le 1er résultat est tout en haut')
        pg.screenshot(path='/tmp/t192.png')
        pg.fill('[data-in="foodSearch"]', ''); pg.wait_for_timeout(300); ok(rows() == 5, 'champ effacé : la section revient')
        for prov, q in (('openrouter', [say('Voici le repas : du riz'), say(meal)]), ('groq', [say(meal)])):
            pg = page(prov); queue[:] = q; calls.clear(); n = len(q)
            pg.locator('[data-a="aiMenu"]').click(); pg.wait_for_timeout(600)
            pg.locator('[data-a="camMode"][data-k="text"]').click(); pg.wait_for_timeout(500)
            pg.fill('#aiTxt', '200 g de riz'); pg.locator('[data-a="aiTextGo"]').click(); pg.wait_for_timeout(1500)
            ok(len(calls) == n and '260 kcal' in pg.locator('.sheet-wrap.open').last.inner_text(), f'{prov} : résultat après {len(calls)} appel(s)')
            c = calls[-1]
            if prov == 'groq': ok(c['reasoning_effort'] == 'none' and c['max_tokens'] == 2000 and 'reasoning' not in c, f'groq : réflexion coupée, {c["max_tokens"]} jetons réservés')
            else: ok(c['reasoning'] == {'effort': 'low'} and c['max_tokens'] == 4500, 'openrouter : inchangé')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
