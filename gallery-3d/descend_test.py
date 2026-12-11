"""Descent check (Claude 12-10): after loading, drop below 5 km (ground lights switch on) and look around: any
shader compiled now shows as a program-count jump and a freeze. python -I descend_test.py ["url flags"]"""
import functools, http.server, os, sys, threading, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from cdp import Page
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.path.dirname(HERE)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
page = Page(1920, 1080)
try:
    page.goto(f"http://127.0.0.1:{srv.server_address[1]}/crowd-lab/v2/?quality=ultra&perf=1&{sys.argv[1] if len(sys.argv) > 1 else ''}&nocache={int(time.time())}", wait=3)
    t0 = time.time()
    while time.time() - t0 < 150 and not page.eval("document.getElementById('loadbar')?.firstElementChild?.style.width === '100%' && !document.getElementById('enter').disabled"):
        time.sleep(0.5)
    page.eval("document.getElementById('enter').click()"); time.sleep(4)
    page.eval("(() => { const t = window.__app.regions.lobby.api.torus; if (t && t.nav) t.nav.active = false; window.__app.me.flying = true; return 1; })()")
    P = lambda: page.eval("window.__app.renderer.info.programs.length")
    p0 = P()
    page.eval("window.__app.WX.setTime(15.5)")
    C = page.eval("(() => { const C = window.__app.regions.lobby.api.city; return [C.x, C.y, C.z]; })()")
    # stand-in views below 5 km: over the gallery looking at the sky city, up, around; then low over the ground
    views = [(0, 3000, 0, C[0], C[1], C[2]), (0, 3000, 0, 0, 9000, 1), (0, 3000, 0, 4000, 2000, 0), (0, 3000, 0, -4000, 2000, 0),
             (0, 3000, 0, 0, 2000, 4000), (0, 3000, 0, 0, 2000, -4000), (0, 120, 0, 600, 60, 300), (0, 120, 0, -600, 80, -300)]
    page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const m = window.__app.me; m.x = x; m.y = y; m.z = z; m.flying = true;
      const dx = tx - x, dy = ty - y, dz = tz - z; window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
    T = page.eval("(() => { const t = window.__app.regions.lobby.api.torus; return t ? [t.center.x, t.center.y, t.center.z] : null; })()")
    if T: views = [(0, 3000, 0, T[0], T[1], T[2]), (0, 400, 0, T[0], T[1], T[2]), (0, 400, 0, C[0], C[1], C[2])] + views
    os.makedirs(os.path.join(HERE, "shots", "descend"), exist_ok=True)
    tag = (sys.argv[1] if len(sys.argv) > 1 else "").replace("=", "").replace("&", "_") or "default"
    for i, v in enumerate(views):
        page.eval(f"window.__look({','.join(str(a) for a in v)})"); time.sleep(2.5)
        if i < 3: page.shot(os.path.join(HERE, "shots", "descend", f"{tag}-{i}.png"))
        print(f"  view {v[:3]} -> programs {P()}  lights on: {page.eval('window.__app.me.y < 5000')}")
    page.eval("window.__look(%f, %f, %f, %f, %f, %f)" % (C[0] + 3000, C[1] + 200, C[2], C[0], C[1], C[2])); time.sleep(3)
    print(f"  back up near the sky city -> programs {P()}")
    fr = [e for e in page.console_errors() if "FREEZE" in e and "[play]" in e]
    print(f"programs after load {p0}, after descent {P()}  (+{P() - p0}); freezes in play: {len(fr)}")
    for e in fr[:8]: print("   ", e[:170])
finally:
    page.close(); srv.shutdown()
