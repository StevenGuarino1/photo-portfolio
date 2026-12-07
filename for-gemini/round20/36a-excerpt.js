// EXCERPT of 36a-wedge-model.js (line numbers = real file). Only these parts are relevant; SEARCH text must come from here.

// ===== lines 511-560: materials (start) =====
        buildWedge._shared = {
          hull: new THREE.MeshStandardMaterial({
            map: hullMap,
            bumpMap: hullBump,
            bumpScale: 0.016,
            roughness: 0.64,
            metalness: 0.14,
            vertexColors: true
          }),
          patchSage: new THREE.MeshStandardMaterial({
            color: 0x728a7c,
            bumpMap: hullBump,
            bumpScale: 0.012,
            roughness: 0.72,
            metalness: 0.18
          }),
          patchOchre: new THREE.MeshStandardMaterial({
            color: 0xc27b3c,
            bumpMap: hullBump,
            bumpScale: 0.012,
            roughness: 0.68,
            metalness: 0.16
          }),
          patchSteel: new THREE.MeshStandardMaterial({
            color: 0xa6a39a,
            bumpMap: hullBump,
            bumpScale: 0.010,
            roughness: 0.46,
            metalness: 0.58
          }),
          heatShield: new THREE.MeshStandardMaterial({
            map: tileMap,
            bumpMap: tileBump,
            bumpScale: 0.020,
            roughness: 0.86,
            metalness: 0.08,
            vertexColors: true
          }),
          shutterTile: new THREE.MeshStandardMaterial({
            map: tileMap,
            bumpMap: tileBump,
            bumpScale: 0.020,
            roughness: 0.85,
            metalness: 0.10
          }),
          darkMetal: new THREE.MeshStandardMaterial({
            color: 0x353330,
            roughness: 0.54,
            metalness: 0.62
          }),

// ===== lines 690-846: material set M, body specs, wing specs, geometry helpers =====
      const M = {
        ...S,
        dashMat: S.dashMat.clone(),
        overheadMat: S.overheadMat.clone(),
        compassMat: S.compassMat.clone(),
        floodBulb: S.floodBulb.clone(),
        engineGlow: S.engineGlow.clone(),
        antennaLight: S.antennaLight.clone(),
        navRed: S.navRed.clone(),
        navGreen: S.navGreen.clone()
      };

      // --- 2. Shared body specs (~6.2 m long, ~2.16 m fuselage, ~8.5 m wingspan) + Canopy Variants ---
      const BODY = {
        rearZ: -2.48,       // aft transom
        bulkZ: 0.44,        // cockpit rear bulkhead
        collarZ: 0.54,      // front edge of cream rear hull collar
        halfW: 1.08,        // slimmer rear hull width = 2.16 m (tapers to 1.94 m at cockpit collar)
        deckH: 1.28,        // rear deck height above cockpit floor
        bellyDrop: 0.26,    // belly depth below cockpit floor
        groundYLocal: -0.82,// pads touch y = -0.82 in bodyGroup -> bodyGroup.y = 0.82 puts pads at y = 0
        boosterX: 1.70,     // under-wing pylon centerline (~40% half-span)
        boosterR: 0.42,     // booster radius
        boosterLen: 4.80,
        pilotX: 0.36,       // +X is port (pilot left when facing +Z)
        passX: -0.36,       // -X is starboard (passenger right)
        seatPanY: 0.45,
        eyeY: 1.20,
        eyeZ: 0.98
      };

      const WING = {
        halfSpan: 4.25,     // 8.50 m total span tip-to-tip
        rootX: 0.82,        // embedded inside hull chine so wing grows cleanly from body
        rootY: 0.34,        // mid-low chine height at root
        leZ0: 0.72,         // projected leading edge Z at centerline
        rootChord: 2.65,    // centerline root chord
        tipChord: 1.10,     // wingtip chord
        sweepRad: 25 * Math.PI / 180,
        dihedralRad: 4 * Math.PI / 180,
        rootThick: 0.34,
        tipThick: 0.12
      };
      const wingSpanMeters = WING.halfSpan * 2;
      const wingAreaM2 = 0.5 * (WING.rootChord + WING.tipChord) * wingSpanMeters;

      const CANOPY_VARIANTS = {
        A: {
          name: 'A',
          noseZ: 3.06,
          roofY: 1.62,
          overheadY: 1.47,
          compassY: 1.24,
          compassZ: 2.18,
          chinDrop: -0.14
        },
        B: {
          name: 'B',
          noseZ: 3.04,
          roofY: 1.60,
          overheadY: 1.46,
          compassY: 1.26,
          compassZ: 2.18,
          chinDrop: -0.13
        },
        C: {
          name: 'C',
          noseZ: 2.98,
          roofY: 1.80,
          overheadY: 1.66,
          compassY: 1.38,
          compassZ: 2.34,
          chinDrop: -0.17
        }
      };
      const V = CANOPY_VARIANTS[variant] || CANOPY_VARIANTS.A;
      const engineBellTipZ = BODY.rearZ - 0.66; // -3.14
      const totalLength = V.noseZ - engineBellTipZ;
      const hullWidth = wingSpanMeters;
      const totalWidthWithBoosters = wingSpanMeters;

      // --- 3. Geometry helpers ---
      const normalizeForMerge = (g, hasVC = false) => {
        const geo = g.index ? g.toNonIndexed() : g.clone();
        if (!geo.attributes.normal) geo.computeVertexNormals();
        if (!geo.attributes.uv) {
          const n = geo.attributes.position.count;
          geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        }
        if (hasVC && !geo.attributes.color) {
          const n = geo.attributes.position.count;
          const arr = new Float32Array(n * 3).fill(1.0);
          geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        }
        for (const key of Object.keys(geo.attributes)) {
          if (key !== 'position' && key !== 'normal' && key !== 'uv' && !(hasVC && key === 'color')) {
            geo.deleteAttribute(key);
          }
        }
        return geo;
      };

      const mergeBucket = (geos, mat, cast = true, receive = true, hasVC = false) => {
        if (!geos.length) return null;
        const norm = geos.map((g) => normalizeForMerge(g, hasVC));
        const merged = mergeGeometries(norm, false);
        norm.forEach((g) => g.dispose());
        geos.forEach((g) => g.dispose());
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        return mesh;
      };

      const placed = (geo, pos, rot, scale) => {
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion().setFromEuler(
          rot ? new THREE.Euler(rot[0], rot[1], rot[2], 'XYZ') : new THREE.Euler()
        );
        m.compose(
          pos ? new THREE.Vector3(pos[0], pos[1], pos[2]) : new THREE.Vector3(),
          q,
          scale ? new THREE.Vector3(scale[0], scale[1], scale[2]) : new THREE.Vector3(1, 1, 1)
        );
        geo.applyMatrix4(m);
        return geo;
      };

      const addStrut = (bucket, a, b, rad = 0.030, segs = 8) => {
        const va = new THREE.Vector3(...a);
        const vb = new THREE.Vector3(...b);
        const dir = vb.clone().sub(va);
        const len = dir.length();
        if (len < 0.001) return;
        const mid = va.clone().add(vb).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        const geo = new THREE.CylinderGeometry(rad, rad, len, segs);
        geo.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
        bucket.push(geo);
      };

      const addQuad = (bucket, a, b, c, d) => {
        const g = new THREE.BufferGeometry();
        const verts = new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]);
        g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2));
        g.computeVertexNormals();
        bucket.push(g);
      };

      const addTri = (bucket, a, b, c) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c]), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0.5, 1]), 2));
        g.computeVertexNormals();
        bucket.push(g);
      };

