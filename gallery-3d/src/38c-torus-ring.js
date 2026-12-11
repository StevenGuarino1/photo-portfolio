  // ======================================================================
  // Stanford Torus Orbital Habitat — Module C: Ring Assembly, Districts 1-7 & 360° Navigation
  //
  // Part 3 of 3 (assembled with 38a-torus-core.js + 38b-torus-meridian.js)
  // Entry point: buildTorus(env)
  //   - Populates Districts 1..7 cleanly around the 13.8 km Scenic Driveable Highway
  //   - Bakes shared instanced meshes (trees, streetlamps, night windows, glass vaults, industrial)
  //   - Runs the 360° Ring-Gravity Walking & Ring-Guided Fast Flight engine:
  //       * Automatically rides seamlessly over every elevated bridge, viaduct, roundabout,
  //         cliffside cornice, and rolling orchard hill along roadProfile(th)!
  //       * G toggles Walking / Banked Ring Flight · H toggles Open Space Flight
  // ======================================================================

  function buildTorus(env) {
    const { R, me, toast } = env;
    const ctx = TORUS_BUILD_CORE(env);
    const {
      CFG, DEG, TWO_PI, Rm, N_DIST, cx, cy, cz, kU, hazeColU, hazeAmtU,
      root, spinGrp, outerGrp, innerGrp, parts, regMesh, rand,
      spokeAngles, angDist, roadProfile, spineZ, nearSpokePlaza, nearRoadCorridor,
      archCeilH, districtAtAngle, deckElev, makeRingMatrix, mats,
      farGlowInst, spokeCarBodyInst, spokeCarGlowInst, LIFTS_PER_SPOKE, liftOffsets,
      treeCanopyGeo, treeTrunkGeo,
    } = ctx;

    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    // Shared collector arrays filled by Meridian Core (38b) AND Districts 1..7 below
    const arcologies = [], indBlds = [], crowns = [], greenRoofs = [];
    const glassVaults = [], pools = [], windows = [], trees = [], indProps = [], lamps = [];
    const stationAngles = [];

    const palStone = [0xe8dfd0, 0xdfd4c2, 0xd8d2c6, 0xe4d7c4, 0xd6cfc4];
    const palWall = [0xe2d9c9, 0xd8cec0, 0xd2cfc8, 0xe6dbc9];
    const palInd = [0x8b939a, 0x9b9286, 0x76828b, 0x9e7458, 0x7d8a86];
    const palTree = [0x547d44, 0x648c4d, 0x486e3e, 0x6f9654, 0x5b8248];
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];

    const shared = { trees, greenRoofs, windows, lamps, pools, pick };

    // 1. Build ALL 8 Bespoke Stanford Torus Districts!
    const meridian  = TORUS_BUILD_MERIDIAN(ctx, shared);
    const terraces  = (typeof TORUS_BUILD_TERRACES  === "function") ? TORUS_BUILD_TERRACES(ctx, shared)  : null;
    const agri      = (typeof TORUS_BUILD_AGRI      === "function") ? TORUS_BUILD_AGRI(ctx, shared)      : null;
    const hydro     = (typeof TORUS_BUILD_HYDRO     === "function") ? TORUS_BUILD_HYDRO(ctx, shared)     : null;
    const reservoir = (typeof TORUS_BUILD_RESERVOIR === "function") ? TORUS_BUILD_RESERVOIR(ctx, shared) : null;
    const archive   = (typeof TORUS_BUILD_ARCHIVE   === "function") ? TORUS_BUILD_ARCHIVE(ctx, shared)   : null;
    const foundry   = (typeof TORUS_BUILD_FOUNDRY   === "function") ? TORUS_BUILD_FOUNDRY(ctx, shared)   : null;
    const westgate  = (typeof TORUS_BUILD_WESTGATE  === "function") ? TORUS_BUILD_WESTGATE(ctx, shared)  : null;
    const fleet     = (typeof TORUS_BUILD_FLEET     === "function") ? TORUS_BUILD_FLEET(ctx, env)        : null;
    const bespokeSet = new Set([
      ...(agri      ? [2] : []),
      ...(hydro     ? [3] : []),
      ...(reservoir ? [4] : []),
      ...(archive   ? [5] : []),
      ...(foundry   ? [6] : []),
      ...(westgate  ? [7] : []),
    ]);

    // 2. Build Districts 1..7 around the 13.8 km Scenic Driveable Highway!
    const pushArcology = (th, z, sx, sy, sz, yaw, col, opts = {}) => {
      const baseH = deckElev(z, opts.distType || "residential") + (opts.elevOff || 0);
      const list = opts.ind ? indBlds : arcologies;
      if (!opts.ind && sy >= 58) {
        const h1 = sy * 0.44, h2 = sy * 0.36, h3 = sy - h1 - h2;
        list.push({ th, z, h: baseH + h1 * 0.5, sx, sy: h1, sz, yaw, col });
        greenRoofs.push({ th, z, h: baseH + h1 + 0.8, sx: sx * 0.96, sy: 1.4, sz: sz * 0.96, yaw, col: pick(palTree) });
        const sx2 = sx * 0.78, sz2 = sz * 0.78;
        list.push({ th, z, h: baseH + h1 + h2 * 0.5, sx: sx2, sy: h2, sz: sz2, yaw, col });
        greenRoofs.push({ th, z, h: baseH + h1 + h2 + 0.8, sx: sx2 * 0.95, sy: 1.3, sz: sz2 * 0.95, yaw, col: pick(palTree) });
        const sx3 = sx * 0.56, sz3 = sz * 0.56;
        list.push({ th, z, h: baseH + h1 + h2 + h3 * 0.5, sx: sx3, sy: h3, sz: sz3, yaw, col });
        crowns.push({ th, z, h: baseH + sy + 1.8, sx: sx3 * 0.82, sy: 3.4, sz: sz3 * 0.82, yaw, col: 0xd8d0c2 });
        if (opts.lit !== false) {
          windows.push({ th, z, h: baseH + h1 * 0.5, sx: sx + 0.5, sy: h1 * 0.85, sz: sz + 0.5, yaw });
          windows.push({ th, z, h: baseH + h1 + h2 * 0.5, sx: sx2 + 0.5, sy: h2 * 0.85, sz: sz2 + 0.5, yaw });
        }
      } else {
        list.push({ th, z, h: baseH + sy * 0.5, sx, sy, sz, yaw, col });
        if (sy >= 16) {
          crowns.push({ th, z, h: baseH + sy + 1.5, sx: sx * 0.86, sy: 2.8, sz: sz * 0.86, yaw, col: opts.ind ? 0x676f77 : 0xd5cdc0 });
          if (!opts.ind && rand() < 0.78) greenRoofs.push({ th, z, h: baseH + sy + 0.7, sx: sx * 0.92, sy: 1.2, sz: sz * 0.92, yaw, col: pick(palTree) });
        }
        if (opts.lit !== false && sy >= 14) windows.push({ th, z, h: baseH + sy * 0.52, sx: sx + 0.5, sy: sy * 0.82, sz: sz + 0.5, yaw });
      }
    };

    const addTerraceWall = (thMin, thSpan, segs, maxH) => {
      const dTh = thSpan / segs;
      for (let i = 0; i < segs; i++) {
        const th = thMin + (i + 0.5) * dTh, arcLen = Math.max(36, Rm * dTh * 0.82);
        for (const side of [-1, 1]) {
          pushArcology(th, side * 246, arcLen * 0.90, 24 + rand() * (maxH * 0.45), 25, 0, pick(palWall));
          pushArcology(th, side * 276, arcLen, 34 + rand() * (maxH * 0.65), 26, 0, pick(palWall));
          pushArcology(th, side * 304, arcLen * 0.86, 26 + rand() * (maxH * 0.50), 22, 0, pick(palWall));
        }
      }
    };

    for (let d = 2; d < N_DIST; d++) {
      if (bespokeSet.has(d)) continue;
      const dist = CFG.DISTRICTS[d];
      const thC = d * (360 / N_DIST) * DEG;
      const thMin = thC - 21.8 * DEG, thMax = thC + 21.8 * DEG, thSpan = thMax - thMin;

      // Keel-Transit Skylight Stations tucked neatly beside the Scenic Highway
      if (dist.type !== "reservoir") {
        const rp = roadProfile(thC);
        const stZ = rp.z + (rp.z > 0 ? -42 : 42);
        if (!nearSpokePlaza(thC, stZ, 68) && Math.abs(stZ) < CFG.DECK_HALF - 22) {
          stationAngles.push({ th: thC, z: stZ });
          glassVaults.push({ th: thC, z: stZ, h: 7.5, sx: 64, sy: 15, sz: 22, yaw: 0 });
          crowns.push({ th: thC, z: stZ, h: 0.9, sx: 68, sy: 1.8, sz: 26, yaw: 0, col: 0xd8d0c2 });
        }
      }

      // Scenic Highway Edge Lamps lining ALL 13.8 km so night driving is dramatic & readable!
      const nLamps = (dist.type === "residential" || dist.type === "archive" || dist.type === "westgate") ? 20 : 12;
      for (let l = 0; l < nLamps; l++) {
        const lTh = thMin + thSpan * ((l + 0.5) / nLamps);
        const rp = roadProfile(lTh);
        const zL = rp.z - (rp.splitHalf + rp.roadW * 0.5 + 1.8);
        const zR = rp.z + (rp.splitHalf + rp.roadW * 0.5 + 1.8);
        if (!nearSpokePlaza(lTh, zL)) lamps.push({ th: lTh, z: zL, h: rp.h, yaw: -Math.PI * 0.5, pool: false });
        if (!nearSpokePlaza(lTh, zR)) lamps.push({ th: lTh, z: zR, h: rp.h, yaw: Math.PI * 0.5, pool: false });
      }

      if (dist.type === "residential" || dist.type === "westgate") {
        addTerraceWall(thMin, thSpan, 16, dist.type === "residential" ? 72 : 58);
        for (let r = 0; r < 16; r++) {
          const th = thMin + ((r + 0.5) / 16) * thSpan;
          for (const side of [-1, 1]) {
            for (const zBand of [side * 78, side * 165]) {
              if (Math.abs(zBand) < CFG.DECK_HALF - 24 && !nearRoadCorridor(th, zBand, 22) && !nearSpokePlaza(th, zBand)) {
                pushArcology(th, zBand, 48 + rand() * 18, 36 + rand() * 58, 30 + rand() * 12, 0, pick(palStone));
              }
            }
          }
        }
        for (let i = 0; i < 95; i++) {
          const th = thMin + rand() * thSpan, z = (rand() - 0.5) * 410;
          if (!nearRoadCorridor(th, z, 8) && !nearSpokePlaza(th, z)) trees.push({ th, z, h: 0, s: 0.9 + rand() * 0.5, col: pick(palTree) });
        }
      } else if (dist.type === "agri") {
        for (let i = 0; i < 10; i++) pushArcology(thMin + ((i + 0.5) / 10) * thSpan, (i % 2 ? 1 : -1) * 276, 72, 26 + rand() * 16, 26, 0, pick(palWall));
        for (let r = 0; r < 26; r++) {
          const th = thMin + ((r + 0.5) / 26) * thSpan;
          for (let k = -7; k <= 7; k++) {
            const z = k * 28;
            if (nearRoadCorridor(th, z, 10) || nearSpokePlaza(th, z)) continue;
            if (r % 6 === 2 && Math.abs(k) === 5) glassVaults.push({ th, z, h: 8, sx: 68, sy: 16, sz: 32, yaw: 0 });
            else trees.push({ th, z, h: 0, s: 0.85 + rand() * 0.4, col: pick(palTree) });
          }
        }
        for (let i = 0; i < 70; i++) trees.push({ th: thMin + rand() * thSpan, z: (i % 2 ? 1 : -1) * (232 + rand() * 24), h: 11, s: 0.9 + rand() * 0.4, col: pick(palTree) });
      } else if (dist.type === "hydro") {
        for (let i = 0; i < 10; i++) pushArcology(thMin + ((i + 0.5) / 10) * thSpan, (i % 2 ? 1 : -1) * 278, 76, 32, 26, 0, pick(palInd), { ind: true });
        for (let r = 0; r < 16; r++) {
          const th = thMin + ((r + 0.5) / 16) * thSpan;
          for (const side of [-1, 1]) {
            const z1 = side * 95, z2 = side * 175;
            if (!nearRoadCorridor(th, z1, 18) && !nearSpokePlaza(th, z1)) {
              glassVaults.push({ th, z: z1, h: 16, sx: 66, sy: 32, sz: 36, yaw: 0 });
              greenRoofs.push({ th, z: z1, h: 10, sx: 58, sy: 12, sz: 26, yaw: 0, col: pick(palTree) });
            }
            if (!nearRoadCorridor(th, z2, 16) && !nearSpokePlaza(th, z2)) indProps.push({ th, z: z2, h: 20, sx: 22, sy: 40, sz: 22, yaw: 0, col: 0xc2c8cc });
          }
        }
      } else if (dist.type === "reservoir") {
        for (let isl = 0; isl < 10; isl++) {
          const th = thMin + ((isl + 0.5) / 10) * thSpan, rp = roadProfile(th);
          const iz = rp.z + (isl % 2 ? 1 : -1) * (62 + rand() * 54);
          if (Math.abs(iz) > 175 || nearRoadCorridor(th, iz, 26)) continue;
          indProps.push({ th, z: iz, h: 1.8, sx: 76 + rand() * 40, sy: 6, sz: 44 + rand() * 22, yaw: (rand() - 0.5) * 0.4, col: 0x4c6b48 });
          for (let t = 0; t < 16; t++) trees.push({ th: th + (rand() - 0.5) * 2.2 * DEG, z: iz + (rand() - 0.5) * 30, h: 4.5, s: 1.05 + rand() * 0.65, col: pick(palTree) });
        }
        for (let i = 0; i < 180; i++) {
          const th = thMin + rand() * thSpan, z = (i % 2 ? 1 : -1) * (192 + rand() * 98);
          trees.push({ th, z, h: deckElev(z, "agri"), s: 1.15 + rand() * 0.75, col: pick(palTree) });
        }
      } else if (dist.type === "archive") {
        addTerraceWall(thMin, thSpan, 14, 52);
        for (let i = 0; i < 12; i++) {
          const th = thMin + ((i + 0.5) / 12) * thSpan, side = i % 2 ? 1 : -1;
          if (!nearRoadCorridor(th, side * 155, 22) && !nearSpokePlaza(th, side * 155)) pushArcology(th, side * 155, 68, 28 + rand() * 34, 34, 0, pick(palStone));
          if (!nearRoadCorridor(th, -side * 105, 22) && !nearSpokePlaza(th, -side * 105)) glassVaults.push({ th, z: -side * 105, h: 12, sx: 48, sy: 24, sz: 44, yaw: 0 });
        }
        for (let i = 0; i < 110; i++) {
          const th = thMin + rand() * thSpan, z = (rand() - 0.5) * 410;
          if (!nearRoadCorridor(th, z, 8) && !nearSpokePlaza(th, z)) trees.push({ th, z, h: 0, s: 1.0 + rand() * 0.6, col: pick(palTree) });
        }
      } else if (dist.type === "foundry") {
        for (let i = 0; i < 12; i++) pushArcology(thMin + ((i + 0.5) / 12) * thSpan, (i % 2 ? 1 : -1) * 276, 82, 34, 28, 0, pick(palInd), { ind: true });
        for (let r = 0; r < 15; r++) {
          const th = thMin + ((r + 0.5) / 15) * thSpan;
          for (const side of [-1, 1]) {
            if (!nearRoadCorridor(th, side * 158, 24) && !nearSpokePlaza(th, side * 158)) pushArcology(th, side * 158, 68, 28 + rand() * 28, 44, 0, pick(palInd), { ind: true });
            if (!nearRoadCorridor(th, side * 88, 18) && !nearSpokePlaza(th, side * 88)) {
              indProps.push({ th, z: side * 88, h: 24, sx: 9, sy: 48, sz: 28, yaw: 0, col: 0xa46d4c });
              for (let c = 0; c < 3; c++) indProps.push({ th: th + (c - 1) * 0.42 * DEG, z: side * 88 + side * 22, h: 4.5 + (c % 2) * 3.5, sx: 16, sy: 8, sz: 7, yaw: 0, col: pick(palInd) });
            }
          }
        }
      }
    }

    // 3. Bake All Shared InstancedMeshes
    const bakeBoxes = (arr, mat, order, shadow = true) => {
      if (!arr.length) return null;
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, arr.length);
      inst.castShadow = shadow; inst.receiveShadow = shadow;
      arr.forEach((b, i) => {
        makeRingMatrix(b.th, b.z, b.h, b.sx ?? 1, b.sy ?? 1, b.sz ?? 1, b.yaw || 0, _m4);
        inst.setMatrixAt(i, _m4);
        if (b.col !== undefined) inst.setColorAt(i, tmpColor.setHex(b.col));
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      return regMesh(inst, order, innerGrp);
    };

    bakeBoxes(meridian.crosswalks, mats.warmStone, 0, false);
    bakeBoxes(meridian.plazaPlanters, mats.warmStone, 0, true);
    bakeBoxes(meridian.plazaBenches, mats.oak, 0, true);
    bakeBoxes(arcologies, mats.curtainGlass, 0, true);
    bakeBoxes(indBlds, mats.indBld, 0, true);
    bakeBoxes(crowns, mats.warmStone, 0, true);
    bakeBoxes(greenRoofs, mats.foliage, 0, false);
    bakeBoxes(indProps, mats.indProp, 0, true);
    bakeBoxes(pools, mats.water, 1, false);

    let winInst = null;
    if (windows.length) {
      const winGeo = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true);
      winGeo.rotateY(Math.PI * 0.25);
      winInst = new THREE.InstancedMesh(winGeo, mats.winGlow, windows.length);
      windows.forEach((w, i) => { makeRingMatrix(w.th, w.z, w.h, w.sx, w.sy, w.sz, w.yaw || 0, _m4); winInst.setMatrixAt(i, _m4); });
      winInst.instanceMatrix.needsUpdate = true; regMesh(winInst, 1, innerGrp);
    }

    if (trees.length) {
      const canopyInst = new THREE.InstancedMesh(treeCanopyGeo, mats.foliage, trees.length);
      const trunkInst = new THREE.InstancedMesh(treeTrunkGeo, mats.bark, trees.length);
      canopyInst.castShadow = true;
      trees.forEach((tr, i) => {
        makeRingMatrix(tr.th, tr.z, tr.h, tr.s, tr.s, tr.s, i * 1.37, _m4);
        canopyInst.setMatrixAt(i, _m4); trunkInst.setMatrixAt(i, _m4);
        canopyInst.setColorAt(i, tmpColor.setHex(tr.col));
      });
      canopyInst.instanceMatrix.needsUpdate = trunkInst.instanceMatrix.needsUpdate = true;
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
      regMesh(canopyInst, 0, innerGrp); regMesh(trunkInst, 0, innerGrp);
    }

    if (glassVaults.length) {
      const gGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, false, 0, Math.PI);
      gGeo.rotateZ(Math.PI * 0.5);
      const gInst = new THREE.InstancedMesh(gGeo, mats.glassVault, glassVaults.length);
      glassVaults.forEach((g, i) => { makeRingMatrix(g.th, g.z, g.h - g.sy * 0.5, g.sx, g.sy, g.sz, g.yaw, _m4); gInst.setMatrixAt(i, _m4); });
      gInst.instanceMatrix.needsUpdate = true; regMesh(gInst, 1, innerGrp);
    }

    if (stationAngles.length) {
      const stGlow = new THREE.InstancedMesh(new THREE.BoxGeometry(58, 0.8, 16), mats.stationGlow, stationAngles.length);
      stationAngles.forEach((st, i) => { makeRingMatrix(st.th, st.z, 0.5, 1, 1, 1, 0, _m4); stGlow.setMatrixAt(i, _m4); });
      stGlow.instanceMatrix.needsUpdate = true; regMesh(stGlow, 1, innerGrp);
    }

    let lampHeadInst = null, lampPoolInst = null;
    if (lamps.length) {
      const poleInst = new THREE.InstancedMesh(meridian.lampPoleGeo, mats.bronze, lamps.length);
      lampHeadInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 6, 5), mats.lampGlow, lamps.length);
      const poolLamps = lamps.filter((l) => l.pool);
      if (poolLamps.length) lampPoolInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI * 0.5), mats.lampPool, poolLamps.length);
      let pi = 0;
      lamps.forEach((l, i) => {
        const lh = l.h ?? 0.22;
        makeRingMatrix(l.th, l.z, lh, 1, 1, 1, l.yaw || 0, _m4); poleInst.setMatrixAt(i, _m4);
        const hOffZ = Math.sin(l.yaw || 0) * -1.15;
        makeRingMatrix(l.th, l.z + hOffZ, lh + 5.73, 1, 1, 1, 0, _m4); lampHeadInst.setMatrixAt(i, _m4);
        if (l.pool && lampPoolInst) { makeRingMatrix(l.th, l.z + hOffZ, lh + 0.04, 1, 1, 1, 0, _m4); lampPoolInst.setMatrixAt(pi++, _m4); }
      });
      poleInst.instanceMatrix.needsUpdate = lampHeadInst.instanceMatrix.needsUpdate = true;
      if (lampPoolInst) lampPoolInst.instanceMatrix.needsUpdate = true;
      regMesh(poleInst, 0, innerGrp); regMesh(lampHeadInst, 0, innerGrp);
      if (lampPoolInst) regMesh(lampPoolInst, 1, innerGrp);
    }

    // Meridian Core Wedge Landing Terrace Pad
    const wedgePadMesh = new THREE.Mesh(new THREE.CylinderGeometry(16, 17.5, 1.2, 20), mats.travertine);
    wedgePadMesh.position.set(0, -Rm + 0.6, -74); wedgePadMesh.receiveShadow = true;
    regMesh(wedgePadMesh, 0, innerGrp);
    const padRing = new THREE.Mesh(new THREE.RingGeometry(13.2, 14.8, 28), mats.hubGlow);
    padRing.rotation.x = -Math.PI * 0.5; padRing.position.set(0, -Rm + 1.25, -74);
    regMesh(padRing, 1, innerGrp);

    // Living sky micro-shuttles
    const SHUTTLE_COUNT = 10;
    const shuttleInst = new THREE.InstancedMesh(new THREE.BoxGeometry(18, 3.2, 6.2), mats.tramGlow, SHUTTLE_COUNT);
    regMesh(shuttleInst, 0, innerGrp);

    R.scene.add(root);

    // ====================================================================
    // 4. 360° RING-GRAVITY WALKING & FAST FLIGHT ENGINE (Rides Road Bridges & Hills!)
    // ====================================================================
    const cosY = Math.cos(CFG.YAW), sinY = Math.sin(CFG.YAW);
    const localToWorld = (lx, ly, lz) => ({ x: cx + lx * cosY + lz * sinY, y: cy + ly, z: cz - lx * sinY + lz * cosY });
    const worldToLocal = (wx, wy, wz) => { const dx = wx - cx, dy = wy - cy, dz = wz - cz; return { x: dx * cosY - dz * sinY, y: dy, z: dx * sinY + dz * cosY }; };

    function walkFloorAt(th, latZ, curH = 0) {
      // 0) Bespoke multi-level roads & bridges in Meridian Core (D0) and Hanging Terraces (D1)!
      if (meridian.walkFloorAt) {
        const mh = meridian.walkFloorAt(th, latZ, curH);
        if (mh !== null) return mh;
      }
      if (terraces && terraces.walkFloorAt) {
        const thH = terraces.walkFloorAt(th, latZ, curH);
        if (thH !== null) return thH;
      }
      // 1) Spoke Circular Ground Plazas & Roundabout Ring (R = 61 m)
      for (const sa of spokeAngles) {
        const dArc = angDist(th, sa) * Rm;
        if (Math.hypot(dArc, latZ) < 61) return 1.48;
      }
      // 2) Districts 1..7 Scenic Highway & Elevated Bridges/Viaducts (Reservoir Bridge, Hydro Viaduct, Cornice, Hills!)
      const rp = roadProfile(th);
      const dz = Math.abs(latZ - rp.z);
      if (Math.abs(dz - rp.splitHalf) <= rp.roadW * 0.5 + 3.2) return rp.h;
      const dist = districtAtAngle(th);
      if (dist.type === "reservoir" && Math.abs(latZ) < 185) return -1.2;
      if (Math.abs(angDist(th, 0)) < 18 / Rm && Math.abs(latZ + 74) < 16.5) return 1.25;
      return deckElev(latZ, dist.type);
    }

    function floor(wx, wz, wy = 0) {
      const dx = wx - cx, dz = wz - cz;
      if (dx * dx + dz * dz > (Rm + 450) * (Rm + 450)) return null;
      if (wy < cy - Rm - 100 || wy > cy + Rm + 450) return null;
      const loc = worldToLocal(wx, wy, wz);
      if (Math.abs(loc.z) > CFG.TUBE_HALF || Math.abs(loc.x) > 950) return null;
      const th = Math.asin(THREE.MathUtils.clamp(loc.x / Rm, -0.45, 0.45));
      const rSurf = Rm - walkFloorAt(th, loc.z);
      const deckY = cy - Math.sqrt(Math.max(100, rSurf * rSurf - loc.x * loc.x));
      return (deckY <= wy + 2.5 && deckY >= wy - 120) ? deckY : null;
    }

    const spawnTh = meridian.spawnTh ?? -0.070;
    const nav = { active: false, spaceMode: false, th: spawnTh, latZ: 0, h: 0.26, stride: 0, bankRoll: 0, flyBoost: 0, lastDistrict: "" };
    const qRootY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), CFG.YAW);
    const qRingFrame = new THREE.Quaternion(), qLocalLook = new THREE.Quaternion(), qCamOut = new THREE.Quaternion();
    const eLocal = new THREE.Euler(0, 0, 0, "YXZ"), mCamBasis = new THREE.Matrix4();
    const vCamRight = new THREE.Vector3(), vCamUp = new THREE.Vector3(), vCamBack = new THREE.Vector3(), vWorldDir = new THREE.Vector3();
    const viewOut = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, quat: qCamOut, fov: 1, near: 0.35 };

    function syncNavWorld(bob = 0) {
      const s = Math.sin(nav.th), c = Math.cos(nav.th);
      const rEye = Rm - (nav.h + EYE + bob), wEye = localToWorld(rEye * s, -rEye * c, nav.latZ);
      const rFeet = Rm - nav.h, wFeet = localToWorld(rFeet * s, -rFeet * c, nav.latZ);
      if (me) { me.x = wFeet.x; me.y = wFeet.y; me.z = wFeet.z; }
      vCamRight.set(0, 0, 1); vCamUp.set(-s, c, 0); vCamBack.set(-c, -s, 0);
      mCamBasis.makeBasis(vCamRight, vCamUp, vCamBack);
      qRingFrame.setFromRotationMatrix(mCamBasis);
      eLocal.set(me ? me.pitch : 0.12, me ? me.yaw : 0, nav.bankRoll, "YXZ");
      qLocalLook.setFromEuler(eLocal);
      qCamOut.copy(qRootY).multiply(qRingFrame).multiply(qLocalLook);
      viewOut.x = wEye.x; viewOut.y = wEye.y; viewOut.z = wEye.z;
      viewOut.near = me?.flying ? THREE.MathUtils.clamp(0.4 + Math.max(0, nav.h - 12) * 0.025, 0.4, 3.5) : 0.35;
    }

    function enterNav(player, atSpawn = false) {
      nav.active = true; nav.spaceMode = false; nav.bankRoll = 0; nav.flyBoost = 0;
      if (atSpawn) {
        nav.th = spawnTh; nav.latZ = 0; nav.h = walkFloorAt(nav.th, nav.latZ, 0.26);
        if (player) { player.yaw = 0.0; player.pitch = 0.16; player.flying = false; }
      } else if (player) {
        const loc = worldToLocal(player.x, player.y, player.z);
        nav.th = Math.atan2(loc.x, -loc.y);
        nav.latZ = THREE.MathUtils.clamp(loc.z, -304, 304);
        nav.h = THREE.MathUtils.clamp(Rm - Math.hypot(loc.x, loc.y), 0, archCeilH(nav.latZ) - 10);
        vWorldDir.set(-Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.yaw) * Math.cos(player.pitch));
        const s = Math.sin(nav.th), c = Math.cos(nav.th);
        const lx = vWorldDir.x * cosY - vWorldDir.z * sinY, ly = vWorldDir.y, lz = vWorldDir.x * sinY + vWorldDir.z * cosY;
        player.yaw = Math.atan2(-lz, lx * c + ly * s);
        player.pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(-lx * s + ly * c, -0.99, 0.99)), -1.35, 1.35);
      }
      nav.lastDistrict = districtAtAngle(nav.th).name;
      syncNavWorld(0);
    }

    function toggleSpaceMode() {
      if (!me) return;
      if (nav.active) {
        syncNavWorld(0);
        vWorldDir.set(0, 0, -1).applyQuaternion(qCamOut).normalize();
        me.x = viewOut.x; me.y = viewOut.y - EYE; me.z = viewOut.z;
        me.yaw = Math.atan2(-vWorldDir.x, -vWorldDir.z);
        me.pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(vWorldDir.y, -0.98, 0.98)), -1.35, 1.35);
        me.flying = true; nav.active = false; nav.spaceMode = true;
        toast?.("Open Space Flight", "Fly up to the Central Hub or out to Sky City · Press H near the ring to re-lock gravity");
      } else {
        enterNav(me, false);
        toast?.("Ring Gravity Locked", "Walk or fly all 360° smoothly · G toggles fly · H unlocks open space");
      }
    }

    function drive(dt, input) {
      if (!nav.active || !me) return false;
      const safeDt = Math.min(dt, 0.05);
      me.yaw -= (input.roll || 0) * 1.8 * safeDt;
      const fwdIn = input.pedal || 0, rightIn = input.steer || 0, upIn = (input.brake ? 1 : 0) - (input.down ? 1 : 0);
      const speedMul = me.speedK ?? 1, cyaw = Math.cos(me.yaw), syaw = Math.sin(me.yaw);

      if (me.flying) {
        nav.flyBoost = input.boost ? Math.min(4.0, nav.flyBoost + safeDt * 1.3) : Math.max(0, nav.flyBoost - safeDt * 3.0);
        const spd = 62 * speedMul * (1 + nav.flyBoost * 1.45), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch);
        const dArc = (fwdIn * cyaw * cp + rightIn * syaw) * spd * safeDt;
        const dLat = (-fwdIn * syaw * cp + rightIn * cyaw) * spd * safeDt;
        const dH = (fwdIn * sp + upIn * 0.85) * spd * safeDt;
        nav.th = ((nav.th + dArc / Math.max(1200, Rm - nav.h)) % TWO_PI + TWO_PI) % TWO_PI;
        nav.latZ = THREE.MathUtils.clamp(nav.latZ + dLat, -304, 304);
        const minH = Math.max(3.0, walkFloorAt(nav.th, nav.latZ, nav.h) + 2.4);
        nav.h = THREE.MathUtils.clamp(nav.h + dH, minH, Math.max(minH + 10, archCeilH(nav.latZ) - 10));
        const wantBank = settings.reduceMotion ? 0 : THREE.MathUtils.clamp(-rightIn * 0.16 * (0.4 + nav.flyBoost * 0.22), -0.22, 0.22);
        nav.bankRoll += (wantBank - nav.bankRoll) * Math.min(1, safeDt * 6);
        syncNavWorld(0);
      } else {
        nav.flyBoost = 0; nav.bankRoll *= Math.exp(-safeDt * 10);
        const spd = (input.boost ? 16 : 4.5) * speedMul, moveMag = Math.hypot(fwdIn, rightIn), norm = moveMag > 1 ? 1 / moveMag : 1;
        const fN = fwdIn * norm, rN = rightIn * norm;
        const dArc = (fN * cyaw + rN * syaw) * spd * safeDt, dLat = (-fN * syaw + rN * cyaw) * spd * safeDt;
        const nextTh = ((nav.th + dArc / Math.max(1600, Rm - nav.h)) % TWO_PI + TWO_PI) % TWO_PI;
        let nextLat = THREE.MathUtils.clamp(nav.latZ + dLat, -308, 308);
        if (walkFloorAt(nextTh, nextLat, nav.h) < -0.5) {
          if (walkFloorAt(nextTh, nav.latZ, nav.h) >= -0.5) nextLat = nav.latZ;
          else nextLat = roadProfile(nextTh).z + roadProfile(nextTh).splitHalf;
        }
        nav.th = nextTh; nav.latZ = nextLat;
        const targetH = Math.max(-0.4, walkFloorAt(nav.th, nav.latZ, nav.h));
        if (nav.h > targetH + 0.6) nav.h = Math.max(targetH, nav.h - Math.max(14, (nav.h - targetH) * 2.2) * safeDt);
        else nav.h += (targetH - nav.h) * Math.min(1, safeDt * 10);
        if (moveMag > 0.05) nav.stride += Math.min(1, moveMag) * spd * safeDt;
        syncNavWorld(Math.sin(nav.stride * 5.5) * 0.018 * (settings.reduceMotion ? 0.2 : 1));
      }

      const curDist = districtAtAngle(nav.th).name;
      if (curDist !== nav.lastDistrict) {
        nav.lastDistrict = curDist;
        toast?.(curDist, me.flying ? "Ring Flight · G walk · H open space" : "Walking · G fly · H open space");
      }
      return true;
    }

    function view() { return nav.active ? viewOut : null; }

    function setNav(thRad, latZ, h, yaw = 0, pitch = 0.14, flying = false) {
      nav.active = true; nav.spaceMode = false;
      nav.th = ((thRad % TWO_PI) + TWO_PI) % TWO_PI;
      nav.latZ = latZ; nav.h = h; nav.bankRoll = 0;
      if (me) { me.yaw = yaw; me.pitch = pitch; me.flying = flying; }
      syncNavWorld(0);
    }

    const spWorld = localToWorld(-9, -Rm + 0.6, 0);
    const spawn = { x: spWorld.x, y: spWorld.y, z: spWorld.z, yaw: Math.atan2(-cosY, sinY), pitch: 0.12 };

    const padPos = new THREE.Vector3(), padQ = new THREE.Quaternion(), padFwd = new THREE.Vector3();
    function pad() {
      wedgePadMesh.updateWorldMatrix(true, false); wedgePadMesh.getWorldPosition(padPos); wedgePadMesh.getWorldQuaternion(padQ);
      padFwd.set(1, 0, 0).applyQuaternion(padQ);
      return { x: padPos.x, y: padPos.y + 0.7, z: padPos.z, yaw: Math.atan2(padFwd.x, padFwd.z) };
    }

    function clearDist(px, py, pz) {
      return Math.max(0, Math.hypot(px - cx, py - cy, pz - cz) - (Rm + CFG.TUBE_HALF + 220));
    }

    // ====================================================================
    // 5. FARLAYER LOD & PER-FRAME ANIMATION
    // ====================================================================
    let far = true;
    const setMode = (isFar) => {
      far = isFar; kU.value = isFar ? 16 : 1;
      innerGrp.visible = !isFar; hazeAmtU.value = isFar ? 0.0 : 0.00014;
      for (const p of parts) p.renderOrder = isFar ? -8.65 + p.userData.order * 0.1 : p.userData.order * 5;
    };
    setMode(true);

    let spinAngle = 0;
    const dayHaze = new THREE.Color(0x98b3cc), nightHaze = new THREE.Color(0x16243a);
    const update = (t, dt, nightK) => {
      const d = camera.position.distanceTo(root.position);
      const wantFar = !nav.active && d > Rm + 4200;
      if (wantFar !== far) setMode(wantFar);

      if (far) { spinAngle = (spinAngle + dt * CFG.EXT_SPIN_RATE) % TWO_PI; spinGrp.rotation.z = spinAngle; }
      else {
        let diff = ((spinAngle + Math.PI) % TWO_PI) - Math.PI; if (diff < -Math.PI) diff += TWO_PI;
        spinAngle = Math.abs(diff) < 0.0005 ? 0 : diff * Math.exp(-dt * 3.5);
        spinGrp.rotation.z = spinAngle;
      }

      hazeColU.value.copy(dayHaze).lerp(nightHaze, nightK);
      mats.lampGlow.color.setRGB(1.0, 0.86, 0.65).multiplyScalar(0.28 + nightK * 0.92);
      mats.shopfront.emissiveIntensity = 0.22 + nightK * 0.96;
      mats.lampPool.opacity = nightK * 0.90;
      if (lampPoolInst) lampPoolInst.visible = !far && nightK > 0.04;
      mats.winGlow.opacity = 0.94 * nightK;
      mats.hubGlow.opacity = 0.52 + nightK * 0.34;
      mats.stationGlow.opacity = 0.38 + nightK * 0.38;
      farGlowInst.visible = far && nightK > 0.05;
      if (winInst) winInst.visible = !far && nightK > 0.06;
      mats.beaconRed.color.setRGB(0.85, 0.18, 0.14).multiplyScalar(Math.sin(t * 2.2) > 0.5 ? 1.5 : 0.25);

      let si = 0;
      const rTop = CFG.R_HUB + 42, rBot = Rm + 10;
      for (let k = 0; k < CFG.SPOKE_COUNT; k++) {
        const th = spokeAngles[k], s = Math.sin(th), c = Math.cos(th);
        for (let j = 0; j < LIFTS_PER_SPOKE; j++) {
          const raw = 0.5 + 0.5 * Math.sin(t * 0.085 + k * 0.95 + j * (Math.PI * 0.5));
          const rr = rTop + THREE.MathUtils.smoothstep(raw, 0.06, 0.94) * (rBot - rTop);
          const [ox, oz] = liftOffsets[j];
          _m4.makeRotationZ(th); _m4.setPosition(ox * c + rr * s, ox * s - rr * c, oz);
          spokeCarBodyInst.setMatrixAt(si, _m4); spokeCarGlowInst.setMatrixAt(si, _m4); si++;
        }
      }
      spokeCarBodyInst.instanceMatrix.needsUpdate = spokeCarGlowInst.instanceMatrix.needsUpdate = true;
      if (fleet) fleet.update(t, nightK);

      if (!far) {
        for (let i = 0; i < SHUTTLE_COUNT; i++) {
          const dir = i % 2 ? 1 : -1;
          const th = ((t * 0.022 * dir + (i / SHUTTLE_COUNT) * TWO_PI) % TWO_PI + TWO_PI) % TWO_PI;
          makeRingMatrix(th, spineZ(th) + dir * (28 + (i % 3) * 18), 225 + (i % 3) * 28, 1, 1, 1, 0, _m4);
          shuttleInst.setMatrixAt(i, _m4);
        }
        shuttleInst.instanceMatrix.needsUpdate = true;
        meridian.updatePedestrians(t);
        if (terraces) terraces.updatePedestrians(t);
        if (agri) agri.update(t);
        if (hydro) hydro.update(t);
        if (reservoir) reservoir.update(t);
        if (archive) archive.update(t);
        if (foundry) foundry.update(t);
        if (westgate) westgate.update(t);
      }
    };

    return {
      CFG, root, center: { x: cx, y: cy, z: cz }, spawn, pad, floor, clearDist, roadProfile,
      localToWorld, worldToLocal, walkFloorAt, archCeilH, districtAtAngle, qRootY,
      nav, enterNav, toggleSpaceMode, drive, view, setNav,
      get near() { return !far; },
      update,
    };
  }
