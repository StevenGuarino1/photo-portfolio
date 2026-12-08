// ===== 33g-skycity-gemini.js lines 16-60 (buildSkyCityG start: C, RG/lipY/moundY, domeH, add(), frame helpers toXZ, cityU) =====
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
    C.RG = 2500; C.MH = 200; C.lipY = -C.MH;
    const moundY = (r) => {
      if (r <= C.R) return 0;
      const t = Math.min(1, (r - C.R) / (C.RG - C.R));
      return -C.MH * t * t * (3 - t) * 0.5; // flat where it meets the old ground, ~17 deg at the lip
    };
    C.moundY = moundY;
    // (Claude 12-08, stage 2) Old filler districts off (Steven: scrap them); ?filler=1 brings them back.
    C.clear = !/[?&]filler=1/.test(location.search);
    C.domeH = 1300; // dome height over the lip: top ~1.1 km over the centre, ~400 m clear over the 700 m spire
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

// ===== 33g-skycity-gemini.js lines 1986-2010 (coneY (hull cone) + how a district module (buildSkyWell) is called with a ctx) =====
    C.lines = C.lines ?? [];
    const coneY = (rho) => -6 * S - ((C.R - rho) / (C.R * 0.68)) * 130 * S;
    const coneGLSL = `float coneY(float rho) { return ${(-6 * S).toFixed(2)} - ((${C.R.toFixed(1)} - rho) / ${(C.R * 0.68).toFixed(1)}) * ${(130 * S).toFixed(2)}; }`;
    const hullClip = (m, key) => {
      const p = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => {
        p(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHC;").replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vHC = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vHC = transformed;
          #endif`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHC;\n${coneGLSL}`).replace("#include <clipping_planes_fragment>", "if (vHC.y < coneY(length(vHC.xz))) discard;\n#include <clipping_planes_fragment>");
      };
      m.customProgramCacheKey = () => key;
      return m;
    };
    C.skyWell = buildSkyWell({
      C, root, add, farLayer, kU, cityU, toXZ, D, P, H, e1, e2, rotFor,
      WELL, wellR, wellRo, wellMargin, wellPtUV, wellGLSL,
      coneY, coneGLSL, hullClip, seeThrough, put, ring, rect,
      stoneM, metalM, whiteM, greenM, glowM, CANAL, landmarks,
    });


// ===== 33g-skycity-gemini.js lines 3293-3407 (Deck, hull, the 300 m stand-in wall + skirt, the two old outer RING bands (to be replaced), lift vents, dome + pad beacon) =====
    // ---------- Deck, Hull, Rings & Lift Vents ----------
    {
      const hullSkin = (m, key) => {
        const prev = m.onBeforeCompile;
        m.onBeforeCompile = (sh, rr) => {
          prev(sh, rr);
          sh.uniforms.uNight = cityU.uNight;
          sh.uniforms.uO = { value: root.position };
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSk;\nvarying vec3 vSkN;\nuniform vec3 uO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSk = (modelMatrix * vec4(transformed, 1.0)).xyz - uO;\nvSkN = normalize(mat3(modelMatrix) * objectNormal);");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSk;\nvarying vec3 vSkN;\nuniform float uNight;\nfloat skH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            {
              float col = (atan(vSk.z, vSk.x) / 6.2832 + 0.5) * 900.0;
              float k = clamp(fwidth(col) * 1.5, 0.0, 1.0);
              float upright = 1.0 - smoothstep(0.35, 0.6, abs(vSkN.y));
              float seam = max(1.0 - step(0.035, fract(col)), (1.0 - step(0.05, fract(vSk.y / 6.0))) * upright);
              seam = max(seam, (1.0 - step(0.04, fract(length(vSk.xz) / 38.0))) * (1.0 - upright));
              diffuseColor.rgb *= mix(1.0 - seam * 0.45, 0.85, k);
              float wy = fract(vSk.y / 4.5), wx = fract(col * 3.0);
              float win = step(0.35, wy) * step(wy, 0.72) * step(0.2, wx) * step(wx, 0.8) * upright;
              win = mix(win, 0.35 * upright, k);
              float lit = step(skH(vec2(floor(col * 3.0), floor(vSk.y / 4.5))), 0.04 + 0.22 * uNight);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.07, 0.09), win * 0.7);
              totalEmissiveRadiance += vec3(1.0, 0.84, 0.62) * mix(win * lit, 0.35 * upright * (0.04 + 0.22 * uNight), k) * (0.05 + uNight * 0.8);
            }`);
        };
        m.customProgramCacheKey = () => key;
        return m;
      };
      const deckM = hullSkin(farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.5, metalness: 0.6 }), "cityDeck", kU), "cityDeckSkin");
      // (stage 1) the deck band moved out to the new lip; the old one at C.R is buried under the new land
      add(new THREE.Mesh(new THREE.CylinderGeometry(C.RG, C.RG, 6 * S, 360, 1, true).translate(0, C.lipY - 3 * S, 0), deckM), 0);
      const hullM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.35, metalness: 0.8 }), "cityHull", kU);
      const hPrev = hullM.onBeforeCompile;
      hullM.onBeforeCompile = (sh, rr) => {
        hPrev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vHL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHL = position.xz;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vHL;\n${wellGLSL}`).replace("#include <clipping_planes_fragment>", `if (wellMarginXZ(vHL) < -18.5) discard;
          #include <clipping_planes_fragment>`);
      };
      hullSkin(hullM, "cityHull3");
      // (stage 2) the old cone now starts at r 1350 (same slope and segments = same surface under the Sky Well,
      // which reaches r ~1335); the new skirt takes over from there so the valleys have room above the hull
      const rJ = 1350, yJ = coneY(rJ), yB = -136 * S;
      add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.R * 0.32, yJ - yB, 160, 1, true).translate(0, (yJ + yB) / 2, 0), hullM), 0);
      add(new THREE.Mesh(new THREE.CircleGeometry(C.R * 0.32, 64).rotateX(Math.PI / 2).translate(0, -136 * S, 0), hullM), 0);
      // (stage 1) The old cone above stays exactly as it was (the Sky Well's shaft ends on it). Round the new land:
      // a 300 m hull wall under the lip (its window pattern stands in for the rim homes), then a skirt from the
      // wall's foot up-inward to the old cone at r 1420, just outside the Sky Well (which reaches r ~1335).
      {
        const WALL = 300, yF = C.lipY - WALL;
        C.hullWall = WALL;
        add(new THREE.Mesh(new THREE.CylinderGeometry(C.RG, C.RG, WALL - 6 * S, 360, 1, true).translate(0, C.lipY - 6 * S - (WALL - 6 * S) / 2, 0), hullM), 0);
        add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.RG, yJ - yF, 360, 1, true).translate(0, (yJ + yF) / 2, 0), hullM), 0);
      }
      const lightsTex = canvasTex(1024, 16, (g, w, h) => {
        const r = rng(903);
        g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 8) if (r() < 0.55) { const v = 170 + r() * 85; g.fillStyle = `rgb(${v},${v * 0.93},${v * 0.8})`; g.fillRect(x, 5, 5, 6); }
      });
      lightsTex.repeat.set(20, 1); // was 12 at R 1500
      const ringM = hullSkin(farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.3, metalness: 0.85 }), "cityRing", kU), "cityRingSkin");
      const bandM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffffff, map: lightsTex }), "cityBand", kU);
      for (const [rr, y, hh] of [[C.RG + 22 * S, C.lipY - 8 * S, 26 * S], [C.RG + 6 * S, C.lipY - 58 * S, 18 * S]]) {
        add(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr - 6 * S, hh, 360, 1, true), ringM), 0).position.y = y;
        add(new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.6 * S, rr - 5.4 * S, hh * 0.35, 360, 1, true), bandM), 0).position.y = y;
        const lip = new THREE.Mesh(new THREE.RingGeometry(C.RG - 2, rr, 360).rotateX(-Math.PI / 2), ringM);
        add(lip, 0).position.y = y + hh / 2;
      }
      C.bandM = bandM;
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
      domeG.position.y = C.lipY;
      domeG.scale.y = C.domeH / (C.RG - 1.5); // (stage 2) a lower lid: room over the towers, not a 2.5 km bubble
      root.add(domeG);
      C.domeG = domeG;
      const Cdome = new Proxy(C, { get: (o, k) => (k === "R" ? o.RG : o[k]), set: (o, k, v) => { o[k] = v; return true; } });
      const addDome = (mesh, order, parent = domeG) => add(mesh, order, parent);
      C.dome = (/[?&]dome=geo/.test(location.search) ? buildSkyDomeGeo : buildSkyDome)({ C: Cdome, add: addDome, farLayer, kU, cityU, toXZ, D, P }); // ?dome=geo = round 11 dome
      const beamTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,0.25)"); gr.addColorStop(0.97, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: false });
      const bm = farLayer(new THREE.MeshBasicMaterial({ map: beamTex, color: 0xbfe0ff, transparent: true, opacity: 0.15, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }), "cityBeam", kU);
      bm.blending = THREE.AdditiveBlending;
      const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(6, 1.6, 1600, 24, 1, true).translate(0, 900, 0), bm), 1);
      const [bx2, bz2] = toXZ(C.clear ? C.RG + 60 : C.R + 118, 0);
      beam.position.set(bx2, C.clear ? C.lipY - 6 : 0, bz2); // the pad beacon
      C.beamM = bm;
    }

