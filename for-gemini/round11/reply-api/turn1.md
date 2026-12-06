FILE: 33d-dome.js (NEW)
```js
// ---------- Sky City Engineered Megastructure Dome ----------
// Double-layer icosahedral geodesic space-frame dome (freq-8 primary Warren trusses,
// freq-16 secondary box ribs, cast-steel double-flange node hubs, continuous base
// ring beam with 40 thrust shoes, heavy arched Gate Portal, 5 maintenance catwalk
// rings, 5 service gantries, aviation obstruction beacons, night rib lighting,
// and an anti-aliased procedural glazing/ETFE cushion shader with 2-LOD switching).

function buildSkyDome(opts) {
  const { C, add, farLayer, kU, cityU, toXZ, D, P } = opts;
  const R_GLASS = C.R - 1.5;   // 1498.5 m — exterior glazing membrane
  const R_OUTER = C.R - 5.5;   // 1494.5 m — outer structural space-frame chord (4 m clear of glass)
  const FREQ = 8;              // Even icosahedral frequency -> exact equatorial ring at y = 0!
  const gateAz = Math.atan2(D.y, D.x);
  const az0 = gateAz + (4.5 * Math.PI) / 180; // Center Gate (+u) cleanly in the middle of a 9° base bay

  const Z1 = new THREE.Vector3(0, 0, 1);
  const Y1 = new THREE.Vector3(0, 1, 0);
  const X1 = new THREE.Vector3(1, 0, 0);
  const tmpV = new THREE.Vector3();

  // Helper: normalize any geometry to non-indexed { position, normal, color, aLight }
  const toSteelPart = (geo, hex, light = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) {
      if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const col = new THREE.Color(hex);
    const ca = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      ca[i * 3] = col.r;
      ca[i * 3 + 1] = col.g;
      ca[i * 3 + 2] = col.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(ca, 3));
    g.setAttribute("aLight", new THREE.BufferAttribute(new Float32Array(n).fill(light), 1));
    return g;
  };

  // Helper: oriented rectangular steel strut from A to B
  const strutBox = (ax, ay, az, bx, by, bz, wx, wy, hex, light = 0) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return null;
    const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
    const q = new THREE.Quaternion();
    if (dir.z < -0.9999) q.setFromAxisAngle(Y1, Math.PI);
    else q.setFromUnitVectors(Z1, dir);
    const g = new THREE.BoxGeometry(wx, wy, len);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5),
      q,
      new THREE.Vector3(1, 1, 1)
    );
    g.applyMatrix4(m);
    return toSteelPart(g, hex, light);
  };

  // Helper: sweep a CCW 2D profile [(r, y), ...] around Y from theta0 to theta1
  const sweepRing = (profile, segs, theta0, theta1, hex, light = 0, closedCaps = false) => {
    const pos = [];
    const nP = profile.length;
    const pt = (th, r, y) => [Math.cos(th) * r, y, Math.sin(th) * r];
    for (let i = 0; i < segs; i++) {
      const t0 = theta0 + ((theta1 - theta0) * i) / segs;
      const t1 = theta0 + ((theta1 - theta0) * (i + 1)) / segs;
      for (let j = 0; j < nP; j++) {
        const [r0, y0] = profile[j];
        const [r1, y1] = profile[(j + 1) % nP];
        const a = pt(t0, r0, y0), b = pt(t0, r1, y1);
        const c = pt(t1, r0, y0), d = pt(t1, r1, y1);
        pos.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
    }
    if (closedCaps && nP >= 3) {
      for (const [th, flip] of [[theta0, true], [theta1, false]]) {
        const p0 = pt(th, profile[0][0], profile[0][1]);
        for (let j = 1; j + 1 < nP; j++) {
          const p1 = pt(th, profile[j][0], profile[j][1]);
          const p2 = pt(th, profile[j + 1][0], profile[j + 1][1]);
          if (flip) pos.push(...p0, ...p2, ...p1);
          else pos.push(...p0, ...p1, ...p2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return toSteelPart(g, hex, light);
  };

  // Height-based structural weight & paint tone (heavier/darker at base, lighter architectural steel aloft)
  const steelToneAt = (h, outColor) => {
    const t = Math.min(1, Math.max(0, h));
    const s = t * t * (3 - 2 * t);
    // Base: painted dark steel-grey (#545c66) -> Top: crisp light architectural grey-white (#cfd7df)
    return outColor.setRGB(
      0.095 + 0.515 * s,
      0.112 + 0.545 * s,
      0.135 + 0.565 * s
    );
  };
  const ribDepthAt = (h) => 13.5 - 4.2 * Math.min(1, Math.max(0, h)); // 13.5 m deep at base -> 9.3 m at zenith
  const ribWidthAt = (h) => 1.24 - 0.44 * Math.min(1, Math.max(0, h)); // 1.24x at base -> 0.80x at zenith

  // ---------- 1. Exact Icosahedral Geodesic Hemisphere (freq-8 primary, freq-16 secondary) ----------
  const sLat = 1 / Math.sqrt(5);
  const cLat = 2 / Math.sqrt(5);
  const V_N = new THREE.Vector3(0, 1, 0);
  const V_U = [], V_L = [];
  for (let i = 0; i < 5; i++) {
    const aU = az0 + (i * Math.PI * 2) / 5;
    const aL = az0 + ((i + 0.5) * Math.PI * 2) / 5;
    V_U.push(new THREE.Vector3(cLat * Math.cos(aU), sLat, cLat * Math.sin(aU)));
    V_L.push(new THREE.Vector3(cLat * Math.cos(aL), -sLat, cLat * Math.sin(aL)));
  }

  const verts = [];
  const vertMap = new Map();
  const getVert = (vx, vy, vz) => {
    const l = Math.hypot(vx, vy, vz) || 1;
    let nx = vx / l, ny = vy / l, nz = vz / l;
    if (Math.abs(ny) < 1e-4) {
      ny = 0;
      const l2 = Math.hypot(nx, nz) || 1;
      nx /= l2;
      nz /= l2;
    }
    const key = `${Math.round(nx * 5000)},${Math.round(ny * 5000)},${Math.round(nz * 5000)}`;
    const prev = vertMap.get(key);
    if (prev !== undefined) return prev;
    const id = verts.length;
    verts.push(new THREE.Vector3(nx, ny, nz));
    vertMap.set(key, id);
    return id;
  };

  const primTris = [];
  const pushTri = (a, b, c) => {
    const va = verts[a], vb = verts[b], vc = verts[c];
    const abx = vb.x - va.x, aby = vb.y - va.y, abz = vb.z - va.z;
    const acx = vc.x - va.x, acy = vc.y - va.y, acz = vc.z - va.z;
    const cx = aby * acz - abz * acy;
    const cy = abz * acx - abx * acz;
    const cz = abx * acy - aby * acx;
    const mx = va.x + vb.x + vc.x, my = va.y + vb.y + vc.y, mz = va.z + vb.z + vc.z;
    if (cx * mx + cy * my + cz * mz >= 0) primTris.push([a, b, c]);
    else primTris.push([a, c, b]);
  };

  const subdivFace = (A, B, C0, keepFn) => {
    const grid = [];
    for (let i = 0; i <= FREQ; i++) {
      grid[i] = [];
      for (let j = 0; j <= FREQ - i; j++) {
        const k = FREQ - i - j;
        if (!keepFn(i, j, k)) continue;
        grid[i][j] = getVert(
          (A.x * i + B.x * j + C0.x * k) / FREQ,
          (A.y * i + B.y * j + C0.y * k) / FREQ,
          (A.z * i + B.z * j + C0.z * k) / FREQ
        );
      }
    }
    for (let i = 0; i < FREQ; i++) {
      for (let j = 0; j < FREQ - i; j++) {
        const k = FREQ - i - j;
        if (keepFn(i, j, k) && keepFn(i + 1, j, k - 1) && keepFn(i, j + 1, k - 1)) {
          pushTri(grid[i][j], grid[i + 1][j], grid[i][j + 1]);
        }
        if (i + j + 2 <= FREQ && keepFn(i + 1, j, k - 1) && keepFn(i, j + 1, k - 1) && keepFn(i + 1, j + 1, k - 2)) {
          pushTri(grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
        }
      }
    }
  };

  const HALF = FREQ / 2;
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    subdivFace(V_N, V_U[j], V_U[i], () => true);
    subdivFace(V_U[i], V_U[j], V_L[i], (_ii, _jj, kk) => kk <= HALF);
    subdivFace(V_U[j], V_L[i], V_L[j], (ii) => ii >= HALF);
  }

  const primaryVertCount = verts.length;

  // Deduplicate primary edges & generate secondary midpoint vertices + secondary triangles
  const primEdgeMap = new Map();
  const primEdges = [];
  const addPrimEdge = (a, b) => {
    const lo = a < b ? a : b, hi = a < b ? b : a;
    const k = lo * 65536 + hi;
    let e = primEdgeMap.get(k);
    if (!e) {
      const va = verts[lo], vb = verts[hi];
      const mid = getVert(va.x + vb.x, va.y + vb.y, va.z + vb.z);
      e = { a: lo, b: hi, mid, isBase: va.y === 0 && vb.y === 0 };
      primEdgeMap.set(k, e);
      primEdges.push(e);
    }
    return e;
  };

  const secEdges = [];
  const secEdgeSet = new Set();
  const addSecEdge = (a, b) => {
    const lo = a < b ? a : b, hi = a < b ? b : a;
    const k = lo * 65536 + hi;
    if (secEdgeSet.has(k)) return;
    secEdgeSet.add(k);
    secEdges.push([lo, hi]);
  };

  // Gate Portal keep-out test (so secondary struts don't cross the arched Gate opening)
  const inPortalHole = (vx, vy, vz, padV = 4, padY = 4) => {
    const px = vx * R_OUTER, py = vy * R_OUTER, pz = vz * R_OUTER;
    const u = px * D.x + pz * D.y;
    if (u < C.R - 120) return false;
    const v = px * P.x + pz * P.y;
    const hw = 19.2 + padV;
    if (Math.abs(v) >= hw) return false;
    const t = Math.min(1, Math.abs(v) / hw);
    const yArch = 28 + (16 + padY) * Math.sqrt(Math.max(0, 1 - t * t));
    return py < yArch;
  };

  const secTris = [];
  for (const [ia, ib, ic] of primTris) {
    const eAB = addPrimEdge(ia, ib);
    const eBC = addPrimEdge(ib, ic);
    const eCA = addPrimEdge(ic, ia);
    const mab = eAB.mid, mbc = eBC.mid, mca = eCA.mid;
    // 3 interior secondary ribs per primary triangle
    addSecEdge(mab, mbc);
    addSecEdge(mbc, mca);
    addSecEdge(mca, mab);
    // 4 secondary triangles with exact primary-edge mask [opp0, opp1, opp2]
    secTris.push(
      { v: [ia, mab, mca], mask: [0, 1, 1] },
      { v: [mab, ib, mbc], mask: [1, 0, 1] },
      { v: [mca, mbc, ic], mask: [1, 1, 0] },
      { v: [mab, mbc, mca], mask: [0, 0, 0] }
    );
  }

  // ---------- 2. Shared Structural Steel Material (Day Painted Steel + Night Rib Fixtures) ----------
  const steelMat = farLayer(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.48,
      metalness: 0.48,
      envMapIntensity: 0.9,
    }),
    "cityDomeSteel",
    kU
  );
  {
    const prev = steelMat.onBeforeCompile;
    steelMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.vertexShader = sh.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float aLight;\nvarying float vLight;\nvarying float vElev;"
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 dLocalP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vec3 dLocalP = transformed;
          #endif
          vElev = clamp(dLocalP.y / 1500.0, 0.0, 1.0);
          vLight = aLight;`
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vLight;\nvarying float vElev;\nuniform float uNight;"
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor + 0.12, roughnessFactor - 0.06, vElev);"
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          float baseBounce = (1.0 - smoothstep(0.0, 0.34, vElev)) * uNight * 0.14;
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.52) * baseBounce;
          if (vLight > 0.5) {
            float topSoft = mix(1.0, 0.58, smoothstep(0.35, 0.95, vElev));
            totalEmissiveRadiance += vec3(1.0, 0.89, 0.70) * (0.06 + uNight * 1.65) * topSoft;
          }`
        );
    };
    steelMat.customProgramCacheKey = () => "cityDomeSteel1";
  }

  // ---------- 3. Primary Ribs: Cambered 3-Chord Warren Space-Frame Trusses (1 Draw Call) ----------
  const L_REF = 210.0;
  const D_REF = 12.0;
  const SAG_PRIM = 3.65;
  const primaryRibGeo = (() => {
    const parts = [];
    const BAYS = 6;
    const zMin = -L_REF * 0.482, zMax = L_REF * 0.482;
    const zAt = (i) => zMin + ((zMax - zMin) * i) / BAYS;
    const cam = (z) => SAG_PRIM * Math.max(0, 1 - Math.pow(z / (L_REF * 0.5), 2));
    const halfW = 1.75;

    for (let i = 0; i < BAYS; i++) {
      const z0 = zAt(i), z1 = zAt(i + 1), zm = (z0 + z1) * 0.5;
      const y0 = cam(z0), y1 = cam(z1), ym = cam(zm);
      const yIn0 = y0 - D_REF, yIn1 = y1 - D_REF, yInM = ym - D_REF;

      // Twin outer box chords (tracking the spherical curvature)
      parts.push(strutBox(-halfW, y0, z0, -halfW, y1, z1, 0.85, 0.95, 0xffffff));
      parts.push(strutBox(halfW, y0, z0, halfW, y1, z1, 0.85, 0.95, 0xffffff));
      // Deep inner main box chord
      parts.push(strutBox(0, yIn0, z0, 0, yIn1, z1, 1.55, 1.35, 0xe4e8ee));
      // Outer transverse tie strut
      if (i > 0) parts.push(strutBox(-halfW, y0, z0, halfW, y0, z0, 0.6, 0.65, 0xd8dee6));
      // Warren V-web diagonals on both flanks (inner apex up to left & right outer chords)
      parts.push(strutBox(0, yIn0, z0, -halfW, ym, zm, 0.52, 0.52, 0xcad2dc));
      parts.push(strutBox(0, yIn0, z0, halfW, ym, zm, 0.52, 0.52, 0xcad2dc));
      parts.push(strutBox(-halfW, ym, zm, 0, yIn1, z1, 0.52, 0.52, 0xcad2dc));
      parts.push(strutBox(halfW, ym, zm, 0, yIn1, z1, 0.52, 0.52, 0xcad2dc));
      // Integrated architectural night light fixture bar along the underside of the inner chord
      if (i >= 1 && i <= BAYS - 2) {
        parts.push(strutBox(0, yInM - 0.82, zm - 5.2, 0, yInM - 0.82, zm + 5.2, 0.55, 0.28, 0x3a3e44, 1.0));
      }
    }
    return mergeGeometries(parts.filter(Boolean));
  })();

  const activePrimEdges = primEdges.filter((e) => !e.isBase);
  const primaryRibs = new THREE.InstancedMesh(primaryRibGeo, steelMat, activePrimEdges.length);
  {
    const m4 = new THREE.Matrix4();
    const xAx = new THREE.Vector3(), yAx = new THREE.Vector3(), zAx = new THREE.Vector3();
    const pA = new THREE.Vector3(), pB = new THREE.Vector3(), mid = new THREE.Vector3();
    const col = new THREE.Color();
    activePrimEdges.forEach((e, k) => {
      const va = verts[e.a], vb = verts[e.b];
      pA.copy(va).multiplyScalar(R_OUTER);
      pB.copy(vb).multiplyScalar(R_OUTER);
      mid.addVectors(pA, pB).multiplyScalar(0.5);
      const len = pA.distanceTo(pB);
      zAx.subVectors(pB, pA).divideScalar(len);
      yAx.addVectors(va, vb).normalize();
      xAx.crossVectors(yAx, zAx).normalize();
      const h = (va.y + vb.y) * 0.5;
      const wSc = ribWidthAt(h);
      const dSc = ribDepthAt(h) / D_REF;
      const lSc = len / L_REF;
      m4.makeBasis(
        xAx.multiplyScalar(wSc),
        yAx.multiplyScalar(dSc),
        zAx.multiplyScalar(lSc)
      ).setPosition(mid);
      primaryRibs.setMatrixAt(k, m4);
      primaryRibs.setColorAt(k, steelToneAt(h, col));
    });
    primaryRibs.instanceMatrix.needsUpdate = true;
    primaryRibs.instanceColor.needsUpdate = true;
  }
  add(primaryRibs, 0);

  // ---------- 4. Secondary Ribs: Cambered Tapered Box-Beams (1 Draw Call, Near LOD) ----------
  const L_SEC_REF = 105.0;
  const SAG_SEC = 0.92;
  const secondaryRibGeo = (() => {
    const parts = [];
    const SEGS = 4;
    const zMin = -L_SEC_REF * 0.48, zMax = L_SEC_REF * 0.48;
    const zAt = (i) => zMin + ((zMax - zMin) * i) / SEGS;
    const cam = (z) => SAG_SEC * Math.max(0, 1 - Math.pow(z / (L_SEC_REF * 0.5), 2));
    for (let i = 0; i < SEGS; i++) {
      const z0 = zAt(i), z1 = zAt(i + 1);
      const y0 = cam(z0), y1 = cam(z1);
      // Outer glazing purlin flange + deeper structural web
      parts.push(strutBox(0, y0 - 0.35, z0, 0, y1 - 0.35, z1, 1.45, 0.7, 0xf6f8fa));
      parts.push(strutBox(0, y0 - 2.1, z0, 0, y1 - 2.1, z1, 0.72, 2.9, 0xd2d8e0));
    }
    return mergeGeometries(parts.filter(Boolean));
  })();

  const activeSecEdges = secEdges.filter(([a, b]) => {
    const va = verts[a], vb = verts[b];
    if (va.y === 0 && vb.y === 0) return false;
    const mx = (va.x + vb.x) * 0.5, my = (va.y + vb.y) * 0.5, mz = (va.z + vb.z) * 0.5;
    if (inPortalHole(mx, my, mz, 6, 6)) return false;
    if (inPortalHole(va.x, va.y, va.z, 3, 3) || inPortalHole(vb.x, vb.y, vb.z, 3, 3)) return false;
    return true;
  });

  const secondaryRibs = new THREE.InstancedMesh(secondaryRibGeo, steelMat, Math.max(1, activeSecEdges.length));
  {
    const m4 = new THREE.Matrix4();
    const xAx = new THREE.Vector3(), yAx = new THREE.Vector3(), zAx = new THREE.Vector3();
    const pA = new THREE.Vector3(), pB = new THREE.Vector3(), mid = new THREE.Vector3();
    const col = new THREE.Color();
    activeSecEdges.forEach(([a, b], k) => {
      const va = verts[a], vb = verts[b];
      pA.copy(va).multiplyScalar(R_OUTER + 0.5);
      pB.copy(vb).multiplyScalar(R_OUTER + 0.5);
      mid.addVectors(pA, pB).multiplyScalar(0.5);
      const len = pA.distanceTo(pB);
      zAx.subVectors(pB, pA).divideScalar(len);
      yAx.addVectors(va, vb).normalize();
      xAx.crossVectors(yAx, zAx).normalize();
      const h = (va.y + vb.y) * 0.5;
      const wSc = 1.15 - 0.35 * h;
      m4.makeBasis(
        xAx.multiplyScalar(wSc),
        yAx.multiplyScalar(wSc),
        zAx.multiplyScalar(len / L_SEC_REF)
      ).setPosition(mid);
      secondaryRibs.setMatrixAt(k, m4);
      secondaryRibs.setColorAt(k, steelToneAt(h, col).multiplyScalar(1.06));
    });
    secondaryRibs.instanceMatrix.needsUpdate = true;
    secondaryRibs.instanceColor.needsUpdate = true;
  }
  add(secondaryRibs, 0);

  // ---------- 5. Cast-Steel Double-Flange Primary Node Hubs & Secondary Saddle Nodes ----------
  const primaryNodeGeo = mergeGeometries([
    // Outer cast-steel bolted hub drum + cover flange
    toSteelPart(new THREE.CylinderGeometry(4.5, 4.9, 2.2, 12).translate(0, -0.4, 0), 0xf0f4f8),
    toSteelPart(new THREE.CylinderGeometry(5.3, 5.3, 0.55, 12).translate(0, 0.55, 0), 0xdbe2ea),
    // Central cast kingpost linking outer & inner chord layers
    toSteelPart(new THREE.CylinderGeometry(1.75, 2.0, D_REF - 1.5, 8).translate(0, -D_REF * 0.5, 0), 0xc2cbd4),
    // Inner cast-steel chord convergence hub boss
    toSteelPart(new THREE.CylinderGeometry(3.3, 2.9, 2.4, 12).translate(0, -D_REF, 0), 0xe2e7ed),
    toSteelPart(new THREE.CylinderGeometry(3.7, 3.7, 0.5, 12).translate(0, -D_REF + 0.9, 0), 0xc8d0da),
    // Subtle recessed node uplight collar
    toSteelPart(new THREE.CylinderGeometry(2.15, 2.15, 0.38, 12).translate(0, -D_REF - 1.25, 0), 0x3b4048, 1.0),
  ]);

  const upperPrimNodes = [];
  const basePrimNodes = [];
  for (let i = 0; i < primaryVertCount; i++) {
    if (verts[i].y > 0.001) upperPrimNodes.push(verts[i]);
    else basePrimNodes.push(verts[i]);
  }

  const orientNode = (v, rSurf, wSc, dSc, m4) => {
    const yAx = v.clone();
    const ref = Math.abs(v.y) > 0.95 ? X1 : Y1;
    const xAx = new THREE.Vector3().crossVectors(ref, yAx).normalize();
    const zAx = new THREE.Vector3().crossVectors(xAx, yAx).normalize();
    return m4
      .makeBasis(xAx.multiplyScalar(wSc), yAx.multiplyScalar(dSc), zAx.multiplyScalar(wSc))
      .setPosition(v.x * rSurf, v.y * rSurf, v.z * rSurf);
  };

  const primaryNodes = new THREE.InstancedMesh(primaryNodeGeo, steelMat, upperPrimNodes.length);
  {
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    upperPrimNodes.forEach((v, k) => {
      const h = v.y;
      orientNode(v, R_OUTER, ribWidthAt(h), ribDepthAt(h) / D_REF, m4);
      primaryNodes.setMatrixAt(k, m4);
      primaryNodes.setColorAt(k, steelToneAt(h, col).multiplyScalar(0.92));
    });
    primaryNodes.instanceMatrix.needsUpdate = true;
    primaryNodes.instanceColor.needsUpdate = true;
  }
  add(primaryNodes, 0);

  const secondaryNodeGeo = mergeGeometries([
    toSteelPart(new THREE.CylinderGeometry(2.45, 2.6, 2.6, 8).translate(0, -1.2, 0), 0xe6ecf2),
    toSteelPart(new THREE.CylinderGeometry(2.95, 2.95, 0.45, 8).translate(0, 0.05, 0), 0xcfd7e0),
  ]);
  const upperSecNodes = [];
  for (let i = primaryVertCount; i < verts.length; i++) {
    const v = verts[i];
    if (v.y <= 0.001) continue;
    if (inPortalHole(v.x, v.y, v.z, 5, 5)) continue;
    upperSecNodes.push(v);
  }
  const secondaryNodes = new THREE.InstancedMesh(secondaryNodeGeo, steelMat, Math.max(1, upperSecNodes.length));
  {
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    upperSecNodes.forEach((v, k) => {
      const h = v.y;
      const sc = 1.15 - 0.35 * h;
      orientNode(v, R_OUTER + 0.5, sc, sc, m4);
      secondaryNodes.setMatrixAt(k, m4);
      secondaryNodes.setColorAt(k, steelToneAt(h, col).multiplyScalar(0.95));
    });
    secondaryNodes.instanceMatrix.needsUpdate = true;
    secondaryNodes.instanceColor.needsUpdate = true;
  }
  add(secondaryNodes, 0);

  // ---------- 6. Static Steel Megastructure (Base Ring Beam, Thrust Shoes, Gate Portal, Catwalks, Apex Mast) ----------
  const staticParts = [];
  const catLightPos = [];

  // 6a. Continuous Base Ring Beam (interrupted cleanly at the Gate Portal opening)
  {
    const gapHalf = Math.atan2(19.5, R_GLASS);
    const ringProfile = [
      [1494.2, -2.5],
      [1502.8, -3.8],
      [1502.8, 8.8],
      [1499.8, 10.6],
      [1499.6, 4.5], // Exterior wall of glazing pocket (glass sits cleanly at 1498.5)
      [1497.4, 4.5], // Interior wall of glazing pocket
      [1497.4, 11.4],
      [1494.8, 10.2],
      [1494.2, 3.2],
    ];
    staticParts.push(sweepRing(ringProfile, 160, gateAz + gapHalf, gateAz + Math.PI * 2 - gapHalf, 0x4b535d, 0, true));

    // Recessed perimeter uplight trim along inner ring beam cornice
    const trimProfile = [
      [1494.0, 2.55],
      [1494.3, 2.55],
      [1494.3, 3.05],
      [1494.0, 3.05],
    ];
    staticParts.push(sweepRing(trimProfile, 160, gateAz + gapHalf, gateAz + Math.PI * 2 - gapHalf, 0x3b4048, 1.0, false));

    // 40 Monumental Base Anchor Thrust Shoes at every primary base node
    for (const v of basePrimNodes) {
      const th = Math.atan2(v.z, v.x);
      const q = new THREE.Quaternion().setFromAxisAngle(Y1, -th);
      const bx = Math.cos(th) * (R_OUTER - 1.5);
      const bz = Math.sin(th) * (R_OUTER - 1.5);
      const shoe = mergeGeometries([
        toSteelPart(new THREE.BoxGeometry(11.5, 13.5, 11.0).translate(0, 5.5, 0), 0x454d57),
        toSteelPart(new THREE.BoxGeometry(14.5, 5.0, 14.0).translate(0, 1.5, 0), 0x3a414a),
        toSteelPart(new THREE.CylinderGeometry(3.4, 4.0, 7.0, 8).rotateZ(Math.PI * 0.16).translate(-2.2, 12.2, 0), 0x5c6570),
      ]);
      shoe.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(bx, 0, bz), q, new THREE.Vector3(1, 1, 1)));
      staticParts.push(shoe);
    }
  }

  // 6b. Heavy Arched Gate Portal + Structural Transfer Braces
  {
    const toPortalWorld = (g) => {
      const pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const u = pa.getX(i), y = pa.getY(i), v = pa.getZ(i);
        pa.setXYZ(i, D.x * u + P.x * v, y, D.y * u + P.y * v);
      }
      g.computeVertexNormals();
      return g;
    };
    const pBox = (u0, u1, y0, y1, v0, v1, hex, light = 0) => {
      const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0).translate((u0 + u1) * 0.5, (y0 + y1) * 0.5, (v0 + v1) * 0.5);
      return toSteelPart(toPortalWorld(g), hex, light);
    };
    const uIn = 1495.3, uOut = 1502.2;
    // Heavy portal jamb piers flanking the Gate opening
    for (const sgn of [-1, 1]) {
      const vA = sgn * 19.2, vB = sgn * 25.0;
      staticParts.push(pBox(uIn, uOut, -3, 28.5, Math.min(vA, vB), Math.max(vA, vB), 0x4d5560));
      // Stepped architectural plinth & outer buttress fin
      staticParts.push(pBox(uIn - 0.8, uOut + 1.4, -3, 12.0, Math.min(vA, sgn * 27.5), Math.max(vA, sgn * 27.5), 0x3f4650));
      // Vertical soffit accent light bar inside each jamb
      staticParts.push(pBox(uIn + 2.5, uIn + 3.2, 4.0, 27.5, sgn * 19.05 - 0.15, sgn * 19.05 + 0.15, 0x3b4048, 1.0));
    }

    // Sweeping segmented structural steel portal arch (springline y = 28 -> crown y = 44 clear, 49.2 extrados)
    const ARCH_SEGS = 20;
    const archPts = [];
    for (let i = 0; i <= ARCH_SEGS; i++) {
      const t = (i / ARCH_SEGS) * Math.PI;
      const c = Math.cos(t), s = Math.sin(t);
      const vi = 19.2 * c, yi = 28.0 + 16.0 * s;
      const vo = 24.8 * c, yo = 28.0 + 21.6 * s;
      const uC = Math.sqrt(R_GLASS * R_GLASS - vi * vi);
      archPts.push({ vi, yi, vo, yo, u0: uC - 3.2, u1: uC + 3.8 });
    }
    const aPos = [];
    const pushQuad = (a, b, c, d) => aPos.push(...a, ...b, ...c, ...b, ...d, ...c);
    const pw = (u, y, v) => [D.x * u + P.x * v, y, D.y * u + P.y * v];
    for (let i = 0; i < ARCH_SEGS; i++) {
      const A = archPts[i], B = archPts[i + 1];
      const A_i0 = pw(A.u0, A.yi, A.vi), A_i1 = pw(A.u1, A.yi, A.vi);
      const A_o0 = pw(A.u0, A.yo, A.vo), A_o1 = pw(A.u1, A.yo, A.vo);
      const B_i0 = pw(B.u0, B.yi, B.vi), B_i1 = pw(B.u1, B.yi, B.vi);
      const B_o0 = pw(B.u0, B.yo, B.vo), B_o1 = pw(B.u1, B.yo, B.vo);
      // Inner arch soffit, outer extrados, city-facing side, pad-facing side
      pushQuad(A_i0, B_i0, A_i1, B_i1);
      pushQuad(A_o1, B_o1, A_o0, B_o0);
      pushQuad(A_i0, A_o0, B_i0, B_o0);
      pushQuad(A_o1, A_i1, B_o1, B_i1);

      // Transverse bolted rib stiffening collars every 2 segments + soffit lights
      if (i % 2 === 1) {
        const vm = (A.vi + B.vi) * 0.5, ym = (A.yi + B.yi) * 0.5;
        const vom = (A.vo + B.vo) * 0.5, yom = (A.yo + B.yo) * 0.5;
        const um = (A.u0 + A.u1) * 0.5;
        const [x0, z0] = toXZ(um, vm), [x1, z1] = toXZ(um, vom);
        staticParts.push(strutBox(x0, ym, z0, x1, yom, z1, 7.8, 0.85, 0x646e7a));
        catLightPos.push([D.x * (um + 0.5) + P.x * vm, ym - 0.15, D.y * (um + 0.5) + P.y * vm]);
      }
    }
    const archGeo = new THREE.BufferGeometry();
    archGeo.setAttribute("position", new THREE.Float32BufferAttribute(aPos, 3));
    archGeo.computeVertexNormals();
    staticParts.push(toSteelPart(archGeo, 0x525b66));

    // Diagonal structural transfer braces tying the Gate Portal arch into the geodesic frame
    const braceDefs = [
      [[1496.5, 48.0, 0], [1491.0, 92.0, -34]],
      [[1496.5, 48.0, 0], [1491.0, 92.0, 34]],
      [[1496.5, 43.0, -17], [1491.5, 86.0, -56]],
      [[1496.5, 43.0, 17], [1491.5, 86.0, 56]],
      [[1496.5, 29.0, -23.5], [1493.0, 52.0, -58]],
      [[1496.5, 29.0, 23.5], [1493.0, 52.0, 58]],
    ];
    for (const [p0, p1] of braceDefs) {
      const [x0, z0] = toXZ(p0[0], p0[2]), [x1, z1] = toXZ(p1[0], p1[2]);
      staticParts.push(strutBox(x0, p0[1], z0, x1, p1[1], z1, 1.8, 2.2, 0x5d6773));
    }
  }

  // 6c. Five Maintenance Catwalk Rings + Guardrails + Cantilever Brackets + Lights
  const catLevels = [
    { deg: 11.0, segs: 144, lightStep: 42 },
    { deg: 26.5, segs: 128, lightStep: 42 },
    { deg: 46.0, segs: 104, lightStep: 40 },
    { deg: 68.0, segs: 72, lightStep: 36 },
    { deg: 82.0, segs: 48, lightStep: 28 },
  ];
  for (const lv of catLevels) {
    const lat = (lv.deg * Math.PI) / 180;
    const h = Math.sin(lat);
    const depth = ribDepthAt(h);
    const rShell = R_OUTER - depth - 2.0;
    const rWalk = rShell * Math.cos(lat);
    const yWalk = rShell * Math.sin(lat);
    const deckCol = new THREE.Color();
    steelToneAt(h, deckCol).multiplyScalar(0.82);
    const deckHex = deckCol.getHex();
    const railHex = steelToneAt(h, new THREE.Color()).multiplyScalar(1.02).getHex();

    // Main walkway deck girder (3.2 m wide)
    const deckProf = [
      [rWalk - 1.6, yWalk - 0.65],
      [rWalk + 1.6, yWalk - 0.65],
      [rWalk + 1.6, yWalk],
      [rWalk - 1.6, yWalk],
    ];
    staticParts.push(sweepRing(deckProf, lv.segs, 0, Math.PI * 2, deckHex, 0, false));

    // Inner & outer safety guardrails
    for (const dr of [-1.52, 1.52]) {
      const railProf = [
        [rWalk + dr - 0.1, yWalk + 1.15],
        [rWalk + dr + 0.1, yWalk + 1.15],
        [rWalk + dr + 0.1, yWalk + 1.38],
        [rWalk + dr - 0.1, yWalk + 1.38],
      ];
      staticParts.push(sweepRing(railProf, lv.segs, 0, Math.PI * 2, railHex, 0, false));
    }

    // Cantilever support brackets tying back to the dome chords + catwalk lights
    const circ = Math.PI * 2 * rWalk;
    const nBr = Math.max(16, Math.round(circ / 65));
    const rOutAt = R_OUTER * Math.cos(lat);
    const yOutAt = R_OUTER * Math.sin(lat);
    for (let i = 0; i < nBr; i++) {
      const th = (i / nBr) * Math.PI * 2;
      const c = Math.cos(th), s = Math.sin(th);
      staticParts.push(
        strutBox(c * (rWalk - 1.2), yWalk - 0.5, s * (rWalk - 1.2), c * rOutAt, yOutAt, s * rOutAt, 0.55, 0.65, deckHex)
      );
      staticParts.push(
        strutBox(c * (rWalk - 1.5), yWalk, s * (rWalk - 1.5), c * (rWalk - 1.5), yWalk + 1.35, s * (rWalk - 1.5), 0.16, 0.16, railHex)
      );
    }

    const nLights = Math.max(16, Math.round(circ / lv.lightStep));
    for (let i = 0; i < nLights; i++) {
      const th = ((i + 0.5) / nLights) * Math.PI * 2;
      catLightPos.push([Math.cos(th) * (rWalk - 1.4), yWalk + 0.85, Math.sin(th) * (rWalk - 1.4)]);
    }
  }

  // 6d. Zenith Crown Oculus Ring & Apex Sensor/Lightning Mast
  {
    const yTop = R_OUTER;
    const oculusProf = [
      [18.0, yTop - 9.5],
      [23.5, yTop - 9.5],
      [23.5, yTop - 0.5],
      [18.0, yTop - 0.5],
    ];
    staticParts.push(sweepRing(oculusProf, 30, 0, Math.PI * 2, 0xc8d1db, 0, false));
    // Tapered apex spire rising cleanly above the zenith hub
    staticParts.push(toSteelPart(new THREE.CylinderGeometry(0.45, 2.6, 26, 8).translate(0, yTop + 13, 0), 0xd8dfe8));
    staticParts.push(toSteelPart(new THREE.CylinderGeometry(4.2, 4.2, 0.7, 10).translate(0, yTop + 6.5, 0), 0xbfc8d4));
  }

  const staticSteel = new THREE.Mesh(mergeGeometries(staticParts.filter(Boolean)), steelMat);
  add(staticSteel, 0);

  // ---------- 7. Five Industrial Maintenance Service Gantries (1 Draw Call, Near LOD) ----------
  const gantryGeo = (() => {
    const p = [];
    const span = 38.0;
    // Twin yellow industrial truss booms
    for (const sgn of [-1, 1]) {
      p.push(strutBox(sgn * 2.2, 0, -span * 0.5, sgn * 2.2, 0, span * 0.5, 0.65, 0.75, 0xd89c28));
      p.push(strutBox(sgn * 2.2, -2.6, -span * 0.46, sgn * 2.2, -2.6, span * 0.46, 0.55, 0.65, 0xc48820));
      for (let k = -4; k <= 4; k++) {
        const z0 = k * 4.2, z1 = (k + 1) * 4.2;
        if (k < 4) p.push(strutBox(sgn * 2.2, 0, z0, sgn * 2.2, -2.6, z1, 0.3, 0.3, 0xb88022));
      }
    }
    // End bogie carriages riding the space frame
    for (const sgn of [-1, 1]) {
      p.push(toSteelPart(new THREE.BoxGeometry(6.8, 2.2, 4.2).translate(0, 0.9, sgn * (span * 0.5 - 1.2)), 0x3b424c));
    }
    // Central underslung maintenance operator cabin + safety deck + work floodlights
    p.push(toSteelPart(new THREE.BoxGeometry(5.2, 3.6, 8.5).translate(0, -4.4, 0), 0xd4dae2));
    p.push(toSteelPart(new THREE.BoxGeometry(5.4, 1.3, 6.2).translate(0, -4.0, 0), 0x1d2934));
    p.push(toSteelPart(new THREE.BoxGeometry(5.6, 0.5, 11.5).translate(0, -2.5, 0), 0x4b525c));
    for (const sgn of [-1, 1]) {
      p.push(toSteelPart(new THREE.BoxGeometry(1.1, 0.55, 0.9).translate(0, -6.35, sgn * 3.8), 0x3b4048, 1.0));
    }
    return mergeGeometries(p.filter(Boolean));
  })();

  const gantrySpecs = [
    { azOff: 22, deg: 17.5, yaw: 0.4 },
    { azOff: 98, deg: 32.0, yaw: -0.5 },
    { azOff: 175, deg: 24.5, yaw: 0.35 },
    { azOff: 248, deg: 38.5, yaw: -0.42 },
    { azOff: 316, deg: 54.0, yaw: 0.28 },
  ];
  const gantries = new THREE.InstancedMesh(gantryGeo, steelMat, gantrySpecs.length);
  {
    const m4 = new THREE.Matrix4();
    const nVec = new THREE.Vector3(), xAx = new THREE.Vector3(), zAx = new THREE.Vector3();
    const rotQ = new THREE.Quaternion();
    gantrySpecs.forEach((gs, k) => {
      const th = gateAz + (gs.azOff * Math.PI) / 180;
      const lat = (gs.deg * Math.PI) / 180;
      const h = Math.sin(lat);
      const rPos = R_OUTER - ribDepthAt(h) - 1.8;
      nVec.set(Math.cos(lat) * Math.cos(th), Math.sin(lat), Math.cos(lat) * Math.sin(th)).normalize();
      xAx.crossVectors(Y1, nVec).normalize();
      zAx.crossVectors(xAx, nVec).normalize();
      rotQ.setFromAxisAngle(nVec, gs.yaw);
      xAx.applyQuaternion(rotQ);
      zAx.applyQuaternion(rotQ);
      m4.makeBasis(xAx, nVec, zAx).setPosition(nVec.x * rPos, nVec.y * rPos, nVec.z * rPos);
      gantries.setMatrixAt(k, m4);
    });
    gantries.instanceMatrix.needsUpdate = true;
  }
  add(gantries, 0);

  // ---------- 8. Catwalk Lights & Aviation Warning Beacons (2 Lightweight Instanced Draw Calls) ----------
  const catLightM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe4b8 }), "cityDomeCatLight", kU);
  const catwalkLights = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.65, 0.45, 0.65),
    catLightM,
    Math.max(1, catLightPos.length)
  );
  {
    const m4 = new THREE.Matrix4();
    catLightPos.forEach(([x, y, z], k) => {
      catwalkLights.setMatrixAt(k, m4.makeTranslation(x, y, z));
    });
    catwalkLights.instanceMatrix.needsUpdate = true;
  }
  add(catwalkLights, 0);

  const avPos = [[0, R_OUTER + 26.5, 0]]; // Zenith apex master aviation beacon
  for (const [deg, count] of [[82, 5], [68, 10], [46, 10]]) {
    const lat = (deg * Math.PI) / 180;
    const r = (R_GLASS + 3.5) * Math.cos(lat);
    const y = (R_GLASS + 3.5) * Math.sin(lat);
    for (let i = 0; i < count; i++) {
      const th = az0 + (i / count) * Math.PI * 2;
      avPos.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
  }
  const avBeaconM = farLayer(new THREE.MeshBasicMaterial({ color: 0xff2818 }), "cityDomeAvBeacon", kU);
  const avBeacons = new THREE.InstancedMesh(new THREE.SphereGeometry(2.2, 8, 6), avBeaconM, avPos.length);
  {
    const m4 = new THREE.Matrix4();
    avPos.forEach(([x, y, z], k) => {
      const sc = k === 0 ? 1.55 : 1.0;
      avBeacons.setMatrixAt(k, m4.makeScale(sc, sc, sc).setPosition(x, y, z));
    });
    avBeacons.instanceMatrix.needsUpdate = true;
  }
  add(avBeacons, 0);

  // ---------- 9. Geodesic Glazing / ETFE Cushion Shell (1 ShaderMaterial Draw Call) ----------
  const glassGeo = (() => {
    const SUB = 4; // 4x4 micro-tessellation per secondary triangle -> 40,960 smooth triangles
    const triTotal = secTris.length * SUB * SUB;
    const pos = new Float32Array(triTotal * 9);
    const nrm = new Float32Array(triTotal * 9);
    const bary = new Float32Array(triTotal * 9);
    const pMask = new Float32Array(triTotal * 9);
    const cell = new Float32Array(triTotal * 3);
    let vp = 0, cp = 0;

    const pushV = (va, vb, vc, u, v, w, mask, cid) => {
      let x = va.x * u + vb.x * v + vc.x * w;
      let y = va.y * u + vb.y * v + vc.y * w;
      let z = va.z * u + vb.z * v + vc.z * w;
      const l = Math.hypot(x, y, z) || 1;
      x /= l; y /= l; z /= l;
      pos[vp] = x * R_GLASS; pos[vp + 1] = y * R_GLASS; pos[vp + 2] = z * R_GLASS;
      nrm[vp] = x; nrm[vp + 1] = y; nrm[vp + 2] = z;
      bary[vp] = u; bary[vp + 1] = v; bary[vp + 2] = w;
      pMask[vp] = mask[0]; pMask[vp + 1] = mask[1]; pMask[vp + 2] = mask[2];
      vp += 3;
      cell[cp++] = cid;
    };

    for (let ti = 0; ti < secTris.length; ti++) {
      const { v: [ia, ib, ic], mask } = secTris[ti];
      const va = verts[ia], vb = verts[ib], vc = verts[ic];
      for (let i = 0; i < SUB; i++) {
        for (let j = 0; j < SUB - i; j++) {
          const k = SUB - i - j;
          const u0 = i / SUB, v0 = j / SUB, w0 = k / SUB;
          const u1 = (i + 1) / SUB, v1 = (j + 1) / SUB, w1 = (k - 1) / SUB;
          pushV(va, vb, vc, u0, v0, w0, mask, ti);
          pushV(va, vb, vc, u1, v0, w1, mask, ti);
          pushV(va, vb, vc, u0, v1, w1, mask, ti);
          if (i + j + 2 <= SUB) {
            const w2 = (k - 2) / SUB;
            pushV(va, vb, vc, u1, v0, w1, mask, ti);
            pushV(va, vb, vc, u1, v1, w2, mask, ti);
            pushV(va, vb, vc, u0, v1, w1, mask, ti);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
    g.setAttribute("aBary", new THREE.BufferAttribute(bary, 3));
    g.setAttribute("aPrimMask", new THREE.BufferAttribute(pMask, 3));
    g.setAttribute("aCell", new THREE.BufferAttribute(cell, 1));
    return g;
  })();

  const glassMat = new THREE.ShaderMaterial({
    uniforms: {
      uFarK: kU,
      uNight: { value: 0 },
      uNear: { value: 1 },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uDoor: { value: C.D },
    },
    transparent: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `
      uniform float uFarK;
      attribute vec3 aBary;
      attribute vec3 aPrimMask;
      attribute float aCell;
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vW;
      varying vec3 vBary;
      varying vec3 vPrimMask;
      varying float vCell;
      void main() {
        vP = position;
        vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
        vW = w;
        vN = normalize(mat3(modelMatrix) * normal);
        vBary = aBary;
        vPrimMask = aPrimMask;
        vCell = aCell;
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uFarK, 1.0);
      }`,
    fragmentShader: `
      uniform float uNight;
      uniform float uNear;
      uniform vec3 uSun;
      uniform vec2 uDoor;
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vW;
      varying vec3 vBary;
      varying vec3 vPrimMask;
      varying float vCell;

      float dHash(vec3 p) {
        return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      }
      float dNoise2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(dHash(vec3(i, 1.0)), dHash(vec3(i + vec2(1.0, 0.0), 1.0)), f.x),
          mix(dHash(vec3(i + vec2(0.0, 1.0), 1.0)), dHash(vec3(i + vec2(1.0, 1.0), 1.0)), f.x),
          f.y
        );
      }
      // Energy-conserving AA line: crisp up close, converges smoothly to physical fill at 4K/grazing
      float aaLine(float d, float halfW, float fw) {
        float w = max(fw, 1e-4);
        float edge = smoothstep(halfW + w * 0.75, max(0.0, halfW - w * 0.75), d);
        float avg = clamp(halfW * 2.0, 0.0, 1.0);
        return mix(edge, avg, smoothstep(0.18, 0.78, w));
      }

      void main() {
        // Arched Gate Portal opening cutout (matches 3D steel portal arch)
        float uLoc = dot(vP.xz, uDoor);
        float vLoc = dot(vP.xz, vec2(-uDoor.y, uDoor.x));
        if (uLoc > 0.0 && abs(vLoc) < 19.2) {
          float tA = clamp(vLoc / 19.2, -1.0, 1.0);
          float yArch = 28.0 + 16.0 * sqrt(max(0.0, 1.0 - tA * tA));
          if (vP.y < yArch) discard;
        }

        vec3 Nout = normalize(vN);
        vec3 toEye = normalize(cameraPosition - vW);
        float hNorm = clamp(vP.y / ${R_GLASS.toFixed(1)}, 0.0, 1.0);

        // 5x5 glazed cassette panels inside each ~105 m secondary geodesic triangle (~21 m panes)
        vec3 g = vBary * 5.0;
        vec3 fg = fract(g);
        vec3 dSub = min(fg, 1.0 - fg);
        vec3 fwSub = fwidth(g);
        float subMaxFw = max(fwSub.x, max(fwSub.y, fwSub.z));

        // Slim glazing mullions between panels
        float mul = max(
          aaLine(dSub.x, 0.022, fwSub.x),
          max(aaLine(dSub.y, 0.022, fwSub.y), aaLine(dSub.z, 0.022, fwSub.z))
        );

        // Perimeter gasket seam of each secondary cell + far-LOD structural frame reinforcement
        vec3 fwB = fwidth(vBary);
        float secSeam = max(
          aaLine(vBary.x, 0.0085, fwB.x),
          max(aaLine(vBary.y, 0.0085, fwB.y), aaLine(vBary.z, 0.0085, fwB.z))
        );
        float primFar = 0.0;
        if (uNear < 0.99) {
          float pL = max(
            vPrimMask.x * aaLine(vBary.x, 0.024, fwB.x),
            max(vPrimMask.y * aaLine(vBary.y, 0.024, fwB.y), vPrimMask.z * aaLine(vBary.z, 0.024, fwB.z))
          );
          primFar = pL * (1.0 - uNear);
        }

        // Per-panel deterministic tint, slight facet tilt & subtle ETFE/glass cushion pillowing
        float panelVis = 1.0 - smoothstep(0.14, 0.65, subMaxFw);
        vec3 cellId = floor(g);
        float h1 = dHash(cellId + vec3(vCell * 0.137, vCell * 0.293, 1.7));
        float h2 = dHash(cellId + vec3(vCell * 0.211, vCell * 0.173, 5.3));
        float h3 = dHash(cellId + vec3(vCell * 0.317, vCell * 0.119, 9.1));

        // Local tangent frame on sphere for cushion & per-panel normal variation
        vec3 upRef = abs(Nout.y) > 0.96 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 T = normalize(cross(upRef, Nout));
        vec3 B = cross(Nout, T);
        vec2 tilt = (vec2(h2, h3) - 0.5) * 0.055 * panelVis;
        vec2 pillow = vec2(fg.x - fg.y, fg.z - 0.5) * 0.032 * panelVis;
        vec3 Np = normalize(Nout + T * (tilt.x + pillow.x) + B * (tilt.y + pillow.y));

        // View & sun lighting (supports both inside and outside DoubleSide viewing)
        float ndotv = abs(dot(Np, toEye));
        float fres = pow(1.0 - ndotv, 3.0);
        vec3 Nside = gl_FrontFacing ? Np : -Np;
        float specSharp = pow(max(dot(reflect(-toEye, Nside), uSun), 0.0), mix(92.0, 58.0, h1));
        float specBroad = pow(max(dot(reflect(-toEye, Nside), uSun), 0.0), 14.0) * (0.65 + 0.7 * h2);
        // Subtle transmitted sun sheen when looking up toward the sun from inside
        float transSheen = gl_FrontFacing ? 0.0 : pow(max(dot(-toEye, uSun), 0.0), 18.0) * 0.28;
        float sunHit = (specSharp * (gl_FrontFacing ? 1.05 : 0.65) + specBroad * 0.16 + transSheen) * (1.0 - uNight * 0.92);

        // Subtle base weathering / condensation streaks in the lower ~220 m
        float lowBand = pow(1.0 - smoothstep(0.0, 0.15, hNorm), 1.7);
        float az = atan(vP.z, vP.x);
        float streakFw = fwidth(az * 95.0);
        float streakK = 1.0 - smoothstep(0.25, 0.9, streakFw);
        float streak = mix(0.5, dNoise2(vec2(az * 95.0, hNorm * 14.0)) * 0.65 + dNoise2(vec2(az * 240.0, hNorm * 6.0)) * 0.35, streakK);
        float dirt = lowBand * (0.45 + 0.55 * streak);

        // Panel tint (slight variation between cool sky-glass and sea-tint panes)
        vec3 paneColDay = mix(vec3(0.72, 0.83, 0.93), vec3(0.84, 0.90, 0.88), mix(0.5, h1, panelVis));
        paneColDay = mix(paneColDay, vec3(0.68, 0.67, 0.63), dirt * 0.48);
        vec3 paneColNight = mix(vec3(0.18, 0.23, 0.30), vec3(0.78, 0.60, 0.40), lowBand * 0.65);
        vec3 glassCol = mix(paneColDay, paneColNight, uNight);

        // Structural mullion & far-LOD frame color (darker near base, lighter architectural steel aloft)
        vec3 mulDay = mix(vec3(0.32, 0.36, 0.41), vec3(0.76, 0.80, 0.85), smoothstep(0.0, 0.85, hNorm));
        vec3 mulNight = mix(vec3(0.26, 0.24, 0.22), vec3(0.18, 0.20, 0.24), smoothstep(0.0, 0.5, hNorm));
        vec3 mulCol = mix(mulDay, mulNight, uNight);

        float frameMask = max(max(mul * 0.82, secSeam * 0.92), primFar);
        vec3 sunTint = mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.86, 0.68), smoothstep(0.4, 0.0, uSun.y));

        vec3 col = mix(glassCol * (0.58 - 0.18 * uNight), mulCol * (0.85 - 0.45 * uNight), frameMask);
        col += sunTint * sunHit * (1.0 - frameMask * 0.72) * 2.1;
        // Soft warm city-light catch on lower mullions at night
        col += vec3(1.0, 0.80, 0.54) * frameMask * lowBand * uNight * 0.35;

        float baseAlpha = mix(0.032, 0.022, uNight) + (h1 - 0.5) * 0.012 * panelVis;
        float alpha = baseAlpha
          + fres * mix(0.27, 0.14, uNight)
          + dirt * mix(0.085, 0.04, uNight)
          + mul * mix(0.28, 0.16, uNight)
          + secSeam * mix(0.24, 0.14, uNight)
          + primFar * mix(0.68, 0.45, uNight)
          + sunHit * 0.68;

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const domeGlass = add(new THREE.Mesh(glassGeo, glassMat), 1);
  C.domeM = glassMat;

  // ---------- 10. 2-LOD Update & Dynamic Night / Aviation Beacon Lighting ----------
  const nearOnly = [secondaryRibs, primaryNodes, secondaryNodes, gantries, catwalkLights];
  let isNearDetail = true;

  return {
    glassMat,
    domeGlass,
    primaryRibs,
    secondaryRibs,
    staticSteel,
    update(t, nightK, sunDir, camDist) {
      glassMat.uniforms.uNight.value = nightK;
      if (sunDir) glassMat.uniforms.uSun.value.copy(sunDir);

      // Smoothly blend far-LOD shader lines & toggle fine 3D meshes beyond 4.1 km
      const nearK = 1 - Math.min(1, Math.max(0, (camDist - (C.R + 1700)) / 1200));
      glassMat.uniforms.uNear.value = nearK;
      const wantNear = camDist < C.R + 2650;
      if (wantNear !== isNearDetail) {
        isNearDetail = wantNear;
        for (const m of nearOnly) m.visible = wantNear;
      }

      // Catwalk lights glow softly at night, subtle in day
      catLightM.color.setRGB(1.0, 0.88, 0.68).multiplyScalar(0.18 + nightK * 2.15);

      // Synchronized red aviation obstruction beacons near top of dome
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 2.3), 4.0);
      avBeaconM.color.setRGB(1.0, 0.12, 0.08).multiplyScalar((0.35 + pulse * 2.8) * (0.55 + nightK * 0.95));
    },
  };
}
```

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    // ---------- Geodesic Dome & Pad Beacon ----------
    {
      const m = new THREE.ShaderMaterial({
        uniforms: { uFarK: kU, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uDoor: { value: C.D } },
        transparent: false, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `
          uniform float uFarK;
          varying vec3 vP; varying vec3 vN; varying vec3 vW;
          void main() {
            vP = position; vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; vW = w;
            vN = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uFarK, 1.0);
          }`,
        fragmentShader: `
          uniform float uNight; uniform vec3 uSun; uniform vec2 uDoor;
          varying vec3 vP; varying vec3 vN; varying vec3 vW;
          float lines(float v, float n) { float f = abs(fract(v * n) - 0.5); return 1.0 - smoothstep(0.0, fwidth(v * n) * 1.2, 0.5 - f); }
          void main() {
            if (dot(vP.xz, uDoor) > 0.0 && abs(dot(vP.xz, vec2(-uDoor.y, uDoor.x))) < 18.0 && vP.y < 38.0) discard;
            vec3 d = normalize(vP);
            float lat = asin(clamp(d.y, -1.0, 1.0)) / 1.5708;
            float lon = atan(d.z, d.x) / 6.2832 + 0.5;
            float g = max(max(lines(lat, 9.0), lines(lon + lat * 0.35, 24.0)), lines(lon - lat * 0.35, 24.0));
            vec3 toEye = normalize(cameraPosition - vW);
            float fres = pow(1.0 - abs(dot(normalize(vN), toEye)), 3.0);
            float glint = pow(max(dot(reflect(-toEye, normalize(vN)), uSun), 0.0), 60.0);
            vec3 c = mix(vec3(0.75, 0.82, 0.9), vec3(1.0, 0.92, 0.78), uNight);
            float a = 0.035 + fres * 0.35 + g * (0.35 + uNight * 0.15) + glint * 0.8;
            gl_FragColor = vec4(c * (0.6 - 0.25 * uNight + g * (0.8 - 0.6 * uNight) + glint * 3.0), clamp(a, 0.0, 0.9));
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      add(new THREE.Mesh(new THREE.SphereGeometry(C.R - 3, 160, 64, 0, Math.PI * 2, 0, Math.PI / 2), m), 1);
      C.domeM = m;
      const beamTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,0.25)"); gr.addColorStop(0.97, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: false });
