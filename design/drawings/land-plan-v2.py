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
Z = [[None] * N for _ in range(N)]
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
        img[j][i] = col; Z[j][i] = z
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
CIRC = 1450
def vstrength(r, th): return valley(r, th)[0]
for a in RIDGES:
    for k in range(640, 2460, 4):
        px, py = to_px(k, a + (0 if a == 88 else 3 * math.sin(k / 300))); dot(px, py, 1.7, COL['lane'])
for k in range(0, 3600):
    th = k / 10; px, py = to_px(CIRC, th)
    br = vstrength(CIRC, th) > 0.3
    if br: dot(px, py, 3.2, (70, 70, 70))
    dot(px, py, 2.0, COL['lane'])
# NIGHT
import random
rnd = random.Random(5)
NIGHT = dict(lip=(40, 44, 52), core=(30, 40, 80), lake=(6, 10, 22), stream=(10, 25, 45), forest=(8, 18, 12), flank=(10, 22, 14),
             park=(14, 28, 18), farms=(22, 24, 12), grow=(150, 60, 140), civic=(40, 32, 60), dense=(34, 26, 20),
             homes=(28, 22, 18), villas=(24, 20, 17))
LIT = dict(core=0.35, dense=0.22, civic=0.12, homes=0.12, villas=0.05)
night = [[(5, 6, 10)] * N for _ in range(N)]
for j in range(N):
    for i in range(N):
        z = Z[j][i]
        if z is None: continue
        col = NIGHT[z]
        if z in LIT and rnd.random() < LIT[z]:
            col = rnd.choice([(255, 214, 150), (255, 190, 120), (230, 235, 255)])
        night[j][i] = col
for j in range(N):
    for i in range(N):
        if img[j][i] == COL['lane'] or img[j][i] == (70, 70, 70):
            night[j][i] = (255, 200, 120) if img[j][i] == COL['lane'] else (120, 90, 60)
            for dj in (-1, 0, 1):
                for di in (-1, 0, 1):
                    jj, ii = j + dj, i + di
                    if 0 <= jj < N and 0 <= ii < N and night[jj][ii] != (255, 200, 120) and Z[jj][ii]:
                        night[jj][ii] = tuple(min(255, q + 40) for q in night[jj][ii])
def mkpng(im):
    raw = b''.join(b'\x00' + bytes(v for p in row for v in p) for row in im)
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return bytes([137]) + b'PNG' + bytes([13, 10, 26, 10]) + ch(b'IHDR', struct.pack('>IIBBBBB', N, N, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b'')
npng = mkpng(night)
# PNG
raw = b''.join(b'\x00' + bytes(v for p in row for v in p) for row in img)
def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', N, N, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
for k in sorted(area): print(f'{k:7s} {area[k]:.2f} km2', file=sys.stderr)
# SVG
W, Hh = 1680, 1070
ox, oy = 75, 130
def P(r, th, ox=ox, oy=oy, sc=1.0):
    px, py = to_px(r, th); return ox + px * sc, oy + py * sc
def lab(x, y, t, s=14, f='#111', w='normal', a='middle'):
    return f'<text x="{x:.0f}" y="{y:.0f}" font-size="{s}" fill="{f}" font-weight="{w}" text-anchor="{a}">{t}</text>'
def halo(x, y, t, s=14, f='#111', a='middle'):
    return (f'<text x="{x:.0f}" y="{y:.0f}" font-size="{s}" font-weight="bold" text-anchor="{a}" stroke="#fff" stroke-width="3.5" '
            f'paint-order="stroke" fill="{f}">{t}</text>')
o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 {W} {Hh}" font-family="Georgia, serif">',
     f'<rect width="{W}" height="{Hh}" fill="#f4f1ea"/>',
     lab(40, 46, 'SKY CITY - LAND PLAN v2 (near-final master plan)', 28, '#111', 'bold', 'start'),
     lab(40, 76, 'Top view, 5 km across, north up, to scale. Thin lines = every 20 m of height. White = car lanes. Thick ring = THE CIRCUIT (dark = bridges).', 15, '#333', 'normal', 'start'),
     lab(40, 98, 'Passed: needs sheet, reality check, looks, getting around (car / foot / flying), render cost. Lies used: only the 2 on the list.', 15, '#333', 'normal', 'start'),
     f'<image x="{ox}" y="{oy}" width="{N}" height="{N}" href="data:image/png;base64,{base64.b64encode(png).decode()}"/>']
# tunnels under the car-free crown (dashed)
for a in RIDGES:
    x0, y0 = P(640, a); x1, y1 = P(0, 0)
    o.append(f'<line x1="{x0:.0f}" y1="{y0:.0f}" x2="{x1:.0f}" y2="{y1:.0f}" stroke="#fff" stroke-width="3" stroke-dasharray="7 6" opacity="0.9"/>')
