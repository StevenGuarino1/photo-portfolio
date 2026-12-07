"""Concept art via a Gemini image model (Steven, 2026-12-06: art mock-ups before code rounds).

  python -I gemini_image.py out_dir "prompt 1" "prompt 2" ... [--model gemini-3-pro-image] [--style "shared style text"]

Saves out_dir/img1.png, img2.png ... Key: GEMINI_API_KEY (env or user registry), never printed.
"""
import argparse, base64, json, os, sys, urllib.request
from pathlib import Path


def key():
    k = os.environ.get("GEMINI_API_KEY", "").strip()
    if not k and os.name == "nt":
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h:
            k = str(winreg.QueryValueEx(h, "GEMINI_API_KEY")[0]).strip()
    if not k:
        sys.exit("GEMINI_API_KEY not set")
    return k


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out"); ap.add_argument("prompts", nargs="+")
    ap.add_argument("--model", default="gemini-3-pro-image"); ap.add_argument("--style", default="")
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True); k = key()
    for i, p in enumerate(a.prompts, 1):
        body = {"contents": [{"role": "user", "parts": [{"text": (a.style + "\n\n" + p).strip()}]}],
                "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]}}
        req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{a.model}:generateContent",
                                     data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": k})
        try:
            r = json.load(urllib.request.urlopen(req, timeout=600))
        except urllib.error.HTTPError as e:
            print(f"img{i}: HTTP {e.code} {e.read().decode(errors='replace')[:300]}"); continue
        n = 0
        for part in (r.get("candidates") or [{}])[0].get("content", {}).get("parts", []):
            d = part.get("inlineData") or part.get("inline_data")
            if d:
                n += 1; f = out / f"img{i}{'' if n == 1 else '_' + str(n)}.png"
                f.write_bytes(base64.b64decode(d["data"])); print(f"img{i}: saved {f}")
        if not n:
            print(f"img{i}: no image ({json.dumps(r)[:300]})")
        print(f"  usage {r.get('usageMetadata', {})}")


if __name__ == "__main__":
    main()
