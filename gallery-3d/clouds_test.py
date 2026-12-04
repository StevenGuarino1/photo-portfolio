"""Real clouds check (11-clouds.js): loads the test page, waits for the
clouds, then shots from the terrace, the hall and the sky city, by day
(or `night`, `storm`). Run from this folder with the local server on :8000
(python build.py --test first)."""
import json
import sys
import time

sys.path.insert(0, ".")
from cdp import Page

page = Page(1400, 800)
page.goto("http://localhost:8000/crowd-lab/v2/", wait=5)
page.eval("document.getElementById('enter').click()")
time.sleep(3)
hour = 22 if "night" in sys.argv else 8.5 if "morning" in sys.argv else 14
page.eval(f"window.__app.WX.setTime({hour})")
if "storm" in sys.argv:
    page.eval("window.__app.WX.setWeather && window.__app.WX.setWeather('storm')")
SPOTS = {
    "terrace": {"x": -19, "y": -4.4, "z": 30, "yaw": 1.87, "pitch": 0.12},
    "up": {"x": -19, "y": -4.4, "z": 30, "yaw": 1.2, "pitch": 0.75},
    "hall": {"x": -2, "y": 1.7, "z": 30, "yaw": 3.14159, "pitch": 0.2},
}
for k in range(40):
    st = page.eval("(() => { const c = window.CLOUDS_DEBUG || null; return null; })()")
    ready = page.eval("!!(window.__app.post && window.__app.post.clouds)")
    if ready:
        break
    page.eval("window.__app.cam = { x: -19, y: -4.4, z: 30, yaw: 1.87, pitch: 0.12 }")
    time.sleep(1)
print("clouds in chain:", ready, "after", k, "s")
suffix = "-night" if "night" in sys.argv else "-storm" if "storm" in sys.argv else "-morning" if "morning" in sys.argv else ""
for name, cam in SPOTS.items():
    page.eval(f"window.__app.cam = {json.dumps(cam)}")
    time.sleep(3)
    page.shot(f"shots/clouds-{name}{suffix}.png")
print("fps", page.eval("window.__fps(3)"))
# from the sky city, looking out over the edge
exec(open("city_test.py").read().split("SPOTS = {")[0].split('page.shot("shots/city-start.png")')[1])
page.eval("window.__cityCam(1700, 300, 40, 4000, 900, -600)")
time.sleep(4)
page.shot(f"shots/clouds-from-city{suffix}.png")
print("fps city", page.eval("window.__fps(3)"))
errs = [e for e in page.console_errors() if "WARNING THREE" not in e]
print("console:", json.dumps(errs[:12], indent=1))
page.close()
