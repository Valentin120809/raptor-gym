// Fabrique le carnet de l'appli (v2.0, libre accès) : node dev/carnet_build.mjs ebook.html → carnet/carnet.gz
// Ensuite : changer CACHE dans sw.js, et reporter les titres changés dans js/reading.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const html = readFileSync(process.argv[2], 'utf8').replace(/<meta name="claude:search"[^>]*>\n?/, '');
const out = gzipSync(html, { level: 9 });
writeFileSync(new URL('../carnet/carnet.gz', import.meta.url), out); console.log('carnet.gz', Math.round(out.length / 1024), 'Ko');
