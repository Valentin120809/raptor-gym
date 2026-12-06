import { EXERCISES, MUSCLES, EQUIPMENT, FOODS, MUSCLE_INFO, FOOD_CATS, FOCUS } from './data.js';
import { SLOTS, SPLITS, slotLists, defRange, slotRest, autoRest, quizPlan, weeklySlotSets } from './splits.js';
import { T } from './i18n.js';
import * as E from './engine.js';
import { BODY } from './anatomy.js';
import * as PH from './photos.js';
import { CHAINS } from './fastfood.js';
import * as SC from './scan.js';

// ================= État =================
const KEY = 'raptorgym.v1';
const ACCENTS = [['#0A84FF', 'accGlacier', 'glacier'], ['#5E5CE6', 'accIndigo', 'indigo'], ['#AF52DE', 'accViolet', 'violet'], ['#FF2D55', 'accPink', 'rose'],
  ['#FF3B30', 'accRed', 'rouge'], ['#32ADE6', 'accCyan', 'cyan'], ['#00C7BE', 'accMint', 'menthe'], ['#30D158', 'accGreen', 'vert'],
  ['#00A86B', 'accEmerald', 'emeraude'], ['#A2845E', 'accBrown', 'brun'], ['#8E8E93', 'accGraphite', 'graphite']];
// Couleurs en plus pour l'icône seulement (noir et blanc)
const ICONS = [...ACCENTS, ['#000000', 'iconBlack', 'noir'], ['#FFFFFF', 'iconWhite', 'blanc']];
const RESTS = [30, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const defaults = () => ({
  v: 1,
  settings: { theme: 'auto', accent: '#0A84FF', iconColor: 'match', lang: 'fr', rest: 'auto', restFixed: 90, sound: true, timerVib: true, vibrate: true, awake: true, warmup: true },
  programs: [], workouts: [], active: null, custom: [], body: [],
  nutri: { profile: null, targets: null, log: {} }, timer: null,
  goals: {}, lastBackup: 0, backupSnooze: 0, recapSeen: 0,
});
let S = load();
let inChange = false; // vrai pendant un évènement « change » (voir refreshSheet)
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.v === 1) { const b = defaults(); return { ...b, ...d, settings: { ...b.settings, ...d.settings }, nutri: { ...b.nutri, ...d.nutri } }; }
  } catch (e) { /* données illisibles : on repart de zéro */ }
  return { ...defaults(), welcome: 'todo' }; // tout premier lancement : page de bienvenue
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast(t('saveError')); } }

// ================= Outils =================
const LANGS = { fr: 0, en: 1, it: 2 };
function t(k, ...a) {
  const e = T[k];
  let s = e ? (e[LANGS[S.settings.lang]] || e[0]) : k;
  a.forEach((v, i) => { s = s.split('{' + i + '}').join(v); });
  return s;
}
// Pluriel : utilise la clé « xxx1 » quand le nombre vaut 1
const tn = (k, n, ...a) => t(n === 1 && T[k + '1'] ? k + '1' : k, n, ...a);
const L = o => o ? (o[S.settings.lang] || o.fr || o.en || '') : '';
const loc = () => ({ fr: 'fr-FR', en: 'en-GB', it: 'it-IT' })[S.settings.lang];
const nf = (n, d = 1) => (+n || 0).toLocaleString(loc(), { maximumFractionDigits: d });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const dur = ms => { const m = Math.round(ms / 60000), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const dStr = (ts, o = { day: 'numeric', month: 'short' }) => new Date(ts).toLocaleDateString(loc(), o);
const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const keyToTs = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const pn = v => { v = String(v ?? '').replace(',', '.').trim(); if (v === '') return ''; const n = parseFloat(v); return isNaN(n) ? '' : Math.round(n * 100) / 100; };
const norm = E.normTxt;
const $ = id => document.getElementById(id);

const allEx = () => [...EXERCISES, ...S.custom];
const exById = id => allEx().find(e => e.id === id) || { id, name: { fr: id }, primaryMuscles: [], secondaryMuscles: [], equipment: 'machine', category: 'isolation', bodyRegion: 'upper', tempo: [2, 0, 1, 0], instructions: {}, commonMistakes: {} };
const exName = id => L(exById(id).name);
const defInc = id => exById(id).bodyRegion === 'lower' ? 5 : 2.5;

// ================= Icônes (traits simples) =================
const sv = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ic = {
  workout: sv('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
  programs: sv('<rect x="4" y="3.5" width="16" height="17" rx="3.5"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>'),
  exercises: sv('<path d="M5 6.5a3 3 0 0 1 3-3h10v13H8a3 3 0 0 0-3 3z"/><path d="M5 19.5a3 3 0 0 0 3 1h10v-4"/>'),
  progress: sv('<path d="M4 20h16M7 16v-3M12 16V8M17 16v-6"/>'),
  nutrition: sv('<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16.5 21V3c-2.2 1.2-3.5 4-3.5 7.5 0 1.7 1.3 3 3 3h.5"/>'),
  gear: sv('<circle cx="12" cy="12" r="7.6" stroke-width="3.2" stroke-dasharray="2.98 2.99"/><circle cx="12" cy="12" r="5.7"/><circle cx="12" cy="12" r="2.2"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  chev: sv('<path d="M9 5l7 7-7 7"/>'),
  left: sv('<path d="M15 5l-7 7 7 7"/>'),
  up: sv('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  down: sv('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  x: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
  more: sv('<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>'),
  timer: sv('<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 2M10 3h4"/>'),
  play: sv('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  pause: sv('<path d="M9 6v12M15 6v12"/>'),
  search: sv('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>'),
  trash: sv('<path d="M4.5 7h15M10 4h4M6.5 7l1 13h9l1-13"/>'),
  video: sv('<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3"/>'),
  copy: sv('<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  sound: sv('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  soundOff: sv('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  vib: sv('<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 8.5v7M19.5 8.5v7M2 10.5v3M22 10.5v3"/>'),
  vibOff: sv('<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4 4l16 16"/>'),
  flame: sv('<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.5-5.3 3.6-8.3.4 1.6 1.4 2.7 2.6 3.3.2-2.6 1.3-5 3.3-6.8-.3 2.4.8 4.2 2.1 6 1.1 1.5 1.4 2.8 1.4 4.3C18.5 18.1 15.9 21 12 21z"/>'),
  spark: sv('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
  edit: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  trophy: sv('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>'),
  link: sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  note: sv('<path d="M5 4.5h14v10l-5 5H5z"/><path d="M14 19.5v-5h5M8.5 9h7M8.5 12h4"/>'),
  share: sv('<path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M8.5 10.5H7a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1.5"/>'),
  photo: sv('<rect x="3" y="6.5" width="18" height="13" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 6.5l1.5-2.5h4l1.5 2.5"/>'),
  save: sv('<path d="M12 4v10M8 10l4 4 4-4"/><path d="M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>'),
  recap: sv('<rect x="4" y="4.5" width="16" height="16" rx="3.5"/><path d="M4 9.5h16M8.5 3v3M15.5 3v3M8.5 14l2.5 2.5 4.5-4.5"/>'),
  target: sv('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  burger: sv('<path d="M4 11.5a8 6.5 0 0 1 16 0z"/><path d="M3.5 14.5h17"/><path d="M5 17.5h14l-1 2.5H6z"/>'),
  chicken: sv('<ellipse cx="15" cy="9" rx="6.2" ry="4.4" transform="rotate(-45 15 9)"/><path d="M10.9 13.1L7.4 16.6"/><circle cx="5.6" cy="16.4" r="1.4"/><circle cx="7.6" cy="18.4" r="1.4"/>'),
  tacos: sv('<path d="M3 17.5a9 9 0 0 1 18 0z"/><path d="M7 13.5c1-1 2-1 3 0s2 1 3 0 2-1 3 0"/>'),
  barcode: sv('<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M8 8.5v7M11 8.5v7M13.5 8.5v7M16 8.5v7"/>'),
  compare: sv('<rect x="3.5" y="5" width="7" height="14" rx="2"/><rect x="13.5" y="5" width="7" height="14" rx="2"/>'),
};

// ================= Thème, son, haptique =================
const mq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const th = S.settings.theme;
  const dark = th === 'dark' || (th === 'auto' && mq.matches);
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.style.setProperty('--accent', S.settings.accent);
  root.lang = S.settings.lang;
  document.querySelector('meta[name=theme-color]').content = dark ? '#000000' : '#f2f2f7';
  const href = iconHref();
  document.querySelector('link[rel=apple-touch-icon]').href = href;
  document.querySelector('link[rel=icon]').href = href;
  // Manifeste de la même couleur (iOS peut prendre l'icône du manifeste)
  const pre = ICONS.find(a => a[0] === iconColor()), man = document.querySelector('link[rel=manifest]');
  if (pre && man) man.href = `icons/manifest-${pre[2]}.webmanifest`;
}
// Icône assortie à la couleur d'accent : fichier prêt pour les couleurs proposées, dessinée à la volée sinon
const iconCache = {};
const iconColor = () => (S.settings.iconColor && S.settings.iconColor !== 'match') ? S.settings.iconColor : S.settings.accent;
function iconHref() {
  const c = iconColor(), pre = ICONS.find(a => a[0] === c);
  if (pre) return `icons/icon-${pre[2]}-180.png`;
  return iconCache[c] ||= drawIcon(c);
}
function drawIcon(hex) {
  // Dessin en 1024 px puis réduction en 180 px (bords plus nets)
  const B = document.createElement('canvas'); B.width = B.height = 1024; drawRaptorIcon(B.getContext('2d'), 1024, hex);
  const cv = document.createElement('canvas'); cv.width = cv.height = 180; const x = cv.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(B, 0, 0, 180, 180);
  return cv.toDataURL('image/png');
}
// Logo : trois coups de griffe en verre (Liquid Glass) teinté de la couleur choisie
function drawRaptorIcon(x, N, hex, sc = 1, style = 'glass') {
  const k = N / 1024, rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (t, a, al = 1) => `rgba(${rgb.map(v => Math.round(v + (t - v) * a)).join(',')},${al})`;
  const g = x.createLinearGradient(0, 0, N, N); g.addColorStop(0, mix(255, .22)); g.addColorStop(1, mix(0, .22));
  x.fillStyle = g; x.fillRect(0, 0, N, N);

  x.save(); x.translate(N / 2, N / 2); x.scale(sc, sc); x.translate(-N / 2, -N / 2);
  const hs = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (t, s, f) => { const q = t * f + s * 17, i = Math.floor(q), r = q - i, e = r * r * (3 - 2 * r); return hs(i) * (1 - e) + hs(i + 1) * e - .5; };
  const saw = (t, s, f) => { const q = t * f + s * 3.1 + 1.5 * vn(t, s + 2, 9), i = Math.floor(q), r = q - i, a = .45 + .75 * hs(i * 3.7 + s); return a * ((r < .75 ? r / .75 : (1 - r) / .25) - .5); };
  const claws = [
    { p0: [395, 205], c: [365, 520], p1: [238, 878], W: 56, s: 1.3 },
    { p0: [585, 140], c: [555, 472], p1: [428, 848], W: 56, s: 4.7 },
    { p0: [770, 215], c: [740, 537], p1: [613, 903], W: 56, s: 8.1 },
  ];
  const pt = (p0, c, p1, t) => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]; };
  const shapes = claws.map(({ p0, c, p1, W, s }) => {
    const L = [], R = [], M = 140;
    for (let i = 0; i <= M; i++) {
      const t = i / M, u = 1 - t, [px, py] = pt(p0, c, p1, t);
      const dx = 2 * u * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), dy = 2 * u * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]), l = Math.hypot(dx, dy);
      const w = W * Math.pow(4 * t * u, .85);
      // Bord gauche très déchiré (dents), bord droit plus net
      const wl = w * (1 + .5 * saw(t, s, 15) + .35 * vn(t, s, 40)), wr = w * (1 + .3 * saw(t, s + 6, 11) + .2 * vn(t, s + 9, 30));
      L.push([(px - dy / l * wl) * k, (py + dx / l * wl) * k]);
      R.push([(px + dy / l * wr) * k, (py - dx / l * wr) * k]);
    }
    const P = new Path2D();
    [...L, ...R.reverse()].forEach(([a, b], i) => i ? P.lineTo(a, b) : P.moveTo(a, b));
    P.closePath();
    return P;
  });

  if (style === 'glass') {
    // Couleur très claire (ex. blanc) : verre fumé foncé pour garder le contraste
    const lum = (.2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]) / 255, light = lum > .72, deep = lum < .08;
    // Liquid Glass : griffes en verre teinté de la couleur, reflets sur les bords, ombre douce
    // Halo coloré derrière le verre
    const hg = x.createRadialGradient(N * .5, N * .5, 0, N * .5, N * .5, N * .5);
    hg.addColorStop(0, light ? 'rgba(255,255,255,.6)' : mix(255, .35, .55)); hg.addColorStop(1, mix(255, .35, 0));
    x.fillStyle = hg; x.fillRect(-N, -N, 3 * N, 3 * N);
    // Ombre douce sous le verre
    x.save(); x.shadowColor = light ? 'rgba(0,0,0,.4)' : mix(0, .7, .7); x.shadowBlur = 30 * k * sc; x.shadowOffsetY = 22 * k * sc; x.shadowOffsetX = 10 * k * sc;
    x.fillStyle = mix(0, .55, .7); shapes.forEach(P => x.fill(P)); x.restore();
    const outside = P => { const o = new Path2D(); o.rect(-N, -N, 3 * N, 3 * N); o.addPath(P); return o; };
    shapes.forEach((P, j) => {
      const { p0, c, p1 } = claws[j], a0 = pt(p0, c, p1, 0), a1 = pt(p0, c, p1, 1);
      x.save(); x.clip(P);
      // Corps du verre : fond éclairci et teinté, plus clair en haut
      x.fillStyle = light ? mix(0, .78, .92) : mix(255, deep ? .8 : .62, .8); x.fillRect(-N, -N, 3 * N, 3 * N);
      const bg = x.createLinearGradient(a0[0] * k, a0[1] * k, a1[0] * k, a1[1] * k);
      bg.addColorStop(0, `rgba(255,255,255,${light ? .4 : .85})`); bg.addColorStop(.5, `rgba(255,255,255,${light ? .12 : .45})`); bg.addColorStop(1, `rgba(255,255,255,${light ? .03 : .2})`);
      x.fillStyle = bg; x.fillRect(-N, -N, 3 * N, 3 * N);
      // Ombre intérieure (épaisseur du verre, côté bas-droit)
      x.save(); x.shadowColor = mix(0, .5, .6); x.shadowBlur = 14 * k * sc; x.shadowOffsetX = -7 * k * sc; x.shadowOffsetY = -9 * k * sc;
      x.fillStyle = '#000'; x.fill(outside(P), 'evenodd'); x.restore();
      // Lumière intérieure sur le bord haut-gauche
      x.save(); x.shadowColor = 'rgba(255,255,255,.95)'; x.shadowBlur = 8 * k * sc; x.shadowOffsetX = 5 * k * sc; x.shadowOffsetY = 4 * k * sc;
      x.fillStyle = '#000'; x.fill(outside(P), 'evenodd'); x.restore();
      // Liseré brillant (fort en haut à gauche, rappel en bas à droite)
      const rg = x.createLinearGradient(0, 0, N, N);
      rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.45, 'rgba(255,255,255,.25)'); rg.addColorStop(.75, 'rgba(255,255,255,.15)'); rg.addColorStop(1, 'rgba(255,255,255,.7)');
      x.strokeStyle = rg; x.lineWidth = 7 * k; x.lineJoin = 'round'; x.stroke(P);
      // Reflet spéculaire
      x.beginPath();
      for (let i = 0; i <= 30; i++) { const [px, py] = pt(p0, c, p1, .12 + .3 * i / 30); i ? x.lineTo((px + 10) * k, py * k) : x.moveTo((px + 10) * k, py * k); }
      x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 7 * k; x.lineCap = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 12 * k * sc; x.stroke();
      x.restore();
      // Fin contour extérieur
      x.save(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2 * k; x.stroke(P); x.restore();
    });
  } else {
  // 1. Ombre portée (en bas à droite)
    x.save(); x.shadowColor = 'rgba(0,0,0,.42)'; x.shadowBlur = 16 * k; x.shadowOffsetX = 22 * k; x.shadowOffsetY = 14 * k;
    x.fillStyle = mix(0, .6); shapes.forEach(P => x.fill(P)); x.restore();

    shapes.forEach((P, j) => {
      const { p0, c, p1 } = claws[j];
      x.save(); x.clip(P);
      // 2. Bord sombre (côté gauche)
      x.fillStyle = '#101014'; x.fillRect(0, 0, N, N);
      // 3. Chair blanche, décalée vers la droite pour laisser le bord sombre
      x.save(); x.translate(11 * k, 3 * k);
      const a = pt(p0, c, p1, 0), b = pt(p0, c, p1, 1);
      const ig = x.createLinearGradient(a[0] * k, a[1] * k, b[0] * k, b[1] * k);
      ig.addColorStop(0, '#ffffff'); ig.addColorStop(.6, '#eef0f4'); ig.addColorStop(1, '#d3d7df');
      x.fillStyle = ig; x.fill(P); x.restore();
      // 4. Stries sombres dans la longueur (relief de la griffure)
      x.lineCap = 'round';
      [[-6, .1, .78, .35], [5, .3, .9, .22]].forEach(([o, t0, t1, al]) => {
        x.beginPath();
        for (let i = 0; i <= 30; i++) { const [px, py] = pt(p0, c, p1, t0 + (t1 - t0) * i / 30); i ? x.lineTo((px + o) * k, py * k) : x.moveTo((px + o) * k, py * k); }
        x.strokeStyle = mix(0, .7, al); x.lineWidth = 3 * k; x.stroke();
      });
      // 5. Reflet brillant
      x.beginPath();
      for (let i = 0; i <= 30; i++) { const [px, py] = pt(p0, c, p1, .14 + .32 * i / 30); i ? x.lineTo((px + 12) * k, py * k) : x.moveTo((px + 12) * k, py * k); }
      x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 6 * k; x.shadowColor = '#fff'; x.shadowBlur = 10 * k; x.stroke();
      x.restore();
    });
  }
  x.restore();
}
mq.addEventListener ? mq.addEventListener('change', applyTheme) : mq.addListener(applyTheme);

let actx;
function unlockAudio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  if (actx.state === 'suspended') actx.resume();
}
document.addEventListener('touchend', unlockAudio, { passive: true });
document.addEventListener('click', unlockAudio);
function beep() {
  if (!S.settings.sound || !actx) return;
  const t0 = actx.currentTime;
  [0, 0.25, 0.5].forEach(d => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, t0 + d);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.18);
    o.connect(g).connect(actx.destination);
    o.start(t0 + d); o.stop(t0 + d + 0.2);
  });
}
// Safari iOS n'a pas navigator.vibrate : un interrupteur caché déclenche le retour haptique natif
const hapticLabel = (() => {
  const l = document.createElement('label'); l.style.display = 'none'; l.setAttribute('aria-hidden', 'true');
  const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', '');
  l.appendChild(i); document.body.appendChild(l); return l;
})();
function haptic() { if (S.settings.vibrate === false) return; try { if (navigator.vibrate) navigator.vibrate(12); else hapticLabel.click(); } catch (e) { /* rien */ } }

function timerBuzz() {
  if (S.settings.timerVib === false) return;
  try {
    if (navigator.vibrate) navigator.vibrate([250, 120, 250]);
    else [0, 180, 360].forEach(d => setTimeout(() => hapticLabel.click(), d));
  } catch (e) { /* rien */ }
}
let toastT;
function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200);
}

// Alerte façon iOS
function ask(title, msg, buttons) {
  return new Promise(res => {
    const w = document.createElement('div');
    w.className = 'alert-wrap';
    w.innerHTML = `<div class="alert"><div class="alert-txt"><b>${esc(title)}</b>${msg ? `<p>${esc(msg)}</p>` : ''}</div><div class="alert-btns${buttons.length > 2 ? ' col' : ''}">${buttons.map((b, i) => `<button data-k="${i}" class="${b.style || ''}">${esc(b.label)}</button>`).join('')}</div></div>`;
    w.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; w.remove(); res(buttons[+b.dataset.k].value); });
    document.body.appendChild(w);
  });
}
// Alerte avec un champ de saisie (renvoie le texte, ou null si annulé)
function askText(title, { value = '', placeholder = '', numeric = false, msg = '' } = {}) {
  return new Promise(res => {
    const w = document.createElement('div');
    w.className = 'alert-wrap';
    w.innerHTML = `<div class="alert"><div class="alert-txt"><b>${esc(title)}</b>${msg ? `<p>${esc(msg)}</p>` : ''}<input class="alert-in${numeric ? ' mono' : ''}" ${numeric ? 'inputmode="decimal"' : 'enterkeyhint="done"'} value="${esc(value)}" placeholder="${esc(placeholder)}"></div><div class="alert-btns"><button data-k="0" class="cancel">${t('cancel')}</button><button data-k="1">${t('ok')}</button></div></div>`;
    const inp = w.querySelector('input');
    const end = ok => { w.remove(); res(ok ? inp.value.trim() : null); };
    w.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) end(b.dataset.k === '1'); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') end(true); });
    document.body.appendChild(w);
    setTimeout(() => inp.focus(), 30);
  });
}
// Menu d'actions en bas d'écran
function menu(title, items) {
  return new Promise(res => {
    const w = document.createElement('div');
    w.className = 'menu-wrap';
    w.innerHTML = `<div class="menu-box">${title ? `<div class="menu-title">${esc(title)}</div>` : ''}${items.map((it, i) => `<button data-k="${i}" class="${it.destructive ? 'destructive' : ''}">${esc(it.label)}</button>`).join('')}</div><div class="menu-box"><button data-k="-1" class="cancel">${t('cancel')}</button></div>`;
    w.addEventListener('click', e => {
      const b = e.target.closest('[data-k]');
      if (!b && e.target !== w) return;
      w.remove(); res(b && +b.dataset.k >= 0 ? items[+b.dataset.k].value : null);
    });
    document.body.appendChild(w);
  });
}

