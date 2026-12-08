"""Speed check (2026-12-08, Steven: "a small fps test whenever a big change is made, so we don't find it later").

Builds the test copy, loads it fresh like a first visit, waits for Enter, then flies a 70 s loop over the sky city
(leaving the apartment, out over the districts and back). Compares against the saved best (perf_baseline.json) and
appends a line to perf_history.csv so slow creep shows up over many rounds.

  python -I check.py            build + check (exit 1 = FAIL)
  python -I check.py --accept   also save this run as the new baseline (after a change that is slower ON PURPOSE)
  python -I check.py --nobuild  check the current build

FAIL (a round that fails does not ship):
  - any frame over 50 ms while flying (a freeze you can feel)
  - a new shader built mid-flight after the first 3 s (a warm-up gap: these become the long freezes)
  - the number of lights in the scene changes (three.js then rebuilds every lit shader: the 12-08 11.7 s freeze)
  - a JavaScript error
WARN (look before shipping):
  - GPU time per frame, draw calls or triangles up more than 20% on the baseline
  - time to the Enter button up more than 30% on the baseline
Needs the local server on :8000 (the 'portfolio' preview). Always closes its hidden browser, even on a crash.
"""
import json, os, subprocess, sys, time, datetime, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
BASE = os.path.join(HERE, "perf_baseline.json")
HIST = os.path.join(HERE, "perf_history.csv")
URL = "http://localhost:8000/crowd-lab/v2/"
FLIGHT_S = 70

MONITOR = r"""
(() => {
  const A = window.__app, R = A.renderer, me = A.me, sc = A.regions.lobby.scene;
  const visLights = () => { let n = 0; sc.traverse((o) => { if (o.isLight) { let v = true, x = o; while (x) { if (!x.visible) { v = false; break; } x = x.parent; } if (v) n++; } }); return n; };
  const pids = () => new Set((R.info.programs || []).map((p) => p.id));
  const S = { frames: 0, worst: 0, slow: [], newProgs: [], lights: [], gpu: [], calls: [], tris: [], done: false };
  window.__chk = S;
  let seen = pids(), lights0 = visLights(), lastLights = lights0, last = performance.now(), t0 = last, lastSample = 0;
  const cx = me.x, cz = me.z, cy = me.y;
  S.lights0 = lights0;
  function f(now) {
    const dt = now - last; last = now;
    const t = (now - t0) / 1000;
    if (t >= FLIGHT) { S.done = true; S.progsEnd = (R.info.programs || []).length; S.heapMB = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0; return; }
    const ang = t * 0.11, rad = 1100;
    me.flying = true;
    me.x = cx + Math.cos(ang) * rad - rad; me.z = cz + Math.sin(ang) * rad;
    me.y = cy + 20 + 60 * Math.sin(t * 0.4);
    me.yaw = -ang; me.pitch = -0.15;
    S.frames++;
    if (t > 0.5) {
      if (dt > S.worst) S.worst = dt;
      if (dt > 50) S.slow.push({ t: +t.toFixed(1), ms: Math.round(dt), calls: R.info.render.calls, tris: R.info.render.triangles });
    }
    const progs = R.info.programs || [];
    if (progs.length !== seen.size || progs.some((p) => !seen.has(p.id))) {
      if (t > 3) for (const p of progs) if (!seen.has(p.id)) S.newProgs.push({ t: +t.toFixed(1), what: (p.name || '') + ' ' + (p.cacheKey || '').slice(0, 70) });
      seen = pids();
    }
    if (now - lastSample > 250) {
      lastSample = now;
      const n = visLights();
      if (n !== lastLights) { S.lights.push({ t: +t.toFixed(1), from: lastLights, to: n }); lastLights = n; }
      if (A.gpuMs > 0) S.gpu.push(A.gpuMs);
      S.calls.push(R.info.render.calls); S.tris.push(R.info.render.triangles);
    }
    requestAnimationFrame(f);
  }
  requestAnimationFrame(f);
  return lights0;
})()
""".replace("FLIGHT", str(FLIGHT_S))


def server_up():
    try:
        return urllib.request.urlopen(URL, timeout=5).status == 200
    except Exception:
        return False


def avg(xs):
    return sum(xs) / len(xs) if xs else 0


def pct(xs, q):
    xs = sorted(xs)
    return xs[min(len(xs) - 1, int(len(xs) * q))] if xs else 0


