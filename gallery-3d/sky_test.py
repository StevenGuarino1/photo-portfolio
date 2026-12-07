"""Real night sky check (round 22): screenshots from the start spot at a given hour, looking up / around.
python -I sky_test.py [hour]   -> shots/sky-*.png"""
import functools, http.server, sys, threading, time
sys.path.insert(0, r"C:\Users\guari\Documents\photo-portfolio\gallery-3d")
from cdp import Page
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r"C:\Users\guari\Documents\photo-portfolio")
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
hour = float(sys.argv[1]) if len(sys.argv) > 1 else 23.5
p = Page(1400, 800)
p.goto(f"http://127.0.0.1:{srv.server_address[1]}/crowd-lab/v2/", wait=6)
for _ in range(60):
    if p.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"): break
    time.sleep(1)
p.eval("document.getElementById('enter').click()"); time.sleep(4)
day = int(sys.argv[2]) if len(sys.argv) > 2 else 2
p.eval(f"window.__app.WX.setMoonDay({day}); window.__app.WX.setTime({hour})"); time.sleep(10)
c = p.eval("(() => { const q = window.__app.camera.position; return [q.x, q.y, q.z]; })()"); print("cam", c)
for name, yaw, pitch in [("up-north", 3.14159, 1.0), ("up-south", 0.0, 1.0), ("zenith", 0.0, 1.5), ("street", 0.0, 0.05), ("street-n", 3.14159, 0.05)]:
    p.eval(f"window.__app.cam = {{ x: {c[0]}, y: {c[1] + 260}, z: {c[2]}, yaw: {yaw}, pitch: {pitch} }}"); time.sleep(2.5)
    p.shot(f"shots/sky-{name}-d{day}.png")
print("errors:", p.console_errors()[:6])
print(p.eval("JSON.stringify({ready: window.__app.WX.skyU.mwReady.value, stars: window.__app.WX.skyU.stars.value, moonVis: window.__app.WX.skyU.moonVis.value, illum: window.__app.WX.skyU.moonIllum.value, day: window.__app.WX.state.day, exp: window.__app.renderer.toneMappingExposure})"))
p.close()
