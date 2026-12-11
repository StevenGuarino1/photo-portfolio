  // ======================================================================
  // Stanford Torus Orbital Habitat — Module H: District 5 "North Commons & Earth Archive"
  //
  // Spans 202.5 deg .. 247.5 deg (center 225 deg, 1,728 m long x 640 m wide, x in [0..1728 m]):
  //   - Wraps Spoke 4's Academic Commons Roundabout at 210 deg (x = 288 m)
  //   - Integrates seamlessly around 38a's Tree-Lined Campus Parkway & Tramway!
  //   - UNIQUE SPATIAL IDENTITY (Marble & Glass University Campus x Monumental Earth Archive):
  //       * The Earth Archive Rotunda (74 m colonnaded dome in a reflecting basin + rotating
  //         bronze armillary sphere & luminous blue-white Earth-Memory Hologram Core!)
  //       * 128 m Planetary Observatory Spire & Circular Sundial Sculpture Amphitheater
  //       * 4 Terraced University Quadrangles with travertine colonnades, glass reading halls & quads
  //       * 2 Graceful Arched Stone-and-Glass Campus Pedestrian Overpasses (+12 m over Parkway!)
  //       * Spoke 4 Academic Arrival Commons, Knowledge Obelisks & Cliffside Faculty Residences
  //       * 90 Strolling Scholars across the campus quads & Archive reflecting walk
  //   - Reuses ONLY ctx.mats.* (adds 0 new shader programs!).
  // ======================================================================

  function TORUS_BUILD_ARCHIVE(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      angDist, roadProfile, nearSpokePlaza, nearRoadCorridor, deckElev, posAt,
      makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats, cypressGeo, shrubGeo,
    } = ctx;

    const { trees, greenRoofs, windows, lamps, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    const TH_C = 225 * DEG;
    const xToTh = (x) => TH_C + (x - 864) / Rm;

    const palCampus = [0xe8dfd0, 0xdfd6c7, 0xe4dcd0, 0xd8d0c2];
    const palTree = [0x507d44, 0x628f4e, 0x456e3e, 0x6e9954];
    const palFlower = [0xc97056, 0x9b7aa6, 0xd9b05c, 0x6d9658];
    const palTops = [0xe4dccb, 0x3b4d63, 0x7d4c4c, 0x4c6858, 0xb89662, 0x333a45];
    const palPants = [0x2a313b, 0x3e444d, 0x494139];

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
    // 1. CAMPUS BOTANICAL LAWN CARPET & TRAVERTINE ARCHIVE ESPLANADE
    // ====================================================================
    addCurvedStrip(8, 1720, 56, () => [-222, 222], 0.14, mats.heroGreen, 0.025, 0);
    // Warm travertine ceremonial esplanade framing the Earth Archive & Observatory axis (cleanly under 0.30 m road!)
    addCurvedStrip(760, 1080, 18, () => [-208, 208], 0.19, mats.promenade, 0.05, 0);
    // Twin Serene Reflecting Rills & Garden Parterres framing the Archive Esplanade!
    for (const sx of [818, 1022]) {
      for (const sz of [-66, 66]) {
        const rg = placeGroup(sx, sz, 0.20, 0);
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(58, 0.36, 12).translate(0, 0.18, 0), mats.travertine), 0, rg);
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(54, 0.28, 8.6).translate(0, 0.26, 0), mats.water), 1, rg);
        trees.push({ th: xToTh(sx - 24), z: sz + (sz > 0 ? 11 : -11), h: 0.22, s: 1.05, col: pick(palTree) });
        trees.push({ th: xToTh(sx + 24), z: sz + (sz > 0 ? 11 : -11), h: 0.22, s: 1.05, col: pick(palTree) });
      }
    }

    // ====================================================================
    // 2. THE MONUMENTAL EARTH ARCHIVE ROTUNDA (x = 920, z = -132)
    //    74 m Colonnaded Sanctuary in Reflecting Basin + Rotating Armillary Earth-Core!
    // ====================================================================
    let armillaryGrp = null;
    {
      const ag = placeGroup(920, -132, 0.22, 0);
      // Circular Reflecting Moat & 4 Cardinal Stone Approach Bridges
      const moatRim = new THREE.Mesh(new THREE.CylinderGeometry(54, 55.5, 0.65, 40).translate(0, 0.32, 0), mats.travertine);
      const moatW = new THREE.Mesh(new THREE.CylinderGeometry(51, 51, 0.72, 40).translate(0, 0.36, 0), mats.water);
      const moatGlow = new THREE.Mesh(new THREE.TorusGeometry(51.2, 0.24, 6, 44).rotateX(Math.PI * 0.5).translate(0, 0.74, 0), mats.hubGlow);
      moatRim.receiveShadow = true;
      regMesh(moatRim, 0, ag); regMesh(moatW, 1, ag); regMesh(moatGlow, 1, ag);
      for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        const br = new THREE.Mesh(new THREE.BoxGeometry(20, 0.6, 10.5).rotateY(ang).translate(Math.cos(ang) * 44, 0.85, Math.sin(ang) * 44), mats.travertine);
        br.receiveShadow = true; regMesh(br, 0, ag);
      }

      // Stepped Sanctuary Plinth & 32 Fluted Travertine Perimeter Columns
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(37, 39.5, 2.8, 36).translate(0, 1.4, 0), mats.travertine);
      const innerDrum = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 16, 32).translate(0, 10.8, 0), mats.shopfront);
      const colP = [];
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * TWO_PI;
        colP.push(cylPart(0.68, 0.84, 18.5, 8, Math.cos(a) * 35.5, 11.8, Math.sin(a) * 35.5));
        colP.push(boxPart(2.0, 0.7, 2.0, Math.cos(a) * 35.5, 21.3, Math.sin(a) * 35.5));
      }
      const colsM = new THREE.Mesh(mergeGeometries(colP), mats.travertine);
      const entab = new THREE.Mesh(new THREE.CylinderGeometry(38.2, 37.5, 2.6, 36).translate(0, 22.8, 0), mats.travertine);
      const bronzeRing = new THREE.Mesh(new THREE.TorusGeometry(37.6, 0.75, 8, 40).rotateX(Math.PI * 0.5).translate(0, 24.4, 0), mats.bronze);
      plinth.castShadow = plinth.receiveShadow = colsM.castShadow = entab.castShadow = true;
      regMesh(plinth, 0, ag); regMesh(innerDrum, 0, ag); regMesh(colsM, 0, ag);
      regMesh(entab, 0, ag); regMesh(bronzeRing, 0, ag);

      // Vaulted Crystal Glass Dome + 16 Bronze Meridian Ribs + Oculus Crown (58 m apex!)
      const domeG = new THREE.Mesh(new THREE.SphereGeometry(35.2, 32, 16, 0, TWO_PI, 0, Math.PI * 0.48).scale(1, 0.92, 1).translate(0, 24.2, 0), mats.glassVault);
      const ribP = [];
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TWO_PI;
        ribP.push(cleanGeo(new THREE.TorusGeometry(35.5, 0.55, 6, 22, Math.PI * 0.48).scale(1, 0.92, 1).rotateY(a).translate(0, 24.2, 0)));
      }
      const ribsM = new THREE.Mesh(mergeGeometries(ribP), mats.bronze);
      const oculus = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.95, 8, 24).rotateX(Math.PI * 0.5).translate(0, 56.2, 0), mats.bronze);
      regMesh(ribsM, 0, ag); regMesh(oculus, 0, ag); regMesh(domeG, 1, ag);

      // Luminous Suspended Holographic Earth-Memory Globe + Slowly Rotating Bronze Armillary Rings!
      armillaryGrp = new THREE.Group();
      armillaryGrp.position.set(0, 39, 0);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(9.2, 18, 14), mats.hubGlow), 1, armillaryGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.42, 6, 32), mats.bronze), 0, armillaryGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.38, 6, 32).rotateX(Math.PI * 0.35), mats.bronze), 0, armillaryGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(16.8, 0.34, 6, 32).rotateY(Math.PI * 0.35), mats.lampGlow), 0, armillaryGrp);
      ag.add(armillaryGrp);
    }

    // ====================================================================
    // 3. 128 m PLANETARY OBSERVATORY SPIRE & SUNDIAL SCULPTURE GARDEN (x = 920, z = +134)
    // ====================================================================
    {
      const og = placeGroup(920, 134, 0.22, 0);
      // Circular Sundial Sculpture Park & Outdoor Amphitheater Steps
      const sundial = new THREE.Mesh(new THREE.CylinderGeometry(44, 45.5, 0.65, 36).translate(0, 0.32, 0), mats.travertine);
      const dialRing = new THREE.Mesh(new THREE.TorusGeometry(38, 0.45, 6, 36).rotateX(Math.PI * 0.5).translate(0, 0.72, 0), mats.bronze);
      sundial.receiveShadow = true;
      regMesh(sundial, 0, og); regMesh(dialRing, 0, og);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TWO_PI;
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 16).rotateY(-a).translate(Math.cos(a) * 30, 0.70, Math.sin(a) * 30), mats.bronze), 0, og);
      }

      // Fluted Tapered Travertine & Bronze Observatory Tower (128 m tall!)
      const tStone = [], tBronze = [];
      tStone.push(cylPart(15.5, 19.5, 22, 20, 0, 11, 0));
      tStone.push(cylPart(11.0, 15.0, 48, 20, 0, 46, 0));
      tStone.push(cylPart(8.4, 10.8, 42, 20, 0, 91, 0));
      for (let f = 0; f < 12; f++) {
        const a = (f / 12) * TWO_PI;
        tBronze.push(boxPart(0.65, 108, 1.4, Math.cos(a) * 12.2, 56, Math.sin(a) * 12.2, -a));
      }
      for (const ry of [22, 52, 82, 112]) {
        tBronze.push(cleanGeo(new THREE.TorusGeometry(16.5 - ry * 0.06, 0.65, 6, 24).rotateX(Math.PI * 0.5).translate(0, ry, 0)));
      }
      const sm = new THREE.Mesh(mergeGeometries(tStone), mats.travertine);
      const bm = new THREE.Mesh(mergeGeometries(tBronze), mats.bronze);
      // Slotted Bronze Observatory Cupola Dome at +114..+128 m + glowing telescope slit!
      const cupola = new THREE.Mesh(new THREE.SphereGeometry(11.2, 20, 12, 0, TWO_PI, 0, Math.PI * 0.55).translate(0, 114, 0), mats.paleSteel);
      const obsRing = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.5, 6, 24).rotateX(Math.PI * 0.5).translate(0, 113.5, 0), mats.hubGlow);
      sm.castShadow = sm.receiveShadow = bm.castShadow = true;
      regMesh(sm, 0, og); regMesh(bm, 0, og); regMesh(cupola, 0, og); regMesh(obsRing, 1, og);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 6).translate(0, 128, 0), mats.beaconRed), 0, og);
      windows.push({ th: xToTh(920), z: 134, h: 64, sx: 24, sy: 96, sz: 24, yaw: 0 });
    }

    // ====================================================================
    // 4. 4 TERRACED UNIVERSITY QUADRANGLES (CLASSICAL-FUTURIST COLONNADES!)
    // ====================================================================
    const quadCenters = [
      { x: 580,  z: -136 },
      { x: 580,  z: 136 },
      { x: 1275, z: -136 },
      { x: 1275, z: 136 },
    ];
    quadCenters.forEach((q, qi) => {
      const qg = placeGroup(q.x, q.z, 0.16, 0);
      // Courtyard paved walk + lush central academic quad lawn + specimen tree
      const walk = new THREE.Mesh(new THREE.BoxGeometry(142, 0.30, 86).translate(0, 0.15, 0), mats.promenade);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(98, 0.44, 48).translate(0, 0.24, 0), mats.heroGreen);
      walk.receiveShadow = lawn.receiveShadow = true;
      regMesh(walk, 0, qg); regMesh(lawn, 0, qg);

      // 3-Wing U-Shaped Travertine Academic Hall framing the green courtyard (open toward the Campus Parkway!)
      const openDir = q.z > 0 ? -1 : 1; // opens toward z = 0
      const backZ = -openDir * 36;
      const stP = [], glP = [], okP = [], grP = [];
      // Back Main Hall (128 x 24 x 20 m) + Two Flanking Wing Halls (24 x 20 x 64 m)
      stP.push(boxPart(128, 22, 22, 0, 11, backZ));
      stP.push(boxPart(24, 18, 66, -54, 9, 0));
      stP.push(boxPart(24, 18, 66, 54, 9, 0));
      // Fluted colonnade arcade pillars lining the inner courtyard!
      for (let cx = -42; cx <= 42; cx += 10.5) stP.push(cylPart(0.45, 0.55, 7.5, 6, cx, 3.75, backZ + openDir * 12.2));
      for (let cz = -24; cz <= 24; cz += 12) {
        stP.push(cylPart(0.45, 0.55, 7.5, 6, -40.5, 3.75, cz));
        stP.push(cylPart(0.45, 0.55, 7.5, 6, 40.5, 3.75, cz));
      }
      // Recessed warm library windows & cedar cornice pergolas + green study roofs
      glP.push(boxPart(118, 12, 22.6, 0, 13.5, backZ));
      glP.push(boxPart(24.6, 10, 56, -54, 11.5, 0));
      glP.push(boxPart(24.6, 10, 56, 54, 11.5, 0));
      okP.push(boxPart(132, 1.2, 25, 0, 22.6, backZ));
      okP.push(boxPart(27, 1.1, 69, -54, 18.5, 0));
      okP.push(boxPart(27, 1.1, 69, 54, 18.5, 0));
      grP.push(boxPart(120, 0.9, 18, 0, 23.6, backZ));
      grP.push(boxPart(20, 0.9, 58, -54, 19.4, 0));
      grP.push(boxPart(20, 0.9, 58, 54, 19.4, 0));

      const sm = new THREE.Mesh(mergeGeometries(stP), mats.travertine);
      const gm = new THREE.Mesh(mergeGeometries(glP), mats.curtainGlass);
      const om = new THREE.Mesh(mergeGeometries(okP), mats.oak);
      const grm = new THREE.Mesh(mergeGeometries(grP), mats.heroGreen);
      // Vaulted glass atrium roof crown on the main hall!
      const vlt = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 78, 14, 1, false, 0, Math.PI).rotateZ(Math.PI * 0.5).translate(0, 23.2, backZ), mats.glassVault);
      sm.castShadow = sm.receiveShadow = om.castShadow = true;
      regMesh(sm, 0, qg); regMesh(gm, 0, qg); regMesh(om, 0, qg); regMesh(grm, 0, qg); regMesh(vlt, 1, qg);

      windows.push({ th: xToTh(q.x), z: q.z + backZ, h: 12, sx: 120, sy: 16, sz: 24, yaw: 0 });
      trees.push({ th: xToTh(q.x - 24), z: q.z, h: 0.45, s: 1.25, col: pick(palTree) });
      trees.push({ th: xToTh(q.x + 24), z: q.z, h: 0.45, s: 1.20, col: pick(palTree) });
      lamps.push({ th: xToTh(q.x), z: q.z + openDir * 28, h: 0.24, yaw: 0, pool: true });
    });

    // ====================================================================
    // 5. 2 GRACEFUL ARCHED CAMPUS PEDESTRIAN OVERPASSES (+12 m OVER PARKWAY)
    // ====================================================================
    for (const bx of [725, 1115]) {
      const th = xToTh(bx), rp = roadProfile(th);
      const bg = placeGroup(bx, rp.z, 0.2, 0);
      const span = 88;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(span * 0.5, 1.35, 8, 28, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.26, 1).translate(0, 2.2, 0), mats.travertine);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, span).translate(0, 12.8, 0), mats.oak);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, span - 10, 12, 1, true, 0, Math.PI).rotateX(Math.PI * 0.5).translate(0, 13.2, 0), mats.archGlass);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, span - 12).translate(0, 12.2, 0), mats.lampGlow);
      arch.castShadow = deck.castShadow = true;
      regMesh(arch, 0, bg); regMesh(deck, 0, bg); regMesh(canopy, 1, bg); regMesh(glow, 0, bg);
      // Flanking curved stair ramps down to the campus quads
      for (const sgn of [-1, 1]) {
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(12, 12.5, 12).translate(0, 6.25, sgn * (span * 0.5 + 4)), mats.travertine), 0, bg);
      }
    }

    // ====================================================================
    // 6. SPOKE 4 ACADEMIC COMMONS, CLIFFSIDE RESIDENCES, TREES & 90 SCHOLARS
    // ====================================================================
    {
      // Knowledge Obelisk Totems flanking Spoke 4 (x = 288) & Archive Esplanade
      const obelisks = [
        [185, -52], [185, 52], [392, -52], [392, 52],
        [815, -52], [815, 52], [1025, -52], [1025, 52],
      ];
      const obBaseI = new THREE.InstancedMesh(boxPart(2.6, 11.5, 2.6, 0, 5.75, 0), mats.travertine, obelisks.length);
      const obGlowI = new THREE.InstancedMesh(boxPart(1.6, 7.2, 2.75, 0, 6.4, 0), mats.totemGlow, obelisks.length);
      obelisks.forEach(([ox, oz], i) => {
        makeRingMatrix(xToTh(ox), oz, 0.22, 1, 1, 1, 0, _m4);
        obBaseI.setMatrixAt(i, _m4); obGlowI.setMatrixAt(i, _m4);
      });
      obBaseI.instanceMatrix.needsUpdate = obGlowI.instanceMatrix.needsUpdate = true;
      regMesh(obBaseI, 0, innerGrp); regMesh(obGlowI, 0, innerGrp);

      // Cliffside Scholar & Faculty Terraced Residences (+28 m on both flanks)
      const resStone = mergeGeometries([
        boxPart(44, 14, 24, 0, 7, 0),
        boxPart(36, 12, 20, 0, 20, 0),
        boxPart(45.5, 1.0, 25.5, 0, 14.2, 0),
        boxPart(37.5, 1.0, 21.5, 0, 26.2, 0),
      ]);
      const resGlass = mergeGeometries([
        boxPart(34, 8.5, 24.4, 0, 7.2, 0),
        boxPart(28, 7.5, 20.4, 0, 20.0, 0),
      ]);
      const resOak = boxPart(38, 0.7, 22, 0, 26.9, 0);
      const resSpots = [];
      for (const side of [-1, 1]) {
        for (let rx = 95; rx <= 1640; rx += 98) resSpots.push([rx, side * 276, side > 0 ? Math.PI : 0]);
      }
      const rSI = new THREE.InstancedMesh(resStone, mats.warmStone, resSpots.length);
      const rGI = new THREE.InstancedMesh(resGlass, mats.curtainGlass, resSpots.length);
      const rOI = new THREE.InstancedMesh(resOak, mats.oak, resSpots.length);
      rSI.castShadow = rSI.receiveShadow = true;
      resSpots.forEach(([rx, rz, yaw], i) => {
        makeRingMatrix(xToTh(rx), rz, 28.0, 1, 1, 1, yaw, _m4);
        rSI.setMatrixAt(i, _m4); rGI.setMatrixAt(i, _m4); rOI.setMatrixAt(i, _m4);
        rSI.setColorAt(i, tmpColor.setHex(pick(palCampus)));
        windows.push({ th: xToTh(rx), z: rz, h: 42, sx: 36, sy: 18, sz: 22, yaw });
      });
      rSI.instanceMatrix.needsUpdate = rGI.instanceMatrix.needsUpdate = rOI.instanceMatrix.needsUpdate = rSI.instanceColor.needsUpdate = true;
      regMesh(rSI, 0, innerGrp); regMesh(rGI, 0, innerGrp); regMesh(rOI, 0, innerGrp);
    }

    // Tree-lined Campus Parkway & Botanical Park Groves + Lamps
    const cypressList = [];
    for (let x = 55; x <= 1675; x += 52) {
      const th = xToTh(x), rp = roadProfile(th);
      for (const sgn of [-1, 1]) {
        const tz = rp.z + sgn * (rp.splitHalf + rp.roadW * 0.5 + 10);
        if (!nearSpokePlaza(th, tz, 72)) {
          trees.push({ th, z: tz, h: 0.18, s: 1.0 + rand() * 0.35, col: pick(palTree) });
          lamps.push({ th, z: rp.z + sgn * (rp.splitHalf + rp.roadW * 0.5 + 2.0), h: rp.h, yaw: sgn * Math.PI * 0.5, pool: true });
        }
        if (x % 104 === 55) cypressList.push({ th, z: sgn * 238, h: 11.2, s: 1.1 + rand() * 0.3, col: pick(palTree) });
      }
    }
    if (cypressList.length) {
      const cyI = new THREE.InstancedMesh(cypressGeo, mats.foliage, cypressList.length);
      cyI.castShadow = true;
      cypressList.forEach((cy, i) => {
        makeRingMatrix(cy.th, cy.z, cy.h, cy.s, cy.s, cy.s, i * 1.3, _m4);
        cyI.setMatrixAt(i, _m4); cyI.setColorAt(i, tmpColor.setHex(cy.col));
      });
      cyI.instanceMatrix.needsUpdate = cyI.instanceColor.needsUpdate = true;
      regMesh(cyI, 0, innerGrp);
    }

    // 90 Strolling Scholars across Archive Esplanade & University Quads
    const peds = [];
    for (let i = 0; i < 90; i++) {
      const px0 = 420 + rand() * 980;
      const pz0 = (rand() < 0.5 ? -1 : 1) * (46 + rand() * 44);
      peds.push({ x0: px0, z0: pz0, amp: 18 + rand() * 32, ph: rand() * TWO_PI, pCol: pick(palPants), tCol: pick(palTops) });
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
        if (armillaryGrp) {
          armillaryGrp.rotation.y = t * 0.22;
          armillaryGrp.rotation.x = Math.sin(t * 0.14) * 0.18;
        }
        for (let i = 0; i < peds.length; i++) {
          const p = peds[i];
          const px = p.x0 + Math.sin(t * 0.11 + p.ph) * p.amp;
          const bob = 0.24 + Math.abs(Math.sin(t * 4.0 + p.ph)) * 0.05;
          makeRingMatrix(xToTh(px), p.z0, bob, 1, 1, 1, Math.cos(t * 0.11 + p.ph) >= 0 ? 0 : Math.PI, _m4);
          pLegI.setMatrixAt(i, _m4); pTopI.setMatrixAt(i, _m4); pHeadI.setMatrixAt(i, _m4);
        }
        pLegI.instanceMatrix.needsUpdate = pTopI.instanceMatrix.needsUpdate = pHeadI.instanceMatrix.needsUpdate = true;
      },
    };
  }
