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

  // ---------- Modular Rim Cutouts (Round 1: Hero Mall Canyon #1 between Fin 29 & Fin 30) ----------
  // Stepped terraced V-funnel: 190 m mouth at Edgewalk -> 210 m at Tier 1 (fl 5) -> 228 m at Tier 2 (fl 15),
  // curving gently 225 m inward to an arched Rim Tram Station with live animated trams heading toward the centre.
  const RIM_NB = Math.round((PI2 * RG) / 5.5);
  const RIM_BAY_W = (PI2 * RG) / RIM_NB;
  const RIM_NF = Math.ceil(wallH / FLOOR_H);
  const RIM_FULL_NF = Math.floor(wallH / FLOOR_H);
  const CUT_CEIL_FL = Math.min(30, RIM_FULL_NF - 2); // floor 30 (~99 m, ~80% wallH; floor 31 runs above)
  const yCutCeil = yProm + CUT_CEIL_FL * FLOOR_H;
  const yTier1 = yProm + 10 * FLOOR_H;               // floor 10 (+33.0 m, 1/3 up wall): 10-floor Mall roof garden terrace / Lower Homes start
  const yTier2 = yProm + 20 * FLOOR_H;               // floor 20 (+66.0 m, 2/3 up wall): Mid hanging garden terrace / Upper Homes start
  const yStationTop = yProm + 10 * FLOOR_H;          // floor 10 (+33.0 m): Grand cathedral Tram Station arch roof; Homes rise above
  const CANYON_DEPTH = 225.0;
  const CANYON_SEG_N = 36;                           // ~6.25 m along each side wall (~1 bay per facet)
  const CANYON_BACK_N = 14;                          // ~5.0-6.5 m per facet across back wall

  const smooth01 = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  function makeMallCanyon(id, aCenter, bendSign = 1) {
    const ux = Math.cos(aCenter), uz = -Math.sin(aCenter);   // outward radial (+r)
    const tx = -Math.sin(aCenter), tz = -Math.cos(aCenter);  // +CCW tangent (+a)
    const depth = CANYON_DEPTH;
    const tCenterAt = (s) => bendSign * 16.0 * smooth01(32.0, 192.0, s);
    const halfW0 = (s) => {
      const flare = 53.0 * Math.pow(Math.max(0, 1.0 - s / 78.0), 2.35);
      const plaza = 5.5 * Math.exp(-Math.pow((s - 115.0) / 34.0, 2));
      const taper = -7.0 * smooth01(155.0, depth, s);
      return 42.0 + flare + plaza + taper; // 95 m at s=0 (190 m mouth) -> 47.5 m mid -> 35 m back (70 m wide)
    };
    const tierExtra = [0.0, 13.0, 22.0]; // Tier 0 mall fl 0-9 (0..+13 m stepback), Tier 1 homes fl 10-19 (+13 m), Tier 2 homes fl 20-29 (+22 m)
    const mouthHalfW = tierExtra.map((ex) => halfW0(0) + ex); // [95, 108, 117] m
    const mouthHalfA = mouthHalfW.map((w) => w / RG);

    // Map local (s inward from RG, t lateral tangent) -> rimGroup local (x, z)
    const toXZ = (s, t) => {
      const rC = RG - s;
      return [rC * ux + t * tx, rC * uz + t * tz];
    };

    // Build exact side polylines for each tier (snapped onto circle r=RG at i=0 so zero seam with outer wall)
    const buildTierCurves = (tierIdx) => {
      const ex = tierExtra[tierIdx];
      const hwM = mouthHalfW[tierIdx];
      const aM = mouthHalfA[tierIdx];
      const sStart = RG - RG * Math.cos(aM); // exact circle sagitta (~1.8-2.6 m)
      const left = [];  // -t side (CW edge, a0)
      const right = []; // +t side (CCW edge, a1)
      for (let i = 0; i <= CANYON_SEG_N; i++) {
        const f = i / CANYON_SEG_N;
        if (i === 0) {
          const aL = aCenter - aM, aR = aCenter + aM;
          left.push([RG * Math.cos(aL), -RG * Math.sin(aL)]);
          right.push([RG * Math.cos(aR), -RG * Math.sin(aR)]);
        } else {
          const s = sStart + f * (depth - sStart);
          const tc = tCenterAt(s);
          const hw = halfW0(s) + ex;
          left.push(toXZ(s, tc - hw));
          right.push(toXZ(s, tc + hw));
        }
      }
      // Back wall from left[N] -> right[N] in CANYON_BACK_N facets
      const back = [];
      const pL = left[CANYON_SEG_N], pR = right[CANYON_SEG_N];
      for (let k = 0; k <= CANYON_BACK_N; k++) {
        const u = k / CANYON_BACK_N;
        back.push([pL[0] + (pR[0] - pL[0]) * u, pL[1] + (pR[1] - pL[1]) * u]);
      }
      // Continuous facet chain for apartment walls: Left (mouth->back) + Back (left->right) + Right (back->mouth)
      const chain = [];
      for (let i = 0; i <= CANYON_SEG_N; i++) chain.push(left[i]);
      for (let k = 1; k <= CANYON_BACK_N; k++) chain.push(back[k]);
      for (let i = CANYON_SEG_N - 1; i >= 0; i--) chain.push(right[i]);
      return { left, right, back, chain, hwM, aM, a0: aCenter - aM, a1: aCenter + aM };
    };

    const tiers = [buildTierCurves(0), buildTierCurves(1), buildTierCurves(2)];
    const nFacets = tiers[1].chain.length - 1; // 36 + 14 + 36 = 86 facets per tier

    // Ground-level walking collision walls in (u, v) = rimGroup (x, z), inset 0.8 m from ground walls
    const wallSegs = [];
    {
      const gL = [], gR = [];
      const aM = mouthHalfA[0];
      const sStart = RG - RG * Math.cos(aM);
      for (let i = 0; i <= 24; i++) {
        const f = i / 24;
        const s = sStart + f * (depth - 1.2 - sStart);
        const tc = tCenterAt(s);
        const hw = Math.max(4.0, halfW0(s) - 0.8);
        if (i === 0) {
          const aL = aCenter - (hw / RG), aR = aCenter + (hw / RG);
          gL.push([RG * Math.cos(aL), -RG * Math.sin(aL)]);
          gR.push([RG * Math.cos(aR), -RG * Math.sin(aR)]);
        } else {
          gL.push(toXZ(s, tc - hw));
          gR.push(toXZ(s, tc + hw));
        }
      }
      for (let i = 0; i < gL.length - 1; i++) {
        wallSegs.push([gL[i][0], gL[i][1], gL[i + 1][0], gL[i + 1][1]]);
        wallSegs.push([gR[i][0], gR[i][1], gR[i + 1][0], gR[i + 1][1]]);
      }
      // Back wall at Tram Station concourse edge (leaves platform area cleanly bounded)
      const last = gL.length - 1;
      wallSegs.push([gL[last][0], gL[last][1], gR[last][0], gR[last][1]]);
    }

    // Exact point-inside ground floor test in city (u, v)
    const containsUV = (u, v) => {
      const rSq = u * u + v * v;
      if (rSq > (RG + 1.2) * (RG + 1.2) || rSq < (RG - depth - 20) * (RG - depth - 20)) return false;
      const s = RG - (u * ux + v * uz);
      if (s < -1.0 || s > depth - 1.0) return false;
      const t = u * tx + v * tz;
      const sCl = Math.max(0, Math.min(depth, s));
      return Math.abs(t - tCenterAt(sCl)) <= halfW0(sCl) - 0.5;
    };

    return {
      id, kind: "mallCanyon", aCenter, ux, uz, tx, tz, depth, bendSign,
      tCenterAt, halfW0, toXZ, tierExtra, mouthHalfW, mouthHalfA, tiers, nFacets,
      a0: tiers[0].a0, a1: tiers[0].a1,         // ground-level mouth opening
      a0Max: tiers[2].a0, a1Max: tiers[2].a1,   // widest upper mouth opening
      wallSegs, containsUV,
    };
  }

  // Round 1: one hero Mall Canyon placed cleanly between Fin 29 & Fin 30 (aCenter = 29.5 * FIN_STEP)
  const RIM_CUTOUTS = [
    makeMallCanyon(0, 29.5 * FIN_STEP, 1),
  ].sort((a, b) => a.a0 - b.a0);

  // Walking helper: returns Edgewalk floor height if world (x, z) is inside any rim cutout, else null
  const cutoutFloorAt = (wx, wz) => {
    const x = wx - (C.x || 0), z = wz - (C.z || 0);
    const cu = x * D.x + z * D.y;
    const cv = x * P.x + z * P.y;
    for (let i = 0; i < RIM_CUTOUTS.length; i++) {
      if (RIM_CUTOUTS[i].containsUV(cu, cv)) return (C.y || 0) + yProm;
    }
    return null;
  };
  const rotundaFloorAt = cutoutFloorAt;

  // Helper: subtract angular cutout spans [a0, a1] from a [start, end] span (with wrap handling)
  const subtractSpans = (start, end, gaps) => {
    let spans = [[start, end]];
    for (const [g0Raw, g1Raw] of gaps) {
      for (const shift of [-PI2, 0, PI2]) {
        const g0 = g0Raw + shift, g1 = g1Raw + shift;
        if (g1 <= start || g0 >= end) continue;
        const next = [];
        for (const [s0, s1] of spans) {
          if (g1 <= s0 || g0 >= s1) { next.push([s0, s1]); continue; }
          if (g0 > s0 + 1e-6) next.push([s0, g0]);
          if (g1 < s1 - 1e-6) next.push([g1, s1]);
        }
        spans = next;
      }
    }
    return spans;
  };

  const rimIntHash = (x, y, salt = 0) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };
  const rimHash01 = (x, y, salt = 0) => rimIntHash(x, y, salt) / 4294967296;

  const rimIsHomeFloor = (fl) => fl >= 3 && fl !== 11 && fl !== 21 && fl !== 31 && fl < RIM_NF;
  const cutIsHomeFloor = (fl) => fl >= 10 && fl !== 11 && fl !== 21 && fl < CUT_CEIL_FL;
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

    // Pass 0: Claim stepped cutout mouth cells in channel A (cutId + 1) so outer facade shader & balconies skip them
    for (let cIdx = 0; cIdx < RIM_CUTOUTS.length; cIdx++) {
      const cut = RIM_CUTOUTS[cIdx];
      for (let fl = 0; fl < CUT_CEIL_FL; fl++) {
        const tier = fl < 10 ? cut.tiers[0] : (fl < 20 ? cut.tiers[1] : cut.tiers[2]);
        const bMin = Math.floor((tier.a0 / PI2) * RIM_NB);
        const bMax = Math.floor((tier.a1 / PI2) * RIM_NB);
        for (let b = bMin; b <= bMax; b++) {
          const bw = ((b % RIM_NB) + RIM_NB) % RIM_NB;
          rimLayoutData[cellIdx(bw, fl) + 3] = cIdx + 1;
        }
      }
    }

    // Pass 1: Double-height units (~10% of home cells, clean pairs that never cross shops/sky streets/top/cutouts)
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
          rimLayoutData[i0 + 2] = 1;
          rimLayoutData[i1 + 0] = 1;
          rimLayoutData[i1 + 2] = 4;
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
          rimLayoutData[i0 + 2] = 1;
          rimLayoutData[i1 + 0] = 2;
          rimLayoutData[i1 + 2] = 2;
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
        rimLayoutData[idx + 2] = 1;
        const r = rimHash01(b, fl, 37);
        if (r < 0.060) {
          rimLayoutData[idx + 0] = 3;
        } else if (r < 0.086) {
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
          rimLayoutData[idx + 0] = 5;
        } else if (r < 0.146) {
          rimLayoutData[idx + 0] = 6;
        } else {
          rimLayoutData[idx + 0] = 0;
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
        const runBalc = (rimIntHash(b, step, 67) % 100) < 65 ? 1 : 2;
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

  // ---------- Cutout Inner-Wall Layout Table (all cutouts' facets x CUT_CEIL_FL floors, RGBA8) ----------
  // Each cutout gets a contiguous slice [cut.facetOff .. cut.facetOff + cut.nFacets) in cutLayoutTex.
  let CUT_TOTAL_FACETS = 0;
  for (let c = 0; c < RIM_CUTOUTS.length; c++) {
    RIM_CUTOUTS[c].facetOff = CUT_TOTAL_FACETS;
    CUT_TOTAL_FACETS += RIM_CUTOUTS[c].nFacets;
  }
  const CUT_TEX_W = Math.max(1, CUT_TOTAL_FACETS);
  const cutLayoutData = new Uint8Array(CUT_TEX_W * CUT_CEIL_FL * 4);
  {
    const cIdxOf = (x, fl) => (fl * CUT_TEX_W + x) * 4;
    const cDblFloors = [];
    for (const [f0, f1] of [[12, 19], [22, CUT_CEIL_FL - 1]]) {
      for (let fl = f0; fl + 1 <= f1; fl += 2) cDblFloors.push(fl);
    }

    for (let cId = 0; cId < RIM_CUTOUTS.length; cId++) {
      const cut = RIM_CUTOUTS[cId];
      const nF = cut.nFacets;
      const fOff = cut.facetOff;
      // Corner/jaw facets (where walls bend sharply or meet outer rim) stay single-bay without wide merges
      const isCornerF = (f) => f === 0 || f === nF - 1 || f === CANYON_SEG_N - 1 || f === CANYON_SEG_N
        || f === CANYON_SEG_N + CANYON_BACK_N - 1 || f === CANYON_SEG_N + CANYON_BACK_N;
      const isBackF = (f) => f >= CANYON_SEG_N && f < CANYON_SEG_N + CANYON_BACK_N;

      // Pass 1: Double-height units (skip below station roof on back wall)
      for (let f = 0; f < nF; f++) {
        const tx = fOff + f;
        const seedX = tx + 5000;
        for (let i = 0; i < cDblFloors.length; i++) {
          const fl = cDblFloors[i];
          if (isBackF(f) && fl < 8) continue;
          if (rimHash01(seedX, fl, 11) < 0.12) {
            const i0 = cIdxOf(tx, fl);
            const i1 = cIdxOf(tx, fl + 1);
            cutLayoutData[i0 + 0] = 1;
            cutLayoutData[i0 + 2] = 1;
            cutLayoutData[i1 + 0] = 1;
            cutLayoutData[i1 + 2] = 4;
          }
        }
      }

      // Pass 2: Wide 2-facet units
      for (let fl = 5; fl < CUT_CEIL_FL; fl++) {
        if (!cutIsHomeFloor(fl)) continue;
        for (let f = 2; f + 1 < nF - 1; f += 2) {
          if (isCornerF(f) || isCornerF(f + 1)) continue;
          if ((isBackF(f) || isBackF(f + 1)) && fl < 8) continue;
          const i0 = cIdxOf(fOff + f, fl);
          const i1 = cIdxOf(fOff + f + 1, fl);
          if (cutLayoutData[i0 + 2] !== 0 || cutLayoutData[i1 + 2] !== 0) continue;
          if (rimHash01(fOff + f + 5000, fl, 23) < 0.08) {
            cutLayoutData[i0 + 0] = 2;
            cutLayoutData[i0 + 2] = 1;
            cutLayoutData[i1 + 0] = 2;
            cutLayoutData[i1 + 2] = 2;
          }
        }
      }

      // Pass 3: Single-facet home units
      for (let fl = 5; fl < CUT_CEIL_FL; fl++) {
        if (!cutIsHomeFloor(fl)) continue;
        for (let f = 0; f < nF; f++) {
          if (isBackF(f) && fl < 8) continue;
          const tx = fOff + f;
          const idx = cIdxOf(tx, fl);
          if (cutLayoutData[idx + 2] !== 0) continue;
          cutLayoutData[idx + 2] = 1;
          const r = rimHash01(tx + 5000, fl, 37);
          if (r < 0.075) cutLayoutData[idx + 0] = 3;      // greenhouse (lush canyon gardens!)
          else if (r < 0.095) cutLayoutData[idx + 0] = 4; // empty/for-rent
          else if (r < 0.125) cutLayoutData[idx + 0] = 5; // renovation
          else if (r < 0.150) cutLayoutData[idx + 0] = 6; // workshop
          else cutLayoutData[idx + 0] = 0;                // standard
        }
      }

      // Pass 4: Stacked balcony runs on inner facets (skip mouth jaw facets 0 & nF-1 and inner back corners)
      for (let f = 1; f < nF - 1; f++) {
        if (isCornerF(f)) continue;
        const tx = fOff + f;
        const seedX = tx + 5000;
        const stagger = ((f * 2) % 6) + (rimIntHash(seedX, 0, 53) & 1);
        let fl = 5 - stagger;
        let step = 0;
        while (fl < CUT_CEIL_FL) {
          const rRun = rimIntHash(seedX, step, 61) % 10;
          const runLen = rRun < 2 ? 2 : rRun < 5 ? 3 : rRun < 8 ? 4 : rRun < 9 ? 5 : 6;
          const runBalc = (rimIntHash(seedX, step, 67) % 100) < 62 ? 1 : 2;
          for (let k = 0; k < runLen; k++) {
            const ff = fl + k;
            if (cutIsHomeFloor(ff) && !(isBackF(f) && ff < 8)) {
              cutLayoutData[cIdxOf(tx, ff) + 1] = runBalc;
            }
          }
          const rGap = rimIntHash(seedX, step, 71) % 10;
          const gapLen = rGap < 2 ? 1 : rGap < 6 ? 2 : 3;
          fl += runLen + gapLen;
          step++;
        }
      }

      // Pass 4b: Align balconies on multi-cell units
      for (let fl = 5; fl < CUT_CEIL_FL; fl++) {
        if (!cutIsHomeFloor(fl)) continue;
        for (let f = 0; f < nF; f++) {
          const tx = fOff + f;
          const idx = cIdxOf(tx, fl);
          const anc = cutLayoutData[idx + 2];
          if (anc === 4) cutLayoutData[idx + 1] = 0;
          else if (anc === 2 && f > 0) cutLayoutData[idx + 1] = cutLayoutData[cIdxOf(tx - 1, fl) + 1];
        }
      }
    }
  }

  const cutLayoutTex = new THREE.DataTexture(cutLayoutData, CUT_TEX_W, CUT_CEIL_FL, THREE.RGBAFormat);
  cutLayoutTex.magFilter = THREE.NearestFilter;
  cutLayoutTex.minFilter = THREE.NearestFilter;
  cutLayoutTex.generateMipmaps = false;
  cutLayoutTex.flipY = false;
  cutLayoutTex.needsUpdate = true;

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
      sh.uniforms.uCutLayoutTex = { value: cutLayoutTex };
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
          uniform sampler2D uCutLayoutTex;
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
            const int CUT_TEX_W_C = ${CUT_TEX_W};
            const int CUT_CEIL_FL_C = ${CUT_CEIL_FL};
            const float CUT_CEIL_H_C = ${(CUT_CEIL_FL * FLOOR_H).toFixed(2)};
            const float CANYON_AC_C = ${RIM_CUTOUTS[0].aCenter.toFixed(6)};
            const float CANYON_HA0_C = ${RIM_CUTOUTS[0].mouthHalfA[0].toFixed(6)};
            const float CANYON_HA1_C = ${RIM_CUTOUTS[0].mouthHalfA[1].toFixed(6)};
            const float CANYON_HA2_C = ${RIM_CUTOUTS[0].mouthHalfA[2].toFixed(6)};

            float pxW = length(vec2(dFdx(vRimP.x), dFdx(vRimP.z))) + length(vec2(dFdy(vRimP.x), dFdy(vRimP.z)));
            float pxH = abs(dFdx(vRimP.y)) + abs(dFdy(vRimP.y));
            float aaW = clamp(pxW * 0.14, 0.0, 1.0);
            float aaH = clamp(pxH * 0.35, 0.0, 1.0);
            float aa = clamp(max(aaW, aaH), 0.0, 1.0);
            rimAA = aa;

            bool isCutWall  = (vRimExtra.x > 0.5 && vRimExtra.x < 1.5);
            bool isFarWall  = (vRimExtra.x > 1.5 && vRimExtra.x < 2.5);
            bool isCutCeil  = (vRimExtra.x > 2.5 && vRimExtra.x < 3.5);
            bool isCutFloor = (vRimExtra.x > 3.5);

            float ang = atan(-vRimP.z, vRimP.x);
            if (ang < 0.0) ang += 6.28318530718;

            if (isCutCeil) {
              // Sculpted Mall Canyon ceiling: warm architectural plaster with calm recessed daylight/warm light coves
              float sNorm = vRimExtra.z; // 0 = mouth .. 1 = back
              float tNorm = abs(vRimExtra.w); // 0 = center .. 1 = side wall
              vec3 ceilAlb = mix(vec3(0.82, 0.79, 0.75), vec3(0.68, 0.66, 0.63), smoothstep(0.15, 0.95, sNorm));
              ceilAlb *= mix(1.0, 0.88, smoothstep(0.65, 1.0, tNorm));
              // Soft recessed cove panels running down the canyon spine between cross-ribs
              float ribCell = fract(sNorm * 6.5);
              float inPanel = smoothstep(0.12, 0.24, ribCell) * (1.0 - smoothstep(0.76, 0.88, ribCell));
              float panelW = 1.0 - smoothstep(0.28, 0.62, tNorm);
              float coveK = inPanel * panelW;
              vec3 coveDay = vec3(0.94, 0.93, 0.90) * 0.34;
              vec3 coveNight = vec3(1.00, 0.82, 0.54) * 0.42;
              rimWallEm = mix(coveDay, coveNight, uNight) * coveK * mix(0.65, 1.0, 1.0 - sNorm * 0.3);
              diffuseColor.rgb *= ceilAlb;
            } else if (isCutFloor) {
              // Mall Canyon plaza & curving boulevard paving: warm travertine stone with central promenade bands
              float sNorm = vRimExtra.z;
              float tAbs = abs(vRimExtra.w); // 0 = center .. 1 = wall
              float tileFade = 1.0 - smoothstep(0.12, 0.58, aaW);
              float gridS = 1.0 - smoothstep(0.015, 0.038, abs(fract(sNorm * 45.0) - 0.5));
              float gridT = 1.0 - smoothstep(0.018, 0.042, abs(fract(vRimExtra.w * 14.0) - 0.5));
              float tileH = rimH1(vec2(floor(sNorm * 45.0), floor(vRimExtra.w * 14.0)));
              vec3 paveCol = mix(vec3(0.77, 0.73, 0.67), vec3(0.70, 0.66, 0.60), tileH);
              // Warm darker inlay bands framing the main walking lanes & shop aprons
              float inlay = max(
                1.0 - smoothstep(0.012, 0.028, abs(tAbs - 0.22)),
                1.0 - smoothstep(0.012, 0.028, abs(tAbs - 0.72))
              );
              paveCol = mix(paveCol, vec3(0.54, 0.50, 0.45), inlay * 0.48);
              paveCol *= 1.0 - max(gridS, gridT) * tileFade * 0.07;
              paveCol *= mix(1.0, 0.86, smoothstep(0.88, 1.0, tAbs));
              // Calm warm ambient shopfront & streetlamp pools across the canyon stone at night
              float edgeBounce = smoothstep(0.45, 0.96, tAbs) * 0.28;
              float lampLane = exp(-pow((tAbs - 0.55) * 4.5, 2.0)) * 0.14;
              float plazaFill = 0.09 + 0.08 * (1.0 - smoothstep(0.0, 0.45, sNorm));
              rimWallEm = paveCol * vec3(1.00, 0.80, 0.52) * (edgeBounce + lampLane + plazaFill) * uNight;
              diffuseColor.rgb *= paveCol;
            } else {
              float rad = length(vRimP.xz);
              float arc = ang * RG_C;
              float h = max(0.0, vRimP.y - Y_PROM);
              float fl = h / FL_H;
              float flIdx = floor(fl);
              float flF = fract(fl);

              // Far wall cylinder (> 3 km): paint the wide stepped V-funnel Mall Canyon landmark cleanly
              bool paintedFarCut = false;
              if (isFarWall) {
                float dA = ang - CANYON_AC_C;
                if (dA > 3.14159265) dA -= 6.28318530718;
                if (dA < -3.14159265) dA += 6.28318530718;
                float halfA = fl < 10.0 ? CANYON_HA0_C : (fl < 20.0 ? CANYON_HA1_C : CANYON_HA2_C);
                float uCut = dA / halfA;
                float vCut = h / CUT_CEIL_H_C;
                float eU = max(0.010, pxW / (halfA * RG_C) * 0.55);
                float eV = max(0.008, pxH / CUT_CEIL_H_C * 0.55);
                float inCut = (1.0 - smoothstep(1.0 - eU, 1.0 + eU, abs(uCut)))
                            * (1.0 - smoothstep(1.0 - eV, 1.0 + eV, vCut));
                if (inCut > 0.5) {
                  float wallShade = smoothstep(0.55, 1.0, abs(uCut));
                  float mallBand = 1.0 - smoothstep(0.31, 0.36, vCut);
                  float tierLedge1 = 1.0 - smoothstep(0.008, 0.022, abs(vCut - (10.0 / float(CUT_CEIL_FL_C))));
                  float tierLedge2 = 1.0 - smoothstep(0.008, 0.022, abs(vCut - (20.0 / float(CUT_CEIL_FL_C))));
                  float ceilShade = smoothstep(0.78, 1.0, vCut);

                  vec3 recDay = mix(vec3(0.07, 0.09, 0.12), vec3(0.24, 0.22, 0.19), wallShade * 0.60 + mallBand * 0.35);
                  recDay *= mix(1.0, 0.62, ceilShade);
                  // Green terrace accent lines on stepped ledges at fl 10 and fl 20
                  recDay = mix(recDay, vec3(0.22, 0.42, 0.21), clamp(tierLedge1 + tierLedge2, 0.0, 1.0) * wallShade * 0.75);
                  vec3 recNight = vec3(0.020, 0.026, 0.038);
                  vec3 recAlb = mix(recDay, recNight, uNight);

                  // Sweeping sky-street bridges at floors 11 and 21 across the mouth
                  float br11 = 1.0 - smoothstep(0.006, 0.016, abs(vCut - (11.0 / float(CUT_CEIL_FL_C))));
                  float br21 = 1.0 - smoothstep(0.006, 0.016, abs(vCut - (21.0 / float(CUT_CEIL_FL_C))));
                  float brMask = clamp(br11 + br21, 0.0, 1.0);
                  recAlb = mix(recAlb, vec3(0.62, 0.58, 0.52), brMask * 0.75);

                  float avgL = rimAvgLit(uCityHour);
                  float mallGlow = mallBand * (0.65 + 0.35 * (1.0 - abs(uCut) * 0.4));
                  float homeGlow = smoothstep(0.34, 0.40, vCut) * (1.0 - smoothstep(0.93, 0.99, vCut)) * (0.35 + 0.65 * wallShade) * (0.25 + avgL * 0.55);
                  float stationGlow = (1.0 - smoothstep(0.0, 0.36, abs(uCut))) * smoothstep(0.05, 0.12, vCut) * (1.0 - smoothstep(0.30, 0.36, vCut)) * 0.58;
                  vec3 warmInner = vec3(1.00, 0.80, 0.50) * (mallGlow * 0.78 + homeGlow + stationGlow);
                  rimWallEm = warmInner * mix(0.05, 0.72, uNight) * (1.0 - brMask * 0.55);
                  diffuseColor.rgb *= recAlb;
                  paintedFarCut = true;
                }
              }

              if (!paintedFarCut) {
                float secIdx = isCutWall
                  ? mod(floor(CANYON_AC_C / (6.28318530718 / 32.0)), 32.0)
                  : floor(ang / (6.28318530718 / 32.0));
                vec3 secCol = texture2D(uSecTex, vec2((secIdx + 0.5) / 32.0, 0.5)).rgb;

                float upright = 1.0 - smoothstep(0.45, 0.72, abs(vRimN.y));
                float isSkyFl = clamp(step(abs(flIdx - 11.0), 0.45) + step(abs(flIdx - 21.0), 0.45) + step(abs(flIdx - 31.0), 0.45), 0.0, 1.0);
                float isShop = isCutWall ? 0.0 : (1.0 - step(3.15, fl));
                float isRecessed = isCutWall ? 0.0 : smoothstep(RG_C - 0.8, RG_C - 2.2, rad);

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

                if (isCutWall) {
                  // Cutout inner apartment wall: addressed by per-vertex global facet coordinate (vRimExtra.y)
                  float fPos = clamp(vRimExtra.y, 0.0, float(CUT_TEX_W_C) - 0.0001);
                  int fIdxI = int(floor(fPos));
                  int cFlI = clamp(flIdxI, 0, CUT_CEIL_FL_C - 1);
                  bayIdxI = fIdxI;
                  bayIdx = float(fIdxI);
                  bayF = fract(fPos);
                  layRaw = texelFetch(uCutLayoutTex, ivec2(fIdxI, cFlI), 0);
                  if (cFlI + 1 < CUT_CEIL_FL_C) {
                    aboveBalc = int(floor(texelFetch(uCutLayoutTex, ivec2(fIdxI, cFlI + 1), 0).g * 255.0 + 0.5));
                  }
                  int anc = int(floor(layRaw.b * 255.0 + 0.5));
                  isWideRight = (anc == 2);
                  isDblUpper = (anc == 4);
                  int origFI = isWideRight ? max(fIdxI - 1, 0) : fIdxI;
                  int origFlI = isDblUpper ? max(cFlI - 1, 0) : cFlI;
                  uBay = float(origFI) + 5000.0;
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
                  // Shopfronts (bottom 3 floors) & sky streets
                  float shopArc = isCutWall ? (vRimExtra.y * 5.8) : arc;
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
                  if (!isCutWall) {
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

  // Mid/Near upper rim wall: stepped cutout openings per tier (fl 3..5 -> tier 0, fl 5..15 -> tier 1, fl 15..30 -> tier 2)
  {
    const b = makeBuilder(true);
    const eWall = [0, 0, 0, 0];
    const rSkyIn = RG - 4.0;
    const gapsT0 = RIM_CUTOUTS.map((c) => [c.tiers[0].a0, c.tiers[0].a1]);
    const gapsT1 = RIM_CUTOUTS.map((c) => [c.tiers[1].a0, c.tiers[1].a1]);
    const gapsT2 = RIM_CUTOUTS.map((c) => [c.tiers[2].a0, c.tiers[2].a1]);
    const segsFor = (a0, a1) => Math.max(8, Math.round(((a1 - a0) / PI2) * 320));

    const y11_0 = yProm + 11 * FLOOR_H, y11_1 = y11_0 + FLOOR_H;
    const y21_0 = yProm + 21 * FLOOR_H, y21_1 = y21_0 + FLOOR_H;

    // Tier 0 upper sliver (yProm + PLAZA_H .. yTier1, floors ~3..5)
    for (const [s0, s1] of subtractSpans(0, PI2, gapsT0)) {
      b.addBand(RG, yProm + PLAZA_H, RG, yTier1, segsFor(s0, s1), s0, s1, false, 0, 1, eWall);
    }

    // Tier 1 band (yTier1 .. yTier2, floors 5..15, with recessed sky street 11)
    for (const [s0, s1] of subtractSpans(0, PI2, gapsT1)) {
      const segs = segsFor(s0, s1);
      b.addBand(RG, yTier1, RG, y11_0, segs, s0, s1, false, 0, 1, eWall);
      b.addBand(RG, y11_0, rSkyIn, y11_0, segs, s0, s1, false, 0, 1, eWall);
      b.addBand(rSkyIn, y11_0, rSkyIn, y11_1, segs, s0, s1, false, 0, 1, eWall);
      b.addBand(rSkyIn, y11_1, RG, y11_1, segs, s0, s1, false, 0, 1, eWall);
      b.addBand(RG, y11_1, RG, yTier2, segs, s0, s1, false, 0, 1, eWall);
      // Cap sky street 11 end walls cleanly where it meets a cutout mouth
      b.addQuad(ptAt(RG, y11_0, s0), ptAt(rSkyIn, y11_0, s0), ptAt(rSkyIn, y11_1, s0), ptAt(RG, y11_1, s0), 0, 0, 1, 1, null, eWall);
      b.addQuad(ptAt(rSkyIn, y11_0, s1), ptAt(RG, y11_0, s1), ptAt(RG, y11_1, s1), ptAt(rSkyIn, y11_1, s1), 0, 0, 1, 1, null, eWall);
    }

    // Tier 2 band (yTier2 .. yCutCeil, floors 15..30, with recessed sky street 21)
    for (const [s0, s1] of subtractSpans(0, PI2, gapsT2)) {
      const segs = segsFor(s0, s1);
      b.addBand(RG, yTier2, RG, y21_0, segs, s0, s1, false, 0, 1, eWall);
      b.addBand(RG, y21_0, rSkyIn, y21_0, segs, s0, s1, false, 0, 1, eWall);
      b.addBand(rSkyIn, y21_0, rSkyIn, y21_1, segs, s0, s1, false, 0, 1, eWall);
      b.addBand(rSkyIn, y21_1, RG, y21_1, segs, s0, s1, false, 0, 1, eWall);
      b.addBand(RG, y21_1, RG, yCutCeil, segs, s0, s1, false, 0, 1, eWall);
      // Cap sky street 21 end walls cleanly where it meets a cutout mouth
      b.addQuad(ptAt(RG, y21_0, s0), ptAt(rSkyIn, y21_0, s0), ptAt(rSkyIn, y21_1, s0), ptAt(RG, y21_1, s0), 0, 0, 1, 1, null, eWall);
      b.addQuad(ptAt(rSkyIn, y21_0, s1), ptAt(RG, y21_0, s1), ptAt(RG, y21_1, s1), ptAt(rSkyIn, y21_1, s1), 0, 0, 1, 1, null, eWall);
    }

    // Above cutout ceiling (yCutCeil .. yTop, including continuous sky street 31): unbroken full ring
    const profTop = [[RG, yCutCeil]];
    const y31_0 = yProm + 31 * FLOOR_H, y31_1 = y31_0 + FLOOR_H;
    if (y31_1 < yTop - 2) {
      profTop.push([RG, y31_0], [rSkyIn, y31_0], [rSkyIn, y31_1], [RG, y31_1]);
    }
    profTop.push([RG, yTop]);
    for (let p = 0; p < profTop.length - 1; p++) {
      b.addBand(profTop[p][0], profTop[p][1], profTop[p + 1][0], profTop[p + 1][1], 320, 0, PI2, false, 0, 1, eWall);
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }

  // Mid/Near bottom 3 floors: 20 m recessed plazas at lift fins + solid shop wall between them, minus any cutout mouths
  {
    const b = makeBuilder(true);
    const eWall = [0, 0, 0, 0];
    const y0 = yProm, y1 = yProm + PLAZA_H;
    const rIn = RG - 20.0;
    const pHalfA = 80.0 / RG; // ±80 m either side of each fin
    const gapsT0 = RIM_CUTOUTS.map((c) => [c.tiers[0].a0, c.tiers[0].a1]);
    const finHitsCut = (aFin) => {
      for (const [g0, g1] of gapsT0) {
        for (const sh of [-PI2, 0, PI2]) {
          if (aFin + pHalfA > g0 + sh && aFin - pHalfA < g1 + sh) return true;
        }
      }
      return false;
    };
    for (let i = 0; i < N_FINS; i++) {
      const aFin = i * FIN_STEP;
      const aNext = (i + 1) * FIN_STEP;
      const hitHere = finHitsCut(aFin);
      const hitNext = finHitsCut(aNext);
      if (!hitHere) {
        const a0 = aFin - pHalfA, a1 = aFin + pHalfA;
        b.addBand(rIn, y0, rIn, y1, 6, a0, a1, false, 0, 1, eWall);
        b.addBand(RG, y0, rIn, y0, 6, a0, a1, false, 0, 1, eWall);
        b.addBand(rIn, y1, RG, y1, 6, a0, a1, false, 0, 1, eWall);
        b.addQuad(ptAt(RG, y0, a0), ptAt(rIn, y0, a0), ptAt(rIn, y1, a0), ptAt(RG, y1, a0), 0, 0, 1, 1, null, eWall);
        b.addQuad(ptAt(rIn, y0, a1), ptAt(RG, y0, a1), ptAt(RG, y1, a1), ptAt(rIn, y1, a1), 0, 0, 1, 1, null, eWall);
      }
      const segStart = hitHere ? aFin : (aFin + pHalfA);
      const segEnd = hitNext ? aNext : (aNext - pHalfA);
      for (const [s0, s1] of subtractSpans(segStart, segEnd, gapsT0)) {
        const segs = Math.max(4, Math.round(((s1 - s0) / FIN_STEP) * 14));
        b.addBand(RG, y0, RG, y1, segs, s0, s1, false, 0, 1, eWall);
      }
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }

  // ---------- Hero Mall Canyon: Inner Apartment Walls, Floor, Ceiling, Stepped Galleries, Bridges & Tram Station ----------
  {
    const makeExtraGeo = () => {
      const pos = [], norm = [], uv = [], extra = [], idx = [];
      const pushV = (p, n, u, v, e) => {
        const id = pos.length / 3;
        pos.push(p[0], p[1], p[2]);
        norm.push(n[0], n[1], n[2]);
        uv.push(u, v);
        extra.push(e[0], e[1], e[2], e[3]);
        return id;
      };
      // Oriented quad: if wantN is given, flips winding automatically if computed normal opposes wantN
      const addQuadV = (p0, p1, p2, p3, e0, e1, e2, e3, wantN = null) => {
        const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
        const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        if (wantN && (nx * wantN[0] + ny * wantN[1] + nz * wantN[2]) < 0) {
          nx = -nx; ny = -ny; nz = -nz;
          const i0 = pushV(p0, [nx, ny, nz], 0, 0, e0);
          const i1 = pushV(p3, [nx, ny, nz], 0, 1, e3);
          const i2 = pushV(p2, [nx, ny, nz], 1, 1, e2);
          const i3 = pushV(p1, [nx, ny, nz], 1, 0, e1);
          idx.push(i0, i1, i2, i0, i2, i3);
          return;
        }
        const n = [nx, ny, nz];
        const i0 = pushV(p0, n, 0, 0, e0);
        const i1 = pushV(p1, n, 1, 0, e1);
        const i2 = pushV(p2, n, 1, 1, e2);
        const i3 = pushV(p3, n, 0, 1, e3);
        idx.push(i0, i1, i2, i0, i2, i3);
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
      return { addQuadV, finish };
    };

    const makeVCBuilder = () => {
      const pos = [], norm = [], col = [], idx = [];
      const pushV = (p, n, r, g, b) => {
        const id = pos.length / 3;
        pos.push(p[0], p[1], p[2]);
        norm.push(n[0], n[1], n[2]);
        col.push(r, g, b);
        return id;
      };
      const addQuad = (p0, p1, p2, p3, r, g, b, wantN = null) => {
        const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
        const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        if (wantN && (nx * wantN[0] + ny * wantN[1] + nz * wantN[2]) < 0) {
          nx = -nx; ny = -ny; nz = -nz;
          const n = [nx, ny, nz];
          const i0 = pushV(p0, n, r, g, b), i1 = pushV(p3, n, r, g, b), i2 = pushV(p2, n, r, g, b), i3 = pushV(p1, n, r, g, b);
          idx.push(i0, i1, i2, i0, i2, i3);
          return;
        }
        const n = [nx, ny, nz];
        const i0 = pushV(p0, n, r, g, b), i1 = pushV(p1, n, r, g, b), i2 = pushV(p2, n, r, g, b), i3 = pushV(p3, n, r, g, b);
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
      // Beam between two 3D points a and b with width w (horizontal) and height h (vertical)
      const addBeam = (ax, ay, az, bx, by, bz, w, h, r, g, b) => {
        const dx = bx - ax, dy = by - ay, dz = bz - az;
        const lenXZ = Math.hypot(dx, dz) || 1;
        const rotY = Math.atan2(-dz, dx);
        const len = Math.hypot(lenXZ, dy);
        if (Math.abs(dy) < 0.05) {
          addBox((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5, len, h, w, rotY, r, g, b);
        } else {
          // Sloped beam / stair stringer built from 4 side quads
          const px = (-dz / lenXZ) * (w * 0.5), pz = (dx / lenXZ) * (w * 0.5);
          const hh = h * 0.5;
          const a0 = [ax - px, ay - hh, az - pz], a1 = [ax + px, ay - hh, az + pz];
          const a2 = [ax + px, ay + hh, az + pz], a3 = [ax - px, ay + hh, az - pz];
          const b0 = [bx - px, by - hh, bz - pz], b1 = [bx + px, by - hh, bz + pz];
          const b2 = [bx + px, by + hh, bz + pz], b3 = [bx - px, by + hh, bz - pz];
          addQuad(a3, a2, b2, b3, r, g, b, [0, 1, 0]);
          addQuad(a0, b0, b1, a1, r, g, b, [0, -1, 0]);
          addQuad(a1, b1, b2, a2, r, g, b, [px, 0, pz]);
          addQuad(b0, a0, a3, b3, r, g, b, [-px, 0, -pz]);
        }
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
            const i0 = pushV(cTop, [0, 1, 0], cr, cg, cb), i1 = pushV(p3, [0, 1, 0], cr, cg, cb), i2 = pushV(p2, [0, 1, 0], cr, cg, cb);
            idx.push(i0, i1, i2);
          }
          if (capBot) {
            const i0 = pushV(cBot, [0, -1, 0], cr, cg, cb), i1 = pushV(p1, [0, -1, 0], cr, cg, cb), i2 = pushV(p0, [0, -1, 0], cr, cg, cb);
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
      return { addQuad, addBox, addBeam, addPrism, finish };
    };

    const gWallFloor = makeExtraGeo();
    const gCeil = makeExtraGeo();
    const bArch = makeVCBuilder();  // galleries, bridges, terraces, ribs, station frames, benches, pavilions, furniture
    const bGlow = makeVCBuilder();  // calm emissive mall shopfronts, station arches, lanterns, bridge coves, table lamps
    const bGlass = makeBuilder();   // translucent railings, curved shade petals, pavilion roofs, escalator glass
    const bSigns = makeBuilder();   // futuristic-editorial backlit shop signs & wayfinding totems (UV-mapped 4x4 atlas)
    const bWater = makeBuilder(true); // animated shimmering water canal + mid-canyon circular reflecting basin
    const bEsc = makeBuilder();     // animated gliding escalator tread ribbons linking mall floors 0->3
    const treeTransforms = [];
    const lampPositions = [];
    const tramSpecs = [];
    const canyonWalkSpecs = [];
    const vineSpecs = [];           // cascading Singapore-garden vine curtains along gallery rails & bridges
    const seatedSpecs = [];         // seated diners at outdoor cafe terraces
    const droneSpecs = [];          // slow-drifting Year-2200 autonomous micro-drones along upper gallery eaves

    // Helper: add a UV-mapped sign quad (cell 0..15 in 4x4 atlas) oriented toward wantN
    const addSignQuad = (p0, p1, p2, p3, cellIdx, wantN) => {
      const col = cellIdx % 4, row = Math.floor(cellIdx / 4);
      const u0 = col * 0.25 + 0.004, u1 = (col + 1) * 0.25 - 0.004;
      const v1 = 1.0 - row * 0.25 - 0.008, v0 = 1.0 - (row + 1) * 0.25 + 0.008;
      // Ensure p0->p1 runs left-to-right when viewed from wantN
      const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
      const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (wantN && (nx * wantN[0] + ny * wantN[1] + nz * wantN[2]) < 0) {
        bSigns.addQuad(p1, p0, p3, p2, u0, v0, u1, v1, wantN);
      } else {
        bSigns.addQuad(p0, p1, p2, p3, u0, v0, u1, v1, wantN);
      }
    };

    for (let cIdx = 0; cIdx < RIM_CUTOUTS.length; cIdx++) {
      const cut = RIM_CUTOUTS[cIdx];
      const t0 = cut.tiers[0], t1 = cut.tiers[1], t2 = cut.tiers[2];
      const fOff = cut.facetOff;
      const secCol = secColors[Math.floor((cut.aCenter / PI2) * N_FINS) % N_FINS];

      // Center point helper at depth s along canyon spine (used to guarantee inward normals on every wall!)
      const centerAt = (s) => cut.toXZ(s, cut.tCenterAt(s));
      const inwardN = (p0, p1, refX, refZ) => {
        const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
        let nx = -dz, nz = dx;
        const l = Math.hypot(nx, nz) || 1;
        nx /= l; nz /= l;
        const mx = (p0[0] + p1[0]) * 0.5, mz = (p0[1] + p1[1]) * 0.5;
        if (nx * (refX - mx) + nz * (refZ - mz) < 0) { nx = -nx; nz = -nz; }
        return [nx, 0, nz];
      };
      const [midCX, midCZ] = centerAt(cut.depth * 0.5);

      // 1) INNER APARTMENT WALLS (Tier 1 fl 5..14 & Tier 2 fl 15..29, using real rimWallMat + cutLayoutTex!)
      const addApartmentTier = (tier, yBotSide, yBotBack, yTopTier) => {
        const ch = tier.chain;
        for (let f = 0; f < ch.length - 1; f++) {
          const isBack = f >= CANYON_SEG_N && f < CANYON_SEG_N + CANYON_BACK_N;
          const yBot = isBack ? yBotBack : yBotSide;
          if (yBot >= yTopTier) continue;
          const a = ch[f], b = ch[f + 1];
          const sGuess = isBack ? cut.depth * 0.65
            : (f < CANYON_SEG_N ? ((f + 0.5) / CANYON_SEG_N) * cut.depth : ((ch.length - 1.5 - f) / CANYON_SEG_N) * cut.depth);
          const [rx, rz] = centerAt(sGuess);
          const wN = inwardN(a, b, rx, rz);
          const eL = [1, fOff + f, cIdx, 0];
          const eR = [1, fOff + f + 1, cIdx, 0];
          gWallFloor.addQuadV(
            [a[0], yBot, a[1]], [b[0], yBot, b[1]], [b[0], yTopTier, b[1]], [a[0], yTopTier, a[1]],
            eL, eR, eR, eL, wN
          );
        }
      };
      addApartmentTier(t1, yTier1, yStationTop, yTier2);
      addApartmentTier(t2, yTier2, yTier2, yCutCeil);

      // 2) GROUND PLAZA FLOOR (Tier 0 left..right) + CEILING (Tier 2 left..right at yCutCeil)
      {
        const M_SUB = 6;
        // Mouth edge strip matching r = RG arc so zero gap with Edgewalk
        for (let i = 0; i < CANYON_SEG_N; i++) {
          const s0 = i / CANYON_SEG_N, s1 = (i + 1) / CANYON_SEG_N;
          // Floor strip across 4 sub-bands (gives clean tSigned = -1..+1 for stone promenade inlays)
          for (let m = 0; m < M_SUB; m++) {
            const u0 = m / M_SUB, u1 = (m + 1) / M_SUB;
            const lerpP = (pA, pB, u) => [pA[0] + (pB[0] - pA[0]) * u, pA[1] + (pB[1] - pA[1]) * u];
            // Snap i===0 outer edge directly onto circle r = RG!
            const fA0 = i === 0 ? ptAt(RG, yProm, t0.a0 + (t0.a1 - t0.a0) * u0) : [lerpP(t0.left[i], t0.right[i], u0)[0], yProm, lerpP(t0.left[i], t0.right[i], u0)[1]];
            const fA1 = i === 0 ? ptAt(RG, yProm, t0.a0 + (t0.a1 - t0.a0) * u1) : [lerpP(t0.left[i], t0.right[i], u1)[0], yProm, lerpP(t0.left[i], t0.right[i], u1)[1]];
            const qB0 = lerpP(t0.left[i + 1], t0.right[i + 1], u0), qB1 = lerpP(t0.left[i + 1], t0.right[i + 1], u1);
            const fB0 = [qB0[0], yProm, qB0[1]], fB1 = [qB1[0], yProm, qB1[1]];
            gWallFloor.addQuadV(
              fA0, fA1, fB1, fB0,
              [4, 0, s0, u0 * 2 - 1], [4, 0, s0, u1 * 2 - 1],
              [4, 0, s1, u1 * 2 - 1], [4, 0, s1, u0 * 2 - 1],
              [0, 1, 0]
            );

            // Ceiling strip at yCutCeil across Tier 2
            const cA0 = i === 0 ? ptAt(RG, yCutCeil, t2.a0 + (t2.a1 - t2.a0) * u0) : [lerpP(t2.left[i], t2.right[i], u0)[0], yCutCeil, lerpP(t2.left[i], t2.right[i], u0)[1]];
            const cA1 = i === 0 ? ptAt(RG, yCutCeil, t2.a0 + (t2.a1 - t2.a0) * u1) : [lerpP(t2.left[i], t2.right[i], u1)[0], yCutCeil, lerpP(t2.left[i], t2.right[i], u1)[1]];
            const rB0 = lerpP(t2.left[i + 1], t2.right[i + 1], u0), rB1 = lerpP(t2.left[i + 1], t2.right[i + 1], u1);
            const cB0 = [rB0[0], yCutCeil, rB0[1]], cB1 = [rB1[0], yCutCeil, rB1[1]];
            gCeil.addQuadV(
              cA0, cB0, cB1, cA1,
              [3, 0, s0, u0 * 2 - 1], [3, 0, s1, u0 * 2 - 1],
              [3, 0, s1, u1 * 2 - 1], [3, 0, s0, u1 * 2 - 1],
              [0, -1, 0]
            );
          }
        }
      }

      // 3) TERRACED 10-FLOOR MALL GALLERIES (fl 0..9, y = yProm .. yTier1 = 33 m, 1/3 up wall!) + GARDEN LEDGES (fl 10 & fl 20)
      {
        const mallFloors = [
          { y0: yProm,        y1: yProm + 4.2,  inset: 0.0,  galW: 0.0 },
          { y0: yProm + 4.2,  y1: yProm + 7.4,  inset: 1.4,  galW: 2.8 },
          { y0: yProm + 7.4,  y1: yProm + 10.6, inset: 2.8,  galW: 2.8 },
          { y0: yProm + 10.6, y1: yProm + 13.8, inset: 4.2,  galW: 2.8 },
          { y0: yProm + 13.8, y1: yProm + 17.0, inset: 5.6,  galW: 2.8 },
          { y0: yProm + 17.0, y1: yProm + 20.2, inset: 7.0,  galW: 2.8 },
          { y0: yProm + 20.2, y1: yProm + 23.4, inset: 8.4,  galW: 2.8 },
          { y0: yProm + 23.4, y1: yProm + 26.6, inset: 9.8,  galW: 2.8 },
          { y0: yProm + 26.6, y1: yProm + 29.8, inset: 11.2, galW: 2.8 },
          { y0: yProm + 29.8, y1: yTier1,       inset: 12.6, galW: 2.6 },
        ];
        const awningPal = [
          [0.72, 0.42, 0.32], [0.36, 0.52, 0.40], [0.76, 0.62, 0.36],
          [0.36, 0.48, 0.58], [0.64, 0.44, 0.48], [secCol.r * 0.85, secCol.g * 0.85, secCol.b * 0.85],
        ];
        // Build left (-1) and right (+1) stepped mall walls
        for (const side of [-1, 1]) {
          const pts0 = side < 0 ? t0.left : t0.right;
          const pts1 = side < 0 ? t1.left : t1.right;
          const pts2 = side < 0 ? t2.left : t2.right;

          for (let i = 0; i < CANYON_SEG_N; i++) {
            const pA0 = pts0[i], pB0 = pts0[i + 1];
            const pA1 = pts1[i], pB1 = pts1[i + 1];
            const pA2 = pts2[i], pB2 = pts2[i + 1];
            const sMid = ((i + 0.5) / CANYON_SEG_N) * cut.depth;
            const [rx, rz] = centerAt(sMid);
            const wN = inwardN(pA0, pB0, rx, rz); // points INTO canyon
            const segLen = Math.hypot(pB0[0] - pA0[0], pB0[1] - pA0[1]);
            const segAng = Math.atan2(-(pB0[1] - pA0[1]), pB0[0] - pA0[0]);

            // Interpolate wall point at setback fraction k in [0..1] between Tier 0 and Tier 1
            const lerpWall = (k) => [
              [pA0[0] + (pA1[0] - pA0[0]) * k, pA0[1] + (pA1[1] - pA0[1]) * k],
              [pB0[0] + (pB1[0] - pB0[0]) * k, pB0[1] + (pB1[1] - pB0[1]) * k],
            ];

            for (let fl = 0; fl < mallFloors.length; fl++) {
              const mf = mallFloors[fl];
              const kBack = mf.inset / 13.0;
              const [wA, wB] = lerpWall(kBack);
              const mx = (wA[0] + wB[0]) * 0.5, mz = (wA[1] + wB[1]) * 0.5;
              const fh = mf.y1 - mf.y0;

              // Warm stone structural pier + top fascia beam framing each shop bay
              bArch.addQuad([wA[0], mf.y0, wA[1]], [wB[0], mf.y0, wB[1]], [wB[0], mf.y1, wB[1]], [wA[0], mf.y1, wA[1]], 0.72, 0.68, 0.62, wN);
              bArch.addBox(wA[0] + wN[0] * 0.25, mf.y0 + fh * 0.5, wA[1] + wN[2] * 0.25, 0.55, fh, 0.55, segAng, 0.52, 0.49, 0.45);

              // Glowing warm shopfront display pane (offset 0.14 m forward into canyon)
              const hSeed = rimHash01(i + side * 71, fl, 901);
              const shopLit = hSeed > 0.14 ? 1.0 : 0.22;
              const gR = (0.98 - hSeed * 0.08) * shopLit;
              const gG = (0.80 - (hSeed * 3.1 % 1) * 0.10) * shopLit;
              const gB = (0.54 + (hSeed * 7.3 % 1) * 0.16) * shopLit;
              const insetX = 0.08;
              const sA = [wA[0] + (wB[0] - wA[0]) * insetX + wN[0] * 0.14, wA[1] + (wB[1] - wA[1]) * insetX + wN[2] * 0.14];
              const sB = [wA[0] + (wB[0] - wA[0]) * (1 - insetX) + wN[0] * 0.14, wA[1] + (wB[1] - wA[1]) * (1 - insetX) + wN[2] * 0.14];
              bGlow.addQuad([sA[0], mf.y0 + 0.35, sA[1]], [sB[0], mf.y0 + 0.35, sB[1]], [sB[0], mf.y1 - 0.55, sB[1]], [sA[0], mf.y1 - 0.55, sA[1]], gR, gG, gB, wN);

              // Sleek Year-2200 architectural fascia shop sign blades across the 10-floor mall (clean rhythm, not busy)
              const wantSign = (fl <= 2 && ((i + fl) % 2 === 0 || (fl === 0 && hSeed > 0.35)))
                            || (fl >= 3 && fl <= 8 && (fl % 2 === 0) && ((i + fl) % 3 === 0));
              if (wantSign && i >= 1 && i <= CANYON_SEG_N - 2) {
                const signCell = fl <= 1
                  ? (Math.floor(hSeed * 37 + i) % 8)          // Lower floors: eateries & markets (cells 0..7)
                  : (8 + (Math.floor(hSeed * 29 + i + fl) % 7)); // Upper mall floors: botanica, books, studio, sound hall (8..14)
                const yS0 = mf.y1 - 0.56, yS1 = mf.y1 - 0.04;
                const sOff = 0.22;
                const sgA = [wA[0] + (wB[0] - wA[0]) * 0.14 + wN[0] * sOff, wA[1] + (wB[1] - wA[1]) * 0.14 + wN[2] * sOff];
                const sgB = [wA[0] + (wB[0] - wA[0]) * 0.86 + wN[0] * sOff, wA[1] + (wB[1] - wA[1]) * 0.86 + wN[2] * sOff];
                addSignQuad([sgA[0], yS0, sgA[1]], [sgB[0], yS0, sgB[1]], [sgB[0], yS1, sgB[1]], [sgA[0], yS1, sgA[1]], signCell, wN);
              }

              // Sculptural thin architectural canopy blade on Ground Floor & Floor 1 (replaces rustic awnings)
              if (fl <= 1 && hSeed > 0.45) {
                const aw = awningPal[Math.floor(hSeed * 19) % awningPal.length];
                const yAw = mf.y1 - 0.52;
                const dAw = fl === 0 ? 1.55 : 0.95;
                bArch.addQuad(
                  [sA[0], yAw, sA[1]], [sB[0], yAw, sB[1]],
                  [sB[0] + wN[0] * dAw, yAw - 0.14, sB[1] + wN[2] * dAw],
                  [sA[0] + wN[0] * dAw, yAw - 0.14, sA[1] + wN[2] * dAw],
                  aw[0] * 0.9 + 0.08, aw[1] * 0.9 + 0.08, aw[2] * 0.9 + 0.08, [0, 1, 0]
                );
              }

              // Open cantilevered walkway gallery slab, warm timber soffit, glass rail, terracotta planters & cascading vines
              if (fl > 0) {
                const kFront = Math.max(0, (mf.inset - mf.galW) / 13.0);
                const [gA, gB] = lerpWall(kFront);
                // Top walking deck + warm timber soffit + warm limestone front fascia
                bArch.addQuad([wA[0], mf.y0, wA[1]], [wB[0], mf.y0, wB[1]], [gB[0], mf.y0, gB[1]], [gA[0], mf.y0, gA[1]], 0.78, 0.74, 0.67, [0, 1, 0]);
                bArch.addQuad([wA[0], mf.y0 - 0.32, wA[1]], [gA[0], mf.y0 - 0.32, gA[1]], [gB[0], mf.y0 - 0.32, gB[1]], [wB[0], mf.y0 - 0.32, wB[1]], 0.55, 0.40, 0.26, [0, -1, 0]);
                bArch.addQuad([gA[0], mf.y0 - 0.32, gA[1]], [gB[0], mf.y0 - 0.32, gB[1]], [gB[0], mf.y0 + 0.08, gB[1]], [gA[0], mf.y0 + 0.08, gA[1]], 0.72, 0.68, 0.61, wN);
                // Calm warm recessed linear glow strip tucked along gallery edge
                bGlow.addQuad(
                  [gA[0] + wN[0] * 0.05, mf.y0 - 0.24, gA[1] + wN[2] * 0.05],
                  [gB[0] + wN[0] * 0.05, mf.y0 - 0.24, gB[1] + wN[2] * 0.05],
                  [gB[0] + wN[0] * 0.05, mf.y0 - 0.08, gB[1] + wN[2] * 0.05],
                  [gA[0] + wN[0] * 0.05, mf.y0 - 0.08, gA[1] + wN[2] * 0.05],
                  0.92, 0.74, 0.44, wN
                );
                // Slim dark bronze handrail + glass balustrade
                bArch.addBeam(gA[0], mf.y0 + 1.08, gA[1], gB[0], mf.y0 + 1.08, gB[1], 0.09, 0.08, 0.25, 0.27, 0.30);
                bGlass.addQuad([gA[0], mf.y0 + 0.08, gA[1]], [gB[0], mf.y0 + 0.08, gB[1]], [gB[0], mf.y0 + 1.04, gB[1]], [gA[0], mf.y0 + 1.04, gA[1]], 0, 0, 1, 1, wN);

                // Singapore-garden overflowing terracotta planter box + gently swaying cascading vines along gallery edges
                if (i >= 1 && i <= CANYON_SEG_N - 2 && ((i + fl * 2) % 3 === 0)) {
                  const gxM = (gA[0] + gB[0]) * 0.5 + wN[0] * 0.28;
                  const gzM = (gA[1] + gB[1]) * 0.5 + wN[2] * 0.28;
                  bArch.addBox(gxM, mf.y0 + 0.24, gzM, segLen * 0.55, 0.34, 0.42, segAng, 0.68, 0.41, 0.29); // terracotta trough
                  vineSpecs.push({
                    x: gxM + wN[0] * 0.14, y: mf.y0 + 0.34, z: gzM + wN[2] * 0.14,
                    rotY: segAng, len: 1.2 + rimHash01(i, fl + side * 13, 941) * 1.55,
                    wid: segLen * 0.48, seed: rimHash01(i, fl, 947),
                  });
                }
              }
            }

            // Floor 5 (yTier1) Mall Roof Garden Terrace: spans Tier 0 -> Tier 1 (10 m wide!) + planted greenery + parapet
            bArch.addQuad([pA0[0], yTier1, pA0[1]], [pB0[0], yTier1, pB0[1]], [pB1[0], yTier1, pB1[1]], [pA1[0], yTier1, pA1[1]], 0.72, 0.69, 0.63, [0, 1, 0]);
            bArch.addQuad([pA0[0], yTier1 - 0.45, pA0[1]], [pB0[0], yTier1 - 0.45, pB0[1]], [pB0[0], yTier1 + 0.75, pB0[1]], [pA0[0], yTier1 + 0.75, pA0[1]], 0.78, 0.75, 0.69, wN);
            // Raised lush green garden bed along the outer 4 m of the floor-5 terrace
            const [g5A, g5B] = lerpWall(0.45);
            bArch.addQuad([pA0[0], yTier1 + 0.55, pA0[1]], [pB0[0], yTier1 + 0.55, pB0[1]], [g5B[0], yTier1 + 0.55, g5B[1]], [g5A[0], yTier1 + 0.55, g5A[1]], 0.24, 0.46, 0.21, [0, 1, 0]);
            if (i % 2 === 0 && i > 0 && i < CANYON_SEG_N - 1) {
              const tPosX = (pA0[0] + pB0[0] + g5A[0] + g5B[0]) * 0.25;
              const tPosZ = (pA0[1] + pB0[1] + g5A[1] + g5B[1]) * 0.25;
              treeTransforms.push([tPosX, yTier1 + 0.45, tPosZ, 0.58 + rimHash01(i, side, 811) * 0.24, rimHash01(i, side, 817) * PI2, rimHash01(i, side, 821), 0.72]);
            }

            // Floor 15 (yTier2) Mid Hanging Garden Terrace: spans Tier 1 -> Tier 2 (9 m wide!) + planted greenery + parapet
            bArch.addQuad([pA1[0], yTier2, pA1[1]], [pB1[0], yTier2, pB1[1]], [pB2[0], yTier2, pB2[1]], [pA2[0], yTier2, pA2[1]], 0.70, 0.67, 0.62, [0, 1, 0]);
            bArch.addQuad([pA1[0], yTier2 - 0.45, pA1[1]], [pB1[0], yTier2 - 0.45, pB1[1]], [pB1[0], yTier2 + 0.70, pB1[1]], [pA1[0], yTier2 + 0.70, pA1[1]], 0.76, 0.73, 0.68, wN);
            const mid15A = [pA1[0] + (pA2[0] - pA1[0]) * 0.45, pA1[1] + (pA2[1] - pA1[1]) * 0.45];
            const mid15B = [pB1[0] + (pB2[0] - pB1[0]) * 0.45, pB1[1] + (pB2[1] - pB1[1]) * 0.45];
            bArch.addQuad([pA1[0], yTier2 + 0.52, pA1[1]], [pB1[0], yTier2 + 0.52, pB1[1]], [mid15B[0], yTier2 + 0.52, mid15B[1]], [mid15A[0], yTier2 + 0.52, mid15A[1]], 0.22, 0.44, 0.19, [0, 1, 0]);
            if (i % 3 === 1 && i < CANYON_SEG_N - 1) {
              const tPosX = (pA1[0] + pB1[0] + mid15A[0] + mid15B[0]) * 0.25;
              const tPosZ = (pA1[1] + pB1[1] + mid15A[1] + mid15B[1]) * 0.25;
              treeTransforms.push([tPosX, yTier2 + 0.42, tPosZ, 0.52 + rimHash01(i, side, 827) * 0.22, rimHash01(i, side, 829) * PI2, rimHash01(i, side, 839), 0.70]);
            }
          }
          // Cap mouth end-wall wedges between Tier 0 -> Tier 1 and Tier 1 -> Tier 2 so the stepped outer rim jaw is 100% solid
          const j0 = pts0[0], j1 = pts1[0], j2 = pts2[0];
          bArch.addQuad([j0[0], yProm, j0[1]], [j1[0], yProm, j1[1]], [j1[0], yTier1, j1[1]], [j0[0], yTier1, j0[1]], 0.78, 0.74, 0.68, [cut.ux, 0, cut.uz]);
          bArch.addQuad([j1[0], yTier1, j1[1]], [j2[0], yTier1, j2[1]], [j2[0], yTier2, j2[1]], [j1[0], yTier2, j1[1]], 0.76, 0.73, 0.67, [cut.ux, 0, cut.uz]);
        }

        // Cap the back wall horizontal step ledges at yTier2 (between t1.back and t2.back)
        for (let k = 0; k < CANYON_BACK_N; k++) {
          const a1 = t1.back[k], b1 = t1.back[k + 1];
          const a2 = t2.back[k], b2 = t2.back[k + 1];
          bArch.addQuad([a1[0], yTier2, a1[1]], [b1[0], yTier2, b1[1]], [b2[0], yTier2, b2[1]], [a2[0], yTier2, a2[1]], 0.70, 0.67, 0.62, [0, 1, 0]);
        }
      }

      // 4) TWO SWEEPING CURVED SKY-STREET BRIDGES ACROSS THE WIDE MOUTH (Floors 11 & 21)
      {
        const buildMouthBridge = (fl, tier, bowOut) => {
          const yDeck = yProm + fl * FLOOR_H;
          const SEGS = 28;
          const a0 = tier.a0 - 2.0 / RG, a1 = tier.a1 + 2.0 / RG;
          const span = a1 - a0;
          const wBr = 4.6;
          for (let s = 0; s < SEGS; s++) {
            const f0 = s / SEGS, f1 = (s + 1) / SEGS;
            const fm = (f0 + f1) * 0.5;
            const bow0 = Math.sin(f0 * PI) * bowOut, bow1 = Math.sin(f1 * PI) * bowOut, bowM = Math.sin(fm * PI) * bowOut;
            // Subtle arch rise (+2.4 m at center) for graceful bridge silhouette
            const arch0 = Math.sin(f0 * PI) * 2.4, arch1 = Math.sin(f1 * PI) * 2.4, archM = Math.sin(fm * PI) * 2.4;
            const r0 = RG - 1.5 + bow0, r1 = RG - 1.5 + bow1;
            const ang0 = a0 + span * f0, ang1 = a0 + span * f1;
            const p0 = ptAt(r0, yDeck + arch0, ang0), p1 = ptAt(r1, yDeck + arch1, ang1);
            const p0In = ptAt(r0 - wBr * 0.5, yDeck + arch0, ang0), p1In = ptAt(r1 - wBr * 0.5, yDeck + arch1, ang1);
            const p0Out = ptAt(r0 + wBr * 0.5, yDeck + arch0, ang0), p1Out = ptAt(r1 + wBr * 0.5, yDeck + arch1, ang1);

            // Deck top + warm timber soffit + dark steel side fascia beams
            bArch.addQuad(p0In, p1In, p1Out, p0Out, 0.77, 0.74, 0.69, [0, 1, 0]);
            bArch.addQuad([p0In[0], p0In[1] - 0.65, p0In[2]], [p0Out[0], p0Out[1] - 0.65, p0Out[2]], [p1Out[0], p1Out[1] - 0.65, p1Out[2]], [p1In[0], p1In[1] - 0.65, p1In[2]], 0.52, 0.38, 0.25, [0, -1, 0]);
            bArch.addBeam(p0Out[0], p0Out[1] - 0.25, p0Out[2], p1Out[0], p1Out[1] - 0.25, p1Out[2], 0.34, 0.78, 0.30, 0.33, 0.36);
            bArch.addBeam(p0In[0], p0In[1] - 0.25, p0In[2], p1In[0], p1In[1] - 0.25, p1In[2], 0.34, 0.78, 0.30, 0.33, 0.36);

            // Graceful underside arch chord dipping -5.5 m at the abutments and meeting deck at center
            const dip0 = (1.0 - Math.sin(f0 * PI)) * 6.5, dip1 = (1.0 - Math.sin(f1 * PI)) * 6.5;
            bArch.addBeam(p0Out[0], p0Out[1] - 0.7 - dip0, p0Out[2], p1Out[0], p1Out[1] - 0.7 - dip1, p1Out[2], 0.42, 0.55, 0.26, 0.29, 0.33);
            bArch.addBeam(p0In[0], p0In[1] - 0.7 - dip0, p0In[2], p1In[0], p1In[1] - 0.7 - dip1, p1In[2], 0.42, 0.55, 0.26, 0.29, 0.33);

            // Slim handrails + glass balustrades
            bArch.addBeam(p0Out[0], p0Out[1] + 1.15, p0Out[2], p1Out[0], p1Out[1] + 1.15, p1Out[2], 0.09, 0.08, 0.25, 0.27, 0.30);
            bArch.addBeam(p0In[0], p0In[1] + 1.15, p0In[2], p1In[0], p1In[1] + 1.15, p1In[2], 0.09, 0.08, 0.25, 0.27, 0.30);
            bGlass.addQuad(p0Out, p1Out, [p1Out[0], p1Out[1] + 1.12, p1Out[2]], [p0Out[0], p0Out[1] + 1.12, p0Out[2]]);
            bGlass.addQuad(p1In, p0In, [p0In[0], p0In[1] + 1.12, p0In[2]], [p1In[0], p1In[1] + 1.12, p1In[2]]);

            // Subtle calm warm cove accent line underneath outer edge
            bGlow.addQuad(
              [p0Out[0], p0Out[1] - 0.58, p0Out[2]], [p1Out[0], p1Out[1] - 0.58, p1Out[2]],
              [p1Out[0], p1Out[1] - 0.38, p1Out[2]], [p0Out[0], p0Out[1] - 0.38, p0Out[2]],
              0.92, 0.75, 0.45
            );

            // Occasional small planter + tree along the sweeping bridge
            if (s > 3 && s < SEGS - 3 && s % 5 === 0) {
              const pm = ptAt(RG - 1.5 + bowM, yDeck + archM, a0 + span * fm);
              bArch.addPrism(pm[0], pm[1], pm[1] + 0.55, pm[2], 1.15, 1.05, 8, 0.65, 0.62, 0.57, true, false);
              treeTransforms.push([pm[0], pm[1] + 0.50, pm[2], 0.46, fm * 9.0, 0.5]);
            }
          }
        };
        buildMouthBridge(11, t1, 8.5);
        buildMouthBridge(21, t2, 10.5);
      }

      // 5) THREE GRACEFUL ARCHED INTERIOR MALL FOOTBRIDGES (soaring across the 10-floor vertical mall at fl 4, 6, 8!)
      {
        const mallBridges = [
          { sL: 84, sR: 76, fl: 4 },
          { sL: 124, sR: 134, fl: 6 },
          { sL: 168, sR: 160, fl: 8 },
        ];
        const yOfFl = (fl) => yProm + (fl === 0 ? 0 : 4.2 + (fl - 1) * 3.2);
        const insetOfFl = (fl) => Math.max(0, fl * 1.4 - 2.2);
        for (const br of mallBridges) {
          const yBase = yOfFl(br.fl);
          const off = insetOfFl(br.fl);
          const pL = cut.toXZ(br.sL, cut.tCenterAt(br.sL) - (cut.halfW0(br.sL) + off));
          const pR = cut.toXZ(br.sR, cut.tCenterAt(br.sR) + (cut.halfW0(br.sR) + off));
          const dx = pR[0] - pL[0], dz = pR[1] - pL[1];
          const len = Math.hypot(dx, dz) || 1;
          const px = (-dz / len) * 1.9, pz = (dx / len) * 1.9;
          const BSEGS = 12;
          for (let k = 0; k < BSEGS; k++) {
            const f0 = k / BSEGS, f1 = (k + 1) / BSEGS;
            const a0 = [pL[0] + dx * f0, pL[1] + dz * f0], a1 = [pL[0] + dx * f1, pL[1] + dz * f1];
            const y0 = yBase + Math.sin(f0 * PI) * 2.2, y1 = yBase + Math.sin(f1 * PI) * 2.2;
            bArch.addQuad([a0[0] - px, y0, a0[1] - pz], [a1[0] - px, y1, a1[1] - pz], [a1[0] + px, y1, a1[1] + pz], [a0[0] + px, y0, a0[1] + pz], 0.77, 0.73, 0.67, [0, 1, 0]);
            bArch.addQuad([a0[0] - px, y0 - 0.34, a0[1] - pz], [a0[0] + px, y0 - 0.34, a0[1] + pz], [a1[0] + px, y1 - 0.34, a1[1] + pz], [a1[0] - px, y1 - 0.34, a1[1] - pz], 0.50, 0.36, 0.23, [0, -1, 0]);
            for (const sg of [-1, 1]) {
              const ox = px * sg, oz = pz * sg;
              bArch.addBeam(a0[0] + ox, y0 - 0.14, a0[1] + oz, a1[0] + ox, y1 - 0.14, a1[1] + oz, 0.20, 0.38, 0.29, 0.31, 0.35);
              bArch.addBeam(a0[0] + ox, y0 + 1.05, a0[1] + oz, a1[0] + ox, y1 + 1.05, a1[1] + oz, 0.08, 0.07, 0.24, 0.26, 0.29);
              bGlass.addQuad([a0[0] + ox, y0 + 0.05, a0[1] + oz], [a1[0] + ox, y1 + 0.05, a1[1] + oz], [a1[0] + ox, y1 + 1.02, a1[1] + oz], [a0[0] + ox, y0 + 1.02, a0[1] + oz]);
              bGlow.addQuad([a0[0] + ox, y0 - 0.30, a0[1] + oz], [a1[0] + ox, y1 - 0.30, a1[1] + oz], [a1[0] + ox, y1 - 0.18, a1[1] + oz], [a0[0] + ox, y0 - 0.18, a0[1] + oz], 0.90, 0.72, 0.42);
              // Cascading Singapore-garden greenery trailing gracefully off the arched footbridges
              if (k >= 2 && k <= BSEGS - 3 && k % 3 === 0) {
                const vx = (a0[0] + a1[0]) * 0.5 + ox * 1.06, vz = (a0[1] + a1[1]) * 0.5 + oz * 1.06;
                const vy = (y0 + y1) * 0.5 + 0.1;
                vineSpecs.push({
                  x: vx, y: vy, z: vz, rotY: Math.atan2(-dz, dx),
                  len: 1.4 + rimHash01(k, br.fl + sg * 7, 967) * 1.3, wid: 2.8, seed: rimHash01(k, br.sL, 971),
                });
              }
            }
          }
        }
      }

      // 6) SCULPTED CEILING CROSS-RIBS + MOUTH BROW CORNICE BEAM (frames the V-funnel sharply from outside & inside)
      {
        const BROW_N = 16;
        for (let k = 0; k < BROW_N; k++) {
          const ang0 = t2.a0 + (t2.a1 - t2.a0) * (k / BROW_N);
          const ang1 = t2.a0 + (t2.a1 - t2.a0) * ((k + 1) / BROW_N);
          const bp0 = ptAt(RG + 0.4, yCutCeil - 1.1, ang0);
          const bp1 = ptAt(RG + 0.4, yCutCeil - 1.1, ang1);
          bArch.addBeam(bp0[0], bp0[1], bp0[2], bp1[0], bp1[1], bp1[2], 2.4, 2.2, 0.30, 0.33, 0.37);
        }
        const ribIndices = [5, 10, 15, 20, 25, 30];
        for (const ri of ribIndices) {
          const pL = t2.left[ri], pR = t2.right[ri];
          const SEGS = 10;
          for (let k = 0; k < SEGS; k++) {
            const f0 = k / SEGS, f1 = (k + 1) / SEGS;
            const x0 = pL[0] + (pR[0] - pL[0]) * f0, z0 = pL[1] + (pR[1] - pL[1]) * f0;
            const x1 = pL[0] + (pR[0] - pL[0]) * f1, z1 = pL[1] + (pR[1] - pL[1]) * f1;
            // Rib deepens slightly at the walls (-5.5 m) and rises to -2.2 m at center arch
            const d0 = 2.2 + 3.8 * Math.pow(f0 * 2 - 1, 2);
            const d1 = 2.2 + 3.8 * Math.pow(f1 * 2 - 1, 2);
            bArch.addBeam(x0, yCutCeil - d0 * 0.5, z0, x1, yCutCeil - d1 * 0.5, z1, 2.2, (d0 + d1) * 0.5, 0.42, 0.44, 0.47);
          }
        }
      }

      // 7) ARCHED RIM TRAM STATION AT THE BACK (s = 204..225 m, y = yProm .. yStationTop) + LIVE ANIMATED TRAMS!
      {
        const sFront = 205.0, sBack = cut.depth - 0.4, sTrack = 212.5;
        const tcSt = cut.tCenterAt(sBack);
        const hwSt = cut.halfW0(sBack); // ~35 m (70 m wide station!)
        const yPlat = yProm + 6.6;
        const rotSt = Math.atan2(-cut.tz, cut.tx); // +X along +tangent, +Z along -radial

        // Elevated glazed station platform deck (s = 204..224.6 m, y = yPlat)
        const pFL = cut.toXZ(sFront, tcSt - hwSt), pFR = cut.toXZ(sFront, tcSt + hwSt);
        const pBL = cut.toXZ(sBack, tcSt - hwSt), pBR = cut.toXZ(sBack, tcSt + hwSt);
        bArch.addQuad([pFL[0], yPlat, pFL[1]], [pFR[0], yPlat, pFR[1]], [pBR[0], yPlat, pBR[1]], [pBL[0], yPlat, pBL[1]], 0.72, 0.70, 0.66, [0, 1, 0]);
        bArch.addQuad([pFL[0], yPlat - 0.85, pFL[1]], [pBL[0], yPlat - 0.85, pBL[1]], [pBR[0], yPlat - 0.85, pBR[1]], [pFR[0], yPlat - 0.85, pFR[1]], 0.36, 0.38, 0.42, [0, -1, 0]);
        bArch.addQuad([pFL[0], yPlat - 0.85, pFL[1]], [pFR[0], yPlat - 0.85, pFR[1]], [pFR[0], yPlat + 0.15, pFR[1]], [pFL[0], yPlat + 0.15, pFL[1]], 0.30, 0.33, 0.38, [cut.ux, 0, cut.uz]);
        // Platform safety glass rail along front edge (leaving 2 grand stair openings at t = ±14 m)
        bGlass.addQuad([pFL[0], yPlat + 0.15, pFL[1]], [pFR[0], yPlat + 0.15, pFR[1]], [pFR[0], yPlat + 1.25, pFR[1]], [pFL[0], yPlat + 1.25, pFL[1]]);

        // Warm glowing amber station fascia strip ("CENTRAL MALLS · METRO RING") across platform front
        bGlow.addQuad(
          [pFL[0] + cut.ux * 0.12, yPlat - 0.55, pFL[1] + cut.uz * 0.12],
          [pFR[0] + cut.ux * 0.12, yPlat - 0.55, pFR[1] + cut.uz * 0.12],
          [pFR[0] + cut.ux * 0.12, yPlat - 0.18, pFR[1] + cut.uz * 0.12],
          [pFL[0] + cut.ux * 0.12, yPlat - 0.18, pFL[1] + cut.uz * 0.12],
          0.95, 0.76, 0.42, [cut.ux, 0, cut.uz]
        );

        // Two grand open concourse stairways climbing from canyon floor (s = 192 m, yProm) up to platform (s = 205 m, yPlat)
        for (const tStair of [-15.0, 15.0]) {
          const STEPS = 14;
          for (let st = 0; st < STEPS; st++) {
            const f = st / STEPS;
            const sStep = 192.0 + f * (sFront - 192.0);
            const yStep = yProm + (f + 0.5 / STEPS) * (yPlat - yProm);
            const [sx, sz] = cut.toXZ(sStep, tcSt + tStair);
            bArch.addBox(sx, yStep * 0.5 + yProm * 0.5, sz, 1.15, yStep - yProm + 0.15, 6.2, cut.aCenter, 0.74, 0.71, 0.66);
          }
        }

        // Ground-floor station colonnade piers & warm concourse ticket hall behind stairs
        for (let k = -3; k <= 3; k++) {
          const [px, pz] = cut.toXZ(sFront + 0.6, tcSt + k * 10.5);
          bArch.addBox(px, yProm + 3.3, pz, 1.2, 6.6, 1.2, cut.aCenter, 0.34, 0.36, 0.40);
        }
        const [hlA, hlB] = [cut.toXZ(sBack - 2.0, tcSt - hwSt + 4), cut.toXZ(sBack - 2.0, tcSt + hwSt - 4)];
        bGlow.addQuad([hlA[0], yProm + 0.4, hlA[1]], [hlB[0], yProm + 0.4, hlB[1]], [hlB[0], yPlat - 0.6, hlB[1]], [hlA[0], yPlat - 0.6, hlA[1]], 0.88, 0.72, 0.48, [cut.ux, 0, cut.uz]);

        // 3 Grand Illuminated Arched Station Bays rising from platform (yPlat) to yStationTop (20 m tall arches!)
        const bayW = (hwSt * 2 - 8.0) / 3.0; // ~20.6 m per grand arch bay
        const archH = yStationTop - yPlat - 1.2;
        const archTopY = yStationTop - 0.8;
        for (let b = 0; b < 3; b++) {
          const tBayC = tcSt - (hwSt - 4.0) + (b + 0.5) * bayW;
          const halfBay = bayW * 0.46;
          // Faceted arch ribs + warm illuminated glass arch wall behind tracks (at s = sBack - 0.6)
          const ASEGS = 10;
          const ySpring = yPlat + archH * 0.52;
          const rArchY = archTopY - ySpring;
          for (let k = 0; k < ASEGS; k++) {
            const a0 = PI * (1 - k / ASEGS), a1 = PI * (1 - (k + 1) / ASEGS);
            const t0A = tBayC + Math.cos(a0) * halfBay, y0A = ySpring + Math.sin(a0) * rArchY;
            const t1A = tBayC + Math.cos(a1) * halfBay, y1A = ySpring + Math.sin(a1) * rArchY;
            const p0F = cut.toXZ(sFront + 0.4, t0A), p1F = cut.toXZ(sFront + 0.4, t1A);
            const p0B = cut.toXZ(sBack - 0.6, t0A), p1B = cut.toXZ(sBack - 0.6, t1A);
            // Bold dark steel front arch rib + back arch rib + roof vault soffit
            bArch.addBeam(p0F[0], y0A, p0F[1], p1F[0], y1A, p1F[1], 1.1, 1.1, 0.22, 0.25, 0.30);
            bArch.addBeam(p0B[0], y0A, p0B[1], p1B[0], y1A, p1B[1], 0.9, 0.9, 0.22, 0.25, 0.30);
            bGlass.addQuad([p0F[0], y0A, p0F[1]], [p1F[0], y1A, p1F[1]], [p1B[0], y1A, p1B[1]], [p0B[0], y0A, p0B[1]]);
            // Calm warm-lit arched station back wall glass
            bGlow.addQuad([p0B[0], yPlat + 0.2, p0B[1]], [p1B[0], yPlat + 0.2, p1B[1]], [p1B[0], y1A, p1B[1]], [p0B[0], y0A, p0B[1]], 0.85, 0.72, 0.52, [cut.ux, 0, cut.uz]);
          }
          // Vertical steel arch piers flanking each bay
          for (const sg of [-1, 1]) {
            const pF = cut.toXZ(sFront + 0.4, tBayC + sg * halfBay);
            bArch.addBox(pF[0], (yPlat + ySpring) * 0.5, pF[1], 1.4, ySpring - yPlat, 1.4, cut.aCenter, 0.24, 0.27, 0.32);
          }
        }
        // Warm travertine limestone spandrel wall behind the 3 cathedral arches (eliminates any dark corner voids!)
        const spL = cut.toXZ(sBack + 0.1, tcSt - hwSt - 13.5), spR = cut.toXZ(sBack + 0.1, tcSt + hwSt + 13.5);
        bArch.addQuad([spL[0], yProm, spL[1]], [spR[0], yProm, spR[1]], [spR[0], yStationTop, spR[1]], [spL[0], yStationTop, spL[1]], 0.74, 0.70, 0.63, [cut.ux, 0, cut.uz]);

        // Horizontal entablature beam capping the 3 grand arches cleanly at yStationTop
        const entL = cut.toXZ(sFront + 0.4, tcSt - hwSt), entR = cut.toXZ(sFront + 0.4, tcSt + hwSt);
        bArch.addBeam(entL[0], yStationTop - 0.5, entL[1], entR[0], yStationTop - 0.5, entR[1], 2.2, 1.4, 0.34, 0.36, 0.40);
        // Station roof slab back to Tier 1 back wall (seals gap between station canopy and back apartments)
        const srBL = cut.toXZ(sBack + 1.0, tcSt - hwSt - 10), srBR = cut.toXZ(sBack + 1.0, tcSt + hwSt + 10);
        bArch.addQuad([entL[0], yStationTop, entL[1]], [entR[0], yStationTop, entR[1]], [srBR[0], yStationTop, srBR[1]], [srBL[0], yStationTop, srBL[1]], 0.62, 0.60, 0.56, [0, 1, 0]);

        // Twin Dark Recessed Tram Tunnel Portals on left & right ends of the elevated station viaduct
        for (const sg of [-1, 1]) {
          const [ptx, ptz] = cut.toXZ(sTrack, tcSt + sg * (hwSt - 0.4));
          // Dark tunnel frame + black interior portal backing
          bArch.addBox(ptx, yPlat + 2.8, ptz, 9.6, 5.8, 1.2, cut.aCenter, 0.16, 0.18, 0.22);
          bArch.addBox(ptx, yPlat + 2.4, ptz, 7.6, 4.6, 1.4, cut.aCenter, 0.03, 0.04, 0.06);
        }

        // Queue 2 live 3-car animated Rim Trams gliding across the elevated station viaduct!
        for (let tr = 0; tr < 2; tr++) {
          const sTr = tr === 0 ? (sTrack - 2.0) : (sTrack + 2.0);
          const dir = tr === 0 ? 1 : -1;
          for (let car = -1; car <= 1; car++) {
            tramSpecs.push({
              cut, sTr, tcSt, yTr: yPlat + 1.55, span: hwSt - 2.0,
              dir, phase: tr * 0.5, carOff: car * 9.8, rotY: rotSt,
            });
          }
        }
      }

      // 8) SOUTH MARKET — FUTURISTIC MEDITERRANEAN × SINGAPORE GARDEN (3 Rhythmic Zones + Water Pavilion + Motion)
      {
        const rotC = cut.aCenter;

        // Helper: sleek Year-2200 cantilevered curved white-and-bronze shade petal over dining terraces
        const addShadePetal = (cx, yBase, cz, dirOut, scale = 1.0) => {
          const ca = Math.cos(dirOut), sa = Math.sin(dirOut);
          const ptL = (lx, ly, lz) => [cx + lx * ca + lz * sa, yBase + ly, cz - lx * sa + lz * ca];
          // Slim angled bronze mast rising to curved translucent floating canopy petal
          bArch.addBeam(...ptL(0, 0, 0), ...ptL(0.45 * scale, 3.15 * scale, 0), 0.14 * scale, 0.14 * scale, 0.28, 0.26, 0.24);
          const ribs = [[-1.6, 2.95], [-0.8, 3.28], [0.2, 3.42], [1.3, 3.30], [2.2, 2.98]];
          for (let k = 0; k < ribs.length - 1; k++) {
            const [x0, y0] = ribs[k], [x1, y1] = ribs[k + 1];
            const w0 = (1.55 - Math.abs(k - 2) * 0.22) * scale;
            const w1 = (1.55 - Math.abs(k - 1) * 0.22) * scale;
            bArch.addQuad(ptL(x0 * scale, y0 * scale, -w0), ptL(x1 * scale, y1 * scale, -w1), ptL(x1 * scale, y1 * scale, w1), ptL(x0 * scale, y0 * scale, w0), 0.92, 0.89, 0.82, [0, 1, 0]);
            bArch.addQuad(ptL(x0 * scale, (y0 - 0.06) * scale, -w0), ptL(x0 * scale, (y0 - 0.06) * scale, w0), ptL(x1 * scale, (y1 - 0.06) * scale, w1), ptL(x1 * scale, (y1 - 0.06) * scale, -w1), 0.82, 0.77, 0.68, [0, -1, 0]);
            // Thin bronze spine rib + warm subtle underside glow line
            bArch.addBeam(...ptL(x0 * scale, (y0 - 0.05) * scale, 0), ...ptL(x1 * scale, (y1 - 0.05) * scale, 0), 0.10 * scale, 0.08 * scale, 0.30, 0.27, 0.23);
          }
          bGlow.addPrism(...ptL(0.25 * scale, 3.22 * scale, 0).slice(0, 1), yBase + 3.20 * scale, yBase + 3.28 * scale, ptL(0.25 * scale, 3.22 * scale, 0)[2], 0.38 * scale, 0.38 * scale, 8, 1.0, 0.82, 0.50, true, true);
        };

        // Helper: minimalist futuristic cafe table + 2 curved seats + tiny warm glowing table lamp + seated diners
        const addCafeSet = (tx, yBase, tz, rotT, seed) => {
          // Travertine pedestal + pale oak round tabletop + tiny glowing brass table lamp
          bArch.addPrism(tx, yBase, yBase + 0.72, tz, 0.14, 0.09, 6, 0.30, 0.29, 0.28, false, false);
          bArch.addPrism(tx, yBase + 0.72, yBase + 0.78, tz, 0.56, 0.56, 10, 0.82, 0.76, 0.65, true, true);
          bGlow.addPrism(tx, yBase + 0.79, yBase + 0.96, tz, 0.075, 0.055, 6, 1.0, 0.80, 0.46, true, true);
          for (const sg of [-1, 1]) {
            const ang = rotT + (sg > 0 ? 0 : PI);
            const cx = tx + Math.cos(ang) * 0.88, cz = tz - Math.sin(ang) * 0.88;
            bArch.addPrism(cx, yBase, yBase + 0.44, cz, 0.22, 0.24, 7, 0.62, 0.44, 0.32, true, false);
            bArch.addBox(cx + Math.cos(ang) * 0.20, yBase + 0.66, cz - Math.sin(ang) * 0.20, 0.08, 0.42, 0.46, ang, 0.56, 0.39, 0.28);
            if (rimHash01(Math.round(tx), Math.round(tz) + sg * 17, 983) < 0.72) {
              seatedSpecs.push({ x: cx, y: yBase + 0.44, z: cz, rotY: ang + PI, seed: seed + sg * 0.37 });
            }
          }
        };

        // Helper: sleek limestone-and-bronze Wayfinding Totem ("SOUTH MARKET · TRAMS")
        const addTotem = (tx, tz, rotT) => {
          bArch.addBox(tx, yProm + 1.85, tz, 0.42, 3.7, 1.35, rotT, 0.78, 0.74, 0.66);
          bArch.addBox(tx, yProm + 3.75, tz, 0.48, 0.14, 1.42, rotT, 0.26, 0.28, 0.32);
          bGlow.addBox(tx, yProm + 3.55, tz, 0.46, 0.14, 1.38, rotT, 0.96, 0.78, 0.44);
          const ca = Math.cos(rotT), sa = Math.sin(rotT);
          const pOff = (lx, ly, lz) => [tx + lx * ca + lz * sa, yProm + ly, tz - lx * sa + lz * ca];
          addSignQuad(pOff(0.24, 2.25, -0.60), pOff(0.24, 2.25, 0.60), pOff(0.24, 3.25, 0.60), pOff(0.24, 3.25, -0.60), 15, [ca, 0, -sa]);
          addSignQuad(pOff(-0.24, 2.25, 0.60), pOff(-0.24, 2.25, -0.60), pOff(-0.24, 3.25, -0.60), pOff(-0.24, 3.25, 0.60), 15, [-ca, 0, sa]);
        };

        // --- ZONE 3: OUTER SUNLIT ARRIVAL PLAZA (s = 8..58 m, flaring wide to 190 m facing Earth) ---
        // Two futuristic curved Mediterranean garden food pavilions (s = 25 m, t = ±35 m)
        for (const sg of [-1, 1]) {
          const [px, pz] = cut.toXZ(25.0, sg * 35.0);
          // Raised pale-limestone circular terrace plinth
          bArch.addPrism(px, yProm, yProm + 0.24, pz, 9.2, 9.0, 16, 0.80, 0.76, 0.69, true, false);
          // Sculptural curved floating roof wing (2-tier Mediterranean timber soffit + glass skylight crown)
          bArch.addPrism(px, yProm + 4.35, yProm + 4.65, pz, 8.8, 7.6, 16, 0.86, 0.82, 0.74, true, true);
          bArch.addPrism(px, yProm + 4.22, yProm + 4.38, pz, 8.4, 8.4, 16, 0.56, 0.41, 0.27, false, true);
          bGlow.addPrism(px, yProm + 4.18, yProm + 4.28, pz, 5.2, 5.2, 14, 1.0, 0.82, 0.48, false, true);
          // 6 slim flaring bronze structural columns around perimeter
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * PI2 + 0.25;
            const cxP = px + Math.cos(ang) * 6.8, czP = pz - Math.sin(ang) * 6.8;
            bArch.addPrism(cxP, yProm + 0.24, yProm + 4.35, czP, 0.22, 0.16, 6, 0.28, 0.27, 0.26, false, false);
          }
          // Warm travertine curved central eatery bar counter + warm glowing menu canopy
          bArch.addPrism(px, yProm + 0.24, yProm + 1.35, pz, 3.6, 3.7, 12, 0.78, 0.72, 0.64, true, false);
          bArch.addPrism(px, yProm + 1.35, yProm + 1.48, pz, 3.85, 3.85, 12, 0.68, 0.44, 0.30, true, false); // terracotta bar top
          bGlow.addPrism(px, yProm + 1.55, yProm + 2.85, pz, 2.35, 2.35, 10, 0.96, 0.78, 0.48, true, false);
          // Floating backlit sign fascia facing central plaza
          const [sfA, sfB] = [cut.toXZ(21.5, sg * 27.0), cut.toXZ(28.5, sg * 27.0)];
          const fN = [-sg * cut.tx, 0, -sg * cut.tz];
          addSignQuad([sfA[0], yProm + 3.65, sfA[1]], [sfB[0], yProm + 3.65, sfB[1]], [sfB[0], yProm + 4.35, sfB[1]], [sfA[0], yProm + 4.35, sfA[1]], sg < 0 ? 4 : 6, fN);
          // 3 cafe dining sets tucked under the glowing pavilion wing
          for (let k = 0; k < 3; k++) {
            const ang = (k / 3) * PI2 + 0.6;
            addCafeSet(px + Math.cos(ang) * 5.8, yProm + 0.24, pz - Math.sin(ang) * 5.8, ang, k + sg * 3);
          }
        }
        // Entrance plaza sculpted limestone planter islands with olive/Mediterranean trees + curved stone seating
        for (const [sPl, tPl, rad] of [[15, -20, 5.2], [15, 20, 5.2], [44, -19, 4.5], [44, 19, 4.5]]) {
          const [gx, gz] = cut.toXZ(sPl, cut.tCenterAt(sPl) + tPl);
          bArch.addPrism(gx, yProm, yProm + 0.48, gz, rad + 0.55, rad + 0.45, 12, 0.80, 0.76, 0.69, true, false);
          bArch.addPrism(gx, yProm + 0.44, yProm + 0.56, gz, rad, rad - 0.1, 12, 0.25, 0.48, 0.21, true, false);
          // Terracotta accent pots around tree base
          bArch.addPrism(gx + 2.1, yProm + 0.48, yProm + 1.05, gz - 1.4, 0.55, 0.68, 8, 0.72, 0.42, 0.30, true, false);
          treeTransforms.push([gx, yProm + 0.50, gz, 1.08 + rimHash01(sPl, tPl, 601) * 0.24, rimHash01(sPl, tPl, 607) * PI2, 0.55, 0.92]);
        }
        // Sleek entrance Wayfinding Totem on right plaza edge (s = 12 m, t = +28 m)
        {
          const [txP, tzP] = cut.toXZ(12.0, 28.0);
          addTotem(txP, tzP, rotC + 0.35);
        }

        // --- ZONE 2: MID DINING & GARDEN HEART (s = 58..168 m) ---
        // A) THE CENTERPIECE: Mid-Canyon Reflecting Water Pavilion & Hero Tree Oculus (s = 115 m)
        const sHub = 115.0, tcHub = cut.tCenterAt(sHub);
        const [hx, hz] = cut.toXZ(sHub, tcHub);
        const R_POOL = 8.6; // 17.2 m circular reflecting water basin!
        {
          // Outer pale-limestone pool coping ring (yProm .. yProm + 0.46)
          const N_P = 28;
          for (let k = 0; k < N_P; k++) {
            const a0 = (k / N_P) * PI2, a1 = ((k + 1) / N_P) * PI2;
            const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
            // Circular animated water surface (aExtra.x = 1 marks radial basin ripples from center!)
            bWater.addQuad(
              [hx, yProm + 0.26, hz],
              [hx + c0 * R_POOL, yProm + 0.26, hz - s0 * R_POOL],
              [hx + c1 * R_POOL, yProm + 0.26, hz - s1 * R_POOL],
              [hx, yProm + 0.26, hz],
              0.5, 0.5, 1.0, 1.0, [0, 1, 0], [1, hx, hz, R_POOL]
            );
            // Pale limestone curb around basin (skip tiny gaps where the north/south canal enters)
            const ox0 = hx + c0 * (R_POOL + 0.35), oz0 = hz - s0 * (R_POOL + 0.35);
            const ox1 = hx + c1 * (R_POOL + 0.35), oz1 = hz - s1 * (R_POOL + 0.35);
            bArch.addBeam(ox0, yProm + 0.24, oz0, ox1, yProm + 0.24, oz1, 0.72, 0.48, 0.80, 0.76, 0.69);
          }
          // Floating circular travertine island terrace in pool center (radius 4.6 m) + curved stone benches
          bArch.addPrism(hx, yProm, yProm + 0.44, hz, 4.8, 4.65, 18, 0.82, 0.78, 0.71, true, false);
          bArch.addPrism(hx, yProm + 0.44, yProm + 0.78, hz, 2.35, 2.25, 14, 0.76, 0.72, 0.65, true, false);
          bArch.addPrism(hx, yProm + 0.74, yProm + 0.86, hz, 2.05, 2.0, 14, 0.25, 0.48, 0.21, true, false);
          // Warm low underwater amber rim glow around island base
          bGlow.addPrism(hx, yProm + 0.28, yProm + 0.38, hz, 4.84, 4.84, 18, 0.96, 0.78, 0.45, false, false);
          // Two wide warm-oak & bronze footbridges connecting the island to both boulevards (±t)
          for (const sg of [-1, 1]) {
            const [b0x, b0z] = cut.toXZ(sHub, tcHub + sg * 4.5);
            const [b1x, b1z] = cut.toXZ(sHub, tcHub + sg * (R_POOL + 0.7));
            bArch.addBeam(b0x, yProm + 0.46, b0z, b1x, yProm + 0.46, b1z, 3.2, 0.22, 0.62, 0.46, 0.30);
          }
          // Sculptural Year-2200 Curved Bronze-and-Glass Oculus Canopy arching 6 m overhead (14 m outer, 5.4 m open oculus!)
          const R_OUT = 7.2, R_OC = 2.75, Y_CAN = yProm + 5.8;
          const N_CAN = 20;
          for (let k = 0; k < N_CAN; k++) {
            const a0 = (k / N_CAN) * PI2, a1 = ((k + 1) / N_CAN) * PI2;
            const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
            const pO0 = [hx + c0 * R_OUT, Y_CAN - 0.65, hz - s0 * R_OUT];
            const pO1 = [hx + c1 * R_OUT, Y_CAN - 0.65, hz - s1 * R_OUT];
            const pI0 = [hx + c0 * R_OC, Y_CAN + 0.35, hz - s0 * R_OC];
            const pI1 = [hx + c1 * R_OC, Y_CAN + 0.35, hz - s1 * R_OC];
            // Translucent frosted glass canopy ring + outer/inner bronze structural torus rings + warm glowing inner halo!
            bGlass.addQuad(pO0, pO1, pI1, pI0);
            bArch.addBeam(...pO0, ...pO1, 0.28, 0.24, 0.32, 0.29, 0.25);
            bArch.addBeam(...pI0, ...pI1, 0.24, 0.22, 0.34, 0.31, 0.26);
            bGlow.addQuad([pI0[0], pI0[1] - 0.16, pI0[2]], [pI1[0], pI1[1] - 0.16, pI1[2]], [pI1[0], pI1[1] - 0.02, pI1[2]], [pI0[0], pI0[1] - 0.02, pI0[2]], 1.0, 0.82, 0.48);
          }
          // 6 slim curving sculptural bronze ribs supporting the oculus canopy from the island edge
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * PI2 + 0.52;
            const cs = Math.cos(ang), sn = Math.sin(ang);
            const pBase = [hx + cs * 4.3, yProm + 0.44, hz - sn * 4.3];
            const pMid = [hx + cs * 5.6, yProm + 3.4, hz - sn * 5.6];
            const pTop = [hx + cs * R_OUT, Y_CAN - 0.65, hz - sn * R_OUT];
            const pIn = [hx + cs * R_OC, Y_CAN + 0.35, hz - sn * R_OC];
            bArch.addBeam(...pBase, ...pMid, 0.24, 0.24, 0.28, 0.26, 0.24);
            bArch.addBeam(...pMid, ...pTop, 0.20, 0.20, 0.28, 0.26, 0.24);
            bArch.addBeam(...pTop, ...pIn, 0.18, 0.18, 0.30, 0.28, 0.25);
          }
          // ONE GRAND HERO MEDITERRANEAN OLIVE/GARDEN TREE rising straight up through the sunlit oculus!
          treeTransforms.push([hx, yProm + 0.80, hz, 1.92, 0.8, 0.62, 0.96]);
        }

        // B) Curving Reflecting Water Canal (s = 58..106.5 m and s = 123.5..184 m — seamlessly feeds the circular basin!)
        const canalRuns = [[58.0, 106.8, 9], [123.2, 184.0, 11]];
        for (const [sStartC, sEndC, segsC] of canalRuns) {
          for (let k = 0; k < segsC; k++) {
            const s0 = sStartC + (k / segsC) * (sEndC - sStartC);
            const s1 = sStartC + ((k + 1) / segsC) * (sEndC - sStartC);
            const tc0 = cut.tCenterAt(s0), tc1 = cut.tCenterAt(s1);
            const pL0 = cut.toXZ(s0, tc0 - 2.8), pR0 = cut.toXZ(s0, tc0 + 2.8);
            const pL1 = cut.toXZ(s1, tc1 - 2.8), pR1 = cut.toXZ(s1, tc1 + 2.8);
            const cL0 = cut.toXZ(s0, tc0 - 3.35), cR0 = cut.toXZ(s0, tc0 + 3.35);
            const cL1 = cut.toXZ(s1, tc1 - 3.35), cR1 = cut.toXZ(s1, tc1 + 3.35);
            // Animated flowing shimmering water ribbon (aExtra.x = 0 marks linear canal flow!)
            bWater.addQuad(
              [pL0[0], yProm + 0.24, pL0[1]], [pR0[0], yProm + 0.24, pR0[1]],
              [pR1[0], yProm + 0.24, pR1[1]], [pL1[0], yProm + 0.24, pL1[1]],
              0, s0 * 0.1, 1, s1 * 0.1, [0, 1, 0], [0, s0, s1, 0]
            );
            bArch.addBeam(cL0[0], yProm + 0.24, cL0[1], cL1[0], yProm + 0.24, cL1[1], 0.58, 0.46, 0.80, 0.76, 0.69);
            bArch.addBeam(cR0[0], yProm + 0.24, cR0[1], cR1[0], yProm + 0.24, cR1[1], 0.58, 0.46, 0.80, 0.76, 0.69);

            // Low timber foot-crossings over the north & south canal stretches
            if (k === Math.floor(segsC * 0.5)) {
              const sM = (s0 + s1) * 0.5, tcM = cut.tCenterAt(sM);
              const [bx, bz] = cut.toXZ(sM, tcM);
              bArch.addBox(bx, yProm + 0.46, bz, 3.6, 0.22, 7.6, rotC, 0.60, 0.44, 0.29);
            }
            // Rhythmic Mediterranean trees flanking the water ribbon (clean breathing room around the Water Pavilion)
            if (k % 3 === 1) {
              const sM = (s0 + s1) * 0.5, tcM = cut.tCenterAt(sM);
              for (const sg of [-1, 1]) {
                const [txP, tzP] = cut.toXZ(sM, tcM + sg * 6.2);
                bArch.addPrism(txP, yProm, yProm + 0.36, tzP, 1.35, 1.25, 8, 0.76, 0.72, 0.65, true, false);
                treeTransforms.push([txP, yProm + 0.32, tzP, 0.80 + rimHash01(k + Math.round(sStartC), sg, 631) * 0.26, rimHash01(k, sg, 637) * PI2, 0.45, 0.94]);
              }
            }
            if (k % 2 === 0) {
              const sM = (s0 + s1) * 0.5, tcM = cut.tCenterAt(sM);
              for (const sg of [-1, 1]) {
                const [lx, lz] = cut.toXZ(sM, tcM + sg * (cut.halfW0(sM) - 8.5));
                bArch.addPrism(lx, yProm, yProm + 3.65, lz, 0.08, 0.055, 6, 0.24, 0.26, 0.28, true, false);
                lampPositions.push([lx, yProm + 3.82, lz]);
              }
            }
          }
        }

        // C) 6 CURATED OUTDOOR DINING TERRACES (3 per side along shopfront aprons, keeping wide 16 m boulevards clear!)
        for (const sD of [76.0, 114.0, 148.0]) {
          const tcD = cut.tCenterAt(sD);
          const hwD = cut.halfW0(sD);
          for (const sg of [-1, 1]) {
            const tDeck = tcD + sg * (hwD - 8.2);
            const [dx, dz] = cut.toXZ(sD, tDeck);
            // Raised warm pale-oak terrace deck + terracotta planter border curb
            bArch.addBox(dx, yProm + 0.11, dz, 17.5, 0.22, 8.6, rotC, 0.64, 0.49, 0.34);
            // Low terracotta planter railing framing the boulevard-facing side
            const [pEx, pEz] = cut.toXZ(sD, tDeck - sg * 4.15);
            bArch.addBox(pEx, yProm + 0.38, pEz, 16.8, 0.46, 0.52, rotC, 0.70, 0.43, 0.30);
            bArch.addBox(pEx, yProm + 0.64, pEz, 16.4, 0.22, 0.44, rotC, 0.24, 0.47, 0.21);
            // 2 sculptural Year-2200 cantilevered curved shade petals arching over the dining deck
            for (const ds of [-4.6, 4.6]) {
              const [pxP, pzP] = cut.toXZ(sD + ds, tDeck + sg * 2.2);
              const dirIn = rotC + (sg > 0 ? -PI * 0.5 : PI * 0.5);
              addShadePetal(pxP, yProm + 0.22, pzP, dirIn, 1.05);
            }
            // 4 minimalist bistro cafe sets with warm table lamps & seated diners
            for (const ds of [-5.2, -1.7, 1.8, 5.2]) {
              const [cxT, czT] = cut.toXZ(sD + ds, tDeck - sg * 0.4);
              addCafeSet(cxT, yProm + 0.22, czT, rotC + 0.35 * sg, sD + ds * 3 + sg);
            }
          }
        }

        // D) 4 SCULPTURAL GLASS-RAILED ESCALATOR BAYS visibly zig-zagging all the way up Floors 0 -> 9 (1/3 of wall!)
        for (const sEsc of [70.0, 146.0]) {
          for (const sg of [-1, 1]) {
            const mallYs = [yProm, yProm + 4.2, yProm + 7.4, yProm + 10.6, yProm + 13.8, yProm + 17.0, yProm + 20.2, yProm + 23.4, yProm + 26.6, yProm + 29.8];
            const mallIns = [0.0, 1.4, 2.8, 4.2, 5.6, 7.0, 8.4, 9.8, 11.2, 12.6];
            for (let fl = 0; fl < 9; fl++) {
              const sA = sEsc + (fl % 2 === 0 ? -5.5 : 5.5);
              const sB = sEsc + (fl % 2 === 0 ? 5.5 : -5.5);
              const tA = cut.tCenterAt(sA) + sg * (cut.halfW0(sA) + mallIns[fl] - 1.2);
              const tB = cut.tCenterAt(sB) + sg * (cut.halfW0(sB) + mallIns[fl + 1] - 1.2);
              const pA = cut.toXZ(sA, tA), pB = cut.toXZ(sB, tB);
              const yA = mallYs[fl] + 0.15, yB = mallYs[fl + 1] + 0.15;
              // Dark bronze structural truss stringer + flanking translucent glass balustrades
              bArch.addBeam(pA[0], yA - 0.35, pA[1], pB[0], yB - 0.35, pB[1], 1.75, 0.55, 0.26, 0.28, 0.32);
              const dx = pB[0] - pA[0], dz = pB[1] - pA[1], l = Math.hypot(dx, dz) || 1;
              const nx = (-dz / l) * 0.84, nz = (dx / l) * 0.84;
              for (const eg of [-1, 1]) {
                bGlass.addQuad(
                  [pA[0] + nx * eg, yA, pA[1] + nz * eg], [pB[0] + nx * eg, yB, pB[1] + nz * eg],
                  [pB[0] + nx * eg, yB + 1.05, pB[1] + nz * eg], [pA[0] + nx * eg, yA + 1.05, pA[1] + nz * eg]
                );
                bArch.addBeam(pA[0] + nx * eg, yA + 1.08, pA[1] + nz * eg, pB[0] + nx * eg, yB + 1.08, pB[1] + nz * eg, 0.08, 0.08, 0.22, 0.24, 0.27);
              }
              // Animated gliding escalator tread ribbon (v goes 0..1 along climb!)
              bEsc.addQuad(
                [pA[0] - nx * 0.78, yA + 0.05, pA[1] - nz * 0.78], [pA[0] + nx * 0.78, yA + 0.05, pA[1] + nz * 0.78],
                [pB[0] + nx * 0.78, yB + 0.05, pB[1] + nz * 0.78], [pB[0] - nx * 0.78, yB + 0.05, pB[1] - nz * 0.78],
                0, 0, 1, 1, [0, 1, 0]
              );
            }
          }
        }

        // --- ZONE 1: BACK TRANSIT FORECOURT (s = 168..204 m — clean arrival breathing room in front of Tram Station) ---
        {
          // Sleek wayfinding totem off to right side (s = 186 m, t = +18 m — keeps spawn sightline 100% open!)
          const [txB, tzB] = cut.toXZ(186.0, cut.tCenterAt(186.0) + 18.0);
          addTotem(txB, tzB, rotC - 0.35);
          // Two calm sculptural limestone & wood forecourt benches flanking the tram concourse
          for (const sg of [-1, 1]) {
            const [bx, bz] = cut.toXZ(184.0, cut.tCenterAt(184.0) + sg * 16.0);
            bArch.addBox(bx, yProm + 0.44, bz, 4.6, 0.14, 0.75, rotC + sg * 0.25, 0.62, 0.46, 0.30);
            bArch.addBox(bx, yProm + 0.20, bz, 4.2, 0.40, 0.62, rotC + sg * 0.25, 0.78, 0.74, 0.67);
          }
        }

        // Entrance & forecourt warm lamp posts
        for (const [sL, tL] of [[8, -42], [8, 42], [28, -22], [28, 22], [44, -36], [44, 36], [190, -24], [190, 24]]) {
          const [lx, lz] = cut.toXZ(sL, cut.tCenterAt(sL) + tL);
          bArch.addPrism(lx, yProm, yProm + 3.8, lz, 0.09, 0.06, 6, 0.24, 0.26, 0.28, true, false);
          lampPositions.push([lx, yProm + 3.98, lz]);
        }

        // Draped warm catenary lantern garlands across the lower mall street (keeps Water Pavilion at s=115 wide open!)
        for (const sG of [42, 76, 144, 174, 196]) {
          const tcG = cut.tCenterAt(sG);
          const hwG = cut.halfW0(sG) + 5.2;
          const yEnd = yProm + 14.2;
          const L_N = 12;
          for (let m = 0; m < L_N; m++) {
            const f0 = m / L_N, f1 = (m + 1) / L_N;
            const t0G = tcG + (f0 * 2 - 1) * hwG, t1G = tcG + (f1 * 2 - 1) * hwG;
            const y0G = yEnd - Math.sin(f0 * PI) * 2.6, y1G = yEnd - Math.sin(f1 * PI) * 2.6;
            const p0 = cut.toXZ(sG, t0G), p1 = cut.toXZ(sG, t1G);
            bArch.addBeam(p0[0], y0G, p0[1], p1[0], y1G, p1[1], 0.04, 0.04, 0.16, 0.17, 0.20);
            if (m > 0 && m < L_N) {
              bGlow.addPrism(p0[0], y0G - 0.36, y0G - 0.04, p0[1], 0.16, 0.16, 6, 1.0, 0.80, 0.44, true, true);
            }
          }
        }

        // 4 slow-drifting futuristic autonomous garden/delivery micro-drones cruising high along the 10-floor mall atrium!
        for (let d = 0; d < 4; d++) {
          droneSpecs.push({
            cut, phase: d * 0.25, speed: (d & 1 ? 1 : -1) * (0.011 + d * 0.002),
            laneSide: d < 2 ? -1 : 1, alt: yProm + 22.0 + (d % 2) * 7.0,
          });
        }

        // Seed 100 strolling walkers along the wide unobstructed boulevard lanes (staying cleanly clear of the 17 m Water Pavilion & dining decks!)
        const rCW = rng(3105 + cIdx);
        for (let w = 0; w < 100; w++) {
          const side = rCW() < 0.5 ? -1 : 1;
          const laneFrac = 0.34 + rCW() * 0.28; // |t| ~ 14..26 m: right down the wide open promenades!
          canyonWalkSpecs.push({
            cut, phase: rCW(), speed: (rCW() < 0.5 ? 1 : -1) * (0.0045 + rCW() * 0.003),
            laneT: side * laneFrac, scale: 0.9 + rCW() * 0.18,
          });
        }
      }
    }

    addRim(new THREE.Mesh(gWallFloor.finish(), rimWallMat), 0, midGroup);
    const cutCeilMesh = new THREE.Mesh(gCeil.finish(), rimWallMat);
    cutCeilMesh.name = "canyonCeiling";
    addRim(cutCeilMesh, 0, midGroup);

    const canyonArchMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.76, metalness: 0.14,
    }), "canyonArch", kU);
    {
      const prev = canyonArchMat.onBeforeCompile;
      canyonArchMat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uNight = cityU.uNight;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uNight;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            // Soft warm ambient bounce inside the canyon at night so bridges, pavilions & stone stay gently legible
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.00, 0.78, 0.50) * 0.13 * uNight;`);
      };
      canyonArchMat.customProgramCacheKey = () => "canyonArchV2";
    }
    addRim(new THREE.Mesh(bArch.finish(), canyonArchMat), 0, midGroup);

    // Rich procedural shopfront & arched station glass shader (mullions, interior depth, calm warm amber glow — never blinding white!)
    const canyonGlowMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.08,
    }), "canyonGlow", kU);
    {
      const prev = canyonGlowMat.onBeforeCompile;
      canyonGlowMat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vCGP;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCGP = transformed;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", `#include <common>
            varying vec3 vCGP;
            uniform float uNight;
            float cgHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
          .replace("#include <map_fragment>", `#include <map_fragment>
            {
              float h = max(0.0, vCGP.y - ${yProm.toFixed(2)});
              float coordX = vCGP.x * 0.72 + vCGP.z * 0.69;
              float px = fwidth(coordX) + fwidth(h);
              float aa = clamp(px * 0.45, 0.0, 1.0);
              // Vertical dark bronze mullions (~2.1 m pitch) + horizontal transom bar on each of the 10 mall/station levels
              float uP = fract(coordX / 2.1);
              float vP = h < 33.2 ? fract((h < 4.2 ? h / 4.2 : (h - 4.2) / 3.2)) : fract((h - 6.6) / 3.8);
              float mX = (1.0 - smoothstep(0.025, 0.055 + aa * 0.05, min(uP, 1.0 - uP))) * (1.0 - aa * 0.65);
              float mY = (1.0 - smoothstep(0.025, 0.055 + aa * 0.05, abs(vP - 0.76))) * (1.0 - aa * 0.65);
              float mull = clamp(max(mX, mY), 0.0, 1.0);
              // Warm shop interior depth: darker counter/display shelf near floor, cozy warm glow center, soft header shade
              float bayId = floor(coordX / 4.2) + floor(h / 3.3) * 19.0;
              float rS = cgHash(vec2(bayId, 3.7));
              float shelf = (1.0 - smoothstep(0.18, 0.34, vP)) * (0.28 + 0.25 * rS);
              float topShade = smoothstep(0.78, 0.98, vP) * 0.26;
              // Varied calm warm palette (2700K amber, warm honey, soft cream, muted cafe rose/sage)
              vec3 warmTint = rS < 0.45 ? vec3(1.00, 0.78, 0.46)
                            : rS < 0.78 ? vec3(0.98, 0.85, 0.62)
                            : rS < 0.90 ? vec3(0.94, 0.72, 0.56)
                                        : vec3(0.76, 0.86, 0.82);
              vec3 shopCol = diffuseColor.rgb * warmTint * (1.0 - shelf - topShade);
              vec3 darkMull = vec3(0.12, 0.13, 0.15);
              // Keep narrow lantern orbs / bridge coves clean without mullions
              float isThinStrip = step(0.96, max(abs(diffuseColor.r - 0.95), 0.0));
              diffuseColor.rgb = mix(mix(shopCol, darkMull, mull * 0.88), diffuseColor.rgb, isThinStrip * 0.0);
            }`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            // Calm cozy night glow (never harsh white!)
            totalEmissiveRadiance += diffuseColor.rgb * mix(0.14, 0.54, uNight);`);
      };
      canyonGlowMat.customProgramCacheKey = () => "canyonGlowV2";
    }
    addRim(new THREE.Mesh(bGlow.finish(), canyonGlowMat), 0, midGroup);

    const canyonGlassMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xb6d2df, roughness: 0.16, metalness: 0.14,
      transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide,
    }), "canyonGlass", kU);
    addRim(new THREE.Mesh(bGlass.finish(), canyonGlassMat), 1, midGroup);

    // 1) FUTURISTIC-EDITORIAL BACKLIT SHOP SIGN ATLAS (4x4 = 16 clean Year-2200 Mediterranean/Rim signs, 1 draw call!)
    {
      const signTex = canvasTex(2048, 512, (g, w, h) => {
        const cw = w / 4, ch = h / 4;
        const labels = [
          ["SOLAR BAKERY", "WARM HEARTH · GRAIN", "#232528", "#e8c48a"],
          ["CITRUS & SEA", "MEDITERRANEAN KITCHEN", "#273138", "#f0cca0"],
          ["OLIVE ROOM", "TERRACE DINING", "#2a2d26", "#dcd2b2"],
          ["HYDRO MARKET", "FRESH PRODUCE · HERBS", "#233029", "#c8e0b8"],
          ["ROASTERY", "ESPRESSO · PASTRY", "#2b2420", "#eec68a"],
          ["NOODLE LAB", "BROTH · HAND-PULLED", "#262830", "#f0c88c"],
          ["TEA PAVILION", "BOTANICAL INFUSIONS", "#25302d", "#cfe2c8"],
          ["NIGHT BISTRO", "SMALL PLATES · WINE", "#2c2224", "#efc094"],
          ["BOTANICA", "INDOOR TREES · TERRARIUMS", "#212e26", "#c2e0b4"],
          ["ARCHIVE BOOKS", "PRINTS · READING ROOM", "#26262a", "#e4d8c0"],
          ["GLASS STUDIO", "LIGHTING · CERAMICS", "#242c34", "#d6e2ec"],
          ["SOUND HALL", "ACOUSTIC LOUNGE", "#2a2630", "#e6d2b8"],
          ["ATELIER", "TEXTILES · TAILORING", "#2b2824", "#e6d8be"],
          ["OPTIC", "LENSES · INSTRUMENTS", "#222830", "#d4e0ea"],
          ["TRANSIT CAFE", "PLATFORM ESPRESSO", "#282522", "#eec88e"],
          ["SOUTH MARKET", "RIM TRAMS ↑  ·  EDGEWALK ↓", "#1f242a", "#f2cf94"],
        ];
        g.fillStyle = "#1c1f24";
        g.fillRect(0, 0, w, h);
        for (let idx = 0; idx < labels.length; idx++) {
          const [title, sub, bg, fg] = labels[idx];
          const ox = (idx % 4) * cw, oy = Math.floor(idx / 4) * ch;
          g.fillStyle = bg;
          g.fillRect(ox + 3, oy + 3, cw - 6, ch - 6);
          // Subtle brushed bronze border & warm bottom light accent bar
          g.strokeStyle = "rgba(235, 200, 145, 0.35)";
          g.lineWidth = 3;
          g.strokeRect(ox + 6, oy + 6, cw - 12, ch - 12);
          g.fillStyle = fg;
          g.fillRect(ox + 26, oy + ch - 16, cw - 52, 4);
          // Minimalist geometric brand mark (circle + arc)
          g.beginPath();
          g.arc(ox + 44, oy + ch * 0.45, 13, 0, PI2);
          g.strokeStyle = fg;
          g.lineWidth = 3;
          g.stroke();
          // Crisp wide-tracked editorial title + subtle subtitle
          g.fillStyle = fg;
          g.font = "600 34px sans-serif";
          g.textAlign = "left";
          g.textBaseline = "middle";
          g.fillText(title, ox + 74, oy + ch * 0.40);
          g.fillStyle = "rgba(238, 228, 210, 0.72)";
          g.font = "500 17px sans-serif";
          g.fillText(sub, ox + 74, oy + ch * 0.68);
        }
      }, { repeat: false });
      const marketSignMat = farLayer(new THREE.MeshStandardMaterial({
        map: signTex, roughness: 0.42, metalness: 0.35,
      }), "canyonMarketSigns", kU);
      const prevS = marketSignMat.onBeforeCompile;
      marketSignMat.onBeforeCompile = (sh, rr) => {
        prevS(sh, rr);
        sh.uniforms.uNight = cityU.uNight;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uNight;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            // Crisp calm backlit signage day & night (never blinding!)
            totalEmissiveRadiance += diffuseColor.rgb * mix(0.18, 0.85, uNight);`);
      };
      marketSignMat.customProgramCacheKey = () => "canyonMarketSignV1";
      addRim(new THREE.Mesh(bSigns.finish(), marketSignMat), 0, midGroup);
    }

    // 2) ANIMATED SHIMMERING WATER (organic multi-octave flowing ripples + radial basin rings + soft warm night reflection!)
    {
      const canyonWaterMat = farLayer(new THREE.MeshStandardMaterial({
        color: 0x1e4c5a, roughness: 0.14, metalness: 0.42,
      }), "canyonWater", kU);
      const prevW = canyonWaterMat.onBeforeCompile;
      canyonWaterMat.onBeforeCompile = (sh, rr) => {
        prevW(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec4 aWater;\nvarying vec3 vWP;\nvarying vec4 vWInf;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = transformed;\nvWInf = aWater;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vWP;\nvarying vec4 vWInf;\nuniform float uTime;\nuniform float uNight;")
          .replace("#include <map_fragment>", `#include <map_fragment>
            {
              vec2 p = vWP.xz;
              float w1 = sin(p.x * 1.4 + p.y * 0.6 - uTime * 1.15);
              float w2 = sin(p.x * 0.7 - p.y * 2.3 + uTime * 0.85 + w1 * 0.8);
              float w3 = sin(p.x * 3.1 + p.y * 2.7 - uTime * 1.6 + w2 * 0.6);
              float rip = (w1 * 0.40 + w2 * 0.35 + w3 * 0.25) * 0.5 + 0.5;
              if (vWInf.x > 0.5) {
                float dC = length(p - vWInf.yz);
                float ring = sin(dC * 3.4 - uTime * 1.5 + w2 * 0.5) * 0.5 + 0.5;
                rip = mix(rip, ring, 0.55);
              }
              vec3 dayW = mix(vec3(0.11, 0.29, 0.37), vec3(0.20, 0.44, 0.52), rip);
              vec3 nightW = mix(vec3(0.035, 0.075, 0.11), vec3(0.09, 0.15, 0.19), rip);
              diffuseColor.rgb = mix(dayW, nightW, uNight);
            }`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            {
              vec2 p = vWP.xz;
              float s1 = sin(p.x * 2.7 + p.y * 1.3 - uTime * 1.4);
              float s2 = sin(p.x * 1.1 - p.y * 3.8 + uTime * 1.05 + s1 * 1.1);
              float s3 = sin(p.x * 5.2 + p.y * 4.4 - uTime * 2.1 + s2 * 0.7);
              float glint = pow(clamp((s1 * 0.35 + s2 * 0.35 + s3 * 0.30) * 0.5 + 0.5, 0.0, 1.0), 3.0);
              vec3 dayRefl = vec3(0.55, 0.72, 0.82) * glint * 0.14;
              vec3 nightRefl = vec3(1.00, 0.78, 0.44) * (0.045 + glint * 0.16);
              totalEmissiveRadiance += mix(dayRefl, nightRefl, uNight);
            }`);
      };
      canyonWaterMat.customProgramCacheKey = () => "canyonWaterV2";
      addRim(new THREE.Mesh(bWater.finish("aWater"), canyonWaterMat), 0, midGroup);
    }

    // 3) ANIMATED GLIDING ESCALATOR TREAD RIBBONS (moving luminous step bands climbing mall levels 0->3!)
    {
      const canyonEscMat = farLayer(new THREE.MeshStandardMaterial({
        color: 0x3b4048, roughness: 0.45, metalness: 0.60,
      }), "canyonEscalator", kU);
      const prevE = canyonEscMat.onBeforeCompile;
      canyonEscMat.onBeforeCompile = (sh, rr) => {
        prevE(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec2 vEscUV;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvEscUV = uv;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec2 vEscUV;\nuniform float uTime;\nuniform float uNight;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            {
              float tread = fract(vEscUV.y * 22.0 - uTime * 1.35);
              float stepLine = 1.0 - smoothstep(0.06, 0.16, tread);
              float edgeRail = 1.0 - smoothstep(0.04, 0.11, min(vEscUV.x, 1.0 - vEscUV.x));
              totalEmissiveRadiance += vec3(1.00, 0.82, 0.48) * (stepLine * 0.45 + edgeRail * 0.55) * mix(0.25, 0.85, uNight);
            }`);
      };
      canyonEscMat.customProgramCacheKey = () => "canyonEscalatorV1";
      addRim(new THREE.Mesh(bEsc.finish(), canyonEscMat), 0, midGroup);
    }

    // 4) CASCADING SINGAPORE-GARDEN HANGING VINES (organic clustered foliage puffs + tapered trailing fronds, gentle sway!)
    if (vineSpecs.length > 0) {
      const vineGeo = (() => {
        const parts = [];
        const addPuff = (x, y, z, rx, ry, rz, r, g, b) => {
          const gNon = new THREE.IcosahedronGeometry(1.0, 0).scale(rx, ry, rz).translate(x, y, z).toNonIndexed();
          gNon.deleteAttribute("uv");
          const n = gNon.attributes.position.count;
          const cArr = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) { cArr[i * 3] = r; cArr[i * 3 + 1] = g; cArr[i * 3 + 2] = b; }
          gNon.setAttribute("color", new THREE.BufferAttribute(cArr, 3));
          parts.push(gNon);
        };
        // Full organic bush mound spilling over the planter lip (y = +0.15 .. -0.15)
        addPuff(-0.32, 0.08, 0.02, 0.24, 0.16, 0.22, 0.20, 0.42, 0.19);
        addPuff( 0.00, 0.12, 0.04, 0.28, 0.19, 0.24, 0.25, 0.48, 0.21);
        addPuff( 0.32, 0.06, 0.01, 0.23, 0.16, 0.21, 0.22, 0.45, 0.20);
        // Tapered organic cascading vine tendrils draping gracefully below
        addPuff(-0.28, -0.22, 0.08, 0.12, 0.22, 0.12, 0.24, 0.47, 0.21);
        addPuff(-0.24, -0.50, 0.10, 0.08, 0.18, 0.08, 0.29, 0.52, 0.24);
        addPuff( 0.02, -0.28, 0.10, 0.14, 0.26, 0.13, 0.19, 0.41, 0.18);
        addPuff( 0.06, -0.62, 0.11, 0.09, 0.22, 0.09, 0.26, 0.50, 0.22);
        addPuff( 0.04, -0.88, 0.12, 0.055, 0.14, 0.055, 0.31, 0.54, 0.25);
        addPuff( 0.30, -0.20, 0.07, 0.11, 0.20, 0.11, 0.23, 0.46, 0.20);
        addPuff( 0.27, -0.44, 0.09, 0.07, 0.16, 0.07, 0.28, 0.51, 0.23);
        return mergeGeometries(parts);
      })();
      const canyonVineMat = farLayer(new THREE.MeshStandardMaterial({
        color: 0xffffff, vertexColors: true, roughness: 0.85, metalness: 0.02,
      }), "canyonVines", kU);
      const prevV = canyonVineMat.onBeforeCompile;
      canyonVineMat.onBeforeCompile = (sh, rr) => {
        prevV(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nuniform float uTime;")
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            float hang = clamp(-position.y, 0.0, 1.0);
            float ph = instanceMatrix[3].x * 0.17 + instanceMatrix[3].z * 0.17;
            transformed.z += sin(uTime * 0.85 + ph) * 0.14 * hang;
            transformed.x += cos(uTime * 0.65 + ph * 1.2) * 0.08 * hang;`);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uNight;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            totalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 0.78, 0.50) * 0.14 * uNight;`);
      };
      canyonVineMat.customProgramCacheKey = () => "canyonVinesV1";
      const vineIM = new THREE.InstancedMesh(vineGeo, canyonVineMat, vineSpecs.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
      for (let i = 0; i < vineSpecs.length; i++) {
        const v = vineSpecs[i];
        p.set(v.x, v.y, v.z); eu.set(0, v.rotY, 0); q.setFromEuler(eu);
        s.set(v.wid, v.len, 1.0);
        m.compose(p, q, s);
        vineIM.setMatrixAt(i, m);
        c.setRGB(0.88 + v.seed * 0.22, 0.92 + (1 - v.seed) * 0.16, 0.86 + v.seed * 0.14);
        vineIM.setColorAt(i, c);
      }
      vineIM.instanceMatrix.needsUpdate = true;
      vineIM.instanceColor.needsUpdate = true;
      addRim(vineIM, 0, midGroup);
    }

    // 5) SEATED DINERS AT CAFE TERRACES (compact seated capsule + head, 1 draw call!)
    if (seatedSpecs.length > 0) {
      const torso = new THREE.CapsuleGeometry(0.19, 0.52, 3, 7).translate(0, 0.36, 0);
      const head = new THREE.SphereGeometry(0.11, 7, 6).translate(0, 0.82, 0);
      torso.deleteAttribute("uv"); head.deleteAttribute("uv");
      const seatGeo = mergeGeometries([torso, head]);
      const seatMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 }), "canyonDiners", kU);
      const seatIM = new THREE.InstancedMesh(seatGeo, seatMat, seatedSpecs.length);
      const shirt = [0x3b5f8a, 0xa8463c, 0xd9c7a2, 0x4f7a4a, 0x2f2f33, 0xe7e3da, 0x7a5a8c, 0xc98b3a, 0x5b6f7d, 0x8c3f5a];
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
      for (let i = 0; i < seatedSpecs.length; i++) {
        const sp = seatedSpecs[i];
        p.set(sp.x, sp.y, sp.z); eu.set(0, sp.rotY, 0); q.setFromEuler(eu);
        m.compose(p, q, s);
        seatIM.setMatrixAt(i, m);
        c.setHex(shirt[Math.abs(Math.floor(sp.seed * 17 + i)) % shirt.length]);
        seatIM.setColorAt(i, c);
      }
      seatIM.instanceMatrix.needsUpdate = true;
      seatIM.instanceColor.needsUpdate = true;
      addRim(seatIM, 0, midGroup);
    }

    // 6) SLOW-DRIFTING AUTONOMOUS MICRO-DRONES (4 sleek Year-2200 white-and-amber pods cruising high along eaves!)
    if (droneSpecs.length > 0) {
      const drGeo = new THREE.SphereGeometry(0.36, 10, 8);
      drGeo.scale(1.35, 0.72, 1.35);
      const aDr = new Float32Array(droneSpecs.length * 4);
      const cut0 = RIM_CUTOUTS[0];
      const drMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xeae7e0, roughness: 0.25, metalness: 0.55 }), "canyonDrones", kU);
      const prevD = drMat.onBeforeCompile;
      drMat.onBeforeCompile = (sh, rr) => {
        prevD(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec4 aDr;\nuniform float uTime;\nvarying vec3 vDrL;")
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            vDrL = position;
            float ph = uTime * aDr.y + aDr.x * 6.2831853;
            float sD = 108.0 + sin(ph) * 78.0;
            float bT = clamp((sD - 32.0) / 160.0, 0.0, 1.0);
            float tcD = ${(cut0.bendSign * 16.0).toFixed(2)} * bT * bT * (3.0 - 2.0 * bT);
            float tD = tcD + aDr.z * (22.0 + cos(ph * 2.0) * 8.0);
            float rC = ${RG.toFixed(1)} - sD;
            float wx = rC * ${cut0.ux.toFixed(6)} + tD * ${cut0.tx.toFixed(6)};
            float wz = rC * ${cut0.uz.toFixed(6)} + tD * ${cut0.tz.toFixed(6)};
            float bob = sin(uTime * 1.4 + aDr.x * 19.0) * 0.45;
            transformed += vec3(wx, aDr.w + bob, wz);`);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vDrL;\nuniform float uNight;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            float ring = 1.0 - smoothstep(0.03, 0.09, abs(vDrL.y));
            totalEmissiveRadiance += vec3(1.00, 0.80, 0.44) * ring * mix(0.6, 1.6, uNight);`);
      };
      drMat.customProgramCacheKey = () => "canyonDronesV1";
      const drIM = new THREE.InstancedMesh(drGeo, drMat, droneSpecs.length);
      const idM = new THREE.Matrix4();
      for (let i = 0; i < droneSpecs.length; i++) {
        drIM.setMatrixAt(i, idM);
        aDr[i * 4 + 0] = droneSpecs[i].phase;
        aDr[i * 4 + 1] = droneSpecs[i].speed;
        aDr[i * 4 + 2] = droneSpecs[i].laneSide;
        aDr[i * 4 + 3] = droneSpecs[i].alt;
      }
      drGeo.setAttribute("aDr", new THREE.InstancedBufferAttribute(aDr, 4));
      drIM.instanceMatrix.needsUpdate = true;
      drIM.frustumCulled = false;
      addRim(drIM, 0, midGroup);
    }

    // Instanced Organic Multi-Lobe Canyon Trees (softer, fuller crowns than stacked cones; 1 draw call!)
    const treeGeo = (() => {
      const parts = [];
      const addPart = (geo, r, g, b) => {
        const gNon = geo.index ? geo.toNonIndexed() : geo;
        gNon.deleteAttribute("uv");
        const n = gNon.attributes.position.count;
        const cArr = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { cArr[i * 3] = r; cArr[i * 3 + 1] = g; cArr[i * 3 + 2] = b; }
        gNon.setAttribute("color", new THREE.BufferAttribute(cArr, 3));
        parts.push(gNon);
      };
      addPart(new THREE.CylinderGeometry(0.14, 0.26, 3.3, 6).translate(0, 1.65, 0), 0.40, 0.30, 0.22);
      addPart(new THREE.IcosahedronGeometry(2.15, 1).scale(1.12, 0.88, 1.06).translate(0, 4.4, 0), 0.22, 0.43, 0.20);
      addPart(new THREE.IcosahedronGeometry(1.55, 1).scale(1.05, 0.85, 1.05).translate(1.15, 4.9, -0.65), 0.27, 0.50, 0.23);
      addPart(new THREE.IcosahedronGeometry(1.45, 1).scale(1.08, 0.82, 1.02).translate(-1.05, 5.1, 0.72), 0.30, 0.54, 0.25);
      addPart(new THREE.IcosahedronGeometry(1.25, 1).scale(1.0, 0.86, 1.0).translate(0.15, 6.0, 0.20), 0.33, 0.57, 0.27);
      return mergeGeometries(parts);
    })();
    const cutTreeMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.02,
    }), "canyonTree", kU);
    {
      const prev = cutTreeMat.onBeforeCompile;
      cutTreeMat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uNight = cityU.uNight;
        sh.uniforms.uTime = cityU.uTime;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nuniform float uTime;")
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            // Gentle shared-breeze crown sway (calm slow motion, never frantic)
            float crownK = smoothstep(2.4, 5.8, position.y);
            float ph = instanceMatrix[3].x * 0.11 + instanceMatrix[3].z * 0.11;
            transformed.x += sin(uTime * 0.75 + ph) * 0.11 * crownK;
            transformed.z += cos(uTime * 0.60 + ph * 1.3) * 0.09 * crownK;`);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uNight;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            // Faint warm lamp-lit foliage tint at night so canyon trees aren't dead black silhouettes
            totalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 0.78, 0.50) * 0.11 * uNight;`);
      };
      cutTreeMat.customProgramCacheKey = () => "canyonTreeV3";
    }
    const cutTreeIM = new THREE.InstancedMesh(treeGeo, cutTreeMat, Math.max(1, treeTransforms.length));
    {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
      const p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
      for (let i = 0; i < treeTransforms.length; i++) {
        const [x, y, z, sc, ry, h, yFlat = 1.0] = treeTransforms[i];
        p.set(x, y, z); eu.set(0, ry, 0); q.setFromEuler(eu);
        s.set(sc * (yFlat < 0.9 ? 1.15 : 1.0), sc * (0.94 + h * 0.14) * yFlat, sc * (yFlat < 0.9 ? 1.15 : 1.0));
        m.compose(p, q, s);
        cutTreeIM.setMatrixAt(i, m);
        c.setRGB(0.92 + h * 0.14, 0.94 + (1 - h) * 0.12, 0.88 + h * 0.12);
        cutTreeIM.setColorAt(i, c);
      }
      cutTreeIM.instanceMatrix.needsUpdate = true;
      cutTreeIM.instanceColor.needsUpdate = true;
      addRim(cutTreeIM, 0, midGroup);
    }

    // Instanced Canyon Lamp Globes (1 draw call, calm warm night glow)
    const lampGlobeGeo = (() => {
      const b = makeVCBuilder();
      b.addPrism(0, -0.22, 0.0, 0, 0.14, 0.26, 8, 1, 1, 1, false, true);
      b.addPrism(0, 0.0, 0.22, 0, 0.26, 0.14, 8, 1, 1, 1, true, false);
      return b.finish();
    })();
    const cutLampMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0xeee4d2, roughness: 0.35, metalness: 0.04,
    }), "canyonLampHead", kU);
    {
      const prev = cutLampMat.onBeforeCompile;
      cutLampMat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uNight = cityU.uNight;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uNight;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            totalEmissiveRadiance += vec3(1.00, 0.82, 0.50) * mix(0.06, 1.45, uNight);`);
      };
      cutLampMat.customProgramCacheKey = () => "canyonLampHeadV1";
    }
    const cutLampIM = new THREE.InstancedMesh(lampGlobeGeo, cutLampMat, Math.max(1, lampPositions.length));
    {
      const m = new THREE.Matrix4();
      for (let i = 0; i < lampPositions.length; i++) {
        m.makeTranslation(lampPositions[i][0], lampPositions[i][1], lampPositions[i][2]);
        cutLampIM.setMatrixAt(i, m);
      }
      cutLampIM.instanceMatrix.needsUpdate = true;
      addRim(cutLampIM, 0, midGroup);
    }

    // LIVE ANIMATED RIM TRAMS (gliding across the arched Rim Tram Station with smooth platform stops!)
    if (tramSpecs.length > 0) {
      const tramGeo = new THREE.BoxGeometry(9.0, 2.75, 2.55); // sleek tram car aligned along local +X (station tangent)
      const aTram = new Float32Array(tramSpecs.length * 4);
      const tramMat = farLayer(new THREE.MeshStandardMaterial({
        color: 0xe6e4de, roughness: 0.32, metalness: 0.45,
      }), "canyonTram", kU);
      const prevT = tramMat.onBeforeCompile;
      tramMat.onBeforeCompile = (sh, rr) => {
        prevT(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.uniforms.uNight = cityU.uNight;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec4 aTram;\nuniform float uTime;\nvarying vec3 vTrL;")
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            vTrL = position;
            // Smooth cycle: glide in from tunnel (-span), dwell smoothly at station center (0), glide out (+span)
            float cyc = fract(uTime * 0.038 + aTram.x);
            float leg1 = smoothstep(0.02, 0.36, cyc);
            float leg2 = smoothstep(0.60, 0.96, cyc);
            float posAlong = (-1.0 + leg1 + leg2) * aTram.y * aTram.z;
            transformed.x += posAlong + aTram.w;`);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vTrL;\nuniform float uNight;")
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            float winBand = smoothstep(-0.10, 0.05, vTrL.y) * (1.0 - smoothstep(0.78, 0.94, vTrL.y)) * step(abs(vTrL.x), 3.9);
            float strip = smoothstep(0.95, 1.15, abs(vTrL.y));
            totalEmissiveRadiance += vec3(1.00, 0.86, 0.56) * winBand * mix(0.32, 1.25, uNight);
            totalEmissiveRadiance += vec3(0.98, 0.74, 0.38) * strip * 0.18 * uNight;`);
      };
      tramMat.customProgramCacheKey = () => "canyonTramShaderV1";
      const tramIM = new THREE.InstancedMesh(tramGeo, tramMat, tramSpecs.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < tramSpecs.length; i++) {
        const ts = tramSpecs[i];
        const [bx, bz] = ts.cut.toXZ(ts.sTr, ts.tcSt);
        p3.set(bx, ts.yTr, bz);
        eu.set(0, ts.rotY, 0);
        q.setFromEuler(eu);
        m4.compose(p3, q, s3);
        tramIM.setMatrixAt(i, m4);
        aTram[i * 4 + 0] = ts.phase;
        aTram[i * 4 + 1] = ts.span;
        aTram[i * 4 + 2] = ts.dir;
        aTram[i * 4 + 3] = ts.carOff;
      }
      tramGeo.setAttribute("aTram", new THREE.InstancedBufferAttribute(aTram, 4));
      tramIM.instanceMatrix.needsUpdate = true;
      tramIM.frustumCulled = false;
      addRim(tramIM, 0, midGroup);
    }

    // Canyon strolling people (100 walkers gliding smoothly up & down the curving Mall Canyon floor!)
    if (canyonWalkSpecs.length > 0) {
      const body = new THREE.CapsuleGeometry(0.21, 0.98, 3, 8).translate(0, 0.70, 0);
      const head = new THREE.SphereGeometry(0.115, 8, 6).translate(0, 1.62, 0);
      body.deleteAttribute("uv"); head.deleteAttribute("uv");
      const pGeo = mergeGeometries([body, head]);
      const aCW = new Float32Array(canyonWalkSpecs.length * 4);
      const cut0 = RIM_CUTOUTS[0];
      const cwMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 }), "canyonWalkers", kU);
      const prevCW = cwMat.onBeforeCompile;
      cwMat.onBeforeCompile = (sh, rr) => {
        prevCW(sh, rr);
        sh.uniforms.uTime = cityU.uTime;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec4 aCW;\nuniform float uTime;")
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            float cyc = fract(aCW.x + uTime * aCW.y);
            float tri = 1.0 - abs(cyc * 2.0 - 1.0);
            float sW = 6.0 + tri * 182.0;
            float bT = clamp((sW - 32.0) / 160.0, 0.0, 1.0);
            float tcW = ${(cut0.bendSign * 16.0).toFixed(2)} * bT * bT * (3.0 - 2.0 * bT);
            float hwW = 42.0 + 53.0 * pow(max(0.0, 1.0 - sW / 78.0), 2.35);
            float tW = tcW + aCW.z * hwW;
            float rC = ${RG.toFixed(1)} - sW;
            float wx = rC * ${cut0.ux.toFixed(6)} + tW * ${cut0.tx.toFixed(6)};
            float wz = rC * ${cut0.uz.toFixed(6)} + tW * ${cut0.tz.toFixed(6)};
            float bob = abs(sin(uTime * 5.2 + aCW.x * 83.0)) * 0.04;
            transformed = transformed * aCW.w + vec3(wx, ${yProm.toFixed(2)} + bob, wz);`);
      };
      cwMat.customProgramCacheKey = () => "canyonWalkersShaderV1";
      const cwIM = new THREE.InstancedMesh(pGeo, cwMat, canyonWalkSpecs.length);
      const idM = new THREE.Matrix4(), cCol = new THREE.Color();
      const shirt = [0x3b5f8a, 0xa8463c, 0xd9c7a2, 0x4f7a4a, 0x2f2f33, 0xe7e3da, 0x7a5a8c, 0xc98b3a, 0x5b6f7d, 0x8c3f5a];
      const rCCol = rng(3119);
      for (let i = 0; i < canyonWalkSpecs.length; i++) {
        const sp = canyonWalkSpecs[i];
        cwIM.setMatrixAt(i, idM);
        cwIM.setColorAt(i, cCol.setHex(shirt[(rCCol() * shirt.length) | 0]));
        aCW[i * 4 + 0] = sp.phase;
        aCW[i * 4 + 1] = sp.speed;
        aCW[i * 4 + 2] = sp.laneT;
        aCW[i * 4 + 3] = sp.scale;
      }
      pGeo.setAttribute("aCW", new THREE.InstancedBufferAttribute(aCW, 4));
      cwIM.instanceMatrix.needsUpdate = true;
      cwIM.instanceColor.needsUpdate = true;
      cwIM.frustumCulled = false;
      addRim(cwIM, 0, midGroup);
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
      // Keep the entire entrance apron & corners of any rim cutout wide open on the Edgewalk
      for (let c = 0; c < RIM_CUTOUTS.length; c++) {
        const cut = RIM_CUTOUTS[c];
        const daC = Math.abs(Math.atan2(Math.sin(a - cut.aCenter), Math.cos(a - cut.aCenter)));
        if (daC < cut.mouthHalfA[0] * 1.18) { nearFin = true; break; }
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
    const N_ST_RIM = 1200;
    const N_ST_CUT = 180 * RIM_CUTOUTS.length;
    const N_ST = N_ST_RIM + N_ST_CUT;
    const standIM = new THREE.InstancedMesh(personGeo, standMat, N_ST);
    for (let i = 0; i < N_ST_RIM; i++) {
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
    // Lively standing/chatting groups inside every Mall Canyon (entrance plaza, shopfronts, tram concourse)
    let stIdx = N_ST_RIM;
    for (let c = 0; c < RIM_CUTOUTS.length; c++) {
      const cut = RIM_CUTOUTS[c];
      for (let k = 0; k < 180; k++) {
        const sP = 5.0 + rPp() * (cut.depth - 20.0);
        const hw = cut.halfW0(sP) - 3.0;
        const side = rPp() < 0.5 ? -1 : 1;
        // Cluster near entrance pavilions, shopfronts, and tram stairs, avoiding water ribbon (|t| < 4.5)
        const tOff = side * (5.0 + rPp() * Math.max(4.0, hw - 5.5));
        const [px, pz] = cut.toXZ(sP, cut.tCenterAt(sP) + tOff);
        p3.set(px, yProm, pz);
        q.setFromAxisAngle(up, rPp() * PI2);
        const s = 0.9 + rPp() * 0.18;
        m4.compose(p3, q, one.set(s, s, s));
        standIM.setMatrixAt(stIdx, m4);
        standIM.setColorAt(stIdx, col.setHex(shirt[(rPp() * shirt.length) | 0]));
        stIdx++;
      }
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

  const MAX_BALC = Math.max(MAX_SLAB, 5600);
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
      // Populate 3D balconies & planters on the stepped inner apartment walls of any rim cutout within ~620 m
      for (let cIdx = 0; cIdx < RIM_CUTOUTS.length; cIdx++) {
        const cut = RIM_CUTOUTS[cIdx];
        let da = Math.abs(cut.aCenter - pool.lastAng);
        if (da > PI) da = PI2 - da;
        if (da * RG > 620) continue;
        const secCol = secColors[Math.floor((cut.aCenter / PI2) * N_FINS) % N_FINS];
        const fOff = cut.facetOff;
        const nF = cut.nFacets;
        const centerAt = (s) => cut.toXZ(s, cut.tCenterAt(s));

        const populateTierBalcs = (tier, flStart, flEnd) => {
          const ch = tier.chain;
          for (let f = 1; f < nF - 1; f++) {
            const isBack = f >= CANYON_SEG_N && f < CANYON_SEG_N + CANYON_BACK_N;
            const p0 = ch[f], p1 = ch[f + 1];
            const mx = (p0[0] + p1[0]) * 0.5, mz = (p0[1] + p1[1]) * 0.5;
            const segW = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
            const balcW = Math.max(2.0, segW - 0.36);
            const sGuess = isBack ? cut.depth * 0.65
              : (f < CANYON_SEG_N ? ((f + 0.5) / CANYON_SEG_N) * cut.depth : ((nF - 0.5 - f) / CANYON_SEG_N) * cut.depth);
            const [rx, rz] = centerAt(sGuess);
            const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
            let nx = -dz, nz = dx;
            const nl = Math.hypot(nx, nz) || 1;
            nx /= nl; nz /= nl;
            if (nx * (rx - mx) + nz * (rz - mz) < 0) { nx = -nx; nz = -nz; }
            const rotY = Math.atan2(-nz, nx);
            _eu.set(0, rotY, 0);
            _q.setFromEuler(_eu);
            const tx = fOff + f;
            const seedX = tx + 5000;

            for (let fl = flStart; fl < flEnd; fl++) {
              if (!cutIsHomeFloor(fl)) continue;
              if (isBack && fl < 8) continue;
              const idx = (fl * CUT_TEX_W + tx) * 4;
              const balcType = cutLayoutData[idx + 1];
              if (balcType === 0 || cutLayoutData[idx + 2] === 4) continue;
              const depth = balcType === 2 ? 2.2 : 1.5;
              const y = yProm + fl * FLOOR_H;
              const hCol = rimHash01(seedX, fl, 401);

              if (pool.nSlab < MAX_BALC) {
                _p.set(mx - 0.12 * nx, y, mz - 0.12 * nz);
                _s.set(depth + 0.12, 1.0, balcW);
                _m4.compose(_p, _q, _s);
                balcSlabIM.setMatrixAt(pool.nSlab, _m4);
                _c.copy(_warmSlab).lerp(_warmStone, hCol * 0.45);
                balcSlabIM.setColorAt(pool.nSlab, _c);
                pool.nSlab++;
              }
              if (pool.nRail < MAX_BALC) {
                _p.set(mx - 0.02 * nx, y + 0.26, mz - 0.02 * nz);
                _s.set(depth + 0.02, 1.0, balcW);
                _m4.compose(_p, _q, _s);
                balcRailIM.setMatrixAt(pool.nRail, _m4);
                _c.copy(_railBase).lerp(secCol, 0.18);
                balcRailIM.setColorAt(pool.nRail, _c);
                pool.nRail++;
              }
              if (pool.nGlass < MAX_BALC) {
                _p.set(mx - 0.02 * nx, y + 0.26, mz - 0.02 * nz);
                _s.set(depth + 0.02, 1.0, balcW);
                _m4.compose(_p, _q, _s);
                balcGlassIM.setMatrixAt(pool.nGlass, _m4);
                pool.nGlass++;
              }
              if (pool.nPlant < MAX_BALC) {
                const pOff = depth - 0.30;
                _p.set(mx + pOff * nx, y + 0.26, mz + pOff * nz);
                _s.set(1.0, 1.0, balcW - 0.14);
                _m4.compose(_p, _q, _s);
                planterIM.setMatrixAt(pool.nPlant, _m4);
                _c.copy(_leafA).lerp(_leafB, rimHash01(seedX, fl, 409));
                planterIM.setColorAt(pool.nPlant, _c);
                pool.nPlant++;
              }
            }
          }
        };
        populateTierBalcs(cut.tiers[1], 10, 20);
        populateTierBalcs(cut.tiers[2], 20, CUT_CEIL_FL);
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
    cutoutFloorAt,
    rotundaFloorAt,
    cutouts: RIM_CUTOUTS.map((c) => ({
      id: c.id, kind: c.kind, aCenter: c.aCenter, a0: c.a0, a1: c.a1,
      depth: c.depth, wallSegs: c.wallSegs,
    })),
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

      // Near detail pool within ~650 m of outer rim wall (covers full 225 m canyon depth too!)
      const wantNear = !lodFar && camR > RG - 320 && (nearOn ? distToRim < 720 : distToRim < 650);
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
