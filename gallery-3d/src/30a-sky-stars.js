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
