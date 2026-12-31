# Test de la 1.53 : python3 dev/t153.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Halo qui change avec l'esthétique et l'onglet (même en période de fête), décor #lookfx, unité lb (affichage, saisie, textes).
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8793'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
EX = 'db_shoulder_standing'
now = int(time.time() * 1000); D = 864e5
def state(lang, extra=None):
    day = {'id': 'd1', 'name': 'Jour test', 'items': [{'exId': EX, 'sets': 2, 'min': 8, 'max': 12, 'inc': 2, 'rest': None, 'ss': False}]}
    ws = [{'id': f'w{i}', 'start': now - (1 + i) * D, 'end': now - (1 + i) * D + 3000e3, 'name': 'Jour test', 'programId': 'p1', 'dayId': 'd1', 'notes': '',
           'exercises': [{'exId': EX, 'notes': '', 'sets': [{'w': 18, 'r': 9, 'rpe': 8, 'type': 'n', 'done': True}]}]} for i in range(3)]
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': ws, 'custom': [], 'body': [{'id': 'b1', 'ts': now - D, 'w': 70}], 'programs': [{'id': 'p1', 'name': 'Prog', 'days': [day]}],
            'settings': dict({'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'auto'}, **(extra or {}))}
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
            pg.goto('http://localhost:8793/'); pg.wait_for_timeout(1500)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            sv = lambda v: pg.evaluate(f"document.documentElement.style.getPropertyValue('{v}').trim()")
            def tap(sel, w=450): pg.locator(sel).first.dispatch_event("click"); pg.wait_for_timeout(w)
            def look(k): tap('[data-tab="settings"]'); tap('#main [data-a="setOpen"][data-k="look"]'); tap(f'#main .lk[data-k="{k}"]')
            ok(pg.locator('#lookfx').count() == 1, f'{lang} : calque de décor présent')
            # ---- Halo : Classique (+ saison éventuelle) varie selon l'onglet ----
            hs = {}
            for tb in ('workout', 'progress', 'nutrition'): tap(f'[data-tab="{tb}"]'); hs[tb] = (sv('--h1'), sv('--h2'))
            ok(len(set(hs.values())) == 3, f'{lang} : Classique : halo différent sur les 3 onglets {hs}')
            # ---- Chaque esthétique : son propre halo, différent par onglet ----
            seen = set()
            for k in ('beast', 'clean', 'neon', 'jurassic', 'retro'):
                look(k); per = {}
                for tb in ('workout', 'progress'): tap(f'[data-tab="{tb}"]'); per[tb] = (sv('--h1').upper(), sv('--h2').upper())
                ok(per['workout'] != per['progress'], f'{lang} : {k} : halo différent entre Accueil et Corps')
                ok(per['workout'] not in seen, f'{lang} : {k} : halo différent des autres esthétiques')
                ok(per['workout'][0] not in ('#E0263A',), f'{lang} : {k} : pas écrasé par le halo de Noël')
                seen.add(per['workout'])
                fx = pg.evaluate("getComputedStyle(document.getElementById('lookfx'), '::before').backgroundImage")
                ok(fx not in ('none', ''), f'{lang} : {k} : décor de fond posé')
                if lang == 'fr':
                    tap('[data-tab="workout"]'); pg.screenshot(path=f'/tmp/t153_{k}.png')
            look('mono'); ok(pg.locator('#halo').count() == 0 and pg.evaluate("getComputedStyle(document.getElementById('lookfx'), '::before').backgroundImage") != 'none', f'{lang} : Mono : pas de halo mais grain de papier')
            if lang == 'fr': tap('[data-tab="workout"]'); pg.screenshot(path='/tmp/t153_mono.png')
            look('clean'); tap('#main [data-a="setTheme"][data-k="light"]')
            ff = pg.evaluate("getComputedStyle(document.querySelector('.lt h1, .set-h1')).fontStyle")
            ok(ff == 'italic', f'{lang} : Clean : titres en italique (Didot)')
            if lang == 'fr': tap('[data-tab="progress"]'); pg.screenshot(path='/tmp/t153_clean2.png')
            look('classic')
            # ---- Unité lb ----
            tap('[data-tab="settings"]'); tap('#main [data-a="setOpen"][data-k="track"]')
            ok(pg.locator('#main [data-a="setUnit"]').count() == 2, f'{lang} : choix kg / lb dans Suivi et unités')
            tap('#main [data-a="setUnit"][data-k="lb"]')
            ok(st()['settings']['unit'] == 'lb', f'{lang} : lb enregistré')
            tap('[data-tab="workout"]'); m = pg.locator('#main').inner_text()
            ok('357' in m and 'lb' in m and ' kg' not in m, f'{lang} : accueil : volume 162 kg affiché 357 lb')
            tap('[data-a="startDay"]')
            ok(pg.locator('.set-row.head').first.inner_text().lower().find('lb') >= 0, f'{lang} : séance : colonne lb')
            ph = pg.locator('[data-c="setW"]').first.get_attribute('placeholder')
            ok(ph in ('39,7', '39.7'), f'{lang} : séance : précédent 18 kg → {ph} lb')
            sug = pg.locator('#main').inner_text()
            ok(' kg' not in sug, f'{lang} : séance : aucun « kg » restant (suggestions converties)')
            pg.locator('[data-c="setW"]').first.fill('100'); pg.locator('[data-c="setW"]').first.blur(); pg.wait_for_timeout(300)
            raw = json.dumps(st())
            ok('45.359' in raw, f'{lang} : 100 lb saisi → 45,359 kg enregistré')
            ok(pg.locator('[data-c="setW"]').first.input_value() == '100', f'{lang} : champ toujours à 100')
            if lang == 'fr': pg.screenshot(path='/tmp/t153_lb.png')
            ok(not errs, f'{lang} : aucune erreur JS {errs[:2]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\n' + (f'{len(bad)} ÉCHEC(S)' if bad else 'TOUT EST OK'))
