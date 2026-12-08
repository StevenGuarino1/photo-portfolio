import math, zlib, struct, base64, sys
R = 2500.0
N = 760; MPP = 5200.0 / N          # metres per pixel
def ss(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def angd(a, b):
    return (a - b + 180) % 360 - 180
# valleys: name, dir (deg from north, clockwise), depth m, width scale, meander amp deg, phase
VAL = [('forest', 2, 55, 1.45, 7, 0.4), ('farms', 168, 40, 1.75, 6, 2.1), ('lake', 266, 50, 1.75, 5, 4.0)]
RIDGES = [88, 217, 315]
def valley(r, th):
    t = r / R; best = (0, None, 0)
    for name, a0, D, ws, ma, ph in VAL:
        ac = a0 + ma * math.sin(2.6 * math.pi * t + ph) * ss(0.1, 0.4, t)
        d = r * math.radians(abs(angd(th, ac)))
        w = (80 + 430 * t) * ws
        prof = math.exp(-(d / w) ** 4)
        v = prof * ss(0.10, 0.50, t)
        if v > best[0]: best = (v, name, d)
    return best
def height(r, th):
    t = r / R
    h = -200 * t ** 1.7
    for name, a0, D, ws, ma, ph in VAL:
        ac = a0 + ma * math.sin(2.6 * math.pi * t + ph) * ss(0.1, 0.4, t)
        d = r * math.radians(abs(angd(th, ac))); w = (80 + 430 * t) * ws
        dep = D * math.exp(-(d / w) ** 4) * ss(0.10, 0.50, t)
        if name == 'lake': dep *= 1 - 0.7 * math.exp(-((t - 0.95) / 0.025) ** 2)   # rock dam at the lip
        h -= dep
    x, y = r * math.sin(math.radians(th)), r * math.cos(math.radians(th))
    return h + 4 * math.sin(x / 190) * math.cos(y / 230) + 2 * math.sin((x + y) / 120)
COL = dict(bg=(244, 241, 234), lip=(138, 143, 152), core=(61, 111, 232), lake=(75, 166, 220),
           stream=(60, 150, 215), forest=(46, 106, 59), flank=(58, 122, 70), park=(134, 196, 111),
           farms=(207, 214, 107), grow=(95, 175, 150), civic=(165, 138, 214),
           dense=(205, 160, 105), homes=(224, 191, 140), villas=(238, 214, 178), lane=(255, 255, 255))
img = [[COL['bg']] * N for _ in range(N)]
H = [[None] * N for _ in range(N)]
area = {}
c = N / 2
for j in range(N):
    for i in range(N):
        x, y = (i + 0.5 - c) * MPP, (c - j - 0.5) * MPP
        r = math.hypot(x, y)
        if r > R: continue
        th = math.degrees(math.atan2(x, y)) % 360
        t = r / R
        h = height(r, th); H[j][i] = h
        v, name, d = valley(r, th)
        if t > 0.985: z = 'lip'
        elif name == 'lake' and v > 0.55 and 0.56 < t < 0.935: z = 'lake'
        elif name and d < 16 and 0.17 < t < 0.985 and v > 0.4: z = 'stream'
        elif r < 460: z = 'core'
        elif v > 0.32:
            if name == 'forest': z = 'forest'
            elif name == 'farms': z = 'grow' if t < 0.4 else 'farms'
            else: z = 'park' if t > 0.42 else 'forest'
        elif v > 0.12: z = 'flank'
        elif r < 1150 and 12 < th < 75: z = 'civic'
        elif t < 0.48: z = 'dense'
        elif t < 0.8: z = 'homes'
        else: z = 'villas'
        area[z] = area.get(z, 0) + MPP * MPP / 1e6
        col = COL[z]
        if z == 'farms':   # terraces: contour every 5 m
            if int(-h // 5) != int(-height(r + 7, th) // 5): col = (160, 168, 70)
        img[j][i] = col
# contour lines every 20 m (skip water)
for j in range(1, N):
    for i in range(1, N):
        a, b, cc = H[j][i], H[j][i - 1], H[j - 1][i]
        if a is None or b is None or cc is None: continue
        if img[j][i] in (COL['lake'], COL['stream']): continue
        if int(-a // 20) != int(-b // 20) or int(-a // 20) != int(-cc // 20):
            p = img[j][i]; img[j][i] = tuple(int(q * 0.82) for q in p)
# ridge lanes (white) core -> tip, plus bike bridges across valleys
def to_px(r, th):
    return c + r * math.sin(math.radians(th)) / MPP, c - r * math.cos(math.radians(th)) / MPP
def dot(px, py, rad, col):
    for jj in range(int(py - rad), int(py + rad) + 1):
        for ii in range(int(px - rad), int(px + rad) + 1):
            if 0 <= ii < N and 0 <= jj < N and (ii - px) ** 2 + (jj - py) ** 2 <= rad * rad: img[jj][ii] = col
for a in RIDGES:
    for k in range(460, 2460, 4):
        px, py = to_px(k, a + (0 if a == 88 else 3 * math.sin(k / 300))); dot(px, py, 1.6, COL['lane'])
for name, a0, *_ in VAL:
    for t0 in (0.42, 0.68):
        rr = t0 * R
        for s in range(-int(0.55 * (80 + 430 * t0) * 1.3), int(0.55 * (80 + 430 * t0) * 1.3), 3):
            th = a0 + math.degrees(s / rr); px, py = to_px(rr, th); dot(px, py, 1.1, COL['lane'])
# PNG
raw = b''.join(b'\x00' + bytes(v for p in row for v in p) for row in img)
def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', N, N, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
for k in sorted(area): print(f'{k:7s} {area[k]:.2f} km2', file=sys.stderr)
# SVG
W, Hh = 1600, 980
ox, oy = 70, 150
def P(r, th):
    px, py = to_px(r, th); return ox + px, oy + py
def lab(x, y, t, s=14, f='#111', w='normal', a='middle'):
    return f'<text x="{x:.0f}" y="{y:.0f}" font-size="{s}" fill="{f}" font-weight="{w}" text-anchor="{a}">{t}</text>'
o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 {W} {Hh}" font-family="Georgia, serif">',
     f'<rect width="{W}" height="{Hh}" fill="#f4f1ea"/>',
     lab(30, 44, 'SKY CITY - LAND PLAN v1: the land decides what goes where', 26, '#111', 'bold', 'start'),
     lab(30, 72, 'Top view, 5 km across, north up, to scale. Thin lines = every 20 m of height. White = main lanes on the ridges + bike bridges.', 15, '#333', 'normal', 'start'),
     f'<image x="{ox}" y="{oy}" width="{N}" height="{N}" href="data:image/png;base64,{base64.b64encode(png).decode()}"/>']
for r, th, big in ((1250, 100, 0), (1250, 222, 0), (1050, 318, 1)):
    x, y = P(r, th); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{19 if big else 12}" fill="#111" stroke="#fff" stroke-width="{3 if big else 2}"/>')
for th in (75, 205, 330):
    x, y = P(1750, th); o.append(f'<rect x="{x-6:.0f}" y="{y-6:.0f}" width="12" height="12" fill="#333" stroke="#fff" stroke-width="1.5"/>')
x, y = P(2560, 88); o.append(f'<rect x="{x-8:.0f}" y="{y-8:.0f}" width="16" height="16" fill="#d33"/>')
x, y = P(2470, 266); o.append(f'<path d="M{x-14:.0f},{y-10:.0f} L{x-14:.0f},{y+10:.0f} L{x-34:.0f},{y:.0f}Z" fill="#4ba6dc"/>')
x, y = P(0, 0); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="9" fill="#bfe6ff" stroke="#fff" stroke-width="2"/>')
for r, th, t, f in ((0, 0, '', '#fff'), (260, 180, 'CROWN', '#fff'), (1750, 5, 'forest valley', '#fff'), (1500, 168, 'farm terraces', '#333'),
                    (800, 168, 'grow towers', '#fff'), (1500, 266, 'lake', '#fff'), (2150, 255, 'shore park', '#333'),
                    (720, 40, 'university + hospital', '#fff'), (2050, 92, 'east ridge', '#333'), (2050, 217, 'south-west ridge', '#333'),
                    (2050, 318, 'north-west ridge', '#333')):
    if t: x, y = P(r, th); o.append(lab(x, y + 5, t, 14, f, 'bold'))
x, y = P(2680, 88); o.append(lab(x + 10, y + 5, 'airlock', 13, '#d33', 'bold', 'start'))
x, y = P(2600, 266); o.append(lab(x - 58, y + 34, 'dam +', 13, '#2a7fb5', 'bold', 'start') + lab(x - 58, y + 50, 'waterfall', 13, '#2a7fb5', 'bold', 'start'))
# legend + reasons
lx = 940
leg = [('dense', 'city: dense near the crown'), ('homes', 'city: mid-rise'), ('villas', 'villas at the ridge tips (Earth view)'),
       ('civic', 'university + hospital'), ('core', 'office towers'), ('farms', 'farm terraces'), ('grow', 'grow towers'),
       ('forest', 'forest'), ('flank', 'wooded slopes (valley sides)'), ('park', 'park / meadow'), ('lake', 'lake + streams')]
for k, (z, t) in enumerate(leg):
    yy = 160 + k * 24; col = COL[z]
    o.append(f'<rect x="{lx}" y="{yy-12}" width="16" height="16" fill="rgb{col}"/>' + lab(lx + 26, yy + 1, t, 14, '#333', 'normal', 'start'))
yy = 160 + len(leg) * 24
for sym, t in (('<circle cx="{x}" cy="{y}" r="8" fill="#111" stroke="#fff" stroke-width="2"/>', 'cutout into the service deck (big one = Sky Well)'),
               ('<rect x="{x0}" y="{y0}" width="12" height="12" fill="#333"/>', 'freight lift + goods yard (one per ridge)'),
               ('<circle cx="{x}" cy="{y}" r="7" fill="#bfe6ff" stroke="#999"/>', 'springs: water pumped up, runs down all 3 valleys')):
    o.append(sym.format(x=lx + 8, y=yy - 4, x0=lx + 2, y0=yy - 10) + lab(lx + 26, yy + 1, t, 14, '#333', 'normal', 'start')); yy += 24
yy += 30
o.append(lab(lx, yy, 'WHY EACH THING IS WHERE IT IS', 17, '#111', 'bold', 'start')); yy += 28
why = ['Crown = highest point: towers seen from everywhere, the', 'university + hospital beside them, springs where the water starts.',
       'City on the 3 ridges: dry, gentle, high, best views; lanes run', 'along them; cutouts are dug into them.',
       'South valley tilts toward the sun (40 deg N) = farm terraces.', 'North valley sits in shade = cool forest, morning mist.',
       'West valley faces the sunset = the lake, held by a rock dam', 'at the lip; overflow falls inside the rim canopy.',
       'Airlock at the end of the east ridge: one straight lane up', 'to the crown. Buildings shrink toward the edge.']
for k, t in enumerate(why): o.append(lab(lx, yy + k * 21, t, 14, '#333', 'normal', 'start'))
yy += len(why) * 21 + 24
o.append(lab(lx, yy, 'REALITY CHECK: passes', 17, '#111', 'bold', 'start')); yy += 26
for k, t in enumerate(['Mound = hollow roof, 1-2 m of soil. Lake balanced by ballast', 'water opposite. Fans make the breeze. Streams are pumped.',
                       'Lies used: only the 2 on the list (lift, dome strength).']):
    o.append(lab(lx, yy + k * 21, t, 14, '#333', 'normal', 'start'))
yy += 3 * 21 + 18
tot = sum(v for k, v in area.items() if k != 'lip')
city = sum(area.get(k, 0) for k in ('dense', 'homes', 'villas', 'civic', 'core'))
green = sum(area.get(k, 0) for k in ('forest', 'flank', 'park'))
o.append(lab(lx, yy, 'LAND (needs sheet target in brackets)', 17, '#111', 'bold', 'start')); yy += 26
for t in (f'City incl. lanes {city:.1f} km2  (about 10)', f'Forest + parks {green:.1f}  (about 5)',
          f'Farms + grow towers {area.get("farms",0)+area.get("grow",0):.1f}  (3.3)', f'Lake + streams {area.get("lake",0)+area.get("stream",0):.1f}  (1.5)'):
    o.append(lab(lx, yy, t, 14, '#333', 'normal', 'start')); yy += 21
o.append('</svg>')
open(sys.argv[1], 'w', encoding='utf-8').write('\n'.join(o))
