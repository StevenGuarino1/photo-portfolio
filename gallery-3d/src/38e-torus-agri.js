  // ======================================================================
  // Stanford Torus Orbital Habitat — Module E: District 2 "Sunward Agri-Terraces"
  //
  // Spans 67.5 deg .. 112.5 deg (center 90 deg, 1,728 m long x 640 m wide, x in [0..1728 m]):
  //   - Wraps Spoke 2's 380 m Glass Central Elevator Spire Roundabout at 90 deg (x = 864 m)
  //   - Integrates seamlessly around 38a's Tuscan S-curve rolling hill highway & tramway!
  //   - UNIQUE SPATIAL IDENTITY (Sunlit Tuscan Vineyards x Solarpunk Botanical Conservatories):
  //       * Multi-tiered sculpted vineyard & orchard terraces with stone retaining walls
  //       * 4 Grand Arched Bronze-and-Glass Botanical Conservatories with specimen trees inside
  //       * Twin Stone Irrigation Canals, 6 Oak Footbridges & 4 Animated Timber Waterwheels
  //       * Spoke 2 Agrarian Harvest Market Hub (timber pavilions, colorful awnings & seed silos)
  //       * Hilltop Tuscan Ochre/Terracotta Cliff Villages (+28 m) lined with cypress groves
  //       * 18 Animated Crop-Tending Drones, 60 Strolling Botanists & 24 Farm Utility Carts
  //   - Reuses ONLY ctx.mats.* (adds 0 new shader programs!).
  // ======================================================================

  function TORUS_BUILD_AGRI(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      angDist, roadProfile, nearSpokePlaza, nearRoadCorridor, deckElev, posAt,
      makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats, treeCanopyGeo, treeTrunkGeo, cypressGeo, shrubGeo,
    } = ctx;

    const { trees, greenRoofs, windows, lamps, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    const TH_C = 90 * DEG;
    const xToTh = (x) => TH_C + (x - 864) / Rm;
    const thToX = (th) => 864 + angDist(th, TH_C) * Rm;

    // Warm Tuscan ochre, terracotta, sage-olive & golden harvest palette
    const palVilla = [0xe4c79e, 0xdcb488, 0xe8d5b8, 0xd4a47e, 0xeadcc6];
    const palVine = [0x5d8544, 0x6f964d, 0x4c733a, 0x7da154, 0x567c42];
    const palCrop = [0x8ea652, 0xc9a959, 0x678c49, 0x9b86b0, 0x769952];
    const palAwning = [0xa85d42, 0x5c7a4e, 0xcfa85e, 0x8c6849, 0x6b7e5c];
    const palTops = [0xe2d8c5, 0x5e7852, 0x9c5e44, 0xc7a05e, 0x4b6370, 0x786a58];
    const palPants = [0x3b443e, 0x4c4238, 0x333c44, 0x52483c];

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
    // 1. SUNLIT MEADOW CARPET, TWIN IRRIGATION CANALS & WATERWHEELS
    // ====================================================================
    addCurvedStrip(8, 1720, 56, () => [-222, 222], 0.14, mats.heroGreen, 0.022, 0);

    // Twin stone-curbed irrigation canals meandering along z = -124 and z = +124
    const waterwheels = [];
    for (const sgn of [-1, 1]) {
      const cZ = (x) => sgn * (126 + Math.sin(x * 0.0065) * 14);
      addCurvedStrip(24, 1704, 52, (x) => [cZ(x) - 5.4, cZ(x) + 5.4], 0.20, mats.travertine, 0.06, 0);
      addCurvedStrip(24, 1704, 52, (x) => [cZ(x) - 3.9, cZ(x) + 3.9], 0.28, mats.water, 0.04, 1);

      // 3 Arched Oak Footbridges & 2 Animated Timber Waterwheels per canal
      for (const bx of [320, 864, 1408]) {
        const bz = cZ(bx);
        const bg = placeGroup(bx, bz, 0.24, 0);
        const dk = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.34, 13.5).translate(0, 1.35, 0), mats.oak);
        const ar = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.32, 6, 16, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.24, 1).translate(0, 0.15, 0), mats.bronze);
        dk.castShadow = dk.receiveShadow = true;
        regMesh(dk, 0, bg); regMesh(ar, 0, bg);
        for (const rx of [-2.7, 2.7]) regMesh(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 13.2).translate(rx, 1.85, 0), mats.oak), 0, bg);
      }

      for (const wx of [590, 1140]) {
        const wz = cZ(wx);
        const wg = placeGroup(wx, wz, 0.24, 0);
        // Stone mill pier beside canal
        const pier = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.2, 5.2).translate(0, 2.6, sgn * 5.8), mats.travertine);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.7, 6.4).translate(0, 5.5, sgn * 5.8), mats.oak);
        pier.castShadow = pier.receiveShadow = true;
        regMesh(pier, 0, wg); regMesh(roof, 0, wg);
        // Rotating spoked timber waterwheel dipping into the canal
        const wheel = new THREE.Group();
        wheel.position.set(0, 2.4, sgn * 1.4);
        const wParts = [
          cleanGeo(new THREE.TorusGeometry(2.6, 0.20, 6, 20).translate(0, 0, -0.45)),
          cleanGeo(new THREE.TorusGeometry(2.6, 0.20, 6, 20).translate(0, 0, 0.45)),
        ];
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TWO_PI;
          wParts.push(boxPart(0.16, 5.1, 0.16, 0, 0, 0, 0));
          const blade = boxPart(0.14, 0.65, 1.15, Math.cos(a) * 2.55, Math.sin(a) * 2.55, 0);
          wParts.push(blade);
        }
        regMesh(new THREE.Mesh(mergeGeometries(wParts), mats.oak), 0, wheel);
        wg.add(wheel);
        waterwheels.push({ mesh: wheel, dir: sgn });
      }
    }

    // ====================================================================
    // 2. 4 GRAND ARCHED BRONZE-AND-GLASS BOTANICAL CONSERVATORIES
    // ====================================================================
    const conservatories = [
      { x: 350,  z: -175, yaw: 0.08 },
      { x: 540,  z: 175,  yaw: -0.06 },
      { x: 1185, z: -175, yaw: -0.08 },
      { x: 1385, z: 175,  yaw: 0.06 },
    ];
    conservatories.forEach((c) => {
      const cg = placeGroup(c.x, c.z, 0.18, c.yaw);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(74, 2.6, 38).translate(0, 1.3, 0), mats.travertine);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(66, 0.8, 30).translate(0, 2.9, 0), mats.heroGreen);
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 16.5, 68, 20, 1, false, 0, Math.PI).rotateZ(Math.PI * 0.5).scale(1, 1.28, 1).translate(0, 2.6, 0), mats.glassVault);
      const endCaps = mergeGeometries([
        cylPart(16.2, 16.2, 0.5, 18, -34, 2.6, 0, 0, Math.PI * 0.5),
        cylPart(16.2, 16.2, 0.5, 18, 34, 2.6, 0, 0, Math.PI * 0.5),
      ]);
      const ribParts = [];
      for (let rx = -33; rx <= 33; rx += 11) {
        ribParts.push(cleanGeo(new THREE.TorusGeometry(16.8, 0.45, 6, 22, Math.PI).rotateY(Math.PI * 0.5).scale(1, 1.28, 1).translate(rx, 2.6, 0)));
      }
      // Crown ridge ventilator + warm grow-light bar glowing softly at night
      ribParts.push(boxPart(69, 1.2, 2.4, 0, 24.1, 0));
      const ribs = new THREE.Mesh(mergeGeometries(ribParts), mats.bronze);
      const glowBar = new THREE.Mesh(new THREE.BoxGeometry(64, 0.45, 1.6).translate(0, 22.8, 0), mats.lampGlow);
      plinth.castShadow = plinth.receiveShadow = ribs.castShadow = true;
      regMesh(plinth, 0, cg); regMesh(bed, 0, cg); regMesh(ribs, 0, cg);
      regMesh(glowBar, 0, cg); regMesh(vault, 1, cg);
      regMesh(new THREE.Mesh(endCaps, mats.archGlass), 1, cg);

      // Specimen tropical/citrus trees growing INSIDE the glass conservatory!
      for (const tx of [-20, 0, 20]) {
        trees.push({ th: xToTh(c.x + tx), z: c.z, h: 3.1, s: 1.15 + rand() * 0.25, col: pick(palVine) });
      }
      lamps.push({ th: xToTh(c.x - 39), z: c.z, h: 0.22, yaw: 0, pool: true });
      lamps.push({ th: xToTh(c.x + 39), z: c.z, h: 0.22, yaw: 0, pool: true });
    });

    // ====================================================================
    // 3. SPOKE 2 HARVEST MARKET HUB & GRAIN/SEED SILOS (around x = 864)
    // ====================================================================
    {
      // 4 Rustic Stone & Cedar Harvest Market Pavilions flanking Spoke 2 Roundabout
      const mSpots = [[748, -68, 0.25], [980, -68, -0.25], [748, 68, -0.25], [980, 68, 0.25]];
      const awList = [];
      mSpots.forEach(([mx, mz, yaw], idx) => {
        const mg = placeGroup(mx, mz, 0.20, yaw);
        const base = new THREE.Mesh(new THREE.BoxGeometry(36, 0.9, 18).translate(0, 0.45, 0), mats.travertine);
        const core = new THREE.Mesh(new THREE.BoxGeometry(28, 5.4, 12).translate(0, 3.4, 0), mats.shopfront);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(40, 0.85, 22).translate(0, 7.2, 0), mats.oak);
        const gRoof = new THREE.Mesh(new THREE.BoxGeometry(35, 0.7, 17).translate(0, 7.9, 0), mats.heroGreen);
        const cols = [];
        for (const cx of [-17, -6, 6, 17]) for (const cz of [-9.5, 9.5]) cols.push(cylPart(0.28, 0.34, 6.8, 6, cx, 3.6, cz));
        base.receiveShadow = roof.castShadow = true;
        regMesh(base, 0, mg); regMesh(core, 0, mg); regMesh(roof, 0, mg); regMesh(gRoof, 0, mg);
        regMesh(new THREE.Mesh(mergeGeometries(cols), mats.travertine), 0, mg);
        awList.push({ x: mx, z: mz + (mz > 0 ? -11 : 11), yaw, col: palAwning[idx % palAwning.length] });
        lamps.push({ th: xToTh(mx), z: mz + (mz > 0 ? -14 : 14), h: 0.22, yaw: 0, pool: true });
      });

      const awGeo = boxPart(24, 0.24, 3.8, 0, 4.4, 0);
      const awI = new THREE.InstancedMesh(awGeo, mats.awning, awList.length);
      awList.forEach((a, i) => {
        makeRingMatrix(xToTh(a.x), a.z, 0.20, 1, 1, 1, a.yaw, _m4);
        awI.setMatrixAt(i, _m4); awI.setColorAt(i, tmpColor.setHex(a.col));
      });
      awI.instanceMatrix.needsUpdate = awI.instanceColor.needsUpdate = true;
      regMesh(awI, 0, innerGrp);

      // Twin Clustered Travertine & Bronze Seed/Grain Storage Silos with Catwalk Bridges
      for (const [sx, sz] of [[700, -172], [1028, 172]]) {
        const sg = placeGroup(sx, sz, 0.18, 0);
        const sParts = [], bParts = [];
        for (const ox of [-10, 0, 10]) for (const oz of [-6, 6]) {
          sParts.push(cylPart(4.6, 4.8, 28, 14, ox, 14, oz));
          bParts.push(cylPart(2.2, 4.9, 3.4, 14, ox, 29.7, oz));
        }
        bParts.push(boxPart(26, 1.4, 16, 0, 26.5, 0));
        const sm = new THREE.Mesh(mergeGeometries(sParts), mats.travertine);
        const bm = new THREE.Mesh(mergeGeometries(bParts), mats.bronze);
        sm.castShadow = sm.receiveShadow = bm.castShadow = true;
        regMesh(sm, 0, sg); regMesh(bm, 0, sg);
      }
    }

    // ====================================================================
    // 4. SCULPTED STEPPED VINEYARDS, CROP PATCHES & CYPRESS AVENUES
    // ====================================================================
    const cropPlots = [], vineRows = [], cypressList = [], shrubList = [];
    for (let x = 55; x <= 1675; x += 68) {
      const th = xToTh(x);
      for (const side of [-1, 1]) {
        for (const zBand of [side * 56, side * 96, side * 170]) {
          if (nearSpokePlaza(th, zBand, 92) || nearRoadCorridor(th, zBand, 22)) continue;
          if (Math.abs(Math.abs(zBand) - 126) < 22) continue;
          // Skip conservatory footprints
          if (conservatories.some((c) => Math.abs(x - c.x) < 55 && Math.abs(zBand - c.z) < 34)) continue;
          if ((Math.abs(x - 700) < 38 && zBand < -140) || (Math.abs(x - 1028) < 38 && zBand > 140)) continue;

          // Raised sunlit soil/crop patch framed by stone curb
          cropPlots.push({ th, z: zBand, h: 0.34, sx: 54, sy: 0.44, sz: 24, col: pick(palCrop) });
          // 4 parallel vineyard trellis rows across each plot!
          for (let r = -8.5; r <= 8.5; r += 5.6) {
            vineRows.push({ th, z: zBand + r, h: 1.15, sx: 48, sy: 1.55, sz: 1.55, col: pick(palVine) });
          }
          // Flanking olive tree & tall Tuscan cypress marker
          trees.push({ th: xToTh(x - 24), z: zBand + side * 12, h: 0.20, s: 0.85 + rand() * 0.35, col: pick(palVine) });
          if (rand() < 0.65) cypressList.push({ th: xToTh(x + 25), z: zBand - side * 11, h: 0.20, s: 0.95 + rand() * 0.35, col: pick(palVine) });
        }
      }
    }

    // Stepped Hillside Olive & Citrus Terraces along the +11 m slope ledge (z = ±238)
    for (let x = 40; x <= 1690; x += 44) {
      for (const side of [-1, 1]) {
        const th = xToTh(x);
        vineRows.push({ th, z: side * 238, h: 12.1, sx: 36, sy: 1.8, sz: 6.5, col: pick(palVine) });
        if (x % 88 === 40) trees.push({ th, z: side * 246, h: 11.2, s: 0.95 + rand() * 0.3, col: pick(palVine) });
        else cypressList.push({ th, z: side * 244, h: 11.2, s: 1.05 + rand() * 0.35, col: pick(palVine) });
      }
    }

    if (cropPlots.length) {
      const cpI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.foliage, cropPlots.length);
      cpI.receiveShadow = true;
      cropPlots.forEach((p, i) => {
        makeRingMatrix(p.th, p.z, p.h, p.sx, p.sy, p.sz, 0, _m4);
        cpI.setMatrixAt(i, _m4); cpI.setColorAt(i, tmpColor.setHex(p.col));
      });
      cpI.instanceMatrix.needsUpdate = cpI.instanceColor.needsUpdate = true;
      regMesh(cpI, 0, innerGrp);
    }
    if (vineRows.length) {
      const vrI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.foliage, vineRows.length);
      vrI.castShadow = vrI.receiveShadow = true;
      vineRows.forEach((v, i) => {
        makeRingMatrix(v.th, v.z, v.h, v.sx, v.sy, v.sz, 0, _m4);
        vrI.setMatrixAt(i, _m4); vrI.setColorAt(i, tmpColor.setHex(v.col));
      });
      vrI.instanceMatrix.needsUpdate = vrI.instanceColor.needsUpdate = true;
      regMesh(vrI, 0, innerGrp);
    }

    // ====================================================================
    // 5. HILLTOP TUSCAN CLIFF VILLAGES (+28 m ON BOTH FLANKS — WARM STONE, ZERO BLUE BOXES!)
    // ====================================================================
    {
      const vStone = mergeGeometries([
        boxPart(32, 11, 22, 0, 5.5, 0),
        boxPart(20, 9.5, 16, -4, 15.75, 0),
        boxPart(11, 14, 11, 9, 17, -2), // Tuscan bell/lookout tower!
        boxPart(33.2, 0.9, 23.2, 0, 11.2, 0),
        boxPart(21.4, 0.9, 17.4, -4, 20.8, 0),
        boxPart(12.2, 0.9, 12.2, 9, 24.3, -2),
      ]);
      const vOak = mergeGeometries([
        // Warm terracotta-tone timber eaves & overhanging garden pergolas
        boxPart(34.2, 0.7, 24.2, 0, 11.8, 0),
        boxPart(22.6, 0.7, 18.6, -4, 21.4, 0),
        boxPart(13.2, 0.8, 13.2, 9, 24.9, -2),
        boxPart(15, 0.35, 9, -4, 24.6, 0),
        cylPart(0.18, 0.20, 3.0, 5, -10.5, 23.1, -3.5), cylPart(0.18, 0.20, 3.0, 5, 2.5, 23.1, -3.5),
        cylPart(0.18, 0.20, 3.0, 5, -10.5, 23.1, 3.5), cylPart(0.18, 0.20, 3.0, 5, 2.5, 23.1, 3.5),
      ]);
      const vShop = boxPart(24, 5.2, 22.4, -2, 3.0, 0);
      const vGlass = mergeGeometries([
        boxPart(12, 4.6, 16.4, -4, 15.8, 0),
        boxPart(6.5, 5.2, 11.4, 9, 19.2, -2),
      ]);

      const villas = [];
      for (const side of [-1, 1]) {
        for (let vx = 85; vx <= 1645; vx += 108) {
          villas.push({ x: vx, z: side * 276, yaw: side > 0 ? Math.PI : 0, sc: 1.05 + rand() * 0.28, hSc: 0.95 + rand() * 0.25 });
        }
      }
      const vSI = new THREE.InstancedMesh(vStone, mats.warmStone, villas.length);
      const vOI = new THREE.InstancedMesh(vOak, mats.oak, villas.length);
      const vShI = new THREE.InstancedMesh(vShop, mats.shopfront, villas.length);
      const vGI = new THREE.InstancedMesh(vGlass, mats.curtainGlass, villas.length);
      vSI.castShadow = vSI.receiveShadow = vOI.castShadow = true;
      villas.forEach((v, i) => {
        makeRingMatrix(xToTh(v.x), v.z, 28.0, v.sc, v.hSc, v.sc, v.yaw, _m4);
        vSI.setMatrixAt(i, _m4); vOI.setMatrixAt(i, _m4); vShI.setMatrixAt(i, _m4); vGI.setMatrixAt(i, _m4);
        vSI.setColorAt(i, tmpColor.setHex(pick(palVilla)));
        windows.push({ th: xToTh(v.x), z: v.z, h: 28 + 13 * v.hSc, sx: 26 * v.sc, sy: 16 * v.hSc, sz: 19 * v.sc, yaw: v.yaw });
        cypressList.push({ th: xToTh(v.x + 26), z: v.z - Math.sign(v.z) * 14, h: 28.2, s: 1.15, col: pick(palVine) });
      });
      vSI.instanceMatrix.needsUpdate = vOI.instanceMatrix.needsUpdate = vShI.instanceMatrix.needsUpdate = vGI.instanceMatrix.needsUpdate = true;
      vSI.instanceColor.needsUpdate = true;
      regMesh(vSI, 0, innerGrp); regMesh(vOI, 0, innerGrp); regMesh(vShI, 0, innerGrp); regMesh(vGI, 0, innerGrp);
    }

    // Scenic Highway & Canal Lamps
    for (let x = 70; x <= 1660; x += 95) {
      const th = xToTh(x), rp = roadProfile(th);
      const zL = rp.z - (rp.splitHalf + rp.roadW * 0.5 + 2.0);
      const zR = rp.z + (rp.splitHalf + rp.roadW * 0.5 + 2.0);
      if (!nearSpokePlaza(th, zL)) lamps.push({ th, z: zL, h: rp.h, yaw: -Math.PI * 0.5, pool: rp.h < 2 });
      if (!nearSpokePlaza(th, zR)) lamps.push({ th, z: zR, h: rp.h, yaw: Math.PI * 0.5, pool: rp.h < 2 });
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

    // ====================================================================
    // 6. 18 ANIMATED CROP-TENDING DRONES, 24 FARM CARTS & 60 BOTANISTS
    // ====================================================================
    const drones = [];
    for (let i = 0; i < 18; i++) {
      drones.push({
        x0: 140 + (i / 18) * 1450,
        z0: (i % 2 ? 1 : -1) * (72 + (i % 3) * 44),
        h0: 14 + (i % 4) * 5.5,
        ampX: 48 + (i % 3) * 26,
        ampZ: 18 + (i % 2) * 14,
        ph: i * 1.13,
      });
    }
    const droneBodyGeo = mergeGeometries([
      cylPart(1.6, 1.3, 0.7, 10, 0, 0, 0),
      boxPart(4.2, 0.14, 0.45, 0, 0.12, 0),
      boxPart(0.45, 0.14, 4.2, 0, 0.12, 0),
    ]);
    const droneGlowGeo = cylPart(0.9, 0.9, 0.25, 8, 0, -0.42, 0);
    const droneBodyI = new THREE.InstancedMesh(droneBodyGeo, mats.paleSteel, drones.length);
    const droneGlowI = new THREE.InstancedMesh(droneGlowGeo, mats.lampGlow, drones.length);
    regMesh(droneBodyI, 0, innerGrp); regMesh(droneGlowI, 0, innerGrp);

    // 24 Parked Electric Harvest Utility Carts near Spoke 2 Market & Conservatories
    const cartSpots = [];
    for (let i = 0; i < 12; i++) cartSpots.push([712 + (i % 6) * 7.5, -92 - Math.floor(i / 6) * 9, 0.22, 0]);
    for (let i = 0; i < 12; i++) cartSpots.push([950 + (i % 6) * 7.5, 92 + Math.floor(i / 6) * 9, 0.22, Math.PI]);
    const cartGeo = mergeGeometries([boxPart(3.5, 0.78, 1.65, 0, 0.56, 0), boxPart(1.8, 0.65, 1.48, 0.7, 1.2, 0)]);
    const cartI = new THREE.InstancedMesh(cartGeo, mats.warmStone, cartSpots.length);
    cartSpots.forEach(([cx, cz, ch, yaw], i) => {
      makeRingMatrix(xToTh(cx), cz, ch, 1, 1, 1, yaw, _m4);
      cartI.setMatrixAt(i, _m4);
      cartI.setColorAt(i, tmpColor.setHex(i % 2 ? 0x6b8754 : 0xd4a468));
    });
    cartI.instanceMatrix.needsUpdate = cartI.instanceColor.needsUpdate = true;
    regMesh(cartI, 0, innerGrp);

    // 60 Strolling Botanists & Farmers along Canal Paths & Harvest Hub
    const peds = [];
    for (let i = 0; i < 60; i++) {
      const px0 = i < 26 ? (740 + rand() * 250) : (160 + rand() * 1400);
      const pz0 = i < 26 ? ((rand() < 0.5 ? -1 : 1) * (58 + rand() * 24)) : ((rand() < 0.5 ? -1 : 1) * (114 + rand() * 6));
      peds.push({ x0: px0, z0: pz0, amp: 18 + rand() * 28, ph: rand() * TWO_PI, pCol: pick(palPants), tCol: pick(palTops) });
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
        for (let i = 0; i < waterwheels.length; i++) {
          waterwheels[i].mesh.rotation.z = t * 0.45 * waterwheels[i].dir;
        }
        for (let i = 0; i < drones.length; i++) {
          const d = drones[i];
          const dx = d.x0 + Math.sin(t * 0.16 + d.ph) * d.ampX;
          const dz = d.z0 + Math.cos(t * 0.21 + d.ph) * d.ampZ;
          const dh = d.h0 + Math.sin(t * 0.9 + d.ph) * 0.9;
          makeRingMatrix(xToTh(dx), dz, dh, 1, 1, 1, t * 0.3 + d.ph, _m4);
          droneBodyI.setMatrixAt(i, _m4); droneGlowI.setMatrixAt(i, _m4);
        }
        droneBodyI.instanceMatrix.needsUpdate = droneGlowI.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < peds.length; i++) {
          const p = peds[i];
          const px = p.x0 + Math.sin(t * 0.12 + p.ph) * p.amp;
          const bob = 0.24 + Math.abs(Math.sin(t * 4.0 + p.ph)) * 0.05;
          makeRingMatrix(xToTh(px), p.z0, bob, 1, 1, 1, Math.cos(t * 0.12 + p.ph) >= 0 ? 0 : Math.PI, _m4);
          pLegI.setMatrixAt(i, _m4); pTopI.setMatrixAt(i, _m4); pHeadI.setMatrixAt(i, _m4);
        }
        pLegI.instanceMatrix.needsUpdate = pTopI.instanceMatrix.needsUpdate = pHeadI.instanceMatrix.needsUpdate = true;
      },
    };
  }
