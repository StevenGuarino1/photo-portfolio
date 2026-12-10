

<pasted_content id="343d">
# Copy of Rim-Home Wall Shader Code

---

## You

[Attachment: head-25-night.png]

[Attachment: head-25-day.png]

[Attachment: head-320-day.png]

[Attachment: head-120-day.png]

[Attachment: Paste December 10, 2026 - 12:25PM]

---

## AI Studio

### Block 1 — Section 1 (`// 1. RIM-HOME WALL SHADER + GEOMETRY` down to just before `// 2. SECOND GLASS CANOPY`)

```js
  // ============================================================================
  // 1. RIM-HOME WALL SHADER + GEOMETRY (Far + Mid with 3D Sky Streets & Plazas)
  // ============================================================================
  const homesNew = !(typeof location !== "undefined" && /(?:[?&])homes=0(?:&|$)/.test(location.search));

  // ---------- Shared Rim Layout Table (NB bays x NF floors, RGBA8) ----------
  // R = unit type (0 std, 1 double-height, 2 wide, 3 greenhouse, 4 empty/for-rent, 5 reno, 6 workshop)
  // G = balcony type (0 none, 1 standard 1.6 m, 2 deep 2.4 m)
  // B = anchor flags (1 = unit origin, 2 = wide right half, 4 = double-height upper half, 0 = non-home)
  // A = 0 (reserved for sky-court cells in a later round)
  const RIM_NB = Math.round((PI2 * RG) / 5.5);
  const RIM_BAY_W = (PI2 * RG) / RIM_NB;
  const RIM_NF = Math.ceil(wallH / FLOOR_H);
  const RIM_FULL_NF = Math.floor(wallH / FLOOR_H);

  const rimIntHash = (x, y, salt = 0) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };
  const rimHash01 = (x, y, salt = 0) => rimIntHash(x, y, salt) / 4294967296;

  const rimIsHomeFloor = (fl) => fl >= 3 && fl !== 11 && fl !== 21 && fl !== 31 && fl < RIM_NF;
  const rimBayInFin = (b) => {
    const a = ((b + 0.5) / RIM_NB) * PI2;
    const distAir = Math.min(a, PI2 - a) * RG;
    if (distAir < AIR_HALF_W + 6.0) return true;
    const modFin = ((a + FIN_STEP * 0.5) % FIN_STEP) - FIN_STEP * 0.5;
    return Math.abs(modFin) * RG < 9.5;
  };

  const rimLayoutData = new Uint8Array(RIM_NB * RIM_NF * 4);
  {
    const cellIdx = (b, fl) => (fl * RIM_NB + b) * 4;

    // Pass 1: Double-height units (~10% of home cells, clean pairs that never cross shops/sky streets/top)
    const dblLowFloors = [];
    for (const [f0, f1] of [[3, 10], [12, 19], [22, 29], [32, RIM_FULL_NF - 1]]) {
      for (let fl = f0; fl + 1 <= f1; fl += 2) dblLowFloors.push(fl);
    }
    for (let b = 0; b < RIM_NB; b++) {
      for (let i = 0; i < dblLowFloors.length; i++) {
        const fl = dblLowFloors[i];
        if (rimHash01(b, fl, 11) < 0.11) {
          const i0 = cellIdx(b, fl);
          const i1 = cellIdx(b, fl + 1);
          rimLayoutData[i0 + 0] = 1;
          rimLayoutData[i0 + 2] = 1; // origin (lower)
          rimLayoutData[i1 + 0] = 1;
          rimLayoutData[i1 + 2] = 4; // upper continuation
        }
      }
    }

    // Pass 2: Wide 2-bay units (~6% of home cells, aligned to even bay pairs so trellises never split them)
    for (let fl = 3; fl < RIM_NF; fl++) {
      if (!rimIsHomeFloor(fl)) continue;
      for (let b = 0; b + 1 < RIM_NB; b += 2) {
        const i0 = cellIdx(b, fl);
        const i1 = cellIdx(b + 1, fl);
        if (rimLayoutData[i0 + 2] !== 0 || rimLayoutData[i1 + 2] !== 0) continue;
        if (rimBayInFin(b) || rimBayInFin(b + 1)) continue;
        if (rimHash01(b, fl, 23) < 0.075) {
          rimLayoutData[i0 + 0] = 2;
          rimLayoutData[i0 + 2] = 1; // origin (left)
          rimLayoutData[i1 + 0] = 2;
          rimLayoutData[i1 + 2] = 2; // right continuation
        }
      }
    }

    // Pass 3: Single-bay home units (greenhouse ~5%, empty/for-rent ~2% never neighbours, reno ~3%, workshop ~2%, std rest)
    for (let fl = 3; fl < RIM_NF; fl++) {
      if (!rimIsHomeFloor(fl)) continue;
      for (let b = 0; b < RIM_NB; b++) {
        const idx = cellIdx(b, fl);
        if (rimLayoutData[idx + 2] !== 0) continue;
        rimLayoutData[idx + 2] = 1; // origin
        const r = rimHash01(b, fl, 37);
        if (r < 0.060) {
          rimLayoutData[idx + 0] = 3; // greenhouse
        } else if (r < 0.086) {
          // Empty / FOR RENT: enforce no two neighbours (8-connected including ring wrap)
          let hasRentNbr = false;
          for (let df = -1; df <= 1 && !hasRentNbr; df++) {
            const nf = fl + df;
            if (nf < 3 || nf >= RIM_NF) continue;
            for (let db = -1; db <= 1; db++) {
              if (df === 0 && db === 0) continue;
              const nb = (b + db + RIM_NB) % RIM_NB;
              if (rimLayoutData[cellIdx(nb, nf)] === 4) {
                hasRentNbr = true;
                break;
              }
            }
          }
          rimLayoutData[idx + 0] = hasRentNbr ? 0 : 4;
        } else if (r < 0.122) {
          rimLayoutData[idx + 0] = 5; // renovation
        } else if (r < 0.146) {
          rimLayoutData[idx + 0] = 6; // workshop
        } else {
          rimLayoutData[idx + 0] = 0; // standard
        }
      }
    }

    // Pass 4: Stacked balcony runs (2-6 floors ON, 1-3 floors OFF, gentle stagger across columns, ~60% coverage)
    for (let b = 0; b < RIM_NB; b++) {
      if (rimBayInFin(b)) continue;
      const stagger = ((b * 2) % 6) + (rimIntHash(b, 0, 53) & 1);
      let fl = 3 - stagger;
      let step = 0;
      while (fl < RIM_NF) {
        const rRun = rimIntHash(b, step, 61) % 10;
        const runLen = rRun < 2 ? 2 : rRun < 5 ? 3 : rRun < 8 ? 4 : rRun < 9 ? 5 : 6;
        const runBalc = (rimIntHash(b, step, 67) % 100) < 65 ? 1 : 2; // 1 = std 1.6 m, 2 = deep 2.4 m
        for (let k = 0; k < runLen; k++) {
          const f = fl + k;
          if (rimIsHomeFloor(f) && yProm + f * FLOOR_H + 1.5 <= yTop) {
            rimLayoutData[cellIdx(b, f) + 1] = runBalc;
          }
        }
        const rGap = rimIntHash(b, step, 71) % 10;
        const gapLen = rGap < 2 ? 1 : rGap < 6 ? 2 : 3;
        fl += runLen + gapLen;
        step++;
      }
    }

    // Pass 4b: Align balconies to multi-cell units (double-height lower floor only; wide matches both bays)
    for (let fl = 3; fl < RIM_NF; fl++) {
      if (!rimIsHomeFloor(fl)) continue;
      for (let b = 0; b < RIM_NB; b++) {
        const idx = cellIdx(b, fl);
        const anchor = rimLayoutData[idx + 2];
        if (anchor === 4) {
          rimLayoutData[idx + 1] = 0;
        } else if (anchor === 2) {
          const origB = (b - 1 + RIM_NB) % RIM_NB;
          rimLayoutData[idx + 1] = rimLayoutData[cellIdx(origB, fl) + 1];
        }
      }
    }
  }

  const rimLayoutTex = new THREE.DataTexture(rimLayoutData, RIM_NB, RIM_NF, THREE.RGBAFormat);
  rimLayoutTex.magFilter = THREE.NearestFilter;
  rimLayoutTex.minFilter = THREE.NearestFilter;
  rimLayoutTex.generateMipmaps = false;
  rimLayoutTex.flipY = false;
  rimLayoutTex.needsUpdate = true;

  // Build 8x4 home interior + clutter atlas (2048x1024 albedo, 1024x512 linear screen/LED mask)
  // [[KEEP buildHomeAtlases]]
  // What it returns: { atlasTex, maskTex }, an 8x4 grid of 256 px cells. Cells 0-7 = basic rooms (office, living,
  // sideboard, dining, bedroom, breakfast nook, reading corner, zen lounge); 8-15 = kitchen, kids' bunk room,
  // art studio, music corner, library nook, home gym, plant jungle, moving boxes; 16-19 = screen rooms (giant TV
  // living room, gaming den, PC battle-station, VR room); 20 greenhouse, 21 renovation, 22 workshop, 23 mezzanine
  // loft; 24-31 = window clutter decals (kids' drawings, cat, sill plants, fairy lights, flag, posters, mobile,
  // 31 = FOR RENT sign). maskTex channels: R = animated screen area, G = lamp/LED glow, B = screen picture detail.

  const homeAtlases = homesNew ? buildHomeAtlases() : null;
  const uHomeRoomSize = { value: new THREE.Vector3(4.6, 2.6, 3.2) };

  const rimWallMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.78, metalness: 0.08,
  }), "rimWallBase", kU);

  if (!homesNew) {
    // [[KEEP legacy wall shader]]
  } else {
    // New lived-in homes shader: shared layout table, interior-mapped rooms, calm night lights, clean trellis greenery
    const prev = rimWallMat.onBeforeCompile;
    rimWallMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uCityHour = cityU.uCityHour;
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uSecTex = { value: secTex };
      sh.uniforms.uLayoutTex = { value: rimLayoutTex };
      sh.uniforms.uHomeAtlas = { value: homeAtlases.atlasTex };
      sh.uniforms.uHomeMask = { value: homeAtlases.maskTex };
      sh.uniforms.uRoomSize = uHomeRoomSize;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          varying vec3 vRimP;
          varying vec3 vRimN;
          varying vec3 vRimW;
          varying vec3 vRimWN;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vRimP = transformed;
          vRimN = normalize(objectNormal);
          vRimW = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vRimWN = normalize(mat3(modelMatrix) * objectNormal);`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vRimP;
          varying vec3 vRimN;
          varying vec3 vRimW;
          varying vec3 vRimWN;
          uniform float uCityHour;
          uniform float uNight;
          uniform float uTime;
          uniform sampler2D uSecTex;
          uniform sampler2D uLayoutTex;
          uniform sampler2D uHomeAtlas;
          uniform sampler2D uHomeMask;
          uniform vec3 uRoomSize;

          float rimH1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float rimH2(vec2 p) { return fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453); }
          float rimH3(vec2 p) { return fract(sin(dot(p, vec2(419.2, 371.9))) * 43758.5453); }

          vec2 rimAtlasUV(vec2 p, float cellIdx, float flip) {
            float lx = clamp(flip > 0.5 ? (1.0 - p.x) : p.x, 0.018, 0.982);
            float ly = clamp(p.y, 0.018, 0.982);
            float col = mod(cellIdx, 8.0);
            float row = floor(cellIdx * 0.125);
            return vec2((col + lx) * 0.125, ((3.0 - row) + ly) * 0.25);
          }

          // Staggered dusk turn-on, uneven late-night turn-off, plus night owls until dawn (zero popping)
          float rimUnitLit(float hr, float rOn, float rOff, float rDay) {
            float h = mod(hr, 24.0);
            float onHr = 17.2 + rOn * 3.0;
            float isOwl = step(0.88, rOff);
            float isEarly = step(rOff, 0.22);
            float offHr = mix(22.4 + fract(rOff * 7.3) * 3.8, 21.1 + fract(rOff * 11.1) * 1.6, isEarly);
            float hEve = h < 5.0 ? h + 24.0 : h;
            float eveLit = smoothstep(onHr - 0.35, onHr + 0.35, hEve) * (1.0 - smoothstep(offHr - 0.45, offHr + 0.45, hEve));
            float owlDawn = 5.6 + fract(rOn * 5.7) * 1.6;
            float owlLit = clamp((1.0 - smoothstep(owlDawn - 0.35, owlDawn + 0.45, h)) + smoothstep(onHr - 0.35, onHr + 0.35, h), 0.0, 1.0);
            float dawnRise = isEarly * smoothstep(4.8, 5.8, h) * (1.0 - smoothstep(6.8, 8.2, h));
            float nightLit = mix(max(eveLit, dawnRise), owlLit, isOwl);
            float drift = sin(uTime * 0.035 + rOn * 62.83) * 0.03;
            float dayLit = smoothstep(0.91, 0.96, rDay + drift) * 0.45;
            return clamp(max(nightLit, dayLit), 0.0, 1.0);
          }

          float rimAvgLit(float hr) {
            float h = mod(hr, 24.0);
            float eveUp = smoothstep(17.0, 19.8, h);
            float lateDn = 1.0 - smoothstep(22.2, 24.0, h);
            float postMid = (1.0 - smoothstep(0.0, 2.2, h)) * step(h, 3.0);
            float nightBase = clamp((1.0 - smoothstep(6.2, 8.2, h)) + smoothstep(17.2, 19.6, h), 0.0, 1.0);
            return clamp(0.05 + nightBase * 0.13 + clamp(eveUp * lateDn + postMid, 0.0, 1.0) * 0.46, 0.05, 0.65);
          }

          // Gentle, desaturated TV / cinema palette (no hot pink, neon green, or electric cyan)
          vec3 rimScreenPalette(float idx) {
            float m = mod(idx, 6.0);
            if (m < 1.0) return vec3(0.58, 0.70, 0.84); // soft slate cinema blue
            if (m < 2.0) return vec3(0.88, 0.76, 0.60); // warm amber film
            if (m < 3.0) return vec3(0.62, 0.74, 0.68); // muted sage nature doc
            if (m < 4.0) return vec3(0.82, 0.70, 0.66); // soft rose-peach drama
            if (m < 5.0) return vec3(0.66, 0.78, 0.86); // pale daylight blue
            return vec3(0.88, 0.82, 0.66);              // soft cream gold
          }

          vec3 rimScreenColor(float timeS, float seed) {
            float speed = 0.17 + 0.09 * fract(seed * 7.13);
            float t = timeS * speed + seed * 91.7;
            float shot = floor(t);
            float f = fract(t);
            float cutBlend = smoothstep(0.92, 0.99, f);
            float p0 = floor(rimH1(vec2(shot, seed * 13.7)) * 6.0);
            float p1 = floor(rimH1(vec2(shot + 1.0, seed * 13.7)) * 6.0);
            vec3 c0 = rimScreenPalette(p0);
            vec3 c1 = rimScreenPalette(p1);
            vec3 col = mix(c0, c1, cutBlend);
            float drift = sin(t * 6.2831853 + seed * 19.0);
            col = mix(col, vec3(dot(col, vec3(0.30, 0.59, 0.11))), 0.16 + 0.08 * drift);
            float flicker = 0.92 + 0.08 * sin(timeS * 2.6 + seed * 47.0) * cos(timeS * 1.2 + seed * 23.0);
            return col * flicker;
          }

          vec3 rimWallPalette(float h) {
            if (h < 0.20) return vec3(0.89, 0.84, 0.76); // warm cream
            if (h < 0.36) return vec3(0.73, 0.81, 0.74); // soft sage
            if (h < 0.52) return vec3(0.86, 0.72, 0.63); // dusty terracotta
            if (h < 0.68) return vec3(0.72, 0.79, 0.86); // pale slate blue
            if (h < 0.84) return vec3(0.88, 0.80, 0.65); // warm ochre
            return vec3(0.84, 0.85, 0.87);               // crisp plaster grey
          }

          // Smooth clock-driven blind / curtain close amount (0 = open, 1 = closed; ~12% day sleepers)
          float rimBlindClose(float hr, float seed, float hSleep) {
            float h = mod(hr + (seed - 0.5) * 2.2, 24.0);
            float nightCurve = clamp((1.0 - smoothstep(6.2, 9.2, h)) + smoothstep(18.8, 22.4, h), 0.0, 1.0);
            float daySleeper = step(0.88, hSleep);
            float normalAmt = mix(0.10 + fract(seed * 7.1) * 0.22, 0.52 + fract(seed * 13.3) * 0.34, nightCurve);
            float sleepAmt  = mix(0.68 + fract(seed * 5.9) * 0.22, 0.16 + fract(seed * 9.7) * 0.24, nightCurve);
            return mix(normalAmt, sleepAmt, daySleeper);
          }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          vec3 rimWallEm = vec3(0.0);
          float rimGlassK = 0.0;
          float rimAA = 0.0;
          {
            const float RG_C = ${RG.toFixed(1)};
            const float Y_PROM = ${yProm.toFixed(2)};
            const float FL_H = ${FLOOR_H.toFixed(2)};
            const int RIM_NB_C = ${RIM_NB};
            const int RIM_NF_C = ${RIM_NF};
            const float BAY_W_C = ${RIM_BAY_W.toFixed(5)};
            float rad = length(vRimP.xz);
            float ang = atan(-vRimP.z, vRimP.x);
            if (ang < 0.0) ang += 6.28318530718;
            float arc = ang * RG_C;
            float h = max(0.0, vRimP.y - Y_PROM);
            float fl = h / FL_H;
            float flIdx = floor(fl);
            float flF = fract(fl);
            float secIdx = floor(ang / (6.28318530718 / 32.0));
            vec3 secCol = texture2D(uSecTex, vec2((secIdx + 0.5) / 32.0, 0.5)).rgb;

            // Branch-cut-free pixel footprint for smooth anti-aliasing at km range
            float pxW = length(vec2(dFdx(vRimP.x), dFdx(vRimP.z))) + length(vec2(dFdy(vRimP.x), dFdy(vRimP.z)));
            float pxH = abs(dFdx(vRimP.y)) + abs(dFdy(vRimP.y));
            float aaW = clamp(pxW * 0.14, 0.0, 1.0);
            float aaH = clamp(pxH * 0.35, 0.0, 1.0);
            float aa = clamp(max(aaW, aaH), 0.0, 1.0);
            rimAA = aa;
            float upright = 1.0 - smoothstep(0.45, 0.72, abs(vRimN.y));

            // Sky streets at floors 11, 21, 31 and bottom 3 shop floors (untouched)
            float isSkyFl = clamp(step(abs(flIdx - 11.0), 0.45) + step(abs(flIdx - 21.0), 0.45) + step(abs(flIdx - 31.0), 0.45), 0.0, 1.0);
            float isShop = 1.0 - step(3.15, fl);
            float isRecessed = smoothstep(RG_C - 0.8, RG_C - 2.2, rad);

            // Shared layout table lookup (exact bay/floor alignment with 3D near balconies)
            float bayPos = (ang / 6.28318530718) * float(RIM_NB_C);
            int bayIdxI = int(floor(bayPos));
            if (bayIdxI >= RIM_NB_C) bayIdxI -= RIM_NB_C;
            if (bayIdxI < 0) bayIdxI += RIM_NB_C;
            float bayIdx = float(bayIdxI);
            float bayF = fract(bayPos);
            int flIdxI = clamp(int(floor(fl)), 0, RIM_NF_C - 1);

            vec4 layRaw = texelFetch(uLayoutTex, ivec2(bayIdxI, flIdxI), 0);
            int unitType = int(floor(layRaw.r * 255.0 + 0.5));
            int balcType = int(floor(layRaw.g * 255.0 + 0.5));
            int anchor   = int(floor(layRaw.b * 255.0 + 0.5));

            int aboveBalc = 0;
            if (flIdxI + 1 < RIM_NF_C) {
              aboveBalc = int(floor(texelFetch(uLayoutTex, ivec2(bayIdxI, flIdxI + 1), 0).g * 255.0 + 0.5));
            }

            bool isWideRight = (anchor == 2);
            bool isDblUpper = (anchor == 4);
            int origBayI = isWideRight ? (bayIdxI == 0 ? RIM_NB_C - 1 : bayIdxI - 1) : bayIdxI;
            int origFlI = isDblUpper ? max(flIdxI - 1, 0) : flIdxI;
            float uBay = float(origBayI);
            float uFl = float(origFlI);

            // Warm stone / pale architectural concrete wall base with subtle calm variation
            vec3 stone = mix(vec3(0.84, 0.80, 0.74), vec3(0.76, 0.72, 0.66), rimH1(vec2(floor(bayIdx * 0.25), floor(flIdx * 0.25))));
            vec3 wood = vec3(0.54, 0.40, 0.28);
            vec3 albedo = stone;

            // Clear horizontal floor slab bands + table-driven balcony overhang shadows (zero mismatch with 3D balconies)
            float skipSlab = isDblUpper ? 1.0 : 0.0;
            float hasBalc = balcType > 0 ? 1.0 : 0.0;
            float isDeepBalc = balcType == 2 ? 1.0 : 0.0;
            float hasAbove = aboveBalc > 0 ? 1.0 : 0.0;
            float aboveDeep = aboveBalc == 2 ? 1.0 : 0.0;

            float slabH = mix(0.085, 0.115, hasBalc);
            float slabLine = (1.0 - smoothstep(slabH - 0.02, slabH + 0.04 + aaH * 0.06, flF)) * (1.0 - skipSlab);
            float woodUnder = smoothstep(0.88, 0.94, flF) * (1.0 - smoothstep(0.97, 1.0, flF)) * hasAbove;
            float balcShadow = smoothstep(0.70, 0.98, flF) * hasAbove * mix(0.16, 0.26, aboveDeep);

            albedo = mix(albedo, vec3(0.89, 0.86, 0.81), slabLine * (1.0 - aaH * 0.55) * upright * 0.78);
            albedo = mix(albedo, wood, woodUnder * (1.0 - aaH * 0.7) * upright * 0.70);
            albedo *= 1.0 - balcShadow * upright * (1.0 - aaH * 0.45);

            // Shopfronts (bottom 3 floors) & sky streets: keep existing shells unchanged
            if (isShop > 0.5 || isSkyFl > 0.5) {
              float winCol = floor(arc / 2.75);
              float winF = fract(arc / 2.75);
              float winMaskX = step(0.14, winF) * step(winF, 0.86);
              float winTop = mix(0.82, 0.94, isShop);
              float winBot = mix(0.24, 0.10, isShop);
              float winMaskY = step(winBot, flF) * step(flF, winTop);
              float winMask = mix(winMaskX * winMaskY, 0.42, aa) * upright;
              albedo = mix(albedo, vec3(0.10, 0.13, 0.17), winMask * 0.78);

              if (isSkyFl > 0.5) {
                vec3 skyLeaf = mix(vec3(0.20, 0.44, 0.19), vec3(0.34, 0.56, 0.24), rimH1(vec2(bayIdx, flIdx)));
                float planterStrip = (1.0 - smoothstep(0.32, 0.52, flF)) * upright;
                albedo = mix(albedo * 0.62, skyLeaf, clamp(planterStrip * 0.92 + aaH * 0.65, 0.0, 1.0));
                rimWallEm = vec3(1.00, 0.84, 0.58) * (0.28 * upright) * mix(0.06, 0.72, uNight) * 0.75;
              } else {
                float shopAwning = smoothstep(0.82, 0.92, fract(fl)) * step(fl, 1.15);
                albedo = mix(albedo, mix(vec3(0.75, 0.66, 0.54), secCol, 0.6), shopAwning * upright);
                if (isRecessed > 0.2) albedo *= mix(1.0, 0.82, isRecessed);
                float shopWin = mix(step(0.16, winF) * step(winF, 0.84) * step(0.12, flF) * step(flF, 0.92), 0.38, aa) * upright;
                float shopLit = mix(0.25, 0.92, clamp(uNight * 1.15, 0.0, 1.0));
                rimWallEm = vec3(1.00, 0.82, 0.56) * shopWin * shopLit * mix(0.22, 1.35, uNight);
              }
            } else {
              // ==================== HOME FLOORS (REAL INTERIOR-MAPPED ROOMS) ====================
              float unitU = (unitType == 2) ? (isWideRight ? (0.5 + bayF * 0.5) : (bayF * 0.5)) : bayF;
              float unitV = (unitType == 1) ? (isDblUpper ? (0.5 + flF * 0.5) : (flF * 0.5)) : flF;

              // Smooth distance fades to eliminate speckle/shimmer at 120 m+
              float fineFade = (1.0 - smoothstep(45.0, 125.0, vHzD)) * (1.0 - smoothstep(0.18, 0.55, aa));
              float decalFade = (1.0 - smoothstep(50.0, 120.0, vHzD)) * (1.0 - smoothstep(0.16, 0.50, aa));

              // Unit-specific window bounds & architectural mullions (aligned strictly to unit width)
              float wx0 = 0.08, wx1 = 0.92, wy0 = 0.20, wy1 = 0.86;
              if (unitType == 1) { wx0 = 0.07; wx1 = 0.93; wy0 = 0.08; wy1 = 0.93; }
              else if (unitType == 2) { wx0 = 0.035; wx1 = 0.965; wy0 = 0.14; wy1 = 0.88; }
              else if (unitType == 3) { wx0 = 0.06; wx1 = 0.94; wy0 = 0.14; wy1 = 0.89; }
              else if (unitType == 6) { wx0 = 0.08; wx1 = 0.92; wy0 = 0.20; wy1 = 0.88; }

              float edgeX = 0.008 + aaW * 0.05;
              float edgeY = 0.012 + aaH * 0.07;
              float inWinRaw = smoothstep(wx0 - edgeX, wx0 + edgeX, unitU) * (1.0 - smoothstep(wx1 - edgeX, wx1 + edgeX, unitU))
                             * smoothstep(wy0 - edgeY, wy0 + edgeY, unitV) * (1.0 - smoothstep(wy1 - edgeY, wy1 + edgeY, unitV));
              float inFrame = smoothstep(wx0 - 0.020, wx0, unitU) * (1.0 - smoothstep(wx1, wx1 + 0.020, unitU))
                            * smoothstep(wy0 - 0.020, wy0, unitV) * (1.0 - smoothstep(wy1, wy1 + 0.020, unitV))
                            * (1.0 - inWinRaw) * fineFade;

              vec2 winUV = clamp(vec2((unitU - wx0) / (wx1 - wx0), (unitV - wy0) / (wy1 - wy0)), 0.0, 1.0);

              // Slim mullions inside window opening (faded cleanly with distance so no shimmer at 120 m+)
              float mull = 0.0;
              if (fineFade > 0.01) {
                float hWinStyle = rimH2(vec2(uBay + 5.0, uFl + 83.0));
                if (unitType == 1) {
                  mull = max(1.0 - smoothstep(0.008, 0.016, abs(winUV.x - 0.50)), 1.0 - smoothstep(0.008, 0.016, abs(winUV.y - 0.50)));
                } else if (unitType == 2) {
                  mull = max(1.0 - smoothstep(0.004, 0.009, abs(winUV.x - 0.25)),
                         max(1.0 - smoothstep(0.004, 0.009, abs(winUV.x - 0.50)),
                             1.0 - smoothstep(0.004, 0.009, abs(winUV.x - 0.75))));
                } else if (unitType == 3) {
                  mull = max(1.0 - smoothstep(0.006, 0.012, abs(winUV.x - 0.28)),
                         max(1.0 - smoothstep(0.006, 0.012, abs(winUV.x - 0.50)),
                             1.0 - smoothstep(0.006, 0.012, abs(winUV.x - 0.72))));
                  mull = max(mull, 1.0 - smoothstep(0.008, 0.015, abs(winUV.y - 0.72)));
                } else if (unitType == 6) {
                  mull = max(1.0 - smoothstep(0.008, 0.015, abs(winUV.x - 0.33)),
                         max(1.0 - smoothstep(0.008, 0.015, abs(winUV.x - 0.67)),
                             1.0 - smoothstep(0.009, 0.017, abs(winUV.y - 0.52))));
                } else {
                  if (hWinStyle < 0.50) mull = 1.0 - smoothstep(0.008, 0.016, abs(winUV.x - 0.50));
                  else if (hWinStyle < 0.80) mull = 1.0 - smoothstep(0.008, 0.016, abs(winUV.x - (hWinStyle < 0.65 ? 0.70 : 0.30)));
                  else mull = max(1.0 - smoothstep(0.007, 0.014, abs(winUV.x - 0.33)), 1.0 - smoothstep(0.007, 0.014, abs(winUV.x - 0.67)));
                }
                mull *= fineFade;
              }

              // Subtle architectural window frame & mullions (soft muted bronze/slate, fades smoothly)
              vec3 frameCol = unitType == 3 ? vec3(0.32, 0.40, 0.34)
                            : unitType == 2 ? vec3(0.34, 0.37, 0.40)
                            : vec3(0.38, 0.35, 0.32);
              albedo = mix(albedo, frameCol, clamp(inFrame + inWinRaw * mull, 0.0, 1.0) * upright * 0.85);

              float glassMask = inWinRaw * (1.0 - mull) * upright;

              // Per-unit hashes keyed to unit origin (room cell, light temperature, blinds)
              float parity = mod(uBay + uFl, 2.0);
              float parity2 = mod(floor(uBay * 0.5) + floor(uFl * 0.5), 2.0);
              float hRoom   = rimH1(vec2(uBay + 11.3, uFl + 27.1));
              float hCell   = rimH2(vec2(uBay + 61.7, uFl + 93.4));
              float hWall   = rimH3(vec2(uBay + 19.1, uFl + 47.9));
              float hLight  = rimH2(vec2(uBay + 83.2, uFl + 13.7));
              float hBlind  = rimH1(vec2(uBay + 109.5, uFl + 37.3));
              float hSleep  = rimH3(vec2(uBay + 149.1, uFl + 71.2));
              float hOn     = rimH1(vec2(uBay + 17.0, uFl + 3.0));
              float hOff    = rimH2(vec2(uBay + 43.0, uFl + 29.0));
              float hDay    = rimH3(vec2(uBay + 79.0, uFl + 67.0));
              float hClut   = rimH1(vec2(uBay + 191.3, uFl + 113.7));

              // Screen rooms: about 1 in 8 lit homes (~12.5%)
              float isScreenRoom = (unitType <= 2) ? step(hRoom, 0.125) : 0.0;
              float heroCell = 0.0;
              if (unitType == 3) heroCell = 20.0;
              else if (unitType == 5) heroCell = 21.0;
              else if (unitType == 6) heroCell = 22.0;
              else if (isScreenRoom > 0.5) {
                heroCell = 16.0 + parity + floor(hCell * 2.0) * 2.0;
              } else {
                heroCell = parity + floor(hCell * 8.0) * 2.0;
              }
              float heroFlip = step(0.5, fract(hCell * 17.3));

              // Staggered clock-driven unit illumination
              float litUnit = rimUnitLit(uCityHour, hOn, hOff, hDay);
              if (unitType == 4) litUnit *= step(0.86, hDay) * 0.30; // Empty / for-rent mostly dark
              if (unitType == 3) litUnit = max(litUnit * 0.50, 0.24 * uNight); // Greenhouse grow-light: soft & dim
              if (unitType == 5) litUnit = max(litUnit * 0.70, 0.35 * smoothstep(0.35, 0.85, hOn) * uNight);

              // Calm night light palette: mostly warm white (2700-3000K), a few neutral & cool whites
              float lightPick = fract(hLight + parity2 * 0.37);
              vec3 lightCol = lightPick > 0.92 ? vec3(0.88, 0.93, 1.00)  // ~8% soft cool white
                            : lightPick > 0.74 ? vec3(1.00, 0.93, 0.82)  // ~18% neutral warm white
                            : lightPick > 0.34 ? vec3(1.00, 0.84, 0.62)  // ~40% warm white (~2900K)
                                               : vec3(1.00, 0.79, 0.54); // ~34% cozy warm white (~2700K)
              if (unitType == 3) lightCol = vec3(0.76, 0.86, 0.70);      // soft dim greenhouse tint
              else if (unitType == 5) lightCol = vec3(1.00, 0.88, 0.68); // warm work bulb
              else if (unitType == 6) lightCol = vec3(0.92, 0.95, 0.98); // clean workshop white

              vec3 screenCol = rimScreenColor(uTime, hRoom + hCell * 3.17);

              // Calm area-averaged far-LOD window look (clear bay rhythm, window tint & lit/unlit variety, no static)
              float avgLit = rimAvgLit(uCityHour);
              vec3 farHintCol = isScreenRoom > 0.5 ? mix(lightCol, screenCol, 0.32) : lightCol;
              vec3 farBlendCol = mix(farHintCol, vec3(0.98, 0.85, 0.66), aa * 0.75);
              float farWinFrac = mix(inWinRaw, 0.54, smoothstep(0.28, 0.85, aa)) * upright;
              float farLitK = mix(litUnit, avgLit, smoothstep(0.25, 0.85, aa) * 0.80);
              vec3 dayWinTint = mix(vec3(0.34, 0.42, 0.48), vec3(0.46, 0.49, 0.51), fract(hWall * 3.7));
              vec3 farGlassAlb = mix(dayWinTint, vec3(0.05, 0.065, 0.09), uNight);
              vec3 farEm = farBlendCol * farWinFrac * farLitK * mix(0.14, 0.88, uNight);

              float detailFade = (1.0 - smoothstep(140.0, 320.0, vHzD)) * (1.0 - smoothstep(0.45, 0.85, aa));

              if (detailFade > 0.01 && glassMask > 0.01) {
                rimGlassK = glassMask * detailFade;

                // World-space interior-mapping basis (T = +arc, B = +Y, N = outward radial)
                vec3 imN = normalize(vRimWN);
                vec3 imT = abs(imN.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), imN));
                vec3 imB = normalize(cross(imN, imT));
                vec3 imV = normalize(vRimW - cameraPosition);
                float ndotv = max(dot(imN, -imV), 0.02);

                // Fresnel & sky reflection (light airy glazing by day, deep calm glass at night)
                float dayFresnel = mix(0.06, 0.84, pow(1.0 - ndotv, 4.0));
                float nightFresnel = mix(0.09, 0.88, pow(1.0 - ndotv, 3.4));
                vec3 reflDir = reflect(imV, imN);
                float skyUp = smoothstep(-0.20, 0.50, reflDir.y);
                vec3 reflDay = mix(vec3(0.48, 0.59, 0.68), vec3(0.74, 0.88, 0.99), skyUp);
                vec3 reflNight = mix(vec3(0.02, 0.03, 0.06), vec3(0.05, 0.09, 0.16), skyUp);

                // Room dimensions adapted per unit type
                vec3 rSz = uRoomSize;
                if (unitType == 1) rSz = vec3(uRoomSize.x, uRoomSize.y * 2.15, uRoomSize.z * 1.18);
                else if (unitType == 2) rSz = vec3(uRoomSize.x * 2.15, uRoomSize.y * 1.04, uRoomSize.z * 1.10);

                // Parallax ray into the room box (softly compresses extreme upward pitch from the promenade)
                float vz = max(0.18, dot(imV, -imN));
                vec2 slope = vec2(dot(imV, imT), dot(imV, imB)) / vz;
                slope.y = slope.y / (1.0 + abs(slope.y) * 0.62);
                slope.x = clamp(slope.x, -2.6, 2.6);
                vec3 rd = vec3(slope.x * (rSz.z / rSz.x), slope.y * (rSz.z / rSz.y), 1.0);

                float tx = ((rd.x >= 0.0 ? 1.0 : 0.0) - winUV.x) / (rd.x + (rd.x >= 0.0 ? 1e-5 : -1e-5));
                float ty = ((rd.y >= 0.0 ? 1.0 : 0.0) - winUV.y) / (rd.y + (rd.y >= 0.0 ? 1e-5 : -1e-5));
                float tHit = min(1.0, min(tx, ty));
                vec3 hit = vec3(winUV, 0.0) + rd * tHit;

                // Interior room shell (wall palette, floor, ceiling with recessed fixture)
                vec3 wallBase = unitType == 4 ? vec3(0.84, 0.83, 0.80)
                              : unitType == 5 ? vec3(0.79, 0.76, 0.71)
                              : unitType == 3 ? vec3(0.72, 0.78, 0.71)
                              : rimWallPalette(hWall);
                vec3 floorCol = mix(vec3(0.46, 0.34, 0.24), vec3(0.58, 0.52, 0.44), fract(hWall * 7.3));
                vec3 ceilCol = vec3(0.93, 0.90, 0.86);

                vec3 roomCol = wallBase;
                float surfLight = 0.84;
                if (ty <= tx && ty <= 1.0) {
                  if (rd.y > 0.0) {
                    float lampStrip = smoothstep(0.22, 0.34, hit.x) * (1.0 - smoothstep(0.66, 0.78, hit.x))
                                    * smoothstep(0.24, 0.40, hit.z) * (1.0 - smoothstep(0.68, 0.84, hit.z));
                    roomCol = ceilCol;
                    surfLight = 0.95 + 0.52 * lampStrip;
                  } else {
                    roomCol = floorCol;
                    surfLight = 0.68;
                  }
                } else if (1.0 <= tx) {
                  float dado = smoothstep(0.24, 0.30, hit.y);
                  roomCol = wallBase * mix(0.76, 0.98, dado);
                  if (unitType == 5) {
                    float patchK = smoothstep(0.3, 0.35, sin(hit.x * 16.0) * sin(hit.y * 12.0));
                    roomCol = mix(roomCol, vec3(0.64, 0.62, 0.58), patchK * 0.35);
                  }
                  surfLight = 0.82;
                } else {
                  roomCol = wallBase * 0.82;
                  surfLight = 0.74;
                }

                // Double-height visible mezzanine slab edge along side/back walls at hit.y = 0.50
                if (unitType == 1) {
                  float mezBand = step(abs(hit.y - 0.50), 0.025) * step(0.32, hit.z);
                  roomCol = mix(roomCol, vec3(0.42, 0.31, 0.22), mezBand * 0.85);
                }

                float depthAO = mix(1.0, 0.48, clamp(hit.z, 0.0, 1.0));
                vec3 interiorDay = roomCol * surfLight * depthAO * 0.82;

                // Calm night illumination: warm room lamp + subtle desaturated screen tint (never a wash)
                float screenActive = isScreenRoom * smoothstep(0.08, 0.35, litUnit);
                vec3 roomLampCol = isScreenRoom > 0.5 ? mix(lightCol * 0.72, screenCol * 0.85, 0.28) : lightCol;
                float litGain = litUnit * mix(0.84, 1.16, fract(hOn * 11.7));
                vec3 interiorNight = roomCol * roomLampCol * surfLight * mix(1.0, 0.46, clamp(hit.z, 0.0, 1.0)) * litGain * 1.90;

                // Soft bare-bulb ceiling hotspot on renovation units
                if (unitType == 5 && litUnit > 0.1) {
                  float bulbDist = length(hit.xy - vec2(0.5, 0.76));
                  interiorNight += vec3(1.0, 0.91, 0.72) * exp(-bulbDist * 5.0) * litUnit * 1.25;
                }

                // Track emissive screen & subtle lamp accents found on furniture layers
                vec3 screenGlow = vec3(0.0);
                vec3 accentGlow = vec3(0.0);

                // ---- Layer 2: Hero Room Cell (z = 0.48) ----
                float tL2 = 0.48;
                if (tL2 < tHit && unitType != 4) {
                  vec2 p2 = winUV + rd.xy * tL2;
                  if (p2.x > 0.01 && p2.x < 0.99 && p2.y > 0.01 && p2.y < 0.99) {
                    vec2 q2 = p2;
                    float c2 = heroCell;
                    float flp2 = heroFlip;
                    if (unitType == 1) {
                      if (p2.y >= 0.50) {
                        c2 = 23.0;
                        q2 = vec2(p2.x, (p2.y - 0.50) * 2.0);
                      } else {
                        q2 = vec2(p2.x, p2.y * 2.0);
                      }
                    } else if (unitType == 2) {
                      if (p2.x >= 0.50) {
                        c2 = mod(heroCell + 3.0, 16.0);
                        q2 = vec2((p2.x - 0.50) * 2.0, p2.y);
                        flp2 = 1.0 - heroFlip;
                      } else {
                        q2 = vec2(p2.x * 2.0, p2.y);
                      }
                    }

                    vec2 uv2 = rimAtlasUV(q2, c2, flp2);
                    vec4 f2 = texture2D(uHomeAtlas, uv2);
                    vec4 m2 = texture2D(uHomeMask, uv2);

                    if (f2.a > 0.10) {
                      vec3 fDay2 = f2.rgb * 0.88;
                      vec3 fNight2 = f2.rgb * roomLampCol * litGain * 1.45;
                      interiorDay = mix(interiorDay, fDay2, f2.a);
                      interiorNight = mix(interiorNight, fNight2, f2.a);
                    }

                    // Gentle animated TV / monitor / VR screen rectangle
                    if (m2.r > 0.15) {
                      float scan = 0.86 + 0.14 * sin((q2.y * 14.0 - uTime * 0.8) + sin(q2.x * 9.0 + uTime * 0.4));
                      float picTex = mix(0.72, 1.18, m2.b) * scan;
                      float scrOn = max(screenActive, smoothstep(0.68, 0.96, hDay) * 0.28);
                      vec3 scrDay = mix(f2.rgb * 0.55, screenCol * picTex * 0.88, scrOn * 0.65);
                      interiorDay = mix(interiorDay, scrDay, m2.r);
                      screenGlow += screenCol * picTex * m2.r * scrOn * 1.55;
                    }

                    // Subtle, rare LED strips + soft lamps & dim greenhouse grow light
                    if (m2.g > 0.08) {
                      vec3 accCol = lightCol;
                      float accGain = 1.35;
                      if (c2 > 16.5 && c2 < 19.5) {
                        // Gaming den / PC desk / VR room: rare & subtle accent strip, never whole-window colour
                        float hasRgb = step(0.65, fract(hCell * 13.7));
                        float rgbPh = uTime * 0.28 + hCell * 12.0 + q2.x * 1.8;
                        vec3 softRgb = mix(vec3(0.72, 0.78, 0.86), 0.68 + 0.22 * cos(rgbPh + vec3(0.0, 2.1, 4.2)), 0.55);
                        accCol = mix(lightCol, softRgb, hasRgb);
                        accGain = mix(0.55, 0.78, hasRgb);
                      } else if (c2 > 19.5 && c2 < 20.5) {
                        accCol = vec3(0.72, 0.84, 0.66); // Soft dim greenhouse grow light
                        accGain = 0.60;
                      } else if (c2 > 20.5 && c2 < 21.5) {
                        accCol = vec3(1.00, 0.90, 0.72); // Renovation bare bulb
                        accGain = 1.15;
                      } else if (c2 > 21.5 && c2 < 22.5) {
                        accCol = vec3(0.92, 0.95, 0.98); // Workshop work light
                        accGain = 1.15;
                      }
                      accentGlow += accCol * m2.g * max(litUnit, 0.16 * uNight) * accGain;
                    }
                  }
                }

                // ---- Layer 1: Optional Foreground Silhouette (z = 0.22) ----
                float tL1 = 0.22;
                float wantFg = (unitType == 3) ? 1.0 : ((unitType == 0 && heroCell < 7.5 && hWall > 0.52) ? 1.0 : 0.0);
                if (tL1 < tHit && wantFg > 0.5) {
                  vec2 p1 = winUV + rd.xy * tL1;
                  if (p1.x > 0.02 && p1.x < 0.98 && p1.y > 0.02 && p1.y < 0.98) {
                    float c1 = (unitType == 3) ? 14.0 : (hWall > 0.76 ? 7.0 : 6.0);
                    vec4 f1 = texture2D(uHomeAtlas, rimAtlasUV(p1, c1, 1.0 - heroFlip));
                    if (f1.a > 0.15) {
                      interiorDay = mix(interiorDay, f1.rgb * 0.74, f1.a * 0.86);
                      interiorNight = mix(interiorNight, f1.rgb * roomLampCol * litGain * 0.95, f1.a * 0.86);
                    }
                  }
                }

                // ---- Window Clutter Decals on Glass Plane (faded out by 120 m so signs never speckle) ----
                float hasClutter = (unitType == 4) ? 1.0 : ((unitType != 5 && hClut < 0.28) ? 1.0 : 0.0);
                if (hasClutter > 0.5 && decalFade > 0.01) {
                  float clutCell = (unitType == 4) ? 31.0 : (24.0 + floor(fract(hClut * 23.7) * 7.0));
                  float clutFlip = (unitType == 4) ? 0.0 : step(0.5, fract(hClut * 53.1));
                  vec2 clutUV = rimAtlasUV(winUV, clutCell, clutFlip);
                  vec4 clC = texture2D(uHomeAtlas, clutUV);
                  vec4 clM = texture2D(uHomeMask, clutUV);
                  if (clC.a > 0.08) {
                    float isSilhouette = step(24.5, clutCell) * step(clutCell, 26.5);
                    vec3 clDay = clC.rgb * 0.95;
                    vec3 clNight = mix(clC.rgb * roomLampCol * (0.42 + litGain * 1.00), clC.rgb * 0.16, isSilhouette);
                    if (unitType == 4) clNight = clC.rgb * (0.24 + litGain * 1.10);
                    float clA = clC.a * decalFade;
                    interiorDay = mix(interiorDay, clDay, clA);
                    interiorNight = mix(interiorNight, clNight, clA);
                  }
                  if (clM.g > 0.08) {
                    float twink = 0.82 + 0.18 * sin(uTime * 2.2 + winUV.x * 28.0 + hClut * 40.0);
                    accentGlow += vec3(1.00, 0.84, 0.50) * clM.g * twink * (0.25 + uNight * 1.65) * decalFade;
                  }
                }

                // ---- Blinds & Curtains (4 styles: 0=none, 1=roller, 2=venetian, 3=curtains) ----
                int blindStyle = int(mod(floor(hBlind * 4.0) + parity2, 4.0));
                if (unitType == 3 || unitType == 4 || unitType == 5) blindStyle = 0;
                float closeAmt = rimBlindClose(uCityHour, hBlind, hSleep);
                float blindMask = 0.0;
                float blindTransmit = 0.28;
                vec3 blindCol = mix(vec3(0.84, 0.80, 0.74), mix(vec3(0.78, 0.74, 0.68), secCol, 0.35), fract(hBlind * 11.3));

                if (blindStyle == 1) {
                  float dropY = 1.0 - closeAmt * 0.80;
                  blindMask = smoothstep(dropY - 0.015, dropY + 0.015, winUV.y);
                  float hem = step(abs(winUV.y - dropY), 0.014) * fineFade;
                  blindCol = mix(blindCol, blindCol * 0.76, hem);
                  blindTransmit = 0.30;
                } else if (blindStyle == 2) {
                  float dropY = 1.0 - closeAmt * 0.84;
                  float inVen = smoothstep(dropY - 0.015, dropY + 0.015, winUV.y);
                  float slat = 0.5 + 0.5 * sin(winUV.y * 88.0);
                  slat = mix(0.72, smoothstep(0.18, 0.52, slat), fineFade);
                  blindMask = inVen * mix(0.58, 0.92, slat);
                  blindCol = mix(vec3(0.82, 0.80, 0.76), vec3(0.72, 0.69, 0.65), 1.0 - slat);
                  blindTransmit = mix(0.48, 0.20, slat);
                } else if (blindStyle == 3) {
                  float cEdge = 0.07 + closeAmt * 0.37;
                  float inCurt = max(1.0 - smoothstep(cEdge - 0.02, cEdge + 0.02, winUV.x),
                                     smoothstep(1.0 - cEdge - 0.02, 1.0 - cEdge + 0.02, winUV.x));
                  float pleat = 1.0 - (0.14 - 0.14 * sin(winUV.x * 64.0)) * fineFade;
                  blindMask = inCurt;
                  blindCol *= pleat;
                  blindTransmit = 0.26;
                }

                if (blindMask > 0.01) {
                  interiorDay = mix(interiorDay, blindCol * 0.80, blindMask * 0.90);
                  vec3 litBlind = (interiorNight + screenGlow * 0.25) * blindTransmit * blindCol;
                  interiorNight = mix(interiorNight, litBlind, blindMask * 0.88);
                  screenGlow *= 1.0 - blindMask * 0.82;
                  accentGlow *= 1.0 - blindMask * 0.65;
                }

                // Bare whisper of screen bounce on glass (not a saturated wash)
                vec3 screenGlassWash = screenCol * screenActive * 0.06 * (0.20 + 0.80 * uNight);

                // Subtle wraparound corner-glass chamfer shading on wide units
                if (unitType == 2) {
                  float edgeWrap = smoothstep(0.10, 0.0, winUV.x) + smoothstep(0.90, 1.0, winUV.x);
                  reflDay = mix(reflDay, reflDay * 1.14, edgeWrap * 0.45);
                }

                // Combine day & night interior + glass reflections
                vec3 dayGlassBase = vec3(0.48, 0.58, 0.65);
                vec3 dayDiffuse = mix(dayGlassBase, interiorDay * 1.05, (1.0 - dayFresnel) * 0.84);
                vec3 nightDiffuse = vec3(0.02, 0.03, 0.045);
                vec3 detailAlb = mix(dayDiffuse, nightDiffuse, uNight);

                vec3 dayGlow = interiorDay * (1.0 - dayFresnel) * 0.38
                             + reflDay * dayFresnel * 0.44
                             + screenGlow * 0.18 + accentGlow * 0.14;
                vec3 nightGlow = (interiorNight + screenGlow + accentGlow + screenGlassWash) * (1.0 - nightFresnel * 0.46)
                               + reflNight * nightFresnel * 0.26;
                vec3 detailEm = mix(dayGlow, nightGlow, uNight);

                vec3 finalGlassAlb = mix(farGlassAlb, detailAlb, detailFade);
                albedo = mix(albedo, finalGlassAlb, glassMask);
                rimWallEm = mix(farEm, detailEm, detailFade);
              } else {
                // Fast far-LOD / stone path (zero room atlas texture reads)
                albedo = mix(albedo, farGlassAlb, farWinFrac * 0.78);
                rimWallEm = farEm;
              }

              // Far painted balcony hint (strictly from layout table's balcType, fades in where 3D pool ends)
              float farBalcK = smoothstep(420.0, 640.0, vHzD) * hasBalc * (1.0 - skipSlab) * upright;
              if (farBalcK > 0.01) {
                float farRailBand = smoothstep(0.08, 0.13, flF) * (1.0 - smoothstep(0.28, 0.35, flF));
                float farPlanterBand = smoothstep(0.09, 0.13, flF) * (1.0 - smoothstep(0.20, 0.25, flF));
                vec3 farBalcCol = mix(vec3(0.68, 0.73, 0.76), vec3(0.32, 0.48, 0.29), farPlanterBand * 0.65);
                float hintStrength = farBalcK * farRailBand * mix(0.42, 0.56, isDeepBalc) * (1.0 - aaH * 0.45);
                albedo = mix(albedo, farBalcCol, hintStrength);
                rimWallEm *= 1.0 - hintStrength * 0.55;
              }

              // Window boxes under some non-balcony home windows (strictly below the sill)
              float hasWinBox = (balcType == 0 && !isDblUpper && unitType != 4 && unitType != 5)
                              ? step(0.58, rimH1(vec2(uBay + 31.0, uFl + 77.0))) : 0.0;
              if (hasWinBox > 0.5 && upright > 0.5) {
                float inBoxX = smoothstep(wx0 + 0.02, wx0 + 0.05, unitU) * (1.0 - smoothstep(wx1 - 0.05, wx1 - 0.02, unitU));
                float troughY = smoothstep(wy0 - 0.075, wy0 - 0.060, unitV) * (1.0 - smoothstep(wy0 - 0.032, wy0 - 0.018, unitV));
                float bushTop = wy0 + 0.022 + 0.020 * sin(unitU * 28.0 + uBay * 7.0) * fineFade;
                float bushY = smoothstep(wy0 - 0.042, wy0 - 0.022, unitV) * (1.0 - smoothstep(bushTop - 0.015, bushTop + 0.012, unitV));
                float boxFade = 1.0 - smoothstep(0.25, 0.72, aaH);
                vec3 troughCol = vec3(0.55, 0.45, 0.38);
                vec3 boxLeaf = mix(vec3(0.20, 0.39, 0.18), vec3(0.32, 0.51, 0.24), rimH2(vec2(uBay, uFl + 13.0)));
                float trK = inBoxX * troughY * boxFade;
                float lfK = inBoxX * bushY * boxFade;
                albedo = mix(albedo, troughCol, trK * 0.85);
                albedo = mix(albedo, boxLeaf, lfK * 0.88);
                rimWallEm *= 1.0 - lfK * 0.75;
                rimGlassK *= 1.0 - lfK;
              }

              // Green trellis columns: 1 every 6-10 bays, strictly on even bay boundaries (between units), 6-15 floors tall
              float grpIdx = floor(bayPos / 8.0);
              float bestTrelDist = 99.0;
              float bestTrelGrp = 0.0;
              float nGrps = float(RIM_NB_C) * 0.125;
              for (int dg = 0; dg <= 1; dg++) {
                float g = grpIdx + float(dg);
                float gWrap = mod(g, nGrps);
                float gOff = step(0.5, rimH1(vec2(gWrap, 317.0))) * 2.0; // 0 or 2 -> even boundary, spacing 6/8/10 bays
                float bLine = g * 8.0 + gOff;
                float dBays = abs(bayPos - bLine);
                if (dBays < bestTrelDist) {
                  bestTrelDist = dBays;
                  bestTrelGrp = gWrap;
                }
              }
              float trelX = bestTrelDist * BAY_W_C;
              if (trelX < 0.34 && upright > 0.5) {
                float distAirM = min(ang, 6.28318530718 - ang) * RG_C;
                float modFinM = abs(mod(ang + (6.28318530718 / 64.0), 6.28318530718 / 32.0) - (6.28318530718 / 64.0)) * RG_C;
                float notFin = step(${(AIR_HALF_W + 6.0).toFixed(1)}, distAirM) * step(9.5, modFinM);
                float tStart = 4.0 + floor(rimH2(vec2(bestTrelGrp, 19.0)) * 18.0);
                float tLen = 6.0 + floor(rimH3(vec2(bestTrelGrp, 43.0)) * 10.0);
                float tEnd = min(tStart + tLen, float(RIM_NF_C) - 0.5);
                float tInY = step(tStart, fl) * step(fl, tEnd) * notFin;
                if (tInY > 0.5) {
                  float taper = smoothstep(tStart, tStart + 0.65, fl) * (1.0 - smoothstep(tEnd - 0.75, tEnd, fl));
                  // Slim metal/timber trellis rails & horizontal rungs (readable up close, faded cleanly at distance)
                  float vRail = (1.0 - smoothstep(0.012, 0.025, abs(trelX - 0.20)))
                              + (1.0 - smoothstep(0.008, 0.018, trelX));
                  float hRung = (1.0 - smoothstep(0.035, 0.085, abs(fract(h * 2.40) - 0.5))) * step(trelX, 0.21);
                  float trelFrame = clamp(max(vRail, hRung), 0.0, 1.0) * fineFade;
                  albedo = mix(albedo, vec3(0.30, 0.27, 0.23), trelFrame * 0.75);

                  // Clustered climbing leaves clinging to the trellis
                  float n1 = sin(h * 5.2 + bestTrelGrp * 11.3);
                  float n2 = sin(h * 11.7 - trelX * 16.0 + bestTrelGrp * 7.1);
                  float n3 = cos(h * 22.0 + trelX * 28.0 + bestTrelGrp * 3.7);
                  float leafN = n1 * 0.45 + n2 * 0.35 + n3 * 0.20;
                  float leafEdge = (0.14 + 0.11 * clamp(leafN * 0.5 + 0.5, 0.0, 1.0)) * taper;
                  float leafNear = (1.0 - smoothstep(leafEdge - 0.025, leafEdge + 0.035 + aaW * 0.12, trelX))
                                 * smoothstep(-0.32, 0.22, leafN + 0.35 * taper);
                  float leafFar = (1.0 - smoothstep(0.12, 0.26 + aaW * 0.30, trelX)) * taper * 0.52 * (1.0 - aaW * 0.55);
                  float trelPlant = mix(leafFar, leafNear, fineFade);
                  vec3 trelLeafCol = mix(vec3(0.15, 0.31, 0.14), vec3(0.30, 0.48, 0.22), clamp(leafN * 0.5 + 0.55, 0.0, 1.0));
                  albedo = mix(albedo, trelLeafCol, trelPlant * 0.90);
                  rimWallEm *= 1.0 - trelPlant * 0.75;
                  rimGlassK *= 1.0 - trelPlant;
                }
              }
            }

            // Horizontal soffits / floors inside recessed sky streets & plazas
            if (upright < 0.5) {
              albedo = vRimN.y > 0.0 ? vec3(0.68, 0.64, 0.58) : vec3(0.46, 0.38, 0.30);
              rimWallEm = vec3(0.0);
              rimGlassK = 0.0;
            }

            diffuseColor.rgb *= albedo;
          }`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.14, rimGlassK * (1.0 - rimAA));`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            vec3 em = rimWallEm;
            // (Claude 12-09) kill the night "white wall": windows seen edge-on or up close no longer blow out
            float rimNdv = abs(dot(normalize(normal), normalize(vViewPosition)));
            em *= mix(0.06, 1.0, smoothstep(0.03, 0.35, rimNdv));
            em *= mix(0.22, 1.0, smoothstep(25.0, 450.0, vHzD));
            totalEmissiveRadiance += em;
          }`);
    };
    rimWallMat.customProgramCacheKey = () => "rimWallHomesV2";
  }

  // Far rim wall: 160-segment cylinder covering yProm..yTop (640 tris, 1 DC)
  {
    const b = makeBuilder();
    b.addBand(RG, yProm, RG, yTop, 160, 0, PI2, false, 0, 1);
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, farGroup);
  }

  // Mid/Near upper rim wall: 384-segment revolved wall with 3 real 4 m recessed sky streets
  {
    const b = makeBuilder();
    const prof = [[RG, yProm + PLAZA_H]];
    for (const sf of SKY_FLOORS) {
      const y0 = yProm + sf * FLOOR_H;
      const y1 = y0 + FLOOR_H;
      if (y1 < yTop - 2) {
        prof.push([RG, y0], [RG - 4.0, y0], [RG - 4.0, y1], [RG, y1]);
      }
    }
    prof.push([RG, yTop]);
    for (let i = 0; i < prof.length - 1; i++) {
      b.addBand(prof[i][0], prof[i][1], prof[i + 1][0], prof[i + 1][1], 384, 0, PI2, false, 0, 1);
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }

  // Mid/Near bottom 3 floors with 32 real 20 m recessed plazas (±80 m at each fin)
  {
    const b = makeBuilder();
    const y0 = yProm, y1 = yProm + PLAZA_H;
    const rIn = RG - 20.0;
    const pHalfA = 80.0 / RG; // ±80 m either side of each fin
    for (let i = 0; i < N_FINS; i++) {
      const aFin = i * FIN_STEP;
      const a0 = aFin - pHalfA;
      const a1 = aFin + pHalfA;
      const aNext0 = (i + 1) * FIN_STEP - pHalfA;
      // Recessed plaza back wall at r = RG - 20 (6 segments)
      b.addBand(rIn, y0, rIn, y1, 6, a0, a1, false);
      // Plaza floor slab at y0 (upward normal: from RG inward to rIn)
      b.addBand(RG, y0, rIn, y0, 6, a0, a1, false);
      // Plaza ceiling soffit at y1 (downward normal: from rIn outward to RG)
      b.addBand(rIn, y1, RG, y1, 6, a0, a1, false);
      // Side return walls at a0 (faces +tan) and a1 (faces -tan)
      b.addQuad(ptAt(RG, y0, a0), ptAt(rIn, y0, a0), ptAt(rIn, y1, a0), ptAt(RG, y1, a0));
      b.addQuad(ptAt(rIn, y0, a1), ptAt(RG, y0, a1), ptAt(RG, y1, a1), ptAt(rIn, y1, a1));
      // Normal outer shopfront wall between plazas at r = RG (10 segments)
      b.addBand(RG, y0, RG, y1, 10, a1, aNext0, false);
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }
```

