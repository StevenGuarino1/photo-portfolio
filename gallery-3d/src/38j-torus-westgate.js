  // ======================================================================
  // Stanford Torus Orbital Habitat — Module J: District 7 "Westgate Crew Quarter"
  //
  // Spans 292.5 deg .. 337.5 deg (center 315 deg, 1,728 m long x 640 m wide, x in [0..1728 m]):
  //   - Wraps Spoke 6's Crew Transit Plaza Roundabout at 330 deg (x = 1440 m)
  //   - Stitches seamlessly into Meridian Core's Westgate Arrival Arch at x = 1728 (337.5 deg)!
  //   - UNIQUE SPATIAL IDENTITY (Warm Kyoto/Barcelona Lived-In Superblocks x Night-Market Quarter):
  //       * 42 Warm Ochre/Terracotta/Sandstone Crew Superblocks with recessed wooden balconies,
  //         sunlit courtyards, colorful ground-floor shop awnings & dense warm night windows!
  //       * Westgate Night-Market Pedestrian Arcade (14 wooden stalls, bronze lantern arches,
  //         outdoor café tables & glowing overhead lantern canopies!)
  //       * Community Rec & Sports Commons (lined multi-sport courts, 42 m lap pool & shade pavilion)
  //       * Spoke 6 Crew Transit Amphitheater Plaza & Cypress Arrival Boulevard to Meridian Core
  //       * 140 Strolling Crew Residents & 32 Parked Electric Neighborhood Carts
  //   - Reuses ONLY ctx.mats.* (adds 0 new shader programs!).
  // ======================================================================

  function TORUS_BUILD_WESTGATE(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      angDist, roadProfile, nearSpokePlaza, nearRoadCorridor, deckElev, posAt,
      makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats, cypressGeo, shrubGeo,
    } = ctx;

    const { trees, windows, lamps, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    const TH_C = 315 * DEG;
    const xToTh = (x) => TH_C + (x - 864) / Rm;

    // Warm lived-in neighborhood palette (sandstone, terracotta, sage plaster, warm cedar!)
    const palBlock = [0xe6d2b8, 0xddb996, 0xd9cbb8, 0xe8dac6, 0xcfa988, 0xd4ccb8];
    const palAwning = [0xb35d42, 0x4f7356, 0xd4a454, 0x4b6374, 0x8f5d4e, 0x6b7c54];
    const palTree = [0x507d44, 0x618c4d, 0x456e3e, 0x6d9654];
    const palFlower = [0xc9654a, 0x9b7aa6, 0xd9aa52, 0x6b9454];
    const palTops = [0xd6cfc2, 0x4b6478, 0x9c5a44, 0x526b5c, 0xc99c5e, 0x3b4452, 0x8a5a68];
    const palPants = [0x2a313b, 0x3f464e, 0x4c443c, 0x2f3b46];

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
    // 1. NEIGHBORHOOD PARK CARPET & NIGHT-MARKET PEDESTRIAN PROMENADE
    // ====================================================================
    addCurvedStrip(8, 1720, 56, () => [-222, 222], 0.14, mats.heroGreen, 0.025, 0);
    // Warm travertine pedestrian market promenade (x = 520..1120, z = +76..+122)
    addCurvedStrip(520, 1120, 24, () => [76, 122], 0.22, mats.promenade, 0.055, 0);
    // Spoke 6 Crew Civic Plaza Esplanade (x = 1310..1580, z = -125..+125, cleanly under 0.30 m road!)
    addCurvedStrip(1310, 1580, 14, () => [-125, 125], 0.19, mats.promenade, 0.05, 0);

    // ====================================================================
    // 2. WESTGATE NIGHT-MARKET ARCADE (x = 540..1090, z = +99)
    //    14 Glowing Timber Artisan Stalls, Overhead Bronze Lantern Arches & Outdoor Cafes!
    // ====================================================================
    {
      const stallSpots = [];
      for (let i = 0; i < 7; i++) {
        const sx = 570 + i * 78;
        stallSpots.push([sx, 83, 0], [sx, 115, Math.PI]);
      }
      const stFrame = mergeGeometries([
        boxPart(16, 0.35, 7.6, 0, 0.18, 0),
        boxPart(17.5, 0.45, 9.5, 0, 4.3, 0),
        cylPart(0.16, 0.18, 4.1, 6, -7.4, 2.1, -3.4), cylPart(0.16, 0.18, 4.1, 6, 7.4, 2.1, -3.4),
        cylPart(0.16, 0.18, 4.1, 6, -7.4, 2.1, 3.4),  cylPart(0.16, 0.18, 4.1, 6, 7.4, 2.1, 3.4),
      ]);
      const stCore = boxPart(13.2, 3.5, 5.6, 0, 1.95, 0);
      const stAwning = boxPart(15.2, 0.22, 3.4, 0, 3.7, 4.4);
      const stFI = new THREE.InstancedMesh(stFrame, mats.oak, stallSpots.length);
      const stCI = new THREE.InstancedMesh(stCore, mats.shopfront, stallSpots.length);
      const stAI = new THREE.InstancedMesh(stAwning, mats.awning, stallSpots.length);
      stFI.castShadow = stFI.receiveShadow = true;
      stallSpots.forEach(([sx, sz, yaw], i) => {
        makeRingMatrix(xToTh(sx), sz, 0.24, 1, 1, 1, yaw, _m4);
        stFI.setMatrixAt(i, _m4); stCI.setMatrixAt(i, _m4); stAI.setMatrixAt(i, _m4);
        stAI.setColorAt(i, tmpColor.setHex(palAwning[i % palAwning.length]));
      });
      stFI.instanceMatrix.needsUpdate = stCI.instanceMatrix.needsUpdate = stAI.instanceMatrix.needsUpdate = stAI.instanceColor.needsUpdate = true;
      regMesh(stFI, 0, innerGrp); regMesh(stCI, 0, innerGrp); regMesh(stAI, 0, innerGrp);

      // 11 Graceful Overhead Bronze Market Lantern Arches spanning the pedestrian lane!
      const archGeo = mergeGeometries([
        cleanGeo(new THREE.TorusGeometry(15.5, 0.34, 6, 20, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.45, 1).translate(0, 4.2, 0)),
        cylPart(0.24, 0.28, 4.4, 6, 0, 2.2, -15.5),
        cylPart(0.24, 0.28, 4.4, 6, 0, 2.2, 15.5),
      ]);
      const lanGeo = mergeGeometries([
        ...[-9, -4.5, 0, 4.5, 9].map((lz) => cleanGeo(new THREE.SphereGeometry(0.45, 6, 5).translate(0, 9.6 - Math.abs(lz) * 0.14, lz))),
      ]);
      const archXs = [];
      for (let ax = 540; ax <= 1090; ax += 55) archXs.push(ax);
      const arI = new THREE.InstancedMesh(archGeo, mats.bronze, archXs.length);
      const laI = new THREE.InstancedMesh(lanGeo, mats.lampGlow, archXs.length);
      archXs.forEach((ax, i) => {
        makeRingMatrix(xToTh(ax), 99, 0.24, 1, 1, 1, 0, _m4);
        arI.setMatrixAt(i, _m4); laI.setMatrixAt(i, _m4);
        lamps.push({ th: xToTh(ax), z: 99, h: 0.24, yaw: 0, pool: true });
      });
      arI.instanceMatrix.needsUpdate = laI.instanceMatrix.needsUpdate = true;
      regMesh(arI, 0, innerGrp); regMesh(laI, 0, innerGrp);
    }

    // ====================================================================
    // 3. COMMUNITY REC & SPORTS COMMONS (x = 460..690, z = -152)
    //    Multi-Sport Courts, 42 m Community Lap Pool & Cantilevered Shade Pavilion!
    // ====================================================================
    {
      const rg = placeGroup(575, -152, 0.18, 0);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(210, 0.42, 82).translate(0, 0.21, 0), mats.promenade);
      deck.receiveShadow = true; regMesh(deck, 0, rg);

      // 2 Warm Terracotta-Clay Sports Courts with crisp perimeter lines & bronze light masts!
      for (const cx of [-68, -22]) {
        const court = new THREE.Mesh(new THREE.BoxGeometry(34, 0.18, 52).translate(cx, 0.48, 0), mats.oak);
        const cLine = new THREE.Mesh(new THREE.BoxGeometry(35.8, 0.14, 53.8).translate(cx, 0.44, 0), mats.travertine);
        const midLine = new THREE.Mesh(new THREE.BoxGeometry(33.5, 0.06, 0.6).translate(cx, 0.58, 0), mats.travertine);
        const net = new THREE.Mesh(new THREE.BoxGeometry(31, 1.4, 0.22).translate(cx, 1.25, 0), mats.archGlass);
        court.receiveShadow = cLine.receiveShadow = true;
        regMesh(cLine, 0, rg); regMesh(court, 0, rg); regMesh(midLine, 0, rg); regMesh(net, 1, rg);
      }

      // Shimmering 46 m Community Lap Pool + Travertine Sun Deck + Oak Cabana Pergola
      const poolRim = new THREE.Mesh(new THREE.BoxGeometry(52, 0.65, 28).translate(52, 0.32, 0), mats.travertine);
      const poolW = new THREE.Mesh(new THREE.BoxGeometry(46, 0.72, 22).translate(52, 0.36, 0), mats.water);
      const poolGlow = new THREE.Mesh(new THREE.BoxGeometry(46.8, 0.14, 22.8).translate(52, 0.74, 0), mats.hubGlow);
      poolRim.receiveShadow = true;
      regMesh(poolRim, 0, rg); regMesh(poolW, 1, rg); regMesh(poolGlow, 1, rg);

      // Cantilevered Community Clubhouse & Bleacher Pavilion overlooking courts & pool!
      const club = new THREE.Mesh(new THREE.BoxGeometry(84, 7.5, 16).translate(12, 4.1, -32), mats.travertine);
      const clubShop = new THREE.Mesh(new THREE.BoxGeometry(84.6, 5.4, 16.6).translate(12, 3.2, -32), mats.shopfront);
      const clubRoof = new THREE.Mesh(new THREE.BoxGeometry(92, 0.9, 24).translate(12, 8.3, -29), mats.oak);
      const clubGrn = new THREE.Mesh(new THREE.BoxGeometry(82, 0.8, 18).translate(12, 9.0, -30), mats.heroGreen);
      club.castShadow = clubRoof.castShadow = true;
      regMesh(club, 0, rg); regMesh(clubShop, 0, rg); regMesh(clubRoof, 0, rg); regMesh(clubGrn, 0, rg);
      lamps.push({ th: xToTh(575 - 50), z: -120, h: 0.24, yaw: 0, pool: true });
      lamps.push({ th: xToTh(575 + 50), z: -120, h: 0.24, yaw: 0, pool: true });
    }

    // ====================================================================
    // 4. 44 WARM STEPPED CREW SUPERBLOCKS & CLIFFSIDE COURTYARD RESIDENCES
    //    (Warm Masonry & Cedar Balconies Dominating — Zero Generic Blue Boxes!)
    // ====================================================================
    {
      const blkStone = mergeGeometries([
        boxPart(38, 10, 28, 0, 5, 0),
        boxPart(34, 14, 24, -1, 17, 0),
        boxPart(24, 10, 18, -3, 29, 0),
        // Deep masonry corner pilasters & horizontal stone stringcourses
        boxPart(39.6, 1.0, 29.6, 0, 10.2, 0),
        boxPart(35.6, 1.0, 25.6, -1, 24.2, 0),
        boxPart(5.6, 14.2, 24.8, -15.4, 17, 0),
        boxPart(5.6, 14.2, 24.8, 13.4, 17, 0),
        boxPart(4.8, 10.2, 18.8, -12.6, 29, 0),
        boxPart(4.8, 10.2, 18.8, 6.6, 29, 0),
      ]);
      const blkShop = boxPart(38.5, 6.4, 28.5, 0, 3.2, 0);
      const blkGlass = mergeGeometries([
        boxPart(22, 8.8, 24.4, -1, 17.2, 0),
        boxPart(34.4, 8.8, 15.5, -1, 17.2, 0),
        boxPart(14.5, 6.4, 18.4, -3, 29.0, 0),
      ]);
      const blkOak = mergeGeometries([
        boxPart(36.8, 0.55, 26.8, -1, 17.4, 0), // mid-level wrap cedar balcony
        boxPart(36.2, 0.55, 26.2, -1, 24.8, 0),
        boxPart(25.8, 0.55, 19.8, -3, 34.4, 0),
        boxPart(18, 0.35, 12, -3, 37.5, 0),     // rooftop community pergola
        cylPart(0.20, 0.22, 3.2, 5, -11, 35.9, -4.5), cylPart(0.20, 0.22, 3.2, 5, 5, 35.9, -4.5),
        cylPart(0.20, 0.22, 3.2, 5, -11, 35.9, 4.5),  cylPart(0.20, 0.22, 3.2, 5, 5, 35.9, 4.5),
      ]);
      const blkGreen = mergeGeometries([
        boxPart(10, 0.85, 21, 11.5, 25.3, 0),
        boxPart(22, 0.85, 16, -3, 34.9, 0),
      ]);

      const blocks = [
        // West Valley Superblocks (x = 75..445)
        [95, -108, 0.04, 1.0, 1.05], [175, -112, -0.04, 1.05, 1.15], [260, -110, 0.06, 1.0, 1.10],
        [345, -115, -0.05, 1.05, 1.20], [95, -178, 0.0, 1.08, 1.15], [190, -182, 0.04, 1.04, 1.25],
        [285, -178, -0.04, 1.05, 1.18], [380, -180, 0.05, 1.0, 1.10],
        [105, 108, -0.05, 1.0, 1.05], [190, 112, 0.05, 1.05, 1.15], [275, 115, -0.04, 1.0, 1.12],
        [365, 118, 0.06, 1.05, 1.18], [450, 115, -0.04, 1.0, 1.08],
        [115, 178, 0.0, 1.08, 1.22], [220, 182, 0.04, 1.06, 1.18], [325, 180, -0.04, 1.05, 1.25], [435, 180, 0.05, 1.02, 1.15],
        // Central & East Valley Superblocks flanking Night-Market & Spoke 6 (x = 740..1670)
        [755, -115, 0.04, 1.05, 1.20], [845, -115, -0.04, 1.08, 1.28], [935, -115, 0.05, 1.04, 1.18],
        [1035, -118, -0.05, 1.06, 1.22], [1135, -118, 0.04, 1.05, 1.16], [1230, -115, -0.04, 1.02, 1.12],
        [755, -182, 0.0, 1.08, 1.25], [860, -182, 0.04, 1.05, 1.30], [970, -182, -0.04, 1.06, 1.22],
        [1080, -182, 0.05, 1.04, 1.18], [1190, -182, -0.03, 1.05, 1.20],
        // South Flank behind Night-Market Arcade
        [595, 175, 0.04, 1.08, 1.25], [705, 178, -0.04, 1.06, 1.22], [815, 178, 0.05, 1.08, 1.28],
        [925, 178, -0.05, 1.04, 1.20], [1035, 175, 0.04, 1.06, 1.18], [1155, 158, -0.04, 1.05, 1.15],
        [1245, 155, 0.05, 1.02, 1.12],
        // East Flank sweeping toward Meridian Core's Westgate Arch (x = 1585..1685)
        [1625, -118, -0.04, 1.04, 1.15], [1635, -182, 0.04, 1.06, 1.20],
        [1625, 118, 0.04, 1.04, 1.15], [1635, 182, -0.04, 1.06, 1.20],
        // Outer Cliff Wall Stepped Residences (+28 m on both flanks)
        ...[110, 250, 390, 530, 670, 810, 950, 1090, 1230, 1370, 1510, 1645].flatMap((cx) => [
          [cx, -278, 0, 1.45, 1.15],
          [cx, 278, Math.PI, 1.45, 1.15],
        ]),
      ];

      const bSI = new THREE.InstancedMesh(blkStone, mats.warmStone, blocks.length);
      const bShI = new THREE.InstancedMesh(blkShop, mats.shopfront, blocks.length);
      const bGI = new THREE.InstancedMesh(blkGlass, mats.curtainGlass, blocks.length);
      const bOI = new THREE.InstancedMesh(blkOak, mats.oak, blocks.length);
      const bGrI = new THREE.InstancedMesh(blkGreen, mats.heroGreen, blocks.length);
      bSI.castShadow = bSI.receiveShadow = bOI.castShadow = true;
      blocks.forEach(([bx, bz, yaw, sc, hSc], i) => {
        const baseH = Math.abs(bz) > 250 ? 28.0 : 0.16;
        makeRingMatrix(xToTh(bx), bz, baseH, sc, hSc, sc, yaw, _m4);
        bSI.setMatrixAt(i, _m4); bShI.setMatrixAt(i, _m4); bGI.setMatrixAt(i, _m4); bOI.setMatrixAt(i, _m4); bGrI.setMatrixAt(i, _m4);
        bSI.setColorAt(i, tmpColor.setHex(pick(palBlock)));
        windows.push({ th: xToTh(bx), z: bz, h: baseH + 18 * hSc, sx: 32 * sc, sy: 22 * hSc, sz: 24 * sc, yaw });
      });
      bSI.instanceMatrix.needsUpdate = bShI.instanceMatrix.needsUpdate = bGI.instanceMatrix.needsUpdate = bOI.instanceMatrix.needsUpdate = bGrI.instanceMatrix.needsUpdate = bSI.instanceColor.needsUpdate = true;
      regMesh(bSI, 0, innerGrp); regMesh(bShI, 0, innerGrp); regMesh(bGI, 0, innerGrp); regMesh(bOI, 0, innerGrp); regMesh(bGrI, 0, innerGrp);
    }

    // ====================================================================
    // 5. SPOKE 6 CREW TRANSIT AMPHITHEATER, PARKED CARTS, TREES & 140 RESIDENTS
    // ====================================================================
    {
      // Terraced Civic Amphitheater Steps overlooking Spoke 6 Roundabout (x = 1440, z = ±88)
      for (const sgn of [-1, 1]) {
        const sg = placeGroup(1440, sgn * 92, 0.20, sgn > 0 ? Math.PI : 0);
        for (let st = 0; st < 5; st++) {
          const step = new THREE.Mesh(new THREE.BoxGeometry(74 - st * 4, 0.9, 3.6).translate(0, 0.45 + st * 0.85, -st * 3.4), mats.travertine);
          step.receiveShadow = true; regMesh(step, 0, sg);
        }
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(56, 0.6, 8).translate(0, 8.2, -16), mats.oak), 0, sg);
        for (const cx of [-24, 0, 24]) regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 4.2, 6).translate(cx, 6.2, -16), mats.bronze), 0, sg);
      }

      // 32 Parked Electric Neighborhood Carts beside Spoke 6 Plaza & Sports Commons
      const cartSpots = [];
      for (let i = 0; i < 16; i++) cartSpots.push([1328 + (i % 8) * 7.2, -110 - Math.floor(i / 8) * 9, 0.24, Math.PI * 0.5]);
      for (let i = 0; i < 16; i++) cartSpots.push([1500 + (i % 8) * 7.2, 110 + Math.floor(i / 8) * 9, 0.24, Math.PI * 0.5]);
      const cartBodyGeo = mergeGeometries([boxPart(3.3, 0.72, 1.52, 0, 0.56, 0), boxPart(2.2, 0.58, 1.38, -0.1, 1.15, 0)]);
      const cartCols = [0xe8dfd0, 0xb35d42, 0x5c7352, 0x4b6478, 0xc9b492];
      const cBI = new THREE.InstancedMesh(cartBodyGeo, mats.warmStone, cartSpots.length);
      cartSpots.forEach(([cx, cz, ch, yaw], i) => {
        makeRingMatrix(xToTh(cx), cz, ch, 1, 1, 1, yaw, _m4);
        cBI.setMatrixAt(i, _m4); cBI.setColorAt(i, tmpColor.setHex(cartCols[i % cartCols.length]));
      });
      cBI.instanceMatrix.needsUpdate = cBI.instanceColor.needsUpdate = true;
      regMesh(cBI, 0, innerGrp);
    }

    // Lush Street Trees, Cypress Arrival Boulevard & Warm Neighborhood Streetlamps
    const cypressList = [];
    for (let x = 55; x <= 1685; x += 56) {
      const th = xToTh(x), rp = roadProfile(th);
      for (const sgn of [-1, 1]) {
        const tz = rp.z + sgn * (rp.splitHalf + rp.roadW * 0.5 + 11);
        if (!nearSpokePlaza(th, tz, 70)) {
          if (x > 1520) cypressList.push({ th, z: tz, h: 0.20, s: 1.15 + rand() * 0.25, col: pick(palTree) });
          else trees.push({ th, z: tz, h: 0.18, s: 0.95 + rand() * 0.35, col: pick(palTree) });
          lamps.push({ th, z: rp.z + sgn * (rp.splitHalf + rp.roadW * 0.5 + 2.0), h: rp.h, yaw: sgn * Math.PI * 0.5, pool: true });
        }
        if (x % 112 === 55) cypressList.push({ th, z: sgn * 238, h: 11.2, s: 1.05 + rand() * 0.3, col: pick(palTree) });
      }
    }
    if (cypressList.length) {
      const cyI = new THREE.InstancedMesh(cypressGeo, mats.foliage, cypressList.length);
      cyI.castShadow = true;
      cypressList.forEach((cy, i) => {
        makeRingMatrix(cy.th, cy.z, cy.h, cy.s, cy.s, cy.s, i * 1.4, _m4);
        cyI.setMatrixAt(i, _m4); cyI.setColorAt(i, tmpColor.setHex(cy.col));
      });
      cyI.instanceMatrix.needsUpdate = cyI.instanceColor.needsUpdate = true;
      regMesh(cyI, 0, innerGrp);
    }

    // 140 Strolling Crew Residents across Westgate Night-Market, Sports Commons & Spoke 6 Plaza
    const peds = [];
    for (let i = 0; i < 140; i++) {
      const inMkt = i < 84;
      const px0 = inMkt ? (540 + rand() * 540) : (1320 + rand() * 240);
      const pz0 = inMkt ? (90 + rand() * 18) : ((rand() < 0.5 ? -1 : 1) * (58 + rand() * 34));
      peds.push({ x0: px0, z0: pz0, amp: 16 + rand() * 26, ph: rand() * TWO_PI, pCol: pick(palPants), tCol: pick(palTops) });
    }
    const pLegI = new THREE.InstancedMesh(mergeGeometries([cylPart(0.085, 0.075, 0.86, 5, -0.1, 0.43, 0), cylPart(0.085, 0.075, 0.86, 5, 0.1, 0.43, 0)]), mats.person, peds.length);
    const pTopI = new THREE.InstancedMesh(boxPart(0.40, 0.62, 0.22, 0, 1.15, 0), mats.person, peds.length);
    const pHeadI = new THREE.InstancedMesh(cleanGeo(new THREE.SphereGeometry(0.15, 6, 5).translate(0, 1.62, 0)), mats.person, peds.length);
    peds.forEach((p, i) => {
      pLegI.setColorAt(i, tmpColor.setHex(p.pCol)); pTopI.setColorAt(i, tmpColor.setHex(p.tCol)); pHeadI.setColorAt(i, tmpColor.setHex(0xd6b092));
    });
    pLegI.instanceColor.needsUpdate = pTopI.instanceColor.needsUpdate = pHeadI.instanceColor.needsUpdate = true;
    regMesh(pLegI, 0, innerGrp); regMesh(pTopI, 0, innerGrp); regMesh(pHeadI, 0, innerGrp);

    return {
      update(t) {
        for (let i = 0; i < peds.length; i++) {
          const p = peds[i];
          const px = p.x0 + Math.sin(t * 0.14 + p.ph) * p.amp;
          const bob = 0.24 + Math.abs(Math.sin(t * 4.2 + p.ph)) * 0.06;
          makeRingMatrix(xToTh(px), p.z0, bob, 1, 1, 1, Math.cos(t * 0.14 + p.ph) >= 0 ? 0 : Math.PI, _m4);
          pLegI.setMatrixAt(i, _m4); pTopI.setMatrixAt(i, _m4); pHeadI.setMatrixAt(i, _m4);
        }
        pLegI.instanceMatrix.needsUpdate = pTopI.instanceMatrix.needsUpdate = pHeadI.instanceMatrix.needsUpdate = true;
      },
    };
  }