=======
    // ---------- Geodesic Dome & Pad Beacon ----------
    {
      C.dome = buildSkyDome({ C, add, farLayer, kU, cityU, toXZ, D, P });
      const beamTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,0.25)"); gr.addColorStop(0.97, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: false });
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
        C.coreM.color.setRGB(1, 0.69, 0.44).multiplyScalar(0.75 + 0.2 * Math.sin(t * 1.7) + nightK * 1.0);
        C.domeM.uniforms.uNight.value = nightK;
        C.ventM.opacity = (0.5 + nightK * 0.35) * (0.82 + 0.18 * Math.sin(t * 1.1));
        citySound(t, Math.min(0.1, Math.max(0, t - (C.lastT ?? t))), nightK);
        C.lastT = t;
        C.beamM.opacity = (0.06 + nightK * 0.3) * (0.85 + 0.15 * Math.sin(t * 0.8));
        if (sunDir) C.domeM.uniforms.uSun.value.copy(sunDir);
=======
        C.coreM.color.setRGB(1, 0.69, 0.44).multiplyScalar(0.75 + 0.2 * Math.sin(t * 1.7) + nightK * 1.0);
        C.dome.update(t, nightK, sunDir, d);
        C.ventM.opacity = (0.5 + nightK * 0.35) * (0.82 + 0.18 * Math.sin(t * 1.1));
        citySound(t, Math.min(0.1, Math.max(0, t - (C.lastT ?? t))), nightK);
        C.lastT = t;
        C.beamM.opacity = (0.06 + nightK * 0.3) * (0.85 + 0.15 * Math.sin(t * 0.8));
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      if (C.domeM?.fragmentShader) {
        C.domeM.fragmentShader = C.domeM.fragmentShader
          .replace("g * (0.35 + uNight * 0.15)", "g * (0.20 + uNight * 0.10)")
          .replace("g * (0.8 - 0.6 * uNight)", "g * (0.34 - 0.18 * uNight)");
        C.domeM.needsUpdate = true;
      }
