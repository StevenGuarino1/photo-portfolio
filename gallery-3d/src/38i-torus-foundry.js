  // ======================================================================
  // Stanford Torus Orbital Habitat — Module I: District 6 "The Foundry & Hull Works"
  //
  // Spans 247.5 deg .. 292.5 deg (center 270 deg, 1,728 m long x 640 m wide, x in [0..1728 m]):
  //   - Wraps Spoke 5's Heavy Industrial Lift Roundabout at 270 deg (x = 864 m)
  //   - Integrates seamlessly around 38a's +11.2 m Industrial Overpass swooping right under
  //     monumental straddling gantry cranes!
  //   - UNIQUE SPATIAL IDENTITY (Clean Orbital Shipworks x Industrial Cathedral Architecture):
  //       * 6 Monumental 56 m Straddling Overhead Gantry Cranes with animated hoist trolleys
  //       * Orbital Shipworks Drydock Cradle holding a 92 m Half-Built Orbital Shuttle Liner!
  //       * 6 Sawtooth-Skylight Fabrication Cathedrals with warm amber work-bay glow
  //       * Heavy Cryo-Coolant Pipe Manifolds, Thermal Accumulators & Cliff Workshops (+28 m)
  //       * Stacked Modular Hull-Panel & Cargo-Pod Yards + Spoke 5 Transfer Gantries
  //   - Reuses ONLY ctx.mats.* (adds 0 new shader programs!).
  // ======================================================================

  function TORUS_BUILD_FOUNDRY(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      angDist, roadProfile, nearSpokePlaza, nearRoadCorridor, deckElev, posAt,
      makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats,
    } = ctx;

    const { trees, windows, lamps, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    const TH_C = 270 * DEG;
    const xToTh = (x) => TH_C + (x - 864) / Rm;

    const palInd = [0x7e8891, 0x8f8980, 0x6c7882, 0xa86f4c, 0x73807d];
    const palPod = [0xa86c48, 0x567282, 0x8c877c, 0x5c7a6b, 0x9e8b6a, 0x626c75];
    const palTree = [0x4c6e44, 0x5c7d4d, 0x42613b];

    function placeGroup(x, z, h = 0, yaw = 0) {
      const grp = new THREE.Group(); grp.userData.keep = true;
      makeRingMatrix(xToTh(x), z, h, 1, 1, 1, yaw, _m4);
      grp.matrixAutoUpdate = false; grp.matrix.copy(_m4);
      innerGrp.add(grp);
      return grp;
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

    // ====================================================================
    // 1. REINFORCED INDUSTRIAL DECK APRON & LINEAR GREEN BUFFER STRIPS
    // ====================================================================
    addCurvedStrip(10, 1718, 44, () => [-222, 222], 0.12, mats.promenade, 0.032, 0);

    // ====================================================================
    // 2. 6 MONUMENTAL 56 m STRADDLING OVERHEAD GANTRY CRANES (ANIMATED HOISTS!)
    //    Span cleanly across BOTH the elevated overpass AND the assembly yards!
    // ====================================================================
    const craneXs = [245, 455, 650, 1080, 1275, 1485];
    const hoistTrolleys = [];
    {
      const legGeo = mergeGeometries([
        // Twin A-frame heavy steel portal towers at z = -132 and z = +132
        ...[-132, 132].flatMap((lz) => [
          boxPart(6.5, 56, 5.5, -9, 28, lz),
          boxPart(6.5, 56, 5.5, 9, 28, lz),
          boxPart(24, 3.5, 6.5, 0, 22, lz),
          boxPart(24, 3.5, 6.5, 0, 42, lz),
          boxPart(28, 4.2, 10.5, 0, 2.1, lz),
        ]),
        // Twin 274 m Heavy Box-Girder Overhead Bridge Beams spanning the entire canyon!
        boxPart(4.8, 5.2, 274, -7.5, 55, 0),
        boxPart(4.8, 5.2, 274, 7.5, 55, 0),
      ]);
      const brGeo = mergeGeometries([
        boxPart(18, 1.4, 272, 0, 58.2, 0),
        ...[-110, -55, 0, 55, 110].map((bz) => boxPart(17, 2.2, 1.6, 0, 54.5, bz)),
      ]);
      const gLegsI = new THREE.InstancedMesh(legGeo, mats.truss, craneXs.length);
      const gBrzI = new THREE.InstancedMesh(brGeo, mats.bronze, craneXs.length);
      const gBcnI = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 8, 6), mats.beaconRed, craneXs.length * 2);
      gLegsI.castShadow = gLegsI.receiveShadow = gBrzI.castShadow = true;
      craneXs.forEach((cx, i) => {
        makeRingMatrix(xToTh(cx), 0, 0.14, 1, 1, 1, 0, _m4);
        gLegsI.setMatrixAt(i, _m4); gBrzI.setMatrixAt(i, _m4);
        makeRingMatrix(xToTh(cx), -132, 61, 1, 1, 1, 0, _m4); gBcnI.setMatrixAt(i * 2, _m4);
        makeRingMatrix(xToTh(cx), 132, 61, 1, 1, 1, 0, _m4); gBcnI.setMatrixAt(i * 2 + 1, _m4);
        hoistTrolleys.push({ x: cx, ph: i * 1.15, amp: 82 });
      });
      gLegsI.instanceMatrix.needsUpdate = gBrzI.instanceMatrix.needsUpdate = gBcnI.instanceMatrix.needsUpdate = true;
      regMesh(gLegsI, 0, innerGrp); regMesh(gBrzI, 0, innerGrp); regMesh(gBcnI, 0, innerGrp);
    }

    const trolleyGeo = mergeGeometries([
      boxPart(16, 4.2, 14, 0, 0, 0),
      cylPart(0.35, 0.35, 16, 6, -4, -9, -3),
      cylPart(0.35, 0.35, 16, 6, 4, -9, 3),
      boxPart(11, 2.6, 8, 0, -17.5, 0),
    ]);
    const trolleyI = new THREE.InstancedMesh(trolleyGeo, mats.bronze, hoistTrolleys.length);
    const trolleyGlowI = new THREE.InstancedMesh(boxPart(12, 0.65, 10, 0, -2.2, 0), mats.lampGlow, hoistTrolleys.length);
    regMesh(trolleyI, 0, innerGrp); regMesh(trolleyGlowI, 0, innerGrp);

    // ====================================================================
    // 3. ORBITAL SHIPWORKS DRYDOCK CRADLE (92 m HALF-BUILT ORBITAL SHUTTLE!)
    //    Located at x = 550, z = +112 — visible from both the overpass & sky flight!
    // ====================================================================
    {
      const dg = placeGroup(550, 112, 0.16, 0);
      // Recessed Drydock Slipway Deck + Illuminated Perimeter Work Apron
      const dockBase = new THREE.Mesh(new THREE.BoxGeometry(126, 2.4, 58).translate(0, 1.2, 0), mats.truss);
      const dockEdge = new THREE.Mesh(new THREE.BoxGeometry(122, 0.35, 54).translate(0, 2.55, 0), mats.lampGlow);
      const dockFloor = new THREE.Mesh(new THREE.BoxGeometry(118, 0.45, 50).translate(0, 2.62, 0), mats.road);
      dockBase.receiveShadow = dockFloor.receiveShadow = true;
      regMesh(dockBase, 0, dg); regMesh(dockEdge, 0, dg); regMesh(dockFloor, 0, dg);

      // 8 Heavy Cradle Pylons & Scaffolding Service Towers flanking the ship
      const scafP = [];
      for (const sx of [-36, -12, 12, 36]) {
        for (const sz of [-16, 16]) {
          scafP.push(boxPart(3.8, 22, 3.8, sx, 13, sz));
          scafP.push(boxPart(14, 1.0, 4.4, sx, 16, sz * 0.85));
          scafP.push(boxPart(14, 1.0, 4.4, sx, 23, sz * 0.85));
        }
        scafP.push(boxPart(4.5, 9.0, 14, sx, 6.8, 0)); // Keel cradle supports
      }
      const scafM = new THREE.Mesh(mergeGeometries(scafP), mats.bronze);
      scafM.castShadow = true; regMesh(scafM, 0, dg);

      // The 92 m Sleek Orbital Shuttle / Hull Liner Under Construction!
      const hullP = [
        // Tapered forward nose cone + main pressurized fuselage + flared aft engine bay
        cylPart(1.8, 7.6, 24, 14, 34, 14.5, 0, 0, -Math.PI * 0.5),
        cylPart(7.6, 8.6, 48, 16, -2, 14.5, 0, 0, -Math.PI * 0.5),
        cylPart(8.6, 6.8, 18, 14, -35, 14.5, 0, 0, -Math.PI * 0.5),
        // Swept delta aero-wings & twin canted tail stabilizers!
        boxPart(34, 1.8, 38, -14, 12.2, 0),
        boxPart(18, 1.4, 24, 6, 12.4, 0),
        boxPart(12, 14, 1.6, -34, 21.5, -14),
        boxPart(12, 14, 1.6, -34, 21.5, 14),
      ];
      const shipHull = new THREE.Mesh(mergeGeometries(hullP), mats.paleSteel);
      shipHull.castShadow = shipHull.receiveShadow = true; regMesh(shipHull, 0, dg);
      // Exposed structural rib rings on forward open assembly bay + cockpit canopy + glowing ion drive nozzles!
      for (const rx of [6, 12, 18]) {
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(7.9, 0.5, 6, 18).rotateY(Math.PI * 0.5).translate(rx, 14.5, 0), mats.bronze), 0, dg);
      }
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(5.2, 14, 10).scale(2.2, 0.75, 0.95).translate(26, 18.8, 0), mats.archGlass), 1, dg);
      for (const ez of [-4.2, 0, 4.2]) {
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.45, 6, 16).rotateY(Math.PI * 0.5).translate(-44.5, 14.5, ez), mats.hubGlow), 1, dg);
      }

      // Second Assembly Yard across the Highway (x = 550, z = -158): Curved Torus Hull Ring Segments & Habitat Modules Under Construction!
      const yg = placeGroup(550, -158, 0.16, 0);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(118, 1.2, 54).translate(0, 0.6, 0), mats.truss), 0, yg);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(112, 0.3, 48).translate(0, 1.3, 0), mats.road), 0, yg);
      for (const rx of [-36, -12, 12, 36]) {
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(19, 1.8, 8, 20, Math.PI).rotateY(Math.PI * 0.5).translate(rx, 2.2, 0), mats.paleSteel), 0, yg);
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(4.5, 18, 4.5).translate(rx, 9.5, -18), mats.bronze), 0, yg);
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(4.5, 18, 4.5).translate(rx, 9.5, 18), mats.bronze), 0, yg);
      }
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 42, 14).rotateZ(Math.PI * 0.5).translate(-18, 10.5, 0), mats.indBld), 0, yg);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.45, 6, 18).rotateY(Math.PI * 0.5).translate(3, 10.5, 0), mats.lampGlow), 0, yg);
    }

    // ====================================================================
    // 4. 6 SAWTOOTH-SKYLIGHT FABRICATION CATHEDRALS (CLEAN FUTURE INDUSTRY!)
    // ====================================================================
    const hallDefs = [
      { x: 345,  z: 145,  w: 112, d: 52, h: 28 },
      { x: 1185, z: 145,  w: 116, d: 52, h: 30 },
      { x: 1410, z: 145,  w: 108, d: 50, h: 26 },
      { x: 345,  z: -168, w: 104, d: 46, h: 26 },
      { x: 1185, z: -168, w: 112, d: 48, h: 28 },
      { x: 1410, z: -168, w: 104, d: 46, h: 26 },
    ];
    hallDefs.forEach((hd) => {
      const hg = placeGroup(hd.x, hd.z, 0.14, 0);
      const body = new THREE.Mesh(new THREE.BoxGeometry(hd.w, hd.h, hd.d).translate(0, hd.h * 0.5, 0), mats.indBld);
      const bay = new THREE.Mesh(new THREE.BoxGeometry(hd.w + 0.8, 9.5, hd.d + 0.8).translate(0, 5.2, 0), mats.shopfront);
      body.castShadow = body.receiveShadow = true;
      regMesh(body, 0, hg); regMesh(bay, 0, hg);

      // Sculpted Sawtooth North-Light Roof Bays + External Steel Portal Ribs
      const ribP = [], glassP = [];
      const nBays = 5, bw = hd.w / nBays;
      for (let b = 0; b < nBays; b++) {
        const bx = -hd.w * 0.5 + (b + 0.5) * bw;
        ribP.push(boxPart(bw * 0.85, 6.2, hd.d + 1.2, bx, hd.h + 2.8, 0));
        glassP.push(boxPart(2.2, 5.8, hd.d - 2.0, bx + bw * 0.44, hd.h + 3.0, 0));
      }
      for (let rx = -hd.w * 0.46; rx <= hd.w * 0.46; rx += bw) {
        ribP.push(boxPart(1.8, hd.h + 3, hd.d + 3.2, rx, (hd.h + 3) * 0.5, 0));
      }
      const rM = new THREE.Mesh(mergeGeometries(ribP), mats.truss);
      const gM = new THREE.Mesh(mergeGeometries(glassP), mats.archGlass);
      rM.castShadow = true;
      regMesh(rM, 0, hg); regMesh(gM, 1, hg);
      windows.push({ th: xToTh(hd.x), z: hd.z, h: hd.h * 0.62, sx: hd.w, sy: hd.h * 0.55, sz: hd.d + 1, yaw: 0 });
    });

    // ====================================================================
    // 5. SPOKE 5 LOGISTICS YARD, MODULAR CARGO PODS & CLIFF PIPE MANIFOLDS
    // ====================================================================
    {
      // Stacked Hull-Panel & Cargo Pods flanking Spoke 5 (x = 720..1020)
      const pods = [];
      for (const [bx0, bz0] of [[730, 108], [945, 108], [730, -168], [945, -168]]) {
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 3; c++) {
            const layers = 1 + ((r + c) % 3);
            for (let l = 0; l < layers; l++) {
              pods.push({ x: bx0 + r * 19, z: bz0 + c * 15, h: 3.4 + l * 6.8, col: pick(palPod) });
            }
          }
        }
      }
      const podI = new THREE.InstancedMesh(new THREE.BoxGeometry(16, 6.4, 8.2), mats.indProp, pods.length);
      podI.castShadow = podI.receiveShadow = true;
      pods.forEach((p, i) => {
        makeRingMatrix(xToTh(p.x), p.z, p.h, 1, 1, 1, 0, _m4);
        podI.setMatrixAt(i, _m4); podI.setColorAt(i, tmpColor.setHex(p.col));
      });
      podI.instanceMatrix.needsUpdate = podI.instanceColor.needsUpdate = true;
      regMesh(podI, 0, innerGrp);

      // Cliffside Heavy Workshops & Horizontal Cryo-Coolant Pipe Manifolds (+28 m on both flanks)
      const clGeo = mergeGeometries([
        boxPart(78, 28, 26, 0, 14, 0),
        boxPart(80, 2.2, 28, 0, 28.8, 0),
        cylPart(2.6, 2.6, 82, 10, 0, 20, 14.5, 0, Math.PI * 0.5),
        cylPart(2.0, 2.0, 82, 10, 0, 13, 14.5, 0, Math.PI * 0.5),
      ]);
      const clSpots = [];
      for (const side of [-1, 1]) {
        for (let cx = 80; cx <= 1650; cx += 98) clSpots.push([cx, side * 278, side > 0 ? Math.PI : 0]);
      }
      const clI = new THREE.InstancedMesh(clGeo, mats.indBld, clSpots.length);
      clI.castShadow = clI.receiveShadow = true;
      clSpots.forEach(([cx, cz, yaw], i) => {
        makeRingMatrix(xToTh(cx), cz, 28.0, 1, 1, 1, yaw, _m4);
        clI.setMatrixAt(i, _m4); clI.setColorAt(i, tmpColor.setHex(pick(palInd)));
        windows.push({ th: xToTh(cx), z: cz, h: 42, sx: 74, sy: 18, sz: 27, yaw });
      });
      clI.instanceMatrix.needsUpdate = clI.instanceColor.needsUpdate = true;
      regMesh(clI, 0, innerGrp);
    }

    // Highway Lamps + Resilient Green Buffer Trees along outer access walks
    for (let x = 75; x <= 1655; x += 88) {
      const th = xToTh(x), rp = roadProfile(th);
      const zL = rp.z - (rp.splitHalf + rp.roadW * 0.5 + 1.8);
      const zR = rp.z + (rp.splitHalf + rp.roadW * 0.5 + 1.8);
      if (!nearSpokePlaza(th, zL)) lamps.push({ th, z: zL, h: rp.h, yaw: -Math.PI * 0.5, pool: false });
      if (!nearSpokePlaza(th, zR)) lamps.push({ th, z: zR, h: rp.h, yaw: Math.PI * 0.5, pool: false });
      if (!nearSpokePlaza(th, -210, 72)) trees.push({ th, z: -214, h: 0.16, s: 0.9 + rand() * 0.3, col: pick(palTree) });
      if (!nearSpokePlaza(th, 210, 72)) trees.push({ th, z: 214, h: 0.16, s: 0.9 + rand() * 0.3, col: pick(palTree) });
    }

    return {
      update(t) {
        for (let i = 0; i < hoistTrolleys.length; i++) {
          const h = hoistTrolleys[i];
          const tz = Math.sin(t * 0.18 + h.ph) * h.amp;
          makeRingMatrix(xToTh(h.x), tz, 54.0, 1, 1, 1, 0, _m4);
          trolleyI.setMatrixAt(i, _m4); trolleyGlowI.setMatrixAt(i, _m4);
        }
        trolleyI.instanceMatrix.needsUpdate = trolleyGlowI.instanceMatrix.needsUpdate = true;
      },
    };
  }
