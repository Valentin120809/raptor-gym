# v1.54 : décors d'avatar en pixel art dessinés par code (212 × 112, agrandis sans lissage dans l'appli).
# Lancer depuis la racine : python3 dev/bg_gen.py  → img/av/bg_*.png
import random, math
from PIL import Image, ImageDraw
W, H = 212, 112
B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
def hx(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
def grad(im, y0, y1, cols, x0=0, x1=W):
    # dégradé vertical en bandes avec tramage ordonné entre les couleurs (aspect pixel art)
    px = im.load(); cols = [hx(c) for c in cols]; n = len(cols) - 1
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1) * n; i = min(int(t), n - 1); f = t - i
        for x in range(x0, x1):
            px[x, y] = cols[i + 1] if f * 16 > B4[y % 4][x % 4] + .5 else cols[i]
def ridge(rng, y, amp, rough, n=W):
    pts = [y + rng.uniform(-amp, amp) for _ in range(9)]
    out = []
    for x in range(n + 1):
        t = x / n * 8; i = min(int(t), 7); f = t - i; f = f * f * (3 - 2 * f)
        out.append(pts[i] * (1 - f) + pts[i + 1] * f + rng.uniform(-rough, rough))
    return out
def fill_ridge(d, r, col, bottom=H):
    for x in range(W): d.line([(x, int(r[x])), (x, bottom)], fill=hx(col))
