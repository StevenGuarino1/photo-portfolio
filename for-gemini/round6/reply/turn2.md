FILE: 30-lobby.js
<<<<<<< SEARCH
    // Shared precision-safe noise, horizon limb & swirling cumulus field for Earth + Cloud Deck
    const CLOUD_GLSL = `
const mat2 ROT2 = mat2(0.8, 0.6, -0.6, 0.8);
float chash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float cnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(chash(i), chash(i + vec2(1.0, 0.0)), f.x),
    mix(chash(i + vec2(0.0, 1.0)), chash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float cfbm3(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * cnoise(p); p = ROT2 * p * 2.04 + vec2(3.7, -2.1); a *= 0.5; }
  return s;
}
vec2 cloudSwirl(vec2 p, float t) {
  vec2 wp = p * 0.000046;
  float n1 = cnoise(wp + vec2(t * 0.0045, -t * 0.0032));
  float n2 = cnoise(ROT2 * wp * 2.1 + vec2(-t * 0.006, t * 0.0048) + 4.3);
  float a1 = (n1 * 0.68 + n2 * 0.32) * 6.283185;
  vec2 v1 = vec2(cos(a1), sin(a1));
  float a2 = cnoise(p * 0.00016 - v1 * 0.65 + vec2(t * 0.009, t * 0.007)) * 6.283185;
  vec2 v2 = vec2(cos(a2), sin(a2));
  return v1 * 2900.0 + v2 * 820.0;
}
vec2 cloudBase(vec2 p, vec2 sw, float t, float cov) {
  vec2 ps = p + sw;
  vec2 q0 = ps * 0.000056;
  float macro = cnoise(q0 + vec2(0.0, t * 0.003)) * 0.62
              + cnoise(ROT2 * q0 * 2.05 + vec2(3.1, -1.9 - t * 0.005)) * 0.38;
  vec2 q1 = ps * 0.00023 + vec2(t * 0.004, -t * 0.003);
  float b1 = 1.0 - abs(cnoise(q1) * 2.0 - 1.0);
  float b2 = 1.0 - abs(cnoise(ROT2 * q1 * 2.1 + vec2(5.7, 2.3 + t * 0.007)) * 2.0 - 1.0);
  float puffs = b1 * 0.58 + b2 * 0.42;
  puffs = puffs * puffs * (3.0 - 2.0 * puffs);
  vec2 q2 = ps * 0.00072 + vec2(-t * 0.008, t * 0.006);
  float fine = cnoise(q2) * 0.65 + cnoise(ROT2 * q2 * 2.25 + 9.1) * 0.35;
  float base = macro * 0.55 + puffs * 0.34 + fine * 0.16;
  float thresh = mix(0.69, 0.29, cov);
  float dens = smoothstep(thresh, thresh + 0.23, base);
  dens = smoothstep(0.04, 0.92, dens - (1.0 - fine) * 0.14 * (1.0 - dens));
  float topH = clamp(dens * (0.55 + 0.45 * puffs) + fine * 0.14 * dens, 0.0, 1.0);
  return vec2(dens, topH);
}
vec3 skyLimb(vec3 dir, vec3 sd) {
=======
    // Shared precision-safe noise, horizon limb & cloud fields for Earth + Cloud Deck
    // (?clouds=v6 keeps the round-6 streaky swirling deck; default is puffy cauliflower cumulus)
    const CLOUDS_V6 = /[?&]clouds=v6/.test(location.search);
    const CLOUD_GLSL = `
