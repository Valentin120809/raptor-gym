# Test de la 1.55 : python3 dev/t155.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Alternance : réglages propres à chaque exercice alterné, rythme « à chaque séance » / « toutes les N semaines »,
# partage rétrocompatible ; dips focus pecs / focus triceps.
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8795'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
now = int(time.time() * 1000); D = 864e5
def wk(i, days, exs):
    return {'id': f'w{i}', 'start': now - days * D, 'end': now - days * D + 3000e3, 'name': 'A', 'programId': 'p1', 'dayId': 'd1', 'notes': '',
            'exercises': [{'exId': e, 'notes': '', 'sets': [{'w': 40, 'r': 10, 'rpe': 8, 'type': 'n', 'done': True}]} for e in exs]}
def state(lang):
    i0 = {'exId': 'lat_pulldown_uni', 'sets': 3, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': None, 'ss': False, 'alt': ['pull_up'],
          'altSet': {'pull_up': {'sets': 4, 'min': 6, 'max': 10, 'inc': 2.5, 'rest': 150}}, 'altMode': {'by': 'weeks', 'n': 4}}
    i1 = {'exId': 'bench_press', 'sets': 3, 'min': 6, 'max': 10, 'inc': 2.5, 'rest': None, 'ss': False, 'alt': ['dips_chest'],
          'altSet': {'dips_chest': {'sets': 2, 'min': 8, 'max': 12, 'inc': 2.5, 'rest': 120}}}
    i2 = {'exId': 'pec_deck', 'sets': 2, 'min': 10, 'max': 15, 'inc': 2.5, 'rest': None, 'ss': False}
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'custom': [], 'body': [],
            'workouts': [wk(0, 10, ['lat_pulldown_uni', 'bench_press']), wk(1, 3, ['lat_pulldown_uni', 'bench_press'])],
            'programs': [{'id': 'p1', 'name': 'Arnold', 'days': [{'id': 'd1', 'name': 'A', 'items': [i0, i1, i2]}]}],
            'settings': {'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off', 'accent': '#0A84FF'}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
# ---- Logique pure ----
r = subprocess.run(['node', '--input-type=module', '-e', """
import { altInfo, altNext, programPayload, payloadToProgram, encodeShare, decodeShare } from './js/engine.js';
import { EXERCISES } from './js/data.js';
const D = 864e5, now = new Date(2026, 11, 20, 18).getTime(), w = (d, id) => ({ start: now - d * D, exercises: [{ exId: id }] });
const W = { by: 'weeks', n: 4 }, out = {};
out.s = altNext(['a', 'b'], [w(3, 'a')]);
out.w1 = altInfo(['a', 'b'], [w(3, 'a'), w(10, 'a')], W, now);
out.w2 = altNext(['a', 'b'], [w(1, 'a'), w(28, 'a')], W, now);
out.w3 = altNext(['a', 'b'], [w(1, 'a'), w(27, 'a'), w(40, 'b')], W, now);
out.w4 = altNext(['a', 'b'], [w(2, 'b'), w(29, 'a')], W, now);
out.w5 = altNext(['a', 'b'], [], W);
const p = { name: 'X', days: [{ name: 'J', items: [
  { exId: 'lat_pulldown_uni', sets: 3, min: 8, max: 12, inc: 2.5, rest: null, ss: false, alt: ['pull_up', 'zz'], altSet: { pull_up: { sets: 4, min: 6, max: 10, inc: 2.5, rest: 150 } }, altMode: { by: 'weeks', n: 5 } },
  { exId: 'bench_press', sets: 3, min: 6, max: 10, inc: 2.5, rest: null, ss: false, alt: ['dips_chest'] }] }] };
const known = id => id !== 'zz';
const back = payloadToProgram(decodeShare(encodeShare(programPayload(p))), known, () => 'id');
out.b0 = back.days[0].items[0]; out.b1 = back.days[0].items[1];
const old = { k: 'p', n: 'O', d: [{ n: 'J', i: [['bench_press', 3, 6, 10, 2.5, null, 0, null, ['dips']]] }] };
out.old = payloadToProgram(old, () => true, () => 'id').days[0].items[0];
const { addMore } = await import('./js/exercises-more.js');
const ex = id => EXERCISES.find(e => e.id === id);
out.dc = ex('dips_chest')?.name.fr; out.dt = ex('dips_triceps')?.name.fr; out.dtm = ex('dips_triceps')?.primaryMuscles; out.d = !!ex('dips');
console.log(JSON.stringify(out));
"""], cwd=root, capture_output=True, text=True)
try:
    o = json.loads(r.stdout.strip())
