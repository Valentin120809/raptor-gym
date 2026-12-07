// v1.23 : accessoires « portés » — dessinés pixel par pixel sur la grille du personnage (même taille de pixel,
// ils épousent la tête, le cou, la taille et passent derrière les bras), vue de face et vue de dos.
// Avant (v1.20–1.22) : des images posées par-dessus, plus fines que le perso → effet « autocollant ».
// RIG_W : points d'accroche relevés sur chaque sprite de face (outil tools/export_rig.py) ; la vue de dos est le miroir.
//   ew = écart des yeux (sert d'échelle), eL/eR = yeux, L/R = côtés du crâne, yb = ligne du front, top = haut du crâne,
//   ncx/nhw = centre et demi-largeur du cou, ny = sous le menton, nyb = base du cou, wy = taille (haut du short),
//   ts = torse ligne par ligne [y, gauche, droite] (bras exclus), sa/sb = largeur avec les bras, hip = bas du short, calf = mollets
export const RIG_W = {"m":[{"w":46,"h":122,"ew":10.0,"ey":23.0,"eL":[23.5,23],"eR":[33.5,23],"fx":28.5,"chin":33,"L":13.5,"R":41.0,"yb":17,"top":1,"ncx":21.5,"nhw":4.5,"ny":35,"nyb":38,"wy":73,"ts":[[61,13,39],[62,13,39],[63,13,40],[64,13,39],[65,13,40],[66,12,40],[67,12,40],[68,12,36],[69,12,36],[70,12,36],[71,12,36],[72,12,36],[73,12,36],[74,12,36],[75,12,36],[76,0,36],[77,0,36],[78,0,36],[79,0,36],[80,1,36],[81,3,24],[82,12,24]],"sa":5,"sb":36,"hip":86,"calf":100},{"w":60,"h":126,"ew":12.5,"ey":22.0,"eL":[29.5,22],"eR":[42,22],"fx":35.75,"chin":34,"L":17.0,"R":51.4,"yb":14,"top":1,"ncx":33.5,"nhw":6.5,"ny":36,"nyb":38,"wy":75,"ts":[[63,20,54],[64,19,55],[65,19,55],[66,19,55],[67,19,55],[68,18,55],[69,18,56],[70,17,47],[71,17,47],[72,17,47],[73,17,47],[74,17,47],[75,17,47],[76,17,47],[77,16,47],[78,16,47],[79,2,59],[80,2,59],[81,2,59],[82,2,59],[83,3,58],[84,3,57]],"sa":6,"sb":50,"hip":88,"calf":103},{"w":76,"h":130,"ew":13,"ey":23.5,"eL":[39,23.5],"eR":[52,23.5],"fx":45.5,"chin":36,"L":26.0,"R":61.8,"yb":15,"top":2,"ncx":43.5,"nhw":6.5,"ny":38,"nyb":38,"wy":78,"ts":[[66,27,57],[67,27,57],[68,27,57],[69,27,58],[70,27,58],[71,27,58],[72,27,58],[73,26,59],[74,26,59],[75,26,59],[76,26,59],[77,26,59],[78,26,59],[79,25,60],[80,25,60],[81,25,60],[82,25,60],[83,24,61],[84,24,61],[85,6,75],[86,6,75],[87,6,73]],"sa":8,"sb":67,"hip":92,"calf":107},{"w":129,"h":137,"ew":13.5,"ey":23.75,"eL":[66,24],"eR":[79.5,23.5],"fx":72.75,"chin":38,"L":52.5,"R":89.6,"yb":15,"top":1,"ncx":70.5,"nhw":6.5,"ny":40,"nyb":40,"wy":83,"ts":[[71,44,88],[72,46,88],[73,47,87],[74,47,86],[75,48,86],[76,48,86],[77,48,86],[78,48,87],[79,48,87],[80,47,87],[81,47,87],[82,46,88],[83,45,89],[84,45,90],[85,45,91],[86,44,92],[87,43,94],[88,42,94],[89,41,95],[90,41,96],[91,40,97],[92,40,97]],"sa":9,"sb":116,"hip":99,"calf":112},{"w":131,"h":137,"ew":13,"ey":23.75,"eL":[68,24],"eR":[81,23.5],"fx":74.5,"chin":38,"L":55.0,"R":90.8,"yb":16,"top":1,"ncx":72.5,"nhw":6.5,"ny":40,"nyb":40,"wy":82,"ts":[[70,39,91],[71,41,89],[72,44,89],[73,45,88],[74,46,87],[75,47,87],[76,48,87],[77,48,87],[78,48,87],[79,47,87],[80,47,88],[81,47,88],[82,46,89],[83,46,90],[84,45,91],[85,44,92],[86,43,93],[87,43,95],[88,42,96],[89,41,96],[90,40,97],[91,40,98]],"sa":10,"sb":119,"hip":101,"calf":112}],"f":[{"w":37,"h":124,"ew":9,"ey":18.0,"eL":[17,18],"eR":[26,18],"fx":21.5,"chin":28,"L":9.4,"R":32.8,"yb":12,"top":4,"ncx":18.0,"nhw":4.0,"ny":30,"nyb":32,"wy":65,"ts":[[53,11,33],[54,11,27],[55,11,27],[56,11,34],[57,10,34],[58,10,34],[59,10,34],[60,9,34],[61,9,34],[62,9,34],[63,9,35],[64,9,30],[65,8,30],[66,8,30],[67,8,36],[68,8,36],[69,8,36],[70,0,36],[71,0,36],[72,0,36],[73,1,36],[74,3,35]],"sa":5,"sb":31,"hip":80,"calf":102},{"w":43,"h":127,"ew":9.5,"ey":18.5,"eL":[17.5,18.5],"eR":[27,18.5],"fx":22.25,"chin":29,"L":9.4,"R":34.1,"yb":13,"top":4,"ncx":21.5,"nhw":4.5,"ny":31,"nyb":32,"wy":66,"ts":[[54,14,30],[55,14,30],[56,13,30],[57,13,30],[58,13,38],[59,12,39],[60,12,31],[61,11,31],[62,11,32],[63,11,32],[64,11,32],[65,10,33],[66,10,33],[67,10,33],[68,10,33],[69,9,33],[70,1,33],[71,1,40],[72,1,41],[73,1,41],[74,1,41],[75,1,40]],"sa":4,"sb":35,"hip":80,"calf":104},{"w":47,"h":129,"ew":9,"ey":18.5,"eL":[21,18.5],"eR":[30,18.5],"fx":25.5,"chin":29,"L":13.4,"R":36.8,"yb":13,"top":4,"ncx":24.5,"nhw":4.5,"ny":31,"nyb":31,"wy":63,"ts":[[51,14,41],[52,15,41],[53,15,33],[54,16,33],[55,16,33],[56,16,33],[57,16,33],[58,15,33],[59,15,34],[60,14,34],[61,13,34],[62,14,35],[63,13,35],[64,13,35],[65,12,36],[66,12,36],[67,11,36],[68,11,37],[69,11,37],[70,11,37],[71,10,37],[72,1,38]],"sa":5,"sb":38,"hip":81,"calf":106},{"w":54,"h":134,"ew":9.5,"ey":18.5,"eL":[25.5,18.5],"eR":[35,18.5],"fx":30.25,"chin":29,"L":17.4,"R":42.1,"yb":13,"top":4,"ncx":29.5,"nhw":4.5,"ny":31,"nyb":31,"wy":66,"ts":[[54,18,49],[55,19,39],[56,19,39],[57,20,39],[58,20,39],[59,20,39],[60,19,39],[61,19,39],[62,18,40],[63,18,40],[64,17,40],[65,17,40],[66,16,41],[67,16,41],[68,15,41],[69,15,42],[70,15,42],[71,14,43],[72,14,43],[73,14,43],[74,13,43],[75,3,43]],"sa":5,"sb":46,"hip":87,"calf":110},{"w":64,"h":136,"ew":10.5,"ey":18.5,"eL":[29,18.5],"eR":[39.5,18.5],"fx":34.25,"chin":28,"L":20.1,"R":47.4,"yb":12,"top":4,"ncx":33.0,"nhw":5.0,"ny":30,"nyb":30,"wy":67,"ts":[[55,19,46],[56,20,46],[57,21,45],[58,22,45],[59,22,45],[60,22,45],[61,22,45],[62,21,46],[63,21,46],[64,21,46],[65,20,46],[66,20,47],[67,20,47],[68,19,48],[69,19,48],[70,18,48],[71,18,48],[72,17,49],[73,17,49],[74,17,50],[75,16,50],[76,16,50]],"sa":6,"sb":56,"hip":90,"calf":112}]};
export const PX = 26, PT = 18; // marge autour du sprite (ailes, cornes, couronne)

