# Test de la 1.57 : python3 dev/t157.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Coefficients exercice × muscle : séries pondérées, séries directes, détail par exercice, modification à la main, objectifs.
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8797'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
now = int(time.time() * 1000)
def it(ex, sets): return {'exId': ex, 'sets': sets, 'min': 6, 'max': 10, 'inc': 2.5, 'rest': None, 'ss': False}
def done_ex(ex, n): return {'exId': ex, 'sets': [{'r': 8, 'w': 20, 'done': True, 'type': 'n'} for _ in range(n)]}
def state(lang):
    prog = {'id': 'p1', 'name': 'Test', 'days': [
        {'id': 'd1', 'name': 'Haut', 'items': [it('pull_up', 3), it('barbell_curl', 4), it('cable_row_wide', 2), it('face_pull', 2)]},
        {'id': 'd2', 'name': 'Bras', 'items': [it('hammer_curl', 4), it('archer_pull', 2)]}]}
    # séance de cette semaine (le lundi de la semaine en cours au plus tôt) : 3 tractions + 4 curls
    w = {'id': 'w1', 'name': 'Haut', 'start': now - 3600e3, 'end': now - 600e3, 'programId': 'p1', 'exercises': [done_ex('pull_up', 3), done_ex('barbell_curl', 4)]}
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'custom': [], 'body': [], 'workouts': [w], 'programs': [prog],
            'settings': {'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off', 'accent': '#0A84FF'}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
# ---- Logique pure ----
r = subprocess.run(['node', '--input-type=module', '-e', """
import * as E from './js/engine.js';
import { EXERCISES } from './js/data.js';
const exById = id => EXERCISES.find(e => e.id === id);
const g = (id, m) => E.coefOf(exById(id), m);
const out = {};
out.ex = { pu: g('pull_up', 'biceps'), pd: g('lat_pulldown', 'biceps'), cn: g('cable_row_neutral', 'biceps'), arch: g('archer_pull', 'biceps'), wide: g('cable_row_wide', 'biceps'),
  face: g('face_pull', 'biceps'), rev: g('rear_delt_machine', 'biceps'), bp: g('bench_press', 'triceps'), dip: g('dips_triceps', 'triceps'), dipc: g('dips_chest', 'triceps'),
  curl: g('barbell_curl', 'biceps'), hammer: g('hammer_curl', 'biceps'), pushup: g('push_up', 'triceps'), none: g('squat', 'biceps') };
// séance : 3 tractions (biceps 0,5) + 4 curls (biceps 1) + 2 archer (0,25) + 2 face pull (rien)
const wk = [{ start: 10, exercises: ['pull_up', 'barbell_curl', 'archer_pull', 'face_pull'].map((id, i) => ({ exId: id, sets: Array.from({ length: [3, 4, 2, 2][i] }, () => ({ r: 8, w: 10, done: true, type: 'n' })) })) }];
const v = E.muscleVolume(wk, exById, 0);
out.bi = [v.w.biceps, v.d.biceps]; out.dpost = v.w.delt_post; out.dos = [v.w.dos, v.d.dos];
out.old = E.muscleSets(wk, exById, 0).biceps;
const pr = { freq: 2, days: [{ items: [{ exId: 'pull_up', sets: 3 }, { exId: 'barbell_curl', sets: 4 }, { slot: 'x', exId: null, sets: 2 }] }] };
const pv = E.programVolume(pr, exById, () => 'biceps');
out.pv = [pv.w.biceps, pv.d.biceps, E.programTargets(pr, exById, () => 'biceps').biceps];
const wp = E.weekProgress({ biceps: 7.5 }, { biceps: 19 }, 2, { biceps: 4 }, { biceps: 8 });
out.wp = [wp.per.biceps.done, wp.per.biceps.target, wp.per.biceps.dDone, wp.per.biceps.dTarget];
// réglage à la main
let ovr = { pull_up: { biceps: 0.25, bogus: 1 }, barbell_curl: { biceps: 0.7 } };
E.setCoefSource(() => ovr);
out.ov = [g('pull_up', 'biceps'), g('barbell_curl', 'biceps'), E.coefEdited(exById('pull_up'), 'biceps'), E.coefEdited(exById('barbell_curl'), 'biceps')];
const v2 = E.muscleVolume(wk, exById, 0); out.bi2 = [v2.w.biceps, v2.d.biceps];
E.setCoefSource(null); out.back = g('pull_up', 'biceps');
// exercice perso sans table : ancien repère
const cx = { id: 'cx', primaryMuscles: ['pecs'], secondaryMuscles: ['triceps'] };
out.cx = [E.coefOf(cx, 'pecs'), E.coefOf(cx, 'triceps'), E.coefOf(cx, 'dos')];
console.log(JSON.stringify(out));
"""], cwd=root, capture_output=True, text=True)
try:
    o = json.loads(r.stdout.strip().splitlines()[-1])
