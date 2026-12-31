# 2.0 : carnet en libre accès + « Tes lectures » (fiches conseillées, page de présentation, carte d'accueil jusqu'à « Lu »)
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8900'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
# un utilisateur déjà configuré (les 4 questionnaires faits) qui n'a jamais vu la page
full = {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'setupHide': True, 'lastBackup': int(time.time() * 1000),
    'settings': {'lang': 'fr', 'sex': 'm', 'gear': ['gym'], 'prio': ['pecs', 'dos']}, 'workouts': [],
    'programs': [{'id': 'p', 'name': 'P', 'days': [{'id': 'd', 'name': 'S1', 'items': []}]}],
    'nutri': {'log': {}, 'profile': {'sex': 'm', 'birth': '2008-01-01', 'height': 178, 'weight': 70, 'activity': 1.55, 'goal': 'gain', 'rate': 0.25, 'prot': 'auto', 'fat': 'auto'}, 'targets': {'kcal': 2800, 'p': 130, 'c': 350, 'f': 80, 'fib': 35}},
    'suppA': {'goals': ['muscle'], 'minor': False, 'diet': 'omni', 'prot': 'some', 'fish': False, 'sun': False, 'health': [], 'budget': 0, 'sex': 'm'}}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, **kw):
            cx = b.new_context(viewport={'width': 393, 'height': 852}, is_mobile=True, has_touch=True, **kw); pg = cx.new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8900/'); pg.wait_for_timeout(1600); return cx, pg
        S = lambda pg: json.loads(pg.evaluate("localStorage.getItem('raptorgym.v1')"))
        top = lambda pg: pg.locator('.sheet-wrap.open').last
        cx, pg = page(full)
        ok(pg.locator('.sheet-wrap.open').count() == 1 and 'Tes lectures' in top(pg).inner_text(), 'jamais vue : la page s’ouvre au lancement')
        txt = top(pg).inner_text()
        ok('Pour commencer'.upper() in txt.upper() and 'Tes muscles prioritaires'.upper() in txt.upper() and 'Pectoraux et dentelé antérieur' in txt and 'La créatine' in txt, 'fiches selon les réponses (débutant, pecs, créatine)')
        ok(top(pg).locator('[data-a="readFinish"]').count() == 0, 'tout est rempli : pas de bouton « Finir les questionnaires »')
        pg.screenshot(path='/tmp/t200a.png')
        top(pg).locator('[data-a="readSetLvl"][data-k="i"]').click(); pg.wait_for_timeout(500)
        ok('Pour consolider'.upper() in top(pg).inner_text().upper(), 'niveau changé : la liste suit')
        first = top(pg).locator('.group [data-a="carnetOpen"]').first; n = first.get_attribute('data-n'); first.click(); pg.wait_for_timeout(1800)
        fr = pg.frame_locator('.carnet-wrap iframe')
        ok(fr.locator(f'#fiche-{n} h1').is_visible(), f'toucher une ligne ouvre la fiche {n}, sans code')
        pg.screenshot(path='/tmp/t200b.png')
        fr.locator(f'#fiche-{n}').get_by_text('J’ai lu cette fiche').click(); pg.wait_for_timeout(300)
        pg.locator('.carnet-bar button').click(); pg.wait_for_timeout(500)
        ok(top(pg).locator(f'[data-n="{n}"] .wl-ok').count() == 1, 'fiche lue : cochée dans la liste')
        top(pg).locator('.btn-tinted[data-a="closeSheet"]').click(); pg.wait_for_timeout(600)
        card = pg.locator('#main .sug.home', has_text='Tes lectures')
        ok(card.count() == 1 and 'lues : 1' in card.inner_text(), '« Plus tard » : la carte reste sur l’accueil (1 lue)')
        pg.screenshot(path='/tmp/t200c.png')
        pg.reload(); pg.wait_for_timeout(1600)
        ok(pg.locator('.sheet-wrap.open').count() == 0 and card.count() == 1, 'ne se rouvre pas seule, la carte est toujours là')
        card.locator('[data-a="readDone"]').click(); pg.wait_for_timeout(500)
        ok(card.count() == 0 and S(pg)['reading']['ok'] is True, '« Lu » : la carte disparaît')
        ok(pg.locator('#main [data-a="carnetOpen"]').count() == 1, 'accueil : le carnet reste accessible')
        pg.locator('.tabbar [data-tab="settings"]').click(); pg.wait_for_timeout(400); pg.locator('[data-a="setOpen"][data-k="about"]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('#main [data-a="readOpen"]').count() == 1 and pg.locator('[data-a="carnetCode"]').count() == 0, 'Réglages → À propos : mes lectures, plus de code')
        pg.locator('#main [data-a="readOpen"]').click(); pg.wait_for_timeout(700)
        ok(top(pg).locator('[data-a="readDone"]').count() == 0, 'déjà lue : plus de bouton « Marquer comme lu »')
        cx.close()
        # configuration pas finie : la page apparaît quand même, puis revient une fois quand tout est fait
        half = {k: v for k, v in full.items() if k != 'suppA'}
        cx, pg = page(half)
        ok(top(pg).locator('[data-a="readFinish"]').count() == 1, 'questionnaires pas finis : liste quand même + bouton pour finir')
        top(pg).locator('.btn-primary[data-a="readDone"]').click(); pg.wait_for_timeout(600)
        ok(pg.locator('#main .sug.home', has_text='Tes lectures').count() == 0, '« Marquer comme lu » depuis la page')
        top(pg) if pg.locator('.sheet-wrap.open').count() else None
        pg.locator('.tabbar [data-tab="settings"]').click(); pg.wait_for_timeout(400); pg.locator('[data-a="setOpen"][data-k="about"]').click(); pg.wait_for_timeout(400)
        pg.locator('#main [data-a="welcomeSee"]').click(); pg.wait_for_timeout(700); top(pg).locator('[data-a="wlSkip"]').count()
        for _ in range(6):
            if top(pg).locator('[data-a="wlNext"]').count(): top(pg).locator('[data-a="wlNext"]').click(); pg.wait_for_timeout(500)
        top(pg).locator('[data-a="suppQuiz"]').click(); pg.wait_for_timeout(700)
        for _ in range(20):
            s = top(pg)
            if s.locator('.qz-head.done').count(): break
            if s.locator('[data-a="sqNext"]').count():
                if s.locator('[data-a="sqNext"]').is_disabled(): s.locator('[data-a="sqPick"]').first.click(); pg.wait_for_timeout(200)
                s.locator('[data-a="sqNext"]').click()
            else: s.locator('[data-a="sqPick"]').first.click()
            pg.wait_for_timeout(500)
        top(pg).locator('.sheet-head [data-a="closeSheet"].bold').click(); pg.wait_for_timeout(700)
        ok('Pour bien démarrer'.upper() in top(pg).inner_text().upper(), 'retour à la bienvenue')
        top(pg).locator('[data-a="welcomeDone"]').click(); pg.wait_for_timeout(1500)
        ok(pg.locator('.sheet-wrap.open').count() == 1 and 'Tes lectures' in top(pg).inner_text(), 'tout est fait : la page s’ouvre')
        ok(S(pg)['reading'] == {**S(pg)['reading'], 'full': True, 'ok': False}, 'nouvelle liste : à lire de nouveau')
        cx.close()
        # réponses du questionnaire du programme gardées
        cx, pg = page({**full, 'reading': {'shown': True, 'full': True, 'ok': True}})
        pg.locator('#main [data-a="progCreate"]').click(); pg.wait_for_timeout(500); top(pg).locator('[data-a="quizOpen"]').click(); pg.wait_for_timeout(600)
        for v in ('3', 'a', '60', 'f'):
            top(pg).locator(f'.qz-opt[data-v="{v}"]').click(); pg.wait_for_timeout(500)
        top(pg).locator('[data-a="qzNext"]').click(); pg.wait_for_timeout(500)
        ok(S(pg).get('quizA', {}).get('lvl') == 'a' and S(pg)['quizA'].get('goal') == 'f', 'niveau et objectif gardés')
        cx.close()
        # hors connexion et anglais
        cx, pg = page({**full, 'settings': {**full['settings'], 'lang': 'en'}})
        ok('Your reading list' in top(pg).inner_text(), 'anglais')
        pg.evaluate('navigator.serviceWorker.ready.then(() => 1)'); pg.wait_for_timeout(2500)
        cx.set_offline(True); pg.reload(); pg.wait_for_timeout(1600)
        pg.locator('#main [data-a="carnetOpen"]').click(); pg.wait_for_timeout(2000)
        ok(pg.locator('.carnet-wrap').count() == 1, 'hors connexion : le carnet s’ouvre')
        cx.close()
        ok(not errs, f'aucune erreur JS {errs[:3]}')
        b.close()
finally:
    srv.terminate()
print('TOUT EST OK' if not bad else f'{len(bad)} échec(s)')
sys.exit(1 if bad else 0)
