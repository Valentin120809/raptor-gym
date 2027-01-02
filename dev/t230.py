# Test de la 2.3 : python3 dev/t230.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Décors en image, transparence des cartes (3 niveaux, réservée aux esthétiques qui ont un décor), vignettes, hors connexion.
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8930'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
LOOKS = ['classic', 'iris', 'beast', 'gymbro', 'gymgirl', 'clean', 'goth', 'neon', 'jurassic', 'mono', 'retro', 'cosmos', 'zen', 'glace', 'luxe']; SOLID = {'classic', 'mono', 'retro'}; bad = []; errs = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
def state(lang='fr', **s): return {'v': 1, 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'custom': [], 'body': [], 'programs': [], 'settings': dict({'lang': lang, 'mch': False, 'gear': ['gym'], 'gearAsked': True, 'season': 'off'}, **s)}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def page(st, scheme='dark', w=393):
            pg = b.new_context(viewport={'width': w, 'height': 852}, color_scheme=scheme, service_workers='block').new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
            pg.add_init_script(f"if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});"); pg.goto('http://localhost:8930/'); pg.wait_for_timeout(900); return pg
        alpha = "(() => { const c = getComputedStyle(document.querySelector('#main .tile')).backgroundColor, m = c.match(/\\/ ([\\d.]+)/) || c.match(/rgba\\(.*, ([\\d.]+)\\)/); return m ? +m[1] : 1; })()"
        for scheme in ['dark', 'light']:
            pg = page(state(), scheme)
            for k in LOOKS:
                al = []
                for g in [0, 1, 2]:
                    pg.evaluate(f"(() => {{ const s = JSON.parse(localStorage.getItem('raptorgym.v1')); s.settings.look = '{k}'; s.settings.glass = {g}; localStorage.setItem('raptorgym.v1', JSON.stringify(s)); }})()"); pg.reload(); pg.wait_for_selector('#main .tile'); al.append(pg.evaluate(alpha))
                if k in SOLID: ok(al == [1, 1, 1], f'{scheme} {k} : cartes pleines {al}')
                else: ok(al[0] == 1 and 1 > al[1] > al[2] >= .45, f'{scheme} {k} : transparence graduée {al}')
                if k != 'classic':
                    u = pg.evaluate("getComputedStyle(document.getElementById('lookfx'), '::before').backgroundImage"); f = u.split('/')[-1].rstrip('")'); ok(f.startswith(k) and os.path.exists(f'{root}/img/look/{f}'), f'{scheme} {k} : décor {f}')
            pg.context.close()
        for lang in ['fr', 'en', 'it']:
            pg = page(state(lang, look='goth'), w=320); tap = lambda s: (pg.locator(s).first.dispatch_event('click'), pg.wait_for_timeout(350))
            tap('[data-tab="settings"]'); tap('#main [data-a="setOpen"][data-k="look"]')
            ok(pg.locator('.tr-seg .on').get_attribute('data-k') == '1', f'{lang} : « Légère » de base'); tap('.tr-seg [data-k="2"]')
            ok(pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1')).settings.glass") == 2 and pg.evaluate('document.documentElement.dataset.tr') == '2', f'{lang} : « Marquée » enregistrée'); tap('.tr-seg [data-k="0"]')
            ok(pg.evaluate('document.documentElement.dataset.tr') is None, f'{lang} : « Non » rend les cartes pleines'); ok(pg.locator('.lk > img').count() == 14, f'{lang} : 14 vignettes avec leur décor')
            tap('.lk[data-k="retro"]'); ok(pg.locator('.tr-seg.dis').count() == 1, f'{lang} : réglage grisé en Rétro')
            ok(pg.evaluate("document.documentElement.scrollWidth <= innerWidth && !/undefined|glass[0-2S]/.test(document.getElementById('main').innerText)"), f'{lang} : 320 px, textes complets'); pg.context.close()
        sw = open(f'{root}/sw.js').read(); ok(all(f"'img/look/{f}'" in sw for f in os.listdir(f'{root}/img/look')) and all(f"'fonts/{f}'" in sw for f in os.listdir(f'{root}/fonts') if f.endswith('woff2')), 'décors et polices listés dans sw.js')
        ok(not errs, f'aucune erreur {errs[:3]}'); b.close()
finally: srv.kill()
print('TOUT EST OK' if not bad else f'{len(bad)} ÉCHEC(S)'); sys.exit(1 if bad else 0)
