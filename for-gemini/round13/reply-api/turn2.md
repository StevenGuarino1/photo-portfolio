FILE: 33w-skywell.js (NEW)
```js
// Round 13: The Sky Well District — organic canyon mouth, 3 terraced rim promenades,
// cafés & balconies, 3 walkable bridges (incl. glass skybridge), cantilevered viewing
// platform, multi-tier shaft homes/hanging gardens/stairs/cable lifts/waterfall+mist/birds/
// walkers, and the landmark Well Tower with a walkable 162 m Viewing Apartment + elevator.
function buildSkyWell(ctx) {
  const {
    C, root, add, farLayer, kU, cityU, toXZ, D, P, H, e1, e2, rotFor,
    WELL, wellR, wellMargin, wellPtUV, wellGLSL,
    coneY, coneGLSL, hullClip, seeThrough, ring, rect,
    stoneM, CANAL, landmarks,
  } = ctx;

  const DEG = Math.PI / 180;
  const [wx, wz] = toXZ(...WELL.c);
  const SHAFT_OFF = -20; // sheer vertical canyon shaft wall at wellR(a) - 20
  const BOT = -470;
  const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const wellPtXZ = (a, off = 0) => toXZ(...wellPtUV(a, off));
  const shaftR = (a) => wellR(a) + SHAFT_OFF;

  const wellFrame = (a) => {
    const eps = 0.002;
    const p0 = wellPtUV(a - eps, 0), p1 = wellPtUV(a + eps, 0);
    const tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1;
    const tu = tx / tl, tv = ty / tl; // CCW tangent
    return { tu, tv, inU: -tv, inV: tu }; // inU/inV points inward toward the void
  };

  const safeMerge = (geos) => {
    if (!geos.length) return null;
    const list = [];
    let hasUV = true, hasCol = true;
    for (const g0 of geos) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) hasUV = false;
      if (!g.attributes.color) hasCol = false;
      list.push(g);
    }
    for (const g of list) {
      for (const k of Object.keys(g.attributes)) {
        if (k === "position" || k === "normal") continue;
        if (k === "uv" && hasUV) continue;
        if (k === "color" && hasCol) continue;
        g.deleteAttribute(k);
      }
    }
    return mergeGeometries(list);
  };

  const stripMeshGeo = (rows, flip = false) => {
    const pos = [], uv = [], idx = [];
    const k = rows[0].length;
    rows.forEach((row, i) => {
      for (const p of row) { pos.push(p[0], p[1], p[2]); uv.push(p[3] ?? 0, p[4] ?? 0); }
      if (i) for (let j = 0; j + 1 < k; j++) {
        const p0 = (i - 1) * k + j, p1 = i * k + j;
        if (flip) idx.push(p0, p0 + 1, p1, p0 + 1, p1 + 1, p1);
        else idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  const segBox = (out, u0, v0, y0, u1, v1, y1, w, h) => {
    const [xa, za] = toXZ(u0, v0), [xb, zb] = toXZ(u1, v1);
    const len = Math.hypot(xb - xa, y1 - y0, zb - za);
    if (len < 0.05) return;
    const o = new THREE.Object3D();
    o.position.set((xa + xb) * 0.5, (y0 + y1) * 0.5, (za + zb) * 0.5);
    o.lookAt(xb, y1, zb);
    o.updateMatrix();
    out.push(new THREE.BoxGeometry(w, h, len + 0.06).applyMatrix4(o.matrix));
  };

  // Shared materials (farLayer + kU)
  const pavM = farLayer(new THREE.MeshStandardMaterial({ color: 0xc8bfb0, roughness: 0.86, metalness: 0.04 }), "wellPav", kU);
  const deckWoodM = farLayer(new THREE.MeshStandardMaterial({ color: 0x9b7754, roughness: 0.78, metalness: 0.05 }), "wellWood", kU);
  const darkSteelM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2c323a, roughness: 0.36, metalness: 0.82 }), "wellSteel", kU);
  const bronzeM = farLayer(new THREE.MeshStandardMaterial({ color: 0x8f7450, roughness: 0.32, metalness: 0.78 }), "wellBronze", kU);
  const railGlassM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xbfe2f2, opacity: 0.22, side: THREE.DoubleSide }), "wellRailGlass", kU));
  const walkGlassM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xcce9f7, opacity: 0.26, side: THREE.DoubleSide }), "wellWalkGlass", kU));
  const aptGlassM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xd0ebf8, opacity: 0.10, side: THREE.DoubleSide }), "wellAptGlass", kU));
  const warmGlowM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe0ad }), "wellWarmGlow", kU);
  const trimGlowM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffd28c, side: THREE.DoubleSide }), "wellTrimGlow", kU);
  const canopyGlowM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff0cc }), "wellCanopyGlow", kU);

  // LOD groups (kept inside city root; child meshes registered in `parts` via add(mesh, order, grp))
  const detailGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  root.add(detailGroup, interiorGroup);

  const [cLastU, cLastV] = CANAL[CANAL.length - 1];
  const canalA = Math.atan2(cLastV - WELL.c[1], cLastU - WELL.c[0]);
  const TOWER_A = 126 * DEG;
  const PIER_A = 96 * DEG;
  const STAIRS = [4, 52, 110, 146, 198, 268].map((d) => d * DEG);
  const BRIDGES_DEF = [
    { name: "Glass Skybridge",       a0: 158 * DEG, a1: 234 * DEG, off: -2.0,  y0: 0.10,  arch: 11.5, width: 7.4, glass: true,  tier: 0 },
    { name: "Canal Overlook Bridge", a0: -70 * DEG, a1: -14 * DEG, off: -2.0,  y0: 0.12,  arch: 1.8,  width: 6.4, glass: false, tier: 0 },
    { name: "Lower Canyon Bridge",   a0:  18 * DEG, a1:  82 * DEG, off: -19.5, y0: -7.15, arch: 1.4,  width: 5.8, glass: false, tier: 2 },
  ];

  C.wellSurfs = [];
  const wellWalkers = [];

  // 1. ORGANIC CANYON SHAFT WALL + SUBTLE BOTTOM ATMOSPHERIC GLASS SEAL
  {
    const N = 180, topY = -7.2;
    const pos = [], nrm = [], arc = [], idx = [];
    let accArc = 0, prevU = 0, prevV = 0;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const [u, v] = wellPtUV(a, SHAFT_OFF);
      if (i > 0) accArc += Math.hypot(u - prevU, v - prevV);
      prevU = u; prevV = v;
      const [x, z] = toXZ(u, v);
      const { inU, inV } = wellFrame(a);
      const [nx, nz] = toXZ(inU, inV);
      pos.push(x, topY, z, x, BOT, z);
      nrm.push(nx, 0, nz, nx, 0, nz);
      arc.push(accArc, accArc);
      if (i > 0) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    sg.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    sg.setAttribute("aArc", new THREE.Float32BufferAttribute(arc, 1));
    sg.setIndex(idx);

    const shaftMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.06, side: THREE.DoubleSide }), "cityShaftHomesOrg", kU);
    const prevC = shaftMat.onBeforeCompile;
    shaftMat.onBeforeCompile = (sh, rr) => {
      prevC(sh, rr);
      Object.assign(sh.uniforms, cityU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aArc;\nvarying vec3 vHW;\nvarying float vArc;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHW = transformed;\nvArc = aArc;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
varying vec3 vHW;
varying float vArc;
uniform float uNight;
${coneGLSL}
float hH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
        .replace("#include <clipping_planes_fragment>", `if (vHW.y < coneY(length(vHW.xz))) discard;
