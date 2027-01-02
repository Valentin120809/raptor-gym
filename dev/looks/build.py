# Fabrique img/look/*.webp (fonds des esthétiques).  python3 dev/looks/build.py <dossier three.js de npm> <police .woff2> [noms…]
# three.js n'est pas dans le dépôt : npm i three @fontsource/barlow-condensed dans un dossier à part.
import base64, http.server, io, os, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here)); three, font = sys.argv[1:3]
ALL = {'gymbro': [1], 'beast': [1], 'gymgirl': [0, 1], 'clean': [0, 1], 'goth': [1], 'neon': [1], 'jurassic': [1], 'mono': [0, 1], 'retro': [1], 'cosmos': [1], 'zen': [0, 1], 'glace': [0, 1], 'luxe': [1], 'iris': [0, 1]}
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s, p):
        p = p.split('?')[0]
        return font if p == '/font.woff2' else os.path.join(three, p[7:]) if p.startswith('/three/') else os.path.join(here, p.lstrip('/') or 'index.html')
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', int(os.environ.get("PORT", 8797))), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
out = os.path.join(root, 'img/look'); os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for k in sys.argv[3:] or ALL:
        for d in ALL[k]:
            pg = b.new_page(); pg.set_default_timeout(240000); pg.on('pageerror', lambda e: print('ERREUR', e)); pg.on('console', lambda m: m.type in ('error', 'log') and print(m.text[:300]))
            pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); pg.wait_for_function('window.ready')
            im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate(f"draw('{k}', {d})").split(',')[1]))).convert('RGB')
            f = f"{out}/{k}{'-l' if d == 0 else ''}.webp"; im.save(f, quality=62, method=6); print(k, d, im.size, os.path.getsize(f) // 1024, 'Ko'); pg.close()
    b.close()
