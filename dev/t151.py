# Test de la 1.51 : python3 dev/t151.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Réglages en rubriques, 7 esthétiques (palette, accent suivi ou non, thème imposé), rappels de l'accueil repliés, 3 langues.
import json, os, subprocess, time, sys
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8791'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
EX = 'db_shoulder_standing'
now = int(time.time() * 1000); D = 864e5
def state(lang, extra=None):
    day = {'id': 'd1', 'name': 'Jour test', 'items': [{'exId': EX, 'sets': 2, 'min': 8, 'max': 12, 'inc': 2, 'rest': None, 'ss': False}]}
    ws = [{'id': f'w{i}', 'start': now - (7 + i) * D, 'end': now - (7 + i) * D + 3000e3, 'name': 'Jour test', 'programId': 'p1', 'dayId': 'd1', 'notes': '',
           'exercises': [{'exId': EX, 'notes': '', 'sets': [{'w': 18, 'r': 9, 'rpe': 8, 'type': 'n', 'done': True}]}]} for i in range(4)]
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': ws, 'custom': [], 'body': [], 'programs': [{'id': 'p1', 'name': 'Prog', 'days': [day]}],
            'settings': dict({'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off'}, **(extra or {}))}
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
            pg.goto('http://localhost:8791/'); pg.wait_for_timeout(1500)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            root_attr = lambda a: pg.evaluate(f"document.documentElement.{a}")
            var = lambda v: pg.evaluate(f"getComputedStyle(document.documentElement).getPropertyValue('{v}').trim()")
            def tap(sel, w=450): pg.locator(sel).first.dispatch_event("click"); pg.wait_for_timeout(w)  # 1.52 : la section Profils pousse les rubriques sous la barre d’onglets
            # ---- Accueil : 2 rappels visibles, le reste replié (2.2 : la carte « Tes lectures » est toujours visible, à part) ----
            HOME = '#main .sug.home:not(:has([data-a="readOpen"])), #main .fg-card'
            tap('[data-tab="workout"]')
            n = pg.locator(HOME).count()
            more = pg.locator('#main .home-more').count()
            ok(n == 2 and more == 1, f'{lang} : accueil = 2 rappels + bouton « voir les autres » (n={n}, bouton={more})')
            if more:
                pg.locator('#main .home-more').dispatch_event('click'); pg.wait_for_timeout(400); ok(pg.locator(HOME).count() > 2, f'{lang} : rappels dépliés')
                pg.locator('#main .home-more').dispatch_event('click'); pg.wait_for_timeout(400)
                ok(pg.locator(HOME).count() == 2, f'{lang} : rappels repliés')
            # ---- Réglages : menu de rubriques ----
            tap('[data-tab="settings"]')
            ok(pg.locator('#main .set-hub [data-a="setOpen"]').count() == 8, f'{lang} : 8 rubriques dans Réglages')
            ok(pg.locator('#main [data-a="setTheme"]').count() == 0, f'{lang} : plus de réglages en vrac sur la page d’entrée')
            for k, sel in [('session', '[data-c="setSound"]'), ('program', '.qzs'), ('track', '[data-c="setWater"]'), ('device', '[data-a="setLang"]'), ('ai', '[data-a="aiSetup"]'), ('data', '[data-a="exportData"]'), ('about', '[data-a="welcomeSee"]')]:
                tap(f'#main [data-a="setOpen"][data-k="{k}"]'); c = pg.locator(f'#main {sel}').count()
                ok(c >= 1, f'{lang} : rubrique « {k} » contient son réglage')
                tap('#main [data-a="setOpen"][data-k=""]')
            # ---- Esthétiques ----
            tap('#main [data-a="setOpen"][data-k="look"]')
            ok(pg.locator('#main .lk').count() == 15, f'{lang} : 15 esthétiques proposées')
            ok(pg.locator('#main [data-c="setLookAcc"]').count() == 0, f'{lang} : pas d’interrupteur d’accent en Classique')
            exp = {'iris': ('#6F51D6', False), 'beast': ('#E5202E', True), 'clean': ('#E27D96', False), 'neon': ('#00E5FF', True), 'jurassic': ('#B6F23A', True), 'mono': ('#0B0B0B', False), 'retro': ('#FFD60A', True)}
            for k, (acc, forced) in exp.items():
                tap(f'#main .lk[data-k="{k}"]')
                ok(root_attr('dataset.look') == k and st()['settings']['look'] == k, f'{lang} : {k} appliquée et enregistrée')
                ok(var('--accent').upper() == acc, f'{lang} : {k} accent {acc} (lu {var("--accent")})')
                ok(var('--bg') != '' and var('--card') != '', f'{lang} : {k} palette posée')
                if forced: ok(root_attr('classList.contains("dark")') is True, f'{lang} : {k} impose le thème sombre')
                ok(pg.locator('#main .frow.dis .swatches').count() == 1, f'{lang} : {k} grise le choix de couleur (suit l’esthétique)')
                if lang == 'fr' and k in ('beast', 'clean', 'retro'): pg.screenshot(path=f'/tmp/t151_{k}.png')
            # accent perso quand l'interrupteur est coupé
            tap('#main .lk[data-k="beast"]'); pg.locator('#main input[data-c="setLookAcc"]').uncheck(); pg.wait_for_timeout(300)
            ok(var('--accent').upper() == st()['settings']['accent'].upper(), f'{lang} : accent coupé → ta couleur ({var("--accent")})')
            ok(pg.locator('#main .frow.dis .swatches').count() == 0, f'{lang} : choix de couleur de nouveau libre')
            pg.locator('#main input[data-c="setLookAcc"]').check(); pg.wait_for_timeout(300)
            ok(var('--accent').upper() == '#E5202E', f'{lang} : accent rallumé')
            # persistance
            pg.reload(); pg.wait_for_timeout(1200)
            ok(root_attr('dataset.look') == 'beast', f'{lang} : esthétique gardée après relance')
            # retour à Classique : plus de data-look, couleurs d'origine
            tap('[data-tab="settings"]'); tap('#main [data-a="setOpen"][data-k="look"]'); tap('#main .lk[data-k="classic"]')
            ok(root_attr('dataset.look') is None and pg.evaluate("document.documentElement.style.getPropertyValue('--bg')") == '' and var('--accent').upper() == st()['settings']['accent'].upper(), f'{lang} : Classique rend les couleurs d’origine')
            # clair / sombre libres en Clean et Mono
            tap('#main .lk[data-k="clean"]'); pg.locator('#main [data-a="setTheme"][data-k="dark"]').click(); pg.wait_for_timeout(300)
            ok(root_attr('classList.contains("dark")') is True and var('--bg').upper() == '#1B1417', f'{lang} : Clean en sombre')
            pg.locator('#main [data-a="setTheme"][data-k="light"]').click(); pg.wait_for_timeout(300)
            ok(root_attr('classList.contains("dark")') is False and var('--bg').upper() == '#FBF5F0', f'{lang} : Clean en clair')
            # toutes les vues sous une esthétique : aucune erreur
            for tb in ('workout', 'progress', 'nutrition', 'avatar', 'settings'): tap(f'[data-tab="{tb}"]', 350)
            ok(not errs, f'{lang} : aucune erreur JS {errs[:3]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST BON' if not bad else f'{len(bad)} échec(s) : ' + ' | '.join(bad)))
sys.exit(1 if bad else 0)
