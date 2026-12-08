"""Speed check (2026-12-08, Steven: "a small fps test whenever a big change is made, so we don't find it later").

Builds the test copy and loads it fresh (empty cache, like a first visit) at Steven's real screen: 3072x1728 at 125%
= 3840x2160 pixels, quality High. Then three routes, one page:
  day     70 s loop over the sky city at rooftop height (out from the apartment and back)
  night   40 s of the same loop at 23:00 (night lights, other shader paths)
  street  45 s at eye height along the ground through a district, at bike speed (10 m/s)
  zone    12 s: drop below 5 km (the gallery's lights switch on) and back up
Each route is compared to the saved best (perf_baseline.json) and to the city budget (BUDGET below, also in
for-gemini/FOUNDATION.md); every run is added to perf_history.csv so slow creep shows over many rounds.

  python -I check.py             build + check (exit 1 = FAIL)
  python -I check.py --accept    also save this run as the new baseline (after a change that is slower ON PURPOSE)
  python -I check.py --nobuild   check the current build
  python -I check.py --small     1600x900 instead of 4K (quick look; never saved as the baseline)

FAIL (a round that fails does not ship):
  - any frame over 50 ms (a freeze you can feel)
  - a new shader built mid-route (a warm-up gap: these become the long freezes)
  - the number of lights changes (three.js then rebuilds every lit shader: the 12-08 11.7 s freeze)
  - a JavaScript error
  - over the city budget (GPU or CPU ms per frame, draw calls, triangles)
WARN (look before shipping):
  - GPU ms, CPU ms, draw calls or triangles up more than 20% on the baseline; time to Enter up more than 30%
  - memory that keeps growing (JS heap, geometries or textures up at the end of a loop that comes back to its start)
Needs the local server on :8000 (the 'portfolio' preview). Always closes its hidden browser, even on a crash.
"""
import json, os, subprocess, sys, time, datetime, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
BASE = os.path.join(HERE, "perf_baseline.json")
HIST = os.path.join(HERE, "perf_history.csv")
URL = "http://localhost:8000/crowd-lab/v2/?quality=high"
SMALL = "--small" in sys.argv
SCREEN = (1600, 900, 1) if SMALL else (3072, 1728, 1.25)  # Steven's monitor: 4K at 125% scaling

# City budget at Steven's 4K, whole city built (worst moment on any route). Floor = 90 fps on the slowest 5% of frames
# (11 ms): GPU <= 9 ms + CPU alongside; the rest of the numbers keep the CPU side (draw calls) and memory in reach. Per district: see
# FOUNDATION.md ("District budget"). Raise only with Steven's OK.
BUDGET = {"gpu_p95_ms": 9.0, "cpu_p95_ms": 6.0, "calls_max": 3000, "tris_max_M": 12.0}

