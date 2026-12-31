// Fonds d'esthétiques en vraie 3D (three.js, seulement pour fabriquer les images : l'appli n'embarque pas three.js)
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const W = 780, H = 1690;
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);
const V = (x, y, z) => new T.Vector3(x, y, z);

const tex = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
// grain de caoutchouc / fonte
const grain = tex(512, 512, (x, w, h) => { const d = x.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + rnd() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }, false);
grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(3, 3);
const knurl = tex(256, 256, (x, w) => { x.fillStyle = '#555'; x.fillRect(0, 0, w, w); x.strokeStyle = '#fff'; x.lineWidth = 5; for (let i = -w; i < w * 2; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + w, w); x.moveTo(i, w); x.lineTo(i + w, 0); x.stroke(); } }, false);
knurl.wrapS = knurl.wrapT = T.RepeatWrapping; knurl.repeat.set(3, 5);

const rubber = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: .55, metalness: .05, bumpMap: grain, bumpScale: .5, clearcoat: .25, clearcoatRoughness: .5, ...o });
const chrome = (o = {}) => new T.MeshPhysicalMaterial({ color: '#d8dde6', roughness: .2, metalness: 1, ...o });
const knurled = (o = {}) => new T.MeshPhysicalMaterial({ color: '#b9c0cb', roughness: .38, metalness: 1, bumpMap: knurl, bumpScale: 3, ...o });
const mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

