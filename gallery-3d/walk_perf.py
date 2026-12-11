"""Walking perf probe (Claude 12-10): stand still, then walk (and run) through the torus; per-frame times, hitches,
GPU ms, draw calls. Uses the full game (or pass flags).
  python -I walk_perf.py [TAG] ["url flags"] [seconds]"""
import functools, http.server, os, re, statistics, sys, threading, time, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from cdp import Page

TAG = sys.argv[1] if len(sys.argv) > 1 else "now"
EXTRA = sys.argv[2] if len(sys.argv) > 2 else ""
SECS = float(sys.argv[3]) if len(sys.argv) > 3 else 12


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.path.dirname(HERE)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
page = Page(1920, 1080)
try:
    page.goto(f"http://127.0.0.1:{srv.server_address[1]}/crowd-lab/v2/?quality=ultra&{EXTRA}&nocache={int(time.time())}", wait=3)
    t0 = time.time()
    while time.time() - t0 < 120 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled && document.getElementById('loadbar')?.firstElementChild?.style.width === '100%'"):
        time.sleep(0.25)
    page.eval("document.getElementById('enter').click()")
    time.sleep(4)
    page.eval("""(() => { window.__fr = []; let last = performance.now();
      const hud = () => (document.getElementById('fpsHud') || {dataset: {}}).dataset.full || '';
      const tick = (now) => { const dt = now - last; last = now;
        if (window.__frOn) { const h = hud(); const g = /GPU ([\\d.]+)ms/.exec(h), dc = /(\\d+) dc/.exec(h), tr = /dc · ([\\d.]+[kM]?) tri/.exec(h);
          window.__fr.push([dt, g ? +g[1] : -1, dc ? +dc[1] : -1, tr ? tr[1] : '']); }
        requestAnimationFrame(tick); };
      requestAnimationFrame(tick); return 1; })()""")

    def phase(name, keys):
        page.eval("window.__fr = []; window.__frOn = true")
        for k, c in keys:
            page.key(k, c, True)
        time.sleep(SECS)
        for k, c in keys:
            page.key(k, c, False)
        page.eval("window.__frOn = false")
        fr = page.eval("window.__fr")
        dts = [f[0] for f in fr][2:]
        gpu = [f[1] for f in fr if f[1] >= 0]
        dc = [f[2] for f in fr if f[2] >= 0]
        if not dts:
            print(name, "no frames"); return
        s = sorted(dts)
        p = lambda q: s[min(len(s) - 1, int(q * len(s)))]
        print(f"{name:8s} frames={len(dts):4d} fps={1000 / statistics.mean(dts):5.1f} med={p(.5):5.1f} p95={p(.95):5.1f} "
              f"p99={p(.99):5.1f} max={s[-1]:6.1f}ms  >33ms={sum(d > 33 for d in dts)} >50ms={sum(d > 50 for d in dts)}  "
              f"GPU med={statistics.median(gpu) if gpu else -1:.1f} max={max(gpu) if gpu else -1:.1f}  dc med={statistics.median(dc) if dc else -1:.0f} "
              f"tris {fr[len(fr) // 2][3]}")
        pos = page.eval("(() => { const m = window.__app.me; return [m.x.toFixed(0), m.y.toFixed(0), m.z.toFixed(0)]; })()")
        print("          at", pos)

    for name in (sys.argv[4] if len(sys.argv) > 4 else "still,walk,run,turn").split(","):
        phase(name, {"still": [], "walk": [("KeyW", "w")], "run": [("KeyW", "w"), ("ShiftLeft", "Shift")],
                     "turn": [("KeyW", "w"), ("KeyD", "d")]}[name])
    errs = [e for e in page.console_errors() if "FREEZE" in e and "[play]" in e][:40]
    for e in errs:
        print(" ", e[:220])
finally:
    page.close()
    srv.shutdown()