=======
>>>>>>> REPLACE

### Summary
- **New `33d-dome.js`** (`buildSkyDome` — load via `<script src="33d-dome.js"></script>` before `33g-skycity-gemini.js`): replaces the placeholder lat/long webbing with a believable 3 km engineered icosahedral geodesic space-frame megastructure (`9` draw calls near/inside, `4` draw calls far away):
  - **Double-layer geodesic frame**: Frequency-8 primary ribs (cambered 3-chord Warren space-frame trusses, 13.5 m deep at the base tapering to 9.3 m at the zenith, painted darker steel-grey near the rim and lighter architectural steel-white aloft, with integrated warm night-light bars along the inner chord) and frequency-16 secondary cambered box-beam ribs.
  - **Cast-steel node hubs**: Double-flange bolted/welded space-frame hubs with central kingposts and subtle night uplight collars at primary intersections, plus saddle nodes at secondary intersections.
  - **Base ring beam & arched Gate Portal**: Continuous profiled perimeter compression ring with recessed glazing pocket, promenade cornice uplight, 40 base anchor thrust shoes, and a heavy boxed steel arched portal framing the landing-pad gate opening (with transverse stiffening collars, soffit lights, and 6 diagonal transfer braces into the dome frame).
  - **Maintenance details**: 5 cantilevered maintenance catwalk rings (11°–82° latitude) with safety rails and ~650 warm lights, 5 industrial yellow-and-slate service gantries with bogies/cabins/work lights, zenith crown oculus ring & apex mast, and 26 pulsing red aviation obstruction beacons.
  - **Anti-aliased geodesic glazing shader**: Built directly on the matching geodesic mesh with barycentric `5×5` glazed cassettes (~21 m panels), energy-conserving `fwidth` anti-aliased slim mullions (shimmer-free at 4K), subtle per-panel tint/tilt/cushion sun catching, weathered base streaks, arched portal cutout, `DoubleSide` inside/outside reflections, `uFarK` far-layer support, and seamless 2-LOD distance switching.
- **Updated `33g-skycity-gemini.js` & `30-lobby.js`**: Wired `buildSkyDome` + `C.dome.update(t, nightK, sunDir, d)` and removed the obsolete `30-lobby.js` string-replace patch.

END OF ROUND 11.