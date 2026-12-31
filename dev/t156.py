# Test de la 1.56 : python3 dev/t156.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Programme fait 1× à 4× par semaine (program.freq) : séries prévues multipliées, partage rétrocompatible, éditeur.
import json, os, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8796'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
now = int(time.time() * 1000); D = 864e5
def it(ex, sets): return {'exId': ex, 'sets': sets, 'min': 6, 'max': 10, 'inc': 2.5, 'rest': None, 'ss': False}
def state(lang, freq=None):
    prog = {'id': 'p1', 'name': 'Haut Bas', 'days': [
        {'id': 'd1', 'name': 'Haut', 'items': [it('bench_press', 4), it('pec_deck', 2)]},
        {'id': 'd2', 'name': 'Bas', 'items': [it('squat', 3)]}]}
    if freq: prog['freq'] = freq
    return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'custom': [], 'body': [], 'workouts': [], 'programs': [prog],
            'settings': {'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off', 'accent': '#0A84FF'}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
# ---- Logique pure ----
r = subprocess.run(['node', '--input-type=module', '-e', """
import { progFreq, programTargets, programPayload, payloadToProgram, encodeShare, decodeShare } from './js/engine.js';
import { EXERCISES } from './js/data.js';
await import('./js/exercises-more.js');
const exById = id => EXERCISES.find(e => e.id === id);
const mk = f => ({ name: 'X', ...(f !== undefined ? { freq: f } : {}), days: [{ name: 'A', items: [{ exId: 'bench_press', sets: 4, min: 6, max: 10, inc: 2.5, rest: null, ss: false }, { slot: 'x', exId: null, sets: 2 }] }] });
const out = {};
out.f = [undefined, 0, 1, 2, 3, 4, 5, 2.4, '3', 'x', null].map(v => progFreq({ freq: v }));
out.nop = progFreq(undefined);
const t1 = programTargets(mk(), exById, () => 'dos'), t2 = programTargets(mk(2), exById, () => 'dos'), t3 = programTargets(mk(3), exById, () => 'dos');
out.t1 = t1; out.t2 = t2; out.t3 = t3;
const code = encodeShare(programPayload(mk(3)));
out.pf = decodeShare(code).f; out.back = payloadToProgram(decodeShare(code), () => true, () => 'id', () => true)?.freq;
out.pf1 = 'f' in decodeShare(encodeShare(programPayload(mk()))); out.back1 = payloadToProgram(decodeShare(encodeShare(programPayload(mk()))), () => true, () => 'id', () => true);
out.back1f = out.back1 && 'freq' in out.back1;
const old = { k: 'p', n: 'O', d: [{ n: 'J', i: [['bench_press', 3, 6, 10, 2.5, null, 0]] }] };
out.old = payloadToProgram(old, () => true, () => 'id'); out.oldf = out.old && 'freq' in out.old;
const big = payloadToProgram({ ...decodeShare(code), f: 99 }, () => true, () => 'id', () => true); out.big = big.freq;
console.log(JSON.stringify(out));
"""], cwd=root, capture_output=True, text=True)
try:
    o = json.loads(r.stdout.strip())
except Exception:
    o = {}; print(r.stdout, r.stderr[-800:])