// ================= Feuilles (sheets) =================
const sheets = [];
function openSheet(render, opts = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-bg" data-a="closeSheet"></div><div class="sheet${opts.cls ? ' ' + opts.cls : ''}" role="dialog" aria-modal="true"></div>`;
  document.body.appendChild(wrap);
  const sh = { wrap, render, ...opts };
  sheets.push(sh);
  wrap.querySelector('.sheet').innerHTML = render();
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  if (sh.after) setTimeout(() => sh.after(wrap), 60);
  dragToClose(wrap);
  document.body.classList.add('noscroll');
  return sh;
}
function dragToClose(wrap) {
  const sheet = wrap.querySelector('.sheet');
  let y0 = null, dy = 0, t0 = 0;
  sheet.addEventListener('touchstart', e => {
    const head = e.target.closest('.sheet-head'), body = sheet.querySelector('.sheet-body');
    if (!head && !(body && body.scrollTop <= 0 && body.contains(e.target))) return;
    if (e.target.closest('input, select, textarea, .anat-zoom, .cp-drag')) return;
    y0 = e.touches[0].clientY; dy = 0; t0 = performance.now();
  }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = e.touches[0].clientY - y0;
    if (dy <= 0) { sheet.style.transform = ''; return; }
    if (e.cancelable) e.preventDefault();
    sheet.style.transition = 'none'; sheet.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  sheet.addEventListener('touchend', () => {
    if (y0 == null) return;
    const v = dy / Math.max(1, performance.now() - t0);
    sheet.style.transition = ''; sheet.style.transform = '';
    y0 = null;
    if (dy > 120 || (dy > 40 && v > 0.6)) closeSheet();
  });
}
// Clé qui retrouve un champ après un nouveau rendu (id ou attributs data-*)
const focusKey = n => {
  if (!n || !/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName)) return null;
  if (n.id) return '#' + CSS.escape(n.id);
  const a = [...n.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join('');
  return a ? n.tagName.toLowerCase() + a : null;
};
const refreshLater = new Set();
function refreshSheet(i = sheets.length - 1) {
  const sh = sheets[i]; if (!sh) return;
  // Appelé pendant un « change » (on quitte une case pour en toucher une autre) :
  // on attend que la nouvelle case ait le focus, pour pouvoir le lui rendre.
  if (inChange) {
    if (!refreshLater.has(sh)) { refreshLater.add(sh); setTimeout(() => { refreshLater.delete(sh); const k = sheets.indexOf(sh); if (k >= 0) refreshSheet(k); }); }
    return;
  }
  const el = sh.wrap.querySelector('.sheet');
  const st = el.querySelector('.sheet-body')?.scrollTop || 0;
  const ae = document.activeElement, key = el.contains(ae) ? focusKey(ae) : null;
  let s0 = null, s1 = null; try { s0 = ae.selectionStart; s1 = ae.selectionEnd; } catch {}
  el.innerHTML = sh.render();
  const nb = el.querySelector('.sheet-body'); if (nb) nb.scrollTop = st;
  if (key) { const n = el.querySelector(key); if (n) { n.focus({ preventScroll: true }); try { if (s0 != null) n.setSelectionRange(s0, s1); } catch {} } }
  if (sh.after) requestAnimationFrame(() => sh.after(sh.wrap));
}
function closeSheet() {
  const sh = sheets.pop(); if (!sh) return;
  sh.wrap.classList.remove('open');
  setTimeout(() => sh.wrap.remove(), 350);
  if (!sheets.length) document.body.classList.remove('noscroll');
  if (sh.onClose) sh.onClose();
  if (sheets.at(-1)?.hub) refreshSheet();
}
const sheetHead = (title, left = '', right = '') => `<div class="sheet-head"><div>${left}</div><h3>${esc(title)}</h3><div>${right}</div></div>`;
const doneBtn = () => `<button class="txt bold" data-a="closeSheet">${t('done')}</button>`;
const cancelBtn = () => `<button class="txt" data-a="closeSheet">${t('cancel')}</button>`;

// ================= Briques d'interface =================
function row({ title, sub = '', right = '', a = '', data = {}, chev = false, cls = '' }) {
  const attrs = a ? ` data-a="${a}"` + Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('') : '';
  const tag = a ? 'button' : 'div';
  return `<${tag} class="row ${cls}"${attrs}><div class="row-main"><div class="row-title">${title}</div>${sub ? `<div class="row-sub">${sub}</div>` : ''}</div>${right !== '' ? `<div class="row-right">${right}</div>` : ''}${chev ? `<span class="chev">${ic.chev}</span>` : ''}</${tag}>`;
}
const titleBar = (title, extra = '') => `<header class="lt"><h1>${esc(title)}</h1><div class="lt-btns">${extra}<button class="icon-btn glass" data-a="settings" aria-label="${t('settings')}">${ic.gear}</button></div></header>`;
const sec = s => `<h2 class="sec">${esc(s)}</h2>`;
const restOptions = v => RESTS.map(r => `<option value="${r}"${+v === r ? ' selected' : ''}>${mmss(r)}</option>`).join('');
// v1.16 : repos « auto » = adapté à l'exercice ; un nombre = choix manuel ; null = suit le réglage
const autoRestOf = o => autoRest(o.exId ? exById(o.exId) : null, o.min, o.slot);
const restOf = o => o.rest ?? (S.settings.rest === 'auto' ? autoRestOf(o) : S.settings.rest);
const restAutoLabel = o => S.settings.rest === 'auto' ? t('restAuto', mmss(autoRestOf(o))) : mmss(S.settings.rest) + ' · ' + t('default');
const restSelect = o => `<option value=""${o.rest == null ? ' selected' : ''}>${restAutoLabel(o)}</option>` + restOptions(o.rest);
function rpeOptions(v) {
  let h = `<option value=""${v === '' || v == null ? ' selected' : ''}>–</option>`;
  for (let x = 1; x <= 10; x += 0.5) h += `<option value="${x}"${+v === x && v !== '' ? ' selected' : ''}>${nf(x)}</option>`;
  return h;
}
const musclesTxt = e => e.primaryMuscles.map(m => L(MUSCLES[m])).join(', ');
// Accent (portion du muscle la plus travaillée) : « Pectoraux (haut) » dans les listes
const focusOf = e => (e && e.focus && FOCUS[e.focus]) || null;
const exSub = e => { const f = focusOf(e); return e.primaryMuscles.map(m => L(MUSCLES[m]) + (f && f.m === m ? ` (${L(f.short)})` : '')).join(', '); };

function lineChart(pts, fmt = v => nf(v)) {
  if (pts.length < 2) return `<div class="chart-empty">${t('needTwo')}</div>`;
  const W = 320, H = 150, pl = 34, pr = 8, pt = 10, pb = 22;
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x1 === x0) x1 = x0 + 1;
  const padY = (y1 - y0) * 0.15 || Math.max(1, y1 * 0.05); y0 -= padY; y1 += padY;
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr), Y = y => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
  const area = d + ` L${X(pts.at(-1).x).toFixed(1)} ${H - pb} L${X(pts[0].x).toFixed(1)} ${H - pb} Z`;
  const gid = 'g' + uid();
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.28"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>
  <line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" class="axis"/>
  <text x="${pl - 6}" y="${Y(y1 - padY) + 4}" text-anchor="end">${fmt(y1 - padY)}</text><text x="${pl - 6}" y="${Y(y0 + padY) + 4}" text-anchor="end">${fmt(y0 + padY)}</text>
  <path d="${area}" fill="url(#${gid})" stroke="none"/><path d="${d}" style="stroke:var(--accent)" stroke-width="2.2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
  ${pts.map(p => `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3" style="fill:var(--accent)"/>`).join('')}
  <text x="${pl}" y="${H - 6}">${dStr(x0)}</text><text x="${W - pr}" y="${H - 6}" text-anchor="end">${dStr(Math.max(...xs))}</text></svg>`;
}
function barChart(vals, labels) {
  const W = 320, H = 150, pb = 22, pt = 14, n = vals.length, max = Math.max(1, ...vals);
  const bw = (W - 10) / n;
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}">${vals.map((v, i) => {
    const h = (H - pb - pt) * v / max, x = 5 + i * bw + bw * 0.18, y = H - pb - h;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${Math.max(h, 1.5).toFixed(1)}" rx="4" style="fill:var(--accent);opacity:${i === n - 1 ? 1 : 0.45}"/><text x="${(5 + i * bw + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${labels[i]}</text>`;
  }).join('')}<text x="${W - 4}" y="10" text-anchor="end">${nf(max, 0)} kg</text></svg>`;
}

// ================= Navigation =================
let tab = 'workout';
const TABS = [['workout', 'tabWorkout'], ['exercises', 'tabExercises'], ['progress', 'tabProgress'], ['nutrition', 'tabNutrition']];
let tabLang = '';
function renderTabbar() {
  const bar = $('tabbar');
  if (tabLang !== S.settings.lang || !bar.querySelector('.tab-lens')) {
    tabLang = S.settings.lang;
    bar.innerHTML = `<span class="tab-lens" aria-hidden="true"></span>` + TABS.map(([k, l]) => `<button data-a="goTab" data-tab="${k}">${ic[k]}<span>${t(l)}</span></button>`).join('');
    bar.querySelector('.tab-lens').style.transition = 'none';
  }
  bar.querySelectorAll('button').forEach(b => { const on = b.dataset.tab === tab; if (on && !b.classList.contains('on')) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
  placeLens();
}
// Place la bulle sous l'onglet actif (ou sous le doigt pendant un glissement)
function placeLens(x) {
  const bar = $('tabbar'), lens = bar.querySelector('.tab-lens'), on = bar.querySelector(`button[data-tab="${tab}"]`);
  if (!lens || !on) return;
  const w = on.offsetWidth, min = on.parentElement.firstElementChild.nextElementSibling.offsetLeft, max = bar.lastElementChild.offsetLeft;
  const left = x == null ? on.offsetLeft : Math.max(min, Math.min(max, x - w / 2));
  lens.style.width = w + 'px';
  lens.style.transform = `translateX(${left}px)`;
  if (lens.style.transition === 'none') requestAnimationFrame(() => { lens.style.transition = ''; });
}
addEventListener('resize', () => placeLens());
(() => {
  const bar = $('tabbar');
  let drag = null;
  const tabAt = x => [...bar.querySelectorAll('button')].find(b => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right; });
  bar.addEventListener('pointerdown', e => { drag = { x0: e.clientX, moved: false }; bar.classList.add('press'); });
  bar.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x0) < 8) return;
    drag.moved = true; bar.classList.add('drag');
    placeLens(e.clientX - bar.getBoundingClientRect().left);
    const b = tabAt(e.clientX); bar.querySelectorAll('button').forEach(x => x.classList.toggle('hover', x === b));
  });
  const end = e => {
    if (!drag) return;
    const moved = drag.moved; drag = null;
    bar.classList.remove('press', 'drag'); bar.querySelectorAll('.hover').forEach(x => x.classList.remove('hover'));
    if (!moved) return;
    // Pas de « clic » en plus à la fin d'un glissement
    bar.addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });
    setTimeout(() => bar.dispatchEvent(new Event('click')), 400);
    const b = e && tabAt(e.clientX);
    if (b && b.dataset.tab !== tab) A.goTab({ tab: b.dataset.tab }); else placeLens();
  };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', () => end(null));
  bar.addEventListener('pointerleave', e => { if (drag && !drag.moved) { drag = null; bar.classList.remove('press'); } });
})();
const VIEWS = { workout: vWorkout, exercises: vExercises, progress: vProgress, nutrition: vNutrition };
function render(anim) {
  const m = $('main');
  m.innerHTML = VIEWS[tab]();
  if (anim) { m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); }
  updateWakeLock();
  renderTabbar();
  $('timer').innerHTML = '';
  renderTimer();
}
function renderAll() { applyTheme(); render(); sheets.forEach((_, i) => refreshSheet(i)); }

const A = {}, C = {}, I = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = A[el.dataset.a]; if (f) f(el.dataset, el, e);
});
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && C[el.dataset.c]) { inChange = true; try { C[el.dataset.c](el.dataset, el); } finally { inChange = false; } } });
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && I[el.dataset.in]) I[el.dataset.in](el.dataset, el); });

A.goTab = d => { if (tab === d.tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; } tab = d.tab; window.scrollTo(0, 0); render(true); haptic(); };
A.closeSheet = () => closeSheet();

// ================= Onglet Séance =================
function vWorkout() {
  if (S.active) return vActive();
  let h = titleBar(t('tabWorkout'));
  h += `<div class="pad"><button class="btn-primary" data-a="startEmpty">${ic.play}<span>${t('startEmpty')}</span></button></div>`;
  h += homeCards();
  h += sec(t('fromProgram'));
  // Programmes (v1.15 : l'ancien onglet Programmes est rangé ici)
  S.programs.forEach((p, k) => {
    h += `<div class="prog-head${k ? '' : ' first'}"><span>${esc(p.name)}</span><button class="txt" data-a="editProgram" data-id="${p.id}">${ic.edit}${t('edit')}</button></div>`;
    h += `<div class="group">${p.days.length ? p.days.map(d => { const n = d.items.filter(x => !x.exId).length; return row({ title: esc(d.name), sub: tn('nEx', d.items.length) + (n ? ` · <span class="acc">${tn('nToPick', n)}</span>` : ''), a: 'startDay', data: { p: p.id, d: d.id }, chev: true }); }).join('') : `<div class="empty">${t('noDays')}</div>`}</div>`;
  });
  h += `<div class="group${S.programs.length ? ' gap' : ''}">${S.programs.length ? '' : `<div class="empty">${t('noProgramHint')}</div>`}${row({ title: `<span class="row-ic">${ic.plus}</span><span class="acc">${t('createProgram')}</span>`, a: 'progCreate', chev: true })}</div>`;
  h += sec(t('tools')) + `<div class="group">${row({ title: t('plateCalc'), sub: t('plateCalcSub'), a: 'openPlates', chev: true })}${row({ title: t('rmCalc'), sub: t('rmCalcSub'), a: 'openRm', chev: true })}</div>`;
  const recent = [...S.workouts].sort((a, b) => b.start - a.start).slice(0, 3);
  if (recent.length) {
    h += sec(t('recentWorkouts'));
    h += `<div class="group">${recent.map(w => row({ title: esc(w.name), sub: dStr(w.start, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + dur(w.end - w.start), right: nf(E.volume(w), 0) + ' kg', a: 'openWorkout', data: { id: w.id }, chev: true })).join('')}</div>`;
  }
  return h;
}

// Petites cartes discrètes en haut de l'onglet Séance : bilan de la semaine passée, rappel de sauvegarde
const lastWeekStart = () => E.shiftWeek(E.weekStart(Date.now()), -1);
function homeCards() {
  let h = '';
  if (S.welcome === 'later') {
    const left = [!S.programs.length && t('stepProgram'), !S.nutri.targets && t('stepMacros')].filter(Boolean);
    if (left.length) h += homeCard(ic.spark, t('setupTitle'), left.join(' · '), t('continue'), 'welcomeOpen', 'welcomeSkip');
  }
  const lw = lastWeekStart();
  if ((S.recapSeen || 0) < lw) {
    const r = E.weekRecap(S.workouts, exById, lw);
    if (r.count) h += homeCard(ic.recap, t('recapReady'), tn('nWorkouts', r.count) + (r.prs.length ? ' · ' + tn('nRecords', r.prs.length) : ''), t('see'), 'openRecap', 'skipRecap', { w: lw });
  }
  const first = S.workouts.reduce((m, w) => Math.min(m, w.start), Infinity);
  if (E.backupDue({ last: S.lastBackup, snooze: S.backupSnooze, count: S.workouts.length, first: isFinite(first) ? first : 0 })) {
    h += homeCard(ic.save, t('backupDue'), S.lastBackup ? t('lastBackupAgo', daysAgo(S.lastBackup)) : t('neverBackedUp'), t('backupNow'), 'exportData', 'snoozeBackup');
  }
  return h;
}
const homeCard = (icon, title, sub, btn, a, x, data = {}) => `<div class="pad"><div class="sug home"><span class="sug-ic">${icon}</span><span class="sug-txt"><b>${esc(title)}</b><span>${esc(sub)}</span></span><button class="sug-btn" data-a="${a}"${Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`).join('')}>${esc(btn)}</button><button class="sug-x" data-a="${x}" aria-label="${t('ignore')}">${ic.x}</button></div></div>`;
const daysAgo = ts => Math.max(0, Math.floor((Date.now() - ts) / 864e5));
A.welcomeSkip = () => { S.welcome = 'done'; save(); render(); };
A.skipRecap = () => { S.recapSeen = lastWeekStart(); save(); render(); };
A.snoozeBackup = () => { S.backupSnooze = Date.now(); save(); render(); };

function mkEx(exId, it) {
  // Hors programme : fourchette logique selon l'exercice (v1.15) et suggestion de progression quand même
  const r = defRange(exById(exId)), n = it?.sets || 3;
  return { exId, notes: '', rest: it?.rest ?? null, min: it?.min ?? r.min, max: it?.max ?? r.max, inc: it?.inc ?? defInc(exId), prog: true, ss: !!it?.ss,
    sets: Array.from({ length: n }, () => ({ w: '', r: '', rpe: '', type: 'n', done: false })) };
}
function quickToggles() {
  const so = S.settings.sound, vi = S.settings.timerVib !== false;
  return `<button class="qt${so ? ' on' : ''}" data-a="qSound" aria-pressed="${so}">${so ? ic.sound : ic.soundOff}<span>${t(so ? 'qSoundOn' : 'qSoundOff')}</span></button><button class="qt${vi ? ' on' : ''}" data-a="qVib" aria-pressed="${vi}">${vi ? ic.vib : ic.vibOff}<span>${t(vi ? 'qVibOn' : 'qVibOff')}</span></button>`;
}
A.qSound = () => { S.settings.sound = !S.settings.sound; save(); if (S.settings.sound) { unlockAudio(); beep(); } document.querySelectorAll('.quick').forEach(q => { q.innerHTML = quickToggles(); }); haptic(); };
A.qVib = () => { S.settings.timerVib = S.settings.timerVib === false; save(); if (S.settings.timerVib) timerBuzz(); document.querySelectorAll('.quick').forEach(q => { q.innerHTML = quickToggles(); }); };
A.startEmpty = () => { S.active = { id: uid(), start: Date.now(), name: t('freeWorkout'), notes: '', exercises: [] }; save(); render(); window.scrollTo(0, 0); };
A.startDay = d => {
  const p = S.programs.find(x => x.id === d.p), day = p?.days.find(x => x.id === d.d);
  if (!day) return;
  if (day.items.some(it => !it.exId)) { startPick(p.id, day.id); return; }
  beginDay(p, day);
};
function beginDay(p, day) {
  S.active = { id: uid(), start: Date.now(), name: day.name, programId: p.id, dayId: day.id, notes: '', exercises: day.items.filter(it => it.exId).map(it => mkEx(it.exId, it)) };
  save(); render(); window.scrollTo(0, 0);
}
// Jour avec des muscles dont l'exercice n'est pas encore choisi : on les choisit avant de commencer
function startPick(pid, did) {
  openSheet(() => {
    const p = P(pid), day = p?.days.find(x => x.id === did); if (!day) return '';
    const left = day.items.filter(it => !it.exId).length;
    let h = sheetHead(day.name, cancelBtn()) + `<div class="sheet-body"><p class="foot top">${t('pickBeforeStart')}</p><div class="group top">`;
    day.items.forEach((it, ii) => {
      const sl = it.slot && SLOTS[it.slot], num = `<span class="pi-num">${t('exN', ii + 1)}</span>`;
      if (!sl) { h += row({ title: num + esc(exName(it.exId)) }); return; }
      h += row({ title: num + esc(L(sl.name)), sub: it.exId ? esc(exName(it.exId)) : esc(L(sl.hint)), right: it.exId ? '' : `<span class="pill-acc">${t('choose')}</span>`, a: 'stPick', data: { p: pid, d: did, ii }, chev: true, cls: it.exId ? 'picked' : '' });
    });
    h += '</div>';
    if (left < day.items.length) h += `<div class="pad top"><button class="${left ? 'btn-tinted' : 'btn-primary'}" data-a="stGo" data-p="${pid}" data-d="${did}">${ic.play}<span>${left ? tn('startWithout', left) : t('startWorkout')}</span></button></div>`;
    return h + '</div>';
  }, { onClose: render });
}
A.stPick = d => { const it = P(d.p).days.find(x => x.id === d.d).items[+d.ii]; openSlotPicker(it.slot, it.exId, id => { setSlotEx(it, id); save(); refreshSheet(); }, P(d.p).eq); };
A.stGo = d => { const p = P(d.p), day = p?.days.find(x => x.id === d.d); closeSheet(); if (day && day.items.some(x => x.exId)) beginDay(p, day); };
const elapsed = () => { const s = Math.floor((Date.now() - S.active.start) / 1000), h = Math.floor(s / 3600); return (h ? h + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };

function vActive() {
  const w = S.active;
  let h = `<div class="wk-top glass-bar"><button class="txt danger" data-a="cancelWorkout">${t('cancel')}</button><span class="elapsed mono" id="elapsed">${elapsed()}</span><button class="txt bold" data-a="finishWorkout">${t('finish')}</button></div>`;
  h += `<div class="pad"><input class="title-input" value="${esc(w.name)}" data-c="wName" aria-label="${t('workoutName')}"></div>`;
  h += `<div class="quick">${quickToggles()}</div>`;
  if (!w.exercises.length) h += `<div class="pad"><div class="hint">${t('emptyWorkoutHint')}</div></div>`;
  w.exercises.forEach((ex, i) => { h += exCard(ex, i, w); });
  h += `<div class="pad"><button class="btn-tinted" data-a="addExToWorkout">${ic.plus}<span>${t('addExercise')}</span></button></div>`;
  h += sec(t('workoutNotes')) + `<div class="group"><textarea class="notes" rows="3" placeholder="${t('notesPh')}" data-c="wNotes">${esc(w.notes)}</textarea></div>`;
  return h;
}

// Série précédente correspondante : on compte seulement les séries de travail
function prevFor(ex, j, sess) {
  if (ex.sets[j]?.type === 'w') return null;
  const k = ex.sets.slice(0, j).filter(s => s.type !== 'w').length;
  return (sess || E.sessionsFor(S.workouts, ex.exId))[0]?.sets[k] || null;
}
function warmupFor(ex) {
  if (S.settings.warmup === false || ex.wuDone) return null;
  const e = exById(ex.exId);
  if (e.category !== 'compound' || e.assist || e.timed || ex.sets.some(s => s.type === 'w' || s.done)) return null;
  const first = ex.sets.find(s => s.type !== 'w');
  let work = first && first.w !== '' ? +first.w : 0;
  if (!work) {
    const sess = E.sessionsFor(S.workouts, ex.exId);
    const sug = ex.prog ? E.suggest(sess, sugOpts(ex)) : null;
    work = sug ? sug.weight : +(sess[0]?.sets[0]?.w || 0);
  }
  const sets = E.warmupSets(work, e.equipment);
  return sets.length ? Object.assign(sets, { work }) : null;
}
const sugOpts = ex => ({ ...ex, assist: !!exById(ex.exId).assist });
// Pas de 1RM ni de records de charge pour les exercices assistés ou chronométrés
const noRecords = id => { const e = exById(id); return !!(e.assist || e.timed); };
function exCard(ex, i, w) {
  const sess = E.sessionsFor(S.workouts, ex.exId);
  const sug = ex.prog && !ex.sugDone && !exById(ex.exId).timed ? E.suggest(sess, sugOpts(ex)) : null;
  const linkedPrev = i > 0 && w.exercises[i - 1].ss;
  const rest = restOf(ex);
  let h = `<section class="card ex-card${ex.ss || linkedPrev ? ' ss' : ''}">`;
  if (ex.ss || linkedPrev) h += `<div class="ss-tag">${t('superset')}</div>`;
  h += `<div class="ex-head"><button class="ex-name" data-a="exDetail" data-id="${ex.exId}">${esc(exName(ex.exId))}</button><button class="icon-btn sm" data-a="exMenu" data-i="${i}" aria-label="${t('more')}">${ic.more}</button></div>`;
  if (ex.prog) h += `<div class="ex-target">${t(exById(ex.exId).timed ? 'targetSec' : 'target', ex.min, ex.max)}</div>`;
  const ln = E.lastNote(S.workouts, ex.exId);
  if (ln) h += `<div class="last-note">${ic.note}<span><b>${t('lastTime', dStr(ln.date))}</b> ${esc(ln.text)}</span></div>`;
  if (sug) h += sugBadge(sug, i);
  const wu = warmupFor(ex);
  if (wu) h += `<div class="sug wu"><span class="sug-ic">${ic.flame}</span><span class="sug-txt">${t('warmupFor', nf(wu.work))} <span class="mono">${wu.map(x => nf(x.w) + '\u00a0kg\u00a0×\u00a0' + x.r).join(' · ')}</span></span><button class="sug-btn" data-a="addWarmup" data-i="${i}">${t('add')}</button><button class="sug-x" data-a="dismissWarmup" data-i="${i}" aria-label="${t('ignore')}">${ic.x}</button></div>`;
  h += `<div class="sets"><div class="set-row head"><span>${t('set')}</span><span>${t('previous')}</span><span>kg</span><span>${t(exById(ex.exId).timed ? 'secs' : 'reps')}</span><span>RPE</span><span></span></div>`;
  let n = 0;
  ex.sets.forEach((s, j) => {
    const label = s.type === 'n' ? String(++n) : t('type_' + s.type + '_s');
    const p = prevFor(ex, j, sess);
    h += `<div class="set-row${s.done ? ' done' : ''}">
      <button class="set-type t-${s.type}" data-a="setType" data-i="${i}" data-j="${j}" aria-label="${t('setType')}">${label}</button>
      <button class="prev mono" data-a="usePrev" data-i="${i}" data-j="${j}">${p ? nf(p.w) + '×' + p.r : '–'}</button>
      <input class="mono" inputmode="decimal" enterkeyhint="next" placeholder="${p ? esc(nf(p.w)) : ''}" value="${esc(s.w === '' ? '' : nf(s.w, 2))}" data-c="setW" data-i="${i}" data-j="${j}" aria-label="kg">
      <input class="mono" inputmode="numeric" enterkeyhint="done" placeholder="${p ? esc(p.r) : ''}" value="${esc(s.r)}" data-c="setR" data-i="${i}" data-j="${j}" aria-label="${t('reps')}">
      <select class="mono" data-c="setRpe" data-i="${i}" data-j="${j}" aria-label="RPE">${rpeOptions(s.rpe)}</select>
      <button class="check${s.done ? ' on' : ''}" data-a="toggleSet" data-i="${i}" data-j="${j}" aria-label="${t('validateSet')}">${ic.check}</button></div>`;
    if (s.note) h += `<button class="set-note" data-a="setNote" data-i="${i}" data-j="${j}">${ic.note}<span>${esc(s.note)}</span></button>`;
  });
  h += `</div><div class="ex-actions"><button class="txt" data-a="addSet" data-i="${i}">${ic.plus}${t('addSet')}</button><button class="txt" data-a="restPick" data-i="${i}">${ic.timer}<span class="mono">${mmss(rest)}</span></button><button class="txt muted" data-a="delSet" data-i="${i}"${ex.sets.length ? '' : ' disabled'}>${t('delSet')}</button></div>`;
  h += `<input class="ex-note" placeholder="${t('exNotePh')}" value="${esc(ex.notes)}" data-c="exNote" data-i="${i}">`;
  return h + '</section>';
}

function sugBadge(s, i) {
  let txt, icon;
  if (s.kind === 'load') { txt = t('sugLoad', nf(s.weight), s.reps[0]); icon = ic.up; }
  else if (s.kind === 'reps') { txt = t('sugReps', nf(s.weight)); icon = ic.plus; }
  else { txt = t('sugHold', nf(s.weight), nf(s.deload)); icon = ic.pause; }
  return `<div class="sug"><span class="sug-ic">${icon}</span><span class="sug-txt">${txt}</span><button class="sug-btn" data-a="applySug" data-i="${i}">${s.kind === 'hold' ? t('keep') : t('apply')}</button>${s.kind === 'hold' ? `<button class="sug-btn alt" data-a="applySug" data-i="${i}" data-deload="1">${s.deload > s.weight ? '+5 %' : '−5 %'}</button>` : ''}<button class="sug-x" data-a="dismissSug" data-i="${i}" aria-label="${t('ignore')}">${ic.x}</button></div>`;
}

const AX = d => S.active.exercises[+d.i];
function renderCard(i, pop) {
  const el = document.querySelectorAll('#main .ex-card')[i];
  if (!el) { render(); return; }
  const tmp = document.createElement('div'); tmp.innerHTML = exCard(S.active.exercises[i], i, S.active);
  const card = tmp.firstElementChild; el.replaceWith(card);
  if (pop) card.querySelector(`.check[data-j="${pop}"]`)?.classList.add('pop');
}
function syncRow(i, j) {
  const s = S.active.exercises[i].sets[j];
  document.querySelectorAll(`#main [data-i="${i}"][data-j="${j}"]`).forEach(el => {
    if (el.dataset.c === 'setW') s.w = pn(el.value);
    if (el.dataset.c === 'setR') { const v = pn(el.value); s.r = v === '' ? '' : Math.round(v); }
    if (el.dataset.c === 'setRpe') s.rpe = el.value === '' ? '' : +el.value;
  });
}
C.wName = (d, el) => { S.active.name = el.value.trim() || t('freeWorkout'); save(); };
C.wNotes = (d, el) => { S.active.notes = el.value; save(); };
C.setW = (d, el) => { AX(d).sets[+d.j].w = pn(el.value); save(); };
C.setR = (d, el) => { const v = pn(el.value); AX(d).sets[+d.j].r = v === '' ? '' : Math.round(v); save(); };
C.setRpe = (d, el) => { AX(d).sets[+d.j].rpe = el.value === '' ? '' : +el.value; save(); };
C.exNote = (d, el) => { AX(d).notes = el.value; save(); };

A.toggleSet = d => {
  const i = +d.i, j = +d.j, ex = S.active.exercises[i], s = ex.sets[j];
  syncRow(i, j);
  if (!s.done) {
    const p = prevFor(ex, j);
    if (s.w === '' && p) s.w = +p.w;
    if (s.r === '' && p) s.r = +p.r;
    if (s.r === '' || !(s.r > 0)) { toast(t('enterReps')); return; }
    if (s.w === '') s.w = 0;
    s.done = true; haptic();
    if (!ex.ss) startTimer(s.type === 'w' ? Math.min(60, restOf(ex)) : restOf(ex), ex.exId);
    save(); renderCard(i, String(j)); return;
  } else s.done = false;
  save(); renderCard(i);
};
const TYPES = ['n', 'w', 'd', 'f'];
A.setType = async d => {
  const s = AX(d).sets[+d.j];
  const v = await menu(t('setType'), [...TYPES.map(k => ({ label: t('type_' + k), value: k })), { label: t(s.note ? 'editSetNote' : 'addSetNote'), value: 'note' }]);
  if (v === 'note') { A.setNote(d); return; }
  if (v) { syncRow(+d.i, +d.j); s.type = v; save(); renderCard(+d.i); }
};
// Note sur une série (ex. « épaule gênée ») : affichée sous la série et rappelée à la séance suivante
A.setNote = async d => {
  const s = AX(d).sets[+d.j];
  const v = await askText(t('setNote'), { value: s.note || '', placeholder: t('setNotePh'), msg: t('setNoteMsg') });
  if (v == null) return;
  syncRow(+d.i, +d.j);
  if (v) s.note = v.slice(0, 120); else delete s.note;
  save(); renderCard(+d.i);
};
A.usePrev = d => {
  const ex = AX(d), p = prevFor(ex, +d.j); if (!p) return;
  Object.assign(ex.sets[+d.j], { w: +p.w, r: +p.r }); save(); renderCard(+d.i);
};
A.addSet = d => {
  const ex = AX(d);
  ex.sets.forEach((_, j) => syncRow(+d.i, j));
  const last = ex.sets.at(-1);
  ex.sets.push({ w: last ? last.w : '', r: last ? last.r : '', rpe: '', type: 'n', done: false });
  save(); renderCard(+d.i);
};
A.delSet = d => { const ex = AX(d); ex.sets.forEach((_, j) => syncRow(+d.i, j)); ex.sets.pop(); save(); renderCard(+d.i); };
A.restPick = async d => {
  const ex = AX(d);
  const v = await menu(t('restFor', exName(ex.exId)), [{ label: restAutoLabel(ex), value: 'auto' }, ...RESTS.map(r => ({ label: mmss(r), value: r }))]);
  if (v) { ex.rest = v === 'auto' ? null : v; save(); renderCard(+d.i); }
};
A.applySug = d => {
  const ex = AX(d);
  const sug = E.suggest(E.sessionsFor(S.workouts, ex.exId), sugOpts(ex)); if (!sug) return;
  const plan = E.planSets(sug, Math.max(1, ex.sets.filter(s => s.type !== 'w').length), !!d.deload);
  let k = 0;
  ex.sets.forEach(s => { if (s.type === 'w') return; const pl = plan[Math.min(k++, plan.length - 1)]; if (!s.done) { s.w = pl.w; s.r = pl.r; } });
  ex.sugDone = true; haptic(); save(); renderCard(+d.i);
};
A.addWarmup = d => {
  const ex = AX(d); ex.sets.forEach((_, j) => syncRow(+d.i, j));
  const wu = warmupFor(ex); if (!wu) return;
  ex.sets.unshift(...wu.map(x => ({ w: x.w, r: x.r, rpe: '', type: 'w', done: false })));
  ex.wuDone = true; haptic(); save(); renderCard(+d.i);
};
A.dismissWarmup = d => { AX(d).wuDone = true; save(); renderCard(+d.i); };
A.dismissSug = d => { AX(d).sugDone = true; save(); renderCard(+d.i); };
A.exMenu = async d => {
  const i = +d.i, list = S.active.exercises, ex = list[i];
  const items = [];
  if (i > 0) items.push({ label: t('moveUp'), value: 'up' });
  if (i < list.length - 1) items.push({ label: t('moveDown'), value: 'down' });
  if (i < list.length - 1) items.push({ label: ex.ss ? t('unlinkNext') : t('linkNext'), value: 'ss' });
  if (exById(ex.exId).equipment === 'barbell') items.push({ label: t('platesFor'), value: 'plates' });
  items.push({ label: t('replaceEx'), value: 'replace' });
  items.push({ label: t('removeEx'), value: 'del', destructive: true });
  const v = await menu(exName(ex.exId), items);
  list.forEach((e, a) => e.sets.forEach((_, b) => syncRow(a, b)));
  if (v === 'up') [list[i - 1], list[i]] = [list[i], list[i - 1]];
  else if (v === 'down') [list[i + 1], list[i]] = [list[i], list[i + 1]];
  else if (v === 'ss') ex.ss = !ex.ss;
  else if (v === 'del') { list.splice(i, 1); if (i > 0 && i === list.length) list[i - 1].ss = false; }
  else if (v === 'plates') { const s = ex.sets.find(x => !x.done && x.w !== '') || ex.sets.find(x => x.w !== ''); openPlates(s ? +s.w : ''); return; }
  else if (v === 'replace') { openPicker(id => { const n = mkEx(id, null); n.sets = ex.sets.map(s => ({ ...s, w: '', r: '', done: false })); list[i] = n; save(); render(); }); return; }
  else return;
  save(); render();
};
A.addExToWorkout = () => openPicker(id => { S.active.exercises.push(mkEx(id, null)); save(); render(); setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 50); });

A.cancelWorkout = async () => {
  const v = await ask(t('cancelTitle'), t('cancelMsg'), [{ label: t('continue'), value: 0, style: 'cancel' }, { label: t('discard'), value: 1, style: 'destructive' }]);
  if (v) { S.active = null; S.timer = null; liveStop(); save(); render(); }
};
A.finishWorkout = async () => {
  const w = S.active;
  w.exercises.forEach((e, a) => e.sets.forEach((_, b) => syncRow(a, b)));
  const done = w.exercises.map(e => ({ ...e, sets: e.sets.filter(s => s.done) })).filter(e => e.sets.length);
  if (!done.length) {
    const v = await ask(t('noSetsTitle'), t('noSetsMsg'), [{ label: t('continue'), value: 0, style: 'cancel' }, { label: t('discard'), value: 1, style: 'destructive' }]);
    if (v) { S.active = null; S.timer = null; liveStop(); save(); render(); }
    return;
  }
  if (w.exercises.some(e => e.sets.some(s => !s.done))) {
    const v = await ask(t('pendingTitle'), t('pendingMsg'), [{ label: t('continue'), value: 0, style: 'cancel' }, { label: t('finish'), value: 1 }]);
    if (!v) return;
  }
  const prs = [], goals = [];
  for (const e of done) {
    if (noRecords(e.exId)) continue;
    const before = E.records(E.sessionsFor(S.workouts, e.exId));
    const now = E.bestE1rm(E.workSets(e));
    if (before.e1rm > 0 && now > before.e1rm + 0.01) prs.push({ exId: e.exId, e1rm: now });
    const g = S.goals[e.exId];
    if (g && before.e1rm < g && now >= g) goals.push({ exId: e.exId, g });
  }
  if (done.length) done.at(-1).ss = false;
  const rec = {
    id: w.id, start: w.start, end: Date.now(), name: w.name, programId: w.programId, dayId: w.dayId, notes: w.notes,
    exercises: done.map(e => ({ exId: e.exId, notes: e.notes, ...(e.ss ? { ss: true } : {}), sets: e.sets.map(s => ({ w: +s.w || 0, r: +s.r || 0, rpe: s.rpe === '' ? '' : +s.rpe, type: s.type, done: true, ...(s.note ? { note: s.note } : {}) })) })),
  };
  S.workouts.push(rec); S.active = null; S.timer = null; liveStop(); save(); render(); haptic();
  const nSets = rec.exercises.reduce((a, e) => a + e.sets.length, 0);
  openSheet(() => sheetHead('', '', doneBtn()) + `<div class="sheet-body"><div class="done-hero"><div class="done-ic">${ic.check}</div><h2>${t('wellDone')}</h2><p>${esc(rec.name)}</p></div>
    <div class="stats">${stat(dur(rec.end - rec.start), t('duration'))}${stat(nf(E.volume(rec), 0) + ' kg', t('volume'))}${stat(nSets, t('sets'))}</div>
    ${goals.length ? sec(t('goalReached')) + `<div class="group">${goals.map(x => row({ title: `<span class="pr">${ic.target}</span>${esc(exName(x.exId))}`, right: nf(x.g) + ' kg' })).join('')}</div>` : ''}
    ${prs.length ? sec(t('newRecords')) + `<div class="group">${prs.map(p => row({ title: `<span class="pr">${ic.trophy}</span>${esc(exName(p.exId))}`, right: nf(p.e1rm) + ' kg' })).join('')}</div><p class="foot">${t('e1rmNote')}</p>` : ''}</div>`);
};
const stat = (v, l) => `<div class="stat"><b>${v}</b><span>${esc(l)}</span></div>`;

// ================= Minuteur de repos =================
// ---- Bêta (v1.16) : repos en direct dans l'île dynamique / sur l'écran verrouillé, notification de fin ----
// Principe : un son presque muet joué en boucle fait apparaître l'appli dans « En cours de lecture » d'iOS
// (île dynamique, écran verrouillé) et l'empêche de s'endormir ; Media Session y affiche le décompte.
const ISLANDS = [[393, 852], [430, 932], [402, 874], [440, 956], [420, 912]];
const hasIsland = () => { const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height); return ISLANDS.some(([w, h]) => w === a && h === b); };
const canNotif = () => 'Notification' in window && 'serviceWorker' in navigator;
const liveOn = () => !!(S.settings.beta && S.settings.liveRest);
function wavUrl(hz, amp, secs, fade) {
  const sr = 22050, n = Math.round(sr * secs), b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const w = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const x = i / sr, env = fade ? Math.max(0, 1 - (x % 0.25) / 0.18) * (x % 0.25 < 0.18 ? 1 : 0) : 1;
    v.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * hz * x) * amp * env * 32767), true);
  }
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
let live = null, liveEnding = false, liveGen = 0, liveSec = -1, quietUrl = null, bipUrl = null;
function liveMeta(left) {
  const ms = navigator.mediaSession; if (!ms || !live) return;
  const sec = Math.max(0, Math.ceil(left));
  if (sec === liveSec) return; liveSec = sec;
  try {
    ms.metadata = new MediaMetadata({ title: t('liveTitle', mmss(sec)), artist: 'Raptor Gym', album: live.ex ? exName(live.ex) : '', artwork: [{ src: appIcon(), sizes: '180x180', type: 'image/png' }] });
    if (ms.setPositionState && S.timer) ms.setPositionState({ duration: Math.max(1, S.timer.total), playbackRate: 1, position: Math.min(S.timer.total, Math.max(0, S.timer.total - left)) });
  } catch (e) { /* rien */ }
}
function liveStart(exId) {
  if (!liveOn() || !S.timer) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = S.settings.liveMix !== false ? 'ambient' : 'playback';
    if (!quietUrl) { quietUrl = wavUrl(40, 0.0008, 1, false); bipUrl = wavUrl(880, 0.35, 0.75, true); }
    if (!live) live = { a: new Audio() };
    liveEnding = false; liveGen++; live.ex = exId; liveSec = -1;
    const a = live.a; a.loop = true;
    if (a.src !== quietUrl) a.src = quietUrl;
    a.play().catch(() => {});
    const ms = navigator.mediaSession;
    if (ms) {
      ms.playbackState = 'playing';
      ['pause', 'stop'].forEach(k => { try { ms.setActionHandler(k, () => A.timerStop()); } catch (e) { /* rien */ } });
    }
    liveMeta((S.timer.end - Date.now()) / 1000);
  } catch (e) { /* rien */ }
}
function liveStop() {
  if (!live || liveEnding) return;
  try { live.a.pause(); } catch (e) { /* rien */ }
  const ms = navigator.mediaSession;
  if (ms) { try { ms.metadata = null; ms.playbackState = 'none'; } catch (e) { /* rien */ } }
  liveSec = -1;
}
// Fin réelle du repos : bip par l'élément audio déjà débloqué (marche iPhone verrouillé), puis arrêt
function liveEnd() {
  if (!live || live.a.paused) return false;
  liveEnding = true;
  let ok = false;
  if (S.settings.sound) { try { live.a.loop = false; live.a.src = bipUrl; live.a.play().catch(() => beep()); ok = true; } catch (e) { ok = false; } }
  const g = ++liveGen;
  setTimeout(() => { if (g !== liveGen) return; liveEnding = false; liveStop(); }, 1200);
  return ok;
}
function restNotify(late, exId) {
  if (!S.settings.beta || !S.settings.restNotif || !canNotif() || Notification.permission !== 'granted' || late > 15000) return;
  if (document.visibilityState === 'visible') return; // appli ouverte : le bip et le message suffisent
  navigator.serviceWorker.ready.then(r => r.showNotification(t('restDone'), { body: exId ? exName(exId) : '', tag: 'rest', renotify: true, icon: appIcon(), badge: appIcon() })).catch(() => {});
}
function startTimer(sec, exId) { S.timer = { end: Date.now() + sec * 1000, total: sec, ex: exId || null }; save(); renderTimer(); liveStart(exId); }
function renderTimer() {
  const el = $('timer');
  if (!S.timer) { el.hidden = true; el.innerHTML = ''; document.body.classList.remove('has-timer'); return; }
  if (!el.innerHTML) el.innerHTML = `<div class="timer-pill glass"><div class="tfill" id="tfill"></div><button data-a="timerAdd" data-s="-15" class="tbtn mono">−15</button><div class="tmid"><span class="tlabel">${t('rest')}</span><span class="tval mono" id="tval"></span></div><button data-a="timerAdd" data-s="15" class="tbtn mono">+15</button><button data-a="timerStop" class="tbtn" aria-label="${t('skip')}">${ic.x}</button></div>`;
  el.hidden = false; document.body.classList.add('has-timer');
  updateTimer();
}
function updateTimer() {
  if (!S.timer) return;
  const left = (S.timer.end - Date.now()) / 1000;
  const v = $('tval'), f = $('tfill');
  if (v) v.textContent = mmss(left);
  if (f) f.style.width = Math.max(0, Math.min(100, 100 * left / S.timer.total)) + '%';
}
A.timerAdd = d => { if (!S.timer) return; S.timer.end += +d.s * 1000; S.timer.total = Math.max(S.timer.total, (S.timer.end - Date.now()) / 1000); if (S.timer.end <= Date.now()) { S.timer = null; liveStop(); } else liveSec = -1; save(); renderTimer(); };
A.timerStop = () => { S.timer = null; liveStop(); save(); renderTimer(); };
function tick() {
  if (S.active) { const e = $('elapsed'); if (e) e.textContent = elapsed(); }
  if (S.timer) {
    if (Date.now() >= S.timer.end) {
      const late = Date.now() - S.timer.end, ex = S.timer.ex;
      S.timer = null; save(); renderTimer();
      if (!liveEnd()) beep();
      timerBuzz(); toast(t('restDone')); restNotify(late, ex);
    } else { updateTimer(); if (live && !live.a.paused) liveMeta((S.timer.end - Date.now()) / 1000); }
  }
}
setInterval(tick, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); updateWakeLock(); });
// Garde l'écran allumé pendant une séance (Screen Wake Lock, si l'iPhone le permet)
let wakeLock = null;
async function updateWakeLock() {
  const want = !!S.active && S.settings.awake !== false && !document.hidden;
  if (want && !wakeLock && 'wakeLock' in navigator) {
    try { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } catch (e) { wakeLock = null; }
  } else if (!want && wakeLock) { try { await wakeLock.release(); } catch (e) { /* rien */ } wakeLock = null; }
}

