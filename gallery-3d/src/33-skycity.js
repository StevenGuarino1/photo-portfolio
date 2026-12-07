  // ---------- The sky city ----------
  // (Moved out of 30-lobby.js on 2026-12-03, Steven: "definitely do 6",
  // to keep the lobby file manageable.) Built from the lobby's build(R):
  // buildSkyCity makes the city in its glass bubble (districts, streets,
  // landmarks, the Sky Well, the rim road, the canal, life), buildCityPad the
  // landing pad, bridge and ramp in, and the city's floors and walls. Each
  // takes what it needs from the lobby as one object.

  // A city in a glass bubble, hanging in the sky west of the lookout,
  // ~1.5 km up and 3.5 km out (Steven, 2026-12-03: "we add a city in a
  // bubble in the sky up there, and then we're gonna build a vehicle to
  // manually fly up to it"; sky first, space later). A disc of towers
  // with lit windows under a geodesic glass dome, a dark saucer beneath
  // with rings of lights round its rim, turning slowly. From afar it's
  // in the far layer (shrunk toward the eye); within ~2.5 km it's drawn
  // normally, so you can fly right up to it.
  function buildSkyCity(env) {
    const { R, farLayer, hzHeight } = env;
    // (Then, same day, "it's tiny" up close: now ~3 km across, towers to
    // ~500 m, set ~15 km out on the same bearing and ~4 km up, so from the
    // gallery it looks about as it did. S scales everything from the
    // first, 360 m version.)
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
    const parts = [];
    const add = (mesh, order) => {
      mesh.frustumCulled = false;
      mesh.userData.order = order; // 0 solid, 1 glass
      root.add(mesh);
      parts.push(mesh);
      return mesh;
    };
    // ---------- The city plan: districts, streets, landmarks ----------
    // (Steven, 2026-12-03: "districts first", a real city that will be
    // good to drive through later but "not obviously a ride"; "just put
    // the idea of things there", no detail yet.) Laid out in the city's
    // (u, v) frame: u toward the gallery (the Gate), v across. Each
    // district has its own street grid (angle, block size, heights), a
    // curving ring boulevard rings downtown, the floor rises into a
    // terraced hill and sinks into a bowl round the Engine Core, and a
    // canal runs from the plaza to the Sky Well, a glass floor over a
    // shaft straight down through the city to the valley.
    const D = new THREE.Vector2(-19 - C.x, 31 - C.z).normalize(); // toward the gallery: the entrance side
    const P = new THREE.Vector2(-D.y, D.x);
    const toXZ = (u, v) => [D.x * u + P.x * v, D.y * u + P.y * v];
    C.D = D; C.P = P;
    const cityU = { uNight: { value: 0 }, uTime: { value: 0 }, uD: { value: D }, uP: { value: P }, uYou: { value: new THREE.Vector4(0, 0, 0, 0) } }; // uYou: you (x, z in the city's frame; w 1 when you're in it), for the traffic to swerve round
    C.cityU = cityU;
    const DEG = Math.PI / 180;
    const pol = (deg, r) => [Math.cos(deg * DEG) * r, Math.sin(deg * DEG) * r];
    const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    const PLAZA = 190, AV = 28; // AV: the avenue's half width, sidewalks included
    // The lie of the land.
    // (Steven, 2026-12-03: "everything needs different levels too, it's
    // wayyy too flat ... immensely high and low, not crazy but like way more
    // than this".) Each district sits at its own height (LEVEL), blended
    // across ~9 degrees either side of a border and across ~220 m round the
    // ring boulevard (Downtown, the Gate Quarter, the canal and the Sky Well
    // stay at street level, 0). On top: a big hill under the Garden
    // Terraces (+70, clock tower ~105 m up), a hill-town crown in the Old
    // Quarter (+45 on its +40), a pit round the Engine Core (50 m into the
    // Works' -20), rolling ground in Museum Park. Everything comes back to 0
    // at the rim, where the rim road and promenade are.
    const HILL = { c: pol(172, 900), r0: 110, r1: 520, top: 70 };
    const OLDHILL = { c: pol(61, 1000), r: 330, top: 45 };
    const BOWL = { c: pol(232, 760), r0: 120, r1: 420, depth: 50 };
    const LEVEL = { gate: 0, old: 40, canal: 0, terr: 35, works: -20, harb: -15, park: 12 };
    const SEAM = 9;
    // The Sky Well (Steven, 2026-12-03: "make this way bigger and more of
    // a central part ... imply that people are living under here ...
    // people are living in the walls of the side of the thing too"; then
    // "just do a circle without such a massive border"): the heart of the
    // Canal District, a glass floor 320 m across at street level over a
    // shaft lined with homes all the way down through the hull to the
    // open sky.
    const WELL = { c: pol(122, 1030), r: 160, ro: 163.5 };
    // The rim road: up on a viaduct most of the way round, down to the
    // ground at three junctions, and into a covered tunnel along the
    // Engine Works side. hR(theta) is its height (theta from the Gate).
    const RIM = { r0: C.R - 78, r1: C.R - 62 };
    const RIMK = [[0, 12], [25, 12], [40, 0], [52, 0], [67, 12], [148, 12], [163, 0], [175, 0], [190, -12], [250, -12], [262, 0], [274, 0], [289, 12], [360, 12]];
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
    // Districts: downtown inside a wavy ring, the rest round it by angle
    // (from the Gate, going round), with wavy borders.
    const rD = (th) => 650 + 35 * Math.sin(3 * th + 0.7) + 15 * Math.sin(5 * th);
    const DOWN = { id: "down", name: "Downtown", ang: 0, bu: 110, bv: 90, st: 12, su: 2, sv: 2, park: 0.05, jit: 0, tones: [0xb9b2a6, 0x8e959c, 0xcfc7b6, 0x6f767d, 0x9aa3a8, 0x7d8a96] };
    const DIST = [
      { id: "gate", name: "Gate Quarter", a0: -30, a1: 30, ang: 0, bu: 84, bv: 64, st: 10, fl: [2, 5], su: 3, sv: 2, park: 0.1, jit: 0, tones: [0xd6cbb6, 0xc9b79c, 0xe2dccf, 0xb8a58b] },
      { id: "old", name: "Old Quarter", a0: 30, a1: 92, ang: 17, bu: 50, bv: 40, st: 7, fl: [3, 6], su: 3, sv: 2, park: 0.04, jit: 6, tones: [0x9a5b44, 0xb07a52, 0x8a4b3a, 0xc29a6a, 0xa86a4c] },
      { id: "canal", name: "Canal District", a0: 92, a1: 150, ang: -9, bu: 92, bv: 62, st: 10, fl: [4, 8], su: 3, sv: 2, park: 0.08, jit: 0, tones: [0xe0d6c2, 0xa7b4bd, 0xcbbfa8, 0x8fa2ad] },
      { id: "terr", name: "Garden Terraces", a0: 150, a1: 208, ang: 34, bu: 70, bv: 56, st: 9, fl: [3, 7], su: 2, sv: 2, park: 0.16, jit: 0, tones: [0xeeeae0, 0xded5c0, 0xd2c8b0] },
      { id: "works", name: "Engine Works", a0: 208, a1: 266, ang: 45, bu: 130, bv: 90, st: 14, fl: [2, 4], su: 2, sv: 2, park: 0, jit: 0, tones: [0x5e5650, 0x6e4a3a, 0x4c5054, 0x7a6a5a] },
      { id: "harb", name: "Harbour", a0: 266, a1: 306, ang: -22, bu: 150, bv: 64, st: 14, fl: [2, 3], su: 1, sv: 1, park: 0, jit: 0, tones: [0x6f7d88, 0x8a96a0, 0x5d6b78, 0xa0a8ae] },
      { id: "park", name: "Museum Park", a0: 306, a1: 330 },
    ];
    const district = (u, v) => {
      const r = Math.hypot(u, v), th = Math.atan2(v, u);
      if (r < PLAZA) return "plaza";
      if (r < rD(th)) return "down";
      let a = th / DEG + 10 * Math.sin(r / 110) + 6 * Math.sin(r / 47 + 1);
      while (a < -30) a += 360;
      while (a >= 330) a -= 360;
      for (const d of DIST) if (a >= d.a0 && a < d.a1) return d.id;
      return "gate";
    };
    C.district = district;
    // the angle used to pick a district (with the same wavy borders)
    const angOf = (u, v) => {
      const r = Math.hypot(u, v);
      let a = Math.atan2(v, u) / DEG + 10 * Math.sin(r / 110) + 6 * Math.sin(r / 47 + 1);
      while (a < -30) a += 360;
      while (a >= 330) a -= 360;
      return a;
    };
    const outerLevel = (a) => {
      let sw = 0, sl = 0, park = 0;
      for (const d of DIST) for (const off of [-360, 0, 360]) {
        const a0 = d.a0 + off, a1 = d.a1 + off;
        const w = sm((a - (a0 - SEAM)) / (2 * SEAM)) * (1 - sm((a - (a1 - SEAM)) / (2 * SEAM)));
        if (w > 0) { sw += w; sl += w * LEVEL[d.id]; if (d.id === "park") park += w; }
      }
      return sw ? [sl / sw, park / sw] : [0, 0];
    };
    const H = (u, v) => {
      const r = Math.hypot(u, v), th = Math.atan2(v, u);
      const [lv, parkW] = outerLevel(angOf(u, v));
      const out = sm((r - (rD(th) - 110)) / 220); // 0 in Downtown, 1 outside it
      let h = lv * out;
      h += 10 * Math.sin(u / 130 + 1) * Math.cos(v / 170) * parkW * out;
      const dh = Math.hypot(u - HILL.c[0], v - HILL.c[1]);
      if (dh < HILL.r1) h += HILL.top * sm((HILL.r1 - dh) / (HILL.r1 - HILL.r0));
      const doh = Math.hypot(u - OLDHILL.c[0], v - OLDHILL.c[1]);
      if (doh < OLDHILL.r) h += OLDHILL.top * sm((OLDHILL.r - doh) / (OLDHILL.r * 0.85));
      const db = Math.hypot(u - BOWL.c[0], v - BOWL.c[1]);
      if (db < BOWL.r1) h -= BOWL.depth * sm((BOWL.r1 - db) / (BOWL.r1 - BOWL.r0));
      // level round the Sky Well, and down to street level at the rim
      h *= sm((Math.hypot(u - WELL.c[0], v - WELL.c[1]) - WELL.ro - 10) / 60);
      h *= 1 - sm((r - 1250) / 170);
      return h;
    };
    C.H = H;
    // The outer ring road (Steven: "a bigger outer ring road would be good
    // too"): 20 m wide, four lanes, ~1.1 km out, wavy, swinging out round
    // the Sky Well; it rides the land, so it climbs and dips through every
    // district.
    const rO = (th) => {
      const d = Math.atan2(Math.sin(th - 122 * DEG), Math.cos(th - 122 * DEG));
      return 1080 + 35 * Math.sin(2 * th + 1) + 15 * Math.sin(5 * th + 2) + 190 * Math.exp(-((d / 0.26) ** 2));
    };
    C.rO = rO;
    // Places kept clear of blocks: the plaza, the rim (a road, then a
    // promenade against the glass), the avenue, the ring boulevard, the
    // canal and its quays, and the landmarks' sites.
    const CANAL = [pol(112, PLAZA), pol(106, 360), pol(118, 520), pol(113, 650)];
    {
      const [px, py] = CANAL[CANAL.length - 1], dx = px - WELL.c[0], dy = py - WELL.c[1], l = Math.hypot(dx, dy);
      CANAL.push([WELL.c[0] + (dx / l) * (WELL.ro + 14), WELL.c[1] + (dy / l) * (WELL.ro + 14)]);
    }
    const CANAL_W = 7; // half the water's width
    C.canalW = CANAL_W;
    const segDist = (u, v, pts) => {
      let best = Infinity;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const dx = bx - ax, dy = by - ay;
        const k = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
        best = Math.min(best, Math.hypot(u - ax - dx * k, v - ay - dy * k));
      }
      return best;
    };
    C.canalD = (u, v) => segDist(u, v, CANAL);
    const MUSEUM = { c: pol(322, 1280) };
    const GTOWER = { c: pol(163, 1200) };
    const PADS = [pol(274, 1200), pol(287, 1215), pol(300, 1195)];
    // (for drawings of the plan: city_plan.py)
    C.layout = { rD, rO, CANAL, PLAZA, AV, HILL, OLDHILL, BOWL, WELL, MUSEUM, GTOWER, PADS, RIMK, LEVEL };
    const SITES = [
      { c: WELL.c, r: WELL.ro + 48 }, { c: HILL.c, r: 75 }, { c: BOWL.c, r: 150 }, { c: MUSEUM.c, r: 90 }, { c: GTOWER.c, r: 32 },
      ...PADS.map((c) => ({ c, r: 60 })),
    ];
    const reserved = (u, v) => {
      const r = Math.hypot(u, v), th = Math.atan2(v, u);
      if (r < PLAZA + 18 || r > C.R - 85) return true;
      if (u > 0 && Math.abs(v) < AV + 4) return true;
      if (Math.abs(r - rD(th)) < 17) return true;
      if (Math.abs(r - rO(th)) < 18) return true;
      if (segDist(u, v, CANAL) < 24) return true;
      for (const s of SITES) if (Math.hypot(u - s.c[0], v - s.c[1]) < s.r) return true;
      return false;
    };
    // Blocks on each district's own grid. A block is kept if its middle
    // is in its district, it's clear of the reserved places (checked
    // every ~16 m over it) and its streets don't run into another
    // district's blocks; one that doesn't fit is split in four (twice at
    // most), so the seams between districts fill with smaller blocks and
    // odd-angled lanes instead of bare ground. (Steven, 2026-12-03, on
    // the bare slopes: "fill out more buildings around the place".)
    const e1 = (a) => [Math.cos(a), Math.sin(a)];
    const e2 = (a) => [-Math.sin(a), Math.cos(a)];
    const blocks = [], lots = [];
    C.solid = []; // footprints you bump into: { c: [[u, v] x n], b, t }
    // Each placed block with its half of the street round it, in a 60 m
    // grid, to keep other districts' blocks off it.
    const CELL = 60, cellMap = new Map();
    const cellKey = (i, j) => i * 4096 + j;
    const rectOverlap = (A, B) => {
      const du = B.u - A.u, dv = B.v - A.v;
      const ext = (R2, x, y) => { const p1 = e1(R2.a), p2 = e2(R2.a); return R2.hx * Math.abs(p1[0] * x + p1[1] * y) + R2.hy * Math.abs(p2[0] * x + p2[1] * y); };
      for (const [x, y] of [e1(A.a), e2(A.a), e1(B.a), e2(B.a)]) if (Math.abs(du * x + dv * y) >= ext(A, x, y) + ext(B, x, y) - 0.5) return false;
      return true;
    };
    const eachNear = (u, v, rad, fn) => {
      for (let i = Math.floor((u - rad) / CELL); i <= Math.floor((u + rad) / CELL); i++)
        for (let j = Math.floor((v - rad) / CELL); j <= Math.floor((v + rad) / CELL); j++) {
          const L2 = cellMap.get(cellKey(i, j));
          if (L2) for (const o of L2) if (fn(o)) return true;
        }
      return false;
    };
    const addCell = (o) => {
      const rad = Math.hypot(o.hx, o.hy);
      for (let i = Math.floor((o.u - rad) / CELL); i <= Math.floor((o.u + rad) / CELL); i++)
        for (let j = Math.floor((o.v - rad) / CELL); j <= Math.floor((o.v + rad) / CELL); j++) {
          const k = cellKey(i, j);
          if (!cellMap.has(k)) cellMap.set(k, []);
          cellMap.get(k).push(o);
        }
    };
    // is (u, v) on a block or its street (m: extra margin)?
    const onBlocks = (u, v, m = 0) => eachNear(u, v, 0, (o) => {
      const du = u - o.u, dv = v - o.v, p1 = e1(o.a), p2 = e2(o.a);
      return Math.abs(du * p1[0] + dv * p1[1]) < o.hx + m && Math.abs(du * p2[0] + dv * p2[1]) < o.hy + m;
    });
    C.onBlocks = onBlocks;
    {
      const r = rng(902);
      const tryCell = (dd, a, x0, x1, y0, y1, depth) => {
        const [ca, sa] = e1(a);
        const inset = dd.st / 2 + 3;
        const hx = (x1 - x0) / 2 - inset, hy = (y1 - y0) / 2 - inset;
        if (hx < 8 || hy < 8) return;
        const gx = (x0 + x1) / 2, gy = (y0 + y1) / 2;
        const cu = gx * ca - gy * sa, cv = gx * sa + gy * ca;
        if (Math.hypot(cu, cv) - Math.hypot(hx, hy) > C.R - 85) return;
        const ba = a + (dd.jit && depth === 0 ? (r() - 0.5) * 2 * dd.jit * DEG : 0);
        const [f1, f2] = [e1(ba), e2(ba)];
        const at = (x, y) => [cu + f1[0] * x + f2[0] * y, cv + f1[1] * x + f2[1] * y];
        let inD = 0;
        for (const sx of [-1, 0, 1]) for (const sy of [-1, 0, 1]) if (district(...at(hx * sx, hy * sy)) === dd.id) inD++;
        if (!inD) return;
        const cell = { u: cu, v: cv, a: ba, hx: hx + inset - 1, hy: hy + inset - 1, dd };
        let ok = district(cu, cv) === dd.id && inD >= 5;
        if (ok) {
          const nx = Math.ceil(hx / 8), ny = Math.ceil(hy / 8);
          for (let i = 0; i <= nx && ok; i++) for (let j = 0; j <= ny && ok; j++) {
            const [pu, pv] = at(-hx + (2 * hx * i) / nx, -hy + (2 * hy * j) / ny);
            const dp = district(pu, pv);
            if (Math.hypot(pu, pv) > C.R - 85 || reserved(pu, pv) || dp === "plaza" || (dp === "down") !== (dd.id === "down")) ok = false;
          }
        }
        if (ok && eachNear(cu, cv, Math.hypot(cell.hx, cell.hy), (o) => o.dd !== dd && rectOverlap(cell, o))) ok = false;
        if (!ok) {
          if (depth >= 2) return;
          const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
          const xs = (x1 - x0) / 4 - inset >= 8 ? [x0, mx, x1] : [x0, x1];
          const ys = (y1 - y0) / 4 - inset >= 8 ? [y0, my, y1] : [y0, y1];
          if (xs.length + ys.length === 4) return;
          for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) tryCell(dd, a, xs[i], xs[i + 1], ys[j], ys[j + 1], depth + 1);
          return;
        }
        addCell(cell);
        const blk = { dd, u: cu, v: cv, a: ba, hx, hy, park: r() < dd.park * (depth ? 1.6 : 1) };
        blocks.push(blk);
        if (blk.park) return;
        // Lots: 1..su x 1..sv per block (no narrower than ~14 m), sometimes with a gap between.
        const nu = Math.max(1, Math.min(1 + Math.floor(r() * dd.su), Math.floor(hx / 7))), nv = Math.max(1, Math.min(1 + Math.floor(r() * dd.sv), Math.floor(hy / 7)));
          for (let p = 0; p < nu; p++) for (let q2 = 0; q2 < nv; q2++) {
            const gap = r() < 0.5 ? 0 : 2 + r() * 4;
            const lx0 = -hx + (2 * hx * p) / nu + (p ? gap / 2 : 0), lx1 = -hx + (2 * hx * (p + 1)) / nu - (p < nu - 1 ? gap / 2 : 0);
            const ly0 = -hy + (2 * hy * q2) / nv + (q2 ? gap / 2 : 0), ly1 = -hy + (2 * hy * (q2 + 1)) / nv - (q2 < nv - 1 ? gap / 2 : 0);
            const lx = (lx0 + lx1) / 2, ly = (ly0 + ly1) / 2;
            const lu = cu + f1[0] * lx + f2[0] * ly, lv = cv + f1[1] * lx + f2[1] * ly;
            const lhx = (lx1 - lx0) / 2, lhy = (ly1 - ly0) / 2;
            let h;
            if (dd.id === "down") {
              const d = Math.hypot(lu, lv);
              h = 3.6 * Math.round(4 + r() * 8);
              h += 3.6 * Math.round(Math.pow(Math.max(0, 1 - d / 720), 1.2) * (30 + 110 * Math.pow(r(), 1.3)));
            } else h = 3.6 * Math.round(dd.fl[0] + r() * (dd.fl[1] - dd.fl[0]));
            const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [lu + f1[0] * lhx * sx + f2[0] * lhy * sy, lv + f1[1] * lhx * sx + f2[1] * lhy * sy]);
            const b = Math.min(...c.map(([pu, pv]) => H(pu, pv))) - 1.5;
            const t = H(lu, lv) + h;
            const lot = { dd, u: lu, v: lv, a: ba, hx: lhx, hy: lhy, h, b, t, c, tone: dd.tones[Math.floor(r() * dd.tones.length)] };
            lots.push(lot);
            C.solid.push(lot.solid = { c, b, t });
          }
      };
      for (const dd of [DOWN, ...DIST]) {
        if (!dd.bu) continue;
        const a = dd.ang * DEG;
        const ou = r() * dd.bu, ov = r() * dd.bv;
        const n = Math.ceil(C.R / Math.min(dd.bu, dd.bv)) + 2;
        for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
          const x0 = i * dd.bu + ou, y0 = j * dd.bv + ov;
          const [ca, sa] = e1(a), gx = x0 + dd.bu / 2, gy = y0 + dd.bv / 2;
          if (Math.hypot(gx * ca - gy * sa, gx * sa + gy * ca) > C.R) continue;
          tryCell(dd, a, x0, x0 + dd.bu, y0, y0 + dd.bv, 0);
        }
      }
    }
    C.lots = lots;
    C.blocks = blocks;
    // Placeholder buildings: one box per lot (downtown's tall ones as a
    // podium and a slimmer tower), the odd sky bridge downtown, stacks
    // in the Engine Works. Windows and floors are drawn by the shader.
    // (Then, 2026-12-03, Steven: "it just looks absolutely terrible ...
    // focus some time on buildings and the looks now".) Each lot is now
    // one of a few shapes: a podium and a tower stepping in as it rises
    // with a crown on top (downtown), a block with its top floors set
    // back, two wings of different heights, or a plain block; homes in
    // the Old Quarter and the Gate Quarter mostly get pitched tile roofs,
    // the sheds of the Works and the Harbour shallow metal ones, the
    // Garden Terraces roof gardens (style 5). gy is where the street is,
    // so shops sit at street level and setbacks keep the floor lines.
    const boxes = []; // { u, v, a, sx, sz, y0, y1, tone, style, top, gy, roof }
    const styleOf = (id, tall) => (id === "down" ? (tall ? 4 : 0) : id === "old" ? 2 : id === "works" || id === "harb" ? 3 : id === "terr" ? 5 : 1);
    const ROOFS = { old: [0.7, 0.34, [0x9c4a30, 0x8a3f2a, 0xa85a3a, 0x6e3b2c, 0x7a5040, 0xb0603c]], gate: [0.55, 0.3, [0x4a4f57, 0x3d4249, 0x5a5550, 0x6a4a3a, 0x8a4a34]], canal: [0.15, 0.28, [0x3d4249, 0x4a4f57, 0x5b6a6e]], works: [0.45, 0.1, [0x6a7078, 0x5a6168, 0x7d6a55, 0x4f6a6a]], harb: [0.6, 0.1, [0x6a7078, 0x8a4a3a, 0x4f6a6a, 0x7d8a90]] };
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
          // podium, then a tower stepping in once or twice, then a crown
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
          // top floors set back
          const sb = 3.6 * (1 + Math.floor(r() * (l.h > 40 ? 4 : 2)));
          const inset = 2 + r() * 3;
          B(0, 0, sx, sz, l.b, l.t - sb, st0);
          B(0, 0, sx - inset * 2, sz - inset * 2, l.t - sb, l.t, st0, l);
        } else if (Math.max(l.hx, l.hy) > 14 && r() < 0.5) {
          // two wings of different heights along the long side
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
          const [f1, f2] = [e1(l.a), e2(l.a)];
          const ox = l.hx * 0.6 * (r() < 0.5 ? -1 : 1), oy = l.hy * 0.6 * (r() < 0.5 ? -1 : 1);
          stacks.push({ u: l.u + f1[0] * ox + f2[0] * oy, v: l.v + f1[1] * ox + f2[1] * oy, rad: 3 + r() * 4, y0: l.b, y1: l.t + 25 + r() * 55 });
        }
      }
      // Sky bridges between tall downtown towers across a street.
      const tall = lots.filter((l) => l.dd.id === "down" && l.h > 150);
      let nb = 0;
      for (let i = 0; i < tall.length && nb < 18; i++) for (let j = i + 1; j < tall.length && nb < 18; j++) {
        const A = tall[i], B = tall[j];
        const du = B.u - A.u, dv = B.v - A.v, d = Math.hypot(du, dv);
        if (d < 95 || d > 135 || (Math.abs(du) > 8 && Math.abs(dv) > 8)) continue;
        if (r() < 0.5) continue;
        const y = Math.min(A.t, B.t) * (0.45 + r() * 0.3);
        boxes.push({ u: (A.u + B.u) / 2, v: (A.v + B.v) / 2, a: Math.atan2(dv, du), sx: d * 0.75, sz: 9, y0: y, y1: y + 7.2, tone: 0x8fa3b0, style: 4 });
        nb++;
      }
      // The Sky Well's edge (2026-12-04, Steven: "do 3 and 4"; the idea
      // from earlier: carry the homes in the shaft's wall up to street
      // level): a ring of small buildings round the lip, two to four
      // floors, shops and cafés at street level, gaps where the canal
      // comes in and for four paths through. (C.wellRing: the café
      // terraces and lift houses are placed against it further down.)
      {
        const R0 = WELL.ro + 21, DEPTH = 11, N = 44;
        const [ex, ey] = [CANAL[CANAL.length - 2][0] - WELL.c[0], CANAL[CANAL.length - 2][1] - WELL.c[1]];
        const canalA = Math.atan2(ey, ex);
        const angGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
        C.wellRing = { R0, DEPTH, canalA, gaps: [] };
        const tones = [0xe7dcc6, 0xd9c7a8, 0xc9b49a, 0xe9e2d4, 0xb99a7c, 0xd3c3ad];
        for (let i = 0; i < N; i++) {
          const a = ((i + 0.5) / N) * Math.PI * 2;
          if (angGap(a, canalA) < 0.16) continue; // the canal's way in
          if ([0.785, 2.356, 3.927, 5.498].some((g) => angGap(a, canalA + g) < 0.06)) continue; // four paths through
          const rm = R0 + DEPTH / 2, u = WELL.c[0] + Math.cos(a) * rm, v = WELL.c[1] + Math.sin(a) * rm;
          const sx = ((Math.PI * 2 * R0) / N) * (0.86 + r() * 0.1), floors = 2 + Math.floor(r() * 3);
          const g0 = H(u, v), h = 3.4 * floors;
          const lot = { dd: { id: "canal" }, h, t: g0 + h, b: g0 - 1.5, u, v, a: a + Math.PI / 2, hx: sx / 2, hy: DEPTH / 2 };
          const box = { u, v, a: a + Math.PI / 2, sx, sz: DEPTH, y0: g0 - 1.5, y1: g0 + h, tone: tones[Math.floor(r() * tones.length)], style: r() < 0.5 ? 2 : 1, top: lot, gy: g0 };
          if (r() < 0.55) box.roof = ROOFS.old;
          boxes.push(box);
          const [f1, f2] = [e1(box.a), e2(box.a)];
          C.solid.push({ c: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx2, sy2]) => [u + f1[0] * sx / 2 * sx2 + f2[0] * DEPTH / 2 * sy2, v + f1[1] * sx / 2 * sx2 + f2[1] * DEPTH / 2 * sy2]), b: g0 - 1.5, t: g0 + h });
        }
      }
    }
    const rotFor = (a) => { const [eu, ev] = e1(a); const dx = D.x * eu + P.x * ev, dz = D.y * eu + P.y * ev; return Math.atan2(-dz, dx); };
    // Surface textures: CC0 photo sets from ambientCG, 512 px colour and
    // normal maps in tex/ (Steven OK'd the download, 2026-12-03). Raw (no
    // colour space): the shaders use their light and dark and their relief.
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
    {
      const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
      const mat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.1 }), "cityBlds", kU);
      const prev = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        Object.assign(sh.uniforms, { tBrC: { value: TX.brick_col }, tBrN: { value: TX.brick_nrm }, tPlC: { value: TX.plaster_col }, tPlN: { value: TX.plaster_nrm }, tCoC: { value: TX.concrete_col }, tCoN: { value: TX.concrete_nrm } });
        Object.assign(sh.uniforms, cityU);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec2 vSeed;\nattribute float aStyle;\nattribute float aGround;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          vCP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          vFoot = instanceMatrix[3].y;
          vCN = normalize(mat3(instanceMatrix) * objectNormal);
          vSeed = instanceMatrix[3].xz;
          vStyle = aStyle;
          // street level (aGround is that + 10000; 0, i.e. not given, means the box's own foot)
          vBase = aGround > 1.0 ? aGround - 10000.0 : instanceMatrix[3].y;
          vTop = instanceMatrix[3].y + length(instanceMatrix[1].xyz);`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
          varying vec3 vCP;
          varying vec3 vCN;
          varying vec2 vSeed;
          varying float vStyle;
          varying float vTop;
          varying float vBase;
          varying float vFoot;
          uniform float uNight;
          uniform sampler2D tBrC, tBrN, tPlC, tPlN, tCoC, tCoN;
          float cHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          float cNoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(cHash(vec3(i, 7.0)), cHash(vec3(i + vec2(1.0, 0.0), 7.0)), f.x), mix(cHash(vec3(i + vec2(0.0, 1.0), 7.0)), cHash(vec3(i + vec2(1.0), 7.0)), f.x), f.y);
          }`)
          .replace("#include <color_fragment>", `#include <color_fragment>
          // Facades by style: 0 offices, 1 homes, 2 old brick, 3 sheds,
          // 4 glass towers. Shops along the street, a cornice at the top.
          // 5: Garden Terraces homes (as 1, with roof gardens and planters).
          // Each building also picks its own bay width and window size,
          // some homes have ribbon windows and some offices are all glass.
          float cRoof = step(0.5, vCN.y);
          float st = floor(vStyle + 0.5);
          float h1 = cHash(vec3(vSeed, 1.0)), h2 = cHash(vec3(vSeed, 2.0)), h3 = cHash(vec3(vSeed, 5.0));
          float green = step(4.5, st);
          if (green > 0.5) st = 1.0;
          if (st < 0.5 && h2 < 0.3) st = 4.0;
          vec2 cT = vec2(-vCN.z, vCN.x) / max(length(vCN.xz), 1e-3);
          float along = dot(vCP.xz, cT);
          // Surface textures (CC0, ambientCG; tex/): brick on the Old
          // Quarter, render on homes, concrete on offices and sheds; glass
          // towers none. Light and dark from the photo, relief from its
          // normal map (applied after normal_fragment_maps).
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
          if (cRoof > 0.5) {
            float n = cHash(vec3(floor(vCP.xz * 1.5), 3.0));
            col = mix(vec3(0.17, 0.17, 0.18), vec3(0.47, 0.45, 0.42), h2) * (0.9 + n * 0.15) * mix(vec3(1.0), wallC * 1.6, 0.25);
            if (green > 0.5 && h3 > 0.15) {
              float path = max(step(0.88, fract(vCP.x / 7.0)), step(0.88, fract(vCP.z / 7.0)));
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
            float aa = clamp(max(fwidth(fl), fwidth(bay)) * 1.2 - 0.2, 0.0, 1.0);
            // windows above the shops, and below the street too (the floors
            // a hillside building has on its downhill side), down to a plinth
            float upper = max(step(4.4, gy), step(gy, -0.4) * step(2.6, vCP.y - vFoot));
            float win = step(WB.x, fx) * step(fx, WB.y) * step(WB.z, fy) * step(fy, WB.w);
            float w = mix(win, WA, aa) * upper;
            float sl = mix(1.0 - step(0.07, fy), 0.07, aa) * upper;
            if (st > 1.5 && st < 2.5) col *= mix(0.9 + 0.1 * step(0.5, fract(vCP.y * 4.0)), 0.95, clamp(fwidth(vCP.y * 4.0) - 0.3, 0.0, 1.0));
            if (st > 2.5 && st < 3.5) col *= mix(0.86 + 0.14 * step(0.5, fract(along / 0.6)), 0.93, clamp(fwidth(along / 0.6) - 0.3, 0.0, 1.0));
            // Up close (graphics pass, 2026-12-03): the wall's own surface,
            // render with soft patches, weather streaks running down, brick
            // bond on the Old Quarter's houses; fading out with distance.
            float nK = 1.0 - clamp(fwidth(along) * 4.0, 0.0, 1.0);
            vec2 wp = vec2(mod(along, 512.0), gy);
            if (nK > 0.0 && st < 3.5) {
              float vn = cNoise(wp * 1.3) * 0.45 + cNoise(wp * 0.35 + h1 * 9.0) * 0.55;
              col *= 1.0 + (vn - 0.5) * 0.16 * nK;
              float streak = cNoise(vec2(wp.x * 2.2, wp.y * 0.08 + h2 * 20.0));
              col *= 1.0 - 0.12 * smoothstep(0.5, 0.95, streak) * nK * (st > 0.5 ? 1.0 : 0.5);
            }
            // the photo texture's light and dark, on the district's colour
            col *= mix(1.0, cTexL * cTexL, cSet < 1.5 ? 0.95 : 0.55);
            vec3 glassC = (st < 0.5 || st > 3.5) ? vec3(0.1, 0.14, 0.18) : vec3(0.05, 0.06, 0.07);
            // Windows up close: the sky's gleam in the top of the pane by day,
            // curtains drawn in some, a frame (and a middle bar and transom on
            // homes), a stone sill, and the reveal's shadow inside the opening.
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
              float bal = step(0.55, cHash(vec3(floor(bay), floor(fl * 0.5), 9.0))) * step(0.02, fy) * step(fy, 0.3) * upper * (1.0 - aa);
              col = mix(col, mix(wallC * 0.45, vec3(0.2, 0.33, 0.13), green), bal * 0.85);
            }
            float corn = step(topD, 0.9) * step(st, 3.5);
            col = mix(col, st > 1.5 && st < 2.5 ? wallC * 1.15 + 0.06 : wallC * 0.55, corn);
            float ground = 1.0 - upper;
            if (st > 2.5 && st < 3.5) {
              float dr = ground * step(0.3, fract(along / 24.0)) * step(fract(along / 24.0), 0.7) * step(gy, 4.0) * step(-0.5, gy);
              col = mix(col, vec3(0.15, 0.16, 0.17), dr);
            } else {
              float bayS = fract(along / 6.0);
              float sp = ground * step(0.4, gy) * step(gy, 3.6) * step(0.06, bayS) * step(bayS, 0.94);
              float aw = ground * step(3.75, gy) * step(gy, 4.35);
              vec3 awC = mix(mix(vec3(0.55, 0.16, 0.12), vec3(0.12, 0.32, 0.22), step(0.4, h1)), vec3(0.75, 0.6, 0.3), step(0.75, h1));
              col = mix(col, vec3(0.035, 0.04, 0.045), sp);
              col = mix(col, awC, aw);
              cEm += vec3(1.0, 0.8, 0.55) * sp * (0.04 + uNight * 0.12) * (0.55 + 0.45 * step(1.1, gy)) * step(0.07, fract(along / 1.5)) * step(0.25, cHash(vec3(floor(along / 6.0), vSeed)));
              w = max(w, sp * 0.35);
            }
            float lit = step(cHash(vec3(floor(bay), floor(fl), vSeed.x + vSeed.y * 3.1)), ((st < 0.5 || st > 3.5) ? 0.16 : 0.24) + 0.32 * uNight);
            // (graphics pass: offices mostly warm white with the odd cool floor,
            // and brighter after dark, so lit windows read as lit, not grey)
            float wh = cHash(vec3(floor(bay), floor(fl), 4.0));
            vec3 glow = (st < 0.5 || st > 3.5) ? mix(vec3(1.0, 0.9, 0.74), vec3(0.78, 0.88, 1.0), step(0.8, cHash(vec3(floor(fl), vSeed)))) : mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.8, 0.52), wh); // homes: warm lamplight
            float inside = mix(1.0, (0.65 + 0.6 * clamp(wy / max(wH, 0.1), 0.0, 1.0)) * (1.0 - 0.5 * curt), wK); // a ceiling light: brighter up top; curtains dimmer
            cEm += glow * upper * (win * inside * (1.0 - wFrame) * (1.0 - aa) * lit * (0.02 + uNight * (0.16 + 0.14 * wh)) + aa * WA * (0.01 + 0.06 * uNight));
            cGlass = w * (1.0 - wFrame);
            // below the street (the downhill side on a slope): a stone plinth;
            // darker where the wall meets the ground, a touch lighter up high
            float plinth = (1.0 - step(-0.3, gy)) * (1.0 - upper);
            col = mix(col, wallC * 0.5 + vec3(0.03), plinth);
            cGlass *= 1.0 - plinth;
            col *= 0.72 + 0.28 * smoothstep(-2.0, 7.0, gy) * mix(1.0, 0.85, plinth);
            col *= 1.0 + 0.08 * smoothstep(20.0, 120.0, gy);
            // after dark, street lamps wash the lower walls warm, in pools
            // along the street (graphics pass: walls were pitch black)
            float pool = 0.55 + 0.45 * cos(6.2832 * (wp.x / 30.0 + h1));
            cEm += col * (1.0 - cGlass) * vec3(1.0, 0.78, 0.52) * uNight * 0.9 * (1.0 - smoothstep(0.0, 11.0, gy)) * step(-2.0, gy) * pool;
          }
          diffuseColor.rgb = col;`)
          .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nfloat cTw = step(3.5, st) * (1.0 - cRoof);\nroughnessFactor = mix(roughnessFactor, mix(0.3, 0.1, cTw), cGlass * (1.0 - uNight));")
          .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, mix(0.25, 0.75, cTw), cGlass * (1.0 - uNight));")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEm;")
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          if (cRoof < 0.5 && cSet > 0.5) {
            // the wall's relief, in a frame of (along the wall, up, out);
            // (the photo's u runs along cT, v up the wall); none on the glass
            float nS = cSet < 1.5 ? 1.0 : 0.6;
            vec3 nw = normalize(vec3(cT.x, 0.0, cT.y) * cTexN.x * nS + vec3(0.0, 1.0, 0.0) * cTexN.y * nS + normalize(vCN) * cTexN.z);
            normal = normalize(mix(normal, normalize((viewMatrix * vec4(nw, 0.0)).xyz), 1.0 - cGlass));
          }`);
      };
      mat.customProgramCacheKey = () => "cityBlds10";
      C.bldMat = mat;
      geo.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => o.style ?? 1)), 1));
      geo.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => (o.gy != null ? o.gy - 1.5 + 10000 : 0))), 1));
      const mesh = new THREE.InstancedMesh(geo, mat, boxes.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
      const col = new THREE.Color();
      const rc = rng(911), shade = new Map();
      boxes.forEach((o, k) => {
        const [x, z] = toXZ(o.u, o.v);
        q.setFromAxisAngle(Y1, rotFor(o.a));
        m4.compose(pos.set(x, o.y0, z), q, sc.set(o.sx, o.y1 - o.y0, o.sz));
        mesh.setMatrixAt(k, m4);
        // each building's colour a little off its district's (the same for all its parts)
        const key = o.top || o;
        if (!shade.has(key)) shade.set(key, [(rc() - 0.5) * 0.03, (rc() - 0.5) * 0.12, (rc() - 0.5) * 0.12]);
        const [dh, ds, dl] = shade.get(key);
        mesh.setColorAt(k, col.setHex(o.tone).offsetHSL(dh, ds, dl));
      });
      add(mesh, 0);
      // Pitched roofs: hipped, the ridge along the long side, tiles drawn
      // as courses by height.
      const roofed = boxes.filter((o) => o.roof);
      if (roofed.length) {
        const rg = new THREE.BufferGeometry();
        const hp = 0.28; // where the hips end along the ridge
        const Vt = [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5], [-0.5 + hp, 1, 0], [0.5 - hp, 1, 0]];
        const T = [[0, 4, 5], [0, 5, 1], [1, 5, 2], [2, 5, 4], [2, 4, 3], [3, 4, 0]];
        const pa = [];
        const v3a = new THREE.Vector3(), v3b = new THREE.Vector3(), v3c = new THREE.Vector3();
        for (const t of T) {
          // wind each face so it looks outward (away from the roof's middle)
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
      // Hide or show a lot's boxes (and their roofs): the Old Quarter's kit
      // houses (33k-kithouses.js) take their place when you're near.
      {
        const byLot = new Map(), keep = new Map(), Z = new THREE.Matrix4().makeScale(0, 0, 0), tmp = new THREE.Matrix4();
        const note = (im, list) => list.forEach((o, k) => { if (!o.lot) return; if (!byLot.has(o.lot)) byLot.set(o.lot, []); byLot.get(o.lot).push([im, k]); });
        note(mesh, boxes);
        if (C.roofsMesh) note(C.roofsMesh, C.roofed);
        C.setLotBoxes = (lot, visible) => {
          for (const [im, k] of byLot.get(lot) || []) {
            const key = im.id + ":" + k;
            if (!visible) { if (!keep.has(key)) { im.getMatrixAt(k, tmp); keep.set(key, tmp.clone()); } im.setMatrixAt(k, Z); }
            else if (keep.has(key)) { im.setMatrixAt(k, keep.get(key)); keep.delete(key); }
            im.instanceMatrix.needsUpdate = true;
          }
        };
      }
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
    // ---------- Landmarks (rough shapes, just the idea) ----------
    // A material that's see-through even in the far layer (which sets
    // its own alpha for the haze).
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
    // The Seven Spires, round the plaza. (Look-and-feel pass 6,
    // 2026-12-04: they were plain black needles.) Dark metal, with bands of
    // windows up their lower two-thirds that light up after dark, glowing
    // rings up the shaft, a lit lantern under the tip and red aircraft
    // lights blinking on top (C.beaconM); glass sky-bridges join the six
    // round the edge to the tall one in the middle.
    {
      const r = rng(906);
      const tipM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), "cityTip", kU);
      const spireM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.28, metalness: 0.9 }), "citySpire", kU);
      {
        const prev = spireM.onBeforeCompile;
        spireM.onBeforeCompile = (sh, rr) => {
          prev(sh, rr);
          sh.uniforms.uNight = cityU.uNight;
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSp;\nattribute float aH;\nvarying float vH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSp = position;\nvH = aH;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSp;\nvarying float vH;\nuniform float uNight;\nfloat spH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
            {
              float fl = vSp.y / 4.2, ang = atan(vSp.x, vSp.z) / 6.2832 * 18.0;
              float low = 1.0 - smoothstep(vH * 0.6, vH * 0.66, vSp.y);
              float win = step(0.22, fract(fl)) * step(fract(fl), 0.82) * step(0.12, fract(ang)) * step(fract(ang), 0.88) * low;
              float k = clamp(fwidth(fl) * 2.0, 0.0, 1.0);
              win = mix(win, 0.5 * low, k);
              float lit = step(spH(vec3(floor(fl), floor(ang), vH)), 0.45);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.12, 0.16), win * 0.6);
              totalEmissiveRadiance += vec3(1.0, 0.86, 0.66) * win * mix(1.0, 0.45, k) * lit * (0.02 + uNight * 0.55);
              // a lit line up each of the six edges
              float edge = 1.0 - smoothstep(0.0, 0.06, abs(fract(atan(vSp.x, vSp.z) / 6.2832 * 6.0 + 0.5) - 0.5));
              totalEmissiveRadiance += vec3(0.75, 0.85, 1.0) * edge * (0.02 + uNight * 0.5);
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
        // glowing rings up the shaft, closer near the top
        for (const f of [0.68, 0.78, 0.86, 0.92]) {
          const y = h * f;
          const ringM = add(new THREE.Mesh(new THREE.TorusGeometry(radAt(y) + 0.6, 0.35, 6, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6), glowM), 0);
          ringM.position.set(sx, y, sz);
        }
        // the lantern under the tip, and the tip
        const lantern = add(new THREE.Mesh(new THREE.CylinderGeometry(radAt(h * 0.95) + 0.8, radAt(h * 0.94) + 0.8, h * 0.02, 6, 1, true), tipM), 0);
        lantern.position.set(sx, h * 0.95, sz);
        const tip = add(new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? 4 : 3, 8, 6), redM), 0);
        tip.position.set(sx, h + 2, sz);
        // (spires stand in local x, z; convert to (u, v) for the wall)
        ring(sx * D.x + sz * D.y, sx * P.x + sz * P.y, rb, -2, h, 6);
        // a glass sky-bridge to the middle one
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
      landmarks.push({ name: "Seven Spires", u: 0, v: 0 });
    }
    // The Sky Well: see WELL above. Everything here is in the root's own
    // coordinates (geometry translated into place), so the shaders can
    // use the position directly.
    const [wx, wz] = toXZ(...WELL.c);
    C.well = { x: wx, z: wz, r: WELL.r, ro: WELL.ro, c: WELL.c };
    C.lines = C.lines ?? []; // open walls: [u0, v0, u1, v1, yLo, yHi] (heights from the city floor)
    // The hull's underside, as a height at a given distance from the
    // city's centre (things in the shaft stop there).
    const coneY = (rho) => -6 * S - ((C.R - rho) / (C.R * 0.68)) * 130 * S;
    const coneGLSL = `float coneY(float rho) { return ${(-6 * S).toFixed(2)} - ((${C.R.toFixed(1)} - rho) / ${(C.R * 0.68).toFixed(1)}) * ${(130 * S).toFixed(2)}; }`;
    // Cut a material off below the hull (for the shaft and what's in it).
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
    // Homes on a curved wall, seen from inside the circle: little houses
    // side by side and stacked, each its own colour, with windows (most
    // lit at night: people live here), doors on the bottom floor of the
    // terraces, balcony slabs.
    const homeWall = (key, { floor = 3.4, bay = 2.8, y0 = 0, doors = false, clip = false } = {}) => {
      const m = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.05, side: THREE.BackSide }), key, kU);
      const p = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => {
        p(sh, rr);
        Object.assign(sh.uniforms, cityU);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHW = transformed;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
          varying vec3 vHW;
          uniform float uNight;
          ${coneGLSL}
          float hH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
          .replace("#include <clipping_planes_fragment>", `${clip ? "if (vHW.y < coneY(length(vHW.xz))) discard;" : ""}\n#include <clipping_planes_fragment>`)
          .replace("#include <color_fragment>", `#include <color_fragment>
          vec2 hd = vHW.xz - vec2(${wx.toFixed(2)}, ${wz.toFixed(2)});
          float along = atan(hd.y, hd.x) * length(hd);
          float fl = (vHW.y - (${y0.toFixed(2)})) / ${floor.toFixed(2)}, bay = along / ${bay.toFixed(2)};
          float fy = fract(fl), fx = fract(bay);
          // a house is 2-4 bays wide and 2-3 floors tall, by hash
          float hw = 2.0 + floor(hH(vec3(floor(bay / 3.0), floor(fl / 3.0), 1.0)) * 3.0);
          float hid = floor(bay / hw);
          float tone = hH(vec3(hid, floor(fl / 3.0), 2.0));
          vec3 wallC = mix(mix(vec3(0.86, 0.80, 0.70), vec3(0.72, 0.52, 0.40), step(0.55, tone)), vec3(0.62, 0.68, 0.72), step(0.82, tone));
          float seam = 1.0 - step(0.04, fract(bay / hw)) ;
          float win = step(0.22, fx) * step(fx, 0.78) * step(0.28, fy) * step(fy, 0.82);
          ${doors ? "float door = step(fl, 1.0) * step(0.35, fx) * step(fx, 0.65) * step(fy, 0.78) * step(0.5, hH(vec3(floor(bay), 3.0, 3.0))); win = max(win * (1.0 - step(fl, 1.0)), 0.0);" : "float door = 0.0;"}
          float slab = 1.0 - step(0.07, fy);
          float aa = clamp(max(fwidth(fl), fwidth(bay)) * 1.2 - 0.2, 0.0, 1.0);
          win = mix(win, 0.4, aa); slab = mix(slab, 0.07, aa); door *= 1.0 - aa;
          diffuseColor.rgb = wallC;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.07, 0.08), win);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.18, 0.12, 0.08), door);
          diffuseColor.rgb = mix(diffuseColor.rgb, wallC * 0.5, max(slab, seam * (1.0 - aa)));
          float lit = step(hH(vec3(floor(bay), floor(fl), 5.0)), 0.3 + 0.5 * uNight);
          vec3 glow = mix(vec3(1.0, 0.74, 0.45), vec3(1.0, 0.86, 0.62), hH(vec3(floor(bay), floor(fl), 6.0)));
          vec3 hEm = glow * (win * lit * (0.05 + uNight * 0.6) + door * uNight * 0.25);`)
          .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.15, win);")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += hEm;");
      };
      m.customProgramCacheKey = () => key;
      return m;
    };
    const wellPt = (rad, a) => toXZ(WELL.c[0] + Math.cos(a) * rad, WELL.c[1] + Math.sin(a) * rad);
    const wellLine = (r0, a0, r1, a1, lo, hi) => C.lines.push([WELL.c[0] + Math.cos(a0) * r0, WELL.c[1] + Math.sin(a0) * r0, WELL.c[0] + Math.cos(a1) * r1, WELL.c[1] + Math.sin(a1) * r1, lo, hi]);
    {
      // the glass floor, its frame (a thin lit edge) and struts
      const ringAt = (r0, r1, y, m, n = 160) => add(new THREE.Mesh(new THREE.RingGeometry(r0, r1, n, 1).rotateX(-Math.PI / 2).translate(wx, y, wz), m), 0);
      add(new THREE.Mesh(new THREE.CircleGeometry(WELL.r + 1, 128).rotateX(-Math.PI / 2).translate(wx, 0.03, wz), seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xbfe0f0, opacity: 0.1 }), "cityWellGlass", kU))), 1);
      ringAt(WELL.r - 0.5, WELL.ro + 0.5, 0.06, metalM, 192);
      ringAt(WELL.ro - 0.9, WELL.ro - 0.5, 0.09, C.glowM, 192);
      for (let k = 0; k < 8; k++) {
        const st2 = add(new THREE.Mesh(new THREE.BoxGeometry(WELL.r * 2, 0.4, 0.8).translate(0, 0.08, 0), metalM), 0);
        st2.position.set(wx, 0, wz);
        st2.rotation.y = (k * Math.PI) / 8;
      }
      for (const rr of [55, 110]) ringAt(rr - 0.4, rr + 0.4, 0.08, metalM, 128);
    }
    // The shaft: homes all the way down its wall (clipped where it
    // leaves the hull), walkway ledges every four floors with lit edges,
    // homes built out from the wall, lift tubes with cabins going up and
    // down, greenery hanging down, and the canal's falls bursting out of
    // the wall.
    {
      const top = 0, bot = -440;
      add(new THREE.Mesh(new THREE.CylinderGeometry(WELL.r, WELL.r, top - bot, 160, 1, true).translate(wx, (top + bot) / 2, wz), homeWall("cityShaftHomes", { floor: 3.6, bay: 3, y0: top, clip: true })), 0);
      const ledgeG = [], edgeG = [];
      for (let y = top - 14.4; y > bot; y -= 14.4) {
        ledgeG.push(new THREE.RingGeometry(WELL.r - 3.5, WELL.r, 128, 1).rotateX(-Math.PI / 2).translate(wx, y, wz));
        edgeG.push(new THREE.CylinderGeometry(WELL.r - 3.5, WELL.r - 3.5, 0.35, 128, 1, true).translate(wx, y + 0.9, wz));
      }
      add(new THREE.Mesh(mergeGeometries(ledgeG), hullClip(farLayer(new THREE.MeshStandardMaterial({ color: 0x5c5850, roughness: 0.8, side: THREE.DoubleSide }), "cityLedge", kU), "cityLedge2")), 0);
      add(new THREE.Mesh(mergeGeometries(edgeG), hullClip(farLayer(new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.DoubleSide }), "cityLedgeLit", kU), "cityLedgeLit2")), 0);
      // homes built out from the wall
      const r = rng(921);
      const pods = [];
      for (let k = 0; k < 420; k++) {
        const a = r() * Math.PI * 2;
        const [px, pz] = [WELL.c[0] + Math.cos(a) * WELL.r, WELL.c[1] + Math.sin(a) * WELL.r];
        const floorY = coneY(Math.hypot(...toXZ(px, pz))) + 6;
        const y = top - 6 - r() * (top - 6 - floorY);
        if (y < floorY) continue;
        pods.push({ a, y, w: 5 + r() * 7, h: 3.6 * (1 + Math.floor(r() * 2)), d: 2.5 + r() * 4 });
      }
      if (pods.length) {
        const pg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
        pg.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(pods.length).fill(1), 1));
        pg.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(pods.length), 1));
        const pm = new THREE.InstancedMesh(pg, C.bldMat, pods.length);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
        const col = new THREE.Color();
        const tones = [0xd9cdb8, 0xb98a68, 0xa6b2b8, 0xe6dfd0, 0x9c6b52];
        pods.forEach((o, k) => {
          const [x, z] = wellPt(WELL.r - o.d / 2, o.a);
          q.setFromAxisAngle(Y1, Math.atan2(x - wx, z - wz)); // local z points out of the wall
          m4.compose(ps.set(x, o.y, z), q, sc.set(o.w, o.h, o.d));
          pm.setMatrixAt(k, m4);
          pm.setColorAt(k, col.setHex(tones[k % tones.length]));
        });
        add(pm, 0);
      }
      // lift tubes, each with a cabin
      const tubeM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xcfe8ff, opacity: 0.25, side: THREE.DoubleSide }), "cityLiftTube", kU));
      const cabM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff0d0 }), "cityLiftCab", kU);
      C.lifts = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + 0.3;
        const [x, z] = wellPt(WELL.r - 4, a);
        const low = coneY(Math.hypot(x, z)) + 4;
        add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, top + 12 - low, 16, 1, true).translate(x, (top + 12 + low) / 2, z), tubeM), 1);
        const cab = add(new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 3), cabM), 0);
        cab.position.set(x, top, z);
        C.lifts.push({ cab, top: top + 1, low: low + 2, ph: k * 1.7, sp: 0.012 + (k % 3) * 0.004 });
      }
      // At the lip: a café terrace strip between the glass and the ring of
      // buildings (tables under umbrellas), and a glass lift house at the
      // top of each lift (look: 2026-12-04).
      {
        const R1 = C.wellRing.R0 - 4;
        const tables = [], rT = rng(977);
        for (let k = 0; k < 150; k++) {
          const a = rT() * Math.PI * 2;
          if (Math.abs(Math.atan2(Math.sin(a - C.wellRing.canalA), Math.cos(a - C.wellRing.canalA))) < 0.2) continue;
          const rr = R1 - rT() * 2.5;
          tables.push(toXZ(WELL.c[0] + Math.cos(a) * rr, WELL.c[1] + Math.sin(a) * rr));
        }
        const tableG = mergeGeometries([new THREE.CylinderGeometry(0.45, 0.45, 0.05, 12).translate(0, 0.74, 0), new THREE.CylinderGeometry(0.04, 0.04, 0.74, 6).translate(0, 0.37, 0), new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6).translate(0, 1.15, 0)]);
        const tm3 = new THREE.InstancedMesh(tableG, farLayer(new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.5, metalness: 0.4 }), "cityTable", kU), tables.length);
        const um = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 0.55, 8, 1, true).translate(0, 2.35, 0), farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }), "cityUmbrella", kU), tables.length);
        const m4 = new THREE.Matrix4(), col = new THREE.Color(), ucols = [0xb8322a, 0xf2efe6, 0x2f6b4f, 0xe0a83a, 0x2c4e78];
        tables.forEach(([x, z], k) => {
          m4.makeTranslation(x, 0, z);
          tm3.setMatrixAt(k, m4);
          um.setMatrixAt(k, m4);
          um.setColorAt(k, col.setHex(ucols[k % ucols.length]));
        });
        add(tm3, 0);
        add(um, 0);
        // the lift houses
        const glassM2 = seeThrough(farLayer(new THREE.MeshStandardMaterial({ color: 0xbfdcea, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.35 }), "cityLiftHouse", kU));
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.3;
          const [x, z] = wellPt(WELL.ro + 6, a);
          add(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 3.6, 16, 1, true).translate(x, 1.8, z), glassM2), 1);
          const cap = add(new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.35, 16).translate(x, 3.8, z), metalM), 0);
          cap.castShadow = true;
          add(new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.12, 6, 24).rotateX(Math.PI / 2).translate(x, 3.6, z), glowM), 0);
          const [ux, uz] = [x * D.x + z * D.y, x * P.x + z * P.y];
          ring(ux, uz, 3.4, -1, 4, 12);
        }
      }
      // greenery hanging down the wall
      const vines = [];
      for (let k = 0; k < 260; k++) {
        const a = r() * Math.PI * 2;
        const [x, z] = wellPt(WELL.r - 0.6, a);
        const y = top - r() * 200;
        if (y - 10 < coneY(Math.hypot(x, z))) continue;
        vines.push({ x, z, a, y, l: 6 + r() * 26 });
      }
      const vm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0), farLayer(new THREE.MeshLambertMaterial({ color: 0x3b6a2c }), "cityVine", kU), vines.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y1 = new THREE.Vector3(0, 1, 0);
      vines.forEach((o, k) => {
        q.setFromAxisAngle(Y1, Math.atan2(o.x - wx, o.z - wz));
        vm.setMatrixAt(k, m4.compose(new THREE.Vector3(o.x, o.y, o.z), q, new THREE.Vector3(2 + r() * 3, o.l, 0.8)));
      });
      add(vm, 0);
      // The falls: the canal comes in under the streets and bursts out
      // of the wall below the glass, falls the length of the shaft and
      // out under the city as a long plume of mist.
      const fallTex = canvasTex(64, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const rr = rng(911);
        for (let i = 0; i < 110; i++) {
          const x = rr() * w, y = rr() * h, l = 20 + rr() * 90;
          g.fillStyle = `rgba(235,245,255,${0.25 + rr() * 0.5})`;
          g.fillRect(x, y, 1 + rr() * 2, l);
          g.fillRect(x, y - h, 1 + rr() * 2, l);
        }
      });
      fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping;
      fallTex.repeat.set(5, 3);
      C.fallTex = fallTex;
      const [lu, lv] = CANAL[CANAL.length - 1];
      const fa = Math.atan2(lv - WELL.c[1], lu - WELL.c[0]); // the canal's side
      const [fxw, fzw] = wellPt(WELL.r, fa);
      const th = Math.atan2(fxw - wx, fzw - wz);
      const fallMat = (key) => seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xdcefff, map: fallTex, transparent: true, side: THREE.DoubleSide }), key, kU));
      const fTop = top - 18;
      const sheet = add(new THREE.Mesh(new THREE.CylinderGeometry(WELL.r - 9, WELL.r - 9, fTop - bot, 16, 1, true, th - 0.11, 0.22).translate(wx, (fTop + bot) / 2, wz), hullClip(fallMat("cityFall"), "cityFall2")), 1);
      void sheet;
      // the outfall: a dark arch in the wall with a lit lintel
      const [ax, az] = wellPt(WELL.r - 1.5, fa);
      const arch = add(new THREE.Mesh(new THREE.BoxGeometry(26, 14, 3), farLayer(new THREE.MeshStandardMaterial({ color: 0x14171b, roughness: 0.6 }), "cityArch", kU)), 0);
      arch.position.set(ax, fTop - 4, az);
      arch.rotation.y = th;
      const lint = add(new THREE.Mesh(new THREE.BoxGeometry(28, 0.8, 3.4), C.glowM), 0);
      lint.position.set(ax, fTop + 3.4, az);
      lint.rotation.y = th;
      const ox = wx + Math.sin(th) * (WELL.r - 9), oz = wz + Math.cos(th) * (WELL.r - 9);
      const plume = add(new THREE.Mesh(new THREE.CylinderGeometry(16, 170, 1800, 24, 1, true), fallMat("cityPlume")), 1);
      plume.position.set(ox, coneY(Math.hypot(ox, oz)) - 900, oz);
      landmarks.push({ name: "Sky Well", u: WELL.c[0], v: WELL.c[1] });
    }
    // The Engine Core: what keeps the city up, a great glowing ball in a
    // pit at the bottom of the Engine Works' bowl, pylons round it.
    {
      const coreM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffb070 }), "cityCore", kU);
      C.coreM = coreM;
      const y0 = H(...BOWL.c);
      put(new THREE.SphereGeometry(42, 32, 16), coreM, BOWL.c[0], BOWL.c[1], y0 + 10);
      put(new THREE.RingGeometry(46, 72, 48).rotateX(-Math.PI / 2), metalM, BOWL.c[0], BOWL.c[1], y0 + 0.3);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const pu = BOWL.c[0] + Math.cos(a) * 95, pv = BOWL.c[1] + Math.sin(a) * 95;
        put(new THREE.BoxGeometry(6, 46, 6).translate(0, 23, 0), metalM, pu, pv, H(pu, pv) - 1, a);
        put(new THREE.BoxGeometry(6.4, 1.5, 6.4), coreM, pu, pv, H(pu, pv) + 45, a);
        rect(pu, pv, a, 3, 3, H(pu, pv) - 2, H(pu, pv) + 46);
      }
      ring(BOWL.c[0], BOWL.c[1], 74, y0 - 2, y0 + 60, 24);
      landmarks.push({ name: "Engine Core", u: BOWL.c[0], v: BOWL.c[1] });
    }
    // The clock tower on top of the Garden Terraces' hill.
    {
      const y0 = H(...HILL.c);
      put(new THREE.BoxGeometry(14, 95, 14).translate(0, 47.5, 0), stoneM, HILL.c[0], HILL.c[1], y0 - 1, 0.3);
      put(new THREE.ConeGeometry(11, 22, 4).rotateY(Math.PI / 4).translate(0, 105, 0), metalM, HILL.c[0], HILL.c[1], y0 - 1, 0.3);
      for (let k = 0; k < 4; k++) {
        const [f1, f2] = [e1(0.3 + (k * Math.PI) / 2), e2(0.3 + (k * Math.PI) / 2)];
        const face = put(new THREE.CircleGeometry(5, 32), glowM, HILL.c[0] + f1[0] * 7.05, HILL.c[1] + f1[1] * 7.05, y0 + 80, 0);
        const [nx, nz] = toXZ(f1[0], f1[1]);
        face.rotation.set(0, Math.atan2(nx, nz), 0);
        void f2;
      }
      rect(HILL.c[0], HILL.c[1], 0.3, 7, 7, y0 - 2, y0 + 95);
      landmarks.push({ name: "Clock Tower", u: HILL.c[0], v: HILL.c[1] });
    }
    // The hanging-garden tower on the hill's slope: green ledges all the
    // way up, turned a little at each one.
    {
      const [gu, gv] = GTOWER.c, y0 = H(gu, gv) - 2;
      put(new THREE.BoxGeometry(20, 150, 20).translate(0, 75, 0), whiteM, gu, gv, y0);
      for (let k = 1; k < 15; k++) put(new THREE.BoxGeometry(27, 2.2, 27).translate(0, k * 10, 0), greenM, gu, gv, y0, k * 0.25);
      rect(gu, gv, 0, 14, 14, y0, y0 + 150);
      landmarks.push({ name: "Garden Tower", u: gu, v: gv });
    }
    // The photo museum, a long low white building in its park.
    {
      const [mu, mv] = MUSEUM.c, a = Math.atan2(-mv, -mu) + Math.PI / 2, y0 = H(mu, mv) - 1;
      put(new THREE.BoxGeometry(100, 15, 44).translate(0, 7.5, 0), whiteM, mu, mv, y0, a);
      put(new THREE.BoxGeometry(100.4, 3, 44.4).translate(0, 5.5, 0), farLayer(new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.1, metalness: 0.6 }), "cityGlassBand", kU), mu, mv, y0, a);
      put(new THREE.BoxGeometry(30, 0.8, 16).translate(0, 6, 30), whiteM, mu, mv, y0, a);
      rect(mu, mv, a, 50, 22, y0 - 1, y0 + 15);
      landmarks.push({ name: "Photo Museum", u: mu, v: mv });
    }
    // The harbour: three ships on pads, with gantries.
    {
      const r = rng(913);
      PADS.forEach(([pu, pv], k) => {
        const a = Math.atan2(pv, pu) + Math.PI / 2 + (r() - 0.5) * 0.4, y0 = H(pu, pv);
        put(new THREE.CapsuleGeometry(11, 46, 6, 16).rotateZ(Math.PI / 2).translate(0, 16, 0), k === 1 ? metalM : whiteM, pu, pv, y0, a);
        for (const s of [-1, 1]) for (const t2 of [-1, 1]) put(new THREE.BoxGeometry(1.2, 8, 1.2).translate(s * 18, 4, t2 * 6), metalM, pu, pv, y0, a);
        const [f1, f2] = [e1(a), e2(a)];
        put(new THREE.BoxGeometry(8, 48, 8).translate(0, 24, 0), metalM, pu + f2[0] * 26, pv + f2[1] * 26, y0, a);
        rect(pu, pv, a, 36, 13, y0 - 2, y0 + 30);
        rect(pu + f2[0] * 26, pv + f2[1] * 26, a, 4, 4, y0 - 2, y0 + 48);
        void f1;
      });
      landmarks.push({ name: "Harbour", u: PADS[1][0], v: PADS[1][1] });
    }
    // The market street: one Old Quarter street under a long roof on
    // posts, strung with lamps.
    {
      // along the street beside the block nearest the quarter's middle
      const dd = DIST[1];
      const [mu, mv] = pol(61, 1040);
      const blk = blocks.filter((b) => b.dd === dd).sort((p, q2) => Math.hypot(p.u - mu, p.v - mv) - Math.hypot(q2.u - mu, q2.v - mv))[0];
      const ba = blk.a, [f1, f2] = [e1(ba), e2(ba)];
      const su = blk.u + f1[0] * (blk.hx + 3 + dd.st / 2), sv = blk.v + f1[1] * (blk.hx + 3 + dd.st / 2);
      const roofM = farLayer(new THREE.MeshStandardMaterial({ color: 0xb8743c, roughness: 0.7 }), "cityMarketRoof", kU);
      const L = 230;
      for (let k = -L / 2; k <= L / 2; k += 11.5) {
        const cu = su + f2[0] * k, cv = sv + f2[1] * k, y0 = H(cu, cv);
        if (k + 11.5 <= L / 2) put(new THREE.BoxGeometry(dd.st + 4, 0.5, 11.6).translate(0, 7.5, 5.75), roofM, cu, cv, y0, ba);
        for (const s of [-1, 1]) {
          const pu = cu + f1[0] * s * (dd.st / 2 + 1.5), pv = cv + f1[1] * s * (dd.st / 2 + 1.5);
          put(new THREE.BoxGeometry(0.35, 7.5, 0.35).translate(0, 3.75, 0), metalM, pu, pv, H(pu, pv));
        }
        put(new THREE.SphereGeometry(0.3, 6, 4), glowM, cu, cv, y0 + 6.8);
      }
      landmarks.push({ name: "Market Street", u: su, v: sv });
    }
    // ---------- The rim road (raised, then a tunnel) ----------
    // (Steven, 2026-12-03: "add 1 and 2 along the rim": a tunnel and a
    // raised road.) A 16 m road just inside the promenade: up on a
    // viaduct 12 m high most of the way round, down to street level at
    // three junctions (Old Quarter, Garden Terraces, Harbour) and into a
    // covered tunnel 12 m down along the Engine Works side, its lid part
    // of the promenade.
    const stripGeo = (rows) => {
      // rows: [[x, y, z, u, v] x k] per step; quads between steps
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
      const par = (h) => sm((Math.abs(h) - 0.5) / 2.5); // parapets grow as it leaves street level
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
        road.push([[...P3(RIM.r0, a, h + 0.03), 0, s2], [...P3(RIM.r1, a, h + 0.03), 1, s2]]);
        const ub = h > 0 ? Math.max(0.02, h - 1.4) : h - 0.3;
        under.push([[...P3(RIM.r0, a, ub), 0, s2], [...P3(RIM.r1, a, ub), 1, s2]]);
        const t = topOf(h), b = botOf(h);
        sideIn.push([[...P3(RIM.r0, a, b), 0, s2], [...P3(RIM.r0, a, t), 1, s2]]);
        sideOut.push([[...P3(RIM.r1, a, b), 0, s2], [...P3(RIM.r1, a, t), 1, s2]]);
      }
      C.rimRoadGeo = stripGeo(road); // (also the car's road: 34-citycar.js)
      add(new THREE.Mesh(C.rimRoadGeo, roadM), 0);
      add(new THREE.Mesh(stripGeo(under), darkM), 0);
      add(new THREE.Mesh(stripGeo(sideIn), concM), 0);
      add(new THREE.Mesh(stripGeo(sideOut), concM), 0);
      // the tunnel's lid (part of the promenade) and its ceiling, with a
      // face over each portal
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
      // piers under the viaduct, lights in the tunnel, studs on the parapets
      const piers = [], tl = [], studs = [];
      for (let a = 0; a < Math.PI * 2; a += 34 / RM) {
        const h = hR(a);
        const [u, v] = [Math.cos(a) * RM, Math.sin(a) * RM];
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
      // Walls: parapets for the deck, the trench's sides at the portals,
      // the tunnel's walls under the lid.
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
    // ---------- The canal (a real channel) and its bridges ----------
    // Water 2.2 m down between stone quay walls, a railing along each
    // quay, and bridges where streets cross (plus a wide one carrying
    // the ring boulevard).
    C.bridges = [];
    {
      const WY = -2.2, W = CANAL_W;
      // offsets with mitred joins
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
        add(new THREE.Mesh(stripGeo(side.map((p, i) => { const [x, z] = toXZ(...p); return [[x, WY - 0.6, z, len[i] / 4, 0], [x, 0.04, z, len[i] / 4, 1]]; })), quayM), 0);
      }
      // end walls (the plaza end, and the culvert at the Sky Well)
      for (const i of [0, CANAL.length - 1]) {
        const [x0, z0] = toXZ(...L[i]), [x1, z1] = toXZ(...Rt[i]);
        add(new THREE.Mesh(stripGeo([[[x0, WY - 0.6, z0, 0, 0], [x0, 0.04, z0, 0, 1]], [[x1, WY - 0.6, z1, 1, 0], [x1, 0.04, z1, 1, 1]]]), i ? darkM2() : quayM), 0);
        C.lines.push([...L[i], ...Rt[i], -3, 1.2]);
      }
      function darkM2() { return farLayer(new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6, side: THREE.DoubleSide }), "cityCulvert", kU); }
      // where along the canal (arc length) a bridge goes
      const at = (s2) => {
        for (let i = 1; i < CANAL.length; i++) if (s2 <= len[i] || i === CANAL.length - 1) {
          const t = (s2 - len[i - 1]) / (len[i] - len[i - 1]);
          const [ax, ay] = CANAL[i - 1], [bx, by] = CANAL[i];
          const l = Math.hypot(bx - ax, by - ay);
          return { u: ax + (bx - ax) * t, v: ay + (by - ay) * t, tu: (bx - ax) / l, tv: (by - ay) / l };
        }
      };
      const spots = [];
      // the boulevard's crossing
      let best = null;
      for (let s2 = 0; s2 < len[len.length - 1]; s2 += 2) {
        const p = at(s2), d = Math.abs(Math.hypot(p.u, p.v) - rD(Math.atan2(p.v, p.u)));
        if (!best || d < best.d) best = { s: s2, d };
      }
      spots.push({ s: best.s, w: 30 });
      for (let s2 = 60; s2 < len[len.length - 1] - 30; s2 += 115) if (Math.abs(s2 - best.s) > 45) spots.push({ s: s2, w: 9 });
      const deckM = farLayer(new THREE.MeshStandardMaterial({ color: 0x8c8578, roughness: 0.85 }), "cityBridge", kU);
      for (const sp of spots) {
        const p = at(sp.s), a = Math.atan2(p.tv, p.tu) + Math.PI / 2; // local x across the water
        const span = W * 2 + 6;
        put(new THREE.BoxGeometry(span, 1.0, sp.w).translate(0, -0.65, 0), deckM, p.u, p.v, 0, a);
        put(new THREE.BoxGeometry(span - 6, 1.4, sp.w * 0.9).translate(0, -1.8, 0), deckM, p.u, p.v, 0, a); // the arch's belly
        for (const s3 of [-1, 1]) put(new THREE.BoxGeometry(span, 1.0, 0.3).translate(0, 0.85, s3 * (sp.w / 2 - 0.15)), metalM, p.u, p.v, 0, a);
        const [f1, f2] = [e1(a), e2(a)];
        for (const s3 of [-1, 1]) {
          // railings as walls, across the water only
          const cu = p.u + f2[0] * s3 * (sp.w / 2), cv = p.v + f2[1] * s3 * (sp.w / 2);
          C.lines.push([cu - f1[0] * (W + 1), cv - f1[1] * (W + 1), cu + f1[0] * (W + 1), cv + f1[1] * (W + 1), -3, 1.4]);
          for (const s4 of [-1, 1]) C.extraLamps.push([p.u + f1[0] * s4 * (W + 2) + f2[0] * s3 * (sp.w / 2 + 0.6), p.v + f1[1] * s4 * (W + 2) + f2[1] * s3 * (sp.w / 2 + 0.6)]);
        }
        C.bridges.push({ u: p.u, v: p.v, a, hx: span / 2, hy: sp.w / 2, s: sp.s });
      }
      // quay railings (and walls), broken at the bridges
      const railM = metalM, railG = [];
      for (const [side, sgn] of [[L, 1], [Rt, -1]]) {
        for (let s2 = 0; s2 < len[len.length - 1]; s2 += 4) {
          const mid = s2 + 2;
          if (C.bridges.some((b) => Math.abs(mid - b.s) < b.hy + 1)) continue;
          const pa = at(s2), pb = at(Math.min(len[len.length - 1], s2 + 4));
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
        void side;
      }
      if (railG.length) add(new THREE.Mesh(mergeGeometries(railG), railM), 0);
      C.canalAt = at;
      landmarks.push({ name: "Canal bridges", u: at(best.s).u, v: at(best.s).v });
    }
    // Lamp posts along every block's sidewalk, every ~30 m; and the
    // avenue's and the rim road's.
    {
      const lamps = [];
      for (const b of blocks) {
        const [f1, f2] = [e1(b.a), e2(b.a)];
        const ex = b.hx + 2.4, ey = b.hy + 2.4;
        for (const [ax, ay, bx2, by2] of [[-ex, -ey, ex, -ey], [ex, -ey, ex, ey], [ex, ey, -ex, ey], [-ex, ey, -ex, -ey]]) {
          const n = Math.max(1, Math.round(Math.hypot(bx2 - ax, by2 - ay) / 30));
          for (let k = 0; k < n; k++) {
            const x = ax + ((bx2 - ax) * k) / n, y = ay + ((by2 - ay) * k) / n;
            lamps.push([b.u + f1[0] * x + f2[0] * y, b.v + f1[1] * x + f2[1] * y]);
          }
        }
      }
      for (let u = PLAZA + 20; u < C.R - 90; u += 30) for (const s of [-1, 1]) lamps.push([u, s * (AV - 2)]);
      for (let a = 0; a < Math.PI * 2; a += 30 / (C.R - 60)) lamps.push(pol(a / DEG, C.R - 57));
      for (const q of C.extraLamps) lamps.push(q);
      // (not where the ring crosses the avenue or the canal: they stood in the lanes)
      for (let a = 0; a < Math.PI * 2; a += 30 / 1100) for (const s2 of [-11.5, 11.5]) {
        const rr = rO(a) + s2, u = Math.cos(a) * rr, v = Math.sin(a) * rr;
        if ((u > 0 && Math.abs(v) < AV + 3) || segDist(u, v, CANAL) < CANAL_W + 4) continue;
        lamps.push([u, v]);
      }
      // round the Sky Well's rim and on its shelves
      for (let a = 0.03; a < Math.PI * 2; a += 0.09) lamps.push([WELL.c[0] + Math.cos(a) * (WELL.ro + 4), WELL.c[1] + Math.sin(a) * (WELL.ro + 4)]);
      const poleG = mergeGeometries([
        new THREE.CylinderGeometry(0.09, 0.13, 7.5, 6).translate(0, 3.75, 0),
        new THREE.BoxGeometry(0.1, 0.1, 1.4).translate(0, 7.45, 0.6),
      ]);
      const headG = new THREE.BoxGeometry(0.35, 0.14, 0.6).translate(0, 7.36, 1.15);
      const poleM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5, metalness: 0.6 }), "cityPole", kU);
      const headM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), "cityLampHead", kU);
      const poles = new THREE.InstancedMesh(poleG, poleM, lamps.length);
      const heads = new THREE.InstancedMesh(headG, headM, lamps.length);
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
    // Real streets (2026-12-04, Steven: "do 3": roads you can drive
    // properly). Until now the streets were only painted on the ground's
    // big texture, soft up close. Now every block's street is a road
    // surface (asphalt photo texture) from the kerb to the street's
    // middle, with a dashed centre line on two-lane streets and an edge
    // line; the pavement round each block is raised 12 cm with a kerb
    // face; the outer ring road, the avenue and the ring boulevard are
    // roads too, with their lanes marked. All follow the ground, a vertex
    // every ~4 m, and skip the canal, the rim road and the Sky Well.
    // Built as ribbons along polylines into a few merged meshes.
    {
      const buf = { road: [], walk: [], kerb: [], white: [], yellow: [] };
      const skip = (u, v) => segDist(u, v, CANAL) < CANAL_W + 1.5 || inRim(u, v) || Math.hypot(u - WELL.c[0], v - WELL.c[1]) < WELL.ro + 2 || Math.hypot(u, v) > C.R - 60;
      // a ribbon along pts ([u, v] ...), between lateral offsets o0..o1 (to the left of travel), y over the ground
      const ribbon = (pts, o0, o1, y, out, opt = {}) => {
        let along = opt.start || 0;
        for (let i = 0; i + 1 < pts.length; i++) {
          const [au, av] = pts[i], [bu, bv] = pts[i + 1];
          const len = Math.hypot(bu - au, bv - av);
          if (len < 1e-3) continue;
          const nu = -(bv - av) / len, nv = (bu - au) / len;
          const n = Math.max(1, Math.ceil(len / (opt.step || 8))); // (8 m on straight streets: 4 m doubled the memory for little)
          for (let k = 0; k < n; k++) {
            const t0 = k / n, t1 = (k + 1) / n;
            const pu0 = au + (bu - au) * t0, pv0 = av + (bv - av) * t0, pu1 = au + (bu - au) * t1, pv1 = av + (bv - av) * t1;
            const mo = (o0 + o1) / 2;
            if (skip((pu0 + pu1) / 2 + nu * mo, (pv0 + pv1) / 2 + nv * mo) || (opt.keep && !opt.keep((pu0 + pu1) / 2 + nu * mo, (pv0 + pv1) / 2 + nv * mo))) { along += len / n; continue; }
            const P = (pu, pv, o) => { const u = pu + nu * o, v = pv + nv * o, [x, z] = toXZ(u, v); return [x, H(u, v) + y, z]; };
            const a = P(pu0, pv0, o0), b = P(pu0, pv0, o1), c = P(pu1, pv1, o0), d = P(pu1, pv1, o1);
            const s0 = along / 4, s1 = (along + len / n) / 4;
            if (opt.wall) {
              // a vertical face along the line o0, from y to y + opt.wall
              const a2 = [a[0], a[1] + opt.wall, a[2]], c2 = [c[0], c[1] + opt.wall, c[2]];
              out.push([a, c, a2, s0, s1], [c, c2, a2, s1, s1]);
            } else out.push([a, b, c, s0, o0, o1, s1], [b, d, c]);
            along += len / n;
          }
        }
        return along;
      };
      // dashes: short ribbons every `gap`
      const dashes = (pts, o, w, y, out, on, gap) => {
        let acc = 0;
        for (let i = 0; i + 1 < pts.length; i++) {
          const [au, av] = pts[i], [bu, bv] = pts[i + 1], len = Math.hypot(bu - au, bv - av);
          for (let t = (on + gap - (acc % (on + gap))) % (on + gap); t < len; t += on + gap) {
            const t1 = Math.min(len, t + on);
            ribbon([[au + (bu - au) * (t / len), av + (bv - av) * (t / len)], [au + (bu - au) * (t1 / len), av + (bv - av) * (t1 / len)]], o - w / 2, o + w / 2, y, out);
          }
          acc += len;
        }
      };
      // every block: pavement frame, kerb, the street to its middle, lines
      for (const b of blocks) {
        const f1 = e1(b.a), f2 = e2(b.a), half = b.dd.st / 2;
        // each side: n outward, the edge `dist` from the middle, `along` its half length
        for (const [n, dist, along, isX] of [[f1, b.hx, b.hy, true], [[-f1[0], -f1[1]], b.hx, b.hy, true], [f2, b.hy, b.hx, false], [[-f2[0], -f2[1]], b.hy, b.hx, false]]) {
          const d = [n[1], -n[0]]; // so the ribbon's "left" is outward
          const line = (t0, t1) => [[b.u + n[0] * dist + d[0] * t0, b.v + n[1] * dist + d[1] * t0], [b.u + n[0] * dist + d[0] * t1, b.v + n[1] * dist + d[1] * t1]];
          const pw = isX ? along + 3 : along, rw = isX ? along + 3 + half : along + 3;
          ribbon(line(-pw, pw), 0, 3, 0.18, buf.walk);
          ribbon(line(-pw, pw), 3, 3, 0.06, buf.kerb, { wall: 0.12 });
          ribbon(line(-rw, rw), 3, 3 + half, 0.06, buf.road);
          ribbon(line(-(along + 3), along + 3), 3.33, 3.45, 0.075, buf.white);
          if (b.dd.st >= 9) dashes(line(-rw, rw), 3 + half, 0.12, 0.076, buf.white, 3, 3);
        }
      }
      // the outer ring road: four lanes, a double yellow line, pavements
      const ringPts = [];
      for (let a = 0; a <= Math.PI * 2 + 1e-6; a += 3.5 / 1100) ringPts.push([Math.cos(a) * rO(a), Math.sin(a) * rO(a)]);
      const offAvenue = (u, v) => !(u > 0 && Math.abs(v) < AV + 1);
      ribbon(ringPts, -10, 10, 0.07, buf.road);
      for (const s2 of [-1, 1]) {
        ribbon(ringPts, s2 > 0 ? 10 : -13.5, s2 > 0 ? 13.5 : -10, 0.19, buf.walk, { keep: offAvenue });
        ribbon(ringPts, s2 * 10, s2 * 10, 0.07, buf.kerb, { wall: 0.12, keep: offAvenue });
        ribbon(ringPts, s2 * 0.55 - 0.06, s2 * 0.55 + 0.06, 0.085, buf.yellow, { keep: offAvenue });
        dashes(ringPts, s2 * 5, 0.12, 0.085, buf.white, 3, 4);
        ribbon(ringPts, s2 * 9.4 - 0.06, s2 * 9.4 + 0.06, 0.085, buf.white, { keep: offAvenue });
      }
      // the avenue: two carriageways either side of the median, pavements
      const avPts = [[PLAZA + 4, 0], [C.R - 62, 0]];
      for (const s2 of [-1, 1]) {
        const o0 = s2 * 2.5, o1 = s2 * (AV - 4);
        ribbon(avPts, Math.min(o0, o1), Math.max(o0, o1), 0.08, buf.road);
        ribbon(avPts, Math.min(s2 * (AV - 4), s2 * AV), Math.max(s2 * (AV - 4), s2 * AV), 0.2, buf.walk);
        ribbon(avPts, s2 * (AV - 4), s2 * (AV - 4), 0.08, buf.kerb, { wall: 0.12 });
        dashes(avPts, s2 * 8.3, 0.14, 0.095, buf.white, 4, 5);
        dashes(avPts, s2 * 14.1, 0.14, 0.095, buf.white, 4, 5);
        ribbon(avPts, s2 * 3.0 - 0.07, s2 * 3.0 + 0.07, 0.095, buf.white);
      }
      // the ring boulevard round downtown
      const bvPts = [];
      for (let a = 0; a <= Math.PI * 2 + 1e-6; a += 3.5 / 650) bvPts.push([Math.cos(a) * rD(a), Math.sin(a) * rD(a)]);
      for (const s2 of [-1, 1]) {
        ribbon(bvPts, Math.min(s2 * 2, s2 * 15), Math.max(s2 * 2, s2 * 15), 0.065, buf.road, { keep: offAvenue });
        ribbon(bvPts, Math.min(s2 * 15, s2 * 18), Math.max(s2 * 15, s2 * 18), 0.185, buf.walk, { keep: offAvenue });
        ribbon(bvPts, s2 * 15, s2 * 15, 0.065, buf.kerb, { wall: 0.12, keep: offAvenue });
        dashes(bvPts, s2 * 8.5, 0.12, 0.08, buf.white, 3, 4);
      }
      // into geometries
      const geoOf = (tris, uvMode) => {
        const pos = new Float32Array(tris.length * 9), uv = new Float32Array(tris.length * 6);
        tris.forEach((t, i) => {
          pos.set(t[0], i * 9); pos.set(t[1], i * 9 + 3); pos.set(t[2], i * 9 + 6);
        });
        // uvs from world x, z (and y for the kerb faces): textures tile by metres
        for (let i = 0; i < tris.length * 3; i++) {
          const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
          uv[i * 2] = uvMode === "wall" ? (x + z) / 2 : x / 3.5;
          uv[i * 2 + 1] = uvMode === "wall" ? y * 4 : z / 3.5;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        g.computeVertexNormals();
        // face every triangle up (or outward for walls): fix any that came out reversed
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
      const whiteM = farLayer(new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 }), "cityLine", kU);
      const yellowM = farLayer(new THREE.MeshStandardMaterial({ color: 0xd9a92e, roughness: 0.7 }), "cityLineY", kU);
      for (const [tris, m, mode] of [[buf.road, roadM], [buf.walk, walkM], [buf.kerb, kerbM, "wall"], [buf.white, whiteM], [buf.yellow, yellowM]]) {
        if (!tris.length) continue;
        const mesh = add(new THREE.Mesh(geoOf(tris, mode), m), 0);
        mesh.receiveShadow = true;
      }
      C.streetTris = buf.road.length + buf.walk.length + buf.kerb.length + buf.white.length + buf.yellow.length;
    }
    // Trees: the avenue's median, round the plaza and the Sky Well, along
    // the canal's quays, the promenade, the parks, the hilltop.
    {
      const pts = [];
      const r = rng(905);
      for (let u = PLAZA + 15; u < C.R - 320; u += 14) pts.push([u, 0]);
      for (let a = 0; a < Math.PI * 2; a += 0.08) pts.push([Math.cos(a) * (PLAZA - 8), Math.sin(a) * (PLAZA - 8)]);
      for (let a = 0; a < Math.PI * 2; a += 0.045) pts.push([WELL.c[0] + Math.cos(a) * (WELL.ro + 11), WELL.c[1] + Math.sin(a) * (WELL.ro + 11)]);
      for (let a = 0; a < Math.PI * 2; a += 0.2) pts.push([HILL.c[0] + Math.cos(a) * 55, HILL.c[1] + Math.sin(a) * 55]);
      for (let i = 0; i + 1 < CANAL.length - 1; i++) {
        const [ax, ay] = CANAL[i], [bx, by] = CANAL[i + 1], L = Math.hypot(bx - ax, by - ay);
        const nx = -(by - ay) / L, ny = (bx - ax) / L;
        for (let t = 0; t < L; t += 16) for (const s of [-1, 1]) pts.push([ax + ((bx - ax) * t) / L + nx * s * 15, ay + ((by - ay) * t) / L + ny * s * 15]);
      }
      for (let a = 0; a < Math.PI * 2; a += 24 / (C.R - 35)) if (Math.abs(Math.sin(a)) > 0.03 || Math.cos(a) < 0) pts.push(pol(a / DEG, C.R - 35));
      for (const b of blocks) if (b.park) {
        const [f1, f2] = [e1(b.a), e2(b.a)];
        for (let k = 0; k < Math.round((b.hx * b.hy) / 120); k++) { const x = (r() - 0.5) * 2 * b.hx, y = (r() - 0.5) * 2 * b.hy; pts.push([b.u + f1[0] * x + f2[0] * y, b.v + f1[1] * x + f2[1] * y]); }
      }
      for (let k = 0; k < 9000 && pts.length < 60000; k++) {
        const [u, v] = pol(r() * 360, Math.sqrt(r()) * (C.R - 90));
        if (district(u, v) === "park" && Math.hypot(u - MUSEUM.c[0], v - MUSEUM.c[1]) > 70 && r() < 0.5) pts.push([u, v]);
      }
      // the ground left between blocks: little woods and green banks
      // (thinner downtown and round the Works)
      const wood = { down: 0.3, works: 0.2, harb: 0.25 };
      for (let u = -C.R + 90; u < C.R - 90; u += 10) for (let v = -C.R + 90; v < C.R - 90; v += 10) {
        const pu = u + (r() - 0.5) * 9, pv = v + (r() - 0.5) * 9;
        const dn = district(pu, pv);
        if (dn === "park" || dn === "plaza" || Math.hypot(pu, pv) > C.R - 92 || r() > (wood[dn] ?? 0.6)) continue;
        if (reserved(pu, pv) || onBlocks(pu, pv, 2.5) || Math.abs(Math.hypot(pu, pv) - rD(Math.atan2(pv, pu))) < 20) continue;
        pts.push([pu, pv]);
      }
      const colored = (g, hex) => { g = g.toNonIndexed(); const c = new THREE.Color(hex); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
      const treeG = mergeGeometries([
        colored(new THREE.CylinderGeometry(0.18, 0.3, 4, 6).translate(0, 2, 0), 0x5a4330),
        colored(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 5.6, 0), 0x3f6a2e),
        colored(new THREE.IcosahedronGeometry(1.9, 0).translate(0.9, 6.9, 0.4), 0x4b7a35),
      ]);
      const tm = farLayer(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), "cityTree", kU);
      C.treePts = pts; // (solid for the car: 34-citycar.js)
      const trees = new THREE.InstancedMesh(treeG, tm, pts.length);
      const m4 = new THREE.Matrix4();
      const tc = new THREE.Color();
      pts.forEach(([u, v], k) => {
        const [x, z] = toXZ(u, v);
        const s2 = 0.8 + r() * 0.8;
        m4.makeRotationY(r() * 6.28).scale(new THREE.Vector3(s2, s2 * (0.85 + r() * 0.4), s2)).setPosition(x, H(u, v), z);
        trees.setMatrixAt(k, m4);
        const g2 = 0.75 + r() * 0.45;
        trees.setColorAt(k, tc.setRGB(g2 * (0.85 + r() * 0.3), g2, g2 * (0.75 + r() * 0.3)));
      });
      add(trees, 0);
    }
    // ---------- Rooftops, people, traffic ----------
    // Roofs get plant boxes and stair huts, water towers in the Old
    // Quarter, masts with blinking beacons on the tallest towers. People
    // walk the sidewalks, the promenade and round the Sky Well; cars
    // drive round the blocks, up and down the avenue, and round the rim
    // road (up on the viaduct and through the tunnel). All moved in the
    // vertex shader from uTime, so they cost nothing on the CPU.
    {
      const r = rng(951);
      const huts = [], tanks = [], masts = [];
      for (const o of boxes) {
        const l = o.top;
        if (!l || l.h < 8 || o.roof || l.dd.id === "old") continue; // (Old Quarter: kit houses up close)
        const [f1, f2] = [e1(o.a), e2(o.a)];
        const at = (x, y) => [o.u + f1[0] * x + f2[0] * y, o.v + f1[1] * x + f2[1] * y];
        const n = 1 + Math.floor(r() * (o.sx * o.sz > 900 ? 4 : 2));
        for (let k = 0; k < n; k++) {
          const w = 2 + r() * 4, d = 2 + r() * 4;
          huts.push({ p: at((r() - 0.5) * (o.sx - w - 2), (r() - 0.5) * (o.sz - d - 2)), a: o.a, w, d, h: 1.4 + r() * 2.6, y: o.y1 });
        }
        if (l.dd.id === "old" && r() < 0.3) tanks.push({ p: at((r() - 0.5) * o.sx * 0.5, (r() - 0.5) * o.sz * 0.5), y: o.y1 });
        if (l.dd.id === "down" && l.h > 150 && r() < 0.45) masts.push({ p: at(0, 0), y: o.y1, h: 20 + r() * 50 });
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
    }
    // Things that walk or drive along straight paths: each instance sits
    // at the path's start, turned so local +z runs along it; aMove is
    // (length, speed, phase) and the shader slides it along, wrapping.
    const moverVS = (sh, bob) => {
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uYou = cityU.uYou;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aMove;\nuniform float uTime;\nuniform vec4 uYou;\nvarying vec3 vML;${bob ? "\nattribute float aLimb;" : ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>
          vML = position;
          float mT = uTime * aMove.y + aMove.z;
          float mS = mod(mT, aMove.x);
          ${bob ? `// (pass 5) legs and arms swing about the hips and shoulders, a step every ~0.75 m
          if (aLimb > 0.5) {
            float sw = sin(mT * 4.2) * (aLimb < 2.5 ? 0.45 : 0.38) * (mod(aLimb, 2.0) > 0.5 ? 1.0 : -1.0) * (aLimb > 2.5 ? -1.0 : 1.0);
            float piv = aLimb < 2.5 ? 0.9 : 1.42;
            float dy = transformed.y - piv, dz = transformed.z;
            transformed.y = piv + dy * cos(sw) - dz * sin(sw);
            transformed.z = dy * sin(sw) + dz * cos(sw);
          }` : ""}
          ${bob ? "" : "transformed.y += position.z * aMove.w; // pitched with the slope"}
          // (2026-12-04) swerve round you: if you're just ahead in their
          // way, they move aside, and back once they're past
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
          transformed.y += mS * aMove.w; // up or down the slope
          ${bob ? "transformed.y += abs(sin(mT * 4.2)) * 0.035;" : ""}`);
      // a person's other colours, picked from their shirt's (the instance colour)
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
    // Their shadows: the sun's depth pass moved the same way (graphics
    // pass, 2026-12-03), so the shadow goes along with them.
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
    // a path is usable if it's a fairly straight slope (not over a crest
    // or a dip) and not across the Sky Well
    const okPath = (A, B) => {
      const ya = H(...A), yb = H(...B), ym = H((A[0] + B[0]) / 2, (A[1] + B[1]) / 2), len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (Math.hypot((A[0] + B[0]) / 2 - WELL.c[0], (A[1] + B[1]) / 2 - WELL.c[1]) < WELL.ro + 2) return false;
      return Math.abs(ym - (ya + yb) / 2) < 0.8 && Math.abs(yb - ya) / len < 0.3;
    };
    const place = (list, mesh, colors) => {
      const mv = new Float32Array(list.length * 4);
      const col = new THREE.Color();
      const m4 = new THREE.Matrix4();
      list.forEach((o, k) => {
        const [x, z] = toXZ(o.u, o.v);
        const [ex, ez] = toXZ(o.u + o.du, o.v + o.dv);
        const ya = (o.y ?? H(o.u, o.v)) + (o.yo || 0), yb = (o.y ?? H(o.u + o.du * o.len, o.v + o.dv * o.len)) + (o.yo || 0); // (yo: up on a raised pavement)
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
      const busy = { down: 3, gate: 2, old: 3, canal: 2, terr: 1.5, works: 0.5, harb: 0.6 };
      for (const b of blocks) {
        const [f1, f2] = [e1(b.a), e2(b.a)];
        const W2 = (x, y) => [b.u + f1[0] * x + f2[0] * y, b.v + f1[1] * x + f2[1] * y];
        // sidewalk (1.5 m out from the block) and lane (on the block's side of the street)
        for (const [off, isCar] of [[1.5, false], [3 + b.dd.st / 4, true]]) {
          const ex = b.hx + off, ey = b.hy + off;
          const corners = [[-ex, -ey], [ex, -ey], [ex, ey], [-ex, ey]];
          for (let k = 0; k < 4; k++) {
            const A = W2(...corners[k]), B = W2(...corners[(k + 1) % 4]);
            if (!okPath(A, B)) continue;
            const y = undefined;
            const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
            const du = (B[0] - A[0]) / len, dv = (B[1] - A[1]) / len;
            if (isCar) {
              if (r() < 0.45) cars.push({ u: A[0], v: A[1], du, dv, y, len, sp: 7 + r() * 7, ph: r() * 500, c: r() });
            } else {
              const n = Math.floor(r() * busy[b.dd.id] * (b.park ? 0.5 : 1) * 1.5);
              for (let i = 0; i < n; i++) {
                const sgn = r() < 0.5 ? 1 : -1, side = (r() - 0.5) * 1.6;
                const [su, sv] = sgn > 0 ? A : B;
                walkers.push({ u: su - dv * side, v: sv + du * side, du: du * sgn, dv: dv * sgn, y, yo: 0.18, len, sp: 1.1 + r() * 0.5, ph: r() * 300, c: r() });
              }
            }
          }
        }
      }
      // the promenade by the glass, round the Sky Well, the avenue's sidewalks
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
      for (const rr of [C.R - 45, C.R - 30, C.R - 15]) chords(0, 0, rr, 40, 1, 0);
      {
        const n = 420;
        for (let k = 0; k < n; k++) for (const s2 of [-11.5, 11.5]) {
          const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
          const A = [Math.cos(a0) * (rO(a0) + s2), Math.sin(a0) * (rO(a0) + s2)], B = [Math.cos(a1) * (rO(a1) + s2), Math.sin(a1) * (rO(a1) + s2)];
          if (!okPath(A, B) || r() < 0.3) continue;
          const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
          walkers.push({ u: A[0], v: A[1], du: (B[0] - A[0]) / len, dv: (B[1] - A[1]) / len, yo: 0.19, len, sp: 1 + r() * 0.5, ph: r() * 300, c: r() });
        }
      }
      {
        const n = 260;
        for (let k = 0; k < n; k++) {
          const a0 = (k / n) * Math.PI * 2, rad = WELL.ro + 3 + r() * 16, a1 = a0 + 24 / rad;
          const A = [WELL.c[0] + Math.cos(a0) * rad, WELL.c[1] + Math.sin(a0) * rad], B = [WELL.c[0] + Math.cos(a1) * rad, WELL.c[1] + Math.sin(a1) * rad];
          const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
          walkers.push({ u: A[0], v: A[1], du: (B[0] - A[0]) / len, dv: (B[1] - A[1]) / len, y: 0, len, sp: 0.9 + r() * 0.6, ph: r() * 300, c: r() });
        }
        // and some out on the glass, looking down
        for (let k = 0; k < 90; k++) {
          const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * (WELL.r - 5), b2 = r() * Math.PI * 2;
          walkers.push({ u: WELL.c[0] + Math.cos(a) * rad, v: WELL.c[1] + Math.sin(a) * rad, du: Math.cos(b2), dv: Math.sin(b2), y: 0, len: 0.01, sp: 0, ph: 0, c: r() });
        }
      }
      for (const sgn of [-1, 1]) for (let i = 0; i < 160; i++) {
        const dir = r() < 0.5 ? 1 : -1, L0 = PLAZA + 10, L1 = C.R - 330;
        walkers.push({ u: dir > 0 ? L0 : L1, v: sgn * (AV - 2 + (r() - 0.5) * 2.5), du: dir, dv: 0, y: 0.2, len: L1 - L0, sp: 1.1 + r() * 0.5, ph: r() * 2000, c: r() });
      }
      // cars on the avenue, two lanes each way
      for (const [lane, dir] of [[-17, 1], [-10, 1], [10, -1], [17, -1]]) for (let i = 0; i < 26; i++) {
        const L0 = PLAZA + 5, L1 = C.R - 330;
        cars.push({ u: dir > 0 ? L0 : L1, v: lane, du: dir, dv: 0, y: 0, len: L1 - L0, sp: 10 + r() * 6, ph: r() * 4000, c: r() });
      }
      // people: legs, a body, a head
      const colored = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
      // (Look-and-feel pass 5, 2026-12-04: a box, a cylinder and a ball,
      // all tinted one colour.) A figure about 1.75 m tall: shoes, legs,
      // hips, a torso, arms with hands, a neck, a head with hair. `aTint`
      // says where each part's colour comes from (0 its own, 1 the shirt =
      // the instance colour, 2 trousers, 3 skin, 4 hair: picked per person
      // in the shader, moverVS); `aLimb` which limb swings (1, 2 legs; 3, 4 arms).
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
      const pm = new THREE.InstancedMesh(personG, mover(farLayer(new THREE.MeshLambertMaterial({ vertexColors: true }), "cityPeople", kU), "cityPeople4", true), walkers.length);
      place(walkers, pm, [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xecf0f1, 0x34495e, 0x8e44ad, 0xd35400, 0x7f8c8d, 0x16a085, 0xe8d6b5]);
      // (Look-and-feel pass 3, 2026-12-04: they were two boxes.) The same
      // coupe as the car you can drive (34-citycar.js), in one piece: the
      // body in its paint (the instance colour), dark glass and tyres by
      // vertex colour; headlights and tail lights picked out in the shader.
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
        const parts = [X(body, 1.74, 0.06, 1), X(gl, 1.56, 0.04, 0.07), X(rf, 1.6, 0.02, 1)];
        for (const z of [1.38, -1.32]) for (const x of [0.84, -0.84]) parts.push(paintV(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12).rotateZ(Math.PI / 2).translate(x, 0.36, z).toNonIndexed(), 0.05));
        for (const z of [1.38, -1.32]) parts.push(paintV(new THREE.BoxGeometry(1.2, 0.5, 0.95).translate(0, 0.55, z).toNonIndexed(), 0.04));
        for (const g of parts) for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
        return mergeGeometries(parts);
      })();
      const carM = mover(farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.5, vertexColors: true }), "cityCars", kU), "cityCars4", false);
      const cm = new THREE.InstancedMesh(carG, carM, cars.length);
      const carCols = [0xd9d9d9, 0x1d1f22, 0x8a1c1c, 0x23415f, 0xb5b5b5, 0x3b5d3a, 0xc9a227, 0x5a5f66, 0xe8e8e8, 0x6b2e1f];
      place(cars, cm, carCols);
      C.walkers = walkers.length;
      C.cars = cars.length;
      // Traffic on the rim road and the outer ring: placed in the shader
      // from a table of each ring's radius and height round the circle.
      const ringCars = (key, radiusAt, heightAt, lanes, count) => {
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
          ra.set([r() * Math.PI * 2, (dir * (14 + r() * 8)) / rad, off], k * 3);
        }
        rg.setAttribute("aRim", new THREE.InstancedBufferAttribute(ra, 3));
        const rm = new THREE.InstancedMesh(rg, ringM, count);
        const col = new THREE.Color();
        for (let k = 0; k < count; k++) rm.setColorAt(k, col.setHex(carCols[k % carCols.length]));
        rm.customDepthMaterial = moverDepth(key, ringVS);
        add(rm, 0);
      };
      const RMID = (RIM.r0 + RIM.r1) / 2;
      ringCars("cityRimCars", () => RMID, hR, [[-5.8, 1], [-2.2, 1], [2.2, -1], [5.8, -1]], 160);
      ringCars("cityRingCars", rO, (a) => H(Math.cos(a) * rO(a), Math.sin(a) * rO(a)), [[-7.5, 1], [-2.5, 1], [2.5, -1], [7.5, -1]], 140);
    }
    // The ground: one big sheet following the lie of the land, painted
    // with the plan (roads, sidewalks, parks, canal, plaza) from a canvas.
    const plan = (() => {
      // (graphics pass: twice as sharp on the high tier, ~0.7 m a pixel)
      const N = Q.density >= 1 ? 4096 : 2048, K = N / (2 * C.R);
      const cv = document.createElement("canvas");
      cv.width = cv.height = N;
      const g = cv.getContext("2d");
      g.fillStyle = "#2c2e32";
      g.fillRect(0, 0, N, N);
      g.setTransform(D.x * K, D.y * K, P.x * K, P.y * K, N / 2, N / 2);
      const disc = (u, v, rad, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(u, v, rad, 0, Math.PI * 2); g.fill(); };
      // the rim: a promenade against the glass, the rim road inside it
      disc(0, 0, C.R, "#a29e95");
      disc(0, 0, C.R - 58, "#2c2e32");
      g.strokeStyle = "#8d8566"; g.lineWidth = 0.6; g.setLineDash([6, 6]);
      g.beginPath(); g.arc(0, 0, C.R - 65, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      // Ground that isn't street (2026-12-03: it was all asphalt, which on
      // the slopes read as huge black slabs): grass, gravel round the
      // Works and the Harbour, paving downtown, with a little mottling.
      {
        const rr = rng(931), STEP = 7;
        const base = { down: [86, 84, 78], plaza: [86, 84, 78], works: [76, 72, 64], harb: [78, 80, 76], park: [58, 76, 42] };
        for (let u = -C.R + 80; u < C.R - 80; u += STEP) for (let v = -C.R + 80; v < C.R - 80; v += STEP) {
          if (Math.hypot(u, v) > C.R - 79) continue;
          const c = base[district(u, v)] || [62, 78, 46];
          const k = 0.9 + rr() * 0.16 + 0.08 * Math.sin(u / 37 + Math.cos(v / 53) * 2);
          g.fillStyle = `rgb(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0})`;
          g.fillRect(u - 0.5, v - 0.5, STEP + 1, STEP + 1);
        }
      }
      // the ring boulevard: sidewalks, road
      {
        const bPath = () => { g.beginPath(); for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.01) { const rr = rD(a); a ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(rr, 0); } };
        g.lineWidth = 36; g.strokeStyle = "#8a867d"; bPath(); g.stroke();
        g.lineWidth = 30; g.strokeStyle = "#2c2e32"; bPath(); g.stroke();
      }
      // every block's street (its half, which meets the next block's)
      g.fillStyle = "#2c2e32";
      for (const b of blocks) {
        const e = b.hx + 3 + b.dd.st / 2, f = b.hy + 3 + b.dd.st / 2;
        g.save(); g.translate(b.u, b.v); g.rotate(b.a); g.fillRect(-e, -f, e * 2, f * 2); g.restore();
      }
      // the outer ring road: sidewalks, four lanes, a double yellow line
      {
        const ringPath = (off) => { g.beginPath(); for (let a = 0; a <= Math.PI * 2 + 0.004; a += 0.004) { const rr = rO(a) + off; a ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(rr, 0); } };
        g.lineWidth = 27; g.strokeStyle = "#8a867d"; ringPath(0); g.stroke();
        g.lineWidth = 20; g.strokeStyle = "#2c2e32"; ringPath(0); g.stroke();
        g.lineWidth = 0.6; g.strokeStyle = "#d9b24a"; ringPath(-0.6); g.stroke(); ringPath(0.6); g.stroke();
        g.setLineDash([3, 3]); g.strokeStyle = "rgba(220,215,200,0.8)"; g.lineWidth = 0.6; ringPath(-5); g.stroke(); ringPath(5); g.stroke(); g.setLineDash([]);
      }
      // the ring boulevard's median
      g.strokeStyle = "#2b4220"; g.lineWidth = 4;
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.01) { const rr = rD(a); a ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(rr, 0); }
      g.stroke();
      // the avenue, Gate to plaza
      g.fillStyle = "#8a867d"; g.fillRect(PLAZA, -AV, C.R - 58 - PLAZA, AV * 2);
      g.fillStyle = "#2c2e32"; g.fillRect(PLAZA, -AV + 4, C.R - 58 - PLAZA, (AV - 4) * 2);
      g.fillStyle = "#2b4220"; g.fillRect(PLAZA, -2.5, C.R - 58 - PLAZA, 5);
      // blocks: a sidewalk, then the lot (tinted by district), or a park
      const tint = { gate: "#5b564d", old: "#6a5040", canal: "#545859", terr: "#5f5c52", works: "#45403b", harb: "#4b5157", down: "#46494d" };
      for (const b of blocks) {
        g.save();
        g.translate(b.u, b.v);
        g.rotate(b.a);
        g.fillStyle = "#8a867d";
        g.fillRect(-b.hx - 3, -b.hy - 3, b.hx * 2 + 6, b.hy * 2 + 6);
        g.fillStyle = b.park ? "#2a3d20" : tint[b.dd.id];
        g.fillRect(-b.hx, -b.hy, b.hx * 2, b.hy * 2);
        // the street's centre line all round (two-lane streets)
        if (b.dd.st >= 9) {
          const e = b.hx + 3 + b.dd.st / 2, f = b.hy + 3 + b.dd.st / 2;
          g.strokeStyle = "rgba(205,190,140,0.75)";
          g.lineWidth = 0.9;
          g.setLineDash([3, 3]);
          g.strokeRect(-e, -f, e * 2, f * 2);
          g.setLineDash([]);
        }
        g.restore();
      }
      // soft shadows where the buildings meet the ground
      g.shadowColor = "rgba(0,0,0,0.55)";
      g.shadowBlur = 5 * (N / 2048);
      for (const l of lots) {
        g.save();
        g.translate(l.u, l.v);
        g.rotate(l.a);
        g.fillStyle = tint[l.dd.id];
        g.fillRect(-l.hx, -l.hy, l.hx * 2, l.hy * 2);
        g.restore();
      }
      g.shadowBlur = 0;
      g.shadowColor = "rgba(0,0,0,0)";
      // the park district: lawns between paths
      for (let k = 0; k < 2600; k++) {
        const r = Math.sqrt((k * 0.6180339) % 1) * (C.R - 90), a = k * 2.39996;
        const u = Math.cos(a) * r, v = Math.sin(a) * r;
        if (district(u, v) === "park" && !reserved(u, v)) disc(u, v, 26, "#2a3d20");
      }
      // the canal: quays, then water
      g.lineJoin = g.lineCap = "round";
      const path = () => { g.beginPath(); CANAL.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); };
      path(); g.strokeStyle = "#6b6760"; g.lineWidth = 40; g.stroke();
      path(); g.strokeStyle = "#1d4a5e"; g.lineWidth = 14; g.stroke();
      // the plaza, in rings
      disc(0, 0, PLAZA, "#7d7a72");
      g.strokeStyle = "#6c6962"; g.lineWidth = 1;
      for (let rr = 12; rr < PLAZA; rr += 12) { g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke(); }
      // the Sky Well in its park
      disc(...WELL.c, WELL.ro + 46, "#8f8a80");
      // the hilltop green, the core's pit, the museum's lawn, the pads
      disc(...HILL.c, 75, "#2a3d20");
      disc(...BOWL.c, 150, "#2a2826");
      g.strokeStyle = "#c06a2a"; g.lineWidth = 3; g.beginPath(); g.arc(...BOWL.c, 80, 0, Math.PI * 2); g.stroke();
      disc(...MUSEUM.c, 90, "#33502a");
      for (const p of PADS) {
        disc(...p, 55, "#4a4c50");
        g.strokeStyle = "#d6b84a"; g.lineWidth = 2; g.beginPath(); g.arc(...p, 46, 0, Math.PI * 2); g.stroke();
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      // Pools of lamplight on the ground, for night (the ground's
      // emissive map, turned up with the dark).
      const lc = document.createElement("canvas");
      lc.width = lc.height = 1024;
      const lg = lc.getContext("2d");
      lg.fillStyle = "#000";
      lg.fillRect(0, 0, 1024, 1024);
      const LK = 1024 / (2 * C.R);
      lg.setTransform(D.x * LK, D.y * LK, P.x * LK, P.y * LK, 512, 512);
      lg.globalCompositeOperation = "lighter";
      const pool = lg.createRadialGradient(0, 0, 0, 0, 0, 13);
      pool.addColorStop(0, "rgba(255,200,130,0.55)");
      pool.addColorStop(1, "rgba(255,200,130,0)");
      lg.fillStyle = pool;
      for (const [u, v] of C.lampPts) { lg.save(); lg.translate(u, v); lg.fillRect(-13, -13, 26, 26); lg.restore(); }
      const lightTex = new THREE.CanvasTexture(lc);
      lightTex.flipY = false;
      lightTex.colorSpace = THREE.SRGBColorSpace;
      return { cv, tex, K, N, lightTex };
    })();
    C.plan = plan;
    C.landmarks = landmarks;
    C.districts = [DOWN, ...DIST];
    C.districtCentres = { down: pol(60, 430), gate: pol(-10, 1050), old: pol(61, 1050), canal: pol(140, 1150), terr: pol(180, 1250), works: pol(240, 1150), harb: pol(286, 1320), park: pol(318, 1250) };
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
        // Holes in the ground: the canal's water, and the rim road's
        // trench where it goes below ground (the tunnel's lid and the
        // water are drawn separately).
        const cxz = CANAL.map(([u, v]) => toXZ(u, v));
        const holeGLSL = `
          float canalD(vec2 p) {
            float best = 1e9;
            ${cxz.slice(0, -1).map(([ax, az], i) => { const [bx, bz] = cxz[i + 1]; return `{ vec2 a = vec2(${ax.toFixed(2)}, ${az.toFixed(2)}), d = vec2(${(bx - ax).toFixed(2)}, ${(bz - az).toFixed(2)}); float k = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); best = min(best, length(p - a - d * k)); }`; }).join("\n")}
            return best;
          }
          bool cityHole(vec2 p) {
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
            // grain up close: two scales of noise, fading out with distance
            float gk = clamp(1.6 - fwidth(vG.x) * 3.0, 0.0, 1.0);
            float n = texture2D(uGrain, vG / 2.3).r * 0.6 + texture2D(uGrain, vG / 0.55).r * 0.4;
            diffuseColor.rgb *= mix(1.0, 0.82 + n * 0.36, gk);
            // (graphics pass, 2026-12-03) Told apart by colour: grass gets
            // lusher and drier patches, roads worn patches, pavements slabs.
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
            // the photo textures (CC0, tex/): asphalt, grass, concrete slabs
            const vec3 LUM = vec3(0.3, 0.59, 0.11);
            float la = dot(texture2D(tAsC, vG / 4.0).rgb, LUM) / 0.471;
            float lg = dot(texture2D(tGrC, vG / 2.2).rgb, LUM) / 0.442;
            float lc = dot(texture2D(tCoC, vG / 2.5).rgb, LUM) / 0.723;
            diffuseColor.rgb *= mix(1.0, la * la, asph * 0.8) * mix(1.0, lg * lg, grassK * 0.9) * mix(1.0, lc * lc, walk * 0.6);
            gAs = asph; gGr = grassK; gWk = walk;
          }`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          {
            // their relief: u along x, v along z, laid on the slope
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
          ` + holeGLSL).replace("#include <clipping_planes_fragment>", `if (length(vG) > ${(C.R - 1).toFixed(1)} || distance(vG, vec2(${wx.toFixed(2)}, ${wz.toFixed(2)})) < ${WELL.ro.toFixed(1)} || cityHole(vG)) discard;
          #include <clipping_planes_fragment>`);
      };
      gM.customProgramCacheKey = () => "cityGround6";
      add(new THREE.Mesh(gg, gM), 0);
    }
    // The deck under the ground (lowered below the bowl, with a hole for
    // the Sky Well) and the saucer hull beneath.
    {
      // (Look-and-feel pass 7, 2026-12-04: from outside the city was a
      // black band on a dark bowl.) The outside's skin: panels, and on the
      // upright walls (the rim, the rings) rows of windows, a few lit by
      // day and many after dark; the underside in radial plates.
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
              totalEmissiveRadiance += vec3(1.0, 0.84, 0.62) * mix(win * lit, 0.35 * upright * (0.04 + 0.22 * uNight), k) * (0.05 + uNight * 0.8); // (averaged when small: it shimmered)
            }`);
        };
        m.customProgramCacheKey = () => key;
        return m;
      };
      const deckM = hullSkin(farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.5, metalness: 0.6 }), "cityDeck", kU), "cityDeckSkin");
      const shp = new THREE.Shape();
      shp.absarc(0, 0, C.R, 0, Math.PI * 2);
      const hole = new THREE.Path();
      hole.absarc(wx, -wz, WELL.ro + 1, 0, Math.PI * 2, true);
      shp.holes.push(hole);
      add(new THREE.Mesh(new THREE.CylinderGeometry(C.R, C.R, 6 * S, 160, 1, true).translate(0, -3 * S, 0), deckM), 0);
      const hullM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.35, metalness: 0.8 }), "cityHull", kU);
      const hPrev = hullM.onBeforeCompile;
      hullM.onBeforeCompile = (sh, rr) => {
        hPrev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vHL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHL = position.xz;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vHL;").replace("#include <clipping_planes_fragment>", `if (distance(vHL, vec2(${wx.toFixed(2)}, ${wz.toFixed(2)})) < ${(WELL.r + 0.5).toFixed(1)}) discard;
          #include <clipping_planes_fragment>`);
      };
      hullSkin(hullM, "cityHull3");
      add(new THREE.Mesh(new THREE.CylinderGeometry(C.R, C.R * 0.32, 130 * S, 160, 1, true).translate(0, -71 * S, 0), hullM), 0);
      add(new THREE.Mesh(new THREE.CircleGeometry(C.R * 0.32, 64).rotateX(Math.PI / 2).translate(0, -136 * S, 0), hullM), 0);
      // Two rings round the rim, with bands of tiny lights.
      const lightsTex = canvasTex(1024, 16, (g, w, h) => {
        const r = rng(903);
        g.fillStyle = "#000";
        g.fillRect(0, 0, w, h);
        // (pass 7: bigger, fewer lights; the fine ones shimmered from afar)
        for (let x = 0; x < w; x += 8) if (r() < 0.55) {
          const v = 170 + r() * 85;
          g.fillStyle = `rgb(${v},${v * 0.93},${v * 0.8})`;
          g.fillRect(x, 5, 5, 6);
        }
      });
      lightsTex.repeat.set(12, 1);
      const ringM = hullSkin(farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.3, metalness: 0.85 }), "cityRing", kU), "cityRingSkin");
      const bandM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffffff, map: lightsTex }), "cityBand", kU);
      for (const [rr, y, hh] of [[C.R + 22 * S, -8 * S, 26 * S], [C.R + 6 * S, -58 * S, 18 * S]]) {
        add(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr - 6 * S, hh, 256, 1, true), ringM), 0).position.y = y;
        add(new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.6 * S, rr - 5.4 * S, hh * 0.35, 256, 1, true), bandM), 0).position.y = y;
        const lip = new THREE.Mesh(new THREE.RingGeometry(C.R - 2, rr, 256).rotateX(-Math.PI / 2), ringM);
        add(lip, 0).position.y = y + hh / 2;
      }
      C.bandM = bandM;
      // The lift vents that hold it up: eight glowing discs round the
      // underside and a ring at its lowest point, breathing slowly.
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
          const v = add(new THREE.Mesh(new THREE.CircleGeometry(95, 40), ventM), 1);
          v.position.copy(dir.clone().multiplyScalar(rho)).setY(coneY(rho)).addScaledVector(n, 2);
          v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        }
        const core = add(new THREE.Mesh(new THREE.CircleGeometry(C.R * 0.26, 64).rotateX(Math.PI / 2), ventM), 1);
        core.position.y = -136 * S - 2;
      }
    }
    // The dome: clear glass, a geodesic web of struts in fine lines,
    // brighter at the rim where you see through more of it.
    {
      const m = new THREE.ShaderMaterial({
        uniforms: { uFarK: kU, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uDoor: { value: C.D } },
        transparent: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `
          uniform float uFarK;
          varying vec3 vP;
          varying vec3 vN;
          varying vec3 vW;
          void main() {
            vP = position;
            vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
            vW = w;
            vN = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uFarK, 1.0);
          }`,
        fragmentShader: `
          uniform float uNight;
          uniform vec3 uSun;
          uniform vec2 uDoor;
          varying vec3 vP;
          varying vec3 vN;
          varying vec3 vW;
          float lines(float v, float n) {
            float f = abs(fract(v * n) - 0.5);
            return 1.0 - smoothstep(0.0, fwidth(v * n) * 1.2, 0.5 - f);
          }
          void main() {
            // the entrance: an opening where the bridge comes in
            if (dot(vP.xz, uDoor) > 0.0 && abs(dot(vP.xz, vec2(-uDoor.y, uDoor.x))) < 18.0 && vP.y < 38.0) discard; // the gatehouse fills it
            vec3 d = normalize(vP);
            float lat = asin(clamp(d.y, -1.0, 1.0)) / 1.5708;
            float lon = atan(d.z, d.x) / 6.2832 + 0.5;
            // a skewed lattice, like a geodesic frame
            float g = max(max(lines(lat, 9.0), lines(lon + lat * 0.35, 24.0)), lines(lon - lat * 0.35, 24.0));
            vec3 toEye = normalize(cameraPosition - vW);
            float fres = pow(1.0 - abs(dot(normalize(vN), toEye)), 3.0);
            float glint = pow(max(dot(reflect(-toEye, normalize(vN)), uSun), 0.0), 60.0);
            vec3 c = mix(vec3(0.75, 0.82, 0.9), vec3(1.0, 0.92, 0.78), uNight);
            float a = 0.035 + fres * 0.35 + g * (0.35 + uNight * 0.15) + glint * 0.8;
            // (the frame lines dimmer after dark since the city got a glow pass: they lit up like neon)
            gl_FragColor = vec4(c * (0.6 - 0.25 * uNight + g * (0.8 - 0.6 * uNight) + glint * 3.0), clamp(a, 0.0, 0.9));
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const dome = add(new THREE.Mesh(new THREE.SphereGeometry(C.R - 3, 160, 64, 0, Math.PI * 2, 0, Math.PI / 2), m), 1);
      C.domeM = m;
      // The pad's beacon (look-and-feel pass 3, 2026-12-04): a soft column
      // of light ~1.6 km up from the landing pad, faint by day, bright at
      // night, slowly breathing, so the way in can be found from the
      // gallery and flown to. (No haze on it: it would add grey light.)
      {
        const beamTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,0.25)"); gr.addColorStop(0.97, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: false });
        const bm = farLayer(new THREE.MeshBasicMaterial({ map: beamTex, color: 0xbfe0ff, transparent: true, opacity: 0.15, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }), "cityBeam", kU);
        bm.blending = THREE.AdditiveBlending;
        const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(6, 1.6, 1600, 24, 1, true).translate(0, 900, 0), bm), 1); // (from 100 m over the pad, narrow at its foot: up close it swallowed the lander)
        const [bx2, bz2] = toXZ(C.R + 118, 0);
        beam.position.set(bx2, 0, bz2);
        C.beamM = bm;
      }
      dome.position.y = 0;
    }
    R.add(root);
    // Sun shadows (graphics pass, 2026-12-03): everything solid casts and
    // takes them, except what the shader moves about (people and cars,
    // whose shadows would stay at their start) and the see-through things.
    // The lobby points its sun's shadow at you while you're in the city.
    for (const p of parts) {
      const m = p.material;
      if (!m || m.isShaderMaterial || m.isMeshBasicMaterial) continue;
      const key = m.customProgramCacheKey?.() ?? "";
      p.receiveShadow = true;
      // (people and cars cast too, through a depth pass moved like them)
      p.castShadow = !m.transparent && (!/People|Cars/.test(key) || !!p.customDepthMaterial);
    }
    // The city's sound (look-and-feel pass 6, 2026-12-04: it was silent):
    // a low traffic hum, a crowd's murmur (busiest downtown, by day), wind
    // when you're up high, and now and then a horn somewhere in the
    // streets or a bell across the roofs. Fades with height and outside.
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
      const inside = r < C.R ? 1 : Math.max(0, 1 - (r - C.R) / 400);
      const ht = csV.y - (r < C.R ? H(u, v) : 0);
      const low = inside * (1 - Math.min(1, Math.max(0, ht) / 260)) * (ht > -60 ? 1 : 0);
      cs.mod += (Math.random() - 0.5) * dt * 2; cs.mod *= Math.exp(-dt * 0.6);
      const downtown = 1 - 0.6 * Math.min(1, Math.max(0, (r - 400) / 800));
      cs.hum.gain.setTargetAtTime(low * 0.22 * (1 - night * 0.35), now, 0.5);
      cs.crowd.gain.setTargetAtTime(low * (1 - Math.min(1, Math.max(0, ht) / 60)) * downtown * (1 - night * 0.7) * (0.03 + cs.mod * 0.015), now, 0.4); // was 0.1: hiss read as rain
      cs.wind.gain.setTargetAtTime(0, now, 0.6); // off: high hiss sounded like constant rain (Steven 12-07)
      // the odd horn, the odd bell
      const pan = (g) => { const p2 = ctx.createStereoPanner(); p2.pan.value = Math.random() * 1.6 - 0.8; g.connect(p2).connect(audio.master); };
      csHorn -= dt;
      if (csHorn < 0) {
        csHorn = 5 + Math.random() * 14;
        if (low > 0.3 && Math.random() < 0.8) {
          const g = ctx.createGain(), lp = ctx.createBiquadFilter(), k = (0.04 + Math.random() * 0.06) * low;
          lp.type = "lowpass"; lp.frequency.value = 1400;
          const f = 330 + Math.random() * 140, len = 0.18 + Math.random() * 0.35;
          for (const m of [1, 1.26]) { const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = f * m; o.connect(lp); o.start(now); o.stop(now + len + 0.05); }
          lp.connect(g);
          g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(k, now + 0.02); g.gain.setValueAtTime(k, now + len); g.gain.linearRampToValueAtTime(0, now + len + 0.04);
          pan(g);
        }
      }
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
    // Real houses in the Old Quarter, streamed in round you (?kit=0: boxes only).
    const kit = /[?&]kit=0/.test(location.search) ? null : kitHouses({
      lots: lots.filter((l) => l.dd.id === "old"), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes: C.setLotBoxes,
    });
    C.kit = kit;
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
        // (Held still: there's a landing pad to stand on now.)
        const d = camera.position.distanceTo(root.position);
        const want = d > C.R + 2500; // close enough to fly in: drawn normally
        if (want !== far) { far = want; setMode(far); }
        kit?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
        C.cityU.uNight.value = nightK;
        C.cityU.uTime.value = t;
        C.cityU.uYou.value.set(me.x - root.position.x, me.z - root.position.z, 0, far ? 0 : 1);
        C.groundM.emissiveIntensity = nightK * 0.25;
        C.beaconM.color.setRGB(1, 0.15, 0.1).multiplyScalar(Math.sin(t * 2.4) > 0.6 ? 2.5 : 0.25);
        C.spireRedM.color.setRGB(1, 0.15, 0.1).multiplyScalar((t % 1.6) < 0.8 ? 3 : 0.15);
        C.lampM.color.setRGB(1, 0.89, 0.69).multiplyScalar(0.25 + nightK * 2.5);
        C.bandM.color.setScalar(0.5 + nightK * 1.1);
        C.fallTex.offset.y = (t * 0.35) % 1;
        for (const l of C.lifts) l.cab.position.y = l.low + (l.top - l.low) * (0.5 - 0.5 * Math.cos(t * l.sp * Math.PI * 2 + l.ph));
        C.tunM.color.setRGB(1, 0.84, 0.63).multiplyScalar(0.8 + nightK * 1.2);
        C.coreM.color.setRGB(1, 0.69, 0.44).multiplyScalar(0.75 + 0.2 * Math.sin(t * 1.7) + nightK * 1.0);
        C.domeM.uniforms.uNight.value = nightK;
        C.ventM.opacity = (0.5 + nightK * 0.35) * (0.82 + 0.18 * Math.sin(t * 1.1));
        citySound(t, Math.min(0.1, Math.max(0, t - (C.lastT ?? t))), nightK);
        C.lastT = t;
        C.beamM.opacity = (0.06 + nightK * 0.3) * (0.85 + 0.15 * Math.sin(t * 0.8));
        if (sunDir) C.domeM.uniforms.uSun.value.copy(sunDir);
      },
    };
  }

  // Several levels: the highest surface under you that you can step
  // onto from where you are (y), else the ground.
  // ---------- The sky city: landing pad, bridge in, walking ----------
  // The pad stands off the rim on the gallery side, above the rings; a
  // bridge runs from it through an opening in the dome, and a ramp takes
  // you down the avenue to street level. Inside, the city's ground is a
  // floor, every building a block you bump into, and a wall round the
  // dome's edge so you can't step off into the sky.
  function buildCityPad(env) {
    const { R, SURF, skyCity, walls } = env;
    const C = skyCity.C;
    const D = C.D, Pv = C.P;
    const UV = (x, z) => [(x - C.x) * D.x + (z - C.z) * D.y, (x - C.x) * Pv.x + (z - C.z) * Pv.y];
    const XZ = (u, v) => [C.x + D.x * u + Pv.x * v, C.z + D.y * u + Pv.y * v];
    const Y = C.y + 28; // above the rings
    const half = 17, padU = C.R + 118, BW = 3.5, rampU0 = C.R - 310, rampU1 = C.R - 30;
    const [x, z] = XZ(padU, 0);
    const rot = Math.atan2(-D.y, D.x);
    const padM = new THREE.MeshStandardMaterial({ color: 0x3a3d43, roughness: 0.7, metalness: 0.4 });
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
    const add = (m) => { m.frustumCulled = false; m.userData.keep = true; m.rotation.y = rot; R.add(m); return m; };
    const box = (u0, u1, v0, v1, y0, y1, m) => {
      const [cx, cz] = XZ((u0 + u1) / 2, (v0 + v1) / 2);
      const o = add(new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), m));
      o.position.set(cx, (y0 + y1) / 2, cz);
      return o;
    };
    // (Look-and-feel pass, 2026-12-03, Steven: "work on the lander and the
    // gate, enhance the look and feel of everything". It was a grey box in
    // the dome's wall, a dark slab and a plank.) The Gate is now a portal
    // framing the dome's opening: two tall tapered pylons with lit strips,
    // a lintel carrying the city's name and a lit ring; the bridge hangs
    // from the pylon heads on fans of cables, a deck with lit edges and
    // glass rails; the pad is a painted landing deck on a braced frame
    // down to the hull, edge lights, a small control cabin and a windsock.
    // The lights come up after dark (onBeforeRender on the pad).
    const metalM = new THREE.MeshStandardMaterial({ color: 0x6f747b, roughness: 0.35, metalness: 0.85 });
    const stoneM = new THREE.MeshStandardMaterial({ color: 0xbdb6a8, roughness: 0.8, metalness: 0.05 });
    const darkM = new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: 0.6, metalness: 0.5 });
    const railM = new THREE.MeshStandardMaterial({ color: 0x9fc3d0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false });
    const cabinGlassM = new THREE.MeshStandardMaterial({ color: 0x1a2a33, roughness: 0.1, metalness: 0.5, emissive: 0xffc98a, emissiveIntensity: 0 });
    const blueM = new THREE.MeshBasicMaterial({ color: 0x8fc8ff, toneMapped: false });
    // a rod between two points given as [u, v, y]
    const rodG = new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0);
    const rodAt = (a, b, r, m) => {
      const [ax, az] = XZ(a[0], a[1]), [bx, bz] = XZ(b[0], b[1]);
      const A = new THREE.Vector3(ax, a[2], az), B = new THREE.Vector3(bx, b[2], bz), d = B.clone().sub(A);
      const o = new THREE.Mesh(rodG, m);
      o.frustumCulled = false;
      o.userData.keep = true;
      o.position.copy(A);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      o.scale.set(r, d.length(), r);
      o.castShadow = true;
      R.add(o);
      return o;
    };
    // The pad's deck, painted: panels, a yellow border, the touchdown ring
    // and its ticks, chevrons toward the bridge, the pad's name.
    const deckTex = (() => {
      const N = 1024, cv = document.createElement("canvas");
      cv.width = cv.height = N;
      const g = cv.getContext("2d");
      g.fillStyle = "#3b3f45";
      g.fillRect(0, 0, N, N);
      const r = rng(4411);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 52 + r() * 12; g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
      g.strokeStyle = "#e0b43a"; g.lineWidth = 18; g.strokeRect(30, 30, N - 60, N - 60);
      g.strokeStyle = "#f2efe6"; g.lineWidth = 22; g.beginPath(); g.arc(N / 2, N / 2, 300, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 10; g.beginPath(); g.arc(N / 2, N / 2, 250, 0, Math.PI * 2); g.stroke();
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.moveTo(N / 2 + Math.cos(a) * 320, N / 2 + Math.sin(a) * 320); g.lineTo(N / 2 + Math.cos(a) * 360, N / 2 + Math.sin(a) * 360); g.stroke(); }
      g.fillStyle = "#e0b43a";
      for (let k = 0; k < 3; k++) { const x = 80 + k * 60; g.beginPath(); g.moveTo(x + 58, N / 2 - 70); g.lineTo(x + 18, N / 2); g.lineTo(x + 58, N / 2 + 70); g.lineTo(x + 40, N / 2 + 70); g.lineTo(x, N / 2); g.lineTo(x + 40, N / 2 - 70); g.fill(); } // pointing to the bridge
      g.fillStyle = "#f2efe6"; g.font = "bold 120px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("1", N / 2, N / 2);
      g.font = "bold 44px system-ui, sans-serif"; g.fillText("SKY CITY · GATE PAD", N / 2, N - 90);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    })();
    const deckM = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.75, metalness: 0.2 });
    // the deck (its painted top facing up, the chevrons toward the bridge)
    box(padU - half, padU + half, -half, half, Y - 1.2, Y - 0.02, darkM);
    {
      const [cx, cz] = XZ(padU, 0);
      const top = add(new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2).rotateX(-Math.PI / 2), deckM));
      top.position.set(cx, Y, cz);
      top.receiveShadow = true;
    }
    // a lit band round its edge, and the frame under it down to the hull
    for (const [u0, u1, v0, v1] of [[padU - half, padU + half, -half - 0.3, -half], [padU - half, padU + half, half, half + 0.3], [padU + half, padU + half + 0.3, -half - 0.3, half + 0.3]]) box(u0, u1, v0, v1, Y - 0.9, Y - 0.6, glowM);
    for (const [du, dv] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      rodAt([padU + du * (half - 2), dv * (half - 2), Y - 1.2], [C.R + 0.5, dv * (half + 14), C.y - 18], 0.55, metalM); // (into the deck's rim)
      rodAt([padU + du * (half - 2), dv * (half - 2), Y - 1.2], [padU, 0, Y - 18], 0.35, metalM);
    }
    rodAt([padU, 0, Y - 18], [C.R + 0.5, 0, C.y - 22], 0.8, metalM);
    // light posts round the deck, blue-white
    // (pass 8: each its own material, so they can chase in toward the
    // touchdown ring when the lander comes in; see `approach` below)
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
    // the touchdown ring's glow, and four floodlight pools on the deck at night
    const ringGlowM = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    {
      const rg2 = add(new THREE.Mesh(new THREE.RingGeometry(8.6, 10.2, 64).rotateX(-Math.PI / 2), ringGlowM));
      const [cx2, cz2] = XZ(padU, 0);
      rg2.position.set(cx2, Y + 0.04, cz2);
    }
    const poolM = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff0d8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (const [du, dv] of [[-half + 3, -half + 3], [-half + 3, half - 3], [half - 3, -half + 3], [half - 7, half - 7]]) {
      const [fx, fz] = XZ(padU + du, dv);
      box(padU + du - 0.08, padU + du + 0.08, dv - 0.08, dv + 0.08, Y, Y + 7, metalM);
      const head = add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.4), glowM));
      head.position.set(fx, Y + 7.05, fz);
      const pool = add(new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), poolM));
      pool.position.set(fx, Y + 0.05, fz);
    }
    // the control cabin on its corner, and a windsock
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
      sock.onBeforeRender = () => {
        const t = performance.now() / 1000;
        sock.rotation.set(0, rot + 2.2 + Math.sin(t * 0.7) * 0.25, -0.25 + Math.sin(t * 2.3) * 0.08);
      };
    }
    // The bridge: a deck with a darker belly, girders, lit edges, glass rails
    // on posts, lamps along it.
    box(rampU1, padU - half, -BW, BW, Y - 1.4, Y - 0.02, darkM);
    {
      const len = rampU1 - rampU0, drop = Y - C.y;
      const o = add(new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(len, drop), 0.8, BW * 2), padM));
      const [cx, cz] = XZ((rampU0 + rampU1) / 2, 0);
      o.position.set(cx, C.y + drop / 2 - 0.4, cz);
      o.rotation.set(0, rot, Math.atan2(drop, len));
    }
    {
      // (the rim road's surface: lanes across the width, repeating along)
      const lenB = padU - half - rampU1, map = C.roadTex.clone();
      map.needsUpdate = true;
      map.repeat.set(1, lenB / 32);
      const deck = add(new THREE.Mesh(new THREE.PlaneGeometry(BW * 2, lenB).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.85 })));
      const [cx, cz] = XZ((rampU1 + padU - half) / 2, 0);
      deck.receiveShadow = true;
      deck.position.set(cx, Y + 0.01, cz);
    }
    for (const sgn of [-1, 1]) {
      box(rampU1, padU - half, sgn * (BW - 0.5) - 0.25, sgn * (BW - 0.5) + 0.25, Y - 2.6, Y - 1.4, metalM); // girders
      box(rampU1, padU - half, sgn * BW - 0.15, sgn * BW + 0.15, Y - 0.02, Y + 0.12, metalM); // kerbs
      box(rampU1, padU - half, sgn * BW - 0.03, sgn * BW + 0.03, Y + 0.12, Y + 1.05, railM); // glass rails
      box(rampU1, padU - half, sgn * BW - 0.05, sgn * BW + 0.05, Y + 1.05, Y + 1.12, metalM); // handrail
      box(rampU1, padU - half, sgn * BW - 0.2, sgn * BW + 0.2, Y - 0.25, Y - 0.12, glowM); // lit edge
      for (let u = rampU1 + 6; u < padU - half; u += 12) {
        box(u - 0.06, u + 0.06, sgn * BW - 0.06, sgn * BW + 0.06, Y, Y + 4.2, metalM);
        const [lx, lz] = XZ(u, sgn * (BW - 0.6));
        const lamp = add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.9), glowM));
        lamp.position.set(lx, Y + 4.15, lz);
        lamp.rotation.y = rot;
      }
    }
    // The portal: two tapered pylons framing the dome's opening (36 m
    // across, 38 m up from the city floor), a lintel with the city's name
    // and a lit ring, strips of light up the pylons' inner faces.
    const PY = { u: C.R - 7, v: 21, top: C.y + 58, foot: C.y - 14 };
    for (const sgn of [-1, 1]) {
      const g = new THREE.CylinderGeometry(2.2, 3.6, PY.top - PY.foot, 4, 1).rotateY(Math.PI / 4);
      const p = add(new THREE.Mesh(g, stoneM));
      const [px, pz] = XZ(PY.u, sgn * PY.v);
      p.position.set(px, (PY.top + PY.foot) / 2, pz);
      p.castShadow = true;
      // its cap and the cable saddle
      const cap = add(new THREE.Mesh(new THREE.ConeGeometry(2.4, 4, 4).rotateY(Math.PI / 4), metalM));
      cap.position.set(px, PY.top + 2, pz);
      // light strips up the inner face
      for (const du of [-1.1, 1.1]) box(PY.u + du - 0.12, PY.u + du + 0.12, sgn * (PY.v - 2.6) - 0.15, sgn * (PY.v - 2.6) + 0.15, C.y + 2, PY.top - 3, glowM);
    }
    box(PY.u - 2, PY.u + 2, -PY.v, PY.v, C.y + 38, C.y + 45, stoneM);
    box(PY.u - 2.1, PY.u + 2.1, -PY.v, PY.v, C.y + 37.6, C.y + 38, glowM);
    {
      // the name, lit, on both faces of the lintel
      const nameTex = canvasTex(1024, 128, (g, w, h) => {
        g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#ffe3b0"; g.font = "600 84px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText("S K Y   C I T Y", w / 2, h / 2 + 4);
      }, { repeat: false });
      const nameM = new THREE.MeshBasicMaterial({ map: nameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      for (const s of [1, -1]) {
        const n = add(new THREE.Mesh(new THREE.PlaneGeometry(26, 3.2), nameM));
        const [nx, nz] = XZ(PY.u + s * 2.05, 0);
        n.position.set(nx, C.y + 41.5, nz);
        n.rotation.y = rot + (s > 0 ? Math.PI / 2 : -Math.PI / 2);
      }
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 10, 48), glowM));
      const [rx, rz] = XZ(PY.u, 0);
      ring.position.set(rx, C.y + 49.5, rz);
      ring.rotation.y = rot + Math.PI / 2;
      box(PY.u - 0.4, PY.u + 0.4, -0.4, 0.4, C.y + 45, C.y + 46.5, stoneM);
    }
    // the sill: the city's wall under the bridge, between the pylons
    box(C.R - 16, C.R + 2, -PY.v + 2, PY.v - 2, C.y - 2, Y - 1.4, darkM);
    for (const y of [C.y + 6, C.y + 14, C.y + 22]) box(C.R - 16.2, C.R + 2.2, -PY.v + 2, PY.v - 2, y, y + 0.35, glowM);
    // the cables: from each pylon head, a fan down to the deck's edge, out
    // over the bridge and a few back over the ramp
    {
      const ends = [];
      for (let k = 1; k <= 9; k++) ends.push(C.R + 2 + k * ((padU - half - C.R - 4) / 9));
      for (let k = 1; k <= 3; k++) ends.push(rampU1 - k * 12);
      for (const sgn of [-1, 1]) for (const u of ends) rodAt([PY.u, sgn * (PY.v - 1), PY.top - 2.5 - Math.abs(u - PY.u) * 0.02], [u, sgn * (BW + 0.1), Y + (u < rampU1 ? -((rampU1 - u) / (rampU1 - rampU0)) * (Y - C.y) : 0) + 1.1], 0.06, metalM);
    }
    // After dark: the lit parts brighter, the cabin's windows warm.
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
        // the lander coming in (0..1) chases the edge lights in toward the
        // ring and lights it; on the pad they all go steady green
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
    // Floors.
    SURF.push((px, pz) => {
      const [u, v] = UV(px, pz);
      if (Math.abs(u - padU) < half && Math.abs(v) < half) return Y;
      if (Math.abs(v) < BW && u >= rampU1 && u < padU) return Y;
      if (Math.abs(v) < BW && u >= rampU0 && u < rampU1) return C.y + ((u - rampU0) / (rampU1 - rampU0)) * (Y - C.y);
      if (u * u + v * v < (C.R - 4) * (C.R - 4)) {
        if (C.canalD(u, v) < C.canalW) return null; // the canal: its own floor below
        if (C.inRim(u, v)) { const h = C.hR(Math.atan2(v, u)); if (h < -0.3 && h > -5.5) return null; } // the open trench at the tunnel's mouths
        return C.y + C.H(u, v);
      }
      return null;
    });
    SURF.push((px, pz) => {
      const [u, v] = UV(px, pz);
      if (C.inRim(u, v)) return C.y + C.hR(Math.atan2(v, u)); // the rim road
      if (C.canalD(u, v) < C.canalW) return C.y - 2.2; // in the canal
      return null;
    });
    SURF.push((px, pz) => {
      const [u, v] = UV(px, pz);
      for (const b of C.bridges) {
        const du = u - b.u, dv = v - b.v, x = du * Math.cos(b.a) + dv * Math.sin(b.a), y = -du * Math.sin(b.a) + dv * Math.cos(b.a);
        if (Math.abs(x) < b.hx && Math.abs(y) < b.hy) return C.y + 0.35;
      }
      return null;
    });
    // Walls: the pad's and bridge's edges, the ramp's sides, the dome's
    // edge (bar the way in), every building.
    const W = (u0, v0, u1, v1, y0, y1) => { const [ax, az] = XZ(u0, v0), [bx, bz] = XZ(u1, v1); walls.push([ax, az, bx, bz, y0, y1]); };
    W(padU - half, -half, padU + half, -half, Y - 2, Y + 4);
    W(padU - half, half, padU + half, half, Y - 2, Y + 4);
    W(padU + half, -half, padU + half, half, Y - 2, Y + 4);
    W(padU - half, -half, padU - half, -BW, Y - 2, Y + 4);
    W(padU - half, BW, padU - half, half, Y - 2, Y + 4);
    for (const sgn of [-1, 1]) W(rampU0, sgn * BW, padU - half, sgn * BW, C.y + 1.5, Y + 4);
    for (let k = 0; k < 96; k++) {
      const a0 = (k / 96) * Math.PI * 2, a1 = ((k + 1) / 96) * Math.PI * 2;
      const rr = C.R - 6;
      if (Math.cos((a0 + a1) / 2) > 0.995) continue; // the entrance (closed again below, bar the bridge)
      W(Math.cos(a0) * rr, Math.sin(a0) * rr, Math.cos(a1) * rr, Math.sin(a1) * rr, C.y - 2, C.y + 40);
    }
    {
      const rr = C.R - 6, a1 = (2 * Math.PI) / 96;
      W(Math.cos(a1) * rr, Math.sin(a1) * rr, rr, BW + 0.5, C.y - 2, C.y + 40);
      W(Math.cos(-a1) * rr, Math.sin(-a1) * rr, rr, -BW - 0.5, C.y - 2, C.y + 40);
    }
    for (const [a0, b0, a1, b1, lo, hi] of C.lines) W(a0, b0, a1, b1, C.y + lo, C.y + hi);
    for (const o of C.solid) for (let k = 0; k < o.c.length; k++) {
      const [a, b] = [o.c[k], o.c[(k + 1) % o.c.length]];
      W(a[0], a[1], b[0], b[1], C.y + o.b - 2, C.y + o.t);
    }
    // Where to start (Steven: "start me over there so I can see it"):
    // on the avenue just past the foot of the ramp, looking in.
    const [sx, sz] = XZ(rampU0 - 40, 14);
    const start = { x: sx, z: sz, y: C.y, yaw: Math.atan2(D.x, D.y), pitch: 0.12 };
    // the lobby tells the pad how close the lander is (30-lobby.js)
    const tmpC = new THREE.Color();
    const appr = { k: 0, landed: false };
    return { x, y: Y, z, half, start, approach(k, landed) { appr.k = k; appr.landed = landed; } };
  }
