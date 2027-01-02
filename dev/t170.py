# 1.69 : saisies gardées, supersets, livres, quantités de 1 000 g et plus, passage de minuit, sortie sans enregistrer, affichage
import json, subprocess, sys, time, os, datetime
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8870'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
NOW = int(time.time() * 1000); H = 3600e3
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
ST = lambda w, r=8: {'w': w, 'r': r, 'rpe': '', 'type': 'n', 'done': True}
ITEMS = [{'exId': e, 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': e == 'bench_press'} for e in ['bench_press', 'barbell_row', 'squat', 'deadlift']]
def state(unit='kg', n=1, **k):
    ws = [{'id': 'w%d' % i, 'name': 'Haut', 'start': NOW - (i + 2) * 24 * H, 'end': NOW - (i + 2) * 24 * H + H, 'notes': '', 'exercises': [{'exId': 'bench_press', 'notes': '', 'sets': [ST(100), ST(100)]}]} for i in range(n)]
    s = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'lastBackup': NOW, 'recapSeen': NOW, 'settings': {'lang': 'fr', 'unit': unit, 'form': False, 'mch': False, 'warmup': False, 'season': 'off', 'notifAsked': True, 'restNotif': False},
         'programs': [{'id': 'p1', 'name': 'Prog', 'days': [{'id': 'd1', 'name': 'Jour', 'items': ITEMS}]}], 'workouts': ws, 'nutri': {'log': {}}}
    s.update(k); return s
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        def page(st, w=393, h=852, clock=None):
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, service_workers='block', timezone_id='Europe/Paris', locale='fr-FR'); pg = c.new_page()
            pg.set_default_timeout(6000); pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('https://**', lambda r: r.abort())
            if clock: pg.clock.install(time=clock)
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8870/'); pg.wait_for_selector('#main h1'); pg.wait_for_timeout(600); return pg
        get = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        tap = lambda pg, s, w=250: (pg.locator(s).first.dispatch_event('click'), pg.wait_for_timeout(w))  # sans changer le focus, comme Safari sur iPhone
        def step(name, f):
            try: f()
            except Exception as e: ok(False, f'{name} : {str(e).splitlines()[0]}')
        row = lambda i, j, c: f'#main [data-c="{c}"][data-i="{i}"][data-j="{j}"]'
        chk = lambda i, j: f'#main [data-a="toggleSet"][data-i="{i}"][data-j="{j}"]'
        # ---- Saisie pas encore validée : gardée quand on touche un autre bouton
        def s1():
            pg = page(state()); tap(pg, '[data-a="startDay"]')
            pg.locator(row(2, 1, 'setW')).focus(); pg.keyboard.type('72,5'); tap(pg, chk(2, 0))
            ok(get(pg)['active']['exercises'][2]['sets'][1]['w'] == 72.5, 'poids tapé puis coche d’une autre série : gardé')
            pg.locator('#main [data-c="exNote"][data-i="0"]').focus(); pg.keyboard.type('coudes serrés'); tap(pg, '#main [data-a="usePrev"][data-i="0"][data-j="0"]')
            ok(get(pg)['active']['exercises'][0]['notes'] == 'coudes serrés', 'note tapée puis autre bouton : gardée')
            # Retirer une série validée demande confirmation
            n = lambda: len(get(pg)['active']['exercises'][0]['sets'])
            tap(pg, chk(0, 2)); tap(pg, '#main [data-a="delSet"][data-i="0"]')
            ok(n() == 3 and pg.locator('.alert-wrap').count() == 1, 'retirer une série validée : confirmation')
            if pg.locator('.alert-wrap').count(): tap(pg, '.alert-btns [data-k="1"]')
            ok(n() == 2, 'puis série retirée'); tap(pg, '#main [data-a="delSet"][data-i="0"]'); ok(n() == 1, 'série pas validée : retirée tout de suite')
        step('saisies', s1)
        # ---- Supersets
        def s2():
            pg = page(state()); tap(pg, '[data-a="startDay"]'); ex = lambda: [(e['exId'], bool(e.get('ss'))) for e in get(pg)['active']['exercises']]
            tap(pg, '#main [data-a="exMenu"][data-i="1"]'); pg.locator('.menu-wrap button', has_text='Supprimer l’exercice').click(); pg.wait_for_timeout(250)
            ok(ex() == [('bench_press', False), ('squat', False), ('deadlift', False)], f'séance : supprimer un exercice du superset ne lie pas au suivant {ex()}')
            pg = page(state()); tap(pg, '[data-a="startDay"]')
            tap(pg, '#main [data-a="exMenu"][data-i="2"]'); pg.locator('.menu-wrap button', has_text='Monter').click(); pg.wait_for_timeout(250)
            ok(ex() == [('squat', False), ('bench_press', True), ('barbell_row', False), ('deadlift', False)], f'séance : un exercice passe au-dessus du superset sans le casser {ex()}')
            pg = page(state()); its = lambda: [(e['exId'], bool(e.get('ss'))) for e in get(pg)['programs'][0]['days'][0]['items']]
            tap(pg, '[data-a="editProgram"]', 500); tap(pg, '[data-a="piDel"][data-ii="1"]'); ok(its()[0] == ('bench_press', False), f'éditeur : même chose {its()}')
            pg = page(state()); tap(pg, '[data-a="editProgram"]', 500); tap(pg, '[data-a="piMove"][data-dir="1"][data-ii="1"]')
            ok(its() == [('squat', False), ('bench_press', True), ('barbell_row', False), ('deadlift', False)], f'éditeur : le superset se déplace en bloc {its()}')
            pg = page(state()); tap(pg, '[data-a="editProgram"]', 500); tap(pg, '[data-a="piMove"][data-dir="1"][data-ii="0"]')
            ok(its()[:2] == [('barbell_row', True), ('bench_press', False)], f'éditeur : échange à l’intérieur du superset {its()}')
        step('supersets', s2)
        # ---- Livres
        def s3():
            pg = page(state('lb')); tap(pg, '[data-a="startDay"]')
            ok('220,5×8' in pg.locator('#main .prev').first.inner_text(), 'lb : série précédente en livres (' + pg.locator('#main .prev').first.inner_text() + ')')
            pg.locator(row(0, 0, 'setW')).focus(); pg.keyboard.type('200'); pg.locator(chk(0, 0)).click(); pg.wait_for_timeout(250)
            w = get(pg)['active']['exercises'][0]['sets'][0]['w']; ok(abs(w - 90.718) < 0.01, f'lb : 200 lb validés = 90,7 kg enregistrés ({w})')
            tap(pg, '[data-a="wkHome"]'); tap(pg, '[data-a="openWorkout"]', 500); tap(pg, '[data-a="editWorkout"]', 500)
            f = pg.locator('[data-c="edSet"][data-f="w"]').first; f.fill('225'); f.dispatch_event('change'); tap(pg, '[data-a="saveEdit"]', 500)
            w = get(pg)['workouts'][0]['exercises'][0]['sets'][0]['w']; ok(abs(w - 102.058) < 0.01, f'lb : séance modifiée à 225 lb = 102 kg ({w})')
        step('livres', s3)
        # ---- 1 000 g et plus (affiché « 1 200 »)
        def s4():
            rec = {'id': 'r1', 'name': 'Chili', 'cooked': 1200, 'parts': None, 'ts': 1, 'items': [{'name': 'Riz blanc cuit', 'ref': 'Riz blanc cuit', 'g': 1200, 'kcal': 1560, 'p': 30, 'c': 330, 'f': 3, 'fib': 5}]}
            pg = page(state(nutri={'log': {}, 'recipes': [rec]})); tap(pg, '.tabbar [data-tab="nutrition"]', 400); tap(pg, '#main [data-a="addFood"]', 500); tap(pg, '[data-a="fqTab"][data-k="recipes"]', 300); tap(pg, '[data-a="recPick"]', 500); tap(pg, '[data-a="foodAdd"]', 500)
            l = list(get(pg)['nutri']['log'].values()); g = l[0][0]['g'] if l else None; ok(g == 1200, f'recette entière de 1 200 g ajoutée en entier ({g} g)')
        step('grammes', s4)
        # ---- Passage de minuit, appli laissée ouverte
        def s5():
            pg = page(state(), clock=datetime.datetime(2026, 12, 28, 22, 58, 0, tzinfo=datetime.timezone.utc)); tap(pg, '.tabbar [data-tab="nutrition"]', 100); pg.clock.run_for(1000)
            pg.clock.run_for(5 * 60000)
            tap(pg, '.tabbar [data-tab="workout"]', 50); pg.clock.run_for(500); tap(pg, '.tabbar [data-tab="nutrition"]', 50); pg.clock.run_for(500)
            ok('Aujourd’hui' in pg.locator('.day-nav').inner_text(), 'Nutrition passe au nouveau jour après minuit (' + pg.locator('.day-nav').inner_text().strip() + ')')
        step('minuit', s5)
        # ---- Modifier une séance : pas de perte sans prévenir
        def s6():
            pg = page(state()); tap(pg, '[data-a="openWorkout"]', 500); tap(pg, '[data-a="editWorkout"]', 500); top = pg.locator('.sheet-wrap.open').last
            top.locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(500); ok(pg.locator('.alert-wrap').count() == 0 and pg.locator('.sheet-wrap.open').count() == 1, 'rien changé : fermeture directe')
            tap(pg, '[data-a="editWorkout"]', 500); pg.locator('[data-c="edSet"][data-f="r"]').first.fill('12'); top = pg.locator('.sheet-wrap.open').last
            top.locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(400); ok(pg.locator('.alert-wrap').count() == 1 and pg.locator('.sheet-wrap.open').count() == 2, 'modifié : demande avant de fermer')
            if pg.locator('.alert-wrap').count():
                tap(pg, '.alert-btns [data-k="0"]'); ok(pg.locator('[data-c="edSet"][data-f="r"]').first.input_value() == '12', 'continuer : la modification est toujours là')
                top.locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(300); tap(pg, '.alert-btns [data-k="1"]', 500); ok(pg.locator('.sheet-wrap.open').count() == 1, 'abandonner : fermé')
        step('sortie', s6)
        # ---- Affichage
        def s7():
            st7 = state(n=60); st7['programs'] = [{'id': 'p1', 'name': 'Prog', 'days': [{'id': 'd1', 'name': 'Jour', 'items': [{**x, 'ss': False} for x in ITEMS]}]}]; pg = page(st7, 375, 667); tap(pg, '[data-a="startDay"]'); tap(pg, chk(0, 0), 700); tap(pg, chk(0, 1), 900)
            r = pg.evaluate("(()=>{const a=document.querySelector('#main [data-a=\"toggleSet\"][data-i=\"0\"][data-j=\"2\"]').getBoundingClientRect(), t=document.querySelector('.timer-pill').getBoundingClientRect(); return [a.bottom, t.top]})()")
            ok(r[0] <= r[1], f'la série suivante reste visible au-dessus du minuteur {r}')
            hit = pg.evaluate("(()=>{const b=document.querySelector('#main .sug-x').getBoundingClientRect(); return document.elementFromPoint(b.left+b.width/2, b.top-8)?.closest('.sug-x')!=null})()"); ok(hit, 'croix des suggestions : zone de toucher élargie')
            tap(pg, '[data-a="wkHome"]'); tap(pg, '.tabbar [data-tab="progress"]', 400); tap(pg, '[data-a="progSeg"][data-k="history"]', 400)
            n = pg.locator('#main [data-a="openWorkout"]').count(); ok(n == 40, f'historique : 40 séances puis « voir plus » ({n})')
            if pg.locator('[data-a="histMore"]').count(): tap(pg, '[data-a="histMore"]')
            ok(pg.locator('#main [data-a="openWorkout"]').count() == 60, 'historique complet affiché')
            tap(pg, '#main [data-a="openWorkout"]', 500); ok(pg.evaluate("[...document.querySelectorAll('.stat b')].every(e=>e.scrollWidth<=e.clientWidth+1)"), 'chiffres de la séance jamais coupés')
        step('affichage', s7)
        ok(not errs, f'aucune erreur JS {errs[:3]}')
finally:
    srv.terminate()
sys.exit(1 if bad else 0)
