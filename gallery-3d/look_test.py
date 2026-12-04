"""Look check for the lander and the Gate: screenshots from fixed spots,
by day (or `night`), plus the lander lifting off. Run from this folder with
the local server on :8000 (python build.py --test first).
  python look_test.py [night] [spot ...]"""
import json
import math
import sys
import time

sys.path.insert(0, ".")
from cdp import Page

page = Page(1400, 800)
page.goto("http://localhost:8000/crowd-lab/v2/", wait=5)
page.eval("document.getElementById('enter').click()")
time.sleep(3)
night = "night" in sys.argv
page.eval(f"window.__app.WX.setTime({22 if night else 15.5})")
ONLY = [a for a in sys.argv[1:] if a != "night"]
# a camera at world (x, y, z) looking at (tx, ty, tz)
page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
  window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
L = "window.__app.regions.lobby.api"
pad = page.eval(f"(() => {{ const p = {L}.pad, C = {L}.city; return {{ x: p.x, y: p.y, z: p.z, cx: C.x, cy: C.y, cz: C.z, R: C.R, Dx: C.D.x, Dz: C.D.y, Px: C.P.x, Pz: C.P.y }}; }})()")
uv = lambda u, v, y: (pad["cx"] + pad["Dx"] * u + pad["Px"] * v, pad["cy"] + y, pad["cz"] + pad["Dz"] * u + pad["Pz"] * v)
R = pad["R"]
SPOTS = {
    "lander": (13, 2.2, 3, 5, 3, -6.5),
    "lander-low": (8.5, 0.6, -2, 5, 3.2, -6.5),
    "lander-cockpit": (5.0, 4.4, -6.2, 5.6, 4.2, -9),
    "gate-approach": (*uv(R + 330, 40, 60), *uv(R + 60, 0, 30)),
    "gate-pad": (*uv(R + 150, -22, 32), *uv(R, 0, 32)),
    "gate-inside": (*uv(R - 420, 18, 4), *uv(R, 0, 18)),
    "gate-ramp": (*uv(R - 160, 24, 16), *uv(R - 20, 0, 26)),
}
for name, (x, y, z, tx, ty, tz) in SPOTS.items():
    if ONLY and name not in ONLY:
        continue
    page.eval(f"window.__look({x}, {y}, {z}, {tx}, {ty}, {tz})")
    time.sleep(2.5)
    page.shot(f"shots/look-{name}{'-night' if night else ''}.png")
# the lander lifting off, seen from the forecourt
if not ONLY or "liftoff" in ONLY:
    key = lambda code, down=True: page.eval(f"window.dispatchEvent(new KeyboardEvent('{'keydown' if down else 'keyup'}', {{ code: '{code}' }}))")
    page.eval("window.__app.cam = null")
    page.eval(f"(() => {{ const s = {L}.lander.st, me = window.__app.me; me.flying = false; me.x = s.pos.x; me.z = s.pos.z + 0.3; me.y = s.pos.y; }})()")
    time.sleep(1)
    key("KeyF"); key("KeyF", False)
    time.sleep(2.2)
    key("Space")
    time.sleep(1.6)
    page.eval("window.__look(16, 2.5, 6, 5, 4, -6.5)")
    time.sleep(0.6)
    page.shot(f"shots/look-liftoff{'-night' if night else ''}.png")
    print("lander", page.eval(f"(() => {{ const s = {L}.lander.st; return {{ y: +s.pos.y.toFixed(2), main: +s.main.toFixed(2), flying: s.flying }}; }})()"))
    key("Space", False)
print("fps", page.eval("window.__fps(2)"))
print([e for e in page.console_errors() if "THREE" not in e][-6:])
page.close()
