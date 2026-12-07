
// ===== 31-world.js lines 35-79 (time-of-day look table: exposure exp, hemi light, env; sunAt; FIXED moonDir) =====

    const LOOKS = [
      { e: -0.45, zen: 0x02040c, hor: 0x081226, gnd: 0x05070c, sun: 0x000000, sunI: 0, hemiS: 0x1d2c5a, hemiG: 0x0b0d14, hemiI: 0.55, exp: 1.55, stars: 1, env: 0.35 },
      { e: -0.16, zen: 0x07112b, hor: 0x1d2650, gnd: 0x07090f, sun: 0x000000, sunI: 0, hemiS: 0x2c3c70, hemiG: 0x0d0f16, hemiI: 0.6, exp: 1.45, stars: 0.85, env: 0.45 },
      { e: -0.06, zen: 0x142454, hor: 0x8a5a6a, gnd: 0x0e0d12, sun: 0x000000, sunI: 0, hemiS: 0x4a5490, hemiG: 0x1a1616, hemiI: 0.7, exp: 1.3, stars: 0.35, env: 0.6 },
      { e: 0.0, zen: 0x23396e, hor: 0xe07a4c, gnd: 0x1c1512, sun: 0xff6a2a, sunI: 0.6, hemiS: 0x6d74a8, hemiG: 0x2a1d16, hemiI: 0.8, exp: 1.15, stars: 0.05, env: 0.75 },
      { e: 0.07, zen: 0x3a5d96, hor: 0xf3a15c, gnd: 0x2a2018, sun: 0xff9850, sunI: 2.4, hemiS: 0x8ea0c8, hemiG: 0x3a2a1c, hemiI: 0.85, exp: 1.0, stars: 0, env: 0.9 },
      { e: 0.2, zen: 0x4272b4, hor: 0xeccb9c, gnd: 0x3a3226, sun: 0xffcf96, sunI: 3.2, hemiS: 0xa8bedc, hemiG: 0x4a3c2c, hemiI: 0.9, exp: 0.9, stars: 0, env: 1 },
      { e: 0.55, zen: 0x2d66bb, hor: 0xb4cfe9, gnd: 0x4a4a44, sun: 0xfff2df, sunI: 3.6, hemiS: 0xbcd2ef, hemiG: 0x4f4a3e, hemiI: 0.95, exp: 0.82, stars: 0, env: 1 },
    ];
    const C = (hex) => new THREE.Color(hex);
    const LOOKC = LOOKS.map((k) => ({ ...k, zen: C(k.zen), hor: C(k.hor), gnd: C(k.gnd), sun: C(k.sun), hemiS: C(k.hemiS), hemiG: C(k.hemiG) }));
    const lookOut = {
      e: 0, zen: new THREE.Color(), hor: new THREE.Color(), gnd: new THREE.Color(),
      sun: new THREE.Color(), sunI: 0, hemiS: new THREE.Color(), hemiG: new THREE.Color(),
      hemiI: 0, exp: 1, stars: 0, env: 1,
    };
    function lookAt(e) {
      let i = 0;
      while (i < LOOKC.length - 2 && e > LOOKC[i + 1].e) i++;
      const a = LOOKC[i];
      const b = LOOKC[i + 1];
      const k = smooth(e, a.e, b.e);
      lookOut.e = lerp(a.e, b.e, k);
      lookOut.zen.copy(a.zen).lerp(b.zen, k);
      lookOut.hor.copy(a.hor).lerp(b.hor, k);
      lookOut.gnd.copy(a.gnd).lerp(b.gnd, k);
      lookOut.sun.copy(a.sun).lerp(b.sun, k);
      lookOut.sunI = lerp(a.sunI, b.sunI, k);
      lookOut.hemiS.copy(a.hemiS).lerp(b.hemiS, k);
      lookOut.hemiG.copy(a.hemiG).lerp(b.hemiG, k);
      lookOut.hemiI = lerp(a.hemiI, b.hemiI, k);
      lookOut.exp = lerp(a.exp, b.exp, k);
      lookOut.stars = lerp(a.stars, b.stars, k);
      lookOut.env = lerp(a.env, b.env, k);
      return lookOut;
    }

    const sunDir = new THREE.Vector3();
    function sunAt(tod) {
      const th = ((tod - 6) / 12) * Math.PI;
      const tilt = 0.62;
      return sunDir.set(Math.cos(th), Math.sin(th) * Math.cos(tilt), -Math.sin(th) * Math.sin(tilt)).normalize();
    }
    const moonDir = new THREE.Vector3(-0.22, 0.86, 0.46).normalize();