// ---------- Couleurs ----------
const hex = h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }; // ABGR (ImageData)
const rgbOf = c => [c & 255, c >> 8 & 255, c >> 16 & 255];
const pack = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
const mulC = (c, k) => { const [r, g, b] = rgbOf(c); return pack(Math.min(255, r * k) | 0, Math.min(255, g * k) | 0, Math.min(255, b * k) | 0); };
const mixC = (a, b, t) => { const A = rgbOf(a), B = rgbOf(b); return pack(...A.map((v, i) => Math.round(v + (B[i] - v) * t))); };
const P = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)]));
const PAL = {
  red: P({ l: '#f0525c', b: '#d7263d', d: '#9b1029', o: '#5c0a1c' }),
  pink: P({ l: '#ffb0d8', b: '#fc86c4', d: '#d0589a', o: '#7a2257' }),
  cap: P({ l: '#5d586b', m: '#4a4656', b: '#34303b', d: '#232028', o: '#141218' }),
  wool: P({ l: '#a4a8ae', m: '#8b8f95', b: '#6b6f75', d: '#4c4f55', o: '#2e3035' }),
  steel: P({ l: '#e2e8ee', m: '#b7c0c9', b: '#8c97a3', d: '#5d6772', o: '#2c3138' }),
  bronze: P({ l: '#f0c46a', b: '#c48b3b', d: '#7e5522' }),
  bone: P({ l: '#fbf5e6', b: '#ece1c4', d: '#c4b28a', o: '#6e5f45' }),
  gold: P({ w: '#fff6c2', l: '#ffe27a', b: '#f2c037', d: '#b8811a', o: '#6b4a0b' }),
  leaf: P({ l: '#93cf62', b: '#5aa53f', d: '#33742a', o: '#1c4418' }),
  dino: P({ l: '#9ad36c', b: '#62a845', d: '#3c7a2c', o: '#1f4a18' }),
  shade: P({ b: '#1d1b24', f: '#0f0e14', h: '#8f9bd6', h2: '#c9d0f2' }),
  frame: P({ b: '#3a2a22', l: '#6b5040' }),
  star: P({ b: '#ff6fb5', d: '#c23f86', l: '#ffd2ea' }),
  leather: P({ l: '#a8683f', b: '#7d4a2a', d: '#59321c', s: '#d4a473', o: '#2e170b' }),
  silver: P({ l: '#eef1f5', b: '#c3c9d2', d: '#7d8591' }),
  black: P({ l: '#4a4652', b: '#2b2831', d: '#1b1920', o: '#0c0b0f' }),
  fanny: P({ l: '#5fd0c4', b: '#25a094', d: '#16675f', z: '#e9fbf8' }),
  towel: P({ l: '#ffffff', b: '#eef1f6', d: '#c9d1de', dd: '#a3aec0', s: '#3b82f6' }),
  phones: P({ l: '#55535f', b: '#2c2b33', d: '#1a191f', a: '#e23b3b' }),
  ribbonL: P({ b: '#3361d8', d: '#21409c' }), ribbonR: P({ b: '#e04456', d: '#a02434' }),
  cord: P({ b: '#6a4428', d: '#3f2716' }),
  cape: P({ l: '#ec4a62', b: '#c8102e', d: '#8e0b22', dd: '#650717', o: '#3a0610' }),
  bag: P({ l: '#d24a50', b: '#a61e26', d: '#6c1219', s: '#f6f1e7', z: '#2a1014' }),
  wing: P({ l: '#c487a6', b: '#9e506e', d: '#733656', v: '#4b1f38', o: '#2d1b24' }),
};

// ---------- Calques ----------
class Lay {
  // w, h = taille de la toile ; ox, oy = position du sprite dans la toile (on dessine en coordonnées du sprite)
  constructor(w, h, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.d = new Uint32Array(w * h); }
  i(x, y) { x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; return x >= 0 && y >= 0 && x < this.w && y < this.h ? y * this.w + x : -1; }
  get(x, y) { const i = this.i(x, y); return i < 0 ? 0 : this.d[i]; }
  set(x, y, c) { const i = this.i(x, y); if (i >= 0) this.d[i] = c; }
  row(y, x0, x1, c) { for (let x = Math.round(x0); x <= Math.round(x1); x++) this.set(x, y, c); }
  // polygone plein (règle pair-impair, centres des pixels)
  poly(pts, c) {
    const ys = pts.map(p => p[1]); const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - 0.5); x <= Math.floor(xs[i + 1] - 0.5); x++) this.set(x, y, c);
    }
  }
  ell(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) { const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35); if (dx * dx + dy * dy <= 1) this.set(x, y, c); } }
  line(x0, y0, x1, y1, c, th = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { for (let k = 0; k < th; k++) this.set(x0 + (dx < -dy ? k : 0), y0 + (dx < -dy ? 0 : k), c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  each(f) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = this.d[y * this.w + x]; if (c) f(x - this.ox, y - this.oy, c); } }
  // contour : pixel vide touchant l'objet → « out » s'il est hors du corps, « inn » s'il est sur le corps (null = rien)
  outline(body, out, inn = null) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.d[y * this.w + x]) continue;
      const X = x - this.ox, Y = y - this.oy;
      if (this.get(X + 1, Y) || this.get(X - 1, Y) || this.get(X, Y + 1) || this.get(X, Y - 1)) { const c = body.get(X, Y) ? inn : out; if (c) add.push([X, Y, c]); }
    }
    add.forEach(([x, y, c]) => this.set(x, y, c));
    return this;
  }
  over(top) { for (let i = 0; i < this.d.length; i++) if (top.d[i]) this.d[i] = top.d[i]; }
}

