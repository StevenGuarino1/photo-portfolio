import functools, http.server, os, sys, threading, time, json
G = sys.argv[1]; TAG = sys.argv[2]; EXTRA = sys.argv[3]
sys.path.insert(0, G); os.chdir(G)
from cdp import Page
OUT = os.path.join(G, "shots", "rz-torus", TAG); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.path.dirname(G)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
page = Page(1920, 1080)
try:
    page.goto(f"http://127.0.0.1:{srv.server_address[1]}/crowd-lab/v2/?quality=ultra&{EXTRA}&nocache={int(time.time())}", wait=5)
    t0 = time.time()
    while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
        time.sleep(0.5)
    page.eval("document.getElementById('enter').click()")
    time.sleep(9)
    T = "window.__app.regions.lobby.api.torus"
    print("torus:", page.eval(f"!!{T} && !!{T}.setNav"), "active:", page.eval(f"{T}.nav.active"))
    page.eval("window.__app.WX.setTime(15.5)")
    VIEWS = {  # setNav(th, latZ, h, yaw, pitch, flying)
        "walk-along": (0.0, -4, 0, 0.0, 0.10, False),
        "walk-up-ring": (0.0, -4, 0, 0.0, 0.55, False),
        "walk-across": (0.0, 0, 0, 0.0, 1.35, False),
        "walk-back": (0.0, -4, 0, 3.14159, 0.40, False),
        "fly-150": (0.6, 0, 150, 0.0, 0.45, True),
    }
    for name, v in VIEWS.items():
        a = ",".join(json.dumps(x) for x in v)
        page.eval(f"{T}.setNav({a})")
        time.sleep(4)
        page.shot(os.path.join(OUT, f"{name}.png"))
        print(name, "near", page.eval("(() => { const c = window.__app.camera || null; return c ? c.near : 'n/a'; })()"))
    errs = [e for e in page.console_errors() if "performance warning" not in e and "deprecated" not in e and "non-indexed" not in e and "no image data" not in e and "PCFSoft" not in e]
    print("errors:", errs[:8])
finally:
    page.close(); srv.shutdown()