// ===== 31-world.js lines 254-282 (sky shader: Milky Way map block from round 22, inside the fragment shader) =====
          // --- Real Milky Way, airglow & meteors (round 22; the bright point stars are a Points layer, 30a-sky-stars.js) ---
          float skyMask = smoothstep(-0.008, 0.022, hLimb);
          float clearSky = 1.0 - coverUp * 0.95;
          float hExt = 1.0 - smoothstep(0.0, 0.15, hLimb);
          vec3 extCol = exp(-hExt * hExt * vec3(1.1, 1.65, 2.55)) * skyMask;
          // faint greenish 557.7 nm airglow band hugging the true limb at night (seen from high up)
          float airVis = stars * clearSky * smoothstep(4000.0, 15000.0, alt);
          if (airVis > 0.002 && hLimb > -0.01 && hLimb < 0.09) {
            float agBand = exp(-pow((hLimb - 0.016) / 0.014, 2.0)) * smoothstep(-0.005, 0.008, hLimb);
            float agMod = 0.85 + 0.15 * sin(atan(d.z, d.x) * 3.0 + time * 0.015);
            col += vec3(0.32, 0.78, 0.27) * agBand * agMod * airVis * 0.045;
          }
          // NASA SVS map, J2000 plate carree: centre = RA 0h, RA grows to the left, top = Dec +90
          float mwVis = stars * clearSky * mwReady;
          if (mwVis > 0.002 && skyMask > 0.001) {
            vec3 cdir = normalize(d * celMat);
            vec2 mwUv = vec2(0.5 - atan(cdir.y, cdir.x) * 0.15915494, 0.5 + asin(clamp(cdir.z, -1.0, 1.0)) * 0.31830989);
            vec2 mwDx = dFdx(mwUv), mwDy = dFdy(mwUv);
            mwDx.x = fract(mwDx.x + 0.5) - 0.5;
            mwDy.x = fract(mwDy.x + 0.5) - 0.5;
            vec3 mwTex = textureGrad(mwMap, mwUv, mwDx * 1.8, mwDy * 1.8).rgb; // Claude: x1.8 = one mip softer, hides the map's faint-star grain
            vec3 mwLin = pow(max(mwTex, vec3(0.0)), vec3(2.2));
            float mwLum = dot(mwLin, vec3(0.2126, 0.7152, 0.0722));
            float mwShape = pow(max(mwLum - 0.006, 0.0), 1.3) / max(mwLum, 1e-5); // Claude: higher black point, darker gaps
            vec3 mw = mwLin * mwShape;
            float mDot = max(dot(d, moonDir), 0.0);
            float moonDim = (1.0 - moonVis * mix(0.50, 0.22, space)) * (1.0 - moonVis * 0.35 * pow(mDot, 6.0));
            col += mw * mix(0.25, 0.62, space) * mwVis * moonDim * extCol; // Claude: was 0.38-1.15, blown out
          }

// ===== 31-world.js lines 307-335 (sky shader: the moon disc, halo, moonlit clouds) =====
          if (moonVis > 0.002) {
            float mm = dot(d, moonDir);
            float disk = smoothstep(0.99968, 0.99976, mm);
            vec3 mp = (d - moonDir * mm) * 380.0;
            float mare = smoothstep(0.45, 0.7, fbm3(mp * 0.9 + 7.0));
            vec3 mc = vec3(1.0, 0.97, 0.9) * (1.0 - mare * 0.28) * (0.9 + 0.2 * fbm3(mp * 3.0));
            float thru = 1.0 - smoothstep(0.55, 1.0, coverUp);
            col = mix(col, mc * 2.2, disk * moonVis * thru);
            col += vec3(0.55, 0.65, 0.95) * (pow(max(mm, 0.0), 900.0) * 0.35 + pow(max(mm, 0.0), 40.0) * 0.06) * moonVis * (0.4 + 0.6 * thru);
          }
          if (aurora > 0.002) col += auroraAt(d) * aurora * (1.0 - coverUp * 0.9);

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


