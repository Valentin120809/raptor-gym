import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { webcrypto as crypto, createPublicKey, verify as nodeVerify } from 'node:crypto';
import worker, { runCron, encryptPayload, getVapid } from '../src/index.js';

const b64u = (b) => Buffer.from(b).toString('base64url');
const fromB64u = (s) => new Uint8Array(Buffer.from(s, 'base64url'));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };

// ---- D1 factice au-dessus de node:sqlite
function makeDB() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql) => ({
    args: [],
    bind(...a) { this.args = a; return this; },
    async first() { return db.prepare(sql).get(...this.args) ?? null; },
    async all() { return { results: db.prepare(sql).all(...this.args) }; },
    async run() { db.prepare(sql).run(...this.args); return { success: true }; },
    _run() { db.prepare(sql).run(...this.args); },
  });
  return { prepare: stmt, async batch(list) { db.exec('BEGIN'); try { list.forEach((s) => s._run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return []; }, raw: db };
}

// ---- Faux navigateur (UA) ; les clés VAPID sont créées par le Worker lui-même
const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const uaPub = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey));
const authSecret = crypto.getRandomValues(new Uint8Array(16));
const env = { DB: makeDB() };
const vapidPubRaw = fromB64u((await getVapid(env)).pub);
ok(vapidPubRaw.length === 65 && vapidPubRaw[0] === 4, 'VAPID : paire créée au premier appel (clé publique 65 octets)');
ok((await getVapid(env)).pub === JSON.parse(env.DB.raw.prepare("SELECT v FROM kv WHERE k='vapid'").get().v).pub, 'VAPID : paire stockée dans D1');
env.VAPID_PUBLIC = b64u(vapidPubRaw);

// ---- Déchiffrement côté UA (RFC 8291) pour vérifier le chiffrement
async function hk(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
async function decrypt(body) {
  const salt = body.slice(0, 16);
  const idlen = body[20];
  const asPub = body.slice(21, 21 + idlen);
  const cipher = body.slice(21 + idlen);
  const asKey = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256));
  const te = new TextEncoder();
  const cat = (...a) => Buffer.concat(a.map((x) => Buffer.from(x)));
  const ikm = await hk(authSecret, shared, cat(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const cek = await hk(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hk(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aes, cipher));
  const last = plain.lastIndexOf(2);
  return new TextDecoder().decode(plain.slice(0, last));
}

// ---- Faux service push
const pushes = [];
let pushStatus = 201;
globalThis.fetch = async (url, init) => {
  const h = init.headers;
  const m = /^vapid t=([^,]+), k=(.+)$/.exec(h.Authorization);
  const [hd, pl, sg] = m[1].split('.');
  const pubKey = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64u(vapidPubRaw.slice(1, 33)), y: b64u(vapidPubRaw.slice(33)) }, format: 'jwk' });
  const valid = nodeVerify('sha256', Buffer.from(hd + '.' + pl), { key: pubKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(sg, 'base64url'));
  const claims = JSON.parse(Buffer.from(pl, 'base64url'));
  pushes.push({ url, valid, aud: claims.aud, k: m[2], enc: h['Content-Encoding'], text: await decrypt(new Uint8Array(init.body)) });
  return new Response(null, { status: pushStatus });
};

const ENDPOINT = 'https://web.push.apple.com/AAAA-test-endpoint';
const call = (path, body, method = 'POST') => worker.fetch(new Request('https://w.example' + path, { method, body: body ? JSON.stringify(body) : undefined }), env);

// 1. Abonnement
let r = await call('/subscribe', {
  subscription: { endpoint: ENDPOINT, keys: { p256dh: b64u(uaPub), auth: b64u(authSecret) } },
  tz: 'Europe/Paris',
  reminders: [
    { kind: 'breakfast', time: '08:00', days: '1,2,3,4,5,6,7', title: 'Petit-déj', body: 'Ajoute ton petit-déj', url: '/raptor-gym/?add=breakfast' },
    { kind: 'session', time: '18:30', days: '1,3,5', title: 'Séance', body: 'C\'est l\'heure de la séance', url: '/raptor-gym/' },
    { kind: 'bad', time: '10:00', days: '1', title: 'x', body: 'x', url: '/' },
  ],
});
ok(r.status === 200 && (await r.json()).count === 2, 'subscribe : 2 rappels valides, 1 refusé');
r = await call('/subscribe', { subscription: { endpoint: 'https://evil.example/x', keys: { p256dh: 'a', auth: 'b' } }, tz: 'Europe/Paris', reminders: [] });
ok(r.status === 400, 'subscribe : endpoint hors services push refusé');
r = await call('/subscribe', { subscription: { endpoint: ENDPOINT, keys: { p256dh: b64u(uaPub), auth: b64u(authSecret) } }, tz: 'Nope/Zone', reminders: [] });
ok(r.status === 400, 'subscribe : fuseau invalide refusé');

