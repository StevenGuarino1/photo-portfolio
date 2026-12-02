  // ---------- The building's world: sky, time of day, weather, wind ----------
  // (2026-12-02, Steven: "adjustable weather and time of day... very good
  // and immersive... the night should feel alive, a bit of a trip.")
  //
  // One sky shader draws the gradient, sun, moon, stars, the Milky Way,
  // clouds, an aurora and lightning flashes. A small table of looks keyed
  // by the sun's height sets the colours and lights; the weather mixes
  // toward grey, dark and wet on top. Trees and grass sway from shared
  // wind uniforms (see sway()). Everything eases toward its target, so
  // changing the time or the weather is a slow, smooth change.

  const WX = (() => {
    const U = {
      time: { value: 0 },
      wind: { value: 0.15 },      // 0 calm, 1 a gale
      gust: { value: 0 },         // the gust passing now, 0..1
      windDir: { value: new THREE.Vector2(-0.85, 0.52).normalize() },
      flash: { value: 0 },        // lightning, 0..1
      wet: { value: 0 },
      night: { value: 0 },        // 0 day, 1 deep night
      glow: { value: 0 },         // how much the night garden glows
      you: { value: new THREE.Vector3() }, // where you are (glowing plants answer you)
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
      weather: WEATHERS[settings.weather] ? settings.weather : "clear",
    };
    // What the weather is doing right now (it eases toward the target).
    const now = { ...WEATHERS[state.weather] };

    // The look of the sky by the sun's height (sine of its elevation).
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
    function lookAt(e) {
      let i = 0;
      while (i < LOOKC.length - 2 && e > LOOKC[i + 1].e) i++;
      const a = LOOKC[i];
      const b = LOOKC[i + 1];
      const k = smooth(e, a.e, b.e);
      const out = {};
      for (const key of Object.keys(a)) out[key] = a[key].isColor ? a[key].clone().lerp(b[key], k) : lerp(a[key], b[key], k);
      return out;
    }

    // The sun goes up in the east (+x), over the south (-z) and down in the
    // west, straight over the valley. The moon hangs high in the north, so
    // from the hall you see it through the skylight.
    const sunDir = new THREE.Vector3();
    function sunAt(tod) {
      const th = ((tod - 6) / 12) * Math.PI;
      const tilt = 0.62;
      return sunDir.set(Math.cos(th), Math.sin(th) * Math.cos(tilt), -Math.sin(th) * Math.sin(tilt)).normalize();
    }
    const moonDir = new THREE.Vector3(-0.22, 0.86, 0.46).normalize();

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
      cover: { value: 0.1 },
      dark: { value: 0 },
      cloudOff: { value: new THREE.Vector2() },
      hue: { value: 0 },
      time: U.time,
      flash: U.flash,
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
          gl_Position = p.xyww; // always on the far plane
        }`,
      fragmentShader: `
        uniform vec3 sunDir, moonDir, zen, hor, gnd, sunCol;
        uniform float sunVis, moonVis, stars, aurora, cover, dark, time, flash, hue;
        uniform vec2 cloudOff;
        varying vec3 vDir;
        ${NOISE}
        vec3 hueShift(vec3 c, float a) {
          const vec3 k = vec3(0.57735);
          float ca = cos(a);
          return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
        }
        // Curtains of light: sheets stacked upward, each lit where it
        // crosses a slowly writhing line, streaked into vertical rays.
        vec3 auroraAt(vec3 d) {
          vec3 acc = vec3(0.0);
          if (d.y < 0.02) return acc;
          float t = time * 0.05;
          for (int i = 0; i < 30; i++) {
            float fi = float(i);
            float alt = 1.0 + fi * 0.04;
            vec2 p = d.xz * alt / d.y * 0.35;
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
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          float up = clamp(h, 0.0, 1.0);
          vec3 col = mix(hor, zen, pow(up, 0.5));
          // A brighter band toward the sun along the horizon (sunsets).
          float ms = max(dot(d, sunDir), 0.0);
          float sideways = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(sunDir.x, 0.0, sunDir.z))), 0.0), 3.0);
          col += sunCol * sideways * exp(-up * 7.0) * 0.45 * sunVis * (1.0 - cover * 0.7);
          col = mix(col, gnd, smoothstep(0.0, -0.2, h));
          // Sun: a glow, and the disc.
          float clear = 1.0 - cover * 0.85;
          col += sunCol * (pow(ms, 8.0) * 0.28 + pow(ms, 90.0) * 0.7) * sunVis * clear;
          col += sunCol * smoothstep(0.99955, 0.9997, ms) * 18.0 * sunVis * (1.0 - cover);

          // Night: stars (two layers), the Milky Way, the moon.
          float sky = smoothstep(-0.02, 0.12, h);
          if (stars > 0.002) {
            vec3 acc = vec3(0.0);
            for (int L = 0; L < 2; L++) {
              float sc = L == 0 ? 160.0 : 330.0;
              vec3 p = d * sc;
              vec3 c = floor(p);
              float r = hash3(c + float(L) * 17.0);
              vec3 off = vec3(hash3(c + 1.3), hash3(c + 2.7), hash3(c + 5.1)) - 0.5;
              float dd = length(fract(p) - 0.5 - off * 0.5);
              float tw = 0.65 + 0.35 * sin(time * (1.5 + r * 9.0) + r * 60.0);
              float s = step(L == 0 ? 0.993 : 0.985, r) * smoothstep(0.28, 0.0, dd) * tw;
              vec3 tint = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.86, 0.7), hash3(c + 9.0));
              acc += tint * s * (L == 0 ? 3.5 : 1.3) * (0.5 + pow(hash3(c + 4.0), 3.0) * 3.0);
            }
            vec3 mwN = normalize(vec3(0.42, 0.3, 0.86));
            float off = dot(d, mwN);
            float band = exp(-off * off / 0.022);
            float dust = fbm3(d * 7.0 + 3.0);
            float lanes = smoothstep(0.38, 0.62, fbm3(d * 13.0));
            vec3 mw = mix(vec3(0.45, 0.5, 0.8), vec3(0.95, 0.8, 0.65), dust) * band * (0.3 + 0.9 * dust) * (0.35 + 0.65 * lanes);
            // more faint stars in the band
            vec3 p3 = d * 620.0;
            float r3 = hash3(floor(p3));
            acc += vec3(0.8, 0.85, 1.0) * step(0.97, r3) * band * smoothstep(0.3, 0.0, length(fract(p3) - 0.5)) * 0.9;
            col += (acc + mw * 0.22) * stars * sky * (1.0 - cover * 0.95);
          }
          if (moonVis > 0.002) {
            float mm = dot(d, moonDir);
            float disk = smoothstep(0.99968, 0.99976, mm);
            vec3 mp = (d - moonDir * mm) * 380.0;
            float mare = smoothstep(0.45, 0.7, fbm3(mp * 0.9 + 7.0));
            vec3 mc = vec3(1.0, 0.97, 0.9) * (1.0 - mare * 0.28) * (0.9 + 0.2 * fbm3(mp * 3.0));
            float thru = 1.0 - smoothstep(0.55, 1.0, cover);
            col = mix(col, mc * 2.2, disk * moonVis * thru);
            col += vec3(0.55, 0.65, 0.95) * (pow(max(mm, 0.0), 900.0) * 0.35 + pow(max(mm, 0.0), 40.0) * 0.06) * moonVis * (0.4 + 0.6 * thru);
          }
          if (aurora > 0.002) col += auroraAt(d) * aurora * (1.0 - cover * 0.9);

          // Clouds: a sheet overhead, its noise drifting with the wind.
          if (cover > 0.01 && h > -0.05) {
            vec2 uv = d.xz / (max(h, 0.0) + 0.09) * 0.55 + cloudOff;
            float n = fbm2(uv);
            float detail = fbm2(uv * 2.7 + 11.0);
            n = n * 0.8 + detail * 0.2;
            float edge = 1.0 - cover;
            float c = smoothstep(edge - 0.05, edge + 0.32, n);
            float thick = smoothstep(edge, edge + 0.6, n);
            vec3 lit = mix(hor, vec3(1.0), 0.35) * (0.5 + 0.9 * sunVis) + sunCol * pow(ms, 4.0) * 0.8 * sunVis;
            vec3 shade = mix(zen, hor, 0.5) * 0.55;
            vec3 cc = mix(lit, shade, thick * 0.85);
            cc = mix(cc, cc * 0.32 + vec3(0.02, 0.022, 0.03), dark);
            cc += vec3(0.65, 0.7, 0.95) * flash * (0.6 + thick);
            // moonlit edges at night
            cc += vec3(0.25, 0.3, 0.45) * moonVis * pow(max(dot(d, moonDir), 0.0), 6.0) * (1.0 - thick) * 0.5;
            float fade = smoothstep(-0.05, 0.16, h);
            col = mix(col, cc, c * fade);
          }
          col += vec3(0.5, 0.55, 0.75) * flash * 0.25;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    skyMat.userData.noClip = true;

    // ---------- Wind in plants ----------
    // Bends a material's vertices with the wind: more the higher up the
    // plant, each one on its own phase (from where its instance stands).
    // `flutter` adds a quick shiver to leaves.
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

    // ---------- The menu's Sky section and the keys ----------
    const timeSlider = document.getElementById("todSlider");
    const timeLabel = document.getElementById("todLabel");
    const weatherSeg = document.getElementById("weatherSeg");
    const fmt = (h) => {
      const hh = Math.floor(h) % 24;
      const mm = Math.floor((h - Math.floor(h)) * 60);
      return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    };
    function syncUI() {
      if (timeSlider) timeSlider.value = String(Math.round(state.tod * 4) / 4);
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
    weatherSeg?.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setWeather(b.dataset.w); });
    syncUI();
    const ORDER = ["clear", "cloudy", "rain", "storm"];
    // T steps the time on an hour (Shift+T back); Y turns the weather.
    function onKey(code, shift) {
      if (code === "KeyT") setTime(Math.round(state.tod + (shift ? -1 : 1)), { say: true });
      if (code === "KeyY") setWeather(ORDER[(ORDER.indexOf(state.weather) + 1) % ORDER.length], { say: true });
    }
    addEventListener("keydown", (e) => {
      if (!running || menuOpen || viewerOpen || e.target.closest?.("input, select, textarea")) return;
      if (here === regions.lobby && (e.code === "KeyT" || e.code === "KeyY")) onKey(e.code, e.shiftKey);
    });

    return { jump: false, U, state, now, WEATHERS, skyMat, skyU, sunAt, moonDir, lookAt, sway, NOISE, setTime, setWeather, timeName };
  })();
