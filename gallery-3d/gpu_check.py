"""(12-10) How hard is the GPU working, and does this Chrome have WebGPU?  python gpu_check.py [W H]"""
import math, re, statistics, sys, time
sys.path.insert(0, ".")
from cdp import Page
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (3840, 2160)
page = Page(W, H)
page.goto(f"http://localhost:8000/crowd-lab/v2/?quality=ultra&start=lobby&nocache={int(time.time())}", wait=5)
print("WebGPU:", page.eval("""(async () => {
  if (!navigator.gpu) return 'navigator.gpu missing';
  const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!a) return 'no adapter';
  const i = a.info || {};
  return { vendor: i.vendor, arch: i.architecture, device: i.device, desc: i.description,
           maxBuffer: a.limits.maxBufferSize, maxStorage: a.limits.maxStorageBufferBindingSize,
           f16: a.features.has('shader-f16'), timestamp: a.features.has('timestamp-query') };
})()"""))
t0 = time.time()
while time.time() - t0 < 240 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
print("WebGL renderer:", page.eval("""(() => { const gl = window.__app.renderer.getContext();
  const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); })()"""))
page.eval("document.getElementById('enter').click()")
time.sleep(10)
page.eval("""window.__look = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z;
  window.__app.cam = { x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }; 1""")
cx, cy, cz, Dx, Dz, Px, Pz, RG, lipY = page.eval(
    "(() => { const C = window.__app.regions.lobby.api.city; return [C.x, C.y, C.z, C.D.x, C.D.y, C.P.x, C.P.y, C.RG, C.lipY]; })()")
yProm = lipY - 150
def ring(a, r, y):
    u, v = r * math.cos(a), r * math.sin(a)
    return (cx + Dx * u + Px * v, cy + y, cz + Dz * u + Pz * v)
SPOTS = {
    "edgewalk": (*ring(0.30, RG + 12, yProm + 1.7), *ring(0.36, RG + 8, yProm + 10)),
    "wall-up": (*ring(0.30, RG + 27, yProm + 20), *ring(0.312, RG, yProm + 80)),
    "city-over": (cx, cy + 600, cz + 900, cx, cy, cz),
    "outside": (*ring(0.30, RG + 500, lipY + 150), *ring(0.35, RG + 20, yProm + 40)),
}
page.eval("window.__app.WX.setTime(20.5)")
for name, s in SPOTS.items():
    page.eval(f"window.__look({','.join(str(v) for v in s)})")
    time.sleep(5)
    gpu, ms = [], []
    for _ in range(16):
        t = page.eval("(document.getElementById('fpsHud') || {dataset:{}}).dataset.full || ''")
        g = re.search(r"GPU ([\d.]+)ms", t); f = re.search(r"FPS · ([\d.]+)ms", t)
        if g: gpu.append(float(g.group(1)))
        if f: ms.append(float(f.group(1)))
        time.sleep(0.4)
    line = t.replace("\n", " | ")
    print(f"{name:10s} GPU median {statistics.median(gpu) if gpu else '?'} ms | frame {statistics.median(ms) if ms else '?'} ms | {line}")
page.close()
