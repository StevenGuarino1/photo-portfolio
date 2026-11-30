"""Take pictures of the public-safe dashboard tabs (AI news, Earth) for the lobby screen.

Steven's call (2026-11-30): only these two tabs go on the public gallery wall. The header (whose tab names
mention private topics), the Qwen/jobs pill and Ask the library are hidden before each picture.
Needs the dashboard server running on this PC (port 8787, answers loopback without a key).

  python dash_snap.py   -> dash/ai.jpg, dash/earth.jpg (then run build.py)
"""
import base64
import os
import time

import cdp

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "dash")
URL = "http://127.0.0.1:8787/?theme=neon"
TABS = {"ai": "ai", "earth": "earth"}
HIDE = """
(() => {
  const css = document.createElement('style');
  css.textContent = `header, nav, .tabs, [role=tablist], .pill, #ask, .ask, .jobs-pill, .theme-btn, footer { display: none !important; }
                     body { padding-top: 0 !important; }`;
  document.head.appendChild(css);
  // Anything that still names a private tab is removed outright.
  for (const el of document.querySelectorAll('a, button, span, div')) {
    if (el.children.length === 0 && /cannabis|adhd|verdict|recover|brainrot|weed|therapy/i.test(el.textContent || '')) el.remove();
  }
  window.scrollTo(0, 0);
  return true;
})()
"""


def main():
    os.makedirs(OUT, exist_ok=True)
    p = cdp.Page(width=1600, height=1000)
    try:
        for name, tab in TABS.items():
            p.goto(URL + "#" + tab, wait=4)
            p.eval(f"location.hash = '#{tab}'; true")
            time.sleep(2)
            p.eval(HIDE)
            time.sleep(1)
            r = p.call("Page.captureScreenshot", format="jpeg", quality=82)
            open(os.path.join(OUT, name + ".jpg"), "wb").write(base64.b64decode(r["data"]))
            print("saved", name)
    finally:
        p.close()


if __name__ == "__main__":
    main()