// ================= Choix d'un exercice =================
let pk = { q: '', m: '' };
function pkList() {
  const list = filterEx(pk.q, pk.m, '');
  return list.length ? `<div class="group">${list.map(e => row({ title: esc(L(e.name)), sub: esc(exSub(e)) + ' · ' + esc(L(EQUIPMENT[e.equipment])), a: 'pkPick', data: { id: e.id } })).join('')}</div>` : `<div class="empty center">${t('noResult')}</div>`;
}
function openPicker(onPick) {
  pk = { q: '', m: '' };
  openSheet(() => sheetHead(t('chooseExercise'), cancelBtn()) + `<div class="pad"><div class="search">${ic.search}<input type="search" placeholder="${t('search')}" value="${esc(pk.q)}" data-in="pkSearch"></div></div>
    ${chips('pkMuscle', pk.m, MUSCLES)}<div class="sheet-body" id="pklist">${pkList()}</div>`, { onPick });
}
I.pkSearch = (d, el) => { pk.q = el.value; $('pklist').innerHTML = pkList(); };
A.pkMuscle = d => { pk.m = d.k === pk.m ? '' : d.k; refreshSheet(); };
A.pkPick = d => { const cb = sheets.at(-1).onPick; closeSheet(); haptic(); cb(d.id); };
function chips(action, current, dict) {
  return `<div class="chips"><button class="chip${current ? '' : ' on'}" data-a="${action}" data-k="">${t('all')}</button>${Object.entries(dict).map(([k, v]) => `<button class="chip${current === k ? ' on' : ''}" data-a="${action}" data-k="${k}">${esc(L(v))}</button>`).join('')}</div>`;
}
function filterEx(q, m, eq) {
  // Recherche par mots, dans n'importe quel ordre, sur les 3 langues et les mots-clés (« bench incliné » trouve « Développé incliné »)
  const words = norm(q).split(/[^a-z0-9]+/).filter(Boolean);
  const hay = e => { const f = focusOf(e); return norm([e.name.fr, e.name.en, e.name.it, L(e.name), ...(e.k || []), ...(f ? Object.values(f.label) : [])].join(' ')); };
  return allEx().filter(e => (!m || e.primaryMuscles.includes(m)) && (!eq || e.equipment === eq) && (!words.length || (h => words.every(w => h.includes(w)))(hay(e))))
    .sort((a, b) => L(a.name).localeCompare(L(b.name), loc()));
}

// ================= Programmes (rangés dans l'onglet Séance depuis la v1.15) =================
const slotInc = sl => ['quads', 'ischios', 'fessiers', 'mollets'].includes(SLOTS[sl]?.m) ? 5 : 2.5;
// Jour de split → jour de programme : un créneau par muscle, exercice à choisir
const slotItems = items => items.map(x => ({ slot: x.slot, exId: null, sets: x.sets, min: x.min, max: x.max, inc: slotInc(x.slot), rest: null, ss: false }));
const closeAll = () => { while (sheets.length) closeSheet(); };
function addProgram(p) {
  S.programs.push(p); save(); closeAll(); tab = 'workout'; render(); haptic(); toast(t('programAdded'));
  editor(p.id);
}
A.progCreate = () => openSheet(() => sheetHead(t('createProgram'), cancelBtn()) + `<div class="sheet-body"><div class="group top">
    ${row({ title: `<span class="row-ic">${ic.spark}</span><span class="acc">${t('quizTitle')}</span>`, sub: t('quizSub'), a: 'quizOpen', chev: true })}
    ${row({ title: `<span class="row-ic">${ic.edit}</span><span class="acc">${t('ownProgram')}</span>`, sub: t('ownProgramSub'), a: 'newProgram', chev: true })}
    ${row({ title: `<span class="row-ic">${ic.share}</span><span class="acc">${t('importProgram')}</span>`, a: 'openImport', chev: true })}</div>
  ${sec(t('proposedSplits'))}<div class="group">${SPLITS.map(sp => row({ title: esc(L(sp.name)), sub: esc(L(sp.desc)), a: 'splitPreview', data: { id: sp.id }, chev: true })).join('')}</div>
  <p class="foot">${t('splitsFoot')}</p></div>`);
const slotRow = (x, i) => { const sl = SLOTS[x.slot]; return row({ title: `<span class="pi-num">${t('exN', i + 1)}</span>${esc(L(sl.name))}`, sub: esc(L(sl.hint)), right: `<span class="mono">${x.sets} × ${x.min}–${x.max}</span>` }); };
const daysPreview = days => days.map(day => sec(L(day.name)) + `<div class="group">${day.items.map(slotRow).join('')}</div>`).join('');
A.splitPreview = d => {
  const sp = SPLITS.find(x => x.id === d.id);
  openSheet(() => sheetHead(L(sp.name), cancelBtn()) + `<div class="sheet-body"><p class="foot top">${esc(L(sp.desc))}</p>${daysPreview(sp.days)}
    <p class="foot">${t('slotsFoot')}</p><div class="pad top"><button class="btn-primary" data-a="copySplit" data-id="${sp.id}">${ic.plus}<span>${t('copyToMine')}</span></button></div></div>`);
};
A.copySplit = d => {
  const sp = SPLITS.find(x => x.id === d.id);
  addProgram({ id: uid(), name: L(sp.name), days: sp.days.map(day => ({ id: uid(), name: L(day.name), items: slotItems(day.items) })) });
};

// ---- Questionnaire : le split le plus adapté ----
const QZ = [
  { k: 'days', q: 'qzDays', o: [2, 3, 4, 5, 6].map(n => [n, () => t('nDays', n)]) },
  { k: 'lvl', q: 'qzLvl', o: [['b', 'qzLvlB'], ['i', 'qzLvlI'], ['a', 'qzLvlA']] },
  { k: 'dur', q: 'qzDur', o: [[45, 'qzDur45'], [60, 'qzDur60'], [90, 'qzDur90']] },
  // v1.16 : objectif et matériel (3e élément = sous-titre de la ligne)
  { k: 'goal', q: 'qzGoal', o: [['m', 'qzGoalM', 'qzGoalMSub'], ['f', 'qzGoalF', 'qzGoalFSub'], ['t', 'qzGoalT', 'qzGoalTSub']] },
  { k: 'equip', q: 'qzEquip', o: [['gym', 'qzEqGym', 'qzEqGymSub'], ['home', 'qzEqHome', 'qzEqHomeSub'], ['body', 'qzEqBody', 'qzEqBodySub']] },
  { k: 'prio', q: 'qzPrio', multi: 3, o: [['pecs', 'qzPrioPecs'], ['dos', 'qzPrioDos'], ['epaules', 'qzPrioEp'], ['biceps', 'qzPrioBi'], ['triceps', 'qzPrioTri'], ['quads', 'qzPrioQuads'], ['ischios', 'qzPrioIschios'], ['fessiers', 'qzPrioFess'], ['mollets', 'qzPrioMollets'], ['abdos', 'qzPrioAbdos']] },
];
let qz = { step: 0, a: {} };
const qzLabel = o => typeof o[1] === 'function' ? o[1]() : t(o[1]);
A.quizOpen = d => { qz = { step: 0, a: { prio: [] }, onb: !!d?.onb }; openSheet(quizView); };
function quizView() {
  const back = qz.step ? `<button class="txt" data-a="qzBack">${ic.left}${t('goBack')}</button>` : cancelBtn();
  let h = sheetHead(t('quizTitle'), back) + '<div class="sheet-body">';
  if (qz.step < QZ.length) {
    const q = QZ[qz.step];
    h += `<div class="qz-dots">${QZ.map((_, i) => `<span class="${i < qz.step ? 'done' : i === qz.step ? 'on' : ''}"></span>`).join('')}</div>`;
    h += `<p class="qz-step">${t('qzStep', qz.step + 1, QZ.length)}</p><h2 class="qz-q">${t(q.q)}</h2>`;
    const on = o => q.multi ? qz.a[q.k].includes(o[0]) : qz.a[q.k] === o[0];
    if (q.multi) h += `<p class="qz-sub">${t('qzPrioSub', q.multi)}</p>`;
    h += `<div class="group">${q.o.map(o => row({ title: esc(qzLabel(o)), sub: o[2] ? esc(t(o[2])) : '', right: q.multi ? `<span class="qz-box${on(o) ? ' on' : ''}">${on(o) ? ic.check : ''}</span>` : on(o) ? `<span class="acc">${ic.check}</span>` : '', a: 'qzPick', data: { v: o[0] }, cls: on(o) ? 'qz-on' : '' })).join('')}</div>`;
    if (q.multi) h += `<p class="foot">${t('qzPrioFoot')}</p><div class="pad top"><button class="btn-primary" data-a="qzNext">${t(qz.a[q.k].length ? 'qzSee' : 'qzSeeNone')}</button></div>`;
    return h + '</div>';
  }
  const plan = quizPlan(qz.a), name = qzName(plan);
  h += `<p class="qz-step">${t('qzResult')}</p><h2 class="qz-q">${esc(name)}</h2><p class="qz-why">${t('why_' + plan.id)}</p>`;
  const notes = [];
  if (qz.a.lvl === 'b' && qz.a.days >= 5) notes.push(t('qzBeginnerNote'));
  if (qz.a.dur <= 45) notes.push(t('qzShortNote')); else if (qz.a.dur >= 90) notes.push(t('qzLongNote'));
  if (qz.a.goal === 'f') notes.push(t(qz.a.lvl === 'b' ? 'qzForceBeg' : 'qzForceNote'));
  else if (qz.a.goal === 't') notes.push(t('qzToneNote'));
  if (qz.a.equip && qz.a.equip !== 'gym') notes.push(t('qzEqNote'));
  if (qz.a.prio.length) notes.push(t('qzPrioNote', qz.a.prio.map(k => qzLabel(QZ.find(x => x.k === 'prio').o.find(o => o[0] === k)).toLowerCase()).join(', ')));
  if (notes.length) h += `<p class="foot">${notes.map(esc).join(' ')}</p>`;
  h += daysPreview(plan.days);
  h += `<p class="foot">${t('slotsFoot')}</p><div class="pad top"><button class="btn-primary" data-a="qzCreate">${ic.plus}<span>${t('qzCreate')}</span></button></div>`;
  h += `<div class="pad"><button class="btn-tinted" data-a="qzRestart">${t('qzRestart')}</button></div>`;
  return h + '</div>';
}
const qzName = plan => L(plan.split.name) + (plan.id === 'ppl6' || plan.id === 'arnold' ? ' · ' + t('nDays', plan.days.length) : '');
const qzTop = () => sheets.at(-1).wrap.querySelector('.sheet-body')?.scrollTo(0, 0);
A.qzPick = d => {
  const q = QZ[qz.step], o = q.o.find(x => String(x[0]) === d.v);
  if (q.multi) {
    // Plusieurs muscles possibles (3 au plus : au-delà, plus rien n'est vraiment prioritaire)
    const l = qz.a[q.k], i = l.indexOf(o[0]);
    if (i >= 0) l.splice(i, 1); else if (l.length >= q.multi) { toast(t('qzMax', q.multi)); return; } else l.push(o[0]);
    haptic(); refreshSheet(); return;
  }
  qz.a[q.k] = o[0]; qz.step++; haptic(); refreshSheet(); qzTop();
};
A.qzNext = () => { qz.step++; haptic(); refreshSheet(); qzTop(); };
A.qzBack = () => { qz.step = Math.max(0, qz.step - 1); refreshSheet(); };
A.qzRestart = () => { qz = { ...qz, step: 0, a: { prio: [] } }; refreshSheet(); };
A.qzCreate = () => {
  const plan = quizPlan(qz.a);
  const p = { id: uid(), name: qzName(plan), days: plan.days.map(day => ({ id: uid(), name: L(day.name), items: slotItems(day.items) })) };
  if (qz.a.equip === 'home' || qz.a.equip === 'body') p.eq = qz.a.equip; // exercices conseillés selon le matériel
  // Depuis l'accueil : on revient à la page de bienvenue (les exercices se choisissent plus tard)
  if (qz.onb) { S.programs.push(p); save(); closeSheet(); render(); haptic(); toast(t('programAdded')); return; }
  addProgram(p);
};
A.newProgram = () => {
  const p = { id: uid(), name: t('newProgramName'), days: [{ id: uid(), name: t('sessionN', 1), items: [] }] };
  S.programs.push(p); save(); closeAll(); render(); editor(p.id);
};
A.editProgram = d => editor(d.id);
const P = id => S.programs.find(x => x.id === id);
function editor(id) {
  openSheet(() => {
    const p = P(id); if (!p) return '';
    let h = sheetHead(t('editProgram'), '', doneBtn()) + '<div class="sheet-body">';
    if (p.days.some(d => d.items.some(x => !x.exId))) h += `<p class="foot top acc">${t('slotsHint')}</p>`;
    h += `<div class="group top"><input class="cell-input" value="${esc(p.name)}" data-c="progName" data-id="${id}" placeholder="${t('programName')}"></div>`;
    p.days.forEach((day, di) => {
      h += `<div class="sec-row"><label class="day-title"><span class="day-fit" data-v="${esc(day.name)}"><input class="sec-input" size="1" enterkeyhint="done" value="${esc(day.name)}" data-c="dayName" data-in="dayFit" data-id="${id}" data-di="${di}" aria-label="${t('dayName')}"></span>${ic.edit}</label><button class="icon-btn sm danger" data-a="delDay" data-id="${id}" data-di="${di}" aria-label="${t('delete')}">${ic.trash}</button></div><div class="group">`;
      day.items.forEach((it, ii) => {
        const dd = `data-id="${id}" data-di="${di}" data-ii="${ii}"`;
        const linked = it.ss || (ii > 0 && day.items[ii - 1].ss), last = ii === day.items.length - 1;
        const sl = it.slot && SLOTS[it.slot];
        h += `<div class="pi${linked ? ' ss' : ''}">${linked ? `<div class="ss-tag">${t('superset')}</div>` : ''}<div class="pi-top"><span class="pi-name">${sl ? `<span class="pi-num">${t('exN', ii + 1)}</span>${esc(L(sl.name))}` : esc(exName(it.exId))}</span>
          ${last ? '' : `<button class="icon-btn sm${it.ss ? ' acc on' : ''}" data-a="piLink" ${dd} aria-pressed="${!!it.ss}" aria-label="${t(it.ss ? 'unlinkNext' : 'linkNext')}">${ic.link}</button>`}
          <button class="icon-btn sm" data-a="piMove" data-dir="-1" ${dd}${ii ? '' : ' disabled'} aria-label="${t('moveUp')}">${ic.up}</button>
          <button class="icon-btn sm" data-a="piMove" data-dir="1" ${dd}${ii < day.items.length - 1 ? '' : ' disabled'} aria-label="${t('moveDown')}">${ic.down}</button>
          <button class="icon-btn sm danger" data-a="piDel" ${dd} aria-label="${t('delete')}">${ic.x}</button></div>
          ${sl ? `<button class="pi-choose${it.exId ? '' : ' empty'}" data-a="piPick" ${dd}><span class="pi-ch"><b>${it.exId ? esc(exName(it.exId)) : t('chooseEx')}</b><span>${it.exId ? t('changeEx') : esc(L(sl.hint))}</span></span>${ic.chev}</button>` : ''}
          <div class="pi-fields">
            <label><span>${t('sets')}</span><input class="mono" inputmode="numeric" value="${it.sets}" data-c="piField" data-f="sets" ${dd}></label>
            <label><span>${t(exById(it.exId).timed ? 'secs' : 'reps')}</span><span class="range"><input class="mono" inputmode="numeric" value="${it.min}" data-c="piField" data-f="min" ${dd}>–<input class="mono" inputmode="numeric" value="${it.max}" data-c="piField" data-f="max" ${dd}></span></label>
            <label><span>${t('increment')}</span><input class="mono" inputmode="decimal" value="${nf(it.inc, 2)}" data-c="piField" data-f="inc" ${dd}></label>
            <label><span>${t('rest')}</span><select class="mono" data-c="piField" data-f="rest" ${dd}>${restSelect(it)}</select></label>
          </div></div>`;
      });
      h += `<button class="row add" data-a="piAdd" data-id="${id}" data-di="${di}">${ic.plus}<span>${t('addExercise')}</span></button></div>`;
    });
    h += `<p class="foot">${t('ssFoot')}</p>`;
    h += `<div class="pad top"><button class="btn-tinted" data-a="addDay" data-id="${id}">${ic.plus}<span>${t('addDay')}</span></button></div>`;
    h += `<div class="group top">${row({ title: `<span class="acc">${t('shareProgram')}</span>`, a: 'shareProgram', data: { id } })}${row({ title: `<span class="acc">${t('duplicate')}</span>`, a: 'dupProgram', data: { id } })}${row({ title: `<span class="danger">${t('deleteProgram')}</span>`, a: 'delProgram', data: { id } })}</div>`;
    return h + '</div>';
  }, { onClose: render });
}
C.progName = (d, el) => { P(d.id).name = el.value.trim() || t('newProgramName'); save(); };
C.dayName = (d, el) => { P(d.id).days[+d.di].name = el.value = el.value.trim() || t('sessionN', +d.di + 1); I.dayFit(d, el); save(); };
// Le champ prend la largeur du nom, pour que le crayon reste collé au texte
I.dayFit = (d, el) => { el.parentNode.dataset.v = el.value; };
C.piField = (d, el) => {
  const it = P(d.id).days[+d.di].items[+d.ii];
  let v = pn(el.value);
  if (d.f === 'inc') { it.inc = v === '' ? defInc(it.exId) : Math.max(0, v); }
  else if (d.f === 'rest') it.rest = el.value === '' ? null : +el.value;
  else { v = Math.max(1, Math.round(+v || 1)); it[d.f] = v; if (it.min > it.max) { if (d.f === 'min') it.max = it.min; else it.min = it.max; } }
  save();
  // Mise à jour sur place (pas de refreshSheet) : redessiner la feuille détruirait
  // la case que l'on vient de toucher et iOS fermerait le clavier.
  const box = el.closest('.pi-fields'); if (!box) return refreshSheet();
  const put = (f, val) => { const x = box.querySelector(`[data-f="${f}"]`); if (x && x.tagName === 'INPUT') x.value = val; };
  put('sets', it.sets); put('min', it.min); put('max', it.max); put('inc', nf(it.inc, 2));
  // Le repos auto dépend de la fourchette (6 reps ou moins = plus long) : libellé mis à jour en direct
  const o = box.querySelector('select[data-f="rest"] option[value=""]'); if (o) o.textContent = restAutoLabel(it);
};
const fixSs = a => { if (a.length) a.at(-1).ss = false; };
A.piMove = d => { const a = P(d.id).days[+d.di].items, i = +d.ii, j = i + +d.dir; [a[i], a[j]] = [a[j], a[i]]; fixSs(a); save(); refreshSheet(); };
A.piDel = d => { const a = P(d.id).days[+d.di].items; a.splice(+d.ii, 1); fixSs(a); save(); refreshSheet(); };
A.piLink = d => { const it = P(d.id).days[+d.di].items[+d.ii]; it.ss = !it.ss; haptic(); save(); refreshSheet(); };

