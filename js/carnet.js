// v1.67 : le carnet de muscu (82 fiches) dans l'appli, réservé à qui a un code.
// Le dépôt est public : le contenu est chiffré (carnet/carnet.bin, AES-256-GCM). Le code ouvre une clé (carnet/acces.json, PBKDF2),
// gardée ensuite sur ce téléphone, par profil, hors de l'état de l'appli : elle n'est donc jamais exportée ni partagée.
// Fabrication et ajout d'un code : dev/carnet_build.mjs.
const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64 = u => btoa(String.fromCharCode(...u));
const norm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
let LS = 'raptorgym.carnet', html = null;
export const useProfile = id => { LS = 'raptorgym.carnet' + (id === 'p0' ? '' : '.' + id); html = null; };
export const forget = id => { try { localStorage.removeItem('raptorgym.carnet' + (id === 'p0' ? '' : '.' + id)); } catch (e) { /* rien */ } };
const key = () => { try { return localStorage.getItem(LS); } catch (e) { return null; } };
export const isOpen = () => !!key();
export const lock = () => { try { localStorage.removeItem(LS); } catch (e) { /* rien */ } html = null; };
async function get(f) { const r = await fetch(f); if (!r.ok) throw new Error('net'); return r; }

// Renvoie 'ok', 'bad' (code refusé) ou 'net' (pas de réseau)
export async function unlock(code) {
  const c = norm(code); if (c.length < 16) return 'bad';
  let a; try { a = await (await get('carnet/acces.json')).json(); } catch (e) { return 'net'; }
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveKey']);
  for (const x of a.keys) {
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un(x.s), iterations: a.it }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    try { localStorage.setItem(LS, b64(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(x.iv) }, k, un(x.k))))); return 'ok'; } catch (e) { /* pas ce code-là */ }
  }
  return 'bad';
}
async function load() {
  if (html) return html;
  const d = new Uint8Array(await (await get('carnet/carnet.bin')).arrayBuffer());
  const k = await crypto.subtle.importKey('raw', un(key()), 'AES-GCM', false, ['decrypt']);
  const z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, k, d.slice(12));
  html = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return html;
}
// Copie hors connexion : le service worker garde le fichier dès qu'il est demandé une fois (non listé dans sw.js : inutile à qui n'a pas de code)
export const warm = () => { if (isOpen()) get('carnet/carnet.bin').catch(() => { /* hors connexion */ }); };

// Muscle de l'appli → fiche de l'atlas du carnet
const ATLAS = { pecs: 'a1', dentele: 'a1', dos: 'a2', traps: 'a3', rhomboides: 'a3', cou: 'a3', delt_ant: 'a4', delt_lat: 'a4', delt_post: 'a4', coiffe: 'a4', biceps: 'a5', avantbras: 'a5', triceps: 'a6', abdos: 'a7', obliques: 'a7', lombaires: 'a8', fessiers: 'a9', moyen_fessier: 'a9', quads: 'a10', flechisseurs: 'a10', ischios: 'a11', adducteurs: 'a11', mollets: 'a12', tibial: 'a12' };
export const ficheOf = m => ATLAS[m] || '';

// Lecteur plein écran
export async function show(fiche, { dark, title, close }) {
  const text = await load(), url = URL.createObjectURL(new Blob([text], { type: 'text/html' }));
  const w = document.createElement('div'); w.className = 'carnet-wrap'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', title);
  const bar = document.createElement('div'), b = document.createElement('button'), h = document.createElement('b'), f = document.createElement('iframe');
  bar.className = 'carnet-bar'; b.className = 'txt bold'; b.type = 'button'; b.textContent = close; h.textContent = title; f.title = title;
  f.src = url + (fiche ? '#fiche-' + fiche : '');
  f.addEventListener('load', () => { try { f.contentDocument.documentElement.dataset.theme = dark ? 'dark' : 'light'; } catch (e) { /* thème du téléphone */ } });
  const end = () => { document.removeEventListener('keydown', esc); w.remove(); URL.revokeObjectURL(url); }, esc = e => { if (e.key === 'Escape') end(); };
  b.addEventListener('click', end); document.addEventListener('keydown', esc);
  bar.append(b, h); w.append(bar, f); document.body.appendChild(w);
}