// ---------- Ancrages selon la vue (dos = miroir) ----------
function anchors(r, view) {
  if (view !== 'b') return { ...r, face: 'r' };
  const W = r.w - 1, m = x => W - x;
  return {
    ...r, face: 'b', fx: m(r.fx), eL: [m(r.eR[0]), r.eR[1]], eR: [m(r.eL[0]), r.eL[1]], L: m(r.R), R: m(r.L), ncx: m(r.ncx),
    ts: r.ts.map(([y, l, rr]) => [y, m(rr), m(l)]), sa: m(r.sb), sb: m(r.sa),
  };
}

// ---------- Outils de placement ----------
// segment du corps sur une ligne, autour de x (null si vide)
function segAt(body, y, x) {
  x = Math.round(x); y = Math.round(y);
  if (!body.get(x, y)) { let k = 1; while (k < 6 && !body.get(x + k, y) && !body.get(x - k, y)) k++; if (k === 6) return null; x = body.get(x + k, y) ? x + k : x - k; }
  let a = x, b = x; while (body.get(a - 1, y)) a--; while (body.get(b + 1, y)) b++;
  return [a, b];
}
const tsAt = (a, y) => { const t = a.ts.find(s => s[0] === Math.round(y)); return t ? [t[1], t[2]] : null; };
// largeur du crâne à une ligne : segment du corps borné par L-1 / R+1
function skull(a, body, y) { const s = segAt(body, y, (a.L + a.R) / 2); return s ? [Math.max(s[0], Math.floor(a.L) - 1), Math.min(s[1], Math.ceil(a.R) + 1)] : [a.L, a.R]; }

// ---------- Accessoires ----------
// chaque fonction reçoit (T calque de l'objet, a ancrages, ctx {body, back, front, erase, sex, view, o contour})
const D = {};
const sc = a => a.ew / 10;

// Bandeau (rouge avec nœud, rose sans) : épouse la tête, côtés un peu plus hauts
function headband(T, a, c, pal, knot) {
  const s = sc(a), th = Math.max(3, Math.round(3 * s)), y0 = Math.round(a.yb - th / 2);
  const [l, r] = skull(a, c.body, a.yb), hc = (l + r) / 2, hw = (r - l) / 2;
  for (let x = l - 1; x <= r + 1; x++) {
    const off = Math.round(1.2 * s * ((x - hc) / hw) ** 2);
    for (let k = 0; k < th; k++) T.set(x, y0 - off + k, k === 0 ? pal.l : k === th - 1 ? pal.d : pal.b);
  }
  if (knot) {
    const kx = c.view === 'b' ? Math.round(hc) : l - 1, ky = y0 - Math.round(1.2 * s) + 1, n = Math.round(4 * s);
    if (c.view === 'b') { T.row(ky - 1, kx - 1, kx + 1, pal.b); T.row(ky, kx - 1, kx + 1, pal.d); }
    for (let i = 0; i < n; i++) {
      const dx = c.view === 'b' ? [-(i * 0.5), i * 0.6] : [-(i * 0.7) - 1, -(i * 0.25)];
      T.set(kx + dx[0], ky + th - 1 + i, i % 2 ? pal.d : pal.b); T.set(kx + dx[0] + 1, ky + th - 1 + i, pal.b);
      T.set(kx + dx[1], ky + th + i, pal.d); T.set(kx + dx[1] + 1, ky + th + i, i % 2 ? pal.b : pal.l);
    }
  }
  T.outline(c.body, c.o, pal.o);
}
D.it_band = (T, a, c) => headband(T, a, c, PAL.red, true);
D.it_bandp = (T, a, c) => headband(T, a, c, PAL.pink, false);

