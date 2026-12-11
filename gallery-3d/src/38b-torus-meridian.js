  // ======================================================================
  // Stanford Torus Orbital Habitat — Module B: Meridian Core v4 Master Plan
  //
  // Part 2 of 3 (called by 38c-torus-ring.js)
  // Implements the audited v4 Meridian Core Architectural & Flight Master Plan
  // (1,728 m long x 640 m wide x 380 m vaulted glass sky, x in [0..1728], th = (x - 864) / Rm):
  //
  //   1. PURPOSEFUL 4-ROAD HIERARCHY & CLEAN INTERSECTIONS (Zero pointless parallel roads!):
  //       * West & East Arrival Gateways (gentle S-approaches meeting Districts 1 & 7 at ±22.5 deg)
  //       * West & East Arrival Roundabouts (x = 285 & 1443, R = 42 m landscaped circles)
  //       * S-Curved North Civic Boulevard (0 m) & South Market Crescent (0 m)
  //       * North Cliff Terrace Drive (+22 m) with crisp 5.0% West Hairpin Climb & 5.8% East Descent
  //       * South Belvedere Scenic Overlook (+18 m, 6.2% climb behind Amphitheater Park)
  //       * Grand Valley Arch Bridge (+20 m, 17 m clear headroom, flowing curved Y-merges)
  //       * 5 Green Parking / Drop-Off Courts (P1-P5) incl. P3 Living-Roof Market Pergola,
  //         2 South Hillside Glass Inclinator Lifts, Dedicated Light-Electric Tram + 3 Stops,
  //         2 Flush Tram Crossings & explicit paved stone walking paths!
  //
  //   2. CURVED GROUND ARCHITECTURE & GROUNDED NEIGHBORS:
  //       * Car-Free Hourglass Meridian Square, Circular Water Pavilion, Twin Water Rills & Transit Hall
  //       * Westgate Arrival Arch + Cypress Groves & Welcome Hall; East Botanical Conservatory
  //       * Curved Grand Civic Council Colonnade, Curved South Market Crescents + Café Piazza
  //       * Uninterrupted South Amphitheater Park, East Garden School & Youth Courts
  //       * North Cliff Homes (+22 m drive-up) & Car-Free South Hillside Garden Villas
  //
  //   3. 4 HERO 380 m VERTICAL FLIGHT LANDMARKS (80%+ open sky preserved):
  //       * West Sail & Med-Bay Tower (185 m) + H1 Emergency Flyer Pad (+85 m)
  //       * Twin-Blade Needle's Eye Tower (215 m) with REAL 56 x 66 m Fly-Through Void + H2 Pad (+110 m)
  //       * South Waterfall Botanical Spire (165 m) + Hanging Sky-Garden Ribbon (+125 m)
  //       * Suspended Meridian Sky-Oculus Halo Dock (+215 m, 140 m dia, 85 m Dive Bore + 4 H3 Pads!)
  //       * East Aerial Gate Spires (195 / 225 m) + Soaring +140 m Bronze Sky-Arch + H4 Pad!
  // ======================================================================

  function TORUS_BUILD_MERIDIAN(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      angDist, roadProfile, deckElev, posAt,
      makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats, treeCanopyGeo, treeTrunkGeo, cypressGeo, shrubGeo,
    } = ctx;

    const { trees, greenRoofs, windows, lamps, pools, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    // Coordinate bridge: blueprint x in [0..1728 m] <-> ring angle th around 0
    const xToTh = (x) => (x - 864) / Rm;
    const thToX = (th) => 864 + angDist(th, 0) * Rm;

    // Warm Mediterranean-Futurist palette (zero clinical hospital white!)
    const palTrav = [0xe8dfd0, 0xdfd3bf, 0xd9d2c7, 0xe4d5c0, 0xd4cbc0, 0xebe0ce];
    const palWall = [0xe2d9c9, 0xd8cec0, 0xd2cfc8, 0xe6dbc9];
    const palAwning = [0x9e5d44, 0x5c7352, 0xc9b492, 0x4b6370, 0x8f6b4e];
    const palTree = [0x547d44, 0x648c4d, 0x486e3e, 0x6f9654, 0x5b8248];
    const palFlower = [0xc26e52, 0x9b7aa6, 0xd4a95a, 0x6b9454];
    const palTops = [0xd6cfc2, 0x4b6478, 0x8f5b48, 0x526b5c, 0xc49c68, 0x3b4452, 0x9c8e7c, 0x734a54];
    const palPants = [0x2a313b, 0x3f464e, 0x4c443c, 0x2f3b46];

    // ====================================================================
    // 0. SPLINE & GEOMETRY BUILDERS (Upward +Y Normals, Low Draw Calls!)
    // ====================================================================
    function sampleCatmull(pts, stepsPerSeg = 14, closed = false) {
      const n = pts.length, out = [];
      const segs = closed ? n : n - 1;
      const get = (idx) => pts[closed ? ((idx % n) + n) % n : Math.max(0, Math.min(n - 1, idx))];
      for (let i = 0; i < segs; i++) {
        const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
        const sCount = (i === segs - 1 && !closed) ? stepsPerSeg : stepsPerSeg;
        for (let k = 0; k < sCount; k++) {
          const t = k / stepsPerSeg, t2 = t * t, t3 = t2 * t;
          const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          const z = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          const h = 0.5 * ((2 * p1[2]) + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3);
          out.push([x, z, h]);
        }
      }
      if (closed) out.push(out[0].slice());
      else out.push(pts[n - 1].slice());
      return out;
    }

    // Collect merged road surfaces, curbs/soffits, railings, piers, and walk-elevation segments
    const roadGeos = [], tramGeos = [], walkGeos = [], stoneTrimGeos = [], bronzeRailGeos = [];
    const viaductPiers = [];
    const walkSegs = []; // { x0, z0, h0, x1, z1, h1, halfW }

    function pushRibbonFromSamples(samples, halfW, targetArr, uvRep = 20, hOff = 0, closed = false) {
      const n = samples.length, verts = [], uvs = [], idx = [];
      let accDist = 0;
      const vTmp = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const prev = samples[Math.max(0, i - 1)];
        const curr = samples[i];
        const next = samples[Math.min(n - 1, i + 1)];
        if (i > 0) accDist += Math.hypot(curr[0] - prev[0], curr[1] - prev[1], curr[2] - prev[2]);
        let tx = next[0] - prev[0], tz = next[1] - prev[1];
        if (closed && (i === 0 || i === n - 1)) {
          tx = samples[1][0] - samples[n - 2][0];
          tz = samples[1][1] - samples[n - 2][1];
        }
        const tLen = Math.hypot(tx, tz) || 1;
        const nx = -tz / tLen, nz = tx / tLen; // Right vector (+z when going +x!)
        const xL = curr[0] - nx * halfW, zL = curr[1] - nz * halfW;
        const xR = curr[0] + nx * halfW, zR = curr[1] + nz * halfW;
        const h = curr[2] + hOff;
        posAt(xToTh(xL), zL, h, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(xR), zR, h, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        const vCoord = accDist / uvRep;
        uvs.push(0, vCoord, 1, vCoord);
      }
      for (let i = 0; i < n - 1; i++) {
        const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
        idx.push(a, b, e, a, e, d); // upward +Y normal
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      targetArr.push(cleanGeo(g));
    }

    // Build a thick structural bridge deck box (sides + bottom soffit) & bronze rails for elevated roads
    function pushBridgeStructure(samples, halfW, deckThick = 1.45, addRails = true) {
      const n = samples.length, vTmp = new THREE.Vector3();
      const verts = [], uvs = [], idx = [];
      // 4 corners per station: 0=topL, 1=topR, 2=botR, 3=botL
      for (let i = 0; i < n; i++) {
        const prev = samples[Math.max(0, i - 1)], curr = samples[i], next = samples[Math.min(n - 1, i + 1)];
        const tx = next[0] - prev[0], tz = next[1] - prev[1], tLen = Math.hypot(tx, tz) || 1;
        const nx = -tz / tLen, nz = tx / tLen;
        const w = halfW + 0.65;
        const xL = curr[0] - nx * w, zL = curr[1] - nz * w;
        const xR = curr[0] + nx * w, zR = curr[1] + nz * w;
        const hTop = curr[2] - 0.04, hBot = curr[2] - deckThick;
        posAt(xToTh(xL), zL, hTop, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(xR), zR, hTop, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(xR), zR, hBot, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(xL), zL, hBot, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        for (let k = 0; k < 4; k++) uvs.push(k * 0.25, i * 0.2);
      }
      for (let i = 0; i < n - 1; i++) {
        const a = i * 4, b = (i + 1) * 4;
        // Right side (1,2), Bottom soffit (2,3), Left side (3,0)
        idx.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
        idx.push(a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
        idx.push(a + 3, a + 0, b + 0, a + 3, b + 0, b + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      stoneTrimGeos.push(cleanGeo(g));

      if (addRails) {
        for (const sgn of [-1, 1]) {
          const rVerts = [], rUvs = [], rIdx = [];
          for (let i = 0; i < n; i++) {
            const prev = samples[Math.max(0, i - 1)], curr = samples[i], next = samples[Math.min(n - 1, i + 1)];
            const tx = next[0] - prev[0], tz = next[1] - prev[1], tLen = Math.hypot(tx, tz) || 1;
            const nx = -tz / tLen, nz = tx / tLen;
            const rOff = sgn * (halfW + 0.42);
            const rx = curr[0] + nx * rOff, rz = curr[1] + nz * rOff;
            posAt(xToTh(rx), rz, curr[2] + 0.05, vTmp); rVerts.push(vTmp.x, vTmp.y, vTmp.z);
            posAt(xToTh(rx), rz, curr[2] + 1.05, vTmp); rVerts.push(vTmp.x, vTmp.y, vTmp.z);
            rUvs.push(0, i * 0.2, 1, i * 0.2);
          }
          for (let i = 0; i < n - 1; i++) {
            const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
            rIdx.push(a, b, e, a, e, d, a, e, b, a, d, e);
          }
          const rg = new THREE.BufferGeometry();
          rg.setAttribute("position", new THREE.Float32BufferAttribute(rVerts, 3));
          rg.setAttribute("uv", new THREE.Float32BufferAttribute(rUvs, 2));
          rg.setIndex(rIdx); rg.computeVertexNormals();
          bronzeRailGeos.push(cleanGeo(rg));
        }
      }
    }

    function addRoadSpline(pts, halfW, opts = {}) {
      const steps = opts.steps || 14;
      const samples = sampleCatmull(pts, steps, !!opts.closed);
      pushRibbonFromSamples(samples, halfW, roadGeos, opts.uvRep || 20, 0, !!opts.closed);
      if (opts.curbs !== false && !opts.elevated) {
        // Subtle crisp travertine gutter trim along ground roads
        pushRibbonFromSamples(samples, halfW + 0.85, stoneTrimGeos, 12, -0.05, !!opts.closed);
      }
      if (opts.elevated) {
        pushBridgeStructure(samples, halfW, opts.deckThick || 1.45, opts.rails !== false);
        // Auto-place tapered viaduct piers down to deck (skipping the open Arch Bridge main span!)
        let distAcc = 0, pierSpacing = opts.pierSpacing || 36;
        for (let i = 1; i < samples.length - 1; i++) {
          const a = samples[i - 1], b = samples[i];
          distAcc += Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (distAcc >= pierSpacing) {
            distAcc = 0;
            const [px, pz, ph] = b;
            const groundH = deckElev(pz, "capital");
            if (ph - groundH > 2.2 && !(opts.skipCenterPiers && Math.abs(pz) < 62)) {
              viaductPiers.push({ x: px, z: pz, hBot: groundH, hTop: ph - 0.9, w: halfW * 1.65 });
            }
          }
        }
      }
      // Register every 2nd segment for fast exact walk/drive height lookup!
      const stride = Math.max(1, Math.floor(samples.length / 42));
      for (let i = 0; i < samples.length - 1; i += stride) {
        const j = Math.min(samples.length - 1, i + stride);
        walkSegs.push({
          x0: samples[i][0], z0: samples[i][1], h0: samples[i][2],
          x1: samples[j][0], z1: samples[j][1], h1: samples[j][2],
          halfW: halfW + 1.8,
        });
      }
      return samples;
    }

    // Helper: create a flat hourglass/curved ground polygon subdivided every 20 m along x so it hugs the 2.2 km ring curvature with ZERO chord-hump!
    function addCurvedStrip(x0, x1, segs, zRangeFn, h, mat, uvScale = 0.04, order = 0) {
      const verts = [], uvs = [], idx = [], vTmp = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, x = x0 + (x1 - x0) * u;
        const [zMin, zMax] = zRangeFn(x, u);
        posAt(xToTh(x), zMin, h, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        posAt(xToTh(x), zMax, h, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
        uvs.push(x * uvScale, zMin * uvScale, x * uvScale, zMax * uvScale);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
        idx.push(a, b, e, a, e, d); // upward +Y normal
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const m = regMesh(new THREE.Mesh(g, mat), order, innerGrp);
      m.receiveShadow = true;
      return m;
    }

    // Helper: place an aligned group at Meridian (x, z, h, yaw)
    function placeGroup(x, z, h = 0, yaw = 0) {
      const grp = new THREE.Group(); grp.userData.keep = true;
      makeRingMatrix(xToTh(x), z, h, 1, 1, 1, yaw, _m4);
      grp.matrixAutoUpdate = false; grp.matrix.copy(_m4);
      innerGrp.add(grp);
      return grp;
    }

    // ====================================================================
    // 1. PURPOSEFUL 4-ROAD NETWORK, 2 ROUNDABOUTS, CLIFF DRIVES & ARCH BRIDGE
    // ====================================================================
    // 1A. West & East Welcoming S-Approaches (h = 0.18 cleanly above 0.135 green lawns!)
    const rpWest = roadProfile(xToTh(0)), rpEast = roadProfile(xToTh(1728));
    addRoadSpline([[0, rpWest.z, 0.18], [95, -14, 0.18], [178, -5, 0.18], [244, 0, 0.18]], 6.4, { steps: 10 });
    addRoadSpline([[1484, 0, 0.18], [1560, 11, 0.18], [1645, 14, 0.18], [1728, rpEast.z, 0.18]], 6.4, { steps: 10 });

    // 1B. West & East Arrival Roundabouts (x = 285 & x = 1443, R = 42 m)
    for (const rbtX of [285, 1443]) {
      const rPts = [];
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TWO_PI;
        rPts.push([rbtX + Math.cos(a) * 42, Math.sin(a) * 42, 0.19]);
      }
      addRoadSpline(rPts, 6.8, { steps: 4, closed: true });
      // Sculpted landscaped center roundabout island with travertine rim & bronze feature
      const rg = placeGroup(rbtX, 0, 0.19, 0);
      const curb = new THREE.Mesh(new THREE.CylinderGeometry(34.5, 35.4, 0.72, 32).translate(0, 0.36, 0), mats.travertine);
      const lawn = new THREE.Mesh(new THREE.CylinderGeometry(32.8, 32.8, 0.78, 32).translate(0, 0.39, 0), mats.heroGreen);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 12.5, 0.9, 24).translate(0, 0.46, 0), mats.water);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.4, 14, 8).translate(0, 7.5, 0), mats.bronze);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.38, 6, 24).rotateX(Math.PI * 0.5).translate(0, 9.5, 0), mats.bronze);
      curb.receiveShadow = lawn.receiveShadow = true;
      regMesh(curb, 0, rg); regMesh(lawn, 0, rg); regMesh(pool, 1, rg); regMesh(spire, 0, rg); regMesh(halo, 0, rg);
      // Ring of graceful trees around the roundabout garden
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TWO_PI;
        trees.push({ th: xToTh(rbtX + Math.cos(a) * 23), z: Math.sin(a) * 23, h: 0.75, s: 1.05, col: pick(palTree) });
      }
    }

    // 1C. S-Curved North Civic Boulevard (0.18 m — cleanly above lawns!)
    const northBlvdSamples = addRoadSpline([
      [312, -32, 0.18], [430, -126, 0.18], [595, -148, 0.18], [755, -112, 0.18],
      [885, -94, 0.18], [1045, -138, 0.18], [1215, -138, 0.18], [1345, -98, 0.18], [1416, -32, 0.18],
    ], 6.4, { steps: 14 });
    // North Blvd wide flanking travertine sidewalks
    pushRibbonFromSamples(northBlvdSamples, 10.6, walkGeos, 14, -0.02, false);

    // 1D. S-Curved South Market Crescent (0.18 m) -> Seamless 6.2% Climb to South Belvedere Overlook (+18 m)!
    const southMktSamples = addRoadSpline([
      [312, 32, 0.18], [435, 96, 0.18], [595, 94, 0.18], [755, 126, 0.18], [965, 136, 0.18],
    ], 6.4, { steps: 14 });
    pushRibbonFromSamples(southMktSamples, 10.4, walkGeos, 14, -0.02, false);

    const southBelvSamples = addRoadSpline([
      [965, 136, 0.18], [1045, 186, 6.2], [1140, 232, 14.5], [1248, 238, 18.0],
      [1355, 206, 12.2], [1412, 124, 4.4], [1416, 32, 0.18],
    ], 5.8, { steps: 16, elevated: true, pierSpacing: 34 });

    // 1E. North Cliff Terrace Drive (+22 m) + 5.0% West Hairpin Climb + 5.8% East Descent!
    addRoadSpline([
      [268, -39, 0.18], [185, -104, 5.4], [116, -172, 11.4], [202, -230, 17.5], [345, -244, 22.0],
    ], 5.8, { steps: 16, elevated: true, pierSpacing: 32 });
    const northCliffSamples = addRoadSpline([
      [345, -244, 22.0], [620, -248, 22.0], [864, -246, 22.0], [1120, -246, 22.0], [1355, -242, 22.0],
    ], 5.8, { steps: 16, elevated: true, pierSpacing: 40 });
    addRoadSpline([
      [1355, -242, 22.0], [1495, -210, 16.5], [1565, -132, 9.8], [1525, -55, 4.0], [1475, -28, 0.14],
    ], 5.8, { steps: 16, elevated: true, pierSpacing: 32 });

    // 1F. GRAND VALLEY ARCH BRIDGE (+20 m, 17 m clear headroom, flowing curved Y-merges at both cliffs!)
    addRoadSpline([
      [1060, -246, 22.0], [1155, -225, 21.4], [1210, -145, 20.5],
      [1232, 0, 20.0], [1232, 135, 19.3], [1222, 212, 18.4], [1165, 232, 16.4],
    ], 5.6, { steps: 16, elevated: true, deckThick: 1.65, pierSpacing: 44, skipCenterPiers: true });
    addRoadSpline([[1265, -244, 22.0], [1222, -205, 21.2], [1210, -145, 20.5]], 5.2, { steps: 10, elevated: true, deckThick: 1.5, pierSpacing: 40 });
    addRoadSpline([[1232, 135, 19.3], [1245, 212, 18.3], [1295, 228, 17.0]], 5.2, { steps: 10, elevated: true, deckThick: 1.5, pierSpacing: 40 });

    // Monumental Twin Bronze & Travertine Cathedral Arches supporting the Grand Valley Arch Bridge over East Plaza!
    {
      const ag = placeGroup(1232, 0, 0, 0);
      for (const ox of [-6.2, 6.2]) {
        // Sweeping 128 m span underside arch rising cleanly to +18.6 m with 17 m open headroom for walkers, trams & flyers!
        const archRib = new THREE.Mesh(
          new THREE.TorusGeometry(64, 1.15, 8, 36, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.29, 1).translate(ox, 0.2, 0),
          mats.travertine
        );
        const bronzeTrim = new THREE.Mesh(
          new THREE.TorusGeometry(64, 0.45, 6, 36, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.30, 1).translate(ox, 1.35, 0),
          mats.bronze
        );
        archRib.castShadow = true;
        regMesh(archRib, 0, ag); regMesh(bronzeTrim, 0, ag);
      }
      // Sculpted Travertine Bridge Abutments sitting solidly at z = ±65 m (completely clear of Meridian Square & Tram!)
      for (const az of [-65, 65]) {
        const abut = new THREE.Mesh(new THREE.BoxGeometry(14.5, 19.2, 7.5).translate(0, 9.6, az), mats.travertine);
        abut.castShadow = abut.receiveShadow = true;
        regMesh(abut, 0, ag);
      }
    }

    // 1G. Purposeful Parking Access Spurs (P1, P2, P3 Living-Roof Market, P4 Belvedere, Welcome Hall)
    addRoadSpline([[560, -145, 0.14], [560, -180, 0.14]], 4.2, { steps: 6 });
    addRoadSpline([[1102, -142, 0.14], [1102, -180, 0.14]], 4.2, { steps: 6 });
    addRoadSpline([[465, 96, 0.14], [505, 198, 0.14], [588, 208, 0.14]], 4.4, { steps: 10 });
    addRoadSpline([[920, 208, 0.14], [968, 195, 0.14], [972, 140, 0.14]], 4.4, { steps: 10 });
    addRoadSpline([[115, -14, 0.14], [128, 66, 0.14]], 4.0, { steps: 6 });

    // 1H. Dedicated Light-Electric Tramway (Flush Green-Sedum Twin Rails at h = 0.25 m cleanly above plaza & deck!)
    {
      const tramPts = [
        [0, rpWest.z + 7.5, 0.25], [175, 28, 0.25], [285, 64, 0.25], [440, 68, 0.25],
        [864, 72, 0.25], [1230, 68, 0.25], [1443, 64, 0.25], [1585, 28, 0.25], [1728, rpEast.z + 7.5, 0.25],
      ];
      const tSamples = sampleCatmull(tramPts, 14, false);
      pushRibbonFromSamples(tSamples, 3.2, tramGeos, 7.0, 0.02, false);
      // 2 Explicit Flush Signalized Tram Crossings outside West & East Roundabouts
      for (const [cx, cz] of [[375, 67], [1392, 65]]) {
        const xg = placeGroup(cx, cz, 0.22, 0);
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 8.2), mats.travertine), 0, xg);
        for (const sx of [-5.4, 5.4]) for (const sz of [-4.4, 4.4]) {
          regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.8, 6).translate(sx, 1.4, sz), mats.bronze), 0, xg);
          regMesh(new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5).translate(sx, 2.95, sz), mats.lampGlow), 0, xg);
        }
      }
    }

    // 1I. Explicit Paved Stone Walking Paths (Connecting P1-P5, Cliffs, Market Passages & Tram to Meridian Square!)
    const walkPathDefs = [
      [[560, -244, 22], [560, -182, 0.22], [560, -82, 0.24]],
      [[864, -244, 22], [864, -150, 0.22], [864, -56, 0.24]],
      [[1102, -244, 22], [1102, -182, 0.22], [1102, -82, 0.24]],
      [[1115, -210, 12], [1245, -196, 0.22], [1315, -175, 0.22]],
      [[755, -152, 0.22], [755, -112, 0.22], [818, -42, 0.24]],
      [[615, 206, 0.22], [615, 148, 0.22], [615, 70, 0.24], [615, 20, 0.24]],
      [[745, 206, 0.22], [745, 152, 0.22], [745, 72, 0.24], [818, 34, 0.24]],
      [[872, 206, 0.22], [872, 158, 0.22], [872, 72, 0.24], [864, 54, 0.24]],
      [[1245, 252, 18], [1165, 205, 8.5], [1110, 155, 2.5], [1085, 70, 0.24]],
      [[260, 266, 28.2], [615, 266, 28.2], [872, 266, 28.2], [1185, 266, 28.2]], // Car-Free South Hill Garden Walk!
    ];
    walkPathDefs.forEach((pts) => {
      const s = sampleCatmull(pts, 8, false);
      pushRibbonFromSamples(s, 3.2, walkGeos, 10, 0.04, false);
    });

    // Bake merged roads, curbs, railings, tramways, walkways & viaduct piers (ULTRA LOW DRAW CALLS!)
    if (roadGeos.length) {
      const rm = regMesh(new THREE.Mesh(mergeGeometries(roadGeos), mats.road), 0, innerGrp);
      rm.receiveShadow = true;
    }
    if (tramGeos.length) {
      const tm = regMesh(new THREE.Mesh(mergeGeometries(tramGeos), mats.tramBed), 0, innerGrp);
      tm.receiveShadow = true;
    }
    if (walkGeos.length) {
      const wm = regMesh(new THREE.Mesh(mergeGeometries(walkGeos), mats.promenade), 0, innerGrp);
      wm.receiveShadow = true;
    }
    if (stoneTrimGeos.length) {
      const sm = regMesh(new THREE.Mesh(mergeGeometries(stoneTrimGeos), mats.travertine), 0, innerGrp);
      sm.castShadow = sm.receiveShadow = true;
    }
    if (bronzeRailGeos.length) {
      regMesh(new THREE.Mesh(mergeGeometries(bronzeRailGeos), mats.bronze), 0, innerGrp);
    }
    if (viaductPiers.length) {
      const pShaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.15, 1.55, 1, 8).translate(0, 0.5, 0), mats.travertine, viaductPiers.length);
      const pCap = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, 1.15, 1), mats.travertine, viaductPiers.length);
      pShaft.castShadow = pShaft.receiveShadow = true;
      viaductPiers.forEach((p, i) => {
        const ph = Math.max(1.5, p.hTop - p.hBot);
        makeRingMatrix(xToTh(p.x), p.z, p.hBot - 0.5, 1, ph + 0.5, 1, 0, _m4); pShaft.setMatrixAt(i, _m4);
        makeRingMatrix(xToTh(p.x), p.z, p.hTop - 0.45, 1, 1, p.w, 0, _m4); pCap.setMatrixAt(i, _m4);
      });
      pShaft.instanceMatrix.needsUpdate = pCap.instanceMatrix.needsUpdate = true;
      regMesh(pShaft, 0, innerGrp); regMesh(pCap, 0, innerGrp);
    }

    // ====================================================================
    // 2. CAR-FREE HOURGLASS MERIDIAN SQUARE, PARK LAWNS, WATER PAVILION & RILLS
    // ====================================================================
    {
      // Lush landscaped green park lawns covering the outer valley aprons (h = 0.135 cleanly clears 38a's 0.105 m deck chord sag!)
      addCurvedStrip(20, 415, 28, (x) => [-218, -58 - Math.max(0, 340 - x) * 0.08], 0.135, mats.heroGreen, 0.025, 0);
      addCurvedStrip(20, 415, 28, (x) => [56, 218], 0.135, mats.heroGreen, 0.025, 0);
      addCurvedStrip(1320, 1710, 28, () => [-218, -68], 0.135, mats.heroGreen, 0.025, 0);
      addCurvedStrip(1320, 1710, 28, () => [68, 218], 0.135, mats.heroGreen, 0.025, 0);
      addCurvedStrip(985, 1215, 18, () => [88, 192], 0.15, mats.heroGreen, 0.03, 0); // South Amphitheater Park lawn!

      // Organic Hourglass Car-Free Meridian Square travertine plaza (+0.22 m, subdivided every 18 m -> ZERO chord hump!)
      addCurvedStrip(440, 1292, 48, (x) => {
        // Taper gracefully at west (x=440) and east (x=1292) ends while matching North Blvd & South Market S-curves!
        const endW = Math.min(1, (x - 440) / 110);
        const endE = Math.min(1, (1292 - x) / 110);
        const cap = Math.sqrt(Math.max(0.08, Math.min(endW, endE)));
        const zNorth = (-98 + Math.exp(-Math.pow((x - 864) / 150, 2)) * 22) * cap;
        const zSouth = (82 + Math.exp(-Math.pow((x - 880) / 190, 2)) * 16) * cap;
        return [zNorth, zSouth];
      }, 0.22, mats.promenade, 0.055, 0);

      // Spawn Foreground Medallion at x = 710, z = 0 (facing East through Pavilion -> Arch Bridge -> East Gate -> Spoke 1!)
      const spg = placeGroup(710, 0, 0.25, 0);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(4.4, 5.2, 32).rotateX(-Math.PI * 0.5).translate(0, 0.04, 0), mats.bronze), 0, spg);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(9.2, 10.8, 32).rotateX(-Math.PI * 0.5).translate(0, 0.03, 0), mats.truss), 0, spg);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(14.0, 14.5, 32).rotateX(-Math.PI * 0.5).translate(0, 0.04, 0), mats.bronze), 0, spg);
      for (const sgn of [-1, 1]) {
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.72, 16).translate(8, 0.36, sgn * 14.5), mats.travertine);
        const seat = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.24, 6, 16).rotateX(Math.PI * 0.5).translate(8, 0.55, sgn * 14.5), mats.oak);
        const bush = new THREE.Mesh(shrubGeo, mats.heroGreen);
        bush.position.set(8, 0.65, sgn * 14.5); bush.scale.set(1.5, 1.35, 1.5);
        wall.castShadow = wall.receiveShadow = true;
        regMesh(wall, 0, spg); regMesh(seat, 0, spg); regMesh(bush, 0, spg);
      }

      // Twin Reflective Water Rills West (x = 555..760) & East (x = 968..1173) leading straight to Water Pavilion!
      for (const [rx0, rx1] of [[560, 775], [953, 1170]]) {
        const rLen = rx1 - rx0, rMid = (rx0 + rx1) * 0.5;
        const rg = placeGroup(rMid, 0, 0.24, 0);
        for (const rz of [-8.6, 8.6]) {
          const curb = new THREE.Mesh(new THREE.BoxGeometry(rLen, 0.38, 3.8).translate(0, 0.19, rz), mats.travertine);
          const water = new THREE.Mesh(new THREE.BoxGeometry(rLen - 1.4, 0.26, 2.7).translate(0, 0.25, rz), mats.water);
          const strip = new THREE.Mesh(new THREE.BoxGeometry(rLen - 1.6, 0.08, 0.18).translate(0, 0.36, rz + (rz > 0 ? -1.2 : 1.2)), mats.lampGlow);
          curb.receiveShadow = true;
          regMesh(curb, 0, rg); regMesh(water, 1, rg); regMesh(strip, 0, rg);
        }
      }

      // Signature Circular Water Pavilion right at Meridian Center (x = 864, z = 0, directly below Sky-Oculus Halo!)
      const wp = placeGroup(864, 0, 0.24, 0);
      for (let st = 0; st < 3; st++) {
        const step = new THREE.Mesh(new THREE.CylinderGeometry(42 - st * 2.2, 43.2 - st * 2.2, 0.44, 36).translate(0, 0.22 + st * 0.32, 0), mats.travertine);
        step.receiveShadow = true; regMesh(step, 0, wp);
      }
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(35.8, 35.8, 0.52, 36).translate(0, 0.72, 0), mats.water), 1, wp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(35.9, 0.24, 6, 40).rotateX(Math.PI * 0.5).translate(0, 0.96, 0), mats.hubGlow), 1, wp);
      const isl = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17.6, 1.38, 28).translate(0, 0.70, 0), mats.travertine);
      isl.receiveShadow = true; regMesh(isl, 0, wp);
      // 4 Oak & Glass Footbridges connecting the island cardinally (East, West, North, South)
      for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        const bg = new THREE.Group(); bg.rotation.y = ang;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.42, 6.2).translate(26.5, 1.18, 0), mats.oak);
        deck.castShadow = deck.receiveShadow = true; regMesh(deck, 0, bg);
        for (const rz of [-2.95, 2.95]) {
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.96, 0.14).translate(26.5, 1.82, rz), mats.archGlass), 1, bg);
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.12, 0.22).translate(26.5, 2.34, rz), mats.bronze), 0, bg);
        }
        wp.add(bg);
      }
      // Bronze Oculus Canopy Ring & Lush Hero Specimen Tree on the Pavilion Island
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(13.8, 0.65, 8, 32).rotateX(Math.PI * 0.5).translate(0, 8.6, 0), mats.bronze), 0, wp);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TWO_PI;
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 8.2, 6).translate(Math.cos(a) * 13.8, 4.4, Math.sin(a) * 13.8), mats.bronze), 0, wp);
      }
      const pTrunk = new THREE.Mesh(treeTrunkGeo, mats.bark); pTrunk.position.set(0, 1.35, 0); pTrunk.scale.set(1.5, 1.55, 1.5); pTrunk.castShadow = true; regMesh(pTrunk, 0, wp);
      const pCan = new THREE.Mesh(treeCanopyGeo, mats.heroGreen); pCan.position.set(0, 1.35, 0); pCan.scale.set(1.5, 1.55, 1.5); pCan.castShadow = true; regMesh(pCan, 0, wp);

      // Multimodal Transit Hall (Keel-Transit Subway Escalators + Tram West Transfer at x = 499, z = 0)
      const thg = placeGroup(499, 0, 0.24, 0);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(64, 0.9, 26).translate(0, 0.45, 0), mats.travertine), 0, thg);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(36, 0.35, 14).translate(0, 0.68, 0), mats.stationGlow), 1, thg);
      for (let a = -28; a <= 28; a += 9.3) {
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.42, 6, 20, Math.PI).rotateY(Math.PI * 0.5).scale(1, 1.05, 1).translate(a, 0.85, 0), mats.bronze), 0, thg);
      }
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(12.0, 12.0, 58, 16, 1, true, 0, Math.PI).rotateZ(Math.PI * 0.5).scale(1, 1.05, 1).translate(0, 0.85, 0), mats.glassVault), 1, thg);
      for (const ez of [-3.4, 3.4]) {
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(16, 0.55, 2.2).rotateZ(-0.32).translate(10, -1.6, ez), mats.bronze), 0, thg);
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(16, 0.55, 2.2).rotateZ(0.32).translate(-10, -1.6, ez), mats.bronze), 0, thg);
      }
    }

    // ====================================================================
    // 3. PARKING COURTS (P1-P5), P3 LIVING-ROOF PERGOLA & 2 HILLSIDE GLASS LIFTS
    // ====================================================================
    // P1 Med-Bay/Sail Courtyard Lot & P2 Twin-Blade/School Lot (Tree-shaded stone parking bays!)
    for (const [px, pz, pw, pd] of [[560, -182, 58, 34], [1102, -182, 58, 34]]) {
      const pg = placeGroup(px, pz, 0.14, 0);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.24, pd).translate(0, 0.12, 0), mats.road);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(pw + 2.4, 0.38, pd + 2.4).translate(0, 0.08, 0), mats.travertine);
      pad.receiveShadow = rim.receiveShadow = true;
      regMesh(rim, 0, pg); regMesh(pad, 0, pg);
      // Warm timber solar-shade trellis bays
      for (let bx = -pw * 0.34; bx <= pw * 0.34; bx += 12) {
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.28, 12).translate(bx, 3.6, -pd * 0.22), mats.oak), 0, pg);
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 6).translate(bx, 1.8, -pd * 0.22), mats.bronze), 0, pg);
      }
      trees.push({ th: xToTh(px - pw * 0.42), z: pz + pd * 0.36, h: 0.2, s: 1.0, col: pick(palTree) });
      trees.push({ th: xToTh(px + pw * 0.42), z: pz + pd * 0.36, h: 0.2, s: 1.0, col: pick(palTree) });
    }

    // P3 Living-Roof Market Parking Pergola (x = 588..920, z = +208 — shaded green garden roof overhead!)
    {
      const pg = placeGroup(754, 208, 0.14, 0);
      const base = new THREE.Mesh(new THREE.BoxGeometry(324, 0.24, 34).translate(0, 0.12, 0), mats.road);
      base.receiveShadow = true; regMesh(base, 0, pg);
      // 3 Landscaped Living-Roof Pergola Roof Bays with open green courtyard lightwells lining up with Market passages!
      for (const [bx, bw] of [[-110, 92], [0, 96], [110, 92]]) {
        const roof = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.65, 30).translate(bx, 4.4, 0), mats.oak);
        const green = new THREE.Mesh(new THREE.BoxGeometry(bw - 3, 0.55, 27).translate(bx, 4.95, 0), mats.heroGreen);
        roof.castShadow = roof.receiveShadow = green.receiveShadow = true;
        regMesh(roof, 0, pg); regMesh(green, 0, pg);
        for (const cx of [-bw * 0.42, 0, bw * 0.42]) {
          for (const cz of [-12, 12]) {
            regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.4, 6).translate(bx + cx, 2.2, cz), mats.travertine), 0, pg);
          }
        }
      }
    }

    // P4 South Belvedere Scenic Overlook Parking Terrace (+18 m at x = 1255, z = +252!)
    {
      const p4 = placeGroup(1255, 252, 18.0, 0);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(92, 1.4, 24).translate(0, -0.7, 0), mats.travertine);
      const lot = new THREE.Mesh(new THREE.BoxGeometry(86, 0.14, 18).translate(0, 0.07, 0), mats.road);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(92, 1.05, 0.35).translate(0, 0.55, -11.6), mats.bronze);
      const glassR = new THREE.Mesh(new THREE.BoxGeometry(91, 0.95, 0.12).translate(0, 0.52, -11.6), mats.archGlass);
      deck.castShadow = deck.receiveShadow = lot.receiveShadow = true;
      regMesh(deck, 0, p4); regMesh(lot, 0, p4); regMesh(rail, 0, p4); regMesh(glassR, 1, p4);
      for (const px of [-36, 0, 36]) {
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 18, 8).translate(px, -9.5, 0), mats.travertine), 0, p4);
      }
    }

    // P5 North Cliff Terrace Pull-In Bays (+22 m at x = 540, 864, 1125, z = -256)
    for (const px of [540, 864, 1125]) {
      const p5 = placeGroup(px, -256, 22.0, 0);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(58, 1.2, 14).translate(0, -0.6, 0), mats.travertine);
      const lot = new THREE.Mesh(new THREE.BoxGeometry(54, 0.14, 11).translate(0, 0.07, 0), mats.road);
      deck.receiveShadow = lot.receiveShadow = true;
      regMesh(deck, 0, p5); regMesh(lot, 0, p5);
    }

    // 2 Panoramic Glass Hillside Inclinator Lifts (connecting P3 Market Lot -> Car-Free South Hill Villas!)
    for (const lx of [615, 872]) {
      const lg = placeGroup(lx, 244, 0, 0);
      // Inclined glass-and-bronze track climbing smoothly from (z = -20, h = 0.4) up to (z = +22, h = 28.5)!
      const slopeLen = Math.hypot(42, 28.2), slopeAng = Math.atan2(28.2, 42);
      const track = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.8, slopeLen).rotateX(-slopeAng).translate(0, 14.3, 1), mats.bronze);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, slopeLen).rotateX(-slopeAng).translate(0, 16.5, 1), mats.archGlass);
      const car = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 5.2).translate(0, 15.8, 1), mats.travertine);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 5.4).translate(0, 14.4, 1), mats.hubGlow);
      regMesh(track, 0, lg); regMesh(tube, 1, lg); regMesh(car, 0, lg); regMesh(glow, 1, lg);
    }

    // ====================================================================
    // 4. CURVED GROUND ARCHITECTURE, GATEWAYS, AMPHITHEATER PARK & CLIFF HOMES
    // ====================================================================
    // 4A. Westgate Arrival Arch (x = 95, 38 m tall sculpted gateway!) + Cypress Groves + Welcome Hall
    {
      const wg = placeGroup(95, -14, 0, 0);
      // Twin tapered travertine pylons + soaring bronze-trimmed arrival arch spanning the road!
      for (const sz of [-18, 18]) {
        const pyl = new THREE.Mesh(new THREE.BoxGeometry(7.5, 34, 6.2).translate(0, 17, sz), mats.travertine);
        pyl.castShadow = pyl.receiveShadow = true; regMesh(pyl, 0, wg);
      }
      const archTop = new THREE.Mesh(new THREE.TorusGeometry(18, 2.1, 8, 24, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.72, 1).translate(0, 26, 0), mats.travertine);
      const archGlow = new THREE.Mesh(new THREE.TorusGeometry(17.5, 0.35, 6, 24, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.72, 1).translate(0, 25.5, 0), mats.lampGlow);
      archTop.castShadow = true; regMesh(archTop, 0, wg); regMesh(archGlow, 0, wg);

      // Welcome Hall (x = 136, z = +100)
      const wh = placeGroup(136, 100, 0.14, 0.12);
      const wBody = new THREE.Mesh(new THREE.BoxGeometry(74, 16, 36).translate(0, 8, 0), mats.travertine);
      const wRoof = new THREE.Mesh(new THREE.BoxGeometry(78, 1.4, 40).translate(0, 16.5, 0), mats.oak);
      const wGlass = new THREE.Mesh(new THREE.BoxGeometry(74.8, 11, 36.8).translate(0, 7.5, 0), mats.shopfront);
      wBody.castShadow = wBody.receiveShadow = true;
      regMesh(wBody, 0, wh); regMesh(wRoof, 0, wh); regMesh(wGlass, 0, wh);
      greenRoofs.push({ th: xToTh(136), z: 100, h: 17.5, sx: 70, sy: 1.2, sz: 34, yaw: 0.12, col: pick(palTree) });
    }

    // 4B. Curved Grand Civic Council Hall (sweeping crescent at x = 748, z = -182 facing Water Pavilion!)
    {
      const cg = placeGroup(748, -184, 0.18, -0.22);
      const baseSteps = new THREE.Mesh(new THREE.CylinderGeometry(52, 56, 2.2, 24, 1, false, -0.9, 1.8).translate(0, 1.1, 22), mats.travertine);
      baseSteps.receiveShadow = true; regMesh(baseSteps, 0, cg);
      // Curved multi-tier travertine & glass crescent council building (58 m tall with terraced sunset rotunda!)
      for (let i = -3; i <= 3; i++) {
        const ang = i * 0.24, rC = 44;
        const bx = Math.sin(ang) * rC * 1.9, bz = -Math.cos(ang) * rC + 28;
        const segH = 44 + (3 - Math.abs(i)) * 7;
        const blk = new THREE.Mesh(new THREE.BoxGeometry(27, segH, 24).rotateY(-ang * 0.7).translate(bx, segH * 0.5, bz), mats.travertine);
        const gls = new THREE.Mesh(new THREE.BoxGeometry(27.6, segH * 0.78, 24.6).rotateY(-ang * 0.7).translate(bx, segH * 0.54, bz), mats.curtainGlass);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(28.5, 1.6, 25.5).rotateY(-ang * 0.7).translate(bx, segH + 0.8, bz), mats.oak);
        blk.castShadow = blk.receiveShadow = true;
        regMesh(blk, 0, cg); regMesh(gls, 0, cg); regMesh(cap, 0, cg);
      }
      // Curved Bronze Colonnade Pillars facing the Water Pavilion
      for (let i = -6; i <= 6; i++) {
        const ang = i * 0.14;
        const px = Math.sin(ang) * 95, pz = -Math.cos(ang) * 42 + 44;
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 15, 8).translate(px, 7.5, pz), mats.travertine), 0, cg);
      }
    }

    // 4C. Curved South Market Crescents West & East + Open Circular Café Piazza (x = 745, z = +150)!
    const awnings = [], cafeSets = [], shadeCanopies = [];
    {
      const marketBays = [
        // West Crescent hugging South Market S-curve
        [520, 128, 0.04], [562, 128, 0.08], [604, 132, 0.14], [646, 138, 0.18], [688, 146, 0.20],
        // East Crescent hugging South Market S-curve (leaving open Circular Café Piazza at x = 745!)
        [802, 162, 0.08], [844, 165, 0.05], [886, 167, 0.03], [928, 168, 0.02],
      ];
      marketBays.forEach(([mx, mz, yaw], idx) => {
        const mg = placeGroup(mx, mz, 0.16, yaw);
        const h = 22 + (idx % 3) * 5;
        const body = new THREE.Mesh(new THREE.BoxGeometry(38, h, 26).translate(0, h * 0.5, 0), mats.travertine);
        const shop = new THREE.Mesh(new THREE.BoxGeometry(38.5, 7.2, 26.5).translate(0, 3.8, 0), mats.shopfront);
        const gls = new THREE.Mesh(new THREE.BoxGeometry(38.4, h - 10, 26.4).translate(0, 8.5 + (h - 10) * 0.5, 0), mats.curtainGlass);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(39.4, 1.3, 27.6).translate(0, h + 0.65, 0), mats.oak);
        const grn = new THREE.Mesh(new THREE.BoxGeometry(36.5, 0.9, 24.5).translate(0, h + 1.5, 0), mats.heroGreen);
        body.castShadow = body.receiveShadow = true;
        regMesh(body, 0, mg); regMesh(shop, 0, mg); regMesh(gls, 0, mg); regMesh(roof, 0, mg); regMesh(grn, 0, mg);
        // Arched Mediterranean colonnade columns fronting the boulevard!
        for (let cx = -15; cx <= 15; cx += 6) {
          regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 7.6, 6).translate(cx, 3.8, -14.2), mats.travertine), 0, mg);
        }
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(38, 1.1, 2.8).translate(0, 7.8, -13.8), mats.travertine), 0, mg);
        awnings.push({ th: xToTh(mx), z: mz - 15.2, h: 4.5, yaw: 0, col: pick(palAwning) });
        cafeSets.push({ th: xToTh(mx - 8), z: mz - 17.5, h: 0.24, yaw: 0.3 });
        cafeSets.push({ th: xToTh(mx + 8), z: mz - 17.5, h: 0.24, yaw: -0.4 });
      });

      // Open Circular Café Piazza right at the curve apex (x = 745, z = +150)!
      const cp = placeGroup(745, 150, 0.22, 0);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(24, 24.8, 0.4, 28).translate(0, 0.2, 0), mats.promenade);
      const fnt = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.2, 0.9, 20).translate(0, 0.55, 0), mats.travertine);
      const fw = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 0.85, 20).translate(0, 0.65, 0), mats.water);
      disc.receiveShadow = true; regMesh(disc, 0, cp); regMesh(fnt, 0, cp); regMesh(fw, 1, cp);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TWO_PI;
        cafeSets.push({ th: xToTh(745 + Math.cos(a) * 14), z: 150 + Math.sin(a) * 14, h: 0.42, yaw: a });
        shadeCanopies.push({ th: xToTh(745 + Math.cos(a) * 14), z: 150 + Math.sin(a) * 14, h: 0.42, yaw: a });
      }
    }

    // 4D. Uninterrupted South Amphitheater Park (x = 1110, z = +148 — flows straight down to East Water Rill!)
    {
      const am = placeGroup(1110, 148, 0.2, 0);
      for (let tier = 0; tier < 6; tier++) {
        const rIn = 18 + tier * 7.2, rOut = rIn + 6.4, thY = tier * 1.15;
        const arc = new THREE.Mesh(
          new THREE.CylinderGeometry(rOut, rOut + 0.6, 1.15, 22, 1, false, -0.85, 1.7).translate(0, thY + 0.58, -12),
          tier % 2 ? mats.heroGreen : mats.travertine
        );
        arc.receiveShadow = true; regMesh(arc, 0, am);
      }
      // Acoustic stage shell at the bottom facing the terraced seats
      const stage = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 14.2, 0.9, 20).translate(0, 0.45, -36), mats.oak);
      const shell = new THREE.Mesh(new THREE.TorusGeometry(13, 1.1, 6, 18, Math.PI).translate(0, 0.6, -42), mats.travertine);
      stage.receiveShadow = true; regMesh(stage, 0, am); regMesh(shell, 0, am);
    }

    // 4E. East Garden School & Youth Courts (x = 1341, z = -184) + East Botanical Glass Conservatory (x = 1615, z = -82)
    {
      const sg = placeGroup(1341, -184, 0.16, 0);
      const sch = new THREE.Mesh(new THREE.BoxGeometry(92, 18, 30).translate(0, 9, 0), mats.travertine);
      const sGl = new THREE.Mesh(new THREE.BoxGeometry(92.6, 12, 30.6).translate(0, 9.5, 0), mats.curtainGlass);
      const sRf = new THREE.Mesh(new THREE.BoxGeometry(95, 1.4, 34).translate(0, 18.6, 0), mats.oak);
      const court = new THREE.Mesh(new THREE.BoxGeometry(72, 0.24, 34).translate(0, 0.12, 34), mats.heroGreen);
      sch.castShadow = sch.receiveShadow = court.receiveShadow = true;
      regMesh(sch, 0, sg); regMesh(sGl, 0, sg); regMesh(sRf, 0, sg); regMesh(court, 0, sg);

      // East Botanical Glass Conservatory Dome (welcoming East Exit!)
      const cg = placeGroup(1615, -82, 0.16, 0);
      const cBase = new THREE.Mesh(new THREE.CylinderGeometry(42, 44, 4.5, 24).scale(1.25, 1, 0.72).translate(0, 2.25, 0), mats.travertine);
      const cDome = new THREE.Mesh(new THREE.SphereGeometry(41, 24, 14, 0, TWO_PI, 0, Math.PI * 0.5).scale(1.25, 0.72, 0.72).translate(0, 4.2, 0), mats.glassVault);
      const cRib = new THREE.Mesh(new THREE.TorusGeometry(41, 0.65, 6, 28, Math.PI).scale(1.25, 0.72, 1).translate(0, 4.2, 0), mats.bronze);
      cBase.receiveShadow = true; regMesh(cBase, 0, cg); regMesh(cDome, 1, cg); regMesh(cRib, 0, cg);
      trees.push({ th: xToTh(1600), z: -82, h: 4.2, s: 1.5, col: pick(palTree) });
      trees.push({ th: xToTh(1630), z: -82, h: 4.2, s: 1.35, col: pick(palTree) });
    }

    // 4F. North Cliff Homes (+22..+62 m, 4 sunlit clusters) & Car-Free South Hillside Villas (+28..+58 m)
    {
      const cliffSpecs = [
        // North Cliff Terraces (drive-up +22 m, perched on the +28 m shelf at z = -278 m)
        [355, -278, 72, 34, 28], [445, -278, 78, 42, 28],
        [635, -278, 86, 46, 28], [735, -278, 82, 38, 28],
        [950, -278, 74, 40, 28], [1035, -278, 72, 34, 28],
        [1215, -278, 80, 44, 28], [1310, -278, 76, 36, 28],
        // Car-Free South Hillside Garden Villas (Cinque Terre terraced clusters at z = +280 m)
        [315, 280, 68, 28, 26], [395, 280, 74, 34, 26], [485, 280, 76, 30, 26],
        [665, 280, 70, 32, 26], [835, 280, 76, 36, 26], [925, 280, 72, 28, 26],
      ];
      const cStone = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.warmStone, cliffSpecs.length);
      const cGlass = new THREE.InstancedMesh(new THREE.BoxGeometry(1.01, 0.80, 1.01), mats.curtainGlass, cliffSpecs.length);
      cStone.castShadow = cStone.receiveShadow = true;
      cliffSpecs.forEach(([cx, cz, sx, sy, sz], i) => {
        const baseH = 28.0;
        makeRingMatrix(xToTh(cx), cz, baseH + sy * 0.5, sx, sy, sz, 0, _m4);
        cStone.setMatrixAt(i, _m4); cGlass.setMatrixAt(i, _m4);
        cStone.setColorAt(i, tmpColor.setHex(pick(palWall)));
        greenRoofs.push({ th: xToTh(cx), z: cz, h: baseH + sy + 0.7, sx: sx * 0.92, sy: 1.2, sz: sz * 0.9, yaw: 0, col: pick(palTree) });
        windows.push({ th: xToTh(cx), z: cz, h: baseH + sy * 0.52, sx: sx + 0.6, sy: sy * 0.76, sz: sz + 0.6, yaw: 0 });
      });
      cStone.instanceMatrix.needsUpdate = cGlass.instanceMatrix.needsUpdate = true;
      if (cStone.instanceColor) cStone.instanceColor.needsUpdate = true;
      regMesh(cStone, 0, innerGrp); regMesh(cGlass, 0, innerGrp);
    }

    // ====================================================================
    // 5. THE 4 HERO 380 m VERTICAL FLIGHT LANDMARKS (v4 SKY LAYER!)
    //    80%+ of the 380 m glass dome stays open — pure sculptural drama!
    // ====================================================================
    // Helper: sleek Flyer Landing Pad (H1-H4) with calm glowing ring & bronze apron
    function addFlyerPad(parent, x, y, z, radius = 14) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, 1.5, 24).translate(x, y, z), mats.travertine);
      const apron = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.16, 24).translate(x, y + 0.82, z), mats.road);
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.68, radius * 0.80, 28).rotateX(-Math.PI * 0.5).translate(x, y + 0.95, z), mats.hubGlow);
      const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.16, 0.08, radius * 0.78).translate(x - radius * 0.28, y + 0.96, z), mats.lampGlow);
      const hBar2 = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.16, 0.08, radius * 0.78).translate(x + radius * 0.28, y + 0.96, z), mats.lampGlow);
      const hCross = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.58, 0.08, radius * 0.16).translate(x, y + 0.96, z), mats.lampGlow);
      pad.castShadow = pad.receiveShadow = true;
      regMesh(pad, 0, parent); regMesh(apron, 0, parent); regMesh(ring, 1, parent);
      regMesh(hBar1, 0, parent); regMesh(hBar2, 0, parent); regMesh(hCross, 0, parent);
    }

    // LANDMARK 1 — West Sail & Med-Bay Tower (185 m tall at x = 449, z = -182, angled -12 deg + H1 Pad at +85 m!)
    {
      const ws = placeGroup(449, -182, 0.16, -0.21);
      // 4 sculpted tapering curved-sail tiers rising cleanly to 185 m!
      const tiers = [
        [0, 52, 46, 28], [52, 106, 38, 24], [106, 152, 29, 19], [152, 185, 19, 13],
      ];
      tiers.forEach(([y0, y1, rx, rz], ti) => {
        const th = y1 - y0, ym = (y0 + y1) * 0.5;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.88, rx, th, 20).scale(1, 1, rz / rx).translate(0, ym, 0), mats.travertine);
        const gls = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.90, rx * 1.02, th * 0.86, 20).scale(1, 1, rz / rx).translate(0, ym, 0), mats.curtainGlass);
        const trim = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.95, rx * 0.95, 1.4, 20).scale(1, 1, rz / rx).translate(0, y1, 0), mats.bronze);
        const grn = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.84, rx * 0.84, 1.0, 20).scale(1, 1, rz / rx).translate(0, y1 + 0.9, 0), mats.heroGreen);
        body.castShadow = body.receiveShadow = true;
        regMesh(body, 0, ws); regMesh(gls, 0, ws); regMesh(trim, 0, ws);
        if (ti < 3) regMesh(grn, 0, ws);
      });
      // Med-Bay Podium Base & Red Beacon Fin
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(88, 12, 48).translate(0, 6, 0), mats.shopfront), 0, ws);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6).translate(0, 187.5, 0), mats.beaconRed), 0, ws);
      // Cantilevered H1 Med-Bay Emergency Flyer Landing Pad at +85 m facing South into the open valley!
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(16, 2.6, 28).translate(18, 84, 22), mats.bronze), 0, ws);
      addFlyerPad(ws, 18, 85.4, 34, 14.5);
      windows.push({ th: xToTh(449), z: -182, h: 78, sx: 68, sy: 130, sz: 42, yaw: -0.21 });
    }

    // LANDMARK 2 — Twin-Blade Needle's Eye Tower (215 m tall at x = 975, z = -186, REAL 56 x 66 m Fly-Through Void + H2 Pad at +110 m!)
    {
      const tb = placeGroup(975, -186, 0.16, 0.16);
      // Shared Warm Travertine Podium (0..22 m)
      const pod = new THREE.Mesh(new THREE.BoxGeometry(128, 22, 52).translate(0, 11, 0), mats.travertine);
      const podShop = new THREE.Mesh(new THREE.BoxGeometry(129, 9.5, 53).translate(0, 5.2, 0), mats.shopfront);
      pod.castShadow = pod.receiveShadow = true; regMesh(pod, 0, tb); regMesh(podShop, 0, tb);

      // Left & Right Curved Tapered Blades rising to 215 m — separated by a HUGE 56 m CLEAR OPEN PORTAL!
      for (const sgn of [-1, 1]) {
        const bx = sgn * 44; // Inner edges at ±28 m -> 56 m WIDE CLEAR FLY-THROUGH VOID!
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(32, 95, 42).translate(bx, 22 + 47.5, 0), mats.travertine);
        const g1 = new THREE.Mesh(new THREE.BoxGeometry(32.8, 88, 42.8).translate(bx, 22 + 47.5, 0), mats.curtainGlass);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(27, 98, 36).translate(bx * 0.96, 117 + 49, 0), mats.travertine);
        const g2 = new THREE.Mesh(new THREE.BoxGeometry(27.8, 92, 36.8).translate(bx * 0.96, 117 + 49, 0), mats.curtainGlass);
        const crown = new THREE.Mesh(new THREE.BoxGeometry(22, 5.5, 30).translate(bx * 0.94, 216, 0), mats.bronze);
        b1.castShadow = b1.receiveShadow = b2.castShadow = true;
        regMesh(b1, 0, tb); regMesh(g1, 0, tb); regMesh(b2, 0, tb); regMesh(g2, 0, tb); regMesh(crown, 0, tb);
        // Subtle warm architectural portal edge glow framing the Needle's Eye!
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(0.6, 66, 2.2).translate(sgn * 27.6, 130, 0), mats.lampGlow), 0, tb);
      }
      // Lower Garden Sky-Bridge (+95 m) & Upper Garden Sky-Bridge (+165 m) carving the 56 x 66 m Needle's Eye Portal!
      for (const bh of [95, 165]) {
        const br = new THREE.Mesh(new THREE.BoxGeometry(62, 4.2, 34).translate(0, bh, 0), mats.travertine);
        const brG = new THREE.Mesh(new THREE.BoxGeometry(58, 1.4, 30).translate(0, bh + 2.6, 0), mats.heroGreen);
        // Calm warm architectural edge accent strip (NEVER a giant glowing slab at night!)
        for (const ez of [-17.1, 17.1]) {
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(56, 0.42, 0.45).translate(0, bh - 1.6, ez), mats.lampGlow), 0, tb);
        }
        br.castShadow = br.receiveShadow = true;
        regMesh(br, 0, tb); regMesh(brG, 0, tb);
        for (const tx of [-18, 0, 18]) {
          trees.push({ th: xToTh(975 + tx), z: -186, h: bh + 2.8, s: 1.05, col: pick(palTree) });
        }
      }
      // Cantilevered H2 Sky-Café Flyer Pad (+110 m) jutting South toward Meridian Square!
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(20, 2.6, 26).translate(-44, 108.5, 28), mats.bronze), 0, tb);
      addFlyerPad(tb, -44, 110, 38, 14);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6).translate(42, 220, 0), mats.beaconRed), 0, tb);
      windows.push({ th: xToTh(975), z: -186, h: 64, sx: 118, sy: 68, sz: 44, yaw: 0.16 });
    }

    // LANDMARK 3 — South Waterfall Botanical Spire (165 m at x = 745, z = +268) + Hanging Sky-Garden Ribbon (+125 m)!
    {
      const sw = placeGroup(745, 268, 28.0, 0);
      // Solid travertine cliff foundation pedestal anchoring cleanly down into the +11 m terrace (ZERO overhang gap!)
      const found = new THREE.Mesh(new THREE.CylinderGeometry(34.5, 36.5, 18.5, 18).translate(0, -9.2, 0), mats.travertine);
      found.castShadow = found.receiveShadow = true; regMesh(found, 0, sw);
      // 5 stepped vertical-forest spiral tiers rising +137 m above the +28 m terrace -> +165 m total!
      const spireTiers = [
        [0, 32, 34], [32, 62, 27], [62, 90, 21], [90, 116, 15], [116, 137, 9],
      ];
      spireTiers.forEach(([y0, y1, rad]) => {
        const th = y1 - y0, ym = (y0 + y1) * 0.5;
        const core = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.84, rad, th, 16).translate(0, ym, 0), mats.travertine);
        const gls = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.88, rad * 1.01, th * 0.72, 16).translate(0, ym, 0), mats.curtainGlass);
        const terr = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.08, rad * 1.04, 1.8, 16).translate(0, y1, 0), mats.oak);
        const lush = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.02, rad * 1.02, 1.4, 16).translate(0, y1 + 1.3, 0), mats.heroGreen);
        core.castShadow = core.receiveShadow = true;
        regMesh(core, 0, sw); regMesh(gls, 0, sw); regMesh(terr, 0, sw); regMesh(lush, 0, sw);
      });
      // Shimmering vertical Waterfall Cascade flowing down the north valley-facing side of the spire!
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(6.8, 128, 1.6).translate(0, 58, -26), mats.water), 1, sw);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(7.2, 128, 0.4).translate(0, 58, -26.8), mats.stationGlow), 1, sw);

      // Gossamer Hanging Botanical Sky-Garden Ribbon (+125 m) with REAL 3D structural soffit & bronze rails (visible from below AND above!)
      const ribSamples = sampleCatmull([
        [745, 250, 128], [815, 115, 120], [895, -35, 118], [965, -162, 126],
      ], 16, false);
      const ribTop = [], ribGreen = [];
      pushRibbonFromSamples(ribSamples, 5.2, ribTop, 14, 0.0, false);
      pushRibbonFromSamples(ribSamples, 3.8, ribGreen, 14, 0.25, false);
      // Build full closed 3D underside soffit box + bronze side rails directly into a dedicated mesh!
      const ribSoffit = [], ribRails = [];
      {
        const n = ribSamples.length, vTmp = new THREE.Vector3(), verts = [], uvs = [], idx = [];
        for (let i = 0; i < n; i++) {
          const prev = ribSamples[Math.max(0, i - 1)], curr = ribSamples[i], next = ribSamples[Math.min(n - 1, i + 1)];
          const tx = next[0] - prev[0], tz = next[1] - prev[1], tLen = Math.hypot(tx, tz) || 1;
          const nx = -tz / tLen, nz = tx / tLen;
          const w = 5.4, hTop = curr[2], hBot = curr[2] - 2.6;
          posAt(xToTh(curr[0] - nx * w), curr[1] - nz * w, hTop, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
          posAt(xToTh(curr[0] + nx * w), curr[1] + nz * w, hTop, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
          posAt(xToTh(curr[0] + nx * (w * 0.72)), curr[1] + nz * (w * 0.72), hBot, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
          posAt(xToTh(curr[0] - nx * (w * 0.72)), curr[1] - nz * (w * 0.72), hBot, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
          for (let k = 0; k < 4; k++) uvs.push(k * 0.25, i * 0.2);
        }
        for (let i = 0; i < n - 1; i++) {
          const a = i * 4, b = (i + 1) * 4;
          idx.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
          idx.push(a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
          idx.push(a + 3, a + 0, b + 0, a + 3, b + 0, b + 3);
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
        sg.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
        sg.setIndex(idx); sg.computeVertexNormals();
        ribSoffit.push(cleanGeo(sg));
      }
      regMesh(new THREE.Mesh(mergeGeometries([...ribTop, ...ribSoffit]), mats.bronze), 0, innerGrp);
      regMesh(new THREE.Mesh(mergeGeometries(ribGreen), mats.heroGreen), 0, innerGrp);
      // Planted garden trees nestled cleanly on top of the solid skywalk trough!
      for (let i = 4; i < ribSamples.length - 4; i += 7) {
        const [rx, rz, rh] = ribSamples[i];
        trees.push({ th: xToTh(rx), z: rz, h: rh + 0.1, s: 0.65, col: pick(palTree) });
      }
    }

    // LANDMARK 4 — East Aerial Gate Spires (195 m & 225 m at x = 1335) + Soaring +140 m Sky-Arch + H4 Pad!
    {
      const eg = placeGroup(1335, 0, 0.16, 0);
      // North Gate Spire (195 m tall at z = -88)
      const n1 = new THREE.Mesh(new THREE.CylinderGeometry(17, 25, 120, 16).scale(1.2, 1, 0.85).translate(0, 60, -88), mats.travertine);
      const ng1 = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 25.5, 112, 16).scale(1.2, 1, 0.85).translate(0, 60, -88), mats.curtainGlass);
      const n2 = new THREE.Mesh(new THREE.CylinderGeometry(9, 17, 75, 16).scale(1.2, 1, 0.85).translate(0, 157.5, -88), mats.travertine);
      const ng2 = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 17.5, 68, 16).scale(1.2, 1, 0.85).translate(0, 157.5, -88), mats.curtainGlass);
      n1.castShadow = n1.receiveShadow = n2.castShadow = true;
      regMesh(n1, 0, eg); regMesh(ng1, 0, eg); regMesh(n2, 0, eg); regMesh(ng2, 0, eg);

      // South Oval East Sail Spire (225 m tall at z = +88 — taller asymmetrical crown!)
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(20, 30, 135, 18).scale(1.25, 1, 0.82).translate(0, 67.5, 88), mats.travertine);
      const sg1 = new THREE.Mesh(new THREE.CylinderGeometry(20.6, 30.6, 128, 18).scale(1.25, 1, 0.82).translate(0, 67.5, 88), mats.curtainGlass);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(8, 20, 90, 18).scale(1.25, 1, 0.82).translate(0, 180, 88), mats.travertine);
      const sg2 = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 20.6, 82, 18).scale(1.25, 1, 0.82).translate(0, 180, 88), mats.curtainGlass);
      s1.castShadow = s1.receiveShadow = s2.castShadow = true;
      regMesh(s1, 0, eg); regMesh(sg1, 0, eg); regMesh(s2, 0, eg); regMesh(sg2, 0, eg);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6).translate(0, 227, 88), mats.beaconRed), 0, eg);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6).translate(0, 197, -88), mats.beaconRed), 0, eg);

      // Soaring +140 m Bronze & Travertine Aerial Sky-Arch spanning 176 m between the Twin Gate Spires!
      const gateArch = new THREE.Mesh(new THREE.TorusGeometry(88, 3.8, 10, 40, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.36, 1).translate(0, 114, 0), mats.travertine);
      const gateBronze = new THREE.Mesh(new THREE.TorusGeometry(88, 1.5, 8, 40, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.38, 1).translate(0, 117.2, 0), mats.bronze);
      const gateGlow = new THREE.Mesh(new THREE.TorusGeometry(87.2, 0.55, 6, 40, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.35, 1).translate(0, 111.5, 0), mats.lampGlow);
      gateArch.castShadow = true;
      regMesh(gateArch, 0, eg); regMesh(gateBronze, 0, eg); regMesh(gateGlow, 0, eg);

      // H4 Observatory Flyer Landing Pad perched right atop the crown of the +146 m East Sky-Arch!
      addFlyerPad(eg, 0, 146.5, 0, 15);
      windows.push({ th: xToTh(1335), z: -88, h: 95, sx: 48, sy: 165, sz: 38, yaw: 0 });
      windows.push({ th: xToTh(1335), z: 88, h: 110, sx: 56, sy: 190, sz: 44, yaw: 0 });
    }

    // CROWN JEWEL — SUSPENDED MERIDIAN SKY-OCULUS HALO DOCK (+215 m right above Water Pavilion!)
    // 140 m outer diameter, 85 m CLEAR OPEN VERTICAL DIVE BORE, 4 radial H3 Flyer Pads + 8 slender dome tension cables!
    {
      const hg = placeGroup(864, 0, 215, 0);
      // Sculpted bronze-and-travertine annular ring (radius 56 m, tube radius 13 m -> outer ~69 m, inner bore ~43 m -> 86 m CLEAR HOLE!)
      const ringBody = new THREE.Mesh(new THREE.TorusGeometry(56, 7.2, 12, 56).rotateX(Math.PI * 0.5).scale(1, 0.52, 1), mats.travertine);
      const ringBronze = new THREE.Mesh(new THREE.TorusGeometry(63.4, 1.4, 8, 56).rotateX(Math.PI * 0.5), mats.bronze);
      const ringInner = new THREE.Mesh(new THREE.TorusGeometry(48.6, 1.2, 8, 56).rotateX(Math.PI * 0.5), mats.bronze);
      const ringGlass = new THREE.Mesh(new THREE.TorusGeometry(56, 5.4, 10, 56).rotateX(Math.PI * 0.5).scale(1, 0.78, 1), mats.archGlass);
      const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(49.2, 0.52, 6, 56).rotateX(Math.PI * 0.5).translate(0, -2.6, 0), mats.hubGlow);
      ringBody.castShadow = true;
      regMesh(ringBody, 0, hg); regMesh(ringBronze, 0, hg); regMesh(ringInner, 0, hg);
      regMesh(ringGlass, 1, hg); regMesh(ringGlow, 1, hg);

      // 4 Radial Cantilevered H3 Public Flyer Landing Pads around the Halo!
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TWO_PI + Math.PI * 0.25;
        const px = Math.cos(a) * 76, pz = Math.sin(a) * 76;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(20, 2.2, 8).rotateY(-a).translate(Math.cos(a) * 66, -0.4, Math.sin(a) * 66), mats.bronze);
        regMesh(arm, 0, hg);
        addFlyerPad(hg, px, 0.2, pz, 13.5);
      }

      // 8 Razor-Thin Tension Suspension Cables anchoring cleanly up into the 380 m vaulted glass dome!
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TWO_PI;
        const x0 = Math.cos(a) * 61, z0 = Math.sin(a) * 61;
        const x1 = Math.cos(a) * 110, z1 = Math.sin(a) * 110;
        const hCeil = 152; // +215 + 152 = 367 m (right onto the dome rib curve!)
        const p0 = new THREE.Vector3(x0, 2.5, z0), p1 = new THREE.Vector3(x1, hCeil, z1);
        const dir = p1.clone().sub(p0), len = dir.length();
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, len, 5), mats.paleSteel);
        cable.position.copy(p0).add(p1).multiplyScalar(0.5);
        cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        regMesh(cable, 0, hg);
      }
    }

    // ====================================================================
    // 6. STREETSCAPE: TRAM STOPS, LAMPS, TREES, CYPRESSES & 140 PEDESTRIANS
    // ====================================================================
    const tramShelters = [], routeTotems = [], bollards = [], plazaPlanters = [], plazaBenches = [];
    const crosswalks = [], shrubs = [], cypresses = [], pedestrians = [];

    // 3 Paired Glass & Bronze Light-Electric Tram Stops along the Car-Free Promenade
    for (const tx of [500, 864, 1180]) {
      const th = xToTh(tx);
      tramShelters.push({ th, z: 64.5, h: 0.24, yaw: 0 });
      routeTotems.push({ th: xToTh(tx - 10), z: 65.5, h: 0.24, yaw: 0 });
      lamps.push({ th, z: 62.5, h: 0.24, yaw: 0, pool: true });
    }

    // Crosswalks, Warm Streetlamps, Trees, Cypress Groves & Planters along the S-Curved Boulevards!
    for (let i = 4; i < northBlvdSamples.length - 4; i += 9) {
      const [bx, bz, bh] = northBlvdSamples[i];
      lamps.push({ th: xToTh(bx), z: bz + 8.6, h: bh + 0.08, yaw: Math.PI * 0.5, pool: true });
      lamps.push({ th: xToTh(bx), z: bz - 8.6, h: bh + 0.08, yaw: -Math.PI * 0.5, pool: true });
      if (i % 18 === 4) {
        trees.push({ th: xToTh(bx), z: bz + 12.2, h: bh + 0.1, s: 1.05, col: pick(palTree) });
      }
    }
    for (let i = 4; i < southMktSamples.length - 4; i += 8) {
      const [bx, bz, bh] = southMktSamples[i];
      lamps.push({ th: xToTh(bx), z: bz - 8.4, h: bh + 0.08, yaw: -Math.PI * 0.5, pool: true });
      if (i % 16 === 4) {
        trees.push({ th: xToTh(bx), z: bz - 12.0, h: bh + 0.1, s: 1.0, col: pick(palTree) });
      }
    }
    for (let i = 4; i < northCliffSamples.length - 4; i += 10) {
      const [bx, bz, bh] = northCliffSamples[i];
      lamps.push({ th: xToTh(bx), z: bz + 6.4, h: bh, yaw: Math.PI * 0.5, pool: false });
    }
    for (let i = 4; i < southBelvSamples.length - 4; i += 10) {
      const [bx, bz, bh] = southBelvSamples[i];
      lamps.push({ th: xToTh(bx), z: bz - 6.4, h: bh, yaw: -Math.PI * 0.5, pool: false });
    }

    // Westgate Cypress Groves, Hairpin Parklands & East Vista Gardens (lush Mediterranean rhythm!)
    for (let gx = 28; gx <= 190; gx += 20) {
      cypresses.push({ th: xToTh(gx), z: -54 - (gx % 40) * 0.9, h: 0.12, s: 1.15 + rand() * 0.3, col: pick(palTree) });
      trees.push({ th: xToTh(gx + 10), z: -98 - (gx % 36), h: 0.12, s: 1.1 + rand() * 0.35, col: pick(palTree) });
      trees.push({ th: xToTh(gx + 14), z: 145 + (gx % 42), h: 0.12, s: 1.1 + rand() * 0.3, col: pick(palTree) });
    }
    for (let gx = 240; gx <= 395; gx += 26) {
      trees.push({ th: xToTh(gx), z: -155 - (gx % 32), h: 0.12, s: 1.15 + rand() * 0.25, col: pick(palTree) });
      trees.push({ th: xToTh(gx + 12), z: 145 + (gx % 45), h: 0.12, s: 1.15 + rand() * 0.25, col: pick(palTree) });
    }
    for (let gx = 1525; gx <= 1695; gx += 24) {
      trees.push({ th: xToTh(gx), z: 75 + (gx % 48), h: 0.12, s: 1.15 + rand() * 0.35, col: pick(palTree) });
      cypresses.push({ th: xToTh(gx + 12), z: 135, h: 0.12, s: 1.2, col: pick(palTree) });
      trees.push({ th: xToTh(gx + 8), z: -145 - (gx % 36), h: 0.12, s: 1.15, col: pick(palTree) });
    }

    // Meridian Square Promenade Trees, Planters, Benches & Flowering Shrubs (framing Spawn -> Water Pavilion!)
    for (let px = 560; px <= 1165; px += 46) {
      if (Math.abs(px - 864) < 58) continue;
      for (const sgn of [-1, 1]) {
        const pz = sgn * 24;
        plazaPlanters.push({ th: xToTh(px), z: pz, h: 0.22 });
        plazaBenches.push({ th: xToTh(px + 12), z: sgn * 18, h: 0.22, yaw: sgn > 0 ? Math.PI : 0 });
        trees.push({ th: xToTh(px), z: pz, h: 0.9, s: 0.96 + rand() * 0.18, col: pick(palTree) });
        shrubs.push({ th: xToTh(px + 6), z: pz, h: 0.24, s: 0.9, col: pick(palFlower) });
        lamps.push({ th: xToTh(px + 23), z: sgn * 17, h: 0.24, yaw: sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, pool: true });
      }
    }

    // 140 Strolling Pedestrians across Car-Free Meridian Square & South Market Promenade
    for (let i = 0; i < 140; i++) {
      const px0 = 520 + rand() * 680;
      const lane = rand() < 0.72 ? (rand() < 0.5 ? -18 - rand() * 26 : 18 + rand() * 26) : (104 + rand() * 14);
      pedestrians.push({
        x0: px0, z0: lane, amp: 24 + rand() * 38, ph: rand() * TWO_PI,
        pantCol: pick(palPants), topCol: pick(palTops),
      });
    }

    // Shared Street-Furniture Geometries
    const awningGeo = mergeGeometries([
      boxPart(12.2, 0.22, 3.0, 0, 0, 0, 0),
      boxPart(12.2, 0.52, 0.18, 0, -0.26, -1.45, 0),
    ]);
    const tramShelterFrameGeo = mergeGeometries([
      boxPart(16.5, 0.22, 3.8, 0, 0.11, 0),
      boxPart(16.2, 0.24, 3.4, 0, 3.45, 0),
      cylPart(0.11, 0.13, 3.4, 6, -7.2, 1.75, 1.25),
      cylPart(0.11, 0.13, 3.4, 6, 0.0, 1.75, 1.25),
      cylPart(0.11, 0.13, 3.4, 6, 7.2, 1.75, 1.25),
      boxPart(6.4, 0.18, 0.78, 0, 0.56, 0.55),
    ]);
    const tramShelterGlassGeo = mergeGeometries([
      boxPart(15.6, 0.08, 3.0, 0, 3.55, 0),
      boxPart(14.8, 2.75, 0.09, 0, 1.85, 1.28),
    ]);
    const cafeSetGeo = mergeGeometries([
      cylPart(0.55, 0.55, 0.08, 10, 0, 0.74, 0),
      cylPart(0.06, 0.08, 0.74, 6, 0, 0.37, 0),
      boxPart(0.46, 0.08, 0.44, -0.78, 0.44, 0),
      boxPart(0.46, 0.08, 0.44, 0.78, 0.44, 0),
    ]);
    const shadeCanopyGeo = mergeGeometries([
      cylPart(0.11, 0.14, 3.1, 6, 0, 1.55, 0),
      boxPart(4.0, 0.16, 4.0, 0, 3.15, 0),
    ]);
    const lampPoleGeo = mergeGeometries([
      cylPart(0.09, 0.17, 5.4, 6, 0, 2.7, 0),
      cylPart(0.24, 0.30, 0.55, 6, 0, 0.28, 0),
      boxPart(0.11, 0.11, 1.45, 0, 5.45, -0.62),
      cylPart(0.32, 0.20, 0.16, 8, 0, 5.56, -1.15),
    ]);
    const pedLegsGeo = mergeGeometries([
      cylPart(0.085, 0.075, 0.86, 5, -0.10, 0.43, 0),
      cylPart(0.085, 0.075, 0.86, 5, 0.10, 0.43, 0),
    ]);
    const pedTorsoGeo = mergeGeometries([
      boxPart(0.40, 0.62, 0.22, 0, 1.15, 0),
      cylPart(0.06, 0.055, 0.52, 5, -0.25, 1.12, 0),
      cylPart(0.06, 0.055, 0.52, 5, 0.25, 1.12, 0),
    ]);
    const pedHeadGeo = cleanGeo(new THREE.SphereGeometry(0.15, 7, 6).translate(0, 1.62, 0));

    // Bake Streetscape InstancedMeshes
    if (awnings.length) {
      const awI = new THREE.InstancedMesh(awningGeo, mats.awning, awnings.length);
      awnings.forEach((a, i) => { makeRingMatrix(a.th, a.z, a.h, 1, 1, 1, a.yaw, _m4); awI.setMatrixAt(i, _m4); awI.setColorAt(i, tmpColor.setHex(a.col)); });
      awI.instanceMatrix.needsUpdate = true; if (awI.instanceColor) awI.instanceColor.needsUpdate = true;
      regMesh(awI, 0, innerGrp);
    }
    if (tramShelters.length) {
      const fI = new THREE.InstancedMesh(tramShelterFrameGeo, mats.bronze, tramShelters.length);
      const gI = new THREE.InstancedMesh(tramShelterGlassGeo, mats.archGlass, tramShelters.length);
      fI.castShadow = fI.receiveShadow = true;
      tramShelters.forEach((ts, i) => { makeRingMatrix(ts.th, ts.z, ts.h, 1, 1, 1, ts.yaw, _m4); fI.setMatrixAt(i, _m4); gI.setMatrixAt(i, _m4); });
      fI.instanceMatrix.needsUpdate = gI.instanceMatrix.needsUpdate = true;
      regMesh(fI, 0, innerGrp); regMesh(gI, 1, innerGrp);
    }
    if (routeTotems.length) {
      const tPost = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 3.2, 0.24).translate(0, 1.6, 0), mats.bronze, routeTotems.length);
      const tFace = new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 1.9, 0.28).translate(0, 1.95, 0), mats.totemGlow, routeTotems.length);
      routeTotems.forEach((rt, i) => { makeRingMatrix(rt.th, rt.z, rt.h, 1, 1, 1, rt.yaw, _m4); tPost.setMatrixAt(i, _m4); tFace.setMatrixAt(i, _m4); });
      tPost.instanceMatrix.needsUpdate = tFace.instanceMatrix.needsUpdate = true;
      regMesh(tPost, 0, innerGrp); regMesh(tFace, 0, innerGrp);
    }
    if (cafeSets.length) {
      const cI = new THREE.InstancedMesh(cafeSetGeo, mats.oak, cafeSets.length);
      const cLamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.10, 5, 4).translate(0, 0.90, 0), mats.lampGlow, cafeSets.length);
      cafeSets.forEach((cf, i) => { makeRingMatrix(cf.th, cf.z, cf.h, 1, 1, 1, cf.yaw, _m4); cI.setMatrixAt(i, _m4); cLamp.setMatrixAt(i, _m4); });
      cI.instanceMatrix.needsUpdate = cLamp.instanceMatrix.needsUpdate = true;
      regMesh(cI, 0, innerGrp); regMesh(cLamp, 0, innerGrp);
    }
    if (shadeCanopies.length) {
      const scInst = new THREE.InstancedMesh(shadeCanopyGeo, mats.oak, shadeCanopies.length);
      shadeCanopies.forEach((sc, i) => { makeRingMatrix(sc.th, sc.z, sc.h, 1, 1, 1, sc.yaw, _m4); scInst.setMatrixAt(i, _m4); });
      scInst.instanceMatrix.needsUpdate = true; regMesh(scInst, 0, innerGrp);
    }
    if (shrubs.length) {
      const shI = new THREE.InstancedMesh(shrubGeo, mats.foliage, shrubs.length);
      shrubs.forEach((sh, i) => { makeRingMatrix(sh.th, sh.z, sh.h, sh.s, sh.s, sh.s, i * 1.9, _m4); shI.setMatrixAt(i, _m4); shI.setColorAt(i, tmpColor.setHex(sh.col)); });
      shI.instanceMatrix.needsUpdate = true; if (shI.instanceColor) shI.instanceColor.needsUpdate = true;
      regMesh(shI, 0, innerGrp);
    }
    if (cypresses.length) {
      const cyI = new THREE.InstancedMesh(cypressGeo, mats.foliage, cypresses.length);
      cyI.castShadow = true;
      cypresses.forEach((cy, i) => { makeRingMatrix(cy.th, cy.z, cy.h, cy.s, cy.s, cy.s, i * 1.1, _m4); cyI.setMatrixAt(i, _m4); cyI.setColorAt(i, tmpColor.setHex(cy.col)); });
      cyI.instanceMatrix.needsUpdate = true; if (cyI.instanceColor) cyI.instanceColor.needsUpdate = true;
      regMesh(cyI, 0, innerGrp);
    }

    let pedLegInst = null, pedTopInst = null, pedHeadInst = null;
    if (pedestrians.length) {
      pedLegInst = new THREE.InstancedMesh(pedLegsGeo, mats.person, pedestrians.length);
      pedTopInst = new THREE.InstancedMesh(pedTorsoGeo, mats.person, pedestrians.length);
      pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, mats.person, pedestrians.length);
      pedLegInst.castShadow = pedTopInst.castShadow = true;
      pedestrians.forEach((p, i) => {
        pedLegInst.setColorAt(i, tmpColor.setHex(p.pantCol));
        pedTopInst.setColorAt(i, tmpColor.setHex(p.topCol));
        pedHeadInst.setColorAt(i, tmpColor.setHex(0xd6b092));
      });
      pedLegInst.instanceColor.needsUpdate = pedTopInst.instanceColor.needsUpdate = pedHeadInst.instanceColor.needsUpdate = true;
      regMesh(pedLegInst, 0, innerGrp); regMesh(pedTopInst, 0, innerGrp); regMesh(pedHeadInst, 0, innerGrp);
    }

    // Fast exact walk/drive height lookup across ALL Meridian v4 roads, roundabouts, hairpins, Belvedere & Arch Bridge!
    function walkFloorAt(th, latZ, curH = 0) {
      const x = thToX(th);
      if (x < -10 || x > 1738) return null;
      // Check elevated & ground road splines first (prefer road closest to player's current elevation so under-bridge works!)
      let bestRoadH = null, bestScore = 1e9;
      for (let i = 0; i < walkSegs.length; i++) {
        const s = walkSegs[i];
        const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - s.x0) * dx + (latZ - s.z0) * dz) / len2));
        const px = s.x0 + dx * u, pz = s.z0 + dz * u;
        const dist = Math.hypot(x - px, latZ - pz);
        if (dist <= s.halfW) {
          const rh = s.h0 + (s.h1 - s.h0) * u;
          const vDiff = Math.abs(rh - curH);
          // Allow walking right underneath the +20 m Arch Bridge without snapping up onto it!
          if (rh > curH + 4.5 && curH < 6) continue;
          const score = vDiff * 2.5 + dist;
          if (score < bestScore) { bestScore = score; bestRoadH = rh; }
        }
      }
      if (bestRoadH !== null) return bestRoadH;
      // P4 Belvedere Overlook terrace (+18 m)
      if (x >= 1205 && x <= 1305 && latZ >= 238 && latZ <= 266 && curH > 10) return 18.08;
      // Car-free Meridian Square & Water Pavilion Island
      if (Math.hypot(x - 864, latZ) < 17) return 1.42;
      if (x >= 440 && x <= 1292 && Math.abs(latZ) <= 95) return 0.24;
      return deckElev(latZ, "capital");
    }

    return {
      lampPoleGeo, crosswalks, plazaPlanters, plazaBenches,
      walkFloorAt,
      spawnTh: xToTh(710), // Frame-1 spawn on West Meridian Square facing East through Water Pavilion -> Arch Bridge -> East Gate -> Spoke 1!
      updatePedestrians(t) {
        if (!pedLegInst) return;
        for (let i = 0; i < pedestrians.length; i++) {
          const p = pedestrians[i];
          const px = p.x0 + Math.sin(t * 0.14 + p.ph) * p.amp;
          const bob = 0.24 + Math.abs(Math.sin(t * 4.4 + p.ph)) * 0.06;
          const dirYaw = Math.cos(t * 0.14 + p.ph) >= 0 ? 0 : Math.PI;
          makeRingMatrix(xToTh(px), p.z0, bob, 1, 1, 1, dirYaw, _m4);
          pedLegInst.setMatrixAt(i, _m4); pedTopInst.setMatrixAt(i, _m4); pedHeadInst.setMatrixAt(i, _m4);
        }
        pedLegInst.instanceMatrix.needsUpdate = pedTopInst.instanceMatrix.needsUpdate = pedHeadInst.instanceMatrix.needsUpdate = true;
      },
    };
  }
