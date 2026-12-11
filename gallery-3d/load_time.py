"""Load-time probe (Claude 12-10): seconds from page open until the Enter button is ready, for any URL flags.
  python -I load_time.py "torusonly=1" ["clouds=0" ...]   (each arg = one run; "" = default)"""
import functools, http.server, os, sys, threading, time, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from cdp import Page
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.path.dirname(HERE)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    for extra in (sys.argv[1:] or [""]):
        page = Page(1920, 1080)
        t0 = time.time()
        page.goto(f"http://127.0.0.1:{srv.server_address[1]}/crowd-lab/v2/?quality=ultra&{extra}&nocache={int(time.time())}", wait=0.5)
        while time.time() - t0 < 240 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
            time.sleep(0.25)
        ready = time.time() - t0
        page.eval("document.getElementById('enter').click()")
        time.sleep(3)
        info = page.eval("(() => { const T = window.__app?.regions?.lobby?.api?.torus; return { torus: !!T, active: !!T?.nav?.active, city: !!window.__app?.regions?.lobby?.api?.city?.rim }; })()")
        errs = [e for e in page.console_errors() if re.search(r"error|Error|INVALID|Uncaught", e) and "404" not in e]
        logs = [e.replace("WARNING [timing] ","") for e in page.console_errors() if "[timing]" in e or "PERF" in e or "freeze" in e.lower()]
        print(f"{extra or 'default':28s} ready {ready:5.1f} s  {info}  errors={errs[:4]} {logs[:14]}")
        page.close()
finally:
    srv.shutdown()