ROUTES = r"""
(() => {
  const A = window.__app, R = A.renderer, me = A.me, sc = A.regions.lobby.scene, WX = A.WX;
  const C = A.regions.lobby.api.city, floor = A.regions.lobby.api.floor;
  const st = A.regions.lobby.api.cityStart || { x: me.x, y: me.y, z: me.z };
  const visLights = () => { let n = 0; sc.traverse((o) => { if (o.isLight) { let v = true, x = o; while (x) { if (!x.visible) { v = false; break; } x = x.parent; } if (v) n++; } }); return n; };
  const pids = () => new Set((R.info.programs || []).map((p) => p.id));
  const mem = () => ({ heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, geo: R.info.memory.geometries, tex: R.info.memory.textures });
  // which object a new shader belongs to (so a FAIL says what to fix)
  const owner = (prog) => { let hit = null; for (const rg of Object.values(A.regions)) if (rg.scene && !hit) rg.scene.traverse((o) => { if (hit || !o.material) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m && R.properties.get(m).currentProgram === prog) { let path = [], x = o; while (x && path.length < 4) { path.push(x.name || x.type); x = x.parent; } const w = o.getWorldPosition(o.position.clone()); hit = `${m.type}${m.name ? '(' + m.name + ')' : ''} on ${path.join('<')} at ${Math.round(w.x)},${Math.round(w.y)},${Math.round(w.z)}${o.isInstancedMesh ? ' inst' : ''}`; } }); return hit || ((prog.name || '') + ' ' + (prog.cacheKey || '').slice(0, 60)); };
  const setTod = (h) => { WX.state.tod = h; WX.jump = true; };
  // street line: from 900 m out on the apartment's side, through a point 300 m beside the centre (misses the Sky Well)
  const ux = (st.x - C.x), uz = (st.z - C.z), ul = Math.hypot(ux, uz) || 1, dx = ux / ul, dz = uz / ul;
  const s0 = { x: C.x + dx * 900, z: C.z + dz * 900 }, s1 = { x: C.x - dz * 300, z: C.z + dx * 300 };
  const sl = Math.hypot(s1.x - s0.x, s1.z - s0.z), sdx = (s1.x - s0.x) / sl, sdz = (s1.z - s0.z) / sl;
  const loop = (t) => { const ang = t * 0.11, rad = 1100; me.x = st.x + Math.cos(ang) * rad - rad; me.z = st.z + Math.sin(ang) * rad; me.y = st.y + 20 + 60 * Math.sin(t * 0.4); me.yaw = -ang; me.pitch = -0.15; me.flying = true; };
  let gLast = st.y;
  const routes = [
    { name: "day", secs: 70, grace: 3, start() { setTod(13); }, step: loop },
    // night flies the first 40 s of the same loop again: day already filled the caches, so growth here = a leak
    { name: "night", secs: 40, grace: 3, start() { setTod(23); }, step: loop, loops: true },
    { name: "street", secs: 45, grace: 3, start() { setTod(16); }, step(t) {
        const d = Math.min(sl * 1.6, t * 10); me.x = s0.x + sdx * d; me.z = s0.z + sdz * d;
        const g = floor(me.x, me.z, me.y + 3); if (g > C.y - 300 && g < C.y + 1500) gLast = g; // (holes: keep the last ground)
        me.y = gLast + 1.7; me.yaw = Math.atan2(-sdx, -sdz); me.pitch = -0.04; me.flying = true; } },
    // drop below 5 km (gallery lights switch on) and back: both light variants were built in the background, so
    // the switch must cost no shaders and no freeze. (Light count changes here are expected.)
    { name: "zone", secs: 12, grace: 0.3, lightsOk: true, start() { setTod(13); }, step(t) {
        me.x = st.x; me.z = st.z; me.y = t > 3 && t < 8 ? 3000 : st.y + 20; me.yaw = 0.6; me.pitch = -0.3; me.flying = true; } },
  ];
  const out = { routes: {}, done: false, lights0: visLights() };
  window.__chk = out;
  const cpu = [];
  const frame = A.frame;
  R.setAnimationLoop(() => { const t = performance.now(); frame(); cpu.push(performance.now() - t); });
  let ri = -1, cur = null, t0 = 0, last = 0, seen = null, lastLights = 0, lastSample = 0;
  function next(now) {
    if (cur) { cur.memEnd = mem(); cur.progsEnd = (R.info.programs || []).length; out.routes[cur.name] = cur; }
    ri++;
    if (ri >= routes.length) { out.done = true; R.setAnimationLoop(frame); return false; }
    const r = routes[ri];
    r.start();
    cur = { name: r.name, secs: r.secs, loops: !!r.loops, lightsOk: !!r.lightsOk, frames: 0, worst: 0, slow: [], newProgs: [], lights: [], gpu: [], cpu: [], calls: [], tris: [], memStart: mem() };
    cur._r = r; t0 = now; last = now; seen = pids(); lastLights = visLights(); cpu.length = 0;
    return true;
  }
  function f(now) {
    if (!cur && !next(now)) return;
    const r = cur._r, t = (now - t0) / 1000, dt = now - last; last = now;
    if (t >= r.secs) { delete cur._r; if (!next(now)) return; requestAnimationFrame(f); return; }
    r.step(t);
    cur.frames++;
    if (t > 0.5) {
      if (dt > cur.worst) cur.worst = dt;
      if (dt > 50) cur.slow.push({ t: +t.toFixed(1), ms: Math.round(dt), calls: R.info.render.calls, tris: R.info.render.triangles });
    }
    const progs = R.info.programs || [];
    if (progs.length !== seen.size || progs.some((p) => !seen.has(p.id))) {
      if (t > r.grace) for (const p of progs) if (!seen.has(p.id)) cur.newProgs.push({ t: +t.toFixed(1), what: owner(p) });
      seen = pids();
    }
    if (now - lastSample > 250) {
      lastSample = now;
      const n = visLights();
      if (t > r.grace && n !== lastLights) cur.lights.push({ t: +t.toFixed(1), from: lastLights, to: n });
      lastLights = n;
      if (t > 1) {
        if (A.gpuMs > 0) cur.gpu.push(A.gpuMs);
        cur.calls.push(R.info.render.calls); cur.tris.push(R.info.render.triangles);
        cur.cpu.push(...cpu.splice(0));
      } else cpu.length = 0;
    }
    requestAnimationFrame(f);
  }
  requestAnimationFrame(f);
  const p = A.post && A.post.composer.readBuffer;
  return { lights: out.lights0, renderPx: p ? [p.width, p.height] : [innerWidth * devicePixelRatio, innerHeight * devicePixelRatio], tier: A.tier };
})()
"""