#include <clipping_planes_fragment>`)
        .replace("#include <color_fragment>", `#include <color_fragment>
float fl = (vHW.y - (${topY.toFixed(2)})) / 3.6, bay = vArc / 3.0;
float fy = fract(fl), fx = fract(bay);
float tier = floor((${topY.toFixed(2)} - vHW.y) / 18.0);
float hw = 2.0 + floor(hH(vec3(floor(bay / 3.0), tier, 1.0)) * 3.0);
float hid = floor(bay / hw);
float tone = hH(vec3(hid, tier, 2.0));
vec3 wallC = mix(mix(vec3(0.86, 0.79, 0.68), vec3(0.73, 0.50, 0.37), step(0.45, tone)), vec3(0.60, 0.68, 0.73), step(0.80, tone));
float seam = 1.0 - step(0.045, fract(bay / hw));
float win = step(0.20, fx) * step(fx, 0.80) * step(0.26, fy) * step(fy, 0.82);
float slab = 1.0 - step(0.08, fy);
float aa = clamp(max(fwidth(fl), fwidth(bay)) * 1.2 - 0.18, 0.0, 1.0);
win = mix(win, 0.42, aa);
slab = mix(slab, 0.08, aa);
float depthAO = 0.68 + 0.32 * smoothstep(-340.0, -10.0, vHW.y);
diffuseColor.rgb = wallC * depthAO;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.07, 0.09), win);
diffuseColor.rgb = mix(diffuseColor.rgb, wallC * 0.48 * depthAO, max(slab, seam * (1.0 - aa)));
float lit = step(hH(vec3(floor(bay), floor(fl), 5.0)), 0.32 + 0.52 * uNight);
vec3 glow = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.88, 0.64), hH(vec3(floor(bay), floor(fl), 6.0)));
vec3 hEm = glow * win * lit * (0.06 + uNight * 0.78);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.14, win);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += hEm;");
    };
    shaftMat.customProgramCacheKey = () => "cityShaftHomesOrg1";
    add(new THREE.Mesh(sg, shaftMat), 0);

    // Subtle atmospheric glass membrane sealing the underside hull opening
    const capPos = [wx, coneY(Math.hypot(wx, wz)) + 1.5, wz], capIdx = [];
    for (let i = 0; i <= N; i++) {
      const [x, z] = wellPtXZ((i / N) * Math.PI * 2, SHAFT_OFF + 1);
      capPos.push(x, coneY(Math.hypot(x, z)) + 1.5, z);
      if (i > 0) capIdx.push(0, i + 1, i);
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute("position", new THREE.Float32BufferAttribute(capPos, 3));
    cg.setIndex(capIdx);
    cg.computeVertexNormals();
    add(new THREE.Mesh(cg, seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xbfe0f0, opacity: 0.05, side: THREE.DoubleSide }), "cityWellGlassOrg", kU))), 1);
  }

  // 2. TERRACED RIM PROMENADES (3 WALKABLE TIERS + 6 GRAND STAIRS + CLEAR RAILINGS)
  const TIERS = [
    { y: 0.05,  oOut: 3.6,   oIn: -4.0,  wallBot: -3.8 },
    { y: -3.6,  oOut: -4.0,  oIn: -12.0, wallBot: -7.4 },
    { y: -7.2,  oOut: -12.0, oIn: -20.0, wallBot: -9.0 },
  ];
  {
    const N = 180;
    const deckGeos = [], woodGeos = [], wallGeos = [], railMetalG = [], railGlassG = [], glowStripG = [];
    const hasGap = (ti, a) => {
      if (Math.abs(angDiff(a, canalA)) < 0.05) return true;
      for (const b of BRIDGES_DEF) if (b.tier === ti && (Math.abs(angDiff(a, b.a0)) < 0.022 || Math.abs(angDiff(a, b.a1)) < 0.022)) return true;
      if (ti === 0 && Math.abs(angDiff(a, PIER_A)) < 0.024) return true;
      if (ti === 0) for (const sa of STAIRS) if (Math.abs(angDiff(a, sa)) < 0.030) return true;
      if (ti === 1) for (const sa of STAIRS) if (Math.abs(angDiff(a, sa + 0.068)) < 0.030) return true;
      return false;
    };

    TIERS.forEach((tr, ti) => {
      const topRows = [], faceRows = [], glowRows = [];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const [xo, zo] = wellPtXZ(a, tr.oOut), [xi, zi] = wellPtXZ(a, tr.oIn), [xg, zg] = wellPtXZ(a, tr.oIn + 0.35);
        topRows.push([[xo, tr.y, zo, i * 0.4, 0], [xi, tr.y, zi, i * 0.4, 1]]);
        faceRows.push([[xi, tr.y, zi, i * 0.4, 0], [xi, tr.wallBot, zi, i * 0.4, 1]]);
        glowRows.push([[xi, tr.y - 0.14, zi, 0, 0], [xg, tr.y - 0.24, zg, 1, 0]]);
      }
      (ti === 1 ? woodGeos : deckGeos).push(stripMeshGeo(topRows, true));
      wallGeos.push(stripMeshGeo(faceRows, true));
      glowStripG.push(stripMeshGeo(glowRows, true));

      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
        if (hasGap(ti, (a0 + a1) * 0.5)) continue;
        const rOff = tr.oIn + 0.25;
        const [u0, v0] = wellPtUV(a0, rOff), [u1, v1] = wellPtUV(a1, rOff);
        C.lines.push([u0, v0, u1, v1, tr.y - 1.2, tr.y + 1.5]);
        segBox(railMetalG, u0, v0, tr.y + 1.12, u1, v1, tr.y + 1.12, 0.09, 0.07);
        segBox(railMetalG, u0, v0, tr.y + 0.07, u1, v1, tr.y + 0.07, 0.14, 0.14);
        segBox(railGlassG, u0, v0, tr.y + 0.60, u1, v1, tr.y + 0.60, 0.04, 0.96);
        if (i % 2 === 0) {
          const [px, pz] = toXZ(u0, v0);
          railMetalG.push(new THREE.BoxGeometry(0.08, 1.14, 0.08).translate(px, tr.y + 0.57, pz));
        }
      }
    });

    const stairDefs = [];
    for (const sa of STAIRS) {
      for (const fl of [
        { aStart: sa - 0.025, aEnd: sa + 0.025, yStart: 0.05, yEnd: -3.6, oIn: -7.5, oOut: -3.7 },
        { aStart: sa + 0.043, aEnd: sa + 0.093, yStart: -3.6, yEnd: -7.2, oIn: -15.5, oOut: -11.7 },
      ]) {
        stairDefs.push(fl);
        const steps = 12;
        for (let k = 0; k < steps; k++) {
          const t0 = k / steps, t1 = (k + 1) / steps;
          const aa = fl.aStart + (fl.aEnd - fl.aStart) * t0, ab = fl.aStart + (fl.aEnd - fl.aStart) * t1;
          const ya = fl.yStart + (fl.yEnd - fl.yStart) * t0, yb = fl.yStart + (fl.yEnd - fl.yStart) * t1;
          const p00 = wellPtXZ(aa, fl.oOut), p01 = wellPtXZ(aa, fl.oIn), p10 = wellPtXZ(ab, fl.oOut), p11 = wellPtXZ(ab, fl.oIn);
          deckGeos.push(stripMeshGeo([[[p00[0], ya, p00[1], 0, 0], [p01[0], ya, p01[1], 1, 0]], [[p10[0], yb, p10[1], 0, 1], [p11[0], yb, p11[1], 1, 1]]], true));
          const [ru0, rv0] = wellPtUV(aa, fl.oIn + 0.15), [ru1, rv1] = wellPtUV(ab, fl.oIn + 0.15);
          segBox(railMetalG, ru0, rv0, ya + 1.05, ru1, rv1, yb + 1.05, 0.08, 0.07);
          C.lines.push([ru0, rv0, ru1, rv1, Math.min(ya, yb) - 0.6, Math.max(ya, yb) + 1.3]);
        }
      }
    }

    add(new THREE.Mesh(safeMerge(deckGeos), pavM), 0);
    add(new THREE.Mesh(safeMerge(woodGeos), deckWoodM), 0);
    add(new THREE.Mesh(safeMerge(wallGeos), stoneM), 0);
    add(new THREE.Mesh(safeMerge(railMetalG), darkSteelM), 0);
    add(new THREE.Mesh(safeMerge(railGlassG), railGlassM), 1);
    add(new THREE.Mesh(safeMerge(glowStripG), trimGlowM), 0);

    const stairY = (flFilter, u, v) => {
      const du = u - WELL.c[0], dv = v - WELL.c[1], a = Math.atan2(dv, du), off = Math.hypot(du, dv) - wellR(a);
      for (const fl of stairDefs) {
        if ((flFilter === 0) !== (fl.yStart > -1)) continue;
        if (off >= fl.oIn - 0.4 && off <= fl.oOut + 0.4) {
          const da = angDiff(a, fl.aStart), span = fl.aEnd - fl.aStart;
          if (da >= -0.004 && da <= span + 0.004) return fl.yStart + (fl.yEnd - fl.yStart) * Math.min(1, Math.max(0, da / span));
        }
      }
      return null;
    };
    C.wellSurfs.push((u, v) => { const s = stairY(0, u, v); if (s != null) return s; const o = wellMargin(u, v); return o >= -4.2 && o <= 4.0 ? 0.05 : null; });
    C.wellSurfs.push((u, v) => { const s = stairY(1, u, v); if (s != null) return s; const o = wellMargin(u, v); return o >= -12.2 && o <= -3.8 ? -3.6 : null; });
    C.wellSurfs.push((u, v) => { const o = wellMargin(u, v); return o >= -20.2 && o <= -11.8 ? -7.2 : null; });

    const rW = rng(1301);
    for (const [oMid, wy, cnt] of [[9.5, 0.05, 85], [-1.5, 0.05, 85], [-8.0, -3.6, 80], [-16.0, -7.2, 75]]) {
      for (let k = 0; k < cnt; k++) {
        const a0 = (k / cnt) * Math.PI * 2 + rW() * 0.03;
        if (Math.abs(angDiff(a0, canalA)) < 0.07 || (oMid > 4 && Math.abs(angDiff(a0, TOWER_A)) < 0.09)) continue;
        const da = 18 / wellR(a0);
        const A = wellPtUV(a0, oMid + (rW() - 0.5) * 3.0), B = wellPtUV(a0 + da, oMid + (rW() - 0.5) * 3.0);
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]), sgn = rW() < 0.5 ? 1 : -1;
        const [su, sv] = sgn > 0 ? A : B;
        wellWalkers.push({ u: su, v: sv, du: ((B[0] - A[0]) / len) * sgn, dv: ((B[1] - A[1]) / len) * sgn, y: wy, len, sp: 0.9 + rW() * 0.55, ph: rW() * 200, c: rW() });
      }
    }
  }

  // 3. THREE WALKABLE BRIDGES (INCL. GLASS SKYBRIDGE) + CANTILEVERED VIEWING PLATFORM
  {
    const bSolidG = [], bSteelG = [], bGlassDeckG = [], bGlassRailG = [], bGlowG = [];
    const rB = rng(1307);
    for (const b of BRIDGES_DEF) {
      const A = wellPtUV(b.a0, b.off), B = wellPtUV(b.a1, b.off);
      const du = B[0] - A[0], dv = B[1] - A[1], span = Math.hypot(du, dv);
      const midU = (A[0] + B[0]) * 0.5, midV = (A[1] + B[1]) * 0.5, ang = Math.atan2(dv, du);
      const [f1, f2] = [e1(ang), e2(ang)], hw = b.width * 0.5, SEGS = 28;
      const yAt = (t) => b.y0 + Math.sin(Math.PI * t) * b.arch;
      const pt = (lx, lz) => [midU + f1[0] * lx + f2[0] * lz, midV + f1[1] * lx + f2[1] * lz];

      const deckRows = [];
      for (let i = 0; i <= SEGS; i++) {
        const t = i / SEGS, lx = (t - 0.5) * (span + 4.0), y = yAt(Math.min(1, Math.max(0, t)));
        const [xl, zl] = toXZ(...pt(lx, -hw)), [xr, zr] = toXZ(...pt(lx, hw));
        deckRows.push([[xl, y, zl, t * 24, 0], [xr, y, zr, t * 24, 1]]);
      }
      (b.glass ? bGlassDeckG : bSolidG).push(stripMeshGeo(deckRows, true));

      for (let i = 0; i < SEGS; i++) {
        const t0 = i / SEGS, t1 = (i + 1) / SEGS;
        const lx0 = (t0 - 0.5) * (span + 4.0), lx1 = (t1 - 0.5) * (span + 4.0);
        const y0 = yAt(t0), y1 = yAt(t1);
        for (const sgn of [-1, 1]) {
          const [u0, v0] = pt(lx0, sgn * hw), [u1, v1] = pt(lx1, sgn * hw);
          segBox(bSteelG, u0, v0, y0 - 0.35, u1, v1, y1 - 0.35, 0.36, 0.72);
          segBox(bSteelG, u0, v0, y0 + 1.15, u1, v1, y1 + 1.15, 0.10, 0.08);
          segBox(bGlassRailG, u0, v0, y0 + 0.62, u1, v1, y1 + 0.62, 0.04, 0.98);
          segBox(bGlowG, u0, v0, y0 - 0.06, u1, v1, y1 - 0.06, 0.12, 0.12);
          C.lines.push([u0, v0, u1, v1, Math.min(y0, y1) - 1.0, Math.max(y0, y1) + 1.6]);
          if (b.glass) {
            const ay0 = y0 + 1.5 + Math.sin(Math.PI * t0) * 18.0, ay1 = y1 + 1.5 + Math.sin(Math.PI * t1) * 18.0;
            segBox(bSteelG, u0, v0, ay0, u1, v1, ay1, 0.45, 0.55);
            if (i % 2 === 1) segBox(bSteelG, u0, v0, y0, u0, v0, ay0, 0.08, 0.08);
          } else {
            const uy0 = y0 - 0.6 - Math.sin(Math.PI * t0) * 7.5, uy1 = y1 - 0.6 - Math.sin(Math.PI * t1) * 7.5;
            segBox(bSteelG, u0, v0, uy0, u1, v1, uy1, 0.32, 0.38);
            if (i % 2 === 1) segBox(bSteelG, u0, v0, uy0, u0, v0, y0 - 0.3, 0.18, 0.18);
          }
        }
        if (i % 2 === 0) {
          const [clU, clV] = pt(lx0, -hw), [crU, crV] = pt(lx0, hw);
          segBox(bSteelG, clU, clV, y0 - 0.25, crU, crV, y0 - 0.25, 0.22, 0.32);
        }
      }

      const halfSpan = span * 0.5 + 2.4;
      C.wellSurfs.push((u, v) => {
        const rx = u - midU, ry = v - midV;
        const lx = rx * f1[0] + ry * f1[1], lz = rx * f2[0] + ry * f2[1];
        if (Math.abs(lx) <= halfSpan && Math.abs(lz) <= hw + 0.2) return yAt(Math.min(1, Math.max(0, (lx + span * 0.5) / span))) + 0.03;
        return null;
      });
      for (let k = 0; k < 14; k++) {
        const t0 = 0.08 + rB() * 0.65, t1 = Math.min(0.95, t0 + 0.16), sgn = rB() < 0.5 ? 1 : -1;
        const lat = (rB() - 0.5) * (b.width - 1.8);
        const [uA, vA] = pt((t0 - 0.5) * span, lat), [uB, vB] = pt((t1 - 0.5) * span, lat);
        const l2 = Math.hypot(uB - uA, vB - vA), [su, sv] = sgn > 0 ? [uA, vA] : [uB, vB];
        wellWalkers.push({ u: su, v: sv, du: ((uB - uA) / l2) * sgn, dv: ((vB - vA) / l2) * sgn, y: (yAt(t0) + yAt(t1)) * 0.5, len: l2, sp: 0.9 + rB() * 0.5, ph: rB() * 200, c: rB() });
      }
    }

    // Cantilevered Glass Viewing Platform ("Sky Well Overlook") jutting 52 m over the abyss
    {
      const [pu, pv] = wellPtUV(PIER_A, 1.0);
      const { inU, inV, tu, tv } = wellFrame(PIER_A);
      const PIER_Y = 0.14, PIER_L = 52;
      const halfW = (lx) => lx < 36 ? 4.4 + (lx / 36) * 2.2 : 6.6 + Math.sin(((lx - 36) / 16) * Math.PI * 0.65) * 4.4;
      const pPt = (lx, lz) => [pu + inU * lx + tu * lz, pv + inV * lx + tv * lz];
      const N = 16, pRows = [];
      for (let i = 0; i <= N; i++) {
        const lx = (i / N) * PIER_L, hw = halfW(lx);
        const [xl, zl] = toXZ(...pPt(lx, -hw)), [xr, zr] = toXZ(...pPt(lx, hw));
        pRows.push([[xl, PIER_Y, zl, i, 0], [xr, PIER_Y, zr, i, 1]]);
      }
      bGlassDeckG.push(stripMeshGeo(pRows, true));
      for (let i = 0; i < N; i++) {
        const x0 = (i / N) * PIER_L, x1 = ((i + 1) / N) * PIER_L, w0 = halfW(x0), w1 = halfW(x1);
        for (const sgn of [-1, 1]) {
          const [u0, v0] = pPt(x0, sgn * w0), [u1, v1] = pPt(x1, sgn * w1);
          segBox(bSteelG, u0, v0, PIER_Y - 0.35, u1, v1, PIER_Y - 0.35, 0.42, 0.72);
          segBox(bSteelG, u0, v0, PIER_Y + 1.15, u1, v1, PIER_Y + 1.15, 0.10, 0.08);
          segBox(bGlassRailG, u0, v0, PIER_Y + 0.62, u1, v1, PIER_Y + 0.62, 0.04, 0.98);
          segBox(bGlowG, u0, v0, PIER_Y - 0.06, u1, v1, PIER_Y - 0.06, 0.14, 0.14);
          C.lines.push([u0, v0, u1, v1, PIER_Y - 1.0, PIER_Y + 1.6]);
        }
        if (i % 2 === 0) {
          const [clU, clV] = pPt(x0, -w0), [crU, crV] = pPt(x0, w0);
          segBox(bSteelG, clU, clV, PIER_Y - 0.3, crU, crV, PIER_Y - 0.3, 0.25, 0.35);
        }
      }
      const wEnd = halfW(PIER_L);
      const [flU, flV] = pPt(PIER_L, -wEnd), [frU, frV] = pPt(PIER_L, wEnd);
      segBox(bSteelG, flU, flV, PIER_Y - 0.35, frU, frV, PIER_Y - 0.35, 0.45, 0.75);
      segBox(bSteelG, flU, flV, PIER_Y + 1.15, frU, frV, PIER_Y + 1.15, 0.10, 0.08);
      segBox(bGlassRailG, flU, flV, PIER_Y + 0.62, frU, frV, PIER_Y + 0.62, 0.04, 0.98);
      segBox(bGlowG, flU, flV, PIER_Y - 0.06, frU, frV, PIER_Y - 0.06, 0.16, 0.16);
      C.lines.push([flU, flV, frU, frV, PIER_Y - 1.0, PIER_Y + 1.6]);
      for (const sgn of [-1, 1]) {
        const [aU, aV] = pPt(18, sgn * 5.2), [tU, tV] = pPt(PIER_L - 3, sgn * (wEnd - 1.5)), [mU, mV] = pPt(32, sgn * 5.8);
        segBox(bSteelG, aU, aV, -32, tU, tV, PIER_Y - 0.45, 0.75, 0.95);
        segBox(bSteelG, aU, aV, -14, mU, mV, PIER_Y - 0.45, 0.55, 0.65);
      }
      C.wellSurfs.push((u, v) => {
        const rx = u - pu, ry = v - pv, lx = rx * inU + ry * inV, lz = rx * tu + ry * tv;
        if (lx >= -1.5 && lx <= PIER_L + 0.3 && Math.abs(lz) <= halfW(Math.max(0, Math.min(PIER_L, lx))) + 0.2) return PIER_Y + 0.03;
        return null;
      });
      for (let k = 0; k < 12; k++) {
        const lx = 10 + rB() * (PIER_L - 14), lz = (rB() - 0.5) * (halfW(lx) * 1.4), [wu, wv] = pPt(lx, lz);
        wellWalkers.push({ u: wu, v: wv, du: inU, dv: inV, y: PIER_Y, len: 0.02, sp: 0, ph: 0, c: rB() });
      }
      const [ou, ov] = pPt(PIER_L - 4, 0);
      landmarks.push({ name: "Sky Well Overlook", u: ou, v: ov });
    }

    add(new THREE.Mesh(safeMerge(bSolidG), deckWoodM), 0);
    add(new THREE.Mesh(safeMerge(bSteelG), darkSteelM), 0);
    add(new THREE.Mesh(safeMerge(bGlassDeckG), walkGlassM), 1);
    add(new THREE.Mesh(safeMerge(bGlassRailG), railGlassM), 1);
    add(new THREE.Mesh(safeMerge(bGlowG), warmGlowM), 0);
  }

  // 4. RIM CAFÉS, HOMES WITH BALCONIES & UMBRELLA PATIOS
  {
    const r = rng(1319), N = 64, DEPTH = 12, R_OFF = 24;
    const cafes = [], balcs = [], awnings = [];
    const tones = [0xe8ddc6, 0xdac7a8, 0xcb9e7c, 0xebe3d5, 0xbc8c6d, 0xcfd6d8];
    const awnCols = [0xb8352a, 0x2c664a, 0xd89d34, 0x2e4d73, 0x8f3a44];
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.14 || Math.abs(angDiff(a, TOWER_A)) < 0.12) continue;
      if ([0.75, 2.25, 3.85, 5.45].some((g) => Math.abs(angDiff(a, canalA + g)) < 0.055)) continue;
      const [u, v] = wellPtUV(a, R_OFF + DEPTH * 0.5);
      const { tu, tv, inU, inV } = wellFrame(a), ba = Math.atan2(tv, tu);
      const p0 = wellPtUV(a - Math.PI / N, R_OFF), p1 = wellPtUV(a + Math.PI / N, R_OFF);
      const sx = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * (0.84 + r() * 0.1);
      const floors = 2 + Math.floor(r() * 4), g0 = H(u, v), h = 3.5 * floors;
      cafes.push({ u, v, a: ba, sx, sz: DEPTH, y0: g0 - 1.5, y1: g0 + h, gy: g0, tone: tones[Math.floor(r() * tones.length)], style: r() < 0.5 ? 2 : 1 });
      rect(u, v, ba, sx * 0.5, DEPTH * 0.5, g0 - 1.5, g0 + h);
      const [bu, bv] = [u + inU * (DEPTH * 0.5 + 1.0), v + inV * (DEPTH * 0.5 + 1.0)];
      awnings.push({ u: bu, v: bv, a: ba, w: sx * 0.86, y: g0 + 3.4, c: awnCols[i % awnCols.length] });
      for (let fl = 1; fl < floors; fl++) balcs.push({ u: bu, v: bv, a: ba, w: sx * 0.78, y: g0 + fl * 3.5 });
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    if (cafes.length) {
      const bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
      bg.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(cafes.map((o) => o.style)), 1));
      bg.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(cafes.map((o) => o.gy - 1.5 + 10000)), 1));
      bg.setAttribute("aSwap", new THREE.InstancedBufferAttribute(new Float32Array(cafes.length * 3), 3));
      const bm = new THREE.InstancedMesh(bg, C.bldMat, cafes.length);
      cafes.forEach((o, k) => { const [x, z] = toXZ(o.u, o.v); q.setFromAxisAngle(Y1, rotFor(o.a)); bm.setMatrixAt(k, m4.compose(ps.set(x, o.y0, z), q, sc.set(o.sx, o.y1 - o.y0, o.sz))); bm.setColorAt(k, col.setHex(o.tone)); });
      add(bm, 0);
    }
    if (balcs.length) {
      const bG = safeMerge([new THREE.BoxGeometry(1, 0.22, 2.0), new THREE.BoxGeometry(1, 0.9, 0.08).translate(0, 0.5, 0.96)]);
      const bM = new THREE.InstancedMesh(bG, stoneM, balcs.length);
      balcs.forEach((o, k) => { const [x, z] = toXZ(o.u, o.v); q.setFromAxisAngle(Y1, rotFor(o.a)); bM.setMatrixAt(k, m4.compose(ps.set(x, o.y, z), q, sc.set(o.w, 1, 1))); });
      add(bM, 0, detailGroup);
    }
    if (awnings.length) {
      const aM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.14, 2.8).rotateX(0.24), farLayer(new THREE.MeshLambertMaterial({ color: 0xffffff }), "wellAwning", kU), awnings.length);
      awnings.forEach((o, k) => { const [x, z] = toXZ(o.u, o.v); q.setFromAxisAngle(Y1, rotFor(o.a)); aM.setMatrixAt(k, m4.compose(ps.set(x, o.y, z), q, sc.set(o.w, 1, 1))); aM.setColorAt(k, col.setHex(o.c)); });
      add(aM, 0, detailGroup);
    }
    const tables = [];
    for (let k = 0; k < 210; k++) {
      const a = r() * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.15 || Math.abs(angDiff(a, TOWER_A)) < 0.11) continue;
      const onT = k >= 140;
      tables.push([...wellPtXZ(a, onT ? -7.8 + (r() - 0.5) * 2.8 : 16.5 + r() * 4.2), onT ? -3.6 : 0]);
    }
    const tableG = safeMerge([new THREE.CylinderGeometry(0.45, 0.45, 0.05, 10).translate(0, 0.74, 0), new THREE.CylinderGeometry(0.04, 0.04, 0.74, 6).translate(0, 0.37, 0), new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6).translate(0, 1.15, 0)]);
    const tm3 = new THREE.InstancedMesh(tableG, farLayer(new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.5, metalness: 0.4 }), "wellTable", kU), tables.length);
    const um = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 0.55, 8, 1, true).translate(0, 2.35, 0), farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }), "wellUmbrella", kU), tables.length);
    const ucols = [0xb8322a, 0xf2efe6, 0x2f6b4f, 0xe0a83a, 0x2c4e78];
    tables.forEach(([x, z, y], k) => { m4.makeTranslation(x, y, z); tm3.setMatrixAt(k, m4); um.setMatrixAt(k, m4); um.setColorAt(k, col.setHex(ucols[k % ucols.length])); });
    add(tm3, 0, detailGroup);
    add(um, 0, detailGroup);
  }

  // 5. LIFE DOWN THE SHAFT: LEDGES, STAIRS, WALL HOMES, HANGING GARDENS, LIFTS, WATERFALL + MIST
  const mistData = [];
  let mistMesh = null;
  const lifts = [];
  C.lifts = lifts;
  const liftCabM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff0cc }), "wellLiftCab", kU);
  const porchGlowM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffd28a }), "wellPorchGlow", kU);

  {
    const r = rng(1337), N = 144, TIER_STEP = 18;
    const ledgeG = [], ledgeLitG = [], stairG = [];
    for (let y = -22; y > BOT + 20; y -= TIER_STEP) {
      const rows = [], litRows = [];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const [xo, zo] = wellPtXZ(a, SHAFT_OFF), [xi, zi] = wellPtXZ(a, SHAFT_OFF - 4.4);
        rows.push([[xo, y, zo, i, 0], [xi, y, zi, i, 1]]);
        litRows.push([[xi, y + 0.82, zi, 0, 0], [xi, y + 1.06, zi, 1, 0]]);
      }
      ledgeG.push(stripMeshGeo(rows, true));
      ledgeLitG.push(stripMeshGeo(litRows, true));
      const tierIdx = Math.round((-22 - y) / TIER_STEP);
      for (let s = 0; s < 10; s++) {
        const a0 = ((s + (tierIdx % 2) * 0.45) / 10) * Math.PI * 2;
        if (Math.abs(angDiff(a0, canalA)) < 0.14) continue;
        const da = 19 / shaftR(a0), [u0, v0] = wellPtUV(a0, SHAFT_OFF - 3.6), [u1, v1] = wellPtUV(a0 + da, SHAFT_OFF - 3.6);
        if (y - TIER_STEP < coneY(Math.hypot(...toXZ(u0, v0))) + 8) continue;
        segBox(stairG, u0, v0, y, u1, v1, y - TIER_STEP, 1.8, 0.35);
      }
      if (y >= -130) {
        for (let k = 0; k < 18; k++) {
          const a0 = r() * Math.PI * 2;
          if (Math.abs(angDiff(a0, canalA)) < 0.14) continue;
          const [u0, v0] = wellPtUV(a0, SHAFT_OFF - 2.3);
          if (y < coneY(Math.hypot(...toXZ(u0, v0))) + 14) continue;
          const [u1, v1] = wellPtUV(a0 + 15 / shaftR(a0), SHAFT_OFF - 2.3), l2 = Math.hypot(u1 - u0, v1 - v0);
          wellWalkers.push({ u: u0, v: v0, du: (u1 - u0) / l2, dv: (v1 - v0) / l2, y: y + 0.05, len: l2, sp: 0.75 + r() * 0.5, ph: r() * 200, c: r() });
        }
      }
    }
    add(new THREE.Mesh(safeMerge(ledgeG), hullClip(farLayer(new THREE.MeshStandardMaterial({ color: 0x625d55, roughness: 0.82, side: THREE.DoubleSide }), "wellLedge", kU), "wellLedgeClip")), 0);
    add(new THREE.Mesh(safeMerge(ledgeLitG), hullClip(trimGlowM, "wellLedgeLitClip")), 0);
    if (stairG.length) add(new THREE.Mesh(safeMerge(stairG), hullClip(darkSteelM, "wellStairClip")), 0);

    const pods = [], podBalcs = [];
    for (let k = 0; k < 620; k++) {
      const a = r() * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.12) continue;
      const [ux, uv] = wellPtUV(a, SHAFT_OFF), floorY = coneY(Math.hypot(...toXZ(ux, uv))) + 10;
      if (floorY > -20) continue;
      const tier = Math.floor(r() * Math.max(1, Math.floor((-14 - floorY) / TIER_STEP)));
      const y = -22 - tier * TIER_STEP + (r() < 0.3 ? 3.6 : 0);
      if (y < floorY) continue;
      const w = 6 + r() * 9, h = 3.6 * (1 + Math.floor(r() * 3)), d = 3.2 + r() * 5.2;
      pods.push({ a, y, w, h, d });
      if (r() < 0.72) podBalcs.push({ a, y: y + 0.2, w: w * 0.85, d: d + 1.6 });
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    if (pods.length) {
      const pg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
      pg.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(pods.map(() => r() < 0.45 ? 2 : 1)), 1));
      pg.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(pods.length), 1));
      pg.setAttribute("aSwap", new THREE.InstancedBufferAttribute(new Float32Array(pods.length * 3), 3));
      const pm = new THREE.InstancedMesh(pg, C.bldMat, pods.length);
      const tones = [0xdccfb8, 0xc28a66, 0x9fb0b8, 0xe8e0d0, 0xa86f53, 0xd4be9c];
      pods.forEach((o, k) => {
        const { tu, tv, inU, inV } = wellFrame(o.a), [u, v] = wellPtUV(o.a, SHAFT_OFF);
        const [x, z] = toXZ(u + inU * (o.d * 0.45), v + inV * (o.d * 0.45));
        q.setFromAxisAngle(Y1, rotFor(Math.atan2(tv, tu)));
        pm.setMatrixAt(k, m4.compose(ps.set(x, o.y, z), q, sc.set(o.w, o.h, o.d)));
        pm.setColorAt(k, col.setHex(tones[k % tones.length]));
      });
      add(pm, 0);
    }
    if (podBalcs.length) {
      const plM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.22, 0.28), porchGlowM, podBalcs.length);
      podBalcs.forEach((o, k) => {
        const { tu, tv, inU, inV } = wellFrame(o.a), [u, v] = wellPtUV(o.a, SHAFT_OFF);
        const [x, z] = toXZ(u + inU * o.d, v + inV * o.d);
        q.setFromAxisAngle(Y1, rotFor(Math.atan2(tv, tu)));
        plM.setMatrixAt(k, m4.compose(ps.set(x, o.y + 2.4, z), q, sc.set(o.w * 0.55, 1, 1)));
      });
      add(plM, 0, detailGroup);
    }

    // Hanging Gardens (vines + cliffside planter shrubs)
    const vines = [], shrubs = [];
    for (let k = 0; k < 440; k++) {
      const a = r() * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.08) continue;
      const [x, z] = wellPtXZ(a, SHAFT_OFF - 0.6), low = coneY(Math.hypot(x, z)) + 16;
      const y = -7.2 - r() * Math.max(10, -7.2 - low);
      if (y >= low) vines.push({ x, z, a, y, w: 1.8 + r() * 3.4, l: 7 + r() * 28 });
    }
    for (let k = 0; k < 280; k++) {
      const a = r() * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.1) continue;
      const onRim = k < 90, off = onRim ? (k < 45 ? -10.8 : -18.5) : SHAFT_OFF - 3.6;
      const [x, z] = wellPtXZ(a, off), low = coneY(Math.hypot(x, z)) + 16;
      const y = onRim ? (k < 45 ? -3.6 : -7.2) : -22 - Math.floor(r() * 8) * TIER_STEP;
      if (y >= low) shrubs.push({ x, z, y, s: 1.2 + r() * 1.9 });
    }
    if (vines.length) {
      const vm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0), farLayer(new THREE.MeshLambertMaterial({ color: 0xffffff }), "wellVine", kU), vines.length);
      vines.forEach((o, k) => { const { tu, tv } = wellFrame(o.a); q.setFromAxisAngle(Y1, rotFor(Math.atan2(tv, tu))); vm.setMatrixAt(k, m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(o.w, o.l, 0.9))); vm.setColorAt(k, col.setHSL(0.28 + (r() - 0.5) * 0.06, 0.45, 0.22 + r() * 0.14)); });
      add(vm, 0, detailGroup);
    }
    if (shrubs.length) {
      const sm3 = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.15, 0).translate(0, 0.9, 0), farLayer(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), "wellShrub", kU), shrubs.length);
      q.identity();
      shrubs.forEach((o, k) => { sm3.setMatrixAt(k, m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(o.s, o.s * 0.85, o.s))); sm3.setColorAt(k, col.setHSL(0.27 + (r() - 0.5) * 0.08, 0.5, 0.28 + r() * 0.14)); });
      add(sm3, 0, detailGroup);
    }

    // 8 Glass Cable Lifts
    const tubeG = [], cableG = [];
    const tubeM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xcfe8ff, opacity: 0.24, side: THREE.DoubleSide }), "wellLiftTube", kU));
    const houseGlassM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xc5e4f5, opacity: 0.30, side: THREE.DoubleSide }), "wellLiftHouse", kU));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.18;
      if (Math.abs(angDiff(a, canalA)) < 0.14 || Math.abs(angDiff(a, TOWER_A)) < 0.12) continue;
      const [x, z] = wellPtXZ(a, SHAFT_OFF - 4.2), low = coneY(Math.hypot(x, z)) + 8;
      tubeG.push(new THREE.CylinderGeometry(2.3, 2.3, 4 - low, 14, 1, true).translate(x, (4 + low) * 0.5, z));
      for (const ox of [-1.2, 1.2]) cableG.push(new THREE.CylinderGeometry(0.08, 0.08, 6 - low, 6).translate(x + ox, (6 + low) * 0.5, z));
      const cab = add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 3.2), liftCabM), 0);
      cab.position.set(x, -10, z);
      lifts.push({ cab, top: -6, low: low + 4, ph: k * 1.45, sp: 0.011 + (k % 3) * 0.004 });
      const [hx, hz] = wellPtXZ(a, 6.2), [hu, hv] = wellPtUV(a, 6.2);
      add(new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 3.5, 14, 1, true).translate(hx, 1.75, hz), houseGlassM), 1, detailGroup);
      add(new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.32, 14).translate(hx, 3.65, hz), darkSteelM), 0, detailGroup);
      add(new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.11, 6, 20).rotateX(Math.PI / 2).translate(hx, 3.45, hz), warmGlowM), 0, detailGroup);
      ring(hu, hv, 3.1, -1, 4, 10);
    }
    if (tubeG.length) add(new THREE.Mesh(safeMerge(tubeG), tubeM), 1);
    if (cableG.length) add(new THREE.Mesh(safeMerge(cableG), darkSteelM), 0);

    // Waterfall from Canal Culvert + Plume + Rising Mist
    const fallTex = canvasTex(64, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const rr = rng(911);
      for (let i = 0; i < 130; i++) {
        const x = rr() * w, y = rr() * h, l = 24 + rr() * 96;
        g.fillStyle = `rgba(235,248,255,${0.28 + rr() * 0.52})`;
        g.fillRect(x, y, 1 + rr() * 2.2, l);
        g.fillRect(x, y - h, 1 + rr() * 2.2, l);
      }
    });
    fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping;
    fallTex.repeat.set(4, 3);
    C.fallTex = fallTex;

    const fallMat = (key, op = 0.85) => seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xdff2ff, map: fallTex, opacity: op, side: THREE.DoubleSide }), key, kU));
    const { tu: fTu, tv: fTv, inU: fInU, inV: fInV } = wellFrame(canalA);
    const fAng = Math.atan2(fTv, fTu);
    const [culU, culV] = wellPtUV(canalA, SHAFT_OFF - 2.0), [culX, culZ] = toXZ(culU, culV);
    const fTop = -12, fLow = coneY(Math.hypot(culX, culZ));

    const arch = add(new THREE.Mesh(new THREE.BoxGeometry(24, 13, 5), farLayer(new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.6 }), "wellArch", kU)), 0);
    arch.position.set(culX, fTop - 3, culZ); arch.rotation.y = rotFor(fAng);
    const lint = add(new THREE.Mesh(new THREE.BoxGeometry(26, 0.9, 5.4), warmGlowM), 0);
    lint.position.set(culX, fTop + 3.8, culZ); lint.rotation.y = rotFor(fAng);

    const fallRows = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, y = fTop - 2 - t * (fTop - 2 - BOT), proj = 2.0 + Math.sqrt(t) * 16.0, hw = 9.0 + t * 8.0;
      const [xl, zl] = toXZ(culU + fInU * proj - fTu * hw, culV + fInV * proj - fTv * hw);
      const [xr, zr] = toXZ(culU + fInU * proj + fTu * hw, culV + fInV * proj + fTv * hw);
      fallRows.push([[xl, y, zl, 0, t * 4], [xr, y, zr, 1, t * 4]]);
    }
    add(new THREE.Mesh(stripMeshGeo(fallRows), hullClip(fallMat("wellFall", 0.9), "wellFallClip")), 1);

    const [ox, oz] = toXZ(culU + fInU * 14, culV + fInV * 14);
    const plume = add(new THREE.Mesh(new THREE.CylinderGeometry(16, 175, 1800, 24, 1, true), fallMat("wellPlume", 0.65)), 1);
    plume.position.set(ox, coneY(Math.hypot(ox, oz)) - 900, oz);

    const mistTex = canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, "rgba(235,246,255,0.44)"); gr.addColorStop(0.5, "rgba(215,235,250,0.18)"); gr.addColorStop(1, "rgba(200,225,245,0)");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, { repeat: false });
    const mistM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ map: mistTex, color: 0xe6f4ff, opacity: 0.55, side: THREE.DoubleSide }), "wellMist", kU));
    const MIST_N = 36;
    mistMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mistM, MIST_N);
    for (let k = 0; k < MIST_N; k++) {
      mistData.push({
        baseU: culU + fInU * (8 + r() * 14) + fTu * (r() - 0.5) * 26,
        baseV: culV + fInV * (8 + r() * 14) + fTv * (r() - 0.5) * 26,
        y0: fLow + 20 + (k / MIST_N) * (-14 - fLow - 20),
        s: 14 + r() * 24, ph: r() * Math.PI * 2, sp: 0.25 + r() * 0.35,
      });
    }
    add(mistMesh, 1, detailGroup);
  }

  // 6. GPU-ANIMATED BIRDS WHEELING INSIDE THE CANYON
  {
    const BIRD_N = 76, r = rng(1381);
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
      0, 0, 0.75,  -0.14, 0, -0.55,  0.14, 0, -0.55,
      -0.1, 0, 0.25,  -1.45, 0.12, -0.15,  -0.1, 0, -0.30,
      0.1, 0, 0.25,  0.1, 0, -0.30,  1.45, 0.12, -0.15,
    ]), 3));
    bg.setAttribute("aWing", new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, -1, 0, 0, 0, 1]), 1));
    bg.computeVertexNormals();
    const aOrbit = new Float32Array(BIRD_N * 4), aOrbit2 = new Float32Array(BIRD_N * 3);
    for (let k = 0; k < BIRD_N; k++) {
      aOrbit.set([0.22 + r() * 0.62, 24 - r() * 155, (0.045 + r() * 0.055) * (r() < 0.5 ? 1 : -1), r() * Math.PI * 2], k * 4);
      aOrbit2.set([5.2 + r() * 3.5, 4 + r() * 10, 0.85 + r() * 0.65], k * 3);
    }
    bg.setAttribute("aOrbit", new THREE.InstancedBufferAttribute(aOrbit, 4));
    bg.setAttribute("aOrbit2", new THREE.InstancedBufferAttribute(aOrbit2, 3));
    const birdM = farLayer(new THREE.MeshLambertMaterial({ color: 0xf4f0e8, side: THREE.DoubleSide }), "wellBirds", kU);
    const bp = birdM.onBeforeCompile;
    birdM.onBeforeCompile = (sh, rr) => {
      bp(sh, rr);
      sh.uniforms.uTime = cityU.uTime;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>\nattribute float aWing;\nattribute vec4 aOrbit;\nattribute vec3 aOrbit2;\nuniform float uTime;\n${wellGLSL}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
float bTh = aOrbit.w + uTime * aOrbit.z;
vec3 bp2 = transformed * aOrbit2.z;
bp2.y += abs(aWing) * sin(uTime * aOrbit2.x + aOrbit.w * 3.0) * 0.42 * aOrbit2.z;
float rCur = (wellR(bTh) - 34.0) * aOrbit.x;
vec2 pUV = vec2(${WELL.c[0].toFixed(2)}, ${WELL.c[1].toFixed(2)}) + vec2(cos(bTh), sin(bTh)) * rCur;
vec2 tUV = vec2(-sin(bTh), cos(bTh)) * sign(aOrbit.z);
vec2 pXZ = vec2(${D.x.toFixed(6)}, ${D.y.toFixed(6)}) * pUV.x + vec2(${P.x.toFixed(6)}, ${P.y.toFixed(6)}) * pUV.y;
vec2 tXZ = normalize(vec2(${D.x.toFixed(6)}, ${D.y.toFixed(6)}) * tUV.x + vec2(${P.x.toFixed(6)}, ${P.y.toFixed(6)}) * tUV.y);
vec2 nXZ = vec2(tXZ.y, -tXZ.x);
float bY = aOrbit.y + sin(bTh * 2.0 + aOrbit.w) * aOrbit2.y;
transformed = vec3(pXZ.x + nXZ.x * bp2.x + tXZ.x * bp2.z, bY + bp2.y, pXZ.y + nXZ.y * bp2.x + tXZ.y * bp2.z);`);
    };
    birdM.customProgramCacheKey = () => "wellBirds1";
    const bm = new THREE.InstancedMesh(bg, birdM, BIRD_N), idM = new THREE.Matrix4();
    for (let k = 0; k < BIRD_N; k++) bm.setMatrixAt(k, idM);
    add(bm, 0, detailGroup);
  }

  // 7. WALKERS ON TERRACES, BRIDGES, VIEWING PIER & SHAFT LEDGES
  if (wellWalkers.length) {
    const colored = (g, hex) => {
      g = g.index ? g.toNonIndexed() : g;
      const c = new THREE.Color(hex), a = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
      g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv");
      return g;
    };
    const pG = mergeGeometries([
      colored(new THREE.CylinderGeometry(0.14, 0.13, 0.85, 6).translate(0, 0.44, 0), 0x2a3140),
      colored(new THREE.CylinderGeometry(0.19, 0.15, 0.56, 7).translate(0, 1.15, 0), 0xffffff),
      colored(new THREE.SphereGeometry(0.11, 7, 6).translate(0, 1.58, 0), 0xe8c4a6),
    ]);
    const wm = farLayer(new THREE.MeshLambertMaterial({ vertexColors: true }), "wellPeople", kU);
    const wp = wm.onBeforeCompile;
    wm.onBeforeCompile = (sh, rr) => {
      wp(sh, rr); sh.uniforms.uTime = cityU.uTime;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aMove;\nuniform float uTime;").replace("#include <begin_vertex>", `#include <begin_vertex>
float mT = uTime * aMove.y + aMove.z;
transformed.z += mod(mT, aMove.x);
transformed.y += abs(sin(mT * 4.2)) * 0.035 * step(0.1, aMove.y);`);
    };
    wm.customProgramCacheKey = () => "wellPeople1";
    const pm = new THREE.InstancedMesh(pG, wm, wellWalkers.length);
    const mv = new Float32Array(wellWalkers.length * 4), m4 = new THREE.Matrix4(), col = new THREE.Color();
    const cols = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xecf0f1, 0x8e44ad, 0xd35400, 0x16a085, 0xe8d6b5];
    wellWalkers.forEach((o, k) => {
      const [x, z] = toXZ(o.u, o.v), [ex, ez] = toXZ(o.u + o.du, o.v + o.dv);
      m4.makeRotationY(Math.atan2(ex - x, ez - z)).setPosition(x, o.y, z);
      pm.setMatrixAt(k, m4); pm.setColorAt(k, col.setHex(cols[Math.floor(o.c * cols.length)]));
      mv.set([o.len, o.sp, o.ph, 0], k * 4);
    });
    pG.setAttribute("aMove", new THREE.InstancedBufferAttribute(mv, 4));
    add(pm, 0, detailGroup);
  }

  // 8. THE WELL TOWER + WALKABLE 162 m VIEWING APARTMENT + ELEVATOR TELEPORT
  const APT_Y = 162.0, APT_H = 5.4, TOWER_TOP = 198.0;
  const [tu, tv] = wellPtUV(TOWER_A, 12.0), [tx, tz] = toXZ(tu, tv);
  const tAng = TOWER_A + Math.PI / 2; // local +X = rim tangent, local +Z = inward over Sky Well
  const [tf1, tf2] = [e1(tAng), e2(tAng)], tRot = rotFor(tAng);
  const tUV = (lx, lz) => [tu + tf1[0] * lx + tf2[0] * lz, tv + tf1[1] * lx + tf2[1] * lz];
  const tWall = (x0, z0, x1, z1, y0, y1) => { const [u0, v0] = tUV(x0, z0), [u1, v1] = tUV(x1, z1); C.lines.push([u0, v0, u1, v1, y0, y1]); };

  const APT_HW = 8.8, BALC_Z0 = 22.0, BALC_Z1 = 35.0, BALC_HW = 7.6;
  const aptLampM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe4b5 }), "aptLamp", kU);

  {
    const towerGrp = new THREE.Group();
    towerGrp.position.set(tx, 0, tz); towerGrp.rotation.y = tRot;
    root.add(towerGrp);
    const aptGrp = new THREE.Group();
    aptGrp.position.set(tx, 0, tz); aptGrp.rotation.y = tRot;
    interiorGroup.add(aptGrp);

    const tStone = [], tSteel = [], tBronze = [], tGlow = [], tGlass = [], tBalcGlass = [];
    const pushBox = (arr, x, y, z, sx, sy, sz) => arr.push(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z));

    // Main shaft (y=6..161.2) + open ground lobby facing the Sky Well (+Z)
    pushBox(tStone, 0, 83.6, 0, 17.6, 155.2, 14.8);
    pushBox(tStone, -6.4, 3.0, 0, 4.8, 6.0, 15.2);
    pushBox(tStone,  6.4, 3.0, 0, 4.8, 6.0, 15.2);
    pushBox(tStone,  0,   3.0, -4.5, 8.2, 6.0, 6.2);
    pushBox(tBronze, 0, 5.6, 8.6, 11.2, 0.45, 3.8);
    pushBox(tGlow,   0, 5.32, 9.6, 9.6, 0.14, 0.2);
    for (const sx of [-9.1, -4.6, 4.6, 9.1]) {
      pushBox(tStone, sx, 80.5, 0, 0.9, 161, 15.6);
      pushBox(tGlow,  sx, 80.5, 7.9, 0.22, 156, 0.22);
    }
    pushBox(tSteel, 0, 83.6, 7.55, 16.2, 150, 0.3);
    pushBox(tSteel, 0, 83.6, -7.55, 16.2, 150, 0.3);

    // Cantilevered Sky-Prow slab & twin mega-diagonal steel struts
    pushBox(tSteel, 0, APT_Y - 0.55, 12.0, 18.6, 1.1, 21.0);
    pushBox(tBronze, 0, APT_Y - 0.18, 22.0, 18.8, 0.36, 0.45);
    pushBox(tGlow,   0, APT_Y - 1.12, 21.8, 18.2, 0.18, 0.18);
    for (const sgn of [-1, 1]) {
      const A = new THREE.Vector3(sgn * 6.8, 112, 7.0), B = new THREE.Vector3(sgn * 6.4, APT_Y - 0.8, 31.5), d = B.clone().sub(A);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      tSteel.push(new THREE.BoxGeometry(1.15, d.length(), 1.35).applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))));
    }

    // Upper Crown & Spire Beacon (y=167.4..224 m)
    pushBox(tStone, 0, APT_Y + APT_H + 0.65, 12.0, 19.2, 1.3, 21.6);
    pushBox(tGlow,  0, APT_Y + APT_H + 0.05, 22.7, 18.6, 0.16, 0.16);
    pushBox(tStone, 0, APT_Y + APT_H + 14.5, 0, 15.2, 26.5, 13.0);
    pushBox(tBronze, 0, TOWER_TOP - 1.0, 0, 11.0, 2.2, 9.5);
    pushBox(tGlow,   0, TOWER_TOP + 0.3, 0, 11.4, 0.45, 9.9);
    tSteel.push(new THREE.CylinderGeometry(0.18, 0.7, 26, 8).translate(0, TOWER_TOP + 13, 0));
    tGlow.push(new THREE.SphereGeometry(0.95, 10, 8).translate(0, TOWER_TOP + 26.5, 0));

    // Glass-Floor Cantilevered Balcony (z=22..35 -> juts right out over the sheer canyon mouth!)
    pushBox(tSteel, -BALC_HW, APT_Y - 0.28, (BALC_Z0 + BALC_Z1) * 0.5, 0.45, 0.55, BALC_Z1 - BALC_Z0);
    pushBox(tSteel,  BALC_HW, APT_Y - 0.28, (BALC_Z0 + BALC_Z1) * 0.5, 0.45, 0.55, BALC_Z1 - BALC_Z0);
    pushBox(tSteel,  0,       APT_Y - 0.28, BALC_Z1, BALC_HW * 2 + 0.45, 0.55, 0.45);
    for (const bx of [-3.8, 0, 3.8]) pushBox(tSteel, bx, APT_Y - 0.25, (BALC_Z0 + BALC_Z1) * 0.5, 0.18, 0.35, BALC_Z1 - BALC_Z0);
    for (const bz of [25.2, 28.5, 31.8]) pushBox(tSteel, 0, APT_Y - 0.25, bz, BALC_HW * 2, 0.18, 0.22);
    pushBox(tGlow, 0, APT_Y - 0.04, BALC_Z1 + 0.15, BALC_HW * 2, 0.12, 0.12);
    tBalcGlass.push(new THREE.PlaneGeometry(BALC_HW * 2 - 0.3, BALC_Z1 - BALC_Z0 - 0.2).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.01, (BALC_Z0 + BALC_Z1) * 0.5));
    pushBox(tBronze, -BALC_HW, APT_Y + 1.18, (BALC_Z0 + BALC_Z1) * 0.5, 0.10, 0.07, BALC_Z1 - BALC_Z0);
    pushBox(tBronze,  BALC_HW, APT_Y + 1.18, (BALC_Z0 + BALC_Z1) * 0.5, 0.10, 0.07, BALC_Z1 - BALC_Z0);
    pushBox(tBronze,  0,       APT_Y + 1.18, BALC_Z1, BALC_HW * 2 + 0.1, 0.07, 0.10);
    pushBox(tGlass, -BALC_HW, APT_Y + 0.60, (BALC_Z0 + BALC_Z1) * 0.5, 0.04, 1.10, BALC_Z1 - BALC_Z0);
    pushBox(tGlass,  BALC_HW, APT_Y + 0.60, (BALC_Z0 + BALC_Z1) * 0.5, 0.04, 1.10, BALC_Z1 - BALC_Z0);
    pushBox(tGlass,  0,       APT_Y + 0.60, BALC_Z1, BALC_HW * 2, 1.10, 0.04);

    // Floor-to-ceiling panoramic glass (front z=22 with 3.8 m open doorway + side wrap windows z=12..22)
    pushBox(tGlass, -5.35, APT_Y + APT_H * 0.5, BALC_Z0, 6.9, APT_H - 0.2, 0.06);
    pushBox(tGlass,  5.35, APT_Y + APT_H * 0.5, BALC_Z0, 6.9, APT_H - 0.2, 0.06);
    pushBox(tGlass, -APT_HW, APT_Y + APT_H * 0.5, 17.0, 0.06, APT_H - 0.2, 10.0);
    pushBox(tGlass,  APT_HW, APT_Y + APT_H * 0.5, 17.0, 0.06, APT_H - 0.2, 10.0);
    for (const mx of [-APT_HW, -5.4, -1.9, 1.9, 5.4, APT_HW]) pushBox(tBronze, mx, APT_Y + APT_H * 0.5, BALC_Z0, 0.14, APT_H, 0.18);
    pushBox(tBronze, 0, APT_Y + APT_H - 0.12, BALC_Z0, APT_HW * 2, 0.22, 0.2);

    // Brass Elevator Doors (Ground Lobby + Viewing Apartment)
    for (const [yB, zP] of [[0.05, -1.25], [APT_Y, 2.05]]) {
      pushBox(tBronze, 0, yB + 1.55, zP, 3.2, 3.1, 0.35);
      pushBox(tSteel, -0.68, yB + 1.4, zP + 0.12, 1.24, 2.75, 0.16);
      pushBox(tSteel,  0.68, yB + 1.4, zP + 0.12, 1.24, 2.75, 0.16);
      pushBox(tGlow,   0, yB + 2.95, zP + 0.20, 2.4, 0.16, 0.08);
      pushBox(tGlow,   1.85, yB + 1.35, zP + 0.18, 0.22, 0.38, 0.08);
    }

    const signTex = canvasTex(512, 96, (g, w, h) => {
      g.fillStyle = "#181c22"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#d8b478"; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = "#ffe6b8"; g.font = "600 32px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("WELL TOWER · SKY APARTMENT", w / 2, h / 2 + 2);
    }, { repeat: false });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.35), farLayer(new THREE.MeshBasicMaterial({ map: signTex }), "wellTowerSign", kU));
    signMesh.position.set(0, 5.65, 10.55);
    add(signMesh, 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tStone), stoneM), 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tSteel), darkSteelM), 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tBronze), bronzeM), 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tGlow), canopyGlowM), 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tGlass), aptGlassM), 1, towerGrp);
    add(new THREE.Mesh(safeMerge(tBalcGlass), walkGlassM), 1, towerGrp);

    // Furnished Viewing Apartment Interior (living room, kitchen bar, sofa, plants, lamps)
    const woodTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#9c744e"; g.fillRect(0, 0, w, h);
      const rw = rng(1399);
      for (let y = 0; y < h; y += 16) {
        const s = (rw() - 0.5) * 20;
        g.fillStyle = `rgb(${(156 + s) | 0},${(116 + s * 0.8) | 0},${(78 + s * 0.6) | 0})`;
        g.fillRect(0, y, w, 15);
        g.fillStyle = "rgba(55,35,20,0.25)"; g.fillRect(0, y + 15, w, 1);
      }
    });
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(6, 7);
    const floorMat = farLayer(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, metalness: 0.05 }), "aptFloor", kU);
    const plasterM = farLayer(new THREE.MeshStandardMaterial({ color: 0xebe4d8, roughness: 0.88 }), "aptPlaster", kU);
    const walnutM = farLayer(new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.55, metalness: 0.08 }), "aptWalnut", kU);
    const marbleM = farLayer(new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.22, metalness: 0.06 }), "aptMarble", kU);
    const linenM = farLayer(new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.92 }), "aptLinen", kU);
    const accentM = farLayer(new THREE.MeshStandardMaterial({ color: 0xa65239, roughness: 0.88 }), "aptAccent", kU);
    const rugM = farLayer(new THREE.MeshStandardMaterial({ color: 0xc8bca8, roughness: 0.96 }), "aptRug", kU);
    const leafM = farLayer(new THREE.MeshLambertMaterial({ color: 0x3b6e34, flatShading: true }), "aptLeaf", kU);

    add(new THREE.Mesh(new THREE.PlaneGeometry(APT_HW * 2, 20.2).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.02, 12.0), floorMat), 0, aptGrp);
    add(new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 5.4).translate(2.4, APT_Y + 0.04, 15.6), rugM), 0, aptGrp);

    const iPlaster = [], iWalnut = [], iMarble = [], iLinen = [], iAccent = [], iLeaf = [], iLamp = [];
    // Back & solid side walls + ceiling + walnut feature slats + ceiling light coves
    pushBox(iPlaster, 0, APT_Y + APT_H * 0.5, 1.9, APT_HW * 2 + 0.4, APT_H, 0.35);
    pushBox(iPlaster, -APT_HW - 0.15, APT_Y + APT_H * 0.5, 7.0, 0.35, APT_H, 10.2);
    pushBox(iPlaster,  APT_HW + 0.15, APT_Y + APT_H * 0.5, 7.0, 0.35, APT_H, 10.2);
    pushBox(iPlaster, 0, APT_Y + APT_H - 0.08, 12.0, APT_HW * 2, 0.16, 20.0);
    for (let sx = -7.8; sx <= -2.4; sx += 0.42) pushBox(iWalnut, sx, APT_Y + APT_H * 0.5, 2.12, 0.14, APT_H - 0.4, 0.12);
    for (let sx =  2.4; sx <=  7.8; sx += 0.42) pushBox(iWalnut, sx, APT_Y + APT_H * 0.5, 2.12, 0.14, APT_H - 0.4, 0.12);
    pushBox(iLamp, -APT_HW + 0.4, APT_Y + APT_H - 0.22, 12.0, 0.14, 0.10, 19.0);
    pushBox(iLamp,  APT_HW - 0.4, APT_Y + APT_H - 0.22, 12.0, 0.14, 0.10, 19.0);

    // Living Room: L-shaped sectional sofa facing the Sky Well + coffee table + terracotta armchair + floor lamp
    pushBox(iWalnut, 2.4, APT_Y + 0.14, 13.2, 4.8, 0.22, 1.15);
    pushBox(iLinen,  2.4, APT_Y + 0.42, 13.25, 4.6, 0.36, 1.05);
    pushBox(iLinen,  2.4, APT_Y + 0.78, 12.78, 4.6, 0.58, 0.24);
    pushBox(iLinen,  0.18, APT_Y + 0.62, 13.25, 0.24, 0.42, 1.05);
    pushBox(iWalnut, 4.55, APT_Y + 0.14, 14.5, 1.25, 0.22, 2.4);
    pushBox(iLinen,  4.55, APT_Y + 0.42, 14.5, 1.18, 0.36, 2.3);
    pushBox(iLinen,  5.08, APT_Y + 0.62, 14.1, 0.22, 0.42, 2.2);
    pushBox(iAccent, 0.85, APT_Y + 0.74, 13.05, 0.52, 0.42, 0.18);
    pushBox(iAccent, 4.10, APT_Y + 0.74, 13.05, 0.52, 0.42, 0.18);
    pushBox(iWalnut, 2.1, APT_Y + 0.22, 15.8, 2.2, 0.36, 1.2);
    pushBox(iMarble, 2.1, APT_Y + 0.42, 15.8, 2.24, 0.06, 1.24);
    pushBox(iAccent, -2.1, APT_Y + 0.42, 16.4, 1.05, 0.36, 1.0);
    pushBox(iAccent, -2.52, APT_Y + 0.78, 16.4, 0.24, 0.55, 1.0);
    // Floor lamp next to sofa
    iWalnut.push(new THREE.CylinderGeometry(0.03, 0.03, 1.85, 8).translate(5.7, APT_Y + 0.92, 13.1));
    iWalnut.push(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 12).translate(5.7, APT_Y + 0.03, 13.1));
    iLamp.push(new THREE.CylinderGeometry(0.22, 0.30, 0.38, 12).translate(5.7, APT_Y + 1.95, 13.1));
    // Credenza + table lamp on east wall
    pushBox(iWalnut, 8.15, APT_Y + 0.42, 8.0, 0.75, 0.84, 3.6);
    iLamp.push(new THREE.SphereGeometry(0.24, 10, 8).translate(8.15, APT_Y + 1.12, 8.0));

    // Kitchen Bar (west side: back cabinetry, marble island counter, 4 barstools, 3 pendant lamps)
    pushBox(iWalnut, -8.1, APT_Y + 0.48, 7.6, 0.85, 0.96, 5.2);
    pushBox(iMarble, -8.1, APT_Y + 0.99, 7.6, 0.92, 0.08, 5.3);
    pushBox(iWalnut, -8.2, APT_Y + 2.15, 7.6, 0.65, 1.10, 5.2);
    pushBox(iWalnut, -5.3, APT_Y + 0.48, 8.2, 1.05, 0.96, 4.2);
    pushBox(iMarble, -5.2, APT_Y + 1.00, 8.2, 1.38, 0.09, 4.4);
    for (const sz of [6.7, 7.7, 8.7, 9.7]) {
      iWalnut.push(new THREE.CylinderGeometry(0.04, 0.06, 0.68, 8).translate(-4.25, APT_Y + 0.34, sz));
      iAccent.push(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 12).translate(-4.25, APT_Y + 0.70, sz));
    }
    for (const pz of [7.0, 8.2, 9.4]) {
      iWalnut.push(new THREE.CylinderGeometry(0.015, 0.015, 2.3, 6).translate(-5.2, APT_Y + 4.2, pz));
      iLamp.push(new THREE.SphereGeometry(0.18, 10, 8).translate(-5.2, APT_Y + 2.95, pz));
    }

    // Lush Potted Indoor Plants (corners & beside the glass sliding door)
    for (const [px, pz, s] of [[-7.6, 19.6, 1.2], [7.6, 19.6, 1.35], [7.6, 12.6, 1.0], [-7.6, 12.2, 0.95], [6.4, 24.0, 0.9]]) {
      iPlaster.push(new THREE.CylinderGeometry(0.34 * s, 0.26 * s, 0.62 * s, 10).translate(px, APT_Y + 0.31 * s, pz));
      iWalnut.push(new THREE.CylinderGeometry(0.04 * s, 0.06 * s, 0.95 * s, 6).translate(px, APT_Y + 0.92 * s, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.62 * s, 0).translate(px, APT_Y + 1.55 * s, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.44 * s, 0).translate(px + 0.26 * s, APT_Y + 1.98 * s, pz - 0.14 * s));
    }

    add(new THREE.Mesh(safeMerge(iPlaster), plasterM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iWalnut), walnutM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iMarble), marbleM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLinen), linenM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iAccent), accentM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLeaf), leafM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLamp), aptLampM), 0, aptGrp);

    // Collision walls: ground lobby piers + solid tower shaft + Viewing Apartment & Glass Balcony walls
    // Ground lobby walls (open entrance at z=+7.6 for x in -4..+4, elevator door at z=-1.2)
    tWall(-8.8, -7.6,  8.8, -7.6, -1, 162);
    tWall(-8.8, -7.6, -8.8,  7.6, -1, 162);
    tWall( 8.8, -7.6,  8.8,  7.6, -1, 162);
    tWall(-8.8,  7.6, -4.0,  7.6, -1, 162);
    tWall( 4.0,  7.6,  8.8,  7.6, -1, 162);
    tWall(-4.0, -1.2,  4.0, -1.2, -1, 6.2);
    tWall(-4.0, -1.2, -4.0,  7.6, -1, 6.2);
    tWall( 4.0, -1.2,  4.0,  7.6, -1, 6.2);
    // Viewing Apartment & Glass Balcony perimeter walls (with open sliding door at x in -1.9..+1.9, z=22)
    const ay0 = APT_Y - 1, ay1 = APT_Y + APT_H;
    tWall(-APT_HW, 2.2,   APT_HW, 2.2,   ay0, ay1);
    tWall(-APT_HW, 2.2,  -APT_HW, 22.0,  ay0, ay1);
    tWall( APT_HW, 2.2,   APT_HW, 22.0,  ay0, ay1);
    tWall(-APT_HW, 22.0, -1.9,    22.0,  ay0, ay1);
    tWall( 1.9,    22.0,  APT_HW, 22.0,  ay0, ay1);
    tWall(-BALC_HW, 22.0, -BALC_HW, BALC_Z1, ay0, ay1);
    tWall( BALC_HW, 22.0,  BALC_HW, BALC_Z1, ay0, ay1);
    tWall(-BALC_HW, BALC_Z1, BALC_HW, BALC_Z1, ay0, ay1);

    // Walkable SURF for the Viewing Apartment (z=2..22) + Glass-Floor Balcony (z=22..35)
    C.wellSurfs.push((u, v) => {
      const rx = u - tu, ry = v - tv;
      const lx = rx * tf1[0] + ry * tf1[1], lz = rx * tf2[0] + ry * tf2[1];
      if (lz >= 1.9 && lz <= BALC_Z0 + 0.2 && Math.abs(lx) <= APT_HW) return APT_Y + 0.04;
      if (lz >= BALC_Z0 - 0.2 && lz <= BALC_Z1 + 0.1 && Math.abs(lx) <= BALC_HW) return APT_Y + 0.04;
      return null;
    });

    // Waypoint landmarks ("Well Tower" right in front of the ground lobby entrance + "Sky Well")
    const [lobU, lobV] = tUV(0, 11.5);
    landmarks.push({ name: "Sky Well", u: WELL.c[0], v: WELL.c[1] });
    landmarks.push({ name: "Well Tower", u: lobU, v: lobV });
  }

  // 9. INTERACTIVE ELEVATOR TELEPORT (LOBBY <-> 162 m VIEWING APARTMENT)
  const [doorBotU, doorBotV] = tUV(0, 0.4), [doorBotX, doorBotZ] = toXZ(doorBotU, doorBotV);
  const [doorTopU, doorTopV] = tUV(0, 3.6), [doorTopX, doorTopZ] = toXZ(doorTopU, doorTopV);
  const [spawnBotU, spawnBotV] = tUV(0, 3.2), [spawnBotX, spawnBotZ] = toXZ(spawnBotU, spawnBotV);
  const [spawnTopU, spawnTopV] = tUV(0, 6.0), [spawnTopX, spawnTopZ] = toXZ(spawnTopU, spawnTopV);

  let elevZone = null, elevCool = 0, elevHold = 0, elevPrompt = null;
  const doElevator = (toApt) => {
    const destX = root.position.x + (toApt ? spawnTopX : spawnBotX);
    const destZ = root.position.z + (toApt ? spawnTopZ : spawnBotZ);
    const destY = root.position.y + (toApt ? APT_Y + 0.08 : 0.1);
    if (typeof me !== "undefined" && me) {
      me.x = destX; me.z = destZ;
      if ("y" in me) me.y = destY;
      if ("vy" in me) me.vy = 0;
    }
    if (typeof camera !== "undefined" && camera) {
      camera.position.set(destX, destY + 1.68, destZ);
    }
    elevCool = 2.6;
    elevHold = 0;
  };
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", (e) => {
      if ((e.code === "KeyE" || e.code === "Enter") && elevZone && elevCool <= 0) doElevator(elevZone === "lobby");
    });
  }
  const ensurePrompt = () => {
    if (elevPrompt || typeof document === "undefined") return elevPrompt;
    const el = document.createElement("button");
    el.type = "button";
    el.style.cssText = "position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:40;padding:9px 18px;border-radius:999px;border:1px solid rgba(255,224,173,0.75);background:rgba(18,22,28,0.84);color:#ffecd0;font:600 14px/1.2 system-ui,sans-serif;letter-spacing:0.02em;cursor:pointer;backdrop-filter:blur(6px);box-shadow:0 6px 22px rgba(0,0,0,0.45);display:none;";
    el.addEventListener("click", () => { if (elevZone && elevCool <= 0) doElevator(elevZone === "lobby"); });
    document.body.appendChild(el);
    elevPrompt = el;
    return el;
  };

  const m4M = new THREE.Matrix4(), qM = new THREE.Quaternion(), sM = new THREE.Vector3(), pM = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
  let lastT = 0;

  return {
    tower: { u: tu, v: tv, y: APT_Y, a: tAng },
    update(t, nightK, cityDist) {
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      if (elevCool > 0) elevCool = Math.max(0, elevCool - dt);

      const camX = camera.position.x - root.position.x;
      const camY = camera.position.y - root.position.y;
      const camZ = camera.position.z - root.position.z;
      const dWell = Math.hypot(camX - wx, camZ - wz);
      const dTower = Math.hypot(camX - tx, camZ - tz);

      // Distance LOD for fine shaft & apartment interior detail
      detailGroup.visible = dWell < 1150 && cityDist < C.R + 1800;
      interiorGroup.visible = dTower < 480 && cityDist < C.R + 1400;

      // Waterfall scroll & cable lifts
      C.fallTex.offset.y = (t * 0.42) % 1;
      for (const l of lifts) l.cab.position.y = l.low + (l.top - l.low) * (0.5 - 0.5 * Math.cos(t * l.sp * Math.PI * 2 + l.ph));

      // Night lighting warmth
      const warm = 0.55 + nightK * 1.45;
      warmGlowM.color.setRGB(1.0, 0.84, 0.58).multiplyScalar(warm);
      trimGlowM.color.setRGB(1.0, 0.80, 0.50).multiplyScalar(0.45 + nightK * 1.45);
      porchGlowM.color.setRGB(1.0, 0.78, 0.48).multiplyScalar(0.35 + nightK * 1.65);
      liftCabM.color.setRGB(1.0, 0.92, 0.74).multiplyScalar(0.7 + nightK * 1.1);
      aptLampM.color.setRGB(1.0, 0.87, 0.65).multiplyScalar(0.7 + nightK * 1.1);

      // Rising mist puffs beside waterfall (only updated when visible)
      if (detailGroup.visible && mistMesh) {
        const yaw = Math.atan2(camX - wx, camZ - wz);
        qM.setFromAxisAngle(Y1, yaw);
        for (let k = 0; k < mistData.length; k++) {
          const m = mistData[k];
          const cyc = ((t * m.sp + m.ph) % 1 + 1) % 1;
          const [mx, mz] = toXZ(m.baseU + Math.sin(t * 0.4 + m.ph) * 4, m.baseV + Math.cos(t * 0.35 + m.ph) * 4);
          const sc = m.s * (0.65 + cyc * 0.75);
          m4M.compose(pM.set(mx, m.y0 + cyc * 42, mz), qM, sM.set(sc, sc, 1));
          mistMesh.setMatrixAt(k, m4M);
        }
        mistMesh.instanceMatrix.needsUpdate = true;
      }

      // Elevator proximity detection (Lobby door at y~0, Viewing Apartment door at y~162)
      const meX = (typeof me !== "undefined" && me ? me.x : camera.position.x) - root.position.x;
      const meZ = (typeof me !== "undefined" && me ? me.z : camera.position.z) - root.position.z;
      const dBot = Math.hypot(meX - doorBotX, meZ - doorBotZ);
      const dTop = Math.hypot(meX - doorTopX, meZ - doorTopZ);
      let nextZone = null;
      if (dBot < 3.4 && camY > -4 && camY < 9) nextZone = "lobby";
      else if (dTop < 3.4 && Math.abs(camY - (APT_Y + 1.6)) < 6) nextZone = "apt";

      elevZone = nextZone;
      if (elevZone && elevCool <= 0) {
        const el = ensurePrompt();
        if (el) {
          el.textContent = elevZone === "lobby"
            ? "[E] Elevator → Well Tower Sky Apartment (162 m)"
            : "[E] Elevator → Return to Sky Well Lobby";
          el.style.display = "block";
        }
        // Also allow walking straight up against the doors (0.7s hold within 1.5 m) to ride automatically
        const dDoor = elevZone === "lobby" ? dBot : dTop;
        if (dDoor < 1.55) {
          elevHold += dt;
          if (elevHold > 0.65) doElevator(elevZone === "lobby");
        } else elevHold = 0;
      } else {
        elevHold = 0;
        if (elevPrompt && elevPrompt.style.display !== "none") elevPrompt.style.display = "none";
      }
    },
  };
}
```

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    const add = (mesh, order) => {
      mesh.frustumCulled = false;
      mesh.userData.order = order; // 0 solid, 1 glass
      root.add(mesh);
      parts.push(mesh);
      return mesh;
    };
=======
    const add = (mesh, order, parent = root) => {
      mesh.frustumCulled = false;
      mesh.userData.order = order; // 0 solid, 1 glass
      parent.add(mesh);
      parts.push(mesh);
      return mesh;
    };
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    const WELL = { c: [-546, 873], r: 160, ro: 163.5 };
    const GTOWER = { c: [-1148, 351] };
=======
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
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    // Canal polyline (from Plaza to Sky Well culvert)
    const CANAL = [pol(112, PLAZA), pol(106, 360), pol(118, 520), pol(113, 650)];
    {
      const [px, py] = CANAL[CANAL.length - 1], dx = px - WELL.c[0], dy = py - WELL.c[1], l = Math.hypot(dx, dy);
      CANAL.push([WELL.c[0] + (dx / l) * (WELL.ro + 14), WELL.c[1] + (dy / l) * (WELL.ro + 14)]);
    }
=======
    // Canal polyline (from Plaza to organic Sky Well culvert)
    const CANAL = [pol(112, PLAZA), pol(106, 360), pol(118, 520), pol(113, 650)];
    {
      const [px, py] = CANAL[CANAL.length - 1], ca = Math.atan2(py - WELL.c[1], px - WELL.c[0]);
      CANAL.push(wellPtUV(ca, 17.5));
    }
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    const rO = (th) => {
      const d = angDiff(th, 122 * DEG);
      return 1075 + 32 * Math.sin(2 * th + 1) + 14 * Math.sin(5 * th + 2) + 185 * Math.exp(-((d / 0.25) ** 2));
    };
=======
    const rO = (th) => {
      const d = angDiff(th, 121 * DEG);
      return 1075 + 32 * Math.sin(2 * th + 1) + 14 * Math.sin(5 * th + 2) + 235 * Math.exp(-((d / 0.30) ** 2));
    };
>>>>>>> REPLACE

<<<<<<< SEARCH
      h *= sm((Math.hypot(u - WELL.c[0], v - WELL.c[1]) - WELL.ro - 45) / 70);
=======
      h *= sm((wellMargin(u, v) - 52) / 70);
>>>>>>> REPLACE

<<<<<<< SEARCH
      { id: "well",      c: WELL.c,       r: 205, pull: 330, w: 2.6 },
=======
      { id: "well",      c: WELL.c,       r: 305, pull: 420, w: 2.8 },
>>>>>>> REPLACE

<<<<<<< SEARCH
      if (Math.hypot(u - WELL.c[0], v - WELL.c[1]) < WELL.ro + 30 - margin) return true;
=======
      if (wellMargin(u, v) < 42 - margin) return true;
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      addPolyline(circlePts(WELL.c[0], WELL.c[1], 205, 44), 16, "collector", true);
      addPolyline([[WELL.c[0] + Math.cos(122 * DEG) * 205, WELL.c[1] + Math.sin(122 * DEG) * 205], pol(122, 1368)], 16, "collector");
      addPolyline([[WELL.c[0] + Math.cos(96 * DEG) * 205, WELL.c[1] + Math.sin(96 * DEG) * 205], pol(100, rO(100 * DEG))], 14, "collector");
      addPolyline([[WELL.c[0] + Math.cos(146 * DEG) * 205, WELL.c[1] + Math.sin(146 * DEG) * 205], pol(144, rO(144 * DEG))], 14, "collector");
=======
      addPolyline(Array.from({ length: 64 }, (_, i) => wellPtUV((i / 64) * Math.PI * 2, 50)), 16, "collector", true);
      addPolyline([wellPtUV(122 * DEG, 50), pol(122, 1368)], 16, "collector");
      addPolyline([wellPtUV(96 * DEG, 50), pol(98, rO(98 * DEG))], 14, "collector");
      addPolyline([wellPtUV(150 * DEG, 50), pol(148, rO(148 * DEG))], 14, "collector");
>>>>>>> REPLACE

<<<<<<< SEARCH
          if (r < 540 || r > 1340 || Math.hypot(u - WELL.c[0], v - WELL.c[1]) < WELL.ro + 65) continue;
=======
          if (r < 540 || r > 1340 || wellMargin(u, v) < 72) continue;
>>>>>>> REPLACE

<<<<<<< SEARCH
        if (Math.hypot(center[0] - WELL.c[0], center[1] - WELL.c[1]) < WELL.ro + 38) continue;
=======
        if (wellMargin(center[0], center[1]) < 46) continue;
>>>>>>> REPLACE

<<<<<<< SEARCH
            if (Math.hypot(lc[0] - WELL.c[0], lc[1] - WELL.c[1]) < WELL.ro + 34) return;
=======
            if (wellMargin(lc[0], lc[1]) < 42) return;
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      // Sky Well edge ring of cafés & homes (inside the Sky Well Ring Road)
      {
        const R0 = WELL.ro + 20, DEPTH = 11, N = 44;
        const [ex, ey] = [CANAL[CANAL.length - 2][0] - WELL.c[0], CANAL[CANAL.length - 2][1] - WELL.c[1]];
        const canalA = Math.atan2(ey, ex);
        const angGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
        C.wellRing = { R0, DEPTH, canalA, gaps: [] };
        const tones = [0xe7dcc6, 0xd9c7a8, 0xc9b49a, 0xe9e2d4, 0xb99a7c, 0xd3c3ad];
        for (let i = 0; i < N; i++) {
          const a = ((i + 0.5) / N) * Math.PI * 2;
          if (angGap(a, canalA) < 0.16) continue;
          if ([0.785, 2.356, 3.927, 5.498].some((g) => angGap(a, canalA + g) < 0.06)) continue;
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
=======
      // (Organic Sky Well cafés & balconies now built in 33w-skywell.js)
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    // Sky Well at (-546, 873)
    const [wx, wz] = toXZ(...WELL.c);
    C.well = { x: wx, z: wz, r: WELL.r, ro: WELL.ro, c: WELL.c };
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
          float hw = 2.0 + floor(hH(vec3(floor(bay / 3.0), floor(fl / 3.0), 1.0)) * 3.0);
          float hid = floor(bay / hw);
          float tone = hH(vec3(hid, floor(fl / 3.0), 2.0));
          vec3 wallC = mix(mix(vec3(0.86, 0.80, 0.70), vec3(0.72, 0.52, 0.40), step(0.55, tone)), vec3(0.62, 0.68, 0.72), step(0.82, tone));
          float seam = 1.0 - step(0.04, fract(bay / hw));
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
    {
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
          q.setFromAxisAngle(Y1, Math.atan2(x - wx, z - wz));
          m4.compose(ps.set(x, o.y, z), q, sc.set(o.w, o.h, o.d));
          pm.setMatrixAt(k, m4);
          pm.setColorAt(k, col.setHex(tones[k % tones.length]));
        });
        add(pm, 0);
      }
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
      const fa = Math.atan2(lv - WELL.c[1], lu - WELL.c[0]);
      const [fxw, fzw] = wellPt(WELL.r, fa);
      const th = Math.atan2(fxw - wx, fzw - wz);
      const fallMat = (key) => seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xdcefff, map: fallTex, transparent: true, side: THREE.DoubleSide }), key, kU));
      const fTop = top - 18;
      add(new THREE.Mesh(new THREE.CylinderGeometry(WELL.r - 9, WELL.r - 9, fTop - bot, 16, 1, true, th - 0.11, 0.22).translate(wx, (fTop + bot) / 2, wz), hullClip(fallMat("cityFall"), "cityFall2")), 1);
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
=======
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
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
        if (Math.hypot(u - WELL.c[0], v - WELL.c[1]) < WELL.ro + 2.5) return;
