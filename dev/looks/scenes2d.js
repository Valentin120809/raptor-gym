// Fonds d'esthétiques en shader et en dessin 2D (images fabriquées une fois pour toutes, voir build.py)
const W = 780, H = 1690;
const seed = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const cv = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<7;i++){s+=a*n2(p);p=m*p;a*=.5;}return s;}`;
function shade(body, dark = 0) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('webgl2', { preserveDrawingBuffer: true });
  const mk = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(o)); return o; }, p = g.createProgram();
  g.attachShader(p, mk(g.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
  g.attachShader(p, mk(g.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;out vec4 o;const vec2 R=vec2(${W}.,${H}.);const float D=${dark ? '1.' : '0.'};${NOISE}${body}\nvoid main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);vec3 c=img(f/R.x,f/R);c+=(h1(f)-.5)/160.;o=vec4(c,1);}`));
  g.linkProgram(p); g.useProgram(p); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3);
  const [k, x] = cv(); x.drawImage(c, 0, 0); return [k, x];
}
const glow = (x, X, Y, r, c, a = 1) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); const m = c.match(/[\d.]+/g); g.addColorStop(0, c); g.addColorStop(.5, `rgba(${m[0]},${m[1]},${m[2]},${(m[3] ?? 1) * .3})`); g.addColorStop(1, `rgba(${m[0]},${m[1]},${m[2]},0)`); x.globalAlpha = a; x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); x.globalAlpha = 1; };
const lin = (x, y0, y1, st) => { const g = x.createLinearGradient(0, y0, 0, y1); st.forEach(([p, c]) => g.addColorStop(p, c)); return g; };
// crête de montagnes : bruit fractal 1D
const ridge = (r, y, amp, rough = .55, n = 256) => { let p = [r() * amp, r() * amp]; let a = amp; while (p.length < n) { const q = []; for (let i = 0; i < p.length - 1; i++) q.push(p[i], (p[i] + p[i + 1]) / 2 + (r() - .5) * a); q.push(p.at(-1)); p = q; a *= rough; } return p.map((v, i) => [i / (p.length - 1) * W, y - v]); };
const fillR = (x, p, c, b = H) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, b); p.forEach(q => x.lineTo(...q)); x.lineTo(W, b); x.fill(); };

