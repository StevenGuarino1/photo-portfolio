"""City car check (34-citycar.js): walk up to the car, get in, drive down
the avenue, steer, brake, and drive into a building; prints speed, where
it is and its height over the ground, saves screenshots. Run from this
folder with the local server on :8000 (python build.py --test first)."""
import json
import sys
import time

sys.path.insert(0, ".")
from cdp import Page

page = Page(1400, 800)
page.goto("http://localhost:8000/crowd-lab/v2/", wait=5)
page.eval("document.getElementById('enter').click()")
time.sleep(3)
page.eval("window.__app.WX.setTime(15)")
CAR = "window.__app.regions.lobby.api.car"
CITY = "window.__app.regions.lobby.api.city"
key = lambda code, down=True: page.eval(f"window.dispatchEvent(new KeyboardEvent('{'keydown' if down else 'keyup'}', {{ code: '{code}', key: '{code[-1].lower()}' }}))")
state = lambda: page.eval(f"""(() => {{ const c = {CAR}, C = {CITY}, p = c.st.pos;
  const u = p.x * C.D.x + p.z * C.D.y, v = p.x * C.P.x + p.z * C.P.y;
  const up = new (p.constructor)(0, 1, 0).applyQuaternion(c.st.q);
  return {{ ready: c.st.ready, failed: c.st.failed, driving: c.st.driving, kmh: Math.round(c.st.speed * 3.6), u: Math.round(u), v: Math.round(v), y: +p.y.toFixed(2), overGround: +(p.y - C.H(u, v)).toFixed(2), up: +up.y.toFixed(2) }}; }})()""")
# walk up to it
page.eval(f"""(() => {{ const c = {CAR}, C = {CITY}, me = window.__app.me; me.flying = false;
  me.x = C.x + c.st.pos.x + 2.5; me.z = C.z + c.st.pos.z; me.y = C.y + c.st.pos.y - 0.5; }})()""")
for k in range(40):
    s = state()
    if s["ready"] or s["failed"]:
        break
    time.sleep(1)
print("loaded after", k, "s:", s)
time.sleep(2)
print("parked:", state())
key("KeyF"); key("KeyF", False)
time.sleep(1)
print("in:", state())
page.shot("shots/car-in.png")
key("KeyW")
for i in range(6):
    time.sleep(1)
    print("W", i + 1, "s:", state())
page.shot("shots/car-driving.png")
key("KeyA")
time.sleep(1.5)
print("steer left 1.5 s:", state())
key("KeyA", False)
key("KeyD")
time.sleep(1.5)
print("steer right 1.5 s:", state())
key("KeyD", False)
key("KeyW", False)
key("KeyS")
time.sleep(2)
print("braking 2 s:", state())
key("KeyS", False)
time.sleep(1)
key("KeyV"); key("KeyV", False)
time.sleep(1)
page.shot("shots/car-seat.png")
key("KeyV"); key("KeyV", False)
# up into the Old Quarter's hills: put it on a slope and drive
page.eval(f"""(() => {{ const c = {CAR}, C = {CITY}; const u = 820, v = 560; const x = C.D.x * u + C.P.x * v, z = C.D.y * u + C.P.y * v;
  c.st.pos.set(x, C.H(u, v) + 1.5, z); c.reset(false); }})()""")
time.sleep(1.5)
print("on the hill:", state())
key("KeyW")
for i in range(4):
    time.sleep(1)
    print("hill W", i + 1, "s:", state())
page.shot("shots/car-hill.png")
key("KeyW", False)
key("Space"); time.sleep(4); key("Space", False)
print("stopped:", state())
key("KeyF"); key("KeyF", False)
time.sleep(1)
print("got out:", state(), page.eval(f"(() => {{ const me = window.__app.me, c = {CAR}, C = {CITY}; return {{ dist: +Math.hypot(me.x - C.x - c.st.pos.x, me.z - C.z - c.st.pos.z).toFixed(1), meY: +(me.y - C.y).toFixed(2) }}; }})()"))
page.shot("shots/car-out.png")
print("fps", page.eval("window.__fps(3)"))
errs = [e for e in page.console_errors() if "WARNING THREE" not in e]
print("console:", json.dumps(errs[-10:], indent=1))
page.close()
