"""Make a web-ready copy of the Quaternius Medieval Village MegaKit (CC0) for the city.

  python kit_pack.py <pack glTF folder> [out folder]   (default out: gallery-3d/kit/medieval)

Keeps only the pieces the house generator uses, shrinks the 2048 px PNG textures to 1024 px
JPGs (roughness/ORM to 512) and points the .gltf files at the new names.
"""
import json
import os
import re
import shutil
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
KEEP = re.compile(r"^(Wall_|Window_|WindowShutters_|Door_|DoorFrame_|Prop_Support|Corner_Exterior|Roof_RoundTiles_|Roof_Front_Brick"
                  r"|Prop_Chimney|Prop_Vine|Overhang_|Balcony_|Floor_Wood)")


def tex_name(png):
    return os.path.splitext(png)[0] + ".jpg"


def main(src, out):
    os.makedirs(out, exist_ok=True)
    used = set()
    n = 0
    for f in sorted(os.listdir(src)):
        if not f.endswith(".gltf") or not KEEP.match(f):
            continue
        g = json.load(open(os.path.join(src, f), encoding="utf-8"))
        for im in g.get("images", []):
            used.add(im["uri"])
            im["uri"], im["mimeType"] = tex_name(im["uri"]), "image/jpeg"
        for b in g.get("buffers", []):
            shutil.copy(os.path.join(src, b["uri"]), os.path.join(out, b["uri"]))
        json.dump(g, open(os.path.join(out, f), "w", encoding="utf-8"), separators=(",", ":"))
        n += 1
    for png in sorted(used):
        im = Image.open(os.path.join(src, png)).convert("RGB")
        small = 512 if re.search(r"Roughness|ORM", png) else 1024
        im.resize((small, small), Image.LANCZOS).save(os.path.join(out, tex_name(png)), quality=88 if "Normal" in png else 82)
    lic = os.path.join(os.path.dirname(src), "License_Standard.txt")
    if os.path.exists(lic):
        shutil.copy(lic, os.path.join(out, "LICENSE-Quaternius-CC0.txt"))
    size = sum(os.path.getsize(os.path.join(out, x)) for x in os.listdir(out))
    print(f"{n} pieces, {len(used)} textures, {size / 1e6:.1f} MB -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "kit", "medieval"))
