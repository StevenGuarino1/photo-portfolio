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
ONLY = {f.lstrip("-") for f in flags if f in ("--meridian", "--road", "--spire", "--night", "--terraces", "--ring")}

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
    time.sleep(8)

    def want(group):
        return (not ONLY) or (group in ONLY)

    if want("meridian"):
        page.eval("window.__app.WX.setTime(15.6)")
        time.sleep(2.5)
        # 01: Frame-1 Spawn Vista (West Meridian Square -> Water Pavilion -> Arch Bridge -> East Gate -> Spoke 1)
        page.shot(os.path.join(OUT, "01-meridian-spawn-day.png"))

        # 02: High Aerial Overview showing S-curved boulevards, roundabouts, Arch Bridge, Halo & Twin-Blade!
        page.eval("window.__app.regions.lobby.api.torus.setNav(-0.22, -45, 195, -0.08, -0.18, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "02-meridian-overview-day.png"))

        # 03: Mid-Air Flight View approaching Sky-Oculus Halo (+215 m), Twin-Blade Needle's Eye & Sky-Garden Ribbon!
        page.eval("window.__app.regions.lobby.api.torus.setNav(-0.18, -55, 140, 0.08, 0.14, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "03-meridian-sky-flight.png"))

        # 04: Low-Altitude Flight Threading under Grand Valley Arch Bridge (+20 m) toward East Aerial Gate (+140 m)!
        page.eval("window.__app.regions.lobby.api.torus.setNav(0.06, 0, 12, 0.0, 0.14, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "04-arch-bridge-east-gate.png"))

    if want("road"):
        page.eval("window.__app.WX.setTime(15.6)")
        # 05: West Cliff Hairpin & North Cliff Terrace Drive (+22 m) + West Roundabout!
        page.eval("window.__app.regions.lobby.api.torus.setNav(-0.33, -155, 42, -0.35, -0.12, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "05-west-hairpin-cliff-drive.png"))

        # 06: South Market Curved Crescent, Cafe Piazza, P3 Living-Roof Pergola & South Hill Glass Lifts!
        page.eval("window.__app.regions.lobby.api.torus.setNav(-0.14, 145, 42, -0.22, -0.18, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "06-south-market-pergola.png"))

    if want("terraces"):
        page.eval("window.__app.WX.setTime(15.6)")
        d1c = 45.0 * math.pi / 180.0
        # 08: High Aerial Overview of District 1 Hanging Terraces (Spoke 1 -> Cascade Gorge -> 3 Sky-Arches!)
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({d1c - 0.22}, -35, 145, -0.05, -0.18, true)")
        time.sleep(3.5)
        page.shot(os.path.join(OUT, "08-terraces-overview-day.png"))

        # 09: Mid-Canyon Flight toward the +118 m Sky-Waterfall Arch, Cascade Lagoon & Terraced Towers!
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({d1c - 0.14}, -18, 92, 0.0, -0.06, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "09-terraces-waterfall-arch.png"))

        # 10: North Cliff Arch-Tunnel Cornice Drive (+24 m) approaching Illuminated Building-Arch Tunnel!
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({d1c - 0.11}, -244, 30, 0.0, 0.02, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "10-terraces-cliff-tunnel.png"))

        # 11: Cascade Village Square & Lagoon Waterfront looking up through the Hanging-Garden Canyon!
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({d1c + 0.03}, 78, 8, -0.45, 0.26, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "11-terraces-village-lagoon.png"))

    if want("ring"):
        page.eval("window.__app.WX.setTime(15.6)")
        deg = math.pi / 180.0
        # 12: D2 Sunward Agri-Terraces (Conservatories, Vineyards, Canals, Spoke 2 Hub)
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({78 * deg}, -35, 85, 0.0, -0.16, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "12-d2-agri-terraces.png"))

        # 13: D3 Hydro-Stacks & Freight Spoke (Vertical Bio-Towers, +14m Viaduct, Elevated Pipe-Bridges)
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({122 * deg}, 0, 58, 0.0, -0.06, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "13-d3-hydro-stacks.png"))

        # 14: D4 Deep Reservoir & Forest Reserve (Fjord Islands, Eco-Lodge, Waterfalls, Twin-Arch Bridge)
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({167 * deg}, -25, 78, 0.04, -0.16, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "14-d4-deep-reservoir.png"))

        # 15: D5 North Commons & Earth Archive (Rotunda, Armillary Core, Observatory Spire, Campus Quads)
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({215 * deg}, -15, 88, 0.0, -0.16, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "15-d5-earth-archive.png"))

        # 16: D6 The Foundry & Hull Works (Straddling Gantry Cranes, 92m Orbital Shuttle Drydock, Cathedrals)
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({256 * deg}, 20, 68, 0.06, -0.14, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "16-d6-foundry-shipworks.png"))

        # 17: D7 Westgate Crew Quarter (Night-Market Arcade, Sports Commons, Warm Superblocks -> Meridian Gate)
        page.eval(f"window.__app.regions.lobby.api.torus.setNav({304 * deg}, 15, 76, 0.0, -0.16, true)")
        time.sleep(2.5)
        page.shot(os.path.join(OUT, "17-d7-westgate-quarter.png"))

    if want("night"):
        page.eval("window.__app.WX.setTime(22.2)")
        page.eval("window.__app.regions.lobby.api.torus.setNav(-0.070, 0, 0.26, 0.0, 0.18, false)")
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
