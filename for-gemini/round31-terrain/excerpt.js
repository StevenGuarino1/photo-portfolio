// ===== 33g-skycity-gemini.js lines 16-60 (buildSkyCityG start: C, RG/lipY, moundY, add(), frame helpers toXZ (+u = airlock), cityU) =====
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

// ===== 33g-skycity-gemini.js lines 101-125 (Sky Well shape + keepDXZ (kept zone in GLSL)) =====
      return Math.hypot(du, dv) - wellR(Math.atan2(dv, du));
    };
    const wellPtUV = (a, off = 0) => {
      const rr = wellR(a) + off;
      return [WELL.c[0] + Math.cos(a) * rr, WELL.c[1] + Math.sin(a) * rr];
    };
    const wellGLSL = `
      float wellR(float a) {
        return 260.0 + 30.0 * sin(2.0 * a + 0.55) + 22.0 * cos(3.0 * a - 0.85) + 14.0 * sin(4.0 * a + 1.9) + 8.0 * cos(5.0 * a + 0.4);
      }
      float wellMarginXZ(vec2 p) {
        vec2 uv = vec2(dot(p, vec2(${D.x.toFixed(6)}, ${D.y.toFixed(6)})), dot(p, vec2(${P.x.toFixed(6)}, ${P.y.toFixed(6)}))) - vec2(${WELL.c[0].toFixed(2)}, ${WELL.c[1].toFixed(2)});
        return length(uv) - wellR(atan(uv.y, uv.x));
      }`;
    C.wellR = wellR; C.wellMargin = wellMargin; C.wellPtUV = wellPtUV;
    // (stage 2) kept-zone distance in GLSL (needs wellGLSL first); < 0 inside Downtown + 150 m round the Sky Well
    const keepGLSL = `
      float keepDXZ(vec2 p) {
        vec2 uv = vec2(dot(p, vec2(${D.x.toFixed(6)}, ${D.y.toFixed(6)})), dot(p, vec2(${P.x.toFixed(6)}, ${P.y.toFixed(6)})));
        float th = atan(uv.y, uv.x);
        float rd = 635.0 + 32.0 * sin(3.0 * th + 0.7) + 14.0 * sin(5.0 * th) + 30.0;
        return min(length(uv) - rd, wellMarginXZ(p) - 150.0);
      }`;
    const GTOWER = { c: [-1148, 351] };
    const MUSEUM = { c: [1009, -788] };

// ===== 33g-skycity-gemini.js lines 930-992 (Hold (old ground, kept zone) + the stage-2 land Horg and the H() blend you replace) =====
    const Hold = (u, v) => {
      let h = Hbase(u, v);
      const r = Math.hypot(u, v);
      if (r < 520 || r > 1380) return h;
      const arr = roadGrid.get(rk(Math.floor(u / RCELL), Math.floor(v / RCELL)));
      if (!arr) return h;
      let wSum = 0, hSum = 0;
      for (const idx of arr) {
        const [ia, ib, width, cls] = ROADS0.edges[idx];
        if (cls === "alley") continue;
        const a = ROADS0.nodes[ia], b = ROADS0.nodes[ib];
        const dx = b[0] - a[0], dy = b[1] - a[1], d2 = dx * dx + dy * dy;
        const k = d2 > 1e-6 ? Math.min(1, Math.max(0, ((u - a[0]) * dx + (v - a[1]) * dy) / d2)) : 0;
        const d = Math.hypot(u - a[0] - dx * k, v - a[1] - dy * k);
        const hw = width * 0.5 + 1.5, blendW = cls === "arterial" ? 13 : cls === "collector" ? 10 : 6;
        if (d < hw + blendW) {
          const w = (d <= hw ? 1 : 1 - sm((d - hw) / blendW)) * (cls === "arterial" ? 3 : cls === "collector" ? 1.8 : 0.8);
          wSum += w;
          hSum += w * (nodeY[ia] + (nodeY[ib] - nodeY[ia]) * k);
        }
      }
      if (wSum > 0) {
        const alpha = Math.min(1, wSum);
        h = h * (1 - alpha) + (hSum / wSum) * alpha;
      }
      return h;
    };

    // ---------- (Claude 12-08, stage 2) Organic land: snow-globe mound + valleys running out from the centre ----------
    // Steven: 'the spoke from the centre is the centre of a valley' - stand in one and the core towers sit at its head.
    // Kept zone (Downtown + the Sky Well) keeps the old ground exactly; it blends to the new land over 180 m.
    const downD = (u, v) => Math.hypot(u, v) - (rD(Math.atan2(v, u)) + 30);
    const keepD = (u, v) => Math.min(downD(u, v), wellMargin(u, v) - 150);
    C.downD = downD; C.keepD = keepD;
    const VALLEYS = [0, 52, 175, 225, 272, 318].map((d, k) => ({ a: d * DEG, k })); // 0 = the airlock; none toward the Sky Well (121)
    C.valleys = VALLEYS.map((V) => V.a / DEG);
    const Horg = (u, v) => {
      const r = Math.hypot(u, v), th = Math.atan2(v, u);
      const edge = 1 - sm((r - (C.RG - 170)) / 160); // relief fades out so the lip stays level
      let h = -C.MH * Math.pow(Math.max(0, r - 400) / (C.RG - 400), 2);
      let vk = 0;
      for (const V of VALLEYS) {
        const ax = V.a + 0.07 * Math.sin(r / 330 + V.k * 1.7) + 0.025 * Math.sin(r / 120 + V.k * 2.3); // gentle meander
        const w = 80 + 0.16 * r, d = Math.abs(angDiff(th, ax)) * r;
        if (d < w) vk = Math.max(vk, sm(1 - d / w));
      }
      const dep = 48 * sm((r - 620) / 600) * edge;
      const ridge = (12 + 14 * fbm2(u / 260 + 3.3, v / 260 - 1.1)) * sm((r - 700) / 450) * edge;
      h += -dep * vk + ridge * (1 - vk);
      h += ((fbm2(u / 310 - 4.2, v / 310 + 2.6) - 0.5) * 16 + (noise2(u / 85, v / 85) - 0.5) * 4) * edge * sm((r - 500) / 300);
      return h;
    };
    const H = C.clear
      ? (u, v) => {
          const kd = keepD(u, v);
          if (kd <= 0) return Hold(u, v);
          const o = Horg(u, v);
          if (kd >= 180) return o;
          const w = sm(kd / 180);
          return Hold(u, v) * (1 - w) + o * w;
        }
      : (u, v) => Hold(u, v) + moundY(Math.hypot(u, v));
    C.H = H;

