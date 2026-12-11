"""Render the Sky City base booster (base-lab/spec.json) from four fixed views, headless.

Usage:  python -I base-lab/base_lab.py [TAG] [SPEC.json]
Writes base-lab/shots/<TAG>/{side,sketch-angle,from-below,close-wall}.jpg and a 2x2 sheet.jpg.
(Claude 12-11) Edit spec.json and rerun; ~10 s a round.
"""
import base64
import functools
import http.server
import json
import os
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(SITE, "gallery-3d"))
from cdp import Page  # noqa: E402

TAG = sys.argv[1] if len(sys.argv) > 1 else "latest"
SPEC = sys.argv[2] if len(sys.argv) > 2 else "spec.json"   # optional: render a variant spec file
OUT = os.path.join(HERE, "shots", TAG)
os.makedirs(OUT, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=SITE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
page = Page(1200, 800)
try:
    page.goto(f"http://127.0.0.1:{srv.server_address[1]}/base-lab/index.html?{int(time.time())}", wait=2)
    t0 = time.time()
    while time.time() - t0 < 30 and not page.eval("!!window.__ready"):
        time.sleep(0.3)
    spec = json.load(open(os.path.join(HERE, SPEC), encoding="utf-8"))
    res = page.eval(f"window.renderViews({json.dumps(spec)})")
    print("bounds", res["info"])
    paths = []
    for name, url in res["out"]:
        p = os.path.join(OUT, name + ".jpg")
        open(p, "wb").write(base64.b64decode(url.split(",", 1)[1]))
        paths.append(p)
    errs = page.console_errors()
    if errs:
        print("console errors:", errs)
finally:
    page.close()
    srv.shutdown()

try:
    from PIL import Image
    ims = [Image.open(p) for p in paths]
    w, h = ims[0].size
    sheet = Image.new("RGB", (w * 2, h * 2))
    for i, im in enumerate(ims):
        sheet.paste(im, ((i % 2) * w, (i // 2) * h))
    sheet = sheet.resize((w, h))
    sheet.save(os.path.join(OUT, "sheet.jpg"), quality=88)
    print("sheet", os.path.join(OUT, "sheet.jpg"))
except ImportError:
    print("no PIL; views in", OUT)