// 2. Cron : hiver (UTC+1). 07:00 UTC = 08:00 Paris (un lundi : 2026-12-21)
await runCron(env, new Date('2026-12-21T06:50:00Z'));
ok(pushes.length === 0, 'cron : rien avant 08:00');
const log1 = await runCron(env, new Date('2026-12-21T07:00:00Z'));
ok(pushes.length === 1 && log1[0] === 'breakfast:201', 'cron : petit-déj envoyé à 08:00 heure de Paris');
ok(pushes[0].valid, 'VAPID : signature ES256 valide');
ok(pushes[0].aud === 'https://web.push.apple.com' && pushes[0].k === b64u(vapidPubRaw), 'VAPID : aud et clé publique corrects');
ok(JSON.parse(pushes[0].text).title === 'Petit-déj' && JSON.parse(pushes[0].text).url === '/raptor-gym/?add=breakfast', 'chiffrement : message déchiffré identique');
await runCron(env, new Date('2026-12-21T07:15:00Z'));
ok(pushes.length === 1, 'cron : pas de doublon le même jour');

// 3. Séance lundi 18:30 Paris = 17:30 UTC ; mardi (jour 2) pas de séance
await runCron(env, new Date('2026-12-21T17:30:00Z'));
ok(pushes.length === 2 && JSON.parse(pushes[1].text).kind === 'session', 'séance : lundi 18:30');
await runCron(env, new Date('2026-12-22T17:30:00Z'));
ok(pushes.length === 2, 'mardi 18:30 : pas de séance (jours 1,3,5), petit-déj déjà hors fenêtre');
await runCron(env, new Date('2026-12-22T07:30:00Z'));
ok(pushes.length === 3, 'mardi 08:30 : petit-déj parti (tick en retard, dans la fenêtre)');

// 4. « Fait » : le repas déjà saisi n'est pas relancé
r = await call('/done', { endpoint: ENDPOINT, kind: 'breakfast', day: '2026-12-23' });
ok(r.status === 200, 'done : enregistré');
await runCron(env, new Date('2026-12-23T07:00:00Z'));
ok(pushes.length === 3, 'done : petit-déj déjà saisi, pas de notification');

// 5. Heure d'été : 08:00 Paris = 06:00 UTC le 2027-07-05 (lundi)
await runCron(env, new Date('2027-07-05T05:50:00Z'));
ok(pushes.length === 3, 'été : rien à 07:50 Paris');
await runCron(env, new Date('2027-07-05T06:00:00Z'));
ok(pushes.length === 4, 'été : petit-déj à 08:00 Paris = 06:00 UTC');

// 6. Erreur temporaire : pas de last_sent, nouvel essai ensuite
pushStatus = 503;
await runCron(env, new Date('2027-07-06T06:00:00Z'));
ok(pushes.length === 5, 'erreur 503 : tentative faite');
pushStatus = 201;
await runCron(env, new Date('2027-07-06T06:15:00Z'));
ok(pushes.length === 6, 'erreur 503 : nouvel essai réussi au tick suivant');

// 7. Mise à jour des rappels : last_sent conservé, rappel retiré supprimé
r = await call('/subscribe', {
  subscription: { endpoint: ENDPOINT, keys: { p256dh: b64u(uaPub), auth: b64u(authSecret) } },
  tz: 'Europe/Paris',
  reminders: [{ kind: 'breakfast', time: '08:00', days: '1,2,3,4,5,6,7', title: 'Petit-déj', body: 'b', url: '/' }],
});
ok((await r.json()).count === 1, 'resubscribe : un seul rappel');
const n = env.DB.raw.prepare('SELECT COUNT(*) c FROM reminders').get().c;
ok(n === 1, 'resubscribe : rappel de séance supprimé');
await runCron(env, new Date('2027-07-06T06:30:00Z'));
ok(pushes.length === 6, 'resubscribe : pas de renvoi (last_sent conservé)');

// 8. 410 : abonnement purgé
pushStatus = 410;
await runCron(env, new Date('2027-07-07T06:00:00Z'));
ok(env.DB.raw.prepare('SELECT COUNT(*) c FROM subs').get().c === 0, '410 : abonnement supprimé');