=======
        if (wellMargin(u, v) < 4.5) return;
>>>>>>> REPLACE

<<<<<<< SEARCH
      for (let a = 0.03; a < Math.PI * 2; a += 0.1) addLamp(WELL.c[0] + Math.cos(a) * (WELL.ro + 4), WELL.c[1] + Math.sin(a) * (WELL.ro + 4));
=======
      for (let a = 0.03; a < Math.PI * 2; a += 0.08) addLamp(...wellPtUV(a, 5.5));
>>>>>>> REPLACE

<<<<<<< SEARCH
      const skipRoad = (u, v) => segDist(u, v, CANAL) < CANAL_W + 0.6 || inRim(u, v) || Math.hypot(u - WELL.c[0], v - WELL.c[1]) < WELL.ro + 2 || Math.hypot(u, v) > RIM.r0 + 2;
=======
      const skipRoad = (u, v) => segDist(u, v, CANAL) < CANAL_W + 0.6 || inRim(u, v) || wellMargin(u, v) < 5.0 || Math.hypot(u, v) > RIM.r0 + 2;
>>>>>>> REPLACE

<<<<<<< SEARCH
        if (Math.hypot(u - WELL.c[0], v - WELL.c[1]) < WELL.ro + 6) return;
=======
        if (wellMargin(u, v) < 8.5) return;
