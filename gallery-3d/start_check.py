"""(12-10) Check the start: Ultra on localhost, standing on the Edgewalk (not falling), FPS-only readout.
python start_check.py -> shots/start.png"""
import sys, time
sys.path.insert(0, ".")
from cdp import Page
page = Page(1600, 900)
page.goto(f"http://localhost:8000/crowd-lab/v2/?nocache={int(time.time())}", wait=5)
t0 = time.time()
while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
page.eval("document.getElementById('enter').click()")
for k in range(3):
    time.sleep(3)
    print(page.eval("(() => { const m = window.__app.me, C = window.__app.regions.lobby.api.city; return { t: %d, x: +m.x.toFixed(1), y: +m.y.toFixed(1), z: +m.z.toFixed(1), promY: C.y + C.lipY - 150, tier: window.__app.tier, hud: document.getElementById('fpsHud').textContent }; })()" % k))
page.shot("shots/start.png")
page.close()