const mat2 ROT2 = mat2(0.8, 0.6, -0.6, 0.8);
float chash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float cnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(chash(i), chash(i + vec2(1.0, 0.0)), f.x),
    mix(chash(i + vec2(0.0, 1.0)), chash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float cfbm3(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * cnoise(p); p = ROT2 * p * 2.04 + vec2(3.7, -2.1); a *= 0.5; }
  return s;
}
vec2 cloudSwirl(vec2 p, float t) {
  vec2 wp = p * 0.000046;
  float n1 = cnoise(wp + vec2(t * 0.0045, -t * 0.0032));
  float n2 = cnoise(ROT2 * wp * 2.1 + vec2(-t * 0.006, t * 0.0048) + 4.3);
  float a1 = (n1 * 0.68 + n2 * 0.32) * 6.283185;
  vec2 v1 = vec2(cos(a1), sin(a1));
  float a2 = cnoise(p * 0.00016 - v1 * 0.65 + vec2(t * 0.009, t * 0.007)) * 6.283185;
  vec2 v2 = vec2(cos(a2), sin(a2));
  return v1 * 2900.0 + v2 * 820.0;
}
vec2 cloudBase(vec2 p, vec2 sw, float t, float cov) {
  vec2 ps = p + sw;
  vec2 q0 = ps * 0.000056;
  float macro = cnoise(q0 + vec2(0.0, t * 0.003)) * 0.62
              + cnoise(ROT2 * q0 * 2.05 + vec2(3.1, -1.9 - t * 0.005)) * 0.38;
  vec2 q1 = ps * 0.00023 + vec2(t * 0.004, -t * 0.003);
  float b1 = 1.0 - abs(cnoise(q1) * 2.0 - 1.0);
  float b2 = 1.0 - abs(cnoise(ROT2 * q1 * 2.1 + vec2(5.7, 2.3 + t * 0.007)) * 2.0 - 1.0);
  float puffs = b1 * 0.58 + b2 * 0.42;
  puffs = puffs * puffs * (3.0 - 2.0 * puffs);
  vec2 q2 = ps * 0.00072 + vec2(-t * 0.008, t * 0.006);
  float fine = cnoise(q2) * 0.65 + cnoise(ROT2 * q2 * 2.25 + 9.1) * 0.35;
  float base = macro * 0.55 + puffs * 0.34 + fine * 0.16;
  float thresh = mix(0.69, 0.29, cov);
  float dens = smoothstep(thresh, thresh + 0.23, base);
  dens = smoothstep(0.04, 0.92, dens - (1.0 - fine) * 0.14 * (1.0 - dens));
  float topH = clamp(dens * (0.55 + 0.45 * puffs) + fine * 0.14 * dens, 0.0, 1.0);
  return vec2(dens, topH);
}
vec2 puffSwirl(vec2 p, float t) {
  vec2 wp = p * 0.000038;
  float a = (cnoise(wp + vec2(t * 0.0038, -t * 0.0026)) * 0.65
          +  cnoise(ROT2 * wp * 1.9 + vec2(-t * 0.0052, t * 0.0041) + 5.1) * 0.35) * 6.283185;
  return vec2(cos(a), sin(a)) * 1500.0;
}
vec2 puffCluster(vec2 p, vec2 sw, float t, float cov, float fineK) {
  vec2 qM = (p + sw) * 0.000052;
  float env = cnoise(qM + vec2(t * 0.0024, -t * 0.0018)) * 0.62
            + cnoise(ROT2 * qM * 2.05 + vec2(3.4 - t * 0.0035, 1.9 + t * 0.0028)) * 0.38;
  vec2 q1 = (p + sw * 0.55) * 0.00032;
  float domes1 = max(cnoise(q1 + vec2(t * 0.0045, -t * 0.0032)),
                     cnoise(ROT2 * q1 * 1.17 + vec2(5.3 - t * 0.0038, 2.7 + t * 0.0042)));
  vec2 q2 = (p + sw * 0.30) * 0.00074;
  float domes2 = max(cnoise(q2 + vec2(-t * 0.006, t * 0.005)),
                     cnoise(ROT2 * q2 * 1.19 + vec2(8.1 + t * 0.005, -4.4 - t * 0.006)));
  float turrets = mix(0.55, cnoise(p * 0.00185 + vec2(t * 0.009, -t * 0.007)), fineK);
  float shape = env * 0.50 + domes1 * 0.30 + domes2 * 0.14 + turrets * 0.06;
  float thresh = mix(0.74, 0.38, cov);
  float mask = smoothstep(thresh, thresh + 0.19, shape);
  float lobeH = smoothstep(0.32, 0.92, domes1 * 0.62 + domes2 * 0.38);
  float topH = clamp(sqrt(mask) * (0.45 + 0.55 * lobeH) + (turrets - 0.5) * 0.14 * mask, 0.0, 1.0);
  return vec2(mask, topH);
}
vec3 skyLimb(vec3 dir, vec3 sd) {
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
        fragmentShader: `
#define EARTH_HI ${hiDetail}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
=======
        fragmentShader: `
#define EARTH_HI ${hiDetail}
#define CLOUDS_V6 ${CLOUDS_V6 ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
>>>>>>> REPLACE

<<<<<<< SEARCH
  // Real sun-projected cloud shadows on the ground!
  float cloudShadow = 0.0;
  if (uCloudDeckK > 0.01 && uSunDir.y > -0.04) {
    float shDist = clamp(2600.0 / max(uSunDir.y, 0.20), 1600.0, 9500.0);
    vec2 pSh = p + uSunDir.xz * shDist - uWindOff;
    vec2 swSh = cloudSwirl(pSh, uTime);
    vec2 cbSh = cloudBase(pSh, swSh, uTime, uCloudCov);
    cloudShadow = cbSh.x * uCloudDeckK * (1.0 - smoothstep(220000.0, 400000.0, vED));
  }
=======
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
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    // ---------- High-Altitude 3D Raymarched Cumulus & Swirling Stratocumulus Deck ----------
    // Sits at 2.0-3.6 km altitude inside groundWorld, rendering right over Earth and
    // smoothly cross-fading with Takram volumetric clouds as you descend through 7->4 km.
    const cloudDeck = (() => {
      const CLOUD_TOP = 3600;
      const rads = [0, 3000, 7500, 14000, 24000, 38000];
      const outerRings = Q.density >= 1 ? 30 : 20;
      for (let i = 1; i <= outerRings; i++) rads.push(38000 * Math.pow(460000 / 38000, i / outerRings));
      const g = buildCurvedCap(rads, Q.density >= 1 ? 128 : 80, (_r, curve) => CLOUD_TOP - curve);
      const steps = Q.density >= 1 ? 10 : Q.density >= 0.6 ? 7 : 5;
      const shTaps = Q.density >= 0.6 ? 2 : 1;
      const m = new THREE.ShaderMaterial({
        uniforms: earthU, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec3 vCW;
varying vec3 vCN;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vCW = w;
  vCN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
}`,
        fragmentShader: `
#define CLOUD_STEPS ${steps}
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
  float slabH = 1600.0;
  float rayLen = min(slabH / downCos, 10500.0);
  float stepLen = rayLen / float(CLOUD_STEPS);
  float effStep = mix(min(stepLen, 420.0), 190.0, smoothstep(55000.0, 220000.0, dist));

  // Compute slow mesoscale swirl once per ray
  vec2 sw = cloudSwirl(vCW.xz - uWindOff, uTime);
  vec2 sunStepXZ = uSunDir.xz / max(uSunDir.y + 0.16, 0.22);
  float cosT = dot(rd, uSunDir);
  float phase = mix(hgPhase(cosT, 0.58), hgPhase(cosT, -0.22), 0.35);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  // Occasional localized in-cloud lightning glow during storm weather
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
        // Directional self-shadowing toward the sun for sunlit puffy tops & shaded flanks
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
        float topBias = mix(0.26, 1.0, smoothstep(0.04, 0.84, h));
        vec3 direct = uSunCol * (0.82 + 0.45 * phase) * lightE * topBias * sunUp;
        vec3 ambient = mix(uHemiCol * 0.26, uHemiCol * 0.88, smoothstep(0.0, 0.82, h)) + moonTop * topBias;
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

  // Subtle aerial perspective so clouds stay crisp within ~40 km and soften into the horizon limb
  float slantKm = min(dist * 0.001, 460.0);
  float cHaze = 1.0 - exp(-max(slantKm - 24.0, 0.0) * 0.0065);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.88, 0.0, 0.92));

  gl_FragColor = vec4(cloudRgb, alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9.35; mesh.userData.keep = true;
      groundWorld.add(mesh);
      return mesh;
    })();
=======
    // ---------- High-Altitude 3D Raymarched Cumulus & Swirling Stratocumulus Deck ----------
    // Stays in Three's opaque pass (transparent: false + CustomBlending) at renderOrder -9.35
    // so it blends over Earth BEFORE earthClearer (-9.2) clears depth — never drawing over the
    // floating island or near objects. Default is puffy cauliflower cumulus; ?clouds=v6 selects round-6.
    const cloudDeck = (() => {
      const CLOUD_TOP = 3600;
      const rads = [0, 3000, 7500, 14000, 24000, 38000];
      const outerRings = Q.density >= 1 ? 30 : 20;
      for (let i = 1; i <= outerRings; i++) rads.push(38000 * Math.pow(460000 / 38000, i / outerRings));
      const g = buildCurvedCap(rads, Q.density >= 1 ? 128 : 80, (_r, curve) => CLOUD_TOP - curve);
      const stepsV6 = Q.density >= 1 ? 10 : Q.density >= 0.6 ? 7 : 5;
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
  float slabH = 1600.0;
  float rayLen = min(slabH / downCos, 10500.0);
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
        float topBias = mix(0.26, 1.0, smoothstep(0.04, 0.84, h));
        vec3 direct = uSunCol * (0.82 + 0.45 * phase) * lightE * topBias * sunUp;
        vec3 ambient = mix(uHemiCol * 0.26, uHemiCol * 0.88, smoothstep(0.0, 0.82, h)) + moonTop * topBias;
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
      const m = new THREE.ShaderMaterial({
        uniforms: earthU,
        transparent: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec3 vCW;
varying vec3 vCN;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vCW = w;
  vCN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
}`,
        fragmentShader: CLOUDS_V6 ? fragV6 : fragPuff,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9.35; mesh.userData.keep = true;
      groundWorld.add(mesh);
      return mesh;
    })();
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      const hiCloudK = smooth(alt, 3800, 6800);
      const takramFade = 1 - smooth(alt, 4200, 7200);
=======
      const hiCloudK = smooth(alt, 5400, 7400);
      const takramFade = 1 - smooth(alt, 4800, 7400);
>>>>>>> REPLACE

### Summary of Changes
- **Fixed depth ordering bug (`30-lobby.js`)**: `cloudDeck` previously used `transparent: true`, which caused Three.js to sort it into the transparent pass *after* `earthClearer` and the opaque floating island — and because the deck is shrunk by `1/128` (~112 m away), it passed depth test in front of the island's lower rock cliffs (~200+ m away). Switching `cloudDeck` to `transparent: false` with `THREE.CustomBlending` (`SrcAlpha` / `OneMinusSrcAlpha`, preserving destination alpha) keeps it in the opaque pass at `renderOrder = -9.35`, strictly between `earth` (`-9.5`) and `earthClearer` (`-9.2`), so every nearer object (floating island underside, waterfall, lander, Sky City) always occludes it cleanly. Also aligned the `cloudDeck` / Takram cross-fade window (`4.8–7.4 km`) with `groundDetail` hiding at `6.5 km`.
- **Replaced streaky default clouds with puffy cauliflower cumulus (`30-lobby.js`)**: Replaced the coarse 10-step oblique raymarch over ridged/sheared noise with a compact, streak-free volumetric march (`18 / 12 / 8` IGN-jittered steps by tier, capped slant depth, distance-faded fine detail) over overlapping rounded dome clusters (`puffCluster`) with gentle mesoscale swirling (`puffSwirl`), followed by post-hit 3D cauliflower Worley dome relief (`puffRelief`), analytical 3D puff normals, crevice AO, directional cloud-on-cloud sun shadowing, and soft rim silver-lining. Synchronized Earth's ground cloud shadows to match the active cloud mode.
- **Kept Round-6 look selectable via `?clouds=v6`**: Adding `?clouds=v6` to the URL runs the exact Round-6 shader path and matching ground shadows, with the depth fix applied to both modes.

### What to Check
1. **Depth occlusion beside the island (`?island=1`)**: Look down past the floating island's underside rock cliffs and waterfall — clouds must stay strictly behind the rock cliffs, waterfall, and Sky City from every angle.
2. **Default puffy cumulus look**: Verify rounded cauliflower cumulus tops with bright sunlit sides, cool shaded flanks/crevices, clear open gaps showing the ground and aligned cloud shadows, slow drifting/swirling motion, and zero smeared vertical streaks even looking toward the mid-distance and horizon.
3. **`?clouds=v6` toggle**: Load with `?island=1&clouds=v6` to confirm the Round-6 look is preserved and also properly occluded behind the island rock.

END OF ROUND 6B.