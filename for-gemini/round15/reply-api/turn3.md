```html
6, 18, 14, 0)');
          soot.addColorStop(1, 'rgba(20, 14, 10, 0.55)');
          ctx.fillStyle = soot;
          ctx.fillRect(0, h * 0.78, w, h * 0.22);
        });

        // Exposed dorsal fuel tank texture (brushed painted metal + stenciled bands)
        const tankCanvas = mkCanvas(512, 256, (ctx, w, h) => {
          ctx.fillStyle = '#c8c1b2';
          ctx.fillRect(0, 0, w, h);
          const r = mulberry(5521);
          for (let i = 0; i < 240; i++) {
            ctx.fillStyle = r() > 0.5
              ? `rgba(255,255,255,${0.04 + r() * 0.06})`
              : `rgba(55,48,40,${0.05 + r() * 0.07})`;
            ctx.fillRect(r() * w, r() * h, 18 + r() * 50, 1 + r() * 2);
          }
          // Warm ochre stripe around center
          ctx.fillStyle = '#c97834';
          ctx.fillRect(0, h * 0.38, w, h * 0.24);
          ctx.fillStyle = '#2d2620';
          ctx.fillRect(0, h * 0.38, w, 3);
          ctx.fillRect(0, h * 0.62 - 3, w, 3);
          // Stencil marks
          ctx.fillStyle = '#2b241d';
          ctx.font = 'bold 18px monospace';
          ctx.fillText('LOX / METHANE  -  PRESS 4.2', 26, h * 0.53);
          ctx.fillText('NO STEP', 360, h * 0.53);
        });

        // Cockpit instrument panel texture (lit gauges + switches)
        const dashCanvas = mkCanvas(512, 256, (ctx, w, h) => {
          ctx.fillStyle = '#23201d';
          ctx.fillRect(0, 0, w, h);
          // Analog gauges
          const gauges = [
            { x: 96, y: 112, r: 44, col: '#f7b255' },
            { x: 204, y: 108, r: 52, col: '#7ef2c8' },
            { x: 312, y: 112, r: 44, col: '#f7b255' },
            { x: 416, y: 116, r: 36, col: '#ff7e4a' }
          ];
          for (const g of gauges) {
            ctx.fillStyle = '#101412';
            ctx.beginPath();
            ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#6e6458';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.strokeStyle = g.col;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(g.x, g.y, g.r - 8, Math.PI * 0.78, Math.PI * 2.1);
            ctx.stroke();
            // Needle
            ctx.strokeStyle = '#fff1d6';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(g.x, g.y);
            ctx.lineTo(g.x + Math.cos(-0.6) * (g.r - 12), g.y + Math.sin(-0.6) * (g.r - 12));
            ctx.stroke();
          }
          // Warm indicator LEDs & toggle bank
          const colors = ['#74f7b8', '#f7b852', '#ff6d45', '#74f7b8', '#f7b852', '#6bd9ff'];
          for (let i = 0; i < 12; i++) {
            const x = 58 + i * 36;
            ctx.fillStyle = colors[i % colors.length];
            ctx.fillRect(x, 192, 16, 10);
            ctx.fillStyle = '#9e9282';
            ctx.fillRect(x + 4, 212, 8, 16);
          }
        });

        const hullMap = toTex(hullColorCanvas, true, 2, 2);
        const hullBump = toTex(hullBumpCanvas, false, 2, 2);
        const tileMap = toTex(tileColorCanvas, true, 3, 3);
        const tileBump = toTex(tileBumpCanvas, false, 3, 3);
        const boosterMap = toTex(boosterCanvas, true, 1, 1);
        const tankMap = toTex(tankCanvas, true, 1, 1);
        const dashMap = toTex(dashCanvas, true, 1, 1);

        buildWedge._shared = {
          hull: new THREE.MeshStandardMaterial({
            map: hullMap,
            bumpMap: hullBump,
            bumpScale: 0.018,
            roughness: 0.64,
            metalness: 0.14,
            vertexColors: true
          }),
          patchSage: new THREE.MeshStandardMaterial({
            color: 0x728a7c,
            bumpMap: hullBump,
            bumpScale: 0.014,
            roughness: 0.72,
            metalness: 0.18
          }),
          patchOchre: new THREE.MeshStandardMaterial({
            color: 0xc27b3c,
            bumpMap: hullBump,
            bumpScale: 0.014,
            roughness: 0.68,
            metalness: 0.16
          }),
          patchSteel: new THREE.MeshStandardMaterial({
            color: 0xa6a39a,
            bumpMap: hullBump,
            bumpScale: 0.012,
            roughness: 0.46,
            metalness: 0.58
          }),
          heatShield: new THREE.MeshStandardMaterial({
            map: tileMap,
            bumpMap: tileBump,
            bumpScale: 0.022,
            roughness: 0.86,
            metalness: 0.08,
            vertexColors: true
          }),
          darkMetal: new THREE.MeshStandardMaterial({
            color: 0x3b3835,
            roughness: 0.54,
            metalness: 0.62
          }),
          bareMetal: new THREE.MeshStandardMaterial({
            color: 0x8d8980,
            roughness: 0.42,
            metalness: 0.72
          }),
          copperPipe: new THREE.MeshStandardMaterial({
            color: 0xb67247,
            roughness: 0.45,
            metalness: 0.68
          }),
          fuelTank: new THREE.MeshStandardMaterial({
            map: tankMap,
            roughness: 0.48,
            metalness: 0.46
          }),
          boosterOrange: new THREE.MeshStandardMaterial({
            map: boosterMap,
            roughness: 0.58,
            metalness: 0.18
          }),
          engineBell: new THREE.MeshStandardMaterial({
            color: 0x45413e,
            roughness: 0.44,
            metalness: 0.78,
            side: THREE.DoubleSide
          }),
          interiorTrim: new THREE.MeshStandardMaterial({
            color: 0x34312d,
            roughness: 0.82,
            metalness: 0.12
          }),
          seatFabric: new THREE.MeshStandardMaterial({
            color: 0x8f5634,
            roughness: 0.88,
            metalness: 0.04
          }),
          canopyGlass: new THREE.MeshStandardMaterial({
            color: 0x8fb3bc,
            roughness: 0.16,
            metalness: 0.12,
            transparent: true,
            opacity: 0.34,
            depthWrite: false
          }),
          dashMat: new THREE.MeshStandardMaterial({
            map: dashMap,
            emissiveMap: dashMap,
            emissive: new THREE.Color(0xffb45c),
            emissiveIntensity: 0.45,
            roughness: 0.6,
            metalness: 0.1
          }),
          engineGlow: new THREE.MeshStandardMaterial({
            color: 0xff8a3d,
            emissive: new THREE.Color(0xff6b24),
            emissiveIntensity: 1.5,
            roughness: 0.35,
            metalness: 0.0
          }),
          antennaLight: new THREE.MeshStandardMaterial({
            color: 0xff8b2e,
            emissive: new THREE.Color(0xff6d1a),
            emissiveIntensity: 1.2,
            roughness: 0.25
          }),
          navRed: new THREE.MeshStandardMaterial({
            color: 0xd9362b,
            emissive: new THREE.Color(0xff2b1f),
            emissiveIntensity: 0.9,
            roughness: 0.25
          }),
          navGreen: new THREE.MeshStandardMaterial({
            color: 0x2cc96b,
            emissive: new THREE.Color(0x28f078),
            emissiveIntensity: 0.9,
            roughness: 0.25
          })
        };
      }

      // Clone only emissive materials that vary per instance night-mode if needed,
      // while sharing all base/heavy textured materials from _shared.
      const S = buildWedge._shared;
      const M = {
        ...S,
        dashMat: S.dashMat.clone(),
        engineGlow: S.engineGlow.clone(),
        antennaLight: S.antennaLight.clone(),
        navRed: S.navRed.clone(),
        navGreen: S.navGreen.clone()
      };

      // --- 2. Variant proportion presets (same parts, distinct silhouettes, ~9 m long) ---
      const PRESETS = {
        A: { // Chunky / rounded
          name: 'A',
          length: 8.9,
          halfW: 2.15,
          deckH: 1.38,
          bellyDrop: 0.48,
          roundness: 0.56,
          canopyH: 0.72,
          canopyW: 1.36,
          canopyLen: 2.55,
          canopyZ: 1.55,
          tankR: 0.44,
          tankLen: 2.85,
          tankZ: -1.62,
          finH: 1.32,
          finLen: 1.85,
          legReachY: 1.38,
          legSpreadX: 1.72,
          boosterX: 2.74,
          boosterR: 0.54,
          boosterLen: 6.9
        },
        B: { // Flatter and wider lifting body
          name: 'B',
          length: 9.1,
          halfW: 2.72,
          deckH: 1.04,
          bellyDrop: 0.36,
          roundness: 0.34,
          canopyH: 0.58,
          canopyW: 1.56,
          canopyLen: 2.5,
          canopyZ: 1.65,
          tankR: 0.39,
          tankLen: 3.1,
          tankZ: -1.55,
          finH: 1.12,
          finLen: 2.05,
          legReachY: 1.24,
          legSpreadX: 2.08,
          boosterX: 3.22,
          boosterR: 0.51,
          boosterLen: 7.0
        },
        C: { // Taller with a bigger canopy
          name: 'C',
          length: 8.75,
          halfW: 1.96,
          deckH: 1.62,
          bellyDrop: 0.56,
          roundness: 0.50,
          canopyH: 1.06,
          canopyW: 1.54,
          canopyLen: 2.95,
          canopyZ: 1.42,
          tankR: 0.47,
          tankLen: 2.55,
          tankZ: -1.78,
          finH: 1.48,
          finLen: 1.75,
          legReachY: 1.52,
          legSpreadX: 1.66,
          boosterX: 2.56,
          boosterR: 0.55,
          boosterLen: 6.85
        }
      };
      const P = PRESETS[variant] || PRESETS.A;

      // --- 3. Geometry helpers (safe merge + edge-wear vertex shading) ---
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
        // Strip extraneous attributes so mergeGeometries never fails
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

      // --- 4. Procedural lifting-body lofted hull & matching ceramic heat-shield belly ---
      // Longitudinal coordinate z runs from -L/2 (aft tail) to +L/2 (blunt rounded nose).
      const halfL = P.length * 0.5;

      const hullProfile = (t) => {
        // t in [0..1]: 0 = aft transom (-halfL), 1 = blunt nose tip (+halfL)
        const z = -halfL + t * P.length;
        // Width tapers smoothly toward nose, slightly pinched at very aft end
        const noseTaper = Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.14) / 0.86), 1.85)), 0.58);
        const aftPinch = t < 0.14 ? 0.90 + 0.10 * (t / 0.14) : 1.0;
        const w = Math.max(0.14, P.halfW * noseTaper * aftPinch);

        // Top deck height: fuller over mid/aft cabin, slopes gently down toward nose
        const noseDrop = Math.pow(Math.max(0, (t - 0.42) / 0.58), 1.6);
        const aftTaper = t < 0.16 ? 0.88 + 0.12 * (t / 0.16) : 1.0;
        const topY = Math.max(0.08, P.deckH * (1 - 0.72 * noseDrop) * aftTaper);

        // Belly rises sharply near nose (classic shuttle chin) and slightly aft
        const chinLift = Math.pow(Math.max(0, (t - 0.58) / 0.42), 2.1) * (P.bellyDrop + 0.24);
        const tailLift = t < 0.12 ? (1 - t / 0.12) * 0.12 : 0;
        const botY = -P.bellyDrop + chinLift + tailLift;
        return { z, w, topY, botY };
      };

      const buildLoftedShell = (isBelly) => {
        const zSegs = 26;
        const uSegs = isBelly ? 16 : 22;
        const positions = [];
        const uvs = [];
        const colors = [];
        const indices = [];

        const sampleRing = (t) => {
          const { z, w, topY, botY } = hullProfile(t);
          const chineY = botY + (topY - botY) * 0.22;
          const pts = [];
          for (let j = 0; j <= uSegs; j++) {
            const u = j / uSegs; // 0 = starboard chine, 0.5 = centerline, 1 = port chine
            const ang = u * Math.PI;
            let x, y;
            if (!isBelly) {
              // Upper cream hull: chine -> rounded shoulder -> flat-ish dorsal crown -> port chine
              const c = Math.cos(ang);
              const s = Math.sin(ang);
              const sx = Math.sign(c) * Math.pow(Math.abs(c), 0.78 + (1 - P.roundness) * 0.22);
              const sy = Math.pow(s, 0.62 + (1 - P.roundness) * 0.32);
              x = sx * w;
              y = chineY + sy * (topY - chineY);
            } else {
              // Ceramic belly: gentle boat-hull curve from port chine underneath to starboard chine
              const c = Math.cos(ang);
              const s = Math.sin(ang);
              const sx = -Math.sign(c) * Math.pow(Math.abs(c), 0.85);
              const sy = Math.pow(s, 0.58);
              x = sx * (w * 1.008);
              y = chineY - sy * (chineY - botY);
            }
            pts.push({ x, y, z, u, t, chineProx: Math.abs(u - 0.5) * 2 });
          }
          return pts;
        };

        const rings = [];
        for (let i = 0; i <= zSegs; i++) {
          // Slight cosine bunching near nose for clean rounding
          const lin = i / zSegs;
          const t = lin < 0.85 ? lin : 0.85 + 0.15 * Math.sin(((lin - 0.85) / 0.15) * Math.PI * 0.5);
          rings.push(sampleRing(t));
        }

        const stride = uSegs + 1;
        for (let i = 0; i <= zSegs; i++) {
          for (let j = 0; j <= uSegs; j++) {
            const p = rings[i][j];
            positions.push(p.x, p.y, p.z);
            uvs.push(p.u * 1.4, p.t * 2.2);
            // Edge wear + subtle underside/aft grime via vertex colors
            const edgeWear = p.chineProx > 0.82 ? 0.86 : 1.0;
            const aftSoot = p.t < 0.14 ? 0.82 + 0.18 * (p.t / 0.14) : 1.0;
            const noseChar = (isBelly && p.t > 0.75) ? 0.86 : 1.0;
            const v = edgeWear * aftSoot * noseChar;
            colors.push(v, v * 0.99, v * 0.97);
          }
        }

        for (let i = 0; i < zSegs; i++) {
          for (let j = 0; j < uSegs; j++) {
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            indices.push(a, d, b, b, d, c);
          }
        }

        // Cap aft transom (i = 0) and tiny nose plug (i = zSegs)
        const addCap = (ringIdx, flip) => {
          const ring = rings[ringIdx];
          let cx = 0, cy = 0, cz = ring[0].z;
          for (const p of ring) { cx += p.x; cy += p.y; }
          cx /= ring.length;
          cy = isBelly ? (hullProfile(ringIdx === 0 ? 0 : 1).botY + 0.08) : (hullProfile(ringIdx === 0 ? 0 : 1).topY * 0.35);
          const centerIdx = positions.length / 3;
          positions.push(cx, cy, cz);
          uvs.push(0.5, 0.5);
          colors.push(0.84, 0.82, 0.80);
          for (let j = 0; j < uSegs; j++) {
            const a = ringIdx * stride + j;
            const b = ringIdx * stride + j + 1;
            if (flip) indices.push(centerIdx, b, a);
            else indices.push(centerIdx, a, b);
          }
        };
        addCap(0, false);
        addCap(zSegs, true);

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
      };

      // Helper to sample approximate upper deck Y at a given (x, z)
      const deckYAt = (x, z) => {
        const t = THREE.MathUtils.clamp((z + halfL) / P.length, 0.02, 0.98);
        const { w, topY, botY } = hullProfile(t);
        const chineY = botY + (topY - botY) * 0.22;
        const frac = THREE.MathUtils.clamp(Math.abs(x) / Math.max(0.01, w), 0, 1);
        const s = Math.sqrt(Math.max(0, 1 - frac * frac));
        return chineY + Math.pow(s, 0.65) * (topY - chineY);
      };
      const bellyYAt = (x, z) => {
        const t = THREE.MathUtils.clamp((z + halfL) / P.length, 0.02, 0.98);
        const { w, topY, botY } = hullProfile(t);
        const chineY = botY + (topY - botY) * 0.22;
        const frac = THREE.MathUtils.clamp(Math.abs(x) / Math.max(0.01, w), 0, 1);
        const s = Math.sqrt(Math.max(0, 1 - frac * frac));
        return chineY - Math.pow(s, 0.6) * (chineY - botY);
      };

      // --- 5. Assemble root group + geometry buckets ---
      const root = new THREE.Group();
      root.name = `Wedge_${P.name}`;

      // Body group lifts up/down when legs fold so grounded height can adjust if desired
      const bodyGroup = new THREE.Group();
      bodyGroup.name = 'HullAssembly';
      root.add(bodyGroup);

      const bHull = [buildLoftedShell(false)];
      const bHeat = [buildLoftedShell(true)];
      const bDark = [];
      const bMetal = [];
      const bCopper = [];
      const bPatchSage = [];
      const bPatchOchre = [];
      const bPatchSteel = [];
      const bInterior = [];
      const bSeat = [];
      const bGlass = [];

      // --- 6. Mismatched hand-bolted patch panels on the hull ---
      const addPatchPanel = (bucket, x, z, pw, pl, thick = 0.032) => {
        const y = deckYAt(x, z);
        const yL = deckYAt(x - 0.15, z);
        const yR = deckYAt(x + 0.15, z);
        const yF = deckYAt(x, z + 0.15);
        const yB = deckYAt(x, z - 0.15);
        const roll = Math.atan2(yR - yL, 0.30);
        const pitch = -Math.atan2(yF - yB, 0.30);
        bucket.push(placed(new THREE.BoxGeometry(pw, thick, pl), [x, y + 0.014, z], [pitch, 0, roll]));
        // Corner hex bolts
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const bx = x + sx * (pw * 0.42);
            const bz = z + sz * (pl * 0.42);
            const by = deckYAt(bx, bz) + 0.032;
            bMetal.push(placed(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 6), [bx, by, bz], [pitch, 0, roll]));
          }
        }
      };
      addPatchPanel(bPatchSage, -P.halfW * 0.46, 0.15, 0.84, 1.18);
      addPatchPanel(bPatchOchre, P.halfW * 0.42, -1.35, 0.72, 0.96);
      addPatchPanel(bPatchSteel, P.halfW * 0.34, 1.85, 0.56, 0.78);
      addPatchPanel(bPatchSage, -P.halfW * 0.38, -2.55, 0.62, 0.72);

      // Chine bumper rub-rails (worn metal trim along nose/mid side chine)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const t = 0.20 + i * 0.14;
          const p0 = hullProfile(t);
          const p1 = hullProfile(t + 0.12);
          const cx = side * (p0.w + p1.w) * 0.5;
          const cy = ((p0.botY + (p0.topY - p0.botY) * 0.22) + (p1.botY + (p1.topY - p1.botY) * 0.22)) * 0.5;
          const cz = (p0.z + p1.z) * 0.5;
          const segLen = Math.hypot(p1.w - p0.w, p1.z - p0.z);
          const yaw = Math.atan2(side * (p1.w - p0.w), p1.z - p0.z);
          bDark.push(placed(new THREE.BoxGeometry(0.08, 0.09, segLen * 0.94), [cx, cy, cz], [0, yaw, 0]));
        }
      }

      // --- 7. Framed cockpit window + visible interior (tub, dual seats, dash, flight stick) ---
      const cZ = P.canopyZ;
      const cBaseY = deckYAt(0, cZ) - 0.16;
      const cW = P.canopyW;
      const cH = P.canopyH;
      const cL = P.canopyLen;

      // Recessed cockpit tub & side consoles
      bInterior.push(placed(new THREE.BoxGeometry(cW * 0.88, 0.38, cL * 0.78), [0, cBaseY + 0.10, cZ - 0.05]));
      bInterior.push(placed(new THREE.BoxGeometry(0.16, 0.28, cL * 0.72), [-cW * 0.39, cBaseY + 0.22, cZ - 0.06]));
      bInterior.push(placed(new THREE.BoxGeometry(0.16, 0.28, cL * 0.72), [cW * 0.39, cBaseY + 0.22, cZ - 0.06]));

      // Pilot + co-pilot cozy padded seats (1.5/2-person side-by-side or staggered)
      const seatOffsets = P.canopyW > 1.48 ? [-0.30, 0.30] : [-0.24, 0.24];
      for (const sx of seatOffsets) {
        // Cushion
        bSeat.push(placed(new THREE.BoxGeometry(0.40, 0.10, 0.42), [sx, cBaseY + 0.18, cZ - 0.24]));
        // Backrest + headrest
        bSeat.push(placed(new THREE.BoxGeometry(0.38, 0.50, 0.10), [sx, cBaseY + 0.44, cZ - 0.46], [-0.18, 0, 0]));
        bSeat.push(placed(new THREE.BoxGeometry(0.24, 0.16, 0.11), [sx, cBaseY + 0.70, cZ - 0.52], [-0.12, 0, 0]));
        // Seat frame rails
        bDark.push(placed(new THREE.BoxGeometry(0.42, 0.06, 0.44), [sx, cBaseY + 0.12, cZ - 0.25]));
      }
      // Center flight stick & throttle lever
      bDark.push(placed(new THREE.CylinderGeometry(0.018, 0.022, 0.30, 8), [0, cBaseY + 0.28, cZ + 0.16], [0.24, 0, 0]));
      bPatchOchre.push(placed(new THREE.SphereGeometry(0.036, 8, 8), [0, cBaseY + 0.43, cZ + 0.20]));

      // Illuminated instrument dashboard (own mesh so emissive dash texture pops!)
      const dashGroup = new THREE.Group();
      const dashHousing = new THREE.Mesh(new THREE.BoxGeometry(cW * 0.84, 0.30, 0.36), M.interiorTrim);
      dashHousing.position.set(0, cBaseY + 0.34, cZ + cL * 0.24);
      dashHousing.rotation.x = 0.24;
      dashGroup.add(dashHousing);

      const dashFace = new THREE.Mesh(new THREE.PlaneGeometry(cW * 0.78, 0.26), M.dashMat);
      dashFace.position.set(0, cBaseY + 0.37, cZ + cL * 0.24 - 0.185);
      dashFace.rotation.set(-0.34, Math.PI, 0);
      dashGroup.add(dashFace);
      bodyGroup.add(dashGroup);

      // Canopy structural frame (hand-welded mullions & heavy roof brow)
      // Rear fairing fairing-in behind canopy
      const rearRoofY = cBaseY + cH;
      const rearZ = cZ - cL * 0.46;
      const midZ = cZ + cL * 0.04;
      const frontZ = cZ + cL * 0.52;
      const topW = cW * 0.68;
      const baseW = cW * 0.96;

      // Solid aft turtledeck behind canopy
      const turtleGeo = new THREE.CylinderGeometry(topW * 0.56, baseW * 0.56, 0.86, 8, 1, false, 0, Math.PI);
      bHull.push(placed(turtleGeo, [0, cBaseY + cH * 0.44, rearZ - 0.36], [Math.PI * 0.5, 0, Math.PI * 0.5], [1, 1, cH / (topW * 0.6)]));

      // Helper to add strut between two 3D points
      const addStrut = (bucket, a, b, rad = 0.042, segs = 8) => {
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

      // Helper to add a flat glass quad between 4 points
      const addGlassQuad = (a, b, c, d) => {
        const g = new THREE.BufferGeometry();
        const verts = new Float32Array([
          ...a, ...b, ...c,
          ...a, ...c, ...d
        ]);
        g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        g.computeVertexNormals();
        bGlass.push(g);
      };

      const sillY = cBaseY + 0.12;
      const browY = cBaseY + cH * 0.86;
      const noseSillY = deckYAt(0, frontZ) + 0.06;

      // Key canopy vertices
      const fBL = [-baseW * 0.38, noseSillY, frontZ];
      const fBR = [ baseW * 0.38, noseSillY, frontZ];
      const fTL = [-topW * 0.42, browY, midZ + 0.24];
      const fTR = [ topW * 0.42, browY, midZ + 0.24];
      const mBL = [-baseW * 0.50, sillY, midZ + 0.02];
      const mBR = [ baseW * 0.50, sillY, midZ + 0.02];
      const rBL = [-baseW * 0.48, sillY + 0.06, rearZ];
      const rBR = [ baseW * 0.48, sillY + 0.06, rearZ];
      const rTL = [-topW * 0.46, rearRoofY, rearZ];
      const rTR = [ topW * 0.46, rearRoofY, rearZ];
      const fC_Bot = [0, noseSillY + 0.04, frontZ + 0.14];
      const fC_Top = [0, browY + 0.06, midZ + 0.32];

      // Heavy hand-welded window mullions
      const mR = 0.048;
      // Front center & side A-pillars
      addStrut(bDark, fC_Bot, fC_Top, mR * 0.92);
      addStrut(bDark, fBL, fTL, mR);
      addStrut(bDark, fBR, fTR, mR);
      // Lower windshield sill
      addStrut(bDark, fBL, fC_Bot, mR);
      addStrut(bDark, fBR, fC_Bot, mR);
      // Upper windshield brow
      addStrut(bDark, fTL, fC_Top, mR);
      addStrut(bDark, fTR, fC_Top, mR);
      // Side sills & side pillars
      addStrut(bDark, fBL, mBL, mR);
      addStrut(bDark, fBR, mBR, mR);
      addStrut(bDark, mBL, rBL, mR);
      addStrut(bDark, mBR, rBR, mR);
      addStrut(bDark, mBL, fTL, mR * 0.85);
      addStrut(bDark, mBR, fTR, mR * 0.85);
      addStrut(bDark, rBL, rTL, mR * 1.05);
      addStrut(bDark, rBR, rTR, mR * 1.05);
      // Roof rails & rear arch
      addStrut(bDark, fTL, rTL, mR);
      addStrut(bDark, fTR, rTR, mR);
      addStrut(bDark, rTL, rTR, mR * 1.05);
      addStrut(bDark, fC_Top, [0, rearRoofY + 0.04, rearZ], mR * 0.85);

      // Solid metal roof panel between top rails (Variant C keeps a skylight gap!)
      if (P.name === 'C') {
        addGlassQuad(fTL, fC_Top, [0, rearRoofY + 0.04, rearZ], rTL);
        addGlassQuad(fC_Top, fTR, rTR, [0, rearRoofY + 0.04, rearZ]);
      } else {
        bHull.push(placed(
          new THREE.BoxGeometry(topW * 0.92, 0.07, Math.abs(midZ + 0.24 - rearZ)),
          [0, (browY + rearRoofY) * 0.5 + 0.01, (midZ + 0.24 + rearZ) * 0.5],
          [-Math.atan2(rearRoofY - browY, Math.abs(midZ + 0.24 - rearZ)), 0, 0]
        ));
      }

      // Glass panes
      addGlassQuad(fBL, fC_Bot, fC_Top, fTL); // front left
      addGlassQuad(fC_Bot, fBR, fTR, fC_Top); // front right
      addGlassQuad(mBL, fBL, fTL, fTL); // corner left triangle
      addGlassQuad(fBR, mBR, fTR, fTR); // corner right triangle
      addGlassQuad(rBL, mBL, fTL, rTL); // side left
      addGlassQuad(mBR, rBR, rTR, fTR); // side right

      // --- 8. Exposed cylindrical dorsal fuel tank strapped on top with metal bands ---
      const tankY = deckYAt(0, P.tankZ) + P.tankR * 0.74;
      const tankMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(P.tankR, P.tankR, P.tankLen, 20),
        M.fuelTank
      );
      tankMesh.rotation.x = Math.PI * 0.5;
      tankMesh.position.set(0, tankY, P.tankZ);
      tankMesh.castShadow = true;
      tankMesh.receiveShadow = true;
      bodyGroup.add(tankMesh);

      // Rounded pressure dome caps on fuel tank
      for (const end of [-1, 1]) {
        const capZ = P.tankZ + end * (P.tankLen * 0.5);
        bMetal.push(placed(
          new THREE.SphereGeometry(P.tankR * 0.99, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
          [0, tankY, capZ],
          [end > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 0]
        ));
      }

      // Three heavy metal tie-down cradle straps + turnbuckles
      for (const frac of [-0.36, 0, 0.36]) {
        const sz = P.tankZ + frac * P.tankLen;
        bDark.push(placed(
          new THREE.TorusGeometry(P.tankR + 0.032, 0.032, 8, 22),
          [0, tankY, sz]
        ));
        // Anchor brackets bolted to dorsal hull
        for (const side of [-1, 1]) {
          const ax = side * (P.tankR + 0.14);
          const ay = deckYAt(ax, sz) + 0.05;
          bDark.push(placed(new THREE.BoxGeometry(0.18, 0.16, 0.18), [ax, ay, sz], [0, 0, -side * 0.35]));
          bMetal.push(placed(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), [side * (P.tankR + 0.08), ay + 0.14, sz], [0, 0, side * 0.28]));
        }
      }

      // Pressure relief valve on top + braided copper feed lines into aft hull
      bCopper.push(placed(new THREE.CylinderGeometry(0.06, 0.075, 0.18, 10), [0.08, tankY + P.tankR + 0.07, P.tankZ + 0.35]));
      bPatchOchre.push(placed(new THREE.TorusGeometry(0.065, 0.016, 6, 12), [0.08, tankY + P.tankR + 0.16, P.tankZ + 0.35], [Math.PI * 0.5, 0, 0]));
      for (const side of [-1, 1]) {
        const pZ0 = P.tankZ - P.tankLen * 0.5 - 0.14;
        const pZ1 = -halfL + 0.28;
        addStrut(bCopper, [side * 0.16, tankY - 0.04, pZ0], [side * 0.34, tankY - 0.22, pZ1], 0.036, 8);
        addStrut(bCopper, [side * 0.34, tankY - 0.22, pZ1], [side * 0.34, deckYAt(side * 0.34, pZ1) - 0.12, pZ1], 0.036, 8);
      }

      // --- 9. Small tail fin (hand-riveted dorsal fin behind fuel tank) ---
      const finBaseZ = -halfL + 0.26;
      const finBaseY = deckYAt(0, finBaseZ + 0.65) - 0.06;
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0);
      finShape.lineTo(P.finLen, 0);
      finShape.lineTo(P.finLen * 0.42, P.finH);
      finShape.lineTo(0.08, P.finH * 0.92);
      finShape.closePath();

      const finGeo = new THREE.ExtrudeGeometry(finShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2
      });
      finGeo.translate(0, 0, -0.07);
      // Rotate so shape X runs forward (+Z) and shape Y runs up (+Y)
      finGeo.rotateY(-Math.PI * 0.5);
      finGeo.translate(0, finBaseY, finBaseZ);
      bHull.push(finGeo);

      // Orange trim tab / tip cap on tail fin
      bPatchOchre.push(placed(
        new THREE.BoxGeometry(0.17, 0.22, P.finLen * 0.34),
        [0, finBaseY + P.finH * 0.82, finBaseZ + P.finLen * 0.28],
        [0.14, 0, 0]
      ));
      // Fin root reinforcing gussets
      for (const side of [-1, 1]) {
        bDark.push(placed(new THREE.BoxGeometry(0.08, 0.12, P.finLen * 0.82), [side * 0.11, finBaseY + 0.08, finBaseZ + P.finLen * 0.46]));
      }

      // --- 10. Whip antenna with coiled spring base & glowing orange tip light ---
      const antX = -P.halfW * 0.36;
      const antZ = P.tankZ + 0.55;
      const antY = deckYAt(antX, antZ) + 0.02;
      const antLen = 2.05;
      bDark.push(placed(new THREE.CylinderGeometry(0.06, 0.08, 0.10, 8), [antX, antY + 0.04, antZ]));
      bMetal.push(placed(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 8), [antX, antY + 0.14, antZ]));
      // Slightly swept-back flexible whip mast (segmented slight curve)
      const antTip = [antX - 0.12, antY + antLen, antZ - 0.46];
      const antMid = [antX - 0.03, antY + antLen * 0.52, antZ - 0.14];
      addStrut(bMetal, [antX, antY + 0.18, antZ], antMid, 0.015, 6);
      addStrut(bMetal, antMid, antTip, 0.009, 6);

      const antennaBulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), M.antennaLight);
      antennaBulb.position.set(...antTip);
      bodyGroup.add(antennaBulb);

      // --- 11. Four-nozzle RCS thruster clusters at nose and tail corners ---
      const addRCSCluster = (x, y, z, sideSign, foreSign) => {
        // Mounting housing block
        bDark.push(placed(new THREE.BoxGeometry(0.24, 0.20, 0.28), [x, y, z]));
        // 4 small conical thruster nozzles: outward, up, down, and fore/aft
        const dirs = [
          [sideSign, 0, 0],
          [0, 1, 0],
          [0, -1, 0],
          [0, 0, foreSign]
        ];
        for (const d of dirs) {
          const v = new THREE.Vector3(...d);
          const pos = new THREE.Vector3(x, y, z).addScaledVector(v, 0.15);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), v);
          const nozzle = new THREE.ConeGeometry(0.052, 0.12, 8, 1, true);
          nozzle.applyMatrix4(new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1)));
          bMetal.push(nozzle);
        }
      };
      // Nose corners
      const noseP = hullProfile(0.84);
      const noseY = noseP.botY + (noseP.topY - noseP.botY) * 0.42;
      for (const side of [-1, 1]) {
        addRCSCluster(side * (noseP.w - 0.04), noseY, noseP.z, side, 1);
      }
      // Tail corners
      const tailP = hullProfile(0.09);
      const tailY = tailP.botY + (tailP.topY - tailP.botY) * 0.48;
      for (const side of [-1, 1]) {
        addRCSCluster(side * (tailP.w - 0.04), tailY, tailP.z, side, -1);
      }

      // Nav lights (port = red on +X or -X; standard aerospace: left/port = red, right/starboard = green)
      // Facing +Z (nose): left/port is +X, right/starboard is -X.
      const navP = hullProfile(0.42);
      const navY = navP.botY + (navP.topY - navP.botY) * 0.28;
      const navMeshes = [];
      for (const [side, mat] of [[1, M.navRed], [-1, M.navGreen]]) {
        const nx = side * (navP.w + 0.06);
        bDark.push(placed(new THREE.BoxGeometry(0.12, 0.10, 0.20), [nx - side * 0.04, navY, navP.z]));
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mat);
        bulb.position.set(nx + side * 0.01, navY, navP.z + 0.04);
        bodyGroup.add(bulb);
        navMeshes.push(bulb);
      }

      // --- 12. Main engine bell at the rear with glowing throat & plumbing ---
      const engY = 0.08;
      const engZ = -halfL;
      // Bulkhead heat ring & gimbal collar
      bDark.push(placed(new THREE.CylinderGeometry(0.76, 0.84, 0.28, 20), [0, engY, engZ - 0.06], [Math.PI * 0.5, 0, 0]));
      bMetal.push(placed(new THREE.TorusGeometry(0.56, 0.06, 8, 20), [0, engY, engZ - 0.22]));

      // Lathe engine bell profile
      const bellPts = [
        new THREE.Vector2(0.28, 0.0),
        new THREE.Vector2(0.23, 0.14),
        new THREE.Vector2(0.36, 0.36),
        new THREE.Vector2(0.54, 0.68),
        new THREE.Vector2(0.68, 1.02),
        new THREE.Vector2(0.72, 1.18)
      ];
      const mainBellGeo = new THREE.LatheGeometry(bellPts, 24);
      mainBellGeo.rotateX(-Math.PI * 0.5);
      const mainBell = new THREE.Mesh(mainBellGeo, M.engineBell);
      mainBell.position.set(0, engY, engZ - 0.14);
      mainBell.castShadow = true;
      mainBell.receiveShadow = true;
      bodyGroup.add(mainBell);

      // Exterior cooling bands + turbopump exhaust pipe around main engine
      for (const [r, dz] of [[0.44, 0.52], [0.60, 0.86], [0.71, 1.14]]) {
        bMetal.push(placed(new THREE.TorusGeometry(r, 0.024, 6, 20), [0, engY, engZ - 0.14 - dz]));
      }
      addStrut(bCopper, [0.42, engY + 0.42, engZ - 0.08], [0.52, engY + 0.14, engZ - 0.54], 0.052, 8);
      addStrut(bCopper, [-0.42, engY + 0.34, engZ - 0.08], [-0.48, engY + 0.06, engZ - 0.48], 0.044, 8);

      // Glowing engine throat core inside bell
      const mainThroat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.32, 0.38, 16),
        M.engineGlow
      );
      mainThroat.rotation.x = Math.PI * 0.5;
      mainThroat.position.set(0, engY, engZ - 0.42);
      bodyGroup.add(mainThroat);

      // --- 13. Three sturdy animated landing legs with articulated pads ---
      const legJoints = [];
      const buildLandingLeg = (cfg) => {
        const { x, z, isNose, splayOut, foldAxis, foldAngle } = cfg;
        const mountY = bellyYAt(x, z) + 0.08;
        const hip = new THREE.Group();
        hip.position.set(x, mountY, z);
        bodyGroup.add(hip);

        // Housing bracket bolted onto belly
        bDark.push(placed(new THREE.BoxGeometry(0.32, 0.18, 0.36), [x, mountY + 0.04, z]));

        const legPivot = new THREE.Group();
        hip.add(legPivot);

        const legLen = P.legReachY;
        const legPartsDark = [];
        const legPartsMetal = [];

        // Upper heavy A-frame housing + hydraulic shock cylinder
        legPartsDark.push(placed(new THREE.CylinderGeometry(0.085, 0.072, legLen * 0.56, 10), [0, -legLen * 0.28, 0]));
        legPartsMetal.push(placed(new THREE.CylinderGeometry(0.052, 0.050, legLen * 0.50, 10), [0, -legLen * 0.72, 0]));
        // Side diagonal bracing struts
        addStrut(legPartsDark, [0, -0.05, 0.14], [0, -legLen * 0.52, 0], 0.032, 6);
        addStrut(legPartsDark, [0, -0.05, -0.14], [0, -legLen * 0.52, 0], 0.032, 6);
        // Shock collar ring
        legPartsMetal.push(placed(new THREE.CylinderGeometry(0.105, 0.105, 0.08, 10), [0, -legLen * 0.54, 0]));

        const legDarkMesh = mergeBucket(legPartsDark, M.darkMetal);
        const legMetalMesh = mergeBucket(legPartsMetal, M.bareMetal);
        legPivot.add(legDarkMesh, legMetalMesh);

        // Articulated foot pad at tip of strut
        const padPivot = new THREE.Group();
        padPivot.position.set(0, -legLen * 0.98, 0);
        legPivot.add(padPivot);

        const padDark = [];
        const padMetal = [];
        padMetal.push(placed(new THREE.SphereGeometry(0.075, 8, 8), [0, 0, 0]));
        padDark.push(placed(new THREE.CylinderGeometry(0.24, 0.34, 0.09, 10), [0, -0.06, 0]));
        // Rubberized grip ribs under pad
        padDark.push(placed(new THREE.BoxGeometry(0.56, 0.04, 0.10), [0, -0.105, 0]));
        padDark.push(placed(new THREE.BoxGeometry(0.10, 0.04, 0.56), [0, -0.105, 0]));
        padPivot.add(mergeBucket(padDark, M.darkMetal), mergeBucket(padMetal, M.bareMetal));

        // Base deployed orientation (splayed outward for sturdy stance)
        const depRotX = isNose ? 0.20 : -0.12;
        const depRotZ = isNose ? 0 : splayOut;

        legJoints.push({
          legPivot,
          padPivot,
          isNose,
          depRotX,
          depRotZ,
          foldAxis,
          foldAngle
        });
      };

      // Nose leg (folds forward/aft tucked flat under chin)
      buildLandingLeg({
        x: 0,
        z: halfL * 0.52,
        isNose: true,
        splayOut: 0,
        foldAxis: 'x',
        foldAngle: 1.56
      });
      // Port & Starboard main aft legs (splay outward, fold inward/up against belly)
      buildLandingLeg({
        x: P.legSpreadX * 0.72,
        z: -halfL * 0.44,
        isNose: false,
        splayOut: 0.28,
        foldAxis: 'z',
        foldAngle: -1.46
      });
      buildLandingLeg({
        x: -P.legSpreadX * 0.72,
        z: -halfL * 0.44,
        isNose: false,
        splayOut: -0.28,
        foldAxis: 'z',
        foldAngle: 1.46
      });

      // --- 14. Two ~7 m Orange Side Boosters + Heavy Hinged Clamp Arms ---
      const clampArms = [];
      const boosterGroups = [];
      const boosterThroats = [];

      for (const side of [-1, 1]) {
        const attachZ_F = 1.15;
        const attachZ_A = -2.25;
        const pF = hullProfile((attachZ_F + halfL) / P.length);
        const pA = hullProfile((attachZ_A + halfL) / P.length);

        const hullMountX_F = side * (pF.w - 0.12);
        const hullMountX_A = side * (pA.w - 0.12);
        const mountY = 0.08;

        // Heavy hinged clamp arm assemblies at forward & aft stations (stay on hull, swing open/closed!)
        for (const [zPos, hx] of [[attachZ_F, hullMountX_F], [attachZ_A, hullMountX_A]]) {
          // Hull-side heavy hinge block
          bDark.push(placed(new THREE.BoxGeometry(0.28, 0.42, 0.42), [hx, mountY, zPos]));
          bMetal.push(placed(new THREE.CylinderGeometry(0.06, 0.06, 0.50, 8), [hx + side * 0.08, mountY, zPos], [Math.PI * 0.5, 0, 0]));

          const armSpan = Math.abs(P.boosterX - Math.abs(hx)) - P.boosterR * 0.85;
          // Upper & lower hinged jaws per clamp station
          for (const jawSign of [1, -1]) {
            const jawPivot = new THREE.Group();
            jawPivot.position.set(hx + side * 0.08, mountY + jawSign * 0.16, zPos);
            bodyGroup.add(jawPivot);

            const jDark = [];
            const jMetal = [];
            // Main reach beam out toward booster
            const midX = side * (armSpan * 0.52);
            const tipX = side * (armSpan + P.boosterR * 0.88);
            const curveY = jawSign * (P.boosterR * 0.78);
            addStrut(jDark, [0, 0, 0], [midX, jawSign * 0.24, 0], 0.068, 8);
            addStrut(jDark, [midX, jawSign * 0.24, 0], [tipX, curveY, 0], 0.062, 8);
            // Curved clamping cradle shoe gripping booster barrel
            const shoeX = side * (armSpan + P.boosterR * 0.92);
            jMetal.push(placed(
              new THREE.TorusGeometry(P.boosterR + 0.055, 0.052, 8, 12, Math.PI * 0.62),
              [shoeX, -jawSign * 0.16, 0],
              [0, 0, jawSign > 0 ? (side > 0 ? 0.35 : Math.PI - 0.35 - Math.PI * 0.62) : (side > 0 ? -Math.PI * 0.62 - 0.35 : Math.PI + 0.35)]
            ));
            // Hydraulic piston rod
            jMetal.push(placed(new THREE.CylinderGeometry(0.032, 0.032, armSpan * 0.6, 8), [midX * 0.65, -jawSign * 0.04, 0.09], [0, 0, Math.PI * 0.5]));
            jawPivot.add(mergeBucket(jDark, M.darkMetal), mergeBucket(jMetal, M.bareMetal));

            clampArms.push({
              pivot: jawPivot,
              side,
              jawSign,
              closedRotZ: 0,
              openRotZ: side * jawSign * 0.54 // swings wide open when boosters detached
            });
          }
        }

        // The 7 m cylindrical orange booster itself
        const bGroup = new THREE.Group();
        const bBaseX = side * P.boosterX;
        const bCenterZ = -0.58;
        bGroup.position.set(bBaseX, mountY, bCenterZ);
        bodyGroup.add(bGroup);

        const bodyLen = P.boosterLen - 1.55; // barrel length excluding nose cone & engine bell
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(P.boosterR, P.boosterR, bodyLen, 22),
          M.boosterOrange
        );
        barrel.rotation.x = Math.PI * 0.5;
        barrel.castShadow = true;
        barrel.receiveShadow = true;
        bGroup.add(barrel);

        const bPartsDark = [];
        const bPartsMetal = [];
        const bPartsCopper = [];
        const bPartsOchre = [];

        // Slightly rounded nose cone + tip cap
        const noseLen = 1.05;
        const noseCone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, P.boosterR, noseLen, 20),
          M.boosterOrange
        );
        noseCone.rotation.x = Math.PI * 0.5;
        noseCone.position.z = bodyLen * 0.5 + noseLen * 0.5;
        noseCone.castShadow = true;
        noseCone.receiveShadow = true;
        bGroup.add(noseCone);

        bPartsDark.push(placed(new THREE.SphereGeometry(0.115, 12, 8), [0, 0, bodyLen * 0.5 + noseLen]));
        bPartsMetal.push(placed(new THREE.TorusGeometry(P.boosterR + 0.015, 0.025, 6, 20), [0, 0, bodyLen * 0.5]));
        bPartsMetal.push(placed(new THREE.TorusGeometry(P.boosterR + 0.015, 0.025, 6, 20), [0, 0, -bodyLen * 0.5]));

        // Exposed external feed pipe, manifolds & pressure valves along outer/top flank
        const pAng = side > 0 ? 0.55 : Math.PI - 0.55;
        const px = Math.cos(pAng) * (P.boosterR + 0.075);
        const py = Math.sin(pAng) * (P.boosterR + 0.075);
        addStrut(bPartsCopper, [px, py, bodyLen * 0.36], [px, py, -bodyLen * 0.46], 0.044, 8);
        addStrut(bPartsMetal, [px * 0.85, py + 0.08, bodyLen * 0.14], [px * 0.85, py + 0.08, -bodyLen * 0.42], 0.028, 6);

        // Pipe clamps & handwheel valves along the booster flank
        for (const vz of [bodyLen * 0.22, -0.18, -bodyLen * 0.30]) {
          bPartsDark.push(placed(new THREE.BoxGeometry(0.12, 0.12, 0.14), [px, py, vz]));
          bPartsOchre.push(placed(new THREE.TorusGeometry(0.068, 0.016, 6, 10), [px + side * 0.07, py + 0.04, vz], [0, Math.PI * 0.5, 0]));
        }
        // Small spherical pressurant bottle strapped near aft skirt
        bPartsMetal.push(placed(new THREE.SphereGeometry(0.18, 12, 10), [side * (P.boosterR + 0.06), -0.18, -bodyLen * 0.34]));

        // Aft engine skirt + booster engine bell
        bPartsDark.push(placed(new THREE.CylinderGeometry(P.boosterR * 0.96, P.boosterR * 0.82, 0.34, 18), [0, 0, -bodyLen * 0.5 - 0.16], [Math.PI * 0.5, 0, 0]));

        const bBellPts = [
          new THREE.Vector2(0.17, 0.0),
          new THREE.Vector2(0.15, 0.10),
          new THREE.Vector2(0.28, 0.32),
          new THREE.Vector2(0.42, 0.64),
          new THREE.Vector2(0.46, 0.78)
        ];
        const bBellGeo = new THREE.LatheGeometry(bBellPts, 18);
        bBellGeo.rotateX(-Math.PI * 0.5);
        const bBell = new THREE.Mesh(bBellGeo, M.engineBell);
        bBell.position.set(0, 0, -bodyLen * 0.5 - 0.24);
        bBell.castShadow = true;
        bGroup.add(bBell);

        const bThroat = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.22, 0.28, 12),
          M.engineGlow
        );
        bThroat.rotation.x = Math.PI * 0.5;
        bThroat.position.set(0, 0, -bodyLen * 0.5 - 0.44);
        bGroup.add(bThroat);
        boosterThroats.push(bThroat);

        bGroup.add(
          mergeBucket(bPartsDark, M.darkMetal),
          mergeBucket(bPartsMetal, M.bareMetal),
          mergeBucket(bPartsCopper, M.copperPipe),
          mergeBucket(bPartsOchre, M.patchOchre)
        );

        boosterGroups.push({ group: bGroup, side, baseX: bBaseX, baseY: mountY, baseZ: bCenterZ });
      }

      // --- 15. Merge hull & detail buckets into clean meshes ---
      const addIf = (m) => { if (m) bodyGroup.add(m); };
      addIf(mergeBucket(bHull, M.hull, true, true, true));
      addIf(mergeBucket(bHeat, M.heatShield, true, true, true));
      addIf(mergeBucket(bDark, M.darkMetal, true, true));
      addIf(mergeBucket(bMetal, M.bareMetal, true, true));
      addIf(mergeBucket(bCopper, M.copperPipe, true, true));
      addIf(mergeBucket(bPatchSage, M.patchSage, true, true));
      addIf(mergeBucket(bPatchOchre, M.patchOchre, true, true));
      addIf(mergeBucket(bPatchSteel, M.patchSteel, true, true));
      addIf(mergeBucket(bInterior, M.interiorTrim, false, true));
      addIf(mergeBucket(bSeat, M.seatFabric, false, true));
      addIf(mergeBucket(bGlass, M.canopyGlass, false, false));

      // --- 16. Local night-mode interior & accent lights (attached to model) ---
      const cockpitLight = new THREE.PointLight(0xffb45c, 0, 5.5, 1.8);
      cockpitLight.position.set(0, cBaseY + cH * 0.62, cZ + 0.10);
      bodyGroup.add(cockpitLight);

      const engineLight = new THREE.PointLight(0xff6b24, 0, 7.0, 1.8);
      engineLight.position.set(0, engY, engZ - 1.35);
      bodyGroup.add(engineLight);

      const antennaPointLight = new THREE.PointLight(0xff7722, 0, 3.8, 2.0);
      antennaPointLight.position.set(...antTip);
      bodyGroup.add(antennaPointLight);

      // --- 17. Animation & state controller exposed on root.userData ---
      const state = {
        boostersAttached: opts.boosters !== undefined ? !!opts.boosters : true,
        legsDown: opts.legsDown !== undefined ? !!opts.legsDown : true,
        night: !!opts.night,
        // Smoothed 0..1 animation parameters
        legT: (opts.legsDown !== undefined ? !!opts.legsDown : true) ? 1 : 0,
        clampT: (opts.boosters !== undefined ? !!opts.boosters : true) ? 1 : 0, // 1 = clamped closed, 0 = open
        time: 0
      };

      // Resting height so pads touch Y = 0 when legs are deployed
      const deployedGroundY = P.bellyDrop + P.legReachY * 0.94 + 0.08;
      const stowedHoverY = P.bellyDrop + 1.15; // gentle hover height when legs folded up in viewer

      const applyTransforms = () => {
        // Ease legs (0 = folded snug, 1 = deployed)
        const lt = state.legT * state.legT * (3 - 2 * state.legT);
        for (const j of legJoints) {
          if (j.foldAxis === 'x') {
            j.legPivot.rotation.x = THREE.MathUtils.lerp(j.foldAngle, j.depRotX, lt);
            j.legPivot.rotation.z = 0;
            j.padPivot.rotation.x = -j.legPivot.rotation.x * lt;
          } else {
            j.legPivot.rotation.x = THREE.MathUtils.lerp(0.18, j.depRotX, lt);
            j.legPivot.rotation.z = THREE.MathUtils.lerp(j.foldAngle, j.depRotZ, lt);
            j.padPivot.rotation.z = -j.legPivot.rotation.z * lt;
            j.padPivot.rotation.x = -j.legPivot.rotation.x * lt;
          }
        }
        // Subtle hull altitude shift between landed on pads vs. flight-ready hover
        bodyGroup.position.y = THREE.MathUtils.lerp(stowedHoverY, deployedGroundY, lt);

        // Clamp arms swing closed (1) or open (0); boosters slide out & hide when detached
        const ct = state.clampT * state.clampT * (3 - 2 * state.clampT);
        // Clamps close during second half of attach animation (0.35 -> 1.0)
        const jawClose = THREE.MathUtils.clamp((ct - 0.25) / 0.75, 0, 1);
        for (const arm of clampArms) {
          arm.pivot.rotation.z = THREE.MathUtils.lerp(arm.openRotZ, arm.closedRotZ, jawClose);
        }
        // Boosters slide outward and drop slightly as they detach
        const slideOut = 1 - THREE.MathUtils.clamp(ct / 0.65, 0, 1);
        const visible = ct > 0.02;
        for (const b of boosterGroups) {
          b.group.visible = visible;
          b.group.position.x = b.baseX + b.side * slideOut * 1.45;
          b.group.position.y = b.baseY - slideOut * 0.32;
          b.group.rotation.z = -b.side * slideOut * 0.14;
        }
      };

      const applyLighting = (tSec = 0) => {
        const isNight = state.night;
        const pulse = 0.85 + 0.15 * Math.sin(tSec * 3.8);
        const antBlink = isNight ? (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(tSec * 2.6), 2)) : 0.35;

        M.dashMat.emissiveIntensity = isNight ? 1.85 : 0.35;
        M.engineGlow.emissiveIntensity = (isNight ? 3.2 : 1.1) * pulse;
        M.antennaLight.emissiveIntensity = isNight ? 3.4 * antBlink : 0.7;
        M.navRed.emissiveIntensity = isNight ? 2.8 : 0.45;
        M.navGreen.emissiveIntensity = isNight ? 2.8 : 0.45;

        cockpitLight.intensity = isNight ? 3.4 : 0.0;
        engineLight.intensity = isNight ? 4.2 * pulse : 0.0;
        antennaPointLight.intensity = isNight ? 1.8 * antBlink : 0.0;
      };

      applyTransforms();
      applyLighting(0);

      root.userData = {
        variant: P.name,
        lengthMeters: P.length,
        setBoosters(attached) { state.boostersAttached = !!attached; },
        setLegsDown(down) { state.legsDown = !!down; },
        setNight(isNight) {
          state.night = !!isNight;
          applyLighting(state.time);
        },
        update(dt) {
          state.time += dt;
          const legTarget = state.legsDown ? 1 : 0;
          const clampTarget = state.boostersAttached ? 1 : 0;
          const speed = 2.6;
          if (Math.abs(state.legT - legTarget) > 0.0005) {
            state.legT += Math.sign(legTarget - state.legT) * Math.min(Math.abs(legTarget - state.legT), dt * speed);
            applyTransforms();
          }
          if (Math.abs(state.clampT - clampTarget) > 0.0005) {
            state.clampT += Math.sign(clampTarget - state.clampT) * Math.min(Math.abs(clampTarget - state.clampT), dt * (speed * 0.85));
            applyTransforms();
          }
          applyLighting(state.time);
        },
        dispose() {
          root.traverse((o) => {
            if (o.isMesh && o.geometry) o.geometry.dispose();
          });
          M.dashMat.dispose();
          M.engineGlow.dispose();
          M.antennaLight.dispose();
          M.navRed.dispose();
          M.navGreen.dispose();
        }
      };

      return root;
    }

    // =========================================================================
    //  STANDALONE VIEWER STAGE (ground disc, sky/sun/shadows, OrbitControls, UI)
    // =========================================================================
    const host = document.getElementById('canvas-host');
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcbd9e4);
    scene.fog = new THREE.FogExp2(0xcbd9e4, 0.011);

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 220);
    camera.position.set(10.5, 5.4, 11.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 1.9, 0.1);
    controls.minDistance = 4.2;
    controls.maxDistance = 32;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    // Soft sky hemisphere + warm sun with shadows + subtle rim fill
    const hemiLight = new THREE.HemisphereLight(0xdbe9f6, 0x8a7964, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    sunLight.position.set(14, 21, 13);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 55;
    const d = 11;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x9fc2e6, 0.45);
    rimLight.position.set(-14, 8, -12);
    scene.add(rimLight);

    // Procedural weathered landing pad ground disc
    const makePadTexture = () => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1024;
      const ctx = c.getContext('2d');
      const cx = 512, cy = 512;

      // Dusty warm concrete/gravel base
      const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 512);
      g.addColorStop(0, '#9a8f7e');
      g.addColorStop(0.62, '#857a69');
      g.addColorStop(0.88, '#6f6556');
      g.addColorStop(1, '#5d5548');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 1024);

      // Grain & subtle exhaust scorch in center
      for (let i = 0; i < 4200; i++) {
        const x = Math.random() * 1024, y = Math.random() * 1024;
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,245,230,0.06)' : 'rgba(35,28,22,0.08)';
        ctx.fillRect(x, y, 3, 3);
      }
      const scorch = ctx.createRadialGradient(cx, cy + 120, 10, cx, cy + 120, 190);
      scorch.addColorStop(0, 'rgba(34, 28, 24, 0.34)');
      scorch.addColorStop(1, 'rgba(34, 28, 24, 0)');
      ctx.fillStyle = scorch;
      ctx.fillRect(0, 0, 1024, 1024);

      // Painted pad ring & compass ticks (subtle, worn)
      ctx.strokeStyle = 'rgba(232, 206, 152, 0.46)';
      ctx.lineWidth = 10;
      ctx.setLineDash([42, 22]);
      ctx.beginPath();
      ctx.arc(cx, cy, 310, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(224, 128, 62, 0.42)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 342, 0, Math.PI * 2);
      ctx.stroke();

      // Centerline cross
      ctx.strokeStyle = 'rgba(235, 222, 198, 0.25)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 260, cy); ctx.lineTo(cx + 260, cy);
      ctx.moveTo(cx, cy - 260); ctx.lineTo(cx, cy + 260);
      ctx.stroke();

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };

    const groundMat = new THREE.MeshStandardMaterial({
      map: makePadTexture(),
      roughness: 0.92,
      metalness: 0.04
    });
    const groundDisc = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.4, 0.35, 64), groundMat);
    groundDisc.position.y = -0.175;
    groundDisc.receiveShadow = true;
    scene.add(groundDisc);

    // Subtle night starfield dome (shown only in Night mode)
    const starPositions = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.12 + Math.random() * 0.88);
      const r = 95;
      starPositions[i * 3]     = r * Math.sin(ph) * Math.cos(th);
      starPositions[i * 3 + 1] = r * Math.cos(ph);
      starPositions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xf7efe0, size: 0.55, sizeAttenuation: true, transparent: true, opacity: 0.85 })
    );
    stars.visible = false;
    scene.add(stars);

    // --- Viewer state & variant switching ---
    const uiState = {
      variant: 'A',
      boosters: true,
      legsDown: true,
      night: false
    };

    const VARIANT_DESCS = {
      A: '<strong>Variant A — Chunky / Rounded:</strong> Plump hand-riveted lifting body, cozy rounded canopy brow, and sturdy wide-set gear.',
      B: '<strong>Variant B — Flatter / Wider:</strong> Broad pancake lifting-body chines, lower dorsal deck, and wide-stance landing struts.',
      C: '<strong>Variant C — Taller / Big Canopy:</strong> High-headroom hull with a roomy glasshouse skylight canopy and upright stance.'
    };

    let currentWedge = null;

    const updateStats = () => {
      if (!currentWedge) return;
      let tris = 0;
      let meshes = 0;
      currentWedge.traverse((o) => {
        if (o.isMesh && o.geometry) {
          meshes++;
          const g = o.geometry;
          tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
        }
      });
      document.getElementById('stat-len').textContent = `${currentWedge.userData.lengthMeters.toFixed(1)} m`;
      document.getElementById('stat-tris').textContent = Math.round(tris).toLocaleString();
      document.getElementById('stat-meshes').textContent = String(meshes);
    };

    const loadVariant = (v) => {
      uiState.variant = v;
      if (currentWedge) {
        scene.remove(currentWedge);
        currentWedge.userData.dispose();
      }
      currentWedge = buildWedge(v, {
        boosters: uiState.boosters,
        legsDown: uiState.legsDown,
        night: uiState.night
      });
      scene.add(currentWedge);
      document.getElementById('variant-desc').innerHTML = VARIANT_DESCS[v];
      updateStats();
    };

    const applyDayNightStage = () => {
      const n = uiState.night;
      const skyHex = n ? 0x0b101b : 0xcbd9e4;
      scene.background.setHex(skyHex);
      scene.fog.color.setHex(skyHex);
      scene.fog.density = n ? 0.008 : 0.011;

      hemiLight.color.setHex(n ? 0x3b5378 : 0xdbe9f6);
      hemiLight.groundColor.setHex(n ? 0x1a1612 : 0x8a7964);
      hemiLight.intensity = n ? 0.34 : 1.05;

      sunLight.color.setHex(n ? 0x8fb0e0 : 0xfff1dc);
      sunLight.intensity = n ? 0.42 : 2.35;
      sunLight.position.set(n ? -12 : 14, n ? 18 : 21, n ? -10 : 13);

      rimLight.intensity = n ? 0.22 : 0.45;
      stars.visible = n;
      renderer.toneMappingExposure = n ? 1.18 : 1.06;

      if (currentWedge) currentWedge.userData.setNight(n);
    };

    // Wire HUD controls
    document.querySelectorAll('[data-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-variant]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        loadVariant(btn.dataset.variant);
      });
    });

    const btnBoosters = document.getElementById('btn-boosters');
    const pillBoosters = document.getElementById('pill-boosters');
    btnBoosters.addEventListener('click', () => {
      uiState.boosters = !uiState.boosters;
      btnBoosters.classList.toggle('active', uiState.boosters);
      pillBoosters.textContent = uiState.boosters ? 'ON' : 'OFF';
      if (currentWedge) currentWedge.userData.setBoosters(uiState.boosters);
    });

    const btnLegs = document.getElementById('btn-legs');
    const pillLegs = document.getElementById('pill-legs');
    btnLegs.addEventListener('click', () => {
      uiState.legsDown = !uiState.legsDown;
      btnLegs.classList.toggle('active', uiState.legsDown);
      pillLegs.textContent = uiState.legsDown ? 'DOWN' : 'UP';
      if (currentWedge) currentWedge.userData.setLegsDown(uiState.legsDown);
    });

    const btnNight = document.getElementById('btn-night');
    const pillNight = document.getElementById('pill-night');
    btnNight.addEventListener('click', () => {
      uiState.night = !uiState.night;
      btnNight.classList.toggle('active', uiState.night);
      pillNight.textContent = uiState.night ? 'NIGHT' : 'DAY';
      applyDayNightStage();
    });

    // Initial load
    loadVariant('A');
    applyDayNightStage();

    // Resize & animation loop
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const clock = new THREE.Clock();
    const tick = () => {
      requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (currentWedge) currentWedge.userData.update(dt);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();
  </script>
</body>
</html>
```

