# 1.88 : bulle de la barre d'onglets, flamme, détail de la semaine, calendrier en premier, fiches en onglets, sélecteurs de Corps
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8888'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
now = 1781600000000; H = 36e5 # mardi 16 juin 2026
mk = lambda x, w, r=8, n=3: {'exId': x, 'notes': '', 'sets': [{'w': w, 'r': r, 'rpe': '', 'type': 'n', 'done': True}] * n}
it = lambda x: {'exId': x, 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False}
def state(lang='fr', look='beast', **k):
    W = [(26, 'bench_press', 85), (50, 'lat_pulldown', 60), (98, 'squat', 90), (170, 'bench_press', 80), (195, 'squat', 85), (220, 'lat_pulldown', 57), (340, 'bench_press', 80)]
    ws = [{'id': str(i), 'start': now - d * H, 'end': now - d * H + H, 'name': f'S{i}', 'notes': '', 'programId': 'p', 'exercises': [mk(x, w)]} for i, (d, x, w) in enumerate(W)]
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True, 'sex': 'm', 'look': look}, 'nutri': {'log': {}}, 'body': [{'id': 'b', 'ts': now - 99 * H, 'w': 75}], 'workouts': ws,
            'programs': [{'id': 'p', 'name': 'PPL', 'days': [{'id': a, 'name': a, 'items': [it(x)]} for a, x in [('Push', 'bench_press'), ('Pull', 'lat_pulldown'), ('Legs', 'squat')]]}], **k}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, w=393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, color_scheme='dark', timezone_id='Europe/Paris', service_workers='block').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8888/'); pg.clock.run_for(3000); return pg
        def tap(pg, s): pg.locator(s).last.click(); pg.clock.run_for(900)
        def close(pg): tap(pg, '.sheet-wrap.open [data-a="closeSheet"]')
        # barre d'onglets : rien de carré derrière la bulle, dans aucune esthétique
        for lk in ['classic', 'iris', 'beast', 'gymbro', 'gymgirl', 'clean', 'goth', 'neon', 'jurassic', 'mono', 'retro', 'cosmos', 'zen', 'glace', 'luxe']:
            pg = page(state(look=lk)); c = pg.locator('.tabbar button.on').evaluate('e => { const s = getComputedStyle(e); return [s.backgroundColor, s.boxShadow]; }'); ok(c == ['rgba(0, 0, 0, 0)', 'none'], f'{lk} : bouton actif sans fond ni ombre'); pg.context.close()
        pg = page(state())
        # flamme : semaine du 1er (1 séance dès le mardi, objectif au prorata 3 -> manqué), semaine du 8 tenue (3 sur 3), en cours 1 sur 3
        h = pg.locator('.gpill.fl.mini'); ok('1/3' in h.inner_text().replace('\n', '') and h.locator('b').inner_text() == '9', f'accueil : flamme {h.inner_text()!r}')
        h.click(); pg.clock.run_for(900); x = pg.locator('.sheet-wrap.open').inner_text(); ok('PPL' in x and 'encore 2' in x and pg.locator('.fl-dots i.on').count() == 1, 'feuille de la flamme')
        tap(pg, '[data-a="flameGoal"][data-k="1"]'); ok(pg.locator('.fl-dots i').count() == 1 and 'validée' in pg.locator('.fl-hero').inner_text(), 'objectif choisi à la main')
        tap(pg, '[data-a="flameGoal"][data-k="0"]'); close(pg)
        tap(pg, '.tabbar [data-tab="progress"]')
        # séances et kilos touchables
        tap(pg, '[data-a="wkInfo"][data-k="kg"]'); x = pg.locator('.sheet-wrap.open').inner_text(); ok('Développé couché' in x and '2 040 kg' in x.replace('\u202f', ' ').replace('\u00a0', ' '), 'kilos soulevés : détail par exercice'); close(pg)
        tap(pg, '.wk-pills [data-a="wkInfo"][data-k="n"]'); ok(pg.locator('.sheet-wrap.open [data-a="openWorkout"]').count() == 1, 'séances : liste de la semaine'); close(pg)
        # sélecteurs : pastille gardée, contenu remplacé, glisser au doigt
        pg.evaluate("document.querySelector('.pg-seg .seg-thumb').dataset.t = '1'"); tap(pg, '[data-a="progSeg"][data-k="history"]')
        ok(pg.locator('.pg-seg .seg-thumb').get_attribute('data-t') == '1' and pg.locator('.pg-seg .on').count() == 1, 'la pastille n’est pas recréée')
        ok(pg.locator('#pgIn > *').first.evaluate('e => e.classList.contains("cal")'), 'historique : calendrier tout en haut')
        tap(pg, '.cal-d.has'); ok(pg.locator('.sheet-wrap.open [data-a="editWorkout"]').count() == 1, 'toucher un jour ouvre la séance'); close(pg)
        pg.evaluate('window.scrollTo(0, 0)'); pg.wait_for_timeout(300); bb = pg.locator('.pg-seg').bounding_box(); y = bb['y'] + 15; pg.mouse.move(bb['x'] + 130, y); pg.mouse.down(); pg.mouse.move(bb['x'] + 200, y, steps=4); pg.mouse.move(bb['x'] + 240, y, steps=4); pg.mouse.up(); pg.clock.run_for(900)
        ok(pg.locator('.pg-seg .on').inner_text() == 'Records' and 'Développé couché' in pg.locator('#pgIn').inner_text(), 'glisser la pastille change d’onglet')
        ok(pg.evaluate("[...document.querySelectorAll('.seg.sd > button.on')].every(e => getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)')"), 'thème sombre : une seule pastille, pas de fond en plus sur le bouton actif')
        # fiche exercice
        tap(pg, '#pgIn [data-a="exDetail"][data-id="bench_press"]'); s = pg.locator('.sheet-wrap.open').last
        ok(s.locator('.sl-card').count() == 1 and s.locator('.seg .on').inner_text() == 'Mes perfs', 'depuis les records : onglet Mes perfs')
        tap(pg, '[data-a="exTab"][data-k="mus"]'); ok(s.locator('.ex-fig svg').count() == 1 and s.locator('.ex-focus').count() == 1, 'onglet Muscles')
        tap(pg, '.sheet-wrap.open .tag[data-k="triceps"]'); ok('Triceps' in s.locator('.ex-mus').inner_text(), 'toucher un muscle reste sur la fiche')
        tap(pg, '[data-a="exTab"][data-k="do"]'); x = s.inner_text(); ok(s.locator('.mv-card svg.mv-fig, .mv-card .m3-cv').count() == 1 and s.locator('.steps').count() == 2 and s.locator('.vid-row a').count() == 2 and s.locator('.xp-card').count() == 1 and 'Respiration' in x, 'onglet Exécution complet')
        n = [pg.locator('#exWhy').count()]
        for k in ['rir', 'rest', 'tempo', 'tempo']: tap(pg, f'[data-a="exWhy"][data-k="{k}"]'); n.append(pg.locator('#exWhy').count())
        ok(n == [0, 1, 1, 1, 0], 'effort, repos, tempo : explication au toucher')
        ok(s.locator('.sheet-body').evaluate('e => e.scrollHeight') < 1700, 'fiche exercice : plus de deux fois moins longue'); close(pg)
        # fiche muscle
        tap(pg, '[data-a="progSeg"][data-k="week"]'); pg.locator('.wk-fig .m[data-k="pecs"]').first.dispatch_event('click'); pg.clock.run_for(900); tap(pg, '.wk-btns [data-a="openAnat"]')
        r = s.locator('#musIn [data-a="exDetail"]'); ok(r.first.get_attribute('data-id') == 'bench_press' and 'dans ton programme' in r.first.inner_text(), 'fiche muscle : exercices du programme d’abord')
        a = r.count(); pg.locator('[data-a="capMore"]').first.click(); pg.clock.run_for(500); ok(a < 12 < r.count(), f'liste repliée ({a}), puis entière ({r.count()})')
        tap(pg, '[data-a="musTab"][data-k="how"]'); ok('Origine' in s.inner_text() and 'Insertion' in s.inner_text(), 'fiche muscle : comment il marche')
        for lang in ['en', 'it']:
            g = page(state(lang), 320); ok(g.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{lang} 320 px : accueil')
            tap(g, '.gpill.fl.mini'); x = g.locator('.sheet-wrap.open').inner_text(); close(g); tap(g, '.tabbar [data-tab="progress"]'); tap(g, '[data-a="wkInfo"][data-k="kg"]'); x += g.locator('.sheet-wrap.open').inner_text()
            ok('undefined' not in x and 'flG' not in x and 'wiB' not in x and g.locator('.sheet-wrap.open .sheet-body').evaluate('e => e.scrollWidth <= e.clientWidth'), f'{lang} 320 px : textes et largeur')
        z = page({**state(), 'workouts': [], 'programs': []}); ok(z.locator('.gpill.fl').count() == 0, 'appli vide : pas de flamme sur l’accueil')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
