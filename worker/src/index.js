// Raptor Gym : serveur de notifications (Cloudflare Worker + D1 + cron).
// Reçoit les abonnements Web Push de l'appli et envoie les rappels à l'heure.
// Données stockées : abonnement push (adresse + clés publiques), fuseau, rappels (type, heure, jours, texte).
// Clés VAPID : générées par le Worker au premier lancement et gardées dans la table kv de D1 (jamais dans le dépôt).
// Seul réglage à faire : lier la base D1 sous le nom DB et ajouter un cron toutes les 15 minutes.

const ALLOWED_ORIGIN = 'https://valentin120809.github.io';
const VAPID_SUBJECT = 'https://valentin120809.github.io/raptor-gym/';
const MAX_SUBS = 2000;
const MAX_REMINDERS = 24;
const MAX_PUSH_PER_RUN = 8; // budget CPU (10 ms en gratuit) : le reste part au tick suivant
const WINDOW_MIN = 60; // un rappel manqué part encore dans l'heure qui suit
const ENDPOINT_RE = /^https:\/\/(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const KINDS = new Set(['session', 'breakfast', 'lunch', 'snack', 'dinner', 'water', 'backup', 'weigh']);
const DONE_KINDS = new Set(['breakfast', 'lunch', 'snack', 'dinner', 'weigh']);

const enc = new TextEncoder();
const b64uToBytes = (s) => {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const bytesToB64u = (b) => {
  let s = '';
  for (const x of new Uint8Array(b)) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const concat = (...arrs) => {
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
};

async function hkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, len * 8);
  return new Uint8Array(bits);
}

// Chiffrement du message (RFC 8291, aes128gcm).
export async function encryptPayload(p256dhB64, authB64, text) {
  const uaPublic = b64uToBytes(p256dhB64);
  const authSecret = b64uToBytes(authB64);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const plain = concat(enc.encode(text), new Uint8Array([2]));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, plain));
  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = 65;
  return concat(header, asPublic, cipher);
}

// Jeton VAPID (JWT ES256), un par service push et par exécution.
export async function vapidJwt(audience, subject, privateJwk) {
  const key = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = bytesToB64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = bytesToB64u(enc.encode(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body));
  return head + '.' + body + '.' + bytesToB64u(sig);
}

// Paire de clés VAPID : lue dans D1, créée au premier appel si absente.
let vapidCache = null;
export async function getVapid(env) {
  if (vapidCache) return vapidCache;
  let row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'vapid'").first();
  if (!row) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const pub = bytesToB64u(await crypto.subtle.exportKey('raw', kp.publicKey));
    const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
    await env.DB.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('vapid', ?)").bind(JSON.stringify({ pub, jwk })).run();
    row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'vapid'").first();
  }
  vapidCache = JSON.parse(row.v);
  return vapidCache;
}

// Heure locale (date AAAA-MM-JJ, minutes depuis minuit, jour 1=lundi … 7=dimanche) dans un fuseau.
export function localParts(tz, date = new Date()) {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', weekday: 'short',
  });
  const p = {};
  for (const x of f.formatToParts(date)) p[x.type] = x.value;
  const dow = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[p.weekday];
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute), dow };
}

export function isDue(rem, tz, now = new Date()) {
  const l = localParts(tz, now);
  const [h, m] = rem.hhmm.split(':').map(Number);
  const at = h * 60 + m;
  if (l.min < at || l.min >= at + WINDOW_MIN) return null;
  if (!rem.days.split(',').map(Number).includes(l.dow)) return null;
  if (rem.last_sent === l.day) return null;
  return l.day;
}

async function sha256Hex(s) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
  return [...d].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

const validTz = (tz) => {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return typeof tz === 'string' && tz.length < 64; } catch { return false; }
};
const clean = (s, max) => String(s ?? '').slice(0, max);

function cors(extra = {}) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    ...extra,
  };
}
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: cors({ 'Content-Type': 'application/json' }) });

async function readJson(request) {
  const text = await request.text();
  if (text.length > 16000) throw new Error('trop gros');
  return JSON.parse(text);
}

