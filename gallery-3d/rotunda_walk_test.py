"""(12-10) Walk from the Edgewalk into rotunda 0 and to its back wall: no falling, no passing through walls."""
import math, sys, time
sys.path.insert(0, ".")
from cdp import Page
page = Page(800, 450)
page.goto(f"http://localhost:8000/crowd-lab/v2/?quality=high&start=lobby&nocache={int(time.time())}", wait=5)
t0 = time.time()
while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
page.eval("document.getElementById('enter').click()")
time.sleep(6)
cx, cy, cz, Dx, Dz, Px, Pz, RG, lipY = page.eval(
    "(() => { const C = window.__app.regions.lobby.api.city; return [C.x, C.y, C.z, C.D.x, C.D.y, C.P.x, C.P.y, C.RG, C.lipY]; })()")
def ring(a, r):
    u, v = r * math.cos(-a), r * math.sin(-a)
    return (cx + Dx * u + Px * v, cz + Dz * u + Pz * v)
AC = 2 * (2 * math.pi / 32)
x0, z0 = ring(AC + 0.006, RG + 14)          # beside the lift core, on the Edgewalk
x1, z1 = ring(AC + 0.006, RG - 200)         # aim straight in toward the back wall
yaw = math.atan2(-(x1 - x0), -(z1 - z0))
page.eval(f"(() => {{ const m = window.__app.me; m.x = {x0}; m.z = {z0}; m.y = {cy + lipY - 150}; m.vy = 0; m.yaw = {yaw}; m.pitch = 0; }})()")
time.sleep(1)
def state():
    return page.eval(f"""(() => {{ const m = window.__app.me, u = (m.x - {cx}) * {Dx} + (m.z - {cz}) * {Dz}, v = (m.x - {cx}) * {Px} + (m.z - {cz}) * {Pz};
      return {{ r: +Math.hypot(u, v).toFixed(1), y: +m.y.toFixed(1) }}; }})()""")
print("start", state(), "Edgewalk y", cy + lipY - 150, "facade r", RG, "back wall r ~", RG - 89.5)
page.key("ShiftLeft", "Shift", True)
page.key("KeyW", "w", True)
for i in range(14):
    time.sleep(1.0)
    print(i + 1, "s", state())
page.key("KeyW", "w", False)
page.key("ShiftLeft", "Shift", False)
page.close()
