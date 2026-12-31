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
// Fiches cochées « J'ai lu cette fiche » dans le carnet (même origine que l'appli) : 'fiche-5' → '5'
export function readFiches() {
  try { return new Set((JSON.parse(localStorage.getItem('carnet-lu')) || []).map(x => String(x).replace('fiche-', ''))); } catch (e) { return new Set(); }
}

// Muscle de l'appli → fiche de l'atlas du carnet
const ATLAS = { pecs: 'a1', dentele: 'a1', dos: 'a2', traps: 'a3', rhomboides: 'a3', cou: 'a3', delt_ant: 'a4', delt_lat: 'a4', delt_post: 'a4', coiffe: 'a4', biceps: 'a5', avantbras: 'a5', triceps: 'a6', abdos: 'a7', obliques: 'a7', lombaires: 'a8', fessiers: 'a9', moyen_fessier: 'a9', quads: 'a10', flechisseurs: 'a10', ischios: 'a11', adducteurs: 'a11', mollets: 'a12', tibial: 'a12' };
export const ficheOf = m => ATLAS[m] || '';

// Lecteur plein écran
export async function show(fiche, { dark, title, close, onClose }) {
  const text = await load(), url = URL.createObjectURL(new Blob([text], { type: 'text/html' }));
  const w = document.createElement('div'); w.className = 'carnet-wrap'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', title);
  const bar = document.createElement('div'), b = document.createElement('button'), h = document.createElement('b'), f = document.createElement('iframe');
  bar.className = 'carnet-bar'; b.className = 'txt bold'; b.type = 'button'; b.textContent = close; h.textContent = title; f.title = title;
  f.src = url + (fiche ? '#fiche-' + fiche : '');
  f.addEventListener('load', () => { try { f.contentDocument.documentElement.dataset.theme = dark ? 'dark' : 'light'; } catch (e) { /* thème du téléphone */ } });
  const end = () => { document.removeEventListener('keydown', esc); w.remove(); URL.revokeObjectURL(url); onClose?.(); }, esc = e => { if (e.key === 'Escape') end(); };
  b.addEventListener('click', end); document.addEventListener('keydown', esc);
  bar.append(b, h); w.append(bar, f); document.body.appendChild(w);
}
