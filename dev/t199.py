# Test de la 1.99 : splits du créateur, identiques à ses codes de partage d'origine.
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8827'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
state = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'custom': [], 'body': [], 'workouts': [], 'programs': [],
         'settings': {'lang': 'fr', 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off'}}
CODES = {'x1': 'eyJrIjoicCIsIm4iOiJBcm5vbGQgeDEiLCJkIjpbeyJuIjoiUGVjcyAvIERvcyIsImkiOltbImluY2xpbmVfYmVuY2hfc21pdGgiLDQsNiwxMCwyLjUsMTUwLDBdLFsibGF0X3B1bGxkb3duX3VuaSIsNCw4LDEyLDIuNSwxNTAsMCxudWxsLFsicHVsbF91cCJdLFtbNCwzLDYsMi41LDE1MF1dLDVdLFsiYmVuY2hfcHJlc3MiLDMsNiwxMCwyLjUsMTUwLDAsbnVsbCxbImRpcHNfY2hlc3QiXSxbWzMsNiwxMCwyLjUsMTUwXV0sNV0sWyJtYWNoaW5lX3Jvd19wcm9uIiwzLDgsMTIsMi41LDE1MCwwXSxbInBlY19kZWNrIiwzLDEwLDE1LDIuNSw5MCwwXSxbImNhYmxlX3Jvd19uZXV0cmFsIiwzLDgsMTIsMi41LDE1MCwwXSxbImZhY2VfcHVsbCIsMywxMiwyMCwyLjUsOTAsMF0sWyJzdGFuZGluZ19jYWxmIiwzLDEwLDE1LDUsOTAsMF0sWyJoYW5naW5nX2xlZ19yYWlzZSIsNCwxMCwxNSwyLjUsOTAsMF0sWyJjYWJsZV9sYXRlcmFsX3JhaXNlX3VuaSIsMiwxMiwyMCwyLjUsOTAsMF1dfSx7Im4iOiLDiXBhdWxlcyAvIEJyYXMiLCJpIjpbWyJkYl9zaG91bGRlcl9zdGFuZGluZyIsMyw2LDEwLDIuNSwxNTAsMF0sWyJjYWJsZV9sYXRlcmFsX3JhaXNlX3VuaSIsNCwxMiwyMCwyLjUsOTAsMV0sWyJhcmNoZXJfcHVsbCIsMywxMiwyMCwyLjUsOTAsMCxudWxsLFsicmVhcl9kZWx0X21hY2hpbmUiXSxbWzMsMTIsMjAsMi41LDkwXV0sNV0sWyJkaXBzX3RyaWNlcHMiLDMsNiwxMCwyLjUsMTUwLDEsbnVsbCxbInB1c2hkb3duX3JvcGUiXSxbWzMsMTAsMTUsMi41LDkwXV0sNV0sWyJpbmNsaW5lX2N1cmwiLDMsMTAsMTUsMi41LDkwLDAsbnVsbCxbImJheWVzaWFuX2N1cmwiXSxbWzMsMTAsMTUsMi41LDkwXV0sNV0sWyJvdmVyaGVhZF9leHRfdW5pIiwzLDEwLDE1LDIuNSw5MCwxXSxbImhhbW1lcl9jdXJsIiwzLDEwLDE1LDIuNSw5MCwwXSxbImNydW5jaF9tYWNoaW5lIiwzLDEwLDE1LDIuNSw5MCwwLG51bGwsWyJjcnVuY2hfZGVjbGluZSJdLFtbMywxMCwxNSwyLjUsOTBdXSw1XSxbImxlZ19jdXJsX2x5aW5nIiwzLDEwLDE1LDUsOTAsMF1dfSx7Im4iOiJKYW1iZXMiLCJpIjpbWyJkZWFkbGlmdCIsMyw1LDUsMi41LDE4MCwwLG51bGwsWyJiYWNrX2V4dGVuc2lvbl93ZWlnaHRlZCJdLFtbMyw4LDEyLDUsMTUwXV0sMTJdLFsiaGFja19zcXVhdCIsNCw2LDEwLDUsMTUwLDAsbnVsbCxbImxlZ19wcmVzc19sb3ciXSxbWzQsOCwxMiw1LDE1MF1dLDVdLFsibGVnX3ByZXNzX3VuaSIsMyw4LDEyLDUsOTAsMF0sWyJsZWdfY3VybF9zZWF0ZWQiLDQsMTAsMTUsNSw5MCwwXSxbImxlZ19leHRlbnNpb24iLDMsMTIsMTUsNSw5MCwwXSxbImhpcF9hYmR1Y3Rpb24iLDMsMTIsMjAsNSw5MCwwXSxbInN0YW5kaW5nX2NhbGYiLDMsMTAsMTUsNSw5MCwwXSxbImNydW5jaF9tYWNoaW5lIiwzLDEyLDIwLDIuNSw5MCwwLG51bGwsWyJjcnVuY2hfZGVjbGluZSJdLFtbMywxMiwyMCwyLjUsOTBdXSw1XSxbImNhYmxlX2xhdGVyYWxfcmFpc2VfdW5pIiwzLDEyLDIwLDIuNSw5MCwwXSxbImFyY2hlcl9wdWxsIiwyLDEyLDIwLDIuNSw5MCwwLG51bGwsWyJyZWFyX2RlbHRfbWFjaGluZSJdLFtbMiwxMiwyMCwyLjUsOTBdXSw1XV19XSwiYyI6W119', 'x2': 'eyJrIjoicCIsIm4iOiJBcm5vbGQgeDIiLCJmIjoyLCJkIjpbeyJuIjoiQSAtIFBlY3MgLyBEb3MiLCJpIjpbWyJpbmNsaW5lX2JlbmNoX3NtaXRoIiwzLDYsMTAsMi41LDE1MCwwXSxbImxhdF9wdWxsZG93bl91bmkiLDMsOCwxMiwyLjUsMTUwLDAsbnVsbCxbInB1bGxfdXAiXSxbWzMsNiwxMCwyLjUsMTUwXV1dLFsiYmVuY2hfcHJlc3MiLDIsNiwxMCwyLjUsMTUwLDAsbnVsbCxbImRpcHNfY2hlc3QiXSxbWzIsNiwxMCwyLjUsMTUwXV1dLFsibWFjaGluZV9yb3dfcHJvbiIsMyw4LDEyLDIuNSwxNTAsMF0sWyJjYWJsZV9mbHlfaW5jbGluZSIsMiwxMCwxNSwyLjUsOTAsMF0sWyJjYWJsZV9yb3dfbmV1dHJhbCIsMiw4LDEyLDIuNSxudWxsLDBdLFsiZmFjZV9wdWxsIiwyLDEyLDIwLDIuNSw5MCwwXV19LHsibiI6IkIgLSBFcGF1bGVzIC8gQnJhcyIsImkiOltbImRiX3Nob3VsZGVyX3N0YW5kaW5nIiwyLDYsMTAsMi41LDE1MCwwXSxbImNhYmxlX2xhdGVyYWxfcmFpc2VfdW5pIiw0LDEyLDIwLDIuNSw5MCwwXSxbImFyY2hlcl9wdWxsIiwzLDEyLDIwLDIuNSw5MCwwXSxbImRpcHNfdHJpY2VwcyIsMiw2LDEwLDIuNSwxNTAsMCxudWxsLFsib3ZlcmhlYWRfZXh0Il0sW1syLDEwLDE1LDIuNSwxNTBdXV0sWyJpbmNsaW5lX2N1cmwiLDIsMTAsMTUsMi41LDkwLDAsbnVsbCxbImJheWVzaWFuX2N1cmwiXSxbWzIsMTAsMTUsMi41LDkwXV1dLFsib3ZlcmhlYWRfZXh0IiwyLDEwLDE1LDIuNSw5MCwwLG51bGwsWyJwdXNoZG93bl91bmkiXSxbWzIsMTAsMTUsMi41LDkwXV1dLFsiaGFtbWVyX2N1cmwiLDIsMTAsMTUsMi41LDkwLDBdLFsiY3J1bmNoX21hY2hpbmUiLDMsMTIsMjAsMi41LG51bGwsMCxudWxsLFsiY3J1bmNoX2RlY2xpbmUiXSxbWzMsMTIsMjAsMi41LG51bGxdXV1dfSx7Im4iOiJDIC0gSmFtYmVzIiwiaSI6W1siaGFja19zcXVhdCIsMyw2LDEwLDUsMTUwLDAsbnVsbCxbImxlZ19wcmVzc19sb3ciXSxbWzMsOCwxMiw1LDE1MF1dXSxbImJhY2tfZXh0ZW5zaW9uX3dlaWdodGVkIiwzLDgsMTIsMi41LDE1MCwwXSxbImxlZ19leHRlbnNpb24iLDMsMTIsMTUsNSw5MCwwXSxbImxlZ19jdXJsX3NlYXRlZCIsMywxMCwxNSw1LDkwLDAsbnVsbCxbImxlZ19jdXJsX2x5aW5nIl0sW1szLDEwLDE1LDUsOTBdXV0sWyJoaXBfYWJkdWN0aW9uIiwzLDEyLDIwLDUsOTAsMF0sWyJzdGFuZGluZ19jYWxmIiw0LDEwLDE1LDUsOTAsMCxudWxsLFsiY2FsZl9wcmVzcyJdLFtbNCwxMCwxNSw1LDkwXV1dLFsiY3J1bmNoX21hY2hpbmUiLDMsMTIsMjAsMi41LDkwLDAsbnVsbCxbImhhbmdpbmdfbGVnX3JhaXNlIl0sW1szLDEwLDE1LDIuNSw5MF1dXV19XSwiYyI6W119'}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8827/'); pg.wait_for_timeout(1500)
        def tap(sel, w=700): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
        top = lambda: pg.locator('.sheet-wrap.open').last
        tap('[data-tab="workout"]'); tap('#main [data-a="progCreate"]', 900)
        ok(top().locator('[data-a="creatorPreview"]').count() == 2, 'catégorie avec les 2 splits du créateur')
        pg.screenshot(path='/tmp/t199a.png')
        for n, k in enumerate(('x2', 'x1')):
            if n: tap('#main [data-a="progCreate"]', 900)
            tap(f'.sheet-wrap.open [data-a="creatorPreview"][data-id="arnold_{k}"]', 900)
            pg.screenshot(path=f'/tmp/t199_{k}.png')
            if k == 'x1':
                top().locator('.group.ss').first.scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/t199_ss.png')
            tap('.sheet-wrap.open [data-a="copyCreator"]', 1200)
            same = pg.evaluate("""async code => { const E = await import('./js/engine.js'); const S = JSON.parse(localStorage.getItem('raptorgym.v1'));
                const ref = E.payloadToProgram(E.decodeShare('RG0:' + code), () => true, () => 'x'), got = S.programs.at(-1);
                const strip = p => JSON.stringify([p.name, p.freq || 1, p.days.map(d => d.items)]);
                return strip(ref) === strip(got); }""", CODES[k])
            ok(same, f'Arnold {k} ajouté : identique au code de partage')
            while pg.locator('.sheet-wrap.open').count(): tap('.sheet-wrap.open:last-of-type .sheet-head button', 900)
        ok(not errs, f'aucune erreur JS ({errs[:2]})')
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'))
