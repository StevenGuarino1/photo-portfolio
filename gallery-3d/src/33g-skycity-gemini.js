  // Gemini's sky city, round 2 + street fix: procedural road network (tensor field, road graph,
  // faces -> lots). From AI Studio 2026-12-05; ?city=gemini. Renamed *G.
// ---------- The sky city ----------
  // Procedural urban layout built road-graph-first:
  //   1) Tensor field (Chen et al. 2008): rim-parallel, landmark radial pulls,
  //      topographic contour following, district grids, and organic curl noise.
  //   2) Backbone arterials & border boulevards + 4-wave road-seeded RK2
  //      streamlines (collectors 14 m, locals 9 m, cross-streets 9 m, Old
  //      Quarter alleys 5 m) -> planarized & stub-pruned into
  //      C.roads = { nodes: [[u, v], ...], edges: [[a, b, width, cls], ...] }.
  //   3) Road-elevation smoothing & terrain grading baked into C.H(u, v).
  //   4) Half-edge planar face extraction -> width-aware polygon insetting ->
  //      recursive oriented-bounding-box (OBB) lot splitting -> rectangular &
  //      true extruded irregular-footprint buildings.

  function buildSkyCityG(env) {
    const tBuild0 = performance.now();
    const { R, farLayer, hzHeight } = env;
    const C = (() => {
      const bx = -3400 + 19, bz = -600 - 31, bl = Math.hypot(bx, bz);
      const x = -19 + (bx / bl) * 15000, z = 31 + (bz / bl) * 15000;
      let top = -Infinity;
      for (let a = 0; a < Math.PI * 2; a += 0.3) for (const rr of [0, 800, 1600]) top = Math.max(top, hzHeight(x + Math.cos(a) * rr, z + Math.sin(a) * rr));
      return { x, y: Math.max(4000, top + 1300), z, R: 1500 };
    })();
    const S = C.R / 360;
    // (Claude 12-08, mound round stage 1) The deck grows to RG 2500 m (5 km across). C.R stays 1500 = the old
    // layout's radius (its filler districts go in stage 2). Ground inside C.R is untouched, so Steven's district
    // (Sky Well, Well Tower apartment, Wedge pad, core towers) does not move. Outside C.R the new land falls away
    // MH metres to the lip (snow-globe mound, held level under the kept district).
    C.RG = 2500; C.MH = 320; C.lipY = -C.MH;
    const moundY = (r) => {
      if (r <= C.R) return 0;
      const t = Math.min(1, (r - C.R) / (C.RG - C.R));
      return -C.MH * t * t * (3 - t) * 0.5; // flat where it meets the old ground
    };
    C.moundY = moundY;
    // (Claude 12-08, stage 2) Old filler districts off (Steven: scrap them); ?filler=1 brings them back.
    C.clear = !/[?&]filler=1/.test(location.search);
    // (Round 42) Crown District on by default; ?crown=0 restores the old Seven Spires centre for A/B tests.
    const USE_CROWN = !/[?&]crown=0/.test(location.search);
    C.useCrown = USE_CROWN;
    C.domeH = 1420; // dome height over the lip: top stays at +1.1 km over the centre, ~400 m clear over the 700 m spire
    const kU = { value: 16 };
    const root = new THREE.Group();
    root.position.set(C.x, C.y, C.z);
    root.userData.keep = true;
    const parts = [];
    const add = (mesh, order, parent = root) => {
      mesh.frustumCulled = false;
      mesh.userData.order = order; // 0 solid, 1 glass
      if (C.addOff) return mesh; // (stage 2) a cleared landmark: made (its materials still update), not shown
      parent.add(mesh);
      parts.push(mesh);
      return mesh;
    };

    // ---------- Coordinate Frame & Helpers ----------
    const D = new THREE.Vector2(-19 - C.x, 31 - C.z).normalize(); // +u toward the gallery (Gate)
    const P = new THREE.Vector2(-D.y, D.x);                       // +v 90 deg CCW across
    const toXZ = (u, v) => [D.x * u + P.x * v, D.y * u + P.y * v];
    C.D = D; C.P = P;
    const cityU = { uCityHour: WX.U.cityHour, uNight: { value: 0 }, uTime: { value: 0 }, uD: { value: D }, uP: { value: P }, uYou: { value: new THREE.Vector4(0, 0, 0, 0) }, uTowerEye: { value: new THREE.Vector3(1e9, 1e9, 0) } };
    C.cityU = cityU;
    const DEG = Math.PI / 180;
    const pol = (deg, r) => [Math.cos(deg * DEG) * r, Math.sin(deg * DEG) * r];
    const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    const e1 = (a) => [Math.cos(a), Math.sin(a)];
    const e2 = (a) => [-Math.sin(a), Math.cos(a)];

    // Deterministic smooth 2D value noise for organic tensor curl & variation
    const hash2 = (ix, iy) => {
      let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const noise2 = (x, y) => {
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = x - ix, fy = y - iy;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = hash2(ix, iy), b = hash2(ix + 1, iy);
      const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
    const fbm2 = (x, y) => noise2(x, y) * 0.65 + noise2(x * 2.07 + 13.7, y * 2.07 - 9.2) * 0.35;

    // ---------- Fixed Landmarks, Rim Skyway & Canal ----------
    const PLAZA = 190;
    const AV = 24;
    const HILL = { c: [-891, 125], r0: 110, r1: 480, top: 64 };
    const OLDHILL = { c: [485, 875], r: 340, top: 40 };
    const BOWL = { c: [-468, -599], r0: 120, r1: 420, depth: 46 };
    // Organic Sky Well canyon mouth (~2.67x area of old r=160 circle; smooth irregular silhouette)
    // (Claude 12-08) Moved ~140 m out along the NW ridge (was c [-515, 855], ~600 m across, touching Downtown) and
    // reshaped to an oval lying along the ridge (~440 x 360 m) with a gently organic edge. Everything (shaft, hull
    // hole, glass floor, plaza ring, the apartment on its rim) is built from WELL.c + wellR.
    const WELL = { c: [-587.1, 977.2], r: 200, ro: 203.5 };
    const WELL_PHI = Math.atan2(977.2, -587.1); // the ridge direction
    const wellR = (a) => {
      const ca = Math.cos(a - WELL_PHI) / 220, sa = Math.sin(a - WELL_PHI) / 180;
      return 1 / Math.sqrt(ca * ca + sa * sa) + 10 * Math.sin(3 * a + 0.7) + 6 * Math.cos(5 * a - 0.4);
    };
    const wellRo = (a) => wellR(a) + 3.5;
    const wellMargin = (u, v) => {
      const du = u - WELL.c[0], dv = v - WELL.c[1];
      return Math.hypot(du, dv) - wellR(Math.atan2(dv, du));
    };
    const wellPtUV = (a, off = 0) => {
      const rr = wellR(a) + off;
      return [WELL.c[0] + Math.cos(a) * rr, WELL.c[1] + Math.sin(a) * rr];
    };
    const wellGLSL = `
      float wellR(float a) {
        float ca = cos(a - ${WELL_PHI.toFixed(6)}) / 220.0, sa = sin(a - ${WELL_PHI.toFixed(6)}) / 180.0;
        return 1.0 / sqrt(ca * ca + sa * sa) + 10.0 * sin(3.0 * a + 0.7) + 6.0 * cos(5.0 * a - 0.4);
      }
      float wellMarginXZ(vec2 p) {
        vec2 uv = vec2(dot(p, vec2(${D.x.toFixed(6)}, ${D.y.toFixed(6)})), dot(p, vec2(${P.x.toFixed(6)}, ${P.y.toFixed(6)}))) - vec2(${WELL.c[0].toFixed(2)}, ${WELL.c[1].toFixed(2)});
        return length(uv) - wellR(atan(uv.y, uv.x));
      }`;
    C.wellR = wellR; C.wellMargin = wellMargin; C.wellPtUV = wellPtUV;
    // (stage 2) kept-zone distance in GLSL (needs wellGLSL first); < 0 inside Downtown + 150 m round the Sky Well
    const keepGLSL = `
      float keepDXZ(vec2 p) {
        vec2 uv = vec2(dot(p, vec2(${D.x.toFixed(6)}, ${D.y.toFixed(6)})), dot(p, vec2(${P.x.toFixed(6)}, ${P.y.toFixed(6)})));
        float th = atan(uv.y, uv.x);
        float rd = 635.0 + 32.0 * sin(3.0 * th + 0.7) + 14.0 * sin(5.0 * th) + 30.0;
        return min(length(uv) - rd, wellMarginXZ(p) - 25.0); // (Claude 12-08) well buffer 150 -> 25 m: the city reaches the rim
      }`;
    const GTOWER = { c: [-1148, 351] };
    const MUSEUM = { c: [1009, -788] };
    const PADS = [pol(274, 1200), pol(287, 1215), pol(300, 1195)];
    const RIM = { r0: C.R - 78, r1: C.R - 62 }; // 1422..1438
    const RIMK = [
      [0, 12], [25, 12], [40, 0], [54, 0], [68, 12],
      [148, 12], [163, 0], [176, 0], [190, -12], [250, -12],
      [263, 0], [276, 0], [290, 10], [304, 10], [316, 0], [328, 0], [342, 12], [360, 12],
    ];
    const hR = (th) => {
      let d = (th / DEG) % 360;
      if (d < 0) d += 360;
      for (let i = 0; i + 1 < RIMK.length; i++) {
        const [a0, h0] = RIMK[i], [a1, h1] = RIMK[i + 1];
        if (d <= a1) return h0 + (h1 - h0) * sm((d - a0) / (a1 - a0));
      }
      return 12;
    };
    const inRim = (u, v) => { const r = Math.hypot(u, v); return r >= RIM.r0 && r < RIM.r1; };
    C.hR = hR; C.RIM = RIM; C.inRim = inRim;

    // Canal polyline (from Plaza to organic Sky Well culvert)
    const CANAL = [pol(112, PLAZA), pol(106, 360), pol(118, 520), pol(113, 650)];
    {
      const [px, py] = CANAL[CANAL.length - 1], ca = Math.atan2(py - WELL.c[1], px - WELL.c[0]);
      CANAL.push(wellPtUV(ca, 17.5));
    }
    const CANAL_W = 7;
    C.canalW = CANAL_W;
    const segDist = (u, v, pts) => {
      let best = Infinity;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
        const k = d2 > 1e-6 ? Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / d2)) : 0;
        best = Math.min(best, Math.hypot(u - ax - dx * k, v - ay - dy * k));
      }
      return best;
    };
    C.canalD = (u, v) => segDist(u, v, CANAL);

    const rD = (th) => 635 + 32 * Math.sin(3 * th + 0.7) + 14 * Math.sin(5 * th);
    const rO = (th) => {
      const d = angDiff(th, 121 * DEG);
      return 1075 + 32 * Math.sin(2 * th + 1) + 14 * Math.sin(5 * th + 2) + 235 * Math.exp(-((d / 0.30) ** 2));
    };
    C.rO = rO;

    // Districts & elevation levels
    const LEVEL = { gate: 0, old: 34, canal: 0, terr: 32, works: -18, harb: -14, park: 12 };
    const SEAM = 11;
    const DOWN = { id: "down", name: "Downtown", tones: [0xb9b2a6, 0x8e959c, 0xcfc7b6, 0x6f767d, 0x9aa3a8, 0x7d8a96], park: 0.05, lotArea: 2200, minW: 26, fl: [8, 22] };
    const DIST = [
      { id: "gate",  name: "Gate Quarter",    a0: -30, a1: 30,  tones: [0xd6cbb6, 0xc9b79c, 0xe2dccf, 0xb8a58b], park: 0.10, lotArea: 1150, minW: 19, fl: [2, 5] },
      { id: "old",   name: "Old Quarter",     a0: 30,  a1: 92,  tones: [0x9a5b44, 0xb07a52, 0x8a4b3a, 0xc29a6a, 0xa86a4c], park: 0.04, lotArea: 500,  minW: 12, fl: [3, 6] },
      { id: "canal", name: "Canal District",  a0: 92,  a1: 150, tones: [0xe0d6c2, 0xa7b4bd, 0xcbbfa8, 0x8fa2ad], park: 0.08, lotArea: 980,  minW: 17, fl: [4, 8] },
      { id: "terr",  name: "Garden Terraces", a0: 150, a1: 208, tones: [0xeeeae0, 0xded5c0, 0xd2c8b0],             park: 0.16, lotArea: 960,  minW: 18, fl: [3, 7] },
      { id: "works", name: "Engine Works",    a0: 208, a1: 266, tones: [0x5e5650, 0x6e4a3a, 0x4c5054, 0x7a6a5a], park: 0.02, lotArea: 2600, minW: 26, fl: [2, 4] },
      { id: "harb",  name: "Harbour",         a0: 266, a1: 306, tones: [0x6f7d88, 0x8a96a0, 0x5d6b78, 0xa0a8ae], park: 0.02, lotArea: 3000, minW: 28, fl: [2, 3] },
      { id: "park",  name: "Museum Park",     a0: 306, a1: 330, tones: [0xd6cbb6],                               park: 1.0,  lotArea: 2000, minW: 26, fl: [2, 3] },
    ];
    const DIST_BY_ID = Object.fromEntries([DOWN, ...DIST].map((d) => [d.id, d]));
    const angOf = (u, v) => {
      const r = Math.hypot(u, v);
      let a = Math.atan2(v, u) / DEG + 8 * Math.sin(r / 130) + 4 * Math.sin(r / 57 + 1);
      while (a < -30) a += 360;
      while (a >= 330) a -= 360;
      return a;
    };
    const district = (u, v) => {
      const r = Math.hypot(u, v), th = Math.atan2(v, u);
      if (r < PLAZA) return "plaza";
      if (r < rD(th)) return "down";
      const a = angOf(u, v);
      for (const d of DIST) if (a >= d.a0 && a < d.a1) return d.id;
      return "gate";
    };
    C.district = district;

    const outerLevel = (a) => {
      let sw = 0, sl = 0, park = 0;
      for (const d of DIST) for (const off of [-360, 0, 360]) {
        const a0 = d.a0 + off, a1 = d.a1 + off;
        const w = sm((a - (a0 - SEAM)) / (2 * SEAM)) * (1 - sm((a - (a1 - SEAM)) / (2 * SEAM)));
        if (w > 0) { sw += w; sl += w * LEVEL[d.id]; if (d.id === "park") park += w; }
      }
      return sw ? [sl / sw, park / sw] : [0, 0];
    };
    const Hbase = (u, v) => {
      const r = Math.hypot(u, v), th = Math.atan2(v, u);
      const [lv, parkW] = outerLevel(angOf(u, v));
      const out = sm((r - (rD(th) - 90)) / 220);
      let h = lv * out;
      h += 8 * Math.sin(u / 135 + 1) * Math.cos(v / 170) * parkW * out;
      const dh = Math.hypot(u - HILL.c[0], v - HILL.c[1]);
      if (dh < HILL.r1) h += HILL.top * sm((HILL.r1 - dh) / (HILL.r1 - HILL.r0));
      const doh = Math.hypot(u - OLDHILL.c[0], v - OLDHILL.c[1]);
      if (doh < OLDHILL.r) h += OLDHILL.top * sm((OLDHILL.r - doh) / (OLDHILL.r * 0.85));
      const db = Math.hypot(u - BOWL.c[0], v - BOWL.c[1]);
      if (db < BOWL.r1) h -= BOWL.depth * sm((BOWL.r1 - db) / (BOWL.r1 - BOWL.r0));
      h *= sm((wellMargin(u, v) - 52) / 70);
      if (u > 900 && Math.abs(v) < 60) h *= sm((Math.abs(v) - 30) / 30);
      h *= 1 - sm((r - 1255) / 155);
      return h;
    };
    const gradH = (u, v) => {
      const e = 8;
      return [(Hbase(u + e, v) - Hbase(u - e, v)) / (2 * e), (Hbase(u, v + e) - Hbase(u, v - e)) / (2 * e)];
    };

    const HEARTS = [
      { id: "gateSq",    c: [915, 0],     r: 42,  pull: 240, w: 1.5 },
      { id: "oldCrown",  c: [485, 875],   r: 36,  pull: 240, w: 1.8 },
      { id: "oldMarket", c: [640, 490],   r: 28,  pull: 190, w: 1.3 },
      { id: "canalSq",   c: [-260, 560],  r: 30,  pull: 180, w: 1.2 },
      { id: "well",      c: WELL.c,       r: 305, pull: 420, w: 2.8 },
      { id: "clock",     c: HILL.c,       r: 72,  pull: 290, w: 2.2 },
      { id: "gardenT",   c: GTOWER.c,     r: 36,  pull: 170, w: 1.2 },
      { id: "engine",    c: BOWL.c,       r: 175, pull: 310, w: 2.4 },
      { id: "foundry",   c: [-860, -640], r: 34,  pull: 200, w: 1.3 },
      { id: "harbSq",    c: [280, -960],  r: 38,  pull: 210, w: 1.3 },
      { id: "museum",    c: MUSEUM.c,     r: 92,  pull: 230, w: 1.6 },
    ];

    // ---------- Tensor Field (Chen et al. 2008) ----------
    const tensorAt = (u, v) => {
      let a = 0, b = 0;
      const addT = (theta, w) => { a += w * Math.cos(2 * theta); b += w * Math.sin(2 * theta); };
      const r = Math.hypot(u, v), th = Math.atan2(v, u);
      const nLow = (fbm2(u / 340 + 4.1, v / 340 - 2.3) - 0.5) * 2;
      const nMed = (fbm2(u / 160 - 7.3, v / 160 + 5.9) - 0.5) * 2;
      const dn = district(u, v);

      if (dn === "down" || dn === "plaza") addT(nLow * 0.20, 1.4);
      else if (dn === "old") addT(38 * DEG + nLow * 0.62 + nMed * 0.38, 1.15);
      else if (dn === "canal") addT(115 * DEG + nLow * 0.25, 1.3);
      else if (dn === "terr") addT(172 * DEG + nLow * 0.32, 0.8);
      else if (dn === "works") addT(42 * DEG + nLow * 0.14, 1.35);
      else if (dn === "harb") addT(-8 * DEG + nLow * 0.10, 1.6);
      else if (dn === "park") addT(322 * DEG + nLow * 0.50, 1.0);
      else addT(nLow * 0.22, 1.3);

      const rimW = sm((r - 1040) / 340) * 2.0;
      if (rimW > 0.01) addT(th + Math.PI / 2, rimW);
      if (r < 420) addT(th, Math.exp(-((r - 190) ** 2) / (2 * 130 * 130)) * 1.35);

      const [gu, gv] = gradH(u, v);
      const slope = Math.hypot(gu, gv);
      if (slope > 0.025) {
        const contourAng = Math.atan2(-gu, gv);
        const cw = Math.min(2.5, (slope - 0.025) * (dn === "terr" ? 18 : dn === "old" ? 11 : 7));
        addT(contourAng, cw);
      }

      for (const H2 of HEARTS) {
        const du = u - H2.c[0], dv = v - H2.c[1], d = Math.hypot(du, dv);
        if (d < 1e-3 || d > H2.pull * 2.2) continue;
        addT(Math.atan2(dv, du), H2.w * Math.exp(-(d * d) / (2 * H2.pull * H2.pull)));
      }

      const len = Math.hypot(a, b);
      const phi = len > 1e-5 ? 0.5 * Math.atan2(b, a) : 0;
      const mx = Math.cos(phi), my = Math.sin(phi);
      return { mx, my, nx: -my, ny: mx };
    };

    // ---------- Procedural Planar Road Graph (C.roads) ----------
    const ROAD_CLS_RANK = { alley: 0, local: 1, collector: 2, arterial: 3 };
    const inForbidden = (u, v, margin = 0) => {
      const r = Math.hypot(u, v);
      if (r < PLAZA - 8 - margin || r > 1372 + margin) return true;
      if (wellMargin(u, v) < 42 - margin) return true;
      if (Math.hypot(u - BOWL.c[0], v - BOWL.c[1]) < 168 - margin) return true;
      if (Math.hypot(u - HILL.c[0], v - HILL.c[1]) < 62 - margin) return true;
      if (Math.hypot(u - MUSEUM.c[0], v - MUSEUM.c[1]) < 80 - margin) return true;
      if (Math.hypot(u - GTOWER.c[0], v - GTOWER.c[1]) < 34 - margin) return true;
      for (const p of PADS) if (Math.hypot(u - p[0], v - p[1]) < 60 - margin) return true;
      return false;
    };

    const roadGen = (() => {
      const r = rng(2026);
      const rawSegs = []; // { ax, ay, bx, by, ux, uy, len, w, cls }
      const GCELL = 28;
      const segGrid = new Map();
      const gk = (ix, iy) => ix * 8192 + iy;

      const addRawSeg = (ax, ay, bx, by, w, cls) => {
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
        if (len < 2) return -1;
        const id = rawSegs.length;
        rawSegs.push({ ax, ay, bx, by, ux: dx / len, uy: dy / len, len, w, cls });
        const i0 = Math.floor((Math.min(ax, bx) - 2) / GCELL), i1 = Math.floor((Math.max(ax, bx) + 2) / GCELL);
        const j0 = Math.floor((Math.min(ay, by) - 2) / GCELL), j1 = Math.floor((Math.max(ay, by) + 2) / GCELL);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const k = gk(i, j);
          let arr = segGrid.get(k);
          if (!arr) segGrid.set(k, (arr = []));
          arr.push(id);
        }
        return id;
      };
      const addPolyline = (pts, w, cls, closed = false) => {
        const n = closed ? pts.length : pts.length - 1;
        for (let i = 0; i < n; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          addRawSeg(a[0], a[1], b[0], b[1], w, cls);
        }
      };
      const sampleCurve = (p0, p1, p2, p3, steps) => {
        const out = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, mt = 1 - t;
          out.push([
            mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0],
            mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1],
          ]);
        }
        return out;
      };
      const circlePts = (cx, cy, rad, n) => Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
      });

      // --- Pass A: Iconic Backbone Arterials, Rings & Border Boulevards ---
      addPolyline(circlePts(0, 0, PLAZA - 4, 48), 24, "arterial", true);
      addPolyline(Array.from({ length: 84 }, (_, i) => { const a = (i / 84) * Math.PI * 2; const rr = rD(a); return [Math.cos(a) * rr, Math.sin(a) * rr]; }), 22, "arterial", true);
      addPolyline(Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * Math.PI * 2; const rr = rO(a); return [Math.cos(a) * rr, Math.sin(a) * rr]; }), 22, "arterial", true);
      addPolyline(circlePts(0, 0, 1368, 128), 14, "collector", true);

      // Grand Avenue & Gate Square
      addPolyline([[RIM.r0 - 2, 0], [1185, 0], [915, 0], [635, 0], [PLAZA - 4, 0]], 24, "arterial");
      addPolyline(circlePts(915, 0, 34, 24), 16, "collector", true);

      // North Spine: Plaza -> Clock Tower Hill -> Garden Tower -> Rim J2
      addPolyline(sampleCurve(pol(174, PLAZA - 4), [-460, 50], [-740, 20], [-810, 185], 16), 24, "arterial");
      addPolyline(sampleCurve([-810, 185], [-920, 290], [-1080, 290], pol(169, RIM.r0 + 2), 16), 22, "arterial");
      addPolyline(circlePts(HILL.c[0], HILL.c[1], 76, 30), 14, "collector", true);
      addPolyline(sampleCurve([-810, 185], [-820, 155], [-818, 132], [HILL.c[0] + 76, HILL.c[1]], 8), 14, "collector");
      addPolyline(sampleCurve([HILL.c[0] - 58, HILL.c[1] - 48], [-980, -30], [-1045, -120], pol(194, rO(194 * DEG)), 12), 14, "collector");

      // Old Quarter Spine: Gate Square -> Lower Market -> Old Hill -> Rim J1
      addPolyline(sampleCurve([915, 0], [820, 240], [720, 390], [640, 490], 12), 22, "arterial");
      addPolyline(sampleCurve([640, 490], [560, 620], [520, 740], [485, 875], 12), 20, "arterial");
      addPolyline(sampleCurve([485, 875], [640, 990], [800, 1080], pol(47, RIM.r0 + 2), 12), 20, "arterial");
      addPolyline(sampleCurve(pol(42, PLAZA - 4), [330, 280], [470, 395], [640, 490], 10), 18, "arterial");
      addPolyline(circlePts(485, 875, 32, 20), 12, "collector", true);

      // Canal Quays & Sky Well Ring
      for (const sgn of [-1, 1]) {
        const qPts = CANAL.map((p, i) => {
          const prev = CANAL[Math.max(0, i - 1)], next = CANAL[Math.min(CANAL.length - 1, i + 1)];
          const dx = next[0] - prev[0], dy = next[1] - prev[1], l = Math.hypot(dx, dy) || 1;
          return [p[0] - (dy / l) * sgn * 16.5, p[1] + (dx / l) * sgn * 16.5];
        });
        addPolyline(qPts, 14, "collector");
      }
      addPolyline(Array.from({ length: 64 }, (_, i) => wellPtUV((i / 64) * Math.PI * 2, 50)), 16, "collector", true);
      addPolyline([wellPtUV(122 * DEG, 50), pol(122, 1368)], 16, "collector");
      addPolyline([wellPtUV(96 * DEG, 50), pol(98, rO(98 * DEG))], 14, "collector");
      addPolyline([wellPtUV(150 * DEG, 50), pol(148, rO(148 * DEG))], 14, "collector");

      // Engine Canyon & Core Overlook Loop
      addPolyline(sampleCurve(pol(232, PLAZA - 4), [-240, -290], [-300, -370], [-355, -455], 10), 20, "arterial");
      addPolyline(circlePts(BOWL.c[0], BOWL.c[1], 182, 40), 16, "collector", true);
      addPolyline(sampleCurve([BOWL.c[0] - 135, BOWL.c[1] - 122], [-720, -760], [-860, -640], pol(222, 1368), 14), 18, "arterial");

      // Museum Park & Harbour Drive
      addPolyline(sampleCurve([915, 0], [920, -260], [875, -520], [895, -720], 14), 22, "arterial");
      addPolyline(sampleCurve([895, -720], [720, -860], [500, -960], [280, -960], 14), 22, "arterial");
      addPolyline(sampleCurve([280, -960], [160, -985], [60, -1080], pol(270, RIM.r0 + 2), 14), 22, "arterial");
      addPolyline(sampleCurve([895, -720], [980, -840], [1050, -890], pol(322, RIM.r0 + 2), 10), 18, "arterial");
      addPolyline(sampleCurve([915, -660], [965, -725], [965, -830], [840, -850], 10), 12, "collector");
      addPolyline(sampleCurve(pol(286, PLAZA - 4), [130, -400], [220, -680], [280, -960], 14), 20, "arterial");

      // District Border Boulevards
      addPolyline(sampleCurve(pol(92, rD(92 * DEG)), [-20, 820], [-30, 1060], pol(92, 1368), 12), 16, "collector");
      addPolyline(sampleCurve(pol(150, rD(150 * DEG)), [-710, 420], [-950, 540], pol(150, 1368), 12), 16, "collector");
      addPolyline(sampleCurve(pol(208, rD(208 * DEG)), [-760, -370], [-990, -510], pol(208, 1368), 12), 16, "collector");
      addPolyline(sampleCurve(pol(266, rD(266 * DEG)), [-60, -830], [-75, -1080], pol(266, 1368), 12), 16, "collector");
      addPolyline(sampleCurve(pol(306, rD(306 * DEG)), [510, -680], [640, -880], pol(306, 1368), 12), 16, "collector");
      addPolyline(sampleCurve(pol(330, rD(330 * DEG)), [720, -400], [960, -540], pol(330, 1368), 12), 16, "collector");

      // --- Pass B: Connected Road-Seeded Streamlines (Angle-Aware Separation!) ---
      const distToSeg = (px, py, s) => {
        const dx = s.bx - s.ax, dy = s.by - s.ay, d2 = dx * dx + dy * dy;
        const k = d2 > 1e-6 ? Math.min(1, Math.max(0, ((px - s.ax) * dx + (py - s.ay) * dy) / d2)) : 0;
        const qx = s.ax + dx * k, qy = s.ay + dy * k;
        return { d: Math.hypot(px - qx, py - qy), qx, qy, k };
      };
      const nearestRoad = (px, py, maxD, skipId, ignoreNear, ignoreR) => {
        const rad = Math.ceil(maxD / GCELL);
        const cx = Math.floor(px / GCELL), cy = Math.floor(py / GCELL);
        let best = { d: Infinity, id: -1, qx: px, qy: py };
        for (let i = cx - rad; i <= cx + rad; i++) for (let j = cy - rad; j <= cy + rad; j++) {
          const arr = segGrid.get(gk(i, j));
          if (!arr) continue;
          for (const id of arr) {
            if (id === skipId) continue;
            const s = rawSegs[id];
            if (ignoreNear && distToSeg(ignoreNear[0], ignoreNear[1], s).d < ignoreR) continue;
            const res = distToSeg(px, py, s);
            if (res.d < best.d) best = { d: res.d, id, qx: res.qx, qy: res.qy };
          }
        }
        return best;
      };
      // Angle-aware separation: ONLY rejects roads that run nearly PARALLEL
      // (|dot| > 0.56). Perpendicular/crossing roads ahead are NEVER blocked here
      // so streamlines run all the way onto them to form real T-junctions!
      const parallelTooClose = (px, py, dx, dy, dSep, skipId, startPt, skipStartR) => {
        const maxD = dSep * 0.66;
        const rad = Math.ceil(maxD / GCELL);
        const cx = Math.floor(px / GCELL), cy = Math.floor(py / GCELL);
        for (let i = cx - rad; i <= cx + rad; i++) for (let j = cy - rad; j <= cy + rad; j++) {
          const arr = segGrid.get(gk(i, j));
          if (!arr) continue;
          for (const id of arr) {
            if (id === skipId) continue;
            const s = rawSegs[id];
            if (startPt && skipStartR > 0 && distToSeg(startPt[0], startPt[1], s).d < skipStartR) continue;
            const align = Math.abs(dx * s.ux + dy * s.uy);
            if (align < 0.56) continue;
            if (distToSeg(px, py, s).d < maxD) return true;
          }
        }
        return false;
      };
      const crossesExisting = (ax, ay, bx, by, skipId, ignoreNear, ignoreR) => {
        const i0 = Math.floor((Math.min(ax, bx) - 2) / GCELL), i1 = Math.floor((Math.max(ax, bx) + 2) / GCELL);
        const j0 = Math.floor((Math.min(ay, by) - 2) / GCELL), j1 = Math.floor((Math.max(ay, by) + 2) / GCELL);
        let bestT = 2, hit = null;
        const r1x = bx - ax, r1y = by - ay;
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const arr = segGrid.get(gk(i, j));
          if (!arr) continue;
          for (const id of arr) {
            if (id === skipId) continue;
            const s = rawSegs[id];
            if (ignoreNear && distToSeg(ignoreNear[0], ignoreNear[1], s).d < ignoreR) continue;
            const s1x = s.bx - s.ax, s1y = s.by - s.ay;
            const den = r1x * s1y - r1y * s1x;
            if (Math.abs(den) < 1e-6) continue;
            const qpx = s.ax - ax, qpy = s.ay - ay;
            const t = (qpx * s1y - qpy * s1x) / den;
            const u = (qpx * r1y - qpy * r1x) / den;
            if (t > 0.01 && t <= 1.0 && u >= -0.03 && u <= 1.03 && t < bestT) {
              bestT = t;
              hit = [ax + r1x * t, ay + r1y * t];
            }
          }
        }
        return hit;
      };

      const dSepFor = (u, v, cls) => {
        const dn = district(u, v);
        if (cls === "collector") return dn === "old" ? 120 : dn === "park" ? 210 : dn === "works" || dn === "harb" ? 195 : 160;
        if (cls === "alley") return 34;
        if (dn === "down") return 88;
        if (dn === "old") return 50;
        if (dn === "canal") return 76;
        if (dn === "terr") return 78;
        if (dn === "works") return 120;
        if (dn === "harb") return 130;
        if (dn === "park") return 9999;
        return 82;
      };

      const pickDir = (u, v, prevDx, prevDy) => {
        const tf = tensorAt(u, v);
        const dMaj = Math.abs(tf.mx * prevDx + tf.my * prevDy);
        const dMin = Math.abs(tf.nx * prevDx + tf.ny * prevDy);
        let dx = dMin > dMaj ? tf.nx : tf.mx;
        let dy = dMin > dMaj ? tf.ny : tf.my;
        if (dx * prevDx + dy * prevDy < 0) { dx = -dx; dy = -dy; }
        return [dx, dy];
      };

      // Trace one connected street starting directly ON a parent road until it hits another road
      const traceFromRoad = (su, sv, initDx, initDy, cls, width, maxSteps, parentId, deadEndChance) => {
        const dSep0 = dSepFor(su + initDx * 14, sv + initDy * 14, cls);
        if (dSep0 > 1000) return false;
        if (cls === "alley" && district(su + initDx * 10, sv + initDy * 10) !== "old") return false;
        if (inForbidden(su + initDx * 14, sv + initDy * 14)) return false;

        const step = cls === "alley" ? 11 : cls === "local" ? 16 : 22;
        const startPt = [su, sv];
        // Check we're not launching right alongside an existing parallel street
        if (parallelTooClose(su + initDx * step * 1.1, sv + initDy * step * 1.1, initDx, initDy, dSep0, parentId, startPt, 8)) return false;

        const pts = [[su, sv]];
        let u = su, v = sv, dx = initDx, dy = initDy;
        let totalL = 0, hitRoad = false;

        for (let k = 0; k < maxSteps; k++) {
          let d2x, d2y;
          if (k === 0) {
            // First step leaves the parent road cleanly at a proper T-junction angle
            d2x = dx; d2y = dy;
          } else {
            const [d1x, d1y] = pickDir(u, v, dx, dy);
            const [mx, my] = pickDir(u + d1x * step * 0.5, v + d1y * step * 0.5, d1x, d1y);
            d2x = mx; d2y = my;
          }
          const nu = u + d2x * step, nv = v + d2y * step;
          dx = d2x; dy = d2y;

          const skipNear = k < 2 ? startPt : null;
          const skipR = step * 1.35;

          // 1) Did we hit another road? -> Clean T-junction!
          const hit = crossesExisting(u, v, nu, nv, k < 2 ? parentId : -1, skipNear, skipR);
          if (hit) {
            const segL = Math.hypot(hit[0] - u, hit[1] - v);
            pts.push(hit);
            totalL += segL;
            hitRoad = true;
            break;
          }

          // 2) Self-intersection guard
          let selfHit = false;
          for (let j = 0; j + 3 < pts.length; j++) {
            if (Math.hypot(nu - pts[j][0], nv - pts[j][1]) < step * 1.1) { selfHit = true; break; }
          }
          if (selfHit) break;

          // 3) District / Canal / Forbidden boundary checks -> try snapping onto nearest road
          const leavingDomain = (cls === "alley" && district(nu, nv) !== "old")
            || (cls === "local" && district(nu, nv) === "park")
            || (cls === "alley" && segDist(nu, nv, CANAL) < CANAL_W + 4)
            || inForbidden(nu, nv);
          if (leavingDomain) {
            const rayHit = crossesExisting(u, v, nu + dx * step * 0.8, nv + dy * step * 0.8, parentId, skipNear, skipR);
            if (rayHit) { pts.push(rayHit); totalL += Math.hypot(rayHit[0] - u, rayHit[1] - v); hitRoad = true; }
            else {
              const snap = nearestRoad(u, v, step * 1.8, parentId, startPt, step * 1.5);
              if (snap.id >= 0 && snap.d < step * 1.75) { pts.push([snap.qx, snap.qy]); totalL += Math.hypot(snap.qx - u, snap.qy - v); hitRoad = true; }
            }
            break;
          }

          // 4) Parallel separation check (ignores parent road near start, ignores perpendicular crossing roads!)
          const dSep = dSepFor(nu, nv, cls);
          if (k >= 1 && parallelTooClose(nu, nv, dx, dy, dSep, parentId, startPt, k < 3 ? step * 1.6 : 0)) {
            // Before stopping, see if we can finish cleanly onto a crossing road right ahead
            const ahead = crossesExisting(u, v, nu + dx * step * 1.6, nv + dy * step * 1.6, parentId, skipNear, skipR);
            if (ahead) { pts.push(ahead); totalL += Math.hypot(ahead[0] - u, ahead[1] - v); hitRoad = true; }
            break;
          }

          pts.push([nu, nv]);
          totalL += step;
          u = nu; v = nv;
        }

        // If loop ended near another road, snap cleanly to finish the T-junction
        if (!hitRoad && pts.length >= 2) {
          const ahead = crossesExisting(u, v, u + dx * step * 1.8, v + dy * step * 1.8, parentId, startPt, step * 1.5);
          if (ahead) { pts.push(ahead); totalL += Math.hypot(ahead[0] - u, ahead[1] - v); hitRoad = true; }
          else {
            const snap = nearestRoad(u, v, step * 1.5, parentId, startPt, step * 1.6);
            if (snap.id >= 0 && snap.d < step * 1.45) { pts.push([snap.qx, snap.qy]); totalL += Math.hypot(snap.qx - u, snap.qy - v); hitRoad = true; }
          }
        }

        const minConnL = cls === "alley" ? 26 : 36;
        const minDeadL = cls === "alley" ? 42 : 65;
        if (hitRoad) {
          if (totalL < minConnL) return false;
        } else {
          if (deadEndChance <= 0 || totalL < minDeadL || r() > deadEndChance) return false;
        }

        for (let i = 1; i < pts.length; i++) addRawSeg(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], width, cls);
        return true;
      };

      // Grow a connected wave of streets seeded directly along existing roads
      const growWave = (sourceFilter, cls, width, maxSteps, deadEndChance, onlyDistrict = null) => {
        const snapshot = rawSegs.length;
        const candidates = [];
        for (let i = 0; i < snapshot; i++) {
          const s = rawSegs[i];
          if (!sourceFilter(s)) continue;
          const mu = (s.ax + s.bx) * 0.5, mv = (s.ay + s.by) * 0.5;
          if (onlyDistrict && district(mu, mv) !== onlyDistrict) continue;
          const dSep = dSepFor(mu, mv, cls);
          if (dSep > 1000) continue;
          const n = Math.max(1, Math.round(s.len / Math.max(24, dSep * 0.8)));
          for (let k = 0; k < n; k++) {
            const t = (k + 0.5 + (r() - 0.5) * 0.35) / n;
            const su = s.ax + (s.bx - s.ax) * t, sv = s.ay + (s.by - s.ay) * t;
            candidates.push({ sid: i, su, sv, nx: -s.uy, ny: s.ux });
          }
        }
        // Deterministic shuffle so growth spreads organically across every district
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          const tmp = candidates[i]; candidates[i] = candidates[j]; candidates[j] = tmp;
        }
        for (const c of candidates) {
          for (const sgn of [1, -1]) {
            const ndx = c.nx * sgn, ndy = c.ny * sgn;
            const [tdx, tdy] = pickDir(c.su + ndx * 12, c.sv + ndy * 12, ndx, ndy);
            // Keep initial departure reasonably perpendicular to the parent road
            const dot = tdx * ndx + tdy * ndy;
            const ix = dot > 0.45 ? tdx : ndx, iy = dot > 0.45 ? tdy : ndy;
            traceFromRoad(c.su, c.sv, ix, iy, cls, width, maxSteps, c.sid, deadEndChance);
          }
        }
      };

      // Wave 1: Curving 14 m collectors connecting arterial-to-arterial across every superblock
      growWave((s) => s.cls === "arterial" || s.cls === "collector", "collector", 14, 48, 0);
      // Wave 2: Primary 9 m local streets spanning between arterials & collectors
      growWave((s) => s.cls === "arterial" || s.cls === "collector", "local", 9, 38, 0);
      // Wave 3: Perpendicular 9 m cross-streets seeded from Wave 2 locals (creates true 2D block networks!)
      growWave((s) => s.cls === "local" || s.cls === "collector", "local", 9, 32, 0.06);
      // Wave 4: Intimate 5 m Old Quarter alleys & occasional quiet dead-end mews
      growWave((s) => s.cls === "local" || s.cls === "collector", "alley", 5, 16, 0.25, "old");

      // --- Pass C: Exact Planarization (split crossings + weld nodes) ---
      const splits = Array.from({ length: rawSegs.length }, () => [0, 1]);
      const pGrid = new Map();
      const PCELL = 45;
      const pk = (ix, iy) => ix * 8192 + iy;
      rawSegs.forEach((s, id) => {
        const i0 = Math.floor((Math.min(s.ax, s.bx) - 8) / PCELL), i1 = Math.floor((Math.max(s.ax, s.bx) + 8) / PCELL);
        const j0 = Math.floor((Math.min(s.ay, s.by) - 8) / PCELL), j1 = Math.floor((Math.max(s.ay, s.by) + 8) / PCELL);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const k = pk(i, j);
          let arr = pGrid.get(k);
          if (!arr) pGrid.set(k, (arr = []));
          arr.push(id);
        }
      });
      const tested = new Set();
      for (const arr of pGrid.values()) {
        for (let a = 0; a < arr.length; a++) for (let b = a + 1; b < arr.length; b++) {
          const i = arr[a] < arr[b] ? arr[a] : arr[b];
          const j = arr[a] < arr[b] ? arr[b] : arr[a];
          const pairK = i * 131072 + j;
          if (tested.has(pairK)) continue;
          tested.add(pairK);
          const s1 = rawSegs[i], s2 = rawSegs[j];
          const r1x = s1.bx - s1.ax, r1y = s1.by - s1.ay;
          const r2x = s2.bx - s2.ax, r2y = s2.by - s2.ay;
          const den = r1x * r2y - r1y * r2x;
          if (Math.abs(den) > 1e-5) {
            const qpx = s2.ax - s1.ax, qpy = s2.ay - s1.ay;
            const t = (qpx * r2y - qpy * r2x) / den;
            const u = (qpx * r1y - qpy * r1x) / den;
            if (t >= -0.02 && t <= 1.02 && u >= -0.02 && u <= 1.02) {
              if (t > 0.008 && t < 0.992) splits[i].push(t);
              if (u > 0.008 && u < 0.992) splits[j].push(u);
            }
          }
          for (const [px, py] of [[s1.ax, s1.ay], [s1.bx, s1.by]]) {
            const res = distToSeg(px, py, s2);
            if (res.d < 7.5 && res.k > 0.02 && res.k < 0.98) splits[j].push(res.k);
          }
          for (const [px, py] of [[s2.ax, s2.ay], [s2.bx, s2.by]]) {
            const res = distToSeg(px, py, s1);
            if (res.d < 7.5 && res.k > 0.02 && res.k < 0.98) splits[i].push(res.k);
          }
        }
      }

      const WELD_R = 8.5, WCELL = 12;
      const nodes0 = [], nodeGrid = new Map();
      const getNode = (u, v) => {
        const cx = Math.floor(u / WCELL), cy = Math.floor(v / WCELL);
        let best = -1, bestD = WELD_R;
        for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) {
          const arr = nodeGrid.get(pk(i, j));
          if (!arr) continue;
          for (const id of arr) {
            const d = Math.hypot(nodes0[id][0] - u, nodes0[id][1] - v);
            if (d < bestD) { bestD = d; best = id; }
          }
        }
        if (best >= 0) return best;
        const id = nodes0.length;
        nodes0.push([u, v]);
        const k = pk(cx, cy);
        let arr = nodeGrid.get(k);
        if (!arr) nodeGrid.set(k, (arr = []));
        arr.push(id);
        return id;
      };

      const edgeMap = new Map();
      for (let i = 0; i < rawSegs.length; i++) {
        const s = rawSegs[i];
        const ts = splits[i].sort((a, b) => a - b);
        for (let k = 0; k + 1 < ts.length; k++) {
          if (ts[k + 1] - ts[k] < 1e-4) continue;
          const au = s.ax + (s.bx - s.ax) * ts[k], av = s.ay + (s.by - s.ay) * ts[k];
          const bu = s.ax + (s.bx - s.ax) * ts[k + 1], bv = s.ay + (s.by - s.ay) * ts[k + 1];
          const na = getNode(au, av), nb = getNode(bu, bv);
          if (na === nb) continue;
          const lo = na < nb ? na : nb, hi = na < nb ? nb : na;
          const ek = lo * 131072 + hi;
          const prev = edgeMap.get(ek);
          if (!prev || ROAD_CLS_RANK[s.cls] > ROAD_CLS_RANK[prev[3]] || s.w > prev[2]) {
            edgeMap.set(ek, [lo, hi, s.w, s.cls]);
          }
        }
      }
      let edges0 = [...edgeMap.values()];

      // --- Pass D: Post-Planarization Cleanup (snap near-misses, keep main component, prune stubs < 60 m) ---
      const buildAdj = (nCount, eList) => {
        const adj = Array.from({ length: nCount }, () => []);
        eList.forEach(([a, b], ei) => { adj[a].push([b, ei]); adj[b].push([a, ei]); });
        return adj;
      };
      // 1) Snap degree-1 nodes within 26 m of another existing node to form clean T-junctions
      {
        const adj = buildAdj(nodes0.length, edges0);
        const snapGrid = new Map(), SCELL = 28;
        nodes0.forEach(([u, v], id) => {
          const k = pk(Math.floor(u / SCELL), Math.floor(v / SCELL));
          let arr = snapGrid.get(k);
          if (!arr) snapGrid.set(k, (arr = []));
          arr.push(id);
        });
        for (let u = 0; u < nodes0.length; u++) {
          if (adj[u].length !== 1) continue;
          const [nb, ei] = adj[u][0];
          const [pu, pv] = nodes0[u];
          const cx = Math.floor(pu / SCELL), cy = Math.floor(pv / SCELL);
          let best = -1, bestD = 26;
          for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) {
            const arr = snapGrid.get(pk(i, j));
            if (!arr) continue;
            for (const v of arr) {
              if (v === u || v === nb) continue;
              const d = Math.hypot(nodes0[v][0] - pu, nodes0[v][1] - pv);
              if (d < bestD && segDist((pu + nodes0[v][0]) * 0.5, (pv + nodes0[v][1]) * 0.5, CANAL) > CANAL_W + 2) {
                bestD = d; best = v;
              }
            }
          }
          if (best >= 0) {
            const lo = u < best ? u : best, hi = u < best ? best : u;
            const ek = lo * 131072 + hi;
            if (!edgeMap.has(ek)) {
              const eNew = [lo, hi, edges0[ei][2], edges0[ei][3]];
              edgeMap.set(ek, eNew);
              edges0.push(eNew);
              adj[u].push([best, edges0.length - 1]);
              adj[best].push([u, edges0.length - 1]);
            }
          }
        }
      }

      // 2) Keep only the main connected component + prune stubs < 60 m (and cap dead ends < 8.5%)
      const keepE = new Uint8Array(edges0.length).fill(1);
      {
        const adj = buildAdj(nodes0.length, edges0);
        // BFS from node 0 (Plaza Roundabout) to drop any floating disconnected fragments
        const seen = new Uint8Array(nodes0.length);
        const q = [0]; seen[0] = 1;
        for (let qi = 0; qi < q.length; qi++) {
          for (const [nb] of adj[q[qi]]) if (!seen[nb]) { seen[nb] = 1; q.push(nb); }
        }
        edges0.forEach(([a, b], i) => { if (!seen[a] || !seen[b]) keepE[i] = 0; });

        // Iteratively prune dangling degree-1 chains shorter than 60 m (38 m for Old Quarter alleys)
        const deg = new Int32Array(nodes0.length);
        edges0.forEach(([a, b], i) => { if (keepE[i]) { deg[a]++; deg[b]++; } });
        let changed = true;
        while (changed) {
          changed = false;
          for (let u = 0; u < nodes0.length; u++) {
            if (deg[u] !== 1) continue;
            // Trace chain back from dead end u to first junction (deg >= 3)
            const chainE = [];
            let cur = u, prev = -1, len = 0, cls = "local";
            while (cur >= 0) {
              let nextE = -1, nextN = -1;
              for (const [nb, ei] of adj[cur]) if (keepE[ei] && nb !== prev) { nextE = ei; nextN = nb; break; }
              if (nextE < 0) break;
              chainE.push(nextE);
              cls = edges0[nextE][3];
              len += Math.hypot(nodes0[nextN][0] - nodes0[cur][0], nodes0[nextN][1] - nodes0[cur][1]);
              prev = cur; cur = nextN;
              if (deg[cur] >= 3) break;
            }
            const minKeep = cls === "alley" ? 40 : 62;
            const mustDrop = cls === "arterial" || cls === "collector" || len < minKeep;
            if (mustDrop && chainE.length) {
              for (const ei of chainE) if (keepE[ei]) {
                keepE[ei] = 0;
                deg[edges0[ei][0]]--;
                deg[edges0[ei][1]]--;
              }
              changed = true;
            }
          }
        }

        // Safety cap: if degree-1 nodes still exceed 8.5%, prune shortest dead-end chains first
        const deadChains = [];
        for (let u = 0; u < nodes0.length; u++) {
          if (deg[u] !== 1) continue;
          const chainE = [];
          let cur = u, prev = -1, len = 0;
          while (cur >= 0) {
            let nextE = -1, nextN = -1;
            for (const [nb, ei] of adj[cur]) if (keepE[ei] && nb !== prev) { nextE = ei; nextN = nb; break; }
            if (nextE < 0) break;
            chainE.push(nextE);
            len += Math.hypot(nodes0[nextN][0] - nodes0[cur][0], nodes0[nextN][1] - nodes0[cur][1]);
            prev = cur; cur = nextN;
            if (deg[cur] >= 3) break;
          }
          deadChains.push({ len, chainE });
        }
        let activeNodes = 0;
        for (let i = 0; i < nodes0.length; i++) if (deg[i] > 0) activeNodes++;
        const maxDead = Math.floor(activeNodes * 0.08);
        if (deadChains.length > maxDead) {
          deadChains.sort((a, b) => a.len - b.len);
          for (let i = 0; i < deadChains.length - maxDead; i++) {
            for (const ei of deadChains[i].chainE) if (keepE[ei]) {
              keepE[ei] = 0;
              deg[edges0[ei][0]]--;
              deg[edges0[ei][1]]--;
            }
          }
        }
      }

      // 3) Compact node table so there are zero degree-0 orphan nodes
      const remap = new Int32Array(nodes0.length).fill(-1);
      const nodes = [], edges = [];
      for (let i = 0; i < edges0.length; i++) {
        if (!keepE[i]) continue;
        const [a, b, w, cls] = edges0[i];
        if (remap[a] < 0) { remap[a] = nodes.length; nodes.push(nodes0[a]); }
        if (remap[b] < 0) { remap[b] = nodes.length; nodes.push(nodes0[b]); }
        edges.push([remap[a], remap[b], w, cls]);
      }
      return { nodes, edges };
    })();

    C.roads = roadGen;
    const ROADS0 = roadGen; // H and onRoad index the full graph (C.roads gets trimmed to Downtown in stage 2)

    // Spatial hash over C.roads for fast O(1) road-distance queries, H grading, lamps & trees
    const RCELL = 36;
    const roadGrid = new Map();
    const rk = (ix, iy) => ix * 8192 + iy;
    C.roads.edges.forEach((e, idx) => {
      const a = C.roads.nodes[e[0]], b = C.roads.nodes[e[1]], pad = e[2] / 2 + 16;
      const i0 = Math.floor((Math.min(a[0], b[0]) - pad) / RCELL), i1 = Math.floor((Math.max(a[0], b[0]) + pad) / RCELL);
      const j0 = Math.floor((Math.min(a[1], b[1]) - pad) / RCELL), j1 = Math.floor((Math.max(a[1], b[1]) + pad) / RCELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const k = rk(i, j);
        let arr = roadGrid.get(k);
        if (!arr) roadGrid.set(k, (arr = []));
        arr.push(idx);
      }
    });
    const onRoad = (u, v, pad = 0) => {
      if (inRim(u, v)) return true;
      const arr = roadGrid.get(rk(Math.floor(u / RCELL), Math.floor(v / RCELL)));
      if (!arr) return false;
      for (const idx of arr) {
        const [ia, ib, w] = ROADS0.edges[idx];
        const a = ROADS0.nodes[ia], b = ROADS0.nodes[ib];
        const dx = b[0] - a[0], dy = b[1] - a[1], d2 = dx * dx + dy * dy;
        const k = d2 > 1e-6 ? Math.min(1, Math.max(0, ((u - a[0]) * dx + (v - a[1]) * dy) / d2)) : 0;
        if (Math.hypot(u - a[0] - dx * k, v - a[1] - dy * k) < w * 0.5 + pad) return true;
      }
      return false;
    };
    C.onRoad = onRoad;

    // ---------- Road-Smoothed Elevations & Graded Terrain H(u, v) ----------
    const nodeY = C.roads.nodes.map(([u, v]) => Hbase(u, v));
    {
      const adj = Array.from({ length: C.roads.nodes.length }, () => []);
      for (const [a, b, , cls] of C.roads.edges) {
        const wt = cls === "arterial" ? 4 : cls === "collector" ? 2 : 0.6;
        adj[a].push([b, wt]); adj[b].push([a, wt]);
      }
      for (let pass = 0; pass < 3; pass++) {
        const next = nodeY.slice();
        for (let i = 0; i < nodeY.length; i++) {
          const [u, v] = C.roads.nodes[i];
          const r = Math.hypot(u, v);
          if (r < 540 || r > 1340 || wellMargin(u, v) < 72) continue;
          let ws = 1.5, hs = nodeY[i] * 1.5;
          for (const [nb, wt] of adj[i]) { ws += wt; hs += nodeY[nb] * wt; }
          next[i] = hs / ws;
        }
        for (let i = 0; i < nodeY.length; i++) nodeY[i] = next[i];
      }
    }
    const Hold = (u, v) => {
      let h = Hbase(u, v);
      const r = Math.hypot(u, v);
      if (r < 520 || r > 1380) return h;
      const arr = roadGrid.get(rk(Math.floor(u / RCELL), Math.floor(v / RCELL)));
      if (!arr) return h;
      let wSum = 0, hSum = 0;
      for (const idx of arr) {
        const [ia, ib, width, cls] = ROADS0.edges[idx];
        if (cls === "alley") continue;
        const a = ROADS0.nodes[ia], b = ROADS0.nodes[ib];
        const dx = b[0] - a[0], dy = b[1] - a[1], d2 = dx * dx + dy * dy;
        const k = d2 > 1e-6 ? Math.min(1, Math.max(0, ((u - a[0]) * dx + (v - a[1]) * dy) / d2)) : 0;
        const d = Math.hypot(u - a[0] - dx * k, v - a[1] - dy * k);
        const hw = width * 0.5 + 1.5, blendW = cls === "arterial" ? 13 : cls === "collector" ? 10 : 6;
        if (d < hw + blendW) {
          const w = (d <= hw ? 1 : 1 - sm((d - hw) / blendW)) * (cls === "arterial" ? 3 : cls === "collector" ? 1.8 : 0.8);
          wSum += w;
          hSum += w * (nodeY[ia] + (nodeY[ib] - nodeY[ia]) * k);
        }
      }
      if (wSum > 0) {
        const alpha = Math.min(1, wSum);
        h = h * (1 - alpha) + (hSum / wSum) * alpha;
      }
      return h;
    };

    // ---------- (Round 31) Master plan land (33l-land.js): 3 ridges, 3 valleys, 3 stepped lake basins, streams ----------
    // Kept zone (Downtown + 150 m round the Sky Well) keeps Hold exactly; outside it blends as a boundary-projected
    // offset over width = clamp(450 + 4 * |gap|, 450, 900) m, clamped against any bump, with a level lip at -200.
    const downD = (u, v) => Math.hypot(u, v) - (rD(Math.atan2(v, u)) + 30);
    const keepD = (u, v) => Math.min(downD(u, v), wellMargin(u, v) - 25); // (Claude 12-08) was 150: an empty lawn ring round the well
    C.downD = downD; C.keepD = keepD;
    const land = makeLand({ R: C.RG, keepD });
    if (!land.selfTest()) console.warn("[33l-land] selfTest FAILED - check terrain port!");
    C.land = land;
    C.valleys = land.valleys;

    // (Claude 12-08, round 31 install) The seam offset is a SMOOTH FIELD: the old-minus-new height gap is sampled at
    // points along the kept-zone edge and blended by inverse distance, so it can never jump. Gemini's nearest-edge
    // projection flipped between the Downtown edge (+55 m) and the Sky Well margin (~0 m) and left 20 m steps.
    const HoldK = (u, v) => (downD(u, v) <= 0 ? Hold(u, v) : 0); // (Claude 12-08) the Sky Well ring is level (y 0)
    const seamPts = [];
    for (let ai = 0; ai < 720; ai++) {
      const a = (ai / 720) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      let prev = keepD(0, 0);
      for (let r = 5; r < 2200; r += 5) {
        const k = keepD(ca * r, sa * r);
        if (prev <= 0 && k > 0) { // leaving the kept zone: refine and record
          let lo = r - 5, hi = r;
          for (let it = 0; it < 12; it++) { const m = (lo + hi) / 2; if (keepD(ca * m, sa * m) <= 0) lo = m; else hi = m; }
          const u0 = ca * hi, v0 = sa * hi;
          seamPts.push(u0, v0, HoldK(u0, v0) - land.height(u0, v0));
        }
        prev = k;
      }
    }
    const seamGap = (u, v) => {
      let ws = 0, gs = 0;
      for (let i = 0; i < seamPts.length; i += 3) {
        const du = u - seamPts[i], dv = v - seamPts[i + 1], d2 = du * du + dv * dv + 900;
        const w = 1 / (d2 * d2);
        ws += w; gs += w * seamPts[i + 2];
      }
      return gs / ws;
    };
    const Hseam = (u, v) => {
      const kd = keepD(u, v);
      if (kd <= 0) return HoldK(u, v);
      const L = land.height(u, v);
      if (kd >= 900) return L;
      const r = Math.hypot(u, v);
      const lipFade = 1 - sm((r / C.RG - 0.95) / 0.035);
      if (lipFade <= 0) return L;
      const gap = seamGap(u, v);
      const bw = Math.min(900, Math.max(450, 450 + 4 * Math.abs(gap)));
      if (kd >= bw) return L;
      return L + gap * (1 - sm(kd / bw)) * lipFade;
    };
    // (Claude 12-09) One ground function for the streams AND the sheet, blended from the OLD ground next to Downtown
    // (HoldK is 0 outside it, which made a 50 m cliff with sawtooth teeth all round the core); next to the Sky Well
    // ring it stays level 0. Streams are baked on this same surface so water never floats over the blend band.
    const HedgeK = (u, v) => {
      const kd = keepD(u, v);
      if (kd <= 0) return HoldK(u, v);
      const hs = Hseam(u, v);
      if (kd >= 60) return hs;
      const eb = downD(u, v) <= wellMargin(u, v) - 25 ? Hold(u, v) : 0;
      return eb + (hs - eb) * sm(kd / 60);
    };
    if (C.clear) land.bakeStreams(HedgeK);

    const H = C.clear
      ? (u, v) => (keepD(u, v) <= 0 ? HoldK(u, v) : land.streamCarve(u, v, HedgeK(u, v)))
      : (u, v) => Hold(u, v) + moundY(Math.hypot(u, v));
    C.H = H;

    // ---------- Half-Edge Planar Face Extraction -> Blocks -> Recursive OBB Lots ----------
    const polyArea = (pts) => {
      let a = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        a += p[0] * q[1] - q[0] * p[1];
      }
      return a * 0.5;
    };
    const polyCenter = (pts) => {
      let u = 0, v = 0;
      for (const p of pts) { u += p[0]; v += p[1]; }
      return [u / pts.length, v / pts.length];
    };
    const pointInPoly = (pt, poly) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
        if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-9) + xi) inside = !inside;
      }
      return inside;
    };
    // Offset CCW polygon edges inward by per-edge distances `dists`
    // Properly handles curved/nearly-collinear vertices along curved arterials!
    const insetPoly = (pts, dists) => {
      const n = pts.length;
      if (n < 3) return null;
      const lines = [];
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        if (l < 0.2) return null;
        const ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
        const d = dists[i];
        lines.push({ px: a[0] + nx * d, py: a[1] + ny * d, ux, uy, nx, ny, d });
      }
      const out = [];
      for (let i = 0; i < n; i++) {
        const L1 = lines[(i + n - 1) % n], L2 = lines[i];
        const den = L1.ux * L2.uy - L1.uy * L2.ux;
        let x, y;
        if (Math.abs(den) < 0.08) {
          // Nearly collinear vertex along a curve: offset pts[i] along averaged inward normal
          const ax = L1.nx + L2.nx, ay = L1.ny + L2.ny, al = Math.hypot(ax, ay) || 1;
          const dm = (L1.d + L2.d) * 0.5;
          x = pts[i][0] + (ax / al) * dm;
          y = pts[i][1] + (ay / al) * dm;
        } else {
          const t = ((L2.px - L1.px) * L2.uy - (L2.py - L1.py) * L2.ux) / den;
          x = L1.px + L1.ux * t; y = L1.py + L1.uy * t;
        }
        const maxM = Math.max(L1.d, L2.d) * 2.2;
        const mvx = x - pts[i][0], mvy = y - pts[i][1], ml = Math.hypot(mvx, mvy);
        if (ml > maxM) { x = pts[i][0] + (mvx / ml) * maxM; y = pts[i][1] + (mvy / ml) * maxM; }
        out.push([x, y]);
      }
      const origA = polyArea(pts), newA = polyArea(out);
      if (newA < 80 || newA >= origA * 0.99) return null;
      const c = polyCenter(out);
      if (!pointInPoly(c, pts)) return null;
      return out;
    };
    const clipHalfPlane = (poly, pu, pv, nx, ny) => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const da = (a[0] - pu) * nx + (a[1] - pv) * ny;
        const db = (b[0] - pu) * nx + (b[1] - pv) * ny;
        if (da >= 0) out.push(a);
        if ((da >= 0) !== (db >= 0)) {
          const t = da / (da - db);
          out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      return out;
    };
    const minOBB = (poly) => {
      let best = { area: Infinity, ang: 0, w: 0, h: 0, cu: 0, cv: 0 };
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        if (dx * dx + dy * dy < 1e-4) continue;
        const ang = Math.atan2(dy, dx), ca = Math.cos(ang), sa = Math.sin(ang);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const p of poly) {
          const x = p[0] * ca + p[1] * sa, y = -p[0] * sa + p[1] * ca;
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        const w = x1 - x0, h = y1 - y0, area = w * h;
        if (area < best.area) {
          const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
          best = { area, ang, w, h, cu: mx * ca - my * sa, cv: mx * sa + my * ca };
        }
      }
      return best;
    };

    const OLD_LOTS = /[?&]lots=old/.test(location.search);
    let lotGuard = null; // (Claude 12-07) set while filling block interiors behind the 21c street fronts
    const fillPolys = [];
    const faces = [];
    const blocks = [], lots = [], polyLots = [];
    C.solid = [];
    {
      const r = rng(908);
      const N = C.roads.nodes.length, E = C.roads.edges.length;
      const deg = new Int32Array(N);
      const alive = new Uint8Array(E).fill(1);
      const inc = Array.from({ length: N }, () => []);
      C.roads.edges.forEach(([a, b], i) => { deg[a]++; deg[b]++; inc[a].push(i); inc[b].push(i); });
      const q = [];
      for (let i = 0; i < N; i++) if (deg[i] === 1) q.push(i);
      while (q.length) {
        const u = q.pop();
        for (const ei of inc[u]) if (alive[ei]) {
          alive[ei] = 0;
          const [a, b] = C.roads.edges[ei];
          const v = a === u ? b : a;
          if (--deg[v] === 1) q.push(v);
        }
      }

      const outHE = Array.from({ length: N }, () => []);
      for (let ei = 0; ei < E; ei++) if (alive[ei]) {
        const [a, b] = C.roads.edges[ei];
        const pa = C.roads.nodes[a], pb = C.roads.nodes[b];
        outHE[a].push({ he: ei * 2, to: b, ei, ang: Math.atan2(pb[1] - pa[1], pb[0] - pa[0]) });
        outHE[b].push({ he: ei * 2 + 1, to: a, ei, ang: Math.atan2(pa[1] - pb[1], pa[0] - pb[0]) });
      }
      const heIndex = new Map();
      for (let i = 0; i < N; i++) {
        outHE[i].sort((x, y) => x.ang - y.ang);
        outHE[i].forEach((o, k) => heIndex.set(o.he, k));
      }

      const visited = new Uint8Array(E * 2);
      for (let start = 0; start < E * 2; start++) {
        const ei0 = start >> 1;
        if (!alive[ei0] || visited[start]) continue;
        const rawPts = [], rawW = [], rawCls = [];
        let cur = start, steps = 0, closed = false;
        while (steps++ < 900) {
          if (visited[cur]) { closed = cur === start; break; }
          visited[cur] = 1;
          const ei = cur >> 1, dir = cur & 1;
          const [a, b, w, cls] = C.roads.edges[ei];
          const u = dir ? b : a, v = dir ? a : b;
          rawPts.push(C.roads.nodes[u]);
          rawW.push(w);
          rawCls.push(cls);
          const twin = cur ^ 1;
          const list = outHE[v], idx = heIndex.get(twin);
          if (idx == null || !list.length) break;
          cur = list[(idx - 1 + list.length) % list.length].he;
        }
        if (!closed || rawPts.length < 3) continue;

        // Clean micro-edges (< 2.5 m) so miters stay crisp
        const pts = [], widths = [], classes = [];
        for (let i = 0; i < rawPts.length; i++) {
          const prev = pts.length ? pts[pts.length - 1] : null;
          if (!prev || Math.hypot(rawPts[i][0] - prev[0], rawPts[i][1] - prev[1]) >= 2.5) {
            pts.push(rawPts[i]); widths.push(rawW[i]); classes.push(rawCls[i]);
          }
        }
        if (pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 2.5) {
          pts.pop(); widths.pop(); classes.pop();
        }
        if (pts.length < 3) continue;

        const area = polyArea(pts);
        if (area < 280 || area > 600000) continue;
        const center = polyCenter(pts);
        const rc = Math.hypot(center[0], center[1]);
        if (rc < PLAZA + 6 || rc > 1368) continue;
        if (wellMargin(center[0], center[1]) < 46) continue;
        if (Math.hypot(center[0] - BOWL.c[0], center[1] - BOWL.c[1]) < 178) continue;
        if (Math.hypot(center[0] - HILL.c[0], center[1] - HILL.c[1]) < 74) continue;
        if (Math.hypot(center[0] - MUSEUM.c[0], center[1] - MUSEUM.c[1]) < 88) continue;
        if (Math.hypot(center[0] - GTOWER.c[0], center[1] - GTOWER.c[1]) < 38) continue;
        if (PADS.some((p) => Math.hypot(center[0] - p[0], center[1] - p[1]) < 64)) continue;
        if (segDist(center[0], center[1], CANAL) < CANAL_W + 9) continue;
        if (Math.hypot(center[0] - 915, center[1]) < 36) continue;
        if (Math.hypot(center[0] - 485, center[1] - 875) < 34) continue;

        const dn = district(center[0], center[1]);
        const dd = DIST_BY_ID[dn] || DOWN;
        const walkD = widths.map((w) => w * 0.5 + 0.3);
        const buildD = widths.map((w, i) => w * 0.5 + (classes[i] === "alley" ? 1.4 : classes[i] === "local" ? 2.5 : 3.3));
        const walkPoly = insetPoly(pts, walkD);
        const innerPoly = insetPoly(pts, buildD);
        if (!walkPoly) continue;
        const isPark = dn === "park" || !innerPoly || polyArea(innerPoly) < 240 || r() < dd.park;
        const obb = minOBB(innerPoly || walkPoly);
        const face = { outer: pts, walk: walkPoly, inner: innerPoly, dd, park: isPark, area, center, obb };
        faces.push(face);
        blocks.push({ dd, u: center[0], v: center[1], a: obb.ang, hx: obb.w * 0.5, hy: obb.h * 0.5, park: isPark, poly: walkPoly });
        if (isPark || !innerPoly) continue;

        const splitLot = (poly, depth) => {
          const a2 = polyArea(poly);
          if (a2 < 90) return;
          const ob = minOBB(poly);
          // (Claude 12-07) interior fill: a piece touching the 21c street fronts is cut smaller, not kept whole
          const forceSplit = !!lotGuard && lotGuard(poly);
          if (forceSplit && (depth >= 18 || a2 < 160)) return;
          if (!forceSplit && (depth >= 10 || a2 <= dd.lotArea * (0.75 + r() * 0.55) || Math.min(ob.w, ob.h) < dd.minW)) {
            const lc = polyCenter(poly);
            if (onRoad(lc[0], lc[1], 2.5) || segDist(lc[0], lc[1], CANAL) < CANAL_W + 5) return;
            if (wellMargin(lc[0], lc[1]) < 42) return;
            if (Math.hypot(lc[0] - BOWL.c[0], lc[1] - BOWL.c[1]) < 172) return;
            if (Math.hypot(lc[0] - HILL.c[0], lc[1] - HILL.c[1]) < 68) return;
            if (Math.hypot(lc[0] - MUSEUM.c[0], lc[1] - MUSEUM.c[1]) < 84) return;
            if (Math.hypot(lc[0] - GTOWER.c[0], lc[1] - GTOWER.c[1]) < 36) return;
            if (PADS.some((p) => Math.hypot(lc[0] - p[0], lc[1] - p[1]) < 62)) return;
            if (depth >= 2 && r() < 0.05) return; // occasional empty courtyard / garden
            let h;
            if (dd.id === "down") {
              const d = Math.hypot(lc[0], lc[1]);
              // Steven 2026-12-06: a touch taller; base 8-18 storeys (was 5-13), centre towers +25% (top ~660 m, was ~525 m).
              // Same number of r() calls as before, so every other lot keeps its random values.
              h = 3.6 * Math.round(8 + r() * 10);
              h += 3.6 * Math.round(1.25 * Math.pow(Math.max(0, 1 - d / 700), 1.2) * (28 + 105 * Math.pow(r(), 1.3)));
            } else {
              h = 3.6 * Math.round(dd.fl[0] + r() * (dd.fl[1] - dd.fl[0]));
            }
            const tone = dd.tones[Math.floor(r() * dd.tones.length)];
            const fillRatio = a2 / Math.max(1, ob.area);
            const [f1, f2] = [e1(ob.ang), e2(ob.ang)];
            const lhx = Math.max(4, ob.w * 0.5 - 0.8), lhy = Math.max(4, ob.h * 0.5 - 0.8);
            const rectC = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [ob.cu + f1[0] * lhx * sx + f2[0] * lhy * sy, ob.cv + f1[1] * lhx * sx + f2[1] * lhy * sy]);
            const rectFits = fillRatio > 0.78 && rectC.every((pt) => pointInPoly(pt, poly) && !onRoad(pt[0], pt[1], 1.0));

            if (rectFits) {
              const b = Math.min(...rectC.map(([pu, pv]) => H(pu, pv))) - 1.5;
              const t = H(ob.cu, ob.cv) + h;
              if (lotGuard && lotGuard(rectC)) return;
              const lot = { dd, u: ob.cu, v: ob.cv, a: ob.ang, hx: lhx, hy: lhy, h, b, t, c: rectC, tone };
              lots.push(lot);
              C.solid.push({ c: rectC, b, t });
            } else {
              const foot = insetPoly(poly, poly.map(() => 0.85)) || poly;
              if (polyArea(foot) < 70) return;
              if (foot.some((pt) => onRoad(pt[0], pt[1], 0.7))) return;
              if (lotGuard && lotGuard(foot)) return;
              const b = Math.min(...foot.map(([pu, pv]) => H(pu, pv))) - 1.5;
              const gy = H(lc[0], lc[1]);
              const t = gy + h;
              polyLots.push({ dd, poly: foot, u: lc[0], v: lc[1], a: ob.ang, h, b, t, gy, tone });
              C.solid.push({ c: foot, b, t });
            }
            return;
          }
          const alongX = ob.w >= ob.h;
          const [f1, f2] = [e1(ob.ang), e2(ob.ang)];
          const axis = alongX ? f1 : f2;
          const span = alongX ? ob.w : ob.h;
          const shift = (r() - 0.5) * span * 0.18;
          const pu = ob.cu + axis[0] * shift, pv = ob.cv + axis[1] * shift;
          const pA = clipHalfPlane(poly, pu, pv, axis[0], axis[1]);
          const pB = clipHalfPlane(poly, pu, pv, -axis[0], -axis[1]);
          if (pA.length >= 3) splitLot(pA, depth + 1);
          if (pB.length >= 3) splitLot(pB, depth + 1);
        };
        if (OLD_LOTS) splitLot(innerPoly, 0);
        else fillPolys.push([innerPoly, splitLot]);
      }
    }

    // (Claude, 12-07) Round 21c layout: lots + footprints from CityLayout (src/33f), which passed
    // 0 overlaps / 0 on road / 0 landlocked on these roads. Heights, tones and landmark keep-outs stay
    // ours. ?lots=old = the old OBB splitter above.
    C.layoutCheck = null;
    if (!OLD_LOTS) {
      const r = rng(909);
      const parkFaces = faces.filter((f) => f.park);
      const keepOut = (u, v) => {
        const rr = Math.hypot(u, v);
        if (rr < PLAZA + 6 || rr > C.R - 20 || district(u, v) === "park") return true;
        if (segDist(u, v, CANAL) < CANAL_W + 5) return true;
        if (wellMargin(u, v) < 42) return true;
        if (Math.hypot(u - BOWL.c[0], v - BOWL.c[1]) < 172) return true;
        if (Math.hypot(u - HILL.c[0], v - HILL.c[1]) < 68) return true;
        if (Math.hypot(u - MUSEUM.c[0], v - MUSEUM.c[1]) < 84) return true;
        if (Math.hypot(u - GTOWER.c[0], v - GTOWER.c[1]) < 36) return true;
        if (PADS.some((p) => Math.hypot(u - p[0], v - p[1]) < 62)) return true;
        return false;
      };
      const inPark = (u, v) => parkFaces.some((f) => pointInPoly([u, v], f.walk));
      const res = CityLayout.layoutCity(C.roads, {
        seed: 7,
        districtAt: (u, v) => { const k = district(u, v); return k === "park" || k === "plaza" || !DIST_BY_ID[k] ? "canal" : k; },
        exclude: (u, v) => district(u, v) === "park" || keepOut(u, v) || inPark(u, v),
      });
      C.layoutCheck = res.check;
      let dropped = 0;
      for (const bld of res.buildings) {
        const fp = (bld.podium ? bld.podium.footprint : bld.footprint);
        if (!fp || fp.length < 3) continue;
        const lc = polyCenter(fp);
        if (keepOut(lc[0], lc[1]) || inPark(lc[0], lc[1]) || fp.some((pt) => keepOut(pt[0], pt[1]))) { dropped++; continue; }
        if (fp.some((pt) => onRoad(pt[0], pt[1], 0.7))) { dropped++; continue; }
        const a2 = Math.abs(polyArea(fp));
        const dn = district(lc[0], lc[1]);
        const dd = DIST_BY_ID[dn] || DOWN;
        if (a2 < (dd.id === "old" ? 20 : 40)) { dropped++; continue; }
        let h;
        if (dd.id === "down") {
          const d = Math.hypot(lc[0], lc[1]);
          h = 3.6 * Math.round(8 + r() * 10);
          h += 3.6 * Math.round(1.25 * Math.pow(Math.max(0, 1 - d / 700), 1.2) * (28 + 105 * Math.pow(r(), 1.3)));
        } else {
          h = 3.6 * Math.round(dd.fl[0] + r() * (dd.fl[1] - dd.fl[0]));
        }
        const tone = dd.tones[Math.floor(r() * dd.tones.length)];
        const ob = minOBB(fp);
        const b = Math.min(...fp.map(([pu, pv]) => H(pu, pv))) - 1.5;
        if (a2 / Math.max(1, ob.area) > 0.9) {
          const [f1, f2] = [e1(ob.ang), e2(ob.ang)];
          const lhx = ob.w * 0.5, lhy = ob.h * 0.5;
          const rectC = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [ob.cu + f1[0] * lhx * sx + f2[0] * lhy * sy, ob.cv + f1[1] * lhx * sx + f2[1] * lhy * sy]);
          const t = H(ob.cu, ob.cv) + h;
          lots.push({ dd, u: ob.cu, v: ob.cv, a: ob.ang, hx: lhx, hy: lhy, h, b, t, c: rectC, tone });
          C.solid.push({ c: rectC, b, t });
        } else {
          const gy = H(lc[0], lc[1]);
          const t = gy + h;
          polyLots.push({ dd, poly: fp, u: lc[0], v: lc[1], a: ob.ang, h, b, t, gy, tone });
          C.solid.push({ c: fp, b, t });
        }
      }
      // Fill block interiors behind the street fronts with the old splitter, wherever a lot clears
      // every 21c building (1.5 m gap) and every alley/passage (Steven 12-07: blocks read hollow).
      const nFront = lots.length + polyLots.length;
      const CELL = 50, grid = new Map();
      const bbox = (pl) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of pl) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
      const gridAdd = (item, bb) => { for (let i = Math.floor(bb[0] / CELL); i <= Math.floor(bb[2] / CELL); i++) for (let j = Math.floor(bb[1] / CELL); j <= Math.floor(bb[3] / CELL); j++) { const k = i + "," + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(item); } };
      for (const l of lots) { const bb = bbox(l.c); gridAdd({ poly: l.c, bb }, bb); }
      for (const l of polyLots) { const bb = bbox(l.poly); gridAdd({ poly: l.poly, bb }, bb); }
      for (const bl of res.blocks) for (const al of bl.alleys || []) for (let i = 0; i + 1 < al.pts.length; i++) {
        const seg = [al.pts[i], al.pts[i + 1]], w = (al.width || 5) * 0.5 + 1.5, bb = bbox(seg);
        gridAdd({ seg, w, bb: [bb[0] - w, bb[1] - w, bb[2] + w, bb[3] + w] }, [bb[0] - w, bb[1] - w, bb[2] + w, bb[3] + w]);
      }
      const segX = (a, b, c, d) => { const o = (p, q, r2) => (q[0] - p[0]) * (r2[1] - p[1]) - (q[1] - p[1]) * (r2[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
      const ptSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
      const near = (A, B, gap) => {
        if (A.some((p) => pointInPoly(p, B)) || B.some((p) => pointInPoly(p, A))) return true;
        for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
          const a = A[i], b = A[(i + 1) % A.length], c = B[j], d = B[(j + 1) % B.length];
          if (segX(a, b, c, d) || ptSeg(a, c, d) < gap || ptSeg(c, a, b) < gap) return true;
        }
        return false;
      };
      lotGuard = (poly) => {
        const bb = bbox(poly), seen = new Set();
        for (let i = Math.floor((bb[0] - 2) / CELL); i <= Math.floor((bb[2] + 2) / CELL); i++) for (let j = Math.floor((bb[1] - 2) / CELL); j <= Math.floor((bb[3] + 2) / CELL); j++) {
          for (const it of grid.get(i + "," + j) || []) {
            if (seen.has(it)) continue; seen.add(it);
            if (it.bb[0] > bb[2] + 2 || it.bb[2] < bb[0] - 2 || it.bb[1] > bb[3] + 2 || it.bb[3] < bb[1] - 2) continue;
            if (it.seg ? poly.some((p) => ptSeg(p, it.seg[0], it.seg[1]) < it.w) || pointInPoly(polyCenter(poly), poly) && ptSeg(polyCenter(poly), it.seg[0], it.seg[1]) < it.w : near(poly, it.poly, 1.5)) return true;
          }
        }
        return false;
      };
      for (const [poly, split] of fillPolys) split(poly, 0);
      lotGuard = null;
      const nFill = lots.length + polyLots.length - nFront;
      const s = res.check.stats;
      console.info(`[SkyCity] layout21c ${s.ms}ms ok=${res.check.ok} buildings=${res.buildings.length} fronts=${nFront} interiorFill=${nFill} dropped=${dropped} overlaps=${s.overlaps} onRoad=${s.onRoad} landlocked=${s.landlocked}`);
    }
    C.faces = faces;
    C.blocks = blocks;
    C.lots = lots;
    C.polyLots = polyLots;
    C.onBlocks = (u, v) => faces.some((f) => Math.hypot(u - f.center[0], v - f.center[1]) < Math.max(f.obb.w, f.obb.h) * 0.65 && pointInPoly([u, v], f.walk));
    if (C.clear) {
      // (stage 2) only Downtown's lots, blocks and streets stay; the rest of the old layout is gone
      const inDown = (x) => x.dd?.id === "down";
      for (const arr of [lots, polyLots, blocks]) { const k = arr.filter(inDown); arr.length = 0; arr.push(...k); }
      const kf = faces.filter((f) => downD(f.center[0], f.center[1]) < 0); faces.length = 0; faces.push(...kf);
      C.roads = { nodes: ROADS0.nodes, edges: ROADS0.edges.filter(([a, b]) => downD(...ROADS0.nodes[a]) < 0 && downD(...ROADS0.nodes[b]) < 0) };
    }
    C.layout = { rD, rO, CANAL, PLAZA, AV, HILL, OLDHILL, BOWL, WELL, MUSEUM, GTOWER, PADS, RIMK, LEVEL, HEARTS };
    C.carSpawn = [1148, -9];

    // Console diagnostics: node degrees, faces, lots, polyLots & build time
    {
      const nDeg = new Int32Array(C.roads.nodes.length);
      for (const [a, b] of C.roads.edges) { nDeg[a]++; nDeg[b]++; }
      const dh = [0, 0, 0, 0, 0];
      for (let i = 0; i < nDeg.length; i++) dh[Math.min(4, nDeg[i])]++;
      const deadPct = (100 * dh[1] / Math.max(1, nDeg.length)).toFixed(1);
      console.info(
        `[SkyCity] nodes=${C.roads.nodes.length} edges=${C.roads.edges.length} ` +
        `deg(0:${dh[0]}, 1:${dh[1]} [${deadPct}%], 2:${dh[2]}, 3:${dh[3]}, 4+:${dh[4]}) | ` +
        `faces=${faces.length} lots=${lots.length} polyLots=${polyLots.length} | ` +
        `gen=${(performance.now() - tBuild0).toFixed(0)}ms`
      );
    }
// ---------- Buildings (Instanced Towers/Houses + True Extruded Irregular Lots) ----------
    const boxes = []; // { u, v, a, sx, sz, y0, y1, tone, style, top, gy, roof }
    const styleOf = (id, tall) => (id === "down" ? (tall ? 4 : 0) : id === "old" ? 2 : id === "works" || id === "harb" ? 3 : id === "terr" ? 5 : 1);
    const ROOFS = {
      old:   [0.72, 0.34, [0x9c4a30, 0x8a3f2a, 0xa85a3a, 0x6e3b2c, 0x7a5040, 0xb0603c]],
      gate:  [0.55, 0.30, [0x4a4f57, 0x3d4249, 0x5a5550, 0x6a4a3a, 0x8a4a34]],
      canal: [0.18, 0.28, [0x3d4249, 0x4a4f57, 0x5b6a6e]],
      works: [0.45, 0.10, [0x6a7078, 0x5a6168, 0x7d6a55, 0x4f6a6a]],
      harb:  [0.60, 0.10, [0x6a7078, 0x8a4a3a, 0x4f6a6a, 0x7d8a90]],
    };
    const stacks = [];
    {
      const r = rng(907);
      const q36 = (h) => 3.6 * Math.max(1, Math.round(h / 3.6));
      for (const l of lots) {
        const id = l.dd.id, st0 = styleOf(id, false), gy = l.t - l.h;
        const [f1, f2] = [e1(l.a), e2(l.a)];
        const B = (x, y, sx, sz, y0, y1, style, top) => boxes.push({ u: l.u + f1[0] * x + f2[0] * y, v: l.v + f1[1] * x + f2[1] * y, a: l.a, sx, sz, y0, y1, tone: l.tone, style, top, gy, lot: l });
        const sx = l.hx * 2, sz = l.hy * 2, roofP = ROOFS[id];
        const roofed = roofP && l.h < 40 && r() < roofP[0];
        if (id === "down" && l.h > 110) {
          const pod = 3.6 * (4 + Math.floor(r() * 3));
          B(0, 0, sx, sz, l.b, gy + pod, 0);
          let k = 0.62 + r() * 0.2, y = l.b;
          const tiers = r() < 0.35 ? 1 : r() < 0.6 ? 2 : 3, glass = r() < 0.55 ? 4 : 0;
          for (let s = 0; s < tiers; s++) {
            const yTop = s === tiers - 1 ? l.t : gy + q36((l.h * (s + 1) * (0.9 + r() * 0.15)) / tiers);
            B(0, 0, sx * k, sz * k, y, yTop, glass, s === tiers - 1 ? l : undefined);
            y = yTop;
            k *= 0.78 + r() * 0.1;
          }
          if (r() < 0.5) B(0, 0, sx * k * 0.7, sz * k * 0.7, l.t, l.t + 6 + r() * 14, 4);
        } else if (!roofed && l.h > 18 && Math.min(l.hx, l.hy) > 8 && r() < 0.45) {
          const sb = 3.6 * (1 + Math.floor(r() * (l.h > 40 ? 4 : 2)));
          const inset = 2 + r() * 3;
          B(0, 0, sx, sz, l.b, l.t - sb, st0);
          B(0, 0, sx - inset * 2, sz - inset * 2, l.t - sb, l.t, st0, l);
        } else if (Math.max(l.hx, l.hy) > 14 && r() < 0.5) {
          const along = l.hx >= l.hy, L = along ? sx : sz, f = 0.35 + r() * 0.3;
          const h2 = q36(l.h * (0.55 + r() * 0.8));
          for (const [c0, c1, hh] of [[-L / 2, -L / 2 + L * f, l.h], [-L / 2 + L * f, L / 2, h2]]) {
            const mid = (c0 + c1) / 2, len = c1 - c0;
            const bx = along ? B(mid, 0, len, sz, l.b, gy + hh, st0, l) : B(0, mid, sx, len, l.b, gy + hh, st0, l);
            if (roofed) boxes[bx - 1].roof = roofP;
          }
        } else {
          B(0, 0, sx, sz, l.b, l.t, st0, l);
          if (roofed) boxes[boxes.length - 1].roof = roofP;
        }
        if (l.dd.id === "works" && r() < 0.35) {
          const ox = l.hx * 0.6 * (r() < 0.5 ? -1 : 1), oy = l.hy * 0.6 * (r() < 0.5 ? -1 : 1);
          stacks.push({ u: l.u + f1[0] * ox + f2[0] * oy, v: l.v + f1[1] * ox + f2[1] * oy, rad: 3 + r() * 4, y0: l.b, y1: l.t + 25 + r() * 55 });
        }
      }
      // Smokestacks on irregular Engine Works lots too
      for (const pl of polyLots) if (pl.dd.id === "works" && r() < 0.28) {
        stacks.push({ u: pl.u, v: pl.v, rad: 3 + r() * 3.5, y0: pl.b, y1: pl.t + 25 + r() * 50 });
      }
      // Sky bridges between tall Downtown towers
      const tall = lots.filter((l) => l.dd.id === "down" && l.h > 145);
      let nb = 0;
      for (let i = 0; i < tall.length && nb < 16; i++) for (let j = i + 1; j < tall.length && nb < 16; j++) {
        const A = tall[i], B = tall[j];
        const du = B.u - A.u, dv = B.v - A.v, d = Math.hypot(du, dv);
        if (d < 85 || d > 135) continue;
        if (r() < 0.65) continue;
        const y = Math.min(A.t, B.t) * (0.45 + r() * 0.3);
        if (!USE_CROWN || (Math.hypot(A.u, A.v) > 480 && Math.hypot(B.u, B.v) > 480)) {
          boxes.push({ u: (A.u + B.u) / 2, v: (A.v + B.v) / 2, a: Math.atan2(dv, du), sx: d * 0.72, sz: 9, y0: y, y1: y + 7.2, tone: 0x8fa3b0, style: 4 });
        }
        nb++;
      }
      // (Organic Sky Well cafés & balconies now built in 33w-skywell.js)
    }
    const rotFor = (a) => { const [eu, ev] = e1(a); const dx = D.x * eu + P.x * ev, dz = D.y * eu + P.y * ev; return Math.atan2(-dz, dx); };

    // CC0 Surface textures (tex/)
    const TX = (() => {
      const L = new THREE.TextureLoader(), out = {};
      for (const k of ["brick", "plaster", "concrete", "asphalt", "grass"]) for (const s of ["col", "nrm"]) {
        const t = L.load(`tex/${k}_${s}.jpg`);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = THREE.NoColorSpace;
        t.anisotropy = 8;
        out[k + "_" + s] = t;
      }
      return out;
    })();
    C.TX = TX;

    // Shared building fragment shader (used by both instanced boxes & extruded irregular polygons)
    const patchBldFragment = (sh) => {
      Object.assign(sh.uniforms, { tBrC: { value: TX.brick_col }, tBrN: { value: TX.brick_nrm }, tPlC: { value: TX.plaster_col }, tPlN: { value: TX.plaster_nrm }, tCoC: { value: TX.concrete_col }, tCoN: { value: TX.concrete_nrm } });
      Object.assign(sh.uniforms, cityU);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vCP;
        varying vec3 vCN;
        varying vec2 vSeed;
        varying vec3 vSwap;
        varying float vStyle;
        varying float vTop;
        varying float vBase;
        varying float vFoot;
        uniform float uNight;
        uniform float uCityHour; // round 23: clock for window lights
        uniform vec3 uTowerEye;
        uniform sampler2D tBrC, tBrN, tPlC, tPlN, tCoC, tCoN;
        float cHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float cBayer4(vec2 p) {
          vec2 c = floor(mod(p, 4.0)), c0 = mod(c, 2.0), c1 = floor(c * 0.5);
          return (abs(c0.x - c0.y) * 8.0 + c0.y * 4.0 + abs(c1.x - c1.y) * 2.0 + c1.y + 0.5) / 16.0;
        }
        float cPulse(float x, float a, float b, float fw) {
          float w = max(fw, 1e-4);
          float len = b - a;
          if (w >= 1.35) return len;
          float x0 = x - 0.5 * w, x1 = x + 0.5 * w;
          float i0 = floor(x0) * len + clamp(fract(x0) - a, 0.0, len);
          float i1 = floor(x1) * len + clamp(fract(x1) - a, 0.0, len);
          return mix(clamp((i1 - i0) / w, 0.0, 1.0), len, smoothstep(0.65, 1.35, w));
        }
        float cNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(cHash(vec3(i, 7.0)), cHash(vec3(i + vec2(1.0, 0.0), 7.0)), f.x), mix(cHash(vec3(i + vec2(0.0, 1.0), 7.0)), cHash(vec3(i + vec2(1.0), 7.0)), f.x), f.y);
        }`)
        .replace("#include <clipping_planes_fragment>", `if (uTowerEye.z > 0.5 && vSwap.z > 0.5) {
          float swD = length(vSwap.xy - uTowerEye.xy) - vSwap.z;
          float sw1 = uTowerEye.z + 15.0;
          if (swD < sw1) {
            float swT = smoothstep(uTowerEye.z - 15.0, sw1, swD);
            if (cBayer4(gl_FragCoord.xy) >= swT) discard;
          }
        }