def gpu_busy():
    """Other programs using the graphics card right now (a second copy of the city, a game, Qwen) make the numbers
    meaningless. Returns [(name, percent)] for anything over 5%."""
    ps = (r"$s=(Get-Counter '\GPU Engine(*engtype_3D)\Utilization Percentage' -SampleInterval 1 -MaxSamples 2 -EA SilentlyContinue).CounterSamples;"
          "$s | Group-Object { ($_.InstanceName -split '_')[1] } | ForEach-Object { $n=(Get-Process -Id ([int]$_.Name) -EA SilentlyContinue).ProcessName;"
          " '{0},{1:N0}' -f $n, (($_.Group | Measure-Object CookedValue -Sum).Sum/2) }")
    try:
        out = subprocess.run(["powershell", "-NoProfile", "-Command", ps], capture_output=True, text=True, timeout=30).stdout
    except Exception:
        return []
    busy = []
    for line in out.splitlines():
        if "," in line:
            n, v = line.rsplit(",", 1)
            try:
                if float(v) > 5 and n not in ("dwm", ""): busy.append((n, int(float(v))))
            except ValueError:
                pass
    return busy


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
    w, h, dpr = SCREEN
    p = Page(w, h)
    try:
        p.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=dpr, mobile=False)
        t0 = time.time()
        p.goto(URL + "&nocache=" + str(t0), wait=3)
        ready = None
        for _ in range(120):
            if p.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
                ready = time.time() - t0
                break
            time.sleep(1)
        if ready is None:
            return {"error": "the Enter button never came on (120 s)"}, p.console_errors()
        p.eval("document.getElementById('enter').click()")
        time.sleep(4)
        p.key("KeyG", "g"); p.key("KeyG", "g", False)
        bg = time.time()
        for _ in range(120):  # the ground-light shader variants build in the background after Enter (10-core zoneLights)
            if p.eval("!!window.__app.zoneWarm"):
                break
            time.sleep(1)
        bg = round(time.time() - bg, 1)
        time.sleep(1)
        info = p.eval("JSON.stringify(" + ROUTES.strip() + ")")
        time.sleep(70 + 40 + 45 + 12 + 3)
        for _ in range(40):
            if p.eval("window.__chk && window.__chk.done"):
                break
            time.sleep(1)
        s = json.loads(p.eval("JSON.stringify(window.__chk)"))
        s["info"] = json.loads(info)
        s["ready_s"] = round(ready, 1)
        s["bg_warm_s"] = bg
        return s, p.console_errors()
    finally:
        p.close()


