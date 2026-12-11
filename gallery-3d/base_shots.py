"""Sky City base check (Claude 12-11): the new overbuilt-booster base (33s2-base.js) from outside, from below,
from the promenade looking out/down (Edgewalk view), and straight down the Sky Well glass floor. Day + night,
plus GPU ms and console errors. Serve the site on :8001 (python build.py --test first).
  python -I base_shots.py TAG [high|ultra] [extra query, e.g. base=old]   -> shots/base/TAG/*.png"""
import math
import os
import statistics
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cdp import Page  # noqa: E402

TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
TIER = sys.argv[2] if len(sys.argv) > 2 else "high"
EXTRA = sys.argv[3] if len(sys.argv) > 3 else ""
PORT = os.environ.get("PORT", "8001")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots", "base", TAG)
os.makedirs(OUT, exist_ok=True)

page = Page(1600, 900)
try:
    page.goto(f"http://127.0.0.1:{PORT}/crowd-lab/v2/?quality={TIER}&{EXTRA}&nocache={int(time.time())}", wait=5)
    t0 = time.time()
    while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
        time.sleep(0.5)
    print(f"ready in {time.time() - t0:.0f} s")
    page.eval("document.getElementById('enter').click()")
    time.sleep(8)
    page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
      window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
    L = "window.__app.regions.lobby.api.city"
    cx, cy, cz, Dx, Dz, Px, Pz, RG, lipY = page.eval(
        f"(() => {{ const C = {L}; return [C.x, C.y, C.z, C.D.x, C.D.y, C.P.x, C.P.y, C.RG, C.lipY]; }})()")
    print("city centre y", round(cy), " base bottom ~", round(cy - 2300), " thrust tail ~", round(cy - 6800))

    def pt(u, v, y):
        return (cx + Dx * u + Px * v, cy + y, cz + Dz * u + Pz * v)

    def ring(a, r, y):
        return pt(r * math.cos(a), r * math.sin(a), y)

    yProm = lipY - 150
    a0 = 0.30
    wu, wv = -587.1, 977.2
    SPOTS = {
        "side-far": (*ring(a0, RG + 9000, -1400), *pt(0, 0, -1600)),
        "below": (*ring(a0, RG + 4500, -7000), *pt(0, 0, -1500)),
        "low-close": (*ring(a0, RG + 1600, -2400), *pt(0, 0, -1300)),
        "promenade-out-down": (*ring(a0, RG + 29.5, yProm + 1.7), *ring(a0, RG + 640, yProm - 520)),   # ~40 deg down from the railing
        "promenade-out": (*ring(a0, RG + 29.5, yProm + 1.7), *ring(a0, RG + 1500, yProm - 520)),       # ~20 deg down
        "well-glass-down": (*pt(wu, wv + 0.5, -455), *pt(wu, wv, -4000)),
        "well-glass-out": (*pt(wu, wv, -455), *pt(wu * 2.6, wv * 2.6, -3000)),          # down and outward through the funnel
        "well-from-below": (*pt(wu * 1.9, wv * 1.9, -4200), *pt(wu * 1.2, wv * 1.2, -1200)),
    }
    for hour, tag in ((15.5, "day"), (21.5, "night")):
        page.eval(f"window.__app.WX.setTime({hour})")
        for name, s in SPOTS.items():
            if tag == "night" and name not in ("side-far", "below"):
                continue
            page.eval(f"window.__look({','.join(str(v) for v in s)})")
            time.sleep(3.5)
            page.shot(os.path.join(OUT, f"{name}-{tag}.png"))
    page.eval("window.__app.WX.setTime(15.5)")
    page.eval(f"window.__look({','.join(str(v) for v in SPOTS['low-close'])})")
    time.sleep(3)
    gpu = []
    for _ in range(20):
        gpu.append(page.eval("window.__app.gpuMs"))
        time.sleep(0.25)
    print("gpu ms (median, low-close view):", round(statistics.median(gpu), 2))
    errs = [e for e in page.console_errors() if "performance warning" not in e]
    print("console errors:", errs[-8:] if errs else "none")
finally:
    page.close()
print("shots in", OUT)