// Dôme (casquette, bonnet, casque) : demi-ellipse posée sur la tête, cheveux du dessus effacés (ils sont « sous » le bonnet)
function dome(T, a, c, yT, yc, pal, shade) {
  const [l, r] = skull(a, c.body, a.yb), hc = (l + r) / 2, hw = (r - l) / 2 + 0.6, H = yc - yT + 0.6;
  const front = c.view === 'b' ? hc : hc + 0.28 * hw;
  for (let y = Math.floor(yT); y < yc; y++) {
    const t = (yc - y) / H, w = hw * Math.sqrt(Math.max(0, 1 - t * t)) || 0.5;
    for (let x = Math.ceil(hc - w); x <= Math.floor(hc + w); x++) T.set(x, y, shade(x, y, (x - hc) / hw, 1 - (yc - y) / H, front));
  }
  c.eraseAbove(yc, l, r, T);
  return { l, r, hc, hw, front };
}
D.it_cap = (T, a, c) => {
  const s = sc(a), p = PAL.cap, yc = Math.round(a.yb + 0.6 * s), yT = a.top + 1.5 * s;
  const g = dome(T, a, c, yT, yc, p, (x, y, d, t, f) => Math.abs(x - f) < 0.6 && t < 0.92 ? p.d : (d < -0.15 && t < 0.62 ? (d < -0.45 && t < 0.4 ? p.l : p.m) : d > 0.6 || t > 0.9 ? p.d : p.b));
  if (c.view === 'b') {
    // ouverture réglable à l'arrière
    for (let y = yc - Math.round(2.5 * s); y < yc; y++) for (let x = Math.round(g.hc - 1.5 * s); x <= Math.round(g.hc + 1.5 * s); x++) T.set(x, y, 0);
    T.row(yc - Math.round(2.5 * s), g.hc - 1.5 * s, g.hc + 1.5 * s, p.d);
  } else {
    const bh = Math.max(2, Math.round(2.1 * s)), x0 = g.l - 1, x1 = g.r + Math.round(0.55 * a.ew);
    for (let k = 0; k < bh; k++) T.row(yc + k, x0 + (k ? 1 : 0), x1 - k, k === 0 ? p.m : p.d);
    // logo (petite griffe rouge) et ombre de la visière sur le visage
    const lx = Math.round(g.front + 0.5), ly = yc - Math.round(2.2 * s);
    T.set(lx, ly, PAL.red.b); T.set(lx + 1, ly - 1, PAL.red.b); T.set(lx, ly - 1, PAL.red.l);
    c.shadow(yc + bh, x0, x1);
  }
  T.outline(c.body, c.o, p.o);
};
D.it_beanie = (T, a, c) => {
  const s = sc(a), p = PAL.wool, yc = Math.round(a.yb + 2 * s), yT = a.top - 0.5, fh = Math.max(3, Math.round(3.4 * s));
  const g = dome(T, a, c, yT, yc, p, (x, y, d, t) => y >= yc - fh ? ((y - (yc - fh)) % 2 ? p.d : p.m) : (d < -0.25 && t < 0.55 ? (x % 2 ? p.l : p.m) : d > 0.55 ? (x % 2 ? p.d : p.b) : (x % 2 ? p.b : p.m)));
  T.row(yc - fh - 1, g.hc - g.hw + 1, g.hc + g.hw - 1, p.d);
  const pr = Math.max(1.6, 2 * s), py = yT - pr * 0.5;
  T.ell(g.hc, py, pr, pr, hex('#e3e6ea')); T.set(g.hc - pr * 0.4, py - pr * 0.4, hex('#ffffff')); T.set(g.hc + pr * 0.5, py + pr * 0.4, hex('#b9bec6')); T.set(g.hc + pr * 0.2, py + pr * 0.6, hex('#b9bec6'));
  T.outline(c.body, c.o, p.o);
};
D.it_viking = (T, a, c) => {
  const s = sc(a), p = PAL.steel, yc = Math.round(a.yb + 0.8 * s), yT = a.top + 0.3 * s;
  const [l, r] = skull(a, c.body, a.yb), hc = (l + r) / 2, hw = (r - l) / 2;
  // cornes (avant le dôme, qui recouvre leur base)
  for (const sd of [-1, 1]) {
    const b0 = [hc + sd * 0.8 * hw, yc - 0.5 * (yc - yT)], cp = [hc + sd * (hw + 1.0 * a.ew), yc - 0.35 * (yc - yT)], tip = [hc + sd * (hw + 0.55 * a.ew), yT - 0.95 * a.ew];
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, x = u * u * b0[0] + 2 * u * t * cp[0] + t * t * tip[0], y = u * u * b0[1] + 2 * u * t * cp[1] + t * t * tip[1];
      const rad = (0.24 * a.ew) * (1 - t) + 0.5;
      for (let yy = Math.floor(y - rad); yy <= y + rad; yy++) for (let xx = Math.floor(x - rad); xx <= x + rad; xx++) if ((xx - x) ** 2 + (yy - y) ** 2 <= rad * rad) T.set(xx, yy, t > 0.82 ? PAL.bone.d : (xx - x) * sd > rad * 0.25 || yy - y > rad * 0.3 ? PAL.bone.d : (xx - x) * sd < -rad * 0.3 ? PAL.bone.l : PAL.bone.b);
    }
  }
  const g = dome(T, a, c, yT, yc, p, (x, y, d, t, f) => Math.abs(x - f) < 0.6 && t < 0.9 ? p.l : Math.abs(x - f) < 1.6 && t < 0.9 ? p.d : d < -0.25 && t < 0.55 ? p.l : t > 0.78 ? p.d : d < 0.2 ? p.m : d > 0.6 ? p.d : p.b);
  const rh = Math.max(2, Math.round(2 * s));
  if (c.view !== 'b') { const nl = Math.round(0.4 * a.ew); for (let k = 0; k < nl; k++) { T.set(g.front, yc + k, k === nl - 1 ? p.d : p.m); T.set(g.front + 1, yc + k, p.d); } }
  for (let k = 0; k < rh; k++) T.row(yc - rh + k, g.hc - g.hw + 0.5, g.hc + g.hw - 0.5, k === 0 ? PAL.bronze.l : PAL.bronze.b);
  for (let x = Math.round(g.hc - g.hw + 2); x < g.hc + g.hw - 1; x += Math.max(3, Math.round(3 * s))) T.set(x, yc - rh + (rh > 2 ? 1 : 0), PAL.bronze.d);
  T.outline(c.body, c.o, p.o);
};
D.it_crown = (T, a, c) => {
  const s = sc(a), p = PAL.gold, [l, r] = skull(a, c.body, a.yb), hc = (l + r) / 2 + (c.view === 'b' ? 0 : 0.6);
  const wH = 0.33 * (r - l), bh = Math.max(2, Math.round(2.4 * s)), yB = Math.round(a.top + 2.6 * s);
  for (let k = 0; k < bh; k++) T.row(yB - k, hc - wH, hc + wH, k === bh - 1 ? p.l : k === 0 ? p.d : p.b);
  const n = 5, sp = (2 * wH) / (n - 1);
  for (let i = 0; i < n; i++) {
    const x = hc - wH + i * sp, h = (i === 2 ? 1 : i % 2 ? 0.62 : 0.82) * 0.62 * a.ew, bw = sp * 0.55;
    T.poly([[x - bw, yB - bh + 1], [x + bw, yB - bh + 1], [x, yB - bh - h]], p.b);
    T.set(x - 1, yB - bh - h * 0.35, p.l); T.set(x, yB - bh - h, p.w);
  }
  if (c.view !== 'b') { T.set(hc, yB - bh / 2, hex('#e23b4a')); T.set(hc + 1, yB - bh / 2, hex('#b01f2e')); T.set(hc - wH * 0.55, yB - bh / 2, hex('#3b82f6')); T.set(hc + wH * 0.55, yB - bh / 2, hex('#3b82f6')); }
  T.outline(c.body, c.o, p.o);
};
D.it_laurel = (T, a, c) => {
  const s = sc(a), p = PAL.leaf, [l, r] = skull(a, c.body, a.yb), hc = (l + r) / 2, hw = (r - l) / 2;
  const gap = c.view === 'b' ? hc : a.fx, step = Math.max(2, Math.round(2.2 * s));
  for (const sd of [-1, 1]) {
    for (let x = gap + sd * 1.5, i = 0; sd < 0 ? x >= l - 1 : x <= r + 1; x += sd * step, i++) {
      const y = Math.round(a.yb + 0.5 * s) - (Math.abs(x - gap) < 2 * step ? 1 : 0);
      T.set(x, y, p.d); T.set(x + sd, y, p.d);                                   // tige
      const up = i % 2 === 0, ly = up ? y - 1 : y + 1;
      T.set(x, ly, p.b); T.set(x - sd, ly + (up ? -1 : 1), p.l); T.set(x, ly + (up ? -1 : 1), p.b); T.set(x - sd, ly, p.b);
      if (s > 1.1) { T.set(x - 2 * sd, ly + (up ? -1 : 1), p.b); T.set(x - sd, ly + (up ? -2 : 2), p.l); }
    }
  }
  if (c.view === 'b') { T.set(hc, a.yb + 1, PAL.gold.b); T.set(hc - 1, a.yb + 2, PAL.gold.b); T.set(hc + 1, a.yb + 2, PAL.gold.d); T.set(hc - 1, a.yb + 3, PAL.gold.d); T.set(hc + 2, a.yb + 3, PAL.gold.b); }
  T.outline(c.body, c.o, null);
};
D.it_spikes = (T, a, c) => {
  const s = sc(a), p = PAL.dino, [l, r] = skull(a, c.body, a.yb), hc = (l + r) / 2, hw = (r - l) / 2;
  const top = x => { for (let y = 0; y < c.body.h; y++) if (c.body.get(x, y)) return y; return a.top; };
  for (const k of [-1, 0, 1]) {
    const x = hc + k * 0.5 * hw, y = top(Math.round(x)) + Math.max(2, 1.8 * s), bw = 0.26 * a.ew, h = (k ? 0.5 : 0.68) * a.ew;
    const tip = [x + k * 0.35 * bw, y - h];
    T.poly([[x - bw, y], [x + bw, y], tip], p.b);
    T.line(x - bw * 0.35, y - 1, tip[0] - 0.2, tip[1] + 1.5, p.l);
    T.line(x + bw * 0.55, y - 1, tip[0] + 0.4, tip[1] + 2, p.d);
  }
  T.outline(c.body, c.o, p.o);
};