// ===== 30a-sky-stars.js lines 1-200 (the whole star file from round 22, as installed: concatenated build, no import/export) =====
  // ---------- Real night sky (Gemini round 22, 2026-12-07; installed by Claude) ----------
  // NASA SVS Deep Star Maps 2020 Milky Way map (tex/sky/milkyway_4k.jpg) sampled in the sky shader (31-world.js),
  // plus ~8,400 real bright stars (Yale BSC, tex/sky/stars.json) as a Points layer on the sky sphere (30-lobby.js).
  // The sky turns once per game day round the pole P = (0, sin 0.62, cos 0.62), the axis of our sun's path (sunAt).
  // Credit: Milky Way: NASA/Goddard SVS, Gaia DR2: ESA/Gaia/DPAC; stars: Yale Bright Star Catalogue (tex/CREDITS.txt).
  // Claude changes: no import/export (src files are concatenated into one module); stars drawn at the far plane
  // (p.xyww, like the sky dome) so distant buildings hide them.
  const SKY_DEG2RAD = Math.PI / 180;
  const SKY_TILT = 0.62; // matches sunAt() in 31-world.js
  // Date offset (deg): at 22:00-01:00 game time the Summer Triangle / Cygnus is high and the galactic centre low.
  const SKY_DATE_DEG = 275;

  // Rotation matrix celestial J2000 -> world for time of day tod (0..24). Orthogonal, so world -> celestial is
  // its transpose (GLSL: d * celMat). Columns: RA 0, RA 6h, Dec +90.
  function celestialMatrix(tod, out = new THREE.Matrix3()) {
    const th = ((tod - 6) / 12) * Math.PI;
    const phi = th + SKY_DATE_DEG * SKY_DEG2RAD;
    const cp = Math.cos(phi), sp = Math.sin(phi);
    const ct = Math.cos(SKY_TILT), st = Math.sin(SKY_TILT);
    return out.set(
      cp, -sp, 0,
      sp * ct, cp * ct, st,
      -sp * st, -cp * st, ct
    );
  }

  // 1x1 black texture now; the 4K map (mipmaps + anisotropy) when it arrives. Never throws.
  function loadMilkyWay(onReady, url = "tex/sky/milkyway_4k.jpg") {
    const fallback = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    fallback.needsUpdate = true;
    try {
      new THREE.TextureLoader().load(url, (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = 8;
        tex.colorSpace = THREE.NoColorSpace; // sRGB decoded to linear in the shader
        tex.needsUpdate = true;
        if (onReady) onReady(tex);
      }, undefined, () => {});
    } catch { /* silent */ }
    return fallback;
  }

  // B-V colour index -> natural linear RGB (Ballesteros 2012 temperature + Planckian fit, luminance-normalised)
  function bvToLinearRgb(bv) {
    const b = Math.max(-0.4, Math.min(2.0, Number.isFinite(bv) ? bv : 0.4));
    const t = 4600 * (1 / (0.92 * b + 1.7) + 1 / (0.92 * b + 0.62));
    const k = t / 100;
    let r, g, bl;
    if (k <= 66) {
      r = 1;
      g = Math.max(0, Math.min(1, (99.4708 * Math.log(k) - 161.1196) / 255));
      bl = k <= 19 ? 0 : Math.max(0, Math.min(1, (138.5177 * Math.log(k - 10) - 305.0448) / 255));
    } else {
      r = Math.max(0, Math.min(1, (329.6987 * Math.pow(k - 60, -0.1332)) / 255));
      g = Math.max(0, Math.min(1, (288.1222 * Math.pow(k - 60, -0.0755)) / 255));
      bl = 1;
    }
    r = Math.pow(r, 2.2); g = Math.pow(g, 2.2); bl = Math.pow(bl, 2.2);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * bl || 1;
    r /= lum; g /= lum; bl /= lum;
    return [r * 0.75 + 0.25, g * 0.75 + 0.25, bl * 0.75 + 0.25];
  }

  const STAR_VERT = `
    uniform mat3 celMat;
    uniform float stars, moonVis, cover, weatherHere, alt, time, uPointScale;
    uniform vec3 moonDir;
    attribute vec3 aColor;
    attribute float aMag;
    attribute float aSeed;
    varying vec3 vColor;
    varying float vGlow;
    void main() {
      vec3 wDir = normalize(celMat * position);
      float hLimb = wDir.y + sqrt(max(alt, 0.0) * 2.0 / 6371000.0);
      float skyMask = smoothstep(-0.008, 0.022, hLimb);
      float space = smoothstep(7000.0, 20000.0, alt);
      float clearSky = 1.0 - cover * weatherHere * 0.95;
      float mDot = max(dot(wDir, moonDir), 0.0);
      float moonDim = (1.0 - moonVis * mix(0.50, 0.22, space)) * (1.0 - moonVis * 0.35 * pow(mDot, 6.0));
      float hiVis = space * 0.55 * smoothstep(0.16, 0.68, hLimb) * smoothstep(2.8, 0.0, aMag);
      float vis = max(stars * clearSky * moonDim, hiVis);
      float limFade = smoothstep(mix(5.6, 6.9, space), mix(4.2, 5.4, space), aMag);
      if (vis * limFade * skyMask < 0.001) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec3(0.0); vGlow = 0.0; return;
      }
      float hExt = 1.0 - smoothstep(0.0, 0.15, hLimb);
      vec3 extCol = exp(-hExt * hExt * vec3(1.1, 1.65, 2.55)) * skyMask;
      // no scintillation above 12 km; below, only a little for stars low near the horizon
      float scintAmp = (1.0 - smoothstep(4000.0, 12000.0, alt)) * (1.0 - smoothstep(0.02, 0.35, hLimb)) * 0.18;
      float tw = 1.0;
      if (scintAmp > 0.001) {
        float f1 = 4.3 + aSeed * 5.7, f2 = 7.1 + fract(aSeed * 13.37) * 6.3;
        tw = 1.0 + scintAmp * (0.6 * sin(time * f1 + aSeed * 62.8318) + 0.4 * sin(time * f2 + aSeed * 19.7));
      }
      float bright = pow(10.0, -0.26 * (aMag - 1.5)) * mix(0.75, 1.15, space);
      float tBright = clamp((4.8 - aMag) / 6.3, 0.0, 1.0);
      float baseSize = 1.0 + 5.2 * pow(tBright, 2.3);
      vGlow = smoothstep(2.4, -0.8, aMag);
      vColor = aColor * bright * vis * limFade * tw * extCol;
      vec4 p = projectionMatrix * modelViewMatrix * vec4(wDir * 99.0, 1.0);
      gl_Position = p.xyww; // far plane, like the sky dome: anything in front hides the star
      gl_PointSize = max(1.0, baseSize * uPointScale);
    }`;
  const STAR_FRAG = `
    varying vec3 vColor;
    varying float vGlow;
    void main() {
      vec2 p = gl_PointCoord - 0.5;
      float r2 = dot(p, p) * 4.0;
      if (r2 > 1.0) discard;
      float core = exp(-r2 * mix(2.2, 16.0, vGlow));
      float halo = exp(-r2 * 3.6) * 0.22 * vGlow;
      float edge = 1.0 - smoothstep(0.68, 1.0, r2);
      gl_FragColor = vec4(vColor * (core + halo) * edge, 1.0);
    }`;

  // Points layer of real bright stars; add it to the sky sphere so it follows the camera. Shares skyU uniforms.
  function createStarField(skyU, url = "tex/sky/stars.json") {
    const geo = new THREE.BufferGeometry();
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        celMat: skyU.celMat, stars: skyU.stars, moonVis: skyU.moonVis, moonDir: skyU.moonDir, cover: skyU.cover,
        weatherHere: skyU.weatherHere, alt: skyU.alt, time: skyU.time, uPointScale: { value: 1 },
      },
      vertexShader: STAR_VERT, fragmentShader: STAR_FRAG,
      transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = -9; // right after the sky (-10)
    points.visible = false;
    points.onBeforeRender = (renderer) => {
      const pr = renderer.getPixelRatio();
      const h = renderer.domElement ? renderer.domElement.height : 1080;
      mat.uniforms.uPointScale.value = Math.max(pr, h / 1080);
    };
    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        if (!Array.isArray(data) || !data.length) return;
        const n = data.length;
        const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), mag = new Float32Array(n), seed = new Float32Array(n);
        let count = 0;
        for (let i = 0; i < n; i++) {
          const row = data[i];
          if (!Array.isArray(row) || row.length < 3) continue;
          const ra = row[0] * SKY_DEG2RAD, dec = row[1] * SKY_DEG2RAD;
          if (!Number.isFinite(ra) || !Number.isFinite(dec)) continue;
          const vm = Number.isFinite(row[2]) ? row[2] : 6.5;
          const rgb = bvToLinearRgb(Number.isFinite(row[3]) ? row[3] : 0.4);
          const cd = Math.cos(dec), o = count * 3;
          pos[o] = cd * Math.cos(ra); pos[o + 1] = cd * Math.sin(ra); pos[o + 2] = Math.sin(dec);
          col[o] = rgb[0]; col[o + 1] = rgb[1]; col[o + 2] = rgb[2];
          mag[count] = vm;
          seed[count] = ((Math.sin(i * 12.9898 + vm * 78.233) * 43758.5453) % 1 + 1) % 1;
          count++;
        }
        if (!count) return;
        geo.setAttribute("position", new THREE.BufferAttribute(pos.subarray(0, count * 3), 3));
        geo.setAttribute("aColor", new THREE.BufferAttribute(col.subarray(0, count * 3), 3));
        geo.setAttribute("aMag", new THREE.BufferAttribute(mag.subarray(0, count), 1));
        geo.setAttribute("aSeed", new THREE.BufferAttribute(seed.subarray(0, count), 1));
        geo.setDrawRange(0, count);
        points.visible = true;
      } catch { /* silent: dark sky, no stars */ }
    })();
    return points;
  }

