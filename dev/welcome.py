# Test de la bienvenue (v1.29) : python3 dev/welcome.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Tout premier lancement → page 1 (réglages de base) → page 2 (4 questionnaires) → compléments → retour.
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8773'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
def st(pg): return json.loads(pg.evaluate("localStorage.getItem('raptorgym.v1')") or '{}')
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.goto('http://localhost:8773/'); pg.wait_for_timeout(1300)
        top = lambda: pg.locator('.sheet-wrap.open').last
        txt = top().inner_text()
        ok('Temps de repos' in txt and 'À la fin du repos' in txt, '1er lancement : page 1 = réglages de base')
        pg.screenshot(path='/tmp/wl1.png', full_page=False)
        top().locator('[data-a="wlRest"][data-k="fixed"]').click(); pg.wait_for_timeout(300)
        ok(top().locator('select[data-c="setRest"]').count() == 1, 'repos fixe → choix de la durée')
        top().locator('select[data-c="setRest"]').select_option('120'); pg.wait_for_timeout(300)
        ok(st(pg)['settings']['rest'] == 120, 'repos 2:00 enregistré')
        top().locator('[data-c="setSound"]').click(); pg.wait_for_timeout(200)
        top().locator('[data-c="setAwake"]').click(); pg.wait_for_timeout(200)
        s = st(pg)['settings']; ok(s['sound'] is False and s['awake'] is False, 'son et écran allumé coupés')
        top().locator('[data-a="welcomeLang"][data-k="en"]').click(); pg.wait_for_timeout(300)
        ok('When rest ends' in top().inner_text(), 'langue changée sur la page 1')
        top().locator('[data-a="welcomeLang"][data-k="fr"]').click(); pg.wait_for_timeout(300)
        top().locator('[data-a="wlSetupNext"]').last.click(); pg.wait_for_timeout(600)  # « Passer »
        txt = top().inner_text()
        ok('Pour bien démarrer'.upper() in txt.upper() and 'Mes compléments' in txt, 'page 2 : 4 étapes dont compléments')
        ok(st(pg)['settings'].get('setupDone') is True and st(pg)['settings']['rest'] == 120, 'Passer : réglages gardés, page 1 vue')
        pg.screenshot(path='/tmp/wl2.png')
        top().locator('[data-a="wlSetupBack"]').click(); pg.wait_for_timeout(500)
        ok('Temps de repos' in top().inner_text(), 'retour à la page 1')
        top().locator('[data-a="wlSetupNext"]').first.click(); pg.wait_for_timeout(500)
        # Questionnaire des compléments depuis la bienvenue : muscle + sommeil + endurance
        top().locator('[data-a="suppQuiz"]').click(); pg.wait_for_timeout(500)
        for g in ['muscle', 'sleep', 'endu']: top().locator(f'[data-a="sqPick"][data-v="{g}"]').click(); pg.wait_for_timeout(120)
        top().locator('[data-a="sqNext"]').click(); pg.wait_for_timeout(400)
        seen = []
        for i in range(20):
            q = top().locator('.qz-q').first.inner_text(); seen.append(q)
            if top().locator('.qz-head.done').count(): break
            if top().locator('[data-a="sqNext"]').count(): top().locator('[data-a="sqNext"]').click()
            else:
                opts = top().locator('[data-a="sqPick"]')
                pick = {'Ton souci': 2, 'manger assez': 2, 'plus d’1 h': 2, 'Tu as': 2}
                n = next((v for k, v in pick.items() if k in q), 1)
                opts.nth(min(n, opts.count()) - 1).click()
            pg.wait_for_timeout(450)
        print('   questions :', ' | '.join(seen))
        ok(any('manger assez' in q for q in seen) and any('plus d’1 h' in q for q in seen) and any('sommeil' in q for q in seen), '3 nouvelles questions posées')
        res = top().inner_text()
        ok('Gainer' in res, 'gainer proposé si on mange difficilement')
        pg.screenshot(path='/tmp/wl3.png')
        top().locator('.sheet-body [data-a="closeSheet"].btn-primary').click(); pg.wait_for_timeout(600)
        txt = top().inner_text()
        ok('Mes compléments' in txt and 'Refaire' in txt or 'refaire' in txt.lower(), 'retour à la bienvenue, étape 4 cochée')
        ok(st(pg).get('suppA', {}).get('appetite') is True, 'réponse appétit enregistrée')
        pg.screenshot(path='/tmp/wl4.png')
        top().locator('[data-a="welcomeLater"]').click(); pg.wait_for_timeout(600)
        main = pg.locator('#app, main').first.inner_text()
        ok('Mon matériel' in main and 'Mes compléments' not in main, 'carte « Termine de configurer » sans les compléments faits')
        # 2e lancement : plus de page 1
        pg.reload(); pg.wait_for_timeout(1000)
        ok(pg.locator('.sheet-wrap.open').count() == 0, '2e lancement (Plus tard) : pas de page de bienvenue forcée')
        pg.locator('.sug-btn[data-a="welcomeOpen"]').click(); pg.wait_for_timeout(600)
        ok('Pour bien démarrer'.upper() in top().inner_text().upper(), 'carte Continuer → page 2 directement')
        ok(not errs, f'0 erreur JS {errs[:3]}')
        ctx.close()
        # v1.30 : ancien utilisateur (welcome 'done', jamais vu la page) → la page s'ouvre une fois, puis la carte suffit
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        old = {'v': 1, 'welcome': 'done', 'settings': {'lang': 'fr', 'gear': ['gym']}, 'programs': [{'id': 'p', 'name': 'P', 'days': []}]}
        pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(old))}); sessionStorage.x = 1; }}")
        pg.goto('http://localhost:8773/'); pg.wait_for_timeout(1200)
        top = lambda: pg.locator('.sheet-wrap.open').last
        ok(pg.locator('.sheet-wrap.open').count() == 1 and 'Pour bien démarrer'.upper() in top().inner_text().upper(), 'ancien utilisateur jamais passé par la bienvenue : elle s’ouvre (page 2)')
        top().locator('.sheet-bg').click(position={'x': 20, 'y': 20}); pg.wait_for_timeout(600)
        main = pg.locator('#app, main').first.inner_text()
        ok('Calculer mes macros · Mes compléments' in main and 'Mon matériel' not in main, 'carte : macros + compléments (pas le matériel fait)')
        pg.reload(); pg.wait_for_timeout(1000)
        ok(pg.locator('.sheet-wrap.open').count() == 0, 'pas de 2e affichage forcé')
        pg.locator('.sug-x[data-a="welcomeSkip"]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('[data-a="welcomeOpen"].sug-btn').count() == 0, 'croix : carte masquée')
        ok(not errs, f'ancien utilisateur : 0 erreur JS {errs[:3]}')
        ctx.close(); b.close()
finally:
    srv.terminate()
print('TOUT EST OK' if not bad else f'{len(bad)} échec(s)')