// ===== lines 985-1040: root group & material buckets =====
      // --- 5. Root group & material buckets ---
      const root = new THREE.Group();
      root.name = `Wedge_${V.name}`;
      const bodyGroup = new THREE.Group();
      bodyGroup.name = 'HullAssembly';
      root.add(bodyGroup);

      const bHull = [buildRearShell(false)];
      const bHeat = [buildRearShell(true)];
      const bDark = [];
      const bMetal = [];
      const bCopper = [];
      const bPatchSage = [];
      const bPatchOchre = [];
      const bPatchSteel = [];
      const bIntWall = [];
      const bIntDark = [];
      const bSeat = [];
      const bHarness = [];
      const bRed = [];
      const bWood = [];
      const bGlass = [];

      // --- 6. Mismatched hand-bolted patch panels & chine rub rails on rear hull ---
      const addPatchPanel = (bucket, x, z, pw, pl, thick = 0.024) => {
        const y = deckYAt(x, z);
        const roll = Math.atan2(deckYAt(x + 0.12, z) - deckYAt(x - 0.12, z), 0.24);
        const pitch = -Math.atan2(deckYAt(x, z + 0.12) - deckYAt(x, z - 0.12), 0.24);
        bucket.push(placed(new THREE.BoxGeometry(pw, thick, pl), [x, y + 0.010, z], [pitch, 0, roll]));
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const bx = x + sx * pw * 0.42;
            const bz = z + sz * pl * 0.42;
            bMetal.push(placed(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 6), [bx, deckYAt(bx, bz) + 0.024, bz], [pitch, 0, roll]));
          }
        }
      };
      addPatchPanel(bPatchSage, -0.58, -0.58, 0.44, 0.72);
      addPatchPanel(bPatchOchre, 0.56, -1.24, 0.42, 0.64);
      addPatchPanel(bPatchSteel, 0.52, -0.18, 0.36, 0.48);
      addPatchPanel(bPatchSage, -0.52, -1.82, 0.38, 0.50);

      // Chine bumper rub-rails along rear hull sides
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const t0 = 0.08 + i * 0.21;
          const p0 = rearProfile(t0);
          const p1 = rearProfile(t0 + 0.19);
          const cx = side * (p0.w + p1.w) * 0.5;
          const cy = ((p0.botY + (p0.topY - p0.botY) * 0.22) + (p1.botY + (p1.topY - p1.botY) * 0.22)) * 0.5;
          const cz = (p0.z + p1.z) * 0.5;
          const segLen = Math.hypot(p1.w - p0.w, p1.z - p0.z);
          const yaw = Math.atan2(side * (p1.w - p0.w), p1.z - p0.z);
          bDark.push(placed(new THREE.BoxGeometry(0.06, 0.07, segLen * 0.94), [cx, cy, cz], [0, yaw, 0]));
        }
      }