// ===== 30-lobby.js lines 318-326 (sky sphere + star layer + env scene) =====
    const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), WX.skyMat);
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    sky.add(createStarField(WX.skyU)); // real bright stars (round 22, 30a-sky-stars.js); follow the sky sphere
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), WX.skyMat));
    const pmrem = new THREE.PMREMGenerator(renderer);
    let envRT = null, envKey = "", envAt = -1;

    const CENTER = new THREE.Vector3(-2, 0, 24);

// ===== 30-lobby.js lines 3466-3530 (per frame: time of day -> sky, lights, hemi, exposure; at night the directional 'sun' sits at the fixed moonDir) =====
      let dtod = WX.state.tod - todNow;
      if (dtod > 12) dtod -= 24; if (dtod < -12) dtod += 24;
      todNow = (todNow + dtod * Math.min(1, dt * 1.2) + 24) % 24;
      const sd = WX.sunAt(todNow), e = sd.y, L = WX.lookAt(e);
      const coverHere = N.cover * weatherHere, darkHere = N.dark * weatherHere, rainHere = N.rain * weatherHere;
      look.zen.copy(L.zen); look.hor.copy(L.hor); look.gnd.copy(L.gnd);
      weatherGrey(look.zen, coverHere, darkHere); weatherGrey(look.hor, coverHere, darkHere); weatherGrey(look.gnd, coverHere * 0.5, darkHere * 0.6);
      const night = smooth(-e, -0.02, 0.22), moonVis = smooth(-e, 0.0, 0.14);
      const S = WX.skyU;
      S.sunDir.value.copy(sd); S.zen.value.copy(look.zen); S.hor.value.copy(look.hor); S.gnd.value.copy(look.gnd); S.sunCol.value.copy(L.sun);
      S.sunVis.value = smooth(e, -0.04, 0.02); S.moonVis.value = moonVis; S.stars.value = L.stars; S.aurora.value = 0;
      celestialMatrix(todNow, S.celMat.value); // the stars turn with the time of day (round 22)
      rainMem = Math.max(rainMem * Math.exp(-dt / 55), rainHere);
      S.rainbow.value = clamp(rainMem * 1.4, 0, 1) * clamp(1 - rainHere * 1.6, 0, 1) * smooth(e, 0.01, 0.08) * (1 - smooth(coverHere, 0.45, 0.85)) * weatherHere;
      S.hue.value = Math.sin(t * 0.021) * 0.9 + Math.sin(t * 0.0083) * 0.6; S.cover.value = N.cover; S.dark.value = N.dark;

      const hiCloudK = smooth(alt, 5400, 7400);
      const takramFade = 1 - smooth(alt, 4800, 7400);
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
      WX.U.night.value = night; WX.U.glow.value = night * (1 - darkHere * 0.3);

      const hr = todNow, dawn = Math.exp(-(((hr - 6.6) / 1.9) ** 2)), dusk = Math.exp(-(((hr - 20.5) / 2.2) ** 2)) * 0.35;
      mist.u.amount.value = clamp(0.12 + dawn * 0.95 + dusk + night * 0.25 + N.rain * 0.45 + N.cover * 0.2, 0, 1.3) * (1 - smooth(alt, 4000, 10000));
      mist.group.visible = mist.u.amount.value > 0.01;
      mist.u.col.value.copy(hemi.color).multiplyScalar(0.55 + hemi.intensity * 0.45).lerp(sun.color, 0.18 * smooth(e, -0.03, 0.15));
      birds.u.amount.value = smooth(e, -0.02, 0.12) * (1 - N.storm) * (1 - N.rain * 0.6) * weatherHere; birds.mesh.visible = birds.u.amount.value > 0.01;
      flutter.u.amount.value = smooth(e, 0.03, 0.18) * (1 - N.rain) * (1 - N.storm) * (1 - clamp(N.wind - 0.4, 0, 1)) * weatherHere; flutter.mesh.visible = flutter.u.amount.value > 0.01;
      garden.update(skyCity.near || alt > 2000);
      WX.U.wind.value = N.wind;
      WX.U.gust.value = Math.min(1, Math.max(0, Math.sin(t * 0.31) * Math.sin(t * 0.17 + 1.3) + Math.sin(t * 0.73 + 2) * 0.35) * (0.4 + N.wind));

      const cut = 1 - coverHere * 0.82 - darkHere * 0.1;
      if (e > -0.035) {
        sun.position.copy(CENTER).addScaledVector(sd, 300);
        sun.color.copy(L.sun).lerp(tmpC.setRGB(1, 0.99, 0.96), hiK * 0.45 * smooth(e, 0.0, 0.15));
        sun.intensity = L.sunI * Math.max(0.04, cut) * smooth(e, -0.035, 0.03) * (1 + hiK * 0.15);
      } else {
        sun.position.copy(CENTER).addScaledVector(WX.moonDir, 300);
        sun.color.set(0x9db4ec); sun.intensity = 0.7 * moonVis * Math.max(0.15, 1 - coverHere * 0.85);
      }
      shaftU.uL.value.copy(sun.position).sub(CENTER).normalize();
      const beamK = shaftU.uL.value.y > 0.08 ? Math.min(0.03, sun.intensity * (e > -0.035 ? 0.006 : 0.007)) * smooth(shaftU.uL.value.y, 0.08, 0.2) : 0;
      shaftU.uC.value.copy(sun.color).multiplyScalar(beamK); shaftU.uM.value = e > -0.035 ? 0.7 : 0.6;
      const nearHall = Math.abs(camera.position.y) < 35 && Math.abs(camera.position.x) < 42 && camera.position.z > -32 && camera.position.z < LEN + 32;
      shaft.visible = motes.visible = beamK > 0.002 && nearHall;
      hemi.color.copy(L.hemiS); weatherGrey(hemi.color, coverHere * 0.8, darkHere * 0.5);
      hemi.color.lerp(tmpC.setRGB(0.28, 0.42, 0.75), hiK * 0.35 * (1 - night));
      hemi.groundColor.copy(L.hemiG).lerp(tmpC.setRGB(0.45, 0.58, 0.78), hiK * 0.55 * (1 - night));
      hemi.intensity = L.hemiI * (1 - darkHere * 0.12) + darkHere * 0.25;
      scene.userData.exposure = L.exp * (1 + darkHere * 0.35);

      fogBase.copy(look.hor).lerp(look.zen, 0.25).multiplyScalar(1 - 0.5 * darkHere);
      const fogD = 0.00019 * lerp(1, N.fog, weatherHere) * Math.exp(-alt / 7500);
      if (cor?.room) fogTarget.copy(fogBase).lerp(corFogCol.set(ROOMS[cor.room].fogColor ?? 0x0a0a0a), smooth(cor.progress, 0, 1) * 0.8);
      else fogTarget.copy(fogBase);

