"""Mound round guard (Claude 12-08): screenshots of Steven's KEPT district (apartment balcony, Wedge pad,
Sky Well rim, core towers) plus the new edge, so a change that moves or restyles the district shows up.
Run from this folder with the local server on :8000 (python build.py --test first).
  python keep_shots.py TAG          -> shots/keep/TAG/*.png
  python keep_shots.py TAG --vs OLD -> also prints how different each KEEP shot is from shots/keep/OLD
The KEEP spots look inward at the district, so the far background (dome, new land) barely enters them."""
import json
import math
import os
import sys
import time

sys.path.insert(0, ".")
from cdp import Page

TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
OLD = sys.argv[sys.argv.index("--vs") + 1] if "--vs" in sys.argv else None
OUT = f"shots/keep/{TAG}"
os.makedirs(OUT, exist_ok=True)

page = Page(1400, 800)
page.goto("http://localhost:8000/crowd-lab/v2/?nocache=" + str(int(time.time())), wait=5)
t0 = time.time()
while time.time() - t0 < 120 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
page.eval("document.getElementById('enter').click()")
time.sleep(6)
page.eval("window.__app.WX.setTime(15.5)")
page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
  window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
L = "window.__app.regions.lobby.api"
info = json.loads(page.eval(f"""JSON.stringify((() => {{
  const C = {L}.city, T = C.skyWell.tower, W = C.layout.WELL.c, p = C.skyWell.wedgePad.position.clone();
  C.skyWell.wedgePad.updateWorldMatrix(true, false); p.setFromMatrixPosition(C.skyWell.wedgePad.matrixWorld);
  return {{ cx: C.x, cy: C.y, cz: C.z, Dx: C.D.x, Dz: C.D.y, Px: C.P.x, Pz: C.P.y, R: C.R, RG: C.RG || C.R,
    lipY: C.lipY || 0, m650: C.moundY ? C.moundY((C.RG || C.R) - 650) : 0, tu: T.u, tv: T.v, ty: T.y, wu: W[0], wv: W[1], wp: [p.x, p.y, p.z] }};
}})())"""))
I = info
xyz = lambda u, v, y: (I["cx"] + I["Dx"] * u + I["Px"] * v, I["cy"] + y, I["cz"] + I["Dz"] * u + I["Pz"] * v)
tu, tv, ty, wu, wv = I["tu"], I["tv"], I["ty"], I["wu"], I["wv"]
du, dv = wu - tu, wv - tv
l = (du * du + dv * dv) ** 0.5
du, dv = du / l, dv / l
wp = I["wp"]
KEEP = {
    # on the teak terrace, looking into the well
    "balcony": (*xyz(tu + du * 21, tv + dv * 21, ty + 1.7), *xyz(wu, wv, ty - 40)),
    # behind the Wedge pad, looking at it and the tower
    "wedge": (wp[0] + 14, wp[1] + 6, wp[2] + 14, wp[0], wp[1], wp[2]),
    # across the well from the tower, looking back at it
    "well-rim": (*xyz(wu - du * 180 + dv * 120, wv - dv * 180 - du * 120, 90), *xyz(tu, tv, ty - 20)),
    # core towers from the plaza edge, looking at the centre
    "core": (*xyz(-700, -420, 90), *xyz(0, 0, 110)),
}
RG = I["RG"]
gh = lambda u, v: float(page.eval(f"{L}.city.H({u}, {v})"))  # ground height (city-local) at u, v
VA = float(page.eval(f"{L}.city.valleys[0]")) * 3.14159265 / 180  # (Claude 12-08) the forest valley axis (C.valleys from the land plan)
vu, vv = math.cos(VA), math.sin(VA)
NEW = {
    # the new edge seen from inside, and the whole city from above
    "edge-in": (*xyz(0, -(RG - 650), gh(0, -(RG - 650)) + 40), *xyz(0, -(RG + 400), I["lipY"] - 120)),
    "lip": (*xyz(-300, -(RG - 160), gh(-300, -(RG - 160)) + 2), *xyz(-300, -(RG + 2000), I["lipY"] - 300)),
    "airlock": (*xyz(RG - 260, 60, gh(RG - 260, 60) + 20), *xyz(RG + 40, 0, I["lipY"] + 2)),
    # standing on a valley floor 1.8 km out, looking up the valley at the core
    "valley": (*xyz(vu * 1800, vv * 1800, gh(vu * 1800, vv * 1800) + 2), *xyz(0, 0, 200)),
    "pad": (*xyz(RG + 150, -70, I["lipY"] + 30), *xyz(RG - 10, 0, I["lipY"])),
    "oblique": (*xyz(-RG * 0.2, -RG * 1.25, 420), *xyz(0, 0, -150)),
    "above": (*xyz(RG * 1.3, RG * 0.4, 2200), *xyz(0, 0, -200)),
    "under": (*xyz(RG * 1.6, 0, -900), *xyz(0, 0, -300)),
}
for name, (x, y, z, tx, ty2, tz) in {**KEEP, **NEW}.items():
    page.eval(f"window.__look({x}, {y}, {z}, {tx}, {ty2}, {tz})")
    time.sleep(3)
    page.shot(f"{OUT}/{name}.png")
print("info", {k: round(v, 1) if isinstance(v, float) else v for k, v in I.items() if k in ("R", "RG", "lipY")})
print("errors", [e for e in page.console_errors() if "THREE" not in e and "performance warning" not in e][-6:])
page.close()

if OLD:
    from PIL import Image, ImageChops, ImageStat
    for name in KEEP:
        a, b = f"shots/keep/{OLD}/{name}.png", f"{OUT}/{name}.png"
        if not (os.path.exists(a) and os.path.exists(b)):
            continue
        d = ImageChops.difference(Image.open(a).convert("L"), Image.open(b).convert("L"))
        mean = ImageStat.Stat(d).mean[0]
        big = sum(1 for px in d.getdata() if px > 40) / (d.width * d.height)
        print(f"{name}: mean diff {mean:.1f}, changed px {big * 100:.1f}%  {'OK' if big < 0.03 else 'LOOK'}")
