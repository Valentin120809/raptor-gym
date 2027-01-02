# Test de la 1.54 : python3 dev/t154.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Aliments Ciqual 2025 (recherche, liste, saisie rapide, micronutriments), programmes actifs / désactivés,
# supersets (lettre, liaison, halo dans chaque esthétique), 4 nouvelles esthétiques, 7 décors, 3 langues.
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8794'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
A, B2, C3 = 'bench_press', 'barbell_row', 'squat'
now = int(time.time() * 1000); D = 864e5
def state(lang):
    it = lambda e, ss=False: {'exId': e, 'sets': 2, 'min': 8, 'max': 12, 'inc': 2, 'rest': None, 'ss': ss}
    p1 = {'id': 'p1', 'name': 'Prog Un', 'days': [{'id': 'd1', 'name': 'Push Pull', 'items': [it(A, True), it(B2), it(C3)]}]}
    p2 = {'id': 'p2', 'name': 'Prog Deux', 'days': [{'id': 'd2', 'name': 'Jambes', 'items': [it(C3)]}]}
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'custom': [], 'body': [], 'programs': [p1, p2],
            'settings': {'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off'}}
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
            pg.goto('http://localhost:8794/'); pg.wait_for_timeout(1800)
            st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            def tap(sel, w=450): pg.locator(sel).first.dispatch_event("click"); pg.wait_for_timeout(w)
            # ---- Aliments ----
            tap('[data-tab="nutrition"]'); tap('#main [data-a="addFood"]', 700)
            n0 = pg.locator('#flist [data-a="foodPick"]').count()
            ok(n0 == 0 and pg.locator('#flist .cat-chips .chip').count() > 5, f'{lang} : sans recherche, les catégories (v2.6)')
            tap('#flist .cat-chips .chip'); n0 = pg.locator('#flist [data-a="foodPick"]').count(); ok(5 < n0 < 600, f'{lang} : catégorie = la liste de base ({n0} lignes)'); tap('#fcats .chip')
            ok(pg.locator('#flist .foot', has_text='Ciqual').count() >= 1, f'{lang} : phrase qui annonce les aliments Ciqual')
            q = {'fr': 'riz thaï', 'en': 'thai rice', 'it': 'thai rice'}[lang]
            pg.locator('[data-in="foodSearch"]').fill(q); pg.wait_for_timeout(500)
            txt = pg.locator('#flist').inner_text()
            ok('Ciqual 2025' in txt and ('Riz thaï' in txt or 'Thai' in txt), f'{lang} : « {q} » trouve le riz thaï dans la section Ciqual')
            pg.locator('[data-in="foodSearch"]').fill('fromage'); pg.wait_for_timeout(500)
            nf = pg.locator('#flist [data-a="foodPick"]').count()
            nq = pg.locator('#flist .sec', has_text='Ciqual').locator('xpath=following-sibling::div[1]').locator('[data-a="foodPick"]').count()
            ok(nq == 120 and pg.locator('#flist .foot', has_text='120').count() + pg.locator('#flist .foot').count() > 0, f'{lang} : recherche large : Ciqual plafonné à 120 ({nq} lignes, {nf} en tout)')
            pg.locator('[data-in="foodSearch"]').fill('')
            pg.wait_for_timeout(300)
            r = pg.evaluate("""async () => { const d = await import('./js/data.js'), m = await import('./js/micros.js'), e = await import('./js/engine.js');
              const cq = d.FOODS.filter(f => f.cq), th = d.FOODS.find(f => f.name.fr.startsWith('Riz thaï, cuit'));
              const pm = e.parseMeal('200 g riz thaï, 2 oeufs, poulet', d.FOODS, 'fr').map(x => d.FOODS[x.i]?.name.fr);
              return { n: cq.length, base: d.FOOD_BASE_N, th: !!th, mi: !!(th && m.MI[th.name.fr]), withMi: cq.filter(f => m.MI[f.name.fr]).length, pm,
                cats: [...new Set(cq.map(f => f.cat))].sort(), macros: cq.every(f => f.kcal >= 0 && f.p >= 0 && f.c >= 0 && f.f >= 0) }; }""")
            ok(r['n'] > 3000, f"{lang} : {r['n']} aliments Ciqual ajoutés")
            ok(r['th'] and r['mi'], f'{lang} : riz thaï avec micronutriments')
            ok(r['withMi'] > 2000, f"{lang} : {r['withMi']} aliments Ciqual avec micronutriments")
            ok(r['macros'], f'{lang} : macros toutes ≥ 0')
            ok(r['pm'][0].startswith('Riz thaï') and r['pm'][1] == 'Œuf entier' and r['pm'][2] == 'Blanc de poulet cuit', f"{lang} : saisie rapide {r['pm']}")
            ok('misc' in r['cats'], f'{lang} : catégorie « épices, condiments et divers »')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            pg.goto('http://localhost:8794/'); pg.wait_for_timeout(1500)
            # ---- Programmes actifs ----
            tap('[data-tab="workout"]')
            ok(pg.locator('#main .prog-head').count() == 2, f'{lang} : 2 programmes actifs affichés')
            pg.locator('#main [data-c="progOn"][data-id="p2"]').first.click(); pg.wait_for_timeout(600)
            ok(st()['programs'][1].get('off') is True, f'{lang} : Prog Deux désactivé et enregistré')
            ok(pg.locator('#main .prog-head').count() == 1 and pg.locator('#main [data-a="progOffToggle"]').count() == 1, f'{lang} : programme désactivé rangé (bouton pour le voir)')
            ok(pg.locator('#main [data-a="startDay"][data-p="p2"]').count() == 0, f'{lang} : séance du programme désactivé cachée')
            tap('#main [data-a="progOffToggle"]')
            ok(pg.locator('#main .prog-off [data-c="progOn"][data-id="p2"]').count() == 1, f'{lang} : liste des désactivés dépliée')
            pg.locator('#main .prog-off [data-c="progOn"][data-id="p2"]').first.click(); pg.wait_for_timeout(600)
            ok('off' not in st()['programs'][1] and pg.locator('#main .prog-head').count() == 2, f'{lang} : réactivé')
            tap('#main [data-a="editProgram"][data-id="p1"]', 600)
            ok(pg.locator('.sheet [data-c="progOn"][data-id="p1"]').count() == 1, f'{lang} : interrupteur dans l’éditeur')
            ok(pg.locator('.sheet .pi.ss .ss-pos').count() == 2, f'{lang} : éditeur : superset A1 / A2')
            pg.keyboard.press('Escape'); pg.goto('http://localhost:8794/'); pg.wait_for_timeout(1500)
            # ---- Superset en séance, dans chaque esthétique ----
            tap('[data-tab="workout"]'); tap('#main [data-a="startDay"][data-p="p1"]', 900)
            cards = pg.locator('#main .ex-card')
            ok(cards.count() == 3, f'{lang} : 3 exercices en séance')
            pos = pg.locator('#main .ex-card .ss-pos').all_inner_texts()
            ok([x.replace('\n', '') for x in pos] == ['A1/2', 'A2/2'], f'{lang} : étiquettes {pos}')
            ok('ss-first' in cards.nth(0).get_attribute('class') and 'ss-last' in cards.nth(1).get_attribute('class') and 'ss' not in cards.nth(2).get_attribute('class').split(), f'{lang} : classes de liaison')
            ok(pg.evaluate("getComputedStyle(document.querySelector('.ex-card.ss-first'), '::after').content") != 'none', f'{lang} : liaison dessinée entre les cartes')
            for k in ['classic', 'iris', 'beast', 'gymbro', 'gymgirl', 'clean', 'goth', 'neon', 'jurassic', 'mono', 'retro', 'cosmos', 'zen', 'glace', 'luxe']:
                pg.evaluate(f"(() => {{ const s = JSON.parse(localStorage.getItem('raptorgym.v1')); s.settings.look = '{k}'; localStorage.setItem('raptorgym.v1', JSON.stringify(s)); }})()")
                pg.reload(); pg.wait_for_timeout(1300); tap('[data-tab="workout"]')
                if pg.locator('#main .ex-card').count() == 0: tap('#main [data-a="wkResume"]', 600)
                sh = pg.evaluate("(() => { const c = getComputedStyle(document.querySelector('.ex-card.ss')); return [c.boxShadow, c.borderTopWidth, c.outlineStyle]; })()")
                plain = pg.evaluate("getComputedStyle(document.querySelectorAll('.ex-card')[2]).boxShadow")
                ok(sh[0] != plain or sh[1] != '0px' or sh[2] != 'none', f'{lang} : {k} : superset différent d’un exercice seul')
            pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('raptorgym.v1')); s.settings.look = 'classic'; s.active = null; localStorage.setItem('raptorgym.v1', JSON.stringify(s)); })()")
            pg.reload(); pg.wait_for_timeout(1300)
            # ---- Nouvelles esthétiques ----
            tap('[data-tab="settings"]'); tap('#main [data-a="setOpen"][data-k="look"]')
            ok(pg.locator('#main .lk').count() == 15, f'{lang} : 15 esthétiques')
            exp = {'cosmos': ('#9D8CFF', True), 'zen': (None, False), 'glace': (None, False), 'luxe': ('#D4AF37', True)}
            for k, (acc, forced) in exp.items():
                tap(f'#main .lk[data-k="{k}"]')
                ok(pg.evaluate('document.documentElement.dataset.look') == k and st()['settings']['look'] == k, f'{lang} : {k} appliquée')
                if acc: ok(pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase()") == acc, f'{lang} : {k} accent {acc}')
                if forced: ok(pg.evaluate('document.documentElement.classList.contains("dark")'), f'{lang} : {k} impose le sombre')
                ok(pg.evaluate("getComputedStyle(document.getElementById('lookfx'), '::before').backgroundImage") != 'none', f'{lang} : {k} décor de fond')
            tap('#main .lk[data-k="classic"]')
            # ---- Décors d'avatar ----
            r = pg.evaluate("""async () => { const a = await import('./js/avatar.js'); const ids = ['bg_mountain','bg_desert','bg_city','bg_sakura','bg_ocean','bg_aurora','bg_space'];
              const sz = await Promise.all(ids.map(id => new Promise(res => { const i = new Image(); i.onload = () => res(i.naturalWidth); i.onerror = () => res(0); i.src = 'img/av/' + id + '.png'; })));
              return { items: ids.every(id => a.ITEM[id] && a.ITEM[id].slot === 'bg'), sz, shop: ids.filter(id => a.ITEM[id].price > 0).length, chest: ids.filter(id => a.ITEM[id].chest).length }; }""")
            ok(r['items'] and all(s == 212 for s in r['sz']), f"{lang} : 7 décors chargés {r['sz']}")
            ok(r['shop'] == 4 and r['chest'] == 3, f'{lang} : 4 décors en boutique, 3 dans les coffres')
            sw = open(os.path.join(root, 'sw.js')).read()
            ok(all(f'img/av/{i}.png' in sw for i in ['bg_mountain', 'bg_space']) and 'js/foods-ciqual.js' in sw, f'{lang} : nouveaux fichiers dans sw.js')
            ok(not errs, f'{lang} : aucune erreur JS {errs[:2]}')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'))