except Exception:
    o = {}; print(r.stdout, r.stderr[-800:])
x = o.get('ex', {})
ok(x.get('pu') == .5 and x.get('pd') == .5 and x.get('cn') == .5, 'biceps : tractions, tirage vertical, rowing prise neutre = 0,5')
ok(x.get('arch') == .25 and x.get('wide') == .25, 'biceps : tirage archer et rowing coudes écartés = 0,25')
ok(x.get('face') == 0 and x.get('rev') == 0 and x.get('none') == 0, 'biceps : face pull, reverse pec deck, squat = 0')
ok(x.get('bp') == .5 and x.get('dipc') == .5 and x.get('dip') == 1 and x.get('pushup') == .5, 'triceps : développé couché, dips focus pecs, pompes = 0,5 ; dips focus triceps = 1')
ok(x.get('curl') == 1 and x.get('hammer') == 1, 'biceps : curls = 1')
ok(o.get('bi') == [3 * .5 + 4 + 2 * .25, 4], f'volume biceps pondéré 6 / directes 4 ({o.get("bi")})')
ok(o.get('old') == o['bi'][0], 'muscleSets = total pondéré de muscleVolume')
ok(o.get('dpost') == 4 and o.get('dos') == [3 + 0.5 * 2, 3], f'delt. arrière 4 (archer + face pull), dos {o.get("dos")} (tractions directes 3, archer 0,5×2)')
ok(o.get('pv') == [3 * .5 * 2 + 4 * 2 + 2 * 2, 4 * 2 + 2 * 2, 3 * .5 * 2 + 4 * 2 + 2 * 2], f'programme 2× : objectif biceps pondéré 15 / directes 12 ({o.get("pv")})')
ok(o.get('wp') == [7.5, 19, 4, 8], 'weekProgress garde directes faites / prévues')
ok(o.get('ov') == [0.25, 1, True, False], f'ajustement à la main : 0,25 pris ; valeur hors échelle (0,7) ignorée ({o.get("ov")})')
ok(o.get('bi2') == [3 * .25 + 4 + 2 * .25, 4 + 0], f'volume recalculé avec l’ajustement ({o.get("bi2")})')
ok(o.get('back') == .5, 'sans ajustement : retour à la valeur de la table')
ok(o.get('cx') == [1, .5, 0], 'exercice perso : principal 1, secondaire ½, autre 0')
def tex(s): return s.replace('\u202f', ' ').replace('\xa0', ' ')
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8797/'); pg.wait_for_timeout(1500)
            ls = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            def tap(sel, w=450): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
            sh = '.sheet-wrap.open '
            tap('[data-tab="progress"]', 600)
            if not pg.locator('#main .mrow').count(): tap('#main [data-a="toggleMusList"]', 500)
            row = pg.locator('#main .mrow[data-k="biceps"] .mrow-v').inner_text().split('\n')
            # objectif pondéré : pull_up 3×.5 + curl 4 + cable_row_wide 2×.25 + hammer 4 + archer 2×.25 = 1.5+4+.5+4+.5 = 10.5 ; fait : 1.5 + 4 = 5.5 ; directes prévues 8, faites 4
            ok(tex(row[0]).replace(' ', '') == '5,5/10,5' or tex(row[0]).replace(' ', '') == '5.5/10.5', f'{lang} : liste → biceps pondéré fait / prévu ({row[0]})')
            ok(len(row) > 1 and '4/8' in tex(row[-1]).replace(' ', ''), f'{lang} : liste → directes 4/8 sous le total ({row[1:]})')
            # Toucher le muscle → feuille avec coefficient et séries pondérées de chaque exercice
            tap('#main .mrow[data-k="biceps"]', 900)
            ok(pg.locator(sh + '.cf-row').count() >= 6, f'{lang} : feuille biceps → lignes par exercice ({pg.locator(sh + ".cf-row").count()})')
            pills = [tex(x) for x in pg.locator(sh + '.cf').all_inner_texts()]
            ok([x.replace('.', ',') for x in pills[:7]] == ['×0,5', '×1', '×0,25', '×1', '×0,25', '×1', '×0,5'], f'{lang} : coefficients affichés (prévu puis fait) {pills}')
            ok(pg.locator(sh + '.stats.two .stat').count() == 2, f'{lang} : directes et pondéré séparés en haut')
            tiles = [tex(x).replace(' ', '') for x in pg.locator(sh + '.stats.two .stat b').all_inner_texts()]
            ok(tiles[0] in ('4/8',) and tiles[1] in ('5,5/10,5', '5.5/10.5'), f'{lang} : tuiles {tiles}')
            # Modifier : tractions → 0,25
            first = pg.locator(sh + '.cf-row').first
            first.locator('.cf').dispatch_event('click'); pg.wait_for_timeout(700)
            ok(pg.locator('.sheet-wrap.open').count() == 2 and pg.locator(sh + '[data-a="coefSet"]').count() == 4, f'{lang} : feuille de coefficient (4 choix)')
            tap(sh + '[data-a="coefSet"][data-v="0.25"]', 700)
            ok(ls()['settings'].get('coef', {}).get('pull_up', {}).get('biceps') == 0.25, f'{lang} : ajustement enregistré')
            ok(pg.locator(sh + '[data-a="coefReset"]').count() == 1, f'{lang} : bouton « valeur d’origine »')
            tap(sh + '[data-a="closeSheet"]', 600)
            tiles = [tex(x).replace(' ', '') for x in pg.locator(sh + '.stats.two .stat b').all_inner_texts()]
            # pondéré prévu : 10,5 - 3×0,25 = 9,75 ; fait : 5,5 - 0,75 = 4,75
            ok(tiles[1] in ('4,75/9,75', '4.75/9.75'), f'{lang} : totaux recalculés après le changement ({tiles})')
            # Remettre la valeur d'origine
            pg.locator(sh + '.cf-row').first.locator('.cf').dispatch_event('click'); pg.wait_for_timeout(700)
            tap(sh + '[data-a="coefReset"]', 700)
            ok('coef' not in ls()['settings'], f'{lang} : retour à l’origine = champ retiré')
            tap(sh + '[data-a="closeSheet"]', 600)
            tap(sh + '[data-a="closeSheet"]', 600)
            # Toucher le muscle sur le corps : détail visible sans ouvrir la feuille
            tap('#main [data-a="progMuscle"][data-k="triceps"]', 700) if pg.locator('#main [data-a="progMuscle"][data-k="triceps"]').count() else None
            tap('#main .mrow[data-k="biceps"]', 700); tap(sh + '[data-a="closeSheet"]', 600)
            ok(pg.locator('#main .cf-row').count() >= 6, f'{lang} : détail aussi sous le corps quand un muscle est choisi ({pg.locator("#main .cf-row").count()})')
            ok(not errs, f'{lang} : aucune erreur JS ({errs[:2]})')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'))
sys.exit(1 if bad else 0)
