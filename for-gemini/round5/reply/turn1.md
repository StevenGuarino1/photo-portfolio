FILE: 11-clouds.js
<<<<<<< SEARCH
        // Stand-in camera: reaches 700 km, with a dynamic near plane so float
        // depth stays accurate both down at the gallery and looking 480 km across
        // the Earth from 18-25 km up.
        const p = st.proxy;
        const trueAlt = Math.max(0, camera.position.y + altOffset);
        const pNear = Math.max(2.0, Math.min(200.0, trueAlt * 0.012));
        if (p.fov !== camera.fov || p.aspect !== camera.aspect || Math.abs(p.near - pNear) > 0.25) {
          Object.assign(p, { fov: camera.fov, aspect: camera.aspect, near: pNear, far: PROXY_FAR });
          p.updateProjectionMatrix();
        }
        p.position.set(camera.position.x, camera.position.y + altOffset, camera.position.z);
        p.quaternion.copy(camera.quaternion);
        p.updateMatrixWorld();
=======
        // Stand-in camera: reaches 700 km, with a dynamic near plane so float
        // depth stays accurate both down at the gallery and looking 480 km across
        // the Earth from 18-25 km up.
        const p = st.proxy;
        const trueAlt = Math.max(0, camera.position.y + altOffset);
        const pNear = Math.max(2.0, Math.min(200.0, trueAlt * 0.012));
        if (p.fov !== camera.fov || p.aspect !== camera.aspect || Math.abs(p.near - pNear) > 0.25) {
          Object.assign(p, { fov: camera.fov, aspect: camera.aspect, near: pNear, far: PROXY_FAR });
          p.updateProjectionMatrix();
        }
        // Extend cloud raymarch out to the ~480 km curved horizon when high up
        if (st.effect.clouds && "maxRayDistance" in st.effect.clouds) {
          st.effect.clouds.maxRayDistance = 2e5 + Math.min(1, trueAlt / 12000) * 3.8e5;
        }
        p.position.set(camera.position.x, camera.position.y + altOffset, camera.position.z);
        p.quaternion.copy(camera.quaternion);
        p.updateMatrixWorld();
>>>>>>> REPLACE

FILE: 11-clouds.js
<<<<<<< SEARCH
        fx.coverage = 0.35;
        fx.localWeatherVelocity.set(0.0008, 0);
=======
        fx.coverage = 0.35;
        fx.localWeatherVelocity.set(0.0014, 0.00045);
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
const GALLERY_ISLAND = {
  alt: 17800,     // floating rock altitude above the ground world (m)
  cityDist: 4200, // distance from Gallery Island to Sky City centre (m)
  radius: 245,    // ~490 m across floating island rock
  cx: 210,        // rock centre x (puts the west cliff right under the deck & lookout!)
  cz: 24,         // rock centre z
};
=======
const GALLERY_ISLAND = {
  alt: 17800,     // floating rock altitude above the ground world (m)
  cityDist: 4200, // distance from Gallery Island to Sky City centre (m)
  radius: 205,    // ~410 m across floating island rock
  cx: 12,         // rock centre x (places hall, deck, lookout & bridge well inside with >120 m margin)
  cz: 22,         // rock centre z
  pondX: -72,     // SW spring pond x
  pondZ: -48,     // SW spring pond z
  fallTh: -2.42,  // SW rim angle for waterfall lip (framed left of Sky City)
};
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
  // Floating Gallery Island rim & top height (?island=1)
  const islandRim = (th) => GALLERY_ISLAND.radius + 26 * Math.sin(3 * th + 0.5) + 18 * Math.cos(5 * th - 1.1) + 10 * Math.sin(7 * th + 2.0);
  const islandDist = (x, z) => {
    const dx = x - GALLERY_ISLAND.cx, dz = z - GALLERY_ISLAND.cz;
    const r = Math.hypot(dx, dz), rim = islandRim(Math.atan2(dz, dx));
    return rim - r; // > 0 inside the island, < 0 outside over the void
  };
  function islandHeight(x, z) {
    const dEdge = islandDist(x, z);
    const dPad = padDist(x, z);
    // Match TER.height right around the building, east bridge & lower cliff gallery
    let h = height(x, z);
    // Away from the building, shape a gentle rolling hilltop tapering cleanly to the cliff rim
    const dx = x - GALLERY_ISLAND.cx, dz = z - GALLERY_ISLAND.cz;
    const hill = Math.max(0, 32 * (1 - Math.hypot(dx - 35, dz - 5) / 230)) + (fbm(x / 55 + 4.2, z / 55 - 2.1, 3) - 0.45) * 14;
    const farBlend = sstep(24, 75, dPad);
    h = lerp(h, hill, farBlend);
    // Carve a shallow rocky brook from (55, -24) down to the SW waterfall lip (-23, -19)
    const tBr = clamp((x - -23) / (55 - -23), 0, 1);
    const bz = lerp(-19, -24, tBr) + Math.sin(tBr * Math.PI) * 7;
    const dBrook = Math.hypot(x - lerp(-23, 55, tBr), z - bz);
    if (dBrook < 12 && dPad > 6) h -= (1 - sstep(2, 12, dBrook)) * 3.8;
    // Drop smoothly at the floating rock's outer lip
    const rimDrop = (1 - sstep(0, 26, dEdge)) * 18;
    h -= rimDrop * sstep(2, 14, dPad);
    return notched(x, z) ? Math.min(h, LOWER.y - 0.5) : h;
  }
=======
  // Floating Gallery Island rim & top height (?island=1)
  const islandRim = (th) => GALLERY_ISLAND.radius + 18 * Math.sin(3 * th + 0.5) + 12 * Math.cos(5 * th - 1.1) + 7 * Math.sin(7 * th + 2.0);
  const islandDist = (x, z) => {
    const dx = x - GALLERY_ISLAND.cx, dz = z - GALLERY_ISLAND.cz;
    const r = Math.hypot(dx, dz), rim = islandRim(Math.atan2(dz, dx));
    return rim - r; // > 0 inside the island, < 0 outside over the void
  };
  const fallR = islandRim(GALLERY_ISLAND.fallTh);
  const fallLipX = GALLERY_ISLAND.cx + Math.cos(GALLERY_ISLAND.fallTh) * fallR;
  const fallLipZ = GALLERY_ISLAND.cz + Math.sin(GALLERY_ISLAND.fallTh) * fallR;
  const islNotched = (x, z) =>
    (x > LOWER.notchX && x < G.x0 && z > T.z0 - 0.5 && z < T.z1 + 0.5) ||
    (x >= G.x0 && x < G.x1 + 0.6 && z > G.z0 - 2.2 && z < G.z1 + 2.2);
  function islandHeight(x, z) {
    const dEdge = islandDist(x, z);
    const dPad = padDist(x, z);
    let h;
    if (x > -13) {
      // Gentle rise east & behind the hall so the east bridge lands cleanly
      const u = Math.max(0, x - 15);
      h = Math.min(22, u * 0.14);
      const dx = x - GALLERY_ISLAND.cx - 48, dz = z - GALLERY_ISLAND.cz - 6;
      h += Math.max(0, 14 * (1 - Math.hypot(dx, dz) / 145));
      h += (fbm(x / 52 + 4.2, z / 52 - 2.1, 3) - 0.48) * 10 + (fbm(x / 18, z / 18, 2) - 0.5) * 2.0;
    } else {
      // West side steps down cleanly below the deck & lower terrace into a wide walkable rocky meadow
      const u = -x - 13;
      h = -11.5 * sstep(0, 15, u);
      h += (fbm(x / 48 + 2.1, z / 48 - 1.3, 3) - 0.5) * 8.5 + (fbm(x / 16, z / 16, 2) - 0.5) * 1.8;
    }
    h = lerp(0, h, sstep(0, x < -12 ? 2.5 : 10, dPad));
    // Shallow spring pond & rocky brook meandering to the SW cliff rim
    const dPond = Math.hypot(x - GALLERY_ISLAND.pondX, z - GALLERY_ISLAND.pondZ);
    if (dPond < 20) h -= (1 - sstep(6, 20, dPond)) * 2.4;
    const bdx = fallLipX - GALLERY_ISLAND.pondX, bdz = fallLipZ - GALLERY_ISLAND.pondZ;
    const blen2 = bdx * bdx + bdz * bdz || 1;
    const tBr = clamp(((x - GALLERY_ISLAND.pondX) * bdx + (z - GALLERY_ISLAND.pondZ) * bdz) / blen2, 0, 1);
    const bx = lerp(GALLERY_ISLAND.pondX, fallLipX, tBr) - Math.sin(tBr * Math.PI) * 9;
    const bz = lerp(GALLERY_ISLAND.pondZ, fallLipZ, tBr) + Math.sin(tBr * Math.PI) * 6;
    const dBrook = Math.hypot(x - bx, z - bz);
    if (dBrook < 11 && dPad > 6) h -= (1 - sstep(2.5, 11, dBrook)) * 3.0;
    // Softly round off at the outer cliff brow
    h -= (1 - sstep(0, 22, dEdge)) * 10 * sstep(2, 12, dPad);
    return islNotched(x, z) ? Math.min(h, LOWER.y - 0.6) : h;
  }
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    // ---------- Ground World Group (sits at y = 0 normally, or y = -17800 in ?island=1) ----------
    const groundWorld = new THREE.Group();
    groundWorld.position.y = GROUND_Y;
    groundWorld.userData.keep = true;
    R.add(groundWorld);
