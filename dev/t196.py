# 1.96 : importer ma journée (presse-papiers) et objectifs ajustés à l'activité
import os, subprocess, sys, time, json, datetime
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8896'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
bad = 0
def ok(c, m):
    global bad
    bad += not c; print('ok ' if c else 'KO ', m)
prof = dict(sex='m', birth='2009-06-15', height=178, weight=72, activity=1.55, goal='keep', prot='auto', fat='auto', goalPct=0)
state = dict(v=1, welcomeSeen=True, setupHide=True, settings=dict(lang='fr', sex='m'), nutri=dict(profile=prof, targets=dict(kcal=2700, p=130, c=370, f=75), log={}), workouts=[])
today = datetime.date.today().isoformat()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errs = []
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, service_workers='block', permissions=['clipboard-read', 'clipboard-write'])
        pg = ctx.new_page(); pg.set_default_timeout(8000)
        pg.clock.set_fixed_time(datetime.datetime.now().replace(hour=14, minute=0))
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("if (!localStorage.getItem('raptorgym.v1')) localStorage.setItem('raptorgym.v1', %s);" % json.dumps(json.dumps(state)))
        pg.goto('http://localhost:8896/'); pg.wait_for_timeout(900)
        st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('raptorgym.v1'))")
        def tap(s): pg.locator(s).first.click(); pg.wait_for_timeout(500)
        clip = lambda x: pg.evaluate("t => navigator.clipboard.writeText(t)", x)
        # lecture du texte
        r = pg.evaluate("async () => { const E = await import('./js/engine.js'); return [E.parseHealth('date=2026-12-28\\npas=1200\\n3 400\\nkcal=120,5\\n0,284\\n300 kcal'), E.parseHealth('pas=8 432\\nkcal='), E.parseHealth('bonjour 12'), E.parseHealth('date=28/12/2026\\nkcal=418,4 kJ'), E.parseHealth('steps=8,432', 'en')]; }")
        ok(r[0] == {'date': '2026-12-28', 'steps': 4600, 'kcal': 421}, f'liste additionnée {r[0]}')
        ok(r[1] == {'date': None, 'steps': 8432} and r[2] is None, f'sans kcal / texte sans rapport {r[1]} {r[2]}')
        ok(r[3] == {'date': '2026-12-28', 'kcal': 100} and r[4] == {'date': None, 'steps': 8432}, f'kJ, date française, milliers anglais {r[3]} {r[4]}')
        tap('[data-tab="nutrition"]')
        base = pg.inner_text('.kcal-big')
        tap('[data-a="healthImport"]'); ok(pg.locator('[data-a="healthRead"]').count() == 1, '1re fois : la fiche explique')
        clip('bonjour'); tap('[data-a="healthRead"]'); ok('health' not in st(), 'presse-papiers sans rapport refusé')
        clip(f'date={today}\npas=15000\nkcal=1200'); tap('[data-a="healthRead"]')
        h = st()['health'][today]; ok((h['steps'], h['kcal']) == (15000, 1200), f'importé {h}')
        txt = pg.locator('.sheet-body').last.inner_text(); ok('+370 kcal' in txt or '+360 kcal' in txt, 'ajustement affiché ' + txt[:200].replace('\n', ' | '))
        pg.screenshot(path='/tmp/t196-sheet.png'); tap('.sheet-head [data-a="closeSheet"]')
        ok(pg.inner_text('.kcal-big') != base and '1 200 kcal actives' in pg.inner_text('#main').replace('\u202f', ' ').replace('\xa0', ' '), f'objectif monté {base} -> {pg.inner_text(".kcal-big")}')
        pg.screenshot(path='/tmp/t196-nut.png')
        # journée pas finie et peu active : rien n'est enlevé
        tap('[data-a="healthOpen"]'); clip(f'date={today}\nkcal=50'); tap('[data-a="healthRead"]'); tap('.sheet-head [data-a="closeSheet"]')
        ok(pg.inner_text('.kcal-big') == base, 'à 14 h : jamais de baisse')
        # le soir : baisse limitée à 300
        pg.clock.set_fixed_time(datetime.datetime.now().replace(hour=21, minute=0))
        tap('[data-a="healthOpen"]'); tap('[data-a="healthRead"]')
        ok('−300 kcal' in pg.locator('.sheet-body').last.inner_text(), 'le soir : −300 maximum')
        pg.locator('input[data-c="actAdj"]').click(); pg.wait_for_timeout(400); tap('.sheet-head [data-a="closeSheet"]')
        ok(pg.inner_text('.kcal-big') == base and 'Ajustement coupé' in pg.inner_text('#main'), 'interrupteur')
        tap('[data-a="healthOpen"]'); tap('[data-a="healthDel"]'); ok(not st()['health'], 'journée supprimée')
        # saisie à la main après la 1re fois sans presse-papiers utile
        clip('rien'); tap('[data-a="healthImport"]'); pg.fill('.hl-paste', 'pas=9000'); pg.locator('.hl-paste').blur(); pg.wait_for_timeout(500)
        ok(st()['health'][today]['steps'] == 9000, 'saisie à la main')
        # moyenne après 7 journées complètes
        r = pg.evaluate("async () => { const E = await import('./js/engine.js'); const all = {}; for (let i = 1; i <= 8; i++) all['2026-12-0' + i] = { kcal: i === 8 ? 900 : 500, at: new Date(2026, 11, 20).getTime() }; return E.activityAdjust(all, '2026-12-08', { activity: 1.55, bmr: 1750, weight: 72 }); }")
        ok((r['avg'], r['ref'], r['delta']) == (True, 500, 290), f'moyenne {r}')
        ok(not errs, f'aucune erreur JavaScript {errs[:2]}')
finally: srv.kill()
sys.exit(1 if bad else 0)