>>>>>>> REPLACE

<<<<<<< SEARCH
      for (let a = 0; a < Math.PI * 2; a += 0.055) addTree(WELL.c[0] + Math.cos(a) * (WELL.ro + 11), WELL.c[1] + Math.sin(a) * (WELL.ro + 11));
=======
      for (let a = 0; a < Math.PI * 2; a += 0.05) {
        if (Math.abs(angDiff(a, 126 * DEG)) < 0.11) continue;
        addTree(...wellPtUV(a, 12.5));
      }
>>>>>>> REPLACE

<<<<<<< SEARCH
      if (Math.hypot((A[0] + B[0]) * 0.5 - WELL.c[0], (A[1] + B[1]) * 0.5 - WELL.c[1]) < WELL.ro + 3) return false;
=======
      if (wellMargin((A[0] + B[0]) * 0.5, (A[1] + B[1]) * 0.5) < 5.5) return false;
>>>>>>> REPLACE

<<<<<<< SEARCH
      for (let k = 0; k < 240; k++) {
        const a0 = (k / 240) * Math.PI * 2, rad = WELL.ro + 3 + r() * 15, a1 = a0 + 24 / rad;
        const A = [WELL.c[0] + Math.cos(a0) * rad, WELL.c[1] + Math.sin(a0) * rad], B = [WELL.c[0] + Math.cos(a1) * rad, WELL.c[1] + Math.sin(a1) * rad];
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
        walkers.push({ u: A[0], v: A[1], du: (B[0] - A[0]) / len, dv: (B[1] - A[1]) / len, y: 0, len, sp: 0.9 + r() * 0.6, ph: r() * 300, c: r() });
      }
      for (let k = 0; k < 80; k++) {
        const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * (WELL.r - 5), b2 = r() * Math.PI * 2;
        walkers.push({ u: WELL.c[0] + Math.cos(a) * rad, v: WELL.c[1] + Math.sin(a) * rad, du: Math.cos(b2), dv: Math.sin(b2), y: 0, len: 0.01, sp: 0, ph: 0, c: r() });
      }
