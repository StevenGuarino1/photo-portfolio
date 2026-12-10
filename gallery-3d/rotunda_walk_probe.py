"""(12-10) Debug rotundaFloorAt + the walking floor inside a rotunda."""
import math, sys, time
sys.path.insert(0, ".")
from cdp import Page
page = Page(800, 450)
page.goto(f"http://localhost:8000/crowd-lab/v2/?quality=high&start=lobby&nocache={int(time.time())}", wait=5)
t0 = time.time()
while time.time() - t0 < 180 and not page.eval("!!document.getElementById('enter') && !document.getElementById('enter').disabled"):
    time.sleep(0.5)
print(page.eval("""(() => {
  const L = window.__app.regions.lobby, C = L.api.city, rim = C.rim;
  const g = rim.group; g.updateWorldMatrix(true, false); const e = g.matrixWorld.elements, wp = { x: e[12], y: e[13], z: e[14] };
  const ring = (a, r) => { const u = r * Math.cos(-a), v = r * Math.sin(-a); return [C.x + C.D.x * u + C.P.x * v, C.z + C.D.y * u + C.P.y * v]; };
  const AC = 2 * (2 * Math.PI / 32);
  const [x, z] = ring(AC, C.RG - 30);
  const rel = [x - C.x, z - C.z];
  const lfloor = L.api.floor ? L.api.floor(x, z, C.y + C.lipY - 150 + 2) : 'no floor fn';
  const edge = ring(AC + 0.05, C.RG + 12);
  const efloor = L.api.floor ? L.api.floor(edge[0], edge[1], C.y + C.lipY - 150 + 2) : null;
  return { C: [C.x, C.y, C.z], groupWorld: [wp.x, wp.y, wp.z], rimRot: g.rotation.y,
           helperWorld: rim.rotundaFloorAt(x, z), helperRel: rim.rotundaFloorAt(rel[0], rel[1]),
           floorInside: lfloor, floorEdgewalk: efloor, promY: C.y + C.lipY - 150 };
})()"""))
page.close()

