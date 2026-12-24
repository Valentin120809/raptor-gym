// Fabrique le carnet chiffré de l'appli (1.67) : carnet/carnet.bin (contenu) et carnet/acces.json (accès).
// Le dépôt est public : le texte du carnet et le code d'accès ne doivent JAMAIS y être écrits en clair.
//   CARNET_CODE=XXXX node dev/carnet_build.mjs init  ebook.html   → nouvelle clé (les téléphones déjà ouverts devront retaper un code)
//   CARNET_CODE=XXXX node dev/carnet_build.mjs maj   ebook.html   → nouveau contenu, même clé (rien à retaper)
//   CARNET_CODE=XXXX NOUVEAU_CODE=YYYY node dev/carnet_build.mjs ajout  → un code de plus pour la même clé
// Principe : le contenu est chiffré avec une clé tirée au hasard (AES-256-GCM) ; chaque code emballe cette clé (PBKDF2-SHA256).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const { subtle } = crypto, IT = 600000, [, , mode, file] = process.argv;
const b64 = u => Buffer.from(u).toString('base64'), un = s => new Uint8Array(Buffer.from(s, 'base64'));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
export const norm = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
async function kek(code, s, it) {
  const c = norm(code); if (c.length < 16) throw new Error('Code trop court : 16 caractères au moins (le fichier chiffré est public).');
  return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: s, iterations: it }, await subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const enc = async (k, iv, d) => new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, k, d));
async function wrap(code, cek) { const s = rnd(16), iv = rnd(12); return { s: b64(s), iv: b64(iv), k: b64(await enc(await kek(code, s, IT), iv, cek)) }; }
async function open(code, a) {
  for (const x of a.keys) try { return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: un(x.iv) }, await kek(code, un(x.s), a.it), un(x.k))); } catch (e) { if (/court/.test(e.message)) throw e; }
  throw new Error('Code refusé');
}
const root = new URL('../carnet/', import.meta.url); mkdirSync(root, { recursive: true });
const AC = new URL('acces.json', root), read = () => JSON.parse(readFileSync(AC, 'utf8')), code = process.env.CARNET_CODE || '';
let cek;
if (mode === 'init') { cek = rnd(32); writeFileSync(AC, JSON.stringify({ v: 1, it: IT, keys: [await wrap(code, cek)] })); }
else { const a = read(); cek = await open(code, a); if (mode === 'ajout') { a.keys.push(await wrap(process.env.NOUVEAU_CODE || '', cek)); writeFileSync(AC, JSON.stringify(a)); } }
if (mode !== 'ajout') {
  const html = readFileSync(file, 'utf8').replace(/<meta name="claude:search"[^>]*>\n?/, '');
  const iv = rnd(12), out = await enc(await subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), iv, gzipSync(html, { level: 9 }));
  writeFileSync(new URL('carnet.bin', root), Buffer.concat([iv, out])); console.log('carnet.bin', Math.round(out.length / 1024), 'Ko');
}