=======
      // (Organic Sky Well promenade, bridge & shaft walkers are built in 33w-skywell.js)
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      // Landmark parks & pads
      disc(...WELL.c, WELL.ro + 42, "#8f8a80");
=======
      // Landmark parks & pads (organic Sky Well promenade apron + cutout)
      fillPoly(Array.from({ length: 96 }, (_, i) => wellPtUV((i / 96) * Math.PI * 2, 50)), "#8f8a80");
      fillPoly(Array.from({ length: 96 }, (_, i) => wellPtUV((i / 96) * Math.PI * 2, 3.5)), "#22262b");
>>>>>>> REPLACE

<<<<<<< SEARCH
          ` + holeGLSL).replace("#include <clipping_planes_fragment>", `if (length(vG) > ${(C.R - 1).toFixed(1)} || distance(vG, vec2(${wx.toFixed(2)}, ${wz.toFixed(2)})) < ${WELL.ro.toFixed(1)} || cityHole(vG)) discard;
          #include <clipping_planes_fragment>`);
=======
          ` + wellGLSL + holeGLSL).replace("#include <clipping_planes_fragment>", `if (length(vG) > ${(C.R - 1).toFixed(1)} || wellMarginXZ(vG) < 3.5 || cityHole(vG)) discard;
          #include <clipping_planes_fragment>`);