=======
    // ---------- Ground World Group (sits at y = 0 normally, or y = -17800 in ?island=1) ----------
    const groundWorld = new THREE.Group();
    groundWorld.position.y = GROUND_Y;
    groundWorld.userData.keep = true;
    R.add(groundWorld);
    // Detailed near/mid ground geometry (hidden at high altitude so smooth Earth + clouds read cleanly)
    const groundDetail = new THREE.Group();
    groundDetail.userData.keep = true;
    groundWorld.add(groundDetail);
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    const near = new THREE.Mesh(terrainGeo(withLines(axis(NEAR.x0, NEAR.x1, -4, 1.6 * 1.6, 7, 230), TER.NOTCH_X), withLines(axis(NEAR.z0, NEAR.z1, 24, 1.6 * 1.6, 7, 230), TER.NOTCH_Z), (x, z) => (TER.padDist(x, z) < 0.5 ? 0.3 : 0)), landMat);
    near.receiveShadow = true; groundWorld.add(near);
    const farXs = [], farZs = [];
    for (let x = -4400; x <= 3800; x += 58) farXs.push(x);
    for (let z = -4200; z <= 4300; z += 58) farZs.push(z);
    const inNear = (x, z, m) => x > NEAR.x0 + m && x < NEAR.x1 - m && z > NEAR.z0 + m && z < NEAR.z1 - m;
    const far = new THREE.Mesh(terrainGeo(farXs, farZs, (x, z) => (inNear(x, z, 60) ? 30 : 0)), landMat);
    groundWorld.add(far);

    // ---------- Far Layer & Curved Procedural Earth (0..560 km) ----------
    const FAR_K = { value: 16 };
    const ALT_OFF_U = { value: ALT_OFF };
    const farLayer = (m, key, kU = FAR_K, fadeOuter = false) => {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uFarK = kU;
        sh.uniforms.uAltOff = ALT_OFF_U;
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
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;`).replace("#include <fog_fragment>", `
          #ifdef FOG_EXP2
            float hzK = 1.0 - exp(-fogDensity * vHzD * 0.95 * exp(-max(0.0, vHzY + 300.0) / 3200.0));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hzK);
            gl_FragColor.a = 1.0 - smoothstep(0.7, 0.97, hzK);
          #endif
          ${fadeOuter ? "gl_FragColor.a *= 1.0 - smoothstep(36500.0, 41500.0, length(vHzXZ - vec2(0.0, 22.0)));" : ""}`);
      };
      m.customProgramCacheKey = () => key;
      m.blending = THREE.CustomBlending;
      m.blendSrc = THREE.SrcAlphaFactor;
      m.blendDst = THREE.OneMinusSrcAlphaFactor;
      return m;
    };
=======
    const near = new THREE.Mesh(terrainGeo(withLines(axis(NEAR.x0, NEAR.x1, -4, 1.6 * 1.6, 7, 230), TER.NOTCH_X), withLines(axis(NEAR.z0, NEAR.z1, 24, 1.6 * 1.6, 7, 230), TER.NOTCH_Z), (x, z) => (TER.padDist(x, z) < 0.5 ? 0.3 : 0)), landMat);
    near.receiveShadow = true; groundDetail.add(near);
    const farXs = [], farZs = [];
    for (let x = -4400; x <= 3800; x += 58) farXs.push(x);
    for (let z = -4200; z <= 4300; z += 58) farZs.push(z);
    const inNear = (x, z, m) => x > NEAR.x0 + m && x < NEAR.x1 - m && z > NEAR.z0 + m && z < NEAR.z1 - m;
    const far = new THREE.Mesh(terrainGeo(farXs, farZs, (x, z) => (inNear(x, z, 60) ? 30 : 0)), landMat);
    groundDetail.add(far);

    // ---------- Far Layer & Curved Procedural Earth (0..560 km) ----------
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
      m.blendSrc = THREE.SrcAlphaFactor;
      m.blendDst = THREE.OneMinusSrcAlphaFactor;
      return m;
    };
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    const earthU = {
      uEarthK: { value: 128 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color(1, 1, 1) },
      uHemiCol: { value: new THREE.Color(0.4, 0.5, 0.7) },
      uLimbCol: { value: new THREE.Color(0.35, 0.62, 0.96) },
      uFogCol: { value: new THREE.Color(0.6, 0.68, 0.78) },
      uNight: { value: 0 },
      uAlt: WX.U.alt,
      uWeatherHere: { value: 1 },
    };
    const earth = (() => {
      const RE = 6371000;
      const rads = [0, 1800, 4200, 9500, 18000, 28000, 35500, 38800, 41800];
      const outerRings = Q.density >= 1 ? 66 : 46;
      for (let i = 1; i <= outerRings; i++) rads.push(41800 * Math.pow(560000 / 41800, i / outerRings));
      const segs = Q.density >= 1 ? 192 : 128;
      const elevAt = (x, z, r) => {
        const hzNoCurve = hzHeight(x, z) + (r * r) / (2 * 6.37e6 * 1.17);
        const cont = (TER.fbm(x / 120000 + 2.3, z / 120000 - 4.1, 4) - 0.46) * 1400;
        const chain = Math.pow(TER.ridged(x / 54000 + 5.3, z / 54000 - 2.1), 1.65) * 3200;
        const hills = (TER.ridged(x / 17000 - 2.7, z / 17000 + 6.4) - 0.3) * 650;
        const macro = cont + chain * smooth(cont, -260, 260) + hills * smooth(cont, -200, 120);
        return lerp(hzNoCurve, macro, smooth(r, 38000, 62000));
      };
      const rows = [];
      for (let i = 0; i < rads.length; i++) {
        const r = rads[i], row = [], sink = r > 3200 && r < 38500 ? 75 * (1 - smooth(r, 34500, 38500)) : 0, curve = (r * r) / (2 * RE);
        for (let j = 0; j < segs; j++) {
          const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2, x = Math.cos(a) * r, z = 22 + Math.sin(a) * r, el = elevAt(x, z, r);
          row.push([x, el - curve - sink, z, el]);
        }
        rows.push(row);
      }
      const tris = (rads.length - 1) * segs * 2, pos = new Float32Array(tris * 9), nrm = new Float32Array(tris * 9), elv = new Float32Array(tris * 3);
      let po = 0, eo = 0;
      const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), d1 = new THREE.Vector3(), d2 = new THREE.Vector3();
      const pushTri = (A, B, C2) => {
        va.set(A[0], A[1], A[2]); vb.set(B[0], B[1], B[2]); vc.set(C2[0], C2[1], C2[2]);
        d1.subVectors(vb, va); d2.subVectors(vc, va); d1.cross(d2).normalize();
        if (d1.y < 0) d1.negate();
        for (const v of [A, B, C2]) { pos[po] = v[0]; pos[po + 1] = v[1]; pos[po + 2] = v[2]; nrm[po] = d1.x; nrm[po + 1] = d1.y; nrm[po + 2] = d1.z; po += 3; elv[eo++] = v[3]; }
      };
      for (let i = 0; i < rads.length - 1; i++) for (let j = 0; j < segs; j++) {
        const a = rows[i][j], b = rows[i][(j + 1) % segs], c = rows[i + 1][j], d = rows[i + 1][(j + 1) % segs];
        pushTri(a, b, c); pushTri(b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
      g.setAttribute("aElev", new THREE.BufferAttribute(elv, 1));
      const m = new THREE.ShaderMaterial({
        uniforms: earthU, side: THREE.DoubleSide,
        vertexShader: `
          attribute float aElev; uniform float uEarthK;
          varying vec3 vEW; varying vec3 vEN; varying float vED; varying float vElev;
          void main() {
            vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
            vEW = w; vEN = normalize(mat3(modelMatrix) * normal); vED = distance(w, cameraPosition); vElev = aElev;
            gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 uSunDir, uSunCol, uHemiCol, uLimbCol, uFogCol;
          uniform float uNight, uAlt, uWeatherHere;
          varying vec3 vEW; varying vec3 vEN; varying float vED; varying float vElev;
          ${WX.NOISE}
          void main() {
            vec2 p = vEW.xz;
            float r = length(p - vec2(0.0, 22.0));
            float n1 = fbm2(p * 0.000018 + vec2(3.1, -1.7));
            float n2 = fbm2(p * 0.000085 - vec2(7.4, 5.2));
            float patchN = noise2(p * 0.00024);
            float slope = 1.0 - clamp(vEN.y, 0.0, 1.0);
            float sea = 1.0 - smoothstep(-210.0, -140.0, vElev);
            float galLake = (1.0 - smoothstep(1400.0, 2600.0, length((p - vec2(-760.0, 80.0)) * vec2(1.0, 0.45)))) * (1.0 - smoothstep(3000.0, 5000.0, r));
            float water = max(sea, galLake);
            vec2 rw = p * 0.000028 + vec2(n1, n2) * 0.65;
            float rivLine = 1.0 - smoothstep(0.005, 0.015, abs(fbm2(rw) - 0.5));
            float river = rivLine * smoothstep(-150.0, -40.0, vElev) * (1.0 - smoothstep(260.0, 480.0, vElev)) * smoothstep(25000.0, 55000.0, r);
            water = max(water, river * 0.85);
            vec3 meadow = mix(vec3(0.24, 0.34, 0.16), vec3(0.36, 0.38, 0.21), n1);
            vec3 fields = mix(vec3(0.32, 0.36, 0.19), vec3(0.45, 0.40, 0.24), patchN);
            vec3 forest = mix(vec3(0.14, 0.24, 0.12), vec3(0.19, 0.29, 0.15), n2);
            vec3 rock = mix(vec3(0.32, 0.31, 0.29), vec3(0.46, 0.44, 0.41), n2);
            vec3 snow = vec3(0.88, 0.91, 0.96);
            vec3 land = mix(meadow, fields, smoothstep(0.35, 0.68, n2) * (1.0 - smoothstep(180.0, 520.0, vElev)));
            land = mix(land, forest, smoothstep(0.42, 0.68, fbm2(p * 0.000035 + 14.0)) * 0.85);
            land = mix(land, rock, clamp(slope * 2.2 + smoothstep(820.0, 1450.0, vElev) * 0.75, 0.0, 1.0));
            land = mix(land, snow, smoothstep(1250.0 + n1 * 320.0, 1750.0 + n1 * 320.0, vElev) * (1.0 - smoothstep(0.35, 0.62, slope)));
            vec3 localAlpine = mix(forest, snow, smoothstep(450.0, 1100.0, vElev));
            land = mix(localAlpine, land, smoothstep(28000.0, 58000.0, r));
            vec3 waterCol = mix(vec3(0.05, 0.13, 0.22), vec3(0.09, 0.22, 0.34), n1);
            vec3 albedo = mix(land, waterCol, water);
            vec3 V = normalize(cameraPosition - vEW);
            float ndl = max(dot(vEN, uSunDir), 0.0);
            vec3 lit = albedo * (uHemiCol + uSunCol * ndl * 0.95);
            if (water > 0.05) { vec3 Hvec = normalize(uSunDir + V); lit += uSunCol * pow(max(dot(vEN, Hvec), 0.0), 48.0) * water * 0.65; }
            if (uNight > 0.02) {
              float hab = (1.0 - water) * smoothstep(-120.0, 20.0, vElev) * (1.0 - smoothstep(420.0, 760.0, vElev)) * smoothstep(0.84, 0.95, vEN.y) * smoothstep(26000.0, 52000.0, r);
              float regionM = smoothstep(0.54, 0.74, fbm2(p * 0.000024 + vec2(11.3, -6.2)));
              float towns = smoothstep(0.62, 0.86, noise2(p * 0.00022)) * regionM;
              float sparks = pow(noise2(p * 0.0011), 3.0) * towns;
              lit += mix(vec3(1.0, 0.68, 0.32), vec3(1.0, 0.88, 0.65), sparks) * (towns * 0.28 + sparks * 1.15) * hab * uNight * (1.0 - smoothstep(240000.0, 510000.0, vED));
            }
            float dHaze = 1.0 - exp(-vED / 260000.0);
            float limb = smoothstep(240000.0, 520000.0, vED);
            vec3 hazeCol = mix(uLimbCol, uFogCol, uWeatherHere * 0.75);
            lit = mix(lit, hazeCol, clamp(dHaze * 0.78 + limb * 0.55, 0.0, 0.96));
            gl_FragColor = vec4(lit, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9.5; mesh.userData.keep = true;
      groundWorld.add(mesh);
      return mesh;
    })();
=======
    const earthU = {
      uEarthK: { value: 128 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color(1, 1, 1) },
      uHemiCol: { value: new THREE.Color(0.4, 0.5, 0.7) },
      uLimbCol: { value: new THREE.Color(0.35, 0.62, 0.96) },
      uFogCol: { value: new THREE.Color(0.6, 0.68, 0.78) },
      uNight: { value: 0 },
      uAlt: WX.U.alt,
      uWeatherHere: { value: 1 },
      uCloudFallback: { value: 0 },
      uCloudCover: { value: 0.58 },
      uCloudOff: WX.skyU.cloudOff,
    };
    const earth = (() => {
      const RE = 6371000;
      const rads = [0, 1800, 4200, 9500, 18000, 28000, 35500, 38800, 41800];
      const outerRings = Q.density >= 1 ? 66 : 46;
      for (let i = 1; i <= outerRings; i++) rads.push(41800 * Math.pow(560000 / 41800, i / outerRings));
      const segs = Q.density >= 1 ? 192 : 128;
      // Smooth curved planetary shell seated strictly below Takram's 750..2200 m cloud layer
      const rows = [];
      for (let i = 0; i < rads.length; i++) {
        const r = rads[i], row = [], sink = r > 3200 && r < 38500 ? 75 * (1 - smooth(r, 34500, 38500)) : 0, curve = (r * r) / (2 * RE);
        for (let j = 0; j < segs; j++) {
          const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2, x = Math.cos(a) * r, z = 22 + Math.sin(a) * r;
          row.push([x, -220 - curve - sink, z]);
        }
        rows.push(row);
      }
      const tris = (rads.length - 1) * segs * 2, pos = new Float32Array(tris * 9), nrm = new Float32Array(tris * 9);
      let po = 0;
      const va = new THREE.Vector3();
      const pushTri = (A, B, C2) => {
        for (const v of [A, B, C2]) {
          pos[po] = v[0]; pos[po + 1] = v[1]; pos[po + 2] = v[2];
          va.set(v[0] / RE, 1, (v[2] - 22) / RE).normalize();
          nrm[po] = va.x; nrm[po + 1] = va.y; nrm[po + 2] = va.z;
          po += 3;
        }
      };
      for (let i = 0; i < rads.length - 1; i++) for (let j = 0; j < segs; j++) {
        const a = rows[i][j], b = rows[i][(j + 1) % segs], c = rows[i + 1][j], d = rows[i + 1][(j + 1) % segs];
        pushTri(a, b, c); pushTri(b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
      const m = new THREE.ShaderMaterial({
        uniforms: earthU, side: THREE.DoubleSide,
        vertexShader: `
          uniform float uEarthK;
          varying vec3 vEW; varying vec3 vEN; varying float vED;
          void main() {
            vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
            vEW = w; vEN = normalize(mat3(modelMatrix) * normal); vED = distance(w, cameraPosition);
            gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 uSunDir, uSunCol, uHemiCol, uLimbCol, uFogCol;
          uniform float uNight, uAlt, uWeatherHere, uCloudFallback, uCloudCover;
          uniform vec2 uCloudOff;
          varying vec3 vEW; varying vec3 vEN; varying float vED;
          ${WX.NOISE}
          void main() {
            vec2 p = vEW.xz;
            // Smooth per-pixel planetary geography (zero coarse triangle edges)
            vec2 q = p * 0.0000105;
            vec2 warp = vec2(fbm2(q + vec2(2.3, -4.1)), fbm2(q + vec2(-5.7, 3.8))) - 0.5;
            float cont = fbm2(q * 1.15 + warp * 0.85 + vec2(1.4, -2.2));
            float detail = fbm2(p * 0.000046 + warp * 0.35 - vec2(4.2, 6.1));
            float fine = fbm2(p * 0.00015 + vec2(8.1, -3.4));
            float ridge = 1.0 - abs(fbm2(p * 0.000024 + warp * 0.45 + vec2(5.3, -2.1)) * 2.0 - 1.0);
            float hLand = cont + (detail - 0.5) * 0.09;
            float sea = 1.0 - smoothstep(0.455, 0.495, hLand);
            float shelf = smoothstep(0.36, 0.485, hLand) * sea;
            float mtn = smoothstep(0.56, 0.78, hLand) * pow(ridge, 2.3);
            vec3 deepSea = vec3(0.045, 0.115, 0.215);
            vec3 coastSea = vec3(0.085, 0.205, 0.295);
            vec3 waterCol = mix(deepSea, coastSea, shelf * 0.8 + detail * 0.15);
            vec3 forest = mix(vec3(0.145, 0.235, 0.125), vec3(0.205, 0.295, 0.155), detail);
            vec3 plains = mix(vec3(0.255, 0.315, 0.185), vec3(0.365, 0.345, 0.235), fine);
            vec3 upland = mix(vec3(0.34, 0.33, 0.29), vec3(0.45, 0.44, 0.41), fine);
            vec3 snow = vec3(0.76, 0.81, 0.87);
            vec3 land = mix(forest, plains, smoothstep(0.42, 0.68, detail));
            land = mix(land, upland, clamp(mtn * 1.35 + smoothstep(0.64, 0.78, hLand) * 0.55, 0.0, 1.0));
            land = mix(land, snow, smoothstep(0.52, 0.82, mtn) * 0.7);
            vec3 albedo = mix(land, waterCol, sea);
            vec3 N = normalize(vEN);
            vec3 V = normalize(cameraPosition - vEW);
            float ndl = max(dot(N, uSunDir), 0.0);
            vec3 lit = albedo * (uHemiCol * 1.15 + uSunCol * ndl * 0.92);
            if (sea > 0.05) {
              vec3 Hvec = normalize(uSunDir + V);
              lit += uSunCol * pow(max(dot(N, Hvec), 0.0), 38.0) * sea * 0.45;
            }
            if (uNight > 0.02) {
              float hab = (1.0 - sea) * (1.0 - smoothstep(0.25, 0.55, mtn));
              float regionM = smoothstep(0.54, 0.74, fbm2(p * 0.000024 + vec2(11.3, -6.2)));
              float towns = smoothstep(0.62, 0.86, noise2(p * 0.00022)) * regionM;
              float sparks = pow(noise2(p * 0.0011), 3.0) * towns;
              lit += mix(vec3(1.0, 0.68, 0.32), vec3(1.0, 0.88, 0.65), sparks) * (towns * 0.28 + sparks * 1.15) * hab * uNight * (1.0 - smoothstep(240000.0, 510000.0, vED));
            }
            float hiAir = smoothstep(2500.0, 14000.0, uAlt);
            float dHaze = 1.0 - exp(-vED / 185000.0);
            float limb = smoothstep(145000.0, 490000.0, vED);
            vec3 hazeCol = mix(uLimbCol, uFogCol, uWeatherHere * 0.75);
            lit = mix(lit, hazeCol, clamp(hiAir * 0.24 + dHaze * 0.66 + limb * 0.55, 0.0, 0.97));
            // Drifting cloud sea fallback only when volumetric clouds are not active
            if (uCloudFallback > 0.01) {
              vec2 cu = p * 0.000018 + uCloudOff * 0.9;
              float cn = fbm2(cu) * 0.72 + fbm2(cu * 2.8 + vec2(4.1, -2.7)) * 0.28;
              float cMask = smoothstep(0.92 - uCloudCover * 0.82, 1.10 - uCloudCover * 0.62, cn) * uCloudFallback * (1.0 - limb * 0.75);
              vec3 cLit = (uHemiCol * 1.4 + uSunCol * max(ndl, 0.12) * 1.05) * mix(0.84, 1.04, smoothstep(0.45, 0.85, cn));
              lit = mix(lit, mix(cLit, hazeCol, dHaze * 0.45), cMask * 0.86);
            }
            gl_FragColor = vec4(lit, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9.5; mesh.userData.keep = true;
      groundWorld.add(mesh);
      return mesh;
    })();
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9; mesh.userData.keep = true;
      groundWorld.add(mesh);
      return mesh;
    })();
=======
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9; mesh.userData.keep = true;
      groundDetail.add(mesh);
      return mesh;
    })();
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      root.scale.setScalar(14); root.userData.keep = true; groundWorld.add(root);
=======
      root.scale.setScalar(14); root.userData.keep = true; groundDetail.add(root);
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    // ---------- Floating Gallery Rock Island (?island=1) ----------
    // A ~500 m floating chunk of alpine rock with craggy tapered underside,
    // 6 bobbing satellite rocks with tiny pines, a mossy stream & waterfall
    // pouring off the SW cliff into the void and atomizing into mist!
    const islandFx = (() => {
      if (!ISLAND) return null;
      const grp = new THREE.Group();
      grp.userData.keep = true;
      R.add(grp);
      const cx = GALLERY_ISLAND.cx, cz = GALLERY_ISLAND.cz;

      // 1) Top surface of the floating rock (high-res polar-clipped terrain mesh)
      const rings = 34, segs = 96;
      const topRows = [];
      for (let i = 0; i <= rings; i++) {
        const frac = i / rings, row = [];
        for (let j = 0; j < segs; j++) {
          const th = (j / segs) * Math.PI * 2;
          const rMax = TER.islandRim(th);
          const r = rMax * Math.pow(frac, 0.85);
          const x = cx + Math.cos(th) * r, z = cz + Math.sin(th) * r;
          const y = TER.islandHeight(x, z) - (TER.padDist(x, z) < 0.5 ? 0.25 : 0);
          row.push([x, y, z]);
        }
        topRows.push(row);
      }
      const tPos = [], tCol = [];
      const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), d1 = new THREE.Vector3(), d2 = new THREE.Vector3();
      const addFace = (A, B, C2, forceRock = false) => {
        va.set(A[0], A[1], A[2]); vb.set(B[0], B[1], B[2]); vc.set(C2[0], C2[1], C2[2]);
        d1.subVectors(vb, va); d2.subVectors(vc, va); d1.cross(d2).normalize();
        const mx = (A[0] + B[0] + C2[0]) / 3, my = (A[1] + B[1] + C2[1]) / 3, mz = (A[2] + B[2] + C2[2]) / 3;
        let fc;
        if (forceRock) {
          const depthK = clamp(-my / 320, 0, 1);
          const n = TER.hash(mx * 0.3, mz * 0.3);
          fc = tmpC.setRGB(lerp(0.42, 0.14, depthK), lerp(0.39, 0.13, depthK), lerp(0.36, 0.15, depthK)).multiplyScalar(0.84 + n * 0.32);
        } else {
          fc = faceColor(mx, Math.max(my, -15), mz, Math.abs(d1.y));
        }
        for (const v of [A, B, C2]) { tPos.push(v[0], v[1], v[2]); tCol.push(fc.r, fc.g, fc.b); }
      };
      for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
        const a = topRows[i][j], b = topRows[i][(j + 1) % segs], c = topRows[i + 1][j], d = topRows[i + 1][(j + 1) % segs];
        addFace(a, c, b, false); addFace(b, c, d, false);
      }

      // 2) Craggy tapered underside joining the exact outer rim contour down to y = -340 m
      const underRings = 14;
      const uRows = [topRows[rings]];
      for (let k = 1; k <= underRings; k++) {
        const f = k / underRings;
        const taper = Math.pow(1 - f, 0.72);
        const yBase = -16 - Math.pow(f, 1.18) * 325;
        const row = [];
        for (let j = 0; j < segs; j++) {
          const th = (j / segs) * Math.PI * 2;
          const jag = 1 + (TER.fbm(Math.cos(th) * 2.5 + k * 0.7, Math.sin(th) * 2.5 - k * 0.5, 2) - 0.5) * 0.45 * (1 - f * 0.4);
          const r = TER.islandRim(th) * taper * jag;
          const x = cx + Math.cos(th) * r, z = cz + Math.sin(th) * r;
          const y = k === underRings ? -345 : yBase + (TER.hash(j * 13, k * 29) - 0.5) * 24 * (1 - f * 0.5);
          row.push([x, y, z]);
        }
        uRows.push(row);
      }
      for (let k = 0; k < underRings; k++) for (let j = 0; j < segs; j++) {
        const a = uRows[k][j], b = uRows[k][(j + 1) % segs], c = uRows[k + 1][j], d = uRows[k + 1][(j + 1) % segs];
        addFace(a, b, c, true); addFace(b, d, c, true);
      }
      const rockG = new THREE.BufferGeometry();
      rockG.setAttribute("position", new THREE.Float32BufferAttribute(tPos, 3));
      rockG.setAttribute("color", new THREE.Float32BufferAttribute(tCol, 3));
      rockG.computeVertexNormals();
      const islandMesh = new THREE.Mesh(rockG, landMat);
      islandMesh.receiveShadow = true; islandMesh.castShadow = true;
      grp.add(islandMesh);

      // 3) Six smaller drifting satellite rocks (with grassy caps & tiny pines)
      const sats = [];
      const satSpec = [
        [-165, -24, -145, 34, 62],
        [-210, 12, 195, 28, 52],
        [80, -45, -265, 26, 48],
        [480, 18, -110, 38, 72],
        [450, -30, 215, 30, 56],
        [-320, -58, 40, 22, 42],
      ];
      const rS = rng(818);
      for (let si = 0; si < satSpec.length; si++) {
        const [sx, sy, sz, rad, depth] = satSpec[si];
        const sg = new THREE.Group();
        sg.position.set(sx, sy, sz);
        // Tapered craggy cone body
        const cg = new THREE.ConeGeometry(rad, depth, 9, 3).rotateX(Math.PI).translate(0, -depth / 2, 0).toNonIndexed();
        const pa = cg.attributes.position, ca = new Float32Array(pa.count * 3);
        for (let i = 0; i < pa.count; i++) {
          const px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i);
          const j2 = 0.8 + TER.hash(Math.round(px * 0.4 + si * 7), Math.round(pz * 0.4 + py * 0.2)) * 0.4;
          pa.setXYZ(i, px * j2, py, pz * j2);
          const v = lerp(0.38, 0.16, clamp(-py / depth, 0, 1)) * (0.85 + rS() * 0.25);
          ca.set([v * 1.05, v, v * 0.96], i * 3);
        }
        cg.setAttribute("color", new THREE.BufferAttribute(ca, 3)); cg.computeVertexNormals();
        const bodyM = new THREE.Mesh(cg, landMat); bodyM.castShadow = bodyM.receiveShadow = true; sg.add(bodyM);
        // Mossy grassy top cap
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.82, rad * 0.96, 3.5, 9), new THREE.MeshLambertMaterial({ color: 0x4f6d30, flatShading: true }));
        cap.position.y = 1.6; cap.receiveShadow = true; sg.add(cap);
        // 4-6 miniature pines perched on top
        const pMat = new THREE.MeshLambertMaterial({ color: 0x2e4d28, flatShading: true });
        for (let k = 0; k < 5; k++) {
          const a = rS() * Math.PI * 2, d = Math.sqrt(rS()) * rad * 0.65, h = 5 + rS() * 5;
          const tr = new THREE.Mesh(new THREE.ConeGeometry(h * 0.28, h, 6), pMat);
          tr.position.set(Math.cos(a) * d, 3.2 + h * 0.45, Math.sin(a) * d); sg.add(tr);
        }
        grp.add(sg);
        sats.push({ g: sg, y0: sy, ph: si * 1.37, amp: 1.8 + (si % 3) * 0.9, sp: 0.28 + (si % 2) * 0.12 });
      }

      // 4) Alpine spring pond, brook & waterfall plunging off the SW cliff into mist
      const pond = new THREE.Mesh(new THREE.CircleGeometry(15, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1d4d5e, roughness: 0.08, metalness: 0.3 }));
      pond.position.set(54, TER.islandHeight(54, -24) + 0.35, -24);
      grp.add(pond);
      const fallTex = canvasTex(64, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const rr = rng(731);
        for (let i = 0; i < 120; i++) {
          const x = rr() * w, y = rr() * h, l = 22 + rr() * 80;
          g.fillStyle = `rgba(225,244,255,${0.25 + rr() * 0.55})`;
          g.fillRect(x, y, 1.5 + rr() * 2.5, l); g.fillRect(x, y - h, 1.5 + rr() * 2.5, l);
        }
      });
      fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping; fallTex.repeat.set(2, 6);
      const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, color: 0xe6f6ff, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide });
      // Curved waterfall ribbon pouring off (-23, y, -19) down 420 m into the void
      const fallLipY = TER.islandHeight(-23, -19);
      const fGeo = new THREE.PlaneGeometry(7.5, 420, 4, 28);
      const fp = fGeo.attributes.position, fc = new Float32Array(fp.count * 3);
      for (let i = 0; i < fp.count; i++) {
        const fy = 210 - fp.getY(i); // 0 at top lip -> 420 at bottom
        const frac = fy / 420;
        fp.setX(i, fp.getX(i) * (1 + frac * 4.2)); // spreads into a wide misty veil as it falls
        fp.setZ(i, Math.pow(frac, 0.65) * 32);     // arcs outward off the cliff
        const fade = Math.min(1, frac * 14) * (1 - smooth(frac, 0.52, 1.0));
        fc.set([fade, fade, fade], i * 3);
      }
      fGeo.setAttribute("color", new THREE.BufferAttribute(fc, 3));
      fallMat.vertexColors = true;
      const fallMesh = new THREE.Mesh(fGeo, fallMat);
      fallMesh.position.set(-25, fallLipY - 210, -19);
      fallMesh.rotation.y = -Math.PI * 0.62;
      fallMesh.renderOrder = 4;
      grp.add(fallMesh);

      // Drifting mist plumes atomizing off the waterfall into the void
      const mistSprites = [];
      for (let i = 0; i < 14; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xdff2ff, transparent: true, opacity: 0.22, depthWrite: false }));
        const frac = i / 14;
        sp.userData = { base: new THREE.Vector3(-34 - frac * 26, fallLipY - 12 - frac * 290, -24 - frac * 18), ph: i * 0.9, sc: 18 + frac * 75 };
        sp.position.copy(sp.userData.base); sp.scale.setScalar(sp.userData.sc); sp.renderOrder = 5;
        grp.add(sp); mistSprites.push(sp);
      }

      return {
        update(t) {
          fallTex.offset.y = (t * 0.45) % 1;
          for (const s of sats) s.g.position.y = s.y0 + Math.sin(t * s.sp + s.ph) * s.amp;
          for (const sp of mistSprites) {
            const u = sp.userData, drift = (t * 0.12 + u.ph) % 1;
            sp.position.set(u.base.x - drift * 22, u.base.y - drift * 35, u.base.z - drift * 12);
            sp.scale.setScalar(u.sc * (0.7 + drift * 0.8));
            sp.material.opacity = 0.24 * Math.sin(drift * Math.PI);
          }
        },
      };
    })();
=======
    // ---------- Floating Gallery Rock Island (?island=1) ----------
    // Procedural grass/earth/stratified-rock material shared by the main island
    // and its 6 sculpted satellite rocks, plus the SW spring pond & waterfall.
    const islandFx = (() => {
      if (!ISLAND) return null;
      const grp = new THREE.Group();
      grp.userData.keep = true;
      R.add(grp);
      const cx = GALLERY_ISLAND.cx, cz = GALLERY_ISLAND.cz;

      // Shared procedural terrain & stratified cliff material (grass, loam, exposed rock + bump)
      const islandMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.02 });
      islandMat.onBeforeCompile = (sh) => {
        sh.uniforms.uWet = WX.U.wet;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", `#include <common>
attribute float aCliff;
varying vec3 vIslP;
varying vec3 vIslN;
varying float vCliff;`)
          .replace("#include <project_vertex>", `#include <project_vertex>
vec3 islW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vIslP = vec3(islW.x, transformed.y, islW.z);
vIslN = normalize(objectNormal);
vCliff = aCliff;`);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", `#include <common>
uniform float uWet;
varying vec3 vIslP;
varying vec3 vIslN;
varying float vCliff;
${WX.NOISE}`)
          .replace("#include <map_fragment>", `#include <map_fragment>
vec3 islP = vIslP;
vec3 islN = normalize(vIslN);
float islNy = islN.y;
// Multi-scale top meadow: lush grass, moss, loam & fine blade/soil grain
float gMacro = fbm2(islP.xz * 0.02 + vec2(1.7, -4.3));
float gPatch = fbm2(islP.xz * 0.095 - vec2(5.2, 2.8));
float gFine = noise2(islP.xz * 1.25) * 0.6 + noise2(islP.xz * 3.8) * 0.4;
vec3 colGrass = mix(vec3(0.20, 0.34, 0.11), vec3(0.36, 0.44, 0.17), gMacro);
colGrass = mix(colGrass, vec3(0.14, 0.25, 0.09), smoothstep(0.55, 0.82, fbm2(islP.xz * 0.032 + vec2(12.0, -7.0))));
colGrass *= 0.84 + gFine * 0.30;
vec3 colEarth = mix(vec3(0.30, 0.23, 0.15), vec3(0.42, 0.35, 0.25), gFine);
float earthMix = clamp(smoothstep(0.91, 0.66, islNy) * 0.72 + smoothstep(0.64, 0.84, gPatch) * 0.55, 0.0, 1.0);
vec3 topCol = mix(colGrass, colEarth, earthMix);
// Stratified fractured alpine rock for slopes & tapered undersides
float rWarp = (fbm2(islP.xz * 0.028 + vec2(3.1, 7.4)) - 0.5) * 10.0;
float strata = sin((islP.y + rWarp) * 0.52) * 0.5 + 0.5;
float bands = fbm2(vec2((islP.x + islP.z) * 0.045, (islP.y + rWarp * 0.6) * 0.22));
float cracks = abs(noise3(islP * 0.13 + vec3(bands * 1.5)) - 0.5) * 2.0;
float rGrain = noise3(islP * 1.15);
vec3 colRock = mix(vec3(0.24, 0.25, 0.27), vec3(0.43, 0.39, 0.34), bands);
colRock = mix(colRock, vec3(0.49, 0.43, 0.33), strata * 0.34);
colRock *= mix(0.46, 1.08, smoothstep(0.05, 0.36, cracks));
colRock *= 0.88 + rGrain * 0.24;
colRock *= mix(0.48, 1.0, smoothstep(-160.0, -4.0, islP.y));
// Moss clinging to upward cliff ledges
float ledgeMoss = smoothstep(0.62, 0.86, islNy) * smoothstep(0.45, 0.75, gPatch) * (1.0 - smoothstep(-28.0, -2.0, -islP.y));
float islRockMask = clamp(vCliff * (1.0 - ledgeMoss * 0.55) + smoothstep(0.78, 0.44, islNy + (gPatch - 0.5) * 0.16), 0.0, 1.0);
diffuseColor.rgb = mix(topCol, colRock, islRockMask) * (1.0 - uWet * 0.26);
float islBumpH = mix(gFine * 0.45 + gPatch * 0.55, strata * 0.38 + bands * 0.32 + smoothstep(0.0, 0.35, cracks) * 0.22 + rGrain * 0.14, islRockMask);`)
          .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = mix(mix(0.94, 0.78, islRockMask), 0.22, uWet * 0.8);`)
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{
  vec3 dPosX = dFdx(-vViewPosition);
  vec3 dPosY = dFdy(-vViewPosition);
  vec3 r1 = cross(dPosY, normal);
  vec3 r2 = cross(normal, dPosX);
  float det = dot(dPosX, r1);
  if (abs(det) > 1e-8) {
    vec3 surfGrad = sign(det) * (dFdx(islBumpH) * r1 + dFdy(islBumpH) * r2);
    float bAmp = mix(0.14, 0.46, islRockMask) / max(abs(det), 1e-4);
    normal = normalize(normal - clamp(surfGrad * bAmp, vec3(-0.65), vec3(0.65)));
  }
}`);
      };
      islandMat.customProgramCacheKey = () => "islandRockMat";

      // Helper to build an indexed polar rock mesh (verified +Y top / outward underside winding)
      function buildPolarRock(topRings, underRings, segs, sampleTop, sampleUnder) {
        const totalRows = topRings + 1 + underRings;
        const pos = new Float32Array(totalRows * segs * 3);
        const cliff = new Float32Array(totalRows * segs);
        const rimPts = [];
        let vi = 0;
        for (let i = 0; i <= topRings; i++) {
          const frac = i / topRings;
          for (let j = 0; j < segs; j++) {
            const th = (j / segs) * Math.PI * 2;
            const p = sampleTop(frac, th, i, j);
            pos[vi * 3] = p[0]; pos[vi * 3 + 1] = p[1]; pos[vi * 3 + 2] = p[2];
            cliff[vi] = i === topRings ? 0.45 : 0.0;
            if (i === topRings) rimPts.push(p);
            vi++;
          }
        }
        for (let k = 1; k <= underRings; k++) {
          const f = k / underRings;
          for (let j = 0; j < segs; j++) {
            const th = (j / segs) * Math.PI * 2;
            const p = sampleUnder(f, th, k, j, rimPts[j]);
            pos[vi * 3] = p[0]; pos[vi * 3 + 1] = p[1]; pos[vi * 3 + 2] = p[2];
            cliff[vi] = 1.0;
            vi++;
          }
        }
        const idx = [];
        for (let r = 0; r < totalRows - 1; r++) {
          for (let j = 0; j < segs; j++) {
            const jn = (j + 1) % segs;
            const a = r * segs + j, b = r * segs + jn, c = (r + 1) * segs + j, d = (r + 1) * segs + jn;
            if (r > 0) idx.push(a, b, c);
            if (r < totalRows - 2) idx.push(b, d, c);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("aCliff", new THREE.BufferAttribute(cliff, 1));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      }

      // 1) Main floating island rock: smooth dense top + craggy ribbed underside
      const islandGeo = buildPolarRock(
        52, 16, 128,
        (frac, th) => {
          const r = TER.islandRim(th) * Math.pow(frac, 1.3);
          const x = cx + Math.cos(th) * r, z = cz + Math.sin(th) * r;
          const y = TER.islandHeight(x, z) - (TER.padDist(x, z) < 1.2 ? 0.32 : 0);
          return [x, y, z];
        },
        (f, th, k, j, rimP) => {
          // Slight rocky brow overhang at k=1, then craggy vertical ribs tapering to y = -295 m
          const brow = k === 1 ? 1.035 : Math.pow(1 - f, 0.72);
          const rib = 1 + (TER.fbm(Math.cos(th) * 3.1 + k * 0.32, Math.sin(th) * 3.1 - k * 0.28, 3) - 0.5) * 0.34 * (1 - f * 0.35);
          const r = k === 16 ? 0 : TER.islandRim(th) * brow * rib;
          const x = cx + Math.cos(th) * r, z = cz + Math.sin(th) * r;
          const yBase = lerp(rimP[1], rimP[1] - 18, Math.min(1, f * 5)) - Math.pow(f, 1.15) * 278;
          const ledge = (TER.fbm(Math.cos(th) * 4.5, f * 6.0, 2) - 0.5) * 16 * (1 - f);
          return [x, k === 16 ? -295 : yBase + ledge, z];
        },
      );
      const islandMesh = new THREE.Mesh(islandGeo, islandMat);
      islandMesh.receiveShadow = true; islandMesh.castShadow = true;
      grp.add(islandMesh);

      // 2) Six sculpted satellite floating rocks matching the main island's material
      const sats = [];
      const satSpec = [
        [-275, -18, -145, 36, 68],
        [-295, 16, 175, 30, 56],
        [45, -36, -285, 28, 52],
        [320, 22, -95, 40, 74],
        [295, -26, 220, 32, 60],
        [-365, -48, 30, 24, 46],
      ];
      const rS = rng(818);
      const miniTrunkM = new THREE.MeshLambertMaterial({ color: 0x4a3526 });
      const miniPineM = new THREE.MeshLambertMaterial({ color: 0x2f4d29, flatShading: true });
      for (let si = 0; si < satSpec.length; si++) {
        const [sx, sy, sz, rad, depth] = satSpec[si];
        const sg = new THREE.Group();
        sg.position.set(sx, sy, sz);
        const satRim = (th) => rad * (1 + 0.16 * Math.sin(3 * th + si * 1.4) + 0.11 * Math.cos(5 * th - si * 2.1) + 0.06 * Math.sin(7 * th + si));
        const satH = (x, z, frac) => (1 - frac * frac) * rad * 0.15 + (TER.fbm(x * 0.06 + si * 5, z * 0.06 - si * 3, 2) - 0.5) * 3.8;
        const bodyG = buildPolarRock(
          6, 8, 28,
          (frac, th) => {
            const r = satRim(th) * frac, x = Math.cos(th) * r, z = Math.sin(th) * r;
            return [x, satH(x, z, frac), z];
          },
          (f, th, k, j, rimP) => {
            const brow = k === 1 ? 1.04 : Math.pow(1 - f, 0.74);
            const jag = 1 + (TER.fbm(Math.cos(th) * 2.6 + si * 3 + k * 0.4, Math.sin(th) * 2.6 - k * 0.35, 2) - 0.5) * 0.36 * (1 - f * 0.35);
            const r = k === 8 ? 0 : satRim(th) * brow * jag;
            const y = k === 8 ? -depth : lerp(rimP[1], -depth, Math.pow(f, 1.1)) + (TER.hash(j * 11 + si * 7, k * 19) - 0.5) * 4.5 * (1 - f);
            return [Math.cos(th) * r, y, Math.sin(th) * r];
          },
        );
        const bodyM = new THREE.Mesh(bodyG, islandMat);
        bodyM.castShadow = bodyM.receiveShadow = true;
        sg.add(bodyM);
        // 5-7 miniature tiered pines rooted on the grassy dome
        const nTrees = 5 + (si % 3);
        for (let k = 0; k < nTrees; k++) {
          const a = rS() * Math.PI * 2, frac = Math.sqrt(rS()) * 0.62, r = satRim(a) * frac;
          const tx = Math.cos(a) * r, tz = Math.sin(a) * r, ty = satH(tx, tz, frac) - 0.3;
          const h = 5.5 + rS() * 5.5;
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.03, h * 0.055, h * 0.35, 5), miniTrunkM);
          tr.position.set(tx, ty + h * 0.16, tz); sg.add(tr);
          for (let ti = 0; ti < 3; ti++) {
            const c = new THREE.Mesh(new THREE.ConeGeometry(h * (0.28 - ti * 0.065), h * (0.44 - ti * 0.06), 7), miniPineM);
            c.position.set(tx, ty + h * (0.42 + ti * 0.22), tz); sg.add(c);
          }
        }
        grp.add(sg);
        sats.push({ g: sg, y0: sy, ph: si * 1.37, amp: 1.6 + (si % 3) * 0.85, sp: 0.26 + (si % 2) * 0.11 });
      }

      // 3) Alpine spring pond & SW waterfall plunging off the outer cliff rim into mist
      const pond = new THREE.Mesh(new THREE.CircleGeometry(14, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1a4858, roughness: 0.08, metalness: 0.28 }));
      pond.position.set(GALLERY_ISLAND.pondX, TER.islandHeight(GALLERY_ISLAND.pondX, GALLERY_ISLAND.pondZ) + 0.55, GALLERY_ISLAND.pondZ);
      grp.add(pond);
      const fallTex = canvasTex(64, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const rr = rng(731);
        for (let i = 0; i < 120; i++) {
          const x = rr() * w, y = rr() * h, l = 22 + rr() * 80;
          g.fillStyle = `rgba(225,244,255,${0.25 + rr() * 0.55})`;
          g.fillRect(x, y, 1.5 + rr() * 2.5, l); g.fillRect(x, y - h, 1.5 + rr() * 2.5, l);
        }
      });
      fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping; fallTex.repeat.set(2, 6);
      const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, color: 0xe6f6ff, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide });
      const fDx = Math.cos(GALLERY_ISLAND.fallTh), fDz = Math.sin(GALLERY_ISLAND.fallTh);
      const fR = TER.islandRim(GALLERY_ISLAND.fallTh);
      const fLipX = cx + fDx * fR, fLipZ = cz + fDz * fR;
      const fallLipY = TER.islandHeight(fLipX, fLipZ);
      const fGeo = new THREE.PlaneGeometry(8.0, 420, 4, 28);
      const fp = fGeo.attributes.position, fc = new Float32Array(fp.count * 3);
      for (let i = 0; i < fp.count; i++) {
        const fy = 210 - fp.getY(i);
        const frac = fy / 420;
        fp.setX(i, fp.getX(i) * (1 + frac * 4.2));
        fp.setZ(i, Math.pow(frac, 0.65) * 32);
        const fade = Math.min(1, frac * 14) * (1 - smooth(frac, 0.52, 1.0));
        fc.set([fade, fade, fade], i * 3);
      }
      fGeo.setAttribute("color", new THREE.BufferAttribute(fc, 3));
      fallMat.vertexColors = true;
      const fallMesh = new THREE.Mesh(fGeo, fallMat);
      fallMesh.position.set(fLipX + fDx * 2, fallLipY - 210, fLipZ + fDz * 2);
      fallMesh.rotation.y = Math.atan2(fDx, fDz);
      fallMesh.renderOrder = 4;
      grp.add(fallMesh);

      const mistSprites = [];
      for (let i = 0; i < 14; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xdff2ff, transparent: true, opacity: 0.22, depthWrite: false }));
        const frac = i / 14;
        sp.userData = { base: new THREE.Vector3(fLipX + fDx * (10 + frac * 28), fallLipY - 12 - frac * 290, fLipZ + fDz * (10 + frac * 28)), ph: i * 0.9, sc: 18 + frac * 75 };
        sp.position.copy(sp.userData.base); sp.scale.setScalar(sp.userData.sc); sp.renderOrder = 5;
        grp.add(sp); mistSprites.push(sp);
      }

      return {
        update(t) {
          fallTex.offset.y = (t * 0.45) % 1;
          for (const s of sats) s.g.position.y = s.y0 + Math.sin(t * s.sp + s.ph) * s.amp;
          for (const sp of mistSprites) {
            const u = sp.userData, drift = (t * 0.12 + u.ph) % 1;
            sp.position.set(u.base.x + fDx * drift * 24, u.base.y - drift * 35, u.base.z + fDz * drift * 24);
            sp.scale.setScalar(u.sc * (0.7 + drift * 0.8));
            sp.material.opacity = 0.24 * Math.sin(drift * Math.PI);
          }
        },
      };
    })();
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    // ---------- The valley lake and its mirror (lives in groundWorld) ----------
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2600), new THREE.MeshStandardMaterial({ color: 0x0f1c22, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.3 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(-900, TER.LAKE, 60);
    groundWorld.add(water);
=======
    // ---------- The valley lake and its mirror (lives in groundDetail) ----------
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2600), new THREE.MeshStandardMaterial({ color: 0x0f1c22, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.3 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(-900, TER.LAKE, 60);
    groundDetail.add(water);
>>>>>>> REPLACE

<<<<<<< SEARCH
    instancedTo(groundWorld, pineGeo, pineMat, lists.pine, { shadow: !ISLAND });
    instancedTo(groundWorld, broadGeo, leafMat, lists.broad, { shadow: !ISLAND });
    instancedTo(groundWorld, birchGeo, leafMat, lists.birch, { shadow: !ISLAND });
    refl.keep.add(instancedTo(groundWorld, farGeo, treeMat, lists.far, { spread: 0.18 }));
    refl.keep.add(near).add(far).add(sky);
    near.userData.keep = far.userData.keep = true;
    instancedTo(groundWorld, grassGeo, grassMat, lists.grass, { spread: 0.25 });
    addRocksTo(groundWorld, lists.rock);

    // Floating Gallery Island trees, boulders & grass (?island=1)
    if (ISLAND) {
      const il = { pine: [], broad: [], birch: [], rock: [], grass: [] };
      const ri = rng(517);
      const cx = GALLERY_ISLAND.cx, cz = GALLERY_ISLAND.cz;
      for (let x = cx - 280; x <= cx + 280; x += 6.5) for (let z = cz - 280; z <= cz + 280; z += 6.5) {
        const px = x + (ri() - 0.5) * 5.5, pz = z + (ri() - 0.5) * 5.5;
        if (TER.islandDist(px, pz) < 12 || !clearOf(px, pz)) continue;
        if (Math.hypot(px - 54, pz + 24) < 17) continue; // spring pond
        const h = TER.islandHeight(px, pz), s = slopeAt(px, pz, TER.islandHeight);
        if (s > 0.95) { if (ri() < 0.15 * dens) il.rock.push([px, h - 0.3, pz, 1.0 + ri() * 2.2, ri() * 6]); continue; }
        if (ri() < 0.025) il.rock.push([px, h - 0.2, pz, 0.6 + ri() * 1.5, ri() * 6]);
        const forest = TER.fbm(px / 70 + 11, pz / 70 - 5, 3);
        if (ri() > Math.max(0.18, (forest - 0.2) * 1.5) * dens) continue;
        const kind = ri() < 0.55 ? "pine" : ri() < 0.8 ? "broad" : "birch";
        il[kind].push([px, h - 0.15, pz, 0.72 + ri() * 0.75, ri() * 6.28]);
      }
      for (let i = 0; i < 4200 * dens; i++) {
        const px = -30 + ri() * 340, pz = -170 + ri() * 380;
        if (TER.islandDist(px, pz) < 10 || TER.padDist(px, pz) < 1.5 || slopeAt(px, pz, TER.islandHeight) > 0.85) continue;
        il.grass.push([px, TER.islandHeight(px, pz) - 0.03, pz, 0.7 + ri() * 0.9, ri() * 6.28]);
      }
      instancedTo(R.root, pineGeo, pineMat, il.pine, { shadow: true });
      instancedTo(R.root, broadGeo, leafMat, il.broad, { shadow: true });
      instancedTo(R.root, birchGeo, leafMat, il.birch, { shadow: true });
      instancedTo(R.root, grassGeo, grassMat, il.grass, { spread: 0.25 });
      addRocksTo(R.root, il.rock);
    }
=======
    instancedTo(groundDetail, pineGeo, pineMat, lists.pine, { shadow: !ISLAND });
    instancedTo(groundDetail, broadGeo, leafMat, lists.broad, { shadow: !ISLAND });
    instancedTo(groundDetail, birchGeo, leafMat, lists.birch, { shadow: !ISLAND });
    refl.keep.add(instancedTo(groundDetail, farGeo, treeMat, lists.far, { spread: 0.18 }));
    refl.keep.add(near).add(far).add(sky);
    near.userData.keep = far.userData.keep = true;
    instancedTo(groundDetail, grassGeo, grassMat, lists.grass, { spread: 0.25 });
    addRocksTo(groundDetail, lists.rock);

    // Floating Gallery Island trees, boulders & grass (?island=1)
    if (ISLAND) {
      const il = { pine: [], broad: [], birch: [], rock: [], grass: [] };
      const ri = rng(517);
      const cx = GALLERY_ISLAND.cx, cz = GALLERY_ISLAND.cz;
      for (let x = cx - 245; x <= cx + 245; x += 6.5) for (let z = cz - 245; z <= cz + 245; z += 6.5) {
        const px = x + (ri() - 0.5) * 5.5, pz = z + (ri() - 0.5) * 5.5;
        if (TER.islandDist(px, pz) < 12 || !clearOf(px, pz)) continue;
        // Keep the immediate west vista from deck/lookout/terrace, east bridge & spring pond open
        if (px < -12 && px > -78 && pz > -6 && pz < 44) continue;
        if (px > 12 && px < 35 && pz > 25 && pz < 34) continue;
        if (Math.hypot(px - GALLERY_ISLAND.pondX, pz - GALLERY_ISLAND.pondZ) < 16) continue;
        const h = TER.islandHeight(px, pz), s = slopeAt(px, pz, TER.islandHeight);
        if (s > 0.9) { if (ri() < 0.15 * dens) il.rock.push([px, h - 0.3, pz, 1.0 + ri() * 2.2, ri() * 6]); continue; }
        if (ri() < 0.025) il.rock.push([px, h - 0.2, pz, 0.6 + ri() * 1.5, ri() * 6]);
        const forest = TER.fbm(px / 70 + 11, pz / 70 - 5, 3);
        if (ri() > Math.max(0.18, (forest - 0.2) * 1.45) * dens) continue;
        const kind = ri() < 0.55 ? "pine" : ri() < 0.8 ? "broad" : "birch";
        il[kind].push([px, h - 0.15, pz, 0.72 + ri() * 0.75, ri() * 6.28]);
      }
      for (let i = 0; i < 4600 * dens; i++) {
        const px = cx - 220 + ri() * 440, pz = cz - 220 + ri() * 440;
        if (TER.islandDist(px, pz) < 10 || TER.padDist(px, pz) < 1.5 || slopeAt(px, pz, TER.islandHeight) > 0.85) continue;
        if (Math.hypot(px - GALLERY_ISLAND.pondX, pz - GALLERY_ISLAND.pondZ) < 15) continue;
        il.grass.push([px, TER.islandHeight(px, pz) - 0.03, pz, 0.7 + ri() * 0.9, ri() * 6.28]);
      }
      instancedTo(R.root, pineGeo, pineMat, il.pine, { shadow: true });
      instancedTo(R.root, broadGeo, leafMat, il.broad, { shadow: true });
      instancedTo(R.root, birchGeo, leafMat, il.birch, { shadow: true });
      instancedTo(R.root, grassGeo, grassMat, il.grass, { spread: 0.25 });
      addRocksTo(R.root, il.rock);
    }
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      boat.position.set(spot.x, TER.LAKE + 0.12, spot.z); boat.rotation.y = 0.6;
      g.add(boat); g.traverse((o) => { o.userData.keep = true; }); groundWorld.add(g); refl.keep.add(g);
=======
      boat.position.set(spot.x, TER.LAKE + 0.12, spot.z); boat.rotation.y = 0.6;
      g.add(boat); g.traverse((o) => { o.userData.keep = true; }); groundDetail.add(g); refl.keep.add(g);
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    // Floor covers the Floating Gallery Island, Sky City, and the Ground World 17.8 km below!
    function floor(x, z, y = 0) {
      const groundBelow = TER.height(x, z) + GROUND_Y;
      const onIsl = ISLAND && TER.islandDist(x, z) > -2;
      // (Claude) the hall and deck are solid even where they overhang the rock's wobbly rim:
      // the deck sits ~10 m past it at the west cliff, and you used to fall to the ground world.
      const islTop = inBuilding(x, z) || onDeck(x, z) ? 0 : onIsl ? TER.islandHeight(x, z) : -Infinity;
      const base = ISLAND ? (islTop <= y + 0.7 && islTop > -300 ? islTop : groundBelow) : (inBuilding(x, z) || onDeck(x, z) ? 0 : TER.height(x, z));
      let best = base <= y + 0.7 ? base : -Infinity;
      for (const s of SURF) { const h = s(x, z); if (h !== null && h > best && h <= y + 0.7) best = h; }
      return best === -Infinity ? base : best;
    }
=======
    // Floor covers the Floating Gallery Island, Sky City, and the Ground World 17.8 km below!
    function floor(x, z, y = 0) {
      const groundBelow = TER.height(x, z) + GROUND_Y;
      const onIsl = ISLAND && (inBuilding(x, z) || onDeck(x, z) || TER.islandDist(x, z) > -2);
      const islTop = inBuilding(x, z) || onDeck(x, z) ? 0 : onIsl ? TER.islandHeight(x, z) : -Infinity;
      // Stay solidly on the floating island whenever above its underside (never drop through on slopes)
      const base = ISLAND ? (onIsl && y > -120 ? islTop : groundBelow) : (inBuilding(x, z) || onDeck(x, z) ? 0 : TER.height(x, z));
      let best = base <= y + 0.7 ? base : -Infinity;
      for (const s of SURF) { const h = s(x, z); if (h !== null && h > best && h <= y + 0.7) best = h; }
      return best === -Infinity ? base : best;
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
      if (Q.shadow >= 2048) CLOUDS.load();
      CLOUDS.setSun(sd);
      cloudAmb.copy(look.hor).lerp(look.zen, 0.5).multiplyScalar(0.5 * night).add(cloudMoon.setRGB(0.05, 0.06, 0.09).multiplyScalar(moonVis * (1 - N.cover * 0.4)));
      const cloudGain = CLOUDS_GAIN * lerp(1.0, 0.38, hiK) * (1 - N.dark * 0.7 * lerp(1.0, 0.45, hiK));
      CLOUDS.tune(0.26 + 0.46 * N.cover, cloudGain, cloudAmb);
      S.sheet.value = CLOUDS.ready && Q.shadow >= 2048 ? 0 : 1;
=======
      if (Q.shadow >= 2048) CLOUDS.load();
      CLOUDS.setSun(sd);
      cloudAmb.copy(look.hor).lerp(look.zen, 0.5).multiplyScalar(0.5 * night).add(cloudMoon.setRGB(0.05, 0.06, 0.09).multiplyScalar(moonVis * (1 - N.cover * 0.4)));
      if (hiK > 0.01) cloudAmb.add(tmpC.copy(look.hor).lerp(look.zen, 0.4).multiplyScalar(0.16 * hiK * (1 - night) * (1 - N.dark * 0.5)));
      const cloudCov = lerp(0.26 + 0.46 * N.cover, clamp(0.56 + 0.28 * N.cover, 0.56, 0.86), hiK);
      const cloudGain = CLOUDS_GAIN * lerp(1.0, 0.78, hiK) * (1 - N.dark * lerp(0.7, 0.35, hiK));
      CLOUDS.tune(cloudCov, cloudGain, cloudAmb);
      S.sheet.value = CLOUDS.ready && Q.shadow >= 2048 ? 0 : 1;
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      earthU.uSunDir.value.copy(sd);
      earthU.uSunCol.value.copy(L.sun).multiplyScalar(smooth(e, -0.04, 0.08) * 1.1);
      earthU.uHemiCol.value.copy(L.hemiS).multiplyScalar(0.28 + 0.24 * smooth(e, -0.06, 0.18));
      earthU.uLimbCol.value.setRGB(0.26, 0.54, 0.92).lerp(look.hor, 0.3).multiplyScalar(0.08 + 0.92 * smooth(e, -0.14, 0.12));
      earthU.uFogCol.value.copy(fogBase); earthU.uNight.value = night; earthU.uWeatherHere.value = weatherHere;
=======
      earthU.uSunDir.value.copy(sd);
      earthU.uSunCol.value.copy(L.sun).multiplyScalar(smooth(e, -0.04, 0.08) * 1.1);
      earthU.uHemiCol.value.copy(L.hemiS).multiplyScalar(0.28 + 0.24 * smooth(e, -0.06, 0.18));
      earthU.uLimbCol.value.setRGB(0.26, 0.54, 0.92).lerp(look.hor, 0.3).multiplyScalar(0.08 + 0.92 * smooth(e, -0.14, 0.12));
      earthU.uFogCol.value.copy(fogBase); earthU.uNight.value = night; earthU.uWeatherHere.value = weatherHere;
      earthU.uCloudCover.value = cloudCov;
      earthU.uCloudFallback.value = CLOUDS.ready && Q.shadow >= 2048 ? 0 : smooth(alt, 2800, 5500);
      groundDetail.visible = alt < 6500;
      horizon.visible = alt < 6200;
>>>>>>> REPLACE

### Summary of Round 5 Changes

1. **Textured Floating Island & Satellite Rocks (`30-lobby.js`)**
   - Built a shared procedural `MeshStandardMaterial` (`islandMat`) using `WX.NOISE`: multi-scale meadow grass, moss, loam, and fine soil/blade grain on gentle ground; stratified fractured alpine granite/slate on slopes and cliff undersides; plus screen-space bump perturbation for sunlit rock strata and ground texture.
   - Rebuilt the main island as a smooth indexed polar mesh (`52 × 128` top + `16` ribbed underside rings) and fixed the inverted top-surface triangle winding from Round 4 so the textured top surface is properly front-facing.
   - Rebuilt all 6 satellite rocks as unified sculpted indexed meshes using the same `islandMat`, with irregular outlines, grassy mounds, craggy tapered undersides, and miniature 3-tiered pines.

2. **Gallery Hall Centered Well Inside the Island (`30-lobby.js`)**
   - Moved `GALLERY_ISLAND` centre from `cx: 210` to `cx: 12, cz: 22` (`radius: 205`), placing the hall, deck, lookout, lower terrace, east bridge, and lander courtyards well inside the island with >120 m of solid rock and landscaped grounds on every side.
   - Updated `TER.islandHeight` so the west side terraces cleanly below the deck & lower terrace into a wide walkable western meadow (instead of plunging `-800 m`), relocated the spring pond & SW waterfall to the outer SW rim, recentered island tree/grass scatter around `(12, 22)`, and hardened `floor()` so walking anywhere on the island stays solidly grounded.

3. **Flowing Sea of Volumetric Clouds Below (`11-clouds.js`, `30-lobby.js`)**
   - Extended `st.effect.clouds.maxRayDistance` dynamically up to `580 km` at high altitude in `11-clouds.js` and gave `localWeatherVelocity` a gentle drifting flow (`0.0014, 0.00045`).
   - Tuned `CLOUDS.tune(...)` at high altitude (`hiK > 0`, leaving ground level untouched) to raise coverage to `0.56–0.86`, boost sunlit cloud gain (`0.78×`), and add soft sky-scatter fill in `cloudAmb` so a billowing sea of clouds drifts beneath the island with Earth showing through the gaps.
   - Added a smooth drifting cloud-layer fallback in `earth` when volumetric clouds are inactive (low-tier settings or initial load).

4. **Smooth, Hazy Curved Earth Below (`30-lobby.js`)**
   - Moved detailed ground-world geometry (`near`, `far`, `horizon`, `water`, `dock`, `dragon`, ground trees/grass/rocks) into `groundDetail` and hid it above `6.2–6.5 km` (with a smooth altitude fade on `horizon` from `3.5–6.2 km`), completely removing the jagged white low-poly spikes while keeping everything intact if you fly down in the lander or load the default URL.
   - Lowered the curved `earth` shell cleanly below Takram's `750–2200 m` cloud layer (`y = -220 - curve - sink`), switched to smooth spherical normals, and replaced vertex-elevation facets with smooth per-pixel domain-warped continents/oceans and stratospheric Rayleigh haze melting into the blue horizon limb.

### What to Check
- Open `?island=1` and look from the deck, lookout, lower terrace, and surrounding grounds: confirm the hall sits well inside forested, textured rock grounds on all sides, and walking down onto the western meadow or out to the cliff rim has solid footing.
- Confirm the flowing volumetric cloud sea fills the vista below toward the curved horizon with soft, hazy curved Earth visible through gaps and zero white mountain spikes poking up.
- Open the default URL (no `?island=1`) to verify ground level looks unchanged, and test `N`/`P` autopilot or diving down from `?island=1` to confirm `groundDetail` reappears cleanly below ~6 km.

END OF ROUND 5