---

### Block 2 — Balcony Block (`// Compact reusable geometries for near wall detail` down to just before `PER-FRAME UPDATE`)

```js
  // Compact reusable geometries for near wall detail
  const slabGeo = (() => {
    const b = makeBuilder();
    b.addBox(0.5, 0.13, 0, 1.0, 0.26, 1.0); // extends outward from x=0 to x=1, 0.26 m thick
    return b.finish();
  })();
  const railGeo = (() => {
    const b = makeBuilder();
    // Slim metal top handrail (front + side returns) and slim outer corner posts
    b.addBox(0.97, 0.98, 0, 0.036, 0.055, 1.0);
    b.addBox(0.50, 0.98, 0.492, 1.0, 0.055, 0.012);
    b.addBox(0.50, 0.98, -0.492, 1.0, 0.055, 0.012);
    b.addBox(0.97, 0.49, 0.492, 0.032, 0.96, 0.011);
    b.addBox(0.97, 0.49, -0.492, 0.032, 0.96, 0.011);
    return b.finish();
  })();
  const glassRailGeo = (() => {
    const b = makeBuilder();
    // Slim translucent glass balustrade panels (front + left + right)
    b.addQuad([0.97, 0.02, 0.49], [0.97, 0.02, -0.49], [0.97, 0.95, -0.49], [0.97, 0.95, 0.49]);
    b.addQuad([0.04, 0.02, 0.49], [0.97, 0.02, 0.49], [0.97, 0.95, 0.49], [0.04, 0.95, 0.49]);
    b.addQuad([0.97, 0.02, -0.49], [0.04, 0.02, -0.49], [0.04, 0.95, -0.49], [0.97, 0.95, -0.49]);
    return b.finish();
  })();
  const plantGeo = (() => {
    const b = makeBuilder();
    // Low planter sitting on slab along rail (~0.40 m total height)
    b.addBox(0, 0.11, 0, 0.34, 0.22, 1.0);
    b.addBox(0.01, 0.30, 0, 0.40, 0.20, 0.98);
    return b.finish();
  })();
  const skyPropGeo = (() => {
    const b = makeBuilder();
    // Planter box + small leafy canopy on sky street
    b.addBox(0, 0.35, 0, 1.1, 0.7, 2.6);
    b.addBox(0, 1.45, 0, 1.5, 1.5, 2.1);
    return b.finish();
  })();

  const balcGlassMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xb8cfd9,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  }), "rimBalcGlass", kU);

  const MAX_BALC = Math.max(MAX_SLAB, 3600);
  const balcSlabIM = new THREE.InstancedMesh(slabGeo, balcSlabMat, MAX_BALC);
  const balcRailIM = new THREE.InstancedMesh(railGeo, balcRailMat, MAX_BALC);
  const balcGlassIM = new THREE.InstancedMesh(glassRailGeo, balcGlassMat, MAX_BALC);
  const planterIM = new THREE.InstancedMesh(plantGeo, planterMat, MAX_BALC);
  const skyPropIM = new THREE.InstancedMesh(skyPropGeo, planterMat, MAX_SKY);

  // Pre-initialize instanceColor buffers so title-screen warm-up compiles USE_INSTANCING_COLOR
  {
    const initM = new THREE.Matrix4().makeScale(0, 0, 0);
    const initC = new THREE.Color(0xd8d0c4);
    for (const [im, maxN, hasColor] of [
      [balcSlabIM, MAX_BALC, true],
      [balcRailIM, MAX_BALC, true],
      [balcGlassIM, MAX_BALC, false],
      [planterIM, MAX_BALC, true],
      [skyPropIM, MAX_SKY, true],
    ]) {
      for (let i = 0; i < maxN; i++) {
        im.setMatrixAt(i, initM);
        if (hasColor) im.setColorAt(i, initC);
      }
      im.instanceMatrix.needsUpdate = true;
      if (hasColor) im.instanceColor.needsUpdate = true;
      addRim(im, 0, nearWallGroup);
    }
  }

  // Pre-allocated scratch objects for zero-allocation incremental rebuilds
  const _m4 = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _eu = new THREE.Euler();
  const _p = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const _c = new THREE.Color();
  const _warmSlab = new THREE.Color(0xd9d2c5);
  const _warmStone = new THREE.Color(0xc9c1b3);
  const _railBase = new THREE.Color(0x5b5d60);
  const _leafA = new THREE.Color(0x366033);
  const _leafB = new THREE.Color(0x4e7942);

  const HALF_SPAN_BAYS = 84; // ±462 m = 924 m arc around camera
  const N_WALL_FLOORS = RIM_NF;

  const pool = {
    lastAng: 999,
    active: false,
    step: 0,
    startBay: 0,
    nSlab: 0, nRail: 0, nGlass: 0, nPlant: 0, nSky: 0,
  };

  const startPoolRebuild = (camAng) => {
    const aNorm = ((camAng % PI2) + PI2) % PI2;
    pool.lastAng = aNorm;
    pool.startBay = Math.round((aNorm / PI2) * RIM_NB) - HALF_SPAN_BAYS;
    pool.step = 0;
    pool.nSlab = pool.nRail = pool.nGlass = pool.nPlant = pool.nSky = 0;
    pool.active = true;
  };

  const stepPoolRebuild = (maxBays) => {
    const total = HALF_SPAN_BAYS * 2 + 1;
    const end = Math.min(total, pool.step + maxBays);
    for (let s = pool.step; s < end; s++) {
      const bay = ((pool.startBay + s) % RIM_NB + RIM_NB) % RIM_NB;

      // Recessed sky-street props placed at every even bay (preserves existing 11 m spacing & count)
      if ((bay & 1) === 0 && !rimBayInFin(bay)) {
        const aSky = ((bay + 1.0) / RIM_NB) * PI2;
        const caS = Math.cos(aSky), saS = Math.sin(aSky);
        _eu.set(0, aSky, 0);
        _q.setFromEuler(_eu);
        const colKey = bay >> 1;
        for (let k = 0; k < SKY_FLOORS.length; k++) {
          const fl = SKY_FLOORS[k];
          if (fl >= N_WALL_FLOORS) continue;
          if (pool.nSky < MAX_SKY && rimHash01(colKey, fl, 301) < 0.72) {
            const y = yProm + fl * FLOOR_H;
            const rSky = RG - 1.6;
            _p.set(rSky * caS, y + 0.05, -rSky * saS);
            const sc = 0.85 + rimHash01(colKey + 7, fl, 307) * 0.45;
            _s.set(sc, sc, sc);
            _m4.compose(_p, _q, _s);
            skyPropIM.setMatrixAt(pool.nSky, _m4);
            _c.copy(_leafA).lerp(_leafB, rimHash01(colKey, fl + 99, 311));
            skyPropIM.setColorAt(pool.nSky, _c);
            pool.nSky++;
          }
        }
      }

      // Walk home units from the shared layout table (origin cells only)
      for (let fl = 3; fl < N_WALL_FLOORS; fl++) {
        if (!rimIsHomeFloor(fl)) continue;
        const idx = (fl * RIM_NB + bay) * 4;
        const anchor = rimLayoutData[idx + 2];
        if (anchor !== 1) continue; // skip non-origin halves of wide / double-height units

        const balcType = rimLayoutData[idx + 1];
        if (balcType === 0) continue;

        const unitType = rimLayoutData[idx + 0];
        const isWide = unitType === 2;
        const unitW = isWide ? RIM_BAY_W * 2.0 : RIM_BAY_W;
        const depth = balcType === 2 ? 2.4 : 1.6;

        // Exact angular center of this unit (1-bay or 2-bay wide)
        const a = (((bay + (isWide ? 1.0 : 0.5)) / RIM_NB) * PI2) % PI2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const sec = Math.floor((a / PI2) * N_FINS) % N_FINS;
        const secCol = secColors[sec];
        const y = yProm + fl * FLOOR_H;
        const hCol = rimHash01(bay, fl, 401);

        _eu.set(0, a, 0);
        _q.setFromEuler(_eu);

        // 1. Balcony slab (full unit width, tucked 0.12 m into wall chord so it never floats)
        if (pool.nSlab < MAX_BALC) {
          _p.set((RG - 0.12) * ca, y, -(RG - 0.12) * sa);
          _s.set(depth + 0.12, 1.0, unitW - 0.04);
          _m4.compose(_p, _q, _s);
          balcSlabIM.setMatrixAt(pool.nSlab, _m4);
          _c.copy(_warmSlab).lerp(_warmStone, hCol * 0.45);
          balcSlabIM.setColorAt(pool.nSlab, _c);
          pool.nSlab++;
        }

        // 2. Slim top handrail + outer corner posts
        if (pool.nRail < MAX_BALC) {
          _p.set((RG - 0.02) * ca, y + 0.26, -(RG - 0.02) * sa);
          _s.set(depth + 0.02, 1.0, unitW - 0.04);
          _m4.compose(_p, _q, _s);
          balcRailIM.setMatrixAt(pool.nRail, _m4);
          _c.copy(_railBase).lerp(secCol, 0.18);
          balcRailIM.setColorAt(pool.nRail, _c);
          pool.nRail++;
        }

        // 3. Slim translucent glass balustrade
        if (pool.nGlass < MAX_BALC) {
          _p.set((RG - 0.02) * ca, y + 0.26, -(RG - 0.02) * sa);
          _s.set(depth + 0.02, 1.0, unitW - 0.04);
          _m4.compose(_p, _q, _s);
          balcGlassIM.setMatrixAt(pool.nGlass, _m4);
          pool.nGlass++;
        }

        // 4. Low planter (~0.40 m tall) sitting directly on the slab along the front rail
        if (pool.nPlant < MAX_BALC) {
          const rPl = RG + depth - 0.30;
          _p.set(rPl * ca, y + 0.26, -rPl * sa);
          _s.set(1.0, 1.0, unitW - 0.16);
          _m4.compose(_p, _q, _s);
          planterIM.setMatrixAt(pool.nPlant, _m4);
          _c.copy(_leafA).lerp(_leafB, rimHash01(bay, fl, 409));
          planterIM.setColorAt(pool.nPlant, _c);
          pool.nPlant++;
        }
      }
    }
    pool.step = end;
    if (pool.step >= total) {
      pool.active = false;
      balcSlabIM.count = pool.nSlab;
      balcRailIM.count = pool.nRail;
      balcGlassIM.count = pool.nGlass;
      planterIM.count = pool.nPlant;
      skyPropIM.count = pool.nSky;
      balcSlabIM.instanceMatrix.needsUpdate = true;
      balcSlabIM.instanceColor.needsUpdate = true;
      balcRailIM.instanceMatrix.needsUpdate = true;
      balcRailIM.instanceColor.needsUpdate = true;
      balcGlassIM.instanceMatrix.needsUpdate = true;
      planterIM.instanceMatrix.needsUpdate = true;
      planterIM.instanceColor.needsUpdate = true;
      skyPropIM.instanceMatrix.needsUpdate = true;
      skyPropIM.instanceColor.needsUpdate = true;
    }
  };

  // Seed initial near slice around angle 0 at build time so warm-up sees real instances
  startPoolRebuild(0);
  stepPoolRebuild(HALF_SPAN_BAYS * 2 + 1);
```