export const S2 = {
  // Satin rose, perles
  clean(dark) {
    const [k, x] = shade(`
      float hh(vec2 p){float t=p.x*1.05+p.y*.62;float s=-p.x*.5+p.y*.86;float w=t*7.+1.7*sin(s*1.5+t*.8)+2.4*n2(vec2(t*1.2,s*.9))+1.1*n2(vec2(t*3.,s*1.4)+7.);float a=sin(w);float b=sin(w*1.9+2.*n2(vec2(s*1.6,t*2.)));float m=.35+.65*smoothstep(.25,.75,n2(p*1.3+2.));return (.36*a+.13*b)*m;}
      vec3 img(vec2 p,vec2 u){float e=.004;float h=hh(p),dx=(hh(p+vec2(e,0))-h)/e,dy=(hh(p+vec2(0,e))-h)/e;vec3 n=normalize(vec3(-dx*.3,-dy*.3,1.));vec3 l=normalize(vec3(-.45,-.6,.7));
        float d=clamp(dot(n,l),0.,1.),s=pow(clamp(dot(n,normalize(l+vec3(0,0,1))),0.,1.),26.);
        vec3 lo=mix(vec3(.915,.79,.79),vec3(.075,.045,.058),D),hi=mix(vec3(.998,.95,.935),vec3(.27,.17,.205),D);
        vec3 c=mix(lo,hi,smoothstep(.2,.95,d))+s*mix(vec3(.10,.09,.09),vec3(.17,.12,.14),D);return mix(c,mix(vec3(.984,.957,.94),vec3(.105,.075,.09),D),.28);}`, dark);
    const r = seed(77), pearl = (X, Y, R) => { x.save(); x.shadowColor = dark ? 'rgba(0,0,0,.7)' : 'rgba(140,80,85,.45)'; x.shadowBlur = R * .7; x.shadowOffsetY = R * .4; const g = x.createRadialGradient(X - R * .35, Y - R * .4, R * .05, X, Y, R); (dark ? [[0, '#fff'], [.22, '#ecd9dc'], [.65, '#a98a92'], [1, '#5d444c']] : [[0, '#fff'], [.3, '#fff6f3'], [.72, '#ecd2cf'], [1, '#c9a19f']]).forEach(s => g.addColorStop(...s)); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); x.restore(); glow(x, X + R * .35, Y + R * .45, R * .5, dark ? 'rgba(255,190,210,.35)' : 'rgba(255,225,230,.8)'); };
    // deux rangs de perles qui tombent en arc
    const strand = (a, b, c, d, R) => { let px = 1e9, py = 0; for (let t = 0; t <= 1; t += .0008) { const u = 1 - t, X = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], Y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]; if (Math.hypot(X - px, Y - py) >= R * 1.96) { pearl(X, Y, R); px = X; py = Y; } } };
    strand([800, 150], [560, 420], [640, 640], [810, 760], 15); strand([800, 60], [430, 380], [520, 760], [820, 900], 19); strand([-20, 1130], [170, 1240], [190, 1470], [-20, 1610], 17);
    return k;
  },
  // Nuit de cathédrale : lune, vitrail, brume, chauves-souris
  goth() {
    const [k, x] = cv(), r = seed(31); x.fillStyle = lin(x, 0, H, [[0, '#0b0813'], [.45, '#1a1024'], [.8, '#1d0c18'], [1, '#0a0509']]); x.fillRect(0, 0, W, H);
    const [n, nx] = shade(`vec3 img(vec2 p,vec2 u){float f=fbm(p*2.4+vec2(0,fbm(p*3.)*1.3));float m=smoothstep(.38,.85,f);return vec3(.40,.30,.52)*m*.55*(1.-.4*u.y)+vec3(.45,.08,.22)*m*u.y*.4;}`); x.globalCompositeOperation = 'screen'; x.drawImage(n, 0, 0); x.globalCompositeOperation = 'source-over';
    glow(x, 580, 300, 520, 'rgba(196,182,226,.42)'); glow(x, 580, 300, 230, 'rgba(230,222,248,.5)');
    // lune gibbeuse avec mers
    x.save(); x.beginPath(); x.arc(580, 300, 118, 0, 7); x.clip(); const mg = x.createRadialGradient(545, 262, 10, 580, 300, 125); [[0, '#fbf7ff'], [.6, '#d5cbe4'], [1, '#8d80a6']].forEach(s => mg.addColorStop(...s)); x.fillStyle = mg; x.fillRect(400, 100, 400, 400); for (let i = 0; i < 26; i++) glow(x, 470 + r() * 220, 190 + r() * 220, 10 + r() * 42, 'rgba(105,92,130,.55)', .5); x.restore();
    // nuages devant la lune
    x.globalAlpha = .55; for (let i = 0; i < 26; i++) { const X = 380 + r() * 420, Y = 350 + r() * 70; x.save(); x.translate(X, Y); x.scale(3.4, .5); glow(x, 0, 0, 34 + r() * 20, 'rgba(26,16,36,.6)'); x.restore(); } x.globalAlpha = 1;
    // cathédrale : flèches, arcs-boutants, rosace éclairée
    const spire = (X, b, w, h, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(X - w / 2, H); x.lineTo(X - w / 2, b); x.lineTo(X - w * .62, b); x.lineTo(X - w * .5, b - w * .3); x.lineTo(X, b - h); x.lineTo(X + w * .5, b - w * .3); x.lineTo(X + w * .62, b); x.lineTo(X + w / 2, b); x.lineTo(X + w / 2, H); x.fill(); x.fillRect(X - 1.5, b - h - w * .5, 3, w * .6); x.fillRect(X - w * .13, b - h - w * .3, w * .26, 3); for (let i = 1; i < 6; i++) { const y = b - h * i / 6.4, d = w * .5 * (1 - i / 6.4); x.beginPath(); x.arc(X - d, y, 4, 0, 7); x.arc(X + d, y, 4, 0, 7); x.fill(); } };
    const far = '#241732', mid = '#150c1e', near = '#0a060e';
    for (const [X, b, w, h] of [[60, 1180, 60, 190], [180, 1230, 46, 130], [720, 1150, 64, 220], [620, 1220, 44, 120]]) spire(X, b, w, h, far);
    { const g = lin(x, 1000, 1500, [[0, 'rgba(120,80,150,0)'], [1, 'rgba(120,60,110,.35)']]); x.fillStyle = g; x.fillRect(0, 1000, W, 500); }
    x.fillStyle = mid; x.beginPath(); x.moveTo(230, H); x.lineTo(230, 1240); x.lineTo(390, 1020); x.lineTo(550, 1240); x.lineTo(550, H); x.fill(); spire(230, 1150, 86, 300, mid); spire(550, 1150, 86, 300, mid); spire(90, 1330, 50, 150, mid); spire(690, 1330, 50, 150, mid);
    x.strokeStyle = mid; x.lineWidth = 14; for (const s of [-1, 1]) for (const dy of [0, 90]) { x.beginPath(); x.moveTo(390 + s * 300, 1370 + dy); x.quadraticCurveTo(390 + s * 250, 1270 + dy, 390 + s * 185, 1250 + dy); x.stroke(); }
    // rosace et lancettes (lumière de bougie bordeaux)
    glow(x, 390, 1215, 190, 'rgba(200,50,100,.5)'); x.save(); x.beginPath(); x.arc(390, 1215, 62, 0, 7); x.clip(); const rg = x.createRadialGradient(390, 1215, 4, 390, 1215, 64); [[0, '#ffd9b8'], [.35, '#e2577f'], [1, '#6a1f56']].forEach(s => rg.addColorStop(...s)); x.fillStyle = rg; x.fillRect(320, 1140, 140, 150); x.strokeStyle = mid; x.lineWidth = 4; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(390, 1215); x.lineTo(390 + 64 * Math.cos(a), 1215 + 64 * Math.sin(a)); x.stroke(); x.beginPath(); x.arc(390 + 44 * Math.cos(a + .26), 1215 + 44 * Math.sin(a + .26), 11, 0, 7); x.stroke(); } x.beginPath(); x.arc(390, 1215, 18, 0, 7); x.stroke(); x.beginPath(); x.arc(390, 1215, 61, 0, 7); x.lineWidth = 7; x.stroke(); x.restore();
    const lanc = (X, Y, w, h) => { glow(x, X, Y + h * .4, h * .8, 'rgba(200,60,100,.35)'); x.fillStyle = lin(x, Y - w, Y + h, [[0, '#7a2a6a'], [.5, '#d2527a'], [1, '#f0b08e']]); x.beginPath(); x.moveTo(X - w / 2, Y + h); x.lineTo(X - w / 2, Y); x.quadraticCurveTo(X - w / 2, Y - w * .6, X, Y - w * 1.1); x.quadraticCurveTo(X + w / 2, Y - w * .6, X + w / 2, Y); x.lineTo(X + w / 2, Y + h); x.fill(); x.fillStyle = mid; x.fillRect(X - 1.5, Y - w, 3, h + w); for (let y = Y + 14; y < Y + h; y += 22) x.fillRect(X - w / 2, y, w, 2); };
    lanc(230, 1200, 24, 86); lanc(550, 1200, 24, 86); for (const X of [320, 366, 414, 460]) lanc(X, 1330, 26, 100);
    // brume au sol, grille en fer forgé
    for (let i = 0; i < 40; i++) { x.save(); x.translate(r() * W, 1440 + r() * 240); x.scale(3.2, .8); glow(x, 0, 0, 60 + r() * 60, 'rgba(120,85,140,.3)', .7); x.restore(); }
    x.fillStyle = near; x.fillRect(0, 1560, W, 6); x.fillRect(0, 1650, W, 6); for (let X = 12; X < W; X += 34) { x.fillRect(X - 2, 1530, 4, 160); x.beginPath(); x.moveTo(X, 1500); x.quadraticCurveTo(X + 10, 1520, X, 1534); x.quadraticCurveTo(X - 10, 1520, X, 1500); x.fill(); }
    // chauves-souris
    const bat = (X, Y, s, a) => { x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s); x.fillStyle = '#0b0712'; x.beginPath(); x.moveTo(0, -4); x.lineTo(3, -9); x.lineTo(5, -3); x.quadraticCurveTo(20, -18, 46, -12); x.quadraticCurveTo(36, -4, 36, 6); x.quadraticCurveTo(27, 0, 21, 8); x.quadraticCurveTo(14, 2, 6, 9); x.lineTo(0, 16); x.lineTo(-6, 9); x.quadraticCurveTo(-14, 2, -21, 8); x.quadraticCurveTo(-27, 0, -36, 6); x.quadraticCurveTo(-36, -4, -46, -12); x.quadraticCurveTo(-20, -18, -5, -3); x.lineTo(-3, -9); x.closePath(); x.fill(); x.restore(); };
    bat(500, 340, 1.1, -.2); bat(640, 225, .7, .25); bat(400, 520, .8, .1); bat(700, 470, .55, -.3); bat(250, 640, .6, .2);
    // branches nues en haut à gauche
    const br = (X, Y, a, l, w) => { if (l < 9) return; const X2 = X + Math.cos(a) * l, Y2 = Y + Math.sin(a) * l; x.strokeStyle = near; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo((X + X2) / 2 + (r() - .5) * l * .3, (Y + Y2) / 2 + (r() - .5) * l * .3, X2, Y2); x.stroke(); br(X2, Y2, a + .15 + r() * .5, l * (.68 + r() * .14), w * .68); br(X2, Y2, a - .15 - r() * .5, l * (.62 + r() * .16), w * .6); };
    br(-20, 760, -.5, 130, 13); br(-20, 900, -.15, 105, 10); return k;
  },
  // Synthwave : soleil à bandes, montagnes filaires, route en grille, palmiers
  neon() {
    const [k, x] = cv(), r = seed(91), hz = 1130; x.fillStyle = lin(x, 0, hz, [[0, '#04040c'], [.45, '#0c0826'], [.8, '#2a0b4a'], [1, '#5a1260']]); x.fillRect(0, 0, W, hz);
    for (let i = 0; i < 190; i++) { x.globalAlpha = .2 + r() * .7; x.fillStyle = r() < .3 ? '#8ff3ff' : '#fff'; x.beginPath(); x.arc(r() * W, r() * 900, .6 + r() * 1.3, 0, 7); x.fill(); } x.globalAlpha = 1;
    glow(x, 390, 900, 560, 'rgba(255,60,190,.36)'); const [s, sx] = cv(560, 560); sx.fillStyle = lin(sx, 20, 540, [[0, '#ffe873'], [.4, '#ff7ab0'], [.75, '#ff2fae'], [1, '#a020f0']]); sx.beginPath(); sx.arc(280, 280, 258, 0, 7); sx.fill(); sx.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) sx.fillRect(0, 265 + i * 32, 560, 4 + i * 2.4); x.drawImage(s, 110, 640);
    for (const [y, amp, c, l, sd] of [[hz, 210, '#170a36', '#7b3cff', 5], [hz + 4, 120, '#0a0620', '#00e5ff', 12]]) { const p = ridge(seed(sd), y, amp, .5, 24).map(([a, b]) => [a, b + (Math.abs(a - 390) < 190 ? (1 - Math.abs(a - 390) / 190) * amp * .7 : 0)]); fillR(x, p, c, hz + 6); x.strokeStyle = l; x.lineWidth = 2.2; x.shadowColor = l; x.shadowBlur = 14; x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.stroke(); x.globalAlpha = .35; x.lineWidth = 1; x.beginPath(); p.forEach(([a, b], i) => { if (i % 2) { x.moveTo(a, b); x.lineTo(a + (a - 390) * .12, hz); x.moveTo(a, b); x.lineTo(a - 26, hz); } }); x.stroke(); x.globalAlpha = 1; x.shadowBlur = 0; }
    x.fillStyle = lin(x, hz, H, [[0, '#2b0a4a'], [.3, '#0c0522'], [1, '#040410']]); x.fillRect(0, hz, W, H - hz); x.strokeStyle = '#00e5ff'; x.shadowColor = '#00e5ff'; x.shadowBlur = 10; x.lineWidth = 2; for (let i = -22; i <= 22; i++) { x.globalAlpha = .55; x.beginPath(); x.moveTo(390 + i * 24, hz); x.lineTo(390 + i * 210, H); x.stroke(); } for (let i = 0; i < 15; i++) { const y = hz + 560 * Math.pow(i / 14, 2.3); x.globalAlpha = .25 + .5 * i / 14; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); } x.globalAlpha = 1; x.shadowBlur = 0;
    glow(x, 390, hz, 420, 'rgba(255,90,210,.4)');
    const palm = (X, Y, h, dir, s) => { x.strokeStyle = '#05030f'; x.lineCap = 'round'; const tx = X + dir * h * .16, ty = Y - h; for (let i = 0; i < 40; i++) { const t = i / 40, u = (i + 1) / 40, q = v => [X + dir * h * .16 * v * v, Y - h * v]; x.lineWidth = s * (15 - 8 * t); x.beginPath(); x.moveTo(...q(t)); x.lineTo(...q(u)); x.stroke(); } for (let i = 0; i < 11; i++) { const a = -Math.PI * (.02 + i / 10 * .96), L = s * (125 + r() * 45); const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .55 + L * .42, cx = tx + Math.cos(a) * L * .6, cy = ty + Math.sin(a) * L * .75 - 8; x.lineWidth = s * 4; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(cx, cy, ex, ey); x.stroke(); x.lineWidth = s * 2.6; for (let t = .12; t < 1; t += .035) { const u = 1 - t, px = u * u * tx + 2 * u * t * cx + t * t * ex, py = u * u * ty + 2 * u * t * cy + t * t * ey, l = s * 36 * Math.sin(Math.PI * Math.min(1, t * .85 + .12)); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l * .5, py + l); x.stroke(); } } };
    palm(95, 1330, 560, 1, 1.05); palm(30, 1300, 400, 1, .8); palm(712, 1330, 640, -1, 1.1); return k;
  },
  // Jungle dans la brume : plans successifs, long-cou, ptérosaures, fougères
  jurassic() {
    const [k, x] = cv(), r = seed(7); x.fillStyle = lin(x, 0, H, [[0, '#0b2015'], [.35, '#2c5230'], [.55, '#3d6b3a'], [.8, '#12301c'], [1, '#050d07']]); x.fillRect(0, 0, W, H);
    glow(x, 560, 420, 620, 'rgba(214,240,130,.42)'); glow(x, 640, 330, 360, 'rgba(240,250,190,.4)');
    const haze = (y, h, a) => { x.fillStyle = lin(x, y - h, y + h, [[0, 'rgba(150,190,120,0)'], [.5, `rgba(150,190,120,${a})`], [1, 'rgba(150,190,120,0)']]); x.fillRect(0, y - h, W, 2 * h); };
    // volcan et reliefs
    x.fillStyle = '#2f5a38'; x.beginPath(); x.moveTo(-60, 960); x.quadraticCurveTo(130, 800, 205, 600); x.lineTo(225, 612); x.lineTo(250, 604); x.lineTo(272, 614); x.lineTo(292, 602); x.quadraticCurveTo(370, 800, 600, 970); x.fill(); for (let i = 0; i < 16; i++) glow(x, 250 + i * 9 + r() * 30, 580 - i * 22, 30 + i * 6, 'rgba(190,215,170,.22)', .8);
    fillR(x, ridge(seed(3), 960, 110), '#2d5534'); haze(960, 150, .5);
    // long-cou au loin
    const sauro = (X, Y, s, c) => { x.save(); x.translate(X, Y); x.scale(s, Math.abs(s)); x.fillStyle = c; x.beginPath(); x.moveTo(-250, -20); x.quadraticCurveTo(-150, -50, -95, -88); x.quadraticCurveTo(-40, -128, 30, -112); x.quadraticCurveTo(78, -128, 98, -210); x.quadraticCurveTo(112, -292, 150, -318); x.quadraticCurveTo(172, -334, 196, -320); x.quadraticCurveTo(216, -308, 212, -298); x.quadraticCurveTo(186, -292, 166, -290); x.quadraticCurveTo(142, -240, 134, -170); x.quadraticCurveTo(124, -90, 78, -60); x.lineTo(84, 20); x.lineTo(56, 20); x.lineTo(44, -36); x.lineTo(30, -34); x.lineTo(28, 20); x.lineTo(2, 20); x.lineTo(-6, -30); x.quadraticCurveTo(-40, -26, -52, -30); x.lineTo(-52, 20); x.lineTo(-80, 20); x.lineTo(-84, -28); x.lineTo(-98, 20); x.lineTo(-122, 20); x.lineTo(-116, -48); x.quadraticCurveTo(-170, -26, -250, -20); x.fill(); x.restore(); };
    sauro(560, 1010, .82, '#24492c'); sauro(300, 1005, -.42, '#305a37'); haze(1030, 90, .45);
    const pter = (X, Y, s, a) => { x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s); x.fillStyle = '#1b3a22'; x.beginPath(); x.moveTo(-90, -14); x.quadraticCurveTo(-46, -34, -12, -8); x.lineTo(2, -16); x.lineTo(30, -18); x.lineTo(12, -8); x.lineTo(12, -4); x.quadraticCurveTo(46, -34, 92, -20); x.quadraticCurveTo(56, -10, 14, 12); x.lineTo(2, 26); x.lineTo(-6, 12); x.quadraticCurveTo(-46, -4, -90, -14); x.fill(); x.restore(); };
    pter(600, 470, .9, -.12); pter(690, 560, .5, .1); pter(470, 390, .45, -.2);
    // arbres
    const tree = (X, b, h, c) => { x.fillStyle = c; x.fillRect(X - h * .012, b - h, h * .026, h); for (let i = 0; i < 26; i++) { const y = b - h + r() * h * .4, w = h * (.06 + .15 * (1 - Math.abs((y - (b - h * .85)) / (h * .4)))); x.beginPath(); x.ellipse(X + (r() - .5) * w * 1.7, y, w * (.4 + r() * .35), w * .22, 0, 0, 7); x.fill(); } };
    for (let i = 0; i < 9; i++) tree(r() * W, 1180, 170 + r() * 130, '#1b3b23'); fillR(x, ridge(seed(9), 1170, 60, .7), '#1b3b23'); haze(1180, 90, .3);
    for (const [X, h] of [[40, 700], [130, 430], [720, 620], [640, 360]]) tree(X, 1400, h, '#0f2716'); fillR(x, ridge(seed(14), 1370, 70, .75), '#0f2716'); haze(1390, 80, .16);
    // fougères au premier plan
    const fern = (X, Y, a, L, c) => { x.strokeStyle = x.fillStyle = c; x.lineCap = 'round'; const q = t => [X + Math.cos(a) * L * t, Y + Math.sin(a) * L * t + L * .62 * t * t]; for (let t = 0; t < 1; t += .05) { const [px, py] = q(t), [nx, ny] = q(t + .05), d = Math.atan2(ny - py, nx - px), l = L * .2 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .9 + .1)), .8); x.lineWidth = 5 * (1 - t) + 1; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); for (const s of [-1, 1]) { x.save(); x.translate(px, py); x.rotate(d + s * 1.05); x.beginPath(); x.moveTo(0, -L * .012); x.quadraticCurveTo(l * .6, -L * .02, l, 0); x.quadraticCurveTo(l * .6, L * .02, 0, L * .012); x.fill(); x.restore(); } } };
    for (const [X, Y, c, S] of [[40, 1540, '#0b1f11', 1.15], [760, 1530, '#0b1f11', 1.25], [250, 1660, '#081a0d', 1], [590, 1670, '#081a0d', 1.1], [20, 1720, '#050f08', 1.2], [420, 1750, '#050f08', .95], [770, 1730, '#050f08', 1.2]]) for (let i = 0; i < 7; i++) fern(X, Y, -Math.PI * (.12 + i / 6 * .76), S * (270 + r() * 120), c);
    // rais de lumière
    x.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++) { x.save(); x.translate(860, -160); x.filter = 'blur(10px)'; x.rotate(.3 + i * .11 + r() * .05); const g = x.createLinearGradient(0, 0, 0, 1500); g.addColorStop(0, 'rgba(210,240,140,.2)'); g.addColorStop(1, 'rgba(210,240,140,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-16, 0); x.lineTo(16, 0); x.lineTo(70 + r() * 50, 1500); x.lineTo(-50, 1500); x.fill(); x.restore(); } x.globalCompositeOperation = 'source-over'; return k;
  },
  // Papier de magazine, ombre de fenêtre et de feuillage
  mono(dark) {
    const [k, x] = shade(`vec3 img(vec2 p,vec2 u){float g=fbm(p*vec2(90.,60.))*.5+fbm(p*vec2(8.,260.))*.5;return mix(vec3(.955)-.035*(g-.5),vec3(.055)+.022*(g-.5),D);}`, dark), r = seed(12);
    const [s, sx] = cv(); sx.filter = 'blur(9px)'; sx.fillStyle = '#000'; sx.save(); sx.transform(1, .34, -.24, 1, 250, -120); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) sx.fillRect(110 + i * 225, 60 + j * 300, 205, 280); sx.restore(); sx.globalCompositeOperation = 'destination-out';
    const leaf = (X, Y, a, L) => { for (let i = 0; i < 15; i++) { const t = i / 15, px = X + Math.cos(a) * L * t, py = Y + Math.sin(a) * L * t + L * .22 * t * t; for (const q of [-1, 1]) { sx.save(); sx.translate(px, py); sx.rotate(a + q * (.95 - .5 * t)); const l = L * .42 * Math.sin(Math.PI * (t * .8 + .18)); sx.beginPath(); sx.moveTo(0, 0); sx.quadraticCurveTo(l * .5, -11, l, 0); sx.quadraticCurveTo(l * .5, 11, 0, 0); sx.fill(); sx.restore(); } } }; leaf(820, 420, 2.7, 460); leaf(840, 800, 2.95, 470); leaf(800, 1180, 3.3, 420); leaf(90, 1130, -.8, 300);
    if (dark) { sx.globalCompositeOperation = 'source-in'; sx.filter = 'none'; sx.fillStyle = '#fff'; sx.fillRect(0, 0, W, H); x.globalAlpha = .1; x.drawImage(s, 0, 0); } else { const [t, tx] = cv(); tx.fillStyle = '#23211e'; tx.fillRect(0, 0, W, H); tx.globalCompositeOperation = 'destination-out'; tx.drawImage(s, 0, 0); x.globalAlpha = .075; x.drawImage(t, 0, 0); } x.globalAlpha = 1; return k;
  },
  // Paysage 16-bit en vrais pixels (195 × 423, agrandi 4 fois)
  retro() {
    const w = 195, h = 423, [c, x] = cv(w, h), r = seed(64), B = [[0, 0], [1, 1], [0, 1], [1, 0]], bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], P = ['#120a2a', '#1b1035', '#2a1750', '#42206e', '#6b2a86', '#a03a8e', '#d8558c'];
    const px = (X, Y, W2, H2, f) => { x.fillStyle = f; x.fillRect(X | 0, Y | 0, W2 | 0, H2 | 0); };
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const v = Math.min(5.99, Math.max(0, (y / 300) * 6)), i = v | 0; px(X, y, 1, 1, P[i + ((v - i) * 16 > bay[(y % 4) * 4 + X % 4] ? 1 : 0)]); }
    for (let i = 0; i < 80; i++) { const X = r() * w, y = r() * 220, b = r(); px(X, y, 1, 1, b < .5 ? '#fff' : '#9fb8ff'); if (b < .12) { px(X - 1, y, 3, 1, '#fff'); px(X, y - 1, 1, 3, '#fff'); } }
    const disc = (cx, cy, R, f) => { for (let y = -R; y <= R; y++) for (let X = -R; X <= R; X++) if (X * X + y * y <= R * R + R * .6) { const col = f(X, y); if (col) px(cx + X, cy + y, 1, 1, col); } };
    disc(148, 72, 21, (X, y) => { const l = (X + y) / 21; return l < -.5 ? '#fff6d0' : l < .55 ? '#ffe58a' : '#e8b85a'; }); for (const [a, b, q] of [[140, 66, 4], [155, 80, 5], [149, 60, 2]]) disc(a, b, q, () => '#e0b45c');
    const cloud = (X, Y, s) => { for (const [dx, dy, q] of [[0, 0, 5], [7, -3, 7], [16, -1, 6], [23, 1, 4]]) disc(X + dx * s, Y + dy * s, q * s | 0, (a, b) => b > q * s * .35 ? '#8a3f92' : b < -q * s * .3 ? '#ffb3cf' : '#d76aa6'); px(X - 5 * s, Y + 4 * s, 34 * s, 3, '#8a3f92'); }; cloud(16, 118, 1); cloud(108, 150, 1.3); cloud(48, 190, .8);
    const mt = (sd, y0, amp, a, b, st) => { const q = seed(sd); let y = y0; const t = []; for (let X = 0; X < w; X += st) { y += (q() - .5) * amp; y = Math.max(y0 - amp * 2.4, Math.min(y0 + amp, y)); for (let k = 0; k < st; k++) t.push(y | 0); } t.forEach((Y, X) => { px(X, Y, 1, h, a); for (let j = 0; j < 40; j++) if (((X * 7 + j * 5) % 11) < 4 - j / 9) px(X, Y + j, 1, 1, b); }); };
    mt(5, 262, 20, '#4a1f78', '#6e2f9a', 3); mt(8, 300, 14, '#2f1660', '#45208a', 2);
    // château
    const K = '#1c0f42'; px(40, 262, 34, 74, K); for (const X of [34, 52, 72]) { px(X, 246 - (X === 52 ? 14 : 0), 12, X === 52 ? 104 : 90, K); for (let i = 0; i < 3; i++) px(X - 1 + i * 5, 243 - (X === 52 ? 14 : 0), 3, 4, K); px(X + 5, 256 - (X === 52 ? 14 : 0), 2, 4, '#ffd60a'); } px(57, 216, 1, 16, K); px(58, 217, 7, 4, '#ff4db8'); px(54, 322, 8, 14, '#3a2470'); px(56, 324, 4, 12, '#0e0726');
    // sol en blocs
    for (let X = 0; X < w; X += 13) { const y = 336; px(X, y, 13, 90, '#5a2c7a'); px(X, y, 13, 3, '#5cff9d'); px(X, y + 3, 13, 2, '#2fbf78'); for (let k = 0; k < 7; k++) { const Y = y + 6 + k * 13, o = k % 2 * 6; px(X, Y, 13, 1, '#371850'); px((X + o) % w, Y, 1, 13, '#371850'); px((X + o + 1) % w, Y + 1, 11, 1, '#7c43a2'); } }
    // cristaux et plateforme
    px(98, 300, 42, 5, '#7c43a2'); px(98, 299, 42, 2, '#5cff9d'); px(102, 305, 34, 3, '#371850'); for (const X of [106, 118, 130]) for (let y = -5; y <= 5; y++) { const q = 5 - Math.abs(y); px(X - q / 1.6, 286 + y, Math.max(1, q * 1.25), 1, y < -1 ? '#b8f6ff' : y < 2 ? '#5ce1ff' : '#2a8fd0'); }
    // haltère en pixels posé sur le sol
    const D = (X, Y) => { px(X, Y + 4, 30, 3, '#c9d2ff'); for (const [a, b, e, f] of [[2, 0, 4, 11], [7, -2, 4, 15], [19, -2, 4, 15], [24, 0, 4, 11]]) { px(X + a, Y + b, e, f, '#ff4db8'); px(X + a, Y + b, 1, f, '#ff9fdc'); px(X + a + e - 1, Y + b, 1, f, '#a02a7a'); } }; D(140, 323);
    const [k, y] = cv(); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, W, 1692); return k;
  },
  // Nébuleuse, planète à anneau
  cosmos() {
    const [k, x] = shade(`
      float st(vec2 p,float s,float th){vec2 g=floor(p*s),f=fract(p*s)-.5;float h=h1(g);if(h<th)return 0.;vec2 o=(vec2(h1(g+3.),h1(g+7.))-.5)*.7;float d=length(f-o);return smoothstep(.10*h1(g+11.)+.03,0.,d)*(.4+.6*h1(g+5.));}
      vec3 img(vec2 p,vec2 u){vec2 q=p*1.7;float a=fbm(q+vec2(fbm(q*1.3+4.),fbm(q*1.1+9.))*1.6);float b=fbm(q*1.4+7.+a*1.8);float band=smoothstep(.75,.0,abs(p.x*.75+p.y*.62-1.05));
        vec3 c=vec3(.012,.010,.05);c+=vec3(.34,.16,.72)*pow(a,2.2)*2.0*band;c+=vec3(.08,.42,.72)*pow(b,3.)*2.1*band;c+=vec3(.95,.30,.62)*pow(a*b,2.)*4.4*band*band;c*=1.-.55*smoothstep(.42,.72,fbm(q*2.3+21.));
        float s=st(p,60.,.86)+st(p+3.,34.,.9)*1.1+st(p+9.,16.,.93)*.9;return c+s*mix(vec3(.8,.86,1.),vec3(1.,.86,.93),h1(floor(p*34.)));}`), r = seed(5);
    for (const [X, Y, R] of [[120, 560, 26], [640, 980, 20], [250, 1290, 17], [420, 150, 15]]) { glow(x, X, Y, R * 1.6, 'rgba(190,190,255,.7)'); x.strokeStyle = 'rgba(235,235,255,.75)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(X - R, Y); x.lineTo(X + R, Y); x.moveTo(X, Y - R); x.lineTo(X, Y + R); x.stroke(); }
    // planète
    const PX = 610, PY = 330, R = 112, ring = f => { x.save(); x.translate(PX, PY); x.rotate(-.38); x.scale(1, .27); x.beginPath(); x.rect(-400, f ? 0 : -900, 800, 900); x.clip(); for (let q = 142; q < 212; q += 1.4) { const v = .5 + .5 * Math.sin(q * .55) * Math.sin(q * .19 + 1); x.strokeStyle = `rgba(${190 + 40 * v},${176 + 40 * v},255,${(q > 180 && q < 186 ? .05 : .22 + .5 * v)})`; x.lineWidth = 1.6; x.beginPath(); x.arc(0, 0, q, 0, 7); x.stroke(); } x.restore(); };
    glow(x, PX, PY, 260, 'rgba(120,100,255,.4)'); ring(false); x.save(); x.beginPath(); x.arc(PX, PY, R, 0, 7); x.clip(); x.translate(PX, PY); x.rotate(-.38); for (let y = -R; y < R; y += 1) { const v = .5 + .5 * Math.sin(y * .09 + Math.sin(y * .23) * 1.4); x.fillStyle = `rgb(${120 + 70 * v},${92 + 66 * v},${205 + 40 * v})`; x.fillRect(-R, y, 2 * R, 1.6); } x.rotate(.38); const g = x.createRadialGradient(-46, -52, 8, -8, -8, R * 1.28); [[0, 'rgba(255,240,255,.55)'], [.35, 'rgba(0,0,20,0)'], [.8, 'rgba(4,2,24,.78)'], [1, 'rgba(4,2,24,.95)']].forEach(s => g.addColorStop(...s)); x.fillStyle = g; x.fillRect(-R, -R, 2 * R, 2 * R); x.restore(); ring(true);
    // petite lune en bas
    glow(x, 130, 1260, 90, 'rgba(120,220,255,.3)'); const m = x.createRadialGradient(112, 1240, 4, 130, 1260, 46); [[0, '#dff6ff'], [.5, '#5c93c4'], [1, '#0b1838']].forEach(s => m.addColorStop(...s)); x.fillStyle = m; x.beginPath(); x.arc(130, 1260, 44, 0, 7); x.fill(); return k;
  },
  // Estampe : soleil vermillon, montagnes à l'encre, pin, grues, vagues
  zen(dark) {
    const [k, x] = shade(`vec3 img(vec2 p,vec2 u){float g=fbm(p*vec2(16.,5.))*.6+fbm(p*70.)*.4;float f=smoothstep(.72,.74,n2(p*vec2(60.,8.)+n2(p*9.)*3.))*.5;return mix(vec3(.957,.932,.882)+.05*(g-.5)+f*.012,vec3(.075,.066,.054)+.03*(g-.5)+f*.012,D);}`, dark), r = seed(23), ink = dark ? [226, 216, 196] : [38, 34, 30], C = a => `rgba(${ink},${a})`;
    const sg = x.createLinearGradient(0, 230, 0, 640); sg.addColorStop(0, dark ? '#c23a2d' : '#d8392c'); sg.addColorStop(1, dark ? 'rgba(194,58,45,.15)' : 'rgba(226,90,66,.28)'); x.fillStyle = sg; x.beginPath(); x.arc(560, 430, 196, 0, 7); x.fill();
    // lavis : chaque montagne = crête nette, base qui se fond
    const wash = (p, y, a, h) => { const [m, mx] = cv(); const g = mx.createLinearGradient(0, y - h, 0, y + 170); g.addColorStop(0, C(a)); g.addColorStop(.55, C(a * .45)); g.addColorStop(1, C(0)); fillR(mx, p, g); x.drawImage(m, 0, 0); };
    wash(ridge(seed(41), 760, 260, .5), 760, .2, 260); wash(ridge(seed(17), 900, 210, .52), 900, .32, 210); wash(ridge(seed(29), 1050, 150, .55), 1050, .5, 150);
    for (let i = 0; i < 22; i++) { x.save(); x.translate(r() * W, 830 + r() * 260); x.scale(4, .45); glow(x, 0, 0, 50 + r() * 40, dark ? 'rgba(20,17,14,.5)' : 'rgba(246,240,228,.75)'); x.restore(); }
    // branche de pin
    const tuft = (X, Y, s) => { for (let i = 0; i < 46; i++) { const a = -Math.PI * r(), l = s * (26 + r() * 20); x.strokeStyle = C(.35 + r() * .4); x.lineWidth = 1.4; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l * 1.25, Y + Math.sin(a) * l * .7); x.stroke(); } };
    const limb = (p, w0) => { for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], [c, d] = p[i + 1]; for (let j = 0; j < 14; j++) { x.strokeStyle = C(.12 + r() * .14); x.lineWidth = w0 * (1 - i / p.length) * (.5 + r() * .6); x.lineCap = 'round'; x.beginPath(); x.moveTo(a + (r() - .5) * 5, b + (r() - .5) * 5); x.quadraticCurveTo((a + c) / 2 + (r() - .5) * 12, (b + d) / 2 + (r() - .5) * 12, c, d); x.stroke(); } } };
    limb([[810, 170], [700, 205], [620, 182], [530, 222], [450, 208]], 20); limb([[700, 205], [660, 262], [590, 286]], 10); for (const [X, Y, s] of [[450, 206, 1], [505, 212, .9], [560, 198, 1], [620, 178, 1.1], [690, 196, 1.1], [760, 176, 1.2], [590, 284, .95], [645, 268, .85]]) tuft(X, Y, s);
    const crane = (X, Y, s) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = C(.78); x.beginPath(); x.moveTo(-60, -2); x.quadraticCurveTo(-34, -26, -8, -6); x.quadraticCurveTo(8, -40, 44, -44); x.quadraticCurveTo(22, -22, 14, -2); x.quadraticCurveTo(34, -2, 58, -10); x.quadraticCurveTo(40, 6, 12, 8); x.quadraticCurveTo(-6, 12, -22, 4); x.quadraticCurveTo(-40, -4, -60, -2); x.fill(); x.restore(); }; crane(330, 640, .8); crane(250, 700, .55); crane(420, 720, .45);
    // vagues seigaiha en dégradé, en bas
    for (let y = 1300, j = 0; y < H + 60; y += 32, j++) for (let X = -64 + (j % 2) * 64; X < W + 128; X += 128) { const f = Math.min(1, (y - 1280) / 330); x.fillStyle = dark ? '#14110e' : '#f4ede0'; x.globalAlpha = f; x.beginPath(); x.arc(X, y + 64, 64, Math.PI, 0); x.fill(); x.globalAlpha = 1; for (let q = 64, i = 0; q > 8; q -= 14, i++) { x.strokeStyle = C((.12 + .32 * f) * f); x.lineWidth = i ? 2 : 3; x.beginPath(); x.arc(X, y + 64, q, Math.PI, 0); x.stroke(); } } return k;
  },
  // Banquise : aurore, iceberg à facettes, reflet
  glace(dark) {
    const [k, x] = shade(`vec3 img(vec2 p,vec2 u){vec3 a=mix(vec3(.80,.91,.98),vec3(.012,.055,.10),D),b=mix(vec3(.93,.975,1.),vec3(.03,.16,.24),D);vec3 c=mix(a,b,smoothstep(0.,.68,u.y));
      for(int i=0;i<3;i++){float f=float(i);float y=.20+f*.13+.09*sin(p.x*3.1+f*2.)+.10*(fbm(vec2(p.x*2.4+f*7.,f))-.5);float d=u.y-y*.8;float v=exp(-max(d,0.)*mix(9.,7.,D))*smoothstep(-.03,.02,d)*(.45+.55*n2(vec2(p.x*26.+f*9.,1.)));c+=v*mix(vec3(-.05,.012,.012),mix(vec3(.04,.62,.46),vec3(.30,.32,.85),f*.5)*.62,D);}return c;}`, dark), r = seed(8), hz = 1180;
    for (let i = 0; i < (dark ? 120 : 0); i++) { x.fillStyle = `rgba(255,255,255,${.2 + r() * .6})`; x.beginPath(); x.arc(r() * W, r() * 800, .6 + r() * 1.1, 0, 7); x.fill(); }
    const L = (h, l, s = 60) => `hsl(${h} ${s}% ${l}%)`, facet = (pts, h, l, s) => { x.fillStyle = L(h, l, s); x.strokeStyle = x.fillStyle; x.lineWidth = 1; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.fill(); x.stroke(); };
    // iceberg = éventail de facettes du sommet vers la ligne d'eau
    const berg = (cx, w, h, n, sd, base) => { const q = seed(sd), top = [[cx - w * .05, hz - h], [cx - w * .05, hz - h]], mid = [], bot = []; for (let i = 0; i <= n; i++) { const t = i / n, X = cx - w / 2 + w * t; bot.push([X, hz]); mid.push([cx + (X - cx) * (.66 + q() * .12), hz - h * (.30 + .34 * (1 - Math.abs(t - .47) * 2) + q() * .1)]); } for (let i = 0; i < n; i++) { const lit = i / n, sh = v => base + (dark ? 26 : 13) * (.62 - lit) + (q() - .5) * (dark ? 12 : 7) + v; facet([mid[i], mid[i + 1], bot[i + 1], bot[i]], 203, sh(-5), 58); facet([mid[i], mid[i + 1], bot[i]], 200, sh(-1), 62); const T0 = i < n / 2 ? top[0] : top[1]; facet([T0, mid[i], mid[i + 1]], 198, sh(6), 66); } };
    const [o, ox] = cv(); ox.drawImage(k, 0, 0); berg(150, 330, 190, 6, 4, dark ? 24 : 82); berg(690, 300, 150, 5, 9, dark ? 22 : 83); berg(470, 520, 430, 9, 21, dark ? 38 : 80);
    x.fillStyle = lin(x, hz - 120, hz, [[0, 'rgba(255,255,255,0)'], [1, dark ? 'rgba(120,210,240,.16)' : 'rgba(255,255,255,.6)']]); x.fillRect(0, hz - 120, W, 120);
    // reflet dans l'eau, ondulé
    const [f, fx] = cv(); fx.drawImage(k, 0, 0); for (let y = 0; y < H - hz; y++) { const dx = Math.sin(y * .22 + Math.sin(y * .05) * 3) * (1 + y * .022); x.drawImage(f, 0, Math.max(0, hz - 1 - y * 1.05), W, 1, dx, hz + y, W, 1.4); } x.fillStyle = lin(x, hz, H, dark ? [[0, 'rgba(3,26,42,.35)'], [1, 'rgba(2,12,20,.94)']] : [[0, 'rgba(178,222,244,.3)'], [1, 'rgba(206,234,248,.95)']]); x.fillRect(0, hz, W, H - hz); x.fillStyle = dark ? 'rgba(150,225,250,.5)' : 'rgba(255,255,255,.9)'; x.fillRect(0, hz - 1, W, 2);
    for (let i = 0; i < 90; i++) { const R = 1 + r() * 3.4; glow(x, r() * W, r() * H, R * 2, dark ? 'rgba(220,245,255,.8)' : 'rgba(255,255,255,1)', .3 + r() * .6); } return k;
  },
  // Marbre noir veiné d'or, éventails Art déco en relief
  luxe() {
    const [k, x] = shade(`
      float vein(vec2 p,float w){float f=fbm(p+vec2(fbm(p*1.4+2.),fbm(p*1.7+8.))*1.5);return smoothstep(w,0.,abs(f-.5));}
      vec3 img(vec2 p,vec2 u){float c=fbm(p*3.+fbm(p*5.));vec3 m=vec3(.030,.027,.023)+vec3(.050,.045,.038)*c*c;float a=vein(p*1.25+4.,.012),b=vein(p*2.6+13.,.010)*.3,h=vein(p*1.25+4.,.085);float sp=.45+.75*n2(p*7.);
        m+=h*vec3(.055,.040,.012);m+=(a+b)*sp*mix(vec3(.42,.30,.09),vec3(.78,.64,.34),n2(p*34.));return m;}`);
    const gold = (a, b) => { const g = x.createLinearGradient(...a, ...b);[[0, '#8a6518'], [.25, '#f9e7a4'], [.45, '#c99a2e'], [.62, '#fff2c0'], [.8, '#b98a26'], [1, '#6d4e12']].forEach(s => g.addColorStop(...s)); return g; };
    const fan = (X, Y, R, a0, a1, n) => { x.save(); x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 8; x.shadowOffsetY = 4; x.strokeStyle = gold([X - R, Y - R], [X + R, Y + R * .4]); for (const [q, w] of [[1, 5], [.955, 1.6], [.74, 3.4], [.70, 1.4], [.46, 3], [.2, 3.4]]) { x.lineWidth = w; x.beginPath(); x.arc(X, Y, R * q, a0, a1); x.stroke(); } for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; x.lineWidth = i % 2 ? 1.4 : 3; const r0 = i % 2 ? .46 : .2, r1 = i % 2 ? .955 : 1; x.beginPath(); x.moveTo(X + Math.cos(a) * R * r0, Y + Math.sin(a) * R * r0); x.lineTo(X + Math.cos(a) * R * r1, Y + Math.sin(a) * R * r1); x.stroke(); } x.fillStyle = gold([X - R, Y - R], [X + R, Y]); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + .5) / n; x.beginPath(); x.arc(X + Math.cos(a) * R * .85, Y + Math.sin(a) * R * .85, R * .018, 0, 7); x.fill(); } x.restore(); };
    glow(x, 780, 120, 620, 'rgba(212,175,55,.16)'); fan(780, 96, 430, Math.PI * .5, Math.PI, 12); glow(x, 390, 1690, 640, 'rgba(212,175,55,.14)'); fan(390, 1600, 330, Math.PI, Math.PI * 2, 18); fan(0, 1600, 200, -Math.PI / 2, 0, 8); fan(780, 1600, 200, Math.PI, Math.PI * 1.5, 8); return k;
  },
  // Iris (2.6) : grande fleur en gros plan, pétales de verre dépoli superposés, lavande sur encre (sombre) ou sur papier crème (clair)
  iris(dark) {
    const [k, x] = cv(), r = seed(41), CX = 560, CY = 1010;
    x.fillStyle = dark ? lin(x, 0, H, [[0, '#0e0d10'], [1, '#100e14']]) : lin(x, 0, H, [[0, '#f7f5f1'], [1, '#f3eff4']]); x.fillRect(0, 0, W, H);
    glow(x, CX, CY, 1100, dark ? 'rgba(120,96,220,.30)' : 'rgba(185,164,255,.5)');
    const P = dark ? [['#15121f', '#4b3d86', '#cdbcff'], ['#17141f', '#5b4b9c', '#e3d8ff'], ['#14111c', '#3c3270', '#b39dff']] : [['#faf7ff', '#dccfff', '#b39bf8'], ['#ffffff', '#e8dfff', '#c3b0ff'], ['#f8f4ff', '#d4c6ff', '#aa92f2']];
    // un pétale : pointe au cœur, large et arrondi au bout, dégradé d'un bord à l'autre, liseré de lumière, nervures
    const petal = (ang, L, B, c, bend) => {
      x.save(); x.translate(CX, CY); x.rotate(ang);
      const path = new Path2D(); path.moveTo(0, 0); path.bezierCurveTo(-B * .75, -L * .22, -B * 1.05 + bend, -L * .86, bend * .9, -L); path.bezierCurveTo(B * 1.05 + bend, -L * .9, B * .7, -L * .25, 0, 0);
      x.save(); x.shadowColor = dark ? 'rgba(0,0,0,.75)' : 'rgba(96,70,180,.28)'; x.shadowBlur = 70; x.shadowOffsetX = -18; x.shadowOffsetY = 24;
      const g = x.createLinearGradient(-B, -L * .5, B, -L * .62); g.addColorStop(0, c[0]); g.addColorStop(.58, c[1]); g.addColorStop(.93, c[2]); g.addColorStop(1, c[2]); x.fillStyle = g; x.globalAlpha = dark ? .93 : .9; x.fill(path); x.restore();
      x.save(); x.clip(path);
      const s = x.createLinearGradient(0, 0, 0, -L); s.addColorStop(0, dark ? 'rgba(8,6,14,.85)' : 'rgba(122,92,210,.38)'); s.addColorStop(.42, dark ? 'rgba(0,0,0,0)' : 'rgba(210,194,255,0)'); s.addColorStop(1, dark ? 'rgba(255,250,255,.10)' : 'rgba(255,255,255,.5)'); x.fillStyle = s; x.fillRect(-B * 2, -L * 1.1, B * 4, L * 1.2);
      for (let i = -9; i <= 9; i++) { const q = i / 9; x.strokeStyle = dark ? `rgba(236,228,255,${.05 + .04 * (q > 0)})` : `rgba(120,92,214,${.07})`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(q * B * .5, -L * .3, q * B * .86 + bend * .6, -L * .72, q * B * .52 + bend, -L * 1.02); x.stroke(); }
      x.restore();
      x.save(); x.shadowColor = dark ? 'rgba(206,190,255,.8)' : 'rgba(255,255,255,1)'; x.shadowBlur = 16; x.strokeStyle = dark ? 'rgba(236,228,255,.38)' : 'rgba(255,255,255,.95)'; x.lineWidth = 2; x.stroke(path); x.restore(); x.restore();
    };
    const A = [[-2.5, 900, 330, 0, 40], [2.35, 900, 340, 2, -40], [-1.72, 820, 300, 1, 30], [1.5, 760, 300, 0, -30], [-1.02, 980, 320, 2, 60], [.86, 900, 320, 1, -40], [3.05, 860, 330, 1, 20], [-.42, 1100, 330, 0, 50], [.24, 1060, 320, 2, -40]];
    A.forEach(([a, L, B, c, b]) => petal(a, L, B, P[c], b));
    [[-2.1, 430, 150, 1, 30], [1.9, 430, 150, 0, -30], [-.8, 470, 160, 2, 30], [.62, 460, 150, 1, -24], [-.08, 500, 150, 0, 10]].forEach(([a, L, B, c, b]) => petal(a, L, B, P[c], b));
    glow(x, CX, CY, 210, dark ? 'rgba(244,236,255,.34)' : 'rgba(255,255,255,.9)'); glow(x, CX, CY, 90, dark ? 'rgba(212,240,110,.5)' : 'rgba(214,236,110,.75)');
    for (let i = 0; i < 46; i++) { const a = r() * 7, R = 10 + r() * 74; glow(x, CX + Math.cos(a) * R, CY + Math.sin(a) * R, 4 + r() * 7, dark ? 'rgba(226,246,150,.95)' : 'rgba(176,206,60,.85)', .35 + r() * .6); }
    return k;
  },
};
