# 1.83 : bonus de la semaine tirés au sort, quêtes boss / eau / check-list, titre « Tueur de boss », marques à jour
import datetime, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []; shots = sys.argv[1] if len(sys.argv) > 1 else None
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8883'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
D = 864e5; ts = lambda *a: datetime.datetime(*a, tzinfo=datetime.timezone.utc).timestamp() * 1000
def wk(i, at, ex='bench_press', n=3, **o): return {'id': f's{i}', 'start': at - 36e5, 'end': at, 'name': 'Haut', 'notes': '', 'exercises': [{'exId': x, 'notes': '', 'sets': [{'w': 40, 'r': 10, 'rpe': '', 'type': 'n', 'done': True}] * n} for x in ex.split()], **o}
def state(w, lang='fr', nutri=None, check=None, prio=None, **g):
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'settings': {'lang': lang, 'rest': 'auto', 'restV2': True, **({'prio': prio} if prio else {})}, 'nutri': {'log': {}, **(nutri or {})}, 'workouts': w, 'programs': [], 'checklist': check or [],
      'game': {'v': 2, 'petV': 2, 'name': '', 'sex': 'm', 'eq': {'bg': 'bg_gym'}, 'owned': ['bg_gym'], 'coins': 100, 'xp': 0, 'chests': 0, 'box': {'w': 0, 's': 0, 'g': 0}, 'pep': 0, 'claimed': {}, 'wk': {'ws': 0, 'ids': []}, 'lvlSeen': 99, 'dinos': ['raptor'], 'pet': 'raptor', 'petLvl': {'raptor': 9}, 'feats': {}, 'featN': 0, 'pullN': 0, **g}}
