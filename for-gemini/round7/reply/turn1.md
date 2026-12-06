FILE: 00-head.html
<<<<<<< SEARCH
    <section>
      <h3>Quality</h3>
      <div class="seg" id="qualitySeg">
        <button data-q="auto">Auto</button><button data-q="low">Low</button><button data-q="medium">Medium</button><button data-q="high">High</button>
      </div>
      <p class="small" id="qualityNote" style="margin:0;color:var(--faint);font-size:0.72rem"></p>
    </section>
=======
    <section>
      <h3>Quality</h3>
      <div class="seg" id="qualitySeg">
        <button data-q="auto">Auto</button><button data-q="low">Low</button><button data-q="medium">Medium</button><button data-q="high">High</button><button data-q="ultra">Ultra</button>
      </div>
      <p class="small" id="qualityNote" style="margin:0;color:var(--faint);font-size:0.72rem"></p>
    </section>
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  const TIERS = {
    low: { dpr: 1, shadow: 0, density: 0.35, keep: 2, aniso: 2 },
    medium: { dpr: 1.35, shadow: 1024, density: 0.65, keep: 4, aniso: 4 },
    high: { dpr: 2, shadow: 2048, density: 1, keep: 6, aniso: 8 },
  };
  let tierName = settings.quality === "auto" ? autoQuality() : settings.quality;
  let Q = { ...TIERS[tierName] };
=======
  const TIERS = {
    low: { dpr: 1, shadow: 0, density: 0.35, keep: 2, aniso: 2 },
    medium: { dpr: 1.35, shadow: 1024, density: 0.65, keep: 4, aniso: 4 },
    high: { dpr: 2, shadow: 2048, density: 1, keep: 6, aniso: 8 },
    ultra: { dpr: 2, shadow: 4096, density: 1.5, keep: 10, aniso: 16, ultra: true },
  };
  const urlQ = new URLSearchParams(location.search).get("quality");
  if (urlQ && (urlQ === "auto" || TIERS[urlQ])) settings.quality = urlQ;
  let tierName = settings.quality === "auto" ? autoQuality() : TIERS[settings.quality] ? settings.quality : autoQuality();
  let Q = { ...TIERS[tierName] };
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
      shadows: (light, size = 40, far = 120) => {
        light.castShadow = Q.shadow > 0;
        if (!light.castShadow) return;
        light.shadow.mapSize.set(Q.shadow, Q.shadow);
=======
      shadows: (light, size = 40, far = 120) => {
        light.castShadow = Q.shadow > 0;
        if (!light.castShadow) return;
        const s = Math.min(Q.shadow, renderer.capabilities.maxTextureSize);
        light.shadow.mapSize.set(s, s);
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
    if (!post) {
      const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: tierName === "low" ? 0 : 4, stencilBuffer: true });
      rt.depthTexture = new THREE.DepthTexture(w * pr, h * pr, THREE.UnsignedInt248Type);
      rt.depthTexture.format = THREE.DepthStencilFormat;
      const composer = new EffectComposer(renderer, rt);
      const dp = new DrawPass();
      const ao = new GTAOPass(here.scene, camera, w * pr, h * pr, { depthTexture: rt.depthTexture });
      // (at half resolution: full-size it cost the city ~40% of its frame
      // rate; soft shading doesn't need every pixel)
      const aoSize = ao.setSize.bind(ao);
      ao.setSize = (sw, sh) => aoSize(Math.max(1, Math.round(sw / 2)), Math.max(1, Math.round(sh / 2)));
=======
    if (!post) {
      const msaa = tierName === "low" ? 0 : Q.ultra ? Math.min(8, renderer.capabilities.maxSamples || 4) : 4;
      const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: msaa, stencilBuffer: true });
      rt.depthTexture = new THREE.DepthTexture(w * pr, h * pr, THREE.UnsignedInt248Type);
      rt.depthTexture.format = THREE.DepthStencilFormat;
      const composer = new EffectComposer(renderer, rt);
      const dp = new DrawPass();
      const ao = new GTAOPass(here.scene, camera, w * pr, h * pr, { depthTexture: rt.depthTexture });
      // Half-res on medium/high; full-res on ultra.
      const aoSize = ao.setSize.bind(ao);
      ao.setSize = (sw, sh) => { const div = Q.ultra ? 1 : 2; aoSize(Math.max(1, Math.round(sw / div)), Math.max(1, Math.round(sh / div))); };
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
    const due = !(now - (here.shadowAt ?? -1e9) < 30);
    if (due) here.shadowAt = now;
=======
    const due = Q.ultra || !(now - (here.shadowAt ?? -1e9) < 30);
    if (due) here.shadowAt = now;
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
      const seen = !(now - (v.reg.shadowAt ?? -1e9) < 150);
      if (seen) v.reg.shadowAt = now;
=======
      const seen = !(now - (v.reg.shadowAt ?? -1e9) < (Q.ultra ? 60 : 150));
      if (seen) v.reg.shadowAt = now;
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  function setQuality(name) {
    tierName = name;
    Q = { ...TIERS[name] };
    gov.level = settings.quality === "auto" && settings.autoTier === name ? clamp(settings.autoLevel | 0, 0, SCALES.length - 1) : 0;
    gov.failed.clear();
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(innerWidth, innerHeight);
    const keep = here;
    for (const reg of Object.values(regions)) if (reg.loaded) { unloadRegion(reg); buildRegion(reg); }
    enter(keep, { quiet: true });
  }
=======
  function setQuality(name) {
    tierName = name;
    Q = { ...TIERS[name] };
    gov.level = settings.quality === "auto" && settings.autoTier === name ? clamp(settings.autoLevel | 0, 0, SCALES.length - 1) : 0;
    gov.failed.clear();
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(innerWidth, innerHeight);
    if (post) { post.w = 0; post.tuned = false; }
    CLOUDS.applyQuality?.();
    const keep = here;
    for (const reg of Object.values(regions)) if (reg.loaded) { unloadRegion(reg); buildRegion(reg); }
    enter(keep, { quiet: true });
  }
>>>>>>> REPLACE

FILE: 11-clouds.js
<<<<<<< SEARCH
    st.tune = (coverage, gain, amb, fade = 1) => {
      st.fade = fade;
      if (st.pass) st.pass.enabled = fade > 0.002;
      if (!st.effect) return;
      st.effect.coverage = coverage * fade;
      st.gain.value = gain * fade;
      if (amb) st.amb.value.copy(amb).multiplyScalar(fade);
    };
=======
    const applyPreset = (fx) => {
      fx.qualityPreset = Q.ultra ? "ultra" : "medium";
      if (Q.ultra && fx.clouds) {
        if ("multiScatteringOctaves" in fx.clouds) fx.clouds.multiScatteringOctaves = 8;
        if ("accurateSunSkyLight" in fx.clouds) fx.clouds.accurateSunSkyLight = true;
      }
    };
    st.applyQuality = () => { if (st.effect) applyPreset(st.effect); };

    st.tune = (coverage, gain, amb, fade = 1) => {
      st.fade = fade;
      if (st.pass) st.pass.enabled = fade > 0.002;
      if (!st.effect) return;
      st.effect.coverage = coverage * fade;
      st.gain.value = gain * fade;
      if (amb) st.amb.value.copy(amb).multiplyScalar(fade);
    };
>>>>>>> REPLACE

FILE: 11-clouds.js
<<<<<<< SEARCH
        // Extend cloud raymarch out to the ~480 km curved horizon when high up
        if (st.effect.clouds && "maxRayDistance" in st.effect.clouds) {
          st.effect.clouds.maxRayDistance = 2e5 + Math.min(1, trueAlt / 12000) * 3.8e5;
        }
=======
        // Extend cloud raymarch out to the curved horizon when high up
        if (st.effect.clouds && "maxRayDistance" in st.effect.clouds) {
          st.effect.clouds.maxRayDistance = (Q.ultra ? 2.6e5 : 2e5) + Math.min(1, trueAlt / 12000) * (Q.ultra ? 4.4e5 : 3.8e5);
        }
>>>>>>> REPLACE

FILE: 11-clouds.js
<<<<<<< SEARCH
        const fx = new cl.CloudsEffect(st.proxy);
        fx.worldToECEFMatrix.copy(st.frame);
        fx.qualityPreset = "medium";
=======
        const fx = new cl.CloudsEffect(st.proxy);
        fx.worldToECEFMatrix.copy(st.frame);
        applyPreset(fx);
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    if (Q.shadow) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(Q.shadow * 2, Q.shadow * 2);
      Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 600 });
      sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0003;
    }
