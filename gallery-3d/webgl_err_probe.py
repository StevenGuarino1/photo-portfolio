"""(12-09) Find the first WebGL errors on the rim: python webgl_err_probe.py [extra-params]"""
import sys, time
sys.path.insert(0, ".")
from cdp import Page
EXTRA = sys.argv[1] if len(sys.argv) > 1 else ""
page = Page(1280, 720)
page.goto(f"http://localhost:8000/crowd-lab/v2/?quality=high&{EXTRA}&nocache={int(time.time())}", wait=5)
t0 = time.time()
while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
print("before enter:", [e for e in page.console_errors() if "WebGL" in e or "GL_" in e][:5])
page.eval("document.getElementById('enter').click()")
time.sleep(10)
n0 = len(page.console_errors())
import math
page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
  window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
cx, cy, cz, Dx, Dz, Px, Pz, RG, lipY = page.eval(
    "(() => { const C = window.__app.regions.lobby.api.city; return [C.x, C.y, C.z, C.D.x, C.D.y, C.P.x, C.P.y, C.RG, C.lipY]; })()")
yProm = lipY - 150
def ring(a, r, y):
    u, v = r * math.cos(a), r * math.sin(a)
    return (cx + Dx * u + Px * v, cy + y, cz + Dz * u + Pz * v)
for name, s in {"homes-face": (*ring(0.3, RG + 26, yProm + 52), *ring(0.3005, RG, yProm + 54)),
                "homes-up": (*ring(0.3, RG + 27, yProm + 20), *ring(0.312, RG, yProm + 80))}.items():
    page.eval(f"window.__look({','.join(str(v) for v in s)})")
    time.sleep(4)
    errs = page.console_errors()[n0:]
    n0 = len(page.console_errors())
    print(name, len(errs), "new messages:")
    for e in errs[:6]:
        print(" ", e[:300])
page.close()