// ===== 30-lobby.js lines 3628-3640 (env map rebuilt from the sky: reflections) =====
      WX.U.skyLight.value.copy(look.hor).lerp(look.zen, 0.3).multiplyScalar(0.8).addScalar(0.04 + WX.U.flash.value * 0.8);
      for (const m of wetMats) m.roughness = lerp(m.userData.dryRough, 0.18, wet * 0.85);
      M.glass.opacity = 0.16 + night * 0.08;

      const key = `${todNow.toFixed(2)}|${N.cover.toFixed(2)}|${N.dark.toFixed(2)}|${Math.round(alt / 1500)}`;
      if (key !== envKey && t - envAt > 0.5) {
        envKey = key; envAt = t;
        const rt = pmrem.fromScene(envScene, 0, 0.1, 1000);
        scene.environment = rt.texture; scene.environmentIntensity = L.env * (1 - darkHere * 0.4);
        envRT?.dispose(); envRT = rt;
      }
      sky.position.copy(camera.position).setY(2 * (TER.LAKE + GROUND_Y) - camera.position.y);
      reflect();

// ===== 10-core.js lines 1352-1356 (tone mapping exposure per scene) =====
  // material ever has to recompile for it.
  function toneFor(scene) {
    renderer.toneMapping = scene.userData.toneMapping ?? THREE.NoToneMapping;
    renderer.toneMappingExposure = scene.userData.exposure ?? 1;
  }

