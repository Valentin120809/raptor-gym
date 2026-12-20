// Photos de progression : gardées dans IndexedDB (trop lourdes pour localStorage), uniquement sur l'appareil.
// Une photo = { id, ts, pose: 'front' | 'side' | 'back', blob }
const ST = 'photos';
let DB = 'raptorgym-photos', dbp = null;
// v1.52 : une base de photos par profil (le 1er profil garde l'ancienne base)
export function useDb(name) { DB = name; dbp = null; }
export const dropDb = name => new Promise(res => { try { const r = indexedDB.deleteDatabase(name); r.onsuccess = r.onerror = r.onblocked = () => res(); } catch (e) { res(); } });
function db() {
  return dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  });
}
function run(mode, fn) {
  return db().then(d => new Promise((res, rej) => {
    const tx = d.transaction(ST, mode), req = fn(tx.objectStore(ST));
    tx.oncomplete = () => res(req ? req.result : undefined);
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  }));
}
export const all = () => run('readonly', s => s.getAll());
export const put = p => run('readwrite', s => s.put({ id: p.id, ts: p.ts, pose: p.pose, blob: p.blob }));
export const del = id => run('readwrite', s => s.delete(id));
export const clear = () => run('readwrite', s => s.clear());

// Réduit la photo (1440 px sur le grand côté, JPEG) pour qu'elle prenne peu de place
export async function shrink(file, max = 1440, q = 0.82) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    if (!blob) throw new Error('image');
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

// Conversion pour l'export / l'import JSON
export const toDataURL = blob => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result); r.onerror = () => rej(r.error);
  r.readAsDataURL(blob);
});
export function fromDataURL(d) {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(String(d || ''));
  if (!m) return null;
  const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return new Blob([out], { type: m[1] || 'image/jpeg' });
}