def peaks(d, rng, base, n, hmin, hmax, col, snow=None, wmin=26, wmax=50):
    for _ in range(n):
        cx = rng.randint(-10, W + 10); h = rng.randint(hmin, hmax); w = rng.randint(wmin, wmax)
        top = base - h
        d.polygon([(cx - w, base), (cx, top), (cx + w, base)], fill=hx(col))
        if snow:
            s = h // 3
            pts = [(cx - w * s // h, top + s), (cx, top), (cx + w * s // h, top + s)]
            zig = [(cx + w * s // h - k * 3, top + s + (2 if k % 2 else -1)) for k in range(0, 2 * w * s // h // 3 + 1)]
            d.polygon(pts + zig, fill=hx(snow))
def pine(d, x, yb, h, col, col2=None):
    w = max(3, h // 3)
    for k in range(3):
        y = yb - h + k * h // 4
        d.polygon([(x - w + (2 - k), y + h // 3 + 2), (x, y), (x + w - (2 - k), y + h // 3 + 2)], fill=hx(col))
        if col2: d.line([(x, y + 1), (x + w - 2 - (2 - k), y + h // 3 + 1)], fill=hx(col2))
    d.rectangle([x - 1, yb - 2, x, yb], fill=hx('#3B2A20'))
def stars(im, rng, n, ymax, cols=('#FFFFFF', '#CFD8FF', '#FFF2B0')):
    px = im.load()
    for _ in range(n):
        x, y = rng.randrange(W), rng.randrange(ymax); c = hx(rng.choice(cols)); px[x, y] = c
        if rng.random() < .08:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if 0 <= x + dx < W and 0 <= y + dy < H: px[x + dx, y + dy] = tuple(v * 2 // 3 for v in c)
def disc(d, cx, cy, r, col):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hx(col))
def save(im, name): im.save(f'img/av/{name}.png')

def mountain():
    rng = random.Random(4); im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    grad(im, 0, 76, ['#2B2A6B', '#5B3F8C', '#B55A9A', '#F08AA0', '#FFC7A8'])
    disc(d, 150, 50, 13, '#FFE3B0'); disc(d, 150, 50, 10, '#FFF4D6')
    for y in (18, 26): d.line([(20, y), (60, y)], fill=hx('#7A5AA8')); d.line([(30, y + 2), (70, y + 2)], fill=hx('#9A64A8'))
    peaks(d, rng, 66, 5, 30, 46, '#4A3F7A', '#E8E4FF'); peaks(d, rng, 70, 6, 18, 30, '#352E5E', '#C9C4F0')
    fill_ridge(d, ridge(rng, 70, 3, .4), '#24304A')
    for x in range(-4, W + 8, 7): pine(d, x + rng.randint(-2, 2), 74 + rng.randint(-1, 2), rng.randint(12, 18), '#1B3A3A', '#2A5450')
    grad(im, 74, H, ['#3E6B4A', '#2F5A3C', '#24472F'])
    for _ in range(70): x, y = rng.randrange(W), rng.randrange(76, H); im.putpixel((x, y), hx(rng.choice(['#56865A', '#1E3D28'])))
    for k in range(6):
        cx, cy = 60 + k * 18 + rng.randint(-3, 3), 100 - k * 3 + rng.randint(-1, 1)
        d.ellipse([cx - 5 + k // 2, cy - 2, cx + 5 - k // 2, cy + 2], fill=hx('#8C8A80')); d.line([(cx - 3, cy - 2), (cx + 3, cy - 2)], fill=hx('#B0AEA4'))
    for fx in (24, 176, 190): d.point([(fx, 96), (fx + 4, 102)], fill=hx('#FF8AB8')); d.point([(fx + 2, 99)], fill=hx('#FFE08A'))
    save(im, 'bg_mountain')

def aurora():
    rng = random.Random(7); im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    grad(im, 0, 80, ['#050B1E', '#0B1838', '#14305A', '#1C4A6E'])
    stars(im, rng, 110, 70)
    px = im.load()
    for band, (c1, c2, y0, amp, ph) in enumerate([('#3DFFB0', '#1FA37A', 18, 7, 0), ('#9B7BFF', '#5A44C8', 30, 6, 2), ('#5CFFD0', '#2BB894', 40, 5, 4)]):
        for x in range(W):
            yc = y0 + amp * math.sin(x / 23 + ph) + 3 * math.sin(x / 7 + ph * 2)
            hgt = 10 + 5 * math.sin(x / 13 + ph)
            for k in range(int(hgt)):
                y = int(yc + k)
                if 0 <= y < 80 and (k < hgt * .35 or B4[y % 4][x % 4] < 16 * (1 - k / hgt)):
                    base = px[x, y]; c = hx(c1 if k < hgt * .4 else c2); m = .75 if k < hgt * .4 else .5
                    px[x, y] = tuple(int(a * (1 - m) + b * m) for a, b in zip(base, c))
    fill_ridge(d, ridge(rng, 70, 6, .5), '#9FB8D8'); fill_ridge(d, ridge(rng, 76, 4, .4), '#C9DCF0')
    for x in range(-4, W + 8, 9): pine(d, x + rng.randint(-3, 3), 80 + rng.randint(-2, 2), rng.randint(14, 22), '#0E2A30', '#E8F4FF')
    grad(im, 80, H, ['#E8F2FF', '#D2E4F8', '#BCD2EE'])
    d.pieslice([150, 70, 186, 98], 180, 360, fill=hx('#F4FAFF')); d.arc([150, 70, 186, 98], 180, 360, fill=hx('#A9C4E2'))
    for k in range(3): d.line([(152 + k * 0, 84 - k * 5), (184, 84 - k * 5)], fill=hx('#B9D0EA'))
    d.pieslice([162, 78, 174, 92], 180, 360, fill=hx('#5A6E8A'))
    for _ in range(40): x, y = rng.randrange(W), rng.randrange(82, H); px[x, y] = hx('#FFFFFF')
    save(im, 'bg_aurora')

def desert():
    rng = random.Random(3); im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    grad(im, 0, 78, ['#4FA8E0', '#7CC4EC', '#B8E2F2', '#F4EBC8'])
    disc(d, 40, 26, 12, '#FFF3B0'); disc(d, 40, 26, 9, '#FFFBE0')
    for cx, w in ((150, 26), (182, 18), (124, 14)):
        d.polygon([(cx - w, 70), (cx, 70 - w), (cx + w, 70)], fill=hx('#D9B26A')); d.polygon([(cx, 70 - w), (cx + w, 70), (cx, 70)], fill=hx('#B88E4A'))
    fill_ridge(d, ridge(rng, 70, 4, .3), '#E8C27A'); fill_ridge(d, ridge(rng, 80, 5, .3), '#E0B46A')
    grad(im, 84, H, ['#EBC77F', '#DDB06A', '#CF9F5A'])
    def cactus(x, yb, h):
        d.rectangle([x - 2, yb - h, x + 2, yb], fill=hx('#3E8A4A')); d.line([(x - 1, yb - h + 1), (x - 1, yb)], fill=hx('#5FB068'))
        d.rectangle([x - 7, yb - h * 2 // 3, x - 5, yb - h // 3], fill=hx('#3E8A4A')); d.rectangle([x - 7, yb - h // 3, x - 2, yb - h // 3 + 2], fill=hx('#3E8A4A'))
        d.rectangle([x + 5, yb - h * 3 // 4, x + 7, yb - h // 2], fill=hx('#3E8A4A')); d.rectangle([x + 2, yb - h // 2, x + 7, yb - h // 2 + 2], fill=hx('#3E8A4A'))
    cactus(18, 96, 24); cactus(196, 92, 18); cactus(98, 80, 10)
    for _ in range(90): x, y = rng.randrange(W), rng.randrange(84, H); im.putpixel((x, y), hx(rng.choice(['#F4D592', '#C29050'])))
    for x in range(0, W, 2): im.putpixel((x, 84 + int(2 * math.sin(x / 9))), hx('#F6DB9C'))
    save(im, 'bg_desert')

def city():
    rng = random.Random(9); im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    grad(im, 0, 80, ['#0A0820', '#1A1446', '#3A2468', '#6A3A86'])
    stars(im, rng, 50, 40); disc(d, 172, 20, 9, '#F4F0D8'); disc(d, 176, 17, 8, '#1A1446')
    x = -4
    while x < W:
        w = rng.randint(10, 22); h = rng.randint(18, 44); top = 78 - h
        d.rectangle([x, top, x + w, 80], fill=hx('#241C4A'))
        x += w + rng.randint(0, 2)
    x = -2
    while x < W:
        w = rng.randint(12, 26); h = rng.randint(14, 34); top = 82 - h
        d.rectangle([x, top, x + w, 84], fill=hx('#130F2E'))
        if rng.random() < .3: d.rectangle([x + w // 2, top - 6, x + w // 2, top], fill=hx('#130F2E')); im.putpixel((x + w // 2, top - 7), hx('#FF4D6D'))
        for wy in range(top + 3, 82, 4):
            for wx in range(x + 2, x + w - 1, 3):
                if rng.random() < .42: d.rectangle([wx, wy, wx, wy + 1], fill=hx(rng.choice(['#FFE08A', '#FFD060', '#8AE0FF'])))
        x += w + rng.randint(1, 3)
    grad(im, 84, H, ['#2A2A38', '#22222E', '#1A1A24'])
    d.rectangle([0, 84, W, 86], fill=hx('#4A4A5E'))
    for xx in range(0, W, 16): d.rectangle([xx, 86, xx + 1, 92], fill=hx('#4A4A5E'))
    d.line([(0, 92), (W, 92)], fill=hx('#4A4A5E'))
    for _ in range(50): xx, yy = rng.randrange(W), rng.randrange(94, H); im.putpixel((xx, yy), hx('#30303E'))
    d.rectangle([186, 70, 206, 84], fill=hx('#3A3A4C')); d.rectangle([184, 68, 208, 70], fill=hx('#55556A'))
    d.ellipse([12, 60, 30, 74], fill=hx('#C9C9D6')); d.rectangle([20, 74, 22, 84], fill=hx('#55556A'))
    save(im, 'bg_city')

def space():
    rng = random.Random(11); im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    grad(im, 0, 80, ['#02010A', '#070320', '#120838'])
    stars(im, rng, 160, 80)
    disc(d, 160, 30, 17, '#2B6FD6')
    for cx, cy, r in ((154, 24, 5), (166, 34, 6), (150, 38, 3)): disc(d, cx, cy, r, '#3FA85A')
    for k in range(-17, 18, 6): d.line([(143, 30 + k // 2), (177, 30 + k // 3)], fill=hx('#E8F0FF')) if abs(k) < 12 and k % 12 == 0 else None
    d.arc([143, 13, 177, 47], 120, 300, fill=hx('#9CC4FF'))
    d.pieslice([143, 13, 177, 47], 300, 120, fill=hx('#0F2A66'))
    disc(d, 40, 22, 4, '#C98AFF'); d.line([(32, 23), (48, 21)], fill=hx('#8A64C8'))
    fill_ridge(d, ridge(rng, 74, 5, .6), '#5A5A66')
    grad(im, 80, H, ['#8E8E98', '#7A7A86', '#686874'])
    fill_ridge(d, ridge(rng, 80, 2, .3), '#9A9AA4', 84)
    for _ in range(9):
        cx, cy, r = rng.randrange(W), rng.randrange(86, H - 4), rng.randint(3, 8)
        d.ellipse([cx - r, cy - r // 2, cx + r, cy + r // 2], fill=hx('#5E5E6A')); d.arc([cx - r, cy - r // 2, cx + r, cy + r // 2], 180, 360, fill=hx('#B4B4BE'))
    d.rectangle([24, 70, 25, 86], fill=hx('#C8C8D0')); d.rectangle([26, 70, 38, 77], fill=hx('#E24A4A')); d.rectangle([26, 72, 38, 73], fill=hx('#FFFFFF'))
    d.ellipse([176, 74, 204, 90], fill=hx('#D8DCE6')); d.rectangle([176, 82, 204, 90], fill=hx('#B8BCC8')); d.ellipse([184, 77, 192, 83], fill=hx('#5CC8F2'))
    save(im, 'bg_space')

def ocean():
    rng = random.Random(5); im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    grad(im, 0, 90, ['#5CD6E8', '#2AA8D0', '#1676B0', '#0E4E86'])
    px = im.load()
    for x0 in (30, 80, 130, 175):
        for y in range(0, 80):
            for x in range(x0 + y // 3, x0 + y // 3 + 8):
                if 0 <= x < W and B4[y % 4][x % 4] < 6 - y // 16: px[x, y] = tuple(min(255, v + 30) for v in px[x, y])
    for x in range(W): px[x, int(2 + math.sin(x / 6))] = hx('#C8F4FF')
    grad(im, 90, H, ['#E8D49A', '#D4BC80', '#C0A468'])
    fill_ridge(d, ridge(rng, 90, 2, .3), '#E8D49A')
    def weed(x, yb, h, c):
        for y in range(yb - h, yb): xx = x + int(2 * math.sin(y / 4 + x)); d.rectangle([xx, y, xx + 1, y], fill=hx(c))
    for x in range(4, W, 11): weed(x + rng.randint(-3, 3), 94, rng.randint(14, 34), rng.choice(['#2E9A5A', '#3DB86A', '#1F7A48']))
    for cx, col in ((40, '#FF6BA8'), (122, '#B57BFF'), (190, '#FF5C7A')):
        for k in range(5): d.rectangle([cx - 6 + k * 3, 96 - rng.randint(4, 12), cx - 5 + k * 3, 98], fill=hx(col))
        disc(d, cx, 98, 5, col)
    for _ in range(22): x, y = rng.randrange(W), rng.randrange(8, 88); r = rng.choice([1, 1, 2]); d.ellipse([x - r, y - r, x + r, y + r], outline=hx('#D8FAFF'))
    for fx, fy, c in ((60, 40, '#FFD60A'), (150, 56, '#FF6BA8'), (100, 24, '#7CFFD8')):
        d.ellipse([fx, fy, fx + 8, fy + 4], fill=hx(c)); d.polygon([(fx, fy + 2), (fx - 3, fy), (fx - 3, fy + 4)], fill=hx(c)); px[fx + 6, fy + 1] = (0, 0, 0)
    d.polygon([(166, 104), (172, 98), (178, 104), (172, 110)], fill=hx('#FF8AA8'))
    save(im, 'bg_ocean')

def sakura():
    rng = random.Random(8); im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    grad(im, 0, 78, ['#9FD0F0', '#C8E4F6', '#F6E0EC', '#FCEFF0'])
    d.polygon([(70, 72), (106, 30), (142, 72)], fill=hx('#7A8CB8')); d.polygon([(96, 42), (106, 30), (116, 42), (112, 40), (108, 44), (104, 40), (100, 44)], fill=hx('#FFFFFF'))
    disc(d, 176, 22, 9, '#E5483B')
    fill_ridge(d, ridge(rng, 72, 2, .3), '#9CC48A')
    grad(im, 76, H, ['#8FBF7C', '#7AAE6A', '#6A9C5C'])
    d.rectangle([60, 86, 152, H], fill=hx('#D8D0C0'))
    for y in range(86, H, 5): d.line([(60, y), (152, y)], fill=hx('#C4BAA8'))
    tr = '#D0342C'
    d.rectangle([80, 44, 84, 86], fill=hx(tr)); d.rectangle([128, 44, 132, 86], fill=hx(tr))
    d.rectangle([72, 40, 140, 43], fill=hx('#2A2020')); d.rectangle([74, 44, 138, 46], fill=hx(tr)); d.rectangle([76, 52, 136, 54], fill=hx(tr))
    def tree(x, yb, s):
        d.line([(x, yb), (x - 2, yb - s)], fill=hx('#5A3A30'), width=3); d.line([(x - 2, yb - s * 2 // 3), (x + s // 2, yb - s)], fill=hx('#5A3A30'), width=2)
        for _ in range(26):
            cx, cy, r = x + rng.randint(-s // 1, s // 1) // 1, yb - s + rng.randint(-s // 2, s // 4), rng.randint(3, 6)
            disc(d, cx, cy, r, rng.choice(['#F7B8CC', '#FFD0DE', '#F29AB6']))
    tree(22, 92, 26); tree(190, 90, 24)
    for _ in range(60): x, y = rng.randrange(W), rng.randrange(H); im.putpixel((x, y), hx(rng.choice(['#FFC0D4', '#F7A8C0'])))
    d.rectangle([160, 96, 172, 104], fill=hx('#8A8478')); d.rectangle([162, 90, 170, 96], fill=hx('#A49E90')); d.rectangle([158, 88, 174, 90], fill=hx('#6E685E'))
    save(im, 'bg_sakura')

for f in (mountain, aurora, desert, city, space, ocean, sakura): f()
print('ok')