// Lunettes : verres sur chaque œil, pont, branche vers l'oreille ; de dos, seulement le bout des branches
function temples(T, a, c, col) {
  const y = Math.round((a.eL[1] + a.eR[1]) / 2 - 0.5), s = segAt(c.body, y, (a.L + a.R) / 2);
  if (!s) return; T.set(s[0] + 1, y, col); T.set(s[0] + 2, y, col); T.set(s[1] - 1, y, col); T.set(s[1] - 2, y, col);
}
function earArm(T, a, c, x0, y, col) { let x = Math.round(x0); const lim = Math.floor(a.L) + 1; while (x > lim) { T.set(x, y, col); x--; } }
D.it_shades = (T, a, c) => {
  const s = sc(a), p = PAL.shade;
  if (c.view === 'b') return temples(T, a, c, p.f);
  const w = Math.round(0.5 * a.ew) + 1, h = Math.max(3, Math.round(0.36 * a.ew));
  const L = [];
  for (const e of [a.eL, a.eR]) {
    const x0 = Math.round(e[0] - w / 2), y0 = Math.round(e[1] - h / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (y === h - 1 && (x === 0 || x === w - 1)) continue; T.set(x0 + x, y0 + y, y === 0 ? p.f : p.b); }
    T.set(x0 + 1, y0 + 1, p.h2); T.set(x0 + 2, y0 + 1, p.h); T.set(x0 + 1, y0 + 2, p.h);
    L.push([x0, y0]);
  }
  T.row(L[0][1], L[0][0] + w, L[1][0] - 1, p.f);
  earArm(T, a, c, L[0][0] - 1, L[0][1], p.f);
  T.outline(c.body, c.o, null);
};
D.it_glasses = (T, a, c) => {
  const p = PAL.frame;
  if (c.view === 'b') return temples(T, a, c, p.b);
  const rr = 0.3 * a.ew + 0.6, C = [];
  for (const e of [a.eL, a.eR]) {
    const cx = e[0], cy = e[1] - 0.2;
    for (let y = Math.floor(cy - rr - 1); y <= cy + rr + 1; y++) for (let x = Math.floor(cx - rr - 1); x <= cx + rr + 1; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= rr + 0.5 && d > rr - 0.65) T.set(x, y, y < cy - rr * 0.3 && x < cx ? p.l : p.b);
      else if (d <= rr - 0.65) c.tint(x, y, hex('#cfe9ff'), 0.28);
    }
    c.tint(Math.round(cx - rr * 0.4), Math.round(cy - rr * 0.4), hex('#ffffff'), 0.7);
    C.push([cx, cy]);
  }
  const by = Math.round(C[0][1] - rr * 0.35);
  T.row(by, C[0][0] + rr, C[1][0] - rr, p.b);
  earArm(T, a, c, C[0][0] - rr - 0.5, by, p.b);
};
D.it_star = (T, a, c) => {
  const p = PAL.star;
  if (c.view === 'b') return temples(T, a, c, p.d);
  const R = 0.46 * a.ew + 0.4, C = [];
  for (const e of [a.eL, a.eR]) {
    const cx = e[0], cy = e[1] - 0.3, pts = [];
    for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? R * 0.48 : R; pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]); }
    T.poly(pts, p.b);
    T.ell(cx, cy, R * 0.28, R * 0.28, p.l); T.set(cx - R * 0.3, cy - R * 0.35, hex('#ffffff'));
    C.push([cx, cy]);
  }
  T.row(Math.round(C[0][1] - 1), C[0][0] + R * 0.5, C[1][0] - R * 0.5, p.d);
  earArm(T, a, c, C[0][0] - R * 0.7, Math.round(C[0][1] - 1), p.d);
  T.outline(c.body, c.o, p.d);
};