# 32 rim lifts around the lip: green = tops out in a valley (workers to the work), tan = ridge tip (villa streets)
for k in range(32):
    th = k * 360 / 32 + 5.6
    v = valley(2400, th)[0] > 0.3
    x0, y0 = P(2460, th); x1, y1 = P(2620, th)
    o.append(f'<line x1="{x0:.0f}" y1="{y0:.0f}" x2="{x1:.0f}" y2="{y1:.0f}" stroke="{"#2e6a3b" if v else "#b8925a"}" stroke-width="4"/>')
# wind towers at the crown
for th in (60, 180, 300):
    x, y = P(290, th); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="8" fill="#fff" stroke="#3d6fe8" stroke-width="3"/>')
x, y = P(0, 0); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="8" fill="#bfe6ff" stroke="#fff" stroke-width="2"/>')
# cutouts (big = Sky Well)
for r, th, big in ((1150, 100, 0), (1150, 225, 0), (1000, 320, 1)):
    x, y = P(r, th); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{19 if big else 12}" fill="#111" stroke="#fff" stroke-width="{3 if big else 2}"/>')
# freight lifts + goods yards beside the Circuit (ridge flanks)
for th in (66, 198, 338):
    x, y = P(1600, th); o.append(f'<rect x="{x-6:.0f}" y="{y-6:.0f}" width="12" height="12" fill="#333" stroke="#fff" stroke-width="1.5"/>')
# parking + shelter ramps
for th in (80, 210, 306):
    x, y = P(820, th); o.append(f'<path d="M{x:.0f},{y-8:.0f} L{x+8:.0f},{y+6:.0f} L{x-8:.0f},{y+6:.0f}Z" fill="#e8a33a" stroke="#fff" stroke-width="1.5"/>')
# landing pads
for r, th in ((2050, 100), (2050, 230), (2050, 300), (380, 120)):
    x, y = P(r, th); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="9" fill="#fff" stroke="#111" stroke-width="1.5"/>' + lab(x, y + 4, 'H', 11, '#111', 'bold'))
