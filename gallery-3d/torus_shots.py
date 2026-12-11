"""Reusable Stanford Torus visual + console + GPU check script.

Usage:
  python -I torus_shots.py [TAG] [ultra|high] [--rz] [--meridian] [--road] [--night]

Defaults to capturing the full verification suite into gallery-3d/shots/torus/<TAG>/.
Starts an in-process HTTP server on a free port and cleanly closes headless Chrome on exit.
"""
import functools
import http.server
import math
import os
import re
import statistics
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from cdp import Page

args = [a for a in sys.argv[1:] if not a.startswith("--")]
flags = set(a for a in sys.argv[1:] if a.startswith("--"))
TAG = args[0] if len(args) > 0 else "latest"
TIER = args[1] if len(args) > 1 else "ultra"
USE_RZ = "--rz" in flags
ONLY = {f.lstrip("-") for f in flags if f in ("--meridian", "--road", "--spire", "--night")}

OUT = os.path.join(HERE, "shots", "torus", TAG)
os.makedirs(OUT, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=SITE)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, port


srv, port = start_server()
page = Page(1600, 900)
try:
    rz_q = "&rz=1" if USE_RZ else ""
    page.goto(f"http://127.0.0.1:{port}/crowd-lab/v2/?quality={TIER}{rz_q}&nocache={int(time.time())}", wait=5)
    t0 = time.time()
    while time.time() - t0 < 150 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
        time.sleep(0.5)
    page.eval("document.getElementById('enter').click()")
    time.sleep(5)

    def want(group):
        return (not ONLY) or (group in ONLY)

    if want("meridian"):
        page.eval("window.__app.WX.setTime(15.6)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "01-meridian-square-day.png"))

        # Street-level boulevard view showing arched colonnades, awnings, cafes, sedum tramway & basalt lane
        page.eval("window.__app.regions.lobby.api.torus.setNav(-0.048, -28, 0.22, -0.14, 0.08, false)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "02-meridian-boulevard-day.png"))

        # High flight view over Meridian Core showing split-blade atrium towers, oval towers, overpasses & spire
        page.eval("window.__app.regions.lobby.api.torus.setNav(-0.085, 0, 108, 0, 0.08, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "03-meridian-flight-day.png"))

    if want("road"):
        page.eval("window.__app.WX.setTime(15.6)")
        # 180 deg Upside-down Deep Reservoir Twin-Arch Bridge scenic highway shot!
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({math.pi - 0.14}, 10, 12, 0.02, 0.08, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "04-reservoir-bridge-180.png"))

        # Hanging Terraces Cliffside Cornice S-Curve scenic road shot (48 deg)!
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({42 * math.pi / 180}, 86, 22, -0.10, 0.04, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "05-cliffside-cornice-road.png"))

    if want("spire"):
        page.eval("window.__app.WX.setTime(15.6)")
        spoke1 = 30.0 * math.pi / 180.0
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({spoke1 - 0.065}, -48, 18, -0.25, 0.26, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "06-spire-roundabout.png"))

    if want("night"):
        page.eval("window.__app.WX.setTime(22.2)")
        page.eval("window.__app.regions.lobby.api.torus.setNav(-0.028, -22, 0.22, -0.06, 0.10, false)")
        time.sleep(3.0)
        page.shot(os.path.join(OUT, "07-meridian-night.png"))

    # GPU readout back at Meridian Square
    page.eval("window.__app.WX.setTime(15.6)")
    page.eval("window.__app.regions.lobby.api.torus.enterNav(window.__app.me, true)")
    time.sleep(2.0)
    gpu = []
    for _ in range(8):
        m = re.search(r"GPU ([\d.]+)ms", page.eval("(document.getElementById('fpsHud') || {dataset:{}}).dataset.full || ''"))
        if m:
            gpu.append(float(m.group(1)))
        time.sleep(0.35)
    print("GPU median:", statistics.median(gpu) if gpu else None, "ms")
    errs = [e for e in page.console_errors() if "performance warning" not in e.lower() and "deprecated" not in e.lower() and "toNonIndexed" not in e and "PCFSoftShadowMap" not in e and "no image data" not in e and "404" not in e]
    print("Console errors:", errs[:10])
    print("Saved shots in:", OUT)
finally:
    page.close()
    srv.shutdown()