#include <clipping_planes_fragment>`)
        .replace("#include <color_fragment>", `#include <color_fragment>
        float cRoof = step(0.5, vCN.y);
        float st = floor(vStyle + 0.5);
        float h1 = cHash(vec3(vSeed, 1.0)), h2 = cHash(vec3(vSeed, 2.0)), h3 = cHash(vec3(vSeed, 5.0));
        float green = step(4.5, st);
        if (green > 0.5) st = 1.0;
        if (st < 0.5 && h2 < 0.3) st = 4.0;
        vec2 cT = vec2(-vCN.z, vCN.x) / max(length(vCN.xz), 1e-3);
        float along = dot(vCP.xz, cT);
        float cSet = st > 3.5 ? 0.0 : (st > 1.5 && st < 2.5) ? 1.0 : (st > 0.5 && st < 1.5) ? 2.0 : 3.0;
        vec2 cUV = vec2(mod(along, 600.0), vCP.y - vBase) / (cSet < 1.5 ? 1.5 : cSet < 2.5 ? 2.5 : 3.0);
        vec2 cDx = dFdx(cUV), cDy = dFdy(cUV);
        vec3 cTexN = vec3(0.0, 0.0, 1.0);
        float cTexL = 1.0;
        if (cRoof < 0.5 && cSet > 0.5) {
          vec3 tc, tn;
          if (cSet < 1.5) { tc = textureGrad(tBrC, cUV, cDx, cDy).rgb; tn = textureGrad(tBrN, cUV, cDx, cDy).rgb; cTexL = dot(tc, vec3(0.3, 0.59, 0.11)) / 0.605; }
          else if (cSet < 2.5) { tc = textureGrad(tPlC, cUV, cDx, cDy).rgb; tn = textureGrad(tPlN, cUV, cDx, cDy).rgb; cTexL = dot(tc, vec3(0.3, 0.59, 0.11)) / 0.831; }
          else { tc = textureGrad(tCoC, cUV, cDx, cDy).rgb; tn = textureGrad(tCoN, cUV, cDx, cDy).rgb; cTexL = dot(tc, vec3(0.3, 0.59, 0.11)) / 0.723; }
          cTexN = tn * 2.0 - 1.0;
        }
        float gy = vCP.y - vBase - 1.5;
        float topD = vTop - vCP.y;
        vec3 wallC = diffuseColor.rgb;
        vec3 col = wallC;
        vec3 cEm = vec3(0.0);
        float cGlass = 0.0;
        float cAA = 0.0;
        if (cRoof > 0.5) {
          float rAA = smoothstep(0.15, 0.75, length(fwidth(vCP.xz)) * 1.5);
          float n = mix(cHash(vec3(floor(vCP.xz * 1.5), 3.0)), 0.5, rAA);
          col = mix(vec3(0.17, 0.17, 0.18), vec3(0.47, 0.45, 0.42), h2) * (0.9 + n * 0.15) * mix(vec3(1.0), wallC * 1.6, 0.25);
          if (green > 0.5 && h3 > 0.15) {
            float path = max(cPulse(vCP.x / 7.0, 0.88, 1.0, fwidth(vCP.x / 7.0)), cPulse(vCP.z / 7.0, 0.88, 1.0, fwidth(vCP.z / 7.0)));
            col = mix(mix(vec3(0.13, 0.24, 0.09), vec3(0.24, 0.34, 0.13), n), vec3(0.55, 0.52, 0.46), path);
          }
        } else {
          float FH = st < 0.5 ? 3.8 : st < 1.5 ? 3.0 : st < 2.5 ? 3.4 : st < 3.5 ? 6.0 : 3.6;
          float BW = st < 0.5 ? 3.0 : st < 1.5 ? 3.2 : st < 2.5 ? 2.6 : st < 3.5 ? 12.0 : 1.5;
          vec4 WB = st < 0.5 ? vec4(0.06, 0.94, 0.2, 0.92) : st < 1.5 ? vec4(0.22, 0.78, 0.3, 0.82) : st < 2.5 ? vec4(0.3, 0.7, 0.14, 0.84) : st < 3.5 ? vec4(0.04, 0.96, 0.6, 0.78) : vec4(0.05, 0.95, 0.14, 0.98);
          if (st < 3.5) BW *= 0.8 + 0.45 * h2;
          if (st > 0.5 && st < 2.5) { float ws = (h3 - 0.5) * 0.18; WB.xy += vec2(ws, -ws); }
          if (st > 0.5 && st < 1.5 && h3 < 0.18) WB = vec4(0.0, 1.0, 0.32, 0.78);
          float WA = (WB.y - WB.x) * (WB.w - WB.z);
          float fl = gy / FH, bay = along / BW;
          float fy = fract(fl), fx = fract(bay);
          float fwY = fwidth(fl), fwX = fwidth(bay);
          float aa = smoothstep(0.12, 0.72, max(fwX, fwY));
          cAA = aa;
          float upper = max(step(4.4, gy), step(gy, -0.4) * step(2.6, vCP.y - vFoot));
          float win = cPulse(bay, WB.x, WB.y, fwX) * cPulse(fl, WB.z, WB.w, fwY);
          float w = win * upper;
          float sl = cPulse(fl, 0.0, 0.07, fwY) * upper;
          if (st > 1.5 && st < 2.5) col *= 0.9 + 0.1 * cPulse(vCP.y * 4.0, 0.5, 1.0, fwidth(vCP.y * 4.0));
          if (st > 2.5 && st < 3.5) col *= 0.86 + 0.14 * cPulse(along / 0.6, 0.5, 1.0, fwidth(along / 0.6));
          float nK = 1.0 - clamp(fwidth(along) * 4.0, 0.0, 1.0);
          vec2 wp = vec2(mod(along, 512.0), gy);
          if (nK > 0.0 && st < 3.5) {
            float vn = cNoise(wp * 1.3) * 0.45 + cNoise(wp * 0.35 + h1 * 9.0) * 0.55;
            col *= 1.0 + (vn - 0.5) * 0.16 * nK;
            float streak = cNoise(vec2(wp.x * 2.2, wp.y * 0.08 + h2 * 20.0));
            col *= 1.0 - 0.12 * smoothstep(0.5, 0.95, streak) * nK * (st > 0.5 ? 1.0 : 0.5);
          }
          col *= mix(1.0, cTexL * cTexL, cSet < 1.5 ? 0.95 : 0.55);
          vec3 glassC = (st < 0.5 || st > 3.5) ? vec3(0.1, 0.14, 0.18) : vec3(0.05, 0.06, 0.07);
          float wW = (WB.y - WB.x) * BW, wH = (WB.w - WB.z) * FH;
          float wx = (fx - WB.x) * BW, wy = (fy - WB.z) * FH;
          float wK = nK * upper * (1.0 - aa);
          float wFrame = 0.0, curt = 0.0;
          if (wK > 0.0 && st < 3.5) {
            float wid = cHash(vec3(floor(bay), floor(fl), vSeed.x * 0.37 + 2.0));
            glassC += vec3(0.1, 0.13, 0.17) * smoothstep(0.2, 1.0, wy / wH) * (1.0 - uNight) * wK;
            curt = step(wid, 0.35) * max(step(wx, wW * (0.18 + 0.1 * wid)), step(wW * (0.82 - 0.1 * wid), wx));
            glassC = mix(glassC, mix(vec3(0.5, 0.45, 0.36), vec3(0.42, 0.2, 0.16), step(0.15, wid)) * 0.6, curt * win * wK);
            float fr = 0.06;
            float inner = step(fr, wx) * step(wx, wW - fr) * step(fr, wy) * step(wy, wH - fr);
            float bars = st > 0.5 && wW > 0.9 ? max(step(abs(wx - wW * 0.5), 0.03), step(abs(wy - wH * 0.74), 0.03)) : 0.0;
            wFrame = win * max(1.0 - inner, bars) * wK;
            float sill = step(-0.09, wy) * step(wy, 0.0) * step(-0.07, wx) * step(wx, wW + 0.07) * wK * step(st, 2.5) * step(0.5, st);
            col = mix(col, wallC * 1.2 + 0.06, sill);
          }
          col = mix(col, glassC, w);
          if (wK > 0.0 && st < 3.5) {
            vec3 frameC = st < 0.5 ? vec3(0.1, 0.11, 0.12) : h1 > 0.45 ? vec3(0.82, 0.81, 0.77) : vec3(0.22, 0.17, 0.13);
            col = mix(col, frameC, wFrame);
            float rev = win * max(1.0 - smoothstep(0.0, 0.16, wH - wy), 1.0 - smoothstep(0.0, 0.1, wx)) * (1.0 - wFrame);
            col *= 1.0 - 0.45 * rev * wK;
          }
          col = mix(col, col * 0.62, sl * (1.0 - w) * step(st, 3.5));
          if (st < 1.5 && st > 0.5) {
            float bal = step(0.55, cHash(vec3(floor(bay), floor(fl * 0.5), 9.0))) * cPulse(fl, 0.02, 0.3, fwY) * upper * (1.0 - aa);
            col = mix(col, mix(wallC * 0.45, vec3(0.2, 0.33, 0.13), green), bal * 0.85);
          }
          float corn = step(topD, 0.9) * step(st, 3.5);
          col = mix(col, st > 1.5 && st < 2.5 ? wallC * 1.15 + 0.06 : wallC * 0.55, corn);
          float ground = 1.0 - upper;
          if (st > 2.5 && st < 3.5) {
            float dr = ground * cPulse(along / 24.0, 0.3, 0.7, fwidth(along / 24.0)) * step(gy, 4.0) * step(-0.5, gy);
            col = mix(col, vec3(0.15, 0.16, 0.17), dr);
          } else {
            float sp = ground * step(0.4, gy) * step(gy, 3.6) * cPulse(along / 6.0, 0.06, 0.94, fwidth(along / 6.0));
            float aw = ground * step(3.75, gy) * step(gy, 4.35);
            vec3 awC = mix(mix(vec3(0.55, 0.16, 0.12), vec3(0.12, 0.32, 0.22), step(0.4, h1)), vec3(0.75, 0.6, 0.3), step(0.75, h1));
            col = mix(col, vec3(0.035, 0.04, 0.045), sp);
            col = mix(col, awC, aw);
            float spDet = mix(step(0.07, fract(along / 1.5)) * step(0.25, cHash(vec3(floor(along / 6.0), vSeed))), 0.69, smoothstep(0.15, 0.75, fwidth(along / 1.5)));
            float nhSp = uCityHour < 12.0 ? uCityHour + 24.0 : uCityHour;
            float shopOpen = max(mix(1.0, 0.22, smoothstep(22.0, 24.5, nhSp)), smoothstep(29.8, 31.0, nhSp));
            cEm += vec3(1.0, 0.78, 0.50) * sp * (0.03 + uNight * 0.16 * shopOpen) * (0.55 + 0.45 * step(1.1, gy)) * spDet;
            w = max(w, sp * 0.35);
          }
          // round 23: the city goes to sleep - offices 70% lit at dusk -> 10% by 22:00, homes 60% -> 8% by 02:00,
          // each window with its own switch-off time; some back on from 05:30. nh = continuous night hour, 00:00 = 24.
          float nh = uCityHour < 12.0 ? uCityHour + 24.0 : uCityHour;
          bool isOff = (st < 0.5 || st > 3.5);
          float sleepP = isOff ? mix(0.70, 0.10, smoothstep(19.0, 22.0, nh)) : mix(0.60, 0.08, smoothstep(21.0, 26.0, nh));
          float wakeP = (isOff ? 0.16 : 0.22) * smoothstep(29.5, 31.2, nh);
          float wId = cHash(vec3(floor(bay), floor(fl), vSeed.x + vSeed.y * 3.1));
          float wWake = cHash(vec3(floor(bay), floor(fl), vSeed.y * 5.7 + 1.9));
          float lit = max(step(wId, sleepP), step(wWake, wakeP));
          float litP = 1.0 - (1.0 - sleepP) * (1.0 - wakeP);
          float duskOn = smoothstep(0.05 + wWake * 0.32, 0.20 + wWake * 0.32, uNight);
          float duskAvg = smoothstep(0.10, 0.48, uNight);
          float wh = cHash(vec3(floor(bay), floor(fl), 4.0));
          vec3 glow = isOff ? mix(vec3(1.0, 0.88, 0.70), vec3(0.78, 0.88, 1.0), step(0.8, cHash(vec3(floor(fl), vSeed)))) : mix(vec3(1.0, 0.58, 0.24), vec3(1.0, 0.78, 0.46), wh);
          vec3 glowAvg = isOff ? mix(vec3(1.0, 0.88, 0.70), vec3(0.78, 0.88, 1.0), 0.2) : vec3(1.0, 0.68, 0.35);
          float inside = mix(1.0, (0.65 + 0.6 * clamp(wy / max(wH, 0.1), 0.0, 1.0)) * (1.0 - 0.5 * curt), wK);
          vec3 emNear = glow * win * inside * (1.0 - wFrame) * lit * (0.015 + uNight * duskOn * (0.24 + 0.20 * wh));
          vec3 emFar = glowAvg * WA * litP * (0.015 + uNight * duskAvg * 0.34);
          cEm += upper * mix(emNear, emFar, aa);
          cGlass = w * (1.0 - wFrame);
          float plinth = (1.0 - step(-0.3, gy)) * (1.0 - upper);
          col = mix(col, wallC * 0.5 + vec3(0.03), plinth);
          cGlass *= 1.0 - plinth;
          col *= 0.72 + 0.28 * smoothstep(-2.0, 7.0, gy) * mix(1.0, 0.85, plinth);
          col *= 1.0 + 0.08 * smoothstep(20.0, 120.0, gy);
          float pool = 0.55 + 0.45 * cos(6.2832 * (wp.x / 30.0 + h1));
          cEm += col * (1.0 - cGlass) * vec3(1.0, 0.72, 0.42) * uNight * 0.65 * (1.0 - smoothstep(0.0, 11.0, gy)) * step(-2.0, gy) * pool;
        }
        diffuseColor.rgb = col;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nfloat cTw = step(3.5, st) * (1.0 - cRoof);\nfloat cSpAA = max(cAA * 0.65, clamp(length(fwidth(vCN)) * 2.0, 0.0, 1.0));\nroughnessFactor = mix(roughnessFactor, mix(mix(0.3, 0.1, cTw), 0.42, cSpAA), cGlass * (1.0 - uNight));")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, mix(mix(0.25, 0.75, cTw), 0.30, cSpAA), cGlass * (1.0 - uNight));")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEm;")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        if (cRoof < 0.5 && cSet > 0.5) {
          float nS = (cSet < 1.5 ? 1.0 : 0.6) * (1.0 - smoothstep(0.25, 1.1, max(length(cDx), length(cDy))));
          vec3 nw = normalize(vec3(cT.x, 0.0, cT.y) * cTexN.x * nS + vec3(0.0, 1.0, 0.0) * cTexN.y * nS + normalize(vCN) * cTexN.z);
          normal = normalize(mix(normal, normalize((viewMatrix * vec4(nw, 0.0)).xyz), 1.0 - cGlass));
        }`);
    };

    // 1) Instanced rectangular boxes + roofs + stacks
    {
      const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
      const mat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.1 }), "cityBlds", kU);
      const prev = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec2 vSeed;\nvarying vec3 vSwap;\nattribute float aStyle;\nattribute float aGround;\nattribute vec3 aSwap;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          vCP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          vFoot = instanceMatrix[3].y;
          vCN = normalize(mat3(instanceMatrix) * objectNormal);
          vSeed = instanceMatrix[3].xz;
          vSwap = aSwap;
          vStyle = aStyle;
          vBase = aGround > 1.0 ? aGround - 10000.0 : instanceMatrix[3].y;
          vTop = instanceMatrix[3].y + length(instanceMatrix[1].xyz);`);
        patchBldFragment(sh);
      };
      mat.customProgramCacheKey = () => "cityBlds11";
      C.bldMat = mat;
      geo.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => o.style ?? 1)), 1));
      geo.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => (o.gy != null ? o.gy - 1.5 + 10000 : 0))), 1));
      const swapBoxA = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, boxes.length) * 3), 3);
      geo.setAttribute("aSwap", swapBoxA);
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, boxes.length));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
      const col = new THREE.Color();
      const rc = rng(911), shade = new Map();
      boxes.forEach((o, k) => {
        const [x, z] = toXZ(o.u, o.v);
        q.setFromAxisAngle(Y1, rotFor(o.a));
        m4.compose(pos.set(x, o.y0, z), q, sc.set(o.sx, o.y1 - o.y0, o.sz));
        mesh.setMatrixAt(k, m4);
        const key = o.top || o;
        if (!shade.has(key)) shade.set(key, [(rc() - 0.5) * 0.03, (rc() - 0.5) * 0.12, (rc() - 0.5) * 0.12]);
        const [dh, ds, dl] = shade.get(key);
        mesh.setColorAt(k, col.setHex(o.tone).offsetHSL(dh, ds, dl));
        if (o.lot && (o.top || o.lot.boxColor == null)) { o.lot.boxColor = col.getHex(); o.lot.boxStyle = o.style; }
      });
      add(mesh, 0);

      // Pitched hipped roofs on rectangular houses/sheds
      const roofed = boxes.filter((o) => o.roof);
      if (roofed.length) {
        const rg = new THREE.BufferGeometry();
        const hp = 0.28;
        const Vt = [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5], [-0.5 + hp, 1, 0], [0.5 - hp, 1, 0]];
        const T = [[0, 4, 5], [0, 5, 1], [1, 5, 2], [2, 5, 4], [2, 4, 3], [3, 4, 0]];
        const pa = [];
        const v3a = new THREE.Vector3(), v3b = new THREE.Vector3(), v3c = new THREE.Vector3();
        for (const t of T) {
          const [A2, B2, C2] = t.map((i) => Vt[i]);
          v3a.set(B2[0] - A2[0], B2[1] - A2[1], B2[2] - A2[2]);
          v3b.set(C2[0] - A2[0], C2[1] - A2[1], C2[2] - A2[2]);
          v3c.crossVectors(v3a, v3b);
          const mx = (A2[0] + B2[0] + C2[0]) / 3, my = (A2[1] + B2[1] + C2[1]) / 3 - 0.2, mz = (A2[2] + B2[2] + C2[2]) / 3;
          pa.push(...(v3c.x * mx + v3c.y * my + v3c.z * mz >= 0 ? [...A2, ...B2, ...C2] : [...A2, ...C2, ...B2]));
        }
        rg.setAttribute("position", new THREE.Float32BufferAttribute(pa, 3));
        rg.computeVertexNormals();
        const rm = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0.05, flatShading: true }), "cityRoofs", kU);
        const rp = rm.onBeforeCompile;
        rm.onBeforeCompile = (sh, rr) => {
          rp(sh, rr);
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vRY;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRY = (instanceMatrix * vec4(transformed, 1.0)).y;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vRY;").replace("#include <color_fragment>", `#include <color_fragment>
            { float c = vRY * 2.6; float k = clamp(fwidth(c) * 1.5 - 0.3, 0.0, 1.0);
              diffuseColor.rgb *= mix(0.8 + 0.2 * smoothstep(0.15, 0.3, fract(c)), 0.9, k); }`);
        };
        rm.customProgramCacheKey = () => "cityRoofs1";
        const roofs = new THREE.InstancedMesh(rg, rm, roofed.length);
        const rr2 = rng(913);
        roofed.forEach((o, k) => {
          const [x, z] = toXZ(o.u, o.v);
          const long = o.sx >= o.sz, span = long ? o.sz : o.sx, len = long ? o.sx : o.sz;
          q.setFromAxisAngle(Y1, rotFor(o.a + (long ? 0 : Math.PI / 2)));
          m4.compose(pos.set(x, o.y1 - 0.05, z), q, sc.set(len + 1.0, Math.min(9, span * o.roof[1]), span + 1.0));
          roofs.setMatrixAt(k, m4);
          const cs = o.roof[2];
          roofs.setColorAt(k, col.setHex(cs[Math.floor(rr2() * cs.length)]).offsetHSL(0, 0, (rr2() - 0.5) * 0.06));
        });
        add(roofs, 0);
        C.roofsMesh = roofs; C.roofed = roofed;
      }
      // (Claude, 12-06) Hide or show a lot's boxes and roofs: the Old Quarter's kit
      // houses (33k-kithouses.js) take their place when you're near. Polygon lots
      // are hidden in their own mesh (C.setPolyLot, below).
      {
        const byLot = new Map(), keep = new Map(), Z = new THREE.Matrix4().makeScale(0, 0, 0), tmp = new THREE.Matrix4();
        const note = (im, list) => list.forEach((o, k) => { if (!o.lot) return; if (!byLot.has(o.lot)) byLot.set(o.lot, []); byLot.get(o.lot).push([im, k]); });
        note(mesh, boxes);
        if (C.roofsMesh) note(C.roofsMesh, C.roofed);
        C.noteLotMesh = note;
        C.markTowerSwap = (lot, cx, cz, rad) => {
          if (lot.poly) C.markPolySwap?.(lot, cx, cz, rad);
          for (const [im, k] of byLot.get(lot) || []) {
            if (im === mesh) { swapBoxA.setXYZ(k, cx, cz, rad); swapBoxA.needsUpdate = true; }
          }
        };
        C.setLotBoxes = (lot, visible) => {
          if (lot.poly) C.setPolyLot?.(lot, visible);
          for (const [im, k] of byLot.get(lot) || []) {
            const key = im.id + ":" + k;
            if (!visible) { if (!keep.has(key)) { im.getMatrixAt(k, tmp); keep.set(key, tmp.clone()); } im.setMatrixAt(k, Z); }
            else if (keep.has(key)) { im.setMatrixAt(k, keep.get(key)); keep.delete(key); }
            im.instanceMatrix.needsUpdate = true;
          }
        };
      }
      stacks.length = 0; // 2026-12-08 (Steven): smokestacks removed (filler)
      if (stacks.length) {
        const sm2 = farLayer(new THREE.MeshStandardMaterial({ color: 0x5b524c, roughness: 0.7, metalness: 0.3 }), "cityStack", kU);
        const st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.8, 1, 1, 12).translate(0, 0.5, 0), sm2, stacks.length);
        stacks.forEach((s, k) => {
          const [x, z] = toXZ(s.u, s.v);
          st.setMatrixAt(k, m4.makeScale(s.rad, s.y1 - s.y0, s.rad).setPosition(x, s.y0, z));
          C.solid.push({ c: [0, 1, 2, 3, 4, 5].map((i) => [s.u + Math.cos(i * 1.047) * s.rad, s.v + Math.sin(i * 1.047) * s.rad]), b: s.y0, t: s.y1 });
        });
        add(st, 0);
      }
    }

    // 2) True Extruded Polygon Buildings for triangles, curved wedges & irregular corner lots (1 draw call!)
    if (polyLots.length) {
      const pPos = [], pNrm = [], pCol = [], pSeed = [], pStyle = [], pGround = [], pTop = [], pFoot = [];
      const rp = rng(915), col = new THREE.Color();
      const pushVert = (x, y, z, nx, ny, nz, c, sx, sz, st, g0, topY, footY) => {
        pPos.push(x, y, z); pNrm.push(nx, ny, nz); pCol.push(c.r, c.g, c.b);
        pSeed.push(sx, sz); pStyle.push(st); pGround.push(g0); pTop.push(topY); pFoot.push(footY);
      };
      for (const pl of polyLots) {
        pl.vr = [pPos.length / 3]; // its vertices' range, for hiding it (C.setPolyLot)
        const ptsXZ = pl.poly.map(([u, v]) => toXZ(u, v));
        const [sx, sz] = toXZ(pl.u, pl.v);
        const st = styleOf(pl.dd.id, pl.dd.id === "down" && pl.h > 95 && rp() < 0.5);
        col.setHex(pl.tone).offsetHSL((rp() - 0.5) * 0.03, (rp() - 0.5) * 0.12, (rp() - 0.5) * 0.12);
        pl.boxColor = col.getHex(); pl.boxStyle = st;
        const y0 = pl.b, y1 = pl.t, g0 = pl.gy - 1.5;
        // Extruded outward-facing walls
        for (let i = 0; i < ptsXZ.length; i++) {
          const [ax, az] = ptsXZ[i], [bx, bz] = ptsXZ[(i + 1) % ptsXZ.length];
          const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
          if (l < 0.2) continue;
          const nx = dz / l, nz = -dx / l; // outward normal for CCW (u, v) mapped to (x, z)
          pushVert(ax, y0, az, nx, 0, nz, col, sx, sz, st, g0, y1, y0);
          pushVert(ax, y1, az, nx, 0, nz, col, sx, sz, st, g0, y1, y0);
          pushVert(bx, y0, bz, nx, 0, nz, col, sx, sz, st, g0, y1, y0);
          pushVert(ax, y1, az, nx, 0, nz, col, sx, sz, st, g0, y1, y0);
          pushVert(bx, y1, bz, nx, 0, nz, col, sx, sz, st, g0, y1, y0);
          pushVert(bx, y0, bz, nx, 0, nz, col, sx, sz, st, g0, y1, y0);
        }
        // Roof cap via ShapeUtils.triangulateShape
        const v2s = ptsXZ.map(([x, z]) => new THREE.Vector2(x, z));
        const tris = THREE.ShapeUtils.triangulateShape(v2s, []);
        for (const [ia, ib, ic] of tris) {
          const A2 = ptsXZ[ia], B2 = ptsXZ[ib], C2 = ptsXZ[ic];
          // Ensure upward normal (+y)
          const crossY = (B2[1] - A2[1]) * (C2[0] - A2[0]) - (B2[0] - A2[0]) * (C2[1] - A2[1]);
          const ord = crossY >= 0 ? [A2, B2, C2] : [A2, C2, B2];
          for (const pt of ord) pushVert(pt[0], y1, pt[1], 0, 1, 0, col, sx, sz, st, g0, y1, y0);
        }
        pl.vr.push(pPos.length / 3);
      }
      const pg = new THREE.BufferGeometry();
      pg.setAttribute("position", new THREE.Float32BufferAttribute(pPos, 3));
      pg.setAttribute("normal", new THREE.Float32BufferAttribute(pNrm, 3));
      pg.setAttribute("color", new THREE.Float32BufferAttribute(pCol, 3));
      pg.setAttribute("aSeed", new THREE.Float32BufferAttribute(pSeed, 2));
      pg.setAttribute("aStyle", new THREE.Float32BufferAttribute(pStyle, 1));
      pg.setAttribute("aGround", new THREE.Float32BufferAttribute(pGround, 1));
      pg.setAttribute("aTop", new THREE.Float32BufferAttribute(pTop, 1));
      pg.setAttribute("aFoot", new THREE.Float32BufferAttribute(pFoot, 1));
      const hideA = new THREE.Float32BufferAttribute(new Float32Array(pPos.length / 3), 1);
      pg.setAttribute("aHide", hideA);
      const swapPolyA = new THREE.Float32BufferAttribute(new Float32Array(pPos.length), 3);
      pg.setAttribute("aSwap", swapPolyA);
      C.setPolyLot = (pl, visible) => {
        if (!pl.vr) return;
        hideA.array.fill(visible ? 0 : 1, pl.vr[0], pl.vr[1]);
        hideA.needsUpdate = true;
      };
      C.markPolySwap = (pl, cx, cz, rad) => {
        if (!pl.vr) return;
        for (let i = pl.vr[0]; i < pl.vr[1]; i++) swapPolyA.setXYZ(i, cx, cz, rad);
        swapPolyA.needsUpdate = true;
      };
      const pMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, metalness: 0.1 }), "cityBldsPoly", kU);
      const pPrev = pMat.onBeforeCompile;
      pMat.onBeforeCompile = (sh, rr) => {
        pPrev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec3 vSwap;\nattribute vec2 aSeed;\nattribute float aStyle;\nattribute float aGround;\nattribute float aTop;\nattribute float aFoot;\nattribute float aHide;\nattribute vec3 aSwap;\nvarying vec2 vSeed;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          if (aHide > 0.5) transformed = vec3(0.0);
          vCP = transformed;
          vCN = normalize(objectNormal);
          vSeed = aSeed;
          vSwap = aSwap;
          vStyle = aStyle;
          vBase = aGround;
          vTop = aTop;
          vFoot = aFoot;`);
        patchBldFragment(sh);
      };
      pMat.customProgramCacheKey = () => "cityBldsPoly2";
      add(new THREE.Mesh(pg, pMat), 0);
    }

    // ---------- Landmarks ----------
    const seeThrough = (m) => {
      const p = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => { p(sh, rr); sh.fragmentShader = sh.fragmentShader.replace("#include <premultiplied_alpha_fragment>", "gl_FragColor.a *= diffuseColor.a;\n#include <premultiplied_alpha_fragment>"); };
      m.transparent = false;
      m.depthWrite = false;
      return m;
    };
    const landmarks = [];
    const put = (geo, mat, u, v, y, a = 0, order = 0) => {
      const [x, z] = toXZ(u, v);
      const o = add(new THREE.Mesh(geo, mat), order);
      o.position.set(x, y, z);
      o.rotation.y = rotFor(a);
      return o;
    };
    const ring = (u, v, rad, b, t, n = 16) => C.solid.push({ c: Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * Math.PI * 2) * rad, v + Math.sin((i / n) * Math.PI * 2) * rad]), b, t });
    const rect = (u, v, a, hx, hy, b, t) => { const [f1, f2] = [e1(a), e2(a)]; C.solid.push({ c: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [u + f1[0] * hx * sx + f2[0] * hy * sy, v + f1[1] * hx * sx + f2[1] * hy * sy]), b, t }); };
    const stoneM = farLayer(new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.85 }), "cityStone", kU);
    const metalM = farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.35, metalness: 0.8 }), "cityMetal", kU);
    const whiteM = farLayer(new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5, metalness: 0.1 }), "cityWhite", kU);
    const greenM = farLayer(new THREE.MeshStandardMaterial({ color: 0x3d6b2c, roughness: 0.9 }), "cityGreen", kU);
    const glowM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), "cityGlow", kU);
    C.glowM = glowM;

    // Seven Spires (replaced by The Spine when Crown District is active; ?crown=0 restores Seven Spires)
    if (!USE_CROWN) {
      const r = rng(906);
      const tipM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), "cityTip", kU);
      const spireM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.28, metalness: 0.9 }), "citySpire", kU);
      {
        const prev = spireM.onBeforeCompile;
        spireM.onBeforeCompile = (sh, rr) => {
          prev(sh, rr);
          sh.uniforms.uNight = cityU.uNight;
          sh.uniforms.uCityHour = cityU.uCityHour;
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSp;\nattribute float aH;\nvarying float vH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSp = position;\nvH = aH;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSp;\nvarying float vH;\nuniform float uNight;\nuniform float uCityHour;\nfloat spH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            {
              float fl = vSp.y / 4.2, ang = atan(vSp.x, vSp.z) / 6.2832 * 18.0;
              float low = 1.0 - smoothstep(vH * 0.6, vH * 0.66, vSp.y);
              float win = step(0.22, fract(fl)) * step(fract(fl), 0.82) * step(0.12, fract(ang)) * step(fract(ang), 0.88) * low;
              float k = clamp(fwidth(fl) * 2.0, 0.0, 1.0);
              win = mix(win, 0.5 * low, k);
              // round 23: offices empty out through the evening, a few windows back on before dawn
              float nh = uCityHour < 12.0 ? uCityHour + 24.0 : uCityHour;
              float spSleep = mix(0.65, 0.09, smoothstep(19.5, 24.0, nh));
              float spWake = 0.18 * smoothstep(29.5, 31.2, nh);
              float lit = max(step(spH(vec3(floor(fl), floor(ang), vH)), spSleep), step(spH(vec3(floor(fl), floor(ang), vH + 7.3)), spWake));
              float litAvg = 1.0 - (1.0 - spSleep) * (1.0 - spWake);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.12, 0.16), win * 0.6);
              totalEmissiveRadiance += vec3(1.0, 0.82, 0.58) * win * mix(lit, litAvg, k) * (0.015 + uNight * 0.40);
              float edge = 1.0 - smoothstep(0.0, 0.06, abs(fract(atan(vSp.x, vSp.z) / 6.2832 * 6.0 + 0.5) - 0.5));
              totalEmissiveRadiance += vec3(0.72, 0.82, 1.0) * edge * (0.015 + uNight * 0.28);
            }`);
        };
        spireM.customProgramCacheKey = () => "citySpire2";
      }
      const redM = farLayer(new THREE.MeshBasicMaterial({ color: 0xff2a1a }), "citySpireRed", kU);
      C.spireRedM = redM;
      const bridgeM = farLayer(new THREE.MeshStandardMaterial({ color: 0x9ab8c8, roughness: 0.08, metalness: 0.6 }), "citySpireBridge", kU);
      const centre = { h: 700, rb: 16 };
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const d = i === 0 ? 0 : 70;
        const h = i === 0 ? centre.h : 380 + r() * 160;
        const rb = i === 0 ? centre.rb : 9, rt = 1.5;
        const g = new THREE.CylinderGeometry(rt, rb, h, 6, 1).translate(0, h / 2, 0);
        g.setAttribute("aH", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(h), 1));
        const sp = add(new THREE.Mesh(g, spireM), 0);
        const sx = Math.cos(a) * d, sz = Math.sin(a) * d;
        sp.position.set(sx, 0, sz);
        const radAt = (y) => rb + (rt - rb) * (y / h);
        for (const f of [0.68, 0.78, 0.86, 0.92]) {
          const y = h * f;
          const ringM = add(new THREE.Mesh(new THREE.TorusGeometry(radAt(y) + 0.6, 0.35, 6, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6), glowM), 0);
          ringM.position.set(sx, y, sz);
        }
        const lantern = add(new THREE.Mesh(new THREE.CylinderGeometry(radAt(h * 0.95) + 0.8, radAt(h * 0.94) + 0.8, h * 0.02, 6, 1, true), tipM), 0);
        lantern.position.set(sx, h * 0.95, sz);
        const tip = add(new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? 4 : 3, 8, 6), redM), 0);
        tip.position.set(sx, h + 2, sz);
        ring(sx * D.x + sz * D.y, sx * P.x + sz * P.y, rb, -2, h, 6);
        if (i > 0) {
          const y = 210 + i * 18;
          const r0 = centre.rb + (rt - centre.rb) * (y / centre.h), r1 = radAt(y);
          const len = d - r0 - r1;
          const br = add(new THREE.Mesh(new THREE.BoxGeometry(len, 4.5, 5), bridgeM), 1);
          br.position.set(Math.cos(a) * (r0 + len / 2), y, Math.sin(a) * (r0 + len / 2));
          br.rotation.y = -a;
          const strip = add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 5.4), glowM), 0);
          strip.position.set(br.position.x, y - 2.4, br.position.z);
          strip.rotation.y = -a;
        }
      }
    }
    landmarks.push({ name: USE_CROWN ? "The Spine" : "Seven Spires", u: 0, v: 0 });

    // Organic Sky Well District + Well Tower & Viewing Apartment (33w-skywell.js)
    const [wx, wz] = toXZ(...WELL.c);
    C.well = { x: wx, z: wz, r: WELL.r, ro: WELL.ro, c: WELL.c, wellR, wellMargin };
    C.lines = C.lines ?? [];
    const coneY = (rho) => -6 * S - ((C.R - rho) / (C.R * 0.68)) * 130 * S;
    const coneGLSL = `float coneY(float rho) { return ${(-6 * S).toFixed(2)} - ((${C.R.toFixed(1)} - rho) / ${(C.R * 0.68).toFixed(1)}) * ${(130 * S).toFixed(2)}; }`;
    const hullClip = (m, key) => {
      const p = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => {
        p(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHC;").replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vHC = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vHC = transformed;
          #endif`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHC;\n${coneGLSL}`).replace("#include <clipping_planes_fragment>", "if (vHC.y < coneY(length(vHC.xz))) discard;\n#include <clipping_planes_fragment>");
      };
      m.customProgramCacheKey = () => key;
      return m;
    };
    C.skyWell = buildSkyWell({
      C, root, add, farLayer, kU, cityU, toXZ, D, P, H, e1, e2, rotFor,
      WELL, wellR, wellRo, wellMargin, wellPtUV, wellGLSL,
      coneY, coneGLSL, hullClip, seeThrough, put, ring, rect,
      stoneM, metalM, whiteM, greenM, glowM, CANAL, landmarks,
    });

    C.addOff = C.clear; // (stage 2) Engine Core .. canal: old filler landmarks, not shown
    // Engine Core at (-468, -599) + inner safety barrier on the Overlook Loop
    {
      const coreM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffb070 }), "cityCore", kU);
      C.coreM = coreM;
      const y0 = H(...BOWL.c);
      // 2026-12-08 (Steven): the glowing 'sun' Engine Core is removed (filler); the bowl (the divot) stays.
      // put(new THREE.SphereGeometry(42, 32, 16), coreM, BOWL.c[0], BOWL.c[1], y0 + 10);
      // put(new THREE.RingGeometry(46, 72, 48).rotateX(-Math.PI / 2), metalM, BOWL.c[0], BOWL.c[1], y0 + 0.3);
      if (false) for (let k = 0; k < 6; k++) { // the core's 6 pylons go with it
        const a = (k / 6) * Math.PI * 2;
        const pu = BOWL.c[0] + Math.cos(a) * 95, pv = BOWL.c[1] + Math.sin(a) * 95;
        put(new THREE.BoxGeometry(6, 46, 6).translate(0, 23, 0), metalM, pu, pv, H(pu, pv) - 1, a);
        put(new THREE.BoxGeometry(6.4, 1.5, 6.4), coreM, pu, pv, H(pu, pv) + 45, a);
        rect(pu, pv, a, 3, 3, H(pu, pv) - 2, H(pu, pv) + 46);
      }
      // ring(BOWL.c[0], BOWL.c[1], 74, y0 - 2, y0 + 60, 24); // collision round the removed core
      const guardR = 171, N = 64, railG = [];
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
        const u0 = BOWL.c[0] + Math.cos(a0) * guardR, v0 = BOWL.c[1] + Math.sin(a0) * guardR;
        const u1 = BOWL.c[0] + Math.cos(a1) * guardR, v1 = BOWL.c[1] + Math.sin(a1) * guardR;
        const yA = H(u0, v0), yB = H(u1, v1), ym = (yA + yB) / 2;
        C.lines.push([u0, v0, u1, v1, ym - 1.0, ym + 1.3]);
        const [xa, za] = toXZ(u0, v0), [xb, zb] = toXZ(u1, v1);
        const o = new THREE.Object3D();
        o.position.set((xa + xb) / 2, ym + 0.85, (za + zb) / 2);
        o.lookAt(xb, yB + 0.85, zb);
        o.updateMatrix();
        railG.push(new THREE.BoxGeometry(0.18, 0.35, Math.hypot(xb - xa, zb - za) + 0.1).applyMatrix4(o.matrix));
        railG.push(new THREE.BoxGeometry(0.14, 1.0, 0.14).translate(0, 0.5, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(xa, yA, za)));
      }
      add(new THREE.Mesh(mergeGeometries(railG), metalM), 0);
      // landmarks.push({ name: "Engine Core", u: BOWL.c[0], v: BOWL.c[1] }); // removed with the core
    }

    // Clock Tower at (-891, 125)
    {
      const y0 = H(...HILL.c);
      put(new THREE.BoxGeometry(14, 95, 14).translate(0, 47.5, 0), stoneM, HILL.c[0], HILL.c[1], y0 - 1, 0.3);
      put(new THREE.ConeGeometry(11, 22, 4).rotateY(Math.PI / 4).translate(0, 105, 0), metalM, HILL.c[0], HILL.c[1], y0 - 1, 0.3);
      for (let k = 0; k < 4; k++) {
        const [f1] = [e1(0.3 + (k * Math.PI) / 2)];
        const face = put(new THREE.CircleGeometry(5, 32), glowM, HILL.c[0] + f1[0] * 7.05, HILL.c[1] + f1[1] * 7.05, y0 + 80, 0);
        const [nx, nz] = toXZ(f1[0], f1[1]);
        face.rotation.set(0, Math.atan2(nx, nz), 0);
      }
      rect(HILL.c[0], HILL.c[1], 0.3, 7, 7, y0 - 2, y0 + 95);
      landmarks.push({ name: "Clock Tower", u: HILL.c[0], v: HILL.c[1] });
    }

    // Hanging Garden Tower at (-1148, 351)
    {
      const [gu, gv] = GTOWER.c, y0 = H(gu, gv) - 2;
      put(new THREE.BoxGeometry(20, 150, 20).translate(0, 75, 0), whiteM, gu, gv, y0);
      for (let k = 1; k < 15; k++) put(new THREE.BoxGeometry(27, 2.2, 27).translate(0, k * 10, 0), greenM, gu, gv, y0, k * 0.25);
      rect(gu, gv, 0, 14, 14, y0, y0 + 150);
      landmarks.push({ name: "Garden Tower", u: gu, v: gv });
    }

    // Photo Museum at (1009, -788)
    {
      const [mu, mv] = MUSEUM.c, a = Math.atan2(-mv, -mu) + Math.PI / 2, y0 = H(mu, mv) - 1;
      put(new THREE.BoxGeometry(100, 15, 44).translate(0, 7.5, 0), whiteM, mu, mv, y0, a);
      put(new THREE.BoxGeometry(100.4, 3, 44.4).translate(0, 5.5, 0), farLayer(new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.1, metalness: 0.6 }), "cityGlassBand", kU), mu, mv, y0, a);
      put(new THREE.BoxGeometry(30, 0.8, 16).translate(0, 6, 30), whiteM, mu, mv, y0, a);
      rect(mu, mv, a, 50, 22, y0 - 1, y0 + 15);
      landmarks.push({ name: "Photo Museum", u: mu, v: mv });
    }

    // Harbour: three starships on pads at v ~ -1160
    {
      const r = rng(913);
      // 2026-12-08 (Steven): the tank-like starships on the Harbour pads are removed (filler).
      if (false) PADS.forEach(([pu, pv], k) => {
        const a = Math.atan2(pv, pu) + Math.PI / 2 + (r() - 0.5) * 0.4, y0 = H(pu, pv);
        put(new THREE.CapsuleGeometry(11, 46, 6, 16).rotateZ(Math.PI / 2).translate(0, 16, 0), k === 1 ? metalM : whiteM, pu, pv, y0, a);
        for (const s of [-1, 1]) for (const t2 of [-1, 1]) put(new THREE.BoxGeometry(1.2, 8, 1.2).translate(s * 18, 4, t2 * 6), metalM, pu, pv, y0, a);
        const [, f2] = [e1(a), e2(a)];
        put(new THREE.BoxGeometry(8, 48, 8).translate(0, 24, 0), metalM, pu + f2[0] * 26, pv + f2[1] * 26, y0, a);
        rect(pu, pv, a, 36, 13, y0 - 2, y0 + 30);
        rect(pu + f2[0] * 26, pv + f2[1] * 26, a, 4, 4, y0 - 2, y0 + 48);
      });
      landmarks.push({ name: "Harbour", u: PADS[1][0], v: PADS[1][1] });
    }

    // Market Street: roofed arcade over an Old Quarter street near Lower Market / Old Hill
    {
      const roofM = farLayer(new THREE.MeshStandardMaterial({ color: 0xb8743c, roughness: 0.7 }), "cityMarketRoof", kU);
      const marketEdges = C.roads.edges.filter(([a, b, w, cls]) => {
        if (cls !== "local" && cls !== "alley") return false;
        const pa = C.roads.nodes[a], pb = C.roads.nodes[b];
        const mu = (pa[0] + pb[0]) * 0.5, mv = (pa[1] + pb[1]) * 0.5;
        return Math.hypot(mu - 560, mv - 680) < 170 && Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) > 24;
      }).slice(0, 5);
      for (const [ia, ib, w] of marketEdges) {
        const pa = C.roads.nodes[ia], pb = C.roads.nodes[ib];
        const dx = pb[0] - pa[0], dy = pb[1] - pa[1], len = Math.hypot(dx, dy);
        const ba = Math.atan2(dy, dx) - Math.PI / 2, [f1] = [e1(ba)];
        const steps = Math.max(2, Math.round(len / 11));
        for (let k = 0; k < steps; k++) {
          const t = (k + 0.5) / steps, cu = pa[0] + dx * t, cv = pa[1] + dy * t, y0 = H(cu, cv);
          put(new THREE.BoxGeometry(w + 2.5, 0.45, len / steps + 0.4).translate(0, 7.2, 0), roofM, cu, cv, y0, ba);
          for (const s of [-1, 1]) {
            const pu = cu + f1[0] * s * (w * 0.5 + 0.8), pv = cv + f1[1] * s * (w * 0.5 + 0.8);
            put(new THREE.BoxGeometry(0.3, 7.2, 0.3).translate(0, 3.6, 0), metalM, pu, pv, H(pu, pv));
          }
          put(new THREE.SphereGeometry(0.3, 6, 4), glowM, cu, cv, y0 + 6.5);
        }
      }
      landmarks.push({ name: "Market Street", u: 560, v: 680 });
    }

    // ---------- The Rim Skyway (r = 1422..1438: viaduct + 4 street-level interchanges + tunnel) ----------
    const stripGeo = (rows) => {
      const pos = [], uv = [], idx = [];
      const k = rows[0].length;
      rows.forEach((row, i) => {
        for (const [x, y, z, a, b] of row) { pos.push(x, y, z); uv.push(a, b); }
        if (i) for (let j = 0; j + 1 < k; j++) {
          const p0 = (i - 1) * k + j, p1 = i * k + j;
          idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    C.extraLamps = [];
    {
      const N = 1440, RM = (RIM.r0 + RIM.r1) / 2;
      const th = (i) => (i / N) * Math.PI * 2;
      let i0 = null, i1 = null;
      for (let i = 0; i <= N; i++) if (hR(th(i)) < -0.3) { if (i0 === null) i0 = i; i1 = i; }
      C.trench = [((i0 - 1) / N) * 360, ((i1 + 1) / N) * 360];
      const LID = -5.5;
      const P3 = (rad, a, y) => { const [x, z] = toXZ(Math.cos(a) * rad, Math.sin(a) * rad); return [x, y, z]; };
      const par = (h) => sm((Math.abs(h) - 0.5) / 2.5);
      const topOf = (h) => (h >= 0 ? h + par(h) * 1.05 : h < LID ? 0 : par(h) * 1.05);
      const botOf = (h) => (h > 0 ? Math.max(0, h - 1.4) : h);
      const roadTex = canvasTex(128, 256, (g, w, h) => {
        g.fillStyle = "#2b2d31";
        g.fillRect(0, 0, w, h);
        const r = rng(931);
        for (let i = 0; i < 2500; i++) { const v = 34 + r() * 26; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(r() * w, r() * h, 1, 1); }
        g.fillStyle = "#d8d2bf";
        g.fillRect(5, 0, 3, h);
        g.fillRect(w - 8, 0, 3, h);
        g.fillStyle = "#d9b24a";
        g.fillRect(w / 2 - 4, 0, 2, h);
        g.fillRect(w / 2 + 2, 0, 2, h);
        g.fillStyle = "#cfcabb";
        for (let y = 0; y < h; y += 64) { g.fillRect(w / 4 - 1, y, 2, 32); g.fillRect((3 * w) / 4 - 1, y, 2, 32); }
      });
      C.roadTex = roadTex;
      const roadM = farLayer(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 }), "cityRoad", kU);
      const concM = farLayer(new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.9, side: THREE.DoubleSide }), "cityConc", kU);
      const darkM = farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.9, side: THREE.DoubleSide }), "cityConcDark", kU);
      const road = [], under = [], sideIn = [], sideOut = [];
      for (let i = 0; i <= N; i++) {
        const a = th(i), h = hR(a), s2 = (a * RM) / 32;
        road.push([[...P3(RIM.r0, a, h + 0.05), 0, s2], [...P3(RIM.r1, a, h + 0.05), 1, s2]]);
        const ub = h > 0 ? Math.max(0.02, h - 1.4) : h - 0.3;
        under.push([[...P3(RIM.r0, a, ub), 0, s2], [...P3(RIM.r1, a, ub), 1, s2]]);
        const t = topOf(h), b = botOf(h);
        sideIn.push([[...P3(RIM.r0, a, b), 0, s2], [...P3(RIM.r0, a, t), 1, s2]]);
        sideOut.push([[...P3(RIM.r1, a, b), 0, s2], [...P3(RIM.r1, a, t), 1, s2]]);
      }
      C.rimRoadGeo = stripGeo(road);
      add(new THREE.Mesh(C.rimRoadGeo, roadM), 0);
      add(new THREE.Mesh(stripGeo(under), darkM), 0);
      add(new THREE.Mesh(stripGeo(sideIn), concM), 0);
      add(new THREE.Mesh(stripGeo(sideOut), concM), 0);
      const lid = [], ceil = [];
      for (let i = 0; i <= N; i++) {
        const a = th(i);
        if (hR(a) >= LID) continue;
        lid.push([[...P3(RIM.r0 - 0.6, a, 0.05), 0, 0], [...P3(RIM.r1 + 0.6, a, 0.05), 1, 0]]);
        ceil.push([[...P3(RIM.r0, a, -1.2), 0, 0], [...P3(RIM.r1, a, -1.2), 1, 0]]);
      }
      if (lid.length > 1) {
        C.rimLidGeo = stripGeo(lid);
        add(new THREE.Mesh(C.rimLidGeo, farLayer(new THREE.MeshStandardMaterial({ color: 0xa29e95, roughness: 0.9 }), "cityLid", kU)), 0);
        add(new THREE.Mesh(stripGeo(ceil), darkM), 0);
        for (const row of [lid[0], lid[lid.length - 1]]) {
          const [[x0, , z0], [x1, , z1]] = row;
          add(new THREE.Mesh(stripGeo([[[x0, -1.2, z0, 0, 0], [x1, -1.2, z1, 1, 0]], [[x0, 0.05, z0, 0, 1], [x1, 0.05, z1, 1, 1]]]), concM), 0);
        }
      }
      const piers = [], tl = [], studs = [];
      for (let a = 0; a < Math.PI * 2; a += 36 / RM) {
        const h = hR(a);
        const [u, v] = [Math.cos(a) * RM, Math.sin(a) * RM];
        if (u > 0 && Math.abs(v) < AV + 5) continue;
        if (h > 3) {
          piers.push({ u, v, a, h: h - 1.4 });
          rect(u, v, a, 1.5, 2.6, -1, h - 1.4);
        }
      }
      for (let a = 0; a < Math.PI * 2; a += 12 / RM) {
        const h = hR(a);
        if (h < LID) for (const rr of [RIM.r0 + 0.3, RIM.r1 - 0.3]) tl.push([...P3(rr, a, h + 4.4)]);
        if (h > 2 && Math.round((a * RM) / 12) % 2 === 0) for (const rr of [RIM.r0, RIM.r1]) studs.push([...P3(rr, a, h + par(h) * 1.05 + 0.1)]);
      }
      if (piers.length) {
        const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), concM, piers.length);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y1 = new THREE.Vector3(0, 1, 0);
        piers.forEach((o, k) => {
          const [x, z] = toXZ(o.u, o.v);
          q.setFromAxisAngle(Y1, rotFor(o.a));
          pm.setMatrixAt(k, m4.compose(new THREE.Vector3(x, -1, z), q, new THREE.Vector3(3, o.h + 1, 5.2)));
        });
        add(pm, 0);
      }
      const dots = (list, size, m) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size * 0.5, size), m, list.length);
        const m4 = new THREE.Matrix4();
        list.forEach(([x, y, z], k) => im.setMatrixAt(k, m4.makeTranslation(x, y, z)));
        add(im, 0);
      };
      const tunM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffd7a0 }), "cityTunLight", kU);
      C.tunM = tunM;
      dots(tl, 1.1, tunM);
      dots(studs, 0.35, C.glowM);
      const n2 = 720;
      for (let i = 0; i < n2; i++) {
        const a0 = (i / n2) * Math.PI * 2, a1 = ((i + 1) / n2) * Math.PI * 2, h = hR((a0 + a1) / 2), p = par(h);
        let lo, hi;
        if (h >= 0) { if (p < 0.3) continue; lo = h - 0.5; hi = h + 1.2; }
        else if (h < LID) { lo = h - 0.5; hi = h + 5; }
        else { if (p < 0.3) continue; lo = h - 0.5; hi = 1.2; }
        for (const rr of [RIM.r0, RIM.r1]) C.lines.push([Math.cos(a0) * rr, Math.sin(a0) * rr, Math.cos(a1) * rr, Math.sin(a1) * rr, lo, hi]);
      }
      landmarks.push({ name: "Rim Tunnel", u: Math.cos(220 * DEG) * RM, v: Math.sin(220 * DEG) * RM });
      landmarks.push({ name: "Rim Viaduct", u: Math.cos(110 * DEG) * RM, v: Math.sin(110 * DEG) * RM });
    }

    // ---------- The Canal & Flush Bridges (synced to C.roads crossings) ----------
    C.bridges = [];
    {
      const WY = -2.2, W = CANAL_W;
      const offs = (side) => CANAL.map((p, i) => {
        const prev = CANAL[Math.max(0, i - 1)], next = CANAL[Math.min(CANAL.length - 1, i + 1)];
        const d1 = i ? [p[0] - prev[0], p[1] - prev[1]] : [next[0] - p[0], next[1] - p[1]];
        const d2 = i < CANAL.length - 1 ? [next[0] - p[0], next[1] - p[1]] : d1;
        const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
        const n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2];
        let n = [n1[0] + n2[0], n1[1] + n2[1]];
        const ln = Math.hypot(...n);
        n = [n[0] / ln, n[1] / ln];
        const k = W / Math.max(0.5, n[0] * n1[0] + n[1] * n1[1]);
        return [p[0] + n[0] * k * side, p[1] + n[1] * k * side];
      });
      const L = offs(1), Rt = offs(-1);
      const len = [0];
      for (let i = 1; i < CANAL.length; i++) len.push(len[i - 1] + Math.hypot(CANAL[i][0] - CANAL[i - 1][0], CANAL[i][1] - CANAL[i - 1][1]));
      const water = CANAL.map((_, i) => [[...toXZ(...L[i]).flatMap((c, j) => (j ? [WY, c] : [c])), 0, len[i] / 20], [...toXZ(...Rt[i]).flatMap((c, j) => (j ? [WY, c] : [c])), 1, len[i] / 20]]);
      const waterM = farLayer(new THREE.MeshStandardMaterial({ color: 0x1f4f62, roughness: 0.07, metalness: 0.35, envMapIntensity: 1.2 }), "cityWater", kU);
      C.waterM = waterM;
      add(new THREE.Mesh(stripGeo(water), waterM), 0);
      const quayM = farLayer(new THREE.MeshStandardMaterial({ color: 0x7a746a, roughness: 0.9, side: THREE.DoubleSide }), "cityQuay", kU);
      for (const side of [L, Rt]) {
        add(new THREE.Mesh(stripGeo(side.map((p, i) => { const [x, z] = toXZ(...p); return [[x, WY - 0.6, z, len[i] / 4, 0], [x, 0.05, z, len[i] / 4, 1]]; })), quayM), 0);
      }
      function darkM2() { return farLayer(new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6, side: THREE.DoubleSide }), "cityCulvert", kU); }
      for (const i of [0, CANAL.length - 1]) {
        const [x0, z0] = toXZ(...L[i]), [x1, z1] = toXZ(...Rt[i]);
        add(new THREE.Mesh(stripGeo([[[x0, WY - 0.6, z0, 0, 0], [x0, 0.05, z0, 0, 1]], [[x1, WY - 0.6, z1, 1, 0], [x1, 0.05, z1, 1, 1]]]), i ? darkM2() : quayM), 0);
        C.lines.push([...L[i], ...Rt[i], -3, 1.2]);
      }
      const at = (s2) => {
        for (let i = 1; i < CANAL.length; i++) if (s2 <= len[i] || i === CANAL.length - 1) {
          const t = (s2 - len[i - 1]) / (len[i] - len[i - 1]);
          const [ax, ay] = CANAL[i - 1], [bx, by] = CANAL[i];
          const l = Math.hypot(bx - ax, by - ay);
          return { u: ax + (bx - ax) * t, v: ay + (by - ay) * t, tu: (bx - ax) / l, tv: (by - ay) / l };
        }
      };
      const totalL = len[len.length - 1];
      let best = null;
      for (let s2 = 0; s2 < totalL; s2 += 2) {
        const p = at(s2), d = Math.abs(Math.hypot(p.u, p.v) - rD(Math.atan2(p.v, p.u)));
        if (!best || d < best.d) best = { s: s2, d };
      }
      // Place bridges at the Downtown Ring crossing + wherever road graph edges cross the canal
      const spots = [{ s: best.s, w: 28 }];
      for (const [ia, ib, rw] of C.roads.edges) {
        const pa = C.roads.nodes[ia], pb = C.roads.nodes[ib];
        for (let i = 0; i + 1 < CANAL.length; i++) {
          const [ax, ay] = CANAL[i], [bx, by] = CANAL[i + 1];
          const r1x = bx - ax, r1y = by - ay, r2x = pb[0] - pa[0], r2y = pb[1] - pa[1];
          const den = r1x * r2y - r1y * r2x;
          if (Math.abs(den) < 1e-4) continue;
          const t = ((pa[0] - ax) * r2y - (pa[1] - ay) * r2x) / den;
          const u = ((pa[0] - ax) * r1y - (pa[1] - ay) * r1x) / den;
          if (t > 0.05 && t < 0.95 && u >= 0 && u <= 1) {
            const sHit = len[i] + t * (len[i + 1] - len[i]);
            if (sHit > 24 && sHit < totalL - 22 && spots.every((sp) => Math.abs(sp.s - sHit) > 34)) {
              spots.push({ s: sHit, w: Math.max(10, rw + 2) });
            }
          }
        }
      }
      for (let s2 = 75; s2 < totalL - 35; s2 += 125) if (spots.every((sp) => Math.abs(sp.s - s2) > 48)) spots.push({ s: s2, w: 12 });

      const deckM = farLayer(new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.85 }), "cityBridge", kU);
      const trimM = farLayer(new THREE.MeshStandardMaterial({ color: 0x8c8578, roughness: 0.85 }), "cityBridgeTrim", kU);
      for (const sp of spots) {
        const p = at(sp.s), a = Math.atan2(p.tv, p.tu) + Math.PI / 2;
        const span = W * 2 + 5.5;
        // Flush deck top at y = +0.06 m (zero vertical step for cars!)
        put(new THREE.BoxGeometry(span, 0.9, sp.w).translate(0, -0.39, 0), deckM, p.u, p.v, 0, a);
        put(new THREE.BoxGeometry(span - 5, 1.3, sp.w * 0.92).translate(0, -1.45, 0), trimM, p.u, p.v, 0, a);
        for (const s3 of [-1, 1]) put(new THREE.BoxGeometry(span, 0.95, 0.28).translate(0, 0.54, s3 * (sp.w / 2 - 0.14)), metalM, p.u, p.v, 0, a);
        const [f1, f2] = [e1(a), e2(a)];
        for (const s3 of [-1, 1]) {
          const cu = p.u + f2[0] * s3 * (sp.w / 2), cv = p.v + f2[1] * s3 * (sp.w / 2);
          C.lines.push([cu - f1[0] * (W + 0.8), cv - f1[1] * (W + 0.8), cu + f1[0] * (W + 0.8), cv + f1[1] * (W + 0.8), -3, 1.4]);
          for (const s4 of [-1, 1]) C.extraLamps.push([p.u + f1[0] * s4 * (W + 2.2) + f2[0] * s3 * (sp.w / 2 + 1.0), p.v + f1[1] * s4 * (W + 2.2) + f2[1] * s3 * (sp.w / 2 + 1.0)]);
        }
        C.bridges.push({ u: p.u, v: p.v, a, hx: span / 2, hy: sp.w / 2, s: sp.s });
      }
      const railG = [];
      for (const [, sgn] of [[L, 1], [Rt, -1]]) {
        for (let s2 = 0; s2 < totalL; s2 += 4) {
          const mid = s2 + 2;
          if (C.bridges.some((b) => Math.abs(mid - b.s) < b.hy + 1)) continue;
          const pa = at(s2), pb = at(Math.min(totalL, s2 + 4));
          const oa = [pa.u - pa.tv * W * sgn, pa.v + pa.tu * W * sgn], ob = [pb.u - pb.tv * W * sgn, pb.v + pb.tu * W * sgn];
          C.lines.push([...oa, ...ob, -3, 1.1]);
          const [xa, za] = toXZ(...oa), [xb, zb] = toXZ(...ob);
          const o = new THREE.Object3D();
          o.position.set((xa + xb) / 2, 1.0, (za + zb) / 2);
          o.lookAt(xb, 1.0, zb);
          o.updateMatrix();
          railG.push(new THREE.BoxGeometry(0.08, 0.08, Math.hypot(xb - xa, zb - za)).applyMatrix4(o.matrix));
          if (Math.round(s2) % 8 === 0) railG.push(new THREE.BoxGeometry(0.06, 1.0, 0.06).translate(0, 0.5, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(xa, 0, za)));
        }
      }
      if (railG.length) add(new THREE.Mesh(mergeGeometries(railG), metalM), 0);
      C.canalAt = at;
      landmarks.push({ name: "Canal bridges", u: at(best.s).u, v: at(best.s).v });
    }
    C.addOff = false;
    if (C.clear) { C.inRim = () => false; C.canalD = () => 1e9; C.bridges = []; }
// ---------- Street Lamps (derived from block edges, strictly clear of C.roads) ----------
    {
      const lamps = [];
      const addLamp = (u, v) => {
        if (C.clear && downD(u, v) > 0) return;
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
      // round 23: warm light pool on the ground under each lamp (additive decal ~9 m, longer toward the street side),
      // night only, culled past ~600 m. Sits 0.2 m up so raised pavements don't hide it.
      const poolG = new THREE.PlaneGeometry(18, 22).rotateX(-Math.PI / 2).translate(0, 0.2, 1.8);
      const poolM = new THREE.ShaderMaterial({
        uniforms: { uNight: cityU.uNight },
        vertexShader: `
          uniform float uNight;
          varying vec2 vUv;
          varying float vFade;
          void main() {
            vec3 cPos = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 1.8, 1.0)).xyz;
            float dist = length(cameraPosition - cPos);
            if (uNight < 0.005 || dist > 620.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vFade = 0.0; return; }
            vUv = uv * 2.0 - 1.0;
            vFade = uNight * (1.0 - smoothstep(460.0, 600.0, dist));
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          varying vec2 vUv;
          varying float vFade;
          void main() {
            vec2 p = vUv; p.y += 0.08;
            float r2 = dot(p, p);
            if (r2 >= 1.0) discard;
            float phys = pow(1.0 + r2 * 2.2, -1.5);
            float edge = 1.0 - smoothstep(0.45, 1.0, r2);
            vec3 col = mix(vec3(1.0, 0.76, 0.46), vec3(1.0, 0.58, 0.24), smoothstep(0.0, 0.7, r2));
            gl_FragColor = vec4(col * phys * edge * edge * vFade * 0.26, 1.0);
          }`,
        transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      const poles = new THREE.InstancedMesh(poleG, poleM, Math.max(1, lamps.length));
      const heads = new THREE.InstancedMesh(headG, headM, Math.max(1, lamps.length));
      const pools = new THREE.InstancedMesh(poolG, poolM, Math.max(1, lamps.length));
      pools.frustumCulled = false; pools.renderOrder = 2;
      const m4 = new THREE.Matrix4();
      lamps.forEach(([u, v], k) => {
        const [x, z] = toXZ(u, v);
        m4.makeRotationY(Math.atan2(-x, -z)).setPosition(x, H(u, v), z);
        poles.setMatrixAt(k, m4);
        heads.setMatrixAt(k, m4);
        pools.setMatrixAt(k, m4);
      });
      add(poles, 0);
      add(heads, 0);
      add(pools, 0);
      C.lampPools = pools;
      C.lampM = headM;
      C.lampPts = lamps;
    }

    // ---------- 3D Streets, Junction Caps, Lane Markings, Sidewalks & Kerbs from C.roads ----------
    {
      const buf = { road: [], walk: [], kerb: [], white: [], yellow: [] };
      const skipRoad = (u, v) => segDist(u, v, CANAL) < CANAL_W + 0.6 || inRim(u, v) || wellMargin(u, v) < 5.0 || Math.hypot(u, v) > RIM.r0 + 2;
      const clsY = { alley: 0.054, local: 0.06, collector: 0.066, arterial: 0.072 };

      const ribbon = (pts, o0, o1, y, out, opt = {}) => {
        for (let i = 0; i + 1 < pts.length; i++) {
          const [au, av] = pts[i], [bu, bv] = pts[i + 1];
          const len = Math.hypot(bu - au, bv - av);
          if (len < 0.2) continue;
          const nu = -(bv - av) / len, nv = (bu - au) / len;
          const n = Math.max(1, Math.ceil(len / (opt.step || 10)));
          for (let k = 0; k < n; k++) {
            const t0 = k / n, t1 = (k + 1) / n;
            const pu0 = au + (bu - au) * t0, pv0 = av + (bv - av) * t0, pu1 = au + (bu - au) * t1, pv1 = av + (bv - av) * t1;
            const mo = (o0 + o1) * 0.5;
            if (!opt.noSkip && skipRoad((pu0 + pu1) * 0.5 + nu * mo, (pv0 + pv1) * 0.5 + nv * mo)) continue;
            const P2 = (pu, pv, o) => { const u = pu + nu * o, v = pv + nv * o, [x, z] = toXZ(u, v); return [x, H(u, v) + y, z]; };
            const a = P2(pu0, pv0, o0), b = P2(pu0, pv0, o1), c = P2(pu1, pv1, o0), d = P2(pu1, pv1, o1);
            if (opt.wall) {
              const a2 = [a[0], a[1] + opt.wall, a[2]], c2 = [c[0], c[1] + opt.wall, c[2]];
              out.push([a, c, a2], [c, c2, a2]);
            } else out.push([a, b, c], [b, d, c]);
          }
        }
      };
      const dashes = (au, av, bu, bv, o, w, y, out, on, gap) => {
        const len = Math.hypot(bu - au, bv - av);
        if (len < on + 1) return;
        for (let t = 1; t + on < len; t += on + gap) {
          const t0 = t / len, t1 = Math.min(1, (t + on) / len);
          ribbon([[au + (bu - au) * t0, av + (bv - av) * t0], [au + (bu - au) * t1, av + (bv - av) * t1]], o - w * 0.5, o + w * 0.5, y, out, { step: 8 });
        }
      };

      // Precompute max road width & elevation tier at each node for junction caps & line trimming
      const nDeg = new Int32Array(C.roads.nodes.length);
      const nMaxW = new Float32Array(C.roads.nodes.length);
      const nMaxY = new Float32Array(C.roads.nodes.length);
      for (const [ia, ib, w, cls] of C.roads.edges) {
        const y = clsY[cls] ?? 0.06;
        nDeg[ia]++; nDeg[ib]++;
        if (w > nMaxW[ia]) nMaxW[ia] = w;
        if (w > nMaxW[ib]) nMaxW[ib] = w;
        if (y > nMaxY[ia]) nMaxY[ia] = y;
        if (y > nMaxY[ib]) nMaxY[ib] = y;
      }

      // 1) Road asphalt ribbons & class-aware lane markings from C.roads.edges
      for (const [ia, ib, w, cls] of C.roads.edges) {
        const a = C.roads.nodes[ia], b = C.roads.nodes[ib];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
        if (len < 0.5) continue;
        const hw = w * 0.5, y = clsY[cls] ?? 0.06;
        ribbon([a, b], -hw, hw, y, buf.road, { step: 10 });

        // Trim lane lines back from intersection centres so stripes never cross junctions
        const trimA = nDeg[ia] >= 3 ? Math.min(len * 0.35, nMaxW[ia] * 0.45) : 0;
        const trimB = nDeg[ib] >= 3 ? Math.min(len * 0.35, nMaxW[ib] * 0.45) : 0;
        if (len - trimA - trimB < 4) continue;
        const tA = trimA / len, tB = 1 - trimB / len;
        const p0 = [a[0] + dx * tA, a[1] + dy * tA], p1 = [a[0] + dx * tB, a[1] + dy * tB];
        const ym = y + 0.013;

        if (cls === "arterial") {
          ribbon([p0, p1], -0.45, -0.33, ym, buf.yellow, { step: 10 });
          ribbon([p0, p1], 0.33, 0.45, ym, buf.yellow, { step: 10 });
          dashes(p0[0], p0[1], p1[0], p1[1], -hw * 0.5, 0.12, ym, buf.white, 3.5, 4.5);
          dashes(p0[0], p0[1], p1[0], p1[1], hw * 0.5, 0.12, ym, buf.white, 3.5, 4.5);
          ribbon([p0, p1], -(hw - 0.55), -(hw - 0.43), ym, buf.white, { step: 10 });
          ribbon([p0, p1], hw - 0.55, hw - 0.43, ym, buf.white, { step: 10 });
        } else if (cls === "collector") {
          dashes(p0[0], p0[1], p1[0], p1[1], 0, 0.12, ym, buf.white, 3.5, 4.5);
          ribbon([p0, p1], -(hw - 0.48), -(hw - 0.36), ym, buf.white, { step: 10 });
          ribbon([p0, p1], hw - 0.48, hw - 0.36, ym, buf.white, { step: 10 });
        } else if (cls === "local") {
          dashes(p0[0], p0[1], p1[0], p1[1], 0, 0.1, ym, buf.white, 2.5, 4.5);
        }
      }

      // 2) Seamless circular junction caps at every intersection & bend node
      for (let i = 0; i < C.roads.nodes.length; i++) {
        if (nDeg[i] < 2) continue;
        const [u, v] = C.roads.nodes[i];
        if (skipRoad(u, v)) continue;
        const rad = nMaxW[i] * 0.5 + 0.25, y = nMaxY[i];
        const segs = rad > 9 ? 14 : 10;
        const [cx, cz] = toXZ(u, v);
        const cy = H(u, v) + y;
        const ringPts = [];
        for (let k = 0; k < segs; k++) {
          const a = (k / segs) * Math.PI * 2;
          const pu = u + Math.cos(a) * rad, pv = v + Math.sin(a) * rad;
          const [px, pz] = toXZ(pu, pv);
          ringPts.push([px, H(pu, pv) + y, pz]);
        }
        for (let k = 0; k < segs; k++) buf.road.push([[cx, cy, cz], ringPts[k], ringPts[(k + 1) % segs]]);
      }

      // 3) Raised wrap-around sidewalks & kerbs directly from extracted block faces
      for (const f of faces) {
        const wPts = f.walk;
        // Concrete kerb face around every block perimeter
        for (let i = 0; i < wPts.length; i++) {
          const a = wPts[i], b = wPts[(i + 1) % wPts.length];
          ribbon([a, b], 0, 0, 0.055, buf.kerb, { wall: 0.125, step: 10, noSkip: true });
        }
        // Raised pavement ring (or full paved triangle/plaza if very small)
        if (f.inner && !f.park) {
          for (let i = 0; i < wPts.length; i++) {
            const a = wPts[i], b = wPts[(i + 1) % wPts.length];
            const ia = f.inner[i], ib = f.inner[(i + 1) % wPts.length];
            if (!ia || !ib) continue;
            const P3 = (pt) => { const [x, z] = toXZ(pt[0], pt[1]); return [x, H(pt[0], pt[1]) + 0.18, z]; };
            const pa = P3(a), pb = P3(b), pc = P3(ia), pd = P3(ib);
            buf.walk.push([pa, pb, pc], [pb, pd, pc]);
          }
        } else if (!f.park) {
          // Small pocket plaza triangle: full paved surface
          const v2s = wPts.map(([u, v]) => new THREE.Vector2(u, v));
          const tris = THREE.ShapeUtils.triangulateShape(v2s, []);
          const P3 = (pt) => { const [x, z] = toXZ(pt[0], pt[1]); return [x, H(pt[0], pt[1]) + 0.18, z]; };
          for (const [i0, i1, i2] of tris) buf.walk.push([P3(wPts[i0]), P3(wPts[i1]), P3(wPts[i2])]);
        }
      }

      // Arrival Forecourt apron at the foot of the Gate ramp
      ribbon([[1125, 0], [1195, 0]], -18, 18, 0.074, buf.road, { step: 10 });

      const geoOf = (tris, uvMode) => {
        const pos = new Float32Array(tris.length * 9), uv = new Float32Array(tris.length * 6);
        tris.forEach((t, i) => { pos.set(t[0], i * 9); pos.set(t[1], i * 9 + 3); pos.set(t[2], i * 9 + 6); });
        for (let i = 0; i < tris.length * 3; i++) {
          const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
          uv[i * 2] = uvMode === "wall" ? (x + z) / 2 : x / 3.5;
          uv[i * 2 + 1] = uvMode === "wall" ? y * 4 : z / 3.5;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        g.computeVertexNormals();
        const nA = g.attributes.normal;
        if (uvMode !== "wall") for (let i = 0; i < nA.count; i += 3) if (nA.getY(i) < 0) {
          for (let k = 0; k < 3; k++) { const j = (i + 1) * 3 + k, j2 = (i + 2) * 3 + k; const tmp = pos[j]; pos[j] = pos[j2]; pos[j2] = tmp; }
        }
        g.attributes.position.needsUpdate = true;
        g.computeVertexNormals();
        return g;
      };
      const srgb = (t) => { const c = t.clone(); c.colorSpace = THREE.SRGBColorSpace; c.needsUpdate = true; return c; };
      const roadM = farLayer(new THREE.MeshStandardMaterial({ map: srgb(TX.asphalt_col), color: 0x6e7076, roughness: 0.92 }), "cityStreet", kU);
      const walkM = farLayer(new THREE.MeshStandardMaterial({ map: srgb(TX.concrete_col), color: 0xb0aca4, roughness: 0.9 }), "cityPavement", kU);
      const kerbM = farLayer(new THREE.MeshStandardMaterial({ color: 0xc8c4bb, roughness: 0.8, side: THREE.DoubleSide }), "cityKerb", kU);
      const whiteM2 = farLayer(new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 }), "cityLine", kU);
      const yellowM = farLayer(new THREE.MeshStandardMaterial({ color: 0xd9a92e, roughness: 0.7 }), "cityLineY", kU);
      for (const [tris, m, mode] of [[buf.road, roadM], [buf.walk, walkM], [buf.kerb, kerbM, "wall"], [buf.white, whiteM2], [buf.yellow, yellowM]]) {
        if (!tris.length) continue;
        const mesh = add(new THREE.Mesh(geoOf(tris, mode), m), 0);
        mesh.receiveShadow = true;
      }
      C.streetTris = buf.road.length + buf.walk.length + buf.kerb.length + buf.white.length + buf.yellow.length;
    }

    // ---------- Trees (Parks, Boulevards, Squares & Woods, strictly clear of C.roads) ----------
    {
      const pts = [];
      const r = rng(905);
      const addTree = (u, v) => {
        if (C.clear && keepD(u, v) > 0) return;
        if (Math.hypot(u, v) > C.R - 18) return;
        if (onRoad(u, v, 2.2)) return;
        if (wellMargin(u, v) < 8.5) return;
        if (segDist(u, v, CANAL) < CANAL_W + 2.2) return;
        pts.push([u, v]);
      };
      // Seven Spires Central Island park, Sky Well park ring, Clock Tower hilltop, Gate Square island
      for (let a = 0; a < Math.PI * 2; a += 0.1) addTree(Math.cos(a) * (PLAZA - 28), Math.sin(a) * (PLAZA - 28));
      for (let a = 0; a < Math.PI * 2; a += 0.18) addTree(Math.cos(a) * 112, Math.sin(a) * 112);
      for (let a = 0; a < Math.PI * 2; a += 0.05) {
        if (Math.abs(angDiff(a, 126 * DEG)) < 0.11) continue;
        addTree(...wellPtUV(a, 12.5));
      }
      for (let a = 0; a < Math.PI * 2; a += 0.22) addTree(HILL.c[0] + Math.cos(a) * 52, HILL.c[1] + Math.sin(a) * 52);
      for (let a = 0; a < Math.PI * 2; a += 0.45) addTree(915 + Math.cos(a) * 18, Math.sin(a) * 18);
      for (let a = 0; a < Math.PI * 2; a += 0.5) addTree(485 + Math.cos(a) * 16, 875 + Math.sin(a) * 16);
      // Canal quays
      for (let i = 0; i + 1 < CANAL.length; i++) {
        const [ax, ay] = CANAL[i], [bx, by] = CANAL[i + 1], L = Math.hypot(bx - ax, by - ay);
        const nx = -(by - ay) / L, ny = (bx - ax) / L;
        for (let t = 14; t < L - 14; t += 17) {
          const mu = ax + ((bx - ax) * t) / L, mv = ay + ((by - ay) * t) / L;
          if (C.bridges.some((b) => Math.hypot(mu - b.u, mv - b.v) < b.hy + 4)) continue;
          for (const s of [-1, 1]) addTree(mu + nx * s * 9.5, mv + ny * s * 9.5);
        }
      }
      // Rim promenade & outer greenway belt
      for (let a = 0; a < Math.PI * 2; a += 25 / (C.R - 35)) if (Math.abs(Math.sin(a)) > 0.04 || Math.cos(a) < 0) addTree(...pol(a / DEG, C.R - 35));
      for (let a = 0; a < Math.PI * 2; a += 28 / 1396) addTree(...pol(a / DEG, 1396));
      // Boulevard street trees along arterials (tucked cleanly into sidewalks)
      for (const [ia, ib, w, cls] of C.roads.edges) {
        if (cls !== "arterial") continue;
        const a = C.roads.nodes[ia], b = C.roads.nodes[ib];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
        if (len < 22) continue;
        const nx = -dy / len, ny = dx / len;
        const n = Math.max(1, Math.floor(len / 28));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          for (const s of [-1, 1]) addTree(a[0] + dx * t + nx * s * (w * 0.5 + 3.0), a[1] + dy * t + ny * s * (w * 0.5 + 3.0));
        }
      }
      // Park faces & pocket squares
      for (const f of faces) if (f.park) {
        const ob = f.obb, [f1, f2] = [e1(ob.ang), e2(ob.ang)];
        const count = Math.max(2, Math.min(45, Math.round(f.area / 180)));
        for (let k = 0; k < count; k++) {
          const lx = (r() - 0.5) * ob.w, ly = (r() - 0.5) * ob.h;
          const pu = ob.cu + f1[0] * lx + f2[0] * ly, pv = ob.cv + f1[1] * lx + f2[1] * ly;
          if (pointInPoly([pu, pv], f.walk)) addTree(pu, pv);
        }
      }
      // Museum Park woods
      for (let k = 0; k < 4200; k++) {
        const [u, v] = pol(r() * 360, Math.sqrt(r()) * 1355);
        if (district(u, v) === "park" && Math.hypot(u - MUSEUM.c[0], v - MUSEUM.c[1]) > 75 && r() < 0.52) addTree(u, v);
      }

      const colored = (g, hex) => { g = g.toNonIndexed(); const c = new THREE.Color(hex); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
      const treeG = mergeGeometries([
        colored(new THREE.CylinderGeometry(0.18, 0.3, 4, 6).translate(0, 2, 0), 0x5a4330),
        colored(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 5.6, 0), 0x3f6a2e),
        colored(new THREE.IcosahedronGeometry(1.9, 0).translate(0.9, 6.9, 0.4), 0x4b7a35),
      ]);
      const tm = farLayer(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), "cityTree", kU);
      C.treePts = pts;
      const trees = new THREE.InstancedMesh(treeG, tm, Math.max(1, pts.length));
      const m4 = new THREE.Matrix4(), tc = new THREE.Color();
      pts.forEach(([u, v], k) => {
        const [x, z] = toXZ(u, v);
        const s2 = 0.8 + r() * 0.8;
        m4.makeRotationY(r() * 6.28).scale(new THREE.Vector3(s2, s2 * (0.85 + r() * 0.4), s2)).setPosition(x, H(u, v), z);
        trees.setMatrixAt(k, m4);
        const g2 = 0.75 + r() * 0.45;
        trees.setColorAt(k, tc.setRGB(g2 * (0.85 + r() * 0.3), g2, g2 * (0.75 + r() * 0.3)));
      });
      add(trees, 0);
      C.treesMesh = trees;
    }

    // ---------- Rooftops, Graph-Driven Traffic & Pedestrians ----------
    {
      const r = rng(951);
      const huts = [], tanks = [], masts = [];
      for (const o of boxes) {
        const l = o.top;
        // (none on the Old Quarter: its kit houses replace the boxes up close, which left these floating)
        if (!l || l.h < 8 || o.roof || l.dd.id === "old") continue;
        const [f1, f2] = [e1(o.a), e2(o.a)];
        const at = (x, y) => [o.u + f1[0] * x + f2[0] * y, o.v + f1[1] * x + f2[1] * y];
        const n = 1 + Math.floor(r() * (o.sx * o.sz > 900 ? 4 : 2));
        for (let k = 0; k < n; k++) {
          const w = 2 + r() * 4, d = 2 + r() * 4;
          huts.push({ p: at((r() - 0.5) * (o.sx - w - 2), (r() - 0.5) * (o.sz - d - 2)), a: o.a, w, d, h: 1.4 + r() * 2.6, y: o.y1, lot: l });
        }
        if (l.dd.id === "old" && r() < 0.3) tanks.push({ p: at((r() - 0.5) * o.sx * 0.5, (r() - 0.5) * o.sz * 0.5), y: o.y1 });
        if (l.dd.id === "down" && l.h > 150 && r() < 0.45) masts.push({ p: at(0, 0), y: o.y1, h: 20 + r() * 50, lot: l });
      }
      for (const pl of polyLots) {
        if (pl.h < 10 || pl.dd.id === "old") continue;
        huts.push({ p: [pl.u, pl.v], a: pl.a, w: 2.5 + r() * 3, d: 2.5 + r() * 3, h: 1.5 + r() * 2.2, y: pl.t, lot: pl });
        if (pl.dd.id === "down" && pl.h > 150 && r() < 0.4) masts.push({ p: [pl.u, pl.v], y: pl.t, h: 20 + r() * 45, lot: pl });
      }
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y1 = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
      const hutM = farLayer(new THREE.MeshStandardMaterial({ color: 0x7a7c80, roughness: 0.8 }), "cityHut", kU);
      const hm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), hutM, Math.max(1, huts.length));
      huts.forEach((o, k) => {
        const [x, z] = toXZ(...o.p);
        q.setFromAxisAngle(Y1, rotFor(o.a));
        hm.setMatrixAt(k, m4.compose(v3.set(x, o.y, z), q, s3.set(o.w, o.h, o.d)));
      });
      add(hm, 0);
      const tankG = mergeGeometries([
        new THREE.CylinderGeometry(2, 2, 3.6, 12).translate(0, 4.6, 0),
        new THREE.ConeGeometry(2.3, 1.4, 12).translate(0, 7.1, 0),
        ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.BoxGeometry(0.2, 2.8, 0.2).translate(a * 1.3, 1.4, b * 1.3)),
      ]);
      const tm2 = new THREE.InstancedMesh(tankG, farLayer(new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.9 }), "cityTank", kU), Math.max(1, tanks.length));
      tanks.forEach((o, k) => { const [x, z] = toXZ(...o.p); tm2.setMatrixAt(k, m4.makeTranslation(x, o.y, z)); });
      add(tm2, 0);
      const mm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.6, 1, 6).translate(0, 0.5, 0), metalM, Math.max(1, masts.length));
      const beaconM = farLayer(new THREE.MeshBasicMaterial({ color: 0xff2a1a }), "cityBeacon", kU);
      C.beaconM = beaconM;
      const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 8, 6), beaconM, Math.max(1, masts.length));
      masts.forEach((o, k) => {
        const [x, z] = toXZ(...o.p);
        mm.setMatrixAt(k, m4.makeScale(1, o.h, 1).setPosition(x, o.y, z));
        bm.setMatrixAt(k, m4.makeTranslation(x, o.y + o.h, z));
      });
      add(mm, 0);
      add(bm, 0);
      C.noteLotMesh?.(hm, huts);
      C.noteLotMesh?.(mm, masts);
      C.noteLotMesh?.(bm, masts);
    }

    const moverVS = (sh, bob) => {
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uYou = cityU.uYou;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aMove;\nuniform float uTime;\nuniform vec4 uYou;\nvarying vec3 vML;${bob ? "\nattribute float aLimb;" : ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>
          vML = position;
          float mT = uTime * aMove.y + aMove.z;
          float mS = mod(mT, aMove.x);
          ${bob ? `
          if (aLimb > 0.5) {
            float sw = sin(mT * 4.2) * (aLimb < 2.5 ? 0.45 : 0.38) * (mod(aLimb, 2.0) > 0.5 ? 1.0 : -1.0) * (aLimb > 2.5 ? -1.0 : 1.0);
            float piv = aLimb < 2.5 ? 0.9 : 1.42;
            float dy = transformed.y - piv, dz = transformed.z;
            transformed.y = piv + dy * cos(sw) - dz * sin(sw);
            transformed.z = dy * sin(sw) + dz * cos(sw);
          }` : ""}
          ${bob ? "" : "transformed.y += position.z * aMove.w;"}
          {
            vec4 wo = instanceMatrix * vec4(0.0, 0.0, mS, 1.0);
            vec2 fw = normalize((instanceMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xz), rt = normalize((instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xz);
            vec2 rel = uYou.xy - wo.xz;
            float al = dot(rel, fw), la = dot(rel, rt);
            float RAD = ${bob ? "1.3" : "2.8"}, AHEAD = ${bob ? "5.0" : "16.0"};
            float k = smoothstep(AHEAD, AHEAD * 0.4, al) * smoothstep(-4.0, 0.0, al) * uYou.w;
            transformed.x -= sign(la + 1e-4) * max(0.0, RAD - abs(la)) * k;
          }
          transformed.z += mS;
          transformed.y += mS * aMove.w;
          ${bob ? "transformed.y += abs(sin(mT * 4.2)) * 0.035;" : ""}`);
      if (bob) sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aTint;").replace("#include <color_vertex>", `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
        {
          vec3 ic = instanceColor.xyz;
          float hh = fract(ic.r * 7.31 + ic.g * 3.17 + ic.b * 5.13), h2 = fract(hh * 3.7), h3 = fract(hh * 5.3);
          vec3 trousers = mix(mix(vec3(0.13, 0.17, 0.3), vec3(0.06), step(0.33, hh)), mix(vec3(0.5, 0.44, 0.33), vec3(0.3), step(0.83, hh)), step(0.6, hh));
          vec3 skin = mix(mix(vec3(0.96, 0.78, 0.66), vec3(0.76, 0.55, 0.4), step(0.4, h2)), vec3(0.42, 0.29, 0.2), step(0.75, h2));
          vec3 hair = mix(mix(vec3(0.08, 0.06, 0.05), vec3(0.38, 0.24, 0.12), step(0.45, h3)), vec3(0.82, 0.68, 0.4), step(0.86, h3));
          vColor.rgb = color.rgb * (aTint < 0.5 ? vec3(1.0) : aTint < 1.5 ? ic : aTint < 2.5 ? trousers : aTint < 3.5 ? skin : hair);
        }
        #endif`);
    };
    const moverDepth = (key, vs) => {
      const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      d.onBeforeCompile = vs;
      d.customProgramCacheKey = () => key + "Depth";
      return d;
    };
    const mover = (m, key, bob) => {
      const p = m.onBeforeCompile;
      m.userData.depth = moverDepth(key, (sh) => moverVS(sh, bob));
      m.onBeforeCompile = (sh, rr) => {
        p(sh, rr);
        sh.uniforms.uNight = cityU.uNight;
        moverVS(sh, bob);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vML;\nuniform float uNight;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          ${bob ? "" : `
          float head = step(2.18, vML.z) * step(0.6, vML.y) * step(vML.y, 0.8) * step(0.35, abs(vML.x));
          float tail = step(vML.z, -2.2) * step(0.72, vML.y) * step(vML.y, 0.9);
          totalEmissiveRadiance += vec3(1.0, 0.95, 0.82) * head * (0.4 + uNight * 2.5) + vec3(1.0, 0.08, 0.04) * tail * (0.3 + uNight * 1.6);`}`);
      };
      m.customProgramCacheKey = () => key;
      return m;
    };
    const okPath = (A, B) => {
      const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (len < 12) return false;
      const ya = H(...A), yb = H(...B), ym = H((A[0] + B[0]) * 0.5, (A[1] + B[1]) * 0.5);
      if (wellMargin((A[0] + B[0]) * 0.5, (A[1] + B[1]) * 0.5) < 5.5) return false;
      if (segDist((A[0] + B[0]) * 0.5, (A[1] + B[1]) * 0.5, CANAL) < CANAL_W + 2) return false;
      return Math.abs(ym - (ya + yb) * 0.5) < 0.85 && Math.abs(yb - ya) / len < 0.25;
    };
    const place = (list, mesh, colors) => {
      const mv = new Float32Array(Math.max(1, list.length) * 4);
      const col = new THREE.Color(), m4 = new THREE.Matrix4();
      list.forEach((o, k) => {
        const [x, z] = toXZ(o.u, o.v);
        const [ex, ez] = toXZ(o.u + o.du, o.v + o.dv);
        const ya = (o.y ?? H(o.u, o.v)) + (o.yo || 0), yb = (o.y ?? H(o.u + o.du * o.len, o.v + o.dv * o.len)) + (o.yo || 0);
        m4.makeRotationY(Math.atan2(ex - x, ez - z)).setPosition(x, ya, z);
        mesh.setMatrixAt(k, m4);
        mesh.setColorAt(k, col.setHex(colors[Math.floor(o.c * colors.length)]));
        mv.set([o.len, o.sp, o.ph, o.len > 0.5 ? (yb - ya) / o.len : 0], k * 4);
      });
      mesh.geometry.setAttribute("aMove", new THREE.InstancedBufferAttribute(mv, 4));
      if (mesh.material.userData.depth) mesh.customDepthMaterial = mesh.material.userData.depth;
      add(mesh, 0);
    };
    {
      const r = rng(961);
      const walkers = [], cars = [];
      const busy = { down: 2.6, gate: 1.8, old: 2.8, canal: 2.0, terr: 1.5, works: 0.5, harb: 0.5, park: 1.0 };

      // Cars directly along C.roads edges (by road class!)
      for (const [ia, ib, w, cls] of C.roads.edges) {
        if (cls === "alley") continue;
        const A = C.roads.nodes[ia], B = C.roads.nodes[ib];
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (len < 22 || !okPath(A, B)) continue;
        const du = (B[0] - A[0]) / len, dv = (B[1] - A[1]) / len;
        const nx = -dv, ny = du;
        const laneOff = cls === "arterial" ? w * 0.25 : w * 0.24;
        const density = cls === "arterial" ? 0.85 : cls === "collector" ? 0.55 : 0.28;
        const speedBase = cls === "arterial" ? 13 : cls === "collector" ? 10 : 7;
        for (const sgn of [-1, 1]) {
          if (r() > density) continue;
          const [su, sv] = sgn > 0 ? A : B;
          const cnt = cls === "arterial" && len > 80 ? 2 : 1;
          for (let i = 0; i < cnt; i++) {
            cars.push({
              u: su + nx * sgn * laneOff, v: sv + ny * sgn * laneOff,
              du: du * sgn, dv: dv * sgn, yo: 0.07, len,
              sp: speedBase + r() * 6, ph: r() * 500, c: r(),
            });
          }
        }
      }

      cars.length = 0; // 2026-12-08 (Steven): no street car traffic (kept the loop so the random sequence, and so the walkers, stay the same)

      // Walkers directly along every block face sidewalk edge + alleys
      for (const f of faces) {
        const wPts = f.walk, bFactor = busy[f.dd.id] ?? 1.2;
        for (let i = 0; i < wPts.length; i++) {
          const A = wPts[i], B = wPts[(i + 1) % wPts.length];
          const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
          if (len < 12 || !okPath(A, B)) continue;
          const du = (B[0] - A[0]) / len, dv = (B[1] - A[1]) / len;
          const nx = -dv, ny = du; // inward onto sidewalk
          const n = Math.min(4, Math.floor(r() * bFactor * (len / 28)));
          for (let k = 0; k < n; k++) {
            const sgn = r() < 0.5 ? 1 : -1, [su, sv] = sgn > 0 ? A : B, off = 0.8 + r() * 1.3;
            walkers.push({ u: su + nx * off, v: sv + ny * off, du: du * sgn, dv: dv * sgn, yo: 0.18, len, sp: 1.0 + r() * 0.55, ph: r() * 300, c: r() });
          }
        }
      }
      // Walkers in Old Quarter alleys
      for (const [ia, ib, , cls] of C.roads.edges) {
        if (cls !== "alley") continue;
        const A = C.roads.nodes[ia], B = C.roads.nodes[ib];
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (len < 14 || !okPath(A, B)) continue;
        const du = (B[0] - A[0]) / len, dv = (B[1] - A[1]) / len;
        for (let k = 0; k < 2; k++) {
          const sgn = r() < 0.5 ? 1 : -1, [su, sv] = sgn > 0 ? A : B;
          walkers.push({ u: su, v: sv, du: du * sgn, dv: dv * sgn, yo: 0.06, len, sp: 1.0 + r() * 0.5, ph: r() * 200, c: r() });
        }
      }
      // Promenade & Sky Well walkers
      const chords = (cu, cv, rad, segLen, per, y) => {
        const n = Math.round((2 * Math.PI * rad) / segLen);
        for (let k = 0; k < n; k++) {
          const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
          const A = [cu + Math.cos(a0) * rad, cv + Math.sin(a0) * rad], B = [cu + Math.cos(a1) * rad, cv + Math.sin(a1) * rad];
          const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
          for (let i = 0; i < per; i++) {
            const sgn = r() < 0.5 ? 1 : -1, [su, sv] = sgn > 0 ? A : B, side = (r() - 0.5) * 3;
            const du = ((B[0] - A[0]) / len) * sgn, dv = ((B[1] - A[1]) / len) * sgn;
            walkers.push({ u: su * (1 + side / rad), v: sv * (1 + side / rad), du, dv, y, len, sp: 1 + r() * 0.6, ph: r() * 300, c: r() });
          }
        }
      };
      if (!C.clear) for (const rr of [C.R - 45, C.R - 28, C.R - 14]) chords(0, 0, rr, 42, 1, 0);
      // (Organic Sky Well promenade, bridge & shaft walkers are built in 33w-skywell.js)

      const colored = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
      const bodyPart = (g, tint, limb, hex = 0xffffff) => {
        g = colored(g, hex);
        const n = g.attributes.position.count;
        g.setAttribute("aTint", new THREE.BufferAttribute(new Float32Array(n).fill(tint), 1));
        g.setAttribute("aLimb", new THREE.BufferAttribute(new Float32Array(n).fill(limb), 1));
        return g;
      };
      const personG = mergeGeometries([
        ...[-1, 1].map((s2, i) => bodyPart(new THREE.BoxGeometry(0.1, 0.07, 0.25).translate(s2 * 0.09, 0.035, 0.03), 0, 1 + i, 0x222326)),
        ...[-1, 1].map((s2, i) => bodyPart(new THREE.CylinderGeometry(0.068, 0.058, 0.82, 6).translate(s2 * 0.09, 0.48, 0), 2, 1 + i)),
        bodyPart(new THREE.BoxGeometry(0.3, 0.16, 0.18).translate(0, 0.92, 0), 2, 0),
        bodyPart(new THREE.CylinderGeometry(0.2, 0.16, 0.52, 8).scale(1, 1, 0.62).translate(0, 1.2, 0), 1, 0),
        ...[-1, 1].map((s2, i) => bodyPart(new THREE.CylinderGeometry(0.05, 0.045, 0.56, 5).translate(s2 * 0.235, 1.16, 0), 1, 3 + i)),
        ...[-1, 1].map((s2, i) => bodyPart(new THREE.SphereGeometry(0.048, 5, 4).translate(s2 * 0.235, 0.86, 0), 3, 3 + i)),
        bodyPart(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 6).translate(0, 1.5, 0), 3, 0),
        bodyPart(new THREE.SphereGeometry(0.108, 10, 8).scale(0.95, 1.08, 1).translate(0, 1.64, 0), 3, 0),
        bodyPart(new THREE.SphereGeometry(0.114, 10, 6, 0, Math.PI * 2, 0, 1.75).translate(0, 1.66, -0.01), 4, 0),
      ]);
      const pm = new THREE.InstancedMesh(personG, mover(farLayer(new THREE.MeshLambertMaterial({ vertexColors: true }), "cityPeople", kU), "cityPeople4", true), Math.max(1, walkers.length));
      place(walkers, pm, [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xecf0f1, 0x34495e, 0x8e44ad, 0xd35400, 0x7f8c8d, 0x16a085, 0xe8d6b5]);

      const carG = (() => {
        const X = (shape, width, bevel, shade) => {
          let g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
          g.translate(0, 0.33, -width / 2).rotateY(-Math.PI / 2);
          g = g.toNonIndexed();
          g.computeVertexNormals();
          return paintV(g, shade);
        };
        const paintV = (g, k) => { const a = new Float32Array(g.attributes.position.count * 3).fill(k); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
        const body = new THREE.Shape();
        body.moveTo(-2.18, 0.02); body.lineTo(-1.76, 0.02); body.absarc(-1.32, 0.03, 0.44, Math.PI, 0, true); body.lineTo(0.94, 0.03);
        body.absarc(1.38, 0.03, 0.44, Math.PI, 0, true); body.lineTo(2.2, 0.03); body.lineTo(2.27, 0.24); body.quadraticCurveTo(2.26, 0.42, 2.04, 0.47);
        body.lineTo(0.86, 0.6); body.lineTo(-1.52, 0.6); body.lineTo(-2.14, 0.56); body.quadraticCurveTo(-2.26, 0.52, -2.25, 0.3); body.lineTo(-2.18, 0.02);
        const gl = new THREE.Shape();
        gl.moveTo(0.88, 0.58); gl.lineTo(0.16, 0.96); gl.quadraticCurveTo(-0.35, 1.02, -0.86, 0.95); gl.lineTo(-1.55, 0.58); gl.lineTo(0.88, 0.58);
        const rf = new THREE.Shape();
        rf.moveTo(0.1, 0.975); rf.quadraticCurveTo(-0.35, 1.05, -0.8, 0.975); rf.lineTo(-0.78, 0.94); rf.quadraticCurveTo(-0.35, 1.0, 0.08, 0.94); rf.lineTo(0.1, 0.975);
        const parts2 = [X(body, 1.74, 0.06, 1), X(gl, 1.56, 0.04, 0.07), X(rf, 1.6, 0.02, 1)];
        for (const z of [1.38, -1.32]) for (const x of [0.84, -0.84]) parts2.push(paintV(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12).rotateZ(Math.PI / 2).translate(x, 0.36, z).toNonIndexed(), 0.05));
        for (const z of [1.38, -1.32]) parts2.push(paintV(new THREE.BoxGeometry(1.2, 0.5, 0.95).translate(0, 0.55, z).toNonIndexed(), 0.04));
        for (const g of parts2) for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
        return mergeGeometries(parts2);
      })();
      const carM = mover(farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.5, vertexColors: true }), "cityCars", kU), "cityCars4", false);
      const cm = new THREE.InstancedMesh(carG, carM, Math.max(1, cars.length));
      const carCols = [0xd9d9d9, 0x1d1f22, 0x8a1c1c, 0x23415f, 0xb5b5b5, 0x3b5d3a, 0xc9a227, 0x5a5f66, 0xe8e8e8, 0x6b2e1f];
      place(cars, cm, carCols);
      cm.count = cars.length; // no cars now: don't draw the one spare instance
      C.walkers = walkers.length;
      C.cars = cars.length;

      // Rim Skyway continuous traffic
      const ringCars = (key, radiusAt, heightAt, lanes, count, speedRange = [16, 9]) => {
        const HN = 4096, hd = new Float32Array(HN * 4);
        for (let i = 0; i < HN; i++) { const a = (i / HN) * Math.PI * 2; hd[i * 4] = heightAt(a); hd[i * 4 + 1] = radiusAt(a); }
        const hTex = new THREE.DataTexture(hd, HN, 1, THREE.RGBAFormat, THREE.FloatType);
        hTex.wrapS = THREE.RepeatWrapping;
        hTex.needsUpdate = true;
        const ringM = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.5, vertexColors: true }), key, kU);
        const rp = ringM.onBeforeCompile;
        const ringVS = (sh) => {
          sh.uniforms.uTime = cityU.uTime;
          sh.uniforms.uHR = { value: hTex };
          sh.uniforms.uYou = cityU.uYou;
          sh.uniforms.uD = cityU.uD;
          sh.uniforms.uP = cityU.uP;
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aRim;\nuniform float uTime;\nuniform sampler2D uHR;\nuniform vec2 uD, uP;\nuniform vec4 uYou;\nvarying vec3 vML;").replace("#include <begin_vertex>", `#include <begin_vertex>
            vML = position;
            float th = aRim.x + aRim.y * uTime;
            vec4 tb = texture2D(uHR, vec2(fract(th / 6.2831853), 0.5));
            vec4 tn = texture2D(uHR, vec2(fract(th / 6.2831853) + sign(aRim.y) * 3.0 / ${HN}.0, 0.5));
            float rad = tb.g + aRim.z;
            float slope = (tn.r - tb.r) / max(0.5, 3.0 * 6.2831853 * rad / ${HN}.0);
            vec2 pu = vec2(cos(th), sin(th)) * rad;
            vec2 tu = vec2(-sin(th), cos(th)) * sign(aRim.y);
            vec2 pxz = uD * pu.x + uP * pu.y, txz = uD * tu.x + uP * tu.y, nxz = vec2(txz.y, -txz.x);
            { vec2 rel = uYou.xy - pxz; float al = dot(rel, txz), la = dot(rel, nxz);
              pxz -= nxz * sign(la + 1e-4) * max(0.0, 2.8 - abs(la)) * smoothstep(16.0, 6.4, al) * smoothstep(-4.0, 0.0, al) * uYou.w; }
            transformed = vec3(pxz.x + nxz.x * position.x + txz.x * position.z, tb.r + position.y + position.z * slope, pxz.y + nxz.y * position.x + txz.y * position.z);`);
        };
        ringM.onBeforeCompile = (sh, rr) => {
          rp(sh, rr);
          sh.uniforms.uNight = cityU.uNight;
          ringVS(sh);
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vML;\nuniform float uNight;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            float head = step(2.18, vML.z) * step(0.6, vML.y) * step(vML.y, 0.8) * step(0.35, abs(vML.x));
            float tail = step(vML.z, -2.2) * step(0.72, vML.y) * step(vML.y, 0.9);
            totalEmissiveRadiance += vec3(1.0, 0.95, 0.82) * head * (0.4 + uNight * 2.5) + vec3(1.0, 0.08, 0.04) * tail * (0.3 + uNight * 1.6);`);
        };
        ringM.customProgramCacheKey = () => key + "4";
        const rg = carG.clone();
        const ra = new Float32Array(count * 3);
        for (let k = 0; k < count; k++) {
          const [off, dir] = lanes[k % lanes.length];
          const rad = radiusAt(0) + off;
          ra.set([r() * Math.PI * 2, (dir * (speedRange[0] + r() * speedRange[1])) / rad, off], k * 3);
        }
        rg.setAttribute("aRim", new THREE.InstancedBufferAttribute(ra, 3));
        const rm = new THREE.InstancedMesh(rg, ringM, count);
        const col = new THREE.Color();
        for (let k = 0; k < count; k++) rm.setColorAt(k, col.setHex(carCols[k % carCols.length]));
        rm.customDepthMaterial = moverDepth(key, ringVS);
        add(rm, 0);
      };
      const RMID = (RIM.r0 + RIM.r1) * 0.5;
      // 2026-12-08 (Steven): no car traffic (bikes/carts later). Rim + plaza traffic off.
      // ringCars("cityRimCars", () => RMID, (a) => hR(a) + 0.05, [[-5.8, 1], [-2.2, 1], [2.2, -1], [5.8, -1]], 160, [17, 10]);
      // ringCars("cityPlazaCars", () => PLAZA - 4, () => 0.075, [[-6.5, 1], [0, 1], [6.5, 1]], 32, [9, 4]);
    }

    // ---------- Top-Down Plan Canvas (C.plan.cv: roads by class, blocks, landmarks) ----------
    const plan = (() => {
      const N = Q.density >= 1 ? 4096 : 2048, K = N / (2 * C.R);
      const cv = document.createElement("canvas");
      cv.width = cv.height = N;
      const g = cv.getContext("2d");
      g.fillStyle = "#2c2e32";
      g.fillRect(0, 0, N, N);
      g.setTransform(D.x * K, D.y * K, P.x * K, P.y * K, N / 2, N / 2);
      const disc = (u, v, rad, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(u, v, rad, 0, Math.PI * 2); g.fill(); };
      const fillPoly = (pts, fill) => {
        if (!pts || pts.length < 3) return;
        g.fillStyle = fill;
        g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.closePath();
        g.fill();
      };

      // Promenade & Rim road base
      disc(0, 0, C.R, "#a29e95");
      disc(0, 0, RIM.r1, "#2c2e32");
      disc(0, 0, RIM.r0, "#4c6238");

      // District ground fill
      {
        const rr = rng(931), STEP = 8;
        const base = { down: [82, 80, 75], plaza: [82, 80, 75], works: [74, 70, 62], harb: [76, 78, 74], park: [56, 76, 40] };
        for (let u = -RIM.r0; u < RIM.r0; u += STEP) for (let v = -RIM.r0; v < RIM.r0; v += STEP) {
          if (Math.hypot(u, v) > RIM.r0 - 1) continue;
          const dId = district(u, v);
          const c = C.clear && dId !== "plaza" && (dId !== "down" || downD(u, v) > -60) ? [62, 78, 46] : base[dId] || [62, 78, 46]; // (stage 2) grass where the filler was
          const k = 0.9 + rr() * 0.16 + 0.08 * Math.sin(u / 37 + Math.cos(v / 53) * 2);
          g.fillStyle = `rgb(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0})`;
          g.fillRect(u - 0.5, v - 0.5, STEP + 1, STEP + 1);
        }
      }

      // Extracted Block Faces (sidewalk + inner district tint / park)
      const tint = { gate: "#5b564d", old: "#6a5040", canal: "#545859", terr: "#5f5c52", works: "#45403b", harb: "#4b5157", down: "#46494d", park: "#2a3d20" };
      for (const f of faces) {
        fillPoly(f.walk, f.park ? "#2a3d20" : "#8a867d");
        if (!f.park && f.inner) fillPoly(f.inner, tint[f.dd.id] || "#505050");
      }

      // Soft shadows under rectangular & irregular building footprints
      g.shadowColor = "rgba(0,0,0,0.55)";
      g.shadowBlur = 5 * (N / 2048);
      for (const l of lots) fillPoly(l.c, tint[l.dd.id]);
      for (const pl of polyLots) fillPoly(pl.poly, tint[pl.dd.id]);
      g.shadowBlur = 0; g.shadowColor = "rgba(0,0,0,0)";

      // Landmark parks & pads (organic Sky Well promenade apron + cutout)
      fillPoly(Array.from({ length: 96 }, (_, i) => wellPtUV((i / 96) * Math.PI * 2, 50)), "#8f8a80");
      fillPoly(Array.from({ length: 96 }, (_, i) => wellPtUV((i / 96) * Math.PI * 2, 3.5)), "#22262b");
      disc(...HILL.c, 74, "#2a3d20");
      disc(...BOWL.c, 168, "#2a2826");
      g.strokeStyle = "#c06a2a"; g.lineWidth = 3; g.beginPath(); g.arc(...BOWL.c, 80, 0, Math.PI * 2); g.stroke();
      disc(...MUSEUM.c, 88, "#33502a");
      for (const p of PADS) {
        disc(...p, 55, "#4a4c50");
        g.strokeStyle = "#d6b84a"; g.lineWidth = 2; g.beginPath(); g.arc(...p, 46, 0, Math.PI * 2); g.stroke();
      }
      disc(0, 0, PLAZA - 14, "#7d7a72");
      g.strokeStyle = "#6c6962"; g.lineWidth = 1;
      for (let rr = 14; rr < PLAZA - 16; rr += 14) { g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke(); }

      // Paint the entire C.roads graph by class (alley -> local -> collector -> arterial)
      g.lineCap = "round"; g.lineJoin = "round";
      for (const cls of ["alley", "local", "collector", "arterial"]) {
        const list = C.roads.edges.filter((e) => e[3] === cls);
        if (!list.length) continue;
        // Asphalt bed
        g.strokeStyle = cls === "alley" ? "#3b3b3d" : "#2c2e32";
        for (const [ia, ib, w] of list) {
          const a = C.roads.nodes[ia], b = C.roads.nodes[ib];
          g.lineWidth = w + 0.6;
          g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
        }
        // Road markings by hierarchy
        if (cls === "arterial") {
          g.strokeStyle = "#d9b24a"; g.lineWidth = 0.8;
          for (const [ia, ib] of list) {
            const a = C.roads.nodes[ia], b = C.roads.nodes[ib];
            g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
          }
        } else if (cls === "collector") {
          g.setLineDash([4, 4]); g.strokeStyle = "rgba(220,215,200,0.75)"; g.lineWidth = 0.65;
          for (const [ia, ib] of list) {
            const a = C.roads.nodes[ia], b = C.roads.nodes[ib];
            g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
          }
          g.setLineDash([]);
        }
      }
      // Arrival Forecourt apron
      g.fillStyle = "#2c2e32";
      g.fillRect(1125, -18, 70, 36);

      // Canal quays & water
      const cPath = () => { g.beginPath(); CANAL.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); };
      cPath(); g.strokeStyle = "#6b6760"; g.lineWidth = 22; g.stroke();
      cPath(); g.strokeStyle = "#1d4a5e"; g.lineWidth = CANAL_W * 2; g.stroke();

      const tex = new THREE.CanvasTexture(cv);
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;

      const lc = document.createElement("canvas");
      lc.width = lc.height = 1024;
      const lg = lc.getContext("2d");
      lg.fillStyle = "#000";
      lg.fillRect(0, 0, 1024, 1024);
      const LK = 1024 / (2 * C.R);
      lg.setTransform(D.x * LK, D.y * LK, P.x * LK, P.y * LK, 512, 512);
      lg.globalCompositeOperation = "lighter";
      const pool = lg.createRadialGradient(0, 0, 0, 0, 0, 14);
      pool.addColorStop(0, "rgba(255,200,130,0.55)");
      pool.addColorStop(1, "rgba(255,200,130,0)");
      lg.fillStyle = pool;
      for (const [u, v] of C.lampPts) { lg.save(); lg.translate(u, v); lg.fillRect(-14, -14, 28, 28); lg.restore(); }
      const lightTex = new THREE.CanvasTexture(lc);
      lightTex.flipY = false;
      lightTex.colorSpace = THREE.SRGBColorSpace;
      return { cv, tex, K, N, lightTex };
    })();
    C.plan = plan;
    C.landmarks = landmarks;
    C.districts = [DOWN, ...DIST];
    C.districtCentres = { down: pol(60, 420), gate: pol(-10, 1020), old: pol(61, 1000), canal: pol(140, 1140), terr: pol(180, 1220), works: pol(240, 1120), harb: pol(286, 1280), park: pol(318, 1220) };

    // ---------- Ground Sheet ----------
    {
      const SEG = 480;
      const gg = new THREE.PlaneGeometry(2 * C.R, 2 * C.R, SEG, SEG).rotateX(-Math.PI / 2);
      const pa = gg.attributes.position, ua = gg.attributes.uv;
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i), z = pa.getZ(i);
        pa.setY(i, H(x * D.x + z * D.y, x * P.x + z * P.y) + 0.04);
        ua.setXY(i, x / (2 * C.R) + 0.5, z / (2 * C.R) + 0.5);
      }
      gg.computeVertexNormals();
      const gM = farLayer(new THREE.MeshStandardMaterial({ map: plan.tex, roughness: 0.92, envMapIntensity: 0.35, emissive: 0xffffff, emissiveMap: plan.lightTex, emissiveIntensity: 0 }), "cityGround", kU);
      C.groundM = gM;
      const grain = canvasTex(128, 128, (g, w, h) => {
        const r = rng(941);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 110 + r() * 110; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 1, 1); }
      }, { srgb: false });
      const gPrev = gM.onBeforeCompile;
      gM.onBeforeCompile = (sh, rr) => {
        gPrev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvG = position.xz;");
        const cxz = CANAL.map(([u, v]) => toXZ(u, v));
        const holeGLSL = `
          float canalD(vec2 p) {
            float best = 1e9;
            ${cxz.slice(0, -1).map(([ax, az], i) => { const [bx, bz] = cxz[i + 1]; return `{ vec2 a = vec2(${ax.toFixed(2)}, ${az.toFixed(2)}), d = vec2(${(bx - ax).toFixed(2)}, ${(bz - az).toFixed(2)}); float k = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); best = min(best, length(p - a - d * k)); }`; }).join("\n")}
            return best;
          }
          bool cityHole(vec2 p) {
            ${C.clear ? "return false;" : ""}
            if (canalD(p) < ${CANAL_W.toFixed(1)}) return true;
            float r = length(p);
            if (r > ${(RIM.r0 - 0.5).toFixed(1)} && r < ${(RIM.r1 + 0.5).toFixed(1)}) {
              float th = degrees(atan(dot(p, vec2(${P.x.toFixed(5)}, ${P.y.toFixed(5)})), dot(p, vec2(${D.x.toFixed(5)}, ${D.y.toFixed(5)}))));
              if (th < 0.0) th += 360.0;
              if (th > ${C.trench[0].toFixed(2)} && th < ${C.trench[1].toFixed(2)}) return true;
            }
            return false;
          }`;
        sh.uniforms.uGrain = { value: grain };
        sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
          {
            float gk = clamp(1.6 - fwidth(vG.x) * 3.0, 0.0, 1.0);
            float n = texture2D(uGrain, vG / 2.3).r * 0.6 + texture2D(uGrain, vG / 0.55).r * 0.4;
            diffuseColor.rgb *= mix(1.0, 0.82 + n * 0.36, gk);
            vec3 gc = diffuseColor.rgb;
            float lum = dot(gc, vec3(0.3, 0.59, 0.11));
            float grassK = smoothstep(0.004, 0.015, gc.g - max(gc.r, gc.b));
            float asph = (1.0 - smoothstep(0.03, 0.06, lum)) * (1.0 - grassK);
            float walk = smoothstep(0.12, 0.2, lum) * (1.0 - grassK);
            float dk = clamp(1.4 - fwidth(vG.x) * 6.0, 0.0, 1.0);
            float n1 = gNoise(vG * 0.3), n2 = gNoise(vG * 1.9), n3 = gNoise(vG * 0.045);
            diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.78, 0.9, 0.72), vec3(1.22, 1.14, 0.8), n1 * 0.6 + n3 * 0.4) * (0.9 + 0.2 * n2 * dk), grassK);
            diffuseColor.rgb *= 1.0 + asph * ((n1 - 0.5) * 0.25 + (n3 - 0.5) * 0.2);
            vec2 sl = vG / 1.25;
            float joint = 1.0 - step(0.05, fract(sl.x)) * step(0.05, fract(sl.y));
            diffuseColor.rgb *= 1.0 - walk * dk * (joint * 0.2 + (gHash(floor(sl)) - 0.5) * 0.08);
            const vec3 LUM = vec3(0.3, 0.59, 0.11);
            float la = dot(texture2D(tAsC, vG / 4.0).rgb, LUM) / 0.471;
            float lg = dot(texture2D(tGrC, vG / 2.2).rgb, LUM) / 0.442;
            float lc = dot(texture2D(tCoC, vG / 2.5).rgb, LUM) / 0.723;
            diffuseColor.rgb *= mix(1.0, la * la, asph * 0.8) * mix(1.0, lg * lg, grassK * 0.9) * mix(1.0, lc * lc, walk * 0.6);
            gAs = asph; gGr = grassK; gWk = walk;
          }`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          {
            vec3 nA = texture2D(tAsN, vG / 4.0).xyz * 2.0 - 1.0, nGr = texture2D(tGrN, vG / 2.2).xyz * 2.0 - 1.0, nC = texture2D(tCoN, vG / 2.5).xyz * 2.0 - 1.0;
            float gRest = max(0.0, 1.0 - gAs - gGr - gWk);
            vec3 tnm = normalize(vec3(0.0, 0.0, 1.0) * gRest + nA * gAs + nGr * gGr + nC * gWk * 0.7 + vec3(0.0, 0.0, 0.3 * gWk));
            vec3 Nw = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
            vec3 Tw = normalize(vec3(1.0, 0.0, 0.0) - Nw * Nw.x), Bw = normalize(vec3(0.0, 0.0, 1.0) - Nw * Nw.z);
            vec3 nw = normalize(Tw * tnm.x + Bw * tnm.y + Nw * tnm.z);
            normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
          }`);
        Object.assign(sh.uniforms, { tAsC: { value: TX.asphalt_col }, tAsN: { value: TX.asphalt_nrm }, tGrC: { value: TX.grass_col }, tGrN: { value: TX.grass_nrm }, tCoC: { value: TX.concrete_col }, tCoN: { value: TX.concrete_nrm } });
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
          varying vec2 vG;
          uniform sampler2D uGrain;
          uniform sampler2D tAsC, tAsN, tGrC, tGrN, tCoC, tCoN;
          float gAs, gGr, gWk;
          float gHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          float gNoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0)), f.x), f.y);
          }
          ` + wellGLSL + keepGLSL + holeGLSL).replace("#include <clipping_planes_fragment>", `if (length(vG) > ${(C.R - 1).toFixed(1)} || wellMarginXZ(vG) < 3.5 || cityHole(vG)${C.clear ? " || keepDXZ(vG) > 0.0" : ""}) discard;
          #include <clipping_planes_fragment>`);
      };
      gM.customProgramCacheKey = () => "cityGround6";
      add(new THREE.Mesh(gg, gM), 0);
    }

    // ---------- New land (stage 1 ring, stage 2 the whole organic land round the kept district) ----------
    // Plain placeholder ground (Steven's rule), shaded by slope and by valley vs ridge. With the filler cleared it
    // covers everything outside the kept zone (the old textured sheet keeps Downtown + the Sky Well surround).
    {
      const r0 = C.clear ? 120 : C.R - 1.2;
      const og = new THREE.RingGeometry(r0, C.RG, 720, C.clear ? 250 : 100).rotateX(-Math.PI / 2);
      const pa = og.attributes.position;
      const base = new Float32Array(pa.count);
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i), z = pa.getZ(i), r = Math.hypot(x, z);
        pa.setY(i, H(x * D.x + z * D.y, x * P.x + z * P.y) + 0.04);
        base[i] = -C.MH * Math.pow(Math.max(0, r - 400) / (C.RG - 400), 2);
      }
      og.computeVertexNormals();
      const na = og.attributes.normal, col = new Float32Array(pa.count * 3);
      const grass = new THREE.Color(0x6f7c55), lush = new THREE.Color(0x587545), dry = new THREE.Color(0x8a8463), rock = new THREE.Color(0x77706a), c = new THREE.Color();
      const ridgeCols = [new THREE.Color(0xd6c7ad), new THREE.Color(0xd2b39b), new THREE.Color(0xc2cbd2)];
      const zCols = {
        civic: new THREE.Color(0xbab2c4),
        flank: new THREE.Color(0x769454),
        forest: new THREE.Color(0x365c33),
        park: new THREE.Color(0x66984b),
        farms: new THREE.Color(0x9cb04f),
        grow: new THREE.Color(0x4b8782),
        stream: new THREE.Color(0x3a7ca5),
        lake: new THREE.Color(0x394b48),
        lip: new THREE.Color(0x8e8d88),
      };
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i), z = pa.getZ(i), y = pa.getY(i), slope = 1 - na.getY(i);
        if (C.clear) {
          const u = x * D.x + z * D.y, v = x * P.x + z * P.y;
          let zn = land.zone(u, v);
          // Lake colour only well under the water (zone "lake" reaches 6 m past the shore for placement);
          // otherwise the dark bed tint bleeds out as a jagged fringe between 12 m ground vertices.
          if (zn === "lake" && land.lakeAtUV && !land.lakeAtUV(u, v, -14)) zn = "park";
          if (zn === "core" || zn === "dense" || zn === "homes" || zn === "villas") {
            c.copy(ridgeCols[land.ridgeIndex(u, v)]);
          } else {
            c.copy(zCols[zn] || grass);
          }
          // Darker contour terrace band every 5 m of height in the farm zone (rice-terrace look)
          if (zn === "farms") {
            const tf = ((y % 5) + 5) % 5;
            if (tf < 0.85) c.multiplyScalar(0.76);
          }
          // Light slope shade on top + subtle micro-variation
          c.lerp(rock, Math.min(1, Math.max(0, (slope - 0.10) / 0.22)) * 0.35);
          c.multiplyScalar(0.95 + 0.10 * noise2(x / 41, z / 41));
          // Blend smoothly to the kept zone's grass tone over the last 60 m (no colour seam)
          const kd = keepD(u, v);
          if (kd > 0 && kd < 60) c.lerp(grass, 1 - sm(kd / 60));
        } else {
          const rel = y - base[i];
          c.copy(grass).lerp(lush, Math.min(1, Math.max(0, -rel / 30))).lerp(dry, Math.min(1, Math.max(0, (rel - 6) / 18)) * 0.7);
          c.lerp(rock, Math.min(1, Math.max(0, (slope - 0.06) / 0.1)) * 0.8);
          c.multiplyScalar(0.9 + 0.2 * noise2(x / 37, z / 37));
        }
        col.set([c.r, c.g, c.b], i * 3);
      }
      og.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const oM = farLayer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.3 }), "cityGroundOuter", kU);
      if (C.clear) {
        const oPrev = oM.onBeforeCompile;
        oM.onBeforeCompile = (sh, rr) => {
          oPrev(sh, rr);
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vOG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOG = position.xz;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vOG;\n" + wellGLSL + keepGLSL)
            .replace("#include <clipping_planes_fragment>", "if (keepDXZ(vOG) < 0.0) discard;\n#include <clipping_planes_fragment>");
        };
      }
      C.groundOuterM = oM;
      add(new THREE.Mesh(og, oM), 0);
    }

    // ---------- Deck, Hull, Rings & Lift Vents ----------
    {
      const hullSkin = (m, key) => {
        const prev = m.onBeforeCompile;
        m.onBeforeCompile = (sh, rr) => {
          prev(sh, rr);
          sh.uniforms.uNight = cityU.uNight;
          sh.uniforms.uO = { value: root.position };
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSk;\nvarying vec3 vSkN;\nuniform vec3 uO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSk = (modelMatrix * vec4(transformed, 1.0)).xyz - uO;\nvSkN = normalize(mat3(modelMatrix) * objectNormal);");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSk;\nvarying vec3 vSkN;\nuniform float uNight;\nfloat skH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            {
              float col = (atan(vSk.z, vSk.x) / 6.2832 + 0.5) * 900.0;
              float k = clamp(fwidth(col) * 1.5, 0.0, 1.0);
              float upright = 1.0 - smoothstep(0.35, 0.6, abs(vSkN.y));
              float seam = max(1.0 - step(0.035, fract(col)), (1.0 - step(0.05, fract(vSk.y / 6.0))) * upright);
              seam = max(seam, (1.0 - step(0.04, fract(length(vSk.xz) / 38.0))) * (1.0 - upright));
              diffuseColor.rgb *= mix(1.0 - seam * 0.45, 0.85, k);
              float wy = fract(vSk.y / 4.5), wx = fract(col * 3.0);
              float win = step(0.35, wy) * step(wy, 0.72) * step(0.2, wx) * step(wx, 0.8) * upright;
              win = mix(win, 0.35 * upright, k);
              float lit = step(skH(vec2(floor(col * 3.0), floor(vSk.y / 4.5))), 0.04 + 0.22 * uNight);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.07, 0.09), win * 0.7);
              totalEmissiveRadiance += vec3(1.0, 0.84, 0.62) * mix(win * lit, 0.35 * upright * (0.04 + 0.22 * uNight), k) * (0.05 + uNight * 0.8);
            }`);
        };
        m.customProgramCacheKey = () => key;
        return m;
      };
      const deckM = hullSkin(farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.5, metalness: 0.6 }), "cityDeck", kU), "cityDeckSkin");
      // (stage 1) the deck band moved out to the new lip; the old one at C.R is buried under the new land
      add(new THREE.Mesh(new THREE.CylinderGeometry(C.RG, C.RG, 6 * S, 360, 1, true).translate(0, C.lipY - 3 * S, 0), deckM), 0);
      const hullM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.35, metalness: 0.8 }), "cityHull", kU);
      const hPrev = hullM.onBeforeCompile;
      hullM.onBeforeCompile = (sh, rr) => {
        hPrev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vHL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHL = position.xz;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vHL;\n${wellGLSL}`).replace("#include <clipping_planes_fragment>", `if (wellMarginXZ(vHL) < -18.5) discard;
          #include <clipping_planes_fragment>`);
      };
      hullSkin(hullM, "cityHull3");
      // (Round 31) Move hull knee inward to rJ = 1150 (yJ ~ -211) so the deeper valleys have ample clearance above
      // the hull everywhere; add a short vertical collar along the Sky Well outline where r > 1150.
      const rJ = 1150, yJ = coneY(rJ), yB = -136 * S;
      add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.R * 0.32, yJ - yB, 160, 1, true).translate(0, (yJ + yB) / 2, 0), hullM), 0);
      add(new THREE.Mesh(new THREE.CircleGeometry(C.R * 0.32, 64).rotateX(Math.PI / 2).translate(0, -136 * S, 0), hullM), 0);
      {
        const WALL = 200, yF = C.lipY - WALL;
        C.hullWall = WALL;
        add(new THREE.Mesh(new THREE.CylinderGeometry(rJ, C.RG, yJ - yF, 360, 1, true).translate(0, (yJ + yF) / 2, 0), hullM), 0);
        // Vertical collar along wellPtUV(a, -18.5) from coneY(r) down to the new skirt where the Sky Well reaches past rJ
        const segs = 128, pos = [], norm = [], uv = [], idx = [];
        const skirtYAt = (rho) => yJ + (yF - yJ) * ((rho - rJ) / (C.RG - rJ));
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const [wu, wv] = wellPtUV(a, -18.4);
          const rho = Math.hypot(wu, wv);
          const [wx, wz] = toXZ(wu, wv);
          const yTop = coneY(rho);
          const yBot = rho > rJ ? skirtYAt(rho) : yTop;
          const nx = Math.cos(a), nz = Math.sin(a);
          pos.push(wx, yTop, wz, wx, yBot, wz);
          norm.push(nx, 0, nz, nx, 0, nz);
          uv.push(i / segs, 1, i / segs, 0);
          if (i < segs) {
            const [wu2, wv2] = wellPtUV(((i + 1) / segs) * Math.PI * 2, -18.4);
            if (rho > rJ || Math.hypot(wu2, wv2) > rJ) {
              const b0 = i * 2;
              idx.push(b0, b0 + 1, b0 + 3, b0, b0 + 3, b0 + 2);
              idx.push(b0, b0 + 3, b0 + 1, b0, b0 + 2, b0 + 3);
            }
          }
        }
        if (idx.length) {
          const wg = new THREE.BufferGeometry();
          wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
          wg.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
          wg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
          wg.setIndex(idx);
          add(new THREE.Mesh(wg, hullM), 0);
        }
        // Build-time hull clearance & off-lane seam terrain grade verification
        let minClear = Infinity, maxSeamGrade = 0;
        for (let r = 500; r <= C.RG; r += 50) {
          const hullAtR = r <= rJ ? coneY(r) : skirtYAt(r);
          for (let ai = 0; ai < 72; ai++) {
            const a = (ai / 72) * Math.PI * 2;
            const u = Math.cos(a) * r, v = Math.sin(a) * r;
            if (wellMargin(u, v) < 0) continue;
            const h0 = H(u, v);
            const cl = h0 - hullAtR;
            if (cl < minClear) minClear = cl;
            const kd = keepD(u, v);
            if (kd > 0 && kd < 900 && r < C.RG - 30) {
              const gr = Math.abs(H(u + Math.cos(a) * 20, v + Math.sin(a) * 20) - h0) / 20;
              if (gr > maxSeamGrade) maxSeamGrade = gr;
            }
          }
        }
        console.log(`[33g-land] minHullClearance=${minClear.toFixed(1)}m (>=14m), maxOffLaneSeamGrade=${(maxSeamGrade * 100).toFixed(1)}%`);
      }
      C.rim = buildRim({ C, root, add, farLayer, kU, cityU, toXZ, D, P });
      // (Claude 12-11) new "overbuilt booster" base (33s2-base.js, designed with Steven in base-lab/); ?base=old = round-30 boosters
      C.boosters = /[?&]base=old/.test(location.search)
        ? buildBoosters({ C, root, add, farLayer, kU, cityU, toXZ, D, P, wellPtUV })
        : buildBase({ C, root, add, farLayer, kU, D, P, wellGLSL, toXZ });
      if (C.clear) C.zones = buildZones({ C, root, add, farLayer, kU, cityU, toXZ, D, P, land });
      if (C.clear) C.waterfall = buildWaterfall({ C, root, add, farLayer, kU, cityU, toXZ, D, P, land });
      {
        const ventTex = canvasTex(256, 256, (g, w, h) => {
          const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
          gr.addColorStop(0, "rgba(235,248,255,1)"); gr.addColorStop(0.35, "rgba(150,200,255,0.85)"); gr.addColorStop(0.62, "rgba(70,130,255,0.35)"); gr.addColorStop(1, "rgba(30,60,160,0)");
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          g.strokeStyle = "rgba(20,30,50,0.55)"; g.lineWidth = 3;
          for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 30, h / 2 + Math.sin(a) * 30); g.lineTo(w / 2 + Math.cos(a) * 100, h / 2 + Math.sin(a) * 100); g.stroke(); }
        }, { repeat: false });
        const ventM = farLayer(new THREE.MeshBasicMaterial({ map: ventTex, transparent: true, opacity: 0.7, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }), "cityVent", kU);
        ventM.blending = THREE.AdditiveBlending;
        C.ventM = ventM;
        const kSlope = (130 * S) / (C.R * 0.68);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2, rho = C.R * 0.62;
          const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
          const n = dir.clone().multiplyScalar(kSlope).add(new THREE.Vector3(0, -1, 0)).normalize();
          if (wellMargin(dir.x * rho * D.x + dir.z * rho * D.y, dir.x * rho * P.x + dir.z * rho * P.y) < 110) continue; // (Claude) not in the well hole
          const v = add(new THREE.Mesh(new THREE.CircleGeometry(95, 40), ventM), 1);
          v.position.copy(dir.clone().multiplyScalar(rho)).setY(coneY(rho)).addScaledVector(n, 2);
          v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        }
        const core = add(new THREE.Mesh(new THREE.CircleGeometry(C.R * 0.26, 64).rotateX(Math.PI / 2), ventM), 1);
        core.position.y = C.boosters ? C.boosters.coreVentY : -136 * S - 2;
        if (C.boosters) core.scale.setScalar(C.boosters.coreVentScale);
      }
    }

    // ---------- Geodesic Dome & Pad Beacon ----------
    {
      // (stage 1) The dome spans the new lip: it reads C.R, so it gets a view of C where R = RG, and stands on the
      // lip (domeG at lipY). Writes (C.domeM ...) still land on C.
      const domeG = new THREE.Group();
      domeG.position.y = C.lipY - 50; // continuous dome equator 50 m below lip; lower half continues in 33r-rim.js
      domeG.scale.y = (C.domeH + 50) / (C.RG + 45 - 1.5); // top stays at lipY + domeH (+1.1 km)
      root.add(domeG);
      C.domeG = domeG;
      const Cdome = new Proxy(C, { get: (o, k) => (k === "R" ? o.RG + 45 : o[k]), set: (o, k, v) => { o[k] = v; return true; } });
      const addDome = (mesh, order, parent = domeG) => add(mesh, order, parent);
      C.dome = (/[?&]dome=geo/.test(location.search) ? buildSkyDomeGeo : buildSkyDome)({ C: Cdome, add: addDome, farLayer, kU, cityU, toXZ, D, P }); // ?dome=geo = round 11 dome
      const beamTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,0.25)"); gr.addColorStop(0.97, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: false });
      const bm = farLayer(new THREE.MeshBasicMaterial({ map: beamTex, color: 0xbfe0ff, transparent: true, opacity: 0.15, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }), "cityBeam", kU);
      bm.blending = THREE.AdditiveBlending;
      const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(6, 1.6, 1600, 24, 1, true).translate(0, 900, 0), bm), 1);
      const [bx2, bz2] = toXZ(C.clear ? C.RG + 60 : C.R + 118, 0);
      beam.position.set(bx2, C.clear ? C.lipY - 6 : 0, bz2); // the pad beacon
      C.beamM = bm;
    }
    R.add(root);

    for (const p of parts) {
      const m = p.material;
      if (!m || m.isShaderMaterial || m.isMeshBasicMaterial) continue;
      const key = m.customProgramCacheKey?.() ?? "";
      p.receiveShadow = true;
      p.castShadow = !m.transparent && (!/People|Cars/.test(key) || !!p.customDepthMaterial);
    }

    // Ambient city sound
    let cs = null, csHorn = 6, csBell = 30;
    const csV = new THREE.Vector3();
    function citySound(t, dt, night) {
      if (!audio || audio.ctx.state !== "running") return;
      const ctx = audio.ctx, now = ctx.currentTime;
      if (!cs) {
        const loop = (type, f, q) => { const n = ctx.createBufferSource(); n.buffer = audio.noise; n.loop = true; n.playbackRate.value = 0.5 + Math.random() * 0.2; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; n.connect(fl).connect(g).connect(audio.master); n.start(); return g; };
        cs = { hum: loop("lowpass", 150, 0.6), crowd: loop("bandpass", 620, 0.9), wind: loop("highpass", 900, 0.5), mod: 0 };
      }
      csV.copy(camera.position).sub(root.position);
      const r = Math.hypot(csV.x, csV.z), u = csV.x * D.x + csV.z * D.y, v = csV.x * P.x + csV.z * P.y;
      const inside = r < C.RG ? 1 : Math.max(0, 1 - (r - C.RG) / 400);
      const ht = csV.y - (r < C.RG ? H(u, v) : C.lipY);
      const low = inside * (1 - Math.min(1, Math.max(0, ht) / 260)) * (ht > -60 ? 1 : 0);
      cs.mod += (Math.random() - 0.5) * dt * 2; cs.mod *= Math.exp(-dt * 0.6);
      const downtown = 1 - 0.6 * Math.min(1, Math.max(0, (r - 400) / 800));
      cs.hum.gain.setTargetAtTime(low * 0.22 * (1 - night * 0.35), now, 0.5);
      cs.crowd.gain.setTargetAtTime(low * (1 - Math.min(1, Math.max(0, ht) / 60)) * downtown * (1 - night * 0.7) * (0.03 + cs.mod * 0.015), now, 0.4); // was 0.1: hiss read as rain
      cs.wind.gain.setTargetAtTime(0, now, 0.6); // off: high hiss sounded like constant rain (Steven 12-07)
      const pan = (g) => { const p2 = ctx.createStereoPanner(); p2.pan.value = Math.random() * 1.6 - 0.8; g.connect(p2).connect(audio.master); };
      // (Claude 12-09) car horns removed (Steven: the random honking is annoying; sound comes later)
      csBell -= dt;
      if (csBell < 0) {
        csBell = 40 + Math.random() * 60;
        if (inside > 0.5 && night < 0.6) {
          const g = ctx.createGain(), k = 0.05 * inside;
          for (const [m, a2] of [[1, 1], [2.01, 0.5], [2.98, 0.3], [4.1, 0.15]]) { const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = 392 * m; const og = ctx.createGain(); og.gain.value = a2; o.connect(og).connect(g); o.start(now); o.stop(now + 4); }
          g.gain.setValueAtTime(k, now); g.gain.exponentialRampToValueAtTime(0.0005, now + 3.8);
          pan(g);
        }
      }
    }

    // (Claude, 12-06) Real houses in the Old Quarter, streamed in round you (?kit=0: boxes only).
    const kit = C.clear || /[?&]kit=0/.test(location.search) ? null : kitHouses({
      lots: [...lots, ...polyLots].filter((l) => l.dd.id === "old"), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes: C.setLotBoxes,
    });
    C.kit = kit;
    const downLots = [...lots, ...polyLots].filter((l) => l.dd.id === "down");
    // (Round 42) Crown District in Downtown centre (?crown=0: old Seven Spires + skyTowers only).
    const crown = USE_CROWN ? crownDistrict({
      lots: downLots, faces, roads: C.roads, onRoad, downD, wellMargin,
      e1, e2, H, toXZ, D, P, rotFor, add, farLayer, kU, setLotBoxes: C.setLotBoxes, cityU, root, C,
    }) : null;
    C.crown = crown;
    // Real skyscrapers in Downtown, streamed in round you (?towers=0: boxes only).
    const towers = /[?&]towers=0/.test(location.search) ? null : skyTowers({
      lots: downLots.filter((l) => !crown || !crown.usedLots.has(l)), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes: C.setLotBoxes, cityU, markSwap: C.markTowerSwap,
    });
    C.towers = towers;
    const setMode = (far) => {
      kU.value = far ? 16 : 1;
      for (const p of parts) p.renderOrder = far ? -8.7 + p.userData.order * 0.1 : p.userData.order * 5;
    };
    setMode(true);
    let far = true;
    return {
      C,
      root,
      get near() { return !far; },
      update(t, nightK, sunDir) {
        const d = camera.position.distanceTo(root.position);
        const want = d > C.RG + 2500; // (stage 1) was C.R + 2500
        if (want !== far) { far = want; setMode(far); }
        kit?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
        crown?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 900, t, nightK);
        towers?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 900);
        C.cityU.uNight.value = nightK;
        C.cityU.uTime.value = t;
        C.cityU.uYou.value.set(me.x - root.position.x, me.z - root.position.z, 0, far ? 0 : 1);
        C.groundM.emissiveIntensity = nightK * 0.25;
        C.beaconM.color.setRGB(1, 0.15, 0.1).multiplyScalar(Math.sin(t * 2.4) > 0.6 ? 2.5 : 0.25);
        if (C.spireRedM) C.spireRedM.color.setRGB(1, 0.15, 0.1).multiplyScalar((t % 1.6) < 0.8 ? 3 : 0.15);
        C.lampM.color.setRGB(1, 0.89, 0.69).multiplyScalar(0.25 + nightK * 2.5);
        C.rim?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z);
        C.boosters?.update(t, nightK, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z);
        C.zones?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z, far);
        C.waterfall?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z, far);
        C.skyWell.update(t, nightK, d);
        C.tunM.color.setRGB(1, 0.84, 0.63).multiplyScalar(0.8 + nightK * 1.2);
        C.coreM.color.setRGB(1, 0.69, 0.44).multiplyScalar(0.75 + 0.2 * Math.sin(t * 1.7) + nightK * 1.0);
        C.dome.update(t, nightK, sunDir, d);
        C.ventM.opacity = (0.5 + nightK * 0.35) * (0.82 + 0.18 * Math.sin(t * 1.1));
        citySound(t, Math.min(0.1, Math.max(0, t - (C.lastT ?? t))), nightK);
        C.lastT = t;
        C.beamM.opacity = (0.06 + nightK * 0.3) * (0.85 + 0.15 * Math.sin(t * 0.8));
      },
    };
  }

  // ---------- The sky city: landing pad, widened bridge & ramp, walking ----------
  function buildCityPadG(env) {
    const { R, SURF, skyCity, walls } = env;
    const C = skyCity.C;
    const D = C.D, Pv = C.P;
    const UV = (x, z) => [(x - C.x) * D.x + (z - C.z) * D.y, (x - C.x) * Pv.x + (z - C.z) * Pv.y];
    const XZ = (u, v) => [C.x + D.x * u + Pv.x * v, C.z + D.y * u + Pv.y * v];
    // (Claude 12-08, stage 2, Steven: 'the bridge sucks, scrap it') With the filler cleared the pad sits on the outer
    // ledge and a plain AIRLOCK block in the dome's foot leads in (placeholder). ?filler=1 = the old bridge + ramp.
    const CL = C.clear;
    const Y = CL ? C.y + C.lipY - 6 : C.y + 28;
    const half = 17, padU = CL ? C.RG + 80 : C.R + 118, BW = 5.5, rampU0 = C.R - 315, rampU1 = C.R - 30;
    const AL = { u0: C.RG - 26, uR: C.RG - 4, u1: CL ? C.RG + 2 : padU - half, w: 20, top: C.y + C.lipY + 24 }; // airlock block
    const [x, z] = XZ(padU, 0);
    const rot = Math.atan2(-D.y, D.x);
    const padM = new THREE.MeshStandardMaterial({ color: 0x3a3d43, roughness: 0.7, metalness: 0.4 });
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
    const add = (m) => { m.frustumCulled = false; m.userData.keep = true; m.rotation.y = rot; R.add(m); return m; };
    if (CL) {
      // Short glass connecting tube (6 m outer round, 4 m inner deck) from airlock through dome sheet to pad
      const u0T = AL.u1 - 1, u1T = padU - half + 1, tubeLen = u1T - u0T, uMid = (u0T + u1T) * 0.5;
      const yTube = Y + 3.0;
      const [tx, tz] = XZ(uMid, 0);
      const tubeGlassM = new THREE.MeshStandardMaterial({
        color: 0xaad6ff, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide,
      });
      const tubeMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, tubeLen, 24, 1, true).rotateZ(Math.PI * 0.5), tubeGlassM);
      tubeMesh.position.set(tx, yTube, tz);
      add(tubeMesh);
      const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(tubeLen, 0.42, 4.0), padM);
      deckMesh.position.set(tx, yTube - 1.85, tz);
      add(deckMesh);
      // Round metal collar + subtle seal accent right where the tube passes through the dome sheet
      const dyEq = yTube - (C.y + C.lipY - 50);
      const sinP = Math.min(0.99, Math.max(0, dyEq / (C.domeH + 50)));
      const uCollar = (C.RG + 45 - 1.5) * Math.sqrt(1 - sinP * sinP);
      const [cx, cz] = XZ(uCollar, 0);
      const collarMesh = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.62, 14, 32).rotateY(Math.PI * 0.5), padM);
      collarMesh.position.set(cx, yTube, cz);
      add(collarMesh);
      const collarGlow = new THREE.Mesh(new THREE.TorusGeometry(4.02, 0.11, 8, 32).rotateY(Math.PI * 0.5), glowM);
      collarGlow.position.set(cx, yTube, cz);
      add(collarGlow);
    }
    const box = (u0, u1, v0, v1, y0, y1, m) => {
      const [cx, cz] = XZ((u0 + u1) / 2, (v0 + v1) / 2);
      const o = add(new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), m));
      o.position.set(cx, (y0 + y1) / 2, cz);
      return o;
    };
    const metalM = new THREE.MeshStandardMaterial({ color: 0x6f747b, roughness: 0.35, metalness: 0.85 });
    const stoneM = new THREE.MeshStandardMaterial({ color: 0xbdb6a8, roughness: 0.8, metalness: 0.05 });
    const darkM = new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: 0.6, metalness: 0.5 });
    const railM = new THREE.MeshStandardMaterial({ color: 0x9fc3d0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false });
    const cabinGlassM = new THREE.MeshStandardMaterial({ color: 0x1a2a33, roughness: 0.1, metalness: 0.5, emissive: 0xffc98a, emissiveIntensity: 0 });
    const blueM = new THREE.MeshBasicMaterial({ color: 0x8fc8ff, toneMapped: false });
    const rodG = new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0);
    const rodAt = (a, b, r, m) => {
      const [ax, az] = XZ(a[0], a[1]), [bx, bz] = XZ(b[0], b[1]);
      const A = new THREE.Vector3(ax, a[2], az), B = new THREE.Vector3(bx, b[2], bz), d = B.clone().sub(A);
      const o = new THREE.Mesh(rodG, m);
      o.frustumCulled = false; o.userData.keep = true; o.position.copy(A);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      o.scale.set(r, d.length(), r); o.castShadow = true; R.add(o);
      return o;
    };
    const deckTex = (() => {
      const N = 1024, cv = document.createElement("canvas");
      cv.width = cv.height = N;
      const g = cv.getContext("2d");
      g.fillStyle = "#3b3f45"; g.fillRect(0, 0, N, N);
      const r = rng(4411);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 52 + r() * 12; g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
      g.strokeStyle = "#e0b43a"; g.lineWidth = 18; g.strokeRect(30, 30, N - 60, N - 60);
      g.strokeStyle = "#f2efe6"; g.lineWidth = 22; g.beginPath(); g.arc(N / 2, N / 2, 300, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 10; g.beginPath(); g.arc(N / 2, N / 2, 250, 0, Math.PI * 2); g.stroke();
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.moveTo(N / 2 + Math.cos(a) * 320, N / 2 + Math.sin(a) * 320); g.lineTo(N / 2 + Math.cos(a) * 360, N / 2 + Math.sin(a) * 360); g.stroke(); }
      g.fillStyle = "#e0b43a";
      for (let k = 0; k < 3; k++) { const x2 = 80 + k * 60; g.beginPath(); g.moveTo(x2 + 58, N / 2 - 70); g.lineTo(x2 + 18, N / 2); g.lineTo(x2 + 58, N / 2 + 70); g.lineTo(x2 + 40, N / 2 + 70); g.lineTo(x2, N / 2); g.lineTo(x2 + 40, N / 2 - 70); g.fill(); }
      g.fillStyle = "#f2efe6"; g.font = "bold 120px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("1", N / 2, N / 2);
      g.font = "bold 44px system-ui, sans-serif"; g.fillText(CL ? "SKY CITY · AIRLOCK PAD" : "SKY CITY · GATE PAD", N / 2, N - 90);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      return t;
    })();
    const deckM = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.75, metalness: 0.2 });
    box(padU - half, padU + half, -half, half, Y - 1.2, Y - 0.02, darkM);
    {
      const [cx, cz] = XZ(padU, 0);
      const top = add(new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2).rotateX(-Math.PI / 2), deckM));
      top.position.set(cx, Y, cz); top.receiveShadow = true;
    }
    for (const [u0, u1, v0, v1] of [[padU - half, padU + half, -half - 0.3, -half], [padU - half, padU + half, half, half + 0.3], [padU + half, padU + half + 0.3, -half - 0.3, half + 0.3]]) box(u0, u1, v0, v1, Y - 0.9, Y - 0.6, glowM);
    if (!CL) {
      for (const [du, dv] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        rodAt([padU + du * (half - 2), dv * (half - 2), Y - 1.2], [C.R + 0.5, dv * (half + 14), C.y - 18], 0.55, metalM);
        rodAt([padU + du * (half - 2), dv * (half - 2), Y - 1.2], [padU, 0, Y - 18], 0.35, metalM);
      }
      rodAt([padU, 0, Y - 18], [C.R + 0.5, 0, C.y - 22], 0.8, metalM);
    }
    const padLamps = [];
    for (let k = -4; k <= 4; k++) for (const [du, dv] of [[half - 0.4, k * 4], [k * 4, half - 0.4], [k * 4, -half + 0.4]]) {
      const [lx, lz] = XZ(padU + du, dv);
      const post = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 6), darkM));
      post.position.set(lx, Y + 0.25, lz);
      const m = blueM.clone();
      const lamp = add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), m));
      lamp.position.set(lx, Y + 0.55, lz);
      padLamps.push({ m, d: Math.hypot(du, dv) });
    }
    const ringGlowM = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    {
      const rg2 = add(new THREE.Mesh(new THREE.RingGeometry(8.6, 10.2, 64).rotateX(-Math.PI / 2), ringGlowM));
      const [cx2, cz2] = XZ(padU, 0); rg2.position.set(cx2, Y + 0.04, cz2);
    }
    const poolM = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff0d8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (const [du, dv] of [[-half + 3, -half + 3], [-half + 3, half - 3], [half - 3, -half + 3], [half - 7, half - 7]]) {
      const [fx, fz] = XZ(padU + du, dv);
      box(padU + du - 0.08, padU + du + 0.08, dv - 0.08, dv + 0.08, Y, Y + 7, metalM);
      const head = add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.4), glowM)); head.position.set(fx, Y + 7.05, fz);
      const pool = add(new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), poolM)); pool.position.set(fx, Y + 0.05, fz);
    }
    {
      const cu = padU + half - 4.5, cv = half - 4.5;
      box(cu - 0.6, cu + 0.6, cv - 0.6, cv + 0.6, Y, Y + 3.2, metalM);
      box(cu - 2.4, cu + 2.4, cv - 2, cv + 2, Y + 3.2, Y + 3.5, darkM);
      box(cu - 2.3, cu + 2.3, cv - 1.9, cv + 1.9, Y + 3.5, Y + 5.3, cabinGlassM);
      box(cu - 2.6, cu + 2.6, cv - 2.2, cv + 2.2, Y + 5.3, Y + 5.6, darkM);
      const su = padU + half - 2, sv = -half + 2;
      box(su - 0.06, su + 0.06, sv - 0.06, sv + 0.06, Y, Y + 6, metalM);
      const sockTex = canvasTex(64, 16, (g, w, h) => { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#f4f1ea" : "#e8642a"; g.fillRect((i * w) / 5, 0, w / 5 + 1, h); } }, { repeat: false });
      const sock = add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.18, 2.6, 12, 1, true).rotateZ(Math.PI / 2).translate(1.3, 0, 0), new THREE.MeshStandardMaterial({ map: sockTex, roughness: 0.9, side: THREE.DoubleSide })));
      const [wx2, wz2] = XZ(su, sv);
      sock.position.set(wx2, Y + 5.7, wz2);
      sock.onBeforeRender = () => { const t = performance.now() / 1000; sock.rotation.set(0, rot + 2.2 + Math.sin(t * 0.7) * 0.25, -0.25 + Math.sin(t * 2.3) * 0.08); };
    }
    if (!CL) {
      box(rampU1, padU - half, -BW, BW, Y - 1.4, Y - 0.02, darkM);
      {
        const len = rampU1 - rampU0, drop = Y - C.y;
        const o = add(new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(len, drop), 0.8, BW * 2), padM));
        const [cx, cz] = XZ((rampU0 + rampU1) / 2, 0);
        o.position.set(cx, C.y + drop / 2 - 0.36, cz);
        o.rotation.set(0, rot, Math.atan2(drop, len));
        const mapR = C.roadTex.clone(); mapR.needsUpdate = true; mapR.repeat.set(1, Math.hypot(len, drop) / 32);
        const rTop = add(new THREE.Mesh(new THREE.PlaneGeometry(BW * 2, Math.hypot(len, drop)).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map: mapR, roughness: 0.85 })));
        rTop.position.set(cx, C.y + drop / 2 + 0.06, cz); rTop.rotation.set(0, rot, Math.atan2(drop, len)); rTop.receiveShadow = true;
      }
      {
        const lenB = padU - half - rampU1, map = C.roadTex.clone();
        map.needsUpdate = true; map.repeat.set(1, lenB / 32);
        const deck = add(new THREE.Mesh(new THREE.PlaneGeometry(BW * 2, lenB).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.85 })));
        const [cx, cz] = XZ((rampU1 + padU - half) / 2, 0); deck.receiveShadow = true; deck.position.set(cx, Y + 0.01, cz);
      }
      for (const sgn of [-1, 1]) {
        box(rampU1, padU - half, sgn * (BW - 0.5) - 0.25, sgn * (BW - 0.5) + 0.25, Y - 2.6, Y - 1.4, metalM);
        box(rampU1, padU - half, sgn * BW - 0.15, sgn * BW + 0.15, Y - 0.02, Y + 0.12, metalM);
        box(rampU1, padU - half, sgn * BW - 0.03, sgn * BW + 0.03, Y + 0.12, Y + 1.05, railM);
        box(rampU1, padU - half, sgn * BW - 0.05, sgn * BW + 0.05, Y + 1.05, Y + 1.12, metalM);
        box(rampU1, padU - half, sgn * BW - 0.2, sgn * BW + 0.2, Y - 0.25, Y - 0.12, glowM);
        for (let u = rampU1 + 6; u < padU - half; u += 12) {
          box(u - 0.06, u + 0.06, sgn * BW - 0.06, sgn * BW + 0.06, Y, Y + 4.2, metalM);
          const [lx, lz] = XZ(u, sgn * (BW - 0.6));
          const lamp = add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.9), glowM));
          lamp.position.set(lx, Y + 4.15, lz); lamp.rotation.y = rot;
        }
      }
      const PY = { u: C.R - 7, v: 21, top: C.y + 58, foot: C.y - 14 };
      for (const sgn of [-1, 1]) {
        const g = new THREE.CylinderGeometry(2.2, 3.6, PY.top - PY.foot, 4, 1).rotateY(Math.PI / 4);
        const p = add(new THREE.Mesh(g, stoneM));
        const [px, pz] = XZ(PY.u, sgn * PY.v); p.position.set(px, (PY.top + PY.foot) / 2, pz); p.castShadow = true;
        const cap = add(new THREE.Mesh(new THREE.ConeGeometry(2.4, 4, 4).rotateY(Math.PI / 4), metalM)); cap.position.set(px, PY.top + 2, pz);
        for (const du of [-1.1, 1.1]) box(PY.u + du - 0.12, PY.u + du + 0.12, sgn * (PY.v - 2.6) - 0.15, sgn * (PY.v - 2.6) + 0.15, C.y + 2, PY.top - 3, glowM);
      }
      box(PY.u - 2, PY.u + 2, -PY.v, PY.v, C.y + 38, C.y + 45, stoneM);
      box(PY.u - 2.1, PY.u + 2.1, -PY.v, PY.v, C.y + 37.6, C.y + 38, glowM);
      {
        const nameTex = canvasTex(1024, 128, (g, w, h) => {
          g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
          g.fillStyle = "#ffe3b0"; g.font = "600 84px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText("S K Y   C I T Y", w / 2, h / 2 + 4);
        }, { repeat: false });
        const nameM = new THREE.MeshBasicMaterial({ map: nameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
        for (const s of [1, -1]) {
          const n = add(new THREE.Mesh(new THREE.PlaneGeometry(26, 3.2), nameM));
          const [nx, nz] = XZ(PY.u + s * 2.05, 0); n.position.set(nx, C.y + 41.5, nz); n.rotation.y = rot + (s > 0 ? Math.PI / 2 : -Math.PI / 2);
        }
        const ring2 = add(new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 10, 48), glowM));
        const [rx, rz] = XZ(PY.u, 0); ring2.position.set(rx, C.y + 49.5, rz); ring2.rotation.y = rot + Math.PI / 2;
        box(PY.u - 0.4, PY.u + 0.4, -0.4, 0.4, C.y + 45, C.y + 46.5, stoneM);
      }
      box(C.R - 16, C.R + 2, -PY.v + 2, PY.v - 2, C.y - 2, Y - 1.4, darkM);
      for (const y of [C.y + 6, C.y + 14, C.y + 22]) box(C.R - 16.2, C.R + 2.2, -PY.v + 2, PY.v - 2, y, y + 0.35, glowM);
      {
        const ends = [];
        for (let k = 1; k <= 9; k++) ends.push(C.R + 2 + k * ((padU - half - C.R - 4) / 9));
        for (let k = 1; k <= 3; k++) ends.push(rampU1 - k * 12);
        for (const sgn of [-1, 1]) for (const u of ends) rodAt([PY.u, sgn * (PY.v - 1), PY.top - 2.5 - Math.abs(u - PY.u) * 0.02], [u, sgn * (BW + 0.1), Y + (u < rampU1 ? -((rampU1 - u) / (rampU1 - rampU0)) * (Y - C.y) : 0) + 1.1], 0.06, metalM);
      }
    } else {
      // Airlock placeholder: one plain block straddling the dome's foot, a tunnel through it, a ramp down to the pad
      const alM = new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: 0.55, metalness: 0.6 });
      const yb = Y - 8, gy = C.y + C.lipY, inner = 9; // tunnel 11 m wide, 9 m tall
      for (const sgn of [-1, 1]) box(AL.u0, AL.u1, sgn > 0 ? BW : -AL.w, sgn > 0 ? AL.w : -BW, yb, AL.top, alM);
      box(AL.u0, AL.u1, -BW, BW, gy + inner, AL.top, alM);
      box(AL.uR, AL.u1, -BW, BW, yb, Y - 1.4, alM);
      for (const u of [AL.u0, AL.u1]) box(u - 0.2, u + 0.2, -BW, BW, gy + inner - 0.6, gy + inner, glowM);
      const len = AL.u1 - AL.uR, drop = gy - Y;
      const o = add(new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(len, drop), 0.8, BW * 2), padM));
      const [cx, cz] = XZ((AL.uR + AL.u1) / 2, 0);
      o.position.set(cx, Y + drop / 2 - 0.36, cz);
      o.rotation.set(0, rot, -Math.atan2(drop, len));
      o.receiveShadow = true;
    }
    {
      const night = C.cityU.uNight;
      const glow0 = new THREE.Color(0xffd9a0), blue0 = new THREE.Color(0x8fc8ff);
      const hook = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
      hook.frustumCulled = false;
      hook.onBeforeRender = () => {
        const n = night.value, pulse = 0.7 + 0.3 * Math.sin(performance.now() / 400);
        glowM.color.copy(glow0).multiplyScalar(0.55 + 0.75 * n);
        blueM.color.copy(blue0).multiplyScalar((0.5 + 1.8 * n) * pulse);
        cabinGlassM.emissiveIntensity = 0.05 + 1.1 * n;
        poolM.opacity = n * 0.5;
        const tt = performance.now() / 1000, k = appr.k;
        for (const L2 of padLamps) {
          if (appr.landed) L2.m.color.setRGB(0.35, 1, 0.5).multiplyScalar(1.2 + 1.2 * n);
          else {
            const chase = Math.pow(0.5 + 0.5 * Math.sin((L2.d / 6 + tt * 3) * Math.PI), 6);
            L2.m.color.copy(blueM.color).multiplyScalar(1 - k * 0.6).add(tmpC.setRGB(0.7, 0.95, 1).multiplyScalar(k * chase * (2 + 2 * n)));
          }
        }
        ringGlowM.color.setRGB(appr.landed ? 0.4 : 0.62, appr.landed ? 1 : 0.9, appr.landed ? 0.55 : 1);
        ringGlowM.opacity = appr.landed ? 0.7 : k * (0.35 + 0.35 * Math.sin(tt * 4));
      };
      hook.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
      R.add(hook);
    }

    // Walkable floors (SURF)
    SURF.push((px, pz) => {
      const [u, v] = UV(px, pz);
      if (Math.abs(u - padU) < half && Math.abs(v) < half) return Y;
      if (CL) {
        if (Math.abs(v) < BW && u >= AL.uR && u < padU) return Y + Math.max(0, (AL.u1 - u) / (AL.u1 - AL.uR)) * (C.y + C.lipY - Y);
      } else {
        if (Math.abs(v) < BW && u >= rampU1 && u < padU) return Y;
        if (Math.abs(v) < BW && u >= rampU0 && u < rampU1) return C.y + ((u - rampU0) / (rampU1 - rampU0)) * (Y - C.y);
      }
      if (u * u + v * v < (C.RG - 4) * (C.RG - 4)) { // (stage 1) the new land is walkable out to the lip
        if (C.wellMargin(u, v) < 3.5) return null;
        if (C.canalD(u, v) < C.canalW) return null;
        if (C.inRim(u, v)) { const h = C.hR(Math.atan2(v, u)); if (h < -0.3 && h > -5.5) return null; }
        return C.y + C.H(u, v);
      }
      return null;
    });
    SURF.push((px, pz) => {
      const [u, v] = UV(px, pz);
      if (C.inRim(u, v)) return C.y + C.hR(Math.atan2(v, u)) + 0.05;
      if (C.canalD(u, v) < C.canalW) return C.y - 2.2;
      return null;
    });
    SURF.push((px, pz) => {
      const [u, v] = UV(px, pz);
      for (const b of C.bridges) {
        const du = u - b.u, dv = v - b.v, bx = du * Math.cos(b.a) + dv * Math.sin(b.a), by = -du * Math.sin(b.a) + dv * Math.cos(b.a);
        if (Math.abs(bx) < b.hx && Math.abs(by) < b.hy) return C.y + 0.06;
      }
      return null;
    });
    for (const fn of C.wellSurfs || []) {
      SURF.push((px, pz) => {
        const [u, v] = UV(px, pz);
        const y = fn(u, v);
        return y == null ? null : C.y + y;
      });
    }
    // (Claude 12-08, Steven: 'let the floor be walkable down there') rim promenade + the recessed plazas at each fin
    const RIM = C.rim ? { yP: C.y + C.lipY - 150, FS: (Math.PI * 2) / 32, PH: 80 / C.RG } : null;
    const rimP = (r, a, t = 0) => [r * Math.cos(a) - t * Math.sin(a), -r * Math.sin(a) - t * Math.cos(a)]; // rim (r, angle, along) -> (u, v)
    if (RIM) SURF.push((px, pz) => {
      // (Claude 12-10) the 15 rotunda plazas (33r-rim.js) are walkable floor at Edgewalk level
      const yRot = C.rim.rotundaFloorAt ? C.rim.rotundaFloorAt(px, pz) : null;
      if (yRot != null) return yRot;
      const [u, v] = UV(px, pz), r = Math.hypot(u, v);
      if (r > C.RG + 0.3 && r < C.RG + 30) return RIM.yP;
      if (r > C.RG - 20 && r <= C.RG + 0.3) {
        const a = Math.atan2(-v, u), m = ((((a % RIM.FS) + RIM.FS * 1.5) % RIM.FS) - RIM.FS * 0.5);
        if (Math.abs(m) < RIM.PH) return RIM.yP;
      }
      return null;
    });

    // Walking walls
    const W = (u0, v0, u1, v1, y0, y1) => { const [ax, az] = XZ(u0, v0), [bx, bz] = XZ(u1, v1); walls.push([ax, az, bx, bz, y0, y1]); };
    W(padU - half, -half, padU + half, -half, Y - 2, Y + 4);
    W(padU - half, half, padU + half, half, Y - 2, Y + 4);
    W(padU + half, -half, padU + half, half, Y - 2, Y + 4);
    W(padU - half, -half, padU - half, -BW, Y - 2, Y + 4);
    W(padU - half, BW, padU - half, half, Y - 2, Y + 4);
    if (!CL) for (const sgn of [-1, 1]) W(rampU0, sgn * BW, padU - half, sgn * BW, C.y + 1.5, Y + 4);
    else for (const sgn of [-1, 1]) W(AL.u0, sgn * BW, AL.u1, sgn * BW, Y - 2, AL.top);
    // (stage 1) edge wall at the new lip, closed all round (the Gate bridge now lands inside the new land)
    for (let k = 0; k < 192; k++) {
      const a0 = (k / 192) * Math.PI * 2, a1 = ((k + 1) / 192) * Math.PI * 2, rr = C.RG - 6;
      if (CL && (k === 0 || k === 191)) { // the airlock: close the gap to the tunnel's mouth
        const ae = k === 0 ? a1 : a0, sg = k === 0 ? 1 : -1;
        W(AL.u0, sg * BW, AL.u0, sg * 85, C.y + C.lipY - 2, C.y + C.lipY + 40);
        W(AL.u0, sg * 85, Math.cos(ae) * rr, Math.sin(ae) * rr, C.y + C.lipY - 2, C.y + C.lipY + 40);
        continue;
      }
      W(Math.cos(a0) * rr, Math.sin(a0) * rr, Math.cos(a1) * rr, Math.sin(a1) * rr, C.y + C.lipY - 2, C.y + C.lipY + 40);
    }
    if (CL) {
      const mid = (a, b) => C.keepD((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 0;
      C.lines = C.lines.filter((l) => mid([l[0], l[1]], [l[2], l[3]]));
      C.solid = C.solid.filter((o) => C.keepD(o.c[0][0], o.c[0][1]) < 0);
    }
    if (RIM) { // promenade walls: homes (with fin plaza & rim cutout openings), the glass, and each fin (doorway open)
      const lo = RIM.yP - 2, hi = RIM.yP + 12, Wr = (p, q) => W(p[0], p[1], q[0], q[1], lo, hi);
      const CUTS = C.rim.cutouts || [];
      const PI2W = Math.PI * 2;
      const cutGaps = CUTS.map((c) => [c.a0, c.a1]);
      const finHitsCut = (af) => cutGaps.some(([g0, g1]) => [-PI2W, 0, PI2W].some((sh) => af + RIM.PH > g0 + sh && af - RIM.PH < g1 + sh));
      const subGaps = (start, end) => {
        let spans = [[start, end]];
        for (const [g0Raw, g1Raw] of cutGaps) {
          for (const sh of [-PI2W, 0, PI2W]) {
            const g0 = g0Raw + sh, g1 = g1Raw + sh;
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
      for (let i = 0; i < 32; i++) {
        const af = i * RIM.FS, an = af + RIM.FS, hw = i === 0 ? 30 : 3;
        const hitHere = finHitsCut(af), hitNext = finHitsCut(an);
        const s0 = hitHere ? af : (af + RIM.PH), s1 = hitNext ? an : (an - RIM.PH);
        for (const [sp0, sp1] of subGaps(s0, s1)) { // home wall between openings, leaving cutout mouths open
          const segs = Math.max(2, Math.round(((sp1 - sp0) / RIM.FS) * 8));
          for (let k = 0; k < segs; k++) {
            const a0 = sp0 + ((sp1 - sp0) * k) / segs, a1 = sp0 + ((sp1 - sp0) * (k + 1)) / segs;
            Wr(rimP(C.RG + 0.3, a0), rimP(C.RG + 0.3, a1));
          }
        }
        if (!hitHere) {
          for (let k = 0; k < 3; k++) Wr(rimP(C.RG - 20, af - RIM.PH + (2 * RIM.PH * k) / 3), rimP(C.RG - 20, af - RIM.PH + (2 * RIM.PH * (k + 1)) / 3));
          Wr(rimP(C.RG - 20, af - RIM.PH), rimP(C.RG + 0.3, af - RIM.PH));
          Wr(rimP(C.RG - 20, af + RIM.PH), rimP(C.RG + 0.3, af + RIM.PH));
        }
        for (let k = 0; k < 6; k++) Wr(rimP(C.RG + 29, af + (RIM.FS * k) / 6), rimP(C.RG + 29, af + (RIM.FS * (k + 1)) / 6)); // the glass
        for (const [r0, r1] of [[C.RG - 0.5, C.RG + 10.5], [C.RG + 25.5, C.RG + 30]]) { // fin blocks either side of the doorway
          Wr(rimP(r0, af, -hw), rimP(r1, af, -hw)); Wr(rimP(r0, af, hw), rimP(r1, af, hw));
          Wr(rimP(r0, af, -hw), rimP(r0, af, hw)); Wr(rimP(r1, af, -hw), rimP(r1, af, hw));
        }
      }
      // Cutout interior boundary walls (from 33r-rim.js, automatically matches any canyon/park/school/cove shape!)
      for (const cut of CUTS) {
        for (const [u0, v0, u1, v1] of cut.wallSegs || []) Wr([u0, v0], [u1, v1]);
      }
    }
    for (const [a0, b0, a1, b1, lo, hi] of C.lines) W(a0, b0, a1, b1, C.y + lo, C.y + hi);
    for (const o of C.solid) for (let k = 0; k < o.c.length; k++) {
      const [a, b] = [o.c[k], o.c[(k + 1) % o.c.length]];
      W(a[0], a[1], b[0], b[1], C.y + o.b - 2, C.y + o.t);
    }

    const [sx, sz] = XZ(rampU0 - 35, 12);
    let start = { x: sx, z: sz, y: C.y, yaw: Math.atan2(D.x, D.y), pitch: 0.12 };
    if (CL) { const [px2, pz2] = XZ(padU, 6); start = { x: px2, z: pz2, y: Y, yaw: Math.atan2(D.x, D.y), pitch: 0.05 }; }
    // (Claude 12-06, Steven) Start in the Well Tower apartment, facing the well; ?spawn=pad = the old start by the ramp.
    const apt = C.skyWell?.tower;
    if (apt && !/[?&]spawn=pad/.test(location.search)) {
      const W = C.layout.WELL.c, du0 = W[0] - apt.u, dv0 = W[1] - apt.v, l = Math.hypot(du0, dv0) || 1, du = du0 / l, dv = dv0 / l;
      // (Claude 12-07, Steven: 'put user at the balcony apt') 21 m out = middle of the teak terrace (tower-local z 17..25),
      // was 12 m = inside the living room.
      const [axz, azz] = XZ(apt.u + du * 21, apt.v + dv * 21);
      const dx = du * D.x + dv * Pv.x, dz = du * D.y + dv * Pv.y;
      start = { x: axz, z: azz, y: C.y + apt.y, yaw: Math.atan2(-dx, -dz), pitch: -0.08 };
    }
    // (Claude 12-08, Steven: 'put me down there') ?spawn=rim = on the promenade by fin 2, looking along it
    if (RIM && /[?&]spawn=rim/.test(location.search)) {
      const a = RIM.FS - 0.012, [u, v] = rimP(C.RG + 16, a), [sx2, sz2] = XZ(u, v);
      const tu = -Math.sin(a), tv = -Math.cos(a), dx = tu * D.x + tv * Pv.x, dz = tu * D.y + tv * Pv.y;
      start = { x: sx2, z: sz2, y: RIM.yP, yaw: Math.atan2(-dx, -dz), pitch: 0 };
    }
    const tmpC = new THREE.Color();
    const appr = { k: 0, landed: false };
    return { x, y: Y, z, half, start, BW, padU, rampU0, rampU1, approach(k, landed) { appr.k = k; appr.landed = landed; } };
  }