>>>>>>> REPLACE

<<<<<<< SEARCH
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vHL;").replace("#include <clipping_planes_fragment>", `if (distance(vHL, vec2(${wx.toFixed(2)}, ${wz.toFixed(2)})) < ${(WELL.r + 0.5).toFixed(1)}) discard;
          #include <clipping_planes_fragment>`);
=======
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vHL;\n${wellGLSL}`).replace("#include <clipping_planes_fragment>", `if (wellMarginXZ(vHL) < -18.5) discard;
          #include <clipping_planes_fragment>`);
>>>>>>> REPLACE

<<<<<<< SEARCH
        C.fallTex.offset.y = (t * 0.35) % 1;
        for (const l of C.lifts) l.cab.position.y = l.low + (l.top - l.low) * (0.5 - 0.5 * Math.cos(t * l.sp * Math.PI * 2 + l.ph));
=======
        C.skyWell.update(t, nightK, d);
>>>>>>> REPLACE

<<<<<<< SEARCH
      if (u * u + v * v < (C.R - 4) * (C.R - 4)) {
        if (C.canalD(u, v) < C.canalW) return null;
        if (C.inRim(u, v)) { const h = C.hR(Math.atan2(v, u)); if (h < -0.3 && h > -5.5) return null; }
        return C.y + C.H(u, v);
      }
