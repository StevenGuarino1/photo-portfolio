"""(12-10) Rim Homes head-on check at 3 distances, day + night: python homes_shots.py TAG [params] -> shots/homes/TAG/"""
import math, os, sys, time
sys.path.insert(0, ".")
from cdp import Page
TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
EXTRA = sys.argv[2] if len(sys.argv) > 2 else ""
OUT = f"shots/homes/{TAG}"
os.makedirs(OUT, exist_ok=True)
page = Page(1920, 1080)
page.goto(f"http://localhost:8000/crowd-lab/v2/?quality=ultra&start=lobby&{EXTRA}&nocache={int(time.time())}", wait=5)
t0 = time.time()
while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
page.eval("document.getElementById('enter').click()")
time.sleep(8)
page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
  window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
cx, cy, cz, Dx, Dz, Px, Pz, RG, lipY = page.eval(
    "(() => { const C = window.__app.regions.lobby.api.city; return [C.x, C.y, C.z, C.D.x, C.D.y, C.P.x, C.P.y, C.RG, C.lipY]; })()")
yProm = lipY - 150
def ring(a, r, y):
    u, v = r * math.cos(a), r * math.sin(a)
    return (cx + Dx * u + Px * v, cy + y, cz + Dz * u + Pz * v)
a0 = 0.30
SPOTS = {f"head-{d}": (*ring(a0, RG + d, yProm + 60), *ring(a0, RG, yProm + 60)) for d in (25, 120, 320)}
for hour, tag in ((15.5, "day"), (21.5, "night")):
    page.eval(f"window.__app.WX.setTime({hour})")
    for name, s in SPOTS.items():
        page.eval(f"window.__look({','.join(str(v) for v in s)})")
        time.sleep(4)
        page.shot(f"{OUT}/{name}-{tag}.png")
page.close()
print("shots in", OUT)