async function handleSubscribe(env, body) {
  const sub = body.subscription;
  if (!sub || typeof sub.endpoint !== 'string' || !ENDPOINT_RE.test(sub.endpoint)) return json({ error: 'endpoint' }, 400);
  const k = sub.keys || {};
  if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || k.p256dh.length > 120 || k.auth.length > 40) return json({ error: 'keys' }, 400);
  if (!validTz(body.tz)) return json({ error: 'tz' }, 400);
  const rems = Array.isArray(body.reminders) ? body.reminders.slice(0, MAX_REMINDERS) : [];
  const id = await sha256Hex(sub.endpoint);
  const existing = await env.DB.prepare('SELECT id FROM subs WHERE id = ?').bind(id).first();
  if (!existing) {
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM subs').first();
    if (n.n >= MAX_SUBS) return json({ error: 'full' }, 503);
  }
  const stmts = [
    env.DB.prepare('INSERT INTO subs (id, endpoint, p256dh, auth, tz, created) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET endpoint=excluded.endpoint, p256dh=excluded.p256dh, auth=excluded.auth, tz=excluded.tz')
      .bind(id, sub.endpoint, k.p256dh, k.auth, body.tz, Math.floor(Date.now() / 1000)),
  ];
  const keep = [];
  for (const r of rems) {
    if (!KINDS.has(r.kind) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) continue;
    const days = [...new Set(String(r.days || '1,2,3,4,5,6,7').split(',').map(Number).filter((d) => d >= 1 && d <= 7))].sort().join(',');
    if (!days) continue;
    keep.push(r.kind + '|' + r.time);
    // Sauvegarde : rien avant la date « from » (14 jours après le dernier export), rangée dans kv.
    if (r.kind === 'backup') {
      stmts.push(env.DB.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
        .bind('from:' + id, /^\d{4}-\d{2}-\d{2}$/.test(r.from || '') ? r.from : ''));
    }
    stmts.push(env.DB.prepare(
      'INSERT INTO reminders (sub_id, kind, hhmm, days, title, body, url) VALUES (?,?,?,?,?,?,?) ON CONFLICT(sub_id, kind, hhmm) DO UPDATE SET days=excluded.days, title=excluded.title, body=excluded.body, url=excluded.url'
    ).bind(id, r.kind, r.time, days, clean(r.title, 80), clean(r.body, 160), clean(r.url, 120)));
  }
  // Supprime les rappels qui ne sont plus dans la liste envoyée.
  const old = await env.DB.prepare('SELECT kind, hhmm FROM reminders WHERE sub_id = ?').bind(id).all();
  for (const o of old.results) {
    if (!keep.includes(o.kind + '|' + o.hhmm)) stmts.push(env.DB.prepare('DELETE FROM reminders WHERE sub_id = ? AND kind = ? AND hhmm = ?').bind(id, o.kind, o.hhmm));
  }
  await env.DB.batch(stmts);
  return json({ ok: true, count: keep.length });
}

async function handleUnsubscribe(env, body) {
  if (typeof body.endpoint !== 'string') return json({ error: 'endpoint' }, 400);
  const id = await sha256Hex(body.endpoint);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM reminders WHERE sub_id = ?').bind(id),
    env.DB.prepare('DELETE FROM done WHERE sub_id = ?').bind(id),
    env.DB.prepare('DELETE FROM subs WHERE id = ?').bind(id),
    env.DB.prepare('DELETE FROM kv WHERE k = ?').bind('from:' + id),
  ]);
  return json({ ok: true });
}

async function handleDone(env, body) {
  if (typeof body.endpoint !== 'string' || !DONE_KINDS.has(body.kind) || !/^\d{4}-\d{2}-\d{2}$/.test(body.day || '')) return json({ error: 'args' }, 400);
  const id = await sha256Hex(body.endpoint);
  await env.DB.prepare('INSERT OR IGNORE INTO done (sub_id, day, kind) SELECT id, ?, ? FROM subs WHERE id = ?').bind(body.day, body.kind, id).run();
  return json({ ok: true });
}

// Notification de test (bouton de l'appli) : une toutes les 20 s au plus par abonnement.
async function handleTest(env, body) {
  if (typeof body.endpoint !== 'string') return json({ error: 'endpoint' }, 400);
  const id = await sha256Hex(body.endpoint);
  const sub = await env.DB.prepare('SELECT endpoint, p256dh, auth FROM subs WHERE id = ?').bind(id).first();
  if (!sub) return json({ error: 'unknown' }, 404);
  const last = await env.DB.prepare('SELECT v FROM kv WHERE k = ?').bind('test:' + id).first();
  if (last && Date.now() - Number(last.v) < 20000) return json({ error: 'wait' }, 429);
  await env.DB.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind('test:' + id, String(Date.now())).run();
  const res = await sendPush(env, sub, { title: clean(body.title, 80) || 'Raptor Gym', body: clean(body.body, 160), url: './', kind: 'test' }, {});
  return json({ ok: res.status >= 200 && res.status < 300, status: res.status });
}

