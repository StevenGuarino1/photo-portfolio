"""Anti-aliasing check (Claude 12-09): 4K shots of the Crown District on a quality tier, from far / mid / close,
so jaggies, shimmer and over-sharpening show up. Run from this folder with the local server on :8000
(python build.py --test first).
  python aa_shots.py TAG [ultra|high] [extra=url&params]   -> shots/aa/TAG/*.png (+ 1:1 crops *-crop.png)"""
import os
import sys
import time

sys.path.insert(0, ".")
from cdp import Page

TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
TIER = sys.argv[2] if len(sys.argv) > 2 else "ultra"
EXTRA = sys.argv[3] if len(sys.argv) > 3 else ""
OUT = f"shots/aa/{TAG}"
os.makedirs(OUT, exist_ok=True)

page = Page(3840, 2160)
page.goto(f"http://localhost:8000/crowd-lab/v2/?quality={TIER}&{EXTRA}&nocache={int(time.time())}", wait=5)
t0 = time.time()
while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
page.eval("document.getElementById('enter').click()")
time.sleep(8)
page.eval("window.__app.WX.setTime(15.5)")
page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
  window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
L = "window.__app.regions.lobby.api.city"
I = page.eval(f"(() => {{ const C = {L}; return [C.x, C.y, C.z, C.D.x, C.D.y, C.P.x, C.P.y]; }})()")
cx, cy, cz, Dx, Dz, Px, Pz = I
xyz = lambda u, v, y: (cx + Dx * u + Px * v, cy + y, cz + Dz * u + Pz * v)
SPOTS = {
    "far": (*xyz(-1700, -1100, 380), *xyz(0, 0, 220)),
    "mid": (*xyz(-700, -420, 90), *xyz(0, 0, 160)),
    "close": (*xyz(-260, -330, 30), *xyz(0, -150, 90)),
}
for name, (x, y, z, tx, ty, tz) in SPOTS.items():
    page.eval(f"window.__look({x}, {y}, {z}, {tx}, {ty}, {tz})")
    time.sleep(4)
    page.shot(f"{OUT}/{name}.png")
import re, statistics
page.eval(f"window.__look({SPOTS['mid'][0]}, {SPOTS['mid'][1]}, {SPOTS['mid'][2]}, {SPOTS['mid'][3]}, {SPOTS['mid'][4]}, {SPOTS['mid'][5]})")
time.sleep(4)
gpu = []
for _ in range(16):
    m = re.search(r"GPU ([\d.]+)ms", page.eval("(document.getElementById('fpsHud') || {dataset:{}}).dataset.full || ''"))
    if m: gpu.append(float(m.group(1)))
    time.sleep(0.6)
hud = page.eval("(document.getElementById('fpsHud') || {dataset:{}}).dataset.full || ''").replace(chr(10), ' | ')
print("hud", hud.encode('ascii', 'replace').decode(), "| GPU median at mid:", statistics.median(gpu) if gpu else None, "ms")
print("errors", [e for e in page.console_errors() if "THREE" not in e and "performance warning" not in e][-6:])
page.close()

try:
    from PIL import Image
    for name in SPOTS:
        im = Image.open(f"{OUT}/{name}.png")
        w, h = im.size
        im.crop((w // 2 - 640, h // 2 - 360, w // 2 + 640, h // 2 + 360)).save(f"{OUT}/{name}-crop.png")
except ImportError:
    pass
print("shots in", OUT)
