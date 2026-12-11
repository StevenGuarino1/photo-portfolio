  // ======================================================================
  // Stanford Torus Orbital Habitat — Module D: District 1 "The Hanging Terraces"
  //
  // Spans 22.5 deg .. 67.5 deg (center 45 deg, 1,728 m long x 640 m wide, x in [0..1728 m]):
  //   - Seamless stitch at x = 0 (22.5 deg) to Meridian Core & x = 1728 (67.5 deg) to Agri-Terraces
  //   - Wraps Spoke 1's 380 m Glass Central Elevator Spire Roundabout at 30 deg (x = 288 m)
  //   - UNIQUE SPATIAL IDENTITY (Amalfi Coast x Singapore Parkroyal x Chongqing Canyon):
  //       * Lush terraced valley floor carved by the Cascade Botanical Stream + 3 Turquoise Pools
  //         + 5 Arched Stone/Oak Footbridges + Cascade Village Square
  //       * Multi-level driving roads:
  //           1) Cascade Canyon S-Drive (0 -> +8.5 m, 2 sculpted arched Canyon Bridges!)
  //           2) North Cliff Arch-Tunnel Cornice (+24 m, 5.5% switchback climb, drives THROUGH
  //              2 illuminated Vaulted Building-Arch Tunnels + P2 Sky-Cliff Overlook!)
  //           3) South Amalfi Hairpin Switchback & Hillside Village Drive (+22 m + P3 Lot!)
  //           4) Dedicated Light-Electric Tramway along the shaded stream boardwalk + 3 stops
  //       * 6 Bespoke 138-185 m Terraced Hanging-Garden Towers + 3 Diagonal Sky-Arches (+78 m,
  //         +118 m Sky-Waterfall Arch pouring water into the lagoon + H6 Pad, +152 m Sky-Canopy Arch!)
  //       * Dense zero-wasted-space urban fabric: 44 stepped terracotta/sandstone/cedar hillside
  //         blocks, cliffside villas, 36 parked electric carts (P1-P3), 2 docked flyers (H5-H6)
  //         & 140 strolling residents. Reuses ONLY ctx.mats.* (0 new shaders!).
  // ======================================================================

  function TORUS_BUILD_TERRACES(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      angDist, roadProfile, deckElev, posAt,
      makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats, cypressGeo, shrubGeo,
    } = ctx;

    const { trees, greenRoofs, windows, lamps, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    // Local coordinate bridge for District 1 (center 45 deg, x in [0..1728 m])
    const TH_C = 45 * DEG;
    const xToTh = (x) => TH_C + (x - 864) / Rm;
    const thToX = (th) => 864 + angDist(th, TH_C) * Rm;

    // Warmer Mediterranean-Amalfi terracotta, ochre, travertine & lush foliage palette!
    const palTerra = [0xdfb898, 0xe4ceb6, 0xd8c3a8, 0xcfa987, 0xe8dac6, 0xd3be9e];
    const palWall  = [0xe0cbb4, 0xd9c2a6, 0xe5d6c2, 0xd4c1aa];
    const palAwning = [0x9e5d44, 0x5c7352, 0xc9b492, 0x8f6b4e, 0x4b6370];
    const palTree  = [0x4c7a40, 0x5d8b4a, 0x3f6b3a, 0x6a944e, 0x537f44];
    const palFlower = [0xc9654a, 0x9b7aa6, 0xd9aa52, 0x6b9454];
    const palTops  = [0xd6cfc2, 0x4b6478, 0x8f5b48, 0x526b5c, 0xc49c68, 0x3b4452, 0x9c8e7c];
    const palPants = [0x2a313b, 0x3f464e, 0x4c443c, 0x2f3b46];

    // ====================================================================
    // 0. SPLINE, RIBBON & CURVED STRIP HELPERS (Zero Chord Sag, +Y Normals)
    // ====================================================================
    function sampleCatmull(pts, stepsPerSeg = 14) {
      const n = pts.length, out = [];
      const get = (i) => pts[Math.max(0, Math.min(n - 1, i))];
      for (let i = 0; i < n - 1; i++) {
        const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
        for (let k = 0; k < stepsPerSeg; k++) {
          const t = k / stepsPerSeg, t2 = t * t, t3 = t2 * t;
          const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          const z = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          const hRaw = 0.5 * ((2 * p1[2]) + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3);
          const h = Math.max(Math.min(p1[2], p2[2]), Math.min(Math.max(p1[2], p2[2]), hRaw));
          out.push([x, z, h]);
        }
      }
      out.push(pts[n - 1].slice());
      return out;
    }

    const roadGeos = [], tramGeos = [], walkGeos = [], stoneTrimGeos = [], bronzeRailGeos = [], streamGeos = [];
    const viaductPiers = [], walkSegs = [];

    function pushRibbon(samples, halfW, targetArr, uvRep = 20, hOff = 0) {
      const n = samples.length, verts = [], uvs = [], idx = [], vTmp = new THREE.Vector3();
      let acc = 0;
      for (let i = 0; i < n; i++) {
        const prev = samples[Math.max(0, i - 1)], curr = samples[i], next = samples[Math.min(n - 1, i + 1)];
        if (i > 0) acc += Math.hypot(curr[0] - prev[0], curr[1] - prev[1], curr[2] - prev[2]);
        const tx = next[0] - prev[0], tz = next[1] - prev[1], len = Math.hypot(tx, tz) || 1;
        const nx = -tz / len, nz = tx / len;
        const h = curr[2] + hOff;
        posAt(xToTh(curr[0] - nx * halfW), curr[1] - nz * halfW, h, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(curr[0] + nx * halfW), curr[1] + nz * halfW, h, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        uvs.push(0, acc / uvRep, 1, acc / uvRep);
      }
      for (let i = 0; i < n - 1; i++) { const a = i * 2, b = a + 1, d = a + 2, e = a + 3; idx.push(a, b, e, a, e, d); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      targetArr.push(cleanGeo(g));
    }

    function pushBridgeBox(samples, halfW, thick = 1.45, addRails = true, targetSoffit = stoneTrimGeos) {
      const n = samples.length, vTmp = new THREE.Vector3(), verts = [], uvs = [], idx = [];
      for (let i = 0; i < n; i++) {
        const prev = samples[Math.max(0, i - 1)], curr = samples[i], next = samples[Math.min(n - 1, i + 1)];
        const tx = next[0] - prev[0], tz = next[1] - prev[1], len = Math.hypot(tx, tz) || 1;
        const nx = -tz / len, nz = tx / len, w = halfW + 0.65;
        const hT = curr[2] - 0.04, hB = curr[2] - thick;
        posAt(xToTh(curr[0] - nx * w), curr[1] - nz * w, hT, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(curr[0] + nx * w), curr[1] + nz * w, hT, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(curr[0] + nx * w), curr[1] + nz * w, hB, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(curr[0] - nx * w), curr[1] - nz * w, hB, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        for (let k = 0; k < 4; k++) uvs.push(k * 0.25, i * 0.2);
      }
      for (let i = 0; i < n - 1; i++) {
        const a = i * 4, b = (i + 1) * 4;
        idx.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
        idx.push(a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
        idx.push(a + 3, a + 0, b + 0, a + 3, b + 0, b + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      targetSoffit.push(cleanGeo(g));

      if (addRails) {
        for (const sgn of [-1, 1]) {
          // Separate front & back faces with distinct vertices so normals NEVER cancel to (0,0,0)!
          for (const faceDir of [1, -1]) {
            const rV = [], rU = [], rI = [];
            for (let i = 0; i < n; i++) {
              const prev = samples[Math.max(0, i - 1)], curr = samples[i], next = samples[Math.min(n - 1, i + 1)];
              const tx = next[0] - prev[0], tz = next[1] - prev[1], len = Math.hypot(tx, tz) || 1;
              const nx = -tz / len, nz = tx / len, ro = sgn * (halfW + 0.42) + faceDir * 0.12;
              posAt(xToTh(curr[0] + nx * ro), curr[1] + nz * ro, curr[2] + 0.05, vTmp); rV.push(vTmp.x, vTmp.y, vTmp.z);
              posAt(xToTh(curr[0] + nx * ro), curr[1] + nz * ro, curr[2] + 1.05, vTmp); rV.push(vTmp.x, vTmp.y, vTmp.z);
              rU.push(0, i * 0.2, 1, i * 0.2);
            }
            for (let i = 0; i < n - 1; i++) {
              const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
              if (faceDir > 0) rI.push(a, b, e, a, e, d);
              else rI.push(a, e, b, a, d, e);
            }
            const rg = new THREE.BufferGeometry();
            rg.setAttribute("position", new THREE.Float32BufferAttribute(rV, 3));
            rg.setAttribute("uv", new THREE.Float32BufferAttribute(rU, 2));
            rg.setIndex(rI); rg.computeVertexNormals();
            bronzeRailGeos.push(cleanGeo(rg));
          }
        }
      }
    }

    function addRoad(pts, halfW, opts = {}) {
      const samples = sampleCatmull(pts, opts.steps || 14);
      pushRibbon(samples, halfW, roadGeos, opts.uvRep || 20, 0);
      if (!opts.elevated) pushRibbon(samples, halfW + 0.85, stoneTrimGeos, 12, -0.04);
      if (opts.elevated) {
        pushBridgeBox(samples, halfW, opts.thick || 1.45, opts.rails !== false);
        let acc = 0, sp = opts.pierSpacing || 36;
        for (let i = 1; i < samples.length - 1; i++) {
          const a = samples[i - 1], b = samples[i];
          acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (acc >= sp) {
            acc = 0;
            const groundH = deckElev(b[1], "residential");
            if (b[2] - groundH > 2.2) viaductPiers.push({ x: b[0], z: b[1], hBot: groundH, hTop: b[2] - 0.9, w: halfW * 1.65 });
          }
        }
      }
      const stride = Math.max(1, Math.floor(samples.length / 40));
      for (let i = 0; i < samples.length - 1; i += stride) {
        const j = Math.min(samples.length - 1, i + stride);
        walkSegs.push({ x0: samples[i][0], z0: samples[i][1], h0: samples[i][2], x1: samples[j][0], z1: samples[j][1], h1: samples[j][2], halfW: halfW + 2.0 });
      }
      return samples;
    }

    function addCurvedStrip(x0, x1, segs, zRangeFn, h, mat, uvScale = 0.03, order = 0) {
      const verts = [], uvs = [], idx = [], vTmp = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, x = x0 + (x1 - x0) * u;
        const [zMin, zMax] = zRangeFn(x, u);
        posAt(xToTh(x), zMin, h, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(x), zMax, h, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        uvs.push(x * uvScale, zMin * uvScale, x * uvScale, zMax * uvScale);
      }
      for (let i = 0; i < segs; i++) { const a = i * 2, b = a + 1, d = a + 2, e = a + 3; idx.push(a, b, e, a, e, d); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const m = regMesh(new THREE.Mesh(g, mat), order, innerGrp);
      m.receiveShadow = true;
      return m;
    }

    function placeGroup(x, z, h = 0, yaw = 0) {
      const grp = new THREE.Group(); grp.userData.keep = true;
      makeRingMatrix(xToTh(x), z, h, 1, 1, 1, yaw, _m4);
      grp.matrixAutoUpdate = false; grp.matrix.copy(_m4);
      innerGrp.add(grp);
      return grp;
    }

    // ====================================================================
    // 1. LUSH TERRACED VALLEY FLOOR, CASCADE STREAM & 3 TURQUOISE LAGOONS
    // ====================================================================
    // Verdant green park carpet covering the valley floor (h = 0.14 cleanly clears 38a deck chord sag!)
    addCurvedStrip(10, 1718, 64, () => [-222, 222], 0.14, mats.heroGreen, 0.025, 0);

    // Winding Cascade Botanical Stream flowing down the gorge (x = 385 -> 1680)
    const streamPts = [
      [385, -16, 0.24], [510, -24, 0.24], [590, -18, 0.24], [740, 2, 0.24],
      [960, 14, 0.24], [1165, 2, 0.24], [1365, -12, 0.24], [1540, 10, 0.24], [1685, 6, 0.24],
    ];
    const streamSamples = sampleCatmull(streamPts, 14);
    pushRibbon(streamSamples, 11.5, stoneTrimGeos, 12, -0.04); // Warm travertine embankments
    pushRibbon(streamSamples, 8.8, streamGeos, 14, 0.04);      // Shimmering turquoise stream!
    pushRibbon(streamSamples, 16.5, walkGeos, 12, -0.06);      // Shaded stone riverside paths!

    // 3 Stepped Turquoise Reflecting Lagoons along the Cascade Gorge + 5 Arched Oak/Bronze Footbridges
    for (const [lx, lz, lr] of [[590, -18, 30], [960, 14, 42], [1365, -12, 30]]) {
      const lg = placeGroup(lx, lz, 0.22, 0);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(lr + 3.2, lr + 4.2, 0.52, 32).translate(0, 0.26, 0), mats.travertine);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr, 0.56, 32).translate(0, 0.30, 0), mats.water);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(lr + 0.1, 0.22, 6, 36).rotateX(Math.PI * 0.5).translate(0, 0.58, 0), mats.hubGlow);
      rim.receiveShadow = true;
      regMesh(rim, 0, lg); regMesh(pool, 1, lg); regMesh(glow, 1, lg);
    }
    for (const [fx, fz, fyaw] of [[475, -22, 0], [670, -8, -0.18], [855, 10, 0.12], [1075, 8, -0.12], [1265, -6, 0.12]]) {
      const fg = placeGroup(fx, fz, 0.26, fyaw);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, 25).translate(0, 1.4, 0), mats.oak);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.48, 6, 18, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.22, 1).translate(0, 0.2, 0), mats.bronze);
      deck.castShadow = deck.receiveShadow = true;
      regMesh(deck, 0, fg); regMesh(arch, 0, fg);
      for (const rx of [-3.0, 3.0]) regMesh(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 24.5).translate(rx, 1.95, 0), mats.bronze), 0, fg);
    }

    // Cascade Village Square (cozy cobblestone riverside plaza beside Pool 2 at x = 890..1035, z = +54..+102!)
    addCurvedStrip(880, 1045, 14, () => [48, 104], 0.22, mats.promenade, 0.055, 0);

    // ====================================================================
    // 2. MULTI-LEVEL MONACO-MEETS-AMALFI DRIVING ROAD NETWORK & TRAMWAY
    // ====================================================================
    const rpWestEnd = roadProfile(xToTh(0)), rpEastEnd = roadProfile(xToTh(1728));

    // 2A. West Entry from Meridian (x = 0 -> Spoke 1 Roundabout at x = 288, z = 0, h = 1.48)
    addRoad([[0, rpWestEnd.z, 0.18], [110, 8, 0.45], [228, 0, 1.48]], 6.4, { steps: 10 });

    // 2B. Cascade Canyon S-Drive (Main arterial weaving around Lagoons & over 2 Sculpted Canyon Bridges!)
    const mainS1 = addRoad([
      [348, 0, 1.48], [455, -78, 0.24], [575, -92, 0.24], [670, -45, 5.2], [755, 42, 7.6],
      [855, 112, 0.24], [970, 116, 0.24], [1085, 56, 6.2], [1165, -24, 8.2], [1285, -102, 0.24],
      [1420, -94, 0.24], [1565, -25, 0.24], [1728, rpEastEnd.z, Math.max(0.24, rpEastEnd.h)],
    ], 6.2, { steps: 14, elevated: true, pierSpacing: 42 });
    // Sculpted stone canyon bridge arches under the 2 stream crossings (x = 715 & x = 1125)!
    for (const [bx, bz, byaw] of [[715, 4, 0.72], [1125, 14, -0.68]]) {
      const bg = placeGroup(bx, bz, 0.2, byaw);
      for (const oz of [-6.4, 6.4]) {
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(26, 0.85, 6, 22, Math.PI).scale(1, 0.26, 1).translate(0, 0.4, oz), mats.travertine), 0, bg);
      }
    }

    // 2C. North Cliff Arch-Tunnel Cornice (+24 m) + 5.5% West Switchback Climb & East Switchback Descent!
    addRoad([
      [270, -56, 1.48], [195, -125, 7.5], [160, -190, 13.8], [250, -238, 19.8], [395, -244, 24.0],
    ], 5.6, { steps: 14, elevated: true, pierSpacing: 34 });
    const northCliff = addRoad([
      [395, -244, 24.0], [740, -244, 24.0], [1060, -246, 24.0], [1480, -244, 24.0],
    ], 5.6, { steps: 14, elevated: true, pierSpacing: 42 });
    addRoad([
      [1480, -244, 24.0], [1595, -210, 15.5], [1655, -125, 6.8], [1595, -38, 0.24],
    ], 5.6, { steps: 14, elevated: true, pierSpacing: 34 });

    // 2D. South Amalfi Hairpin Switchback & Hillside Village Drive (+22 m + P3 Overlook!)
    addRoad([
      [840, 112, 0.24], [785, 178, 7.8], [885, 222, 15.5], [995, 242, 22.0],
      [1180, 242, 22.0], [1365, 232, 19.5], [1485, 148, 8.2], [1545, -18, 0.24],
    ], 5.4, { steps: 14, elevated: true, pierSpacing: 36 });

    // 2E. Dedicated Light-Electric Tramway gliding beside the Cascade Stream + 3 Glass Stops!
    const tramSamples = sampleCatmull([
      [0, rpWestEnd.z + 7.5, 0.25], [165, 42, 0.25], [288, 64, 0.25], [475, 42, 0.25],
      [710, 52, 0.25], [960, 62, 0.25], [1220, 48, 0.25], [1460, 32, 0.25], [1728, rpEastEnd.z + 7.5, Math.max(0.25, rpEastEnd.h + 0.04)],
    ], 14);
    pushRibbon(tramSamples, 3.1, tramGeos, 7.0, 0.02);

    // Bake merged roads, tramways, streams, stone curbs, bronze rails & piers!
    if (roadGeos.length) { const m = regMesh(new THREE.Mesh(mergeGeometries(roadGeos), mats.road), 0, innerGrp); m.receiveShadow = true; }
    if (tramGeos.length) { const m = regMesh(new THREE.Mesh(mergeGeometries(tramGeos), mats.tramBed), 0, innerGrp); m.receiveShadow = true; }
    if (walkGeos.length) { const m = regMesh(new THREE.Mesh(mergeGeometries(walkGeos), mats.promenade), 0, innerGrp); m.receiveShadow = true; }
    if (streamGeos.length) { regMesh(new THREE.Mesh(mergeGeometries(streamGeos), mats.water), 1, innerGrp); }
    if (stoneTrimGeos.length) { const m = regMesh(new THREE.Mesh(mergeGeometries(stoneTrimGeos), mats.travertine), 0, innerGrp); m.castShadow = m.receiveShadow = true; }
    if (bronzeRailGeos.length) { regMesh(new THREE.Mesh(mergeGeometries(bronzeRailGeos), mats.bronze), 0, innerGrp); }
    if (viaductPiers.length) {
      const pS = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.1, 1.5, 1, 8).translate(0, 0.5, 0), mats.travertine, viaductPiers.length);
      const pC = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 1.1, 1), mats.travertine, viaductPiers.length);
      pS.castShadow = pS.receiveShadow = true;
      viaductPiers.forEach((p, i) => {
        const ph = Math.max(1.5, p.hTop - p.hBot);
        makeRingMatrix(xToTh(p.x), p.z, p.hBot - 0.5, 1, ph + 0.5, 1, 0, _m4); pS.setMatrixAt(i, _m4);
        makeRingMatrix(xToTh(p.x), p.z, p.hTop - 0.45, 1, 1, p.w, 0, _m4); pC.setMatrixAt(i, _m4);
      });
      pS.instanceMatrix.needsUpdate = pC.instanceMatrix.needsUpdate = true;
      regMesh(pS, 0, innerGrp); regMesh(pC, 0, innerGrp);
    }

    // ====================================================================
    // 3. TWO ILLUMINATED DRIVE-THROUGH VAULTED BUILDING-ARCH TUNNELS (+24 m NORTH CLIFF!)
    //    Drivers on the North Cliff Cornice literally drive THROUGH hanging residential sky-courts!
    // ====================================================================
    for (const tx of [835, 1280]) {
      const tg = placeGroup(tx, -244, 24.0, 0);
      // Solid piers extending ALL the way down to the +11 m terrace below (zero floating pier base!)
      for (const sz of [-12.2, 11.5]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(118, 30, 8.2).translate(0, 1.0, sz), mats.travertine);
        wall.castShadow = wall.receiveShadow = true; regMesh(wall, 0, tg);
      }
      // Vaulted stone & bronze tunnel ceiling arches + warm overhead tunnel lighting!
      for (let rx = -52; rx <= 52; rx += 13) {
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.65, 6, 18, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.65, 1).translate(rx, 10.5, 0), mats.bronze), 0, tg);
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 4.2).translate(rx, 15.8, 0), mats.lampGlow), 0, tg);
      }
      // 4-Story Stepped Hanging-Garden Residences built DIRECTLY ON TOP of the Arch Tunnel (+40..+84 m)!
      const upper = new THREE.Mesh(new THREE.BoxGeometry(122, 28, 30).translate(0, 30, 0), mats.warmStone);
      // Recessed glazing bands framed by warm terracotta/travertine pilasters so the stone architecture dominates!
      const uGls = new THREE.Mesh(new THREE.BoxGeometry(114, 18, 30.5).translate(0, 30, 0), mats.curtainGlass);
      const uPiers = [];
      for (let px = -56; px <= 56; px += 14) uPiers.push(boxPart(3.4, 28.4, 31.2, px, 30, 0));
      const uRoof = new THREE.Mesh(new THREE.BoxGeometry(124, 1.4, 32).translate(0, 44.6, 0), mats.oak);
      const uGrn = new THREE.Mesh(new THREE.BoxGeometry(116, 1.2, 26).translate(0, 45.8, 0), mats.heroGreen);
      upper.castShadow = upper.receiveShadow = true;
      regMesh(upper, 0, tg); regMesh(uGls, 0, tg); regMesh(new THREE.Mesh(mergeGeometries(uPiers), mats.travertine), 0, tg);
      regMesh(uRoof, 0, tg); regMesh(uGrn, 0, tg);
      windows.push({ th: xToTh(tx), z: -244, h: 54, sx: 118, sy: 22, sz: 31, yaw: 0 });
      for (let gx = -42; gx <= 42; gx += 21) {
        trees.push({ th: xToTh(tx + gx), z: -244, h: 70.2, s: 0.95, col: pick(palTree) });
      }
    }

    // ====================================================================
    // 4. 6 BESPOKE HANGING-GARDEN ARCOLOGY TOWERS (138-185 m) &
    //    3 DIAGONAL SKY-ARCHES (+78 m, +118 m WATERFALL ARCH, +152 m GATE!)
    // ====================================================================
    const flyerPads = [];
    function addFlyerPad(parent, x, y, z, radius, wx, wz, wh, yaw = 0) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.1, 1.6, 22).translate(x, y, z), mats.travertine);
      const apron = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius * 0.9, 0.16, 22).translate(x, y + 0.85, z), mats.road);
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.68, radius * 0.80, 26).rotateX(-Math.PI * 0.5).translate(x, y + 0.98, z), mats.hubGlow);
      pad.castShadow = pad.receiveShadow = true;
      regMesh(pad, 0, parent); regMesh(apron, 0, parent); regMesh(ring, 1, parent);
      flyerPads.push({ x: wx, z: wz, h: wh + 1.1, yaw });
    }

    // 6 Staggered Terraced Hanging-Garden Towers with deep cedar balcony cantilevers & trees on every notch!
    const heroTowers = [
      { x: 540, z: -158, h: 162, w: 46, d: 34, yaw: 0.15 },
      { x: 645, z: 158,  h: 146, w: 44, d: 34, yaw: -0.18 },
      { x: 890, z: -158, h: 186, w: 50, d: 36, yaw: 0.10, padH: 98 }, // H5 Cliff-Garden Flyer Deck!
      { x: 1045, z: 164, h: 168, w: 46, d: 34, yaw: -0.12 },
      { x: 1280, z: -165, h: 174, w: 48, d: 34, yaw: 0.14 },
      { x: 1390, z: 150, h: 142, w: 44, d: 32, yaw: -0.15 },
    ];
    heroTowers.forEach((t, ti) => {
      const tg = placeGroup(t.x, t.z, 0.16, t.yaw);
      const sP = [], gP = [], oP = [], grP = [];
      const nTiers = 5;
      for (let k = 0; k < nTiers; k++) {
        const y0 = (k / nTiers) * t.h, y1 = ((k + 1) / nTiers) * t.h, th = y1 - y0, ym = (y0 + y1) * 0.5;
        const sc = 1 - k * 0.11;
        const tw = t.w * sc, td = t.d * sc;
        const offZ = (t.z > 0 ? 1 : -1) * k * 2.2; // Steps gracefully AWAY from the canyon -> cascading terraced profile!
        // Recessed glazing core inside warm sculpted travertine/terracotta corner piers & projecting spandrel bands!
        sP.push(boxPart(tw, th, td, 0, ym, offZ));
        for (const cx of [-tw * 0.44, tw * 0.44]) for (const cz of [-td * 0.44, td * 0.44]) {
          sP.push(boxPart(tw * 0.16, th + 0.4, td * 0.18, cx, ym, offZ + cz));
        }
        sP.push(boxPart(tw + 2.2, 1.8, td + 2.2, 0, y0 + th * 0.5, offZ));
        gP.push(boxPart(tw * 0.86, th * 0.72, td + 0.55, 0, ym, offZ));
        gP.push(boxPart(tw + 0.55, th * 0.72, td * 0.82, 0, ym, offZ));
        // Deep overhanging warm cedar terrace slab + vertical timber vine-trellis fins!
        oP.push(boxPart(tw + 4.0, 1.6, td + 4.4, 0, y1, offZ));
        for (let fx = -tw * 0.40; fx <= tw * 0.40; fx += tw * 0.20) {
          oP.push(boxPart(0.85, th * 0.92, 2.2, fx, ym, offZ + (t.z > 0 ? -td * 0.53 : td * 0.53)));
        }
        grP.push(boxPart(tw + 2.0, 1.1, td + 2.4, 0, y1 + 1.15, offZ));
        if (k < nTiers - 1) {
          const tz = t.z + offZ + (t.z > 0 ? -td * 0.46 : td * 0.46);
          trees.push({ th: xToTh(t.x - tw * 0.26), z: tz, h: y1 + 1.6, s: 0.78, col: pick(palTree) });
          trees.push({ th: xToTh(t.x + tw * 0.26), z: tz, h: y1 + 1.6, s: 0.75, col: pick(palTree) });
        }
      }
      const sm = new THREE.Mesh(mergeGeometries(sP), mats.travertine);
      const gm = new THREE.Mesh(mergeGeometries(gP), mats.curtainGlass);
      const om = new THREE.Mesh(mergeGeometries(oP), mats.oak);
      const grm = new THREE.Mesh(mergeGeometries(grP), mats.heroGreen);
      sm.castShadow = sm.receiveShadow = true;
      regMesh(sm, 0, tg); regMesh(gm, 0, tg); regMesh(om, 0, tg); regMesh(grm, 0, tg);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(t.w + 1, 9.5, t.d + 1).translate(0, 5.0, 0), mats.shopfront), 0, tg);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6).translate(0, t.h + 4, 0), mats.beaconRed), 0, tg);
      if (t.padH) {
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 28).translate(0, t.padH - 1.5, 22), mats.bronze), 0, tg);
        addFlyerPad(tg, 0, t.padH, 34, 14, t.x, t.z + 34, t.padH, t.yaw);
      }
      windows.push({ th: xToTh(t.x), z: t.z, h: t.h * 0.5, sx: t.w * 0.9, sy: t.h * 0.82, sz: t.d * 0.9, yaw: t.yaw });
    });

    // 3 Dramatic Diagonal Hanging-Garden Sky-Arches (+78 m, +118 m Sky-Waterfall Arch + H6 Pad, +152 m Gate!)
    const skyArchDefs = [
      { p0: [540, -142, 76],  pMid: [592, 0, 86],   p1: [645, 142, 76],  w: 6.2, waterfall: false },
      { p0: [890, -142, 114], pMid: [965, 6, 126],  p1: [1045, 148, 114], w: 7.4, waterfall: true  },
      { p0: [1280, -148, 148], pMid: [1335, -6, 160], p1: [1390, 134, 148], w: 6.4, waterfall: false },
    ];
    skyArchDefs.forEach((sa) => {
      const sPts = sampleCatmull([sa.p0, sa.pMid, sa.p1], 14);
      const topG = [], grnG = [], sofG = [];
      pushRibbon(sPts, sa.w, topG, 14, 0.0);
      pushRibbon(sPts, sa.w * 0.72, grnG, 14, 0.28);
      pushBridgeBox(sPts, sa.w, 3.2, false, sofG);
      regMesh(new THREE.Mesh(mergeGeometries([...topG, ...sofG]), mats.travertine), 0, innerGrp);
      regMesh(new THREE.Mesh(mergeGeometries(grnG), mats.heroGreen), 0, innerGrp);
      // Hanging garden trees growing right across every sky-arch!
      for (let i = 4; i < sPts.length - 4; i += 5) {
        const [rx, rz, rh] = sPts[i];
        trees.push({ th: xToTh(rx), z: rz, h: rh + 0.25, s: 0.74, col: pick(palTree) });
      }
      // Sky-Arch 2 (+118 m): Twin Mid-Air Waterfalls with sculpted spillway troughs & glowing lagoon mist plunge rings!
      if (sa.waterfall) {
        const wg = placeGroup(sa.pMid[0], sa.pMid[1], 0, 0);
        for (const wz of [-16, 16]) {
          // Cantilevered bronze/stone spillway weir at the top of the waterfall
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 4.4).translate(0, sa.pMid[2] - 1.2, wz), mats.travertine), 0, wg);
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.5, 4.8).translate(0, sa.pMid[2] - 0.1, wz), mats.bronze), 0, wg);
          // Multi-layered tapering shimmering water veil + luminous mist plume
          regMesh(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.8, sa.pMid[2] - 1.5, 10).scale(1.15, 1, 0.42).translate(0, sa.pMid[2] * 0.5, wz), mats.water), 1, wg);
          regMesh(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 4.6, sa.pMid[2] - 2.0, 10).scale(1.15, 1, 0.36).translate(0, sa.pMid[2] * 0.5, wz + 0.6), mats.stationGlow), 1, wg);
          // Concentric foaming plunge-pool splash rings where the falls hit Cascade Lagoon!
          regMesh(new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.9, 6, 20).rotateX(Math.PI * 0.5).translate(0, 0.95, wz), mats.stationGlow), 1, wg);
          regMesh(new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.45, 6, 24).rotateX(Math.PI * 0.5).translate(0, 0.65, wz), mats.hubGlow), 1, wg);
        }
        addFlyerPad(wg, 0, sa.pMid[2] + 0.6, 0, 14.5, sa.pMid[0], sa.pMid[1], sa.pMid[2] + 0.6, 0);
      }
    });

    // ====================================================================
    // 5. DENSE ZERO-WASTED-SPACE URBAN FABRIC (44 TERRACED COURTYARD BLOCKS,
    //    AMALFI CLIFF VILLAS, CASCADE VILLAGE KIOSKS, PARKED CARTS & FLYERS!)
    // ====================================================================
    // 5A. 3 Parking Courts (P1 Spoke 1 Lot, P2 North Sky-Cliff Overlook +24 m, P3 South Cliff Village +22 m)
    const cartSpots = [];
    {
      // P1 Spoke 1 Transfer Parking Court (x = 390, z = +105, 0.22 m)
      const p1 = placeGroup(390, 105, 0.16, 0);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(72, 0.26, 34).translate(0, 0.13, 0), mats.road), 0, p1);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(66, 0.55, 28).translate(0, 4.2, 0), mats.oak), 0, p1);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(62, 0.5, 24).translate(0, 4.7, 0), mats.heroGreen), 0, p1);
      for (let i = 0; i < 14; i++) cartSpots.push([362 + (i % 7) * 9.2, 98 + Math.floor(i / 7) * 14, 0.36, Math.PI * 0.5]);

      // P2 North Sky-Cliff Overlook Terrace (+24 m at x = 1060, z = -256)
      const p2 = placeGroup(1060, -256, 24.0, 0);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(92, 1.4, 22).translate(0, -0.7, 0), mats.travertine), 0, p2);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(86, 0.14, 16).translate(0, 0.07, 0), mats.road), 0, p2);
      for (let i = 0; i < 11; i++) cartSpots.push([1022 + i * 7.6, -256, 24.16, Math.PI * 0.5]);

      // P3 South Hillside Overlook Lot (+22 m at x = 1165, z = +254)
      const p3 = placeGroup(1165, 254, 22.0, 0);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(86, 1.4, 22).translate(0, -0.7, 0), mats.travertine), 0, p3);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(80, 0.14, 16).translate(0, 0.07, 0), mats.road), 0, p3);
      for (let i = 0; i < 11; i++) cartSpots.push([1130 + i * 7.2, 254, 22.16, Math.PI * 0.5]);
    }

    // 5B. 44 Dense Stepped Terracotta & Cedar Canyon Courtyard Blocks packing BOTH flanks of the valley!
    {
      // Warm Amalfi Terracotta/Sandstone masonry massing with RECESSED window bays so warm stone colors dominate!
      const blkStone = mergeGeometries([
        boxPart(34, 10, 26, 0, 5, 0),
        boxPart(28, 12, 22, -2, 16, 0),
        boxPart(22, 10, 17, -4, 27, 0),
        // Projecting stone cornice bands + corner masonry piers framing recessed loggia windows
        boxPart(35.6, 1.1, 27.6, 0, 10.3, 0),
        boxPart(29.8, 1.1, 23.8, -2, 22.3, 0),
        boxPart(23.6, 1.0, 18.6, -4, 32.1, 0),
        boxPart(5.2, 12.2, 22.8, -13.6, 16, 0),
        boxPart(5.2, 12.2, 22.8, 9.6, 16, 0),
        boxPart(4.6, 10.2, 17.8, -12.8, 27, 0),
        boxPart(4.6, 10.2, 17.8, 4.8, 27, 0),
      ]);
      const blkShop = boxPart(34.5, 6.2, 26.5, 0, 3.2, 0);
      // Recessed framed window ribbons (leaves warm terracotta corners, stringcourses & top parapets proudly visible!)
      const blkGlass = mergeGeometries([
        boxPart(18.5, 7.2, 22.4, -2, 16.0, 0),
        boxPart(28.4, 7.2, 14.5, -2, 16.0, 0),
        boxPart(13.5, 6.2, 17.4, -4, 27.0, 0),
        boxPart(22.4, 6.2, 10.8, -4, 27.0, 0),
      ]);
      const blkOak = mergeGeometries([
        boxPart(30.6, 0.55, 24.4, -2, 22.8, 0),
        boxPart(23.8, 0.55, 19.0, -4, 32.5, 0),
        boxPart(16.5, 0.40, 12.5, -4, 35.6, 0),
        cylPart(0.22, 0.24, 3.2, 5, -11, 34.0, -5), cylPart(0.22, 0.24, 3.2, 5, 3, 34.0, -5),
        cylPart(0.22, 0.24, 3.2, 5, -11, 34.0, 5), cylPart(0.22, 0.24, 3.2, 5, 3, 34.0, 5),
      ]);
      const blkGreen = mergeGeometries([
        boxPart(10, 0.9, 20, 10, 11.1, 0),
        boxPart(20, 0.9, 15, -4, 33.1, 0),
      ]);

      const valleyBlocks = [
        // West Flank flanking Spoke 1 (x = 45..220)
        [65, -105, 0.08, 1.0, 1.1], [125, -108, -0.06, 0.95, 0.95], [68, -172, 0.04, 1.05, 1.2],
        [75, 108, -0.08, 1.0, 1.05], [140, 118, 0.06, 1.02, 1.15], [210, 132, -0.10, 0.95, 1.0],
        [105, 185, 0.05, 1.08, 1.25], [185, 192, -0.04, 1.05, 1.15], [275, 182, 0.08, 1.0, 1.1],
        // Mid-West Canyon Flanks around Pool 1 (x = 395..790)
        [405, -162, 0.12, 1.02, 1.25], [472, -178, -0.08, 0.96, 1.15], [625, -165, 0.06, 1.05, 1.3],
        [705, -172, -0.10, 1.02, 1.2], [785, -168, 0.05, 1.08, 1.35],
        [465, 135, -0.08, 0.98, 1.1], [545, 148, 0.10, 1.04, 1.2], [495, 195, 0.0, 1.06, 1.25],
        [585, 195, -0.05, 1.02, 1.15], [735, 155, 0.14, 0.96, 1.18],
        // Central Canyon Flanks around Cascade Village Lagoon (x = 815..1195)
        [820, -108, 0.12, 0.95, 1.05], [965, -155, -0.06, 1.08, 1.35], [1045, -168, 0.08, 1.04, 1.25],
        [1125, -162, -0.08, 1.0, 1.18], [1195, -172, 0.04, 1.05, 1.28],
        [915, 178, 0.08, 0.96, 1.12], [1135, 155, -0.12, 1.02, 1.22], [1215, 165, 0.06, 1.06, 1.28],
        [1285, 175, -0.08, 1.02, 1.18],
        // East Canyon Flanks around Pool 3 & East Exit (x = 1345..1690)
        [1365, -172, 0.08, 1.02, 1.22], [1445, -168, -0.06, 1.06, 1.18], [1515, -152, 0.10, 0.96, 1.12],
        [1315, 112, -0.10, 0.96, 1.05], [1475, 92, 0.08, 1.0, 1.12], [1565, 112, -0.06, 1.04, 1.18],
        [1645, 108, 0.05, 1.02, 1.10], [1595, 185, -0.04, 1.08, 1.25], [1675, 182, 0.06, 1.04, 1.15],
        // Outer Cliff Wall Stepped Residences (filling BOTH +28 m curved glass cliffs end-to-end with zero blank shelves!)
        [95, -280, 0, 1.6, 1.2], [215, -280, 0, 1.6, 1.3], [345, -280, 0, 1.65, 1.25], [465, -280, 0, 1.7, 1.35],
        [585, -280, 0, 1.7, 1.25], [705, -280, 0, 1.65, 1.3], [965, -280, 0, 1.65, 1.28], [1075, -280, 0, 1.7, 1.3],
        [1165, -280, 0, 1.6, 1.25], [1425, -280, 0, 1.68, 1.28], [1545, -280, 0, 1.7, 1.25], [1665, -280, 0, 1.6, 1.15],
        [95, 280, Math.PI, 1.6, 1.2], [220, 280, Math.PI, 1.7, 1.3], [355, 280, Math.PI, 1.7, 1.25],
        [490, 280, Math.PI, 1.7, 1.35], [625, 280, Math.PI, 1.7, 1.25], [765, 280, Math.PI, 1.7, 1.3],
        [925, 280, Math.PI, 1.6, 1.25], [1055, 280, Math.PI, 1.65, 1.28], [1185, 280, Math.PI, 1.65, 1.25],
        [1305, 280, Math.PI, 1.7, 1.3], [1445, 280, Math.PI, 1.7, 1.22], [1595, 280, Math.PI, 1.7, 1.18],
      ];

      const bS = new THREE.InstancedMesh(blkStone, mats.warmStone, valleyBlocks.length);
      const bSh = new THREE.InstancedMesh(blkShop, mats.shopfront, valleyBlocks.length);
      const bG = new THREE.InstancedMesh(blkGlass, mats.curtainGlass, valleyBlocks.length);
      const bO = new THREE.InstancedMesh(blkOak, mats.oak, valleyBlocks.length);
      const bGr = new THREE.InstancedMesh(blkGreen, mats.heroGreen, valleyBlocks.length);
      bS.castShadow = bS.receiveShadow = true;
      valleyBlocks.forEach(([bx, bz, yaw, sc, hSc], i) => {
        const baseH = Math.abs(bz) > 250 ? 28.0 : 0.16;
        makeRingMatrix(xToTh(bx), bz, baseH, sc, hSc, sc, yaw, _m4);
        bS.setMatrixAt(i, _m4); bSh.setMatrixAt(i, _m4); bG.setMatrixAt(i, _m4); bO.setMatrixAt(i, _m4); bGr.setMatrixAt(i, _m4);
        bS.setColorAt(i, tmpColor.setHex(Math.abs(bz) > 250 ? pick(palWall) : pick(palTerra)));
        windows.push({ th: xToTh(bx), z: bz, h: baseH + 17 * hSc, sx: 28 * sc, sy: 20 * hSc, sz: 22 * sc, yaw });
      });
      bS.instanceMatrix.needsUpdate = bSh.instanceMatrix.needsUpdate = bG.instanceMatrix.needsUpdate = bO.instanceMatrix.needsUpdate = bGr.instanceMatrix.needsUpdate = true;
      if (bS.instanceColor) bS.instanceColor.needsUpdate = true;
      regMesh(bS, 0, innerGrp); regMesh(bSh, 0, innerGrp); regMesh(bG, 0, innerGrp); regMesh(bO, 0, innerGrp); regMesh(bGr, 0, innerGrp);
    }

    // 5C. Cascade Village Square Kiosks, 3 Glass Tram Stops, Lush Gorge Forest & Warm Lamps!
    const kioskSpots = [[895, 76, 0], [935, 86, 0.12], [985, 86, -0.10], [1025, 76, 0], [585, 42, 0], [1365, 38, 0]];
    {
      const kF = new THREE.InstancedMesh(mergeGeometries([
        boxPart(14, 0.3, 7.2, 0, 0.15, 0), boxPart(15.2, 0.4, 8.8, 0, 4.1, 0),
        cylPart(0.15, 0.17, 4.0, 6, -6.5, 2, -3.2), cylPart(0.15, 0.17, 4.0, 6, 6.5, 2, -3.2),
        cylPart(0.15, 0.17, 4.0, 6, -6.5, 2, 3.2), cylPart(0.15, 0.17, 4.0, 6, 6.5, 2, 3.2),
      ]), mats.oak, kioskSpots.length);
      const kC = new THREE.InstancedMesh(boxPart(11.2, 3.4, 5.4, 0, 1.85, 0), mats.shopfront, kioskSpots.length);
      kF.castShadow = true;
      kioskSpots.forEach(([kx, kz, yaw], i) => {
        makeRingMatrix(xToTh(kx), kz, 0.24, 1, 1, 1, yaw, _m4);
        kF.setMatrixAt(i, _m4); kC.setMatrixAt(i, _m4);
        lamps.push({ th: xToTh(kx), z: kz - 6, h: 0.24, yaw: 0, pool: true });
      });
      kF.instanceMatrix.needsUpdate = kC.instanceMatrix.needsUpdate = true;
      regMesh(kF, 0, innerGrp); regMesh(kC, 0, innerGrp);

      // 3 Glass Tram Stops (Spoke 1, Cascade Village, East Terrace)
      const tF = new THREE.InstancedMesh(mergeGeometries([
        boxPart(16, 0.22, 3.6, 0, 0.11, 0), boxPart(15.8, 0.24, 3.2, 0, 3.4, 0),
        cylPart(0.11, 0.13, 3.4, 6, -7, 1.7, 1.2), cylPart(0.11, 0.13, 3.4, 6, 7, 1.7, 1.2),
      ]), mats.bronze, 3);
      const tG = new THREE.InstancedMesh(boxPart(15, 2.7, 0.09, 0, 1.8, 1.22), mats.archGlass, 3);
      [[310, 56], [960, 54], [1455, 24]].forEach(([tx, tz], i) => {
        makeRingMatrix(xToTh(tx), tz, 0.25, 1, 1, 1, 0, _m4);
        tF.setMatrixAt(i, _m4); tG.setMatrixAt(i, _m4);
      });
      tF.instanceMatrix.needsUpdate = tG.instanceMatrix.needsUpdate = true;
      regMesh(tF, 0, innerGrp); regMesh(tG, 1, innerGrp);
    }

    // Lush Botanical Gorge Forest (220 trees + 65 cypresses + 70 flowering shrubs lining stream, roads & slopes!)
    const cypressList = [], shrubList = [];
    for (let i = 2; i < streamSamples.length - 2; i += 3) {
      const [sx, sz] = streamSamples[i];
      for (const sgn of [-1, 1]) {
        const tz = sz + sgn * (19 + rand() * 26);
        if (Math.hypot(sx - 288, tz) < 66) continue;
        trees.push({ th: xToTh(sx + (rand() - 0.5) * 14), z: tz, h: 0.18, s: 1.0 + rand() * 0.4, col: pick(palTree) });
        if (i % 6 === 2) cypressList.push({ th: xToTh(sx), z: sz + sgn * 15, h: 0.22, s: 1.05 + rand() * 0.3, col: pick(palTree) });
        if (i % 4 === 0) shrubList.push({ th: xToTh(sx + 5), z: sz + sgn * 13.5, h: 0.24, s: 0.95, col: pick(palFlower) });
      }
    }
    for (let i = 4; i < mainS1.length - 4; i += 9) {
      const [rx, rz, rh] = mainS1[i];
      lamps.push({ th: xToTh(rx), z: rz + 7.5, h: rh, yaw: Math.PI * 0.5, pool: rh < 1.5 });
      lamps.push({ th: xToTh(rx), z: rz - 7.5, h: rh, yaw: -Math.PI * 0.5, pool: false });
    }
    for (let i = 4; i < northCliff.length - 4; i += 10) {
      const [rx, rz, rh] = northCliff[i];
      lamps.push({ th: xToTh(rx), z: rz + 6.4, h: rh, yaw: Math.PI * 0.5, pool: false });
    }
    for (let i = 0; i < 60; i++) {
      const cx = 60 + rand() * 1600, cz = (i % 2 ? 1 : -1) * (228 + rand() * 24);
      cypressList.push({ th: xToTh(cx), z: cz, h: 11.1, s: 1.05 + rand() * 0.35, col: pick(palTree) });
    }
    if (cypressList.length) {
      const cyI = new THREE.InstancedMesh(cypressGeo, mats.foliage, cypressList.length);
      cyI.castShadow = true;
      cypressList.forEach((cy, i) => { makeRingMatrix(cy.th, cy.z, cy.h, cy.s, cy.s, cy.s, i * 1.3, _m4); cyI.setMatrixAt(i, _m4); cyI.setColorAt(i, tmpColor.setHex(cy.col)); });
      cyI.instanceMatrix.needsUpdate = true; if (cyI.instanceColor) cyI.instanceColor.needsUpdate = true;
      regMesh(cyI, 0, innerGrp);
    }
    if (shrubList.length) {
      const shI = new THREE.InstancedMesh(shrubGeo, mats.foliage, shrubList.length);
      shrubList.forEach((sh, i) => { makeRingMatrix(sh.th, sh.z, sh.h, sh.s, sh.s, sh.s, i * 1.7, _m4); shI.setMatrixAt(i, _m4); shI.setColorAt(i, tmpColor.setHex(sh.col)); });
      shI.instanceMatrix.needsUpdate = true; if (shI.instanceColor) shI.instanceColor.needsUpdate = true;
      regMesh(shI, 0, innerGrp);
    }

    // 5D. 36 Parked Electric City-Carts (P1-P3) + 2 Docked Personal Sky-Flyers (H5-H6)
    {
      const cartBodyGeo = mergeGeometries([boxPart(3.3, 0.72, 1.52, 0, 0.56, 0), boxPart(2.2, 0.58, 1.38, -0.1, 1.15, 0)]);
      const cartGlassGeo = boxPart(2.26, 0.48, 1.42, -0.1, 1.16, 0);
      const cartCols = [0xe8dfd0, 0x9e5d44, 0x5c7352, 0x4b6478, 0xc9b492];
      const cbI = new THREE.InstancedMesh(cartBodyGeo, mats.warmStone, cartSpots.length);
      const cgI = new THREE.InstancedMesh(cartGlassGeo, mats.archGlass, cartSpots.length);
      cartSpots.forEach(([cx, cz, ch, yaw], i) => {
        makeRingMatrix(xToTh(cx), cz, ch, 1, 1, 1, yaw, _m4);
        cbI.setMatrixAt(i, _m4); cgI.setMatrixAt(i, _m4);
        cbI.setColorAt(i, tmpColor.setHex(cartCols[i % cartCols.length]));
      });
      cbI.instanceMatrix.needsUpdate = cgI.instanceMatrix.needsUpdate = true;
      if (cbI.instanceColor) cbI.instanceColor.needsUpdate = true;
      regMesh(cbI, 0, innerGrp); regMesh(cgI, 1, innerGrp);

      if (flyerPads.length) {
        const flB = new THREE.InstancedMesh(mergeGeometries([
          cylPart(0.35, 1.65, 10.5, 8, 0, 1.35, 0, 0, -Math.PI * 0.5),
          boxPart(3.8, 0.34, 8.8, -1.2, 1.2, 0),
        ]), mats.paleSteel, flyerPads.length);
        const flC = new THREE.InstancedMesh(cleanGeo(new THREE.SphereGeometry(1.35, 10, 8).scale(2.4, 0.72, 0.95).translate(1.2, 1.95, 0)), mats.archGlass, flyerPads.length);
        flyerPads.forEach((fp, i) => { makeRingMatrix(xToTh(fp.x), fp.z, fp.h, 1, 1, 1, fp.yaw, _m4); flB.setMatrixAt(i, _m4); flC.setMatrixAt(i, _m4); });
        flB.instanceMatrix.needsUpdate = flC.instanceMatrix.needsUpdate = true;
        regMesh(flB, 0, innerGrp); regMesh(flC, 1, innerGrp);
      }
    }

    // 5E. 140 Strolling Residents across Cascade Village Square & Gorge Riverbanks
    const residents = [];
    for (let i = 0; i < 140; i++) {
      const rx0 = i < 70 ? (885 + rand() * 155) : (420 + rand() * 1100);
      const rz0 = i < 70 ? (54 + rand() * 44) : ((rand() < 0.5 ? -1 : 1) * (16 + rand() * 14));
      residents.push({ x0: rx0, z0: rz0, amp: 16 + rand() * 24, ph: rand() * TWO_PI, pantCol: pick(palPants), topCol: pick(palTops) });
    }
    const pLegI = new THREE.InstancedMesh(mergeGeometries([cylPart(0.085, 0.075, 0.86, 5, -0.1, 0.43, 0), cylPart(0.085, 0.075, 0.86, 5, 0.1, 0.43, 0)]), mats.person, residents.length);
    const pTopI = new THREE.InstancedMesh(boxPart(0.40, 0.62, 0.22, 0, 1.15, 0), mats.person, residents.length);
    const pHeadI = new THREE.InstancedMesh(cleanGeo(new THREE.SphereGeometry(0.15, 6, 5).translate(0, 1.62, 0)), mats.person, residents.length);
    residents.forEach((p, i) => {
      pLegI.setColorAt(i, tmpColor.setHex(p.pantCol));
      pTopI.setColorAt(i, tmpColor.setHex(p.topCol));
      pHeadI.setColorAt(i, tmpColor.setHex(0xd6b092));
    });
    pLegI.instanceColor.needsUpdate = pTopI.instanceColor.needsUpdate = pHeadI.instanceColor.needsUpdate = true;
    regMesh(pLegI, 0, innerGrp); regMesh(pTopI, 0, innerGrp); regMesh(pHeadI, 0, innerGrp);

    // Exact walk/drive floor lookup across ALL Hanging Terraces roads, cliff arch-tunnels & hairpins!
    function walkFloorAt(th, latZ, curH = 0) {
      const x = thToX(th);
      if (x < -10 || x > 1738) return null;
      // Spoke 1 Circular Concourse Plaza (x = 288, R = 61 m)
      if (Math.hypot(x - 288, latZ) < 61) return 1.48;
      let bestH = null, bestScore = 1e9;
      for (let i = 0; i < walkSegs.length; i++) {
        const s = walkSegs[i];
        const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - s.x0) * dx + (latZ - s.z0) * dz) / len2));
        const dist = Math.hypot(x - (s.x0 + dx * u), latZ - (s.z0 + dz * u));
        if (dist <= s.halfW) {
          const rh = s.h0 + (s.h1 - s.h0) * u;
          if (rh > curH + 5.0 && curH < 6) continue;
          const score = Math.abs(rh - curH) * 2.5 + dist;
          if (score < bestScore) { bestScore = score; bestH = rh; }
        }
      }
      if (bestH !== null) return bestH;
      if (x >= 1010 && x <= 1110 && latZ <= -240 && latZ >= -268 && curH > 14) return 24.08;
      if (x >= 1120 && x <= 1210 && latZ >= 240 && latZ <= 268 && curH > 12) return 22.08;
      return deckElev(latZ, "residential");
    }

    return {
      walkFloorAt,
      updatePedestrians(t) {
        for (let i = 0; i < residents.length; i++) {
          const p = residents[i];
          const px = p.x0 + Math.sin(t * 0.13 + p.ph) * p.amp;
          const bob = 0.24 + Math.abs(Math.sin(t * 4.2 + p.ph)) * 0.06;
          makeRingMatrix(xToTh(px), p.z0, bob, 1, 1, 1, Math.cos(t * 0.13 + p.ph) >= 0 ? 0 : Math.PI, _m4);
          pLegI.setMatrixAt(i, _m4); pTopI.setMatrixAt(i, _m4); pHeadI.setMatrixAt(i, _m4);
        }
        pLegI.instanceMatrix.needsUpdate = pTopI.instanceMatrix.needsUpdate = pHeadI.instanceMatrix.needsUpdate = true;
      },
    };
  }