// ===== 33g-skycity-gemini.js lines 3474-3507 (far/near mode + the per-frame update() (call your rim update here)) =====
    const setMode = (far) => {
      kU.value = far ? 16 : 1;
      for (const p of parts) p.renderOrder = far ? -8.7 + p.userData.order * 0.1 : p.userData.order * 5;
    };
    setMode(true);
    let far = true;
    return {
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
        C.bandM.color.setScalar(0.5 + nightK * 1.1);
        C.skyWell.update(t, nightK, d);
        C.tunM.color.setRGB(1, 0.84, 0.63).multiplyScalar(0.8 + nightK * 1.2);
        C.coreM.color.setRGB(1, 0.69, 0.44).multiplyScalar(0.75 + 0.2 * Math.sin(t * 1.7) + nightK * 1.0);
        C.dome.update(t, nightK, sunDir, d);
        C.ventM.opacity = (0.5 + nightK * 0.35) * (0.82 + 0.18 * Math.sin(t * 1.1));
        citySound(t, Math.min(0.1, Math.max(0, t - (C.lastT ?? t))), nightK);
        C.lastT = t;
        C.beamM.opacity = (0.06 + nightK * 0.3) * (0.85 + 0.15 * Math.sin(t * 0.8));
      },
    };

// ===== 33g-skycity-gemini.js lines 3510-3527 (airlock pad facts (pad on the outer ledge at u = RG+60, half 17, y = lipY-6; airlock block u RG-26..pad). Do not edit; leave a gap for it) =====
  // ---------- The sky city: landing pad, widened bridge & ramp, walking ----------
  function buildCityPadG(env) {
    const { R, SURF, skyCity, walls } = env;
    const C = skyCity.C;
    const D = C.D, Pv = C.P;
    const UV = (x, z) => [(x - C.x) * D.x + (z - C.z) * D.y, (x - C.x) * Pv.x + (z - C.z) * Pv.y];
    const XZ = (u, v) => [C.x + D.x * u + Pv.x * v, C.z + D.y * u + Pv.y * v];
    // (Claude 12-08, stage 2, Steven: 'the bridge sucks, scrap it') With the filler cleared the pad sits on the outer
    // ledge and a plain AIRLOCK block in the dome's foot leads in (placeholder). ?filler=1 = the old bridge + ramp.
    const CL = C.clear;
    const Y = CL ? C.y + C.lipY - 6 : C.y + 28;
    const half = 17, padU = CL ? C.RG + 60 : C.R + 118, BW = 5.5, rampU0 = C.R - 315, rampU1 = C.R - 30;
    const AL = { u0: C.RG - 26, uR: C.RG - 4, u1: padU - half, w: 20, top: C.y + C.lipY + 24 }; // airlock block
    const [x, z] = XZ(padU, 0);
    const rot = Math.atan2(-D.y, D.x);
    const padM = new THREE.MeshStandardMaterial({ color: 0x3a3d43, roughness: 0.7, metalness: 0.4 });
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
    const add = (m) => { m.frustumCulled = false; m.userData.keep = true; m.rotation.y = rot; R.add(m); return m; };

// ===== 30-lobby.js lines 418-446 (farLayer (far/near depth trick + fog) - use it on every new material) =====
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

// ===== 10-core.js lines 331-360 (rng(seed) and canvasTex(w,h,draw) helpers) =====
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