async function sendPush(env, sub, payload, jwtCache) {
  const aud = new URL(sub.endpoint).origin;
  const vapid = await getVapid(env);
  if (!jwtCache[aud]) jwtCache[aud] = await vapidJwt(aud, VAPID_SUBJECT, vapid.jwk);
  const body = await encryptPayload(sub.p256dh, sub.auth, JSON.stringify(payload));
  return fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${jwtCache[aud]}, k=${vapid.pub}`,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '3600',
      Urgency: 'normal',
    },
    body,
  });
}

export async function runCron(env, now = new Date()) {
  const rows = (await env.DB.prepare(
    'SELECT r.sub_id, r.kind, r.hhmm, r.days, r.title, r.body, r.url, r.last_sent, s.endpoint, s.p256dh, s.auth, s.tz FROM reminders r JOIN subs s ON s.id = r.sub_id'
  ).all()).results;
  const jwtCache = {};
  let sent = 0;
  const log = [];
  for (const r of rows) {
    if (sent >= MAX_PUSH_PER_RUN) break;
    let day;
    try { day = isDue(r, r.tz, now); } catch { continue; }
    if (!day) continue;
    if (r.kind === 'backup') {
      const f = await env.DB.prepare('SELECT v FROM kv WHERE k = ?').bind('from:' + r.sub_id).first();
      if (f && day < f.v) continue;
    }
    if (DONE_KINDS.has(r.kind)) {
      const d = await env.DB.prepare('SELECT 1 AS x FROM done WHERE sub_id = ? AND day = ? AND kind = ?').bind(r.sub_id, day, r.kind).first();
      if (d) {
        await env.DB.prepare('UPDATE reminders SET last_sent = ? WHERE sub_id = ? AND kind = ? AND hhmm = ?').bind(day, r.sub_id, r.kind, r.hhmm).run();
        continue;
      }
    }
    sent++;
    let status = 0;
    try {
      const res = await sendPush(env, r, { title: r.title, body: r.body, url: r.url, kind: r.kind }, jwtCache);
      status = res.status;
    } catch { status = -1; }
    log.push(r.kind + ':' + status);
    if (status === 404 || status === 410) {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM reminders WHERE sub_id = ?').bind(r.sub_id),
        env.DB.prepare('DELETE FROM done WHERE sub_id = ?').bind(r.sub_id),
        env.DB.prepare('DELETE FROM subs WHERE id = ?').bind(r.sub_id),
        env.DB.prepare('DELETE FROM kv WHERE k = ?').bind('from:' + r.sub_id),
      ]);
    } else if (status >= 200 && status < 300) {
      await env.DB.prepare('UPDATE reminders SET last_sent = ? WHERE sub_id = ? AND kind = ? AND hhmm = ?').bind(day, r.sub_id, r.kind, r.hhmm).run();
    }
    // autres erreurs (429, 5xx, réseau) : last_sent reste vide, nouvel essai au tick suivant dans la fenêtre
  }
  // Ménage : indicateurs « fait » de plus de 3 jours.
  const old = new Date(now.getTime() - 3 * 86400000).toISOString().slice(0, 10);
  await env.DB.prepare('DELETE FROM done WHERE day < ?').bind(old).run();
  return log;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
    const url = new URL(request.url);
    try {
      if (request.method === 'GET' && url.pathname === '/') return json({ ok: true, vapid: (await getVapid(env)).pub });
      if (request.method !== 'POST') return json({ error: 'method' }, 405);
      const body = await readJson(request);
      if (url.pathname === '/subscribe') return await handleSubscribe(env, body);
      if (url.pathname === '/unsubscribe') return await handleUnsubscribe(env, body);
      if (url.pathname === '/done') return await handleDone(env, body);
      if (url.pathname === '/test') return await handleTest(env, body);
      return json({ error: 'not found' }, 404);
    } catch (e) {
      return json({ error: 'bad request' }, 400);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runCron(env));
  },
};