// ---- Partage d'un programme ou d'une séance, et import d'un programme reçu ----
const appUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
const itemTxt = it => `${it.exId ? exName(it.exId) : L(SLOTS[it.slot]?.name || {})} ${it.sets}×${it.min === it.max ? it.min : it.min + '–' + it.max}${it.ss ? ' (' + t('superset').toLowerCase() + ')' : ''}`;
const importHow = () => t('importHow') + '\n' + appUrl();
async function shareText(text) {
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); toast(t('copiedMsg')); return; } catch (e) { /* on affiche le texte à copier à la main */ }
  openSheet(() => sheetHead(t('share'), '', doneBtn()) + `<div class="sheet-body"><p class="foot top">${t('copyByHand')}</p><div class="group top"><textarea class="notes" rows="10" readonly>${esc(text)}</textarea></div></div>`);
}
A.shareProgram = d => {
  const p = P(d.id); if (!p) return;
  const code = E.encodeShare(E.programPayload(p, S.custom));
  const lines = p.days.map(day => `${day.name} : ${day.items.map(itemTxt).join(', ')}`);
  shareText(`${t('shareProgTitle', p.name)}\n\n${lines.join('\n')}\n\n${importHow()}\n\n${code}`);
};
A.shareWorkout = d => {
  const w = S.workouts.find(x => x.id === d.id); if (!w) return;
  const code = E.encodeShare(E.workoutPayload(w, S.custom, defInc));
  const lines = w.exercises.map(e => `${exName(e.exId)} : ${E.workSets(e).map(x => nf(x.w) + '×' + x.r).join(', ')}`);
  shareText(`${t('shareWkTitle', w.name, dStr(w.start, { day: 'numeric', month: 'long' }))}\n\n${lines.join('\n')}\n\n${importHow()}\n\n${code}`);
};
A.openImport = () => openSheet(() => sheetHead(t('importShort'), cancelBtn(), `<button class="txt bold" data-a="doImport">${t('importBtn')}</button>`) +
  `<div class="sheet-body"><div class="group top"><textarea class="notes" id="impTxt" rows="8" placeholder="${t('importPh')}"></textarea></div><p class="foot">${t('importFoot')}</p></div>`, { after: w => w.querySelector('#impTxt')?.focus() });