// 9. Désabonnement
pushStatus = 201;
await call('/subscribe', { subscription: { endpoint: ENDPOINT, keys: { p256dh: b64u(uaPub), auth: b64u(authSecret) } }, tz: 'Europe/Paris', reminders: [{ kind: 'water', time: '10:00', days: '1', title: 'Eau', body: 'b', url: '/' }] });
await call('/unsubscribe', { endpoint: ENDPOINT });
ok(['subs', 'reminders', 'done'].every((t) => env.DB.raw.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c === 0), 'unsubscribe : tout est supprimé');

// 9b. Sauvegarde : rien avant la date « from », envoi ensuite
const bk = (from) => call('/subscribe', { subscription: { endpoint: ENDPOINT + 'B', keys: { p256dh: b64u(uaPub), auth: b64u(authSecret) } }, tz: 'Europe/Paris', reminders: [{ kind: 'backup', time: '10:00', days: '1,2,3,4,5,6,7', from, title: 'Sauvegarde', body: 'b', url: './?add=backup' }] });
await bk('2027-06-10');
let n0 = pushes.length;
await runCron(env, new Date('2027-06-09T08:00:00Z'));
ok(pushes.length === n0, 'sauvegarde : rien avant la date');
await runCron(env, new Date('2027-06-10T08:00:00Z'));
ok(pushes.length === n0 + 1, 'sauvegarde : envoyée à partir de la date');
await call('/unsubscribe', { endpoint: ENDPOINT + 'B' });
ok(env.DB.raw.prepare("SELECT COUNT(*) c FROM kv WHERE k LIKE 'from:%'").get().c === 0, 'sauvegarde : date effacée au désabonnement');

// 10. Budget CPU : au plus 8 envois par exécution, le reste au tick suivant
for (let i = 0; i < 12; i++) {
  const ep = ENDPOINT + i;
  await call('/subscribe', { subscription: { endpoint: ep, keys: { p256dh: b64u(uaPub), auth: b64u(authSecret) } }, tz: 'Europe/Paris', reminders: [{ kind: 'water', time: '10:00', days: '1,2,3,4,5,6,7', title: 'Eau', body: 'b', url: '/' }] });
}
const before = pushes.length;
await runCron(env, new Date('2027-07-08T08:00:00Z'));
ok(pushes.length - before === 8, 'budget : 8 envois au premier tick');
await runCron(env, new Date('2027-07-08T08:15:00Z'));
ok(pushes.length - before === 12, 'budget : les 4 restants au tick suivant');

// 10b. Notification de test : envoyée, puis limitée à une toutes les 20 s
await call('/subscribe', { subscription: { endpoint: ENDPOINT + 'T', keys: { p256dh: b64u(uaPub), auth: b64u(authSecret) } }, tz: 'Europe/Paris', reminders: [] });
const nT = pushes.length;
r = await call('/test', { endpoint: ENDPOINT + 'T', title: 'Raptor Gym', body: 'Les notifications marchent.' });
ok(r.status === 200 && pushes.length === nT + 1 && JSON.parse(pushes[nT].text).body === 'Les notifications marchent.', 'test : notification de test reçue et déchiffrée');
r = await call('/test', { endpoint: ENDPOINT + 'T', title: 'x', body: 'y' });
ok(r.status === 429 && pushes.length === nT + 1, 'test : 2e test trop proche refusé (429)');
r = await call('/test', { endpoint: 'https://web.push.apple.com/inconnu', title: 'x', body: 'y' });
ok(r.status === 404, 'test : abonnement inconnu refusé (404)');

// 11. CORS et GET /
r = await worker.fetch(new Request('https://w.example/', { method: 'GET' }), env);
ok(r.headers.get('Access-Control-Allow-Origin') === 'https://valentin120809.github.io' && (await r.json()).vapid === b64u(vapidPubRaw), 'GET / : clé publique + CORS limité à GitHub Pages');

// 12. Coût CPU d'un envoi (ordre de grandeur, Node)
const t0 = performance.now();
for (let i = 0; i < 20; i++) await encryptPayload(b64u(uaPub), b64u(authSecret), JSON.stringify({ title: 'Eau', body: 'Pense à boire', url: '/', kind: 'water' }));
console.log('chiffrement : ' + ((performance.now() - t0) / 20).toFixed(2) + ' ms par message (Node)');

console.log(fails ? fails + ' ÉCHEC(S)' : 'TOUS LES TESTS PASSENT');
process.exit(fails ? 1 : 0);