# places to find (stars)
def star(x, y, rr=8):
    pts = []
    for k in range(10):
        a = math.radians(k * 36 - 90); q = rr if k % 2 == 0 else rr * 0.45
        pts.append(f'{x + q * math.cos(a):.1f},{y + q * math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="#ffd23a" stroke="#6b4e00" stroke-width="1"/>'
for r, th in ((2380, 266), (2300, 248), (2400, 4), (1950, 150), (1450, 2), (1450, 168), (1450, 266), (1700, 286), (2350, 90)):
    x, y = P(r, th); o.append(star(x, y))
# airlock + waterfall
x, y = P(2700, 88); o.append(f'<rect x="{x-8:.0f}" y="{y-8:.0f}" width="16" height="16" fill="#d33"/>')
o.append(halo(x, y + 30, 'airlock', 13, '#d33'))
x, y = P(2700, 266); o.append(f'<path d="M{x+6:.0f},{y-10:.0f} L{x+6:.0f},{y+10:.0f} L{x-14:.0f},{y:.0f}Z" fill="#4ba6dc"/>' + halo(x, y + 30, 'waterfall', 13, '#2a7fb5'))
# labels
for r, th, t in ((170, 180, 'CROWN'), (1850, 8, 'forest valley'), (1950, 172, 'farm terraces'), (820, 166, 'grow towers'),
                 (1650, 262, 'lake'), (2150, 255, 'shore park'), (700, 40, 'university + hospital')):
    x, y = P(r, th); o.append(halo(x, y + 5, t, 14, '#111'))
for r, th, t1, t2 in ((2000, 96, 'EAST RIDGE', 'arrival boulevard'), (1980, 220, 'SOUTH-WEST RIDGE', 'markets + arts'),
                      (2000, 318, 'NORTH-WEST RIDGE', 'Sky Well quarter')):
    x, y = P(r, th); o.append(halo(x, y - 4, t1, 14, '#111') + halo(x, y + 14, t2, 13, '#5a4630'))
# night panel
nx, ny, ns = 890, 130, 0.62
o.append(f'<image x="{nx}" y="{ny}" width="{N*ns:.0f}" height="{N*ns:.0f}" href="data:image/png;base64,{base64.b64encode(npng).decode()}"/>')
o.append(lab(nx + N * ns / 2, ny + N * ns + 26, 'AT NIGHT: lanes trace a glowing flower, black mirror lake, pink grow towers', 14, '#333'))
# legend + key decisions
lx, yy = 1405, 150
o.append(lab(lx, yy, 'KEY', 17, '#111', 'bold', 'start')); yy += 26
keys = [('<line x1="{a}" y1="{b}" x2="{c}" y2="{b}" stroke="#bbb" stroke-width="5"/><line x1="{a}" y1="{b}" x2="{c}" y2="{b}" stroke="#fff" stroke-width="3"/>', 'car lane'),
        ('<line x1="{a}" y1="{b}" x2="{c}" y2="{b}" stroke="#777" stroke-width="3" stroke-dasharray="5 4"/>', 'tunnel under crown'),
        ('<circle cx="{m}" cy="{b}" r="7" fill="#fff" stroke="#3d6fe8" stroke-width="3"/>', 'wind tower'),
        ('<circle cx="{m}" cy="{b}" r="8" fill="#111"/>', 'cutout'),
        ('<rect x="{d}" y="{e}" width="12" height="12" fill="#333"/>', 'freight lift + yard'),
        ('<path d="M{m},{e} L{f},{g} L{d},{g}Z" fill="#e8a33a"/>', 'parking + shelter'),
        ('<circle cx="{m}" cy="{b}" r="8" fill="#fff" stroke="#111"/>', 'landing pad'),
        ('STAR', 'place to find'),
        ('<line x1="{a}" y1="{b}" x2="{c}" y2="{b}" stroke="#2e6a3b" stroke-width="5"/>', 'rim lift into a valley'),
        ('<line x1="{a}" y1="{b}" x2="{c}" y2="{b}" stroke="#b8925a" stroke-width="5"/>', 'rim lift at a ridge')]
for sym, t in keys:
    b = yy - 5
    if sym == 'STAR': o.append(star(lx + 10, b))
    else: o.append(sym.format(a=lx, c=lx + 20, b=b, m=lx + 10, d=lx + 4, e=b - 6, f=lx + 16, g=b + 6))
    o.append(lab(lx + 30, yy, t, 14, '#333', 'normal', 'start')); yy += 23
tot = sum(v for k, v in area.items() if k != 'lip')
city = sum(area.get(k, 0) for k in ('dense', 'homes', 'villas', 'civic', 'core'))
green = sum(area.get(k, 0) for k in ('forest', 'flank', 'park'))
yy += 14; o.append(lab(lx, yy, 'LAND (needs sheet)', 17, '#111', 'bold', 'start')); yy += 24
for t in (f'City {city:.1f} km2 (about 10)', f'Forest + parks {green:.1f} (5)', f'Farms {area.get("farms",0)+area.get("grow",0):.1f} (3.3)', f'Lake {area.get("lake",0)+area.get("stream",0):.1f} (1.5)'):
    o.append(lab(lx, yy, t, 14, '#333', 'normal', 'start')); yy += 21
# decisions block under the night map
dx, dy = 890, 660
o.append(lab(dx, dy, 'WHAT MAKES IT WORK', 18, '#111', 'bold', 'start')); dy += 28
lines = ['1. Crown + valleys are car-free; cars run the ridges and THE CIRCUIT, and cross under the crown in tunnels.',
         '2. Wind towers at the crown draw hot air from high up, send it below to be cleaned; fresh air returns',
         '    from vents at the edge, so the breeze really blows up the valleys (mist drifts uphill).',
         '3. Water: pumped to the springs at the crown, streams, lake, dam, waterfall, back to the tank under',
         '    the east ridge (the tank is also ballast against the lake).',
         '4. Lake = water reserve + fire reserve + heat store. Streams and the Circuit double as firebreaks.',
         '5. Parking ramps on every ridge double as shelter entrances into the hollow hill.',
         '6. Rim workers come up 32 lifts (checkpoint at the top): valley lifts lead straight to the work',
         '    (farms, lake, forest crews), ridge-tip lifts lead into the villa streets. The class story is in the map.',
         '7. Freight lifts sit beside the Circuit, so trucks never cross the crown.',
         '8. Every ridge road aims at the crown towers; bridges frame the lake or Earth; the airlock\'s first view',
         '    is the straight road to the towers. You always know where you are.',
         '9. Something to find every few hundred metres (stars). Bees + birds. Programmed seasons.',
         '10. Fly down the valleys like canyons, slalom the grow towers, maybe into the Sky Well.',
         'RENDER: trees instanced (mesh near, cards mid, canopy far) with shader sway; buildings merged',
         '    per chunk; cutout interiors only when near; the hill hides the far side from the ground.']
for t in lines:
    o.append(lab(dx, dy, t, 14, '#333', 'normal', 'start')); dy += 21
o.append('</svg>')
open(sys.argv[1], 'w', encoding='utf-8').write('\n'.join(o))
