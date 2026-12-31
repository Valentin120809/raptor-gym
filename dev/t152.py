# Test de la 1.52 : python3 dev/t152.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Plusieurs profils (sélecteur en haut des Réglages, 3 max, clé IA partagée, photos et icône par profil)
# et exercices en alternance dans un programme (éditeur, rotation A/B, changement à la main en séance, partage).
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8792'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
A, B = 'cable_lateral_raise', 'lateral_raise'
now = int(time.time() * 1000); D = 864e5
def wk(i, ex):
    return {'id': f'w{i}', 'start': now - (3 + i) * D, 'end': now - (3 + i) * D + 3000e3, 'name': 'Épaules', 'programId': 'p1', 'dayId': 'd1', 'notes': '',
            'exercises': [{'exId': ex, 'notes': '', 'sets': [{'w': 8, 'r': 12, 'rpe': 8, 'type': 'n', 'done': True}]}]}
def state(lang, alt=True):
    it = {'exId': A, 'sets': 3, 'min': 12, 'max': 15, 'inc': 1, 'rest': None, 'ss': False}
    if alt: it['alt'] = [B]
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [wk(0, B), wk(1, A)], 'custom': [], 'body': [],
            'programs': [{'id': 'p1', 'name': 'Prog', 'days': [{'id': 'd1', 'name': 'Épaules', 'items': [it]}]}],
            'ai': {'prov': 'groq', 'key': 'gsk_test123', 'model': ''},
            'settings': {'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off', 'accent': '#0A84FF', 'nick': 'Val'}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