// ===== 10-core.js lines 1420-1430 (post chain shader: exposure applied) =====
              vec3(0.04823, 0.01566, 0.83777)
            );
            const mat3 mOut = mat3(
              vec3(1.60475, -0.10208, -0.00327),
              vec3(-0.53108, 1.10813, -0.07276),
              vec3(-0.07367, -0.00605, 1.07602)
            );
            c *= uExposure / 0.6;
            c = mIn * c;
            c = galRRTFit(c);
            return clamp(mOut * c, 0.0, 1.0);

// ===== 33g-skycity-gemini.js lines 1452-1476 (city facade shader: lit windows by night, uNight 0..1, lamp wash on walls) =====
            col = mix(col, vec3(0.035, 0.04, 0.045), sp);
            col = mix(col, awC, aw);
            float spDet = mix(step(0.07, fract(along / 1.5)) * step(0.25, cHash(vec3(floor(along / 6.0), vSeed))), 0.69, smoothstep(0.15, 0.75, fwidth(along / 1.5)));
            cEm += vec3(1.0, 0.8, 0.55) * sp * (0.04 + uNight * 0.12) * (0.55 + 0.45 * step(1.1, gy)) * spDet;
            w = max(w, sp * 0.35);
          }
          float litP = ((st < 0.5 || st > 3.5) ? 0.16 : 0.24) + 0.32 * uNight;
          float lit = step(cHash(vec3(floor(bay), floor(fl), vSeed.x + vSeed.y * 3.1)), litP);
          float wh = cHash(vec3(floor(bay), floor(fl), 4.0));
          vec3 glow = (st < 0.5 || st > 3.5) ? mix(vec3(1.0, 0.9, 0.74), vec3(0.78, 0.88, 1.0), step(0.8, cHash(vec3(floor(fl), vSeed)))) : mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.8, 0.52), wh);
          vec3 glowAvg = (st < 0.5 || st > 3.5) ? mix(vec3(1.0, 0.9, 0.74), vec3(0.78, 0.88, 1.0), 0.2) : vec3(1.0, 0.71, 0.41);
          float inside = mix(1.0, (0.65 + 0.6 * clamp(wy / max(wH, 0.1), 0.0, 1.0)) * (1.0 - 0.5 * curt), wK);
          vec3 emNear = glow * win * inside * (1.0 - wFrame) * lit * (0.02 + uNight * (0.16 + 0.14 * wh));
          vec3 emFar = glowAvg * WA * litP * (0.02 + uNight * 0.23);
          cEm += upper * mix(emNear, emFar, aa);
          cGlass = w * (1.0 - wFrame);
          float plinth = (1.0 - step(-0.3, gy)) * (1.0 - upper);
          col = mix(col, wallC * 0.5 + vec3(0.03), plinth);
          cGlass *= 1.0 - plinth;
          col *= 0.72 + 0.28 * smoothstep(-2.0, 7.0, gy) * mix(1.0, 0.85, plinth);
          col *= 1.0 + 0.08 * smoothstep(20.0, 120.0, gy);
          float pool = 0.55 + 0.45 * cos(6.2832 * (wp.x / 30.0 + h1));
          cEm += col * (1.0 - cGlass) * vec3(1.0, 0.78, 0.52) * uNight * 0.9 * (1.0 - smoothstep(0.0, 11.0, gy)) * step(-2.0, gy) * pool;
        }
        diffuseColor.rgb = col;`)

// ===== 33g-skycity-gemini.js lines 1733-1742 (other buildings' window emissive by night) =====
              float low = 1.0 - smoothstep(vH * 0.6, vH * 0.66, vSp.y);
              float win = step(0.22, fract(fl)) * step(fract(fl), 0.82) * step(0.12, fract(ang)) * step(fract(ang), 0.88) * low;
              float k = clamp(fwidth(fl) * 2.0, 0.0, 1.0);
              win = mix(win, 0.5 * low, k);
              float lit = step(spH(vec3(floor(fl), floor(ang), vH)), 0.45);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.12, 0.16), win * 0.6);
              totalEmissiveRadiance += vec3(1.0, 0.86, 0.66) * win * mix(1.0, 0.45, k) * lit * (0.02 + uNight * 0.55);
              float edge = 1.0 - smoothstep(0.0, 0.06, abs(fract(atan(vSp.x, vSp.z) / 6.2832 * 6.0 + 0.5) - 0.5));
              totalEmissiveRadiance += vec3(0.75, 0.85, 1.0) * edge * (0.02 + uNight * 0.5);
            }`);

