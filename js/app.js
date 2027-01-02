import { EXERCISES, MUSCLES, EQUIPMENT, FOODS, MUSCLE_INFO, FOOD_CATS, FOCUS, FOOD_BASE_N } from './data.js';
import { SL, SL_MAIN } from './strength.js';
import { SLOTS, SPLITS, CREATOR, slotLists, slotMatch, defRange, slotRest, autoRest, quizPlan, weeklySlotSets, rirTarget, PRIO } from './splits.js';
import * as HL from './health.js';
import { GEAR, GEAR_KEYS, gearOk, gearLimited, LEGACY_EQ } from './gear.js';
import { SUPPS, SUPP, suppAdvice, monthCost } from './supps.js';
import * as AV from './avatar.js';
import { T } from './i18n.js';
import * as E from './engine.js';
import { BODY } from './anatomy.js';
import * as PH from './photos.js';
import { CHAINS } from './fastfood.js';
import * as SC from './scan.js';
import * as MV from './move.js';
import * as M3 from './move3d.js';
import * as MC from './micros.js';
import { RECIPES, SPICES } from './recipes.js';
import { EXP, EXP_BASE } from './exphotos.js';
import { BRANDS } from './brands.js';
import * as CN from './carnet.js';
import { FICHES, picks } from './reading.js';
import * as SH from './shaker.js';

const VERSION = '2.6'; // v1.70 : la même que VERSION dans sw.js (contrôlé par dev/t171.py)

// ================= État =================
// v1.52 : plusieurs profils sur le même téléphone (3 max). Registre « raptorgym.profiles » = { cur, list:[{id,name}], ai }.
// Le 1er profil (p0) garde l'ancienne clé et l'ancienne base de photos : rien ne bouge pour qui n'utilise pas les profils.
const PKEY = 'raptorgym.profiles', PMAX = 3;
const profKey = id => id === 'p0' ? 'raptorgym.v1' : 'raptorgym.v1.' + id;
const profDb = id => id === 'p0' ? 'raptorgym-photos' : 'raptorgym-photos-' + id;
function profLoad() {
  try { const r = JSON.parse(localStorage.getItem(PKEY)); if (r && Array.isArray(r.list) && r.list.length) { if (!r.list.some(p => p.id === r.cur)) r.cur = r.list[0].id; return r; } } catch (e) { /* registre illisible */ }
  return { cur: 'p0', list: [{ id: 'p0', name: '' }] };
}
const PR = profLoad();
const profSave = () => { try { localStorage.setItem(PKEY, JSON.stringify(PR)); } catch (e) { /* plein */ } };
const KEY = profKey(PR.cur);
PH.useDb(profDb(PR.cur)); CN.useProfile(PR.cur);
const ACCENTS = [['#0A84FF', 'accGlacier', 'glacier'], ['#5E5CE6', 'accIndigo', 'indigo'], ['#AF52DE', 'accViolet', 'violet'], ['#FF2D55', 'accPink', 'rose'],
  ['#FF3B30', 'accRed', 'rouge'], ['#32ADE6', 'accCyan', 'cyan'], ['#00C7BE', 'accMint', 'menthe'], ['#30D158', 'accGreen', 'vert'],
  ['#00A86B', 'accEmerald', 'emeraude'], ['#A2845E', 'accBrown', 'brun'], ['#8E8E93', 'accGraphite', 'graphite']];
// Couleurs en plus pour l'icône seulement (noir et blanc)
const ICONS = [...ACCENTS, ['#000000', 'iconBlack', 'noir'], ['#FFFFFF', 'iconWhite', 'blanc']];
const RESTS = [30, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const defaults = () => ({
  v: 1,
  settings: { theme: 'auto', look: 'classic', lookAcc: true, accent: '#0A84FF', iconColor: 'match', lang: 'fr', rest: 'auto', restFixed: 90, sound: true, timerVib: true, vibrate: true, awake: true, warmup: true, effort: 'rir' },
  programs: [], workouts: [], active: null, custom: [], body: [],
  nutri: { profile: null, targets: null, log: {} }, timer: null,
  goals: {}, lastBackup: 0, backupSnooze: 0, recapSeen: 0, checklist: [],
});
let S = load();
E.setCoefSource(() => S.settings?.coef); // v1.57 : coefficients exercice × muscle changés à la main
let inChange = false; // vrai pendant un évènement « change » (voir refreshSheet)
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.v === 1) { const b = defaults(); return { ...b, ...d, ...(PR.ai ? { ai: PR.ai } : {}), settings: { ...b.settings, ...d.settings }, nutri: { ...b.nutri, ...d.nutri } }; }
  } catch (e) { /* données illisibles : on repart de zéro */ }
  return { ...defaults(), welcome: 'todo', ...(PR.ai ? { ai: PR.ai } : {}) }; // tout premier lancement (ou profil neuf) : page de bienvenue
}
// La clé IA est partagée entre les profils : on la recopie dans le registre quand elle change
let aiSnap = JSON.stringify(PR.ai || null);
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast(t('saveError')); }
  if ('ai' in PR) { const j = JSON.stringify(S.ai || null); if (j !== aiSnap) { aiSnap = j; PR.ai = S.ai || null; profSave(); } }
  try { pushWatchLog(); } catch (e) { /* notifications : jamais bloquant */ }
}

// ================= Outils =================
const LANGS = { fr: 0, en: 1, it: 2 };
function t(k, ...a) {
  const e = T[k];
  let s = e ? (e[LANGS[S.settings.lang]] || e[0]) : k;
  if (e && S.settings.unit === 'lb') {
    // « {0} kg » : le nombre (en kg) est converti et l'unité devient lb
    a = a.map((v, i) => { const m = s.match(new RegExp('\\{' + i + '\\}(?: |\u00a0)kg')); if (!m) return v; const n = typeof v === 'number' ? v : unNf(v); return isNaN(n) ? v : nf(n / LBK, 1); });
    s = s.replace(/(\{\d\})( |\u00a0)kg/g, '$1$2lb');
    if (LB_WORD.has(k)) s = s.replace(/\bkg\b/g, 'lb');
  }
  a.forEach((v, i) => { s = s.split('{' + i + '}').join(v); });
  return s;
}
// Pluriel : utilise la clé « xxx1 » quand le nombre vaut 1
const tn = (k, n, ...a) => t(n === 1 && T[k + '1'] ? k + '1' : k, n, ...a);
const L = o => o ? (o[S.settings.lang] || o.fr || o.en || '') : '';
const loc = () => ({ fr: 'fr-FR', en: 'en-GB', it: 'it-IT' })[S.settings.lang];
const nf = (n, d = 1) => (+n || 0).toLocaleString(loc(), { maximumFractionDigits: d });
// v1.53 : unité de poids. Tout reste enregistré en kg ; l'affichage et la saisie passent en livres si settings.unit === 'lb'.
const LBK = 0.45359237;
const isLb = () => S.settings.unit === 'lb';
const uW = () => isLb() ? 'lb' : 'kg';
const wv = kg => isLb() ? (+kg || 0) / LBK : +kg || 0;
const nw = (kg, d = 1) => nf(wv(kg), d);
const kw = (kg, d = 1) => nw(kg, d) + '\u00a0' + uW();
const wIn = v => { const n = pn(v); return n === '' || !isLb() ? n : Math.round(n * LBK * 1000) / 1000; };
// Nombre déjà formaté (fr « 1 234,5 », en « 1,234.5 », it « 1.234,5 ») → nombre
const unNf = v => { let x = String(v).replace(/[\s\u00a0\u202f]/g, ''); x = S.settings.lang === 'en' ? x.replace(/,/g, '') : x.replace(/\./g, '').replace(',', '.'); return parseFloat(x); };
// Textes où « kg » est un libellé sans nombre devant
const LB_WORD = new Set(['weekVolume', 'pillKg', 'chVol', 'chRepsWMsg', 'goalMsg', 'increment']);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const dur = ms => { const m = Math.round(ms / 60000), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const dStr = (ts, o = { day: 'numeric', month: 'short' }) => new Date(ts).toLocaleDateString(loc(), o);
const dayKey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const keyToTs = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
// v1.69 : les espaces des milliers (« 1 200 ») étaient lus « 1 » ; idem « 1,200 » en anglais et « 12.500 » en italien
const THOUSANDS = { en: /^\d{1,3}(,\d{3})+(\.\d*)?$/, it: /^\d{1,3}(\.\d{3})+(,\d*)?$/ };
const pn = v => { v = String(v ?? '').replace(/[\s\u00a0\u202f]/g, ''); if (THOUSANDS[S.settings.lang]?.test(v)) return Math.round(unNf(v) * 100) / 100; v = v.replace(',', '.'); if (v === '') return ''; const n = parseFloat(v); return isNaN(n) ? '' : Math.round(n * 100) / 100; };
const norm = E.normTxt;
const $ = id => document.getElementById(id);

const allEx = () => [...EXERCISES, ...S.custom];
const exById = id => allEx().find(e => e.id === id) || { id, name: { fr: id }, primaryMuscles: [], secondaryMuscles: [], equipment: 'machine', category: 'isolation', bodyRegion: 'upper', tempo: [2, 0, 1, 0], instructions: {}, commonMistakes: {} };
const exName = id => L(exById(id).name);
const defInc = id => isLb() ? (exById(id).bodyRegion === 'lower' ? 10 : 5) * LBK : exById(id).bodyRegion === 'lower' ? 5 : 2.5;

// ================= Icônes (traits simples) =================
const sv = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ic = {
  shake: sv('<path d="M7 8.5h10l-1.1 10.3a2.2 2.2 0 0 1-2.2 2h-3.4a2.2 2.2 0 0 1-2.2-2z"/><path d="M6 8.5V6.9a1.6 1.6 0 0 1 1.6-1.6h8.8A1.6 1.6 0 0 1 18 6.9v1.6M10 5.3V3h4v2.3M7.6 14h8.8"/>'),
  swap: sv('<path d="M4 8.5h15l-4-4M20 15.5H5l4 4"/>'),
  turn: sv('<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/>'),
  workout: sv('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
  programs: sv('<rect x="4" y="3.5" width="16" height="17" rx="3.5"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>'),
  exercises: sv('<path d="M5 6.5a3 3 0 0 1 3-3h10v13H8a3 3 0 0 0-3 3z"/><path d="M5 19.5a3 3 0 0 0 3 1h10v-4"/>'),
  progress: sv('<circle cx="12" cy="4.8" r="2.3"/><path d="M12 8.6v6.4M6 11.4c3.8-1.6 8.2-1.6 12 0M12 15l-3.4 5.6M12 15l3.4 5.6"/>'),
  nutrition: sv('<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16.5 21V3c-2.2 1.2-3.5 4-3.5 7.5 0 1.7 1.3 3 3 3h.5"/>'),
  gear: sv('<circle cx="12" cy="12" r="7.6" stroke-width="3.2" stroke-dasharray="2.98 2.99"/><circle cx="12" cy="12" r="5.7"/><circle cx="12" cy="12" r="2.2"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  chev: sv('<path d="M9 5l7 7-7 7"/>'),
  left: sv('<path d="M15 5l-7 7 7 7"/>'),
  up: sv('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  down: sv('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  x: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
  gallery: sv('<rect x="3" y="4" width="18" height="16" rx="3.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5.5-5 4 3.5 2.5-2 4.5 4"/>'),
  more: sv('<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>'),
  bell: sv('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>'),
  screen: sv('<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><circle cx="12" cy="12" r="2"/><path d="M12 7.6v1.2M12 15.2v1.2M7.6 12h1.2M15.2 12h1.2"/>'),
  timer: sv('<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 2M10 3h4"/>'),
  play: sv('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  expand: sv('<path d="M14.5 4.5h5v5M19.5 4.5l-6 6M9.5 19.5h-5v-5M4.5 19.5l6-6"/>'), // v2.5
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
  bowl: sv('<path d="M3.5 11.5h17a8.5 8 0 0 1-17 0z"/><path d="M7 11.5a5 4 0 0 1 10 0"/><path d="M9 20.5h6"/>'),
  burger: sv('<path d="M4 11.5a8 6.5 0 0 1 16 0z"/><path d="M3.5 14.5h17"/><path d="M5 17.5h14l-1 2.5H6z"/>'),
  chicken: sv('<ellipse cx="15" cy="9" rx="6.2" ry="4.4" transform="rotate(-45 15 9)"/><path d="M10.9 13.1L7.4 16.6"/><circle cx="5.6" cy="16.4" r="1.4"/><circle cx="7.6" cy="18.4" r="1.4"/>'),
  tacos: sv('<path d="M3 17.5a9 9 0 0 1 18 0z"/><path d="M7 13.5c1-1 2-1 3 0s2 1 3 0 2-1 3 0"/>'),
  barcode: sv('<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M8 8.5v7M11 8.5v7M13.5 8.5v7M16 8.5v7"/>'),
  compare: sv('<rect x="3.5" y="5" width="7" height="14" rx="2"/><rect x="13.5" y="5" width="7" height="14" rx="2"/>'),
  // v1.18 : bibliothèque, outils et matériel
  body: sv('<circle cx="12" cy="4.6" r="2.1"/><path d="M5.5 8.6l6.5 1.6 6.5-1.6M12 10.2v4.6M12 14.8l-2.6 6M12 14.8l2.6 6"/>'),
  plates: sv('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
  gauge: sv('<path d="M4.2 16.5a8 8 0 1 1 15.6 0"/><path d="M12 15.5l4-5"/><circle cx="12" cy="15.8" r="1.3" fill="currentColor"/>'),
  gGym: sv('<path d="M3.5 20.5h17M5 20.5V9.2L12 4.5l7 4.7v11.3"/><path d="M9.5 20.5v-5.5h5v5.5"/>'),
  gDb: sv('<path d="M7.5 7.5v9M16.5 7.5v9M4.5 10v4M19.5 10v4M7.5 12h9"/>'),
  gBb: sv('<path d="M2.5 12h19"/><rect x="5.2" y="6.8" width="2.6" height="10.4" rx="1"/><rect x="16.2" y="6.8" width="2.6" height="10.4" rx="1"/>'),
  gRack: sv('<path d="M6.5 21V3.5M17.5 21V3.5M4.5 21h4M15.5 21h4M3 9h18M6.5 9.5h2M17.5 9.5h-2"/>'),
  gBench: sv('<path d="M3 13h12.5l4.5-4.5"/><path d="M6 13v5.5M13.5 13v5.5M4 18.5h4M11.5 18.5h4"/>'),
  gPull: sv('<path d="M3 4.5h18"/><path d="M8.5 4.5V9a3.5 3.5 0 0 0 7 0V4.5"/><circle cx="12" cy="15" r="2"/><path d="M12 17v4"/>'),
  gDip: sv('<path d="M3.5 9h7M13.5 9h7M5.5 9v11M8.5 9v11M15.5 9v11M18.5 9v11"/>'),
  gBand: sv('<path d="M4 12c0-2.9 3.6-5 8-5s8 2.1 8 5-3.6 5-8 5-8-2.1-8-5z"/><path d="M8.3 9.6c2.1 2 5.3 2 7.4 0"/>'),
  gKb: sv('<path d="M8.2 10.2V8a3.8 3.8 0 0 1 7.6 0v2.3"/><circle cx="12" cy="15" r="5.6"/>'),
  gEz: sv('<path d="M2.5 12h4l1.6-2 2 4 1.9-4 2 4 1.9-4 1.6 2h4"/><path d="M4.5 8v8M19.5 8v8"/>'),
  gCable: sv('<circle cx="12" cy="5" r="2.3"/><path d="M12 7.3V15"/><path d="M8.5 15h7l-1 3.5h-5z"/>'),
  muscle: sv('<path d="M4.5 16.5c.3-5.4 2.6-9.2 5.6-11l1.7 1.7-1.4 2.6 2.5 1.2c2.8-1.4 5.9.2 6.6 2.9.7 2.8-1.3 5.4-4.2 5.4H6.8"/>'),
  bolt: sv('<path d="M13.5 2.5L5 13.5h6.2l-1 8 8.5-11h-6.2z"/>'),
  wave: sv('<path d="M2.5 12c2.4-5 4.8-5 7.1 0s4.8 5 7.2 0 3.2-3.3 4.7-2.2"/>'),
  clock: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  book: sv('<path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5z"/><path d="M12 6.5v13"/>'),
  info: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".9" fill="currentColor"/>'),
  scale: sv('<rect x="3.5" y="4" width="17" height="16.5" rx="4"/><path d="M8 9.5a5 5 0 0 1 8 0l-2.5 2.2"/>'),
  down2: sv('<path d="M12 4v13M6.5 12l5.5 5.5 5.5-5.5M5 20.5h14"/>'),
  up2: sv('<path d="M12 20V7M6.5 12L12 6.5l5.5 5.5M5 3.5h14"/>'),
  equal: sv('<path d="M5 9h14M5 15h14"/>'),
  // v1.19 : compléments
  pill: sv('<path d="M10.6 20.4l9.8-9.8a4.9 4.9 0 0 0-7-7l-9.8 9.8a4.9 4.9 0 0 0 7 7z"/><path d="M8.7 8.7l6.6 6.6"/>'),
  moon: sv('<path d="M19.8 14.6A8 8 0 0 1 9.4 4.2a8 8 0 1 0 10.4 10.4z"/>'),
  sun: sv('<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>'),
  drop: sv('<path d="M12 3.5s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z"/>'),
  avatar: sv('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.8-6.5 7.5-6.5s6.7 2.5 7.5 6.5"/>'),
  claw: sv('<path d="M6.5 4c-1.2 5.2-.2 11 3 16M12 3.5c-1.2 5.6-.2 11.6 3 16.5M17.5 4c-1.2 5.2-.2 11 3 15.5"/>'),
  chest: sv('<rect x="3.5" y="9.5" width="17" height="10.5" rx="2"/><path d="M3.5 13.5h17M5.2 9.5a6.8 5 0 0 1 13.6 0M10.8 12.5h2.4v3h-2.4z"/>'),
  shirt: sv('<path d="M8 3.5L3.5 7l2.5 3.5L8 9v11.5h8V9l2 1.5L20.5 7 16 3.5c-.6 1.8-2.2 3-4 3s-3.4-1.2-4-3z"/>'),
  joint: sv('<path d="M8.6 8.6l6.8 6.8"/><circle cx="7.4" cy="5.4" r="2.1"/><circle cx="5.4" cy="7.4" r="2.1"/><circle cx="18.6" cy="16.6" r="2.1"/><circle cx="16.6" cy="18.6" r="2.1"/>'),
};

// ================= Thème, son, haptique =================
const mq = matchMedia('(prefers-color-scheme: dark)');
if (!('switch' in HTMLInputElement.prototype)) document.documentElement.classList.add('no-sw'); // v1.69 : interrupteurs dessinés en CSS (Android, iOS avant 17.4)
// v1.51 : esthétiques. Chacune = une palette (clair et/ou sombre), une couleur d'accent, une police, des arrondis et un halo.
// Les détails de forme (bordures, ombres, titres) sont dans css/style.css sous html[data-look="…"].
const mkP = (bg, card, label, o) => ({ '--bg': bg, '--card': card, '--label': label, '--label2': o.l2, '--label3': o.l3, '--sep': o.sep, '--fill': o.fill, '--glass': o.glass, '--glass-border': o.gb, '--shadow': o.sh, '--red': o.red, '--green': o.green, '--purple': o.pur });
const LOOKS = {
  classic: { sc: [['#AFC3FB', '#35A3DE', '#04806B'], ['#3D50C4', '#1E9FE0', '#62F2C6']], emo: '🍎', force: null, acc: null, halo: null },
  beast: { fx: [0.62, 0.5], tr: [80, 62], sc: [null, ['#4A3FD0', '#2C86EA', '#86EEF2']], emo: '🔥', force: 'dark', acc: ['#E5202E', '#E5202E'], onacc: '#fff', halo: ['#E5202E', '#6E0D14'], halos: { workout: ['#E5202E', '#6E0D14'], progress: ['#FF2D55', '#3A0A12'], nutrition: ['#E5202E', '#8A8A8E'], avatar: ['#9B111E', '#E5202E'], settings: ['#5A5A5E', '#E5202E'] }, font: '-apple-system, "SF Pro Display", "Helvetica Neue", system-ui, sans-serif', lr: 8, lb: 8,
    dark: mkP('#0A0A0B', '#161618', '#F5F5F5', { l2: 'rgba(245,245,245,.62)', l3: 'rgba(245,245,245,.32)', sep: 'rgba(255,255,255,.1)', fill: 'rgba(255,255,255,.09)', glass: 'rgba(20,20,22,.74)', gb: 'rgba(229,32,46,.28)', sh: '0 8px 32px rgba(0,0,0,.7)', red: '#FF453A', green: '#3DDC84', pur: '#B866FF' }) },
  clean: { fx: [0.9, 0.3], tr: [78, 56], sc: [['#BAD0F8', '#A78CE6', '#AB3696'], ['#46589A', '#9B7CDE', '#F3A6E2']], emo: '🌸', force: null, acc: ['#E27D96', '#F0A0B5'], onacc: '#fff', halo: ['#F6B8C8', '#D9C2F0'], halos: { workout: ['#F6B8C8', '#D9C2F0'], progress: ['#F9C9D6', '#BFE6D8'], nutrition: ['#F7C6D0', '#FFF0B8'], avatar: ['#E2C4F4', '#F6B8C8'], settings: ['#EBDDD7', '#F6B8C8'] }, font: '"Avenir Next", ui-rounded, -apple-system, system-ui, sans-serif', lr: 24, lb: 999,
    light: mkP('#FBF5F0', '#FFFFFF', '#3B2F2F', { l2: 'rgba(80,55,55,.62)', l3: 'rgba(80,55,55,.3)', sep: 'rgba(150,100,100,.16)', fill: 'rgba(226,160,170,.16)', glass: 'rgba(255,250,246,.78)', gb: 'rgba(255,255,255,.85)', sh: '0 10px 30px rgba(226,125,150,.2)', red: '#E0566B', green: '#5DB985', pur: '#B48AD8' }),
    dark: mkP('#1B1417', '#291F24', '#F7ECEE', { l2: 'rgba(247,236,238,.62)', l3: 'rgba(247,236,238,.32)', sep: 'rgba(255,200,215,.14)', fill: 'rgba(255,170,195,.13)', glass: 'rgba(41,31,36,.7)', gb: 'rgba(255,255,255,.1)', sh: '0 10px 30px rgba(0,0,0,.5)', red: '#FF6B84', green: '#6FD39B', pur: '#C9A0EE' }) },
  neon: { fx: [0.72, 0.4], tr: [76, 56], sc: [null, ['#4A35F0', '#AE3BFF', '#FF62D6']], emo: '⚡', force: 'dark', acc: ['#00E5FF', '#00E5FF'], onacc: '#001318', halo: ['#00E5FF', '#C77DFF'], halos: { workout: ['#00E5FF', '#C77DFF'], progress: ['#00F5A0', '#00E5FF'], nutrition: ['#FF4DD8', '#FFE34D'], avatar: ['#C77DFF', '#FF4DD8'], settings: ['#4D7CFF', '#00E5FF'] }, font: '-apple-system, "SF Pro Display", system-ui, sans-serif', lr: 16, lb: 14,
    dark: mkP('#050508', '#0E0E15', '#F2F6FF', { l2: 'rgba(222,228,255,.64)', l3: 'rgba(222,228,255,.32)', sep: 'rgba(130,150,255,.18)', fill: 'rgba(150,130,255,.14)', glass: 'rgba(12,12,20,.72)', gb: 'rgba(0,229,255,.3)', sh: '0 0 26px rgba(0,229,255,.14)', red: '#FF4D6D', green: '#00F5A0', pur: '#C77DFF' }) },
  jurassic: { fx: [0.8, 0.35], tr: [76, 56], sc: [null, ['#17668A', '#17A894', '#8CF5B4']], emo: '🦖', force: 'dark', acc: ['#B6F23A', '#B6F23A'], onacc: '#0B1A0E', halo: ['#B6F23A', '#1F7A3A'], halos: { workout: ['#B6F23A', '#1F7A3A'], progress: ['#3DDC84', '#0F5132'], nutrition: ['#E8D44D', '#2E7D32'], avatar: ['#5FBF3A', '#B6F23A'], settings: ['#2E5E3A', '#B6F23A'] }, font: '"Avenir Next Condensed", "Avenir Next", -apple-system, system-ui, sans-serif', lr: 12, lb: 10,
    dark: mkP('#07120B', '#112219', '#EAF5E4', { l2: 'rgba(214,236,206,.62)', l3: 'rgba(214,236,206,.32)', sep: 'rgba(170,215,140,.18)', fill: 'rgba(150,200,120,.14)', glass: 'rgba(14,30,20,.72)', gb: 'rgba(182,242,58,.2)', sh: '0 8px 30px rgba(0,0,0,.6)', red: '#FF5A4F', green: '#7DD56F', pur: '#B58CF0' }) },
  mono: { fx: [1, 0.2], sc: [['#B9C6DA', '#6483C4', '#33349A'], ['#40527A', '#6C8FDC', '#C3C8FF']], emo: '⚫', force: null, acc: ['#0B0B0B', '#F4F4F2'], onacc: ['#fff', '#0B0B0B'], halo: null, font: 'ui-serif, "New York", Georgia, serif', lr: 6, lb: 6,
    light: mkP('#F4F4F2', '#FFFFFF', '#0B0B0B', { l2: 'rgba(0,0,0,.58)', l3: 'rgba(0,0,0,.3)', sep: 'rgba(0,0,0,.14)', fill: 'rgba(0,0,0,.06)', glass: 'rgba(255,255,255,.82)', gb: 'rgba(0,0,0,.12)', sh: '0 2px 10px rgba(0,0,0,.07)', red: '#D0021B', green: '#1B7F3B', pur: '#5A2CA0' }),
    dark: mkP('#0B0B0B', '#171717', '#F4F4F2', { l2: 'rgba(244,244,242,.6)', l3: 'rgba(244,244,242,.3)', sep: 'rgba(255,255,255,.16)', fill: 'rgba(255,255,255,.09)', glass: 'rgba(23,23,23,.8)', gb: 'rgba(255,255,255,.16)', sh: '0 2px 10px rgba(0,0,0,.5)', red: '#FF5A4F', green: '#4CD97B', pur: '#B58CF0' }) },
  retro: { fx: [0.72, 0.35], sc: [null, ['#3F62F0', '#25B2EE', '#6CFFDF']], emo: '👾', force: 'dark', acc: ['#FFD60A', '#FFD60A'], onacc: '#1B1035', halo: ['#FF4DB8', '#5CE1FF'], halos: { workout: ['#FF4DB8', '#5CE1FF'], progress: ['#5CFF9D', '#5CE1FF'], nutrition: ['#FFD60A', '#FF4DB8'], avatar: ['#B57BFF', '#FF4DB8'], settings: ['#5CE1FF', '#B57BFF'] }, font: 'ui-monospace, "SF Mono", Menlo, monospace', lr: 0, lb: 0,
    dark: mkP('#1B1035', '#2B1B55', '#F4EEFF', { l2: 'rgba(244,238,255,.68)', l3: 'rgba(244,238,255,.34)', sep: 'rgba(244,238,255,.24)', fill: 'rgba(244,238,255,.12)', glass: 'rgba(43,27,85,.94)', gb: 'rgba(0,0,0,.7)', sh: '4px 4px 0 rgba(0,0,0,.6)', red: '#FF4D6A', green: '#5CFF9D', pur: '#B57BFF' }) },
  // v1.54 : 4 esthétiques en plus
  cosmos: { fx: [0.8, 0.3], tr: [72, 50], sc: [null, ['#2D50D2', '#1FA9E4', '#72F7D6']], emo: '🌌', force: 'dark', acc: ['#9D8CFF', '#9D8CFF'], onacc: '#0B0820', halo: ['#7B5CFF', '#28C8FF'], halos: { workout: ['#7B5CFF', '#28C8FF'], progress: ['#28C8FF', '#5CFFC8'], nutrition: ['#FF6BD5', '#7B5CFF'], avatar: ['#B45CFF', '#FF6BD5'], settings: ['#3A4BFF', '#9D8CFF'] }, font: 'ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif', lr: 22, lb: 999,
    dark: mkP('#05041A', '#100E2C', '#EEEAFF', { l2: 'rgba(225,220,255,.64)', l3: 'rgba(225,220,255,.32)', sep: 'rgba(160,140,255,.18)', fill: 'rgba(157,140,255,.14)', glass: 'rgba(16,14,44,.72)', gb: 'rgba(157,140,255,.28)', sh: '0 10px 36px rgba(40,20,120,.45)', red: '#FF5C7A', green: '#5CFFC8', pur: '#C89CFF' }) },
  zen: { fx: [0.72, 0.3], tr: [82, 64], sc: [['#D3DA9C', '#74AC78', '#17655C'], ['#5A6A2E', '#5FA56C', '#8DE6CB']], emo: '⛩️', force: null, acc: ['#C8302A', '#E5483B'], onacc: '#fff', halo: ['#E5483B', '#F2D7C9'], halos: { workout: ['#E5483B', '#F2D7C9'], progress: ['#6E8B5E', '#E8E0C8'], nutrition: ['#D9A441', '#E5483B'], avatar: ['#B56FA3', '#F2D7C9'], settings: ['#8A8378', '#E5483B'] }, font: '"Hiragino Mincho ProN", "Songti SC", "Yu Mincho", ui-serif, Georgia, serif', lr: 4, lb: 4,
    light: mkP('#F4EEE2', '#FFFCF5', '#1F1B16', { l2: 'rgba(31,27,22,.6)', l3: 'rgba(31,27,22,.3)', sep: 'rgba(31,27,22,.13)', fill: 'rgba(120,90,60,.08)', glass: 'rgba(255,252,245,.84)', gb: 'rgba(31,27,22,.12)', sh: '0 4px 18px rgba(80,60,30,.08)', red: '#C8302A', green: '#4E7D4A', pur: '#7A4E8C' }),
    dark: mkP('#12100D', '#1E1B16', '#F1EADB', { l2: 'rgba(241,234,219,.62)', l3: 'rgba(241,234,219,.3)', sep: 'rgba(241,234,219,.14)', fill: 'rgba(241,234,219,.08)', glass: 'rgba(30,27,22,.82)', gb: 'rgba(241,234,219,.12)', sh: '0 4px 18px rgba(0,0,0,.5)', red: '#E5483B', green: '#7FAE6F', pur: '#B58CC4' }) },
  glace: { fx: [0.85, 0.25], tr: [70, 48], sc: [['#9FE3DA', '#549DE2', '#5A42C4'], ['#1C7480', '#3C8DE4', '#BDA6FF']], emo: '❄️', force: null, acc: ['#1E9AD6', '#5CC8F2'], onacc: ['#fff', '#04202E'], halo: ['#7FD8FF', '#C7E9FF'], halos: { workout: ['#7FD8FF', '#C7E9FF'], progress: ['#7FFFE0', '#7FD8FF'], nutrition: ['#B8C8FF', '#E6F6FF'], avatar: ['#C7B8FF', '#7FD8FF'], settings: ['#A8C4D6', '#7FD8FF'] }, font: '"Avenir Next", -apple-system, system-ui, sans-serif', lr: 22, lb: 999,
    light: mkP('#EAF4FA', '#FAFDFF', '#0E2A3B', { l2: 'rgba(14,42,59,.6)', l3: 'rgba(14,42,59,.3)', sep: 'rgba(30,120,170,.14)', fill: 'rgba(30,154,214,.1)', glass: 'rgba(240,249,255,.78)', gb: 'rgba(255,255,255,.95)', sh: '0 10px 30px rgba(30,120,170,.14)', red: '#E5484D', green: '#1FA37A', pur: '#7A6BE0' }),
    dark: mkP('#04111A', '#0C2231', '#E8F6FF', { l2: 'rgba(232,246,255,.62)', l3: 'rgba(232,246,255,.3)', sep: 'rgba(120,210,255,.16)', fill: 'rgba(92,200,242,.12)', glass: 'rgba(8,28,42,.74)', gb: 'rgba(160,225,255,.22)', sh: '0 10px 30px rgba(0,0,0,.5)', red: '#FF6369', green: '#4FE0B0', pur: '#A99CFF' }) },
  luxe: { fx: [0.62, 0.4], tr: [80, 62], sc: [null, ['#2C6A45', '#25A286', '#86EAE0']], emo: '👑', force: 'dark', acc: ['#D4AF37', '#D4AF37'], onacc: '#1A1406', halo: ['#D4AF37', '#5A4A1A'], halos: { workout: ['#D4AF37', '#5A4A1A'], progress: ['#E8D48A', '#3A5A40'], nutrition: ['#D4AF37', '#7A1F2B'], avatar: ['#B8962E', '#3A2A5A'], settings: ['#6E6250', '#D4AF37'] }, font: 'Optima, "Avenir Next", "Gill Sans", -apple-system, system-ui, sans-serif', lr: 3, lb: 3,
    dark: mkP('#0A0907', '#15120D', '#F3EBDD', { l2: 'rgba(243,235,221,.62)', l3: 'rgba(243,235,221,.3)', sep: 'rgba(212,175,55,.2)', fill: 'rgba(212,175,55,.1)', glass: 'rgba(21,18,13,.84)', gb: 'rgba(212,175,55,.34)', sh: '0 8px 30px rgba(0,0,0,.7)', red: '#E0525E', green: '#8FBF7F', pur: '#B89CD8' }) },
  // v2.1 : Gym Girl, Gym Bro, Goth (titres avec les polices de fonts/, voir css/style.css)
  gymgirl: { fx: [0.52, 0.45], tr: [80, 62], sc: [['#A9E4D4', '#35ACC4', '#2C55A8'], ['#27608C', '#2FC0C8', '#B4F7D2']], emo: '🏋️‍♀️', force: null, acc: ['#DB1F73', '#FF7AB8'], onacc: ['#fff', '#33071C'], halo: ['#F0418F', '#8C7BB8'], halos: { workout: ['#F0418F', '#8C7BB8'], progress: ['#B98CFF', '#7FE3D0'], nutrition: ['#FF8FC8', '#C9F0A8'], avatar: ['#D46CFF', '#FF6FB5'], settings: ['#C9A8E8', '#FF9CCB'] }, font: '-apple-system, "SF Pro Display", "Helvetica Neue", system-ui, sans-serif', lr: 16, lb: 12,
    light: mkP('#F8E8EF', '#FFFFFF', '#2B1822', { l2: 'rgba(43,24,34,.62)', l3: 'rgba(43,24,34,.3)', sep: 'rgba(219,31,115,.15)', fill: 'rgba(255,111,181,.14)', glass: 'rgba(255,246,250,.78)', gb: 'rgba(255,255,255,.95)', sh: '0 10px 30px rgba(219,31,115,.18)', red: '#E5384F', green: '#1FA878', pur: '#8E5AE0' }),
    dark: mkP('#130A10', '#231520', '#FFEAF4', { l2: 'rgba(255,234,244,.64)', l3: 'rgba(255,234,244,.32)', sep: 'rgba(255,122,184,.18)', fill: 'rgba(255,122,184,.14)', glass: 'rgba(35,21,32,.74)', gb: 'rgba(255,122,184,.28)', sh: '0 10px 32px rgba(0,0,0,.55)', red: '#FF6276', green: '#5FE0AE', pur: '#C3A0FF' }) },
  gymbro: { fx: [0.72, 0.45], tr: [78, 58], sc: [null, ['#1D6152', '#2FAE68', '#C6F36A']], emo: '💪', force: 'dark', acc: ['#2A7FF0', '#2A7FF0'], onacc: '#fff', halo: ['#2A7FF0', '#0B2C63'], halos: { workout: ['#2A7FF0', '#0B2C63'], progress: ['#3FD0FF', '#1B3A78'], nutrition: ['#2A7FF0', '#1E6E4A'], avatar: ['#5B6CFF', '#2A7FF0'], settings: ['#5B6675', '#2A7FF0'] }, font: '-apple-system, "SF Pro Display", "Helvetica Neue", system-ui, sans-serif', lr: 10, lb: 10,
    dark: mkP('#090C11', '#141A23', '#EDF2F9', { l2: 'rgba(222,232,247,.62)', l3: 'rgba(222,232,247,.32)', sep: 'rgba(150,175,215,.17)', fill: 'rgba(130,165,225,.13)', glass: 'rgba(16,21,30,.76)', gb: 'rgba(150,185,240,.22)', sh: '0 8px 30px rgba(0,0,0,.65)', red: '#FF5A5F', green: '#46D98A', pur: '#9F8CFF' }) },
  goth: { fx: [0.95, 0.3], tr: [76, 56], sc: [null, ['#3A3A8C', '#7377D6', '#CFD8FF']], emo: '🦇', force: 'dark', acc: ['#D4487A', '#D4487A'], onacc: '#fff', halo: ['#8E1F4B', '#3B1C5A'], halos: { workout: ['#8E1F4B', '#3B1C5A'], progress: ['#5A2A86', '#1E2450'], nutrition: ['#8E1F4B', '#2E4438'], avatar: ['#6B2A8E', '#8E1F4B'], settings: ['#55505E', '#8E1F4B'] }, font: 'ui-serif, "New York", Georgia, serif', lr: 6, lb: 4,
    dark: mkP('#08060A', '#141017', '#EBE5EE', { l2: 'rgba(235,229,238,.62)', l3: 'rgba(235,229,238,.32)', sep: 'rgba(200,192,216,.17)', fill: 'rgba(200,192,216,.1)', glass: 'rgba(18,14,22,.82)', gb: 'rgba(200,192,216,.24)', sh: '0 8px 30px rgba(0,0,0,.75)', red: '#E0495F', green: '#7FB89A', pur: '#A98BE0' }) },
  // v2.6 : Iris, tirée de la maquette de Valentin (polices Instrument Serif, Geist et Geist Mono dans fonts/). accs : accents proposés [clair, sombre], onaccs : texte posé dessus
  iris: { fx: [0.5, 0.45], tr: [84, 68], sc: [['#F2B9CC', '#D4608F', '#7C2C66'], ['#6A2F68', '#CF5C92', '#FFC4D2']], emo: '🪻', force: null, acc: ['#6F51D6', '#B9A4FF'], onacc: ['#fff', '#14140F'], accs: { lav: ['#6F51D6', '#B9A4FF'], lime: ['#55700A', '#D4F04A'], mint: ['#12796A', '#7BE0C3'] }, halo: ['#B9A4FF', '#5B4B9C'], halos: { workout: ['#B9A4FF', '#5B4B9C'], progress: ['#9C86F0', '#7BE0C3'], nutrition: ['#B9A4FF', '#D4F04A'], avatar: ['#D9CCFF', '#8B6CF0'], settings: ['#7B766B', '#B9A4FF'] }, font: '"Geist", -apple-system, "SF Pro Text", system-ui, sans-serif', lr: 20, lb: 999,
    light: mkP('#F7F5F1', '#FFFFFF', '#0D0D0C', { l2: 'rgba(60,55,45,.68)', l3: 'rgba(60,55,45,.36)', sep: 'rgba(20,18,12,.1)', fill: 'rgba(60,50,30,.07)', glass: 'rgba(255,254,250,.8)', gb: 'rgba(20,18,12,.08)', sh: '0 8px 28px rgba(70,50,130,.1)', red: '#CF4430', green: '#2F7A4A', pur: '#6F51D6' }),
    dark: mkP('#0E0E0D', '#1A1917', '#F7F5F1', { l2: 'rgba(236,230,218,.66)', l3: 'rgba(236,230,218,.34)', sep: 'rgba(255,255,255,.09)', fill: 'rgba(255,255,255,.075)', glass: 'rgba(28,27,25,.78)', gb: 'rgba(255,255,255,.1)', sh: '0 10px 34px rgba(0,0,0,.55)', red: '#FF6F55', green: '#6CC98E', pur: '#B9A4FF' }) },
};
const LOOK_ORDER = ['classic', 'iris', 'beast', 'gymbro', 'gymgirl', 'clean', 'goth', 'neon', 'jurassic', 'mono', 'retro', 'cosmos', 'zen', 'glace', 'luxe'];
const curLook = () => LOOKS[S.settings.look] ? S.settings.look : 'classic';
const lookAccOn = () => curLook() !== 'classic' && S.settings.lookAcc !== false;
const lookForce = () => LOOKS[curLook()].force;
let lookVars = [];
// v2.6 : accents au choix pour Iris (settings.irisAcc) et fondu de l'image de fond (settings.fade : 0 nette, 1 fondue, 2 floue)
const irisAcc = () => LOOKS.iris.accs[S.settings.irisAcc] ? S.settings.irisAcc : 'lav';
const accOf = (k, dark) => (k === 'iris' ? LOOKS.iris.accs[irisAcc()] : LOOKS[k].acc)[dark ? 1 : 0];
const fadeLv = () => [0, 1, 2].includes(S.settings.fade) ? S.settings.fade : 1;
const glassLv = () => [0, 1, 2].includes(S.settings.glass) ? S.settings.glass : 1; // v2.3 : 0 non, 1 légère, 2 marquée
function applyTheme() {
  const th = S.settings.theme, lk = curLook(), L = LOOKS[lk];
  const dark = L.force ? L.force === 'dark' : (th === 'dark' || (th === 'auto' && mq.matches));
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  // Palette de l'esthétique (retirée si on revient à Classique : les couleurs d'origine du CSS reprennent)
  lookVars.forEach(k => root.style.removeProperty(k)); lookVars = [];
  const put = (k, v) => { root.style.setProperty(k, v); lookVars.push(k); };
  // v1.53 : calque de décor plein écran (motif propre à chaque esthétique, voir #lookfx dans style.css)
  if (!document.getElementById('lookfx') && document.body) { const fx = document.createElement('div'); fx.id = 'lookfx'; fx.setAttribute('aria-hidden', 'true'); document.body.prepend(fx); }
  if (lk === 'classic') delete root.dataset.look;
  else {
    root.dataset.look = lk;
    Object.entries(L[dark ? 'dark' : 'light'] || L.dark || L.light).forEach(([k, v]) => put(k, v));
    put('--lf', L.font); put('--lr', L.lr + 'px'); put('--lb', L.lb + 'px');
    put('--fxo', L.fx[0] * [.8, 1, 1.15][glassLv()]); put('--fxs', L.fx[1]); root.dataset.fade = fadeLv();
    if (lookAccOn()) put('--onacc', Array.isArray(L.onacc) ? L.onacc[dark ? 1 : 0] : L.onacc);
  }
  // v2.3 : transparence des cartes, réservée aux esthétiques qui ont un décor à montrer (L.tr = part pleine en « Légère » et « Marquée »)
  if (L.tr && glassLv()) { root.dataset.tr = glassLv(); put('--ca', L.tr[glassLv() - 1] + '%'); put('--cb', ['12px', '5px'][glassLv() - 1]); } else delete root.dataset.tr;
  // v1.88 : dégradé du bonhomme (minimum, milieu, maximum) = une portion courte du spectre, qui va avec l'esthétique sans reprendre sa couleur
  L.sc[dark ? 1 : 0].forEach((c, i) => put('--sc' + i, c));
  const accent = lookAccOn() ? accOf(lk, dark) : S.settings.accent;
  root.style.setProperty('--accent', accent);
  root.lang = S.settings.lang;
  document.querySelector('meta[name=theme-color]').content = lk !== 'classic' ? (L[dark ? 'dark' : 'light'] || L.dark || L.light)['--bg'] : dark ? '#000000' : '#f2f2f7';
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
// v1.91 : `units` (liste d'options) ajoute un choix d'unité ; le résultat devient { v, un }
function askText(title, { value = '', placeholder = '', numeric = false, msg = '', units = '' } = {}) {
  return new Promise(res => {
    const w = document.createElement('div');
    w.className = 'alert-wrap';
    w.innerHTML = `<div class="alert"><div class="alert-txt"><b>${esc(title)}</b>${msg ? `<p>${esc(msg)}</p>` : ''}<input class="alert-in${numeric ? ' mono' : ''}" ${numeric ? 'inputmode="decimal"' : 'enterkeyhint="done"'} value="${esc(value)}" placeholder="${esc(placeholder)}">${units ? `<select class="alert-un" aria-label="${t('unit')}">${units}</select>` : ''}</div><div class="alert-btns"><button data-k="0" class="cancel">${t('cancel')}</button><button data-k="1">${t('ok')}</button></div></div>`;
    const inp = w.querySelector('input');
    const sel = w.querySelector('select');
    const end = ok => { w.remove(); res(ok ? (sel ? { v: inp.value.trim(), un: sel.value } : inp.value.trim()) : null); };
    if (sel) sel.addEventListener('change', () => { inp.value = sel.value === 'g' ? value : '1'; });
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
    if (e.target.closest('input, select, textarea, .m3-free, .anat-zoom, .cp-drag, .wl-ob')) return;
    y0 = e.touches[0].clientY; dy = 0; t0 = performance.now();
  }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (y0 == null) return;
    if (sheet.rot3d) { y0 = null; sheet.style.transition = ''; sheet.style.transform = ''; return; } // v2.5 : on tourne le mannequin 3D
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
    if (dy > 120 || (dy > 40 && v > 0.6)) tryClose();
  });
  sheet.addEventListener('touchcancel', () => { if (y0 == null) return; y0 = null; sheet.style.transition = ''; sheet.style.transform = ''; });
}
// v1.68 : glisser depuis le bord gauche = page précédente (comme sur iPhone)
// Le geste appuie sur le bouton « retour » déjà à l'écran ; il ne fait rien sur un formulaire à enregistrer.
const EDGE = 28;
const UNSAVED = ['saveEdit', 'recSave', 'prodSave', 'doImport', 'saveCustomEx', 'saveBody', 'ffAdd'].map(a => `[data-a="${a}"]`).join(',');
function backTarget() {
  if (document.querySelector('.alert-wrap, .menu-wrap')) return null;
  const sh = sheets.at(-1);
  if (sh) {
    const el = sh.wrap.querySelector('.sheet');
    if (el.querySelector('.sheet-head [data-a="prodSave"]')) return null;
    const back = el.querySelector('[data-a$="Back"]');
    if (back) return { el, btn: back };
    if (el.querySelector(UNSAVED)) return null;
    const close = el.querySelector('.sheet-head [data-a="closeSheet"], .cam-x, .yr-x');
    return close ? { el, btn: close, closes: true } : null;
  }
  const m = $('main');
  const btn = m.querySelector('[data-a="wkHome"], [data-a="setOpen"][data-k=""], [data-a="progMuscle"][data-k=""]');
  return btn ? { el: m, btn } : null;
}
document.addEventListener('touchstart', e => {
  if (e.touches.length !== 1 || e.touches[0].clientX > EDGE) return;
  const node = e.target;
  if (node.closest('input, select, textarea, .cp-drag, .anat-zoom, .m3-free')) return;
  for (let n = node; n instanceof Element; n = n.parentElement) if (n.scrollLeft > 0) return; // liste qui défile de côté
  const x0 = e.touches[0].clientX, y0 = e.touches[0].clientY, t0 = performance.now();
  let tg = null, dx = 0, locked = false;
  const move = ev => {
    const x = ev.touches[0].clientX - x0, y = ev.touches[0].clientY - y0;
    if (!locked) {
      if (Math.abs(x) < 8 && Math.abs(y) < 8) return;
      tg = x > Math.abs(y) && ev.touches.length === 1 ? backTarget() : null;
      if (!tg) { stop(); return; } // geste vertical : on laisse faire
      locked = true;
    }
    ev.stopPropagation(); // pas de fermeture vers le bas en même temps
    if (ev.cancelable) ev.preventDefault();
    dx = Math.max(0, x);
    tg.el.style.transition = 'none'; tg.el.style.transform = `translateX(${dx}px)`;
  };
  const stop = () => { node.removeEventListener('touchmove', move); node.removeEventListener('touchend', end); node.removeEventListener('touchcancel', end); };
  const end = ev => {
    stop();
    if (!locked) return;
    const { el, btn, closes } = tg;
    const go = ev.type === 'touchend' && (dx > window.innerWidth * 0.35 || (dx > 40 && dx / Math.max(1, performance.now() - t0) > 0.5));
    el.style.transition = 'transform .2s ease-out';
    if (!go) { el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 220); return; }
    el.style.transform = 'translateX(100%)';
    setTimeout(() => {
      btn.click();
      // Feuille fermée : elle reste hors écran. Sinon la page précédente revient à sa place.
      if (!closes) { el.style.transition = 'none'; el.style.transform = ''; requestAnimationFrame(() => { el.style.transition = ''; }); }
    }, 180);
  };
  node.addEventListener('touchmove', move, { passive: false });
  node.addEventListener('touchend', end);
  node.addEventListener('touchcancel', end);
}, { passive: true, capture: true });
// Clé qui retrouve un champ après un nouveau rendu (id ou attributs data-*)
const focusKey = n => {
  if (!n || !/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName)) return null;
  if (n.id) return '#' + CSS.escape(n.id);
  const a = [...n.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join('');
  return a ? n.tagName.toLowerCase() + a : null;
};
const refreshLater = new Set();
function refreshSheet(i = sheets.length - 1) {
  const sh = sheets[i]; if (!sh) { if (i < 0 && tab === 'settings' && !sheets.length) render(); return; } // v1.36 : Réglages est un onglet
  // Appelé pendant un « change » (on quitte une case pour en toucher une autre) :
  // on attend que la nouvelle case ait le focus, pour pouvoir le lui rendre.
  if (inChange) {
    if (!refreshLater.has(sh)) { refreshLater.add(sh); setTimeout(() => { refreshLater.delete(sh); const k = sheets.indexOf(sh); if (k >= 0) refreshSheet(k); }); }
    return;
  }
  const el = sh.wrap.querySelector('.sheet');
  const st = el.querySelector('.sheet-body')?.scrollTop || 0, om = el.querySelector('.ob-main')?.scrollTop || 0; // ob-main : écrans de bienvenue
  const ae = document.activeElement, key = el.contains(ae) ? focusKey(ae) : null;
  let s0 = null, s1 = null; try { s0 = ae.selectionStart; s1 = ae.selectionEnd; } catch {}
  el.innerHTML = sh.render();
  const nb = el.querySelector('.sheet-body'); if (nb) nb.scrollTop = st;
  const no = el.querySelector('.ob-main'); if (no) no.scrollTop = om;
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
  if (!sheets.length && tab === 'settings') render(); // v1.36 : la page Réglages suit ce qui a changé dans une feuille
  if (!sheets.length && !S.reading?.full && wlAll()) setTimeout(readMaybe, 600); // v2.0 : configuration finie → « Tes lectures »
}
// v1.69 : fermeture demandée par l'utilisateur ; s'il a changé quelque chose dans un formulaire, on demande avant de tout perdre
async function tryClose() {
  const sh = sheets.at(-1); if (!sh) return;
  if (sh.dirty) {
    const ae = document.activeElement; if (sh.wrap.contains(ae)) ae.blur();
    if (sh.dirty(sh.wrap)) {
      const v = await ask(t('dirtyTitle'), t('dirtyMsg'), [{ label: t('continue'), value: 0, style: 'cancel' }, { label: t('discard'), value: 1, style: 'destructive' }]);
      if (!v || sheets.at(-1) !== sh) return;
    }
  }
  closeSheet();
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
const titleBar = (title, extra = '') => `<header class="lt"><h1>${esc(title)}</h1><div class="lt-btns">${extra}</div></header>`; // v1.36 : le bouton Réglages est devenu un onglet
const sec = s => `<h2 class="sec">${esc(s)}</h2>`;
const restOptions = v => (+v > 0 && !RESTS.includes(+v) ? [...RESTS, +v].sort((a, b) => a - b) : RESTS).map(r => `<option value="${r}"${+v === r ? ' selected' : ''}>${mmss(r)}</option>`).join('');
// v1.16 : repos « auto » = adapté à l'exercice ; un nombre = choix manuel ; null = suit le réglage
const autoRestOf = o => autoRest(o.exId ? exById(o.exId) : null, o.min, o.slot, mySex()); // v1.71 : selon le sexe aussi
const restOf = o => o.rest ?? (S.settings.rest === 'auto' ? autoRestOf(o) : S.settings.rest);
const restAutoLabel = o => S.settings.rest === 'auto' ? t('restAuto', mmss(autoRestOf(o))) : mmss(S.settings.rest) + ' · ' + t('default');
const restSelect = o => `<option value=""${o.rest == null ? ' selected' : ''}>${restAutoLabel(o)}</option>` + restOptions(o.rest);
const rirMode = () => S.settings.effort !== 'rpe';
const effLabel = () => rirMode() ? 'RIR' : 'RPE';
const effTxt = v => rirMode() ? 'RIR ' + nf(Math.max(0, 10 - v)) : 'RPE ' + nf(v);
const rirTxt = r => r ? `RIR ${r[0]}–${r[1]}` : '';
function rpeOptions(v) {
  let h = `<option value=""${v === '' || v == null ? ' selected' : ''}>–</option>`;
  if (rirMode()) {
    const vals = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6, 5.5, 5];
    if (v !== '' && v != null && !vals.includes(+v)) vals.push(+v);
    vals.sort((a, b) => b - a).forEach(x => { h += `<option value="${x}"${+v === x && v !== '' ? ' selected' : ''}>${nf(Math.max(0, 10 - x))}</option>`; });
    return h;
  }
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
  }).join('')}<text x="${W - 4}" y="10" text-anchor="end">${kw(max, 0)}</text></svg>`;
}

// v1.28 : onglet Avatar = buste simple (même style que les autres onglets)
ic.avatar = sv('<circle cx="12" cy="8" r="3.6"/><path d="M5 20.5c0-4 3.1-6.6 7-6.6s7 2.6 7 6.6"/>');
// ================= Navigation =================
let tab = 'workout';
const TABS = [['workout', 'tabWorkout'], ['progress', 'tabProgress'], ['nutrition', 'tabNutrition'], ['avatar', 'tabAvatar'], ['settings', 'tabSettings']]; // v1.36 : Réglages en onglet
ic.settings = sv('<path d="M18.86 10.61 L21.12 10.81 L21.12 13.19 L18.86 13.39 L17.83 15.87 L19.29 17.61 L17.61 19.29 L15.87 17.83 L13.39 18.86 L13.19 21.12 L10.81 21.12 L10.61 18.86 L8.13 17.83 L6.39 19.29 L4.71 17.61 L6.17 15.87 L5.14 13.39 L2.88 13.19 L2.88 10.81 L5.14 10.61 L6.17 8.13 L4.71 6.39 L6.39 4.71 L8.13 6.17 L10.61 5.14 L10.81 2.88 L13.19 2.88 L13.39 5.14 L15.87 6.17 L17.61 4.71 L19.29 6.39 L17.83 8.13Z"/><circle cx="12" cy="12" r="3.1"/>'); // v1.18 : Exercices rangé dans Séance ; v1.20 : Avatar
let tabLang = '';
function renderTabbar() {
  const bar = $('tabbar');
  if (tabLang !== S.settings.lang || !bar.querySelector('.tab-lens')) {
    tabLang = S.settings.lang;
    bar.innerHTML = `<span class="tab-lens" aria-hidden="true"></span>` + TABS.map(([k, l]) => `<button data-a="goTab" data-tab="${k}">${ic[k]}<span>${t(l)}</span></button>`).join('');
    bar.querySelector('.tab-lens').style.transition = 'none';
  }
  const avb = bar.querySelector('button[data-tab="avatar"]'); if (avb) avb.classList.toggle('dot', !gameReady() || claimable() > 0);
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
const VIEWS = { workout: vWorkout, progress: vProgress, nutrition: vNutrition, avatar: vAvatar, settings: () => vSettings() };
function render(anim) {
  const m = $('main');
  m.innerHTML = VIEWS[tab]();
  if (anim) { m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); }
  updateWakeLock();
  renderTabbar(); applyHalo(); // v1.37 : halo de couleur
  $('timer').innerHTML = '';
  renderTimer(); updBar();
  if (tab === 'progress' && progSel) requestAnimationFrame(zoomProg);
  if (tab === 'avatar' && gameReady() && !sheets.length) setTimeout(checkLevel, 300);
}
function renderAll() { applyTheme(); render(); sheets.forEach((_, i) => refreshSheet(i)); }

const A = {}, C = {}, I = {};
// ---- v1.70 : bandeau « Nouvelle version » avec un bouton pour mettre à jour ----
// sw.js en ligne donne la version. Ne jamais désinscrire le service worker : cela couperait les notifications.
let updNew = null, updHide = '', updBusy = false, updLast = 0;
const updNewer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
async function updCheck() { // true : nouvelle version, false : à jour, null : pas de réseau
  try {
    const r = await fetch('./sw.js?verif=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null;
    const s = await r.text(), v = s.match(/const VERSION = '([\d.]+)'/)?.[1];
    if (!v) return null;
    updLast = Date.now();
    if (!updNewer(v, VERSION)) return false;
    if (updNew?.v !== v) { updNew = { v }; updBar(); if (tab === 'settings' && !sheets.length) render(); }
    navigator.serviceWorker?.getRegistration().then(g => g?.update()).catch(() => {}); // prête d'avance
    return true;
  } catch (e) { return null; }
}
function updBar() {
  let el = $('upd');
  if (!updNew || updHide === updNew.v || S.active) { el?.remove(); return; } // jamais pendant une séance
  if (!el) { el = document.createElement('div'); el.id = 'upd'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  const key = [updNew.v, updBusy, S.settings.lang].join(); if (el.dataset.key === key) return; el.dataset.key = key;
  el.innerHTML = `<p><b>${t('updTitle')}</b><span>${updBusy ? t('updBusy') : t('updMsg', updNew.v, VERSION)}</span></p><button class="upd-go" data-a="updGo"${updBusy ? ' disabled' : ''}>${t('updGo')}</button>${updBusy ? '' : `<button class="upd-x" data-a="updLater" aria-label="${t('later')}">✕</button>`}`;
}
const updRow = () => row({ title: `<span class="acc">${updNew ? t('updGo') : t('updSearch')}</span>`, sub: updNew ? t('updMsg', updNew.v, VERSION) : '', a: updNew ? 'updGo' : 'updSearch' });
A.updLater = () => { updHide = updNew?.v || ''; updBar(); };
A.updSearch = async () => { const r = await updCheck(); if (!r) toast(t(r === false ? 'updNone' : 'updNet')); };
A.updGo = async () => {
  if (updBusy || !updNew) return;
  updBusy = true; updHide = ''; updBar(); if (S.active) toast(t('updBusy'));
  // On attend que la nouvelle version soit entièrement téléchargée et en service : c'est le service worker actif qui donne la sienne
  // (le cache, lui, existe dès le début du téléchargement, même s'il échoue ensuite).
  const ready = async () => {
    const w = (await navigator.serviceWorker.getRegistration())?.active;
    if (w?.state !== 'activated') return false;
    const v = await new Promise(res => { const ch = new MessageChannel(); ch.port1.onmessage = e => res(e.data); setTimeout(res, 1000); w.postMessage({ type: 'version' }, [ch.port2]); });
    return !!v && !updNewer(updNew.v, v);
  };
  let ok = false;
  try {
    for (let i = 0; i < 80 && !(ok = await ready()); i++) {
      if (i % 20 === 0) navigator.serviceWorker.getRegistration().then(g => g ? g.update() : navigator.serviceWorker.register('./sw.js')).catch(() => {});
      await new Promise(r => setTimeout(r, 500));
    }
  } catch (e) { ok = !('serviceWorker' in navigator); }
  if (ok) { save(); location.reload(); return; }
  updBusy = false; updBar(); toast(t('updFail'));
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = A[el.dataset.a]; if (f) { commitField(); f(el.dataset, el, e); }
});
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && C[el.dataset.c]) { inChange = true; try { C[el.dataset.c](el.dataset, el); } finally { inChange = false; } } });
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && I[el.dataset.in]) I[el.dataset.in](el.dataset, el); });

A.goTab = d => { if (tab === d.tab) { if (tab === 'workout' && S.active && !wkMin) { A.wkHome(); return; } if (tab === 'settings' && setSub) { A.setOpen({ k: '' }); return; } window.scrollTo({ top: 0, behavior: 'smooth' }); return; } tab = d.tab; if (tab === 'settings') setSub = null; window.scrollTo(0, 0); render(true); haptic(); };
A.closeSheet = () => tryClose();

// ================= Onglet Séance =================
// v1.47 : pendant une séance on peut revenir à l'accueil sans la terminer (wkMin, non gardé : à la relance on revient sur la séance)
let wkMin = false, wkScroll = 0;
A.wkHome = () => { wkScroll = window.scrollY; wkMin = true; window.scrollTo(0, 0); render(true); haptic(); };
A.wkResume = () => { wkMin = false; render(true); window.scrollTo(0, wkScroll); haptic(); };
const resumeCard = () => `<div class="pad"><button class="wk-resume" data-a="wkResume"><span class="sug-ic">${ic.play}</span><span class="sug-txt"><b>${t('wkRunning')}</b><span>${esc(S.active.name)} · <span class="mono" id="elapsed">${elapsed()}</span></span></span><span class="pill-acc">${t('wkResumeBtn')}</span></button></div>`;
// Une séance tourne déjà : reprendre, ou la remplacer par la nouvelle
async function canStart() {
  if (!S.active) return true;
  const v = await ask(t('replaceActiveTitle'), t('replaceActiveMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('wkResumeBtn'), value: 1 }, { label: t('replace'), value: 2, style: 'destructive' }]);
  if (v === 1) A.wkResume();
  if (v !== 2) return false;
  S.timer = null; liveStop(); return true;
}
function vWorkout() {
  if (S.active && !wkMin) return vActive();
  let h = titleBar(t('tabWorkout'), homePills()) + (S.active ? resumeCard() : '') + (seasonBanner() || seasonHello()); // v1.37 : bandeau de saison
  h += sec(t('fromProgram'));
  // Programmes (v1.15 : l'ancien onglet Programmes est rangé ici)
  // v1.54 : programmes actifs (p.off = désactivé) ; les désactivés sont rangés dans une liste repliée sous les autres
  const freqTag = p => E.progFreq(p) > 1 ? ` <small class="prog-fq">${t('progFreqTag', E.progFreq(p))}</small>` : '';
  const progSw = p => `<label class="prog-sw" aria-label="${t('progActive')}"><input type="checkbox" switch class="switch" data-c="progOn" data-id="${p.id}"${p.off ? '' : ' checked'}></label>`;
  const on = S.programs.filter(p => !p.off), off = S.programs.filter(p => p.off);
  on.forEach((p, k) => {
    h += `<div class="prog-head${k ? '' : ' first'}"><span>${esc(p.name)}${freqTag(p)}</span><span class="prog-btns"><button class="txt" data-a="editProgram" data-id="${p.id}">${ic.edit}${t('edit')}</button>${progSw(p)}</span></div>`;
    h += `<div class="group">${p.days.length ? p.days.map(d => { const n = d.items.filter(x => !x.exId).length; return row({ title: esc(d.name), sub: tn('nEx', d.items.length) + (d.items.length ? ' · ' + t('aboutMin', dayMins(d)) : '') + (n ? ` · <span class="acc">${tn('nToPick', n)}</span>` : '') + dayReady(d), a: 'startDay', data: { p: p.id, d: d.id }, chev: true }); }).join('') : `<div class="empty">${t('noDays')}</div>`}</div>`;
  });
  if (off.length) {
    if (!on.length) h += `<div class="group"><div class="empty">${t('progNoneActive')}</div></div>`;
    h += `<div class="pad"><button class="txt acc center home-more prog-off-btn" data-a="progOffToggle">${progOffOpen ? t('progOffHide') : tn('progOffShow', off.length)}</button></div>`;
    if (progOffOpen) h += `<div class="group prog-off">${off.map(p => `<div class="row"><div class="row-main"><div class="row-title">${esc(p.name)}</div><div class="row-sub">${tn('nProgSess', p.days.length)}${E.progFreq(p) > 1 ? ' · ' + t('progFreqTag', E.progFreq(p)) : ''} · ${t('progInactive')}</div></div><button class="txt" data-a="editProgram" data-id="${p.id}">${ic.edit}</button>${progSw(p)}</div>`).join('')}</div>`;
  }
  h += `<div class="group${S.programs.length ? ' gap' : ''}">${S.programs.length ? '' : `<div class="empty">${t('noProgramHint')}</div>`}${row({ title: `<span class="row-ic">${ic.plus}</span><span class="acc">${t('createProgram')}</span>`, a: 'progCreate', chev: true })}</div>`;
  h += `<div class="pad top"><button class="btn-primary" data-a="startEmpty">${ic.play}<span>${t('startEmpty')}</span></button></div>`;
  h += readCard() + homeCardsCapped() + mchCard(); // v1.37, v1.38 : Ton année ; sous les séances depuis la 1.43 ; v1.51 : 2 rappels visibles, le reste replié
  // v1.18 : l'ancien onglet Exercices et l'anatomie sont rangés ici, avec les outils, en 4 cases
  h += sec(t('library')) + `<div class="tiles">${tile(ic.exercises, t('exLib'), t('nExShort', allEx().length), 'openLib')}${tile(ic.body, t('anatomy'), t('nMusShort', Object.keys(MUSCLES).length), 'openAnat')}${tile(ic.plates, t('plateCalc'), t('plateCalcSub2'), 'openPlates')}${tile(ic.gauge, t('rmCalc'), t('rmCalcSub2'), 'openRm')}${tile(ic.timer, t('ivTitle'), t('ivTileSub'), 'ivOpen')}${tile(ic.chat, t('coachTitle'), t('coachTileSub'), 'coachOpen')}</div>` + `<div class="group gap">${carnetRow(t('cnTitle'), t('cnSub'), '')}${readRow()}</div>`; // v2.0 : le carnet, en libre accès, et les lectures conseillées
  const recent = [...S.workouts].sort((a, b) => b.start - a.start).slice(0, 3);
  if (recent.length) {
    h += sec(t('recentWorkouts'));
    h += `<div class="group">${recent.map(w => row({ title: esc(w.name), sub: dStr(w.start, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + dur(w.end - w.start), right: kw(E.volume(w), 0), a: 'openWorkout', data: { id: w.id }, chev: true })).join('')}</div>`;
  }
  return h;
}

// v1.36 : durée prévue d'une séance du programme (même calcul que la séance express : 40 s par série + repos, 70 s d'échauffement pour les polyarticulaires, 90 s par exercice)
function dayMins(day) {
  let s = 0;
  day.items.forEach(x => {
    const e = x.exId && exById(x.exId), comp = e ? e.category === 'compound' : true;
    const r = restOf(x.exId ? xOver(x.exId, { exId: x.exId, rest: x.rest, min: x.min, slot: x.slot }) : { rest: x.rest, min: x.min, slot: x.slot });
    s += 90 + x.sets * (40 + r) + (comp && S.settings.warmup !== false ? 70 : 0);
  });
  return Math.max(5, Math.round(s / 300) * 5);
}
let progOffOpen = false;
A.progOffToggle = () => { progOffOpen = !progOffOpen; haptic(); render(); };
A.progFreq = d => { const p = P(d.id); if (!p) return; const f = E.progFreq({ freq: d.k }); if (f > 1) p.freq = f; else delete p.freq; save(); haptic(); refreshSheet(); };
C.progOn = (d, el) => { const p = P(d.id); if (!p) return; if (el.checked) delete p.off; else p.off = true; save(); haptic(); toast(t(el.checked ? 'progOnToast' : 'progOffToast', p.name)); if (el.closest('.sheet')) refreshSheet(); else render(); };
const activePrograms = () => S.programs.filter(p => !p.off);
const tile = (icon, title, sub, a) => `<button class="tile" data-a="${a}"><span class="tile-ic">${icon}</span><b>${esc(title)}</b><span>${esc(sub)}</span></button>`;
// Petites cartes discrètes en haut de l'onglet Séance : bilan de la semaine passée, rappel de sauvegarde
const lastWeekStart = () => E.shiftWeek(E.weekStart(Date.now()), -1);
// v1.51 : jusqu'à 5 cartes de rappel s'empilaient sous « Démarrer une séance » et repoussaient la bibliothèque : on n'en montre que 2, le reste se déplie
let homeAll = false;
function homeCardsCapped() {
  const cards = (formCard() + homeCards() + yearCard()).split(/(?=<div class="pad"><div class="sug home">|<div class="pad"><button class="fg-card")/).filter(Boolean);
  let out = cards.slice(0, homeAll ? cards.length : 2).join('');
  if (cards.length > 2) out += `<div class="pad"><button class="txt acc center home-more" data-a="homeMore">${homeAll ? t('homeLess') : tn('homeMore', cards.length - 2)}</button></div>`;
  return out;
}
A.homeMore = () => { homeAll = !homeAll; render(); };
function homeCards() {
  let h = '';
  // v1.30 : une seule carte qui liste tous les questionnaires de base pas faits (matériel, programme, macros, compléments)
  const left = [!gearSet() && t('stepGear'), !S.programs.length && t('stepProgram'), !S.nutri.targets && t('stepMacros'), !S.suppA && t('stepSupps')].filter(Boolean);
  if (left.length && !S.setupHide && S.welcomeSeen) h += homeCard(ic.spark, t('setupTitle'), left.join(' · '), t('continue'), 'welcomeOpen', 'welcomeSkip');
  h += wgHome(); // v2.6 : matin de pesée
  h += gapHome(); // v2.6 : profil qui ne colle plus avec les vraies données
  h += bilanCard(); // v1.33
  const lw = lastWeekStart();
  if ((S.recapSeen || 0) < lw) {
    const r = E.weekRecap(S.workouts, exById, lw);
    if (r.count) h += homeCard(ic.recap, t('recapReady'), tn('nWorkouts', r.count) + (r.prs.length ? ' · ' + tn('nRecords', r.prs.length) : ''), t('see'), 'openRecap', 'skipRecap', { w: lw });
  }
  // v1.25 : exercices qui stagnent depuis 3 séances → semaine plus légère proposée
  const st = stalledList();
  if (st.length) h += homeCard(ic.pause, t('stallTitle'), t('stallSub', st.slice(0, 2).map(id => exName(id)).join(', ') + (st.length > 2 ? ' +' + (st.length - 2) : '')), t('stallLight'), 'stallLight', 'stallLater');
  const first = S.workouts.reduce((m, w) => Math.min(m, w.start), Infinity);
  if (E.backupDue({ last: S.lastBackup, snooze: S.backupSnooze, count: S.workouts.length, first: isFinite(first) ? first : 0 })) {
    h += homeCard(ic.save, t('backupDue'), S.lastBackup ? t('lastBackupAgo', daysAgo(S.lastBackup)) : t('neverBackedUp'), t('backupNow'), 'exportData', 'snoozeBackup');
  }
  return h;
}
const homeCard = (icon, title, sub, btn, a, x, data = {}) => `<div class="pad"><div class="sug home"><span class="sug-ic">${icon}</span><span class="sug-txt"><b>${esc(title)}</b><span>${esc(sub)}</span></span><button class="sug-btn" data-a="${a}"${Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`).join('')}>${esc(btn)}</button><button class="sug-x" data-a="${x}" aria-label="${t('ignore')}">${ic.x}</button></div></div>`;
const daysAgo = ts => Math.max(0, Math.floor((Date.now() - ts) / 864e5));
A.welcomeSkip = () => { S.setupHide = true; save(); render(); };
A.skipRecap = () => { S.recapSeen = lastWeekStart(); save(); render(); };
A.snoozeBackup = () => { S.backupSnooze = Date.now(); save(); render(); };
// v1.25 : stagnation (S.light = {exId: fin de la semaine légère}, S.stallSeen = {exId: date de la séance déjà signalée})
const lightOn = id => (S.light?.[id] || 0) > Date.now();
function stalledList() {
  const ids = [...new Set(S.workouts.filter(w => Date.now() - w.start < 21 * 864e5).flatMap(w => w.exercises.map(e => e.exId)))];
  return ids.filter(id => { if (noRecords(id) || lightOn(id)) return false; const r = E.stall(E.sessionsFor(S.workouts, id)); return r && (S.stallSeen?.[id] || 0) < E.sessionsFor(S.workouts, id)[0].date; });
}
A.stallLight = async () => {
  const ids = stalledList(); if (!ids.length) return;
  const ok = await ask(t('stallTitle'), t('stallExpl', ids.map(id => exName(id)).join(', ')), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('stallLight'), value: 1 }]);
  if (!ok) return;
  S.light = S.light || {}; ids.forEach(id => { S.light[id] = Date.now() + 7 * 864e5; });
  save(); haptic(); render(); toast(t('stallOn'));
};
A.stallLater = () => { S.stallSeen = S.stallSeen || {}; stalledList().forEach(id => { S.stallSeen[id] = E.sessionsFor(S.workouts, id)[0].date; }); save(); render(); };

function mkEx(exId, it) {
  // Hors programme : fourchette logique selon l'exercice (v1.15) et suggestion de progression quand même
  const r = defRange(exById(exId)), n = it?.sets || 3;
  const o = { rest: it?.rest ?? null, min: it?.min ?? r.min, max: it?.max ?? r.max }; // v2.6 : le choix personnel (S.exSet) passe devant, o garde le réglage d'avant
  return { exId, notes: '', ...xOver(exId, o), ...(xHas(exId) && { o }), inc: it?.inc ?? defInc(exId), prog: true, ss: !!it?.ss,
    sets: Array.from({ length: n }, () => ({ w: '', r: '', rpe: '', type: 'n', done: false })) };
}
function quickToggles() {
  const so = S.settings.sound, vi = S.settings.timerVib !== false;
  return `<button class="qt${so ? ' on' : ''}" data-a="qSound" aria-pressed="${so}">${so ? ic.sound : ic.soundOff}<span>${t(so ? 'qSoundOn' : 'qSoundOff')}</span></button><button class="qt${vi ? ' on' : ''}" data-a="qVib" aria-pressed="${vi}">${vi ? ic.vib : ic.vibOff}<span>${t(vi ? 'qVibOn' : 'qVibOff')}</span></button>`;
}
A.qSound = () => { S.settings.sound = !S.settings.sound; save(); if (S.settings.sound) { unlockAudio(); beep(); } document.querySelectorAll('.quick').forEach(q => { q.innerHTML = quickToggles(); }); haptic(); };
A.qVib = () => { S.settings.timerVib = S.settings.timerVib === false; save(); if (S.settings.timerVib) timerBuzz(); document.querySelectorAll('.quick').forEach(q => { q.innerHTML = quickToggles(); }); };
A.startEmpty = async () => { if (!await canStart()) return; wkMin = false; S.active = { id: uid(), start: Date.now(), name: t('freeWorkout'), notes: '', free: true, exercises: [] }; save(); render(); window.scrollTo(0, 0); };
A.startDay = async d => {
  if (!await canStart()) return;
  const p = S.programs.find(x => x.id === d.p), day = p?.days.find(x => x.id === d.d);
  if (!day) return;
  if (day.items.some(it => !it.exId)) { startPick(p.id, day.id); return; }
  beginDay(p, day);
};
function beginDay(p, day) {
  wkMin = false;
  S.active = { id: uid(), start: Date.now(), name: day.name, programId: p.id, dayId: day.id, plan: day.items.filter(it => it.exId).map(it => it.exId), planN: Object.fromEntries(day.items.filter(it => it.exId).map(it => [it.exId, Math.max(+it.sets || 0, ...Object.values(it.altSet || {}).map(c => +c.sets || 0))])), notes: '', exercises: day.items.filter(it => it.exId).map(it => { const g = altGroup(it); if (g.length < 2) return mkEx(it.exId, it); const id = E.altNext(g, S.workouts, it.altMode), ex = mkEx(id, { ...altCfg(it, id), ss: it.ss }); ex.alt = g; ex.altCfg = Object.fromEntries(g.map(x => [x, altCfg(it, x)])); ex.altW = altWeek(g, it.altMode); return ex; }) };
  save(); render(); window.scrollTo(0, 0);
}
// v1.77 : « semaine 2 / 5 » dans la carte de séance, pour une alternance toutes les N semaines
const altWeek = (g, mode) => { const n = E.altWeeks(mode); if (!n) return null; const inf = E.altInfo(g, S.workouts, mode); return { k: inf.left ? Math.min(n, n - Math.ceil(inf.left / 7) + 1) : 1, n }; };
// v1.52 : exercice en alternance (it.alt = 1 ou 2 autres exercices, faits à tour de rôle d'une séance à l'autre)
const altGroup = it => it?.exId ? [it.exId, ...(it.alt || []).filter(x => x && x !== it.exId)] : [];
// v1.55 : chaque exercice de l'alternance a ses propres séries, fourchette, incrément et repos (it.altSet[id]) ;
// anciennes données sans altSet : réglages de l'exercice principal
const altCfg = (it, id) => { const c = id !== it.exId && it.altSet?.[id]; return { sets: c?.sets ?? it.sets, min: c?.min ?? it.min, max: c?.max ?? it.max, inc: c?.inc ?? it.inc, rest: c ? c.rest ?? null : it.rest ?? null }; };
const altObj = (it, id) => { it.altSet = it.altSet || {}; return it.altSet[id] = it.altSet[id] || altCfg(it, id); };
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
  h += `<div class="wk-back"><button class="txt acc" data-a="wkHome">${ic.left}<span>${t('tabWorkout')}</span></button></div>`;
  h += `<div class="pad"><input class="title-input" value="${esc(w.name)}" data-c="wName" aria-label="${t('workoutName')}"></div>`;
  h += `<div class="quick">${quickToggles()}</div>`;
  h += sigCard(w); // v2.6
  h += expressBox(w);
  if (!w.exercises.length) h += w.free ? sgHtml(w) : `<div class="pad"><div class="hint">${t('emptyWorkoutHint')}</div></div>`;
  w.exercises.forEach((ex, i) => { h += exCard(ex, i, w); });
  if (w.exercises.length) h += sgHtml(w); // v1.72
  h += `<div class="pad"><button class="btn-tinted" data-a="addExToWorkout">${ic.plus}<span>${t('addExercise')}</span></button></div>`;
  h += sec(t('workoutNotes')) + `<div class="group"><textarea class="notes" rows="3" placeholder="${t('notesPh')}" data-c="wNotes">${esc(w.notes)}</textarea></div>`;
  return h;
}

// ================= Séance vide : idées d'exercices (v1.72) =================
// 1) exercices sautés dans les séances du programme des 7 derniers jours ; 2) muscles prioritaires (settings.prio) ;
// 3) muscles sous 10 séries pondérées par semaine (repère de Schoenfeld 2017, déjà utilisé pour les splits et GEN_TARGETS).
// Muscle travaillé il y a moins de 48 h : pas dans « Pas assez de séries » (reps en baisse nette à 24 h, plus à 48 h en moyenne, McLester 2003)
const SG_MIN = 10, SG_MAX = 20, SG_REST = 48;
const SG_SLOT = { pecs: 'pec_i', dos: 'lats', delt_lat: 'delt_lat', delt_post: 'delt_post', biceps: 'bi', triceps: 'tri', quads: 'quad_i', ischios: 'ham_curl', fessiers: 'glutes', mollets: 'calves', abdos: 'abs' };
let sg = { w: null, sel: [], swap: {}, open: false };
const myPrio = () => (Array.isArray(S.settings.prio) ? S.settings.prio : []).filter(k => PRIO[k]);
const prioName = k => qzLabel(QZ.find(x => x.k === 'prio').o.find(o => o[0] === k));
// Séries par semaine et par muscle : programme suivi + ce qui a été fait en plus (sans programme : les 7 derniers jours), + la séance en cours
function sgVolume(w, since) {
  const p = followedProgram(), tot = p ? { ...E.programVolume(p, exById, sl => SLOTS[sl]?.m).w } : {};
  const planned = !!p && Object.keys(tot).length > 0;
  const own = e => planned && e.from === p.id; // rattrapage : déjà compté dans le programme
  const list = S.workouts.filter(x => x.start >= since && !(planned && x.programId === p.id)).map(x => ({ ...x, exercises: x.exercises.filter(e => !own(e)) }));
  list.push({ start: w.start, exercises: w.exercises.filter(e => !own(e)).map(e => ({ exId: e.exId, sets: e.sets.filter(s => s.type !== 'w').map(() => ({ done: true, type: 'n' })) })) });
  for (const [m, n] of Object.entries(E.muscleVolume(list, exById, 0).w)) tot[m] = (tot[m] || 0) + n;
  return { tot, planned, any: planned || list.length > 1 };
}
// « Ne plus proposer » : settings.sgNo = { ex: [ids], m: [muscles] }
const sgNo = () => ({ ex: S.settings.sgNo?.ex || [], m: S.settings.sgNo?.m || [] });
// Exercice conseillé pour un muscle : faisable avec son matériel, d'abord ceux qu'il connaît déjà
function sgPick(m, used) {
  const slot = SG_SLOT[m], known = new Set([...S.workouts.slice(-40).flatMap(x => x.exercises.map(e => e.exId)), ...activePrograms().flatMap(p => p.days.flatMap(d => d.items.map(i => i.exId)))]);
  const no = sgNo().ex; let best = null, bs = -1;
  for (const e of allEx()) {
    if (used.has(e.id) || no.includes(e.id) || !e.primaryMuscles.includes(m) || E.coefOf(e, m) !== 1 || !canDo(e)) continue;
    const s = (slotMatch(slot, e) ? 4 : 0) + (known.has(e.id) ? 3 : 0) + (EXERCISES.indexOf(e) >= 0 && EXERCISES.indexOf(e) < BASE_N ? 1 : 0);
    if (s > bs) { bs = s; best = e; }
  }
  return best;
}
function sgData(w) {
  const since = Date.now() - 7 * 864e5, used = new Set(w.exercises.map(e => e.exId));
  const wk = Object.fromEntries(recovery().filter(x => x.hard != null && x.hard < 72).map(x => [x.m, x.hard])), no = sgNo();
  const missed = E.missedItems(S.workouts, id => { const p = P(id); return p && !p.off ? p : null; }, exById, since).map(x => {
    const g = altGroup(x.it); if (g.some(id => used.has(id)) || used.has(x.id)) return null;
    const id = x.id || E.altNext(g, S.workouts, x.it.altMode), e = exById(id); if (!e || no.ex.includes(id)) return null;
    if (x.left < x.want && lightOn(id)) return null; // semaine légère : une série de moins, c'est voulu
    used.add(id);
    const hs = e.primaryMuscles.map(m => wk[m]).filter(v => v != null), c = g.includes(id) ? altCfg(x.it, id) : { min: x.it.min, max: x.it.max };
    return { k: 'x:' + id, id, cfg: { ...c, sets: x.left }, from: x.program.id, sub: t('sgFrom', x.day.name, dStr(x.date, { weekday: 'long' })) + (x.left < x.want ? ' · ' + tn('sgPart', x.want - x.left, x.want) : ''), h: hs.length ? Math.min(...hs) : null };
  }).filter(Boolean).slice(0, 8);
  const { tot, planned, any } = sgVolume(w, since);
  const has = m => w.exercises.some(e => E.coefOf(exById(e.exId), m) === 1); // déjà travaillé directement dans cette séance
  const mk = (kind, m, sets, name) => {
    const k = kind + ':' + m, sw = sg.swap[k], e = sw && !used.has(sw) ? exById(sw) : sgPick(m, used); if (!e) return null;
    used.add(e.id);
    return { k, id: e.id, m, cfg: { sets }, h: wk[m] ?? null, sub: name + ' · ' + t(planned ? 'sgPlanned' : 'sgDone7', fmtSets(tot[m] || 0)) };
  };
  const prio = myPrio().map(k => [k, PRIO[k].main]).filter(([, m]) => !has(m) && (tot[m] || 0) < SG_MAX).map(([k, m]) => mk('p', m, 3, prioName(k))).filter(Boolean).sort((a, b) => (a.h != null && a.h < SG_REST) - (b.h != null && b.h < SG_REST));
  const pm = myPrio().map(k => PRIO[k].main);
  const low = !any ? [] : Object.keys(SG_SLOT).filter(m => !pm.includes(m) && !has(m) && SG_MIN - (tot[m] || 0) >= 1.5 && !(wk[m] < SG_REST) && !no.m.includes(m))
    .sort((a, b) => (tot[a] || 0) - (tot[b] || 0)).slice(0, 4).map(m => mk('l', m, Math.min(4, Math.max(2, Math.ceil(SG_MIN - (tot[m] || 0)))), L(MUSCLES[m]))).filter(Boolean);
  return { missed, prio, low, planned };
}
const sgPlan = x => { const e = exById(x.id), r = defRange(e); const c = xOver(x.id, x.cfg); return `${x.cfg.sets} × ${c.min ?? r.min}–${c.max ?? r.max} ${e.timed ? 's' : 'reps'}`; };
function sgHtml(w) {
  if (!w.free) return '';
  if (sg.w !== w.id) sg = { w: w.id, sel: [], swap: {}, open: false };
  if (w.exercises.length && !sg.open) return `<div class="pad sg-more"><button class="txt acc center" data-a="sgShow">${ic.spark}<span>${t('sgMore')}</span></button></div>`;
  const d = sgData(w), all = [...d.missed, ...d.prio, ...d.low];
  const rp = recovery(), pctAt = h => rp.find(y => y.hard === h)?.pct ?? 100;
  sg.sel = sg.sel.filter(k => all.some(x => x.k === k));
  const line = x => { const on = sg.sel.includes(x.k), seen = x.h != null;
    return `<div class="sg-row${on ? ' on' : ''}"><button class="sg-main" data-a="sgToggle" data-k="${esc(x.k)}" aria-pressed="${on}"><span class="qz-box${on ? ' on' : ''}">${on ? ic.check : ''}</span><span class="sg-t"><b>${esc(exName(x.id))}</b><small>${esc(x.sub)}</small><small>${sgPlan(x)}${seen ? ` · <span class="${x.h < SG_REST ? 'sg-tired' : ''}">${t('sgTired', x.h, x.m ? rp.find(y => y.m === x.m)?.pct ?? 100 : pctAt(x.h))}</span>` : ''}</small></span></button>${x.m ? `<button class="icon-btn sm" data-a="sgSwap" data-k="${esc(x.k)}" data-m="${x.m}" data-id="${esc(x.id)}" aria-label="${t('swapEx')}">${ic.swap}</button>` : ''}<button class="icon-btn sm sg-x" data-a="sgHideEx" data-k="${esc(x.k)}" data-id="${esc(x.id)}" aria-label="${t('sgNever')}">${ic.x}</button></div>`; };
  const block = (title, l, foot = '') => l.length ? sec(title) + `<div class="group sg">${l.map(line).join('')}</div>${foot ? `<p class="foot">${foot}</p>` : ''}` : '';
  let h = '';
  if (d.missed.length) h += block(t('sgMissed'), d.missed, t('sgMissedFoot'));
  h += block(t('sgPrio'), d.prio);
  h += `<div class="pad"><button class="txt acc sg-prio" data-a="prioOpen">${ic.target}<span>${t(myPrio().length ? 'sgPrioEdit' : 'sgPrioSet')}</span></button></div>`;
  h += block(t('sgLow'), d.low, t(d.planned ? 'sgLowFoot' : 'sgLowFoot7', SG_MIN));
  if (sg.sel.length) h += `<div class="pad top sg-go"><button class="btn-primary" data-a="sgAdd">${ic.plus}<span>${tn('pkAddN', sg.sel.length)}</span></button></div>`;
  if (w.exercises.length) h += `<div class="pad sg-more"><button class="txt acc center" data-a="sgShow"><span>${t('sgHide')}</span></button></div>`;
  return h;
}
A.sgShow = () => { sg.open = !sg.open; sg.sel = []; haptic(); render(); };
A.sgToggle = d => { const i = sg.sel.indexOf(d.k); if (i >= 0) sg.sel.splice(i, 1); else sg.sel.push(d.k); haptic(); render(); };
A.sgSwap = d => openSlotPicker(SG_SLOT[d.m], d.id, id => {
  const x = sgData(S.active);
  if (id !== d.id && (S.active.exercises.some(e => e.exId === id) || [...x.missed, ...x.prio, ...x.low].some(y => y.id === id))) { toast(t('sgDup')); return; }
  sg.swap[d.k] = id; if (!sg.sel.includes(d.k)) sg.sel.push(d.k); render(); });
A.sgAdd = () => {
  const w = S.active; if (!w) return;
  const d = sgData(w), all = [...d.missed, ...d.prio, ...d.low];
  sg.sel.forEach(k => { const x = all.find(y => y.k === k); if (x) w.exercises.push({ ...mkEx(x.id, x.cfg), ...(x.from ? { from: x.from } : {}) }); });
  sg.sel = []; sg.open = false; save(); haptic(); render(); window.scrollTo(0, 0);
};
// v1.73 : ne plus proposer un exercice (ou un muscle de « Pas assez de séries ») ; annulable dans Réglages → Programme
A.sgHideEx = async d => {
  const low = d.k[0] === 'l', m = d.k.slice(2);
  const v = await ask(t('sgNeverQ'), t('sgNeverMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: exName(d.id), value: 1 }, ...(low ? [{ label: t('sgNeverMus', L(MUSCLES[m])), value: 2 }] : [])]);
  if (!v) return;
  const no = sgNo(), l = v === 2 ? no.m : no.ex, x = v === 2 ? m : d.id;
  S.settings.sgNo = { ex: [...no.ex], m: [...no.m], [v === 2 ? 'm' : 'ex']: [...new Set([...l, x])] };
  delete sg.swap[d.k]; sg.sel = sg.sel.filter(k => k !== d.k);
  save(); haptic(); render(); toast(t('sgNeverOk'));
};
const sgNoCount = () => sgNo().ex.length + sgNo().m.length;
A.sgNoOpen = () => openSheet(() => {
  const no = sgNo(), line = (title, kind, id) => `<div class="row"><div class="row-main"><div class="row-title">${esc(title)}</div></div><button class="txt acc" data-a="sgBackOn" data-k="${kind}" data-id="${esc(id)}">${t('sgAgain')}</button></div>`;
  const rows = [...no.ex.map(id => line(exName(id), 'ex', id)), ...no.m.map(m => line(t('sgMusTag', L(MUSCLES[m])), 'm', m))];
  return sheetHead(t('sgNoRow'), '', doneBtn()) + `<div class="sheet-body"><div class="group top">${rows.join('') || `<div class="empty">${t('sgNoNone')}</div>`}</div><p class="foot">${t('sgNoFoot')}</p></div>`;
}, { onClose: render });
A.sgBackOn = d => { const no = sgNo(); S.settings.sgNo = { ...no, [d.k]: no[d.k].filter(x => x !== d.id) }; save(); haptic(); refreshSheet(); };
// Muscles prioritaires : repris du questionnaire de programme, modifiables ici et dans Réglages → Programme
A.prioOpen = () => openSheet(() => sheetHead(t('sgPrio'), '', doneBtn()) + `<div class="sheet-body"><div class="qz-head"><h2 class="qz-q">${t('qzPrio')}</h2><p class="qz-sub">${t('qzPrioSub', 3)}</p></div><div class="qz-opts grid">${QZ.find(x => x.k === 'prio').o.map(o => qzOpt(o, myPrio().includes(o[0]), true, 'prioPick')).join('')}</div><p class="foot">${t('prioFoot')}</p></div>`, { onClose: render });
A.prioPick = d => {
  const l = myPrio(), i = l.indexOf(d.v);
  if (i >= 0) l.splice(i, 1); else if (l.length >= 3) { toast(t('qzMax', 3)); return; } else l.push(d.v);
  S.settings.prio = l; save(); haptic(); refreshSheet();
};

// v1.35 : séance express (~30 min) : 2 séries de travail par exercice, 1 échauffement max, repos raccourcis, puis on retire les derniers exercices si besoin
const EXP_MAX = 30 * 60;
function estSecs(w) { // ~40 s par série + repos, ~1 min 30 pour passer d'un exercice à l'autre
  return w.exercises.reduce((a, ex) => a + 90 + ex.sets.reduce((b, st) => b + (st.type === 'w' ? 70 : 40 + restOf(ex)), 0), 0);
}
const anyDone = w => w.exercises.some(ex => ex.sets.some(st => st.done));
function expressBox(w) {
  if (w.exp) return `<div class="pad exp-box"><p class="foot">${t('expOn', Math.round(estSecs(w) / 60))}</p>${anyDone(w) ? '' : `<button class="txt acc" data-a="wkFull">${t('expUndo')}</button>`}</div>`;
  if (anyDone(w) || w.exercises.length < 2 || estSecs(w) <= EXP_MAX + 120) return '';
  return `<div class="pad exp-box"><button class="btn-tinted" data-a="wkExpress">${ic.clock}<span>${t('expAsk', Math.round(estSecs(w) / 60))}</span></button></div>`;
}
A.wkExpress = () => {
  const w = S.active; if (!w || anyDone(w)) return;
  w.full = JSON.parse(JSON.stringify(w.exercises));
  for (const ex of w.exercises) {
    const warm = ex.sets.filter(st => st.type === 'w').slice(0, 1), work = ex.sets.filter(st => st.type !== 'w');
    ex.sets = [...warm, ...work.slice(0, Math.min(2, work.length))];
    const e = exById(ex.exId);
    ex.rest = Math.min(restOf(ex), e?.category === 'compound' ? 120 : 75);
  }
  while (w.exercises.length > 2 && estSecs(w) > EXP_MAX) w.exercises.pop();
  w.exp = true; save(); haptic(); render();
};
A.wkFull = () => { const w = S.active; if (!w?.full || anyDone(w)) return; w.exercises = w.full; delete w.full; delete w.exp; save(); haptic(); render(); };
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
const sugOpts = ex => ({ ...ex, assist: !!exById(ex.exId).assist, count: ex.sets.filter(s => s.type !== 'w').length });
// Pas de 1RM ni de records de charge pour les exercices assistés ou chronométrés
const noRecords = id => { const e = exById(id); return !!(e.assist || e.timed); };
// v1.54 : supersets bien visibles. ssInfo(liste, i) → { g: 'A', pos: 1, n: 2, first, last } ou null (exercices reliés par .ss au suivant)
function ssInfo(list, i) {
  const linked = x => x > 0 && list[x - 1]?.ss;
  if (!list[i]?.ss && !linked(i)) return null;
  let a = i; while (linked(a)) a--;
  let b = i; while (list[b]?.ss && b < list.length - 1) b++;
  let g = 0; for (let k = 0; k < a; k++) if (list[k].ss && !linked(k)) g++;
  return { g: String.fromCharCode(65 + g % 26), pos: i - a + 1, n: b - a + 1, first: i === a, last: i === b };
}
const ssCls = si => si ? ` ss${si.first ? ' ss-first' : ''}${si.last ? ' ss-last' : ''}` : '';
const ssTag = si => si ? `<div class="ss-tag">${ic.link}<span>${t('superset')} ${si.g}</span><b class="ss-pos">${si.g}${si.pos}<small>/${si.n}</small></b></div>` : '';
function exCard(ex, i, w) {
  const sess = E.sessionsFor(S.workouts, ex.exId);
  const sug = ex.sugDone || exById(ex.exId).timed ? null : lightOn(ex.exId) ? E.lightWeek(sess, sugOpts(ex)) : ex.prog ? E.suggest(sess, sugOpts(ex)) : null;
  const si = ssInfo(w.exercises, i);
  const rest = restOf(ex);
  let h = `<section class="card ex-card${ssCls(si)}">`;
  h += ssTag(si);
  h += `<div class="ex-head"><button class="ex-name" data-a="exDetail" data-id="${ex.exId}">${esc(exName(ex.exId))}</button><button class="icon-btn sm" data-a="exMenu" data-i="${i}" aria-label="${t('more')}">${ic.more}</button></div>`;
  if (ex.alt?.length > 1) h += `<button class="alt-tag" data-a="exAlt" data-i="${i}">${ic.swap}<span>${t('altTag', ex.alt.filter(x => x !== ex.exId).map(exName).join(', '))}${ex.altW ? ' · ' + t('altWk', ex.altW.k, ex.altW.n) : ''}</span></button>`;
  const rir = rirTarget(exById(ex.exId), ex.min);
  if (ex.prog || rir) h += `<div class="ex-target">${ex.prog ? `<span>${t(exById(ex.exId).timed ? 'targetSec' : 'target', ex.min, ex.max)}</span>` : ''}${xTag(ex.exId)}${rir ? `<button class="rir-chip" data-a="rirInfo" data-id="${ex.exId}">${rirTxt(rir)}${ic.info}</button>` : ''}</div>`;
  const ln = E.lastNote(S.workouts, ex.exId);
  if (ln) h += `<div class="last-note">${ic.note}<span><b>${t('lastTime', dStr(ln.date))}</b> ${esc(ln.text)}</span></div>`;
  if (sug) h += sugBadge(sug, i);
  const wu = warmupFor(ex);
  if (wu) h += `<div class="sug wu"><span class="sug-ic">${ic.flame}</span><span class="sug-txt">${t('warmupFor', nf(wu.work))} <span class="mono">${wu.map(x => kw(x.w) + '\u00a0×\u00a0' + x.r).join(' · ')}</span></span><button class="sug-btn" data-a="addWarmup" data-i="${i}">${t('add')}</button><button class="sug-x" data-a="dismissWarmup" data-i="${i}" aria-label="${t('ignore')}">${ic.x}</button></div>`;
  h += `<div class="sets"><div class="set-row head"><span>${t('set')}</span><span>${t('previous')}</span><span>${uW()}</span><span>${t(exById(ex.exId).timed ? 'secs' : 'reps')}</span><span>${effLabel()}</span><span></span></div>`;
  let n = 0;
  ex.sets.forEach((s, j) => {
    const label = s.type === 'n' ? String(++n) : t('type_' + s.type + '_s');
    const p = prevFor(ex, j, sess);
    h += `<div class="set-row${s.done ? ' done' : ''}${setMissing(ex, s) ? ' miss' : ''}">
      <button class="set-type t-${s.type}" data-a="setType" data-i="${i}" data-j="${j}" aria-label="${t('setType')}">${label}</button>
      <button class="prev mono" data-a="usePrev" data-i="${i}" data-j="${j}">${p ? nw(p.w) + '×' + p.r : '–'}</button>
      <input class="mono" inputmode="decimal" enterkeyhint="next" placeholder="${p ? esc(nw(p.w)) : ''}" value="${esc(s.w === '' ? '' : nw(s.w, 2))}" data-c="setW" data-i="${i}" data-j="${j}" aria-label="${uW()}">
      <input class="mono" inputmode="numeric" enterkeyhint="done" placeholder="${p ? esc(p.r) : ''}" value="${esc(s.r)}" data-c="setR" data-i="${i}" data-j="${j}" aria-label="${t('reps')}">
      <select class="mono" data-c="setRpe" data-i="${i}" data-j="${j}" aria-label="${effLabel()}">${rpeOptions(s.rpe)}</select>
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
  else if (s.kind === 'reps') { txt = s.set < 0 ? t('sugSame', nf(s.weight)) : t('sugReps', nf(s.weight), s.set + 1); icon = ic.plus; }
  else if (s.kind === 'light') { txt = t('sugLight', nf(s.weight)); icon = ic.pause; }
  else { txt = t('sugHold', nf(s.weight), nf(s.deload)); icon = ic.pause; }
  return `<div class="sug"><span class="sug-ic">${icon}</span><span class="sug-txt">${txt}</span><button class="sug-btn" data-a="applySug" data-i="${i}">${s.kind === 'hold' ? t('keep') : t('apply')}</button>${s.kind === 'hold' ? `<button class="sug-btn alt" data-a="applySug" data-i="${i}" data-deload="1">${s.deload > s.weight ? '+5 %' : '−5 %'}</button>` : ''}<button class="sug-x" data-a="dismissSug" data-i="${i}" aria-label="${t('ignore')}">${ic.x}</button></div>`;
}

const AX = d => S.active.exercises[+d.i];
// v1.69 : sur iPhone, toucher un bouton ne valide pas toujours le champ en cours : on l'enregistre avant l'action
const WK_FIELDS = ['setW', 'setR', 'exNote', 'wName', 'wNotes'];
function commitField() {
  const el = document.activeElement;
  if (!S.active || !el?.dataset || !WK_FIELDS.includes(el.dataset.c) || el.value === el.defaultValue || !el.closest('#main')) return;
  C[el.dataset.c](el.dataset, el); el.defaultValue = el.value;
}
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
    if (el.dataset.c === 'setW' && el.value !== el.defaultValue) s.w = wIn(el.value); // v1.69 : lu en lb si besoin, et seulement s'il a changé
    if (el.dataset.c === 'setR' && el.value !== el.defaultValue) { const v = pn(el.value); s.r = v === '' ? '' : Math.round(v); }
    if (el.dataset.c === 'setRpe') s.rpe = el.value === '' ? '' : +el.value;
  });
}
C.wName = (d, el) => { S.active.name = el.value.trim() || t('freeWorkout'); save(); };
C.wNotes = (d, el) => { S.active.notes = el.value; save(); };
A.setUnit = d => { S.settings.unit = d.k === 'lb' ? 'lb' : 'kg'; save(); haptic(); render(); if (sheets.length) refreshSheet(); };
C.setW = (d, el) => { AX(d).sets[+d.j].w = wIn(el.value); el.defaultValue = el.value; save(); };
C.setR = (d, el) => { const v = pn(el.value); AX(d).sets[+d.j].r = v === '' ? '' : Math.round(v); el.defaultValue = el.value; save(); };
C.setRpe = (d, el) => { AX(d).sets[+d.j].rpe = el.value === '' ? '' : +el.value; save(); };
C.exNote = (d, el) => { AX(d).notes = el.value; save(); };

A.toggleSet = d => {
  const i = +d.i, j = +d.j, ex = S.active.exercises[i], s = ex.sets[j];
  syncRow(i, j);
  if (!s.done) {
    const p = prevFor(ex, j);
    if (s.w === '' && p) s.w = +p.w;
    if (s.r === '' && p) s.r = +p.r;
    // v1.17 : on peut valider sans reps ni poids (oubli) ; prévenu à la fin de la séance
    if (s.w === '' && !needW(ex.exId)) s.w = 0;
    s.done = true; haptic();
    // v1.75 : 1 min entre deux échauffements, jusqu'à 2 min avant la 1re série de travail (protocole NSCA)
    if (!ex.ss) startTimer(s.type === 'w' ? Math.min(ex.sets[j + 1]?.type === 'w' ? 60 : 120, restOf(ex)) : restOf(ex), ex.exId);
    save(); renderCard(i, String(j)); showNext(i, j); return;
  } else s.done = false;
  save(); renderCard(i);
};
// v1.69 : la série suivante ne reste pas cachée sous le minuteur ou l'avatar
function showNext(i, j) {
  const k = S.active.exercises[i].sets.findIndex((x, n) => n > j && !x.done), el = $('timer');
  if (k < 0 || el.hidden || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  const r = document.querySelector(`#main .check[data-i="${i}"][data-j="${k}"]`)?.closest('.set-row')?.getBoundingClientRect();
  const top = (el.querySelector('.buddy') || el).getBoundingClientRect().top - 8;
  if (r && r.bottom > top) window.scrollBy({ top: r.bottom - top, behavior: 'smooth' });
}
// Poids à noter ? (pas pour le poids du corps, l'élastique ou les exercices chronométrés)
const needW = id => { const e = exById(id); return !(e.timed || e.equipment === 'bodyweight' || e.equipment === 'band'); };
const setMissing = (ex, s) => s.done && (!(+s.r > 0) || (s.w === '' && needW(ex.exId)));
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
A.delSet = async d => {
  const ex = AX(d); ex.sets.forEach((_, j) => syncRow(+d.i, j));
  if (ex.sets.at(-1)?.done) { // v1.69 : une série validée ne part plus sur un toucher raté
    const v = await ask(t('delDoneTitle'), t('delDoneMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delSet'), value: 1, style: 'destructive' }]);
    if (!v || !S.active?.exercises.includes(ex)) return;
  }
  ex.sets.pop(); save(); renderCard(S.active.exercises.indexOf(ex));
};
A.restPick = async d => {
  const ex = AX(d);
  const v = await menu(t('restFor', exName(ex.exId)), [{ label: restAutoLabel(ex), value: 'auto' }, ...RESTS.map(r => ({ label: mmss(r), value: r })), { label: t('xAlways'), value: 'x' }]);
  if (v === 'x') return A.xOpen({ id: ex.exId });
  if (v) { ex.rest = v === 'auto' ? null : v; save(); renderCard(+d.i); }
};
A.applySug = d => {
  const ex = AX(d);
  const sess = E.sessionsFor(S.workouts, ex.exId), sug = lightOn(ex.exId) ? E.lightWeek(sess, sugOpts(ex)) : E.suggest(sess, sugOpts(ex)); if (!sug) return;
  if (sug.kind === 'light' && sug.drop && ex.sets.filter(s => s.type !== 'w' && !s.done).length > 2) { const k = ex.sets.map(s => s.type !== 'w' && !s.done).lastIndexOf(true); if (k >= 0) ex.sets.splice(k, 1); }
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
  const items = [{ label: t('seeExCard'), value: 'card' }, { label: t('xTitle'), value: 'x' }]; // v1.36 : voir la fiche sans quitter la séance ; v2.6 : repos et répétitions à soi
  if (i > 0) items.push({ label: t('moveUp'), value: 'up' });
  if (i < list.length - 1) items.push({ label: t('moveDown'), value: 'down' });
  if (i < list.length - 1) items.push({ label: ex.ss ? t('unlinkNext') : t('linkNext'), value: 'ss' });
  if (exById(ex.exId).equipment === 'barbell') items.push({ label: t('platesFor'), value: 'plates' });
  (ex.alt || []).filter(x => x !== ex.exId).forEach(x => items.push({ label: t('altDo', exName(x)), value: 'alt:' + x })); // v1.52
  items.push({ label: t('replaceEx'), value: 'replace' });
  items.push({ label: t('removeEx'), value: 'del', destructive: true });
  const v = await menu(exName(ex.exId), items);
  if (v === 'card') { A.exDetail({ id: ex.exId }); return; }
  if (v === 'x') { A.xOpen({ id: ex.exId }); return; }
  if (typeof v === 'string' && v.startsWith('alt:')) { altSwap(i, v.slice(4)); return; }
  list.forEach((e, a) => e.sets.forEach((_, b) => syncRow(a, b)));
  if (v === 'up' || v === 'down') E.moveLinked(list, i, v === 'up' ? -1 : 1);
  else if (v === 'ss') ex.ss = !ex.ss;
  else if (v === 'del') E.removeLinked(list, i);
  else if (v === 'plates') { const s = ex.sets.find(x => !x.done && x.w !== '') || ex.sets.find(x => x.w !== ''); openPlates(s ? +s.w : ''); return; }
  else if (v === 'replace') { openPicker(id => { const n = mkEx(id, null); n.sets = ex.sets.map(s => ({ ...s, w: '', r: '', done: false })); n.ss = !!ex.ss; list[i] = n; save(); render(); }); return; }
  else return;
  save(); render();
};
// v1.52 : passer à l'autre exercice de l'alternance pendant la séance (v1.55 : avec ses propres séries, fourchette et repos)
A.exAlt = async d => {
  const ex = S.active?.exercises[+d.i]; if (!ex?.alt) return;
  const others = ex.alt.filter(x => x !== ex.exId);
  const v = await menu(t('altMenu'), others.map(x => ({ label: t('altDo', exName(x)), value: x })));
  if (v) altSwap(+d.i, v);
};
async function altSwap(i, id) {
  const list = S.active.exercises, ex = list[i]; if (!ex || ex.exId === id) return;
  list.forEach((e, a) => e.sets.forEach((_, b) => syncRow(a, b)));
  if (ex.sets.some(s => s.done)) {
    const ok = await ask(t('altSwapQ', exName(id)), t('altSwapMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('altSwapOk'), value: 1 }]);
    if (!ok) return;
  }
  const c = ex.altCfg?.[id]; // v1.55 : réglages prévus pour cet exercice dans le programme
  const n = mkEx(id, c ? { ...c, ss: ex.ss } : { sets: ex.sets.filter(s => s.type !== 'w').length || ex.sets.length, min: ex.min, max: ex.max, inc: ex.inc, rest: ex.rest, ss: ex.ss });
  n.alt = ex.alt; n.altCfg = ex.altCfg; if (ex.altW) n.altW = { k: 1, n: ex.altW.n }; n.notes = ex.notes; n.prog = ex.prog;
  list[i] = n; save(); render(); haptic(); toast(t('altSwapped', exName(id)));
}
A.addExToWorkout = () => openPicker(ids => { ids.forEach(id => S.active.exercises.push(mkEx(id, null))); save(); render(); setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 50); }, { multi: true });

A.cancelWorkout = async () => {
  const v = await ask(t('cancelTitle'), t('cancelMsg'), [{ label: t('continue'), value: 0, style: 'cancel' }, { label: t('discard'), value: 1, style: 'destructive' }]);
  if (v) { S.active = null; S.timer = null; liveStop(); save(); render(); }
};
A.finishWorkout = async () => {
  const w = S.active;
  w.exercises.forEach((e, a) => e.sets.forEach((_, b) => syncRow(a, b)));
  const done = w.exercises.map(({ cut, o, ...e }) => ({ ...e, sets: e.sets.filter(s => s.done) })).filter(e => e.sets.length);
  if (!done.length) {
    const v = await ask(t('noSetsTitle'), t('noSetsMsg'), [{ label: t('continue'), value: 0, style: 'cancel' }, { label: t('discard'), value: 1, style: 'destructive' }]);
    if (v) { S.active = null; S.timer = null; liveStop(); save(); render(); }
    return;
  }
  const miss = w.exercises.reduce((n, e) => n + e.sets.filter(s => setMissing(e, s)).length, 0);
  if (miss) {
    const v = await ask(t('missTitle'), tn('missMsg', miss), [{ label: t('backToWorkout'), value: 0, style: 'cancel' }, { label: t('finishAnyway'), value: 1 }]);
    if (!v) { const k = document.querySelector('#main .set-row.miss'); if (k) k.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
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
    id: w.id, start: w.start, end: Date.now(), name: w.name, programId: w.programId, dayId: w.dayId, ...(w.plan ? { plan: w.plan, planN: w.planN } : {}), notes: w.notes,
    exercises: done.map(e => ({ exId: e.exId, notes: e.notes, ...(e.ss ? { ss: true } : {}), ...(e.from ? { from: e.from } : {}), sets: e.sets.map(s => ({ w: +s.w || 0, r: +s.r || 0, rpe: s.rpe === '' ? '' : +s.rpe, type: s.type, done: true, ...(s.note ? { note: s.note } : {}) })) })),
  };
  // Piment (coffres) : XP doublée pour cette séance (+25 XP de plus)
  let pep = false; if (gameReady() && S.game.pep > 0) { S.game.pep--; S.game.xp += 25; pep = true; }
  // v1.77 : le dino compagnon gagne la même XP que l'avatar (gardée dans la séance : la supprimer retire aussi son XP)
  const pet0 = petId() ? petLv(petId()) : null;
  const boss0 = pet0 ? bossNow() : null, bossOn = boss0 && !boss0.won;
  if (pet0) { rec.pet = petId(); rec.petX = pep ? 50 : 25; }
  if (bossOn) { rec.bk = boss0.k; rec.bd = AV.BOSS_DMG[pet0.form] + (prs.length ? AV.BOSS_CRIT : 0); } // v1.80 : coup porté au boss du mois
  S.workouts.push(rec); flameNote(); const petGain = (pet0 ? petAfter(rec, pet0) : '') + (bossOn ? bossAfter(rec, boss0, prs.length) : ''); S.active = null; S.timer = null; liveStop(); save(); render(); haptic(); pushSyncSoon();
  const nSets = rec.exercises.reduce((a, e) => a + e.sets.length, 0);
  openSheet(() => sheetHead('', '', doneBtn()) + `<div class="sheet-body"><div class="done-hero">${doneHeroHtml(rec, pep)}<h2>${t('wellDone')}</h2><p>${esc(rec.name)}</p></div>${petGain}
    <div class="stats">${stat(dur(rec.end - rec.start), t('duration'))}${stat(kw(E.volume(rec), 0), t('volume'))}${stat(nSets, t('sets'))}</div>
    ${goals.length ? sec(t('goalReached')) + `<div class="group">${goals.map(x => row({ title: `<span class="pr">${ic.target}</span>${esc(exName(x.exId))}`, right: kw(x.g) })).join('')}</div>` : ''}
    ${prs.length ? sec(t('newRecords')) + `<div class="group">${prs.map(p => row({ title: `<span class="pr">${ic.trophy}</span>${esc(exName(p.exId))}`, right: kw(p.e1rm) })).join('')}</div><p class="foot">${t('e1rmNote')}</p>` : ''}${wsBox(rec)}${doneFeatsHtml(rec)}</div>`);
};
const stat = (v, l) => `<div class="stat"><b style="--n:${Math.max(4, String(v).replace(/<[^>]*>/g, '').length)}">${v}</b><span>${esc(l)}</span></div>`;

// ================= Minuteur de repos =================
// ---- Notification de fin de repos (de base depuis la v1.17) ----
// Un son inaudible joué en boucle (mode « ambient » : la musique continue) garde l'appli éveillée
// iPhone verrouillé, pour que la notification parte à l'heure. L'affichage dans l'île dynamique a été retiré.
const canNotif = () => 'Notification' in window && 'serviceWorker' in navigator;
const notifOn = () => S.settings.restNotif !== false && canNotif() && Notification.permission === 'granted';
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
let live = null, liveEnding = false, liveGen = 0, quietUrl = null, bipUrl = null;
function liveStart() {
  if (!notifOn() || !S.timer) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    if (!quietUrl) { quietUrl = wavUrl(40, 0.0008, 1, false); bipUrl = wavUrl(880, 0.35, 0.75, true); }
    if (!live) live = { a: new Audio() };
    liveEnding = false; liveGen++;
    const a = live.a; a.loop = true;
    if (a.src !== quietUrl) a.src = quietUrl;
    a.play().catch(() => {});
  } catch (e) { /* rien */ }
}
function liveStop() {
  if (!live || liveEnding) return;
  try { live.a.pause(); } catch (e) { /* rien */ }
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
  if (!notifOn() || late > 15000) return;
  if (document.visibilityState === 'visible') return; // appli ouverte : le bip et le message suffisent
  navigator.serviceWorker.ready.then(r => r.showNotification(t('restDone'), { body: exId ? exName(exId) : '', tag: 'rest', renotify: true, icon: appIcon(), badge: appIcon() })).catch(() => {});
}
function startTimer(sec, exId) {
  S.timer = { end: Date.now() + sec * 1000, total: sec, ex: exId || null }; save(); renderTimer();
  // 1er repos : demande l'autorisation des notifications (pendant le toucher, comme l'exige iOS)
  if (S.settings.restNotif !== false && canNotif() && Notification.permission === 'default' && !S.settings.notifAsked) {
    S.settings.notifAsked = true; save();
    try { Promise.resolve(Notification.requestPermission()).then(p => { if (p === 'granted') liveStart(); else S.settings.restNotif = false; save(); }).catch(() => {}); } catch (e) { /* rien */ }
  }
  liveStart();
}
function renderTimer() {
  const el = $('timer');
  if (!S.timer) { el.hidden = true; el.innerHTML = ''; document.body.classList.remove('has-timer'); return; }
  if (!el.innerHTML) el.innerHTML = `<div class="timer-pill glass"><div class="tfill" id="tfill"></div><button data-a="timerAdd" data-s="-15" class="tbtn mono">−15</button><div class="tmid"><span class="tlabel">${t('rest')}</span><span class="tval mono" id="tval"></span></div><button data-a="timerAdd" data-s="15" class="tbtn mono">+15</button><button data-a="timerStop" class="tbtn" aria-label="${t('skip')}">${ic.x}</button></div>${buddyHtml()}`;
  el.hidden = false; document.body.classList.add('has-timer');
  updateTimer();
}
// v1.66 : l'avatar s'entraîne en petit au-dessus du minuteur de repos
function buddyHtml() {
  if (!gameReady() || S.settings.restBuddy === false) return '';
  const g = S.game;
  return `<div class="buddy" aria-hidden="true"><div class="buddy-body">${AV.heroHtml(avStage(), g.eq, 0.75, { sex: g.sex })}<i class="buddy-bar"></i></div>${g.pet ? AV.dinoHtml(g.pet, 0.55, 'buddy-pet', petLv(g.pet).form) : ''}</div>`;
}
function updateTimer() {
  if (!S.timer) return;
  const left = (S.timer.end - Date.now()) / 1000;
  const v = $('tval'), f = $('tfill');
  if (v) v.textContent = mmss(left);
  if (f) f.style.width = Math.max(0, Math.min(100, 100 * left / S.timer.total)) + '%';
}
A.timerAdd = d => { if (!S.timer) return; S.timer.end += +d.s * 1000; S.timer.total = Math.max(S.timer.total, (S.timer.end - Date.now()) / 1000); if (S.timer.end <= Date.now()) { S.timer = null; liveStop(); } save(); renderTimer(); };
A.timerStop = () => { S.timer = null; liveStop(); save(); renderTimer(); };
function tick() {
  dayRoll();
  if (S.active) { const e = $('elapsed'); if (e) e.textContent = elapsed(); }
  if (S.timer) {
    if (Date.now() >= S.timer.end) {
      const late = Date.now() - S.timer.end, ex = S.timer.ex;
      S.timer = null; save(); renderTimer();
      if (!liveEnd()) beep();
      timerBuzz(); toast(t('restDone')); restNotify(late, ex);
    } else updateTimer();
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

// ================= Mon matériel (v1.18) =================
// settings.gear : absent = jamais indiqué (tout est proposé) ; ['gym'] = salle ; ['body'] = rien (poids du corps) ; sinon la liste
const gearSet = () => Array.isArray(S.settings.gear);
const myGear = () => gearSet() ? S.settings.gear : null;
const canDo = e => gearOk(myGear(), e);
const gearLim = () => gearLimited(myGear());
function gearSummary(g = myGear()) {
  if (!g) return t('gearAll');
  if (g.includes('gym')) return L(GEAR.gym.name);
  const l = g.filter(k => GEAR[k]).map(k => L(GEAR[k].name));
  return l.length ? (l.length > 2 ? l.slice(0, 2).join(', ') + ' +' + (l.length - 2) : l.join(', ')) : t('gearBodyOnly');
}
// Grille de choix (page Mon matériel et étape du questionnaire) ; draft = liste en cours, act = action des boutons
function gearGrid(draft, act) {
  const gym = draft.includes('gym');
  let h = `<div class="pad"><button class="gear-all${gym ? ' on' : ''}" data-a="${act}" data-k="gym" aria-pressed="${gym}"><span class="tile-ic">${ic.gGym}</span><span class="gear-all-t"><b>${esc(L(GEAR.gym.name))}</b><small>${esc(L(GEAR.gym.sub))}</small></span><span class="qz-box${gym ? ' on' : ''}">${gym ? ic.check : ''}</span></button></div>`;
  h += `<p class="gear-or">${t('gearOr')}</p><div class="gear-grid${gym ? ' dim' : ''}">${GEAR_KEYS.filter(k => k !== 'gym').map(k => { const on = !gym && draft.includes(k); return `<button class="gear-it${on ? ' on' : ''}" data-a="${act}" data-k="${k}" aria-pressed="${on}"><span class="g-ic">${ic[GEAR[k].ic]}</span><span class="g-n">${esc(L(GEAR[k].name))}</span>${on ? `<span class="g-ok">${ic.check}</span>` : ''}</button>`; }).join('')}</div>`;
  return h + `<p class="foot center">${t('gearBodyNote')}</p>`;
}
function gearToggle(draft, k) {
  if (k === 'gym') { const on = draft.includes('gym'); draft.length = 0; if (!on) draft.push('gym'); return; }
  const i = draft.indexOf('gym'); if (i >= 0) draft.splice(i, 1);
  const j = draft.indexOf(k); if (j >= 0) draft.splice(j, 1); else draft.push(k);
  const b = draft.indexOf('body'); if (b >= 0) draft.splice(b, 1);
}
let gearDraft = [];
A.gearOpen = () => {
  gearDraft = (myGear() || []).filter(k => GEAR[k]);
  openSheet(() => sheetHead(t('myGear'), cancelBtn()) + `<div class="sheet-body"><div class="qz-head"><span class="qz-emoji">${ic.gDb}</span><h2 class="qz-q">${t('gearQ')}</h2><p class="qz-sub">${t('gearSub')}</p></div>${gearGrid(gearDraft, 'gearToggle')}
    <p class="foot center acc">${t('gearSettingsNote')}</p><div class="pad top"><button class="btn-primary" data-a="gearSave">${t(gearDraft.length ? 'gearSave' : 'gearSaveBody')}</button></div></div>`,
    { onClose: () => { if (sheets.length) refreshSheet(); render(); } });
};
A.gearToggle = d => { gearToggle(gearDraft, d.k); haptic(); refreshSheet(); };
A.gearSave = () => { S.settings.gear = gearDraft.length ? [...gearDraft] : ['body']; S.settings.gearAsked = true; save(); closeSheet(); haptic(); toast(t('gearSaved')); };

// ================= Choix d'un exercice =================
let pk = { q: '', m: '', eq: '', all: false };
// Bouton « + Matériel » bien visible quand le matériel est limité (v1.18) : change la sélection sans quitter la liste
const gearBtn = () => gearLim() ? `<button class="gear-btn" data-a="gearOpen" aria-label="${t('changeGear')}">${ic.plus}<span>${t('gearShort')}</span></button>` : '';
const searchRow = (val, inp) => `<div class="pad search-row"><div class="search">${ic.search}<input type="search" placeholder="${t('search')}" value="${esc(val)}" data-in="${inp}"></div>${gearBtn()}</div>`;
const exSubTxt = e => esc(exSub(e)) + ' · ' + esc(L(EQUIPMENT[e.equipment])) + (canDo(e) ? '' : ` · <span class="need">${t('needsGear')}</span>`);
// Liste filtrée par « Mon matériel » ; les autres restent accessibles par un bouton
function gearFilter(list, all) {
  if (!gearLim() || all) return { ok: list, hid: 0 };
  const ok = list.filter(canDo); return { ok, hid: list.length - ok.length };
}
// v1.23 : en mode « plusieurs », toucher un exercice le coche (numéro = ordre d'ajout) ; un bouton en bas les ajoute tous d'un coup
const pkMark = id => { const i = pk.sel.indexOf(id); return `<span class="pk-sel${i >= 0 ? ' on' : ''}">${i >= 0 ? i + 1 : ''}</span>`; };
function pkList() {
  const { ok, hid } = gearFilter(filterEx(pk.q, pk.m, pk.eq), pk.all);
  const multi = !!pk.sel;
  const pr = e => row({ title: esc(L(e.name)), sub: exSubTxt(e), a: multi ? 'pkToggle' : 'pkPick', data: { id: e.id }, right: multi ? pkMark(e.id) : '', cls: multi && pk.sel.includes(e.id) ? 'pk-on' : '' });
  const s2 = pk.m ? gearFilter(filterEx(pk.q, pk.m, pk.eq, true), pk.all).ok : [];
  let h = ok.length ? `<div class="group">${ok.map(pr).join('')}</div>` : s2.length ? '' : `<div class="empty center">${t('noResult')}</div>`;
  if (s2.length) h += sec(t('alsoWorks')) + `<div class="group">${s2.map(pr).join('')}</div>`;
  if (hid) h += `<div class="pad top"><button class="btn-tinted" data-a="pkAll">${tn('showHidden', hid)}</button></div>`;
  if (gearLim()) h += `<p class="foot center">${t(pk.all ? 'gearAllShown' : 'gearFiltered', esc(gearSummary()))}</p>`;
  return h;
}
const pkBar = () => pk.sel ? `<div class="pk-bar${pk.sel.length ? ' show' : ''}" id="pkbar"><button class="btn-primary pk-go" data-a="pkAddSel"${pk.sel.length ? '' : ' tabindex="-1"'}>${ic.plus}<span>${pk.sel.length ? tn('pkAddN', pk.sel.length) : t('addExercise')}</span></button></div>` : '';
// multi = true : on peut cocher plusieurs exercices (onPick reçoit alors une liste d'ids, dans l'ordre où on les a cochés)
function openPicker(onPick, { multi = false, m = '' } = {}) {
  pk = { q: '', m: MUSCLES[m] ? m : '', eq: '', all: false, sel: multi ? [] : null };
  openSheet(() => sheetHead(t(multi ? 'chooseExercises' : 'chooseExercise'), cancelBtn()) + searchRow(pk.q, 'pkSearch') +
    `${chips('pkMuscle', pk.m, MUSCLES)}${chips('pkEquip', pk.eq, EQUIPMENT)}<div class="sheet-body${multi ? ' pk-multi' : ''}" id="pklist">${pkList()}</div>${pkBar()}`, { onPick, cls: multi ? 'pk-sheet' : '' });
}
// Met à jour la liste et le bouton sans redessiner la feuille (garde le clavier et la position)
function pkRefresh() { const l = $('pklist'); if (!l) return; const st = l.scrollTop; l.innerHTML = pkList(); l.scrollTop = st; const b = $('pkbar'); if (b) b.outerHTML = pkBar(); }
I.pkSearch = (d, el) => { pk.q = el.value; pkRefresh(); };
A.pkToggle = d => { const i = pk.sel.indexOf(d.id); if (i >= 0) pk.sel.splice(i, 1); else pk.sel.push(d.id); haptic(); pkRefresh(); };
A.pkAddSel = () => { if (!pk.sel?.length) return; const ids = [...pk.sel], cb = sheets.at(-1).onPick; closeSheet(); haptic(); cb(ids); };
A.pkMuscle = d => { pk.m = d.k === pk.m ? '' : d.k; refreshSheet(); chipIntoView('pkMuscle'); };
A.pkEquip = d => { pk.eq = d.k === pk.eq ? '' : d.k; refreshSheet(); chipIntoView('pkEquip'); };
A.pkAll = () => { pk.all = true; refreshSheet(); };
A.pkPick = d => { const cb = sheets.at(-1).onPick; closeSheet(); haptic(); cb(d.id); };
function chips(action, current, dict) {
  return `<div class="chips"><button class="chip${current ? '' : ' on'}" data-a="${action}" data-k="">${t('all')}</button>${Object.entries(dict).map(([k, v]) => `<button class="chip${current === k ? ' on' : ''}" data-a="${action}" data-k="${k}">${esc(L(v))}</button>`).join('')}</div>`;
}
// v1.36 : petits mots ignorés (« pec fly à la machine » = « pec fly machine »), synonymes (mots-clés e.k), tri par pertinence,
// et sec2 = exercices où le muscle n'est que secondaire (section « Le sollicitent aussi »)
const EX_STOP = new Set(['a', 'au', 'aux', 'la', 'le', 'les', 'l', 'de', 'des', 'du', 'd', 'en', 'et', 'avec', 'sur', 'the', 'with', 'on', 'of', 'con', 'il', 'lo', 'di', 'del', 'della', 'alla', 'al', 'e']);
function filterEx(q, m, eq, sec2) {
  const words = norm(q).split(/[^a-z0-9]+/).filter(w => w && !EX_STOP.has(w));
  const parts = e => { const f = focusOf(e); return [e.name.fr, e.name.en, e.name.it, L(e.name), ...(e.k || []), ...(f ? Object.values(f.label) : [])].map(norm); };
  const score = ps => { let b = 0; for (const p of ps) { const pw = p.split(/[^a-z0-9]+/).filter(w => w && !EX_STOP.has(w)); let n = 0; while (n < words.length && n < pw.length && pw[n].startsWith(words[n])) n++; b = Math.max(b, n); } return b; };
  const okM = e => !m || (sec2 ? !e.primaryMuscles.includes(m) && e.secondaryMuscles.includes(m) : e.primaryMuscles.includes(m));
  const res = [];
  allEx().forEach(e => {
    if (!okM(e) || (eq && e.equipment !== eq)) return;
    const ps = parts(e);
    if (words.length) { const h = ps.join(' '); if (!words.every(w => h.includes(w))) return; }
    res.push([e, words.length ? score(ps) : 0]);
  });
  return res.sort((a, b) => b[1] - a[1] || L(a[0].name).localeCompare(L(b[0].name), loc())).map(x => x[0]);
}

// ================= Programmes (rangés dans l'onglet Séance depuis la v1.15) =================
const slotInc = sl => ['quads', 'ischios', 'fessiers', 'mollets'].includes(SLOTS[sl]?.m) ? 5 : 2.5;
// Jour de split → jour de programme : un créneau par muscle, exercice à choisir
const slotItems = items => items.map(x => ({ slot: x.slot, exId: null, sets: x.sets, min: x.min, max: x.max, inc: slotInc(x.slot), rest: x.rest ?? null, ss: false }));
const closeAll = () => { while (sheets.length) closeSheet(); };
function addProgram(p) {
  S.programs.push(p); save(); closeAll(); tab = 'workout'; render(); haptic(); toast(t('programAdded'));
  editor(p.id);
}
A.progCreate = () => openSheet(() => sheetHead(t('createProgram'), cancelBtn()) + `<div class="sheet-body"><div class="group top">
    ${row({ title: `<span class="row-ic">${ic.spark}</span><span class="acc">${t('quizTitle')}</span>`, sub: t('quizSub'), a: 'quizOpen', chev: true })}
    ${row({ title: `<span class="row-ic">${ic.edit}</span><span class="acc">${t('ownProgram')}</span>`, sub: t('ownProgramSub'), a: 'newProgram', chev: true })}
    ${row({ title: `<span class="row-ic">${ic.share}</span><span class="acc">${t('importProgram')}</span>`, a: 'openImport', chev: true })}</div>
  ${sec(t('creatorSplits'))}<div class="group">${CREATOR.map(sp => row({ title: esc(sp.name), sub: esc(L(sp.desc)), a: 'creatorPreview', data: { id: sp.id }, chev: true, cls: 'wrap-sub' })).join('')}</div>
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

// v1.99 : splits du créateur : mêmes règles que « Importer un programme reçu », noms des séances dans la langue de l'appli
const creatorProgram = sp => E.payloadToProgram({ k: 'p', n: sp.name, f: sp.f, d: sp.days.map(day => ({ n: L(day.name), i: day.i })) }, id => EXERCISES.some(e => e.id === id), uid);
function creatorDay(items) {
  const line = it => {
    const alt = (it.alt || []).map(a => { const c = it.altSet?.[a] || it; return `${exName(a)} ${c.sets} × ${c.min === c.max ? c.min : `${c.min}–${c.max}`}`; });
    return row({ title: esc(exName(it.exId)), sub: alt.length ? esc(`${t('altEvery2')} : ${alt.join(', ')} · ${altModeTxt(it)}`) : '', right: `<span class="mono">${it.sets} × ${it.min === it.max ? it.min : `${it.min}–${it.max}`}</span>`, a: 'exDetail', data: { id: it.exId }, cls: 'wrap-sub wrap-title' });
  };
  const blocks = [];
  items.forEach((it, i) => { const si = ssInfo(items, i), last = blocks.at(-1); if (last && (si ? !si.first : !last.si)) last.rows += line(it); else blocks.push({ si, rows: line(it) }); });
  return blocks.map(b => `<div class="group cr-g${b.si ? ' ss ss-first ss-last' : ''}">${b.si ? `<div class="ss-tag">${ic.link}<span>${t('superset')} ${b.si.g}</span></div>` : ''}${b.rows}</div>`).join('');
}
A.creatorPreview = d => {
  const sp = CREATOR.find(x => x.id === d.id), p = creatorProgram(sp);
  openSheet(() => sheetHead(sp.name, cancelBtn()) + `<div class="sheet-body"><p class="foot top">${esc(L(sp.desc))}</p>${p.days.map(day => sec(day.name) + creatorDay(day.items)).join('')}
    <p class="foot">${t('creatorFoot')}</p><div class="pad top"><button class="btn-primary" data-a="copyCreator" data-id="${sp.id}">${ic.plus}<span>${t('copyToMine')}</span></button></div></div>`);
};
A.copyCreator = d => addProgram(creatorProgram(CREATOR.find(x => x.id === d.id)));

// ---- Questionnaire : le split le plus adapté ----
// Option = [valeur, libellé (clé ou fonction), sous-titre, pastille (icône ou texte)]
const QZ = [
  { k: 'days', q: 'qzDays', o: [2, 3, 4, 5, 6].map(n => [n, () => t('nDays', n), n === 3 ? 'qzDays3' : n >= 5 ? 'qzDays5' : '', String(n)]) },
  { k: 'lvl', q: 'qzLvl', o: [['b', 'qzLvlB', 'qzLvlBSub', 'spark'], ['i', 'qzLvlI', 'qzLvlISub', 'muscle'], ['a', 'qzLvlA', 'qzLvlASub', 'trophy']] },
  { k: 'dur', q: 'qzDur', o: [[45, 'qzDur45', '', '45'], [60, 'qzDur60', '', '60'], [90, 'qzDur90', '', '90']] },
  // v1.18 : endurance musculaire à la place de « se tonifier »
  { k: 'goal', q: 'qzGoal', o: [['m', 'qzGoalM', 'qzGoalMSub', 'muscle'], ['f', 'qzGoalF', 'qzGoalFSub', 'bolt'], ['e', 'qzGoalE', 'qzGoalESub', 'wave']] },
  // v1.18 : le matériel est demandé une seule fois (Mon matériel) ; étape sautée s'il est déjà indiqué
  { k: 'gear', q: 'gearQ', gear: true },
  { k: 'prio', q: 'qzPrio', multi: 3, o: [['pecs', 'qzPrioPecs'], ['dos', 'qzPrioDos'], ['epaules', 'qzPrioEp'], ['biceps', 'qzPrioBi'], ['triceps', 'qzPrioTri'], ['quads', 'qzPrioQuads'], ['ischios', 'qzPrioIschios'], ['fessiers', 'qzPrioFess'], ['mollets', 'qzPrioMollets'], ['abdos', 'qzPrioAbdos']] },
];
let qz = { step: 0, a: {} };
const qzLabel = o => typeof o[1] === 'function' ? o[1]() : t(o[1]);
const qzSteps = () => QZ.filter(q => !q.gear || qz.askGear);
A.quizOpen = d => { qz = { step: 0, a: { prio: [] }, onb: !!d?.onb, askGear: !gearSet(), gear: [], anim: true }; openSheet(quizView); };
// Barre d'avancement commune aux questionnaires (programme, macros)
const qzBar = (i, n) => `<div class="qz-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}"><span style="width:${Math.round(100 * i / n)}%"></span></div>`;
function qzOpt(o, on, multi, a = 'qzPick') {
  const b = o[3], badge = b ? `<span class="qz-badge">${ic[b] || `<b>${esc(b)}</b>`}</span>` : '';
  const mark = multi ? `<span class="qz-box${on ? ' on' : ''}">${on ? ic.check : ''}</span>` : `<span class="qz-mark">${on ? ic.check : ic.chev}</span>`;
  return `<button class="qz-opt${on ? ' on' : ''}" data-a="${a}" data-v="${o[0]}" aria-pressed="${on}">${badge}<span class="qz-ot"><b>${esc(qzLabel(o))}</b>${o[2] ? `<small>${esc(t(o[2]))}</small>` : ''}</span>${mark}</button>`;
}
function quizView() {
  const back = qz.step ? `<button class="txt" data-a="qzBack">${ic.left}${t('goBack')}</button>` : cancelBtn();
  const steps = qzSteps(), anim = qz.anim ? ' anim' : ''; qz.anim = false;
  let h = sheetHead(t('quizTitle'), back) + '<div class="sheet-body">';
  if (qz.step < steps.length) {
    const q = steps[qz.step];
    h += qzBar(qz.step, steps.length) + `<div class="qz-body${anim}"><div class="qz-head"><p class="qz-step">${t('qzStep', qz.step + 1, steps.length)}</p><h2 class="qz-q">${t(q.q)}</h2>${q.gear ? `<p class="qz-sub">${t('gearSub')}</p>` : q.multi ? `<p class="qz-sub">${t('qzPrioSub', q.multi)}</p>` : ''}</div>`;
    if (q.gear) return h + `${gearGrid(qz.gear, 'qzGear')}<p class="foot center acc">${t('gearSettingsNote')}</p><div class="pad top"><button class="btn-primary" data-a="qzGearNext">${t('continue')}</button></div></div></div>`;
    const on = o => q.multi ? qz.a[q.k].includes(o[0]) : qz.a[q.k] === o[0];
    h += `<div class="qz-opts${q.multi ? ' grid' : ''}">${q.o.map(o => qzOpt(o, on(o), q.multi)).join('')}</div>`;
    if (q.multi) h += `<p class="foot center">${t('qzPrioFoot')}</p><div class="pad top"><button class="btn-primary" data-a="qzNext">${t(qz.a[q.k].length ? 'qzSee' : 'qzSeeNone')}</button></div>`;
    return h + '</div></div>';
  }
  const plan = quizPlan(qz.a), name = qzName(plan);
  h += qzBar(1, 1) + `<div class="qz-body${anim}"><div class="qz-head done"><span class="qz-emoji">${ic.spark}</span><p class="qz-step">${t('qzResult')}</p><h2 class="qz-q">${esc(name)}</h2><p class="qz-sub">${t('why_' + plan.id)}</p></div>`;
  const notes = [];
  if (qz.a.lvl === 'b' && qz.a.days >= 5) notes.push(t('qzBeginnerNote'));
  if (qz.a.dur <= 45) notes.push(t('qzShortNote')); else if (qz.a.dur >= 90) notes.push(t('qzLongNote'));
  if (qz.a.goal === 'f') notes.push(t(qz.a.lvl === 'b' ? 'qzForceBeg' : 'qzForceNote'));
  else if (qz.a.goal === 'e') notes.push(t('qzEndNote'));
  if (gearLim()) notes.push(t('qzGearNote'));
  if (qz.a.prio.length) notes.push(t('qzPrioNote', qz.a.prio.map(k => qzLabel(QZ.find(x => x.k === 'prio').o.find(o => o[0] === k)).toLowerCase()).join(', ')));
  if (notes.length) h += `<div class="qz-notes">${notes.map(n => `<p>${ic.info}<span>${esc(n)}</span></p>`).join('')}</div>`;
  // v1.40 : effet réel des priorités, séries directes par semaine sans → avec
  if (qz.a.prio.length) {
    const wb = weeklySlotSets(quizPlan(qz.a, { noPrio: 1 }).days), wa = weeklySlotSets(plan.days);
    const po = QZ.find(x => x.k === 'prio').o;
    h += sec(t('qzPrioEff')) + `<div class="group">${qz.a.prio.map(k => { const m = PRIO[k].main;
      return `<div class="row"><div class="row-main"><div class="row-title">${esc(qzLabel(po.find(o => o[0] === k)))}</div><div class="row-sub">${t('qzPrioWk')}</div></div><span class="row-right">${wb[m] || 0} → <b class="acc">${wa[m] || 0}</b></span></div>`; }).join('')}</div><p class="foot">${t('qzPrioHow')}</p>`;
  }
  h += daysPreview(plan.days);
  h += `<p class="foot">${t('slotsFoot')}</p><div class="pad top"><button class="btn-primary" data-a="qzCreate">${ic.plus}<span>${t('qzCreate')}</span></button></div>`;
  h += `<div class="pad"><button class="btn-tinted" data-a="qzRestart">${t('qzRestart')}</button></div>`;
  return h + '</div></div>';
}
const qzName = plan => L(plan.split.name) + (plan.id === 'ppl6' || plan.id === 'arnold' ? ' · ' + t('nDays', plan.days.length) : '');
const qzTop = () => sheets.at(-1).wrap.querySelector('.sheet-body')?.scrollTo(0, 0);
A.qzPick = d => {
  const q = qzSteps()[qz.step], o = q.o.find(x => String(x[0]) === d.v);
  if (q.multi) {
    // Plusieurs muscles possibles (3 au plus : au-delà, plus rien n'est vraiment prioritaire)
    const l = qz.a[q.k], i = l.indexOf(o[0]);
    if (i >= 0) l.splice(i, 1); else if (l.length >= q.multi) { toast(t('qzMax', q.multi)); return; } else l.push(o[0]);
    haptic(); refreshSheet(); return;
  }
  if (qz.busy) return;
  qz.a[q.k] = o[0]; qz.busy = true; haptic();
  // Petit temps pour voir la coche avant de passer à la question suivante
  refreshSheet(); setTimeout(() => { qz.busy = false; qz.step++; qz.anim = true; refreshSheet(); qzTop(); }, 180);
};
A.qzGear = d => { gearToggle(qz.gear, d.k); haptic(); refreshSheet(); };
A.qzGearNext = () => { S.settings.gear = qz.gear.length ? [...qz.gear] : ['body']; S.settings.gearAsked = true; save(); qz.step++; qz.anim = true; haptic(); refreshSheet(); qzTop(); };
A.qzNext = () => { qz.step++; qz.anim = true; if (qz.step >= qzSteps().length) { S.quizA = { days: qz.a.days, lvl: qz.a.lvl, dur: qz.a.dur, goal: qz.a.goal }; save(); } haptic(); refreshSheet(); qzTop(); };
A.qzBack = () => { qz.step = Math.max(0, qz.step - 1); qz.anim = true; refreshSheet(); };
A.qzRestart = () => { qz = { ...qz, step: 0, a: { prio: [] }, anim: true }; refreshSheet(); };
A.qzCreate = () => {
  S.settings.prio = [...qz.a.prio]; // v1.72 : gardé pour les idées de la séance vide
  const plan = quizPlan(qz.a);
  const p = { id: uid(), name: qzName(plan), days: plan.days.map(day => ({ id: uid(), name: L(day.name), items: slotItems(day.items) })) };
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
    h += `<div class="group top"><input class="cell-input" value="${esc(p.name)}" data-c="progName" data-id="${id}" placeholder="${t('programName')}"><label class="frow"><span>${t('progActive')}</span><input type="checkbox" switch class="switch" data-c="progOn" data-id="${id}"${p.off ? '' : ' checked'}></label></div><p class="foot">${t('progActiveFoot')}</p>`;
    // v1.56 : fois par semaine (1× à 4×) ; toutes les séries prévues de la semaine sont multipliées
    { const f = E.progFreq(p), n = p.days.length * f;
      h += `<div class="group"><div class="frow col-f"><span>${t('progFreq')}</span><div class="seg">${[1, 2, 3, 4].map(k => `<button class="${f === k ? 'on' : ''}" data-a="progFreq" data-id="${id}" data-k="${k}">${k}×</button>`).join('')}</div></div></div><p class="foot">${f > 1 ? t('progFreqCount', n, p.days.length, f) : n === 1 ? t('progFreqOne') : t('progFreqCount1', n)}${n > 7 ? ' ' + t('progFreqOver') : ''}</p><p class="foot">${t('progFreqFoot')}</p>`; }
    p.days.forEach((day, di) => {
      h += `<div class="sec-row"><label class="day-title"><span class="day-fit" data-v="${esc(day.name)}"><input class="sec-input" size="1" enterkeyhint="done" value="${esc(day.name)}" data-c="dayName" data-in="dayFit" data-id="${id}" data-di="${di}" aria-label="${t('dayName')}"></span>${ic.edit}</label><span class="day-btns"><button class="icon-btn sm" data-a="dayMove" data-dir="-1" data-id="${id}" data-di="${di}"${di ? '' : ' disabled'} aria-label="${t('moveUp')}">${ic.up}</button><button class="icon-btn sm" data-a="dayMove" data-dir="1" data-id="${id}" data-di="${di}"${di < p.days.length - 1 ? '' : ' disabled'} aria-label="${t('moveDown')}">${ic.down}</button><button class="icon-btn sm danger" data-a="delDay" data-id="${id}" data-di="${di}" aria-label="${t('delete')}">${ic.trash}</button></span></div><div class="group">`;
      day.items.forEach((it, ii) => {
        const dd = `data-id="${id}" data-di="${di}" data-ii="${ii}"`;
        const si = ssInfo(day.items, ii), last = ii === day.items.length - 1;
        const sl = it.slot && SLOTS[it.slot];
        h += `<div class="pi${ssCls(si)}">${ssTag(si)}<div class="pi-top"><span class="pi-name">${sl ? `<span class="pi-num">${t('exN', ii + 1)}</span>${esc(L(sl.name))}` : esc(exName(it.exId))}</span>
          ${last ? '' : `<button class="icon-btn sm${it.ss ? ' acc on' : ''}" data-a="piLink" ${dd} aria-pressed="${!!it.ss}" aria-label="${t(it.ss ? 'unlinkNext' : 'linkNext')}">${ic.link}</button>`}
          <button class="icon-btn sm" data-a="piMove" data-dir="-1" ${dd}${ii ? '' : ' disabled'} aria-label="${t('moveUp')}">${ic.up}</button>
          <button class="icon-btn sm" data-a="piMove" data-dir="1" ${dd}${ii < day.items.length - 1 ? '' : ' disabled'} aria-label="${t('moveDown')}">${ic.down}</button>
          <button class="icon-btn sm danger" data-a="piDel" ${dd} aria-label="${t('delete')}">${ic.x}</button></div>
          ${sl ? `<button class="pi-choose${it.exId ? '' : ' empty'}" data-a="piPick" ${dd}><span class="pi-ch"><b>${it.exId ? esc(exName(it.exId)) : t('chooseEx')}</b><span>${it.exId ? t('changeEx') : esc(L(sl.hint))}</span></span>${ic.chev}</button>` : ''}
          ${it.exId ? `<button class="pi-card" data-a="exDetail" data-id="${it.exId}">${ic.info}<span>${t('piCard')}</span></button>` : ''}
          ${!sl && it.exId ? `<button class="pi-swap" data-a="piSwap" ${dd}>${ic.swap}<span>${t('swapEx')}</span></button>` : ''}
          ${piFields(it, it.exId, dd)}
          ${altLine(it, dd)}</div>`;
      });
      h += `<button class="row add" data-a="piAdd" data-id="${id}" data-di="${di}">${ic.plus}<span>${t('addExercise')}</span></button></div>`;
    });
    h += `<p class="foot">${t('ssFoot')}</p>`;
    h += `<div class="pad top"><button class="btn-tinted" data-a="addDay" data-id="${id}">${ic.plus}<span>${t('addDay')}</span></button></div>`;
    h += `<div class="group top">${row({ title: `<span class="acc">${t('shareProgram')}</span>`, a: 'shareProgram', data: { id } })}${row({ title: `<span class="acc">${t('duplicate')}</span>`, a: 'dupProgram', data: { id } })}${row({ title: `<span class="danger">${t('deleteProgram')}</span>`, a: 'delProgram', data: { id } })}</div>`;
    return h + '</div>';
  }, { onClose: render });
}
// v1.52 : ligne « en alternance » sous l'exercice (discrète tant qu'elle n'est pas utilisée)
// v1.55 : réglages propres à chaque exercice alterné + rythme (à chaque séance / toutes les N semaines)
const piFields = (o0, exId, dd, alt = '') => {
  const o = xOver(exId, o0);
  const da = alt ? ` data-alt="${alt}"` : '', ro = { ...o, exId };
  return `<div class="pi-fields${alt ? ' sm' : ''}">
    <label><span>${t('sets')}</span><input class="mono" inputmode="numeric" value="${o.sets}" data-c="piField" data-f="sets" ${dd}${da}></label>
    <label><span>${t(exById(exId).timed ? 'secs' : 'reps')}</span><span class="range"><input class="mono" inputmode="numeric" value="${o.min}" data-c="piField" data-f="min" ${dd}${da}>–<input class="mono" inputmode="numeric" value="${o.max}" data-c="piField" data-f="max" ${dd}${da}></span></label>
    <label><span>${t('increment')}</span><input class="mono" inputmode="decimal" value="${nw(o.inc, 2)}" data-c="piField" data-f="inc" ${dd}${da}></label>
    <label><span>${t('rest')}</span><select class="mono" data-c="piField" data-f="rest" ${dd}${da}>${restSelect(ro)}</select></label>
  </div>${xTag(exId) ? `<div class="x-line">${xTag(exId)}<small>${t('xEvery')}</small></div>` : ''}`;
};
const altModeTxt = it => { const n = E.altWeeks(it.altMode); return n ? tn('altModeW', n) : t('altModeS'); };
function altLine(it, dd) {
  if (!it.exId) return '';
  const g = altGroup(it);
  if (g.length < 2) return `<button class="pi-alt-add" data-a="piAlt" ${dd}>${ic.swap}<span>${t('altAdd')}</span></button>`;
  const inf = E.altInfo(g, S.workouts, it.altMode);
  const rows = g.slice(1).map((x, k) => `<div class="alt-row"><div class="alt-row-h"><button class="alt-name" data-a="exDetail" data-id="${x}" aria-label="${t('piCard')} : ${esc(exName(x))}"><b>${esc(exName(x))}</b>${ic.info}</button><button class="alt-del" data-a="piAltDel" data-k="${k}" ${dd} aria-label="${t('delete')}">${ic.x}</button></div>${piFields(altCfg(it, x), x, dd, x)}</div>`).join('');
  const nx = t('altNext', esc(exName(inf.next))) + (inf.left ? ' · ' + tn('altLeft', inf.left) : '');
  return `<div class="pi-alt"><div class="pi-alt-h">${ic.swap}<span>${t(g.length === 2 ? 'altEvery2' : 'altEvery3')}</span><button class="alt-mode" data-a="piAltMode" ${dd}>${altModeTxt(it)}${ic.chev}</button></div>${rows}${g.length < 3 ? `<button class="alt-chip add" data-a="piAlt" ${dd}>${ic.plus}<span>${t('altAdd3')}</span></button>` : ''}<div class="pi-alt-n">${nx}</div></div>`;
}
A.piAlt = d => {
  const it = P(d.id).days[+d.di].items[+d.ii]; if (!it?.exId) return;
  openPicker(id => {
    if (!id || altGroup(it).includes(id)) { toast(t('altSame')); return; }
    it.alt = [...(it.alt || []).filter(x => x !== it.exId), id].slice(0, 2);
    // v1.55 : même nombre de séries que l'exercice principal, fourchette logique pour ce nouvel exercice
    const r = defRange(exById(id)); it.altSet = { ...(it.altSet || {}), [id]: { sets: it.sets, min: r.min, max: r.max, inc: defInc(id), rest: it.rest ?? null } };
    save(); haptic(); refreshSheet();
  }, { m: exById(it.exId).primaryMuscles[0] });
};
A.piAltDel = d => {
  const it = P(d.id).days[+d.di].items[+d.ii], gone = (it.alt || [])[+d.k];
  it.alt = (it.alt || []).filter((_, k) => k !== +d.k);
  if (it.altSet && gone) delete it.altSet[gone];
  if (!it.alt.length) { delete it.alt; delete it.altSet; delete it.altMode; }
  save(); haptic(); refreshSheet();
};
// v1.55 : rythme de l'alternance
A.piAltMode = async d => {
  const it = P(d.id).days[+d.di].items[+d.ii]; if (!it?.alt?.length) return;
  const v = await menu(t('altModeQ'), [{ label: t('altModeS'), value: 's' }, ...[4, 5, 6].map(n => ({ label: tn('altModeW', n), value: n })), { label: t('altModeOther'), value: 'o' }]);
  if (v == null) return;
  if (v === 's') delete it.altMode;
  else {
    let n = v;
    if (v === 'o') { const r = await askText(t('altModeOtherQ'), { value: String(E.altWeeks(it.altMode) || 8), numeric: true, msg: t('altModeOtherMsg') }); if (r == null) return; n = Math.round(pn(r)); if (!(n >= 1)) return; }
    it.altMode = { by: 'weeks', n: E.altWeeks({ by: 'weeks', n }) };
  }
  save(); haptic(); refreshSheet();
};
C.progName = (d, el) => { P(d.id).name = el.value.trim() || t('newProgramName'); save(); };
C.dayName = (d, el) => { P(d.id).days[+d.di].name = el.value = el.value.trim() || t('sessionN', +d.di + 1); I.dayFit(d, el); save(); };
// Le champ prend la largeur du nom, pour que le crayon reste collé au texte
I.dayFit = (d, el) => { el.parentNode.dataset.v = el.value; };
C.piField = (d, el) => {
  const pit = P(d.id).days[+d.di].items[+d.ii], xid = d.alt || pit.exId;
  const it = d.alt ? altObj(pit, d.alt) : pit; // v1.55 : réglages d'un exercice alterné
  let v = d.f === 'inc' ? wIn(el.value) : pn(el.value);
  if (d.f === 'inc') { it.inc = v === '' ? defInc(xid) : Math.max(0, v); }
  else if (d.f === 'rest') it.rest = el.value === '' ? null : +el.value;
  else { v = Math.max(1, Math.round(+v || 1)); it[d.f] = v; if (it.min > it.max) { if (d.f === 'min') it.max = it.min; else it.min = it.max; } }
  // v2.6 : exercice réglé à la main → c'est ce choix, valable partout, qu'on change
  if (d.f === 'rest' && xSet(xid).rest != null) xPut(xid, { rest: it.rest }); else if ((d.f === 'min' || d.f === 'max') && xSet(xid).min != null) { const x = { ...xSet(xid), [d.f]: v }; if (x.min > x.max) { if (d.f === 'min') x.max = x.min; else x.min = x.max; } xPut(xid, { min: x.min, max: x.max }); }
  save();
  // Mise à jour sur place (pas de refreshSheet) : redessiner la feuille détruirait
  // la case que l'on vient de toucher et iOS fermerait le clavier.
  const box = el.closest('.pi-fields'); if (!box) return refreshSheet();
  const put = (f, val) => { const x = box.querySelector(`[data-f="${f}"]`); if (x && x.tagName === 'INPUT') x.value = val; };
  put('sets', it.sets); put('min', it.min); put('max', it.max); put('inc', nw(it.inc, 2));
  // Le repos auto dépend de la fourchette (6 reps ou moins = plus long) : libellé mis à jour en direct
  const o = box.querySelector('select[data-f="rest"] option[value=""]'); if (o) o.textContent = restAutoLabel({ ...it, exId: xid });
};
A.piMove = d => { const a = P(d.id).days[+d.di].items, i = +d.ii; E.moveLinked(a, i, +d.dir); save(); refreshSheet(); };
A.piDel = d => { const a = P(d.id).days[+d.di].items; E.removeLinked(a, +d.ii); save(); refreshSheet(); };
A.piLink = d => { const it = P(d.id).days[+d.di].items[+d.ii]; it.ss = !it.ss; haptic(); save(); refreshSheet(); };

// ---- Partage d'un programme ou d'une séance, et import d'un programme reçu ----
const appUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
const itemTxt = it0 => { const it = it0.exId ? xOver(it0.exId, it0) : it0; return `${it.exId ? exName(it.exId) : L(SLOTS[it.slot]?.name || {})} ${it.sets}×${it.min === it.max ? it.min : it.min + '–' + it.max}${it.ss ? ' (' + t('superset').toLowerCase() + ')' : ''}`; };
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
  const lines = w.exercises.map(e => `${exName(e.exId)} : ${E.workSets(e).map(x => nw(x.w) + (isLb() ? ' lb' : '') + '×' + x.r).join(', ')}`);
  shareText(`${t('shareWkTitle', w.name, dStr(w.start, { day: 'numeric', month: 'long' }))}\n\n${lines.join('\n')}\n\n${importHow()}\n\n${code}`);
};
A.openImport = () => openSheet(() => sheetHead(t('importShort'), cancelBtn(), `<button class="txt bold" data-a="doImport">${t('importBtn')}</button>`) +
  `<div class="sheet-body"><div class="group top"><textarea class="notes" id="impTxt" rows="8" placeholder="${t('importPh')}"></textarea></div><p class="foot">${t('importFoot')}</p></div>`, { after: w => w.querySelector('#impTxt')?.focus() });
A.doImport = () => {
  const pl = E.decodeShare($('impTxt')?.value);
  if (!pl) { toast(t('importNoCode')); return; }
  if (pl.d === 1) { importChallenge(pl); return; } // v1.36 : code de défi
  const add = (Array.isArray(pl.c) ? pl.c : []).filter(c => c && typeof c.id === 'string' && c.id.startsWith('c_') && c.name && typeof c.name === 'object' && Array.isArray(c.primaryMuscles) && c.primaryMuscles.every(m => MUSCLES[m]));
  const known = id => EXERCISES.some(e => e.id === id) || S.custom.some(e => e.id === id) || add.some(e => e.id === id);
  const p = E.payloadToProgram(pl, known, uid, sl => !!SLOTS[sl]);
  if (!p) { toast(t('importNoCode')); return; }
  add.filter(c => !S.custom.some(e => e.id === c.id)).forEach(c => S.custom.push({ instructions: {}, commonMistakes: {}, secondaryMuscles: [], tempo: [2, 0, 1, 0], ...c }));
  S.programs.push(p); save(); closeAll(); tab = 'workout'; render(); haptic(); toast(t('programImported'));
  editor(p.id);
};
A.piAdd = d => openPicker(ids => {
  ids.forEach(exId => {
    const r = defRange(exById(exId)); // fourchette logique selon l'exercice (v1.15)
    P(d.id).days[+d.di].items.push({ exId, sets: r.sets, min: r.min, max: r.max, inc: defInc(exId), rest: null });
  });
  save(); refreshSheet();
}, { multi: true });
// v1.21 : changer l'ordre des séances d'un programme (les séances gardent leur id : l'historique suit)
A.dayMove = d => { const a = P(d.id).days, i = +d.di, j = i + +d.dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; haptic(); save(); refreshSheet(); };
A.addDay = d => { const p = P(d.id); p.days.push({ id: uid(), name: t('sessionN', p.days.length + 1), items: [] }); save(); refreshSheet(); };
// v1.58 : « Changer l'exo » : on choisit un autre exercice, les séries / reps / repos réglés sont gardés
A.piSwap = d => {
  const it = P(d.id).days[+d.di].items[+d.ii]; if (!it?.exId) return;
  openPicker(id => {
    if (!id || id === it.exId) return;
    setSlotEx(it, id); save(); haptic(); refreshSheet(); toast(t('swapDone', exName(id)));
  }, { m: exById(it.exId).primaryMuscles[0] });
};
A.piPick = d => { const it = P(d.id).days[+d.di].items[+d.ii]; openSlotPicker(it.slot, it.exId, id => { setSlotEx(it, id); save(); refreshSheet(); }, P(d.id).eq); };
// Choix de l'exercice d'un créneau : fourchette en secondes si l'exercice est chronométré (gainage…)
function setSlotEx(it, exId) {
  const e = exById(exId), was = it.exId ? exById(it.exId) : null, sl = SLOTS[it.slot];
  if (e.timed && !(was && was.timed)) { it.min = 30; it.max = 60; }
  else if (!e.timed && was && was.timed) { const r = sl || defRange(e); it.min = r.min; it.max = r.max; }
  it.exId = exId; it.inc = defInc(exId);
  if (it.alt) { it.alt = it.alt.filter(x => x !== exId); if (it.altSet) delete it.altSet[exId]; if (!it.alt.length) { delete it.alt; delete it.altSet; delete it.altMode; } } // v1.52
}
// Liste d'exercices d'un créneau : conseillés (les classiques d'abord), puis les autres du même muscle
let spk = { q: '', slot: '', cur: null, eq: null };
const BASE_N = EXERCISES.findIndex(e => e.id === 'hanging_leg_raise') + 1;
function openSlotPicker(slot, cur, onPick, eq) {
  spk = { q: '', slot, cur, eq: eq || null };
  openSheet(() => sheetHead(L(SLOTS[slot].name), cancelBtn()) + searchRow(spk.q, 'spkSearch') + `<div class="sheet-body" id="spklist">${spkList()}</div>`, { onPick });
}
// Filtre matériel : « Mon matériel » s'il est indiqué, sinon l'ancien choix fait dans le questionnaire (v1.16, par programme)
const spkOk = () => gearSet() ? (gearLim() ? canDo : null) : (LEGACY_EQ[spk.eq] ? e => gearOk(LEGACY_EQ[spk.eq], e) : null);
function spkList() {
  const { slot, cur, q } = spk, sl = SLOTS[slot], ok = spkOk();
  const prow = e => row({ title: esc(L(e.name)), sub: esc(exSub(e)) + ' · ' + esc(L(EQUIPMENT[e.equipment])) + (ok && !ok(e) ? ` · <span class="need">${t('needsGear')}</span>` : ''), right: e.id === cur ? `<span class="acc">${ic.check}</span>` : '', a: 'pkPick', data: { id: e.id } });
  if (q.trim()) { const l = filterEx(q, '', ''); return l.length ? `<div class="group top">${l.map(prow).join('')}</div>` : `<div class="empty center">${t('noResult')}</div>`; }
  const rank = e => { const k = EXERCISES.indexOf(e); return k >= 0 && k < BASE_N ? 0 : 1; };
  const sort = l => [...l].sort((a, b) => (ok ? (ok(a) ? 0 : 1) - (ok(b) ? 0 : 1) : 0) || rank(a) - rank(b) || L(a.name).localeCompare(L(b.name), loc()));
  const { rec, other } = slotLists(slot, allEx(), ok);
  let h = `<p class="foot top">${esc(L(sl.hint))}${ok ? ' ' + esc(t('slotGearNote')) : ''}</p>` + sec(t('slotRec')) + `<div class="group">${sort(rec).map(prow).join('')}</div>`;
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

// ================= Bibliothèque d'exercices (ancien onglet, rangé dans Séance depuis la v1.18) =================
let exQ = '', exM = '', exEq = '', exAll = false;
const exListHtml = () => {
  const { ok: list, hid } = gearFilter(filterEx(exQ, exM, exEq), exAll);
  const er = e => row({ title: esc(L(e.name)), sub: exSubTxt(e), a: 'exDetail', data: { id: e.id }, chev: true });
  const s2 = exM ? gearFilter(filterEx(exQ, exM, exEq, true), exAll).ok : [];
  let h = list.length ? `<div class="group">${list.map(er).join('')}</div><p class="foot">${t('nExercises', list.length)}</p>` : s2.length ? '' : `<div class="empty center">${t('noResult')}</div>`;
  if (s2.length) h += sec(t('alsoWorks')) + `<div class="group">${s2.map(er).join('')}</div>`;
  if (hid) h += `<div class="pad top"><button class="btn-tinted" data-a="exShowAll">${tn('showHidden', hid)}</button></div>`;
  if (gearLim()) h += `<p class="foot center">${t(exAll ? 'gearAllShown' : 'gearFiltered', esc(gearSummary()))}</p>`;
  return (exQ ? '' : `<div class="pad top"><button class="btn-tinted" data-a="xcOpen">${t('cmpOpen')}</button></div>`) + h; // v1.98
};
const libIdx = () => sheets.findIndex(x => x.lib);
function libView() {
  return sheetHead(t('exLib'), `<button class="icon-btn sm acc" data-a="newCustomEx" aria-label="${t('newExercise')}">${ic.plus}</button>`, doneBtn()) + searchRow(exQ, 'exSearch') +
    `${chips('exMuscle', exM, MUSCLES)}${chips('exEquip', exEq, EQUIPMENT)}<div class="sheet-body" id="exlist">${exListHtml()}</div>`;
}
A.openLib = () => { exAll = false; openSheet(libView, { lib: true }); };
A.exShowAll = () => { exAll = true; refreshSheet(libIdx()); };
I.exSearch = (d, el) => { exQ = el.value; $('exlist').innerHTML = exListHtml(); };
const chipIntoView = act => { const c = [...document.querySelectorAll(`.chips .chip.on[data-a="${act}"]`)].at(-1), p = c && c.parentNode; if (p) p.scrollLeft = c.offsetLeft - (p.clientWidth - c.offsetWidth) / 2; };
A.exMuscle = d => { exM = d.k === exM ? '' : d.k; refreshSheet(libIdx()); chipIntoView('exMuscle'); };
A.exEquip = d => { exEq = d.k === exEq ? '' : d.k; refreshSheet(libIdx()); chipIntoView('exEquip'); };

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
  h += `<div class="group top ex-mus"><div class="row"><div class="row-main"><div class="row-title acc bold">${esc(L(MUSCLES[sel]))}<span class="role-tag">${t(e.primaryMuscles.includes(sel) ? 'roleMain' : e.secondaryMuscles.includes(sel) ? 'roleSec' : 'roleNone')}</span>${E.coefMuscles(e).includes(sel) ? cfPill(e, sel) : ''}</div><div class="row-sub wrap">${esc(L(inf.fn))}</div></div></div>${row({ title: `<span class="acc">${t('fullMuscle')}</span>`, a: 'openAnat', data: { k: sel, from: 'ex' }, chev: true })}</div>`;
  return h;
}
// ---------- v1.98 : part de chaque muscle et comparateur d'exercices ----------
// La part vient des coefficients (1.57) : coefficient du muscle / somme des coefficients de l'exercice. Une estimation, pas une mesure.
const musShare = e => {
  const l = E.coefMuscles(e).map(m => ({ m, c: E.coefOf(e, m) })).sort((a, b) => b.c - a.c), tot = l.reduce((s, x) => s + x.c, 0) || 1;
  l.forEach(x => { x.r = x.c / tot * 100; x.p = Math.floor(x.r); });
  let rest = l.some(x => x.c) ? 100 - l.reduce((s, x) => s + x.p, 0) : 0; // arrondis : le total fait toujours 100 %
  [...l].sort((a, b) => (b.r - b.p) - (a.r - a.p)).forEach(x => { if (rest > 0 && x.c) { x.p++; rest--; } });
  return l;
};
const cmpBar = (c, cls = '') => `<span class="cmp-bar ${cls}"><i style="width:${c * 100}%"></i></span>`;
function shareBlock(e, sel) {
  return sec(t('shTitle')) + `<div class="group sh-list">${musShare(e).map(x => `<button class="row sh-row${x.m === sel ? ' on' : ''}" data-a="exMusTap" data-k="${x.m}"><div class="row-main"><div class="sh-top"><span>${esc(L(MUSCLES[x.m]))}</span><b class="mono">${x.p} %</b></div>${cmpBar(x.c)}<div class="sh-sub">${t('shC' + String(x.c).replace('.', ''))}</div></div></button>`).join('')}</div><p class="foot">${t('shFoot')}</p><div class="pad top"><button class="btn-tinted" data-a="xcOpen" data-id="${esc(e.id)}">${t('cmpWith')}</button></div>`;
}
const xc = { a: '', b: '', pick: 'a', q: '' };
function cmpPickList() {
  const other = xc[xc.pick === 'a' ? 'b' : 'a'], o = other ? exById(other) : null;
  const pr = e => row({ title: esc(L(e.name)), sub: exSubTxt(e), a: 'xcPick', data: { id: e.id } });
  const list = filterEx(xc.q, '', '').filter(e => e.id !== other);
  if (xc.q.trim() || !o) return list.length ? `<div class="group">${list.map(pr).join('')}</div>` : `<div class="empty center">${t('noResult')}</div>`;
  const near = list.filter(e => e.primaryMuscles.some(m => o.primaryMuscles.includes(m))), ids = new Set(near.map(e => e.id)), rest = list.filter(e => !ids.has(e.id));
  return (near.length ? sec(t('cmpNear', L(MUSCLES[o.primaryMuscles[0]]))) + `<div class="group">${near.map(pr).join('')}</div>` : '') + sec(t('cmpOthers')) + `<div class="group">${rest.map(pr).join('')}</div>`;
}
function cmpFacts(e) {
  const d = defRange(e), r = rirTarget(e, null), f = focusOf(e);
  const sess = E.sessionsFor(S.workouts, e.id), rec = noRecords(e.id) ? {} : E.records(sess);
  return [
    [t('cmpType'), t(e.category === 'compound' ? 'compound' : 'isolation')],
    [t('equipment'), esc(L(EQUIPMENT[e.equipment]))],
    [t('focus'), f ? esc(L(f.short)) : '–'],
    [t(e.timed ? 'cmpSecs' : 'reps'), `${d.min}–${d.max}${e.timed ? ' s' : ''}`],
    [t('restSec'), mmss(autoRest(e, d.min, null, mySex()))],
    [t('effortSec'), r ? rirTxt(r) : '–'],
    [t('e1rm'), rec.e1rm ? kw(rec.e1rm) : '–'],
    [t('cmpDone'), sess.length ? tn('cmpSess', sess.length) : t('cmpNever')],
  ];
}
function cmpView() {
  if (xc.pick) {
    return sheetHead(t('cmpTitle'), xc.a && xc.b ? `<button class="txt" data-a="xcBack">${ic.left}${t('cmpTitle')}</button>` : '', doneBtn()) +
      `<div class="pad search-row"><div class="search">${ic.search}<input type="search" placeholder="${t('search')}" value="${esc(xc.q)}" data-in="xcSearch"></div></div><div class="sheet-body"><p class="foot">${xc[xc.pick === 'a' ? 'b' : 'a'] ? t('cmpPick2', esc(L(exById(xc[xc.pick === 'a' ? 'b' : 'a']).name))) : t('cmpPick1')}</p><div id="cmpList">${cmpPickList()}</div></div>`;
  }
  const A_ = exById(xc.a), B = exById(xc.b), sa = musShare(A_), sb = musShare(B), get = (l, m) => l.find(x => x.m === m) || { c: 0, p: 0 };
  const ms = [...new Set([...sa, ...sb].map(x => x.m))].sort((x, y) => (get(sa, y).c + get(sb, y).c) - (get(sa, x).c + get(sb, x).c));
  const fig = e => {
    const prim = E.coefMuscles(e).filter(m => E.coefOf(e, m) === 1), secd = E.coefMuscles(e).filter(m => { const c = E.coefOf(e, m); return c > 0 && c < 1; });
    return ['front', 'back'].map(v => bodySvg(v, { cls: 'cmp-svg', act: 'none', prim, secd })).join('');
  };
  const col = (e, side) => `<div class="cmp-col ${side}"><button class="cmp-name" data-a="exDetail" data-id="${esc(e.id)}"><span class="cmp-dot"></span>${esc(L(e.name))}</button><div class="cmp-fig">${fig(e)}</div><button class="txt cmp-change" data-a="xcChange" data-k="${side}">${t('cmpChange')}</button></div>`;
  let h = sheetHead(t('cmpTitle'), '', doneBtn()) + `<div class="sheet-body"><div class="cmp-cols">${col(A_, 'a')}${col(B, 'b')}</div>`;
  // En bref : les muscles que l'un compte plus que l'autre
  const more = (x, y) => ms.filter(m => get(x, m).c > get(y, m).c).map(m => L(MUSCLES[m])).join(', ');
  const brief = [[A_, more(sa, sb), 'a'], [B, more(sb, sa), 'b']].filter(x => x[1]);
  h += sec(t('cmpBrief')) + `<div class="group">${brief.length ? brief.map(([e, l, s]) => `<div class="row cmp-col ${s}"><div class="row-main"><div class="row-title"><span class="cmp-dot"></span>${esc(L(e.name))}</div><div class="row-sub wrap">${t('cmpMore', esc(l))}</div></div></div>`).join('') : `<div class="row"><div class="row-main"><div class="row-sub wrap">${t('cmpSame')}</div></div></div>`}</div>`;
  const line = (x, s) => `<div class="cmp-line cmp-col ${s}">${cmpBar(x.c)}<span class="mono">×${cfTxt(x.c)}</span><b class="mono">${x.p} %</b></div>`;
  h += sec(t('cmpMuscles')) + `<div class="group">${ms.map(m => `<div class="row cmp-mus" data-m="${m}"><div class="row-main"><div class="row-title">${esc(L(MUSCLES[m]))}</div>${line(get(sa, m), 'a')}${line(get(sb, m), 'b')}</div></div>`).join('')}</div><p class="foot">${t('cmpNote')}</p>`;
  const fa = cmpFacts(A_), fb = cmpFacts(B);
  h += sec(t('cmpInfo')) + `<div class="group">${fa.map(([k, v], i) => `<div class="row cmp-fact"><div class="row-main"><div class="row-sub">${k}</div><div class="cmp-two"><span class="cmp-col a"><span class="cmp-dot"></span>${v}</span><span class="cmp-col b"><span class="cmp-dot"></span>${fb[i][1]}</span></div></div></div>`).join('')}</div>`;
  return h + '</div>';
}
const cmpIdx = () => sheets.map(x => !!x.xc).lastIndexOf(true);
function cmpRedraw() { const i = cmpIdx(); if (i < 0) return; refreshSheet(i); const b = sheets[i].wrap.querySelector('.sheet-body'); if (b) b.scrollTop = 0; }
A.xcOpen = d => {
  Object.assign(xc, { a: d.id || '', b: '', pick: d.id ? 'b' : 'a', q: '' }); haptic();
  openSheet(cmpView, { xc: true });
};
A.xcPick = d => { xc[xc.pick] = d.id; xc.q = ''; xc.pick = xc.a ? (xc.b ? '' : 'b') : 'a'; haptic(); cmpRedraw(); };
A.xcChange = d => { xc.pick = d.k; xc.q = ''; haptic(); cmpRedraw(); };
A.xcBack = () => { xc.pick = ''; cmpRedraw(); };
I.xcSearch = (d, el) => { xc.q = el.value; const sh = sheets[cmpIdx()]; if (sh) sh.wrap.querySelector('#cmpList').innerHTML = cmpPickList(); };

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
// v1.88 : la fiche est rangée en 3 onglets (Exécution, Muscles, Mes perfs) au lieu d'une seule page très longue ; rien n'a été retiré
let exTab = 'do', exWhy = '';
const EXTABS = [['do', 'exTabDo'], ['mus', 'exTabMus'], ['perf', 'exTabPerf']];
const exSheet = () => sheets.map(x => !!x.exId).lastIndexOf(true);
A.exTab = (d, el) => {
  if (exTab === d.k) return; exTab = d.k; haptic();
  const sh = sheets[exSheet()]; if (sh) segSwap(el, 'exIn', () => exBody(sh.exId), cur => { const b = cur.closest('.sheet-body'); if (b) b.scrollTop = 0; sh.after(sh.wrap); });
};
A.exWhy = d => { exWhy = exWhy === d.k ? '' : d.k; haptic(); refreshSheet(exSheet()); };
function exBody(id) { return exTab === 'mus' ? exMusHtml(id) : exTab === 'perf' ? exPerfHtml(id) : exDoHtml(id); }
// Exécution : le mouvement, les 3 chiffres utiles (toucher = l'explication), les étapes, les erreurs, la photo et les vidéos
function exDoHtml(id) {
  const e = exById(id), ins = L(e.instructions) || [], mis = L(e.commonMistakes) || [], tp = e.tempo || [2, 0, 1, 0], mvh = MV.moveHtml(e);
  let h = '';
  // v1.24 : le bonhomme montre le mouvement, au rythme du tempo (barre des phases juste dessous)
  if (mvh) h += `<div class="group top mv-card">${e.timed ? '' : `<span class="mv-ph" id="mvPh"></span>`}${on3d() ? `<div class="m3-box">${mvh}</div>${m3Bar(id)}` : mvh}${e.timed ? '' : tempoAnim(tp)}</div>`;
  const rir = rirTarget(e, null), rm = autoRest(e, defRange(e).min), rs = autoRest(e, defRange(e).min, null, mySex()); // v1.71 : repos conseillé (rm = valeur homme)
  const why = {
    rir: rir && [rirTxt(rir), 'exFxEff', t(rir[0] === 2 ? 'rirHeavy' : e.category === 'compound' ? 'rirComp' : 'rirIso')],
    rest: [mmss(xSet(id).rest ?? rs), 'exFxRest', (xSet(id).rest != null ? t('xRestYou', mmss(rs)) + ' ' : '') + t(rm >= 150 ? 'restWhyBig' : rm > 90 ? 'restWhyMid' : rm > 60 ? 'restWhyIso' : 'restWhyLight') + (rs < rm ? ' ' + t('restWhyF') : '')],
    tempo: [tp.join('–'), 'exFxTempo', t('tempoExpl', tp[0], tp[1], tp[2], tp[3])],
  };
  const ks = Object.keys(why).filter(k => why[k]);
  h += `<div class="ex-facts" style="--n:${ks.length}">${ks.map(k => `<button class="ex-fact${exWhy === k ? ' on' : ''}" data-a="exWhy" data-k="${k}" aria-expanded="${exWhy === k}"><b class="mono">${why[k][0]}</b><span>${t(why[k][1])}${ic.info}</span></button>`).join('')}</div>`;
  if (why[exWhy]) h += `<div class="group ex-why" id="exWhy">${exWhy === 'tempo' && !mvh && !e.timed ? tempoAnim(tp) : ''}${exWhy === 'rir' ? row({ title: t('effortSec'), sub: why.rir[2], a: 'rirInfo', data: { id }, chev: true, cls: 'wrap-sub' }) : row({ title: t(exWhy === 'rest' ? 'restSec' : 'tempo'), sub: why[exWhy][2], cls: 'wrap-sub' })}</div>`;
  h += xRow(id); // v2.6
  h += sec(t('howTo')) + `<div class="group">${ins.length ? `<ol class="steps">${ins.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${row({ title: t('breathing'), sub: t(e.category === 'compound' ? 'breathCompound' : 'breathIso'), cls: 'wrap-sub' })}</div>`;
  if (mis.length) h += sec(t('mistakes')) + `<div class="group"><ul class="steps">${mis.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  const vq = encodeURIComponent(e.videoQuery || L(e.name)); // v1.42 : YouTube ou TikTok, au choix
  h += `<div class="pad top vid-row">${[['https://www.youtube.com/results?search_query=', 'videos'], ['https://www.tiktok.com/search?q=', 'videosTt']].map(([u, k]) => `<a class="btn-tinted" href="${u}${vq}" target="_blank" rel="noopener">${ic.video}<span>${t(k)}</span></a>`).join('')}</div>`;
  h += exPhotoHtml(e); // v1.38
  if (id.startsWith('c_')) h += `<div class="group top">${row({ title: `<span class="danger">${t('deleteExercise')}</span>`, a: 'delCustomEx', data: { id } })}</div>`;
  return h;
}
function exMusHtml(id) {
  const e = exById(id), fo = focusOf(e);
  let h = exMuscleBlock(e, exMus.id === id && exMus.k ? exMus.k : e.primaryMuscles[0]);
  h += shareBlock(e, exMus.id === id && exMus.k ? exMus.k : e.primaryMuscles[0]); // v1.98
  if (fo) h += sec(t('focus')) + `<div class="group ex-focus"><div class="row"><div class="row-main"><div class="row-title">${esc(L(fo.label))}<span class="role-tag">${t('lvl_' + fo.lvl)}</span></div><div class="row-sub wrap">${esc(L(fo.why))}</div></div></div></div><p class="foot">${t('lvlD_' + fo.lvl)}</p>`;
  return h + carnetLink(t('cnMuscle', L(MUSCLES[e.primaryMuscles[0]])), CN.ficheOf(e.primaryMuscles[0])); // v1.67
}
function exPerfHtml(id) {
  const e = exById(id), sess = E.sessionsFor(S.workouts, id), rec = E.records(sess);
  if (!sess.length) return `<div class="group top"><div class="empty">${t('exNoPerf')}</div></div>` + (noRecords(id) ? '' : goalRow(id, 0));
  let h = '';
  if (!noRecords(id)) {
    h += `<div class="stats top">${stat(rec.e1rm ? kw(rec.e1rm) : '–', t('e1rm'))}${stat(kw(rec.maxW), t('maxLoad'))}${stat(rec.bestSet ? nw(rec.bestSet.w) + '×' + rec.bestSet.r : '–', t('bestSet'))}</div>`;
    if (lightOn(id)) h += `<p class="foot acc">${t('stallActive')}</p>`;
    else if (E.stall(sess)) h += `<p class="foot">${t('stallEx')}</p>`;
  }
  h += strengthHtml(e); // v1.38, v1.87 : aussi pour les exercices assistés ou chronométrés
  if (!noRecords(id)) {
    const pts = [...sess].reverse().map(x => ({ x: x.date, y: E.bestE1rm(x.sets) })).filter(p => p.y > 0);
    h += sec(t('e1rmEvolution')) + `<div class="group chart">${lineChart(pts)}</div>` + goalRow(id, rec.e1rm);
  }
  return h + sec(t('history')) + `<div class="group">${sess.slice(0, 8).map(x => {
    const nt = [x.notes, ...x.sets.map(y => y.note)].filter(Boolean).join(' · ');
    return row({ title: dStr(x.date, { weekday: 'short', day: 'numeric', month: 'short' }), sub: `<span class="mono">${x.sets.map(y => nw(y.w) + '×' + y.r).join('  ')}</span>${nt ? `</div><div class="row-sub wrap note-sub">${ic.note}${esc(nt)}` : ''}` });
  }).join('')}</div>`;
}
const segHtml = (list, cur, a) => `<div class="pad seg-top"><div class="seg seg-drag">${list.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-a="${a}" data-k="${k}">${t(l)}</button>`).join('')}</div></div>`;
A.exDetail = d => {
  const id = d.id;
  if (exMus.id !== id) exMus = { id, k: '', prev: null };
  // v1.94 : une fiche ouverte par-dessus une autre rend ses réglages à celle du dessous en se fermant
  const under = sheets.some(x => x.exId) ? { exTab, exWhy, exMus: { ...exMus } } : null;
  exTab = d.v || 'do'; exWhy = '';
  openSheet(() => sheetHead(L(exById(id).name), '', doneBtn()) + `<div class="sheet-body has-seg">${segHtml(EXTABS, exTab, 'exTab')}<div id="exIn">${exBody(id)}</div></div>`, {
    exId: id,
    onClose: () => { if (under) ({ exTab, exWhy, exMus } = under); },
    after: wrap => {
      zoomSvg(wrap.querySelector('.ex-fig svg'), exMus.id === id ? exMus.prev : null, v => { if (exMus.id === id) exMus.prev = v; });
      const box3 = wrap.querySelector('.m3-box');
      if (box3) { if (!box3.m3) m3Start(wrap, box3, id); return; }
      startTempo(wrap);
      const ph = wrap.querySelector('#mvPh'), keys = ['ph_ecc', 'ph_pb', 'ph_con', 'ph_pt'], tp = exById(id).tempo || [2, 0, 1, 0];
      MV.startMove(wrap, tp, i => { if (ph) { ph.textContent = `${t(keys[i])} · ${tp[i]} s`; ph.classList.toggle('on', i === 0 || i === 2); } });
    },
  });
};

// v1.18 : le RIR expliqué simplement, avec la cible de l'exercice si on vient d'une fiche ou d'une séance
A.rirInfo = d => openSheet(() => {
  const e = d.id ? exById(d.id) : null, r = e ? rirTarget(e, null) : null;
  let h = sheetHead(t('rirTitle'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="qz-head"><span class="qz-emoji">${ic.gauge}</span><h2 class="qz-q">${t('rirQ')}</h2><p class="qz-sub">${t('rirDef')}</p></div>`;
  h += `<div class="rir-scale">${[0, 1, 2, 3, 4].map(n => `<div class="rir-cell${r && n >= r[0] && n <= r[1] ? ' on' : ''}"><b>${n}</b><span>${t('rirN' + n)}</span><small>RPE ${10 - n}</small></div>`).join('')}</div>`;
  if (r) h += `<p class="foot center acc">${t('rirForEx', esc(L(e.name)), rirTxt(r))}</p>`;
  h += sec(t('rirWhich')) + `<div class="group">${row({ title: `<b>RIR 2–3</b>`, sub: t('rirHeavy'), cls: 'wrap-sub' })}${row({ title: `<b>RIR 1–2</b>`, sub: t('rirComp'), cls: 'wrap-sub' })}${row({ title: `<b>RIR 0–2</b>`, sub: t('rirIso'), cls: 'wrap-sub' })}</div>`;
  h += sec(t('rirWhy')) + `<div class="group"><div class="row"><div class="row-main"><div class="row-title">${t('rirMuscle')}<span class="role-tag">${t('lvl_grow')}</span></div><div class="row-sub wrap">${t('rirMuscleD')}</div></div></div><div class="row"><div class="row-main"><div class="row-title">${t('rirForce')}<span class="role-tag">${t('lvl_grow')}</span></div><div class="row-sub wrap">${t('rirForceD')}</div></div></div><div class="row"><div class="row-main"><div class="row-title">${t('rirBeg')}<span class="role-tag">${t('lvl_tip')}</span></div><div class="row-sub wrap">${t('rirBegD')}</div></div></div></div>`;
  h += `<p class="foot">${t('rirFoot')}</p>`;
  return h + '</div>';
});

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
  const v = await askText(t('goalTitle'), { value: g ? nw(g, 2) : '', numeric: true, placeholder: uW(), msg: t('goalMsg') });
  if (v == null) return;
  const n = wIn(v);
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
  save(); closeSheet(); render(); if (libIdx() >= 0) refreshSheet(libIdx()); toast(t('added'));
};
A.delCustomEx = async d => {
  const v = await ask(t('deleteExercise'), t('deleteExerciseMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (v) { S.custom = S.custom.filter(e => e.id !== d.id); save(); closeSheet(); render(); if (libIdx() >= 0) refreshSheet(libIdx()); }
};

// ================= Anatomie =================
let anatSel = '', anatVB = null, anatFromEx = false;
const ZOOM_VIEW = { pecs: 'front', abdos: 'front', obliques: 'front', biceps: 'front', quads: 'front', delt_ant: 'front', delt_lat: 'front', avantbras: 'front', adducteurs: 'front', tibial: 'front', cou: 'front', dentele: 'front', flechisseurs: 'front',
  dos: 'back', lombaires: 'back', fessiers: 'back', ischios: 'back', triceps: 'back', traps: 'back', mollets: 'back', coiffe: 'back', delt_post: 'back', rhomboides: 'back', moyen_fessier: 'back' };
// Muscles profonds ou absents du dessin : on colore la région où ils se trouvent (null = pas de région)
const ZONE = { coiffe: 'delt_post', rhomboides: 'traps', dentele: 'obliques', moyen_fessier: 'fessiers', flechisseurs: null };
const FULL_VB = { front: [0, 0, 724, 1448], back: [724, 0, 724, 1448] };
// v1.18 : « cette semaine » (depuis lundi) au lieu des 7 derniers jours
// v1.57 : w = séries pondérées (séries × coefficient du muscle pour l'exercice), d = séries directes (coefficient 1)
const weekVol = () => E.muscleVolume(S.workouts, exById, E.weekStart(Date.now()));
const weekCounts = () => weekVol().w;
const heatLvl = n => !n ? 0 : n < 6 ? 1 : n < 10 ? 2 : n <= 20 ? 3 : 4;
// Épaule : le dessin d'origine n'a qu'un bloc par épaule. On le découpe à la verticale :
// de face, partie intérieure = deltoïde avant, partie extérieure = côté ; de dos, intérieure = arrière, extérieure = côté.
const DELT = { front: { split: [223.9, 504.1], inner: 'delt_ant' }, back: { split: [941.1, 1225.9], inner: 'delt_post' } };
function bodySvg(view, { sel = '', heat = null, lvl = null, fill = null, cls = '', act = 'muscle', prim = [], secd = [] } = {}) {
  const vb = FULL_VB[view], dl = DELT[view], [s0, s1] = dl.split;
  const pcls = k => `m${sel === k ? ' on' : ''}${sel && sel in ZONE && ZONE[sel] === k ? ' zone' : ''}${heat ? ' h' + heatLvl(heat[k]) : ''}${lvl ? ' ' + (lvl[k] || 'p0') : ''}${prim.includes(k) ? ' w1' : secd.includes(k) ? ' w2' : ''}`;
  const part = (k, d, clip) => `<path class="${pcls(k)}" data-a="${act}" data-k="${k}"${fill?.[k] ? ` style="fill:${fill[k]}"` : ''} d="${d}"${clip ? ` clip-path="url(#${clip}-${view})"` : ''}/>`;
  const delts = BODY[view].filter(([k]) => k === 'epaules').map(([, d]) => d);
  const defs = `<defs><clipPath id="dIn-${view}"><rect x="${s0}" y="0" width="${s1 - s0}" height="1448"/></clipPath>
    <clipPath id="dOut-${view}"><rect x="${vb[0]}" y="0" width="${s0 - vb[0]}" height="1448"/><rect x="${s1}" y="0" width="${vb[0] + vb[2] - s1}" height="1448"/></clipPath>
    <clipPath id="dShape-${view}">${delts.map(d => `<path d="${d}"/>`).join('')}</clipPath></defs>`;
  const parts = BODY[view].map(([k, d]) => k === 'epaules' ? part(dl.inner, d, 'dIn') + part('delt_lat', d, 'dOut')
    : k ? part(k, d) : `<path class="b" d="${d}"/>`).join('');
  const sep = [s0, s1].map(x => `<line class="dsep" x1="${x}" y1="280" x2="${x}" y2="420" clip-path="url(#dShape-${view})"/>`).join('');
  return `<svg viewBox="${vb.join(' ')}" class="body ${cls}" data-view="${view}" role="img" aria-label="${t(view)}">${defs}<path class="outline" d="${BODY.outline[view]}"/>${parts}${sep}</svg>`;
}
const fmtSets = n => nf(n, 2); // v1.57 : quarts de série (4,75)
// v1.88 : fiche muscle en 2 onglets : ses exercices (ceux du programme d'abord, listes repliées), et comment il marche
let musTab = 'ex';
const MUSTABS = [['ex', 'musTabEx'], ['how', 'musTabHow']];
A.musTab = (d, el) => { if (musTab === d.k) return; musTab = d.k; haptic(); segSwap(el, 'musIn', musBody); };
const progIds = () => new Set((followedProgram()?.days || []).flatMap(d => d.items.map(i => i.exId)));
function musBody() {
  const inf = MUSCLE_INFO[anatSel];
  if (musTab === 'how') {
    const line = (l, v) => `<div class="row"><div class="row-main"><div class="row-title">${l}</div><div class="row-sub wrap">${esc(v)}</div></div></div>`;
    return `<div class="group top">${line(t('function'), L(inf.fn))}${line(t('origin'), L(inf.origin))}${line(t('insertion'), L(inf.insertion))}</div><p class="foot">${esc(L(inf.description))}</p><p class="foot">${t('anatFoot')}</p>`;
  }
  const mine = progIds(), rank = e => (mine.has(e.id) ? 0 : canDo(e) ? 1 : 2);
  const fsub = e => { const f = focusOf(e); return (f && f.m === anatSel ? ' · ' + t('focusShort', L(f.short)) : '') + (canDo(e) ? '' : ' · ' + t('needsGear')); };
  const list = (k, arr, title, n) => arr.length ? sec(title + ' · ' + arr.length) + `<div class="group">${capped(k, arr.sort((x, y) => rank(x) - rank(y) || L(x.name).localeCompare(L(y.name), loc())).map(e => row({ title: esc(L(e.name)), sub: (mine.has(e.id) ? `<span class="acc">${t('inMyProg')}</span> · ` : '') + esc(L(EQUIPMENT[e.equipment]) + fsub(e)), a: 'exDetail', data: { id: e.id }, chev: true })), n)}</div>` : '';
  return list('mt', allEx().filter(e => e.primaryMuscles.includes(anatSel)), t('targets'), 6)
    + list('ma', allEx().filter(e => !e.primaryMuscles.includes(anatSel) && e.secondaryMuscles.includes(anatSel)), t('alsoWorks'), 3);
}
function renderAnat() {
  let h = sheetHead(anatSel ? L(MUSCLES[anatSel]) : t('anatomy'), anatSel && !anatFromEx ? `<button class="txt" data-a="anatBack">${ic.left}${t('anatomy')}</button>` : '', doneBtn()) + '<div class="sheet-body">';
  if (anatSel) {
    const wd = weekData(), x = wd.per[anatSel], view = ZOOM_VIEW[anatSel] || 'front';
    h += `<div class="anat-zoom mus-fig">${bodySvg(view, { sel: anatSel, cls: 'zoom' })}</div>`;
    if (anatSel in ZONE) h += `<p class="foot acc">${t(ZONE[anatSel] ? 'zoneNote' : 'deepNote')}</p>`;
    h += `<div class="stats two"><div class="stat"><b>${x ? `${fmtSets(x.done)} / ${fmtSets(x.target)}` : fmtSets(wd.done[anatSel] || 0)}</b><span>${t(x ? 'setsVsPlan' : 'setsThisWeek')}</span></div><div class="stat"><b>${x && x.dTarget ? `${fmtSets(x.dDone)} / ${fmtSets(x.dTarget)}` : fmtSets(wd.dDone[anatSel] || 0)}</b><span>${t(x && x.dTarget ? 'cfDirVsPlan' : 'cfDirWeek')}</span></div></div>`;
    return h + segHtml(MUSTABS, musTab, 'musTab') + `<div id="musIn">${musBody()}</div></div>`;
  }
  h += `<div class="anat top">${['front', 'back'].map(v => `<figure>${bodySvg(v)}<figcaption>${t(v)}</figcaption></figure>`).join('')}</div>`;
  h += `<p class="foot center">${t('anatomySub')}</p><div class="group top">${Object.keys(MUSCLES).map(k => row({ title: esc(L(MUSCLES[k])), a: 'muscle', data: { k }, chev: true })).join('')}</div>`;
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
  const sh = sheets.findLast(x => x.render === renderAnat); // v1.94 : la fiche du dessus
  zoomSvg(sh?.wrap.querySelector('.anat-zoom svg'), anatVB, v => { anatVB = v; });
}
function anatRefresh() {
  const i = sheets.findLastIndex(sh => sh.render === renderAnat);
  refreshSheet(i);
  const b = sheets[i]?.wrap.querySelector('.sheet-body'); if (b) b.scrollTop = 0;
  requestAnimationFrame(zoomAnat);
}
A.openAnat = d => {
  const under = sheets.some(x => x.render === renderAnat) ? { anatSel, anatVB, anatFromEx, musTab } : null; // v1.94 : idem pour deux fiches muscle
  capOpen.clear(); musTab = 'ex'; anatSel = d.k || ''; anatVB = null; anatFromEx = d.from === 'ex';
  openSheet(renderAnat, { onClose: () => { if (under) ({ anatSel, anatVB, anatFromEx, musTab } = under); } });
  if (anatSel) setTimeout(zoomAnat, 380);
};
A.muscle = d => {
  const inZoom = !!anatSel;
  if (!inZoom) anatVB = null;
  capOpen.clear(); anatSel = d.k; haptic(); anatRefresh();
  if (!inZoom) anatVB = null;
};
A.anatBack = () => { anatSel = ''; anatVB = null; anatRefresh(); };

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
  <label class="frow"><span>${t('weight')}</span><span><input class="num mono" inputmode="decimal" value="${rm.w === '' ? '' : nw(rm.w, 2)}" data-in="rmIn" data-f="w" placeholder="${isLb() ? 175 : 80}"> ${uW()}</span></label>
  <label class="frow"><span>${t('reps')}</span><span><input class="num mono" inputmode="numeric" value="${rm.r}" data-in="rmIn" data-f="r" placeholder="8"></span></label></div>
  <div id="rmRes">${rmRes()}</div><p class="foot">${t('rmFoot')}</p></div>`);
function rmRes() {
  const e = E.epley(rm.w, rm.r);
  if (!e) return `<div class="empty center">${+rm.r > 12 ? t('rmTooMany') : t('rmEnter')}</div>`;
  return `<div class="stats one"><div class="stat"><b>${kw(e)}</b><span>${t('e1rm')}</span></div></div>` + sec(t('loadForReps')) +
    `<div class="group">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map(r => row({ title: r === 1 ? t('oneRep') : t('nReps', r), right: `<span class="mono">${kw(E.roundTo(E.loadForReps(e, r), 0.5))} · ${Math.round(100 / (1 + r / 30))} %</span>` })).join('')}</div>`;
}
I.rmIn = (d, el) => { const v = d.f === 'w' ? wIn(el.value) : pn(el.value); rm[d.f] = d.f === 'r' && v !== '' ? Math.round(v) : v; $('rmRes').innerHTML = rmRes(); };

// ================= Onglet Progrès =================
let calBase = null;
// v1.18 : 4 parties (Semaine, Historique, Records, Corps) pour aérer ; « Semaine » = le bonhomme de la semaine,
// coloré selon les séries prévues par le programme suivi, avec l'avancement global dans un anneau
let progSeg = 'week', progSel = '', progVB = null;
// v1.64 : dans « Semaine », un sélecteur en haut montre soit les séries de la semaine, soit la récupération
let wkView = 'sets';
const WKVIEWS = [['sets', 'wkvSets'], ['rec', 'recTitle'], ['rank', 'mrkTitle']]; // v1.86 : rangs par muscle
const PSEGS = [['week', 'pgWeek'], ['history', 'pgHistory'], ['records', 'pgRecords'], ['body', 'pgBody']];
// Programme suivi : celui de la dernière séance faite depuis un programme, sinon le premier
function followedProgram() {
  const ws = [...S.workouts].sort((a, b) => b.start - a.start);
  for (const w of ws) { const p = w.programId && P(w.programId); if (p && !p.off) return p; }
  return activePrograms()[0] || null;
}
// Sans programme : repère général de 10 séries par semaine pour les principaux muscles
const GEN_TARGETS = Object.fromEntries(['pecs', 'dos', 'delt_lat', 'delt_post', 'biceps', 'triceps', 'quads', 'ischios', 'fessiers', 'mollets', 'abdos'].map(m => [m, 10]));
function weekData() {
  const p = followedProgram();
  const pv = p ? E.programVolume(p, exById, sl => SLOTS[sl]?.m) : null;
  let targets = pv ? pv.w : null, dT = pv ? pv.d : {};
  if (!targets || !Object.values(targets).some(v => v >= 2)) { targets = GEN_TARGETS; dT = {}; }
  const vol = weekVol(), done = vol.w;
  const wd = { p: targets === GEN_TARGETS ? null : p, done, dDone: vol.d, dTarget: dT, ...E.weekProgress(done, targets, 2, vol.d, dT) };
  // v1.63 : avec un programme, l'avancement = séries validées / séries prévues (changer d'exercice ne le fait plus baisser)
  const planned = wd.p ? wd.p.days.reduce((a, d) => a + d.items.reduce((b, it) => b + (+it.sets || 0), 0), 0) * E.progFreq(wd.p) : 0;
  if (planned) {
    const ws = E.weekStart(Date.now()), made = S.workouts.filter(w => E.weekStart(w.start) === ws).reduce((a, w) => a + w.exercises.reduce((b, e) => b + (w.programId === wd.p.id || e.from === wd.p.id ? E.countSets(e) : 0), 0), 0); // v1.72 : e.from = exercice manqué rattrapé en séance vide
    wd.pct = Math.min(100, Math.round(100 * made / planned)); wd.made = made; wd.planned = planned;
  }
  return wd;
}
const lvlOf = (wd, k) => wd.per[k] ? 'p' + E.progLvl(wd.per[k].r) : (wd.done[k] > 0 ? 'px' : 'p0');
const lvlMap = wd => Object.fromEntries(Object.keys(MUSCLES).map(k => [k, lvlOf(wd, k)]));
// v1.87 : couleur d'un % entre --sc0 (minimum), --sc1 (milieu) et --sc2 (maximum), posées par applyTheme() selon l'esthétique
const scaleCol = p => { const v = Math.max(0, Math.min(100, p)), hi = v > 50; return `color-mix(in srgb, var(--sc${hi ? 2 : 1}) ${Math.round(hi ? 2 * v - 100 : 2 * v)}%, var(--sc${hi ? 1 : 0}))`; };
const SCALE_BG = 'linear-gradient(90deg, var(--sc0), var(--sc1), var(--sc2))';
// Rangs : couleurs de la 1.86 gardées à part (Valentin : « pour les rangs c'est autre chose »)
const RANK_SC = [[0, 244, 63, 94], [25, 217, 70, 239], [50, 139, 92, 246], [75, 14, 165, 233], [100, 16, 185, 129]];
const RANK_BG = `linear-gradient(90deg, ${RANK_SC.map(s => `rgb(${s.slice(1).join(', ')}) ${s[0]}%`).join(', ')})`;
function rankCol(p) {
  const v = Math.max(0, Math.min(100, p)), i = Math.max(1, RANK_SC.findIndex(s => s[0] >= v)), [a, ...x] = RANK_SC[i - 1], [b, ...y] = RANK_SC[i];
  return `rgb(${x.map((c, j) => Math.round(c + (y[j] - c) * (v - a) / (b - a))).join(', ')})`;
}
// Barre d'échelle : mark = % du muscle choisi ; ready = seuil « prêt » de la récupération
const scaleBar = ({ mark = null, ready = null, ticks = null } = {}) => {
  const at = p => `left:${Math.max(0, Math.min(100, p))}%`;
  return `<div class="scale"><div class="scale-bar" style="background:${ticks ? RANK_BG : SCALE_BG}">${ready == null ? '' : `<i class="scale-ready" style="${at(ready)}"></i>`}${mark == null ? '' : `<i class="scale-mark" style="${at(mark)};background:${scaleCol(mark)}"></i>`}</div>
    <div class="scale-tk">${ticks ? ticks.map(([p, l]) => `<span class="mid" style="${at(p)}">${l}</span>`).join('') + '</div></div>' : `<span style="left:0">1 %</span>${ready == null ? `<span style="left:50%">50 %</span>` : `<span class="scale-rd" style="${at(ready)}">${t('scaleReady', ready)}</span>`}<span style="left:100%">100 %</span></div></div>`}`;
};
function ring(pct, big, small = '', col = '') {
  const r = 27, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
  return `<div class="ring p${E.progLvl(pct / 100)}" role="img" aria-label="${pct} %"><svg viewBox="0 0 64 64"><circle class="ring-bg" cx="32" cy="32" r="${r}"/><circle class="ring-fg" cx="32" cy="32" r="${r}" stroke-dasharray="${(c * v / 100).toFixed(1)} ${c.toFixed(1)}"${col && v ? ` style="stroke:${col}"` : ''}/></svg><span class="ring-t"><b>${big}</b>${small ? `<small>${small}</small>` : ''}</span></div>`;
}
const fillMap = wd => Object.fromEntries(Object.entries(wd.per).filter(([, x]) => x.r > 0).map(([m, x]) => [m, scaleCol(100 * x.r)]));
const pgLegend = mark => scaleBar({ mark }) + `<div class="legend pg-legend"><span><i class="lg px"></i>${t('lgPx')}</span></div>`;
function weekHero() {
  const sw = `<div class="pad wk-pad"><div class="seg wk-seg seg-drag">${WKVIEWS.map(([k, l]) => `<button class="${wkView === k ? 'on' : ''}" data-a="wkView" data-k="${k}">${t(l)}</button>`).join('')}</div></div>`;
  return sw + `<div id="wkIn">${weekHtml()}</div>`;
}
function weekHtml() {
  if (wkView === 'rec') return recoveryHtml();
  if (wkView === 'rank') return ranksHtml();
  const thisWeek = weekWs(), wd = weekData(), lv = lvlMap(wd), fill = fillMap(wd), vol = thisWeek.reduce((a, w) => a + E.volume(w), 0);
  // En haut : stats discrètes en pastilles (à gauche) et anneau d'avancement (dans le coin)
  const x = progSel && wd.per[progSel], pct = x ? Math.round(100 * x.r) : 0;
  const rg = progSel ? ring(pct, x ? pct + ' %' : '–', x ? `${fmtSets(x.done)}/${fmtSets(x.target)}` : '', x ? scaleCol(pct) : '') : ring(wd.pct, wd.pct + ' %', t('ringWeek'), scaleCol(wd.pct));
  let h = `<section class="wk-hero"><div class="wkh-top"><div class="wk-pills">
    <button class="gpill" data-a="wkInfo" data-k="n"><b>${thisWeek.length}</b>${tn('pillSessions', thisWeek.length)}</button>
    ${flamePill()}
    <button class="gpill" data-a="wkInfo" data-k="kg"><b>${nw(vol, 0)}</b>${t('pillKg')}</button>
    <button class="gpill acc" data-a="openRecap">${ic.recap}${t('pillRecap')}</button></div><button class="ring-b" ${x ? `data-a="musEx" data-k="${progSel}"` : 'data-a="wkInfo" data-k="n"'}>${rg}</button></div>`;
  if (progSel) {
    const view = ZOOM_VIEW[progSel] || 'front';
    h += `<div class="wk-fig sel"><div class="anat-zoom pg">${bodySvg(view, { sel: progSel, lvl: lv, fill, cls: 'zoom pg', act: 'progMuscle' })}</div></div>`;
    h += `<div class="wk-sel"><b>${esc(L(MUSCLES[progSel]))}</b><span>${x ? t(x.r >= 1 ? 'mSetsDone' : 'mSetsOf', fmtSets(x.done), fmtSets(x.target), fmtSets(Math.max(0, x.target - x.done))) : t('mNoTarget', fmtSets(wd.done[progSel] || 0))}</span>
      <span>${x && x.dTarget ? t('mDirect', fmtSets(x.dDone), fmtSets(x.dTarget)) : t('mDirectNo', fmtSets(wd.dDone[progSel] || 0))}</span>
      <div class="wk-btns"><button class="cap" data-a="progMuscle" data-k="">${ic.left}${t('wholeBody')}</button><button class="cap" data-a="musEx" data-k="${progSel}">${t('musExBtn')}</button><button class="cap acc" data-a="openAnat" data-k="${progSel}" data-from="ex">${t('muscleCard')}${ic.chev}</button></div></div>`;
  } else {
    h += `<div class="wk-fig"><div class="anat">${['front', 'back'].map(v => `<figure>${bodySvg(v, { lvl: lv, fill, act: 'progMuscle' })}</figure>`).join('')}</div></div>`;
    h += `<p class="wk-cap">${wd.p ? t('pgTargetOf', esc(wd.p.name)) : t('pgTargetGen')}</p>`;
  }
  h += pgLegend(x ? pct : null) + '</section>';
  if (progSel) h += coefBlock(progSel); // v1.57 : coefficient et séries pondérées de chaque exercice
  // Liste des muscles, repliable (fermée de base pour garder la page aérée)
  const open = S.settings.musList === true;
  h += `<div class="pad"><button class="disc" data-a="toggleMusList" aria-expanded="${open}">${t(open ? 'hideMuscles' : 'showMuscles')}${open ? ic.up : ic.down}</button></div>`;
  if (open) {
    const inPlan = Object.keys(wd.per).sort((a, b) => wd.per[a].r - wd.per[b].r);
    const outPlan = Object.keys(MUSCLES).filter(k => !wd.per[k] && wd.done[k] > 0).sort((a, b) => wd.done[b] - wd.done[a]);
    const mrow = k => { const x = wd.per[k], w = x ? Math.min(1, x.r) : 1; return `<button class="mrow${progSel === k ? ' on' : ''}" data-a="musEx" data-k="${k}"><span class="mrow-n">${esc(L(MUSCLES[k]))}</span><span class="mrow-t"><span class="mrow-f ${lvlOf(wd, k)}" style="width:${100 * w}%${x ? `;background:${scaleCol(100 * x.r)}` : ''}"></span></span><span class="mono mrow-v">${x ? `${fmtSets(x.done)}/${fmtSets(x.target)}` : fmtSets(wd.done[k])}${x ? `<small class="mrow-pct">${Math.round(100 * x.r)} %</small>` : ''}<small>${x && x.dTarget ? t('mrDir', fmtSets(x.dDone), fmtSets(x.dTarget)) : t('mrDirNo', fmtSets(wd.dDone[k] || 0))}</small></span></button>`; };
    h += `<div class="group">${inPlan.map(mrow).join('')}</div>`;
    if (outPlan.length) h += sec(t('outOfPlan')) + `<div class="group">${outPlan.map(mrow).join('')}</div>`;
    h += `<p class="foot">${t('pgListFoot2')}</p>`;
    h += sec(t('musAllSec')) + `<div class="group">${row({ title: `<span class="row-ic">${ic.exercises}</span><span class="acc">${t('musAllRow')}</span>`, a: 'musAll', chev: true })}</div>`;
  }
  return h;
}
A.wkView = (d, el) => { if (wkView === d.k) return; wkView = d.k; haptic(); segSwap(el, 'wkIn', weekHtml); };
// v1.88 : la pastille part tout de suite, le contenu est remplacé juste après (dessiner le bonhomme la faisait saccader)
let segJob = 0;
const segPrev = {}, segKey = sg => { const b = sg.querySelectorAll(':scope > button'); return (b[0].dataset.a || '') + ':' + b.length; };
function segSwap(el, id, html, after) {
  // v1.94 : chercher la zone dans la feuille touchée : deux fiches empilées ont les mêmes id, et $(id) prenait celle du dessous
  const scope = el?.closest?.('.sheet') || document, find = () => scope.querySelector('#' + id);
  const sg = el?.closest?.('.seg'), box = find(), bs = sg ? [...sg.querySelectorAll(':scope > button')] : [], from = bs.findIndex(b => b.classList.contains('on')), to = bs.indexOf(el);
  if (!sg || !box || to < 0) { render(); return; }
  bs.forEach((b, i) => b.classList.toggle('on', i === to)); segMove(sg, to);
  const job = ++segJob;
  requestAnimationFrame(() => setTimeout(() => {
    const cur = find(); if (job !== segJob || !cur) return;
    cur.innerHTML = html(); cur.style.setProperty('--dx', (to > from ? 14 : -14) + 'px');
    cur.classList.remove('seg-in'); void cur.offsetWidth; cur.classList.add('seg-in');
    if (progSel && tab === 'progress' && !sheets.length) zoomProg();
    after?.(cur);
  }));
}
// ---------- v1.88 : flamme calée sur les séances prévues, et détail de la semaine ----------
const weekWs = () => { const wk = E.weekStart(Date.now()); return S.workouts.filter(w => E.weekStart(w.start) === wk); };
const planN = p => p ? Math.max(1, Math.min(7, p.days.filter(d => d.items.length).length * E.progFreq(p))) : 1;
const flameGoal = () => S.settings.wkGoal || planN(followedProgram()); // séances prévues cette semaine
// Semaine passée : l'objectif noté à ce moment-là ; avant la 1.88 : le programme suivi cette semaine-là, sinon au moins 1 séance
function flameGoalOf(wk) {
  if (wk === E.weekStart(Date.now())) return flameGoal();
  if (S.wkGoals?.[wk]) return S.wkGoals[wk];
  const n = {}; S.workouts.forEach(w => { if (w.programId && P(w.programId) && E.weekStart(w.start) === wk) n[w.programId] = (n[w.programId] || 0) + 1; });
  const id = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  return id ? planN(P(id)) : 1;
}
// ---------- v1.89 : pause (vacances, maladie, blessure), flamme nutrition, animations ----------
const PZ = { vac: ['🌴', 'pzVac'], sick: ['🤒', 'pzSick'], inj: ['🩹', 'pzInj'] };
const pausedDay = (nut = false) => { const l = (S.pauses || []).filter(p => !nut || p.n).map(p => [E.dayNum(p.from), p.to == null ? Infinity : E.dayNum(p.to)]); return d => l.some(([a, b]) => d >= a && d < b); };
const curPause = (nut = false) => { const d = E.dayNum(Date.now()); return (S.pauses || []).find(p => (!nut || p.n) && d >= E.dayNum(p.from) && (p.to == null || d < E.dayNum(p.to))) || null; };
const flameNow = () => E.flame(S.workouts, flameGoalOf, Date.now(), pausedDay());
function flameNote() { // un programme agrandi en cours de semaine ne casse pas la flamme : on garde le plus petit objectif
  if (!S.workouts.length) return;
  const k = E.weekStart(Date.now()), g = flameGoal(), o = S.wkGoals?.[k], v = o && !S.settings.wkGoal ? Math.min(o, g) : g;
  if (v !== o) { (S.wkGoals = S.wkGoals || {})[k] = v; save(); }
}
// Nutrition : un jour compte si au moins 2 aliments sont notés (compléments à part), ou, au choix, si les protéines sont atteintes
const nutMode = () => S.settings.nkMode === 'prot' && S.nutri.targets?.p ? 'prot' : 'log';
const nutOk = k => { const l = (S.nutri.log[k] || []).filter(x => !x.sup); return nutMode() === 'prot' ? l.reduce((a, x) => a + (+x.p || 0), 0) >= 0.9 * S.nutri.targets.p : l.length >= 2; };
const nutDaysOk = () => Object.keys(S.nutri.log || {}).filter(nutOk).map(k => ({ start: keyToTs(k) + 43200e3 }));
const nutGoal = () => S.settings.nkGoal || 5;
const nutGoalOf = wk => wk === E.weekStart(Date.now()) ? nutGoal() : S.nkGoals?.[wk] || nutGoal();
const nutNow = () => E.flame(nutDaysOk(), nutGoalOf, Date.now() + 43200e3, pausedDay(true));
const nutUsed = () => !!S.nutri.targets || Object.values(S.nutri.log || {}).some(l => l.length);
function nutNote() { const k = E.weekStart(Date.now()); if (nutUsed() && S.nkGoals?.[k] !== nutGoal()) { (S.nkGoals = S.nkGoals || {})[k] = nutGoal(); save(); } }
// Tout ce qu'il faut pour dessiner une flamme : kind = 'w' (séances) ou 'n' (nutrition)
function streak(kind) {
  const n = kind === 'n', f = n ? nutNow() : flameNow(), goal = n ? nutGoal() : flameGoal(), wk = E.weekStart(Date.now()), pz = curPause(n);
  const done = n ? nutDaysOk().filter(x => E.weekStart(x.start) === wk).length : weekWs().length;
  return { n, f, goal, pz, done, need: E.weekNeed(goal, wk, null, pausedDay(n)) };
}
const flameIc = x => x.pz ? `<i class="fl-emo pz-${x.pz.why}">${PZ[x.pz.why][0]}</i>` : x.n ? '<i class="fl-emo salad">🥗</i>' : ic.flame;
function flamePill(mini = false, kind = 'w') {
  const x = streak(kind), full = !x.pz && x.done >= x.need && x.done > 0, lab = t(x.n ? 'nkTitle' : 'flTitle') + ' : ' + tn('flDays', x.f.cur) + (x.pz ? ', ' + t('pzOn') : ', ' + t('flWeek', x.done, x.need));
  return `<button class="gpill fl ${kind}${x.f.cur ? ' lit' : ''}${full ? ' full' : ''}${x.pz ? ' paused' : ''}${mini ? ' mini' : ''}" data-a="${x.n ? 'nutOpen' : 'flameOpen'}" aria-label="${esc(lab)}">${flameIc(x)}<b>${x.f.cur}</b>${mini ? (x.pz ? '' : `<span class="fl-w">${x.done}/${x.need}</span>`) : tn('flPill', x.f.cur)}</button>`;
}
const homePills = () => `${S.workouts.length || S.programs.length ? flamePill(true) : ''}${nutUsed() ? flamePill(true, 'n') : ''}`;
const pzDay = ts => dStr(ts, { day: 'numeric', month: 'long' });
function pauseBlock(x) {
  const p = curPause();
  let h = sec(t('pzSec'));
  if (p) return h + `<div class="group pz-card"><div class="row"><i class="fl-emo big pz-${p.why}">${PZ[p.why][0]}</i><div class="row-main"><div class="row-title">${t(PZ[p.why][1])}</div><div class="row-sub wrap">${p.to == null ? t('pzSince', pzDay(p.from)) : t('pzUntil', pzDay(p.from), pzDay(p.to - 43200e3))}${p.n ? ' · ' + t('pzBoth') : ''}</div></div></div>${row({ title: `<span class="acc">${t('pzResume')}</span>`, a: 'pauseEnd' })}</div><p class="foot">${t('pzFootOn')}</p>`;
  return h + `<div class="group">${Object.entries(PZ).map(([k, [emo, l]]) => row({ title: `<span class="row-ic">${emo}</span>${t(l)}`, a: 'pauseNew', data: { k }, chev: true })).join('')}</div><p class="foot">${t('pzFoot')}</p>`;
}
function flameView(kind) {
  const x = streak(kind), left = Math.max(0, x.need - x.done), man = x.n ? S.settings.nkGoal : S.settings.wkGoal;
  let h = sheetHead(t(x.n ? 'nkTitle' : 'regTitle'), '', doneBtn()) + '<div class="sheet-body">';
  const spark = x.f.cur && !x.pz ? `<span class="fl-sparks">${'<i></i>'.repeat(7)}</span>` : x.pz ? `<span class="fl-snow">${'<i>❄</i>'.repeat(7)}</span>` : '';
  h += `<div class="fl-hero ${kind}${x.f.cur ? ' lit' : ''}${x.pz ? ' paused' : ''}${!x.pz && x.done >= x.need && x.done ? ' full' : ''}"><div class="fl-main"><div class="fl-art">${flameIc(x)}${spark}</div><div><b class="fl-num" data-to="${x.f.cur}">${x.f.cur}</b><span>${x.pz ? t('pzOn') : tn(x.n ? 'nkDays' : 'flDays', x.f.cur)}</span></div></div><div class="fl-dots">${Array.from({ length: Math.max(x.need, x.done) }, (_, i) => `<i class="${i < x.done ? 'on' : ''}" style="--i:${i}"></i>`).join('')}</div><small>${x.pz ? t('pzKept') : t(x.n ? 'nkWeek' : 'flWeek', x.done, x.need) + ' · ' + (left ? tn(x.n ? 'nkLeft' : 'flLeft', left) : t('flOk'))}</small></div>`;
  // Les autres chiffres, en petit, puis les 12 derniers mois en grand
  const days = x.n ? nutDaysOk() : S.workouts, year = new Date().getFullYear(), day0 = new Date(); day0.setHours(0, 0, 0, 0);
  const inYear = days.filter(w => new Date(w.start).getFullYear() === year).length, per = days.filter(w => w.start >= day0.getTime() - 84 * 864e5).length / 12;
  h += `<div class="reg-strip">${[[x.f.best, t(x.n ? 'nkBest' : 'flBest')], x.n ? [days.length, t('nkTotal')] : [E.weekStreak(S.workouts), t('regWeeks')], [inYear, t(x.n ? 'nkYear' : 'regYear', year)], [nf(per, 1), t('regAvg')]].map(([v, l]) => `<div><b class="mono">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
  const cnt = {}; days.forEach(w => { const k = dayKey(w.start); cnt[k] = (cnt[k] || 0) + 1; });
  h += sec(t('ymTitle')) + yearGrid(cnt, pausedDay(x.n), x.n ? '' : 'calDay');
  h += pauseBlock(x);
  const seg = (list, cur, a, lab) => `<div class="seg sm">${list.map(k => `<button class="${cur === k ? 'on' : ''}" data-a="${a}" data-k="${k}">${lab(k)}</button>`).join('')}</div>`;
  if (x.n) {
    h += sec(t('nkGoal')) + `<div class="group"><div class="frow col-f">${seg([1, 2, 3, 4, 5, 6, 7], x.goal, 'nutGoal', k => k)}</div></div>`;
    h += sec(t('nkWhat')) + `<div class="group"><div class="frow col-f">${seg(['log', 'prot'], nutMode(), 'nutMode', k => t(k === 'log' ? 'nkLog' : 'nkProt'))}</div></div><p class="foot">${nutMode() === 'prot' ? t('nkProtFoot', S.nutri.targets.p) : t('nkLogFoot')}</p>`;
    return h + `<p class="foot">${t('nkFoot')}</p></div>`;
  }
  h += sec(t('flGoal')) + `<div class="group"><div class="frow col-f">${seg([0, 1, 2, 3, 4, 5, 6, 7], man || 0, 'flameGoal', k => k || t('flAuto'))}</div></div><p class="foot">${man ? t('flGoalMan') : followedProgram() ? t('flGoalAuto', followedProgram().name, planN(followedProgram())) : t('flGoalNone')}</p>`;
  return h + `<p class="foot">${t('flFoot')}</p></div>`;
}
// Le grand chiffre défile jusqu'à sa valeur à l'ouverture
function countUp(wrap) {
  const el = wrap.querySelector('.fl-num'), to = +el?.dataset.to;
  if (!(to > 1) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t0 = performance.now(), step = now => { const k = Math.min(1, (now - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
  el.textContent = 0; requestAnimationFrame(step);
}
const flameSheet = kind => { openSheet(() => flameView(kind)); countUp(sheets.at(-1).wrap); };
A.flameOpen = () => { haptic(); flameSheet('w'); };
A.nutOpen = () => { haptic(); flameSheet('n'); };
const streakChanged = () => { save(); haptic(); refreshSheet(); render(); };
A.flameGoal = d => { if (+d.k) S.settings.wkGoal = +d.k; else delete S.settings.wkGoal; (S.wkGoals = S.wkGoals || {})[E.weekStart(Date.now())] = flameGoal(); streakChanged(); };
A.nutGoal = d => { S.settings.nkGoal = +d.k; nutNote(); streakChanged(); };
A.nutMode = d => { if (d.k === 'prot' && !S.nutri.targets?.p) { toast(t('nkNeedT')); return; } S.settings.nkMode = d.k; streakChanged(); };
// Nouvelle pause : raison, début, durée, nutrition avec ou non
let pz = null;
const pzFrom = () => { const d = new Date(); d.setHours(0, 0, 0, 0); if (pz.st) { const w = E.weekStart(d.getTime()); return pz.st === 1 ? w : E.shiftWeek(w, -1); } return d.getTime(); };
function pauseView() {
  const seg = (list, cur, a) => `<div class="seg sm">${list.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-a="${a}" data-k="${k}">${t(l)}</button>`).join('')}</div>`;
  let h = sheetHead(t(PZ[pz.why][1]), cancelBtn(), '') + `<div class="sheet-body"><div class="pz-art"><i class="fl-emo huge pz-${pz.why}">${PZ[pz.why][0]}</i></div>`;
  h += sec(t('pzStart')) + `<div class="group"><div class="frow col-f">${seg([[0, 'today'], [1, 'pzMon'], [2, 'pzPrev']], pz.st, 'pauseSt')}</div></div>`;
  h += sec(t('pzLen')) + `<div class="group"><div class="frow col-f">${seg([[7, 'pz7'], [14, 'pz14'], [30, 'pz30'], [0, 'pzOpen']], pz.len, 'pauseLen')}</div></div>`;
  h += `<div class="group"><label class="frow"><span>${t('pzNut')}</span><input type="checkbox" switch class="switch" data-c="pauseNut"${pz.n ? ' checked' : ''}></label></div>`;
  return h + `<div class="pad top"><button class="btn-primary" data-a="pauseGo">${t('pzGo')}</button></div></div>`;
}
A.pauseNew = d => { pz = { why: d.k, st: 0, len: 0, n: d.k !== 'inj' }; haptic(); openSheet(pauseView); };
A.pauseSt = d => { pz.st = +d.k; haptic(); refreshSheet(); };
A.pauseLen = d => { pz.len = +d.k; haptic(); refreshSheet(); };
C.pauseNut = (d, el) => { pz.n = el.checked; haptic(); };
A.pauseGo = () => {
  const from = pzFrom(); let to = null;
  if (pz.len) { const d = new Date(from); d.setDate(d.getDate() + pz.len); to = d.getTime(); if (to <= Date.now()) { toast(t('pzPast')); return; } }
  (S.pauses = S.pauses || []).push({ from, to, why: pz.why, n: pz.n });
  closeSheet(); streakChanged(); pushSyncSoon(); toast(t('pzDone'));
};
A.pauseEnd = () => {
  const p = curPause(); if (!p) return;
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (d.getTime() <= p.from) S.pauses = S.pauses.filter(x => x !== p); else p.to = d.getTime();
  streakChanged(); pushSyncSoon(); toast(t('pzBack'));
};
// « Séances » et « kg soulevés » : le détail de la semaine, par séance et par exercice
A.wkInfo = d => { capOpen.clear(); openSheet(() => {
  const ws = weekWs().sort((a, b) => b.start - a.start), wd = weekData(), wk = E.weekStart(Date.now()), pw = E.shiftWeek(wk, -1);
  const vol = ws.reduce((a, w) => a + E.volume(w), 0), same = S.workouts.filter(w => w.start >= pw && w.start <= Date.now() - (wk - pw)), prev = same.reduce((a, w) => a + E.volume(w), 0);
  let h = sheetHead(t('wiTitle'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="stats four">${stat(`${ws.length}/${flameGoal()}`, t('wiSess'))}${stat(wd.planned ? `${wd.made}/${wd.planned}` : ws.reduce((a, w) => a + w.exercises.reduce((b, e) => b + E.countSets(e), 0), 0), t('wiSets'))}${stat(kw(vol, 0), t('volume'))}${stat(dur(ws.reduce((a, w) => a + w.end - w.start, 0)), t('duration'))}</div>`;
  h += `<p class="foot">${prev ? t(vol >= prev ? 'wiUp' : 'wiDown', kw(Math.abs(vol - prev), 0), kw(prev, 0)) : t('wiNoPrev')}</p>`;
  const A1 = sec(t('wiBySess')) + `<div class="group">${ws.map(w => row({ title: esc(w.name), sub: dStr(w.start, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + dur(w.end - w.start), right: `<span class="mono">${kw(E.volume(w), 0)}</span>`, a: 'openWorkout', data: { id: w.id }, chev: true })).join('') || `<div class="empty">${t('wiNone')}</div>`}</div>`;
  const by = {}; ws.forEach(w => w.exercises.forEach(e => { const v = E.volume({ exercises: [e] }); if (v > 0) by[e.exId] = (by[e.exId] || 0) + v; }));
  const ex = Object.entries(by).sort((a, b) => b[1] - a[1]), top = ex[0]?.[1] || 1;
  const B1 = ex.length ? sec(t('wiByEx')) + `<div class="group">${capped('wi', ex.map(([id, v]) => `<button class="row wi-row" data-a="exDetail" data-id="${esc(id)}" data-v="perf"><div class="row-main"><div class="row-title">${esc(exName(id))}</div><span class="rec-bar"><i style="width:${Math.max(3, 100 * v / top)}%;background:var(--accent)"></i></span></div><span class="row-right mono">${kw(v, 0)}</span></button>`), 6)}</div>` : '';
  h += d.k === 'kg' ? B1 + A1 : A1 + B1;
  return h + (d.k === 'kg' ? `<p class="foot">${t('wiKgFoot')}</p>` : '') + '</div>';
}); };
// Liste longue : les n premières lignes, puis « Voir les x autres »
const capOpen = new Set();
const capped = (k, rows, n) => rows.length <= n + 2 || capOpen.has(k) ? rows.join('') : rows.slice(0, n).join('') + `<button class="row cap-more" data-a="capMore" data-k="${k}"><div class="row-main"><div class="row-title acc">${t('capMore', rows.length - n)}</div></div><span class="chev">${ic.down}</span></button>`;
A.capMore = d => { capOpen.add(d.k); haptic(); refreshSheet(); };
// v1.36 : exercices du programme suivi qui travaillent un muscle (principal ou secondaire ; créneaux pas encore choisis compris)
function progExFor(k) {
  const p = followedProgram(), out = [];
  if (!p) return { p: null, out };
  p.days.forEach(day => day.items.forEach(x => {
    if (x.exId) { const e = exById(x.exId); if (!e) return; const pr = e.primaryMuscles.includes(k), se = e.secondaryMuscles.includes(k); if (pr || se) out.push({ day, x, e, pr }); }
    else if (SLOTS[x.slot]?.m === k) out.push({ day, x, e: null, pr: true });
  }));
  return { p, out };
}
function musExView(k) {
  const er = e => row({ title: esc(L(e.name)), sub: exSubTxt(e) + ' · ×' + cfTxt(E.coefOf(e, k)), a: 'exDetail', data: { id: e.id }, chev: true });
  let h = sheetHead(L(MUSCLES[k]), '', doneBtn()) + '<div class="sheet-body">';
  h += coefBlock(k); // v1.57 : prévu, fait, coefficient et séries pondérées de chaque exercice
  const all = filterEx('', k, ''), s2 = filterEx('', k, '', true);
  h += sec(t('musAllEx', all.length)) + `<div class="group">${capped('xa', all.map(er), 6) || `<div class="empty">${t('noResult')}</div>`}</div>`;
  if (s2.length) h += sec(t('alsoWorks')) + `<div class="group">${capped('xb', s2.map(er), 3)}</div>`;
  return h + '</div>';
}
// ---------- v1.57 : coefficient de chaque exercice pour un muscle (1 cible, 0,5 / 0,25 synergiste, 0 stabilisateur) ----------
const cfTxt = v => nf(v, 2);
const cfPill = (e, k) => { const c = E.coefOf(e, k); return `<button class="cf c${String(c).replace('.', '')}${E.coefEdited(e, k) ? ' ed' : ''}" data-a="coefOpen" data-id="${esc(e.id)}" data-k="${k}" aria-label="${t('cfEdit')}">×${cfTxt(c)}</button>`; };
const cfRow = (title, sub, pill, w) => `<div class="row cf-row"><div class="row-main"><div class="row-title">${title}</div><div class="row-sub wrap">${sub}</div></div><div class="row-right cf-r">${pill}<b class="mono">= ${nf(w, 2)}</b></div></div>`;
function coefBlock(k) {
  const p = followedProgram(), f = p ? E.progFreq(p) : 1, wd = weekData(), x = wd.per[k];
  let h = `<div class="stats two"><div class="stat"><b>${x && x.dTarget ? `${fmtSets(x.dDone)} / ${fmtSets(x.dTarget)}` : fmtSets(wd.dDone[k] || 0)}</b><span>${t('cfDirect')}</span></div><div class="stat"><b>${x ? `${fmtSets(x.done)} / ${fmtSets(x.target)}` : fmtSets(wd.done[k] || 0)}</b><span>${t('cfWeighted')}</span></div></div>`;
  if (p) {
    const rows = [];
    p.days.forEach(day => day.items.forEach(it => {
      const n = (+it.sets || 0) * f; if (!n) return;
      const sub = esc(day.name) + ' · ' + (f > 1 ? t('cfSetsF', it.sets, f) : tn('nSetsS', it.sets));
      if (it.exId) {
        const e = exById(it.exId); if (!e || !E.coefMuscles(e).includes(k)) return;
        rows.push(cfRow(esc(L(e.name)), sub, cfPill(e, k), n * E.coefOf(e, k)));
      } else if (SLOTS[it.slot]?.m === k) rows.push(cfRow(`<span class="acc">${t('exToPick')}</span>`, sub, `<span class="cf c1">×1</span>`, n));
    }));
    h += sec(t('cfPlan', p.name)) + `<div class="group">${rows.join('') || `<div class="empty">${t('musNoneInProg')}</div>`}</div>`;
  }
  const since = E.weekStart(Date.now()), agg = {};
  S.workouts.forEach(w => { if (w.start >= since) w.exercises.forEach(ex => { const n = E.countSets(ex); if (n) agg[ex.exId] = (agg[ex.exId] || 0) + n; }); });
  const done = Object.entries(agg).map(([id, n]) => ({ e: exById(id), n })).filter(o => o.e && E.coefMuscles(o.e).includes(k)).sort((a, b) => b.n * E.coefOf(b.e, k) - a.n * E.coefOf(a.e, k));
  h += sec(t('cfDone')) + `<div class="group">${done.map(o => cfRow(esc(L(o.e.name)), tn('nSetsS', o.n), cfPill(o.e, k), o.n * E.coefOf(o.e, k))).join('') || `<div class="empty">${t('cfNoneDone')}</div>`}</div>`;
  return h + `<p class="foot">${t('cfFoot')}</p>`;
}
function coefView(id, k) {
  const e = exById(id), cur = E.coefOf(e, k), base = E.baseCoef(e, k);
  let h = sheetHead(L(MUSCLES[k]), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="group top"><div class="row"><div class="row-main"><div class="row-title">${esc(L(e.name))}</div><div class="row-sub wrap">${t('cfOf', L(MUSCLES[k]))}</div></div></div></div>`;
  h += `<div class="group">${[[1, 'cfL1'], [0.5, 'cfL2'], [0.25, 'cfL3'], [0, 'cfL4']].map(([v, key]) => `<button class="row" data-a="coefSet" data-id="${esc(id)}" data-k="${k}" data-v="${v}" aria-pressed="${v === cur}"><div class="row-main"><div class="row-title"><span class="mono cf-v">${cfTxt(v)}</span> ${t(key)}${v === base ? ` <span class="role-tag">${t('cfDefault')}</span>` : ''}</div><div class="row-sub wrap">${t(key + 'd')}</div></div><span class="cf-ck">${v === cur ? ic.check : ''}</span></button>`).join('')}</div>`;
  if (E.coefEdited(e, k)) h += `<div class="group">${row({ title: `<span class="acc">${t('cfReset', cfTxt(base))}</span>`, a: 'coefReset', data: { id, k } })}</div>`;
  h += `<div class="group">${row({ title: `<span class="acc">${t('seeExCard')}</span>`, a: 'exDetail', data: { id }, chev: true })}</div>`;
  return h + `<p class="foot">${t('cfFoot2')}</p></div>`;
}
const cfRefresh = () => { sheets.forEach((_, i) => refreshSheet(i)); render(); };
A.coefOpen = d => { haptic(); openSheet(() => coefView(d.id, d.k)); };
A.coefSet = d => {
  const e = exById(d.id), v = +d.v, c = S.settings.coef = S.settings.coef || {};
  if (v === E.baseCoef(e, d.k)) { if (c[d.id]) { delete c[d.id][d.k]; if (!Object.keys(c[d.id]).length) delete c[d.id]; } }
  else (c[d.id] = c[d.id] || {})[d.k] = v;
  if (!Object.keys(c).length) delete S.settings.coef;
  save(); haptic(); cfRefresh();
};
A.coefReset = d => {
  const c = S.settings.coef; if (c?.[d.id]) { delete c[d.id][d.k]; if (!Object.keys(c[d.id]).length) delete c[d.id]; if (!Object.keys(c).length) delete S.settings.coef; }
  save(); haptic(); cfRefresh();
};
A.musEx = d => {
  const k = d.k; if (!k) return;
  if (tab === 'progress' && progSel !== k) { if (!progSel) progVB = null; progSel = k; render(); }
  capOpen.clear(); haptic(); openSheet(() => musExView(k));
};
A.musAll = () => openSheet(() => sheetHead(t('musAllRow'), '', doneBtn()) + `<div class="sheet-body"><div class="group top">${Object.keys(MUSCLES).sort((a, b) => L(MUSCLES[a]).localeCompare(L(MUSCLES[b]), loc())).map(k => row({ title: esc(L(MUSCLES[k])), right: `<span class="mono">${filterEx('', k, '').length}</span>`, a: 'musEx', data: { k }, chev: true })).join('')}</div><p class="foot">${t('musAllFoot')}</p></div>`);
function zoomProg() {
  const svg = document.querySelector('#main .anat-zoom.pg svg');
  if (svg) zoomSvg(svg, progVB, v => { progVB = v; });
}
A.progMuscle = d => {
  const k = d.k || '';
  if (k && k === progSel) return;
  if (!k || !progSel) progVB = null;
  progSel = k; haptic(); render();
  if (!k) return;
  const hero = document.querySelector('#main .wk-hero'); if (hero && hero.getBoundingClientRect().top < 0) hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
A.toggleMusList = () => { S.settings.musList = S.settings.musList !== true; save(); render(); };
A.progSeg = (d, el) => { if (progSeg === d.k) return; progSeg = d.k; haptic(); segSwap(el, 'pgIn', progHtml); };
const HIST_N = 40; let histAll = false;
A.histMore = () => { histAll = true; render(); };
function vProgress() {
  let h = titleBar(t('tabProgress'));
  h += `<div class="pad"><div class="seg pg-seg seg-drag">${PSEGS.map(([k, l]) => `<button class="${progSeg === k ? 'on' : ''}" data-a="progSeg" data-k="${k}">${t(l)}</button>`).join('')}</div></div>`;
  return h + `<div id="pgIn">${progHtml()}</div>`;
}
// v1.88 : contenu d'un onglet de Corps, à part du sélecteur (la pastille glisse sans que la page entière soit redessinée)
function progHtml() {
  const ws = S.workouts, now = Date.now(), wk = E.weekStart(now);
  let h = '';
  if (progSeg === 'week') return weekHero();
  if (progSeg === 'history') {
    h += `<div class="group top cal">${calendarHtml()}</div>`; // v1.88 : tout en haut
    if (ws.length) h += `<p class="foot">${tn('bestStreak', flameNow().best)}</p>`;
    h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.stats}</span><span class="acc">${t('statsTitle')}</span>`, sub: t('statsSub'), a: 'statsOpen', chev: true })}${row({ title: `<span class="row-ic">${ic.grid}</span><span class="acc">${t('regTitle')}</span>`, sub: tn('regSub', flameNow().cur), a: 'regOpen', chev: true })}${row({ title: `<span class="row-ic">${ic.star}</span><span class="acc">${t('yrRow', yrYear())}</span>`, sub: t('yrRowSub'), a: 'yrOpen', chev: true })}</div>`; // v1.37, v1.38
    const vals = [], labels = [];
    for (let k = 7; k >= 0; k--) {
      const s0 = E.shiftWeek(wk, -k);
      vals.push(ws.filter(w => E.weekStart(w.start) === s0).reduce((a, w) => a + E.volume(w), 0));
      labels.push(dStr(s0, { day: 'numeric', month: 'numeric' }));
    }
    h += sec(t('weeklyVolume')) + `<div class="group chart">${ws.length ? barChart(vals, labels) : `<div class="chart-empty">${t('noData')}</div>`}</div>`;
    h += sec(t('history'));
    const hist = [...ws].sort((a, b) => b.start - a.start);
    const more = histAll ? 0 : Math.max(0, hist.length - HIST_N); // v1.69 : les plus récentes d'abord, le reste à la demande
    h += hist.length ? `<div class="group">${hist.slice(0, hist.length - more).map(w => row({ title: esc(w.name), sub: dStr(w.start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + dur(w.end - w.start), right: `<span class="mono">${kw(E.volume(w), 0)}</span>`, a: 'openWorkout', data: { id: w.id }, chev: true })).join('')}</div>${more ? `<div class="pad"><button class="txt acc center home-more" data-a="histMore">${tn('histMore', more)}</button></div>` : ''}` : `<div class="group"><div class="empty">${t('noWorkout')}</div></div>`;
    return h;
  }
  if (progSeg === 'records') {
    { const cs = S.challenges || []; h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.flame}</span><span class="acc">${t('chTitle')}</span>`, sub: cs.length ? tn('chCount', cs.length) : t('chSub'), a: 'chOpen', chev: true })}${clRow()}${row({ title: `<span class="row-ic">${ic.trophy}</span><span class="acc">${t('slSec')}</span>`, sub: t('slRowSub'), a: 'slOpen', chev: true })}</div>`; } // v1.36, v1.38
    const ids = [...new Set(ws.flatMap(w => w.exercises.map(e => e.exId)))];
    const recs = ids.filter(id => !noRecords(id)).map(id => ({ id, r: E.records(E.sessionsFor(ws, id)) })).filter(x => x.r.maxW > 0 || x.r.e1rm > 0).sort((a, b) => b.r.e1rm - a.r.e1rm);
    h += sec(t('records'));
    h += recs.length ? `<div class="group">${recs.map(x => row({ title: esc(exName(x.id)), sub: t('maxLoad') + ' ' + kw(x.r.maxW) + (S.goals[x.id] ? ' · ' + t('goalShort', nf(S.goals[x.id]), Math.min(100, Math.round(100 * x.r.e1rm / S.goals[x.id]))) : ''), right: x.r.e1rm ? `<span class="mono">${kw(x.r.e1rm)}</span>` : '', a: 'exDetail', data: { id: x.id, v: 'perf' }, chev: true })).join('')}</div><p class="foot">${t('e1rmNote')}</p>` : `<div class="group"><div class="empty">${t('noRecords')}</div></div>`;
    return h;
  }
  // Corps : poids, mensurations et photos
  const body = [...S.body].sort((a, b) => a.ts - b.ts);
  h += `<div class="sec-row"><h2 class="sec flat">${t('body')}</h2><button class="txt" data-a="addBody">${ic.plus}${t('add')}</button></div>`;
  h += wgCard(body); // v2.6 : moyenne sur 7 jours, pesées en points
  h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.bell}</span><span class="acc">${t('wgTitle')}</span>`, sub: wgSub(), a: 'wgOpen', chev: true })}</div>`;
  h += weightTrendHtml(body); // v1.38
  if (body.length) h += `<div class="group top">${body.slice(-5).reverse().map(b => row({ title: dStr(b.ts, { day: 'numeric', month: 'long', year: 'numeric' }), sub: bodyTxt(b), right: b.w ? `<span class="mono">${kw(b.w)}</span>` : '', a: 'bodyMenu', data: { id: b.id }, cls: 'wrap-sub' })).join('')}</div>`;
  const lastPh = PHOTOS.at(-1);
  h += sec(t('photos')) + `<div class="group">${row({ title: `<span class="row-ic">${ic.photo}</span>${t('photos')}`, sub: PHOTOS.length ? tn('nPhotos', PHOTOS.length) + ' · ' + dStr(lastPh.ts, { day: 'numeric', month: 'long' }) : t('photosSub'), a: 'openPhotos', chev: true })}</div>`;
  return h;
}
const bodyTxt = b => [['waist', 'waist'], ['chest', 'chestM'], ['arm', 'arm'], ['thigh', 'thigh'], ['neck', 'neck'], ['hips', 'hips']].filter(([k]) => b[k]).map(([k, l]) => t(l) + ' ' + nf(b[k]) + ' cm').join(' · ') + (bodyFat(b) != null ? ' · ≈ ' + nf(bodyFat(b), 1) + ' % MG' : '');
function calendarHtml() {
  const base = calBase ? new Date(calBase) : new Date(); base.setDate(1); base.setHours(0, 0, 0, 0);
  const y = base.getFullYear(), m = base.getMonth(), first = (base.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const has = new Set(S.workouts.map(w => dayKey(w.start))), today = dayKey(Date.now());
  let h = `<div class="cal-head"><button class="icon-btn sm acc" data-a="calMove" data-k="-1" aria-label="${t('prevMonth')}">${ic.left}</button><span>${base.toLocaleDateString(loc(), { month: 'long', year: 'numeric' })}</span><button class="icon-btn sm acc" data-a="calMove" data-k="1" aria-label="${t('nextMonth')}">${ic.chev}</button></div><div class="cal-grid">`;
  for (let i = 0; i < 7; i++) h += `<span class="cal-wd">${new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: 'narrow' })}</span>`;
  for (let i = 0; i < first; i++) h += '<span></span>';
  for (let dd = 1; dd <= days; dd++) { const k = dayKey(new Date(y, m, dd)); const c = `cal-d mono${has.has(k) ? ' has' : ''}${k === today ? ' today' : ''}`; h += has.has(k) ? `<button class="${c}" data-a="calDay" data-k="${k}">${dd}</button>` : `<span class="${c}">${dd}</span>`; }
  return h + '</div>';
}
// v1.88 : toucher un jour coché ouvre sa séance (ou la liste s'il y en a plusieurs)
A.calDay = d => {
  const ws = S.workouts.filter(w => dayKey(w.start) === d.k).sort((a, b) => a.start - b.start); if (!ws.length) return;
  haptic(); if (ws.length === 1) { A.openWorkout({ id: ws[0].id }); return; }
  openSheet(() => sheetHead(dStr(ws[0].start, { weekday: 'long', day: 'numeric', month: 'long' }), '', doneBtn()) + `<div class="sheet-body"><div class="group top">${ws.map(w => row({ title: esc(w.name), sub: dur(w.end - w.start), right: `<span class="mono">${kw(E.volume(w), 0)}</span>`, a: 'openWorkout', data: { id: w.id }, chev: true })).join('')}</div></div>`);
};
A.calMove = d => { const b = calBase ? new Date(calBase) : new Date(); b.setDate(1); b.setMonth(b.getMonth() + +d.k); calBase = b.getTime(); render(); };
A.openWorkout = d => {
  const id = d.id;
  openSheet(() => {
    const w = S.workouts.find(x => x.id === id); if (!w) return '';
    let h = sheetHead(w.name, `<button class="txt" data-a="editWorkout" data-id="${id}">${t('edit')}</button>`, doneBtn()) + '<div class="sheet-body">';
    h += `<p class="foot top">${dStr(w.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>`;
    h += `<div class="stats">${stat(dur(w.end - w.start), t('duration'))}${stat(kw(E.volume(w), 0), t('volume'))}${stat(w.exercises.reduce((a, e) => a + e.sets.length, 0), t('sets'))}</div>`;
    w.exercises.forEach((e, i) => {
      let n = 0;
      const si = ssInfo(w.exercises, i);
      h += `<h2 class="sec">${si ? `<span class="acc">${t('superset')} ${si.g}${si.pos} · </span>` : ''}${esc(exName(e.exId))}</h2><div class="group${ssCls(si)}">${e.sets.map(s => row({ title: `<span class="set-badge t-${s.type}">${s.type === 'n' ? ++n : t('type_' + s.type + '_s')}</span><span class="mono">${+s.w || !needW(e.exId) ? nw(s.w) : '–'}\u00a0${uW()} × ${+s.r > 0 ? s.r : '–'}</span>`, sub: s.note ? esc(s.note) : '', right: s.rpe !== '' && s.rpe != null ? `<span class="mono">${effTxt(s.rpe)}</span>` : '' })).join('')}${e.notes ? `<div class="row"><div class="row-sub wrap">${esc(e.notes)}</div></div>` : ''}</div>`;
    });
    if (w.notes) h += sec(t('workoutNotes')) + `<div class="group"><div class="row"><div class="row-main wrap">${esc(w.notes)}</div></div></div>`;
    h += wsBox(w);
    h += `<div class="pad top"><button class="btn-primary" data-a="repeatWorkout" data-id="${id}">${ic.play}<span>${t('repeatWorkout')}</span></button></div>`;
    h += `<div class="group top">${row({ title: `<span class="row-ic acc">${ic.compare}</span><span class="acc">${t('compareWith')}</span>`, a: 'cmpOpen', data: { id }, chev: true })}${row({ title: `<span class="row-ic acc">${ic.share}</span><span class="acc">${t('shareWorkout')}</span>`, a: 'shareWorkout', data: { id } })}${row({ title: `<span class="row-ic acc">${ic.photo}</span><span class="acc">${t('shiRow')}</span>`, a: 'shareImg', data: { id } })}</div>`;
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
  const was = JSON.stringify(ed);
  openSheet(renderEdit, { dirty: () => JSON.stringify(ed) !== was });
};
function renderEdit() {
  const typeOpts = v => ['n', 'w', 'd', 'f'].map(k => `<option value="${k}"${v === k ? ' selected' : ''}>${k === 'n' ? t('type_n') : t('type_' + k)}</option>`).join('');
  let h = sheetHead(t('editWorkout'), cancelBtn(), `<button class="txt bold" data-a="saveEdit">${t('save')}</button>`) + '<div class="sheet-body">';
  h += `<div class="group top"><input class="cell-input" value="${esc(ed.name)}" data-c="edName" placeholder="${t('workoutName')}">
    <label class="frow"><span>${t('dateTime')}</span><input class="plain-date" type="datetime-local" value="${toLocalInput(ed.start)}" data-c="edDate"></label>
    <label class="frow"><span>${t('duration')}</span><span><input class="num mono" inputmode="numeric" value="${Math.round((ed.end - ed.start) / 60000)}" data-c="edDur"> min</span></label></div>`;
  ed.exercises.forEach((e, i) => {
    h += `<div class="sec-row"><h2 class="sec flat">${esc(exName(e.exId))}</h2><span><button class="icon-btn sm" data-a="edMove" data-i="${i}" data-dir="-1"${i ? '' : ' disabled'} aria-label="${t('moveUp')}">${ic.up}</button><button class="icon-btn sm danger" data-a="edDelEx" data-i="${i}" aria-label="${t('removeEx')}">${ic.trash}</button></span></div><div class="group">`;
    h += `<div class="ed-row head"><span>${t('type')}</span><span>${uW()}</span><span>${t('reps')}</span><span>${effLabel()}</span><span></span></div>`;
    e.sets.forEach((st, j) => {
      const dd = `data-i="${i}" data-j="${j}"`;
      h += `<div class="ed-row"><select data-c="edSet" data-f="type" ${dd}>${typeOpts(st.type)}</select>
        <input class="mono" inputmode="decimal" value="${st.w === '' ? '' : nw(st.w, 2)}" data-c="edSet" data-f="w" ${dd}>
        <input class="mono" inputmode="numeric" value="${+st.r > 0 ? st.r : ''}" placeholder="–" data-c="edSet" data-f="r" ${dd}>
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
  else st.w = wIn(el.value);
};
C.edExNote = (d, el) => { ed.exercises[+d.i].notes = el.value; };
C.edSetNote = (d, el) => { ed.exercises[+d.i].sets[+d.j].note = el.value.trim(); };
C.edNotes = (d, el) => { ed.notes = el.value; };
A.edAddSet = d => { const sets = ed.exercises[+d.i].sets, last = sets.at(-1); sets.push({ w: last ? last.w : '', r: last ? last.r : '', rpe: '', type: 'n', done: true }); edRefresh(); };
A.edDelSet = d => { ed.exercises[+d.i].sets.splice(+d.j, 1); edRefresh(); };
A.edDelEx = d => { E.removeLinked(ed.exercises, +d.i); edRefresh(); };
A.edMove = d => { E.moveLinked(ed.exercises, +d.i, +d.dir); edRefresh(); };
A.edAddEx = () => openPicker(ids => { ids.forEach(exId => ed.exercises.push({ exId, notes: '', sets: [{ w: '', r: '', rpe: '', type: 'n', done: true }] })); edRefresh(); }, { multi: true });
A.saveEdit = () => {
  document.activeElement?.blur?.();
  const exs = ed.exercises.map(e => ({ ...e, sets: e.sets.map(st => ({ w: +st.w || 0, r: +st.r || 0, rpe: st.rpe === '' || st.rpe == null ? '' : +st.rpe, type: st.type, done: true, ...(st.note ? { note: st.note } : {}) })) })).filter(e => e.sets.length);
  if (exs.length) exs.at(-1).ss = false;
  if (!exs.length) { toast(t('needOneSet')); return; }
  const i = S.workouts.findIndex(x => x.id === ed.id); if (i < 0) return;
  delete ed.ai;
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
  S.timer = null; liveStop(); wkMin = false; save();
  while (sheets.length) closeSheet();
  tab = 'workout'; window.scrollTo(0, 0); render(true); haptic();
};
A.delWorkout = async d => {
  const v = await ask(t('deleteWorkout'), t('deleteWorkoutMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (v) { S.workouts = S.workouts.filter(w => w.id !== d.id); save(); closeSheet(); render(); }
};
A.addBody = () => openSheet(() => sheetHead(t('newMeasure'), cancelBtn(), `<button class="txt bold" data-a="saveBody">${t('add')}</button>`) + `<div class="sheet-body"><div class="group top">
  ${[['bw', 'weight', uW()], ['bwaist', 'waist', 'cm'], ['bchest', 'chestM', 'cm'], ['barm', 'arm', 'cm'], ['bthigh', 'thigh', 'cm'], ['bneck', 'neck', 'cm'], ['bhips', 'hips', 'cm']].map(([idd, l, u]) => `<label class="frow"><span>${t(l)}</span><span><input class="num mono" id="${idd}" inputmode="decimal" placeholder="–"> ${u}</span></label>`).join('')}
  </div><p class="foot">${t('measureFoot')}</p></div>`, { dirty: w => [...w.querySelectorAll('input')].some(x => x.value.trim()) });
A.saveBody = () => {
  const b = { id: uid(), ts: Date.now(), w: wIn($('bw').value), waist: pn($('bwaist').value), chest: pn($('bchest').value), arm: pn($('barm').value), thigh: pn($('bthigh').value), neck: pn($('bneck').value), hips: pn($('bhips').value) };
  if (['w', 'waist', 'chest', 'arm', 'thigh', 'neck', 'hips'].every(k => b[k] === '')) { toast(t('enterValue')); return; }
  S.body.push(b); save(); if (b.w) wgDone(); closeSheet(); render(); haptic();
};
A.bodyMenu = async d => {
  const v = await menu('', [{ label: t('delete'), value: 'del', destructive: true }]);
  if (v === 'del') { S.body = S.body.filter(b => b.id !== d.id); save(); render(); }
};

// ================= Onglet Nutrition =================
let nDay = dayKey(Date.now()), dayNow = nDay;
// v1.69 : appli laissée ouverte la nuit : au changement de jour, le journal passe à aujourd'hui (sauf si une feuille est ouverte : on attend)
function dayRoll() {
  const k = dayKey(Date.now());
  if (k === dayNow || sheets.length || document.querySelector('.alert-wrap, .menu-wrap')) return;
  if (nDay === dayNow) nDay = k;
  dayNow = k;
  if (!(tab === 'workout' && S.active && !wkMin)) render();
}
// Macros affichées : [clé, texte, couleur CSS] (couleurs fixes pour s'y retrouver d'un coup d'œil)
const MACROS = [['p', 'protein', 'var(--m-p)'], ['f', 'fat', 'var(--m-f)'], ['c', 'carbs', 'var(--m-c)'], ['fib', 'fiber', 'var(--m-fib)']];
const sumLog = log => log.reduce((a, x) => ({ kcal: a.kcal + (+x.kcal || 0), p: a.p + (+x.p || 0), c: a.c + (+x.c || 0), f: a.f + (+x.f || 0), fib: a.fib + (+x.fib || 0) }), { kcal: 0, p: 0, c: 0, f: 0, fib: 0 });
function vNutrition() {
  const tg = currentTargets(), log = S.nutri.log[nDay] || [];
  const tot = sumLog(log);
  const today = dayKey(Date.now()), yest = dayKey(Date.now() - 864e5);
  const label = nDay === today ? t('today') : nDay === yest ? t('yesterday') : dStr(keyToTs(nDay), { weekday: 'long', day: 'numeric', month: 'long' });
  nutNote();
  let h = titleBar(t('tabNutrition'), flamePill(true, 'n'));
  h += bilanCard();
  h += `<div class="day-nav"><button class="icon-btn sm acc" data-a="nMove" data-k="-1" aria-label="${t('prevDay')}">${ic.left}</button><span>${esc(label)}</span><button class="icon-btn sm acc" data-a="nMove" data-k="1"${nDay === today ? ' disabled' : ''} aria-label="${t('nextDay')}">${ic.chev}</button></div>`;
  h += weekRings(); // v1.37
  h += `<div class="group macros">`;
  h += macCard(tot, tg); // v2.6 : donut, ronds ou barres
  h += microBlock(); // v1.32
  if (!tg) h += `<button class="row" data-a="openCalc"><div class="row-main"><div class="row-title acc">${t('setTargets')}</div></div><span class="chev">${ic.chev}</span></button>`;
  h += '</div>';
  h += nutTip(tot, tg, log) + dayTiles();
  h += sec(t('journal'));
  h += `<div class="group"><button class="row add" data-a="addFood">${ic.plus}<span>${t('addFood')}</span></button><button class="row add" data-a="recIdeas">${ic.spark}<span>${t('rxIdeas')}</span></button>${!log.length && Object.keys(S.nutri.log).some(k => k !== nDay && (S.nutri.log[k] || []).length) ? `<button class="row add" data-a="copyDay">${ic.copy}<span>${t('cpdRow')}</span></button>` : ''}${journalHtml(log)}</div>`; // v1.43 : ajouter en haut, aliments saisis en dessous
  h += suppDayBlock(); // v1.35
  h += waterHtml(); // v1.37, sous le journal depuis la 1.43
  h += sec(t('nutriTools')) + `<div class="group">${row({ title: `<span class="row-ic">${ic.shake}</span>${t('shkTitle')}`, sub: t(S.nutri.shk?.q ? 'shSub' : 'shSub0'), a: 'shOpen', chev: true })}${row({ title: t('macroCalc'), sub: tg ? t('targetsLine', nf(tg.kcal, 0), tg.p, tg.c, tg.f, tg.fib) : t('macroCalcSub'), a: 'openCalc', chev: true })}`;
  { const b = bilanData(); h += row({ title: `<span class="row-ic">${ic.recap}</span>${t('bilanTitle')}`, sub: b.ready ? (b.low.length ? tn('bilanCardT', b.low.length) + ' · ' + esc(bilanNames(b.low)) : t('bilanAllOk')) : t('bilanWaitSub', b.n, MC.BILAN_MIN), a: 'bilanOpen', chev: true }); }
  { const nb = Object.keys(S.nutri.ban || {}).length, nw = banWarnings().length; h += row({ title: `<span class="row-ic">${ic.x}</span>${t('banTitle')}`, sub: nb ? tn('banCount', nb) + (nw ? ' · ' + tn('banWarnN', nw) : '') : t('banSub'), a: 'banOpen', chev: true }); }
  { const n = (S.nutri.shop || []).filter(x => !x.done).length; h += row({ title: `<span class="row-ic">${ic.cart}</span>${t('shopTitle')}`, sub: n ? tn('shopLeft', n) : t('shopSub'), a: 'shopOpen', chev: true }); } // v1.38
  h += '</div>';
  // v1.19 : compléments (guide + questionnaire)
  h += sec(t('suppSec')) + `<div class="group">${S.suppA ? row({ title: `<span class="row-ic">${ic.check}</span><span class="acc">${t('suppMine')}</span>`, sub: suppMineSub(), a: 'suppResult', chev: true }) : ''}${row({ title: `<span class="row-ic">${ic.spark}</span><span class="acc">${t(S.suppA ? 'suppRedo' : 'suppQuiz')}</span>`, sub: t('suppQuizSub'), a: 'suppQuiz', chev: true })}${row({ title: `<span class="row-ic">${ic.pill}</span><span class="acc">${t('suppGuide')}</span>`, sub: t('suppGuideSub', SUPPS.length), a: 'suppGuide', chev: true })}</div>`;
  h += `<p class="foot">${t('nutriFoot')}</p>`;
  return h;
}
function mbar(label, v, target, col) {
  const pct = target ? Math.round(100 * v / target) : 0;
  return `<div class="mbar"><div class="mbar-top"><span class="mlab"><i class="mdot" style="background:${col}"></i>${label}</span><span class="mono muted">${nf(v, 0)}${target ? ' / ' + nf(target, 0) : ''} g${target ? ' · ' + pct + ' %' : ''}</span></div><div class="mbar-track"><div class="mbar-fill" style="width:${Math.min(100, pct)}%;background:${col}"></div></div></div>`;
}
A.nMove = d => { const tsd = keyToTs(nDay) + +d.k * 864e5 + 3600e3; const k = dayKey(tsd); if (k > dayKey(Date.now())) return; nDay = k; render(); };
A.foodMenu = async d => {
  const it = (S.nutri.log[nDay] || [])[+d.k] || {};
  if (+it.g > 0 && !it.sup) return jrOpen(+d.k); // v2.6 : la fiche complète, avec la quantité à changer
  const items = [];
  items.push({ label: t('fmDup'), value: 'dup' }, { label: t('delete'), value: 'del', destructive: true });
  const v = await menu(foodName(it) || '', items);
  if (v === 'del') { S.nutri.log[nDay].splice(+d.k, 1); if (!S.nutri.log[nDay].length) delete S.nutri.log[nDay]; save(); render(); }
  else if (v === 'dup') { S.nutri.log[nDay].splice(+d.k + 1, 0, JSON.parse(JSON.stringify(it))); save(); render(); haptic(); }
};
// v1.38 : reprendre tous les repas d'un autre jour (les 14 derniers jours qui ont des repas)
A.copyDay = async () => {
  const days = Object.keys(S.nutri.log).filter(k => k !== nDay && k < dayKey(Date.now() + 864e5) && (S.nutri.log[k] || []).length).sort().reverse().slice(0, 14);
  if (!days.length) { toast(t('cpdNone')); return; }
  const v = await menu(t('cpdQ'), days.map(k => ({ label: `${dStr(keyToTs(k), { weekday: 'long', day: 'numeric', month: 'long' })} · ${nf(sumLog(S.nutri.log[k]).kcal, 0)} kcal`, value: k })));
  if (!v) return;
  (S.nutri.log[nDay] ||= []).push(...JSON.parse(JSON.stringify(S.nutri.log[v])));
  save(); render(); haptic(); toast(tn('cpdDone', S.nutri.log[v].length));
};
let fs = { q: '', cat: '', sel: null, manual: false, quick: false, text: '', parsed: null, prod: null, edit: null, rec: null, jr: null, meal: '' };
// Aliment affiché : un aliment de la liste, ou un produit scanné (valeurs pour 100 g)
const prodFood = x => ({ name: { fr: x.name, en: x.name, it: x.name }, kcal: x.kcal, p: x.p, c: x.c, f: x.f, fib: x.fib || 0, u: x.serving, pack: x.pack, prod: 1 });
const curFood = () => fs.jr ? fs.jr.f : fs.rec ? recFood(REC(fs.rec)) : fs.prod ? prodFood(fs.prod) : FOODS[fs.sel];
const prodLabel = x => x.brand && !norm(x.name).includes(norm(x.brand)) ? `${x.name} (${x.brand})` : x.name;
// v1.91 : quantités en grammes ou en mesures (cuillères, pièce, verre…) ; tout reste enregistré en grammes (g), avec l'unité et le nombre en plus
// l'unité déjà enregistrée reste proposée, même si l'aliment ne l'a plus dans sa liste
const unitOpts = (f, un = 'g') => [...new Set([...E.unitsFor(f).map(u => u[0]), un])].map(k => `<option value="${k}"${k === un ? ' selected' : ''}>${t('un_' + k)}</option>`).join('');
const itemFood = it => (it.ref && FOODS.find(f => f.name.fr === it.ref)) || (it.code && S.nutri.scanned?.[it.code] && prodFood(S.nutri.scanned[it.code])) || { name: { fr: it.name || '' } };
const setUn = (it, un, q) => { if (un && un !== 'g' && q > 0) { it.un = un; it.q = q; } else { delete it.un; delete it.q; } return it; };
// au pluriel à partir de 2 (les abréviations g, ml, c. à soupe… ne changent pas)
const unName = (un, q) => q >= 2 && !['tsp', 'tbsp', 'ml', 'cl'].includes(un) ? t('uns_' + un) : t('un_' + un);
const qtyTxt = x => x.un ? `${nf(x.q)} ${unName(x.un, x.q)} · ${nf(x.g, 0)} g` : `${nf(x.g, 0)} g`;
// Champ + unité d'une ligne de liste (saisie rapide, IA, recette)
const qtyCtl = (f, x, c, k) => `<span class="qg"><input class="num mono" inputmode="decimal" value="${x.g ? (x.un ? nf(x.q) : nf(x.g, 0)) : ''}" placeholder="?" data-c="${c}" data-k="${k}" aria-label="${t('quantity')}"><select data-c="${c}Un" data-k="${k}" aria-label="${t('unit')}">${unitOpts(f, x.un)}</select></span>`;
// Nombre tapé (dans l'unité de la ligne) ou nouvelle unité (1 par défaut ; retour en grammes : même poids)
function rowQty(x, f, v, un) {
  if (un === undefined) { if (!(v > 0)) return null; return x.un ? { g: E.qtyG(f, x.un, v), un: x.un, q: v } : { g: Math.round(v), un: 'g' }; }
  return un === 'g' ? { g: Math.round(x.g) || 100, un } : { g: E.qtyG(f, un, 1), un, q: 1 };
}
// Dernière unité choisie pour chaque aliment
const unKey = () => fs.rec ? 'rec:' + fs.rec : fs.prod ? 'code:' + fs.prod.code : FOODS[fs.sel]?.name.fr;
const curUn = () => $('fUnit')?.value || 'g';
function foodCalc() {
  const f = curFood(), n = +pn($('fGrams')?.value) || 0, un = curUn(), g = un === 'g' ? n : E.qtyG(f, un, n), k = g / 100;
  const id = fs.jr ? (({ un: u, q, mi, ...x }) => x)(fs.jr.it) : fs.rec ? { name: f.name.fr, rec: fs.rec } : fs.prod ? { name: prodLabel(fs.prod), code: fs.prod.code } : { name: L(f.name), ref: f.name.fr };
  const it = { ...id, g, kcal: f.kcal * k, p: f.p * k, c: f.c * k, f: f.f * k, fib: (f.fib || 0) * k };
  if (f.mi) it.mi = f.mi.map(v => r3(v * k)); // v1.31 : recette → vitamines et minéraux gardés avec la ligne du journal
  return setUn(it, un, n);
}
A.addFood = d => {
  fs = { q: '', cat: '', sel: null, manual: false, quick: false, text: '', parsed: null, prod: null, edit: null, rec: null, jr: d?.jr || null, meal: d?.m || mealNow(), tab: 'recent' };
  openSheet(() => {
    const page = fs.sel != null || fs.prod || fs.rec || fs.jr;
    let right = fs.manual ? `<button class="txt bold" data-a="foodAdd">${t('add')}</button>` : '';
    if (fs.edit) return renderProdEdit();
    if (fs.ai) return aiFoodView(); // v1.38
    if (fs.off) return offView(); // v1.38
    if (fs.quick && fs.parsed?.some(x => !x.miss && x.g)) right = `<button class="txt bold" data-a="quickAdd">${t('addAll')}</button>`;
    if (!right && !page) right = mealSel();
    let h = sheetHead(t(page ? 'fiTitle' : fs.quick ? (fs.dict ? 'awVoice' : 'awText') : fs.manual ? 'manualEntry' : 'addFood'), fs.jr ? cancelBtn() : page || fs.quick || fs.manual ? `<button class="txt" data-a="foodBack">${ic.left}${t('goBack')}</button>` : doneBtn(), right);
    if (fs.quick) {
      const ok = (fs.parsed || []).filter(x => !x.miss);
      h += `<div class="sheet-body"><div class="group top"><textarea class="notes" id="qText" rows="3" placeholder="${t('quickPh')}">${esc(fs.text)}</textarea></div>
        ${fs.dict ? `<p class="foot dict-h">${ic.mic}<span>${t(canSpeak() ? 'dictWeb' : 'dictIos')}</span></p>${canSpeak() ? `<div class="pad"><button class="btn-tinted" id="dictB" data-a="dictGo">${ic.mic}<span>${t('dictGo')}</span></button></div>` : ''}` : ''}<div class="pad top"><button class="btn-primary" data-a="quickParse">${t('analyze')}</button></div><div class="pad"><button class="btn-tinted" data-a="quickAi">${ic.ai}<span>${t('quickAi')}</span></button></div>`;
      if (fs.parsed) h += `<div class="group top">${fs.parsed.map(x => {
        if (x.miss) return row({ title: `<span class="danger">${esc(t('notFound', x.miss))}</span>` });
        const it = setUn(foodItem(FOODS[x.i], x.g), x.un, x.q), k = fs.parsed.indexOf(x);
        return `<div class="row qrow"><div class="row-main"><div class="row-title">${esc(it.name)}</div><div class="row-sub mono">${x.g ? `${x.un ? nf(it.g, 0) + ' g · ' : ''}${nf(it.kcal, 0)} kcal · ${macroTxt(it)}` : `<span class="danger">${t('quickAsk')}</span>`}</div></div>${qtyCtl(FOODS[x.i], x, 'quickG', k)}<button class="icon-btn sm danger" data-a="quickDel" data-k="${k}" aria-label="${t('delete')}">${ic.x}</button></div>`;
      }).join('')}</div><p class="foot">${t('quickEdit')}</p>${ok.some(x => x.g) ? `<p class="foot">${t('quickTotal', nf(ok.reduce((a, x) => a + foodItem(FOODS[x.i], x.g).kcal, 0), 0))}</p>` : ''}`;
      h += `<p class="foot">${t('quickFoot')}</p></div>`;
    } else if (fs.manual) {
      h += `<div class="sheet-body"><div class="group top"><input class="cell-input" id="mName" placeholder="${t('foodName')}">
        ${[['mKcal', 'kcal', 'kcal'], ['mP', 'protein', 'g'], ['mC', 'carbs', 'g'], ['mF', 'fat', 'g'], ['mFib', 'fiber', 'g']].map(([idd, l, u]) => `<label class="frow"><span>${t(l)}</span><span><input class="num mono" id="${idd}" inputmode="decimal" placeholder="0"> ${u}</span></label>`).join('')}</div></div>`;
    } else if (page) {
      h += foodPage(); // v2.6 : fiche aliment avec jauges
    } else {
      h += `<div class="pad"><div class="search">${ic.search}<input type="search" placeholder="${t('searchFood')}" value="${esc(fs.q)}" data-in="foodSearch"></div></div>`;
      h += `<div id="fcats">${fs.cat || fs.q ? catChips() : ''}</div>`;
      h += `<div class="sheet-body" id="flist">${foodList()}</div>`;
    }
    return h;
  });
};
// v1.69 : texte de recherche de chaque aliment calculé une seule fois (3 700 aliments à chaque lettre tapée)
const HAY = new WeakMap();
const foodHay = f => { let h = HAY.get(f); if (h == null) HAY.set(f, h = norm([f.name.fr, f.name.en, f.name.it, ...(f.k || [])].join(' '))); return h; };
function foodList() {
  const words = norm(fs.q).split(/[^a-z0-9]+/).filter(Boolean);
  const hay = foodHay;
  // v1.54 : la table Ciqual (f.cq) n'apparaît qu'en cherchant ou dans une catégorie, après la liste de base, au plus FOOD_MAX lignes
  const w0 = words[0] || '', starts = f => norm(L(f.name)).startsWith(w0) ? 0 : 1;
  const all = FOODS.map((f, k) => ({ f, k })).filter(({ f }) => (!fs.cat || f.cat === fs.cat) && (words.length || fs.cat || !f.cq) && (!words.length || (h => words.every(w => h.includes(w)))(hay(f))))
    .sort((a, b) => (!!banOf(a.f) - !!banOf(b.f)) || (!!a.f.cq - !!b.f.cq) || (a.f.cq && b.f.cq ? starts(a.f) - starts(b.f) || L(a.f.name).length - L(b.f.name).length : 0) || L(a.f.name).localeCompare(L(b.f.name), loc()));
  const nb = all.filter(x => !x.f.cq).length, items = all.slice(0, nb + FOOD_MAX), more = all.length - items.length;
  const rowOf = ({ f, k }) => row({ title: esc(L(f.name)) + (banOf(f) ? ` <span class="ban-tag">${t(BAN_TAG[banOf(f)])}</span>` : ''), sub: t('per100', f.kcal, nf(f.p), nf(f.c), nf(f.f)), a: 'foodPick', data: { k } });
  // v1.92 : pendant une recherche, seulement ses résultats (les autres façons d'ajouter reviennent quand le champ est vide)
  // v2.6 : les 4 façons d'ajouter, puis récents / favoris / mes repas / recettes
  let h = words.length || fs.cat ? '' : addWays() + fqHtml() + `<div class="group top">${row({ title: `<span class="acc">${t('manualEntry')}</span>`, sub: t('manualSub'), a: 'foodManual', chev: true })}</div>`;
  // v1.31 : mes recettes (valeurs pour 100 g de la recette cuite)
  const recs = fs.cat || !words.length ? [] : (S.nutri.recipes || []).filter(r => !words.length || words.every(w => norm(r.name).includes(w))).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  if (recs.length) h += sec(t('recMine')) + `<div class="group">${recs.map(r => { const f = recFood(r); return row({ title: esc(r.name), sub: t('per100', nf(f.kcal, 0), nf(f.p), nf(f.c), nf(f.f)) + ' · ' + t('recWeightShort', nf(recWeight(r), 0)), a: 'recPick', data: { id: r.id } }); }).join('')}</div>`;
  const chains = fs.cat ? [] : CHAINS.map((c, i) => ({ c, i })).filter(({ c }) => !words.length || words.every(w => norm([c.name, ...(c.k || []), ...['main', 'side', 'dessert'].flatMap(k => c[k].map(ffName))].join(' ')).includes(w)));
  if (chains.length) h += sec(t('fastFood')) + `<div class="chips ff-chips">${chains.map(({ c, i }) => `<button class="chip ff-chip" data-a="ffOpen" data-k="${i}">${ic[c.icon]}<span>${esc(c.name)}</span></button>`).join('')}</div>`;
  // Produits déjà scannés (gardés sur le téléphone : ils marchent sans réseau)
  const prods = fs.cat ? [] : Object.values(S.nutri.scanned || {}).filter(x => !words.length || words.every(w => norm(`${x.name} ${x.brand} ${x.code}`).includes(w))).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  if (prods.length) h += sec(t('scanned')) + `<div class="group">${prods.map(x => row({ title: esc(x.name), sub: (x.brand ? esc(x.brand) + ' · ' : '') + t('per100', nf(x.kcal, 0), nf(x.p), nf(x.c), nf(x.f)), a: 'prodPick', data: { k: x.code } })).join('')}</div>`;
  if (!items.length && !chains.length && !prods.length) h += `<div class="empty center">${t('noResult')}</div>`;
  else if (words.length || fs.cat) {
    const base = items.filter(x => !x.f.cq), cq = items.filter(x => x.f.cq);
    if (base.length) h += `<div class="group top">${base.map(rowOf).join('')}</div>`;
    if (cq.length) h += sec(t('ciqualSec')) + `<div class="group">${cq.map(rowOf).join('')}</div>`;
    if (more > 0) h += `<p class="foot">${tn('foodMore', more)}</p>`;
  }
  else h += sec(t('allFoods')) + catChips(); // v2.6 : la liste complète s'ouvre par catégorie ou en cherchant
  if (!words.length && !fs.cat) h += `<p class="foot">${t('ciqualHint', FOODS.length - FOOD_BASE_N)}</p>`;
  if (words.length && navigator.onLine !== false) h += offRowHtml(fs.q); // v1.38, sous les résultats depuis la 1.92
  return h + `<p class="foot">${t('foodFoot', FOODS.length)}</p>`;
}
const catChips = () => `<div class="chips cat-chips">${[...(fs.cat || fs.q ? [['', t('allFoods')]] : []), ...Object.entries(FOOD_CATS).map(([k, v]) => [k, v[LANGS[S.settings.lang]]])].map(([k, l]) => `<button class="chip${fs.cat === k ? ' on' : ''}" data-a="foodCat" data-k="${k}">${esc(l)}</button>`).join('')}</div>`;
const FOOD_MAX = 120;
A.foodCat = d => { fs.cat = d.k; haptic(); refreshSheet(); };

// ================= Recettes (v1.31) =================
// S.nutri.recipes = [{ id, name, items: [{ name, ref?, code?, g, kcal, p, c, f, fib, mi? }], cooked (g une fois cuite, facultatif), parts, ts }]
// Une recette se mange par portion en grammes : valeurs pour 100 g = total ÷ poids cuit (l'eau qui s'évapore change le poids, pas les nutriments).
const r3 = v => { if (!v) return 0; const d = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(v)))); return Math.round(v * 10 ** d) / 10 ** d; };
const REC = id => (S.nutri.recipes || []).find(r => r.id === id);
const recRaw = r => r.items.reduce((a, x) => a + (+x.g || 0), 0);
const recWeight = r => +r.cooked > 0 ? +r.cooked : recRaw(r) || 100;
function recTotals(r) {
  const tot = sumLog(r.items);
  // Vitamines et minéraux : seulement si au moins 80 % des kcal de la recette ont le détail
  const known = r.items.filter(x => MC.itemMicros(x)), kIn = known.reduce((a, x) => a + (+x.kcal || 0), 0);
  tot.mi = tot.kcal && kIn / tot.kcal >= 0.8 ? MC.sumMicros(known.map(MC.itemMicros)) : !tot.kcal ? MC.MK.map(() => 0) : null;
  return tot;
}
function recFood(r) {
  const tot = recTotals(r), k = 100 / recWeight(r);
  return { name: { fr: r.name, en: r.name, it: r.name }, kcal: tot.kcal * k, p: tot.p * k, c: tot.c * k, f: tot.f * k, fib: tot.fib * k, mi: tot.mi && tot.mi.map(v => v * k) };
}
A.recPick = d => { if (!REC(d.id)) return; fs.rec = d.id; fs.sel = null; fs.prod = null; haptic(); refreshSheet(); };
let rc = null; // recette en cours de création / modification
const recKey = () => JSON.stringify([rc.name, rc.items, +rc.cooked || 0, +rc.parts || 0]);
const recDirty = () => { const was = recKey(); return () => !!rc && recKey() !== was; };
A.recNew = () => { rc = { id: null, name: '', items: [], cooked: '', parts: '', q: '', text: '' }; openSheet(recView, { cls: 'rec-sheet', dirty: recDirty() }); };
A.recEdit = d => { const r = REC(d.id); if (!r) return; rc = { ...JSON.parse(JSON.stringify(r)), cooked: r.cooked || '', parts: r.parts || '', q: '', text: '' }; openSheet(recView, { cls: 'rec-sheet', dirty: recDirty() }); };
function recView() {
  const tot = recTotals(rc), raw = recRaw(rc), W = +rc.cooked > 0 ? +rc.cooked : raw;
  let h = sheetHead(t(rc.id ? 'recEdit' : 'recNew'), cancelBtn(), `<button class="txt bold" data-a="recSave">${t('save')}</button>`) + '<div class="sheet-body">';
  h += `<div class="group top"><input class="cell-input" value="${esc(rc.name)}" data-in="recName" placeholder="${t('recNamePh')}" enterkeyhint="done"></div>`;
  h += sec(tn('recIngr', rc.items.length)) + `<div class="group">${rc.items.map((x, k) => `<div class="row qrow"><div class="row-main"><div class="row-title">${esc(foodName(x))}</div><div class="row-sub mono">${nf(x.kcal, 0)} kcal · ${macroTxt(x)}</div></div>${qtyCtl(itemFood(x), x, 'recG', k)}<button class="icon-btn sm danger" data-a="recDel" data-k="${k}" aria-label="${t('delete')}">${ic.x}</button></div>`).join('') || `<div class="row"><div class="row-main"><div class="row-sub">${t('recEmpty')}</div></div></div>`}</div>`;
  // Ajout : texte (« 200 g riz, 150 g poulet ») ou recherche dans la liste et les produits scannés
  h += sec(t('recAdd')) + `<div class="group"><textarea class="notes" id="rcText" rows="2" placeholder="${t('recTextPh')}">${esc(rc.text)}</textarea></div><div class="pad top"><button class="btn-tinted" data-a="recParse">${t('recAddText')}</button></div>`;
  h += `<div class="pad"><div class="search">${ic.search}<input type="search" placeholder="${t('searchFood')}" value="${esc(rc.q)}" data-in="recSearch"></div></div><div id="rclist">${recSearchList()}</div>`;
  h += sec(t('recCooked')) + `<div class="group"><label class="frow"><span>${t('recCookedW')}</span><span><input class="num mono" inputmode="decimal" value="${rc.cooked ? nf(rc.cooked, 0) : ''}" placeholder="${nf(raw, 0)}" data-c="recCooked"> g</span></label>
    <label class="frow"><span>${t('recParts')}</span><span><input class="num mono" inputmode="numeric" value="${rc.parts || ''}" placeholder="1" data-c="recParts"></span></label></div><p class="foot">${t('recCookedFoot')}</p>`;
  if (rc.items.length) {
    const k = W ? 100 / W : 0;
    h += sec(t('recTotal')) + `<div class="group"><div class="row"><div class="row-main"><div class="row-title mono bold">${nf(tot.kcal, 0)} kcal · ${nf(W, 0)} g</div><div class="row-sub mono">${macroTxt(tot, ' g')} · ${t('fibShort', nf(tot.fib))} g</div><div class="row-sub mono">${t('per100', nf(tot.kcal * k, 0), nf(tot.p * k), nf(tot.c * k), nf(tot.f * k))}</div></div></div></div>`;
    if (!tot.mi) h += `<p class="foot">${t('recNoMicros')}</p>`;
  }
  if (rc.id) h += `<div class="pad top"><button class="btn-tinted danger-t" data-a="recRemove">${ic.trash}<span>${t('recRemove')}</span></button></div>`;
  return h + '</div>';
}
function recSearchList() {
  const words = norm(rc.q).split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return '';
  const hay = foodHay;
  const foods = FOODS.map((f, k) => ({ f, k })).filter(({ f }) => words.every(w => hay(f).includes(w))).slice(0, 25);
  const prods = Object.values(S.nutri.scanned || {}).filter(x => words.every(w => norm(`${x.name} ${x.brand} ${x.code}`).includes(w))).slice(0, 10);
  if (!foods.length && !prods.length) return `<div class="empty center">${t('noResult')}</div>`;
  return `<div class="group">${prods.map(x => row({ title: `<span class="row-ic">${ic.plus}</span>${esc(prodLabel(x))}`, sub: t('per100', nf(x.kcal, 0), nf(x.p), nf(x.c), nf(x.f)), a: 'recAddProd', data: { k: x.code } })).join('')}${foods.map(({ f, k }) => row({ title: `<span class="row-ic">${ic.plus}</span>${esc(L(f.name))}`, sub: t('per100', f.kcal, nf(f.p), nf(f.c), nf(f.f)), a: 'recAddFood', data: { k } })).join('')}</div>`;
}
const recRound = it => { ['kcal', 'p', 'c', 'f', 'fib'].forEach(k => { it[k] = Math.round(it[k] * 10) / 10; }); return it; };
const recRefresh = () => { const l = $('rclist'); if (l) l.innerHTML = recSearchList(); };
I.recName = (d, el) => { rc.name = el.value; };
I.recSearch = (d, el) => { rc.q = el.value; recRefresh(); };
A.recAddFood = d => { const f = FOODS[+d.k]; rc.items.push(recRound(foodItem(f, f.u || 100))); rc.q = ''; haptic(); refreshSheet(); toast(t('recAdded', L(f.name))); };
A.recAddProd = d => { const x = S.nutri.scanned?.[d.k]; if (!x) return; const g = x.serving || 100, k = g / 100; rc.items.push(recRound({ name: prodLabel(x), code: x.code, g, kcal: x.kcal * k, p: x.p * k, c: x.c * k, f: x.f * k, fib: (x.fib || 0) * k })); rc.q = ''; haptic(); refreshSheet(); toast(t('recAdded', x.name)); };
A.recParse = () => {
  rc.text = $('rcText').value;
  const p = E.parseMeal(rc.text, FOODS, S.settings.lang), ok = p.filter(x => !x.miss);
  ok.filter(x => x.g).forEach(x => rc.items.push(recRound(setUn(foodItem(FOODS[x.i], x.g), x.un, x.q))));
  const miss = p.filter(x => x.miss).map(x => x.miss);
  const ask = ok.filter(x => !x.g).map(x => L(FOODS[x.i].name));
  rc.text = [...miss, ...ask].join(', ');
  if (ask.length) toast(`${ask.join(', ')} : ${t('quickAsk')}`); else if (miss.length) toast(t('notFound', miss.join(', '))); else if (!ok.length) toast(t('quickNone'));
  haptic(); refreshSheet();
};
function recQty(x, r) {
  if (!x || !r) return;
  const v = r.g, k = v / (x.g || 100); ['kcal', 'p', 'c', 'f', 'fib'].forEach(f => { x[f] = Math.round(x[f] * k * 10) / 10; }); if (x.mi) x.mi = x.mi.map(m => m * k); x.g = v; setUn(x, r.un, r.q);
  refreshSheet();
}
C.recG = (d, el) => { const x = rc.items[+d.k]; if (x) recQty(x, rowQty(x, itemFood(x), +pn(el.value))); };
C.recGUn = (d, el) => { const x = rc.items[+d.k]; if (x) recQty(x, rowQty(x, itemFood(x), 0, el.value)); };
A.recDel = d => { rc.items.splice(+d.k, 1); haptic(); refreshSheet(); };
C.recCooked = (d, el) => { const v = +pn(el.value); rc.cooked = v > 0 ? Math.round(v) : ''; refreshSheet(); };
C.recParts = (d, el) => { const v = Math.round(+pn(el.value)); rc.parts = v > 1 ? Math.min(50, v) : ''; refreshSheet(); };
A.recSave = () => {
  const name = (document.querySelector('[data-in="recName"]')?.value ?? rc.name).trim();
  if (!name) { toast(t('nameRequired')); return; }
  if (!rc.items.length) { toast(t('recNeedItem')); return; }
  const r = { id: rc.id || uid(), name, items: rc.items, cooked: +rc.cooked || null, parts: +rc.parts || null, ts: Date.now() };
  const l = (S.nutri.recipes ||= []), i = l.findIndex(x => x.id === r.id);
  if (i >= 0) l[i] = r; else l.push(r);
  save(); closeSheet(); haptic(); toast(t('recSaved'));
  if (sheets.length) { fs.rec = r.id; fs.sel = null; fs.prod = null; refreshSheet(); }
};
A.recRemove = async () => {
  const v = await ask(t('recRemoveQ'), t('recRemoveMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (!v) return;
  S.nutri.recipes = (S.nutri.recipes || []).filter(r => r.id !== rc.id); save(); closeSheet(); haptic();
  if (sheets.length) { fs.rec = null; refreshSheet(); }
};

// ================= Vitamines et minéraux (v1.32) =================
// Sous les macros de Nutrition : jauges du jour ou moyenne des 7 derniers jours remplis ; fiche par nutriment
const microNeed = () => MC.needs(S.nutri.profile, currentTargets()?.kcal, E.ageFromBirth, S.game?.sex || S.settings.sex);
const MG = [['min', 'microMin'], ['vit', 'microVit'], ['other', 'microOther']];
// v1.63 : quantité apportée par les compléments cochés ce jour-là (seulement si la quantité par unité est renseignée)
function suppMicros(k) {
  const out = {};
  for (const id of S.nutri.suppTaken?.[k] || []) {
    const nk = SUPP_NUT[id]; if (!nk || SUP_FOOD[id]) continue;
    const x = supU(id); if (x.a > 0 && x.u === MC.NUT[nk].u) out[nk] = (out[nk] || 0) + x.n * x.a;
  }
  return out;
}
const withSupps = (d, k) => { const s = suppMicros(k); d.supp = s; for (const n in s) d.v[n] = (d.v[n] || 0) + s[n]; return d; };
function microSpanDays() {
  const sp = S.settings.microSpan, nd = sp === 'm' ? 30 : sp === 'w' ? 7 : 0; // v1.34 : moyenne sur 30 jours
  if (!nd) return [nDay];
  const out = [], t0 = keyToTs(nDay) + 3600e3;
  for (let i = 0; i < nd; i++) { const k = dayKey(t0 - i * 864e5); if (S.nutri.log[k]?.length) out.push(k); }
  return out;
}
function microSummary() {
  const days = microSpanDays().map(k => withSupps(MC.dayMicros(S.nutri.log[k] || []), k)), n = days.length || 1, v = {};
  for (const x of MC.NUTR) v[x.k] = days.reduce((a, d) => a + d.v[x.k], 0) / n;
  const supp = {}; for (const d of days) for (const k in d.supp) supp[k] = (supp[k] || 0) + d.supp[k] / n;
  return { v, supp, n: days.length, kcalOut: days.reduce((a, d) => a + d.kcalOut, 0) / n };
}
const microCol = (n, r) => n.max ? (r > 1 ? 'var(--m-p)' : 'var(--m-fib)') : r >= 0.9 ? 'var(--m-fib)' : r >= 0.7 ? 'var(--m-f)' : 'var(--m-kcal)';
const microFmt = (v, u) => nf(v, u === 'g' ? 1 : v < 10 ? 1 : 0);
function microRow(n, v, need) {
  const r = need ? v / need : 0, pct = Math.round(100 * r);
  return `<button class="mbar micro" data-a="microInfo" data-k="${n.k}"><div class="mbar-top"><span class="mlab">${esc(L(n.name))}</span><span class="mono muted">${microFmt(v, n.u)}${n.max ? ' / max ' : ' / '}${microFmt(need, n.u)} ${n.u} · ${pct} %</span></div><div class="mbar-track"><div class="mbar-fill" style="width:${Math.min(100, pct)}%;background:${microCol(n, r)}"></div></div></button>`;
}
// v1.34 : pour qui sont calculés les besoins (sexe + tranche d'âge de l'utilisateur)
const microWho = nd => t('microWhoX', t(`microWho_${nd.band}_${nd.sex}`) + (nd.age != null ? t('microAge', nd.age) : '') + (nd.sexKnown && nd.age != null ? '' : t('microByDef')));
function microBlock() {
  const open = !!S.settings.microOpen;
  let h = `<button class="row micro-tog" data-a="microToggle" aria-expanded="${open}"><div class="row-main"><div class="row-title acc">${t('microTitle')}</div>${open ? '' : `<div class="row-sub">${t('microSub')}</div>`}</div><span class="chev${open ? ' up' : ' down'}">${ic.chev}</span></button>`;
  if (!open) return h;
  const nd = microNeed(), sm = microSummary(), sp = ['w', 'm'].includes(S.settings.microSpan) ? S.settings.microSpan : 'd', w = sp !== 'd', N = sp === 'm' ? 30 : 7;
  h += `<div class="pad micro-seg"><div class="seg">${[['d', t('microDay')], ['w', t('microWeek')], ['m', t('microMonth')]].map(([k, l]) => `<button class="${k === sp ? 'on' : ''}" data-a="microSpan" data-k="${k}">${l}</button>`).join('')}</div></div>`;
  for (const [g, l] of MG) h += `<div class="micro-sec">${t(l)}</div>` + MC.NUTR.filter(n => n.g === g).map(n => microRow(n, sm.v[n.k], nd.v[n.k])).join('');
  const notes = [];
  if (w) notes.push(sm.n ? (sm.n === 1 ? t('microSpanN1', N) : t('microSpanN', sm.n, N)) : t('microSpanNone', N));
  if (sm.kcalOut > 0) notes.push(t('microUnknown', nf(sm.kcalOut, 0)));
  notes.push(microWho(nd) + (nd.known ? '' : ' ' + t('microAdapt')));
  notes.push(t('microFoot'));
  return h + `<div class="micro-notes">${notes.map(x => `<p>${esc(x)}</p>`).join('')}</div>`;
}
A.microToggle = () => { S.settings.microOpen = !S.settings.microOpen; save(); haptic(); render(); };
A.microSpan = d => { S.settings.microSpan = d.k; save(); haptic(); render(); };
A.microInfo = d => openSheet(() => {
  const n = MC.NUT[d.k]; if (!n) return '';
  const nd = microNeed(), sm = microSummary(), v = sm.v[n.k], need = nd.v[n.k];
  let h = sheetHead(L(n.name), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="group top">${microRow(n, v, need)}</div><p class="foot">${['w', 'm'].includes(S.settings.microSpan) ? t('microInfoSpan', S.settings.microSpan === 'm' ? 30 : 7) : t('microInfoDay')}</p>`;
  if (sm.supp[n.k]) h += `<p class="foot">${esc(t('microFromSupp', microFmt(sm.supp[n.k], n.u) + ' ' + n.u))}</p>`;
  const blk = (k, txt) => sec(t(k)) + `<div class="group"><div class="row"><div class="row-main"><div class="row-sub wrap supp-txt">${esc(txt)}</div></div></div></div>`;
  h += blk('microRole', L(n.role)) + blk('microSrc', L(n.src));
  const who = microWho(nd) + (nd.known ? '' : ' ' + t('microAdapt'));
  h += sec(t('microNeedT')) + `<div class="group">${row({ title: n.max ? t('microMaxDay') : t('microNeedDay'), right: `<b class="mono">${microFmt(need, n.u)} ${n.u}</b>` })}${n.max ? '' : row({ title: t('microNeedWeek'), right: `<span class="mono">${microFmt(need * 7, n.u)} ${n.u}</span>` })}</div><p class="foot">${esc(n.max ? t('microMaxSrc') : who)}</p>`;
  // D'où vient ce nutriment dans le journal du jour
  const top = (S.nutri.log[nDay] || []).map(x => ({ x, m: MC.itemMicros(x) })).filter(o => o.m).map(o => ({ name: foodName(o.x), v: n.k === 'na' ? o.m[MC.MK.indexOf('na')] * 2.5 / 1000 : o.m[MC.MK.indexOf(n.k)] })).filter(o => o.v > 0).sort((a, b) => b.v - a.v).slice(0, 5);
  if (top.length) h += sec(t('microTop')) + `<div class="group">${top.map(o => row({ title: esc(o.name), right: `<span class="mono">${microFmt(o.v, n.u)} ${n.u}</span>` })).join('')}</div>`;
  if (n.note) h += `<div class="qz-notes"><p>${ic.info}<span>${esc(L(n.note))}</span></p></div>`;
  if (n.supp && SUPP[n.supp]) h += `<div class="group top">${suppRow(SUPP[n.supp])}</div>`;
  return h + `<p class="foot">${t('microSrcFoot')}</p></div>`;
});

// ================= Bilan des manques (v1.33) =================
// 30 derniers jours, jours « complets » seulement ; une carte en Accueil et en Nutrition quand il y a assez de jours et un vrai manque
function bilanData() {
  const tg = currentTargets()?.kcal, days = [], t0 = Date.now();
  for (let i = 0; i < MC.BILAN_DAYS; i++) { const l = S.nutri.log[dayKey(t0 - i * 864e5)]; if (l && l.length) { const d = MC.dayMicros(l); if (MC.completeDay(d, tg)) days.push(withSupps(d, dayKey(t0 - i * 864e5))); } }
  const nd = microNeed(), res = MC.bilan(days, nd.v);
  const low = res.filter(x => x.n.alert && x.lvl === 'low'), tight = res.filter(x => x.n.alert && x.lvl === 'tight');
  return { n: days.length, ready: days.length >= MC.BILAN_MIN, res, low, tight, nd };
}
const bilanNames = l => l.map(x => L(x.n.name).replace(/ \(.*\)/, '')).join(', ');
function bilanCard() {
  const b = bilanData();
  if (!b.ready || !b.low.length || (S.nutri.bilanSnooze || 0) > Date.now()) return '';
  return homeCard(ic.drop, tn('bilanCardT', b.low.length), t('bilanCardS', bilanNames(b.low.slice(0, 3)) + (b.low.length > 3 ? '…' : ''), b.n), t('see'), 'bilanOpen', 'bilanSnooze');
}
A.bilanSnooze = () => { S.nutri.bilanSnooze = Date.now() + 30 * 864e5; save(); render(); };
// Aliments de la liste les plus riches (compromis par 100 g et par calorie), hors sucreries, boissons, matières grasses et plats
const richCache = {};
const lowFirst = x => /^.[a-zà-ÿ]/.test(x) ? x[0].toLocaleLowerCase() + x.slice(1) : x;
function richFoods(k) {
  if (richCache[k]) return richCache[k];
  const i = MC.MK.indexOf(k);
  return (richCache[k] = FOODS.filter(f => !f.cq && !banOf(f) && MC.MI[f.name.fr] && !['sweet', 'drink', 'fat', 'sup', 'dish'].includes(f.cat) && f.kcal > 0)
    .map(f => ({ f, s: MC.MI[f.name.fr][i] / Math.sqrt(f.kcal) })).sort((a, b) => b.s - a.s).slice(0, 6).map(o => lowFirst(L(o.f.name))));
}
const VERDICT = { fe: 'vdFe', mg: 'vdMg', zn: 'vdZn', b12: 'vdB12', o3: 'vdO3', d: 'vdD', ca: 'vdCa', k: 'vdK' };
function bilanItem(x, open) {
  const n = x.n, pct = Math.round(100 * x.r);
  let h = `<div class="bl-item"><button class="row" data-a="microInfo" data-k="${n.k}"><div class="row-main"><div class="row-title">${esc(L(n.name))}</div><div class="row-sub mono">${t('bilanAvg', microFmt(x.avg, n.u), microFmt(x.avg / (x.r || 1) || 0, n.u), n.u, pct)}</div></div><span class="chev">${ic.chev}</span></button>`;
  if (!open) return h + '</div>';
  h += `<div class="bl-body"><p><b>${t('bilanEat')}</b> ${esc(richFoods(n.k).join(', '))}</p>`;
  const s = n.supp && SUPP[n.supp];
  h += `<p><b>${t('bilanSupp')}</b> ${esc(t(VERDICT[n.k] || 'vdNone'))}${s ? ` <span class="lv lv-p">${perMonth(s.price)}</span>` : ''}</p>`;
  if (s) h += `<button class="txt acc bl-link" data-a="suppOpen" data-id="${s.id}">${t('bilanSeeSupp', L(s.name))}</button>`;
  return h + '</div></div>';
}
A.bilanOpen = () => openSheet(() => {
  const b = bilanData();
  let h = sheetHead(t('bilanTitle'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="qz-head"><span class="qz-emoji">${ic.drop}</span><h2 class="qz-q">${b.ready ? (b.low.length ? tn('bilanCardT', b.low.length) : t('bilanAllOk')) : t('bilanWait')}</h2><p class="qz-sub">${b.ready ? tn('bilanOn', b.n) : t('bilanWaitSub', b.n, MC.BILAN_MIN)}</p></div>`;
  if (!b.ready) h += `<div class="pad"><div class="mbar-track bl-prog"><div class="mbar-fill" style="width:${Math.round(100 * b.n / MC.BILAN_MIN)}%;background:var(--accent)"></div></div></div>`;
  // Avertissements, montrés à chaque fois (demande de Valentin)
  h += `<div class="bl-warn">${['bilanW1', 'bilanW2', 'bilanW3', 'bilanW4'].map(k => `<p>${ic.info}<span>${esc(t(k))}</span></p>`).join('')}</div>`;
  if (b.ready) {
    if (b.low.length) h += sec(t('bilanLow')) + `<div class="group">${b.low.map(x => bilanItem(x, true)).join('')}</div>`;
    if (b.tight.length) h += sec(t('bilanTight')) + `<div class="group">${b.tight.map(x => bilanItem(x, true)).join('')}</div>`;
    const salt = b.res.find(x => x.n.k === 'na'), vd = b.res.find(x => x.n.k === 'd');
    if (salt && salt.r > 1) h += sec(t('bilanSalt')) + `<div class="group">${bilanItem(salt, false)}</div><p class="foot">${t('bilanSaltFoot')}</p>`;
    if (vd && vd.r < 0.9) h += sec(t('bilanD')) + `<div class="group">${bilanItem(vd, true)}</div>`;
    const ok = b.res.filter(x => x.n.alert && x.lvl === 'ok');
    if (ok.length) h += sec(t('bilanOk')) + `<p class="foot top">${esc(bilanNames(ok))}</p>`;
  }
  return h + `<p class="foot">${t('microSrcFoot')}</p></div>`;
});

// ================= v1.35 : compléments du jour + aliments évités =================
// Compléments pris (liste perso, cases à cocher remises à zéro chaque jour) ; si l'alimentation du jour couvre déjà le besoin du nutriment lié, on le dit
const SUPP_NUT = Object.fromEntries(MC.NUTR.filter(n => n.supp).map(n => [n.supp, n.k]));
// v1.36 : compléments-aliments (whey…) : cocher = une dose ajoutée au journal (comptée dans les macros), dose réglable
const SUP_FOOD = { whey: ['Whey (moyenne)', 30], casein: ['Caséine (moyenne)', 30], veg_protein: ['Protéine végétale (moyenne)', 30], gainer: ['Gainer (moyenne)', 100] };
const supG = id => S.nutri.supG?.[id] || SUP_FOOD[id][1];
const supLine = id => (S.nutri.log[nDay] || []).findIndex(x => x.sup === id);
function supSet(id, on) {
  const log = (S.nutri.log[nDay] ||= []), i = supLine(id);
  if (i >= 0) log.splice(i, 1);
  if (on) { const f = FOODS.find(x => x.name.fr === SUP_FOOD[id][0]); if (f) log.push({ ...foodItem(f, supG(id)), sup: id }); }
  if (!log.length) delete S.nutri.log[nDay];
}
// v1.42 : fréquence de prise (rien d'enregistré = chaque jour). w = fois par semaine (lundi → dimanche), m = fois par mois
const SF = { w1: [1, 'w'], w2: [2, 'w'], w3: [3, 'w'], m1: [1, 'm'] };
const supFreq = id => SF[S.nutri.supF?.[id]] ? S.nutri.supF[id] : '';
const supTook = (id, day) => SUP_FOOD[id] ? (S.nutri.log[day] || []).some(x => x.sup === id) : !!S.nutri.suppTaken?.[day]?.includes(id);
// Autres jours de la même semaine (ou du même mois) que le jour affiché où le complément a été coché
function supOthers(id, per) {
  let days;
  if (per === 'w') { const d = new Date(E.weekStart(new Date(nDay + 'T12:00').getTime())); days = [0, 1, 2, 3, 4, 5, 6].map(i => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, 12).getTime())); }
  else { const [y, mo] = nDay.split('-').map(Number); days = Array.from({ length: new Date(y, mo, 0).getDate() }, (_, i) => nDay.slice(0, 8) + String(i + 1).padStart(2, '0')); }
  return days.filter(k => k !== nDay && supTook(id, k));
}
function suppDayBlock() {
  const mine = (S.nutri.mySupps || []).filter(id => SUPP[id]), taken = (S.nutri.suppTaken?.[nDay] || []).filter(id => !SUP_FOOD[id]).concat(mine.filter(id => SUP_FOOD[id] && supLine(id) >= 0));
  const log = S.nutri.log[nDay] || [], dm = log.length ? MC.dayMicros(log).v : null, nd = dm && microNeed();
  let h = sec(t('sdTitle')) + '<div class="group">', any = false;
  for (const id of mine) {
    const s = SUPP[id], on = taken.includes(id), fq = supFreq(id), k = fq ? null : SUPP_NUT[id]; // pas quotidien : la comparaison avec le besoin du jour n'a pas de sens
    let sub = '', done = false;
    if (k && dm && nd.v[k]) {
      const r = dm[k] / nd.v[k], nm = lowFirst(L(MC.NUT[k].name).replace(/ \(.*\)/, ''));
      if (r >= 1) { sub = `<span class="sd-ok">${esc(t('sdEnough', Math.round(100 * r), nm))}</span>`; any = true; }
      else sub = esc(t('sdPart', nm, Math.round(100 * r)));
    }
    if (SUP_FOOD[id]) { const g = supG(id), f = FOODS.find(x => x.name.fr === SUP_FOOD[id][0]), it = f && foodItem(f, g); sub = esc(t('sdDose', nf(g), it ? nf(it.kcal, 0) : '–', it ? nf(it.p) : '–')); }
    if (!SUP_FOOD[id]) {
      const line = supLineTxt(id), o = supOver(id);
      if (line) sub = esc(line) + (sub ? '<br>' + sub : '');
      if (o) sub += `<br><span class="su-warn">${esc(o)}</span>`;
    }
    if (fq) {
      const [n, per] = SF[fq], others = supOthers(id, per), c = others.length + (on ? 1 : 0);
      done = !on && c >= n;
      const days = others.sort().map(x => dStr(new Date(x + 'T12:00').getTime(), per === 'w' ? { weekday: 'long' } : { day: 'numeric', month: 'long' })).join(', ');
      const line = done ? t(per === 'w' ? 'sfDoneW' : 'sfDoneM', days) : t(per === 'w' ? 'sfCountW' : 'sfCountM', Math.min(c, n), n);
      sub = (sub ? sub + '<br>' : '') + esc(line);
    }
    h += `<div class="row sd-row sd-wrap${done ? ' sd-done' : ''}"><button class="sd-hit" data-a="sdTick" data-id="${id}" aria-pressed="${on}"><span class="sd-chk${on ? ' on' : ''}">${ic.check}</span><div class="row-main"><div class="row-title">${esc(L(s.name))}</div>${sub ? `<div class="row-sub wrap">${sub}</div>` : ''}</div></button>${SUP_FOOD[id] ? `<button class="cap sd-dose" data-a="sdDoseSet" data-id="${id}">${t('sdDoseBtn')}</button>` : `<button class="cap sd-dose" data-a="suOpen" data-id="${id}">${t('sdDoseBtn')}</button>`}</div>`;
  }
  h += `<button class="row add" data-a="sdEdit">${mine.length ? ic.edit : ic.plus}<span>${t(mine.length ? 'sdEditList' : 'sdAdd')}</span></button></div>`;
  if (any) h += `<p class="foot">${t('sdFoot')}</p>`;
  return h;
}
A.sdTick = d => {
  if (SUP_FOOD[d.id]) { supSet(d.id, supLine(d.id) < 0); save(); haptic(); render(); return; }
  const all = (S.nutri.suppTaken ||= {}), l = (all[nDay] ||= []), i = l.indexOf(d.id);
  if (i < 0) l.push(d.id); else l.splice(i, 1);
  if (!l.length) delete all[nDay];
  const lim = dayKey(Date.now() - 60 * 864e5); for (const k of Object.keys(all)) if (k < lim) delete all[k]; // on garde 60 jours
  save(); haptic(); render();
};
A.sdEdit = () => openSheet(() => {
  const mine = S.nutri.mySupps || [], adv = S.suppA ? suppAdvice(S.suppA).yes.map(x => x.id) : [];
  const rowOf = id => { const on = mine.includes(id); return `<div class="row sd-row sd-wrap"><button class="sd-hit" data-a="sdToggle" data-id="${id}" aria-pressed="${on}"><span class="sd-chk${on ? ' on' : ''}">${ic.check}</span><div class="row-main"><div class="row-title">${esc(L(SUPP[id].name))}</div></div></button>${on ? `<button class="cap sd-dose" data-a="sdFreq" data-id="${id}">${t('sf_' + (supFreq(id) || 'd'))}</button>` : ''}</div>`; };
  let h = sheetHead(t('sdEditTitle'), '', doneBtn()) + `<div class="sheet-body"><p class="foot top">${t('sdEditFoot')}</p>`;
  if (adv.length) h += sec(t('sdAdvised')) + `<div class="group">${adv.map(rowOf).join('')}</div>`;
  h += sec(t(adv.length ? 'sdOthers' : 'sdAll')) + `<div class="group">${SUPPS.map(s => s.id).filter(id => !adv.includes(id)).map(rowOf).join('')}</div>`;
  return h + '</div>';
}, { onClose: render });
A.sdFreq = async d => {
  const cur = supFreq(d.id) || 'd';
  const v = await menu(L(SUPP[d.id].name), ['d', 'w1', 'w2', 'w3', 'm1'].map(k => ({ label: (k === cur ? '✓ ' : '') + t('sf_' + k), value: k })));
  if (!v) return;
  if (v === 'd') delete S.nutri.supF?.[d.id]; else (S.nutri.supF ||= {})[d.id] = v;
  save(); haptic(); refreshSheet();
};
A.sdDoseSet = async d => {
  const v = await askText(t('sdDoseQ', L(SUPP[d.id].name)), { value: String(supG(d.id)), numeric: true, msg: t('sdDoseMsg') });
  const g = parseFloat(String(v ?? '').replace(',', '.'));
  if (!(g > 0 && g <= 500)) return;
  (S.nutri.supG ||= {})[d.id] = Math.round(g * 10) / 10;
  if (supLine(d.id) >= 0) supSet(d.id, true); // la dose du jour suit
  save(); haptic(); render();
};
// v1.44 : prise des compléments : nombre de comprimés (ou gélules, doses) et quantité dans chacun. S.nutri.supU[id] = { n, a, f, u }
// u = unité de la quantité (null : mélange, on ne compte que les prises) ; max = seuil par jour venant des compléments (EFSA ; mélatonine : limite française)
const SUP_U = { omega3: ['cap', 'mg', 5000], magnesium: ['tab', 'mg', 250], vitd: ['cap', 'µg', 100], b12: ['tab', 'µg'], iron: ['tab', 'mg', 40], zinc: ['tab', 'mg', 25],
  caffeine: ['tab', 'mg', 400], melatonin: ['tab', 'mg', 1.9], creatine: ['dose', 'g'], collagen: ['dose', 'g'], beta_alanine: ['dose', 'g'], citrulline: ['dose', 'g'],
  glutamine: ['dose', 'g'], bcaa: ['dose', 'g'], eaa: ['dose', 'g'], hmb: ['cap', 'g'], carnitine: ['cap', 'mg'], electrolytes: ['dose', null], preworkout: ['dose', null],
  multivit: ['tab', null], fatburner: ['cap', null], testobooster: ['cap', null] };
const SUP_FORMS = ['tab', 'cap', 'dose'];
const supU = id => { const d = SUP_U[id] || ['tab', 'mg'], v = S.nutri.supU?.[id] || {}; return { n: v.n || 1, a: v.a || 0, f: v.f || d[0], u: d[1], iu: id === 'vitd' && !!v.iu, max: d[2], set: !!S.nutri.supU?.[id] }; };
const supKey = x => 'suf_' + x.f + (x.n === 1 ? '1' : '');
const supCount = x => t(supKey(x), nf(x.n));
const supAmt = (x, v) => x.iu ? `${nf(v * 40, 0)} ${t('suIU')}` : `${nf(v, 2)} ${x.u}`;
// Seuil à ne pas dépasser, adapté aux moins de 18 ans pour le fer et la caféine (3 mg/kg)
function supMax(id, x) {
  const p = S.nutri.profile || {}, age = E.ageFromBirth(p.birth);
  if (age != null && age < 18) { if (id === 'iron') return 35; if (id === 'caffeine') return p.weight ? Math.round(3 * p.weight) : 200; }
  return x.max;
}
function supLineTxt(id) {
  const x = supU(id); if (!x.set) return '';
  return x.a && x.u ? `${supCount(x)} × ${supAmt(x, x.a)}${x.n > 1 ? ' = ' + supAmt(x, x.n * x.a) : ''}` : supCount(x);
}
const supOver = id => { const x = supU(id), m = supMax(id, x); return m && x.a && x.n * x.a > m ? t('suOver', supAmt(x, m)) : ''; };
function supTotHtml(id) {
  const x = supU(id), k = SUPP_NUT[id], tot = x.n * x.a;
  let h = `<b>${esc(x.u && x.a ? supAmt(x, tot) : supCount(x))}</b><span>${t('suPerTake')}</span>`;
  const need = k && x.a && !supFreq(id) ? microNeed().v[k] : 0;
  if (need) {
    // Besoin atteint : on le dit sans pourcentage (« 280 % » faisait croire à un excès) et on rappelle le maximum
    const pct = Math.round(100 * tot / need), m = supMax(id, x);
    h += `<span>${esc(pct < 100 ? t('suNeed', pct) : m && tot <= m ? t('suCoveredMax', supAmt(x, m)) : t('suCovered'))}</span>`;
  }
  const o = supOver(id); if (o) h += `<span class="su-warn">${esc(o)}</span>`;
  return h;
}
const supSave = (id, patch) => { const x = supU(id); (S.nutri.supU ||= {})[id] = { n: x.n, a: x.a, f: x.f, ...(x.iu ? { iu: true } : {}), ...patch }; save(); };
let suId = null;
A.suOpen = d => {
  suId = d.id;
  openSheet(() => {
    const id = suId, x = supU(id), seg = (act, list) => `<div class="pad"><div class="seg">${list.map(([k, l, on]) => `<button class="${on ? 'on' : ''}" data-a="${act}" data-k="${k}">${esc(l)}</button>`).join('')}</div></div>`;
    let h = sheetHead(L(SUPP[id].name), '', doneBtn()) + '<div class="sheet-body">';
    h += seg('suForm', SUP_FORMS.map(f => [f, t('suF_' + f), x.f === f]));
    h += sec(t('suCount')) + `<div class="stepper"><button class="step-b" data-a="suN" data-k="-1" aria-label="−">−</button><div class="step-v"><b class="mono">${nf(x.n)}</b><span>${esc(t(supKey(x), '').trim())}</span></div><button class="step-b" data-a="suN" data-k="1" aria-label="+">+</button></div>`;
    if (x.u) {
      h += sec(t('suAmt_' + x.f));
      if (id === 'vitd') h += seg('suIu', [['0', 'µg', !x.iu], ['1', t('suIU'), x.iu]]);
      h += `<div class="group top"><label class="frow"><span>${t('suAmt')}</span><span><input class="num mono" inputmode="decimal" value="${x.a ? nf(x.iu ? x.a * 40 : x.a, 2).replace(/\s/g, '') : ''}" placeholder="–" data-in="suAmt"> ${x.iu ? t('suIU') : x.u}</span></label></div>`;
      h += `<p class="foot">${t(id === 'omega3' ? 'suHintO3' : id === 'magnesium' ? 'suHintMg' : 'suHint')}</p>`;
    }
    h += `<div class="su-tot" id="suTot">${supTotHtml(id)}</div>`;
    return h + '</div>';
  }, { onClose: render });
};
A.suN = d => { const x = supU(suId); supSave(suId, { n: Math.min(20, Math.max(1, x.n + +d.k)) }); haptic(); refreshSheet(); };
A.suForm = d => { supSave(suId, { f: d.k }); haptic(); refreshSheet(); };
A.suIu = d => { supSave(suId, { iu: d.k === '1' }); haptic(); refreshSheet(); };
I.suAmt = (d, el) => {
  const v = parseFloat(el.value.replace(/\s/g, '').replace(',', '.')), x = supU(suId);
  supSave(suId, { a: v > 0 && v < 1e6 ? (x.iu ? v / 40 : v) : 0 });
  document.getElementById('suTot').innerHTML = supTotHtml(suId);
};
A.sdToggle = d => { const l = (S.nutri.mySupps ||= []), i = l.indexOf(d.id); if (i < 0) l.push(d.id); else l.splice(i, 1); save(); haptic(); refreshSheet(); };

// Aliments évités (je n'aime pas / allergie) : retirés des aliments conseillés ; alerte si on évite plusieurs grandes sources d'un nutriment
const banOf = f => S.nutri.ban?.[f.name.fr];
const BAN_TAG = { no: 'banNo', allergy: 'banAllergy' };
async function banAsk(f) {
  const cur = banOf(f);
  const v = await menu(L(f.name), [{ label: t('banNo'), value: 'no' }, { label: t('banAllergy'), value: 'allergy' }, ...(cur ? [{ label: t('banRemove'), value: 'del', destructive: true }] : [])]);
  if (!v) return false;
  const b = (S.nutri.ban ||= {});
  if (v === 'del') delete b[f.name.fr]; else b[f.name.fr] = v;
  for (const k in richCache) delete richCache[k];
  save(); haptic(); return true;
}
A.banFood = async () => { const f = FOODS[fs.sel]; if (f && await banAsk(f)) refreshSheet(); };
function richAll(k) { // classement sans tenir compte des aliments évités
  const i = MC.MK.indexOf(k);
  return FOODS.filter(f => !f.cq && MC.MI[f.name.fr] && !['sweet', 'drink', 'fat', 'sup', 'dish'].includes(f.cat) && f.kcal > 0)
    .map(f => ({ f, s: MC.MI[f.name.fr][i] / Math.sqrt(f.kcal) })).sort((a, b) => b.s - a.s).slice(0, 6).map(o => o.f);
}
function banWarnings() {
  if (!S.nutri.ban || !Object.keys(S.nutri.ban).length) return [];
  return MC.NUTR.filter(n => n.alert).map(n => ({ n, out: richAll(n.k).filter(banOf) })).filter(x => x.out.length >= 2);
}
A.banOpen = () => openSheet(() => {
  const ban = S.nutri.ban || {}, list = FOODS.filter(banOf).sort((a, b) => L(a.name).localeCompare(L(b.name), loc()));
  let h = sheetHead(t('banTitle'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="pad"><div class="search">${ic.search}<input type="search" id="banQ" placeholder="${t('banSearch')}" data-in="banQ"></div></div><div id="banRes"></div>`;
  h += list.length ? sec(t('banMine')) + `<div class="group">${list.map(f => row({ title: esc(L(f.name)), sub: t(BAN_TAG[ban[f.name.fr]]), a: 'banTap', data: { n: f.name.fr }, chev: true })).join('')}</div>` : `<p class="foot top">${t('banEmpty')}</p>`;
  const w = banWarnings();
  if (w.length) h += sec(t('banWarn')) + `<div class="group">${w.map(x => `<div class="row"><div class="row-main"><div class="row-title">${esc(L(x.n.name))}</div><div class="row-sub wrap">${esc(t('banWarnT', x.out.length, x.out.map(f => lowFirst(L(f.name))).join(', '), richFoods(x.n.k).slice(0, 4).join(', ')))}</div></div></div>`).join('')}</div>`;
  return h + `<p class="foot">${t('banFoot')}</p></div>`;
}, { onClose: render });
I.banQ = (d, el) => {
  const words = norm(el.value).split(/[^a-z0-9]+/).filter(Boolean), box = $('banRes'); if (!box) return;
  if (!words.length) { box.innerHTML = ''; return; }
  const hits = FOODS.filter(f => (h => words.every(w => h.includes(w)))(norm([f.name.fr, f.name.en, f.name.it, ...(f.k || [])].join(' ')))).slice(0, 8);
  box.innerHTML = `<div class="group">${hits.length ? hits.map(f => row({ title: esc(L(f.name)), sub: banOf(f) ? t(BAN_TAG[banOf(f)]) : '', a: 'banTap', data: { n: f.name.fr } })).join('') : row({ title: `<span class="muted">${t('noResult')}</span>` })}</div>`;
};
A.banTap = async d => { const f = FOODS.find(x => x.name.fr === d.n); if (f && await banAsk(f)) refreshSheet(); };

// ================= Questionnaires de base (v1.33) : refaire ou réinitialiser =================
const QZS = [
  ['gear', 'stepGear', () => gearSet(), () => esc(gearSummary()), () => A.gearOpen()],
  ['prog', 'stepProgram', () => S.programs.length > 0, () => tn('nPrograms', S.programs.length), () => A.quizOpen()],
  ['macro', 'stepMacros', () => !!S.nutri.targets, () => t('targetsLine', nf(S.nutri.targets.kcal, 0), S.nutri.targets.p, S.nutri.targets.c, S.nutri.targets.f, S.nutri.targets.fib), () => A.macroQuiz()],
  ['supp', 'stepSupps', () => !!S.suppA, () => suppMineSub(), () => A.suppQuiz()],
];
const qzsRows = () => QZS.map(([k, l, done, sub]) => row({ title: `<span class="wl-n${done() ? ' done' : ' todo'}">${done() ? ic.check : ''}</span>${t(l)}`, sub: done() ? sub() : t('qzsNotDone'), a: 'qzsMenu', data: { k }, chev: true })).join('');
A.qzsMenu = async d => {
  const q = QZS.find(x => x[0] === d.k); if (!q) return;
  const items = [{ label: t(q[2]() ? 'qzsRedo' : 'qzsDo'), value: 'redo' }];
  if (q[2]()) items.push({ label: t('qzReset'), value: 'reset', destructive: true });
  const v = await menu(t(q[1]), items);
  if (v === 'redo') return q[4]();
  if (v !== 'reset') return;
  const msg = { gear: 'qzsGearMsg', prog: 'qzsProgMsg', macro: 'mzResetMsg', supp: 'suppResetMsg' }[d.k];
  const ok = await ask(t('qzResetTitle'), t(msg, S.programs.length), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('qzReset'), value: 1, style: 'destructive' }]);
  if (!ok) return;
  if (d.k === 'gear') { S.settings.gear = null; S.settings.gearAsked = false; }
  else if (d.k === 'prog') S.programs = [];
  else if (d.k === 'macro') { S.nutri.profile = null; S.nutri.targets = null; }
  else S.suppA = null;
  S.setupHide = false; // la carte « Termine de configurer » revient pour ce questionnaire
  save(); refreshSheet(); render(); haptic(); toast(t('qzResetDone'));
};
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
  if (ch.menus.length) h += `<div class="pad"><div class="seg">${fmts.map(([k, l]) => `<button class="${ff.m === k ? 'on' : ''}" data-a="ffFmt" data-k="${k}">${esc(l)}</button>`).join('')}</div></div>`;
  const slots = FF_SLOTS.filter(s => ffList(ch, s).length && (s !== 'sauce2' || ff.s.sauce != null));
  h += `<div class="group">${slots.map(s => {
    const x = ff.s[s] != null ? ffList(ch, s)[ff.s[s]] : null;
    return row({ title: t('ff_' + s), sub: x ? `${esc(ffName(x))} · ${nf(x[3], 0)} kcal` : ffNeeded(s) ? `<span class="acc">${t('ffChoose')}</span>` : t('ffNone'), a: 'ffPick', data: { k: s }, chev: true });
  }).join('')}</div>`;
  const tot = ffTotal();
  h += sec(t('ffTotal')) + `<div class="group"><div class="row"><div class="row-main"><div class="row-title mono bold">${nf(tot.kcal, 0)} kcal</div><div class="row-sub mono">${macroTxt(tot, ' g')} · ${t('fibShort', nf(tot.fib))} g</div></div></div></div>`;
  return h + `<p class="foot">${ch.est ? t(ch.note) : t('ffFoot') + (ch.note ? ' ' + t(ch.note) : '')}</p></div>`;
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
  const item = { name: `${ch.name} · ${ch.est ? t('ffEst') : fmt} : ${xs.map(ffName).join(', ')}`, g: 0 };
  ['kcal', 'p', 'c', 'f', 'fib'].forEach(k => { item[k] = Math.round(tot[k] * 10) / 10; });
  const mis = xs.map(x => MC.MIF[x[1].fr || x[1]]);
  if (mis.every(Boolean)) item.mi = MC.sumMicros(mis).map(r3);
  addLog([item]); save();
  closeSheet(); closeSheet(); render(); haptic(); toast(t('ffAdded'));
};

I.foodSearch = (d, el) => { fs.q = el.value; $('fcats').innerHTML = fs.q || fs.cat ? catChips() : ''; $('flist').innerHTML = foodList(); };
function foodUnitUi() { const g = curUn() === 'g'; document.querySelector('.un-chips')?.toggleAttribute('hidden', g); document.querySelector('.g-chips')?.toggleAttribute('hidden', !g); I.foodGrams(); }
C.fUnit = (d, el) => { const i = $('fGrams'); i.value = el.value === 'g' ? nf(+d.g) : '1'; foodUnitUi(); haptic(); };
A.foodCount = d => { const el = $('fGrams'); if (!el) return; el.value = nf(+d.n); I.foodGrams(); haptic(); };
A.foodPick = d => { fs.sel = +d.k; refreshSheet(); };
A.foodBack = () => { fs.sel = null; fs.prod = null; fs.edit = null; fs.rec = null; fs.quick = false; fs.dict = false; fs.manual = false; fs.mall = false; dictR?.stop(); refreshSheet(); };
A.foodPortion = d => { const el = $('fGrams'); if (!el) return; if ($('fUnit')) $('fUnit').value = 'g'; el.value = nf(+d.g); I.foodGrams(); haptic(); };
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
const applyQty = (x, r) => { if (r) { x.g = r.g; setUn(x, r.un, r.q); } refreshSheet(); };
C.quickG = (d, el) => { const x = fs.parsed[+d.k]; applyQty(x, rowQty(x, FOODS[x.i], +pn(el.value))); };
C.quickGUn = (d, el) => { const x = fs.parsed[+d.k]; applyQty(x, rowQty(x, FOODS[x.i], 0, el.value)); };
A.quickDel = d => { fs.parsed.splice(+d.k, 1); refreshSheet(); };
A.quickAdd = () => {
  addLog(fs.parsed.filter(x => !x.miss && x.g).map(x => setUn(foodItem(FOODS[x.i], x.g), x.un, x.q)));
  save(); closeSheet(); render(); haptic();
};
A.foodAdd = () => {
  let item;
  if (fs.manual) {
    const name = $('mName').value.trim(); if (!name) { toast(t('nameRequired')); return; }
    item = { name, g: 0, kcal: +pn($('mKcal').value) || 0, p: +pn($('mP').value) || 0, c: +pn($('mC').value) || 0, f: +pn($('mF').value) || 0, fib: +pn($('mFib').value) || 0 };
  } else {
    item = foodCalc(); if (!item.g) { toast(t('enterValue')); return; }
    const un = (S.nutri.un ||= {}); if (item.un) un[unKey()] = { un: item.un, q: item.q }; else delete un[unKey()];
    if (fs.prod && S.nutri.scanned?.[fs.prod.code]) S.nutri.scanned[fs.prod.code].ts = Date.now(); // en tête de la liste
  }
  ['kcal', 'p', 'c', 'f', 'fib'].forEach(k => { item[k] = Math.round(item[k] * 10) / 10; });
  addLog([item]); save(); closeSheet(); render(); haptic();
};
// ---- Code-barres : scan (js/scan.js) puis valeurs d'Open Food Facts, gardées sur le téléphone ----
const SCAN_MAX = 300;
function keepProd(x) {
  const st = (S.nutri.scanned ||= {});
  st[x.code] = { code: x.code, name: x.name, brand: x.brand || '', kcal: x.kcal, p: x.p, c: x.c, f: x.f, fib: x.fib, serving: x.serving || null, pack: x.pack || null, src: x.src || 'me', ts: Date.now(), ...(x.na != null && { na: x.na }), ...(x.ns && { ns: x.ns }) };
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
  if (camIos()) { w.querySelector('.scan-box')?.classList.add('off'); scanMsg(t('scanIosHint')); return; }
  try {
    const st = await SC.startCamera(v);
    if (!me.on) { SC.stopCamera(st); return; }
    me.stream = st; scanMsg(t('scanAim')); scanLoop(v, me);
  } catch (e) {
    if (!me.on) return;
    w.querySelector('.scan-box')?.classList.add('off');
    scanMsg(t(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'scanDenied' : 'scanNoCam') + ' ' + t('camTip'), true);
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
  // v1.18 : objectif + rythme ; moins de 18 ans : perte limitée à 0,5 % du poids par semaine (croissance)
  const rate = pr.goal === 'lose' && age < 18 ? Math.min(pr.rate || 0, 0.5) : pr.rate;
  return { ...pr, age, rate, goal: pr.goal || undefined, protPerKg: pr.prot ?? 'auto', ...(fat === 'auto' ? { fatMode: 'auto' } : fat[0] === 'p' ? { fatMode: 'pct', fatPct: +fat.slice(1) } : { fatPerKg: +fat.slice(1) }) };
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
A.openCalc = d => {
  if (!S.nutri.profile && !d?.form) { A.macroQuiz(d); return; }
  const old = d?.pre || S.nutri.profile || {};
  cp = { sex: mySex(), birth: '', height: 178, weight: 72, activity: 1.55, goalPct: 0, prot: 'auto', fat: 'auto', ...old };
  if (old.protPerKg != null && old.prot == null) cp.prot = old.protPerKg;
  delete cp.protPerKg; delete cp.fatPerKg; delete cp.age;
  openSheet(() => {
    const r = calcMacros(), age = E.ageFromBirth(cp.birth);
    const opt = (arr, v, f) => arr.map(x => `<option value="${x}"${String(v) === String(x) ? ' selected' : ''}>${f(x)}</option>`).join('');
    let h = sheetHead(t('macroCalc'), cancelBtn()) + '<div class="sheet-body">';
    h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.spark}</span><span class="acc">${t('mzRedo')}</span>`, a: 'macroQuiz', chev: true })}${S.nutri.targets ? row({ title: `<span class="danger">${t('mzReset')}</span>`, a: 'macroReset' }) : ''}</div>`;
    h += `<div class="pad top"><div class="seg">${['m', 'f'].map(s => `<button class="${cp.sex === s ? 'on' : ''}" data-a="calcSex" data-k="${s}">${t(s === 'm' ? 'male' : 'female')}</button>`).join('')}</div></div>`;
    h += `<div class="group top">
      <label class="frow"><span>${t('birthDate')}</span><input class="num mono date-in" inputmode="numeric" autocomplete="bday" maxlength="10" placeholder="${t('birthPh')}" value="${esc(isoToDmy(cp.birth))}" data-in="birthIn" data-c="calcBirth"></label>
      ${age != null ? `<div class="frow"><span class="muted">${t('ageAuto')}</span><span class="mono muted">${age} ${t('years')}</span></div>` : ''}
      <label class="frow"><span>${t('height')}</span><span><input class="num mono" inputmode="numeric" value="${cp.height}" data-c="calc" data-f="height"> cm</span></label>
      <label class="frow"><span>${t('weight')}</span><span><input class="num mono" inputmode="decimal" value="${nw(cp.weight)}" data-c="calc" data-f="weight"> ${uW()}</span></label>
      <label class="frow"><span>${t('goal')}</span><select class="plain" data-c="calcGoal">${goalOptions(cp, age)}</select></label>
      ${cp.goal === 'lose' || cp.goal === 'gain' ? `<label class="frow"><span>${t(cp.goal === 'lose' ? 'kgToLose' : 'kgToGain')}</span><span><input class="num mono" inputmode="decimal" value="${cp.goalKg ? nw(cp.goalKg) : ''}" placeholder="–" data-c="calcKg"> ${uW()}</span></label>` : ''}</div>`;
    h += sec(t('activity')) + `<div class="group">${ACT.map(a => { const k = String(a).replace('.', '_'); return `<button class="row act-row" data-a="calcAct" data-k="${a}" aria-pressed="${cp.activity === a}"><div class="row-main"><div class="row-title">${t('actN_' + k)}</div><div class="row-sub wrap">${t('actD_' + k)}</div></div><span class="act-check${cp.activity === a ? ' on' : ''}">${cp.activity === a ? ic.check : ''}</span></button>`; }).join('')}</div><p class="foot">${t('actFoot')}</p>`;
    h += sec(t('macroSplit')) + `<div class="group">
      <label class="frow"><span>${t('protein')}</span><select class="plain" data-c="calcProt">${opt(['auto', 1.4, 1.6, 1.8, 2, 2.2, 2.4], cp.prot, x => x === 'auto' ? t('autoProt', nf(E.autoProt(cp.goal === 'lose' ? -1 : cp.goal ? 0 : cp.goalPct, cp.goal))) : nf(x) + ' g/kg')}</select></label>
      <label class="frow"><span>${t('fat')}</span><select class="plain" data-c="calcFat">${opt(['auto', 'k0.6', 'k0.7', 'k0.8', 'k0.9', 'k1', 'k1.1', 'k1.2', 'p20', 'p25', 'p30', 'p35'], cp.fat, v => v === 'auto' ? t('autoFat') : v[0] === 'k' ? nf(+v.slice(1)) + ' g/kg' : t('fatPct', v.slice(1)))}</select></label></div><p class="foot">${t('autoFoot')}</p>`;
    if (!r) h += `<div class="empty center top">${t('needBirth')}</div>`;
    else h += sec(t('results')) + `<div class="group">${row({ title: t('bmr'), right: `<span class="mono">${nf(r.bmr, 0)} kcal</span>` })}${row({ title: t('tdee'), right: `<span class="mono">${nf(r.tdee, 0)} kcal</span>` })}${row({ title: `<b>${t('targetKcal')}</b>`, right: `<b class="mono acc">${nf(r.kcal, 0)} kcal</b>` })}${row({ title: t('protein'), right: `<span class="mono">${r.p} g</span>` })}${row({ title: t('carbs'), right: `<span class="mono">${r.c} g</span>` })}${row({ title: t('fat'), right: `<span class="mono">${r.f} g</span>` })}${row({ title: t('fiber'), right: `<span class="mono">${r.fib} g</span>` })}</div>${planNotes(cp, r, age)}<p class="foot">${t('fibFoot')}</p>`;
    h += `<p class="foot">${t('calcFoot')}</p><div class="pad"><button class="btn-primary" data-a="useTargets"${r ? '' : ' disabled'}>${t('useTargets')}</button></div>`;
    return h + '</div>';
  }, { calc: true });
};
A.calcSex = d => { cp.sex = d.k; refreshSheet(); };
A.calcAct = d => { cp.activity = +d.k; haptic(); refreshSheet(); };
C.calc = (d, el) => { const v = d.f === 'weight' ? wIn(el.value) : pn(el.value); if (v !== '' && v > 0 || d.f === 'goalPct') cp[d.f] = d.f === 'weight' ? v : +el.value.replace(',', '.'); refreshSheet(); };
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
// v1.18 : objectif « perdre / garder / prendre » + rythme ; un ancien réglage en % reste proposé tant qu'on ne le change pas
const GOAL_OPTS = [['lose', 0.25], ['lose', 0.5], ['lose', 1], ['recomp', 0], ['keep', 0], ['gain', 0.25], ['gain', 0.5]];
const rateName = (g, r) => t({ lose: { 0.25: 'rLoseSoft', 0.5: 'rLoseMid', 1: 'rLoseFast' }, gain: { 0.25: 'rGainSlow', 0.5: 'rGainFast' } }[g]?.[r] || 'maintain');
function goalOptions(c, age) {
  const cur = c.goal ? (c.goal === 'keep' || c.goal === 'recomp' ? c.goal + ':0' : c.goal + ':' + c.rate) : 'pct:' + (c.goalPct || 0);
  let h = '';
  if (!c.goal && c.goalPct) h += `<option value="pct:${c.goalPct}" selected>${c.goalPct < 0 ? t('cut', c.goalPct) : t('bulk', '+' + c.goalPct)}</option>`;
  GOAL_OPTS.forEach(([g, r]) => {
    if (g === 'lose' && r > 0.5 && age != null && age < 18) return;
    const v = g + ':' + r, sel = cur === v || (cur === 'pct:0' && g === 'keep');
    h += `<option value="${v}"${sel ? ' selected' : ''}>${g === 'keep' ? t('maintain') : g === 'recomp' ? t('recomp') : t(g === 'lose' ? 'gLose' : 'gGain', rateName(g, r).toLowerCase(), nf(r, 2))}</option>`;
  });
  return h;
}
C.calcGoal = (d, el) => { const [g, r] = el.value.split(':'); if (g === 'pct') { cp.goal = undefined; cp.goalPct = +r; } else { cp.goal = g; cp.rate = +r || null; cp.goalPct = 0; } refreshSheet(); };
C.calcKg = (d, el) => { const v = wIn(el.value); cp.goalKg = v === '' || !(v > 0) ? null : Math.min(80, v); refreshSheet(); };
// Durée estimée, limites de sécurité (déficit plafonné, croissance, poids trop bas)
function planNotes(c, r, age) {
  const out = [], pl = r.plan, w = +c.weight;
  if (pl && pl.rate > 0) {
    const kgw = w * pl.rate / 100, wk = E.weeksFor(c.goalKg, pl.rate, w);
    out.push(t(c.goal === 'lose' ? 'mzPerWeekL' : 'mzPerWeekG', nf(kgw, 2), nf(Math.abs(pl.delta), 0)));
    if (wk) out.push(t(c.goal === 'lose' ? 'mzEtaL' : 'mzEtaG', wk, nf(c.goalKg), dStr(Date.now() + wk * 7 * 864e5, { day: 'numeric', month: 'long', year: 'numeric' })));
    if (pl.capped) out.push(t('mzCapped'));
  }
  if (c.goal === 'lose' && age != null && age < 18) out.push(t('mzTeen'));
  if (c.goal === 'lose' && c.goalKg && age != null && age >= 18 && c.height) {
    const bmi = (w - c.goalKg) / Math.pow(c.height / 100, 2);
    if (bmi < 18.5) out.push(t('mzBmiLow', nf(bmi, 1)));
  }
  return out.length ? `<div class="qz-notes">${out.map(n => `<p>${ic.info}<span>${esc(n)}</span></p>`).join('')}</div>` : '';
}

// ================= Questionnaire des macros (v1.18) =================
// Au premier passage (ou depuis la page de bienvenue) : une question par écran, puis le résultat expliqué
let mz = null;
const MZ_RATES = { lose: [[0.25, 'rLoseSoft', 'rLoseSoftSub', 'clock'], [0.5, 'rLoseMid', 'rLoseMidSub', 'spark'], [1, 'rLoseFast', 'rLoseFastSub', 'bolt']], gain: [[0.25, 'rGainSlow', 'rGainSlowSub', 'spark'], [0.5, 'rGainFast', 'rGainFastSub', 'bolt']] };
const mzSteps = () => ['sex', 'birth', 'size', 'act', 'goal', ...(mz.a.goal === 'lose' || mz.a.goal === 'gain' ? ['kg', 'rate'] : []), 'res'];
const mzAge = () => E.ageFromBirth(mz.a.birth);
A.macroQuiz = d => {
  const o = S.nutri.profile || {};
  mz = { step: 0, onb: !!d?.onb, anim: true, a: { sex: o.sex || knownSex(), birth: o.birth || '', height: o.height || '', weight: o.weight || '', activity: o.activity || null, goal: o.goal || '', rate: o.rate || null, goalKg: o.goalKg ?? 5, prot: 'auto', fat: 'auto' } };
  openSheet(mzView, { mz: true });
};
const mzNextBtn = (ok, a = 'mzNext') => `<div class="pad top"><button class="btn-primary" data-a="${a}"${ok ? '' : ' disabled'}>${t('continue')}</button></div>`;
function mzView() {
  const steps = mzSteps(), k = steps[mz.step], a = mz.a, anim = mz.anim ? ' anim' : ''; mz.anim = false;
  const back = mz.step ? `<button class="txt" data-a="mzBack">${ic.left}${t('goBack')}</button>` : cancelBtn();
  let h = sheetHead(t('macroCalc'), back) + '<div class="sheet-body">' + qzBar(k === 'res' ? 1 : mz.step, k === 'res' ? 1 : steps.length - 1) + `<div class="qz-body${anim}">`;
  const head = (q, sub, icon) => `<div class="qz-head">${icon ? `<span class="qz-emoji">${ic[icon]}</span>` : ''}<p class="qz-step">${t('qzStep', mz.step + 1, steps.length - 1)}</p><h2 class="qz-q">${t(q)}</h2>${sub ? `<p class="qz-sub">${sub}</p>` : ''}</div>`;
  const opts = (list, cur, act) => `<div class="qz-opts">${list.map(o => qzOpt(o, String(cur) === String(o[0]), false, act)).join('')}</div>`;
  if (k === 'sex') h += head('mzSexQ', t('mzSexSub')) + opts([['m', 'male', '', 'body'], ['f', 'female', '', 'body']], a.sex, 'mzSex');
  else if (k === 'birth') {
    const age = mzAge();
    h += head('mzBirthQ', t('mzBirthSub')) + `<div class="group top"><label class="frow"><span>${t('birthDate')}</span><input class="num mono date-in" inputmode="numeric" autocomplete="bday" maxlength="10" placeholder="${t('birthPh')}" value="${esc(isoToDmy(a.birth))}" data-in="birthIn" data-c="mzBirth"></label>${age != null ? `<div class="frow"><span class="muted">${t('ageAuto')}</span><span class="mono muted">${age} ${t('years')}</span></div>` : ''}</div>` + mzNextBtn(age != null);
  } else if (k === 'size') {
    const ok = a.height >= 120 && a.height <= 230 && a.weight >= 30 && a.weight <= 250;
    h += head('mzSizeQ', t('mzSizeSub')) + `<div class="group top"><label class="frow"><span>${t('height')}</span><span><input class="num mono" inputmode="numeric" value="${a.height || ''}" placeholder="178" data-c="mzSize" data-f="height"> cm</span></label><label class="frow"><span>${t('weight')}</span><span><input class="num mono" inputmode="decimal" value="${a.weight ? nw(a.weight) : ''}" placeholder="${isLb() ? 160 : 72}" data-c="mzSize" data-f="weight"> ${uW()}</span></label></div>` + mzNextBtn(ok);
  } else if (k === 'act') h += head('mzActQ', t('mzActSub')) + opts(ACT.map(x => { const s0 = String(x).replace('.', '_'); return [x, 'actN_' + s0, 'actD_' + s0]; }), a.activity, 'mzAct');
  else if (k === 'goal') h += head('mzGoalQ', t('mzGoalSub')) + opts([['lose', 'mzLose', 'mzLoseSub', 'down2'], ['recomp', 'recomp', 'recompSub', 'swap'], ['keep', 'mzKeep', 'mzKeepSub', 'equal'], ['gain', 'mzGain', 'mzGainSub', 'up2']], a.goal, 'mzGoal');
  else if (k === 'kg') {
    const lose = a.goal === 'lose', tgt = a.goalKg ? +a.weight + (lose ? -a.goalKg : a.goalKg) : null;
    h += head(lose ? 'mzKgLoseQ' : 'mzKgGainQ', t(lose ? 'mzKgLoseSub' : 'mzKgGainSub'));
    h += `<div class="stepper"><button class="step-b" data-a="mzKg" data-k="-1" aria-label="−">−</button><div class="step-v"><b class="mono">${a.goalKg ? nw(a.goalKg, 0) : '–'}</b><span>${uW()}</span></div><button class="step-b" data-a="mzKg" data-k="1" aria-label="+">+</button></div>`;
    if (tgt) h += `<p class="foot center">${t('mzTarget', nf(tgt))}</p>`;
    h += mzNextBtn(true) + `<div class="pad"><button class="btn-tinted" data-a="mzKgSkip">${t('mzKgSkip')}</button></div>`;
  } else if (k === 'rate') {
    const teen = mzAge() < 18, list = MZ_RATES[a.goal].filter(r => !(teen && a.goal === 'lose' && r[0] > 0.5));
    h += head(a.goal === 'lose' ? 'mzRateLQ' : 'mzRateGQ', t('mzRateSub'));
    h += `<div class="qz-opts">${list.map(r => qzOpt([r[0], () => `${t(r[1])} · ${t('kgWeek', nf(a.weight * r[0] / 100, 2))}`, r[2], r[3]], String(a.rate) === String(r[0]), false, 'mzRate')).join('')}</div>`;
    if (teen && a.goal === 'lose') h += `<p class="foot center">${t('mzTeen')}</p>`;
  } else h += mzResult();
  return h + '</div></div>';
}
function mzResult() {
  const a = mz.a, age = mzAge(), r = E.macros(macroParams(a));
  let h = `<div class="qz-head done"><span class="qz-emoji">${ic.target}</span><p class="qz-step">${t('mzResTitle')}</p><h2 class="qz-q big mono">${nf(r.kcal, 0)} <small>kcal</small></h2><p class="qz-sub">${t('mzPerDay')}</p></div>`;
  const tg = { p: r.p, f: r.f, c: r.c, fib: r.fib };
  h += `<div class="group macros mz-res">${[['p', 'protein', 'm-p'], ['f', 'fat', 'm-f'], ['c', 'carbs', 'm-c'], ['fib', 'fiber', 'm-fib']].map(([k, l, c]) => `<div class="row"><span class="mz-dot" style="background:var(--${c})"></span><div class="row-main"><div class="row-title">${t(l)}</div></div><div class="row-right mono"><b>${tg[k]} g</b></div></div>`).join('')}</div>`;
  h += planNotes(a, r, age);
  h += sec(t('mzWhy')) + `<div class="group"><div class="row"><div class="row-main"><div class="row-sub wrap">${t(a.goal === 'lose' ? 'mzWhyLose' : a.goal === 'gain' ? 'mzWhyGain' : a.goal === 'recomp' ? 'mzWhyRecomp' : 'mzWhyKeep', nf(r.tdee, 0), nf(r.p / a.weight, 1))}</div></div></div></div>`;
  h += `<p class="foot">${t('calcFoot')}</p><div class="pad top"><button class="btn-primary" data-a="mzSave">${ic.check}<span>${t('mzSave')}</span></button></div><div class="pad"><button class="btn-tinted" data-a="mzDetail">${t('mzDetail')}</button></div>`;
  return h;
}
const mzGo = () => { mz.step++; mz.anim = true; haptic(); refreshSheet(); qzTop(); };
const mzPick = (f, v) => { if (mz.busy) return; mz.a[f] = v; mz.busy = true; haptic(); refreshSheet(); setTimeout(() => { mz.busy = false; mz.step++; mz.anim = true; refreshSheet(); qzTop(); }, 180); };
A.mzSex = d => mzPick('sex', d.v);
A.mzAct = d => mzPick('activity', +d.v);
A.mzGoal = d => { if (d.v === 'keep' || d.v === 'recomp') mz.a.rate = null; else if (mz.a.goal !== d.v) mz.a.rate = d.v === 'lose' ? 0.5 : 0.25; mzPick('goal', d.v); };
A.mzRate = d => mzPick('rate', +d.v);
A.mzNext = () => mzGo();
A.mzBack = () => { mz.step = Math.max(0, mz.step - 1); mz.anim = true; refreshSheet(); };
C.mzBirth = (d, el) => { if (!el.value.trim()) { mz.a.birth = ''; refreshSheet(); return; } const iso = dmyToIso(el.value); if (!iso) { toast(t('birthInvalid')); return; } mz.a.birth = iso; refreshSheet(); };
C.mzSize = (d, el) => { const v = d.f === 'weight' ? wIn(el.value) : pn(el.value); mz.a[d.f] = v === '' ? '' : v; refreshSheet(); };
A.mzKg = d => { const max = mz.a.goal === 'lose' ? 40 : 20; mz.a.goalKg = Math.max(isLb() ? LBK : 1, Math.min(max, (+mz.a.goalKg || 0) + +d.k * (isLb() ? LBK : 1))); haptic(); refreshSheet(); };
A.mzKgSkip = () => { mz.a.goalKg = null; mzGo(); };
const mzProfile = () => { const { prot, fat, ...a } = mz.a; return { ...a, prot: 'auto', fat: 'auto', goalPct: 0, goal: a.goal || 'keep', rate: a.goal === 'keep' || a.goal === 'recomp' ? null : a.rate, ...pfKeep() }; };
A.mzSave = () => {
  const pr = mzProfile(), r = E.macros(macroParams(pr));
  S.nutri.profile = pr; S.nutri.targets = { kcal: r.kcal, p: r.p, c: r.c, f: r.f, fib: r.fib }; save(); closeSheet();
  while (sheets.at(-1)?.calc) closeSheet(); // questionnaire refait depuis le formulaire : on revient directement en Nutrition
  render(); haptic(); toast(t('targetsSaved'));
};
A.mzDetail = () => { const pre = mzProfile(); closeSheet(); A.openCalc({ form: 1, pre }); };
C.calcFat = (d, el) => { cp.fat = el.value; refreshSheet(); };
A.macroReset = async () => {
  const v = await ask(t('qzResetTitle'), t('mzResetMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('qzReset'), value: 1, style: 'destructive' }]);
  if (!v) return;
  S.nutri.profile = null; S.nutri.targets = null; save(); closeSheet(); render(); haptic(); toast(t('qzResetDone'));
};
A.useTargets = () => { const r = calcMacros(); if (!r) { toast(t('needBirth')); return; } S.nutri.profile = { ...pfKeep(), ...cp }; S.nutri.targets = { kcal: r.kcal, p: r.p, c: r.c, f: r.f, fib: r.fib }; save(); closeSheet(); render(); haptic(); toast(t('targetsSaved')); };

// ================= Compléments (v1.19) =================
// Guide (classement prouvé / prometteur / peu de preuves / à éviter, prix, risques) et questionnaire personnalisé
const isMinor = () => { const a = E.ageFromBirth(S.nutri.profile?.birth); return a != null ? a < 18 : S.suppA?.minor === true; };
const lvBadge = s => `<span class="lv lv-${s.lvl}">${t('sLvl' + s.lvl)}</span>`;
const perMonth = p => t('perMonth', p[0], p[1]);
const suppRow = (s, sub) => row({ title: `<span class="row-ic">${ic[s.ic] || ic.pill}</span>${esc(L(s.name))}`, sub: sub ?? esc(L(s.when)), right: `<span class="mono small">${perMonth(s.price)}</span>`, a: 'suppOpen', data: { id: s.id }, chev: true, cls: 'wrap-sub supp-row' });
// v1.41 : marques reconnues par prix (js/brands.js)
const BR_LV = { eco: 'brEco', mid: 'brMid', top: 'brTop' };
function brandsHtml(id) {
  const l = BRANDS[id]; if (!l) return '';
  let h = sec(t('brTitle')) + `<p class="foot lv-foot">${t('brIntro')}</p><div class="group">`;
  for (const lv of ['eco', 'mid', 'top']) for (const [k, b, p, pr, n] of l.filter(r => r[0] === lv))
    h += row({ title: `<span class="br-lv br-${k}">${t(BR_LV[k])}</span>${esc(b)}`, sub: `${esc(L(p))}<br>${esc(L(n))}`, right: `<span class="mono small br-pr">${esc(L(pr))}</span>`, cls: 'wrap-sub br-row' });
  return h + `</div><p class="foot">${t('brFoot')}</p>`;
}
const brandsSub = id => { const l = BRANDS[id]; if (!l) return ''; return `<br><span class="br-sub">${esc(t('brSub', [...new Set(l.map(r => r[1]))].join(', ')))}</span>`; };
const SG_F = [['', 'all', 'pill'], ['muscle', 'sgMuscle', 'muscle'], ['endu', 'sgEndu', 'wave'], ['fat', 'sgFat', 'flame'], ['health', 'sgHealth', 'sun'], ['sleep', 'sgSleep', 'moon'], ['joint', 'sgJoint', 'joint'], ['3', 'sgAvoid', 'x']];
let sgF = '';
const minorNote = () => `<div class="qz-notes warn"><p>${ic.info}<span>${t('suppMinorNote')}</span></p></div>`;
function suppGuideView() {
  let h = sheetHead(t('suppGuide'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="qz-head"><span class="qz-emoji">${ic.pill}</span><h2 class="qz-q">${t('suppGuideQ')}</h2><p class="qz-sub">${t('suppGuideTxt')}</p></div>`;
  if (isMinor()) h += minorNote();
  h += `<div class="pad"><button class="btn-primary" data-a="suppQuiz">${ic.spark}<span>${t(S.suppA ? 'suppRedo' : 'suppQuiz')}</span></button></div>`;
  h += `<div class="chips">${SG_F.map(([k, l]) => `<button class="chip${sgF === k ? ' on' : ''}" data-a="sgF" data-k="${k}">${t(l)}</button>`).join('')}</div>`;
  // v1.22 : rangés du plus utile au moins utile pour la plupart des gens (ordre de SUPPS), en 3 groupes
  const list = SUPPS.filter(x => !sgF || (sgF === '3' ? x.tier === 3 : x.goals.includes(sgF) && x.tier < 3));
  for (const tr of [1, 2, 3]) {
    const l = list.filter(x => x.tier === tr); if (!l.length) continue;
    h += sec(t('sTier' + tr)) + `<p class="foot lv-foot">${t('sTierD' + tr)}</p><div class="group top">${l.map(x => suppRow(x)).join('')}</div>`;
  }
  return h + `<p class="foot">${t('suppGuideFoot')}</p><p class="foot">${t('suppSources')}</p></div>`;
}
A.suppGuide = () => { sgF = ''; openSheet(suppGuideView); };
A.sgF = d => { sgF = d.k; haptic(); refreshSheet(); chipIntoView('sgF'); };
A.suppOpen = d => openSheet(() => {
  const x = SUPP[d.id]; if (!x) return '';
  let h = sheetHead(L(x.name), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="qz-head"><span class="qz-emoji lv-ic lv-${x.lvl}">${ic[x.ic] || ic.pill}</span><h2 class="qz-q">${esc(L(x.name))}</h2><p class="supp-tags">${lvBadge(x)}<span class="lv lv-p">${perMonth(x.price)}</span></p></div>`;
  if (isMinor() && x.minor !== 'ok') h += `<div class="qz-notes warn"><p>${ic.info}<span>${t(x.minor === 'no' ? 'suppMinorNo' : 'suppMinorDoc')}</span></p></div>`;
  const blk = (k, v, cls = '') => sec(t(k)) + `<div class="group${cls}"><div class="row"><div class="row-main"><div class="row-sub wrap supp-txt">${esc(v)}</div></div></div></div>`;
  h += blk('sWhen', L(x.when), ' when') + blk('sWhat', L(x.what)) + blk('sGain', L(x.gain)) + blk('sDose', L(x.dose));
  h += sec(t('sPrice')) + `<div class="group">${row({ title: t('sPerMonth'), right: `<b class="mono">${x.price[0]}–${x.price[1]} €</b>` })}${row({ title: t('sPerYear'), right: `<b class="mono">${x.price[0] * 12}–${x.price[1] * 12} €</b>` })}</div><p class="foot">${t('sPriceFoot')}</p>`;
  h += brandsHtml(x.id);
  h += blk('sRisk', L(x.risk), ' risk');
  h += `<p class="foot">${t('sLvlD' + x.lvl)}</p><p class="foot">${t('suppGuideFoot')}</p>`;
  return h + '</div>';
});

// ---- Questionnaire : quels compléments pour moi ? ----
// Option = [valeur, libellé, sous-titre, pastille] comme le questionnaire du programme
const SQ = [
  { k: 'goals', q: 'sqGoals', multi: 3, sub: 'sqGoalsSub', o: [['muscle', 'sgMuscleL', '', 'muscle'], ['force', 'sgForceL', '', 'bolt'], ['endu', 'sgEnduL', '', 'wave'], ['fat', 'sgFatL', '', 'flame'], ['health', 'sgHealthL', '', 'sun'], ['sleep', 'sgSleepL', '', 'moon'], ['joint', 'sgJointL', '', 'joint']] },
  { k: 'minor', q: 'sqAge', age: true, o: [[1, 'sqAgeMinor', '', 'spark'], [0, 'sqAgeAdult', '', 'body']] },
  { k: 'sex', q: 'sqSex', ask: () => !knownSex(), o: [['m', 'male', '', 'body'], ['f', 'female', '', 'body']] },
  { k: 'prot', q: 'sqProt', ask: a => (a.goals || []).some(k => ['muscle', 'force', 'fat'].includes(k)), o: [['yes', 'sqProtYes', 'sqProtYesSub', 'check'], ['some', 'sqProtSome', '', 'equal'], ['no', 'sqProtNo', 'sqProtNoSub', 'down2'], ['unk', 'sqProtUnk', 'sqProtUnkSub', 'info']] },
  // v1.29 : appétit (gainer), sauté si l'objectif des macros est de perdre du poids
  { k: 'appetite', q: 'sqApp', ask: a => (a.goals || []).some(k => ['muscle', 'force'].includes(k)) && S.nutri.profile?.goal !== 'lose', o: [[0, 'sqAppNo', '', 'check'], [1, 'sqAppYes', 'sqAppYesSub', 'nutrition']] },
  { k: 'diet', q: 'sqDiet', o: [['omni', 'sqDietOmni', 'sqDietOmniSub', 'nutrition'], ['veg', 'sqDietVeg', 'sqDietVegSub', 'drop'], ['vegan', 'sqDietVegan', 'sqDietVeganSub', 'drop']] },
  { k: 'lactose', q: 'sqLact', sub: 'sqLactSub', ask: a => a.diet !== 'vegan' && a.prot !== 'yes' && (a.goals || []).some(k => ['muscle', 'force', 'fat'].includes(k)), o: [[0, 'sqLactOk', '', 'check'], [1, 'sqLactBad', 'sqLactBadSub', 'x']] },
  { k: 'fish', q: 'sqFish', ask: a => a.diet === 'omni', o: [[1, 'sqYesWeek', '', 'check'], [0, 'sqRarely', '', 'x']] },
  { k: 'mg', q: 'sqMg', sub: 'sqMgSub', o: [[1, 'sqMgYes', '', 'check'], [0, 'sqRarely', '', 'x']] },
  { k: 'sun', q: 'sqSun', sub: 'sqSunSub', o: [[1, 'sqSunYes', '', 'sun'], [0, 'sqSunNo', '', 'moon']] },
  { k: 'caf', q: 'sqCaf', ask: a => (a.goals || []).some(k => ['muscle', 'force', 'endu'].includes(k)), o: [['ok', 'sqCafOk', '', 'check'], ['sens', 'sqCafSens', 'sqCafSensSub', 'bolt'], ['none', 'sqCafNone', '', 'x']] },
  // v1.29 : durée des efforts (électrolytes) et type de souci de sommeil (mélatonine)
  { k: 'sweat', q: 'sqSweat', sub: 'sqSweatSub', ask: a => (a.goals || []).includes('endu'), o: [[1, 'sqSweatYes', '', 'wave'], [0, 'sqSweatNo', '', 'clock']] },
  { k: 'sleepIss', q: 'sqSleep', ask: a => (a.goals || []).includes('sleep') && +a.minor !== 1, o: [['onset', 'sqSleepOnset', '', 'moon'], ['wake', 'sqSleepWake', '', 'clock'], ['jet', 'sqSleepJet', 'sqSleepJetSub', 'sun']] },
  { k: 'health', q: 'sqHealth', multi: 5, none: true, sub: 'sqHealthSub', o: [['kidney', 'sqKidney'], ['heart', 'sqHeart'], ['preg', 'sqPreg'], ['meds', 'sqMeds'], ['thyroid', 'sqThyroid']] },
  { k: 'budget', q: 'sqBudget', o: [[10, 'sqB10', '', '10'], [30, 'sqB30', '', '30'], [60, 'sqB60', '', '60'], [0, 'sqB0', '', 'spark']] },
];
let sq = null;
const sqSteps = () => SQ.filter(q => (!q.age || sq.askAge) && (!q.ask || q.ask(sq.a)));
// Grossesse : proposée seulement aux femmes (ou si le sexe est inconnu)
const sqOpts = q => q.o.filter(o => o[0] !== 'preg' || (knownSex() || sq.a.sex) !== 'm');
A.suppQuiz = d => {
  const age = E.ageFromBirth(S.nutri.profile?.birth);
  sq = { step: 0, anim: true, onb: !!d?.onb, askAge: age == null, a: { goals: [], health: [], ...(age != null ? { minor: age < 18 ? 1 : 0 } : {}) } };
  openSheet(sqView, { sq: true, onClose: render });
};
function sqView() {
  const steps = sqSteps(), anim = sq.anim ? ' anim' : ''; sq.anim = false;
  const back = sq.step ? `<button class="txt" data-a="sqBack">${ic.left}${t('goBack')}</button>` : cancelBtn();
  const end = sq.step >= steps.length;
  let h = sheetHead(t('suppQuizShort'), back, end ? doneBtn() : '') + '<div class="sheet-body">';
  if (end) return h + qzBar(1, 1) + `<div class="qz-body${anim}">${suppResultHtml(sqAnswers())}</div></div>`;
  const q = steps[sq.step], cur = sq.a[q.k];
  h += qzBar(sq.step, steps.length) + `<div class="qz-body${anim}"><div class="qz-head"><p class="qz-step">${t('qzStep', sq.step + 1, steps.length)}</p><h2 class="qz-q">${t(q.q)}</h2>${q.sub ? `<p class="qz-sub">${t(q.sub)}</p>` : q.multi && !q.none ? `<p class="qz-sub">${t('qzPrioSub', q.multi)}</p>` : ''}</div>`;
  const on = o => q.multi ? cur.includes(o[0]) : String(cur) === String(o[0]);
  h += `<div class="qz-opts${q.multi && !q.none ? ' grid' : ''}">${sqOpts(q).map(o => qzOpt(o, on(o), !!q.multi, 'sqPick')).join('')}</div>`;
  if (q.multi) h += `<div class="pad top"><button class="btn-primary" data-a="sqNext"${!q.none && !cur.length ? ' disabled' : ''}>${t(q.none && !cur.length ? 'sqNone' : 'continue')}</button></div>`;
  return h + '</div></div>';
}
const sqAnswers = () => { const a = sq.a; return { ...a, minor: !!+a.minor, fish: !!+a.fish, sun: !!+a.sun, mg: a.mg == null ? undefined : !!+a.mg, lactose: a.lactose == null ? false : !!+a.lactose, appetite: a.appetite == null ? undefined : !!+a.appetite, sweat: a.sweat == null ? undefined : !!+a.sweat, budget: +a.budget || 0, prot: a.prot === 'unk' ? 'some' : a.prot === undefined ? 'yes' : a.prot, sex: knownSex() || a.sex }; };
const sqGo = () => { sq.step++; sq.anim = true; refreshSheet(); qzTop(); };
A.sqPick = d => {
  const q = sqSteps()[sq.step], o = q.o.find(x => String(x[0]) === d.v);
  if (q.multi) {
    const l = sq.a[q.k], i = l.indexOf(o[0]);
    if (i >= 0) l.splice(i, 1); else if (l.length >= q.multi) { toast(t('qzMax', q.multi)); return; } else l.push(o[0]);
    haptic(); refreshSheet(); return;
  }
  if (sq.busy) return;
  sq.a[q.k] = o[0]; sq.busy = true; haptic(); refreshSheet();
  setTimeout(() => { sq.busy = false; if (sqSteps()[sq.step] === q) sqGo(); }, 180);
};
A.sqNext = () => { haptic(); sqGo(); };
A.sqBack = () => { sq.step = Math.max(0, Math.min(sq.step, sqSteps().length) - 1); sq.anim = true; refreshSheet(); };
let sqShowNo = false;
function suppResultHtml(a) {
  S.suppA = a; save(); // on garde les réponses pour retrouver le résultat depuis Nutrition
  const r = suppAdvice(a), cost = monthCost(r.yes);
  const why = x => x.why.map(k => t(k)).join(' ');
  let h = `<div class="qz-head done"><span class="qz-emoji">${ic.pill}</span><p class="qz-step">${t('suppResTitle')}</p><h2 class="qz-q">${r.yes.length ? tn('suppResN', r.yes.length) : t('suppResNone')}</h2><p class="qz-sub">${r.yes.length ? t('suppResCost', cost[0], cost[1], cost[0] * 12, cost[1] * 12) : t('suppResNoneSub')}</p></div>`;
  if (a.minor) h += minorNote();
  const list = (title, l, cls = '') => l.length ? sec(title) + `<div class="group${cls}">${l.map(x => suppRow(SUPP[x.id], esc(why(x)) + (cls ? '' : brandsSub(x.id)))).join('')}</div>` : '';
  h += list(t('suppForYou'), r.yes) + list(t('suppMaybe'), r.maybe);
  h += `<div class="pad top"><button class="disc" data-a="sqToggleNo" aria-expanded="${sqShowNo}">${tn(sqShowNo ? 'suppHideNo' : 'suppShowNo', r.no.length)}${sqShowNo ? ic.up : ic.down}</button></div>`;
  if (sqShowNo) h += list(t('suppNo'), r.no, ' dim');
  h += `<p class="foot">${t('suppGuideFoot')}</p>`;
  if (sq?.onb) h += `<div class="pad top"><button class="btn-primary" data-a="closeSheet">${t('continue')}</button></div>`; // v1.29 : retour à la page de bienvenue
  h += `<div class="pad top"><button class="btn-tinted" data-a="suppGuide">${ic.pill}<span>${t('suppGuide')}</span></button></div>`;
  h += `<div class="pad top"><button class="btn-tinted danger-t" data-a="suppReset">${ic.trash}<span>${t('qzReset')}</span></button></div>`;
  return h;
}
A.suppReset = async () => {
  const v = await ask(t('qzResetTitle'), t('suppResetMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('qzReset'), value: 1, style: 'destructive' }]);
  if (!v) return;
  S.suppA = null; save(); closeSheet(); render(); haptic(); toast(t('qzResetDone'));
};
A.sqToggleNo = () => { sqShowNo = !sqShowNo; refreshSheet(); };
A.suppResult = () => { if (!S.suppA) return A.suppQuiz(); sq = { step: 99, anim: true, askAge: false, a: { ...S.suppA, goals: [...(S.suppA.goals || [])], health: [...(S.suppA.health || [])] } }; openSheet(sqView, { sq: true, onClose: render }); };
function suppMineSub() { const r = suppAdvice(S.suppA); return r.yes.length ? esc(r.yes.map(x => L(SUPP[x.id].name)).join(' · ')) : t('suppResNone'); }

// ================= Perso, dinos, exploits et quêtes (v1.20) =================
// S.game = { v: 2, name, eq: {slot: id}, owned, coins, xp, chests, claimed, wk: { ws, ids }, lvlSeen, dinos, pet, feats: {exId: {w, r, t}}, featN, pullN }
// XP = 25 par séance terminée + XP des quêtes ; forme du perso = nombre de séances (avatar.js, STAGES)
const gameReady = () => S.game?.v === 2;
function gameInit(sex) {
  const o = S.game || {};
  S.game = { v: 2, name: '', sex: sex || 'm', eq: { bg: 'bg_gym' }, owned: [...AV.STARTER], coins: 100, xp: 0, chests: 0, box: { w: 0, s: 0, g: 0 }, pep: 0, claimed: {}, wk: { ws: 0, ids: [] }, lvlSeen: 1, dinos: [], pet: '', feats: {}, featN: 0, pullN: 0, ...(o.v === 2 ? o : {}) };
  gameFix();
}
// v1.21 : coffres par type (bois / argent / or) ; les anciens coffres deviennent des coffres en argent
function gameFix() {
  const g = S.game; if (!g || g.v !== 2) return;
  g.box ||= { w: 0, s: 0, g: 0 }; g.pep ||= 0; g.sex ||= 'm';
  if (g.chests > 0) { g.box.s += g.chests; g.chests = 0; }
  // v1.22 : salles des quêtes déjà réussies avant la mise à jour
  AV.ITEMS.filter(x => x.quest && g.claimed?.[x.quest] && !g.owned.includes(x.id)).forEach(x => g.owned.push(x.id));
  // v1.78 : évolutions plus longues ; un dino déjà monté en 1.77 garde son niveau et sa forme (XP offerte une seule fois)
  if (g.petV !== 2) { g.petV = 2; g.petAdd = {}; g.dinos?.forEach(id => { const x = AV.dinoCatchUp(petXp(id)); if (x) g.petAdd[id] = x; }); }
}
// v1.77 : niveaux des dinos. L'XP vient des séances finies avec le dino en compagnon (w.pet, w.petX) ;
// chaque dino garde la sienne, les séances d'avant la 1.77 ne comptent pas. g.petLvl = dernier niveau déjà récompensé.
const petId = () => gameReady() && AV.DINO[S.game.pet] ? S.game.pet : '';
const petSess = id => S.workouts.filter(w => w.pet === id);
const petXp = id => petSess(id).reduce((a, w) => a + (+w.petX || 25), 0);
const petLv = id => AV.dinoLevel(petXp(id) + (S.game.petAdd?.[id] || 0));
// v1.79 : surnom du dino (g.petNm[id], 20 caractères), sinon le nom de l'espèce. À échapper avec esc() dans du HTML
const petName = id => S.game?.petNm?.[id] || L(AV.DINO[id].name);
const petBar = l => `<div class="mbar-track"><div class="mbar-fill kc" style="width:${Math.round(100 * l.rest / l.need)}%"></div></div>`;
// Récompenses (20 griffes par niveau, coffre en bois puis en argent à chaque évolution) + bloc de fin de séance
function petAfter(rec, a) {
  const g = S.game, id = rec.pet, b = petLv(id), nm = esc(petName(id)); g.petLvl ||= {};
  const seen = g.petLvl[id] || 1, up = b.lvl > a.lvl, evo = b.form > a.form;
  let got = '';
  if (b.lvl > seen) {
    const c = 20 * (b.lvl - seen); g.coins += c; got = t('avLevelGift', c); g.petLvl[id] = b.lvl;
    for (let f = 1; f <= b.form; f++) if (AV.DINO_FORMS[f].lvl > seen) { addBox(f === 1 ? 'w' : 's'); got += ' ' + t('avGotChest') + '.'; }
  }
  if (evo) return `<div class="pet-evo" style="--rar:${AV.RAR_COL[AV.DINO[id].rar]}"><p class="qz-step">${t('petEvo')}</p><div class="pet-evo-pic">${AV.dinoHtml(id, 1.7, 'old', a.form)}${AV.dinoHtml(id, 1.7, 'new', b.form)}</div><b>${t(b.form > 1 ? 'petEvoMax' : 'petEvoTo', nm)}</b><span>${t('avLvl', b.lvl)} · ${got}</span></div>`;
  return `<div class="pet-gain"><span class="pet-gain-pic">${AV.dinoHtml(id, 0.62, '', b.form)}</span><div class="pet-gain-main"><b>${t(up ? 'petUp' : 'petGain', nm, up ? b.lvl : rec.petX)}</b><div class="q-bar">${petBar(b)}<span class="mono">${b.rest} / ${b.need} XP</span></div>${got ? `<span class="pet-got">${got}</span>` : ''}</div></div>`;
}
// v1.80 : boss du mois. g.boss = { k: 'AAAA-MM', hp } (PV fixés à son arrivée), g.bossWon = { k: date } ; chaque séance finie avec
// un compagnon le frappe (w.bk = mois, w.bd = dégâts) : supprimer la séance lui rend ses PV, mais un boss vaincu le reste.
const monthEnd = (d = new Date()) => +new Date(d.getFullYear(), d.getMonth() + 1, 1);
const bossNextT = () => t('bossNext', dStr(monthEnd(), { day: 'numeric', month: 'long' }).replace(/^1 /, S.settings.lang === 'en' ? '1 ' : S.settings.lang === 'it' ? '1º ' : '1er '));
const bossDays = () => Math.ceil((monthEnd() - Date.now()) / 864e5);
function bossNow() {
  if (!gameReady()) return null;
  const g = S.game, k = dayKey(Date.now()).slice(0, 7);
  if (g.boss?.k !== k) {
    const now = Date.now(), first = Math.min(now, ...S.workouts.map(w => w.start)), weeks = Math.min(28, (now - first) / 864e5) / 7;
    const pace = weeks < 2 ? 3 : S.workouts.filter(w => w.start > now - 28 * 864e5).length / weeks; // moins de 2 semaines d'historique : 3 par semaine
    g.boss = { k, hp: AV.bossHp(pace, (monthEnd() - now) / 864e5) }; save();
  }
  const hits = S.workouts.filter(w => w.bk === k), won = !!g.bossWon?.[k], hp = g.boss.hp;
  return { ...AV.BOSSES[+k.slice(5) - 1], k, hp, hits, won, left: won ? 0 : Math.max(0, hp - hits.reduce((a, w) => a + (+w.bd || 0), 0)) };
}
const bossPv = b => t('bossPv', nf(b.left, 0), nf(b.hp, 0));
const bossBar = (b, from) => `<div class="boss-bar"><div style="width:${100 * b.left / b.hp}%${from != null ? `;--from:${100 * from / b.hp}%` : ''}"${from != null ? ' class="hit"' : ''}></div></div>`;
// Fin de séance : le coup porté au boss (a = état avant la séance), coffre en or s'il tombe
function bossAfter(rec, a, crit) {
  const g = S.game, b = bossNow(), nm = esc(L(b.name));
  const ko = b.left <= 0; if (ko) { (g.bossWon ||= {})[b.k] = Date.now(); addBox('g'); }
  return `<div class="boss-hit${ko ? ' ko' : ''}"><span class="boss-pic">${AV.bossHtml(b.id, ko ? 150 : 84, ko ? 'fall' : 'shake')}</span><div class="boss-main"><b>${ko ? t('bossKo', nm) : t('bossHit', esc(petName(rec.pet)), nf(rec.bd, 0))}</b>${bossBar(b, a.left)}<span>${ko ? `${AV.itemHtml(AV.CHEST.g.img, 'rw-ic')} ${t('bossLoot')}` : `${bossPv(b)}${crit ? ' · ' + t('bossCrit') : ''}`}</span></div></div>`;
}
function bossCard() {
  const b = bossNow();
  return `<button class="boss-card${b.won ? ' won' : ''}" data-a="bossOpen"><span class="boss-pic">${AV.bossHtml(b.id, 92)}</span><span class="boss-main"><small>${t('bossTitle')} · ${b.won ? t('bossWon') : tn('bossLeft', bossDays())}</small><b>${esc(L(b.name))}</b>${b.won ? `<span>${bossNextT()}</span>` : bossBar(b) + `<span>${petId() ? bossPv(b) : t('bossNoPet')}</span>`}</span>${ic.chev}</button>`;
}
function bossSheet() {
  const b = bossNow(), id = petId(), form = id ? petLv(id).form : 0, dmg = AV.BOSS_DMG[form], won = new Set(Object.keys(S.game.bossWon || {}).map(k => +k.slice(5) - 1)), cur = +b.k.slice(5) - 1;
  const fight = id && !b.won ? `<span class="boss-foe">${AV.dinoHtml(id, 1.1, '', form)}</span>` : '';
  const state = b.won ? bossNextT() : id ? tn('bossNeed', Math.ceil(b.left / dmg), esc(petName(id)), dmg) : t('bossNoPet');
  const hits = [...b.hits].reverse().map(w => row({ title: esc(w.name), sub: `${dStr(w.start)}${AV.DINO[w.pet] ? ' · ' + esc(petName(w.pet)) : ''}`, right: `−${nf(w.bd, 0)}` })).join('');
  const all = AV.BOSSES.map((x, i) => `<div class="it-card${won.has(i) || i === cur ? '' : ' locked'}"><span class="it-prev">${AV.bossHtml(x.id, 74, won.has(i) || i === cur ? '' : 'shadow')}</span><b>${won.has(i) || i === cur ? esc(L(x.name)) : '???'}</b><span class="it-rar">${dStr(+new Date(2024, i, 1), { month: 'long' })}</span>${won.has(i) ? `<span class="it-tag on">${t('bossWon')}</span>` : ''}</div>`).join('');
  return sheetHead('', '', doneBtn()) + `<div class="sheet-body"><div class="av-up"><div class="boss-duel">${fight}${AV.bossHtml(b.id, fight ? 178 : 220, b.won ? 'beaten' : '')}</div><p class="qz-step">${t('bossTitle')} · ${b.won ? t('bossWon') : tn('bossLeft', bossDays())}</p><h2 class="qz-q">${esc(L(b.name))}</h2><p class="qz-sub">${esc(L(b.sub))}</p><div class="boss-big">${bossBar(b)}<span class="mono">${bossPv(b)}</span></div></div><p class="foot center">${state}</p>`
    + sec(t('bossRules')) + `<div class="group">${row({ title: t('bossR1'), right: `−${AV.BOSS_DMG[0]}` })}${row({ title: t('bossR2'), right: `−${AV.BOSS_DMG[1]}` })}${row({ title: t('bossR3'), right: `−${AV.BOSS_DMG[2]}` })}${row({ title: t('bossR4'), right: `−${AV.BOSS_CRIT}` })}${row({ title: t('bossR5'), right: `<span class="rw ch box-g">${AV.itemHtml(AV.CHEST.g.img, 'rw-ic')}</span>` })}</div><p class="foot">${t('bossFoot')}</p>`
    + (hits ? sec(t('bossHits')) + `<div class="group">${hits}</div>` : '') + sec(t('bossAll', won.size, AV.BOSSES.length)) + `<div class="it-grid">${all}</div></div>`;
}
A.bossOpen = () => { haptic(); openSheet(bossSheet, { cls: 'av-sheet' }); };
const boxN = () => { const b = S.game?.box || {}; return (b.w || 0) + (b.s || 0) + (b.g || 0); };
const addBox = (type, n = 1) => { if (type) S.game.box[type] = (S.game.box[type] || 0) + n; };
const avSex = () => S.game?.sex === 'f' ? 'f' : 'm';
function prCount(since = 0) {
  const best = {}; let n = 0;
  [...S.workouts].sort((a, b) => a.start - b.start).forEach(w => w.exercises.forEach(e => {
    if (noRecords(e.exId)) return;
    const v = E.bestE1rm(E.workSets(e)); if (!(v > 0)) return;
    if (best[e.exId] > 0 && v > best[e.exId] + 0.01 && w.start >= since) n++;
    best[e.exId] = Math.max(best[e.exId] || 0, v);
  }));
  return n;
}
function gameStats() {
  const ws = S.workouts, wk = E.weekStart(Date.now()), cs = w => w.exercises.reduce((a, e) => a + E.countSets(e), 0);
  const days = Object.entries(S.nutri.log || {}).filter(([, l]) => l && l.length);
  const tw = ws.filter(w => E.weekStart(w.start) === wk), g = S.game || {};
  const perWeek = {}; ws.forEach(w => { const k = E.weekStart(w.start); perWeek[k] = (perWeek[k] || 0) + 1; });
  const before = new Set(); ws.filter(w => w.start < wk).forEach(w => w.exercises.forEach(e => before.add(e.exId)));
  const allEx = new Set(); ws.forEach(w => w.exercises.forEach(e => allEx.add(e.exId)));
  const reps = ws.reduce((a, w) => a + w.exercises.reduce((b, e) => b + E.workSets(e).reduce((c, x) => c + (exById(e.exId)?.timed ? 0 : +x.r || 0), 0), 0), 0);
  const tg = S.nutri.targets ? currentTargets() : null;
  const protDays = tg && tg.p ? days.filter(([k, l]) => E.weekStart(keyToTs(k)) === wk && l.reduce((a, x) => a + (+x.p || 0), 0) >= tg.p * 0.95).length : 0;
  const dn = g.dinos || [];
  const today = dayKey(Date.now()), dl = S.nutri.log[today] || [], td = ws.filter(w => dayKey(w.start) === today);
  const day = { sessions: td.length, sets: td.reduce((a, w) => a + cs(w), 0), foods: dl.length,
    prot: tg && tg.p && dl.reduce((a, x) => a + (+x.p || 0), 0) >= tg.p * 0.95 ? 1 : 0,
    water: (S.nutri.water?.[today] || 0) >= waterGoal(today) ? 1 : 0, supps: (S.nutri.mySupps || []).some(id => SUPP[id] && supTook(id, today)) ? 1 : 0 };
  // v1.83 : calculs paresseux (lus seulement si la quête est affichée)
  const memo = {}, lazy = (k, f) => k in memo ? memo[k] : (memo[k] = f());
  const wetDays = () => lazy('wet', () => { const tr = new Set(ws.map(w => dayKey(w.start))); return Object.entries(S.nutri.water || {}).filter(([k, ml]) => ml > 0 && ml >= waterGoal(k, tr.has(k))).map(([k]) => k); });
  const inWk = k => E.weekStart(keyToTs(k)) === wk, cl = (S.checklist || []).filter(x => x.done), wkDays = Array.from({ length: 7 }, (_, i) => dayKey(wk + i * 864e5 + 432e5));
  return {
    bosses: new Set(Object.keys(g.bossWon || {}).map(k => k.slice(5))).size, checks: cl.length, get waterDays() { return wetDays().length; },
    workouts: ws.length, sets: ws.reduce((a, w) => a + cs(w), 0), kg: ws.reduce((a, w) => a + E.volume(w), 0), prs: prCount(), weeks: E.weekStreak(ws), nutriDays: days.length,
    reps, exN: allEx.size, bestWeek: Math.max(0, ...Object.values(perWeek)), bodyN: S.body.length,
    day, feats: g.featN || 0, pullFeats: g.pullN || 0, dinos: dn.filter(id => id !== 'gold').length, dinoAll: dn.length, evo: dn.reduce((a, id) => a + petLv(id).form, 0), babies: AV.BABIES.filter(id => dn.includes(id)).length,
    has: { program: S.programs.length > 0, gear: gearSet(), macros: !!S.nutri.targets, supps: !!S.suppA, body: S.body.length > 0, photo: PHOTOS.length > 0, food: days.length > 0,
      water: S.settings.water !== false, check: (S.checklist || []).length > cl.length, prio: myPrio().length > 0, boss: !!petId() && !g.bossWon?.[today.slice(0, 7)],
      mySupps: (S.nutri.mySupps || []).length > 0, scan: Object.keys(S.nutri.scanned || {}).length > 0, fromProg: ws.some(w => w.programId), named: !!g.name },
    wk: { sessions: tw.length, sets: tw.reduce((a, w) => a + cs(w), 0), ring: weekData().pct, nutri: days.filter(([k]) => E.weekStart(keyToTs(k)) === wk).length,
      prs: prCount(wk), newEx: tw.some(w => w.exercises.some(e => !before.has(e.exId))) ? 1 : 0, prot: protDays, body: S.body.some(b => (b.ts || b.date || 0) >= wk) ? 1 : 0,
      exN: new Set(tw.flatMap(w => w.exercises.filter(e => E.countSets(e)).map(e => e.exId))).size, check: cl.filter(x => x.done >= wk).length,
      boss: Object.values(g.bossWon || {}).some(d => d >= wk) ? 2 : tw.filter(w => w.bd).length,
      get prio() { return lazy('prio', () => { const v = E.muscleVolume(ws, exById, wk).w; return Math.max(0, ...myPrio().map(k => v[PRIO[k].main] || 0)); }); },
      get water() { return wetDays().filter(inWk).length; },
      get supps() { return wkDays.filter(k => (S.nutri.mySupps || []).some(id => SUPP[id] && supTook(id, k))).length; },
      // même seuil que les jauges vertes : 90 % du besoin ; le sel (maximum) n'est pas compté
      get micro() { return lazy('micro', () => { const nd = microNeed().v; return Math.max(0, ...wkDays.filter(k => S.nutri.log[k]?.length).map(k => { const v = withSupps(MC.dayMicros(S.nutri.log[k]), k).v; return MC.NUTR.filter(n => !n.max && nd[n.k] > 0 && v[n.k] >= 0.9 * nd[n.k]).length; })); }); } },
  };
}
const curWeek = () => E.weekStart(Date.now());
// Tirage du jour : stable toute la journée, différent le lendemain
const dayHash = s => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const dayPicks = st => { const k = dayKey(Date.now()); return AV.QUESTS.filter(q => q.grp === 'day' && (!q.show || q.show(st))).sort((a, b) => dayHash(k + a.id) - dayHash(k + b.id)).slice(0, 3); };
// v1.83 : bonus de la semaine = les 3 quêtes de séances + 4 tirées, gardées jusqu'au lundi (g.wkPick) ; celles de la semaine d'avant passent en dernier
const wkHash = s => { let h = dayHash(s); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; };
function weekPicks(st) {
  const g = S.game, ws = curWeek();
  // La semaine de la mise à jour garde l'ancienne liste (rien de déjà réussi ne disparaît). Ici et pas dans gameFix : le 1er affichage passe avant.
  g.wkFrom ??= S.workouts.length || g.wk?.ws === ws ? ws : 0;
  if (g.wkPick?.ws !== ws) {
    const old = g.wkPick?.ids || [], ok = AV.QUESTS.filter(q => q.grp === 'week' && (!q.show || q.show(st))).map(q => q.id);
    const pool = ok.filter(id => !AV.WEEK_FIX.includes(id)).sort((a, b) => old.includes(a) - old.includes(b) || wkHash(dayKey(ws) + a) - wkHash(dayKey(ws) + b));
    g.wkPick = { ws, ids: g.wkFrom === ws ? ok.filter(id => !AV.WEEK_NEW.includes(id)) : [...AV.WEEK_FIX, ...pool.slice(0, AV.WEEK_N)] }; save();
  }
  return g.wkPick.ids;
}
const qClaimed = q => q.grp === 'day' ? S.game.dq?.d === dayKey(Date.now()) && S.game.dq.ids.includes(q.id) : q.grp === 'week' ? S.game.wk.ws === curWeek() && S.game.wk.ids.includes(q.id) : !!S.game.claimed[q.id];
const qVal = (q, st) => Math.min(q.goal, Math.floor(q.get(st) || 0));
const hatchable = (st = gameStats()) => AV.DINOS.filter(d => !S.game.dinos.includes(d.id) && d.get(st) >= d.goal);
const qShown = (q, st) => q.grp === 'day' ? dayPicks(st).includes(q) : q.grp === 'week' ? weekPicks(st).includes(q.id) : !q.show || q.show(st);
function claimable(st = gameStats()) { syncFeats(); return AV.QUESTS.filter(q => qShown(q, st) && !qClaimed(q) && q.get(st) >= q.goal).length + featList().filter(f => f.done).length + hatchable(st).length; }
const totalXp = () => (S.game?.xp || 0) + 25 * S.workouts.length;
const avLvl = () => AV.levelOf(totalXp()).lvl;
const avOpen = id => AV.unlocked(avLvl(), id);

// ---- Exploits : un cran au-dessus de son propre record, figé à la création ----
const PULLS = ['pull_up', 'chin_up', 'pull_up_neutral', 'pull_up_wide', 'pull_up_weighted', 'chin_up_weighted'];
const BW_FIRST = { pull_up: 1, chin_up: 1, push_up: 10, dips: 5 };
const isRepsOnly = id => !needW(id) && !exById(id)?.timed;
function featBest(exId) { // poids du corps : max de reps en une série ; sinon meilleure série en 1RM estimé
  let b = null; const reps = isRepsOnly(exId);
  for (const w of S.workouts) for (const e of w.exercises) if (e.exId === exId) for (const s of E.workSets(e)) {
    const v = reps ? +s.r : (+s.w > 0 ? E.epley(s.w, s.r) || 0 : 0);
    if (v > 0 && (!b || v > b.v)) b = { w: +s.w || 0, r: +s.r, v };
  }
  return b;
}
function featTarget(exId) {
  const b = featBest(exId);
  if (isRepsOnly(exId)) return { w: 0, r: b ? b.r + (b.r < 5 ? 1 : b.r < 15 ? 2 : 3) : (BW_FIRST[exId] || 5) };
  if (!b) return null;
  if (b.r < 10) return { w: b.w, r: b.r + 1 };
  const step = exById(exId).equipment === 'barbell' ? 2.5 : 2;
  return { w: E.roundTo(b.w + step, step === 2.5 ? 2.5 : 1), r: Math.max(5, b.r - 3) };
}
function featPicks() { // 3 exercices avec charge les plus faits ces 2 derniers mois + 1 au poids du corps (tractions si possible)
  const cnt = {}, since = Date.now() - 60 * 864e5;
  S.workouts.filter(w => w.start >= since).forEach(w => w.exercises.forEach(e => { if (exById(e.exId) && !noRecords(e.exId)) cnt[e.exId] = (cnt[e.exId] || 0) + 1; }));
  const ids = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
  const out = ids.filter(id => !isRepsOnly(id) && featBest(id)).slice(0, 3);
  const bw = ids.find(id => isRepsOnly(id) && exById(id).category === 'compound') || ids.find(id => PULLS.includes(id));
  if (bw) out.push(bw); else if (S.workouts.length && canDo(exById('pull_up'))) out.push('pull_up');
  return out;
}
function syncFeats() {
  const g = S.game; if (!g) return;
  for (const id of featPicks()) if (!g.feats[id]) { const tg = featTarget(id); if (tg) g.feats[id] = { ...tg, t: Date.now() }; }
}
function featHit(id, f) {
  const reps = isRepsOnly(id);
  return S.workouts.some(w => (w.end || w.start) >= f.t && w.exercises.some(e => e.exId === id && E.workSets(e).some(s => +s.r >= f.r && (reps || +s.w >= f.w))));
}
const featList = () => featPicks().filter(id => S.game.feats[id]).map(id => ({ id, ...S.game.feats[id], done: featHit(id, S.game.feats[id]) }));
const featLabel = f => f.w ? t('featW', f.r, nf(f.w)) : f.r === 1 ? t('featBw1') : t('featBw', f.r);
function featRow(f) {
  const b = featBest(f.id), best = b ? (b.w && !isRepsOnly(f.id) ? `${b.r} × ${kw(b.w)}` : tn('nReps', b.r)) : '';
  return `<div class="row quest feat${f.done ? ' ready' : ''}"><div class="row-main"><div class="row-title">${esc(exName(f.id))}</div><div class="feat-goal">${featLabel(f)}</div><div class="row-sub">${b ? t('featBest', best) : t('featNever')}</div><div class="q-rw"><span class="rw">${ic.claw}60</span><span class="rw">50 XP</span><span class="rw ch box-w">${AV.itemHtml('chest_w', 'rw-ic')}</span></div></div>${f.done ? `<button class="q-claim" data-a="avFeat" data-id="${f.id}">${t('avClaim')}</button>` : ''}</div>`;
}

// Passage de niveau : 50 griffes par niveau, un coffre tous les 5 niveaux, et parfois un débloquage
function checkLevel() {
  const { lvl } = AV.levelOf(totalXp()), g = S.game;
  if (lvl <= g.lvlSeen) return;
  const from = g.lvlSeen, got = { w: 0, s: 0, g: 0 };
  // Coffre à chaque niveau pair (bois), argent tous les 5 niveaux, or tous les 10
  for (let l = from + 1; l <= lvl; l++) { const k = l % 10 === 0 ? 'g' : l % 5 === 0 ? 's' : l % 2 === 0 ? 'w' : ''; if (k) got[k]++; }
  const un = AV.UNLOCKS.filter(u => u.lvl > from && u.lvl <= lvl);
  g.coins += 50 * (lvl - from); Object.entries(got).forEach(([k, n]) => addBox(k, n)); g.lvlSeen = lvl; save();
  const chTxt = Object.entries(got).filter(([, n]) => n).map(([k, n]) => `${n} × ${L(AV.CHEST[k].name).toLowerCase()}`).join(', ');
  openSheet(() => sheetHead('', '', doneBtn()) + `<div class="sheet-body"><div class="av-up"><div class="av-solo cheer">${AV.heroHtml(avStage(), g.eq, 1.6, { aura: avOpen('aura'), sex: avSex() })}</div><p class="qz-step">${t('avLevelUp')}</p><h2 class="qz-q big">${t('avLvl', lvl)}</h2><p class="qz-sub">${t('avLevelGift', 50 * (lvl - from))}${chTxt ? ' ' + t('avLevelBox', chTxt) : ''}</p>${un.map(u => `<p class="av-unl">${ic.check}${t('avUnlocked', esc(L(u.name)))}</p>`).join('')}</div></div>`, { cls: 'av-sheet' });
}
const avStage = () => AV.stageOf(S.workouts.length);
// v1.26 : rotation 360° de l'avatar sur 8 directions (glisser le doigt sur la scène, ou bouton = un tour complet)
let avDir = 0;
const avScene = (o = {}) => AV.sceneHtml(S.game, avStage(), { aura: avOpen('aura'), dir: avDir, turn: true, petForm: S.game.pet ? petLv(S.game.pet).form : 0, ...o });
let avPickSex = ''; // vide : suit le choix de la bienvenue
let avSeg = 'quests', avSlot = 'head';
function vAvatar() {
  let h = titleBar(t('tabAvatar'));
  if (!gameReady()) {
    const opt = k => `<button class="av-sex${(avPickSex || mySex()) === k ? ' on' : ''}" data-a="avPickSex" data-k="${k}" aria-pressed="${(avPickSex || mySex()) === k}"><span class="av-sex-row">${[0, 2, 4].map(i => AV.heroHtml(i, {}, 0.62, { sex: k })).join('')}</span><b>${t(k === 'f' ? 'avSexF' : 'avSexM')}</b><span class="check${(avPickSex || mySex()) === k ? ' on' : ''}">${ic.check}</span></button>`;
    h += `<div class="av-intro"><div class="av-egg">${AV.itemHtml('egg', 'wob')}</div><h2 class="qz-q">${t('avIntroQ')}</h2><p class="qz-sub">${t('avIntroSub')}</p><p class="qz-step">${t('avChooseSex')}</p><div class="av-sexes">${opt('m')}${opt('f')}</div><div class="av-intro-row">${AV.dinoHtml('raptor', 0.8)}${AV.dinoHtml('braptor', 0.8)}${AV.dinoHtml('mraptor', 0.8)}</div><div class="pad top"><button class="btn-primary" data-a="avStart">${t('avStart')}</button></div><p class="foot center">${t('avIntroFoot')}</p></div>`;
    return h;
  }
  syncFeats();
  const g = S.game, st = gameStats(), stage = avStage(), lv = AV.levelOf(totalXp()), next = AV.STAGES[stage + 1];
  h += `<section class="av-top"><div class="av-pills"><span class="gpill acc">${ic.claw}<b>${nf(g.coins, 0)}</b></span><span class="av-pills-r">${g.pep ? `<button class="gpill pep" data-a="avPepInfo">${AV.itemHtml('it_pep', 'pill-ic')}<b>${g.pep}</b></button>` : ''}<button class="gpill" data-a="avSeg" data-k="chests">${ic.chest}<b>${boxN()}</b></button></span></div>`;
  h += `<div class="av-stage-w"><button class="av-stage" data-a="avCheer" aria-label="${t('avCheerLbl')}">${avScene()}</button><button class="av-turn glass" data-a="avTurn" aria-label="${t('avTurn')}">${ic.turn}<span>${t('avTurn')}</span></button></div><div class="av-bubble" id="avBubble" hidden></div>`;
  h += `<div class="av-id"><button class="av-name" data-a="avRename">${esc(g.name || t('avHeroName'))}${ic.edit}</button><span>${esc(L(AV.stageName(stage, g.sex)))} · ${t('avLvl', lv.lvl)}</span>${titleChip(st)}</div>`;
  h += `<div class="av-xp"><div class="mbar-track"><div class="mbar-fill kc" style="width:${Math.round(100 * lv.rest / lv.need)}%"></div></div><span class="mono">${lv.rest} / ${lv.need} XP</span></div>${petId() ? petLine(g.pet) : ''}</section>${bossCard()}`;
  // Parcours : les 5 formes
  h += `<div class="av-path">${AV.STAGES.map((x, i) => `<div class="av-step${i === stage ? ' on' : i < stage ? ' done' : ''}"><span class="av-step-fig">${AV.heroHtml(i, {}, 0.62, { sex: g.sex })}</span><b>${esc(L(AV.stageName(i, g.sex)))}</b><span>${x.n ? tn('avNSess', x.n) : t('avFromStart')}</span></div>`).join('')}</div>`;
  h += `<p class="foot center">${next ? tn('avNext', next.n - st.workouts, esc(L(AV.stageName(stage + 1, g.sex)))) : t('avMax')}</p>`;
  const nq = AV.QUESTS.filter(q => qShown(q, st) && !qClaimed(q) && q.get(st) >= q.goal).length + featList().filter(f => f.done).length, nh = hatchable(st).length;
  h += `<div class="pad"><div class="seg">${[['quests', t('avQuests') + (nq ? ` (${nq})` : '')], ['dinos', t('avDinos') + (nh ? ` (${nh})` : '')], ['wardrobe', t('avWardrobe')], ['chests', t('avChests') + (boxN() ? ` (${boxN()})` : '')]].map(([k, l]) => `<button class="${avSeg === k ? 'on' : ''}" data-a="avSeg" data-k="${k}">${l}</button>`).join('')}</div></div>`;
  if (avSeg === 'quests') h += avQuests(st);
  else if (avSeg === 'dinos') h += avDinos(st);
  else if (avSeg === 'wardrobe') h += avWardrobe();
  else h += avChests();
  return h;
}
// v1.65 : titre choisi sous le nom de l'avatar
const RANKS = ['', 'rkBronze', 'rkSilver', 'rkGold'];
function titleChip(st) {
  const x = AV.TITLES.find(v => v.id === S.game.title), r = x ? AV.titleRank(x, st) : 0;
  return `<button class="av-title rk${r}" data-a="avTitles">${r ? esc(L(x.name)) + ' · ' + t(RANKS[r]) : t('ttChoose')}</button>`;
}
function titlesHtml() {
  const st = gameStats();
  const rows = AV.TITLES.map(x => {
    const r = AV.titleRank(x, st), next = x.tiers[r], on = S.game.title === x.id && r > 0;
    const v = Math.floor(x.get(st) || 0), num = n => x.id === 'kg' ? kw(n, 0) : nf(n, 0);
    const goal = next ? `${num(Math.min(v, next))} / ${num(next)} ${esc(L(x.how))}` : `${num(v)} ${esc(L(x.how))}`;
    const bar = next ? `<div class="q-bar"><div class="mbar-track"><div class="mbar-fill kc" style="width:${Math.round(100 * v / next)}%"></div></div></div>` : '';
    return `<div class="row tt${r ? ' go' : ''}"${r ? ` data-a="avTitle" data-id="${x.id}" role="button" tabindex="0" aria-pressed="${on}"` : ''}><div class="row-main"><div class="row-title">${esc(L(x.name))}${r ? ` <span class="tt-rank rk${r}">${t(RANKS[r])}</span>` : ''}</div><div class="row-sub wrap">${goal}</div>${bar}</div>${on ? `<span class="q-ok">${ic.check}</span>` : ''}</div>`;
  }).join('');
  return sheetHead(t('ttTitle'), '', doneBtn()) + `<div class="sheet-body"><div class="group top">${rows}</div><p class="foot">${t('ttFoot')}</p></div>`;
}
A.avTitles = () => openSheet(titlesHtml);
A.avTitle = d => { S.game.title = S.game.title === d.id ? '' : d.id; save(); haptic(); refreshSheet(); render(); };
function questRow(q, st) {
  const v = qVal(q, st), done = v >= q.goal, cl = qClaimed(q);
  const rw = `<span class="rw">${ic.claw}${q.c}</span><span class="rw">${q.x} XP</span>${q.ch ? `<span class="rw ch box-${q.ch}">${AV.itemHtml(AV.CHEST[q.ch].img, 'rw-ic')}</span>` : ''}${q.bg ? `<span class="rw bgrw"><img class="rw-bg" src="img/av/${q.bg}.png" alt="">${esc(L(AV.ITEM[q.bg].name))}</span>` : ''}`;
  const go = !done && !cl; // v1.22 : une quête pas finie mène à l'endroit où on la fait
  return `<div class="row quest${done && !cl ? ' ready' : ''}${cl ? ' claimed' : ''}${go ? ' go' : ''}"${go ? ` data-a="questGo" data-id="${q.id}" role="button" tabindex="0"` : ''}><div class="row-main"><div class="row-title">${esc(L(q.name))}</div><div class="q-bar"><div class="mbar-track"><div class="mbar-fill kc" style="width:${Math.round(100 * v / q.goal)}%"></div></div><span class="mono">${nf(v, 0)}/${nf(q.goal, 0)}</span></div><div class="q-rw">${rw}</div></div>${cl ? `<span class="q-ok">${ic.check}</span>` : done ? `<button class="q-claim" data-a="avClaim" data-id="${q.id}">${t('avClaim')}</button>` : `<span class="chev">${ic.chev}</span>`}</div>`;
}
// v1.22 : toucher une quête emmène là où elle se fait (onglet + feuille à ouvrir)
function questTab(k, then) {
  closeAll(); tab = k; render(); window.scrollTo(0, 0);
  if (then) setTimeout(then, 280);
}
A.questGo = d => {
  const k = String(d.id || '').replace(/_\d+$/, ''); haptic();
  const W = () => questTab('workout');
  ({
    st_program: () => questTab('workout', () => A.progCreate()),
    st_gear: () => questTab('workout', () => A.gearOpen()),
    st_macros: () => questTab('nutrition', () => A.openCalc()),
    st_food: () => questTab('nutrition', () => A.addFood()), q_food: () => questTab('nutrition', () => A.addFood()),
    w_food: () => questTab('nutrition', () => A.addFood()), w_prot: () => questTab('nutrition', () => A.addFood()),
    st_scan: () => questTab('nutrition', () => { A.addFood(); setTimeout(() => A.scanOpen(), 350); }),
    st_supps: () => questTab('nutrition', () => A.suppQuiz()),
    st_body: () => { progSeg = 'body'; questTab('progress', () => A.addBody()); },
    q_body: () => { progSeg = 'body'; questTab('progress', () => A.addBody()); },
    w_body: () => { progSeg = 'body'; questTab('progress', () => A.addBody()); },
    st_photo: () => { progSeg = 'body'; questTab('progress', () => A.openPhotos()); },
    w_ring50: () => { progSeg = 'week'; wkView = 'sets'; questTab('progress'); }, w_ring100: () => { progSeg = 'week'; wkView = 'sets'; questTab('progress'); },
    st_name: () => A.avRename(),
    d_food: () => questTab('nutrition', () => A.addFood()), d_prot: () => questTab('nutrition', () => A.addFood()),
    d_water: () => questTab('nutrition'), d_supps: () => questTab('nutrition'),
    q_boss: () => A.bossOpen(), w_boss: () => A.bossOpen(),
    q_water: () => questTab('nutrition'), w_water: () => questTab('nutrition'), w_supps: () => questTab('nutrition'), w_micro: () => questTab('nutrition', () => A.addFood()),
    q_check: () => { progSeg = 'records'; questTab('progress', () => A.clOpen()); }, w_check: () => { progSeg = 'records'; questTab('progress', () => A.clOpen()); },
    q_dino: () => { avSeg = 'dinos'; render(); window.scrollTo(0, 0); }, q_evo: () => { avSeg = 'dinos'; render(); window.scrollTo(0, 0); },
  }[k] || W)();
};
function avQuests(st) {
  const Qs = AV.QUESTS.filter(q => qShown(q, st)), week = Qs.filter(q => q.grp === 'week'), start = Qs.filter(q => q.grp === 'start' && !qClaimed(q));
  const series = {}; Qs.filter(q => q.grp === 'long').forEach(q => { const k = q.id.replace(/_\d+$/, ''); (series[k] ||= []).push(q); });
  const long = Object.values(series).map(l => l.find(q => !qClaimed(q))).filter(Boolean).sort((a, b) => (qVal(b, st) >= b.goal) - (qVal(a, st) >= a.goal) || qVal(b, st) / b.goal - qVal(a, st) / a.goal);
  const fl = featList().sort((a, b) => b.done - a.done);
  let h = '';
  if (hatchable(st).length) h += `<button class="av-ready" data-a="avSeg" data-k="dinos">${AV.itemHtml('egg', 'wob')}<b>${t('avHatchReady')}</b>${ic.chev}</button>`;
  h += sec(t('avFeats')) + (fl.length ? `<div class="group">${fl.map(featRow).join('')}</div><p class="foot">${t('avFeatsFoot')}</p>` : `<p class="foot top0">${t('avFeatsNone')}</p>`);
  h += sec(t('avDayQ')) + `<p class="foot top0">${t('avDayFoot')}</p><div class="group top">${Qs.filter(q => q.grp === 'day').map(q => questRow(q, st)).join('')}</div>`;
  h += sec(t('avWeekQ')) + `<p class="foot top0">${t('avWeekFoot')}</p><div class="group top">${week.map(q => questRow(q, st)).join('')}</div>`;
  if (start.length) h += sec(t('avStartQ')) + `<div class="group">${start.map(q => questRow(q, st)).join('')}</div>`;
  h += sec(t('avLongQ')) + `<div class="group">${long.map(q => questRow(q, st)).join('')}</div>`;
  const done = Object.keys(S.game.claimed).length;
  return h + `<p class="foot">${tn('avDoneN', done)} ${t('avQuestFoot')}</p>`;
}
const petLine = id => { const l = petLv(id); return `<button class="pet-line" data-a="avDino" data-id="${id}"><span class="pet-line-pic">${AV.dinoHtml(id, 0.45, '', l.form)}</span><span class="pet-line-main"><span class="pet-line-t"><b>${esc(petName(id))}</b> · ${t('avLvl', l.lvl)}</span>${petBar(l)}</span>${ic.chev}</button>`; };
// Fiche d'un dino gagné : niveau, 3 formes, séances ensemble, compagnon ou non
function petSheet(id) {
  const x = AV.DINO[id], g = S.game, l = petLv(id), n = petSess(id).length, on = g.pet === id, nx = AV.DINO_FORMS[l.form + 1];
  const forms = AV.DINO_FORMS.map((f, i) => `<div class="pet-form${i === l.form ? ' on' : ''}"><span class="pet-form-pic">${AV.dinoHtml(id, 0.8, i > l.form ? 'shadow' : '', i)}</span><b>${esc(L(f.name))}</b><span>${t('avLvlLock', f.lvl)}</span></div>`).join('');
  return sheetHead('', '', doneBtn()) + `<div class="sheet-body"><div class="av-up"><div class="hatch pet-big" style="--rar:${AV.RAR_COL[x.rar]}">${AV.dinoHtml(id, 2.1, '', l.form)}</div><p class="qz-step" style="color:${AV.RAR_COL[x.rar]}">${t('rar_' + x.rar)}</p><h2 class="qz-q pet-nm"><button class="av-name" data-a="petRename" data-id="${id}" aria-label="${esc(t('petNameQ') + ' : ' + petName(id))}">${esc(petName(id))}${ic.edit}</button></h2><p class="qz-sub">${g.petNm?.[id] ? esc(L(x.name)) + ' · ' : ''}${esc(L(AV.DINO_FORMS[l.form].name))} · ${t('avLvl', l.lvl)}</p><div class="av-xp pet-xp">${petBar(l)}<span class="mono">${l.rest} / ${l.need} XP</span></div></div><div class="pet-forms">${forms}</div><p class="foot center">${n ? tn('petSess', n) : t('petSess0')} ${nx ? tn('petNext', Math.ceil((AV.dinoXpAt(nx.lvl) - AV.dinoXpAt(l.lvl) - l.rest) / 25), nx.lvl) : t('petMax')}</p><div class="pad top"><button class="${on ? 'btn-tinted' : 'btn-primary'}" data-a="petPick" data-id="${id}">${t(on ? 'petOff' : 'petPick')}</button></div></div>`;
}
A.petPick = d => {
  const g = S.game; if (!g.dinos.includes(d.id)) return;
  const on = g.pet === d.id; g.pet = on ? '' : d.id; save(); haptic(); closeSheet(); render();
  if (!on) toast(t('petPicked', petName(d.id)));
};
A.petRename = async d => {
  const g = S.game; if (!g.dinos.includes(d.id)) return;
  const v = await askText(t('petNameQ'), { value: g.petNm?.[d.id] || '', placeholder: L(AV.DINO[d.id].name), msg: t('petNameMsg') }); if (v == null) return;
  g.petNm ||= {}; const n = [...v].slice(0, 20).join('').trim();
  if (n) g.petNm[d.id] = n; else delete g.petNm[d.id];
  save(); haptic(); refreshSheet(); render();
};
function avDinos(st) {
  const g = S.game;
  let h = sec(t('avDinoN', g.dinos.length, AV.DINOS.length)) + `<div class="dino-grid">`;
  h += AV.DINOS.map(d => {
    const own = g.dinos.includes(d.id), ready = !own && d.get(st) >= d.goal, v = Math.min(d.goal, Math.floor(d.get(st) || 0));
    const l = own && petLv(d.id), pic = own ? AV.dinoHtml(d.id, 1, '', l.form) : ready ? AV.itemHtml('egg', 'wob') : AV.dinoHtml(d.id, 1, 'shadow');
    const foot = own ? `<div class="q-bar">${petBar(l)}<span>${t('avLvlLock', l.lvl)}</span></div>${g.pet === d.id ? `<span class="it-tag on">${t('avPet')}</span>` : ''}` : ready ? `<span class="btn-mini">${t('avHatch')}</span>` : `<div class="q-bar"><div class="mbar-track"><div class="mbar-fill kc" style="width:${Math.round(100 * v / d.goal)}%"></div></div></div>`;
    return `<button class="dino-card${own ? ' own' : ''}${ready ? ' ready' : ''}${g.pet === d.id ? ' on' : ''}" style="--rar:${AV.RAR_COL[d.rar]}" data-a="avDino" data-id="${d.id}"><span class="dino-pic">${pic}</span><b>${own ? esc(petName(d.id)) : ready ? esc(L(d.name)) : '???'}</b><span class="it-rar">${t('rar_' + d.rar)}</span>${own ? '' : `<span class="dino-how">${esc(L(d.how))}</span>`}${foot}</button>`;
  }).join('');
  return h + `</div><p class="foot">${t('avDinoFoot')}</p>` + avUnlocks();
}
function avUnlocks() {
  const lv = avLvl();
  return sec(t('avUnlocks')) + `<div class="group">${AV.UNLOCKS.map(u => `<div class="row${lv >= u.lvl ? ' claimed' : ''}"><div class="row-main"><div class="row-title">${esc(L(u.name))}</div></div><span class="${lv >= u.lvl ? 'q-ok' : 'lvl-tag'}">${lv >= u.lvl ? ic.check : t('avLvlLock', u.lvl)}</span></div>`).join('')}</div>`;
}
const SLOT_L = { fit: 'slFit', head: 'slHead', eyes: 'slEyes', neck: 'slNeck', waist: 'slWaist', back: 'slBack', floor: 'slFloor', bg: 'slBg' };
// Verrou d'un objet pas encore à soi : boutique au niveau 2, décors au niveau 3
const itemLock = x => x.chest || x.quest ? 0 : x.slot === 'bg' && !avOpen('bg') ? 3 : !avOpen('shop') ? 2 : 0;
function avWardrobe() {
  const g = S.game;
  let h = `<div class="chips">${AV.SLOTS_AV.map(k => `<button class="chip${avSlot === k ? ' on' : ''}" data-a="avSlot" data-k="${k}">${t(SLOT_L[k])}</button>`).join('')}</div>`;
  const items = AV.ITEMS.filter(x => x.slot === avSlot);
  const card = x => {
    const own = g.owned.includes(x.id), on = g.eq[avSlot] === x.id, lk = !own && itemLock(x), lock = !own && (x.chest || x.quest);
    const tag = on ? `<span class="it-tag on">${t('avWorn')}</span>` : own ? `<span class="it-tag">${t('avOwned')}</span>` : x.quest ? `<span class="it-tag lock">${t('avByQuest')}</span>` : lock ? `<span class="it-tag lock">${ic.chest}${t('avInChest')}</span>` : lk ? `<span class="it-tag lock">${t('avLvlLock', lk)}</span>` : `<span class="it-tag buy">${ic.claw}${x.price}</span>`;
    return `<button class="it-card${on ? ' on' : ''}${lock || lk ? ' locked' : ''}${x.slot === 'bg' ? ' bg' : ''}" style="--rar:${AV.RAR_COL[x.rar]}" data-a="avItem" data-id="${x.id}"><span class="it-prev">${AV.itemHtml(x.id)}</span><b>${esc(L(x.name))}</b><span class="it-rar">${t('rar_' + x.rar)}</span>${tag}</button>`;
  };
  h += `<div class="it-grid">${avSlot !== 'bg' ? `<button class="it-card none${g.eq[avSlot] ? '' : ' on'}" data-a="avItem" data-id=""><span class="it-prev"><span class="qmark">–</span></span><b>${t('avNone')}</b></button>` : ''}${items.map(card).join('')}</div>`;
  return h + `<p class="foot">${t('avShopFoot')}</p>`;
}
function avChests() {
  const g = S.game, pool = AV.ITEMS.filter(x => x.chest), got = pool.filter(x => g.owned.includes(x.id)).length;
  let h = `<div class="chest-list">${AV.CHESTS.map(c => { const n = g.box[c.id] || 0; return `<div class="chest-card box-${c.id}${n ? ' has' : ''}" style="--rar:${AV.RAR_COL[c.rar]}"><div class="chest-ic" id="chestIc-${c.id}">${AV.itemHtml(c.img)}</div><b>${esc(L(c.name))}</b><span class="chest-n">${tn('avChestN', n)}</span><span class="chest-what">${t('avChestWhat_' + c.id)}</span>${n ? `<button class="btn-primary sm" data-a="avOpenChest" data-k="${c.id}">${t('avOpenShort')}</button>` : ''}</div>`; }).join('')}</div>`;
  h += `<p class="foot">${t('avChestHow2')}</p>`;
  h += sec(t('avPepT')) + `<div class="group"><div class="row"><span class="row-ic pep-ic">${AV.itemHtml('it_pep')}</span><div class="row-main"><div class="row-title">${tn('avPepN', g.pep || 0)}</div><div class="row-sub wrap">${t('avPepSub')}</div></div></div></div>`;
  h += sec(t('avCollection', got, pool.length)) + `<div class="it-grid">${pool.map(x => { const own = g.owned.includes(x.id); return `<div class="it-card${own ? '' : ' locked'}${x.slot === 'bg' ? ' bg' : ''}" style="--rar:${AV.RAR_COL[x.rar]}"><span class="it-prev">${own ? AV.itemHtml(x.id) : AV.itemHtml(x.id, 'shadow')}</span><b>${own ? esc(L(x.name)) : '???'}</b><span class="it-rar">${t('rar_' + x.rar)}</span></div>`; }).join('')}</div>`;
  return h;
}
A.avStart = () => { gameInit(avPickSex || mySex()); save(); haptic(); render(); setTimeout(checkLevel, 400); };
A.avPickSex = d => { avPickSex = d.k === 'f' ? 'f' : 'm'; haptic(); render(); };
A.avPepInfo = () => toast(t('avPepSub'));
// Réglages : passer de l'avatar masculin au féminin (ou l'inverse) à tout moment ; la progression ne change pas
A.setAvSex = d => { if (!gameReady()) return; S.game.sex = d.k === 'f' ? 'f' : 'm'; save(); haptic(); refreshSheet(); render(); };
A.avSeg = d => { avSeg = d.k; haptic(); render(); };
A.avSlot = d => { avSlot = d.k; haptic(); render(); chipIntoView('avSlot'); };
A.avRename = async () => { const v = await askText(t('avNameQ'), { value: S.game.name, placeholder: t('avHeroName') }); if (v == null) return; S.game.name = v.slice(0, 20); save(); render(); };
// Rotation : on montre la toile de la direction voulue (les 5 vues sont déjà peintes) ; le décor ne bouge pas
function avSetDir(d) {
  avDir = ((d % AV.DIRS) + AV.DIRS) % AV.DIRS;
  const st = document.querySelector('.av-stage'); if (!st) return;
  const v = AV.dirView(avDir);
  st.querySelectorAll('canvas.wear[data-v]').forEach(c => { c.hidden = +c.dataset.v !== v; });
  st.querySelector('.spin')?.classList.toggle('mir', AV.dirMirror(avDir));
  st.querySelector('.pet')?.classList.toggle('back', [3, 4, 5].includes(avDir));
}
let turning = 0, avSwiped = 0;
// Bouton : un tour complet (8 étapes), il revient de face
A.avTurn = () => {
  if (turning) return;
  haptic(); let n = 0; const d0 = avDir;
  turning = setInterval(() => { n++; avSetDir(d0 + n); if (n >= AV.DIRS) { clearInterval(turning); turning = 0; } }, 85);
};
// Glisser le doigt sur la scène : le perso suit le doigt (une direction tous les 22 px)
document.addEventListener('pointerdown', e => {
  const st = e.target.closest && e.target.closest('.av-stage'); if (!st || turning) return;
  const x0 = e.clientX, y0 = e.clientY, d0 = avDir; let moved = false;
  const mv = ev => { const dx = ev.clientX - x0; if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(ev.clientY - y0)) moved = true; if (!moved) return; const nd = d0 + Math.round(dx / 22); if (nd !== avDir) { avSetDir(nd); if (navigator.vibrate) try { navigator.vibrate(4); } catch {} } };
  const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); if (moved) avSwiped = Date.now(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
});
let cheerT = 0;
A.avCheer = () => {
  if (Date.now() - avSwiped < 400) return; // c'était un glissé, pas un toucher
  const b = $('avBubble'), sc = document.querySelector('.av-stage'); if (!b || !sc) return;
  let c = L(AV.CHEERS[Math.floor(Math.random() * AV.CHEERS.length)]);
  if (avSex() === 'f') c = c.replace('Fier de toi', 'Fière de toi').replace('champion.', 'championne.').replace('Fiero di te', 'Fiera di te').replace('campione.', 'campionessa.');
  b.textContent = c; b.hidden = false;
  sc.classList.remove('cheer'); void sc.offsetWidth; sc.classList.add('cheer'); haptic();
  // v1.25 : le perso gonfle les muscles, petites étoiles autour de lui
  const rig = sc.querySelector('.rig'), box = sc.getBoundingClientRect(), r = rig?.getBoundingClientRect();
  if (r) for (let i = 0; i < 6; i++) {
    const s2 = document.createElement('span'), ang = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
    s2.className = 'av-spark'; s2.style.left = (r.left - box.left + r.width / 2 - 7) + 'px'; s2.style.top = (r.top - box.top + r.height * 0.35) + 'px';
    s2.style.setProperty('--dx', Math.round(Math.cos(ang) * (r.width * 0.7 + 10)) + 'px'); s2.style.setProperty('--dy', Math.round(Math.sin(ang) * (r.height * 0.45)) + 'px');
    s2.style.animationDelay = (i * 40) + 'ms'; sc.appendChild(s2); setTimeout(() => s2.remove(), 1200);
  }
  clearTimeout(cheerT); cheerT = setTimeout(() => { b.hidden = true; }, 2800);
};
A.avClaim = d => {
  const q = AV.QUEST[d.id], st = gameStats(); if (!q || qClaimed(q) || q.get(st) < q.goal) return;
  const g = S.game;
  if (q.grp === 'day') { const k = dayKey(Date.now()); if (g.dq?.d !== k) g.dq = { d: k, ids: [] }; g.dq.ids.push(q.id); }
  else if (q.grp === 'week') { if (g.wk.ws !== curWeek()) g.wk = { ws: curWeek(), ids: [] }; g.wk.ids.push(q.id); } else g.claimed[q.id] = Date.now();
  g.coins += q.c; g.xp += q.x; addBox(q.ch);
  const nbg = q.bg && !g.owned.includes(q.bg); if (nbg) g.owned.push(q.bg); // v1.22 : salle offerte
  save(); haptic();
  toast(t('avGot', q.c, q.x) + (q.ch ? ' · ' + t('avGotChest') : '') + (nbg ? ' · ' + t('avGotBg', L(AV.ITEM[q.bg].name)) : ''));
  render(); checkLevel();
};
A.avFeat = d => {
  const g = S.game, f = g.feats[d.id]; if (!f || !featHit(d.id, f)) return;
  delete g.feats[d.id]; g.featN++; if (PULLS.includes(d.id)) g.pullN++;
  g.coins += 60; g.xp += 50; addBox('w'); syncFeats(); save(); haptic();
  toast(t('avGot', 60, 50) + ' · ' + t('avGotChest')); render(); checkLevel();
};
A.avDino = d => {
  const g = S.game, x = AV.DINO[d.id], st = gameStats();
  if (g.dinos.includes(x.id)) { haptic(); openSheet(() => petSheet(x.id), { cls: 'av-sheet' }); return; } // v1.77 : fiche du dino
  if (x.get(st) < x.goal) { toast(L(x.how)); return; }
  g.dinos.push(x.id); if (!g.pet || g.dinos.length === 1) g.pet = x.id; save(); haptic(); render();
  openSheet(() => sheetHead('', '', doneBtn()) + `<div class="sheet-body"><div class="av-up"><div class="hatch" id="hatchBox" style="--rar:${AV.RAR_COL[x.rar]}">${AV.itemHtml('egg_hatch', 'shake')}</div><p class="qz-step" style="color:${AV.RAR_COL[x.rar]}">${t('rar_' + x.rar)}</p><h2 class="qz-q">${t('avHatched', esc(L(x.name)))}</h2><p class="qz-sub">${t('avHatchedSub')}</p></div></div>`, { cls: 'av-sheet' });
  setTimeout(() => { const b = $('hatchBox'); if (b) { b.innerHTML = AV.dinoHtml(x.id, 2.2, 'reveal'); haptic(); } }, 1100);
};
A.avItem = async d => {
  const g = S.game, x = AV.ITEM[d.id];
  if (!d.id) { delete g.eq[avSlot]; save(); render(); return; }
  if (g.owned.includes(x.id)) { if (g.eq[x.slot] === x.id && x.slot !== 'bg') delete g.eq[x.slot]; else g.eq[x.slot] = x.id; save(); haptic(); render(); return; }
  if (x.chest) { toast(t('avOnlyChest')); return; }
  if (x.quest) { toast(t('avQuestBg', L(AV.QUEST[x.quest].name))); return; }
  const lk = itemLock(x); if (lk) { toast(t('avLockedLvl', lk)); return; }
  if (g.coins < x.price) { toast(t('avNotEnough', x.price - g.coins)); return; }
  const v = await ask(t('avBuyQ', L(x.name)), t('avBuyMsg', x.price, nf(g.coins, 0)), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('avBuy'), value: 1 }]);
  if (!v) return;
  g.coins -= x.price; g.owned.push(x.id); g.eq[x.slot] = x.id; save(); haptic(); toast(t('avBought')); render();
};
A.avOpenChest = d => {
  const g = S.game, type = d.k || 'w'; if (!g.box[type]) return;
  const ic0 = $('chestIc-' + type); if (ic0) { ic0.classList.remove('shake'); void ic0.offsetWidth; ic0.classList.add('shake'); }
  haptic();
  setTimeout(() => {
    const r = AV.openChest(type, g.owned); g.box[type]--;
    g.coins += r.coins; g.pep += r.pep; r.items.forEach(id => g.owned.push(id));
    save(); render();
    const c = AV.CHEST[type], x = r.items[0] && AV.ITEM[r.items[0]];
    const loot = [];
    if (x) loot.push(`<div class="loot-it" style="--rar:${AV.RAR_COL[x.rar]}"><div class="av-loot reveal${x.slot === 'bg' ? ' bg' : ''}">${AV.itemHtml(x.id)}</div><span class="it-rar" style="color:${AV.RAR_COL[x.rar]}">${t('rar_' + x.rar)}</span><b>${esc(L(x.name))}</b></div>`);
    if (r.pep) loot.push(`<div class="loot-it"><div class="av-loot reveal">${AV.itemHtml('it_pep')}</div><b>${tn('avPepGot', r.pep)}</b></div>`);
    if (r.coins) loot.push(`<div class="loot-it"><div class="av-loot reveal coins">${ic.claw}</div><b>${t('avCoinsGot', r.coins)}</b></div>`);
    openSheet(() => sheetHead('', '', doneBtn()) + `<div class="sheet-body"><div class="av-up"><p class="qz-step" style="color:${AV.RAR_COL[c.rar]}">${esc(L(c.name))}</p><h2 class="qz-q">${t('avChestOpened')}</h2><div class="loot-row n${loot.length}">${loot.join('')}</div>${x ? `<div class="pad top"><button class="btn-primary" data-a="avWear" data-id="${x.id}">${t('avWearIt')}</button></div>` : ''}${r.pep ? `<p class="foot center">${t('avPepSub')}</p>` : ''}</div></div>`, { cls: 'av-sheet' });
  }, 650);
};
A.avWear = d => { const x = AV.ITEM[d.id]; S.game.eq[x.slot] = x.id; save(); closeSheet(); render(); haptic(); };
// Fin de séance : le perso (et le dino au niveau 7) + les exploits réussis
function doneHeroHtml(rec, pep = false) {
  if (!gameReady()) return `<div class="done-ic">${ic.check}</div>`;
  const g = S.game, party = avOpen('victory');
  return `<div class="done-av${party ? ' party' : ''}">${AV.heroHtml(avStage(), g.eq, 1.3, { aura: avOpen('aura'), sex: avSex() })}${party && g.pet ? AV.dinoHtml(g.pet, 1.05, 'pet', petLv(g.pet).form) : ''}</div><span class="done-xp">${pep ? t('avXpGainPep') : t('avXpGain')}</span>`;
}
function doneFeatsHtml(rec) {
  if (!gameReady()) return '';
  const hit = Object.entries(S.game.feats).filter(([id, f]) => rec.exercises.some(e => e.exId === id) && featHit(id, f));
  return hit.length ? sec(t('featDone')) + `<div class="group">${hit.map(([id, f]) => row({ title: `<span class="pr">${ic.trophy}</span>${esc(exName(id))}`, right: featLabel(f) })).join('')}</div><p class="foot">${t('featDoneSub')}</p>` : '';
}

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
    h += list.length ? `<div class="group top">${list.map(x => row({ title: esc(x.name), sub: dStr(x.start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (sameType(w, x) ? ' · ' + t('sameType') : ''), right: `<span class="mono">${kw(E.volume(x), 0)}</span>`, a: 'cmpPick', data: { id: x.id }, chev: true })).join('')}</div>` : `<div class="empty center">${t('noOtherWorkout')}</div>`;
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
  const set = x => x ? `<span class="mono">${nw(x.w)}×${x.r}</span>` : '<span class="muted">–</span>';
  h += `<div class="cmp-grid cmp-top"><span></span><span><b>${esc(dd(c.a))}</b><small>${esc(c.a.name)}</small></span><span><b>${esc(dd(c.b))}</b><small>${esc(c.b.name)}</small></span></div>`;
  h += `<div class="group">${[[t('duration'), c.durA, c.durB, v => dur(v), x => dur(x)], [t('volume'), c.volA, c.volB, v => kw(v, 0), null, true], [t('sets'), c.setsA, c.setsB, v => nf(v, 0), null]]
    .map(([l, a, b, f, fd, pct]) => `<div class="cmp-grid row-like"><span>${l}</span><span class="mono">${f(a)}</span><span class="mono">${f(b)} ${l === t('duration') ? '' : delta(a, b, fd || f, pct)}</span></div>`).join('')}</div>`;
  c.exercises.forEach(x => {
    h += sec(exName(x.exId)) + '<div class="group">';
    const n = Math.max(x.a.length, x.b.length);
    for (let k = 0; k < n; k++) h += `<div class="cmp-grid row-like"><span class="muted">${k + 1}</span><span>${set(x.a[k])}</span><span>${set(x.b[k])}</span></div>`;
    if (x.a.length && x.b.length) {
      const e1 = !noRecords(x.exId) && x.e1A && x.e1B;
      h += `<div class="cmp-grid row-like cmp-sum"><span>${t(e1 ? 'e1rmShort' : 'volume')}</span><span class="mono">${e1 ? kw(x.e1A) : kw(x.volA, 0)}</span><span class="mono">${e1 ? kw(x.e1B) : kw(x.volB, 0)} ${e1 ? delta(x.e1A, x.e1B, v => kw(v)) : delta(x.volA, x.volB, v => kw(v, 0), true)}</span></div>`;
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
  h += `<div class="stats">${stat(r.count, t('workoutsLbl'))}${stat(dur(r.duration), t('totalTime'))}${stat(kw(r.volume, 0), t('volume'))}</div>`;
  if (r.prevCount) {
    const dv = r.prevVolume ? Math.round(100 * (r.volume - r.prevVolume) / r.prevVolume) : 0;
    h += `<p class="foot">${tn('vsPrevWeek', r.prevCount, (dv > 0 ? '+' : dv < 0 ? '−' : '') + Math.abs(dv) + ' %')}</p>`;
  }
  h += sec(t('workoutsLbl')) + `<div class="group">${r.workouts.map(w => row({ title: esc(w.name), sub: dStr(w.start, { weekday: 'long', day: 'numeric' }) + ' · ' + dur(w.end - w.start), right: `<span class="mono">${kw(E.volume(w), 0)}</span>`, a: 'openWorkout', data: { id: w.id }, chev: true })).join('')}</div>`;
  h += sec(t('recordsBeaten'));
  h += r.prs.length ? `<div class="group">${r.prs.map(p => row({ title: `<span class="pr">${ic.trophy}</span>${esc(exName(p.exId))}`, right: `<span class="mono">${kw(p.e1rm)}</span> ${delta(p.prev, p.e1rm, v => kw(v))}` })).join('')}</div><p class="foot">${t('e1rmNote')}</p>` : `<div class="group"><div class="empty">${t('noRecordWeek')}</div></div>`;
  const mk = Object.keys(MUSCLES).filter(k => r.muscles[k] > 0).sort((a, b) => r.muscles[b] - r.muscles[a]);
  if (mk.length) {
    const mx = Math.max(20, ...mk.map(k => r.muscles[k]));
    h += sec(t('setsPerMuscleWeek')) + `<div class="group">${mk.map(k => `<div class="mrow"><span class="mrow-n">${esc(L(MUSCLES[k]))}</span><span class="mrow-t"><span class="mrow-f h${heatLvl(r.muscles[k])}" style="width:${100 * r.muscles[k] / mx}%"></span></span><span class="mono mrow-v">${fmtSets(r.muscles[k])}</span></div>`).join('')}</div><p class="foot">${t('recapMuscleFoot')}</p>`;
  }
  // Poids du corps : dernière mesure de la semaine comparée à la précédente
  const bw = [...S.body].filter(b => b.w).sort((a, b) => a.ts - b.ts), inB = bw.filter(b => b.ts >= recWk && b.ts <= we);
  if (inB.length) {
    const last = inB.at(-1), prev = bw.filter(b => b.ts < inB[0].ts).at(-1) || (inB.length > 1 ? inB[0] : null);
    h += sec(t('body')) + `<div class="group">${row({ title: t('weight'), right: `<span class="mono">${kw(last.w)}</span>${prev ? ' ' + `<span class="dlt flat">${(last.w - prev.w > 0 ? '+' : last.w - prev.w < 0 ? '−' : '')}${kw(Math.abs(last.w - prev.w))}</span>` : ''}` })}</div>`;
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
    ${w ? row({ title: t('weightThatDay'), right: `<span class="mono">${kw(w)}</span>` }) : ''}</div>`;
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
    const col = (p, w) => `<figure><div class="ph-frame"><img src="${phUrl(p)}" alt=""></div><figcaption><b>${dStr(p.ts, { day: 'numeric', month: 'short', year: 'numeric' })}</b>${w ? `<span class="mono">${kw(w)}</span>` : ''}</figcaption></figure>`;
    h += `<div class="ph-cmp">${col(a, wa)}${col(b, wb)}</div>`;
    h += `<div class="group top">${row({ title: t('gap'), right: tn('nDays2', days) })}${wa && wb ? row({ title: t('weight'), right: `<span class="dlt flat">${wb - wa > 0 ? '+' : wb - wa < 0 ? '−' : ''}${kw(Math.abs(wb - wa))}</span>` }) : ''}</div>`;
    if (a.pose !== b.pose) h += `<p class="foot">${t('diffPose')}</p>`;
    return h + '</div>';
  });
}
PH.all().then(l => { PHOTOS = l || []; sortPh(); if (tab === 'progress' && !sheets.length) render(); }).catch(() => {});

// ================= Réglages =================
// v1.36 : Réglages = un onglet à part entière (demande de Valentin), plus une feuille
function settingsHtml() {
  const st = S.settings;
  const custom = !ACCENTS.some(a => a[0] === st.accent);
  const seg = (action, cur, opts) => `<div class="seg">${opts.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-a="${action}" data-k="${k}">${l}</button>`).join('')}</div>`;
  let h = '<!--P:look-->' + lookSection() + sec(t('appearance')) + `<div class="group"><div class="frow col-f${lookForce() ? ' dis' : ''}"><span>${t('theme')}</span>${seg('setTheme', lookForce() || st.theme, [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]])}${lookForce() ? `<span class="muted small">${t('lookForced')}</span>` : ''}</div>
    <div class="frow col-f${lookAccOn() ? ' dis' : ''}"><span>${t('accent')}</span><div class="swatches">${ACCENTS.map(([c, l]) => `<button class="sw${st.accent === c ? ' on' : ''}" style="--sw:${c}" data-a="setAccent" data-k="${c}" aria-label="${t(l)}">${st.accent === c ? ic.check : ''}</button>`).join('')}<button class="sw sw-custom${custom ? ' on' : ''}" style="--sw:${custom ? st.accent : '#888'}" data-a="pickColor" data-k="accent" aria-label="${t('accCustom')}">${custom ? ic.check : ic.plus}</button></div><span class="muted small">${lookAccOn() ? t('lookAccFollows') : t(ACCENTS.find(a => a[0] === st.accent)?.[1] || 'accCustom')}</span></div>
    <div class="frow col-f"><span>${t('preview')}</span><div class="preview"><button class="btn-primary sm">${t('validateSet')}</button><span class="check on">${ic.check}</span><span class="tag acc">${t('superset')}</span></div></div>
    <label class="frow"><span>${t('haloSet')}</span><input type="checkbox" switch class="switch" data-c="setHalo"${st.halo !== false ? ' checked' : ''}></label>
    </div><p class="foot">${t('haloFoot')}</p>`;
  const ic2 = st.iconColor || 'match', iCustom = ic2 !== 'match' && !ICONS.some(a => a[0] === ic2);
  h += '<!--P:look-->' + sec(t('appIcon')) + `<div class="group"><div class="frow icon-row"><img class="app-ic" src="${iconHref()}" alt=""><div class="seg">${[['match', t('iconMatch')], ['own', t('iconOwn')]].map(([k, l]) => `<button class="${(ic2 === 'match') === (k === 'match') ? 'on' : ''}" data-a="setIconMode" data-k="${k}">${l}</button>`).join('')}</div></div>
    ${ic2 !== 'match' ? `<div class="frow col-f"><div class="swatches">${ICONS.map(([c, l]) => `<button class="sw${ic2 === c ? ' on' : ''}${c === '#FFFFFF' ? ' sw-light' : ''}" style="--sw:${c}" data-a="setIconColor" data-k="${c}" aria-label="${t(l)}">${ic2 === c ? ic.check : ''}</button>`).join('')}<button class="sw sw-custom${iCustom ? ' on' : ''}" style="--sw:${iCustom ? ic2 : '#888'}" data-a="pickColor" data-k="iconColor" aria-label="${t('accCustom')}">${iCustom ? ic.check : ic.plus}</button></div></div>` : ''}</div><div class="group top">${row({ title: `<span class="acc">${t('iconHome')}</span>`, a: 'iconHelp', chev: true })}</div><p class="foot">${t('iconFoot2')}</p>`;
  if (M3.can3d()) h += '<!--P:look-->' + sec(t('m3Sec')) + `<div class="group"><label class="frow"><span>${t('m3Set')}</span><input type="checkbox" switch class="switch" data-c="set3d"${st.mv3d !== false ? ' checked' : ''}></label></div><p class="foot">${t('m3Foot')}</p>`; // v2.5
  h += '<!--P:look-->' + sec(t('seaSec')) + `<div class="group">${seasonRows()}<label class="frow"><span>${t('seaBannerSet')}</span><input type="checkbox" switch class="switch" data-c="setSeaBanner"${st.seaBanner !== false ? ' checked' : ''}></label></div><p class="foot">${t('seaFoot2')}</p>`; // v1.36, v1.37
  h += '<!--P:track-->' + sec(t('trackSec')) + `<div class="group"><label class="frow"><span>${t('formSet')}</span><input type="checkbox" switch class="switch" data-c="setForm"${st.form !== false ? ' checked' : ''}></label><label class="frow"><span>${t('mchSet')}</span><input type="checkbox" switch class="switch" data-c="setMch"${st.mch !== false ? ' checked' : ''}></label><label class="frow"><span>${t('sigSet')}</span><input type="checkbox" switch class="switch" data-c="setSig"${st.sig !== false ? ' checked' : ''}></label><label class="frow"><span>${t('hlTilesSet')}</span><input type="checkbox" switch class="switch" data-c="setHlTiles"${st.hlTiles !== false ? ' checked' : ''}></label><label class="frow"><span>${t('waterSet')}</span><input type="checkbox" switch class="switch" data-c="setWater"${st.water !== false ? ' checked' : ''}></label></div><p class="foot">${t('trackFoot')}</p>`; // v1.37
  h += '<!--P:device-->' + sec(t('language')) + `<div class="group"><div class="frow">${seg('setLang', st.lang, [['fr', 'Français'], ['en', 'English'], ['it', 'Italiano']])}</div></div>`;
  const fixed = st.rest !== 'auto';
  h += '<!--P:session-->' + sec(t('timer')) + `<div class="group"><label class="frow"><span>${t('defaultRest')}</span><input type="checkbox" switch class="switch" data-c="setRestOn"${fixed ? ' checked' : ''}></label>
    ${fixed ? `<label class="frow"><span>${t('restDuration')}</span><select class="plain mono" data-c="setRest">${restOptions(st.rest)}</select></label>` : ''}</div><p class="foot">${t('restFoot')}</p>
    <div class="group top"><label class="frow"><span>${t('sound')}</span><input type="checkbox" switch class="switch" data-c="setSound"${st.sound ? ' checked' : ''}></label>
    <label class="frow"><span>${t('timerVib')}</span><input type="checkbox" switch class="switch" data-c="setTimerVib"${st.timerVib !== false ? ' checked' : ''}></label>
    <label class="frow"><span>${t('awake')}</span><input type="checkbox" switch class="switch" data-c="setAwake"${st.awake !== false ? ' checked' : ''}></label>
    ${gameReady() ? `<label class="frow"><span>${t('restBuddy')}</span><input type="checkbox" switch class="switch" data-c="setBuddy"${st.restBuddy !== false ? ' checked' : ''}></label>` : ''}
    ${canNotif() ? `<label class="frow"><span>${t('restNotif')}</span><input type="checkbox" switch class="switch" data-c="setRestNotif"${st.restNotif !== false && Notification.permission !== 'denied' ? ' checked' : ''}></label>` : ''}</div><p class="foot">${t('timerFoot')}</p>${canNotif() ? '' : `<p class="foot">${t('notifNeedHome')}</p>`}`;
  if (gameReady()) h += '<!--P:look-->' + sec(t('tabAvatar')) + `<div class="group"><div class="frow col-f"><span>${t('avSexSet')}</span>${seg('setAvSex', avSex(), [['m', t('avSexM')], ['f', t('avSexF')]])}</div></div><p class="foot">${t('avSexFoot')}</p>`;
  h += '<!--P:session-->' + sec(t('pushSec')) + `<div class="group">${row({ title: `<span class="row-ic">${ic.bell}</span>${t('pushTitle')}`, sub: pushSub(), a: 'pushOpen', chev: true })}</div>`; // v1.59
  h += '<!--P:session-->' + sec(t('remSec')) + `<div class="group">${row({ title: `<span class="row-ic">${ic.clock}</span>${t('remTitle')}`, sub: remindSub(), a: 'remindOpen', chev: true })}</div><p class="foot">${t('remFoot')}</p>`; // v1.36
  h += '<!--P:program-->' + sec(t('myGear')) + `<div class="group">${row({ title: `<span class="row-ic">${ic.gDb}</span>${t('gearShort')}`, right: esc(gearSummary()), a: 'gearOpen', chev: true })}</div><p class="foot">${t('gearFoot')}</p>`;
  h += '<!--P:program-->' + sec(t('sgPrio')) + `<div class="group">${row({ title: `<span class="row-ic">${ic.target}</span>${t('prioRow')}`, sub: myPrio().length ? esc(myPrio().map(prioName).join(', ')) : t('prioNone'), a: 'prioOpen', chev: true })}${row({ title: `<span class="row-ic">${ic.x}</span>${t('sgNoRow')}`, right: sgNoCount() || '', a: 'sgNoOpen', chev: true })}</div><p class="foot">${t('prioFoot')}</p>`; // v1.72, v1.73
  h += '<!--P:program-->' + sec(t('qzsSec')) + `<div class="group qzs">${qzsRows()}</div><p class="foot">${t('qzsFoot')}</p>`;
  h += '<!--P:session-->' + sec(t('workoutSec')) + `<div class="group"><div class="frow col-f"><span>${t('effortScale')}</span>${seg('setEffort', rirMode() ? 'rir' : 'rpe', [['rir', t('effRir')], ['rpe', t('effRpe')]])}</div><label class="frow"><span>${t('warmupSetting')}</span><input type="checkbox" switch class="switch" data-c="setWarmup"${st.warmup !== false ? ' checked' : ''}></label>
    <label class="frow"><span>${t('xphSet')}</span><input type="checkbox" switch class="switch" data-c="setExPhotos"${st.exPhotos !== false ? ' checked' : ''}></label>
    <label class="frow"><span>${t('vibration')}</span><input type="checkbox" switch class="switch" data-c="setVib"${st.vibrate !== false ? ' checked' : ''}></label></div><p class="foot">${t('effortFoot')}</p><p class="foot">${t('warmupFoot')}</p>`;
  h += '<!--P:track-->' + sec(t('units')) + `<div class="group">${`<div class="frow col-f"><span>${t('weightUnit')}</span><div class="seg">${['kg', 'lb'].map(u => `<button class="${uW() === u ? 'on' : ''}" data-a="setUnit" data-k="${u}">${u}</button>`).join('')}</div></div>`}</div><p class="foot">${t('unitFoot')}</p>`;
  // v1.40 : caméra dans l'appli (vidéo en direct, iOS redemande l'accès à chaque lancement) ou appareil photo de l'iPhone (aucune demande)
  h += '<!--P:device-->' + sec(t('camSec')) + `<div class="group"><div class="frow col-f"><span>${t('camSet')}</span>${seg('setCamMode', camIos() ? 'ios' : 'live', [['live', t('camLive')], ['ios', t('camIos')]])}</div></div><p class="foot">${t('camSetFoot')}</p>`;
  h += '<!--P:ai-->' + aiSettingsHtml(); // v1.38
  h += '<!--P:data-->' + sec(t('data')) + `<div class="group">${row({ title: `<span class="acc">${t('export')}</span>`, sub: S.lastBackup ? t('lastBackup', dStr(S.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' })) : t('neverBackedUp'), a: 'exportData' })}<label class="row"><div class="row-main"><div class="row-title acc">${t('import')}</div></div><input type="file" accept="application/json,.json" data-c="importFile" hidden></label><label class="row"><div class="row-main"><div class="row-title acc">${t('impRow')}</div><div class="row-sub">${t('impRowSub')}</div></div><input type="file" accept=".csv,text/csv,text/comma-separated-values" data-c="importCsv" hidden></label></div><p class="foot">${t('dataFoot', S.workouts.length)}</p><p class="foot">${t('backupFoot')}</p>`;
  h += '<!--P:about-->' + sec(t('about')) + `<div class="group">${row({ title: 'Raptor Gym', right: VERSION })}${updRow()}${row({ title: `<span class="acc">${t('seeWelcome')}</span>`, a: 'welcomeSee' })}</div>${carnetSet()}<p class="foot">${t('aboutFoot')}</p><p class="foot">${t('credits')}</p>`;
  return h;
}
// v1.51 : Réglages rangés en grandes rubriques (une page par rubrique) au lieu d'une seule page de 9 000 px
let setSub = null;
const SET_PAGES = [
  ['look', 'setPgLook', () => ic.spark, () => t('look_' + curLook())],
  ['session', 'setPgSession', () => ic.timer, () => (S.settings.rest === 'auto' ? t('setSubRestAuto') : mmss(S.settings.restFixed || 90)) + ' · ' + (rirMode() ? 'RIR' : 'RPE')],
  ['program', 'setPgProgram', () => ic.gear, () => gearSummary()],
  ['track', 'setPgTrack', () => ic.stats, () => t('setSubTrack')],
  ['device', 'setPgDevice', () => ic.screen, () => ({ fr: 'Français', en: 'English', it: 'Italiano' })[S.settings.lang]],
  ['ai', 'setPgAi', () => ic.ai, () => t('setSubAi')],
  ['data', 'setPgData', () => ic.save, () => S.lastBackup ? t('lastBackup', dStr(S.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' })) : t('neverBackedUp')],
  ['about', 'about', () => ic.info, () => updNew ? t('updSub', updNew.v) : VERSION],
];
// ---- Le carnet de muscu (js/carnet.js), en libre accès depuis la 2.0 ----
const carnetRow = (title, sub, n) => row({ title: `<span class="row-ic">${ic.book}</span>${esc(title)}`, sub: esc(sub), a: 'carnetOpen', data: { n }, chev: true });
const carnetLink = (title, n) => n ? sec(t('cnTitle')) + `<div class="group">${carnetRow(title, t('cnLinkSub'), n)}</div>` : '';
const carnetSet = () => sec(t('cnTitle')) + `<div class="group">${carnetRow(t('cnRead'), t('cnSub'), '')}${readRow()}</div>`;
let cnBusy = false;
async function openCarnet(n, opts = {}) {
  if (cnBusy) return; cnBusy = true;
  const dark = document.documentElement.classList.contains('dark');
  // à la fermeture : les fiches cochées « lues » apparaissent cochées
  try { await CN.show(n, { dark, title: t('cnTitle'), close: t('done'), onClose: () => { if (sheets.length) refreshSheet(); else render(); }, ...opts }); haptic(); }
  catch (e) { toast(t(navigator.onLine ? 'cnOld' : 'cnNet')); }
  cnBusy = false;
}
A.carnetOpen = d => openCarnet(d.n);
// les clés gardées par l'ancien code d'accès (1.67 à 1.99) ne servent plus
try { Object.keys(localStorage).filter(k => k.startsWith('raptorgym.carnet')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* rien */ }

// ---- v2.0 : « Tes lectures » (js/reading.js) : les fiches conseillées d'après les réponses aux questionnaires.
// S.reading = { shown: page déjà affichée, full: affichée avec les 4 questionnaires faits, lvl: niveau choisi ici }
// Une fiche n'est « lue » qu'avec le bouton tout en bas de la fiche (v2.2, pas de bouton « Lu » ailleurs).
const readLvl = () => S.quizA?.lvl || S.reading?.lvl || (S.workouts.length < 20 ? 'b' : 'i');
function readProfile() {
  const su = S.suppA;
  return { lvl: readLvl(), goal: S.quizA?.goal || null, nut: S.nutri.targets ? S.nutri.profile?.goal || 'keep' : null, // 'recomp' : voir reading.js
   
    suppGoals: su?.goals || [], supps: su ? suppAdvice(su).yes.map(x => x.id) : [], diet: su?.diet || null, prio: S.settings.prio || [], gear: gearSet() ? S.settings.gear : null };
}
function readState() {
  const groups = picks(readProfile()), ids = groups.flatMap(g => g.ids), done = CN.readFiches(), k = ids.filter(i => done.has(i)).length;
  return { groups, ids, done, k, next: ids.find(i => !done.has(i)) };
}
const readRow = () => { const r = readState(); return row({ title: `<span class="row-ic">${ic.spark}</span>${t('readRow')}`, sub: t('readProgress', r.k, r.ids.length), a: 'readOpen', chev: true }); };
// La carte reste sur l'Accueil tant que toutes les fiches proposées ne sont pas lues
function readCard() {
  if (!S.welcomeSeen) return '';
  const r = readState(); if (!r.next) return '';
  return `<div class="pad"><div class="sug home"><span class="sug-ic">${ic.book}</span><span class="sug-txt"><b>${esc(t('readTitle'))}</b><span>${esc(t('readCardSub', r.ids.length, r.k))}</span></span><button class="sug-btn" data-a="readOpen">${esc(t('readGo'))}</button></div></div>`;
}
function readView() {
  const r = readState(), full = !!wlAll(), n = r.ids.length;
  let h = sheetHead('', '', doneBtn()) + '<div class="sheet-body rg">';
  h += `<div class="rg-hero"><span class="rg-ic">${ic.book}</span><h2>${t('readTitle')}</h2><p>${t(r.next ? 'readSub' : 'readDoneSub', n)}</p><div class="rg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${r.k}"><i style="width:${Math.round(100 * r.k / n)}%"></i></div><small>${t('readProgress', r.k, n)}</small></div>`;
  let i = 0;
  for (const g of r.groups) {
    h += sec(t('rg_' + g.g)) + `<div class="group">${g.ids.map(id => { i++; const ok = r.done.has(id);
      return row({ title: `<span class="rg-n${ok ? ' ok' : ''}">${ok ? ic.check : i}</span><span class="rg-t">${esc(FICHES[id][0])}</span>`, sub: esc(FICHES[id][1]), a: 'readFiche', data: { n: id }, chev: true, cls: 'wrap-sub wrap-title rg-row' }); }).join('')}</div>`;
    if (g.g === 'supp' && isMinor()) h += `<p class="foot">${t('readMinor')}</p>`;
  }
  h += `<p class="foot">${t('readFoot')}</p>`;
  if (!S.quizA?.lvl) h += sec(t('readLevel')) + `<div class="pad"><div class="seg">${['b', 'i', 'a'].map(k => `<button class="${readLvl() === k ? 'on' : ''}" data-a="readSetLvl" data-k="${k}">${t('readLvl_' + k)}</button>`).join('')}</div></div>`;
  if (!full) h += `<p class="foot">${t('readPart')}</p><div class="pad"><button class="btn-tinted" data-a="readFinish">${t('readFinish')}</button></div>`;
  h += `<div class="group gap">${carnetRow(t('readAll'), t('cnSub'), '')}</div>`;
  h += `<div class="rg-cta"><button class="btn-primary" data-a="readStart">${ic.book}<span>${t(!r.next ? 'readAgain' : r.k ? 'readContinue' : 'readStart')}</span></button></div>`;
  return h + '</div>';
}
A.readOpen = () => {
  if (sheets.some(x => x.read)) return;
  const r = S.reading || {}, full = !!wlAll();
  S.reading = { ...r, shown: true, full: full || !!r.full }; save();
  openSheet(readView, { read: true, onClose: render });
};
// La page s'ouvre seule : au lancement si elle n'est jamais apparue, et une fois quand tous les questionnaires sont finis
function readMaybe() {
  const r = S.reading || {};
  if (!S.welcomeSeen || S.active || sheets.length || document.querySelector('.alert-wrap, .carnet-wrap') || (r.shown && (r.full || !wlAll()))) return;
  A.readOpen();
}
// Ouvre une fiche proposée, avec le bouton « lu » en bas qui enchaîne sur la suivante
const openPath = n => openCarnet(n, { path: readState().ids, labels: { next: t('readNext'), last: t('readLast'), step: (i, m) => t('readStep', i, m) },
  onDone: () => toast(t('readBravo')) });
A.readFiche = d => openPath(d.n);
A.readStart = () => { const r = readState(); openPath(r.next || r.ids[0]); };
A.readSetLvl = d => { S.reading = { ...S.reading, lvl: d.k }; save(); haptic(); refreshSheet(); };
A.readFinish = () => { closeSheet(); A.welcomeOpen(); };
function vSettings() {
  const html = settingsHtml(), pages = {};
  html.split(/<!--P:(\w+)-->/).forEach((chunk, i, a) => { if (i % 2 === 0 && i > 0) pages[a[i - 1]] = (pages[a[i - 1]] || '') + chunk; });
  if (setSub && !pages[setSub]) setSub = null;
  if (!setSub) {
    return `<header class="lt"><h1>${esc(t('settings'))}</h1></header><div class="set-page">${profHtml()}<div class="group set-me">${row({ title: `<span class="row-ic">${ic.avatar}</span>${t('pfTitle')}`, sub: esc(t('pfRow')), a: 'profileOpen', chev: true })}${row({ title: `<span class="row-ic">${ic.heart}</span>${t('hlTitle')}`, sub: hlSub(), a: 'healthOpen', chev: true })}</div><div class="group set-hub">${SET_PAGES.map(([k, l, i, sub]) => row({ title: `<span class="row-ic">${i()}</span>${t(l)}`, sub: esc(sub()), a: 'setOpen', data: { k }, chev: true })).join('')}</div></div>`;
  }
  const pg = SET_PAGES.find(x => x[0] === setSub);
  return `<header class="lt set-lt"><button class="txt acc" data-a="setOpen" data-k="">${ic.left}<span>${t('settings')}</span></button></header><h1 class="set-h1">${esc(t(pg[1]))}</h1><div class="set-page">${pages[setSub]}</div>`;
}
// ---- v1.52 : profils (tout en haut des Réglages) ----
function profData(id) { // réglages d'un autre profil (sans le charger)
  if (id === PR.cur) return S;
  try { return JSON.parse(localStorage.getItem(profKey(id))) || {}; } catch (e) { return {}; }
}
const profName = (p, i) => p.name || profData(p.id).settings?.nick || t('profN', i + 1);
function profHtml() {
  let h = sec(t('profSec')) + '<div class="group prof-g">';
  PR.list.forEach((p, i) => {
    const d = profData(p.id), cur = p.id === PR.cur, nm = profName(p, i), col = /^#[0-9a-f]{6}$/i.test(d.settings?.accent || '') ? d.settings.accent : '#8E8E93';
    const n = Array.isArray(d.workouts) ? d.workouts.length : 0;
    h += `<button class="row prof-row${cur ? ' on' : ''}" data-a="profTap" data-id="${esc(p.id)}"><span class="prof-av" style="background:${col}">${esc((nm.trim()[0] || '?').toUpperCase())}</span><div class="row-main"><div class="row-title">${esc(nm)}</div><div class="row-sub">${cur ? t('profCur') : tn('nWorkouts', n)}</div></div>${cur ? `<span class="prof-chk acc">${ic.check}</span>` : `<span class="chev">${ic.chev}</span>`}</button>`;
  });
  if (PR.list.length < PMAX) h += `<button class="row add" data-a="profAdd">${ic.plus}<span>${t('profAdd')}</span></button>`;
  return h + `</div><p class="foot">${t('profFoot')}</p>`;
}
A.profTap = async d => {
  const i = PR.list.findIndex(p => p.id === d.id), p = PR.list[i]; if (!p) return;
  const cur = p.id === PR.cur, nm = profName(p, i);
  const items = cur ? [{ label: t('profRename'), value: 'ren' }] : [{ label: t('profUse', nm), value: 'use' }, { label: t('profRename'), value: 'ren' }, { label: t('profDel'), value: 'del', destructive: true }];
  const v = await menu(nm, items);
  if (v === 'use') profSwitch(p.id, nm);
  else if (v === 'ren') {
    const n = await askText(t('profRename'), { value: nm, placeholder: t('profNamePh') }); if (n === null) return;
    p.name = n.slice(0, 24); profSave(); render(); haptic();
  } else if (v === 'del') {
    const ok = await ask(t('profDelQ', nm), t('profDelMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
    if (!ok) return;
    try { localStorage.removeItem(profKey(p.id)); } catch (e) { /* rien */ } CN.forget(p.id);
    await PH.dropDb(profDb(p.id));
    PR.list.splice(i, 1); profSave(); render(); haptic(); toast(t('profDeleted'));
  }
};
function profSwitch(id, nm) {
  save(); PR.cur = id; profSave();
  try { liveStop(); } catch (e) { /* pas de minuteur */ }
  try { sessionStorage.setItem('rgProf', nm); } catch (e) { /* rien */ }
  location.reload();
}
A.profAdd = async () => {
  if (PR.list.length >= PMAX) return;
  const n = await askText(t('profNewQ'), { placeholder: t('profNamePh'), msg: t('profNewMsg') }); if (n === null) return;
  const id = 'p' + uid(), nm = n.slice(0, 24) || t('profN', PR.list.length + 1);
  // Le 1er profil reçoit son nom (pseudo des défis s'il existe) pour être reconnaissable dans la liste
  if (PR.list.length === 1 && !PR.list[0].name) PR.list[0].name = profName(PR.list[0], 0);
  PR.list.push({ id, name: nm }); PR.ai = S.ai || null; aiSnap = JSON.stringify(PR.ai);
  profSwitch(id, nm);
};
A.setOpen = d => { setSub = d.k || null; window.scrollTo(0, 0); render(true); haptic(); };
A.settings = () => { closeAll(); A.goTab({ tab: 'settings' }); };
const camIos = () => S.settings.camMode === 'ios';
A.setCamMode = d => { S.settings.camMode = d.k === 'ios' ? 'ios' : 'live'; save(); haptic(); refreshSheet(); render(); };
A.setEffort = d => { S.settings.effort = d.k; save(); refreshSheet(); render(); haptic(); };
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
// ---------- v1.51 : esthétiques ----------
function lookCard(k) {
  const L = LOOKS[k], dark = L.force ? L.force === 'dark' : document.documentElement.classList.contains('dark');
  const P = k === 'classic' ? (dark ? { '--bg': '#000', '--card': '#1c1c1e', '--label': '#fff' } : { '--bg': '#f2f2f7', '--card': '#fff', '--label': '#000' }) : (L[dark ? 'dark' : 'light'] || L.dark || L.light);
  const ac = k === 'classic' ? S.settings.accent : accOf(k, dark), on = Array.isArray(L.onacc) ? L.onacc[dark ? 1 : 0] : (L.onacc || '#fff');
  const r = k === 'classic' ? 10 : Math.min(L.lr, 12), rb = k === 'classic' ? 99 : Math.min(L.lb, 12);
  const lt = !dark && L.light, tr = L.tr && glassLv() ? L.tr[glassLv() - 1] : 100;
  return `<button class="lk${curLook() === k ? ' on' : ''}" data-a="setLook" data-k="${k}" style="--lkb:${P['--bg']};background:${P['--bg']};color:${P['--label']};font-family:${k === 'classic' ? 'inherit' : L.font.replace(/"/g, "'")}">
    ${L.fx ? `<img src="img/look/${k}${lt ? '-l' : ''}.webp" alt="" loading="lazy" style="opacity:${L.fx[0]}">` : ''}<span class="lk-card" style="background:color-mix(in srgb, ${P['--card']} ${tr}%, transparent);border-radius:${r}px"><i style="background:${ac};border-radius:${rb}px"></i><i class="s"></i><i class="s s2"></i></span>
    <b>${L.emo} ${t('look_' + k)}</b><small style="opacity:.75">${t('lookSub_' + k)}</small>${curLook() === k ? `<em style="background:${ac};color:${on}">${ic.check}</em>` : ''}</button>`;
}
// v2.3 : transparence des cartes
const glassRow = () => { const can = !!LOOKS[curLook()].tr; return sec(t('glassSec')) + `<div class="group"><div class="frow col-f"><span>${t('glassSet')}</span><div class="seg tr-seg${can ? '' : ' dis'}">${[0, 1, 2].map(i => `<button class="${(can ? glassLv() : 0) === i ? 'on' : ''}" data-a="setGlass" data-k="${i}">${t('glass' + i)}</button>`).join('')}</div></div></div><p class="foot">${t(can ? 'glassFoot' : 'glassNo')}</p>`; };
A.setGlass = d => { S.settings.glass = +d.k; save(); applyTheme(); haptic(); render(); if (sheets.length) refreshSheet(); };
const lookSection = () => sec(t('lookSec')) + `<div class="lk-grid">${LOOK_ORDER.map(lookCard).join('')}</div>` +
  (curLook() === 'classic' ? '' : `<div class="group top"><label class="frow"><span>${t('lookAccSet')}</span><input type="checkbox" switch class="switch" data-c="setLookAcc"${S.settings.lookAcc !== false ? ' checked' : ''}></label>${curLook() === 'iris' && S.settings.lookAcc !== false ? `<div class="frow col-f"><span>${t('irisAcc')}</span><div class="ir-acc">${Object.entries(LOOKS.iris.accs).map(([k, c]) => `<button class="${irisAcc() === k ? 'on' : ''}" data-a="setIrisAcc" data-k="${k}"><i style="background:${c[document.documentElement.classList.contains('dark') ? 1 : 0]}"></i>${t('irisAcc_' + k)}</button>`).join('')}</div></div>` : ''}</div><p class="foot">${t('lookAccFoot')}</p>` + fadeRow()) + `<p class="foot">${t('lookFoot')}</p>` + glassRow();
const fadeRow = () => sec(t('fadeSec')) + `<div class="group"><div class="frow col-f"><span>${t('fadeSet')}</span><div class="seg fd-seg">${[0, 1, 2].map(i => `<button class="${fadeLv() === i ? 'on' : ''}" data-a="setFade" data-k="${i}">${t('fade' + i)}</button>`).join('')}</div></div></div><p class="foot">${t('fadeFoot')}</p>`;
A.setFade = d => { S.settings.fade = +d.k; save(); applyTheme(); haptic(); render(); if (sheets.length) refreshSheet(); };
A.setIrisAcc = d => { S.settings.irisAcc = d.k; save(); applyTheme(); applyHalo(); haptic(); render(); if (sheets.length) refreshSheet(); };
A.setLook = d => { S.settings.look = d.k; save(); applyTheme(); applyHalo(); haptic(); render(); if (sheets.length) refreshSheet(); };
C.setLookAcc = (d, el) => { S.settings.lookAcc = el.checked; save(); applyTheme(); applyHalo(); haptic(); render(); };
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
C.setBuddy = (d, el) => { S.settings.restBuddy = el.checked; save(); $('timer').innerHTML = ''; renderTimer(); };
C.setAwake = (d, el) => { S.settings.awake = el.checked; save(); updateWakeLock(); };
C.setTimerVib = (d, el) => { S.settings.timerVib = el.checked; save(); if (el.checked) timerBuzz(); };
C.setWarmup = (d, el) => { S.settings.warmup = el.checked; save(); };
C.setVib = (d, el) => { S.settings.vibrate = el.checked; save(); haptic(); };
C.setRest = (d, el) => { S.settings.rest = S.settings.restFixed = +el.value; save(); };
C.setRestNotif = async (d, el) => {
  if (!el.checked) { S.settings.restNotif = false; liveStop(); save(); return; }
  let p = 'denied';
  try { p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission(); } catch (e) { /* rien */ }
  S.settings.restNotif = p === 'granted';
  if (p !== 'granted') { el.checked = false; toast(t('notifDenied')); }
  save(); if (S.settings.restNotif && S.timer) liveStart();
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
  const file = new File([JSON.stringify({ ...expS(), carnetLu: [...CN.readFiches()], ...(photos ? { photos } : {}) })], name, { type: 'application/json' });
  const done = () => { S.lastBackup = Date.now(); save(); render(); sheets.forEach((_, i) => refreshSheet(i)); pushSyncSoon(); };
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
    const { photos: _p, carnetLu, ...rest } = data;
    if (Array.isArray(carnetLu)) CN.setRead(carnetLu.map(String));
    S = { ...b, ...rest, ai: S.ai, aiChat: S.aiChat, aiChats: S.aiChats, aiCur: S.aiCur, welcome: rest.welcome ?? S.welcome, welcomeSeen: rest.welcomeSeen ?? S.welcomeSeen, setupHide: rest.setupHide ?? S.setupHide, reading: rest.reading ?? S.reading, settings: { ...b.settings, ...data.settings }, nutri: { ...b.nutri, ...data.nutri } };
    migrateRest(); gameFix(); save();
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
// v1.34 : réglages de base en écrans plein écran, d'affilée (langue et unité → style, v1.82 → repos entre les séries → fin du repos → écran allumé),
// puis « Pour bien démarrer » (4 questionnaires). Chaque choix s'applique tout de suite (mêmes réglages que Réglages → Minuteur) ;
// « Passer » garde ceux de base. Ancien utilisateur : la bienvenue s'ouvre directement sur « Pour bien démarrer ».
const WL = ['lang', 'look', 'rest', 'end', 'awake', 'steps'];
let wlPage = 'steps';
const obCard = (on, a, data, ico, title, sub, badge = '') => `<button class="ob-card${on ? ' on' : ''}" data-a="${a}"${Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}><span class="ob-ico">${ico}</span><span class="ob-tx"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}${badge ? `<i class="ob-badge">${badge}</i>` : ''}</span><span class="ob-chk">${ic.check}</span></button>`;
const obTog = (ico, title, sub, on, c) => `<label class="ob-card ob-tog"><span class="ob-ico">${ico}</span><span class="ob-tx"><b>${title}</b><small>${sub}</small></span><input type="checkbox" switch class="switch" data-c="${c}"${on ? ' checked' : ''}></label>`;
function setupView() {
  const st = S.settings, i = WL.indexOf(wlPage), fixed = st.rest !== 'auto';
  let head = '', body = '';
  if (wlPage === 'lang') {
    head = `<img class="wl-logo" src="${appIcon()}" alt=""><h1 class="ob-title">${t('welcomeTitle')}</h1><p class="ob-txt">${t('obLangTxt')}</p>`;
    body = `<div class="ob-cards">${[['fr', 'Français', 'FR'], ['en', 'English', 'EN'], ['it', 'Italiano', 'IT']].map(([k, l, c]) => obCard(st.lang === k, 'welcomeLang', { k }, c, l, '')).join('')}</div><p class="ob-lbl">${t('weightUnit')}</p><div class="seg">${['kg', 'lb'].map(u => `<button class="${uW() === u ? 'on' : ''}" data-a="setUnit" data-k="${u}">${u}</button>`).join('')}</div>`;
    // v1.84 : homme / femme (repos conseillés, avatar, besoins)
    body += `<p class="ob-lbl">${t('obSex')}</p><div class="seg">${[['m', 'male'], ['f', 'female']].map(([k, l]) => `<button class="${knownSex() === k ? 'on' : ''}" data-a="wlSex" data-k="${k}">${t(l)}</button>`).join('')}</div><p class="ob-note">${t('obSexTxt')}</p>`;
  } else if (wlPage === 'look') {
    // v1.82 : apparence dès la bienvenue (mêmes réglages que Réglages → Apparence)
    head = `<div class="ob-icon">${ic.spark}</div><h1 class="ob-title">${t('obLookTitle')}</h1><p class="ob-txt">${t('obLookTxt')}</p>`;
    // les blocs gardent la même hauteur quelle que soit l'esthétique (sinon la liste saute au toucher)
    body = `<p class="ob-lbl">${t('theme')}</p><div class="seg${lookForce() ? ' dis' : ''}">${[['auto', 'themeAuto'], ['light', 'themeLight'], ['dark', 'themeDark']].map(([k, l]) => `<button class="${(lookForce() || st.theme) === k ? 'on' : ''}" data-a="setTheme" data-k="${k}">${t(l)}</button>`).join('')}</div><p class="ob-note">${lookForce() ? t('lookForced') : '&nbsp;'}</p>`;
    body += `<p class="ob-lbl">${t('accent')}</p><div class="swatches ob-sw${lookAccOn() ? ' dis' : ''}">${ACCENTS.map(([c, l]) => `<button class="sw${st.accent === c ? ' on' : ''}" style="--sw:${c}" data-a="setAccent" data-k="${c}" aria-label="${t(l)}">${st.accent === c ? ic.check : ''}</button>`).join('')}</div><p class="ob-note">${lookAccOn() ? t('lookAccFollows') : '&nbsp;'}</p>`;
    body += `<p class="ob-lbl">${t('lookSec')}</p><div class="lk-grid">${LOOK_ORDER.map(lookCard).join('')}</div>`;
  } else if (wlPage === 'rest') {
    head = `<div class="ob-icon">${ic.timer}</div><h1 class="ob-title">${t('setupRest')}</h1><p class="ob-txt">${t('obRestTxt')}</p>`;
    body = `<div class="ob-cards">${obCard(!fixed, 'wlRest', { k: 'auto' }, ic.spark, t('restAutoOpt'), t('obRestAutoSub'), t('obReco'))}${obCard(fixed, 'wlRest', { k: 'fixed' }, ic.clock, t('restFixedOpt'), t('obRestFixedSub'))}</div>`;
    if (fixed) body += `<div class="ob-chips">${RESTS.map(r => `<button class="ob-chip${+st.rest === r ? ' on' : ''}" data-a="wlRestSet" data-v="${r}">${mmss(r)}</button>`).join('')}</div>`;
    if (!fixed) body += `<p class="ob-foot">${t('restAutoFoot')}</p>`;
  } else if (wlPage === 'end') {
    head = `<div class="ob-icon">${ic.bell}</div><h1 class="ob-title">${t('setupEnd')}</h1><p class="ob-txt">${t('obEndTxt')}</p>`;
    body = `<div class="ob-cards">${obTog(ic.sound, t('setupSound'), t('obSoundSub'), st.sound, 'setSound')}${obTog(ic.vib, t('setupVib'), t('obVibSub'), st.timerVib !== false, 'setTimerVib')}${canNotif() ? obTog(ic.bell, t('setupNotif'), t('obNotifSub'), st.restNotif !== false && Notification.permission !== 'denied', 'setRestNotif') : ''}</div>`;
    if (!canNotif()) body += `<p class="ob-foot">${t('notifNeedHome')}</p>`;
  } else {
    head = `<div class="ob-icon">${ic.screen}</div><h1 class="ob-title">${t('awake')}</h1><p class="ob-txt">${t('setupAwakeFoot')}</p>`;
    body = `<div class="ob-cards">${obTog(ic.screen, t('obAwakeCard'), t('obAwakeSub'), st.awake !== false, 'setAwake')}</div><p class="ob-foot">${t('obLater')}</p>`;
  }
  const dots = WL.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
  return `<div class="sheet-body wl-ob"><div class="ob-top"><div>${i ? `<button class="icon-btn glass" data-a="wlBack" aria-label="${t('back')}">${ic.left}</button>` : ''}</div><div class="ob-dots">${dots}</div><div>${i ? `<button class="txt" data-a="wlSkip">${t('skip')}</button>` : ''}</div></div>`
    + `<div class="ob-main"><div class="ob-inner">${head}${body}</div></div><div class="ob-bottom"><button class="btn-primary" data-a="wlNext">${t('continue')}</button></div></div>`;
}
function welcomeView() {
  if (wlPage !== 'steps') return setupView();
  const gd = gearSet(), pd = S.programs.length > 0, md = !!S.nutri.targets, sd = !!S.suppA, all = gd && pd && md && sd;
  // v1.25 : une étape faite reste touchable (refaire le QCM des macros ou du programme, changer le matériel)
  const step = (n, done, title, sub, a, data = {}) => row({ title: `<span class="wl-n${done ? ' done' : ''}">${done ? ic.check : n}</span><span${done ? '' : ' class="acc"'}>${title}</span>`, sub, a, data, chev: true, right: done ? `<span class="wl-ok">${t('stepRedo')}</span>` : '' });
  let h = '<div class="sheet-body wl">';
  h += `<div class="wl-top"><button class="txt" data-a="wlBack">${ic.left}${t('setupShort')}</button></div>`;
  h += `<img class="wl-logo" src="${appIcon()}" alt=""><h1 class="wl-title">${t('welcomeTitle')}</h1><p class="wl-txt">${t('welcomeTxt')}</p>`;
  h += sec(t('welcomeSteps')) + `<div class="group">${step(1, gd, t('stepGear'), gd ? esc(gearSummary()) : t('stepGearSub'), 'gearOpen')}${step(2, pd, t('stepProgram'), t('stepProgramSub'), 'quizOpen', { onb: 1 })}${step(3, md, t('stepMacros'), t('stepMacrosSub'), 'macroQuiz', { onb: 1 })}${step(4, sd, t('stepSupps'), sd ? suppMineSub() : t('stepSuppsSub'), 'suppQuiz', { onb: 1 })}</div>`;
  h += `<p class="foot">${t('welcomeFoot')}</p>`;
  if (all) h += `<div class="pad top"><button class="btn-primary" data-a="welcomeDone">${t('letsGo')}</button></div>`;
  else h += `<div class="pad top"><button class="btn-primary" data-a="welcomeNext">${t(gd || pd || md || sd ? 'continue' : 'start')}</button></div><div class="pad"><button class="btn-tinted" data-a="welcomeLater">${t('later')}</button></div>`;
  return h + '</div>';
}
const wlAll = () => gearSet() && S.programs.length && S.nutri.targets && S.suppA;
// Réglages → « Revoir la page de bienvenue » : repart de l'écran 1 (langue) ; la carte d'Accueil ouvre « Pour bien démarrer »
A.welcomeSee = () => A.welcomeOpen({ from: 'lang' });
A.welcomeOpen = d => {
  if (sheets.some(x => x.hub)) return;
  if (!S.welcomeSeen) { S.welcomeSeen = true; save(); }
  wlPage = d?.from === 'lang' || (S.welcome === 'todo' && !S.settings.setupDone) ? 'lang' : 'steps';
  openSheet(welcomeView, { hub: true, cls: 'wl-sheet', onClose: () => { if (S.welcome !== 'done') S.welcome = wlAll() ? 'done' : 'later'; S.settings.setupDone = true; save(); render(); } });
};
const wlGo = p => { const fwd = WL.indexOf(p) > WL.indexOf(wlPage); wlPage = p; if (p === 'steps') S.settings.setupDone = true; save(); refreshSheet(); const om = sheets.at(-1)?.wrap.querySelector('.ob-main'); if (om) om.scrollTop = 0; const b = sheets.at(-1)?.wrap.querySelector('.sheet-body'); if (b) { b.scrollTop = 0; b.classList.add(fwd ? 'wl-in-r' : 'wl-in-l'); } };
A.wlNext = () => { haptic(); wlGo(WL[WL.indexOf(wlPage) + 1] || 'steps'); };
A.wlBack = () => wlGo(WL[Math.max(0, WL.indexOf(wlPage) - 1)]);
A.wlSkip = () => { haptic(); wlGo('steps'); };
A.wlRestSet = d => { S.settings.rest = S.settings.restFixed = +d.v; save(); haptic(); refreshSheet(); };
A.wlRest = d => { S.settings.rest = d.k === 'fixed' ? (+S.settings.restFixed || 90) : 'auto'; save(); haptic(); refreshSheet(); };
A.welcomeNext = () => { if (!gearSet()) A.gearOpen(); else if (!S.programs.length) A.quizOpen({ onb: 1 }); else if (!S.nutri.targets) A.macroQuiz({ onb: 1 }); else A.suppQuiz({ onb: 1 }); };
A.welcomeLater = () => { S.welcome = 'later'; closeSheet(); };
A.welcomeDone = () => { S.welcome = 'done'; closeSheet(); haptic(); };
// le choix suit partout où le sexe est déjà enregistré (macros, avatar)
A.wlSex = d => { const s = d.k === 'f' ? 'f' : 'm'; S.settings.sex = s; if (S.nutri.profile) S.nutri.profile.sex = s; if (gameReady()) S.game.sex = s; save(); haptic(); refreshSheet(); };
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
// v1.18 : dégradés des niveaux de la semaine (corps, anneau), partagés par tous les dessins de la page
document.body.insertAdjacentHTML('afterbegin', `<svg class="defs" aria-hidden="true" focusable="false"><defs>${[1, 2, 3, 4].map(i => `<linearGradient id="gp${i}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" style="stop-color:var(--p${i}a)"/><stop offset="1" style="stop-color:var(--p${i}b)"/></linearGradient>`).join('')}</defs></svg>`);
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
// ================= v1.36 : recettes proposées, thèmes de saison, rappels de séance, défis entre amis =================

// ---------- Recettes proposées (macros qui restent, frigo, aliments évités) ----------
const foodFr = n => FOODS.find(f => f.name.fr === n);
const RX = RECIPES.map(r => {
  const items = r.ing.map(([n, g]) => foodFr(n) && foodItem(foodFr(n), g)).filter(Boolean);
  const tot = sumLog(items), known = items.filter(x => MC.itemMicros(x));
  const mi = known.length ? MC.sumMicros(known.map(MC.itemMicros)) : null;
  const veg = r.ing.every(([n]) => foodFr(n)?.cat !== 'meat');
  return { ...r, items, tot, mi, veg, g: items.reduce((a, x) => a + x.g, 0) };
});
let rx = { mode: 'macros', cat: '', id: null, parts: 1 };
const rxBanned = r => r.ing.some(([n]) => S.nutri.ban?.[n]);
const rxName = r => L({ fr: r.name[0], en: r.name[1], it: r.name[2] });
const L3a = a => L({ fr: a[0], en: a[1], it: a[2] });
// Macros qui restent aujourd'hui (journal du jour affiché)
function rxLeft() {
  const tg = currentTargets(); if (!tg) return null;
  const tot = sumLog(S.nutri.log[nDay] || []);
  return { kcal: tg.kcal - tot.kcal, p: tg.p - tot.p, c: tg.c - tot.c, f: tg.f - tot.f };
}
// Portion conseillée : remplir les kcal qui restent pour un repas (900 kcal max pour un repas, 400 pour une collation), par quarts
function rxFit(r, left) {
  if (!left || left.kcal < 120) return 1;
  const cap = Math.min(left.kcal, r.t === 'snack' ? 400 : r.t === 'bf' ? 700 : 900);
  return Math.max(0.5, Math.min(r.t === 'main' ? 2 : 1.5, Math.round(cap / r.tot.kcal * 4) / 4));
}
// Moment de la journée : petit-déj le matin, collation l'après-midi, repas sinon (les autres restent visibles, juste plus bas)
const rxSlot = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? 'bf' : h >= 15 && h < 18 ? 'snack' : 'main'; };
// Score : rapport protéines / kcal proche de celui qui reste, pas de dépassement des kcal, bon moment de la journée
function rxScore(r, left) {
  const slot = nDay === dayKey(Date.now()) && !rx.cat && r.t !== rxSlot() ? 0.6 : 0;
  if (!left || left.kcal < 120) return -r.tot.p / r.tot.kcal * 10 + slot;
  const want = Math.max(0, left.p) / Math.max(1, left.kcal), has = r.tot.p / r.tot.kcal;
  const fit = rxFit(r, left), over = Math.max(0, r.tot.kcal * fit - left.kcal - 60) / 200;
  return Math.abs(has - want) * 10 + over - (left.p > 30 ? has * 3 : 0) + slot;
}
function rxList() {
  const left = rxLeft();
  let list = RX.filter(r => !rx.cat || r.t === rx.cat || (rx.cat === 'veg' && r.veg));
  const hid = list.filter(rxBanned).length; list = list.filter(r => !rxBanned(r));
  return { left, hid, list };
}
const rxRow = (r, sub, k = 1) => row({ title: esc(rxName(r)), sub, right: `<span class="mono">${nf(r.tot.kcal * k, 0)} kcal</span>`, a: 'rxOpen', data: { id: r.id }, chev: true });
const rxMac = (x, k = 1) => `${t('abP')} ${nf(x.p * k, 0)} g · ${t('abC')} ${nf(x.c * k, 0)} g · ${t('abF')} ${nf(x.f * k, 0)} g`;
function rxView() {
  if (rx.id) return rxDetail();
  let h = sheetHead(t('rxTitle'), '', doneBtn()) + '<div class="sheet-body">';
  h += `<div class="pad top"><div class="seg">${[['macros', 'rxModeMacros'], ['fridge', 'rxModeFridge'], ['ai', 'rxModeAi']].map(([k, l]) => `<button class="${rx.mode === k ? 'on' : ''}" data-a="rxMode" data-k="${k}">${t(l)}</button>`).join('')}</div></div>`;
  if (rx.mode === 'ai') return h + rxAiHtml() + '</div>';
  h += `<div class="chips">${[['', 'all'], ['bf', 'rxBf'], ['main', 'rxMain'], ['snack', 'rxSnack'], ['veg', 'rxVeg']].map(([k, l]) => `<button class="chip${rx.cat === k ? ' on' : ''}" data-a="rxCat" data-k="${k}">${t(l)}</button>`).join('')}</div>`;
  const { left, hid, list } = rxList();
  if (rx.mode === 'macros') {
    if (left) h += `<p class="foot top">${left.kcal > 120 ? t('rxLeft', nf(left.kcal, 0), nf(Math.max(0, left.p), 0)) : t('rxLeftNone')}</p>`;
    else h += `<div class="group top">${row({ title: `<span class="acc">${t('setTargets')}</span>`, sub: t('rxNoTargets'), a: 'openCalc', chev: true })}</div>`;
    const sorted = [...list].sort((a, b) => rxScore(a, left) - rxScore(b, left));
    h += `<div class="group top">${sorted.map(r => { const k = rxFit(r, left); return rxRow(r, (k !== 1 ? `<span class="acc">${t(k >= 2 ? 'rxPartsP' : 'rxParts', nf(k, 2))}</span> · ` : '') + rxMac(r.tot, k) + ` · ${t('aboutMin', r.min)}`, k); }).join('') || `<div class="empty">${t('noResult')}</div>`}</div>`;
  } else {
    const have = new Set(S.nutri.fridge || []);
    const miss = r => r.ing.filter(([n]) => !have.has(n)).map(([n]) => n);
    const ok = list.filter(r => !miss(r).length), one = list.filter(r => miss(r).length >= 1 && miss(r).length <= 2).sort((a, b) => miss(a).length - miss(b).length);
    h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.edit}</span><span class="acc">${t('rxFridgeEdit')}</span>`, sub: have.size ? tn('rxFridgeN', have.size) : t('rxFridgeSub'), a: 'rxFridge', chev: true })}</div>`;
    if (have.size) {
      h += sec(tn('rxCanDo', ok.length)) + `<div class="group">${ok.map(r => rxRow(r, rxMac(r.tot) + ` · ${t('aboutMin', r.min)}`)).join('') || `<div class="empty">${t('rxNoneYet')}</div>`}</div>`;
      if (one.length) h += sec(t('rxAlmost')) + `<div class="group">${one.map(r => rxRow(r, `<span class="need">${t('rxMissing', esc(miss(r).map(n => L(foodFr(n).name)).join(', ')))}</span>`)).join('')}</div>`;
    }
  }
  if (hid) h += `<p class="foot">${tn('rxHidden', hid)}</p>`;
  return h + `<p class="foot">${t('rxFoot')}</p></div>`;
}
function rxDetail() {
  const r = rxGet(rx.id), k = rx.parts;
  let h = sheetHead(rxName(r), `<button class="txt" data-a="rxBack">${ic.left}${t('rxBack')}</button>`, '') + '<div class="sheet-body">';
  if (r.ai) h += `<p class="foot top">${t('rxAiDetail')}</p>`;
  h += `<div class="rx-top"><b class="mono">${nf(r.tot.kcal * k, 0)} kcal</b><span>${rxMac(r.tot, k)} · ${t('abFib')} ${nf(r.tot.fib * k, 0)} g</span><span class="muted small">${t('aboutMin', r.min)}${r.veg ? ' · ' + t('rxVeg') : ''}</span></div>`;
  h += `<div class="pad"><div class="seg">${[0.5, 1, 1.5, 2].map(p => `<button class="${k === p ? 'on' : ''}" data-a="rxParts" data-k="${p}">${t('rxPartsN', nf(p, 1))}</button>`).join('')}</div></div>`;
  h += sec(t('rxIngr')) + `<div class="group">${r.items.map(x => { const b = banOf(foodFr(x.ref)); return row({ title: esc(foodName(x)) + (b ? ` <span class="tag">${t(BAN_TAG[b])}</span>` : ''), right: `<span class="mono">${nf(x.g * k, 0)} g</span>` }); }).join('')}</div><p class="foot">${t('rxCookedFoot')}</p>`;
  if (r.spices.length) h += sec(t('rxSpices')) + `<div class="group">${r.spices.map(s => `<div class="row"><div class="row-main"><div class="row-title">${esc(L3a(SPICES[s][0]))}</div><div class="row-sub wrap">${esc(L3a(SPICES[s][1]))}</div></div></div>`).join('')}</div><p class="foot">${t('rxSpiceFoot')}</p>`;
  h += sec(t('rxSteps')) + `<div class="group">${r.steps.map((s, i) => `<div class="row step"><span class="step-n">${i + 1}</span><div class="row-main"><div class="row-sub wrap">${esc(L3a(s))}</div></div></div>`).join('')}</div>`;
  h += `<div class="pad top"><button class="btn-primary" data-a="rxLog">${ic.plus}<span>${t('rxLogBtn')}</span></button></div>`;
  h += `<div class="pad"><button class="btn-tinted" data-a="rxSave">${t('rxSaveBtn')}</button></div><p class="foot">${t('rxSaveFoot')}</p><div class="pad"><button class="btn-tinted" data-a="shopAddRx">${ic.cart}<span>${t('shopAddRx')}</span></button></div>`;
  return h + '</div>';
}
A.recIdeas = () => { rx = { mode: rx.mode, cat: rx.cat, id: null, parts: 1 }; openSheet(rxView, { onClose: render }); };
A.rxMode = d => { rx.mode = d.k; haptic(); refreshSheet(); };
A.rxCat = d => { rx.cat = d.k; refreshSheet(); chipIntoView('rxCat'); };
A.rxOpen = d => { rx.id = d.id; const r = rxGet(d.id); rx.parts = rx.mode === 'macros' ? Math.max(0.5, Math.min(2, Math.round(rxFit(r, rxLeft()) * 2) / 2)) : 1; haptic(); refreshSheet(); const b = sheets.at(-1)?.wrap.querySelector('.sheet-body'); if (b) b.scrollTop = 0; };
A.rxBack = () => { rx.id = null; refreshSheet(); };
A.rxParts = d => { rx.parts = +d.k; haptic(); refreshSheet(); };
A.rxLog = () => {
  const r = rxGet(rx.id), k = rx.parts, r1 = v => Math.round(v * k * 10) / 10;
  const it = { name: rxName(r) + (k !== 1 ? ` (${t('rxPartsN', nf(k, 1))})` : ''), g: Math.round(r.g * k), kcal: r1(r.tot.kcal), p: r1(r.tot.p), c: r1(r.tot.c), f: r1(r.tot.f), fib: r1(r.tot.fib), rx: r.id };
  if (r.mi && r.items.every(x => MC.itemMicros(x))) it.mi = r.mi.map(v => Math.round(v * k * 1000) / 1000);
  addLog([it], fs.meal && sheets.length > 1 ? fs.meal : r.t === 'bf' || r.t === 'snack' ? r.t : mealNow()); save(); closeAll(); render(); haptic(); toast(t('rxLogged'));
};
A.rxSave = () => {
  const r = rxGet(rx.id), k = rx.parts;
  (S.nutri.recipes ||= []).push({ id: uid(), name: rxName(r), items: r.items.map(x => foodItem(foodFr(x.ref), Math.round(x.g * k))), cooked: '', parts: '' });
  save(); haptic(); toast(t('rxSaved'));
};
// Frigo / placards : on coche ce qu'on a (gardé d'une fois sur l'autre)
const RX_INGR = [...new Set(RECIPES.flatMap(r => r.ing.map(([n]) => n)))];
A.rxFridge = () => openSheet(() => {
  const have = new Set(S.nutri.fridge || []);
  const cats = Object.keys(FOOD_CATS).filter(c => RX_INGR.some(n => foodFr(n)?.cat === c));
  let h = sheetHead(t('rxFridgeTitle'), `<button class="txt" data-a="rxFridgeClear">${t('rxClear')}</button>`, doneBtn()) + `<div class="sheet-body"><p class="foot top">${t('rxFridgeFoot')}</p>`;
  for (const c of cats) {
    const ns = RX_INGR.filter(n => foodFr(n)?.cat === c).sort((a, b) => L(foodFr(a).name).localeCompare(L(foodFr(b).name), loc()));
    h += sec(catName(c)) + `<div class="group">${ns.map(n => { const on = have.has(n); return `<button class="row sd-row" data-a="rxHave" data-n="${esc(n)}" aria-pressed="${on}"><span class="sd-chk${on ? ' on' : ''}">${ic.check}</span><div class="row-main"><div class="row-title">${esc(L(foodFr(n).name))}</div></div></button>`; }).join('')}</div>`;
  }
  return h + `<p class="foot">${t('rxSpiceOpt')}</p></div>`;
}, { onClose: () => refreshSheet() });
A.rxHave = d => { const l = (S.nutri.fridge ||= []), i = l.indexOf(d.n); if (i < 0) l.push(d.n); else l.splice(i, 1); save(); haptic(); refreshSheet(); };
A.rxFridgeClear = async () => { if (!(S.nutri.fridge || []).length) return; const v = await ask(t('rxClearQ'), '', [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('rxClear'), value: 1, style: 'destructive' }]); if (v) { S.nutri.fridge = []; save(); refreshSheet(); } };

// ---------- Thèmes de saison (Noël en premier) : petit décor à côté des titres, et quelques flocons / confettis les jours de fête ----------
function easter(y) { // calcul grégorien (Meeus)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
// fete : true = jour(s) de fête (particules) ; sinon simple décor de saison
const SEASONS = {
  noel: { emo: '🎄', fete: true, fx: 'snow', label: 'seaNoel' },
  newyear: { emo: '🎆', fete: true, fx: 'confetti', label: 'seaNewYear' },
  valentine: { emo: '💝', fete: true, fx: 'hearts', label: 'seaValentine' },
  easter: { emo: '🥚', fete: true, fx: 'petals', label: 'seaEaster' },
  halloween: { emo: '🦇', fete: true, fx: 'bats', label: 'seaHalloween' },
  winter: { emo: '❄️', label: 'seaWinter' },
  spring: { emo: '🌸', label: 'seaSpring' },
  summer: { emo: '☀️', label: 'seaSummer' },
  autumn: { emo: '🍂', label: 'seaAutumn' },
};
let seaForce = null; // aperçu choisi dans les Réglages (pas enregistré)
function seasonAt(d = new Date()) {
  const md = (d.getMonth() + 1) * 100 + d.getDate(), y = d.getFullYear();
  if (md >= 1201 && md <= 1226) return 'noel';
  if (md >= 1230 || md <= 102) return 'newyear';
  if (md === 213 || md === 214) return 'valentine';
  const ea = easter(y), diff = Math.round((new Date(y, d.getMonth(), d.getDate()) - ea) / 864e5);
  if (diff >= -2 && diff <= 1) return 'easter';
  if (md >= 1025 && md <= 1031) return 'halloween';
  if (md >= 1227 || md < 320) return 'winter';
  if (md < 621) return 'spring';
  if (md < 923) return 'summer';
  return 'autumn';
}
function curSeason() {
  if (seaForce) return seaForce;
  const mode = S.settings.season || 'auto';
  if (mode === 'off') return null;
  const k = seasonAt();
  return mode === 'fetes' && !SEASONS[k].fete ? null : k;
}
let seaShown = '';
function applySeason(force) {
  const k = curSeason(), root = document.documentElement;
  if (k) { root.dataset.season = k; root.style.setProperty('--se', `"${SEASONS[k].emo}"`); } else { delete root.dataset.season; root.style.removeProperty('--se'); }
  let box = document.getElementById('season');
  const fx = k && SEASONS[k].fx;
  if (!fx || matchMedia('(prefers-reduced-motion: reduce)').matches) { box?.remove(); seaShown = ''; return; }
  if (!force && seaShown === k && box) return;
  seaShown = k; box?.remove();
  box = document.createElement('div'); box.id = 'season'; box.className = 'sea-' + fx; box.setAttribute('aria-hidden', 'true');
  const n = fx === 'bats' ? 6 : fx === 'hearts' ? 10 : 16, sym = { hearts: '♥', bats: '🦇', petals: '🌸' }[fx] || '';
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.style.cssText = `--x:${(Math.random() * 100).toFixed(1)}vw;--d:${(7 + Math.random() * 6).toFixed(1)}s;--w:${(-Math.random() * 8).toFixed(1)}s;--s:${(0.6 + Math.random() * 0.8).toFixed(2)};--dx:${(Math.random() * 60 - 30).toFixed(0)}px;--h:${Math.floor(Math.random() * 360)}`;
    if (sym) s.textContent = sym;
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => { if (box.isConnected) box.classList.add('end'); }, 26000); // il neige à l'ouverture, puis ça s'arrête tout seul
  setTimeout(() => { if (box.isConnected) box.remove(); }, 30000);
}
// Petit mot les vrais jours de fête, sous le titre d'Accueil
function seasonHello() {
  const k = curSeason(); if (!k || seaForce) return '';
  const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
  const key = k === 'noel' && (md === 1224 || md === 1225) ? 'helloNoel' : k === 'newyear' && (md === 1231 || md === 101) ? 'helloNewYear' : k === 'halloween' && md === 1031 ? 'helloHalloween' : k === 'easter' && Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - easter(d.getFullYear())) / 864e5) === 0 ? 'helloEaster' : '';
  return key ? `<p class="sea-hi">${t(key)}</p>` : '';
}
const seasonRows = () => `<div class="frow col-f"><span>${t('seaSet')}</span><div class="seg">${[['auto', 'seaAuto'], ['fetes', 'seaFetes'], ['off', 'seaOff']].map(([k, l]) => `<button class="${(S.settings.season || 'auto') === k ? 'on' : ''}" data-a="setSeason" data-k="${k}">${t(l)}</button>`).join('')}</div></div>${row({ title: `<span class="acc">${t('seaTry')}</span>`, right: seaForce ? esc(SEASONS[seaForce].emo + ' ' + t(SEASONS[seaForce].label)) : '', a: 'seaTry', chev: true })}`;
A.setSeason = d => { S.settings.season = d.k; seaForce = null; save(); applySeason(true); haptic(); render(); };
A.seaTry = async () => {
  const v = await menu(t('seaTry'), [{ label: t('seaBackAuto'), value: '_' }, ...Object.entries(SEASONS).map(([k, s]) => ({ label: s.emo + ' ' + t(s.label), value: k }))]);
  if (!v) return;
  seaForce = v === '_' ? null : v; applySeason(true); haptic(); render();
};

// ---------- Rappels de séance : fichier calendrier (.ics) avec alertes, ajouté au Calendrier de l'iPhone ----------
// Une web app gratuite ne peut pas programmer de notifications sans serveur : le Calendrier d'iOS, lui, sonne même appli fermée.
const RM_DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
let rmd = null;
A.remindOpen = () => {
  const st = S.settings.remind || {};
  rmd = { days: [...(st.days || [0, 2, 4])], time: st.time || '18:00', before: st.before ?? 15 };
  openSheet(remindView);
};
function remindView() {
  const dn = i => new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: 'short' }).replace('.', '');
  let h = sheetHead(t('remTitle'), cancelBtn(), '') + `<div class="sheet-body"><p class="foot top">${t('remIntro')}</p>`;
  h += sec(t('remDays')) + `<div class="pad"><div class="rm-days">${RM_DAYS.map((_, i) => `<button class="rm-day${rmd.days.includes(i) ? ' on' : ''}" data-a="rmDay" data-i="${i}">${esc(dn(i))}</button>`).join('')}</div></div>`;
  h += sec(t('remTime')) + `<div class="group"><label class="frow"><span>${t('remAt')}</span><input type="time" class="plain mono" value="${rmd.time}" data-c="rmTime"></label>
    <label class="frow"><span>${t('remAlert')}</span><select class="plain" data-c="rmBefore">${[0, 15, 30, 60].map(m => `<option value="${m}"${rmd.before === m ? ' selected' : ''}>${m ? t('remBeforeN', m) : t('remAtTime')}</option>`).join('')}</select></label></div>`;
  h += `<div class="pad top"><button class="btn-primary" data-a="rmMake"${rmd.days.length ? '' : ' disabled'}>${ic.clock}<span>${t('remMake')}</span></button></div>`;
  h += `<p class="foot">${t('remHow')}</p><p class="foot">${t('remChange')}</p>`;
  return h + '</div>';
}
A.rmDay = d => { const i = +d.i, k = rmd.days.indexOf(i); if (k < 0) rmd.days.push(i); else rmd.days.splice(k, 1); rmd.days.sort(); haptic(); refreshSheet(); };
C.rmTime = (d, el) => { if (/^\d\d:\d\d$/.test(el.value)) rmd.time = el.value; };
C.rmBefore = (d, el) => { rmd.before = +el.value; };
function icsText(days, time, before, mins) {
  const pad = n => String(n).padStart(2, '0'), [hh, mm] = time.split(':').map(Number), now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc2 = s => s.replace(/([,;\\])/g, '\\$1');
  const ev = days.map(i => {
    const d = new Date(now); d.setHours(hh, mm, 0, 0);
    const js = (i + 1) % 7; let add = (js - d.getDay() + 7) % 7; if (add === 0 && d < now) add = 7; d.setDate(d.getDate() + add);
    const dt = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
    return ['BEGIN:VEVENT', `UID:raptorgym-${RM_DAYS[i]}-${stamp}@raptor-gym`, `DTSTAMP:${stamp}`, `DTSTART:${dt}`, `DURATION:PT${mins}M`, `RRULE:FREQ=WEEKLY;BYDAY=${RM_DAYS[i]}`,
      `SUMMARY:${esc2(t('remEvent'))}`, `DESCRIPTION:${esc2(t('remEventDesc'))}`, `URL:${appUrl()}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc2(t('remEvent'))}`, `TRIGGER:-PT${before}M`, 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Raptor Gym//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
A.rmMake = async () => {
  if (!rmd.days.length) return;
  S.settings.remind = { days: [...rmd.days], time: rmd.time, before: rmd.before, made: Date.now() }; save();
  const p = followedProgram(), mins = p && p.days.length ? Math.round(p.days.reduce((a, d) => a + dayMins(d), 0) / p.days.length) : 60;
  const txt = icsText(rmd.days, rmd.time, rmd.before, mins), name = 'raptor-gym-rappels.ics';
  const file = new File([txt], name, { type: 'text/calendar' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); closeSheet(); toast(t('remDone')); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  closeSheet(); toast(t('remDone'));
};
const remindSub = () => { const r = S.settings.remind; if (!r?.made) return t('remSub'); const dn = i => new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: 'short' }).replace('.', ''); return r.days.map(dn).join(', ') + ' · ' + r.time; };

// ---------- v1.59 : vraies notifications (Web Push + Worker Cloudflare gratuit, dossier worker/) ----------
// L'appli s'abonne au Web Push d'Apple, envoie au Worker l'abonnement + les rappels voulus ; le Worker les pousse à l'heure (cron 15 min).
const PUSH_URL = 'https://raptor-gym-push.925th8zhmz.workers.dev';
const PUSH_OWN = 'raptorgym.pushOwner', PUSH_EP = 'raptorgym.pushEp', PUSH_SIG = 'raptorgym.pushSig', PUSH_SIGT = 'raptorgym.pushSigT';
const PUSH_MEALS = ['breakfast', 'lunch', 'snack', 'dinner'];
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* plein */ } };
const canPush = () => canNotif() && 'PushManager' in window;
const hm2m = x => { const [h, m] = String(x).split(':').map(Number); return h * 60 + m; };
const m2hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const PUSH_DEF = () => ({ on: false, session: { on: true, time: '18:00', days: null }, breakfast: { on: true, time: '08:00' }, lunch: { on: true, time: '12:30' }, snack: { on: false, time: '16:30' }, dinner: { on: true, time: '19:30' }, water: { on: false, from: '08:00', to: '21:00', n: 5 }, backup: { on: true, time: '18:00', day: 6 }, weigh: { on: true, time: '07:30' } });
function pushS() {
  const d = PUSH_DEF(), s = S.settings.push || {}, o = { ...d, ...s };
  ['session', 'breakfast', 'lunch', 'snack', 'dinner', 'water', 'backup', 'weigh'].forEach(k => { o[k] = { ...d[k], ...(s[k] || {}) }; });
  if (!o.session.days) o.session.days = [...(S.settings.remind?.days || [0, 2, 4])];
  if (!o.session.times || typeof o.session.times !== 'object') o.session.times = {};
  return o;
}
const pushSave = p => { S.settings.push = p; save(); };
const sessTime = (p, i) => (/^\d\d:\d\d$/.test(p.session.times[i]) ? p.session.times[i] : p.session.time); // v1.60 : une heure par jour de séance
const pushActive = () => !!pushS().on && lsGet(PUSH_OWN) === PR.cur && canPush() && Notification.permission === 'granted';
function waterTimes(w) {
  const a = hm2m(w.from), b = Math.max(a, hm2m(w.to)), n = Math.max(1, Math.min(8, +w.n || 1));
  const r5 = m => Math.min(23 * 60 + 55, Math.round(m / 5) * 5);
  const out = n === 1 ? [r5((a + b) / 2)] : Array.from({ length: n }, (_, i) => r5(a + (b - a) * i / (n - 1)));
  return [...new Set(out)].map(m2hm);
}
function pushReminders() {
  const p = pushS(), r = [], all = '1,2,3,4,5,6,7';
  if (p.session.on && p.session.days.length && !curPause()) { // v1.89 : pas de rappel de séance pendant une pause
    const by = {}; // heure → jours (un rappel par heure distincte ; le serveur gère déjà plusieurs heures pour un même type)
    p.session.days.forEach(i => { (by[sessTime(p, i)] = by[sessTime(p, i)] || []).push(i + 1); });
    Object.keys(by).sort().forEach(tm => r.push({ kind: 'session', time: tm, days: by[tm].join(','), title: t('pushT_session'), body: t('pushB_session'), url: './' }));
  }
  PUSH_MEALS.forEach(k => { if (p[k].on && !curPause(true)) r.push({ kind: k, time: p[k].time, days: all, title: t('pushT_' + k), body: t('pushB_' + k), url: './?add=' + k }); });
  if (p.water.on) waterTimes(p.water).forEach(tm => r.push({ kind: 'water', time: tm, days: all, title: t('pushT_water'), body: t('pushB_water'), url: './?add=water' }));
  // v1.61 : sauvegarde, le jour choisi, seulement 14 jours après le dernier export (from) ; rien tant qu'il n'y a aucune séance
  if (p.backup.on && (S.lastBackup || S.workouts.length)) r.push({ kind: 'backup', time: p.backup.time, days: String(p.backup.day + 1), from: S.lastBackup ? dayKey(S.lastBackup + 14 * 864e5) : '', title: t('pushT_backup'), body: t('pushB_backup'), url: './?add=backup' });
  if (p.weigh.on && wgDays().length && latestBw() > 0 && !curPause(true)) r.push({ kind: 'weigh', time: p.weigh.time, days: wgDays().map(i => i + 1).join(','), title: t('pushT_weigh'), body: t('pushB_weigh'), url: './?add=weigh' }); // v2.6
  return r;
}
const pushSub = () => pushActive() ? t('pushSubOn', pushReminders().length === 1 ? t('pushCount1') : t('pushCountN', pushReminders().length)) : t('pushSubOff');
const b64uBytes = x => { x = x.replace(/-/g, '+').replace(/_/g, '/'); while (x.length % 4) x += '='; const b = atob(x); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushPost(path, body) {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
  try {
    const r = await fetch(PUSH_URL + path, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: ac.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error('push ' + r.status), { status: r.status, data: j });
    return j;
  } finally { clearTimeout(to); }
}
// Abonnement au Web Push. La permission doit être demandée tout de suite après le toucher (avant tout réseau).
async function pushSubscribe() {
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') throw 'denied';
  const reg = await navigator.serviceWorker.ready;
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
  let key;
  try { key = (await (await fetch(PUSH_URL + '/', { signal: ac.signal })).json()).vapid; } finally { clearTimeout(to); }
  if (!key) throw new Error('no key');
  const kb = b64uBytes(key);
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    const cur = sub.options && sub.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
    if (!cur || cur.length !== kb.length || cur.some((v, i) => v !== kb[i])) { await sub.unsubscribe(); sub = null; }
  }
  return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kb });
}
// Envoie au serveur la liste des rappels (remplace la précédente). Sans changement : au plus une fois par semaine.
async function pushSync(force) {
  if (!pushActive()) return;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await pushSubscribe().catch(() => null);
  if (!sub) return;
  lsSet(PUSH_EP, sub.endpoint);
  const body = { subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, reminders: pushReminders() };
  const sig = JSON.stringify(body);
  if (!force && lsGet(PUSH_SIG) === sig && Date.now() - (+lsGet(PUSH_SIGT) || 0) < 6 * 864e5) return;
  await pushPost('/subscribe', body);
  lsSet(PUSH_SIG, sig); lsSet(PUSH_SIGT, String(Date.now()));
}
let pushTimer = null;
const pushSyncSoon = () => { clearTimeout(pushTimer); pushTimer = setTimeout(() => pushSync(true).catch(() => {}), 1500); };
async function pushOff() {
  const p = pushS(); p.on = false; pushSave(p);
  if (lsGet(PUSH_OWN) !== PR.cur) return;
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { await pushPost('/unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
  } catch (e) { /* rien */ }
  lsSet(PUSH_OWN, null); lsSet(PUSH_EP, null); lsSet(PUSH_SIG, null);
}
// Repas déjà ajouté au journal : le serveur ne relance pas (aucune donnée de repas n'est envoyée, juste « fait »).
let pushLogN = null;
function pushMealNow() {
  const p = pushS(), d = new Date(), now = d.getHours() * 60 + d.getMinutes();
  let best = null;
  PUSH_MEALS.forEach(k => { if (!p[k].on) return; const df = now - hm2m(p[k].time); if (df >= -90 && df <= 150 && (!best || Math.abs(df) < best[1])) best = [k, Math.abs(df)]; });
  return best && best[0];
}
function pushWatchLog() {
  const day = dayKey(Date.now()), n = ((S.nutri && S.nutri.log && S.nutri.log[day]) || []).filter(x => !x.sup).length;
  if (!pushLogN || pushLogN.day !== day) { pushLogN = { day, n: pushLogN ? 0 : n }; if (pushLogN.n === n) return; }
  if (n > pushLogN.n && pushActive()) { const k = pushMealNow(), ep = lsGet(PUSH_EP); if (k && ep) pushPost('/done', { endpoint: ep, kind: k, day }).catch(() => {}); }
  pushLogN.n = n;
}
A.pushOpen = () => openSheet(pushView);
function pushView() {
  const p = pushS();
  let h = sheetHead(t('pushTitle'), '', doneBtn()) + `<div class="sheet-body"><p class="foot top">${t('pushIntro')}</p>`;
  if (!canPush()) return h + `<p class="foot">${t('notifNeedHome')}</p></div>`;
  const act = pushActive(), denied = Notification.permission === 'denied', own = lsGet(PUSH_OWN);
  h += `<div class="group"><label class="frow"><span>${t('pushMaster')}</span><input type="checkbox" switch class="switch" data-c="pushMaster"${act ? ' checked' : ''}${denied ? ' disabled' : ''}></label></div>`;
  if (denied) h += `<p class="foot">${t('pushDenied')}</p>`;
  else if (!act && own && own !== PR.cur) h += `<p class="foot">${t('pushOwnerOther')}</p>`;
  if (act) {
    const dn = i => new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: 'short' }).replace('.', '');
    const sw = k => `<input type="checkbox" switch class="switch" data-c="pushOn" data-k="${k}"${p[k].on ? ' checked' : ''}>`;
    const tm = (k, v, lab) => `<label class="frow"><span>${lab || t('pushAt')}</span><input type="time" class="plain mono" value="${v}" data-c="pushTime" data-k="${k}"></label>`;
    const dl = i => { const x = new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: 'long' }); return x.charAt(0).toUpperCase() + x.slice(1); };
    h += sec(t('pushSession')) + `<div class="group"><label class="frow"><span>${t('pushSession')}</span>${sw('session')}</label></div>`;
    if (p.session.on) h += `<div class="pad"><div class="rm-days">${RM_DAYS.map((_, i) => `<button class="rm-day${p.session.days.includes(i) ? ' on' : ''}" data-a="pushDay" data-i="${i}">${esc(dn(i))}</button>`).join('')}</div></div><div class="group">${p.session.days.map(i => `<label class="frow"><span>${esc(dl(i))}</span><input type="time" class="plain mono" value="${sessTime(p, i)}" data-c="pushDayTime" data-i="${i}"></label>`).join('')}</div>`;
    h += sec(t('pushMeals')) + `<div class="group">${PUSH_MEALS.map(k => `<label class="frow"><span>${t('push' + k[0].toUpperCase() + k.slice(1))}</span>${sw(k)}</label>${p[k].on ? tm(k, p[k].time) : ''}`).join('')}</div>`;
    h += sec(t('pushWater')) + `<div class="group"><label class="frow"><span>${t('pushWater')}</span>${sw('water')}</label>${p.water.on ? `<label class="frow"><span>${t('pushWaterFrom')}</span><input type="time" class="plain mono" value="${p.water.from}" data-c="pushWater" data-f="from"></label><label class="frow"><span>${t('pushWaterTo')}</span><input type="time" class="plain mono" value="${p.water.to}" data-c="pushWater" data-f="to"></label><label class="frow"><span>${t('pushWaterN')}</span><select class="plain" data-c="pushWater" data-f="n">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}"${+p.water.n === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}</div>`;
    h += sec(t('wgTitle')) + `<div class="group"><label class="frow"><span>${t('wgNotif')}</span>${sw('weigh')}</label>${p.weigh.on ? tm('weigh', p.weigh.time) : ''}${row({ title: t('wgFreq'), sub: wgSub(), a: 'wgOpen', chev: true })}</div>`;
    h += sec(t('pushBackup')) + `<div class="group"><label class="frow"><span>${t('pushBackup')}</span>${sw('backup')}</label>${p.backup.on ? `<label class="frow"><span>${t('pushDayLab')}</span><select class="plain" data-c="pushBackupDay">${[0, 1, 2, 3, 4, 5, 6].map(i => `<option value="${i}"${p.backup.day === i ? ' selected' : ''}>${esc(dl(i))}</option>`).join('')}</select></label>${tm('backup', p.backup.time)}` : ''}</div><p class="foot">${t('pushBackupFoot')}</p>`;
    h += `<div class="pad top"><button class="btn-primary" data-a="pushTest">${ic.bell}<span>${t('pushTest')}</span></button></div>`;
  }
  return h + `<p class="foot">${t('pushFoot')}</p><p class="foot">${t('pushFoot2')}</p></div>`;
}
C.pushMaster = async (d, el) => {
  if (el.checked) {
    try {
      await pushSubscribe();
      const p = pushS(); p.on = true; pushSave(p); lsSet(PUSH_OWN, PR.cur);
      await pushSync(true);
      toast(t('pushOnDone'));
    } catch (e) {
      const p = pushS(); p.on = false; pushSave(p); if (lsGet(PUSH_OWN) === PR.cur) lsSet(PUSH_OWN, null);
      toast(t(e === 'denied' ? 'pushDeniedToast' : 'pushFail'));
    }
  } else await pushOff();
  refreshSheet(); render();
};
C.pushOn = (d, el) => { const p = pushS(); p[d.k].on = el.checked; pushSave(p); pushSyncSoon(); refreshSheet(); render(); };
C.pushTime = (d, el) => { if (!/^\d\d:\d\d$/.test(el.value)) return; const p = pushS(); p[d.k].time = el.value; pushSave(p); pushSyncSoon(); };
C.pushDayTime = (d, el) => { if (!/^\d\d:\d\d$/.test(el.value)) return; const p = pushS(); p.session.days.forEach(j => { p.session.times[j] = sessTime(p, j); }); p.session.times[+d.i] = el.value; p.session.time = el.value; // les autres jours gardent leur heure ; la dernière heure choisie sert aux jours ajoutés ensuite
  pushSave(p); pushSyncSoon(); }; // v1.60
C.pushBackupDay = (d, el) => { const p = pushS(); p.backup.day = +el.value; pushSave(p); pushSyncSoon(); }; // v1.61
C.pushWater = (d, el) => {
  const p = pushS();
  if (d.f === 'n') p.water.n = +el.value; else if (/^\d\d:\d\d$/.test(el.value)) p.water[d.f] = el.value; else return;
  pushSave(p); pushSyncSoon();
};
A.pushDay = d => { const p = pushS(), i = +d.i, k = p.session.days.indexOf(i); if (k < 0) p.session.days.push(i); else if (p.session.days.length > 1) { p.session.days.splice(k, 1); delete p.session.times[i]; } p.session.days.sort(); pushSave(p); pushSyncSoon(); haptic(); refreshSheet(); };
A.pushTest = async () => {
  const ep = lsGet(PUSH_EP); if (!ep) return;
  try { await pushSync(true); await pushPost('/test', { endpoint: ep, title: 'Raptor Gym', body: t('pushTestBody') }); toast(t('pushTestSent')); }
  catch (e) { toast(t(e && e.status === 429 ? 'pushTestWait' : 'pushTestFail')); }
};
// Toucher une notification : le service worker prévient l'appli (déjà ouverte) ou l'ouvre avec ?add=…
function pushGo(u) {
  let a = null; try { a = new URL(u, location.href).searchParams.get('add'); } catch (e) { return; }
  if (!a) return;
  // v1.61 : iOS exige un toucher pour le partage, on ouvre donc Réglages → Données (bouton Exporter)
  if (a === 'backup') { closeAll(); tab = 'settings'; setSub = 'data'; window.scrollTo(0, 0); render(true); return; }
  if (a === 'weigh') { progSeg = 'body'; questTab('progress', () => A.addBody()); return; } // v2.6
  nDay = dayKey(Date.now());
  if (a === 'water') questTab('nutrition'); else questTab('nutrition', () => A.addFood());
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'push-open') pushGo(e.data.url); });


// ---------- Défis entre amis (par code, sans serveur : chacun garde ses données) ----------
// Types : record (1RM estimé) sur un exercice, max de reps à un poids, volume ou séances d'une même semaine (lundi → dimanche)
const CH_TYPES = [['e1rm', 'chE1rm'], ['reps', 'chReps'], ['vol', 'chVol'], ['sess', 'chSess']];
const chWeekEnd = c => c.ws + 7 * 864e5;
function chValue(c) {
  if (c.ty === 'e1rm') return Math.round(E.records(E.sessionsFor(S.workouts, c.ex)).e1rm * 10) / 10;
  if (c.ty === 'reps') { let b = 0; S.workouts.forEach(w => w.exercises.forEach(e => { if (e.exId === c.ex) E.workSets(e).forEach(s => { if ((pn(s.w) || 0) >= c.w) b = Math.max(b, pn(s.r) || 0); }); })); return b; }
  const ws = S.workouts.filter(w => w.start >= c.ws && w.start < chWeekEnd(c));
  return c.ty === 'vol' ? Math.round(ws.reduce((a, w) => a + E.volume(w), 0)) : ws.length;
}
const chFmt = (c, v) => c.ty === 'e1rm' || c.ty === 'vol' ? kw(v, c.ty === 'vol' ? 0 : 1) : c.ty === 'reps' ? tn('nReps', v) : tn('pillSessions', v).replace(/^/, v + ' ');
function chTitle(c) {
  if (c.ty === 'e1rm') return t('chTitleE1rm', exName(c.ex));
  if (c.ty === 'reps') return t('chTitleReps', exName(c.ex), nf(c.w));
  return t(c.ty === 'vol' ? 'chTitleVol' : 'chTitleSess', dStr(c.ws, { day: 'numeric', month: 'short' }), dStr(chWeekEnd(c) - 864e5, { day: 'numeric', month: 'short' }));
}
const chOver = c => (c.ty === 'vol' || c.ty === 'sess') && Date.now() >= chWeekEnd(c);
function chLead(c) {
  const me = chValue(c), ops = Object.entries(c.op || {}).map(([n, o]) => ({ n, v: o.v }));
  if (!ops.length) return t('chWaiting');
  const best = ops.reduce((a, b) => (b.v > a.v ? b : a));
  if (me > best.v) return t(chOver(c) ? 'chWon' : 'chLead', chFmt(c, me - best.v).replace(/^\d+ /, m => m));
  if (me === best.v) return t('chTie');
  return t(chOver(c) ? 'chLost' : 'chBehind', esc(best.n), chFmt(c, best.v - me));
}
async function chNick() {
  if (S.settings.nick) return S.settings.nick;
  const v = (await askText(t('chNickQ'), { placeholder: t('chNickPh'), msg: t('chNickMsg') }) || '').trim().slice(0, 20);
  if (!v) return null;
  S.settings.nick = v; save(); return v;
}
A.chOpen = () => openSheet(() => {
  const cs = S.challenges || [];
  let h = sheetHead(t('chTitle'), '', doneBtn()) + `<div class="sheet-body"><p class="foot top">${t('chIntro')}</p>`;
  h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.plus}</span><span class="acc">${t('chNew')}</span>`, a: 'chNew', chev: true })}${row({ title: `<span class="row-ic">${ic.share}</span><span class="acc">${t('chGot')}</span>`, a: 'openImport', chev: true })}</div>`;
  if (cs.length) h += sec(t('chMine')) + `<div class="group">${[...cs].reverse().map(c => row({ title: esc(chTitle(c)), sub: `${t('chYou')} : ${chFmt(c, chValue(c))} · ${chLead(c)}`, a: 'chDetail', data: { id: c.id }, chev: true })).join('')}</div>`;
  if (S.settings.nick) h += `<p class="foot">${t('chNickNow', esc(S.settings.nick))} <button class="txt acc inline" data-a="chNickEdit">${t('edit')}</button></p>`;
  return h + `<p class="foot">${t('chFoot')}</p></div>`;
});
A.chNickEdit = async () => { const v = (await askText(t('chNickQ'), { value: S.settings.nick || '' }) || '').trim().slice(0, 20); if (v) { S.settings.nick = v; save(); refreshSheet(); } };
A.chNew = async () => {
  const ty = await menu(t('chNew'), CH_TYPES.map(([k, l]) => ({ label: t(l), value: k })));
  if (!ty) return;
  const nick = await chNick(); if (!nick) return;
  const make = (ex, w) => {
    const c = { id: uid(), ty, ex: ex || null, w: w || 0, ws: E.weekStart(Date.now()), by: nick, at: Date.now(), op: {} };
    (S.challenges ||= []).push(c); save(); haptic(); refreshSheet(); A.chDetail({ id: c.id }); setTimeout(() => A.chSend({ id: c.id }), 450);
  };
  if (ty === 'vol' || ty === 'sess') { make(); return; }
  openPicker(async ex => {
    if (ty === 'e1rm') { make(ex); return; }
    const v = await askText(t('chRepsW', exName(ex)), { numeric: true, placeholder: '60', msg: t('chRepsWMsg') });
    const w = wIn(v); if (!(w > 0)) return; make(ex, w);
  });
};
A.chDetail = d => openSheet(() => {
  const c = (S.challenges || []).find(x => x.id === d.id); if (!c) return sheetHead('', '', doneBtn());
  const me = chValue(c), ops = Object.entries(c.op || {}).sort((a, b) => b[1].v - a[1].v);
  const all = [{ n: S.settings.nick || t('chYou'), v: me, me: true }, ...ops.map(([n, o]) => ({ n, v: o.v, at: o.at }))].sort((a, b) => b.v - a.v);
  let h = sheetHead(t('chOne'), '', doneBtn()) + `<div class="sheet-body"><h2 class="ch-h">${esc(chTitle(c))}</h2><p class="foot center">${chLead(c)}</p>`;
  h += `<div class="group top">${all.map((x, i) => row({ title: `<span class="ch-rank">${i + 1}</span>${esc(x.n)}${x.me ? ` <span class="tag acc">${t('chYou')}</span>` : ''}`, sub: x.at ? t('chAt', dStr(x.at, { day: 'numeric', month: 'short' })) : '', right: `<span class="mono">${chFmt(c, x.v)}</span>` })).join('')}</div>`;
  if (chOver(c)) h += `<p class="foot">${t('chOverFoot')}</p>`;
  h += `<div class="pad top"><button class="btn-primary" data-a="chSend" data-id="${c.id}">${ic.share}<span>${t('chSend')}</span></button></div><p class="foot">${t('chSendFoot')}</p>`;
  h += `<div class="pad"><button class="btn-tinted danger-t" data-a="chDel" data-id="${c.id}">${t('chDel')}</button></div>`;
  return h + '</div>';
}, { onClose: () => refreshSheet() });
A.chSend = async d => {
  const c = (S.challenges || []).find(x => x.id === d.id); if (!c) return;
  const nick = await chNick(); if (!nick) return;
  const code = E.encodeShare({ d: 1, id: c.id, ty: c.ty, ex: c.ex, w: c.w, ws: c.ws, by: c.by, n: nick, v: chValue(c), at: Date.now(), xn: c.ex ? exName(c.ex) : '' });
  shareText(t('chMsg', chTitle(c), chFmt(c, chValue(c)), appUrl()) + '\n\n' + code);
};
A.chDel = async d => {
  const v = await ask(t('chDelQ'), '', [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (!v) return; S.challenges = (S.challenges || []).filter(x => x.id !== d.id); save(); closeSheet();
};
// Code reçu : nouveau défi, ou score d'un ami pour un défi qu'on a déjà
function importChallenge(pl) {
  if (!pl.id || !CH_TYPES.some(x => x[0] === pl.ty) || typeof pl.n !== 'string' || !(+pl.v >= 0)) { toast(t('importNoCode')); return; }
  if ((pl.ty === 'e1rm' || pl.ty === 'reps') && !exById(pl.ex)) { toast(t('chUnknownEx', pl.xn || pl.ex)); return; }
  const cs = (S.challenges ||= []);
  let c = cs.find(x => x.id === pl.id);
  if (!c) { c = { id: pl.id, ty: pl.ty, ex: pl.ex || null, w: +pl.w || 0, ws: +pl.ws || E.weekStart(Date.now()), by: String(pl.by || pl.n).slice(0, 20), at: Date.now(), op: {} }; cs.push(c); }
  const n = String(pl.n).slice(0, 20);
  if (n === S.settings.nick) { toast(t('chOwnCode')); return; }
  c.op[n] = { v: +pl.v, at: +pl.at || Date.now() };
  save(); closeAll(); tab = 'progress'; progSeg = 'records'; render(); haptic(); toast(t('chImported', n));
  A.chOpen(); A.chDetail({ id: c.id });
}

// ================= v1.37 : saisons refaites (bandeau animé, halo, guirlande, calendrier de l'Avent, défi du mois), halo par onglet,
// récupération par muscle, régularité, statistiques, forme du jour, eau, semaine en anneaux, import Strong / Hevy =================

// ---------- Halo de couleur derrière la page (idée Tekio) : une couleur par onglet, celle de la saison quand il y en a une ----------
const HALO_TAB = { workout: ['var(--accent)', 'var(--accent)'], progress: ['#34C759', '#30B0C7'], nutrition: ['#FFCC00', '#FF2D55'], avatar: ['#AF52DE', '#5E5CE6'], settings: ['#8E8E93', 'var(--accent)'] };
const SEA_PAL = { noel: ['#E0263A', '#1FA35B'], newyear: ['#FFD60A', '#7D5CFF'], valentine: ['#FF2D55', '#FF7AA8'], easter: ['#7FD4FF', '#FFD60A'], halloween: ['#8E44FF', '#3DDC84'],
  winter: ['#5AC8FA', '#7D9BFF'], spring: ['#FF7AB6', '#7FDB8A'], summer: ['#FFD60A', '#32ADE6'], autumn: ['#C0392B', '#D4A017'] };
function applyHalo() {
  const root = document.documentElement;
  let el = document.getElementById('halo');
  if (S.settings.halo === false || curLook() === 'mono') { delete root.dataset.halo; el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'halo'; el.setAttribute('aria-hidden', 'true'); document.body.prepend(el); }
  root.dataset.halo = '1'; root.dataset.htab = tab;
  // v1.53 : l'esthétique passe devant la saison (avant, en décembre, le halo de Noël masquait tout) et chaque onglet a ses couleurs
  const k = curSeason(), L = LOOKS[curLook()], T0 = HALO_TAB[tab] || HALO_TAB.workout;
  let a, b;
  if (L.halos && lookAccOn()) [a, b] = curLook() === 'iris' && irisAcc() !== 'lav' ? ['var(--accent)', L.halo[1]] : L.halos[tab] || L.halo;
  else if (k) [a, b] = tab === 'workout' ? SEA_PAL[k] : [SEA_PAL[k][tab === 'nutrition' || tab === 'settings' ? 1 : 0], T0[0]];
  else [a, b] = T0;
  root.style.setProperty('--h1', a); root.style.setProperty('--h2', b);
}
C.setSeaBanner = (d, el) => { S.settings.seaBanner = el.checked; save(); haptic(); };
C.setMch = (d, el) => { S.settings.mch = el.checked; save(); haptic(); };
C.setHalo = (d, el) => { S.settings.halo = el.checked; save(); applyHalo(); haptic(); };

// ---------- Saisons : bandeau illustré et animé en haut d'Accueil ----------
function srand(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const f1 = n => n.toFixed(1);
const svStars = (r, n, h = 90) => Array.from({ length: n }, () => `<circle class="tw" cx="${f1(r() * 360)}" cy="${f1(r() * h)}" r="${f1(0.5 + r() * 1.1)}" fill="#fff" style="animation-delay:${f1(-r() * 4)}s"/>`).join('');
const svSnow = (r, n) => Array.from({ length: n }, () => `<circle class="sf" cx="${f1(r() * 360)}" cy="-6" r="${f1(1 + r() * 1.8)}" fill="#fff" style="--d:${f1(5 + r() * 6)}s;--w:${f1(-r() * 10)}s;--dx:${f1(r() * 30 - 15)}px"/>`).join('');
const svHeart = (x, y, s, fill, cls = '', st = '') => `<path class="${cls}" style="${st}" fill="${fill}" transform="translate(${f1(x)} ${f1(y)}) scale(${s})" d="M0 4C0-2 8-3 8 3 8-3 16-2 16 4 16 10 8 14 8 16 8 14 0 10 0 4Z"/>`;
const svLeaf = (fill) => `<path fill="${fill}" d="M0-7C5-5 6 2 0 7-6 2-5-5 0-7Z"/><path d="M0-7V8" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>`;
function svTree(x, y, s, lights) { // sapin décoré
  const g = `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="40" width="10" height="12" fill="#5a3a22"/>
    <path d="M0-46 L-34 42 H34Z" fill="#17603b"/><path d="M0-46 L-26 14 H26Z" fill="#1f7a4b"/><path d="M0-46 L-16-12 H16Z" fill="#279058"/>
    <path d="M-34 42 Q-20 36-6 42 Q8 36 20 42 Q28 38 34 42" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/><path d="M-26 14 Q-12 9 0 14 Q12 9 26 14" stroke="#fff" stroke-width="2.4" fill="none" opacity=".85"/>`;
  const cols = ['#FF3B30', '#FFD60A', '#34C759', '#0A84FF', '#FF2D55', '#FFFFFF'];
  const pts = [[-12, -20], [9, -16], [-3, -6], [14, 0], [-17, 4], [5, 8], [-22, 22], [-6, 24], [11, 20], [24, 28], [-28, 36], [-12, 36], [3, 34], [18, 38]];
  const b = lights ? pts.map(([px, py], i) => `<circle class="bulb" cx="${px}" cy="${py}" r="2.6" fill="${cols[i % cols.length]}" style="animation-delay:${(i * 0.37 % 1.6).toFixed(2)}s"/>`).join('') : '';
  return g + `<path d="M-14-22 Q0-14 14-26 M-22 2 Q0 12 22-2 M-30 30 Q0 40 30 24" stroke="#d6b04a" stroke-width="1.2" fill="none" opacity=".7"/>` + b +
    `<path class="star-gl" fill="#FFD60A" d="M0-58 3-50 11-50 5-45 7-37 0-42-7-37-5-45-11-50-3-50Z"/></g>`;
}
const SCN = {
  noel: r => `<defs><linearGradient id="sgN" x2="0" y2="1"><stop offset="0" stop-color="#0a1836"/><stop offset="1" stop-color="#27477f"/></linearGradient><radialGradient id="sgM"><stop offset="0" stop-color="#fff8d8" stop-opacity=".55"/><stop offset="1" stop-color="#fff8d8" stop-opacity="0"/></radialGradient></defs>
    <rect width="360" height="160" fill="url(#sgN)"/>${svStars(r, 26)}<circle cx="236" cy="30" r="30" fill="url(#sgM)"/><circle cx="236" cy="30" r="11" fill="#f6f0d4"/>
    <path d="M150 112 l12-26 12 26z M168 118 l10-22 10 22z" fill="#123f2a" opacity=".8"/>
    <path d="M0 122 Q80 98 170 118 T360 108 V160 H0Z" fill="#dce8f7"/><path d="M0 136 Q110 118 230 134 T360 128 V160 H0Z" fill="#fff"/>
    ${svTree(300, 82, 1.05, true)}<g transform="translate(262 128)"><rect width="16" height="13" rx="1.5" fill="#E0263A"/><rect x="6.5" width="3" height="13" fill="#FFD60A"/><rect x="20" y="3" width="13" height="10" rx="1.5" fill="#0A84FF"/><rect x="25" y="3" width="3" height="10" fill="#fff"/></g>${svSnow(r, 34)}`,
  newyear: r => {
    let sky = `<defs><linearGradient id="sgY" x2="0" y2="1"><stop offset="0" stop-color="#0d0726"/><stop offset="1" stop-color="#2f1f63"/></linearGradient></defs><rect width="360" height="160" fill="url(#sgY)"/>${svStars(r, 22, 80)}`;
    const fw = [[250, 46, '#FFD60A', 0], [320, 30, '#FF2D55', 0.9], [190, 34, '#5AC8FA', 1.7], [290, 70, '#BF5AF2', 2.4]];
    sky += fw.map(([x, y, c, dl]) => `<g transform="translate(${x} ${y})"><g class="fw" style="animation-delay:${dl}s">${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return `<line x1="${f1(Math.cos(a) * 4)}" y1="${f1(Math.sin(a) * 4)}" x2="${f1(Math.cos(a) * 22)}" y2="${f1(Math.sin(a) * 22)}" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="${f1(Math.cos(a) * 26)}" cy="${f1(Math.sin(a) * 26)}" r="1.4" fill="${c}"/>`; }).join('')}</g></g>`).join('');
    let x = 120, city = '';
    while (x < 360) { const w = 14 + r() * 18, h = 24 + r() * 46; city += `<rect x="${f1(x)}" y="${f1(160 - h)}" width="${f1(w)}" height="${f1(h)}" fill="#0a061c"/>`; for (let wy = 160 - h + 5; wy < 154; wy += 7) for (let wx = x + 3; wx < x + w - 4; wx += 6) if (r() < 0.35) city += `<rect class="${r() < 0.3 ? 'tw' : ''}" x="${f1(wx)}" y="${f1(wy)}" width="2.4" height="3" fill="#FFD66B" style="animation-delay:${f1(-r() * 4)}s"/>`; x += w + 1; }
    return sky + city;
  },
  valentine: r => `<defs><linearGradient id="sgV" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7aa1"/><stop offset="1" stop-color="#a3124a"/></linearGradient></defs><rect width="360" height="160" fill="url(#sgV)"/>
    ${Array.from({ length: 14 }, () => svHeart(150 + r() * 210, 150, 0.5 + r() * 0.9, r() < 0.5 ? '#fff' : '#ffd0de', 'hr', `--d:${f1(5 + r() * 5)}s;--w:${f1(-r() * 9)}s;opacity:.85`)).join('')}
    <g class="beat" style="transform-origin:300px 74px">${svHeart(270, 50, 3.8, '#ff2d55')}</g><circle cx="282" cy="60" r="5" fill="#fff" opacity=".5"/>`,
  easter: r => {
    const eggs = [[232, 128, '#FF7AB6'], [262, 134, '#7FD4FF'], [292, 126, '#FFD60A'], [322, 134, '#7FDB8A'], [205, 136, '#BF9BFF']];
    return `<defs><linearGradient id="sgE" x2="0" y2="1"><stop offset="0" stop-color="#9edcff"/><stop offset="1" stop-color="#e6f7ff"/></linearGradient></defs><rect width="360" height="160" fill="url(#sgE)"/>
    <g class="spin" style="transform-origin:300px 34px">${Array.from({ length: 12 }, (_, i) => `<rect x="299" y="6" width="2" height="9" rx="1" fill="#FFD60A" transform="rotate(${i * 30} 300 34)"/>`).join('')}</g><circle cx="300" cy="34" r="14" fill="#FFE066"/>
    <path d="M0 132 Q90 118 180 130 T360 124 V160 H0Z" fill="#79c96f"/><path d="M0 144 Q120 132 240 144 T360 140 V160 H0Z" fill="#5fb35a"/>
    ${eggs.map(([x, y, c], i) => `<g class="wob" style="transform-origin:${x}px ${y + 14}px;animation-delay:${i * 0.4}s"><ellipse cx="${x}" cy="${y}" rx="11" ry="14" fill="${c}"/><path d="M${x - 10} ${y - 2} l5 -4 5 4 5 -4 5 4" stroke="#fff" stroke-width="2" fill="none"/><circle cx="${x - 4}" cy="${y + 6}" r="1.8" fill="#fff"/><circle cx="${x + 4}" cy="${y + 6}" r="1.8" fill="#fff"/></g>`).join('')}
    ${Array.from({ length: 7 }, () => { const x = 140 + r() * 210, y = 140 + r() * 14, c = ['#fff', '#FFD60A', '#FF7AB6'][Math.floor(r() * 3)]; return `<g transform="translate(${f1(x)} ${f1(y)})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${f1(Math.cos(a / 57.3) * 3)}" cy="${f1(Math.sin(a / 57.3) * 3)}" r="2.4" fill="${c}"/>`).join('')}<circle r="1.8" fill="#FF9F0A"/></g>`; }).join('')}`;
  },
  halloween: r => `<defs><linearGradient id="sgH" x2="0" y2="1"><stop offset="0" stop-color="#140726"/><stop offset="1" stop-color="#40205f"/></linearGradient><radialGradient id="sgHm"><stop offset="0" stop-color="#ffeaa8" stop-opacity=".6"/><stop offset="1" stop-color="#ffeaa8" stop-opacity="0"/></radialGradient></defs>
    <rect width="360" height="160" fill="url(#sgH)"/>${svStars(r, 18, 70)}<circle cx="290" cy="46" r="50" fill="url(#sgHm)"/><circle cx="290" cy="46" r="26" fill="#f7e6ad"/><circle cx="282" cy="40" r="4" fill="#e8d18e"/><circle cx="298" cy="54" r="3" fill="#e8d18e"/>
    ${[0, 1, 2, 3].map(i => `<g class="bat" style="--d:${8 + i * 2}s;--w:${-i * 2.6}s;--y:${18 + i * 14}px"><path class="flap" fill="#0b0414" d="M0 0 C-6-7-14-6-20 0-15-1-12 2-10 5-8 1-4 1 0 4 4 1 8 1 10 5 12 2 15-1 20 0 14-6 6-7 0 0Z"/></g>`).join('')}
    <path d="M0 140 Q120 128 240 140 T360 136 V160 H0Z" fill="#12061f"/>
    ${[[240, 134, 1], [286, 138, 1.25], [328, 136, 0.9]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="15" ry="12" fill="#E8892B"/><ellipse rx="7" ry="12" fill="#F29B3C"/><rect x="-2" y="-16" width="4" height="6" rx="1" fill="#3f6b2a"/><path class="glow" d="M-8-3 -4-7 0-3Z M8-3 4-7 0-3Z M-8 4 Q0 10 8 4 Q0 7-8 4Z" fill="#FFE27A"/></g>`).join('')}
    <g class="swing" style="transform-origin:246px 0"><line x1="246" y1="0" x2="246" y2="34" stroke="#cfc6e6" stroke-width=".8"/><circle cx="246" cy="38" r="5" fill="#0b0414"/><path d="M241 36 l-6-4 M241 39 l-7 0 M241 42 l-6 4 M251 36 l6-4 M251 39 l7 0 M251 42 l6 4" stroke="#0b0414" stroke-width="1.2"/></g>`,
  winter: r => `<defs><linearGradient id="sgW" x2="0" y2="1"><stop offset="0" stop-color="#051a29"/><stop offset="1" stop-color="#114a5e"/></linearGradient><linearGradient id="sgA" x1="0" x2="1"><stop offset="0" stop-color="#3DDC84" stop-opacity="0"/><stop offset=".5" stop-color="#3DDC84" stop-opacity=".55"/><stop offset="1" stop-color="#5AC8FA" stop-opacity="0"/></linearGradient></defs>
    <rect width="360" height="160" fill="url(#sgW)"/>${svStars(r, 24, 80)}
    <path class="aur" d="M60 40 Q140 10 220 38 T400 30 V70 Q300 50 220 72 T60 70Z" fill="url(#sgA)"/><path class="aur a2" d="M120 58 Q200 30 280 54 T420 50 V80 Q330 66 260 86 T120 84Z" fill="url(#sgA)" opacity=".6"/>
    <path d="M110 160 L190 80 L230 120 L280 70 L360 140 V160Z" fill="#1d4f66"/><path d="M190 80 L178 92 L186 90 L194 96 L202 92Z M280 70 L266 84 L276 82 L284 88 L294 82Z" fill="#eef6fb"/>
    <path d="M0 160 L0 130 Q100 116 200 132 T360 126 V160Z" fill="#e9f3fa"/>${[230, 248, 320, 338].map((x, i) => `<path d="M${x} ${132 - (i % 2) * 4} l8-24 8 24z" fill="#0d3a2a"/>`).join('')}${svSnow(r, 24)}`,
  spring: r => `<defs><linearGradient id="sgS" x2="0" y2="1"><stop offset="0" stop-color="#ffd9e8"/><stop offset="1" stop-color="#eaf8ff"/></linearGradient></defs><rect width="360" height="160" fill="url(#sgS)"/>
    <path d="M0 142 Q120 130 240 142 T360 138 V160 H0Z" fill="#9fdc8c"/>
    <path d="M360 6 Q300 20 270 52 Q250 72 214 78 M300 28 Q296 46 312 62 M262 56 Q262 38 246 30" stroke="#6b4a3a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${[[214, 78], [246, 30], [312, 62], [270, 52], [300, 22], [330, 14], [232, 74], [290, 40], [318, 44], [256, 64]].map(([x, y], i) => `<g transform="translate(${x} ${y})" class="${i % 3 ? '' : 'bloom'}" style="animation-delay:${i * 0.3}s">${[0, 72, 144, 216, 288].map(a => `<circle cx="${f1(Math.cos(a / 57.3) * 4)}" cy="${f1(Math.sin(a / 57.3) * 4)}" r="3.6" fill="${i % 2 ? '#ffb3cf' : '#ff8fbb'}"/>`).join('')}<circle r="2" fill="#fff3a6"/></g>`).join('')}
    ${Array.from({ length: 16 }, () => `<ellipse class="pet" cx="${f1(200 + r() * 160)}" cy="-6" rx="3" ry="2" fill="#ff9fc5" style="--d:${f1(6 + r() * 6)}s;--w:${f1(-r() * 10)}s;--dx:${f1(-60 - r() * 80)}px"/>`).join('')}`,
  summer: r => `<defs><linearGradient id="sgU" x2="0" y2="1"><stop offset="0" stop-color="#1e88e5"/><stop offset="1" stop-color="#7fd3ff"/></linearGradient></defs><rect width="360" height="160" fill="url(#sgU)"/>
    <g class="spin" style="transform-origin:296px 44px">${Array.from({ length: 16 }, (_, i) => `<rect x="294.5" y="8" width="3" height="12" rx="1.5" fill="#FFE066" opacity=".9" transform="rotate(${i * 22.5} 296 44)"/>`).join('')}</g><circle cx="296" cy="44" r="18" fill="#FFD60A"/>
    <path d="M200 40 q5-5 10 0 q5-5 10 0 M232 58 q4-4 8 0 q4-4 8 0" stroke="#fff" stroke-width="1.6" fill="none"/>
    <path d="M0 128 H360 V160 H0Z" fill="#1565c0"/><g class="wave"><path d="M0 124 q22-10 45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 V160 H0Z" fill="#1e7fd6"/></g>
    <g class="wave w2"><path d="M0 138 q22-8 45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 V160 H0Z" fill="#0d5fb3"/></g>`,
  autumn: r => `<defs><linearGradient id="sgT" x2="0" y2="1"><stop offset="0" stop-color="#3a1626"/><stop offset="1" stop-color="#7a3a2c"/></linearGradient></defs><rect width="360" height="160" fill="url(#sgT)"/>
    <path d="M0 142 Q120 130 240 142 T360 138 V160 H0Z" fill="#4a2418"/><path d="M296 142 L300 70 M300 96 L320 76 M299 84 L282 66" stroke="#3b2316" stroke-width="7" stroke-linecap="round" fill="none"/>
    ${Array.from({ length: 26 }, () => `<circle cx="${f1(270 + r() * 64)}" cy="${f1(40 + r() * 44)}" r="${f1(8 + r() * 8)}" fill="${['#b8432f', '#d4a017', '#8e2f2a', '#c96a2b'][Math.floor(r() * 4)]}" opacity=".95"/>`).join('')}
    ${Array.from({ length: 12 }, () => `<g class="leaf" style="--x:${f1(150 + r() * 200)}px;--d:${f1(6 + r() * 6)}s;--w:${f1(-r() * 10)}s;--dx:${f1(-40 - r() * 60)}px">${svLeaf(['#d4a017', '#b8432f', '#e0b24a'][Math.floor(r() * 3)])}</g>`).join('')}`,
};
const LIGHT_SCN = ['spring', 'easter'];
const daysTo = (m, d) => { const n = new Date(), y = n.getFullYear(); let tg = new Date(y, m - 1, d); if (tg < new Date(y, n.getMonth(), n.getDate())) tg = new Date(y + 1, m - 1, d); return Math.round((tg - new Date(y, n.getMonth(), n.getDate())) / 864e5); };
function seaHead(k) { // [titre, sous-titre] du bandeau
  const n = new Date(), md = (n.getMonth() + 1) * 100 + n.getDate(), y = n.getFullYear();
  if (seaForce) return [t(SEASONS[k].label), t('sbSub_' + k)];
  if (k === 'noel') return md === 1225 || md === 1226 ? [t('sbXmas'), t('sbSub_noel')] : md === 1224 ? [t('sbXmasEve'), t('sbSub_noel')] : [tn('sbXmasIn', daysTo(12, 25)), t('sbSub_noel')];
  if (k === 'newyear') return md >= 1230 ? [md === 1231 ? t('sbNyLast', y) : tn('sbNyIn', daysTo(1, 1), y + 1), t('sbSub_newyear')] : [t('sbNy', y), t('sbSub_newyear2')];
  if (k === 'halloween') return [md === 1031 ? t('sbHallo') : tn('sbHalloIn', daysTo(10, 31)), t('sbSub_halloween')];
  if (k === 'valentine') return [t('sbValentine'), t('sbSub_valentine')];
  if (k === 'easter') return [t('sbEaster'), t('sbSub_easter')];
  return [t(SEASONS[k].label), t('sbSub_' + k)];
}
function seasonBanner() {
  const k = curSeason(); if (!k || S.settings.seaBanner === false) return '';
  const [title, sub] = seaHead(k), n = new Date(), adv = n.getMonth() === 11 && n.getDate() <= 24 && !seaForce;
  const svg = `<svg class="sb-scene" viewBox="0 0 360 160" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${SCN[k](srand(n.getDate() * 97 + k.length * 13))}</svg>`;
  let acts = '';
  if (adv) { const left = advLeft(); acts += `<button class="sb-btn${left ? ' dot' : ''}" data-a="adventOpen">${ic.gift}<span>${t('advBtn', n.getDate())}</span></button>`; }
  acts += mchPill();
  return `<div class="pad"><section class="sb sb-${k}${LIGHT_SCN.includes(k) ? ' sb-light' : ''}">${svg}<div class="sb-shade"></div><div class="sb-txt"><span class="sb-kick">${esc(SEASONS[k].emo + ' ' + t(SEASONS[k].label))}</span><b>${esc(title)}</b><span>${esc(sub)}</span></div><div class="sb-acts">${acts}</div></section></div>`;
}
ic.gift = sv('<rect x="3.5" y="9" width="17" height="11.5" rx="1.8"/><path d="M2.8 9h18.4M12 9v11.5M12 9c-2.4 0-5-1-5-3.2C7 4 9.6 3.6 12 9c2.4-5.4 5-5 5-3.2C17 8 14.4 9 12 9z"/>');
ic.stats = sv('<path d="M4 20V11M10 20V5M16 20v-8M22 20H2"/>');
ic.grid = sv('<rect x="3" y="3" width="5" height="5" rx="1"/><rect x="10" y="3" width="5" height="5" rx="1"/><rect x="17" y="3" width="4" height="5" rx="1"/><rect x="3" y="10" width="5" height="5" rx="1"/><rect x="10" y="10" width="5" height="5" rx="1"/><rect x="3" y="17" width="5" height="4" rx="1"/>');
ic.heart = sv('<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>');
ic.upload = sv('<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 14v5.5h14V14"/>');

// Récompenses (griffes, coffres, piments) : il faut que le perso existe
async function grantReward(rw) {
  if (!gameReady()) {
    const v = await ask(t('rwNoAv'), t('rwNoAvMsg'), [{ label: t('later'), value: 0, style: 'cancel' }, { label: t('rwGoAv'), value: 1 }]);
    if (v) { closeAll(); A.goTab({ tab: 'avatar' }); }
    return false;
  }
  const g = S.game;
  if (rw.coins) g.coins += rw.coins;
  if (rw.box) g.box[rw.box] = (g.box[rw.box] || 0) + 1;
  if (rw.pep) g.pep = (g.pep || 0) + rw.pep;
  save(); renderTabbar();
  return true;
}
const rwTxt = rw => [rw.coins ? t('rwCoins', rw.coins) : '', rw.box ? t('rwBox_' + rw.box) : '', rw.pep ? t('rwPep') : ''].filter(Boolean).join(' + ');

// ---------- Calendrier de l'Avent (1er → 24 décembre) : une case par jour, les cases ratées se rattrapent ----------
const advRew = d => d === 24 ? { coins: 100, box: 'g' } : d === 20 ? { coins: 30, box: 's' } : d % 6 === 0 ? { coins: 20, box: 'w' } : d === 9 || d === 16 ? { coins: 15, pep: 1 } : { coins: 15 + (d * 7) % 26 };
const advState = () => { const y = new Date().getFullYear(); if (!S.advent || S.advent.y !== y) S.advent = { y, open: [] }; return S.advent; };
const advLeft = () => { const n = new Date(); if (n.getMonth() !== 11) return 0; const o = advState().open; let c = 0; for (let d = 1; d <= Math.min(24, n.getDate()); d++) if (!o.includes(d)) c++; return c; };
A.adventOpen = () => openSheet(() => {
  const n = new Date(), today = n.getMonth() === 11 ? n.getDate() : 0, o = advState().open;
  let h = sheetHead(t('advTitle'), '', doneBtn()) + `<div class="sheet-body"><p class="foot top">${t('advIntro')}</p><div class="adv-grid">`;
  const order = [7, 15, 2, 21, 11, 4, 18, 9, 24, 13, 1, 20, 6, 16, 10, 23, 3, 12, 19, 8, 14, 22, 5, 17];
  order.forEach(d => {
    const op = o.includes(d), can = !op && d <= today, rw = advRew(d);
    h += `<button class="adv${op ? ' op' : ''}${d === today && !op ? ' now' : ''}${d > today ? ' lock' : ''}${d === 24 ? ' big' : ''}" data-a="advTap" data-d="${d}"${can || op ? '' : ' aria-disabled="true"'}><span class="adv-n">${d}</span>${op ? `<span class="adv-r">${rw.box ? ic.chest : rw.pep ? '🌶️' : ic.claw}<small>${rw.coins ? '+' + rw.coins : ''}</small></span>` : can && d < today ? `<small class="adv-late">${t('advLate')}</small>` : ''}</button>`;
  });
  return h + `</div><p class="foot">${t('advFoot')}</p></div>`;
});
A.advTap = async (d, el) => {
  const day = +d.day || +d.d, n = new Date(), today = n.getMonth() === 11 ? n.getDate() : 0, st = advState();
  if (st.open.includes(day)) { toast(rwTxt(advRew(day))); return; }
  if (day > today) { toast(t('advWait', day)); return; }
  const rw = advRew(day);
  if (!(await grantReward(rw))) return;
  st.open.push(day); save(); haptic();
  el?.classList.add('flip');
  setTimeout(() => { refreshSheet(); toast(t('advGot', day, rwTxt(rw))); render(); }, 420);
};

// ---------- Défi du mois : un nombre de séances adapté à ton rythme, récompense = coffre en argent (en or en décembre) ----------
function mchState() {
  const n = new Date(), m = n.getFullYear() + '-' + (n.getMonth() + 1);
  if (!S.mch || S.mch.m !== m) {
    const since = Date.now() - 56 * 864e5, nb = S.workouts.filter(w => w.start >= since).length;
    const dim = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
    const tg = nb ? Math.round(nb / 8 * dim / 7) : 8;
    S.mch = { m, target: Math.max(6, Math.min(20, tg)), claimed: false };
    save();
  }
  return S.mch;
}
const mchDone = () => { const n = new Date(), s0 = new Date(n.getFullYear(), n.getMonth(), 1).getTime(); return S.workouts.filter(w => w.start >= s0).length; };
const mchRew = () => new Date().getMonth() === 11 ? { coins: 50, box: 'g' } : { coins: 40, box: 's' };
function mchName() {
  const mo = new Date().toLocaleDateString(loc(), { month: 'long' });
  return S.settings.lang === 'fr' ? (/^[aeiouy]/i.test(mo) ? `Défi d’${mo}` : `Défi de ${mo}`) : t('mchName', mo);
}
function mchPill() {
  if (S.settings.mch === false) return '';
  const st = mchState(), dn = Math.min(mchDone(), st.target), pc = Math.round(100 * dn / st.target), win = dn >= st.target && !st.claimed;
  return `<button class="sb-ch${win ? ' win' : ''}${st.claimed ? ' ok' : ''}" data-a="mchOpen"><span>${esc(mchName())}</span><i class="sb-bar"><i style="width:${pc}%"></i></i><b>${st.claimed ? '✓' : win ? t('mchClaim') : dn + '/' + st.target}</b></button>`;
}
A.mchOpen = () => openSheet(() => {
  const st = mchState(), dn = mchDone(), rw = mchRew(), pc = Math.min(100, Math.round(100 * dn / st.target));
  const n = new Date(), s0 = new Date(n.getFullYear(), n.getMonth(), 1).getTime(), left = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate() - n.getDate();
  let h = sheetHead(mchName(), '', doneBtn()) + `<div class="sheet-body"><div class="mch-hero"><div class="mch-ring">${ring(pc, `${Math.min(dn, st.target)}/${st.target}`, t('mchSess'))}</div><p>${t('mchIntro', st.target, rwTxt(rw))}</p></div>`;
  if (st.claimed) h += `<p class="foot top acc-t">${t('mchClaimed')}</p>`;
  else if (dn >= st.target) h += `<div class="pad top"><button class="btn-primary" data-a="mchClaim">${ic.chest}<span>${t('mchClaimBtn', rwTxt(rw))}</span></button></div>`;
  else h += `<p class="foot top">${tn('mchLeft', st.target - dn, left)}</p>`;
  const ws = S.workouts.filter(w => w.start >= s0).sort((a, b) => b.start - a.start);
  if (ws.length) h += sec(t('mchThisMonth')) + `<div class="group">${ws.map(w => row({ title: esc(w.name), sub: dStr(w.start, { weekday: 'long', day: 'numeric', month: 'long' }) })).join('')}</div>`;
  h += `<p class="foot">${t('mchFoot')}</p>`;
  return h + '</div>';
});
A.mchClaim = async () => { const st = mchState(); if (st.claimed || mchDone() < st.target) return; if (!(await grantReward(mchRew()))) return; st.claimed = true; save(); haptic(); toast(t('mchGot', rwTxt(mchRew()))); refreshSheet(); render(); };
// Sans thème de saison : le défi reste visible en petite carte
function mchCard() {
  if (S.settings.mch === false || (curSeason() && S.settings.seaBanner !== false)) return '';
  return `<div class="pad"><div class="mch-card">${mchPill()}</div></div>`;
}

// ---------- Forme du jour (sommeil, énergie, courbatures) → score sur 100 et conseil ----------
const FQ = [['s', 'fqSleep', ['fqS0', 'fqS1', 'fqS2', 'fqS3'], [5, 22, 36, 40]], ['e', 'fqEnergy', ['fqE0', 'fqE1', 'fqE2', 'fqE3', 'fqE4'], [0, 9, 18, 28, 35]], ['c', 'fqSore', ['fqC0', 'fqC1', 'fqC2', 'fqC3'], [0, 10, 19, 25]]];
let fqDraft = null;
const formToday = () => S.form?.[dayKey(Date.now())];
const formScore = a => FQ.reduce((s, [k, , , pts]) => s + (pts[a[k]] ?? 0), 0);
const formLvl = v => v >= 75 ? 'good' : v >= 50 ? 'mid' : 'low';
function gaugeSvg(v) {
  const r = 34, a = Math.PI * r, p = Math.max(0, Math.min(100, v)) / 100;
  return `<svg class="fg-svg" viewBox="0 0 84 48"><path d="M8 44 A34 34 0 0 1 76 44" class="fg-bg"/><path d="M8 44 A34 34 0 0 1 76 44" class="fg-fg ${formLvl(v)}" stroke-dasharray="${f1(a * p)} ${f1(a)}"/></svg>`;
}
function formCard() {
  if (S.settings.form === false) return '';
  const f = formToday(), skip = S.formSkip === dayKey(Date.now());
  if (!f) return skip ? '' : homeCard(ic.heart, t('formQ'), t('formQSub'), t('formAnswer'), 'formOpen', 'formSkip');
  return `<div class="pad"><button class="fg-card" data-a="formOpen"><div class="fg-g">${gaugeSvg(f.v)}<b class="mono">${f.v}</b></div><div class="fg-t"><b>${t('formTitle')} · ${t('formL_' + formLvl(f.v))}</b><span>${t('formTip_' + formLvl(f.v))}</span></div></button></div>`;
}
A.formSkip = () => { S.formSkip = dayKey(Date.now()); save(); render(); };
A.formOpen = () => { const f = formToday(); fqDraft = f ? { s: f.s, e: f.e, c: f.c } : {}; openSheet(formView); };
function formView() {
  let h = sheetHead(t('formTitle'), cancelBtn(), '') + `<div class="sheet-body"><p class="foot top">${t('formIntro')}</p>`;
  FQ.forEach(([k, q, opts]) => { h += sec(t(q)) + `<div class="pad"><div class="fq-opts">${opts.map((o, i) => `<button class="fq${fqDraft[k] === i ? ' on' : ''}" data-a="fqPick" data-k="${k}" data-i="${i}">${t(o)}</button>`).join('')}</div></div>`; });
  const full = FQ.every(([k]) => fqDraft[k] != null);
  if (full) { const v = formScore(fqDraft); h += `<div class="fg-res"><div class="fg-g big">${gaugeSvg(v)}<b class="mono">${v}</b></div><b>${t('formL_' + formLvl(v))}</b><span>${t('formTip_' + formLvl(v))}</span></div>`; }
  h += `<div class="pad top"><button class="btn-primary" data-a="formSave"${full ? '' : ' disabled'}>${t('save')}</button></div>`;
  // 7 derniers jours
  const days = Array.from({ length: 7 }, (_, i) => dayKey(Date.now() - (6 - i) * 864e5));
  if (days.some(k => S.form?.[k])) h += sec(t('form7')) + `<div class="group"><div class="fq-week">${days.map(k => { const f = S.form?.[k]; return `<span><i class="${f ? formLvl(f.v) : ''}" style="height:${f ? Math.max(8, f.v * 0.5) : 4}px"></i><small>${new Date(keyToTs(k)).toLocaleDateString(loc(), { weekday: 'narrow' })}</small></span>`; }).join('')}</div></div>`;
  return h + `<p class="foot">${t('formFoot')}</p></div>`;
}
A.fqPick = d => { fqDraft[d.k] = +d.i; haptic(); refreshSheet(); };
A.formSave = () => {
  if (!FQ.every(([k]) => fqDraft[k] != null)) return;
  S.form = S.form || {}; S.form[dayKey(Date.now())] = { ...fqDraft, v: formScore(fqDraft) };
  const ks = Object.keys(S.form).sort(); while (ks.length > 90) delete S.form[ks.shift()];
  save(); closeSheet(); render(); haptic();
};
C.setForm = (d, el) => { S.settings.form = el.checked; save(); haptic(); };

// ---------- Récupération par muscle (v1.76) : ESTIMATION d'après les séries vraiment faites ----------
// Dose d'un muscle dans une séance = somme des séries × coefficient de l'exercice (1 cible, 0,5 ou 0,25 en aide) × effort noté.
// Plus la dose est grosse, plus le muscle part bas et met longtemps à revenir. Aucune étude ne donne cette formule : seuls les repères
// le sont (McLester 2003 : 3 séries à l'échec, la plupart revenus à 72 h ; Soares 2015 : 8 séries en aide fatiguent environ 2 fois moins
// que 8 séries directes ; Morán-Navarro 2017 : loin de l'échec, on récupère plus vite).
const RC_MAX = 96, RC_OK = 80;
const RC_T = [[0.5, 24], [1.5, 48], [3, 72], [6, 96]]; // dose → heures pour revenir à 100 %
const recT = d => { if (d <= RC_T[0][0]) return RC_T[0][1]; for (let i = 1; i < RC_T.length; i++) { const [a, x] = RC_T[i - 1], [b, y] = RC_T[i]; if (d <= b) return x + (y - x) * (d - a) / (b - a); } return RC_MAX; };
// Sans RPE / RIR noté : série supposée proche de l'échec
const recEffort = s => { if (s.type === 'f' || s.rpe === '' || s.rpe == null) return 1; const r = +s.rpe; return r >= 9 ? 1 : r >= 8 ? 0.85 : r >= 7 ? 0.7 : 0.5; };
function recovery(now = Date.now()) {
  const by = {};
  S.workouts.forEach(w => {
    const h = Math.max(0, (now - (w.end || w.start)) / 36e5); if (h >= RC_MAX) return;
    const dose = {};
    w.exercises.forEach(e => {
      const ex = exById(e.exId), sets = (e.sets || []).filter(s => s.done && s.type !== 'w'); if (!sets.length) return;
      const eff = sets.reduce((a, s) => a + recEffort(s), 0);
      for (const m of Object.keys(MUSCLES)) {
        const c = E.coefOf(ex, m); if (!c) continue;
        const d = dose[m] ||= { d: 0, src: {} }; d.d += c * eff;
        const u = d.src[e.exId] ||= { id: e.exId, d: 0, n: 0, c }; u.d += c * eff; u.n += sets.length;
      }
    });
    for (const [m, d] of Object.entries(dose)) {
      if (d.d < 0.5) continue;
      const x = by[m] ||= { m, ses: [], src: [] };
      x.ses.push({ h, f: Math.min(1, d.d / 5), T: recT(d.d), d: d.d }); x.src.push(...Object.values(d.src));
    }
  });
  return Object.values(by).map(({ m, ses, src }) => {
    const fat = k => Math.min(1, ses.reduce((a, s) => a + s.f * Math.max(0, 1 - (s.h + k) / s.T), 0));
    const pct = Math.round(100 * (1 - fat(0)));
    let wait = 0; while (wait < RC_MAX && 100 * (1 - fat(wait)) < RC_OK) wait++;
    const hard = ses.filter(s => s.d >= 2).map(s => Math.floor(s.h)); // séance « sérieuse » pour ce muscle (séance vide)
    return { m, pct, wait, h: Math.floor(Math.min(...ses.map(s => s.h))), hard: hard.length ? Math.min(...hard) : null, sets: ses.reduce((a, s) => a + s.d, 0), src: src.sort((a, b) => b.d - a.d) };
  }).filter(x => x.pct < 100).sort((a, b) => a.pct - b.pct || b.wait - a.wait);
}
const recCls = p => p < 40 ? 1 : p < RC_OK ? 2 : 3;
const recWhen = x => x.wait ? t('recWait', x.wait) : t('recReady');
const recWhy = x => t('recAgo', x.h) + ' · ' + x.src.slice(0, 2).map(u => `${exName(u.id)} ${u.n} × ${nf(u.c, 2)}`).join(', ') + (x.src.length > 2 ? '…' : '');
// Les heures avancent toutes seules : vérifié chaque minute et au retour dans l'appli ; on redessine seulement si une heure a changé
let recSig = '', recMin = 0;
const rcvKey = () => S.workouts.length ? recovery().map(x => x.m + x.h + '.' + x.pct + '.' + x.wait).join() : '';
function recRoll(force) {
  const m = Math.floor(Date.now() / 60000); if ((!force && m === recMin) || document.hidden) return;
  recMin = m;
  const shown = (tab === 'workout' && (!S.active || wkMin || S.active.free)) || (tab === 'progress' && progSeg === 'week' && wkView === 'rec');
  if (!shown || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return; // jamais pendant une saisie
  const k = rcvKey(); if (k === recSig) return;
  const first = !recSig; recSig = k; if (!first || force) render();
}
setInterval(recRoll, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) recRoll(true); });
function recoveryHtml() {
  const list = recovery();
  let h = recBodyHtml(list); // v1.38
  h = `<p class="foot rec-how">${t('recHow')}</p>` + h;
  h += list.length ? `<div class="group rec-list">${list.map(x => `<div class="rec-row"><span class="rec-n">${esc(L(MUSCLES[x.m]))}</span><span class="rec-bar"><i class="r${recCls(x.pct)}" style="width:${Math.max(4, x.pct)}%;background:${scaleCol(x.pct)}"></i></span><span class="rec-v mono">${x.pct} %</span><b class="rec-w r${recCls(x.pct)}">${recWhen(x)}</b><small>${esc(recWhy(x))}</small></div>`).join('')}</div>` : `<div class="group"><div class="empty">${t('recNone')}</div></div>`;
  return h + `<p class="foot">${t('recFoot')}</p>`;
}

// ---------- Régularité : réunie avec la flamme depuis la 1.90 (chiffres en petit, 12 derniers mois en grand) ----------
A.regOpen = () => A.flameOpen();
// Les 12 derniers mois en petits calendriers, du mois en cours au plus ancien (3 par ligne)
function yearGrid(cnt, paused, a) {
  const now = new Date(), today = dayKey(now.getTime());
  let h = '<div class="group ym-box"><div class="ym-grid">';
  for (let i = 0; i < 12; i++) {
    const m = new Date(now.getFullYear(), now.getMonth() - i, 1), y = m.getFullYear(), mo = m.getMonth(), first = (m.getDay() + 6) % 7, n = new Date(y, mo + 1, 0).getDate();
    let c = '<i></i>'.repeat(first);
    for (let d = 1; d <= n; d++) {
      const dt = new Date(y, mo, d), k = dayKey(dt.getTime()), v = cnt[k] || 0;
      const cls = `ym-d${v ? ' has' : ''}${paused(E.dayNum(dt.getTime())) ? ' pz' : ''}${k === today ? ' today' : ''}${dt > now ? ' next' : ''}`;
      c += v && a ? `<button class="${cls}" data-a="${a}" data-k="${k}">${d}</button>` : `<span class="${cls}">${d}</span>`;
    }
    h += `<div class="ym"><b>${esc(m.toLocaleDateString(loc(), mo === 0 || i === 0 ? { month: 'short', year: 'numeric' } : { month: 'short' }))}</b><div class="ym-days">${c}</div></div>`;
  }
  return h + `</div><div class="legend"><span><i class="lg ym-lg has"></i>${t('ymDone')}</span><span><i class="lg ym-lg pz"></i>${t('pzSec')}</span></div></div>`;
}

// ---------- Statistiques : 12 semaines / 6 mois / 1 an ----------
let stP = '12w', stM = 'n';
const STAT_P = [['12w', 'st12w'], ['6m', 'st6m'], ['1y', 'st1y']], STAT_M = [['n', 'stmN'], ['vol', 'stmVol'], ['sets', 'stmSets'], ['time', 'stmTime']];
function statBuckets() {
  const now = new Date(), out = [];
  if (stP === '12w') { const w0 = E.weekStart(Date.now()); for (let k = 11; k >= 0; k--) { const s = E.shiftWeek(w0, -k); out.push({ s, e: E.shiftWeek(s, 1), lb: dStr(s, { day: 'numeric', month: 'numeric' }) }); } }
  else { const n = stP === '6m' ? 6 : 12; for (let k = n - 1; k >= 0; k--) { const s = new Date(now.getFullYear(), now.getMonth() - k, 1), e = new Date(now.getFullYear(), now.getMonth() - k + 1, 1); out.push({ s: s.getTime(), e: e.getTime(), lb: s.toLocaleDateString(loc(), { month: 'narrow' }) }); } }
  return out;
}
const wSets = w => w.exercises.reduce((a, e) => a + E.countSets(e), 0);
const wReps = w => w.exercises.reduce((a, e) => a + E.workSets(e).reduce((b, s) => b + (+s.r || 0), 0), 0);
const stVal = (ws, m) => m === 'n' ? ws.length : m === 'vol' ? ws.reduce((a, w) => a + E.volume(w), 0) : m === 'sets' ? ws.reduce((a, w) => a + wSets(w), 0) : ws.reduce((a, w) => a + (w.end - w.start) / 36e5, 0);
function statChart(vals, labels, unit) {
  const W = 320, H = 150, pb = 22, pt = 14, n = vals.length, max = Math.max(1e-9, ...vals), bw = (W - 10) / n;
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}">${vals.map((v, i) => { const hh = (H - pb - pt) * v / max, x = 5 + i * bw + bw * 0.18; return `<rect x="${f1(x)}" y="${f1(H - pb - hh)}" width="${f1(bw * 0.64)}" height="${f1(Math.max(hh, 1.5))}" rx="4" style="fill:var(--accent);opacity:${i === n - 1 ? 1 : 0.45}"/><text x="${f1(5 + i * bw + bw / 2)}" y="${H - 6}" text-anchor="middle">${n > 9 && labels[i].length > 2 && (n - 1 - i) % 2 ? '' : esc(labels[i])}</text>`; }).join('')}<text x="${W - 4}" y="10" text-anchor="end">${nf(max, max < 10 ? 1 : 0)}${unit}</text></svg>`;
}
A.statsOpen = () => openSheet(() => {
  const bk = statBuckets(), from = bk[0].s, ws = S.workouts.filter(w => w.start >= from);
  const per = bk.map(b => S.workouts.filter(w => w.start >= b.s && w.start < b.e));
  const hrs = stVal(ws, 'time');
  let h = sheetHead(t('statsTitle'), '', doneBtn()) + `<div class="sheet-body"><div class="pad top"><div class="seg">${STAT_P.map(([k, l]) => `<button class="${stP === k ? 'on' : ''}" data-a="stPer" data-k="${k}">${t(l)}</button>`).join('')}</div></div>`;
  h += `<div class="stat-tiles">${[[ws.length, t('stmN')], [Math.floor(hrs) + ' h ' + String(Math.round(hrs % 1 * 60)).padStart(2, '0'), t('stTime')], [ws.length ? dur(hrs * 36e5 / ws.length) : '–', t('stAvg')], [nf(stVal(ws, 'sets'), 0), t('stmSets')], [nf(ws.reduce((a, w) => a + wReps(w), 0), 0), t('stReps')], [nf(stVal(ws, 'vol') / 1000, 1) + ' t', t('stmVol')]].map(([v, l]) => `<div class="stt"><b class="mono">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
  h += `<div class="pad"><div class="seg sm">${STAT_M.map(([k, l]) => `<button class="${stM === k ? 'on' : ''}" data-a="stMet" data-k="${k}">${t(l)}</button>`).join('')}</div></div>`;
  h += `<div class="group chart">${ws.length ? statChart(per.map(p => stM === 'vol' ? wv(stVal(p, stM)) : stVal(p, stM)), bk.map(b => b.lb), stM === 'vol' ? ' ' + uW() : stM === 'time' ? ' h' : '') : `<div class="chart-empty">${t('noData')}</div>`}</div>`;
  const ms = E.muscleSets(ws, exById, from), top = Object.entries(ms).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (top.length) h += sec(t('stTopM')) + `<div class="group">${top.map(([m, n]) => row({ title: esc(L(MUSCLES[m]) || m), right: `<span class="mono">${tn('stSetsN', Math.round(n))}</span>` })).join('')}</div>`;
  const exN = {}; ws.forEach(w => w.exercises.forEach(e => { if (E.countSets(e)) exN[e.exId] = (exN[e.exId] || 0) + 1; }));
  const topE = Object.entries(exN).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (topE.length) h += sec(t('stTopE')) + `<div class="group">${topE.map(([id, n]) => row({ title: esc(exName(id)), right: `<span class="mono">${tn('nWorkouts', n)}</span>`, a: 'exDetail', data: { id }, chev: true })).join('')}</div>`;
  return h + `<p class="foot">${t('stFoot')}</p></div>`;
});
A.stPer = d => { stP = d.k; haptic(); refreshSheet(); };
A.stMet = d => { stM = d.k; haptic(); refreshSheet(); };

// ---------- Nutrition : semaine en anneaux + eau ----------
function weekRings() {
  const tg = currentTargets(), ws = E.weekStart(keyToTs(nDay)), today = dayKey(Date.now());
  return `<div class="wr-row">${Array.from({ length: 7 }, (_, i) => {
    const ts = ws + i * 864e5 + 3 * 36e5, k = dayKey(ts), log = S.nutri.log[k] || [], tot = sumLog(log), fut = k > today, p = tg ? tot.kcal / tg.kcal : 0;
    // v2.6 : macros et calories dans chaque rond (donut, ou 4 anneaux si c'est l'affichage choisi) ; coche = calories à ± 10 % de l'objectif
    const good = tg && p >= 0.9 && p <= 1.1, g2 = tg || { kcal: tot.kcal || 1, p: tot.p || 1, c: tot.c || 1, f: tot.f || 1 };
    return `<button class="wr${k === nDay ? ' on' : ''}${fut ? ' fut' : ''}" data-a="nDayGo" data-k="${k}"${fut ? ' disabled' : ''} aria-label="${esc(dStr(ts, { weekday: 'long' }))} : ${nf(tot.kcal, 0)} kcal"><span class="mv-w">${macRing(tot, g2, macViz() === 'rings' ? 'rings' : 'donut', true)}${good && macViz() !== 'rings' ? `<i>${ic.check}</i>` : ''}</span><small>${esc(new Date(ts).toLocaleDateString(loc(), { weekday: 'narrow' }))}</small></button>`;
  }).join('')}</div>`;
}
A.nDayGo = d => { if (d.k > dayKey(Date.now())) return; nDay = d.k; haptic(); render(); };
function waterGoal(k = nDay, trained = null) {
  if (S.nutri.waterGoal) return S.nutri.waterGoal;
  const sex = knownSex(), base = sex === 'f' ? 1600 : 2000;
  return base + (trained ?? S.workouts.some(w => dayKey(w.start) === k) ? 500 : 0);
}
function waterHtml() {
  if (S.settings.water === false) return '';
  const ml = S.nutri.water?.[nDay] || 0, g = waterGoal(), pc = Math.min(100, Math.round(100 * ml / g));
  const glasses = Math.ceil(g / 250), full = Math.floor(ml / 250);
  return `<div class="group wt"><div class="wt-top"><button class="wt-lab" data-a="waterGoalSet"><i class="mdot" style="background:#32ADE6"></i>${t('water')}<span class="mono muted">${nf(ml / 1000, 2)} / ${nf(g / 1000, 2)} L · ${pc} %</span></button><div class="wt-btns"><button class="icon-btn sm" data-a="waterAdd" data-k="-250" aria-label="−250 ml"${ml ? '' : ' disabled'}>−</button><button class="icon-btn sm acc" data-a="waterAdd" data-k="250" aria-label="+250 ml">${ic.plus}</button></div></div>
    <div class="wt-cups">${Array.from({ length: Math.min(16, glasses) }, (_, i) => `<i class="${i < full ? 'on' : ''}"></i>`).join('')}</div></div>`;
}
A.waterAdd = d => { const w = (S.nutri.water ||= {}); w[nDay] = Math.max(0, (w[nDay] || 0) + +d.k); const ks = Object.keys(w).sort(); while (ks.length > 120) delete w[ks.shift()]; save(); haptic(); render(); };
A.waterGoalSet = async () => {
  const v = await askText(t('waterGoalQ'), { value: S.nutri.waterGoal ? String(S.nutri.waterGoal / 1000).replace('.', ',') : '', placeholder: nf(waterGoal() / 1000, 1), numeric: true, msg: t('waterGoalMsg') });
  if (v == null) return;
  const n = parseFloat(String(v).replace(',', '.'));
  S.nutri.waterGoal = n >= 0.5 && n <= 6 ? Math.round(n * 1000 / 50) * 50 : 0; save(); render();
};
C.setWater = (d, el) => { S.settings.water = el.checked; save(); haptic(); };

// ---------- Import depuis Strong ou Hevy (fichier CSV exporté par ces applis) ----------
function csvParse(txt) {
  txt = txt.replace(/^﻿/, '');
  const first = txt.split(/\r?\n/)[0], dl = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === dl) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const MON3 = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function csvDate(s) {
  s = (s || '').trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/))) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0)).getTime();
  if ((m = s.match(/^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4}),? (\d{1,2}):(\d{2})/)) && MON3[m[2].toLowerCase()] != null) return new Date(+m[3], MON3[m[2].toLowerCase()], +m[1], +m[4], +m[5]).getTime();
  const p = Date.parse(s); return isNaN(p) ? null : p;
}
const nrm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const IMP_EQ = { barbell: 'barbell', dumbbell: 'dumbbell', cable: 'cable', machine: 'machine', bodyweight: 'bodyweight', 'smith machine': 'smith', smith: 'smith', 'ez bar': 'ezbar', kettlebell: 'kettlebell', band: 'band', 'resistance band': 'band', weighted: 'bodyweight', assisted: 'machine', plate: 'plate' };
const IMP_STOP = new Set(['the', 'of', 'with', 'on', 'a', 'and', 'de', 'du', 'la', 'le', 'a', 'au']);
const toks = s => nrm(s).split(' ').filter(w => w.length > 1 && !IMP_STOP.has(w)).map(w => w.replace(/s$/, ''));
function impMatch(name) {
  const m = name.match(/^(.*?)\s*\(([^)]*)\)\s*$/), base = m ? m[1] : name, eqw = m ? nrm(m[2]) : '', eq = IMP_EQ[eqw] || '';
  const a1 = new Set(toks(base)), a2 = new Set([...toks(base), ...toks(eqw)]);
  let best = null, bs = 0;
  for (const e of allEx()) {
    const names = [e.name?.en, e.name?.fr].filter(Boolean);
    for (const nm of names) {
      const b = new Set(toks(nm)); if (!b.size) continue;
      const sim = a => { let i = 0; a.forEach(w => { if (b.has(w)) i++; }); return i / Math.max(a.size, b.size); };
      let sc = Math.max(sim(a1), sim(a2));
      if (eq) sc += e.equipment === eq ? 0.15 : -0.1;
      if (sc > bs) { bs = sc; best = e; }
    }
  }
  return bs >= 0.75 ? best.id : null;
}
const IMP_MUS = [[/bench|chest|fly|pec|push ?up|dip/, 'pecs'], [/row|pulldown|pull ?up|chin ?up|lat /, 'dos'], [/squat|leg press|lunge|leg extension|step ?up/, 'quads'], [/deadlift|rdl|leg curl|good morning|hamstring/, 'ischios'], [/hip thrust|glute|bridge/, 'fessiers'], [/tricep|pushdown|skull|french/, 'triceps'], [/curl/, 'biceps'], [/lateral raise/, 'delt_lat'], [/rear delt|face pull|reverse fly/, 'delt_post'], [/shoulder|overhead|military|arnold/, 'delt_ant'], [/calf/, 'mollets'], [/shrug/, 'traps'], [/crunch|plank|sit ?up|ab |leg raise/, 'abdos']];
let impData = null;
C.importCsv = async (d, el) => {
  const f = el.files?.[0]; el.value = ''; if (!f) return;
  let rows; try { rows = csvParse(await f.text()); } catch (e) { rows = []; }
  const hd = (rows[0] || []).map(x => nrm(x)), col = (...ns) => { for (const n of ns) { const i = hd.indexOf(n); if (i >= 0) return i; } return -1; };
  const hevy = col('exercise title') >= 0, strong = col('exercise name') >= 0;
  if (!rows.length || (!hevy && !strong)) { await ask(t('impBad'), t('impBadMsg'), [{ label: 'OK', value: 1 }]); return; }
  const c = hevy ? { date: col('start time'), end: col('end time'), name: col('title'), ex: col('exercise title'), w: col('weight kg', 'weight lbs'), lbs: col('weight lbs') >= 0, r: col('reps'), rpe: col('rpe'), ty: col('set type'), note: col('exercise notes') }
    : { date: col('date'), dur: col('duration'), name: col('workout name'), ex: col('exercise name'), w: col('weight'), unit: col('weight unit'), r: col('reps'), rpe: col('rpe'), so: col('set order'), note: col('notes') };
  const byW = new Map(), names = new Map();
  rows.slice(1).forEach(r => {
    const st = csvDate(r[c.date]); if (!st) return;
    const key = st + '|' + (r[c.name] || ''); let w = byW.get(key);
    if (!w) {
      let end = c.end >= 0 ? csvDate(r[c.end]) : null;
      if (!end && c.dur >= 0) { const s = r[c.dur] || '', hh = +(s.match(/(\d+)\s*h/)?.[1] || 0), mm = +(s.match(/(\d+)\s*m/)?.[1] || 0), sec2 = /^\d+$/.test(s.trim()) ? +s : 0; end = st + ((hh * 60 + mm) * 60 + sec2) * 1000; }
      if (!end || end <= st) end = st + 3600e3;
      w = { start: st, end, name: (r[c.name] || '').trim() || t('freeWorkout'), ex: new Map() }; byW.set(key, w);
    }
    const en = (r[c.ex] || '').trim(); if (!en) return;
    let kg = parseFloat(String(r[c.w] || '').replace(',', '.')) || 0;
    if ((c.lbs || (c.unit >= 0 && /lb/i.test(r[c.unit] || '')))) kg = Math.round(kg * 0.45359237 * 4) / 4;
    const reps = parseInt(r[c.r]) || 0; if (!reps && !kg) return;
    const warm = hevy ? /warm/i.test(r[c.ty] || '') : /^w/i.test((r[c.so] || '').trim());
    const rp = parseFloat(String(r[c.rpe] || '').replace(',', '.'));
    if (!w.ex.has(en)) w.ex.set(en, { notes: (r[c.note] || '').trim(), sets: [] });
    w.ex.get(en).sets.push({ w: kg, r: reps, rpe: rp >= 1 && rp <= 10 ? rp : '', type: warm ? 'w' : 'n', done: true });
    if (!names.has(en)) names.set(en, impMatch(en));
  });
  const all = [...byW.values()].filter(w => w.ex.size);
  const dup = w => S.workouts.some(x => Math.abs(x.start - w.start) < 6e4);
  impData = { app: hevy ? 'Hevy' : 'Strong', ws: all.filter(w => !dup(w)), dups: all.filter(dup).length, names };
  openSheet(impView);
};
function impView() {
  const D = impData; if (!D) return '';
  const known = [...D.names.values()].filter(Boolean).length, unk = D.names.size - known;
  let h = sheetHead(t('impTitle', D.app), cancelBtn(), '') + `<div class="sheet-body"><div class="stat-tiles top">${[[D.ws.length, t('impWs')], [known, t('impKnown')], [unk, t('impNew')]].map(([v, l]) => `<div class="stt"><b class="mono">${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
  if (D.dups) h += `<p class="foot">${tn('impDups', D.dups)}</p>`;
  h += `<div class="pad top"><button class="btn-primary" data-a="impGo"${D.ws.length ? '' : ' disabled'}>${ic.upload}<span>${tn('impGo', D.ws.length)}</span></button></div>`;
  h += sec(t('impMap')) + `<div class="group">${[...D.names.entries()].slice(0, 80).map(([n, id]) => row({ title: esc(n), sub: id ? '→ ' + esc(exName(id)) : t('impAsNew') })).join('')}</div>`;
  return h + `<p class="foot">${t('impFoot')}</p></div>`;
}
A.impGo = () => {
  const D = impData; if (!D) return;
  const made = new Map();
  D.names.forEach((id, n) => {
    if (id) return;
    const m = n.match(/\(([^)]*)\)\s*$/), eq = (m && IMP_EQ[nrm(m[1])]) || 'machine', low = ' ' + nrm(n) + ' ';
    const mus = IMP_MUS.find(([re]) => re.test(low))?.[1];
    const ex = { id: 'c_' + uid(), name: { fr: n, en: n, it: n }, equipment: eq, category: /squat|deadlift|press|row|pull|lunge|dip|thrust/.test(low) ? 'compound' : 'isolation', bodyRegion: /squat|leg|lunge|calf|deadlift|glute|hip/.test(low) ? 'lower' : 'upper',
      primaryMuscles: mus ? [mus] : [], secondaryMuscles: [], instructions: {}, commonMistakes: {}, tempo: [2, 0, 1, 0], videoQuery: n + ' technique', imported: D.app };
    S.custom.push(ex); made.set(n, ex.id);
  });
  D.ws.forEach(w => S.workouts.push({ id: uid(), start: w.start, end: w.end, name: w.name, notes: '', imported: D.app,
    exercises: [...w.ex.entries()].map(([n, e]) => ({ exId: D.names.get(n) || made.get(n), notes: e.notes, sets: e.sets })) }));
  S.workouts.sort((a, b) => a.start - b.start);
  const n = D.ws.length; impData = null; save(); closeSheet(); render(); haptic(); toast(tn('impDone', n));
};

// ================= v1.38 =================
// IA gratuite (clé perso) pour les repas et le coach, recherche Open Food Facts par nom, photos d'exercices,
// récupération sur le corps, « Ton année », partage en image, minuteur d'intervalles, niveaux de force,
// tendance du poids, masse grasse estimée, liste de courses.
ic.cam = sv('<path d="M4 8.5A2 2 0 0 1 6 6.5h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.6"/>');
ic.ai = sv('<path d="M12 3.5l1.7 4.6 4.8 1.9-4.8 1.9L12 16.5l-1.7-4.6L5.5 10l4.8-1.9z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>');
ic.cart = sv('<path d="M3 4h2.2l2.3 11h10.8l2-8H6.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>');
ic.chat = sv('<path d="M4.5 5.5h15v10h-8l-4.5 3.5v-3.5H4.5z"/>');
ic.stop = sv('<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>');
ic.star = sv('<path d="M12 3.8l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z"/>');

// ---------- Outils communs ----------
const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
const latestBw = () => [...S.body].filter(b => +b.w > 0).sort((a, b) => b.ts - a.ts)[0]?.w || +S.nutri.profile?.weight || 0;
const knownSex = () => S.nutri.profile?.sex || S.game?.sex || S.settings.sex || ''; // v1.84 : settings.sex = choisi à la bienvenue
const mySex = () => knownSex() || 'm';
// Photo choisie → JPEG réduit (côté max 1024 px) en data URL, pour l'IA
function shrinkImage(file, max = 1024) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      res(cv.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}
// Partage d'une image (canvas) : feuille de partage iOS si possible, sinon téléchargement
async function shareCanvas(cv, name) {
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  if (!blob) { toast(t('shiErr')); return; }
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Raptor Gym' }); return; }
    catch (e) {
      if (e.name === 'AbortError') return;
      if (e.name === 'NotAllowedError') { const ok = await ask(t('shiReady'), '', [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('share'), value: 1 }]); if (ok) { try { await navigator.share({ files: [file], title: 'Raptor Gym' }); } catch (e2) { /* annulé */ } } return; }
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function fitText(g, s, max, size, weight = 700) { let z = size; do { g.font = `${weight} ${z}px ${FONT}`; z -= 2; } while (g.measureText(s).width > max && z > 16); return s; }
const hexMix = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * k)); return `rgb(${c.join(',')})`; };

// ================= Assistant IA (bêta, clé gratuite perso) =================
// Aucun serveur à nous : l'appli appelle directement le service choisi avec la clé saisie par l'utilisateur.
// La clé reste sur le téléphone et n'est jamais mise dans les sauvegardes.
const AI_PROV = {
  openrouter: { name: 'OpenRouter', url: 'https://openrouter.ai/api/v1', model: 'openrouter/free', keys: 'https://openrouter.ai/keys' },
  groq: { name: 'Groq', url: 'https://api.groq.com/openai/v1', model: 'qwen/qwen3.8-27b', keys: 'https://console.groq.com/keys' },
  custom: { name: 'custom', url: '', model: '', keys: '' },
};
const aiCfg = () => { const a = S.ai || {}, p = AI_PROV[a.prov] || AI_PROV.openrouter; return { prov: a.prov || 'openrouter', key: a.key || '', model: a.model || p.model, url: (a.prov === 'custom' ? a.url : p.url) || '' }; };
const aiReady = () => { const c = aiCfg(); return !!(c.key && c.url && c.model); };
class AiErr extends Error { constructor(k, d = '') { super(k); this.k = k; this.d = d; } }
async function aiCall(messages, { json = false, max = 1400, timeout = 60000 } = {}) {
  const c = aiCfg();
  if (!c.key) throw new AiErr('nokey');
  if (navigator.onLine === false) throw new AiErr('offline');
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.key };
  if (c.prov === 'openrouter') { headers['HTTP-Referer'] = appUrl(); headers['X-Title'] = 'Raptor Gym'; }
  // v1.38.1 : les modèles gratuits « réfléchissent » dans max_tokens → marge large, réflexion réduite (OpenRouter), 1 nouvel essai si réponse vide
  // v1.64.2 : panne du fournisseur ou modèle saturé → 2 nouveaux essais (openrouter/free choisit à chaque fois un modèle au hasard)
  // v1.92 : Groq gratuit = 8 000 jetons par minute pour la demande ET la réponse réservée → réflexion coupée, marge courte (sinon erreur 413 sur une photo)
  const groq = c.prov === 'groq' && c.model.startsWith('qwen/');
  let model = c.model, left = 2;
  const go = async (withFmt, withThink = c.prov === 'openrouter' || groq, retried = false) => {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), timeout);
    try {
      const body = { model, messages, temperature: 0.2, max_tokens: max + (groq ? 500 : 3000) };
      if (withThink) Object.assign(body, groq ? { reasoning_effort: 'none' } : { reasoning: { effort: 'low' } });
      if (withFmt) body.response_format = { type: 'json_object' };
      const r = await fetch(c.url.replace(/\/+$/, '') + '/chat/completions', { method: 'POST', headers, body: JSON.stringify(body), signal: ctl.signal, credentials: 'omit' });
      let j = null; try { j = await r.json(); } catch (e) { /* pas de JSON */ }
      if (!r.ok || (j?.error && !j.choices?.length)) { // OpenRouter renvoie parfois l'erreur avec un statut 200
        const msg = (j && (j.error?.message || j.message)) || ('HTTP ' + r.status);
        const code = r.ok ? Number(j.error.code) || 502 : r.status;
        const daily = /per[- ]day|daily/i.test(msg); // quota du jour : réessayer ne sert à rien
        const busy = !daily && (code === 408 || code === 429 || code >= 500 || /provider returned error/i.test(msg));
        if (busy && left > 0) {
          left--;
          if (c.prov === 'openrouter' && model.endsWith(':free')) model = 'openrouter/free';
          clearTimeout(tm);
          await new Promise(res => setTimeout(res, (2 - left) * 1500));
          return go(withFmt, withThink, retried);
        }
        if (withFmt && r.status === 400 && /response_format|json/i.test(msg)) return go(false, withThink, retried);
        if (withThink && r.status === 400 && /reasoning/i.test(msg)) return go(withFmt, false, retried);
        throw new AiErr(daily ? 'quota' : busy ? 'busy' : code === 401 || code === 403 ? 'key' : code === 404 ? 'model' : code === 413 ? 'quota' : 'http', msg);
      }
      const txt = j?.choices?.[0]?.message?.content;
      const out = (Array.isArray(txt) ? txt.map(x => x.text || '').join('') : String(txt || '')).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      // v1.92 : réponse vide ou sans le JSON demandé → 1 nouvel essai (openrouter/free change de modèle à chaque appel)
      let unreadable = false;
      if (out && json) try { aiJson(out); } catch (e) { unreadable = true; }
      if ((!out || unreadable) && !retried) return go(withFmt, withThink, true);
      if (!out) throw new AiErr('empty');
      return out;
    } catch (e) {
      if (e instanceof AiErr) throw e;
      throw new AiErr(e.name === 'AbortError' ? 'timeout' : 'net', e.message);
    } finally { clearTimeout(tm); }
  };
  return go(json);
}
function aiJson(txt) {
  const s = txt.replace(/```(?:json)?/g, ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new AiErr('parse');
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { throw new AiErr('parse'); }
}
const aiErrTxt = e => t('aiE_' + (e?.k || 'http')) + (e?.d && e.k !== 'net' ? ` (${String(e.d).slice(0, 120)})` : '');
const LANG_NAME = { fr: 'français', en: 'English', it: 'italiano' };

// ---- Réglages de l'IA ----
function aiSettingsHtml() {
  const c = aiCfg();
  return sec(t('aiSec')) + `<div class="group">${row({ title: `<span class="row-ic">${ic.ai}</span>${t('aiTitle')}`, sub: aiReady() ? t('aiOnSub', c.prov === 'custom' ? t('aiCustom') : AI_PROV[c.prov].name) : t('aiOffSub'), a: 'aiSetup', chev: true })}</div><p class="foot">${t('aiFoot')}</p>`;
}
let aiTest = '', aiKeyOpen = false;
A.aiKeyHelp = () => { aiKeyOpen = !aiKeyOpen; haptic(); refreshSheet(); };
A.aiSetup = () => { aiTest = ''; aiKeyOpen = false; openSheet(aiSetupView, { onClose: () => { if (tab === 'settings') render(); } }); };
function aiSetupView() {
  const a = S.ai || {}, c = aiCfg(), p = AI_PROV[c.prov];
  let h = sheetHead(t('aiTitle'), '', doneBtn()) + `<div class="sheet-body"><div class="qz-head"><span class="qz-emoji">${ic.ai}</span><h2 class="qz-q">${t('aiSetupQ')}</h2><p class="qz-sub">${t('aiSetupSub')}</p></div>`;
  h += `<div class="pad"><div class="seg">${['openrouter', 'groq', 'custom'].map(k => `<button class="${c.prov === k ? 'on' : ''}" data-a="aiProv" data-k="${k}">${k === 'custom' ? t('aiCustom') : AI_PROV[k].name}</button>`).join('')}</div></div>`;
  h += `<div class="group top">`;
  if (c.prov === 'custom') h += `<label class="frow col-f"><span>${t('aiUrl')}</span><input class="cell-input in-box" data-c="aiSet" data-k="url" value="${esc(a.url || '')}" placeholder="https://…/v1" autocapitalize="off" autocorrect="off" spellcheck="false"></label>`;
  h += `<label class="frow col-f"><span>${t('aiKey')}</span><input class="cell-input in-box mono" type="password" data-c="aiSet" data-k="key" value="${esc(a.key || '')}" placeholder="sk-…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>`;
  h += `<label class="frow col-f"><span>${t('aiModel')}</span><input class="cell-input in-box mono" data-c="aiSet" data-k="model" value="${esc(a.model || '')}" placeholder="${esc(p.model || 'model')}" autocapitalize="off" autocorrect="off" spellcheck="false"></label></div>`;
  h += `<p class="foot">${t('aiModelFoot')}</p>`;
  h += `<div class="pad top"><button class="btn-primary" data-a="aiTestGo"${c.key ? '' : ' disabled'}>${ic.check}<span>${t('aiTestBtn')}</span></button></div>`;
  if (aiTest) h += `<p class="foot center ${aiTest.startsWith('✓') ? 'acc' : 'danger'}">${esc(aiTest)}</p>`;
  if (p.keys) h += `<div class="pad"><a class="btn-tinted" href="${p.keys}" target="_blank" rel="noopener">${ic.link}<span>${t('aiGetKey', p.name)}</span></a></div>`;
  h += `<div class="group top">${row({ title: t('aiKeyHelp'), a: 'aiKeyHelp', chev: true, cls: aiKeyOpen ? 'open' : '' })}</div>`;
  if (aiKeyOpen) h += `<p class="foot">${t('aiKeyWhat')}</p>${c.prov === 'custom' ? '' : `<div class="group"><ol class="steps">${[1, 2, 3, 4].map(i => `<li>${esc(t('aiHow' + i, p.name))}</li>`).join('')}</ol></div>`}<p class="foot">${t('aiKeyWho')}</p><p class="foot">${t('aiKeySecret')} ${t('aiAge')}</p>`;
  h += `<p class="foot">${t('aiPrivacy')}</p>`;
  if (a.key) h += `<div class="group top">${row({ title: `<span class="danger">${t('aiForget')}</span>`, a: 'aiForget' })}</div>`;
  return h + '</div>';
}
A.aiProv = d => { S.ai = { ...(S.ai || {}), prov: d.k, model: '' }; aiTest = ''; save(); haptic(); refreshSheet(); };
C.aiSet = (d, el) => { S.ai = { ...(S.ai || {}), prov: aiCfg().prov, [d.k]: el.value.trim() }; aiTest = ''; save(); refreshSheet(); };
A.aiForget = async () => { const v = await ask(t('aiForgetQ'), '', [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('aiForget'), value: 1, style: 'destructive' }]); if (v) { S.ai = { prov: aiCfg().prov }; save(); refreshSheet(); } };
A.aiTestGo = async () => {
  aiTest = t('aiTesting'); refreshSheet();
  try { const r = await aiCall([{ role: 'user', content: 'Reply with the single word OK.' }], { max: 20, timeout: 45000 }); aiTest = '✓ ' + t('aiTestOk', r.slice(0, 40)); }
  catch (e) { aiTest = '✗ ' + aiErrTxt(e); }
  refreshSheet();
};
async function aiNeed() {
  if (aiReady()) return true;
  const v = await ask(t('aiNeedQ'), t('aiNeedMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('aiNeedGo'), value: 1 }]);
  if (v) A.aiSetup();
  return false;
}

// ---- Repas analysé par l'IA : photo, description ou étiquette ----
// fs.ai = { mode: 'photo' | 'text' | 'label', img, text, busy, err, items: [{ name, g, k: {kcal,p,c,f,fib} pour 1 g, ref }], note, lab }
const FOOD_IDX = () => FOODS.slice(0, FOOD_BASE_N).map((f, i) => `${i}=${f.name.fr}`).join('; '); // v1.54 : sans la table Ciqual (trop long pour l'IA)
function aiMealPrompt(extra) {
  const lang = LANG_NAME[S.settings.lang];
  return `You are a precise nutrition assistant. Identify every food and drink in the user's meal, estimate the eaten quantity in grams (ml for drinks ≈ g) and its nutrition for that quantity. Use typical French portion sizes when unsure. ` +
    `Answer ONLY with JSON: {"items":[{"name":"short name in ${lang}","g":number,"kcal":number,"p":protein_g,"c":available_carbs_g,"f":fat_g,"fib":fiber_g,"ref":number}],"note":"one short sentence in ${lang} about uncertainty"}. ` +
    `"ref" = the index of the matching food in this reference list when it is clearly the same food (same cooking state), else -1: ${FOOD_IDX()}` + (extra ? `\nUser precision: ${extra}` : '');
}
// v1.39 : « Analyser avec l'IA » ouvre tout de suite la caméra (galerie en bas à gauche, modes Repas / Étiquette / Texte)
const aiNew = (mode, img = '') => ({ mode, img, text: '', extra: '', busy: false, err: '', items: null, note: '', lab: null });
let cam = null; // { on, stream, mode, denied }
A.aiMenu = async () => { if (await aiNeed()) camOpen('photo'); };
const camHint = m => t(m === 'label' ? 'camLabelHint' : 'aiTakeFoot');
function camOpen(mode) {
  cam = { on: true, stream: null, mode, denied: false, ios: camIos() }; haptic();
  openSheet(() => `<div class="cam">
    <video id="camV" playsinline muted autoplay></video>
    <button class="cam-x" data-a="closeSheet" aria-label="${t('cancel')}">${ic.x}</button>
    ${cam.ios ? `<div class="cam-ios">${ic.cam}<p>${t('camIosHint')}</p></div>` : ''}
    <div class="cam-bottom">
      <p class="cam-msg" id="camMsg">${camHint(cam.mode)}</p>
      <div class="cam-modes">${[['photo', 'camMeal'], ['label', 'camLab'], ['text', 'camTxt']].map(([k, l]) => `<button class="${cam.mode === k ? 'on' : ''}" data-a="camMode" data-k="${k}">${t(l)}</button>`).join('')}</div>
      <div class="cam-bar">
        <label class="cam-gal" aria-label="${t('camGallery')}">${ic.gallery}<input type="file" id="aiFile" accept="image/*" data-c="aiPhoto" hidden></label>
        <button class="cam-shot" data-a="camShot" aria-label="${t('camShot')}"></button><span></span>
      </div>
    </div>
    <input type="file" id="camNative" accept="image/*" capture="environment" data-c="aiPhoto" hidden></div>`, { cls: 'cam-sheet', after: camStart, onClose: camStop });
}
function camStop() { if (cam) { cam.on = false; SC.stopCamera(cam.stream); } cam = null; }
async function camStart(w) {
  const me = cam, v = w.querySelector('#camV'); if (!me || !v) return;
  if (me.ios) { me.denied = true; v.hidden = true; return; }
  try {
    const st = await SC.startCamera(v);
    if (!me.on) { SC.stopCamera(st); return; }
    me.stream = st; me.denied = false;
  } catch (e) {
    if (!me.on) return;
    // Caméra refusée ou absente : le déclencheur ouvre alors l'appareil photo de l'iPhone
    me.denied = true; v.hidden = true;
    const m = w.querySelector('#camMsg');
    if (m) m.textContent = t(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'camDenied' : 'camNo') + ' ' + t('camTip');
  }
}
// Retour dans l'appli : iOS coupe parfois la vidéo
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !cam || cam.denied || !cam.stream) return;
  const w = sheets.at(-1)?.wrap, v = w?.querySelector('#camV'); if (!v) return;
  if (cam.stream.getTracks().some(x => x.readyState === 'ended')) { cam.stream = null; camStart(w); } else v.play().catch(() => {});
});
A.camMode = d => {
  if (!cam) return;
  if (d.k === 'text') { closeSheet(); fs.ai = aiNew('text'); refreshSheet(); $('aiTxt')?.focus(); return; }
  cam.mode = d.k; haptic();
  document.querySelectorAll('.cam-modes button').forEach(b => b.classList.toggle('on', b.dataset.k === d.k));
  const m = $('camMsg'); if (m && (!cam.denied || cam.ios)) m.textContent = camHint(d.k);
};
// La photo garde ce qui est visible à l'écran (la vidéo est affichée en « cover »)
function camFrame(v, max = 1024) {
  const vw = v.videoWidth, vh = v.videoHeight, bw = v.clientWidth, bh = v.clientHeight;
  if (!vw || !vh || !bw || !bh) return null;
  const k = Math.max(bw / vw, bh / vh), sw = bw / k, sh = bh / k, sc = Math.min(1, max / Math.max(sw, sh)), cv = document.createElement('canvas');
  cv.width = Math.round(sw * sc); cv.height = Math.round(sh * sc);
  cv.getContext('2d').drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.8);
}
function camDone(img) {
  const mode = cam.mode;
  closeSheet(); fs.ai = aiNew(mode, img); haptic(); aiRun();
}
A.camShot = () => {
  if (!cam) return;
  if (cam.denied) { $('camNative')?.click(); return; }
  const v = $('camV'), img = v && cam.stream && camFrame(v);
  if (img) camDone(img);
};
C.aiPhoto = async (d, el) => {
  const f = el.files?.[0]; el.value = ''; if (!f || !cam) return;
  const me = cam; let img;
  try { img = await shrinkImage(f); } catch (e) { toast(t('aiImgErr')); return; }
  if (me === cam) camDone(img);
};
A.aiTextGo = () => { if (!fs.ai) return; fs.ai.text = ($('aiTxt')?.value || '').trim(); if (!fs.ai.text) { toast(t('enterValue')); return; } aiRun(); };
A.aiRetry = () => { if (!fs.ai) return; const x = $('aiExtra'); if (x) fs.ai.extra = x.value.trim(); aiRun(); };
A.aiPickAgain = () => camOpen(fs.ai?.mode === 'label' ? 'label' : 'photo');
async function aiRun() {
  const st = fs.ai; if (!st || st.busy) return;
  st.busy = true; st.err = ''; refreshSheet();
  try {
    if (st.mode === 'label') {
      const sys = `Read the nutrition facts label in the photo. Answer ONLY with JSON: {"name":"product name","brand":"brand or empty","per100":{"kcal":number,"p":number,"c":number,"f":number,"fib":number},"serving":grams_or_null}. Values per 100 g (convert if the label only gives per serving). Use null for values you cannot read.`;
      const j = aiJson(await aiCall([{ role: 'system', content: sys }, { role: 'user', content: [{ type: 'text', text: 'Label:' }, { type: 'image_url', image_url: { url: st.img } }] }], { json: true, max: 500 }));
      const v = j.per100 || {}, n = x => x == null || isNaN(+x) ? null : Math.round(+x * 10) / 10;
      st.lab = { name: String(j.name || '').trim() || t('aiProduct'), brand: String(j.brand || '').trim(), kcal: n(v.kcal), p: n(v.p), c: n(v.c), f: n(v.f), fib: n(v.fib) || 0, serving: n(j.serving) };
      if ([st.lab.kcal, st.lab.p, st.lab.c, st.lab.f].some(x => x == null)) st.err = t('aiLabelPart');
    } else {
      const user = st.mode === 'photo' ? [{ type: 'text', text: st.extra ? 'Meal photo. Precision: ' + st.extra : 'Meal photo.' }, { type: 'image_url', image_url: { url: st.img } }] : st.text + (st.extra ? '\nPrecision: ' + st.extra : '');
      const j = aiJson(await aiCall([{ role: 'system', content: aiMealPrompt() }, { role: 'user', content: user }], { json: true, max: 1500 }));
      const items = (Array.isArray(j.items) ? j.items : []).map(x => {
        const g = Math.max(1, Math.round(+x.g || 0)), ref = Number.isInteger(+x.ref) && +x.ref >= 0 && +x.ref < FOODS.length ? +x.ref : -1;
        const per = k => (+x[k] || 0) / g;
        return { name: String(x.name || '').trim() || '?', g, ref, k: { kcal: per('kcal'), p: per('p'), c: per('c'), f: per('f'), fib: per('fib') } };
      }).filter(x => x.g > 0 && (x.ref >= 0 || x.k.kcal > 0)).slice(0, 15);
      st.items = items; st.note = String(j.note || '').slice(0, 220);
      if (!items.length) st.err = t('aiNothing');
    }
  } catch (e) { st.err = aiErrTxt(e); }
  st.busy = false; refreshSheet();
}
// Ligne du journal pour un élément trouvé : valeurs de l'appli (Ciqual) si l'aliment est reconnu, sinon celles de l'IA
function aiItem(x) {
  if (x.ref >= 0) { const it = foodItem(FOODS[x.ref], x.g); it.ai = 1; return setUn(it, x.un, x.q); }
  const r = v => Math.round(v * x.g * 10) / 10;
  return setUn({ name: x.name, g: x.g, kcal: r(x.k.kcal), p: r(x.k.p), c: r(x.k.c), f: r(x.k.f), fib: r(x.k.fib), ai: 1 }, x.un, x.q);
}
function aiFoodView() {
  const st = fs.ai, ok = st.items?.length && !st.busy;
  const right = ok ? `<button class="txt bold" data-a="aiAdd">${t('addAll')}</button>` : st.lab && !st.busy ? `<button class="txt bold" data-a="aiLabAdd">${t('add')}</button>` : '';
  let h = sheetHead(t(st.mode === 'label' ? 'aiLabel' : st.mode === 'text' ? 'aiText' : 'aiPhoto'), `<button class="txt" data-a="aiBack">${ic.left}${t('back')}</button>`, right) + '<div class="sheet-body">';
  if (st.mode === 'text') h += `<div class="group top"><textarea class="notes" id="aiTxt" rows="3" placeholder="${t('aiTextPh')}">${esc(st.text)}</textarea></div><div class="pad top"><button class="btn-tinted" data-a="aiTextGo"${st.busy ? ' disabled' : ''}>${ic.ai}<span>${t('analyze')}</span></button></div>`;
  else if (st.img) h += `<div class="pad top"><img class="ai-img" src="${st.img}" alt=""></div><div class="pad"><button class="btn-tinted" data-a="aiPickAgain"${st.busy ? ' disabled' : ''}>${ic.cam}<span>${t('aiOther')}</span></button></div>`;
  if (st.busy) h += `<div class="ai-busy"><span class="spin-dot"></span>${t('aiBusy')}</div>`;
  if (st.err) h += `<p class="foot center danger">${esc(st.err)}</p>`;
  if (st.lab && !st.busy) {
    const x = st.lab, g0 = x.serving || 100;
    h += sec(x.brand ? `${x.name} · ${x.brand}` : x.name) + `<div class="group">${[['kcal', 'kcal', 'kcal'], ['p', 'protein', 'g'], ['c', 'carbs', 'g'], ['f', 'fat', 'g'], ['fib', 'fiber', 'g']].map(([k, l, u]) => `<label class="frow"><span>${t(l)} <small class="muted">${t('aiPer100')}</small></span><span><input class="num mono" inputmode="decimal" data-c="aiLab" data-k="${k}" value="${x[k] == null ? '' : nf(x[k])}" placeholder="?"> ${u}</span></label>`).join('')}
      <label class="frow"><span>${t('quantity')}</span><span class="qg"><input class="num mono" id="aiLabG" inputmode="decimal" value="${nf(g0)}"><select id="aiLabUn" data-c="aiLabUn" data-g="${nf(g0)}" aria-label="${t('unit')}">${unitOpts(labFood(x))}</select></span></label></div><p class="foot">${t('aiLabFoot')}</p>`;
  }
  if (ok) {
    const tot = st.items.map(aiItem).reduce((a, x) => ({ kcal: a.kcal + x.kcal, p: a.p + x.p, c: a.c + x.c, f: a.f + x.f }), { kcal: 0, p: 0, c: 0, f: 0 });
    h += `<div class="rx-top"><b class="mono">${nf(tot.kcal, 0)} kcal</b><span>${macroTxt(tot, ' g')}</span></div>`;
    h += `<div class="group">${st.items.map((x, k) => { const it = aiItem(x); return `<div class="row qrow"><div class="row-main"><div class="row-title">${esc(x.ref >= 0 ? L(FOODS[x.ref].name) : x.name)}${x.ref >= 0 ? ` <span class="role-tag">${t('aiKnown')}</span>` : ''}</div><div class="row-sub mono">${nf(it.kcal, 0)} kcal · ${macroTxt(it)}</div></div>${qtyCtl(aiFood(x), x, 'aiG', k)}<button class="icon-btn sm danger" data-a="aiDel" data-k="${k}" aria-label="${t('delete')}">${ic.x}</button></div>`; }).join('')}</div>`;
    if (st.note) h += `<p class="foot">${esc(st.note)}</p>`;
    h += `<p class="foot">${t('aiCheck')}</p>`;
  }
  if ((ok || st.err) && st.mode !== 'label' && !st.busy) h += `<div class="group top"><textarea class="notes" id="aiExtra" rows="2" placeholder="${t('aiExtraPh')}">${esc(st.extra || '')}</textarea></div><div class="pad top"><button class="btn-tinted" data-a="aiRetry">${ic.turn}<span>${t('aiRetry')}</span></button></div>`;
  return h + `<p class="foot">${t('aiSent')}</p></div>`;
}
A.aiBack = () => { fs.ai = null; refreshSheet(); };
const aiFood = x => x.ref >= 0 ? FOODS[x.ref] : { name: { fr: x.name } };
C.aiG = (d, el) => { const x = fs.ai?.items?.[+d.k]; if (x) applyQty(x, rowQty(x, aiFood(x), +pn(el.value))); };
C.aiGUn = (d, el) => { const x = fs.ai?.items?.[+d.k]; if (x) applyQty(x, rowQty(x, aiFood(x), 0, el.value)); };
A.aiDel = d => { fs.ai.items.splice(+d.k, 1); refreshSheet(); };
C.aiLab = (d, el) => { if (!fs.ai?.lab) return; const v = pn(el.value); fs.ai.lab[d.k] = v === '' ? null : v; };
A.aiAdd = () => {
  addLog(fs.ai.items.map(aiItem));
  save(); closeSheet(); render(); haptic(); toast(t('aiAdded'));
};
const labFood = x => ({ name: { fr: x.name || '' }, u: x.serving, prod: 1 });
C.aiLabUn = (d, el) => { $('aiLabG').value = el.value === 'g' ? d.g : '1'; };
A.aiLabAdd = () => {
  const x = fs.ai.lab, n = +pn($('aiLabG')?.value) || 0, un = $('aiLabUn')?.value || 'g', g = un === 'g' ? n : E.qtyG(labFood(x), un, n);
  if ([x.kcal, x.p, x.c, x.f].some(v => v == null || v === '') || !g) { toast(t('enterValue')); return; }
  const k = g / 100, r = v => Math.round((+v || 0) * k * 10) / 10;
  addLog([{ name: x.brand ? `${x.name} (${x.brand})` : x.name, g, kcal: r(x.kcal), p: r(x.p), c: r(x.c), f: r(x.f), fib: r(x.fib), ai: 1 }]);
  setUn(S.nutri.log[nDay].at(-1), un, n);
  save(); closeSheet(); render(); haptic(); toast(t('aiAdded'));
};

// ---- Coach IA (discussion) ----
function coachContext() {
  const p = S.nutri.profile, tg = currentTargets(), ws = [...S.workouts].sort((a, b) => b.start - a.start).slice(0, 6);
  const prog = activePrograms()[0];
  const lines = [];
  lines.push(`Today: ${dayKey(Date.now())}. Sex: ${mySex()}. Body weight: ${latestBw() || '?'} kg.` + (p?.height ? ` Height: ${p.height} cm.` : '') + (p?.birth ? ` Age: ${E.ageFromBirth(p.birth)}.` : ''));
  if (tg) lines.push(`Daily targets: ${Math.round(tg.kcal)} kcal, P ${tg.p} g, C ${tg.c} g, F ${tg.f} g.`);
  if (prog) lines.push(`Program "${prog.name}": ` + prog.days.map(d => `${d.name} = ${d.items.filter(x => x.exId).map(x => `${exById(x.exId).name.en} ${x.sets}x${x.min}-${x.max}`).join(', ')}`).join(' | '));
  if (ws.length) lines.push('Last workouts: ' + ws.map(w => `${dayKey(w.start)} ${w.name}: ` + w.exercises.map(e => `${exById(e.exId).name.en} ${E.workSets(e).map(s => `${s.w}x${s.r}`).join(' ')}`).join('; ')).join(' || '));
  const rc = recovery().slice(0, 8);
  if (rc.length) lines.push('Estimated muscle recovery (rough estimate from sets done, not a measurement): ' + rc.map(x => `${x.m} ${x.pct}% (trained ${x.h} h ago, ready in ${x.wait} h)`).join(', ') + '.');
  // v2.6 : sommeil, pas et cœur seulement si l'utilisateur l'a activé (Données Santé → « Les montrer au coach IA »)
  const hx = S.health?.ai && hlDays(); if (hx) { const td = dayKey(Date.now()), av = k => HL.avg(hx, k, 7, td), l = [['steps', 'steps/day'], ['sleep', 'min of sleep/night'], ['hr', 'bpm resting heart rate'], ['hrv', 'ms HRV']].map(([k, u]) => { const v = av(k).v; return v > 0 ? `${Math.round(v)} ${u}` : ''; }).filter(Boolean); if (l.length) lines.push('Health data, 7-day averages: ' + l.join(', ') + '.'); }
  const xs = Object.entries(S.exSet || {}); if (xs.length) lines.push('Rest / rep ranges the user chose personally (respect them): ' + xs.map(([id, x]) => `${exById(id)?.name?.en || id}${x.min != null ? ` ${x.min}-${x.max} reps` : ''}${x.rest != null ? ` rest ${x.rest}s` : ''}`).join(', ') + '.');
  return lines.join('\n');
}
// v1.43 : historique. S.aiChats = [{ id, ts, at, title, msgs }], S.aiCur = discussion affichée (null = nouvelle). Jamais exporté.
const CHAT_MAX = 40, MSG_MAX = 60;
let coachBusy = null, chatQ = ''; // coachBusy = discussion qui attend une réponse
function coachChats() {
  if (S.aiChat) { // ancienne discussion unique (1.38 à 1.42)
    if (S.aiChat.length) { const id = uid(); S.aiChats = [{ id, ts: Date.now(), at: Date.now(), title: '', msgs: S.aiChat }, ...(S.aiChats || [])]; S.aiCur = id; }
    delete S.aiChat; save();
  }
  return (S.aiChats ||= []);
}
const curChat = () => coachChats().find(c => c.id === S.aiCur) || null;
const chatName = c => c.title || (c.msgs.find(m => m.role === 'user')?.content || '').replace(/\s+/g, ' ').slice(0, 70) || t('coachNew');
const chatScroll = () => { const b = sheets.at(-1)?.wrap.querySelector('.coach-body'); if (b) b.scrollTop = b.scrollHeight; };
A.coachOpen = async () => {
  if (!await aiNeed()) return;
  coachChats(); openSheet(coachView, { after: w => { const b = w.querySelector('.sheet-body'); if (b) b.scrollTop = b.scrollHeight; } });
};
function coachView() {
  const c = curChat(), msgs = c?.msgs || [], n = coachChats().length, busy = !!c && coachBusy === c.id;
  const left = `${n ? `<button class="icon-btn sm acc" data-a="coachHist" aria-label="${t('coachHist')}">${ic.clock}</button>` : ''}${msgs.length ? `<button class="icon-btn sm acc" data-a="coachNew" aria-label="${t('coachNew')}">${ic.plus}</button>` : ''}`;
  let h = sheetHead(t('coachTitle'), left, doneBtn()) + '<div class="sheet-body coach-body">';
  if (!msgs.length) h += `<div class="qz-head"><span class="qz-emoji">${ic.chat}</span><h2 class="qz-q">${t('coachQ')}</h2><p class="qz-sub">${t('coachSub')}</p></div><div class="chips wrap-chips">${[1, 2, 3, 4].map(i => `<button class="chip" data-a="coachAsk" data-k="${i}">${esc(t('coachS' + i))}</button>`).join('')}</div>`;
  h += `<div class="chat">${msgs.map(m => `<div class="bub ${m.role === 'user' ? 'me' : 'ai'}">${esc(m.content).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')}</div>`).join('')}${busy ? `<div class="bub ai"><span class="spin-dot"></span></div>` : ''}</div>`;
  h += `<p class="foot">${t('coachFoot')}</p></div>`;
  h += `<div class="chat-in"><textarea id="coachTxt" rows="1" placeholder="${t('coachPh')}" enterkeyhint="send"></textarea><button class="icon-btn acc" data-a="coachSend" aria-label="${t('coachSend')}"${coachBusy ? ' disabled' : ''}>${ic.up}</button></div>`;
  return h;
}
A.coachAsk = d => { const el = $('coachTxt'); if (el) el.value = t('coachS' + d.k); A.coachSend(); };
A.coachNew = () => { S.aiCur = null; save(); haptic(); refreshSheet(); };

// Liste des discussions : la plus récente en haut, recherche dans tout le texte
const chatsFound = () => {
  const words = norm(chatQ).split(/\s+/).filter(Boolean);
  return [...coachChats()].sort((a, b) => b.at - a.at).filter(c => { const hay = norm([chatName(c), ...c.msgs.map(m => m.content)].join(' ')); return words.every(w => hay.includes(w)); });
};
function chatListHtml() {
  const l = chatsFound();
  if (!l.length) return `<div class="empty center">${t('noResult')}</div>`;
  return `<div class="group top">${l.map(c => `<div class="row sd-row"><button class="sd-hit" data-a="coachPick" data-id="${c.id}"><div class="row-main"><div class="row-title">${esc(chatName(c))}</div><div class="row-sub">${esc(dStr(c.at, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${tn('coachMsgs', c.msgs.length)}</div></div></button><button class="icon-btn sm acc" data-a="coachMore" data-id="${c.id}" aria-label="${t('edit')}">${ic.edit}</button></div>`).join('')}</div>`;
}
A.coachHist = () => {
  chatQ = '';
  openSheet(() => {
    let h = sheetHead(t('coachHist'), '', doneBtn()) + '<div class="sheet-body">';
    h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.plus}</span><span class="acc">${t('coachNew')}</span>`, a: 'coachHistNew' })}</div>`;
    if (coachChats().length > 4 || chatQ) h += `<div class="pad top"><div class="search">${ic.search}<input type="search" placeholder="${t('coachSearch')}" value="${esc(chatQ)}" data-in="coachSearch"></div></div>`;
    h += `<div id="chatList">${coachChats().length ? chatListHtml() : `<div class="empty center">${t('coachNone')}</div>`}</div>`;
    if (coachChats().length) h += `<div class="pad top"><button class="btn-tinted danger-t" data-a="coachWipe">${ic.trash}<span>${t('coachWipe')}</span></button></div>`;
    return h + `<p class="foot">${t('coachHistFoot', CHAT_MAX)}</p></div>`;
  }, { onClose: () => refreshSheet() });
};
I.coachSearch = (d, el) => { chatQ = el.value; const l = $('chatList'); if (l) l.innerHTML = chatListHtml(); };
A.coachHistNew = () => { S.aiCur = null; save(); closeSheet(); };
A.coachPick = d => { S.aiCur = d.id; save(); closeSheet(); setTimeout(chatScroll, 60); };
A.coachMore = async d => {
  const c = coachChats().find(x => x.id === d.id); if (!c) return;
  const v = await menu(chatName(c), [{ label: t('coachRename'), value: 'ren' }, { label: t('delete'), value: 'del', destructive: true }]);
  if (v === 'ren') { const n = await askText(t('coachRename'), { value: chatName(c) }); if (n == null) return; c.title = n.slice(0, 70); }
  else if (v === 'del') { S.aiChats = S.aiChats.filter(x => x.id !== c.id); if (S.aiCur === c.id) S.aiCur = null; }
  else return;
  save(); refreshSheet();
};
A.coachWipe = async () => {
  const v = await ask(t('coachWipeQ'), '', [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }]);
  if (v) { S.aiChats = []; S.aiCur = null; save(); refreshSheet(); }
};
A.coachSend = async () => {
  const el = $('coachTxt'), q = (el?.value || '').trim(); if (!q || coachBusy) return;
  let c = curChat();
  if (!c) { c = { id: uid(), ts: Date.now(), at: Date.now(), title: '', msgs: [] }; S.aiChats = [c, ...coachChats()].sort((a, b) => b.at - a.at).slice(0, CHAT_MAX); S.aiCur = c.id; }
  const msgs = c.msgs; msgs.push({ role: 'user', content: q }); c.at = Date.now(); coachBusy = c.id; save(); refreshSheet();
  setTimeout(chatScroll, 50);
  const sys = `You are "Raptor Coach", a friendly, evidence-based strength training and nutrition coach inside the Raptor Gym app. Answer in ${LANG_NAME[S.settings.lang]}, briefly (max ~150 words), concretely, using the user's data below when useful. Never give medical diagnoses; for pain, injury or health issues, advise seeing a professional. The user may be a teenager: no extreme diets, no drugs, conservative advice.\nUser data:\n${coachContext()}`;
  try {
    const r = await aiCall([{ role: 'system', content: sys }, ...msgs.slice(-12)], { max: 700 });
    msgs.push({ role: 'assistant', content: r.slice(0, 3000) });
  } catch (e) { msgs.push({ role: 'assistant', content: '⚠️ ' + aiErrTxt(e) }); }
  while (msgs.length > MSG_MAX) msgs.shift();
  c.at = Date.now(); coachBusy = null; save(); refreshSheet(); setTimeout(chatScroll, 50);
};
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target?.id === 'coachTxt') { e.preventDefault(); A.coachSend(); } });

// ---- v1.49 : check-list de défis écrits par l'utilisateur ----
const CL_IDEAS = ['clIdea1', 'clIdea2', 'clIdea3', 'clIdea4'];
const clList = () => S.checklist || (S.checklist = []);
// v1.63 : défi de performance (exercice + kg + répétitions), coché tout seul d'après les séances
const clText = x => x.perf ? `${exName(x.perf.exId)} : ${featLabel(x.perf)}` : x.txt;
function clAuto() {
  let n = 0;
  for (const x of clList()) {
    if (!x.perf || x.done || x.manual) continue;
    const { exId, w, r } = x.perf;
    const hit = [...S.workouts].sort((a, b) => a.start - b.start).find(wk => wk.exercises.some(e => e.exId === exId && E.workSets(e).some(s => +s.r >= r && (!w || +s.w >= w))));
    if (hit) { x.done = hit.start; n++; }
  }
  if (n) save();
  return n;
}
A.clPerf = () => openPicker(async exId => {
  if (exById(exId).timed || exById(exId).assist) { toast(t('clPerfNo')); return; }
  let w = 0;
  if (!isRepsOnly(exId)) { const v = await askText(t('clPerfW', uW()), { numeric: true }); w = wIn(pn(v ?? '')); if (!(w > 0)) return; }
  const r = Math.round(+pn(await askText(t('clPerfR'), { numeric: true }) ?? ''));
  if (!(r > 0)) return;
  clList().push({ id: uid(), perf: { exId, w, r }, txt: exName(exId), at: Date.now(), done: 0 }); haptic(); if (clAuto()) toast(t('clBravo')); clSave();
});
function clRow() {
  clAuto();
  const l = clList(), n = l.filter(x => x.done).length;
  return row({ title: `<span class="row-ic">${ic.check}</span><span class="acc">${t('clTitle')}</span>`, sub: l.length ? t('clCount', n, l.length) : t('clSub'), a: 'clOpen', chev: true });
}
const clSave = () => { save(); render(); refreshSheet(); };
const clItem = x => `<div class="row cl-row${x.done ? ' done' : ''}"><button class="cl-tick" data-a="clToggle" data-id="${esc(x.id)}" aria-pressed="${!!x.done}" aria-label="${esc(clText(x))}"><span class="act-check${x.done ? ' on' : ''}">${x.done ? ic.check : ''}</span></button><button class="row-main" data-a="${x.perf ? 'clToggle' : 'clEdit'}" data-id="${esc(x.id)}"><div class="row-title">${esc(clText(x))}</div>${x.done ? `<div class="row-sub">${t('clDoneOn', dStr(x.done, { day: 'numeric', month: 'short', year: 'numeric' }))}</div>` : ''}</button><button class="icon-btn sm danger" data-a="clDel" data-id="${esc(x.id)}" aria-label="${t('delete')}">${ic.trash}</button></div>`;
A.clOpen = () => openSheet(() => {
  clAuto();
  const l = clList(), todo = l.filter(x => !x.done), done = l.filter(x => x.done).sort((a, b) => b.done - a.done);
  let h = sheetHead(t('clTitle'), '', doneBtn()) + `<div class="sheet-body"><div class="group top">${row({ title: `<span class="row-ic">${ic.plus}</span><span class="acc">${t('clAdd')}</span>`, a: 'clAdd' })}${row({ title: `<span class="row-ic">${ic.spark}</span><span class="acc">${t('clPerfAdd')}</span>`, sub: t('clPerfSub'), a: 'clPerf' })}</div>`;
  if (todo.length) h += sec(t('clTodo')) + `<div class="group">${todo.map(clItem).join('')}</div>`;
  if (done.length) h += sec(t('clDoneSec', done.length)) + `<div class="group">${done.map(clItem).join('')}</div>`;
  if (!l.length) h += sec(t('clIdeas')) + `<div class="group">${CL_IDEAS.map(k => row({ title: esc(t(k)), right: ic.plus, a: 'clIdea', data: { k } })).join('')}</div>`;
  return h + `<p class="foot">${t('clFoot')}</p></div>`;
});
const clPush = txt => { clList().push({ id: uid(), txt: txt.slice(0, 120), at: Date.now(), done: 0 }); haptic(); clSave(); };
A.clAdd = async () => { const v = await askText(t('clNew'), { placeholder: t('clPh') }); if (v) clPush(v); };
A.clIdea = d => clPush(t(d.k));
A.clToggle = d => { const x = clList().find(y => y.id === d.id); if (!x) return; x.done = x.done ? 0 : Date.now(); if (x.perf) x.manual = true; haptic(); if (x.done) toast(t('clBravo')); clSave(); };
A.clEdit = async d => { const x = clList().find(y => y.id === d.id); if (!x) return; const v = await askText(t('clEditQ'), { value: x.txt }); if (v) { x.txt = v.slice(0, 120); clSave(); } };
A.clDel = async d => {
  const x = clList().find(y => y.id === d.id); if (!x) return;
  if (!await ask(t('clDelQ'), clText(x), [{ label: t('cancel'), value: false, style: 'cancel' }, { label: t('delete'), value: true, style: 'destructive' }])) return;
  S.checklist = clList().filter(y => y.id !== d.id); clSave();
};

// ---- v1.48 : résumé et conseils de l'IA après une séance ----
// Gardé dans la séance (w.ai = { txt, at }) ; effacé si la séance est modifiée.
const wsBusy = new Set(), wsErr = {};
const wsSets = e => E.workSets(e).map(s => `${s.w}x${s.r}` + (s.rpe !== '' && s.rpe != null ? `@RPE${s.rpe}` : '') + (s.type === 'f' ? '(failure)' : s.type === 'd' ? '(drop)' : '') + (s.note ? ` [${s.note}]` : '')).join(' ');
function wsContext(w) {
  const p = S.nutri.profile, tg = currentTargets(), older = S.workouts.filter(x => x.id !== w.id && x.start < w.start).sort((a, b) => b.start - a.start);
  const day = S.programs.find(x => x.id === w.programId)?.days.find(x => x.id === w.dayId);
  const head = x => `${dayKey(x.start)} "${x.name}", ${Math.round((x.end - x.start) / 60000)} min, ${x.exercises.reduce((a, e) => a + E.workSets(e).length, 0)} work sets, ${Math.round(E.volume(x))} kg total volume`;
  const lines = [`Sex: ${mySex()}. Body weight: ${latestBw() || '?'} kg.` + (p?.birth ? ` Age: ${E.ageFromBirth(p.birth)}.` : '') + (tg ? ` Daily targets: ${Math.round(tg.kcal)} kcal, protein ${tg.p} g.` : '')];
  lines.push(`\nWORKOUT TO REVIEW: ${head(w)}.` + (w.notes ? ` Note: ${w.notes.slice(0, 300)}` : ''));
  for (const e of w.exercises) {
    const it = day?.items.find(x => x.exId === e.exId), past = E.sessionsFor(older, e.exId).slice(0, 3);
    lines.push(`- ${exById(e.exId).name.en}${exById(e.exId).timed ? ' (reps = seconds)' : ''}${exById(e.exId).assist ? ' (kg = assistance, lower is better)' : ''}${it ? ` [program: ${it.sets} sets of ${it.min}-${it.max}]` : ''}: ${wsSets(e) || 'warm-up only'}${e.notes ? ` | note: ${e.notes.slice(0, 200)}` : ''}`);
    lines.push('  previously: ' + (past.length ? past.map(z => `${dayKey(z.date)}: ${wsSets(z)}`).join(' / ') : 'never done before'));
  }
  if (older.length) lines.push('\nEARLIER WORKOUTS (newest first):\n' + older.slice(0, 8).map(x => `${head(x)}: ${x.exercises.map(e => exById(e.exId).name.en).join(', ')}`).join('\n'));
  else lines.push('\nNo earlier workout: this is the first one recorded.');
  return lines.join('\n');
}
const wsText = txt => esc(txt).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#+\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*]\s+/gm, '• ').replace(/\n/g, '<br>');
function wsInner(w) {
  if (wsBusy.has(w.id)) return `<div class="group"><div class="ws-txt"><span class="spin-dot"></span> ${t('wsBusy')}</div></div>`;
  const err = wsErr[w.id] ? `<p class="foot ws-err">${esc(wsErr[w.id])}</p>` : '';
  if (w.ai) return `<div class="group"><div class="ws-txt">${wsText(w.ai.txt)}</div></div><p class="foot">${t('coachFoot')}</p>${err}<div class="pad"><button class="txt acc" data-a="wsAsk" data-id="${w.id}">${t('wsAgain')}</button></div>`;
  return `<div class="pad"><button class="btn-tinted" data-a="wsAsk" data-id="${w.id}">${ic.ai}<span>${t('wsAsk')}</span></button></div>${err}<p class="foot">${t('wsFoot')}</p>`;
}
const wsBox = w => sec(t('wsTitle')) + `<div class="ws-box" data-id="${w.id}">${wsInner(w)}</div>`;
// Mise à jour sur place : la feuille de fin de séance ne doit pas rejouer son animation
const wsPaint = id => { const w = S.workouts.find(x => x.id === id); if (w) document.querySelectorAll(`.ws-box[data-id="${id}"]`).forEach(el => { el.innerHTML = wsInner(w); }); };
A.wsAsk = async d => {
  const w = S.workouts.find(x => x.id === d.id); if (!w || wsBusy.has(w.id)) return;
  if (!await aiNeed()) return;
  wsBusy.add(w.id); delete wsErr[w.id]; wsPaint(w.id);
  const heads = [1, 2, 3, 4].map(i => `**${t('wsH' + i)}**`);
  const sys = `You are "Raptor Coach", an evidence-based strength training coach inside the Raptor Gym app. Review the user's workout and compare it with the earlier ones. Answer in ${LANG_NAME[S.settings.lang]}, max ~180 words, with exactly these four headings: ${heads.join(', ')}. Under the first: 2 sentences. Under the others: 1 to 3 short bullet points starting with "- ". Be concrete (exercise, kg, reps) and honest: say what did not improve. In the last section give precise targets for next time, with small load steps. Use only the data given, never invent a number or a past workout. Write exercise names in the answer language. RPE is out of 10. No medical diagnosis; if a note mentions pain, advise not to push through it and to see a professional. The user may be a teenager: conservative advice, no drugs, no extreme diets.`;
  try {
    const r = await aiCall([{ role: 'system', content: sys }, { role: 'user', content: wsContext(w) }], { max: 900 });
    const cur = S.workouts.find(x => x.id === d.id);
    if (cur) { cur.ai = { txt: r.slice(0, 3000), at: Date.now() }; save(); }
  } catch (e) { wsErr[w.id] = aiErrTxt(e); }
  wsBusy.delete(w.id); wsPaint(d.id);
};

// ================= Recherche Open Food Facts par nom =================
// fs.off = { q, busy, list, err }
const offRowHtml = q => `<div class="group top">${row({ title: `<span class="acc scan-row">${ic.search}${esc(t('offRow', q))}</span>`, sub: t('offRowSub'), a: 'offGo' })}</div>`;
A.offGo = async () => {
  const q = fs.q.trim(); if (!q) return;
  fs.off = { q, busy: true, list: [], err: '' }; refreshSheet();
  if (navigator.onLine === false) { fs.off.busy = false; fs.off.err = t('offOffline'); refreshSheet(); return; }
  const fields = 'code,product_name,product_name_fr,product_name_en,generic_name_fr,brands,nutriments,serving_quantity,product_quantity';
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&sort_by=unique_scans_n&fields=${fields}`, { signal: ctl.signal, credentials: 'omit' });
    const j = await r.json();
    const list = (j.products || []).map(p => SC.fromOff(p, String(p.code || ''))).filter(x => x.code && SC.complete(x));
    const seen = new Set(); fs.off.list = list.filter(x => { const k = norm(x.name + x.brand); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 25);
    if (!fs.off.list.length) fs.off.err = t('offNone');
  } catch (e) { fs.off.err = t(navigator.onLine === false ? 'offOffline' : 'offErr'); }
  finally { clearTimeout(tm); }
  if (fs.off) { fs.off.busy = false; refreshSheet(); }
};
function offView() {
  const o = fs.off;
  let h = sheetHead(t('offTitle'), `<button class="txt" data-a="offBack">${ic.left}${t('back')}</button>`, '') + '<div class="sheet-body">';
  h += `<p class="foot top">${esc(t('offFor', o.q))}</p>`;
  if (o.busy) h += `<div class="ai-busy"><span class="spin-dot"></span>${t('offBusy')}</div>`;
  if (o.err) h += `<p class="foot center danger">${esc(o.err)}</p>${o.busy ? '' : `<div class="pad"><button class="btn-tinted" data-a="offGo">${ic.turn}<span>${t('scanRetry')}</span></button></div>`}`;
  if (o.list.length) h += `<div class="group">${o.list.map((x, k) => row({ title: esc(x.name), sub: (x.brand ? esc(x.brand) + ' · ' : '') + t('per100', nf(x.kcal, 0), nf(x.p), nf(x.c), nf(x.f)), a: 'offPick', data: { k } })).join('')}</div>`;
  return h + `<p class="foot">${t('offFoot')}</p></div>`;
}
A.offBack = () => { fs.off = null; refreshSheet(); };
A.offPick = d => { const x = fs.off?.list[+d.k]; if (!x) return; fs.prod = keepProd(x); fs.off = null; fs.sel = null; haptic(); refreshSheet(); };

// ================= Photos de démonstration des exercices =================
function exPhotoHtml(e) {
  const f = EXP[e.id]; if (!f || S.settings.exPhotos === false) return '';
  const src = i => `${EXP_BASE}${f}/${i}.jpg`;
  return sec(t('xphSec')) + `<div class="group xp-card"><div class="xp-fig"><img src="${src(0)}" alt="" loading="lazy" onerror="this.closest('.xp-card').hidden=true"><img class="xp-b" src="${src(1)}" alt="" loading="lazy" onerror="this.remove()"></div></div><p class="foot">${t('xphFoot')}</p>`;
}
C.setExPhotos = (d, el) => { S.settings.exPhotos = el.checked; save(); haptic(); };

// ================= Récupération sur le corps + séances prêtes =================
function recBodyHtml(list) {
  const lv = {}, fill = {}; Object.keys(MUSCLES).forEach(m => { lv[m] = 'rv0'; fill[m] = scaleCol(100); });
  list.forEach(x => { lv[x.m] = 'rv' + recCls(x.pct); fill[x.m] = scaleCol(x.pct); });
  return `<div class="group rcb"><div class="anat">${['front', 'back'].map(v => `<figure>${bodySvg(v, { lvl: lv, fill, act: 'recTap' })}</figure>`).join('')}</div>${scaleBar({ ready: RC_OK })}</div>`;
}
A.recTap = d => { const x = recovery().find(r => r.m === d.k); toast(`${L(MUSCLES[d.k]) || d.k} · ${x ? x.pct + ' % · ' + recWhen(x) : t('rcbFresh')}`); };
function dayReady(day) {
  // Seuls comptent les muscles que la séance travaille directement (coefficient 1) : le plus long à revenir décide
  const ms = new Set(day.items.flatMap(x => x.exId ? exById(x.exId).primaryMuscles.filter(m => E.coefOf(exById(x.exId), m) === 1) : []));
  const list = recovery(); if (!ms.size || !list.length) return '';
  const x = list.filter(y => ms.has(y.m) && y.wait).sort((a, b) => b.wait - a.wait)[0];
  return x ? ` · <span class="${x.pct < 40 ? 'danger' : 'warn'}">${esc(t('rdyWait', x.wait, L(MUSCLES[x.m])))}</span>` : ` · <span class="rdy-ok">${t('rdyOk')}</span>`;
}

// ================= Ton année (façon « Wrapped ») =================
const yrYear = () => { const d = new Date(); return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); };
function yrData(Y) {
  const ws = S.workouts.filter(w => new Date(w.start).getFullYear() === Y);
  if (!ws.length) return null;
  const vol = ws.reduce((a, w) => a + E.volume(w), 0), hrs = ws.reduce((a, w) => a + (w.end - w.start) / 36e5, 0);
  const sets = ws.reduce((a, w) => a + w.exercises.reduce((b, e) => b + E.countSets(e), 0), 0);
  const byM = Array(12).fill(0), byD = Array(7).fill(0); ws.forEach(w => { const d = new Date(w.start); byM[d.getMonth()]++; byD[d.getDay()]++; });
  const exN = {}; ws.forEach(w => w.exercises.forEach(e => { const n = E.countSets(e); if (n) exN[e.exId] = (exN[e.exId] || 0) + n; }));
  const fav = Object.entries(exN).sort((a, b) => b[1] - a[1])[0];
  let best = null;
  Object.keys(exN).forEach(id => {
    const ss = E.sessionsFor(ws, id).filter(s => E.bestE1rm(s.sets) > 0); if (ss.length < 2) return;
    const first = E.bestE1rm(ss[ss.length - 1].sets), top = Math.max(...ss.map(s => E.bestE1rm(s.sets))), g = top - first;
    if (g > 0 && (!best || g > best.g)) best = { id, g, first, top };
  });
  const ms = E.muscleSets(ws, exById, new Date(Y, 0, 1).getTime()), topM = Object.entries(ms).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => m);
  const days = new Set(ws.map(w => dayKey(w.start))), streak = E.flame(ws, flameGoalOf, Math.min(Date.now(), new Date(Y + 1, 0, 1).getTime() - 1), pausedDay()).best;
  const nutDays = Object.keys(S.nutri.log || {}).filter(k => k.startsWith(Y + '-')).length;
  const water = Object.entries(S.nutri.water || {}).filter(([k]) => k.startsWith(Y + '-')).reduce((a, [, v]) => a + v, 0);
  return { Y, n: ws.length, vol, hrs, sets, byM, byD, fav, best, topM, days: days.size, streak, nutDays, water };
}
function yrSlides(D) {
  const mName = i => new Date(D.Y, i, 1).toLocaleDateString(loc(), { month: 'long' }), dName = i => new Date(2026, 1, i + 1).toLocaleDateString(loc(), { weekday: 'long' }); // 1er fév. 2026 = dimanche
  const mBest = D.byM.indexOf(Math.max(...D.byM)), dBest = D.byD.indexOf(Math.max(...D.byD));
  const rex = D.vol / 8000;
  const s = [
    { bg: 0, big: String(D.Y), t: t('yrHello'), sub: t('yrHelloSub') },
    { bg: 1, big: String(D.n), t: tn('yrSessions', D.n), sub: t('yrHours', nf(D.hrs, 0), nf(D.days, 0)) },
    { bg: 2, big: nf(D.vol / 1000, 1) + ' t', t: t('yrTonnage'), sub: rex >= 1 ? t('yrRex', nf(rex, 1)) : t('yrRexSmall', nf(D.vol / 600, 1)) },
    { bg: 3, big: mName(mBest), t: t('yrMonth', D.byM[mBest]), sub: t('yrDay', dName(dBest)) },
  ];
  if (D.fav) s.push({ bg: 4, big: '★', t: t('yrFav'), sub: t('yrFavSub', exName(D.fav[0]), D.fav[1]) });
  if (D.best) s.push({ bg: 5, big: '+' + kw(D.best.g, 1), t: t('yrBest', exName(D.best.id)), sub: t('yrBestSub', nf(D.best.first, 1), nf(D.best.top, 1)) });
  s.push({ bg: 6, big: String(D.streak), t: tn('yrStreak', D.streak), sub: t('yrSets', nf(D.sets, 0)) });
  if (D.topM.length) s.push({ bg: 7, big: '💪', t: t('yrMuscles'), sub: D.topM.map(m => L(MUSCLES[m]) || m).join(' · ') });
  if (D.nutDays) s.push({ bg: 1, big: String(D.nutDays), t: tn('yrNut', D.nutDays), sub: D.water ? t('yrWater', nf(D.water / 1000, 0)) : t('yrNutSub') });
  s.push({ bg: 0, big: '🦖', t: t('yrBye', D.Y + 1), sub: t('yrByeSub'), end: true });
  return s;
}
const YR_BG = [['#1d1b4b', '#7b2ff7'], ['#0b3d2e', '#1fbf75'], ['#3a0d14', '#ff375f'], ['#0a2a4a', '#32ade6'], ['#3b2600', '#ffb800'], ['#2b0a3d', '#bf5af2'], ['#082b2a', '#00c7be'], ['#2a1206', '#ff6b3d']];
let yr = { i: 0, D: null, S: [] };
A.yrOpen = d => {
  const Y = d?.y ? +d.y : yrYear(), D = yrData(Y);
  if (!D) { toast(t('yrNone', Y)); return; }
  yr = { i: 0, D, S: yrSlides(D) }; S.wrapSeen = Y; save();
  openSheet(yrView, { cls: 'yr-sheet', onClose: () => { if (tab === 'workout') render(); } });
};
function yrView() {
  const s = yr.S[yr.i], [a, b] = YR_BG[s.bg % YR_BG.length];
  return `<div class="yr" style="--ya:${a};--yb:${b}"><div class="yr-bars">${yr.S.map((_, k) => `<i class="${k < yr.i ? 'done' : k === yr.i ? 'on' : ''}"></i>`).join('')}</div>
    <button class="yr-x" data-a="closeSheet" aria-label="${t('done')}">${ic.x}</button>
    <div class="yr-c"><div class="yr-big">${esc(s.big)}</div><h2>${esc(s.t)}</h2><p>${esc(s.sub)}</p>${s.end ? `<div class="yr-acts"><button class="btn-primary" data-a="yrShare">${ic.share}<span>${t('yrShare')}</span></button></div>` : ''}</div>
    <button class="yr-tap l" data-a="yrNav" data-k="-1" aria-label="${t('prevDay')}"></button><button class="yr-tap r" data-a="yrNav" data-k="1" aria-label="${t('nextDay')}"></button></div>`;
}
A.yrNav = d => { const n = yr.i + +d.k; if (n < 0) return; if (n >= yr.S.length) { closeSheet(); return; } yr.i = n; haptic(); refreshSheet(); };
function yearCard() {
  const d = new Date(), m = d.getMonth(), dd = d.getDate();
  if (!((m === 11 && dd >= 10) || m === 0)) return '';
  const Y = yrYear(); if (S.wrapSeen === Y || S.wrapHide === Y) return '';
  const n = S.workouts.filter(w => new Date(w.start).getFullYear() === Y).length; if (n < 3) return '';
  return homeCard(ic.star, t('yrCard', Y), tn('yrCardSub', n), t('see'), 'yrOpen', 'yrHide', { y: Y });
}
A.yrHide = () => { S.wrapHide = yrYear(); save(); render(); };
A.yrShare = () => {
  const D = yr.D, cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 1080, 1920); gr.addColorStop(0, '#16123a'); gr.addColorStop(1, '#6d28d9');
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `600 44px ${FONT}`; g.textAlign = 'center'; g.fillText('RAPTOR GYM', 540, 170);
  g.fillStyle = '#fff'; g.font = `800 150px ${FONT}`; g.fillText(String(D.Y), 540, 360);
  g.font = `600 52px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(t('yrImgTitle'), 540, 450);
  const tiles = [[String(D.n), tn('yrSessions', D.n)], [nf(D.hrs, 0) + ' h', t('stTime')], [nf(D.vol / 1000, 1) + ' t', t('yrTonnage')], [String(D.streak), t('regBest')]];
  tiles.forEach(([v, l], i) => {
    const x = 90 + (i % 2) * 465, y = 560 + Math.floor(i / 2) * 330;
    g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, x, y, 435, 290, 40); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; fitText(g, v, 380, 110, 800); g.fillText(v, x + 217, y + 160);
    g.fillStyle = 'rgba(255,255,255,.75)'; fitText(g, l, 390, 38, 600); g.fillText(l, x + 217, y + 230);
  });
  g.textAlign = 'center'; g.fillStyle = '#fff';
  let y = 1290;
  if (D.fav) { fitText(g, '★ ' + exName(D.fav[0]), 900, 50, 700); g.fillText('★ ' + exName(D.fav[0]), 540, y); y += 90; }
  if (D.best) { const s = `${exName(D.best.id)} +${kw(D.best.g, 1)}`; fitText(g, s, 900, 46, 600); g.fillText(s, 540, y); y += 90; }
  if (D.topM.length) { const s = D.topM.map(m => L(MUSCLES[m]) || m).join(' · '); fitText(g, s, 900, 42, 500); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(s, 540, y); }
  g.font = `500 36px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('🦖 ' + appUrl().replace(/^https?:\/\//, ''), 540, 1800);
  shareCanvas(cv, `raptor-gym-${D.Y}.png`);
};

// ================= Image de partage d'une séance =================
A.shareImg = d => {
  const w = S.workouts.find(x => x.id === d.id); if (!w) return;
  const acc = S.settings.accent || '#0A84FF', cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 1080, 1350);
  gr.addColorStop(0, hexMix(acc, 0.55)); gr.addColorStop(1, hexMix(acc, 0.18)); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `700 36px ${FONT}`; g.textAlign = 'left'; g.fillText('RAPTOR GYM', 80, 110);
  g.fillStyle = '#fff'; fitText(g, w.name, 920, 84, 800); g.fillText(w.name, 80, 220);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `500 40px ${FONT}`; g.fillText(dStr(w.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 80, 285);
  const nSets = w.exercises.reduce((a, e) => a + E.countSets(e), 0);
  [[dur(w.end - w.start), t('duration')], [kw(E.volume(w), 0), t('volume')], [String(nSets), t('sets')]].forEach(([v, l], i) => {
    const x = 80 + i * 315; g.fillStyle = 'rgba(255,255,255,.14)'; rr(g, x, 340, 290, 190, 34); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; fitText(g, v, 260, 64, 800); g.fillText(v, x + 145, 440);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `600 32px ${FONT}`; g.fillText(l, x + 145, 495);
  });
  g.textAlign = 'left'; let y = 620;
  const exs = w.exercises.filter(e => E.countSets(e));
  exs.slice(0, 8).forEach(e => {
    const ws2 = E.workSets(e), bst = ws2.reduce((b, s) => (+s.w * (1 + (+s.r || 0) / 30)) > (b ? +b.w * (1 + (+b.r || 0) / 30) : -1) ? s : b, null);
    g.fillStyle = '#fff'; fitText(g, exName(e.exId), 640, 40, 650); g.fillText(exName(e.exId), 80, y);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = `600 38px ${FONT}`; g.textAlign = 'right';
    g.fillText(`${E.countSets(e)} × ${bst ? (+bst.w ? kw(bst.w) + ' × ' : '') + (bst.r || '–') : '–'}`, 1000, y); g.textAlign = 'left';
    y += 78;
  });
  if (exs.length > 8) { g.fillStyle = 'rgba(255,255,255,.65)'; g.font = `500 34px ${FONT}`; g.fillText(t('shiMore', exs.length - 8), 80, y); }
  g.fillStyle = 'rgba(255,255,255,.55)'; g.font = `500 30px ${FONT}`; g.textAlign = 'center'; g.fillText('🦖 ' + appUrl().replace(/^https?:\/\//, ''), 540, 1300);
  shareCanvas(cv, `seance-${dayKey(w.start)}.png`);
};

// ================= Minuteur d'intervalles (Tabata, EMOM, AMRAP, perso, chrono) =================
let iv = { mode: 'tabata', work: 20, rest: 10, rounds: 8, emom: 10, amrap: 12, prep: 10, run: null };
const IV_MODES = [['tabata', 'ivTabata'], ['emom', 'ivEmom'], ['amrap', 'ivAmrap'], ['custom', 'ivCustom'], ['chrono', 'ivChrono']];
function ivPhases() {
  const P = [{ k: 'prep', d: iv.prep, r: 0 }];
  if (iv.mode === 'tabata') for (let r = 1; r <= 8; r++) { P.push({ k: 'work', d: 20, r }); if (r < 8) P.push({ k: 'rest', d: 10, r }); }
  else if (iv.mode === 'emom') for (let r = 1; r <= iv.emom; r++) P.push({ k: 'work', d: 60, r });
  else if (iv.mode === 'amrap') P.push({ k: 'work', d: iv.amrap * 60, r: 1 });
  else for (let r = 1; r <= iv.rounds; r++) { P.push({ k: 'work', d: iv.work, r }); if (r < iv.rounds && iv.rest) P.push({ k: 'rest', d: iv.rest, r }); }
  return P;
}
const ivRounds = () => iv.mode === 'tabata' ? 8 : iv.mode === 'emom' ? iv.emom : iv.mode === 'amrap' ? 1 : iv.rounds;
function tone(f = 880, d = 0.12) {
  if (!S.settings.sound || !actx) return;
  const t0 = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
  o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + d + 0.02);
}
let ivTimer = null, ivLock = null;
A.ivOpen = () => openSheet(ivView, { onClose: ivStop });
function ivView() {
  const R = iv.run;
  let h = sheetHead(t('ivTitle'), '', doneBtn()) + '<div class="sheet-body">';
  if (!R) {
    h += `<div class="pad top"><div class="seg sm">${IV_MODES.map(([k, l]) => `<button class="${iv.mode === k ? 'on' : ''}" data-a="ivMode" data-k="${k}">${t(l)}</button>`).join('')}</div></div><p class="foot">${t('ivD_' + iv.mode)}</p>`;
    const step = (k, l, u, min, max, s) => `<div class="frow"><span>${t(l)}</span><span class="iv-step"><button class="icon-btn sm" data-a="ivStep" data-k="${k}" data-d="${-s}" data-min="${min}" data-max="${max}" aria-label="−">−</button><b class="mono">${u === 's' ? mmss(iv[k]) : iv[k] + (u ? ' ' + u : '')}</b><button class="icon-btn sm" data-a="ivStep" data-k="${k}" data-d="${s}" data-min="${min}" data-max="${max}" aria-label="+">${ic.plus}</button></span></div>`;
    const rows = iv.mode === 'emom' ? [step('emom', 'ivMinutes', 'min', 2, 60, 1)] : iv.mode === 'amrap' ? [step('amrap', 'ivMinutes', 'min', 2, 60, 1)] : iv.mode === 'custom' ? [step('work', 'ivWork', 's', 5, 600, 5), step('rest', 'ivRest', 's', 0, 600, 5), step('rounds', 'ivRounds', '', 1, 50, 1)] : [];
    if (iv.mode !== 'chrono') rows.push(step('prep', 'ivPrep', 's', 0, 30, 5));
    if (rows.length) h += `<div class="group top">${rows.join('')}</div>`;
    if (iv.mode !== 'chrono') { const tot = ivPhases().reduce((a, p) => a + p.d, 0); h += `<p class="foot">${t('ivTotal', mmss(tot))}</p>`; }
    h += `<div class="pad top"><button class="btn-primary" data-a="ivStart">${ic.play}<span>${t('ivStart')}</span></button></div><p class="foot">${t('ivFoot')}</p>`;
    return h + '</div>';
  }
  h += `<div class="iv-run ${R.chrono ? 'chrono' : 'ph-' + (R.P[R.i]?.k || 'work')}"><div class="iv-ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="iv-bg"/><circle id="ivArc" cx="100" cy="100" r="88" class="iv-fg" stroke-dasharray="0 553"/></svg><div class="iv-mid"><span id="ivPh" class="iv-ph"></span><b id="ivNum" class="mono">0:00</b><span id="ivRd" class="iv-rd"></span></div></div>`;
  h += `<div class="iv-btns"><button class="iv-b" data-a="ivPause">${R.paused ? ic.play : ic.pause}<span>${t(R.paused ? 'ivResume' : 'ivPauseB')}</span></button>${R.chrono ? `<button class="iv-b" data-a="ivLap">${ic.flame}<span>${t('ivLap')}</span></button>` : ''}<button class="iv-b danger" data-a="ivEnd">${ic.stop}<span>${t('ivEndB')}</span></button></div>`;
  if (R.chrono && R.laps.length) h += `<div class="group top">${R.laps.map((l, i) => row({ title: t('ivLapN', i + 1), right: `<span class="mono">${mmss(l / 1000)}</span>` })).reverse().join('')}</div>`;
  return h + '</div></div>';
}
A.ivMode = d => { iv.mode = d.k; haptic(); refreshSheet(); };
A.ivStep = d => { iv[d.k] = Math.max(+d.min, Math.min(+d.max, iv[d.k] + +d.d)); haptic(); refreshSheet(); };
A.ivStart = async () => {
  unlockAudio();
  iv.run = iv.mode === 'chrono' ? { chrono: true, t0: Date.now(), acc: 0, paused: false, laps: [], last: 0 } : { P: ivPhases(), i: 0, t0: Date.now(), acc: 0, paused: false, beeped: -1 };
  try { ivLock = await navigator.wakeLock?.request('screen'); } catch (e) { ivLock = null; }
  refreshSheet(); clearInterval(ivTimer); ivTimer = setInterval(ivTick, 200); ivTick(); haptic();
};
function ivElapsed(R) { return R.paused ? R.acc : R.acc + (Date.now() - R.t0); }
function ivTick() {
  const R = iv.run; if (!R) return;
  const num = $('ivNum'), ph = $('ivPh'), rd = $('ivRd'), arc = $('ivArc'), C2 = 553;
  if (R.chrono) { const ms = ivElapsed(R); if (num) num.textContent = mmss(ms / 1000); if (ph) ph.textContent = t('ivChrono'); if (arc) arc.setAttribute('stroke-dasharray', `${(ms / 60000 % 1) * C2} ${C2}`); return; }
  let el = ivElapsed(R) / 1000, i = 0;
  while (i < R.P.length && el >= R.P[i].d) { el -= R.P[i].d; i++; }
  if (i >= R.P.length) { beep(); haptic(); toast(t('ivDone')); ivStop(); refreshSheet(); return; }
  if (i !== R.i) { R.i = i; beep(); haptic(); const box = document.querySelector('.iv-run'); if (box) box.className = 'iv-run ph-' + R.P[i].k; }
  const p = R.P[i], left = p.d - el, s1 = Math.ceil(left);
  if (s1 <= 3 && s1 >= 1 && R.beeped !== i * 10 + s1) { R.beeped = i * 10 + s1; tone(660); }
  if (num) num.textContent = mmss(left);
  if (ph) ph.textContent = t('ivPh_' + p.k);
  if (rd) rd.textContent = p.k === 'prep' ? '' : t('ivRoundOf', p.r, ivRounds());
  if (arc) arc.setAttribute('stroke-dasharray', `${(1 - left / p.d) * C2} ${C2}`);
}
A.ivPause = () => { const R = iv.run; if (!R) return; if (R.paused) { R.paused = false; R.t0 = Date.now(); } else { R.acc = ivElapsed(R); R.paused = true; } haptic(); refreshSheet(); setTimeout(ivTick, 30); };
A.ivLap = () => { const R = iv.run; if (!R) return; const ms = ivElapsed(R); R.laps.push(ms - R.last); R.last = ms; haptic(); refreshSheet(); setTimeout(ivTick, 30); };
A.ivEnd = () => { ivStop(); refreshSheet(); };
function ivStop() { clearInterval(ivTimer); ivTimer = null; iv.run = null; try { ivLock?.release(); } catch (e) { /* rien */ } ivLock = null; }

// ================= Niveaux de force (repères approximatifs, 1RM estimé ÷ poids de corps) =================
const SL_N = ['slBeg', 'slNov', 'slInt', 'slAdv', 'slEli'];
const slRound = kg => { const q = kg < 30 ? 0.5 : 2.5; return Math.ceil(kg / q) * q; }; // petites charges : paliers de 0,5 kg
// v1.87 : meilleure série d'un exercice, dans l'unité de son repère (voir strength.js). Séries longues : Epley jusqu'à 30 reps, marqué « ≈ » au-delà de 12.
function slBest(id) {
  const s = SL[id], bw = latestBw(), ex = exById(id); if (!s || !bw || !ex) return null;
  let b = null;
  for (const ss of E.sessionsFor(S.workouts, id)) for (const x of ss.sets) {
    const w = +x.w || 0, n = Math.min(30, +x.r || 0), ep = n > 1 ? 1 + n / 30 : 1; if (!n) continue;
    let r = 0, v = 0; // r = valeur comparée aux seuils, v = valeur affichée
    if (s.k === 'reps') r = v = s.frac && w > 0 ? 30 * ((1 + w / (bw * s.frac)) * (1 + n / 30) - 1) : +x.r;
    else if (s.k === 'sec') r = v = +x.r;
    else if (s.k === 'hand') { r = w / bw; v = w; }
    else if (s.k === 'bw') { const tot = (ex.assist ? bw - w : bw + w) * ep; r = tot / bw; v = tot - bw; }
    else { v = E.epley(w, n) || w * (1 + n / 30); r = v / bw; }
    if (r > 0 && (!b || r > b.r)) b = { r, v, long: n > 12 && s.k !== 'reps' && s.k !== 'sec' };
  }
  return b;
}
function slOf(id) {
  const s = SL[id], b = slBest(id); if (!b) return null;
  const bw = latestBw(), st = s[mySex() === 'f' ? 'f' : 'm']; let lv = -1; st.forEach((v, i) => { if (b.r >= v) lv = i; });
  return { ...b, k: s.k || '', lv, st, bw, est: !!s.est || b.long, next: lv < 4 ? st[lv + 1] : null };
}
// Meilleure perf et palier suivant, écrits dans l'unité du repère
const slVal = x => x.k === 'reps' ? tn('nReps', Math.round(x.v)) : x.k === 'sec' ? `${Math.round(x.v)} s` : x.k === 'hand' ? t('slvHand', nf(x.v, 1))
  : x.k === 'bw' ? t(x.v >= 0 ? 'slvBw' : 'slvBwNeg', nf(Math.abs(x.v), 1)) : `${kw(x.v)} (${nf(x.r, 2)} × ${t('slBw')})`;
function slNextTxt(x) {
  if (x.next == null) return '';
  const n = t(SL_N[x.lv + 1]);
  if (x.k === 'reps') return t('mrkNextR', n, tn('nReps', Math.ceil(x.next)));
  if (x.k === 'sec') return t('mrkNextR', n, Math.ceil(x.next) + ' s');
  if (x.k === 'hand') return t('mrkNextH', n, nf(slRound(x.next * x.bw), 1));
  if (x.k === 'bw') { const kg = slRound(Math.max(0, x.next - 1) * x.bw), reps = Math.ceil(30 * (x.next - 1)); return reps <= 1 ? t('mrkNextBw0', n) : reps <= 30 ? t('mrkNextBw', n, reps, nf(kg, 1)) : t('mrkNextBwK', n, nf(kg, 1)); }
  return t('mrkNext', n, nf(slRound(x.next * x.bw), 1));
}
const slPos = x => Math.max(0, Math.min(100, x.lv < 0 ? 10 * x.r / x.st[0] : x.lv >= 4 ? 90 + 10 * Math.min(1, (x.r - x.st[4]) / (x.st[4] - x.st[3])) : 20 * x.lv + 10 + 20 * (x.r - x.st[x.lv]) / (x.st[x.lv + 1] - x.st[x.lv])));
const slBar = x => `<div class="sl-bar">${SL_N.map((n, i) => `<span class="${i <= x.lv ? 'on' : ''}">${t(n)}</span>`).join('')}<i style="left:${f1(slPos(x))}%"></i></div>`;
function strengthHtml(e) {
  if (!SL[e.id]) return '';
  const x = slOf(e.id);
  if (!x) return sec(t('slSec')) + `<div class="group"><div class="empty">${t(latestBw() ? 'slNoRec' : 'slNoBw')}</div></div>`;
  return sec(t('slSec')) + `<div class="group sl-card"><div class="row"><div class="row-main"><div class="row-title"><b class="acc">${x.est ? '≈ ' : ''}${mrkName(x)}</b> · <span class="mono">${slVal(x)}</span></div><div class="row-sub wrap">${x.next == null ? t('slTop') : slNextTxt(x)}</div></div></div>${slBar(x)}</div><p class="foot">${t('slFoot', nf(x.bw))}${x.est ? ' ' + t('mrkEstFoot') : ''}</p>`;
}
A.slOpen = () => openSheet(() => {
  let h = sheetHead(t('slSec'), '', doneBtn()) + '<div class="sheet-body">';
  if (!latestBw()) h += `<p class="foot top">${t('slNoBw')}</p>`;
  h += `<div class="group top">${SL_MAIN.map(id => { const x = slOf(id); return `<button class="row sl-row" data-a="exDetail" data-id="${id}" data-v="perf"><div class="row-main"><div class="row-title">${esc(exName(id))}</div><div class="row-sub">${x ? `${x.est ? '≈ ' : ''}${mrkName(x)} · ${slVal(x)}` : t('slNoData')}</div>${x ? slBar(x) : ''}</div><span class="chev">${ic.chev}</span></button>`; }).join('')}</div>`;
  return h + `<p class="foot">${t('slFoot', nf(latestBw()))}</p></div>`;
});

// ================= Rangs par muscle (v1.86) =================
// Rang d'un muscle = meilleur niveau parmi les exercices faits qui le ciblent (coefficient 1) et qui ont un repère dans strength.js.
// Aucun exercice direct : on prend ceux où il aide (0,5, sinon 0,25), marqués « indirect ». On compare des niveaux (position 0 à 100
// entre Débutant et Élite), jamais des kilos : sinon les jambes gagneraient toujours.
function muscleRanks() {
  if (!latestBw()) return [];
  const best = {};
  for (const id of new Set(S.workouts.flatMap(w => w.exercises.map(e => e.exId)))) {
    const x = SL[id] && slOf(id); if (!x) continue;
    const pos = slPos(x), ex = exById(id);
    for (const m of E.coefMuscles(ex)) { const c = E.coefOf(ex, m), b = best[m]; if (c && (!b || c > b.c || (c === b.c && pos > b.pos))) best[m] = { m, id, x, pos, c, est: x.est || c < 1 }; }
  }
  return Object.values(best).sort((a, b) => b.pos - a.pos);
}
const mrkName = x => x.lv < 0 ? t('slBelow') : t(SL_N[x.lv]);
// Exercices à faire pour obtenir le rang d'un muscle : ceux du programme suivi d'abord, sinon les 2 premiers repères
function mrkHow(m) {
  const ids = Object.keys(SL).filter(id => exById(id) && E.coefOf(exById(id), m) === 1), pr = new Set((followedProgram()?.days || []).flatMap(d => d.items.map(i => i.exId)));
  return [...ids.filter(id => pr.has(id)), ...ids.filter(id => !pr.has(id))].slice(0, 2);
}
function ranksHtml() {
  let h = `<p class="foot rec-how">${t('mrkHow')}</p>`;
  if (!latestBw()) return h + `<div class="group"><div class="empty">${t('slNoBw')}</div></div>`;
  const list = muscleRanks(), fill = Object.fromEntries(list.map(r => [r.m, rankCol(r.pos)]));
  h += `<div class="group rcb mrk-body"><div class="anat">${['front', 'back'].map(v => `<figure>${bodySvg(v, { lvl: {}, fill, act: 'mrkTap' })}</figure>`).join('')}</div>${scaleBar({ ticks: [[10, t('slBeg')], [50, t('slInt')], [90, t('slEli')]] })}</div>`;
  const dir = list.filter(r => r.c === 1), a = dir[0], z = dir.at(-1), short = m => esc(L(MUSCLES[m]).replace(/ \(.*/, ''));
  if (dir.length >= 3 && a.pos - z.pos >= 10) h += `<div class="stats two mrk-top"><div class="stat"><b>${short(a.m)}</b><span>${t('mrkStrong')}</span></div><div class="stat"><b>${short(z.m)}</b><span>${t('mrkLate')}</span></div></div>`;
  h += sec(t('mrkList')) + (list.length ? `<div class="group mrk-list">${list.map((r, i) => `<button class="mrk-row" data-a="exDetail" data-id="${esc(r.id)}" data-v="perf"><span class="mrk-n mono">${i + 1}</span><span class="mrk-m">${esc(L(MUSCLES[r.m]))}</span><b class="mrk-l">${r.est ? '≈ ' : ''}${mrkName(r.x)}</b><span class="rec-bar"><i style="width:${Math.max(4, r.pos)}%;background:${rankCol(r.pos)}"></i></span><small>${esc(exName(r.id))}${r.c < 1 ? ` (${t('mrkInd')})` : ''} · ${slVal(r.x)}${r.x.next == null ? '' : ' · ' + slNextTxt(r.x)}</small></button>`).join('')}</div>` : `<div class="group"><div class="empty">${t('mrkNone')}</div></div>`);
  const got = new Set(list.map(r => r.m)), miss = Object.keys(MUSCLES).filter(m => !got.has(m)).map(m => [m, mrkHow(m)]).filter(x => x[1].length);
  if (miss.length) h += sec(t('mrkMiss')) + `<div class="group">${miss.map(([m, ids]) => row({ title: esc(L(MUSCLES[m])), sub: esc(ids.map(exName).join(', ')), a: 'exDetail', data: { id: ids[0] }, chev: true })).join('')}</div>`;
  return h + `<p class="foot">${t('mrkFoot', nf(latestBw()))}${knownSex() ? '' : ' ' + t('mrkSex')}</p>`;
}
A.mrkTap = d => { const r = muscleRanks().find(x => x.m === d.k); toast(`${L(MUSCLES[d.k]) || d.k} · ${r ? (r.est ? '≈ ' : '') + mrkName(r.x) : t('mrkNo')}`); };

// ================= Tendance du poids + masse grasse estimée =================
function bodyFat(b) {
  const h = +S.nutri.profile?.height, sx = mySex();
  if (!h || !b.waist || !b.neck || (sx === 'f' && !b.hips)) return null;
  const v = sx === 'f' ? 495 / (1.29579 - 0.35004 * Math.log10(+b.waist + +b.hips - +b.neck) + 0.22100 * Math.log10(h)) - 450
    : 495 / (1.0324 - 0.19077 * Math.log10(+b.waist - +b.neck) + 0.15456 * Math.log10(h)) - 450;
  return isFinite(v) && v > 2 && v < 60 ? Math.round(v * 10) / 10 : null;
}
function weightTrendHtml(body) {
  const now = Date.now(), pts = body.filter(b => +b.w > 0 && now - b.ts < 35 * 864e5);
  let h = '';
  if (pts.length >= 3 && pts.at(-1).ts - pts[0].ts >= 7 * 864e5) {
    const xs = pts.map(p => (p.ts - pts[0].ts) / 864e5), ys = pts.map(p => +p.w), n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    const sl = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / Math.max(1e-9, xs.reduce((a, x) => a + (x - mx) ** 2, 0)), wk = sl * 7;
    const last7 = pts.filter(p => now - p.ts < 7 * 864e5), avg = (last7.length ? last7 : pts.slice(-3)).reduce((a, p) => a + +p.w, 0) / (last7.length || Math.min(3, pts.length));
    const pc = 100 * wk / avg, sign = wk > 0.05 ? '+' : wk < -0.05 ? '−' : '±';
    const goal = S.nutri.profile?.goal;
    const hint = goal === 'lose' && wk > 0.1 ? t('trendHintLose') : goal === 'gain' && wk < -0.1 ? t('trendHintGain') : (goal === 'recomp' || goal === 'keep') && Math.abs(pc) > .35 ? t('trendHintKeep') : Math.abs(pc) > 1.2 ? t('trendHintFast') : '';
    h += `<div class="group top">${row({ title: t('trendTitle'), sub: t('trendSub', nf(avg, 1)) + (hint ? ' · ' + hint : ''), right: `<span class="mono ${Math.abs(wk) < 0.05 ? '' : 'acc'}">${sign}${kw(Math.abs(wk), 2)}/${t('trendWk')}</span>`, cls: 'wrap-sub' })}</div><p class="foot">${t('trendFoot')}</p>`;
  }
  const lb = [...body].reverse().find(b => bodyFat(b) != null);
  if (lb) h += `<div class="group top">${row({ title: t('bfTitle'), sub: t('bfSub', dStr(lb.ts, { day: 'numeric', month: 'long' })), right: `<span class="mono acc">≈ ${nf(bodyFat(lb), 1)} %</span>`, cls: 'wrap-sub' })}</div><p class="foot">${t('bfFoot')}</p>`;
  else if (body.some(b => b.waist)) h += `<p class="foot">${t(S.nutri.profile?.height ? 'bfNeed' : 'bfNeedH')}</p>`;
  return h;
}

// ================= Liste de courses =================
// S.nutri.shop = [{ id, ref?, name?, g, done }]
const shopList = () => (S.nutri.shop ||= []);
const catName = c => FOOD_CATS[c]?.[LANGS[S.settings.lang]] || FOOD_CATS[c]?.[0] || ''; // v1.38 : corrige aussi les titres vides de « Frigo / placards » (1.36)
function shopAdd(ref, g, name) {
  const L2 = shopList(), x = L2.find(y => ref ? y.ref === ref && !y.done : !y.ref && y.name === name && !y.done);
  if (x) x.g = Math.round((+x.g || 0) + (+g || 0)); else L2.push({ id: uid(), ref: ref || '', name: name || '', g: Math.round(+g || 0), done: false });
}
A.shopAddRx = () => {
  const r = rxGet(rx.id); if (!r) return;
  r.items.forEach(x => shopAdd(x.ref, x.g * rx.parts)); save(); haptic(); toast(t('shopAdded', r.items.length));
};
const shopName = x => x.ref ? (L(foodFr(x.ref)?.name) || x.ref) : x.name;
A.shopOpen = () => openSheet(() => {
  const L2 = shopList(), left = L2.filter(x => !x.done).length;
  let h = sheetHead(t('shopTitle'), L2.some(x => x.done) ? `<button class="txt" data-a="shopClean">${t('shopClean')}</button>` : '', doneBtn()) + '<div class="sheet-body">';
  if (!L2.length) h += `<div class="qz-head"><span class="qz-emoji">${ic.cart}</span><h2 class="qz-q">${t('shopEmpty')}</h2><p class="qz-sub">${t('shopEmptySub')}</p></div>`;
  h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.plus}</span><span class="acc">${t('shopAddOne')}</span>`, a: 'shopNew' })}</div>`;
  const cats = [...Object.keys(FOOD_CATS), ''];
  cats.forEach(c => {
    const xs = L2.filter(x => (x.ref ? foodFr(x.ref)?.cat || '' : '') === c); if (!xs.length) return;
    h += sec(c ? catName(c) : t('shopOther')) + `<div class="group">${xs.map(x => `<button class="row sd-row" data-a="shopTog" data-id="${x.id}" aria-pressed="${x.done}"><span class="sd-chk${x.done ? ' on' : ''}">${ic.check}</span><div class="row-main"><div class="row-title${x.done ? ' strike' : ''}">${esc(shopName(x))}</div></div>${x.g ? `<span class="row-right mono">${nf(x.g, 0)} g</span>` : ''}</button>`).join('')}</div>`;
  });
  if (L2.length) h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.share}</span><span class="acc">${t('shopShare')}</span>`, sub: tn('shopLeft', left), a: 'shopShare' })}${row({ title: `<span class="danger">${t('shopClear')}</span>`, a: 'shopClear' })}</div>`;
  return h + `<p class="foot">${t('shopFoot')}</p></div>`;
});
A.shopTog = d => { const x = shopList().find(y => y.id === d.id); if (x) { x.done = !x.done; save(); haptic(); refreshSheet(); } };
A.shopClean = () => { S.nutri.shop = shopList().filter(x => !x.done); save(); refreshSheet(); };
A.shopClear = async () => { const v = await ask(t('shopClearQ'), '', [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('shopClear'), value: 1, style: 'destructive' }]); if (v) { S.nutri.shop = []; save(); refreshSheet(); } };
A.shopNew = async () => {
  const v = await askText(t('shopAddOne'), { placeholder: t('shopAddPh') }); if (!v) return;
  const m = v.match(/^(.*?)(?:\s+(\d+)\s*g)?$/i), nm = (m?.[1] || v).trim(), g = +(m?.[2] || 0);
  const f = FOODS.find(x => norm(L(x.name)) === norm(nm) || norm(x.name.fr) === norm(nm));
  shopAdd(f ? f.name.fr : '', g, f ? '' : nm); save(); refreshSheet();
};
A.shopShare = () => { const xs = shopList().filter(x => !x.done); shareText(t('shopTitle') + '\n\n' + xs.map(x => `• ${shopName(x)}${x.g ? ` (${nf(x.g, 0)} g)` : ''}`).join('\n')); };

// Sauvegarde : la clé de l'IA ne part jamais dans le fichier
const expS = () => ({ ...S, ai: S.ai ? { ...S.ai, key: '' } : undefined, aiChat: undefined, aiChats: undefined, aiCur: undefined });

// ================= v1.40 =================
// ---------- Idées de repas par l'IA (avec la clé de l'assistant) ----------
// L'IA invente les recettes, mais n'a le droit qu'aux aliments de la base de l'appli (par numéro) : macros et
// micronutriments recalculés par l'appli, aliments évités retirés par l'appli (pas seulement demandés à l'IA).
let rxAi = { busy: false, err: '', ideas: [], wish: '', fridge: true, dropped: 0 };
const rxGet = id => RX.find(x => x.id === id) || rxAi.ideas.find(x => x.id === id);
const rxAiSlot = () => rx.cat && rx.cat !== 'veg' ? rx.cat : rxSlot();
function rxAiTarget() {
  const left = rxLeft(), slot = rxAiSlot(), cap = slot === 'snack' ? 400 : slot === 'bf' ? 650 : 850;
  if (!left || left.kcal < 150) return { kcal: Math.round(cap * 0.75), p: slot === 'snack' ? 20 : 35, left };
  const kcal = Math.round(Math.min(left.kcal, cap));
  return { kcal, p: Math.round(Math.max(15, Math.min(left.p > 0 ? left.p : 30, kcal * 0.3 / 4, 60))), left };
}
function rxAiHtml() {
  let h = '';
  if (!aiReady()) return h + `<div class="qz-head"><span class="qz-emoji">${ic.ai}</span><h2 class="qz-q">${t('rxAiQ')}</h2><p class="qz-sub">${t('rxAiNoKey')}</p></div><div class="pad"><button class="btn-primary" data-a="aiSetup">${t('rxAiSetup')}</button></div><p class="foot">${t('rxAiFoot')}</p>`;
  const tg = rxAiTarget(), have = (S.nutri.fridge || []).length;
  h += `<div class="chips">${[['bf', 'rxBf'], ['main', 'rxMain'], ['snack', 'rxSnack']].map(([k, l]) => `<button class="chip${rxAiSlot() === k ? ' on' : ''}" data-a="rxCat" data-k="${k}">${t(l)}</button>`).join('')}</div>`;
  h += `<p class="foot top">${t('rxAiTarget', tg.kcal, tg.p)}</p>`;
  h += `<div class="group"><label class="frow col-f"><span>${t('rxAiWish')}</span><input class="cell-input in-box" id="rxAiWish" value="${esc(rxAi.wish)}" placeholder="${esc(t('rxAiWishPh'))}" maxlength="120"></label>`;
  if (have) h += `<label class="frow"><span>${t('rxAiFridge', have)}</span><input type="checkbox" switch class="switch" data-c="rxAiFridge"${rxAi.fridge ? ' checked' : ''}></label>`;
  h += `</div>`;
  h += `<div class="pad top"><button class="btn-primary" data-a="rxAiGo"${rxAi.busy ? ' disabled' : ''}>${ic.spark}<span>${t(rxAi.ideas.length ? 'rxAiAgain' : 'rxAiGo')}</span></button></div>`;
  if (rxAi.busy) h += `<div class="ai-busy"><span class="spin-dot"></span>${t('rxAiBusy')}</div>`;
  if (rxAi.err) h += `<p class="foot center danger">${esc(rxAi.err)}</p>`;
  if (rxAi.ideas.length) h += `<div class="group top">${rxAi.ideas.map(r => rxRow(r, rxMac(r.tot) + ` · ${t('aboutMin', r.min)}`)).join('')}</div>`;
  if (rxAi.dropped) h += `<p class="foot">${tn('rxAiDropped', rxAi.dropped)}</p>`;
  return h + `<p class="foot">${t('rxAiFoot')}</p>`;
}
C.rxAiFridge = (d, el) => { rxAi.fridge = el.checked; haptic(); };
A.rxAiGo = async () => {
  if (rxAi.busy || !(await aiNeed())) return;
  rxAi.wish = ($('rxAiWish')?.value || '').trim();
  rxAi.busy = true; rxAi.err = ''; refreshSheet();
  const tg = rxAiTarget(), slot = rxAiSlot(), lang = LANG_NAME[S.settings.lang];
  const ban = Object.keys(S.nutri.ban || {}), fridge = rxAi.fridge ? (S.nutri.fridge || []) : [];
  const meal = { bf: 'breakfast', main: 'lunch or dinner', snack: 'snack' }[slot];
  const sys = `You are a sports nutrition cook. Propose 3 different, simple, realistic recipes for ONE person, for a ${meal}. ` +
    `Target for the portion: about ${tg.kcal} kcal and at least ${tg.p} g of protein. ` +
    `Use ONLY foods from the reference list, by their index, with the eaten weight in grams (cooked weight for pasta, rice, meat…). Salt, pepper, herbs and spices are allowed in the steps without being listed. ` +
    (ban.length ? `NEVER use these foods (allergy or dislike): ${ban.join(', ')}. ` : '') +
    (fridge.length ? `Prefer foods the user already has: ${fridge.join(', ')}. ` : '') +
    `Answer ONLY with JSON: {"ideas":[{"name":"short name in ${lang}","min":minutes,"ing":[{"ref":index,"g":grams}],"steps":["short step in ${lang}"]}]}. ` +
    `Reference list (index=name): ${FOOD_IDX()}`;
  const me = rxAi;
  try {
    const j = aiJson(await aiCall([{ role: 'system', content: sys }, { role: 'user', content: rxAi.wish ? `Wish: ${rxAi.wish}` : 'Go.' }], { json: true, max: 1800 }));
    if (me !== rxAi) return;
    const out = []; let dropped = 0;
    (Array.isArray(j.ideas) ? j.ideas : []).slice(0, 4).forEach((x, n) => {
      const ing = (Array.isArray(x.ing) ? x.ing : []).map(y => ({ f: FOODS[+y.ref], g: Math.round(+y.g) })).filter(y => y.f && y.g > 0 && y.g <= 1500);
      // Aliment évité, ingrédient inconnu ou recette vide : l'idée est retirée
      if (!ing.length || ing.length < (x.ing || []).length || ing.some(y => banOf(y.f))) { dropped++; return; }
      const items = ing.map(y => foodItem(y.f, y.g)), tot = sumLog(items), known = items.filter(i => MC.itemMicros(i));
      if (tot.kcal < 50) { dropped++; return; }
      const name = String(x.name || '').trim().slice(0, 70) || t('rxAiIdea', n + 1);
      const steps = (Array.isArray(x.steps) ? x.steps : []).map(s => String(s).trim()).filter(Boolean).slice(0, 10).map(s => [s, s, s]);
      out.push({ id: 'ai' + Date.now().toString(36) + n, ai: 1, name: [name, name, name], t: slot, min: Math.max(5, Math.min(180, Math.round(+x.min) || 20)),
        ing: ing.map(y => [y.f.name.fr, y.g]), spices: [], steps, items, tot, g: items.reduce((a, i) => a + i.g, 0),
        mi: known.length ? MC.sumMicros(known.map(MC.itemMicros)) : null, veg: ing.every(y => y.f.cat !== 'meat') });
    });
    rxAi.ideas = out; rxAi.dropped = dropped;
    if (!out.length) rxAi.err = t('rxAiNone');
  } catch (e) { if (me === rxAi) rxAi.err = aiErrTxt(e); }
  rxAi.busy = false; refreshSheet();
};

// ================= v2.6 : page « Ton profil » =================
// Une seule page pour tout ce qui sert aux calculs, présentée comme la maquette : chaque changement est enregistré tout de suite.
let pfD = null; // brouillon tant que le profil n'est pas complet (date de naissance, taille, poids)
const pfKeep = () => { const o = S.nutri.profile || {}, x = {}; ['bf', 'steps'].forEach(k => { if (o[k]) x[k] = o[k]; }); return x; }; // gardés quand le calculateur ou le questionnaire refait le profil
const pfCur = () => S.nutri.profile || pfD || (pfD = { sex: knownSex() || 'm', birth: '', height: null, weight: latestBw() || null, activity: 1.55, goal: 'keep', rate: null, goalPct: 0, prot: 'auto', fat: 'auto' });
const pfFull = p => E.ageFromBirth(p.birth) != null && p.height >= 120 && p.weight >= 30;
const pfSess = () => S.settings.wkGoal || (followedProgram() ? flameGoal() : null); // séances par semaine déclarées (ou celles du programme)
const pfGoal = p => p.goal || (p.goalPct < 0 ? 'lose' : p.goalPct > 0 ? 'gain' : 'keep');
function pfSave(o) {
  const p = { ...pfCur(), ...o };
  if (pfFull(p)) { S.nutri.profile = p; pfD = null; const r = E.macros(macroParams(p)); S.nutri.targets = { kcal: r.kcal, p: r.p, c: r.c, f: r.f, fib: r.fib }; } else if (S.nutri.profile) S.nutri.profile = p; else pfD = p;
  save();
}
A.profileOpen = () => openSheet(profileView, { onClose: render, hub: true });
const pxTile = (label, body, sub = '') => `<label class="px-t"><span class="px-l">${esc(label)}</span><span class="px-v">${body}</span>${sub ? `<small>${sub}</small>` : ''}</label>`;
const pxIn = (f, v, u, ph = '–', mode = 'decimal') => `<input class="px-n" inputmode="${mode}" value="${v ?? ''}" placeholder="${ph}" data-in="pfW" data-c="pfNum" data-f="${f}" style="--w:${String(v || v === 0 ? v : ph).length}"><em>${u}</em>`;
const pxChips = (list, a) => `<div class="px-chips">${list.map(([k, l, on]) => `<button class="chip${on ? ' on' : ''}" data-a="${a}" data-k="${k}">${esc(l)}</button>`).join('')}</div>`;
const PF_STEPS = [4000, 6200, 8700, 11200, 14000];
function profileView() {
  const p = pfCur(), age = E.ageFromBirth(p.birth), full = pfFull(p), r = full ? E.macros(macroParams(p)) : null, g = pfGoal(p), lb = [...S.body].reverse().find(b => bodyFat(b) != null), est = lb && bodyFat(lb), sess = pfSess(), teen = age != null && age < 18;
  let h = sheetHead(t('pfTitle'), '', doneBtn()) + '<div class="sheet-body px">';
  const gaps = healthGaps(); if (gaps.length) h += gapCard(gaps, 'pf');
  h += `<div class="px-g2">${pxTile(t('weight'), pxIn('weight', p.weight ? nw(p.weight) : '', uW()))}${pxTile(t('height'), pxIn('height', p.height || '', 'cm', '–', 'numeric'))}` +
    `<label class="px-t"><span class="px-l">${t('pfAge')}</span><span class="px-v"><b class="px-n">${age ?? '–'}</b><em>${t('years')}</em></span><input class="px-birth mono" inputmode="numeric" autocomplete="bday" maxlength="10" placeholder="${t('birthPh')}" aria-label="${t('birthDate')}" value="${esc(isoToDmy(p.birth))}" data-in="birthIn" data-c="pfBirth"></label>` +
    pxTile(t('pfFat'), pxIn('bf', p.bf ? nf(p.bf) : '', '%', est ? '≈ ' + nf(est, 0) : '–'), t(p.bf ? 'pfFatMe' : est ? 'pfFatEst' : 'pfFatOpt')) + '</div>';
  h += `<div class="px-card"><span class="px-l">${t('pfSex')}</span>${pxChips([['m', t('male'), p.sex === 'm'], ['f', t('female'), p.sex === 'f']], 'pfSex')}</div>`;
  h += `<div class="px-card"><span class="px-l">${t('pfSess')}</span><div class="px-nums">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="${n === sess ? 'on' : ''}" data-a="pfSess" data-k="${n}">${n}</button>`).join('')}</div></div>`;
  h += `<div class="px-card"><span class="px-l">${t('pfSteps')}</span>${pxChips(PF_STEPS.map((s, i) => [s, t('pfSt' + i), p.steps > 0 && HL.stepLevel(p.steps) === i]), 'pfSteps')}<small>${p.activity ? t('pfAct', t('actN_' + String(p.activity).replace('.', '_')).toLowerCase(), nf(p.activity, 3)) : ''}</small></div>`;
  h += `<div class="px-card"><span class="px-l">${t('pfLvl')}</span>${pxChips(['b', 'i', 'a'].map(k => [k, t('readLvl_' + k), readLvl() === k]), 'pfLvl')}${pxChips([['gym', L(GEAR.gym.name), (myGear() || []).includes('gym')], ['db', L(GEAR.db.name), myGear()?.includes('db') && !myGear().includes('gym')], ['body', t('pfBody'), !!myGear() && !myGear().some(k => k !== 'body')], ['more', t('pfGearMore'), false]], 'pfGear')}</div>`;
  h += `<p class="px-h">${t('pfGoal')}</p><div class="px-opts">${[['gain', 'mzGain', 'pfGainSub', 'up2'], ['lose', 'mzLose', 'pfLoseSub', 'down2'], ['recomp', 'recomp', 'pfRecSub', 'swap'], ['keep', 'mzKeep', 'pfKeepSub', 'equal']].map(([k, n, s, i]) => `<button class="px-o${g === k ? ' on' : ''}" data-a="pfGoal" data-k="${k}" aria-pressed="${g === k}">${ic[i]}<span><b>${t(n)}</b><small>${t(s)}</small></span><i>${g === k ? ic.check : ''}</i></button>`).join('')}</div>`;
  if (MZ_RATES[g]) h += `<div class="px-card"><span class="px-l">${t('pfRate')}</span>${pxChips(MZ_RATES[g].filter(x => !(teen && g === 'lose' && x[0] > 0.5)).map(x => [x[0], `${t(x[1])}${p.weight ? ' · ' + t('kgWeek', nf(p.weight * x[0] / 100, 2)) : ''}`, +p.rate === x[0]]), 'pfRate')}${teen && g === 'lose' ? `<small>${t('mzTeen')}</small>` : ''}</div>`;
  if (r) h += `<div class="px-acc"><span class="px-l">${t('pfEst')}</span><p><b>${nf(r.kcal, 0)}</b><span>${t('pfCalc', nf(r.bmr, 0), nf(p.activity, 3), (r.kcal - r.tdee >= 0 ? '+ ' : '− ') + nf(Math.abs(r.kcal - r.tdee), 0))}</span></p><p class="mono">${t('protein')} ${r.p} g · ${t('carbs')} ${r.c} g · ${t('fat')} ${r.f} g</p></div>` + (g === 'recomp' ? `<p class="foot">${t('recompFoot')}</p>` : '') + planNotes(p, r, age);
  else h += `<div class="px-acc off"><span class="px-l">${t('pfEst')}</span><p><b>–</b><span>${t('pfMiss')}</span></p></div>`;
  h += `<div class="group top">${row({ title: `<span class="row-ic">${ic.heart}</span>${t('hlTitle')}`, sub: hlSub(), a: 'healthOpen', chev: true })}${row({ title: `<span class="row-ic">${ic.gauge}</span>${t('pfFine')}`, sub: t('pfFineSub'), a: 'pfFine', chev: true })}</div>`;
  return h + `<p class="foot">${t('pfFoot')}</p></div>`;
}
const PF_LIM = { weight: [30, 250], height: [120, 230], bf: [3, 60] };
C.pfNum = (d, el) => {
  const v = d.f === 'weight' ? wIn(el.value) : pn(el.value), [a, b] = PF_LIM[d.f];
  if (v === '' && d.f === 'bf') { const p = { ...pfCur() }; delete p.bf; if (S.nutri.profile) S.nutri.profile = p; else pfD = p; save(); } else if (!(v >= a && v <= b)) toast(t('pfBad')); else pfSave({ [d.f]: d.f === 'height' ? Math.round(v) : v });
  refreshSheet();
};
I.pfW = (d, el) => el.style.setProperty('--w', Math.max(1, el.value.length));
C.pfBirth = (d, el) => { const iso = el.value.trim() ? dmyToIso(el.value) : ''; if (iso == null) { toast(t('birthInvalid')); return; } if (iso) pfSave({ birth: iso }); refreshSheet(); };
A.pfSex = d => { pfSave({ sex: d.k }); haptic(); refreshSheet(); };
// Pas et séances donnent le niveau d'activité (mêmes repères que le calculateur)
const pfAct = (steps, sess) => { const a = HL.actFrom(steps, sess); return a ? { activity: a } : {}; };
A.pfSess = d => { S.settings.wkGoal = +d.k; (S.wkGoals = S.wkGoals || {})[E.weekStart(Date.now())] = flameGoal(); pfSave(pfAct(pfCur().steps, +d.k)); haptic(); refreshSheet(); };
A.pfSteps = d => { pfSave({ steps: +d.k, ...pfAct(+d.k, pfSess()) }); haptic(); refreshSheet(); };
A.pfLvl = d => { if (S.quizA) S.quizA.lvl = d.k; else S.reading = { ...S.reading, lvl: d.k }; save(); haptic(); refreshSheet(); };
A.pfGear = d => { if (d.k === 'more') return A.gearOpen(); S.settings.gear = [d.k]; S.settings.gearAsked = true; save(); haptic(); refreshSheet(); };
A.pfGoal = d => { const p = pfCur(); pfSave({ goal: d.k, goalPct: 0, rate: d.k === 'lose' ? (pfGoal(p) === 'lose' && p.rate) || 0.5 : d.k === 'gain' ? (pfGoal(p) === 'gain' && p.rate) || 0.25 : null, ...(d.k === pfGoal(p) ? {} : { goalKg: null }) }); haptic(); refreshSheet(); };
A.pfRate = d => { pfSave({ rate: +d.k }); haptic(); refreshSheet(); };
A.pfFine = () => A.openCalc({ form: 1, pre: pfCur() });

// ================= v2.6 : données de l'app Santé =================
// Pas de lecture en direct possible (HealthKit est fermé aux web apps) : fichier exporté par Santé, lu sur le téléphone (js/health.js), ou saisie à la main.
// S.health = { days: { jour: {steps, kcal, basal, sleep, hr, hrv} }, h, fat, w: [{day, kg}], at, ign: {k: valeur refusée}, hush, ai }
const hlS = () => S.health || (S.health = { days: {} });
const hlDays = () => S.health?.days || {};
const HL_K = [['steps', 'hlSteps', 'walk'], ['kcal', 'hlKcal', 'flame'], ['sleep', 'hlSleep', 'moon'], ['hr', 'hlHr', 'heart'], ['hrv', 'hlHrv', 'progress']];
ic.walk = sv('<circle cx="13.2" cy="4.2" r="1.8"/><path d="M9 21l2.4-5.6M15.8 21l-1.6-4.4-3-3 .9-5.1M8 11.6l1.3-2.3 2.9-.8 2.2 2.6 2.6 1"/>');
ic.mic = sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>');
ic.lines = sv('<path d="M4 6.5h16M4 12h16M4 17.5h10"/>');
ic.scale2 = sv('<rect x="3.5" y="4" width="17" height="16" rx="4"/><path d="M8 9.5a5.6 5.6 0 0 1 8 0l-2.2 2.3a2.6 2.6 0 0 0-3.6 0z"/>');
const hm = m => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`;
const hlVal = (k, v) => k === 'sleep' ? hm(v) : nf(v, 0);
const hlDay = (k, day) => { const x = hlDays()[day]; return x?.[k] || null; };
function hlSub() { const n = healthGaps().length; return n ? `<span class="danger">${tn('hlGapN', n)}</span>` : S.health?.at ? t('hlAt', dStr(S.health.at, { day: 'numeric', month: 'long' })) : t('hlSub'); }
// Ce qui est vraiment fait dans l'appli : pesées des 10 derniers jours, séances par semaine des 4 dernières semaines (rien pendant une pause)
function realNow() {
  const now = Date.now(), l = S.body.filter(b => +b.w > 0 && now - b.ts < 10 * 864e5), w = l.length ? l.reduce((a, b) => a + +b.w, 0) / l.length : null, pw = +S.nutri.profile?.weight || 0;
  const old = S.workouts.some(x => now - x.start > 28 * 864e5), pz = curPause(false) || (S.pauses || []).some(p => (p.to ?? now) > now - 28 * 864e5);
  return { w: w && (l.length > 1 || Math.abs(w - pw) >= 2) ? w : null, wn: l.length, sess: old && !pz ? S.workouts.filter(x => now - x.start < 28 * 864e5).length / 4 : null };
}
function healthGaps() {
  const pr = S.nutri.profile; if (!pr || !pfFull(pr)) return [];
  const pa = macroParams(pr), x = S.health || {};
  return HL.compare({ pr, days: x.days || {}, h: x.h, fat: x.fat, real: realNow(), sess: S.settings.wkGoal || null, ign: x.ign || {}, today: dayKey(Date.now()), bmr: E.macros(pa).bmr });
}
// Objectif de calories avant / après correction
function gapKcal(list) {
  const pr = S.nutri.profile, k = p => E.macros(macroParams(p)).kcal, o = Object.assign({}, ...list.map(g => g.fix)); delete o.sess;
  return [k(pr), k({ ...pr, ...o })];
}
const actNm = a => t('actN_' + String(a).replace('.', '_'));
const gapVal = (g, v) => g.k === 'w' ? kw(v) : g.k === 'h' ? v + ' cm' : g.k === 'fat' ? nf(v) + ' %' : g.k === 'sess' ? t('hlPerWk', nf(v)) : v;
const gapMine = g => g.k === 'act' ? (g.was ? t('hlStepsD', nf(g.was, 0)) : t('hlLevel', actNm(g.mine).toLowerCase())) : gapVal(g, g.mine);
const gapReal = g => g.k === 'act' ? t('hlStepsD', nf(g.steps, 0)) : gapVal(g, g.real);
const gapSig = l => l.map(g => g.k + Math.round(g.real * 10)).join();
function gapCard(list, where) {
  if (where !== 'pf' && S.health?.hush === gapSig(list)) return '';
  const g = list[0], sub = t('hlGapLine', t('hlK_' + g.k).toLowerCase(), gapMine(g), gapReal(g)) + (list.length > 1 ? ' ' + tn('hlGapMore', list.length - 1) : '');
  return where === 'pf' ? `<button class="px-gap" data-a="healthOpen">${ic.info}<span><b>${tn('hlGapN', list.length)}</b><small>${esc(sub)}</small></span>${ic.chev}</button>` : homeCard(ic.heart, tn('hlGapN', list.length), sub, t('see'), 'healthOpen', 'hlHush');
}
const gapHome = () => { const l = healthGaps(); return l.length ? gapCard(l, 'home') : ''; };
A.hlHush = () => { hlS().hush = gapSig(healthGaps()); save(); render(); };
A.healthOpen = () => openSheet(healthView, { onClose: render, hl: true, hub: true });
let hlBusy = null; // import en cours : 0 à 1
function healthView() {
  const x = S.health || {}, gaps = healthGaps(), days = x.days || {}, today = dayKey(Date.now()), any = Object.keys(days).length;
  let h = sheetHead(t('hlTitle'), '', doneBtn()) + '<div class="sheet-body px">';
  if (gaps.length) {
    const [a, b] = gapKcal(gaps);
    h += `<p class="px-h">${t('hlGapH')}</p>` + gaps.map(g => `<div class="px-card hl-gap"><b>${t('hlK_' + g.k)}</b><div class="px-two"><span><small>${t('hlMine')}</small>${esc(gapMine(g))}</span><span class="n"><small>${t(['w', 'sess'].includes(g.k) ? 'hlSeenApp' : 'hlSeen')}</small>${esc(gapReal(g))}</span></div><small>${g.k === 'act' ? t(g.same ? 'hlActSame' : 'hlAct', actNm(g.mine).toLowerCase(), actNm(g.fix.activity ?? g.mine).toLowerCase(), g.n) + (g.tot ? ' ' + t('hlTot', nf(g.tot, 0)) : '') : g.k === 'w' ? tn('hlW', g.n || 1) : t('hlWhy_' + g.k)}</small><div class="px-btns"><button class="btn-primary sm" data-a="hlFix" data-k="${g.k}">${t('hlFix')}</button><button class="txt" data-a="hlKeep" data-k="${g.k}">${t('hlKeep')}</button></div></div>`).join('');
    if (a !== b) h += `<div class="px-acc"><span class="px-l">${t('hlNewKcal')}</span><p><b>${nf(b, 0)}</b><span>${t('hlInstead', nf(a, 0))}</span></p></div>`;
    if (gaps.length > 1) h += `<button class="btn-primary" data-a="hlFixAll">${ic.check}<span>${t('hlFixAll')}</span></button>`;
  } else if (any && S.nutri.profile) h += `<div class="px-card hl-ok">${ic.check}<span>${t('hlAllOk')}</span></div>`;
  if (any) {
    h += `<p class="px-h">${t('hlAvgH')}</p><div class="px-g2">${HL_K.map(([k, l, i]) => { const m = HL.avg(days, k, 7, today); return `<div class="px-t">${ic[i]}<span class="px-v"><b>${m.v ? hlVal(k, m.v) : '–'}</b></span><small>${t(l)}</small></div>`; }).join('')}<button class="px-t add" data-a="hlAdd">${ic.plus}<small>${t('hlAddDay')}</small></button></div>`;
  }
  const nw2 = (x.w || []).filter(w => !S.body.some(b => +b.w > 0 && dayKey(b.ts) === w.day));
  if (nw2.length) h += `<button class="btn-tinted" data-a="hlWeights">${ic.scale2}<span>${tn('hlAddW', nw2.length)}</span></button>`;
  h += `<p class="px-h">${t('hlImpH')}</p><div class="px-card"><p>${t('hlHonest')}</p><ol class="hl-ol">${[1, 2, 3].map(i => `<li>${t('hlHow' + i)}</li>`).join('')}</ol>`;
  h += hlBusy != null ? `<div class="mbar-track"><div class="mbar-fill kc" id="hlBar" style="width:${Math.round(hlBusy * 100)}%"></div></div><small id="hlPct">${t('hlReading', Math.round(hlBusy * 100))}</small>` : `<label class="btn-primary">${ic.upload}<span>${t('hlPick')}</span><input type="file" accept=".zip,.xml,application/zip,text/xml,application/xml" data-c="hlFile" hidden></label>`;
  h += `</div>${any ? '' : `<button class="btn-tinted" data-a="hlAdd">${ic.edit}<span>${t('hlManual')}</span></button>`}<p class="foot">${t('hlPriv')}</p>`;
  if (any) h += `<div class="group">${aiReady() ? `<label class="frow"><span>${t('hlAi')}</span><input type="checkbox" switch class="switch" data-c="hlAi"${x.ai ? ' checked' : ''}></label>` : ''}${row({ title: `<span class="danger">${t('hlErase')}</span>`, a: 'hlErase' })}</div>${aiReady() ? `<p class="foot">${t('hlAiFoot')}</p>` : ''}`;
  return h + `<p class="foot">${t('hlFoot')}</p></div>`;
}
function hlApply(list) {
  const o = Object.assign({}, ...list.map(g => g.fix)), was = S.nutri.profile && E.macros(macroParams(S.nutri.profile)).kcal;
  if (o.sess) { S.settings.wkGoal = o.sess; (S.wkGoals = S.wkGoals || {})[E.weekStart(Date.now())] = flameGoal(); delete o.sess; if (o.activity == null && S.nutri.profile?.steps) Object.assign(o, pfAct(S.nutri.profile.steps, S.settings.wkGoal)); }
  pfSave(o); if (S.health) delete S.health.hush; save(); haptic(); sheets.forEach((_, i) => refreshSheet(i));
  const now = E.macros(macroParams(S.nutri.profile)).kcal; toast(now !== was ? t('hlFixedK', nf(was, 0), nf(now, 0)) : t('hlFixed'));
}
A.hlFix = d => hlApply(healthGaps().filter(g => g.k === d.k));
A.hlFixAll = () => hlApply(healthGaps());
A.hlKeep = d => { const g = healthGaps().find(x => x.k === d.k); if (!g) return; (hlS().ign ||= {})[g.k] = g.real; save(); haptic(); sheets.forEach((_, i) => refreshSheet(i)); };
C.hlFile = async (d, el) => {
  const f = el.files?.[0]; if (!f || hlBusy != null) return;
  hlBusy = 0; refreshSheet();
  try {
    const r = await HL.read(f, { onProgress: p => { hlBusy = p; const b = $('hlBar'), s = $('hlPct'); if (b) b.style.width = Math.round(p * 100) + '%'; if (s) s.textContent = t('hlReading', Math.round(p * 100)); } }), x = hlS(), from = dayKey(Date.now() - 62 * 864e5);
    Object.entries(r.days).forEach(([k, v]) => { x.days[k] = { ...x.days[k], ...v }; }); Object.keys(x.days).forEach(k => { if (k < from) delete x.days[k]; });
    x.h = r.h || x.h || null; x.fat = r.fat || x.fat || null; x.w = r.weights; x.at = Date.now(); delete x.hush; save();
    toast(tn('hlDone', Object.keys(r.days).length)); haptic();
  } catch (e) { toast(t({ format: 'hlErrF', noxml: 'hlErrF', empty: 'hlErrE', old: 'hlErrO' }[e.message] || 'hlErrX')); }
  hlBusy = null; const i = sheets.findLastIndex(s => s.hl); if (i >= 0) refreshSheet(i); else render();
};
A.hlWeights = () => { const l = (S.health.w || []).filter(w => !S.body.some(b => +b.w > 0 && dayKey(b.ts) === w.day)); l.forEach(w => S.body.push({ id: uid(), ts: keyToTs(w.day) + 8 * 36e5, w: w.kg, waist: '', chest: '', arm: '', thigh: '', neck: '', hips: '' })); S.body.sort((a, b) => a.ts - b.ts); save(); haptic(); toast(tn('hlWAdded', l.length)); refreshSheet(); };
C.hlAi = (d, el) => { hlS().ai = el.checked; save(); haptic(); };
A.hlErase = async () => { if (!await ask(t('hlErase'), t('hlEraseMsg'), [{ label: t('cancel'), value: 0, style: 'cancel' }, { label: t('delete'), value: 1, style: 'destructive' }])) return; delete S.health; save(); haptic(); refreshSheet(); };
// Saisie à la main d'un jour
let hlA = null;
A.hlAdd = d => { hlA = { day: d?.day || dayKey(Date.now()), focus: d?.k || '' }; openSheet(hlAddView, { onClose: render, dirty: w => [...w.querySelectorAll('[data-hl]')].some(e => e.value !== e.defaultValue), after: w => { if (hlA?.focus) w.querySelector(`[data-hl="${hlA.focus}"]`)?.focus(); } }); };
function hlAddView() {
  const v = hlDays()[hlA.day] || {}, td = dayKey(Date.now()), yd = dayKey(Date.now() - 864e5), f = (k, l, u, val, mode = 'numeric') => `<label class="frow"><span>${t(l)}</span><span><input class="num mono" inputmode="${mode}" data-hl="${k}" value="${val ?? ''}" placeholder="–"> ${u}</span></label>`;
  return sheetHead(t('hlAddDay'), cancelBtn(), `<button class="txt bold" data-a="hlAddSave">${t('save')}</button>`) + `<div class="sheet-body">${[yd, td].includes(hlA.day) ? `<div class="pad top"><div class="seg">${[[yd, t('yesterday')], [td, t('today')]].map(([k, l]) => `<button class="${hlA.day === k ? 'on' : ''}" data-a="hlAddDayGo" data-k="${k}">${l}</button>`).join('')}</div></div>` : `<p class="foot center">${esc(dStr(new Date(hlA.day + 'T12:00').getTime(), { weekday: 'long', day: 'numeric', month: 'long' }))}</p>`}
    <div class="group top">${f('steps', 'hlSteps', t('hlStU'), v.steps)}${f('kcal', 'hlKcal', 'kcal', v.kcal)}</div>
    <div class="group top"><label class="frow"><span>${t('hlSleep')}</span><span><input class="num mono hl-s" inputmode="numeric" data-hl="sleep" value="${v.sleep ? Math.floor(v.sleep / 60) : ''}" placeholder="–" aria-label="${t('hlHours')}"> h <input class="num mono hl-s" inputmode="numeric" data-hl="sleepM" value="${v.sleep ? v.sleep % 60 : ''}" placeholder="00" aria-label="min"> min</span></label></div><p class="foot">${t('hlSleepFoot')}</p>
    <div class="group top">${f('hr', 'hlHr', 'bpm', v.hr)}${f('hrv', 'hlHrv', 'ms', v.hrv)}</div><p class="foot">${t('hlWhere')}</p></div>`;
}
A.hlAddDayGo = d => { hlA.day = d.k; hlA.focus = ''; haptic(); refreshSheet(); };
const HL_LIM = { steps: [1, 100000], kcal: [1, 9000], sleep: [30, 1200], hr: [25, 150], hrv: [3, 300] };
A.hlAddSave = () => {
  const w = sheets.at(-1).wrap, g = k => +pn(w.querySelector(`[data-hl="${k}"]`).value) || 0, v = { steps: g('steps'), kcal: g('kcal'), sleep: g('sleep') * 60 + g('sleepM'), hr: g('hr'), hrv: g('hrv') }, x = hlS(), o = { ...x.days[hlA.day] };
  for (const [k, n] of Object.entries(v)) { if (!n) { delete o[k]; continue; } const [a, b] = HL_LIM[k]; if (n < a || n > b) { toast(t('hlBad', t({ steps: 'hlSteps', kcal: 'hlKcal', sleep: 'hlSleep', hr: 'hlHr', hrv: 'hlHrv' }[k]))); return; } o[k] = Math.round(n); }
  if (Object.keys(o).length) x.days[hlA.day] = o; else delete x.days[hlA.day];
  save(); closeSheet(); haptic();
};

// ================= v2.6 : Nutrition (donut, ronds ou barres ; conseil du moment ; mesures du jour ; repas) =================
const MV_MODES = ['donut', 'rings', 'bars'];
const macViz = () => MV_MODES.includes(S.settings.macViz) ? S.settings.macViz : 'donut';
const MK4 = { p: 4, c: 4, f: 9 };
// Donut : le tour complet = l'objectif de calories ; chaque macro prend la place de ses calories. Ronds : un anneau par objectif.
function macRing(tot, tg, mode, small) {
  const S0 = small ? 40 : 160, sw = small ? (mode === 'rings' ? 3.1 : 6) : (mode === 'rings' ? 11 : 17), c0 = S0 / 2, seg = (r, a, len, col, cap) => { const C = 2 * Math.PI * r; return len > 0 ? `<circle cx="${c0}" cy="${c0}" r="${f1(r)}" stroke="${col}" stroke-width="${sw}" stroke-dasharray="${(len * C).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-a * C).toFixed(2)}"${cap ? ' stroke-linecap="round"' : ''}/>` : ''; };
  let g = '';
  if (mode === 'rings') {
    const gap = small ? .7 : 4; let r = c0 - sw / 2 - (small ? .5 : 1);
    for (const [k, col] of [['kcal', 'var(--m-kcal2)'], ['p', 'var(--m-p)'], ['c', 'var(--m-c)'], ['f', 'var(--m-f)']]) { g += `<circle cx="${c0}" cy="${c0}" r="${f1(r)}" stroke="${col}" stroke-opacity=".17" stroke-width="${sw}"/>` + seg(r, 0, Math.min(1, tg[k] ? tot[k] / tg[k] : 0), col, true); r -= sw + gap; }
  } else {
    const r = c0 - sw / 2 - (small ? .5 : 1), ks = ['p', 'f', 'c'], kc = ks.map(k => tot[k] * MK4[k]), sum = kc.reduce((a, b) => a + b, 0) || 1, fill = Math.min(1, tot.kcal / tg.kcal), n = kc.filter(x => x > 0).length, gp = n > 1 ? (small ? .02 : .008) : 0; let a = 0;
    g += `<circle cx="${c0}" cy="${c0}" r="${f1(r)}" stroke="var(--ring-bg, var(--fill))" stroke-width="${sw}"/>`;
    ks.forEach((k, i) => { const len = kc[i] / sum * fill; g += seg(r, a, len > 2 * gp ? len - gp : len / 2, `var(--m-${k})`); a += len; });
  }
  return `<svg class="mv-svg" viewBox="0 0 ${S0} ${S0}" aria-hidden="true">${g}</svg>`;
}
const mvIc = { donut: sv('<path d="M12 4a8 8 0 1 1-7.7 5.8"/><path d="M12 4a8 8 0 0 0-5.3 2"/>'), rings: sv('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.3"/>'), bars: sv('<path d="M4 7h16M4 12h11M4 17h14"/>') };
function macCard(tot, tg) {
  const mode = tg ? macViz() : 'bars', left = tg ? Math.round(tg.kcal - tot.kcal) : 0;
  let h = tg ? `<div class="mv-pick" role="group" aria-label="${t('mvPick')}">${MV_MODES.map(k => `<button class="${k === mode ? 'on' : ''}" data-a="macViz" data-k="${k}" aria-label="${t('mv_' + k)}" aria-pressed="${k === mode}">${mvIc[k]}</button>`).join('')}</div>` : '';
  if (mode === 'bars') {
    h += `<div class="kcal-big"><span class="mono">${nf(tot.kcal, 0)}</span><small>${tg ? ` / ${nf(tg.kcal, 0)} kcal · ${left < 0 ? t('kcalOver', nf(-left, 0)) : t('kcalLeft', nf(left, 0))}` : ' kcal'}</small></div>`;
    if (tg) h += `<div class="mbar kc-bar"><div class="mbar-track"><div class="mbar-fill" style="width:${Math.min(100, 100 * tot.kcal / tg.kcal)}%;background:var(--m-kcal)"></div></div></div>`;
    return h + MACROS.map(([k, l, col]) => mbar(t(l), tot[k], tg?.[k], col)).join('');
  }
  const leg = [...(mode === 'rings' ? [['kcal', 'kcal', 'var(--m-kcal2)', '']] : []), ...MACROS.map(([k, l, c]) => [k, t(l), c, ' g'])];
  h += `<div class="mv${mode === 'rings' ? ' mv-rg' : ''}"><div class="mv-ring">${macRing(tot, tg, mode)}<div class="mv-c"><b>${nf(Math.abs(left), 0)}</b><span>${t(left < 0 ? 'mvOver' : 'mvLeft')}</span></div></div><div class="mv-leg">${leg.map(([k, l, c, u]) => `<div><i style="background:${c}"></i><span>${k === 'kcal' ? 'Kcal' : l}</span><em><b>${nf(tot[k], 0)}</b>/${nf(tg[k], 0)}${u}</em></div>`).join('')}</div></div>`;
  return h + `<p class="mv-eat">${mode === 'rings' ? `${nf(Math.abs(left), 0)} ${t(left < 0 ? 'mvOver' : 'mvLeft')} · ` : ''}${t('mvEaten', nf(tot.kcal, 0), nf(tg.kcal, 0))}</p>`;
}
A.macViz = d => { S.settings.macViz = d.k; save(); haptic(); render(); };

// ---- Conseil du moment (calculé ici, sans IA) ----
function nutTip(tot, tg, log) {
  const today = dayKey(Date.now()); if (!tg || nDay !== today) return '';
  const h = new Date().getHours(), lp = Math.round(tg.p - tot.p), lk = Math.round(tg.kcal - tot.kcal), eat = log.some(x => !x.sup), r5 = x => Math.max(5, Math.round(x / 5) * 5);
  if (!eat && h < 11) return '';
  const meals = h < 11 ? 3 : h < 15 ? 2.5 : h < 18 ? 1.5 : 1, exp = h < 11 ? .15 : h < 15 ? .35 : h < 18 ? .5 : h < 21 ? .65 : .9;
  let a, b;
  if (lk < -0.1 * tg.kcal) { a = t('tipOver', nf(-lk, 0)); b = t('tipOverB'); }
  else if (lp <= 8 && Math.abs(lk) <= .1 * tg.kcal) { a = t('tipOk'); b = t('tipOkB'); }
  else if (lp > 8 && lk < 250) { a = t('tipLean', lp); b = t('tipLeanB'); }
  else if (lp > 15 && tot.p / tg.p < exp) { a = t('tipLate', lp); b = lp > 45 && meals <= 1.5 ? t('tipLate2', r5(lp * .65), r5(lp * .35)) : meals > 1.5 ? t('tipLateN', r5(lp / Math.ceil(meals))) : t('tipLate1', r5(lp)); }
  else if (lp > 8) { a = t('tipFine'); b = t('tipLeft', lp, nf(lk, 0)); }
  else { a = t('tipProt'); b = t('tipProtB', nf(Math.max(0, lk), 0)); }
  const p = pushS(), di = (new Date().getDay() + 6) % 7, tm = pushActive() && p.session.on && (p.session.days || []).includes(di) ? sessTime(p, di) : null, done = S.workouts.some(w => dayKey(w.start) === today);
  const c = done ? t('tipDone') : tm && +tm.slice(0, 2) > h ? t('tipSess', tm) : '';
  return `<button class="nt-tip" data-a="tipGo"><span class="nt-ic">${ic.spark}</span><span><b>${esc(a)}</b> ${esc(b)}${c ? ` <i>${esc(c)}</i>` : ''}</span></button>`;
}
// ---- Pas, kcal actives, sommeil, FC du jour affiché ----
function dayTiles() {
  if (S.settings.hlTiles === false) return '';
  const x = hlDays()[nDay] || {};
  return `<div class="dt-row">${HL_K.slice(0, 4).map(([k, l, i]) => `<button data-a="hlAdd" data-k="${k}" data-day="${nDay}" aria-label="${t(l)}">${ic[i]}<b>${x[k] ? hlVal(k, x[k]) : `<i class="dt-0">${ic.plus}</i>`}</b><small>${t('dt_' + k)}</small></button>`).join('')}</div>`;
}
A.tipGo = () => A.recIdeas({});
C.setHlTiles = (d, el) => { S.settings.hlTiles = el.checked; save(); haptic(); };

// ---- Repas : petit-déjeuner, déjeuner, collation, dîner (x.m ; les jours d'avant la 2.6 n'en ont pas et restent en une liste) ----
const MEALS = ['bf', 'lunch', 'snack', 'dinner'];
const mealNow = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 4 ? 'dinner' : h < 10.75 ? 'bf' : h < 14.75 ? 'lunch' : h < 18 ? 'snack' : 'dinner'; };
const addLog = (items, m = fs.meal || mealNow()) => { (S.nutri.log[nDay] ||= []).push(...items.map(x => ({ ...x, m }))); };
const mealSel = (cls = '') => `<select class="meal-sel ${cls}" data-c="fsMeal" aria-label="${t('mealQ')}">${fs.jr && !fs.meal ? `<option value="" selected>${t('meal_none')}</option>` : ''}${MEALS.map(k => `<option value="${k}"${(fs.meal || (fs.jr ? '' : mealNow())) === k ? ' selected' : ''}>${t('meal_' + k)}</option>`).join('')}</select>`;
C.fsMeal = (d, el) => { fs.meal = el.value; haptic(); refreshSheet(); };
const jrRow = (x, k) => row({ title: esc(foodName(x)), sub: `<span class="mono">${x.g ? qtyTxt(x) + ' · ' : ''}${macroTxt(x)}</span>`, right: `<span class="mono">${nf(x.kcal, 0)} kcal</span>`, a: 'foodMenu', data: { k } });
function journalHtml(log) {
  const l = log.map((x, k) => ({ x, k }));
  if (!log.some(x => x.m)) return l.map(o => jrRow(o.x, o.k)).join('');
  return [...MEALS, ''].map(m => { const g = l.filter(o => (MEALS.includes(o.x.m) ? o.x.m : '') === m); if (!g.length) return ''; const s = sumLog(g.map(o => o.x));
    return `<button class="jr-h" data-a="mealMenu" data-m="${m}"><span>${t(m ? 'meal_' + m : 'meal_none')}</span><small>${t('abP')} ${nf(s.p, 0)} g</small><b class="mono">${nf(s.kcal, 0)} kcal</b>${ic.more}</button>` + g.map(o => jrRow(o.x, o.k)).join(''); }).join('');
}
A.mealMenu = async d => {
  const its = (S.nutri.log[nDay] || []).filter(x => (MEALS.includes(x.m) ? x.m : '') === d.m && !x.sup), nm = t(d.m ? 'meal_' + d.m : 'meal_none');
  const v = await menu(nm, [...(d.m ? [{ label: t('mealAdd'), value: 'add' }] : []), ...(its.length ? [{ label: t('mealSave'), value: 'save' }, { label: t('mealMove'), value: 'move' }] : [])]);
  if (v === 'add') { A.addFood({ m: d.m }); return; }
  if (v === 'move') { const m = await menu(t('mealMove'), MEALS.filter(k => k !== d.m).map(k => ({ label: t('meal_' + k), value: k }))); if (!m) return; its.forEach(x => { x.m = m; }); save(); render(); haptic(); return; }
  if (v !== 'save') return;
  const a = await askText(t('mealNameQ'), { value: its.length === 1 ? foodName(its[0]) : '', msg: its.map(foodName).slice(0, 4).join(', ') }); const name = (a?.v ?? a ?? '').toString().trim(); if (!name) return;
  (S.nutri.meals ||= []).unshift({ id: uid(), name: name.slice(0, 60), items: its.map(({ m, ...x }) => JSON.parse(JSON.stringify(x))) }); save(); haptic(); toast(t('mealSaved'));
};

// ---- Récents, favoris, mes repas, recettes (page « Ajouter un repas ») ----
const fqKey = x => x.ref ? 'ref:' + x.ref : x.code ? 'code:' + x.code : x.rec ? 'rec:' + x.rec : '';
function fqRecent(max = 15) {
  const out = new Map();
  for (const d of Object.keys(S.nutri.log || {}).sort().reverse().slice(0, 45)) { const l = S.nutri.log[d] || []; for (let i = l.length - 1; i >= 0; i--) { const x = l[i], k = !x.sup && x.g > 0 && fqKey(x); if (k && !out.has(k)) out.set(k, x); } if (out.size >= 60) break; }
  return max ? [...out].slice(0, max) : [...out];
}
// Ligne prête à ajouter pour une clé : la dernière quantité mangée, sinon une portion
function fqItem(key, rec = new Map(fqRecent(0))) {
  if (rec.has(key)) { const { m, ...x } = rec.get(key); return x; }
  const [k, ...r] = key.split(':'), v = r.join(':');
  if (k === 'ref') { const f = FOODS.find(y => y.name.fr === v); return f ? foodItem(f, f.u || 100) : null; }
  if (k === 'code') { const p = S.nutri.scanned?.[v]; if (!p) return null; const g = p.serving || 100, q = y => Math.round((+y || 0) * g) / 100; return { name: prodLabel(p), code: v, g, kcal: q(p.kcal), p: q(p.p), c: q(p.c), f: q(p.f), fib: q(p.fib) }; }
  const c = REC(v); if (!c) return null; const f = recFood(c), g = Math.round(recWeight(c) / Math.max(1, c.parts || 1)), q = y => Math.round(y * g / 10) / 10; return { name: c.name, rec: v, g, kcal: q(f.kcal), p: q(f.p), c: q(f.c), f: q(f.f), fib: q(f.fib), ...(f.mi ? { mi: f.mi.map(y => r3(y * g / 100)) } : {}) };
}
const fqRow = (key, x) => `<div class="row fqr"><button class="fq-m" data-a="fqOpen" data-k="${esc(key)}"><span class="row-title">${esc(foodName(x))}</span><span class="row-sub mono">${qtyTxt(x)} · ${nf(x.kcal, 0)} kcal · ${t('abP')} ${nf(x.p, 0)}</span></button><button class="fq-add" data-a="fqAdd" data-k="${esc(key)}" aria-label="${t('add')} ${esc(foodName(x))}">${ic.plus}</button></div>`;
function fqHtml() {
  const tb = fs.tab || 'recent', rec = new Map(fqRecent(0)), seg = `<div class="chips fq-tabs">${[['recent', ic.clock], ['fav', ic.star], ['meals', ic.nutrition], ['recipes', ic.book]].map(([k, i]) => `<button class="chip${k === tb ? ' on' : ''}" data-a="fqTab" data-k="${k}">${i}${t('fq_' + k)}</button>`).join('')}</div>`;
  let l = '';
  if (tb === 'recent') l = fqRecent().map(([k, x]) => fqRow(k, x)).join('');
  else if (tb === 'fav') l = (S.nutri.fav || []).map(k => { const x = fqItem(k, rec); return x ? fqRow(k, x) : ''; }).join('');
  else if (tb === 'meals') l = (S.nutri.meals || []).map(m => { const s = sumLog(m.items); return `<div class="row fqr"><button class="fq-m" data-a="fqMeal" data-id="${m.id}"><span class="row-title">${esc(m.name)}</span><span class="row-sub">${tn('fqN', m.items.length)} · ${nf(s.kcal, 0)} kcal · ${t('abP')} ${nf(s.p, 0)}</span></button><button class="fq-add" data-a="fqMealAdd" data-id="${m.id}" aria-label="${t('add')} ${esc(m.name)}">${ic.plus}</button></div>`; }).join('');
  else l = (S.nutri.recipes || []).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).map(r => { const f = recFood(r); return row({ title: esc(r.name), sub: t('per100', nf(f.kcal, 0), nf(f.p), nf(f.c), nf(f.f)) + ' · ' + t('recWeightShort', nf(recWeight(r), 0)), a: 'recPick', data: { id: r.id }, chev: true }); }).join('') +
    row({ title: `<span class="acc">${t('recNew')}</span>`, a: 'recNew' }) + row({ title: `<span class="acc">${t('rxIdeas')}</span>`, a: 'recIdeas' });
  return seg + `<div class="group">${l || `<div class="empty">${t('fqNo_' + tb)}</div>`}</div>`;
}
const fqAdded = (n, kc) => { save(); haptic(); toast(t('fqAdded', t('meal_' + (fs.meal || mealNow())), nf(kc, 0))); };
A.fqTab = d => { fs.tab = d.k; haptic(); const l = $('flist'); if (l) l.innerHTML = foodList(); };
A.fqAdd = (d, el) => { const x = fqItem(d.k); if (!x) return; addLog([x]); fqAdded(1, x.kcal); el?.classList.add('ok'); setTimeout(() => el?.classList.remove('ok'), 900); };
A.fqOpen = d => {
  const [k, ...r] = d.k.split(':'), v = r.join(':');
  if (k === 'ref') { const i = FOODS.findIndex(f => f.name.fr === v); if (i < 0) return A.fqAdd(d); fs.sel = i; } else if (k === 'code') { if (!S.nutri.scanned?.[v]) return A.fqAdd(d); fs.prod = S.nutri.scanned[v]; } else { if (!REC(v)) return; fs.rec = v; }
  haptic(); refreshSheet();
};
A.fqMealAdd = (d, el) => { const m = (S.nutri.meals || []).find(x => x.id === d.id); if (!m) return; addLog(JSON.parse(JSON.stringify(m.items))); fqAdded(m.items.length, sumLog(m.items).kcal); el?.classList.add('ok'); setTimeout(() => el?.classList.remove('ok'), 900); };
A.fqMeal = async d => {
  const m = (S.nutri.meals || []).find(x => x.id === d.id); if (!m) return;
  const v = await menu(m.name + ' : ' + m.items.map(foodName).join(', '), [{ label: t('add'), value: 'add' }, { label: t('mealRen'), value: 'ren' }, { label: t('delete'), value: 'del', destructive: true }]);
  if (v === 'add') return A.fqMealAdd(d);
  if (v === 'ren') { const a = await askText(t('mealNameQ'), { value: m.name }), n = (a?.v ?? a ?? '').toString().trim(); if (n) { m.name = n.slice(0, 60); save(); refreshSheet(); } }
  if (v === 'del') { S.nutri.meals = S.nutri.meals.filter(x => x !== m); save(); haptic(); refreshSheet(); }
};
const addWays = () => `<div class="aw">${[['scanOpen', ic.barcode, 'awScan', 'awScanS'], ['aiMenu', ic.cam, 'awPhoto', 'awPhotoS'], ['foodQuick', ic.lines, 'awText', 'awTextS'], ['foodDictate', ic.mic, 'awVoice', 'awVoiceS']].map(([a, i, l, s]) => `<button data-a="${a}"${a === 'aiMenu' ? ' class="hi"' : ''}>${i}<b>${t(l)}</b><small>${t(s)}</small></button>`).join('')}</div>`;

// ---- Décrire ou dicter ----
// Dicter : la reconnaissance vocale du navigateur n'existe pas dans une web app installée sur iPhone ; là, on passe par le micro du clavier (c'est Siri qui écrit)
const SRec = window.SpeechRecognition || window.webkitSpeechRecognition, canSpeak = () => !!SRec && !navigator.standalone && !/iPhone|iPad/.test(navigator.userAgent);
let dictR = null;
A.foodDictate = () => { fs.quick = true; fs.dict = true; refreshSheet(); $('qText')?.focus(); if (canSpeak()) A.dictGo(); }; // focus tout de suite : iOS n'ouvre le clavier que pendant le toucher
const dictB = on => { const b = $('dictB'); if (b) { b.classList.toggle('on', on); b.lastChild.textContent = t(on ? 'dictOn' : 'dictGo'); } };
A.dictGo = () => {
  if (dictR) { dictR.stop(); return; }
  const r = new SRec(), el = () => $('qText'), base = el()?.value.trim() ? el().value.trim() + ', ' : ''; dictR = r; r.lang = loc(); r.interimResults = true; r.continuous = true;
  r.onresult = e => { let s = ''; for (const x of e.results) s += x[0].transcript; if (el()) { el().value = base + s; fs.text = el().value; } };
  r.onend = () => { dictR = null; dictB(false); }; r.onerror = e => { if (e.error !== 'aborted' && e.error !== 'no-speech') toast(t('dictErr')); };
  try { r.start(); dictB(true); haptic(); } catch (e) { dictR = null; }
};
A.quickAi = async () => { const s = ($('qText')?.value || fs.text || '').trim(); if (!s) { toast(t('enterValue')); return; } fs.text = s; if (!(await aiNeed())) return; dictR?.stop(); fs.quick = false; fs.ai = aiNew('text'); fs.ai.text = s; refreshSheet(); A.aiTextGo(); };

// ---- Fiche aliment ----
// Iode et sélénium à exactement 10 µg / 100 g : la table Ciqual dit seulement « moins de 20 », jamais mis en avant
const lowLim = (k, m, r) => (k === 'i' || k === 'se') && r.g > 0 && Math.abs(100 * m[MC.MK.indexOf(k)] / r.g - 10) < .06;
const favKey = () => fs.jr ? fqKey(fs.jr.it) : fs.rec ? 'rec:' + fs.rec : fs.prod ? 'code:' + fs.prod.code : fs.sel != null ? 'ref:' + FOODS[fs.sel].name.fr : '';
A.foodFav = () => { const k = favKey(), l = (S.nutri.fav ||= []), i = l.indexOf(k); if (!k) return; if (i < 0) l.unshift(k); else l.splice(i, 1); save(); haptic(); document.querySelector('.fi-fav')?.classList.toggle('on', i < 0); toast(t(i < 0 ? 'favOn' : 'favOff')); };
// Aliment du journal → valeurs pour 100 g, pour rouvrir sa fiche
const jrFood = it => { const k = 100 / it.g; return { ...itemFood(it), name: { fr: foodName(it), en: foodName(it), it: foodName(it) }, kcal: it.kcal * k, p: it.p * k, c: it.c * k, f: it.f * k, fib: (it.fib || 0) * k, mi: it.mi ? it.mi.map(v => v * k) : undefined }; };
function foodLive(r) {
  const tg = currentTargets(), day = sumLog((S.nutri.log[nDay] || []).filter((x, i) => !(fs.jr && i === fs.jr.k))), pc = (v, k) => tg?.[k] ? Math.round(100 * v / tg[k]) : 0;
  let h = `<div class="px-card fi-kc"><div class="fi-top"><p><b class="px-n">${nf(r.kcal, 0)}</b><em>kcal</em></p>${tg ? `<span class="px-l">${t('fiDay', nf(100 * r.kcal / tg.kcal, 0))}</span>` : ''}</div>`;
  h += MACROS.filter(m => m[0] !== 'fib').map(([k, l, col]) => `<div class="fi-b"><div><span>${t(l)}</span><span class="mono"><b>${nf(r[k])} g</b>${tg ? ` · ${pc(r[k], k)} %` : ''}</span></div>${tg ? `<div class="mbar-track two"><i style="width:${Math.min(100, pc(day[k], k))}%;background:${col};opacity:.32"></i><i style="width:${Math.min(Math.max(0, 100 - Math.min(100, pc(day[k], k))), pc(r[k], k))}%;background:${col}"></i></div>` : ''}</div>`).join('') + (tg && day.kcal ? `<small>${t('fiPale')}</small>` : '') + '</div>';
  const m = MC.itemMicros(r), na = fs.prod?.na != null ? fs.prod.na * r.g / 100 : m ? m[MC.MK.indexOf('na')] : null, ns = fs.prod?.ns;
  h += `<div class="px-card fi-3"><span><b>${nf(r.fib || 0)} g</b><small>${t('fiber')}</small></span><span><b>${na == null ? '–' : nf(na * 2.5 / 1000, 2) + ' g'}</b><small>${t('fiSalt')}</small></span>${ns ? `<span><b>${esc(ns.toUpperCase())}</b><small>Nutri-Score</small></span>` : `<span><b>${nf(r.g ? 100 * r.kcal / r.g : 0, 0)}</b><small>${t('fiPer100')}</small></span>`}</div>`;
  if (m) {
    const v = MC.dayMicros([{ ...r, mi: m }]).v, nd = microNeed().v, l = MC.NUTR.filter(n => !n.max && nd[n.k] > 0).map(n => ({ n, q: lowLim(n.k, m, r) ? 0 : v[n.k] / nd[n.k] })).sort((a, b) => b.q - a.q), show = fs.mall ? l : l.filter(x => x.q >= .05).slice(0, 5);
    h += `<div class="px-card fi-mi"><span class="px-l">${t('fiMicro')}</span>${show.length ? show.map(x => microRow(x.n, v[x.n.k], nd[x.n.k])).join('') : `<small>${t('fiMicro0')}</small>`}<button class="txt" data-a="fiAll">${t(fs.mall ? 'fiLess' : 'fiAll', l.length)}</button></div>`;
  } else h += `<p class="foot">${t('fiMicroNo')}</p>`;
  return h;
}
A.fiAll = () => { fs.mall = !fs.mall; haptic(); I.foodGrams(); };
function foodPage() {
  const f = curFood(), x = fs.prod, rc = fs.rec && REC(fs.rec), j = fs.jr?.it, por = []; // portions proposées : 1 biscuit / 1 portion, paquet entier, 100 g ; recette : entière, moitié, tiers, quart
  if (rc) { const W = recWeight(rc); por.push([t('recWhole', nf(W, 0)), W], ['½ · ' + nf(W / 2, 0) + ' g', W / 2], ['⅓ · ' + nf(W / 3, 0) + ' g', W / 3], ['¼ · ' + nf(W / 4, 0) + ' g', W / 4]); }
  if (f.u) por.push([x ? t('portion1', nf(f.u)) : t('unit1', nf(f.u)), f.u]);
  if (x?.pack && x.pack !== f.u) por.push([t('portionPack', nf(x.pack)), x.pack]);
  por.push(['100 g', 100]); if (!rc) [150, 200].forEach(g => { if (por.length < 4 && !por.some(p => p[1] === g)) por.push([g + ' g', g]); });
  const g0 = j ? j.g : rc ? Math.round(recWeight(rc) / Math.max(1, rc.parts || 1)) : f.u || 100, last = j ? null : S.nutri.un?.[unKey()];
  const un0 = j ? j.un || 'g' : last && E.unitsFor(f).some(u => u[0] === last.un) ? last.un : 'g', v0 = j ? (j.un ? j.q : j.g) : un0 === 'g' ? g0 : last.q, k = favKey();
  const src = x ? t(x.src === 'me' ? 'prodSourceMine' : 'prodSource', x.code) : rc ? t('recDetailFoot', rc.items.length, nf(recWeight(rc), 0)) : j?.ai ? t('fiSrcAi') : f.cq ? t('fiSrcCq') : '';
  let h = `<div class="sheet-body px fi"><div class="fi-h"><h2 class="px-h">${esc(x ? x.name : rc ? rc.name : L(f.name))}${x?.brand ? `<small>${esc(x.brand)}</small>` : ''}</h2>${k ? `<button class="fi-fav${(S.nutri.fav || []).includes(k) ? ' on' : ''}" data-a="foodFav" aria-label="${t('favBtn')}">${ic.star}</button>` : ''}</div>`;
  h += `<div class="px-card"><div class="fi-top"><span class="px-l">${t('fiPor')}</span><span class="qg fi-q"><input class="px-n" id="fGrams" inputmode="decimal" value="${nf(v0)}" data-in="foodGrams" aria-label="${t('quantity')}"><select id="fUnit" data-c="fUnit" data-g="${g0}" aria-label="${t('unit')}">${unitOpts(f, un0)}</select></span></div>
    <div class="px-chips un-chips"${un0 === 'g' ? ' hidden' : ''}>${[0.5, 1, 2, 3, 4].map(n => `<button class="chip" data-a="foodCount" data-n="${n}">${n === 0.5 ? '½' : n}</button>`).join('')}</div>
    <div class="px-chips g-chips"${un0 === 'g' ? '' : ' hidden'}>${por.map(([l, g]) => `<button class="chip" data-a="foodPortion" data-g="${g}">${esc(l)}</button>`).join('')}</div>
    <input type="range" class="fi-sl" id="fSl" data-in="foodSl" aria-label="${t('quantity')}"></div>`;
  h += `<p class="sr" id="fRes" aria-live="polite"></p><div id="fLive" class="px-in"></div>`;
  if (src) h += `<p class="foot">${esc(src)}</p>`;
  h += `<div class="fi-go">${j ? `<button class="btn-primary" data-a="jrSave">${ic.check}<span>${t('save')}</span></button>` : `<button class="btn-primary" data-a="foodAdd">${ic.plus}<span>${t('fiAdd_' + (fs.meal || mealNow()))}</span></button>`}</div>`;
  h += `<div class="group"><label class="frow"><span>${t('mealQ')}</span>${mealSel('plain')}</label>${x && !j ? row({ title: `<span class="acc">${t('prodEdit')}</span>`, a: 'prodEdit' }) : ''}${rc && !j ? row({ title: `<span class="acc">${t('recEdit')}</span>`, a: 'recEdit', data: { id: rc.id } }) : ''}${j ? row({ title: `<span class="acc">${t('fmDup')}</span>`, a: 'jrDup' }) + row({ title: `<span class="danger">${t('delete')}</span>`, a: 'jrDel' }) : ''}</div>`;
  if (!x && !rc && !j) h += `<div class="pad"><button class="txt acc ban-btn" data-a="banFood">${banOf(f) ? t('banIs', t(BAN_TAG[banOf(f)])) : t('banAsk')}</button></div>`;
  setTimeout(() => { I.foodGrams(); }, 30);
  return h + '</div>';
}
I.foodGrams = (d, el) => {
  if (!$('fGrams')) return; const r = foodCalc(), e = $('fRes'), g = curUn() === 'g', n = +pn($('fGrams').value) || 0, sl = $('fSl'), lv = $('fLive');
  if (e) e.textContent = `${r.un ? nf(r.g, 0) + ' g · ' : ''}${nf(r.kcal, 0)} kcal · ${macroTxt(r, ' g')}`;
  $('fGrams').style.setProperty('--w', Math.max(1, $('fGrams').value.length));
  if (lv) lv.innerHTML = (r.un ? `<p class="fi-eq">≈ ${nf(r.g, 0)} g</p>` : '') + foodLive(r);
  if (sl && el !== sl) { const mx = g ? Math.max(300, Math.ceil((+$('fUnit').dataset.g || 100) * 2.5 / 50) * 50) : Math.max(6, n); sl.max = mx; sl.min = g ? 5 : .5; sl.step = g ? 5 : .5; sl.value = Math.min(mx, n); }
  if (sl) sl.style.setProperty('--p', 100 * (sl.value - sl.min) / (sl.max - sl.min) + '%');
  document.querySelectorAll('.fi .chip[data-g]').forEach(c => c.classList.toggle('on', g && Math.abs(c.dataset.g - n) < .05)); document.querySelectorAll('.fi .chip[data-n]').forEach(c => c.classList.toggle('on', !g && +c.dataset.n === n));
};
I.foodSl = (d, el) => { $('fGrams').value = nf(+el.value); I.foodGrams(d, el); };
// Ligne du journal rouverte
function jrOpen(k) { const it = (S.nutri.log[nDay] || [])[k]; A.addFood({ m: it.m || '', jr: { k, it, f: jrFood(it) } }); }
A.jrSave = () => { const r = foodCalc(); if (!r.g) { toast(t('enterValue')); return; } ['kcal', 'p', 'c', 'f', 'fib'].forEach(k => { r[k] = Math.round(r[k] * 10) / 10; }); const { k, it } = fs.jr; if (fs.mealSet || it.m) r.m = fs.meal || it.m; if (!r.m) delete r.m; S.nutri.log[nDay][k] = r; save(); closeSheet(); render(); haptic(); };
A.jrDup = () => { const { k, it } = fs.jr; S.nutri.log[nDay].splice(k + 1, 0, JSON.parse(JSON.stringify(it))); save(); closeSheet(); render(); haptic(); };
A.jrDel = () => { S.nutri.log[nDay].splice(fs.jr.k, 1); if (!S.nutri.log[nDay].length) delete S.nutri.log[nDay]; save(); closeSheet(); render(); haptic(); };

ic.minus ||= sv('<path d="M5 12h14"/>');
// ================= v2.6 : signaux pris en compte sur la séance =================
// Rien n'est envoyé ni deviné : chaque signal vient de données saisies ou importées, et n'apparaît que s'il existe.
let sigOpen = false;
const weekFood = () => { // moyenne des jours complets (au moins la moitié de l'objectif noté) des 7 derniers jours, aujourd'hui exclu
  const tg = currentTargets(), l = []; if (!tg) return null;
  for (let i = 1; i <= 7; i++) { const k = dayKey(Date.now() - i * 864e5), s = sumLog(S.nutri.log[k] || []); if (s.kcal >= tg.kcal / 2) l.push(s); }
  return l.length < 3 ? null : { n: l.length, kcal: l.reduce((a, x) => a + x.kcal, 0) / l.length, p: l.reduce((a, x) => a + x.p, 0) / l.length, tg };
};
function signals(w) {
  const td = dayKey(Date.now()), D = hlDays(), out = [], add = (k, icn, l, v, st, tip) => out.push({ k, icn, l: t(l), v, st, tip });
  const ms = new Set((w?.exercises || []).filter(x => x.exId).flatMap(x => exById(x.exId).primaryMuscles.filter(m => E.coefOf(exById(x.exId), m) === 1)));
  if (ms.size) {
    const x = recovery().filter(y => ms.has(y.m) && y.wait).sort((a, b) => a.pct - b.pct)[0];
    if (x) add('mus', ic.progress, 'sgMus', `${L(MUSCLES[x.m])} ${x.pct} %`, x.pct < 40 ? 'low' : 'mid', t('sgMusT', L(MUSCLES[x.m]), x.wait)); else if (S.workouts.length) add('mus', ic.progress, 'sgMus', t('sgMusOk'), 'ok', '');
  }
  const sl = D[td]?.sleep; if (sl) { const st = HL.sleepState(sl); add('sleep', ic.moon, 'hlSleep', hm(sl), st, st === 'ok' ? '' : t('sgSleepT')); }
  for (const [k, icn, l] of [['hr', ic.heart, 'hlHr'], ['hrv', ic.progress, 'hlHrv']]) { const x = HL.vsMe(D, k, td); if (x?.st) add(k, icn, l, `${nf(x.v, 0)} ${k === 'hr' ? 'bpm' : 'ms'} (${x.diff > 0 ? '+' : x.diff < 0 ? '−' : '±'}${Math.abs(x.diff)})`, x.st, x.st === 'ok' ? '' : t('sgHrT')); }
  const f = S.settings.form !== false && formToday(); if (f) { const lv = formLvl(f.v); add('form', ic.spark, 'formTitle', `${f.v} / 100`, lv === 'good' ? 'ok' : lv, lv === 'good' ? '' : t('formTip_' + lv)); }
  const wf = weekFood(); if (wf) {
    const d = wf.kcal / wf.tg.kcal - 1, bw = latestBw(), g = bw ? wf.p / bw : 0;
    add('kcal', ic.flame, 'sgKcal', `${d > 0 ? '+' : d < 0 ? '−' : ''}${nf(Math.abs(d * 100), 0)} %`, d < -.25 ? 'low' : d < -.12 ? 'mid' : 'ok', d < -.12 ? t('sgKcalT', nf(wf.tg.kcal - wf.kcal, 0)) : '');
    if (g) add('prot', ic.nutrition, 'protein', `${nf(g)} g/kg`, g < 1.2 ? 'low' : g < 1.6 ? 'mid' : 'ok', g < 1.6 ? t('sgProtT') : '');
  }
  return out;
}
// Le conseil suit les signaux du jour (muscles, sommeil, cœur, forme) ; l'alimentation de la semaine ne change pas la séance à elle seule
function sigAdvice(l) {
  const by = Object.fromEntries(l.map(x => [x.k, x.st])), day = l.filter(x => ['sleep', 'hr', 'hrv', 'form'].includes(x.k)), low = day.filter(x => x.st === 'low').length, mid = day.filter(x => x.st === 'mid').length;
  if (low >= 2 || by.form === 'low' || (low && by.mus === 'low')) return 'light';
  if (by.sleep === 'low') return 'sleep';
  if (by.mus === 'low') return 'mus';
  if (low || mid >= 2) return 'easy';
  if (by.kcal === 'low') return 'kcal';
  return day.length ? 'go' : by.mus === 'mid' ? 'easy' : 'base';
}
function sigCard(w) {
  if (S.settings.sig === false || !w.exercises.length) return '';
  const l = signals(w); if (!l.length) return '';
  const a = sigAdvice(l), cut = w.exercises.some(x => x.cut), can = w.exercises.some(x => cutSet(x) >= 0), need = !l.some(x => ['sleep', 'hr', 'hrv'].includes(x.k));
  let h = `<section class="sig${sigOpen ? ' on' : ''}"><button class="sig-h" data-a="sigTog" aria-expanded="${sigOpen}"><span class="px-l">${t('sigTitle')}</span><b>${t('sigA_' + a)}</b><span class="sig-d">${l.map(x => `<i class="${x.st}">${x.icn}</i>`).join('')}<em>${ic.chev}</em></span></button>`;
  if (sigOpen) {
    h += `<div class="sig-l">${l.map(x => `<div><i class="${x.st}"></i><span>${esc(x.l)}${x.tip ? `<small>${esc(x.tip)}</small>` : ''}</span><b class="mono">${esc(x.v)}</b></div>`).join('')}</div>`;
    h += `<p class="sig-p">${t('sigP_' + a)}</p>`;
    if (need) h += `<button class="txt acc" data-a="hlAdd" data-k="sleep">${ic.plus}<span>${t('sigAdd')}</span></button>`;
  }
  if (cut) h += `<button class="sig-b" data-a="sigFull">${ic.undo || ic.left}<span>${t('sigFull')}</span></button>`;
  else if (a === 'light' && can) h += `<button class="sig-b" data-a="sigLight"><span>${t('sigLight')}</span></button>`;
  return h + '</section>';
}
const cutSet = x => { const n = x.sets.filter(s => s.type !== 'w').length; return n > 2 ? x.sets.map(s => s.type !== 'w' && !s.done).lastIndexOf(true) : -1; };
A.sigTog = () => { sigOpen = !sigOpen; haptic(); render(); };
A.sigLight = () => { S.active.exercises.forEach((x, a) => { x.sets.forEach((_, b) => syncRow(a, b)); const k = cutSet(x); if (k >= 0) { x.cut = x.sets[k]; x.sets.splice(k, 1); } }); save(); haptic(); render(); toast(t('sigCut')); };
A.sigFull = () => { S.active.exercises.forEach((x, a) => { x.sets.forEach((_, b) => syncRow(a, b)); if (x.cut) { x.sets.push(x.cut); delete x.cut; } }); save(); haptic(); render(); };
C.setSig = (d, el) => { S.settings.sig = el.checked; save(); haptic(); };

// ================= v2.6 : pesée (rappels, méthode, courbe) =================
// S.settings.weigh = { days: [0 = lundi … 6] } ; de base 3 matins par semaine. Le poids bouge d'un jour à l'autre (eau, sel, repas) : seule la moyenne parle.
const WG_SETS = { 7: [0, 1, 2, 3, 4, 5, 6], 3: [0, 2, 4], 1: [2], 0: [] };
const wgDays = () => Array.isArray(S.settings.weigh?.days) ? S.settings.weigh.days : WG_SETS[3];
const wgToday = () => S.body.some(b => +b.w > 0 && dayKey(b.ts) === dayKey(Date.now()));
const wgDue = () => { const n = new Date(), h = n.getHours(); return wgDays().includes((n.getDay() + 6) % 7) && h >= 4 && h < 13 && !wgToday() && S.wgSkip !== dayKey(n.getTime()) && (latestBw() > 0) && !curPause(true); };
const wgSub = () => { const n = wgDays().length; return n ? tn('wgN', n) : t('wgNever'); };
function wgHome() {
  if (!wgDue()) return '';
  return `<div class="pad"><div class="sug home wg"><span class="sug-ic">${ic.scale2}</span><span class="sug-txt"><b>${t('wgQ')}</b><span>${t('wgQs')}</span></span><span class="wg-in"><input class="mono" id="wgIn" inputmode="decimal" enterkeyhint="done" placeholder="${esc(nw(latestBw(), 1))}" aria-label="${t('weight')} (${uW()})"><em>${uW()}</em><button class="fq-add" data-a="wgSave" aria-label="${t('save')}">${ic.check}</button></span><button class="sug-x" data-a="wgSkip" aria-label="${t('ignore')}">${ic.x}</button></div></div>`;
}
function wgAdd(v) {
  if (!(v > 20 && v < 400)) { toast(t('enterValue')); return false; }
  S.body.push({ id: uid(), ts: Date.now(), w: v, waist: '', chest: '', arm: '', thigh: '', neck: '', hips: '' }); save(); haptic(); wgDone();
  const a = wgAvg(S.body.filter(b => +b.w > 0).sort((x, y) => x.ts - y.ts)).at(-1); toast(t('wgOk', nf(a.y, 1))); return true;
}
A.wgSave = () => { if (wgAdd(wIn($('wgIn')?.value || ''))) render(); };
A.wgSkip = () => { S.wgSkip = dayKey(Date.now()); save(); render(); };
const wgDone = () => { const ep = lsGet(PUSH_EP); if (pushActive() && ep) pushPost('/done', { endpoint: ep, kind: 'weigh', day: dayKey(Date.now()) }).catch(() => {}); };
A.wgOpen = () => openSheet(wgView, { onClose: render });
function wgView() {
  const dn = i => new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: 'short' }).replace('.', ''), d = wgDays(), p = pushS(), act = pushActive(), cur = Object.keys(WG_SETS).find(k => WG_SETS[k].length === d.length);
  let h = sheetHead(t('wgTitle'), '', doneBtn()) + `<div class="sheet-body px"><h2 class="px-h">${t('wgHow')}</h2><div class="px-card wg-how"><ol>${['wgS1', 'wgS2', 'wgS3'].map(k => `<li>${t(k)}</li>`).join('')}</ol></div><p class="foot">${t('wgWhy')}</p>`;
  h += `<h2 class="px-h">${t('wgFreq')}</h2><div class="px-card"><div class="px-chips">${[['3', 'wgF3'], ['7', 'wgF7'], ['1', 'wgF1'], ['0', 'wgF0']].map(([k, l]) => `<button class="chip${cur === k ? ' on' : ''}" data-a="wgFreq" data-k="${k}">${t(l)}</button>`).join('')}</div>${d.length ? `<div class="rm-days">${RM_DAYS.map((_, i) => `<button class="rm-day${d.includes(i) ? ' on' : ''}" data-a="wgDay" data-i="${i}">${esc(dn(i))}</button>`).join('')}</div>` : ''}</div>`;
  h += `<p class="foot">${t(d.length >= 3 ? 'wgFoot3' : d.length ? 'wgFoot1' : 'wgFoot0')}</p>`;
  if (d.length) h += `<div class="group">${act ? `<label class="frow"><span>${t('wgNotif')}</span><input type="checkbox" switch class="switch" data-c="pushOn" data-k="weigh"${p.weigh.on ? ' checked' : ''}></label>${p.weigh.on ? `<label class="frow"><span>${t('pushAt')}</span><input type="time" class="plain mono" value="${p.weigh.time}" data-c="pushTime" data-k="weigh"></label>` : ''}` : row({ title: t('wgNotif'), sub: t('wgNotifSub'), a: 'pushOpen', chev: true })}</div>`;
  return h + `<p class="foot">${t('wgSrc')}</p></div>`;
}
const wgSet = days => { S.settings.weigh = { days: [...new Set(days)].sort() }; save(); haptic(); pushSyncSoon(); refreshSheet(); };
A.wgFreq = d => wgSet(WG_SETS[d.k]);
A.wgDay = d => { const l = wgDays(), i = +d.i; wgSet(l.includes(i) ? l.filter(x => x !== i) : [...l, i]); };
// Courbe : moyenne des 7 jours qui précèdent chaque pesée, pesées brutes en petits points
const wgAvg = l => l.map(b => { const k = l.filter(x => x.ts <= b.ts && b.ts - x.ts < 7 * 864e5); return { x: b.ts, y: k.reduce((a, x) => a + +x.w, 0) / k.length, n: k.length }; });
let wgR = 90;
A.wgR = d => { wgR = +d.k; haptic(); render(); };
function wgCard(body) {
  const all = body.filter(b => +b.w > 0); if (!all.length) return `<div class="group chart"><div class="chart-empty">${t('noBody')}</div></div>`;
  const now = Date.now(), from = wgR ? now - wgR * 864e5 : 0, av = wgAvg(all), last = av.at(-1); let l = all.filter(b => b.ts >= from), a = av.filter(p => p.x >= from); if (l.length < 2) { l = all.slice(-6); a = av.slice(-6); }
  const old = a[0], d = last.y - old.y, span = last.x - old.x, pr = S.nutri.profile, aim = (pr?.goal === 'lose' || pr?.goal === 'gain') && +pr.rate > 0 ? (pr.goal === 'lose' ? -1 : 1) * last.y * pr.rate / 100 : pr?.goal === 'keep' || pr?.goal === 'recomp' ? 0 : null, sg = v => v > .05 ? '+' : v < -.05 ? '−' : '±';
  let h = `<div class="group chart wgc"><div class="wgc-h"><div><b class="px-n">${nw(last.y, 1)}</b> <em>${uW()}</em><small>${t(last.n > 1 ? 'wgAvgL' : 'wgOneL')}</small></div>${span > 6 * 864e5 ? `<div><b class="mono">${sg(d)}${kw(Math.abs(d), 1)}</b><small>${tn('wgSince', Math.max(1, Math.round(span / 6048e5)))}</small></div>` : ''}</div>`;
  if (l.length < 2) return h + `<div class="chart-empty">${t('needTwo')}</div></div>`;
  const W = 340, H = 168, pl = 34, r = 10, pt = 12, pb = 24, ys = [...l.map(b => +b.w), ...a.map(p => p.y)], x0 = Math.min(l[0].ts, a[0].x), x1 = Math.max(l.at(-1).ts, x0 + 1), lo = Math.min(...ys), hi = Math.max(...ys), pd = Math.max(.4, (hi - lo) * .18), y0 = lo - pd, y1 = hi + pd;
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - r), Y = y => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb), pts = a.map(p => [X(p.x), Y(p.y)]);
  const dd = pts.map((p, i) => { if (!i) return `M${f1(p[0])} ${f1(p[1])}`; const q = pts[i - 1], m = (q[0] + p[0]) / 2; return `C${f1(m)} ${f1(q[1])} ${f1(m)} ${f1(p[1])} ${f1(p[0])} ${f1(p[1])}`; }).join(' '), g = 'wg' + uid(), mid = (lo + hi) / 2;
  h += `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('trendTitle')}"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.34"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>
  ${(hi - lo < .3 ? [mid] : [lo, mid, hi]).map(v => `<line x1="${pl}" x2="${W - r}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" class="axis" stroke-dasharray="2 4"/><text x="${pl - 6}" y="${f1(Y(v) + 3.5)}" text-anchor="end">${nw(v, 1)}</text>`).join('')}
  <path d="${dd} L${f1(pts.at(-1)[0])} ${H - pb} L${f1(pts[0][0])} ${H - pb} Z" fill="url(#${g})" stroke="none"/>${l.map(b => `<circle cx="${f1(X(b.ts))}" cy="${f1(Y(+b.w))}" r="2.2" class="wg-raw"/>`).join('')}<path d="${dd}" style="stroke:var(--accent)" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="${f1(pts.at(-1)[0])}" cy="${f1(pts.at(-1)[1])}" r="4.5" style="fill:var(--accent)" stroke="var(--card)" stroke-width="2"/>
  <text x="${pl}" y="${H - 6}">${dStr(x0)}</text><text x="${W - r}" y="${H - 6}" text-anchor="end">${dStr(l.at(-1).ts)}</text></svg>`;
  h += `<div class="wgc-f"><div class="seg sm">${[[30, 'wg1m'], [90, 'wg3m'], [365, 'wg1y'], [0, 'wgAll']].map(([k, x]) => `<button class="${wgR === k ? 'on' : ''}" data-a="wgR" data-k="${k}">${t(x)}</button>`).join('')}</div></div><p class="wgc-n"><i></i>${t('wgLeg1')}<i class="r"></i>${t('wgLeg2')}${aim != null ? ` · ${aim ? t('wgAim', (aim > 0 ? '+' : '−') + kw(Math.abs(aim), 2)) : t('wgAim0')}` : ''}</p></div>`;
  return h;
}

// ================= v2.6 : repos et répétitions à son choix, exercice par exercice =================
// S.exSet[id] = { rest?, min?, max? } : vaut partout (programmes et séances libres). Les réglages du programme restent dessous, intacts : « Revenir au conseil » les remet.
const xSet = id => (S.exSet && S.exSet[id]) || {};
const xHas = id => { const x = xSet(id); return x.rest != null || x.min != null; };
const xOver = (id, o) => { const x = xSet(id); return { ...o, ...(x.rest != null && { rest: x.rest }), ...(x.min != null && { min: x.min, max: x.max }) }; };
const xTag = (id, act = true) => xHas(id) ? `<${act ? 'button' : 'span'} class="x-tag"${act ? ` data-a="xOpen" data-id="${id}"` : ''}>${ic.edit}<span>${t('xMine')}</span></${act ? 'button' : 'span'}>` : '';
const progItem = id => { for (const p of activePrograms()) for (const d of p.days) for (const it of d.items) if (it.exId === id || it.altSet?.[id]) return it.exId === id ? it : altCfg(it, id); return null; };
// Ce que l'appli mettrait sans choix personnel : le programme s'il en parle, sinon le conseil de l'exercice
const xBase = id => { const it = progItem(id), r = defRange(exById(id)), o = { exId: id, min: it?.min ?? r.min, max: it?.max ?? r.max, rest: it?.rest ?? null }; return { ...o, rest: restOf(o), prog: !!it && (it.min !== r.min || it.max !== r.max || it.rest != null) }; };
const xNow = id => { const b = xBase(id), x = xSet(id); return { min: x.min ?? b.min, max: x.max ?? b.max, rest: x.rest ?? b.rest }; };
const xRng = (id, a, b) => `${a === b ? a : a + '–' + b}${exById(id).timed ? ' s' : ''}`;
const xRow = id => { const n = xNow(id); return `<div class="group top">${row({ title: `<span class="row-ic">${ic.edit}</span><span class="acc">${t('xTitle')}</span>`, sub: `<span class="mono">${mmss(n.rest)} · ${xRng(id, n.min, n.max)} ${exById(id).timed ? '' : t('reps').toLowerCase()}</span>`, right: xTag(id, false), a: 'xOpen', data: { id }, chev: true })}</div>`; };
A.xOpen = d => { const id = d.id; openSheet(() => xView(id), { onClose: () => { if (sheets.length) refreshSheet(); render(); } }); };
function xView(id) {
  const e = exById(id), b = xBase(id), x = xSet(id), n = xNow(id), stp = (f, v, l) => `<div class="x-st"><button data-a="xStep" data-id="${id}" data-f="${f}" data-d="-1" aria-label="${l} −">${ic.minus}</button><b class="px-n">${v}</b><button data-a="xStep" data-id="${id}" data-f="${f}" data-d="1" aria-label="${l} +">${ic.plus}</button></div>`;
  const ft = (k, on, adv) => `<div class="x-f">${on ? `<span class="x-tag">${ic.edit}<span>${t('xMine')}</span></span><button class="txt acc" data-a="xBack" data-id="${id}" data-k="${k}">${t('xBack', adv)}</button>` : `<small>${t(b.prog ? 'xProg' : 'xAdv')}</small>`}</div>`;
  return sheetHead(t('xTitle'), '', doneBtn()) + `<div class="sheet-body px"><h2 class="px-h">${esc(exName(id))}</h2>
    <div class="px-card"><span class="px-l">${t('xRest')}</span>${stp('rest', mmss(n.rest), t('rest'))}${ft('rest', x.rest != null, mmss(b.rest))}</div>
    <div class="px-card"><span class="px-l">${t(e.timed ? 'cmpSecs' : 'reps')}</span><div class="x-2"><div><small>${t('xMin')}</small>${stp('min', n.min, t('xMin'))}</div><div><small>${t('xMax')}</small>${stp('max', n.max, t('xMax'))}</div></div>${ft('reps', x.min != null, xRng(id, b.min, b.max))}</div>
    <p class="foot">${t('xFoot')}</p></div>`;
}
const xPut = (id, o) => { const x = { ...xSet(id), ...o }; for (const k in x) if (x[k] == null) delete x[k]; (S.exSet ||= {}); if (Object.keys(x).length) S.exSet[id] = x; else delete S.exSet[id]; (S.active?.exercises || []).filter(a => a.exId === id).forEach(a => { a.o ||= { rest: a.rest, min: a.min, max: a.max }; Object.assign(a, { ...a.o, ...xOver(id, a.o) }); }); save(); };
A.xStep = d => {
  const { id, f } = d, n = xNow(id), s = +d.d, tm = exById(id).timed, k = tm ? 5 : 1, cl = (v, a, b) => Math.max(a, Math.min(b, v)); haptic();
  if (f === 'rest') xPut(id, { rest: cl((Math.round(n.rest / 15) + s) * 15, 15, 600) });
  else { let { min, max } = n; if (f === 'min') { min = cl(min + s * k, 1, tm ? 600 : 100); max = Math.max(min, max); } else { max = cl(max + s * k, 1, tm ? 600 : 100); min = Math.min(min, max); } xPut(id, { min, max }); }
  refreshSheet();
};
A.xBack = d => { xPut(d.id, d.k === 'rest' ? { rest: null } : { min: null, max: null }); haptic(); toast(t('xBacked')); refreshSheet(); };

applyTheme();
applySeason();
render();
flameNote(); nutNote(); // v1.88 : objectif de la semaine, noté pour la flamme
gameFix(); // v1.21 : coffres par type, sexe de l'avatar
// v1.30 : la page de bienvenue s'affiche au moins une fois chez tout le monde (welcomeSeen), puis plus jamais d'elle-même :
// la carte « Termine de configurer » d'Accueil suffit. « Plus tard » = déjà vue → pas de 2e affichage forcé.
if (S.welcomeSeen == null && S.welcome === 'later') { S.welcomeSeen = true; save(); }
// v1.52 : petit message après un changement de profil
try { const n = sessionStorage.getItem('rgProf'); if (n) { sessionStorage.removeItem('rgProf'); setTimeout(() => toast(t('profNow', n)), 500); } } catch (e) { /* rien */ }
if (!S.welcomeSeen && !S.active) setTimeout(A.welcomeOpen, 350);
// v2.0 : « Tes lectures » jamais apparue → à ce lancement (pas quand on arrive d'une notification)
else if (!new URLSearchParams(location.search).has('add')) setTimeout(readMaybe, 700);
// Séance en cours au lancement : elle s'ouvrira au lancement suivant
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
setTimeout(() => updCheck(), 1500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - updLast > 60000) updCheck(); });
// v1.59 : notifications : compteur de repas du jour, remise à jour discrète des rappels, ouverture depuis une notification (?add=…)
{ const day = dayKey(Date.now()); pushLogN = { day, n: ((S.nutri.log || {})[day] || []).filter(x => !x.sup).length }; }
if (pushActive()) setTimeout(() => pushSync(false).catch(() => {}), 2500);
try { const q = new URLSearchParams(location.search).get('add'); if (q) { history.replaceState(null, '', location.pathname); setTimeout(() => pushGo('?add=' + q), 700); } } catch (e) { /* rien */ }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// v1.88 : déplace la pastille d'un sélecteur déjà affiché
function segMove(sg, i) { const th = sg.querySelector('.seg-thumb'), b = sg.querySelector('button'); if (th) { th.style.transition = ''; th.style.setProperty('--i', i); } if (b) segPrev[segKey(sg)] = i; }
// v1.28 : sélecteurs segmentés (RIR / RPE, etc.) : la pastille glisse d'un choix à l'autre comme sur iPhone
{
  const fit = root => {
    root.querySelectorAll?.('.seg:not(.cp-seg):not([data-sd])').forEach(sg => {
      const bs = [...sg.querySelectorAll(':scope > button')]; if (bs.length < 2) return;
      sg.dataset.sd = '1'; sg.classList.add('sd');
      const i = Math.max(0, bs.findIndex(b => b.classList.contains('on'))), key = segKey(sg);
      const th = document.createElement('span'); th.className = 'seg-thumb'; th.setAttribute('aria-hidden', 'true');
      th.style.setProperty('--n', bs.length); sg.prepend(th);
      const from = segPrev[key]; segPrev[key] = i;
      if (from != null && from !== i) { th.style.transition = 'none'; th.style.setProperty('--i', from); void th.offsetWidth; th.style.transition = ''; }
      th.style.setProperty('--i', i);
    });
  };
  new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.matches?.('.seg')) fit(n.parentNode); fit(n); } }); }).observe(document.body, { childList: true, subtree: true });
  fit(document.body);
}
// v1.88 : dans Corps et dans les fiches, la pastille suit aussi le doigt, comme sur iPhone
{
  let dg = null;
  const pos = e => { const n = dg.bs.length; return Math.max(0, Math.min(n - 1, (e.clientX - dg.r.left) / dg.r.width * n - 0.5)); };
  const end = (e, go) => {
    if (!dg) return; const d = dg; dg = null; d.sg.classList.remove('drag'); if (!d.on) return;
    const i = go ? Math.round(Math.max(0, Math.min(d.bs.length - 1, (e.clientX - d.r.left) / d.r.width * d.bs.length - 0.5))) : d.bs.findIndex(b => b.classList.contains('on'));
    segMove(d.sg, i);
    const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; d.sg.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => d.sg.removeEventListener('click', stop, true), 60); // pas de « clic » en plus
    if (go) A[d.bs[i].dataset.a]?.(d.bs[i].dataset, d.bs[i]);
  };
  document.addEventListener('pointerdown', e => { const sg = e.target.closest?.('.seg-drag'); dg = sg ? { sg, bs: [...sg.querySelectorAll(':scope > button')], r: sg.getBoundingClientRect(), x: e.clientX, on: false } : null; });
  document.addEventListener('pointermove', e => {
    if (!dg || (!dg.on && Math.abs(e.clientX - dg.x) < 8)) return;
    dg.on = true; dg.sg.classList.add('drag'); const th = dg.sg.querySelector('.seg-thumb'); if (th) { th.style.transition = 'none'; th.style.setProperty('--i', pos(e).toFixed(3)); }
  });
  document.addEventListener('pointerup', e => end(e, true));
  document.addEventListener('pointercancel', e => end(e, false));
}

// ================= Shaker maison (v2.4) =================
// Recette calculée par js/shaker.js à partir de ce que l'appli sait déjà + 5 questions. S.nutri.shk = { q: {when, hungry, belly, blend, prio}, fl, powder, off }
const SHQ = [
  { k: 'when', q: 'shqWhen', sub: 'shqWhenSub', o: [['bf', 'shqBf', '', 'sun'], ['snack', 'shqSnack', 'shqSnackS', 'clock'], ['meal', 'shqMeal', 'shqMealS', 'nutrition']] },
  { k: 'hungry', q: 'shqHungry', o: [[1, 'shqYes', 'shqHungryS', 'check'], [0, 'shqNo', '', 'x']] },
  { k: 'belly', q: 'shqBelly', o: [[0, 'shqBellyOk', '', 'check'], [1, 'shqBellyNo', 'shqBellyNoS', 'x']] },
  { k: 'blend', q: 'shqBlend', o: [[1, 'shqYes', '', 'check'], [0, 'shqBlendNo', 'shqBlendNoS', 'shake']] },
  { k: 'prio', q: 'shqPrio', sub: 'shqPrioSub', multi: 3, o: ['taste', 'satiety', 'price', 'quick', 'complete', 'simple'].map(k => [k, 'shp_' + k, '']) },
];
let sh = null; // { tab, open, step, a, anim }
const shS = () => S.nutri.shk || {};
function shIn() { // tout ce que l'appli sait déjà de la personne
  const pr = S.nutri.profile || {}, su = S.suppA || {}, tg = currentTargets(), q = shS().q || {}, age = E.ageFromBirth(pr.birth), b = bilanData();
  const goal = pr.goal || (pr.goalPct < 0 ? 'lose' : pr.goalPct > 0 ? 'gain' : (su.goals || []).includes('fat') ? 'lose' : 'keep').replace('recomp', 'keep');
  return { ...q, minor: isMinor(), age, kg: +pr.weight || +S.body.at(-1)?.weight || null, goal, kcal: tg?.kcal, p: tg?.p, diet: su.diet, lactose: su.lactose === true, ban: S.nutri.ban || {}, caf: su.caf, health: su.health || [],
    protOk: su.prot === 'yes' && !!S.suppA && (su.goals || []).some(k => ['muscle', 'force', 'fat'].includes(k)), crea: !isMinor() && ((S.nutri.mySupps || []).some(x => (x.id || x) === 'creatine') || !!S.suppA && suppAdvice(su).yes.some(x => x.id === 'creatine')),
    low: b.ready ? b.low.map(x => x.n?.k || x.k) : [], fl: shS().fl, powder: shS().powder ?? null, off: shS().off || [] };
}
const shSetS = o => { S.nutri.shk = { ...shS(), ...o }; save(); };
const shBuild = () => { const r = SH.build(shIn(), foodFr); r.items = r.ing.filter(x => x.n && !x.off).map(x => ({ ...foodItem(foodFr(x.n), x.g), id: x.id })); r.tot = sumLog(r.items); return r; };
const shNm = x => (x.lab ? t(x.lab) : L(foodFr(x.n).name)) + (x.wf ? ' ' + t('shw_' + x.wf) : '');
const shQt = x => x.n ? `${nf(x.g, 0)} ${x.ml ? 'ml' : 'g'}` : t(x.q);
A.shOpen = () => {
  const pv = shS().q || {}; sh = { tab: 'r', open: '', step: shS().q ? -1 : 0, anim: true, a: { prio: [], ...pv, prio: [...(pv.prio || [])] } };
  openSheet(shView, { shk: true, onClose: render });
};
const shQs = () => SHQ.map(q => q.k === 'when' && isMinor() ? { ...q, o: q.o.filter(o => o[0] !== 'meal') } : q); // avant 18 ans : jamais à la place d'un repas
function shView() {
  if (sh.step >= 0) return shQuiz();
  return sheetHead(t('shkTitle'), '', doneBtn()) + `<div class="sheet-body has-seg">${segHtml([['r', 'shTabR'], ['n', 'shTabN'], ['me', 'shTabMe']], sh.tab, 'shTab')}<div id="shIn">${shBody()}</div></div>`;
}
const shBody = () => { const r = shBuild(); return sh.tab === 'n' ? shNutHtml(r) : sh.tab === 'me' ? shMeHtml(r) : shRecHtml(r); };
A.shTab = (d, el) => { if (sh.tab === d.k) return; sh.tab = d.k; haptic(); segSwap(el, 'shIn', shBody, cur => { const b = cur.closest('.sheet-body'); if (b) b.scrollTop = 0; }); };
function shQuiz() {
  const qs = shQs(), q = qs[sh.step], cur = sh.a[q.k], anim = sh.anim ? ' anim' : ''; sh.anim = false;
  const back = sh.step ? `<button class="txt" data-a="shPrev">${ic.left}${t('goBack')}</button>` : cancelBtn();
  let h = sheetHead(t('shQ'), back, '') + '<div class="sheet-body">' + qzBar(sh.step, qs.length);
  h += `<div class="qz-body${anim}"><div class="qz-head"><p class="qz-step">${t('qzStep', sh.step + 1, qs.length)}</p><h2 class="qz-q">${t(q.q)}</h2>${q.sub ? `<p class="qz-sub">${t(q.sub)}</p>` : ''}</div>`;
  h += `<div class="qz-opts">${q.o.map(o => q.multi ? qzOpt([...o, cur.includes(o[0]) ? String(cur.indexOf(o[0]) + 1) : '·'], cur.includes(o[0]), true, 'shPick') : qzOpt(o, cur != null && String(cur) === String(o[0]), false, 'shPick')).join('')}</div>`;
  if (q.multi) h += `<div class="pad top"><button class="btn-primary" data-a="shNext">${t(cur.length ? 'shSee' : 'shp_None')}</button></div>`;
  return h + '</div></div>';
}
A.shPick = d => {
  const q = shQs()[sh.step], o = q.o.find(x => String(x[0]) === d.v); if (!o || sh.busy) return;
  if (q.multi) { const l = sh.a[q.k], i = l.indexOf(o[0]); if (i >= 0) l.splice(i, 1); else if (l.length >= q.multi) { toast(t('qzMax', q.multi)); return; } else l.push(o[0]); haptic(); refreshSheet(); return; }
  sh.a[q.k] = o[0]; sh.busy = true; haptic(); refreshSheet();
  setTimeout(() => { sh.busy = false; if (sh.step >= 0 && shQs()[sh.step]?.k === q.k && sheets.at(-1)?.shk) { sh.step++; sh.anim = true; refreshSheet(); qzTop(); } }, 180);
};
A.shPrev = () => { sh.step--; sh.anim = true; refreshSheet(); };
A.shNext = () => { shSetS({ q: { ...sh.a }, fl: null }); sh.step = -1; sh.tab = 'r'; haptic(); refreshSheet(); qzTop(); };
A.shRedo = () => { sh.step = 0; sh.anim = true; haptic(); refreshSheet(); qzTop(); };
// Dessin du shaker : couvercle à la couleur de l'appli, liquide à la couleur du goût, niveau selon le volume
function shSvg(r) {
  const vol = r.items.reduce((s, x) => s + x.g, 0), y = Math.round(372 - Math.min(210, vol * 0.33)), cup = 'M58 128L222 128L205 388Q203 412 178 412H102Q77 412 75 388Z', w = `M0 ${y}q20-9 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0`;
  return `<svg class="shk-svg" viewBox="30 8 226 420" aria-hidden="true"><defs><clipPath id="shkC"><path d="${cup}"/></clipPath><linearGradient id="shkG" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".16" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity=".04"/><stop offset=".84" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient><linearGradient id="shkL" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".25" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
<ellipse cx="140" cy="416" rx="88" ry="9" fill="#000" opacity=".16"/><g class="shk-go"><path d="${cup}" class="shk-cup"/><g clip-path="url(#shkC)"><g class="shk-wave"><path d="${w}V440H0Z" fill="${r.fl.c}"/><path d="${w}v12q-20 9-40 0t-40 0t-40 0t-40 0t-40 0t-40 0t-40 0t-40 0t-40 0Z" fill="#fff" opacity=".42"/></g><g fill="#fff"><rect x="92" y="${y - 5}" width="34" height="30" rx="8" opacity=".55" transform="rotate(13 109 ${y + 10})"/><rect x="146" y="${y + 6}" width="29" height="26" rx="8" opacity=".4" transform="rotate(-17 160 ${y + 19})"/><circle class="shk-b" cx="120" cy="330" r="2.6" opacity=".5"/><circle class="shk-b b2" cx="152" cy="362" r="3.2" opacity=".4"/><circle class="shk-b b3" cx="102" cy="376" r="2.2" opacity=".5"/></g></g><path d="${cup}" fill="url(#shkG)" class="shk-rim"/><path d="M82 146L93 385" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".5"/>
<g class="shk-tk"><path d="M205 368h-20M204 324h-20M204 280h-20M203 236h-20M202 192h-20"/></g>${['M190 66C232 40 258 70 232 98L218 104L213 93C236 78 226 60 200 78Z', 'M58 98Q62 66 100 64H180Q218 66 222 98Z', 'M92 66L97 38Q99 28 110 28H138Q149 28 151 38L155 66Z'].map(p => `<path d="${p}" class="shk-lid"/><path d="${p}" fill="url(#shkL)"/>`).join('')}<rect x="52" y="96" width="176" height="34" rx="9" class="shk-lid"/><rect x="52" y="96" width="176" height="34" rx="9" fill="url(#shkL)"/><rect x="88" y="17" width="72" height="17" rx="8" class="shk-lid"/><rect x="88" y="17" width="72" height="17" rx="8" fill="url(#shkL)"/></g></svg>`;
}
function shRecHtml(r) {
  const tg = currentTargets(), pc = tg?.kcal ? Math.round(100 * r.tot.kcal / tg.kcal) : null;
  let h = `<div class="shk-hero">${shSvg(r)}<div class="shk-nums"><p class="shk-fl">${esc(t('shf_' + r.fl.id))}</p><p><b class="mono">${nf(r.tot.kcal, 0)}</b> ${t('shKcal')}</p><p><b class="mono">${nf(r.tot.p, 0)} g</b> ${t('shProt')}</p>${pc != null ? `<small>${t('shDayPct', pc)}</small>` : ''}</div></div>`;
  h += r.notes.includes('shnAll') || r.notes.includes('shnCare') ? shNotes(r.notes.filter(k => ['shnAll', 'shnCare'].includes(k))) : '';
  h += `<div class="chips shk-chips" role="group" aria-label="${t('shFlavs')}">${r.list.map((x, i) => `<button class="chip${x.id === r.fl.id ? ' on' : ''}" data-a="shFl" data-k="${x.id}" aria-pressed="${x.id === r.fl.id}"><i style="background:${x.c}"></i>${esc(t('shf_' + x.id))}${i ? '' : ' ★'}</button>`).join('')}</div>${r.fl.id === r.list[0].id ? `<p class="foot shk-best">★ ${t('shBest')}</p>` : ''}`;
  h += sec(t('shIngr')) + `<div class="group">${r.ing.map(x => { const op = sh.open === x.id;
    return `<div class="shk-it${x.off ? ' off' : ''}"><button class="row" data-a="shIt" data-k="${x.id}" aria-expanded="${op}"><div class="row-main"><div class="row-title">${esc(shNm(x))}${x.opt ? ` <span class="tag">${t(x.off ? 'shOffT' : 'shOpt')}</span>` : ''}</div></div><div class="row-right"><span class="mono">${esc(shQt(x))}</span></div><span class="chev ${op ? 'up' : 'down'}">${ic.chev}</span></button>${op ? `<div class="shk-why"><p>${esc(x.why.map(k => t(k)).join(' '))}</p>${x.opt ? `<button class="txt" data-a="shOff" data-k="${x.id}">${t(x.off ? 'shPut' : 'shRemove')}</button>` : ''}</div>` : ''}</div>`; }).join('')}</div><p class="foot">${t('shIngrFoot')}${r.price ? ' ' + t('shPrice', nf(r.price, 2)) : ''}</p>`;
  const dr = lowFirst(shNm(r.ing.find(x => x.id === 'drink'))), bl = shS().q?.blend, st = bl ? [t('shStep1', dr), t('shStep2'), ...(r.fl.id === 'pepites' ? [t('shStep2c')] : []), t('shStep3')] : [t('shStep1s', dr), t('shStep2s'), t('shStep3s')];
  h += sec(t('shSteps')) + `<div class="group">${st.map((s, i) => `<div class="row step"><span class="step-n">${i + 1}</span><div class="row-main"><div class="row-sub wrap">${esc(s)}</div></div></div>`).join('')}</div>`;
  h += `<div class="pad top"><button class="btn-primary" data-a="shLog">${ic.plus}<span>${t('shLog')}</span></button></div><div class="pad"><button class="btn-tinted" data-a="shSave">${t('shSave')}</button></div><div class="pad"><button class="btn-tinted" data-a="shShop">${ic.cart}<span>${t('shShop')}</span></button></div>`;
  return h + shNotes(r.notes.filter(k => !['shnAll', 'shnCare'].includes(k))) + `<p class="foot">${t('shNote')}</p>`;
}
const shNotes = l => l.length ? `<div class="qz-notes${l.some(k => k !== 'shnMeal') ? ' warn' : ''}">${l.map(k => `<p>${ic.info}<span>${t(k)}</span></p>`).join('')}</div>` : '';
function shNutHtml(r) {
  const tg = currentTargets(), nd = microNeed(), dm = MC.dayMicros(r.items.filter(x => MC.itemMicros(x))), pow = r.items.find(x => x.id === 'prot' && r.powder);
  const miss = r.items.filter(x => !MC.itemMicros(x) && x !== pow).map(x => lowFirst(shNm(r.ing.find(y => y.id === x.id))));
  let h = sec(t('shMac')) + `<div class="group macros"><div class="kcal-big"><span class="mono">${nf(r.tot.kcal, 0)}</span><small>${tg ? ` / ${nf(tg.kcal, 0)} kcal` : ' kcal'}</small></div>${MACROS.map(([k, l, col]) => mbar(t(l), r.tot[k], tg?.[k], col)).join('')}</div><p class="foot">${t(tg ? 'shMacFoot' : 'shMacFoot0')}</p>`;
  h += sec(t('shMic')) + `<div class="group shk-mic">${['ca', 'mg', 'fe', 'zn', 'c', 'b9', 'b12'].map(k => microRow(MC.NUT[k], dm.v[k], nd.v[k])).join('')}</div><p class="foot">${[t('shMicFoot'), pow ? t('shMicPow') : '', miss.length ? t('shMicDet', esc(miss.join(', '))) : '', esc(microWho(nd))].filter(Boolean).join(' ')}</p>`;
  return h;
}
function shMeHtml(r) {
  const a = shIn(), q = shS().q || {}, unk = `<span class="muted">${t('shUnk')}</span>`, su = S.suppA, rr = (k, v, act) => row({ title: t(k), sub: v || unk, a: act, chev: true });
  const diet = su?.diet ? t({ omni: 'sqDietOmni', veg: 'sqDietVeg', vegan: 'sqDietVegan' }[su.diet]) + (a.lactose ? ', ' + t('shLact') : '') : '', bn = Object.keys(a.ban);
  let h = `<p class="foot top">${t('shTarget', nf(r.T, 0), nf(r.tp, 0))} ${t('shTargetSrc')}</p>`;
  h += sec(t('shMine')) + `<div class="group">${SHQ.map(x => { const v = x.multi ? (q.prio || []).map((k, i) => `${i + 1}. ${t('shp_' + k)}`).join(' · ') || t('shp_None') : t((x.o.find(o => String(o[0]) === String(x.k === 'when' ? r.when : q[x.k])) || x.o[0])[1]); return row({ title: esc(t(x.q)), sub: esc(v), cls: 'wrap-sub' }); }).join('')}</div><div class="pad"><button class="btn-tinted" data-a="shRedo">${ic.edit}<span>${t('shRedo')}</span></button></div>`;
  if (r.canPow) h += sec(t('shPow')) + `<div class="pad"><div class="seg">${[[1, 'shPowOn'], [0, 'shPowOff']].map(([k, l]) => `<button class="${+r.powder === k ? 'on' : ''}" data-a="shPowd" data-k="${k}">${t(l)}</button>`).join('')}</div></div><p class="foot">${t('shPowFoot')}</p>`;
  h += sec(t('shKnow')) + `<div class="group">${rr('shAge', a.age != null ? t('shAgeN', a.age) : a.minor ? t('sqAgeMinor') : '', 'openCalc')}${rr('shDayT', a.kcal ? t('shDayV', nf(a.kcal, 0), nf(a.p, 0)) : '', 'openCalc')}${rr('shDiet', esc(diet), 'suppQuiz')}${rr('shCafQ', a.caf ? t('shCaf_' + a.caf) : '', 'suppQuiz')}${row({ title: t('shBan'), sub: bn.length ? esc(bn.slice(0, 4).map(n => L(foodFr(n)?.name) || n).join(', ')) + (bn.length > 4 ? '…' : '') : t('banSub'), a: 'banOpen', chev: true })}</div><p class="foot">${t('shKnowFoot')}</p>`;
  return h + shNotes(r.notes);
}
A.shFl = d => { shSetS({ fl: d.k }); haptic(); refreshSheet(); chipIntoView('shFl'); };
A.shIt = d => { sh.open = sh.open === d.k ? '' : d.k; haptic(); refreshSheet(); };
A.shOff = d => { const l = [...(shS().off || [])], i = l.indexOf(d.k); if (i < 0) l.push(d.k); else l.splice(i, 1); shSetS({ off: l }); haptic(); refreshSheet(); };
A.shPowd = d => { shSetS({ powder: d.k === '1' }); haptic(); refreshSheet(); };
// Journal : le shaker en une ligne, la poudre sur la sienne (ses micronutriments sont inconnus : ils ne doivent pas effacer ceux du reste)
A.shLog = () => {
  const r = shBuild(), pow = r.items.find(x => x.id === 'prot' && !MC.itemMicros(x)), rest = r.items.filter(x => x !== pow), tot = sumLog(rest), r1 = v => Math.round(v * 10) / 10;
  const it = { name: t('shName', t('shf_' + r.fl.id).toLowerCase()), g: Math.round(rest.reduce((s, x) => s + x.g, 0)), kcal: r1(tot.kcal), p: r1(tot.p), c: r1(tot.c), f: r1(tot.f), fib: r1(tot.fib) };
  if (rest.every(x => MC.itemMicros(x))) it.mi = MC.sumMicros(rest.map(MC.itemMicros)).map(v => Math.round(v * 1000) / 1000);
  const m = { bf: 'bf', snack: 'snack' }[shS().q?.when] || mealNow(); addLog([it], m); if (pow) { const { id, ...x } = pow; addLog([x], m); }
  save(); closeAll(); render(); haptic(); toast(t('shLogged'));
};
A.shSave = () => { const r = shBuild(); (S.nutri.recipes ||= []).push({ id: uid(), name: t('shName', t('shf_' + r.fl.id).toLowerCase()), items: r.items.map(({ id, ...x }) => x), cooked: '', parts: '' }); save(); haptic(); toast(t('rxSaved')); };
A.shShop = () => { const r = shBuild(); r.items.forEach(x => shopAdd(x.ref, x.g)); save(); haptic(); toast(t('shopAdded', r.items.length)); };

// ---------- v2.5 : mouvement en 3D dans la fiche d'un exercice (moteur : js/move3d.js, poses : js/pose3d.js) ----------
// Le bonhomme 2D reste affiché pendant le chargement, et sert de secours si le téléphone ne sait pas faire de 3D.
const on3d = () => S.settings.mv3d !== false && M3.can3d();
const M3VIEWS = ['face', 'side', 'back', 'top'], M3SPEEDS = [1, 0.5, 0.25];
let m3Spd = 1;
const m3Bar = id => `<div class="m3-bar"><button class="m3-btn" data-a="m3Play" aria-label="${t('m3Pause')}">${ic.pause}</button><div class="m3-views">${M3VIEWS.map(k => `<button data-a="m3View" data-k="${k}">${t('m3v_' + k)}</button>`).join('')}</div><button class="m3-btn m3-spd" data-a="m3Speed" aria-label="${t('m3Speed')}">${m3Txt(m3Spd)}</button>${id ? `<button class="m3-btn" data-a="m3Full" data-id="${id}" aria-label="${t('m3Full')}">${ic.expand}</button>` : ''}</div>`;
const m3Txt = v => `${String(v).replace('.', S.settings.lang === 'en' ? '.' : ',')}×`;
async function m3Start(wrap, box, id, free) {
  const e = exById(id), tp = e.tempo || [2, 0, 1, 0], host = box.parentElement, ph = host.querySelector('.mv-ph'), keys = ['ph_ecc', 'ph_pb', 'ph_con', 'ph_pt'], cur = host.querySelector('.ta-cur'), bar = host.querySelector('.m3-bar');
  let pi = -1; box.m3 = true;
  const onTick = (i, x) => { if (cur) cur.style.left = `${(x * 100).toFixed(2)}%`; if (i === pi) return; pi = i; if (ph) { ph.textContent = `${t(keys[i])} · ${tp[i]} s`; ph.classList.toggle('on', i === 0 || i === 2); } host.querySelectorAll('.ta-ph').forEach(x => { x.style.opacity = +x.dataset.i === i ? 1 : 0.4; }); host.querySelectorAll('.ta-seg').forEach(x => { x.style.opacity = x.classList.contains('s' + i) ? 1 : 0.45; }); };
  const onState = (play, sp, view) => { const b = bar.querySelector('[data-a="m3Play"]'); b.innerHTML = play ? ic.pause : ic.play; b.setAttribute('aria-label', t(play ? 'm3Pause' : 'm3Play')); bar.querySelector('[data-a="m3Speed"]').textContent = m3Txt(sp); bar.querySelectorAll('[data-a="m3View"]').forEach(x => x.classList.toggle('on', x.dataset.k === view)); };
  const svg = box.querySelector('svg'); if (svg) MV.startMove(box, tp, e.timed ? null : i => onTick(i, 0));
  try {
    box.api = await M3.mount(box, e, { sex: mySex(), free, speed: m3Spd, onTick: e.timed ? null : onTick, onState, onReady: () => { box.querySelector('svg')?.remove(); host.classList.add('m3-on'); } });
  } catch (err) { console.warn('3D', err); box.classList.add('no3d'); if (free) { closeSheet(); toast(t('m3Err')); } else startTempo(wrap); }
}
const m3Of = el => el.closest('.mv-card, .m3-full')?.querySelector('.m3-box')?.api;
A.m3Play = (d, el) => { haptic(); m3Of(el)?.toggle(); };
A.m3View = (d, el) => { haptic(); m3Of(el)?.view(d.k); };
A.m3Speed = (d, el) => { haptic(); m3Spd = M3SPEEDS[(M3SPEEDS.indexOf(m3Spd) + 1) % M3SPEEDS.length]; m3Of(el)?.speed(m3Spd); };
// plein écran : tourner dans tous les sens, zoomer, et la légende des muscles
A.m3Full = d => {
  const e = exById(d.id), names = l => (l || []).map(k => L(MUSCLES[k])).join(', ');
  haptic();
  openSheet(() => sheetHead(L(e.name), '', doneBtn()) + `<div class="sheet-body m3-full">${e.timed ? '' : '<span class="mv-ph"></span>'}<div class="m3-box m3-free"></div><p class="m3-hint">${t('m3Hint')}</p><div class="m3-leg"><span><i class="m3-dot"></i>${esc(names(e.primaryMuscles))}</span>${e.secondaryMuscles?.length ? `<span><i class="m3-dot two"></i>${esc(names(e.secondaryMuscles))}</span>` : ''}</div>${m3Bar('')}${e.timed ? '' : tempoAnim(e.tempo || [2, 0, 1, 0])}</div>`, { cls: 'm3-sheet', after: w => { const b = w.querySelector('.m3-box'); if (b && !b.m3) m3Start(w, b, d.id, true); } });
};
C.set3d = (d, el) => { S.settings.mv3d = el.checked; save(); };
// téléchargée tranquillement après l'ouverture (1 Mo, une seule fois) pour marcher aussi sans réseau ; le service worker la garde
setTimeout(() => { if (on3d() && navigator.onLine && navigator.serviceWorker?.controller && !navigator.connection?.saveData) M3.prefetch(mySex()); }, 12000);
