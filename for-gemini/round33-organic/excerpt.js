// ===== 33z-zones.js lines 268-330 (ridge lanes + start of the terrace contour streets (the trunks you grow from)) =====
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

// ===== 33z-zones.js lines 470-500 (nearCarLane (lane exclusion)) =====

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

// ===== 33z-zones.js lines 600-700 (lakes: water planes, the stone dams (make them earth dams), cascades) =====
    }
    for (let it = 0; it < nt; it++) {
      for (let id = 0; id < nd; id++) {
        const a = grid[it][id], b0 = grid[it][id + 1], c = grid[it + 1][id + 1], d = grid[it + 1][id];
        const ux = b0.x - a.x, uz = b0.z - a.z, vx = c.x - a.x, vz = c.z - a.z;
        if (ux * vz - uz * vx < 0) lakeGeo.addQuad(a.idx, b0.idx, c.idx, d.idx);
        else lakeGeo.addQuad(a.idx, d.idx, c.idx, b0.idx);
      }
    }

    // Stone Dam across the lower end of each basin (crest = level + 2 m, walkway on top)
    const damT = b.damT;
    const rDam = damT * R;
    const acDam = land.valleyAxisTh(2, damT);
    const wDam = (80 * S + 430 * S * damT) * land.VAL[2][3];
    const maxAngDam = ((wDam * 1.25) / Math.max(1, rDam)) * (180 / Math.PI);
    const nSeg = 48;
    const damCol = [0.56, 0.55, 0.52];
    const walkCol = [0.74, 0.72, 0.68];
    const nextLvl = bi < 2 ? land.lakes[bi + 1].level : b.level - 6.0;

    for (let k = 0; k < nSeg; k++) {
      const f0 = (k / nSeg) * 2 - 1, f1 = ((k + 1) / nSeg) * 2 - 1;
      const fm = (f0 + f1) * 0.5;
      const th0 = acDam + f0 * maxAngDam, th1 = acDam + f1 * maxAngDam, thm = acDam + fm * maxAngDam;
      const [u0, v0] = land.toGameUV(rDam, th0);
      const [u1, v1] = land.toGameUV(rDam, th1);
      const [um, vm] = land.toGameUV(rDam, thm);
      const gm = H(um, vm);
      if (gm > b.crest + 2.5) continue; // well inside solid valley walls

      const [x0, z0] = toXZ(u0, v0), [x1, z1] = toXZ(u1, v1);
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      const segLen = Math.hypot(x1 - x0, z1 - z0) + 1.2;
      const rot = Math.atan2(-(z1 - z0), x1 - x0);
      const [outX, outZ] = toXZ(um / (rDam || 1), vm / (rDam || 1));

      if (bi < 2) {
        // Tall stepped gravity stone dam (~32-36 m) with 12 m walkway on top
        const floorY = Math.min(gm, nextLvl - 4.0) - 4.0;
        const damH = Math.max(4.0, b.crest - floorY);
        // Core dam wall
        damGeo.addBox(mx, floorY + damH * 0.5, mz, segLen, damH, 14.0, rot, damCol);
        // Sloped downstream buttress steps
        const steps = 4;
        for (let st = 0; st < steps; st++) {
          const frac = (st + 1) / steps;
          const stepH = damH * (1 - frac * 0.78);
          const off = 7.0 + frac * damH * 0.55;
          damGeo.addBox(mx + outX * off, floorY + stepH * 0.5, mz + outZ * off, segLen, stepH, damH * 0.24, rot, damCol);
        }
        // Top walkway slab + low stone parapets
        damGeo.addBox(mx, b.crest + 0.15, mz, segLen, 0.5, 11.5, rot, walkCol);
        damGeo.addBox(mx - outX * 5.2, b.crest + 0.85, mz - outZ * 5.2, segLen, 1.0, 0.8, rot, damCol);
        damGeo.addBox(mx + outX * 5.2, b.crest + 0.85, mz + outZ * 5.2, segLen, 1.0, 0.8, rot, damCol);

        // Stepped Cascade down the central ~140 m of each inner dam face
        const dCenter = Math.abs(fm) * wDam * 1.25;
        if (dCenter < 72 * S) {
          const spillTop = b.level - 0.1;
          const spillBot = nextLvl + 0.1;
          const dropH = Math.max(4, spillTop - spillBot);
          const cardLen = Math.hypot(dropH, dropH * 0.58);
          const cTopX = mx + outX * 6.5, cTopZ = mz + outZ * 6.5;
          const cBotX = mx + outX * (7.5 + dropH * 0.58), cBotZ = mz + outZ * (7.5 + dropH * 0.58);
          const tx = (x1 - x0) / (segLen - 1.2 || 1), tz = (z1 - z0) / (segLen - 1.2 || 1);
          const hs = segLen * 0.52;
          // Outward sloped normal
          const nx = outX * 0.85, ny = 0.52, nz = outZ * 0.85;
          const v0i = cascadeGeo.pushV(cTopX - tx * hs, spillTop, cTopZ - tz * hs, nx, ny, nz, 0, 0);
          const v1i = cascadeGeo.pushV(cTopX + tx * hs, spillTop, cTopZ + tz * hs, nx, ny, nz, 1, 0);
          const v2i = cascadeGeo.pushV(cBotX + tx * hs, spillBot, cBotZ + tz * hs, nx, ny, nz, 1, cardLen * 0.08);
          const v3i = cascadeGeo.pushV(cBotX - tx * hs, spillBot, cBotZ - tz * hs, nx, ny, nz, 0, cardLen * 0.08);
          cascadeGeo.addQuad(v0i, v1i, v2i, v3i);
          cascadeGeo.addQuad(v0i, v3i, v2i, v1i);
          // Crest & plunge-pool white foam strips
          foamGeo.addBox(cTopX, spillTop + 0.15, cTopZ, segLen, 0.45, 3.2, rot);
          foamGeo.addBox(cBotX + outX * 2.5, spillBot + 0.12, cBotZ + outZ * 2.5, segLen, 0.35, 6.5, rot);
        }
      } else {
        // Infinity Lake rock dam low stone wall + walkway to level + 2 m
        const wallTop = Math.max(gm + 1.1, b.crest);
        const wallBot = gm - 3.5;
        const wallH = Math.max(2.5, wallTop - wallBot);
        damGeo.addBox(mx, wallBot + wallH * 0.5, mz, segLen, wallH, 7.5, rot, damCol);
        damGeo.addBox(mx, wallTop + 0.1, mz, segLen, 0.4, 6.2, rot, walkCol);
      }
    }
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

