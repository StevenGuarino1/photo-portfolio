// Sky City v2 - Round 31: Master Plan Zones as Plain Blocks, Lakes/Dams/Streams, Lanes/Bridges,
// Footpaths, Forest Chunks, Markers, and Calm Night Lighting.
// All meshes & materials are created at build time with farLayer so title-screen warm-up compiles everything.

function buildZones(ctx) {
  const { C, root, add, farLayer, kU, cityU, toXZ, D, P, land } = ctx;
  const H = C.H;
  const keepD = C.keepD;
  const R = land.R;
  const S = land.S;
  const DEG = Math.PI / 180;
  const rand = rng(312026);

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const angd = (a, b) => (((a - b + 180) % 360) + 360) % 360 - 180;

  // Convert a (du, dv) direction in city frame to Three.js rotation.y
  const dirToRotY = (du, dv) => {
    const [dx, dz] = toXZ(du, dv);
    return Math.atan2(-dz, dx);
  };

  // ---------- Lightweight Indexed Geometry Builder (no external merge util needed) ----------
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const ubP = unitBox.attributes.position, ubN = unitBox.attributes.normal, ubU = unitBox.attributes.uv, ubI = unitBox.index;

  function makeGeoBuilder(withColor = false) {
    const pos = [], norm = [], uv = [], col = [], idx = [];
    let vCount = 0;

    const pushV = (x, y, z, nx, ny, nz, u, v, r = 1, g = 1, b = 1) => {
      pos.push(x, y, z);
      norm.push(nx, ny, nz);
      uv.push(u, v);
      if (withColor) col.push(r, g, b);
      return vCount++;
    };

    const addTri = (a, b, c) => { idx.push(a, b, c); };
    const addQuad = (a, b, c, d) => { idx.push(a, b, c, a, c, d); };

    const addBox = (x, y, z, sx, sy, sz, rotY = 0, cRGB = null) => {
      const cs = Math.cos(rotY), sn = Math.sin(rotY);
      const base = vCount;
      const cr = cRGB ? cRGB[0] : 1, cg = cRGB ? cRGB[1] : 1, cb = cRGB ? cRGB[2] : 1;
      for (let i = 0; i < ubP.count; i++) {
        const lx = ubP.getX(i) * sx, ly = ubP.getY(i) * sy, lz = ubP.getZ(i) * sz;
        const wx = x + lx * cs + lz * sn;
        const wz = z - lx * sn + lz * cs;
        const nx0 = ubN.getX(i), ny0 = ubN.getY(i), nz0 = ubN.getZ(i);
        const nx = nx0 * cs + nz0 * sn;
        const nz = -nx0 * sn + nz0 * cs;
        pushV(wx, y + ly, wz, nx, ny0, nz, ubU.getX(i), ubU.getY(i), cr, cg, cb);
      }
      for (let i = 0; i < ubI.count; i++) idx.push(base + ubI.getX(i));
    };

    const addDisc = (x, y, z, rad, segs = 24, cRGB = null) => {
      const cr = cRGB ? cRGB[0] : 1, cg = cRGB ? cRGB[1] : 1, cb = cRGB ? cRGB[2] : 1;
      const cIdx = pushV(x, y, z, 0, 1, 0, 0.5, 0.5, cr, cg, cb);
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        pushV(x + ca * rad, y, z - sa * rad, 0, 1, 0, 0.5 + 0.5 * ca, 0.5 + 0.5 * sa, cr, cg, cb);
      }
      for (let i = 0; i < segs; i++) addTri(cIdx, cIdx + 1 + i, cIdx + 2 + i);
    };

    const addCylinder = (x, yBot, yTop, z, radTop, radBot, segs = 12, cRGB = null) => {
      const cr = cRGB ? cRGB[0] : 1, cg = cRGB ? cRGB[1] : 1, cb = cRGB ? cRGB[2] : 1;
      const base = vCount;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const u = i / segs;
        pushV(x + ca * radBot, yBot, z - sa * radBot, ca, 0, -sa, u, 0, cr, cg, cb);
        pushV(x + ca * radTop, yTop, z - sa * radTop, ca, 0, -sa, u, 1, cr, cg, cb);
      }
      for (let i = 0; i < segs; i++) {
        const a = base + i * 2;
        addQuad(a, a + 2, a + 3, a + 1);
      }
    };

    // Add a flat ribbon along [{u, v, y, g?}] with optional retaining skirt down to terrain
    const addRibbon = (pts, width, closed = false, withSkirt = false, cRGB = null, vScale = 0.05) => {
      const n = pts.length;
      if (n < 2) return;
      const hw = width * 0.5;
      const cr = cRGB ? cRGB[0] : 1, cg = cRGB ? cRGB[1] : 1, cb = cRGB ? cRGB[2] : 1;
      const leftIdx = [], rightIdx = [], leftBot = [], rightBot = [];
      let dist = 0;
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const prev = pts[i > 0 ? i - 1 : closed ? n - 1 : 0];
        const next = pts[i < n - 1 ? i + 1 : closed ? 0 : n - 1];
        if (i > 0) dist += Math.hypot(p.u - prev.u, p.v - prev.v);
        const [px, pz] = toXZ(p.u, p.v);
        const [ax, az] = toXZ(prev.u, prev.v);
        const [bx, bz] = toXZ(next.u, next.v);
        let fx = bx - ax, fz = bz - az;
        const fl = Math.hypot(fx, fz) || 1;
        fx /= fl; fz /= fl;
        // right = forward x up = (-fz, fx)
        const rx = -fz, rz = fx;
        const lx = px - rx * hw, lz = pz - rz * hw;
        const rrx = px + rx * hw, rrz = pz + rz * hw;
        const li = pushV(lx, p.y, lz, 0, 1, 0, 0, dist * vScale, cr, cg, cb);
        const ri = pushV(rrx, p.y, rrz, 0, 1, 0, 1, dist * vScale, cr, cg, cb);
        leftIdx.push(li);
        rightIdx.push(ri);
        if (withSkirt) {
          const gDrop = p.skirtY !== undefined ? p.skirtY : (p.g !== undefined ? Math.min(p.y - 0.45, p.g - 1.2) : p.y - 0.6);
          leftBot.push(pushV(lx, gDrop, lz, -rx, 0, -rz, 0, dist * vScale, cr * 0.72, cg * 0.72, cb * 0.72));
          rightBot.push(pushV(rrx, gDrop, rrz, rx, 0, rz, 1, dist * vScale, cr * 0.72, cg * 0.72, cb * 0.72));
        }
      }
      const segs = closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % n;
        // Top face: (+Y normal)
        addQuad(leftIdx[i], rightIdx[i], rightIdx[j], leftIdx[j]);
        if (withSkirt) {
          // Left outer wall
          addQuad(leftBot[i], leftIdx[i], leftIdx[j], leftBot[j]);
          // Right outer wall
          addQuad(rightIdx[i], rightBot[i], rightBot[j], rightIdx[j]);
        }
      }
    };

    const toGeometry = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      if (withColor) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      return g;
    };

    return { pushV, addTri, addQuad, addBox, addDisc, addCylinder, addRibbon, toGeometry, get triCount() { return idx.length / 3; } };
  }

  // Track near-only meshes to hide when far (rim promenade / outside dome)
  const nearOnly = [];
  const registerMesh = (mesh, order, hideWhenFar = false) => {
    add(mesh, order);
    if (hideWhenFar) nearOnly.push(mesh);
    return mesh;
  };

  // ============================================================================
  // 1. CAR LANES & CIRCUIT BRIDGES (built first so buildings/trees avoid them)
  // ============================================================================
  // Bidirectional grade relaxation keeping lanes <= maxGrade (last 300 m <= endMaxGrade)
  // and always >= ground + lift so lanes never sink underground or float.
  const relaxLaneGrades = (pts, maxGrade, endMaxGrade, closed = false, fixEnds = false) => {
    const n = pts.length;
    const ds = new Float32Array(n);
    const sCum = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      ds[i] = Math.hypot(pts[i].u - pts[i - 1].u, pts[i].v - pts[i - 1].v);
      sCum[i] = sCum[i - 1] + ds[i];
    }
    if (closed) ds[0] = Math.hypot(pts[0].u - pts[n - 1].u, pts[0].v - pts[n - 1].v);
    const totalLen = sCum[n - 1] + (closed ? ds[0] : 0);

    const gLimit = (i) => (!closed && totalLen - sCum[i] < 320 * S) ? endMaxGrade : maxGrade;

    for (let it = 0; it < 36; it++) {
      for (let i = 1; i < n; i++) {
        const d = ds[i] * gLimit(i);
        const minY = pts[i - 1].y - d;
        const maxY = pts[i - 1].y + d;
        if (pts[i].y < minY) pts[i].y = minY;
        else if (pts[i].y > maxY) pts[i].y = maxY;
        if (pts[i].y < pts[i].minFloor) pts[i].y = pts[i].minFloor;
      }
      if (closed) {
        const d = ds[0] * maxGrade;
        if (pts[0].y < pts[n - 1].y - d) pts[0].y = pts[n - 1].y - d;
        else if (pts[0].y > pts[n - 1].y + d) pts[0].y = pts[n - 1].y + d;
        if (pts[0].y < pts[0].minFloor) pts[0].y = pts[0].minFloor;
      }
      for (let i = n - 2; i >= 0; i--) {
        if (fixEnds && i === 0) continue;
        const d = ds[i + 1] * gLimit(i + 1);
        const minY = pts[i + 1].y - d;
        const maxY = pts[i + 1].y + d;
        if (pts[i].y < minY) pts[i].y = minY;
        else if (pts[i].y > maxY) pts[i].y = maxY;
        if (pts[i].y < pts[i].minFloor) pts[i].y = pts[i].minFloor;
      }
      if (closed) {
        const d = ds[0] * maxGrade;
        if (pts[n - 1].y < pts[0].y - d) pts[n - 1].y = pts[0].y - d;
        else if (pts[n - 1].y > pts[0].y + d) pts[n - 1].y = pts[0].y + d;
        if (pts[n - 1].y < pts[n - 1].minFloor) pts[n - 1].y = pts[n - 1].minFloor;
      }
    }

    let maxG = 0, maxEndG = 0;
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % n;
      const d = Math.hypot(pts[j].u - pts[i].u, pts[j].v - pts[i].v) || 1;
      const gr = Math.abs(pts[j].y - pts[i].y) / d;
      if (!closed && totalLen - sCum[i] < 320 * S) {
        if (gr > maxEndG) maxEndG = gr;
      } else {
        if (gr > maxG) maxG = gr;
      }
    }
    return { maxG, maxEndG };
  };

  // --- THE CIRCUIT (ring at r ~ 1450, grazing Sky Well margin, bridging all 3 valleys) ---
  const circN = 288;
  const circR = new Float32Array(circN);
  for (let i = 0; i < circN; i++) {
    const a = (i / circN) * Math.PI * 2;
    let r = land.circuitR;
    let u = Math.cos(a) * r, v = Math.sin(a) * r;
    if (keepD(u, v) < 24) {
      const [, , rr] = land.pushOutOfKept(u, v, 24);
      r = rr;
    }
    circR[i] = r;
  }
  // Smooth radial bend around Sky Well
  for (let it = 0; it < 12; it++) {
    for (let i = 0; i < circN; i++) {
      const prev = circR[(i - 1 + circN) % circN], next = circR[(i + 1) % circN];
      const smR = (prev + circR[i] * 2 + next) * 0.25;
      const a = (i / circN) * Math.PI * 2;
      if (keepD(Math.cos(a) * smR, Math.sin(a) * smR) >= 22) circR[i] = smR;
    }
  }

  const circuitPts = [];
  const lakeLvl0 = land.lakes[0].level;
  for (let i = 0; i < circN; i++) {
    const a = (i / circN) * Math.PI * 2;
    const u = Math.cos(a) * circR[i], v = Math.sin(a) * circR[i];
    const g = H(u, v);
    const val = land.valley(u, v);
    const isLakeSpan = val.name === "lake" && val.strength > 0.25;
    const minFloor = isLakeSpan ? Math.max(g + 0.35, lakeLvl0 + 3.8) : g + 0.18;
    circuitPts.push({ u, v, g, y: minFloor, minFloor, valley: val.strength > 0.18 ? val.name : null });
  }
  // Raise valley bridge spans smoothly between shoulders before grade relaxation
  for (let it = 0; it < 40; it++) {
    for (let i = 0; i < circN; i++) {
      if (!circuitPts[i].valley) continue;
      const prev = circuitPts[(i - 1 + circN) % circN].y;
      const next = circuitPts[(i + 1) % circN].y;
      const avg = (prev + next) * 0.5;
      if (avg > circuitPts[i].y) circuitPts[i].y = avg;
    }
  }
  const circGrade = relaxLaneGrades(circuitPts, 0.112, 0.112, true, false);

  // --- 3 RIDGE LANES (stop at first step t ~0.678 in turning plazas; no switchbacks down steps) ---
  const ridgeLanes = [];
  const terracePlazas = [];
  const firstStepR = 0.678 * land.R;
  for (let ri = 0; ri < 3; ri++) {
    const rawPts = [];
    const rMax = firstStepR;
    for (let r = 640 * S; r <= rMax + 0.1; r += 22 * S) {
      const rr = Math.min(r, rMax);
      let th = land.ridgeCompassAt(ri, rr);
      let [u, v] = land.toGameUV(rr, th);
      // Bend NW lane smoothly around Sky Well on the west-NW ridge shoulder (keepD >= 24)
      if (ri === 2 && keepD(u, v) < 24) {
        let aDeg = 88 - th;
        for (let step = 0; step < 36; step++) {
          aDeg += 1.2;
          const ar = aDeg * DEG;
          u = Math.cos(ar) * rr; v = Math.sin(ar) * rr;
          if (keepD(u, v) >= 26) break;
        }
      }
      if (keepD(u, v) < 20) continue; // starts right at Downtown street edge
      rawPts.push({ u, v, r: rr });
    }
    // Smooth horizontal wiggle/detour while maintaining keepD >= 22
    for (let it = 0; it < 10; it++) {
      for (let i = 1; i < rawPts.length - 1; i++) {
        const nu = (rawPts[i - 1].u + rawPts[i].u * 2 + rawPts[i + 1].u) * 0.25;
        const nv = (rawPts[i - 1].v + rawPts[i].v * 2 + rawPts[i + 1].v) * 0.25;
        if (keepD(nu, nv) >= 21) {
          rawPts[i].u = nu; rawPts[i].v = nv;
        }
      }
    }
    const pts = rawPts.map((p) => {
      const g = H(p.u, p.v);
      return { u: p.u, v: p.v, g, y: g + 0.18, minFloor: g + 0.16 };
    });
    const grades = relaxLaneGrades(pts, 0.118, 0.138, false, false);
    ridgeLanes.push({
      ri,
      name: land.ridges[ri].name,
      width: ri === 0 ? 14 : 6,
      pts,
      grades,
    });
    const endP = pts[pts.length - 1];
    if (endP) terracePlazas.push({ ri, u: endP.u, v: endP.v, y: endP.y, radius: ri === 0 ? 18 : 13 });
  }

  // --- TERRACE CONTOUR CAR STREETS (3 terraces x 3 ridges, inside city zones, hollow-hill tunnel portals) ---
  const terraceStreets = [];
  const TERR_CFG = [
    { tStreet: 0.718, tPortal: 0.700 },
    { tStreet: 0.846, tPortal: 0.830 },
    { tStreet: 0.956, tPortal: 0.940 },
  ];
  const isCityZone = (z) => z === "dense" || z === "homes" || z === "villas" || z === "civic";
  for (let ti = 0; ti < TERR_CFG.length; ti++) {
    const rSt = TERR_CFG[ti].tStreet * land.R;
    const rPo = TERR_CFG[ti].tPortal * land.R;
    for (let ri = 0; ri < 3; ri++) {
      const thMid = land.ridgeCompassAt(ri, rSt);
      const aMid = (88 - thMid) * DEG;
      const stepDeg = 0.6;
      const maxSpanDeg = ti === 2 ? 12 : 14;
      let negDeg = 0, posDeg = 0;
      for (let d = stepDeg; d <= maxSpanDeg; d += stepDeg) {
        const a = aMid - d * DEG;
        const u = Math.cos(a) * rSt, v = Math.sin(a) * rSt;
        if (!isCityZone(land.zone(u, v)) || land.valley(u, v).strength > 0.10) break;
        negDeg = d;
      }
      for (let d = stepDeg; d <= maxSpanDeg; d += stepDeg) {
        const a = aMid + d * DEG;
        const u = Math.cos(a) * rSt, v = Math.sin(a) * rSt;
        if (!isCityZone(land.zone(u, v)) || land.valley(u, v).strength > 0.10) break;
        posDeg = d;
      }
      // Trim 1.8 deg inside city edge so tunnel portals sit solidly in the ridge cliff face
      negDeg = Math.max(0, negDeg - 1.8);
      posDeg = Math.max(0, posDeg - 1.8);
      if (negDeg + posDeg < 4.0) continue;
      const raw = [];
      const a0 = aMid - negDeg * DEG;
      const a1 = aMid + posDeg * DEG;
      for (let k = 0; k < 3; k++) {
        const f = k / 3;
        const rr = rPo + (rSt - rPo) * f;
        raw.push({ u: Math.cos(a0) * rr, v: Math.sin(a0) * rr });
      }
      const nArc = Math.max(8, Math.round(((a1 - a0) * rSt) / (20 * S)));
      for (let i = 0; i <= nArc; i++) {
        const a = a0 + (a1 - a0) * (i / nArc);
        raw.push({ u: Math.cos(a) * rSt, v: Math.sin(a) * rSt });
      }
      for (let k = 1; k <= 3; k++) {
        const f = k / 3;
        const rr = rSt + (rPo - rSt) * f;
        raw.push({ u: Math.cos(a1) * rr, v: Math.sin(a1) * rr });
      }
      const pts = raw.map((p) => {
        const g = H(p.u, p.v);
        return { u: p.u, v: p.v, g, y: g + 0.18, minFloor: g + 0.16 };
      });
      const grades = relaxLaneGrades(pts, 0.10, 0.115, false, false);
      const pS = pts[0], pE = pts[pts.length - 1];
      terraceStreets.push({
        ri,
        ti,
        width: 6.5,
        pts,
        grades,
        portals: [
          { u: pS.u, v: pS.v, y: pS.y, inU: -Math.cos(a0), inV: -Math.sin(a0) },
          { u: pE.u, v: pE.v, y: pE.y, inU: -Math.cos(a1), inV: -Math.sin(a1) },
        ],
      });
    }
  }

  // --- 3 RIDGE FUNICULAR + STAIR SPINES (first step t ~0.678 down to lip path / east airlock) ---
  const funicularLines = [];
  const FUN_SAMPLES = 64;
  for (let ri = 0; ri < 3; ri++) {
    const r0 = firstStepR;
    const r1 = ri === 0 ? 2474 * S : 2468 * S;
    const pts = [];
    for (let i = 0; i < FUN_SAMPLES; i++) {
      const f = i / (FUN_SAMPLES - 1);
      const rr = r0 + (r1 - r0) * f;
      const th = ri === 0 ? land.ridges[0].compass : land.ridgeCompassAt(ri, rr);
      const [u, v] = land.toGameUV(rr, th);
      const g = H(u, v);
      pts.push({ u, v, r: rr, g, y: g + 1.25 });
    }
    // Gentle upward-only smoothing so rail crests smoothly over steps without clipping terrain
    for (let it = 0; it < 4; it++) {
      for (let i = 1; i < pts.length - 1; i++) {
        const avg = (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) * 0.25;
        pts[i].y = Math.max(pts[i].g + 1.15, avg);
      }
    }
    funicularLines.push({ ri, isArrival: ri === 0, r0, r1, pts });
  }

  // Building exclusion check against terrace contour streets, turning plazas, funiculars & stair-streets
  const nearTerraceInfra = (u, v, pad) => {
    for (let i = 0; i < terracePlazas.length; i++) {
      const pl = terracePlazas[i];
      if (Math.hypot(u - pl.u, v - pl.v) < pl.radius + pad) return true;
    }
    for (let i = 0; i < terraceStreets.length; i++) {
      const pts = terraceStreets[i].pts;
      const lim = terraceStreets[i].width * 0.5 + pad;
      for (let j = 0; j < pts.length; j += 2) {
        if (Math.hypot(u - pts[j].u, v - pts[j].v) < lim) return true;
      }
    }
    for (let i = 0; i < funicularLines.length; i++) {
      const pts = funicularLines[i].pts;
      const lim = (funicularLines[i].isArrival ? 12.5 : 11.0) + pad;
      for (let j = 0; j < pts.length; j += 2) {
        if (Math.hypot(u - pts[j].u, v - pts[j].v) < lim) return true;
      }
    }
    return false;
  };

  // Helper: nearest point on a polyline
  const nearestOnLine = (pts, u, v) => {
    let best = pts[0], bestD = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const d = Math.hypot(pts[i].u - u, pts[i].v - v);
      if (d < bestD) { bestD = d; best = pts[i]; }
    }
    return best;
  };

  // --- FREIGHT SPURS (yard -> Circuit) & PARKING SPURS (ramp -> ridge lane) ---
  const spurs = [];
  const makeSpur = (u0, v0, u1, v1) => {
    const dist = Math.hypot(u1 - u0, v1 - v0);
    const steps = Math.max(4, Math.ceil(dist / 22));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const u = u0 + (u1 - u0) * k, v = v0 + (v1 - v0) * k;
      const g = H(u, v);
      pts.push({ u, v, g, y: g + 0.18, minFloor: g + 0.15 });
    }
    const grades = relaxLaneGrades(pts, 0.118, 0.118, false, false);
    spurs.push({ pts, width: 6, grades });
  };
  for (const fr of land.markers.freight) {
    const tgt = nearestOnLine(circuitPts, fr.u, fr.v);
    makeSpur(fr.u, fr.v, tgt.u, tgt.v);
  }
  for (const pk of land.markers.parking) {
    const tgt = nearestOnLine(ridgeLanes[pk.ridge].pts, pk.u, pk.v);
    makeSpur(pk.u, pk.v, tgt.u, tgt.v);
  }

  // Collect all car lane polylines for fast building/tree exclusion
  const allCarLanes = [
    { pts: circuitPts, hw: 5.5, closed: true },
    ...ridgeLanes.map((l) => ({ pts: l.pts, hw: l.width * 0.5 + 1.5, closed: false })),
    ...spurs.map((s) => ({ pts: s.pts, hw: s.width * 0.5 + 1.0, closed: false })),
  ];

  const distToSegmentSq = (u, v, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
    const t = d2 > 1e-6 ? clamp(((u - ax) * dx + (v - ay) * dy) / d2, 0, 1) : 0;
    const px = ax + dx * t - u, py = ay + dy * t - v;
    return px * px + py * py;
  };

  const nearCarLane = (u, v, pad) => {
    for (let li = 0; li < allCarLanes.length; li++) {
      const L = allCarLanes[li];
      const lim = L.hw + pad, lim2 = lim * lim;
      const pts = L.pts, n = pts.length, segs = L.closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        if (distToSegmentSq(u, v, a.u, a.v, b.u, b.v) < lim2) return true;
      }
    }
    return false;
  };

  // Build car lane ribbon mesh + Circuit bridge slab & piers + Arrival Boulevard median
  const laneGeo = makeGeoBuilder(true);
  const bridgeGeo = makeGeoBuilder(true);

  // (Round 33) Safe vertex-colored pushV + oriented-normal quad helper shared by organic streets & earth dams
  const pushVC = (g, x, y, z, nx, ny, nz, u, v, c) => g.pushV(x, y, z, nx, ny, nz, u, v, c[0], c[1], c[2]);

  const addQuadOriented = (g, p0, p1, p2, p3, nx, ny, nz, c0, c1 = c0, c2 = c1, c3 = c0) => {
    const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
    const e2x = p2[0] - p0[0], e2y = p2[1] - p0[1], e2z = p2[2] - p0[2];
    const cx = e1y * e2z - e1z * e2y;
    const cy = e1z * e2x - e1x * e2z;
    const cz = e1x * e2y - e1y * e2x;
    const i0 = pushVC(g, p0[0], p0[1], p0[2], nx, ny, nz, 0, 0, c0);
    const i1 = pushVC(g, p1[0], p1[1], p1[2], nx, ny, nz, 1, 0, c1);
    const i2 = pushVC(g, p2[0], p2[1], p2[2], nx, ny, nz, 1, 1, c2);
    const i3 = pushVC(g, p3[0], p3[1], p3[2], nx, ny, nz, 0, 1, c3);
    if (cx * nx + cy * ny + cz * nz >= 0) g.addQuad(i0, i1, i2, i3);
    else g.addQuad(i0, i3, i2, i1);
  };

  // (Round 33) Organic hill-town street network, irregular squares & lots (pure data from 33y-streets.js)
  const _organicTrunks = [
    { pts: circuitPts, width: 10, closed: true, kind: "circuit" },
    ...ridgeLanes.map((l) => ({ pts: l.pts, width: l.width, closed: false, kind: "ridge", ri: l.ri })),
    ...spurs.map((s) => ({ pts: s.pts, width: s.width || 6, closed: false, kind: "spur" })),
    ...terraceStreets.filter((t) => t && t.pts && t.pts.length >= 2).map((t) => ({ pts: t.pts, width: t.width || 6, closed: false, kind: "terrace", ri: t.ri })),
  ];
  const organicNet = makeStreets(land, C, { trunks: _organicTrunks, keepD, seed: 33202612 });
  console.log("[33y-streets]", organicNet.stats);

  // Draw organic branch streets (pale asphalt), alleys & stair lanes (pale stone + stair treads) into laneGeo
  const branchCol = [0.55, 0.56, 0.59];
  const curbCol = [0.66, 0.65, 0.62];
  const alleyCol = [0.74, 0.72, 0.67];
  const stairColO = [0.71, 0.69, 0.64];
  const sqCol = [0.78, 0.76, 0.70];

  for (let si = 0; si < organicNet.streets.length; si++) {
    const st = organicNet.streets[si];
    const pts = st.pts;
    if (pts.length < 2) continue;
    const hw = st.width * 0.5;
    const col = st.kind === "branch" ? branchCol : st.kind === "alley" ? alleyCol : stairColO;
    const skirtCol = st.kind === "branch" ? curbCol : alleyCol;
    const yLift = st.kind === "branch" ? 0.16 : 0.14;
    const skirtDrop = 1.1;
    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i < pts.length; i++) {
      const pPrev = pts[Math.max(0, i - 1)];
      const pNext = pts[Math.min(pts.length - 1, i + 1)];
      let tx = pNext.u - pPrev.u, ty = pNext.v - pPrev.v;
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;
      const lu = pts[i].u + nx * hw, lv = pts[i].v + ny * hw;
      const ru = pts[i].u - nx * hw, rv = pts[i].v - ny * hw;
      const [lx, lz] = toXZ(lu, lv);
      const [rx, rz] = toXZ(ru, rv);
      const yMid = H(pts[i].u, pts[i].v);
      const yL = Math.max(H(lu, lv), yMid - 0.35) + yLift;
      const yR = Math.max(H(ru, rv), yMid - 0.35) + yLift;
      leftPts.push([lx, yL, lz]);
      rightPts.push([rx, yR, rz]);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const l0 = leftPts[i], r0 = rightPts[i], r1 = rightPts[i + 1], l1 = leftPts[i + 1];
      addQuadOriented(laneGeo, l0, r0, r1, l1, 0, 1, 0, col);
      const l0b = [l0[0], l0[1] - skirtDrop, l0[2]];
      const l1b = [l1[0], l1[1] - skirtDrop, l1[2]];
      const r0b = [r0[0], r0[1] - skirtDrop, r0[2]];
      const r1b = [r1[0], r1[1] - skirtDrop, r1[2]];
      const sx = r0[0] - l0[0], sz = r0[2] - l0[2];
      const sl = Math.hypot(sx, sz) || 1;
      addQuadOriented(laneGeo, l0, l1, l1b, l0b, -sx / sl, 0, -sz / sl, skirtCol);
      addQuadOriented(laneGeo, r0, r0b, r1b, r1, sx / sl, 0, sz / sl, skirtCol);
      if (st.kind === "stair") {
        const a = pts[i], b = pts[i + 1];
        const [ax, az] = toXZ(a.u, a.v);
        const [bx, bz] = toXZ(b.u, b.v);
        const segLen = Math.hypot(bx - ax, bz - az);
        const nTreads = Math.max(2, Math.floor(segLen / 1.9));
        const rot = Math.atan2(-(bz - az), bx - ax);
        const run = segLen / nTreads;
        for (let t = 0; t < nTreads; t++) {
          const f = (t + 0.5) / nTreads;
          const tu = a.u + (b.u - a.u) * f, tv = a.v + (b.v - a.v) * f;
          const [tx, tz] = toXZ(tu, tv);
          laneGeo.addBox(tx, H(tu, tv) + 0.04, tz, run * 0.96, 0.52, st.width * 0.94, rot, stairColO);
        }
      }
    }
  }

  // Irregular paved squares (piazzas)
  for (let qi = 0; qi < organicNet.squares.length; qi++) {
    const sq = organicNet.squares[qi];
    const [cx, cz] = toXZ(sq.u, sq.v);
    const cPt = [cx, H(sq.u, sq.v) + 0.22, cz];
    const ring = sq.pts.map((p) => { const [px, pz] = toXZ(p.u, p.v); return [px, H(p.u, p.v) + 0.20, pz]; });
    const nR = ring.length;
    for (let k = 0; k < nR; k++) {
      const a = ring[k], b = ring[(k + 1) % nR];
      const mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
      addQuadOriented(laneGeo, cPt, a, mid, b, 0, 1, 0, sqCol);
      const ab = [a[0], a[1] - 1.4, a[2]];
      const bb = [b[0], b[1] - 1.4, b[2]];
      const ox = mid[0] - cx, oz = mid[2] - cz;
      const ol = Math.hypot(ox, oz) || 1;
      addQuadOriented(laneGeo, a, b, bb, ab, ox / ol, 0, oz / ol, curbCol);
    }
  }
  const medianGeo = makeGeoBuilder(false);
  const medianTrees = [];

  // Circuit ribbon + bridges
  const asphaltCol = [0.68, 0.67, 0.65];
  const bridgeCol = [0.76, 0.75, 0.72];
  const pierCol = [0.58, 0.57, 0.55];
  laneGeo.addRibbon(circuitPts.map((p) => ({
    u: p.u, v: p.v, y: p.y,
    skirtY: (p.y - p.g > 2.2) ? p.y - 1.8 : Math.min(p.y - 0.5, p.g - 1.2),
  })), 8.0, true, true, asphaltCol, 0.04);

  // Bridge piers & deck underside where Circuit spans valleys
  let pierAcc = 0;
  for (let i = 0; i < circN; i++) {
    const p = circuitPts[i], q = circuitPts[(i + 1) % circN];
    const segL = Math.hypot(q.u - p.u, q.v - p.v);
    const elev = p.y - p.g;
    if (elev > 2.2) {
      // Side bridge deck parapet strips
      const [px, pz] = toXZ(p.u, p.v), [qx, qz] = toXZ(q.u, q.v);
      const mx = (px + qx) * 0.5, mz = (pz + qz) * 0.5, my = (p.y + q.y) * 0.5;
      const rot = Math.atan2(-(qz - pz), qx - px);
      bridgeGeo.addBox(mx, my - 0.9, mz, segL + 0.5, 1.8, 9.2, rot, bridgeCol);
      pierAcc += segL;
      if (pierAcc >= 55 * S) {
        pierAcc = 0;
        const pierH = elev + 3.0;
        bridgeGeo.addBox(px, p.y - 1.5 - pierH * 0.5, pz, 2.8, pierH, 6.2, rot, pierCol);
      }
    } else {
      pierAcc = 40 * S;
    }
  }

  // Ridge lanes + Arrival Boulevard median + Spurs
  for (const rl of ridgeLanes) {
    laneGeo.addRibbon(rl.pts, rl.width, false, true, asphaltCol, 0.04);
    if (rl.ri === 0) {
      // Tree-lined green median down the centre of the 14 m Arrival Boulevard
      medianGeo.addRibbon(rl.pts.map((p) => ({ u: p.u, v: p.v, y: p.y + 0.08 })), 2.2, false, false, null, 0.05);
      let mAcc = 0;
      for (let i = 1; i < rl.pts.length - 1; i++) {
        mAcc += Math.hypot(rl.pts[i].u - rl.pts[i - 1].u, rl.pts[i].v - rl.pts[i - 1].v);
        if (mAcc >= 26 * S) {
          mAcc = 0;
          medianTrees.push({ u: rl.pts[i].u, v: rl.pts[i].v, y: rl.pts[i].y });
        }
      }
    }
  }
  for (const sp of spurs) {
    laneGeo.addRibbon(sp.pts, sp.width, false, true, asphaltCol, 0.04);
  }

  const laneMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.3,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }), "cityZoneLane", kU);
  registerMesh(new THREE.Mesh(laneGeo.toGeometry(), laneMat), 0, false);

  const bridgeMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.85, metalness: 0.05, envMapIntensity: 0.35,
  }), "cityZoneBridge", kU);
  registerMesh(new THREE.Mesh(bridgeGeo.toGeometry(), bridgeMat), 0, false);

  const medianMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x4f7842, roughness: 0.92, envMapIntensity: 0.25,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), "cityZoneMedian", kU);
  registerMesh(new THREE.Mesh(medianGeo.toGeometry(), medianMat), 0, true);

  // ============================================================================
  // 2. LAKES (3 Stepped Basins), STONE DAMS, CASCADES, STREAMS, SPRINGS, POOLS
  // ============================================================================
  const lakeGeo = makeGeoBuilder(false);
  const damGeo = makeGeoBuilder(true);
  const cascadeGeo = makeGeoBuilder(false);
  const foamGeo = makeGeoBuilder(false);

  // Build flat water planes clipped strictly to organic shoreline & behind each dam
  for (let bi = 0; bi < land.lakes.length; bi++) {
    const b = land.lakes[bi];
    // Water sheet follows land.lakeHalfWidth's smooth outline (Claude 12-08: was a blocky grid of "wet" cells).
    // It runs 2 m past the outline, under the bank, so the visible shore is where the smooth bed meets the water.
    const nt = 44, nd = 40;
    const grid = [];
    for (let it = 0; it <= nt; it++) {
      const sN = 1 - (1 - 0.03) * Math.cos((it / nt) * Math.PI * 0.5); // dense rows near the rounded tip
      const hwP = land.lakeHalfWidth(bi, Math.min(sN, 0.9999), 1), hwM = land.lakeHalfWidth(bi, Math.min(sN, 0.9999), -1);
      const row = [];
      for (let id = 0; id <= nd; id++) {
        const f = (id / nd) * 2 - 1;
        const d = f >= 0 ? f * (hwP + (hwP > 0 ? 2 : 0)) : f * (hwM + (hwM > 0 ? 2 : 0));
        const [u, v] = land.lakeUV(bi, sN, d);
        const [x, z] = toXZ(u, v);
        row.push({ x, z, idx: lakeGeo.pushV(x, b.level, z, 0, 1, 0, x * 0.004, z * 0.004) });
      }
      grid.push(row);
    }
    for (let it = 0; it < nt; it++) {
      for (let id = 0; id < nd; id++) {
        const a = grid[it][id], b0 = grid[it][id + 1], c = grid[it + 1][id + 1], d = grid[it + 1][id];
        const ux = b0.x - a.x, uz = b0.z - a.z, vx = c.x - a.x, vz = c.z - a.z;
        if (ux * vz - uz * vx < 0) lakeGeo.addQuad(a.idx, b0.idx, c.idx, d.idx);
        else lakeGeo.addQuad(a.idx, d.idx, c.idx, b0.idx);
      }
    }

    // (Round 33) Grassy EARTH DAM (~1:3 sloped downstream embankment, stone crest walkway, central stone spillway)
    const damT = b.damT;
    const rDam = damT * R;
    const acDam = land.valleyAxisTh(2, damT);
    const wDam = (80 * S + 430 * S * damT) * land.VAL[2][3];
    const maxAngDam = ((wDam * 1.28) / Math.max(1, rDam)) * (180 / Math.PI);
    const nSeg = 48;
    const damCol = [0.58, 0.56, 0.52];
    const walkCol = [0.76, 0.74, 0.69];
    const grassTopCol = [0.36, 0.51, 0.27];
    const grassMidCol = [0.32, 0.47, 0.24];
    const reedCol = [0.45, 0.59, 0.30];
    const nextLvl = bi < 2 ? land.lakes[bi + 1].level : b.level - 6.0;
    const spillHalfW = 38 * S;
    const [_x10, _z10] = toXZ(1, 0), [_x01, _z01] = toXZ(0, 1);
    const _detXZ = _x10 * _z01 - _z10 * _x01 || 1;
    const xzToUV = (x, z) => [(_z01 * x - _x01 * z) / _detXZ, (-_z10 * x + _x10 * z) / _detXZ];

    for (let k = 0; k < nSeg; k++) {
      const f0 = (k / nSeg) * 2 - 1, f1 = ((k + 1) / nSeg) * 2 - 1;
      const fm = (f0 + f1) * 0.5;
      const th0 = acDam + f0 * maxAngDam, th1 = acDam + f1 * maxAngDam, thm = acDam + fm * maxAngDam;
      const [u0, v0] = land.toGameUV(rDam, th0);
      const [u1, v1] = land.toGameUV(rDam, th1);
      const [um, vm] = land.toGameUV(rDam, thm);
      const gm = H(um, vm);
      if (gm > b.crest + 3.0) continue;

      const [x0, z0] = toXZ(u0, v0), [x1, z1] = toXZ(u1, v1);
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      const segLen = Math.hypot(x1 - x0, z1 - z0) + 1.0;
      const rot = Math.atan2(-(z1 - z0), x1 - x0);
      const [outX, outZ] = toXZ(um / (rDam || 1), vm / (rDam || 1));
      const [o0x, o0z] = toXZ(u0 / (rDam || 1), v0 / (rDam || 1));
      const [o1x, o1z] = toXZ(u1 / (rDam || 1), v1 / (rDam || 1));

      if (bi < 2) {
        const dropH = Math.max(4.5, b.crest - nextLvl);
        const runOut = dropH * 3.0;
        const runIn = Math.min(22.0, dropH * 0.75);
        const dCenter = Math.abs(fm) * wDam * 1.28;
        const inSpill = dCenter < spillHalfW;

        const cTopL0 = [x0 - o0x * 5.0, b.crest, z0 - o0z * 5.0];
        const cTopL1 = [x1 - o1x * 5.0, b.crest, z1 - o1z * 5.0];
        const cTopR0 = [x0 + o0x * 5.0, b.crest, z0 + o0z * 5.0];
        const cTopR1 = [x1 + o1x * 5.0, b.crest, z1 + o1z * 5.0];
        addQuadOriented(damGeo, cTopL0, cTopR0, cTopR1, cTopL1, 0, 1, 0, inSpill ? damCol : grassTopCol);
        damGeo.addBox(mx, b.crest + 0.14, mz, segLen, 0.36, 5.6, rot, walkCol);
        damGeo.addBox(mx - outX * 2.9, b.crest + 0.45, mz - outZ * 2.9, segLen, 0.45, 0.45, rot, damCol);
        damGeo.addBox(mx + outX * 2.9, b.crest + 0.45, mz + outZ * 2.9, segLen, 0.45, 0.45, rot, damCol);

        const uToe0 = [x0 - o0x * (5.0 + runIn), b.level - 2.6, z0 - o0z * (5.0 + runIn)];
        const uToe1 = [x1 - o1x * (5.0 + runIn), b.level - 2.6, z1 - o1z * (5.0 + runIn)];
        addQuadOriented(damGeo, uToe0, cTopL0, cTopL1, uToe1, -outX * 0.32, 0.94, -outZ * 0.32, reedCol, inSpill ? damCol : grassTopCol, inSpill ? damCol : grassTopCol, reedCol);

        const nStrips = 5;
        const toeY = nextLvl - 2.4;
        const slopeNY = 0.948, slopeNO = 0.316;
        const shade = 0.95 + 0.08 * Math.sin(k * 1.7 + bi * 2.3);
        const stripCol = (frac) => {
          if (inSpill) return damCol;
          const a = frac < 0.72 ? grassTopCol : grassMidCol;
          const bC = frac < 0.72 ? grassMidCol : reedCol;
          const t = frac < 0.72 ? (frac / 0.72) : ((frac - 0.72) / 0.28);
          return [(a[0] + (bC[0] - a[0]) * t) * shade, (a[1] + (bC[1] - a[1]) * t) * shade, (a[2] + (bC[2] - a[2]) * t) * shade];
        };
        for (let st = 0; st < nStrips; st++) {
          const t0 = st / nStrips, t1 = (st + 1) / nStrips;
          const e0 = t0 * t0 * (3 - 2 * t0) * 0.22 + t0 * 0.78;
          const e1 = t1 * t1 * (3 - 2 * t1) * 0.22 + t1 * 0.78;
          const off0 = 5.0 + runOut * t0;
          const off1 = 5.0 + runOut * t1;
          const recess = inSpill ? 0.45 : 0.0;
          const yA = b.crest * (1 - e0) + toeY * e0 - recess;
          const yB = b.crest * (1 - e1) + toeY * e1 - recess;
          const p00 = [x0 + o0x * off0, yA, z0 + o0z * off0];
          const p10 = [x1 + o1x * off0, yA, z1 + o1z * off0];
          const p11 = [x1 + o1x * off1, yB, z1 + o1z * off1];
          const p01 = [x0 + o0x * off1, yB, z0 + o0z * off1];
          const cA = stripCol(t0), cB = stripCol(t1);
          addQuadOriented(damGeo, p00, p01, p11, p10, outX * slopeNO, slopeNY, outZ * slopeNO, cA, cB, cB, cA);
        }

        const segW = (2 / nSeg) * wDam * 1.28;
        if (Math.abs(dCenter - spillHalfW) < segW * 0.65) {
          for (let st = 0; st < 4; st++) {
            const frac = (st + 0.5) / 4;
            const off = 5.0 + runOut * frac;
            const yWall = b.crest * (1 - frac) + nextLvl * frac + 0.4;
            damGeo.addBox(mx + outX * off, yWall, mz + outZ * off, 1.8, 2.2, runOut * 0.28, rot, damCol);
          }
        }

        if (inSpill) {
          const spillTop = b.level - 0.08;
          const spillBot = nextLvl + 0.12;
          const spillDrop = Math.max(4, spillTop - spillBot);
          const spillRun = spillDrop * 2.85;
          const cardLen = Math.hypot(spillDrop, spillRun);
          const cTopX = mx + outX * 5.2, cTopZ = mz + outZ * 5.2;
          const cBotX = mx + outX * (5.2 + spillRun), cBotZ = mz + outZ * (5.2 + spillRun);
          const tx = (x1 - x0) / (segLen - 1.0 || 1), tz = (z1 - z0) / (segLen - 1.0 || 1);
          const hs = segLen * 0.52;
          const nx = outX * 0.33, ny = 0.94, nz = outZ * 0.33;
          const v0i = cascadeGeo.pushV(cTopX - tx * hs, spillTop, cTopZ - tz * hs, nx, ny, nz, 0, 0);
          const v1i = cascadeGeo.pushV(cTopX + tx * hs, spillTop, cTopZ + tz * hs, nx, ny, nz, 1, 0);
          const v2i = cascadeGeo.pushV(cBotX + tx * hs, spillBot, cBotZ + tz * hs, nx, ny, nz, 1, cardLen * 0.06);
          const v3i = cascadeGeo.pushV(cBotX - tx * hs, spillBot, cBotZ - tz * hs, nx, ny, nz, 0, cardLen * 0.06);
          cascadeGeo.addQuad(v0i, v1i, v2i, v3i);
          cascadeGeo.addQuad(v0i, v3i, v2i, v1i);
          foamGeo.addBox(cTopX, spillTop + 0.14, cTopZ, segLen, 0.36, 2.8, rot);
          foamGeo.addBox(mx + outX * (5.2 + spillRun * 0.52), (spillTop + spillBot) * 0.5 + 0.12, mz + outZ * (5.2 + spillRun * 0.52), segLen * 0.9, 0.24, 2.4, rot);
          foamGeo.addBox(cBotX + outX * 2.5, spillBot + 0.12, cBotZ + outZ * 2.5, segLen, 0.32, 6.2, rot);
        }
      } else {
        // (Round 34) clean spillway opening on the infinity lake axis for the waterfall outflow channel
        let inSpillway = false;
        {
          const [mu, mv] = xzToUV(mx, mz);
          const ga = ((88 - land.valleyAxisTh(2, b.damT)) * Math.PI) / 180;
          const aM = Math.atan2(mv, mu);
          const dArc = Math.abs(Math.atan2(Math.sin(aM - ga), Math.cos(aM - ga))) * rDam;
          if (dArc < Math.max(8.5, segLen * 0.52)) inSpillway = true;
        }
        if (inSpillway) continue;
        const wallTop = Math.max(gm + 1.0, b.crest);
        const bermOut = 14.0, bermIn = 10.0;
        const cL0 = [x0 - o0x * 3.2, wallTop, z0 - o0z * 3.2];
        const cL1 = [x1 - o1x * 3.2, wallTop, z1 - o1z * 3.2];
        const cR0 = [x0 + o0x * 3.2, wallTop, z0 + o0z * 3.2];
        const cR1 = [x1 + o1x * 3.2, wallTop, z1 + o1z * 3.2];
        const tOut0 = [x0 + o0x * (3.2 + bermOut), gm - 2.8, z0 + o0z * (3.2 + bermOut)];
        const tOut1 = [x1 + o1x * (3.2 + bermOut), gm - 2.8, z1 + o1z * (3.2 + bermOut)];
        const tIn0 = [x0 - o0x * (3.2 + bermIn), b.level - 2.0, z0 - o0z * (3.2 + bermIn)];
        const tIn1 = [x1 - o1x * (3.2 + bermIn), b.level - 2.0, z1 - o1z * (3.2 + bermIn)];
        addQuadOriented(damGeo, cL0, cR0, cR1, cL1, 0, 1, 0, grassTopCol);
        addQuadOriented(damGeo, cR0, tOut0, tOut1, cR1, outX * 0.35, 0.93, outZ * 0.35, grassTopCol, grassMidCol, grassMidCol, grassTopCol);
        addQuadOriented(damGeo, tIn0, cL0, cL1, tIn1, -outX * 0.35, 0.93, -outZ * 0.35, reedCol, grassTopCol, grassTopCol, reedCol);
        damGeo.addBox(mx, wallTop + 0.12, mz, segLen, 0.34, 4.8, rot, walkCol);
      }
    }

    // Soft light-green reed / meadow shore margin (~10 m wide) ringing each lake shore
    const addReedShoreEdge = (edgePts, inwardPts) => {
      for (let i = 0; i < edgePts.length - 1; i++) {
        const a = edgePts[i], c = edgePts[i + 1];
        const ai = inwardPts[i], ci = inwardPts[i + 1];
        const [au, av] = xzToUV(a.x, a.z);
        const [cu, cv] = xzToUV(c.x, c.z);
        if (Math.hypot((au + cu) * 0.5, (av + cv) * 0.5) > rDam - 8) continue;
        let ox0 = a.x - ai.x, oz0 = a.z - ai.z;
        const l0 = Math.hypot(ox0, oz0) || 1;
        ox0 /= l0; oz0 /= l0;
        let ox1 = c.x - ci.x, oz1 = c.z - ci.z;
        const l1 = Math.hypot(ox1, oz1) || 1;
        ox1 /= l1; oz1 /= l1;
        const mx0 = a.x + ox0 * 5.0, mz0 = a.z + oz0 * 5.0;
        const mx1 = c.x + ox1 * 5.0, mz1 = c.z + oz1 * 5.0;
        const ex0 = a.x + ox0 * 10.5, ez0 = a.z + oz0 * 10.5;
        const ex1 = c.x + ox1 * 10.5, ez1 = c.z + oz1 * 10.5;
        const [mu0, mv0] = xzToUV(mx0, mz0), [mu1, mv1] = xzToUV(mx1, mz1);
        const [eu0, ev0] = xzToUV(ex0, ez0), [eu1, ev1] = xzToUV(ex1, ez1);
        const pA0 = [a.x - ox0 * 1.2, b.level + 0.04, a.z - oz0 * 1.2];
        const pA1 = [c.x - ox1 * 1.2, b.level + 0.04, c.z - oz1 * 1.2];
        const pM0 = [mx0, Math.max(b.level + 0.14, H(mu0, mv0) + 0.18), mz0];
        const pM1 = [mx1, Math.max(b.level + 0.14, H(mu1, mv1) + 0.18), mz1];
        const pE0 = [ex0, Math.max(b.level + 0.08, H(eu0, ev0) + 0.12), ez0];
        const pE1 = [ex1, Math.max(b.level + 0.08, H(eu1, ev1) + 0.12), ez1];
        addQuadOriented(damGeo, pA0, pM0, pM1, pA1, 0, 1, 0, reedCol, reedCol, reedCol, reedCol);
        addQuadOriented(damGeo, pM0, pE0, pE1, pM1, 0, 1, 0, reedCol, grassTopCol, grassTopCol, reedCol);
      }
    };
    const leftEdge = [], leftIn = [], rightEdge = [], rightIn = [];
    for (let it = 0; it <= nt; it++) {
      leftEdge.push(grid[it][0]); leftIn.push(grid[it][1]);
      rightEdge.push(grid[it][nd]); rightIn.push(grid[it][nd - 1]);
    }
    addReedShoreEdge(leftEdge, leftIn);
    addReedShoreEdge(rightEdge, rightIn);
    addReedShoreEdge(grid[0], grid[1]);
  }

  // Dark reflective lake material with subtle wind ripples + warm-blue crown reflection at night
  const lakeMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x204b63, roughness: 0.07, metalness: 0.22, envMapIntensity: 1.25,
  }), "cityZoneLake", kU);
  const lakePrev = lakeMat.onBeforeCompile;
  lakeMat.onBeforeCompile = (sh, rr) => {
    lakePrev(sh, rr);
    sh.uniforms.uNight = cityU.uNight;
    sh.uniforms.uTime = cityU.uTime;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLakeL;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLakeL = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uNight;\nuniform float uTime;\nvarying vec3 vLakeL;")
      .replace("#include <color_fragment>", `
        #include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.014, 0.024, 0.042), uNight * 0.88);
      `)
      .replace("#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        vec3 toCrown = normalize(vec3(0.0, 290.0, 0.0) - vLakeL);
        vec3 camL = cameraPosition - vec3(${C.x.toFixed(1)}, ${C.y.toFixed(1)}, ${C.z.toFixed(1)});
        vec3 viewL = normalize(camL - vLakeL);
        float rip = sin(vLakeL.x * 0.14 + uTime * 0.9) * cos(vLakeL.z * 0.12 - uTime * 0.7) * 0.045;
        vec3 nRip = normalize(vec3(rip, 1.0, rip * 0.8));
        vec3 refl = reflect(-viewL, nRip);
        float fres = pow(1.0 - max(0.0, dot(viewL, nRip)), 3.0);
        float cDot = max(0.0, dot(refl, toCrown));
        float spec = pow(cDot, 22.0) * 0.65 + pow(cDot, 6.0) * 0.14;
        vec3 crownGlow = mix(vec3(0.40, 0.62, 0.96), vec3(1.0, 0.84, 0.58), 0.45);
        totalEmissiveRadiance += crownGlow * spec * (0.25 + 0.75 * fres) * uNight;
      `);
  };
  registerMesh(new THREE.Mesh(lakeGeo.toGeometry(), lakeMat), 0, false);

  const damMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0.04, envMapIntensity: 0.3,
  }), "cityZoneDam", kU);
  registerMesh(new THREE.Mesh(damGeo.toGeometry(), damMat), 0, false);

  // Cascade flowing texture + animated UV scroll
  const cascTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = "#5aa4c8";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % w, y = (i * 53) % h;
      g.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.65)" : "rgba(205,238,255,0.45)";
      g.fillRect(x, y, 3 + (i % 5), 24 + (i % 32));
    }
  });
  const cascMat = farLayer(new THREE.MeshStandardMaterial({
    map: cascTex, color: 0x9cd4ee, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.86,
  }), "cityZoneCascade", kU);
  const cascPrev = cascMat.onBeforeCompile;
  cascMat.onBeforeCompile = (sh, rr) => {
    cascPrev(sh, rr);
    sh.uniforms.uTime = cityU.uTime;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv.y -= uTime * 0.55;\n#endif");
  };
  registerMesh(new THREE.Mesh(cascadeGeo.toGeometry(), cascMat), 1, true);

  const foamMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xe6f3f8, roughness: 0.7, envMapIntensity: 0.25,
  }), "cityZoneFoam", kU);
  registerMesh(new THREE.Mesh(foamGeo.toGeometry(), foamMat), 0, true);

  // --- STREAM STEP CASCADES (forest & farm streams dropping down terrace steps 0.69 & 0.82) ---
  {
    const scPos = [], scNor = [], scUV = [], scIdx = [];
    const stFoamGeo = makeGeoBuilder(false);
    const sampleSt = (st, r) => {
      const f = (r - st.rSpring) / st.step;
      const i0 = Math.max(0, Math.min(st.pts.length - 2, Math.floor(f)));
      const k = Math.max(0, Math.min(1, f - i0));
      const a = st.pts[i0], b = st.pts[i0 + 1];
      return { u: a.u + (b.u - a.u) * k, v: a.v + (b.v - a.v) * k, y: a.y + (b.y - a.y) * k };
    };
    const halfW = 4.3;
    for (const st of land.streams) {
      if (st.name === "lake") continue;
      for (const [c] of land.STEPS) {
        const rMid = c * land.R;
        if (rMid <= st.rSpring + 15 * S || rMid >= st.rEnd - 15 * S) continue;
        const rA = (c - 0.010) * land.R, rB = (c + 0.010) * land.R;
        const slices = 8;
        const baseV = scPos.length / 3;
        let arcLen = 0, prevX = 0, prevY = 0, prevZ = 0;
        for (let i = 0; i <= slices; i++) {
          const rr = rA + (rB - rA) * (i / slices);
          const p = sampleSt(st, rr);
          const pNext = sampleSt(st, Math.min(rB + 4, rr + 4));
          const [px, pz] = toXZ(p.u, p.v);
          const [nx, nz] = toXZ(pNext.u, pNext.v);
          const py = p.y + 0.55;
          if (i > 0) arcLen += Math.hypot(px - prevX, py - prevY, pz - prevZ);
          prevX = px; prevY = py; prevZ = pz;
          let dx = nx - px, dz = nz - pz;
          const dl = Math.hypot(dx, dz) || 1;
          dx /= dl; dz /= dl;
          const rx = -dz, rz = dx;
          const nrmX = dx * 0.72, nrmY = 0.69, nrmZ = dz * 0.72;
          scPos.push(px - rx * halfW, py, pz - rz * halfW, px + rx * halfW, py, pz + rz * halfW);
          scNor.push(nrmX, nrmY, nrmZ, nrmX, nrmY, nrmZ);
          scUV.push(0, arcLen / 18.0, 1, arcLen / 18.0);
          if (i > 0) {
            const k0 = baseV + (i - 1) * 2, k1 = baseV + i * 2;
            scIdx.push(k0, k1, k0 + 1, k0 + 1, k1, k1 + 1);
          }
        }
        const foot = sampleSt(st, rB);
        const [fx, fz] = toXZ(foot.u, foot.v);
        stFoamGeo.addDisc(fx, foot.y + 0.42, fz, 6.2, 14);
      }
    }
    if (scIdx.length) {
      const scGeo = new THREE.BufferGeometry();
      scGeo.setAttribute("position", new THREE.Float32BufferAttribute(scPos, 3));
      scGeo.setAttribute("normal", new THREE.Float32BufferAttribute(scNor, 3));
      scGeo.setAttribute("uv", new THREE.Float32BufferAttribute(scUV, 2));
      scGeo.setIndex(scIdx);
      registerMesh(new THREE.Mesh(scGeo, cascMat), 1, true);
      registerMesh(new THREE.Mesh(stFoamGeo.toGeometry(), foamMat), 0, true);
    }
  }

  // --- STREAMS (blue ribbon ~8 m on carved strictly-downhill beds), SPRINGS, WEIRS, DRAIN POOLS ---
  const streamGeo = makeGeoBuilder(false);
  const stoneWaterGeo = makeGeoBuilder(true);
  const stoneCol = [0.58, 0.57, 0.54];

  for (const st of land.streams) {
    // Water ribbon ~8 m wide sitting cleanly in carved channel
    streamGeo.addRibbon(st.pts.map((p) => ({ u: p.u, v: p.v, y: p.y + 0.25 })), 8.0, false, false, null, 0.05);
    // Stone spring basin at start
    const [sx, sz] = toXZ(st.spring.u, st.spring.v);
    stoneWaterGeo.addCylinder(sx, st.spring.y - 1.5, st.spring.y + 1.0, sz, 7.5, 8.2, 16, stoneCol);
    streamGeo.addDisc(sx, st.spring.y + 0.65, sz, 6.4, 16);
    // Stone weirs where stream drops
    for (let i = 1; i < st.pts.length - 1; i++) {
      if (!st.pts[i].weir) continue;
      const p = st.pts[i], q = st.pts[i + 1];
      const [wx, wz] = toXZ(p.u, p.v);
      const rot = dirToRotY(q.u - p.u, q.v - p.v);
      stoneWaterGeo.addBox(wx, p.y + 0.1, wz, 2.2, 1.4, 10.5, rot, stoneCol);
    }
    // Round drain pool at end of forest & farm streams (t ~ 0.89)
    if (st.pool) {
      const [px, pz] = toXZ(st.pool.u, st.pool.v);
      streamGeo.addDisc(px, st.pool.y + 0.28, pz, 16.5, 24);
      stoneWaterGeo.addCylinder(px, st.pool.y - 2.0, st.pool.y + 0.9, pz, 18.2, 19.2, 24, stoneCol);
    }
  }

  const streamMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x2d6d8f, roughness: 0.16, metalness: 0.12, envMapIntensity: 0.9,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }), "cityZoneStream", kU);
  registerMesh(new THREE.Mesh(streamGeo.toGeometry(), streamMat), 0, false);

  const stoneWaterMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.92, envMapIntensity: 0.25,
  }), "cityZoneStoneWater", kU);
  registerMesh(new THREE.Mesh(stoneWaterGeo.toGeometry(), stoneWaterMat), 0, true);

  // ============================================================================
  // 3. FOOTPATHS (Edge Walks, Stream Walks, Bank Stairs, Forest Firebreaks,
  //    Lip Path, Lookout Terraces, Ridge Plazas + SW Market Square)
  // ============================================================================
  const pathGeo = makeGeoBuilder(true);
  const pathCol = [0.80, 0.78, 0.73];
  const plazaCol = [0.85, 0.82, 0.76];
  const stairCol = [0.74, 0.72, 0.68];
  const edgeWalkBollards = [];
  const firebreakLines = []; // stored for 15 m tree exclusion

  // --- LIP PATH: ring just inside the lip (r = 2472 m) linking all 32 rim fin tops ---
  {
    const lipPts = [];
    const nLip = 256, rLip = 2472 * S;
    for (let i = 0; i < nLip; i++) {
      const a = (i / nLip) * Math.PI * 2;
      const u = Math.cos(a) * rLip, v = Math.sin(a) * rLip;
      lipPts.push({ u, v, y: H(u, v) + 0.16 });
    }
    pathGeo.addRibbon(lipPts, 4.2, true, false, pathCol, 0.05);
  }

  // --- (Claude 12-08) SKY WELL PLAZA RING: paved ring 25..60 m out from the rim, where the NW ridge arrives ---
  {
    const ringPts = [];
    for (let i = 0; i < 240; i++) {
      const [u, v] = C.wellPtUV((i / 240) * Math.PI * 2, 42);
      ringPts.push({ u, v, y: H(u, v) + 0.2 });
    }
    pathGeo.addRibbon(ringPts, 36, true, false, plazaCol, 0.05);
  }

  // --- TURNING PLAZAS, LOOKOUT BALCONIES, TERRACE CONTOUR STREETS, TUNNEL PORTALS, STAIRS & FUNICULARS ---
  {
    // 1. Turning plazas where the 3 ridge lanes meet the first terrace step (t ~0.678)
    for (const pl of terracePlazas) {
      const [px, pz] = toXZ(pl.u, pl.v);
      pathGeo.addCylinder(px, pl.y - 2.6, pl.y + 0.18, pz, pl.radius, pl.radius, 24, plazaCol);
    }

    // 2. Three wider railed lookout balconies cantilevering 8 m out over the lip at the valley lookouts
    const balcGlassGeo = makeGeoBuilder(true);
    const balcMetalGeo = makeGeoBuilder(true);
    const glassCol = [0.68, 0.85, 0.98];
    const metalCol = [0.24, 0.27, 0.31];
    for (const lk of land.markers.lookouts) {
      const rl = Math.hypot(lk.u, lk.v) || 1;
      const ru = lk.u / rl, rv = lk.v / rl;
      const tu = -rv, tv = ru;
      const yLip = H(ru * (land.R - 2), rv * (land.R - 2));
      const rot = dirToRotY(ru, rv);
      const midR = land.R + 3.0;
      const [bx, bz] = toXZ(ru * midR, rv * midR);
      pathGeo.addBox(bx, yLip - 0.45, bz, 10.0, 1.0, 44.0, rot, plazaCol);
      const [fx, fz] = toXZ(ru * (land.R + 7.85), rv * (land.R + 7.85));
      balcGlassGeo.addBox(fx, yLip + 0.55, fz, 0.14, 1.08, 44.0, rot, glassCol);
      balcMetalGeo.addBox(fx, yLip + 1.11, fz, 0.22, 0.08, 44.2, rot, metalCol);
      for (const sgn of [-1, 1]) {
        const [sx, sz] = toXZ(ru * (land.R + 3.8) + tu * (sgn * 21.9), rv * (land.R + 3.8) + tv * (sgn * 21.9));
        balcGlassGeo.addBox(sx, yLip + 0.55, sz, 8.2, 1.08, 0.14, rot, glassCol);
        balcMetalGeo.addBox(sx, yLip + 1.11, sz, 8.3, 0.08, 0.22, rot, metalCol);
        const [ux, uz] = toXZ(ru * (land.R + 2.5) + tu * (sgn * 14.0), rv * (land.R + 2.5) + tv * (sgn * 14.0));
        balcMetalGeo.addBox(ux, yLip - 1.6, uz, 9.0, 1.8, 0.9, rot, metalCol);
      }
    }

    // 3. Terrace contour car streets (merged asphalt) + hollow-hill tunnel portals
    const tRoadGeo = makeGeoBuilder(false);
    const pFrameGeo = makeGeoBuilder(true);
    const pDarkGeo = makeGeoBuilder(true);
    const pGlowGeo = makeGeoBuilder(true);
    const frameCol = [0.62, 0.61, 0.58];
    const darkCol = [0.04, 0.05, 0.07];
    const glowCol = [1.0, 0.85, 0.62];
    for (const ts of terraceStreets) {
      tRoadGeo.addRibbon(ts.pts, ts.width, false, false, null, 0.06);
      for (const pt of ts.portals) {
        const rot = dirToRotY(pt.inU, pt.inV);
        const tu = -pt.inV, tv = pt.inU;
        const [fx, fz] = toXZ(pt.u + pt.inU * 4.2, pt.v + pt.inV * 4.2);
        pFrameGeo.addBox(fx, pt.y + 6.1, fz, 10.0, 1.3, 11.4, rot, frameCol);
        for (const sgn of [-1, 1]) {
          const [px, pz] = toXZ(pt.u + pt.inU * 4.2 + tu * (sgn * 5.2), pt.v + pt.inV * 4.2 + tv * (sgn * 5.2));
          pFrameGeo.addBox(px, pt.y + 3.0, pz, 10.0, 6.4, 1.4, rot, frameCol);
        }
        const [dx, dz] = toXZ(pt.u + pt.inU * 4.8, pt.v + pt.inV * 4.8);
        pDarkGeo.addBox(dx, pt.y + 2.75, dz, 8.6, 5.5, 9.2, rot, darkCol);
        const [gx, gz] = toXZ(pt.u + pt.inU * 1.4, pt.v + pt.inV * 1.4);
        pGlowGeo.addBox(gx, pt.y + 5.25, gz, 2.2, 0.22, 6.6, rot, glowCol);
      }
    }
    const tRoadMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0x3b3f46, roughness: 0.88, metalness: 0.05, envMapIntensity: 0.25,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }), "cityTerraceRoad", kU);
    registerMesh(new THREE.Mesh(tRoadGeo.toGeometry(), tRoadMat), 0, false);
    const pFrameMat = farLayer(new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.86, metalness: 0.06, envMapIntensity: 0.3,
    }), "cityPortalFrame", kU);
    registerMesh(new THREE.Mesh(pFrameGeo.toGeometry(), pFrameMat), 0, true);
    const pDarkMat = farLayer(new THREE.MeshBasicMaterial({ vertexColors: true }), "cityPortalDark", kU);
    registerMesh(new THREE.Mesh(pDarkGeo.toGeometry(), pDarkMat), 0, true);
    const pGlowMat = farLayer(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), "cityPortalGlow", kU);
    registerMesh(new THREE.Mesh(pGlowGeo.toGeometry(), pGlowMat), 0, true);

    // 4. Stair-streets beside each funicular spine + dual-rail funicular guideways & stations
    const funRailGeo = makeGeoBuilder(true);
    const railCol = [0.34, 0.38, 0.44];
    const pierCol = [0.56, 0.56, 0.54];
    const trackTexData = new Float32Array(FUN_SAMPLES * 3 * 4);
    for (let fi = 0; fi < funicularLines.length; fi++) {
      const fl = funicularLines[fi];
      const railHalf = fl.isArrival ? 2.8 : 2.0;
      const stairOff = fl.isArrival ? 8.6 : 7.2;
      const stairPts = [];
      for (let i = 0; i < fl.pts.length; i++) {
        const p = fl.pts[i];
        const [px, pz] = toXZ(p.u, p.v);
        const off = (fi * FUN_SAMPLES + i) * 4;
        trackTexData[off] = px;
        trackTexData[off + 1] = p.y;
        trackTexData[off + 2] = pz;
        trackTexData[off + 3] = 1.0;
        const q = fl.pts[Math.min(fl.pts.length - 1, i + 1)];
        const pm = fl.pts[Math.max(0, i - 1)];
        let du = q.u - pm.u, dv = q.v - pm.v;
        const dl = Math.hypot(du, dv) || 1;
        du /= dl; dv /= dl;
        const tu = -dv, tv = du;
        const su = p.u + tu * stairOff, sv = p.v + tv * stairOff;
        const sg = H(su, sv);
        stairPts.push({ u: su, v: sv, y: sg + 0.18, g: sg, du, dv });
        if (i < fl.pts.length - 1) {
          const mu = (p.u + q.u) * 0.5, mv = (p.v + q.v) * 0.5, my = (p.y + q.y) * 0.5;
          const segLen = Math.hypot(q.u - p.u, q.v - p.v) + 0.4;
          const rot = dirToRotY(q.u - p.u, q.v - p.v);
          for (const sgn of [-1, 1]) {
            const [rx, rz] = toXZ(mu + tu * (sgn * railHalf), mv + tv * (sgn * railHalf));
            funRailGeo.addBox(rx, my - 0.15, rz, segLen, 0.36, 0.52, rot, railCol);
          }
          if (i % 3 === 0 || i === fl.pts.length - 2) {
            const pierH = Math.max(2.2, p.y - p.g + 2.5);
            funRailGeo.addBox(px, p.y - pierH * 0.5 - 0.25, pz, 1.2, pierH, railHalf * 2 + 1.4, rot, pierCol);
          }
        }
      }
      for (const endIdx of [0, fl.pts.length - 1]) {
        const ep = fl.pts[endIdx];
        const [ex, ez] = toXZ(ep.u, ep.v);
        const rot = dirToRotY(fl.pts[1].u - fl.pts[0].u, fl.pts[1].v - fl.pts[0].v);
        const spanW = railHalf * 2 + 4.8;
        funRailGeo.addBox(ex, ep.y + 4.6, ez, 11.0, 0.35, spanW, rot, railCol);
        balcGlassGeo.addBox(ex, ep.y + 4.82, ez, 10.6, 0.16, spanW - 0.4, rot, glassCol);
      }
      pathGeo.addRibbon(stairPts, 4.6, false, false, stairCol, 0.05);
      for (let i = 0; i < stairPts.length - 1; i++) {
        const a = stairPts[i], b = stairPts[i + 1];
        const horiz = Math.hypot(b.u - a.u, b.v - a.v) || 1;
        const slope = Math.abs(b.g - a.g) / horiz;
        if (slope > 0.16) {
          const nSteps = Math.max(2, Math.min(6, Math.round(Math.abs(b.g - a.g) / 1.4)));
          const rot = dirToRotY(b.u - a.u, b.v - a.v);
          for (let s = 0; s < nSteps; s++) {
            const f = (s + 0.5) / nSteps;
            const [sx, sz] = toXZ(a.u + (b.u - a.u) * f, a.v + (b.v - a.v) * f);
            const sy = a.g + (b.g - a.g) * f;
            pathGeo.addBox(sx, sy - 0.35, sz, horiz / nSteps + 0.5, 1.3, 5.0, rot, stairCol);
          }
        }
      }
    }
    const balcGlassMat = farLayer(new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide,
    }), "cityBalconyGlass", kU);
    registerMesh(new THREE.Mesh(balcGlassGeo.toGeometry(), balcGlassMat), 1, true);
    const balcMetalMat = farLayer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.65 }), "cityBalconyMetal", kU);
    registerMesh(new THREE.Mesh(balcMetalGeo.toGeometry(), balcMetalMat), 0, true);
    const funRailMat = farLayer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.58 }), "cityFunRail", kU);
    registerMesh(new THREE.Mesh(funRailGeo.toGeometry(), funRailMat), 0, true);

    // 5. Animated glass funicular cars (2 per ridge, counter-moving, moved in the vertex shader)
    const funTrackTex = new THREE.DataTexture(trackTexData, FUN_SAMPLES, 3, THREE.RGBAFormat, THREE.FloatType);
    funTrackTex.minFilter = THREE.NearestFilter;
    funTrackTex.magFilter = THREE.NearestFilter;
    funTrackTex.generateMipmaps = false;
    funTrackTex.needsUpdate = true;
    const mkCarBufs = () => ({ pos: [], nor: [], info: [], rail: [], idx: [] });
    const pushCarBox = (B, cx, cy, cz, sx, sy, sz, tid, phase, speed, railOff) => {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const faces = [
        [[1, 0, 0],  [[hx, -hy, -hz], [hx, -hy, hz], [hx, hy, hz], [hx, hy, -hz]]],
        [[-1, 0, 0], [[-hx, -hy, hz], [-hx, -hy, -hz], [-hx, hy, -hz], [-hx, hy, hz]]],
        [[0, 1, 0],  [[-hx, hy, -hz], [hx, hy, -hz], [hx, hy, hz], [-hx, hy, hz]]],
        [[0, -1, 0], [[-hx, -hy, hz], [hx, -hy, hz], [hx, -hy, -hz], [-hx, -hy, -hz]]],
        [[0, 0, 1],  [[hx, -hy, hz], [-hx, -hy, hz], [-hx, hy, hz], [hx, hy, hz]]],
        [[0, 0, -1], [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz]]],
      ];
      for (const [n, vs] of faces) {
        const b0 = B.pos.length / 3;
        for (const v of vs) {
          B.pos.push(cx + v[0], cy + v[1], cz + v[2]);
          B.nor.push(n[0], n[1], n[2]);
          B.info.push(tid, phase, speed);
          B.rail.push(railOff);
        }
        B.idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
      }
    };
    const buildCarGeo = (B) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3));
      g.setAttribute("aCarInfo", new THREE.Float32BufferAttribute(B.info, 3));
      g.setAttribute("aRailOff", new THREE.Float32BufferAttribute(B.rail, 1));
      g.setIndex(B.idx);
      return g;
    };
    const carFrameB = mkCarBufs();
    const carGlassB = mkCarBufs();
    for (let fi = 0; fi < funicularLines.length; fi++) {
      const isArr = fi === 0;
      const cw = isArr ? 4.4 : 3.2, ch = isArr ? 3.5 : 3.0, cl = isArr ? 11.2 : 7.8;
      const railHalf = isArr ? 2.8 : 2.0;
      const spd = isArr ? 0.0062 : 0.0054;
      for (let ci = 0; ci < 2; ci++) {
        const phase = ci * 0.5 + fi * 0.17;
        const rOff = ci === 0 ? -railHalf : railHalf;
        pushCarBox(carFrameB, 0, 0.45, 0, cw, 0.72, cl, fi, phase, spd, rOff);
        pushCarBox(carFrameB, 0, ch + 0.15, 0, cw + 0.12, 0.34, cl + 0.15, fi, phase, spd, rOff);
        pushCarBox(carFrameB, 0, ch * 0.5 + 0.4, cl * 0.46, cw - 0.1, ch - 0.5, 0.35, fi, phase, spd, rOff);
        pushCarBox(carFrameB, 0, ch * 0.5 + 0.4, -cl * 0.46, cw - 0.1, ch - 0.5, 0.35, fi, phase, spd, rOff);
        pushCarBox(carGlassB, 0, ch * 0.5 + 0.45, 0, cw - 0.18, ch - 0.65, cl - 0.6, fi, phase, spd, rOff);
      }
    }
    const patchFunMat = (mat, key) => {
      const prev = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uFunTrack = { value: funTrackTex };
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", `#include <common>
            attribute vec3 aCarInfo;
            attribute float aRailOff;
            uniform float uTime;
            uniform sampler2D uFunTrack;`)
          .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
            float fCyc = fract(uTime * aCarInfo.z + aCarInfo.y);
            float fTri = fCyc < 0.5 ? fCyc * 2.0 : (1.0 - fCyc) * 2.0;
            float fS = smoothstep(0.06, 0.94, fTri);
            float fIdx = fS * 63.0;
            int fI0 = int(floor(fIdx));
            int fI1 = min(63, fI0 + 1);
            float fFr = fIdx - float(fI0);
            int fTid = int(aCarInfo.x + 0.5);
            vec3 fP0 = texelFetch(uFunTrack, ivec2(fI0, fTid), 0).xyz;
            vec3 fP1 = texelFetch(uFunTrack, ivec2(fI1, fTid), 0).xyz;
            vec3 funPos = mix(fP0, fP1, fFr);
            vec3 fPA = texelFetch(uFunTrack, ivec2(max(0, fI0 - 1), fTid), 0).xyz;
            vec3 fPB = texelFetch(uFunTrack, ivec2(min(63, fI1 + 1), fTid), 0).xyz;
            vec3 funFwd = normalize(vec3(fPB.x - fPA.x, 0.0, fPB.z - fPA.z) + vec3(1e-5, 0.0, 0.0));
            vec3 funRt = normalize(cross(vec3(0.0, 1.0, 0.0), funFwd));
            objectNormal = funRt * objectNormal.x + vec3(0.0, 1.0, 0.0) * objectNormal.y + funFwd * objectNormal.z;`)
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            transformed = funPos + funRt * (transformed.x + aRailOff) + vec3(0.0, 1.0, 0.0) * transformed.y + funFwd * transformed.z;`);
      };
      mat.customProgramCacheKey = () => key;
      return mat;
    };
    const funFrameMat = patchFunMat(farLayer(new THREE.MeshStandardMaterial({
      color: 0xd8dde4, roughness: 0.35, metalness: 0.65,
    }), "cityFunFrame", kU), "cityFunFrameV1");
    const funFrameMesh = new THREE.Mesh(buildCarGeo(carFrameB), funFrameMat);
    funFrameMesh.frustumCulled = false;
    registerMesh(funFrameMesh, 0, true);
    const funGlassMat = patchFunMat(farLayer(new THREE.MeshStandardMaterial({
      color: 0xaad8ff, emissive: 0xffe4b8, emissiveIntensity: 0.42,
      roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.56, depthWrite: false,
    }), "cityFunGlass", kU), "cityFunGlassV1");
    const funGlassMesh = new THREE.Mesh(buildCarGeo(carGlassB), funGlassMat);
    funGlassMesh.frustumCulled = false;
    registerMesh(funGlassMesh, 1, true);
  }

  // --- EDGE WALKS along both flanks of all 3 ridges (where valley strength crosses 0.12) ---
  for (let vi = 0; vi < 3; vi++) {
    for (const side of [-1, 1]) {
      const walkPts = [];
      let bAcc = 0;
      for (let r = 680 * S; r <= 2450 * S; r += 26 * S) {
        const t = r / R;
        const ramp = ss(0.1, 0.5, t);
        if (ramp <= 0.13) continue;
        // Solve exp(-(d/w)^4) * ramp = 0.12 => d = w * (-ln(0.12 / ramp))^(1/4)
        const ratio = Math.min(0.99, 0.12 / ramp);
        const w = (80 * S + 430 * S * t) * land.VAL[vi][3];
        const d = w * Math.pow(-Math.log(ratio), 0.25);
        const dDeg = (d / r) * (180 / Math.PI);
        const th = land.valleyAxisTh(vi, t) + side * dDeg;
        const [u, v] = land.toGameUV(r, th);
        if (keepD(u, v) < 22) continue;
        const y = H(u, v) + 0.15;
        if (walkPts.length > 0) {
          const prev = walkPts[walkPts.length - 1];
          const stepD = Math.hypot(u - prev.u, v - prev.v);
          bAcc += stepD;
          if (bAcc >= 34 * S) {
            bAcc = 0;
            edgeWalkBollards.push({ u, v, y });
          }
        }
        walkPts.push({ u, v, y });
      }
      if (walkPts.length >= 2) pathGeo.addRibbon(walkPts, 4.0, false, false, pathCol, 0.05);
    }
  }

  // --- STREAM WALKS + BANK STAIRS + LOOKOUT TERRACES ---
  for (const st of land.streams) {
    // Footpath beside stream (offset 13 m to one side)
    const swPts = [];
    for (let i = 0; i < st.pts.length; i += 2) {
      const p = st.pts[i];
      const offDeg = (13 * S / Math.max(100, p.r)) * (180 / Math.PI);
      const [u, v] = land.toGameUV(p.r, p.th + offDeg);
      if (keepD(u, v) < 20) continue;
      swPts.push({ u, v, y: H(u, v) + 0.16 });
    }
    if (swPts.length >= 2) pathGeo.addRibbon(swPts, 3.6, false, false, pathCol, 0.05);

    // Stairs climbing the grassy lookout bank from bank foot up to the lookout terrace at the lip
    const tStart = st.name === "lake" ? 0.942 : 0.895;
    const tEnd = 0.986;
    const stairSteps = 22;
    const stairPts = [];
    for (let k = 0; k <= stairSteps; k++) {
      const t = tStart + (tEnd - tStart) * (k / stairSteps);
      const r = t * R;
      const th = land.valleyAxisTh(st.idx, t);
      const [u, v] = land.toGameUV(r, th);
      const y = H(u, v) + 0.22;
      stairPts.push({ u, v, y });
      // Stepped stair treads on steeper bank segments
      if (k > 0 && k < stairSteps) {
        const [px, pz] = toXZ(u, v);
        const rot = dirToRotY(u, v);
        pathGeo.addBox(px, y + 0.15, pz, 1.4, 0.45, 5.2, rot, stairCol);
      }
    }
    pathGeo.addRibbon(stairPts, 4.5, false, false, stairCol, 0.08);

    // Lookout terrace at lip crest
    const [lx, lz] = toXZ(st.lookout.u, st.lookout.v);
    const ly = H(st.lookout.u, st.lookout.v);
    pathGeo.addDisc(lx, ly + 0.28, lz, 15 * S, 20, plazaCol);
  }

  // --- FOREST CONTOUR TRAILS (every ~350 m of radius; also act as 15 m firebreaks) ---
  for (const rTrail of [1050 * S, 1400 * S, 1750 * S, 2100 * S]) {
    const t = rTrail / R;
    const ac = land.valleyAxisTh(0, t); // forest valley axis
    const w = (80 * S + 430 * S * t) * land.VAL[0][3];
    const halfDeg = ((w * 1.18) / rTrail) * (180 / Math.PI);
    const trailPts = [];
    const segs = 30;
    for (let k = 0; k <= segs; k++) {
      const th = ac + ((k / segs) * 2 - 1) * halfDeg;
      const [u, v] = land.toGameUV(rTrail, th);
      if (keepD(u, v) < 20) continue;
      trailPts.push({ u, v, y: H(u, v) + 0.16 });
    }
    if (trailPts.length >= 2) {
      pathGeo.addRibbon(trailPts, 3.8, false, false, pathCol, 0.05);
      firebreakLines.push(trailPts);
    }
  }

  // --- RIDGE PLAZAS (every ~400 m along each ridge lane, alternating sides) + SW MARKET SQUARE ---
  const plazas = [];
  for (let ri = 0; ri < 3; ri++) {
    const rl = ridgeLanes[ri];
    let side = ri % 2 === 0 ? 1 : -1;
    for (const rTarget of [900 * S, 1300 * S, 1700 * S, 2100 * S]) {
      // Find closest point on this ridge lane near rTarget
      let best = null, bestD = Infinity;
      for (const p of rl.pts) {
        const d = Math.abs(Math.hypot(p.u, p.v) - rTarget);
        if (d < bestD) { bestD = d; best = p; }
      }
      if (!best || bestD > 80) continue;
      const aRad = Math.atan2(best.v, best.u);
      const tx = -Math.sin(aRad) * side, ty = Math.cos(aRad) * side;
      side *= -1;
      const pu = best.u + tx * (28 * S), pv = best.v + ty * (28 * S);
      if (keepD(pu, pv) < 22) continue;
      const z = land.zone(pu, pv);
      if (z !== "dense" && z !== "homes" && z !== "villas" && z !== "civic") continue;
      const rad = 20 * S;
      plazas.push({ u: pu, v: pv, r: rad });
      const [px, pz] = toXZ(pu, pv);
      pathGeo.addDisc(px, H(pu, pv) + 0.2, pz, rad, 20, plazaCol);
    }
  }
  // Bigger SW Market Square at the Circuit/SW-ridge crossing
  {
    const mt = land.markers.midTowers[1];
    const aRad = Math.atan2(mt.v, mt.u);
    const pu = mt.u - Math.sin(aRad) * 38 * S, pv = mt.v + Math.cos(aRad) * 38 * S;
    const rad = 36 * S;
    plazas.push({ u: pu, v: pv, r: rad });
    const [px, pz] = toXZ(pu, pv);
    pathGeo.addDisc(px, H(pu, pv) + 0.22, pz, rad, 24, plazaCol);
  }

  const pathMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.92, envMapIntensity: 0.25,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }), "cityZonePath", kU);
  registerMesh(new THREE.Mesh(pathGeo.toGeometry(), pathMat), 0, true);

  // ============================================================================
  // 4. MARKERS, TRANSIT, VALLEY SHAFTS, AIR VENT GRILLES, RIM FIN GATEHOUSES
  // ============================================================================
  // Collect marker exclusion circles so no building or tree lands on them
  const markerExcl = [];
  const addExcl = (u, v, rad) => markerExcl.push({ u, v, r2: rad * rad });

  // Cutouts: dark flat discs r = 60
  const cutoutGeo = makeGeoBuilder(false);
  for (const ct of land.markers.cutouts) {
    const [cx, cz] = toXZ(ct.u, ct.v);
    cutoutGeo.addDisc(cx, H(ct.u, ct.v) + 0.35, cz, ct.radius, 36);
    addExcl(ct.u, ct.v, ct.radius + 14);
  }
  const cutoutMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x16181c, roughness: 0.95, metalness: 0.05, envMapIntensity: 0.15,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), "cityZoneCutout", kU);
  registerMesh(new THREE.Mesh(cutoutGeo.toGeometry(), cutoutMat), 0, false);

  // Freight lifts: dark 20 m cubes + flat yard pad
  const freightGeo = makeGeoBuilder(true);
  for (const fr of land.markers.freight) {
    const [fx, fz] = toXZ(fr.u, fr.v);
    const fy = H(fr.u, fr.v);
    const rot = dirToRotY(fr.u, fr.v);
    freightGeo.addBox(fx, fy + 0.2, fz, 42, 0.8, 34, rot, [0.46, 0.45, 0.43]); // yard pad
    freightGeo.addBox(fx, fy + 9.0, fz, 20, 20, 20, rot, [0.22, 0.23, 0.25]); // 20 m dark cube
    addExcl(fr.u, fr.v, 36);
  }
  const freightMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.88, metalness: 0.15, envMapIntensity: 0.3,
  }), "cityZoneFreight", kU);
  registerMesh(new THREE.Mesh(freightGeo.toGeometry(), freightMat), 0, false);

  // Parking + Shelter Ramps: orange sloped wedges going into the ground
  const parkRampGeo = makeGeoBuilder(false);
  for (const pk of land.markers.parking) {
    const [px, pz] = toXZ(pk.u, pk.v);
    const py = H(pk.u, pk.v);
    const rot = dirToRotY(pk.u, pk.v);
    const cs = Math.cos(rot), sn = Math.sin(rot);
    // Sloped wedge: portal high end (+10 m, h=6 m) tapering into ground at (-14 m, h=0.2 m)
    const pt = (lx, ly, lz) => [px + lx * cs + lz * sn, py + ly, pz - lx * sn + lz * cs];
    const hw = 7.5;
    const pA = pt(-14, -1.5, -hw), pB = pt(-14, -1.5, hw);
    const pC = pt(10, -1.5, hw), pD = pt(10, -1.5, -hw);
    const pE = pt(10, 5.5, hw), pF = pt(10, 5.5, -hw);
    const pG = pt(-14, 0.3, -hw), pH = pt(-14, 0.3, hw);
    const iA = parkRampGeo.pushV(pA[0], pA[1], pA[2], 0, -1, 0, 0, 0);
    const iB = parkRampGeo.pushV(pB[0], pB[1], pB[2], 0, -1, 0, 1, 0);
    const iC = parkRampGeo.pushV(pC[0], pC[1], pC[2], 0, -1, 0, 1, 1);
    const iD = parkRampGeo.pushV(pD[0], pD[1], pD[2], 0, -1, 0, 0, 1);
    const iE = parkRampGeo.pushV(pE[0], pE[1], pE[2], 0, 1, 0, 1, 1);
    const iF = parkRampGeo.pushV(pF[0], pF[1], pF[2], 0, 1, 0, 0, 1);
    const iG = parkRampGeo.pushV(pG[0], pG[1], pG[2], 0, 1, 0, 0, 0);
    const iH = parkRampGeo.pushV(pH[0], pH[1], pH[2], 0, 1, 0, 1, 0);
    // Top sloped roof
    parkRampGeo.addQuad(iG, iH, iE, iF);
    // Back vertical portal face
    parkRampGeo.addQuad(iD, iC, iE, iF);
    // Sides
    parkRampGeo.addQuad(iA, iD, iF, iG);
    parkRampGeo.addQuad(iB, iH, iE, iC);
    addExcl(pk.u, pk.v, 28);
  }
  const parkRampMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xd96b27, roughness: 0.72, metalness: 0.08, envMapIntensity: 0.35,
  }), "cityZoneParkRamp", kU);
  registerMesh(new THREE.Mesh(parkRampGeo.toGeometry(), parkRampMat), 0, true);

  // Landing pads: white disc r = 18 with an H
  const padTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#ecece6";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#3c4248";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.43, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#2b3036";
    g.fillRect(w * 0.32, h * 0.25, w * 0.09, h * 0.5);
    g.fillRect(w * 0.59, h * 0.25, w * 0.09, h * 0.5);
    g.fillRect(w * 0.32, h * 0.45, w * 0.36, h * 0.1);
  });
  const padGeo = makeGeoBuilder(false);
  for (const pd of land.markers.pads) {
    const [px, pz] = toXZ(pd.u, pd.v);
    padGeo.addDisc(px, H(pd.u, pd.v) + 0.35, pz, pd.radius, 28);
    addExcl(pd.u, pd.v, pd.radius + 12);
  }
  const padMat = farLayer(new THREE.MeshStandardMaterial({
    map: padTex, roughness: 0.85, envMapIntensity: 0.3,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), "cityZonePad", kU);
  registerMesh(new THREE.Mesh(padGeo.toGeometry(), padMat), 0, false);

  // Metro entrances: glass box 12 x 6 m + dark stair opening + small round blue sign
  const metroGlassGeo = makeGeoBuilder(false);
  const metroDarkGeo = makeGeoBuilder(false);
  const metroSignGeo = makeGeoBuilder(false);
  for (const mt of land.markers.metro) {
    const [mx, mz] = toXZ(mt.u, mt.v);
    const my = H(mt.u, mt.v);
    const rot = dirToRotY(mt.u, mt.v);
    const cs = Math.cos(rot), sn = Math.sin(rot);
    metroGlassGeo.addBox(mx, my + 2.0, mz, 12, 4.0, 6, rot);
    metroDarkGeo.addBox(mx, my + 0.6, mz, 9.2, 1.8, 3.8, rot);
    // Small round blue sign post beside entrance
    const sx = mx + 7.2 * cs, sz = mz - 7.2 * sn;
    metroDarkGeo.addCylinder(sx, my - 0.5, my + 4.4, sz, 0.15, 0.15, 6);
    metroSignGeo.addBox(sx, my + 4.6, sz, 1.4, 1.4, 0.28, rot);
    addExcl(mt.u, mt.v, 18);
  }
  const metroGlassMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xaad0e6, roughness: 0.18, metalness: 0.2, transparent: true, opacity: 0.55,
  }), "cityZoneMetroGlass", kU);
  registerMesh(new THREE.Mesh(metroGlassGeo.toGeometry(), metroGlassMat), 1, true);

  const metroDarkMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x1b1e24, roughness: 0.9, envMapIntensity: 0.2,
  }), "cityZoneMetroDark", kU);
  registerMesh(new THREE.Mesh(metroDarkGeo.toGeometry(), metroDarkMat), 0, true);

  const metroSignMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x2a88ff, emissive: 0x2277ff, emissiveIntensity: 0.4, roughness: 0.35,
  }), "cityZoneMetroSign", kU);
  registerMesh(new THREE.Mesh(metroSignGeo.toGeometry(), metroSignMat), 0, true);

  // Shuttle stops: every ~500 m along the Circuit & ridge lanes (roof slab on 2 posts + bench)
  const shuttleGeo = makeGeoBuilder(true);
  const addShuttleStop = (p, nextP, offSide) => {
    const du = nextP.u - p.u, dv = nextP.v - p.v;
    const l = Math.hypot(du, dv) || 1;
    const nu = -dv / l, nv = du / l;
    const su = p.u + nu * offSide, sv = p.v + nv * offSide;
    if (keepD(su, sv) < 20) return;
    if (p.y - p.g > 2.0) return; // skip deep valley bridges
    const [sx, sz] = toXZ(su, sv);
    const sy = H(su, sv);
    const rot = dirToRotY(du, dv);
    const cs = Math.cos(rot), sn = Math.sin(rot);
    // Roof slab 5 x 2.2 m on 2 posts + bench
    shuttleGeo.addBox(sx, sy + 2.8, sz, 5.0, 0.22, 2.2, rot, [0.82, 0.81, 0.78]);
    shuttleGeo.addBox(sx - 2.1 * cs, sy + 1.4, sz + 2.1 * sn, 0.18, 2.8, 0.18, rot, [0.35, 0.37, 0.4]);
    shuttleGeo.addBox(sx + 2.1 * cs, sy + 1.4, sz - 2.1 * sn, 0.18, 2.8, 0.18, rot, [0.35, 0.37, 0.4]);
    shuttleGeo.addBox(sx, sy + 0.55, sz, 3.4, 0.45, 0.7, rot, [0.64, 0.49, 0.34]);
    land.markers.shuttles.push({ u: su, v: sv, r: Math.hypot(su, sv) });
  };
  {
    let acc = 0;
    for (let i = 0; i < circN; i++) {
      const p = circuitPts[i], q = circuitPts[(i + 1) % circN];
      acc += Math.hypot(q.u - p.u, q.v - p.v);
      if (acc >= 500 * S) { acc = 0; addShuttleStop(p, q, 6.8); }
    }
    for (const rl of ridgeLanes) {
      let racc = 200 * S;
      for (let i = 0; i < rl.pts.length - 1; i++) {
        const p = rl.pts[i], q = rl.pts[i + 1];
        racc += Math.hypot(q.u - p.u, q.v - p.v);
        if (racc >= 500 * S) { racc = 0; addShuttleStop(p, q, rl.width * 0.5 + 3.0); }
      }
    }
  }
  const shuttleMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.85, envMapIntensity: 0.3,
  }), "cityZoneShuttle", kU);
  registerMesh(new THREE.Mesh(shuttleGeo.toGeometry(), shuttleMat), 0, true);

  // Valley shafts (produce lift, water plant, maintenance hatch) + Air Vent Grilles (~200 m x 4 m)
  const infraGeo = makeGeoBuilder(true);
  for (const sh of land.markers.shafts) {
    const [sx, sz] = toXZ(sh.u, sh.v);
    const sy = H(sh.u, sh.v);
    const rot = dirToRotY(sh.u, sh.v);
    if (sh.kind === "produceLift") {
      infraGeo.addBox(sx, sy + 4.5, sz, 18, 11, 14, rot, [0.24, 0.26, 0.25]);
      addExcl(sh.u, sh.v, 22);
    } else if (sh.kind === "waterPlant") {
      infraGeo.addBox(sx, sy + 4.0, sz, 22, 10, 14, rot, [0.22, 0.25, 0.28]);
      addExcl(sh.u, sh.v, 24);
    } else {
      infraGeo.addBox(sx, sy + 1.8, sz, 10, 4.5, 10, rot, [0.25, 0.26, 0.24]);
      addExcl(sh.u, sh.v, 14);
    }
  }
  // Air vent grilles set into the face of each valley's lookout bank (~200 m long, 4 m tall)
  for (const vt of land.markers.vents) {
    const [vx, vz] = toXZ(vt.u, vt.v);
    const vy = H(vt.u, vt.v);
    const rot = dirToRotY(vt.u, vt.v);
    // Dark grille body + subtle louver ribs spanning ~200 m across the bank foot
    infraGeo.addBox(vx, vy + 2.0, vz, 3.0, 4.4, 200 * S, rot, [0.14, 0.15, 0.17]);
    for (let s = -90; s <= 90; s += 15) {
      const cs = Math.cos(rot), sn = Math.sin(rot);
      infraGeo.addBox(vx + s * S * sn, vy + 2.0, vz + s * S * cs, 3.8, 4.6, 1.2, rot, [0.26, 0.27, 0.29]);
    }
  }
  const infraMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.88, metalness: 0.2, envMapIntensity: 0.25,
  }), "cityZoneInfra", kU);
  registerMesh(new THREE.Mesh(infraGeo.toGeometry(), infraMat), 0, true);

  // 31 Rim Fin Checkpoint Gatehouses (skipping fin 0 = airlock)
  {
    const gateGeo = new THREE.BoxGeometry(8, 5.5, 12);
    const gateMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xd0cec8, roughness: 0.82, envMapIntensity: 0.3,
    }), "cityZoneGatehouse", kU);
    const gates = land.markers.fins.filter((f) => !f.isAirlock);
    const im = new THREE.InstancedMesh(gateGeo, gateMat, gates.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color(0xc8c6c0);
    for (let i = 0; i < gates.length; i++) {
      const f = gates[i];
      const rG = 2478 * S;
      const aRad = f.gameDeg * DEG;
      const u = Math.cos(aRad) * rG, v = Math.sin(aRad) * rG;
      const [gx, gz] = toXZ(u, v);
      dummy.position.set(gx, H(u, v) + 2.0, gz);
      dummy.rotation.set(0, dirToRotY(u, v), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, col);
    }
    im.instanceMatrix.needsUpdate = true;
    im.instanceColor.needsUpdate = true;
    registerMesh(im, 0, true);
  }

  // ============================================================================
  // 5. BUILDINGS (Plain Boxes in Polar-Contour Rows, Open Cross-Streets,
  //    Crisp Flank Cutoff, 3 Mid-Towers, Cheap Calm Night Window Shader)
  // ============================================================================
  const bldgBuckets = [[], [], [], []]; // 0: EAST sand, 1: SW terracotta, 2: NW grey-blue, 3: civic lavender-grey
  const paletteHex = [0xe2d2b5, 0xd8a88b, 0xc4d1dc, 0xc2b8cc];
  const nearExcl = (u, v, pad) => {
    for (let i = 0; i < markerExcl.length; i++) {
      const e = markerExcl[i];
      const d = Math.hypot(u - e.u, v - e.v);
      if (d * d < e.r2 + pad * pad + 2 * Math.sqrt(e.r2) * pad) return true;
    }
    for (let i = 0; i < plazas.length; i++) {
      const p = plazas[i];
      const lim = p.r + pad;
      if ((u - p.u) * (u - p.u) + (v - p.v) * (v - p.v) < lim * lim) return true;
    }
    // Exclusion within 30 m of any rim fin top
    const r = Math.hypot(u, v);
    if (r > R - 60 * S) {
      for (let k = 0; k < land.markers.fins.length; k++) {
        const f = land.markers.fins[k];
        const lim = 30 * S + pad;
        if ((u - f.u) * (u - f.u) + (v - f.v) * (v - f.v) < lim * lim) return true;
      }
    }
    return false;
  };

  // Helper: place a grounded box (all 4 corners validated inside allowed build zones)
  const tryAddBuilding = (u, v, bw, bd, floors, rotRadUV, forceBucket = -1, isLandmark = false) => {
    // Vary block length 0.7-1.3x to break up ring regularity from above
    const hw = bw * 0.5, hd = bd * 0.5;
    const cu = Math.cos(rotRadUV), su = Math.sin(rotRadUV);
    // All 4 corners + centre must stay in allowed buildable city zone & outside kept zone
    let yMin = Infinity, yMax = -Infinity;
    let stepHit = null;
    const zCenter = land.zone(u, v);
    if (!isLandmark && zCenter !== "dense" && zCenter !== "homes" && zCenter !== "villas" && zCenter !== "civic") return false;
    const corners = [
      [u, v],
      [u + cu * hw - su * hd, v + su * hw + cu * hd],
      [u - cu * hw - su * hd, v - su * hw + cu * hd],
      [u + cu * hw + su * hd, v + su * hw - cu * hd],
      [u - cu * hw + su * hd, v - su * hw - cu * hd],
    ];
    for (let c = 0; c < corners.length; c++) {
      const [pu, pv] = corners[c];
      if (keepD(pu, pv) < 12) return false;
      if (C.wellMargin(pu, pv) < 60) return false; // (Claude 12-08) open plaza ring round the Sky Well
      if (!isLandmark && (organicNet.nearStreet(pu, pv, 0.8) || organicNet.nearSquare(pu, pv, 0.8))) return false; // (Round 33)
      const zc = land.zone(pu, pv);
      if (!isLandmark && zc !== "dense" && zc !== "homes" && zc !== "villas" && zc !== "civic") return false;
      if (zc === "lip" || zc === "lake" || zc === "stream") return false;
      const hy = H(pu, pv);
      if (hy < yMin) yMin = hy;
      if (hy > yMax) yMax = hy;
      if (!isLandmark) {
        const st = land.terraceStep(pu, pv);
        if (st && (!stepHit || st.top < stepHit.top)) stepHit = st;
      }
    }
    const diag = Math.hypot(hw, hd);
    if (!isLandmark) {
      if (nearCarLane(u, v, diag + 4.0)) return false;
      if (nearTerraceInfra(u, v, diag + 4.0)) return false;
      if (nearExcl(u, v, diag + 2.0)) return false;
    }
    const bucket = forceBucket >= 0 ? forceBucket : (zCenter === "civic" ? 3 : land.ridgeIndex(u, v));
    const roofH = floors * 3.3;
    let yBot, yTop;
    if (stepHit) {
      // (Round 32) step building: base at the lower street, roof capped at the upper street (never blocks the view)
      yBot = Math.min(yMin, stepHit.bottom) - 2.0;
      yTop = Math.min(stepHit.top, Math.max(yBot + 7.5, yMax + 3.3));
    } else {
      yBot = yMin - 1.6; // grounded below lowest corner -> zero floating
      yTop = yMax + roofH;
    }
    const h = yTop - yBot;
    const [bx, bz] = toXZ(u, v);
    const rotY = dirToRotY(cu, su);
    const tint = 0.92 + rand() * 0.16;
    const priority = isLandmark ? 3 : (zCenter === "dense" || zCenter === "civic" ? 2 : zCenter === "homes" ? 1 : 0);
    bldgBuckets[bucket].push({ x: bx, y: yBot + h * 0.5, z: bz, sx: bw, sy: h, sz: bd, rotY, tint, priority });
    return true;
  };

  // Place the 3 MID-TOWER landmarks (~16 floors) beside each Circuit/ridge crossing
  for (let ri = 0; ri < 3; ri++) {
    const mt = land.markers.midTowers[ri];
    const aRad = Math.atan2(mt.v, mt.u);
    const tx = -Math.sin(aRad), ty = Math.cos(aRad);
    // Offset ~28 m off the road intersection, right next to the metro entrance
    const tu = mt.u + tx * 28 * S, tv = mt.v + ty * 28 * S;
    if (keepD(tu, tv) >= 14) {
      tryAddBuilding(tu, tv, 26, 22, 16, aRad, ri, true);
      // Slight crown setback box for unmistakable landmark silhouette
      const [bx, bz] = toXZ(tu, tv);
      const yBase = H(tu, tv) + 16 * 3.3;
      bldgBuckets[ri].push({
        x: bx, y: yBase + 4.5, z: bz, sx: 16, sy: 9.0, sz: 14,
        rotY: dirToRotY(Math.cos(aRad), Math.sin(aRad)), tint: 1.06, priority: 3,
      });
      addExcl(tu, tv, 24);
    }
  }

  // (Round 33) Organic hill-town lots oriented to their streets (replaces the polar rings & step bands)
  for (let qi = 0; qi < organicNet.squares.length; qi++) {
    const sq = organicNet.squares[qi];
    plazas.push({ u: sq.u, v: sq.v, r: sq.r });
  }
  const MAX_ORGANIC_BOXES = 3450;
  let placedBoxes = 0;
  for (let li = 0; li < organicNet.lots.length && placedBoxes < MAX_ORGANIC_BOXES; li++) {
    const lot = organicNet.lots[li];
    if (tryAddBuilding(lot.u, lot.v, lot.bw, lot.bd, lot.floors, lot.rotRadUV, lot.bucket)) placedBoxes++;
  }

  // Shared calm night-window shader material factory (1 per ridge tint + civic)
  const makeBldgMat = (hexColor, key) => {
    const m = farLayer(new THREE.MeshStandardMaterial({
      color: hexColor, roughness: 0.86, metalness: 0.04, envMapIntensity: 0.32,
    }), key, kU);
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uCityHour = cityU.uCityHour;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `
          #include <common>
          varying vec3 vBPos;
          varying vec3 vBSize;
          varying vec3 vBNorm;
          varying vec2 vBId;
        `)
        .replace("#include <begin_vertex>", `
          #include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 bS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
            vBPos = (position + 0.5) * bS;
            vBSize = bS;
            vBNorm = normal;
            vBId = instanceMatrix[3].xz;
          #else
            vBPos = position; vBSize = vec3(10.0); vBNorm = normal; vBId = vec2(0.0);
          #endif
        `);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `
          #include <common>
          uniform float uNight;
          uniform float uCityHour;
          varying vec3 vBPos;
          varying vec3 vBSize;
          varying vec3 vBNorm;
          varying vec2 vBId;
        `)
        .replace("#include <color_fragment>", `
          #include <color_fragment>
          float isWall = 1.0 - step(0.5, abs(vBNorm.y));
          float wx = abs(vBNorm.x) > 0.5 ? vBPos.z : vBPos.x;
          float wSpan = abs(vBNorm.x) > 0.5 ? vBSize.z : vBSize.x;
          float wy = vBPos.y;
          float inBand = step(2.6, wy) * step(wy, vBSize.y - 1.4) * step(1.1, wx) * step(wx, wSpan - 1.1);
          float fx = fract(wx / 3.6);
          float fy = fract(wy / 3.3);
          float pane = isWall * inBand * step(0.20, fx) * step(fx, 0.80) * step(0.30, fy) * step(fy, 0.78);
          diffuseColor.rgb *= mix(1.0, 0.80, pane * 0.65);
        `)
        .replace("#include <emissivemap_fragment>", `
          #include <emissivemap_fragment>
          if (uNight > 0.005) {
            float isWallE = 1.0 - step(0.5, abs(vBNorm.y));
            float wxE = abs(vBNorm.x) > 0.5 ? vBPos.z : vBPos.x;
            float wSpanE = abs(vBNorm.x) > 0.5 ? vBSize.z : vBSize.x;
            float wyE = vBPos.y;
            float inBandE = step(2.6, wyE) * step(wyE, vBSize.y - 1.4) * step(1.1, wxE) * step(wxE, wSpanE - 1.1);
            float fxE = fract(wxE / 3.6);
            float fyE = fract(wyE / 3.3);
            float paneE = isWallE * inBandE * step(0.20, fxE) * step(fxE, 0.80) * step(0.30, fyE) * step(fyE, 0.78);
            float fl = floor(wyE / 3.3);
            float by = floor(wxE / 3.6);
            float rnd = fract(sin(dot(vec2(fl * 13.7 + vBId.x * 0.13, by * 29.3 + vBId.y * 0.19), vec2(127.1, 311.7))) * 43758.5453);
            // Calm evening (~26% lit) dimming late at night (~13% lit after midnight)
            float litFrac = (uCityHour < 5.5) ? 0.13 : 0.26;
            float lit = step(1.0 - litFrac, rnd) * uNight;
            vec3 warm = mix(vec3(1.0, 0.76, 0.45), vec3(1.0, 0.90, 0.70), fract(rnd * 19.7));
            totalEmissiveRadiance += warm * lit * paneE * 0.78;
          }
        `);
    };
    return m;
  };

  // Build 4 InstancedMeshes sorted largest-first so far LOD is an instant O(1) .count swap
  const bldgMeshes = [];
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  let totalBldgNear = 0, totalBldgFar = 0;

  for (let bi = 0; bi < 4; bi++) {
    const arr = bldgBuckets[bi];
    // Sort: landmarks & dense/civic first, villas last (dropped beyond ~2.5 km)
    arr.sort((a, b) => b.priority - a.priority || (b.sx * b.sz * b.sy) - (a.sx * a.sz * a.sy));
    const nearCount = arr.length;
    const farCount = arr.filter((b) => b.priority >= 1).length;
    totalBldgNear += nearCount;
    totalBldgFar += farCount;

    const mat = makeBldgMat(paletteHex[bi], "cityZoneBldg" + bi);
    const im = new THREE.InstancedMesh(unitBox, mat, Math.max(1, nearCount));
    if (nearCount === 0) {
      im.count = 0;
      im.setColorAt(0, tmpCol.setHex(0xffffff));
    } else {
      for (let i = 0; i < nearCount; i++) {
        const b = arr[i];
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.sx, b.sy, b.sz);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        tmpCol.setRGB(b.tint, b.tint, b.tint);
        im.setColorAt(i, tmpCol);
      }
      im.count = nearCount;
    }
    im.instanceMatrix.needsUpdate = true;
    im.instanceColor.needsUpdate = true;
    registerMesh(im, 0, false);
    bldgMeshes.push({ im, nearCount, farCount });
  }

  // ============================================================================
  // 6. GROW TOWERS (10 slim glass towers 60-90 m at farm valley head, faint pink glow)
  // ============================================================================
  const growShellGeo = makeGeoBuilder(false);
  const growCoreGeo = makeGeoBuilder(false);
  {
    const growSeeds = [
      [0.25, -85], [0.27, 75], [0.29, -25], [0.31, -130], [0.32, 115],
      [0.34, 30], [0.35, -75], [0.36, 145], [0.38, -120], [0.39, 55],
    ];
    for (let i = 0; i < growSeeds.length; i++) {
      const [t0, dOff] = growSeeds[i];
      const r0 = t0 * R;
      const th0 = land.valleyAxisTh(1, t0) + ((dOff * S) / r0) * (180 / Math.PI);
      const [u0, v0] = land.toGameUV(r0, th0);
      const [u, v] = land.pushOutOfKept(u0, v0, 26);
      const g = H(u, v);
      const [gx, gz] = toXZ(u, v);
      const h = (62 + (i % 4) * 9 + rand() * 5);
      const rad = 8.5 + (i % 3) * 1.4;
      growShellGeo.addCylinder(gx, g - 2.0, g + h, gz, rad * 0.92, rad, 10);
      growCoreGeo.addCylinder(gx, g + 3.0, g + h - 3.0, gz, rad * 0.58, rad * 0.62, 8);
      addExcl(u, v, rad + 10);
    }
  }
  const growShellMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xaad8d0, roughness: 0.16, metalness: 0.22, transparent: true, opacity: 0.45, envMapIntensity: 0.9,
  }), "cityZoneGrowShell", kU);
  registerMesh(new THREE.Mesh(growShellGeo.toGeometry(), growShellMat), 1, false);

  const growCoreMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xd8a8c8, emissive: 0xd468b4, emissiveIntensity: 0.05, roughness: 0.6,
  }), "cityZoneGrowCore", kU);
  registerMesh(new THREE.Mesh(growCoreGeo.toGeometry(), growCoreMat), 0, false);

  // ============================================================================
  // 7. FOREST TREES (Cone on a Stick, Spatial Chunks within ~800 m, Cap <= 25k)
  // ============================================================================
  // Build merged cone-on-a-stick geometry (14 tris/tree) with vertex colours
  const treeGeo = (() => {
    const gb = makeGeoBuilder(true);
    // Trunk: 4-sided tapered stick (height 3.2 m)
    gb.addCylinder(0, 0, 3.4, 0, 0.25, 0.42, 4, [0.36, 0.26, 0.18]);
    // Foliage cone: 6-sided cone from y = 2.6 to 11.5
    const segs = 6, yBase = 2.6, yTip = 11.5, rad = 3.1;
    const tipI = gb.pushV(0, yTip, 0, 0, 1, 0, 0.5, 1, 0.30, 0.50, 0.25);
    const ringStart = tipI + 1;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      gb.pushV(ca * rad, yBase, -sa * rad, ca * 0.85, 0.45, -sa * 0.85, i / segs, 0, 0.20, 0.38, 0.17);
    }
    for (let i = 0; i < segs; i++) gb.addTri(ringStart + i, ringStart + i + 1, tipI);
    return gb.toGeometry();
  })();

  const nearFirebreak = (u, v) => {
    // No trees within 15 m of forest trails or streams
    const pad2 = (15 * S) * (15 * S);
    for (let li = 0; li < firebreakLines.length; li++) {
      const pts = firebreakLines[li];
      for (let i = 0; i < pts.length - 1; i++) {
        if (distToSegmentSq(u, v, pts[i].u, pts[i].v, pts[i + 1].u, pts[i + 1].v) < pad2) return true;
      }
    }
    for (let si = 0; si < land.streams.length; si++) {
      const s = land.streams[si];
      const r = Math.hypot(u, v);
      if (r < s.rSpring - 15 || r > s.rEnd + 18) continue;
      const [, th] = land.toPlanRT(u, v);
      const d = r * Math.abs(angd(th, land.valleyAxisTh(s.idx, r / R))) * DEG;
      if (d < 16 * S) return true;
    }
    return false;
  };

  // Spatial 4x4 grid of chunks across [-R, R]^2 for ~800 m distance culling
  const CHUNK_N = 4;
  const chunkBuckets = Array.from({ length: CHUNK_N * CHUNK_N }, () => []);
  const pushTree = (u, v, y, scale) => {
    const [x, z] = toXZ(u, v);
    const cx = clamp(Math.floor(((u + R) / (2 * R)) * CHUNK_N), 0, CHUNK_N - 1);
    const cy = clamp(Math.floor(((v + R) / (2 * R)) * CHUNK_N), 0, CHUNK_N - 1);
    chunkBuckets[cy * CHUNK_N + cx].push({ x, y, z, s: scale, rot: rand() * Math.PI * 2, tint: 0.78 + rand() * 0.42 });
  };

  // Include Arrival Boulevard median trees
  for (const mt of medianTrees) {
    pushTree(mt.u, mt.v, mt.y - 0.2, 0.72 + rand() * 0.22);
  }

  // Deterministic seeded tree sampling (dense in forest, scattered in park/flank, NEVER in farms/lip/water)
  const MAX_TREES = 24000; // (trees also keep off the Sky Well plaza ring, below)
  // (Claude 12-08) round 33 street + square trees
  for (const st of organicNet.trees) pushTree(st.u, st.v, st.y - 0.2, st.scale);
  let treeCount = medianTrees.length + organicNet.trees.length;
  const cellForest = 16.5 * S;
  for (let u0 = -R + 30 * S; u0 < R - 30 * S && treeCount < MAX_TREES; u0 += cellForest) {
    for (let v0 = -R + 30 * S; v0 < R - 30 * S && treeCount < MAX_TREES; v0 += cellForest) {
      const u = u0 + (rand() - 0.5) * cellForest * 0.85;
      const v = v0 + (rand() - 0.5) * cellForest * 0.85;
      const r = Math.hypot(u, v);
      if (r < 620 * S || r > 2435 * S) continue;
      if (keepD(u, v) < 16) continue;
      if (C.wellMargin(u, v) < 45) continue; // (Claude 12-08) Sky Well plaza ring
      const z = land.zone(u, v);
      if (z !== "forest" && z !== "park" && z !== "flank") continue;
      // Density by zone: dense forest (~82%), scattered park (~22%), light flank (~14%)
      const prob = z === "forest" ? 0.82 : z === "park" ? 0.22 : 0.14;
      if (rand() > prob) continue;
      if (nearFirebreak(u, v)) continue;
      if (nearCarLane(u, v, 10 * S)) continue;
      if (nearExcl(u, v, 8 * S)) continue;
      const y = H(u, v);
      pushTree(u, v, y - 0.35, (0.85 + rand() * 0.65) * (z === "forest" ? 1.1 : 0.88));
      treeCount++;
    }
  }

  const treeMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.92, envMapIntensity: 0.22,
  }), "cityZoneTree", kU);

  const treeChunks = [];
  for (let ci = 0; ci < chunkBuckets.length; ci++) {
    const arr = chunkBuckets[ci];
    if (!arr.length) continue;
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < arr.length; i++) { cx += arr[i].x; cy += arr[i].y; cz += arr[i].z; }
    cx /= arr.length; cy /= arr.length; cz /= arr.length;
    let rad = 0;
    for (let i = 0; i < arr.length; i++) {
      const d = Math.hypot(arr[i].x - cx, arr[i].y - cy, arr[i].z - cz);
      if (d > rad) rad = d;
    }
    const im = new THREE.InstancedMesh(treeGeo, treeMat, arr.length);
    for (let i = 0; i < arr.length; i++) {
      const tr = arr[i];
      dummy.position.set(tr.x, tr.y, tr.z);
      dummy.rotation.set(0, tr.rot, 0);
      dummy.scale.set(tr.s, tr.s * (0.9 + (i % 5) * 0.05), tr.s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      tmpCol.setRGB(tr.tint, tr.tint, tr.tint);
      im.setColorAt(i, tmpCol);
    }
    im.instanceMatrix.needsUpdate = true;
    im.instanceColor.needsUpdate = true;
    add(im, 0);
    treeChunks.push({ im, cx, cy, cz, cullR: 800 * S + rad });
  }

  // ============================================================================
  // 8. CALM NIGHT LAMPS (Every ~35 m along Car Lanes) & EDGE WALK BOLLARDS
  // ============================================================================
  const lampList = [];
  const sampleLaneLamps = (pts, hw, closed) => {
    const n = pts.length, segs = closed ? n : n - 1;
    let acc = 0, side = 1;
    for (let i = 0; i < segs; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const d = Math.hypot(q.u - p.u, q.v - p.v);
      acc += d;
      if (acc >= 35 * S) {
        acc = 0;
        const l = d || 1;
        const nu = -(q.v - p.v) / l, nv = (q.u - p.u) / l;
        const off = (hw + 1.1) * side;
        side *= -1;
        const [lx, lz] = toXZ(p.u + nu * off, p.v + nv * off);
        lampList.push({ x: lx, y: p.y, z: lz });
      }
    }
  };
  sampleLaneLamps(circuitPts, 4.0, true);
  for (const rl of ridgeLanes) sampleLaneLamps(rl.pts, rl.width * 0.5, false);
  // (Claude 12-08) round 33 street + square lamps (calm warm heads, same instanced meshes)
  for (const lp of organicNet.lamps) { const [lx, lz] = toXZ(lp.u, lp.v); lampList.push({ x: lx, y: lp.y, z: lz }); }

  const postGeo = new THREE.CylinderGeometry(0.11, 0.14, 5.2, 5);
  const postMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x3a3d42, roughness: 0.75, metalness: 0.4,
  }), "cityZoneLampPost", kU);
  const headGeo = new THREE.BoxGeometry(0.65, 0.35, 0.65);
  const headMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffe4b8, emissive: 0xffc87a, emissiveIntensity: 0.1, roughness: 0.3,
  }), "cityZoneLampHead", kU);

  const lampPostIM = new THREE.InstancedMesh(postGeo, postMat, Math.max(1, lampList.length));
  const lampHeadIM = new THREE.InstancedMesh(headGeo, headMat, Math.max(1, lampList.length));
  const postCol = new THREE.Color(0x55585e);
  const headCol = new THREE.Color(0xffe0aa);
  for (let i = 0; i < lampList.length; i++) {
    const lp = lampList[i];
    dummy.position.set(lp.x, lp.y + 2.4, lp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPostIM.setMatrixAt(i, dummy.matrix);
    lampPostIM.setColorAt(i, postCol);

    dummy.position.set(lp.x, lp.y + 5.1, lp.z);
    dummy.updateMatrix();
    lampHeadIM.setMatrixAt(i, dummy.matrix);
    lampHeadIM.setColorAt(i, headCol);
  }
  lampPostIM.instanceMatrix.needsUpdate = true;
  lampPostIM.instanceColor.needsUpdate = true;
  lampHeadIM.instanceMatrix.needsUpdate = true;
  lampHeadIM.instanceColor.needsUpdate = true;
  registerMesh(lampPostIM, 0, true);
  registerMesh(lampHeadIM, 0, false); // calm warm lamp dots stay visible far

  // Edge walk bollards (low warm lights along ridge flanks)
  const bollardGeo = new THREE.CylinderGeometry(0.16, 0.18, 1.0, 5);
  const bollardCapGeo = new THREE.BoxGeometry(0.32, 0.22, 0.32);
  const bollardCapMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffe0b0, emissive: 0xffbc68, emissiveIntensity: 0.05, roughness: 0.35,
  }), "cityZoneBollardCap", kU);

  const bPostIM = new THREE.InstancedMesh(bollardGeo, postMat, Math.max(1, edgeWalkBollards.length));
  const bCapIM = new THREE.InstancedMesh(bollardCapGeo, bollardCapMat, Math.max(1, edgeWalkBollards.length));
  for (let i = 0; i < edgeWalkBollards.length; i++) {
    const bp = edgeWalkBollards[i];
    const [bx, bz] = toXZ(bp.u, bp.v);
    dummy.position.set(bx, bp.y + 0.45, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bPostIM.setMatrixAt(i, dummy.matrix);
    bPostIM.setColorAt(i, postCol);

    dummy.position.set(bx, bp.y + 1.02, bz);
    dummy.updateMatrix();
    bCapIM.setMatrixAt(i, dummy.matrix);
    bCapIM.setColorAt(i, headCol);
  }
  bPostIM.instanceMatrix.needsUpdate = true;
  bPostIM.instanceColor.needsUpdate = true;
  bCapIM.instanceMatrix.needsUpdate = true;
  bCapIM.instanceColor.needsUpdate = true;
  registerMesh(bPostIM, 0, true);
  registerMesh(bCapIM, 0, true);

  // ============================================================================
  // 9. BUILD-TIME DIAGNOSTICS & ZERO-ALLOCATION PER-FRAME UPDATE
  // ============================================================================
  const maxLaneInterior = Math.max(
    circGrade.maxG,
    ...ridgeLanes.map((l) => l.grades.maxG),
    ...spurs.map((s) => s.grades.maxG)
  );
  const maxLaneLast300 = Math.max(...ridgeLanes.map((l) => l.grades.maxEndG));
  const stats = {
    buildingsNear: totalBldgNear,
    buildingsFar: totalBldgFar,
    trees: treeCount,
    treeChunks: treeChunks.length,
    lamps: lampList.length,
    bollards: edgeWalkBollards.length,
    maxLaneInteriorPct: +(maxLaneInterior * 100).toFixed(2),
    maxLaneLast300Pct: +(maxLaneLast300 * 100).toFixed(2),
    lakeLevels: land.lakes.map((l) => +l.level.toFixed(1)),
  };
  console.log("[33z-zones] built:", stats);

  let lastFar = null;
  let lastBldgFar = null;

  return {
    stats,
    update(t, nightK, sunDir, camX, camY, camZ, isFar) {
      // Calm night emissives (zero lights added, no allocations)
      headMat.emissiveIntensity = 0.08 + nightK * 1.45;
      bollardCapMat.emissiveIntensity = 0.04 + nightK * 1.1;
      growCoreMat.emissiveIntensity = 0.04 + nightK * 0.55;
      metroSignMat.emissiveIntensity = 0.18 + nightK * 1.15;

      // Far / near toggle for fine details
      if (isFar !== lastFar) {
        lastFar = isFar;
        for (let i = 0; i < nearOnly.length; i++) nearOnly[i].visible = !isFar;
      }

      // Building LOD: drop smallest boxes (villas) beyond ~2.5 km from city centre or when far
      const camR = Math.hypot(camX, camZ);
      const bldgFar = isFar || camR > R + 1200;
      if (bldgFar !== lastBldgFar) {
        lastBldgFar = bldgFar;
        for (let i = 0; i < bldgMeshes.length; i++) {
          bldgMeshes[i].im.count = bldgFar ? bldgMeshes[i].farCount : bldgMeshes[i].nearCount;
        }
      }

      // Forest tree spatial chunks: visible only within ~800 m of camera (0 draw calls when far)
      for (let i = 0; i < treeChunks.length; i++) {
        const ch = treeChunks[i];
        if (isFar) {
          ch.im.visible = false;
        } else {
          const dx = camX - ch.cx, dy = camY - ch.cy, dz = camZ - ch.cz;
          ch.im.visible = (dx * dx + dy * dy + dz * dz) <= ch.cullR * ch.cullR;
        }
      }
    },
  };
}