=======
      if (u * u + v * v < (C.R - 4) * (C.R - 4)) {
        if (C.wellMargin(u, v) < 3.5) return null;
        if (C.canalD(u, v) < C.canalW) return null;
        if (C.inRim(u, v)) { const h = C.hR(Math.atan2(v, u)); if (h < -0.3 && h > -5.5) return null; }
        return C.y + C.H(u, v);
      }
>>>>>>> REPLACE

<<<<<<< SEARCH
      return null;
    });

    // Walking walls
=======
      return null;
    });
    for (const fn of C.wellSurfs || []) {
      SURF.push((px, pz) => {
        const [u, v] = UV(px, pz);
        const y = fn(u, v);
        return y == null ? null : C.y + y;
      });
    }

    // Walking walls
>>>>>>> REPLACE

### Round 13 Summary
- **Organic Sky Well (~2.67× area)**: Replaced the circular `r = 160` shaft with a smooth, organically contoured canyon mouth centred at `[-515, 855]` (`wellR(a)` harmonic outline averaging `r = 260 m`, curving safely inside the Rim Skyway and forming a natural cove at the Canal mouth). Updated every dependent system — ground & bottom-hull discard shaders (using exact `(D, P)`-projected `wellMarginXZ`), terrain grading `Hbase`, `HEARTS`, road graph & organic ring road, lot/block exclusion, lamps, trees, top-down plan canvas, walkers, and `SURF` walkability.
- **District Around the Opening (`33w-skywell.js`)**:
  - Three stepped, walkable rim promenades (`y = 0.05`, `-3.6`, `-7.2`) linked by 6 curved grand staircases, lined everywhere with clear glass-and-steel railings and `C.lines` collision.
  - Three walkable bridges across coves of the canyon — including an arched **Glass Skybridge** (`158°–234°`) with a see-through glass deck, a **Canal Overlook Bridge**, and a **Lower Canyon Bridge** — plus a 52 m cantilevered glass-floor viewing platform (**Sky Well Overlook** at `96°`).
  - Curved rim cafés & homes with balconies, striped awnings, and umbrella patios on both the upper plaza and middle terrace.
