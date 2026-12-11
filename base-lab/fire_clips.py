"""Render the booster fire options as short looping GIFs, headless.

Usage:  python -I base-lab/fire_clips.py [TAG] [modes, e.g. 123]
Writes base-lab/shots/<TAG>/fire-<mode>.gif (side view + from below, side by side, 2 s loop).
(Claude 12-11) Modes: 1 steady burn, 2 pulse drive, 3 idle hover (see FIRE in index.html).
"""
import base64
import functools
import http.server
import io
import json
import os
import sys
import threading
import time

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(SITE, "gallery-3d"))
from cdp import Page  # noqa: E402

TAG = sys.argv[1] if len(sys.argv) > 1 else "fire"
MODES = [int(c) for c in (sys.argv[2] if len(sys.argv) > 2 else "123")]
OUT = os.path.join(HERE, "shots", TAG)
os.makedirs(OUT, exist_ok=True)
VIEWS = [
    {"p": [13000, -3000, 0], "t": [0, -3400, 0]},       # side, a little below the rim
    {"p": [6500, -9500, 5500], "t": [0, -2600, 0]},      # from below
]
N, DT = 24, 1 / 12


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def img(url):
    return Image.open(io.BytesIO(base64.b64decode(url.split(",", 1)[1]))).convert("RGB")


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=SITE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
page = Page(720, 480)
try:
    page.goto(f"http://127.0.0.1:{srv.server_address[1]}/base-lab/index.html?{int(time.time())}", wait=2)
    t0 = time.time()
    while time.time() - t0 < 30 and not page.eval("!!window.__ready"):
        time.sleep(0.3)
    spec = json.load(open(os.path.join(HERE, "spec.json"), encoding="utf-8"))
    for m in MODES:
        clips = [page.eval(f"window.renderFrames({json.dumps(spec)}, {m}, {json.dumps(v)}, {N}, {DT})", timeout=120) for v in VIEWS]
        frames = []
        for i in range(N):
            a, b = img(clips[0][i]), img(clips[1][i])
            f = Image.new("RGB", (a.width * 2, a.height))
            f.paste(a, (0, 0)); f.paste(b, (a.width, 0))
            frames.append(f.resize((a.width, a.height // 2 * 1)).resize((960, 320)))
        p = os.path.join(OUT, f"fire-{m}.gif")
        frames[0].save(p, save_all=True, append_images=frames[1:], duration=int(DT * 1000), loop=0)
        frames[0].save(os.path.join(OUT, f"fire-{m}.jpg"), quality=88)
        print("wrote", p)
    errs = [e for e in page.console_errors() if "404" not in e]
    if errs:
        print("console errors:", errs)
finally:
    page.close()
    srv.shutdown()