// Colliers : courbe du cou vers la poitrine (de dos : petit arc sur la nuque)
function chainCurve(T, a, c, drop, colA, colB, shade) {
  const s = sc(a), cx = a.ncx, hw = a.nhw + 0.6, y0 = a.nyb - 1;
  let px = null, py = null;
  for (let x = cx - hw; x <= cx + hw + 0.01; x += 0.5) {
    const y = y0 + drop * (1 - ((x - cx) / hw) ** 2);
    if (px != null) T.line(px, py, x, y, 1); // couleur provisoire, remplacée juste après
    px = x; py = y;
  }
  // couleurs alternées (maillons) + ombre dessous
  const pts = []; T.each((x, y) => pts.push([x, y]));
  pts.forEach(([x, y], i) => { T.set(x, y, (x + y) % 2 ? colA : colB); if (shade && !T.get(x, y + 1)) T.set(x, y + 1, shade); });
}
D.it_chain = (T, a, c) => {
  const s = sc(a), g = PAL.gold;
  if (c.view === 'b') { chainCurve(T, a, c, 0.6, g.b, g.l, g.d); return; }
  chainCurve(T, a, c, 0.62 * a.ew, g.b, g.w, g.d);
  const by = a.nyb - 1 + 0.62 * a.ew + 1.5;
  T.set(a.ncx, by, g.l); T.set(a.ncx - 1, by + 1, g.b); T.set(a.ncx + 1, by + 1, g.d); T.set(a.ncx, by + 2, g.b);
};
D.it_tooth = (T, a, c) => {
  const p = PAL.cord, b = PAL.bone;
  if (c.view === 'b') { chainCurve(T, a, c, 0.6, p.b, p.b, null); return; }
  const drop = 0.55 * a.ew; chainCurve(T, a, c, drop, p.b, p.d, null);
  const ty = Math.round(a.nyb - 1 + drop + 1), tw = Math.max(2, 0.17 * a.ew), tl = Math.max(4, 0.55 * a.ew);
  T.poly([[a.ncx - tw, ty], [a.ncx + tw + 0.5, ty], [a.ncx + 0.3, ty + tl]], b.b);
  T.line(a.ncx + tw * 0.6, ty + 1, a.ncx + 0.4, ty + tl - 1, b.d); T.set(a.ncx - tw * 0.5, ty + 1, b.l);
  T.outline(c.body, c.o, b.o);
};
D.it_medal = (T, a, c) => {
  const L = PAL.ribbonL, R = PAL.ribbonR, g = PAL.gold;
  if (c.view === 'b') { chainCurve(T, a, c, 0.6, L.b, R.b, null); return; }
  const drop = 0.72 * a.ew, x0 = a.ncx - a.nhw - 0.5, x1 = a.ncx + a.nhw + 0.5, y0 = a.nyb - 1, bx = a.ncx, by = y0 + drop;
  T.line(x0, y0, bx - 0.6, by, L.b, 2); T.line(x0 + 1, y0, bx, by, L.d);
  T.line(x1, y0, bx + 0.6, by, R.b, 2); T.line(x1 - 1, y0, bx + 1, by, R.d);
  const rr = Math.max(2, 0.3 * a.ew);
  T.ell(bx + 0.3, by + rr + 0.5, rr, rr, g.b); T.set(bx - rr * 0.35, by + rr * 0.6, g.w); T.set(bx + rr * 0.5, by + rr * 1.4, g.d); T.set(bx + 0.3, by + rr + 0.5, g.l);
  T.outline(c.body, c.o, g.o);
};
D.it_towel = (T, a, c) => {
  const s = sc(a), p = PAL.towel, tw = Math.max(3, Math.round(0.45 * a.ew)), y0 = a.ny - 1, len = Math.round(1.45 * a.ew);
  if (c.view === 'b') {
    // drapée sur les trapèzes, un peu plus basse au milieu du dos
    const hw = a.nhw + 1.25 * a.ew, h = Math.max(3, Math.round(0.5 * a.ew)), yt = a.nyb + 0.15 * a.ew;
    for (let x = Math.round(a.ncx - hw); x <= a.ncx + hw; x++) {
      const t = (x - a.ncx) / hw, sag = Math.round(0.35 * a.ew * (1 - t * t)), y0 = Math.round(yt + sag - 0.25 * a.ew * (1 - t * t));
      for (let k = 0; k < h; k++) T.set(x, y0 + k, k === 0 ? p.l : k === h - 1 ? p.d : k === h - 2 ? p.s : (Math.abs(t) > 0.8 ? p.d : p.b));
    }
    T.outline(c.body, c.o, p.dd); return;
  }
  for (const sd of [-1, 1]) {
    const xi = sd < 0 ? a.ncx - a.nhw - tw + 1 : a.ncx + a.nhw;
    for (let k = 0; k < len; k++) {
      const sh = Math.floor(k / 6) * sd;
      for (let j = 0; j < tw; j++) T.set(xi + j + sh, y0 + k, k === len - 3 ? p.s : (j === (sd < 0 ? tw - 1 : 0) ? p.d : j === (sd < 0 ? 0 : tw - 1) ? p.l : p.b));
      if (k === len - 1) for (let j = 0; j < tw; j += 2) T.set(xi + j + sh, y0 + k + 1, p.d);
    }
  }
  c.back.row(y0 - 1, a.ncx - a.nhw - 1, a.ncx + a.nhw + 1, p.d); c.back.row(y0, a.ncx - a.nhw - 1, a.ncx + a.nhw + 1, p.dd);
  T.outline(c.body, c.o, p.dd);
};
D.it_phones = (T, a, c) => {
  const p = PAL.phones, cw = Math.max(3, Math.round(0.33 * a.ew)), ch = Math.max(4, Math.round(0.46 * a.ew)), y0 = Math.round(a.ny - 1);
  const band = c.view === 'b' ? T : c.back;
  // arceau derrière le cou (visible de dos)
  for (let x = a.ncx - a.nhw - 1; x <= a.ncx + a.nhw + 1; x++) { const t = (x - a.ncx) / (a.nhw + 1); band.set(x, y0 + 1 + Math.round(1.2 * (1 - t * t)), p.d); band.set(x, y0 + Math.round(1.2 * (1 - t * t)), p.l); }
  for (const sd of [-1, 1]) {
    const x0 = sd < 0 ? a.ncx - a.nhw - cw : a.ncx + a.nhw + 1;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { if ((y === 0 || y === ch - 1) && (x === 0 || x === cw - 1)) continue; T.set(x0 + x, y0 + y, x === (sd < 0 ? cw - 1 : 0) ? p.a : y === 0 ? p.l : p.b); }
  }
  T.outline(c.body, c.o, p.d);
};

// Ceintures : bande qui suit le torse ligne par ligne, passe derrière les bras
function strap(T, a, c, rows, colOf) {
  rows.forEach((y, k) => { const s = tsAt(a, y) || segAt(c.body, y, a.ncx); if (!s) return; T.row(y, s[0] - 1, s[1] + 1, colOf(k, y)); });
}
function waistRows(a, bh) { const y0 = Math.round(a.wy - bh * 0.6); return Array.from({ length: bh }, (_, k) => y0 + k); }
const buckleX = a => { const s = tsAt(a, a.wy) || [a.ncx - 5, a.ncx + 5]; return Math.round((s[0] + s[1]) / 2 + (a.face === 'b' ? 0 : 0.12 * (s[1] - s[0]) / 2)); };
D.it_belt = (T, a, c) => {
  const p = PAL.leather, bh = Math.max(4, Math.round(0.55 * a.ew)) + (c.view === 'b' ? 1 : 0), rows = waistRows(a, bh);
  strap(T, a, c, rows, k => k === 0 ? p.l : k === bh - 1 ? p.d : p.b);
  T.each((x, y) => { const k = rows.indexOf(y); if ((k === 1 || k === bh - 2) && x % 2 === 0) T.set(x, y, p.s); });
  if (c.view !== 'b') {
    const bx = buckleX(a), bw = Math.max(4, Math.round(0.42 * a.ew)), x0 = Math.round(bx - bw / 2), y0 = rows[0] - 1, y1 = rows.at(-1) + 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x < x0 + bw; x++) { const edge = y === y0 || y === y1 || x === x0 || x === x0 + bw - 1; T.set(x, y, edge ? (y === y0 || x === x0 ? PAL.silver.l : PAL.silver.d) : p.d); }
    T.row(Math.round((y0 + y1) / 2), x0 + 1, x0 + bw - 2, PAL.silver.b);
  } else { const bx = buckleX(a); T.row(rows[1], bx - 2, bx + 2, p.d); T.row(rows[2], bx - 2, bx + 2, hex('#c0392b')); }
  T.outline(c.body, c.o, p.o); c.armsOver(rows[0] - 2, rows.at(-1) + 2, T);
};
D.it_tbelt = (T, a, c) => {
  const k = PAL.black, g = PAL.gold, bh = Math.max(4, Math.round(0.55 * a.ew)), rows = waistRows(a, bh);
  strap(T, a, c, rows, i => i === 0 || i === bh - 1 ? g.d : i === 1 ? k.l : k.b);
  if (c.view !== 'b') {
    const bx = buckleX(a), rx = 0.58 * a.ew, ry = bh / 2 + 0.3 * a.ew, cy = (rows[0] + rows.at(-1)) / 2;
    for (const sd of [-1, 1]) { const sx = bx + sd * (rx + 0.3 * a.ew); T.ell(sx, cy, 0.18 * a.ew + 0.4, bh / 2 - 0.3, g.b); T.set(sx, cy - 1, g.l); }
    T.ell(bx, cy, rx, ry, g.d); T.ell(bx - 0.4, cy - 0.4, rx - 1, ry - 1, g.b); T.ell(bx - rx * 0.35, cy - ry * 0.35, rx * 0.35, ry * 0.3, g.l);
    T.set(bx, cy, hex('#e23b4a')); T.set(bx + 1, cy, hex('#a81e2e')); T.set(bx, cy - 1, hex('#ff8a95'));
  }
  T.outline(c.body, c.o, k.o); c.armsOver(rows[0] - 4, rows.at(-1) + 4, T);
};
D.it_fanny = (T, a, c) => {
  const k = PAL.black, bh = 2, rows = waistRows(a, 5).slice(0, bh);
  strap(T, a, c, rows, i => i ? k.d : k.l);
  if (c.view !== 'b') {
    const bx = buckleX(a) + Math.round(0.1 * a.ew), pw = Math.round(1.15 * a.ew), ph = Math.max(5, Math.round(0.62 * a.ew)), x0 = Math.round(bx - pw / 2), y0 = rows[0] - 1;
    const f = PAL.fanny;
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { if ((y === ph - 1 || y === 0) && (x === 0 || x === pw - 1)) continue; T.set(x0 + x, y0 + y, y === 0 ? f.l : y === Math.round(ph / 3) ? f.z : x === pw - 1 || y === ph - 1 ? f.d : f.b); }
    T.set(x0 + pw - 2, y0 + Math.round(ph / 3) + 1, k.b); T.set(x0 + 1, y0 + ph - 2, f.l);
  } else { const s = tsAt(a, rows[0]); if (s) { T.row(rows[0] - 1, s[1] - 2, s[1], hex('#8a8a94')); T.row(rows[0] + 2, s[1] - 2, s[1], hex('#8a8a94')); } }
  T.outline(c.body, c.o, k.o); c.armsOver(rows[0] - 2, rows.at(-1) + 8, T);
};

