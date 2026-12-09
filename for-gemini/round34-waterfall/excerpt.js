// ===== 33l-land.js lines 45-55 (valleyAxisTh) =====
    const a = (88 - compassDeg) * DEG;
    return [r * Math.cos(a), r * Math.sin(a)];
  };

  const valleyAxisTh = (idx, t) => {
    const v = VAL[idx];
    return mod360(v[1] + v[4] * Math.sin(2.6 * Math.PI * t + v[5]) * ss(0.1, 0.4, t));
  };

  const valleyRT = (r, th) => {
    const t = r / R;

// ===== 33l-land.js lines 136-146 (LAKE_SPEC (the 3 lakes)) =====
  // Each basin's water level = rawHeight on the lake axis at its upper end - 1 m.
  // (Round 32) basins sit between the terrace steps; each dam is the terrace wall below it
  const LAKE_SPEC = [ // (Claude 12-08) smooth shoulder: ~25 m dams; the valley falls fast so the upper two are short
    { tTop: 0.56, tBot: 0.608, level: -132.4, crest: -130.4, damT: 0.608, hasCascade: true },
    { tTop: 0.68, tBot: 0.726, level: -192.7, crest: -190.7, damT: 0.726, hasCascade: true },
    { tTop: 0.82, tBot: 0.94, level: -277.0, crest: -275.0, damT: 0.94, hasCascade: false },
  ];
  const lakes = LAKE_SPEC.map((sp, id) => ({ id, ...sp }));

  // Helper: lake valley lateral coordinate for (r, th)
  const lakeLateral = (r, th) => {

// ===== 33z-zones.js lines 820-860 (the last dam (earth berm, bi === 2 branch)) =====
          const cTopX = mx + outX * 5.2, cTopZ = mz + outZ * 5.2;
          const cBotX = mx + outX * (5.2 + spillRun), cBotZ = mz + outZ * (5.2 + spillRun);
          const tx = (x1 - x0) / (segLen - 1.0 || 1), tz = (z1 - z0) / (segLen - 1.0 || 1);
          const hs = segLen * 0.52;
          const nx = outX * 0.33, ny = 0.94, nz = outZ * 0.33;
          const v0i = cascadeGeo.pushV(cTopX - tx * hs, spillTop, cTopZ - tz * hs, nx, ny, nz, 0, 0);
          const v1i = cascadeGeo.pushV(cTopX + tx * hs, spillTop, cTopZ + tz * hs, nx, ny, nz, 1, 0);
          const v2i = cascadeGeo.pushV(cBotX + tx * hs, spillBot, cBotZ + tz * hs, nx, ny, nz, 1, cardLen * 0.06);
          const v3i = cascadeGeo.pushV(cBotX - tx * hs, spillBot, cBotZ - tz * hs, nx, ny, nz, 0, cardLen * 0.06);
          cascadeGeo.addQuad(v0i, v1i, v2i, v3i);
          cascadeGeo.addQuad(v0i, v3i, v2i, v1i);
          foamGeo.addBox(cTopX, spillTop + 0.14, cTopZ, segLen, 0.36, 2.8, rot);
          foamGeo.addBox(mx + outX * (5.2 + spillRun * 0.52), (spillTop + spillBot) * 0.5 + 0.12, mz + outZ * (5.2 + spillRun * 0.52), segLen * 0.9, 0.24, 2.4, rot);
          foamGeo.addBox(cBotX + outX * 2.5, spillBot + 0.12, cBotZ + outZ * 2.5, segLen, 0.32, 6.2, rot);
        }
      } else {
        const wallTop = Math.max(gm + 1.0, b.crest);
        const bermOut = 14.0, bermIn = 10.0;
        const cL0 = [x0 - o0x * 3.2, wallTop, z0 - o0z * 3.2];
        const cL1 = [x1 - o1x * 3.2, wallTop, z1 - o1z * 3.2];
        const cR0 = [x0 + o0x * 3.2, wallTop, z0 + o0z * 3.2];
        const cR1 = [x1 + o1x * 3.2, wallTop, z1 + o1z * 3.2];
        const tOut0 = [x0 + o0x * (3.2 + bermOut), gm - 2.8, z0 + o0z * (3.2 + bermOut)];
        const tOut1 = [x1 + o1x * (3.2 + bermOut), gm - 2.8, z1 + o1z * (3.2 + bermOut)];
        const tIn0 = [x0 - o0x * (3.2 + bermIn), b.level - 2.0, z0 - o0z * (3.2 + bermIn)];
        const tIn1 = [x1 - o1x * (3.2 + bermIn), b.level - 2.0, z1 - o1z * (3.2 + bermIn)];
        addQuadOriented(damGeo, cL0, cR0, cR1, cL1, 0, 1, 0, grassTopCol);
        addQuadOriented(damGeo, cR0, tOut0, tOut1, cR1, outX * 0.35, 0.93, outZ * 0.35, grassTopCol, grassMidCol, grassMidCol, grassTopCol);
        addQuadOriented(damGeo, tIn0, cL0, cL1, tIn1, -outX * 0.35, 0.93, -outZ * 0.35, reedCol, grassTopCol, grassTopCol, reedCol);
        damGeo.addBox(mx, wallTop + 0.12, mz, segLen, 0.34, 4.8, rot, walkCol);
      }
    }

    // Soft light-green reed / meadow shore margin (~10 m wide) ringing each lake shore
    const addReedShoreEdge = (edgePts, inwardPts) => {
      for (let i = 0; i < edgePts.length - 1; i++) {
        const a = edgePts[i], c = edgePts[i + 1];
        const ai = inwardPts[i], ci = inwardPts[i + 1];
        const [au, av] = xzToUV(a.x, a.z);
        const [cu, cv] = xzToUV(c.x, c.z);
        if (Math.hypot((au + cu) * 0.5, (av + cv) * 0.5) > rDam - 8) continue;

// ===== 33z-zones.js lines 936-966 (cascMat + foamMat (you may reuse them)) =====
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % w, y = (i * 53) % h;
      g.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.65)" : "rgba(205,238,255,0.45)";
      g.fillRect(x, y, 3 + (i % 5), 24 + (i % 32));
    }
  });
  const cascMat = farLayer(new THREE.MeshStandardMaterial({
    map: cascTex, color: 0x9cd4ee, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.86,
  }), "cityZoneCascade", kU);
  const cascPrev = cascMat.onBeforeCompile;
  cascMat.onBeforeCompile = (sh, rr) => {
    cascPrev(sh, rr);
    sh.uniforms.uTime = cityU.uTime;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv.y -= uTime * 0.55;\n#endif");
  };
  registerMesh(new THREE.Mesh(cascadeGeo.toGeometry(), cascMat), 1, true);

  const foamMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xe6f3f8, roughness: 0.7, envMapIntensity: 0.25,
  }), "cityZoneFoam", kU);
  registerMesh(new THREE.Mesh(foamGeo.toGeometry(), foamMat), 0, true);

  // --- STREAM STEP CASCADES (forest & farm streams dropping down terrace steps 0.69 & 0.82) ---
  {
    const scPos = [], scNor = [], scUV = [], scIdx = [];
    const stFoamGeo = makeGeoBuilder(false);
    const sampleSt = (st, r) => {
      const f = (r - st.rSpring) / st.step;

// ===== 33z-zones.js lines 1068-1084 (the LIP PATH ring) =====
  const firebreakLines = []; // stored for 15 m tree exclusion

  // --- LIP PATH: ring just inside the lip (r = 2472 m) linking all 32 rim fin tops ---
  {
    const lipPts = [];
    const nLip = 256, rLip = 2472 * S;
    for (let i = 0; i < nLip; i++) {
      const a = (i / nLip) * Math.PI * 2;
      const u = Math.cos(a) * rLip, v = Math.sin(a) * rLip;
      lipPts.push({ u, v, y: H(u, v) + 0.16 });
    }
    pathGeo.addRibbon(lipPts, 4.2, true, false, pathCol, 0.05);
  }

  // --- (Claude 12-08) SKY WELL PLAZA RING: paved ring 25..60 m out from the rim, where the NW ridge arrives ---
  {
    const ringPts = [];

// ===== 33r-rim.js lines 10-30 (rim constants (lipY, yProm, PROM_W)) =====
  const { C, root, add, farLayer, kU, cityU, D, P } = ctx;
  const PI = Math.PI, PI2 = PI * 2;
  const RG = C.RG;
  const S = C.R / 360;
  const lipY = C.lipY;
  const yTop = lipY - 6 * S;      // right under the deck band (-345 at lipY=-320)
  const yEq = lipY - 50;          // continuous dome equator (-370 at lipY=-320)
  const yProm = lipY - 150;       // promenade deck (-470)
  const yIndBot = lipY - 200;     // bottom of industry + cooling ring (-400)
  const wallH = yTop - yProm;     // 125 m
  const indH = yProm - yIndBot;   // 50 m
  const FLOOR_H = 3.3;            // human-scale fixed floor height
  const PLAZA_H = 10.5;           // bottom 3 floors (shops / recessed plazas)
  const PROM_W = 30.0;            // promenade width (RG .. RG + 30)
  const N_FINS = 32;
  const FIN_STEP = PI2 / N_FINS;
  const AIR_HALF_W = 30.0;        // fin 1 total width ~60 m
  const AIR_GAP_A = AIR_HALF_W / RG;
  const SKY_FLOORS = [11, 21, 31]; // 3 open-air recessed sky streets

  // Local group aligned so +X = +u (airlock, angle 0), -Z = +CCW from +u

// ===== 33r-rim.js lines 70-90 (evalCanopy = the lower dome sheet profile) =====

  // ---------- Canopy Profile Curve (cubic Bezier, peak RG+45.1 at ~38% down) ----------
  // (Round 32) continuous dome lower half: vertical tangent at (RG+45, lipY-50) -> (RG+PROM_W, yProm)
  const evalCanopy = (s) => {
    const u = 1 - s, u2 = u * u, s2 = s * s;
    const rOff = u2 * u * 45 + 3 * u2 * s * 45 + 3 * u * s2 * 41 + s2 * s * PROM_W;
    const y = u2 * u * yEq + 3 * u2 * s * (yEq - 42) + 3 * u * s2 * (yProm + 32) + s2 * s * yProm;
    return [RG + rOff, y];
  };
  const sampleCanopy = (n) => {
    const pts = [];
    let arcLen = 0;
    for (let i = 0; i <= n; i++) {
      const [r, y] = evalCanopy(i / n);
      if (i > 0) arcLen += Math.hypot(r - pts[i - 1][0], y - pts[i - 1][1]);
      pts.push([r, y, arcLen]);
    }
    return pts;
  };
  const CANOPY_MID = sampleCanopy(16);
  const CANOPY_FAR = sampleCanopy(8);

// ===== 33r-rim.js lines 533-575 (the lip glass rail (make the gap for the falls here)) =====
  // (Round 32) Lip 1.1 m glass rail (gaps at the airlock and the 3 valley lookouts) + Emergency Seal shutter strip
  {
    const vSign = (P.x * D.y - P.y * D.x) >= 0 ? 1 : -1;
    const valLook = [[2, 7, 0.4], [168, 6, 2.1], [266, 5, 4.0]];
    const gaps = [];
    for (const [a0, ma, ph] of valLook) {
      const th = a0 + ma * Math.sin(2.6 * PI * 0.986 + ph);
      let ag = (((88 - th) % 360) + 360) % 360 * (PI / 180);
      if (vSign < 0) ag = (PI2 - ag) % PI2;
      const hw = 22.0 / RG;
      gaps.push([ag - hw, ag + hw]);
    }
    gaps.sort((a, b) => a[0] - b[0]);
    const airHalf = 11.5 / RG;
    const spans = [];
    let cur = airHalf;
    for (const [g0, g1] of gaps) {
      if (g0 > cur) spans.push([cur, g0]);
      cur = Math.max(cur, g1);
    }
    if (cur < PI2 - airHalf) spans.push([cur, PI2 - airHalf]);
    const bRail = makeBuilder();
    const bMetal = makeBuilder();
    for (const [a0, a1] of spans) {
      const segs = Math.max(8, Math.round(((a1 - a0) / PI2) * 256));
      bRail.addBand(RG - 0.5, lipY + 0.05, RG - 0.5, lipY + 1.08, segs, a0, a1, false, 0, 0.14);
      bMetal.addBand(RG - 0.58, lipY + 1.08, RG - 0.42, lipY + 1.14, segs, a0, a1, false);
      bMetal.addBand(RG - 0.65, lipY, RG - 0.35, lipY + 0.10, segs, a0, a1, false);
    }
    bMetal.addBand(RG + 0.35, lipY - 2.35, RG + 0.35, lipY - 0.35, 256, 0, PI2, false);
    bMetal.addBand(RG + 0.35, lipY - 2.35, RG - 0.25, lipY - 2.35, 192, 0, PI2, false);
    bMetal.addBand(RG + 0.35, lipY - 0.35, RG - 0.25, lipY - 0.35, 192, 0, PI2, false);
    addRim(new THREE.Mesh(bRail.finish(), canopyMat), 1, sharedGroup);
    const sealMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0x22262e, roughness: 0.52, metalness: 0.78, side: THREE.DoubleSide,
    }), "rimLipSeal", kU);
    addRim(new THREE.Mesh(bMetal.finish(), sealMat), 0, sharedGroup);
  }

  // ============================================================================
  // 3. PROMENADE DECK, BIKE LANE, GLASS RAIL, TREES, LAMPS, BENCHES & SHUTTLES
  // ============================================================================
  const promMat = farLayer(new THREE.MeshStandardMaterial({

// ===== 33r-rim.js lines 657-700 (promenade trees/benches and the gap already left under the lake) =====
  // Promenade Trees, Benches & Lamp Posts (instanced around whole ring, mid/near)
  const trunkMat = farLayer(new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.9, metalness: 0.0 }), "rimTrunk", kU);
  const leafMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 }), "rimLeaf", kU);
  const darkMetalMat = farLayer(new THREE.MeshStandardMaterial({ color: 0x252930, roughness: 0.42, metalness: 0.78, side: THREE.DoubleSide }), "rimDarkMetal", kU);
  const lampHeadMat = farLayer(new THREE.MeshBasicMaterial({ color: 0xffdfaa, toneMapped: false }), "rimLampHead", kU);
  const benchMat = farLayer(new THREE.MeshStandardMaterial({ color: 0x85603e, roughness: 0.8, metalness: 0.1 }), "rimBench", kU);

  {
    const rProp = rng(2903);
    const propSpots = [];
    const N_SLOTS = 544; // ~29 m spacing around 15.7 km
    for (let i = 0; i < N_SLOTS; i++) {
      const a = (i / N_SLOTS) * PI2;
      // Skip fin bulkheads (Â±14 m regular, Â±38 m fin 1)
      let nearFin = false;
      const d0 = Math.min(a, PI2 - a) * RG;
      if (d0 < 38) nearFin = true;
      else {
        const modFin = ((a + FIN_STEP * 0.5) % FIN_STEP) - FIN_STEP * 0.5;
        if (Math.abs(modFin) * RG < 14) nearFin = true;
      }
      // (Claude 12-08) keep an ~80 m gap under the infinity lake's overflow (the future waterfall lands here)
      if (C.land) {
        const ga = ((88 - C.land.valleyAxisTh(2, 0.99)) * PI) / 180;
        if (Math.abs(Math.atan2(Math.sin(a - ga), Math.cos(a - ga))) * RG < 40) nearFin = true;
      }
      if (!nearFin) propSpots.push(a);
    }
    const N_P = propSpots.length;
    const trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 2.8, 6).translate(0, 1.4, 0), trunkMat, N_P);
    const leafIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1, 1).translate(0, 3.8, 0), leafMat, N_P);
    const lampPoleGeo = (() => {
      const b = makeBuilder();
      b.addBox(0, 2.4, 0, 0.18, 4.8, 0.18);
      b.addBox(-0.45, 4.7, 0, 1.0, 0.14, 0.16);
      return b.finish();
    })();
    const lampPostIM = new THREE.InstancedMesh(lampPoleGeo, darkMetalMat, N_P);
    const lampHeadIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 6, 4).translate(-0.85, 4.55, 0), lampHeadMat, N_P);
    const benchGeo = (() => {
      const b = makeBuilder();
      b.addBox(0, 0.48, 0, 0.65, 0.10, 2.2);
      b.addBox(-0.28, 0.80, 0, 0.10, 0.55, 2.2);
      b.addBox(0, 0.22, -0.85, 0.55, 0.44, 0.12);

// ===== 33g-skycity-gemini.js lines 3462-3466 (where buildZones is called (call buildWaterfall after it)) =====
      }
      C.rim = buildRim({ C, root, add, farLayer, kU, cityU, toXZ, D, P });
      C.boosters = buildBoosters({ C, root, add, farLayer, kU, cityU, toXZ, D, P, wellPtUV });
      if (C.clear) C.zones = buildZones({ C, root, add, farLayer, kU, cityU, toXZ, D, P, land });
      {

// ===== 33g-skycity-gemini.js lines 3601-3604 (per-frame updates (call your update next to C.zones?.update)) =====
        C.lampM.color.setRGB(1, 0.89, 0.69).multiplyScalar(0.25 + nightK * 2.5);
        C.rim?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z);
        C.boosters?.update(t, nightK, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z);
        C.zones?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z, far);

