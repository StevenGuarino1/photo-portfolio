"""(12-10) Rotunda check: python rotunda_shots.py TAG [params] -> shots/rotunda/TAG/"""
import math, os, sys, time
sys.path.insert(0, ".")
from cdp import Page
TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
EXTRA = sys.argv[2] if len(sys.argv) > 2 else ""
OUT = f"shots/rotunda/{TAG}"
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
# rim angle a -> ring(): the rim's own angle runs the other way round from u/v here (rotundaFloorAt uses atan2(-v, u))
def ring(a, r, y):
    u, v = r * math.cos(-a), r * math.sin(-a)
    return (cx + Dx * u + Px * v, cy + y, cz + Dz * u + Pz * v)
AC = 2 * (2 * math.pi / 32)   # rotunda 0 sits at lift core i = 2
# check which way is right: does the helper say this point is inside a rotunda?
inside = ring(AC, RG - 30, 0)
print("floor helper inside rotunda 0:", page.eval(f"window.__app.regions.lobby.api.city.rim.rotundaFloorAt({inside[0]}, {inside[2]})"), "expected", cy + yProm)
SPOTS = {
    "far-1km": (*ring(AC - 0.10, RG + 1100, yProm + 150), *ring(AC + 0.20, RG, yProm + 50)),
    "far-320": (*ring(AC, RG + 320, yProm + 60), *ring(AC, RG, yProm + 55)),
    "mouth": (*ring(AC + 0.004, RG + 26, yProm + 1.7), *ring(AC, RG - 60, yProm + 35)),
    "inside-up": (*ring(AC, RG - 25, yProm + 1.7), *ring(AC, RG - 75, yProm + 80)),
    "inside-back": (*ring(AC, RG - 70, yProm + 1.7), *ring(AC, RG + 20, yProm + 30)),
}
for hour, tag in ((15.5, "day"), (21.5, "night")):
    page.eval(f"window.__app.WX.setTime({hour})")
    for name, s in SPOTS.items():
        page.eval(f"window.__look({','.join(str(v) for v in s)})")
        time.sleep(4)
        page.shot(f"{OUT}/{name}-{tag}.png")
print("hud:", page.eval("(document.getElementById('fpsHud') || {dataset:{}}).dataset.full || ''").replace("\n", " | "))
page.close()
print("shots in", OUT)
