# Test de la bienvenue (v1.29, refait en v1.34 : 4 écrans d'affilée) : python3 dev/welcome.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Tout premier lancement → écrans langue / repos / fin du repos / écran allumé → « Pour bien démarrer » (4 questionnaires) → compléments → retour.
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
        shot = lambda n: pg.screenshot(path=f'/tmp/wl_{n}.png')
        nxt = lambda: (top().locator('[data-a="wlNext"]').click(), pg.wait_for_timeout(500))
        # écran 1 : langue seule
        txt = top().inner_text()
        ok('Bienvenue dans Raptor Gym' in txt and 'Français' in txt and 'Temps de repos' not in txt, 'écran 1 = langue seule')
        shot('1_lang')
        top().locator('[data-a="welcomeLang"][data-k="en"]').click(); pg.wait_for_timeout(300)
        ok('Welcome to Raptor Gym' in top().inner_text() and st(pg)['settings']['lang'] == 'en', 'langue changée (EN) sur l’écran 1')
        top().locator('[data-a="welcomeLang"][data-k="fr"]').click(); pg.wait_for_timeout(300)
        ok(top().locator('[data-a="wlBack"]').count() == 0 and top().locator('[data-a="wlSkip"]').count() == 0, 'écran 1 : ni retour ni Passer')
        top().locator('[data-a="setUnit"][data-k="lb"]').click(); pg.wait_for_timeout(300)
        ok(st(pg)['settings']['unit'] == 'lb' and 'on' in top().locator('[data-a="setUnit"][data-k="lb"]').get_attribute('class'), 'unité lb choisie sur l’écran 1')
        top().locator('[data-a="setUnit"][data-k="kg"]').click(); pg.wait_for_timeout(300)
        # 1.84 : homme / femme
        ok(top().locator('[data-a="wlSex"].on').count() == 0, 'sexe inconnu : rien de coché')
        top().locator('[data-a="wlSex"][data-k="f"]').click(); pg.wait_for_timeout(300)
        ok(st(pg)['settings']['sex'] == 'f' and 'on' in top().locator('[data-a="wlSex"][data-k="f"]').get_attribute('class'), 'Femme choisie et cochée')
        ok(pg.evaluate("(() => { const m = document.querySelector('.sheet-wrap.open .ob-main'); return m.scrollHeight <= m.clientHeight + 1 })()"), 'écran 1 tient sans défiler')
        shot('1b_sex')
        nxt()
        # écran « Ton style » (1.82)
        ok('Ton style' in top().inner_text() and top().locator('[data-a="setLook"]').count() == 14, 'écran 2 = style (14 esthétiques)')
        top().locator('[data-a="setTheme"][data-k="dark"]').click(); pg.wait_for_timeout(300)
        top().locator('[data-a="setAccent"]').nth(2).click(); pg.wait_for_timeout(300)
        ok(st(pg)['settings']['theme'] == 'dark' and st(pg)['settings']['accent'] != '#0A84FF', 'thème et couleur enregistrés')
        shot('2a_look_classic')
        top().locator('[data-a="setLook"][data-k="zen"]').scroll_into_view_if_needed(); y = top().locator('.ob-main').evaluate('e => e.scrollTop')
        top().locator('[data-a="setLook"][data-k="zen"]').click(); pg.wait_for_timeout(500)
        ok(st(pg)['settings']['look'] == 'zen' and 'on' in top().locator('[data-a="setLook"][data-k="zen"]').get_attribute('class'), 'esthétique choisie et cochée')
        y2 = top().locator('.ob-main').evaluate('e => [e.scrollTop, e.scrollHeight, e.clientHeight]'); print('   scroll', y, y2)
        ok(abs(y2[0] - y) < 80 and y > 0, 'la liste ne remonte pas au toucher')
        shot('2b_look_zen')
        top().locator('[data-a="setLook"][data-k="classic"]').click(); pg.wait_for_timeout(300)
        nxt()
        ok(top().locator('.ob-main').evaluate('e => e.scrollTop') == 0, 'écran suivant : en haut')
        # écran repos entre les séries
        txt = top().inner_text()
        ok('Temps de repos entre les séries' in txt and 'Conseillé' in txt, 'écran 2 = repos entre les séries')
        shot('2_rest_auto')
        top().locator('[data-a="wlRest"][data-k="fixed"]').click(); pg.wait_for_timeout(300)
        ok(top().locator('.ob-chip').count() == 11, 'repos fixe → 11 durées au choix')
        top().locator('.ob-chip', has_text='2:00').click(); pg.wait_for_timeout(300)
        ok(st(pg)['settings']['rest'] == 120, 'repos 2:00 enregistré')
        shot('3_rest_fixed')
        nxt()
        # écran 3 : fin du repos
        txt = top().inner_text()
        ok('À la fin du repos' in txt and 'Son' in txt and 'Vibration' in txt, 'écran 3 = fin du repos')
        top().locator('[data-c="setSound"]').click(); pg.wait_for_timeout(200)
        ok(st(pg)['settings']['sound'] is False, 'son coupé')
        shot('4_end')
        nxt()
        # écran 4 : écran allumé
        ok('Écran allumé pendant la séance' in top().inner_text(), 'écran 4 = écran allumé')
        top().locator('[data-c="setAwake"]').click(); pg.wait_for_timeout(200)
        ok(st(pg)['settings']['awake'] is False, 'écran allumé coupé')
        shot('5_awake')
        # retour puis avance
        top().locator('[data-a="wlBack"]').click(); pg.wait_for_timeout(450)
        ok('À la fin du repos' in top().inner_text(), 'flèche retour : écran 3')
        nxt()
        nxt()
        txt = top().inner_text()
        ok('Pour bien démarrer'.upper() in txt.upper() and 'Mes compléments' in txt, 'après l’écran 4 : « Pour bien démarrer » (4 étapes)')
        ok(st(pg)['settings'].get('setupDone') is True and st(pg)['settings']['rest'] == 120, 'réglages gardés, écrans vus')
        shot('6_steps')
        top().locator('[data-a="wlBack"]').click(); pg.wait_for_timeout(500)
        ok('Écran allumé pendant la séance' in top().inner_text(), 'retour depuis « Pour bien démarrer » : écran 4')
        # « Passer » saute les écrans restants
        top().locator('[data-a="wlBack"]').click(); pg.wait_for_timeout(400)
        top().locator('[data-a="wlBack"]').click(); pg.wait_for_timeout(400)
        ok('Temps de repos entre les séries' in top().inner_text(), 'retour à l’écran 2')
        top().locator('[data-a="wlSkip"]').click(); pg.wait_for_timeout(500)
        ok('Pour bien démarrer'.upper() in top().inner_text().upper() and st(pg)['settings']['rest'] == 120, 'Passer → « Pour bien démarrer », réglages gardés')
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
        # Réglages → « Revoir la page de bienvenue » : repart de l'écran 1 (langue)
        pg.locator('[data-tab="settings"]').first.click(); pg.wait_for_timeout(500)  # 1.36 : Réglages = onglet
        pg.locator('#main [data-a="setOpen"][data-k="about"]').click(); pg.wait_for_timeout(400)  # 1.51 : rubriques
        pg.locator('#main [data-a="welcomeSee"]').click(); pg.wait_for_timeout(700)
        ok('Bienvenue dans Raptor Gym' in top().inner_text() and 'Français' in top().inner_text(), 'Réglages → Revoir la bienvenue : écran 1 (langue)')
        pg.screenshot(path='/tmp/wl_7_see.png')
        top().locator('[data-a="wlSkip"]').count() == 0 and None
        # 2e lancement : plus de page 1
        pg.reload(); pg.wait_for_timeout(1000)
        top_ = pg.locator('.sheet-wrap.open').last
        ok(pg.locator('.sheet-wrap.open').count() == 1 and 'Tes lectures' in top_.inner_text(), '2e lancement (Plus tard) : pas de bienvenue forcée, « Tes lectures » apparaît')
        top_.locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(600)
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
        top().locator('[data-a="welcomeLater"]').click(); pg.wait_for_timeout(600)
        main = pg.locator('#app, main').first.inner_text()
        ok('Calculer mes macros · Mes compléments' in main and 'Mon matériel' not in main, 'carte : macros + compléments (pas le matériel fait)')
        pg.reload(); pg.wait_for_timeout(1000)
        ok('Tes lectures' in top().inner_text() and 'Pour bien démarrer'.upper() not in top().inner_text().upper(), 'pas de 2e bienvenue forcée ; « Tes lectures » apparaît')
        top().locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(600)
        pg.reload(); pg.wait_for_timeout(1500)
        ok(pg.locator('.sheet-wrap.open').count() == 0, '« Tes lectures » ne revient pas toute seule')
        pg.locator('.sug-x[data-a="welcomeSkip"]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('[data-a="welcomeOpen"].sug-btn').count() == 0, 'croix : carte masquée')
        ok(not errs, f'ancien utilisateur : 0 erreur JS {errs[:3]}')
        ctx.close(); b.close()
finally:
    srv.terminate()
print('TOUT EST OK' if not bad else f'{len(bad)} échec(s)')
