// ===== 33g-skycity-gemini.js lines 16-60 (buildSkyCityG start: C, lipY, add(), toXZ, cityU) =====
  function buildSkyCityG(env) {
    const tBuild0 = performance.now();
    const { R, farLayer, hzHeight } = env;
    const C = (() => {
      const bx = -3400 + 19, bz = -600 - 31, bl = Math.hypot(bx, bz);
      const x = -19 + (bx / bl) * 15000, z = 31 + (bz / bl) * 15000;
      let top = -Infinity;
      for (let a = 0; a < Math.PI * 2; a += 0.3) for (const rr of [0, 800, 1600]) top = Math.max(top, hzHeight(x + Math.cos(a) * rr, z + Math.sin(a) * rr));
      return { x, y: Math.max(4000, top + 1300), z, R: 1500 };
    })();
    const S = C.R / 360;
    // (Claude 12-08, mound round stage 1) The deck grows to RG 2500 m (5 km across). C.R stays 1500 = the old
    // layout's radius (its filler districts go in stage 2). Ground inside C.R is untouched, so Steven's district
    // (Sky Well, Well Tower apartment, Wedge pad, core towers) does not move. Outside C.R the new land falls away
    // MH metres to the lip (snow-globe mound, held level under the kept district).
    C.RG = 2500; C.MH = 320; C.lipY = -C.MH;
    const moundY = (r) => {
      if (r <= C.R) return 0;
      const t = Math.min(1, (r - C.R) / (C.RG - C.R));
      return -C.MH * t * t * (3 - t) * 0.5; // flat where it meets the old ground
    };
    C.moundY = moundY;
    // (Claude 12-08, stage 2) Old filler districts off (Steven: scrap them); ?filler=1 brings them back.
    C.clear = !/[?&]filler=1/.test(location.search);
    C.domeH = 1420; // dome height over the lip: top stays at +1.1 km over the centre, ~400 m clear over the 700 m spire
    const kU = { value: 16 };
    const root = new THREE.Group();
    root.position.set(C.x, C.y, C.z);
    root.userData.keep = true;
    const parts = [];
    const add = (mesh, order, parent = root) => {
      mesh.frustumCulled = false;
      mesh.userData.order = order; // 0 solid, 1 glass
      if (C.addOff) return mesh; // (stage 2) a cleared landmark: made (its materials still update), not shown
      parent.add(mesh);
      parts.push(mesh);
      return mesh;
    };

    // ---------- Coordinate Frame & Helpers ----------
    const D = new THREE.Vector2(-19 - C.x, 31 - C.z).normalize(); // +u toward the gallery (Gate)
    const P = new THREE.Vector2(-D.y, D.x);                       // +v 90 deg CCW across
    const toXZ = (u, v) => [D.x * u + P.x * v, D.y * u + P.y * v];
    C.D = D; C.P = P;
    const cityU = { uCityHour: WX.U.cityHour, uNight: { value: 0 }, uTime: { value: 0 }, uD: { value: D }, uP: { value: P }, uYou: { value: new THREE.Vector4(0, 0, 0, 0) }, uTowerEye: { value: new THREE.Vector3(1e9, 1e9, 0) } };

// ===== 33g-skycity-gemini.js lines 1987-1988 (coneY (hull cone)) =====
          const ringM = add(new THREE.Mesh(new THREE.TorusGeometry(radAt(y) + 0.6, 0.35, 6, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6), glowM), 0);
          ringM.position.set(sx, y, sz);

// ===== 33g-skycity-gemini.js lines 3396-3490 (hull: cone to the knee + bottom disc + skirt; buildRim call (call buildBoosters right after it); lift vents + core vent (C.ventM)) =====
      };
      hullSkin(hullM, "cityHull3");
      // (Round 31) Move hull knee inward to rJ = 1150 (yJ ~ -211) so the deeper valleys have ample clearance above
      // the hull everywhere; add a short vertical collar along the Sky Well outline where r > 1150.
      const rJ = 1150, yJ = coneY(rJ), yB = -136 * S;
      add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.R * 0.32, yJ - yB, 160, 1, true).translate(0, (yJ + yB) / 2, 0), hullM), 0);
      add(new THREE.Mesh(new THREE.CircleGeometry(C.R * 0.32, 64).rotateX(Math.PI / 2).translate(0, -136 * S, 0), hullM), 0);
      {
        const WALL = 200, yF = C.lipY - WALL;
        C.hullWall = WALL;
        add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.RG, yJ - yF, 360, 1, true).translate(0, (yJ + yF) / 2, 0), hullM), 0);
        // Vertical collar along wellPtUV(a, -18.5) from coneY(r) down to the new skirt where the Sky Well reaches past rJ
        const segs = 128, pos = [], norm = [], uv = [], idx = [];
        const skirtYAt = (rho) => yJ + (yF - yJ) * ((rho - rJ) / (C.RG - rJ));
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const [wu, wv] = wellPtUV(a, -18.4);
          const rho = Math.hypot(wu, wv);
          const [wx, wz] = toXZ(wu, wv);
          const yTop = coneY(rho);
          const yBot = rho > rJ ? skirtYAt(rho) : yTop;
          const nx = Math.cos(a), nz = Math.sin(a);
          pos.push(wx, yTop, wz, wx, yBot, wz);
          norm.push(nx, 0, nz, nx, 0, nz);
          uv.push(i / segs, 1, i / segs, 0);
          if (i < segs) {
            const [wu2, wv2] = wellPtUV(((i + 1) / segs) * Math.PI * 2, -18.4);
            if (rho > rJ || Math.hypot(wu2, wv2) > rJ) {
              const b0 = i * 2;
              idx.push(b0, b0 + 1, b0 + 3, b0, b0 + 3, b0 + 2);
              idx.push(b0, b0 + 3, b0 + 1, b0, b0 + 2, b0 + 3);
            }
          }
        }
        if (idx.length) {
          const wg = new THREE.BufferGeometry();
          wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
          wg.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
          wg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
          wg.setIndex(idx);
          add(new THREE.Mesh(wg, hullM), 0);
        }
        // Build-time hull clearance & off-lane seam terrain grade verification
        let minClear = Infinity, maxSeamGrade = 0;
        for (let r = 500; r <= C.RG; r += 50) {
          const hullAtR = r <= rJ ? coneY(r) : skirtYAt(r);
          for (let ai = 0; ai < 72; ai++) {
            const a = (ai / 72) * Math.PI * 2;
            const u = Math.cos(a) * r, v = Math.sin(a) * r;
            if (wellMargin(u, v) < 0) continue;
            const h0 = H(u, v);
            const cl = h0 - hullAtR;
            if (cl < minClear) minClear = cl;
            const kd = keepD(u, v);
            if (kd > 0 && kd < 900 && r < C.RG - 30) {
              const gr = Math.abs(H(u + Math.cos(a) * 20, v + Math.sin(a) * 20) - h0) / 20;
              if (gr > maxSeamGrade) maxSeamGrade = gr;
            }
          }
        }
        console.log(`[33g-land] minHullClearance=${minClear.toFixed(1)}m (>=14m), maxOffLaneSeamGrade=${(maxSeamGrade * 100).toFixed(1)}%`);
      }
      C.rim = buildRim({ C, root, add, farLayer, kU, cityU, toXZ, D, P });
      if (C.clear) C.zones = buildZones({ C, root, add, farLayer, kU, cityU, toXZ, D, P, land });
      {
        const ventTex = canvasTex(256, 256, (g, w, h) => {
          const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
          gr.addColorStop(0, "rgba(235,248,255,1)"); gr.addColorStop(0.35, "rgba(150,200,255,0.85)"); gr.addColorStop(0.62, "rgba(70,130,255,0.35)"); gr.addColorStop(1, "rgba(30,60,160,0)");
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          g.strokeStyle = "rgba(20,30,50,0.55)"; g.lineWidth = 3;
          for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 30, h / 2 + Math.sin(a) * 30); g.lineTo(w / 2 + Math.cos(a) * 100, h / 2 + Math.sin(a) * 100); g.stroke(); }
        }, { repeat: false });
        const ventM = farLayer(new THREE.MeshBasicMaterial({ map: ventTex, transparent: true, opacity: 0.7, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }), "cityVent", kU);
        ventM.blending = THREE.AdditiveBlending;
        C.ventM = ventM;
        const kSlope = (130 * S) / (C.R * 0.68);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2, rho = C.R * 0.62;
          const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
          const n = dir.clone().multiplyScalar(kSlope).add(new THREE.Vector3(0, -1, 0)).normalize();
          const v = add(new THREE.Mesh(new THREE.CircleGeometry(95, 40), ventM), 1);
          v.position.copy(dir.clone().multiplyScalar(rho)).setY(coneY(rho)).addScaledVector(n, 2);
          v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        }
        const core = add(new THREE.Mesh(new THREE.CircleGeometry(C.R * 0.26, 64).rotateX(Math.PI / 2), ventM), 1);
        core.position.y = -136 * S - 2;
      }
    }

    // ---------- Geodesic Dome & Pad Beacon ----------
    {
      // (stage 1) The dome spans the new lip: it reads C.R, so it gets a view of C where R = RG, and stands on the
      // lip (domeG at lipY). Writes (C.domeM ...) still land on C.
      const domeG = new THREE.Group();
      domeG.position.y = C.lipY - 50; // continuous dome equator 50 m below lip; lower half continues in 33r-rim.js

// ===== 33g-skycity-gemini.js lines 3578-3600 (per-frame update() (call your boosters update here)) =====
      C,
      root,
      get near() { return !far; },
      update(t, nightK, sunDir) {
        const d = camera.position.distanceTo(root.position);
        const want = d > C.RG + 2500; // (stage 1) was C.R + 2500
        if (want !== far) { far = want; setMode(far); }
        kit?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
        towers?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 900);
        C.cityU.uNight.value = nightK;
        C.cityU.uTime.value = t;
        C.cityU.uYou.value.set(me.x - root.position.x, me.z - root.position.z, 0, far ? 0 : 1);
        C.groundM.emissiveIntensity = nightK * 0.25;
        C.beaconM.color.setRGB(1, 0.15, 0.1).multiplyScalar(Math.sin(t * 2.4) > 0.6 ? 2.5 : 0.25);
        C.spireRedM.color.setRGB(1, 0.15, 0.1).multiplyScalar((t % 1.6) < 0.8 ? 3 : 0.15);
        C.lampM.color.setRGB(1, 0.89, 0.69).multiplyScalar(0.25 + nightK * 2.5);
        C.rim?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z);
        C.zones?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z, far);
        C.skyWell.update(t, nightK, d);
        C.tunM.color.setRGB(1, 0.84, 0.63).multiplyScalar(0.8 + nightK * 1.2);
        C.coreM.color.setRGB(1, 0.69, 0.44).multiplyScalar(0.75 + 0.2 * Math.sin(t * 1.7) + nightK * 1.0);
        C.dome.update(t, nightK, sunDir, d);
        C.ventM.opacity = (0.5 + nightK * 0.35) * (0.82 + 0.18 * Math.sin(t * 1.1));