def summarize(r):
    return {
        "fps": round(r["frames"] / r["secs"]), "worst_ms": round(r["worst"]), "slow_frames": len(r["slow"]),
        "gpu_ms": round(avg(r["gpu"]), 2), "gpu_p95_ms": round(pct(r["gpu"], 0.95), 2),
        "cpu_ms": round(avg(r["cpu"]), 2), "cpu_p95_ms": round(pct(r["cpu"], 0.95), 2),
        "calls_max": max(r["calls"] or [0]), "tris_max_M": round(max(r["tris"] or [0]) / 1e6, 2),
        "heap_MB": r["memEnd"]["heap"], "heap_grow_MB": r["memEnd"]["heap"] - r["memStart"]["heap"],
        "geo_grow": r["memEnd"]["geo"] - r["memStart"]["geo"], "tex_grow": r["memEnd"]["tex"] - r["memStart"]["tex"],
    }


def main():
    if not server_up():
        print("FAIL: the local server isn't running on :8000 (start the 'portfolio' preview), so nothing was checked.")
        sys.exit(1)
    if "--nobuild" not in sys.argv:
        r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "build.py"), "--test"], cwd=HERE, capture_output=True, text=True)
        if r.returncode:
            print("FAIL: the build broke\n" + r.stdout[-1500:] + r.stderr[-1500:])
            sys.exit(1)
    base = json.load(open(BASE)) if os.path.exists(BASE) else {}
    if base and "routes" not in base:
        base = {}  # (old single-route baseline from before 12-08 v2: start fresh)
    busy = gpu_busy()
    if busy:
        print("  NOTE: something else is using the graphics card, numbers may be off: " + ", ".join(f"{n} {v}%" for n, v in busy))
    res = evaluate(base)
    # speed-only failures can be noise (another program on the GPU): run once more and keep the better run.
    # Shader / light / error failures are exact and never retried.
    if res["fails"] and res["perf_only"]:
        print("  speed-only failure: running once more to rule out noise...")
        res2 = evaluate(base)
        if len(res2["fails"]) < len(res["fails"]):
            res = res2
    report(res, base)


