"""Perf gate (2026-12-08): flies a 70 s scripted loop over the sky city and logs every frame over 50 ms with what
changed on that frame (new shader programs, geometries, textures, heap) plus any slow WebGL call.
Run: python -I perf_gate.py   (needs the local server on :8000). A round that adds freezes does not ship."""
import sys, time, json
sys.path.insert(0, r"C:\Users\guari\Documents\photo-portfolio\gallery-3d")
from cdp import Page
p = Page(1600, 900)
p.goto("http://localhost:8000/crowd-lab/v2/?nocache=" + str(time.time()), wait=6)
for _ in range(60):
    if p.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"): break
    time.sleep(1)
p.eval("document.getElementById('enter').click()"); time.sleep(6)
print("me", p.eval("JSON.stringify(Object.keys(window.__app.me))"), p.eval("JSON.stringify(window.__app.me)")[:300])

p.eval(r"""
(() => {
  const gl = window.__app.renderer.getContext();
  const slow = []; window.__glslow = slow;
  const wrap = (name) => { const f = gl[name]; if (!f) return; gl[name] = function () { const t = performance.now(); const r = f.apply(this, arguments); const d = performance.now() - t;
     if (d > 15) { const a = Array.from(arguments).filter(x => typeof x === 'number').slice(0, 9).join(','); const src = arguments[arguments.length - 1];
       const sz = src && src.width ? (src.width + 'x' + src.height) : ''; slow.push({ fn: name, ms: Math.round(d), at: Math.round(t), args: a, sz, stack: (new Error().stack || '').split('\n').slice(2, 9).map(x => x.trim().replace(/https?:\/\/[^/]+/, '')).join(' | ') }); } return r; }; };
  ['texImage2D','texSubImage2D','texImage3D','texSubImage3D','compressedTexImage2D','texStorage2D','texStorage3D','compileShader','linkProgram','getProgramParameter','getShaderParameter','bufferData','generateMipmap','readPixels','getError'].forEach(wrap);
  return 1;
})()
""")
p.key("KeyG","g"); p.key("KeyG","g",False); time.sleep(1)
p.eval(r"""
(() => {
  const A = window.__app, R = A.renderer, me = A.me;
  const log = []; window.__frz = log;
  try { new PerformanceObserver(l => l.getEntries().forEach(e => log.push({lt: Math.round(e.duration), at: Math.round(e.startTime)}))).observe({entryTypes: ['longtask']}); } catch (e) {}
  let last = performance.now(), t0 = last, prev = null;
  const cx = me.x, cz = me.z, cy = me.y; // (12-08: fly over the sky city, not 18 km below it)
  function snap() { return { prog: (R.info.programs || []).length, geo: R.info.memory.geometries, tex: R.info.memory.textures, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, calls: R.info.render.calls, tris: R.info.render.triangles }; }
  window.__frames = 0; window.__worst = 0; window.__slow = 0;
  function f(now) {
    const dt = now - last; last = now;
    const s = snap();
    const t = (now - t0) / 1000;
    if (t < 70) {
      // circuit: big loop over the city at 120 m up, 160 m/s, then a dive over the Sky Well
      const ang = t * 0.11, rad = 1100;
      me.flying = true;
      me.x = cx + Math.cos(ang) * rad - rad; me.z = cz + Math.sin(ang) * rad;
      me.y = cy + 20 + 60 * Math.sin(t * 0.4);
      me.yaw = -ang; me.pitch = -0.15;
      window.__frames++;
      if (dt > window.__worst) window.__worst = dt;
      if (dt > 50) { window.__slow++; log.push({ dt: Math.round(dt), t: +t.toFixed(1), d: prev ? { prog: s.prog - prev.prog, geo: s.geo - prev.geo, tex: s.tex - prev.tex, heap: s.heap - prev.heap } : null, calls: s.calls, tris: s.tris }); }
      prev = s;
      requestAnimationFrame(f);
    } else window.__done = true;
  }
  requestAnimationFrame(f);
  return 1;
})()
""")
time.sleep(75)
print("frames", p.eval("window.__frames"), "worst", round(p.eval("window.__worst")), "slow>50ms", p.eval("window.__slow"))
print(json.dumps(p.eval("JSON.stringify(window.__frz.slice(0,60))")))
print("GLSLOW", json.dumps(p.eval("JSON.stringify(window.__glslow.slice(0,25))")))
print("lights", p.eval("JSON.stringify((() => { let on = 0, off = 0; window.__app.regions.lobby.scene.traverse(o => { if (o.isLight) { let v = true, x = o; while (x) { if (!x.visible) v = false; x = x.parent; } v ? on++ : off++; } }); return { on, off }; })())"))
print("info", p.eval("JSON.stringify({prog:(window.__app.renderer.info.programs||[]).length, geo: window.__app.renderer.info.memory.geometries, tex: window.__app.renderer.info.memory.textures})"))
p.close()
