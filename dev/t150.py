# Test de la 1.50 : python3 dev/t150.py  (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)
# Bonhomme animé : fiches réelles en thème sombre + startMove sur un exercice de chaque mouvement.
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8790'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
st = {'v': 1, 'welcome': 'done', 'welcomeSeen': True, 'reading': {'shown': True, 'full': True, 'ok': True}, 'setupHide': True, 'workouts': [], 'settings': {'lang': 'fr', 'theme': 'dark', 'mv3d': False}}
bad = []
def ok(c, m):
    print(('OK  ' if c else 'ÉCHEC ') + m)
    if not c: bad.append(m)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
        ctx.route('**/raw.githubusercontent.com/**', lambda r: r.abort())
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"localStorage.setItem('raptorgym.v1', {json.dumps(json.dumps(st))});")
        pg.goto('http://localhost:8790/'); pg.wait_for_timeout(1000)
        names = ['Développé Arnold', 'Développé militaire', 'Squat bulgare', 'Tractions lestées', 'Face pull', 'Pec deck', 'Mollets debout', 'Kickback triceps', 'Presse à cuisses', 'Tirage vertical', 'Écarté à la poulie', 'Rowing menton']
        pg.locator('[data-a="openLib"]').first.click(); pg.wait_for_timeout(500)
        for i, n in enumerate(names):
            pg.locator('input[type="search"], .search input').first.fill(n); pg.wait_for_timeout(350)
            pg.locator('#exlist [data-a="exDetail"], #exlist [data-a="exPick"], #exlist .row').first.click(); pg.wait_for_timeout(500)
            svg = pg.locator('svg.mv-fig').last; svg.scroll_into_view_if_needed(); a = svg.inner_html(); pg.wait_for_timeout(900)
            ok(a != svg.inner_html(), f"{n} ({svg.get_attribute('data-k')}) : animé")
            pg.locator('.mv-card').last.screenshot(path=f'/tmp/t150_{i}.png')
            pg.locator('.sheet-wrap.open').last.locator('.sheet-head [data-a="closeSheet"]').click(); pg.wait_for_timeout(450)
        r = pg.evaluate('''async () => { const { EXERCISES } = await import('/js/data.js'), MV = await import('/js/move.js'); const seen = new Set(), res = [];
          const box = document.createElement('div'); document.body.append(box);
          for (const e of EXERCISES) { const k = MV.moveOf(e).k; if (seen.has(k + e.equipment)) continue; seen.add(k + e.equipment);
            const d = document.createElement('div'); d.innerHTML = MV.moveHtml(e); box.append(d); MV.startMove(d, [1, 0, 1, 0]); res.push([e.id, d, d.innerHTML]); }
          await new Promise(r => setTimeout(r, 900)); const still = res.filter(([, d, h]) => d.innerHTML === h).map(x => x[0]); const nan = res.filter(([, d]) => /NaN|undefined/.test(d.innerHTML)).map(x => x[0]); box.remove();
          const custom = ['pecs','dos','delt_lat','biceps','quads','cou','tibial','dentele'].map(m => MV.moveHtml({ id: 'perso 1', equipment: 'bodyweight', primaryMuscles: [m] })).filter(h => !h || /NaN|undefined/.test(h)).length;
          return { n: res.length, still, nan, custom }; }''')
        ok(not r['still'] and not r['nan'] and not r['custom'], f"{r['n']} mouvements × matériel animés, exercices perso compris {r}")
        ok(not errs, f'0 erreur JS {errs[:3]}'); b.close()
finally: srv.terminate()
sys.exit(1 if bad else 0)
