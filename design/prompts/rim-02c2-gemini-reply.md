

<pasted_content id="343d">
# Rim Home Shader Code

---

## You

[Attachment: Paste December 10, 2026 - 12:59PM]

[Attachment: head-120-night.png]

[Attachment: head-320-day.png]

[Attachment: head-120-day.png]

---

## AI Studio

### Block 1 — Section 1 (`// 1. RIM-HOME WALL SHADER + GEOMETRY` to just before `// 2. SECOND GLASS CANOPY`)

```js
  // ============================================================================
  // 1. RIM-HOME WALL SHADER + GEOMETRY (Far + Mid with 3D Sky Streets & Plazas)
  // ============================================================================
  const homesNew = !(typeof location !== "undefined" && /(?:[?&])homes=0(?:&|$)/.test(location.search));

  // ---------- Rotunda Landmarks (15 giant round courts at even lift cores i = 2, 4, ..., 30) ----------
  const ROT_COUNT = 15;
  const ROT_R = 55.0;                                       // 110 m diameter circular drum
  const ROT_BACK = 35.0;                                    // center 35 m behind facade (reaches 90 m back)
  const ROT_CR = RG - ROT_BACK;                             // center radius (2465 m)
  const ROT_HALF_A = Math.acos((RG * RG + ROT_CR * ROT_CR - ROT_R * ROT_R) / (2 * RG * ROT_CR)); // ~85.5 m mouth
  const ROT_SKY_R = RG - 4.0;
  const ROT_HALF_A_SKY = Math.acos((ROT_SKY_R * ROT_SKY_R + ROT_CR * ROT_CR - ROT_R * ROT_R) / (2 * ROT_SKY_R * ROT_CR));
  const ROT_PHI_OPEN = Math.atan2(RG * Math.sin(ROT_HALF_A), RG * Math.cos(ROT_HALF_A) - ROT_CR);
  const ROT_SWEEP = PI2 - 2 * ROT_PHI_OPEN;                 // ~258 deg curved inner wall
  const ROT_FACETS = 45;                                    // ~5.50 m per flat facet
  const ROT_FACET_W = (ROT_R * ROT_SWEEP) / ROT_FACETS;

  // ---------- Shared Rim Layout Table (NB bays x NF floors, RGBA8) ----------
  // R = unit type (0 std, 1 double-height, 2 wide, 3 greenhouse, 4 empty/for-rent, 5 reno, 6 workshop)
  // G = balcony type (0 none, 1 standard 1.6 m, 2 deep 2.4 m)
  // B = anchor flags (1 = unit origin, 2 = wide right half, 4 = double-height upper half, 0 = non-home)
  // A = 0 normal facade, 1..15 = claimed by rotunda (id + 1)
  const RIM_NB = Math.round((PI2 * RG) / 5.5);
  const RIM_BAY_W = (PI2 * RG) / RIM_NB;
  const RIM_NF = Math.ceil(wallH / FLOOR_H);
  const RIM_FULL_NF = Math.floor(wallH / FLOOR_H);
  const ROT_CEIL_FL = Math.min(30, RIM_FULL_NF - 2);        // floor 30 (~99 m, ~80% wallH; floor 31 runs above)
  const yRotCeil = yProm + ROT_CEIL_FL * FLOOR_H;

  const ROTUNDAS = [];
  for (let rIdx = 0; rIdx < ROT_COUNT; rIdx++) {
    const finIdx = (rIdx + 1) * 2;                          // i = 2, 4, ..., 30 (skips airlock 0)
    const aCenter = finIdx * FIN_STEP;
    const ux = Math.cos(aCenter), uz = -Math.sin(aCenter);  // outward radial (+r)
    const tx = -Math.sin(aCenter), tz = -Math.cos(aCenter); // +CCW tangent (+a)
    const cx = ROT_CR * ux, cz = ROT_CR * uz;
    const pts = [];
    for (let f = 0; f <= ROT_FACETS; f++) {
      const phi = (PI2 - ROT_PHI_OPEN) - (f / ROT_FACETS) * ROT_SWEEP;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      pts.push([cx + ROT_R * (cp * ux + sp * tx), cz + ROT_R * (cp * uz + sp * tz)]);
    }
    ROTUNDAS.push({
      id: rIdx, finIdx, aCenter, a0: aCenter - ROT_HALF_A, a1: aCenter + ROT_HALF_A,
      cx, cz, ux, uz, tx, tz, pts,
    });
  }

  // Walking helper: returns plaza floor height (yProm) if world (x, z) is inside a rotunda, else null
  const rotundaFloorAt = (x, z) => {
    const cu = x * D.x + z * D.y;
    const cv = x * P.x + z * P.y;
    const rSq = cu * cu + cv * cv;
    const rMin = ROT_CR - ROT_R;
    const rMax = RG + 2.0;
    if (rSq < rMin * rMin || rSq > rMax * rMax) return null;
    const ang = ((Math.atan2(-cv, cu) % PI2) + PI2) % PI2;
    const slot = Math.round(ang / (2 * FIN_STEP)) % 16;
    if (slot === 0) return null;
    const rot = ROTUNDAS[slot - 1];
    const dx = cu - rot.cx, dz = cv - rot.cz;
    const rWalk = ROT_R - 0.8;
    return (dx * dx + dz * dz <= rWalk * rWalk) ? yProm : null;
  };

  const rimIntHash = (x, y, salt = 0) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };
  const rimHash01 = (x, y, salt = 0) => rimIntHash(x, y, salt) / 4294967296;

  const rimIsHomeFloor = (fl) => fl >= 3 && fl !== 11 && fl !== 21 && fl !== 31 && fl < RIM_NF;
  const rotIsHomeFloor = (fl) => fl >= 3 && fl !== 11 && fl !== 21 && fl < ROT_CEIL_FL;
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

    // Pass 0: Claim rotunda opening cells in channel A (rotId + 1) so facade shader & balconies skip them
    for (let rIdx = 0; rIdx < ROT_COUNT; rIdx++) {
      const rot = ROTUNDAS[rIdx];
      const bMin = Math.floor((rot.a0 / PI2) * RIM_NB);
      const bMax = Math.floor((rot.a1 / PI2) * RIM_NB);
      for (let fl = 0; fl < ROT_CEIL_FL; fl++) {
        for (let b = bMin; b <= bMax; b++) {
          const bw = ((b % RIM_NB) + RIM_NB) % RIM_NB;
          rimLayoutData[cellIdx(bw, fl) + 3] = rIdx + 1;
        }
      }
    }

    // Pass 1: Double-height units (~10% of home cells, clean pairs that never cross shops/sky streets/top/rotundas)
    const dblLowFloors = [];
    for (const [f0, f1] of [[3, 10], [12, 19], [22, 29], [32, RIM_FULL_NF - 1]]) {
      for (let fl = f0; fl + 1 <= f1; fl += 2) dblLowFloors.push(fl);
    }
    for (let b = 0; b < RIM_NB; b++) {
      for (let i = 0; i < dblLowFloors.length; i++) {
        const fl = dblLowFloors[i];
        const i0 = cellIdx(b, fl);
        const i1 = cellIdx(b, fl + 1);
        if (rimLayoutData[i0 + 3] !== 0 || rimLayoutData[i1 + 3] !== 0) continue;
        if (rimHash01(b, fl, 11) < 0.11) {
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
        if (rimLayoutData[i0 + 3] !== 0 || rimLayoutData[i1 + 3] !== 0) continue;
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
        if (rimLayoutData[idx + 3] !== 0) continue;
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
          if (rimIsHomeFloor(f) && yProm + f * FLOOR_H + 1.5 <= yTop && rimLayoutData[cellIdx(b, f) + 3] === 0) {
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
        if (rimLayoutData[idx + 3] !== 0) {
          rimLayoutData[idx + 1] = 0;
          continue;
        }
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

  // ---------- Rotunda Inner-Wall Layout Table (15 * 45 facets x ROT_CEIL_FL floors, RGBA8) ----------
  const ROT_W = ROT_COUNT * ROT_FACETS;
  const rotLayoutData = new Uint8Array(ROT_W * ROT_CEIL_FL * 4);
  {
    const rIdxOf = (rId, f, fl) => (fl * ROT_W + rId * ROT_FACETS + f) * 4;
    const rDblFloors = [];
    for (const [f0, f1] of [[3, 10], [12, 19], [22, ROT_CEIL_FL - 1]]) {
      for (let fl = f0; fl + 1 <= f1; fl += 2) rDblFloors.push(fl);
    }

    for (let rId = 0; rId < ROT_COUNT; rId++) {
      // Pass 1: Double-height units
      for (let f = 0; f < ROT_FACETS; f++) {
        const seedX = rId * ROT_FACETS + f + 5000;
        for (let i = 0; i < rDblFloors.length; i++) {
          const fl = rDblFloors[i];
          if (rimHash01(seedX, fl, 11) < 0.11) {
            const i0 = rIdxOf(rId, f, fl);
            const i1 = rIdxOf(rId, f, fl + 1);
            rotLayoutData[i0 + 0] = 1;
            rotLayoutData[i0 + 2] = 1;
            rotLayoutData[i1 + 0] = 1;
            rotLayoutData[i1 + 2] = 4;
          }
        }
      }

      // Pass 2: Wide 2-facet units (keep jaw facets 0 and 44 single-bay)
      for (let fl = 3; fl < ROT_CEIL_FL; fl++) {
        if (!rotIsHomeFloor(fl)) continue;
        for (let f = 2; f + 1 < ROT_FACETS - 1; f += 2) {
          const i0 = rIdxOf(rId, f, fl);
          const i1 = rIdxOf(rId, f + 1, fl);
          if (rotLayoutData[i0 + 2] !== 0 || rotLayoutData[i1 + 2] !== 0) continue;
          if (rimHash01(rId * ROT_FACETS + f + 5000, fl, 23) < 0.075) {
            rotLayoutData[i0 + 0] = 2;
            rotLayoutData[i0 + 2] = 1;
            rotLayoutData[i1 + 0] = 2;
            rotLayoutData[i1 + 2] = 2;
          }
        }
      }

      // Pass 3: Single-facet home units
      for (let fl = 3; fl < ROT_CEIL_FL; fl++) {
        if (!rotIsHomeFloor(fl)) continue;
        for (let f = 0; f < ROT_FACETS; f++) {
          const idx = rIdxOf(rId, f, fl);
          if (rotLayoutData[idx + 2] !== 0) continue;
          rotLayoutData[idx + 2] = 1;
          const r = rimHash01(rId * ROT_FACETS + f + 5000, fl, 37);
          if (r < 0.065) {
            rotLayoutData[idx + 0] = 3; // greenhouse
          } else if (r < 0.090) {
            let hasRentNbr = false;
            for (let df = -1; df <= 1 && !hasRentNbr; df++) {
              const nf = fl + df;
              if (nf < 3 || nf >= ROT_CEIL_FL) continue;
              for (let db = -1; db <= 1; db++) {
                const nb = f + db;
                if ((df === 0 && db === 0) || nb < 0 || nb >= ROT_FACETS) continue;
                if (rotLayoutData[rIdxOf(rId, nb, nf)] === 4) {
                  hasRentNbr = true;
                  break;
                }
              }
            }
            rotLayoutData[idx + 0] = hasRentNbr ? 0 : 4;
          } else if (r < 0.122) {
            rotLayoutData[idx + 0] = 5; // renovation
          } else if (r < 0.146) {
            rotLayoutData[idx + 0] = 6; // workshop
          } else {
            rotLayoutData[idx + 0] = 0; // standard
          }
        }
      }

      // Pass 4: Stacked balcony runs on inner facets (skip jaw facets 0 & 44 so nothing clips at mouth)
      for (let f = 1; f < ROT_FACETS - 1; f++) {
        const seedX = rId * ROT_FACETS + f + 5000;
        const stagger = ((f * 2) % 6) + (rimIntHash(seedX, 0, 53) & 1);
        let fl = 3 - stagger;
        let step = 0;
        while (fl < ROT_CEIL_FL) {
          const rRun = rimIntHash(seedX, step, 61) % 10;
          const runLen = rRun < 2 ? 2 : rRun < 5 ? 3 : rRun < 8 ? 4 : rRun < 9 ? 5 : 6;
          const runBalc = (rimIntHash(seedX, step, 67) % 100) < 68 ? 1 : 2;
          for (let k = 0; k < runLen; k++) {
            const ff = fl + k;
            if (rotIsHomeFloor(ff)) rotLayoutData[rIdxOf(rId, f, ff) + 1] = runBalc;
          }
          const rGap = rimIntHash(seedX, step, 71) % 10;
          const gapLen = rGap < 2 ? 1 : rGap < 6 ? 2 : 3;
          fl += runLen + gapLen;
          step++;
        }
      }

      // Pass 4b: Align balconies on multi-cell units
      for (let fl = 3; fl < ROT_CEIL_FL; fl++) {
        if (!rotIsHomeFloor(fl)) continue;
        for (let f = 0; f < ROT_FACETS; f++) {
          const idx = rIdxOf(rId, f, fl);
          const anc = rotLayoutData[idx + 2];
          if (anc === 4) {
            rotLayoutData[idx + 1] = 0;
          } else if (anc === 2 && f > 0) {
            rotLayoutData[idx + 1] = rotLayoutData[rIdxOf(rId, f - 1, fl) + 1];
          }
        }
      }
    }
  }

  const rotLayoutTex = new THREE.DataTexture(rotLayoutData, ROT_W, ROT_CEIL_FL, THREE.RGBAFormat);
  rotLayoutTex.magFilter = THREE.NearestFilter;
  rotLayoutTex.minFilter = THREE.NearestFilter;
  rotLayoutTex.generateMipmaps = false;
  rotLayoutTex.flipY = false;
  rotLayoutTex.needsUpdate = true;

  // Build 8x4 home interior + clutter atlas (2048x1024 albedo, 1024x512 linear screen/LED mask)
  // [[KEEP buildHomeAtlases]]

  const homeAtlases = homesNew ? buildHomeAtlases() : null;
  const uHomeRoomSize = { value: new THREE.Vector3(4.6, 2.6, 3.2) };

  const rimWallMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.78, metalness: 0.08,
  }), "rimWallBase", kU);

  if (!homesNew) {
    // [[KEEP legacy wall shader]]
  } else {
    // New lived-in homes shader: shared layout table, interior-mapped rooms, calm night lights, rotunda support
    const prev = rimWallMat.onBeforeCompile;
    rimWallMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uCityHour = cityU.uCityHour;
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uSecTex = { value: secTex };
      sh.uniforms.uLayoutTex = { value: rimLayoutTex };
      sh.uniforms.uRotLayoutTex = { value: rotLayoutTex };
      sh.uniforms.uHomeAtlas = { value: homeAtlases.atlasTex };
      sh.uniforms.uHomeMask = { value: homeAtlases.maskTex };
      sh.uniforms.uRoomSize = uHomeRoomSize;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          attribute vec4 aExtra;
          varying vec3 vRimP;
          varying vec3 vRimN;
          varying vec3 vRimW;
          varying vec3 vRimWN;
          varying vec4 vRimExtra;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vRimP = transformed;
          vRimN = normalize(objectNormal);
          vRimW = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vRimWN = normalize(mat3(modelMatrix) * objectNormal);
          vRimExtra = aExtra;`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vRimP;
          varying vec3 vRimN;
          varying vec3 vRimW;
          varying vec3 vRimWN;
          varying vec4 vRimExtra;
          uniform float uCityHour;
          uniform float uNight;
          uniform float uTime;
          uniform sampler2D uSecTex;
          uniform sampler2D uLayoutTex;
          uniform sampler2D uRotLayoutTex;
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
            const int ROT_FACETS_C = ${ROT_FACETS};
            const int ROT_CEIL_FL_C = ${ROT_CEIL_FL};
            const float ROT_CEIL_H_C = ${(ROT_CEIL_FL * FLOOR_H).toFixed(2)};
            const float ROT_HALF_A_C = ${ROT_HALF_A.toFixed(6)};
            const float ROT_FACET_W_C = ${ROT_FACET_W.toFixed(5)};

            float pxW = length(vec2(dFdx(vRimP.x), dFdx(vRimP.z))) + length(vec2(dFdy(vRimP.x), dFdy(vRimP.z)));
            float pxH = abs(dFdx(vRimP.y)) + abs(dFdy(vRimP.y));
            float aaW = clamp(pxW * 0.14, 0.0, 1.0);
            float aaH = clamp(pxH * 0.35, 0.0, 1.0);
            float aa = clamp(max(aaW, aaH), 0.0, 1.0);
            rimAA = aa;

            bool isRotWall  = (vRimExtra.x > 0.5 && vRimExtra.x < 1.5);
            bool isFarWall  = (vRimExtra.x > 1.5 && vRimExtra.x < 2.5);
            bool isRotCeil  = (vRimExtra.x > 2.5 && vRimExtra.x < 3.5);
            bool isRotFloor = (vRimExtra.x > 3.5);

            float ang = atan(-vRimP.z, vRimP.x);
            if (ang < 0.0) ang += 6.28318530718;

            if (isRotCeil) {
              // Clean flat rotunda ceiling with a soft warm cove glow ring along its curved edge at night
              float rNorm = vRimExtra.w;
              vec3 ceilAlb = mix(vec3(0.84, 0.82, 0.78), vec3(0.75, 0.73, 0.69), smoothstep(0.55, 1.0, rNorm));
              float seamFade = 1.0 - smoothstep(0.15, 0.65, aa);
              float ringSeam = (1.0 - smoothstep(0.008, 0.024, abs(fract(rNorm * 4.0) - 0.5))) * seamFade * 0.06;
              ceilAlb *= 1.0 - ringSeam;
              float glowRing = smoothstep(0.89, 0.968, rNorm) * (1.0 - smoothstep(0.986, 1.004, rNorm) * 0.30);
              float glowSoft = smoothstep(0.80, 0.96, rNorm) * 0.22;
              rimWallEm = vec3(1.00, 0.86, 0.64) * (glowRing + glowSoft) * mix(0.05, 1.15, uNight);
              diffuseColor.rgb *= ceilAlb;
            } else if (isRotFloor) {
              // Open stone plaza paving with calm concentric court inlays
              float rNorm = vRimExtra.w;
              float tileFade = 1.0 - smoothstep(0.12, 0.58, aaW);
              float ringG = 1.0 - smoothstep(0.012, 0.032, abs(fract(rNorm * 12.0) - 0.5));
              float tileH = rimH1(vec2(floor(rNorm * 12.0), floor(ang * 360.0)));
              vec3 paveCol = mix(vec3(0.76, 0.73, 0.68), vec3(0.69, 0.66, 0.61), tileH);
              float inlay = max(
                1.0 - smoothstep(0.007, 0.018, abs(rNorm - 0.25)),
                1.0 - smoothstep(0.007, 0.018, abs(rNorm - 0.74))
              );
              paveCol = mix(paveCol, vec3(0.52, 0.49, 0.45), inlay * 0.50);
              paveCol *= 1.0 - ringG * tileFade * 0.07;
              paveCol *= mix(1.0, 0.84, smoothstep(0.92, 1.0, rNorm));
              diffuseColor.rgb *= paveCol;
            } else {
              float rad = length(vRimP.xz);
              float arc = ang * RG_C;
              float h = max(0.0, vRimP.y - Y_PROM);
              float fl = h / FL_H;
              float flIdx = floor(fl);
              float flF = fract(fl);

              // Far wall cylinder (> 3 km): paint the 15 rotunda openings as dark architectural recesses with warm night glow
              bool paintedFarRot = false;
              if (isFarWall) {
                float rotStep = 6.28318530718 / 16.0;
                float rotSlot = floor(ang / rotStep + 0.5);
                float slotMod = mod(rotSlot, 16.0);
                if (slotMod > 0.5 && slotMod < 15.5) {
                  float rotDA = ang - rotSlot * rotStep;
                  if (rotDA > 3.14159265) rotDA -= 6.28318530718;
                  if (rotDA < -3.14159265) rotDA += 6.28318530718;
                  float uRot = rotDA / ROT_HALF_A_C;
                  float vRot = h / ROT_CEIL_H_C;
                  float eU = max(0.014, pxW / (ROT_HALF_A_C * RG_C) * 0.60);
                  float eV = max(0.008, pxH / ROT_CEIL_H_C * 0.60);
                  float inRot = (1.0 - smoothstep(1.0 - eU, 1.0 + eU, abs(uRot)))
                              * (1.0 - smoothstep(1.0 - eV, 1.0 + eV, vRot));
                  if (inRot > 0.5) {
                    float jambShade = smoothstep(0.62, 1.0, abs(uRot));
                    float floorBounce = 1.0 - smoothstep(0.0, 0.24, vRot);
                    float ceilShade = smoothstep(0.76, 1.0, vRot);
                    vec3 recDay = mix(vec3(0.08, 0.10, 0.13), vec3(0.22, 0.21, 0.19), jambShade * 0.55 + floorBounce * 0.35);
                    recDay *= mix(1.0, 0.65, ceilShade);
                    vec3 recNight = vec3(0.022, 0.028, 0.042);
                    vec3 recAlb = mix(recDay, recNight, uNight);

                    float winBand = smoothstep(0.10, 0.14, vRot) * (1.0 - smoothstep(0.95, 0.99, vRot));
                    float innerGlow = (0.38 + 0.62 * (1.0 - abs(uRot) * 0.45)) * winBand;
                    float ceilGlow = smoothstep(0.92, 0.985, vRot) * 0.65;
                    float plazaGlow = (1.0 - smoothstep(0.0, 0.16, vRot)) * 0.55;
                    float br11 = 1.0 - smoothstep(0.006, 0.016, abs(vRot - (11.0 / float(ROT_CEIL_FL_C))));
                    float br21 = 1.0 - smoothstep(0.006, 0.016, abs(vRot - (21.0 / float(ROT_CEIL_FL_C))));
                    float brMask = clamp(br11 + br21, 0.0, 1.0);
                    recAlb = mix(recAlb, vec3(0.56, 0.53, 0.49), brMask * 0.65);

                    float avgL = rimAvgLit(uCityHour);
                    vec3 warmInner = vec3(1.00, 0.80, 0.52) * (innerGlow * (0.28 + avgL * 0.55) + ceilGlow * 0.45 + plazaGlow * 0.40);
                    rimWallEm = warmInner * mix(0.03, 0.62, uNight) * (1.0 - brMask * 0.60);
                    diffuseColor.rgb *= recAlb;
                    paintedFarRot = true;
                  }
                }
              }

              if (!paintedFarRot) {
                float secIdx = isRotWall
                  ? mod(floor(vRimExtra.z + 0.5) * 2.0 + 2.0, 32.0)
                  : floor(ang / (6.28318530718 / 32.0));
                vec3 secCol = texture2D(uSecTex, vec2((secIdx + 0.5) / 32.0, 0.5)).rgb;

                float upright = 1.0 - smoothstep(0.45, 0.72, abs(vRimN.y));
                float isSkyFl = clamp(step(abs(flIdx - 11.0), 0.45) + step(abs(flIdx - 21.0), 0.45) + step(abs(flIdx - 31.0), 0.45), 0.0, 1.0);
                float isShop = 1.0 - step(3.15, fl);
                float isRecessed = isRotWall ? 0.0 : smoothstep(RG_C - 0.8, RG_C - 2.2, rad);

                int bayIdxI;
                float bayIdx;
                float bayF;
                float bayPos = (ang / 6.28318530718) * float(RIM_NB_C);
                int flIdxI = clamp(int(floor(fl)), 0, RIM_NF_C - 1);
                vec4 layRaw;
                int aboveBalc = 0;
                bool isWideRight = false;
                bool isDblUpper = false;
                float uBay;
                float uFl;
                bool isClaimedPier = false;

                if (isRotWall) {
                  // Rotunda curved inner wall: addressed by per-vertex facet coordinate + rotunda id
                  float fPos = clamp(vRimExtra.y, 0.0, float(ROT_FACETS_C) - 0.0001);
                  int fIdxI = int(floor(fPos));
                  int rotIdI = clamp(int(floor(vRimExtra.z + 0.5)), 0, 14);
                  int texX = rotIdI * ROT_FACETS_C + fIdxI;
                  int rFlI = clamp(flIdxI, 0, ROT_CEIL_FL_C - 1);
                  bayIdxI = fIdxI;
                  bayIdx = float(fIdxI);
                  bayF = fract(fPos);
                  layRaw = texelFetch(uRotLayoutTex, ivec2(texX, rFlI), 0);
                  if (rFlI + 1 < ROT_CEIL_FL_C) {
                    aboveBalc = int(floor(texelFetch(uRotLayoutTex, ivec2(texX, rFlI + 1), 0).g * 255.0 + 0.5));
                  }
                  int anc = int(floor(layRaw.b * 255.0 + 0.5));
                  isWideRight = (anc == 2);
                  isDblUpper = (anc == 4);
                  int origFI = isWideRight ? max(fIdxI - 1, 0) : fIdxI;
                  int origFlI = isDblUpper ? max(rFlI - 1, 0) : rFlI;
                  uBay = float(rotIdI * ROT_FACETS_C + origFI) + 5000.0;
                  uFl = float(origFlI);
                } else {
                  // Shared outer facade layout table lookup (exact bay/floor alignment with 3D near balconies)
                  bayIdxI = int(floor(bayPos));
                  if (bayIdxI >= RIM_NB_C) bayIdxI -= RIM_NB_C;
                  if (bayIdxI < 0) bayIdxI += RIM_NB_C;
                  bayIdx = float(bayIdxI);
                  bayF = fract(bayPos);
                  layRaw = texelFetch(uLayoutTex, ivec2(bayIdxI, flIdxI), 0);
                  if (flIdxI + 1 < RIM_NF_C) {
                    aboveBalc = int(floor(texelFetch(uLayoutTex, ivec2(bayIdxI, flIdxI + 1), 0).g * 255.0 + 0.5));
                  }
                  int anc = int(floor(layRaw.b * 255.0 + 0.5));
                  isWideRight = (anc == 2);
                  isDblUpper = (anc == 4);
                  int origBayI = isWideRight ? (bayIdxI == 0 ? RIM_NB_C - 1 : bayIdxI - 1) : bayIdxI;
                  int origFlI = isDblUpper ? max(flIdxI - 1, 0) : flIdxI;
                  uBay = float(origBayI);
                  uFl = float(origFlI);
                  isClaimedPier = (layRaw.a > 0.002);
                }

                int unitType = int(floor(layRaw.r * 255.0 + 0.5));
                int balcType = int(floor(layRaw.g * 255.0 + 0.5));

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

                // Portal jaw piers (claimed boundary bays on mid wall): solid architectural stone framing the opening
                if (isClaimedPier) {
                  albedo *= 0.94;
                  rimWallEm = vec3(0.0);
                } else if (isShop > 0.5 || isSkyFl > 0.5) {
                  // Shopfronts (bottom 3 floors, facade & rotunda base ring) & sky streets
                  float shopArc = isRotWall ? (vRimExtra.y * ROT_FACET_W_C) : arc;
                  float winF = fract(shopArc / 2.75);
                  float winMaskX = step(0.14, winF) * step(winF, 0.86);
                  float winTop = mix(0.82, 0.94, isShop);
                  float winBot = mix(0.24, 0.10, isShop);
                  float winMaskY = step(winBot, flF) * step(flF, winTop);
                  float winMask = mix(winMaskX * winMaskY, 0.42, aa) * upright;
                  albedo = mix(albedo, vec3(0.10, 0.13, 0.17), winMask * 0.78);

                  if (isSkyFl > 0.5) {
                    vec3 skyLeaf = mix(vec3(0.20, 0.44, 0.19), vec3(0.34, 0.56, 0.24), rimH1(vec2(uBay, flIdx)));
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

                    // World-space interior-mapping basis (T = +bay/facet, B = +Y, N = outward wall normal)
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
                            float hasRgb = step(0.65, fract(hCell * 13.7));
                            float rgbPh = uTime * 0.28 + hCell * 12.0 + q2.x * 1.8;
                            vec3 softRgb = mix(vec3(0.72, 0.78, 0.86), 0.68 + 0.22 * cos(rgbPh + vec3(0.0, 2.1, 4.2)), 0.55);
                            accCol = mix(lightCol, softRgb, hasRgb);
                            accGain = mix(0.55, 0.78, hasRgb);
                          } else if (c2 > 19.5 && c2 < 20.5) {
                            accCol = vec3(0.72, 0.84, 0.66);
                            accGain = 0.60;
                          } else if (c2 > 20.5 && c2 < 21.5) {
                            accCol = vec3(1.00, 0.90, 0.72);
                            accGain = 1.15;
                          } else if (c2 > 21.5 && c2 < 22.5) {
                            accCol = vec3(0.92, 0.95, 0.98);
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

                  // Green trellis columns on outer facade: 1 every 6-10 bays, strictly on even bay boundaries, 6-15 floors tall
                  if (!isRotWall) {
                    float grpIdx = floor(bayPos / 8.0);
                    float bestTrelDist = 99.0;
                    float bestTrelGrp = 0.0;
                    float nGrps = float(RIM_NB_C) * 0.125;
                    for (int dg = 0; dg <= 1; dg++) {
                      float g = grpIdx + float(dg);
                      float gWrap = mod(g, nGrps);
                      float gOff = step(0.5, rimH1(vec2(gWrap, 317.0))) * 2.0;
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
                        float vRail = (1.0 - smoothstep(0.012, 0.025, abs(trelX - 0.20)))
                                    + (1.0 - smoothstep(0.008, 0.018, trelX));
                        float hRung = (1.0 - smoothstep(0.035, 0.085, abs(fract(h * 2.40) - 0.5))) * step(trelX, 0.21);
                        float trelFrame = clamp(max(vRail, hRung), 0.0, 1.0) * fineFade;
                        albedo = mix(albedo, vec3(0.30, 0.27, 0.23), trelFrame * 0.75);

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
                }

                // Horizontal soffits / floors inside recessed sky streets & plazas
                if (upright < 0.5) {
                  albedo = vRimN.y > 0.0 ? vec3(0.68, 0.64, 0.58) : vec3(0.46, 0.38, 0.30);
                  rimWallEm = vec3(0.0);
                  rimGlassK = 0.0;
                }

                diffuseColor.rgb *= albedo;
              }
            }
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
    rimWallMat.customProgramCacheKey = () => "rimWallHomesV3";
  }

  // Far rim wall: 160-segment whole cylinder covering yProm..yTop (aExtra.x = 2 paints the 15 rotunda recesses)
  {
    const b = makeBuilder(true);
    b.addBand(RG, yProm, RG, yTop, 160, 0, PI2, false, 0, 1, [2, 0, 0, 0]);
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, farGroup);
  }

  // Mid/Near upper rim wall: arcs between rotundas for floors 3..29 (with sky streets 11 & 21), full ring above yRotCeil
  {
    const b = makeBuilder(true);
    const eWall = [0, 0, 0, 0];
    const dSky = ROT_HALF_A_SKY - ROT_HALF_A;
    const MOUTH_SEGS = 6;

    // 15 solid wall spans between the 15 rotunda mouths (span 14 crosses the airlock at angle 0)
    const solidSpans = [];
    for (let k = 0; k < ROT_COUNT; k++) {
      const aStart = ROTUNDAS[k].a1;
      const aEnd = k + 1 < ROT_COUNT ? ROTUNDAS[k + 1].a0 : ROTUNDAS[0].a0 + PI2;
      const segs = k + 1 < ROT_COUNT ? 22 : 44;
      solidSpans.push([aStart, aEnd, segs]);
    }

    const y11_0 = yProm + 11 * FLOOR_H, y11_1 = y11_0 + FLOOR_H;
    const y21_0 = yProm + 21 * FLOOR_H, y21_1 = y21_0 + FLOOR_H;

    // Below rotunda ceiling (yProm + PLAZA_H .. yRotCeil): solid arcs only, leaving open gaps at all 15 rotundas
    for (const [aStart, aEnd, segs] of solidSpans) {
      b.addBand(RG, yProm + PLAZA_H, RG, y11_0, segs, aStart, aEnd, false, 0, 1, eWall);
      b.addBand(RG, y11_1, RG, y21_0, segs, aStart, aEnd, false, 0, 1, eWall);
      b.addBand(RG, y21_1, RG, yRotCeil, segs, aStart, aEnd, false, 0, 1, eWall);

      // Sky streets 11 & 21 recessed bands trimmed at ROT_HALF_A_SKY so r = RG - 4 never pokes into the rotunda drum
      const s0 = aStart + dSky, s1 = aEnd - dSky;
      for (const [ys0, ys1] of [[y11_0, y11_1], [y21_0, y21_1]]) {
        b.addBand(RG, ys0, ROT_SKY_R, ys0, segs, s0, s1, false, 0, 1, eWall);
        b.addBand(ROT_SKY_R, ys0, ROT_SKY_R, ys1, segs, s0, s1, false, 0, 1, eWall);
        b.addBand(ROT_SKY_R, ys1, RG, ys1, segs, s0, s1, false, 0, 1, eWall);
        // Tiny corner soffit/floor triangles sealing [aStart..s0] and [s1..aEnd] cleanly outside the rotunda circle
        b.addQuad(ptAt(RG, ys0, aStart), ptAt(RG, ys0, s0), ptAt(ROT_SKY_R, ys0, s0), ptAt(RG, ys0, aStart), 0, 0, 1, 1, [0, 1, 0], eWall);
        b.addQuad(ptAt(RG, ys1, aStart), ptAt(ROT_SKY_R, ys1, s0), ptAt(RG, ys1, s0), ptAt(RG, ys1, aStart), 0, 0, 1, 1, [0, -1, 0], eWall);
        b.addQuad(ptAt(RG, ys0, aEnd), ptAt(ROT_SKY_R, ys0, s1), ptAt(RG, ys0, s1), ptAt(RG, ys0, aEnd), 0, 0, 1, 1, [0, 1, 0], eWall);
        b.addQuad(ptAt(RG, ys1, aEnd), ptAt(RG, ys1, s1), ptAt(ROT_SKY_R, ys1, s1), ptAt(RG, ys1, aEnd), 0, 0, 1, 1, [0, -1, 0], eWall);
      }
    }

    // Above rotunda ceiling (yRotCeil .. yTop, including sky street 31): continuous ring matching ceiling mouth arcs
    const profTop = [[RG, yRotCeil]];
    const y31_0 = yProm + 31 * FLOOR_H, y31_1 = y31_0 + FLOOR_H;
    if (y31_1 < yTop - 2) {
      profTop.push([RG, y31_0], [ROT_SKY_R, y31_0], [ROT_SKY_R, y31_1], [RG, y31_1]);
    }
    profTop.push([RG, yTop]);
    for (let p = 0; p < profTop.length - 1; p++) {
      for (const [aStart, aEnd, segs] of solidSpans) {
        b.addBand(profTop[p][0], profTop[p][1], profTop[p + 1][0], profTop[p + 1][1], segs, aStart, aEnd, false, 0, 1, eWall);
      }
      for (let rIdx = 0; rIdx < ROT_COUNT; rIdx++) {
        const rot = ROTUNDAS[rIdx];
        b.addBand(profTop[p][0], profTop[p][1], profTop[p + 1][0], profTop[p + 1][1], MOUTH_SEGS, rot.a0, rot.a1, false, 0, 1, eWall);
      }
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }

  // Mid/Near bottom 3 floors: keep 20 m recessed plazas at airlock & odd fins; open gap at the 15 rotunda fins
  {
    const b = makeBuilder(true);
    const eWall = [0, 0, 0, 0];
    const y0 = yProm, y1 = yProm + PLAZA_H;
    const rIn = RG - 20.0;
    const pHalfA = 80.0 / RG; // ±80 m either side of each non-rotunda fin
    const isRotFin = (i) => i >= 2 && i < N_FINS && (i % 2 === 0);
    for (let i = 0; i < N_FINS; i++) {
      const aFin = i * FIN_STEP;
      const rotHere = isRotFin(i);
      const nextRot = isRotFin(i + 1);
      if (!rotHere) {
        const a0 = aFin - pHalfA;
        const a1 = aFin + pHalfA;
        b.addBand(rIn, y0, rIn, y1, 6, a0, a1, false, 0, 1, eWall);
        b.addBand(RG, y0, rIn, y0, 6, a0, a1, false, 0, 1, eWall);
        b.addBand(rIn, y1, RG, y1, 6, a0, a1, false, 0, 1, eWall);
        b.addQuad(ptAt(RG, y0, a0), ptAt(rIn, y0, a0), ptAt(rIn, y1, a0), ptAt(RG, y1, a0), 0, 0, 1, 1, null, eWall);
        b.addQuad(ptAt(rIn, y0, a1), ptAt(RG, y0, a1), ptAt(RG, y1, a1), ptAt(rIn, y1, a1), 0, 0, 1, 1, null, eWall);
      }
      const segStart = rotHere ? (aFin + ROT_HALF_A) : (aFin + pHalfA);
      const segEnd = (i + 1) * FIN_STEP - (nextRot ? ROT_HALF_A : pHalfA);
      b.addBand(RG, y0, RG, y1, 10, segStart, segEnd, false, 0, 1, eWall);
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }

  // ---------- Rotunda Inner Curved Walls, Plaza Floors, and Separate Flat Ceilings ----------
  {
    const makeRotGeo = () => {
      const pos = [], norm = [], uv = [], extra = [], idx = [];
      const pushV = (p, n, u, v, e) => {
        const id = pos.length / 3;
        pos.push(p[0], p[1], p[2]);
        norm.push(n[0], n[1], n[2]);
        uv.push(u, v);
        extra.push(e[0], e[1], e[2], e[3]);
        return id;
      };
      const addQuadV = (p0, p1, p2, p3, e0, e1, e2, e3, nOpt = null) => {
        let n = nOpt;
        if (!n) {
          const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
          const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          const l = Math.hypot(nx, ny, nz) || 1;
          n = [nx / l, ny / l, nz / l];
        }
        const i0 = pushV(p0, n, 0, 0, e0);
        const i1 = pushV(p1, n, 1, 0, e1);
        const i2 = pushV(p2, n, 1, 1, e2);
        const i3 = pushV(p3, n, 0, 1, e3);
        idx.push(i0, i1, i2, i0, i2, i3);
      };
      const addTriV = (p0, p1, p2, n, e0, e1, e2) => {
        const i0 = pushV(p0, n, 0, 0, e0);
        const i1 = pushV(p1, n, 1, 0, e1);
        const i2 = pushV(p2, n, 0, 1, e2);
        idx.push(i0, i1, i2);
      };
      const finish = () => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        g.setAttribute("aExtra", new THREE.Float32BufferAttribute(extra, 4));
        g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
        return g;
      };
      return { addQuadV, addTriV, finish };
    };

    const gWallFloor = makeRotGeo();
    const gCeil = makeRotGeo();
    const MOUTH_SEGS = 6;

    for (let rIdx = 0; rIdx < ROT_COUNT; rIdx++) {
      const rot = ROTUNDAS[rIdx];
      const pts = rot.pts;

      // 45 flat curved-wall facets facing inward into the rotunda (aExtra = [1, facetPos, rotId, 0])
      for (let f = 0; f < ROT_FACETS; f++) {
        const p0 = [pts[f][0], yProm, pts[f][1]];
        const p1 = [pts[f + 1][0], yProm, pts[f + 1][1]];
        const p2 = [pts[f + 1][0], yRotCeil, pts[f + 1][1]];
        const p3 = [pts[f][0], yRotCeil, pts[f][1]];
        const eL = [1, f, rIdx, 0];
        const eR = [1, f + 1, rIdx, 0];
        gWallFloor.addQuadV(p0, p1, p2, p3, eL, eR, eR, eL);
      }

      // Closed perimeter loop: 46 curved-wall points + 5 interior mouth-arc points along r = RG
      const loop = [];
      for (let f = 0; f <= ROT_FACETS; f++) {
        loop.push([pts[f][0], pts[f][1], 1.0]);
      }
      for (let m = 1; m < MOUTH_SEGS; m++) {
        const aM = rot.a1 - (m / MOUTH_SEGS) * (rot.a1 - rot.a0);
        const mx = RG * Math.cos(aM), mz = -RG * Math.sin(aM);
        const rNorm = Math.hypot(mx - rot.cx, mz - rot.cz) / ROT_R;
        loop.push([mx, mz, rNorm]);
      }

      const cFlr = [rot.cx, yProm, rot.cz];
      const cCeil = [rot.cx, yRotCeil, rot.cz];
      const nUp = [0, 1, 0], nDn = [0, -1, 0];
      const eFlrC = [4, 0, rIdx, 0];
      const eCeilC = [3, 0, rIdx, 0];

      for (let k = 0; k < loop.length; k++) {
        const a = loop[k];
        const b = loop[(k + 1) % loop.length];
        // Floor (upward normal: C -> b -> a)
        gWallFloor.addTriV(
          cFlr, [b[0], yProm, b[1]], [a[0], yProm, a[1]], nUp,
          eFlrC, [4, 0, rIdx, b[2]], [4, 0, rIdx, a[2]]
        );
        // Ceiling (downward normal: C -> a -> b) on its own clean separate mesh
        gCeil.addTriV(
          cCeil, [a[0], yRotCeil, a[1]], [b[0], yRotCeil, b[1]], nDn,
          eCeilC, [3, 0, rIdx, a[2]], [3, 0, rIdx, b[2]]
        );
      }
    }

    addRim(new THREE.Mesh(gWallFloor.finish(), rimWallMat), 0, midGroup);
    const rotCeilMesh = new THREE.Mesh(gCeil.finish(), rimWallMat);
    rotCeilMesh.name = "rotundaCeiling";
    addRim(rotCeilMesh, 0, midGroup);
  }

  // ---------- Sky-Street Bridges (Floors 11 & 21) & Open Plaza Gardens (Grass, Trees, Benches, Lamps) ----------
  {
    const makeVCBuilder = () => {
      const pos = [], norm = [], col = [], idx = [];
      const pushV = (p, n, r, g, b) => {
        const id = pos.length / 3;
        pos.push(p[0], p[1], p[2]);
        norm.push(n[0], n[1], n[2]);
        col.push(r, g, b);
        return id;
      };
      const addQuad = (p0, p1, p2, p3, r, g, b, nOpt = null) => {
        let n = nOpt;
        if (!n) {
          const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
          const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          const l = Math.hypot(nx, ny, nz) || 1;
          n = [nx / l, ny / l, nz / l];
        }
        const i0 = pushV(p0, n, r, g, b);
        const i1 = pushV(p1, n, r, g, b);
        const i2 = pushV(p2, n, r, g, b);
        const i3 = pushV(p3, n, r, g, b);
        idx.push(i0, i1, i2, i0, i2, i3);
      };
      const addBox = (cx, cy, cz, sx, sy, sz, rotY, r, g, b) => {
        const ca = Math.cos(rotY), sa = Math.sin(rotY);
        const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
        const pt = (lx, ly, lz) => [cx + lx * ca + lz * sa, cy + ly, cz - lx * sa + lz * ca];
        const nr = (nx, ny, nz) => [nx * ca + nz * sa, ny, -nx * sa + nz * ca];
        addQuad(pt(hx, -hy, hz), pt(hx, -hy, -hz), pt(hx, hy, -hz), pt(hx, hy, hz), r, g, b, nr(1, 0, 0));
        addQuad(pt(-hx, -hy, -hz), pt(-hx, -hy, hz), pt(-hx, hy, hz), pt(-hx, hy, -hz), r, g, b, nr(-1, 0, 0));
        addQuad(pt(-hx, hy, hz), pt(hx, hy, hz), pt(hx, hy, -hz), pt(-hx, hy, -hz), r, g, b, nr(0, 1, 0));
        addQuad(pt(-hx, -hy, -hz), pt(hx, -hy, -hz), pt(hx, -hy, hz), pt(-hx, -hy, hz), r, g, b, nr(0, -1, 0));
        addQuad(pt(-hx, -hy, hz), pt(hx, -hy, hz), pt(hx, hy, hz), pt(-hx, hy, hz), r, g, b, nr(0, 0, 1));
        addQuad(pt(hx, -hy, -hz), pt(-hx, -hy, -hz), pt(-hx, hy, -hz), pt(hx, hy, -hz), r, g, b, nr(0, 0, -1));
      };
      const addPrism = (cx, y0, y1, cz, r0, r1, sides, cr, cg, cb, capTop = true, capBot = false) => {
        const cTop = [cx, y1, cz], cBot = [cx, y0, cz];
        for (let i = 0; i < sides; i++) {
          const a0 = (i / sides) * PI2, a1 = ((i + 1) / sides) * PI2;
          const p0 = [cx + r0 * Math.cos(a0), y0, cz - r0 * Math.sin(a0)];
          const p1 = [cx + r0 * Math.cos(a1), y0, cz - r0 * Math.sin(a1)];
          const p2 = [cx + r1 * Math.cos(a1), y1, cz - r1 * Math.sin(a1)];
          const p3 = [cx + r1 * Math.cos(a0), y1, cz - r1 * Math.sin(a0)];
          addQuad(p0, p1, p2, p3, cr, cg, cb);
          if (capTop) {
            const i0 = pushV(cTop, [0, 1, 0], cr, cg, cb);
            const i1 = pushV(p3, [0, 1, 0], cr, cg, cb);
            const i2 = pushV(p2, [0, 1, 0], cr, cg, cb);
            idx.push(i0, i1, i2);
          }
          if (capBot) {
            const i0 = pushV(cBot, [0, -1, 0], cr, cg, cb);
            const i1 = pushV(p1, [0, -1, 0], cr, cg, cb);
            const i2 = pushV(p0, [0, -1, 0], cr, cg, cb);
            idx.push(i0, i1, i2);
          }
        }
      };
      const finish = () => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
        g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
        return g;
      };
      return { addQuad, addBox, addPrism, finish };
    };

    // 1) Sky-street bridges spanning every rotunda mouth at floors 11 and 21 (clear of lift core at r = RG..RG+10)
    const bBr = makeVCBuilder();
    const BR_SEGS = 8;
    const rBrMid = RG - 2.05;
    const rBrIn = RG - 3.92;
    const rBrOut = RG - 0.18;
    for (let rIdx = 0; rIdx < ROT_COUNT; rIdx++) {
      const rot = ROTUNDAS[rIdx];
      const aB0 = rot.a0 - 1.5 / RG;
      const aB1 = rot.a1 + 1.5 / RG;
      const dA = (aB1 - aB0) / BR_SEGS;
      for (const fl of [11, 21]) {
        const yDeck = yProm + fl * FLOOR_H;
        for (let s = 0; s < BR_SEGS; s++) {
          const saM = aB0 + (s + 0.5) * dA;
          const segL = dA * rBrMid + 0.08;
          const ca = Math.cos(saM), sa = Math.sin(saM);
          // Deck slab + inner/outer structural edge beams
          bBr.addBox(rBrMid * ca, yDeck - 0.22, -rBrMid * sa, 3.90, 0.44, segL, saM, 0.78, 0.75, 0.70);
          bBr.addBox(rBrIn * ca, yDeck - 0.20, -rBrIn * sa, 0.22, 0.62, segL, saM, 0.62, 0.60, 0.56);
          bBr.addBox(rBrOut * ca, yDeck - 0.20, -rBrOut * sa, 0.22, 0.62, segL, saM, 0.62, 0.60, 0.56);
          // Open walkways railings on both sides (top handrail + 2 horizontal bars)
          for (const rr of [rBrIn, rBrOut]) {
            bBr.addBox(rr * ca, yDeck + 1.12, -rr * sa, 0.08, 0.07, segL, saM, 0.27, 0.29, 0.32);
            bBr.addBox(rr * ca, yDeck + 0.64, -rr * sa, 0.05, 0.04, segL, saM, 0.32, 0.34, 0.37);
            bBr.addBox(rr * ca, yDeck + 0.30, -rr * sa, 0.05, 0.04, segL, saM, 0.32, 0.34, 0.37);
          }
          // Vertical posts (2 per segment = ~5.5 m spacing)
          for (let p = 0; p < 2; p++) {
            const pa = aB0 + (s + p * 0.5) * dA;
            const pca = Math.cos(pa), psa = Math.sin(pa);
            for (const rr of [rBrIn, rBrOut]) {
              bBr.addBox(rr * pca, yDeck + 0.60, -rr * psa, 0.07, 1.06, 0.07, pa, 0.27, 0.29, 0.32);
            }
          }
        }
      }
    }
    const rotBridgeMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.16,
    }), "rotBridge", kU);
    addRim(new THREE.Mesh(bBr.finish(), rotBridgeMat), 0, midGroup);

    // 2) Open plaza gardens: curbed grass patches, benches, lamp posts (1 static mesh), trees & lamps (instanced)
    const bProp = makeVCBuilder();
    const treeTransforms = [];
    const lampPositions = [];
    const grassPhis = [1.55, 2.55, PI2 - 2.55, PI2 - 1.55]; // clear of entrance & lift core (> 25 m clear)
    const lampSpecs = [
      [1.22, 17.0], [2.15, 16.0], [PI2 - 2.15, 16.0], [PI2 - 1.22, 17.0],
      [2.65, 37.0], [PI2 - 2.65, 37.0],
    ];

    for (let rIdx = 0; rIdx < ROT_COUNT; rIdx++) {
      const rot = ROTUNDAS[rIdx];
      const ptRot = (rLocal, phi) => {
        const cp = Math.cos(phi), sp = Math.sin(phi);
        return [rot.cx + rLocal * (cp * rot.ux + sp * rot.tx), rot.cz + rLocal * (cp * rot.uz + sp * rot.tz)];
      };

      // 4 raised stone-curbed grass beds + 8 benches + 8 lawn trees
      for (let g = 0; g < grassPhis.length; g++) {
        const phiG = grassPhis[g];
        const rBed = 26.5 + (rimHash01(rIdx, g, 701) - 0.5) * 3.0;
        const [gx, gz] = ptRot(rBed, phiG);
        const radBed = 7.2 + rimHash01(rIdx, g, 709) * 1.4;
        bProp.addPrism(gx, yProm, yProm + 0.32, gz, radBed + 0.45, radBed + 0.38, 10, 0.72, 0.69, 0.63, true, false);
        bProp.addPrism(gx, yProm + 0.30, yProm + 0.42, gz, radBed, radBed - 0.12, 10, 0.25, 0.48, 0.21, true, false);

        // 2 benches along the inner plaza-facing edge of each grass bed
        for (const dPhi of [-0.14, 0.14]) {
          const [bx, bz] = ptRot(rBed - radBed - 1.6, phiG + dPhi);
          const toCx = rot.cx - bx, toCz = rot.cz - bz;
          const rotY = Math.atan2(-toCz, toCx); // local +X faces central plaza
          bProp.addBox(bx, yProm + 0.46, bz, 0.54, 0.08, 2.20, rotY, 0.54, 0.38, 0.24);
          bProp.addBox(bx - 0.20 * Math.cos(rotY), yProm + 0.76, bz + 0.20 * Math.sin(rotY), 0.08, 0.36, 2.20, rotY, 0.50, 0.35, 0.22);
          bProp.addBox(bx, yProm + 0.22, bz, 0.44, 0.42, 0.08, rotY, 0.24, 0.26, 0.28);
          const legOff = 0.86;
          const sn = Math.sin(rotY), cs = Math.cos(rotY);
          bProp.addBox(bx + legOff * sn, yProm + 0.22, bz + legOff * cs, 0.44, 0.42, 0.08, rotY, 0.24, 0.26, 0.28);
          bProp.addBox(bx - legOff * sn, yProm + 0.22, bz - legOff * cs, 0.44, 0.42, 0.08, rotY, 0.24, 0.26, 0.28);
        }

        // 2 trees nestled in each grass patch
        for (let t = 0; t < 2; t++) {
          const tAng = rimHash01(rIdx * 11 + g, t, 719) * PI2;
          const tDist = 2.0 + rimHash01(rIdx * 13 + g, t, 727) * (radBed - 3.6);
          const txP = gx + Math.cos(tAng) * tDist;
          const tzP = gz + Math.sin(tAng) * tDist;
          const sc = 0.84 + rimHash01(rIdx * 17 + g, t, 733) * 0.46;
          treeTransforms.push([txP, yProm + 0.36, tzP, sc, rimHash01(rIdx, g * 3 + t, 739) * PI2, rimHash01(rIdx, g * 5 + t, 743)]);
        }
      }

      // 1 calm focal tree near the back arc of the plaza (r = 31 m, phi = PI)
      {
        const [txP, tzP] = ptRot(31.0, PI);
        const sc = 1.15 + rimHash01(rIdx, 99, 751) * 0.25;
        bProp.addPrism(txP, yProm, yProm + 0.36, tzP, 4.2, 4.1, 10, 0.72, 0.69, 0.63, true, false);
        bProp.addPrism(txP, yProm + 0.34, yProm + 0.46, tzP, 3.8, 3.7, 10, 0.25, 0.48, 0.21, true, false);
        treeTransforms.push([txP, yProm + 0.40, tzP, sc, rimHash01(rIdx, 77, 757) * PI2, rimHash01(rIdx, 88, 761)]);
      }

      // 6 slim garden lamp posts + warm frosted globes
      for (let l = 0; l < lampSpecs.length; l++) {
        const [lPhi, lRad] = lampSpecs[l];
        const [lx, lz] = ptRot(lRad, lPhi);
        bProp.addPrism(lx, yProm, yProm + 3.55, lz, 0.08, 0.055, 6, 0.24, 0.26, 0.28, true, false);
        lampPositions.push([lx, yProm + 3.72, lz]);
      }
    }

    const rotPropMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.06,
    }), "rotProp", kU);
    addRim(new THREE.Mesh(bProp.finish(), rotPropMat), 0, midGroup);

    // Reusable vertex-colored tree geometry (1 InstancedMesh = 1 DC for all 135 plaza trees)
    const treeGeo = (() => {
      const b = makeVCBuilder();
      b.addPrism(0, 0, 3.6, 0, 0.30, 0.16, 7, 0.40, 0.30, 0.22, false, false);
      b.addPrism(0, 2.9, 5.8, 0, 2.55, 1.85, 8, 0.20, 0.42, 0.18, true, true);
      b.addPrism(0.45, 4.7, 7.2, -0.30, 1.95, 1.10, 8, 0.26, 0.49, 0.22, true, true);
      b.addPrism(-0.35, 6.2, 8.2, 0.25, 1.25, 0.35, 7, 0.32, 0.55, 0.25, true, true);
      return b.finish();
    })();
    const rotTreeMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.02,
    }), "rotTree", kU);
    const rotTreeIM = new THREE.InstancedMesh(treeGeo, rotTreeMat, treeTransforms.length);
    {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
      const p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
      for (let i = 0; i < treeTransforms.length; i++) {
        const [x, y, z, sc, ry, h] = treeTransforms[i];
        p.set(x, y, z);
        eu.set(0, ry, 0);
        q.setFromEuler(eu);
        s.set(sc, sc * (0.94 + h * 0.14), sc);
        m.compose(p, q, s);
        rotTreeIM.setMatrixAt(i, m);
        c.setRGB(0.92 + h * 0.14, 0.94 + (1 - h) * 0.12, 0.88 + h * 0.12);
        rotTreeIM.setColorAt(i, c);
      }
      rotTreeIM.instanceMatrix.needsUpdate = true;
      rotTreeIM.instanceColor.needsUpdate = true;
      addRim(rotTreeIM, 0, midGroup);
    }

    // Warm calm garden lamp globes (1 InstancedMesh = 1 DC for all 90 lamps, night-driven via cityU.uNight)
    const lampGlobeGeo = (() => {
      const b = makeVCBuilder();
      b.addPrism(0, -0.22, 0.0, 0, 0.14, 0.26, 8, 1, 1, 1, false, true);
      b.addPrism(0, 0.0, 0.22, 0, 0.26, 0.14, 8, 1, 1, 1, true, false);
      return b.finish();
    })();
    const rotLampHeadMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xeee4d2, roughness: 0.35, metalness: 0.04,
    }), "rotLampHead", kU);
    {
      const prev = rotLampHeadMat.onBeforeCompile;
      rotLampHeadMat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uNight = cityU.uNight;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", `#include <common>
            uniform float uNight;`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            totalEmissiveRadiance += vec3(1.00, 0.83, 0.52) * mix(0.06, 1.75, uNight);`);
      };
      rotLampHeadMat.customProgramCacheKey = () => "rotLampHeadV1";
    }
    const rotLampHeadIM = new THREE.InstancedMesh(lampGlobeGeo, rotLampHeadMat, lampPositions.length);
    {
      const m = new THREE.Matrix4();
      for (let i = 0; i < lampPositions.length; i++) {
        const [x, y, z] = lampPositions[i];
        m.makeTranslation(x, y, z);
        rotLampHeadIM.setMatrixAt(i, m);
      }
      rotLampHeadIM.instanceMatrix.needsUpdate = true;
      addRim(rotLampHeadIM, 0, midGroup);
    }
  }