// Dos : cape, sac de sport, ailes de ptérodactyle
D.it_cape = (T, a, c) => {
  const p = PAL.cape, s = sc(a), ws = tsAt(a, a.wy) || [a.ncx - 10, a.ncx + 10];
  const topH = Math.max(a.nhw + a.ew, (ws[1] - ws[0]) / 2 + 0.15 * a.ew), cx = (ws[0] + ws[1]) / 2, yt = a.nyb + 0.2 * s, yb = a.calf, fl = 0.7 * a.ew;
  const hem = [], n = Math.max(4, Math.round((2 * (topH + fl)) / (3.2 * s)));
  for (let i = 0; i <= n; i++) hem.push([cx + topH + fl - (2 * (topH + fl)) * i / n, yb + (i % 2 ? 1.5 * s : 0)]);
  const L = c.view === 'b' ? T : new Lay(T.w, T.h, T.ox, T.oy);
  L.poly([[cx - topH, yt], [cx + topH, yt], ...hem], p.b);
  // plis : peu nombreux, qui s'élargissent vers le bas (comme un tissu qui tombe)
  const fold = Math.max(4, Math.round(0.62 * a.ew));
  L.each((x, y) => {
    const t = (y - yt) / (yb - yt), d = (x - cx) / (topH + fl * t);
    const u = ((x - cx) / (1 + 0.6 * t) + 1000 * fold) % fold;
    let col = d < -0.6 ? p.l : d > 0.62 ? p.d : p.b;
    if (t > 0.3 && u < 1) col = p.dd; else if (t > 0.3 && u < 2 && d < 0.5) col = p.d; else if (t > 0.45 && u > fold - 1.2 && d < 0.3) col = p.l;
    L.set(x, y, col);
  });
  if (c.view === 'b') {
    // col arrondi autour de la nuque
    for (let x = Math.round(a.ncx - a.nhw - 1); x <= a.ncx + a.nhw + 1; x++) { const t = (x - a.ncx) / (a.nhw + 1); for (let y = Math.floor(yt); y < yt + 1.5 * (1 - t * t); y++) T.set(x, y, 0); }
    T.outline(c.body, c.o, p.o);
  } else {
    L.outline(c.body, c.o, null); c.back.over(L);
    // attaches sur les épaules + fermoirs dorés
    for (const sd of [-1, 1]) {
      const xn = a.ncx + sd * (a.nhw + 0.5), xs = a.ncx + sd * (a.nhw + 0.85 * a.ew);
      T.line(xn, a.nyb, xs, a.nyb + 0.15 * a.ew, p.b, 2); T.line(xn, a.nyb - 1, xs, a.nyb - 1 + 0.15 * a.ew, p.l);
      T.set(xn + sd, a.nyb + 1, PAL.gold.b); T.set(xn, a.nyb + 1, PAL.gold.l); T.set(xn + sd, a.nyb + 2, PAL.gold.d);
    }
    T.outline(c.body, c.o, p.o);
  }
};
D.it_bag = (T, a, c) => {
  const p = PAL.bag, s = sc(a), sd = c.view === 'b' ? 1 : -1;                         // côté du sac (gauche de face, droite de dos)
  const ws = tsAt(a, a.wy) || [a.ncx - 10, a.ncx + 10];
  const sx = a.ncx - sd * (a.nhw + 0.6 * a.ew), sy = a.nyb, hx = sd < 0 ? ws[0] + 0.25 * a.ew : ws[1] - 0.25 * a.ew, hy = a.wy - 0.1 * a.ew;
  T.line(sx, sy, hx, hy, p.z, Math.max(2, Math.round(2 * s))); T.line(sx + 1, sy, hx + 1, hy, hex('#4a2228'));
  const bw = 1.55 * a.ew, bh = 0.95 * a.ew, bx = hx + sd * 0.15 * a.ew, by = a.wy + 0.25 * a.ew;
  const x0 = Math.round(bx - bw / 2), y0 = Math.round(by - bh / 2);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    if ((y === 0 || y >= bh - 1) && (x === 0 || x >= bw - 1)) continue;
    T.set(x0 + x, y0 + y, y < 1 ? p.l : y === Math.round(bh * 0.55) ? p.s : y > bh - 2 ? p.d : x > bw - 2 ? p.d : p.b);
  }
  T.row(y0 + 1, x0 + 2, x0 + bw - 3, p.z);
  T.outline(c.body, c.o, hex('#3a0a10'));
  c.armsOver(y0 - 2, y0 + bh + 2, T, true);
};
D.it_wings = (T, a, c) => {
  const p = PAL.wing, s = sc(a), cx = a.ncx, span = Math.max((a.sb - a.sa) / 2 + 0.9 * a.ew, 2.5 * a.ew);
  const L = c.view === 'b' ? T : new Lay(T.w, T.h, T.ox, T.oy);
  for (const sd of [-1, 1]) {
    const at = [cx + sd * 0.5 * a.ew, a.nyb + 0.6 * a.ew], wr = [cx + sd * span * 0.55, a.nyb - 0.95 * a.ew], tip = [cx + sd * span, a.nyb + 0.35 * a.ew];
    const bot = [cx + sd * span * 0.32, a.wy - 0.4 * a.ew];
    // membrane festonnée entre la pointe et le bas
    const sc3 = [0.25, 0.5, 0.75].map(t => [tip[0] + (bot[0] - tip[0]) * t, tip[1] + (bot[1] - tip[1]) * t]);
    const pts = [at, wr, tip];
    sc3.forEach((q, i) => { const mid = [(q[0] + (i ? sc3[i - 1][0] : tip[0])) / 2, (q[1] + (i ? sc3[i - 1][1] : tip[1])) / 2]; pts.push([mid[0] - sd * 0.35 * a.ew, mid[1] - 0.25 * a.ew]); pts.push(q); });
    pts.push(bot);
    L.poly(pts, p.b);
    // nuances : clair près du bord d'attaque, sombre en bas
    L.each((x, y) => { if (Math.sign(x - cx) !== sd && Math.abs(x - cx) > 1) return; const t = (y - wr[1]) / (bot[1] - wr[1]); if (t < 0.18) L.set(x, y, p.l); else if (t > 0.78) L.set(x, y, p.d); });
    // os : bras (attache → poignet) et doigts (poignet → festons)
    L.line(at[0], at[1], wr[0], wr[1], p.v, 2); L.line(wr[0], wr[1], tip[0], tip[1], p.v);
    sc3.forEach(q => L.line(wr[0], wr[1], q[0], q[1], p.v));
    L.set(wr[0], wr[1] - 1, p.l);
  }
  if (c.view === 'b') { T.outline(c.body, c.o, p.o); } else { L.outline(c.body, c.o, null); c.back.over(L); }
};