// ===== 33r-rim.js lines 10-30 (rim constants (lipY, yProm, yIndBot)) =====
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

// ===== 33r-rim.js lines 1411-1452 (the machinery band and its 6 booster gaps (hang the auxiliaries here)) =====
  // 8. CHUNKY MACHINERY BAND (under cooling ring, 6 booster gaps at 30..330 deg)
  // ============================================================================
  {
    const machMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0x15171c, roughness: 0.58, metalness: 0.68,
    }), "rimMachinery", kU);
    const bMach = makeBuilder();
    const rM = rng(2908);
    // 6 gaps of ~250 m at 30, 90, 150, 210, 270, 330 deg (scales with RG)
    const GAP_ANGS = [30, 90, 150, 210, 270, 330].map((d) => (d * PI) / 180);
    const GAP_HALF = 135 / 2500; // ~270 m clear gap at RG=2500 (scales with RG)

    const inBoosterGap = (a) => {
      for (let g = 0; g < GAP_ANGS.length; g++) {
        let da = Math.abs(a - GAP_ANGS[g]);
        if (da > PI) da = PI2 - da;
        if (da < GAP_HALF) return true;
      }
      return false;
    };

    const N_SLOTS = 240;
    for (let i = 0; i < N_SLOTS; i++) {
      const a = ((i + 0.5) / N_SLOTS) * PI2 + (rM() - 0.5) * 0.006;
      if (inBoosterGap(a)) continue;
      const bw = 22 + rM() * 38; // 22-60 m tangential
      const bd = 24 + rM() * 34; // 24-58 m radial
      const bh = 22 + rM() * 38; // 22-60 m tall
      const rC = RG - 10 - bd * 0.45 - rM() * 14;
      const yC = yIndBot - bh * 0.46;
      const p = ptAt(rC, yC, a, 0);
      bMach.addBox(p[0], p[1], p[2], bd, bh, bw, a);
      // Occasional stacked sub-housing for bulky industrial silhouette
      if (rM() < 0.45) {
        const sh = 14 + rM() * 20;
        const p2 = ptAt(rC - 6, yIndBot - bh * 0.82 - sh * 0.3, a, (rM() - 0.5) * 14);
        bMach.addBox(p2[0], p2[1], p2[2], bd * 0.65, sh, bw * 0.62, a);
      }
    }
    addRim(new THREE.Mesh(bMach.finish(), machMat), 0, sharedGroup);
  }


// ===== 30-lobby.js lines 418-446 (farLayer - use it on every new material) =====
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

// ===== 10-core.js lines 331-360 (rng(seed) and canvasTex(w,h,draw)) =====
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