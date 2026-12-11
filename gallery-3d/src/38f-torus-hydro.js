  // ======================================================================
  // Stanford Torus Orbital Habitat — Module F: District 3 "Hydro-Stacks & Freight Spoke"
  //
  // Spans 112.5 deg .. 157.5 deg (center 135 deg, 1,728 m long x 640 m wide, x in [0..1728 m]):
  //   - Wraps Spoke 3's Heavy Freight Elevator Spire Roundabout at 150 deg (x = 1440 m)
  //   - Threads 38a's dramatic +14 m Glass-Canyon Highway Viaduct right between soaring Bio-Stacks!
  //   - UNIQUE SPATIAL IDENTITY (Vertical Hydroponic Bio-Cathedral x Clean Orbital Freight Hub):
  //       * 10 Monumental 105-155 m Vertical Hydro-Stack Bio-Towers (pale-steel exoskeleton,
  //         glass atrium shells, stacked visible emerald crop tiers & luminous botanical grow halos!)
  //       * 4 Elevated Nutrient Pipe-Bridges & Glass Skywalks arching over the +14 m Viaduct
  //       * Atmospheric Water-Condenser Spheres, Silo Clusters & Elevated Bronze Pipe Manifolds
  //       * Terraced Algae-Photobioreactor Cliff Facades (+28 m on both flanks)
  //       * Spoke 3 Orbital Freight Terminal (cargo gantries, stacked freight pods & H7 Pad!)
  //       * 14 Animated Heavy Nutrient/Cargo Drones gliding through the vertical bio-canyon
  //   - Reuses ONLY ctx.mats.* (adds 0 new shader programs!).
  // ======================================================================

  function TORUS_BUILD_HYDRO(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      angDist, roadProfile, nearSpokePlaza, nearRoadCorridor, deckElev, posAt,
      makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats,
    } = ctx;

    const { trees, greenRoofs, windows, lamps, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    const TH_C = 135 * DEG;
    const xToTh = (x) => TH_C + (x - 864) / Rm;

    const palCrop = [0x4c8c4a, 0x5ea356, 0x3d7a46, 0x6cb05a];
    const palPod = [0x8b9aa6, 0x5c7d8c, 0xa87c56, 0x6b8472, 0xc2b8a6, 0x727c85];
    const palBio = [0x9da6ab, 0x8d979c, 0xa8b0b3, 0x869499];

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
    // 1. CLEAN ENGINEERED HYDRO-DECK FLOOR, BIOSWALES & WATER COOLING CHANNELS
    // ====================================================================
    addCurvedStrip(10, 1718, 44, () => [-222, 222], 0.12, mats.promenade, 0.032, 0);
    // Lush green hydroponic bioswale garden strips running cleanly alongside the cooling channels!
    for (const sgn of [-1, 1]) {
      addCurvedStrip(30, 1340, 36, () => [sgn * 84 - 9.5, sgn * 84 + 9.5], 0.18, mats.heroGreen, 0.04, 0);
      addCurvedStrip(30, 1340, 36, () => [sgn * 62 - 6.5, sgn * 62 + 6.5], 0.22, mats.water, 0.05, 1);
      addCurvedStrip(30, 1340, 36, () => [sgn * 62 - 7.8, sgn * 62 - 6.5], 0.26, mats.paleSteel, 0.08, 0);
      addCurvedStrip(30, 1340, 36, () => [sgn * 62 + 6.5, sgn * 62 + 7.8], 0.26, mats.paleSteel, 0.08, 0);
    }

    // ====================================================================
    // 2. 10 MONUMENTAL VERTICAL HYDRO-STACK BIO-TOWERS (105-155 m TALL!)
    //    Open pale-steel exoskeleton + glass atrium + stacked green grow trays + glowing grow bands!
    // ====================================================================
    const stackDefs = [
      { x: 205,  z: -116, h: 118, w: 46, d: 34 },
      { x: 205,  z: 116,  h: 110, w: 44, d: 34 },
      { x: 470,  z: -118, h: 146, w: 50, d: 36 },
      { x: 470,  z: 118,  h: 138, w: 48, d: 36 },
      { x: 740,  z: -120, h: 156, w: 52, d: 38 },
      { x: 740,  z: 120,  h: 148, w: 50, d: 38 },
      { x: 1005, z: -118, h: 142, w: 48, d: 36 },
      { x: 1005, z: 118,  h: 132, w: 48, d: 36 },
      { x: 1230, z: -124, h: 120, w: 44, d: 34 },
      { x: 1230, z: 124,  h: 114, w: 44, d: 34 },
    ];

    stackDefs.forEach((st) => {
      const sg = placeGroup(st.x, st.z, 0.14, 0);
      const steelP = [], bronzeP = [], cropP = [], glowP = [];
      const nDecks = Math.floor(st.h / 14);

      // Heavy industrial-clean podium base
      steelP.push(boxPart(st.w + 4, 9.5, st.d + 4, 0, 4.75, 0));
      // 6 External Pale-Steel Megacolumns framing the open grow atrium
      for (const cx of [-st.w * 0.48, 0, st.w * 0.48]) {
        for (const cz of [-st.d * 0.48, st.d * 0.48]) {
          steelP.push(cylPart(1.35, 1.65, st.h, 8, cx, st.h * 0.5, cz));
        }
      }
      // Stacked visible hydroponic crop decks + bronze structural ring beams + luminous grow strips!
      for (let d = 1; d <= nDecks; d++) {
        const dy = d * 14;
        const sc = 1 - Math.max(0, (d - nDecks + 3) * 0.08);
        const dw = st.w * sc, dd = st.d * sc;
        bronzeP.push(boxPart(dw + 2.8, 1.2, dd + 2.8, 0, dy, 0));
        cropP.push(boxPart(dw - 2.2, 3.8, dd - 2.2, 0, dy + 2.4, 0));
        // Subtle calm warm grow-light bars (uses lampGlow -> zero daytime bloom blowout!)
        glowP.push(boxPart(dw - 5.0, 0.28, 0.85, 0, dy - 1.1, dd * 0.28));
        glowP.push(boxPart(dw - 5.0, 0.28, 0.85, 0, dy - 1.1, -dd * 0.28));
      }
      // Rooftop circular atmospheric water-condenser dome + beacon
      steelP.push(cylPart(st.w * 0.24, st.w * 0.30, 7.5, 14, 0, st.h + 4.0, 0));
      bronzeP.push(cleanGeo(new THREE.TorusGeometry(st.w * 0.28, 0.75, 6, 20).rotateX(Math.PI * 0.5).translate(0, st.h + 7.5, 0)));

      const sm = new THREE.Mesh(mergeGeometries(steelP), mats.paleSteel);
      const bm = new THREE.Mesh(mergeGeometries(bronzeP), mats.bronze);
      const cm = new THREE.Mesh(mergeGeometries(cropP), mats.heroGreen);
      const gm = new THREE.Mesh(mergeGeometries(glowP), mats.lampGlow);
      // Translucent outer bio-glass shell + central glowing cyan vertical nutrient-riser core!
      const glShell = new THREE.Mesh(new THREE.BoxGeometry(st.w - 0.8, st.h - 10, st.d - 0.8).translate(0, 5 + st.h * 0.5, 0), mats.glassVault);
      const coreTube = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, st.h - 4, 12).translate(0, st.h * 0.5, 0), mats.hubGlow);
      sm.castShadow = sm.receiveShadow = bm.castShadow = true;
      regMesh(sm, 0, sg); regMesh(bm, 0, sg); regMesh(cm, 0, sg); regMesh(gm, 0, sg);
      regMesh(glShell, 1, sg); regMesh(coreTube, 1, sg);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 6).translate(0, st.h + 10, 0), mats.beaconRed), 0, sg);
    });

    // ====================================================================
    // 3. 4 SOARING ELEVATED NUTRIENT PIPE-BRIDGES & GLASS SKYWALKS OVER THE VIADUCT
    // ====================================================================
    for (const [bx, bh] of [[205, 48], [470, 74], [740, 98], [1005, 62]]) {
      const bg = placeGroup(bx, 0, bh, 0);
      const span = 212;
      const truss = mergeGeometries([
        boxPart(9.6, 1.4, span, 0, 0, 0),
        boxPart(9.6, 1.0, span, 0, 6.2, 0),
        cylPart(1.1, 1.1, span, 8, -4.4, 2.2, 0, Math.PI * 0.5, 0),
        cylPart(1.1, 1.1, span, 8, 4.4, 2.2, 0, Math.PI * 0.5, 0),
      ]);
      const gTube = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.8, span - 8).translate(0, 3.2, 0), mats.archGlass);
      const uGlow = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, span - 16).translate(0, -0.85, 0), mats.hubGlow);
      const trM = new THREE.Mesh(truss, mats.bronze);
      trM.castShadow = true;
      regMesh(trM, 0, bg); regMesh(gTube, 1, bg); regMesh(uGlow, 1, bg);
    }

    // ====================================================================
    // 4. WATER-RECYCLING CONDENSER SPHERES, SILO FARMS & ALGAE CLIFF WALLS
    // ====================================================================
    {
      const spheres = [], silos = [], pipes = [];
      for (const side of [-1, 1]) {
        for (let x = 110; x <= 1260; x += 130) {
          const z = side * 188;
          if (Math.abs(x - 1440) < 160) continue;
          spheres.push({ x, z, r: 14 + (x % 3) * 2.5 });
          silos.push({ x: x + 36, z: z + side * 8, h: 34 + (x % 4) * 5 });
          pipes.push({ x: x + 18, z, h: 16 });
        }
      }
      const spI = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mats.paleSteel, spheres.length);
      const spRingI = new THREE.InstancedMesh(new THREE.TorusGeometry(1.04, 0.07, 6, 18).rotateX(Math.PI * 0.5), mats.bronze, spheres.length);
      spI.castShadow = spI.receiveShadow = true;
      spheres.forEach((s, i) => {
        makeRingMatrix(xToTh(s.x), s.z, s.r + 3.5, s.r, s.r, s.r, 0, _m4);
        spI.setMatrixAt(i, _m4); spRingI.setMatrixAt(i, _m4);
      });
      spI.instanceMatrix.needsUpdate = spRingI.instanceMatrix.needsUpdate = true;
      regMesh(spI, 0, innerGrp); regMesh(spRingI, 0, innerGrp);

      const silI = new THREE.InstancedMesh(new THREE.CylinderGeometry(9, 9.5, 1, 12).translate(0, 0.5, 0), mats.paleSteel, silos.length);
      const silGlowI = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.72, 19.6).translate(0, 0.5, 0), mats.hubGlow, silos.length);
      silI.castShadow = silI.receiveShadow = true;
      silos.forEach((s, i) => {
        makeRingMatrix(xToTh(s.x), s.z, 0.2, 1, s.h, 1, 0, _m4);
        silI.setMatrixAt(i, _m4); silGlowI.setMatrixAt(i, _m4);
      });
      silI.instanceMatrix.needsUpdate = silGlowI.instanceMatrix.needsUpdate = true;
      regMesh(silI, 0, innerGrp); regMesh(silGlowI, 1, innerGrp);

      // Terraced Algae-Photobioreactor Cliff Facades lining both +28 m slopes
      const clBase = mergeGeometries([
        boxPart(72, 26, 26, 0, 13, 0),
        boxPart(74, 1.4, 28, 0, 26.5, 0),
      ]);
      const clBio = mergeGeometries([
        ...[-28, -14, 0, 14, 28].map((px) => cylPart(1.8, 1.8, 22, 8, px, 13, 13.8)),
      ]);
      const cliffSpots = [];
      for (const side of [-1, 1]) {
        for (let cx = 80; cx <= 1650; cx += 94) cliffSpots.push([cx, side * 278, side > 0 ? Math.PI : 0]);
      }
      const cBI = new THREE.InstancedMesh(clBase, mats.indBld, cliffSpots.length);
      const cTI = new THREE.InstancedMesh(clBio, mats.stationGlow, cliffSpots.length);
      cBI.castShadow = cBI.receiveShadow = true;
      cliffSpots.forEach(([cx, cz, yaw], i) => {
        makeRingMatrix(xToTh(cx), cz, 28.0, 1, 1, 1, yaw, _m4);
        cBI.setMatrixAt(i, _m4); cTI.setMatrixAt(i, _m4);
        cBI.setColorAt(i, tmpColor.setHex(pick(palBio)));
        windows.push({ th: xToTh(cx), z: cz, h: 42, sx: 68, sy: 18, sz: 27, yaw });
      });
      cBI.instanceMatrix.needsUpdate = cTI.instanceMatrix.needsUpdate = cBI.instanceColor.needsUpdate = true;
      regMesh(cBI, 0, innerGrp); regMesh(cTI, 1, innerGrp);
    }

    // ====================================================================
    // 5. SPOKE 3 ORBITAL FREIGHT TERMINAL (x = 1310..1580 around Spoke 3 at 1440 m)
    // ====================================================================
    {
      // 4 Heavy Steel Freight Transfer Halls & Overhead Loading Trusses flanking Spoke 3
      for (const [fx, fz] of [[1350, -135], [1535, -135], [1350, 135], [1535, 135]]) {
        const fg = placeGroup(fx, fz, 0.14, 0);
        const hall = new THREE.Mesh(new THREE.BoxGeometry(82, 26, 46).translate(0, 13, 0), mats.indBld);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(86, 2.2, 50).translate(0, 26.8, 0), mats.truss);
        const bay = new THREE.Mesh(new THREE.BoxGeometry(68, 9, 47).translate(0, 5.2, 0), mats.shopfront);
        hall.castShadow = hall.receiveShadow = true;
        regMesh(hall, 0, fg); regMesh(roof, 0, fg); regMesh(bay, 0, fg);
        // Overhead cargo-loading crane beam projecting toward Spoke 3
        const boom = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 42).translate(0, 22, fz > 0 ? -36 : 36), mats.bronze);
        regMesh(boom, 0, fg);
      }

      // H7 Heavy Freight Flyer Pad cantilevered above the North Freight Terminal (+30 m at x = 1440, z = -155)
      const h7 = placeGroup(1440, -155, 30.0, 0);
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(18, 19.5, 2.0, 24).translate(0, 0, 0), mats.travertine), 0, h7);
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(16.2, 16.2, 0.2, 24).translate(0, 1.1, 0), mats.road), 0, h7);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(12.5, 14.2, 28).rotateX(-Math.PI * 0.5).translate(0, 1.25, 0), mats.hubGlow), 1, h7);
      for (const px of [-12, 12]) regMesh(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.0, 30, 8).translate(px, -15, 0), mats.truss), 0, h7);

      // Stacked Modular Orbital Cargo Pods in the Spoke 3 Freight Yard
      const pods = [];
      for (const side of [-1, 1]) {
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 4; c++) {
            const px = 1595 + r * 20, pz = side * (95 + c * 22);
            const layers = 1 + ((r + c) % 3);
            for (let l = 0; l < layers; l++) {
              pods.push({ x: px, z: pz, h: 3.4 + l * 6.8, col: pick(palPod) });
            }
          }
        }
      }
      const podI = new THREE.InstancedMesh(new THREE.BoxGeometry(15.5, 6.4, 7.6), mats.indProp, pods.length);
      podI.castShadow = podI.receiveShadow = true;
      pods.forEach((p, i) => {
        makeRingMatrix(xToTh(p.x), p.z, p.h, 1, 1, 1, 0, _m4);
        podI.setMatrixAt(i, _m4); podI.setColorAt(i, tmpColor.setHex(p.col));
      });
      podI.instanceMatrix.needsUpdate = podI.instanceColor.needsUpdate = true;
      regMesh(podI, 0, innerGrp);
    }

    // Highway Viaduct Lamps + Lush Green Buffer Trees along outer service walks
    for (let x = 80; x <= 1650; x += 88) {
      const th = xToTh(x), rp = roadProfile(th);
      const zL = rp.z - (rp.splitHalf + rp.roadW * 0.5 + 1.8);
      const zR = rp.z + (rp.splitHalf + rp.roadW * 0.5 + 1.8);
      if (!nearSpokePlaza(th, zL)) lamps.push({ th, z: zL, h: rp.h, yaw: -Math.PI * 0.5, pool: false });
      if (!nearSpokePlaza(th, zR)) lamps.push({ th, z: zR, h: rp.h, yaw: Math.PI * 0.5, pool: false });
      if (x < 1280) {
        trees.push({ th, z: -74, h: 0.16, s: 0.9 + rand() * 0.3, col: pick(palCrop) });
        trees.push({ th, z: 74, h: 0.16, s: 0.9 + rand() * 0.3, col: pick(palCrop) });
      }
    }

    // ====================================================================
    // 6. 14 ANIMATED CARGO & NUTRIENT LIFT-DRONES GLIDING THROUGH THE CANYON
    // ====================================================================
    const drones = [];
    for (let i = 0; i < 14; i++) {
      drones.push({
        x0: 260 + (i / 14) * 1240,
        z0: (i % 2 ? 1 : -1) * (28 + (i % 3) * 26),
        h0: 32 + (i % 4) * 24,
        ampX: 85 + (i % 3) * 35,
        ph: i * 0.87,
      });
    }
    const dBodyI = new THREE.InstancedMesh(mergeGeometries([
      boxPart(7.2, 2.2, 3.6, 0, 0, 0),
      boxPart(9.4, 0.35, 1.2, 0, 0.8, 0),
    ]), mats.bronze, drones.length);
    const dGlowI = new THREE.InstancedMesh(boxPart(6.4, 0.45, 3.8, 0, -1.1, 0), mats.hubGlow, drones.length);
    regMesh(dBodyI, 0, innerGrp); regMesh(dGlowI, 1, innerGrp);

    return {
      update(t) {
        for (let i = 0; i < drones.length; i++) {
          const d = drones[i];
          const dx = d.x0 + Math.sin(t * 0.14 + d.ph) * d.ampX;
          const dh = d.h0 + Math.cos(t * 0.32 + d.ph) * 4.5;
          const yaw = Math.cos(t * 0.14 + d.ph) >= 0 ? 0 : Math.PI;
          makeRingMatrix(xToTh(dx), d.z0, dh, 1, 1, 1, yaw, _m4);
          dBodyI.setMatrixAt(i, _m4); dGlowI.setMatrixAt(i, _m4);
        }
        dBodyI.instanceMatrix.needsUpdate = dGlowI.instanceMatrix.needsUpdate = true;
      },
    };
  }
