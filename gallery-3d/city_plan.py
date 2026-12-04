"""A labelled top-down layout of the sky city (the Gate at the bottom), with
a 500 m grid (columns A-F, rows 1-6) so places can be named for moving
them. Writes shots/city-layout.png. Needs the local server on :8000 and a
test build (python build.py --test)."""
import base64
import sys
import time

sys.path.insert(0, ".")
from cdp import Page

page = Page(1400, 800)
page.goto("http://localhost:8000/crowd-lab/v2/", wait=5)
page.eval("document.getElementById('enter').click()")
time.sleep(3)
url = page.eval(r"""(() => {
  const C = window.__app.regions.lobby.api.city, Lt = C.layout, src = C.plan.cv, N = src.width;
  const M = 90, MAP = 2048, W = MAP + M * 2 + 560, Hh = MAP + M * 2 + 40;
  const K = MAP / (2 * C.R), cx = M + MAP / 2, cy = M + MAP / 2;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const g = cv.getContext('2d');
  const D = C.D, P = C.P;
  const at = (u, v) => [cx - v * K, cy + u * K];
  const pol = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
  g.fillStyle = '#121417'; g.fillRect(0, 0, W, Hh);
  // the painted plan, turned so the Gate is at the bottom, dimmed
  g.save();
  g.beginPath(); g.arc(cx, cy, C.R * K, 0, 7); g.clip();
  g.setTransform(-P.x * MAP / N, D.x * MAP / N, -P.y * MAP / N, D.y * MAP / N, cx + (P.x + P.y) * MAP / 2, cy - (D.x + D.y) * MAP / 2);
  g.drawImage(src, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(10,12,16,0.35)'; g.fillRect(0, 0, W, Hh);
  g.restore();
  g.strokeStyle = '#cfd6e0'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, C.R * K, 0, 7); g.stroke();
  // heights: a colour wash (blue low, green street level, brown and white high) and contours every 10 m
  {
    const S = 4, n = Math.ceil(MAP / S);
    const hs = new Float32Array((n + 1) * (n + 1));
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = M + i * S, y = M + j * S, v = (cx - x) / K, u = (y - cy) / K;
      hs[j * (n + 1) + i] = Math.hypot(u, v) < C.R ? C.H(u, v) : NaN;
    }
    const ramp = (h) => h < 0 ? [70, 120 + h * 1.2, 220 + h] : h < 40 ? [90 + h * 3, 170 - h * 0.5, 90 - h] : [200 + Math.min(55, (h - 40)), 150 + Math.min(100, (h - 40) * 1.4), 70 + Math.min(180, (h - 40) * 2.6)];
    g.save(); g.globalAlpha = 0.42;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const h = hs[j * (n + 1) + i]; if (Number.isNaN(h)) continue;
      if (Math.abs(h) < 1.5) continue;
      const [r, gg, b] = ramp(h); g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`; g.fillRect(M + i * S, M + j * S, S, S);
    }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = hs[j * (n + 1) + i], b = hs[j * (n + 1) + i + 1], c = hs[(j + 1) * (n + 1) + i];
      if ([a, b, c].some(Number.isNaN)) continue;
      if (Math.floor(a / 10) !== Math.floor(b / 10) || Math.floor(a / 10) !== Math.floor(c / 10)) g.fillRect(M + i * S + 1, M + j * S + 1, 2, 2);
    }
    C._hs = hs;
  }
  // grid, 500 m
  g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 1;
  g.font = 'bold 30px sans-serif'; g.fillStyle = '#9aa4b2'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const step = 500 * K;
  for (let i = 0; i <= 6; i++) {
    const x = M + i * step, y = M + i * step;
    g.beginPath(); g.moveTo(x, M); g.lineTo(x, M + MAP); g.stroke();
    g.beginPath(); g.moveTo(M, y); g.lineTo(M + MAP, y); g.stroke();
    if (i < 6) {
      const col = 'ABCDEF'[i];
      g.fillText(col, x + step / 2, M / 2); g.fillText(col, x + step / 2, M + MAP + M / 2);
      g.fillText(String(i + 1), M / 2, y + step / 2); g.fillText(String(i + 1), M + MAP + M / 2 - 10, y + step / 2);
    }
  }
  const line = (pts, w, col, dash) => {
    g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash);
    g.beginPath(); pts.forEach(([u, v], i) => { const [x, y] = at(u, v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.restore();
  };
  // main roads
  const ring = []; for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.01) { const r = Lt.rD(a); ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
  line(ring, 11, 'rgba(255,214,120,0.9)');
  line([[Lt.PLAZA, 0], [C.R - 62, 0]], 22, 'rgba(255,214,120,0.9)');
  { const pts = []; for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.01) { const r = Lt.rO(a); pts.push([Math.cos(a) * r, Math.sin(a) * r]); } line(pts, 14, '#ffd24a'); }
  // rim road by height: viaduct, street level, tunnel
  const RM = (C.RIM.r0 + C.RIM.r1) / 2;
  let seg = [], kind = null;
  const kindOf = (h) => (h > 1 ? 'up' : h < -1 ? 'down' : 'level');
  const flush = () => { if (seg.length > 1) line(seg, 12, kind === 'up' ? '#ff8f3a' : kind === 'down' ? '#b48cff' : '#ffffff', kind === 'down' ? [14, 10] : null); };
  for (let a = 0; a <= Math.PI * 2 + 0.005; a += 0.005) {
    const k = kindOf(C.hR(a)), p = [Math.cos(a) * RM, Math.sin(a) * RM];
    if (k !== kind) { seg.push(p); flush(); seg = [seg[seg.length - 1]]; kind = k; }
    seg.push(p);
  }
  flush();
  // the canal and its bridges
  line(Lt.CANAL, 9, '#46b4ff');
  for (const b of C.bridges) {
    const [x, y] = at(b.u, b.v);
    g.save(); g.translate(x, y); g.rotate(-Math.atan2(Math.sin(b.a), Math.cos(b.a)) * -1); g.restore();
    const ex = Math.cos(b.a) * (b.hx + 3), ev = Math.sin(b.a) * (b.hx + 3);
    line([[b.u - ex, b.v - ev], [b.u + ex, b.v + ev]], Math.max(4, b.hy * 2 * K), '#ffffff');
  }
  // the way in: pad, bridge and ramp
  line([[C.R - 310, 0], [C.R + 118, 0]], 8, '#ff6a6a', [10, 6]);
  { const [x, y] = at(C.R + 118, 0); g.fillStyle = '#ff6a6a'; g.fillRect(x - 12, y - 12, 24, 24); }
  // the Sky Well
  { const [x, y] = at(...Lt.WELL.c); g.strokeStyle = '#7fe3ff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, Lt.WELL.r * K, 0, 7); g.stroke(); }
  // district names
  const names = Object.fromEntries(C.districts.map((d) => [d.id, d.name]));
  const label = (t, x, y, size, col, align = 'center') => { g.font = `bold ${size}px sans-serif`; g.textAlign = align; g.lineWidth = size / 4; g.strokeStyle = 'rgba(0,0,0,0.9)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  for (const [id, c] of Object.entries(C.districtCentres)) { const [u, v] = id === 'harb' ? pol(281, 1060) : c; label(names[id].toUpperCase(), ...at(u, v), 40, 'rgba(255,240,200,0.92)'); }
  // landmarks, numbered
  const marks = C.landmarks.filter((l) => !/Rim|bridges/.test(l.name));
  marks.forEach((l, i) => {
    const [x, y] = at(l.u, l.v);
    g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke();
    g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(String(i + 1), x, y + 1);
  });
  // rim junctions
  [[46, 'J1'], [169, 'J2'], [268, 'J3']].forEach(([d, t]) => { const [u, v] = pol(d, RM - 70); label(t, ...at(u, v), 26, '#ffffff'); });
  label('THE GATE', ...at(C.R - 120, 0), 30, '#ff8a7a');
  // scale bar
  g.fillStyle = '#e8ecf2'; g.fillRect(M + 30, M + MAP - 50, 500 * K, 8);
  label('500 m', M + 30 + 250 * K, M + MAP - 75, 24, '#e8ecf2');
  // legend
  let lx = M * 2 + MAP + 10, ly = M + 20;
  const head = (t) => { label(t, lx, ly, 30, '#ffffff', 'left'); ly += 46; };
  const key = (col, t, dash) => { g.save(); g.strokeStyle = col; g.lineWidth = 11; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 60, ly); g.stroke(); g.restore(); label(t, lx + 78, ly, 24, '#dfe5ee', 'left'); ly += 40; };
  head('SKY CITY LAYOUT');
  label('3 km across. Gate (toward the gallery) at the bottom.', lx, ly, 20, '#9aa4b2', 'left'); ly += 50;
  head('Roads');
  key('rgba(255,214,120,0.9)', 'Avenue and ring boulevard');
  key('#ffd24a', 'Outer ring road');
  key('#ff8f3a', 'Rim road, raised (viaduct)');
  key('#ffffff', 'Rim road, street level (J1-J3)');
  key('#b48cff', 'Rim road, tunnel', [14, 10]);
  key('#ff6a6a', 'Way in: pad, bridge, ramp', [10, 6]);
  key('#46b4ff', 'Canal (white bars: bridges)');
  key('#7fe3ff', 'Sky Well (glass floor)');
  ly += 20;
  head('Landmarks');
  marks.forEach((l, i) => {
    g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(lx + 16, ly, 15, 0, 7); g.fill();
    g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(String(i + 1), lx + 16, ly + 1);
    label(l.name, lx + 46, ly, 24, '#dfe5ee', 'left'); ly += 40;
  });
  ly += 20;
  head('Heights (dots: every 10 m)');
  for (const [h, t] of [[105, 'Clock Tower hill: ~105 m up'], [85, 'Old Quarter crown: ~85 m'], [40, 'Old Quarter / Terraces: 35-40 m'], [12, 'Museum Park: rolling, ~12 m'], [0, 'Downtown, Gate, Canal, Sky Well: 0'], [-15, 'Harbour: -15 m'], [-70, 'Engine Core pit: -70 m']]) {
    const ramp = (h) => h < 0 ? [70, 120 + h * 1.2, 220 + h] : h < 40 ? [90 + h * 3, 170 - h * 0.5, 90 - h] : [200 + Math.min(55, (h - 40)), 150 + Math.min(100, (h - 40) * 1.4), 70 + Math.min(180, (h - 40) * 2.6)];
    const [r, gg, b] = ramp(h); g.fillStyle = h === 0 ? '#3a3d42' : `rgb(${r | 0},${gg | 0},${b | 0})`; g.fillRect(lx, ly - 12, 40, 24);
    label(t, lx + 56, ly, 22, '#c9d1dc', 'left'); ly += 34;
  }
  ly += 16;
  label('Say e.g. "move 7 to D5"', lx, ly, 24, '#ffd27a', 'left');
  return cv.toDataURL('image/png');
})()""")
open("shots/city-layout.png", "wb").write(base64.b64decode(url.split(",", 1)[1]))
print([e for e in page.console_errors() if "WARNING" not in e and "404" not in e])
page.close()
print("saved shots/city-layout.png")