// Disque de musculation : jante épaisse, creux, moyeu en acier, inscription en arc de cercle
function plate(r, th, col, label, o = {}) {
  const g = new T.Group(), h = th / 2, p = [];
  const a = (x, y) => p.push(new T.Vector2(x, y));
  a(.17, -h * .8); a(r * .3, -h * .8); a(r * .34, -h * .5); a(r * .78, -h * .5); a(r * .82, -h * .95); a(r * .86, -h); a(r * .97, -h); a(r, -h * .8);
  a(r, h * .8); a(r * .97, h); a(r * .86, h); a(r * .82, h * .95); a(r * .78, h * .5); a(r * .34, h * .5); a(r * .3, h * .8); a(.17, h * .8);
  g.add(mesh(new T.LatheGeometry(p, 128), rubber(col, o.mat)));
  const hub = mesh(new T.CylinderGeometry(r * .17, r * .17, th * 1.0, 64), chrome({ roughness: .3 })); g.add(hub);
  const ring = mesh(new T.TorusGeometry(r * .17, .025, 16, 64), chrome()); ring.rotation.x = Math.PI / 2; ring.position.y = h * 1.0; g.add(ring);
  const dec = tex(1024, 1024, (x, w) => {
    x.translate(w / 2, w / 2); x.fillStyle = x.strokeStyle = o.ink || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const arc = (s, rad, sz, start, dir = 1) => { x.font = `900 ${sz}px "Barlow Condensed", "Arial Narrow", sans-serif`; const ws = [...s].map(c => x.measureText(c).width + sz * .1), tot = ws.reduce((m, v) => m + v, 0); let ang = start - dir * tot / rad / 2; [...s].forEach((c, i) => { ang += dir * ws[i] / rad / 2; x.save(); x.rotate(ang); x.translate(0, -dir * rad); x.fillText(c, 0, 0); x.restore(); ang += dir * ws[i] / rad / 2; }); };
    arc('RAPTOR GYM', 292, 92, 0); arc(label, 292, 104, 0, -1);
    if (o.heart) for (const s of [-1, 1]) { x.save(); x.translate(s * 292, 0); x.scale(4.2, 4.2); x.beginPath(); x.moveTo(0, 9); x.bezierCurveTo(-14, -1, -10, -12, 0, -6); x.bezierCurveTo(10, -12, 14, -1, 0, 9); x.fill(); x.restore(); }
    x.lineWidth = 5; for (const R of [384, 206]) { x.beginPath(); x.arc(0, 0, R, 0, 7); x.stroke(); }
  });
  for (const s of [1, -1]) { const d = new T.Mesh(new T.RingGeometry(r * .36, r * .77, 96), new T.MeshPhysicalMaterial({ map: dec, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); const uv = d.geometry.attributes.uv, ps = d.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / (r * 2) + .5, ps.getY(i) / (r * 2) + .5); d.rotation.x = -s * Math.PI / 2; d.position.y = s * (h * .5 + .006); d.receiveShadow = true; g.add(d); }
  const w = new T.Group(); w.add(g); g.rotation.z = -Math.PI / 2; g.rotation.order = 'ZYX'; w.userData.g = g; return w; // axe = X
}
// Barre olympique : fût moleté, manchons, bagues, disques
function barbell(plates, o = {}) {
  const g = new T.Group(), cyl = (r, l, x, m) => { const c = mesh(new T.CylinderGeometry(r, r, l, 48), m); c.rotation.z = Math.PI / 2; c.position.x = x; g.add(c); return c; };
  cyl(.085, 7.4, 0, knurled(o.bar)); for (const s of [-1, 1]) {
    cyl(.17, 2.5, s * 4.95, chrome(o.sleeve)); cyl(.25, .16, s * 3.72, chrome({ roughness: .3, ...o.sleeve })); cyl(.185, .06, s * 6.2, chrome({ roughness: .35 }));
    let x = 3.84; for (const [r, th, c, l, po] of plates) { const p = plate(r, th, c, l, po); p.position.x = s * (x + th / 2); if (s < 0) p.rotation.y = Math.PI; p.rotation.x = po?.rot ?? .5; g.add(p); x += th + .015; }
    cyl(.27, .2, s * (x + .12), new T.MeshPhysicalMaterial({ color: o.collar || '#20242c', roughness: .4, metalness: .6 }));
  } return g;
}
// Haltère hexagonal
function hexDb(col, num, o = {}) {
  const g = new T.Group(), R = o.R || .62, L = o.L || .82, s = new T.Shape();
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } s.closePath();
  const geo = new T.ExtrudeGeometry(s, { depth: L - .2, bevelEnabled: true, bevelThickness: .1, bevelSize: .1, bevelSegments: 6, curveSegments: 1 }); geo.translate(0, 0, -(L - .2) / 2); geo.rotateY(Math.PI / 2);
  const face = tex(512, 512, (x, w) => { x.fillStyle = o.ink || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 250px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText(num, w / 2, w / 2 - 20); x.font = '800 84px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText('KG', w / 2, w / 2 + 118); });
  for (const k of [-1, 1]) {
    const h = mesh(geo, rubber(col, { flatShading: false, ...o.mat })); h.position.x = k * (.62 + L / 2); g.add(h);
    const f = new T.Mesh(new T.CircleGeometry(R * .72, 48), new T.MeshPhysicalMaterial({ map: face, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); f.position.x = k * (.62 + L + .004); f.rotation.y = k * Math.PI / 2; g.add(f);
    const c = mesh(new T.CylinderGeometry(.2, .25, .1, 48), chrome()); c.rotation.z = k * Math.PI / 2; c.position.x = k * .6; g.add(c);
  }
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24 * 2 - 1; pts.push(new T.Vector2(.145 + .035 * Math.cos(u * Math.PI / 2) , u * .62)); }
  const hd = mesh(new T.LatheGeometry(pts, 48), knurled(o.handle)); hd.rotation.z = Math.PI / 2; g.add(hd); return g;
}
function kettle(col, num, o = {}) {
  const g = new T.Group(), p = [], R = .95; for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + .42 + i / 40 * (Math.PI - .42); p.push(new T.Vector2(Math.max(0, Math.cos(a) * R), Math.sin(a) * R)); } p.unshift(new T.Vector2(0, -R * .92));
  g.add(mesh(new T.LatheGeometry(p, 96), rubber(col, { roughness: .42, clearcoat: .5, ...o.mat })));
  const cv = new T.CatmullRomCurve3([V(-.5, .55, 0), V(-.68, 1.0, 0), V(-.62, 1.48, 0), V(-.3, 1.72, 0), V(.3, 1.72, 0), V(.62, 1.48, 0), V(.68, 1.0, 0), V(.5, .55, 0)]);
  g.add(mesh(new T.TubeGeometry(cv, 90, .165, 32), o.steel ? chrome({ roughness: .28 }) : rubber(col, { roughness: .42, clearcoat: .5, ...o.mat })));
  const dec = tex(512, 512, (x, w) => { x.fillStyle = o.ink || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 300px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText(num, w / 2, w / 2 - 20); x.font = '800 90px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText('KG', w / 2, w / 2 + 145); });
  const d = new T.Mesh(new T.SphereGeometry(R * 1.004, 48, 48, Math.PI / 2 - .55, 1.1, Math.PI / 2 - .5, 1.1), new T.MeshPhysicalMaterial({ map: dec, transparent: true, roughness: .5 })); g.add(d); return g;
}
function chain(a, b, n, sag, m) {
  const g = new T.Group(), c = new T.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(.5).add(V(0, -sag, 0)), b), pts = c.getSpacedPoints(n);
  const s = new T.CatmullRomCurve3([V(0, .19, 0), V(.09, .12, 0), V(.09, -.12, 0), V(0, -.19, 0), V(-.09, -.12, 0), V(-.09, .12, 0)], true), geo = new T.TubeGeometry(s, 40, .034, 12, true);
  for (let i = 0; i < n; i++) { const l = mesh(geo, m), d = pts[i + 1].clone().sub(pts[i]).normalize(); l.position.copy(pts[i]).lerp(pts[i + 1], .5); l.quaternion.setFromUnitVectors(V(0, 1, 0), d); l.rotateY(i % 2 ? Math.PI / 2 : 0); g.add(l); } return g;
}
function stage({ bg, fog, env, exp, cam, look, fov = 32 }) {
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = exp;
  const s = new T.Scene(); s.background = new T.Color(bg); if (fog) s.fog = new T.Fog(fog[0], fog[1], fog[2]);
  s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = env;
  const c = new T.PerspectiveCamera(fov, W / H, .1, 100); c.position.set(...cam); c.lookAt(...look); return { r, s, c };
}
const spot = (s, col, i, pos, at, ang = .6, pen = .8, sh = true) => { const l = new T.SpotLight(col, i, 0, ang, pen, 1.6); l.position.set(...pos); l.target.position.set(...at); if (sh) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 6; l.shadow.bias = -.0004; } s.add(l, l.target); return l; };
const put = (s, o, p, rot = [0, 0, 0], k = 1) => { o.position.set(...p); o.rotation.set(...rot); o.scale.setScalar(k); s.add(o); return o; };
const floor = (s, m, y = 0) => { const f = new T.Mesh(new T.PlaneGeometry(80, 80), m); f.rotation.x = -Math.PI / 2; f.position.y = y; f.receiveShadow = true; s.add(f); return f; };

export const S3 = {
  gymbro() {
    const { r, s, c } = stage({ bg: '#070a10', fog: ['#070a10', 13, 27], env: .16, exp: 1.05, cam: [-.1, 4.1, 13.6], look: [.1, 3.3, 0], fov: 36 });
    floor(s, new T.MeshStandardMaterial({ color: '#12161f', roughness: .62, metalness: .2, bumpMap: grain, bumpScale: 1 }));
    // barre chargée sur rack, vue de trois quarts : le disque du bout fait face
    const b = barbell([[1.72, .3, '#15181e', '20 KG', { rot: -1.3 }], [1.72, .3, '#1c5fd0', '20 KG', { rot: -1.3 }], [1.3, .24, '#1a1d24', '10 KG', { rot: 1.62 }]]);
    put(s, b, [-2.35, 5.55, -1.3], [0, -1.0, .02]);
    // râtelier d'haltères
    const steel = new T.MeshPhysicalMaterial({ color: '#1b212c', roughness: .42, metalness: .8 });
    for (const [y, z] of [[.75, 1.2]]) { const bar = mesh(new RoundedBoxGeometry(14, .16, .3, 4, .05), steel); put(s, bar, [0, y, z + .5]); const b2 = mesh(new RoundedBoxGeometry(14, .16, .3, 4, .05), steel); put(s, b2, [0, y + .28, z - .6]); }
    [['12', -2.3], ['16', -.8], ['20', .7], ['24', 2.2]].forEach(([n, x], i) => put(s, hexDb('#171a21', n, { R: .5 + i * .02, L: .78 }), [x, 1.55, 1.15], [-.25, Math.PI / 2 , 0], .92));
    put(s, kettle('#14171d', '24', { steel: true }), [1.15, .7, 3.6], [0, -.3, 0], .66);
    spot(s, '#dfeaff', 260, [-5, 11, 8], [0, 3.4, 0], .5); spot(s, '#2A7FF0', 420, [6, 8, -7], [0, 4, 0], .8, 1, false); spot(s, '#2A7FF0', 150, [-7, 3, -3], [0, 2, 0], .8, 1, false); spot(s, '#6fb0ff', 60, [3, 5, 9], [1, 1.4, 1], .5, 1, false);
    r.render(s, c); return r;
  },
  beast() {
    const { r, s, c } = stage({ bg: '#080607', fog: ['#0a0506', 11, 25], env: .1, exp: 1.05, cam: [0, 2.0, 13.6], look: [0, 3.55, 0], fov: 36 });
    floor(s, new T.MeshStandardMaterial({ color: '#151213', roughness: .55, metalness: .25, bumpMap: grain, bumpScale: 1.4 }));
    const steel = new T.MeshPhysicalMaterial({ color: '#171214', roughness: .45, metalness: .75 });
    // cage à squat
    for (const x of [-2.35, 2.35]) for (const z of [-2.4]) { const u = mesh(new RoundedBoxGeometry(.34, 12, .34, 4, .05), steel); put(s, u, [x, 5, z]); for (let y = .6; y < 9; y += .42) { const h = new T.Mesh(new T.CylinderGeometry(.065, .065, .02, 20), new T.MeshBasicMaterial({ color: '#030203' })); h.rotation.x = Math.PI / 2; put(s, h, [x, y, z + .172], [Math.PI / 2, 0, 0]); } }
    put(s, mesh(new RoundedBoxGeometry(6, .3, .3, 4, .05), steel), [0, 7.35, -2.4]);
    const b = barbell([[1.75, .3, '#7d0f17', '25 KG', { rot: 1.3 }], [1.75, .3, '#141214', '20 KG', { rot: 1.3 }], [1.3, .22, '#141214', '10 KG', { rot: -1.35 }]]);
    put(s, b, [2.5, 5.5, -2.0], [0, .98, -.03]);
    const m = chrome({ color: '#5a5355', roughness: .42 }); s.add(chain(V(-2.4, 7.3, -1.9), V(2.2, 7.3, -1.9), 26, 2.4, m)); s.add(chain(V(-2.3, 7.4, -2), V(-1.7, .1, .4), 30, .2, m));
    put(s, hexDb('#131112', '40', { R: .62, L: .95 }), [-.75, .6, 3.0], [0, -.72, 0], 1); { const q = plate(1.3, .3, '#131112', '20 KG'); q.userData.g.rotation.y = Math.PI / 2; put(s, q, [1.35, 1.28, .9], [0, -1.15, .1], 1); }
    spot(s, '#ff1f2e', 620, [0, 6, -9], [0, 3.5, 0], .9, 1, false); spot(s, '#ffd9d4', 230, [-5, 10, 8], [0, 3.2, 0], .55); spot(s, '#e01626', 90, [6, 2, 4], [0, 2, 0], .7, 1, false); spot(s, '#e01626', 60, [-6, 2, 1], [0, 1, 1], .7, 1, false);
    r.render(s, c); return r;
  },
  gymgirl(dark) {
    const bg = dark ? '#1a0a15' : '#fbd3e3', { r, s, c } = stage({ bg, fog: [bg, 16, 34], env: dark ? .22 : .75, exp: dark ? 1 : 1.12, cam: [.1, 4.4, 14], look: [0, 3.4, 0], fov: 35 });
    const pk = '#e23b86', pale = dark ? '#d889ad' : '#f7a9c8', ink = dark ? '#ffe3ef' : '#ffffff', char = dark ? '#241a22' : '#3a2a35';
    floor(s, new T.MeshStandardMaterial({ color: dark ? '#2a1222' : '#f6bcd3', roughness: .8 })); const w = new T.Mesh(new T.PlaneGeometry(80, 40), new T.MeshStandardMaterial({ color: dark ? '#23101d' : '#f9cadd', roughness: .9 })); w.position.set(0, 10, -7); w.receiveShadow = true; s.add(w);
    const b = barbell([[1.7, .3, pk, '15 KG', { rot: -1.3, ink, heart: true }], [1.7, .28, char, '15 KG', { rot: -1.3, ink }], [1.22, .22, pale, '5 KG', { rot: 1.62, ink: dark ? ink : '#c22a72', heart: true }]], { bar: { color: '#e7dfe4' }, collar: pk });
    put(s, b, [-2.35, 5.6, -1.3], [0, -1.0, .02]);
    // bas : kettlebell, haltères, disque posé
    put(s, kettle(pk, '16', { steel: true, ink }), [1.25, .87, 1.9], [0, -.12, 0], .9);
    put(s, hexDb(char, '10', { R: .5, L: .72, ink }), [-1.15, .5, 3.1], [0, -.78, 0], .95); put(s, hexDb(pale, '8', { R: .44, L: .66, ink: dark ? ink : '#c22a72' }), [-1.0, 1.38, 2.6], [0, -.95, 0], .95);
    { const q = plate(1.2, .26, pk, '10 KG', { ink, heart: true }); q.userData.g.rotation.y = Math.PI / 2; put(s, q, [-.7, 1.18, .2], [0, -1.35, .12], 1); }
    spot(s, dark ? '#ffd0e4' : '#fff6fa', dark ? 230 : 420, [-5, 11, 8], [0, 3.2, 0], .55); spot(s, dark ? '#ff4fa0' : '#ffb3d4', dark ? 520 : 160, [6, 8, -4], [0, 4, 0], .8, 1, false); spot(s, '#c9a0ff', dark ? 160 : 110, [-7, 3, 1], [0, 2, 0], .8, 1, false);
    r.render(s, c); return r;
  },
};