=======
    if (Q.shadow) {
      sun.castShadow = true;
      const sm = Math.min(Q.shadow * 2, renderer.capabilities.maxTextureSize);
      sun.shadow.mapSize.set(sm, sm);
      const s0 = Q.ultra ? 120 : 70;
      Object.assign(sun.shadow.camera, { left: -s0, right: s0, top: s0, bottom: -s0, near: 10, far: 600 });
      sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0003;
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
    const HZ = { r0: 3500, r1: 42000, rings: Q.density >= 1 ? 120 : 84, segs: Q.density >= 1 ? 768 : 448, k: 16 };
=======
    const HZ = { r0: 3500, r1: 42000, rings: Q.ultra ? 168 : Q.density >= 1 ? 120 : 84, segs: Q.ultra ? 1024 : Q.density >= 1 ? 768 : 448, k: 16 };
>>>>>>> REPLACE

<<<<<<< SEARCH
    const earth = (() => {
      const rads = [0, 1800, 4200, 9500, 18000, 28000, 35500, 38800, 41800];
      const outerRings = Q.density >= 1 ? 66 : 46;
      for (let i = 1; i <= outerRings; i++) rads.push(41800 * Math.pow(560000 / 41800, i / outerRings));
      const g = buildCurvedCap(rads, Q.density >= 1 ? 192 : 128, (r, curve) => -220 - curve - (r > 3200 && r < 38500 ? 75 * (1 - smooth(r, 34500, 38500)) : 0));
      const hiDetail = Q.density >= 1 ? 1 : 0;
      const m = new THREE.ShaderMaterial({
        uniforms: earthU, side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec3 vEW;
varying vec3 vEN;
varying float vED;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vEW = w;
  vEN = normalize(mat3(modelMatrix) * normal);
  vED = distance(w, cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
}`,
        fragmentShader: `
#define EARTH_HI ${hiDetail}
#define CLOUDS_V6 ${CLOUDS_V6 ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uAlt, uTime, uWeatherHere, uCloudCov, uCloudDeckK;
uniform vec2 uWindOff, uPeakXZ;
varying vec3 vEW;
varying vec3 vEN;
varying float vED;
${CLOUD_GLSL}
float ridgedMtn(vec2 p) {
  float s = 0.0, a = 0.56;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(cnoise(p) * 2.0 - 1.0);
    s += a * n * n;
    p = ROT2 * p * 2.12 + vec2(4.3, -3.1);
    a *= 0.48;
  }
  return s;
}
float landElev(vec2 p, out float mtnMask, out float riverMask, out float glacialMask) {
  vec2 w = vec2(cfbm3(p * 0.000018 + vec2(1.4, -2.7)), cfbm3(p * 0.000018 + vec2(-5.2, 4.1))) - 0.5;
  // Macro continent + indented bays/peninsulas (~30-60 km SW/S opens to coastline & ocean)
  float macro = cfbm3(p * 0.0000105 + w * 0.72 + vec2(2.1, -1.3));
  float bays = cfbm3(p * 0.000044 + w * 0.35 - vec2(3.8, 5.2)) - 0.5;
  float swSea = dot(p - vec2(0.0, 22.0), vec2(-0.52, -0.854));
  float coastBias = 0.16 * (1.0 - smoothstep(14000.0, 42000.0, length(p - vec2(0.0, 22.0))))
                  - 0.28 * smoothstep(26000.0, 62000.0, swSea + bays * 28000.0);
  float base = (macro - 0.455) * 1.35 + bays * 0.24 + coastBias;
  // Alpine mountain belts + exact Dragon's Peak massif west of the valley
  float rRange = ridgedMtn(p * 0.000055 + w * 0.4 + vec2(3.3, -1.7));
  float westBelt = smoothstep(-2000.0, -7500.0, p.x) * (1.0 - smoothstep(14000.0, 32000.0, length(p - vec2(-11000.0, 0.0))));
  float peakD = length(p - uPeakXZ);
  float dragonMassif = exp(-peakD * peakD / 4.2e7) * (0.55 + 0.65 * rRange);
  float distChain = smoothstep(0.14, 0.45, base) * smoothstep(0.46, 0.78, cnoise(p * 0.000024 + vec2(7.2, -3.5)));
  mtnMask = clamp(dragonMassif * 1.15 + westBelt * 0.72 * smoothstep(0.32, 0.82, rRange) + distChain * smoothstep(0.34, 0.85, rRange), 0.0, 1.35);
  float elev = base + mtnMask * (0.42 + 0.52 * rRange);
  // Glacial Lake basin at (-760, 80) matching the ground world
  vec2 gp = vec2((p.x + 760.0) / 520.0, (p.y - 80.0) / 1120.0);
  float gd = length(gp) + (cnoise(p * 0.0014 + 2.1) - 0.5) * 0.34;
  glacialMask = 1.0 - smoothstep(0.78, 1.02, gd);
  elev = mix(elev, 0.04, smoothstep(1.9, 0.85, gd));
  // Meandering rivers & tributaries carving lowlands to the sea
  vec2 rw = w * 14000.0;
  float r1 = abs(cfbm3((p + rw * 0.45) * 0.000048 + vec2(6.1, -4.3)) - 0.5);
  float w1 = mix(0.0032, 0.0095, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv1 = (1.0 - smoothstep(w1 * 0.45, w1, r1)) * smoothstep(0.002, 0.04, elev) * (1.0 - smoothstep(0.36, 0.58, elev));
  float riv2 = 0.0;
#if EARTH_HI
  float r2 = abs(cfbm3((p + rw * 0.25) * 0.000125 + vec2(-2.9, 8.4)) - 0.5);
  float w2 = mix(0.0024, 0.0058, 1.0 - smoothstep(0.03, 0.38, elev));
  riv2 = (1.0 - smoothstep(w2 * 0.4, w2, r2)) * smoothstep(0.01, 0.06, elev) * (1.0 - smoothstep(0.42, 0.62, elev)) * 0.85;
#endif
  riverMask = clamp(max(riv1, riv2), 0.0, 1.0) * (1.0 - smoothstep(180000.0, 340000.0, vED));
  elev -= riverMask * 0.035;
  return elev;
}
void main() {
  vec2 p = vEW.xz;
  float mtnMask, riverMask, glacialMask;
  float elev = landElev(p, mtnMask, riverMask, glacialMask);
  // Distance-adaptive finite-difference relief normal (crisp straight down, zero horizon shimmer)
  float eps = clamp(vED * 0.0024, 48.0, 950.0);
  float dm1, dr1, dg1, dm2, dr2, dg2;
  float ex = landElev(p + vec2(eps, 0.0), dm1, dr1, dg1);
  float ez = landElev(p + vec2(0.0, eps), dm2, dr2, dg2);
  vec2 grad = vec2(ex - elev, ez - elev) / eps;
  float reliefScale = mix(1750.0, 820.0, smoothstep(25000.0, 180000.0, vED));
  vec3 Nland = normalize(vEN + vec3(-grad.x * reliefScale, 0.0, -grad.y * reliefScale));
  float slope = clamp(length(grad) * reliefScale * 0.72, 0.0, 1.0);

  // Water masks: ocean, glacial lake, lowland lakes, rivers
  float sea = 1.0 - smoothstep(-0.012, 0.012, elev);
  float shelf = smoothstep(-0.22, -0.004, elev) * sea;
  float regLake = (1.0 - smoothstep(0.038, 0.058, elev + (cnoise(p * 0.00024 + 5.1) - 0.5) * 0.09)) * (1.0 - sea) * smoothstep(0.55, 0.78, cnoise(p * 0.000095 - 2.3));
  float inlandWater = clamp(max(glacialMask, max(riverMask, regLake * 0.9)), 0.0, 1.0);
  float isWater = clamp(max(sea, inlandWater), 0.0, 1.0);

  // Multi-scale micro-detail for straight-down crispness
  float detMed = cnoise(p * 0.00055 + vec2(1.9, -4.1));
  float detFine = cnoise(p * 0.0028 - vec2(6.3, 2.4)) * 0.62 + cnoise(p * 0.0085 + vec2(3.1, 7.7)) * 0.38;
  float detailFade = 1.0 - smoothstep(35000.0, 120000.0, vED);

  // Agricultural patchwork fields (rotated parcel grids + hedgerow lines in gentle lowlands)
  vec2 fWarp = vec2(cnoise(p * 0.00022), cnoise(p * 0.00022 + 7.3)) * 280.0;
  vec2 fp = (ROT2 * p + fWarp) * 0.00118;
  vec2 fId = floor(fp), fUv = fract(fp);
  float fh = chash(fId);
  vec3 fieldCol = fh < 0.24 ? vec3(0.11, 0.24, 0.075)
                : fh < 0.48 ? vec3(0.19, 0.30, 0.105)
                : fh < 0.70 ? vec3(0.36, 0.32, 0.165)
                : fh < 0.86 ? vec3(0.25, 0.19, 0.12)
                            : vec3(0.27, 0.30, 0.16);
  float hedge = smoothstep(0.0, 0.065, min(min(fUv.x, 1.0 - fUv.x), min(fUv.y, 1.0 - fUv.y)));
  fieldCol *= mix(0.68, 1.0, mix(1.0, hedge, detailFade * 0.85));
  fieldCol *= 0.86 + detFine * 0.28;

  // Forests, foothills, alpine rock & snow
  float forestPatch = cfbm3(p * 0.00018 + vec2(9.2, -3.4));
  float forestMask = smoothstep(0.42, 0.66, forestPatch + smoothstep(0.16, 0.42, elev) * 0.28) * (1.0 - smoothstep(0.50, 0.72, elev));
  vec3 forestCol = mix(vec3(0.055, 0.13, 0.052), vec3(0.11, 0.185, 0.068), detMed) * (0.82 + detFine * 0.34);
  vec3 land = mix(fieldCol, forestCol, clamp(forestMask + smoothstep(0.22, 0.46, slope) * 0.45, 0.0, 1.0));
  // Coastal sand / shingle fringe
  float beach = smoothstep(0.032, 0.002, elev) * (1.0 - sea) * (1.0 - smoothstep(0.15, 0.38, slope));
  land = mix(land, vec3(0.48, 0.44, 0.33), beach * 0.72);
  // Towns & settlements (grey patches on gentle lowlands & near rivers/coast)
  float flatOk = (1.0 - sea) * (1.0 - inlandWater) * (1.0 - smoothstep(0.16, 0.34, elev)) * (1.0 - smoothstep(0.16, 0.35, slope));
  float townZone = cnoise(p * 0.00012 + vec2(11.3, -6.2)) * 0.65 + cnoise(p * 0.00038 - vec2(4.1, 8.7)) * 0.35;
  float townMask = smoothstep(0.65, 0.77, townZone + riverMask * 0.08 + beach * 0.05) * flatOk;
  vec2 stGrid = abs(fract(ROT2 * p * 0.0065) - 0.5);
  float streets = smoothstep(0.04, 0.11, min(stGrid.x, stGrid.y));
  vec3 townCol = mix(vec3(0.27, 0.27, 0.28), vec3(0.41, 0.40, 0.38), streets * 0.65 + detFine * 0.35);
  land = mix(land, townCol, townMask * 0.88);
  // Alpine granite/slate rock & snow-capped peaks (rock stays exposed on sheer cliffs!)
  vec3 rockCol = mix(vec3(0.21, 0.21, 0.22), vec3(0.40, 0.37, 0.33), detMed) * (0.78 + detFine * 0.42);
  float rockMask = clamp(smoothstep(0.38, 0.62, elev) * 0.85 + smoothstep(0.34, 0.62, slope), 0.0, 1.0);
  land = mix(land, rockCol, rockMask);
  float snowLine = 0.54 + (detMed - 0.5) * 0.12 + slope * 0.22;
  float snowMask = smoothstep(snowLine, snowLine + 0.14, elev + mtnMask * 0.14) * (1.0 - smoothstep(0.55, 0.84, slope));
  land = mix(land, vec3(0.86, 0.90, 0.96) * (0.94 + detFine * 0.08), snowMask);

  // Water colors: deep ocean, turquoise coastal shallows, bright alpine Glacial Lake & rivers
  vec3 deepOcean = vec3(0.018, 0.058, 0.135);
  vec3 coastWater = vec3(0.045, 0.185, 0.255);
  vec3 oceanCol = mix(deepOcean, coastWater, pow(shelf, 1.35) * (0.75 + 0.25 * detMed));
  vec3 inlandCol = mix(vec3(0.032, 0.11, 0.175), vec3(0.065, 0.22, 0.29), glacialMask * 0.78 + riverMask * 0.25);
  vec3 waterCol = mix(inlandCol, oceanCol, sea);
  vec3 albedo = mix(land, waterCol, isWater);

  // Lighting: 3D relief shading + valley cavity AO + synchronized cloud shadows!
  vec3 N = normalize(mix(Nland, vEN, isWater * 0.92));
  vec3 V = normalize(cameraPosition - vEW);
  float ndl = max(dot(N, uSunDir), 0.0);
  float flatSun = max(dot(vEN, uSunDir), 0.0);
  // Gently lift low-angle golden hour raking sun so flat fields & relief both read richly
  float sunLift = mix(1.0, 1.75, 1.0 - smoothstep(0.06, 0.42, uSunDir.y));
  float valleyAO = mix(0.62, 1.0, smoothstep(0.08, 0.55, elev + (1.0 - slope) * 0.35));

  // Real sun-projected cloud shadows on the ground!
  float cloudShadow = 0.0;
  if (uCloudDeckK > 0.01 && uSunDir.y > -0.04) {
    float shDist = clamp(2600.0 / max(uSunDir.y, 0.20), 1600.0, 9500.0);
    vec2 pSh = p + uSunDir.xz * shDist - uWindOff;
#if CLOUDS_V6
    vec2 swSh = cloudSwirl(pSh, uTime);
    vec2 cbSh = cloudBase(pSh, swSh, uTime, uCloudCov);
#else
    vec2 swSh = puffSwirl(pSh, uTime);
    vec2 cbSh = puffCluster(pSh, swSh, uTime, uCloudCov, 0.4);
#endif
    cloudShadow = cbSh.x * uCloudDeckK * (1.0 - smoothstep(220000.0, 400000.0, vED));
  }
  float sunVis = mix(1.0, 0.14, cloudShadow);
  vec3 lit = albedo * (uHemiCol * (0.95 * valleyAO) + uSunCol * (ndl * sunLift) * sunVis);

  // Crisp solar specular glint on ocean, Glacial Lake & winding rivers!
  if (isWater > 0.02 && uSunDir.y > -0.04) {
    vec3 H = normalize(uSunDir + V);
    float ndh = max(dot(N, H), 0.0);
    float glint = (pow(ndh, 96.0) * 1.9 + pow(ndh, 18.0) * 0.22) * isWater * sunVis * smoothstep(-0.04, 0.08, flatSun);
    lit += uSunCol * glint;
  }

  // Night city lights on town patches + faint road sparks
  if (uNight > 0.02) {
    float sparks = pow(cnoise(p * 0.0022), 2.8) * townMask;
    float roadGlow = smoothstep(0.84, 0.96, 1.0 - abs(cnoise(p * 0.00034 + 3.1) - 0.5) * 14.0) * flatOk * 0.25;
    float fadeN = 1.0 - smoothstep(220000.0, 480000.0, vED);
    lit += mix(vec3(1.0, 0.64, 0.26), vec3(1.0, 0.88, 0.62), sparks) * (townMask * 0.55 + sparks * 1.6 + roadGlow) * uNight * fadeN;
  }

  // Physically grounded aerial perspective: crystal-clear straight down, blue Rayleigh haze toward horizon!
  vec3 viewDir = normalize(vEW - cameraPosition);
  float viewCos = max(abs(dot(V, vEN)), 0.045);
  float airmass = clamp(1.0 / viewCos, 1.0, 26.0);
  float slantKm = min(vED * 0.001, 520.0);
  vec3 limbCol = mix(skyLimb(viewDir, uSunDir), uFogCol, uWeatherHere * 0.85);
  vec3 trans = exp(-vec3(0.014, 0.028, 0.056) * (max(airmass - 0.55, 0.0) * 1.05 + slantKm * 0.032));
  float limbEdge = smoothstep(210000.0, 485000.0, vED);
  float lowFog = uWeatherHere * (1.0 - exp(-slantKm * 0.035));
  lit = lit * trans + limbCol * (vec3(1.0) - trans);
  lit = mix(lit, limbCol, clamp(max(limbEdge, lowFog), 0.0, 1.0));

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
    const earth = (() => {
      const rads = [0, 1800, 4200, 9500, 18000, 28000, 35500, 38800, 41800];
      const outerRings = Q.ultra ? 96 : Q.density >= 1 ? 66 : 46;
      for (let i = 1; i <= outerRings; i++) rads.push(41800 * Math.pow(560000 / 41800, i / outerRings));
      const g = buildCurvedCap(rads, Q.ultra ? 256 : Q.density >= 1 ? 192 : 128, (r, curve) => -220 - curve - (r > 3200 && r < 38500 ? 75 * (1 - smooth(r, 34500, 38500)) : 0));
      const hiDetail = Q.ultra ? 2 : Q.density >= 1 ? 1 : 0;
      const m = new THREE.ShaderMaterial({
        uniforms: earthU, side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec3 vEW;
varying vec3 vEN;
varying float vED;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vEW = w;
  vEN = normalize(mat3(modelMatrix) * normal);
  vED = distance(w, cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
}`,
        fragmentShader: `
#define EARTH_HI ${hiDetail}
#define CLOUDS_V6 ${CLOUDS_V6 ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uAlt, uTime, uWeatherHere, uCloudCov, uCloudDeckK;
uniform vec2 uWindOff, uPeakXZ;
varying vec3 vEW;
varying vec3 vEN;
varying float vED;
${CLOUD_GLSL}
float ridgedMtn(vec2 p) {
  float s = 0.0, a = 0.56;
#if EARTH_HI >= 2
  for (int i = 0; i < 5; i++) {
#else
  for (int i = 0; i < 4; i++) {
#endif
    float n = 1.0 - abs(cnoise(p) * 2.0 - 1.0);
    s += a * n * n;
    p = ROT2 * p * 2.12 + vec2(4.3, -3.1);
    a *= 0.48;
  }
  return s;
}
float landElev(vec2 p, out float mtnMask, out float riverMask, out float glacialMask) {
  vec2 w = vec2(cfbm3(p * 0.000018 + vec2(1.4, -2.7)), cfbm3(p * 0.000018 + vec2(-5.2, 4.1))) - 0.5;
  // Macro continent + indented bays/peninsulas (~30-60 km SW/S opens to coastline & ocean)
  float macro = cfbm3(p * 0.0000105 + w * 0.72 + vec2(2.1, -1.3));
  float bays = cfbm3(p * 0.000044 + w * 0.35 - vec2(3.8, 5.2)) - 0.5;
  float swSea = dot(p - vec2(0.0, 22.0), vec2(-0.52, -0.854));
  float coastBias = 0.16 * (1.0 - smoothstep(14000.0, 42000.0, length(p - vec2(0.0, 22.0))))
                  - 0.28 * smoothstep(26000.0, 62000.0, swSea + bays * 28000.0);
  float base = (macro - 0.455) * 1.35 + bays * 0.24 + coastBias;
  // Alpine mountain belts + exact Dragon's Peak massif west of the valley
  float rRange = ridgedMtn(p * 0.000055 + w * 0.4 + vec2(3.3, -1.7));
  float westBelt = smoothstep(-2000.0, -7500.0, p.x) * (1.0 - smoothstep(14000.0, 32000.0, length(p - vec2(-11000.0, 0.0))));
  float peakD = length(p - uPeakXZ);
  float dragonMassif = exp(-peakD * peakD / 4.2e7) * (0.55 + 0.65 * rRange);
  float distChain = smoothstep(0.14, 0.45, base) * smoothstep(0.46, 0.78, cnoise(p * 0.000024 + vec2(7.2, -3.5)));
  mtnMask = clamp(dragonMassif * 1.15 + westBelt * 0.72 * smoothstep(0.32, 0.82, rRange) + distChain * smoothstep(0.34, 0.85, rRange), 0.0, 1.35);
  float elev = base + mtnMask * (0.42 + 0.52 * rRange);
#if EARTH_HI >= 2
  // Fine alpine spurs & glacial cirques straight below / mid-range
  float spur = 1.0 - abs(cnoise(ROT2 * p * 0.00028 + vec2(-4.1, 6.3)) * 2.0 - 1.0);
  elev += mtnMask * spur * spur * 0.085 * (1.0 - smoothstep(35000.0, 150000.0, vED));
#endif
  // Glacial Lake basin at (-760, 80) matching the ground world
  vec2 gp = vec2((p.x + 760.0) / 520.0, (p.y - 80.0) / 1120.0);
  float gd = length(gp) + (cnoise(p * 0.0014 + 2.1) - 0.5) * 0.34;
  glacialMask = 1.0 - smoothstep(0.78, 1.02, gd);
  elev = mix(elev, 0.04, smoothstep(1.9, 0.85, gd));
  // Meandering rivers & tributaries carving lowlands to the sea
  vec2 rw = w * 14000.0;
  float r1 = abs(cfbm3((p + rw * 0.45) * 0.000048 + vec2(6.1, -4.3)) - 0.5);
  float w1 = mix(0.0032, 0.0095, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv1 = (1.0 - smoothstep(w1 * 0.45, w1, r1)) * smoothstep(0.002, 0.04, elev) * (1.0 - smoothstep(0.36, 0.58, elev));
  float riv2 = 0.0;
#if EARTH_HI
  float r2 = abs(cfbm3((p + rw * 0.25) * 0.000125 + vec2(-2.9, 8.4)) - 0.5);
  float w2 = mix(0.0024, 0.0058, 1.0 - smoothstep(0.03, 0.38, elev));
  riv2 = (1.0 - smoothstep(w2 * 0.4, w2, r2)) * smoothstep(0.01, 0.06, elev) * (1.0 - smoothstep(0.42, 0.62, elev)) * 0.85;
#endif
#if EARTH_HI >= 2
  float r3 = abs(cfbm3((p + rw * 0.14) * 0.00028 + vec2(5.4, -7.2)) - 0.5);
  float w3 = mix(0.0018, 0.0040, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv3 = (1.0 - smoothstep(w3 * 0.38, w3, r3)) * smoothstep(0.012, 0.05, elev) * (1.0 - smoothstep(0.38, 0.56, elev)) * (1.0 - smoothstep(32000.0, 95000.0, vED)) * 0.72;
  riverMask = clamp(max(max(riv1, riv2), riv3), 0.0, 1.0) * (1.0 - smoothstep(250000.0, 440000.0, vED));
#else
  riverMask = clamp(max(riv1, riv2), 0.0, 1.0) * (1.0 - smoothstep(180000.0, 340000.0, vED));
#endif
  elev -= riverMask * 0.035;
  return elev;
}
void main() {
  vec2 p = vEW.xz;
  float mtnMask, riverMask, glacialMask;
  float elev = landElev(p, mtnMask, riverMask, glacialMask);
  // Distance-adaptive finite-difference relief normal (crisp straight down, zero horizon shimmer)
#if EARTH_HI >= 2
  float eps = clamp(vED * 0.0014, 24.0, 700.0);
  float reliefScale = mix(2250.0, 960.0, smoothstep(35000.0, 240000.0, vED));
#else
  float eps = clamp(vED * 0.0024, 48.0, 950.0);
  float reliefScale = mix(1750.0, 820.0, smoothstep(25000.0, 180000.0, vED));
#endif
  float dm1, dr1, dg1, dm2, dr2, dg2;
  float ex = landElev(p + vec2(eps, 0.0), dm1, dr1, dg1);
  float ez = landElev(p + vec2(0.0, eps), dm2, dr2, dg2);
  vec2 grad = vec2(ex - elev, ez - elev) / eps;
  vec3 Nland = normalize(vEN + vec3(-grad.x * reliefScale, 0.0, -grad.y * reliefScale));
  float slope = clamp(length(grad) * reliefScale * 0.72, 0.0, 1.0);

  // Water masks: ocean, glacial lake, lowland lakes, rivers
  float sea = 1.0 - smoothstep(-0.012, 0.012, elev);
  float shelf = smoothstep(-0.22, -0.004, elev) * sea;
  float regLake = (1.0 - smoothstep(0.038, 0.058, elev + (cnoise(p * 0.00024 + 5.1) - 0.5) * 0.09)) * (1.0 - sea) * smoothstep(0.55, 0.78, cnoise(p * 0.000095 - 2.3));
  float inlandWater = clamp(max(glacialMask, max(riverMask, regLake * 0.9)), 0.0, 1.0);
  float isWater = clamp(max(sea, inlandWater), 0.0, 1.0);

  // Multi-scale micro-detail for straight-down crispness
  float detMed = cnoise(p * 0.00055 + vec2(1.9, -4.1));
  float detFine = cnoise(p * 0.0028 - vec2(6.3, 2.4)) * 0.62 + cnoise(p * 0.0085 + vec2(3.1, 7.7)) * 0.38;
#if EARTH_HI >= 2
  float detailFade = 1.0 - smoothstep(65000.0, 210000.0, vED);
  float nearFade = 1.0 - smoothstep(22000.0, 78000.0, vED);
  float detMicro = cnoise(p * 0.024 + vec2(-2.7, 5.1));
  detFine = mix(detFine, detFine * 0.72 + detMicro * 0.28, nearFade);
#else
  float detailFade = 1.0 - smoothstep(35000.0, 120000.0, vED);
#endif

  // Agricultural patchwork fields (rotated parcel grids + hedgerow lines in gentle lowlands)
  vec2 fWarp = vec2(cnoise(p * 0.00022), cnoise(p * 0.00022 + 7.3)) * 280.0;
  vec2 fp = (ROT2 * p + fWarp) * 0.00118;
  vec2 fId = floor(fp), fUv = fract(fp);
  float fh = chash(fId);
  vec3 fieldCol = fh < 0.24 ? vec3(0.11, 0.24, 0.075)
                : fh < 0.48 ? vec3(0.19, 0.30, 0.105)
                : fh < 0.70 ? vec3(0.36, 0.32, 0.165)
                : fh < 0.86 ? vec3(0.25, 0.19, 0.12)
                            : vec3(0.27, 0.30, 0.16);
  float hedge = smoothstep(0.0, 0.065, min(min(fUv.x, 1.0 - fUv.x), min(fUv.y, 1.0 - fUv.y)));
  fieldCol *= mix(0.68, 1.0, mix(1.0, hedge, detailFade * 0.85));
#if EARTH_HI >= 2
  // Sub-parcels, plowed crop furrows & dark tree hedgerows straight below
  float furrow = sin((fh > 0.5 ? fUv.x : fUv.y) * 50.265 + fh * 6.28) * 0.5 + 0.5;
  float subEdge = smoothstep(0.0, 0.05, abs(fract((fh > 0.45 ? fUv.x : fUv.y) * 2.0) - 0.5));
  fieldCol *= mix(1.0, 0.91 + furrow * 0.16, nearFade * 0.85);
  fieldCol *= mix(0.76, 1.0, mix(1.0, subEdge, nearFade * 0.7));
#endif
  fieldCol *= 0.86 + detFine * 0.28;

  // Forests, foothills, alpine rock & snow
  float forestPatch = cfbm3(p * 0.00018 + vec2(9.2, -3.4));
  float forestMask = smoothstep(0.42, 0.66, forestPatch + smoothstep(0.16, 0.42, elev) * 0.28) * (1.0 - smoothstep(0.50, 0.72, elev));
  vec3 forestCol = mix(vec3(0.055, 0.13, 0.052), vec3(0.11, 0.185, 0.068), detMed) * (0.82 + detFine * 0.34);
  vec3 land = mix(fieldCol, forestCol, clamp(forestMask + smoothstep(0.22, 0.46, slope) * 0.45, 0.0, 1.0));
  // Coastal sand / shingle fringe
  float beach = smoothstep(0.032, 0.002, elev) * (1.0 - sea) * (1.0 - smoothstep(0.15, 0.38, slope));
  land = mix(land, vec3(0.48, 0.44, 0.33), beach * 0.72);
  // Towns & settlements (grey patches on gentle lowlands & near rivers/coast)
  float flatOk = (1.0 - sea) * (1.0 - inlandWater) * (1.0 - smoothstep(0.16, 0.34, elev)) * (1.0 - smoothstep(0.16, 0.35, slope));
  float townZone = cnoise(p * 0.00012 + vec2(11.3, -6.2)) * 0.65 + cnoise(p * 0.00038 - vec2(4.1, 8.7)) * 0.35;
  float townMask = smoothstep(0.65, 0.77, townZone + riverMask * 0.08 + beach * 0.05) * flatOk;
  vec2 stGrid = abs(fract(ROT2 * p * 0.0065) - 0.5);
  float streets = smoothstep(0.04, 0.11, min(stGrid.x, stGrid.y));
#if EARTH_HI >= 2
  // Regional highway & country road network connecting lowlands and towns
  float rd1 = abs(cfbm3(p * 0.000072 + vec2(3.1, -5.4)) - 0.5);
  float rd2 = abs(cfbm3(ROT2 * p * 0.000175 + vec2(-7.3, 2.9)) - 0.5);
  float hwy = (1.0 - smoothstep(0.0015, 0.0036, rd1)) * flatOk * detailFade;
  float secRd = (1.0 - smoothstep(0.0013, 0.0030, rd2)) * flatOk * nearFade * 0.68;
  float roadMask = clamp(max(hwy, secRd), 0.0, 1.0);
  land = mix(land, vec3(0.36, 0.35, 0.34) * (0.9 + detMicro * 0.2), roadMask * 0.85);
  // Finer city blocks & varied roof hues
  vec2 blkP = ROT2 * p * 0.0155;
  vec2 blkG = abs(fract(blkP) - 0.5);
  float blocks = smoothstep(0.05, 0.14, min(blkG.x, blkG.y));
  float rH = chash(floor(blkP));
  vec3 roofCol = rH < 0.35 ? vec3(0.45, 0.37, 0.32) : rH < 0.7 ? vec3(0.42, 0.42, 0.41) : vec3(0.33, 0.35, 0.38);
  vec3 townCol = mix(vec3(0.22, 0.22, 0.24), roofCol, mix(streets * 0.65 + detFine * 0.35, streets * blocks * 0.8 + detFine * 0.2, nearFade));
#else
  vec3 townCol = mix(vec3(0.27, 0.27, 0.28), vec3(0.41, 0.40, 0.38), streets * 0.65 + detFine * 0.35);
#endif
  land = mix(land, townCol, townMask * 0.88);
  // Alpine granite/slate rock & snow-capped peaks (rock stays exposed on sheer cliffs!)
  vec3 rockCol = mix(vec3(0.21, 0.21, 0.22), vec3(0.40, 0.37, 0.33), detMed) * (0.78 + detFine * 0.42);
  float rockMask = clamp(smoothstep(0.38, 0.62, elev) * 0.85 + smoothstep(0.34, 0.62, slope), 0.0, 1.0);
  land = mix(land, rockCol, rockMask);
  float snowLine = 0.54 + (detMed - 0.5) * 0.12 + slope * 0.22;
  float snowMask = smoothstep(snowLine, snowLine + 0.14, elev + mtnMask * 0.14) * (1.0 - smoothstep(0.55, 0.84, slope));
  land = mix(land, vec3(0.86, 0.90, 0.96) * (0.94 + detFine * 0.08), snowMask);

  // Water colors: deep ocean, turquoise coastal shallows, bright alpine Glacial Lake & rivers
  vec3 deepOcean = vec3(0.018, 0.058, 0.135);
  vec3 coastWater = vec3(0.045, 0.185, 0.255);
  vec3 oceanCol = mix(deepOcean, coastWater, pow(shelf, 1.35) * (0.75 + 0.25 * detMed));
#if EARTH_HI >= 2
  // Animated lacy coastline surf foam & shallow reef turquoise
  float surfZone = smoothstep(-0.022, -0.003, elev) * (1.0 - smoothstep(-0.001, 0.006, elev)) * sea;
  float waveLine = sin(elev * 520.0 - uTime * 1.15 + cnoise(p * 0.0022) * 5.0) * 0.5 + 0.5;
  float surfFoam = surfZone * smoothstep(0.45, 0.88, waveLine * (0.65 + 0.35 * detFine)) * (1.0 - smoothstep(28000.0, 140000.0, vED));
  oceanCol = mix(oceanCol, vec3(0.76, 0.86, 0.90), surfFoam * 0.72);
#endif
  vec3 inlandCol = mix(vec3(0.032, 0.11, 0.175), vec3(0.065, 0.22, 0.29), glacialMask * 0.78 + riverMask * 0.25);
  vec3 waterCol = mix(inlandCol, oceanCol, sea);
  vec3 albedo = mix(land, waterCol, isWater);

  // Lighting: 3D relief shading + valley cavity AO + synchronized cloud shadows!
#if EARTH_HI >= 2
  vec2 wq = p * 0.0045 + vec2(uTime * 0.035, -uTime * 0.024);
  float wn1 = cnoise(wq) - 0.5;
  float wn2 = cnoise(ROT2 * wq * 2.4 + vec2(-uTime * 0.05, uTime * 0.04)) - 0.5;
  vec3 Nwater = normalize(vEN + vec3(wn1 * 0.055 + wn2 * 0.03, 0.0, wn2 * 0.055 - wn1 * 0.03) * (0.35 + 0.65 * detailFade));
  vec3 N = normalize(mix(Nland, Nwater, isWater * 0.94));
#else
  vec3 N = normalize(mix(Nland, vEN, isWater * 0.92));
#endif
  vec3 V = normalize(cameraPosition - vEW);
  float ndl = max(dot(N, uSunDir), 0.0);
  float flatSun = max(dot(vEN, uSunDir), 0.0);
  // Gently lift low-angle golden hour raking sun so flat fields & relief both read richly
  float sunLift = mix(1.0, 1.75, 1.0 - smoothstep(0.06, 0.42, uSunDir.y));
  float valleyAO = mix(0.62, 1.0, smoothstep(0.08, 0.55, elev + (1.0 - slope) * 0.35));

  // Real sun-projected cloud shadows on the ground!
  float cloudShadow = 0.0;
  if (uCloudDeckK > 0.01 && uSunDir.y > -0.04) {
    float shDist = clamp(2600.0 / max(uSunDir.y, 0.20), 1600.0, 9500.0);
    vec2 pSh = p + uSunDir.xz * shDist - uWindOff;
#if CLOUDS_V6
    vec2 swSh = cloudSwirl(pSh, uTime);
    vec2 cbSh = cloudBase(pSh, swSh, uTime, uCloudCov);
#else
    vec2 swSh = puffSwirl(pSh, uTime);
    vec2 cbSh = puffCluster(pSh, swSh, uTime, uCloudCov, 0.4);
#endif
#if EARTH_HI >= 2
    cloudShadow = cbSh.x * uCloudDeckK * (1.0 - smoothstep(290000.0, 485000.0, vED));
#else
    cloudShadow = cbSh.x * uCloudDeckK * (1.0 - smoothstep(220000.0, 400000.0, vED));
#endif
  }
  float sunVis = mix(1.0, 0.14, cloudShadow);
  vec3 lit = albedo * (uHemiCol * (0.95 * valleyAO) + uSunCol * (ndl * sunLift) * sunVis);

  // Crisp solar specular glint on ocean, Glacial Lake & winding rivers!
  if (isWater > 0.02 && uSunDir.y > -0.04) {
    vec3 H = normalize(uSunDir + V);
    float ndh = max(dot(N, H), 0.0);
#if EARTH_HI >= 2
    float glint = (pow(ndh, 160.0) * 2.6 + pow(ndh, 24.0) * 0.30) * isWater * sunVis * smoothstep(-0.04, 0.08, flatSun);
#else
    float glint = (pow(ndh, 96.0) * 1.9 + pow(ndh, 18.0) * 0.22) * isWater * sunVis * smoothstep(-0.04, 0.08, flatSun);
#endif
    lit += uSunCol * glint;
  }

  // Night city lights on town patches + faint road sparks
  if (uNight > 0.02) {
    float sparks = pow(cnoise(p * 0.0022), 2.8) * townMask;
#if EARTH_HI >= 2
    float microSparks = pow(cnoise(p * 0.0075), 3.0) * townMask * nearFade;
    float roadGlow = roadMask * 0.55 + smoothstep(0.84, 0.96, 1.0 - abs(cnoise(p * 0.00034 + 3.1) - 0.5) * 14.0) * flatOk * 0.22;
    float fadeN = 1.0 - smoothstep(280000.0, 520000.0, vED);
    lit += mix(vec3(1.0, 0.64, 0.26), vec3(1.0, 0.92, 0.72), clamp(sparks + microSparks, 0.0, 1.0)) * (townMask * 0.55 + sparks * 1.6 + microSparks * 1.4 + roadGlow) * uNight * fadeN;
#else
    float roadGlow = smoothstep(0.84, 0.96, 1.0 - abs(cnoise(p * 0.00034 + 3.1) - 0.5) * 14.0) * flatOk * 0.25;
    float fadeN = 1.0 - smoothstep(220000.0, 480000.0, vED);
    lit += mix(vec3(1.0, 0.64, 0.26), vec3(1.0, 0.88, 0.62), sparks) * (townMask * 0.55 + sparks * 1.6 + roadGlow) * uNight * fadeN;
#endif
  }

  // Physically grounded aerial perspective: crystal-clear straight down, blue Rayleigh haze toward horizon!
  vec3 viewDir = normalize(vEW - cameraPosition);
  float viewCos = max(abs(dot(V, vEN)), 0.045);
  float airmass = clamp(1.0 / viewCos, 1.0, 26.0);
  float slantKm = min(vED * 0.001, 520.0);
  vec3 limbCol = mix(skyLimb(viewDir, uSunDir), uFogCol, uWeatherHere * 0.85);
#if EARTH_HI >= 2
  vec3 trans = exp(-vec3(0.011, 0.023, 0.048) * (max(airmass - 0.60, 0.0) * 0.95 + slantKm * 0.025));
  float limbEdge = smoothstep(275000.0, 525000.0, vED);
#else
  vec3 trans = exp(-vec3(0.014, 0.028, 0.056) * (max(airmass - 0.55, 0.0) * 1.05 + slantKm * 0.032));
  float limbEdge = smoothstep(210000.0, 485000.0, vED);
#endif
  float lowFog = uWeatherHere * (1.0 - exp(-slantKm * 0.035));
  lit = lit * trans + limbCol * (vec3(1.0) - trans);
  lit = mix(lit, limbCol, clamp(max(limbEdge, lowFog), 0.0, 1.0));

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

<<<<<<< SEARCH
    const cloudDeck = (() => {
      const CLOUD_TOP = 3600;
      const rads = [0, 3000, 7500, 14000, 24000, 38000];
      const outerRings = Q.density >= 1 ? 30 : 20;
      for (let i = 1; i <= outerRings; i++) rads.push(38000 * Math.pow(460000 / 38000, i / outerRings));
      const g = buildCurvedCap(rads, Q.density >= 1 ? 128 : 80, (_r, curve) => CLOUD_TOP - curve);
      const stepsV6 = Q.density >= 1 ? 16 : Q.density >= 0.6 ? 11 : 7; // (was 10/7/5: fewer streaks)
      const stepsPuff = Q.density >= 1 ? 18 : Q.density >= 0.6 ? 12 : 8;
      const shTaps = Q.density >= 0.6 ? 2 : 1;
      const fragV6 = `
#define CLOUD_STEPS ${stepsV6}
#define CLOUD_SH_TAPS ${shTaps}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark;
uniform vec2 uWindOff;
varying vec3 vCW;
varying vec3 vCN;
${CLOUD_GLSL}
float hgPhase(float cosT, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosT, 0.05), 1.5));
}
void main() {
  if (uCloudDeckK < 0.004) discard;
  vec3 toFrag = vCW - cameraPosition;
  float dist = length(toFrag);
  float distFade = 1.0 - smoothstep(180000.0, 410000.0, dist);
  if (distFade < 0.004) discard;
  vec3 rd = toFrag / max(dist, 1.0);
  float downCos = max(-rd.y, 0.12);
  float slabH = 2300.0; // (was 1600: taller clouds, more volume)
  float rayLen = min(slabH / downCos, 12000.0);
  float stepLen = rayLen / float(CLOUD_STEPS);
  float effStep = mix(min(stepLen, 420.0), 190.0, smoothstep(55000.0, 220000.0, dist));

  vec2 sw = cloudSwirl(vCW.xz - uWindOff, uTime);
  vec2 sunStepXZ = uSunDir.xz / max(uSunDir.y + 0.16, 0.22);
  float cosT = dot(rd, uSunDir);
  float phase = mix(hgPhase(cosT, 0.58), hgPhase(cosT, -0.22), 0.35);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  float stormFlash = 0.0;
  if (uDark > 0.62) {
    vec2 cell = floor((vCW.xz - uWindOff) * 0.000075);
    float slot = floor(uTime * 2.1 + chash(cell) * 19.0);
    float trig = step(0.985, chash(cell + slot * 7.13));
    stormFlash = trig * pow(1.0 - fract(uTime * 2.1 + chash(cell) * 19.0), 3.0) * smoothstep(0.62, 0.9, uDark);
  }

  float trans = 1.0;
  vec3 accum = vec3(0.0);
  float sunUp = smoothstep(-0.08, 0.05, uSunDir.y);
  vec3 moonTop = vec3(0.10, 0.13, 0.21) * uMoonVis;

  for (int i = 0; i < CLOUD_STEPS; i++) {
    float fi = (float(i) + jitter) / float(CLOUD_STEPS);
    float h = 1.0 - fi;
    vec3 sp = vCW + rd * (fi * rayLen);
    vec2 pW = sp.xz - uWindOff;
    vec2 cb = cloudBase(pW, sw, uTime, uCloudCov);
    if (cb.x > 0.01) {
      float baseCut = smoothstep(0.0, 0.16, h);
      float domeCut = 1.0 - smoothstep(max(0.18, cb.y * 0.54), max(0.24, cb.y), h);
      float erode = cnoise(pW * 0.00145 + sw * 0.00045 + vec2(h * 2.4, -h * 1.9 + uTime * 0.014));
      float d3 = cb.x * baseCut * domeCut;
      d3 = smoothstep(0.07, 0.72, d3 - (1.0 - erode) * (0.26 + 0.30 * h));
      if (d3 > 0.005) {
        float sh = 0.0;
        {
          float h1 = h + 0.25;
          if (h1 < 1.05) {
            vec2 cb1 = cloudBase(pW + sunStepXZ * 420.0, sw, uTime, uCloudCov);
            float dc1 = 1.0 - smoothstep(max(0.18, cb1.y * 0.54), max(0.24, cb1.y), h1);
            sh += cb1.x * dc1 * 0.72;
          }
        }
#if CLOUD_SH_TAPS >= 2
        {
          float h2 = h + 0.58;
          if (h2 < 1.15) {
            vec2 cb2 = cloudBase(pW + sunStepXZ * 1350.0, sw, uTime, uCloudCov);
            float dc2 = 1.0 - smoothstep(max(0.18, cb2.y * 0.54), max(0.24, cb2.y), h2);
            sh += cb2.x * dc2 * 1.05;
          }
        }
#endif
        float beer = exp(-sh * 2.45);
        float multi = exp(-sh * 0.52) * 0.34;
        float lightE = max(beer, multi);
        float topBias = mix(0.18, 1.0, smoothstep(0.04, 0.84, h)); // (darker bases read as more volume)
        vec3 direct = uSunCol * (0.82 + 0.45 * phase) * lightE * topBias * sunUp;
        vec3 ambient = mix(uHemiCol * 0.18, uHemiCol * 0.88, smoothstep(0.0, 0.82, h)) + moonTop * topBias;
        float stormDark = 1.0 - uDark * 0.54 * (1.0 - h * 0.45);
        vec3 sCol = (direct + ambient) * stormDark + vec3(0.55, 0.68, 1.0) * stormFlash * d3 * 1.4;

        float sigma = d3 * (effStep * 0.0031);
        float stepA = 1.0 - exp(-sigma);
        accum += trans * sCol * stepA;
        trans *= (1.0 - stepA);
        if (trans < 0.02) { trans = 0.0; break; }
      }
    }
  }

  float alpha = (1.0 - trans) * distFade * uCloudDeckK;
  if (alpha < 0.003) discard;
  vec3 cloudRgb = accum / max(1.0 - trans, 1e-4);

  float slantKm = min(dist * 0.001, 460.0);
  float cHaze = 1.0 - exp(-max(slantKm - 24.0, 0.0) * 0.0065);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.88, 0.0, 0.92));

  gl_FragColor = vec4(cloudRgb, alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
      const fragPuff = `
#define PUFF_STEPS ${stepsPuff}
#define PUFF_SH_TAPS ${shTaps}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark;
uniform vec2 uWindOff;
varying vec3 vCW;
varying vec3 vCN;
${CLOUD_GLSL}
float hgPhase(float cosT, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosT, 0.05), 1.5));
}
float puffCell(vec2 p) {
  vec2 n = floor(p), f = fract(p);
  float d2 = 1.8;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 id = n + g;
      vec2 o = vec2(chash(id), chash(id + vec2(37.1, 17.3)));
      vec2 r = g + (0.14 + 0.72 * o) - f;
      d2 = min(d2, dot(r, r));
    }
  }
  return clamp(1.0 - sqrt(d2) * 0.92, 0.0, 1.0);
}
float puffRelief(vec2 p, vec2 sw, float t, float cov, float fineK) {
  vec2 pc = puffCluster(p, sw, t, cov, fineK);
  float w1 = puffCell((p + sw * 0.35) * 0.00054 + vec2(t * 0.003, -t * 0.002));
  float w2 = mix(0.45, puffCell(ROT2 * p * 0.00125 + vec2(-t * 0.005, t * 0.004)), fineK);
  float cauli = smoothstep(0.06, 0.86, w1 * 0.65 + w2 * 0.35);
  return pc.y * (0.66 + 0.46 * cauli);
}
void main() {
  if (uCloudDeckK < 0.004) discard;
  vec3 toFrag = vCW - cameraPosition;
  float dist = length(toFrag);
  float distFade = 1.0 - smoothstep(185000.0, 410000.0, dist);
  if (distFade < 0.004) discard;
  vec3 rd = toFrag / max(dist, 1.0);

  // Compact slant depth & fine step spacing eliminate grazing-angle vertical streaks
  float downCos = max(-rd.y, 0.20);
  float slabH = mix(1150.0, 620.0, smoothstep(0.42, 0.18, downCos));
  float rayLen = min(slabH / downCos, 3800.0);
  float stepLen = rayLen / float(PUFF_STEPS);
  float effStep = mix(min(stepLen, 210.0), 130.0, smoothstep(45000.0, 200000.0, dist));
  float fineK = 1.0 - smoothstep(22000.0, 72000.0, dist);

  vec2 sw = puffSwirl(vCW.xz - uWindOff, uTime);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  float trans = 1.0;
  float wSum = 0.0;
  vec2 hitPAcc = vec2(0.0);
  float hitHAcc = 0.0;
  float edgeDens = 0.0;

  for (int i = 0; i < PUFF_STEPS; i++) {
    float fi = (float(i) + jitter) / float(PUFF_STEPS);
    float h = 1.0 - fi;
    vec3 sp = vCW + rd * (fi * rayLen);
    vec2 pW = sp.xz - uWindOff;
    vec2 pc = puffCluster(pW, sw, uTime, uCloudCov, fineK);
    if (pc.x > 0.005) {
      float baseCut = smoothstep(0.0, 0.15, h);
      float domeCut = 1.0 - smoothstep(max(0.12, pc.y * 0.56), max(0.18, pc.y), h);
      float d3 = pc.x * baseCut * domeCut;
      if (d3 > 0.004) {
        float sigma = d3 * (effStep * 0.0052);
        float stepA = 1.0 - exp(-sigma);
        float w = trans * stepA;
        hitPAcc += pW * w;
        hitHAcc += h * w;
        wSum += w;
        edgeDens = max(edgeDens, d3);
        trans *= (1.0 - stepA);
        if (trans < 0.015) { trans = 0.0; break; }
      }
    }
  }

  float rawAlpha = 1.0 - trans;
  float alpha = rawAlpha * distFade * uCloudDeckK;
  if (alpha < 0.003 || wSum < 1e-5) discard;

  // Sculpted 3D cauliflower dome shading evaluated at the weighted puff surface
  vec2 hitP = hitPAcc / wSum;
  float hitH = hitHAcc / wSum;
  float eps = mix(115.0, 320.0, smoothstep(20000.0, 95000.0, dist));
  float r0 = puffRelief(hitP, sw, uTime, uCloudCov, fineK);
  float rx = puffRelief(hitP + vec2(eps, 0.0), sw, uTime, uCloudCov, fineK);
  float rz = puffRelief(hitP + vec2(0.0, eps), sw, uTime, uCloudCov, fineK);
  vec2 gP = vec2(rx - r0, rz - r0) / eps;
  vec3 Npuff = normalize(vec3(-gP.x * 1650.0, 1.0, -gP.y * 1650.0));

  // Directional cloud-on-cloud self-shadowing toward the sun
  vec2 sunStepXZ = uSunDir.xz / max(uSunDir.y + 0.18, 0.24);
  float sh = 0.0;
  {
    vec2 pc1 = puffCluster(hitP + sunStepXZ * 440.0, sw, uTime, uCloudCov, fineK * 0.6);
    float occ1 = smoothstep(hitH + 0.04, hitH + 0.34, pc1.y) * pc1.x;
    sh += occ1 * 0.85;
  }
#if PUFF_SH_TAPS >= 2
  {
    vec2 pc2 = puffCluster(hitP + sunStepXZ * 1350.0, sw, uTime, uCloudCov, 0.2);
    float occ2 = smoothstep(hitH + 0.10, hitH + 0.55, pc2.y) * pc2.x;
    sh += occ2 * 1.05;
  }
#endif
  float beer = exp(-sh * 2.2);
  float multi = exp(-sh * 0.55) * 0.36;
  float selfShadow = max(beer, multi);

  float cosT = dot(rd, uSunDir);
  float phase = mix(hgPhase(cosT, 0.56), hgPhase(cosT, -0.22), 0.35);
  float ndl = clamp((dot(Npuff, uSunDir) + 0.22) / 1.22, 0.0, 1.0);
  float topBias = mix(0.30, 1.0, smoothstep(0.06, 0.82, hitH));
  float cauliAO = mix(0.68, 1.0, smoothstep(0.10, 0.72, r0));
  float sunUp = smoothstep(-0.08, 0.05, uSunDir.y);

  // Soft silver-lining glow along thin puff rims facing the sun
  float rim = (1.0 - smoothstep(0.25, 0.85, rawAlpha)) * pow(max(cosT, 0.0), 4.0) * 0.45;
  vec3 direct = uSunCol * (ndl * 0.92 + 0.26 * phase + rim) * selfShadow * topBias * sunUp;
  vec3 moonTop = vec3(0.10, 0.13, 0.21) * uMoonVis;
  vec3 ambient = mix(uHemiCol * 0.28, uHemiCol * 0.92, smoothstep(0.05, 0.85, hitH)) * cauliAO + moonTop * topBias;

  float stormFlash = 0.0;
  if (uDark > 0.62) {
    vec2 cell = floor(hitP * 0.000075);
    float slot = floor(uTime * 2.1 + chash(cell) * 19.0);
    float trig = step(0.985, chash(cell + slot * 7.13));
    stormFlash = trig * pow(1.0 - fract(uTime * 2.1 + chash(cell) * 19.0), 3.0) * smoothstep(0.62, 0.9, uDark);
  }
  float stormDark = 1.0 - uDark * 0.54 * (1.0 - hitH * 0.45);
  vec3 cloudRgb = (direct + ambient) * stormDark + vec3(0.55, 0.68, 1.0) * stormFlash * edgeDens * 1.4;

  // Crisp puffs within ~40 km, gently gathering atmospheric haze toward the horizon
  float slantKm = min(dist * 0.001, 460.0);
  float cHaze = 1.0 - exp(-max(slantKm - 26.0, 0.0) * 0.0065);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.88, 0.0, 0.92));

  gl_FragColor = vec4(cloudRgb, alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
=======
    const cloudDeck = (() => {
      const CLOUD_TOP = Q.ultra ? 4200 : 3600;
      const rads = [0, 3000, 7500, 14000, 24000, 38000];
      const outerRings = Q.ultra ? 48 : Q.density >= 1 ? 30 : 20;
      const maxR = Q.ultra ? 520000 : 460000;
      for (let i = 1; i <= outerRings; i++) rads.push(38000 * Math.pow(maxR / 38000, i / outerRings));
      const g = buildCurvedCap(rads, Q.ultra ? 192 : Q.density >= 1 ? 128 : 80, (_r, curve) => CLOUD_TOP - curve);
      const stepsV6 = Q.ultra ? 40 : Q.density >= 1 ? 16 : Q.density >= 0.6 ? 11 : 7; // (was 10/7/5: fewer streaks)
      const stepsPuff = Q.ultra ? 36 : Q.density >= 1 ? 18 : Q.density >= 0.6 ? 12 : 8;
      const shTaps = Q.ultra ? 4 : Q.density >= 0.6 ? 2 : 1;
      const fragV6 = `
#define CLOUD_STEPS ${stepsV6}
#define CLOUD_SH_TAPS ${shTaps}
#define CLOUD_ULTRA ${Q.ultra ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark;
uniform vec2 uWindOff;
varying vec3 vCW;
varying vec3 vCN;
${CLOUD_GLSL}
float hgPhase(float cosT, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosT, 0.05), 1.5));
}
void main() {
  if (uCloudDeckK < 0.004) discard;
  vec3 toFrag = vCW - cameraPosition;
  float dist = length(toFrag);
#if CLOUD_ULTRA
  float distFade = 1.0 - smoothstep(250000.0, 505000.0, dist);
#else
  float distFade = 1.0 - smoothstep(180000.0, 410000.0, dist);
#endif
  if (distFade < 0.004) discard;
  vec3 rd = toFrag / max(dist, 1.0);
#if CLOUD_ULTRA
  float downCos = max(-rd.y, 0.14);
  float slabH = 3100.0;
  float rayLen = min(slabH / downCos, 14500.0);
  float effLen = min(rayLen, mix(5200.0, 2600.0, smoothstep(65000.0, 280000.0, dist)));
  float effStep = effLen / float(CLOUD_STEPS);
  float fineK = 1.0 - smoothstep(45000.0, 175000.0, dist);
#else
  float downCos = max(-rd.y, 0.12);
  float slabH = 2300.0; // (was 1600: taller clouds, more volume)
  float rayLen = min(slabH / downCos, 12000.0);
  float stepLen = rayLen / float(CLOUD_STEPS);
  float effStep = mix(min(stepLen, 420.0), 190.0, smoothstep(55000.0, 220000.0, dist));
#endif

  vec2 sw = cloudSwirl(vCW.xz - uWindOff, uTime);
  vec2 sunStepXZ = uSunDir.xz / max(uSunDir.y + 0.16, 0.22);
  float cosT = dot(rd, uSunDir);
  float phase = mix(hgPhase(cosT, 0.58), hgPhase(cosT, -0.22), 0.35);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  float stormFlash = 0.0;
  if (uDark > 0.62) {
    vec2 cell = floor((vCW.xz - uWindOff) * 0.000075);
    float slot = floor(uTime * 2.1 + chash(cell) * 19.0);
    float trig = step(0.985, chash(cell + slot * 7.13));
    stormFlash = trig * pow(1.0 - fract(uTime * 2.1 + chash(cell) * 19.0), 3.0) * smoothstep(0.62, 0.9, uDark);
  }

  float trans = 1.0;
  vec3 accum = vec3(0.0);
  float sunUp = smoothstep(-0.08, 0.05, uSunDir.y);
  vec3 moonTop = vec3(0.10, 0.13, 0.21) * uMoonVis;

  for (int i = 0; i < CLOUD_STEPS; i++) {
    float fi = (float(i) + jitter) / float(CLOUD_STEPS);
    float h = 1.0 - fi;
    vec3 sp = vCW + rd * (fi * rayLen);
    vec2 pW = sp.xz - uWindOff;
    vec2 cb = cloudBase(pW, sw, uTime, uCloudCov);
#if CLOUD_ULTRA
    if (cb.x > 0.005) {
      float billow = 1.0 - abs(cnoise((pW + sw * 0.45) * 0.00052 + vec2(uTime * 0.005, -uTime * 0.004)) * 2.0 - 1.0);
      billow *= billow;
      float topH = clamp(cb.y * (0.78 + 0.34 * billow), 0.0, 1.0);
      float baseCut = smoothstep(0.0, 0.14, h);
      float domeCut = 1.0 - smoothstep(max(0.14, topH * 0.48), max(0.22, topH), h);
      vec2 eUV = pW * 0.00145 + sw * 0.00045;
      float e1 = cnoise(eUV + vec2(h * 2.6, -h * 2.1 + uTime * 0.014));
      float e2 = cnoise(ROT2 * eUV * 2.35 + vec2(-h * 4.2 + 5.7, h * 3.5 - uTime * 0.022));
      float e3 = mix(0.5, cnoise(eUV * 5.2 + vec2(h * 6.8 - 3.1, -h * 5.4 + uTime * 0.03)), fineK);
      float erode = e1 * 0.56 + e2 * 0.30 + e3 * 0.14;
      float d3 = cb.x * baseCut * domeCut;
      d3 = smoothstep(0.03, 0.68, d3 - (1.0 - erode) * (0.20 + 0.36 * h + 0.16 * (1.0 - cb.x)));
      if (d3 > 0.004) {
        float sh = 0.0;
        {
          float h1 = h + 0.11;
          if (h1 < 1.05) {
            vec2 cb1 = cloudBase(pW + sunStepXZ * 220.0, sw, uTime, uCloudCov);
            float dc1 = 1.0 - smoothstep(max(0.14, cb1.y * 0.50), max(0.22, cb1.y), h1);
            sh += cb1.x * dc1 * (0.42 + 0.24 * e1);
          }
        }
        {
          float h2 = h + 0.26;
          if (h2 < 1.08) {
            vec2 cb2 = cloudBase(pW + sunStepXZ * 620.0, sw, uTime, uCloudCov);
            float dc2 = 1.0 - smoothstep(max(0.14, cb2.y * 0.50), max(0.22, cb2.y), h2);
            sh += cb2.x * dc2 * 0.68;
          }
        }
        {
          float h3 = h + 0.50;
          if (h3 < 1.12) {
            vec2 cb3 = cloudBase(pW + sunStepXZ * 1450.0, sw, uTime, uCloudCov);
            float dc3 = 1.0 - smoothstep(max(0.14, cb3.y * 0.50), max(0.22, cb3.y), h3);
            sh += cb3.x * dc3 * 0.88;
          }
        }
        {
          float h4 = h + 0.85;
          if (h4 < 1.20) {
            vec2 cb4 = cloudBase(pW + sunStepXZ * 3200.0, sw, uTime, uCloudCov);
            float dc4 = 1.0 - smoothstep(max(0.14, cb4.y * 0.50), max(0.22, cb4.y), h4);
            sh += cb4.x * dc4 * 1.05;
          }
        }
        float beer = exp(-sh * 1.65);
        float multi1 = exp(-sh * 0.52) * 0.38;
        float multi2 = exp(-sh * 0.18) * 0.15;
        float rimLift = 0.68 + 0.42 * (1.0 - exp(-d3 * 3.8)) * smoothstep(0.28, 0.90, h);
        float lightE = max(beer * rimLift, max(multi1, multi2));
        float topBias = mix(0.14, 1.08, smoothstep(0.04, 0.86, h));
        float silver = pow(max(cosT, 0.0), 6.0) * (1.0 - smoothstep(0.15, 0.75, d3)) * 0.45;
        vec3 direct = uSunCol * (0.85 + 0.48 * phase + silver) * lightE * topBias * sunUp;
        vec3 baseTint = mix(uHemiCol * vec3(0.16, 0.20, 0.28), uHemiCol * 0.94, smoothstep(0.02, 0.84, h));
        vec3 earthBounce = vec3(0.06, 0.09, 0.13) * (1.0 - h) * smoothstep(-0.05, 0.25, uSunDir.y) * (1.0 - uDark * 0.6);
        vec3 ambient = baseTint + earthBounce + moonTop * topBias;
        float stormDark = 1.0 - uDark * 0.54 * (1.0 - h * 0.45);
        vec3 sCol = (direct + ambient) * stormDark + vec3(0.55, 0.68, 1.0) * stormFlash * d3 * 1.4;

        float sigma = d3 * (effStep * 0.0033);
        float stepA = 1.0 - exp(-sigma);
        accum += trans * sCol * stepA;
        trans *= (1.0 - stepA);
        if (trans < 0.015) { trans = 0.0; break; }
      }
    }
#else
    if (cb.x > 0.01) {
      float baseCut = smoothstep(0.0, 0.16, h);
      float domeCut = 1.0 - smoothstep(max(0.18, cb.y * 0.54), max(0.24, cb.y), h);
      float erode = cnoise(pW * 0.00145 + sw * 0.00045 + vec2(h * 2.4, -h * 1.9 + uTime * 0.014));
      float d3 = cb.x * baseCut * domeCut;
      d3 = smoothstep(0.07, 0.72, d3 - (1.0 - erode) * (0.26 + 0.30 * h));
      if (d3 > 0.005) {
        float sh = 0.0;
        {
          float h1 = h + 0.25;
          if (h1 < 1.05) {
            vec2 cb1 = cloudBase(pW + sunStepXZ * 420.0, sw, uTime, uCloudCov);
            float dc1 = 1.0 - smoothstep(max(0.18, cb1.y * 0.54), max(0.24, cb1.y), h1);
            sh += cb1.x * dc1 * 0.72;
          }
        }
#if CLOUD_SH_TAPS >= 2
        {
          float h2 = h + 0.58;
          if (h2 < 1.15) {
            vec2 cb2 = cloudBase(pW + sunStepXZ * 1350.0, sw, uTime, uCloudCov);
            float dc2 = 1.0 - smoothstep(max(0.18, cb2.y * 0.54), max(0.24, cb2.y), h2);
            sh += cb2.x * dc2 * 1.05;
          }
        }
#endif
        float beer = exp(-sh * 2.45);
        float multi = exp(-sh * 0.52) * 0.34;
        float lightE = max(beer, multi);
        float topBias = mix(0.18, 1.0, smoothstep(0.04, 0.84, h)); // (darker bases read as more volume)
        vec3 direct = uSunCol * (0.82 + 0.45 * phase) * lightE * topBias * sunUp;
        vec3 ambient = mix(uHemiCol * 0.18, uHemiCol * 0.88, smoothstep(0.0, 0.82, h)) + moonTop * topBias;
        float stormDark = 1.0 - uDark * 0.54 * (1.0 - h * 0.45);
        vec3 sCol = (direct + ambient) * stormDark + vec3(0.55, 0.68, 1.0) * stormFlash * d3 * 1.4;

        float sigma = d3 * (effStep * 0.0031);
        float stepA = 1.0 - exp(-sigma);
        accum += trans * sCol * stepA;
        trans *= (1.0 - stepA);
        if (trans < 0.02) { trans = 0.0; break; }
      }
    }
#endif
  }

  float alpha = (1.0 - trans) * distFade * uCloudDeckK;
  if (alpha < 0.003) discard;
  vec3 cloudRgb = accum / max(1.0 - trans, 1e-4);

#if CLOUD_ULTRA
  float slantKm = min(dist * 0.001, 520.0);
  float cHaze = 1.0 - exp(-max(slantKm - 36.0, 0.0) * 0.0046);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.86, 0.0, 0.90));
#else
  float slantKm = min(dist * 0.001, 460.0);
  float cHaze = 1.0 - exp(-max(slantKm - 24.0, 0.0) * 0.0065);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.88, 0.0, 0.92));
#endif

  gl_FragColor = vec4(cloudRgb, alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
      const fragPuff = `
#define PUFF_STEPS ${stepsPuff}
#define PUFF_SH_TAPS ${shTaps}
#define CLOUD_ULTRA ${Q.ultra ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark;
uniform vec2 uWindOff;
varying vec3 vCW;
varying vec3 vCN;
${CLOUD_GLSL}
float hgPhase(float cosT, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosT, 0.05), 1.5));
}
float puffCell(vec2 p) {
  vec2 n = floor(p), f = fract(p);
  float d2 = 1.8;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 id = n + g;
      vec2 o = vec2(chash(id), chash(id + vec2(37.1, 17.3)));
      vec2 r = g + (0.14 + 0.72 * o) - f;
      d2 = min(d2, dot(r, r));
    }
  }
  return clamp(1.0 - sqrt(d2) * 0.92, 0.0, 1.0);
}
float puffRelief(vec2 p, vec2 sw, float t, float cov, float fineK) {
  vec2 pc = puffCluster(p, sw, t, cov, fineK);
  float w1 = puffCell((p + sw * 0.35) * 0.00054 + vec2(t * 0.003, -t * 0.002));
  float w2 = mix(0.45, puffCell(ROT2 * p * 0.00125 + vec2(-t * 0.005, t * 0.004)), fineK);
  float cauli = smoothstep(0.06, 0.86, w1 * 0.65 + w2 * 0.35);
  return pc.y * (0.66 + 0.46 * cauli);
}
void main() {
  if (uCloudDeckK < 0.004) discard;
  vec3 toFrag = vCW - cameraPosition;
  float dist = length(toFrag);
#if CLOUD_ULTRA
  float distFade = 1.0 - smoothstep(250000.0, 505000.0, dist);
#else
  float distFade = 1.0 - smoothstep(185000.0, 410000.0, dist);
#endif
  if (distFade < 0.004) discard;
  vec3 rd = toFrag / max(dist, 1.0);

  // Compact slant depth & fine step spacing eliminate grazing-angle vertical streaks
  float downCos = max(-rd.y, 0.20);
  float slabH = mix(1150.0, 620.0, smoothstep(0.42, 0.18, downCos));
  float rayLen = min(slabH / downCos, 3800.0);
  float stepLen = rayLen / float(PUFF_STEPS);
  float effStep = mix(min(stepLen, 210.0), 130.0, smoothstep(45000.0, 200000.0, dist));
  float fineK = 1.0 - smoothstep(22000.0, 72000.0, dist);

  vec2 sw = puffSwirl(vCW.xz - uWindOff, uTime);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  float trans = 1.0;
  float wSum = 0.0;
  vec2 hitPAcc = vec2(0.0);
  float hitHAcc = 0.0;
  float edgeDens = 0.0;

  for (int i = 0; i < PUFF_STEPS; i++) {
    float fi = (float(i) + jitter) / float(PUFF_STEPS);
    float h = 1.0 - fi;
    vec3 sp = vCW + rd * (fi * rayLen);
    vec2 pW = sp.xz - uWindOff;
    vec2 pc = puffCluster(pW, sw, uTime, uCloudCov, fineK);
    if (pc.x > 0.005) {
      float baseCut = smoothstep(0.0, 0.15, h);
      float domeCut = 1.0 - smoothstep(max(0.12, pc.y * 0.56), max(0.18, pc.y), h);
      float d3 = pc.x * baseCut * domeCut;
      if (d3 > 0.004) {
        float sigma = d3 * (effStep * 0.0052);
        float stepA = 1.0 - exp(-sigma);
        float w = trans * stepA;
        hitPAcc += pW * w;
        hitHAcc += h * w;
        wSum += w;
        edgeDens = max(edgeDens, d3);
        trans *= (1.0 - stepA);
        if (trans < 0.015) { trans = 0.0; break; }
      }
    }
  }

  float rawAlpha = 1.0 - trans;
  float alpha = rawAlpha * distFade * uCloudDeckK;
  if (alpha < 0.003 || wSum < 1e-5) discard;

  // Sculpted 3D cauliflower dome shading evaluated at the weighted puff surface
  vec2 hitP = hitPAcc / wSum;
  float hitH = hitHAcc / wSum;
  float eps = mix(115.0, 320.0, smoothstep(20000.0, 95000.0, dist));
  float r0 = puffRelief(hitP, sw, uTime, uCloudCov, fineK);
  float rx = puffRelief(hitP + vec2(eps, 0.0), sw, uTime, uCloudCov, fineK);
  float rz = puffRelief(hitP + vec2(0.0, eps), sw, uTime, uCloudCov, fineK);
  vec2 gP = vec2(rx - r0, rz - r0) / eps;
  vec3 Npuff = normalize(vec3(-gP.x * 1650.0, 1.0, -gP.y * 1650.0));

  // Directional cloud-on-cloud self-shadowing toward the sun
  vec2 sunStepXZ = uSunDir.xz / max(uSunDir.y + 0.18, 0.24);
  float sh = 0.0;
  {
    vec2 pc1 = puffCluster(hitP + sunStepXZ * 440.0, sw, uTime, uCloudCov, fineK * 0.6);
    float occ1 = smoothstep(hitH + 0.04, hitH + 0.34, pc1.y) * pc1.x;
    sh += occ1 * 0.85;
  }
#if PUFF_SH_TAPS >= 2
  {
    vec2 pc2 = puffCluster(hitP + sunStepXZ * 1350.0, sw, uTime, uCloudCov, 0.2);
    float occ2 = smoothstep(hitH + 0.10, hitH + 0.55, pc2.y) * pc2.x;
    sh += occ2 * 1.05;
  }
#endif
#if PUFF_SH_TAPS >= 4
  {
    vec2 pc3 = puffCluster(hitP + sunStepXZ * 2400.0, sw, uTime, uCloudCov, 0.1);
    float occ3 = smoothstep(hitH + 0.16, hitH + 0.72, pc3.y) * pc3.x;
    sh += occ3 * 0.70;
  }
#endif
  float beer = exp(-sh * 2.2);
  float multi = exp(-sh * 0.55) * 0.36;
  float selfShadow = max(beer, multi);

  float cosT = dot(rd, uSunDir);
  float phase = mix(hgPhase(cosT, 0.56), hgPhase(cosT, -0.22), 0.35);
  float ndl = clamp((dot(Npuff, uSunDir) + 0.22) / 1.22, 0.0, 1.0);
  float topBias = mix(0.30, 1.0, smoothstep(0.06, 0.82, hitH));
  float cauliAO = mix(0.68, 1.0, smoothstep(0.10, 0.72, r0));
  float sunUp = smoothstep(-0.08, 0.05, uSunDir.y);

  // Soft silver-lining glow along thin puff rims facing the sun
  float rim = (1.0 - smoothstep(0.25, 0.85, rawAlpha)) * pow(max(cosT, 0.0), 4.0) * 0.45;
  vec3 direct = uSunCol * (ndl * 0.92 + 0.26 * phase + rim) * selfShadow * topBias * sunUp;
  vec3 moonTop = vec3(0.10, 0.13, 0.21) * uMoonVis;
  vec3 ambient = mix(uHemiCol * 0.28, uHemiCol * 0.92, smoothstep(0.05, 0.85, hitH)) * cauliAO + moonTop * topBias;

  float stormFlash = 0.0;
  if (uDark > 0.62) {
    vec2 cell = floor(hitP * 0.000075);
    float slot = floor(uTime * 2.1 + chash(cell) * 19.0);
    float trig = step(0.985, chash(cell + slot * 7.13));
    stormFlash = trig * pow(1.0 - fract(uTime * 2.1 + chash(cell) * 19.0), 3.0) * smoothstep(0.62, 0.9, uDark);
  }
  float stormDark = 1.0 - uDark * 0.54 * (1.0 - hitH * 0.45);
  vec3 cloudRgb = (direct + ambient) * stormDark + vec3(0.55, 0.68, 1.0) * stormFlash * edgeDens * 1.4;

  // Crisp puffs within ~40 km, gently gathering atmospheric haze toward the horizon
#if CLOUD_ULTRA
  float slantKm = min(dist * 0.001, 520.0);
  float cHaze = 1.0 - exp(-max(slantKm - 36.0, 0.0) * 0.0046);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.86, 0.0, 0.90));
#else
  float slantKm = min(dist * 0.001, 460.0);
  float cHaze = 1.0 - exp(-max(slantKm - 26.0, 0.0) * 0.0065);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.88, 0.0, 0.92));
#endif

  gl_FragColor = vec4(cloudRgb, alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
>>>>>>> REPLACE

<<<<<<< SEARCH
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      const w = Math.max(64, Math.round(size.x * 0.5)), h = Math.max(64, Math.round(size.y * 0.5));
=======
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      const rScale = Q.ultra ? 0.75 : 0.5;
      const w = Math.max(64, Math.round(size.x * rScale)), h = Math.max(64, Math.round(size.y * rScale));
>>>>>>> REPLACE

<<<<<<< SEARCH
    const dens = Q.density;
    for (let x = NEAR.x0 + 4; x < NEAR.x1 - 4; x += 5.2) for (let z = NEAR.z0 + 4; z < NEAR.z1 - 4; z += 5.2) {
      const px = x + (rnd() - 0.5) * 5, pz = z + (rnd() - 0.5) * 5;
      if (!clearOf(px, pz)) continue;
      const h = TER.height(px, pz);
      if (h < TER.LAKE + 1.2) continue;
      const s = slopeAt(px, pz), forest = TER.fbm(px / 90 + 40, pz / 90, 3);
      if (s > 1.2) { if (rnd() < 0.05 * dens) lists.rock.push([px, h - 0.3, pz, 1.2 + rnd() * 2.6, rnd() * 6]); continue; }
      let p = (forest - 0.35) * 2.2; if (x > 20) p += 0.15;
      if (rnd() < 0.012) lists.rock.push([px, h - 0.2, pz, 0.6 + rnd() * 1.8, rnd() * 6]);
      if (rnd() > p * dens) continue;
      const kind = forest > 0.55 || h > 60 ? (rnd() < 0.8 ? "pine" : "birch") : rnd() < 0.55 ? "broad" : rnd() < 0.5 ? "birch" : "pine";
      lists[kind].push([px, h - 0.15, pz, 0.7 + rnd() * 0.75, rnd() * 6.28]);
    }
    for (let x = -4300; x < 3700; x += 24) for (let z = -4100; z < 4200; z += 24) {
      const px = x + (rnd() - 0.5) * 22, pz = z + (rnd() - 0.5) * 22;
      if (inNear(px, pz, 30) || TER.fbm(px / 200 + 40, pz / 200, 3) < 0.5 || rnd() > 0.55 * dens) continue;
      const h = TER.height(px, pz); if (h < TER.LAKE + 2 || h > 330) continue;
      lists.far.push([px, h - 1, pz, 1.4 + rnd() * 1.2, 0]);
    }
=======
    const dens = Q.density;
    const nearStep = Q.ultra ? 4.3 : 5.2;
    for (let x = NEAR.x0 + 4; x < NEAR.x1 - 4; x += nearStep) for (let z = NEAR.z0 + 4; z < NEAR.z1 - 4; z += nearStep) {
      const px = x + (rnd() - 0.5) * nearStep, pz = z + (rnd() - 0.5) * nearStep;
      if (!clearOf(px, pz)) continue;
      const h = TER.height(px, pz);
      if (h < TER.LAKE + 1.2) continue;
      const s = slopeAt(px, pz), forest = TER.fbm(px / 90 + 40, pz / 90, 3);
      if (s > 1.2) { if (rnd() < 0.05 * dens) lists.rock.push([px, h - 0.3, pz, 1.2 + rnd() * 2.6, rnd() * 6]); continue; }
      let p = (forest - 0.35) * 2.2; if (x > 20) p += 0.15;
      if (rnd() < 0.012) lists.rock.push([px, h - 0.2, pz, 0.6 + rnd() * 1.8, rnd() * 6]);
      if (rnd() > p * dens) continue;
      const kind = forest > 0.55 || h > 60 ? (rnd() < 0.8 ? "pine" : "birch") : rnd() < 0.55 ? "broad" : rnd() < 0.5 ? "birch" : "pine";
      lists[kind].push([px, h - 0.15, pz, 0.7 + rnd() * 0.75, rnd() * 6.28]);
    }
    const farStep = Q.ultra ? 20 : 24;
    for (let x = -4300; x < 3700; x += farStep) for (let z = -4100; z < 4200; z += farStep) {
      const px = x + (rnd() - 0.5) * (farStep - 2), pz = z + (rnd() - 0.5) * (farStep - 2);
      if (inNear(px, pz, 30) || TER.fbm(px / 200 + 40, pz / 200, 3) < 0.5 || rnd() > 0.55 * dens) continue;
      const h = TER.height(px, pz); if (h < TER.LAKE + 2 || h > 330) continue;
      lists.far.push([px, h - 1, pz, 1.4 + rnd() * 1.2, 0]);
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
      for (let x = cx - 245; x <= cx + 245; x += 6.5) for (let z = cz - 245; z <= cz + 245; z += 6.5) {
        const px = x + (ri() - 0.5) * 5.5, pz = z + (ri() - 0.5) * 5.5;
=======
      const islStep = Q.ultra ? 5.2 : 6.5;
      for (let x = cx - 245; x <= cx + 245; x += islStep) for (let z = cz - 245; z <= cz + 245; z += islStep) {
        const px = x + (ri() - 0.5) * (islStep - 1), pz = z + (ri() - 0.5) * (islStep - 1);
>>>>>>> REPLACE

<<<<<<< SEARCH
      fragmentShader: `varying vec3 vW;\n${SHAFT_DEFS}\n#define STEPS ${Q.density < 0.6 ? 14 : 30}\nvoid main() { vec3 ro = cameraPosition, rd = normalize(vW - ro); float tFar = distance(vW, ro); vec3 inv = 1.0 / rd; vec3 tmin = min((vec3(-HW, 0.0, HZ0) - ro) * inv, (vec3(HW, HH, HZ1) - ro) * inv); float tNear = max(0.0, max(tmin.x, max(tmin.y, tmin.z))), dt = max(0.0, tFar - tNear) / float(STEPS); vec2 fc = mod(floor(gl_FragCoord.xy), 4.0); float jit = (mod(fc.x * 2.0 + fc.y * 3.0, 4.0) * 4.0 + mod(fc.x + fc.y * 2.0, 4.0)) / 16.0; float acc = 0.0; for (int i = 0; i < STEPS; i++) { vec3 p = ro + rd * (tNear + (float(i) + jit) * dt); float lit = shaftAt(p); if (lit > 0.0) acc += lit * (0.55 + 0.9 * dNoise(p * 0.7 + vec3(0.0, uTime * 0.05, uTime * 0.08))) * dt; } gl_FragColor = vec4(uC * acc * (0.55 + 0.9 * pow(max(0.0, dot(rd, uL)), 4.0)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment> }`,
=======
      fragmentShader: `varying vec3 vW;\n${SHAFT_DEFS}\n#define STEPS ${Q.ultra ? 48 : Q.density < 0.6 ? 14 : 30}\nvoid main() { vec3 ro = cameraPosition, rd = normalize(vW - ro); float tFar = distance(vW, ro); vec3 inv = 1.0 / rd; vec3 tmin = min((vec3(-HW, 0.0, HZ0) - ro) * inv, (vec3(HW, HH, HZ1) - ro) * inv); float tNear = max(0.0, max(tmin.x, max(tmin.y, tmin.z))), dt = max(0.0, tFar - tNear) / float(STEPS); vec2 fc = mod(floor(gl_FragCoord.xy), 4.0); float jit = (mod(fc.x * 2.0 + fc.y * 3.0, 4.0) * 4.0 + mod(fc.x + fc.y * 2.0, 4.0)) / 16.0; float acc = 0.0; for (int i = 0; i < STEPS; i++) { vec3 p = ro + rd * (tNear + (float(i) + jit) * dt); float lit = shaftAt(p); if (lit > 0.0) acc += lit * (0.55 + 0.9 * dNoise(p * 0.7 + vec3(0.0, uTime * 0.05, uTime * 0.08))) * dt; } gl_FragColor = vec4(uC * acc * (0.55 + 0.9 * pow(max(0.0, dot(rd, uL)), 4.0)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment> }`,
>>>>>>> REPLACE

<<<<<<< SEARCH
    const rain = WX.makeRain({ count: Math.round(36000 * Math.max(0.4, Q.density)), roofs: ROOFS }); scene.add(rain.mesh);
    const debris = WX.makeDebris({ roofs: ROOFS }); scene.add(debris.mesh);
=======
    const rain = WX.makeRain({ count: Math.round(36000 * Math.max(0.4, Q.density)), roofs: ROOFS }); scene.add(rain.mesh);
    const debris = WX.makeDebris({ count: Q.ultra ? 1100 : 700, roofs: ROOFS }); scene.add(debris.mesh);
>>>>>>> REPLACE

<<<<<<< SEARCH
    const SPL = 320, splashGeo = new THREE.RingGeometry(0.78, 1, 16); splashGeo.rotateX(-Math.PI / 2);
=======
    const SPL = Q.ultra ? 520 : 320, splashGeo = new THREE.RingGeometry(0.78, 1, 16); splashGeo.rotateX(-Math.PI / 2);
>>>>>>> REPLACE

<<<<<<< SEARCH
        if (inCity !== sunCity) {
          sunCity = inCity;
          const s = inCity ? 450 : 70;
          Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: inCity ? 4000 : 600 });
          sun.shadow.camera.updateProjectionMatrix();
          sun.shadow.normalBias = inCity ? 0.35 : 0.05; sun.shadow.bias = inCity ? -0.0004 : -0.0003;
          if (!inCity) sun.target.position.copy(CENTER);
        }
=======
        if (inCity !== sunCity) {
          sunCity = inCity;
          const s = inCity ? (Q.ultra ? 700 : 450) : (Q.ultra ? 120 : 70);
          Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: inCity ? 4000 : 600 });
          sun.shadow.camera.updateProjectionMatrix();
          sun.shadow.normalBias = inCity ? 0.35 : 0.05; sun.shadow.bias = inCity ? -0.0004 : -0.0003;
          if (!inCity) sun.target.position.copy(CENTER);
        }
>>>>>>> REPLACE

<<<<<<< SEARCH
      post: {
        on: () => Q.shadow >= 2048 && (skyCity.near || CLOUDS.ready),
        tune(p) {
          p.bloom.enabled = skyCity.near;
          p.ao.enabled = skyCity.near && /[?&]ao=1/.test(location.search);
          const n = skyCity.C.cityU.uNight.value;
          p.bloom.strength = 0.12 + 0.55 * n; p.bloom.radius = 0.55; p.bloom.threshold = 1.1 - 0.2 * n;
          if (!p.tuned) {
            p.tuned = true;
            p.ao.updateGtaoMaterial({ radius: 22, distanceExponent: 2, thickness: 22, scale: 2, distanceFallOff: 1, samples: 12 });
            p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
          }
          p.ao.blendIntensity = 0.85;
        },
      },
=======
      post: {
        on: () => Q.shadow >= 2048 && (skyCity.near || CLOUDS.ready),
        tune(p) {
          p.bloom.enabled = skyCity.near;
          p.ao.enabled = skyCity.near && (Q.ultra || /[?&]ao=1/.test(location.search));
          const n = skyCity.C.cityU.uNight.value;
          p.bloom.strength = 0.12 + 0.55 * n; p.bloom.radius = 0.55; p.bloom.threshold = 1.1 - 0.2 * n;
          if (!p.tuned) {
            p.tuned = true;
            if (Q.ultra) {
              p.ao.updateGtaoMaterial({ radius: 24, distanceExponent: 2, thickness: 24, scale: 2, distanceFallOff: 1, samples: 24 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: 3, samples: 24 });
            } else {
              p.ao.updateGtaoMaterial({ radius: 22, distanceExponent: 2, thickness: 22, scale: 2, distanceFallOff: 1, samples: 12 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
            }
          }
          p.ao.blendIntensity = 0.85;
        },
      },
>>>>>>> REPLACE

### Summary of Ultra Quality Changes
- **Tier & Selection (`00-head.html`, `10-core.js`)**: Added `ultra` (`dpr: 2`, `shadow: 4096`, `density: 1.5`, `keep: 10`, `aniso: 16`, `ultra: true`) as a manual Settings button and `?quality=ultra` URL override; `autoQuality()` never picks it, and Low/Medium/High are unchanged.
- **Swirling Cloud Deck (`30-lobby.js`)**: Raised top to 4.2 km with a 3.1 km slab, higher mesh tessellation out to 520 km, 40 raymarch steps (zero grazing-angle streaks), 4 volumetric sun-shadow taps, billowing convective crowns, 3-octave height-sheared wispy edge erosion, multi-scattering with sunlit crests, deeper shaded undersides with Earth bounce, silver-lining rim glow, and visibility extended to ~505 km. (`?clouds=puff` also gets 36 steps, extra shadow tap, and extended horizon.)
- **Earth from 18 km (`30-lobby.js`)**: Added `EARTH_HI = 2` with 5-octave alpine ridges and fine spurs, third-tier creeks, sharper relief normals, sub-parceled plowed crop fields and hedgerows, a regional highway/road network (lit at night), dual-grid varied-roof towns, animated coastline surf foam, animated water wave ripples with crisp dual-lobe solar glint, and pushed detail/river/cloud-shadow/haze distances much further toward the limb.
- **Takram Volumetric Clouds (`11-clouds.js`)**: Switches `CloudsEffect` to `"ultra"` preset with 8 multi-scattering octaves, `accurateSunSkyLight`, and extended `maxRayDistance` up to 700 km, updating dynamically on quality switches.
- **Shadows, Post, Reflection & Foliage (`10-core.js`, `30-lobby.js`)**: Up to 8192×8192 sun shadows (clamped to GPU max) with wider frustums (120 m gallery / 700 m Sky City) and per-frame shadow updates; 8× MSAA (clamped to `maxSamples`); full-resolution GTAO in Sky City with 24 samples and 3-ring/24-sample denoise; 0.75× lake reflection target; 48-step hall light shafts; denser trees, grass, rain, debris, and splashes.

END OF ROUND 7