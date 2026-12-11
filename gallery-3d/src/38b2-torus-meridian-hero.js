  // ======================================================================
  // Stanford Torus — Meridian Core Bespoke Hero Architecture (Module B2)
  //
  // Every single landmark has its OWN sculpted architectural language using real
  // 3D depth (vertical fins, diagrid exoskeletons, fluted colonnades, curved
  // arches, terraced pergolas, deep recessed loggias) — ZERO generic wallpaper boxes!
  // Reuses ONLY existing ctx.mats.* (adds 0 new shader programs).
  // ======================================================================

  function TORUS_BUILD_MERIDIAN_HERO(mCtx) {
    const {
      TWO_PI, innerGrp, regMesh, rand,
      xToTh, posAt, placeGroup, sampleCatmull, pushRibbonFromSamples,
      cleanGeo, boxPart, cylPart, mats,
      trees, greenRoofs, windows, lamps, pick,
      palTree, palAwning, awnings, cafeSets, shadeCanopies, flyerPads,
    } = mCtx;

    // Shared detailed Flyer Landing Pad (H1-H4) with beacon masts & bronze apron
    function addFlyerPad(parent, x, y, z, radius = 14, worldX = 0, worldZ = 0, worldH = 0, padYaw = 0) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.10, 1.6, 24).translate(x, y, z), mats.travertine);
      const apron = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.16, 24).translate(x, y + 0.85, z), mats.road);
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.70, radius * 0.82, 28).rotateX(-Math.PI * 0.5).translate(x, y + 0.98, z), mats.hubGlow);
      const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.14, 0.08, radius * 0.76).translate(x - radius * 0.26, y + 0.99, z), mats.lampGlow);
      const hBar2 = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.14, 0.08, radius * 0.76).translate(x + radius * 0.26, y + 0.99, z), mats.lampGlow);
      const hCross = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.54, 0.08, radius * 0.14).translate(x, y + 0.99, z), mats.lampGlow);
      pad.castShadow = pad.receiveShadow = true;
      regMesh(pad, 0, parent); regMesh(apron, 0, parent); regMesh(ring, 1, parent);
      regMesh(hBar1, 0, parent); regMesh(hBar2, 0, parent); regMesh(hCross, 0, parent);
      // 4 perimeter approach-light stanchions
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TWO_PI + Math.PI * 0.25;
        const bx = x + Math.cos(a) * (radius * 0.94), bz = z + Math.sin(a) * (radius * 0.94);
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 5).translate(bx, y + 1.5, bz), mats.bronze), 0, parent);
        regMesh(new THREE.Mesh(new THREE.SphereGeometry(0.24, 5, 4).translate(bx, y + 2.3, bz), mats.lampGlow), 0, parent);
      }
      if (worldX) flyerPads.push({ x: worldX, z: worldZ, h: worldH + 1.1, yaw: padYaw });
    }

    // ====================================================================
    // 1. GRAND CIVIC COUNCIL & OBSERVATORY ROTUNDA (x = 748, z = -184)
    //    Classical-Futurist fluted travertine colonnade + terraced sunset steps
    //    + tiered glass-and-bronze oculus dome (ZERO blue-striped boxes!)
    // ====================================================================
    {
      const cg = placeGroup(748, -184, 0.18, -0.18);
      // Sweeping semicircular travertine amphitheater steps cascading toward North Civic Blvd
      for (let st = 0; st < 5; st++) {
        const r = 64 - st * 2.4;
        const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1.0, 0.65, 32, 1, false, -1.15, 2.3).translate(0, 0.32 + st * 0.62, 14), mats.travertine);
        step.receiveShadow = true; regMesh(step, 0, cg);
      }
      // Sculpted Travertine Podium Drum + Deep Shadowed Bronze Loggia Core
      const podDrum = new THREE.Mesh(new THREE.CylinderGeometry(48, 50, 18, 32).translate(0, 12.2, 6), mats.travertine);
      const loggia = new THREE.Mesh(new THREE.CylinderGeometry(44.5, 44.5, 14, 32).translate(0, 12.5, 6), mats.shopfront);
      podDrum.castShadow = podDrum.receiveShadow = true;
      regMesh(podDrum, 0, cg); regMesh(loggia, 0, cg);

      // 28 Fluted Monumental Travertine Colonnade Columns wrapping the curved civic rotunda!
      const colParts = [];
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * TWO_PI;
        const px = Math.cos(a) * 48.2, pz = 6 + Math.sin(a) * 48.2;
        colParts.push(cylPart(0.85, 1.05, 17.5, 8, px, 12.2, pz));
        colParts.push(boxPart(2.4, 0.9, 2.4, px, 21.1, pz));
      }
      const colsM = new THREE.Mesh(mergeGeometries(colParts), mats.travertine);
      colsM.castShadow = colsM.receiveShadow = true; regMesh(colsM, 0, cg);

      // Upper Recessed Council Drum + Cedar Louver Crown + Tiered Glass & Bronze Observatory Dome (64 m apex!)
      const entab = new THREE.Mesh(new THREE.CylinderGeometry(50.5, 49.5, 2.6, 32).translate(0, 22.4, 6), mats.travertine);
      const gardenRing = new THREE.Mesh(new THREE.CylinderGeometry(47, 47, 1.2, 32).translate(0, 24.2, 6), mats.heroGreen);
      const drum2 = new THREE.Mesh(new THREE.CylinderGeometry(35, 37, 17, 28).translate(0, 32.5, 6), mats.travertine);
      const drum2Gls = new THREE.Mesh(new THREE.CylinderGeometry(35.8, 37.6, 13.5, 28).translate(0, 32.5, 6), mats.archGlass);
      const domeGlass = new THREE.Mesh(new THREE.SphereGeometry(34, 28, 14, 0, TWO_PI, 0, Math.PI * 0.46).scale(1, 0.72, 1).translate(0, 41, 6), mats.glassVault);
      const oculus = new THREE.Mesh(new THREE.TorusGeometry(9.5, 1.1, 8, 24).rotateX(Math.PI * 0.5).translate(0, 64.2, 6), mats.bronze);
      const oculusGlow = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.35, 6, 24).rotateX(Math.PI * 0.5).translate(0, 63.6, 6), mats.lampGlow);
      entab.castShadow = drum2.castShadow = true;
      regMesh(entab, 0, cg); regMesh(gardenRing, 0, cg); regMesh(drum2, 0, cg);
      regMesh(drum2Gls, 1, cg); regMesh(domeGlass, 1, cg); regMesh(oculus, 0, cg); regMesh(oculusGlow, 0, cg);

      // 12 Sculpted Bronze Dome Ribs + Flanking Curved Terraced Wing Pavilions
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TWO_PI;
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(34.2, 0.55, 6, 20, Math.PI * 0.46).scale(1, 0.72, 1).rotateY(a).translate(0, 41, 6), mats.bronze), 0, cg);
      }
      for (const sgn of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(36, 22, 24).rotateY(sgn * -0.28).translate(sgn * 62, 11, -4), mats.travertine);
        const wShop = new THREE.Mesh(new THREE.BoxGeometry(36.6, 7.5, 24.6).rotateY(sgn * -0.28).translate(sgn * 62, 4.2, -4), mats.shopfront);
        const wOak = new THREE.Mesh(new THREE.BoxGeometry(38, 1.4, 26).rotateY(sgn * -0.28).translate(sgn * 62, 22.6, -4), mats.oak);
        const wGrn = new THREE.Mesh(new THREE.BoxGeometry(34, 1.1, 22).rotateY(sgn * -0.28).translate(sgn * 62, 23.6, -4), mats.heroGreen);
        wing.castShadow = wing.receiveShadow = true;
        regMesh(wing, 0, cg); regMesh(wShop, 0, cg); regMesh(wOak, 0, cg); regMesh(wGrn, 0, cg);
      }
    }

    // ====================================================================
    // 2. WEST SAIL & MED-BAY TOWER (185 m at x = 449, z = -182)
    //    Bronze Diagrid Exoskeleton Sail + Deep Terraced Sky-Gardens +
    //    Glass Emergency Med-Bay Podium + H1 Flyer Pad (+85 m)
    // ====================================================================
    {
      const ws = placeGroup(449, -182, 0.16, -0.21);
      // Warm sculpted travertine & glass Med-Bay clinical arrival podium (0..18 m)
      const pod = new THREE.Mesh(new THREE.BoxGeometry(92, 16, 52).translate(0, 8, 0), mats.travertine);
      const podFront = new THREE.Mesh(new THREE.BoxGeometry(92.6, 9.5, 52.6).translate(0, 5.2, 0), mats.shopfront);
      const podCanopy = new THREE.Mesh(new THREE.BoxGeometry(38, 1.1, 14).translate(0, 6.8, 30), mats.bronze);
      const podRoofG = new THREE.Mesh(new THREE.BoxGeometry(86, 1.3, 46).translate(0, 16.6, 0), mats.heroGreen);
      pod.castShadow = pod.receiveShadow = true;
      regMesh(pod, 0, ws); regMesh(podFront, 0, ws); regMesh(podCanopy, 0, ws); regMesh(podRoofG, 0, ws);

      // Tapered Sculpted Sail Core with 10 REAL Deep Overhanging Cedar-Soffit Sky-Terraces & External Bronze Rib Fins!
      const finParts = [], slabParts = [], glassParts = [];
      const nFloors = 10, baseY = 16, topY = 184;
      for (let i = 0; i < nFloors; i++) {
        const u0 = i / nFloors, u1 = (i + 1) / nFloors;
        const y0 = baseY + u0 * (topY - baseY), y1 = baseY + u1 * (topY - baseY), ym = (y0 + y1) * 0.5, th = y1 - y0;
        const rx = 44 * (1 - u0 * 0.58), rz = 26 * (1 - u0 * 0.54);
        // Recessed glazed structural core
        glassParts.push(cleanGeo(new THREE.CylinderGeometry(rx * 0.84, rx * 0.90, th - 1.2, 20).scale(1, 1, rz / rx).translate(0, ym, 0)));
        // Deep sculpted overhanging travertine slab + bronze rim every 16.8 m (real shadows!)
        slabParts.push(cleanGeo(new THREE.CylinderGeometry(rx * 1.04, rx * 0.98, 2.1, 20).scale(1, 1, rz / rx).translate(0, y1, 0)));
        // 16 Vertical Bronze Exoskeleton Fins wrapping the perimeter (kills flat wallpaper look!)
        for (let f = 0; f < 16; f++) {
          const a = (f / 16) * TWO_PI + (i % 2) * (Math.PI / 16);
          const fx = Math.cos(a) * (rx * 0.94), fz = Math.sin(a) * (rz * 0.94);
          finParts.push(boxPart(0.9, th, 2.2, fx, ym, fz, -a));
        }
        // Sky-garden terrace greenery on alternating setback notches
        if (i % 2 === 1 && i < nFloors - 1) {
          regMesh(new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.96, rx * 0.96, 1.1, 18).scale(1, 1, rz / rx).translate(0, y1 + 1.2, 0), mats.heroGreen), 0, ws);
        }
      }
      const wsCore = new THREE.Mesh(mergeGeometries(glassParts), mats.curtainGlass);
      const wsSlabs = new THREE.Mesh(mergeGeometries(slabParts), mats.travertine);
      const wsFins = new THREE.Mesh(mergeGeometries(finParts), mats.bronze);
      wsSlabs.castShadow = wsSlabs.receiveShadow = wsFins.castShadow = true;
      regMesh(wsCore, 0, ws); regMesh(wsSlabs, 0, ws); regMesh(wsFins, 0, ws);

      // Sculpted Bronze Crown Fin & Beacon
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 16, 12, 14).scale(1.3, 1, 0.6).translate(0, 190, 0), mats.bronze), 0, ws);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6).translate(0, 197, 0), mats.beaconRed), 0, ws);

      // Cantilevered H1 Med-Bay Emergency Flyer Landing Pad (+85 m) + Glass Transfer Tube
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(14, 3.2, 32).translate(16, 83.5, 22), mats.bronze), 0, ws);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(7, 4.2, 20).translate(16, 87.2, 16), mats.archGlass), 1, ws);
      addFlyerPad(ws, 16, 85.4, 38, 15, 449 + 16 * Math.cos(0.21) + 38 * Math.sin(0.21), -182 + 38 * Math.cos(0.21) - 16 * Math.sin(0.21), 85.4, -0.21);
      windows.push({ th: xToTh(449), z: -182, h: 95, sx: 64, sy: 145, sz: 40, yaw: -0.21 });
    }

    // ====================================================================
    // 3. TWIN-BLADE NEEDLE'S EYE TOWER (215 m at x = 975, z = -186)
    //    Sculpted Vertical Travertine & Cedar Louver Blades + Deep Balcony
    //    Slabs + REAL 56 x 66 m Illuminated Fly-Through Portal + H2 Sky-Café!
    // ====================================================================
    {
      const tb = placeGroup(975, -186, 0.16, 0.16);
      // Multi-tier travertine cultural podium with arched colonnade base (0..22 m)
      const pod = new THREE.Mesh(new THREE.BoxGeometry(132, 22, 54).translate(0, 11, 0), mats.travertine);
      const podShop = new THREE.Mesh(new THREE.BoxGeometry(133, 9.2, 55).translate(0, 5.0, 0), mats.shopfront);
      const podGreen = new THREE.Mesh(new THREE.BoxGeometry(126, 1.3, 48).translate(0, 22.6, 0), mats.heroGreen);
      pod.castShadow = pod.receiveShadow = true;
      regMesh(pod, 0, tb); regMesh(podShop, 0, tb); regMesh(podGreen, 0, tb);

      // Left & Right Sculpted Blades (inner faces at ±28 m -> 56 m WIDE CLEAR FLY-THROUGH VOID!)
      const bStone = [], bCedar = [], bGlass = [], bBronze = [];
      for (const sgn of [-1, 1]) {
        const bx = sgn * 45;
        // Recessed glazed tower cores (stepped at 118 m)
        bGlass.push(boxPart(28, 96, 38, bx, 22 + 48, 0));
        bGlass.push(boxPart(23, 97, 32, bx * 0.96, 118 + 48.5, 0));
        // Solid structural travertine corner spine piers framing the blades!
        for (const cx of [-14.5, 14.5]) {
          for (const cz of [-19.5, 19.5]) {
            bStone.push(boxPart(4.2, 194, 4.2, bx + cx * 0.95, 22 + 97, cz * 0.92));
          }
        }
        // Deep overhanging travertine balcony floor slabs + warm cedar soffits every 16 m!
        for (let fy = 36; fy <= 212; fy += 16) {
          const isHi = fy > 118;
          const bw = isHi ? 30 : 35, bd = isHi ? 38 : 44, ox = isHi ? bx * 0.96 : bx;
          bStone.push(boxPart(bw, 1.6, bd, ox, fy, 0));
          bCedar.push(boxPart(bw - 1.5, 0.55, bd - 1.5, ox, fy - 0.95, 0));
        }
        // Sculpted vertical travertine louver fins along both south & north faces (real architectural rhythm!)
        for (let lx = -10; lx <= 10; lx += 5) {
          for (const fz of [-20.5, 20.5]) {
            bStone.push(boxPart(0.85, 188, 2.2, bx + lx, 22 + 94, fz));
          }
        }
        // Sculpted Bronze Crown Pergola Lantern
        bBronze.push(boxPart(26, 5.5, 34, bx * 0.96, 217, 0));
        // Subtle warm vertical portal edge strip lining the 56 x 66 m Needle's Eye void
        regMesh(new THREE.Mesh(new THREE.BoxGeometry(0.55, 66, 1.6).translate(sgn * 28.2, 130, 0), mats.lampGlow), 0, tb);
      }
      const tbS = new THREE.Mesh(mergeGeometries(bStone), mats.travertine);
      const tbC = new THREE.Mesh(mergeGeometries(bCedar), mats.oak);
      const tbG = new THREE.Mesh(mergeGeometries(bGlass), mats.curtainGlass);
      const tbB = new THREE.Mesh(mergeGeometries(bBronze), mats.bronze);
      tbS.castShadow = tbS.receiveShadow = true;
      regMesh(tbS, 0, tb); regMesh(tbC, 0, tb); regMesh(tbG, 0, tb); regMesh(tbB, 0, tb);

      // Lower Garden Sky-Bridge (+95 m) & Upper Garden Sky-Bridge (+165 m) with sculpted under-arches & lush garden decks!
      for (const bh of [95, 165]) {
        const br = new THREE.Mesh(new THREE.BoxGeometry(64, 4.4, 34).translate(0, bh, 0), mats.travertine);
        const brG = new THREE.Mesh(new THREE.BoxGeometry(58, 1.4, 28).translate(0, bh + 2.7, 0), mats.heroGreen);
        const brArch = new THREE.Mesh(new THREE.TorusGeometry(28, 1.4, 6, 24, Math.PI).scale(1, 0.28, 1).translate(0, bh - 7.8, 15), mats.bronze);
        const brArch2 = new THREE.Mesh(new THREE.TorusGeometry(28, 1.4, 6, 24, Math.PI).scale(1, 0.28, 1).translate(0, bh - 7.8, -15), mats.bronze);
        br.castShadow = br.receiveShadow = true;
        regMesh(br, 0, tb); regMesh(brG, 0, tb); regMesh(brArch, 0, tb); regMesh(brArch2, 0, tb);
        for (const ez of [-17.1, 17.1]) {
          regMesh(new THREE.Mesh(new THREE.BoxGeometry(56, 0.42, 0.45).translate(0, bh - 1.6, ez), mats.lampGlow), 0, tb);
        }
        for (const tx of [-18, 0, 18]) {
          trees.push({ th: xToTh(975 + tx), z: -186, h: bh + 2.9, s: 1.05, col: pick(palTree) });
        }
      }

      // Cantilevered H2 Sky-Café Pavilion & Flyer Deck (+110 m) jutting South toward Meridian Square!
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(22, 3.0, 30).translate(-45, 108.5, 28), mats.bronze), 0, tb);
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10, 5.2, 16).translate(-45, 113.5, 22), mats.archGlass), 1, tb);
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(11, 10.5, 0.8, 16).translate(-45, 116.5, 22), mats.oak), 0, tb);
      addFlyerPad(tb, -45, 110, 42, 14.5, 975 - 45 * Math.cos(0.16) - 42 * Math.sin(0.16), -186 + 42 * Math.cos(0.16) - 45 * Math.sin(0.16), 110, 0.16);
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6).translate(43, 221, 0), mats.beaconRed), 0, tb);
      windows.push({ th: xToTh(975), z: -186, h: 64, sx: 118, sy: 68, sz: 44, yaw: 0.16 });
    }

    // ====================================================================
    // 4. SOUTH WATERFALL BOTANICAL SPIRE (165 m at x = 745, z = +268)
    //    Stepped Warm-Stone & Cedar Hanging-Garden Ziggurat + Spiral Trees
    //    + Cascading Waterfall Grotto + Solid +125 m Hanging Sky-Garden Ribbon
    // ====================================================================
    {
      const sw = placeGroup(745, 268, 28.0, 0);
      // Solid travertine cliff foundation pedestal anchoring down into the +11 m terrace + grotto pool!
      const found = new THREE.Mesh(new THREE.CylinderGeometry(35, 38, 18.8, 20).translate(0, -9.2, 0), mats.travertine);
      const grottoPool = new THREE.Mesh(new THREE.CylinderGeometry(18, 19, 1.4, 20).translate(0, -16.8, -32), mats.water);
      const grottoRim = new THREE.Mesh(new THREE.TorusGeometry(18.5, 1.1, 6, 24).rotateX(Math.PI * 0.5).translate(0, -16.2, -32), mats.travertine);
      found.castShadow = found.receiveShadow = true;
      regMesh(found, 0, sw); regMesh(grottoPool, 1, sw); regMesh(grottoRim, 0, sw);

      // 6 Stepped Warm-Stone & Cedar Garden Ziggurat Tiers with vertical timber trellises & spiraling trees!
      const spireTiers = [
        [0, 26, 34], [26, 50, 28.5], [50, 74, 23], [74, 96, 18], [96, 118, 13.5], [118, 138, 9],
      ];
      const trelParts = [];
      spireTiers.forEach(([y0, y1, rad], ti) => {
        const th = y1 - y0, ym = (y0 + y1) * 0.5;
        const core = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.86, rad * 0.94, th, 16).translate(0, ym, 0), mats.travertine);
        const gls = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.82, rad * 0.88, th * 0.78, 16).translate(0, ym, 0), mats.shopfront);
        const terr = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.12, rad * 1.06, 1.8, 18).translate(0, y1, 0), mats.oak);
        const lush = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.04, rad * 1.04, 1.5, 18).translate(0, y1 + 1.35, 0), mats.heroGreen);
        core.castShadow = core.receiveShadow = true;
        regMesh(core, 0, sw); regMesh(gls, 0, sw); regMesh(terr, 0, sw); regMesh(lush, 0, sw);
        // Vertical cedar pergola ribs around each garden tier
        const nRibs = Math.max(8, Math.floor(rad * 0.55));
        for (let k = 0; k < nRibs; k++) {
          const a = (k / nRibs) * TWO_PI + ti * 0.25;
          trelParts.push(boxPart(0.85, th, 1.8, Math.cos(a) * rad * 0.96, ym, Math.sin(a) * rad * 0.96, -a));
        }
        // Spiral canopy trees growing on every single setback garden ring!
        const nTrees = Math.max(3, 8 - ti);
        for (let k = 0; k < nTrees; k++) {
          const a = (k / nTrees) * TWO_PI + ti * 0.6;
          trees.push({
            th: xToTh(745 + Math.cos(a) * (rad * 0.95)),
            z: 268 + Math.sin(a) * (rad * 0.95),
            h: 28 + y1 + 1.5, s: 0.72 + (ti < 2 ? 0.2 : 0), col: pick(palTree),
          });
        }
      });
      const trMesh = new THREE.Mesh(mergeGeometries(trelParts), mats.oak);
      trMesh.castShadow = true; regMesh(trMesh, 0, sw);
      // Botanical glass crown conservatory atop the Waterfall Spire!
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(8.5, 14, 10, 0, TWO_PI, 0, Math.PI * 0.55).translate(0, 139, 0), mats.glassVault), 1, sw);

      // Multi-Tier Shimmering Waterfall Cascade pouring down the North face into the grotto pool!
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(7.2, 138, 1.8).translate(0, 52, -26.5), mats.water), 1, sw);
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(7.6, 138, 0.45).translate(0, 52, -27.5), mats.stationGlow), 1, sw);

      // Solid 3D Hanging Botanical Sky-Garden Ribbon (+125 m) sweeping cleanly from Waterfall Spire -> Twin-Blade Tower!
      const ribSamples = sampleCatmull([
        [745, 250, 128], [815, 115, 120], [895, -35, 118], [965, -162, 126],
      ], 16, false);
      const ribTop = [], ribGreen = [], ribSoffit = [];
      pushRibbonFromSamples(ribSamples, 5.4, ribTop, 14, 0.0, false);
      pushRibbonFromSamples(ribSamples, 3.8, ribGreen, 14, 0.25, false);
      {
        const n = ribSamples.length, vTmp = new THREE.Vector3(), verts = [], uvs = [], idx = [];
        for (let i = 0; i < n; i++) {
          const prev = ribSamples[Math.max(0, i - 1)], curr = ribSamples[i], next = ribSamples[Math.min(n - 1, i + 1)];
          const tx = next[0] - prev[0], tz = next[1] - prev[1], tLen = Math.hypot(tx, tz) || 1;
          const nx = -tz / tLen, nz = tx / tLen;
          const w = 5.6, hTop = curr[2], hBot = curr[2] - 2.8;
          posAt(xToTh(curr[0] - nx * w), curr[1] - nz * w, hTop, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
          posAt(xToTh(curr[0] + nx * w), curr[1] + nz * w, hTop, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
          posAt(xToTh(curr[0] + nx * (w * 0.70)), curr[1] + nz * (w * 0.70), hBot, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
          posAt(xToTh(curr[0] - nx * (w * 0.70)), curr[1] - nz * (w * 0.70), hBot, vTmp); verts.push(vTmp.x, vTmp.y, vTmp.z);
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
      for (let i = 4; i < ribSamples.length - 4; i += 6) {
        const [rx, rz, rh] = ribSamples[i];
        trees.push({ th: xToTh(rx), z: rz, h: rh + 0.1, s: 0.62, col: pick(palTree) });
      }
    }

    // ====================================================================
    // 5. EAST AERIAL GATE SPIRES (195 m & 225 m at x = 1335) + +140 m ARCH
    //    Cathedral-Ribbed Bronze & Travertine Observation Spires (distinct
    //    from West Sail & Twin-Blade!) framing Spoke 1's 380 m Glass Spire!
    // ====================================================================
    {
      const eg = placeGroup(1335, 0, 0.16, 0);
      const buildCathedralSpire = (zOff, totalH, rBot, rTop) => {
        const stoneP = [], bronzeP = [], glassP = [];
        // Sculpted travertine podium collar with warm retail/gallery arcade
        stoneP.push(cleanGeo(new THREE.CylinderGeometry(rBot * 1.12, rBot * 1.22, 14, 16).scale(1.18, 1, 0.84).translate(0, 7, zOff)));
        // Tapered glass inner tower
        glassP.push(cleanGeo(new THREE.CylinderGeometry(rTop, rBot, totalH - 14, 18).scale(1.18, 1, 0.84).translate(0, 14 + (totalH - 14) * 0.5, zOff)));
        // 12 Full-Height Tapered Bronze Cathedral Buttress Ribs hugging the conical glass spire seamlessly!
        const ribH = totalH - 14;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * TWO_PI;
          const p0 = new THREE.Vector3(Math.cos(a) * rBot * 1.18, 13, zOff + Math.sin(a) * rBot * 0.84);
          const p1 = new THREE.Vector3(Math.cos(a) * rTop * 1.18, totalH, zOff + Math.sin(a) * rTop * 0.84);
          const dir = p1.clone().sub(p0), len = dir.length();
          const mid = p0.clone().add(p1).multiplyScalar(0.5);
          const qRib = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          const gRib = new THREE.BoxGeometry(1.15, len, 2.4);
          gRib.applyQuaternion(qRib); gRib.translate(mid.x, mid.y, mid.z);
          bronzeP.push(cleanGeo(gRib));
        }
        // Sculpted Travertine Sky-Gallery Collar Rings every 36 m (gives dramatic rhythmic scale!)
        for (let gy = 36; gy < totalH - 18; gy += 36) {
          const u = gy / totalH, rr = rBot + (rTop - rBot) * u;
          stoneP.push(cleanGeo(new THREE.CylinderGeometry(rr * 1.12, rr * 1.08, 3.2, 18).scale(1.18, 1, 0.84).translate(0, gy, zOff)));
          regMesh(new THREE.Mesh(new THREE.TorusGeometry(rr * 1.04, 0.35, 6, 24).rotateX(Math.PI * 0.5).scale(1.18, 1, 0.84).translate(0, gy - 1.7, zOff), mats.lampGlow), 0, eg);
        }
        // Sculpted Lantern Crown + Beacon
        bronzeP.push(cleanGeo(new THREE.CylinderGeometry(rTop * 0.45, rTop * 1.08, 14, 14).scale(1.18, 1, 0.84).translate(0, totalH + 5, zOff)));
        const sm = new THREE.Mesh(mergeGeometries(stoneP), mats.travertine);
        const bm = new THREE.Mesh(mergeGeometries(bronzeP), mats.bronze);
        const gm = new THREE.Mesh(mergeGeometries(glassP), mats.curtainGlass);
        sm.castShadow = sm.receiveShadow = bm.castShadow = true;
        regMesh(sm, 0, eg); regMesh(bm, 0, eg); regMesh(gm, 0, eg);
        regMesh(new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6).translate(0, totalH + 14, zOff), mats.beaconRed), 0, eg);
      };
      buildCathedralSpire(-88, 195, 24, 9.5);
      buildCathedralSpire(88, 225, 28, 9.0);

      // Soaring +140 m Double-Ribbed Bronze & Travertine Aerial Sky-Arch with Glass Sky-Gallery + H4 Pad!
      const gateArch = new THREE.Mesh(new THREE.TorusGeometry(88, 4.2, 10, 40, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.36, 1).translate(0, 114, 0), mats.travertine);
      const gateRib1 = new THREE.Mesh(new THREE.TorusGeometry(88, 1.4, 8, 40, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.39, 1).translate(-4.6, 117.5, 0), mats.bronze);
      const gateRib2 = new THREE.Mesh(new THREE.TorusGeometry(88, 1.4, 8, 40, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.39, 1).translate(4.6, 117.5, 0), mats.bronze);
      const gateGlass = new THREE.Mesh(new THREE.TorusGeometry(88, 2.8, 8, 36, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.38, 1).translate(0, 116.5, 0), mats.archGlass);
      const gateGlow = new THREE.Mesh(new THREE.TorusGeometry(87.2, 0.5, 6, 40, Math.PI).rotateY(Math.PI * 0.5).scale(1, 0.35, 1).translate(0, 111.0, 0), mats.lampGlow);
      gateArch.castShadow = true;
      regMesh(gateArch, 0, eg); regMesh(gateRib1, 0, eg); regMesh(gateRib2, 0, eg); regMesh(gateGlass, 1, eg); regMesh(gateGlow, 0, eg);
      addFlyerPad(eg, 0, 148.5, 0, 15.5, 1335, 0, 148.5, 0);
      windows.push({ th: xToTh(1335), z: -88, h: 95, sx: 46, sy: 165, sz: 36, yaw: 0 });
      windows.push({ th: xToTh(1335), z: 88, h: 110, sx: 54, sy: 190, sz: 42, yaw: 0 });
    }

    // ====================================================================
    // 6. SUSPENDED MERIDIAN SKY-OCULUS HALO DOCK (+215 m right above Water Pavilion!)
    //    140 m Bronze & Travertine Tensile Ring, 85 m CLEAR Dive Bore, 16 Radial
    //    Truss Ribs, Suspended Garden Rim & 4 Detailed Radial H3 Flyer Docks!
    // ====================================================================
    {
      const hg = placeGroup(864, 0, 215, 0);
      const ringBody = new THREE.Mesh(new THREE.TorusGeometry(56, 7.6, 12, 56).rotateX(Math.PI * 0.5).scale(1, 0.52, 1), mats.travertine);
      const ringBronze = new THREE.Mesh(new THREE.TorusGeometry(63.8, 1.5, 8, 56).rotateX(Math.PI * 0.5), mats.bronze);
      const ringInner = new THREE.Mesh(new THREE.TorusGeometry(48.2, 1.3, 8, 56).rotateX(Math.PI * 0.5), mats.bronze);
      const ringGarden = new THREE.Mesh(new THREE.TorusGeometry(56, 3.8, 8, 48).rotateX(Math.PI * 0.5).scale(1, 0.25, 1).translate(0, 3.8, 0), mats.heroGreen);
      const ringGlass = new THREE.Mesh(new THREE.TorusGeometry(56, 5.6, 10, 56).rotateX(Math.PI * 0.5).scale(1, 0.80, 1), mats.archGlass);
      const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(49.0, 0.52, 6, 56).rotateX(Math.PI * 0.5).translate(0, -2.8, 0), mats.hubGlow);
      ringBody.castShadow = true;
      regMesh(ringBody, 0, hg); regMesh(ringBronze, 0, hg); regMesh(ringInner, 0, hg);
      regMesh(ringGarden, 0, hg); regMesh(ringGlass, 1, hg); regMesh(ringGlow, 1, hg);

      // 16 Radial Structural Bronze Truss Ribs wrapping the Halo Ring
      const hRibs = [];
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TWO_PI;
        hRibs.push(boxPart(16.5, 4.6, 1.4, Math.cos(a) * 56, 0, Math.sin(a) * 56, -a));
      }
      regMesh(new THREE.Mesh(mergeGeometries(hRibs), mats.bronze), 0, hg);

      // 4 Radial Cantilevered H3 Public Flyer Docks + Glass Waiting Lounges
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TWO_PI + Math.PI * 0.25;
        const px = Math.cos(a) * 77, pz = Math.sin(a) * 77;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(22, 2.4, 8.5).rotateY(-a).translate(Math.cos(a) * 66, -0.4, Math.sin(a) * 66), mats.bronze);
        const lounge = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 6.5).rotateY(-a).translate(Math.cos(a) * 63, 2.8, Math.sin(a) * 63), mats.archGlass);
        regMesh(arm, 0, hg); regMesh(lounge, 1, hg);
        addFlyerPad(hg, px, 0.2, pz, 13.8, 864 + px, pz, 215.2, a);
      }

      // 8 Razor-Thin Structural Tension Cables anchoring cleanly up into the 380 m glass vault ribs!
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TWO_PI;
        const p0 = new THREE.Vector3(Math.cos(a) * 61, 2.6, Math.sin(a) * 61);
        const p1 = new THREE.Vector3(Math.cos(a) * 112, 152, Math.sin(a) * 112);
        const dir = p1.clone().sub(p0), len = dir.length();
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, len, 5), mats.paleSteel);
        cable.position.copy(p0).add(p1).multiplyScalar(0.5);
        cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        regMesh(cable, 0, hg);
      }
    }

    // ====================================================================
    // 7. CURVED SOUTH MARKET CRESCENTS (TRUE ARCHED COLONNADES!) & CAFÉ PIAZZA
    //    Warm honey-travertine stepped market halls, real curved arcade arches,
    //    cedar pergolas, balconies, muted terracotta/olive awnings & warm cafes!
    // ====================================================================
    {
      const marketBays = [
        [520, 128, 0.04, 24], [562, 128, 0.08, 28], [604, 132, 0.14, 22], [646, 138, 0.18, 26], [688, 146, 0.20, 22],
        [802, 162, 0.08, 24], [844, 165, 0.05, 30], [886, 167, 0.03, 25], [928, 168, 0.02, 22],
      ];
      marketBays.forEach(([mx, mz, yaw, h], idx) => {
        const mg = placeGroup(mx, mz, 0.16, yaw);
        // Stepped warm travertine main mass (lower market podium + recessed upper terraced lofts!)
        const pod = new THREE.Mesh(new THREE.BoxGeometry(38, 8.6, 26).translate(0, 4.3, 0), mats.travertine);
        const shop = new THREE.Mesh(new THREE.BoxGeometry(36.2, 6.8, 24.4).translate(0, 3.6, 0), mats.shopfront);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(34, h - 8.6, 21).translate(0, 8.6 + (h - 8.6) * 0.5, 1.5), mats.travertine);
        const uGls = new THREE.Mesh(new THREE.BoxGeometry(34.5, h - 12.5, 21.5).translate(0, 9.2 + (h - 12.5) * 0.5, 1.5), mats.curtainGlass);
        // Sculpted horizontal cedar balcony slabs + timber rooftop pergola trellis!
        const balc1 = new THREE.Mesh(new THREE.BoxGeometry(36.5, 0.9, 24.2).translate(0, 15.2, 0.8), mats.oak);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(36.2, 1.2, 23.2).translate(0, h + 0.6, 1.5), mats.oak);
        const grn = new THREE.Mesh(new THREE.BoxGeometry(32.5, 1.0, 19.5).translate(0, h + 1.5, 1.5), mats.heroGreen);
        const perg = new THREE.Mesh(new THREE.BoxGeometry(24, 0.45, 14).translate(0, h + 4.4, 1.5), mats.oak);
        pod.castShadow = pod.receiveShadow = upper.castShadow = true;
        regMesh(pod, 0, mg); regMesh(shop, 0, mg); regMesh(upper, 0, mg); regMesh(uGls, 0, mg);
        regMesh(balc1, 0, mg); regMesh(roof, 0, mg); regMesh(grn, 0, mg); regMesh(perg, 0, mg);

        // REAL Mediterranean Arched Colonnade Bay fronting the South Market Strip!
        const archParts = [];
        for (let cx = -15; cx <= 15; cx += 7.5) {
          archParts.push(cylPart(0.42, 0.52, 6.4, 8, cx, 3.2, -14.2));
          if (cx < 14) {
            archParts.push(cleanGeo(new THREE.TorusGeometry(3.75, 0.45, 6, 12, Math.PI).translate(cx + 3.75, 5.4, -14.2)));
          }
        }
        archParts.push(boxPart(38, 1.2, 2.8, 0, 8.8, -13.6));
        const arcM = new THREE.Mesh(mergeGeometries(archParts), mats.travertine);
        arcM.castShadow = arcM.receiveShadow = true; regMesh(arcM, 0, mg);

        // Pleated café awnings + outdoor bistro sets & shade canopies right outside the colonnade!
        awnings.push({ th: xToTh(mx - 8), z: mz - 15.4, h: 4.5, yaw: 0, col: palAwning[idx % palAwning.length] });
        awnings.push({ th: xToTh(mx + 8), z: mz - 15.4, h: 4.5, yaw: 0, col: palAwning[(idx + 2) % palAwning.length] });
        cafeSets.push({ th: xToTh(mx - 10), z: mz - 18.2, h: 0.24, yaw: 0.3 });
        cafeSets.push({ th: xToTh(mx), z: mz - 18.6, h: 0.24, yaw: -0.2 });
        cafeSets.push({ th: xToTh(mx + 10), z: mz - 18.2, h: 0.24, yaw: 0.5 });
        windows.push({ th: xToTh(mx), z: mz + 1.5, h: 9.2 + (h - 12.5) * 0.5, sx: 35.0, sy: h - 12.0, sz: 22.0, yaw });
      });

      // Open Circular Café Piazza right at the curve apex (x = 745, z = +150)!
      const cp = placeGroup(745, 150, 0.22, 0);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(26, 27, 0.44, 28).translate(0, 0.22, 0), mats.promenade);
      const fnt = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 7.0, 1.1, 20).translate(0, 0.6, 0), mats.travertine);
      const fw = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.95, 20).translate(0, 0.72, 0), mats.water);
      const fTier = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 1.8, 16).translate(0, 1.4, 0), mats.bronze);
      disc.receiveShadow = true; regMesh(disc, 0, cp); regMesh(fnt, 0, cp); regMesh(fw, 1, cp); regMesh(fTier, 0, cp);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TWO_PI;
        cafeSets.push({ th: xToTh(745 + Math.cos(a) * 15.5), z: 150 + Math.sin(a) * 15.5, h: 0.44, yaw: a });
        shadeCanopies.push({ th: xToTh(745 + Math.cos(a) * 15.5), z: 150 + Math.sin(a) * 15.5, h: 0.44, yaw: a });
      }
    }
  }
