# Planche des animations : python3 dev/shot.py <sortie.png> [filtre] [from] [to]
import sys, subprocess, time, os
from playwright.sync_api import sync_playwright
out = sys.argv[1]; f = sys.argv[2] if len(sys.argv) > 2 else ''; fr = sys.argv[3] if len(sys.argv) > 3 else '0'; to = sys.argv[4] if len(sys.argv) > 4 else '999'
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['python3', '-m', 'http.server', '8771'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1230, 'height': 800})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://localhost:8771/dev/mvsheet.html?big={os.environ.get('BIG','')}&mid={os.environ.get('MID','')}&f={f}&from={fr}&to={to}'); pg.wait_for_function('document.title=="done"')
        pg.screenshot(path=out, full_page=True); print('erreurs:', errs); b.close()
finally: srv.terminate()
