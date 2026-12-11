  // ======================================================================
  // Stanford Torus — Meridian Core Urban Fabric, Plazas & Lived-In Fill (Module B3)
  //
  // Eliminates all sparse empty space across Meridian Core's 1.73 km x 640 m valley:
  //   - Layered Meridian Square: 10 raised stone garden parterres, 8 timber/glass
  //     market kiosks & espresso pavilions, 4 footbridges crossing the water rills
  //   - 3 distinct mid-rise stepped courtyard building archetypes filling Westgate
  //     Urban Village, North Civic pocket courts & East Terrace neighborhoods
  //   - Productive stone-bed urban citrus/olive orchards & glass greenhouses near
  //     the East Botanical Conservatory + active lined sports courts & bleachers
  //   - Amalfi-style stepped cliff residences & car-free South Hill garden villas
  //     with recessed balconies, rooftop pergolas & lush cypress slopes
  //   - 48 parked sleek electric city-carts in P1-P5 + 6 docked personal flyers
  //     on H1-H4 pads + 220 strolling pedestrians!
  // Reuses ONLY ctx.mats.* (adds 0 new shader programs).
  // ======================================================================

  function TORUS_BUILD_MERIDIAN_FILL(mCtx) {
    const {
      TWO_PI, innerGrp, regMesh, rand,
      xToTh, placeGroup, makeRingMatrix, cleanGeo, boxPart, cylPart,
      mats, trees, greenRoofs, windows, lamps, pick,
      palTrav, palWall, palAwning, palTree, palFlower,
      awnings, cafeSets, shadeCanopies, shrubs, cypresses,
      plazaPlanters, plazaBenches, pedestrians, flyerPads,
    } = mCtx;

    const _m4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    // ====================================================================
    // 1. LAYERED MERIDIAN SQUARE (10 Garden Parterres, 8 Market Kiosks & 4 Rill Footbridges!)
    //    Transforms the broad central square from blank concrete into a lush,
    //    intimate Singapore-meets-Mediterranean civic garden park!
    // ====================================================================
    {
      // 10 Raised Stone-Curbed Garden Parterres with lush green beds cleanly above warm oak bench rims!
      const parterreXs = [545, 620, 770, 960, 1035, 1110, 1185];
      parterreXs.forEach((px, idx) => {
        for (const sgn of [-1, 1]) {
          // Keep South edge clear of Tram (z = +68..+74), Water Pavilion (x = 864) & Spawn foreground (x = 710)!
          const pz = sgn > 0 ? 40 : -46;
          const pw = 42, pd = sgn > 0 ? 22 : 26;
          const g = placeGroup(px, pz, 0.22, 0);
          const curb = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.62, pd).translate(0, 0.31, 0), mats.travertine);
          // Perimeter oak bench rim (4 edge rails around the green bed, NOT a solid slab covering the grass!)
          const rimGeo = mergeGeometries([
            boxPart(pw + 0.8, 0.16, 1.3, 0, 0.66, -pd * 0.5),
            boxPart(pw + 0.8, 0.16, 1.3, 0, 0.66, pd * 0.5),
            boxPart(1.3, 0.16, pd, -pw * 0.5, 0.66, 0),
            boxPart(1.3, 0.16, pd, pw * 0.5, 0.66, 0),
          ]);
          const seat = new THREE.Mesh(rimGeo, mats.oak);
          const bed = new THREE.Mesh(new THREE.BoxGeometry(pw - 2.2, 0.24, pd - 2.2).translate(0, 0.68, 0), mats.heroGreen);
          curb.receiveShadow = bed.receiveShadow = true;
          regMesh(curb, 0, g); regMesh(seat, 0, g); regMesh(bed, 0, g);

          // Multi-layer botanical planting inside each parterre (shade trees, cypress accents, flowering shrubs!)
          trees.push({ th: xToTh(px - 11), z: pz - 3, h: 0.7, s: 1.05 + rand() * 0.2, col: pick(palTree) });
          trees.push({ th: xToTh(px + 10), z: pz + 3, h: 0.7, s: 0.95 + rand() * 0.25, col: pick(palTree) });
          if (idx % 2 === 0) cypresses.push({ th: xToTh(px), z: pz, h: 0.7, s: 0.95, col: pick(palTree) });
          shrubs.push({ th: xToTh(px - 14), z: pz + 5, h: 0.72, s: 1.1, col: pick(palFlower) });
          shrubs.push({ th: xToTh(px + 14), z: pz - 5, h: 0.72, s: 1.05, col: pick(palFlower) });
          shrubs.push({ th: xToTh(px), z: pz + (sgn > 0 ? -6 : 6), h: 0.72, s: 1.15, col: pick(palTree) });
        }
      });

      // 8 Sculpted Timber-and-Glass Plaza Market Kiosks, Espresso Bars & Bookstalls!
      const kioskSpots = [
        [582, -26, 0], [658, -26, 0], [735, -34, 0], [998, -26, 0],
        [1074, -26, 0], [582, 22, Math.PI], [658, 22, Math.PI], [1074, 22, Math.PI],
      ];
      const kFrameGeo = mergeGeometries([
        boxPart(14.5, 0.32, 7.6, 0, 0.16, 0),
        boxPart(15.6, 0.42, 9.2, 0, 4.15, 0),
        cylPart(0.16, 0.18, 4.0, 6, -6.8, 2.0, -3.4),
        cylPart(0.16, 0.18, 4.0, 6, 6.8, 2.0, -3.4),
        cylPart(0.16, 0.18, 4.0, 6, -6.8, 2.0, 3.4),
        cylPart(0.16, 0.18, 4.0, 6, 6.8, 2.0, 3.4),
        // Cantilevered slatted timber pergola roof over outdoor seating
        boxPart(16.2, 0.16, 2.8, 0, 4.35, 5.2),
      ]);
      const kCoreGeo = boxPart(11.6, 3.4, 5.6, 0, 1.9, -0.4);
      const kFrameI = new THREE.InstancedMesh(kFrameGeo, mats.oak, kioskSpots.length);
      const kCoreI = new THREE.InstancedMesh(kCoreGeo, mats.shopfront, kioskSpots.length);
      kFrameI.castShadow = kFrameI.receiveShadow = true;
      kioskSpots.forEach(([kx, kz, yaw], i) => {
        makeRingMatrix(xToTh(kx), kz, 0.24, 1, 1, 1, yaw, _m4);
        kFrameI.setMatrixAt(i, _m4); kCoreI.setMatrixAt(i, _m4);
        const dir = yaw === 0 ? 1 : -1;
        cafeSets.push({ th: xToTh(kx - 4), z: kz + dir * 5.8, h: 0.24, yaw: 0.2 });
        cafeSets.push({ th: xToTh(kx + 4), z: kz + dir * 5.8, h: 0.24, yaw: -0.3 });
        shadeCanopies.push({ th: xToTh(kx), z: kz + dir * 6.0, h: 0.24, yaw: 0 });
        lamps.push({ th: xToTh(kx + 8.5), z: kz, h: 0.24, yaw: 0, pool: true });
      });
      kFrameI.instanceMatrix.needsUpdate = kCoreI.instanceMatrix.needsUpdate = true;
      regMesh(kFrameI, 0, innerGrp); regMesh(kCoreI, 0, innerGrp);

      // 4 Curved Oak & Bronze Pedestrian Footbridges crossing the West & East Water Rills!
      // Moved fx = 720 -> 755 so Frame-1 spawn (x = 710) opens cleanly onto Meridian Square without wall blocks!
      const brRailGeo = mergeGeometries([
        ...[-2.6, 2.6].flatMap((bx) => [
          boxPart(0.10, 0.10, 6.8, bx, 1.48, 0),
          boxPart(0.08, 0.06, 6.8, bx, 1.05, 0),
          ...[-3.1, -1.0, 1.0, 3.1].map((bz) => cylPart(0.05, 0.06, 0.94, 5, bx, 1.02, bz)),
        ]),
      ]);
      for (const fx of [625, 755, 1015, 1110]) {
        for (const rz of [-8.6, 8.6]) {
          const fg = placeGroup(fx, rz, 0.24, 0);
          const dk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.26, 6.8).translate(0, 0.52, 0), mats.oak);
          const rl = new THREE.Mesh(brRailGeo, mats.bronze);
          const ug = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 0.24).translate(0, 0.38, 0), mats.lampGlow);
          dk.castShadow = dk.receiveShadow = true;
          regMesh(dk, 0, fg); regMesh(rl, 0, fg); regMesh(ug, 0, fg);
        }
      }
    }

    // ====================================================================
    // 2. DENSE STEPPED COURTYARD URBAN QUARTERS (3 DISTINCT MID-RISE ARCHETYPES!)
    //    Fills every formerly sparse gap around Westgate, North Civic pockets,
    //    and East Terrace with authentic, lived-in Mediterranean-Futurist fabric!
    // ====================================================================
    {
      // ARCHETYPE A: Stepped Mediterranean Courtyard Block (stone + balconies + cedar pergola + green roof + retail!)
      const archA_Stone = mergeGeometries([
        boxPart(32, 9.5, 24, 0, 4.75, 0),
        boxPart(28, 12, 20, -1, 15.5, 0),
        boxPart(20, 9.5, 16, -3, 26.25, 0),
        // Deep balcony ledges
        boxPart(30.5, 0.75, 22.5, -1, 13.5, 0),
        boxPart(30.5, 0.75, 22.5, -1, 18.0, 0),
        boxPart(22.2, 0.75, 18.2, -3, 25.0, 0),
      ]);
      const archA_Shop = boxPart(32.5, 6.2, 24.5, 0, 3.2, 0);
      const archA_Glass = mergeGeometries([
        boxPart(28.5, 9.8, 20.5, -1, 15.6, 0),
        boxPart(20.5, 7.6, 16.5, -3, 26.2, 0),
      ]);
      const archA_Oak = mergeGeometries([
        boxPart(29.5, 0.45, 21.5, -1, 21.7, 0),
        boxPart(21.5, 0.45, 17.5, -3, 31.2, 0),
        boxPart(14, 0.35, 10, -3, 34.4, 0), // rooftop pergola canopy
        cylPart(0.22, 0.24, 3.2, 5, -9, 32.8, -4), cylPart(0.22, 0.24, 3.2, 5, 3, 32.8, -4),
        cylPart(0.22, 0.24, 3.2, 5, -9, 32.8, 4), cylPart(0.22, 0.24, 3.2, 5, 3, 32.8, 4),
      ]);
      const archA_Green = mergeGeometries([
        boxPart(9.5, 0.9, 17, 9.5, 22.2, 0),
        boxPart(18, 0.9, 14, -3, 31.8, 0),
      ]);

      // ARCHETYPE B: Vertical-Louver Cedar & Travertine Urban Loft (sleek tall-narrow proportion, warm louvers!)
      const archB_Stone = mergeGeometries([
        boxPart(24, 24, 22, 0, 12, 0),
        boxPart(20, 14, 18, 0, 31, 0),
        boxPart(25.2, 0.85, 23.2, 0, 8.2, 0),
        boxPart(25.2, 0.85, 23.2, 0, 16.0, 0),
        boxPart(25.2, 0.85, 23.2, 0, 24.0, 0),
      ]);
      const archB_Oak = mergeGeometries([
        ...[-9, -4.5, 0, 4.5, 9].flatMap((lx) => [
          boxPart(0.55, 21, 1.3, lx, 14.5, 11.4),
          boxPart(0.55, 21, 1.3, lx, 14.5, -11.4),
        ]),
        boxPart(21.5, 0.6, 19.5, 0, 38.3, 0),
      ]);
      const archB_Shop = boxPart(24.5, 6.4, 22.5, 0, 3.3, 0);
      const archB_Glass = mergeGeometries([
        boxPart(24.3, 14.8, 22.3, 0, 16.2, 0),
        boxPart(20.4, 12.2, 18.4, 0, 31.0, 0),
      ]);
      const archB_Green = boxPart(18.5, 0.95, 16.5, 0, 39.0, 0);

      // ARCHETYPE C: Vaulted Glass-Atrium Cultural / Studio Pavilion (neighborhood gallery, artisan hall, gym!)
      const archC_Stone = mergeGeometries([
        boxPart(28, 12, 22, 0, 6, 0),
        boxPart(29.5, 1.1, 23.5, 0, 12.4, 0),
      ]);
      const archC_Shop = boxPart(28.5, 7.6, 22.5, 0, 4.2, 0);
      const archC_Glass = cleanGeo(new THREE.CylinderGeometry(8.5, 8.5, 24, 14, 1, false, 0, Math.PI).rotateZ(Math.PI * 0.5).translate(0, 12.6, 0));
      const archC_Bronze = mergeGeometries([
        ...[-10, -3.3, 3.3, 10].map((rx) => cleanGeo(new THREE.TorusGeometry(8.7, 0.35, 6, 16, Math.PI).rotateY(Math.PI * 0.5).translate(rx, 12.6, 0))),
      ]);

      // Curated Neighborhood Block Placements — filling EVERY formerly barren zone while keeping 100% road clearance!
      const listA = [
        // Westgate South Urban Village (wrapping warm alleys south of West Roundabout & West Welcome Hall!)
        [195, 152, 0.08, 1.0, 1.0], [250, 168, -0.05, 1.05, 0.95], [308, 148, 0.12, 0.95, 1.05],
        [365, 168, -0.06, 1.0, 1.0], [235, 204, 0.0, 1.0, 0.9], [335, 204, 0.04, 1.05, 0.92],
        // Westgate North Courtyard Quarter (tucked neatly inside West Hairpin & beside Med-Bay!)
        [250, -148, 0.18, 0.92, 0.92], [315, -182, 0.10, 1.0, 1.0], [362, -142, -0.15, 0.88, 0.95],
        // North Civic Quarter Fill (cozy terraced annexes between West Sail, Civic Rotunda, Twin-Blade & East Garden!)
        [608, -198, -0.12, 0.88, 0.95], [1162, -196, 0.10, 0.95, 1.0], [1222, -196, 0.0, 0.9, 0.92],
        // South Overlook & East Roundabout South Village (framing South Amphitheater & Belvedere!)
        [1025, 206, 0.25, 0.85, 0.88], [1405, 178, -0.22, 0.92, 0.95], [1485, 148, 0.08, 1.0, 1.0],
        [1545, 178, -0.05, 0.98, 0.95], [1605, 148, 0.06, 0.95, 0.92],
        // East Terrace North Quarter (east of East Descent Ramp!)
        [1525, -182, -0.10, 0.96, 0.96], [1590, -188, 0.04, 1.0, 1.02], [1660, -172, -0.08, 0.95, 0.95],
      ];
      const listB = [
        // Taller Cedar-Louver Lofts giving rich staggered Mediterranean skyline rhythm!
        [165, 198, 0.05, 0.95, 1.0], [285, 192, -0.08, 1.0, 1.15], [408, 182, 0.14, 0.92, 1.08],
        [278, -196, 0.06, 0.96, 1.1], [358, -196, -0.12, 0.92, 1.05], [872, -206, 0.08, 0.85, 1.05],
        [1195, -158, 0.0, 0.82, 0.95], [1448, 195, -0.14, 0.95, 1.12], [1508, 198, 0.04, 0.92, 1.04],
        [1562, -142, 0.12, 0.88, 1.0], [1645, -135, -0.10, 0.9, 1.05],
      ];
      const listC = [
        // Vaulted Glass Cultural Pavilions & Neighborhood Studios anchoring each courtyard (100% clear of West Hairpin!)
        [222, 108, 0.10, 0.95], [375, 128, -0.08, 0.9], [285, -108, 0.12, 0.85],
        [520, -136, -0.18, 0.78], [1480, 92, 0.12, 0.9], [1670, 92, -0.05, 0.92],
      ];

      const bakeSet = (list, sGeo, shGeo, gGeo, oGeo, grGeo, isC = false) => {
        if (!list.length) return;
        const sI = new THREE.InstancedMesh(sGeo, mats.warmStone, list.length);
        const shI = new THREE.InstancedMesh(shGeo, mats.shopfront, list.length);
        const gI = new THREE.InstancedMesh(gGeo, isC ? mats.glassVault : mats.curtainGlass, list.length);
        const oI = oGeo ? new THREE.InstancedMesh(oGeo, isC ? mats.bronze : mats.oak, list.length) : null;
        const grI = grGeo ? new THREE.InstancedMesh(grGeo, mats.heroGreen, list.length) : null;
        sI.castShadow = sI.receiveShadow = true;
        list.forEach((it, i) => {
          const [bx, bz, yaw, sc = 1, hSc = 1] = it;
          makeRingMatrix(xToTh(bx), bz, 0.16, sc, hSc, sc, yaw, _m4);
          sI.setMatrixAt(i, _m4); shI.setMatrixAt(i, _m4); gI.setMatrixAt(i, _m4);
          if (oI) oI.setMatrixAt(i, _m4);
          if (grI) grI.setMatrixAt(i, _m4);
          sI.setColorAt(i, tmpColor.setHex(pick(palTrav)));
          if (!isC) windows.push({ th: xToTh(bx), z: bz, h: 16 * hSc, sx: 26 * sc, sy: 18 * hSc, sz: 20 * sc, yaw });
          // Cozy neighborhood street trees & warm lamp pools beside every courtyard block!
          if (i % 2 === 0) {
            trees.push({ th: xToTh(bx + 18 * sc), z: bz - 14 * sc, h: 0.18, s: 0.95 + rand() * 0.2, col: pick(palTree) });
            lamps.push({ th: xToTh(bx - 16 * sc), z: bz + 12 * sc, h: 0.18, yaw: 0, pool: true });
          }
        });
        sI.instanceMatrix.needsUpdate = shI.instanceMatrix.needsUpdate = gI.instanceMatrix.needsUpdate = true;
        if (sI.instanceColor) sI.instanceColor.needsUpdate = true;
        if (oI) oI.instanceMatrix.needsUpdate = true;
        if (grI) grI.instanceMatrix.needsUpdate = true;
        regMesh(sI, 0, innerGrp); regMesh(shI, 0, innerGrp); regMesh(gI, isC ? 1 : 0, innerGrp);
        if (oI) regMesh(oI, 0, innerGrp);
        if (grI) regMesh(grI, 0, innerGrp);
      };

      bakeSet(listA, archA_Stone, archA_Shop, archA_Glass, archA_Oak, archA_Green, false);
      bakeSet(listB, archB_Stone, archB_Shop, archB_Glass, archB_Oak, archB_Green, false);
      bakeSet(listC, archC_Stone, archC_Shop, archC_Glass, archC_Bronze, null, true);
    }

    // ====================================================================
    // 3. ACTIVE EAST GARDEN SPORTS COURTS, URBAN ORCHARDS & WESTGATE GROVES
    //    Turns empty green lawns into productive citrus/olive orchards,
    //    stone-bordered botanical beds, greenhouses & active community courts!
    // ====================================================================
    {
      // Active East Garden Youth Sports Courts & Oak Bleachers (right beside Garden School at x = 1341, z = -152)
      const scg = placeGroup(1341, -150, 0.22, 0);
      const courtPad = new THREE.Mesh(new THREE.BoxGeometry(66, 0.28, 30).translate(0, 0.14, 0), mats.travertine);
      const courtIn = new THREE.Mesh(new THREE.BoxGeometry(58, 0.32, 24).translate(0, 0.16, 0), mats.awning);
      courtPad.receiveShadow = courtIn.receiveShadow = true;
      regMesh(courtPad, 0, scg); regMesh(courtIn, 0, scg);
      // White court boundary lines + center circle + stepped oak spectator bleachers
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.36, 23).translate(0, 0.18, 0), mats.promenade), 0, scg);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(3.8, 4.2, 24).rotateX(-Math.PI * 0.5).translate(0, 0.35, 0), mats.promenade), 0, scg);
      for (let tier = 0; tier < 4; tier++) {
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(44, 0.55, 1.3).translate(0, 0.5 + tier * 0.55, -16 - tier * 1.25), mats.oak), 0, scg);
      }

      // Productive Stone-Bed Urban Citrus & Olive Orchards flanking Westgate Groves & East Conservatory!
      const orchardZones = [
        { x0: 42, x1: 158, z0: -195, z1: -55, stepX: 28, stepZ: 28 },
        { x0: 36, x1: 140, z0: 145, z1: 205, stepX: 28, stepZ: 28 },
        { x0: 1560, x1: 1695, z0: 42, z1: 118, stepX: 28, stepZ: 26 },
      ];
      const bedSpecs = [];
      orchardZones.forEach((oz) => {
        for (let ox = oz.x0; ox <= oz.x1; ox += oz.stepX) {
          for (let ozp = oz.z0; ozp <= oz.z1; ozp += oz.stepZ) {
            bedSpecs.push([ox, ozp]);
            trees.push({ th: xToTh(ox - 5), z: ozp, h: 0.55, s: 0.95 + rand() * 0.25, col: pick(palTree) });
            trees.push({ th: xToTh(ox + 5), z: ozp, h: 0.55, s: 0.9 + rand() * 0.2, col: pick(palTree) });
            shrubs.push({ th: xToTh(ox), z: ozp + 5, h: 0.55, s: 0.9, col: pick(palFlower) });
          }
        }
      });
      if (bedSpecs.length) {
        const bRim = new THREE.InstancedMesh(new THREE.BoxGeometry(20, 0.58, 16).translate(0, 0.29, 0), mats.travertine, bedSpecs.length);
        const bSoil = new THREE.InstancedMesh(new THREE.BoxGeometry(18.4, 0.62, 14.4).translate(0, 0.32, 0), mats.heroGreen, bedSpecs.length);
        bRim.receiveShadow = bSoil.receiveShadow = true;
        bedSpecs.forEach(([bx, bz], i) => {
          makeRingMatrix(xToTh(bx), bz, 0.14, 1, 1, 1, 0, _m4);
          bRim.setMatrixAt(i, _m4); bSoil.setMatrixAt(i, _m4);
        });
        bRim.instanceMatrix.needsUpdate = bSoil.instanceMatrix.needsUpdate = true;
        regMesh(bRim, 0, innerGrp); regMesh(bSoil, 0, innerGrp);
      }
    }

    // ====================================================================
    // 4. AMALFI-STYLE SCULPTED CLIFF RESIDENCES & CAR-FREE SOUTH HILL VILLAS
    //    Replaces plain cliff boxes with stepped warm-stone Mediterranean
    //    apartments, recessed cedar balconies, pergolas & lush cypress slopes!
    // ====================================================================
    {
      const cliffGeoStone = mergeGeometries([
        boxPart(68, 14, 28, 0, 7, 0),
        boxPart(62, 12, 23, 0, 20, -2),
        boxPart(46, 10, 18, 0, 31, -4),
        // Deep horizontal balcony slabs catching sunlight!
        boxPart(69.5, 0.85, 30, 0, 14.2, 0),
        boxPart(63.5, 0.85, 25, 0, 26.2, -2),
      ]);
      const cliffGeoGlass = mergeGeometries([
        boxPart(68.4, 10.8, 28.4, 0, 7.2, 0),
        boxPart(62.4, 9.5, 23.4, 0, 20.0, -2),
        boxPart(46.4, 8.0, 18.4, 0, 31.0, -4),
      ]);
      const cliffGeoOak = mergeGeometries([
        boxPart(65, 0.45, 25, 0, 14.8, 0),
        boxPart(58, 0.45, 20, 0, 26.8, -2),
        boxPart(42, 0.45, 14, 0, 39.2, -4), // rooftop pergola trellis!
      ]);
      const cliffGeoGreen = mergeGeometries([
        boxPart(58, 0.9, 7, 0, 15.2, 10.5),
        boxPart(44, 0.9, 15, 0, 36.6, -4),
      ]);

      const cliffSpecs = [
        // North Cliff Terraces (+28 m shelf, facing South +z into the valley!)
        [355, -280, 0, 1.0, 1.0], [442, -280, 0, 1.05, 1.15],
        [635, -280, 0, 1.12, 1.2], [735, -280, 0, 1.08, 1.05],
        [950, -280, 0, 1.02, 1.1], [1035, -280, 0, 0.98, 0.95],
        [1215, -280, 0, 1.06, 1.18], [1310, -280, 0, 1.04, 1.0],
        // Extra West & East Cliff Terraces (filling the outer flanks all the way to ±22 deg!)
        [120, -280, 0, 1.05, 1.0], [215, -280, 0, 1.02, 0.92],
        [1465, -280, 0, 1.06, 1.08], [1565, -280, 0, 1.08, 1.02], [1660, -280, 0, 1.0, 0.95],
        // Car-Free South Hillside Garden Villas (+28 m shelf, facing North -z -> yaw = Math.PI!)
        [125, 280, Math.PI, 1.02, 0.92], [220, 280, Math.PI, 1.0, 0.98],
        [318, 280, Math.PI, 0.98, 0.90], [402, 280, Math.PI, 1.05, 1.04], [492, 280, Math.PI, 1.04, 0.96],
        [648, 280, Math.PI, 0.96, 1.02], [842, 280, Math.PI, 1.04, 1.08], [932, 280, Math.PI, 1.02, 0.94],
        [1030, 280, Math.PI, 0.98, 0.92], [1425, 280, Math.PI, 1.06, 1.04],
        [1525, 280, Math.PI, 1.08, 1.0], [1625, 280, Math.PI, 1.04, 0.95],
      ];
      const cS = new THREE.InstancedMesh(cliffGeoStone, mats.warmStone, cliffSpecs.length);
      const cG = new THREE.InstancedMesh(cliffGeoGlass, mats.curtainGlass, cliffSpecs.length);
      const cO = new THREE.InstancedMesh(cliffGeoOak, mats.oak, cliffSpecs.length);
      const cGr = new THREE.InstancedMesh(cliffGeoGreen, mats.heroGreen, cliffSpecs.length);
      cS.castShadow = cS.receiveShadow = true;
      cliffSpecs.forEach(([cx, cz, yaw, sx, sy], i) => {
        makeRingMatrix(xToTh(cx), cz, 28.0, sx, sy, 1.0, yaw, _m4);
        cS.setMatrixAt(i, _m4); cG.setMatrixAt(i, _m4); cO.setMatrixAt(i, _m4); cGr.setMatrixAt(i, _m4);
        cS.setColorAt(i, tmpColor.setHex(pick(palWall)));
        windows.push({ th: xToTh(cx), z: cz, h: 28 + 16 * sy, sx: 62 * sx, sy: 24 * sy, sz: 26, yaw });
        // Lush hillside cypresses & garden trees framing the +11 m terrace slope right below every cluster!
        const slopeZ = cz > 0 ? 240 : -232;
        if (cz > 0 || (cx < 260 || cx > 1420)) {
          cypresses.push({ th: xToTh(cx - 26), z: slopeZ, h: 11.1, s: 1.15, col: pick(palTree) });
          trees.push({ th: xToTh(cx + 22), z: slopeZ, h: 11.1, s: 1.05, col: pick(palTree) });
        }
      });
      cS.instanceMatrix.needsUpdate = cG.instanceMatrix.needsUpdate = cO.instanceMatrix.needsUpdate = cGr.instanceMatrix.needsUpdate = true;
      if (cS.instanceColor) cS.instanceColor.needsUpdate = true;
      regMesh(cS, 0, innerGrp); regMesh(cG, 0, innerGrp); regMesh(cO, 0, innerGrp); regMesh(cGr, 0, innerGrp);
    }

    // ====================================================================
    // 5. LIVED-IN VEHICLES: 48 PARKED ELECTRIC CITY-CARTS (P1-P5) &
    //    6 DOCKED PERSONAL SKY-FLYERS ON H1-H4 LANDING PADS!
    // ====================================================================
    {
      // Sleek narrow electric city-cart geometry (3.4 m long x 1.55 m wide — matches Sky City's narrow electric carts!)
      const cartBodyGeo = mergeGeometries([
        boxPart(3.3, 0.72, 1.52, 0, 0.56, 0),
        boxPart(2.2, 0.58, 1.38, -0.1, 1.15, 0),
      ]);
      const cartGlassGeo = boxPart(2.26, 0.48, 1.42, -0.1, 1.16, 0);
      const cartWheelGeo = mergeGeometries([
        cylPart(0.28, 0.28, 1.62, 8, -1.0, 0.28, 0, Math.PI * 0.5),
        cylPart(0.28, 0.28, 1.62, 8, 1.0, 0.28, 0, Math.PI * 0.5),
      ]);

      const cartSpots = [];
      // P1 Med-Bay & West Sail Lot (8 parked carts)
      for (let i = 0; i < 8; i++) cartSpots.push([542 + i * 5.2, -190 + (i % 2) * 14, 0.34, Math.PI * 0.5]);
      // P2 Twin-Blade & School Lot (8 parked carts)
      for (let i = 0; i < 8; i++) cartSpots.push([1084 + i * 5.2, -190 + (i % 2) * 14, 0.34, Math.PI * 0.5]);
      // P3 Living-Roof Market Pergola Lot (20 parked carts tucked neatly beneath the 3 green pergola bays!)
      for (let i = 0; i < 20; i++) {
        const bay = Math.floor(i / 7), k = i % 7;
        cartSpots.push([608 + bay * 110 + k * 10.5, 202 + (k % 2) * 11, 0.34, Math.PI * 0.5]);
      }
      // P4 South Belvedere Scenic Overlook (+18 m, 6 parked carts enjoying the view!)
      for (let i = 0; i < 6; i++) cartSpots.push([1222 + i * 11, 251, 18.14, Math.PI * 0.5]);
      // P5 North Cliff Terrace Pull-In Bays (+22 m, 6 parked carts!)
      for (const px of [532, 548, 856, 872, 1118, 1134]) cartSpots.push([px, -256, 22.14, 0]);

      const cartCols = [0xe8dfd0, 0x4b6478, 0x9e5d44, 0x5c7352, 0xc9b492, 0xd4cbc0];
      const cbI = new THREE.InstancedMesh(cartBodyGeo, mats.warmStone, cartSpots.length);
      const cgI = new THREE.InstancedMesh(cartGlassGeo, mats.archGlass, cartSpots.length);
      const cwI = new THREE.InstancedMesh(cartWheelGeo, mats.truss, cartSpots.length);
      cbI.castShadow = true;
      cartSpots.forEach(([cx, cz, ch, yaw], i) => {
        makeRingMatrix(xToTh(cx), cz, ch, 1, 1, 1, yaw, _m4);
        cbI.setMatrixAt(i, _m4); cgI.setMatrixAt(i, _m4); cwI.setMatrixAt(i, _m4);
        cbI.setColorAt(i, tmpColor.setHex(cartCols[i % cartCols.length]));
      });
      cbI.instanceMatrix.needsUpdate = cgI.instanceMatrix.needsUpdate = cwI.instanceMatrix.needsUpdate = true;
      if (cbI.instanceColor) cbI.instanceColor.needsUpdate = true;
      regMesh(cbI, 0, innerGrp); regMesh(cgI, 1, innerGrp); regMesh(cwI, 0, innerGrp);

      // Sleek Docked Personal Sky-Flyers parked right on the H1-H4 Landing Pads!
      if (flyerPads.length) {
        const flBodyGeo = mergeGeometries([
          // Aerodynamic delta-wing personal orbital flyer (11 m long x 8.5 m wingspan!)
          cylPart(0.35, 1.65, 10.5, 8, 0, 1.35, 0, 0, -Math.PI * 0.5),
          boxPart(3.8, 0.34, 8.8, -1.2, 1.2, 0),
          boxPart(2.2, 0.9, 0.25, -4.4, 1.9, -2.6, 0.15),
          boxPart(2.2, 0.9, 0.25, -4.4, 1.9, 2.6, -0.15),
        ]);
        const flCanopyGeo = cleanGeo(new THREE.SphereGeometry(1.35, 10, 8).scale(2.4, 0.72, 0.95).translate(1.2, 1.95, 0));
        const flGlowGeo = cleanGeo(new THREE.TorusGeometry(0.95, 0.22, 6, 14).rotateY(Math.PI * 0.5).translate(-5.1, 1.35, 0));
        const flB = new THREE.InstancedMesh(flBodyGeo, mats.paleSteel, flyerPads.length);
        const flC = new THREE.InstancedMesh(flCanopyGeo, mats.archGlass, flyerPads.length);
        const flG = new THREE.InstancedMesh(flGlowGeo, mats.hubGlow, flyerPads.length);
        flB.castShadow = true;
        flyerPads.forEach((fp, i) => {
          makeRingMatrix(xToTh(fp.x), fp.z, fp.h, 1, 1, 1, fp.yaw, _m4);
          flB.setMatrixAt(i, _m4); flC.setMatrixAt(i, _m4); flG.setMatrixAt(i, _m4);
        });
        flB.instanceMatrix.needsUpdate = flC.instanceMatrix.needsUpdate = flG.instanceMatrix.needsUpdate = true;
        regMesh(flB, 0, innerGrp); regMesh(flC, 1, innerGrp); regMesh(flG, 1, innerGrp);
      }
    }

    // Add 80 extra lively walkers across Westgate Village, Café Piazza, East Garden & South Amphitheater (220 total!)
    const extraZones = [
      [580, 1180, -32, 32],   // Meridian Square kiosks & parterres
      [510, 950, 104, 134],   // South Market Crescent & Café Piazza
      [210, 390, 112, 175],   // Westgate Urban Village alleys
      [1040, 1180, 110, 160], // South Amphitheater Park
    ];
    for (let i = 0; i < 80; i++) {
      const [x0, x1, z0, z1] = extraZones[i % extraZones.length];
      pedestrians.push({
        x0: x0 + rand() * (x1 - x0),
        z0: z0 + rand() * (z1 - z0),
        amp: 16 + rand() * 26,
        ph: rand() * TWO_PI,
        pantCol: pick(mCtx.palPants),
        topCol: pick(mCtx.palTops),
      });
    }
  }