// ---------- Tenues (v1.25) ----------
const FITS = {
  fit_red: { top: '#D7263D' }, fit_green: { top: '#2FA35A' }, fit_white: { top: '#EEF0F4' }, fit_black: { top: '#2A2830' },
  fit_pink: { top: '#F06BA8', bot: '#3A2F45' }, fit_grey: { bot: '#8A8F98' }, fit_raptor: { top: '#5E8C3A', bot: '#C9A86A' },
  fit_purple: { top: '#7C4DDB', bot: '#26203A' }, fit_gold: { top: '#E8B923', bot: '#1E1E22' },
};
function hsl(c) { const [r, g, b] = rgbOf(c).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, s, l]; }
// Couleur cible modulée par la luminosité du pixel d'origine (les plis et ombres restent)
function shadeTo(target, l, l0) { const k = Math.max(0.25, Math.min(1.75, l / l0)); const [r, g, b] = rgbOf(hex(target)); return pack(...[r, g, b].map(v => Math.max(0, Math.min(255, Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1) * 0.7))))); }
function recolor(body, fit, a) {
  const top = [], bot = [];
  body.each((x, y, c) => {
    const [h, s, l] = hsl(c);
    if (fit.top && h >= 195 && h <= 262 && s > 0.22 && l > 0.12 && l < 0.85) top.push([x, y, l]);
    else if (fit.bot && y >= a.wy - 3 && y <= a.hip + 2 && s < 0.2 && l < 0.33 && l > 0.03) bot.push([x, y, l]);
  });
  const med = L => { const v = L.map(p => p[2]).sort((p, q) => p - q); return v[v.length >> 1] || 0.5; };
  const t0 = med(top), b0 = med(bot);
  top.forEach(([x, y, l]) => body.set(x, y, shadeTo(fit.top, l, t0)));
  bot.forEach(([x, y, l]) => body.set(x, y, shadeTo(fit.bot, l, b0)));
}

// ---------- Rendu complet (corps + accessoires) ----------
const imgs = new Map();
function loadImg(src) {
  if (!imgs.has(src)) imgs.set(src, new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }));
  return imgs.get(src);
}
export const bodySrc = (stage, sex, view) => `img/av/${sex === 'f' ? (view === 'b' ? 'heroFB' : 'heroF') : (view === 'b' ? 'heroB' : 'hero')}${stage}.png`;
const cache = new Map(), ready = new Map();
export async function render(stage, sex, view, eq) {
  const key = [stage, sex, view, ...['head', 'eyes', 'neck', 'waist', 'back', 'fit'].map(k => eq[k] || '')].join('|');
  if (cache.has(key)) return cache.get(key);
  const p = (async () => {
    const im = await loadImg(bodySrc(stage, sex, view));
    const rr = RIG_W[sex === 'f' ? 'f' : 'm'][stage], a = anchors(rr, view);
    const W = rr.w + 2 * PX, H = rr.h + PT + 2;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.drawImage(im, PX, PT);
    const id = g.getImageData(0, 0, W, H);
    const mk = () => new Lay(W, H, PX, PT);
    const body = mk(); body.d.set(new Uint32Array(id.data.buffer));
    const back = mk(), front = mk();
    // v1.25 : tenue (débardeur / short recolorés, ombres gardées)
    const fit = eq.fit && FITS[eq.fit]; if (fit) recolor(body, fit, a);
    const ctx = {
      body, back, front, sex, view, o: hex(sex === 'f' ? '#2d1c24' : '#46002d'),
      // efface les cheveux au-dessus d'une ligne, hors de l'objet (bonnet, casquette, casque) ; la queue de cheval reste
      eraseAbove(yc, l, r, T) {
        for (let y = -PT; y < yc - 1; y++) for (let x = -PX; x < rr.w + PX; x++) {
          if (T.get(x, y) || !body.get(x, y)) continue;
          if (sex === 'f' && (view === 'b' ? x > a.R : x < a.L)) continue;
          body.set(x, y, 0);
        }
      },
      // ombre portée (visière) : assombrit la peau sur une ligne
      shadow(y, x0, x1) { for (let x = Math.round(x0); x <= x1; x++) { const c = body.get(x, y); if (c) body.set(x, y, mulC(c, 0.78)); } },
      tint(x, y, col, t) { const c = body.get(x, y); if (c) body.set(x, y, mixC(c, col, t)); },
      // les bras repassent devant la ceinture / le sac (pixels du corps hors du torse sur ces lignes)
      armsOver(y0, y1, T, all = false) {
        for (let y = Math.round(y0); y <= y1; y++) {
          const s = tsAt(a, y); if (!s) continue;
          for (let x = -PX; x < rr.w + PX; x++) if (T.get(x, y) && body.get(x, y) && (x < s[0] || x > s[1])) T.set(x, y, 0);
        }
      },
    };
    // de face, ce qui est dans le dos passe en premier (derrière) ; de dos, la cape / les ailes recouvrent ceinture et serviette
    for (const slot of view === 'b' ? ['waist', 'neck', 'back', 'eyes', 'head'] : ['back', 'waist', 'neck', 'eyes', 'head']) {
      const id2 = eq[slot]; if (!id2 || !D[id2]) continue;
      const T = mk(); D[id2](T, a, ctx); front.over(T);
    }
    // composition : derrière, corps, devant
    const out = new Uint32Array(W * H);
    for (let i = 0; i < out.length; i++) out[i] = front.d[i] || body.d[i] || back.d[i];
    id.data.set(new Uint8ClampedArray(out.buffer)); g.putImageData(id, 0, 0);
    ready.set(key, cv);
    return cv;
  })();
  cache.set(key, p);
  return p;
}
// Peint toutes les toiles <canvas data-wear="…"> pas encore peintes
export function paintAll(root = document) {
  root.querySelectorAll('canvas[data-wear]:not([data-done])').forEach(cv => {
    cv.dataset.done = '1';
    const [stage, sex, view, head, eyes, neck, waist, back, fit] = cv.dataset.wear.split('|');
    const done = ready.get(cv.dataset.wear);
    if (done) { cv.getContext('2d').drawImage(done, 0, 0); return; }
    render(+stage, sex, view, { head, eyes, neck, waist, back, fit }).then(src => { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0); }).catch(() => {});
  });
}
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  new MutationObserver(() => paintAll()).observe(document.documentElement, { childList: true, subtree: true });
}
