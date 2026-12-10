"""Rim look check (Claude 12-09): promenade-eye shots along the curve, up into the dome, and from outside,
by day and night. Run from this folder with the local server on :8000 (python build.py --test first).
  python rim_shots.py TAG [ultra|high]   -> shots/rim/TAG/*.png"""
import math
import os
import re
import statistics
import sys
import time

sys.path.insert(0, ".")
from cdp import Page

TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
TIER = sys.argv[2] if len(sys.argv) > 2 else "high"
EXTRA = sys.argv[3] if len(sys.argv) > 3 else ""
OUT = f"shots/rim/{TAG}"
os.makedirs(OUT, exist_ok=True)

page = Page(1920, 1080)
page.goto(f"http://localhost:8000/crowd-lab/v2/?quality={TIER}&{EXTRA}&nocache={int(time.time())}", wait=5)
t0 = time.time()
while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
page.eval("document.getElementById('enter').click()")
time.sleep(8)
page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
  window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
L = "window.__app.regions.lobby.api.city"
cx, cy, cz, Dx, Dz, Px, Pz, RG, lipY = page.eval(
    f"(() => {{ const C = {L}; return [C.x, C.y, C.z, C.D.x, C.D.y, C.P.x, C.P.y, C.RG, C.lipY]; }})()")
yProm = lipY - 150
def ring(a, r, y):
    u, v = r * math.cos(a), r * math.sin(a)
    return (cx + Dx * u + Px * v, cy + y, cz + Dz * u + Pz * v)
a0 = 0.30
SPOTS = {
    "prom-along": (*ring(a0, RG + 6, yProm + 1.7), *ring(a0 + 0.06, RG + 3, yProm + 25)),
    "prom-up": (*ring(a0, RG + 8, yProm + 1.7), *ring(a0 + 0.015, RG + 30, yProm + 120)),
    "prom-wide": (*ring(a0, RG + 27, yProm + 1.7), *ring(a0 + 0.03, RG, yProm + 60)),
    "outside": (*ring(a0, RG + 500, lipY + 150), *ring(a0 + 0.05, RG + 20, yProm + 40)),
    # (12-09) straight at the homes: a ~10-window close-up, and an oblique look up the wall
    "homes-face": (*ring(a0, RG + 26, yProm + 52), *ring(a0 + 0.0005, RG, yProm + 54)),
    "homes-up": (*ring(a0, RG + 27, yProm + 20), *ring(a0 + 0.012, RG, yProm + 80)),
}
for hour, tag in ((15.5, "day"), (21.5, "night")):
    page.eval(f"window.__app.WX.setTime({hour})")
    for name, s in SPOTS.items():
        page.eval(f"window.__look({','.join(str(v) for v in s)})")
        time.sleep(4)
        page.shot(f"{OUT}/{name}-{tag}.png")
gpu = []
page.eval("window.__app.WX.setTime(15.5)")
page.eval(f"window.__look({','.join(str(v) for v in SPOTS['prom-along'])})")
time.sleep(3)
for _ in range(12):
    m = re.search(r"GPU ([\d.]+)ms", page.eval("(document.getElementById('fpsHud') || {dataset:{}}).dataset.full || ''"))
    if m: gpu.append(float(m.group(1)))
    time.sleep(0.5)
print("GPU median on promenade:", statistics.median(gpu) if gpu else None, "ms")
print("errors", [e for e in page.console_errors() if "THREE" not in e and "performance warning" not in e][-6:])
page.close()
print("shots in", OUT)