def run():
    from cdp import Page
    p = Page(1600, 900)
    try:
        t0 = time.time()
        p.goto(URL + "?nocache=" + str(t0), wait=3)
        ready = None
        for _ in range(90):
            if p.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
                ready = time.time() - t0
                break
            time.sleep(1)
        if ready is None:
            return {"error": "the Enter button never came on (90 s)"}, p.console_errors()
        p.eval("document.getElementById('enter').click()")
        time.sleep(4)
        p.key("KeyG", "g"); p.key("KeyG", "g", False)
        time.sleep(1)
        p.eval(MONITOR)
        time.sleep(FLIGHT_S + 3)
        for _ in range(20):
            if p.eval("window.__chk && window.__chk.done"):
                break
            time.sleep(1)
        s = json.loads(p.eval("JSON.stringify(window.__chk)"))
        s["ready_s"] = round(ready, 1)
        return s, p.console_errors()
    finally:
        p.close()


def main():
    if not server_up():
        print("FAIL: the local server isn't running on :8000 (start the 'portfolio' preview), so nothing was checked.")
        sys.exit(1)
    if "--nobuild" not in sys.argv:
        r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "build.py"), "--test"], cwd=HERE, capture_output=True, text=True)
        if r.returncode:
            print("FAIL: the build broke\n" + r.stdout[-1500:] + r.stderr[-1500:])
            sys.exit(1)
    s, cons = run()
    errors = [c for c in cons if c.startswith(("EXC", "ERROR"))]
    if "error" in s:
        print("FAIL:", s["error"]); [print("  ", e) for e in errors[:8]]; sys.exit(1)

    m = {
        "ready_s": s["ready_s"],
        "fps": round(s["frames"] / FLIGHT_S),
        "worst_ms": round(s["worst"]),
        "slow_frames": len(s["slow"]),
        "gpu_ms": round(avg(s["gpu"]), 2), "gpu_p95_ms": round(pct(s["gpu"], 0.95), 2),
        "calls_max": max(s["calls"] or [0]), "tris_max_M": round(max(s["tris"] or [0]) / 1e6, 2),
        "programs": s.get("progsEnd", 0), "lights": s.get("lights0", 0), "heap_MB": s.get("heapMB", 0),
    }
    fails, warns = [], []
    if s["slow"]:
        fails.append(f"{len(s['slow'])} frames over 50 ms; worst {m['worst_ms']} ms at {max(s['slow'], key=lambda x: x['ms'])['t']} s")
    if s["newProgs"]:
        fails.append(f"{len(s['newProgs'])} shaders built mid-flight (warm-up gap), first at {s['newProgs'][0]['t']} s: "
                     + "; ".join(x["what"].strip()[:40] for x in s["newProgs"][:4]))
    if s["lights"]:
        fails.append("light count changed mid-flight (rebuilds every lit shader): "
                     + ", ".join(f"{x['from']}->{x['to']} at {x['t']} s" for x in s["lights"][:4]))
    if errors:
        fails.append(f"{len(errors)} JavaScript errors, first: {errors[0][:160]}")

    base = json.load(open(BASE)) if os.path.exists(BASE) else None
    if base:
        for k, label, lim in (("gpu_ms", "GPU time per frame", 1.2), ("calls_max", "draw calls", 1.2),
                              ("tris_max_M", "triangles", 1.2), ("ready_s", "time to Enter", 1.3)):
            b, v = base.get(k) or 0, m[k]
            if b > 0 and v > b * lim:
                warns.append(f"{label} up {round((v / b - 1) * 100)}% ({b} -> {v})")

    verdict = "FAIL" if fails else "WARN" if warns else "PASS"
    print(f"SPEED CHECK: {verdict}")
    print(f"  {m['fps']} fps, worst frame {m['worst_ms']} ms, {m['slow_frames']} frames over 50 ms, GPU {m['gpu_ms']} ms/frame"
          f" (p95 {m['gpu_p95_ms']}), {m['calls_max']} draw calls, {m['tris_max_M']}M triangles, ready in {m['ready_s']} s")
    for f in fails: print("  FAIL:", f)
    for w in warns: print("  WARN:", w)
    if base: print("  baseline:", ", ".join(f"{k} {base[k]}" for k in ("fps", "worst_ms", "gpu_ms", "calls_max", "tris_max_M", "ready_s") if k in base))

    try:
        sha = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=HERE, capture_output=True, text=True).stdout.strip()
    except Exception:
        sha = ""
    new = not os.path.exists(HIST)
    with open(HIST, "a", encoding="utf-8") as fh:
        if new: fh.write("when,commit,verdict," + ",".join(m) + "\n")
        fh.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M},{sha},{verdict}," + ",".join(str(v) for v in m.values()) + "\n")
    if not fails and (base is None or "--accept" in sys.argv):
        json.dump(m, open(BASE, "w"), indent=1)
        print("  saved as the new baseline")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
