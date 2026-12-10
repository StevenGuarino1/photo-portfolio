// ============================================================================
// 33r-rim.js â€” Sky City v2: The Rim (Round 29)
// Wall of homes under the lip, bulging second glass canopy, ring promenade,
// 32 airtight bulkhead fins + lift cores + plazas, wider airlock fin +
// approach lights, industry + cooling gill ring, chunky machinery band,
// and integrated far LOD (> 3 km) + chunked near detail pool (< 650 m).
// ============================================================================

function buildRim(ctx) {
  const { C, root, add, farLayer, kU, cityU, D, P } = ctx;
  const PI = Math.PI, PI2 = PI * 2;
  const RG = C.RG;
  const S = C.R / 360;
  const lipY = C.lipY;
  const yTop = lipY - 6 * S;      // right under the deck band (-345 at lipY=-320)
  const yEq = lipY - 50;          // continuous dome equator (-370 at lipY=-320)
  const yProm = lipY - 150;       // promenade deck (-470)
  const yIndBot = lipY - 200;     // bottom of industry + cooling ring (-400)
  const wallH = yTop - yProm;     // 125 m
  const indH = yProm - yIndBot;   // 50 m
  const FLOOR_H = 3.3;            // human-scale fixed floor height
  const PLAZA_H = 10.5;           // bottom 3 floors (shops / recessed plazas)
  const PROM_W = 30.0;            // promenade width (RG .. RG + 30)
  const N_FINS = 32;
  const FIN_STEP = PI2 / N_FINS;
  const AIR_HALF_W = 30.0;        // fin 1 total width ~60 m
  const AIR_GAP_A = AIR_HALF_W / RG;
  const SKY_FLOORS = [11, 21, 31]; // 3 open-air recessed sky streets

  // Local group aligned so +X = +u (airlock, angle 0), -Z = +CCW from +u
  const rot0 = Math.atan2(-D.y, D.x);
  const rimGroup = new THREE.Group();
  rimGroup.rotation.y = rot0;
  root.add(rimGroup);

  const farGroup = new THREE.Group();
  const midGroup = new THREE.Group();
  const nearWallGroup = new THREE.Group();
  const sharedGroup = new THREE.Group();
  rimGroup.add(farGroup, midGroup, nearWallGroup, sharedGroup);

  const addRim = (mesh, order, parent = sharedGroup) => add(mesh, order, parent);

  // ---------- Seeded Sector Palette (32 muted architectural accents) ----------
  const BASE_PALETTE = [
    0xc47a5a, 0x6b8f71, 0x5c7d99, 0xc7a258, 0xa86f7c, 0x5f8f8b, 0x9c8b68, 0x7b7fa8,
    0xb5845e, 0x72966a, 0x6886a6, 0xb89660, 0x997080, 0x619184, 0x8f886b, 0x827aa3,
  ];
  const secColors = [];
  {
    const rPal = rng(2901);
    const tmp = new THREE.Color();
    for (let i = 0; i < N_FINS; i++) {
      tmp.setHex(BASE_PALETTE[(i + Math.floor(rPal() * 3)) % BASE_PALETTE.length]);
      tmp.offsetHSL((rPal() - 0.5) * 0.03, (rPal() - 0.5) * 0.06, (rPal() - 0.5) * 0.05);
      secColors.push(tmp.clone());
    }
  }
  const secTexData = new Uint8Array(N_FINS * 4);
  for (let i = 0; i < N_FINS; i++) {
    secTexData[i * 4 + 0] = Math.round(secColors[i].r * 255);
    secTexData[i * 4 + 1] = Math.round(secColors[i].g * 255);
    secTexData[i * 4 + 2] = Math.round(secColors[i].b * 255);
    secTexData[i * 4 + 3] = 255;
  }
  const secTex = new THREE.DataTexture(secTexData, N_FINS, 1, THREE.RGBAFormat);
  secTex.magFilter = THREE.NearestFilter;
  secTex.minFilter = THREE.NearestFilter;
  secTex.needsUpdate = true;

  // ---------- Canopy Profile Curve (cubic Bezier, peak RG+45.1 at ~38% down) ----------
  // (Round 32) continuous dome lower half: vertical tangent at (RG+45, lipY-50) -> (RG+PROM_W, yProm)
  const evalCanopy = (s) => {
    const u = 1 - s, u2 = u * u, s2 = s * s;
    const rOff = u2 * u * 45 + 3 * u2 * s * 45 + 3 * u * s2 * 41 + s2 * s * PROM_W;
    const y = u2 * u * yEq + 3 * u2 * s * (yEq - 42) + 3 * u * s2 * (yProm + 32) + s2 * s * yProm;
    return [RG + rOff, y];
  };
  const sampleCanopy = (n) => {
    const pts = [];
    let arcLen = 0;
    for (let i = 0; i <= n; i++) {
      const [r, y] = evalCanopy(i / n);
      if (i > 0) arcLen += Math.hypot(r - pts[i - 1][0], y - pts[i - 1][1]);
      pts.push([r, y, arcLen]);
    }
    return pts;
  };
  const CANOPY_MID = sampleCanopy(16);
  const CANOPY_FAR = sampleCanopy(8);

  // ---------- Zero-Dependency Geometry Builder ----------
  function makeBuilder(hasExtra4 = false) {
    const pos = [], norm = [], uv = [], idx = [];
    const extra4 = hasExtra4 ? [] : null;
    const pushV = (x, y, z, nx, ny, nz, u, v, e4) => {
      const id = pos.length / 3;
      pos.push(x, y, z);
      norm.push(nx, ny, nz);
      uv.push(u, v);
      if (hasExtra4) extra4.push(e4[0], e4[1], e4[2], e4[3]);
      return id;
    };
    const addQuad = (p0, p1, p2, p3, u0 = 0, v0 = 0, u1 = 1, v1 = 1, nOpt = null, e4 = [0, 0, 0, 0]) => {
      let nx, ny, nz;
      if (nOpt) {
        [nx, ny, nz] = nOpt;
      } else {
        const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
        const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
        nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
      }
      const i0 = pushV(p0[0], p0[1], p0[2], nx, ny, nz, u0, v0, e4);
      const i1 = pushV(p1[0], p1[1], p1[2], nx, ny, nz, u1, v0, e4);
      const i2 = pushV(p2[0], p2[1], p2[2], nx, ny, nz, u1, v1, e4);
      const i3 = pushV(p3[0], p3[1], p3[2], nx, ny, nz, u0, v1, e4);
      idx.push(i0, i1, i2, i0, i2, i3);
    };
    // Oriented box: center (cx,cy,cz), full sizes (sx,sy,sz), rotated rotY around Y
    const addBox = (cx, cy, cz, sx, sy, sz, rotY = 0, e4 = [0, 0, 0, 0]) => {
      const ca = Math.cos(rotY), sa = Math.sin(rotY);
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const pt = (lx, ly, lz) => [cx + lx * ca + lz * sa, cy + ly, cz - lx * sa + lz * ca];
      const nr = (nx, ny, nz) => [nx * ca + nz * sa, ny, -nx * sa + nz * ca];
      // +X, -X, +Y, -Y, +Z, -Z
      addQuad(pt(hx, -hy, hz), pt(hx, -hy, -hz), pt(hx, hy, -hz), pt(hx, hy, hz), 0, 0, 1, 1, nr(1, 0, 0), e4);
      addQuad(pt(-hx, -hy, -hz), pt(-hx, -hy, hz), pt(-hx, hy, hz), pt(-hx, hy, -hz), 0, 0, 1, 1, nr(-1, 0, 0), e4);
      addQuad(pt(-hx, hy, hz), pt(hx, hy, hz), pt(hx, hy, -hz), pt(-hx, hy, -hz), 0, 0, 1, 1, nr(0, 1, 0), e4);
      addQuad(pt(-hx, -hy, -hz), pt(hx, -hy, -hz), pt(hx, -hy, hz), pt(-hx, -hy, hz), 0, 0, 1, 1, nr(0, -1, 0), e4);
      addQuad(pt(-hx, -hy, hz), pt(hx, -hy, hz), pt(hx, hy, hz), pt(-hx, hy, hz), 0, 0, 1, 1, nr(0, 0, 1), e4);
      addQuad(pt(hx, -hy, -hz), pt(-hx, -hy, -hz), pt(-hx, hy, -hz), pt(hx, hy, -hz), 0, 0, 1, 1, nr(0, 0, -1), e4);
    };
    // Revolved smooth band from (r0,y0) to (r1,y1) over [aStart, aEnd]
    const addBand = (r0, y0, r1, y1, segs, aStart = 0, aEnd = PI2, invert = false, v0 = 0, v1 = 1, e4 = [0, 0, 0, 0]) => {
      const dr = r1 - r0, dy = y1 - y0;
      const len = Math.hypot(dr, dy) || 1;
      const nr = (invert ? -dy : dy) / len;
      const ny = (invert ? dr : -dr) / len;
      const base = pos.length / 3;
      const span = aEnd - aStart;
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const a = aStart + span * f;
        const ca = Math.cos(a), sa = Math.sin(a);
        const u = (a * RG) / 10.0;
        pushV(r0 * ca, y0, -r0 * sa, nr * ca, ny, -nr * sa, u, v0, e4);
        pushV(r1 * ca, y1, -r1 * sa, nr * ca, ny, -nr * sa, u, v1, e4);
      }
      for (let i = 0; i < segs; i++) {
        const a0 = base + i * 2, b0 = a0 + 1, a1 = a0 + 2, b1 = a0 + 3;
        if (!invert) idx.push(a0, a1, b1, a0, b1, b0);
        else idx.push(a0, b1, a1, a0, b0, b1);
      }
    };
    const finish = (extraName = "aExtra") => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      if (hasExtra4) g.setAttribute(extraName, new THREE.Float32BufferAttribute(extra4, 4));
      g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      return g;
    };
    return { addQuad, addBox, addBand, finish };
  }

  // Helper: point in rimGroup local space given (r, y, angle, tangentOffset)
  const ptAt = (r, y, a, tanOff = 0) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    return [r * ca - tanOff * sa, y, -r * sa - tanOff * ca];
  };

  // ---------- Shared Uniforms ----------
  const uSunDir = { value: new THREE.Vector3(0.4, 0.7, 0.5).normalize() };
  const uRimGlow = { value: 0.25 };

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

  // Walking helper: returns the plaza floor height if world (x, z) is inside a rotunda, else null
  // (Claude 12-10) takes WORLD x, z (made relative to the city centre C.x/C.z here) and returns a WORLD height
  const rotundaFloorAt = (wx, wz) => {
    const x = wx - (C.x || 0), z = wz - (C.z || 0);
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
    return (dx * dx + dz * dz <= rWalk * rWalk) ? (C.y || 0) + yProm : null;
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
  function buildHomeAtlases() {
    const W = 2048, H = 1024, cw = 256, ch = 256;
    const cCol = document.createElement("canvas");
    cCol.width = W; cCol.height = H;
    const ctx = cCol.getContext("2d");
    ctx.clearRect(0, 0, W, H);

    const cMask = document.createElement("canvas");
    cMask.width = W >> 1; cMask.height = H >> 1;
    const mctx = cMask.getContext("2d");
    mctx.fillStyle = "#000000";
    mctx.fillRect(0, 0, cMask.width, cMask.height);
    // Operate mask in identical 2048x1024 logical coordinates (0.5x scale)
    mctx.scale(0.5, 0.5);

    const wood  = "#7b5636";
    const woodD = "#543822";
    const woodL = "#a67d54";
    const dark  = "#2d3036";
    const charc = "#3f434a";
    const soft  = "#9c9386";
    const cream = "#ddd4c4";
    const stone = "#c4bbb0";
    const leaf  = "#2f6432";
    const leafM = "#447e3c";
    const leafL = "#629b4a";
    const shade = "#efe5ce";
    const terra = "#b86848";
    const teal  = "#3e787c";
    const rust  = "#b24c3e";
    const och   = "#cc9a42";
    const slate = "#52687e";
    const fl = 242;

    const cellOrigin = (idx) => ({ ox: (idx % 8) * cw, oy: Math.floor(idx / 8) * ch });

    const maskRect = (ox, oy, x, y, w, h, col) => {
      mctx.fillStyle = col;
      mctx.fillRect(ox + x, oy + y, w, h);
    };

    const maskGlowCircle = (ox, oy, cx, cy, r, col) => {
      const g = mctx.createRadialGradient(ox + cx, oy + cy, r * 0.1, ox + cx, oy + cy, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(ox + cx, oy + cy, r, 0, PI2);
      mctx.fill();
    };

    const drawPlant = (ox, oy, px, py, sc = 1, potCol = terra) => {
      ctx.fillStyle = potCol;
      ctx.fillRect(ox + px - 13 * sc, oy + py - 24 * sc, 26 * sc, 24 * sc);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + px - 15 * sc, oy + py - 26 * sc, 30 * sc, 5 * sc);
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.arc(ox + px, oy + py - 44 * sc, 19 * sc, 0, PI2);
      ctx.arc(ox + px - 13 * sc, oy + py - 35 * sc, 14 * sc, 0, PI2);
      ctx.arc(ox + px + 14 * sc, oy + py - 36 * sc, 14 * sc, 0, PI2);
      ctx.fill();
      ctx.fillStyle = leafM;
      ctx.beginPath();
      ctx.arc(ox + px - 5 * sc, oy + py - 51 * sc, 12 * sc, 0, PI2);
      ctx.arc(ox + px + 10 * sc, oy + py - 48 * sc, 11 * sc, 0, PI2);
      ctx.fill();
      ctx.fillStyle = leafL;
      ctx.beginPath();
      ctx.arc(ox + px + 3 * sc, oy + py - 54 * sc, 8 * sc, 0, PI2);
      ctx.fill();
    };

    const drawHangingPlant = (ox, oy, px, topY, len, sc = 1) => {
      ctx.strokeStyle = cream;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + px, oy + topY);
      ctx.lineTo(ox + px, oy + topY + len);
      ctx.stroke();
      ctx.fillStyle = terra;
      ctx.fillRect(ox + px - 12 * sc, oy + topY + len, 24 * sc, 15 * sc);
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.arc(ox + px, oy + topY + len, 14 * sc, Math.PI, 0);
      ctx.fill();
      for (let v = -2; v <= 2; v++) {
        const vx = px + v * 6 * sc;
        const vLen = (24 + ((Math.abs(v) * 13 + px) % 28)) * sc;
        ctx.strokeStyle = v & 1 ? leafM : leaf;
        ctx.lineWidth = 3 * sc;
        ctx.beginPath();
        ctx.moveTo(ox + vx, oy + topY + len + 4);
        ctx.quadraticCurveTo(ox + vx + v * 4, oy + topY + len + vLen * 0.5, ox + vx + v * 2, oy + topY + len + vLen);
        ctx.stroke();
      }
    };

    const drawFrame = (ox, oy, x, y, w, h, artA, artB) => {
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + x, oy + y, w, h);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + x + 4, oy + y + 4, w - 8, h - 8);
      ctx.fillStyle = artA;
      ctx.fillRect(ox + x + 8, oy + y + 8, w - 16, h - 16);
      ctx.fillStyle = artB;
      ctx.beginPath();
      ctx.arc(ox + x + w * 0.56, oy + y + h * 0.46, Math.min(w, h) * 0.22, 0, PI2);
      ctx.fill();
    };

    const drawBooks = (ox, oy, x, y, w, h, seed) => {
      const cols = [rust, teal, och, slate, "#7d546a", "#4e7a56", cream, "#b86f46", dark];
      let cx = x;
      let k = seed;
      while (cx < x + w - 5) {
        k = (k * 37 + 17) & 255;
        const bw = 4 + (k % 6);
        const bh = Math.max(8, Math.floor(h * (0.68 + ((k >> 3) % 4) * 0.09)));
        ctx.fillStyle = cols[k % cols.length];
        ctx.fillRect(ox + cx, oy + y + h - bh, Math.min(bw, x + w - cx), bh);
        cx += bw + 1;
      }
    };

    // Animated screen rectangle: dark sleek bezel in albedo, R=screen mask & B=scene luminance texture in mask
    const drawScreen = (ox, oy, x, y, w, h, bezel = 4) => {
      ctx.fillStyle = "#161920";
      ctx.fillRect(ox + x - bezel, oy + y - bezel, w + bezel * 2, h + bezel * 2);
      // Subtle daytime glossy dark screen gradient so it reads as a giant screen even when off
      const sg = ctx.createLinearGradient(ox + x, oy + y, ox + x + w, oy + y + h);
      sg.addColorStop(0.0, "#242c38");
      sg.addColorStop(0.5, "#19202b");
      sg.addColorStop(1.0, "#2a3545");
      ctx.fillStyle = sg;
      ctx.fillRect(ox + x, oy + y, w, h);
      // Mask: R = 255 (animated screen), B = layered scene pattern for close-up picture depth
      const mg = mctx.createLinearGradient(ox + x, oy + y, ox + x, oy + y + h);
      mg.addColorStop(0.0, "rgb(255,0,220)");
      mg.addColorStop(0.52, "rgb(255,0,255)");
      mg.addColorStop(0.56, "rgb(255,0,150)");
      mg.addColorStop(1.0, "rgb(255,0,195)");
      mctx.fillStyle = mg;
      mctx.fillRect(ox + x, oy + y, w, h);
      // Subtle cinematic frame highlight blobs inside B channel
      mctx.fillStyle = "rgb(255,0,255)";
      mctx.fillRect(ox + x + w * 0.14, oy + y + h * 0.18, w * 0.28, h * 0.34);
      mctx.fillStyle = "rgb(255,0,120)";
      mctx.fillRect(ox + x + w * 0.56, oy + y + h * 0.32, w * 0.24, h * 0.42);
    };

    const drawGuitar = (ox, oy, gx, gy, bodyCol, pickCol, tilt) => {
      ctx.save();
      ctx.translate(ox + gx, oy + gy);
      ctx.rotate(tilt);
      // Neck & headstock
      ctx.fillStyle = woodL;
      ctx.fillRect(-3.5, -44, 7, 46);
      ctx.fillStyle = woodD;
      ctx.fillRect(-5.5, -54, 11, 13);
      // Upper & lower bouts
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 6, 13, 12, 0, 0, PI2);
      ctx.ellipse(0, 22, 17, 15, 0, 0, PI2);
      ctx.fill();
      ctx.fillStyle = pickCol;
      ctx.beginPath();
      ctx.arc(0, 12, 5.5, 0, PI2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(-7, 24, 14, 4);
      ctx.restore();
    };

    // ==================== ROW 0: 8 REDRAWN HOME BASICS (0..7) ====================

    // Cell 0: Home office / study (desk, lamp, chair, shelves, framed art, plant)
    {
      const { ox, oy } = cellOrigin(0);
      drawFrame(ox, oy, 38, 44, 52, 38, slate, och);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 104, oy + 76, 86, 6);
      drawBooks(ox, oy, 108, 52, 78, 24, 3);
      // Desk + drawer unit
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 28, oy + fl - 68, 154, 10);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 34, oy + fl - 58, 34, 58);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 42, oy + fl - 46, 18, 3);
      ctx.fillRect(ox + 42, oy + fl - 26, 18, 3);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 168, oy + fl - 58, 8, 58);
      // Laptop / monitor + desk lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 84, oy + fl - 102, 46, 28);
      ctx.fillRect(ox + 103, oy + fl - 74, 8, 6);
      ctx.fillStyle = slate;
      ctx.fillRect(ox + 88, oy + fl - 98, 38, 20);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 40, oy + fl - 94, 20, 11);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 48, oy + fl - 83, 4, 15);
      maskGlowCircle(ox, oy, 50, fl - 88, 16, "rgb(0,180,0)");
      // Ergonomic chair
      ctx.fillStyle = charc;
      ctx.fillRect(ox + 124, oy + fl - 86, 30, 42);
      ctx.fillRect(ox + 136, oy + fl - 44, 6, 44);
      ctx.fillRect(ox + 120, oy + fl - 6, 38, 6);
      drawPlant(ox, oy, 214, fl, 1.15);
    }

    // Cell 1: Cozy living room (plush sofa, pillows, coffee table, arched floor lamp, gallery wall)
    {
      const { ox, oy } = cellOrigin(1);
      drawFrame(ox, oy, 68, 52, 46, 54, teal, cream);
      drawFrame(ox, oy, 122, 58, 56, 44, rust, och);
      // Floor lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 32, oy + fl - 156, 4, 156);
      ctx.fillRect(ox + 20, oy + fl - 6, 28, 6);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 18, oy + fl - 180, 32, 26);
      maskGlowCircle(ox, oy, 34, fl - 166, 24, "rgb(0,220,0)");
      // Deep cushioned sofa
      ctx.fillStyle = slate;
      ctx.fillRect(ox + 60, oy + fl - 70, 148, 48);
      ctx.fillRect(ox + 52, oy + fl - 56, 16, 42);
      ctx.fillRect(ox + 200, oy + fl - 56, 16, 42);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 72, oy + fl - 64, 24, 20);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 168, oy + fl - 64, 24, 20);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 64, oy + fl - 22, 140, 10);
      ctx.fillRect(ox + 68, oy + fl - 12, 8, 12);
      ctx.fillRect(ox + 190, oy + fl - 12, 8, 12);
      // Coffee table + mug
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 94, oy + fl - 32, 80, 8);
      ctx.fillRect(ox + 102, oy + fl - 24, 6, 24);
      ctx.fillRect(ox + 160, oy + fl - 24, 6, 24);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 118, oy + fl - 40, 10, 8);
      drawPlant(ox, oy, 224, fl, 0.9, stone);
    }

    // Cell 2: Sideboard / credenza + round mirror + trailing plants + pendant
    {
      const { ox, oy } = cellOrigin(2);
      // Pendant orb
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 112, oy + 12, 3, 46);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(ox + 113, oy + 66, 14, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 113, 66, 22, "rgb(0,220,0)");
      // Round mirror
      ctx.fillStyle = och;
      ctx.beginPath();
      ctx.arc(ox + 112, oy + 124, 30, 0, PI2);
      ctx.fill();
      ctx.fillStyle = "#b5c4cc";
      ctx.beginPath();
      ctx.arc(ox + 112, oy + 124, 25, 0, PI2);
      ctx.fill();
      // Mid-century credenza
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 34, oy + fl - 74, 150, 48);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 40, oy + fl - 68, 42, 36);
      ctx.fillRect(ox + 88, oy + fl - 68, 42, 36);
      ctx.fillRect(ox + 136, oy + fl - 68, 42, 36);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 44, oy + fl - 26, 7, 26);
      ctx.fillRect(ox + 168, oy + fl - 26, 7, 26);
      drawBooks(ox, oy, 46, fl - 94, 48, 20, 11);
      drawPlant(ox, oy, 212, fl, 1.35);
      drawHangingPlant(ox, oy, 46, 12, 36, 0.95);
    }

    // Cell 3: Family dining room (long table, 4 chairs, linear pendant light bar)
    {
      const { ox, oy } = cellOrigin(3);
      // Linear pendant light bar
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 74, oy + 12, 3, 56);
      ctx.fillRect(ox + 178, oy + 12, 3, 56);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 58, oy + 66, 140, 12);
      maskRect(ox, oy, 62, 68, 132, 10, "rgb(0,220,0)");
      drawFrame(ox, oy, 90, 96, 76, 46, och, rust);
      // Back chairs
      ctx.fillStyle = charc;
      for (const cx of [64, 108, 152]) {
        ctx.fillRect(ox + cx, oy + fl - 84, 28, 38);
        ctx.fillRect(ox + cx + 10, oy + fl - 46, 6, 46);
      }
      // Long wood dining table + fruit bowl
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 34, oy + fl - 60, 184, 11);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 48, oy + fl - 49, 10, 49);
      ctx.fillRect(ox + 194, oy + fl - 49, 10, 49);
      ctx.fillStyle = terra;
      ctx.beginPath();
      ctx.arc(ox + 126, oy + fl - 64, 12, 0, Math.PI);
      ctx.fill();
      drawPlant(ox, oy, 228, fl, 0.95);
    }

    // Cell 4: Master bedroom (wide platform bed, headboard, pillows, twin bedside lamps)
    {
      const { ox, oy } = cellOrigin(4);
      drawFrame(ox, oy, 82, 46, 92, 48, slate, cream);
      // Tall wooden headboard
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 52, oy + fl - 102, 152, 54);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 56, oy + fl - 96, 144, 6);
      // Pillows & layered duvet
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 64, oy + fl - 68, 56, 20);
      ctx.fillRect(ox + 136, oy + fl - 68, 56, 20);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 48, oy + fl - 52, 160, 28);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 48, oy + fl - 32, 160, 10);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 44, oy + fl - 24, 168, 12);
      ctx.fillRect(ox + 52, oy + fl - 12, 8, 12);
      ctx.fillRect(ox + 196, oy + fl - 12, 8, 12);
      // Twin nightstands + glowing warm lamps
      for (const nx of [18, 212]) {
        ctx.fillStyle = wood;
        ctx.fillRect(ox + nx, oy + fl - 42, 26, 42);
        ctx.fillStyle = shade;
        ctx.fillRect(ox + nx + 3, oy + fl - 70, 20, 20);
        ctx.fillStyle = dark;
        ctx.fillRect(ox + nx + 11, oy + fl - 50, 4, 8);
        maskGlowCircle(ox, oy, nx + 13, fl - 60, 18, "rgb(0,210,0)");
      }
    }

    // Cell 5: Breakfast nook / bistro corner (round table, 2 chairs, dome pendant, tall ficus)
    {
      const { ox, oy } = cellOrigin(5);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 114, oy + 12, 3, 66);
      ctx.fillStyle = och;
      ctx.beginPath();
      ctx.arc(ox + 115, oy + 86, 24, Math.PI, 0);
      ctx.fill();
      maskGlowCircle(ox, oy, 115, 88, 24, "rgb(0,220,0)");
      // Two spindle chairs
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 36, oy + fl - 84, 10, 84);
      ctx.fillRect(ox + 36, oy + fl - 42, 34, 8);
      ctx.fillRect(ox + 62, oy + fl - 42, 8, 42);
      ctx.fillRect(ox + 182, oy + fl - 84, 10, 84);
      ctx.fillRect(ox + 158, oy + fl - 42, 34, 8);
      ctx.fillRect(ox + 158, oy + fl - 42, 8, 42);
      // Round pedestal table
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 72, oy + fl - 62, 86, 10);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 111, oy + fl - 52, 8, 52);
      ctx.fillRect(ox + 90, oy + fl - 7, 50, 7);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 98, oy + fl - 72, 10, 10);
      ctx.fillRect(ox + 126, oy + fl - 70, 9, 8);
      drawPlant(ox, oy, 224, fl, 1.35);
    }

    // Cell 6: Cozy reading armchair corner (oversized armchair, ottoman, floor lamp, tall palm)
    {
      const { ox, oy } = cellOrigin(6);
      drawFrame(ox, oy, 54, 48, 42, 54, leafM, cream);
      drawFrame(ox, oy, 104, 48, 42, 54, leaf, cream);
      // Floor reading lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 28, oy + fl - 144, 4, 144);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 18, oy + fl - 166, 26, 22);
      maskGlowCircle(ox, oy, 31, fl - 154, 22, "rgb(0,210,0)");
      // Oversized armchair + ottoman
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 48, oy + fl - 82, 74, 58);
      ctx.fillRect(ox + 42, oy + fl - 58, 16, 40);
      ctx.fillRect(ox + 114, oy + fl - 58, 16, 40);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 62, oy + fl - 70, 26, 20);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 54, oy + fl - 24, 8, 24);
      ctx.fillRect(ox + 108, oy + fl - 24, 8, 24);
      // Side table + mug
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 142, oy + fl - 46, 36, 7);
      ctx.fillRect(ox + 157, oy + fl - 39, 6, 39);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 154, oy + fl - 56, 10, 10);
      drawPlant(ox, oy, 212, fl, 1.3, stone);
    }

    // Cell 7: Minimalist zen lounge (timber daybed, glowing paper lantern, wall scroll, bonsai)
    {
      const { ox, oy } = cellOrigin(7);
      // Paper lantern
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 126, oy + 12, 2, 34);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(ox + 127, oy + 66, 24, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 127, 66, 30, "rgb(0,220,0)");
      // Wall scroll
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 56, oy + 76, 42, 78);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 52, oy + 74, 50, 5);
      ctx.fillRect(ox + 52, oy + 152, 50, 5);
      ctx.fillStyle = charc;
      ctx.beginPath();
      ctx.arc(ox + 77, oy + 112, 12, 0, PI2);
      ctx.fill();
      // Low timber daybed + cushions
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 44, oy + fl - 46, 128, 16);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 48, oy + fl - 56, 26, 14);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 38, oy + fl - 30, 140, 10);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 48, oy + fl - 20, 8, 20);
      ctx.fillRect(ox + 160, oy + fl - 20, 8, 20);
      drawPlant(ox, oy, 212, fl, 1.15, dark);
    }

    // ==================== ROW 1: 8 NEW HOME-SPECIFIC CELLS (8..15) ====================

    // Cell 8: Kitchen with hanging pan rack (bold unmistakable overhead pan rack + copper pans + counter)
    {
      const { ox, oy } = cellOrigin(8);
      // Hanging iron pot rack + chains
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 58, oy + 12, 4, 34);
      ctx.fillRect(ox + 194, oy + 12, 4, 34);
      ctx.fillRect(ox + 40, oy + 44, 176, 11);
      // 5 bold hanging pans & pots (clear copper/steel silhouettes readable at 30 m!)
      const pans = [
        [60, 32, 14, "#c97442"],
        [92, 44, 16, "#9aa4ad"],
        [128, 36, 19, "#d4824a"],
        [164, 46, 15, "#8d98a2"],
        [194, 30, 13, "#c46d3c"],
      ];
      for (const [px, plen, pr, pcol] of pans) {
        ctx.fillStyle = dark;
        ctx.fillRect(ox + px - 2, oy + 55, 4, plen);
        ctx.fillStyle = pcol;
        ctx.beginPath();
        ctx.arc(ox + px, oy + 55 + plen + pr * 0.65, pr, 0, PI2);
        ctx.fill();
        ctx.fillStyle = "#ffe2c0";
        ctx.beginPath();
        ctx.arc(ox + px - pr * 0.28, oy + 55 + plen + pr * 0.4, pr * 0.28, 0, PI2);
        ctx.fill();
      }
      // Subtle tile backsplash & under-counter warm strip
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 22, oy + fl - 116, 212, 46);
      maskRect(ox, oy, 30, fl - 114, 196, 8, "rgb(0,175,0)");
      // Countertop, oven, cabinets & kettle
      ctx.fillStyle = stone;
      ctx.fillRect(ox + 18, oy + fl - 72, 220, 10);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 22, oy + fl - 62, 212, 62);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 94, oy + fl - 56, 68, 48);
      ctx.fillStyle = "#525a64";
      ctx.fillRect(ox + 102, oy + fl - 46, 52, 28);
      // Kettle & herb pot on counter
      ctx.fillStyle = rust;
      ctx.beginPath();
      ctx.arc(ox + 124, oy + fl - 80, 11, 0, PI2);
      ctx.fill();
      drawPlant(ox, oy, 48, fl - 72, 0.55);
      // Stools in foreground
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 44, oy + fl - 40, 26, 7);
      ctx.fillRect(ox + 184, oy + fl - 40, 26, 7);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 48, oy + fl - 33, 4, 33);
      ctx.fillRect(ox + 62, oy + fl - 33, 4, 33);
      ctx.fillRect(ox + 188, oy + fl - 33, 4, 33);
      ctx.fillRect(ox + 202, oy + fl - 33, 4, 33);
    }

    // Cell 9: Kids' room with bunk bed & toys (unmistakable tall bunk bed + ladder + bright toys)
    {
      const { ox, oy } = cellOrigin(9);
      // Colourful pennant bunting across ceiling
      const bCols = [rust, och, teal, "#e67e51", "#5a8ec4"];
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = bCols[i % bCols.length];
        const bx = 24 + i * 30;
        ctx.beginPath();
        ctx.moveTo(ox + bx, oy + 24);
        ctx.lineTo(ox + bx + 24, oy + 24);
        ctx.lineTo(ox + bx + 12, oy + 44);
        ctx.closePath();
        ctx.fill();
      }
      // Tall wooden bunk bed frame (bold silhouette!)
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 24, oy + fl - 178, 12, 178); // left post
      ctx.fillRect(ox + 166, oy + fl - 178, 12, 178); // right post
      // Top bunk mattress, bright quilt, pillow & safety rail
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 36, oy + fl - 152, 130, 24);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 40, oy + fl - 160, 34, 14);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 24, oy + fl - 130, 154, 12);
      ctx.fillRect(ox + 36, oy + fl - 168, 102, 7); // guard rail
      // Bottom bunk mattress, teal quilt & pillow
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 36, oy + fl - 60, 130, 24);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 40, oy + fl - 68, 34, 14);
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 24, oy + fl - 36, 154, 12);
      // Prominent vertical ladder on right side of bunk bed
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 136, oy + fl - 156, 6, 156);
      ctx.fillRect(ox + 160, oy + fl - 156, 6, 156);
      for (let r = 0; r < 6; r++) {
        ctx.fillRect(ox + 136, oy + fl - 24 - r * 24, 30, 5);
      }
      // Toy chest + colourful stacked blocks + night-light
      ctx.fillStyle = och;
      ctx.fillRect(ox + 188, oy + fl - 44, 48, 44);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 194, oy + fl - 62, 16, 18);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 212, oy + fl - 60, 16, 16);
      ctx.fillStyle = "#f4c842";
      ctx.fillRect(ox + 202, oy + fl - 76, 15, 14);
      maskGlowCircle(ox, oy, 212, fl - 110, 16, "rgb(0,190,0)");
    }

    // Cell 10: Art studio with easel & canvases (unmistakable center A-frame easel + bright canvas)
    {
      const { ox, oy } = cellOrigin(10);
      // Track light overhead
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 56, oy + 20, 144, 6);
      maskGlowCircle(ox, oy, 128, 34, 24, "rgb(0,200,0)");
      // Stacked canvases leaning against left wall
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 22, oy + fl - 96, 46, 96);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 27, oy + fl - 90, 36, 84);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 38, oy + fl - 72, 42, 72);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 43, oy + fl - 67, 32, 62);
      // Big unmistakable wooden A-frame easel center-stage!
      ctx.strokeStyle = wood;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(ox + 128, oy + 42);
      ctx.lineTo(ox + 82, oy + fl);
      ctx.moveTo(ox + 128, oy + 42);
      ctx.lineTo(ox + 174, oy + fl);
      ctx.moveTo(ox + 128, oy + 42);
      ctx.lineTo(ox + 128, oy + fl - 10);
      ctx.stroke();
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 78, oy + fl - 84, 100, 10); // canvas ledge
      // Bright high-contrast painting resting on the easel
      ctx.fillStyle = "#f2ebe0";
      ctx.fillRect(ox + 84, oy + 68, 88, 92);
      ctx.fillStyle = "#3c7da8";
      ctx.fillRect(ox + 89, oy + 73, 78, 42);
      ctx.fillStyle = "#e06d3c";
      ctx.fillRect(ox + 89, oy + 115, 78, 40);
      ctx.fillStyle = "#f6d458";
      ctx.beginPath();
      ctx.arc(ox + 128, oy + 108, 17, 0, PI2);
      ctx.fill();
      // Paint stool, jars & palette on right
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 190, oy + fl - 54, 38, 8);
      ctx.fillRect(ox + 196, oy + fl - 46, 6, 46);
      ctx.fillRect(ox + 216, oy + fl - 46, 6, 46);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 196, oy + fl - 68, 10, 14);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 210, oy + fl - 66, 10, 12);
    }

    // Cell 11: Music corner with guitars on the wall (3 bold guitars + keyboard + amp stack)
    {
      const { ox, oy } = cellOrigin(11);
      // Acoustic wall foam tiles subtle backdrop
      ctx.fillStyle = "#484d57";
      ctx.fillRect(ox + 24, oy + 32, 208, 106);
      // 3 unmistakable wall-mounted guitars!
      drawGuitar(ox, oy, 58, 94, "#c98542", dark, -0.08);
      drawGuitar(ox, oy, 124, 92, "#c83c36", cream, 0.03);
      drawGuitar(ox, oy, 190, 96, "#4a7fa6", cream, 0.10);
      // Keyboard / synth on X-stand
      ctx.strokeStyle = dark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ox + 44, oy + fl - 64);
      ctx.lineTo(ox + 124, oy + fl);
      ctx.moveTo(ox + 124, oy + fl - 64);
      ctx.lineTo(ox + 44, oy + fl);
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 28, oy + fl - 76, 114, 16);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 34, oy + fl - 68, 102, 6);
      // Twin guitar amp stack + mic stand
      ctx.fillStyle = "#22252b";
      ctx.fillRect(ox + 154, oy + fl - 92, 66, 92);
      ctx.fillStyle = "#3a3f48";
      ctx.fillRect(ox + 162, oy + fl - 84, 50, 34);
      ctx.fillRect(ox + 162, oy + fl - 42, 50, 34);
      ctx.fillStyle = "#181b20";
      ctx.beginPath();
      ctx.arc(ox + 187, oy + fl - 67, 13, 0, PI2);
      ctx.arc(ox + 187, oy + fl - 25, 13, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 210, fl - 86, 8, "rgb(0,230,0)");
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 228, oy + fl - 122, 4, 122);
      ctx.fillRect(ox + 216, oy + fl - 5, 26, 5);
    }

    // Cell 12: Bookshelf-lined reading nook (floor-to-ceiling books + rolling ladder + cozy chair)
    {
      const { ox, oy } = cellOrigin(12);
      // Full-wall wooden library shelves
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 18, oy + 22, 220, fl - 22);
      for (let s = 0; s < 6; s++) {
        const sy = 30 + s * 35;
        ctx.fillStyle = wood;
        ctx.fillRect(ox + 18, oy + sy + 28, 220, 7);
        drawBooks(ox, oy, 24, sy + 2, 208, 26, s * 19 + 5);
      }
      // Rolling wooden library ladder (diagonal iconic silhouette!)
      ctx.strokeStyle = woodL;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ox + 186, oy + 26);
      ctx.lineTo(ox + 156, oy + fl);
      ctx.moveTo(ox + 210, oy + 26);
      ctx.lineTo(ox + 180, oy + fl);
      ctx.stroke();
      for (let r = 0; r < 7; r++) {
        const t = r / 6;
        const rx = 186 - t * 28;
        const ry = 42 + t * 182;
        ctx.fillStyle = woodL;
        ctx.fillRect(ox + rx, oy + ry, 24, 4);
      }
      // Cozy reading armchair + warm reading lamp in front
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 48, oy + fl - 76, 74, 56);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 54, oy + fl - 20, 8, 20);
      ctx.fillRect(ox + 108, oy + fl - 20, 8, 20);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 34, oy + fl - 122, 4, 122);
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 22, oy + fl - 142, 28, 22);
      maskGlowCircle(ox, oy, 36, fl - 130, 24, "rgb(0,230,0)");
    }

    // Cell 13: Home gym (squat rack + heavy loaded barbell + bench + hanging punching bag)
    {
      const { ox, oy } = cellOrigin(13);
      // Tall steel squat rack
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 42, oy + 42, 10, fl - 42);
      ctx.fillRect(ox + 136, oy + 42, 10, fl - 42);
      ctx.fillRect(ox + 42, oy + 42, 104, 10);
      ctx.fillRect(ox + 42, oy + 82, 104, 6);
      // Heavy loaded barbell (big round weight plates readable at 30 m!)
      ctx.fillStyle = "#9ca4ae";
      ctx.fillRect(ox + 18, oy + 124, 152, 6);
      ctx.fillStyle = "#1c1f24";
      ctx.beginPath();
      ctx.arc(ox + 32, oy + 127, 22, 0, PI2);
      ctx.arc(ox + 156, oy + 127, 22, 0, PI2);
      ctx.fill();
      ctx.fillStyle = rust;
      ctx.beginPath();
      ctx.arc(ox + 32, oy + 127, 8, 0, PI2);
      ctx.arc(ox + 156, oy + 127, 8, 0, PI2);
      ctx.fill();
      // Weight bench
      ctx.fillStyle = charc;
      ctx.fillRect(ox + 60, oy + fl - 56, 68, 14);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 68, oy + fl - 42, 8, 42);
      ctx.fillRect(ox + 112, oy + fl - 42, 8, 42);
      // Heavy punching bag hanging on right + dumbbell rack below
      ctx.fillStyle = "#8a929c";
      ctx.fillRect(ox + 206, oy + 14, 4, 34);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 188, oy + 46, 38, 102);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 188, oy + 62, 38, 8);
      ctx.fillStyle = charc;
      ctx.fillRect(ox + 168, oy + fl - 46, 66, 46);
      ctx.fillStyle = "#1d2026";
      for (let d = 0; d < 3; d++) {
        ctx.fillRect(ox + 174 + d * 20, oy + fl - 56, 14, 10);
        ctx.fillRect(ox + 174 + d * 20, oy + fl - 28, 14, 10);
      }
    }

    // Cell 14: Plant-jungle room (dense botanical foliage, hanging vines, tiered plant stand)
    {
      const { ox, oy } = cellOrigin(14);
      // Warm grow-light strip overhead
      ctx.fillStyle = shade;
      ctx.fillRect(ox + 44, oy + 16, 168, 8);
      maskRect(ox, oy, 46, 18, 164, 8, "rgb(0,185,0)");
      // 3 hanging macrame planters dripping vines
      drawHangingPlant(ox, oy, 54, 24, 34, 1.15);
      drawHangingPlant(ox, oy, 128, 24, 26, 1.25);
      drawHangingPlant(ox, oy, 202, 24, 38, 1.1);
      // Tiered wooden plant shelves
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 78, oy + fl - 122, 6, 122);
      ctx.fillRect(ox + 172, oy + fl - 122, 6, 122);
      ctx.fillRect(ox + 74, oy + fl - 114, 108, 7);
      ctx.fillRect(ox + 74, oy + fl - 68, 108, 7);
      ctx.fillRect(ox + 74, oy + fl - 24, 108, 7);
      // Dense layered potted jungle everywhere!
      drawPlant(ox, oy, 102, fl - 114, 0.78, terra);
      drawPlant(ox, oy, 150, fl - 114, 0.85, cream);
      drawPlant(ox, oy, 128, fl - 68, 0.95, terra);
      drawPlant(ox, oy, 44, fl, 1.55, terra);
      drawPlant(ox, oy, 212, fl, 1.50, stone);
      drawPlant(ox, oy, 128, fl, 1.20, terra);
    }

    // Cell 15: Moving boxes (stacked corrugated cardboard boxes, tape, red dolly, rolled rug)
    {
      const { ox, oy } = cellOrigin(15);
      const drawBox = (x, y, w, h, col = "#b98e5e") => {
        ctx.fillStyle = col;
        ctx.fillRect(ox + x, oy + y, w, h);
        ctx.strokeStyle = "#7a5834";
        ctx.lineWidth = 3;
        ctx.strokeRect(ox + x, oy + y, w, h);
        // Packing tape strip across top seam & center
        ctx.fillStyle = "#dfd0b4";
        ctx.fillRect(ox + x + w * 0.42, oy + y, w * 0.16, h * 0.36);
        ctx.fillRect(ox + x + 2, oy + y + 6, w - 4, 5);
        // Little red FRAGILE stamp
        ctx.fillStyle = rust;
        ctx.fillRect(ox + x + 8, oy + y + h - 14, 14, 6);
      };
      // Bare dangling pendant light
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 128, oy + 12, 3, 46);
      ctx.fillStyle = "#fff5d6";
      ctx.beginPath();
      ctx.arc(ox + 129, oy + 64, 8, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 129, 64, 24, "rgb(0,220,0)");
      // Rolled patterned rug leaning left
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 22, oy + fl - 134, 22, 134);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 22, oy + fl - 112, 22, 14);
      ctx.fillRect(ox + 22, oy + fl - 56, 22, 14);
      // Big unmistakable pyramid of cardboard moving boxes
      drawBox(48, fl - 62, 74, 62, "#be9362");
      drawBox(124, fl - 56, 68, 56, "#ae8253");
      drawBox(58, fl - 118, 62, 56, "#c79d6c");
      drawBox(122, fl - 106, 56, 50, "#b78b5c");
      drawBox(82, fl - 160, 54, 44, "#cca272");
      // Red hand truck / dolly on right
      ctx.fillStyle = "#c23b32";
      ctx.fillRect(ox + 216, oy + fl - 126, 8, 118);
      ctx.fillRect(ox + 196, oy + fl - 12, 30, 8);
      ctx.fillRect(ox + 206, oy + fl - 126, 18, 7);
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(ox + 222, oy + fl - 10, 10, 0, PI2);
      ctx.fill();
    }

    // ==================== ROW 2: 4 SCREEN CELLS (16..19) + 4 UNIT CELLS (20..23) ====================

    // Cell 16: Living room with HUGE ultra-thin wall TV + sofa facing it
    {
      const { ox, oy } = cellOrigin(16);
      // Colossal ultra-thin wall TV covering most of the back wall!
      drawScreen(ox, oy, 24, 34, 208, 116, 4);
      // Sleek floating media bar + slim tower speakers
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 34, oy + 162, 188, 18);
      ctx.fillStyle = "#1c2028";
      ctx.fillRect(ox + 72, oy + 154, 112, 8);
      ctx.fillRect(ox + 18, oy + 156, 12, 74);
      ctx.fillRect(ox + 226, oy + 156, 12, 74);
      // Dark sofa back silhouette in lower foreground facing the giant TV
      ctx.fillStyle = "#2c313a";
      ctx.fillRect(ox + 48, oy + fl - 48, 160, 48);
      ctx.fillRect(ox + 40, oy + fl - 38, 16, 38);
      ctx.fillRect(ox + 200, oy + fl - 38, 16, 38);
      ctx.fillStyle = "#4b5260";
      ctx.fillRect(ox + 58, oy + fl - 52, 42, 12);
      ctx.fillRect(ox + 156, oy + fl - 52, 42, 12);
    }

    // Cell 17: Gaming den (same giant wall TV + gaming chair + controller on table + rug + LED strips)
    {
      const { ox, oy } = cellOrigin(17);
      // Neon LED strip cove framing the ceiling & behind the giant TV!
      maskRect(ox, oy, 16, 20, 224, 8, "rgb(0,255,0)");
      maskRect(ox, oy, 16, 32, 8, 122, "rgb(0,220,0)");
      maskRect(ox, oy, 232, 32, 8, 122, "rgb(0,220,0)");
      ctx.fillStyle = "#c8e0ff";
      ctx.fillRect(ox + 18, oy + 20, 220, 5);
      // Giant wall TV
      drawScreen(ox, oy, 28, 36, 200, 110, 4);
      // Patterned gaming rug strip
      ctx.fillStyle = "#48345e";
      ctx.fillRect(ox + 24, oy + fl - 12, 208, 12);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 42, oy + fl - 9, 172, 6);
      // Low coffee table + unmistakable game controller silhouette
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 36, oy + fl - 36, 94, 9);
      ctx.fillRect(ox + 44, oy + fl - 27, 6, 27);
      ctx.fillRect(ox + 118, oy + fl - 27, 6, 27);
      ctx.fillStyle = "#e0e6ee";
      ctx.fillRect(ox + 68, oy + fl - 46, 28, 10);
      ctx.beginPath();
      ctx.arc(ox + 70, oy + fl - 40, 7, 0, PI2);
      ctx.arc(ox + 94, oy + fl - 40, 7, 0, PI2);
      ctx.fill();
      // High-back winged racing gaming chair silhouette on right!
      ctx.fillStyle = "#1e222a";
      ctx.fillRect(ox + 156, oy + fl - 102, 52, 66);
      ctx.fillRect(ox + 148, oy + fl - 84, 12, 42);
      ctx.fillRect(ox + 204, oy + fl - 84, 12, 42);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 164, oy + fl - 96, 8, 54);
      ctx.fillRect(ox + 192, oy + fl - 96, 8, 54);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 178, oy + fl - 36, 8, 36);
      ctx.fillRect(ox + 158, oy + fl - 8, 48, 8);
    }

    // Cell 18: PC battle-station (curved ultrawide + 2nd vertical monitor + RGB under-desk + VR headset on stand)
    {
      const { ox, oy } = cellOrigin(18);
      // Curved ultrawide main monitor + tall vertical second monitor
      drawScreen(ox, oy, 48, 78, 114, 62, 4);
      drawScreen(ox, oy, 170, 62, 36, 80, 4);
      // Monitor stands
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 100, oy + 142, 10, 18);
      ctx.fillRect(ox + 184, oy + 144, 8, 16);
      // Wide battle-station desk + bright RGB under-desk LED strip!
      ctx.fillStyle = "#262a33";
      ctx.fillRect(ox + 20, oy + 158, 216, 12);
      ctx.fillRect(ox + 24, oy + 170, 10, fl - 170);
      ctx.fillRect(ox + 222, oy + 170, 10, fl - 170);
      maskRect(ox, oy, 26, 170, 204, 14, "rgb(0,255,0)");
      // Glowing glass-side PC tower on left of desk
      ctx.fillStyle = "#1b1f27";
      ctx.fillRect(ox + 22, oy + 106, 22, 52);
      maskRect(ox, oy, 26, 112, 14, 40, "rgb(0,235,0)");
      // VR headset resting on a stand beside the monitors on the right!
      ctx.fillStyle = "#525864";
      ctx.fillRect(ox + 220, oy + 138, 6, 20);
      ctx.fillRect(ox + 212, oy + 154, 22, 4);
      ctx.fillStyle = "#e6ebf0";
      ctx.fillRect(ox + 210, oy + 124, 24, 15);
      ctx.fillStyle = "#1f242c";
      ctx.fillRect(ox + 213, oy + 127, 18, 9);
      // Gaming chair silhouette tucked in front
      ctx.fillStyle = "#252932";
      ctx.fillRect(ox + 88, oy + fl - 74, 44, 44);
      ctx.fillRect(ox + 106, oy + fl - 30, 8, 30);
      ctx.fillRect(ox + 88, oy + fl - 7, 44, 7);
    }

    // Cell 19: VR room (ring-shaped omnidirectional VR treadmill platform + waist harness + hanging headset + floor lights)
    {
      const { ox, oy } = cellOrigin(19);
      // Soft glowing floor-edge perimeter light strips!
      maskRect(ox, oy, 14, fl - 10, 228, 10, "rgb(0,245,0)");
      ctx.fillStyle = "#b8ecff";
      ctx.fillRect(ox + 16, oy + fl - 6, 224, 5);
      // Small spectator/telemetry wall display on upper right
      drawScreen(ox, oy, 182, 50, 48, 38, 3);
      // VR headset hanging on a wall hook on left with coiled cable
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 32, oy + 84, 14, 6);
      ctx.fillStyle = "#e6edf4";
      ctx.fillRect(ox + 28, oy + 92, 26, 18);
      ctx.fillStyle = "#1b2028";
      ctx.fillRect(ox + 32, oy + 96, 18, 10);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ox + 42, oy + 118, 9, 0, PI2);
      ctx.stroke();
      // Tracking sensor pods in upper corners
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 22, oy + 24, 12, 12);
      ctx.fillRect(ox + 222, oy + 24, 12, 12);
      maskGlowCircle(ox, oy, 28, 30, 7, "rgb(0,220,0)");
      maskGlowCircle(ox, oy, 228, 30, 7, "rgb(0,220,0)");
      // Unmistakable circular VR omnidirectional treadmill platform + waist harness ring center-stage!
      // Rear curved support column
      ctx.fillStyle = "#3c434f";
      ctx.fillRect(ox + 122, oy + 118, 12, 76);
      // Waist-level circular harness ring (bold unmistakable ellipse!)
      ctx.strokeStyle = "#d8e4f0";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 132, 48, 14, 0, 0, PI2);
      ctx.stroke();
      ctx.strokeStyle = "#4ec6e8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 132, 48, 14, 0, 0, PI2);
      ctx.stroke();
      // Wide ring-shaped treadmill dish platform on floor
      ctx.fillStyle = "#262b34";
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 206, 76, 26, 0, 0, PI2);
      ctx.fill();
      ctx.strokeStyle = "#62d8f8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 204, 68, 21, 0, 0, PI2);
      ctx.stroke();
      ctx.fillStyle = "#353c48";
      ctx.beginPath();
      ctx.ellipse(ox + 128, oy + 204, 48, 14, 0, 0, PI2);
      ctx.fill();
      // Glowing treadmill base ring in mask G channel
      mctx.strokeStyle = "rgb(0,255,0)";
      mctx.lineWidth = 7;
      mctx.beginPath();
      mctx.ellipse(ox + 128, oy + 204, 68, 21, 0, 0, PI2);
      mctx.stroke();
    }

    // Cell 20: Greenhouse unit interior (packed botanical shelves, hanging ferns, lush canopy, grow lights)
    {
      const { ox, oy } = cellOrigin(20);
      // Botanical grow-light bars along ceiling
      ctx.fillStyle = "#d8ffda";
      ctx.fillRect(ox + 26, oy + 18, 204, 8);
      maskRect(ox, oy, 26, 18, 204, 12, "rgb(0,255,0)");
      // Conservatory trellis posts
      ctx.fillStyle = "#3a5442";
      ctx.fillRect(ox + 20, oy + 24, 6, fl - 24);
      ctx.fillRect(ox + 230, oy + 24, 6, fl - 24);
      ctx.fillRect(ox + 20, oy + 114, 216, 6);
      ctx.fillRect(ox + 20, oy + 178, 216, 6);
      // Hanging ferns & overflowing lush pots across every shelf
      drawHangingPlant(ox, oy, 64, 24, 28, 1.25);
      drawHangingPlant(ox, oy, 132, 24, 22, 1.35);
      drawHangingPlant(ox, oy, 194, 24, 30, 1.2);
      drawPlant(ox, oy, 54, 114, 0.9, terra);
      drawPlant(ox, oy, 112, 114, 0.95, stone);
      drawPlant(ox, oy, 174, 114, 0.9, terra);
      drawPlant(ox, oy, 60, 178, 1.05, terra);
      drawPlant(ox, oy, 128, 178, 1.15, terra);
      drawPlant(ox, oy, 196, 178, 1.0, stone);
      drawPlant(ox, oy, 48, fl, 1.35, terra);
      drawPlant(ox, oy, 114, fl, 1.45, terra);
      drawPlant(ox, oy, 182, fl, 1.40, stone);
    }

    // Cell 21: Mid-renovation interior (translucent plastic sheeting, tall A-frame ladder, paint cans, bare bulb)
    {
      const { ox, oy } = cellOrigin(21);
      // Translucent plastic dust-sheeting panels taped to upper wall/ceiling
      ctx.fillStyle = "rgba(218, 228, 236, 0.56)";
      ctx.fillRect(ox + 16, oy + 26, 78, 196);
      ctx.fillRect(ox + 168, oy + 32, 72, 186);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox + 34, oy + 28); ctx.lineTo(ox + 26, oy + 218);
      ctx.moveTo(ox + 68, oy + 28); ctx.lineTo(ox + 76, oy + 216);
      ctx.moveTo(ox + 190, oy + 34); ctx.lineTo(ox + 184, oy + 212);
      ctx.stroke();
      // Blue painter's tape strips holding sheets
      ctx.fillStyle = "#3c7ec8";
      ctx.fillRect(ox + 20, oy + 24, 70, 6);
      ctx.fillRect(ox + 170, oy + 30, 68, 6);
      // Bare incandescent bulb dangling from a cord!
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 127, oy + 10, 3, 44);
      ctx.fillStyle = "#fff9e2";
      ctx.beginPath();
      ctx.arc(ox + 128, oy + 60, 9, 0, PI2);
      ctx.fill();
      maskGlowCircle(ox, oy, 128, 60, 34, "rgb(0,255,0)");
      // Bold unmistakable yellow/wood A-frame stepladder center-stage!
      ctx.strokeStyle = "#e0a628";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ox + 122, oy + 82); ctx.lineTo(ox + 88, oy + fl);
      ctx.moveTo(ox + 136, oy + 82); ctx.lineTo(ox + 170, oy + fl);
      ctx.stroke();
      ctx.fillStyle = "#b88218";
      ctx.fillRect(ox + 114, oy + 78, 30, 8);
      for (let s = 0; s < 5; s++) {
        const sy = 108 + s * 28;
        const hw = 14 + s * 6;
        ctx.fillRect(ox + 129 - hw, oy + sy, hw * 2, 5);
      }
      // Paint buckets & roller tray on floor
      ctx.fillStyle = "#d8dce0";
      ctx.fillRect(ox + 46, oy + fl - 32, 26, 32);
      ctx.fillRect(ox + 184, oy + fl - 26, 24, 26);
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 48, oy + fl - 22, 22, 10);
    }

    // Cell 22: Workshop unit interior (heavy workbench, pegboard of tools, tool chest, shop lamp)
    {
      const { ox, oy } = cellOrigin(22);
      // Industrial overhead fluorescent shop lamp
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 72, oy + 12, 3, 22);
      ctx.fillRect(ox + 180, oy + 12, 3, 22);
      ctx.fillStyle = "#e8f4ff";
      ctx.fillRect(ox + 54, oy + 32, 148, 10);
      maskRect(ox, oy, 56, 34, 144, 10, "rgb(0,240,0)");
      // Pegboard panel packed with recognizable tool silhouettes
      ctx.fillStyle = "#b89b74";
      ctx.fillRect(ox + 28, oy + 58, 200, 92);
      ctx.strokeStyle = woodD;
      ctx.lineWidth = 4;
      ctx.strokeRect(ox + 28, oy + 58, 200, 92);
      // Handsaw, hammers, wrenches, T-square, clamps
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 44, oy + 72, 12, 46); // saw blade
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 40, oy + 68, 20, 12); // saw handle
      for (let w = 0; w < 4; w++) {
        ctx.fillStyle = "#48505a";
        ctx.fillRect(ox + 76 + w * 18, oy + 74, 7, 34 + (w % 2) * 14);
        ctx.beginPath();
        ctx.arc(ox + 79 + w * 18, oy + 74, 7, 0, PI2);
        ctx.fill();
      }
      // Hammer & T-square
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 158, oy + 80, 6, 46);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 148, oy + 74, 26, 10);
      ctx.fillStyle = "#c8ced6";
      ctx.fillRect(ox + 190, oy + 70, 24, 6);
      ctx.fillRect(ox + 198, oy + 70, 8, 56);
      // Heavy timber workbench + vise + red rolling tool cabinet
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 22, oy + fl - 76, 212, 14);
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 28, oy + fl - 62, 10, 62);
      ctx.fillRect(ox + 216, oy + fl - 62, 10, 62);
      ctx.fillStyle = slate;
      ctx.fillRect(ox + 34, oy + fl - 92, 22, 16); // bench vise
      ctx.fillStyle = "#b8362e";
      ctx.fillRect(ox + 144, oy + fl - 62, 62, 58); // red tool chest
      ctx.fillStyle = "#e0e4e8";
      for (let d = 0; d < 4; d++) ctx.fillRect(ox + 152, oy + fl - 54 + d * 13, 46, 3);
    }

    // Cell 23: Double-height mezzanine upper deck (railing + loft slab + staircase + loft books/pendants)
    {
      const { ox, oy } = cellOrigin(23);
      // Twin warm loft pendant globes hanging from upper ceiling
      for (const lx of [72, 152]) {
        ctx.fillStyle = dark;
        ctx.fillRect(ox + lx, oy + 10, 3, 38);
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.arc(ox + lx + 1, oy + 54, 13, 0, PI2);
        ctx.fill();
        maskGlowCircle(ox, oy, lx + 1, 54, 22, "rgb(0,225,0)");
      }
      // Loft bookshelf & cozy chair on the mezzanine deck
      ctx.fillStyle = wood;
      ctx.fillRect(ox + 24, oy + 78, 72, 114);
      for (let s = 0; s < 3; s++) drawBooks(ox, oy, 28, 86 + s * 32, 64, 24, s * 13 + 7);
      ctx.fillStyle = och;
      ctx.fillRect(ox + 108, oy + 146, 52, 46);
      drawPlant(ox, oy, 174, 192, 0.85, terra);
      // Unmistakable horizontal mezzanine floor slab & sleek railing across lower edge!
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 12, oy + 216, 186, 20);
      ctx.fillStyle = woodL;
      ctx.fillRect(ox + 12, oy + 212, 186, 6);
      // Railing top bar & crisp vertical balusters
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 12, oy + 162, 182, 6);
      for (let b = 20; b <= 188; b += 18) {
        ctx.fillRect(ox + b, oy + 166, 3, 48);
      }
      // Diagonal staircase descending on the right side
      ctx.strokeStyle = wood;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ox + 194, oy + 216);
      ctx.lineTo(ox + 236, oy + 252);
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.fillRect(ox + 194, oy + 162, 6, 56);
    }

    // ==================== ROW 3: 8 WINDOW CLUTTER / SILL DECALS (24..31) ====================

    // Cell 24: Taped kids' drawings (3 bright crayon drawings with masking tape)
    {
      const { ox, oy } = cellOrigin(24);
      const drawKidSheet = (x, y, w, h, rot, kind) => {
        ctx.save();
        ctx.translate(ox + x, oy + y);
        ctx.rotate(rot);
        ctx.fillStyle = "#f8f4ea";
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        ctx.strokeStyle = "#d0c8b8";
        ctx.lineWidth = 2;
        ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
        if (kind === 0) {
          // Yellow sun + red-roofed house
          ctx.fillStyle = "#f2c230";
          ctx.beginPath(); ctx.arc(w * 0.22, -h * 0.22, 8, 0, PI2); ctx.fill();
          ctx.fillStyle = "#4c88c4";
          ctx.fillRect(-w * 0.28, 0, w * 0.44, h * 0.34);
          ctx.fillStyle = "#d8483c";
          ctx.beginPath();
          ctx.moveTo(-w * 0.34, 0); ctx.lineTo(w * 0.22, 0); ctx.lineTo(-w * 0.06, -h * 0.26);
          ctx.closePath(); ctx.fill();
        } else if (kind === 1) {
          // Stick figure & rainbow
          ctx.strokeStyle = "#e0563c"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, h * 0.1, w * 0.34, Math.PI, 0); ctx.stroke();
          ctx.strokeStyle = "#3c9a5e"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, h * 0.1, w * 0.24, Math.PI, 0); ctx.stroke();
        } else {
          // Bright rocket ship
          ctx.fillStyle = "#d8483c";
          ctx.fillRect(-6, -14, 12, 24);
          ctx.fillStyle = "#f2b830";
          ctx.fillRect(-4, 10, 8, 9);
        }
        // Masking tape strips
        ctx.fillStyle = "rgba(235, 222, 188, 0.85)";
        ctx.fillRect(-10, -h * 0.5 - 4, 20, 8);
        ctx.restore();
      };
      drawKidSheet(62, 178, 46, 56, -0.08, 0);
      drawKidSheet(114, 188, 44, 52, 0.06, 1);
      drawKidSheet(188, 174, 42, 54, -0.05, 2);
    }

    // Cell 25: Cat silhouette on the sill (+ tiny succulent pot)
    {
      const { ox, oy } = cellOrigin(25);
      // Unmistakable seated cat silhouette!
      ctx.fillStyle = "#1c1f25";
      // Body
      ctx.beginPath();
      ctx.ellipse(ox + 178, oy + fl - 26, 20, 28, 0, 0, PI2);
      ctx.fill();
      // Head
      ctx.beginPath();
      ctx.arc(ox + 178, oy + fl - 58, 15, 0, PI2);
      ctx.fill();
      // Pointed ears
      ctx.beginPath();
      ctx.moveTo(ox + 165, oy + fl - 66); ctx.lineTo(ox + 168, oy + fl - 84); ctx.lineTo(ox + 176, oy + fl - 70);
      ctx.moveTo(ox + 191, oy + fl - 66); ctx.lineTo(ox + 188, oy + fl - 84); ctx.lineTo(ox + 180, oy + fl - 70);
      ctx.fill();
      // Curled tail sweeping up on the right
      ctx.strokeStyle = "#1c1f25";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ox + 194, oy + fl - 8);
      ctx.quadraticCurveTo(ox + 226, oy + fl - 16, ox + 216, oy + fl - 44);
      ctx.stroke();
      ctx.lineCap = "butt";
      // Small sill succulent on left
      drawPlant(ox, oy, 56, fl, 0.72, terra);
    }

    // Cell 26: Potted plants on the sill (cluster of 4 charming sill pots)
    {
      const { ox, oy } = cellOrigin(26);
      drawPlant(ox, oy, 48, fl, 0.88, terra);
      drawPlant(ox, oy, 98, fl, 0.68, cream);
      drawPlant(ox, oy, 166, fl, 0.96, stone);
      drawPlant(ox, oy, 214, fl, 0.72, terra);
    }

    // Cell 27: Fairy lights (draped catenary string of twinkling warm bulbs across top)
    {
      const { ox, oy } = cellOrigin(27);
      ctx.strokeStyle = "rgba(42, 46, 52, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const x = 14 + t * 228;
        const sag = Math.sin(t * PI * 2.0) * 18 + Math.sin(t * PI) * 24;
        const y = 26 + Math.abs(sag);
        if (i === 0) ctx.moveTo(ox + x, oy + y);
        else ctx.lineTo(ox + x, oy + y);
      }
      ctx.stroke();
      for (let i = 1; i <= 15; i++) {
        const t = i / 16;
        const x = 14 + t * 228;
        const sag = Math.sin(t * PI * 2.0) * 18 + Math.sin(t * PI) * 24;
        const y = 26 + Math.abs(sag);
        ctx.fillStyle = "#fff1c2";
        ctx.beginPath();
        ctx.arc(ox + x, oy + y, 4.2, 0, PI2);
        ctx.fill();
        maskGlowCircle(ox, oy, x, y, 10, "rgb(0,255,0)");
      }
    }

    // Cell 28: Flag / striped pennant / textile banner in upper corner
    {
      const { ox, oy } = cellOrigin(28);
      ctx.fillStyle = woodD;
      ctx.fillRect(ox + 20, oy + 24, 96, 5);
      const stripes = [rust, cream, teal, och, rust];
      for (let i = 0; i < stripes.length; i++) {
        ctx.fillStyle = stripes[i];
        ctx.fillRect(ox + 26, oy + 29 + i * 16, 84, 16);
      }
      // Subtle lower pennant notch
      ctx.fillStyle = och;
      ctx.beginPath();
      ctx.moveTo(ox + 26, oy + 109);
      ctx.lineTo(ox + 68, oy + 132);
      ctx.lineTo(ox + 110, oy + 109);
      ctx.closePath();
      ctx.fill();
    }

    // Cell 29: Posters & stickers taped to one side of the glass
    {
      const { ox, oy } = cellOrigin(29);
      // Retro bold poster
      ctx.fillStyle = "#1e3a52";
      ctx.fillRect(ox + 24, oy + 68, 66, 92);
      ctx.fillStyle = "#f2b838";
      ctx.beginPath(); ctx.arc(ox + 57, oy + 104, 18, 0, PI2); ctx.fill();
      ctx.fillStyle = "#d9563c";
      ctx.fillRect(ox + 32, oy + 130, 50, 10);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 32, oy + 144, 38, 6);
      // Second tilted flyer + small colourful stickers
      ctx.save();
      ctx.translate(ox + 188, oy + 138);
      ctx.rotate(0.08);
      ctx.fillStyle = "#ebe2ce";
      ctx.fillRect(-26, -34, 52, 68);
      ctx.fillStyle = teal;
      ctx.fillRect(-20, -26, 40, 34);
      ctx.fillStyle = rust;
      ctx.fillRect(-18, 14, 36, 8);
      ctx.restore();
      // Round window stickers
      ctx.fillStyle = och; ctx.beginPath(); ctx.arc(ox + 104, oy + 182, 9, 0, PI2); ctx.fill();
      ctx.fillStyle = rust; ctx.beginPath(); ctx.arc(ox + 124, oy + 194, 7, 0, PI2); ctx.fill();
    }

    // Cell 30: Hanging geometric mobile / sun-catcher + sill mug & books
    {
      const { ox, oy } = cellOrigin(30);
      ctx.strokeStyle = "#8c7248";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + 128, oy + 12); ctx.lineTo(ox + 128, oy + 52);
      ctx.moveTo(ox + 96, oy + 52); ctx.lineTo(ox + 160, oy + 52);
      ctx.moveTo(ox + 96, oy + 52); ctx.lineTo(ox + 96, oy + 84);
      ctx.moveTo(ox + 160, oy + 52); ctx.lineTo(ox + 160, oy + 96);
      ctx.stroke();
      ctx.fillStyle = och;
      ctx.beginPath(); ctx.arc(ox + 96, oy + 92, 10, 0, PI2); ctx.fill();
      ctx.fillStyle = teal;
      ctx.beginPath(); ctx.arc(ox + 160, oy + 104, 12, 0, PI2); ctx.fill();
      ctx.fillStyle = rust;
      ctx.beginPath(); ctx.arc(ox + 128, oy + 76, 8, 0, PI2); ctx.fill();
      // Mug & book stack on window sill
      ctx.fillStyle = teal;
      ctx.fillRect(ox + 42, oy + fl - 12, 46, 12);
      ctx.fillStyle = rust;
      ctx.fillRect(ox + 46, oy + fl - 22, 38, 10);
      ctx.fillStyle = cream;
      ctx.fillRect(ox + 58, oy + fl - 38, 14, 16);
    }

    // Cell 31: "FOR RENT" sign taped to glass (empty / for-rent units)
    {
      const { ox, oy } = cellOrigin(31);
      ctx.save();
      ctx.translate(ox + 128, oy + 150);
      ctx.rotate(-0.045);
      // Bright high-contrast placard
      ctx.fillStyle = "#f7f4ec";
      ctx.fillRect(-76, -46, 152, 92);
      ctx.strokeStyle = "#c82d26";
      ctx.lineWidth = 7;
      ctx.strokeRect(-71, -41, 142, 82);
      ctx.fillStyle = "#c82d26";
      ctx.fillRect(-68, -38, 136, 28);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FOR", 0, -24);
      ctx.fillStyle = "#1b2028";
      ctx.font = "bold 36px sans-serif";
      ctx.fillText("RENT", 0, 12);
      ctx.fillStyle = "#565d68";
      ctx.fillRect(-46, 30, 92, 4);
      // 4 masking tape strips holding it to the glass
      ctx.fillStyle = "rgba(232, 218, 182, 0.88)";
      ctx.fillRect(-82, -50, 26, 10);
      ctx.fillRect(56, -50, 26, 10);
      ctx.fillRect(-82, 40, 26, 10);
      ctx.fillRect(56, 40, 26, 10);
      ctx.restore();
    }

    const atlasTex = new THREE.CanvasTexture(cCol);
    atlasTex.wrapS = THREE.ClampToEdgeWrapping;
    atlasTex.wrapT = THREE.ClampToEdgeWrapping;
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = 4;

    const maskTex = new THREE.CanvasTexture(cMask);
    maskTex.wrapS = THREE.ClampToEdgeWrapping;
    maskTex.wrapT = THREE.ClampToEdgeWrapping;
    maskTex.colorSpace = THREE.NoColorSpace;
    maskTex.anisotropy = 4;

    return { atlasTex, maskTex };
  }

  const homeAtlases = homesNew ? buildHomeAtlases() : null;
  const uHomeRoomSize = { value: new THREE.Vector3(4.6, 2.6, 3.2) };

  // (Gemini 12-10, rim-03) 1-ULP pull-forward against coplanar seams; ?zfix=0 = off
  const rimZFix = !(typeof location !== "undefined" && /(?:[?&])zfix=0(?:&|$)/.test(location.search));
  const rimWallMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.78, metalness: 0.08,
    ...(rimZFix ? { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } : {}),
  }), "rimWallBase", kU);

  if (!homesNew) {
    // ?homes=0 fallback: exact legacy wall shader for before/after comparison and rollback
    const prev = rimWallMat.onBeforeCompile;
    rimWallMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uCityHour = cityU.uCityHour;
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uSecTex = { value: secTex };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vRimP;\nvarying vec3 vRimN;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRimP = transformed;\nvRimN = normalize(objectNormal);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vRimP;
          varying vec3 vRimN;
          uniform float uCityHour;
          uniform float uNight;
          uniform float uTime;
          uniform sampler2D uSecTex;
          float rimH1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float rimH2(vec2 p) { return fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453); }
          float rimTargetLit(float hr) {
            float h = mod(hr, 24.0);
            float eveUp = smoothstep(17.0, 19.5, h);
            float lateDn = 1.0 - smoothstep(22.5, 24.0, h);
            float postMid = 1.0 - smoothstep(0.0, 1.5, h);
            float eve = eveUp * lateDn + postMid * step(h, 2.5);
            float dawn = smoothstep(4.5, 6.0, h) * (1.0 - smoothstep(6.8, 8.5, h));
            float nightBase = (1.0 - smoothstep(6.5, 8.5, h)) + smoothstep(17.5, 19.5, h);
            nightBase = clamp(nightBase, 0.0, 1.0);
            float target = 0.05 + nightBase * 0.10 + clamp(eve, 0.0, 1.0) * 0.47 + dawn * 0.12;
            return clamp(target, 0.05, 0.65);
          }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          {
            const float RG_C = ${RG.toFixed(1)};
            const float Y_PROM = ${yProm.toFixed(2)};
            const float FL_H = ${FLOOR_H.toFixed(2)};
            float rad = length(vRimP.xz);
            float ang = atan(-vRimP.z, vRimP.x);
            if (ang < 0.0) ang += 6.2831853;
            float arc = ang * RG_C;
            float h = max(0.0, vRimP.y - Y_PROM);
            float fl = h / FL_H;
            float flIdx = floor(fl);
            float flF = fract(fl);
            float secIdx = floor(ang / (6.2831853 / 32.0));
            vec3 secCol = texture2D(uSecTex, vec2((secIdx + 0.5) / 32.0, 0.5)).rgb;

            // Branch-cut-free pixel footprint for smooth anti-aliasing at km range
            float pxW = length(vec2(dFdx(vRimP.x), dFdx(vRimP.z))) + length(vec2(dFdy(vRimP.x), dFdy(vRimP.z)));
            float pxH = abs(dFdx(vRimP.y)) + abs(dFdy(vRimP.y));
            float aaW = clamp(pxW * 0.14, 0.0, 1.0);
            float aaH = clamp(pxH * 0.35, 0.0, 1.0);
            float upright = 1.0 - smoothstep(0.45, 0.72, abs(vRimN.y));

            // Varied bay rhythm (seed breaks up any rigid grid)
            float bayIdx = floor(arc / 5.5);
            float bayF = fract(arc / 5.5);
            float bSeed = rimH1(vec2(bayIdx, flIdx));
            float cSeed = rimH2(vec2(bayIdx, floor(flIdx * 0.5)));
            float isDbl = step(0.86, cSeed) * step(3.5, flIdx); // ~14% double-height bays
            float isLoggia = step(0.74, bSeed) * (1.0 - isDbl); // ~26% recessed loggias
            float isDeep = step(0.35, bSeed) * (1.0 - isLoggia);

            // Sky streets at floors 11, 21, 31 (and physically recessed surfaces)
            float isSkyFl = step(abs(flIdx - 11.0), 0.45) + step(abs(flIdx - 21.0), 0.45) + step(abs(flIdx - 31.0), 0.45);
            isSkyFl = clamp(isSkyFl, 0.0, 1.0);
            float isShop = 1.0 - step(3.15, fl);
            float isRecessed = smoothstep(RG_C - 0.8, RG_C - 2.2, rad);

            // Warm stone / pale concrete wall base with subtle per-bay variation
            vec3 stone = mix(vec3(0.83, 0.79, 0.72), vec3(0.73, 0.68, 0.61), rimH1(vec2(bayIdx * 0.37, floor(flIdx * 0.25))));
            vec3 wood = vec3(0.50, 0.36, 0.24);
            vec3 albedo = stone;

            // Horizontal floor/balcony slab bands + warm wood undersides
            float skipSlab = isDbl * step(0.5, fract(flIdx * 0.5));
            float slabLine = (1.0 - smoothstep(0.08, 0.16, flF)) * (1.0 - skipSlab);
            float woodUnder = smoothstep(0.82, 0.90, flF) * (1.0 - smoothstep(0.95, 1.0, flF)) * (1.0 - skipSlab);
            float balcShadow = smoothstep(0.68, 0.96, flF) * (0.18 + 0.26 * isDeep + 0.28 * isLoggia) * (1.0 - skipSlab);
            albedo = mix(albedo, vec3(0.86, 0.83, 0.78), slabLine * (1.0 - aaH) * upright * 0.7);
            albedo = mix(albedo, wood, woodUnder * (1.0 - aaH) * upright * 0.85);
            albedo *= 1.0 - balcShadow * upright * (1.0 - aaH * 0.5);

            // Subtle sector accent colour on balcony rail trim / awnings
            float railBand = smoothstep(0.14, 0.19, flF) * (1.0 - smoothstep(0.32, 0.37, flF)) * (1.0 - isShop) * (1.0 - isSkyFl);
            float hasAwning = step(0.66, rimH2(vec2(bayIdx, flIdx))) * smoothstep(0.76, 0.86, flF) * (1.0 - isShop);
            albedo = mix(albedo, mix(stone, secCol, 0.55), (railBand * 0.35 + hasAwning * 0.65) * upright * (1.0 - aaW * 0.6));

            // Windows (2 panes per bay, mullions, dark recessed glass)
            float winCol = floor(arc / 2.75);
            float winF = fract(arc / 2.75);
            float winMaskX = step(0.14, winF) * step(winF, 0.86);
            float winTop = mix(0.82, 0.94, isShop);
            float winBot = mix(0.24, 0.10, isShop);
            float winMaskY = step(winBot, flF) * step(flF, winTop);
            float winMask = mix(winMaskX * winMaskY, 0.42, clamp(max(aaW, aaH), 0.0, 1.0)) * upright;
            if (isLoggia > 0.5) albedo *= mix(1.0, 0.76, upright);
            albedo = mix(albedo, vec3(0.10, 0.13, 0.17), winMask * 0.78);

            // Plants: balcony window boxes + organic vertical trailing vines
            float hasBox = step(0.62, rimH1(vec2(winCol, flIdx + 17.0))) * (1.0 - isShop) * (1.0 - isSkyFl);
            float boxBand = smoothstep(0.12, 0.18, flF) * (1.0 - smoothstep(0.29, 0.36, flF));
            vec3 leafCol = mix(vec3(0.18, 0.39, 0.16), vec3(0.31, 0.52, 0.21), rimH2(vec2(winCol, flIdx)));
            float boxMask = hasBox * boxBand * upright;

            float vCol = floor(arc / 7.2);
            float vSeed = rimH1(vec2(vCol, 91.0));
            float hasVine = step(0.83, vSeed); // ~17% of columns carry green trailing vines
            float vStart = 5.0 + rimH2(vec2(vCol, 3.0)) * 22.0;
            float vLen = 5.0 + rimH1(vec2(vCol, 7.0)) * 14.0;
            float vInY = step(vStart, fl) * step(fl, vStart + vLen);
            float vWave = 0.5 + 0.18 * sin(h * 0.35 + vSeed * 40.0);
            float vLocal = fract(arc / 7.2);
            float vBand = (1.0 - smoothstep(0.08, 0.22 + aaW * 0.25, abs(vLocal - vWave))) * hasVine * vInY * upright;
            float plantK = clamp(boxMask * (1.0 - aaH * 0.45) + vBand, 0.0, 1.0);
            albedo = mix(albedo, leafCol, plantK * 0.88);

            // Sky-street green horizontal stripes (clear from outside & up close)
            if (isSkyFl > 0.5) {
              vec3 skyLeaf = mix(vec3(0.20, 0.44, 0.19), vec3(0.34, 0.56, 0.24), rimH1(vec2(bayIdx, flIdx)));
              float planterStrip = (1.0 - smoothstep(0.32, 0.52, flF)) * upright;
              albedo = mix(albedo * 0.62, skyLeaf, clamp(planterStrip * 0.92 + aaH * 0.65, 0.0, 1.0));
            }

            // Shop awnings & warm stone trim in bottom 3 floors
            if (isShop > 0.5) {
              float shopAwning = smoothstep(0.82, 0.92, fract(fl)) * step(fl, 1.15);
              albedo = mix(albedo, mix(vec3(0.75, 0.66, 0.54), secCol, 0.6), shopAwning * upright);
              if (isRecessed > 0.2) albedo *= mix(1.0, 0.82, isRecessed);
            }

            // Horizontal soffits / floors inside recessed sky streets & plazas
            if (upright < 0.5) {
              albedo = vRimN.y > 0.0 ? vec3(0.68, 0.64, 0.58) : vec3(0.46, 0.38, 0.30);
            }

            diffuseColor.rgb *= albedo;
          }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            const float RG_C = ${RG.toFixed(1)};
            const float Y_PROM = ${yProm.toFixed(2)};
            const float FL_H = ${FLOOR_H.toFixed(2)};
            float ang = atan(-vRimP.z, vRimP.x);
            if (ang < 0.0) ang += 6.2831853;
            float arc = ang * RG_C;
            float h = max(0.0, vRimP.y - Y_PROM);
            float fl = h / FL_H;
            float flIdx = floor(fl);
            float flF = fract(fl);

            float pxW = length(vec2(dFdx(vRimP.x), dFdx(vRimP.z))) + length(vec2(dFdy(vRimP.x), dFdy(vRimP.z)));
            float pxH = abs(dFdx(vRimP.y)) + abs(dFdy(vRimP.y));
            float aa = clamp(max(pxW * 0.14, pxH * 0.35), 0.0, 1.0);
            float upright = 1.0 - smoothstep(0.45, 0.72, abs(vRimN.y));

            float isSkyFl = clamp(step(abs(flIdx - 11.0), 0.45) + step(abs(flIdx - 21.0), 0.45) + step(abs(flIdx - 31.0), 0.45), 0.0, 1.0);
            float isShop = 1.0 - step(3.15, fl);

            float winCol = floor(arc / 2.75);
            float winF = fract(arc / 2.75);
            float winMaskX = step(0.16, winF) * step(winF, 0.84);
            float winMaskY = step(mix(0.25, 0.12, isShop), flF) * step(flF, mix(0.80, 0.92, isShop));
            float winMask = mix(winMaskX * winMaskY, 0.38, aa) * upright;

            // Smooth clock-driven window lit state (no popping)
            float targetLit = rimTargetLit(uCityHour);
            float rWin = rimH1(vec2(winCol, flIdx));
            float drift = sin(uTime * 0.04 + rWin * 62.83) * 0.025;
            float litHome = smoothstep(rWin - 0.04, rWin + 0.04, targetLit + drift);
            // Smooth area-averaged blend at extreme distance so windows stay vibrant without aliasing
            float litK = mix(litHome, targetLit, aa * 0.85);

            // Warm 2700 K (75%), neutral-warm (20%), cool 4000 K (5%)
            float cPick = rimH2(vec2(winCol, flIdx));
            vec3 wCol = cPick > 0.94 ? vec3(0.80, 0.90, 1.00)
                      : cPick > 0.74 ? vec3(1.00, 0.88, 0.70)
                                     : vec3(1.00, 0.76, 0.46);
            wCol = mix(wCol, vec3(1.00, 0.80, 0.52), aa * 0.85);

            // Curtains: ~35% of lit windows half-dimmed on one side
            float hasCurtain = step(0.65, rimH1(vec2(winCol + 31.0, flIdx + 7.0)));
            float curtSide = step(0.5, winF);
            float curtDim = mix(1.0, mix(0.45, 0.85, curtSide), hasCurtain * (1.0 - aa));

            // Brightness ramps gently with night while staying faintly visible by day
            float glowGain = mix(0.18, 1.25, uNight);
            vec3 homeEm = wCol * winMask * litK * curtDim * glowGain;

            // Shopfronts (bottom 3 floors): steady inviting warm glow in evening/night
            float shopLit = mix(0.25, 0.92, clamp(uNight * 1.15, 0.0, 1.0));
            vec3 shopEm = vec3(1.00, 0.82, 0.56) * winMask * shopLit * mix(0.22, 1.35, uNight);

            // Sky streets: warm ambient strip glow along back wall at night
            vec3 skyEm = vec3(1.00, 0.84, 0.58) * (0.28 * upright) * mix(0.06, 0.72, uNight);

            vec3 em = mix(homeEm, shopEm, isShop);
            em = mix(em, skyEm, isSkyFl * 0.75);
            // (Claude 12-09) kill the night "white wall": windows seen edge-on or up close no longer blow out
            float rimNdv = abs(dot(normalize(normal), normalize(vViewPosition)));
            em *= mix(0.06, 1.0, smoothstep(0.03, 0.35, rimNdv));
            em *= mix(0.22, 1.0, smoothstep(25.0, 450.0, vHzD));
            totalEmissiveRadiance += em;
          }`);
    };
    rimWallMat.customProgramCacheKey = () => "rimWallShader";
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

  // ============================================================================
  // 2. SECOND GLASS CANOPY + GLOWING SEAM OUTLINE LINES
  // ============================================================================
  // (Steven 12-10) clear glass (1) is the default; ?rglass=0 = the old glass, 2..6 = the other test looks
  const RGLASS = (() => { try { const v = new URLSearchParams(location.search).get("rglass"); return v === null ? 1 : (parseInt(v, 10) || 0); } catch (e) { return 1; } })();
  const canopyMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0xaad4ff, transparent: true, opacity: 1.0,
    depthWrite: false, fog: false, side: THREE.DoubleSide,
  }), "rimCanopyBase", kU);
  canopyMat.blending = THREE.NormalBlending;
  {
    const prev = canopyMat.onBeforeCompile;
    canopyMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uSunDir = uSunDir;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vCanW;\nvarying vec3 vCanN;\nvarying vec2 vCanUV;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vCanUV = uv;
          vCanW = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vCanN = normalize(mat3(modelMatrix) * normal); // (Claude) basic material has no objectNormal`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vCanW;
          varying vec3 vCanN;
          varying vec2 vCanUV;
          uniform float uNight;
          uniform vec3 uSunDir;`)
        .replace("#include <common>", "#define RGLASS " + RGLASS + "\n#include <common>")
        .replace("#include <dithering_fragment>", `
          vec3 V = normalize(cameraPosition - vCanW);
          vec3 N = normalize(vCanN);
          float ndv = abs(dot(N, V));
          #if RGLASS == 0
          float fres = pow(1.0 - ndv, 2.8);
          // Faint ~10 m glass pane grid, anti-aliased cleanly at distance
          vec2 pF = fract(vCanUV);
          vec2 pAA = fwidth(vCanUV);
          vec2 pDist = min(pF, 1.0 - pF);
          float paneU = 1.0 - smoothstep(0.015, 0.03 + pAA.x * 1.4, pDist.x);
          float paneV = 1.0 - smoothstep(0.015, 0.03 + pAA.y * 1.4, pDist.y);
          float paneFade = 1.0 - clamp(max(pAA.x, pAA.y) * 2.2, 0.0, 1.0);
          float pane = max(paneU, paneV) * paneFade * 0.42;

          // Specular sky/sun sheen
          vec3 H = normalize(V + normalize(uSunDir));
          float spec = pow(max(dot(N, H), 0.0), 48.0) * (1.0 - uNight * 0.75) * 0.65;

          vec3 dayTint = vec3(0.66, 0.85, 1.00);
          vec3 nightTint = vec3(0.32, 0.56, 0.82);
          vec3 glassCol = mix(dayTint, nightTint, uNight);
          glassCol += vec3(0.95, 0.97, 1.0) * spec + vec3(0.55, 0.78, 0.98) * pane * 0.35;

          float alpha = clamp(0.07 + fres * 0.44 + pane * 0.14 + spec * 0.35, 0.05, 0.62);
          #else
          // (Claude 12-09) ?rglass=1..3 test options. 1 = clear glass like the city dome (no grid),
          // 2 = 1 + slim dark frames like a real curtain wall, 3 = 2 + soft sky reflection at grazing angles.
          float fres = pow(1.0 - ndv, 3.2);
          vec3 sunD = normalize(uSunDir);
          vec3 refl = reflect(-V, N);
          float specSharp = pow(max(dot(refl, sunD), 0.0), 96.0);
          float specBroad = pow(max(dot(refl, sunD), 0.0), 16.0);
          float transSheen = gl_FrontFacing ? 0.0 : pow(max(dot(-V, sunD), 0.0), 22.0) * 0.22;
          float sunHit = (specSharp * (gl_FrontFacing ? 1.15 : 0.72) + specBroad * 0.14 + transSheen) * (1.0 - uNight * 0.92);
          vec3 glassDay = vec3(0.76, 0.86, 0.96);
          vec3 glassNight = vec3(0.14, 0.19, 0.27);
          vec3 sunTint = mix(vec3(1.0, 0.97, 0.90), vec3(1.0, 0.86, 0.68), smoothstep(0.4, 0.0, sunD.y));
          vec3 glassCol = mix(glassDay, glassNight, uNight) * (0.55 - 0.18 * uNight) + sunTint * sunHit * 2.15;
          float alpha = clamp(mix(0.016, 0.010, uNight) + fres * mix(0.24, 0.12, uNight) + sunHit * 0.65, 0.0, 0.92);
          #if RGLASS == 2 || RGLASS == 3
          vec2 mF = fract(vCanUV);
          vec2 mAA = fwidth(vCanUV);
          vec2 mDist = min(mF, 1.0 - mF);
          float mU = 1.0 - smoothstep(0.006, 0.006 + mAA.x * 1.5, mDist.x);
          float mV = 1.0 - smoothstep(0.006, 0.006 + mAA.y * 1.5, mDist.y);
          float mFade = 1.0 - clamp(max(mAA.x, mAA.y) * 5.0, 0.0, 1.0);
          float mull = max(mU, mV) * mFade;
          glassCol = mix(glassCol, mix(vec3(0.20, 0.23, 0.27), vec3(0.04, 0.05, 0.07), uNight), mull);
          alpha = max(alpha, mull * 0.6);
          #endif
          float skyUp = clamp(refl.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 skyR = mix(vec3(0.84, 0.90, 0.97), vec3(0.42, 0.60, 0.86), skyUp) * (1.0 - uNight * 0.85);
          #if RGLASS == 3
          glassCol = mix(glassCol, skyR, fres * 0.65);
          alpha = clamp(alpha + fres * 0.14 * (1.0 - uNight), 0.0, 0.92);
          #endif
          #if RGLASS == 4
          // 4 = thick sea-green glass: clear head-on, a deep teal body tint that builds toward grazing, like a glass edge
          vec3 teal = mix(vec3(0.36, 0.66, 0.66), vec3(0.06, 0.16, 0.18), uNight);
          glassCol = mix(glassCol, teal, 0.55 + fres * 0.35);
          alpha = clamp(alpha + 0.035 + fres * 0.30, 0.0, 0.92);
          #endif
          #if RGLASS == 5
          // 5 = clear with a ceramic dot frit that thickens toward the promenade (like modern glass buildings)
          vec2 fC = vCanUV * 18.0;                       // ~0.55 m dot pitch
          vec2 fAA = fwidth(fC);
          float fDot = length(fract(fC) - 0.5);
          float fK = smoothstep(4.0, 12.5, vCanUV.y);    // denser low down
          float fR = mix(0.05, 0.36, fK);
          float fCov = 1.0 - smoothstep(fR - max(fAA.x, fAA.y), fR + max(fAA.x, fAA.y), fDot);
          float fFar = clamp(max(fAA.x, fAA.y) * 1.2, 0.0, 1.0);
          fCov = mix(fCov, 3.14 * fR * fR, fFar);        // far away: average coverage, no shimmer
          vec3 fritCol = mix(vec3(0.86, 0.88, 0.90), vec3(0.10, 0.11, 0.13), uNight);
          glassCol = mix(glassCol, fritCol, fCov * 0.8);
          alpha = max(alpha, fCov * 0.55);
          #endif
          #if RGLASS == 6
          // 6 = low-e coated: clear head-on, a soft silvery sky mirror at angles
          vec3 mirror = mix(skyR, vec3(0.70, 0.74, 0.80) * (1.0 - uNight * 0.85), 0.35);
          glassCol = mix(glassCol, mirror, 0.25 + fres * 0.65);
          alpha = clamp(alpha + 0.05 + fres * 0.38 * (1.0 - uNight * 0.6), 0.0, 0.92);
          #endif
          #endif
          // Distance atmospheric soften beyond 15 km
          alpha *= 1.0 - smoothstep(14000.0, 28000.0, vHzD);
          gl_FragColor = vec4(glassCol, alpha);
          #include <dithering_fragment>`);
    };
    canopyMat.customProgramCacheKey = () => "rimCanopyShader";
  }

  const buildCanopyGeo = (prof, radSegs) => {
    const b = makeBuilder();
    // Stops cleanly at Fin 1's side bulkheads (Â±AIR_GAP_A) so nothing cuts the canopy
    for (let i = 0; i < prof.length - 1; i++) {
      const p0 = prof[i], p1 = prof[i + 1];
      // Build bottom-to-top order (p1 is lower than p0) so normals point cleanly outward
      b.addBand(p1[0], p1[1], p0[0], p0[1], radSegs, 0, PI2, false, p1[2] / 10.0, p0[2] / 10.0);
    }
    return b.finish();
  };
  addRim(new THREE.Mesh(buildCanopyGeo(CANOPY_FAR, 128), canopyMat), 1, farGroup);
  addRim(new THREE.Mesh(buildCanopyGeo(CANOPY_MID, 320), canopyMat), 1, midGroup);

  // (Claude 12-09, Steven: "have the spokes coming down from the top go all the way down to the walkway")
  // The city dome's 10 meridian ribs (33d-dome.js, same I-beam) continue down the lower glass to the promenade,
  // ending in a small foot shoe. Dome rib i sits at world angle gateAz + (i+0.5)*2PI/10 = rim angle -(i+0.5)*2PI/10.
  {
    const prof = [
      [-1.15, -4.15], [1.15, -4.15], [1.15, -3.35], [0.58, -3.20], [0.58, -0.20], [1.25, -0.10],
      [1.25, 0.85], [-1.25, 0.85], [-1.25, -0.10], [-0.58, -0.20], [-0.58, -3.20], [-1.15, -3.35],
    ].map(([z, d]) => [z * 2, d * 2]);
    const IRON = [0x2f353d, 0x454c56, 0x2f353d, 0x3a4048, 0x2f353d, 0x454c56, 0x454c56, 0x454c56, 0x2f353d, 0x3a4048, 0x2f353d, 0x454c56];
    const cRGB = IRON.map((h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; });
    const SEG = 40, N = 10;
    const pos = [], nrm = [], col = [];
    // Curve samples with outward normal (r, y) per sample
    const cs = [];
    for (let k = 0; k <= SEG; k++) {
      const s = k / SEG, e = 1e-3;
      const [r, y] = evalCanopy(s);
      const [ra, ya] = evalCanopy(Math.max(0, s - e)), [rb, yb] = evalCanopy(Math.min(1, s + e));
      let tr = rb - ra, ty = yb - ya; const tl = Math.hypot(tr, ty) || 1; tr /= tl; ty /= tl;
      cs.push([r, y, -ty, tr]); // outward normal = (-ty, tr): +r at the equator, out-and-down at the foot
    }
    const put = (p, n, c) => { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); };
    for (let i = 0; i < N; i++) {
      const a = -((i + 0.5) * PI2) / N;
      const ca = Math.cos(a), sa = Math.sin(a);
      const P3 = (r, y, z) => [r * ca - z * sa, y, -r * sa - z * ca];
      const N3 = (nr, ny, nz) => [nr * ca - nz * sa, ny, -nr * sa - nz * ca];
      for (let k = 0; k < SEG; k++) {
        const [r0, y0, nr0, ny0] = cs[k], [r1, y1, nr1, ny1] = cs[k + 1];
        for (let j = 0; j < prof.length; j++) {
          const [zA, dA] = prof[j], [zB, dB] = prof[(j + 1) % prof.length];
          const dz = zB - zA, dd = dB - dA, l = Math.hypot(dz, dd) || 1;
          const fz = dd / l, fd = -dz / l; // face normal in (tan, out) space
          const pA0 = P3(r0 + nr0 * dA, y0 + ny0 * dA, zA), pB0 = P3(r0 + nr0 * dB, y0 + ny0 * dB, zB);
          const pA1 = P3(r1 + nr1 * dA, y1 + ny1 * dA, zA), pB1 = P3(r1 + nr1 * dB, y1 + ny1 * dB, zB);
          const n0 = N3(nr0 * fd, ny0 * fd, fz), n1 = N3(nr1 * fd, ny1 * fd, fz);
          const c = cRGB[j];
          put(pA0, n0, c); put(pA1, n1, c); put(pB0, n0, c);
          put(pB0, n0, c); put(pA1, n1, c); put(pB1, n1, c);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const ribMat = farLayer(new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.55, metalness: 0.7, side: THREE.DoubleSide,
    }), "rimRibExt", kU);
    addRim(new THREE.Mesh(g, ribMat), 0, sharedGroup);
    // Foot shoes on the promenade edge where each rib lands
    const bShoe = makeBuilder();
    const [rF] = evalCanopy(1);
    for (let i = 0; i < N; i++) {
      const a = -((i + 0.5) * PI2) / N;
      const p = ptAt(rF - 3.0, yProm + 1.2, a, 0);
      bShoe.addBox(p[0], p[1], p[2], 9.0, 2.4, 7.0, a);
    }
    addRim(new THREE.Mesh(bShoe.finish(), ribMat), 0, sharedGroup);
  }

  // Canopy thin glowing outline lines (top seam + foot seam)
  const canopyGlowMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0x9ad8ff, transparent: true, opacity: 0.9,
    depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
  }), "rimCanopyGlow", kU);
  canopyGlowMat.blending = THREE.AdditiveBlending;
  {
    const b = makeBuilder();
    const addSeamTube = (rC, yC, halfH) => {
      b.addBand(rC, yC - halfH, rC, yC + halfH, 160, AIR_GAP_A, PI2 - AIR_GAP_A, false);
      b.addBand(rC + halfH, yC, rC - halfH, yC, 160, AIR_GAP_A, PI2 - AIR_GAP_A, false);
    };
    // (Round 32) equator glow joins the main dome bottom and the lower sheet; promenade foot seam
    // (Claude 12-09, Steven: no divider between the two glass halves) equator glow only with ?basering=1
    if (/[?&]basering=1/.test(location.search)) {
      b.addBand(RG + 44.6, yEq - 0.65, RG + 44.6, yEq + 0.65, 224, 0, PI2, false);
      b.addBand(RG + 45.2, yEq, RG + 43.3, yEq, 224, 0, PI2, false);
    }
    addSeamTube(RG + PROM_W + 0.15, yProm + 0.45, 0.45); // foot canopy seam
    addRim(new THREE.Mesh(b.finish(), canopyGlowMat), 1, sharedGroup);
  }

  // (Round 32) Lip 1.1 m glass rail (gaps at the airlock and the 3 valley lookouts) + Emergency Seal shutter strip
  {
    const vSign = (P.x * D.y - P.y * D.x) >= 0 ? 1 : -1;
    const valLook = [[2, 7, 0.4], [168, 6, 2.1], [266, 5, 4.0]];
    const gaps = [];
    const wfEndPosts = [];
    for (let vi = 0; vi < valLook.length; vi++) {
      const [a0, ma, ph] = valLook[vi];
      // (Round 34) valley 2's gap is centred on the waterfall spillway axis (t = 0.99)
      const th = vi === 2 && C.land ? C.land.valleyAxisTh(2, 0.99) : a0 + ma * Math.sin(2.6 * PI * 0.986 + ph);
      let ag = (((88 - th) % 360) + 360) % 360 * (PI / 180);
      if (vSign < 0) ag = (PI2 - ag) % PI2;
      const hw = (vi === 2 ? 19.0 : 22.0) / RG;
      gaps.push([ag - hw, ag + hw]);
      if (vi === 2) wfEndPosts.push(ag - hw, ag + hw);
    }
    gaps.sort((a, b) => a[0] - b[0]);
    const airHalf = 11.5 / RG;
    const spans = [];
    let cur = airHalf;
    for (const [g0, g1] of gaps) {
      if (g0 > cur) spans.push([cur, g0]);
      cur = Math.max(cur, g1);
    }
    if (cur < PI2 - airHalf) spans.push([cur, PI2 - airHalf]);
    const bRail = makeBuilder();
    const bMetal = makeBuilder();
    for (const [a0, a1] of spans) {
      const segs = Math.max(8, Math.round(((a1 - a0) / PI2) * 256));
      bRail.addBand(RG - 0.5, lipY + 0.05, RG - 0.5, lipY + 1.08, segs, a0, a1, false, 0, 0.14);
      bMetal.addBand(RG - 0.58, lipY + 1.08, RG - 0.42, lipY + 1.14, segs, a0, a1, false);
      bMetal.addBand(RG - 0.65, lipY, RG - 0.35, lipY + 0.10, segs, a0, a1, false);
    }
    // (Round 34) short metal end posts closing the rail on both sides of the waterfall gap
    const postHalf = 0.22 / RG;
    for (const aPost of wfEndPosts) {
      bMetal.addBand(RG - 0.66, lipY, RG - 0.66, lipY + 1.22, 2, aPost - postHalf, aPost + postHalf, false);
      bMetal.addBand(RG - 0.34, lipY, RG - 0.34, lipY + 1.22, 2, aPost - postHalf, aPost + postHalf, false);
      bMetal.addBand(RG - 0.68, lipY + 1.22, RG - 0.32, lipY + 1.25, 2, aPost - postHalf, aPost + postHalf, false);
    }
    bMetal.addBand(RG + 0.35, lipY - 2.35, RG + 0.35, lipY - 0.35, 256, 0, PI2, false);
    bMetal.addBand(RG + 0.35, lipY - 2.35, RG - 0.25, lipY - 2.35, 192, 0, PI2, false);
    bMetal.addBand(RG + 0.35, lipY - 0.35, RG - 0.25, lipY - 0.35, 192, 0, PI2, false);
    addRim(new THREE.Mesh(bRail.finish(), canopyMat), 1, sharedGroup);
    const sealMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0x22262e, roughness: 0.52, metalness: 0.78, side: THREE.DoubleSide,
    }), "rimLipSeal", kU);
    addRim(new THREE.Mesh(bMetal.finish(), sealMat), 0, sharedGroup);
  }

  // ============================================================================
  // 3. PROMENADE DECK, BIKE LANE, GLASS RAIL, TREES, LAMPS, BENCHES & SHUTTLES
  // ============================================================================
  const promMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.82, metalness: 0.12,
  }), "rimPromBase", kU);
  {
    const prev = promMat.onBeforeCompile;
    promMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vPrP;\nvarying vec3 vPrN;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPrP = transformed;\nvPrN = normalize(objectNormal);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vPrP;\nvarying vec3 vPrN;\nuniform float uNight;")
        .replace("#include <map_fragment>", `#include <map_fragment>
          {
            const float RG_C = ${RG.toFixed(1)};
            float rad = length(vPrP.xz);
            float d = rad - RG_C;
            float ang = atan(-vPrP.z, vPrP.x);
            if (ang < 0.0) ang += 6.2831853;
            float arc = ang * RG_C;
            vec3 col = vec3(0.20, 0.22, 0.25); // dark metal underside & fascia
            if (vPrN.y > 0.5) {
              // Warm stone promenade deck
              float tile = 0.94 + 0.06 * sin(arc * 1.4) * sin(d * 1.4);
              col = vec3(0.76, 0.71, 0.63) * tile;
              // Planter border strips near d = 10.5..12.2 and 25.5..27.2
              float planter = step(10.6, d) * step(d, 12.0) + step(25.6, d) * step(d, 27.0);
              col = mix(col, vec3(0.28, 0.44, 0.24), clamp(planter, 0.0, 1.0) * 0.85);
              // Dedicated painted BIKE LANE along the middle (d = 13.0 .. 17.4)
              float bike = step(13.0, d) * step(d, 17.4);
              col = mix(col, vec3(0.26, 0.48, 0.46), bike);
              float edgeLine = step(abs(d - 13.15), 0.12) + step(abs(d - 17.25), 0.12);
              float dashLine = step(abs(d - 15.2), 0.10) * step(0.45, fract(arc / 8.0));
              col = mix(col, vec3(0.92, 0.92, 0.88), clamp(edgeLine + dashLine, 0.0, 1.0) * bike);
              // Shuttle track guide band (d = 19.2 .. 24.4)
              float shuttleLane = step(19.2, d) * step(d, 24.4);
              col = mix(col, vec3(0.56, 0.54, 0.51), shuttleLane * 0.55);
            }
            diffuseColor.rgb *= col;
          }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            const float RG_C = ${RG.toFixed(1)};
            float d = length(vPrP.xz) - RG_C;
            if (vPrN.y > 0.5) {
              // Subtle warm shop & lamp bounce on promenade at night
              float shopBounce = exp(-max(0.0, d) * 0.14) * 0.35;
              float lampPool = exp(-abs(d - 11.5) * 0.4) * 0.18 + exp(-abs(d - 26.2) * 0.4) * 0.15;
              totalEmissiveRadiance += vec3(1.0, 0.82, 0.55) * (shopBounce + lampPool) * uNight;
            }
          }`);
    };
    promMat.customProgramCacheKey = () => "rimPromShader";
  }

  const buildPromGeo = (segs) => {
    const b = makeBuilder();
    const rOut = RG + PROM_W + 0.3;
    // Top walking deck (upward normal: rOut -> RG)
    b.addBand(rOut, yProm, RG, yProm, segs, 0, PI2, false);
    // Outer structural fascia (vertical face at rOut)
    b.addBand(rOut, yProm - 2.6, rOut, yProm, segs, 0, PI2, false);
    // Tapered soffit underneath back to hull wall at yProm - 4.2
    b.addBand(RG, yProm - 4.2, rOut, yProm - 2.6, segs, 0, PI2, false);
    return b.finish();
  };
  addRim(new THREE.Mesh(buildPromGeo(128), promMat), 0, farGroup);
  addRim(new THREE.Mesh(buildPromGeo(320), promMat), 0, midGroup);

  // Low glass rail at canopy foot (mid/near only)
  const lowRailMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0xbce0ff, transparent: true, opacity: 0.28,
    depthWrite: false, fog: false, side: THREE.DoubleSide,
  }), "rimLowRail", kU);
  lowRailMat.blending = THREE.NormalBlending;
  {
    const b = makeBuilder();
    b.addBand(RG + PROM_W - 1.1, yProm + 0.05, RG + PROM_W - 1.1, yProm + 1.25, 256, AIR_GAP_A, PI2 - AIR_GAP_A, false);
    addRim(new THREE.Mesh(b.finish(), lowRailMat), 1, midGroup);
  }

  // Promenade Trees, Benches & Lamp Posts (instanced around whole ring, mid/near)
  const trunkMat = farLayer(new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.9, metalness: 0.0 }), "rimTrunk", kU);
  const leafMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 }), "rimLeaf", kU);
  const darkMetalMat = farLayer(new THREE.MeshStandardMaterial({ color: 0x252930, roughness: 0.42, metalness: 0.78, side: THREE.DoubleSide }), "rimDarkMetal", kU);
  const lampHeadMat = farLayer(new THREE.MeshBasicMaterial({ color: 0xffdfaa, toneMapped: false }), "rimLampHead", kU);
  const benchMat = farLayer(new THREE.MeshStandardMaterial({ color: 0x85603e, roughness: 0.8, metalness: 0.1 }), "rimBench", kU);

  {
    const rProp = rng(2903);
    const propSpots = [];
    const N_SLOTS = 544; // ~29 m spacing around 15.7 km
    for (let i = 0; i < N_SLOTS; i++) {
      const a = (i / N_SLOTS) * PI2;
      // Skip fin bulkheads (Â±14 m regular, Â±38 m fin 1)
      let nearFin = false;
      const d0 = Math.min(a, PI2 - a) * RG;
      if (d0 < 38) nearFin = true;
      else {
        const modFin = ((a + FIN_STEP * 0.5) % FIN_STEP) - FIN_STEP * 0.5;
        if (Math.abs(modFin) * RG < 14) nearFin = true;
      }
      // (Claude 12-08) keep an ~80 m gap under the infinity lake's overflow (the future waterfall lands here)
      if (C.land) {
        const ga = ((88 - C.land.valleyAxisTh(2, 0.99)) * PI) / 180;
        if (Math.abs(Math.atan2(Math.sin(a - ga), Math.cos(a - ga))) * RG < 40) nearFin = true;
      }
      if (!nearFin) propSpots.push(a);
    }
    const N_P = propSpots.length;
    const trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 2.8, 6).translate(0, 1.4, 0), trunkMat, N_P);
    const leafIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1, 1).translate(0, 3.8, 0), leafMat, N_P);
    const lampPoleGeo = (() => {
      const b = makeBuilder();
      b.addBox(0, 2.4, 0, 0.18, 4.8, 0.18);
      b.addBox(-0.45, 4.7, 0, 1.0, 0.14, 0.16);
      return b.finish();
    })();
    const lampPostIM = new THREE.InstancedMesh(lampPoleGeo, darkMetalMat, N_P);
    const lampHeadIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 6, 4).translate(-0.85, 4.55, 0), lampHeadMat, N_P);
    const benchGeo = (() => {
      const b = makeBuilder();
      b.addBox(0, 0.48, 0, 0.65, 0.10, 2.2);
      b.addBox(-0.28, 0.80, 0, 0.10, 0.55, 2.2);
      b.addBox(0, 0.22, -0.85, 0.55, 0.44, 0.12);
      b.addBox(0, 0.22, 0.85, 0.55, 0.44, 0.12);
      return b.finish();
    })();
    const benchIM = new THREE.InstancedMesh(benchGeo, benchMat, N_P);

    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), eu = new THREE.Euler();
    const col = new THREE.Color();
    for (let i = 0; i < N_P; i++) {
      const a = propSpots[i];
      const ca = Math.cos(a), sa = Math.sin(a);
      // Tree alternates inner (RG+11.3) and outer (RG+26.3) planting strips
      const rTree = RG + ((i & 1) ? 11.3 : 26.3);
      const sc = 0.8 + rProp() * 0.55;
      p3.set(rTree * ca, yProm, -rTree * sa);
      eu.set(0, a + rProp() * PI2, 0);
      q.setFromEuler(eu);
      s3.set(sc, sc * (0.9 + rProp() * 0.25), sc);
      m4.compose(p3, q, s3);
      trunkIM.setMatrixAt(i, m4);
      leafIM.setMatrixAt(i, m4);
      col.setHSL(0.28 + (rProp() - 0.5) * 0.07, 0.42 + rProp() * 0.14, 0.26 + rProp() * 0.12);
      leafIM.setColorAt(i, col);

      // Lamp post on opposite strip
      const rLamp = RG + ((i & 1) ? 26.2 : 11.2);
      p3.set(rLamp * ca, yProm, -rLamp * sa);
      eu.set(0, a + ((i & 1) ? 0 : PI), 0);
      q.setFromEuler(eu);
      s3.set(1, 1, 1);
      m4.compose(p3, q, s3);
      lampPostIM.setMatrixAt(i, m4);
      lampHeadIM.setMatrixAt(i, m4);

      // Bench facing outward along outer walkway or inner strip
      const rBench = RG + ((i & 1) ? 10.1 : 27.4);
      p3.set(rBench * ca, yProm, -rBench * sa);
      eu.set(0, a, 0);
      q.setFromEuler(eu);
      m4.compose(p3, q, s3);
      benchIM.setMatrixAt(i, m4);
    }
    trunkIM.instanceMatrix.needsUpdate = true;
    leafIM.instanceMatrix.needsUpdate = true;
    leafIM.instanceColor.needsUpdate = true;
    lampPostIM.instanceMatrix.needsUpdate = true;
    lampHeadIM.instanceMatrix.needsUpdate = true;
    benchIM.instanceMatrix.needsUpdate = true;
    addRim(trunkIM, 0, midGroup);
    addRim(leafIM, 0, midGroup);
    addRim(lampPostIM, 0, midGroup);
    addRim(lampHeadIM, 0, midGroup);
    addRim(benchIM, 0, midGroup);
  }

  // Promenade Shuttles (96 rounded pods animated purely in vertex shader)
  {
    const N_SH = N_FINS * 3;
    const shGeo = new THREE.CapsuleGeometry(0.95, 3.2, 4, 8);
    shGeo.rotateX(PI * 0.5); // align length along local Z (tangent)
    shGeo.scale(1.1, 0.92, 1.0);
    const aShuttle = new Float32Array(N_SH * 4);
    const rSh = rng(2904);
    for (let i = 0; i < N_SH; i++) {
      const dir = (i & 1) ? 1 : -1;
      aShuttle[i * 4 + 0] = (i / N_SH) * PI2 + rSh() * 0.04;
      aShuttle[i * 4 + 1] = RG + (dir > 0 ? 20.6 : 23.1);
      aShuttle[i * 4 + 2] = dir * (9.5 + rSh() * 2.5) / RG; // ~35-43 km/h glide
      aShuttle[i * 4 + 3] = dir;
    }
    shGeo.setAttribute("aShuttle", new THREE.InstancedBufferAttribute(aShuttle, 4));
    const shMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.35, metalness: 0.45,
    }), "rimShuttleBase", kU);
    const prev = shMat.onBeforeCompile;
    shMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uNight = cityU.uNight;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          attribute vec4 aShuttle;
          uniform float uTime;
          varying vec3 vShL;`)
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
          float shAngN = aShuttle.x + uTime * aShuttle.z;
          float shCN = cos(shAngN), shSN = sin(shAngN);
          objectNormal = vec3(objectNormal.x * shCN + objectNormal.z * shSN, objectNormal.y, -objectNormal.x * shSN + objectNormal.z * shCN);`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vShL = position;
          float shAng = aShuttle.x + uTime * aShuttle.z;
          float shC = cos(shAng), shS = sin(shAng);
          vec3 shRot = vec3(transformed.x * shC + transformed.z * shS, transformed.y, -transformed.x * shS + transformed.z * shC);
          transformed = shRot + vec3(aShuttle.y * shC, ${(yProm + 1.05).toFixed(2)}, -aShuttle.y * shS);`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vShL;\nuniform float uNight;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          float winBand = smoothstep(0.05, 0.18, vShL.y) * (1.0 - smoothstep(0.55, 0.70, vShL.y)) * step(abs(vShL.z), 1.7);
          float nose = smoothstep(2.1, 2.4, abs(vShL.z)) * step(abs(vShL.y), 0.35);
          totalEmissiveRadiance += vec3(1.0, 0.88, 0.65) * winBand * (0.25 + uNight * 0.9);
          totalEmissiveRadiance += vec3(1.0, 0.95, 0.82) * nose * (0.4 + uNight * 1.4);`);
    };
    shMat.customProgramCacheKey = () => "rimShuttleShader";
    const shIM = new THREE.InstancedMesh(shGeo, shMat, N_SH);
    const idM = new THREE.Matrix4();
    const col = new THREE.Color();
    for (let i = 0; i < N_SH; i++) {
      shIM.setMatrixAt(i, idM);
      col.copy(secColors[Math.floor(i / 3) % N_FINS]).lerp(new THREE.Color(0xeef2f6), 0.62);
      shIM.setColorAt(i, col);
    }
    shIM.instanceMatrix.needsUpdate = true;
    shIM.instanceColor.needsUpdate = true;
    addRim(shIM, 0, midGroup);
  }

  // ---------- (Claude 12-08, Steven: 'people-size things for scale') placeholder people, 1.75 m ----------
  // 600 standing near the shops + plazas (never across a fin), 420 walking the strip between the bike lane and
  // the shuttle lane (through the fin doorways). Plain capsule + head; walkers move in the vertex shader.
  {
    const body = new THREE.CapsuleGeometry(0.21, 0.98, 3, 8).translate(0, 0.70, 0);
    const head = new THREE.SphereGeometry(0.115, 8, 6).translate(0, 1.62, 0);
    body.deleteAttribute("uv"); head.deleteAttribute("uv");
    const personGeo = mergeGeometries([body, head]);
    const rPp = rng(2911);
    const shirt = [0x3b5f8a, 0xa8463c, 0xd9c7a2, 0x4f7a4a, 0x2f2f33, 0xe7e3da, 0x7a5a8c, 0xc98b3a, 0x5b6f7d, 0x8c3f5a];
    const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const finClear = (a, pad) => {
      const da = Math.min(a, PI2 - a) * RG;
      if (da < AIR_HALF_W + pad) return false;
      const m = ((a + FIN_STEP * 0.5) % FIN_STEP) - FIN_STEP * 0.5;
      return Math.abs(m) * RG > 3 + pad;
    };
    const standMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 }), "rimPeople", kU);
    const N_ST = 1200;
    const standIM = new THREE.InstancedMesh(personGeo, standMat, N_ST);
    for (let i = 0; i < N_ST; i++) {
      let a, r;
      for (let tries = 0; tries < 20; tries++) {
        a = rPp() * PI2;
        const fin = Math.round(a / FIN_STEP) * FIN_STEP, inPlaza = Math.abs(a - fin) * RG < 78;
        r = inPlaza && rPp() < 0.5 ? RG - 18 + rPp() * 17 : RG + 1 + rPp() * 8.5; // plaza floor or the shop strip
        if (finClear(a, 1.5)) break;
      }
      p3.set(r * Math.cos(a), yProm, -r * Math.sin(a));
      q.setFromAxisAngle(up, rPp() * PI2);
      const s = 0.9 + rPp() * 0.18;
      m4.compose(p3, q, one.set(s, s, s));
      standIM.setMatrixAt(i, m4);
      standIM.setColorAt(i, col.setHex(shirt[(rPp() * shirt.length) | 0]));
    }
    standIM.instanceMatrix.needsUpdate = true;
    standIM.instanceColor.needsUpdate = true;
    addRim(standIM, 0, midGroup);

    const N_WK = 900;
    const wGeo = personGeo.clone();
    const aWalk = new Float32Array(N_WK * 4);
    for (let i = 0; i < N_WK; i++) {
      const dir = rPp() < 0.5 ? 1 : -1;
      aWalk[i * 4 + 0] = rPp() * PI2;
      aWalk[i * 4 + 1] = RG + 17.7 + rPp() * 1.3;
      aWalk[i * 4 + 2] = (dir * (1.1 + rPp() * 0.6)) / RG; // 1.1-1.7 m/s
      aWalk[i * 4 + 3] = 0.9 + rPp() * 0.18;
    }
    wGeo.setAttribute("aWalk", new THREE.InstancedBufferAttribute(aWalk, 4));
    const walkMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 }), "rimWalkers", kU);
    const prevW = walkMat.onBeforeCompile;
    walkMat.onBeforeCompile = (sh, rr) => {
      prevW(sh, rr);
      sh.uniforms.uTime = cityU.uTime;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 aWalk;\nuniform float uTime;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float wkA = aWalk.x + uTime * aWalk.z;
          float wkC = cos(wkA), wkS = sin(wkA);
          float wkBob = abs(sin(uTime * 5.5 + aWalk.x * 97.0)) * 0.04;
          transformed = transformed * aWalk.w;
          transformed = vec3(aWalk.y * wkC + transformed.x * wkC + transformed.z * wkS, ${yProm.toFixed(2)} + transformed.y + wkBob, -aWalk.y * wkS - transformed.x * wkS + transformed.z * wkC);`);
    };
    walkMat.customProgramCacheKey = () => "rimWalkersShader";
    const walkIM = new THREE.InstancedMesh(wGeo, walkMat, N_WK);
    const idM = new THREE.Matrix4();
    for (let i = 0; i < N_WK; i++) {
      walkIM.setMatrixAt(i, idM);
      walkIM.setColorAt(i, col.setHex(shirt[(rPp() * shirt.length) | 0]));
    }
    walkIM.instanceMatrix.needsUpdate = true;
    walkIM.instanceColor.needsUpdate = true;
    addRim(walkIM, 0, midGroup);
  }

  // ============================================================================
  // 4 & 5. 32 AIRTIGHT BULKHEAD FINS, LIFT CORES, AIRLOCK FIN, NUMBERS & BEACONS
  // ============================================================================
  const finConcMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xd4d8de, roughness: 0.72, metalness: 0.12,
    side: THREE.DoubleSide, // (Claude) fin side quads face inward; two-sided so the bulkheads show
  }), "rimFinConc", kU);
  const liftGlassMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0xaad4f5, transparent: true, opacity: 0.34,
    depthWrite: false, fog: false, side: THREE.DoubleSide,
  }), "rimLiftGlass", kU);
  liftGlassMat.blending = THREE.NormalBlending;
  const lobbyGlowMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x3b414c, roughness: 0.5, metalness: 0.5,
    emissive: 0xffd79a, emissiveIntensity: 0.45,
  }), "rimLobby", kU);

  // Helper to append a bulkhead fin profile (with optional open promenade portal)
  const addFinProfile = (bConc, bMetal, a, halfW, prof, withDoor = true) => {
    const yDoorTop = yProm + 6.8;
    const rDoorIn = RG + 10.5, rDoorOut = RG + 25.5;
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k];     // upper point
      const [r1, y1] = prof[k + 1]; // lower point
      const rMid = (r0 + r1) * 0.5;
      const inDoorBand = withDoor && y0 <= yDoorTop + 1.5;

      // Upper / solid strip from RG to r0/r1
      const addSlice = (ri0, ro0, ri1, ro1, yt, yb) => {
        // Two side faces (+halfW and -halfW)
        bConc.addQuad(ptAt(ro1, yb, a, halfW), ptAt(ri1, yb, a, halfW), ptAt(ri0, yt, a, halfW), ptAt(ro0, yt, a, halfW));
        bConc.addQuad(ptAt(ri1, yb, a, -halfW), ptAt(ro1, yb, a, -halfW), ptAt(ro0, yt, a, -halfW), ptAt(ri0, yt, a, -halfW));
        // Outer canopy-hugging edge (dark metal frame)
        bMetal.addQuad(ptAt(ro1, yb, a, -halfW - 0.15), ptAt(ro1, yb, a, halfW + 0.15), ptAt(ro0, yt, a, halfW + 0.15), ptAt(ro0, yt, a, -halfW - 0.15));
      };

      if (!inDoorBand && withDoor && y1 < yDoorTop) {
        // (Claude) the lowest canopy segment is taller than the door: solid above the lintel, open doorway below
        const rT = r1 + (r0 - r1) * (yDoorTop - y1) / (y0 - y1);
        addSlice(RG - 0.5, r0, RG - 0.5, rT, y0, yDoorTop);
        addSlice(RG - 0.5, rDoorIn, RG - 0.5, rDoorIn, yDoorTop, y1);
        addSlice(rDoorOut, rT, rDoorOut, r1, yDoorTop, y1);
        bMetal.addQuad(ptAt(rDoorIn, yDoorTop, a, -halfW), ptAt(rDoorOut, yDoorTop, a, -halfW), ptAt(rDoorOut, yDoorTop, a, halfW), ptAt(rDoorIn, yDoorTop, a, halfW));
      } else if (!inDoorBand) {
        addSlice(RG - 0.5, r0, RG - 0.5, r1, y0, y1);
      } else {
        // Leave real open passage at promenade level (rDoorIn..rDoorOut)
        addSlice(RG - 0.5, rDoorIn, RG - 0.5, rDoorIn, y0, y1);
        addSlice(rDoorOut, r0, rDoorOut, r1, y0, y1);
        // Doorway ceiling lintel
        if (k === prof.length - 2) {
          bMetal.addQuad(ptAt(rDoorIn, yDoorTop, a, -halfW), ptAt(rDoorOut, yDoorTop, a, -halfW), ptAt(rDoorOut, yDoorTop, a, halfW), ptAt(rDoorIn, yDoorTop, a, halfW));
        }
      }
    }

    if (withDoor) {
      // Heavy ship-style airtight bulkhead doorway frame, rounded arch lintel, hinges & open door leaves
      const ca = Math.cos(a), sa = Math.sin(a);
      const putBox = (rC, yC, tanC, sx, sy, sz) => {
        bMetal.addBox(rC * ca - tanC * sa, yC, -rC * sa - tanC * ca, sx, sy, sz, a);
      };
      // Heavy vertical jambs
      putBox(rDoorIn + 0.6, yProm + 3.4, 0, 1.4, 6.8, halfW * 2 + 1.2);
      putBox(rDoorOut - 0.6, yProm + 3.4, 0, 1.4, 6.8, halfW * 2 + 1.2);
      // Heavy top header beam + chamfered corners (rounded bulkhead silhouette)
      putBox((rDoorIn + rDoorOut) * 0.5, yDoorTop + 0.65, 0, rDoorOut - rDoorIn + 1.4, 1.5, halfW * 2 + 1.4);
      putBox(rDoorIn + 1.6, yDoorTop - 0.4, 0, 1.8, 1.4, halfW * 2 + 1.0);
      putBox(rDoorOut - 1.6, yDoorTop - 0.4, 0, 1.8, 1.4, halfW * 2 + 1.0);
      // Heavy hinge knuckles + open airtight door leaf swung flat against CCW fin wall
      putBox(rDoorOut - 0.2, yProm + 1.6, halfW + 0.6, 0.9, 1.2, 0.9);
      putBox(rDoorOut - 0.2, yProm + 5.2, halfW + 0.6, 0.9, 1.2, 0.9);
      putBox(rDoorOut + 3.0, yProm + 3.3, halfW + 0.55, 6.2, 6.2, 0.55);

      // Smaller airtight bulkhead doors at each of the 3 sky streets (r = RG - 2)
      for (const sf of SKY_FLOORS) {
        const yS = yProm + sf * FLOOR_H;
        putBox(RG - 2.0, yS + 1.6, 0, 3.6, 3.2, halfW * 2 + 0.8);
      }
    }
  };

  // Build Far Fins (merged simplified pale fins + airlock fin support, 1 DC)
  {
    const bFarFins = makeBuilder();
    for (let i = 0; i < 1; i++) { // (Claude 12-09, Steven) fins 2..32 removed; only the airlock fin stays
      const a = i * FIN_STEP;
      const hw = i === 0 ? AIR_HALF_W : 3.2;
      addFinProfile(bFarFins, bFarFins, a, hw, CANOPY_FAR, false);
    }
    // Airlock fin upper support cantilever under pad (lipY - 14.2)
    bFarFins.addBox(RG + 34, (yTop + (lipY - 14.2)) * 0.5, 0, 74, (lipY - 14.2) - yTop, 36, 0);
    addRim(new THREE.Mesh(bFarFins.finish(), finConcMat), 0, farGroup);
  }

  // Build Mid/Near Fins (concrete bulkheads + dark metal frames/doors + glass lift cores + checkpoint lobbies)
  {
    const bConc = makeBuilder();
    const bMetal = makeBuilder();
    const bLiftG = makeBuilder();
    const bLobby = makeBuilder();

    for (let i = 0; i < N_FINS; i++) {
      const a = i * FIN_STEP;
      const ca = Math.cos(a), sa = Math.sin(a);
      const putIn = (b, rC, yC, tanC, sx, sy, sz) => {
        b.addBox(rC * ca - tanC * sa, yC, -rC * sa - tanC * ca, sx, sy, sz, a);
      };

      if (i > 0) {
        // Regular fin 2..32 removed (Claude 12-09, Steven: fins block the view). Lift cores + lobbies stay.

        // Glass lift core (~8 m wide) at r = RG + 0.5 .. RG + 8.5, yProm .. yTop
        putIn(bLiftG, RG + 4.5, (yProm + yTop) * 0.5, 0, 7.6, wallH, 8.2);
        // Dark metal vertical guide rails & mullions on lift shaft
        putIn(bMetal, RG + 8.4, (yProm + yTop) * 0.5, -4.1, 0.55, wallH, 0.55);
        putIn(bMetal, RG + 8.4, (yProm + yTop) * 0.5, 4.1, 0.55, wallH, 0.55);
        putIn(bMetal, RG + 0.6, (yProm + yTop) * 0.5, -4.1, 0.55, wallH, 0.55);
        putIn(bMetal, RG + 0.6, (yProm + yTop) * 0.5, 4.1, 0.55, wallH, 0.55);
        // Upper transfer sleeve hugging deck band up to just below lip
        putIn(bMetal, RG + 2.2, (yTop + lipY - 0.6) * 0.5, 0, 4.4, (lipY - 0.6) - yTop, 8.6);
        // Checkpoint gatehouse lobby tucked cleanly inside the dome lip (r = RG - 11 .. RG - 2)
        putIn(bLobby, RG - 6.8, lipY + 2.8, 0, 9.2, 5.6, 11.0);
        putIn(bMetal, RG - 6.8, lipY + 5.8, 0, 9.8, 0.6, 11.6);
      } else {
        // FIN 1 = THE AIRLOCK FIN (angle 0, ~60 m wide, supports pad above canopy)
        addFinProfile(bConc, bMetal, 0, AIR_HALF_W, CANOPY_MID, true);

        // Flat glass-and-frame airtight canopy seal strips along v = Â±30 m
        for (const sgn of [-1, 1]) {
          const zW = sgn * (AIR_HALF_W + 0.25);
          for (let k = 0; k < CANOPY_MID.length - 1; k++) {
            const [r0, y0] = CANOPY_MID[k];
            const [r1, y1] = CANOPY_MID[k + 1];
            bMetal.addQuad([r1, y1, zW], [r1 - 1.4, y1, zW], [r0 - 1.4, y0, zW], [r0, y0, zW]);
          }
        }

        // Upper structural cantilever rising cleanly from yTop to pad underside (lipY - 14.2)
        const yPadUnder = lipY - 14.2;
        const hUpper = yPadUnder - yTop;
        bConc.addBox(RG + 20, yTop + hUpper * 0.5, 0, 42, hUpper, 52, 0);
        bConc.addBox(RG + 54, yTop + hUpper * 0.62, 0, 38, hUpper * 0.76, 34, 0);
        // Tapered diagonal structural ribs under the pad cantilever
        bMetal.addBox(RG + 44, yTop - 6, -15, 42, 4.5, 3.0, 0);
        bMetal.addBox(RG + 44, yTop - 6, 15, 42, 4.5, 3.0, 0);
        bMetal.addBox(RG + 58, yPadUnder - 1.2, 0, 34, 2.4, 34, 0);

        // Airlock Fin Glass Lift Core: runs from promenade (yProm) straight up to pad/airlock underside (yPadUnder)
        const liftH1 = yPadUnder - yProm;
        bLiftG.addBox(RG + 29, yProm + liftH1 * 0.5, 0, 9.6, liftH1, 9.6, 0);
        bMetal.addBox(RG + 33.9, yProm + liftH1 * 0.5, -4.8, 0.7, liftH1, 0.7, 0);
        bMetal.addBox(RG + 33.9, yProm + liftH1 * 0.5, 4.8, 0.7, liftH1, 0.7, 0);
        bMetal.addBox(RG + 24.1, yProm + liftH1 * 0.5, -4.8, 0.7, liftH1, 0.7, 0);
        bMetal.addBox(RG + 24.1, yProm + liftH1 * 0.5, 4.8, 0.7, liftH1, 0.7, 0);

        // Approach lights slender support boom extending outward along +u from pad edge (RG + 78 .. RG + 250)
        bMetal.addBox(RG + 164, lipY - 8.4, 0, 174, 0.75, 1.4, 0);
        for (let k = 0; k < 12; k++) {
          bMetal.addBox(RG + 83 + k * 15, lipY - 7.8, 0, 0.9, 1.1, 2.2, 0);
        }
      }
    }

    addRim(new THREE.Mesh(bConc.finish(), finConcMat), 0, midGroup);
    addRim(new THREE.Mesh(bMetal.finish(), darkMetalMat), 0, midGroup);
    addRim(new THREE.Mesh(bLiftG.finish(), liftGlassMat), 1, midGroup);
    addRim(new THREE.Mesh(bLobby.finish(), lobbyGlowMat), 0, midGroup);
  }

  // 64 Moving Lift Cabins (2 per fin, 1 InstancedMesh, vertex-shader animated)
  {
    const N_CAB = N_FINS * 2;
    const cabGeo = new THREE.BoxGeometry(3.2, 4.0, 2.6);
    const aLift = new Float32Array(N_CAB * 4);
    const rCab = rng(2905);
    const cabMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xd8dee6, roughness: 0.4, metalness: 0.5,
    }), "rimLiftCabBase", kU);
    const prev = cabMat.onBeforeCompile;
    cabMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uNight = cityU.uNight;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          attribute vec4 aLift;
          uniform float uTime;
          varying vec3 vCabL;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vCabL = position;
          float cyc = fract(uTime * aLift.y + aLift.x);
          float tri = 1.0 - abs(cyc * 2.0 - 1.0);
          float eased = smoothstep(0.08, 0.92, tri);
          transformed.y += eased * aLift.z;`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vCabL;\nuniform float uNight;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          float cabWin = step(abs(vCabL.y), 1.35) * step(max(abs(vCabL.x), abs(vCabL.z)), 1.65);
          totalEmissiveRadiance += vec3(1.0, 0.86, 0.58) * cabWin * (0.45 + uNight * 1.55);`);
    };
    cabMat.customProgramCacheKey = () => "rimLiftCabShader";

    const cabIM = new THREE.InstancedMesh(cabGeo, cabMat, N_CAB);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(1, 1, 1), p3 = new THREE.Vector3(), eu = new THREE.Euler();
    const col = new THREE.Color();
    for (let i = 0; i < N_FINS; i++) {
      const a = i * FIN_STEP;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rCore = i === 0 ? RG + 29.0 : RG + 4.5;
      const travel = i === 0 ? ((lipY - 17.0) - (yProm + 3.0)) : ((yTop - 4.0) - (yProm + 3.0));
      for (let j = 0; j < 2; j++) {
        const idxC = i * 2 + j;
        const tanOff = j === 0 ? -1.9 : 1.9;
        p3.set(rCore * ca - tanOff * sa, yProm + 3.0, -rCore * sa - tanOff * ca);
        eu.set(0, a, 0);
        q.setFromEuler(eu);
        m4.compose(p3, q, s3);
        cabIM.setMatrixAt(idxC, m4);
        col.copy(secColors[i]).lerp(new THREE.Color(0xf2f4f7), 0.7);
        cabIM.setColorAt(idxC, col);
        aLift[idxC * 4 + 0] = rCab() + j * 0.5;
        aLift[idxC * 4 + 1] = 0.022 + rCab() * 0.012; // ~30-45 s full cycle
        aLift[idxC * 4 + 2] = travel;
        aLift[idxC * 4 + 3] = 0;
      }
    }
    cabGeo.setAttribute("aLift", new THREE.InstancedBufferAttribute(aLift, 4));
    cabIM.instanceMatrix.needsUpdate = true;
    cabIM.instanceColor.needsUpdate = true;
    addRim(cabIM, 0, midGroup);
  }

  // Painted Numbers 1â€“32 on Each Fin (1 canvas atlas, 1 merged mesh)
  {
    const numTex = canvasTex(1024, 512, (g, w, h) => {
      const cw = w / 8, ch = h / 4;
      g.fillStyle = "#1c2026";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < N_FINS; i++) {
        const cx = (i % 8) * cw, cy = Math.floor(i / 8) * ch;
        const sc = secColors[i];
        // Clean pale backing plate with sector-colour top header bar
        g.fillStyle = "#e6e3dc";
        g.fillRect(cx + 4, cy + 4, cw - 8, ch - 8);
        g.fillStyle = `rgb(${Math.round(sc.r * 255)},${Math.round(sc.g * 255)},${Math.round(sc.b * 255)})`;
        g.fillRect(cx + 4, cy + 4, cw - 8, 22);
        g.fillStyle = "#1c2128";
        g.font = "bold 76px sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(String(i + 1), cx + cw * 0.5, cy + ch * 0.58);
      }
    }, { repeat: false });
    const finNumMat = farLayer(new THREE.MeshStandardMaterial({
      map: numTex, roughness: 0.65, metalness: 0.05,
      emissive: 0xffffff, emissiveMap: numTex, emissiveIntensity: 0.22,
    }), "rimFinNum", kU);

    const bNum = makeBuilder();
    const yN = yTop - 22;
    const hwSide = 7.2, hhSide = 7.2;
    const [rOuterNose] = evalCanopy(0.22);
    for (let i = 0; i < 1; i++) { // number plaques only on the airlock fin now
      const a = i * FIN_STEP;
      const col = i % 8, row = Math.floor(i / 8);
      const u0 = col / 8, u1 = (col + 1) / 8;
      const v1 = 1 - row / 4, v0 = 1 - (row + 1) / 4;
      const finHalf = (i === 0 ? AIR_HALF_W : 3.0) + 0.18;
      const rMid = RG + 22;
      // CCW face (normal +tan, right = -rad)
      bNum.addQuad(
        ptAt(rMid + hwSide, yN - hhSide, a, finHalf),
        ptAt(rMid - hwSide, yN - hhSide, a, finHalf),
        ptAt(rMid - hwSide, yN + hhSide, a, finHalf),
        ptAt(rMid + hwSide, yN + hhSide, a, finHalf),
        u0, v0, u1, v1
      );
      // CW face (normal -tan, right = +rad)
      bNum.addQuad(
        ptAt(rMid - hwSide, yN - hhSide, a, -finHalf),
        ptAt(rMid + hwSide, yN - hhSide, a, -finHalf),
        ptAt(rMid + hwSide, yN + hhSide, a, -finHalf),
        ptAt(rMid - hwSide, yN + hhSide, a, -finHalf),
        u0, v0, u1, v1
      );
      // Outer nose plaque readable from outside through the canopy (normal +rad, right = +tan)
      const hwOut = i === 0 ? 9.0 : 3.1;
      const hhOut = i === 0 ? 9.0 : 4.2;
      const rNose = rOuterNose - 0.6;
      bNum.addQuad(
        ptAt(rNose, yN - hhOut, a, -hwOut),
        ptAt(rNose, yN - hhOut, a, hwOut),
        ptAt(rNose, yN + hhOut, a, hwOut),
        ptAt(rNose, yN + hhOut, a, -hwOut),
        u0, v0, u1, v1
      );
    }
    addRim(new THREE.Mesh(bNum.finish(), finNumMat), 0, sharedGroup);
  }

  // 32 Red Blinking Beacons on the Lip (emissive + additive halo, ZERO lights)
  {
    const bCore = makeBuilder(true);
    const bHalo = makeBuilder(true);
    for (let i = 0; i < N_FINS; i++) {
      const a = i * FIN_STEP;
      const ph = (i * 0.19) % 1.0; // slight stagger per fin
      const p = ptAt(RG + 0.5, lipY + 1.8, a, 0);
      bCore.addBox(p[0], p[1], p[2], 1.6, 1.6, 1.6, a, [ph, 0, 0, 0]);
      // Crossed additive halo cards visible from every angle
      const hs = 6.5;
      bHalo.addQuad(ptAt(RG + 0.5, lipY + 1.8 - hs, a, -hs), ptAt(RG + 0.5, lipY + 1.8 - hs, a, hs), ptAt(RG + 0.5, lipY + 1.8 + hs, a, hs), ptAt(RG + 0.5, lipY + 1.8 + hs, a, -hs), 0, 0, 1, 1, null, [ph, 0, 0, 0]);
      bHalo.addQuad(ptAt(RG + 0.5 - hs, lipY + 1.8 - hs, a, 0), ptAt(RG + 0.5 + hs, lipY + 1.8 - hs, a, 0), ptAt(RG + 0.5 + hs, lipY + 1.8 + hs, a, 0), ptAt(RG + 0.5 - hs, lipY + 1.8 + hs, a, 0), 0, 0, 1, 1, null, [ph, 0, 0, 0]);
    }
    const beaconCoreMat = farLayer(new THREE.MeshBasicMaterial({
      color: 0xff2218, fog: false, toneMapped: false,
    }), "rimBeaconCoreBase", kU);
    {
      const prev = beaconCoreMat.onBeforeCompile;
      beaconCoreMat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec4 aPhase;\nvarying float vPh;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPh = aPhase.x;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vPh;\nuniform float uTime;\nuniform float uNight;")
          .replace("#include <dithering_fragment>", `
            float cyc = fract(uTime / 3.0 + vPh);
            float blink = smoothstep(0.0, 0.06, cyc) * (1.0 - smoothstep(0.46, 0.54, cyc));
            float gain = mix(0.22, 2.8 + uNight * 2.2, blink);
            gl_FragColor.rgb = vec3(1.0, 0.14, 0.08) * gain;
            #include <dithering_fragment>`);
      };
      beaconCoreMat.customProgramCacheKey = () => "rimBeaconCoreShader";
    }
    const beaconHaloMat = farLayer(new THREE.MeshBasicMaterial({
      color: 0xff2a18, transparent: true, opacity: 1.0,
      depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    }), "rimBeaconHaloBase", kU);
    beaconHaloMat.blending = THREE.AdditiveBlending;
    {
      const prev = beaconHaloMat.onBeforeCompile;
      beaconHaloMat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec4 aPhase;\nvarying float vPh;\nvarying vec2 vBUV;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPh = aPhase.x;\nvBUV = uv;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vPh;\nvarying vec2 vBUV;\nuniform float uTime;\nuniform float uNight;")
          .replace("#include <dithering_fragment>", `
            float r = length(vBUV - 0.5) * 2.0;
            float radial = pow(max(0.0, 1.0 - r), 2.4);
            float cyc = fract(uTime / 3.0 + vPh);
            float blink = smoothstep(0.0, 0.06, cyc) * (1.0 - smoothstep(0.46, 0.54, cyc));
            float inten = radial * blink * (0.45 + uNight * 1.25);
            gl_FragColor = vec4(vec3(1.0, 0.18, 0.10) * inten, inten);
            #include <dithering_fragment>`);
      };
      beaconHaloMat.customProgramCacheKey = () => "rimBeaconHaloShader";
    }
    addRim(new THREE.Mesh(bCore.finish("aPhase"), beaconCoreMat), 0, sharedGroup);
    addRim(new THREE.Mesh(bHalo.finish("aPhase"), beaconHaloMat), 1, sharedGroup);
  }

  // 12 Sequenced White-Gold Approach Lights along +u from Airlock Pad
  {
    const bApp = makeBuilder(true);
    for (let k = 0; k < 12; k++) {
      const uX = RG + 83 + k * 15;
      const yL = lipY - 7.1;
      const frac = k / 12;
      const hs = 3.2;
      bApp.addQuad([uX, yL - hs, -hs], [uX, yL - hs, hs], [uX, yL + hs, hs], [uX, yL + hs, -hs], 0, 0, 1, 1, null, [frac, 0, 0, 0]);
      bApp.addQuad([uX - hs, yL - hs, 0], [uX + hs, yL - hs, 0], [uX + hs, yL + hs, 0], [uX - hs, yL + hs, 0], 0, 0, 1, 1, null, [frac, 0, 0, 0]);
      bApp.addQuad([uX - hs, yL, -hs], [uX + hs, yL, -hs], [uX + hs, yL, hs], [uX - hs, yL, hs], 0, 0, 1, 1, null, [frac, 0, 0, 0]);
    }
    const appMat = farLayer(new THREE.MeshBasicMaterial({
      color: 0xffe4aa, transparent: true, opacity: 1.0,
      depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    }), "rimApproachBase", kU);
    appMat.blending = THREE.AdditiveBlending;
    {
      const prev = appMat.onBeforeCompile;
      appMat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec4 aSeq;\nvarying float vSeq;\nvarying vec2 vAUV;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeq = aSeq.x;\nvAUV = uv;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vSeq;\nvarying vec2 vAUV;\nuniform float uTime;\nuniform float uNight;")
          .replace("#include <dithering_fragment>", `
            float r = length(vAUV - 0.5) * 2.0;
            float core = pow(max(0.0, 1.0 - r), 2.6);
            float wave = fract(uTime * 0.5); // 1 pulse outward every 2.0 s
            float d = abs(wave - vSeq);
            d = min(d, 1.0 - d);
            float pulse = exp(-d * 18.0);
            float inten = core * (0.28 + pulse * 2.4) * (0.65 + uNight * 0.85);
            gl_FragColor = vec4(vec3(1.0, 0.89, 0.62) * inten, inten);
            #include <dithering_fragment>`);
      };
      appMat.customProgramCacheKey = () => "rimApproachShader";
    }
    addRim(new THREE.Mesh(bApp.finish("aSeq"), appMat), 1, sharedGroup);
  }

  // ============================================================================
  // 6. INDUSTRY BAND + COOLING GILL RING (lipY - 150 .. lipY - 200)
  // ============================================================================
  const rimIndMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.48, metalness: 0.78,
  }), "rimIndBase", kU);
  {
    const prev = rimIndMat.onBeforeCompile;
    rimIndMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uTime = cityU.uTime;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vIndP;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvIndP = transformed;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vIndP;
          uniform float uNight;
          uniform float uTime;
          float indH(vec2 p) { return fract(sin(dot(p, vec2(91.3, 217.7))) * 43758.5453); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          {
            const float RG_C = ${RG.toFixed(1)};
            const float Y_BOT = ${yIndBot.toFixed(2)};
            float ang = atan(-vIndP.z, vIndP.x);
            if (ang < 0.0) ang += 6.2831853;
            float arc = ang * RG_C;
            float h = vIndP.y - Y_BOT; // 0..50 m (0..14 = cooling gills, 14..50 = industry)
            vec3 metal = vec3(0.16, 0.17, 0.20);
            float panel = 0.88 + 0.12 * step(0.06, fract(arc / 18.0)) * step(0.08, fract(h / 10.0));
            metal *= panel;

            if (h < 14.0) {
              // Lower 14 m: tall dark louvres + giant spinning cooling fan discs behind
              float louvre = step(0.32, fract(arc / 1.4));
              float fanCell = floor(arc / 14.0);
              vec2 fp = vec2(fract(arc / 14.0) - 0.5, (h - 7.0) / 14.0);
              float fr = length(fp);
              float fa = atan(fp.y, fp.x) + uTime * (0.45 + 0.25 * indH(vec2(fanCell, 1.0)));
              float blade = smoothstep(0.1, 0.45, sin(fa * 6.0));
              float inFan = 1.0 - smoothstep(0.36, 0.42, fr);
              vec3 recess = mix(vec3(0.05, 0.06, 0.08), vec3(0.14, 0.15, 0.18), blade * inFan);
              metal = mix(recess, vec3(0.20, 0.22, 0.26), louvre * 0.72);
            } else {
              // Upper 36 m: heavy industrial plating with recessed window frames
              float bx = fract(arc / 22.0);
              float by = fract((h - 15.0) / 16.0);
              float win = step(0.18, bx) * step(bx, 0.82) * step(0.22, by) * step(by, 0.78) * step(h, 46.5);
              metal = mix(metal, vec3(0.07, 0.04, 0.04), win * 0.85);
            }
            diffuseColor.rgb *= metal;
          }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            const float RG_C = ${RG.toFixed(1)};
            const float Y_BOT = ${yIndBot.toFixed(2)};
            float ang = atan(-vIndP.z, vIndP.x);
            if (ang < 0.0) ang += 6.2831853;
            float arc = ang * RG_C;
            float h = vIndP.y - Y_BOT;
            if (h < 14.0) {
              // Faint deep heat-exchanger glow behind cooling gills at night
              float louvreGap = 1.0 - step(0.32, fract(arc / 1.4));
              float fanR = length(vec2(fract(arc / 14.0) - 0.5, (h - 7.0) / 14.0));
              float heat = (1.0 - smoothstep(0.15, 0.44, fanR)) * (0.35 + 0.65 * louvreGap);
              totalEmissiveRadiance += vec3(0.85, 0.24, 0.08) * heat * (0.06 + uNight * 0.36);
            } else {
              // Rows of warm-red industry windows
              float col = floor(arc / 22.0);
              float row = floor((h - 15.0) / 16.0);
              float bx = fract(arc / 22.0);
              float by = fract((h - 15.0) / 16.0);
              float mull = step(0.08, fract(bx * 4.0));
              float win = step(0.20, bx) * step(bx, 0.80) * step(0.24, by) * step(by, 0.76) * step(h, 46.5) * mull;
              float lit = step(0.14, indH(vec2(col, row)));
              vec3 iCol = mix(vec3(1.0, 0.26, 0.10), vec3(1.0, 0.46, 0.16), indH(vec2(col + 13.0, row)));
              totalEmissiveRadiance += iCol * win * lit * (0.30 + uNight * 1.15);
            }
          }`);
    };
    rimIndMat.customProgramCacheKey = () => "rimIndShader";
  }

  // Far industry cylinder (160 segs, 640 tris)
  {
    const b = makeBuilder();
    b.addBand(RG, yIndBot, RG, yProm, 160, 0, PI2, false);
    addRim(new THREE.Mesh(b.finish(), rimIndMat), 0, farGroup);
  }
  // Mid/Near industry cylinder + 3D heavy cooling gill ribs
  {
    const b = makeBuilder();
    b.addBand(RG, yIndBot, RG, yProm, 320, 0, PI2, false);
    addRim(new THREE.Mesh(b.finish(), rimIndMat), 0, midGroup);

    const bRibs = makeBuilder();
    const N_RIBS = 256;
    for (let i = 0; i < N_RIBS; i++) {
      const a = (i / N_RIBS) * PI2;
      const p = ptAt(RG + 1.1, yIndBot + 7.2, a, 0);
      bRibs.addBox(p[0], p[1], p[2], 2.2, 13.8, 0.9, a);
    }
    // Horizontal collar beam separating industry windows from cooling gill ring
    bRibs.addBand(RG + 1.4, yIndBot + 14.0, RG + 1.4, yIndBot + 15.6, 160, 0, PI2, false);
    bRibs.addBand(RG + 1.4, yIndBot, RG + 1.4, yIndBot + 1.4, 160, 0, PI2, false);
    addRim(new THREE.Mesh(bRibs.finish(), darkMetalMat), 0, midGroup);
  }

  // ============================================================================
  // 8. CHUNKY MACHINERY BAND (under cooling ring, 6 booster gaps at 30..330 deg)
  // ============================================================================
  {
    const machMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0x15171c, roughness: 0.58, metalness: 0.68,
    }), "rimMachinery", kU);
    const bMach = makeBuilder();
    const rM = rng(2908);
    // 6 gaps of ~250 m at 30, 90, 150, 210, 270, 330 deg (scales with RG)
    const GAP_ANGS = [30, 90, 150, 210, 270, 330].map((d) => (d * PI) / 180);
    const GAP_HALF = 135 / 2500; // ~270 m clear gap at RG=2500 (scales with RG)

    const inBoosterGap = (a) => {
      for (let g = 0; g < GAP_ANGS.length; g++) {
        let da = Math.abs(a - GAP_ANGS[g]);
        if (da > PI) da = PI2 - da;
        if (da < GAP_HALF) return true;
      }
      return false;
    };

    const N_SLOTS = 240;
    for (let i = 0; i < N_SLOTS; i++) {
      const a = ((i + 0.5) / N_SLOTS) * PI2 + (rM() - 0.5) * 0.006;
      if (inBoosterGap(a)) continue;
      const bw = 22 + rM() * 38; // 22-60 m tangential
      const bd = 24 + rM() * 34; // 24-58 m radial
      const bh = 22 + rM() * 38; // 22-60 m tall
      const rC = RG - 10 - bd * 0.45 - rM() * 14;
      const yC = yIndBot - bh * 0.46;
      const p = ptAt(rC, yC, a, 0);
      bMach.addBox(p[0], p[1], p[2], bd, bh, bw, a);
      // Occasional stacked sub-housing for bulky industrial silhouette
      if (rM() < 0.45) {
        const sh = 14 + rM() * 20;
        const p2 = ptAt(rC - 6, yIndBot - bh * 0.82 - sh * 0.3, a, (rM() - 0.5) * 14);
        bMach.addBox(p2[0], p2[1], p2[2], bd * 0.65, sh, bw * 0.62, a);
      }
    }
    addRim(new THREE.Mesh(bMach.finish(), machMat), 0, sharedGroup);
  }

  // ============================================================================
  // 1 (NEAR). CAMERA-FOLLOWING NEAR WALL DETAIL POOL (< 650 m, CHUNKED REBUILD)
  // ============================================================================
  const MAX_SLAB = 3200, MAX_RAIL = 3200, MAX_PLANT = 2600, MAX_FRAME = 2800, MAX_SKY = 700;

  const balcSlabMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.76, metalness: 0.08,
  }), "rimBalcSlab", kU);
  const balcRailMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.25, metalness: 0.35,
  }), "rimBalcRail", kU);
  const planterMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.88, metalness: 0.0,
  }), "rimPlanter", kU);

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

  // ============================================================================
  // PER-FRAME UPDATE (LOD switch, night emissive levels, chunked near pool)
  // ============================================================================
  const yRimMid = (yTop + yProm) * 0.5;
  let lodFar = null;
  let nearOn = null;

  return {
    group: rimGroup,
    rotundaFloorAt,
    // (Claude 12-10) rotunda shape for the walking walls in 33g: mouth half-angle, circle centre radius, circle radius
    rotunda: { halfA: ROT_HALF_A, cr: ROT_CR, r: ROT_R, isFin: (i) => i >= 2 && i <= 30 && i % 2 === 0 },
    update(t, nightK, sunDir, camX, camY, camZ) {
      if (sunDir) uSunDir.value.copy(sunDir);

      // Night-driven emissive intensities (no lights added)
      const gK = 0.22 + nightK * 1.15;
      uRimGlow.value = gK;
      canopyGlowMat.color.setRGB(0.60 * gK, 0.85 * gK, 1.0 * gK);
      lampHeadMat.color.setRGB(1.0, 0.86, 0.62).multiplyScalar(0.35 + nightK * 2.4);
      lobbyGlowMat.emissiveIntensity = 0.18 + nightK * 1.15;

      // Camera position in rimGroup local coordinates (u, v)
      const cu = camX * D.x + camZ * D.y;
      const cv = camX * P.x + camZ * P.y;
      const camR = Math.hypot(cu, cv);
      const distToRim = Math.hypot(camR - RG, camY - yRimMid);

      // Far / Mid LOD switch around 3 km with 200 m hysteresis
      const wantFar = lodFar === null ? distToRim > 3000 : (lodFar ? distToRim > 2900 : distToRim > 3100);
      if (wantFar !== lodFar) {
        lodFar = wantFar;
        farGroup.visible = lodFar;
        midGroup.visible = !lodFar;
      }

      // Near detail pool within ~650 m of outer rim wall (hysteresis 650 / 720 m)
      const wantNear = !lodFar && camR > RG - 150 && (nearOn ? distToRim < 720 : distToRim < 650);
      if (wantNear !== nearOn) {
        nearOn = wantNear;
        nearWallGroup.visible = nearOn;
      }
      if (nearOn) {
        const camAng = ((Math.atan2(-cv, cu) % PI2) + PI2) % PI2;
        let da = Math.abs(camAng - pool.lastAng);
        if (da > PI) da = PI2 - da;
        if (!pool.active && da * RG > 100) {
          startPoolRebuild(camAng);
        }
        if (pool.active) {
          stepPoolRebuild(24); // <= ~0.4 ms per frame, spread across ~7 frames
        }
      }
    },
  };
}