// ===== 33g-skycity-gemini.js lines 3256-3292 (the outer placeholder ground mesh (zone colours go here)) =====
    // Plain placeholder ground (Steven's rule), shaded by slope and by valley vs ridge. With the filler cleared it
    // covers everything outside the kept zone (the old textured sheet keeps Downtown + the Sky Well surround).
    {
      const r0 = C.clear ? 120 : C.R - 1.2;
      const og = new THREE.RingGeometry(r0, C.RG, 720, C.clear ? 250 : 100).rotateX(-Math.PI / 2);
      const pa = og.attributes.position;
      const base = new Float32Array(pa.count);
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i), z = pa.getZ(i), r = Math.hypot(x, z);
        pa.setY(i, H(x * D.x + z * D.y, x * P.x + z * P.y) + 0.04);
        base[i] = -C.MH * Math.pow(Math.max(0, r - 400) / (C.RG - 400), 2);
      }
      og.computeVertexNormals();
      const na = og.attributes.normal, col = new Float32Array(pa.count * 3);
      const grass = new THREE.Color(0x6f7c55), lush = new THREE.Color(0x587545), dry = new THREE.Color(0x8a8463), rock = new THREE.Color(0x77706a), c = new THREE.Color();
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i), z = pa.getZ(i), rel = pa.getY(i) - base[i], slope = 1 - na.getY(i);
        c.copy(grass).lerp(lush, Math.min(1, Math.max(0, -rel / 30))).lerp(dry, Math.min(1, Math.max(0, (rel - 6) / 18)) * 0.7);
        c.lerp(rock, Math.min(1, Math.max(0, (slope - 0.06) / 0.1)) * 0.8);
        c.multiplyScalar(0.9 + 0.2 * noise2(x / 37, z / 37));
        col.set([c.r, c.g, c.b], i * 3);
      }
      og.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const oM = farLayer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.3 }), "cityGroundOuter", kU);
      if (C.clear) {
        const oPrev = oM.onBeforeCompile;
        oM.onBeforeCompile = (sh, rr) => {
          oPrev(sh, rr);
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vOG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOG = position.xz;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vOG;\n" + wellGLSL + keepGLSL)
            .replace("#include <clipping_planes_fragment>", "if (keepDXZ(vOG) < 0.0) discard;\n#include <clipping_planes_fragment>");
        };
      }
      C.groundOuterM = oM;
      add(new THREE.Mesh(og, oM), 0);
    }


// ===== 33g-skycity-gemini.js lines 3466-3500 (per-frame update() (call your zones update here; C.rim shows the pattern)) =====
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
        C.rim?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z);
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
  }

  // ---------- The sky city: landing pad, widened bridge & ramp, walking ----------
  function buildCityPadG(env) {
    const { R, SURF, skyCity, walls } = env;
    const C = skyCity.C;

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

// ===== 33g-skycity-gemini.js lines 3345-3352 (how buildRim is called with a ctx: call buildZones the same way, after it) =====
        // (Round 29) The rim wall + industry/cooling band replace the old 300 m hull wall & outer rings;
        // keep only the hull skirt from lipY - 200 inward to the old cone at r 1350.
        add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.RG, yJ - yF, 360, 1, true).translate(0, (yJ + yF) / 2, 0), hullM), 0);
      }
      C.rim = buildRim({ C, root, add, farLayer, kU, cityU, toXZ, D, P });
      {
        const ventTex = canvasTex(256, 256, (g, w, h) => {
          const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);

// ===== 33g-skycity-gemini.js lines 1987-1988 (coneY = the old hull cone; never change it) =====
    const coneY = (rho) => -6 * S - ((C.R - rho) / (C.R * 0.68)) * 130 * S;
    const coneGLSL = `float coneY(float rho) { return ${(-6 * S).toFixed(2)} - ((${C.R.toFixed(1)} - rho) / ${(C.R * 0.68).toFixed(1)}) * ${(130 * S).toFixed(2)}; }`;

// ===== 33g-skycity-gemini.js lines 3333-3348 (hull: old cone to the knee at r 1350 + the skirt to the wall foot: move the knee) =====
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
        const WALL = 200, yF = C.lipY - WALL;
        C.hullWall = WALL;
        // (Round 29) The rim wall + industry/cooling band replace the old 300 m hull wall & outer rings;
        // keep only the hull skirt from lipY - 200 inward to the old cone at r 1350.
        add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.RG, yJ - yF, 360, 1, true).translate(0, (yJ + yF) / 2, 0), hullM), 0);
      }