```

---

### Block 2 — Balcony Block (`// Compact reusable geometries for near wall detail` to just before `// PER-FRAME UPDATE`)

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

  const MAX_BALC = Math.max(MAX_SLAB, 4400);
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
      const nextBay = (bay + 1) % RIM_NB;

      // Recessed sky-street props placed at every even bay (skip cells claimed by a rotunda)
      if ((bay & 1) === 0 && !rimBayInFin(bay)) {
        const aSky = ((bay + 1.0) / RIM_NB) * PI2;
        const caS = Math.cos(aSky), saS = Math.sin(aSky);
        _eu.set(0, aSky, 0);
        _q.setFromEuler(_eu);
        const colKey = bay >> 1;
        for (let k = 0; k < SKY_FLOORS.length; k++) {
          const fl = SKY_FLOORS[k];
          if (fl >= N_WALL_FLOORS) continue;
          if (rimLayoutData[(fl * RIM_NB + bay) * 4 + 3] !== 0 || rimLayoutData[(fl * RIM_NB + nextBay) * 4 + 3] !== 0) continue;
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

      // Walk home units from the shared layout table (origin cells only, skipping rotunda-claimed cells)
      for (let fl = 3; fl < N_WALL_FLOORS; fl++) {
        if (!rimIsHomeFloor(fl)) continue;
        const idx = (fl * RIM_NB + bay) * 4;
        if (rimLayoutData[idx + 3] !== 0) continue; // claimed by rotunda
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
      // Populate balconies on the curved inner walls of any rotunda within near-pool reach (~520 m)
      const rotBalcW = ROT_FACET_W - 0.34; // clearance so adjacent concave-wall balconies never touch
      for (let rIdx = 0; rIdx < ROTUNDAS.length; rIdx++) {
        const rot = ROTUNDAS[rIdx];
        let da = Math.abs(rot.aCenter - pool.lastAng);
        if (da > PI) da = PI2 - da;
        if (da * RG > 520) continue;
        const secCol = secColors[rot.finIdx % N_FINS];
        for (let f = 1; f < ROT_FACETS - 1; f++) {
          const p0 = rot.pts[f], p1 = rot.pts[f + 1];
          const mx = (p0[0] + p1[0]) * 0.5;
          const mz = (p0[1] + p1[1]) * 0.5;
          // Inward unit normal pointing from facet midpoint toward rotunda center
          let nx = rot.cx - mx, nz = rot.cz - mz;
          const nl = Math.hypot(nx, nz) || 1;
          nx /= nl; nz /= nl;
          const rotY = Math.atan2(-nz, nx);
          _eu.set(0, rotY, 0);
          _q.setFromEuler(_eu);
          const seedX = rIdx * ROT_FACETS + f + 5000;

          for (let fl = 3; fl < ROT_CEIL_FL; fl++) {
            if (!rotIsHomeFloor(fl)) continue;
            const idx = (fl * ROT_W + rIdx * ROT_FACETS + f) * 4;
            const balcType = rotLayoutData[idx + 1];
            if (balcType === 0 || rotLayoutData[idx + 2] === 4) continue;
            const depth = balcType === 2 ? 2.2 : 1.5;
            const y = yProm + fl * FLOOR_H;
            const hCol = rimHash01(seedX, fl, 401);

            if (pool.nSlab < MAX_BALC) {
              _p.set(mx - 0.12 * nx, y, mz - 0.12 * nz);
              _s.set(depth + 0.12, 1.0, rotBalcW);
              _m4.compose(_p, _q, _s);
              balcSlabIM.setMatrixAt(pool.nSlab, _m4);
              _c.copy(_warmSlab).lerp(_warmStone, hCol * 0.45);
              balcSlabIM.setColorAt(pool.nSlab, _c);
              pool.nSlab++;
            }
            if (pool.nRail < MAX_BALC) {
              _p.set(mx - 0.02 * nx, y + 0.26, mz - 0.02 * nz);
              _s.set(depth + 0.02, 1.0, rotBalcW);
              _m4.compose(_p, _q, _s);
              balcRailIM.setMatrixAt(pool.nRail, _m4);
              _c.copy(_railBase).lerp(secCol, 0.18);
              balcRailIM.setColorAt(pool.nRail, _c);
              pool.nRail++;
            }
            if (pool.nGlass < MAX_BALC) {
              _p.set(mx - 0.02 * nx, y + 0.26, mz - 0.02 * nz);
              _s.set(depth + 0.02, 1.0, rotBalcW);
              _m4.compose(_p, _q, _s);
              balcGlassIM.setMatrixAt(pool.nGlass, _m4);
              pool.nGlass++;
            }
            if (pool.nPlant < MAX_BALC) {
              const pOff = depth - 0.30;
              _p.set(mx + pOff * nx, y + 0.26, mz + pOff * nz);
              _s.set(1.0, 1.0, rotBalcW - 0.14);
              _m4.compose(_p, _q, _s);
              planterIM.setMatrixAt(pool.nPlant, _m4);
              _c.copy(_leafA).lerp(_leafB, rimHash01(seedX, fl, 409));
              planterIM.setColorAt(pool.nPlant, _c);
              pool.nPlant++;
            }
          }
        }
      }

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

### Tiny Find/Replace (expose `rotundaFloorAt` on the returned rim API)

Find:
```js
  return {
    group: rimGroup,
    update(t, nightK, sunDir, camX, camY, camZ) {
```
Replace with:
```js
  return {
    group: rimGroup,
    rotundaFloorAt,
    update(t, nightK, sunDir, camX, camY, camZ) {
```

---

### Summary, Walking Hook & Performance

- **What changed**: Carved 15 circular rotundas (`r = 55 m`, center at `RG - 35 m`, ~85.5 m mouth, ~99 m ceiling at floor 30) at even lift cores `i = 2, 4, ..., 30` (skipping airlock 0), removing the old 20 m shop plazas there. Claimed opening cells in layout channel `A = rotId + 1` (skipped by facade windows, balconies, and sky-street props), cut the mid wall & bottom shopfront into arcs (trimming sky-street recesses 11 & 21 cleanly to the circle intersection so nothing pokes inside), and added a dedicated `rotLayoutTex` (`675 x 30`) so all 45 flat inner facets per rotunda get full interior-mapped homes, window boxes, shop base shells, calm night lights, and inward-facing near balconies using the shared wall material and balcony pool. Added open railed sky-street bridges at floors 11 & 21, flat separate `rotundaCeiling` surfaces with a soft night cove-glow ring, open stone plazas with curbed grass beds, benches, instanced trees, and night-driven garden lamps (leaving >25 m clear around the lift core mouth), plus far-wall shader recesses with warm night glow on `farGroup`.
- **Walking/floor wiring (`rotundaFloorAt`)**: Call `rim.rotundaFloorAt(x, z)` in your Edgewalk floor-height & radial-bounds/collision check (wherever walking currently clamps `r >= RG` on the Edgewalk deck at `yProm`): when `rotundaFloorAt(nextX, nextZ) !== null`, allow the player past `r < RG` and use the returned `yProm` as the walkable floor height (the helper already leaves a 0.8 m buffer inside the 55 m inner wall so players cannot clip through the shopfronts).
- **Performance estimate (before -> after)**:
  - **Draw calls**: Far LOD unchanged (+0); Near balconies unchanged (+0); Mid LOD **+6 DCs** total across all 15 rotundas (inner walls+floors, separate ceilings, merged bridges, merged grass/benches/posts, instanced trees, instanced lamp globes).
  - **Triangles**: Mid LOD **+~40k tris** total (~2.9k walls/floors/ceilings, ~12k bridges, ~9.2k grass/benches/posts, ~15.9k instanced trees/lamps) plus **~+18k instanced balcony tris** when standing right at a rotunda (`MAX_BALC` bumped 3600 -> 4400).
  - **GPU ms (est.)**: Ultra +0.05 ms at 320 m–1 km / +0.15–0.25 ms standing inside a rotunda; High <0.05 ms afar / +0.08–0.15 ms inside a rotunda.
- **Limitations / notes**: Inner-wall balconies use per-facet width (`facetW - 0.34 m`) so adjacent balconies on the concave drum never touch; mouth jaw facets `0` and `44` omit balconies to keep the portal corners crisp. Everything keeps `?homes=0` working and preserves `(Claude 12-09) kill the night white wall` verbatim.
</pasted_content id="343d">