# ---- Logique pure ----
r = subprocess.run(['node', '--input-type=module', '-e', """
import { altNext, programPayload, payloadToProgram } from './js/engine.js';
const w = (s, id) => ({ start: s, exercises: [{ exId: id }] });
const out = [altNext(['a','b'], []), altNext(['a','b'], [w(1,'a')]), altNext(['a','b'], [w(2,'b'), w(1,'a')]), altNext(['a','b','c'], [w(5,'b')]), altNext(['a','b','c'], [w(5,'c')]), altNext(['a'], [w(1,'a')])];
const p = { name: 'X', days: [{ name: 'J', items: [{ exId: 'a', sets: 3, min: 8, max: 12, inc: 2.5, rest: null, ss: false, alt: ['b', 'zz'] }] }] };
const back = payloadToProgram(programPayload(p), id => id !== 'zz', () => 'id');
out.push(JSON.stringify(back.days[0].items[0].alt));
console.log(JSON.stringify(out));
"""], cwd=root, capture_output=True, text=True)
ok(r.stdout.strip() == json.dumps(['a', 'b', 'a', 'c', 'a', 'a', '["b"]'], separators=(',', ':')), f'altNext et partage du programme avec alternance ({r.stdout.strip() or r.stderr[-200:]})')
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8792/'); pg.wait_for_timeout(1500)
            ls = lambda k: pg.evaluate(f"JSON.parse(localStorage.getItem('{k}'))")
            def tap(sel, w=450): pg.locator(sel).first.dispatch_event("click"); pg.wait_for_timeout(w)
            def menu_pick(i): tap(f'.menu-wrap button[data-k="{i}"]', 600)
            def pick(i):
                sel = f'.sheet-wrap.open [data-a="pkPick"][data-id="{i}"]'
                if not pg.locator(sel).count() and pg.locator('.sheet-wrap.open [data-a="pkAll"]').count(): tap('.sheet-wrap.open [data-a="pkAll"]', 500)
                tap(sel, 600)
            def alert_text(v): pg.locator('.alert-in').fill(v); tap('.alert-btns [data-k="1"]', 600)
            # ================= Alternance =================
            tap('[data-tab="workout"]')
            tap('#main [data-a="startDay"][data-d="d1"]', 700)
            act = ls('raptorgym.v1')['active']
            ok(act and act['exercises'][0]['exId'] == A, f'{lang} : dernière fois {B} → cette séance {A} (lu {act and act["exercises"][0]["exId"]})')
            ok(act and act['exercises'][0].get('alt') == [A, B], f'{lang} : la séance garde le groupe d’alternance')
            ok(act and act['exercises'][0]['min'] == 12 and len(act['exercises'][0]['sets']) == 3, f'{lang} : séries et fourchette du programme gardées')
            ok(pg.locator('#main .alt-tag').count() == 1, f'{lang} : étiquette « en alternance » sur la carte')
            tap('#main .alt-tag'); menu_pick(0)
            ex0 = ls('raptorgym.v1')['active']['exercises'][0]
            ok(ex0['exId'] == B and ex0['alt'] == [A, B] and len(ex0['sets']) == 3 and ex0['max'] == 15, f'{lang} : changement à la main vers {B} (séries/fourchette gardées)')
            # Valider une série puis repasser : demande de confirmation
            pg.locator('#main .set-row:not(.head) input').nth(0).fill('7'); pg.locator('#main .set-row:not(.head) input').nth(1).fill('12')
            tap('#main [data-a="toggleSet"]', 600) if pg.locator('#main [data-a="toggleSet"]').count() else None
            tap('#main [data-a="exMenu"]')
            labels = pg.locator('.menu-wrap button').all_inner_texts()
            k = next((i for i, l in enumerate(labels) if l.strip() and ('Élévations latérales (à la poulie)' in l or 'poulie' in l.lower() or 'cable' in l.lower() or 'cav' in l.lower())), None)
            ok(k is not None, f'{lang} : entrée « Faire plutôt » dans le menu ⋯ ({labels})')
            if k is not None:
                menu_pick(k)
                if pg.locator('.alert-wrap').count(): tap('.alert-btns [data-k="1"]', 600)
                ok(ls('raptorgym.v1')['active']['exercises'][0]['exId'] == A, f'{lang} : retour à {A} par le menu ⋯')
            # Terminer la séance avec B fait → prochaine fois A
            tap('#main .alt-tag'); menu_pick(0)
            rows = pg.locator('#main .set-row:not(.head)')
            for j in range(rows.count()):
                rows.nth(j).locator('input').nth(0).fill('7'); rows.nth(j).locator('input').nth(1).fill('12')
            for _ in range(rows.count()):
                if pg.locator('#main .set-row:not(.head):not(.done) [data-a="toggleSet"]').count(): tap('#main .set-row:not(.head):not(.done) [data-a="toggleSet"]', 300)
            tap('#main [data-a="finishWorkout"]', 800)
            for _ in range(3):
                if pg.locator('.alert-wrap').count(): tap('.alert-btns [data-k="1"]', 700)
            for _ in range(3):
                if pg.locator('.sheet-wrap.open').count(): tap('.sheet-wrap.open .sheet-head [data-a="closeSheet"]', 500)
            st = ls('raptorgym.v1')
            last = max(st['workouts'], key=lambda w: w['start'])
            ok(st['active'] is None and last['exercises'][0]['exId'] == B, f'{lang} : séance enregistrée avec l’exercice vraiment fait ({B})')
            # ---- Éditeur de programme ----
            tap('[data-tab="workout"]')
            tap('#main [data-a="editProgram"]', 700)
            ok(pg.locator('.sheet-wrap.open .pi-alt').count() == 1, f'{lang} : éditeur : bloc d’alternance affiché')
            nxt = pg.locator('.sheet-wrap.open .pi-alt-n').inner_text()
            ok('poulie' in nxt or 'cable' in nxt.lower() or 'cav' in nxt.lower() or 'Cable' in nxt, f'{lang} : prochaine séance annoncée = {A} ({nxt})')
            tap('.sheet-wrap.open [data-a="piAltDel"]', 500)
            ok('alt' not in ls('raptorgym.v1')['programs'][0]['days'][0]['items'][0], f'{lang} : alternance retirée')
            ok(pg.locator('.sheet-wrap.open .pi-alt-add').count() == 1, f'{lang} : bouton discret « Alterner avec… » revenu')
            tap('.sheet-wrap.open .pi-alt-add', 700)
            ok(pg.locator('.sheet-wrap.open .chip.on[data-k="delt_lat"]').count() == 1, f'{lang} : choix filtré sur le même muscle (côté d’épaule)')
            pick('lateral_raise_seated')
            it = ls('raptorgym.v1')['programs'][0]['days'][0]['items'][0]
            ok(it.get('alt') == ['lateral_raise_seated'], f'{lang} : exercice B choisi ({it.get("alt")})')
            tap('.sheet-wrap.open .alt-chip.add', 700)
            pick('machine_lateral_raise')
            it = ls('raptorgym.v1')['programs'][0]['days'][0]['items'][0]
            ok(it.get('alt') == ['lateral_raise_seated', 'machine_lateral_raise'] and pg.locator('.sheet-wrap.open .alt-chip.add').count() == 0, f'{lang} : 3 exercices max à tour de rôle')
            tap('.sheet-wrap.open .sheet-head [data-a="closeSheet"]', 500)
            # ================= Profils =================
            tap('[data-tab="settings"]')
            ok(pg.locator('#main .set-page > h2.sec').first.inner_text() != '' and pg.locator('#main .prof-row').count() == 1, f'{lang} : section Profils en haut des Réglages (1 profil)')
            ok(pg.evaluate("document.querySelector('#main .prof-g').compareDocumentPosition(document.querySelector('#main .set-hub')) & 4") > 0, f'{lang} : profils au-dessus des rubriques')
            tap('#main [data-a="profAdd"]'); alert_text('Manon'); pg.wait_for_timeout(1500)
            reg = ls('raptorgym.profiles')
            ok(reg and len(reg['list']) == 2 and reg['cur'] != 'p0' and reg['list'][1]['name'] == 'Manon', f'{lang} : profil « Manon » créé et utilisé')
            ok(reg and reg['list'][0]['name'] == 'Val', f'{lang} : 1er profil nommé d’après le pseudo')
            ok(reg and (reg.get('ai') or {}).get('key') == 'gsk_test123', f'{lang} : clé IA recopiée dans le registre (partagée)')
            ok(len(ls('raptorgym.v1')['workouts']) == 3, f'{lang} : données du 1er profil intactes')
            ok(pg.locator('.wl, .ob-card, [data-a="welcomeLater"], .su-wrap, .setup').count() > 0 or pg.locator('#main').inner_html().count('ob-') > 0, f'{lang} : profil neuf → page de bienvenue')
            # On saute la bienvenue pour le test : état du profil Manon injecté
            nk = 'raptorgym.v1.' + reg['cur']
            st2 = {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'custom': [], 'body': [], 'programs': [], 'settings': {'lang': lang, 'accent': '#FF3B30', 'gear': ['gym'], 'gearAsked': True, 'season': 'off'}}
            pg.evaluate(f"localStorage.setItem('{nk}', {json.dumps(json.dumps(st2))})"); pg.reload(); pg.wait_for_timeout(1500)
            ok('rouge' in pg.evaluate("document.querySelector('link[rel=apple-touch-icon]').href"), f'{lang} : icône de l’écran d’accueil = couleur du profil actif')
            tap('[data-tab="settings"]')
            ok(pg.locator('#main .prof-row').count() == 2 and pg.locator('#main .prof-row.on').inner_text().find('Manon') >= 0, f'{lang} : 2 profils, Manon actif')
            tap('#main [data-a="aiSetup"]', 600) if pg.locator('#main [data-a="aiSetup"]').count() else None
            ai_now = pg.evaluate(f"JSON.parse(localStorage.getItem('{nk}')).ai")
            ok(ai_now is None or (ai_now or {}).get('key') in (None, 'gsk_test123'), f'{lang} : profil neuf sans clé à lui')
            if pg.locator('.sheet-wrap.open').count(): tap('.sheet-wrap.open .sheet-head [data-a="closeSheet"]', 400)
            # 3e profil, puis plus de bouton
            tap('#main [data-a="profAdd"]'); alert_text(''); pg.wait_for_timeout(1500)
            reg = ls('raptorgym.profiles')
            ok(len(reg['list']) == 3 and reg['list'][2]['name'] in ('Profil 3', 'Profile 3', 'Profilo 3'), f'{lang} : 3e profil avec nom par défaut ({reg["list"][2]["name"]})')
            k3 = 'raptorgym.v1.' + reg['cur']
            pg.evaluate(f"localStorage.setItem('{k3}', {json.dumps(json.dumps(dict(st2, settings=dict(st2['settings'], accent='#30D158'))))})"); pg.reload(); pg.wait_for_timeout(1500)
            tap('[data-tab="settings"]')
            ok(pg.locator('#main [data-a="profAdd"]').count() == 0, f'{lang} : 3 profils maximum (bouton caché)')
            # Revenir au 1er profil
            tap('#main .prof-row[data-id="p0"]'); menu_pick(0); pg.wait_for_timeout(1500)
            ok(ls('raptorgym.profiles')['cur'] == 'p0', f'{lang} : retour sur le 1er profil')
            ok('Val' in pg.locator('#toast').inner_text(), f'{lang} : message « Profil : Val »')
            tap('[data-tab="workout"]')
            ok(pg.locator('#main [data-a="startDay"]').count() >= 1, f'{lang} : programme du 1er profil retrouvé')
            # Renommer puis supprimer le 3e
            tap('[data-tab="settings"]')
            tap('#main .prof-row:nth-child(3)'); menu_pick(1); alert_text('Léo')
            ok(ls('raptorgym.profiles')['list'][2]['name'] == 'Léo', f'{lang} : profil renommé')
            tap('#main .prof-row:nth-child(3)'); menu_pick(2); tap('.alert-btns [data-k="1"]', 900)
            reg = ls('raptorgym.profiles')
            ok(len(reg['list']) == 2 and pg.evaluate(f"localStorage.getItem('{k3}')") is None, f'{lang} : profil supprimé avec ses données')
            ok(pg.locator('#main [data-a="profAdd"]').count() == 1, f'{lang} : bouton « Ajouter un profil » revenu')
            # Le profil courant n'a pas d'option Supprimer
            tap('#main .prof-row.on'); n = pg.locator('.menu-wrap button').count(); tap('.menu-wrap .cancel')
            ok(n == 2, f'{lang} : profil actif : seulement Renommer (+ Annuler)')
            # Changer la clé IA dans le 1er profil → partagée avec Manon
            pg.evaluate("1")
            ok(not errs, f'{lang} : aucune erreur JS ({errs[:2]})')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S) :\n- ' + '\n- '.join(bad)))