FIX = ['w_s2', 'w_s3', 'w_s4']; NEW = {'w_ex6', 'w_boss', 'w_prio', 'w_water', 'w_micro', 'w_supps', 'w_check'}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, now, w=393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, device_scale_factor=2, service_workers='block', timezone_id='Europe/Paris').new_page(); pg.set_default_timeout(8000)
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.clock.install(time=now / 1000)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
            pg.goto('http://localhost:8883/'); pg.clock.run_for(7000); pg.locator('.tabbar [data-tab="avatar"]').click(); pg.clock.run_for(700); return pg
        S = lambda pg: json.loads(pg.evaluate("localStorage.getItem('raptorgym.v1')"))
        rows = lambda pg: pg.evaluate("[...document.querySelectorAll('[data-id^=\"w_\"]')].map(e => e.dataset.id)")
        row = lambda pg, i: pg.locator(f'[data-a="questGo"][data-id="{i}"], .row.quest:has([data-id="{i}"])').first.inner_text()
        mon = ts(2027, 1, 4, 9); weds = ts(2027, 1, 6, 12)
        # 1. semaine de la mise à jour : ancienne liste entière ; ensuite 3 + 4
        pg = page(state([wk(0, weds - D)]), weds); r = rows(pg); ok(len(r) == 10 and not set(r) & NEW, f'semaine de la mise à jour : les 10 anciennes gardées ({len(r)})')
        full = dict(nutri={'mySupps': ['magnesium'], 'targets': None}, check=[{'id': 'c', 'txt': 'x', 'at': 1, 'done': 0}], prio=['pecs'])
        seen = set(); prev = None; st = state([wk(0, weds - 40 * D)], wkFrom=ts(2026, 12, 20) , **full)
        for k in range(8):
            now = weds + 7 * k * D; pg = page(st, now); r = rows(pg); s = S(pg); pick = s['game']['wkPick']['ids']
            var = set(r) - set(FIX); seen |= var
            if not (len(r) == 7 and r[:3] == FIX and set(r) == set(pick) and not (prev and var & prev)): bad.append(f'semaine {k} : {r}')
            prev = var; st = s
            if k == 0: pg.reload(); pg.clock.run_for(3000); pg.locator('.tabbar [data-tab="avatar"]').click(); pg.clock.run_for(700); ok(rows(pg) == r, 'tirage gardé après rechargement')
        ok(not bad, '8 semaines : 3 fixes + 4 tirées, jamais les mêmes 2 semaines de suite'); ok(len(seen) >= 12, f'le tirage couvre {len(seen)} quêtes')
        pg = page(state([]), weds); r = rows(pg); ok(len(r) == 7 and 'w_boss' in r or len(r) == 7, 'nouvel utilisateur : 7 quêtes tout de suite'); ok(not {'w_prio', 'w_supps', 'w_check'} & set(r), 'quêtes sans rapport avec lui absentes')
        # 2. compteurs
        force = lambda *ids: {'wkFrom': 1, 'wkPick': {'ws': ts(2027, 1, 3, 23), 'ids': FIX + list(ids)}}
        day = lambda n: f'2027-01-0{n}'
        w = [wk(0, mon, 'bench_press squat pull_up', 5, pet='raptor', petX=25, bk='2027-01', bd=100), wk(1, mon + D, 'bench_press barbell_curl leg_press', 5)]
        nut = {'mySupps': ['magnesium'], 'suppTaken': {day(4): ['magnesium'], day(5): ['magnesium']}, 'water': {day(4): 2500, day(5): 2000, day(6): 2000, '2026-12-01': 3000}}
        pg = page(state(w, nutri=nut, prio=['pecs'], check=[{'id': 'c', 'txt': 'x', 'at': 1, 'done': mon}, {'id': 'd', 'txt': 'y', 'at': 1, 'done': 0}], **force('w_ex6', 'w_boss', 'w_prio', 'w_water', 'w_supps', 'w_check', 'w_micro')), weds)
        for i, v in (('w_ex6', '5/6'), ('w_boss', '1/2'), ('w_prio', '10/10'), ('w_water', '2/4'), ('w_supps', '2/4'), ('w_check', '1/1'), ('w_micro', '0/10')): ok(v in row(pg, i), f'{i} : {v} ({row(pg, i).splitlines()[1:2]})')
        ok('3/7' in row(pg, 'q_water_7') and '1/1' in row(pg, 'q_check_1'), 'long cours : eau 3/7 (500 ml de plus les jours de séance), check-list 1/1')
        if shots: pg.wait_for_timeout(400); pg.screenshot(path=f'{shots}/quetes.png', full_page=True)
        x0 = S(pg)['game']['xp']; pg.locator('[data-a="avClaim"][data-id="w_prio"]').click(); pg.clock.run_for(500); g = S(pg)['game']; ok('w_prio' in g['wk']['ids'] and g['xp'] == x0 + 40, 'récompense de la semaine donnée')
        pg.locator('[data-a="questGo"][data-id="w_boss"]').click(); pg.clock.run_for(700); ok(pg.locator('.boss-duel').count() == 1, 'quête du boss → fiche du boss')
        # micronutriments : un vrai repas très varié
        food = pg.evaluate("import('./js/micro-data.js').then(m => Object.keys(m.MI).filter((k, i) => i % 9 === 0).slice(0, 30))")
        log = {day(5): [{'name': f, 'ref': f, 'g': 150, 'kcal': 100, 'p': 5, 'c': 5, 'f': 5} for f in food]}
        pg = page(state(w, nutri={'log': log}, **force('w_micro')), weds); ok('10/10' in row(pg, 'w_micro'), 'journée variée : 10 micronutriments couverts')
        # 3. boss vaincus : même mois deux années = 1 boss ; titre
        won = {f'2027-{m:02d}': 1 for m in range(1, 13)}
        for bw, title, q in (({'2026-12': 1, '2027-12': 1}, 'bronze', 'q_boss_1'), (won, 'or', 'q_boss_1')):
            pg = page(state(w, bossWon=bw, title='boss'), ts(2028, 1, 5, 12)); ok(f'Tueur de boss · {title}' in pg.locator('.av-title').inner_text(), f'{len(bw)} victoires : titre {title}'); ok('1/1' in row(pg, q), 'quête boss prête')
            pg.locator('.av-title').click(); pg.clock.run_for(700); tx = pg.locator('.row.tt[data-id="boss"]').inner_text(); ok(('1 / 6' if title == 'bronze' else '12 boss') in tx, 'liste des titres : ' + tx.replace('\n', ' | '))
            if shots: pg.wait_for_timeout(300); pg.screenshot(path=f'{shots}/titres_{title}.png')
        # 4. langues, largeur
        for wd in (320, 393):
            for lang in ('fr', 'en', 'it'):
                pg = page(state(w, lang, nutri=nut, prio=['pecs'], **force(*NEW)), weds, wd)
                ok(pg.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.row.quest')].every(e => e.scrollWidth <= e.clientWidth + 1)") and 'undefined' not in pg.locator('body').inner_text(), f'{lang} {wd}px : rien ne déborde')
        # 5. marques
        for wd in (320, 393):
            for lang in ('fr', 'en', 'it'):
                pg = page(state(w, lang), weds, wd); pg.locator('.tabbar [data-tab="nutrition"]').click(); pg.clock.run_for(600)
                for i, n in (('whey', 6), ('veg_protein', 4), ('casein', 3), ('electrolytes', 3)):
                    pg.evaluate("document.querySelector('[data-a=\"suppGuide\"]')?.click()"); pg.clock.run_for(600)
                    pg.locator(f'.supp-row[data-id="{i}"]').last.click(); pg.clock.run_for(700)
                    s = pg.locator('.sheet-body').last; c = s.locator('.br-row').count(); fit = s.evaluate("e => e.scrollWidth <= e.clientWidth + 1")
                    if c != n or not fit: bad.append(f'{lang} {wd} {i} : {c} marques, tient={fit}')
                    if shots and lang == 'fr': s.locator('.br-row').last.scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.screenshot(path=f'{shots}/{i}_{wd}.png')
                    pg.reload(); pg.clock.run_for(3000); pg.locator('.tabbar [data-tab="nutrition"]').click(); pg.clock.run_for(600)
        ok(not [x for x in bad if 'marques' in x], 'marques : 4 fiches, 3 langues, 2 largeurs')
        ok(not errs, f'0 erreur JS {errs[:3]}'); b.close()
finally: srv.terminate()
print('TOUT OK' if not bad else f'{len(bad)} ÉCHEC(S) {bad}'); sys.exit(1 if bad else 0)
