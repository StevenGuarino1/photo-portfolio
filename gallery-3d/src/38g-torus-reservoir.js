  // ======================================================================
  // Stanford Torus Orbital Habitat — Module G: District 4 "Deep Reservoir & Forest Reserve"
  //
  // Spans 157.5 deg .. 202.5 deg (center 180 deg, 1,728 m long x 640 m wide, x in [0..1728 m]):
  //   - Directly opposite Meridian Core (hangs upside-down straight overhead in the Torus sky!)
  //   - Integrates seamlessly around 38a's Twin-Arch Bronze Suspension Reservoir Bridge!
  //   - UNIQUE SPATIAL IDENTITY (Alpine Fjord Sea x Pacific-Northwest Primeval Forest Sanctuary):
  //       * 12 Multi-Tiered Sculpted Wooded Fjord Islands with rocky ledges & glowing shoreline beacons
  //       * Lakeside Timber-and-Glass Eco-Lodge, Floating Oak Marina Piers & 10 Animated Solar Boats
  //       * Elevated Timber Island Boardwalk & Arched Footbridges weaving across the South fjord
  //       * 6 Dramatic Cliffside Mountain Waterfalls tumbling down the +48 m walls with mist plunge pools
  //       * Cantilevered Glass Viewing Balconies & Warm Lanterns enhancing the Twin-Arch Bridge
  //       * Dense Primeval Alpine Forest Canopy (340+ trees & 180+ tall pines/cypresses on both cliffs!)
  //   - Reuses ONLY ctx.mats.* (adds 0 new shader programs!).
  // ======================================================================

  function TORUS_BUILD_RESERVOIR(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      angDist, roadProfile, nearRoadCorridor, deckElev, posAt,
      makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats, cypressGeo, shrubGeo,
    } = ctx;

    const { trees, lamps, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    const TH_C = 180 * DEG;
    const xToTh = (x) => TH_C + (x - 864) / Rm;

    // Deep alpine emerald, spruce, cedar & cool fjord granite palette
    const palPine = [0x2d5438, 0x396642, 0x45744a, 0x244830, 0x4e7e50];
    const palRock = [0x8b8882, 0x7b7a75, 0x99958d, 0x70726e];
    const palBoat = [0xe8dfd0, 0xc47a5a, 0x4b6c7a, 0xd4a95a, 0x5c7a5e];

    function placeGroup(x, z, h = 0, yaw = 0) {
      const grp = new THREE.Group(); grp.userData.keep = true;
      makeRingMatrix(xToTh(x), z, h, 1, 1, 1, yaw, _m4);
      grp.matrixAutoUpdate = false; grp.matrix.copy(_m4);
      innerGrp.add(grp);
      return grp;
    }

    // ====================================================================
    // 1. 12 SCULPTED MULTI-TIERED WOODED FJORD ISLANDS
    // ====================================================================
    const islands = [
      // North Fjord Islands
      { x: 280,  z: -102, rx: 52, rz: 30, h: 5.5, yaw: 0.18 },
      { x: 470,  z: -124, rx: 64, rz: 34, h: 7.2, yaw: -0.14 },
      { x: 675,  z: -115, rx: 56, rz: 28, h: 5.8, yaw: 0.12 },
      { x: 1055, z: -118, rx: 62, rz: 32, h: 6.8, yaw: -0.16 },
      { x: 1265, z: -110, rx: 58, rz: 30, h: 6.2, yaw: 0.22 },
      { x: 1470, z: -98,  rx: 48, rz: 26, h: 5.0, yaw: -0.12 },
      // South Fjord Islands (connected by timber boardwalk trail!)
      { x: 335,  z: 108,  rx: 50, rz: 28, h: 5.2, yaw: -0.15 },
      { x: 565,  z: 118,  rx: 66, rz: 34, h: 7.5, yaw: 0.14 },
      { x: 815,  z: 124,  rx: 68, rz: 36, h: 8.2, yaw: -0.08 },
      { x: 1035, z: 118,  rx: 58, rz: 32, h: 6.6, yaw: 0.16 },
      { x: 1245, z: 112,  rx: 60, rz: 30, h: 6.0, yaw: -0.18 },
      { x: 1455, z: 96,   rx: 46, rz: 26, h: 4.8, yaw: 0.10 },
    ];

    const cypressList = [], shrubList = [];
    const rockParts = [], grassParts = [];

    islands.forEach((isl, idx) => {
      const ig = placeGroup(isl.x, isl.z, -0.5, isl.yaw);
      // 3 stepped natural granite & verdant meadow tiers rising cleanly from reservoir floor!
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(isl.rx * 0.94, isl.rx * 1.12, 2.8, 16).scale(1, 1, isl.rz / isl.rx).translate(0, 1.4, 0), mats.warmStone);
      const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(isl.rx * 0.74, isl.rx * 0.90, isl.h * 0.55, 16).scale(1, 1, isl.rz / isl.rx).translate(0, 2.4 + isl.h * 0.26, 0), mats.heroGreen);
      const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(isl.rx * 0.42, isl.rx * 0.64, isl.h * 0.45, 14).scale(1, 1, isl.rz / isl.rx).translate(isl.rx * 0.08, 2.4 + isl.h * 0.72, 0), mats.heroGreen);
      tier1.receiveShadow = tier2.receiveShadow = tier3.receiveShadow = true;
      regMesh(tier1, 0, ig); regMesh(tier2, 0, ig); regMesh(tier3, 0, ig);

      // Small timber meditation/fishing gazebo on every 3rd island
      if (idx % 3 === 1) {
        const gzY = 2.6 + isl.h * 0.92;
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.5, 12).translate(isl.rx * 0.08, gzY, 0), mats.oak), 0, ig);
        regMesh(new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.2, 12).translate(isl.rx * 0.08, gzY + 5.2, 0), mats.bronze), 0, ig);
        regMesh(new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 5).translate(isl.rx * 0.08, gzY + 3.4, 0), mats.lampGlow), 0, ig);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TWO_PI;
          regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 5).translate(isl.rx * 0.08 + Math.cos(a) * 6.2, gzY + 1.9, Math.sin(a) * 6.2), mats.oak), 0, ig);
        }
      }

      // Lush mixed conifer & broadleaf forest crowning every island!
      for (let t = 0; t < 11; t++) {
        const a = rand() * TWO_PI, r = Math.sqrt(rand()) * 0.72;
        const tx = isl.x + Math.cos(a) * isl.rx * r;
        const tz = isl.z + Math.sin(a) * isl.rz * r;
        const thH = 2.2 + (1 - r) * isl.h * 0.82;
        if (t % 2 === 0) trees.push({ th: xToTh(tx), z: tz, h: thH, s: 1.0 + rand() * 0.55, col: pick(palPine) });
        else cypressList.push({ th: xToTh(tx), z: tz, h: thH, s: 1.1 + rand() * 0.65, col: pick(palPine) });
      }
      // Shoreline warm bronze beacon post facing the reservoir bridge
      lamps.push({ th: xToTh(isl.x), z: isl.z - Math.sign(isl.z) * (isl.rz * 0.85), h: 1.9, yaw: 0, pool: true });
    });

    // ====================================================================
    // 2. TIMBER ISLAND BOARDWALK & ARCHED FOOTBRIDGES (SOUTH FJORD CHAIN)
    // ====================================================================
    const southLinks = [
      [565 + 52, 118, 815 - 56, 124],
      [815 + 56, 124, 1035 - 48, 118],
      [1035 + 48, 118, 1245 - 48, 112],
    ];
    southLinks.forEach(([x0, z0, x1, z1]) => {
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      const len = Math.hypot(x1 - x0, z1 - z0), yaw = -Math.atan2(z1 - z0, x1 - x0);
      const bg = placeGroup(mx, mz, 2.2, yaw);
      const dk = new THREE.Mesh(new THREE.BoxGeometry(len + 12, 0.45, 5.2).translate(0, 1.4, 0), mats.oak);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(len * 0.5, 0.55, 6, 22, Math.PI).scale(1, 0.14, 1).translate(0, -0.4, 0), mats.bronze);
      dk.castShadow = dk.receiveShadow = true;
      regMesh(dk, 0, bg); regMesh(arch, 0, bg);
      for (const rz of [-2.4, 2.4]) {
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(len + 10, 0.14, 0.14).translate(0, 2.5, rz), mats.bronze), 0, bg);
      }
      for (let lx = -len * 0.35; lx <= len * 0.35; lx += len * 0.35) {
        regMesh(new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5).translate(lx, 2.9, -2.4), mats.lampGlow), 0, bg);
        regMesh(new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5).translate(lx, 2.9, 2.4), mats.lampGlow), 0, bg);
      }
    });

    // ====================================================================
    // 3. LAKESIDE ECO-LODGE, CEDAR BOATHOUSE MARINA & 10 SOLAR SAILBOATS
    // ====================================================================
    {
      // North Shore Eco-Lodge perched overlooking the Twin-Arch Suspension Bridge (x = 864, z = -196)
      const lg = placeGroup(864, -196, 0.5, 0);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(78, 1.6, 36).translate(0, 2.2, 4), mats.oak);
      const stilts = [];
      for (let sx = -34; sx <= 34; sx += 11.3) for (const sz of [-10, 4, 18]) stilts.push(cylPart(0.45, 0.55, 5.5, 6, sx, 0, sz));
      const lodgeStone = new THREE.Mesh(new THREE.BoxGeometry(58, 11.5, 22).translate(0, 8.6, -2), mats.travertine);
      const lodgeGlass = new THREE.Mesh(new THREE.BoxGeometry(58.8, 7.6, 22.8).translate(0, 7.2, -2), mats.shopfront);
      const lodgeRoof = new THREE.Mesh(new THREE.BoxGeometry(68, 1.2, 32).translate(0, 15.0, 0), mats.oak);
      const lodgeGreen = new THREE.Mesh(new THREE.BoxGeometry(60, 0.9, 24).translate(0, 15.9, 0), mats.heroGreen);
      // Warm fireplace/hearth lantern tower rising above the lodge roof
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(6.4, 22, 6.4).translate(-18, 11, -4), mats.travertine);
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.8, 4.6).translate(-18, 22.8, -4), mats.lampGlow);
      deck.castShadow = deck.receiveShadow = lodgeStone.castShadow = lodgeRoof.castShadow = true;
      regMesh(new THREE.Mesh(mergeGeometries(stilts), mats.oak), 0, lg);
      regMesh(deck, 0, lg); regMesh(lodgeStone, 0, lg); regMesh(lodgeGlass, 0, lg);
      regMesh(lodgeRoof, 0, lg); regMesh(lodgeGreen, 0, lg); regMesh(hearth, 0, lg); regMesh(lantern, 0, lg);

      // 4 Floating Cedar Marina Finger Piers extending into the turquoise fjord!
      for (const px of [-24, -8, 8, 24]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 32).translate(px, 0.55, 34), mats.oak);
        const pGlow = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5).translate(px, 1.8, 49.5), mats.lampGlow);
        pier.receiveShadow = true;
        regMesh(pier, 0, lg); regMesh(pGlow, 0, lg);
      }
      // Boathouse Pavilion on the East end of the marina
      const bh = new THREE.Mesh(new THREE.BoxGeometry(20, 6.5, 16).translate(48, 3.6, 6), mats.oak);
      const bhRoof = new THREE.Mesh(new THREE.BoxGeometry(23, 0.8, 19).translate(48, 7.2, 6), mats.bronze);
      regMesh(bh, 0, lg); regMesh(bhRoof, 0, lg);
    }

    // 10 Animated Sleek Solar Sailboats / Lake Skiffs gliding calmly across the Deep Reservoir!
    const boats = [];
    for (let i = 0; i < 10; i++) {
      boats.push({
        x0: 360 + (i / 10) * 1020,
        z0: (i % 2 ? 1 : -1) * (62 + (i % 3) * 28),
        ampX: 46 + (i % 3) * 28,
        ampZ: 14 + (i % 2) * 12,
        ph: i * 1.27,
        col: palBoat[i % palBoat.length],
      });
    }
    const hullGeo = mergeGeometries([
      boxPart(7.8, 1.1, 2.8, 0, 0.55, 0),
      cylPart(0.15, 1.35, 3.2, 6, 5.2, 0.55, 0, 0, -Math.PI * 0.5),
      boxPart(2.8, 0.9, 2.2, -0.8, 1.45, 0),
    ]);
    const sailGeo = mergeGeometries([
      cylPart(0.08, 0.11, 7.6, 5, 0.6, 4.4, 0),
      boxPart(3.8, 5.8, 0.12, -1.2, 4.8, 0),
    ]);
    const boatHullI = new THREE.InstancedMesh(hullGeo, mats.warmStone, boats.length);
    const boatSailI = new THREE.InstancedMesh(sailGeo, mats.awning, boats.length);
    boats.forEach((b, i) => {
      boatHullI.setColorAt(i, tmpColor.setHex(b.col));
      boatSailI.setColorAt(i, tmpColor.setHex(0xf5efe2));
    });
    boatHullI.instanceColor.needsUpdate = boatSailI.instanceColor.needsUpdate = true;
    regMesh(boatHullI, 0, innerGrp); regMesh(boatSailI, 0, innerGrp);

    // ====================================================================
    // 4. 6 DRAMATIC CLIFFSIDE MOUNTAIN WATERFALLS POURING INTO THE FJORD
    //    Tumbles cleanly from z=±288 (h=48) -> ±256 (h=28) -> ±224 (h=11) -> ±178 (water!)
    // ====================================================================
    for (const [wx, side] of [[420, -1], [864, 1], [1310, -1], [580, 1], [1150, -1], [1420, 1]]) {
      const wg = placeGroup(wx, side * 182, 0, side > 0 ? Math.PI : 0);
      // Local -Z climbs OUTWARD up the stepped cliff wall; local +Z is toward the reservoir!
      const wf1 = new THREE.Mesh(new THREE.BoxGeometry(12, 24, 2.4).rotateX(0.42).translate(0, 38, -96), mats.water);
      const wf2 = new THREE.Mesh(new THREE.BoxGeometry(14, 21, 2.6).rotateX(0.46).translate(0, 20, -62), mats.water);
      const wf3 = new THREE.Mesh(new THREE.BoxGeometry(17, 16, 2.8).rotateX(0.50).translate(0, 6.2, -26), mats.water);
      const mist1 = new THREE.Mesh(new THREE.BoxGeometry(13, 24, 0.8).rotateX(0.42).translate(0, 38, -94.2), mats.stationGlow);
      const mist2 = new THREE.Mesh(new THREE.BoxGeometry(15, 21, 0.8).rotateX(0.46).translate(0, 20, -60.2), mats.stationGlow);
      const mist3 = new THREE.Mesh(new THREE.BoxGeometry(18, 16, 0.8).rotateX(0.50).translate(0, 6.2, -24.2), mats.stationGlow);
      // Concentric glowing foam splash rings right on the reservoir water surface!
      const splash1 = new THREE.Mesh(new THREE.TorusGeometry(11.5, 1.35, 6, 24).rotateX(Math.PI * 0.5).translate(0, 0.62, -6), mats.stationGlow);
      const splash2 = new THREE.Mesh(new THREE.TorusGeometry(17.5, 0.55, 6, 26).rotateX(Math.PI * 0.5).translate(0, 0.48, -6), mats.hubGlow);
      regMesh(wf1, 1, wg); regMesh(wf2, 1, wg); regMesh(wf3, 1, wg);
      regMesh(mist1, 1, wg); regMesh(mist2, 1, wg); regMesh(mist3, 1, wg);
      regMesh(splash1, 1, wg); regMesh(splash2, 1, wg);
    }

    // ====================================================================
    // 5. TWIN-ARCH BRIDGE VIEWING BALCONIES & GOLDEN BRIDGE LANTERNS
    // ====================================================================
    for (const bx of [580, 864, 1148]) {
      const th = xToTh(bx), rp = roadProfile(th);
      for (const sgn of [-1, 1]) {
        const bz = rp.z + sgn * (rp.splitHalf + rp.roadW * 0.5 + 4.5);
        const bg = placeGroup(bx, bz, rp.h, 0);
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(8.2, 7.6, 0.9, 18).translate(0, -0.2, 0), mats.travertine), 0, bg);
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(8.0, 0.22, 6, 20).rotateX(Math.PI * 0.5).translate(0, 1.1, 0), mats.bronze), 0, bg);
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(7.9, 7.9, 1.0, 20, 1, true).translate(0, 0.6, 0), mats.archGlass), 1, bg);
        lamps.push({ th, z: bz, h: rp.h + 0.3, yaw: sgn * Math.PI * 0.5, pool: true });
      }
    }
    for (let x = 80; x <= 1650; x += 92) {
      const th = xToTh(x), rp = roadProfile(th);
      lamps.push({ th, z: rp.z - (rp.splitHalf + rp.roadW * 0.5 + 1.8), h: rp.h, yaw: -Math.PI * 0.5, pool: false });
      lamps.push({ th, z: rp.z + (rp.splitHalf + rp.roadW * 0.5 + 1.8), h: rp.h, yaw: Math.PI * 0.5, pool: false });
    }

    // ====================================================================
    // 6. DENSE PRIMEVAL ALPINE FOREST BLANKETING BOTH STEPPED FJORD CLIFFS
    // ====================================================================
    for (let i = 0; i < 480; i++) {
      const fx = 24 + rand() * 1680;
      const side = i % 2 ? 1 : -1;
      const fz = side * (190 + rand() * 116);
      const fh = deckElev(fz, "agri");
      const sc = 1.15 + rand() * 0.85;
      if (i % 2 === 0) cypressList.push({ th: xToTh(fx), z: fz, h: fh, s: sc * 1.25, col: pick(palPine) });
      else trees.push({ th: xToTh(fx), z: fz, h: fh, s: sc, col: pick(palPine) });
    }
    if (cypressList.length) {
      const cyI = new THREE.InstancedMesh(cypressGeo, mats.foliage, cypressList.length);
      cyI.castShadow = true;
      cypressList.forEach((cy, i) => {
        makeRingMatrix(cy.th, cy.z, cy.h, cy.s, cy.s, cy.s, i * 1.2, _m4);
        cyI.setMatrixAt(i, _m4); cyI.setColorAt(i, tmpColor.setHex(cy.col));
      });
      cyI.instanceMatrix.needsUpdate = cyI.instanceColor.needsUpdate = true;
      regMesh(cyI, 0, innerGrp);
    }

    return {
      update(t) {
        for (let i = 0; i < boats.length; i++) {
          const b = boats[i];
          const bx = b.x0 + Math.sin(t * 0.08 + b.ph) * b.ampX;
          const bz = b.z0 + Math.cos(t * 0.11 + b.ph) * b.ampZ;
          const dx = Math.cos(t * 0.08 + b.ph) * b.ampX * 0.08;
          const dz = -Math.sin(t * 0.11 + b.ph) * b.ampZ * 0.11;
          const yaw = -Math.atan2(dz, dx);
          makeRingMatrix(xToTh(bx), bz, 0.32 + Math.sin(t * 1.8 + b.ph) * 0.08, 1, 1, 1, yaw, _m4);
          boatHullI.setMatrixAt(i, _m4); boatSailI.setMatrixAt(i, _m4);
        }
        boatHullI.instanceMatrix.needsUpdate = boatSailI.instanceMatrix.needsUpdate = true;
      },
    };
  }
