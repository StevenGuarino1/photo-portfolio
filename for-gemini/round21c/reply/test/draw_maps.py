# Draw top-down maps of layout_out.json for the two real patches in round21c/realpatch.json.
# Grey = sidewalks, light = lots, dark = buildings, red = alleys, magenta = problem spots.
import json, sys
from PIL import Image, ImageDraw

out = json.load(open("layout_out.json"))
patch = json.load(open("../../realpatch.json"))
PX = 3.0  # pixels per metre

for name in ("old", "down"):
    nodes = patch[name]["nodes"]
    us = [n[0] for n in nodes]; vs = [n[1] for n in nodes]
    u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
    W, H = int((u1 - u0) * PX), int((v1 - v0) * PX)
    img = Image.new("RGB", (W, H), (34, 36, 40))
    d = ImageDraw.Draw(img)
    tf = lambda p: ((p[0] - u0) * PX, (v1 - p[1]) * PX)
    def inside(poly):
        return any(u0 - 30 < p[0] < u1 + 30 and v0 - 30 < p[1] < v1 + 30 for p in poly)
    for sws in out["streets"]:
        for sw in sws:
            if len(sw) >= 3 and inside(sw): d.polygon([tf(p) for p in sw], fill=(120, 120, 120))
    for l in out["lots"]:
        if len(l["p"]) >= 3 and inside(l["p"]): d.polygon([tf(p) for p in l["p"]], fill=(205, 196, 170), outline=(90, 90, 90))
    for b in out["b"]:
        if len(b) >= 3 and inside(b): d.polygon([tf(p) for p in b], fill=(70, 85, 120), outline=(20, 20, 30))
    for a in out["alleys"]:
        pts = [tf(p) for p in a["pts"]]
        if len(pts) >= 2 and inside(a["pts"]): d.line(pts, fill=(220, 60, 60), width=int(a["width"] * PX))
    for pr in out["problems"]:
        x, y = tf(pr["at"])
        if 0 <= x < W and 0 <= y < H: d.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(255, 0, 255), width=2)
    img.save(f"map-{name}.png")
    print(name, W, H)