### Summary
- Created standalone look-test viewer `wedge-lab.html` using Three.js 0.187 (ES module import map), `OrbitControls`, a weathered landing-pad ground disc, soft hemisphere + shadow-casting sun lighting, and a night starfield toggle.
- Implemented self-contained `export function buildWedge(variant, opts)` with zero page globals, a single shared procedural canvas texture/material set (riveted cream hull + bump + vertex edge wear, ceramic heat-shield tiles, brushed stenciled fuel tank, hazard-striped orange boosters, and illuminated cockpit dash), and merged geometry buckets staying well below the 60k triangle budget (~14k–16k triangles including both boosters).
- Built all required Wedge details across Variants **A** (chunky/rounded), **B** (flatter/wider lifting body), and **C** (taller with a larger skylight canopy): mismatched bolted patch panels, exposed strapped dorsal fuel tank with copper feed lines, four-nozzle RCS clusters at all four nose/tail corners, whip antenna with pulsing orange tip light, three animated folding landing legs with leveling pads, framed cockpit with visible seats/stick/dash, dorsal tail fin, rear main engine bell with glowing throat, and two ~7 m orange side boosters held by animated hinged clamp arms that swing open/closed when toggled.
- Night mode activates cockpit interior glow, red/green nav lights, pulsing antenna beacon, and pulsing engine throat glows.

END OF ROUND 15