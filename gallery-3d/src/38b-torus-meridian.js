  // ======================================================================
  // Stanford Torus Orbital Habitat — Module B: Meridian Core Deep Hero Refinement
  //
  // Part 2 of 3 (called by 38c-torus-ring.js)
  // Builds Meridian Core (District 0, -22 deg .. +22 deg):
  //   - Elevated travertine Meridian Square promenade with inlaid dark-slate medallions & shallow water rills
  //   - 2 Sculpted Arched Travertine Road Overpasses connecting the raised 11 m Skyline Terrace Drives
  //   - 4 Bespoke Near-Final Architectural Archetypes (warm honey travertine, sandstone, cedar soffits!):
  //       * Singapore-Garden Cantilevered Tower (stone + cedar balcony soffits + curtain glass + warm retail)
  //       * Curved-Oval Glass & Bronze Sail Tower
  //       * Split Twin-Blade Sky-Atrium Tower (with mid-air planted atrium bridges!)
  //       * Arched-Colonnade Market & Residential Block (curved arcade arches + warm cafes + pleated awnings!)
  //   - Upgraded Water Pavilion, Arched Keel-Transit Station with descending escalators, 4 Paired Light-Tram
  //     Stops, backlit wayfinding totems, crosswalks, outdoor cafe terraces, flowering planters, bollards,
  //     warm lamp pools, and 140 articulated strolling pedestrians.
  // ======================================================================

  function TORUS_BUILD_MERIDIAN(ctx, shared) {
    const {
      CFG, DEG, TWO_PI, Rm, innerGrp, regMesh, rand,
      roadProfile, spineZ, spineSlope, nearSpokePlaza, deckElev,
      makeRingMatrix, makeDynamicRibbon, cleanGeo, boxPart, cylPart,
      mats, treeCanopyGeo, treeTrunkGeo, cypressGeo, shrubGeo,
      SPINE_WALK_HALF, ROAD_IN, ROAD_OUT, SIDEWALK_OUT,
    } = ctx;

    const { trees, greenRoofs, windows, lamps, pools, pick } = shared;
    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    // Rich cohesive warm Mediterranean-Futurist palette (zero clinical hospital white!)
    const palTrav = [0xe8dfd0, 0xdfd3bf, 0xd9d2c7, 0xe4d5c0, 0xd4cbc0, 0xebe0ce];
    const palWall = [0xe2d9c9, 0xd8cec0, 0xd2cfc8, 0xe6dbc9];
    const palAwning = [0x9e5d44, 0x5c7352, 0xc9b492, 0x4b6370, 0x8f6b4e]; // muted terracotta, olive, linen, slate
    const palTree = [0x547d44, 0x648c4d, 0x486e3e, 0x6f9654, 0x5b8248];
    const palFlower = [0xc26e52, 0x9b7aa6, 0xd4a95a, 0x6b9454]; // terracotta blooms, lavender, golden ochre, lush herb
    const palTops = [0xd6cfc2, 0x4b6478, 0x8f5b48, 0x526b5c, 0xc49c68, 0x3b4452, 0x9c8e7c, 0x734a54];
    const palPants = [0x2a313b, 0x3f464e, 0x4c443c, 0x2f3b46];

    // ====================================================================
    // 1. MERIDIAN BOULEVARD ELEVATED PROMENADE, SIDEWALKS & OVERPASS BRIDGES
    // ====================================================================
    {
      const thB0 = -21.5 * DEG, thB1 = 23.5 * DEG, segs = 96;
      // Warm sunlit elevated travertine central promenade (+0.22 m)
      const promM = regMesh(new THREE.Mesh(makeDynamicRibbon(thB0, thB1, segs, (th) => {
        const rp = roadProfile(th);
        const hw = Math.max(8, rp.splitHalf - rp.roadW * 0.5 - 5.6);
        return [rp.z - hw, rp.z + hw, 0.22, 0.22];
      }, 14), mats.promenade), 0, innerGrp);
      promM.receiveShadow = true;

      // Wide building-front travertine sidewalks (+0.22 m) & raised 11 m Skyline Terrace Cornice Drive!
      for (const side of [-1, 1]) {
        const walkM = regMesh(new THREE.Mesh(makeDynamicRibbon(thB0, thB1, segs, (th) => {
          const rp = roadProfile(th);
          const z0 = rp.z + side * (rp.splitHalf + rp.roadW * 0.5 + 0.8);
          const z1 = rp.z + side * (rp.splitHalf + rp.roadW * 0.5 + 14.5);
          return [Math.min(z0, z1), Math.max(z0, z1), 0.22, 0.22];
        }, 12), mats.travertine), 0, innerGrp);
        walkM.receiveShadow = true;

        // Raised Scenic Skyline Terrace Drive hugging the 11 m outer residential step!
        const hiRoad = regMesh(new THREE.Mesh(makeDynamicRibbon(-19 * DEG, 19 * DEG, 48, () => {
          const z0 = side * 228, z1 = side * 241;
          return [Math.min(z0, z1), Math.max(z0, z1), 11.12, 11.12];
        }, 20), mats.road), 0, innerGrp);
        hiRoad.receiveShadow = true;
      }

      // 2 Sculptural Arched Travertine & Bronze Elevated Road Overpasses crossing Meridian Boulevard!
      for (const ovTh of [-0.125, 0.145]) {
        const sz = spineZ(ovTh);
        const ovGrp = new THREE.Group(); ovGrp.userData.keep = true;
        makeRingMatrix(ovTh, sz, 0, 1, 1, 1, 0, _m4);
        ovGrp.matrixAutoUpdate = false; ovGrp.matrix.copy(_m4);
        // Sweeping elevated road deck (12 m high) spanning cleanly across the boulevard & tramways!
        const deck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.3, 132).translate(0, 11.6, 0), mats.travertine);
        const surf = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 130).translate(0, 12.3, 0), mats.road);
        deck.castShadow = deck.receiveShadow = surf.receiveShadow = true;
        regMesh(deck, 0, ovGrp); regMesh(surf, 0, ovGrp);
        // Sculpted bronze edge railings + graceful twin under-deck arches framing the boulevard sightline!
        for (const ox of [-5.5, 5.5]) {
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 132).translate(ox, 12.8, 0), mats.bronze), 0, ovGrp);
          regMesh(new THREE.Mesh(new THREE.TorusGeometry(36, 0.85, 6, 24, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.28, 1).translate(ox, 2.0, 0), mats.travertine), 0, ovGrp);
        }
        // Tapered travertine bridge abutments resting cleanly on the outer sidewalks
        for (const az of [-48, 48]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(10.5, 11.4, 5.2).translate(0, 5.7, az), mats.travertine);
          pier.castShadow = pier.receiveShadow = true;
          regMesh(pier, 0, ovGrp);
        }
        innerGrp.add(ovGrp);
      }
    }

    // ====================================================================
    // 2. MERIDIAN SQUARE FOREGROUND PLAZA (Medallions, Water Rills & Kiosks at Spawn!)
    // ====================================================================
    {
      // Inlaid concentric geometric travertine & dark-basalt plaza medallion right under spawn!
      const sqGrp = new THREE.Group(); sqGrp.userData.keep = true;
      makeRingMatrix(-0.004, spineZ(-0.004), 0.24, 1, 1, 1, 0, _m4);
      sqGrp.matrixAutoUpdate = false; sqGrp.matrix.copy(_m4);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(4.2, 5.1, 32).rotateX(-Math.PI * 0.5).translate(0, 0.04, 0), mats.bronze), 0, sqGrp);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(8.5, 10.2, 32).rotateX(-Math.PI * 0.5).translate(0, 0.03, 0), mats.truss), 0, sqGrp);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(13.0, 13.5, 32).rotateX(-Math.PI * 0.5).translate(0, 0.04, 0), mats.bronze), 0, sqGrp);
      // Twin shallow sunlit reflective water rills leading the eye forward from Meridian Square to Water Pavilion!
      for (const rz of [-8.8, 8.8]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(34, 0.36, 3.2).translate(20, 0.18, rz), mats.travertine);
        const water = new THREE.Mesh(new THREE.BoxGeometry(32.8, 0.26, 2.2).translate(20, 0.24, rz), mats.water);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(32.5, 0.08, 0.18).translate(20, 0.34, rz + (rz > 0 ? -1.0 : 1.0)), mats.lampGlow);
        curb.receiveShadow = true;
        regMesh(curb, 0, sqGrp); regMesh(water, 1, sqGrp); regMesh(strip, 0, sqGrp);
      }
      // Sculptural curved travertine welcome seating planters framing the foreground left & right!
      for (const sgn of [-1, 1]) {
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.72, 16).translate(7, 0.36, sgn * 12.2), mats.travertine);
        const seat = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.24, 6, 16).rotateX(Math.PI * 0.5).translate(7, 0.55, sgn * 12.2), mats.oak);
        const bush = new THREE.Mesh(shrubGeo, mats.heroGreen);
        bush.position.set(7, 0.70, sgn * 12.2); bush.scale.setScalar(1.35);
        wall.receiveShadow = true;
        regMesh(wall, 0, sqGrp); regMesh(seat, 0, sqGrp); regMesh(bush, 0, sqGrp);
      }
      innerGrp.add(sqGrp);
    }

    // ====================================================================
    // 3. BESPOKE NEAR-FINAL ARCHITECTURAL GEOMETRIES (5 Distinct Styles!)
    // ====================================================================

    // --- Style 1: Singapore-Garden Cantilevered Tower (Warm Stone + Real Cedar Balcony Soffits + Glass + Retail!) ---
    const heroTowerStoneGeo = (() => {
      const list = [];
      for (const sx of [-0.46, -0.15, 0.15, 0.46]) for (const sz of [-0.46, 0.46]) list.push(boxPart(0.058, 0.12, 0.058, sx, 0.06, sz));
      for (const sz of [-0.15, 0.15]) for (const sx of [-0.46, 0.46]) list.push(boxPart(0.058, 0.12, 0.058, sx, 0.06, sz));
      for (let i = 1; i <= 12; i++) {
        const y = 0.12 + ((i - 1) / 12) * 0.82, w = i <= 4 ? 1.06 : i <= 8 ? 0.87 : 0.67;
        list.push(boxPart(w, 0.015, w, 0, y, 0));
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        list.push(boxPart(0.075, 0.38, 0.075, sx * 0.46, 0.31, sz * 0.46));
        list.push(boxPart(0.062, 0.32, 0.062, sx * 0.38, 0.66, sz * 0.38));
      }
      list.push(boxPart(0.68, 0.022, 0.05, 0, 0.99, -0.26), boxPart(0.68, 0.022, 0.05, 0, 0.99, 0.26));
      list.push(boxPart(0.05, 0.022, 0.62, -0.28, 0.99, 0), boxPart(0.05, 0.022, 0.62, 0.28, 0.99, 0));
      for (const sx of [-0.28, 0.28]) for (const sz of [-0.26, 0.26]) list.push(boxPart(0.036, 0.07, 0.036, sx, 0.955, sz));
      return mergeGeometries(list);
    })();
    // Real warm cedar wood soffit layers tucked directly under each cantilevered balcony slab!
    const heroTowerWoodGeo = (() => {
      const list = [];
      for (let i = 1; i <= 12; i++) {
        const y = 0.12 + ((i - 1) / 12) * 0.82 - 0.010, w = i <= 4 ? 1.03 : i <= 8 ? 0.84 : 0.64;
        list.push(boxPart(w, 0.008, w, 0, y, 0));
      }
      return mergeGeometries(list);
    })();
    const heroTowerGlassGeo = mergeGeometries([
      boxPart(0.92, 0.30, 0.92, 0, 0.27, 0), boxPart(0.74, 0.30, 0.74, 0, 0.58, 0), boxPart(0.56, 0.21, 0.56, 0, 0.84, 0),
    ]);
    const heroTowerShopGeo = boxPart(0.82, 0.12, 0.82, 0, 0.06, 0);

    // --- Style 2: Split Twin-Blade Sky-Atrium Tower (Open Mid-Air Planted Sky-Garden Void!) ---
    const heroAtriumStoneGeo = (() => {
      const list = [];
      // Wide travertine colonnade base podium
      for (const sx of [-0.46, -0.15, 0.15, 0.46]) for (const sz of [-0.45, 0.45]) list.push(boxPart(0.06, 0.14, 0.06, sx, 0.07, sz));
      list.push(boxPart(1.04, 0.02, 1.02, 0, 0.14, 0));
      // Twin slender blades rising on +/-X leaving a dramatic open sky-atrium void in the middle!
      for (const sx of [-0.30, 0.30]) {
        for (let i = 0; i < 9; i++) list.push(boxPart(0.38, 0.016, 0.92, sx, 0.22 + i * 0.085, 0));
        list.push(boxPart(0.06, 0.80, 0.06, sx - 0.16, 0.55, -0.43), boxPart(0.06, 0.80, 0.06, sx + 0.16, 0.55, 0.43));
      }
      // Mid-air sky-garden bridge slab spanning between the twin blades at 50% height + dramatic crown bridge!
      list.push(boxPart(0.98, 0.028, 0.78, 0, 0.50, 0));
      list.push(boxPart(0.98, 0.032, 0.82, 0, 0.96, 0));
      return mergeGeometries(list);
    })();
    const heroAtriumGlassGeo = mergeGeometries([
      boxPart(0.32, 0.80, 0.84, -0.30, 0.55, 0),
      boxPart(0.32, 0.80, 0.84, 0.30, 0.55, 0),
      boxPart(0.28, 0.12, 0.68, 0, 0.57, 0), // glass sky-lounge in the mid-air bridge!
    ]);
    const heroAtriumShopGeo = boxPart(0.84, 0.14, 0.80, 0, 0.07, 0);

    // --- Style 3: Sculptural Curved-Oval Glass & Bronze Sail Tower ---
    const heroOvalStoneGeo = (() => {
      const list = [];
      for (let i = 0; i < 10; i++) {
        const y = 0.11 + i * 0.086, rad = i < 4 ? 0.52 : i < 7 ? 0.44 : 0.36;
        list.push(cylPart(rad, rad * 1.02, 0.018, 22, 0, y, 0));
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TWO_PI;
        list.push(cylPart(0.028, 0.038, 0.84, 6, Math.cos(a) * 0.43, 0.48, Math.sin(a) * 0.43));
      }
      list.push(cylPart(0.38, 0.38, 0.025, 22, 0, 0.98, 0));
      return mergeGeometries(list);
    })();
    const heroOvalGlassGeo = mergeGeometries([
      cylPart(0.46, 0.47, 0.36, 22, 0, 0.29, 0), cylPart(0.39, 0.40, 0.28, 22, 0, 0.61, 0), cylPart(0.31, 0.32, 0.22, 22, 0, 0.86, 0),
    ]);
    const heroOvalShopGeo = cylPart(0.42, 0.43, 0.11, 22, 0, 0.055, 0);

    // --- Style 4: Arched-Colonnade Mediterranean Market & Residential Block (Real Curved Arcade Arches!) ---
    const heroBlockStoneGeo = (() => {
      const list = [];
      // Ground arcade columns + sculpted curved arch lintels between bays!
      const xs = [-0.46, -0.23, 0, 0.23, 0.46];
      for (const sx of xs) for (const sz of [-0.46, 0.46]) list.push(boxPart(0.052, 0.18, 0.052, sx, 0.09, sz));
      for (let k = 0; k < xs.length - 1; k++) {
        const mx = (xs[k] + xs[k + 1]) * 0.5;
        for (const sz of [-0.46, 0.46]) {
          // Curved stepped arch spandrel over every arcade bay!
          list.push(boxPart(0.22, 0.022, 0.055, mx, 0.175, sz));
          list.push(boxPart(0.06, 0.045, 0.052, xs[k] + 0.035, 0.155, sz));
          list.push(boxPart(0.06, 0.045, 0.052, xs[k + 1] - 0.035, 0.155, sz));
        }
      }
      for (const sz of [-0.15, 0.15]) for (const sx of [-0.46, 0.46]) list.push(boxPart(0.052, 0.18, 0.052, sx, 0.09, sz));
      // Terraced upper balcony slabs stepping subtly inward!
      for (let i = 1; i <= 7; i++) {
        const y = 0.18 + ((i - 1) / 7) * 0.76, w = i <= 3 ? 1.05 : i <= 5 ? 0.96 : 0.86;
        list.push(boxPart(w, 0.022, w, 0, y, 0));
      }
      for (const sx of [-0.46, 0.46]) for (const sz of [-0.44, 0.44]) list.push(boxPart(0.08, 0.78, 0.10, sx, 0.56, sz));
      list.push(boxPart(0.86, 0.034, 0.045, 0, 0.97, -0.40), boxPart(0.86, 0.034, 0.045, 0, 0.97, 0.40));
      return mergeGeometries(list);
    })();
    const heroBlockWoodGeo = (() => {
      const list = [];
      for (let i = 1; i <= 7; i++) {
        const y = 0.18 + ((i - 1) / 7) * 0.76 - 0.012, w = i <= 3 ? 1.02 : i <= 5 ? 0.93 : 0.83;
        list.push(boxPart(w, 0.010, w, 0, y, 0));
      }
      return mergeGeometries(list);
    })();
    const heroBlockGlassGeo = mergeGeometries([
      boxPart(0.88, 0.42, 0.86, 0, 0.39, 0), boxPart(0.78, 0.34, 0.76, 0, 0.77, 0),
    ]);
    const heroBlockShopGeo = boxPart(0.84, 0.18, 0.78, 0, 0.09, 0);

    // --- Streetscape Geometries: Tram Shelter, Cafe Set, Shade Canopy, Curved Lamp, Articulated Pedestrians ---
    const lampPoleGeo = mergeGeometries([
      cylPart(0.16, 0.24, 0.5, 6, 0, 0.25, 0), cylPart(0.08, 0.13, 5.2, 6, 0, 2.8, 0),
      cylPart(0.06, 0.08, 1.5, 5, 0.55, 5.6, 0, 0, -1.05), boxPart(0.55, 0.14, 0.35, 1.15, 5.85, 0),
    ]);
    const shadeCanopyGeo = mergeGeometries([
      cylPart(0.18, 0.22, 5.2, 6, -11, 2.6, -4.2), cylPart(0.18, 0.22, 5.2, 6, 11, 2.6, -4.2),
      cylPart(0.18, 0.22, 5.2, 6, -11, 2.6, 4.2), cylPart(0.18, 0.22, 5.2, 6, 11, 2.6, 4.2),
      boxPart(24, 0.38, 0.45, 0, 5.25, -4.4), boxPart(24, 0.38, 0.45, 0, 5.25, 4.4),
      ...Array.from({ length: 13 }, (_, k) => boxPart(0.55, 0.22, 9.4, -11.4 + k * 1.9, 5.48, 0)),
    ]);
    const tramShelterFrameGeo = mergeGeometries([
      boxPart(22, 0.32, 3.6, 0, 0.16, 0),
      cylPart(0.15, 0.18, 3.8, 6, -7.5, 2.1, -1.2), cylPart(0.15, 0.18, 3.8, 6, 0, 2.1, -1.2), cylPart(0.15, 0.18, 3.8, 6, 7.5, 2.1, -1.2),
      boxPart(20, 0.22, 0.35, 0, 4.0, -1.2), boxPart(18, 0.20, 0.28, 0, 4.05, 1.4),
      boxPart(0.24, 0.18, 3.4, -7.5, 4.02, 0.2), boxPart(0.24, 0.18, 3.4, 0, 4.02, 0.2), boxPart(0.24, 0.18, 3.4, 7.5, 4.02, 0.2),
      boxPart(4.8, 0.45, 0.7, -3.5, 0.65, -0.7), boxPart(4.8, 0.45, 0.7, 3.5, 0.65, -0.7),
    ]);
    const tramShelterGlassGeo = mergeGeometries([
      boxPart(19.6, 0.12, 3.2, 0, 4.16, 0.2), boxPart(16.5, 2.8, 0.10, 0, 2.1, -1.25),
    ]);
    const cafeSetGeo = mergeGeometries([
      cylPart(0.55, 0.55, 0.08, 10, 0, 0.76, 0), cylPart(0.06, 0.09, 0.74, 6, 0, 0.37, 0), cylPart(0.32, 0.35, 0.06, 8, 0, 0.03, 0),
      boxPart(0.45, 0.46, 0.45, 0.85, 0.23, 0), boxPart(0.08, 0.45, 0.45, 1.05, 0.65, 0),
      boxPart(0.45, 0.46, 0.45, -0.85, 0.23, 0), boxPart(0.08, 0.45, 0.45, -1.05, 0.65, 0),
      boxPart(0.45, 0.46, 0.45, 0, 0.23, 0.85), boxPart(0.45, 0.45, 0.08, 0, 0.65, 1.05),
    ]);
    const awningGeo = (() => {
      const g = new THREE.BoxGeometry(10.5, 0.16, 3.2);
      g.rotateX(0.24);
      return cleanGeo(g);
    })();
    const pedLegsGeo = mergeGeometries([
      cylPart(0.085, 0.075, 0.80, 5, -0.09, 0.40, 0.04, 0.12, 0),
      cylPart(0.085, 0.075, 0.80, 5, 0.09, 0.40, -0.04, -0.12, 0),
    ]);
    const pedTorsoGeo = mergeGeometries([
      boxPart(0.38, 0.56, 0.22, 0, 1.08, 0),
      cylPart(0.06, 0.055, 0.52, 5, -0.24, 1.06, 0, 0.1, 0.08),
      cylPart(0.06, 0.055, 0.52, 5, 0.24, 1.06, 0, -0.1, -0.08),
    ]);
    const pedHeadGeo = cleanGeo(new THREE.SphereGeometry(0.125, 7, 6).translate(0, 1.50, 0));

    // ====================================================================
    // 4. MERIDIAN LANDMARKS: REFLECTING WATER PAVILION & ARCHED KEEL STATION
    // ====================================================================
    {
      const pavTh = 0.024, pavZ = spineZ(pavTh);
      const pavGrp = new THREE.Group(); pavGrp.userData.keep = true;
      makeRingMatrix(pavTh, pavZ, 0.22, 1, 1, 1, 0, _m4);
      pavGrp.matrixAutoUpdate = false; pavGrp.matrix.copy(_m4);

      const rimStep1 = new THREE.Mesh(new THREE.RingGeometry(13.2, 15.2, 40).rotateX(-Math.PI * 0.5).translate(0, 0.65, 0), mats.travertine);
      const rimStep2 = new THREE.Mesh(new THREE.RingGeometry(15.2, 17.0, 40).rotateX(-Math.PI * 0.5).translate(0, 0.34, 0), mats.travertine);
      const rimWall = new THREE.Mesh(new THREE.CylinderGeometry(17.0, 17.2, 0.35, 40, 1, true).translate(0, 0.175, 0), mats.travertine);
      const rimInWall = new THREE.Mesh(new THREE.CylinderGeometry(13.2, 13.2, 0.65, 40, 1, true).translate(0, 0.325, 0), mats.travertine);
      const poolDisc = new THREE.Mesh(new THREE.CircleGeometry(13.4, 40).rotateX(-Math.PI * 0.5).translate(0, 0.38, 0), mats.water);
      const waterGlow = new THREE.Mesh(new THREE.TorusGeometry(13.1, 0.14, 6, 40).rotateX(Math.PI * 0.5).translate(0, 0.42, 0), mats.lampGlow);

      const island = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 0.80, 28).translate(0, 0.40, 0), mats.travertine);
      const islandGrass = new THREE.Mesh(new THREE.CircleGeometry(6.3, 28).rotateX(-Math.PI * 0.5).translate(0, 0.82, 0), mats.heroGreen);
      const heroTreeC = new THREE.Mesh(treeCanopyGeo, mats.heroGreen);
      heroTreeC.position.set(0, 0.8, 0); heroTreeC.scale.setScalar(1.36); heroTreeC.castShadow = true;
      const heroTreeT = new THREE.Mesh(treeTrunkGeo, mats.bark);
      heroTreeT.position.set(0, 0.8, 0); heroTreeT.scale.setScalar(1.36);
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * TWO_PI + 0.5;
        const sh = new THREE.Mesh(shrubGeo, mats.heroGreen);
        sh.position.set(Math.cos(a) * 4.5, 0.78, Math.sin(a) * 4.5); sh.rotation.y = a; regMesh(sh, 0, pavGrp);
      }
      for (const sgn of [-1, 1]) {
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.32, 3.6).translate(sgn * 11.2, 0.74, 0), mats.oak), 0, pavGrp);
        for (const rZ of [-1.75, 1.75]) {
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.0, 0.08).translate(sgn * 11.2, 1.38, rZ), mats.archGlass), 1, pavGrp);
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.10, 0.14).translate(sgn * 11.2, 1.90, rZ), mats.bronze), 0, pavGrp);
        }
      }
      const oculus = new THREE.Mesh(new THREE.TorusGeometry(10.8, 0.52, 8, 40).rotateX(Math.PI * 0.5).translate(0, 10.6, 0), mats.bronze);
      const oculusGlow = new THREE.Mesh(new THREE.TorusGeometry(10.3, 0.18, 6, 40).rotateX(Math.PI * 0.5).translate(0, 10.35, 0), mats.lampGlow);
      const oculusGlass = new THREE.Mesh(new THREE.RingGeometry(7.2, 10.7, 40).rotateX(-Math.PI * 0.5).translate(0, 10.6, 0), mats.archGlass);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TWO_PI + 0.25;
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 10.4, 6).translate(Math.cos(a) * 10.4, 5.3, Math.sin(a) * 10.4), mats.bronze), 0, pavGrp);
      }
      for (const m of [rimStep1, rimStep2, rimWall, rimInWall, island, islandGrass, heroTreeC, heroTreeT, oculus, oculusGlow, waterGlow]) {
        m.receiveShadow = true; regMesh(m, 0, pavGrp);
      }
      regMesh(poolDisc, 1, pavGrp); regMesh(oculusGlass, 1, pavGrp);
      innerGrp.add(pavGrp);
    }

    {
      const stTh = 0.062, stZ = spineZ(stTh);
      const stGrp = new THREE.Group(); stGrp.userData.keep = true;
      makeRingMatrix(stTh, stZ, 0.22, 1, 1, 1, 0, _m4);
      stGrp.matrixAutoUpdate = false; stGrp.matrix.copy(_m4);

      regMesh(new THREE.Mesh(new THREE.BoxGeometry(54, 1.3, 1.9).translate(0, 0.65, -9.8), mats.travertine), 0, stGrp);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(54, 1.3, 1.9).translate(0, 0.65, 9.8), mats.travertine), 0, stGrp);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(50, 0.3, 17.6).translate(0, 0.15, 0), mats.stationGlow), 1, stGrp);
      for (const ez of [-3.2, 3.2]) {
        const esc = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 2.4), mats.bronze);
        esc.position.set(-6, 0.8, ez); esc.rotation.z = -0.22; regMesh(esc, 0, stGrp);
      }
      for (let i = 0; i < 8; i++) {
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.28, 6, 22, Math.PI).rotateY(Math.PI * 0.5).translate(-24.5 + i * 7, 1.2, 0), mats.bronze), 0, stGrp);
      }
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(9.7, 9.7, 50, 18, 1, true, 0, Math.PI).rotateZ(Math.PI * 0.5).translate(0, 1.2, 0), mats.archGlass), 1, stGrp);
      innerGrp.add(stGrp);
    }

    // ====================================================================
    // 5. POPULATE MERIDIAN CORE (-21.8 deg .. +21.8 deg)
    // ====================================================================
    const heroTowers = [], heroAtriums = [], heroOvals = [], heroBlocks = [], heroSkybridges = [];
    const tramShelters = [], routeTotems = [], cafeSets = [], awnings = [], bollards = [], crosswalks = [];
    const shrubs = [], cypresses = [], plazaPlanters = [], plazaBenches = [], shadeCanopies = [], pedestrians = [];

    const thMin = -21.8 * DEG, thMax = 21.8 * DEG, thSpan = thMax - thMin;

    // Stacked Arched-Colonnade Terraced Habitations climbing Meridian Core's outer walls!
    for (let i = 0; i < 18; i++) {
      const th = thMin + ((i + 0.5) / 18) * thSpan, arcLen = Math.max(36, Rm * (thSpan / 18) * 0.82);
      for (const side of [-1, 1]) {
        const h1 = 30 + rand() * 34;
        heroBlocks.push({ th, z: side * 246, h: deckElev(246), sx: arcLen * 0.86, sy: h1, sz: 26, yaw: 0, col: pick(palWall) });
        greenRoofs.push({ th, z: side * 246, h: deckElev(246) + h1 * 0.95, sx: arcLen * 0.76, sy: 1.5, sz: 20, yaw: 0, col: pick(palTree) });
        windows.push({ th, z: side * 246, h: deckElev(246) + h1 * 0.54, sx: arcLen * 0.76, sy: h1 * 0.68, sz: 22.5, yaw: 0 });
        const h2 = 42 + rand() * 44;
        heroBlocks.push({ th, z: side * 276, h: deckElev(276), sx: arcLen * 0.92, sy: h2, sz: 26, yaw: 0, col: pick(palWall) });
        greenRoofs.push({ th, z: side * 276, h: deckElev(276) + h2 * 0.95, sx: arcLen * 0.82, sy: 1.5, sz: 20, yaw: 0, col: pick(palTree) });
        windows.push({ th, z: side * 276, h: deckElev(276) + h2 * 0.54, sx: arcLen * 0.80, sy: h2 * 0.68, sz: 22.5, yaw: 0 });
      }
    }

    // Streetlamps flanking both the central promenade AND outer shopfront sidewalks
    for (let l = 0; l < 44; l++) {
      const lTh = thMin + thSpan * ((l + 0.5) / 44);
      if (Math.abs(lTh - 0.024) < 0.011 || Math.abs(lTh - 0.062) < 0.015) continue;
      const rp = roadProfile(lTh), sz = rp.z;
      const promEdge = Math.max(8, rp.splitHalf - rp.roadW * 0.5 - 6.8);
      const sideEdge = rp.splitHalf + rp.roadW * 0.5 + 1.8;
      if (!nearSpokePlaza(lTh, sz + promEdge)) lamps.push({ th: lTh, z: sz + promEdge, yaw: Math.PI * 0.5, pool: true });
      if (!nearSpokePlaza(lTh, sz - promEdge)) lamps.push({ th: lTh, z: sz - promEdge, yaw: -Math.PI * 0.5, pool: true });
      if (l % 2 === 0) {
        lamps.push({ th: lTh, z: sz + sideEdge, yaw: -Math.PI * 0.5, pool: true });
        lamps.push({ th: lTh, z: sz - sideEdge, yaw: Math.PI * 0.5, pool: true });
      }
    }

    // 4 Paired Cantilevered Light-Tram Stops + Backlit Route Totems + Zebra Crosswalks!
    for (const tTh of [-0.145, -0.026, 0.098, 0.21]) {
      const rp = roadProfile(tTh), sz = rp.z, slope = -Math.atan(spineSlope(tTh));
      const promEdge = Math.max(8, rp.splitHalf - rp.roadW * 0.5 - 7.4);
      for (const side of [-1, 1]) {
        tramShelters.push({ th: tTh, z: sz + side * promEdge, h: 0.22, yaw: slope + (side > 0 ? 0 : Math.PI) });
        routeTotems.push({ th: tTh + 0.0055, z: sz + side * (promEdge + 0.6), h: 0.22, yaw: slope });
        // Crisp zebra pedestrian crosswalks across BOTH driveable roadways!
        const rIn = rp.splitHalf - rp.roadW * 0.5 + 1.2, rOut = rp.splitHalf + rp.roadW * 0.5 - 1.2;
        for (let zc = rIn; zc <= rOut; zc += 1.75) {
          crosswalks.push({ th: tTh + 0.0085, z: sz + side * zc, h: rp.h + 0.05, sx: 4.2, sy: 0.04, sz: 0.85, yaw: slope, col: 0xebe3d5 });
        }
      }
    }

    // Promenade Planters, Flowering Accent Shrubs, Olive Trees, Cypresses, Benches, Cafes & Bollards!
    for (let i = 0; i < 46; i++) {
      const pTh = thMin + thSpan * ((i + 0.5) / 46);
      if (Math.abs(pTh - 0.024) < 0.012 || Math.abs(pTh - 0.062) < 0.016) continue;
      const rp = roadProfile(pTh), sz = rp.z, slope = -Math.atan(spineSlope(pTh));
      const promEdge = Math.max(8, rp.splitHalf - rp.roadW * 0.5 - 6.2);
      const sideEdge = rp.splitHalf + rp.roadW * 0.5 + 1.4;
      for (const side of [-1, 1]) {
        bollards.push({ th: pTh, z: sz + side * promEdge, h: 0.22 });
        bollards.push({ th: pTh + 0.004, z: sz + side * sideEdge, h: 0.22 });

        const pzOut = sz + side * (sideEdge + 3.4);
        plazaPlanters.push({ th: pTh, z: pzOut, h: 0.62, sx: 13, sy: 0.78, sz: 3.2, yaw: slope, col: 0xe6dfd2 });
        shrubs.push({ th: pTh - 0.0017, z: pzOut, h: 0.94, s: 0.85 + rand() * 0.3, col: pick(palTree) });
        shrubs.push({ th: pTh + 0.0017, z: pzOut, h: 0.94, s: 0.75 + rand() * 0.3, col: i % 3 === 0 ? pick(palFlower) : pick(palTree) });
        if (i % 2 === 0) trees.push({ th: pTh, z: pzOut, h: 0.90, s: 0.90 + rand() * 0.38, col: pick(palTree) });
        else cypresses.push({ th: pTh, z: pzOut, h: 0.90, s: 0.88 + rand() * 0.32, col: pick(palTree) });

        // Lively Outdoor Cafe Terraces tucked along the sunny shopfront sidewalks!
        if (i % 2 === 1 && Math.abs(pTh) < 0.18) {
          cafeSets.push({ th: pTh, z: sz + side * (sideEdge + 8.6), h: 0.22, yaw: slope + rand() * 0.5 });
          cafeSets.push({ th: pTh + 0.0022, z: sz + side * (sideEdge + 8.6), h: 0.22, yaw: slope + rand() * 0.5 });
        }

        // Central promenade seating planters & foreground cafes (keeping the central walkway open)
        if (Math.abs(pTh) > 0.011 && i % 2 === 0 && promEdge > 11) {
          const pzIn = sz + side * (promEdge - 3.6);
          plazaPlanters.push({ th: pTh, z: pzIn, h: 0.58, sx: 8.8, sy: 0.72, sz: 3.0, yaw: slope, col: 0xe8e0d2 });
          shrubs.push({ th: pTh, z: pzIn, h: 0.90, s: 0.92, col: i % 4 === 0 ? pick(palFlower) : pick(palTree) });
          plazaBenches.push({ th: pTh + 0.003, z: sz + side * (promEdge - 3.2), h: 0.56, sx: 3.8, sy: 0.55, sz: 0.85, yaw: slope, col: 0x9c7b57 });
          if (i % 4 === 0) trees.push({ th: pTh, z: pzIn, h: 0.88, s: 0.85 + rand() * 0.3, col: pick(palTree) });
        }
      }
      if (i % 5 === 2 && Math.abs(pTh) > 0.015) {
        shadeCanopies.push({ th: pTh, z: sz + (i % 2 ? 7.2 : -7.2), h: 0.22, yaw: slope });
        cafeSets.push({ th: pTh - 0.002, z: sz + (i % 2 ? 7.2 : -7.2), h: 0.22, yaw: slope });
        cafeSets.push({ th: pTh + 0.002, z: sz + (i % 2 ? 7.2 : -7.2), h: 0.22, yaw: slope });
      }
    }

    pools.push({ th: 0.108, z: spineZ(0.108), h: 0.36, sx: 54, sy: 0.36, sz: 12, yaw: 0 });
    pools.push({ th: -0.088, z: spineZ(-0.088), h: 0.36, sx: 54, sy: 0.36, sz: 12, yaw: 0 });

    // Bespoke Near-Final Meridian Skyline (4 Distinct Architectural Archetypes + Colorful Cafe Awnings!)
    const rows = 18;
    for (let r = 0; r < rows; r++) {
      const th = thMin + ((r + 0.5) / rows) * thSpan;
      const rp = roadProfile(th), sz = rp.z;
      const nearPlaza = Math.abs(th - 0.012) < 0.016;
      const nearOverpass = Math.abs(th + 0.125) < 0.012 || Math.abs(th - 0.145) < 0.012;
      for (const side of [-1, 1]) {
        const zIn = sz + side * (rp.splitHalf + rp.roadW * 0.5 + 31 + rand() * 5);
        const hasInner = !nearPlaza && !nearOverpass && Math.abs(zIn) < CFG.DECK_HALF - 26 && !nearSpokePlaza(th, zIn);
        const syIn = 38 + rand() * 34;
        if (hasInner) {
          const sxIn = 48 + rand() * 14, szIn = 34 + rand() * 8;
          heroBlocks.push({ th, z: zIn, h: 0, sx: sxIn, sy: syIn, sz: szIn, yaw: 0, col: pick(palTrav) });
          greenRoofs.push({ th, z: zIn, h: syIn * 0.94, sx: sxIn * 0.84, sy: 1.5, sz: szIn * 0.80, yaw: 0, col: pick(palTree) });
          trees.push({ th: th - 0.004, z: zIn - 6, h: syIn * 0.95, s: 0.72, col: pick(palTree) });
          trees.push({ th: th + 0.004, z: zIn + 6, h: syIn * 0.95, s: 0.68, col: pick(palTree) });
          windows.push({ th, z: zIn, h: syIn * 0.56, sx: sxIn * 0.89, sy: syIn * 0.64, sz: szIn * 0.87, yaw: 0 });
          // Colorful muted Mediterranean pleated cafe awnings projecting cleanly over the boulevard sidewalk!
          const zFront = zIn - side * (szIn * 0.48 + 1.4);
          const awCol = pick(palAwning);
          for (const dA of [-0.006, 0, 0.006]) {
            awnings.push({ th: th + dA, z: zFront, h: syIn * 0.16, yaw: side > 0 ? Math.PI : 0, col: awCol });
          }
        }

        const zOut = side * (156 + rand() * 40);
        if (Math.abs(zOut - sz) > SIDEWALK_OUT + 48 && !nearOverpass) {
          const syOut = 108 + rand() * 94;
          const stylePick = (r + (side > 0 ? 1 : 0)) % 3;
          if (stylePick === 0) {
            // Curved-Oval Glass & Bronze Sail Tower
            const sxO = 56 + rand() * 16, szO = 44 + rand() * 12;
            heroOvals.push({ th, z: zOut, h: 0, sx: sxO, sy: syOut, sz: szO, yaw: (rand() - 0.5) * 0.35, col: pick(palTrav) });
            windows.push({ th, z: zOut, h: syOut * 0.32, sx: sxO * 0.84, sy: syOut * 0.32, sz: szO * 0.84, yaw: 0 });
            windows.push({ th, z: zOut, h: syOut * 0.64, sx: sxO * 0.70, sy: syOut * 0.26, sz: szO * 0.70, yaw: 0 });
          } else if (stylePick === 1) {
            // Split Twin-Blade Sky-Atrium Tower (with trees growing right inside its mid-air sky-garden bridge!)
            const sxA = 54 + rand() * 16, szA = 44 + rand() * 12;
            heroAtriums.push({ th, z: zOut, h: 0, sx: sxA, sy: syOut, sz: szA, yaw: 0, col: pick(palTrav) });
            greenRoofs.push({ th, z: zOut, h: syOut * 0.52, sx: sxA * 0.88, sy: 1.5, sz: szA * 0.72, yaw: 0, col: pick(palTree) });
            trees.push({ th, z: zOut, h: syOut * 0.525, s: 0.95, col: pick(palTree) });
            windows.push({ th, z: zOut, h: syOut * 0.55, sx: sxA * 0.92, sy: syOut * 0.74, sz: szA * 0.86, yaw: 0 });
          } else {
            // Singapore-Garden Cantilevered Terraced Tower (with warm cedar balcony soffits!)
            const sxOut = 48 + rand() * 18, szOut = 44 + rand() * 14;
            heroTowers.push({ th, z: zOut, h: 0, sx: sxOut, sy: syOut, sz: szOut, yaw: 0, col: pick(palTrav) });
            greenRoofs.push({ th, z: zOut, h: syOut * 0.44, sx: sxOut * 0.96, sy: 1.6, sz: szOut * 0.96, yaw: 0, col: pick(palTree) });
            greenRoofs.push({ th, z: zOut, h: syOut * 0.74, sx: sxOut * 0.78, sy: 1.5, sz: szOut * 0.78, yaw: 0, col: pick(palTree) });
            windows.push({ th, z: zOut, h: syOut * 0.28, sx: sxOut * 0.93, sy: syOut * 0.28, sz: szOut * 0.93, yaw: 0 });
            windows.push({ th, z: zOut, h: syOut * 0.59, sx: sxOut * 0.75, sy: syOut * 0.28, sz: szOut * 0.75, yaw: 0 });
          }

          if (hasInner && r % 2 === 0 && Math.abs(zOut - zIn) > 36) {
            const span = Math.abs(zOut - zIn) - 24;
            if (span > 10) heroSkybridges.push({ th, z: (zIn + zOut) * 0.5, h: Math.min(syIn * 0.65, 34 + (r % 3) * 10), span });
          }
        }
      }
    }

    // 140 Articulated Strolling Pedestrians bringing Meridian Square & Sidewalks to life!
    for (let p = 0; p < 140; p++) {
      const onSidewalk = p % 3 === 0;
      const zOff = onSidewalk ? (p % 2 ? 1 : -1) * (ROAD_OUT + 4.5 + rand() * 7.5) : (rand() - 0.5) * 20;
      pedestrians.push({
        th0: (rand() - 0.5) * 0.26, zOff,
        spd: (0.00042 + rand() * 0.00042) * (rand() < 0.5 ? 1 : -1),
        ph: rand() * TWO_PI, topCol: pick(palTops), pantCol: pick(palPants),
      });
    }

    // ---------- Bake Meridian Core Hero InstancedMeshes ----------
    const bakeHeroSet = (arr, stoneGeo, glassGeo, shopGeo, woodGeo = null) => {
      if (!arr.length) return;
      const sI = new THREE.InstancedMesh(stoneGeo, mats.warmStone, arr.length);
      const gI = new THREE.InstancedMesh(glassGeo, mats.curtainGlass, arr.length);
      const shI = new THREE.InstancedMesh(shopGeo, mats.shopfront, arr.length);
      const wI = woodGeo ? new THREE.InstancedMesh(woodGeo, mats.oak, arr.length) : null;
      sI.castShadow = sI.receiveShadow = gI.castShadow = gI.receiveShadow = shI.receiveShadow = true;
      arr.forEach((b, i) => {
        makeRingMatrix(b.th, b.z, b.h, b.sx, b.sy, b.sz, b.yaw || 0, _m4);
        sI.setMatrixAt(i, _m4); gI.setMatrixAt(i, _m4); shI.setMatrixAt(i, _m4);
        if (wI) wI.setMatrixAt(i, _m4);
        sI.setColorAt(i, tmpColor.setHex(b.col));
      });
      sI.instanceMatrix.needsUpdate = gI.instanceMatrix.needsUpdate = shI.instanceMatrix.needsUpdate = true;
      if (wI) wI.instanceMatrix.needsUpdate = true;
      if (sI.instanceColor) sI.instanceColor.needsUpdate = true;
      regMesh(sI, 0, innerGrp); regMesh(gI, 0, innerGrp); regMesh(shI, 0, innerGrp);
      if (wI) regMesh(wI, 0, innerGrp);
    };

    bakeHeroSet(heroTowers, heroTowerStoneGeo, heroTowerGlassGeo, heroTowerShopGeo, heroTowerWoodGeo);
    bakeHeroSet(heroAtriums, heroAtriumStoneGeo, heroAtriumGlassGeo, heroAtriumShopGeo);
    bakeHeroSet(heroOvals, heroOvalStoneGeo, heroOvalGlassGeo, heroOvalShopGeo);
    bakeHeroSet(heroBlocks, heroBlockStoneGeo, heroBlockGlassGeo, heroBlockShopGeo, heroBlockWoodGeo);

    if (awnings.length) {
      const awI = new THREE.InstancedMesh(awningGeo, mats.awning, awnings.length);
      awI.castShadow = true;
      awnings.forEach((a, i) => { makeRingMatrix(a.th, a.z, a.h, 1, 1, 1, a.yaw, _m4); awI.setMatrixAt(i, _m4); awI.setColorAt(i, tmpColor.setHex(a.col)); });
      awI.instanceMatrix.needsUpdate = true; if (awI.instanceColor) awI.instanceColor.needsUpdate = true;
      regMesh(awI, 0, innerGrp);
    }
    if (heroSkybridges.length) {
      const brDeck = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.bronze, heroSkybridges.length * 2);
      const brGlass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.archGlass, heroSkybridges.length);
      heroSkybridges.forEach((sb, i) => {
        makeRingMatrix(sb.th, sb.z, sb.h, 7.2, 0.9, sb.span, 0, _m4); brDeck.setMatrixAt(i * 2, _m4);
        makeRingMatrix(sb.th, sb.z, sb.h + 4.4, 7.2, 0.7, sb.span, 0, _m4); brDeck.setMatrixAt(i * 2 + 1, _m4);
        makeRingMatrix(sb.th, sb.z, sb.h + 2.2, 6.4, 3.6, sb.span, 0, _m4); brGlass.setMatrixAt(i, _m4);
      });
      brDeck.instanceMatrix.needsUpdate = brGlass.instanceMatrix.needsUpdate = true;
      regMesh(brDeck, 0, innerGrp); regMesh(brGlass, 1, innerGrp);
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
      cI.castShadow = true;
      cafeSets.forEach((cf, i) => { makeRingMatrix(cf.th, cf.z, cf.h, 1, 1, 1, cf.yaw, _m4); cI.setMatrixAt(i, _m4); cLamp.setMatrixAt(i, _m4); });
      cI.instanceMatrix.needsUpdate = cLamp.instanceMatrix.needsUpdate = true;
      regMesh(cI, 0, innerGrp); regMesh(cLamp, 0, innerGrp);
    }
    if (bollards.length) {
      const bI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.11, 0.92, 6).translate(0, 0.46, 0), mats.bronze, bollards.length);
      bollards.forEach((bl, i) => { makeRingMatrix(bl.th, bl.z, bl.h, 1, 1, 1, 0, _m4); bI.setMatrixAt(i, _m4); });
      bI.instanceMatrix.needsUpdate = true; regMesh(bI, 0, innerGrp);
    }
    if (shadeCanopies.length) {
      const scInst = new THREE.InstancedMesh(shadeCanopyGeo, mats.oak, shadeCanopies.length);
      scInst.castShadow = scInst.receiveShadow = true;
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

    // Articulated Multi-Part Pedestrians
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

    return {
      lampPoleGeo, crosswalks, plazaPlanters, plazaBenches,
      updatePedestrians(t) {
        if (!pedLegInst) return;
        for (let i = 0; i < pedestrians.length; i++) {
          const p = pedestrians[i];
          const th = p.th0 + Math.sin(t * 0.075 + p.ph) * 0.035;
          const lz = spineZ(th) + p.zOff;
          const bob = 0.22 + Math.abs(Math.sin(t * 4.4 + p.ph)) * 0.06;
          const dirYaw = Math.cos(t * 0.075 + p.ph) >= 0 ? 0 : Math.PI;
          makeRingMatrix(th, lz, bob, 1, 1, 1, dirYaw, _m4);
          pedLegInst.setMatrixAt(i, _m4); pedTopInst.setMatrixAt(i, _m4); pedHeadInst.setMatrixAt(i, _m4);
        }
        pedLegInst.instanceMatrix.needsUpdate = pedTopInst.instanceMatrix.needsUpdate = pedHeadInst.instanceMatrix.needsUpdate = true;
      },
    };
  }
