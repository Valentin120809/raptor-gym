// v2.0 : le carnet de muscu (83 fiches), en libre accès (carnet/carnet.gz, listé dans sw.js : lisible hors connexion).
// Mettre à jour le contenu : node dev/carnet_build.mjs ebook.html, puis changer CACHE.
let html = null;
async function load() {
  if (html) return html;
  const r = await fetch('carnet/carnet.gz'); if (!r.ok) throw new Error('net');
  const d = new Uint8Array(await r.arrayBuffer());
  // selon le serveur, le fichier arrive compressé (octets 1f 8b) ou déjà décompressé
  html = d[0] === 0x1f && d[1] === 0x8b ? await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(d);
  return html;
}
// Fiches cochées « lues » (bouton en bas de chaque fiche), gardées par profil. 'fiche-5' → '5'
let LU = 'carnet-lu';
export const useProfile = id => { LU = 'carnet-lu' + (id === 'p0' ? '' : '.' + id); };
export const forget = id => { try { if (id !== 'p0') localStorage.removeItem('carnet-lu.' + id); } catch (e) { /* rien */ } };
export function readFiches() {
  try { return new Set((JSON.parse(localStorage.getItem(LU)) || []).map(x => String(x).replace('fiche-', ''))); } catch (e) { return new Set(); }
}
export function setRead(ids) { try { localStorage.setItem(LU, JSON.stringify(ids.map(i => 'fiche-' + i))); } catch (e) { /* rien */ } }

// Muscle de l'appli → fiche de l'atlas du carnet
const ATLAS = { pecs: 'a1', dentele: 'a1', dos: 'a2', traps: 'a3', rhomboides: 'a3', cou: 'a3', delt_ant: 'a4', delt_lat: 'a4', delt_post: 'a4', coiffe: 'a4', biceps: 'a5', avantbras: 'a5', triceps: 'a6', abdos: 'a7', obliques: 'a7', lombaires: 'a8', fessiers: 'a9', moyen_fessier: 'a9', quads: 'a10', flechisseurs: 'a10', ischios: 'a11', adducteurs: 'a11', mollets: 'a12', tibial: 'a12' };
export const ficheOf = m => ATLAS[m] || '';

// Parcours « Tes lectures » : au tout bas de chaque fiche proposée, un bouton coche la fiche et passe à la suivante pas encore lue
// (il remplace le bouton « J’ai lu » et les liens voisins du carnet)
function addPath(win, path, labels, done) {
  const doc = win.document, btns = new Map();
  const nextOf = id => { const read = readFiches(), i = path.indexOf(id); return [...path.slice(i + 1), ...path.slice(0, i)].find(x => !read.has(x) && btns.has(x)); };
  const paint = () => btns.forEach((b, id) => { b.textContent = nextOf(id) ? labels.next : labels.last; });
  path.forEach((id, i) => {
    const art = doc.getElementById('fiche-' + id), lu = art?.querySelector('button.lu'); if (!lu) return;
    const box = doc.createElement('div'), p = doc.createElement('p'), b = doc.createElement('button');
    box.className = 'rg-path'; box.style.cssText = 'margin-top:28px;text-align:center';
    p.style.cssText = 'margin:0 0 10px;font-size:14px;opacity:.65'; p.textContent = labels.step(i + 1, path.length);
    b.type = 'button'; b.style.cssText = 'width:100%;min-height:54px;border:0;border-radius:27px;background:var(--k);color:#fff;font:700 17px Arial,sans-serif;cursor:pointer';
    b.onclick = () => {
      if (lu.getAttribute('aria-pressed') !== 'true') lu.click();
      const n = nextOf(id); paint();
      if (n) win.location.hash = '#fiche-' + n; else done();
    };
    box.append(p, b); lu.after(box); lu.style.display = 'none';
    const nav = art.querySelector('nav.pn'); if (nav) nav.style.display = 'none';
    btns.set(id, b);
  });
  paint(); win.addEventListener('hashchange', paint);
}

// Lecteur plein écran. path : liste des fiches proposées (parcours), onDone : la dernière vient d'être lue
export async function show(fiche, { dark, title, close, onClose, path, labels, onDone }) {
  let text = await load();
  if (LU !== 'carnet-lu') text = text.replaceAll("'carnet-lu'", `'${LU}'`);
  const url = URL.createObjectURL(new Blob([text], { type: 'text/html' }));
  const w = document.createElement('div'); w.className = 'carnet-wrap'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', title);
  const bar = document.createElement('div'), b = document.createElement('button'), h = document.createElement('b'), f = document.createElement('iframe');
  bar.className = 'carnet-bar'; b.className = 'txt bold'; b.type = 'button'; b.textContent = close; h.textContent = title; f.title = title;
  const end = () => { document.removeEventListener('keydown', esc); w.remove(); URL.revokeObjectURL(url); onClose?.(); }, esc = e => { if (e.key === 'Escape') end(); };
  f.src = url + (fiche ? '#fiche-' + fiche : '');
  f.addEventListener('load', () => {
    try {
      f.contentDocument.documentElement.dataset.theme = dark ? 'dark' : 'light';
      if (path) addPath(f.contentWindow, path, labels, () => { end(); onDone?.(); });
    } catch (e) { /* thème du téléphone */ }
  });
  b.addEventListener('click', end); document.addEventListener('keydown', esc);
  bar.append(b, h); w.append(bar, f); document.body.appendChild(w);
}