// ===== 30-lobby.js lines 418-446 (farLayer) =====
    const FAR_K = { value: 16 };
    const ALT_OFF_U = { value: ALT_OFF };
    const farLayer = (m, key, kU = FAR_K, fadeOuter = false) => {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uFarK = kU;
        sh.uniforms.uAltOff = ALT_OFF_U;
        sh.uniforms.uCamAlt = WX.U.alt;
        const v = "varying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;\nuniform float uFarK;\nuniform float uAltOff;";
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${v}`).replace("#include <project_vertex>", `
          vec4 hzL = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            hzL = instanceMatrix * hzL;
          #endif
          vec3 hzW = (modelMatrix * hzL).xyz;
          vHzD = distance(hzW, cameraPosition);
          vHzY = hzW.y + uAltOff;
          vHzXZ = hzW.xz;
          vec4 mvPosition = viewMatrix * vec4(cameraPosition + (hzW - cameraPosition) / uFarK, 1.0);
          gl_Position = projectionMatrix * mvPosition;`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uCamAlt;\nvarying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;`).replace("#include <fog_fragment>", `
          #ifdef FOG_EXP2
            float hzK = 1.0 - exp(-fogDensity * vHzD * 0.95 * exp(-max(0.0, vHzY + 300.0) / 3200.0));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hzK);
            gl_FragColor.a = 1.0 - smoothstep(0.7, 0.97, hzK);
          #endif
          ${fadeOuter ? "gl_FragColor.a *= (1.0 - smoothstep(36500.0, 41500.0, length(vHzXZ - vec2(0.0, 22.0)))) * (1.0 - smoothstep(3500.0, 6200.0, uCamAlt));" : ""}`);
      };
      m.customProgramCacheKey = () => key;
      m.blending = THREE.CustomBlending;

// ===== 10-core.js lines 331-360 (rng(seed) and canvasTex) =====
  function rng(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(Q.aniso, MAX_ANISO);
    return t;
  }
  // Textures every room may use; never disposed with a room.
  const shared = (t) => { t.userData.shared = true; return t; };
  const scaleUV = (geo, su, sv) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    return geo;
  };

  const glowTex = shared(canvasTex(256, 256, (g) => {
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);