A.doImport = () => {
  const pl = E.decodeShare($('impTxt')?.value);
  if (!pl) { toast(t('importNoCode')); return; }
  const add = (Array.isArray(pl.c) ? pl.c : []).filter(c => c && typeof c.id === 'string' && c.id.startsWith('c_') && c.name && typeof c.name === 'object' && Array.isArray(c.primaryMuscles) && c.primaryMuscles.every(m => MUSCLES[m]));
  const known = id => EXERCISES.some(e => e.id === id) || S.custom.some(e => e.id === id) || add.some(e => e.id === id);
  const p = E.payloadToProgram(pl, known, uid, sl => !!SLOTS[sl]);
  if (!p) { toast(t('importNoCode')); return; }
  add.filter(c => !S.custom.some(e => e.id === c.id)).forEach(c => S.custom.push({ instructions: {}, commonMistakes: {}, secondaryMuscles: [], tempo: [2, 0, 1, 0], ...c }));
  S.programs.push(p); save(); closeAll(); tab = 'workout'; render(); haptic(); toast(t('programImported'));
  editor(p.id);
};
A.piAdd = d => openPicker(exId => {
  const r = defRange(exById(exId)); // fourchette logique selon l'exercice (v1.15)
  P(d.id).days[+d.di].items.push({ exId, sets: r.sets, min: r.min, max: r.max, inc: defInc(exId), rest: null });
  save(); refreshSheet();
});
A.addDay = d => { const p = P(d.id); p.days.push({ id: uid(), name: t('sessionN', p.days.length + 1), items: [] }); save(); refreshSheet(); };
A.piPick = d => { const it = P(d.id).days[+d.di].items[+d.ii]; openSlotPicker(it.slot, it.exId, id => { setSlotEx(it, id); save(); refreshSheet(); }, P(d.id).eq); };
// Choix de l'exercice d'un créneau : fourchette en secondes si l'exercice est chronométré (gainage…)
function setSlotEx(it, exId) {
  const e = exById(exId), was = it.exId ? exById(it.exId) : null, sl = SLOTS[it.slot];
  if (e.timed && !(was && was.timed)) { it.min = 30; it.max = 60; }
  else if (!e.timed && was && was.timed && sl) { it.min = sl.min; it.max = sl.max; }
  it.exId = exId; it.inc = defInc(exId);
}
// Liste d'exercices d'un créneau : conseillés (les classiques d'abord), puis les autres du même muscle
let spk = { q: '', slot: '', cur: null, eq: null };
const BASE_N = EXERCISES.findIndex(e => e.id === 'hanging_leg_raise') + 1;
function openSlotPicker(slot, cur, onPick, eq) {
  spk = { q: '', slot, cur, eq: eq || null };
  openSheet(() => sheetHead(L(SLOTS[slot].name), cancelBtn()) + `<div class="pad"><div class="search">${ic.search}<input type="search" placeholder="${t('search')}" value="${esc(spk.q)}" data-in="spkSearch"></div></div><div class="sheet-body" id="spklist">${spkList()}</div>`, { onPick });
}
function spkList() {
  const { slot, cur, q, eq } = spk, sl = SLOTS[slot];
  const prow = e => row({ title: esc(L(e.name)), sub: esc(exSub(e)) + ' · ' + esc(L(EQUIPMENT[e.equipment])), right: e.id === cur ? `<span class="acc">${ic.check}</span>` : '', a: 'pkPick', data: { id: e.id } });
  if (q.trim()) { const l = filterEx(q, '', ''); return l.length ? `<div class="group top">${l.map(prow).join('')}</div>` : `<div class="empty center">${t('noResult')}</div>`; }
  const rank = e => { const k = EXERCISES.indexOf(e); return k >= 0 && k < BASE_N ? 0 : 1; };
  const sort = l => [...l].sort((a, b) => rank(a) - rank(b) || L(a.name).localeCompare(L(b.name), loc()));
  const { rec, other } = slotLists(slot, allEx(), eq);
  let h = `<p class="foot top">${esc(L(sl.hint))}${eq ? ' ' + esc(t('slotEqNote', t(eq === 'home' ? 'qzEqHome' : 'qzEqBody').toLowerCase())) : ''}</p>` + sec(t('slotRec')) + `<div class="group">${sort(rec).map(prow).join('')}</div>`;
  if (other.length) h += sec(t('slotOther', L(MUSCLES[sl.m]))) + `<div class="group">${sort(other).map(prow).join('')}</div>`;
  return h;
}
I.spkSearch = (d, el) => { spk.q = el.value; $('spklist').innerHTML = spkList(); };
A.delDay = async d => {
  const p = P(d.id);
  const v = await ask(t('deleteDayTitle', p.days[+d.di].name), '', [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (v) { p.days.splice(+d.di, 1); save(); refreshSheet(); }
};
A.dupProgram = d => {
  const p = P(d.id);
  const c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.name = t('copyOf', p.name); c.days.forEach(x => { x.id = uid(); });
  S.programs.push(c); save(); closeSheet(); toast(t('duplicated')); editor(c.id);
};
A.delProgram = async d => {
  const v = await ask(t('deleteProgramTitle'), t('deleteProgramMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (v) { S.programs = S.programs.filter(x => x.id !== d.id); save(); closeSheet(); }
};

// ================= Onglet Exercices =================
let exQ = '', exM = '', exEq = '';
const exListHtml = () => {
  const list = filterEx(exQ, exM, exEq);
  return list.length ? `<div class="group">${list.map(e => row({ title: esc(L(e.name)), sub: esc(exSub(e)) + ' · ' + esc(L(EQUIPMENT[e.equipment])), a: 'exDetail', data: { id: e.id }, chev: true })).join('')}</div><p class="foot">${t('nExercises', list.length)}</p>` : `<div class="empty center">${t('noResult')}</div>`;
};
function vExercises() {
  let h = titleBar(t('tabExercises'), `<button class="icon-btn glass" data-a="newCustomEx" aria-label="${t('newExercise')}">${ic.plus}</button>`);
  h += `<div class="pad"><div class="search">${ic.search}<input type="search" placeholder="${t('search')}" value="${esc(exQ)}" data-in="exSearch"></div></div>`;
  h += `<div class="group anat-entry">${row({ title: t('anatomy'), sub: t('anatomySub'), a: 'openAnat', chev: true })}</div>`;
  h += chips('exMuscle', exM, MUSCLES) + chips('exEquip', exEq, EQUIPMENT);
  return h + `<div id="exlist">${exListHtml()}</div>`;
}
I.exSearch = (d, el) => { exQ = el.value; $('exlist').innerHTML = exListHtml(); };
const chipIntoView = act => { const c = document.querySelector(`.chips .chip.on[data-a="${act}"]`), p = c && c.parentNode; if (p) p.scrollLeft = c.offsetLeft - (p.clientWidth - c.offsetWidth) / 2; };
A.exMuscle = d => { exM = d.k === exM ? '' : d.k; render(); chipIntoView('exMuscle'); };
A.exEquip = d => { exEq = d.k === exEq ? '' : d.k; render(); chipIntoView('exEquip'); };

let exMus = { id: '', k: '', prev: null };
A.exMusTap = d => {
  const i = sheets.map(x => !!x.exId).lastIndexOf(true); if (i < 0) return;
  exMus = { ...exMus, id: sheets[i].exId, k: d.k }; haptic(); refreshSheet(i);
};
function exMuscleBlock(e, sel) {
  const view = ZOOM_VIEW[sel] || 'front';
  const tag = (m, prim) => `<button class="tag${m === sel ? ' acc' : ''}${prim ? ' prim' : ''}" data-a="exMusTap" data-k="${m}" aria-pressed="${m === sel}">${esc(L(MUSCLES[m]))}</button>`;
  let h = `<div class="tags top">${e.primaryMuscles.map(m => tag(m, true)).join('')}${e.secondaryMuscles.map(m => tag(m, false)).join('')}<span class="tag eq">${esc(L(EQUIPMENT[e.equipment]))}</span></div>`;
  h += `<p class="foot">${t('exMusHint')}</p>`;
  h += `<div class="anat-zoom ex-fig">${bodySvg(view, { sel, cls: 'zoom exfig', act: 'exMusTap', prim: e.primaryMuscles, secd: e.secondaryMuscles })}</div>`;
  const inf = MUSCLE_INFO[sel];
  h += `<div class="group top ex-mus"><div class="row"><div class="row-main"><div class="row-title acc bold">${esc(L(MUSCLES[sel]))}<span class="role-tag">${t(e.primaryMuscles.includes(sel) ? 'roleMain' : e.secondaryMuscles.includes(sel) ? 'roleSec' : 'roleNone')}</span></div><div class="row-sub wrap">${esc(L(inf.fn))}</div></div></div>${row({ title: `<span class="acc">${t('fullMuscle')}</span>`, a: 'openAnat', data: { k: sel, from: 'ex' }, chev: true })}</div>`;
  return h;
}
// Animation du rythme d'une répétition (tempo) : un curseur parcourt les 4 phases en boucle
function tempoAnim(tp) {
  const keys = ['ph_ecc', 'ph_pb', 'ph_con', 'ph_pt'];
  if (!tp.some(x => x > 0)) return '';
  return `<div class="tempo-anim" data-tp="${tp.join(',')}"><div class="ta-bar">${tp.map((x, i) => x > 0 ? `<span class="ta-seg s${i}" style="flex:${x}"></span>` : '').join('')}<span class="ta-cur"></span></div>
    <div class="ta-lab">${tp.map((x, i) => x > 0 ? `<span class="ta-ph" data-i="${i}" style="flex:${x}">${t(keys[i])}<b class="mono">${x} s</b></span>` : '').join('')}</div></div>`;
}
function startTempo(wrap) {
  const el = wrap.querySelector('.tempo-anim'); if (!el || !el.animate) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tp = el.dataset.tp.split(',').map(Number), T = tp.reduce((a, b) => a + b, 0) * 1000;
  el.querySelector('.ta-cur').animate([{ left: '0%' }, { left: '100%' }], { duration: T, iterations: Infinity, easing: 'linear' });
  let acc = 0;
  tp.forEach((x, i) => {
    if (!(x > 0)) return;
    const a = acc / (T / 1000), b = (acc + x) / (T / 1000); acc += x;
    const lab = el.querySelector(`.ta-ph[data-i="${i}"]`), seg = el.querySelector(`.ta-seg.s${i}`);
    const kf = on => [{ opacity: on[0], offset: 0 }, { opacity: on[0], offset: a }, { opacity: on[1], offset: a }, { opacity: on[1], offset: b }, { opacity: on[0], offset: b }, { opacity: on[0], offset: 1 }];
    lab.animate(kf([0.4, 1]), { duration: T, iterations: Infinity });
    seg.animate(kf([0.45, 1]), { duration: T, iterations: Infinity });
  });
}
A.exDetail = d => {
  const id = d.id;
  if (exMus.id !== id) exMus = { id, k: '', prev: null };
  openSheet(() => {
    const e = exById(id), sess = E.sessionsFor(S.workouts, id), rec = E.records(sess);
    const ins = L(e.instructions) || [], mis = L(e.commonMistakes) || [];
    const tp = e.tempo || [2, 0, 1, 0];
    let h = sheetHead(L(e.name), '', doneBtn()) + '<div class="sheet-body">';
    const sel = exMus.id === id && exMus.k ? exMus.k : e.primaryMuscles[0];
    h += exMuscleBlock(e, sel);
    const fo = focusOf(e);
    if (fo) h += sec(t('focus')) + `<div class="group ex-focus"><div class="row"><div class="row-main"><div class="row-title">${esc(L(fo.label))}<span class="role-tag">${t('lvl_' + fo.lvl)}</span></div><div class="row-sub wrap">${esc(L(fo.why))}</div></div></div></div><p class="foot">${t('lvlD_' + fo.lvl)}</p>`;
    if (sess.length && !noRecords(id)) {
      h += sec(t('records')) + `<div class="stats">${stat(rec.e1rm ? nf(rec.e1rm) + ' kg' : '–', t('e1rm'))}${stat(nf(rec.maxW) + ' kg', t('maxLoad'))}${stat(rec.bestSet ? nf(rec.bestSet.w) + '×' + rec.bestSet.r : '–', t('bestSet'))}</div>`;
      h += goalRow(id, rec.e1rm);
      const pts = [...sess].reverse().map(s => ({ x: s.date, y: E.bestE1rm(s.sets) })).filter(p => p.y > 0);
      h += sec(t('e1rmEvolution')) + `<div class="group chart">${lineChart(pts)}</div>`;
    }
    if (ins.length) h += sec(t('howTo')) + `<div class="group"><ol class="steps">${ins.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`;
    h += sec(t('tempo')) + `<div class="group">${e.timed ? '' : tempoAnim(tp)}<div class="row"><div class="row-main"><div class="row-title mono">${tp.join(' – ')}</div><div class="row-sub wrap">${t('tempoExpl', tp[0], tp[1], tp[2], tp[3])}</div></div></div><div class="row"><div class="row-main"><div class="row-title">${t('breathing')}</div><div class="row-sub wrap">${t(e.category === 'compound' ? 'breathCompound' : 'breathIso')}</div></div></div></div>`;
    if (mis.length) h += sec(t('mistakes')) + `<div class="group"><ul class="steps">${mis.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
    h += `<div class="pad top"><a class="btn-tinted" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.videoQuery || L(e.name))}" target="_blank" rel="noopener">${ic.video}<span>${t('videos')}</span></a></div>`;
    if (sess.length) h += sec(t('history')) + `<div class="group">${sess.slice(0, 8).map(s => {
      const nt = [s.notes, ...s.sets.map(x => x.note)].filter(Boolean).join(' · ');
      return row({ title: dStr(s.date, { weekday: 'short', day: 'numeric', month: 'short' }), sub: `<span class="mono">${s.sets.map(x => nf(x.w) + '×' + x.r).join('  ')}</span>${nt ? `</div><div class="row-sub wrap note-sub">${ic.note}${esc(nt)}` : ''}` });
    }).join('')}</div>`;
    if (id.startsWith('c_')) h += `<div class="group top">${row({ title: `<span class="danger">${t('deleteExercise')}</span>`, a: 'delCustomEx', data: { id } })}</div>`;
    return h + '</div>';
  }, {
    exId: id,
    after: wrap => {
      zoomSvg(wrap.querySelector('.ex-fig svg'), exMus.id === id ? exMus.prev : null, v => { if (exMus.id === id) exMus.prev = v; });
      startTempo(wrap);
    },
  });
};

// Objectif de force (1RM visé) : discret, dans la fiche de l'exercice, sous les records
function goalRow(id, e1rm) {
  const g = S.goals[id];
  if (!g) return `<div class="group top">${row({ title: `<span class="acc">${t('setGoal')}</span>`, a: 'setGoal', data: { id } })}</div>`;
  const pct = Math.min(100, Math.round(100 * e1rm / g));
  return `<div class="group top"><button class="row" data-a="setGoal" data-id="${id}"><div class="row-main"><div class="row-title">${ic.target}${t('goalLine', nf(g))}</div>
    <div class="mbar-track goal"><div class="mbar-fill kc" style="width:${pct}%"></div></div><div class="row-sub">${e1rm >= g ? t('goalDone') : t('goalLeft', pct, nf(g - e1rm))}</div></div><span class="chev">${ic.chev}</span></button></div>`;
}
A.setGoal = async d => {
  const g = S.goals[d.id];
  const v = await askText(t('goalTitle'), { value: g ? nf(g, 2) : '', numeric: true, placeholder: 'kg', msg: t('goalMsg') });
  if (v == null) return;
  const n = pn(v);
  if (n === '' || !(n > 0)) delete S.goals[d.id]; else S.goals[d.id] = n;
  save(); refreshSheet(); render(); haptic();
};
A.newCustomEx = () => openSheet(() => sheetHead(t('newExercise'), cancelBtn(), `<button class="txt bold" data-a="saveCustomEx">${t('add')}</button>`) + `<div class="sheet-body"><div class="group top">
  <input class="cell-input" id="cxName" placeholder="${t('exerciseName')}">
  <label class="frow"><span>${t('muscle')}</span><select class="plain" id="cxMuscle">${Object.entries(MUSCLES).map(([k, v]) => `<option value="${k}">${esc(L(v))}</option>`).join('')}</select></label>
  <label class="frow"><span>${t('equipment')}</span><select class="plain" id="cxEq">${Object.entries(EQUIPMENT).map(([k, v]) => `<option value="${k}">${esc(L(v))}</option>`).join('')}</select></label>
  <label class="frow"><span>${t('type')}</span><select class="plain" id="cxCat"><option value="compound">${t('compound')}</option><option value="isolation">${t('isolation')}</option></select></label>
  <label class="frow"><span>${t('region')}</span><select class="plain" id="cxReg"><option value="upper">${t('upper')}</option><option value="lower">${t('lower')}</option><option value="core">${t('core')}</option></select></label>
  </div><p class="foot">${t('regionFoot')}</p></div>`);
A.saveCustomEx = () => {
  const name = $('cxName').value.trim(); if (!name) { toast(t('nameRequired')); return; }
  const cat = $('cxCat').value;
  S.custom.push({ id: 'c_' + uid(), name: { fr: name, en: name, it: name }, equipment: $('cxEq').value, category: cat, bodyRegion: $('cxReg').value,
    primaryMuscles: [$('cxMuscle').value], secondaryMuscles: [], instructions: {}, commonMistakes: {}, tempo: cat === 'compound' ? [3, 1, 1, 0] : [2, 0, 1, 1], videoQuery: name + ' technique' });
  save(); closeSheet(); render(); toast(t('added'));
};
A.delCustomEx = async d => {
  const v = await ask(t('deleteExercise'), t('deleteExerciseMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (v) { S.custom = S.custom.filter(e => e.id !== d.id); save(); closeSheet(); render(); }
};

// ================= Anatomie =================
let anatSel = '', anatMode = 'muscles', anatVB = null, anatFromEx = false;
const ZOOM_VIEW = { pecs: 'front', abdos: 'front', obliques: 'front', biceps: 'front', quads: 'front', delt_ant: 'front', delt_lat: 'front', avantbras: 'front', adducteurs: 'front', tibial: 'front', cou: 'front', dentele: 'front', flechisseurs: 'front',
  dos: 'back', lombaires: 'back', fessiers: 'back', ischios: 'back', triceps: 'back', traps: 'back', mollets: 'back', coiffe: 'back', delt_post: 'back', rhomboides: 'back', moyen_fessier: 'back' };
// Muscles profonds ou absents du dessin : on colore la région où ils se trouvent (null = pas de région)
const ZONE = { coiffe: 'delt_post', rhomboides: 'traps', dentele: 'obliques', moyen_fessier: 'fessiers', flechisseurs: null };
const FULL_VB = { front: [0, 0, 724, 1448], back: [724, 0, 724, 1448] };
const weekCounts = () => E.muscleSets(S.workouts, exById, Date.now() - 7 * 864e5);
const heatLvl = n => !n ? 0 : n < 6 ? 1 : n < 10 ? 2 : n <= 20 ? 3 : 4;
// Épaule : le dessin d'origine n'a qu'un bloc par épaule. On le découpe à la verticale :
// de face, partie intérieure = deltoïde avant, partie extérieure = côté ; de dos, intérieure = arrière, extérieure = côté.
const DELT = { front: { split: [223.9, 504.1], inner: 'delt_ant' }, back: { split: [941.1, 1225.9], inner: 'delt_post' } };
function bodySvg(view, { sel = '', heat = null, cls = '', act = 'muscle', prim = [], secd = [] } = {}) {
  const vb = FULL_VB[view], dl = DELT[view], [s0, s1] = dl.split;
  const pcls = k => `m${sel === k ? ' on' : ''}${sel && sel in ZONE && ZONE[sel] === k ? ' zone' : ''}${heat ? ' h' + heatLvl(heat[k]) : ''}${prim.includes(k) ? ' w1' : secd.includes(k) ? ' w2' : ''}`;
  const part = (k, d, clip) => `<path class="${pcls(k)}" data-a="${act}" data-k="${k}" d="${d}"${clip ? ` clip-path="url(#${clip}-${view})"` : ''}/>`;
  const delts = BODY[view].filter(([k]) => k === 'epaules').map(([, d]) => d);
  const defs = `<defs><clipPath id="dIn-${view}"><rect x="${s0}" y="0" width="${s1 - s0}" height="1448"/></clipPath>
    <clipPath id="dOut-${view}"><rect x="${vb[0]}" y="0" width="${s0 - vb[0]}" height="1448"/><rect x="${s1}" y="0" width="${vb[0] + vb[2] - s1}" height="1448"/></clipPath>
    <clipPath id="dShape-${view}">${delts.map(d => `<path d="${d}"/>`).join('')}</clipPath></defs>`;
  const parts = BODY[view].map(([k, d]) => k === 'epaules' ? part(dl.inner, d, 'dIn') + part('delt_lat', d, 'dOut')
    : k ? part(k, d) : `<path class="b" d="${d}"/>`).join('');
  const sep = [s0, s1].map(x => `<line class="dsep" x1="${x}" y1="280" x2="${x}" y2="420" clip-path="url(#dShape-${view})"/>`).join('');
  return `<svg viewBox="${vb.join(' ')}" class="body ${cls}" data-view="${view}" role="img" aria-label="${t(view)}">${defs}<path class="outline" d="${BODY.outline[view]}"/>${parts}${sep}</svg>`;
}
const fmtSets = n => nf(n, 1);
function renderAnat() {
  const heat = anatMode === 'week' ? weekCounts() : null;
  let h = sheetHead(anatSel ? L(MUSCLES[anatSel]) : t('anatomy'), anatSel && !anatFromEx ? `<button class="txt" data-a="anatBack">${ic.left}${t('anatomy')}</button>` : '', doneBtn()) + '<div class="sheet-body">';
  if (anatSel) {
    const counts = weekCounts(), view = ZOOM_VIEW[anatSel] || 'front';
    h += `<div class="anat-zoom">${bodySvg(view, { sel: anatSel, cls: 'zoom' })}</div>`;
    h += `<div class="stats one"><div class="stat"><b>${fmtSets(counts[anatSel] || 0)}</b><span>${t('setsThisWeek')}</span></div></div>`;
    const inf = MUSCLE_INFO[anatSel];
    const line = (l, v) => `<div class="row"><div class="row-main"><div class="row-title">${l}</div><div class="row-sub wrap">${esc(v)}</div></div></div>`;
    h += `<div class="group top">${line(t('function'), L(inf.fn))}${line(t('origin'), L(inf.origin))}${line(t('insertion'), L(inf.insertion))}</div>`;
    if (anatSel in ZONE) h += `<p class="foot acc">${t(ZONE[anatSel] ? 'zoneNote' : 'deepNote')}</p>`;
    h += `<p class="foot">${esc(L(inf.description))}</p><p class="foot">${t('anatFoot')}</p>`;
    const fsub = e => { const f = focusOf(e); return f && f.m === anatSel ? ' · ' + t('focusShort', L(f.short)) : ''; };
    const list = (arr, title) => arr.length ? sec(title) + `<div class="group">${arr.map(e => row({ title: esc(L(e.name)), sub: esc(L(EQUIPMENT[e.equipment]) + fsub(e)), a: 'exDetail', data: { id: e.id }, chev: true })).join('')}</div>` : '';
    const sort = a => a.sort((x, y) => L(x.name).localeCompare(L(y.name), loc()));
    h += list(sort(allEx().filter(e => e.primaryMuscles.includes(anatSel))), t('targets'));
    h += list(sort(allEx().filter(e => !e.primaryMuscles.includes(anatSel) && e.secondaryMuscles.includes(anatSel))), t('alsoWorks'));
    return h + '</div>';
  }
  h += `<div class="pad"><div class="seg">${[['muscles', t('anatMuscles')], ['week', t('anatWeek')]].map(([k, l]) => `<button class="${anatMode === k ? 'on' : ''}" data-a="anatMode" data-k="${k}">${l}</button>`).join('')}</div></div>`;
  h += `<div class="anat"><figure>${bodySvg('front', { heat })}<figcaption>${t('front')}</figcaption></figure><figure>${bodySvg('back', { heat })}<figcaption>${t('back')}</figcaption></figure></div>`;
  if (heat) {
    h += `<div class="legend">${[[0, '0', 'heat0'], [1, '1–5', 'heat1'], [2, '6–9', 'heat2'], [3, '10–20', 'heat3'], [4, '20+', 'heat4']].map(([l, x, k]) => `<span><i class="lg h${l}"></i>${x} · ${t(k)}</span>`).join('')}</div><p class="foot center">${t('heatFoot')}</p>`;
    h += `<div class="group top">${Object.keys(MUSCLES).sort((a, b) => (heat[b] || 0) - (heat[a] || 0)).map(k => row({ title: esc(L(MUSCLES[k])), right: `<span class="mono">${fmtSets(heat[k] || 0)}</span>`, a: 'muscle', data: { k }, chev: true })).join('')}</div>`;
  } else {
    h += `<p class="foot center">${t('anatomySub')}</p><div class="group top">${Object.keys(MUSCLES).map(k => row({ title: esc(L(MUSCLES[k])), a: 'muscle', data: { k }, chev: true })).join('')}</div>`;
  }
  return h + '</div>';
}
// Zoom animé sur le muscle choisi (on anime le viewBox du dessin)
// Zoom animé sur le muscle choisi (on anime le viewBox du dessin) ; prev = dernier cadrage pour enchaîner en douceur
function zoomSvg(svg, prev, done) {
  if (!svg) return;
  const view = svg.dataset.view;
  const parts = [...svg.querySelectorAll('.m.on, .m.zone')];
  if (!parts.length) { svg.setAttribute('viewBox', FULL_VB[view].join(' ')); done(null); return; }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  parts.forEach(p => { const b = p.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); });
  const box = svg.getBoundingClientRect();
  if (!svg.isConnected || box.width < 10 || box.height < 10) return; // dessin pas affiché (feuille fermée) : rien à animer
  const ar = box.width / box.height;
  let w = (x1 - x0) * 1.7, hh = (y1 - y0) * 1.7;
  if (w / hh < ar) w = hh * ar; else hh = w / ar;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, to = [cx - w / 2, cy - hh / 2, w, hh];
  if (!to.every(Number.isFinite)) return;
  const from = prev && prev.view === view ? prev.vb : FULL_VB[view];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { svg.setAttribute('viewBox', to.join(' ')); done({ view, vb: to }); return; }
  svg.setAttribute('viewBox', from.join(' '));
  const t0 = performance.now(), D = 520;
  const step = now => {
    if (!svg.isConnected) return;
    const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
    svg.setAttribute('viewBox', from.map((a, i) => a + (to[i] - a) * e).join(' '));
    if (k < 1) requestAnimationFrame(step); else done({ view, vb: to });
  };
  requestAnimationFrame(step);
}
function zoomAnat() {
  const sh = sheets.find(x => x.render === renderAnat);
  zoomSvg(sh?.wrap.querySelector('.anat-zoom svg'), anatVB, v => { anatVB = v; });
}
function anatRefresh() {
  const i = sheets.findIndex(sh => sh.render === renderAnat);
  refreshSheet(i);
  const b = sheets[i]?.wrap.querySelector('.sheet-body'); if (b) b.scrollTop = 0;
  requestAnimationFrame(zoomAnat);
}
A.openAnat = d => { anatSel = d.k || ''; anatVB = null; anatMode = d.mode || 'muscles'; anatFromEx = d.from === 'ex'; openSheet(renderAnat); if (anatSel) setTimeout(zoomAnat, 380); };
A.muscle = d => {
  const inZoom = !!anatSel;
  if (!inZoom) anatVB = null;
  anatSel = d.k; haptic(); anatRefresh();
  if (!inZoom) anatVB = null;
};
A.anatBack = () => { anatSel = ''; anatVB = null; anatRefresh(); };
A.anatMode = d => { anatMode = d.k; refreshSheet(sheets.findIndex(sh => sh.render === renderAnat)); };

// ================= Outils : disques et 1RM =================
let pc = { target: '', bar: 20 };
function openPlates(target) { pc.target = target ?? pc.target; openSheet(renderPlates); }
const PLATE_COL = { 25: '#E5372F', 20: '#2F6FE0', 15: '#F2C230', 10: '#2FA35B', 5: '#F4F4F4', 2.5: '#3A3A3C', 1.25: '#B8BCC4' };
function renderPlates() {
  let h = sheetHead(t('plateCalc'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="group top"><label class="frow"><span>${t('targetLoad')}</span><span><input class="num mono" id="pcT" inputmode="decimal" value="${pc.target === '' ? '' : nf(pc.target, 2)}" data-in="pcTarget" placeholder="100"> kg</span></label>
    <div class="frow col-f"><span>${t('barWeight')}</span><div class="seg">${[20, 15, 10].map(b => `<button class="${pc.bar === b ? 'on' : ''}" data-a="pcBar" data-k="${b}">${b} kg</button>`).join('')}</div></div></div>`;
  h += `<div id="pcRes">${platesRes()}</div><p class="foot">${t('plateFoot')}</p></div>`;
  return h;
}
function platesRes() {
  const tg = +pc.target;
  if (!(tg > 0)) return `<div class="empty center">${t('enterLoad')}</div>`;
  if (tg < pc.bar) return `<div class="empty center">${t('belowBar', pc.bar)}</div>`;
  const r = E.platesFor(tg, pc.bar);
  const plates = [...r.side].reverse().map(p => `<i class="plate" style="--pc:${PLATE_COL[p]};--ph:${40 + p * 2.4}%"><b>${nf(p, 2)}</b></i>`).join('');
  return `<div class="group top bar-viz"><div class="barbell"><span class="sleeve"></span>${plates}<span class="collar"></span><span class="shaft"></span></div></div>
    <div class="group top">${row({ title: t('perSide'), right: `<span class="mono">${r.side.length ? r.side.map(p => nf(p, 2)).join(' + ') : '–'}</span>` })}${row({ title: t('totalLoad'), right: `<b class="mono">${nf(r.total, 2)} kg</b>` })}</div>
    ${r.exact ? '' : `<p class="foot danger">${t('notExact', nf(r.total, 2))}</p>`}`;
}
I.pcTarget = (d, el) => { pc.target = pn(el.value); $('pcRes').innerHTML = platesRes(); };
A.pcBar = d => { pc.bar = +d.k; refreshSheet(); };
A.openPlates = () => openPlates();
let rm = { w: '', r: '' };
A.openRm = () => openSheet(() => sheetHead(t('rmCalc'), '', doneBtn()) + `<div class="sheet-body"><div class="group top">
  <label class="frow"><span>${t('weight')}</span><span><input class="num mono" inputmode="decimal" value="${rm.w === '' ? '' : nf(rm.w, 2)}" data-in="rmIn" data-f="w" placeholder="80"> kg</span></label>
  <label class="frow"><span>${t('reps')}</span><span><input class="num mono" inputmode="numeric" value="${rm.r}" data-in="rmIn" data-f="r" placeholder="8"></span></label></div>
  <div id="rmRes">${rmRes()}</div><p class="foot">${t('rmFoot')}</p></div>`);
function rmRes() {
  const e = E.epley(rm.w, rm.r);
  if (!e) return `<div class="empty center">${+rm.r > 12 ? t('rmTooMany') : t('rmEnter')}</div>`;
  return `<div class="stats one"><div class="stat"><b>${nf(e)} kg</b><span>${t('e1rm')}</span></div></div>` + sec(t('loadForReps')) +
    `<div class="group">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map(r => row({ title: r === 1 ? t('oneRep') : t('nReps', r), right: `<span class="mono">${nf(E.roundTo(E.loadForReps(e, r), 0.5))} kg · ${Math.round(100 / (1 + r / 30))} %</span>` })).join('')}</div>`;
}
I.rmIn = (d, el) => { const v = pn(el.value); rm[d.f] = d.f === 'r' && v !== '' ? Math.round(v) : v; $('rmRes').innerHTML = rmRes(); };

// ================= Onglet Progrès =================
let calBase = null;
function vProgress() {
  const ws = S.workouts, now = Date.now(), wk = E.weekStart(now);
  const thisWeek = ws.filter(w => E.weekStart(w.start) === wk);
  let h = titleBar(t('tabProgress'));
  h += `<div class="stats">${stat(thisWeek.length, t('thisWeek'))}${stat(E.dayStreak(ws, now), t('dayStreak'))}${stat(nf(thisWeek.reduce((a, w) => a + E.volume(w), 0), 0), t('weekVolume'))}</div>`;
  h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.recap}</span>${t('weekRecap')}`, sub: t('weekRecapSub'), a: 'openRecap', chev: true })}</div>`;
  h += sec(t('calendar')) + `<div class="group cal">${calendarHtml()}</div>`;
  if (ws.length) h += `<p class="foot">${tn('bestStreak', E.bestDayStreak(ws))}</p>`;
  const vals = [], labels = [];
  for (let k = 7; k >= 0; k--) {
    const s = E.shiftWeek(wk, -k);
    vals.push(ws.filter(w => E.weekStart(w.start) === s).reduce((a, w) => a + E.volume(w), 0));
    labels.push(dStr(s, { day: 'numeric', month: 'numeric' }));
  }
  h += sec(t('weeklyVolume')) + `<div class="group chart">${ws.length ? barChart(vals, labels) : `<div class="chart-empty">${t('noData')}</div>`}</div>`;
  const ids = [...new Set(ws.flatMap(w => w.exercises.map(e => e.exId)))];
  const recs = ids.filter(id => !noRecords(id)).map(id => ({ id, r: E.records(E.sessionsFor(ws, id)) })).filter(x => x.r.maxW > 0 || x.r.e1rm > 0).sort((a, b) => b.r.e1rm - a.r.e1rm);
  if (recs.length) h += sec(t('records')) + `<div class="group">${recs.map(x => row({ title: esc(exName(x.id)), sub: t('maxLoad') + ' ' + nf(x.r.maxW) + ' kg' + (S.goals[x.id] ? ' · ' + t('goalShort', nf(S.goals[x.id]), Math.min(100, Math.round(100 * x.r.e1rm / S.goals[x.id]))) : ''), right: x.r.e1rm ? `<span class="mono">${nf(x.r.e1rm)} kg</span>` : '', a: 'exDetail', data: { id: x.id }, chev: true })).join('')}</div><p class="foot">${t('e1rmNote')}</p>`;
  // Séries par muscle sur 7 jours
  const mc = weekCounts(), mk = Object.keys(MUSCLES).filter(k => mc[k] > 0).sort((a, b) => mc[b] - mc[a]);
  h += `<div class="sec-row"><h2 class="sec flat">${t('setsPerMuscle')}</h2><button class="txt" data-a="openAnat" data-mode="week">${t('seeOnBody')}</button></div>`;
  if (mk.length) {
    const mx = Math.max(20, ...mk.map(k => mc[k]));
    h += `<div class="group">${mk.map(k => `<button class="mrow" data-a="openAnat" data-k="${k}"><span class="mrow-n">${esc(L(MUSCLES[k]))}</span><span class="mrow-t"><span class="mrow-f h${heatLvl(mc[k])}" style="width:${100 * mc[k] / mx}%"></span></span><span class="mono mrow-v">${fmtSets(mc[k])}</span></button>`).join('')}</div><p class="foot">${t('heatFoot')}</p>`;
  } else h += `<div class="group"><div class="empty">${t('noData')}</div></div>`;
  // Poids du corps
  const body = [...S.body].sort((a, b) => a.ts - b.ts);
  h += `<div class="sec-row"><h2 class="sec flat">${t('body')}</h2><button class="txt" data-a="addBody">${ic.plus}${t('add')}</button></div>`;
  const pts = body.filter(b => b.w).map(b => ({ x: b.ts, y: b.w }));
  h += `<div class="group chart">${pts.length ? lineChart(pts) : `<div class="chart-empty">${t('noBody')}</div>`}</div>`;
  if (body.length) h += `<div class="group top">${body.slice(-5).reverse().map(b => row({ title: dStr(b.ts, { day: 'numeric', month: 'long', year: 'numeric' }), sub: bodyTxt(b), right: b.w ? `<span class="mono">${nf(b.w)} kg</span>` : '', a: 'bodyMenu', data: { id: b.id } })).join('')}</div>`;
  const lastPh = PHOTOS.at(-1);
  h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.photo}</span>${t('photos')}`, sub: PHOTOS.length ? tn('nPhotos', PHOTOS.length) + ' · ' + dStr(lastPh.ts, { day: 'numeric', month: 'long' }) : t('photosSub'), a: 'openPhotos', chev: true })}</div>`;
  // Historique
  h += sec(t('history'));
  const hist = [...ws].sort((a, b) => b.start - a.start);
  h += hist.length ? `<div class="group">${hist.map(w => row({ title: esc(w.name), sub: dStr(w.start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + dur(w.end - w.start), right: `<span class="mono">${nf(E.volume(w), 0)} kg</span>`, a: 'openWorkout', data: { id: w.id }, chev: true })).join('')}</div>` : `<div class="group"><div class="empty">${t('noWorkout')}</div></div>`;
  return h;
}
const bodyTxt = b => [['waist', 'waist'], ['chest', 'chestM'], ['arm', 'arm'], ['thigh', 'thigh']].filter(([k]) => b[k]).map(([k, l]) => t(l) + ' ' + nf(b[k]) + ' cm').join(' · ');
function calendarHtml() {
  const base = calBase ? new Date(calBase) : new Date(); base.setDate(1); base.setHours(0, 0, 0, 0);
  const y = base.getFullYear(), m = base.getMonth(), first = (base.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const has = new Set(S.workouts.map(w => dayKey(w.start))), today = dayKey(Date.now());
  let h = `<div class="cal-head"><button class="icon-btn sm acc" data-a="calMove" data-k="-1" aria-label="${t('prevMonth')}">${ic.left}</button><span>${base.toLocaleDateString(loc(), { month: 'long', year: 'numeric' })}</span><button class="icon-btn sm acc" data-a="calMove" data-k="1" aria-label="${t('nextMonth')}">${ic.chev}</button></div><div class="cal-grid">`;
  for (let i = 0; i < 7; i++) h += `<span class="cal-wd">${new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: 'narrow' })}</span>`;
  for (let i = 0; i < first; i++) h += '<span></span>';
  for (let dd = 1; dd <= days; dd++) { const k = dayKey(new Date(y, m, dd)); h += `<span class="cal-d mono${has.has(k) ? ' has' : ''}${k === today ? ' today' : ''}">${dd}</span>`; }
  return h + '</div>';
}
A.calMove = d => { const b = calBase ? new Date(calBase) : new Date(); b.setDate(1); b.setMonth(b.getMonth() + +d.k); calBase = b.getTime(); render(); };
A.openWorkout = d => {
  const id = d.id;
  openSheet(() => {
    const w = S.workouts.find(x => x.id === id); if (!w) return '';
    let h = sheetHead(w.name, `<button class="txt" data-a="editWorkout" data-id="${id}">${t('edit')}</button>`, doneBtn()) + '<div class="sheet-body">';
    h += `<p class="foot top">${dStr(w.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>`;
    h += `<div class="stats">${stat(dur(w.end - w.start), t('duration'))}${stat(nf(E.volume(w), 0) + ' kg', t('volume'))}${stat(w.exercises.reduce((a, e) => a + e.sets.length, 0), t('sets'))}</div>`;
    w.exercises.forEach((e, i) => {
      let n = 0;
      const linked = e.ss || (i > 0 && w.exercises[i - 1].ss);
      h += `<h2 class="sec">${linked ? `<span class="acc">${t('superset')} · </span>` : ''}${esc(exName(e.exId))}</h2><div class="group${linked ? ' ss' : ''}">${e.sets.map(s => row({ title: `<span class="set-badge t-${s.type}">${s.type === 'n' ? ++n : t('type_' + s.type + '_s')}</span><span class="mono">${nf(s.w)} kg × ${s.r}</span>`, sub: s.note ? esc(s.note) : '', right: s.rpe !== '' && s.rpe != null ? `<span class="mono">RPE ${nf(s.rpe)}</span>` : '' })).join('')}${e.notes ? `<div class="row"><div class="row-sub wrap">${esc(e.notes)}</div></div>` : ''}</div>`;
    });
    if (w.notes) h += sec(t('workoutNotes')) + `<div class="group"><div class="row"><div class="row-main wrap">${esc(w.notes)}</div></div></div>`;
    h += `<div class="pad top"><button class="btn-primary" data-a="repeatWorkout" data-id="${id}">${ic.play}<span>${t('repeatWorkout')}</span></button></div>`;
    h += `<div class="group top">${row({ title: `<span class="row-ic acc">${ic.compare}</span><span class="acc">${t('compareWith')}</span>`, a: 'cmpOpen', data: { id }, chev: true })}${row({ title: `<span class="row-ic acc">${ic.share}</span><span class="acc">${t('shareWorkout')}</span>`, a: 'shareWorkout', data: { id } })}</div>`;
    h += `<div class="group top">${row({ title: `<span class="danger">${t('deleteWorkout')}</span>`, a: 'delWorkout', data: { id } })}</div>`;
    return h + '</div>';
  });
};
// ---- Modifier une séance enregistrée (on travaille sur une copie, enregistrée seulement à la fin)
let ed = null;
const pad2 = n => String(n).padStart(2, '0');
const toLocalInput = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
A.editWorkout = d => {
  const w = S.workouts.find(x => x.id === d.id); if (!w) return;
  ed = JSON.parse(JSON.stringify(w));
  openSheet(renderEdit);
};
function renderEdit() {
  const typeOpts = v => ['n', 'w', 'd', 'f'].map(k => `<option value="${k}"${v === k ? ' selected' : ''}>${k === 'n' ? t('type_n') : t('type_' + k)}</option>`).join('');
  let h = sheetHead(t('editWorkout'), cancelBtn(), `<button class="txt bold" data-a="saveEdit">${t('save')}</button>`) + '<div class="sheet-body">';
  h += `<div class="group top"><input class="cell-input" value="${esc(ed.name)}" data-c="edName" placeholder="${t('workoutName')}">
    <label class="frow"><span>${t('dateTime')}</span><input class="plain-date" type="datetime-local" value="${toLocalInput(ed.start)}" data-c="edDate"></label>
    <label class="frow"><span>${t('duration')}</span><span><input class="num mono" inputmode="numeric" value="${Math.round((ed.end - ed.start) / 60000)}" data-c="edDur"> min</span></label></div>`;
  ed.exercises.forEach((e, i) => {
    h += `<div class="sec-row"><h2 class="sec flat">${esc(exName(e.exId))}</h2><span><button class="icon-btn sm" data-a="edMove" data-i="${i}" data-dir="-1"${i ? '' : ' disabled'} aria-label="${t('moveUp')}">${ic.up}</button><button class="icon-btn sm danger" data-a="edDelEx" data-i="${i}" aria-label="${t('removeEx')}">${ic.trash}</button></span></div><div class="group">`;
    h += `<div class="ed-row head"><span>${t('type')}</span><span>kg</span><span>${t('reps')}</span><span>RPE</span><span></span></div>`;
    e.sets.forEach((st, j) => {
      const dd = `data-i="${i}" data-j="${j}"`;
      h += `<div class="ed-row"><select data-c="edSet" data-f="type" ${dd}>${typeOpts(st.type)}</select>
        <input class="mono" inputmode="decimal" value="${st.w === '' ? '' : nf(st.w, 2)}" data-c="edSet" data-f="w" ${dd}>
        <input class="mono" inputmode="numeric" value="${st.r}" data-c="edSet" data-f="r" ${dd}>
        <select class="mono" data-c="edSet" data-f="rpe" ${dd}>${rpeOptions(st.rpe)}</select>
        <button class="icon-btn sm danger" data-a="edDelSet" ${dd} aria-label="${t('delete')}">${ic.x}</button></div>`;
      if (st.note != null) h += `<input class="ex-note in-group set-note-in" placeholder="${t('setNotePh')}" value="${esc(st.note)}" data-c="edSetNote" ${dd}>`;
    });
    h += `<button class="row add" data-a="edAddSet" data-i="${i}">${ic.plus}<span>${t('addSet')}</span></button>
      <input class="ex-note in-group" placeholder="${t('exNotePh')}" value="${esc(e.notes || '')}" data-c="edExNote" data-i="${i}"></div>`;
  });
  h += `<div class="pad top"><button class="btn-tinted" data-a="edAddEx">${ic.plus}<span>${t('addExercise')}</span></button></div>`;
  h += sec(t('workoutNotes')) + `<div class="group"><textarea class="notes" rows="3" data-c="edNotes" placeholder="${t('notesPh')}">${esc(ed.notes || '')}</textarea></div>`;
  return h + '</div>';
}
const edRefresh = () => refreshSheet(sheets.findIndex(sh => sh.render === renderEdit));
C.edName = (d, el) => { ed.name = el.value.trim() || ed.name; };
C.edDate = (d, el) => { const ts = new Date(el.value).getTime(); if (ts > 0) { const dur = ed.end - ed.start; ed.start = ts; ed.end = ts + dur; } };
C.edDur = (d, el) => { const m = Math.max(1, Math.round(+pn(el.value) || 1)); ed.end = ed.start + m * 60000; };
C.edSet = (d, el) => {
  const st = ed.exercises[+d.i].sets[+d.j];
  if (d.f === 'type') st.type = el.value;
  else if (d.f === 'rpe') st.rpe = el.value === '' ? '' : +el.value;
  else if (d.f === 'r') { const v = pn(el.value); st.r = v === '' ? '' : Math.round(v); }
  else st.w = pn(el.value);
};
C.edExNote = (d, el) => { ed.exercises[+d.i].notes = el.value; };
C.edSetNote = (d, el) => { ed.exercises[+d.i].sets[+d.j].note = el.value.trim(); };
C.edNotes = (d, el) => { ed.notes = el.value; };
A.edAddSet = d => { const sets = ed.exercises[+d.i].sets, last = sets.at(-1); sets.push({ w: last ? last.w : '', r: last ? last.r : '', rpe: '', type: 'n', done: true }); edRefresh(); };
A.edDelSet = d => { ed.exercises[+d.i].sets.splice(+d.j, 1); edRefresh(); };
A.edDelEx = d => { ed.exercises.splice(+d.i, 1); edRefresh(); };
A.edMove = d => { const a = ed.exercises, i = +d.i, j = i + +d.dir; [a[i], a[j]] = [a[j], a[i]]; edRefresh(); };
A.edAddEx = () => openPicker(exId => { ed.exercises.push({ exId, notes: '', sets: [{ w: '', r: '', rpe: '', type: 'n', done: true }] }); edRefresh(); });
A.saveEdit = () => {
  document.activeElement?.blur?.();
  const exs = ed.exercises.map(e => ({ ...e, sets: e.sets.filter(st => +st.r > 0).map(st => ({ w: +st.w || 0, r: +st.r, rpe: st.rpe === '' || st.rpe == null ? '' : +st.rpe, type: st.type, done: true, ...(st.note ? { note: st.note } : {}) })) })).filter(e => e.sets.length);
  if (exs.length) exs.at(-1).ss = false;
  if (!exs.length) { toast(t('needOneSet')); return; }
  const i = S.workouts.findIndex(x => x.id === ed.id); if (i < 0) return;
  S.workouts[i] = { ...ed, exercises: exs };
  save(); closeSheet(); render(); sheets.forEach((_, k) => refreshSheet(k)); haptic(); toast(t('saved'));
};
A.repeatWorkout = async d => {
  const w = S.workouts.find(x => x.id === d.id); if (!w) return;
  if (S.active) {
    const v = await ask(t('replaceActiveTitle'), t('replaceActiveMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('replace'), value: 1, style: 'destructive' }]);
    if (!v) return;
  }
  const day = S.programs.find(p => p.id === w.programId)?.days.find(x => x.id === w.dayId);
  S.active = { id: uid(), start: Date.now(), name: w.name, programId: w.programId, dayId: w.dayId, notes: '',
    exercises: w.exercises.map(e => {
      const it = day?.items.find(x => x.exId === e.exId);
      const ex = mkEx(e.exId, it || null);
      ex.ss = !!(it ? it.ss : e.ss);
      ex.sets = e.sets.map(s => ({ w: '', r: '', rpe: '', type: s.type, done: false }));
      return ex;
    }) };
  S.timer = null; liveStop(); save();
  while (sheets.length) closeSheet();
  tab = 'workout'; window.scrollTo(0, 0); render(true); haptic();
};
A.delWorkout = async d => {
  const v = await ask(t('deleteWorkout'), t('deleteWorkoutMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (v) { S.workouts = S.workouts.filter(w => w.id !== d.id); save(); closeSheet(); render(); }
};
A.addBody = () => openSheet(() => sheetHead(t('newMeasure'), cancelBtn(), `<button class="txt bold" data-a="saveBody">${t('add')}</button>`) + `<div class="sheet-body"><div class="group top">
  ${[['bw', 'weight', 'kg'], ['bwaist', 'waist', 'cm'], ['bchest', 'chestM', 'cm'], ['barm', 'arm', 'cm'], ['bthigh', 'thigh', 'cm']].map(([idd, l, u]) => `<label class="frow"><span>${t(l)}</span><span><input class="num mono" id="${idd}" inputmode="decimal" placeholder="–"> ${u}</span></label>`).join('')}
  </div><p class="foot">${t('measureFoot')}</p></div>`);
A.saveBody = () => {
  const b = { id: uid(), ts: Date.now(), w: pn($('bw').value), waist: pn($('bwaist').value), chest: pn($('bchest').value), arm: pn($('barm').value), thigh: pn($('bthigh').value) };
  if (['w', 'waist', 'chest', 'arm', 'thigh'].every(k => b[k] === '')) { toast(t('enterValue')); return; }
  S.body.push(b); save(); closeSheet(); render(); haptic();
};
A.bodyMenu = async d => {
  const v = await menu('', [{ label: t('delete'), value: 'del', destructive: true }]);
  if (v === 'del') { S.body = S.body.filter(b => b.id !== d.id); save(); render(); }
};

// ================= Onglet Nutrition =================
let nDay = dayKey(Date.now());
// Macros affichées : [clé, texte, couleur CSS] (couleurs fixes pour s'y retrouver d'un coup d'œil)
const MACROS = [['p', 'protein', 'var(--m-p)'], ['f', 'fat', 'var(--m-f)'], ['c', 'carbs', 'var(--m-c)'], ['fib', 'fiber', 'var(--m-fib)']];
const sumLog = log => log.reduce((a, x) => ({ kcal: a.kcal + (+x.kcal || 0), p: a.p + (+x.p || 0), c: a.c + (+x.c || 0), f: a.f + (+x.f || 0), fib: a.fib + (+x.fib || 0) }), { kcal: 0, p: 0, c: 0, f: 0, fib: 0 });
function vNutrition() {
  const tg = currentTargets(), log = S.nutri.log[nDay] || [];
  const tot = sumLog(log);
  const today = dayKey(Date.now()), yest = dayKey(Date.now() - 864e5);
  const label = nDay === today ? t('today') : nDay === yest ? t('yesterday') : dStr(keyToTs(nDay), { weekday: 'long', day: 'numeric', month: 'long' });
  let h = titleBar(t('tabNutrition'));
  h += `<div class="day-nav"><button class="icon-btn sm acc" data-a="nMove" data-k="-1" aria-label="${t('prevDay')}">${ic.left}</button><span>${esc(label)}</span><button class="icon-btn sm acc" data-a="nMove" data-k="1"${nDay === today ? ' disabled' : ''} aria-label="${t('nextDay')}">${ic.chev}</button></div>`;
  h += `<div class="group macros">`;
  const left = tg ? Math.round(tg.kcal - tot.kcal) : 0;
  h += `<div class="kcal-big"><span class="mono">${nf(tot.kcal, 0)}</span><small>${tg ? ` / ${nf(tg.kcal, 0)} kcal · ${left < 0 ? t('kcalOver', nf(-left, 0)) : t('kcalLeft', nf(left, 0))}` : ' kcal'}</small></div>`;
  if (tg) h += `<div class="mbar kc-bar"><div class="mbar-track"><div class="mbar-fill" style="width:${Math.min(100, 100 * tot.kcal / tg.kcal)}%;background:var(--m-kcal)"></div></div></div>`;
  h += MACROS.map(([k, l, col]) => mbar(t(l), tot[k], tg?.[k], col)).join('');
  if (!tg) h += `<button class="row" data-a="openCalc"><div class="row-main"><div class="row-title acc">${t('setTargets')}</div></div><span class="chev">${ic.chev}</span></button>`;
  h += '</div>';
  h += sec(t('journal'));
  h += `<div class="group">${log.map((x, k) => row({ title: esc(foodName(x)), sub: `<span class="mono">${x.g ? nf(x.g, 0) + ' g · ' : ''}${macroTxt(x)}</span>`, right: `<span class="mono">${nf(x.kcal, 0)} kcal</span>`, a: 'foodMenu', data: { k } })).join('')}<button class="row add" data-a="addFood">${ic.plus}<span>${t('addFood')}</span></button></div>`;
  h += sec(t('calculator')) + `<div class="group">${row({ title: t('macroCalc'), sub: tg ? t('targetsLine', nf(tg.kcal, 0), tg.p, tg.c, tg.f, tg.fib) : t('macroCalcSub'), a: 'openCalc', chev: true })}</div>`;
  h += `<p class="foot">${t('nutriFoot')}</p>`;
  return h;
}
function mbar(label, v, target, col) {
  const pct = target ? Math.round(100 * v / target) : 0;
  return `<div class="mbar"><div class="mbar-top"><span class="mlab"><i class="mdot" style="background:${col}"></i>${label}</span><span class="mono muted">${nf(v, 0)}${target ? ' / ' + nf(target, 0) : ''} g${target ? ' · ' + pct + ' %' : ''}</span></div><div class="mbar-track"><div class="mbar-fill" style="width:${Math.min(100, pct)}%;background:${col}"></div></div></div>`;
}
A.nMove = d => { const tsd = keyToTs(nDay) + +d.k * 864e5 + 3600e3; const k = dayKey(tsd); if (k > dayKey(Date.now())) return; nDay = k; render(); };
A.foodMenu = async d => {
  const v = await menu(foodName((S.nutri.log[nDay] || [])[+d.k] || {}) || '', [{ label: t('delete'), value: 'del', destructive: true }]);
  if (v === 'del') { S.nutri.log[nDay].splice(+d.k, 1); if (!S.nutri.log[nDay].length) delete S.nutri.log[nDay]; save(); render(); }
};
let fs = { q: '', cat: '', sel: null, manual: false, quick: false, text: '', parsed: null, prod: null, edit: null };
// Aliment affiché : un aliment de la liste, ou un produit scanné (valeurs pour 100 g)
const prodFood = x => ({ name: { fr: x.name, en: x.name, it: x.name }, kcal: x.kcal, p: x.p, c: x.c, f: x.f, fib: x.fib || 0, u: x.serving });
const curFood = () => fs.prod ? prodFood(fs.prod) : FOODS[fs.sel];
const prodLabel = x => x.brand && !norm(x.name).includes(norm(x.brand)) ? `${x.name} (${x.brand})` : x.name;
function foodCalc() {
  const f = curFood(), g = +pn($('fGrams')?.value) || 0, k = g / 100;
  const id = fs.prod ? { name: prodLabel(fs.prod), code: fs.prod.code } : { name: L(f.name), ref: f.name.fr };
  return { ...id, g, kcal: f.kcal * k, p: f.p * k, c: f.c * k, f: f.f * k, fib: (f.fib || 0) * k };
}
A.addFood = () => {
  fs = { q: '', cat: '', sel: null, manual: false, quick: false, text: '', parsed: null, prod: null, edit: null };
  openSheet(() => {
    let right = fs.sel != null || fs.manual || fs.prod ? `<button class="txt bold" data-a="foodAdd">${t('add')}</button>` : '';
    if (fs.edit) return renderProdEdit();
    if (fs.quick && fs.parsed?.some(x => !x.miss)) right = `<button class="txt bold" data-a="quickAdd">${t('addAll')}</button>`;
    let h = sheetHead(t('addFood'), cancelBtn(), right);
    if (fs.quick) {
      const ok = (fs.parsed || []).filter(x => !x.miss);
      h += `<div class="sheet-body"><div class="group top"><textarea class="notes" id="qText" rows="3" placeholder="${t('quickPh')}">${esc(fs.text)}</textarea></div>
        <div class="pad top"><button class="btn-tinted" data-a="quickParse">${t('analyze')}</button></div>`;
      if (fs.parsed) h += `<div class="group top">${fs.parsed.map(x => {
        if (x.miss) return row({ title: `<span class="danger">${esc(t('notFound', x.miss))}</span>` });
        const it = foodItem(FOODS[x.i], x.g), k = fs.parsed.indexOf(x);
        return `<div class="row qrow"><div class="row-main"><div class="row-title">${esc(it.name)}</div><div class="row-sub mono">${nf(it.kcal, 0)} kcal · ${macroTxt(it)}</div></div><span class="qg"><input class="num mono" inputmode="decimal" value="${nf(x.g, 0)}" data-c="quickG" data-k="${k}" aria-label="${t('quantity')}"> g</span><button class="icon-btn sm danger" data-a="quickDel" data-k="${k}" aria-label="${t('delete')}">${ic.x}</button></div>`;
      }).join('')}</div><p class="foot">${t('quickEdit')}</p>${ok.length ? `<p class="foot">${t('quickTotal', nf(ok.reduce((a, x) => a + foodItem(FOODS[x.i], x.g).kcal, 0), 0))}</p>` : ''}`;
      h += `<p class="foot">${t('quickFoot')}</p></div>`;
    } else if (fs.manual) {
      h += `<div class="sheet-body"><div class="group top"><input class="cell-input" id="mName" placeholder="${t('foodName')}">
        ${[['mKcal', 'kcal', 'kcal'], ['mP', 'protein', 'g'], ['mC', 'carbs', 'g'], ['mF', 'fat', 'g'], ['mFib', 'fiber', 'g']].map(([idd, l, u]) => `<label class="frow"><span>${t(l)}</span><span><input class="num mono" id="${idd}" inputmode="decimal" placeholder="0"> ${u}</span></label>`).join('')}</div></div>`;
    } else if (fs.sel != null || fs.prod) {
      const f = curFood(), x = fs.prod;
      // Portions proposées : 1 biscuit / 1 portion, paquet entier, 100 g
      const por = [];
      if (f.u) por.push([x ? t('portion1', nf(f.u)) : t('unit1', nf(f.u)), f.u]);
      if (x?.pack && x.pack !== f.u) por.push([t('portionPack', nf(x.pack)), x.pack]);
      if (por.length) por.push(['100 g', 100]);
      const g0 = f.u || 100;
      h += `<div class="sheet-body"><div class="group top">${row({ title: x ? esc(x.name) + (x.brand ? ` <span class="muted">· ${esc(x.brand)}</span>` : '') : esc(L(f.name)), sub: t('per100', nf(f.kcal, 0), nf(f.p), nf(f.c), nf(f.f)) + ' · ' + t('fibShort', nf(f.fib || 0)) })}
        <label class="frow"><span>${t('quantity')}</span><span><input class="num mono" id="fGrams" inputmode="decimal" value="${nf(g0)}" data-in="foodGrams"> g</span></label></div>
        ${por.length ? `<div class="chips por-chips">${por.map(([l, g]) => `<button class="chip" data-a="foodPortion" data-g="${g}">${esc(l)}</button>`).join('')}</div>` : ''}
        <div class="group top"><div class="row"><div class="row-main mono" id="fRes"></div></div></div>
        ${x ? `<p class="foot">${t(x.src === 'me' ? 'prodSourceMine' : 'prodSource', x.code)}</p>` : ''}
        ${x ? `<div class="pad top"><button class="btn-tinted" data-a="prodEdit">${t('prodEdit')}</button></div>` : ''}
        <div class="pad${x ? '' : ' top'}"><button class="btn-tinted" data-a="foodBack">${t('otherFood')}</button></div></div>`;
      setTimeout(() => { I.foodGrams(); $('fGrams')?.select(); }, 30);
    } else {
      h += `<div class="pad"><div class="search">${ic.search}<input type="search" placeholder="${t('searchFood')}" value="${esc(fs.q)}" data-in="foodSearch"></div></div>`;
      h += `<div class="chips">${[['', t('allFoods')], ...Object.entries(FOOD_CATS).map(([k, v]) => [k, v[LANGS[S.settings.lang]]])].map(([k, l]) => `<button class="chip${fs.cat === k ? ' on' : ''}" data-a="foodCat" data-k="${k}">${esc(l)}</button>`).join('')}</div>`;
      h += `<div class="sheet-body" id="flist">${foodList()}</div>`;
    }
    return h;
  });
};
function foodList() {
  const words = norm(fs.q).split(/[^a-z0-9]+/).filter(Boolean);
  const hay = f => norm([f.name.fr, f.name.en, f.name.it, ...(f.k || [])].join(' '));
  const items = FOODS.map((f, k) => ({ f, k })).filter(({ f }) => (!fs.cat || f.cat === fs.cat) && (!words.length || (h => words.every(w => h.includes(w)))(hay(f))))
    .sort((a, b) => L(a.f.name).localeCompare(L(b.f.name), loc()));
  const rowOf = ({ f, k }) => row({ title: esc(L(f.name)), sub: t('per100', f.kcal, nf(f.p), nf(f.c), nf(f.f)), a: 'foodPick', data: { k } });
  let h = `<div class="group">${row({ title: `<span class="acc scan-row">${ic.barcode}${t('scanBarcode')}</span>`, a: 'scanOpen' })}${row({ title: `<span class="acc">${t('quickEntry')}</span>`, a: 'foodQuick' })}${row({ title: `<span class="acc">${t('manualEntry')}</span>`, a: 'foodManual' })}</div>`;
  const chains = fs.cat ? [] : CHAINS.map((c, i) => ({ c, i })).filter(({ c }) => !words.length || words.every(w => norm([c.name, ...(c.k || []), ...['main', 'side', 'dessert'].flatMap(k => c[k].map(ffName))].join(' ')).includes(w)));
  if (chains.length) h += sec(t('fastFood')) + `<div class="chips ff-chips">${chains.map(({ c, i }) => `<button class="chip ff-chip" data-a="ffOpen" data-k="${i}">${ic[c.icon]}<span>${esc(c.name)}</span></button>`).join('')}</div>`;
  // Produits déjà scannés (gardés sur le téléphone : ils marchent sans réseau)
  const prods = fs.cat ? [] : Object.values(S.nutri.scanned || {}).filter(x => !words.length || words.every(w => norm(`${x.name} ${x.brand} ${x.code}`).includes(w))).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  if (prods.length) h += sec(t('scanned')) + `<div class="group">${prods.map(x => row({ title: esc(x.name), sub: (x.brand ? esc(x.brand) + ' · ' : '') + t('per100', nf(x.kcal, 0), nf(x.p), nf(x.c), nf(x.f)), a: 'prodPick', data: { k: x.code } })).join('')}</div>`;
  if (!items.length && !chains.length && !prods.length) h += `<div class="empty center">${t('noResult')}</div>`;
  else if (words.length || fs.cat) { if (items.length) h += `<div class="group top">${items.map(rowOf).join('')}</div>`; }
  else for (const [c, nm] of Object.entries(FOOD_CATS)) {
    const l = items.filter(x => x.f.cat === c);
    if (l.length) h += sec(nm[LANGS[S.settings.lang]]) + `<div class="group">${l.map(rowOf).join('')}</div>`;
  }
  return h + `<p class="foot">${t('foodFoot', FOODS.length)}</p>`;
}
A.foodCat = d => { fs.cat = d.k; haptic(); refreshSheet(); };
// ---- Fast-food : menus à composer par enseigne (js/fastfood.js), valeurs par portion ----
// Produit : [base, nom, taille, kcal, protéines, glucides, lipides, fibres]
const FF_SLOTS = ['main', 'side', 'drink', 'sauce', 'sauce2', 'dessert'];
const ffName = x => typeof x[1] === 'string' ? x[1] : L(x[1]);
const ffList = (ch, slot) => ch[slot === 'sauce2' ? 'sauce' : slot] || [];
let ff = null; // { c : enseigne, m : formule (-1 = à la carte), s : { emplacement: indice }, pick : emplacement en cours de choix }
const ffCur = () => ff.m >= 0 ? CHAINS[ff.c].menus[ff.m] : null;
// Taille d'un produit : sert au filtre des formules ; chain.menuOnly = tailles vendues seulement en menu (ex. sandwichs McDeal)
const ffOk = (slot, x) => { const m = ffCur(); if (!m) return !(CHAINS[ff.c].menuOnly || []).includes(x[2]); return !(slot in m) || m[slot].includes(x[2]); };
const ffOpts = slot => ffList(CHAINS[ff.c], slot).map((x, i) => ({ x, i })).filter(o => ffOk(slot, o.x));
const ffNeeded = slot => !!ffCur() && (ffCur().need || ['main', 'side', 'drink']).includes(slot) && ffOpts(slot).length > 0;
const ffChosen = () => FF_SLOTS.filter(s => ff.s[s] != null).map(s => ffList(CHAINS[ff.c], s)[ff.s[s]]);
const ffTotal = () => ffChosen().reduce((a, x) => ({ kcal: a.kcal + x[3], p: a.p + x[4], c: a.c + x[5], f: a.f + x[6], fib: a.fib + x[7] }), { kcal: 0, p: 0, c: 0, f: 0, fib: 0 });
const ffSub = x => `${nf(x[3], 0)} kcal · ${macroTxt({ p: x[4], c: x[5], f: x[6] })}`;
A.ffOpen = d => {
  ff = { c: +d.k, m: CHAINS[+d.k].menus.length ? 0 : -1, s: {}, pick: null };
  haptic(); openSheet(ffRender, { onClose: () => { ff = null; } });
};
function ffRender() {
  const ch = CHAINS[ff.c];
  if (ff.pick) {
    const slot = ff.pick, cur = ff.s[slot];
    let h = sheetHead(t('ff_' + slot), `<button class="txt" data-a="ffBack">${t('ffBack')}</button>`, '') + '<div class="sheet-body"><div class="group top">';
    if (!ffNeeded(slot)) h += row({ title: t('ffNone'), a: 'ffSet', data: { i: -1 }, right: cur == null ? `<span class="acc">${ic.check}</span>` : '' });
    h += ffOpts(slot).map(({ x, i }) => row({ title: esc(ffName(x)), sub: ffSub(x), a: 'ffSet', data: { i }, right: cur === i ? `<span class="acc">${ic.check}</span>` : '' })).join('');
    return h + '</div></div>';
  }
  let h = sheetHead(ch.name, cancelBtn(), `<button class="txt bold" data-a="ffAdd">${t('add')}</button>`) + '<div class="sheet-body">';
  const fmts = [...ch.menus.map((m, i) => [i, L(m.name)]), [-1, t('ffCarte')]];
  h += `<div class="pad"><div class="seg">${fmts.map(([k, l]) => `<button class="${ff.m === k ? 'on' : ''}" data-a="ffFmt" data-k="${k}">${esc(l)}</button>`).join('')}</div></div>`;
  const slots = FF_SLOTS.filter(s => ffList(ch, s).length && (s !== 'sauce2' || ff.s.sauce != null));
  h += `<div class="group">${slots.map(s => {
    const x = ff.s[s] != null ? ffList(ch, s)[ff.s[s]] : null;
    return row({ title: t('ff_' + s), sub: x ? `${esc(ffName(x))} · ${nf(x[3], 0)} kcal` : ffNeeded(s) ? `<span class="acc">${t('ffChoose')}</span>` : t('ffNone'), a: 'ffPick', data: { k: s }, chev: true });
  }).join('')}</div>`;
  const tot = ffTotal();
  h += sec(t('ffTotal')) + `<div class="group"><div class="row"><div class="row-main"><div class="row-title mono bold">${nf(tot.kcal, 0)} kcal</div><div class="row-sub mono">${macroTxt(tot, ' g')} · ${t('fibShort', nf(tot.fib))} g</div></div></div></div>`;
  return h + `<p class="foot">${t('ffFoot')}${ch.note ? ' ' + t(ch.note) : ''}</p></div>`;
}
A.ffFmt = d => {
  ff.m = +d.k;
  // Changement de formule : on garde le même produit dans la bonne taille (frites moyennes → grandes), sinon on le retire
  for (const slot of FF_SLOTS) {
    const i = ff.s[slot]; if (i == null) continue;
    const x = ffList(CHAINS[ff.c], slot)[i]; if (ffOk(slot, x)) continue;
    const alt = ffOpts(slot).find(o => o.x[0] === x[0]);
    if (alt) ff.s[slot] = alt.i; else delete ff.s[slot];
  }
  haptic(); refreshSheet();
};
A.ffPick = d => { ff.pick = d.k; refreshSheet(); };
A.ffBack = () => { ff.pick = null; refreshSheet(); };
A.ffSet = d => {
  const i = +d.i;
  if (i < 0) { delete ff.s[ff.pick]; if (ff.pick === 'sauce') delete ff.s.sauce2; } else ff.s[ff.pick] = i;
  ff.pick = null; haptic(); refreshSheet();
};
A.ffAdd = () => {
  const ch = CHAINS[ff.c], miss = FF_SLOTS.find(s => ffNeeded(s) && ff.s[s] == null);
  if (miss) { toast(t('ffMissing', t('ff_' + miss).toLowerCase())); return; }
  const xs = ffChosen(); if (!xs.length) { toast(t('ffEmpty')); return; }
  const tot = ffTotal(), fmt = ffCur() ? L(ffCur().name) : t('ffCarte');
  const item = { name: `${ch.name} · ${fmt} : ${xs.map(ffName).join(', ')}`, g: 0 };
  ['kcal', 'p', 'c', 'f', 'fib'].forEach(k => { item[k] = Math.round(tot[k] * 10) / 10; });
  (S.nutri.log[nDay] ||= []).push(item); save();
  closeSheet(); closeSheet(); render(); haptic(); toast(t('ffAdded'));
};

I.foodSearch = (d, el) => { fs.q = el.value; $('flist').innerHTML = foodList(); };
I.foodGrams = () => { const r = foodCalc(), el = $('fRes'); if (el) el.textContent = `${nf(r.kcal, 0)} kcal · ${macroTxt(r, ' g')}`; };
A.foodPick = d => { fs.sel = +d.k; refreshSheet(); };
A.foodBack = () => { fs.sel = null; fs.prod = null; fs.edit = null; refreshSheet(); };
A.foodPortion = d => { const el = $('fGrams'); if (!el) return; el.value = nf(+d.g); I.foodGrams(); haptic(); };
A.foodManual = () => { fs.manual = true; refreshSheet(); };
// Nom d'un aliment du journal dans la langue actuelle (les saisies manuelles gardent leur nom)
const foodName = x => (x.ref && L(FOODS.find(f => f.name.fr === x.ref)?.name)) || x.name;
const macroTxt = (x, u = '') => `${t('abP')} ${nf(x.p)}${u} · ${t('abC')} ${nf(x.c)}${u} · ${t('abF')} ${nf(x.f)}${u}`;
function foodItem(f, g) {
  const k = g / 100, r = v => Math.round(v * k * 10) / 10;
  return { name: L(f.name), ref: f.name.fr, g, kcal: r(f.kcal), p: r(f.p), c: r(f.c), f: r(f.f), fib: r(f.fib || 0) };
}
A.foodQuick = () => { fs.quick = true; refreshSheet(); setTimeout(() => $('qText')?.focus(), 350); };
A.quickParse = () => {
  fs.text = $('qText').value;
  fs.parsed = E.parseMeal(fs.text, FOODS, S.settings.lang);
  if (!fs.parsed.some(x => !x.miss)) toast(t('quickNone'));
  refreshSheet();
};
C.quickG = (d, el) => { const v = +pn(el.value); if (v > 0) fs.parsed[+d.k].g = Math.round(v); refreshSheet(); };
A.quickDel = d => { fs.parsed.splice(+d.k, 1); refreshSheet(); };
A.quickAdd = () => {
  const log = (S.nutri.log[nDay] ||= []);
  fs.parsed.filter(x => !x.miss).forEach(x => log.push(foodItem(FOODS[x.i], x.g)));
  save(); closeSheet(); render(); haptic();
};
A.foodAdd = () => {
  let item;
  if (fs.manual) {
    const name = $('mName').value.trim(); if (!name) { toast(t('nameRequired')); return; }
    item = { name, g: 0, kcal: +pn($('mKcal').value) || 0, p: +pn($('mP').value) || 0, c: +pn($('mC').value) || 0, f: +pn($('mF').value) || 0, fib: +pn($('mFib').value) || 0 };
  } else {
    item = foodCalc(); if (!item.g) { toast(t('enterValue')); return; }
    if (fs.prod && S.nutri.scanned?.[fs.prod.code]) S.nutri.scanned[fs.prod.code].ts = Date.now(); // en tête de la liste
  }
  ['kcal', 'p', 'c', 'f', 'fib'].forEach(k => { item[k] = Math.round(item[k] * 10) / 10; });
  (S.nutri.log[nDay] ||= []).push(item); save(); closeSheet(); render(); haptic();
};
// ---- Code-barres : scan (js/scan.js) puis valeurs d'Open Food Facts, gardées sur le téléphone ----
const SCAN_MAX = 300;
function keepProd(x) {
  const st = (S.nutri.scanned ||= {});
  st[x.code] = { code: x.code, name: x.name, brand: x.brand || '', kcal: x.kcal, p: x.p, c: x.c, f: x.f, fib: x.fib, serving: x.serving || null, pack: x.pack || null, src: x.src || 'me', ts: Date.now() };
  const ks = Object.keys(st);
  if (ks.length > SCAN_MAX) ks.sort((a, b) => (st[a].ts || 0) - (st[b].ts || 0)).slice(0, ks.length - SCAN_MAX).forEach(k => delete st[k]);
  save();
  return st[x.code];
}
A.prodPick = d => { const x = S.nutri.scanned?.[d.k]; if (!x) return; fs.prod = x; fs.sel = null; haptic(); refreshSheet(); };
A.prodEdit = () => { fs.edit = { ...fs.prod, note: '' }; fs.prod = null; refreshSheet(); };
function renderProdEdit() {
  const x = fs.edit, val = v => v == null ? '' : nf(v);
  let h = sheetHead(t('prodEdit'), `<button class="txt" data-a="foodBack">${t('cancel')}</button>`, `<button class="txt bold" data-a="prodSave">${t('save')}</button>`) + '<div class="sheet-body">';
  if (x.note) h += `<p class="foot note-top">${t(x.note === 'missing' ? 'scanMissing' : x.note === 'incomplete' ? 'scanIncomplete' : 'scanManual')}</p>`;
  h += `<div class="group top"><input class="cell-input" id="pName" placeholder="${t('foodName')}" value="${esc(x.name || '')}"><input class="cell-input" id="pBrand" placeholder="${t('prodBrand')}" value="${esc(x.brand || '')}"></div>`;
  h += sec(t('prodPer100')) + `<div class="group">${[['eKcal', 'kcal', 'kcal', x.kcal], ['eP', 'protein', 'g', x.p], ['eC', 'carbs', 'g', x.c], ['eF', 'fat', 'g', x.f], ['eFib', 'fiber', 'g', x.fib]].map(([idd, l, u, v]) => `<label class="frow"><span>${t(l)}</span><span><input class="num mono" id="${idd}" inputmode="decimal" placeholder="0" value="${val(v)}"> ${u}</span></label>`).join('')}</div>`;
  h += `<div class="group top"><label class="frow"><span>${t('prodServing')}</span><span><input class="num mono" id="eServ" inputmode="decimal" placeholder="–" value="${val(x.serving)}"> g</span></label></div>`;
  h += `<p class="foot">${t('prodEditFoot', x.code)}</p>`;
  if (S.nutri.scanned?.[x.code]) h += `<div class="pad top"><button class="btn-tinted danger-t" data-a="prodDel">${t('prodDelete')}</button></div>`;
  return h + '</div>';
}
A.prodSave = () => {
  const x = fs.edit, g = id => { const v = $(id).value.trim(); return v === '' ? null : +pn(v); };
  const name = $('pName').value.trim(); if (!name) { toast(t('nameRequired')); return; }
  const v = { kcal: g('eKcal'), p: g('eP'), c: g('eC'), f: g('eF'), fib: g('eFib'), serving: g('eServ') };
  if ([v.kcal, v.p, v.c, v.f].some(n => n != null && (isNaN(n) || n < 0))) { toast(t('enterValue')); return; }
  if (v.kcal == null && v.p != null && v.c != null && v.f != null) v.kcal = Math.round(4 * v.p + 4 * v.c + 9 * v.f + 2 * (v.fib || 0));
  if (v.kcal == null) { toast(t('prodNeedKcal')); return; }
  ['p', 'c', 'f'].forEach(k => { if (v[k] == null) v[k] = 0; });
  // Valeurs changées à la main : on le note (« saisies par toi »)
  const same = x.src === 'off' && ['kcal', 'p', 'c', 'f', 'fib'].every(k => (x[k] ?? null) === v[k]) && name === x.name;
  fs.prod = keepProd({ ...x, ...v, name, brand: $('pBrand').value.trim(), serving: v.serving > 0 ? v.serving : null, src: same ? 'off' : 'me' });
  fs.edit = null; haptic(); refreshSheet();
};
A.prodDel = async () => {
  const x = fs.edit;
  const ok = await ask(t('prodDelete'), x.name || x.code, [{ label: t('cancel'), value: false, style: 'cancel' }, { label: t('delete'), value: true, style: 'destructive' }]);
  if (!ok) return;
  delete S.nutri.scanned[x.code]; save();
  fs.edit = null; fs.prod = null; refreshSheet();
};

let scan = null; // { on, stream, started, busy, code }
const scanMsg = (m, warn = false) => { const el = $('scanMsg'); if (el) { el.textContent = m; el.classList.toggle('warn', warn); } };
const scanBtns = h => { const el = document.querySelector('.scan-btns'); if (el) el.innerHTML = h; };
const scanBtnsDefault = () => `<label class="btn-tinted" data-a="scanPhotoTap">${ic.photo}<span>${t('scanPhoto')}</span><input type="file" accept="image/*" capture="environment" data-c="scanPhoto" hidden></label><button class="btn-tinted" data-a="scanType">${ic.edit}<span>${t('scanType')}</span></button>`;
A.scanOpen = () => {
  scan = { on: true, stream: null, started: false, busy: false, code: null };
  SC.warmUp(); haptic();
  openSheet(() => `${sheetHead(t('scanTitle'), cancelBtn(), '')}<div class="sheet-body scan-body">
    <div class="scan-box"><video id="scanV" playsinline muted autoplay></video><div class="scan-frame"><i></i></div></div>
    <p class="scan-msg" id="scanMsg">${t('scanStarting')}</p>
    <div class="scan-btns">${scanBtnsDefault()}</div>
    <p class="foot">${t('scanFoot')}</p></div>`, { cls: 'sheet-half scan-sheet', after: scanStart, onClose: scanStop });
};
function scanStop() { if (scan) { scan.on = false; SC.stopCamera(scan.stream); } scan = null; }
async function scanStart(w) {
  if (!scan || scan.started) return;
  scan.started = true;
  const v = w.querySelector('#scanV'), me = scan;
  try {
    const st = await SC.startCamera(v);
    if (!me.on) { SC.stopCamera(st); return; }
    me.stream = st; scanMsg(t('scanAim')); scanLoop(v, me);
  } catch (e) {
    if (!me.on) return;
    w.querySelector('.scan-box')?.classList.add('off');
    scanMsg(t(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'scanDenied' : 'scanNoCam'), true);
  }
}
function scanLoop(v, me) {
  const tick = async () => {
    if (!me.on || !me.stream) return;
    if (!me.busy && v.readyState >= 2) {
      me.busy = true;
      try {
        const img = SC.grabFrame(v), code = img && await SC.decode(img);
        if (code && me.on && !me.code) { scanFound(code); return; }
      } catch (e) { if (!me.err) { me.err = true; scanMsg(t('scanDecErr'), true); } }
      me.busy = false;
    }
    setTimeout(tick, 120);
  };
  tick();
}
async function scanFound(code) {
  const me = scan; if (!me || !me.on) return;
  me.code = code; haptic();
  SC.stopCamera(me.stream); me.stream = null;
  document.querySelector('.scan-box')?.classList.add('hit');
  const known = S.nutri.scanned?.[code];
  if (known) { scanDone({ prod: known }); return; }
  scanMsg(t('scanSearching', code)); scanBtns('');
  const r = await SC.lookup(code);
  if (!me.on) return; // feuille fermée entre-temps
  if (r.status === 'ok' && SC.complete(r.product)) scanDone({ prod: keepProd(r.product) });
  else if (r.status === 'ok' || r.status === 'missing') scanDone({ edit: { ...(r.product || { code, name: '', brand: '', src: 'me' }), note: r.status === 'ok' ? 'incomplete' : 'missing' } });
  else {
    scanMsg(t(r.status === 'offline' ? 'scanOffline' : 'scanError'), true);
    scanBtns(`<button class="btn-tinted" data-a="scanRetry">${t('scanRetry')}</button><button class="btn-tinted" data-a="scanManual">${ic.edit}<span>${t('scanCopyLabel')}</span></button>`);
  }
}
function scanDone({ prod = null, edit = null }) {
  closeSheet();
  fs.sel = null; fs.manual = false; fs.quick = false;
  fs.prod = prod; fs.edit = edit;
  refreshSheet(); haptic();
}
A.scanRetry = () => { const code = scan?.code; if (!code) return; scan.code = null; scanFound(code); };
A.scanManual = () => { const code = scan?.code; if (code) scanDone({ edit: { code, name: '', brand: '', src: 'me', note: 'manual' } }); };
A.scanPhotoTap = () => { if (scan?.stream) { SC.stopCamera(scan.stream); scan.stream = null; document.querySelector('.scan-box')?.classList.add('off'); } };
C.scanPhoto = async (d, el) => {
  const file = el.files?.[0]; el.value = '';
  if (!file || !scan) return;
  scanMsg(t('scanReading'), false);
  try {
    const code = await SC.decode(file);
    if (code) scanFound(code); else scanMsg(t('scanPhotoMiss'), true);
  } catch (e) { scanMsg(t('scanDecErr'), true); }
};
A.scanType = async () => {
  const v = await askText(t('scanType'), { numeric: true, placeholder: t('scanCodePh') });
  if (v == null || !scan) return;
  const code = SC.toGtin(v.replace(/\D/g, ''));
  if (!code) { toast(t('scanBadCode')); return; }
  scanFound(code);
};

let cp;
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// Paramètres du calcul à partir du profil : l'âge vient de la date de naissance, donc il se met à jour tout seul
function macroParams(pr) {
  const age = E.ageFromBirth(pr.birth);
  if (age == null) return null;
  const fat = pr.fat || 'auto';
  return { ...pr, age, protPerKg: pr.prot ?? 'auto', ...(fat === 'auto' ? { fatMode: 'auto' } : fat[0] === 'p' ? { fatMode: 'pct', fatPct: +fat.slice(1) } : { fatPerKg: +fat.slice(1) }) };
}
const calcMacros = () => { const pa = macroParams(cp); return pa ? E.macros(pa) : null; };
// Objectifs affichés en Nutrition : recalculés à chaque ouverture (âge à jour), sinon les anciens objectifs enregistrés
function currentTargets() {
  const pr = S.nutri.profile, pa = pr && macroParams(pr);
  if (pa) { const r = E.macros(pa); return { kcal: r.kcal, p: r.p, c: r.c, f: r.f, fib: r.fib }; }
  const tg = S.nutri.targets;
  return tg ? { ...tg, fib: tg.fib ?? E.fiberTarget(tg.kcal) } : null;
}
const ACT = [1.2, 1.375, 1.55, 1.725, 1.9];
A.openCalc = () => {
  const old = S.nutri.profile || {};
  cp = { sex: 'm', birth: '', height: 178, weight: 72, activity: 1.55, goalPct: 0, prot: 'auto', fat: 'auto', ...old };
  if (old.protPerKg != null && old.prot == null) cp.prot = old.protPerKg;
  delete cp.protPerKg; delete cp.fatPerKg; delete cp.age;
  openSheet(() => {
    const r = calcMacros(), age = E.ageFromBirth(cp.birth);
    const opt = (arr, v, f) => arr.map(x => `<option value="${x}"${String(v) === String(x) ? ' selected' : ''}>${f(x)}</option>`).join('');
    let h = sheetHead(t('macroCalc'), cancelBtn()) + '<div class="sheet-body">';
    h += `<div class="pad top"><div class="seg">${['m', 'f'].map(s => `<button class="${cp.sex === s ? 'on' : ''}" data-a="calcSex" data-k="${s}">${t(s === 'm' ? 'male' : 'female')}</button>`).join('')}</div></div>`;
    h += `<div class="group top">
      <label class="frow"><span>${t('birthDate')}</span><input class="num mono date-in" inputmode="numeric" autocomplete="bday" maxlength="10" placeholder="${t('birthPh')}" value="${esc(isoToDmy(cp.birth))}" data-in="birthIn" data-c="calcBirth"></label>
      ${age != null ? `<div class="frow"><span class="muted">${t('ageAuto')}</span><span class="mono muted">${age} ${t('years')}</span></div>` : ''}
      <label class="frow"><span>${t('height')}</span><span><input class="num mono" inputmode="numeric" value="${cp.height}" data-c="calc" data-f="height"> cm</span></label>
      <label class="frow"><span>${t('weight')}</span><span><input class="num mono" inputmode="decimal" value="${nf(cp.weight)}" data-c="calc" data-f="weight"> kg</span></label>
      <label class="frow"><span>${t('goal')}</span><select class="plain" data-c="calc" data-f="goalPct">${opt([-20, -15, -10, 0, 5, 10, 15], cp.goalPct, x => x < 0 ? t('cut', x) : x > 0 ? t('bulk', '+' + x) : t('maintain'))}</select></label></div>`;
    h += sec(t('activity')) + `<div class="group">${ACT.map(a => { const k = String(a).replace('.', '_'); return `<button class="row act-row" data-a="calcAct" data-k="${a}" aria-pressed="${cp.activity === a}"><div class="row-main"><div class="row-title">${t('actN_' + k)}</div><div class="row-sub wrap">${t('actD_' + k)}</div></div><span class="act-check${cp.activity === a ? ' on' : ''}">${cp.activity === a ? ic.check : ''}</span></button>`; }).join('')}</div><p class="foot">${t('actFoot')}</p>`;
    h += sec(t('macroSplit')) + `<div class="group">
      <label class="frow"><span>${t('protein')}</span><select class="plain" data-c="calcProt">${opt(['auto', 1.4, 1.6, 1.8, 2, 2.2, 2.4], cp.prot, x => x === 'auto' ? t('autoProt', nf(E.autoProt(cp.goalPct))) : nf(x) + ' g/kg')}</select></label>
      <label class="frow"><span>${t('fat')}</span><select class="plain" data-c="calcFat">${opt(['auto', 'k0.6', 'k0.7', 'k0.8', 'k0.9', 'k1', 'k1.1', 'k1.2', 'p20', 'p25', 'p30', 'p35'], cp.fat, v => v === 'auto' ? t('autoFat') : v[0] === 'k' ? nf(+v.slice(1)) + ' g/kg' : t('fatPct', v.slice(1)))}</select></label></div><p class="foot">${t('autoFoot')}</p>`;
    if (!r) h += `<div class="empty center top">${t('needBirth')}</div>`;
    else h += sec(t('results')) + `<div class="group">${row({ title: t('bmr'), right: `<span class="mono">${nf(r.bmr, 0)} kcal</span>` })}${row({ title: t('tdee'), right: `<span class="mono">${nf(r.tdee, 0)} kcal</span>` })}${row({ title: `<b>${t('targetKcal')}</b>`, right: `<b class="mono acc">${nf(r.kcal, 0)} kcal</b>` })}${row({ title: t('protein'), right: `<span class="mono">${r.p} g</span>` })}${row({ title: t('carbs'), right: `<span class="mono">${r.c} g</span>` })}${row({ title: t('fat'), right: `<span class="mono">${r.f} g</span>` })}${row({ title: t('fiber'), right: `<span class="mono">${r.fib} g</span>` })}</div><p class="foot">${t('fibFoot')}</p>`;
    h += `<p class="foot">${t('calcFoot')}</p><div class="pad"><button class="btn-primary" data-a="useTargets"${r ? '' : ' disabled'}>${t('useTargets')}</button></div>`;
    return h + '</div>';
  });
};
A.calcSex = d => { cp.sex = d.k; refreshSheet(); };
A.calcAct = d => { cp.activity = +d.k; haptic(); refreshSheet(); };
C.calc = (d, el) => { const v = pn(el.value); if (v !== '' && v > 0 || d.f === 'goalPct') cp[d.f] = +el.value.replace(',', '.'); refreshSheet(); };
// Date de naissance tapée au clavier : « 15062008 » devient « 15/06/2008 »
const isoToDmy = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
function dmyToIso(v) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v || ''); if (!m) return null;
  const [d, mo, y] = [+m[1], +m[2], +m[3]], dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`, age = E.ageFromBirth(iso);
  return age != null && age >= 5 && age <= 110 ? iso : null;
}
I.birthIn = (d, el) => {
  const v = el.value.replace(/\D/g, '').slice(0, 8);
  el.value = v.length > 4 ? `${v.slice(0, 2)}/${v.slice(2, 4)}/${v.slice(4)}` : v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v;
  if (v.length === 8) el.blur();
};
C.calcBirth = (d, el) => {
  if (!el.value.trim()) { cp.birth = ''; refreshSheet(); return; }
  const iso = dmyToIso(el.value);
  if (!iso) { toast(t('birthInvalid')); return; }
  cp.birth = iso; refreshSheet();
};
C.calcProt = (d, el) => { cp.prot = el.value === 'auto' ? 'auto' : +el.value; refreshSheet(); };
C.calcFat = (d, el) => { cp.fat = el.value; refreshSheet(); };
A.useTargets = () => { const r = calcMacros(); if (!r) { toast(t('needBirth')); return; } S.nutri.profile = { ...cp }; S.nutri.targets = { kcal: r.kcal, p: r.p, c: r.c, f: r.f, fib: r.fib }; save(); closeSheet(); render(); haptic(); toast(t('targetsSaved')); };

// ================= Comparer deux séances (depuis l'historique) =================
let cmp = { a: null, b: null };
const sameType = (w, x) => x.id !== w.id && (w.dayId ? x.dayId === w.dayId : norm(x.name) === norm(w.name));
const shares = (w, x) => x.id !== w.id && x.exercises.some(e => w.exercises.some(f => f.exId === e.exId));
A.cmpOpen = d => {
  const w = S.workouts.find(x => x.id === d.id); if (!w) return;
  const older = [...S.workouts].sort((a, b) => b.start - a.start).filter(x => x.start < w.start);
  const partner = older.find(x => sameType(w, x)) || older.find(x => shares(w, x));
  cmp = { a: partner?.id || null, b: w.id };
  if (partner) openSheet(renderCmp); else openCmpPick();
};
function openCmpPick() {
  openSheet(() => {
    const w = S.workouts.find(x => x.id === cmp.b);
    const list = [...S.workouts].filter(x => x.id !== w.id).sort((a, b) => (sameType(w, b) - sameType(w, a)) || (shares(w, b) - shares(w, a)) || (b.start - a.start));
    let h = sheetHead(t('compareWith'), cancelBtn()) + '<div class="sheet-body">';
    h += list.length ? `<div class="group top">${list.map(x => row({ title: esc(x.name), sub: dStr(x.start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (sameType(w, x) ? ' · ' + t('sameType') : ''), right: `<span class="mono">${nf(E.volume(x), 0)} kg</span>`, a: 'cmpPick', data: { id: x.id }, chev: true })).join('')}</div>` : `<div class="empty center">${t('noOtherWorkout')}</div>`;
    return h + '</div>';
  });
}
A.cmpChange = () => openCmpPick();
A.cmpPick = d => {
  cmp.a = d.id; closeSheet();
  const i = sheets.findIndex(sh => sh.render === renderCmp);
  if (i >= 0) refreshSheet(i); else setTimeout(() => openSheet(renderCmp), 60);
};
const delta = (a, b, fmt, pct = false) => {
  const dv = b - a;
  if (Math.abs(dv) < 0.05) return `<span class="dlt">=</span>`;
  const txt = pct && a > 0 ? (dv > 0 ? '+' : '−') + nf(Math.abs(100 * dv / a), 0) + ' %' : (dv > 0 ? '+' : '−') + fmt(Math.abs(dv));
  return `<span class="dlt ${dv > 0 ? 'up' : 'down'}">${txt}</span>`;
};
function renderCmp() {
  const wa = S.workouts.find(x => x.id === cmp.a), wb = S.workouts.find(x => x.id === cmp.b);
  let h = sheetHead(t('comparison'), `<button class="txt" data-a="cmpChange">${t('change')}</button>`, doneBtn()) + '<div class="sheet-body">';
  if (!wa || !wb) return h + `<div class="empty center">${t('noOtherWorkout')}</div></div>`;
  const c = E.compareWorkouts(wa, wb), dd = w => dStr(w.start, { weekday: 'short', day: 'numeric', month: 'short' });
  const set = x => x ? `<span class="mono">${nf(x.w)}×${x.r}</span>` : '<span class="muted">–</span>';
  h += `<div class="cmp-grid cmp-top"><span></span><span><b>${esc(dd(c.a))}</b><small>${esc(c.a.name)}</small></span><span><b>${esc(dd(c.b))}</b><small>${esc(c.b.name)}</small></span></div>`;
  h += `<div class="group">${[[t('duration'), c.durA, c.durB, v => dur(v), x => dur(x)], [t('volume'), c.volA, c.volB, v => nf(v, 0) + ' kg', null, true], [t('sets'), c.setsA, c.setsB, v => nf(v, 0), null]]
    .map(([l, a, b, f, fd, pct]) => `<div class="cmp-grid row-like"><span>${l}</span><span class="mono">${f(a)}</span><span class="mono">${f(b)} ${l === t('duration') ? '' : delta(a, b, fd || f, pct)}</span></div>`).join('')}</div>`;
  c.exercises.forEach(x => {
    h += sec(exName(x.exId)) + '<div class="group">';
    const n = Math.max(x.a.length, x.b.length);
    for (let k = 0; k < n; k++) h += `<div class="cmp-grid row-like"><span class="muted">${k + 1}</span><span>${set(x.a[k])}</span><span>${set(x.b[k])}</span></div>`;
    if (x.a.length && x.b.length) {
      const e1 = !noRecords(x.exId) && x.e1A && x.e1B;
      h += `<div class="cmp-grid row-like cmp-sum"><span>${t(e1 ? 'e1rmShort' : 'volume')}</span><span class="mono">${e1 ? nf(x.e1A) : nf(x.volA, 0)} kg</span><span class="mono">${e1 ? nf(x.e1B) : nf(x.volB, 0)} kg ${e1 ? delta(x.e1A, x.e1B, v => nf(v) + ' kg') : delta(x.volA, x.volB, v => nf(v, 0) + ' kg', true)}</span></div>`;
    } else h += `<div class="row"><div class="row-sub">${t(x.a.length ? 'onlyOld' : 'onlyNew')}</div></div>`;
    h += '</div>';
  });
  h += `<p class="foot">${t('cmpFoot')}</p>`;
  return h + '</div>';
}

// ================= Bilan de la semaine =================
let recWk = 0;
A.openRecap = d => {
  const cur = E.weekStart(Date.now());
  recWk = d.w ? +d.w : (S.workouts.some(w => E.weekStart(w.start) === cur) ? cur : E.shiftWeek(cur, -1));
  markRecap();
  openSheet(renderRecap, { onClose: render });
};
const markRecap = () => { if (recWk === lastWeekStart() && (S.recapSeen || 0) < recWk) { S.recapSeen = recWk; save(); } };
A.recMove = d => { const n = E.shiftWeek(recWk, +d.k); if (n > E.weekStart(Date.now())) return; recWk = n; markRecap(); refreshSheet(); };
function renderRecap() {
  const r = E.weekRecap(S.workouts, exById, recWk), we = E.shiftWeek(recWk, 1) - 1, cur = E.weekStart(Date.now());
  const lab = recWk === cur ? t('thisWeekLabel') : `${dStr(recWk, { day: 'numeric', month: 'short' })} – ${dStr(we, { day: 'numeric', month: 'short' })}`;
  let h = sheetHead(t('weekRecap'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="day-nav wk"><button class="icon-btn sm acc" data-a="recMove" data-k="-1" aria-label="${t('prevWeek')}">${ic.left}</button><span>${esc(lab)}</span><button class="icon-btn sm acc" data-a="recMove" data-k="1"${recWk >= cur ? ' disabled' : ''} aria-label="${t('nextWeek')}">${ic.chev}</button></div>`;
  if (!r.count) return h + `<div class="group"><div class="empty">${t('noWorkoutWeek')}</div></div></div>`;
  h += `<div class="stats">${stat(r.count, t('workoutsLbl'))}${stat(dur(r.duration), t('totalTime'))}${stat(nf(r.volume, 0) + ' kg', t('volume'))}</div>`;
  if (r.prevCount) {
    const dv = r.prevVolume ? Math.round(100 * (r.volume - r.prevVolume) / r.prevVolume) : 0;
    h += `<p class="foot">${tn('vsPrevWeek', r.prevCount, (dv > 0 ? '+' : dv < 0 ? '−' : '') + Math.abs(dv) + ' %')}</p>`;
  }
  h += sec(t('workoutsLbl')) + `<div class="group">${r.workouts.map(w => row({ title: esc(w.name), sub: dStr(w.start, { weekday: 'long', day: 'numeric' }) + ' · ' + dur(w.end - w.start), right: `<span class="mono">${nf(E.volume(w), 0)} kg</span>`, a: 'openWorkout', data: { id: w.id }, chev: true })).join('')}</div>`;
  h += sec(t('recordsBeaten'));
  h += r.prs.length ? `<div class="group">${r.prs.map(p => row({ title: `<span class="pr">${ic.trophy}</span>${esc(exName(p.exId))}`, right: `<span class="mono">${nf(p.e1rm)} kg</span> ${delta(p.prev, p.e1rm, v => nf(v) + ' kg')}` })).join('')}</div><p class="foot">${t('e1rmNote')}</p>` : `<div class="group"><div class="empty">${t('noRecordWeek')}</div></div>`;
  const mk = Object.keys(MUSCLES).filter(k => r.muscles[k] > 0).sort((a, b) => r.muscles[b] - r.muscles[a]);
  if (mk.length) {
    const mx = Math.max(20, ...mk.map(k => r.muscles[k]));
    h += sec(t('setsPerMuscleWeek')) + `<div class="group">${mk.map(k => `<div class="mrow"><span class="mrow-n">${esc(L(MUSCLES[k]))}</span><span class="mrow-t"><span class="mrow-f h${heatLvl(r.muscles[k])}" style="width:${100 * r.muscles[k] / mx}%"></span></span><span class="mono mrow-v">${fmtSets(r.muscles[k])}</span></div>`).join('')}</div><p class="foot">${t('recapMuscleFoot')}</p>`;
  }
  // Poids du corps : dernière mesure de la semaine comparée à la précédente
  const bw = [...S.body].filter(b => b.w).sort((a, b) => a.ts - b.ts), inB = bw.filter(b => b.ts >= recWk && b.ts <= we);
  if (inB.length) {
    const last = inB.at(-1), prev = bw.filter(b => b.ts < inB[0].ts).at(-1) || (inB.length > 1 ? inB[0] : null);
    h += sec(t('body')) + `<div class="group">${row({ title: t('weight'), right: `<span class="mono">${nf(last.w)} kg</span>${prev ? ' ' + `<span class="dlt flat">${(last.w - prev.w > 0 ? '+' : last.w - prev.w < 0 ? '−' : '')}${nf(Math.abs(last.w - prev.w))} kg</span>` : ''}` })}</div>`;
  }
  // Nutrition : moyenne des jours notés
  const days = [];
  for (let k = 0; k < 7; k++) { const l = S.nutri.log[dayKey(recWk + k * 864e5 + 3600e3)]; if (l && l.length) days.push(l); }
  if (days.length) {
    const avg = f => days.reduce((a, l) => a + l.reduce((b, x) => b + (+x[f] || 0), 0), 0) / days.length, tg = currentTargets();
    h += sec(t('tabNutrition')) + `<div class="group">${row({ title: t('avgKcal'), sub: tn('daysLogged', days.length), right: `<span class="mono">${nf(avg('kcal'), 0)}${tg ? ' / ' + nf(tg.kcal, 0) : ''} kcal</span>` })}${row({ title: t('avgProt'), right: `<span class="mono">${nf(avg('p'), 0)}${tg ? ' / ' + nf(tg.p, 0) : ''} g</span>` })}</div>`;
  }
  return h + '</div>';
}

// ================= Photos de progression =================
let PHOTOS = [];
const POSES = ['front', 'side', 'back'];
const phUrl = p => p.url ||= URL.createObjectURL(p.blob);
const sortPh = () => PHOTOS.sort((a, b) => a.ts - b.ts);
let phs = { pose: '', cmp: false, sel: [] };
const bwNear = ts => { const l = S.body.filter(b => b.w && Math.abs(b.ts - ts) <= 7 * 864e5).sort((a, b) => Math.abs(a.ts - ts) - Math.abs(b.ts - ts)); return l[0]?.w || null; };
A.openPhotos = () => { phs = { pose: '', cmp: false, sel: [] }; openSheet(renderPhotos, { onClose: render }); };
function renderPhotos() {
  const list = PHOTOS.filter(p => !phs.pose || p.pose === phs.pose).slice().reverse();
  let h = sheetHead(t('photos'), PHOTOS.length >= 2 ? `<button class="txt" data-a="phCmpMode">${phs.cmp ? t('cancel') : t('compare')}</button>` : '', doneBtn()) + '<div class="sheet-body">';
  if (PHOTOS.length) h += `<div class="chips top">${[['', t('allPoses')], ...POSES.map(k => [k, t('pose_' + k)])].map(([k, l]) => `<button class="chip${phs.pose === k ? ' on' : ''}" data-a="phPose" data-k="${k}">${l}</button>`).join('')}</div>`;
  if (phs.cmp) h += `<p class="foot acc">${t('pickTwo')}</p>`;
  h += list.length ? `<div class="ph-grid">${list.map(p => { const k = phs.sel.indexOf(p.id); return `<button class="ph${k >= 0 ? ' on' : ''}" data-a="phTap" data-id="${p.id}"><img src="${phUrl(p)}" alt="" loading="lazy" decoding="async"><span class="ph-d">${dStr(p.ts, { day: 'numeric', month: 'short', year: '2-digit' })}</span>${k >= 0 ? `<span class="ph-k">${k + 1}</span>` : ''}</button>`; }).join('')}</div>`
    : `<div class="group top"><div class="empty">${PHOTOS.length ? t('noPhotoPose') : t('noPhoto')}</div></div>`;
  if (!phs.cmp) h += `<div class="pad top"><label class="btn-primary">${ic.photo}<span>${t('addPhoto')}</span><input type="file" accept="image/*" data-c="phFile" hidden></label></div>`;
  h += `<p class="foot">${t('photosFoot')}</p>`;
  return h + '</div>';
}
const phRefresh = () => { const i = sheets.findIndex(sh => sh.render === renderPhotos); if (i >= 0) refreshSheet(i); };
A.phPose = d => { phs.pose = d.k; refreshSheet(); };
A.phCmpMode = () => { phs.cmp = !phs.cmp; phs.sel = []; refreshSheet(); };
C.phFile = async (d, el) => {
  const f = el.files[0]; el.value = '';
  if (!f) return;
  const pose = await menu(t('whichPose'), POSES.map(k => ({ label: t('pose_' + k), value: k })));
  if (!pose) return;
  try {
    const blob = await PH.shrink(f);
    const p = { id: uid(), ts: Date.now(), pose, blob };
    await PH.put(p); PHOTOS.push(p); sortPh();
    phs.pose = ''; phRefresh(); haptic(); toast(t('photoAdded'));
  } catch (e) { toast(t('photoError')); }
};
A.phTap = d => {
  if (phs.cmp) {
    const k = phs.sel.indexOf(d.id);
    if (k >= 0) phs.sel.splice(k, 1); else if (phs.sel.length < 2) phs.sel.push(d.id);
    haptic();
    if (phs.sel.length === 2) { const ids = [...phs.sel]; phs.cmp = false; phs.sel = []; refreshSheet(); openPhCmp(ids); }
    else refreshSheet();
    return;
  }
  openSheet(() => renderPhoto(d.id));
};
function renderPhoto(id) {
  const p = PHOTOS.find(x => x.id === id); if (!p) return sheetHead('', '', doneBtn());
  const w = bwNear(p.ts);
  let h = sheetHead(dStr(p.ts, { day: 'numeric', month: 'long', year: 'numeric' }), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="ph-big"><img src="${phUrl(p)}" alt=""></div>`;
  h += `<div class="group top"><label class="frow"><span>${t('date')}</span><input class="plain-date" type="date" value="${dayKey(p.ts)}" max="${dayKey(Date.now())}" data-c="phDate" data-id="${id}"></label>
    <label class="frow"><span>${t('pose')}</span><select class="plain" data-c="phSetPose" data-id="${id}">${POSES.map(k => `<option value="${k}"${p.pose === k ? ' selected' : ''}>${t('pose_' + k)}</option>`).join('')}</select></label>
    ${w ? row({ title: t('weightThatDay'), right: `<span class="mono">${nf(w)} kg</span>` }) : ''}</div>`;
  if (PHOTOS.length >= 2) h += `<div class="group top">${row({ title: `<span class="row-ic acc">${ic.compare}</span><span class="acc">${t('compareWithFirst')}</span>`, a: 'phCmpFirst', data: { id }, chev: true })}</div>`;
  h += `<div class="group top">${row({ title: `<span class="danger">${t('deletePhoto')}</span>`, a: 'phDel', data: { id } })}</div>`;
  return h + '</div>';
}
C.phDate = async (d, el) => {
  const p = PHOTOS.find(x => x.id === d.id); if (!p || !el.value) return;
  const nt = keyToTs(el.value) + 12 * 3600e3; if (nt > Date.now() + 864e5) return;
  p.ts = nt; await PH.put(p); sortPh(); refreshSheet(); phRefresh();
};
C.phSetPose = async (d, el) => { const p = PHOTOS.find(x => x.id === d.id); if (!p) return; p.pose = el.value; await PH.put(p); phRefresh(); };
A.phCmpFirst = d => {
  const p = PHOTOS.find(x => x.id === d.id), same = PHOTOS.filter(x => x.pose === p.pose && x.id !== p.id);
  const other = (same.length ? same : PHOTOS.filter(x => x.id !== p.id))[0];
  if (other) openPhCmp([other.id, p.id]);
};
A.phDel = async d => {
  const v = await ask(t('deletePhoto'), t('deletePhotoMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (!v) return;
  const p = PHOTOS.find(x => x.id === d.id);
  try { await PH.del(d.id); } catch (e) { toast(t('photoError')); return; }
  if (p?.url) URL.revokeObjectURL(p.url);
  PHOTOS = PHOTOS.filter(x => x.id !== d.id); closeSheet(); phRefresh();
};
function openPhCmp(ids) {
  openSheet(() => {
    const [a, b] = ids.map(id => PHOTOS.find(x => x.id === id)).filter(Boolean).sort((x, y) => x.ts - y.ts);
    let h = sheetHead(t('compare'), '', doneBtn()) + '<div class="sheet-body">';
    if (!a || !b) return h + '</div>';
    const wa = bwNear(a.ts), wb = bwNear(b.ts), days = Math.round((b.ts - a.ts) / 864e5);
    const col = (p, w) => `<figure><div class="ph-frame"><img src="${phUrl(p)}" alt=""></div><figcaption><b>${dStr(p.ts, { day: 'numeric', month: 'short', year: 'numeric' })}</b>${w ? `<span class="mono">${nf(w)} kg</span>` : ''}</figcaption></figure>`;
    h += `<div class="ph-cmp">${col(a, wa)}${col(b, wb)}</div>`;
    h += `<div class="group top">${row({ title: t('gap'), right: tn('nDays2', days) })}${wa && wb ? row({ title: t('weight'), right: `<span class="dlt flat">${wb - wa > 0 ? '+' : wb - wa < 0 ? '−' : ''}${nf(Math.abs(wb - wa))} kg</span>` }) : ''}</div>`;
    if (a.pose !== b.pose) h += `<p class="foot">${t('diffPose')}</p>`;
    return h + '</div>';
  });
}
PH.all().then(l => { PHOTOS = l || []; sortPh(); if (tab === 'progress' && !sheets.length) render(); }).catch(() => {});

// ================= Réglages =================
A.settings = () => openSheet(() => {
  const st = S.settings;
  const custom = !ACCENTS.some(a => a[0] === st.accent);
  const seg = (action, cur, opts) => `<div class="seg">${opts.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-a="${action}" data-k="${k}">${l}</button>`).join('')}</div>`;
  let h = sheetHead(t('settings'), '', doneBtn()) + '<div class="sheet-body">';
  h += sec(t('appearance')) + `<div class="group"><div class="frow col-f"><span>${t('theme')}</span>${seg('setTheme', st.theme, [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]])}</div>
    <div class="frow col-f"><span>${t('accent')}</span><div class="swatches">${ACCENTS.map(([c, l]) => `<button class="sw${st.accent === c ? ' on' : ''}" style="--sw:${c}" data-a="setAccent" data-k="${c}" aria-label="${t(l)}">${st.accent === c ? ic.check : ''}</button>`).join('')}<button class="sw sw-custom${custom ? ' on' : ''}" style="--sw:${custom ? st.accent : '#888'}" data-a="pickColor" data-k="accent" aria-label="${t('accCustom')}">${custom ? ic.check : ic.plus}</button></div><span class="muted small">${t(ACCENTS.find(a => a[0] === st.accent)?.[1] || 'accCustom')}</span></div>
    <div class="frow col-f"><span>${t('preview')}</span><div class="preview"><button class="btn-primary sm">${t('validateSet')}</button><span class="check on">${ic.check}</span><span class="tag acc">${t('superset')}</span></div></div>
    </div>`;
  const ic2 = st.iconColor || 'match', iCustom = ic2 !== 'match' && !ICONS.some(a => a[0] === ic2);
  h += sec(t('appIcon')) + `<div class="group"><div class="frow icon-row"><img class="app-ic" src="${iconHref()}" alt=""><div class="seg">${[['match', t('iconMatch')], ['own', t('iconOwn')]].map(([k, l]) => `<button class="${(ic2 === 'match') === (k === 'match') ? 'on' : ''}" data-a="setIconMode" data-k="${k}">${l}</button>`).join('')}</div></div>
    ${ic2 !== 'match' ? `<div class="frow col-f"><div class="swatches">${ICONS.map(([c, l]) => `<button class="sw${ic2 === c ? ' on' : ''}${c === '#FFFFFF' ? ' sw-light' : ''}" style="--sw:${c}" data-a="setIconColor" data-k="${c}" aria-label="${t(l)}">${ic2 === c ? ic.check : ''}</button>`).join('')}<button class="sw sw-custom${iCustom ? ' on' : ''}" style="--sw:${iCustom ? ic2 : '#888'}" data-a="pickColor" data-k="iconColor" aria-label="${t('accCustom')}">${iCustom ? ic.check : ic.plus}</button></div></div>` : ''}</div><div class="group top">${row({ title: `<span class="acc">${t('iconHome')}</span>`, a: 'iconHelp', chev: true })}</div><p class="foot">${t('iconFoot2')}</p>`;
  h += sec(t('language')) + `<div class="group"><div class="frow">${seg('setLang', st.lang, [['fr', 'Français'], ['en', 'English'], ['it', 'Italiano']])}</div></div>`;
  const fixed = st.rest !== 'auto';
  h += sec(t('timer')) + `<div class="group"><label class="frow"><span>${t('defaultRest')}</span><input type="checkbox" switch class="switch" data-c="setRestOn"${fixed ? ' checked' : ''}></label>
    ${fixed ? `<label class="frow"><span>${t('restDuration')}</span><select class="plain mono" data-c="setRest">${restOptions(st.rest)}</select></label>` : ''}</div><p class="foot">${t('restFoot')}</p>
    <div class="group top"><label class="frow"><span>${t('sound')}</span><input type="checkbox" switch class="switch" data-c="setSound"${st.sound ? ' checked' : ''}></label>
    <label class="frow"><span>${t('timerVib')}</span><input type="checkbox" switch class="switch" data-c="setTimerVib"${st.timerVib !== false ? ' checked' : ''}></label>
    <label class="frow"><span>${t('awake')}</span><input type="checkbox" switch class="switch" data-c="setAwake"${st.awake !== false ? ' checked' : ''}></label></div><p class="foot">${t('timerFoot')}</p>`;
  h += sec(t('workoutSec')) + `<div class="group"><label class="frow"><span>${t('warmupSetting')}</span><input type="checkbox" switch class="switch" data-c="setWarmup"${st.warmup !== false ? ' checked' : ''}></label>
    <label class="frow"><span>${t('vibration')}</span><input type="checkbox" switch class="switch" data-c="setVib"${st.vibrate !== false ? ' checked' : ''}></label></div><p class="foot">${t('warmupFoot')}</p>`;
  h += sec(t('units')) + `<div class="group">${row({ title: t('weightUnit'), right: 'kg' })}</div>`;
  // Bêta (v1.16) : désactivé de base ; désactivé = rien ne change
  h += sec(t('betaSec')) + `<div class="group"><label class="frow"><span>${t('betaMode')}</span><input type="checkbox" switch class="switch" data-c="setBeta"${st.beta ? ' checked' : ''}></label></div><p class="foot">${t('betaFoot')}</p>`;
  if (st.beta) {
    h += `<div class="group top"><label class="frow"><span>${t(hasIsland() ? 'liveIsland' : 'liveLock')}</span><input type="checkbox" switch class="switch" data-c="setLiveRest"${st.liveRest ? ' checked' : ''}></label>`;
    if (st.liveRest) h += `<label class="frow"><span>${t('liveMix')}</span><input type="checkbox" switch class="switch" data-c="setLiveMix"${st.liveMix !== false ? ' checked' : ''}></label>`;
    if (canNotif()) h += `<label class="frow"><span>${t('restNotif')}</span><input type="checkbox" switch class="switch" data-c="setRestNotif"${st.restNotif && Notification.permission === 'granted' ? ' checked' : ''}></label>`;
    h += `</div><p class="foot">${t(hasIsland() ? 'liveFootIsland' : 'liveFootLock')}</p>`;
    if (!canNotif()) h += `<p class="foot">${t('notifNeedHome')}</p>`;
  }
  h += sec(t('data')) + `<div class="group">${row({ title: `<span class="acc">${t('export')}</span>`, sub: S.lastBackup ? t('lastBackup', dStr(S.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' })) : t('neverBackedUp'), a: 'exportData' })}<label class="row"><div class="row-main"><div class="row-title acc">${t('import')}</div></div><input type="file" accept="application/json,.json" data-c="importFile" hidden></label></div><p class="foot">${t('dataFoot', S.workouts.length)}</p><p class="foot">${t('backupFoot')}</p>`;
  h += sec(t('about')) + `<div class="group">${row({ title: 'Raptor Gym', right: '1.16' })}${row({ title: `<span class="acc">${t('seeWelcome')}</span>`, a: 'welcomeOpen' })}</div><p class="foot">${t('aboutFoot')}</p><p class="foot">${t('credits')}</p>`;
  return h + '</div>';
});
// Changer l'icône de l'écran d'accueil : iOS la fige à l'ajout, donc on guide pas à pas (sans perdre les données)
const inApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
A.iconHelp = () => openSheet(() => {
  const pre = ICONS.find(a => a[0] === iconColor());
  let h = sheetHead(t('iconHome'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="frow icon-row top"><img class="app-ic" src="${iconHref()}" alt=""><span class="muted small">${pre ? esc(t(pre[1])) : t('accCustom')}</span></div>`;
  if (!pre) return h + `<p class="foot top">${t('iconCustomNo')}</p></div>`;
  if (!inApp()) return h + `<p class="foot top">${t('iconInSafari')}</p></div>`;
  const step = (n, title, sub, btn = '') => `<div class="row step"><span class="step-n">${n}</span><div class="row-main"><div class="row-title">${title}</div><div class="row-sub wrap">${sub}</div>${btn}</div></div>`;
  h += `<div class="group top">
    ${step(1, t('icS1'), t('icS1d'), `<button class="btn-tinted sm" data-a="exportData">${ic.save}<span>${t('backupNow')}</span></button>`)}
    ${step(2, t('icS2'), t('icS2d'), `<button class="btn-tinted sm" data-a="iconLink" data-k="${pre[2]}">${ic.copy}<span>${t('copyLink')}</span></button>`)}
    ${step(3, t('icS3'), t('icS3d'))}
    ${step(4, t('icS4'), t('icS4d'))}
    ${step(5, t('icS5'), t('icS5d'))}</div><p class="foot">${t('iconWhy')}</p>`;
  return h + '</div>';
});
A.iconLink = async d => {
  const url = appUrl() + '?icon=' + d.k;
  try { await navigator.clipboard.writeText(url); toast(t('linkCopied')); } catch (e) { shareText(url); }
};
A.setTheme = d => { S.settings.theme = d.k; save(); applyTheme(); refreshSheet(); };
A.setAccent = d => { S.settings.accent = d.k; save(); applyTheme(); haptic(); refreshSheet(); };
A.setLang = d => { S.settings.lang = d.k; save(); renderAll(); };
A.setIconMode = d => { S.settings.iconColor = d.k === 'match' ? 'match' : S.settings.accent; save(); applyTheme(); refreshSheet(); };
A.setIconColor = d => { S.settings.iconColor = d.k; save(); applyTheme(); haptic(); refreshSheet(); };
// Sélecteur de couleur maison : celui d'iOS (<input type="color">) se fermait au premier appui et imposait la pipette.
// Ici tout bouge en direct sous le doigt ; rien n'est enregistré avant « OK ».
const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgb2hex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
function hsl2rgb(h, s, l) { const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return [0, 8, 4].map(n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))); }
function rgb2hsl(c) {
  const [r, g, b] = c.map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}
// Grille 12 × 10 comme sur iPhone : une ligne de gris, puis 12 teintes du foncé au pastel
const CP_GRID = (() => {
  const g = [], hues = [195, 215, 240, 268, 295, 330, 0, 18, 36, 50, 62, 95];
  for (let c = 0; c < 12; c++) g.push(rgb2hex(Array(3).fill(255 * (1 - c / 11))));
  for (let r = 0; r < 9; r++) hues.forEach(h => g.push(rgb2hex(hsl2rgb(h, 1, 0.14 + r * 0.095))));
  return g;
})();
let cpMode = 'spectrum';
A.pickColor = d => {
  const cp = { key: d.k, rgb: hex2rgb(d.k === 'accent' ? S.settings.accent : iconColor()) };
  const tabs = [['grid', 'cpGrid'], ['spectrum', 'cpSpectrum'], ['sliders', 'cpSliders']];
  openSheet(() => {
    let h = sheetHead(t('colors'), `<button class="icon-btn glass cp-x" data-a="closeSheet" aria-label="${t('cancel')}">${ic.x}</button>`, `<button class="icon-btn cp-ok" data-a="cpOk" aria-label="${t('ok')}">${ic.check}</button>`) + '<div class="sheet-body cp">';
    h += `<div class="seg cp-seg" style="--i:${tabs.findIndex(x => x[0] === cpMode)}"><span class="cp-lens" aria-hidden="true"></span>${tabs.map(([k, l]) => `<button class="${cpMode === k ? 'on' : ''}" data-a="cpMode" data-k="${k}">${t(l)}</button>`).join('')}</div>`;
    h += `<div class="cp-pane" data-p="grid"${cpMode !== 'grid' ? ' hidden' : ''}><div class="cp-grid cp-drag">${CP_GRID.map(c => `<span data-hex="${c}" style="background:${c}"></span>`).join('')}</div></div>`;
    h += `<div class="cp-pane" data-p="spectrum"${cpMode !== 'spectrum' ? ' hidden' : ''}><div class="cp-spec cp-drag"><span class="cp-thumb"></span></div></div>`;
    h += `<div class="cp-pane" data-p="sliders"${cpMode !== 'sliders' ? ' hidden' : ''}>${['cpRed', 'cpGreen', 'cpBlue'].map((l, i) => `<div class="cp-sl"><div class="cp-sl-top"><span>${t(l)}</span><span class="mono cp-v"></span></div><div class="cp-track cp-drag" data-i="${i}"><span class="cp-thumb"></span></div></div>`).join('')}</div>`;
    h += `<div class="cp-foot"><span class="cp-prev"></span><label class="cp-hex"><span class="muted">${t('cpHex')}</span><input class="mono" maxlength="7" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="${t('cpHex')}"></label></div>`;
    return h + '</div>';
  }, { cls: 'sheet-half cp-glass', after: w => cpBind(w, cp), onClose: () => { applyTheme(); refreshSheet(); } });
};
function cpBind(wrap, cp) {
  const sh = wrap.querySelector('.sheet'), q = s => sh.querySelector(s);
  if (!q('.cp-spec')) return;
  sh._cp = cp;
  let spec = null; // position du doigt sur le spectre, gardée pour que le rond ne saute pas
  const sync = from => {
    const hex = rgb2hex(cp.rgb);
    q('.cp-prev').style.background = hex;
    if (from !== 'hex') q('.cp-hex input').value = hex;
    if (cp.key === 'accent') document.documentElement.style.setProperty('--accent', hex);
    const [hu, , l] = rgb2hsl(cp.rgb), [x, y] = spec || [1 - l, hu / 360];
    const th = q('.cp-spec .cp-thumb'); th.style.left = x * 100 + '%'; th.style.top = y * 100 + '%'; th.style.background = hex;
    sh.querySelectorAll('.cp-grid span').forEach(s => s.classList.toggle('on', s.dataset.hex === hex));
    sh.querySelectorAll('.cp-track').forEach(tr => {
      const i = +tr.dataset.i, a = [...cp.rgb], b = [...cp.rgb]; a[i] = 0; b[i] = 255;
      tr.style.background = `linear-gradient(to right, ${rgb2hex(a)}, ${rgb2hex(b)})`;
      tr.firstElementChild.style.left = `calc(16px + (100% - 32px) * ${cp.rgb[i] / 255})`;
      tr.firstElementChild.style.background = hex;
      tr.parentElement.querySelector('.cp-v').textContent = cp.rgb[i];
    });
  };
  const rel = (e, el, inset = 0) => { const r = el.getBoundingClientRect(); const k = (v, a, n) => Math.min(1, Math.max(0, (v - a - inset) / (n - 2 * inset))); return [k(e.clientX, r.left, r.width), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  const drag = (el, fn) => {
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (er) { /* rien */ } el.classList.add('active'); fn(e); });
    el.addEventListener('pointermove', e => { if (el.classList.contains('active')) fn(e); });
    const up = () => el.classList.remove('active');
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  };
  const spc = q('.cp-spec'), grid = q('.cp-grid');
  drag(spc, e => { const [x, y] = rel(e, spc); spec = [x, y]; cp.rgb = hsl2rgb((y * 360) % 360, 1, 1 - x); sync(); });
  drag(grid, e => { const [x, y] = rel(e, grid); const c = CP_GRID[Math.min(9, Math.floor(y * 10)) * 12 + Math.min(11, Math.floor(x * 12))]; spec = null; cp.rgb = hex2rgb(c); sync(); });
  sh.querySelectorAll('.cp-track').forEach(tr => drag(tr, e => { const [x] = rel(e, tr, 16); cp.rgb[+tr.dataset.i] = Math.round(x * 255); spec = null; sync(); }));
  const inp = q('.cp-hex input');
  inp.addEventListener('input', () => { const v = inp.value.trim().replace(/^#?/, '#'); if (/^#[0-9a-f]{6}$/i.test(v)) { cp.rgb = hex2rgb(v); spec = null; sync('hex'); } });
  inp.addEventListener('blur', () => sync());
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
  sh._cpSync = sync;
  sync();
}
A.cpMode = (d, el) => {
  cpMode = d.k; const sh = el.closest('.sheet');
  sh.querySelectorAll('.cp-seg button').forEach((b, i) => { b.classList.toggle('on', b === el); if (b === el) b.parentElement.style.setProperty('--i', i); });
  sh.querySelectorAll('.cp-pane').forEach(p => { p.hidden = p.dataset.p !== cpMode; });
};
A.cpOk = (d, el) => {
  const cp = el.closest('.sheet')._cp; if (!cp) return closeSheet();
  S.settings[cp.key] = rgb2hex(cp.rgb); save(); haptic(); closeSheet();
};
C.setAwake = (d, el) => { S.settings.awake = el.checked; save(); updateWakeLock(); };
C.setTimerVib = (d, el) => { S.settings.timerVib = el.checked; save(); if (el.checked) timerBuzz(); };
C.setWarmup = (d, el) => { S.settings.warmup = el.checked; save(); };
C.setVib = (d, el) => { S.settings.vibrate = el.checked; save(); haptic(); };
C.setRest = (d, el) => { S.settings.rest = S.settings.restFixed = +el.value; save(); };
C.setBeta = (d, el) => { S.settings.beta = el.checked; if (!el.checked) liveStop(); save(); refreshSheet(); };
C.setLiveRest = (d, el) => { S.settings.liveRest = el.checked; if (el.checked) { if (S.timer) liveStart(S.timer.ex); } else liveStop(); save(); refreshSheet(); };
C.setLiveMix = (d, el) => { S.settings.liveMix = el.checked; try { if (navigator.audioSession) navigator.audioSession.type = el.checked ? 'ambient' : 'playback'; } catch (e) { /* rien */ } save(); };
C.setRestNotif = async (d, el) => {
  if (!el.checked) { S.settings.restNotif = false; save(); return; }
  let p = 'denied';
  try { p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission(); } catch (e) { /* rien */ }
  S.settings.restNotif = p === 'granted';
  if (p !== 'granted') { el.checked = false; toast(t('notifDenied')); }
  save();
};
C.setRestOn = (d, el) => { S.settings.rest = el.checked ? (+S.settings.restFixed || 90) : 'auto'; save(); refreshSheet(); };
C.setSound = (d, el) => { S.settings.sound = el.checked; save(); if (el.checked) { unlockAudio(); beep(); } };
// Sauvegarde : un fichier JSON (photos comprises si on le choisit) à ranger dans Fichiers ou iCloud Drive
const mo = b => b < 1048576 ? '< 1 Mo' : nf(b / 1048576, 1) + ' Mo';
A.exportData = async () => {
  let photos = null;
  if (PHOTOS.length) {
    const size = PHOTOS.reduce((a, p) => a + p.blob.size, 0) * 1.37;
    const v = await menu(t('exportWhat'), [{ label: t('exportAll', PHOTOS.length, mo(size)), value: 'all' }, { label: t('exportNoPhotos'), value: 'np' }]);
    if (!v) return;
    if (v === 'all') {
      try { photos = await Promise.all(PHOTOS.map(async p => ({ id: p.id, ts: p.ts, pose: p.pose, data: await PH.toDataURL(p.blob) }))); } catch (e) { toast(t('photoError')); return; }
    }
  }
  const name = `raptor-gym-${dayKey(Date.now())}.json`;
  const file = new File([JSON.stringify(photos ? { ...S, photos } : S)], name, { type: 'application/json' });
  const done = () => { S.lastBackup = Date.now(); save(); render(); sheets.forEach((_, i) => refreshSheet(i)); };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    const go = async () => { await navigator.share({ files: [file], title: 'Raptor Gym' }); done(); };
    try { await go(); return; } catch (e) {
      if (e.name === 'AbortError') return;
      // iOS peut refuser le partage s'il arrive trop longtemps après le toucher (préparation des photos) : on redemande
      if (e.name === 'NotAllowedError') {
        const ok = await ask(t('exportReady'), mo(file.size), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('share'), value: 1 }]);
        if (ok) { try { await go(); } catch (e2) { /* annulé */ } }
        return;
      }
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  done();
};
C.importFile = async (d, el) => {
  const f = el.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || data.v !== 1 || !Array.isArray(data.workouts)) throw new Error('format');
    const phs = Array.isArray(data.photos) ? data.photos : null;
    const v = await ask(t('importTitle'), t('importMsg', data.workouts.length) + (phs ? ' ' + t('importPhotos', phs.length) : ''), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('replace'), value: 1, style: 'destructive' }]);
    if (!v) return;
    const b = defaults();
    const { photos: _p, ...rest } = data;
    S = { ...b, ...rest, welcome: rest.welcome ?? S.welcome, settings: { ...b.settings, ...data.settings }, nutri: { ...b.nutri, ...data.nutri } };
    migrateRest(); save();
    // Photos : remplacées seulement si la sauvegarde en contient
    if (phs) {
      try {
        await PH.clear(); PHOTOS.forEach(p => p.url && URL.revokeObjectURL(p.url)); PHOTOS = [];
        for (const x of phs) { const blob = PH.fromDataURL(x.data); if (!blob) continue; const p = { id: String(x.id || uid()), ts: +x.ts || Date.now(), pose: POSES.includes(x.pose) ? x.pose : 'front', blob }; await PH.put(p); PHOTOS.push(p); }
        sortPh();
      } catch (e) { toast(t('photoError')); }
    }
    closeSheet(); renderAll(); toast(t('imported'));
  } catch (e) { toast(t('importError')); }
  el.value = '';
};

// ================= Bienvenue (premier lancement, v1.15) =================
// Page d'accueil : 2 étapes facultatives (programme conseillé, macros), « Plus tard » possible
const appIcon = () => document.querySelector('link[rel="apple-touch-icon"]')?.href || 'icons/icon-180.png';
function welcomeView() {
  const pd = S.programs.length > 0, md = !!S.nutri.targets, all = pd && md;
  const step = (n, done, title, sub, a, data = {}) => row({ title: `<span class="wl-n${done ? ' done' : ''}">${done ? ic.check : n}</span><span${done ? '' : ' class="acc"'}>${title}</span>`, sub, a, data, chev: !done, right: done ? `<span class="wl-ok">${t('stepDone')}</span>` : '' });
  let h = '<div class="sheet-body wl">';
  h += `<img class="wl-logo" src="${appIcon()}" alt=""><h1 class="wl-title">${t('welcomeTitle')}</h1><p class="wl-txt">${t('welcomeTxt')}</p>`;
  h += `<div class="pad"><div class="seg wl-lang">${[['fr', 'Français'], ['en', 'English'], ['it', 'Italiano']].map(([k, l]) => `<button class="${S.settings.lang === k ? 'on' : ''}" data-a="welcomeLang" data-k="${k}">${l}</button>`).join('')}</div></div>`;
  h += sec(t('welcomeSteps')) + `<div class="group">${step(1, pd, t('stepProgram'), t('stepProgramSub'), pd ? '' : 'quizOpen', { onb: 1 })}${step(2, md, t('stepMacros'), t('stepMacrosSub'), md ? '' : 'openCalc')}</div>`;
  h += `<p class="foot">${t('welcomeFoot')}</p>`;
  if (all) h += `<div class="pad top"><button class="btn-primary" data-a="welcomeDone">${t('letsGo')}</button></div>`;
  else h += `<div class="pad top"><button class="btn-primary" data-a="welcomeNext">${t(pd || md ? 'continue' : 'start')}</button></div><div class="pad"><button class="btn-tinted" data-a="welcomeLater">${t('later')}</button></div>`;
  return h + '</div>';
}
A.welcomeOpen = () => { if (!sheets.some(x => x.hub)) openSheet(welcomeView, { hub: true, cls: 'wl-sheet', onClose: () => { if (S.welcome !== 'done') S.welcome = S.programs.length && S.nutri.targets ? 'done' : 'later'; save(); render(); } }); };
A.welcomeNext = () => { if (!S.programs.length) A.quizOpen({ onb: 1 }); else A.openCalc(); };
A.welcomeLater = () => { S.welcome = 'later'; closeSheet(); };
A.welcomeDone = () => { S.welcome = 'done'; closeSheet(); haptic(); };
A.welcomeLang = d => { S.settings.lang = d.k; save(); render(); refreshSheet(); };

// v1.16 : migration unique du repos. Réglage 1:30 d'origine → auto ; repos de programme égaux au calcul
// de la v1.15 → null (suivent le réglage). Après exById (pas pendant load()), et aussi après un import.
function migrateRest() {
  const st = S.settings; if (st.restV2) return;
  if (typeof st.rest === 'number') { st.restFixed = st.rest; if (st.rest === 90) st.rest = 'auto'; }
  else if (st.rest !== 'auto') st.rest = 'auto';
  const was = it => [it.exId && defRange(exById(it.exId)).rest, it.slot && slotRest(it.slot, it.min)];
  const fix = it => { if (it && it.rest != null && was(it).includes(it.rest)) it.rest = null; };
  (S.programs || []).forEach(p => (p.days || []).forEach(d => (d.items || []).forEach(fix)));
  (S.active?.exercises || []).forEach(fix);
  st.restV2 = true; save();
}

// ================= Démarrage =================
migrateRest();
// v1.16 : la page de bienvenue s'affiche aussi pour les anciens utilisateurs qui ne l'ont jamais eue
if (S.welcome == null && S.programs.length && S.nutri.targets) { S.welcome = 'done'; save(); }
(() => {
  const q = new URLSearchParams(location.search).get('icon'), pre = ICONS.find(a => a[2] === q);
  if (!pre) return;
  S.settings.iconColor = pre[0]; save();
  history.replaceState(null, '', location.pathname);
  setTimeout(() => toast(t('iconReady')), 600);
})();
applyTheme();
render();
if ((S.welcome === 'todo' || S.welcome == null) && !S.active) setTimeout(A.welcomeOpen, 350);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
