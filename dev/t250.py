# Test de la 2.5 : python3 dev/t250.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers) ; captures si SHOT=dossier
# Mouvement en 3D dans la fiche : chargement, vues, lecture, vitesse, rotation au doigt, plein écran, fiche empilée, réglage, secours 2D, 3 langues.
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8950'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
bad = []; errs = []; SHOT = os.environ.get('SHOT')
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
def state(lang='fr', **s): return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'custom': [], 'body': [], 'programs': [], 'nutri': {'profile': None, 'targets': None, 'log': {}}, 'settings': dict({'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off'}, **s)}
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=GL)
        def page(st, w=393, scheme='dark', br=b, init=''):
            pg = br.new_context(viewport={'width': w, 'height': 852}, color_scheme=scheme, service_workers='block', has_touch=True, device_scale_factor=2 if SHOT else 1).new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type in ('warning', 'error') and '3D' in m.text and errs.append(m.text)); pg.req = []; pg.on('request', lambda r: 'mv3d/' in r.url and pg.req.append(r.url.split('mv3d/')[1]))
            pg.add_init_script(init + f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});"); pg.goto('http://localhost:8950/'); pg.wait_for_timeout(600); return pg
        tap = lambda pg, s, w=250: (pg.locator(s).last.dispatch_event('click'), pg.wait_for_timeout(w))
        def fiche(pg, i): pg.evaluate("i => { const b = document.createElement('button'); b.dataset.a = 'exDetail'; b.dataset.id = i; document.body.append(b); b.click(); b.remove(); }", i)
        on = lambda pg, n=1: pg.wait_for_function("n => document.querySelectorAll('.m3-box.on').length >= n", arg=n, timeout=25000)
        eng = lambda pg, e: pg.evaluate("e => (V => eval(e))([...document.querySelectorAll('.m3-box')].at(-1).api.engine())", e)
        shot = lambda pg, n: SHOT and pg.screenshot(path=f'{SHOT}/{n}.png')
        pg = page(state(look='beast')); fiche(pg, 'squat'); on(pg); pg.wait_for_timeout(500); shot(pg, '3d-squat')
        ok(pg.locator('.m3-box svg').count() == 0 and pg.locator('.m3-cv').count() == 1, 'fiche : mannequin 3D affiché à la place du 2D'); ok(sorted(set(pg.req)) == ['m.gz', 'three.js'], f'seuls le moteur et le corps homme sont chargés {sorted(set(pg.req))}')
        ok(re.search(r'\d s', pg.locator('#mvPh').inner_text()) is not None, 'phase du tempo affichée'); ok(pg.locator('.ta-cur').evaluate('e => e.style.left') != '', 'barre du tempo calée sur la 3D')
        tap(pg, '[data-a="m3View"][data-k="back"]', 1200); ok(abs(abs(eng(pg, 'V.az % (2 * Math.PI)')) - 3.14) < .1 and pg.locator('[data-a="m3View"].on').inner_text() == 'Dos', 'vue de dos'); shot(pg, '3d-dos')
        tap(pg, '[data-a="m3Play"]'); a = eng(pg, 'V.last'); pg.wait_for_timeout(500); ok(eng(pg, 'V.last') == a, 'pause'); tap(pg, '[data-a="m3Play"]', 500); ok(eng(pg, 'V.holder.play'), 'lecture')
        tap(pg, '[data-a="m3Speed"]'); ok(pg.locator('[data-a="m3Speed"]').inner_text() == '0,5×' and eng(pg, 'V.holder.speed') == .5, 'vitesse 0,5×')
        bx = pg.locator('.m3-box').bounding_box(); x, y = bx['x'] + 200, bx['y'] + 150; az = eng(pg, 'V.az'); pg.mouse.move(x, y); pg.mouse.down(); [pg.mouse.move(x - 15 * i, y + i) for i in range(1, 8)]; pg.mouse.up(); ok(abs(eng(pg, 'V.az') - az) > .4 and pg.locator('.sheet-wrap.open').count() == 1, 'glisser tourne le mannequin, la fiche reste ouverte')
        tap(pg, '[data-a="m3Full"]', 500); on(pg, 2); pg.wait_for_timeout(700); shot(pg, '3d-plein'); ok(pg.locator('.m3-full .m3-cv').count() == 1 and pg.locator('.m3-leg span').count() >= 1, 'plein écran avec légende')
        bx = pg.locator('.m3-full .m3-box').bounding_box(); x, y = bx['x'] + 150, bx['y'] + 150; e0 = eng(pg, 'V.el_'); pg.mouse.move(x, y); pg.mouse.down(); [pg.mouse.move(x, y + 15 * i) for i in range(1, 8)]; pg.mouse.up(); ok(eng(pg, 'V.el_') > e0 + .3, 'plein écran : incliner'); pg.mouse.wheel(0, -400); pg.wait_for_timeout(200); ok(eng(pg, 'V.zoom') > 1.3, 'plein écran : zoomer')
        tap(pg, '.m3-full ~ *, .m3-sheet [data-a="closeSheet"]', 900); ok(pg.locator('.mv-card .m3-cv').count() == 1, 'fermer le plein écran rend la 3D à la fiche')
        fiche(pg, 'bench_press'); pg.wait_for_timeout(1200); ok(eng(pg, 'V.e.id') == 'bench_press', 'fiche empilée : son propre mouvement'); pg.locator('.sheet-wrap').last.locator('.sheet-head [data-a="closeSheet"]').dispatch_event('click'); pg.wait_for_timeout(900); ok(eng(pg, 'V.e.id') == 'squat', 'retour à la fiche du dessous')
        tap(pg, '[data-a="exTab"][data-k="mus"]', 700); tap(pg, '[data-a="exTab"][data-k="do"]', 900); ok(pg.locator('.mv-card .m3-cv').count() == 1, 'aller-retour entre les onglets de la fiche'); pg.context.close()
        # femme, clair, exercice chronométré
        pg = page(state(sex='f'), scheme='light'); fiche(pg, 'plank'); on(pg); pg.wait_for_timeout(500); ok('f.gz' in pg.req and 'm.gz' not in pg.req and pg.locator('.mv-ph').count() == 0, 'femme : son corps, exercice chronométré sans tempo'); tap(pg, '.sheet [data-a="closeSheet"]', 500); fiche(pg, 'hip_thrust'); on(pg); pg.wait_for_timeout(700); shot(pg, '3d-femme'); pg.context.close()
        # réglage
        pg = page(state()); tap(pg, '[data-a="openSettings"], [data-tab="settings"]', 500)
        if pg.locator('[data-a="setOpen"][data-k="look"]').count(): tap(pg, '[data-a="setOpen"][data-k="look"]', 400)
        ok(pg.locator('[data-c="set3d"]').count() == 1, 'réglage « Mouvement en 3D » dans Apparence'); pg.locator('[data-c="set3d"]').evaluate('e => e.click()'); pg.wait_for_timeout(300); fiche(pg, 'squat'); pg.wait_for_timeout(900); ok(pg.locator('.m3-box').count() == 0 and pg.locator('svg.mv-fig').count() == 1 and not pg.req, 'désactivé : bonhomme 2D, rien de téléchargé'); pg.context.close()
        # fichier 3D introuvable : secours
        pg = page(state()); pg.route('**/mv3d/*.gz', lambda r: r.abort()); n0 = len(errs); fiche(pg, 'squat'); pg.wait_for_timeout(1500); ok(pg.locator('.m3-box.no3d svg.mv-fig').count() == 1 and pg.locator('.m3-bar').first.is_hidden(), 'hors connexion sans la 3D : bonhomme 2D'); del errs[n0:]; pg.context.close()
        pg = page(state(), init="HTMLCanvasElement.prototype.getContext = (g => function (t, ...a) { return t === 'webgl2' ? null : g.call(this, t, ...a); })(HTMLCanvasElement.prototype.getContext);"); fiche(pg, 'squat'); pg.wait_for_timeout(700); ok(pg.locator('.m3-box').count() == 0 and pg.locator('svg.mv-fig').count() == 1, 'téléphone sans WebGL 2 : bonhomme 2D'); pg.context.close()
        for lang in ['en', 'it', 'fr']:
            pg = page(state(lang), w=320); fiche(pg, 'deadlift'); on(pg); ok(pg.evaluate("(b => b.scrollWidth <= b.clientWidth && [...b.querySelectorAll('button')].every(x => x.scrollWidth <= x.clientWidth + 1))(document.querySelector('.m3-bar'))"), f'{lang} 320 px : commandes entières'); tap(pg, '[data-a="m3Full"]', 500); on(pg, 2); tx = pg.locator('.m3-sheet').inner_text(); ok(not re.search(r'\bm3[A-Z_]\w*|undefined|NaN', tx), f'{lang} : textes complets'); shot(pg, f'3d-320-{lang}'); pg.context.close()
        sw = open(f'{root}/sw.js').read(); ok("'js/move3d.js'" in sw and "'js/pose3d.js'" in sw and 'k !== C3D' in sw, 'sw.js : fichiers listés, cache 3D gardé'); ok(not errs, f'aucune erreur {errs[:3]}'); b.close()
finally: srv.kill()
print('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
