// Lecteur de code-barres : caméra de l'iPhone + décodeur ZXing (WebAssembly, fichiers dans l'appli)
// + valeurs nutritionnelles d'Open Food Facts (base libre et gratuite, sans clé).
// C'est la seule fonction de l'appli qui va sur internet : elle n'envoie que le code-barres.

let zx = null;
// Le décodeur (≈ 1 Mo) n'est chargé qu'au premier scan
function decoder() {
  if (!zx) zx = import('./zxing.js').then(m => {
    const wasm = new URL('./zxing_reader.wasm', import.meta.url).href;
    m.prepareZXingModule({ overrides: { locateFile: (p, pre) => p.endsWith('.wasm') ? wasm : pre + p }, fireImmediately: true });
    return m;
  }).catch(e => { zx = null; throw e; });
  return zx;
}
export const warmUp = () => decoder().catch(() => {});

const FORMATS = ['EAN13', 'EAN8', 'UPCA', 'UPCE', 'QRCode', 'DataMatrix'];
// Renvoie le code produit (8 ou 13 chiffres) lu sur une image (ImageData ou photo), ou null
export async function decode(img) {
  const m = await decoder();
  const r = await m.readBarcodes(img, { formats: FORMATS, tryHarder: true, maxNumberOfSymbols: 4 });
  for (const x of r) { const c = toGtin(x.text); if (c) return c; }
  return null;
}

// Clé de contrôle GS1 (dernier chiffre)
const checkOk = d => {
  const n = d.split('').map(Number), last = n.pop();
  const sum = n.reverse().reduce((a, v, i) => a + v * (i % 2 ? 1 : 3), 0);
  return (10 - sum % 10) % 10 === last;
};
// Texte lu → code produit. Gère les codes-barres classiques (EAN-13, EAN-8, UPC-A)
// et les nouveaux QR codes des emballages (GS1 Digital Link : …/01/03017620422003…)
export function toGtin(text) {
  let s = String(text || '').trim(), d = null;
  if (/^\d{8}$|^\d{12,14}$/.test(s)) d = s;
  else {
    const m = s.match(/\/01\/(\d{8,14})(?:\D|$)/) || s.replace(/^\]..|^\x1d/, '').match(/^01(\d{14})/);
    if (m) d = m[1];
  }
  if (!d) return null;
  if (d.length === 12) d = '0' + d;                 // UPC-A → EAN-13
  while (d.length > 13 && d[0] === '0') d = d.slice(1); // GTIN-14 → EAN-13
  if (d.length === 13 && d.startsWith('00000')) d = d.slice(5); // EAN-8 complété par des zéros
  if (![8, 13].includes(d.length) || !checkOk(d)) return null;
  return d;
}

// ---- Caméra ----
export async function startCamera(video) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('nocam'), { name: 'NoCamera' });
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  video.setAttribute('playsinline', ''); video.muted = true; video.srcObject = stream;
  await video.play();
  return stream;
}
export const stopCamera = stream => { try { stream?.getTracks().forEach(t => t.stop()); } catch (e) { /* rien */ } };

// Image de la zone du cadre (la vidéo est affichée en « cover » : on retrouve la partie visible)
let cv = null;
export function grabFrame(video, fx = 0.86, fy = 0.5) {
  cv ||= document.createElement('canvas');
  const vw = video.videoWidth, vh = video.videoHeight, bw = video.clientWidth, bh = video.clientHeight;
  if (!vw || !vh || !bw || !bh) return null;
  const k = Math.max(bw / vw, bh / vh), sw = bw / k, sh = bh / k;           // partie visible, en pixels vidéo
  const cw = sw * fx, ch = sh * fy, cx = (vw - cw) / 2, cy = (vh - ch) / 2; // cadre au centre
  const sc = Math.min(1, 1100 / cw);
  cv.width = Math.round(cw * sc); cv.height = Math.round(ch * sc);
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(video, cx, cy, cw, ch, 0, 0, cv.width, cv.height);
  return g.getImageData(0, 0, cv.width, cv.height);
}

// ---- Open Food Facts ----
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const r1 = v => v == null ? null : Math.round(v * 10) / 10;
export function fromOff(p, code) {
  const n = p.nutriments || {};
  let kcal = num(n['energy-kcal_100g']);
  if (kcal == null && num(n.energy_100g) != null) kcal = num(n.energy_100g) / 4.184; // énergie en kJ
  const v = { p: num(n.proteins_100g), c: num(n.carbohydrates_100g), f: num(n.fat_100g), fib: num(n.fiber_100g) };
  if (kcal == null && v.p != null && v.c != null && v.f != null) kcal = 4 * v.p + 4 * v.c + 9 * v.f + 2 * (v.fib || 0);
  const name = [p.product_name_fr, p.product_name, p.product_name_en, p.generic_name_fr].map(x => String(x || '').trim()).find(Boolean) || '';
  const brand = String(p.brands || '').split(',')[0].trim();
  const serving = num(p.serving_quantity), pack = num(p.product_quantity);
  return {
    code, name, brand, kcal: r1(kcal), p: r1(v.p), c: r1(v.c), f: r1(v.f), fib: r1(v.fib),
    serving: serving > 0 && serving < 1000 ? r1(serving) : null, pack: pack > 0 && pack <= 5000 ? r1(pack) : null,
    ...(num(n.sodium_100g) != null && { na: Math.round(num(n.sodium_100g) * 1000) }), // mg pour 100 g (v2.6)
    ...(/^[a-e]$/i.test(p.nutriscore_grade || '') && { ns: p.nutriscore_grade.toLowerCase() }),
    src: 'off',
  };
}
export const complete = x => !!x && [x.kcal, x.p, x.c, x.f].every(v => v != null) && !!x.name;

// Renvoie { status: 'ok' | 'missing' | 'offline' | 'error', product }
export async function lookup(code) {
  if (navigator.onLine === false) return { status: 'offline' };
  const fields = 'product_name,product_name_fr,product_name_en,generic_name_fr,brands,nutriments,serving_quantity,product_quantity,nutriscore_grade';
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 12000);
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`, { signal: ctl.signal, credentials: 'omit' });
    let j = null; try { j = await res.json(); } catch (e) { /* pas de JSON */ }
    if (j && j.status === 1 && j.product) return { status: 'ok', product: fromOff(j.product, code) };
    if (res.status === 404 || (j && j.status === 0)) return { status: 'missing' };
    return { status: 'error' };
  } catch (e) {
    return { status: navigator.onLine === false ? 'offline' : 'error' };
  } finally { clearTimeout(tm); }
}
