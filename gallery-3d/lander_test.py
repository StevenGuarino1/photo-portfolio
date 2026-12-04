"""Check the big lander (2026-12-04): looks from outside and inside, boarding,
walking about, the seat, cruise, and the autopilot to the sky city's pad and
home again (fast-forwarded by stepping its controls directly). Run from this
folder with the local server on :8000 (python build.py --test first).
  python lander_test.py [night]"""
import sys
import time

sys.path.insert(0, ".")
from cdp import Page

page = Page(1400, 800)
page.goto("http://localhost:8000/crowd-lab/v2/", wait=5)
page.eval("document.getElementById('enter').click()")
time.sleep(3)
night = "night" in sys.argv
sfx = "-night" if night else ""
page.eval(f"window.__app.WX.setTime({22 if night else 15.5})")
page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
  window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
L = "window.__app.regions.lobby.api.lander"
page.eval("window.__app.goTo('lobby', 'lander')")
time.sleep(3)
st = lambda: page.eval(f"(() => {{ const s = {L}.st; return {{ x: +s.pos.x.toFixed(1), y: +s.pos.y.toFixed(1), z: +s.pos.z.toFixed(1), v: +s.vel.length().toFixed(1), ap: s.ap, seated: s.seated, flying: s.flying, grounded: s.grounded, walk: [+s.walk.x.toFixed(2), +s.walk.z.toFixed(2)] }}; }})()")
# fast-forward: step the ship's controls n times at 1/30 s
ff = lambda secs, inp="{}": page.eval(f"(() => {{ for (let i = 0; i < {int(secs * 30)}; i++) {L}.drive(1 / 30, {inp}); return 1; }})()")

# 1. outside
for name, cam in {
    "front": (-6, 5, -36, 6, 5.5, -15),
    "side": (24, 3, -8, 6, 5, -15),
    "under": (10, 1.2, -22, 6, 3.5, -15),
    "spot": None,
}.items():
    if cam:
        page.eval(f"window.__look({', '.join(map(str, cam))})")
    else:
        page.eval("window.__app.cam = null")
    time.sleep(2)
    page.shot(f"shots/lander2-{name}{sfx}.png")

# 2. board: stand by the ladder, F
page.eval("window.__app.cam = null")
page.eval(f"(() => {{ const p = {L}.ladder(), me = window.__app.me; me.flying = false; me.x = p.x + 0.5; me.z = p.z; me.y = {L}.st.pos.y; }})()")
time.sleep(0.6)
page.eval(f"{L}.board()")
ff(2.5)
print("aboard", st())
time.sleep(1)
page.shot(f"shots/lander2-cabin-fwd{sfx}.png")
page.eval(f"{L}.st.walk.yaw = -1.6")
time.sleep(1)
page.shot(f"shots/lander2-cabin-side{sfx}.png")
page.eval(f"{L}.st.walk.yaw = Math.PI")
time.sleep(1)
page.shot(f"shots/lander2-cabin-back{sfx}.png")
# walk forward to the flight deck
page.eval(f"{L}.st.walk.yaw = 0")
ff(2.6, "{ pedal: 1 }")
print("walked", st())
time.sleep(0.8)
page.shot(f"shots/lander2-deck-walk{sfx}.png")
page.eval(f"{L}.board()")
print("sat", st())
time.sleep(1)
page.shot(f"shots/lander2-seat{sfx}.png")

# 3. autopilot to the pad
page.eval(f"{L}.engage('auto')")
ff(12)
print("climbing", st())
ff(25)
print("cruising", st())
page.eval(f"{L}.standUp()")
page.eval(f"{L}.st.walk.yaw = -1.5")
ff(0.1)
time.sleep(1)
page.shot(f"shots/lander2-cruise-window{sfx}.png")
page.eval(f"{L}.st.walk.x = 0; {L}.st.walk.z = -1.4; {L}.board(); {L}.st.view = 1")
ff(0.5)
time.sleep(1)
page.shot(f"shots/lander2-cruise-outside{sfx}.png")
page.eval(f"{L}.st.view = 0")
t_pad = 37
for i in range(16):
    ff(5)
    t_pad += 5
    s = st()
    if not s["ap"]:
        break
print("pad trip took about", t_pad, "s")
print("arrived", s, "pad", page.eval("(() => { const p = window.__app.regions.lobby.api.pad; return [Math.round(p.x), Math.round(p.y), Math.round(p.z)]; })()"))
page.eval(f"{L}.st.view = 1")
ff(0.3)
time.sleep(1.5)
page.shot(f"shots/lander2-on-pad{sfx}.png")
page.eval(f"{L}.st.view = 0")

# 4. and home again
if not s["ap"]:
    page.eval(f"{L}.engage('auto')")
    t_home = 0
    for i in range(60):
        ff(5)
        t_home += 5
        s = st()
        if not s["ap"]:
            break
    print("home", s, "took about", t_home, "s")

# 5. cruise from the ground for 25 s
page.eval(f"{L}.engage('cruise')")
ff(25)
print("cruise 25s", st())
page.eval(f"{L}.engage('cruise')")  # off again
print("fps", page.eval("window.__fps(2)"))
print([e for e in page.console_errors() if "THREE" not in e][-6:])
page.close()