ok(o.get('f') == [1, 1, 1, 2, 3, 4, 4, 2, 3, 1, 1], f'progFreq : 1 à 4, sinon 1 ({o.get("f")})')
ok(o.get('nop') == 1, 'progFreq sans programme = 1')
t1, t2, t3 = o.get('t1', {}), o.get('t2', {}), o.get('t3', {})
ok(t1 and all(abs(t2[k] - 2 * t1[k]) < 1e-9 and abs(t3[k] - 3 * t1[k]) < 1e-9 for k in t1) and set(t1) == set(t2) == set(t3), f'séries prévues ×2 et ×3 pour tous les muscles, créneaux vides compris ({t1} → {t2})')
ok(t1.get('pecs') == 4 and t2.get('pecs') == 8 and t3.get('pecs') == 12 and t2.get('dos') == 4, 'pecs 4 → 8 → 12, créneau « dos » 2 → 4')
ok(o.get('pf') == 3 and o.get('back') == 3, 'partage : fréquence 3× gardée')
ok(o.get('pf1') is False and o.get('back1f') is False, 'partage : 1× n’ajoute rien au code (identique à avant)')
ok(o.get('oldf') is False, 'ancien code sans fréquence : 1×')
ok(o.get('big') == 4, 'code avec fréquence aberrante : plafonnée à 4')
def pecs_row(pg):
    tap = lambda sel, w=450: (pg.locator(sel).first.dispatch_event('click'), pg.wait_for_timeout(w))
    return tap
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ['fr', 'en', 'it']:
            ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(f"if (!sessionStorage.x) {{ localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(state(lang)))}); sessionStorage.x = 1; }}")
            pg.goto('http://localhost:8796/'); pg.wait_for_timeout(1500)
            ls = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
            def tap(sel, w=450): pg.locator(sel).first.dispatch_event('click'); pg.wait_for_timeout(w)
            sh = '.sheet-wrap.open '
            def pecs():
                tap('[data-tab="progress"]', 600)
                if not pg.locator('#main .mrow').count(): tap('#main [data-a="toggleMusList"]', 500)
                row = pg.locator('#main .mrow[data-k="pecs"] .mrow-v')
                return row.inner_text().split('\n')[0].replace(' ', '') if row.count() else ''  # 1.57 : 2e ligne = séries directes
            # 1× : 4 séries de développé couché + pec deck (2 séries principales pecs)
            v1 = pecs()
            ok(v1.endswith('/6'), f'{lang} : 1×/semaine → objectif pecs 6 séries ({v1})')
            # Éditeur : régler 2×
            tap('[data-tab="workout"]', 500)
            ok(pg.locator('#main .prog-fq').count() == 0, f'{lang} : pas d’étiquette quand c’est 1×')
            tap('#main [data-a="editProgram"]', 700)
            ok(pg.locator(sh + '[data-a="progFreq"]').count() == 4 and pg.locator(sh + '[data-a="progFreq"].on').inner_text().startswith('1'), f'{lang} : 4 choix, 1× sélectionné')
            foot = pg.locator(sh + 'p.foot').nth(1).inner_text()
            ok('2' in foot and '7' not in foot, f'{lang} : « 2 séances par semaine » ({foot[:50]})')
            tap(sh + '[data-a="progFreq"][data-k="2"]', 500)
            ok(ls()['programs'][0].get('freq') == 2 and pg.locator(sh + '[data-a="progFreq"].on').inner_text().startswith('2'), f'{lang} : 2× enregistré et sélectionné')
            foot = pg.locator(sh + 'p.foot').nth(1).inner_text()
            ok('4' in foot, f'{lang} : calcul affiché 2 séances × 2 = 4 ({foot[:70]})')
            tap(sh + '[data-a="progFreq"][data-k="4"]', 500)
            foot = pg.locator(sh + 'p.foot').nth(1).inner_text()
            ok(ls()['programs'][0].get('freq') == 4 and '8' in foot and ('7' in foot), f'{lang} : 4× → 8 séances, avertissement « plus de 7 » ({foot[:120]})')
            tap(sh + '[data-a="progFreq"][data-k="2"]', 500)
            tap(sh + '[data-a="dupProgram"]', 800)
            ok(len(ls()['programs']) == 2 and ls()['programs'][1].get('freq') == 2, f'{lang} : copie du programme garde la fréquence')
            # Fermer, étiquette sur l'accueil, objectifs doublés
            tap(sh + '[data-a="closeSheet"]', 500)
            ok(pg.locator('#main .prog-fq').count() >= 1, f'{lang} : étiquette « 2× / sem. » à côté du nom')
            # Supprimer la copie pour ne suivre que le 1er programme
            ls_ = ls(); ls_['programs'] = ls_['programs'][:1]; ls_['programs'][0]['freq'] = 2
            pg.evaluate("s => { localStorage.setItem('raptorgym.v1', s); }", json.dumps(ls_)); pg.reload(); pg.wait_for_timeout(1500)
            v2 = pecs()
            ok(v2.endswith('/12'), f'{lang} : 2×/semaine → objectif pecs 12 séries ({v2})')
            # Retour à 1× : le champ disparaît des données
            tap('[data-tab="workout"]', 500); tap('#main [data-a="editProgram"]', 700)
            tap(sh + '[data-a="progFreq"][data-k="1"]', 500)
            ok('freq' not in ls()['programs'][0], f'{lang} : retour à 1× = champ retiré')
            ok(not errs, f'{lang} : aucune erreur JS ({errs[:2]})')
            ctx.close()
        b.close()
finally:
    srv.terminate()
print('\n' + ('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'))