// ===== 33g-skycity-gemini.js lines 2158-2210 (street lamps: positions + instanced poles/heads; NO light on the ground yet) =====
// ---------- Street Lamps (derived from block edges, strictly clear of C.roads) ----------
    {
      const lamps = [];
      const addLamp = (u, v) => {
        if (Math.hypot(u, v) > C.R - 18) return;
        if (onRoad(u, v, 0.9)) return;
        if (wellMargin(u, v) < 4.5) return;
        if (segDist(u, v, CANAL) < CANAL_W + 1.2) return;
        lamps.push([u, v]);
      };
      // Along every block face sidewalk edge (inset 1.2 m from the kerb)
      for (const f of faces) {
        const wPts = f.walk;
        for (let i = 0; i < wPts.length; i++) {
          const a = wPts[i], b = wPts[(i + 1) % wPts.length];
          const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
          if (len < 16) continue;
          const nx = -dy / len, ny = dx / len; // inward normal
          const n = Math.max(1, Math.round(len / 38));
          for (let k = 0; k < n; k++) {
            const t = (k + 0.5) / n;
            addLamp(a[0] + dx * t + nx * 1.1, a[1] + dy * t + ny * 1.1);
          }
        }
      }
      // Promenade against the glass, Plaza island edge, Sky Well rim, and Canal bridge lamps
      for (let a = 0; a < Math.PI * 2; a += 34 / (C.R - 55)) addLamp(...pol(a / DEG, C.R - 55));
      for (let a = 0; a < Math.PI * 2; a += 30 / (PLAZA - 18)) addLamp(Math.cos(a) * (PLAZA - 18), Math.sin(a) * (PLAZA - 18));
      for (let a = 0.03; a < Math.PI * 2; a += 0.08) addLamp(...wellPtUV(a, 5.5));
      for (const q of C.extraLamps) addLamp(q[0], q[1]);

      const poleG = mergeGeometries([
        new THREE.CylinderGeometry(0.09, 0.13, 7.5, 6).translate(0, 3.75, 0),
        new THREE.BoxGeometry(0.1, 0.1, 1.4).translate(0, 7.45, 0.6),
      ]);
      const headG = new THREE.BoxGeometry(0.35, 0.14, 0.6).translate(0, 7.36, 1.15);
      const poleM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5, metalness: 0.6 }), "cityPole", kU);
      const headM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), "cityLampHead", kU);
      const poles = new THREE.InstancedMesh(poleG, poleM, Math.max(1, lamps.length));
      const heads = new THREE.InstancedMesh(headG, headM, Math.max(1, lamps.length));
      const m4 = new THREE.Matrix4();
      lamps.forEach(([u, v], k) => {
        const [x, z] = toXZ(u, v);
        m4.makeRotationY(Math.atan2(-x, -z)).setPosition(x, H(u, v), z);
        poles.setMatrixAt(k, m4);
        heads.setMatrixAt(k, m4);
      });
      add(poles, 0);
      add(heads, 0);
      C.lampM = headM;
      C.lampPts = lamps;
    }

