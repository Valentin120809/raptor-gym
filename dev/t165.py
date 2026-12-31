# 1.64.2 : panne / saturation du service d'IA → nouveaux essais automatiques
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8805'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
state = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'ai': {'prov': 'openrouter', 'key': 'sk-or-test'}, 'settings': {'lang': 'fr', 'form': False, 'mch': False}}
bad, calls, queue = [], [], []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST', 'content-type': 'application/json'}
def ai(route):
    if route.request.method == 'OPTIONS': return route.fulfill(status=204, headers=H)
    calls.append(json.loads(route.request.post_data))
    status, body = queue.pop(0) if queue else (200, {'choices': [{'message': {'content': 'OK'}}]})
    route.fulfill(status=status, headers=H, body=json.dumps(body))
def err(status, msg, code=None): return (status, {'error': {'message': msg, 'code': code or status}})
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block')
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('https://openrouter.ai/**', ai)
        pg.add_init_script(f"localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state))})")
        pg.goto('http://localhost:8805/'); pg.wait_for_timeout(1500)
        pg.locator('[data-tab="settings"]').first.click(); pg.wait_for_timeout(400)
        pg.locator('[data-a="setOpen"][data-k="ai"]').dispatch_event('click'); pg.wait_for_timeout(400)
        pg.locator('[data-a="aiSetup"]').first.dispatch_event('click'); pg.wait_for_timeout(500)
        top = pg.locator('.sheet-wrap.open').last
        def run(q, wait=6500):
            queue[:] = q; calls.clear(); top.locator('[data-a="aiTestGo"]').click(); pg.wait_for_timeout(wait); return top.inner_text()
        t = run([err(400, 'Provider returned error')]); ok('Ça marche' in t and len(calls) == 2, 'erreur fournisseur → 2e essai réussi')
        t = run([err(429, 'Provider returned error'), err(503, 'Overloaded')]); ok('Ça marche' in t and len(calls) == 3, '3e essai réussi')
        t = run([(200, {'error': {'message': 'Provider returned error', 'code': 502}})]); ok('Ça marche' in t and len(calls) == 2, 'erreur renvoyée avec un statut 200')
        t = run([err(502, 'Provider returned error')] * 3); ok('saturés' in t and len(calls) == 3, '3 pannes → message clair, pas de boucle')
        t = run([err(429, 'Rate limit exceeded: free-models-per-day')]); ok('Limite gratuite' in t and len(calls) == 1, 'quota du jour : pas de nouvel essai')
        t = run([err(401, 'No auth credentials found')]); ok('Clé refusée' in t and len(calls) == 1, 'clé refusée : pas de nouvel essai')
        ok(not errs, 'aucune erreur JS ' + str(errs[:2]))
        b.close()
finally: srv.kill()
print('ÉCHECS : %d' % len(bad)); raise SystemExit(1 if bad else 0)
