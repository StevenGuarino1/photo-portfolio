FILE: 11-clouds.js
<<<<<<< SEARCH
    const st = {
      ready: false, failed: false, loading: false, pass: null, effect: null, ep: null,
      frame: new THREE.Matrix4(), rot: new THREE.Matrix4(),
      off: /[?&]clouds=0/.test(location.search),
    };
=======
    const st = {
      ready: false, failed: false, loading: false, pass: null, effect: null, ep: null,
      frame: new THREE.Matrix4(), rot: new THREE.Matrix4(),
      off: /[?&]clouds=0/.test(location.search), fade: 1,
    };
>>>>>>> REPLACE

FILE: 11-clouds.js
<<<<<<< SEARCH
    const blitDepth = (r, dst) => {
      const src = r.getRenderTarget();
      if (!st.ready || !dst || !src || src !== st.grabTarget || src.width !== dst.width || src.height !== dst.height) return false;
=======
    const blitDepth = (r, dst) => {
      const src = r.getRenderTarget();
      if (!st.ready || !st.pass?.enabled || !dst || !src || src !== st.grabTarget || src.width !== dst.width || src.height !== dst.height) return false;
>>>>>>> REPLACE

<<<<<<< SEARCH
    st.tune = (coverage, gain, amb) => {
      if (!st.effect) return;
      st.effect.coverage = coverage;
      st.gain.value = gain;
      if (amb) st.amb.value.copy(amb);
    };
=======
    st.tune = (coverage, gain, amb, fade = 1) => {
      st.fade = fade;
      if (st.pass) st.pass.enabled = fade > 0.002;
      if (!st.effect) return;
      st.effect.coverage = coverage * fade;
      st.gain.value = gain * fade;
      if (amb) st.amb.value.copy(amb).multiplyScalar(fade);
    };
>>>>>>> REPLACE

<<<<<<< SEARCH
        st.effect = fx;
        st.ep = ep;
        st.pass = new PPPass(ep);
        st.ready = true;
=======
        st.effect = fx;
        st.ep = ep;
        st.pass = new PPPass(ep);
        st.pass.enabled = st.fade > 0.002;
        st.ready = true;
>>>>>>> REPLACE

FILE: 31-world.js
<<<<<<< SEARCH
          // --- Low-tier fallback painted cloud sheet ---
          // Below 2.5 km: overhead cloud deck. Above 2.5 km: drifting cloud sea BELOW you!
          if (cover > 0.01 && sheet > 0.01) {
            if (alt < 2500.0 && h > -0.05) {
              vec2 uv = d.xz / (max(h, 0.0) + 0.09) * 0.55 + cloudOff;
              float n = fbm2(uv) * 0.8 + fbm2(uv * 2.7 + 11.0) * 0.2;
              float edge = 1.0 - cover;
              float c = smoothstep(edge - 0.05, edge + 0.32, n);
              float thick = smoothstep(edge, edge + 0.6, n);
              vec3 lit = mix(hor, vec3(1.0), 0.35) * (0.5 + 0.9 * sunVis) + sunCol * pow(ms, 4.0) * 0.8 * sunVis;
              vec3 shade = mix(zen, hor, 0.5) * 0.55;
              vec3 cc = mix(lit, shade, thick * 0.85);
              cc = mix(cc, cc * 0.32 + vec3(0.02, 0.022, 0.03), dark);
              cc += vec3(0.6, 0.66, 0.95) * flash * (0.35 + thick * 0.6);
              cc += vec3(0.25, 0.3, 0.45) * moonVis * pow(max(dot(d, moonDir), 0.0), 6.0) * (1.0 - thick) * 0.5;
              float fade = smoothstep(-0.05, 0.16, h) * (1.0 - smoothstep(1800.0, 2500.0, alt));
              col = mix(col, cc, c * fade * sheet);
            } else if (alt >= 2500.0 && h < dip - 0.002) {
              float down = max(-(h - dip), 0.015);
              vec2 uv = d.xz / (down + 0.06) * 0.42 + cloudOff * 1.4;
              float n = fbm2(uv) * 0.78 + fbm2(uv * 2.9 + 7.0) * 0.22;
              float edge = 1.0 - cover * 0.85;
              float c = smoothstep(edge - 0.06, edge + 0.32, n);
              vec3 topLit = mix(vec3(0.05, 0.07, 0.13), vec3(0.92, 0.95, 1.0), dayK);
              topLit = mix(topLit, vec3(0.95, 0.62, 0.42), twiK * 0.6);
              vec3 cc = mix(topLit * 0.75, topLit, smoothstep(edge, edge + 0.55, n));
              float limbFade = smoothstep(0.002, 0.065, -(h - dip)) * smoothstep(2500.0, 4500.0, alt);
              col = mix(col, cc, c * limbFade * sheet * 0.85);
            }
          }
=======
          // --- Low-tier fallback overhead cloud sheet (below 2.5 km only; high altitude uses 3D cloudDeck) ---
          if (cover > 0.01 && sheet > 0.01 && alt < 2500.0 && h > -0.05) {
            vec2 uv = d.xz / (max(h, 0.0) + 0.09) * 0.55 + cloudOff;
            float n = fbm2(uv) * 0.8 + fbm2(uv * 2.7 + 11.0) * 0.2;
            float edge = 1.0 - cover;
            float c = smoothstep(edge - 0.05, edge + 0.32, n);
            float thick = smoothstep(edge, edge + 0.6, n);
            vec3 lit = mix(hor, vec3(1.0), 0.35) * (0.5 + 0.9 * sunVis) + sunCol * pow(ms, 4.0) * 0.8 * sunVis;
            vec3 shade = mix(zen, hor, 0.5) * 0.55;
            vec3 cc = mix(lit, shade, thick * 0.85);
            cc = mix(cc, cc * 0.32 + vec3(0.02, 0.022, 0.03), dark);
            cc += vec3(0.6, 0.66, 0.95) * flash * (0.35 + thick * 0.6);
            cc += vec3(0.25, 0.3, 0.45) * moonVis * pow(max(dot(d, moonDir), 0.0), 6.0) * (1.0 - thick) * 0.5;
            float fade = smoothstep(-0.05, 0.16, h) * (1.0 - smoothstep(1800.0, 2500.0, alt));
            col = mix(col, cc, c * fade * sheet);
          }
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
=======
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
  float dayK = smoothstep(-0.14, 0.14, sd.y);
  float twiK = smoothstep(-0.18, 0.0, sd.y) * (1.0 - smoothstep(0.04, 0.22, sd.y));
  float sw = pow(max(dot(normalize(vec3(dir.x, 0.0, dir.z) + vec3(1e-5, 0.0, 0.0)), normalize(vec3(sd.x, 0.0, sd.z) + vec3(1e-5, 0.0, 0.0))), 0.0), 3.0);
  vec3 lDay = vec3(0.32, 0.64, 1.0) * (0.95 + 0.35 * sw * twiK);
  vec3 lTwi = vec3(0.95, 0.42, 0.22) * sw + vec3(0.18, 0.32, 0.65) * (1.0 - sw);
  vec3 lNight = vec3(0.015, 0.035, 0.09);
  vec3 lc = mix(lNight, mix(lTwi, lDay, smoothstep(-0.02, 0.16, sd.y)), smoothstep(-0.16, 0.02, sd.y));
  vec3 below = mix(vec3(0.01, 0.018, 0.04), mix(vec3(0.16, 0.34, 0.58), vec3(0.26, 0.44, 0.68), dayK), smoothstep(-0.14, 0.1, sd.y));
  return mix(below, lc * 1.18, 0.68);
}
`;
    const earthU = {
      uEarthK: { value: 128 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color(1, 1, 1) },
      uHemiCol: { value: new THREE.Color(0.4, 0.5, 0.7) },
      uFogCol: { value: new THREE.Color(0.6, 0.68, 0.78) },
      uNight: { value: 0 },
      uMoonVis: { value: 0 },
      uAlt: WX.U.alt,
      uTime: WX.U.time,
      uWindOff: { value: new THREE.Vector2() },
      uWeatherHere: { value: 1 },
      uCloudCov: { value: 0.36 },
      uCloudDeckK: { value: 0 },
      uDark: { value: 0 },
      uPeakXZ: { value: new THREE.Vector2(-8500, -1200) },
    };
    const buildCurvedCap = (rads, segs, yAt) => {
      const RE = 6371000, rows = [];
      for (let i = 0; i < rads.length; i++) {
        const r = rads[i], row = [], curve = (r * r) / (2 * RE);
        for (let j = 0; j < segs; j++) {
          const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2, x = Math.cos(a) * r, z = 22 + Math.sin(a) * r;
          row.push([x, yAt(r, curve), z]);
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
      return g;
    };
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
    vec2 swSh = cloudSwirl(pSh, uTime);
    vec2 cbSh = cloudBase(pSh, swSh, uTime, uCloudCov);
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
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      return {
        root, peakA: A,
        update(t, dt, nightK) {
=======
      earthU.uPeakXZ.value.set(A.x, A.z);
      return {
        root, peakA: A,
        update(t, dt, nightK) {
>>>>>>> REPLACE

<<<<<<< SEARCH
      if (Q.shadow >= 2048) CLOUDS.load();
      CLOUDS.setSun(sd);
      cloudAmb.copy(look.hor).lerp(look.zen, 0.5).multiplyScalar(0.5 * night).add(cloudMoon.setRGB(0.05, 0.06, 0.09).multiplyScalar(moonVis * (1 - N.cover * 0.4)));
      if (hiK > 0.01) cloudAmb.add(tmpC.copy(look.hor).lerp(look.zen, 0.4).multiplyScalar(0.16 * hiK * (1 - night) * (1 - N.dark * 0.5)));
      const cloudCov = lerp(0.26 + 0.46 * N.cover, clamp(0.56 + 0.28 * N.cover, 0.56, 0.86), hiK);
      const cloudGain = CLOUDS_GAIN * lerp(1.0, 0.78, hiK) * (1 - N.dark * lerp(0.7, 0.35, hiK));
      CLOUDS.tune(cloudCov, cloudGain, cloudAmb);
      S.sheet.value = CLOUDS.ready && Q.shadow >= 2048 ? 0 : 1;
      cloudOff.x += WX.U.windDir.value.x * dt * (0.004 + N.wind * 0.03); cloudOff.y += WX.U.windDir.value.y * dt * (0.004 + N.wind * 0.03);
=======
      const hiCloudK = smooth(alt, 3800, 6800);
      const takramFade = 1 - smooth(alt, 4200, 7200);
      if (Q.shadow >= 2048) CLOUDS.load();
      CLOUDS.setSun(sd);
      cloudAmb.copy(look.hor).lerp(look.zen, 0.5).multiplyScalar(0.5 * night).add(cloudMoon.setRGB(0.05, 0.06, 0.09).multiplyScalar(moonVis * (1 - N.cover * 0.4)));
      const cloudCov = 0.26 + 0.46 * N.cover;
      const cloudGain = CLOUDS_GAIN * (1 - N.dark * 0.7);
      CLOUDS.tune(cloudCov, cloudGain, cloudAmb, takramFade);
      S.sheet.value = CLOUDS.ready && Q.shadow >= 2048 ? 0 : 1;
      cloudOff.x += WX.U.windDir.value.x * dt * (0.004 + N.wind * 0.03); cloudOff.y += WX.U.windDir.value.y * dt * (0.004 + N.wind * 0.03);
      const wSpd = 55 + N.wind * 115;
      earthU.uWindOff.value.x += WX.U.windDir.value.x * dt * wSpd;
      earthU.uWindOff.value.y += WX.U.windDir.value.y * dt * wSpd;
>>>>>>> REPLACE

<<<<<<< SEARCH
      earthU.uSunDir.value.copy(sd);
      earthU.uSunCol.value.copy(L.sun).multiplyScalar(smooth(e, -0.04, 0.08) * 1.1);
      earthU.uHemiCol.value.copy(L.hemiS).multiplyScalar(0.28 + 0.24 * smooth(e, -0.06, 0.18));
      earthU.uLimbCol.value.setRGB(0.26, 0.54, 0.92).lerp(look.hor, 0.3).multiplyScalar(0.08 + 0.92 * smooth(e, -0.14, 0.12));
      earthU.uFogCol.value.copy(fogBase); earthU.uNight.value = night; earthU.uWeatherHere.value = weatherHere;
      earthU.uCloudCover.value = cloudCov;
      earthU.uCloudFallback.value = CLOUDS.ready && Q.shadow >= 2048 ? 0 : smooth(alt, 2800, 5500);
      groundDetail.visible = alt < 6500;
      horizon.visible = alt < 6200;
=======
      earthU.uSunDir.value.copy(sd);
      earthU.uSunCol.value.copy(L.sun).lerp(tmpC.setRGB(1, 0.98, 0.94), 0.28 * smooth(e, 0.02, 0.2)).multiplyScalar(smooth(e, -0.075, 0.06) * 2.15);
      earthU.uHemiCol.value.copy(L.hemiS).multiplyScalar(0.22 + 0.36 * smooth(e, -0.10, 0.16));
      earthU.uFogCol.value.copy(fogBase);
      earthU.uNight.value = night;
      earthU.uMoonVis.value = moonVis;
      earthU.uWeatherHere.value = weatherHere;
      earthU.uCloudCov.value = clamp(0.28 + 0.62 * N.cover, 0.26, 0.92);
      earthU.uCloudDeckK.value = hiCloudK;
      earthU.uDark.value = N.dark;
      cloudDeck.visible = hiCloudK > 0.004;
      groundDetail.visible = alt < 6500;
      horizon.visible = alt < 6200;
>>>>>>> REPLACE

### Summary of Changes
- **High-altitude Earth (`30-lobby.js`)**: Rebuilt the curved planetary surface shader with multi-scale readable geography tuned for an 18 km view: rotated agricultural patchwork fields with hedgerows, dense forests, winding sunlight-glinting rivers and tributaries, regional lakes, grey town clusters (which light up at night), snow-capped ridged alpine mountains with analytical 3D relief shading and shadowed valleys, and a rugged coastline opening to turquoise coastal shallows and sunlit deep ocean. Anchored the local **Glacial Lake** (`-760, 80`) and **Dragon's Peak** (`dragon.peakA`) right beneath their waypoints so the ground world sits naturally inside the wider planet. Replaced the milky wash with Beer-Lambert aerial perspective (clear straight down and within ~25–30 km, blue Rayleigh haze building toward the curved horizon limb) and added synchronized, sun-offset cloud shadows across the landscape.
- **Dedicated High-Altitude 3D Cloud Deck (`30-lobby.js`, `11-clouds.js`, `31-world.js`)**: Added a curved 2.0–3.6 km volumetric raymarched cumulus/stratocumulus layer (`cloudDeck`) that renders directly above Earth on all tiers (scaling 10 / 7 / 5 jittered steps and 2 / 1 sun-shadow taps by `Q.density`). Clouds drift with the wind, slowly swirl and evolve via mesoscale eddies, show bright sunlit cauliflower tops vs. shaded flanks/undersides, leave clear gaps showing the ground and shadows below, catch moonlight at night, flicker with localized in-cloud storm lightning in Storm weather, and thin into the horizon. Takram volumetric clouds (`11-clouds.js`) now cross-fade out cleanly between 4.2 km and 7.2 km (disabling `CLOUDS.pass` and depth blits above 7.2 km so there's no smoggy smudge and no wasted GPU cost), and seamlessly cross-fade back in as you descend toward the valley. Removed the old blurry downward sky-sphere cloud sheet in `31-world.js`.

### What to Check
1. **`?island=1` looking down & west**: Verify you clearly see the Glacial Lake, Dragon's Peak snow ridge, green/brown patchwork fields, winding sunlit rivers, towns, and curving coastline/ocean straight down and out to ~30+ km, fading smoothly into the blue horizon limb.
2. **Swirling 3D clouds & shadows**: Watch the cumulus deck below the island for ~20–30 seconds to confirm puffy sunlit tops, shaded sides, clear gaps, slow drifting/swirling motion, and matching shadows moving across the ground. Cycle weather (`Y`: Clear / Cloudy / Rain / Storm) and time of day (`T`: Noon, Golden Hour, Night).
3. **Default start (no `?island=1`, Sky City at 18 km) & descent**: Confirm the same Earth and cloud deck appear below the Sky City, then fly the lander down from 18 km to the valley (or use `N`/`P` autopilot) to verify the smooth handoff from `cloudDeck` to Takram volumetric clouds around 4–7 km and normal ground-level visuals once landed.

END OF ROUND 6.