---

### Short Separate Find/Replace

1. **In the omitted section just above `// Compact reusable geometries for near wall detail`** — delete `frameMat` and `MAX_FRAME` (Rule D). (Block 2 already safeguards capacity via `MAX_BALC = Math.max(MAX_SLAB, 3600)`, so `MAX_SLAB` / `MAX_RAIL` / `MAX_PLANT` do not need to be touched unless you also want to clean them up to `3600`.)
   - Delete the `const frameMat = ...;` declaration.
   - Delete the `const MAX_FRAME = ...;` declaration.

2. **In `PER-FRAME UPDATE`** (keeps incremental rebuild at ~7 frames for 169 bays):
   - Find:
     ```js
     stepPoolRebuild(16); // <= ~0.4 ms per frame, spread across ~7 frames
     ```
   - Replace:
     ```js
     stepPoolRebuild(24); // <= ~0.4 ms per frame, spread across ~7 frames
     ```

---

### Summary & Performance

- **Shared layout table**: Added a deterministic integer-hashed `RIM_NB × RIM_NF` (`2856 × 38`) `RGBA8` `DataTexture` (`NearestFilter`, no mipmaps) at the top of section 1 storing unit type (`R`), balcony type (`G`), anchor flags (`B`), and reserved `0` (`A`). Both the wall shader (`texelFetch`) and near balcony pool read this single table so 3D balconies, painted far balcony hints, overhang shadows, and interior rooms align exactly with zero popping.
- **Balconies & frames**: Deleted `frameGeo` / `winFrameIM` (and `frameMat` / `MAX_FRAME` via find/replace) so no dark frame ever crosses a window. Balconies are now full unit width (1 bay or 2-bay wide, lower floor only on double-height), arranged in gently staggered 2–6 floor runs with 1–3 floor gaps (~60% coverage), 1.6 m standard / 2.4 m deep, each with slab + slim metal top rail + translucent glass balustrade + 0.40 m low planter resting on the slab along the rail.
- **Greenery & FOR RENT**: Replaced random vertical vine smears with slim trellis columns carrying climbing plants every 6–10 bays strictly on even bay boundaries (never splitting wide units or crossing windows) running 6–15 floors, plus sill window boxes under ~42% of non-balcony windows. Reduced `FOR RENT` to ~2% with 8-neighbour exclusion so two never sit next to each other.
- **Calm night & far view**: Shifted home lights to mostly 2700–3000 K warm whites with a few neutral/cool whites, cut screen rooms to 1 in 8 with gentle desaturated cinema tones and soft room bounce, made gaming/VR RGB strips rare and subtle, and dimmed greenhouse grow lights. Faded mullions, frames, and signs smoothly by 120–125 m to eliminate far-view speckle while preserving floor bands and bay rhythm.
- **Performance (estimates)**: Near draw calls unchanged (**5 DCs before -> 5 DCs after**: deleted `winFrameIM`, added `balcGlassIM`; wall DCs unchanged). Near instanced triangles: **~221k before -> ~275k after** (~2650 balconies across ±462 m; 6-tri glass balustrades). Estimated GPU cost: **High ~1.1–1.5 ms -> ~1.1–1.4 ms**, **Ultra ~2.2–2.9 ms -> ~2.1–2.8 ms** (replacing per-fragment trig hashes and vine noise with two L1-cached `texelFetch` reads offsets the slight triangle increase). Everything requested is implemented with no omissions.
</pasted_content id="343d">