// ===== lines 1479-1891: canopy variants, re-entry shutters, dorsal tanks =====
      // --- 8. CANOPY VARIANTS (A = Bubble, B = Faceted Greenhouse, C = Work Cab) ---
      // Rear canopy mounting collar arch (shared structural anchor at z = +0.54)
      {
        const archPts = [];
        const segs = 16;
        const archH = V.name === 'C' ? 1.68 : 1.50;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI;
          const ax = Math.cos(a) * 0.94;
          const ay = 0.04 + Math.pow(Math.sin(a), V.name === 'C' ? 0.55 : 0.75) * (archH - 0.04);
          archPts.push([ax, ay, 0.56]);
        }
        for (let i = 0; i < segs; i++) {
          addStrut(bDark, archPts[i], archPts[i + 1], 0.040, 8);
        }
      }

      if (V.name === 'A') {
        // === VARIANT A: Smooth Rounded Bell 47-Style Bubble (few struts, max visibility) ===
        const zSegs = 18;
        const uSegs = 28;
        const positions = [], uvs = [], indices = [];
        const rings = [];

        const bubblePoint = (t, ang) => {
          // t in [0..1]: 0 = rear collar (z=0.56), 1 = rounded nose tip (z=3.06)
          // ang in [0..2*PI]: 0 = +X sill, PI/2 = top crown, PI = -X sill, 3*PI/2 = chin bottom
          const z = 0.56 + t * (V.noseZ - 0.56);
          const dome = Math.pow(Math.max(0.0001, 1 - Math.pow(t, 2.05)), 0.52);
          const halfW = 0.94 * dome;
          // Crown rises slightly over pilots then curves cleanly down to nose tip
          const crownBoost = Math.sin(t * Math.PI) * 0.14;
          const topY = 0.34 + (1.24 + crownBoost) * dome;
          const botY = 0.34 - (0.50 * Math.pow(Math.max(0.0001, 1 - Math.pow(t, 1.9)), 0.48));
          const c = Math.cos(ang), s = Math.sin(ang);
          const x = Math.sign(c) * Math.pow(Math.abs(c), 0.90) * halfW;
          let y;
          if (s >= 0) {
            y = 0.34 + Math.pow(s, 0.85) * (topY - 0.34);
          } else {
            y = 0.34 - Math.pow(-s, 0.82) * (0.34 - botY);
          }
          // Floor cut: behind z = 1.36, clamp bottom to solid floor level (y = -0.02)
          if (z < 1.36 && y < -0.02) y = -0.02;
          return [x, y, z];
        };

        for (let i = 0; i <= zSegs; i++) {
          const lin = i / zSegs;
          const t = lin < 0.82 ? lin : 0.82 + 0.18 * Math.sin(((lin - 0.82) / 0.18) * Math.PI * 0.5);
          const ring = [];
          for (let j = 0; j <= uSegs; j++) {
            const ang = (j / uSegs) * Math.PI * 2;
            ring.push(bubblePoint(t, ang));
          }
          rings.push(ring);
        }

        const stride = uSegs + 1;
        for (let i = 0; i <= zSegs; i++) {
          for (let j = 0; j <= uSegs; j++) {
            const p = rings[i][j];
            positions.push(p[0], p[1], p[2]);
            uvs.push(j / uSegs, i / zSegs);
          }
        }
        for (let i = 0; i < zSegs; i++) {
          for (let j = 0; j < uSegs; j++) {
            // Skip bottom solid-floor sector behind chin bay (z < 1.36 and lower arc)
            const angMid = ((j + 0.5) / uSegs) * Math.PI * 2;
            const zMid = 0.56 + ((i + 0.5) / zSegs) * (V.noseZ - 0.56);
            if (zMid < 1.34 && angMid > Math.PI * 1.12 && angMid < Math.PI * 1.88) continue;
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            indices.push(a, d, b, b, d, c);
          }
        }
        const bubbleGeo = new THREE.BufferGeometry();
        bubbleGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        bubbleGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        bubbleGeo.setIndex(indices);
        bubbleGeo.computeVertexNormals();
        bGlass.push(bubbleGeo);

        // Minimal slender tubular frame hoops for Bubble:
        // 1. Center dorsal spine bow + chin keel bow
        for (let i = 0; i < zSegs; i++) {
          const t0 = i / zSegs, t1 = (i + 1) / zSegs;
          addStrut(bDark, bubblePoint(t0, Math.PI * 0.5), bubblePoint(t1, Math.PI * 0.5), 0.026, 8);
          if (t0 > 0.30) {
            addStrut(bDark, bubblePoint(t0, Math.PI * 1.5), bubblePoint(t1, Math.PI * 1.5), 0.024, 8);
          }
        }
        // 2. Slim side waist beltline rail & single lightweight mid-cabin hoop
        for (const sideAng of [0, Math.PI]) {
          for (let i = 0; i < zSegs - 1; i++) {
            const t0 = i / zSegs, t1 = (i + 1) / zSegs;
            addStrut(bDark, bubblePoint(t0, sideAng), bubblePoint(t1, sideAng), 0.022, 6);
          }
        }
        // Subtle nose tip bumper ring
        for (let j = 0; j < 12; j++) {
          const a0 = (j / 12) * Math.PI * 2;
          const a1 = ((j + 1) / 12) * Math.PI * 2;
          addStrut(bMetal, bubblePoint(0.95, a0), bubblePoint(0.95, a1), 0.018, 6);
        }
        // Small solid sun-visor roof fairing right at rear collar top (t = 0 .. 0.30)
        bHull.push(placed(new THREE.BoxGeometry(0.92, 0.055, 0.72), [0, 1.55, 0.90], [-0.08, 0, 0]));

      } else if (V.name === 'B') {
        // === VARIANT B: Faceted Multi-Pane Greenhouse (flat panes, bolted mullions) ===
        const r = 0.030;
        // Key 3D wireframe nodes (symmetric L = +X, R = -X)
        const rearTopC = [0, 1.54, 0.56];
        const rearTopL = [0.64, 1.46, 0.56];
        const rearTopR = [-0.64, 1.46, 0.56];
        const rearMidL = [0.94, 0.82, 0.56];
        const rearMidR = [-0.94, 0.82, 0.56];
        const rearBotL = [0.90, 0.04, 0.56];
        const rearBotR = [-0.90, 0.04, 0.56];

        const browC = [0, 1.50, 1.84];
        const browL = [0.60, 1.40, 1.76];
        const browR = [-0.60, 1.40, 1.76];

        const midSillL = [0.90, 0.76, 1.76];
        const midSillR = [-0.90, 0.76, 1.76];
        const midChinL = [0.88, 0.04, 1.54];
        const midChinR = [-0.88, 0.04, 1.54];

        const noseTopC = [0, 0.62, 2.98];
        const noseTopL = [0.62, 0.56, 2.74];
        const noseTopR = [-0.62, 0.56, 2.74];

        const noseBotC = [0, -0.06, 2.86];
        const noseBotL = [0.54, -0.08, 2.56];
        const noseBotR = [-0.54, -0.08, 2.56];
        const keelFront = [0, -0.13, 2.48];
        const keelMid = [0, -0.12, 1.38];

        // Struts
        const struts = [
          // Top roof & eyebrow frame
          [rearTopC, browC], [rearTopL, browL], [rearTopR, browR],
          [browL, browC], [browC, browR],
          // Windscreen mullions (center + A-pillars)
          [browC, noseTopC], [browL, noseTopL], [browR, noseTopR],
          [noseTopL, noseTopC], [noseTopC, noseTopR],
          // Side greenhouse frames
          [rearMidL, midSillL], [rearMidR, midSillR],
          [midSillL, noseTopL], [midSillR, noseTopR],
          [browL, midSillL], [browR, midSillR],
          [rearTopL, rearMidL], [rearTopR, rearMidR],
          [midSillL, midChinL], [midSillR, midChinR],
          // Lower nose & chin window frame
          [noseTopC, noseBotC], [noseTopL, noseBotL], [noseTopR, noseBotR],
          [noseBotL, noseBotC], [noseBotC, noseBotR],
          [midChinL, noseBotL], [midChinR, noseBotR],
          [midChinL, keelMid], [midChinR, keelMid],
          [noseBotL, keelFront], [noseBotR, keelFront],
          [keelMid, keelFront], [keelFront, noseBotC],
          [midSillL, noseBotL], [midSillR, noseBotR]
        ];
        for (const [a, b] of struts) addStrut(bDark, a, b, r, 6);

        // Bolted corner gusset plates at main greenhouse junctions
        for (const pt of [browC, browL, browR, noseTopC, noseTopL, noseTopR]) {
          bMetal.push(placed(new THREE.BoxGeometry(0.085, 0.085, 0.085), pt));
        }

        // Solid riveted center roof strip (leaving eyebrow skylight glass on both sides!)
        bHull.push(placed(new THREE.BoxGeometry(0.42, 0.06, 1.24), [0, 1.54, 1.18], [0.03, 0, 0]));

        // Flat Glass Panes
        // Main windscreens (L & R)
        addQuad(bGlass, browC, noseTopC, noseTopL, browL);
        addQuad(bGlass, browR, noseTopR, noseTopC, browC);
        // Upper eyebrow / skylight panes
        addQuad(bGlass, rearTopC, browC, browL, rearTopL);
        addQuad(bGlass, rearTopR, browR, browC, rearTopC);
        // Side upper windows
        addQuad(bGlass, rearTopL, browL, midSillL, rearMidL);
        addQuad(bGlass, rearMidR, midSillR, browR, rearTopR);
        // Front side quarter windows
        addTri(bGlass, browL, noseTopL, midSillL);
        addTri(bGlass, browR, midSillR, noseTopR);
        // Side lower door windows
        addQuad(bGlass, rearMidL, midSillL, midChinL, rearBotL);
        addQuad(bGlass, rearBotR, midChinR, midSillR, rearMidR);
        // Front cheek lower windows
        addTri(bGlass, midSillL, noseTopL, noseBotL);
        addTri(bGlass, midSillL, noseBotL, midChinL);
        addTri(bGlass, midSillR, noseBotR, noseTopR);
        addTri(bGlass, midSillR, midChinR, noseBotR);
        // Lower nose panes
        addQuad(bGlass, noseTopC, noseBotC, noseBotL, noseTopL);
        addQuad(bGlass, noseTopR, noseBotR, noseBotC, noseTopC);
        // Big flat CHIN WINDOWS beneath pilots' feet!
        addQuad(bGlass, keelMid, keelFront, noseBotL, midChinL);
        addQuad(bGlass, midChinR, noseBotR, keelFront, keelMid);
        addTri(bGlass, keelFront, noseBotC, noseBotL);
        addTri(bGlass, keelFront, noseBotR, noseBotC);

      } else {
        // === VARIANT C: "Work Cab" (Taller cabin, squarer glass, BIGGEST chin windows) ===
        const r = 0.032;
        const rearTopC = [0, 1.78, 0.56];
        const rearTopL = [0.76, 1.72, 0.56];
        const rearTopR = [-0.76, 1.72, 0.56];
        const rearMidL = [0.95, 0.88, 0.56];
        const rearMidR = [-0.95, 0.88, 0.56];
        const rearBotL = [0.92, 0.02, 0.56];
        const rearBotR = [-0.92, 0.02, 0.56];

        // Boxy forward roof brow (pushed forward for upright utility heli cab feel!)
        const browC = [0, 1.74, 2.24];
        const browL = [0.74, 1.68, 2.16];
        const browR = [-0.74, 1.68, 2.16];

        // Upright tall windscreen base
        const wsBotC = [0, 0.66, 2.94];
        const wsBotL = [0.78, 0.64, 2.74];
        const wsBotR = [-0.78, 0.64, 2.74];

        // Mid door post
        const doorMidL = [0.93, 0.84, 1.88];
        const doorMidR = [-0.93, 0.84, 1.88];
        const doorBotL = [0.90, -0.02, 1.44];
        const doorBotR = [-0.90, -0.02, 1.44];

        // Deep wide panoramic CHIN bay
        const chinFrontC = [0, -0.14, 2.86];
        const chinFrontL = [0.70, -0.15, 2.66];
        const chinFrontR = [-0.70, -0.15, 2.66];
        const keelMid = [0, -0.15, 1.36];
        const keelFront = [0, -0.17, 2.58];

        const struts = [
          // Roof roll-cage
          [rearTopC, browC], [rearTopL, browL], [rearTopR, browR],
          [browL, browC], [browC, browR],
          // Tall upright windscreen pillars
          [browC, wsBotC], [browL, wsBotL], [browR, wsBotR],
          [wsBotL, wsBotC], [wsBotC, wsBotR],
          // Big square side observation doors
          [rearMidL, doorMidL], [rearMidR, doorMidR],
          [doorMidL, wsBotL], [doorMidR, wsBotR],
          [browL, doorMidL], [browR, doorMidR],
          [doorMidL, doorBotL], [doorMidR, doorBotR],
          [rearBotL, doorBotL], [rearBotR, doorBotR],
          // Deep panoramic chin bay frame
          [wsBotC, chinFrontC], [wsBotL, chinFrontL], [wsBotR, chinFrontR],
          [chinFrontL, chinFrontC], [chinFrontC, chinFrontR],
          [doorBotL, chinFrontL], [doorBotR, chinFrontR],
          [doorBotL, keelMid], [doorBotR, keelMid],
          [chinFrontL, keelFront], [chinFrontR, keelFront],
          [keelMid, keelFront], [keelFront, chinFrontC]
        ];
        for (const [a, b] of struts) addStrut(bDark, a, b, r, 8);

        // Utility sun-visor overhang & roof cargo rack rails on Work Cab
        bHull.push(placed(new THREE.BoxGeometry(1.48, 0.06, 0.88), [0, 1.77, 0.98], [0.02, 0, 0]));
        bDark.push(placed(new THREE.BoxGeometry(1.46, 0.035, 0.14), [0, 1.74, 2.26], [0.22, 0, 0])); // brow visor lip
        for (const side of [-1, 1]) {
          addStrut(bMetal, [side * 0.68, 1.83, 0.66], [side * 0.68, 1.83, 1.38], 0.015, 6);
          addStrut(bMetal, [side * 0.68, 1.77, 0.72], [side * 0.68, 1.83, 0.72], 0.013, 6);
          addStrut(bMetal, [side * 0.68, 1.77, 1.32], [side * 0.68, 1.83, 1.32], 0.013, 6);
        }

        // Glass panes (Work Cab: huge upright windscreens + skylight eyebrows + full-height side windows + giant chin windows!)
        addQuad(bGlass, browC, wsBotC, wsBotL, browL);
        addQuad(bGlass, browR, wsBotR, wsBotC, browC);
        // Forward overhead skylight panes (ahead of rear roof panel)
        addQuad(bGlass, [0, 1.76, 1.42], browC, browL, [0.75, 1.70, 1.42]);
        addQuad(bGlass, [-0.75, 1.70, 1.42], browR, browC, [0, 1.76, 1.42]);
        // Huge squared side windows (upper & lower full drop doors)
        addQuad(bGlass, rearTopL, browL, doorMidL, rearMidL);
        addQuad(bGlass, rearMidR, doorMidR, browR, rearTopR);
        addTri(bGlass, browL, wsBotL, doorMidL);
        addTri(bGlass, browR, doorMidR, wsBotR);
        addQuad(bGlass, rearMidL, doorMidL, doorBotL, rearBotL);
        addQuad(bGlass, rearBotR, doorBotR, doorMidR, rearMidR);
        // Deep lower front side drop windows
        addQuad(bGlass, doorMidL, wsBotL, chinFrontL, doorBotL);
        addQuad(bGlass, doorBotR, chinFrontR, wsBotR, doorMidR);
        // Tall lower nose glass
        addQuad(bGlass, wsBotC, chinFrontC, chinFrontL, wsBotL);
        addQuad(bGlass, wsBotR, chinFrontR, chinFrontC, wsBotC);
        // MASSIVE chin floor windows!
        addQuad(bGlass, keelMid, keelFront, chinFrontL, doorBotL);
        addQuad(bGlass, doorBotR, chinFrontR, keelFront, keelMid);
        addTri(bGlass, keelFront, chinFrontC, chinFrontL);
        addTri(bGlass, keelFront, chinFrontR, chinFrontC);
      }

      // --- 9. HINGED RE-ENTRY HEAT-SHIELD SHUTTERS (close over chin windows & lower nose glass!) ---
      const shutterAssemblies = [];

      // 9a. Left & Right Bi-Fold Hinged Ceramic Chin Shutters
      for (const side of [-1, 1]) {
        const outerPivot = new THREE.Group();
        outerPivot.position.set(side * 0.89, 0.02, 1.98);
        bodyGroup.add(outerPivot);

        // Visible hinge knuckles along outer side sill
        for (const hz of [-0.46, 0.0, 0.46]) {
          bMetal.push(placed(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 8), [side * 0.90, 0.02, 1.98 + hz], [Math.PI * 0.5, 0, 0]));
        }

        // Leaf 1 (outer chin panel, spans inward 0.39 m)
        const l1Tile = [], l1Ribs = [];
        l1Tile.push(placed(new THREE.BoxGeometry(0.41, 0.036, 1.24), [-side * 0.20, -0.05, 0], [0, 0, side * 0.24]));
        // Interior metal stiffening ribs visible from Pilot View when closed!
        for (const rz of [-0.42, 0, 0.42]) {
          l1Ribs.push(placed(new THREE.BoxGeometry(0.38, 0.026, 0.045), [-side * 0.20, -0.024, rz], [0, 0, side * 0.24]));
        }
        outerPivot.add(mergeBucket(l1Tile, M.shutterTile), mergeBucket(l1Ribs, M.darkMetal));

        // Leaf 2 (inner chin panel, hinged to tip of Leaf 1)
        const innerPivot = new THREE.Group();
        innerPivot.position.set(-side * 0.39, -0.10, 0);
        outerPivot.add(innerPivot);

        const l2Tile = [], l2Ribs = [];
        l2Tile.push(placed(new THREE.BoxGeometry(0.40, 0.034, 1.24), [-side * 0.19, -0.03, 0], [0, 0, side * 0.14]));
        for (const rz of [-0.42, 0, 0.42]) {
          l2Ribs.push(placed(new THREE.BoxGeometry(0.36, 0.024, 0.045), [-side * 0.19, -0.006, rz], [0, 0, side * 0.14]));
        }
        // Hinge pins between Leaf 1 & Leaf 2
        for (const hz of [-0.42, 0.42]) {
          l2Ribs.push(placed(new THREE.CylinderGeometry(0.018, 0.018, 0.10, 6), [0, 0, hz], [Math.PI * 0.5, 0, 0]));
        }
        innerPivot.add(mergeBucket(l2Tile, M.shutterTile), mergeBucket(l2Ribs, M.darkMetal));

        shutterAssemblies.push({ type: 'bifold', side, outerPivot, innerPivot });
      }

      // 9b. Forward Lower-Nose Hinged Ceramic Visor Shutter (shields lower nose glass on re-entry!)
      {
        const visorPivot = new THREE.Group();
        visorPivot.position.set(0, -0.08, 2.66);
        bodyGroup.add(visorPivot);

        // Hinge brackets under forward chin bar
        for (const hx of [-0.34, 0.34]) {
          bMetal.push(placed(new THREE.CylinderGeometry(0.022, 0.022, 0.10, 8), [hx, -0.08, 2.66], [0, 0, Math.PI * 0.5]));
        }

        const vTile = [], vRibs = [];
        // Three-segment faceted ceramic prow covering lower nose glass
        vTile.push(placed(new THREE.BoxGeometry(0.76, 0.50, 0.042), [0, 0.25, 0.24], [0.46, 0, 0]));
        for (const side of [-1, 1]) {
          vTile.push(placed(new THREE.BoxGeometry(0.46, 0.46, 0.040), [side * 0.54, 0.24, 0.09], [0.42, -side * 0.56, -side * 0.18]));
          vRibs.push(placed(new THREE.BoxGeometry(0.045, 0.46, 0.036), [side * 0.34, 0.24, 0.20], [0.46, 0, 0]));
        }
        // Center locking latch bar on interior face
        vRibs.push(placed(new THREE.BoxGeometry(0.72, 0.045, 0.036), [0, 0.26, 0.20], [0.46, 0, 0]));
        visorPivot.add(mergeBucket(vTile, M.shutterTile), mergeBucket(vRibs, M.darkMetal));

        shutterAssemblies.push({ type: 'visor', pivot: visorPivot });
      }

      // --- 10. Exposed Cylindrical Dorsal Fuel Tank strapped behind cabin ---
      // (Claude 12-07, Steven: two smaller tanks side by side instead of one big one)
      const tankR = 0.23;
      const tankLen = 1.62;
      const tankZ = -0.96;
      const tankGap = 0.27;   // each tank's centre offset from the middle
      const tankY = deckYAt(0, tankZ) + tankR * 0.80;
      const tankGeo = new THREE.CylinderGeometry(tankR, tankR, tankLen, 18);

      for (const tx of [-tankGap, tankGap]) {
        const tankMesh = new THREE.Mesh(tankGeo, M.fuelTank);
        tankMesh.rotation.x = Math.PI * 0.5;
        tankMesh.position.set(tx, tankY, tankZ);
        tankMesh.castShadow = true;
        tankMesh.receiveShadow = true;
        bodyGroup.add(tankMesh);
        for (const end of [-1, 1]) {
          bMetal.push(placed(
            new THREE.SphereGeometry(tankR * 0.99, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.5),
            [tx, tankY, tankZ + end * (tankLen * 0.5)],
            [end > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 0]
          ));
        }
        for (const frac of [-0.34, 0.34]) {   // strap bands
          bDark.push(placed(new THREE.TorusGeometry(tankR + 0.022, 0.022, 8, 18), [tx, tankY, tankZ + frac * tankLen]));
        }
        // pressure valve on top of each tank
        bCopper.push(placed(new THREE.CylinderGeometry(0.035, 0.045, 0.11, 10), [tx, tankY + tankR + 0.04, tankZ + 0.24]));
        bPatchOchre.push(placed(new THREE.TorusGeometry(0.040, 0.011, 6, 12), [tx, tankY + tankR + 0.10, tankZ + 0.24], [Math.PI * 0.5, 0, 0]));
      }
      for (const frac of [-0.34, 0.34]) {
        const sz = tankZ + frac * tankLen;
        // centre saddle between the two tanks + outer cradle blocks and bolts
        bDark.push(placed(new THREE.BoxGeometry(0.16, 0.20, 0.12), [0, deckYAt(0, sz) + 0.10, sz]));
        for (const side of [-1, 1]) {
          const ax = side * (tankGap + tankR + 0.08);
          const ay = deckYAt(ax, sz) + 0.04;
          bDark.push(placed(new THREE.BoxGeometry(0.12, 0.11, 0.12), [ax, ay, sz], [0, 0, -side * 0.35]));
          bMetal.push(placed(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), [side * (tankGap + tankR + 0.04), ay + 0.10, sz], [0, 0, side * 0.28]));
        }
      }
      // braided copper feed lines from each tank into the aft hull
      for (const side of [-1, 1]) {
        const pZ0 = tankZ - tankLen * 0.5 - 0.10;
        const pZ1 = BODY.rearZ + 0.20;
        addStrut(bCopper, [side * tankGap, tankY - 0.03, pZ0], [side * 0.30, tankY - 0.16, pZ1], 0.024, 8);
        addStrut(bCopper, [side * 0.30, tankY - 0.16, pZ1], [side * 0.30, deckYAt(side * 0.30, pZ1) - 0.10, pZ1], 0.024, 8);
      }
