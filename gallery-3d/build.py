"""Join the page's pieces into one file, with the photo data from the
site's photos.js baked in, and copy the photos it needs.

  python build.py            -> out/index.html (+ img/, full/)
  python build.py --test     -> also a copy with test hooks in crowd-lab/v2
"""
import glob
import json
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)  # the portfolio repo this folder sits in
OUT = os.path.join(HERE, "out")


def photo_data():
    src = open(os.path.join(SITE, "js", "photos.js"), encoding="utf-8").read()
    out = []
    for block in re.findall(r"\{[^{}]*\}", src):
        f = re.search(r'file: "photos/([^"]+)\.jpg"', block)
        if not f:
            continue
        get = lambda k: (re.search(k + r': "?([^",\n]+)"?', block) or [None, ""])[1].strip()
        shutter = get("shutter")
        if shutter and not shutter.endswith("s"):
            shutter += " s"
        elif shutter.endswith("s") and not shutter.endswith(" s"):
            shutter = shutter[:-1] + " s"
        date = get("dateTaken")
        out.append({
            "stem": f.group(1),
            "title": get("title"),
            "category": get("category"),
            "w": int(get("width")),
            "h": int(get("height")),
            "settings": " · ".join(x for x in [get("aperture"), shutter, ("ISO " + get("iso")) if get("iso") else ""] if x),
            "year": date[:4] if date else "",
            "alt": get("alt"),
            "caption": "",
        })
    return out


def build(test=False):
    # Only .html/.js: installer backups (*.bak) in src/ were being bundled too, declaring everything twice (12-09).
    parts = sorted(p for p in glob.glob(os.path.join(HERE, "src", "*")) if p.endswith((".html", ".js")))
    head = open(parts[0], encoding="utf-8").read()
    js = "\n".join(open(p, encoding="utf-8").read() for p in parts[1:])
    # (Claude 12-09) The crown building kit is ONE shared library: crown-lab/crown-kit.js is used as-is by the lab and
    # appended here (export dropped) so the game calls makeCrownKit(THREE, {seed}) without a copy to keep in sync.
    kit_js = os.path.join(HERE, "..", "crown-lab", "crown-kit.js")
    if os.path.exists(kit_js):
        js += "\n" + open(kit_js, encoding="utf-8").read().replace("export function makeCrownKit", "function makeCrownKit", 1)
    photos = photo_data()
    js = js.replace("/*PHOTOS*/[]", json.dumps(photos, ensure_ascii=False))
    importmap = """<script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/",
      "postprocessing": "https://esm.sh/*postprocessing@6.39.6",
      "@takram/three-geospatial": "https://esm.sh/*@takram/three-geospatial@0.9.1",
      "@takram/three-geospatial/": "https://esm.sh/*@takram/three-geospatial@0.9.1/",
      "@takram/three-atmosphere": "https://esm.sh/*@takram/three-atmosphere@0.19.1",
      "@takram/three-atmosphere/": "https://esm.sh/*@takram/three-atmosphere@0.19.1/",
      "@takram/three-clouds": "https://esm.sh/*@takram/three-clouds@0.7.6",
      "@takram/three-clouds/": "https://esm.sh/*@takram/three-clouds@0.7.6/",
      "tiny-invariant": "https://esm.sh/tiny-invariant@1.3.3",
      "url-join": "https://esm.sh/url-join@5.0.0",
      "astronomy-engine": "https://esm.sh/astronomy-engine@2.1.19",
      "@petamoriken/float16": "https://esm.sh/@petamoriken/float16@3.9.3",
      "@dimforge/rapier3d-compat": "https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs"
    }
  }
</script>
"""
    page = head + "\n" + importmap + '<script type="module">\n' + js + "\n</script>\n"
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8", newline="\n").write(page)
    for d, src in (("img", os.path.join(SITE, "photos", "thumbs", "{}-1200.jpg")), ("full", os.path.join(SITE, "photos", "{}.jpg"))):
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
        for p in photos:
            dst = os.path.join(OUT, d, p["stem"] + ".jpg")
            if not os.path.exists(dst):
                shutil.copy(src.format(p["stem"]), dst)
    # Surface textures (CC0, from ambientCG; see tex/CREDITS.txt).
    tex_src = os.path.join(HERE, "tex")
    if os.path.isdir(tex_src):
        shutil.copytree(tex_src, os.path.join(OUT, "tex"), dirs_exist_ok=True)
    # Building kits (CC0, Quaternius; packed by kit_pack.py) for the Old Quarter's houses.
    kit_src = os.path.join(HERE, "kit")
    if os.path.isdir(kit_src):
        shutil.copytree(kit_src, os.path.join(OUT, "kit"), dirs_exist_ok=True)
    # The dashboard screen's pictures (public-safe tabs only; see dash_snap.py).
    dash_src = os.path.join(HERE, "dash")
    if os.path.isdir(dash_src):
        os.makedirs(os.path.join(OUT, "dash"), exist_ok=True)
        for f in glob.glob(os.path.join(dash_src, "*.jpg")):
            shutil.copy(f, os.path.join(OUT, "dash", os.path.basename(f)))
    if test:
        lab = os.path.join(SITE, "crowd-lab", "v2")
        os.makedirs(lab, exist_ok=True)
        hook = open(os.path.join(HERE, "testhook.html"), encoding="utf-8").read()
        open(os.path.join(lab, "index.html"), "w", encoding="utf-8", newline="\n").write(hook + page.replace(
            "renderer.setAnimationLoop(frame);",
            "renderer.setAnimationLoop(frame);\n  window.__app = { regions, doors, me, camera, renderer, goTo, enter, buildRegion, settings, get here() { return here; }, setQuality, frame, TIERS, get tier() { return tierName; }, get audio() { return audio; }, set cam(v) { camOverride = v; }, get WX() { return WX; }, get post() { return post; }, get clouds() { return CLOUDS; }, get gpuMs() { return gpuTimer.supported ? gpuTimer.ema : -1; }, get zoneWarm() { return lowWarmDone; } };"))
        for d in ("img", "full"):
            dd = os.path.join(lab, d)
            if not os.path.exists(dd):
                shutil.copytree(os.path.join(OUT, d), dd)
        if os.path.isdir(os.path.join(OUT, "tex")):
            shutil.copytree(os.path.join(OUT, "tex"), os.path.join(lab, "tex"), dirs_exist_ok=True)
        if os.path.isdir(os.path.join(OUT, "dash")):
            shutil.copytree(os.path.join(OUT, "dash"), os.path.join(lab, "dash"), dirs_exist_ok=True)
        if os.path.isdir(os.path.join(OUT, "kit")):
            shutil.copytree(os.path.join(OUT, "kit"), os.path.join(lab, "kit"), dirs_exist_ok=True)
    print("built", len(page) // 1024, "KB,", len(photos), "photos")


if __name__ == "__main__":
    build("--test" in sys.argv)