except Exception:
    o = {}; print(r.stdout, r.stderr[-800:])
ok(o.get('s') == 'b', 'à chaque séance : on passe au suivant')
ok(o.get('w1', {}).get('next') == 'a' and o['w1'].get('left') == 18, f'toutes les 4 semaines : même exercice, change dans 18 jours ({o.get("w1")})')
ok(o.get('w2') == 'b', 'bloc de 4 semaines fini (28 jours) → exercice suivant')
ok(o.get('w3') == 'a', 'le bloc part de la 1re séance faite avec l’exercice en cours (27 jours → on garde)')
ok(o.get('w4') == 'b', 'changement fait à la main = nouveau bloc')
ok(o.get('w5') == 'a', 'jamais fait → le premier')
b0 = o.get('b0', {})
ok(b0.get('alt') == ['pull_up'] and b0.get('altSet', {}).get('pull_up') == {'sets': 4, 'min': 6, 'max': 10, 'inc': 2.5, 'rest': 150}, f'partage : réglages de l’exercice alterné gardés ({b0})')
ok(b0.get('altMode') == {'by': 'weeks', 'n': 5}, 'partage : rythme toutes les 5 semaines gardé')
ok('altSet' not in o.get('b1', {}) and 'altMode' not in o.get('b1', {}) and o.get('b1', {}).get('alt') == ['dips_chest'], 'partage : alternance sans réglages ni rythme = comme avant')
ok(o.get('old', {}).get('alt') == ['dips'] and 'altSet' not in o.get('old', {}) and 'altMode' not in o.get('old', {}), 'ancien code (1.52) : relu, à chaque séance, réglages du principal')
ok(o.get('dc') == 'Dips (focus pecs, buste penché)' and o.get('dt') == 'Dips (focus triceps, buste droit)' and o.get('dtm') == ['triceps'] and o.get('d'), f'dips focus pecs / triceps ajoutés, ancien « Dips » gardé ({o.get("dc")}, {o.get("dt")})')
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8795/'); pg.wait_for_timeout(1500)
            ls = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            def tap(sel, w=450): pg.locator(sel).first.dispatch_event("click"); pg.wait_for_timeout(w)
            def menu_pick(i): tap(f'.menu-wrap button[data-k="{i}"]', 600)
            def alert_text(v): pg.locator('.alert-in').fill(v); tap('.alert-btns [data-k="1"]', 600)
            item = lambda k: ls()['programs'][0]['days'][0]['items'][k]
            # ---- Séance ----
            tap('[data-tab="workout"]')
            tap('#main [data-a="startDay"][data-d="d1"]', 700)
            ex = ls()['active']['exercises']
            ok(ex[0]['exId'] == 'lat_pulldown_uni' and len(ex[0]['sets']) == 3 and ex[0]['min'] == 8, f'{lang} : bloc de 4 semaines en cours → on garde le tirage unilatéral (3 × 8–12)')
            ok(ex[1]['exId'] == 'dips_chest' and len(ex[1]['sets']) == 2 and ex[1]['min'] == 8 and ex[1]['max'] == 12 and ex[1]['rest'] == 120, f'{lang} : à chaque séance → dips pecs avec SES réglages (2 × 8–12, 2:00) ({ex[1]["exId"]} {len(ex[1]["sets"])} {ex[1]["min"]}-{ex[1]["max"]})')
            ok(ex[2]['exId'] == 'pec_deck' and 'alt' not in ex[2], f'{lang} : exercice sans alternance inchangé')
            tap('#main .alt-tag'); menu_pick(0)
            e0 = ls()['active']['exercises'][0]
            ok(e0['exId'] == 'pull_up' and len(e0['sets']) == 4 and e0['min'] == 6 and e0['max'] == 10 and e0['rest'] == 150, f'{lang} : passer aux tractions à la main → leurs réglages (4 × 6–10, 2:30)')
            tap('#main .alt-tag'); menu_pick(0)
            e0 = ls()['active']['exercises'][0]
            ok(e0['exId'] == 'lat_pulldown_uni' and len(e0['sets']) == 3 and e0['min'] == 8, f'{lang} : et retour (3 × 8–12)')
            tap('#main [data-a="cancelWorkout"]', 500); tap('.alert-btns [data-k="1"]', 600)
            ok(ls()['active'] is None, f'{lang} : séance annulée')
            # ---- Éditeur ----
            tap('#main [data-a="editProgram"]', 700)
            sh = '.sheet-wrap.open '
            ok(pg.locator(sh + '.alt-row').count() == 2, f'{lang} : une ligne de réglages par exercice alterné')
            m0 = pg.locator(sh + '.alt-mode').nth(0).inner_text()
            ok('4' in m0, f'{lang} : rythme affiché « toutes les 4 semaines » ({m0})')
            n0 = pg.locator(sh + '.pi-alt-n').nth(0).inner_text()
            ok('18' in n0, f'{lang} : prochaine séance + « change dans 18 jours » ({n0})')
            ok(pg.locator(sh + '.alt-row [data-alt="pull_up"][data-f="min"]').input_value() == '6', f'{lang} : fourchette des tractions affichée (6)')
            f = pg.locator(sh + '.alt-row [data-alt="pull_up"][data-f="sets"]'); f.fill('5'); f.dispatch_event('change'); pg.wait_for_timeout(300)
            f = pg.locator(sh + '.alt-row [data-alt="pull_up"][data-f="max"]'); f.fill('4'); f.dispatch_event('change'); pg.wait_for_timeout(300)
            it0 = item(0)
            ok(it0['altSet']['pull_up']['sets'] == 5 and it0['altSet']['pull_up']['max'] == 4 and it0['altSet']['pull_up']['min'] == 4 and it0['sets'] == 3 and it0['min'] == 8, f'{lang} : modifier les tractions ne touche pas le tirage ({it0["altSet"]["pull_up"]})')
            ok(pg.locator(sh + '.alt-row [data-alt="pull_up"][data-f="min"]').input_value() == '4', f'{lang} : fourchette corrigée sur place (min ≤ max)')
            # Rythme
            tap(sh + '.alt-mode'); menu_pick(0)
            ok('altMode' not in item(0), f'{lang} : rythme « à chaque séance »')
            tap(sh + '.alt-mode'); menu_pick(2)
            ok(item(0).get('altMode') == {'by': 'weeks', 'n': 5}, f'{lang} : rythme « toutes les 5 semaines »')
            tap(sh + '.alt-mode'); menu_pick(4); alert_text('8')
            ok(item(0).get('altMode') == {'by': 'weeks', 'n': 8}, f'{lang} : autre durée : 8 semaines')
            tap(sh + '.alt-mode'); menu_pick(4); alert_text('40')
            ok(item(0).get('altMode') == {'by': 'weeks', 'n': 12}, f'{lang} : plafonné à 12 semaines')
            # Ajouter une alternance : réglages logiques pour le nouvel exercice
            tap(sh + '.pi-alt-add', 700)
            sel = sh + '[data-a="pkPick"][data-id="cable_fly"]'
            if not pg.locator(sel).count() and pg.locator(sh + '[data-a="pkAll"]').count(): tap(sh + '[data-a="pkAll"]', 500)
            tap(sel, 700)
            it2 = item(2)
            ok(it2.get('alt') == ['cable_fly'] and it2.get('altSet', {}).get('cable_fly', {}).get('sets') == 2, f'{lang} : nouvelle alternance avec ses propres réglages ({it2.get("altSet")})')
            # Retirer : tout est nettoyé
            dels = pg.locator(sh + '[data-a="piAltDel"]')
            dels.nth(dels.count() - 1).dispatch_event('click'); pg.wait_for_timeout(500)
            it2 = item(2)
            ok('alt' not in it2 and 'altSet' not in it2 and 'altMode' not in it2, f'{lang} : alternance retirée proprement')
            ok(not errs, f'{lang} : aucune erreur JS ({errs[:2]})')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'))
