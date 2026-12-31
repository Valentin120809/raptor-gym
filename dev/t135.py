# Test v1.35 : compléments du jour, aliments évités, séance express. python3 dev/t135.py (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
import os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8775'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
bad, errs = [], []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
INIT = """(() => { const d = new Date(), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
 const ex = id => ({ exId: id, notes: '', rest: null, min: 8, max: 12, inc: 2.5, prog: true, ss: false, sets: [0,1,2,3].map(() => ({ w: '', r: '', rpe: '', type: 'n', done: false })) });
 const st = { v: 1, welcome: 'done', welcomeSeen: true, reading: { shown: true, full: true, ok: true }, setupHide: true, lastBackup: Date.now(), settings: { lang: 'fr', rest: 'auto' }, workouts: [], programs: [],
  nutri: { log: { [k]: [{ name: 'Amandes', ref: 'Amandes', g: 150, kcal: 868, p: 31, c: 32, f: 75, fib: 18 }] } },
  active: ACT };
 if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', JSON.stringify(st)); })()"""
ACT = "{ id: 'a1', start: Date.now(), name: 'Push', notes: '', exercises: ['bench_press','close_grip_bench','cable_fly','barbell_curl','cable_crunch','cable_row'].map(ex) }"
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 393, 'height': 852})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.add_init_script(INIT.replace('ACT', ACT))
    pg.goto('http://localhost:8775/'); pg.wait_for_timeout(1500)
    # Séance express
    txt = pg.inner_text('body'); ok('Version 30 min' in txt, 'bouton séance express visible')
    pg.click('[data-a="wkExpress"]'); pg.wait_for_timeout(300)
    st = pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1')).active")
    ok(st['exp'] and all(len(e['sets']) <= 2 for e in st['exercises']), f"express : {len(st['exercises'])} exos, 2 séries max")
    ok('Version express' in pg.inner_text('body'), 'note express affichée')
    pg.screenshot(path='/tmp/t135_exp.png')
    pg.click('[data-a="wkFull"]'); pg.wait_for_timeout(300)
    st = pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1')).active")
    ok(len(st['exercises']) == 6 and len(st['exercises'][0]['sets']) == 4 and not st.get('exp'), 'retour à la séance complète')
    # Nutrition : compléments du jour
    pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('raptorgym.v1')); delete s.active; localStorage.setItem('raptorgym.v1', JSON.stringify(s)); })()")
    pg.reload(); pg.wait_for_timeout(1200)
    pg.click('[data-tab="nutrition"]'); pg.wait_for_timeout(400)
    ok('COMPLÉMENTS DU JOUR' in pg.inner_text('body').upper(), 'section compléments du jour')
    pg.click('[data-a="sdEdit"]'); pg.wait_for_timeout(400)
    pg.locator('.sheet-wrap.open [data-a="sdToggle"][data-id="magnesium"]').dispatch_event('click'); pg.wait_for_timeout(200)
    pg.locator('.sheet-wrap.open [data-a="sdToggle"][data-id="creatine"]').dispatch_event('click'); pg.wait_for_timeout(200)
    pg.locator('.sheet-wrap.open').last.locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(500)
    row = pg.locator('[data-a="sdTick"][data-id="magnesium"]').inner_text()
    ok('pas utile' in row, 'magnésium couvert par 150 g d’amandes : ' + row.replace('\n', ' | '))
    pg.click('[data-a="sdTick"][data-id="creatine"]'); pg.wait_for_timeout(300)
    ok(pg.locator('[data-a="sdTick"][data-id="creatine"] .sd-chk.on').count() == 1, 'case cochée')
    pg.screenshot(path='/tmp/t135_sd.png', full_page=True)
    # Aliments évités
    pg.click('[data-a="banOpen"]'); pg.wait_for_timeout(400)
    for q in ['foies volaille', 'epinards cuits', 'sesame']:
        pg.fill('#banQ', q); pg.dispatch_event('#banQ', 'input'); pg.wait_for_timeout(200)
        pg.locator('#banRes [data-a="banTap"]').first.click(); pg.wait_for_timeout(300)
        pg.locator('.menu-box button', has_text='Je n’aime pas').click(); pg.wait_for_timeout(400)
    txt = pg.locator('.sheet-wrap.open').last.inner_text()
    ok('Tu évites' in txt, 'alerte sur un nutriment : ' + (txt[txt.find('Tu évites'):][:140] if 'Tu évites' in txt else txt[-300:]))
    pg.screenshot(path='/tmp/t135_ban.png', full_page=True)
    pg.locator('.sheet-wrap.open').last.locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(400)
    pg.click('[data-a="addFood"]'); pg.wait_for_timeout(400)
    pg.fill('.sheet-wrap.open input[type=search]', 'epinards cuits'); pg.wait_for_timeout(300)
    ok(pg.locator('#flist .ban-tag').count() >= 1, 'étiquette « Je n’aime pas » dans la liste')
    pg.locator('#flist [data-a="foodPick"]').first.click(); pg.wait_for_timeout(300)
    ok('Évité' in pg.locator('.sheet-wrap.open').last.inner_text(), 'fiche aliment : « Évité : … »')
    for lang in ['en', 'it']:
        pg.evaluate(f"(() => {{ const s = JSON.parse(localStorage.getItem('raptorgym.v1')); s.settings.lang = '{lang}'; localStorage.setItem('raptorgym.v1', JSON.stringify(s)); }})()")
        pg.reload(); pg.wait_for_timeout(1000); pg.click('[data-tab="nutrition"]'); pg.wait_for_timeout(300)
        t = pg.inner_text('body'); ok(('supplements' in t.lower()) if lang == 'en' else ('integratori' in t.lower()), f'textes {lang}')
    ok(not errs, 'aucune erreur JS ' + ' | '.join(errs[:3]))
    b.close()
srv.terminate(); print('\n' + ('TOUT EST BON' if not bad else f'{len(bad)} échec(s)'))
