  // ---------- The building's world: sky, time of day, weather, wind ----------
  // One sky shader draws the gradient, sun, moon, stars, the Milky Way,
  // clouds, aurora, rainbow, lightning flashes, AND smoothly transitions with
  // camera altitude (`U.alt`) into a stratospheric / edge-of-space sky:
  // deep blue-black zenith, crisp bright blue atmospheric limb at the true
  // dipped horizon, sharper whiter sun, no overhead haze, and stars peeking
  // through the thin upper air. Weather stays below the clouds.

  const WX = (() => {
    const U = {
      time: { value: 0 },
      alt: { value: 0 },          // camera altitude (m)
      wind: { value: 0.15 },      // 0 calm, 1 a gale
      gust: { value: 0 },         // the gust passing now, 0..1
      windDir: { value: new THREE.Vector2(-0.85, 0.52).normalize() },
      flash: { value: 0 },        // lightning, 0..1
      wet: { value: 0 },
      night: { value: 0 },        // 0 day, 1 deep night
      glow: { value: 0 },         // how much the night garden glows
      cityHour: { value: 12 },    // round 23: clock for the city's window lights (33g)
      you: { value: new THREE.Vector3() },
      skyLight: { value: new THREE.Color(0.5, 0.55, 0.6) },
    };
    const WEATHERS = {
      clear: { cover: 0.12, dark: 0, wind: 0.12, rain: 0, fog: 1, storm: 0 },
      cloudy: { cover: 0.62, dark: 0.25, wind: 0.3, rain: 0, fog: 1.6, storm: 0 },
      rain: { cover: 0.92, dark: 0.55, wind: 0.45, rain: 1, fog: 4.2, storm: 0 },
      storm: { cover: 1, dark: 0.85, wind: 1, rain: 1.35, fog: 5.2, storm: 1 },
    };
    const WEATHER_NAMES = { clear: "Clear", cloudy: "Cloudy", rain: "Rain", storm: "Storm" };
    const state = {
      tod: typeof settings.tod === "number" ? settings.tod : 17.4,
      weather: "clear", // weather effects hidden for now (Steven 12-07); was settings.weather
      day: 2, // round 23: moon calendar; day 2 = thin waxing crescent at dusk; +1 each time the clock passes midnight
    };
    const now = { ...WEATHERS[state.weather] };

    // Round 23 (Steven: 'night too bright'): night rows darker - exposure 1.55 -> 0.64, hemi fill 0.55 -> 0.08 (moonlight adds back).
    const LOOKS = [
      { e: -0.45, zen: 0x000104, hor: 0x02050e, gnd: 0x010204, sun: 0x000000, sunI: 0, hemiS: 0x0e1830, hemiG: 0x040508, hemiI: 0.08, exp: 0.64, stars: 1, env: 0.06 },
      { e: -0.16, zen: 0x020512, hor: 0x080f24, gnd: 0x020306, sun: 0x000000, sunI: 0, hemiS: 0x162244, hemiG: 0x06070c, hemiI: 0.12, exp: 0.72, stars: 0.92, env: 0.12 },
      { e: -0.06, zen: 0x0c1738, hor: 0x643d4c, gnd: 0x070609, sun: 0x000000, sunI: 0, hemiS: 0x353d6c, hemiG: 0x110e10, hemiI: 0.28, exp: 0.85, stars: 0.45, env: 0.28 },
      { e: 0.0, zen: 0x1e3263, hor: 0xd46e42, gnd: 0x16100e, sun: 0xff6a2a, sunI: 0.6, hemiS: 0x626a9c, hemiG: 0x221812, hemiI: 0.62, exp: 0.96, stars: 0.06, env: 0.58 },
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
    // Round 23: the real moon (30a computeMoonState) writes into moonDir in place; other code keeps reading it.
    const moonOut = { dir: moonDir, phase: 0.1, illum: 0.1 };
    function moonState(tod = state.tod, day = state.day) { return computeMoonState(tod, day, moonOut); }
    function setMoonDay(n) { state.day = Math.floor(Number(n) || 0); return moonState(state.tod, state.day); }
    moonState();

    // ---------- The sky ----------
    const NOISE = `
      float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise3(vec3 x) {
        vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }
      float fbm3(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise3(p); p *= 2.03; a *= 0.5; } return s; }
      float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
      float fbm2(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { s += a * noise2(p); p = p * 2.02 + vec2(1.7, 9.2); a *= 0.5; } return s; }
    `;
    const skyU = {
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      moonDir: { value: moonDir },
      zen: { value: new THREE.Color() },
      hor: { value: new THREE.Color() },
      gnd: { value: new THREE.Color() },
      sunCol: { value: new THREE.Color() },
      sunVis: { value: 1 },
      moonVis: { value: 0 },
      stars: { value: 0 },
      aurora: { value: 0 },
      rainbow: { value: 0 },
      cover: { value: 0.1 },
      sheet: { value: 1 },
      dark: { value: 0 },
      cloudOff: { value: new THREE.Vector2() },
      hue: { value: 0 },
      scatter: { value: 1 },
      scatterGain: { value: 0.12 },
      sRay: { value: 3 },
      sTurb: { value: 2 },
      sPow: { value: 1 },
      time: U.time,
      flash: U.flash,
      alt: U.alt,
      weatherHere: { value: 1 }, // 1 below clouds, 0 in the clear stratosphere
      // Real night sky (round 22, 30a-sky-stars.js): celestial -> world rotation + NASA Milky Way map
      celMat: { value: new THREE.Matrix3() },
      mwMap: { value: loadMilkyWay((t) => { skyU.mwMap.value = t; skyU.mwReady.value = 1; }) },
      mwReady: { value: 0 },
      moonIllum: { value: 0.1 }, // round 23: lit fraction of the moon
    };
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyU,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww;
          #ifdef USE_REVERSED_DEPTH_BUFFER
          gl_Position.z = 0.0; // reversed depth: far = 0
          #endif
        }`,
      fragmentShader: `
        uniform vec3 sunDir, moonDir, zen, hor, gnd, sunCol;
        uniform mat3 celMat;
        uniform sampler2D mwMap;
        uniform float mwReady;
        uniform float moonIllum;
        uniform float sunVis, moonVis, stars, aurora, rainbow, cover, sheet, dark, time, flash, hue, scatter, scatterGain, sRay, sTurb, sPow, alt, weatherHere;
        uniform vec2 cloudOff;
        varying vec3 vDir;
        ${NOISE}
        vec3 rotAxis(vec3 v, vec3 k, float a) {
          float c = cos(a);
          return v * c + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - c);
        }
        vec3 hueShift(vec3 c, float a) {
          const vec3 k = vec3(0.57735);
          float ca = cos(a);
          return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
        }
        vec3 auroraAt(vec3 d) {
          vec3 acc = vec3(0.0);
          if (d.y < 0.02) return acc;
          float t = time * 0.05;
          for (int i = 0; i < 30; i++) {
            float fi = float(i);
            float altL = 1.0 + fi * 0.04;
            vec2 p = d.xz * altL / d.y * 0.35;
            float w1 = sin(p.x * 0.55 + t + sin(p.x * 0.23 - t * 0.6) * 2.0) * 0.7 + (noise2(vec2(p.x * 0.35 + t * 0.5, 3.1)) - 0.5) * 1.5;
            float d1 = p.y - 1.0 - w1;
            float c = exp(-d1 * d1 * 16.0);
            float w2 = sin(p.x * 0.42 - t * 0.8 + 1.7) * 0.9 + (noise2(vec2(p.x * 0.3 - t * 0.4, 7.7)) - 0.5) * 1.3;
            float d2 = p.y + 0.35 - w2;
            c += exp(-d2 * d2 * 12.0) * 0.55;
            float rays = pow(noise2(vec2(p.x * 9.0 + t * 3.0, fi * 0.15)), 1.6);
            float fade = exp(-fi * 0.085);
            vec3 col = mix(vec3(0.1, 1.0, 0.45), vec3(0.85, 0.2, 0.95), smoothstep(5.0, 28.0, fi));
            acc += hueShift(col, hue) * c * (0.15 + rays * 1.2) * fade * 0.085;
          }
          return acc * smoothstep(0.02, 0.2, d.y);
        }
        vec3 preetham(vec3 dir, vec3 sd) {
          const vec3 totalRayleigh = vec3(5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5);
          const vec3 MieConst = vec3(1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14);
          float RAYLEIGH = sRay;
          float TURB = sTurb;
          const float MIE = 0.005;
          const float G = 0.8;
          float sunE = 1000.0 * max(0.0, 1.0 - exp(-((1.6110731556870734 - acos(clamp(sd.y, -1.0, 1.0))) / 1.5)));
          vec3 betaR = totalRayleigh * RAYLEIGH;
          vec3 betaM = 0.434 * (0.2 * TURB) * 1E-17 * MieConst * MIE;
          float za = acos(max(0.0, dir.y));
          float inv = 1.0 / (cos(za) + 0.15 * pow(93.885 - degrees(za), -1.253));
          vec3 Fex = exp(-(betaR * 8.4E3 * inv + betaM * 1.25E3 * inv));
          float cosT = dot(dir, sd);
          float rPhase = 0.05968310365946075 * (1.0 + pow(cosT * 0.5 + 0.5, 2.0));
          float mPhase = 0.07957747154594767 * ((1.0 - G * G) / pow(1.0 - 2.0 * G * cosT + G * G, 1.5));
          vec3 bt = (betaR * rPhase + betaM * mPhase) / (betaR + betaM);
          vec3 Lin = pow(sunE * bt * (1.0 - Fex), vec3(1.5));
          Lin *= mix(vec3(1.0), pow(sunE * bt * Fex, vec3(0.5)), clamp(pow(1.0 - sd.y, 5.0), 0.0, 1.0));
          vec3 tex = (Lin + vec3(0.1) * Fex) * 0.04 + vec3(0.0, 0.0003, 0.00075);
          return pow(tex, vec3(sPow));
        }
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          float up = clamp(h, 0.0, 1.0);
          float hi = smoothstep(2500.0, 16000.0, alt);
          float space = smoothstep(7000.0, 22000.0, alt);
          // True horizon dip angle from altitude over Earth (R = 6371 km)
          float dip = -sqrt(2.0 * max(alt, 0.0) / 6371000.0);
          float hLimb = h - dip;
          float dayK = smoothstep(-0.14, 0.14, sunDir.y);
          float twiK = smoothstep(-0.18, 0.0, sunDir.y) * (1.0 - smoothstep(0.04, 0.22, sunDir.y));
          float coverUp = cover * weatherHere;

          // --- Ground-level sky (skipped in stratosphere where hi >= 0.999) ---
          float ms = max(dot(d, sunDir), 0.0);
          float sideways = pow(max(dot(normalize(vec3(d.x, 0.0, d.z) + vec3(1e-6, 0.0, 0.0)), normalize(vec3(sunDir.x, 0.0, sunDir.z) + vec3(1e-6, 0.0, 0.0))), 0.0), 3.0);
          vec3 lowCol = vec3(0.0);
          if (hi < 0.999) {
            lowCol = mix(hor, zen, pow(up, 0.5));
            lowCol += sunCol * sideways * exp(-up * 7.0) * 0.45 * sunVis * (1.0 - coverUp * 0.7);
            if (scatter > 0.001 && sunDir.y > -0.15) {
              vec3 ps = preetham(vec3(d.x, max(d.y, 0.0), d.z), sunDir) * scatterGain;
              float k = scatter * smoothstep(-0.15, 0.03, sunDir.y) * (1.0 - coverUp * 0.75) * (1.0 - dark * weatherHere);
              lowCol = mix(lowCol, ps, k);
            }
            lowCol = mix(lowCol, gnd, (1.0 - smoothstep(-0.2, 0.0, h)));
          }

          // --- Stratospheric / edge-of-space sky (skipped at ground level) ---
          vec3 stratCol = vec3(0.0);
          if (hi > 0.001) {
            vec3 spaceZen = mix(vec3(0.001, 0.002, 0.007), mix(vec3(0.008, 0.022, 0.075), vec3(0.002, 0.006, 0.022), space), dayK);
            vec3 limbDay = vec3(0.32, 0.64, 1.0) * (0.95 + 0.35 * sideways * twiK);
            vec3 limbTwi = vec3(0.95, 0.42, 0.22) * sideways + vec3(0.18, 0.32, 0.65) * (1.0 - sideways);
            vec3 limbNight = vec3(0.015, 0.035, 0.09);
            vec3 limbCol = mix(limbNight, mix(limbTwi, limbDay, smoothstep(-0.02, 0.16, sunDir.y)), smoothstep(-0.16, 0.02, sunDir.y));
            float upperAir = max(hLimb, 0.0);
            float limbBroad = exp(-upperAir * mix(9.0, 17.0, space));
            float limbThin = exp(-upperAir * mix(28.0, 58.0, space));
            stratCol = spaceZen + limbCol * (limbBroad * 0.52 + limbThin * 0.85);
            vec3 belowLimb = mix(vec3(0.01, 0.018, 0.04), mix(vec3(0.16, 0.34, 0.58), vec3(0.26, 0.44, 0.68), dayK), smoothstep(-0.14, 0.1, sunDir.y));
            stratCol = mix(belowLimb, stratCol, smoothstep(-0.025, 0.008, hLimb));
          }

          vec3 col = mix(lowCol, stratCol, hi);

          // --- Sun: crisp, smaller and whiter in thin upper air, no overhead haze ---
          float clearUp = 1.0 - coverUp * 0.85;
          vec3 hiSunCol = mix(sunCol, vec3(1.0, 0.99, 0.96), hi * 0.88 * smoothstep(-0.02, 0.12, sunDir.y));
          float haloAmt = 1.0 - hi * 0.9;
          col += hiSunCol * (pow(ms, 8.0) * 0.28 * haloAmt + pow(ms, mix(90.0, 320.0, hi)) * mix(0.7, 0.35, hi)) * sunVis * clearUp;
          float discLo = smoothstep(0.99955, 0.9997, ms);
          float discHi = smoothstep(0.99972, 0.99982, ms);
          col += hiSunCol * mix(discLo, discHi, hi) * mix(18.0, 26.0, hi) * sunVis * (1.0 - coverUp) * smoothstep(-0.01, 0.01, hLimb);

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
            vec3 mwTex = textureGrad(mwMap, mwUv, mwDx, mwDy).rgb; // sharp 8K sampling (bright stars are points)
            vec3 mwLin = pow(max(mwTex, vec3(0.0)), vec3(2.2));
            float mwLum = dot(mwLin, vec3(0.2126, 0.7152, 0.0722));
            float mwShape = pow(max(mwLum - 0.011, 0.0), 1.3) / max(mwLum, 1e-5); // Claude: black point 0.004 -> 0.011 cuts the map grain
            vec3 mw = mwLin * mwShape;
            float mDot = max(dot(d, moonDir), 0.0);
            float moonGlare = moonVis * moonIllum * smoothstep(-0.02, 0.35, moonDir.y);
            float moonDim = (1.0 - moonGlare * mix(0.84, 0.68, space)) * (1.0 - moonGlare * 0.45 * pow(mDot, 5.0));
            col += mw * mix(0.2, 0.5, space) * mwVis * moonDim * extCol; // Claude: was 0.32-0.85, overwhelmed the sky
          }
          // rare, realistic meteors (about one every 1-3 min, short, thin, white-yellow)
          float metVis = stars * clearSky;
          if (metVis > 0.01 && skyMask > 0.001) {
            float P = 110.0;
            float cyc = floor(time / P);
            float t0 = 5.0 + hash3(vec3(cyc, 1.0, 9.0)) * 90.0;
            float ph = (time - cyc * P) - t0;
            float dur = 0.28 + hash3(vec3(cyc, 0.0, 8.0)) * 0.27;
            if (ph >= 0.0 && ph < dur && hash3(vec3(cyc, 0.0, 7.0)) < 0.85) {
              vec3 s0 = normalize(vec3(hash3(vec3(cyc, 0.0, 1.0)) - 0.5, 0.35 + hash3(vec3(cyc, 0.0, 2.0)) * 0.65, hash3(vec3(cyc, 0.0, 3.0)) - 0.5));
              vec3 rnd = normalize(vec3(hash3(vec3(cyc, 0.0, 4.0)) - 0.5, -0.4, hash3(vec3(cyc, 0.0, 6.0)) - 0.5));
              vec3 dirT = normalize(rnd - s0 * dot(rnd, s0));
              vec3 nrm = normalize(cross(s0, dirT));
              float u = ph / dur;
              float headA = u * 0.22;
              float a = atan(dot(d, dirT), dot(d, s0));
              float tail = 0.055;
              float inSeg = step(headA - tail, a) * step(a, headA) * step(0.0, dot(d, s0));
              float along = clamp((a - (headA - tail)) / tail, 0.0, 1.0);
              float off2 = abs(dot(d, nrm));
              float streak = inSeg * along * along * (1.0 - smoothstep(0.00015, 0.00075, off2));
              col += vec3(1.0, 0.97, 0.88) * streak * sin(u * 3.14159) * 4.5 * metVis * extCol;
            }
          }
          // Round 23: real moon with phases; drawn only when above the horizon (so the env map never bakes a set moon)
          float moonUpSky = moonVis * skyMask * smoothstep(-0.025, 0.025, moonDir.y + sqrt(max(alt, 0.0) * 2.0 / 6371000.0));
          if (moonUpSky > 0.002) {
            float mm = dot(d, moonDir);
            float thru = 1.0 - smoothstep(0.55, 1.0, coverUp);
            if (mm > 0.9994) {
              vec3 mOff = (d - moonDir * mm) / 0.0238;
              float r2 = dot(mOff, mOff);
              float aaR = max(fwidth(r2), 0.02);
              float disk = 1.0 - smoothstep(1.0 - aaR * 1.5, 1.0 + aaR * 0.5, r2);
              if (disk > 0.001) {
                vec3 nMoon = normalize(mOff - moonDir * sqrt(max(0.0, 1.0 - r2)));
                vec3 mUp = vec3(0.0, 0.581035, 0.813878); // ecliptic pole: maria keep their place on the disc
                vec3 mRight = cross(mUp, moonDir);
                vec3 mp = vec3(dot(mOff, mRight) * 9.0, dot(mOff, mUp) * 9.0, 1.7);
                float mare = smoothstep(0.45, 0.72, fbm3(mp * 0.9 + 7.0));
                vec3 mc = vec3(1.0, 0.97, 0.91) * (1.0 - mare * 0.32) * (0.9 + 0.2 * fbm3(mp * 3.0));
                float ndl = dot(nMoon, sunDir);
                float mLit = smoothstep(-0.03, 0.12, ndl) * (0.68 + 0.32 * max(ndl, 0.0));
                vec3 earthshine = vec3(0.68, 0.80, 1.0) * 0.015 * (1.0 - 0.55 * moonIllum);
                vec3 phaseCol = mix(earthshine, vec3(1.0), mLit);
                float moonGain = mix(1.25, 2.5, pow(moonIllum, 0.7));
                vec3 moonSurf = mc * phaseCol * moonGain * mix(vec3(1.0), extCol, 0.55);
                vec3 baseCol = col * (1.0 - stars * 0.94 * thru);
                col = mix(col, baseCol + moonSurf * thru, disk * moonUpSky);
              }
            }
            float haloK = moonUpSky * (0.03 + 0.97 * moonIllum);
            col += vec3(0.55, 0.65, 0.95) * (pow(max(mm, 0.0), 900.0) * 0.28 + pow(max(mm, 0.0), 40.0) * 0.05) * haloK * (0.35 + 0.65 * thru);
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
            cc += vec3(0.25, 0.3, 0.45) * moonVis * moonIllum * pow(max(dot(d, moonDir), 0.0), 6.0) * (1.0 - thick) * 0.5;
            float fade = smoothstep(-0.05, 0.16, h) * (1.0 - smoothstep(1800.0, 2500.0, alt));
            col = mix(col, cc, c * fade * sheet);
          }

          // Rainbow (below clouds only)
          if (rainbow > 0.002 && h > -0.03 && weatherHere > 0.05) {
            float ang = degrees(acos(clamp(dot(d, -sunDir), -1.0, 1.0)));
            float x1 = (ang - 40.4) / 2.0;
            float x2 = (53.6 - ang) / 3.2;
            float hue1 = (1.0 - clamp(x1, 0.0, 1.0)) * 0.76;
            float hue2 = (1.0 - clamp(x2, 0.0, 1.0)) * 0.76;
            vec3 c1 = clamp(vec3(abs(hue1 * 6.0 - 3.0) - 1.0, 2.0 - abs(hue1 * 6.0 - 2.0), 2.0 - abs(hue1 * 6.0 - 4.0)), 0.0, 1.0);
            vec3 c2 = clamp(vec3(abs(hue2 * 6.0 - 3.0) - 1.0, 2.0 - abs(hue2 * 6.0 - 2.0), 2.0 - abs(hue2 * 6.0 - 4.0)), 0.0, 1.0);
            float e1 = smoothstep(-0.1, 0.2, x1) * smoothstep(1.1, 0.8, x1);
            float e2 = smoothstep(-0.1, 0.25, x2) * smoothstep(1.1, 0.75, x2);
            float patchy = 0.55 + 0.45 * smoothstep(0.3, 0.7, fbm2(d.xz * 3.0 + vec2(time * 0.01, 0.0)));
            float foot = 1.0 - smoothstep(0.25, 0.7, h) * 0.45;
            vec3 bright = hor * 0.35 + vec3(0.08);
            col += (c1 * e1 * 0.45 + c2 * e2 * 0.13) * bright * 2.0 * rainbow * weatherHere * patchy * foot * smoothstep(-0.03, 0.03, h);
            col += hor * 0.05 * rainbow * weatherHere * (1.0 - smoothstep(37.0, 40.5, ang)) * smoothstep(-0.03, 0.05, h);
          }
          col += vec3(0.5, 0.55, 0.75) * flash * 0.15 * weatherHere;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    skyMat.userData.noClip = true;

    // ---------- Wind in plants ----------
    function sway(material, { flutter = 0, stiff = 1 } = {}) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = U.time;
        shader.uniforms.uWind = U.wind;
        shader.uniforms.uGust = U.gust;
        shader.uniforms.uWindDir = U.windDir;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>
            uniform float uTime, uWind, uGust; uniform vec2 uWindDir;`)
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            {
              vec3 ip = vec3(0.0);
              #ifdef USE_INSTANCING
                ip = instanceMatrix[3].xyz;
              #endif
              float ph = dot(ip.xz, vec2(0.071, 0.053));
              float hgt = max(transformed.y, 0.0);
              float bend = hgt * hgt * 0.0105 / ${stiff.toFixed(2)};
              float gustHere = uGust * (0.6 + 0.4 * sin(ph * 2.0 + uTime * 0.7 - dot(ip.xz, uWindDir) * 0.02));
              float sway = sin(uTime * (1.3 + uWind * 1.4) + ph) * (0.25 + uWind * 0.55)
                         + sin(uTime * 2.9 + ph * 1.7) * 0.12 * (0.3 + uWind);
              float lean = uWind * uWind * 1.1 + gustHere * (0.6 + uWind * 1.4);
              vec2 off = uWindDir * (lean + sway * (0.4 + uWind)) * bend;
              off += vec2(-uWindDir.y, uWindDir.x) * sin(uTime * 1.1 + ph * 3.0) * 0.18 * uWind * bend;
              ${flutter ? `off += vec2(sin(uTime * 11.0 + position.x * 3.1 + ph), cos(uTime * 9.0 + position.z * 2.7 + ph)) * ${flutter.toFixed(3)} * (0.2 + uWind * 1.3) * min(hgt, 3.0);` : ""}
              transformed.xz += off;
              transformed.y -= length(off) * length(off) * 0.04;
            }`);
      };
      material.customProgramCacheKey = () => `sway${flutter}${stiff}`;
      return material;
    }

    // ---------- Mist in the valley ----------
    function makeMist({ center, radius, heights }) {
      const u = { time: U.time, col: { value: new THREE.Color() }, amount: { value: 0 }, wind: U.windDir, center: { value: new THREE.Vector2(center.x, center.y) }, radius: { value: radius } };
      const group = new THREE.Group();
      heights.forEach((y, i) => {
        const m = new THREE.ShaderMaterial({
          uniforms: { ...u, layer: { value: i } },
          transparent: true,
          depthWrite: false,
          fog: false,
          vertexShader: `
            varying vec3 vW;
            void main() {
              vec4 w = modelMatrix * vec4(position, 1.0);
              vW = w.xyz;
              gl_Position = projectionMatrix * viewMatrix * w;
            }`,
          fragmentShader: `
            uniform float time, amount, radius, layer;
            uniform vec3 col;
            uniform vec2 wind, center;
            varying vec3 vW;
            ${NOISE}
            void main() {
              vec2 p = vW.xz * 0.0045 + wind * time * 0.0016 + layer * 3.1;
              float n = fbm2(p) * 0.75 + fbm2(p * 3.3 - time * 0.003) * 0.25;
              float m = smoothstep(0.44, 0.82, n);
              float r = length(vW.xz - center) / radius;
              float a = m * (1.0 - smoothstep(0.55, 1.0, r)) * amount * (0.34 - layer * 0.06);
              a *= smoothstep(20.0, 120.0, distance(cameraPosition, vW));
              gl_FragColor = vec4(col * (0.9 + 0.25 * n), a);
              #include <colorspace_fragment>
            }`,
        });
        m.userData.noClip = true;
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), m);
        sheet.rotation.x = -Math.PI / 2;
        sheet.position.set(center.x, y, center.y);
        sheet.renderOrder = 3;
        sheet.frustumCulled = false;
        group.add(sheet);
      });
      return { group, u };
    }

    // ---------- Birds ----------
    function makeBirds({ count = 28, center }) {
      const wing = new THREE.BufferGeometry();
      wing.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
        0, 0, 0.16, -0.55, 0.02, -0.05, 0, 0, -0.12,
        0, 0, 0.16, 0, 0, -0.12, 0.55, 0.02, -0.05,
      ]), 3));
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", wing.attributes.position);
      const seeds = new Float32Array(count * 4);
      const r = rng(23);
      for (let i = 0; i < seeds.length; i++) seeds[i] = r();
      g.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 4));
      g.instanceCount = count;
      const u = { time: U.time, amount: { value: 0 }, center: { value: center.clone() }, col: { value: new THREE.Color(0x1a1c20) } };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.DoubleSide,
        vertexShader: `
          attribute vec4 seed;
          uniform float time, amount;
          uniform vec3 center;
          void main() {
            float t = time;
            float A = t * 0.045;
            vec3 c = center + vec3(cos(A) * 75.0, sin(t * 0.07) * 6.0, sin(A) * 75.0);
            vec3 o = (seed.xyz - 0.5) * vec3(30.0, 8.0, 30.0);
            o += vec3(sin(t * 0.4 + seed.w * 20.0), sin(t * 0.6 + seed.x * 10.0) * 0.5, cos(t * 0.35 + seed.y * 20.0)) * 4.0;
            vec3 fwd = normalize(vec3(-sin(A), 0.0, cos(A)) + vec3(cos(t * 0.4 + seed.w * 20.0), 0.0, -sin(t * 0.35 + seed.y * 20.0)) * 0.08);
            vec3 up = vec3(0.0, 1.0, 0.0);
            vec3 right = normalize(cross(fwd, up));
            float beat = t * (7.0 + seed.w * 3.0) + seed.x * 30.0;
            float glide = smoothstep(-0.2, 0.6, sin(t * 0.5 + seed.z * 12.0));
            float flap = sin(beat) * (1.0 - glide * 0.85);
            vec3 lp = position;
            lp.y += abs(lp.x) * flap * 0.9;
            float s = (0.8 + seed.y * 0.6) * 1.6;
            vec3 world = c + o + (right * lp.x + up * lp.y + fwd * lp.z) * s;
            float on = step(seed.z, amount);
            gl_Position = on > 0.5 ? projectionMatrix * viewMatrix * vec4(world, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 col;
          void main() {
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      });
      m.userData.noClip = true;
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      return { mesh, u };
    }

    // ---------- Butterflies ----------
    function makeButterflies(homes) {
      const n = homes.length / 3;
      const wing = new THREE.BufferGeometry();
      const P = [], UV = [];
      for (const sd of [-1, 1]) {
        const q = [[0, -0.7], [1, -0.7], [1, 0.75], [0, 0.75]];
        for (const k of [0, 1, 2, 0, 2, 3]) { P.push(sd * q[k][0], 0, q[k][1]); UV.push(q[k][0], q[k][1]); }
      }
      wing.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3));
      wing.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(UV), 2));
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", wing.attributes.position);
      g.setAttribute("uv", wing.attributes.uv);
      const r = rng(57);
      const seeds = new Float32Array(n * 4);
      for (let i = 0; i < seeds.length; i++) seeds[i] = r();
      const COLS = [[1.0, 0.55, 0.1], [1.0, 0.9, 0.35], [0.35, 0.6, 1.0], [0.97, 0.97, 0.92], [1.0, 0.45, 0.6], [0.6, 0.95, 0.5]];
      const cols = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) cols.set(COLS[Math.floor(r() * COLS.length)], i * 3);
      g.setAttribute("home", new THREE.InstancedBufferAttribute(homes, 3));
      g.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 4));
      g.setAttribute("bcol", new THREE.InstancedBufferAttribute(cols, 3));
      g.instanceCount = n;
      const u = { time: U.time, amount: { value: 0 }, sky: U.skyLight, wind: U.wind, windDir: U.windDir };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.DoubleSide,
        vertexShader: `
          attribute vec3 home;
          attribute vec4 seed;
          attribute vec3 bcol;
          uniform float time, amount, wind;
          uniform vec2 windDir;
          varying vec2 vUv;
          varying vec3 vC;
          varying float vSpot;
          vec3 path(float t, vec4 s) {
            return vec3(sin(t * 0.37 + s.x * 30.0) * 2.4 + sin(t * 1.3 + s.y * 9.0) * 0.6,
                        0.55 + s.w * 1.2 + sin(t * 0.9 + s.z * 20.0) * 0.35 + abs(sin(t * 2.1 + s.x * 7.0)) * 0.25,
                        cos(t * 0.29 + s.y * 30.0) * 2.4 + cos(t * 1.1 + s.w * 9.0) * 0.6);
          }
          void main() {
            float t = time * (0.8 + seed.y * 0.4);
            vec3 p = home + path(t, seed);
            p.xz += windDir * wind * 1.5 * sin(time * 0.6 + seed.x * 10.0);
            vec3 fwd = path(t + 0.05, seed) - path(t, seed);
            fwd.y *= 0.3;
            fwd = normalize(fwd + vec3(1e-4, 0.0, 0.0));
            vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
            vec3 up = cross(right, fwd);
            float glide = smoothstep(0.55, 0.9, sin(time * 0.7 + seed.z * 17.0));
            float flap = mix(sin(time * (16.0 + seed.w * 6.0) + seed.x * 40.0), 0.25, glide);
            float ang = flap * 1.15;
            vec3 lp = position;
            float side = sign(lp.x);
            float span = abs(lp.x);
            vec3 wl = vec3(side * span * cos(ang), span * sin(ang), lp.z);
            float sz = 0.09 + seed.z * 0.05;
            vec3 world = p + (right * wl.x + up * wl.y + fwd * wl.z) * sz;
            vUv = uv;
            vC = bcol;
            vSpot = seed.x;
            float on = step(seed.z * 0.98 + 0.01, amount);
            gl_Position = on > 0.5 ? projectionMatrix * viewMatrix * vec4(world, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 sky;
          varying vec2 vUv;
          varying vec3 vC;
          varying float vSpot;
          void main() {
            vec2 a = (vUv - vec2(0.42, 0.28)) / vec2(0.6, 0.42);
            vec2 b = (vUv - vec2(0.3, -0.32)) / vec2(0.42, 0.36);
            float fa = dot(a, a);
            float fb = dot(b, b);
            float inside = min(fa, fb);
            if (inside > 1.0) discard;
            vec3 c = vC;
            c *= mix(1.0, 0.12, smoothstep(0.62, 0.86, inside));
            c *= 1.0 - 0.5 * smoothstep(0.035, 0.0, abs(vUv.y - vUv.x * 0.35 - 0.05)) * step(fa, 1.0);
            vec2 sp = vUv - vec2(0.78, 0.5);
            c = mix(c, vec3(0.95), smoothstep(0.012, 0.004, dot(sp, sp)) * step(0.4, vSpot));
            c *= mix(0.15, 1.0, smoothstep(0.02, 0.07, vUv.x));
            gl_FragColor = vec4(c * (0.35 + sky * 0.95), 1.0);
            #include <colorspace_fragment>
          }`,
      });
      m.userData.noClip = true;
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      return { mesh, u };
    }

    // ---------- Eaves ----------
    function makeEaves(edges, below) {
      const P = [], A = [], idx = [];
      for (const [x0, z0, x1, z1, top] of edges) {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const n = Math.max(1, Math.ceil(len / 0.5));
        const base = P.length / 3;
        for (let i = 0; i <= n; i++) {
          const f = i / n;
          const x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
          const bot = Math.min(top - 0.3, below(x, z, top));
          P.push(x, top, z, x, bot, z);
          A.push(f * len + x0 * 3.1 + z0 * 1.7, 0, f * len + x0 * 3.1 + z0 * 1.7, top - bot);
          if (i < n) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3));
      g.setAttribute("eave", new THREE.BufferAttribute(new Float32Array(A), 2));
      g.setIndex(idx);
      const u = { time: U.time, amount: { value: 0 }, col: { value: new THREE.Color(0xaabbcc) }, wind: U.wind, windDir: U.windDir };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
          attribute vec2 eave;
          uniform float wind;
          uniform vec2 windDir;
          varying vec2 vE;
          void main() {
            vec3 p = position;
            p.xz += windDir * wind * eave.y * 0.22;
            vE = eave;
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: `
          uniform float time, amount;
          uniform vec3 col;
          varying vec2 vE;
          float eh(float n) { return fract(sin(n * 91.7) * 43758.5453); }
          void main() {
            float colW = 0.11;
            float c = floor(vE.x / colW);
            float within = abs(fract(vE.x / colW) - 0.5) * 2.0;
            float r = eh(c);
            if (r > amount * 0.7) discard;
            float fall = time * (6.0 + r * 3.0) - vE.y + r * 20.0;
            float y = fract(fall * (0.55 + eh(c + 3.1) * 0.4));
            float streak = smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.25, 0.42, y));
            float thin = 1.0 - smoothstep(0.08, 0.3, within);
            float a = thin * mix(0.55, streak, smoothstep(0.0, 0.6, vE.y)) * 0.42 * amount;
            if (a < 0.004) discard;
            gl_FragColor = vec4(col, a);
            #include <colorspace_fragment>
          }`,
      });
      m.userData.noClip = true;
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      return { mesh, u };
    }

    // ---------- Puddles ----------
    function puddles(material, { scale = 0.33, key = "puddles" } = {}) {
      const before = material.onBeforeCompile;
      const prevKey = material.customProgramCacheKey;
      material.onBeforeCompile = (shader, r) => {
        before?.call(material, shader, r);
        shader.uniforms.pTime = U.time;
        shader.uniforms.pWet = U.wet;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>\nvarying vec3 vPW;`)
          .replace("#include <project_vertex>", `#include <project_vertex>\nvPW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>
            uniform float pTime, pWet;
            varying vec3 vPW;
            float pH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float pN(vec2 p) {
              vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
              return mix(mix(pH(i), pH(i + vec2(1.0, 0.0)), f.x), mix(pH(i + vec2(0.0, 1.0)), pH(i + vec2(1.0, 1.0)), f.x), f.y);
            }
            float puddleMask() {
              vec2 q = vPW.xz * ${scale.toFixed(3)};
              float n = pN(q) * 0.65 + pN(q * 2.7 + 7.0) * 0.35;
              float lvl = 0.66 - pWet * 0.14;
              return smoothstep(lvl, lvl + 0.04, n) * smoothstep(0.05, 0.45, pWet);
            }
            vec2 ripple() {
              vec2 acc = vec2(0.0);
              for (int k = 0; k < 2; k++) {
                vec2 q = vPW.xz * 2.2 + float(k) * 0.37;
                vec2 c = floor(q);
                for (int j = 0; j < 4; j++) {
                  vec2 cc = c + vec2(float(j % 2), float(j / 2)) - 0.5;
                  vec2 ctr = cc + vec2(pH(cc), pH(cc + 3.7));
                  float age = fract(pTime * (0.9 + pH(cc + 9.1) * 0.6) + pH(cc + 1.3));
                  vec2 d = q - ctr;
                  float len = length(d);
                  float ring = sin((len - age * 0.75) * 40.0) * smoothstep(0.12, 0.0, abs(len - age * 0.75)) * (1.0 - age);
                  acc += d / max(len, 1e-3) * ring;
                }
              }
              return acc;
            }`)
          .replace("#include <map_fragment>", `#include <map_fragment>\nfloat pMask = puddleMask();\ndiffuseColor.rgb *= mix(1.0, 0.42, pMask);`)
          .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.025, pMask);`)
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
            if (pMask > 0.01) {
              vec2 rp = ripple() * pWet * 0.18 * pMask;
              normal = normalize(normal + (viewMatrix * vec4(rp.x, 0.0, rp.y, 0.0)).xyz);
            }`);
      };
      material.customProgramCacheKey = () => key + (prevKey ? prevKey.call(material) : "");
    }

    // ---------- Rain on glass ----------
    function rainOnGlass(material) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = U.time;
        shader.uniforms.uWet = U.wet;
        shader.uniforms.uSkyLight = U.skyLight;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>\nvarying vec3 vRW;\nvarying vec3 vRN;`)
          .replace("#include <project_vertex>", `#include <project_vertex>\nvRW = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvRN = normalize(mat3(modelMatrix) * objectNormal);`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>
            uniform float uTime, uWet;
            uniform vec3 uSkyLight;
            varying vec3 vRW;
            varying vec3 vRN;
            float rh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
            float dropLayer(vec2 p, float t, float run) {
              vec2 id = floor(p);
              float h = rh(id);
              vec2 f = fract(p) - 0.5;
              vec2 off = (vec2(rh(id + 1.3), rh(id + 7.1)) - 0.5) * 0.55;
              float life = fract(t * (0.25 + h * 0.35) + h * 7.0);
              float r = 0.1 + h * 0.14;
              vec2 q = (f - off) * vec2(1.0, mix(1.0, 0.5, run));
              float d = length(q);
              float body = 1.0 - smoothstep(r * 0.75, r, d);
              float lens = clamp(0.5 - q.y / r, 0.0, 1.0);
              float glint = 1.0 - smoothstep(0.0, r * 0.22, length(q - vec2(-r * 0.3, r * 0.35)));
              return body * (0.25 + lens * 0.55 + glint * 0.8) * (1.0 - life * life) * step(0.3, h);
            }`)
          .replace("#include <dithering_fragment>", `#include <dithering_fragment>
            if (uWet > 0.01) {
              float flatK = smoothstep(0.25, 0.6, abs(vRN.y));
              vec2 side = vec2(vRW.x * vRN.z - vRW.z * vRN.x, vRW.y);
              float dr;
              if (flatK > 0.5) {
                vec2 p = vRW.xz * 9.0;
                dr = dropLayer(p, uTime, 0.0) + dropLayer(p * 1.9 + 3.7, uTime * 1.3, 0.0) * 0.7;
              } else {
                vec2 p = vec2(side.x * 8.0, side.y * 6.0);
                float col = floor(p.x);
                p.y += uTime * (0.8 + rh(vec2(col, 2.0)) * 1.6);
                dr = dropLayer(p, uTime * 0.6, 1.0) + dropLayer(vec2(side.x, side.y) * 13.0 + 1.3, uTime, 0.0) * 0.6;
              }
              dr *= uWet;
              gl_FragColor.rgb += uSkyLight * dr * 0.9;
              gl_FragColor.a = max(gl_FragColor.a, min(0.7, dr * 0.55));
            }`);
      };
      material.customProgramCacheKey = () => "rainOnGlass";
      return material;
    }

    // ---------- Rain ----------
    function makeRain({ count = 36000, roofs = "" } = {}) {
      const quad = new THREE.PlaneGeometry(1, 1);
      quad.translate(0.5, 0.5, 0);
      const g = new THREE.InstancedBufferGeometry();
      g.index = quad.index;
      g.setAttribute("position", quad.attributes.position);
      g.setAttribute("uv", quad.attributes.uv);
      const seeds = new Float32Array(count * 4);
      const r = rng(5);
      for (let i = 0; i < seeds.length; i++) seeds[i] = r();
      g.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 4));
      g.instanceCount = count;
      const u = {
        time: U.time,
        flash: U.flash,
        cam: { value: new THREE.Vector3() },
        wind: { value: new THREE.Vector2() },
        amount: { value: 0 },
        col: { value: new THREE.Color(0.5, 0.55, 0.6) },
        box: { value: new THREE.Vector3(44, 28, 44) },
      };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
        vertexShader: `
          attribute vec4 seed;
          uniform float time, amount;
          uniform vec3 cam, box;
          uniform vec2 wind;
          varying float vA;
          varying vec2 vUv;
          bool dry(vec3 p) { ${roofs} return false; }
          void main() {
            vUv = uv;
            float speed = 8.0 + seed.w * 4.0;
            vec3 vel = vec3(wind.x, -speed, wind.y);
            vec3 p = seed.xyz * box + vel * time;
            vec3 rel = mod(p - cam + box * 0.5, box) - box * 0.5;
            vec3 wp = cam + rel;
            float on = step(fract(seed.w * 7.31 + seed.x * 3.7), amount);
            if (dry(wp)) on = 0.0;
            vec3 dir = normalize(vel);
            float len = 0.3 + speed * 0.05;
            vec3 view = normalize(wp - cameraPosition);
            vec3 side = normalize(cross(dir, view)) * 0.011;
            vec3 pos = wp + dir * (uv.y - 0.5) * len + side * (uv.x - 0.5) * 2.0;
            float d = length(rel);
            vA = on * (1.0 - smoothstep(6.0, 22.0, d)) * smoothstep(0.25, 1.0, d);
            gl_Position = vA > 0.001 ? projectionMatrix * viewMatrix * vec4(pos, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 col;
          uniform float flash;
          varying float vA;
          varying vec2 vUv;
          void main() {
            float a = vA * (1.0 - abs(vUv.x - 0.5) * 2.0) * smoothstep(0.0, 0.35, vUv.y) * 0.36;
            gl_FragColor = vec4(col + vec3(0.8, 0.85, 1.0) * flash * 1.2, a);
          }`,
      });
      m.userData.noClip = true;
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      return { mesh, u };
    }

    // ---------- Debris ----------
    function makeDebris({ count = 700, roofs = "" } = {}) {
      const tri = new THREE.BufferGeometry();
      tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.05, 0, 0, 0.05, 0, 0, 0, 0.09, 0.01]), 3));
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", tri.attributes.position);
      const seeds = new Float32Array(count * 4);
      const r = rng(9);
      for (let i = 0; i < seeds.length; i++) seeds[i] = r();
      g.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 4));
      g.instanceCount = count;
      const u = { time: U.time, cam: { value: new THREE.Vector3() }, wind: { value: new THREE.Vector2() }, amount: { value: 0 }, light: { value: new THREE.Color() } };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.DoubleSide,
        vertexShader: `
          attribute vec4 seed;
          uniform float time, amount;
          uniform vec3 cam;
          uniform vec2 wind;
          varying vec3 vC;
          bool dry(vec3 p) { ${roofs} return false; }
          void main() {
            vec3 box = vec3(60.0, 14.0, 60.0);
            vec3 vel = vec3(wind.x * 2.2, -0.6 + sin(time * 1.3 + seed.w * 20.0) * 1.2, wind.y * 2.2);
            vec3 p = seed.xyz * box + vel * time;
            vec3 rel = mod(p - cam + box * 0.5, box) - box * 0.5;
            rel.y += 2.0;
            vec3 wp = cam + rel;
            float a = time * (3.0 + seed.w * 6.0) + seed.x * 30.0;
            mat3 spin = mat3(cos(a), sin(a), 0.0, -sin(a), cos(a), 0.0, 0.0, 0.0, 1.0) * mat3(1.0, 0.0, 0.0, 0.0, cos(a * 0.7), sin(a * 0.7), 0.0, -sin(a * 0.7), cos(a * 0.7));
            float on = step(seed.z, amount) * (dry(wp) ? 0.0 : 1.0) * (1.0 - smoothstep(15.0, 30.0, length(rel)));
            vC = mix(vec3(0.32, 0.38, 0.16), vec3(0.55, 0.42, 0.2), seed.y);
            gl_Position = on > 0.01 ? projectionMatrix * viewMatrix * vec4(wp + spin * position * (0.5 + seed.w * 0.6), 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 light;
          varying vec3 vC;
          void main() {
            gl_FragColor = vec4(vC * light, 1.0);
            #include <colorspace_fragment>
          }`,
      });
      m.userData.noClip = true;
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      return { mesh, u };
    }

    // ---------- Lightning ----------
    const boltMat = new THREE.MeshBasicMaterial({ color: 0xe8eeff, toneMapped: false, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    boltMat.userData.noClip = true;
    function boltGeometry(top, bottom, eye, r) {
      const verts = [];
      const ribbon = (pts, w) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const dir = b.clone().sub(a).normalize();
          const view = a.clone().sub(eye).normalize();
          const side = dir.clone().cross(view).normalize().multiplyScalar(w * (1 - (i / pts.length) * 0.5));
          const a0 = a.clone().sub(side), a1 = a.clone().add(side), b0 = b.clone().sub(side), b1 = b.clone().add(side);
          verts.push(...a0.toArray(), ...a1.toArray(), ...b1.toArray(), ...a0.toArray(), ...b1.toArray(), ...b0.toArray());
        }
      };
      const path = (from, to, n, jag) => {
        const pts = [from.clone()];
        const off = new THREE.Vector3();
        for (let i = 1; i < n; i++) {
          const k = i / n;
          off.x += (r() - 0.5) * jag; off.z += (r() - 0.5) * jag; off.multiplyScalar(0.9);
          pts.push(from.clone().lerp(to, k + (r() - 0.5) * 0.02).add(off));
        }
        pts.push(to.clone());
        return pts;
      };
      const main = path(top, bottom, 34, (top.y - bottom.y) * 0.09);
      ribbon(main, 2.4);
      const forks = 3 + Math.floor(r() * 4);
      for (let f = 0; f < forks; f++) {
        const i = 3 + Math.floor(r() * (main.length * 0.6));
        const from = main[i];
        const drop = (top.y - bottom.y) * (0.12 + r() * 0.3);
        const to = from.clone().add(new THREE.Vector3((r() - 0.5) * drop * 1.2, -drop, (r() - 0.5) * drop * 1.2));
        ribbon(path(from, to, 12, drop * 0.25), 1.1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      return g;
    }
    const PULSES = [
      [[0, 0.06, 1], [0.1, 0.16, 0.7], [0.24, 0.34, 1]],
      [[0, 0.09, 1], [0.15, 0.2, 0.5]],
      [[0, 0.05, 0.8], [0.09, 0.13, 1], [0.2, 0.26, 0.6], [0.34, 0.45, 0.9]],
    ];
    function makeLightning(scene, groundAt, eyeFn, onStrike) {
      const r = rng(1234);
      const bolt = new THREE.Mesh(new THREE.BufferGeometry(), boltMat);
      bolt.frustumCulled = false; bolt.visible = false;
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x9fb0ff, toneMapped: false, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.material.userData.noClip = true; halo.visible = false;
      const light = new THREE.DirectionalLight(0xc8d4ff, 0);
      scene.add(bolt, halo, light, light.target);
      let next = 3, strikeAt = -1, pulses = PULSES[0], strength = 1;
      function strike(t, near = false, toward = null) {
        const eye = eyeFn();
        const ang = toward ?? r() * Math.PI * 2;
        const dist = near ? 250 + r() * 300 : 500 + r() * 2600;
        const gx = eye.x + Math.cos(ang) * dist, gz = eye.z + Math.sin(ang) * dist;
        const gy = groundAt(gx, gz);
        const bottom = new THREE.Vector3(gx, gy, gz);
        const top = new THREE.Vector3(gx + (r() - 0.5) * 300, Math.max(gy, 0) + 650 + r() * 300, gz + (r() - 0.5) * 300);
        bolt.geometry.dispose();
        bolt.geometry = boltGeometry(top, bottom, eye, r);
        halo.position.copy(top).lerp(bottom, 0.35);
        halo.scale.setScalar(900);
        halo.lookAt(eye);
        light.position.copy(top); light.target.position.copy(eye);
        strikeAt = t;
        pulses = PULSES[Math.floor(r() * PULSES.length)];
        strength = Math.min(1, 900 / dist + 0.25);
        onStrike?.(dist, strength);
      }
      return {
        strike,
        update(t, storm) {
          if (storm > 0.6 && t > next) { strike(t, r() < 0.2); next = t + 4 + r() * 11 / storm; }
          let f = 0;
          if (strikeAt >= 0) {
            const a = t - strikeAt;
            for (const [p0, p1, k] of pulses) if (a >= p0 && a < p1) f = k;
            const after = Math.max(0, a - pulses[pulses.length - 1][1]);
            if (a > pulses[pulses.length - 1][1] + 0.6) strikeAt = -1;
            f = Math.max(f, Math.exp(-after * 14) * 0.15 * (a > 0.05 ? 1 : 0));
          }
          const vis = f > 0.05;
          bolt.visible = vis; halo.visible = vis;
          boltMat.opacity = Math.min(1, f * 1.5);
          halo.material.opacity = f * 0.5;
          light.intensity = f * 9 * strength;
          U.flash.value = f * strength;
          return f * strength;
        },
      };
    }

    // ---------- The menu's Sky section and the keys ----------
    const timeSlider = document.getElementById("todSlider");
    const timeLabel = document.getElementById("todLabel");
    const weatherSeg = document.getElementById("weatherSeg");
    const fmt = (h) => {
      const hh = Math.floor(h) % 24;
      const mm = Math.floor((h - Math.floor(h)) * 60);
      return `${hh % 12 || 12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
    };
    // The day runs on its own (Steven 12-07: watch the sun rise with a coffee).
    // 1x = one game hour every 2 real minutes (sunrise ~4 min, whole day 48 min).
    const SPEEDS = [1, 4, 16, 0.25];
    const clock = {
      on: settings.todPlay !== false,
      speed: SPEEDS.includes(settings.todSpeed) ? settings.todSpeed : 1,
      dragging: false, saveIn: 5,
    };
    const playBtn = document.getElementById("todPlay"), speedBtn = document.getElementById("todSpeed");
    function syncClockUI() {
      if (playBtn) { playBtn.querySelector(".i-play").toggleAttribute("hidden", clock.on); playBtn.querySelector(".i-pause").toggleAttribute("hidden", !clock.on); }
      if (speedBtn) speedBtn.textContent = `${clock.speed === 0.25 ? "¼" : clock.speed}×`;
    }
    playBtn?.addEventListener("click", () => { clock.on = !clock.on; settings.todPlay = clock.on; saveSettings(); syncClockUI(); playBtn.blur(); });
    speedBtn?.addEventListener("click", () => { clock.speed = SPEEDS[(SPEEDS.indexOf(clock.speed) + 1) % SPEEDS.length]; settings.todSpeed = clock.speed; saveSettings(); syncClockUI(); speedBtn.blur(); });
    function tick(dt) {
      if (!clock.on || clock.dragging || !(dt > 0)) return;
      state.tod = (state.tod + dt * clock.speed / 120) % 24;
      if ((clock.saveIn -= dt) < 0) { clock.saveIn = 5; settings.tod = state.tod; saveSettings(); }
      syncUI();
    }
    function syncUI() {
      if (timeSlider && !clock.dragging) timeSlider.value = String(state.tod);
      if (timeSlider) timeSlider.style.setProperty("--p", `${(state.tod / 24) * 100}%`);
      if (timeLabel) timeLabel.textContent = fmt(state.tod);
      if (weatherSeg) for (const b of weatherSeg.querySelectorAll("button")) b.classList.toggle("is-on", b.dataset.w === state.weather);
    }
    function setTime(h, { say = false } = {}) {
      state.tod = ((h % 24) + 24) % 24;
      settings.tod = state.tod;
      saveSettings();
      syncUI();
      if (say) toast(fmt(state.tod), timeName(state.tod));
    }
    function setWeather(w, { say = false } = {}) {
      if (!WEATHERS[w]) return;
      state.weather = w;
      settings.weather = w;
      saveSettings();
      syncUI();
      if (say) toast(WEATHER_NAMES[w], "The weather is turning");
    }
    function timeName(h) {
      if (h < 4.5 || h >= 21.5) return "Night";
      if (h < 6.2) return "Before dawn";
      if (h < 8) return "Sunrise";
      if (h < 16) return "Day";
      if (h < 18.3) return "Golden hour";
      if (h < 19.3) return "Dusk";
      return "Evening";
    }
    timeSlider?.addEventListener("input", () => setTime(Number(timeSlider.value)));
    timeSlider?.addEventListener("pointerdown", () => { clock.dragging = true; });
    addEventListener("pointerup", () => { if (clock.dragging) { clock.dragging = false; timeSlider.blur(); } });
    syncClockUI();
    weatherSeg?.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setWeather(b.dataset.w); });
    syncUI();
    const ORDER = ["clear", "cloudy", "rain", "storm"];
    function onKey(code, shift) {
      if (code === "KeyT") setTime(Math.round(state.tod + (shift ? -1 : 1)), { say: true });
      if (false && code === "KeyY") setWeather(ORDER[(ORDER.indexOf(state.weather) + 1) % ORDER.length], { say: true });
    }
    addEventListener("keydown", (e) => {
      if (!running || menuOpen || viewerOpen || e.target.closest?.("input, select, textarea")) return;
      if (here === regions.lobby && (e.code === "KeyT" || e.code === "KeyY")) onKey(e.code, e.shiftKey);
    });

    return { jump: false, makeRain, makeDebris, makeLightning, makeMist, makeBirds, makeButterflies, makeEaves, puddles, rainOnGlass, U, state, now, WEATHERS, skyMat, skyU, sunAt, moonDir, moonState, setMoonDay, lookAt, sway, NOISE, setTime, setWeather, timeName, tick, clock };
  })();