- **Inhabited Shaft**: Multi-tier organic ledge walkways with warm edge lighting, diagonal exterior staircases between tiers, 620 cantilevered wall homes with lit windows and porch lights, hanging garden vines & cliffside shrubs, 8 moving glass cable lifts, a parabolic waterfall plunging from the canal culvert with rising mist puffs and an underside cloud plume, 76 GPU-animated birds wheeling in the canyon, and walkers along terraces, bridges, and upper shaft ledges.
- **Well Tower & Walkable Viewing Apartment**:
  - **Location**: On the outer rim of the Sky Well at angle `126°` (city coords `u, v = wellPtUV(126°, 12)`), registered as the **`Well Tower`** waypoint (plus **`Sky Well Overlook`**).
  - **How to reach the Viewing Apartment (162 m up)**: Go to the **`Well Tower`** waypoint (or walk into the open ground lobby facing the Sky Well under the glowing *"WELL TOWER · SKY APARTMENT"* canopy). Step up to the glowing brass elevator doors at the back of the lobby and press **`E`** (or **`Enter`**, click the on-screen elevator button, or stand at the threshold for 0.7 s) to teleport up into the 162 m apartment. Use the apartment's brass elevator door the same way to return to the lobby.
  - **Interior & View**: Walkable wood-floored living room with sectional sofa, rug, coffee table, armchair, walnut/marble kitchen bar with stools & pendant lamps, potted plants, floor/cove lamps, full wall collision, floor-to-ceiling panoramic glass facing the canyon, and an open doorway onto a cantilevered **glass-floor balcony** jutting directly over the Sky Well void so you can look straight down through the shaft to the clouds/Earth below and out across the entire domed city.
- **Performance**: All repeated elements use instancing or merged BufferGeometries with shared `farLayer(..., kU)` materials, GPU-animated birds & walkers, and distance LODs (`detailGroup` & `interiorGroup`) so frame rate and far view remain intact. (Remember to load `33w-skywell.js` alongside `33g-skycity-gemini.js` in the host HTML.)

END OF ROUND 13