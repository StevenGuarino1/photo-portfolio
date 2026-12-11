"""Reversed-depth check (Claude 12-10): far black banding inside and outside Sky City, rz off vs on.
  python -I rz_shots.py TAG [ultra|high] "rz=1"   -> shots/rz/TAG/*.png
Starts its own HTTP server for this repo copy on a free port (no clash with :8000)."""
import functools
import http.server
import math
import os
import re
import statistics
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from cdp import Page

TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
TIER = sys.argv[2] if len(sys.argv) > 2 else "ultra"
EXTRA = sys.argv[3] if len(sys.argv) > 3 else ""
OUT = os.path.join(HERE, "shots", "rz", TAG)
os.makedirs(OUT, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


handler = functools.partial(QuietHandler, directory=SITE)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
page = Page(1920, 1080)
try:
    page.goto(f"http://127.0.0.1:{port}/crowd-lab/v2/?quality={TIER}&{EXTRA}&nocache={int(time.time())}", wait=5)
    t0 = time.time()
    while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
        time.sleep(0.5)
    page.eval("document.getElementById('enter').click()")
    time.sleep(8)
    page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
      window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
    i = page.eval("""(() => { const C = window.__app.regions.lobby.api.city; const cut = C.rim.cutouts && C.rim.cutouts[0];
      return { cx: C.x, cy: C.y, cz: C.z, Dx: C.D.x, Dz: C.D.y, Px: C.P.x, Pz: C.P.y, RG: C.RG, lipY: C.lipY, AC: cut ? cut.aCenter : 0 }; })()""")
    cx, cy, cz, Dx, Dz, Px, Pz, RG, lipY, AC = (i[k] for k in ("cx", "cy", "cz", "Dx", "Dz", "Px", "Pz", "RG", "lipY", "AC"))
    yProm = lipY - 150
    print(f"RG={RG:.0f} lipY={lipY:.0f}")

    def ring(a, r, y):
        u, v = r * math.cos(a), -r * math.sin(a)
        return (cx + Dx * u + Px * v, cy + y, cz + Dz * u + Pz * v)

    a0 = AC
    SPOTS = {
        # outside, the case zfix already handles
        "out-3km": (*ring(a0, RG + 3000, lipY + 60), *ring(a0, RG, yProm + 60)),
        # INSIDE: stood on the promenade, looking along the curving rim wall km away (zfix can't help here)
        "in-along-rim": (*ring(a0 + 0.04, RG - 40, yProm + 2.0), *ring(a0 + 0.9, RG, yProm + 70)),
        "in-across": (*ring(a0 + 0.04, RG - 40, yProm + 2.0), *ring(a0 + math.pi, RG, yProm + 40)),
        # inside the canyon mall looking back out across the city
        "in-canyon-out": (*ring(a0, RG + 170, yProm + 2.0), *ring(a0 + 0.35, RG * 0.2, yProm + 30)),
        # high above, looking out to the horizon: cloud / Earth layering
        "high-horizon": (*ring(a0, RG + 2500, lipY + 900), *ring(a0, RG + 40000, lipY - 6000)),
    }
    for hour, tag in ((15.5, "day"), (21.5, "night")):
        page.eval(f"window.__app.WX.setTime({hour})")
        for name, s in SPOTS.items():
            if tag == "night" and name in ("out-3km", "high-horizon"):
                continue
            page.eval(f"window.__look({','.join(str(v) for v in s)})")
            time.sleep(4)
            page.shot(os.path.join(OUT, f"{name}-{tag}.png"))
    page.eval("window.__app.WX.setTime(15.5)")
    page.eval(f"window.__look({','.join(str(v) for v in SPOTS['in-along-rim'])})")
    time.sleep(3)
    gpu = []
    for _ in range(10):
        m = re.search(r"GPU ([\d.]+)ms", page.eval("(document.getElementById('fpsHud') || {dataset:{}}).dataset.full || ''"))
        if m:
            gpu.append(float(m.group(1)))
        time.sleep(0.4)
    print("GPU median (in-along-rim):", statistics.median(gpu) if gpu else None, "ms")
    print("clip_control:", page.eval("!!document.createElement('canvas').getContext('webgl2').getExtension('EXT_clip_control')"))
    errs = [e for e in page.console_errors() if "performance warning" not in e and "deprecated" not in e and "non-indexed" not in e]
    print("Console errors/warnings (first 8):", errs[:8])
    print("Saved shots in:", OUT)
finally:
    page.close()
    srv.shutdown()
