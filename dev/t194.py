# 1.94 : onglets d'une fiche ouverte par-dessus une autre (le contenu allait dans la fiche cachée dessous)
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8895'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
st = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': 'fr', 'sex': 'm'}, 'nutri': {'log': {}}, 'body': [], 'workouts': [], 'programs': []}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        pg = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block').new_page(); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
        pg.goto('http://localhost:8895/'); pg.wait_for_timeout(1500)
        top = lambda: pg.locator('.sheet-wrap.open').last
        def tap(s): top().locator(s).first.click(); pg.wait_for_timeout(900)
        def close(): tap('.sheet-head [data-a="closeSheet"]')
        on = lambda: top().locator('.seg-drag .on').inner_text()
        # muscle -> exercice -> onglet Muscles -> fiche complète -> « Comment il marche »
        pg.locator('.tabbar [data-tab="exercises"], .tabbar button').first.wait_for()
        pg.evaluate("document.querySelector('[data-a=\"openAnat\"]') || 0")
        pg.locator('.tabbar [data-tab="workout"]').click(); pg.wait_for_timeout(600)
        pg.locator('[data-a="openAnat"]').first.click(); pg.wait_for_timeout(900)
        tap('.row[data-a="muscle"][data-k="pecs"]')
        tap('#musIn [data-a="exDetail"][data-id="bench_press"]')
        tap('[data-a="exTab"][data-k="mus"]')
        tap('.tag[data-k="triceps"]')
        tap('[data-a="openAnat"][data-k="triceps"]')
        tap('[data-a="musTab"][data-k="how"]')
        ok(on() == 'Comment il marche' and 'Insertion' in top().inner_text(), 'fiche complète ouverte depuis un exercice : « Comment il marche » s’affiche')
        v = top().locator('.anat-zoom svg').get_attribute('viewBox'); ok(v not in ('0 0 724 1448', '724 0 724 1448'), f'zoom sur le muscle de la fiche du dessus ({v})')
        # fiche exercice ouverte par-dessus une autre : ses onglets marchent aussi
        tap('[data-a="musTab"][data-k="ex"]')
        tap('#musIn [data-a="exDetail"]')
        tap('[data-a="exTab"][data-k="mus"]'); ok(top().locator('.ex-fig svg').count() == 1 and top().locator('.mv-card').count() == 0, '2e fiche exercice : onglet Muscles affiché')
        tap('[data-a="exTab"][data-k="perf"]'); ok(top().locator('#exIn .ex-fig').count() == 0, '2e fiche exercice : onglet Mes perfs affiché')
        close()  # retour à la fiche triceps
        close()  # retour à la fiche Développé couché, restée sur Muscles
        ok(on() == 'Muscles' and top().locator('.ex-fig svg').count() == 1, 'retour : la fiche exercice est comme laissée')
        tap('[data-a="exTab"][data-k="do"]'); ok(top().locator('.mv-card').count() == 1, 'retour : Exécution répond')
        close()  # retour à la fiche pecs
        ok('Pector' in top().locator('.sheet-head').inner_text(), 'retour : fiche pecs')
        tap('[data-a="musTab"][data-k="how"]'); x = top().locator('#musIn').inner_text()
        ok('Insertion' in x and 'olécr' not in x.lower(), 'retour : la fiche pecs parle toujours des pecs')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