// ===== 33z-zones.js lines 1510-1700 (buildings: nearExcl, tryAddBuilding, mid-towers, the step-band loop and the polar-contour RINGS you replace) =====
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
    if (!isLandmark) {
      const lenScale = 0.7 + rand() * 0.6;
      if (bw >= bd) bw *= lenScale; else bd *= lenScale;
    }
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

  // (Round 32) Monaco/Genoa step-building bands lining all 3 terrace steps inside city ridges
  for (let si = 0; si < land.STEPS.length; si++) {
    const c = land.STEPS[si][0];
    for (const dt of [-0.004, 0.004]) {
      const rStep = (c + dt) * R;
      const circum = 2 * Math.PI * rStep;
      const nArc = Math.max(40, Math.floor(circum / (36 * S)));
      const da = (Math.PI * 2) / nArc;
      const aOff = rand() * da;
      for (let k = 0; k < nArc; k++) {
        const a = aOff + k * da + (rand() - 0.5) * da * 0.18;
        const rr = rStep + (rand() - 0.5) * 4 * S;
        const u = Math.cos(a) * rr, v = Math.sin(a) * rr;
        const z = land.zone(u, v);
        if (z !== "homes" && z !== "villas") continue;
        tryAddBuilding(u, v, 16 + rand() * 6, 22 + rand() * 8, 3, a);
      }
    }
  }

  // Polar-contour rings: boxes sit along the contour & ridge lane with ~12 m open cross-streets
  let rBand = 670 * S;
  while (rBand < 2410 * S) {
    const t = rBand / R;
    // Zone-adaptive ring depth + open cross-street gap (12-16 m)
    const bandDepth = t < 0.48 ? 64 * S : t < 0.8 ? 46 * S : 30 * S;
    const crossStreet = t < 0.48 ? 14 * S : t < 0.8 ? 13 * S : 18 * S;
    const rMid = rBand + bandDepth * 0.5;
    const circum = 2 * Math.PI * rMid;
    const arcPitch = t < 0.48 ? 72 * S : t < 0.8 ? 50 * S : 44 * S;
    const nArc = Math.max(24, Math.floor(circum / arcPitch));
    const da = (Math.PI * 2) / nArc;
    const aOff = rand() * da;

    for (let k = 0; k < nArc; k++) {
      const a = aOff + k * da + (rand() - 0.5) * da * 0.18;
      const rSeg = rMid + (rand() - 0.5) * 11 * S; // radial jitter per arc segment to break up ring regularity
      const u = Math.cos(a) * rSeg, v = Math.sin(a) * rSeg;
      if (keepD(u, v) < 16) continue;
      const z = land.zone(u, v);
      if (z !== "dense" && z !== "homes" && z !== "villas" && z !== "civic") continue;

      if (z === "dense") {
        // 6-10 floors, Parisian-style ~60-84 m perimeter blocks (split into 2 wings round a small court)
        const f1 = 6 + Math.floor(rand() * 5);
        const f2 = 6 + Math.floor(rand() * 5);
        const wTot = (56 + rand() * 24) * S;
        const dWing = (18 + rand() * 8) * S;
        const ca = Math.cos(a), sa = Math.sin(a);
        tryAddBuilding(u - ca * 16 * S, v - sa * 16 * S, dWing, wTot * 0.92, f1, a);
        tryAddBuilding(u + ca * 16 * S, v + sa * 16 * S, dWing, wTot * 0.86, f2, a);
      } else if (z === "civic") {
        // 3-6 floors, big low campus buildings round open courtyards
        const fl = 3 + Math.floor(rand() * 4);
        const bw = (32 + rand() * 22) * S;
        const bd = (46 + rand() * 32) * S;
        tryAddBuilding(u, v, bw, bd, fl, a, 3);
      } else if (z === "homes") {
        // 4-6 floors, mid-ridge residential blocks with ~12 m streets
        const fl = 4 + Math.floor(rand() * 3);
        const bw = (22 + rand() * 14) * S;
        const bd = (28 + rand() * 16) * S;
        const ju = (rand() - 0.5) * 4 * S, jv = (rand() - 0.5) * 4 * S;
        tryAddBuilding(u + ju, v + jv, bw, bd, fl, a);
      } else if (z === "villas") {
        // 2-3 floors, wider gaps & gardens between
        if (rand() < 0.24) continue; // garden openings
        const fl = 2 + Math.floor(rand() * 2);
        const bw = (15 + rand() * 9) * S;
        const bd = (16 + rand() * 11) * S;
        const ju = (rand() - 0.5) * 8 * S, jv = (rand() - 0.5) * 8 * S;
        tryAddBuilding(u + ju, v + jv, bw, bd, fl, a + (rand() - 0.5) * 0.16);
      }
    }
    rBand += bandDepth + crossStreet;
  }

  // Shared calm night-window shader material factory (1 per ridge tint + civic)
  const makeBldgMat = (hexColor, key) => {
    const m = farLayer(new THREE.MeshStandardMaterial({
      color: hexColor, roughness: 0.86, metalness: 0.04, envMapIntensity: 0.32,

// ===== 33l-land.js lines 560-620 (land API returned by makeLand (zone, height, valley, ridgeIndex, toGameUV, ...)) =====
      [1600, 0, -111.44, "homes"],
      [2200, 300, -267.40, "villas"],
      [-1500, -200, -152.05, "lake"],
      [-2300, 40, -296.88, "lake"],
      [-2000, 600, -253.31, "park"],
      [200, 1700, -195.13, "forest"],
      [150, 2300, -300.72, "forest"],
      [-400, -1700, -180.24, "farms"],
      [500, -2200, -293.62, "farms"],
      [1200, -1200, -137.00, "homes"],
      [-1600, -1600, -279.23, "villas"],
      [-2480, 0, -317.20, "lip"],
      [0, 2490, -318.62, "lip"],
      [1500, 1400, -225.54, "villas"],
      [2490, 0, -318.62, null],
      [1000, 0, -44.06, null],
    ];
    let ok = true;
    for (let i = 0; i < TESTS.length; i++) {
      const [u, v, expH, expZ] = TESTS[i];
      const gotH = rawHeight(u, v);
      const gotZ = rawZone(u, v);
      if (Math.abs(gotH - expH) > 0.05 || (expZ !== null && gotZ !== expZ)) {
        console.warn(`[33l-land] selfTest FAIL #${i} (${u},${v}): got h=${gotH.toFixed(2)} z=${gotZ}, expected h=${expH} z=${expZ}`);
        ok = false;
      }
    }
    return ok;
  };

  return {
    R,
    S,
    VAL,
    STEPS,
    ridges: RIDGES,
    valleys,
    circuitR,
    lakes,
    lakeHalfWidth,
    lakeUV,
    lakeAt,
    lakeAtUV: (u, v, margin = 0) => { const [r, th] = toPlanRT(u, v); return lakeAt(r, th, margin); },
    streams,
    markers,
    rawHeight,
    rawZone,
    height,
    terraceStep,
    zone,
    valley,
    ridgeIndex,
    ridgeCompassAt,
    valleyAxisTh,
    toPlanRT,
    toGameUV,
    pushOutOfKept,
    bakeStreams,
    streamCarve,
    selfTest,
  };