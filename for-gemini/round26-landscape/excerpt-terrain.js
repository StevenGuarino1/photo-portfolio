// EXCERPT from gallery-3d/src/33g-skycity-gemini.js (today's city, radius C.R = 1500 m).
// Reference only: shows today's landmarks, district ring, rim and terrain height Hbase(u, v).
// Coordinates: u, v in metres in the city's local ground plane, origin = city centre, +u toward the Gate.
// Dome = glass hemisphere of radius C.R centred on the city floor. S = C.R / 360 is used as a scale unit.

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
    const kU = { value: 16 };
    const root = new THREE.Group();
    root.position.set(C.x, C.y, C.z);
    root.userData.keep = true;
    // ...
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
    const WELL = { c: [-515, 855], r: 260, ro: 263.5 };
    const wellR = (a) => 260
      + 30 * Math.sin(2 * a + 0.55)
      + 22 * Math.cos(3 * a - 0.85)
      + 14 * Math.sin(4 * a + 1.9)
      + 8 * Math.cos(5 * a + 0.4);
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
        return 260.0 + 30.0 * sin(2.0 * a + 0.55) + 22.0 * cos(3.0 * a - 0.85) + 14.0 * sin(4.0 * a + 1.9) + 8.0 * cos(5.0 * a + 0.4);
      }
      float wellMarginXZ(vec2 p) {
        vec2 uv = vec2(dot(p, vec2(${D.x.toFixed(6)}, ${D.y.toFixed(6)})), dot(p, vec2(${P.x.toFixed(6)}, ${P.y.toFixed(6)}))) - vec2(${WELL.c[0].toFixed(2)}, ${WELL.c[1].toFixed(2)});
        return length(uv) - wellR(atan(uv.y, uv.x));
      }`;
    C.wellR = wellR; C.wellMargin = wellMargin; C.wellPtUV = wellPtUV;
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
    // ...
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