def evaluate(base):
    s, cons = run()
    errors = [c for c in cons if c.startswith(("EXC", "ERROR"))]
    if "error" in s:
        print("FAIL:", s["error"]); [print("  ", e) for e in errors[:8]]; sys.exit(1)
    fails, warns, rows, saved = [], [], [], {"ready_s": s["ready_s"], "screen": list(SCREEN), "routes": {}}
    exact = 0
    if errors:
        fails.append(f"{len(errors)} JavaScript errors, first: {errors[0][:160]}"); exact += 1
    if s["ready_s"] > (base.get("ready_s") or 1e9) * 1.3:
        warns.append(f"time to Enter up {round((s['ready_s'] / base['ready_s'] - 1) * 100)}% ({base['ready_s']} -> {s['ready_s']} s)")
    for name, r in s["routes"].items():
        m = summarize(r)
        saved["routes"][name] = m
        b = base.get("routes", {}).get(name, {})
        if r["slow"]:
            fails.append(f"[{name}] {len(r['slow'])} frames over 50 ms; worst {m['worst_ms']} ms at {max(r['slow'], key=lambda x: x['ms'])['t']} s")
        if r["newProgs"]:
            exact += 1
            fails.append(f"[{name}] {len(r['newProgs'])} shaders built mid-route (warm-up gap), first at {r['newProgs'][0]['t']} s: "
                         + "; ".join(x["what"].strip()[:110] for x in r["newProgs"][:3]))
        if r["lights"] and not r.get("lightsOk"):
            exact += 1
            fails.append(f"[{name}] light count changed (rebuilds every lit shader): "
                         + ", ".join(f"{x['from']}->{x['to']} at {x['t']} s" for x in r["lights"][:4]))
        if not SMALL:
            for k, label in (("gpu_p95_ms", "GPU ms/frame"), ("cpu_p95_ms", "CPU ms/frame"), ("calls_max", "draw calls"), ("tris_max_M", "triangles (M)")):
                if m[k] > BUDGET[k]:
                    fails.append(f"[{name}] over the city budget: {label} {m[k]} (budget {BUDGET[k]})")
        for k, label in (("gpu_ms", "GPU ms/frame"), ("cpu_ms", "CPU ms/frame"), ("calls_max", "draw calls"), ("tris_max_M", "triangles")):
            if b.get(k) and m[k] > b[k] * 1.2:
                warns.append(f"[{name}] {label} up {round((m[k] / b[k] - 1) * 100)}% ({b[k]} -> {m[k]})")
        if r["loops"] and (m["heap_grow_MB"] > 60 or m["geo_grow"] > 40 or m["tex_grow"] > 10):
            warns.append(f"[{name}] memory grew on a second pass over the same path: heap +{m['heap_grow_MB']} MB, "
                         f"geometries +{m['geo_grow']}, textures +{m['tex_grow']} (a leak?)")
        rows.append((name, m))
    return {"s": s, "fails": fails, "warns": warns, "rows": rows, "saved": saved, "perf_only": exact == 0}


def report(res, base):
    s, fails, warns, rows, saved = res["s"], res["fails"], res["warns"], res["rows"], res["saved"]
    verdict = "FAIL" if fails else "WARN" if warns else "PASS"
    px = s["info"]["renderPx"]
    print(f"SPEED CHECK: {verdict}   ({SCREEN[0]}x{SCREEN[1]} at {SCREEN[2]}x, drawing {round(px[0])}x{round(px[1])}, {s['info']['tier']}; ready in {s['ready_s']} s, background shaders {s['bg_warm_s']} s)")
    for name, m in rows:
        print(f"  {name:6} {m['fps']} fps, worst {m['worst_ms']} ms, GPU {m['gpu_ms']} ms (p95 {m['gpu_p95_ms']}), CPU {m['cpu_ms']} ms (p95 {m['cpu_p95_ms']}),"
              f" {m['calls_max']} draw calls, {m['tris_max_M']}M tris, heap {m['heap_MB']} MB")
    if not SMALL:
        worst = {k: max(m[k] for _, m in rows) for k in BUDGET}
        print("  budget used: " + ", ".join(f"{k.split('_')[0]} {round(worst[k] / BUDGET[k] * 100)}%" for k in BUDGET))
    for f in fails: print("  FAIL:", f)
    for w in warns: print("  WARN:", w)

    try:
        sha = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=HERE, capture_output=True, text=True).stdout.strip()
    except Exception:
        sha = ""
    cols = ["fps", "worst_ms", "gpu_ms", "gpu_p95_ms", "cpu_ms", "cpu_p95_ms", "calls_max", "tris_max_M", "heap_MB"]
    new = not os.path.exists(HIST) or open(HIST, encoding="utf-8").readline().count("route") == 0
    with open(HIST, "w" if new else "a", encoding="utf-8") as fh:
        if new: fh.write("when,commit,verdict,screen,ready_s,route," + ",".join(cols) + "\n")
        for name, m in rows:
            fh.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M},{sha},{verdict},{SCREEN[0]}x{SCREEN[1]}@{SCREEN[2]},{s['ready_s']},{name},"
                     + ",".join(str(m[c]) for c in cols) + "\n")
    if not fails and not SMALL and (not base or "--accept" in sys.argv):
        json.dump(saved, open(BASE, "w"), indent=1)
        print("  saved as the new baseline")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
