# 1.80 : boss du mois
import datetime, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []; shots = sys.argv[1] if len(sys.argv) > 1 else None
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8880'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
D = 864e5; ts = lambda *a: datetime.datetime(*a, tzinfo=datetime.timezone.utc).timestamp() * 1000
ST = lambda w=40: [{'w': w, 'r': 10, 'rpe': '', 'type': 'n', 'done': True}]
def wk(i, at, w=40, **o): return {'id': f's{i}', 'start': at - 36e5, 'end': at, 'name': 'Haut', 'notes': '', 'exercises': [{'exId': 'bench_press', 'notes': '', 'sets': ST(w)}], **o}
def state(w, lang='fr', active=None, **g):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True}, 'nutri': {'log': {}}, 'workouts': w, 'programs': [], **({'active': active} if active else {}),
      'game': {'v': 2, 'petV': 2, 'name': '', 'sex': 'm', 'eq': {'bg': 'bg_gym'}, 'owned': ['bg_gym'], 'coins': 100, 'xp': 0, 'chests': 0, 'box': {'w': 0, 's': 0, 'g': 0}, 'pep': 0, 'claimed': {}, 'wk': {'ws': 0, 'ids': []}, 'lvlSeen': 99, 'dinos': ['raptor'], 'pet': 'raptor', 'petLvl': {'raptor': 9}, 'feats': {}, 'featN': 0, 'pullN': 0, **g}}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, now, w=393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, device_scale_factor=2, service_workers='block', timezone_id='Europe/Paris').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('response', lambda r: errs.append('404 ' + r.url) if r.status == 404 and 'img/av' in r.url else None)
            pg.clock.install(time=now / 1000); pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8880/'); pg.clock.run_for(7000); return pg
        S = lambda pg: json.loads(pg.evaluate("localStorage.getItem('raptorgym.v1')"))
        def avatar(pg): pg.locator('.tabbar [data-tab="avatar"]').click(); pg.clock.run_for(600)
        def shot(pg, n, full=False):
            if shots: pg.wait_for_timeout(500); pg.screenshot(path=f'{shots}/{n}.png', full_page=full)
        def finish(w, now, kg=40, **g):
            pg = page(state(w, active={'id': 'a', 'start': now - 36e5, 'name': 'Séance', 'notes': '', 'exercises': [{'exId': 'bench_press', 'notes': '', 'rest': None, 'min': 8, 'max': 12, 'inc': 2.5, 'prog': True, 'ss': False, 'sets': ST(kg)}]}, **g), now)
            if pg.locator('[data-a="finishWorkout"]').count() == 0: pg.locator('[data-a="wkResume"]').first.click(); pg.clock.run_for(500)
            pg.locator('[data-a="finishWorkout"]').first.click(); pg.clock.run_for(4000); return pg
        jan1 = ts(2027, 1, 1, 9); mid = ts(2027, 1, 15, 9)
        hist = lambda now, n, per: [wk(i, now - (i + 1) * 7 / per * D) for i in range(n)]
        # 1. PV selon le rythme et les jours restants
        for name, w, now, hp in (('nouveau, 3 / semaine supposées', [], jan1, 1000), ('4 par semaine', hist(jan1, 20, 4), jan1, 1300), ('2 par semaine', hist(jan1, 10, 2), jan1, 600), ('pause d’un mois', [wk(0, jan1 - 60 * D)], jan1, 300), ('26 déc., 4 par semaine', hist(ts(2026, 12, 26, 21), 20, 4), ts(2026, 12, 26, 21), 200), ('dernier jour', hist(jan1, 20, 4), ts(2027, 1, 31, 12), 100)):
            pg = page(state(w), now); avatar(pg); got = S(pg)['game']['boss']['hp']; ok(got == hp, f'{name} : {got} PV')
        # 2. coups : forme de base, évolué, ultime, record
        B = {'k': '2027-01', 'hp': 1400}; old = hist(mid, 4, 2)
        pets = lambda n: [wk(f'p{i}', ts(2026, 11, 1, 9) + i * D, pet='raptor', petX=25) for i in range(n)]
        for n, kg, dmg in ((0, 40, 100), (8, 40, 120), (30, 40, 150), (0, 50, 150), (30, 50, 200)):
            pg = finish(old + pets(n), mid, kg, boss=B); w = S(pg)['workouts'][-1]
            ok(w.get('bd') == dmg and w['bk'] == '2027-01' and f'−{dmg} PV' in pg.locator('.boss-hit').inner_text(), f'{n} séances ensemble, {"record" if kg > 40 else "sans record"} : −{dmg}')
        ok('1 200 / 1 400 PV' in pg.locator('.boss-hit').inner_text().replace('\u202f', ' ').replace('\xa0', ' ') and 'critique' in pg.locator('.boss-hit').inner_text(), 'PV restants et coup critique affichés'); shot(pg, 'coup')
        avatarless = finish(old, mid, pet='', boss=B); ok('bd' not in S(avatarless)['workouts'][-1] and avatarless.locator('.boss-hit').count() == 0, 'sans compagnon : aucun coup')
        # 3. victoire : un seul coffre en or, boss vaincu même si on supprime la séance
        hit = lambda n, k='2027-01', m=1: [wk(f'h{i}', ts(2027, m, 2 + i, 9), pet='raptor', petX=25, bk=k, bd=100) for i in range(n)]
        pg = finish(old + hit(3), mid, boss={'k': '2027-01', 'hp': 400}); g = S(pg)['game']
        ok(g['box']['g'] == 1 and '2027-01' in g['bossWon'] and pg.locator('.boss-hit.ko').count() == 1, 'boss vaincu : coffre en or'); shot(pg, 'ko')
        won = {'boss': {'k': '2027-01', 'hp': 400}, 'bossWon': {'2027-01': mid - D}}
        pg = finish(old + hit(4), mid, **won); ok('bd' not in S(pg)['workouts'][-1] and S(pg)['game']['box']['g'] == 0 and pg.locator('.boss-hit').count() == 0, 'déjà vaincu : pas de second coffre')
        pg = page(state(old + hit(1), **won), mid); avatar(pg); ok('vaincu' in pg.locator('.boss-card').inner_text().lower() and '1er février' in pg.locator('.boss-card').inner_text(), 'carte : vaincu, prochain le 1er février'); shot(pg, 'gagne')
        # 4. séance supprimée avant la victoire : PV rendus ; nouveau mois : nouveau boss
        pg = page(state(old + hit(3), boss=B), mid); avatar(pg); tx = lambda: pg.locator('.boss-card').inner_text().replace('\u202f', ' ').replace('\xa0', ' ')
        ok('1 100 / 1 400 PV' in tx() and 'Mammouth' in tx() and 'encore 17 jours' in tx(), 'carte de janvier : ' + tx().replace('\n', ' | ')); shot(pg, 'carte', True)
        pg.locator('[data-a="bossOpen"]').click(); pg.clock.run_for(700); s = pg.locator('.av-sheet').last.inner_text()
        ok('Encore 11 séances avec Raptor' in s and s.count('−100') >= 4 and s.count('???') == 11 and 'coffre' not in s.lower().split('récompense')[0], 'fiche du boss'); shot(pg, 'fiche')
        if shots: pg.locator('.av-sheet .it-grid').last.scroll_into_view_if_needed(); shot(pg, 'fiche2')
        pg = page(state(old + hit(2), boss=B), mid); avatar(pg); ok('1 200' in tx(), 'une séance de moins : PV rendus')
        pg = page(state(hit(8), boss=B), ts(2027, 2, 1, 8)); avatar(pg); g = S(pg)['game']; ok('Smilodon' in tx() and g['boss']['k'] == '2027-02' and f"{g['boss']['hp']:,}".replace(',', ' ') + ' / ' in tx(), 'février : nouveau boss, PV pleins')
        pg = page(state(old, boss=B), mid); pg.clock.run_for(100); avatar(pg)
        # 5. mise en page et langues
        for w in (320, 393):
            for lang in ('fr', 'en', 'it'):
                pg = page(state(old + hit(3), lang, boss=B, petNm={'raptor': 'W' * 20}), mid, w); avatar(pg)
                q1 = pg.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.boss-card, .boss-main')].every(e => e.scrollWidth <= e.clientWidth + 1)")
                pg.locator('[data-a="bossOpen"]').click(); pg.clock.run_for(700); shot(pg, f'f_{lang}_{w}')
                q2 = pg.evaluate("[...document.querySelectorAll('.av-sheet .sheet-body, .boss-duel, .boss-big, .av-sheet .it-card')].every(e => e.scrollWidth <= e.clientWidth + 1)")
                ok(q1 and q2 and 'undefined' not in pg.locator('body').inner_text(), f'{lang} {w}px : rien ne déborde')
        sw = open(os.path.join(root, 'sw.js'), encoding='utf8').read(); ids = pg.evaluate("import('./js/avatar.js').then(m => m.BOSSES.map(b => b.id))")
        ok(len(ids) == 12 and all(f'img/av/boss_{i}.png' in sw and os.path.exists(os.path.join(root, f'img/av/boss_{i}.png')) for i in ids), '12 images présentes et listées dans sw.js')
        ok(not errs, f'0 erreur JS ni image manquante {errs[:3]}'); b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
