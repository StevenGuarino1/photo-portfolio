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
  const clusterDetailGroup = new THREE.Group();
  root.add(detailGroup, interiorGroup, clusterDetailGroup);

  const [cLastU, cLastV] = CANAL[CANAL.length - 1];
  const canalA = Math.atan2(cLastV - WELL.c[1], cLastU - WELL.c[0]);
  const TOWER_A = 126 * DEG;
  const CLUSTER_ARC = 98 / (wellR(TOWER_A) + 18);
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
vec3 hEm = glow * win * lit * (0.06 + uNight * 0.78);
// (Claude 12-08) below the shaft homes the wall is a window into each floor of the city: mall, farm hall, industry, engines
if (vHW.y < -42.0) {
  float yy = vHW.y;
  float L = yy > -78.0 ? 0.0 : (yy > -133.0 ? 1.0 : (yy > -203.0 ? 2.0 : 3.0));
  float bTop = L < 0.5 ? -42.0 : (L < 1.5 ? -78.0 : (L < 2.5 ? -133.0 : -203.0));
  float slabL = step(bTop - 5.0, yy);
  float bayW = L < 0.5 ? 8.0 : (L < 1.5 ? 12.0 : (L < 2.5 ? 16.0 : 24.0));
  float fbx = fract(vArc / bayW);
  float mull = 1.0 - step(0.05, fbx) * step(fbx, 0.95);
  vec3 lightC = L < 0.5 ? vec3(1.0, 0.92, 0.78) : (L < 1.5 ? vec3(1.0, 0.32, 0.82) : (L < 2.5 ? vec3(1.0, 0.50, 0.16) : vec3(0.35, 0.55, 1.0)));
  float kk = (L < 0.5 ? 0.42 : (L < 1.5 ? 0.34 : (L < 2.5 ? 0.30 : 0.12))) * (0.35 + 0.65 * hH(vec3(floor(vArc / bayW), L, 9.0)));
  float rowsL = (L > 0.5 && L < 1.5) ? step(0.82, fract(yy / 2.4)) : ((L > 1.5 && L < 2.5) ? step(0.9, fract(yy / 9.0)) : 0.0);
  float glassL = (1.0 - slabL) * (1.0 - mull);
  if (L > 2.5) glassL *= step(0.78, fract(yy / 7.0)); // engines: dark walls, thin slits
  diffuseColor.rgb = mix(vec3(0.15, 0.16, 0.18), vec3(0.04, 0.05, 0.06) + lightC * 0.06, glassL);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06), rowsL * glassL);
  hEm = lightC * kk * glassL * (1.0 - rowsL * 0.7) * (0.5 + 0.5 * uNight);
}`)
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
    add(new THREE.Mesh(cg, seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xbfe0f0, opacity: 0.10, side: THREE.DoubleSide }), "cityWellGlassOrg", kU))), 1);
    // (Claude 12-08) THE GLASS FLOOR: the seal under the well becomes a framed glass floor you look down through
    // (Earth below, later the main booster). Steel grid every 24 m + a heavy ring frame; same fan geometry.
    {
      const pa = cg.attributes.position, uvs = new Float32Array(pa.count * 2);
      for (let i = 0; i < pa.count; i++) { uvs[i * 2] = pa.getX(i) / 24; uvs[i * 2 + 1] = pa.getZ(i) / 24; }
      const fg = cg.clone();
      fg.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
      fg.translate(0, 0.4, 0);
      const gcv = document.createElement("canvas"); gcv.width = gcv.height = 128;
      { const g = gcv.getContext("2d"); const w = 128, h = 128; // plain canvas: keeps the see-through panes
        g.clearRect(0, 0, w, h);
        g.fillStyle = "rgba(38,44,52,0.95)";
        g.fillRect(0, 0, w, 7); g.fillRect(0, 0, 7, h);              // main beams
        g.fillStyle = "rgba(60,68,78,0.6)";
        g.fillRect(0, h / 2 - 1, w, 2); g.fillRect(w / 2 - 1, 0, 2, h); } // pane mullions
      const gridTex = new THREE.CanvasTexture(gcv);
      gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping; gridTex.colorSpace = THREE.SRGBColorSpace; gridTex.anisotropy = 8;
      const gm = farLayer(new THREE.MeshBasicMaterial({ map: gridTex, alphaTest: 0.5, side: THREE.DoubleSide }), "cityWellFloorGrid", kU); // cut-out, not blended (blended came out black)
      add(new THREE.Mesh(fg, gm), 0);
      // heavy ring frame where the glass meets the shaft wall
      const rp = [], ri = [];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        for (const off of [SHAFT_OFF + 1, SHAFT_OFF - 5]) {
          const [x, z] = wellPtXZ(a, off);
          rp.push(x, coneY(Math.hypot(x, z)) + 2.2, z);
        }
        if (i > 0) { const k = i * 2; ri.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      }
      const rg = new THREE.BufferGeometry();
      rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
      rg.setIndex(ri);
      rg.computeVertexNormals();
      add(new THREE.Mesh(rg, farLayer(new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.5, metalness: 0.7, side: THREE.DoubleSide }), "cityWellFloorRing", kU)), 0);
    }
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
        if (Math.abs(angDiff(a0, canalA)) < 0.07 || (oMid > 4 && Math.abs(angDiff(a0, TOWER_A)) < CLUSTER_ARC)) continue;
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
      if (Math.abs(angDiff(a, canalA)) < 0.14 || Math.abs(angDiff(a, TOWER_A)) < CLUSTER_ARC) continue;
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
      const onT = k >= 140;
      if (Math.abs(angDiff(a, canalA)) < 0.15 || (!onT && Math.abs(angDiff(a, TOWER_A)) < CLUSTER_ARC)) continue;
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
    for (let y = -22; y > Math.max(BOT + 20, -41); y -= TIER_STEP) { // (Claude) homes only in the top band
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
      const [ux, uv] = wellPtUV(a, SHAFT_OFF), floorY = Math.max(coneY(Math.hypot(...toXZ(ux, uv))) + 10, -40);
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
      const [x, z] = wellPtXZ(a, SHAFT_OFF - 0.6), low = Math.max(coneY(Math.hypot(x, z)) + 16, -40);
      const y = -7.2 - r() * Math.max(10, -7.2 - low);
      if (y >= low) vines.push({ x, z, a, y, w: 1.8 + r() * 3.4, l: 7 + r() * 28 });
    }
    for (let k = 0; k < 280; k++) {
      const a = r() * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.1) continue;
      const onRim = k < 90, off = onRim ? (k < 45 ? -10.8 : -18.5) : SHAFT_OFF - 3.6;
      const [x, z] = wellPtXZ(a, off), low = Math.max(coneY(Math.hypot(x, z)) + 16, -40);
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

  // 8. SKYWELL RESIDENCES: LUXURY RESIDENTIAL CLUSTER + LIVED-IN APARTMENTS + OWNER'S 330 m² RESIDENCE
  const FLOOR_H = 3.55, LOBBY_H = 9.0;
  const APT_Y = 152.0, APT_H = 7.0; // Double-height signature residence at Floor 42 (y=152..159 m)
  const UPPER_Y0 = 160.0, UPPER_FL = 7, TOWER_ROOF = UPPER_Y0 + UPPER_FL * FLOOR_H;

  const [tu, tv] = wellPtUV(TOWER_A, 12.0), [tx, tz] = toXZ(tu, tv);
  const tAng = TOWER_A + Math.PI / 2; // local +X = rim tangent, local +Z = inward over Sky Well & City
  const [tf1, tf2] = [e1(tAng), e2(tAng)], tRot = rotFor(tAng);
  const tUV = (lx, lz) => [tu + tf1[0] * lx + tf2[0] * lz, tv + tf1[1] * lx + tf2[1] * lz];
  const tWall = (x0, z0, x1, z1, y0, y1) => { const [u0, v0] = tUV(x0, z0), [u1, v1] = tUV(x1, z1); C.lines.push([u0, v0, u1, v1, y0, y1]); };
  const tBoxWall = (cx, cz, hx, hz, y0, y1) => {
    tWall(cx - hx, cz - hz, cx + hx, cz - hz, y0, y1);
    tWall(cx + hx, cz - hz, cx + hx, cz + hz, y0, y1);
    tWall(cx + hx, cz + hz, cx - hx, cz + hz, y0, y1);
    tWall(cx - hx, cz + hz, cx - hx, cz - hz, y0, y1);
  };

  // Shared luxury residential architectural materials (pale limestone, warm timber, dark bronze, glass)
  const resStoneM = farLayer(new THREE.MeshStandardMaterial({ color: 0xddd6c9, roughness: 0.80, metalness: 0.04 }), "resStone", kU);
  const resTimberM = farLayer(new THREE.MeshStandardMaterial({ color: 0x9b724c, roughness: 0.68, metalness: 0.05 }), "resTimber", kU);
  const resMullionM = farLayer(new THREE.MeshStandardMaterial({ color: 0x32363d, roughness: 0.36, metalness: 0.72 }), "resMullion", kU);
  const resGlassM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xcfe8f6, opacity: 0.11, side: THREE.DoubleSide }), "resPanGlass", kU));
  const resRailGlassM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xc2e2f2, opacity: 0.20, side: THREE.DoubleSide }), "resBalcGlass", kU));
  const aptLampM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe6bd }), "aptLamp", kU);
  const aptBalcGlowM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffd796 }), "aptBalcGlow", kU);
  const aptFireM = farLayer(new THREE.MeshBasicMaterial({ color: 0xff9244 }), "aptFireGlow", kU);
  const aptScreenM = farLayer(new THREE.MeshBasicMaterial({ color: 0x9ec8e8 }), "aptScreenGlow", kU);
  const aptLights = [];
  let lobbyLight = null;

  // Procedural Interior-Mapping (3D Parallax) Facade Shader for lived-in apartments
  const resFacadeMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.14 }), "resAptFacade", kU);
  {
    const prevRF = resFacadeMat.onBeforeCompile;
    resFacadeMat.onBeforeCompile = (sh, rr) => {
      prevRF(sh, rr);
      Object.assign(sh.uniforms, cityU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vAptUV;\nvarying vec3 vAptWPos;\nvarying vec3 vAptWNrm;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAptUV = uv;\nvAptWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvAptWNrm = normalize(mat3(modelMatrix) * objectNormal);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
varying vec2 vAptUV;
varying vec3 vAptWPos;
varying vec3 vAptWNrm;
uniform float uNight;
uniform float uTime;
float aptH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
float aptBay = vAptUV.x / 4.2, aptFlr = vAptUV.y / 3.55;
float aFx = fract(aptBay), aFy = fract(aptFlr);
vec2 aRm = vec2(floor(aptBay), floor(aptFlr)), aUnit = vec2(floor(aptBay * 0.5), floor(aptFlr));
float aAA = clamp(max(fwidth(aptBay), fwidth(aptFlr)) * 1.45 - 0.16, 0.0, 1.0);
float aSlab = 1.0 - step(0.15, aFy) * step(aFy, 0.96);
float aMul = max(1.0 - step(0.032, aFx) * step(aFx, 0.968), step(0.488, aFx) * step(aFx, 0.512));
float aWin = (1.0 - aSlab) * (1.0 - aMul * (1.0 - aAA));
float aH1 = aptH(aUnit + 1.3), aH2 = aptH(aUnit + 7.9), aH3 = aptH(aRm + 3.1), aH4 = aptH(aRm + 11.4);
float aLit = step(aptH(aUnit + 5.7), 0.34 + 0.44 * uNight);
float aTV = (1.0 - aLit) * step(0.88, aptH(aRm + 19.2)) * uNight;
vec3 aLightCol = mix(vec3(1.0, 0.77, 0.49), vec3(1.0, 0.91, 0.73), aH2);
vec3 aWallCol = mix(mix(vec3(0.89, 0.85, 0.78), vec3(0.80, 0.76, 0.70), aH1), vec3(0.76, 0.64, 0.55), step(0.76, aH1));

vec3 aRayW = normalize(vAptWPos - cameraPosition), aNrmW = normalize(vAptWNrm);
vec3 aTanW = normalize(vec3(aNrmW.z, 0.0, -aNrmW.x) + vec3(0.00001, 0.0, 0.0));
float aRy0 = clamp((aFy - 0.15) / 0.81, 0.002, 0.998);
float aRx = dot(aRayW, aTanW) / 4.2, aRy = aRayW.y / 2.88, aRz = max(0.08, -dot(aRayW, aNrmW)) / 4.6;
float aSRx = abs(aRx) < 0.0001 ? 0.0001 : aRx, aSRy = abs(aRy) < 0.0001 ? 0.0001 : aRy;
float tBk = 1.0 / aRz, tX = (step(0.0, aSRx) - aFx) / aSRx, tY = (step(0.0, aSRy) - aRy0) / aSRy;
float tHit = min(tBk, min(tX, tY));
vec3 hp = vec3(aFx + aRx * tHit, aRy0 + aRy * tHit, aRz * tHit);

vec3 roomC = aWallCol * (0.92 - hp.z * 0.28);
float lampGlow = 0.0;
if (tY <= tBk && tY <= tX) {
  if (aSRy > 0.0) {
    roomC = vec3(0.93, 0.90, 0.85) * (0.95 - hp.z * 0.18);
    lampGlow = (1.0 - smoothstep(0.08, 0.17, length(hp.xz - vec2(0.5, 0.45)))) * 1.15;
  } else {
    float rug = step(0.20, hp.x) * step(hp.x, 0.80) * step(0.18, hp.z) * step(hp.z, 0.78);
    roomC = mix(vec3(0.52, 0.37, 0.25), vec3(0.76, 0.71, 0.63), rug * step(0.35, aH3));
  }
} else if (tBk <= tX) {
  float art = step(0.30, hp.x) * step(hp.x, 0.70) * step(0.42, hp.y) * step(hp.y, 0.78) * step(0.40, aH3);
  roomC = mix(roomC, mix(vec3(0.56, 0.32, 0.24), vec3(0.24, 0.34, 0.44), aH4), art);
  lampGlow = 0.25 * exp(-length(hp.xy - vec2(0.5, 0.62)) * 2.8);
}

float tMid = 0.44 / aRz;
if (tMid < tHit && aAA < 0.75) {
  vec2 mp = vec2(aFx + aRx * tMid, aRy0 + aRy * tMid);
  float sofa = step(0.18, mp.x) * step(mp.x, 0.76) * step(mp.y, 0.29) * step(0.30, aH3);
  float plant = step(0.78, mp.x) * step(mp.x, 0.93) * step(mp.y, 0.56) * step(0.48, aH4);
  float flamp = step(0.10, mp.x) * step(mp.x, 0.19) * step(0.45, mp.y) * step(mp.y, 0.64) * step(0.55, aH2);
  float px = 0.46 + sin(uTime * 0.28 + aH3 * 18.0) * 0.10;
  float person = clamp(step(abs(mp.x - px), 0.055) * step(mp.y, 0.54) + step(length(vec2((mp.x - px) * 1.4, mp.y - 0.60)), 0.065), 0.0, 1.0) * step(0.84, aptH(aRm + 29.1)) * aLit;
  roomC = mix(roomC, vec3(0.16, 0.13, 0.11), max(max(sofa, plant), person) * 0.72 * (1.0 - aAA));
  lampGlow = max(lampGlow, flamp * 0.95);
}

float cW = mix(0.05, 0.27, aH4);
float drape = clamp(max(max(step(aFx, cW), step(1.0 - cW, aFx)) * step(0.32, aH3), step(0.84 - aH4 * 0.22, aFy) * step(0.74, aH1)), 0.0, 1.0) * (1.0 - aAA * 0.7);
roomC = mix(roomC, vec3(0.86, 0.82, 0.75) * (0.88 + 0.12 * sin(aFx * 95.0)) * (0.65 + 0.35 * aLit), drape * 0.78);

float fres = pow(1.0 - clamp(-dot(aRayW, aNrmW), 0.0, 1.0), 3.0);
vec3 skyRefl = mix(vec3(0.56, 0.69, 0.79), vec3(0.08, 0.11, 0.17), uNight);
vec3 glassCol = mix(mix(roomC * (0.48 + 0.32 * aLit), skyRefl, 0.34 + 0.44 * fres), mix(roomC * (0.06 + 0.26 * aLit), skyRefl, 0.18 + 0.38 * fres), uNight);
vec3 slabCol = mix(vec3(0.86, 0.82, 0.76), vec3(0.75, 0.71, 0.65), step(0.955, aFy));
diffuseColor.rgb = mix(mix(slabCol, vec3(0.19, 0.18, 0.17), aMul * (1.0 - aSlab)), glassCol, aWin);
vec3 aptEm = aLightCol * aLit * aWin * (0.06 + uNight * (0.58 + lampGlow * 0.75)) * mix(roomC, vec3(1.0), 0.35 + lampGlow * 0.45) + vec3(0.35, 0.56, 0.82) * aTV * aWin * 0.45;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.78, 0.34, aMul * (1.0 - aSlab)), 0.10, aWin);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += aptEm;");
    };
    resFacadeMat.customProgramCacheKey = () => "resAptFacade1";
  }

  const pushBox = (arr, x, y, z, sx, sy, sz, mat) => {
    const g = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);
    if (mat) g.applyMatrix4(mat);
    arr.push(g);
  };
  const pushFacadeQuad = (out, p0, p1, p2, p3, nx, nz, u0, u1, v0, v1, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]], 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
    if (mat) g.applyMatrix4(mat);
    out.push(g);
  };
  const pushFacadeBox = (out, x0, x1, y0, y1, z0, z1, uSeed, mat) => {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0;
    pushFacadeQuad(out, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],  0,  1, uSeed, uSeed + w, 0, h, mat);
    pushFacadeQuad(out, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0],  0, -1, uSeed + 105, uSeed + 105 + w, 0, h, mat);
    pushFacadeQuad(out, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1],  1,  0, uSeed + 210, uSeed + 210 + d, 0, h, mat);
    pushFacadeQuad(out, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1,  0, uSeed + 315, uSeed + 315 + d, 0, h, mat);
  };

  // --- 8A & 8B. WELL TOWER SHELL + 6 NEIGHBOURING LUXURY TOWERS (MERGED + INSTANCED BALCONIES) ---
  {
    const clFacade = [], clStone = [], clTimber = [], clMullion = [], clGlass = [], clRailGlass = [], clGlow = [];
    const balcPlanters = [], balcFurniture = [], balcLights = [], balcPeople = [];
    const rCl = rng(1414), Y1 = new THREE.Vector3(0, 1, 0);

    const addTowerBalconies = (x0, x1, y0, floors, z0, z1, m4, seed, opts = {}) => {
      const w = x1 - x0, d = z1 - z0, pL = new THREE.Vector3();
      for (let fl = 0; fl < floors; fl++) {
        const y = y0 + fl * FLOOR_H;
        const h = (n) => { const s = Math.sin((fl + 1) * 12.9898 + seed * 78.233 + n * 37.719) * 43758.5453; return s - Math.floor(s); };
        if (h(1) < 0.72 || (opts.isMain && fl >= floors - 4)) {
          const mode = (fl + Math.floor(seed)) % 3;
          const bx0 = mode === 1 ? x0 + w * 0.28 : x0 + 0.8;
          const bx1 = mode === 0 ? x0 + w * 0.56 : x1 - 0.8;
          const bw = bx1 - bx0, bcx = (bx0 + bx1) * 0.5, bd = 2.6 + (mode === 2 ? 0.5 : 0);
          pushBox(clStone, bcx, y + 0.14, z1 + bd * 0.5, bw, 0.28, bd, m4);
          pushBox(clTimber, bcx, y - 0.03, z1 + bd * 0.5, bw - 0.15, 0.08, bd - 0.12, m4);
          pushBox(clRailGlass, bcx, y + 0.78, z1 + bd - 0.06, bw, 1.06, 0.04, m4);
          pushBox(clRailGlass, bx0 + 0.05, y + 0.78, z1 + bd * 0.5, 0.04, 1.06, bd, m4);
          pushBox(clRailGlass, bx1 - 0.05, y + 0.78, z1 + bd * 0.5, 0.04, 1.06, bd, m4);
          pushBox(clMullion, bcx, y + 1.32, z1 + bd - 0.06, bw + 0.06, 0.06, 0.08, m4);
          if (h(2) < 0.65) { pL.set(bx0 + 1.1 + h(3) * (bw - 2.2), y + 0.28, z1 + bd - 0.75).applyMatrix4(m4); balcPlanters.push({ x: pL.x, y: pL.y, z: pL.z, s: 0.85 + h(4) * 0.55 }); }
          if (h(5) < 0.45 && bw > 6) { pL.set(bcx + (h(6) - 0.5) * (bw - 3.5), y + 0.28, z1 + bd * 0.52).applyMatrix4(m4); balcFurniture.push({ x: pL.x, y: pL.y, z: pL.z, rot: opts.rot || 0 }); }
          if (h(7) < 0.52) { pL.set(bcx, y + 2.45, z1 + 0.14).applyMatrix4(m4); balcLights.push({ x: pL.x, y: pL.y, z: pL.z, rot: opts.rot || 0 }); }
          if (opts.nearApt && y > 122 && y < 176 && h(8) < 0.26) { pL.set(bcx + (h(9) - 0.5) * (bw - 2.4), y + 0.28, z1 + bd - 0.85).applyMatrix4(m4); balcPeople.push({ x: pL.x, y: pL.y, z: pL.z, rot: opts.rot || 0, c: h(10) }); }
        }
        for (const sgn of [-1, 1]) {
          if (h(11 + sgn) > 0.46) continue;
          const sx = sgn > 0 ? x1 : x0, sd = 2.2, bw = Math.min(d - 2.4, d * 0.52);
          const bcz = Math.min(z1 - bw * 0.5 - 0.8, z0 + 1.2 + ((fl + (sgn > 0 ? 1 : 0)) % 2) * (d * 0.32) + bw * 0.5);
          pushBox(clStone, sx + sgn * sd * 0.5, y + 0.14, bcz, sd, 0.28, bw, m4);
          pushBox(clTimber, sx + sgn * sd * 0.5, y - 0.03, bcz, sd - 0.12, 0.08, bw - 0.12, m4);
          pushBox(clRailGlass, sx + sgn * (sd - 0.06), y + 0.78, bcz, 0.04, 1.06, bw, m4);
          pushBox(clMullion, sx + sgn * (sd - 0.06), y + 1.32, bcz, 0.08, 0.06, bw + 0.06, m4);
          if (h(13 + sgn) < 0.58) { pL.set(sx + sgn * (sd - 0.65), y + 0.28, bcz + (h(14) - 0.5) * (bw - 1.8)).applyMatrix4(m4); balcPlanters.push({ x: pL.x, y: pL.y, z: pL.z, s: 0.8 + h(15) * 0.5 }); }
          if (h(16 + sgn) < 0.48) { pL.set(sx + sgn * 0.14, y + 2.45, bcz).applyMatrix4(m4); balcLights.push({ x: pL.x, y: pL.y, z: pL.z, rot: (opts.rot || 0) + Math.PI * 0.5 }); }
          if (opts.nearApt && y > 130 && y < 172 && h(18 + sgn) < 0.32) { pL.set(sx + sgn * (sd - 0.78), y + 0.28, bcz).applyMatrix4(m4); balcPeople.push({ x: pL.x, y: pL.y, z: pL.z, rot: (opts.rot || 0) + sgn * Math.PI * 0.5, c: h(19) }); }
        }
      }
    };

    // Main Skywell Residence Tower (40 lower floors + Owner's double-height Floor 42 + 7 upper floors + roof garden)
    const mTower = new THREE.Matrix4().compose(new THREE.Vector3(tx, 0, tz), new THREE.Quaternion().setFromAxisAngle(Y1, tRot), new THREE.Vector3(1, 1, 1));
    const W_HW = 12.6, Z_BACK = -8.4, Z_FRONT = 16.8, Z_UP_FRONT = 12.6, lowFloors = 40, lowTop = LOBBY_H + lowFloors * FLOOR_H;
    pushFacadeBox(clFacade, -W_HW, W_HW, LOBBY_H, lowTop, Z_BACK, Z_FRONT, 10.0, mTower);
    for (const sx of [-W_HW, W_HW]) for (const sz of [Z_BACK, Z_FRONT]) pushBox(clStone, sx, (LOBBY_H + lowTop) * 0.5, sz, 0.95, lowTop - LOBBY_H, 0.95, mTower);
    for (const yBand of [LOBBY_H, 37.4, 65.8, 94.2, 122.6, lowTop]) pushBox(clStone, 0, yBand, (Z_BACK + Z_FRONT) * 0.5, W_HW * 2 + 0.8, 0.42, Z_FRONT - Z_BACK + 0.8, mTower);
    pushBox(clStone, 0, LOBBY_H - 0.35, 12.2, W_HW * 2 + 0.4, 0.70, 9.4, mTower);
    pushBox(clTimber, 0, LOBBY_H - 0.74, 12.2, W_HW * 2 - 0.4, 0.10, 8.8, mTower);
    pushBox(clGlow, 0, LOBBY_H - 0.80, 16.3, W_HW * 2 - 1.2, 0.10, 0.14, mTower);
    for (const px of [-11.4, -5.6, 5.6, 11.4]) {
      const A = new THREE.Vector3(px, 0, 7.2), B = new THREE.Vector3(px, LOBBY_H - 0.5, 14.8), d = B.clone().sub(A);
      const q = new THREE.Quaternion().setFromUnitVectors(Y1, d.clone().normalize());
      clStone.push(new THREE.BoxGeometry(0.95, d.length(), 1.15).applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))).applyMatrix4(mTower));
    }
    // Ground lobby architecture + 3-bay elevator bank
    pushBox(clStone, 0, LOBBY_H * 0.5, -5.0, W_HW * 2, LOBBY_H, 6.8, mTower);
    pushBox(clStone, -11.4, LOBBY_H * 0.5, 2.6, 2.4, LOBBY_H, 10.2, mTower);
    pushBox(clStone,  11.4, LOBBY_H * 0.5, 2.6, 2.4, LOBBY_H, 10.2, mTower);
    pushBox(clGlass, -6.9, LOBBY_H * 0.5, 7.6, 6.6, LOBBY_H - 0.5, 0.08, mTower);
    pushBox(clGlass,  6.9, LOBBY_H * 0.5, 7.6, 6.6, LOBBY_H - 0.5, 0.08, mTower);
    pushBox(clGlass,  0.0, 6.4, 7.6, 7.2, 4.8, 0.08, mTower);
    for (const mx of [-10.2, -7.0, -3.6, 3.6, 7.0, 10.2]) pushBox(clMullion, mx, LOBBY_H * 0.5, 7.62, 0.16, LOBBY_H, 0.22, mTower);
    pushBox(clMullion, 0, 4.05, 7.62, 7.3, 0.20, 0.26, mTower);
    pushBox(clStone, 0, 4.55, 9.1, 12.2, 0.36, 3.2, mTower);
    pushBox(clTimber, 0, 4.33, 9.1, 11.8, 0.10, 2.9, mTower);
    pushBox(clGlow, 0, 4.26, 10.45, 10.8, 0.08, 0.10, mTower);
    for (const ex of [-3.8, 0, 3.8]) {
      pushBox(clMullion, ex, 1.65, -1.55, 2.9, 3.3, 0.28, mTower);
      pushBox(clStone, ex - 0.62, 1.52, -1.44, 1.15, 2.95, 0.12, mTower);
      pushBox(clStone, ex + 0.62, 1.52, -1.44, 1.15, 2.95, 0.12, mTower);
      pushBox(clGlow, ex, 3.16, -1.38, 2.1, 0.14, 0.08, mTower);
    }
    // Owner's floor slabs, rear core, upper 7 floors & landscaped roof crown
    pushBox(clStone, 0, 151.5, 4.3, W_HW * 2 + 0.6, 1.0, 26.0, mTower);
    pushBox(clTimber, 0, 150.96, 15.8, W_HW * 2, 0.10, 4.2, mTower);
    pushBox(clStone, 0, 159.5, 4.8, W_HW * 2 + 0.6, 1.0, 26.8, mTower);
    pushBox(clTimber, 0, 158.95, 16.5, W_HW * 2, 0.12, 3.8, mTower);
    pushBox(clRailGlass, 0, UPPER_Y0 + 0.62, 17.85, W_HW * 2, 1.12, 0.04, mTower);
    pushBox(clRailGlass, -W_HW, UPPER_Y0 + 0.62, 15.2, 0.04, 1.12, 5.3, mTower);
    pushBox(clRailGlass,  W_HW, UPPER_Y0 + 0.62, 15.2, 0.04, 1.12, 5.3, mTower);
    pushBox(clMullion, 0, UPPER_Y0 + 1.20, 17.85, W_HW * 2 + 0.1, 0.07, 0.08, mTower);
    pushFacadeBox(clFacade, -W_HW, W_HW, APT_Y, APT_Y + APT_H, Z_BACK, 2.8, 52.0, mTower);
    pushFacadeBox(clFacade, -W_HW, W_HW, UPPER_Y0, TOWER_ROOF, Z_BACK, Z_UP_FRONT, 88.0, mTower);
    for (const sx of [-W_HW, W_HW]) for (const sz of [Z_BACK, Z_UP_FRONT]) pushBox(clStone, sx, (UPPER_Y0 + TOWER_ROOF) * 0.5, sz, 0.90, TOWER_ROOF - UPPER_Y0, 0.90, mTower);
    pushBox(clStone, 0, TOWER_ROOF + 0.45, (Z_BACK + Z_UP_FRONT) * 0.5, W_HW * 2 + 0.6, 0.9, Z_UP_FRONT - Z_BACK + 0.6, mTower);
    pushBox(clRailGlass, 0, TOWER_ROOF + 1.55, Z_UP_FRONT + 0.15, W_HW * 2, 1.4, 0.06, mTower);
    pushBox(clRailGlass, 0, TOWER_ROOF + 1.55, Z_BACK - 0.15, W_HW * 2, 1.4, 0.06, mTower);
    pushBox(clStone, 0, TOWER_ROOF + 2.4, -1.5, 14.5, 3.8, 9.5, mTower);
    pushBox(clTimber, 0, TOWER_ROOF + 4.45, 5.2, 16.0, 0.24, 6.2, mTower);
    for (const px of [-7.4, -2.5, 2.5, 7.4]) pushBox(clMullion, px, TOWER_ROOF + 2.6, 8.0, 0.24, 3.6, 0.24, mTower);
    pushBox(clGlow, 0, TOWER_ROOF + 0.98, Z_UP_FRONT + 0.28, W_HW * 2 - 0.8, 0.14, 0.14, mTower);
    for (const [rx, rz] of [[-10.2, 9.5], [-6.0, 10.2], [6.0, 10.2], [10.2, 9.5], [-10.0, 2.0], [10.0, 2.0]]) {
      const p = new THREE.Vector3(rx, TOWER_ROOF + 0.9, rz).applyMatrix4(mTower);
      balcPlanters.push({ x: p.x, y: p.y, z: p.z, s: 1.55 });
    }
    addTowerBalconies(-W_HW, W_HW, LOBBY_H + FLOOR_H, lowFloors - 1, Z_BACK, Z_FRONT, mTower, 1.1, { isMain: true, nearApt: true, rot: tRot });
    addTowerBalconies(-W_HW, W_HW, UPPER_Y0 + FLOOR_H, UPPER_FL - 1, Z_BACK, Z_UP_FRONT, mTower, 4.7, { isMain: true, nearApt: true, rot: tRot });

    // Six neighbouring luxury residential towers on the rim & inland courtyard
    const rT = wellR(TOWER_A) + 16.0, dA = (m) => m / rT;
    const neighbours = [
      { a: TOWER_A - dA(44), off: 16, w: 21.0, d: 21.0, fl: 44, topFl: 6, nearApt: true,  seed: 11.3 },
      { a: TOWER_A + dA(44), off: 16, w: 21.0, d: 16.8, fl: 42, topFl: 5, nearApt: true,  seed: 23.7 },
      { a: TOWER_A - dA(79), off: 19, w: 16.8, d: 16.8, fl: 29, topFl: 4, nearApt: false, seed: 35.1 },
      { a: TOWER_A + dA(79), off: 19, w: 16.8, d: 16.8, fl: 25, topFl: 4, nearApt: false, seed: 47.9 },
      { a: TOWER_A + dA(23), off: 52, w: 25.2, d: 16.8, fl: 36, topFl: 5, nearApt: false, seed: 59.4 },
      { a: TOWER_A - dA(25), off: 54, w: 21.0, d: 16.8, fl: 32, topFl: 5, nearApt: false, seed: 71.8 },
    ];
    for (const nb of neighbours) {
      const [nu, nv] = wellPtUV(nb.a, nb.off + nb.d * 0.42), [nx, nz] = toXZ(nu, nv);
      const nAng = nb.a + Math.PI / 2, nRot = rotFor(nAng), g0 = H(nu, nv), lobH = 7.5;
      const midFl = nb.fl - nb.topFl, midTop = g0 + lobH + midFl * FLOOR_H, roofY = midTop + nb.topFl * FLOOR_H;
      const hw = nb.w * 0.5, hd = nb.d * 0.5;
      const mN = new THREE.Matrix4().compose(new THREE.Vector3(nx, 0, nz), new THREE.Quaternion().setFromAxisAngle(Y1, nRot), new THREE.Vector3(1, 1, 1));
      pushBox(clStone, 0, g0 + lobH * 0.5 - 0.75, -hd * 0.15, nb.w + 0.4, lobH + 1.5, nb.d * 0.72, mN);
      pushBox(clGlass, 0, g0 + lobH * 0.5, hd - 0.25, nb.w - 2.4, lobH - 0.6, 0.12, mN);
      for (const px of [-hw + 0.6, -hw * 0.35, hw * 0.35, hw - 0.6]) pushBox(clStone, px, g0 + lobH * 0.5, hd - 0.2, 0.9, lobH, 0.9, mN);
      pushBox(clTimber, 0, g0 + 4.2, hd + 1.0, nb.w * 0.52, 0.22, 2.2, mN);
      pushBox(clGlow, 0, g0 + 4.05, hd + 1.95, nb.w * 0.46, 0.08, 0.10, mN);
      pushFacadeBox(clFacade, -hw, hw, g0 + lobH, midTop, -hd, hd, nb.seed * 17.0, mN);
      for (const sx of [-hw, hw]) for (const sz of [-hd, hd]) pushBox(clStone, sx, (g0 + lobH + midTop) * 0.5, sz, 0.85, midTop - (g0 + lobH), 0.85, mN);
      pushBox(clStone, 0, midTop + 0.25, 0, nb.w + 0.6, 0.5, nb.d + 0.6, mN);
      const thw = Math.max(6.3, hw - 2.1), thd = Math.max(6.3, hd - 2.1);
      pushFacadeBox(clFacade, -thw, thw, midTop + 0.5, roofY, -thd, thd, nb.seed * 31.0, mN);
      pushBox(clStone, 0, roofY + 0.4, 0, thw * 2 + 0.5, 0.8, thd * 2 + 0.5, mN);
      pushBox(clRailGlass, 0, roofY + 1.35, thd + 0.1, thw * 2, 1.2, 0.06, mN);
      pushBox(clTimber, 0, roofY + 3.2, 0, thw * 1.3, 0.22, thd * 1.1, mN);
      pushBox(clGlow, 0, roofY + 0.85, thd + 0.22, thw * 1.9, 0.12, 0.12, mN);
      for (const sgn of [-1, 1]) {
        const p1 = new THREE.Vector3(sgn * (hw - 1.4), midTop + 0.5, hd - 1.2).applyMatrix4(mN);
        const p2 = new THREE.Vector3(sgn * (thw - 1.5), roofY + 0.8, thd - 1.4).applyMatrix4(mN);
        balcPlanters.push({ x: p1.x, y: p1.y, z: p1.z, s: 1.35 }, { x: p2.x, y: p2.y, z: p2.z, s: 1.5 });
      }
      if (nb.nearApt) { const pl = new THREE.Vector3(0, roofY + 2.9, thd * 0.35).applyMatrix4(mN); balcLights.push({ x: pl.x, y: pl.y, z: pl.z, rot: nRot }); }
      addTowerBalconies(-hw, hw, g0 + lobH + FLOOR_H, midFl - 1, -hd, hd, mN, nb.seed, { nearApt: nb.nearApt, rot: nRot });
      addTowerBalconies(-thw, thw, midTop + 0.5 + FLOOR_H, nb.topFl - 1, -thd, thd, mN, nb.seed + 5.2, { nearApt: nb.nearApt, rot: nRot });
      rect(nu, nv, nAng, hw + 0.4, hd + 0.4, g0 - 1.5, roofY + 2);
    }

    add(new THREE.Mesh(safeMerge(clFacade), resFacadeMat), 0);
    add(new THREE.Mesh(safeMerge(clStone), resStoneM), 0);
    add(new THREE.Mesh(safeMerge(clTimber), resTimberM), 0);
    add(new THREE.Mesh(safeMerge(clMullion), resMullionM), 0);
    add(new THREE.Mesh(safeMerge(clGlow), canopyGlowM), 0);
    add(new THREE.Mesh(safeMerge(clGlass), resGlassM), 1);
    add(new THREE.Mesh(safeMerge(clRailGlass), resRailGlassM), 1);

    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
    if (balcPlanters.length) {
      const potM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.34, 0.55, 8).translate(0, 0.28, 0), resStoneM, balcPlanters.length);
      const bushG = safeMerge([new THREE.DodecahedronGeometry(0.58, 0).translate(0, 0.92, 0), new THREE.DodecahedronGeometry(0.40, 0).translate(0.24, 1.28, -0.10)]);
      const bushM = new THREE.InstancedMesh(bushG, farLayer(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), "clBalcLeaf", kU), balcPlanters.length);
      q.identity();
      balcPlanters.forEach((o, k) => { m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(o.s, o.s, o.s)); potM.setMatrixAt(k, m4); bushM.setMatrixAt(k, m4); bushM.setColorAt(k, col.setHSL(0.28 + (rCl() - 0.5) * 0.07, 0.44, 0.25 + rCl() * 0.14)); });
      add(potM, 0, clusterDetailGroup); add(bushM, 0, clusterDetailGroup);
    }
    if (balcFurniture.length) {
      const furnG = safeMerge([new THREE.CylinderGeometry(0.42, 0.42, 0.05, 8).translate(0, 0.72, 0), new THREE.CylinderGeometry(0.05, 0.06, 0.72, 6).translate(0, 0.36, 0), new THREE.BoxGeometry(0.55, 0.45, 0.55).translate(-0.78, 0.24, 0), new THREE.BoxGeometry(0.55, 0.45, 0.55).translate(0.78, 0.24, 0)]);
      const furnM = new THREE.InstancedMesh(furnG, resTimberM, balcFurniture.length);
      balcFurniture.forEach((o, k) => { q.setFromAxisAngle(Y1, o.rot); furnM.setMatrixAt(k, m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(1, 1, 1))); });
      add(furnM, 0, clusterDetailGroup);
    }
    if (balcLights.length) {
      const blM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.14, 0.16), aptBalcGlowM, balcLights.length);
      balcLights.forEach((o, k) => { q.setFromAxisAngle(Y1, o.rot); blM.setMatrixAt(k, m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(1, 1, 1))); });
      add(blM, 0, clusterDetailGroup);
    }
    if (balcPeople.length) {
      const colored = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
      const nbPG = mergeGeometries([colored(new THREE.CylinderGeometry(0.14, 0.13, 0.86, 6).translate(0, 0.44, 0), 0x2a3140), colored(new THREE.CylinderGeometry(0.19, 0.15, 0.56, 7).translate(0, 1.15, 0), 0xffffff), colored(new THREE.SphereGeometry(0.11, 7, 6).translate(0, 1.58, 0), 0xe6c1a2)]);
      const nbPM = new THREE.InstancedMesh(nbPG, farLayer(new THREE.MeshLambertMaterial({ vertexColors: true }), "clBalcPeople", kU), balcPeople.length);
      const pCols = [0xc94a38, 0x356b96, 0xded8cc, 0x3c7a57, 0xd8a24a, 0x6f4e7c, 0x384354];
      balcPeople.forEach((o, k) => { q.setFromAxisAngle(Y1, o.rot); nbPM.setMatrixAt(k, m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(1, 1, 1))); nbPM.setColorAt(k, col.setHex(pCols[Math.floor(o.c * pCols.length)])); });
      add(nbPM, 0, clusterDetailGroup);
    }
  }

  // The Wedge's landing pad off the terrace (Claude 12-07); a marker the flyer reads its spot from.
  const WEDGE_PAD = { x: 18.4, z: 21.0, r: 5.2 }; // tower-local; terrace east edge is x = 12.2
  const wedgePad = new THREE.Object3D();
  // --- 8C. OWNER'S LUXURY DOUBLE-HEIGHT APARTMENT (~330 m² + TERRACE + GLASS SKY BAY) & GROUND LOBBY ---
  {
    const APT_HW = 12.5, APT_Z0 = 3.0, APT_Z1 = 17.0, TER_HW = 12.2, TER_Z1 = 25.0, BAY_HW = 5.4, BAY_Z1 = 36.0;
    const signGrp = new THREE.Group();
    signGrp.position.set(tx, 0, tz); signGrp.rotation.y = tRot;
    root.add(signGrp);
    const signTex = canvasTex(512, 96, (g, w, h) => {
      g.fillStyle = "#1d2026"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#d6b47e"; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = "#f7e7c8"; g.font = "600 28px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("THE SKYWELL · RESIDENCES", w / 2, h / 2 + 2);
    }, { repeat: false });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.25), farLayer(new THREE.MeshBasicMaterial({ map: signTex }), "wellTowerSign", kU));
    signMesh.position.set(0, 4.58, 10.75);
    add(signMesh, 0, signGrp);

    const aptGrp = new THREE.Group();
    aptGrp.position.set(tx, 0, tz); aptGrp.rotation.y = tRot;
    interiorGroup.add(aptGrp);

    const oakTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#b58f67"; g.fillRect(0, 0, w, h);
      const rw = rng(1409);
      for (let y = 0; y < h; y += 16) {
        const s = (rw() - 0.5) * 18;
        g.fillStyle = `rgb(${(181 + s) | 0},${(143 + s * 0.85) | 0},${(103 + s * 0.7) | 0})`;
        g.fillRect(0, y, w, 15);
        g.fillStyle = "rgba(80,55,32,0.18)"; g.fillRect(0, y + 15, w, 1);
      }
    });
    oakTex.wrapS = oakTex.wrapT = THREE.RepeatWrapping; oakTex.repeat.set(9, 6);
    const floorOakM = farLayer(new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.52, metalness: 0.04 }), "aptOakFloor", kU);
    const plasterM = farLayer(new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.86 }), "aptPlaster", kU);
    const walnutM = farLayer(new THREE.MeshStandardMaterial({ color: 0x563a26, roughness: 0.52, metalness: 0.06 }), "aptWalnut", kU);
    const marbleM = farLayer(new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.22, metalness: 0.06 }), "aptMarble", kU);
    const linenM = farLayer(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.92 }), "aptLinen", kU);
    const leatherM = farLayer(new THREE.MeshStandardMaterial({ color: 0xa4583b, roughness: 0.74 }), "aptLeather", kU);
    const sageM = farLayer(new THREE.MeshStandardMaterial({ color: 0x627768, roughness: 0.88 }), "aptSage", kU);
    const rugM = farLayer(new THREE.MeshStandardMaterial({ color: 0xd5cab9, roughness: 0.96 }), "aptRug", kU);
    const leafM = farLayer(new THREE.MeshLambertMaterial({ color: 0x3f7037, flatShading: true }), "aptLeaf", kU);
    const mkArt = (key, draw) => farLayer(new THREE.MeshStandardMaterial({ map: canvasTex(256, 192, draw, { repeat: false }), roughness: 0.65 }), key, kU);
    const art1M = mkArt("aptArt1", (g, w, h) => { g.fillStyle = "#efe6d6"; g.fillRect(0, 0, w, h); g.fillStyle = "#c2633e"; g.fillRect(20, 18, w - 40, 82); g.fillStyle = "#d99d4c"; g.fillRect(26, 94, w - 52, 34); g.fillStyle = "#263a4c"; g.fillRect(20, 126, w - 40, 48); });
    const art2M = mkArt("aptArt2", (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#d7e2e8"); gr.addColorStop(0.55, "#efe1c8"); gr.addColorStop(1, "#6f7f78"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#d69c48"; g.beginPath(); g.arc(w * 0.62, h * 0.42, 34, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#2c353d"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h * 0.66); g.quadraticCurveTo(w * 0.5, h * 0.54, w, h * 0.68); g.stroke(); });
    const art3M = mkArt("aptArt3", (g, w, h) => { g.fillStyle = "#f2ede4"; g.fillRect(0, 0, w, h); g.fillStyle = "#354a54"; g.beginPath(); g.arc(w * 0.36, h * 0.52, 52, 0, Math.PI * 2); g.fill(); g.fillStyle = "#b97a4b"; g.fillRect(w * 0.48, 28, 92, 136); g.strokeStyle = "#f2ede4"; g.lineWidth = 5; g.strokeRect(w * 0.32, 42, 118, 108); });

    const iPlaster = [], iWalnut = [], iMarble = [], iLinen = [], iLeather = [], iSage = [], iRug = [];
    const iBronze = [], iSteel = [], iLeaf = [], iLamp = [], iGlass = [],iFire = [], iScreen = [];

    // Ground Lobby Interior (concierge desk, seating lounge, indoor trees, warm timber ceiling)
    add(new THREE.Mesh(new THREE.PlaneGeometry(20.6, 9.6).rotateX(-Math.PI / 2).translate(0, 0.06, 3.0), marbleM), 0, aptGrp);
    pushBox(iPlaster, -10.1, 4.5, 3.0, 0.3, 9.0, 9.2);
    pushBox(iPlaster,  10.1, 4.5, 3.0, 0.3, 9.0, 9.2);
    pushBox(iPlaster,   0.0, 4.5, -1.68, 20.4, 9.0, 0.3);
    for (let sx = -9.6; sx <= 9.6; sx += 0.65) pushBox(iWalnut, sx, 8.65, 3.0, 0.16, 0.24, 9.0);
    pushBox(iLamp, -9.5, 8.42, 3.0, 0.14, 0.08, 8.6);
    pushBox(iLamp,  9.5, 8.42, 3.0, 0.14, 0.08, 8.6);
    pushBox(iWalnut, -6.4, 0.56, 2.6, 3.6, 1.12, 0.95);
    pushBox(iMarble, -6.4, 1.16, 2.6, 3.8, 0.10, 1.10);
    pushBox(iLamp,   -6.4, 0.14, 3.12, 3.4, 0.08, 0.08);
    pushBox(iRug,     6.4, 0.08, 2.8, 4.6, 0.04, 3.8);
    pushBox(iWalnut,  6.4, 0.18, 1.5, 3.2, 0.20, 0.95);
    pushBox(iLinen,   6.4, 0.44, 1.55, 3.0, 0.34, 0.88);
    pushBox(iLinen,   6.4, 0.78, 1.15, 3.0, 0.52, 0.22);
    pushBox(iMarble,  6.4, 0.34, 3.1, 1.5, 0.10, 0.95);
    pushBox(iWalnut,  6.4, 0.16, 3.1, 1.3, 0.28, 0.75);
    for (const [px, pz] of [[-9.0, 6.2], [9.0, 6.2], [-9.0, -0.4], [9.0, -0.4]]) {
      iMarble.push(new THREE.CylinderGeometry(0.48, 0.40, 0.75, 10).translate(px, 0.38, pz));
      iWalnut.push(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 6).translate(px, 1.45, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.95, 0).translate(px, 2.55, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.68, 0).translate(px + 0.32, 3.15, pz - 0.18));
    }

    // Owner's Floor, Teak Terrace & Glass-Floor Sky Bay (juts 4 m past sheer canyon shaft edge!)
    add(new THREE.Mesh(new THREE.PlaneGeometry(APT_HW * 2, APT_Z1 - APT_Z0).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.02, (APT_Z0 + APT_Z1) * 0.5), floorOakM), 0, aptGrp);
    // 2026-12-08 (Steven): balcony is ALL glass now - glass floor on terrace + bay, no slab, no steel beams
    // under it, no bronze rail caps, so you look straight down the tower to the Sky Well and the earth.
    // floor uses the clear window glass (aptGlassM, 10%), not the milkier bridge glass, so the view down stays sharp
    iGlass.push(new THREE.PlaneGeometry(TER_HW * 2, TER_Z1 - APT_Z1).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.01, (APT_Z1 + TER_Z1) * 0.5));
    pushBox(iGlass, -TER_HW, APT_Y + 0.60, (APT_Z1 + TER_Z1) * 0.5, 0.04, 1.14, TER_Z1 - APT_Z1);
    pushBox(iGlass,  TER_HW, APT_Y + 0.60, (APT_Z1 + TER_Z1) * 0.5, 0.04, 1.14, TER_Z1 - APT_Z1);
    pushBox(iGlass, -(TER_HW + BAY_HW) * 0.5, APT_Y + 0.60, TER_Z1, TER_HW - BAY_HW, 1.14, 0.04);
    pushBox(iGlass,  (TER_HW + BAY_HW) * 0.5, APT_Y + 0.60, TER_Z1, TER_HW - BAY_HW, 1.14, 0.04);

    const bayLen = BAY_Z1 - TER_Z1, bayMidZ = (TER_Z1 + BAY_Z1) * 0.5;
    pushBox(iLamp, 0, APT_Y - 0.02, BAY_Z1 + 0.14, BAY_HW * 2, 0.08, 0.08);
    iGlass.push(new THREE.PlaneGeometry(BAY_HW * 2, bayLen).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.01, bayMidZ));
    pushBox(iGlass, -BAY_HW, APT_Y + 0.60, bayMidZ, 0.04, 1.14, bayLen);
    pushBox(iGlass,  BAY_HW, APT_Y + 0.60, bayMidZ, 0.04, 1.14, bayLen);
    pushBox(iGlass,  0,      APT_Y + 0.60, BAY_Z1,  BAY_HW * 2, 1.14, 0.04);

    // Architectural Shell, 7.0 m Double-Height Ceiling & Mezzanine Overlook
    pushBox(iPlaster, 0, APT_Y + APT_H * 0.5, APT_Z0 - 0.12, APT_HW * 2 + 0.3, APT_H, 0.30);
    pushBox(iPlaster, -APT_HW - 0.12, APT_Y + APT_H * 0.5, 6.75, 0.30, APT_H, 7.6);
    pushBox(iPlaster,  APT_HW + 0.12, APT_Y + APT_H * 0.5, 6.75, 0.30, APT_H, 7.6);
    pushBox(iPlaster, 0, APT_Y + APT_H - 0.08, (APT_Z0 + APT_Z1) * 0.5, APT_HW * 2, 0.16, APT_Z1 - APT_Z0);
    pushBox(iLamp, -APT_HW + 0.35, APT_Y + APT_H - 0.22, 13.5, 0.12, 0.08, 6.4);
    pushBox(iLamp,  APT_HW - 0.35, APT_Y + APT_H - 0.22, 13.5, 0.12, 0.08, 6.4);
    pushBox(iLamp,  0, APT_Y + APT_H - 0.22, 16.5, APT_HW * 2 - 1.0, 0.08, 0.12);
    pushBox(iWalnut,  0.0, APT_Y + 3.60, 5.25, 25.0, 0.28, 4.5);
    pushBox(iWalnut, -8.5, APT_Y + 3.60, 9.0,  8.0, 0.28, 3.0);
    pushBox(iWalnut,  9.65, APT_Y + 3.60, 12.25, 5.7, 0.28, 9.5);
    pushBox(iGlass, -1.0, APT_Y + 4.30, 7.48, 15.6, 1.06, 0.04);
    pushBox(iBronze, -1.0, APT_Y + 4.85, 7.48, 15.6, 0.06, 0.08);
    pushBox(iGlass, 6.82, APT_Y + 4.30, 12.25, 0.04, 1.06, 9.5);
    pushBox(iBronze, 6.82, APT_Y + 4.85, 12.25, 0.08, 0.06, 9.5);
    pushBox(iLamp,  0.0, APT_Y + 3.43, 7.30, 7.6, 0.06, 0.10);
    pushBox(iLamp, -8.4, APT_Y + 3.43, 10.25, 7.2, 0.06, 0.10);
    pushBox(iLamp,  9.6, APT_Y + 3.43, 16.5, 4.8, 0.06, 0.10);
    for (let sx = -11.6; sx <= 11.6; sx += 0.55) pushBox(iWalnut, sx, APT_Y + 5.35, 3.15, 0.16, 3.1, 0.14);

    // 7.0 m Panoramic Curtain Wall (front z=17.0 with 3 open sliders + wrap corner glass)
    for (const [gx0, gx1] of [[-12.5, -8.6], [-5.8, -2.2], [1.8, 8.4], [10.8, 12.5]]) pushBox(iGlass, (gx0 + gx1) * 0.5, APT_Y + APT_H * 0.5, APT_Z1, gx1 - gx0, APT_H - 0.16, 0.06);
    for (const [dx0, dx1, topH] of [[-8.6, -5.8, APT_H], [-2.2, 1.8, APT_H], [8.4, 10.8, 3.5]]) {
      if (topH > 3.5) pushBox(iGlass, (dx0 + dx1) * 0.5, APT_Y + 3.25 + (topH - 3.25) * 0.5, APT_Z1, dx1 - dx0, topH - 3.3, 0.06);
      pushBox(iBronze, (dx0 + dx1) * 0.5, APT_Y + 3.22, APT_Z1, dx1 - dx0 + 0.14, 0.14, 0.18);
    }
    pushBox(iGlass, -APT_HW, APT_Y + APT_H * 0.5, 13.75, 0.06, APT_H - 0.16, 6.5);
    pushBox(iGlass,  APT_HW, APT_Y + APT_H * 0.5, 13.75, 0.06, APT_H - 0.16, 6.5);
    for (const mx of [-APT_HW, -8.6, -5.8, -2.2, 1.8, 5.2, 8.4, 10.8, APT_HW]) pushBox(iBronze, mx, APT_Y + APT_H * 0.5, APT_Z1, 0.12, APT_H, 0.16);
    pushBox(iBronze, 0, APT_Y + APT_H - 0.12, APT_Z1, APT_HW * 2, 0.22, 0.20);
    pushBox(iBronze, 0, APT_Y + 3.58, APT_Z1, APT_HW * 2, 0.16, 0.18);

    // Interior partition walls (Bedroom/Living, Bedroom/Study, Foyer gallery piers)
    pushBox(iPlaster, 6.8, APT_Y + 1.78, 13.8, 0.28, 3.56, 6.4);
    pushBox(iPlaster, 9.65, APT_Y + 1.78, 8.2, 5.7, 3.56, 0.28);
    pushBox(iPlaster, -4.0, APT_Y + 1.78, 4.3, 0.26, 3.56, 2.6);
    pushBox(iPlaster,  4.0, APT_Y + 1.78, 4.3, 0.26, 3.56, 2.6);

    // 1. Elevator Foyer & Gallery
    pushBox(iBronze, 0, APT_Y + 1.62, 3.14, 3.2, 3.24, 0.30);
    pushBox(iSteel, -0.66, APT_Y + 1.48, 3.24, 1.20, 2.86, 0.14);
    pushBox(iSteel,  0.66, APT_Y + 1.48, 3.24, 1.20, 2.86, 0.14);
    pushBox(iLamp,   0, APT_Y + 3.06, 3.30, 2.3, 0.14, 0.08);
    pushBox(iLamp,   1.82, APT_Y + 1.38, 3.28, 0.20, 0.34, 0.08);
    for (let sx = -3.6; sx <= -1.9; sx += 0.32) pushBox(iWalnut, sx, APT_Y + 1.75, 3.12, 0.12, 3.4, 0.10);
    for (let sx =  1.9; sx <=  3.6; sx += 0.32) pushBox(iWalnut, sx, APT_Y + 1.75, 3.12, 0.12, 3.4, 0.10);
    pushBox(iWalnut, -3.50, APT_Y + 0.42, 4.3, 0.56, 0.84, 1.85);
    pushBox(iMarble, -3.50, APT_Y + 0.86, 4.3, 0.62, 0.06, 1.92);
    iLamp.push(new THREE.SphereGeometry(0.18, 10, 8).translate(-3.48, APT_Y + 1.12, 4.6));
    pushBox(iWalnut, 3.84, APT_Y + 1.85, 4.35, 0.08, 1.45, 1.95);
    const artMesh1 = new THREE.Mesh(new THREE.PlaneGeometry(1.80, 1.30).rotateY(-Math.PI / 2), art1M);
    artMesh1.position.set(3.79, APT_Y + 1.85, 4.35);
    add(artMesh1, 0, aptGrp);

    // 2. Double-Height Living Room / Lounge (spawn (0, 12.0) completely unobstructed!)
    pushBox(iRug, 2.4, APT_Y + 0.035, 12.2, 7.6, 0.03, 6.2);
    pushBox(iWalnut, 2.6, APT_Y + 0.14, 9.4, 5.2, 0.22, 1.18);
    pushBox(iLinen,  2.6, APT_Y + 0.44, 9.46, 5.0, 0.38, 1.06);
    pushBox(iLinen,  2.6, APT_Y + 0.82, 8.98, 5.0, 0.60, 0.26);
    pushBox(iLinen,  0.12, APT_Y + 0.64, 9.46, 0.26, 0.44, 1.06);
    pushBox(iWalnut, 4.6, APT_Y + 0.14, 11.2, 1.24, 0.22, 2.8);
    pushBox(iLinen,  4.6, APT_Y + 0.44, 11.2, 1.16, 0.38, 2.7);
    pushBox(iLinen,  5.12, APT_Y + 0.66, 10.9, 0.24, 0.46, 2.6);
    pushBox(iLeather, 0.95, APT_Y + 0.78, 9.26, 0.54, 0.44, 0.18);
    pushBox(iSage,    2.55, APT_Y + 0.78, 9.26, 0.54, 0.44, 0.18);
    pushBox(iLeather, 4.25, APT_Y + 0.78, 9.26, 0.54, 0.44, 0.18);
    pushBox(iWalnut, 2.4, APT_Y + 0.20, 12.3, 2.30, 0.32, 1.24);
    pushBox(iMarble, 2.4, APT_Y + 0.39, 12.3, 2.42, 0.08, 1.34);
    pushBox(iSage,   1.85, APT_Y + 0.46, 12.15, 0.42, 0.06, 0.32);
    iMarble.push(new THREE.CylinderGeometry(0.18, 0.14, 0.14, 10).translate(2.85, APT_Y + 0.50, 12.4));
    pushBox(iWalnut,  -2.2, APT_Y + 0.14, 14.3, 1.05, 0.20, 1.02);
    pushBox(iLeather, -2.2, APT_Y + 0.42, 14.3, 1.00, 0.34, 0.96);
    pushBox(iLeather, -2.62, APT_Y + 0.78, 14.3, 0.24, 0.58, 0.96);
    pushBox(iWalnut,   4.9, APT_Y + 0.14, 14.5, 1.05, 0.20, 1.02);
    pushBox(iLinen,    4.9, APT_Y + 0.42, 14.5, 1.00, 0.34, 0.96);
    pushBox(iLinen,    5.32, APT_Y + 0.78, 14.5, 0.24, 0.58, 0.96);
    iBronze.push(new THREE.CylinderGeometry(0.26, 0.28, 0.06, 12).translate(5.75, APT_Y + 0.03, 9.25));
    iBronze.push(new THREE.CylinderGeometry(0.03, 0.03, 2.05, 8).translate(5.75, APT_Y + 1.05, 9.25));
    iLamp.push(new THREE.CylinderGeometry(0.24, 0.32, 0.40, 12).translate(5.75, APT_Y + 2.15, 9.25));
    // Living room marble hearth credenza, linear fireplace & large framed artwork
    pushBox(iWalnut, 6.26, APT_Y + 0.38, 13.8, 0.72, 0.76, 4.2);
    pushBox(iMarble, 6.26, APT_Y + 0.79, 13.8, 0.76, 0.06, 4.26);
    pushBox(iSteel,  6.26, APT_Y + 0.84, 13.8, 0.34, 0.06, 1.85);
    pushBox(iFire,   6.26, APT_Y + 0.92, 13.8, 0.14, 0.16, 1.55);
    iLamp.push(new THREE.SphereGeometry(0.20, 10, 8).translate(6.24, APT_Y + 1.06, 15.4));
    pushBox(iWalnut, 6.62, APT_Y + 2.08, 13.8, 0.08, 1.75, 2.55);
    const artMesh2 = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.58).rotateY(-Math.PI / 2), art2M);
    artMesh2.position.set(6.57, APT_Y + 2.08, 13.8);
    add(artMesh2, 0, aptGrp);
    for (const [cx, cz, cy] of [[1.4, 11.4, 5.2], [2.4, 12.1, 4.7], [3.3, 11.6, 5.5], [2.1, 12.9, 5.1], [2.8, 12.6, 4.4]]) {
      iBronze.push(new THREE.CylinderGeometry(0.012, 0.012, APT_H - cy, 6).translate(cx, APT_Y + (APT_H + cy) * 0.5, cz));
      iLamp.push(new THREE.SphereGeometry(0.22, 10, 8).translate(cx, APT_Y + cy, cz));
    }

    // 3. Open Chef's Kitchen with Waterfall Marble Island & Formal Panoramic Dining
    pushBox(iWalnut, -11.95, APT_Y + 0.48, 6.8, 0.90, 0.96, 6.6);
    pushBox(iMarble, -11.95, APT_Y + 1.00, 6.8, 0.96, 0.08, 6.7);
    pushBox(iMarble, -12.32, APT_Y + 1.60, 6.8, 0.10, 1.15, 6.6);
    pushBox(iWalnut, -12.02, APT_Y + 2.65, 6.8, 0.72, 1.20, 6.6);
    pushBox(iLamp,   -11.92, APT_Y + 2.02, 6.8, 0.08, 0.06, 6.2);
    pushBox(iWalnut, -8.8, APT_Y + 1.65, 3.45, 5.4, 3.3, 0.85);
    pushBox(iSteel,  -9.6, APT_Y + 1.55, 3.90, 1.5, 2.2, 0.06);
    pushBox(iSteel,  -7.2, APT_Y + 1.45, 3.90, 0.95, 1.35, 0.06);
    pushBox(iWalnut, -8.2, APT_Y + 0.48, 7.2, 1.24, 0.96, 4.4);
    pushBox(iMarble, -8.2, APT_Y + 1.00, 7.2, 1.52, 0.10, 4.65);
    pushBox(iMarble, -8.2, APT_Y + 0.50, 4.92, 1.52, 1.00, 0.10);
    pushBox(iMarble, -8.2, APT_Y + 0.50, 9.48, 1.52, 1.00, 0.10);
    for (const sz of [5.6, 6.65, 7.75, 8.8]) {
      iBronze.push(new THREE.CylinderGeometry(0.035, 0.05, 0.68, 8).translate(-7.05, APT_Y + 0.34, sz));
      iLeather.push(new THREE.CylinderGeometry(0.22, 0.21, 0.09, 12).translate(-7.05, APT_Y + 0.71, sz));
    }
    for (const pz of [5.8, 7.2, 8.6]) {
      iBronze.push(new THREE.CylinderGeometry(0.014, 0.014, 1.25, 6).translate(-8.2, APT_Y + 2.88, pz));
      iLamp.push(new THREE.SphereGeometry(0.17, 10, 8).translate(-8.2, APT_Y + 2.22, pz));
    }
    pushBox(iRug,    -8.2, APT_Y + 0.035, 13.6, 5.2, 0.03, 3.4);
    pushBox(iWalnut, -8.2, APT_Y + 0.37, 13.6, 2.7, 0.70, 0.85);
    pushBox(iMarble, -8.2, APT_Y + 0.76, 13.6, 3.4, 0.09, 1.36);
    iMarble.push(new THREE.CylinderGeometry(0.14, 0.10, 0.28, 10).translate(-8.2, APT_Y + 0.94, 13.6));
    iLeaf.push(new THREE.DodecahedronGeometry(0.26, 0).translate(-8.2, APT_Y + 1.22, 13.6));
    for (const dx of [-9.25, -8.2, -7.15]) for (const sgn of [-1, 1]) {
      const cz = 13.6 + sgn * 0.96;
      pushBox(iWalnut, dx, APT_Y + 0.24, cz, 0.46, 0.44, 0.46);
      pushBox(iLinen,  dx, APT_Y + 0.48, cz, 0.48, 0.08, 0.46);
      pushBox(iLinen,  dx, APT_Y + 0.74, cz + sgn * 0.20, 0.48, 0.48, 0.08);
    }
    for (const sgn of [-1, 1]) {
      const cx = -8.2 + sgn * 2.02;
      pushBox(iWalnut, cx, APT_Y + 0.24, 13.6, 0.46, 0.44, 0.46);
      pushBox(iLinen,  cx, APT_Y + 0.48, 13.6, 0.46, 0.08, 0.48);
      pushBox(iLinen,  cx + sgn * 0.20, APT_Y + 0.74, 13.6, 0.08, 0.48, 0.48);
    }
    pushBox(iBronze, -8.2, APT_Y + 3.05, 13.6, 2.4, 0.06, 0.10);
    pushBox(iLamp,   -8.2, APT_Y + 2.98, 13.6, 2.3, 0.06, 0.08);
    iBronze.push(new THREE.CylinderGeometry(0.012, 0.012, 3.85, 6).translate(-9.1, APT_Y + 5.0, 13.6));
    iBronze.push(new THREE.CylinderGeometry(0.012, 0.012, 3.85, 6).translate(-7.3, APT_Y + 5.0, 13.6));

    // 4. Master Bedroom Suite (x=6.8..12.5, z=8.2..17.0)
    pushBox(iRug,    9.8, APT_Y + 0.035, 11.4, 4.3, 0.03, 4.0);
    pushBox(iWalnut, 9.8, APT_Y + 0.16, 10.6, 2.36, 0.28, 2.42);
    pushBox(iWalnut, 9.8, APT_Y + 0.88, 9.32, 3.85, 1.35, 0.18);
    pushBox(iLinen,  9.8, APT_Y + 0.46, 10.65, 2.18, 0.34, 2.24);
    pushBox(iSage,   9.8, APT_Y + 0.64, 11.35, 2.20, 0.06, 0.82);
    pushBox(iLinen,  9.22, APT_Y + 0.74, 9.72, 0.82, 0.24, 0.42);
    pushBox(iLinen, 10.38, APT_Y + 0.74, 9.72, 0.82, 0.24, 0.42);
    pushBox(iLeather, 9.8, APT_Y + 0.72, 10.02, 0.72, 0.22, 0.18);
    for (const nx of [8.15, 11.45]) {
      pushBox(iWalnut, nx, APT_Y + 0.44, 9.72, 0.62, 0.22, 0.52);
      iLamp.push(new THREE.SphereGeometry(0.15, 10, 8).translate(nx, APT_Y + 0.72, 9.72));
    }
    pushBox(iWalnut, 9.8, APT_Y + 0.20, 12.65, 1.75, 0.32, 0.52);
    pushBox(iLinen,  9.8, APT_Y + 0.42, 12.65, 1.78, 0.14, 0.54);
    pushBox(iWalnut, 12.08, APT_Y + 1.65, 9.6, 0.76, 3.3, 2.3);
    pushBox(iWalnut, 9.8, APT_Y + 2.18, 8.42, 2.1, 1.35, 0.08);
    const artMesh3 = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.20), art3M);
    artMesh3.position.set(9.8, APT_Y + 2.18, 8.48);
    add(artMesh3, 0, aptGrp);

    // 5. Study / Home Office Corner (x=5.0..12.5, z=3.0..8.2)
    pushBox(iRug,    9.2, APT_Y + 0.035, 5.6, 4.4, 0.03, 3.2);
    pushBox(iWalnut, 9.3, APT_Y + 0.74, 5.4, 2.25, 0.08, 0.92); // Executive walnut desk
    pushBox(iSteel,  8.35, APT_Y + 0.37, 5.4, 0.08, 0.72, 0.76);
    pushBox(iSteel, 10.25, APT_Y + 0.37, 5.4, 0.08, 0.72, 0.76);
    pushBox(iSteel,  9.3, APT_Y + 1.06, 5.18, 0.94, 0.46, 0.05); // Ultrawide monitor frame
    pushBox(iScreen, 9.3, APT_Y + 1.06, 5.22, 0.88, 0.40, 0.03); // Soft monitor glow
    pushBox(iSteel,  9.3, APT_Y + 0.84, 5.16, 0.10, 0.16, 0.14);
    iBronze.push(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 10).translate(10.12, APT_Y + 0.80, 5.20));
    iBronze.push(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6).translate(10.12, APT_Y + 1.02, 5.20));
    iLamp.push(new THREE.CylinderGeometry(0.10, 0.14, 0.16, 10).translate(10.12, APT_Y + 1.24, 5.25));
    // Leather desk chair
    pushBox(iSteel,   9.3, APT_Y + 0.22, 6.22, 0.56, 0.44, 0.56);
    pushBox(iLeather, 9.3, APT_Y + 0.48, 6.22, 0.62, 0.10, 0.58);
    pushBox(iLeather, 9.3, APT_Y + 0.88, 6.48, 0.60, 0.72, 0.10);
    // Floor-to-ceiling walnut architectural bookcase on east study wall + books
    pushBox(iWalnut, 12.16, APT_Y + 1.68, 5.5, 0.46, 3.3, 4.0);
    for (let sy = 0.5; sy <= 2.9; sy += 0.6) pushBox(iWalnut, 12.02, APT_Y + sy, 5.5, 0.42, 0.06, 3.85);
    for (const [bz, sy, wB, arr] of [[4.3, 1.26, 0.65, iSage], [5.4, 1.26, 0.72, iLeather], [6.4, 1.86, 0.60, iLinen], [4.8, 1.86, 0.80, iMarble], [5.8, 2.46, 0.70, iSage]]) {
      pushBox(arr, 12.02, APT_Y + sy, bz, 0.24, 0.28, wB);
    }
    pushBox(iWalnut, 8.6, APT_Y + 1.85, 3.16, 1.65, 1.15, 0.08);
    const artMesh4 = new THREE.Mesh(new THREE.PlaneGeometry(1.50, 1.00), art1M);
    artMesh4.position.set(8.6, APT_Y + 1.85, 3.22);
    add(artMesh4, 0, aptGrp);

    // 6. Terrace Outdoor Lounge, Sun Loungers & Lush Potted Plants (indoor + terrace)
    pushBox(iWalnut, -8.4, APT_Y + 0.20, 21.0, 2.6, 0.36, 1.05);
    pushBox(iLinen,  -8.4, APT_Y + 0.46, 21.0, 2.5, 0.24, 0.98);
    pushBox(iLinen,  -8.4, APT_Y + 0.76, 20.55, 2.5, 0.44, 0.20);
    pushBox(iWalnut, -8.4, APT_Y + 0.22, 22.8, 1.4, 0.36, 0.85);
    pushBox(iMarble, -8.4, APT_Y + 0.43, 22.8, 1.46, 0.06, 0.90);
    for (const lx of [8.0, 9.6]) {
      pushBox(iWalnut, lx, APT_Y + 0.18, 21.6, 0.84, 0.22, 2.1);
      pushBox(iLinen,  lx, APT_Y + 0.34, 21.6, 0.78, 0.14, 2.0);
      pushBox(iLinen,  lx, APT_Y + 0.56, 20.78, 0.78, 0.36, 0.44);
    }
    for (const [px, pz, s] of [
      [-11.4, 15.6, 1.35], [5.8, 16.0, 1.15], [11.5, 15.8, 1.15], [5.6, 4.2, 1.0],
      [-11.2, 23.6, 1.45], [-6.2, 23.8, 1.15], [6.2, 23.8, 1.15], [11.2, 23.6, 1.45], [11.2, 18.4, 1.2],
    ]) {
      iPlaster.push(new THREE.CylinderGeometry(0.36 * s, 0.28 * s, 0.62 * s, 10).translate(px, APT_Y + 0.31 * s, pz));
      iWalnut.push(new THREE.CylinderGeometry(0.045 * s, 0.06 * s, 0.95 * s, 6).translate(px, APT_Y + 0.92 * s, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.62 * s, 0).translate(px, APT_Y + 1.55 * s, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.44 * s, 0).translate(px + 0.26 * s, APT_Y + 1.98 * s, pz - 0.14 * s));
    }

    add(new THREE.Mesh(safeMerge(iPlaster), plasterM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iWalnut), walnutM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iMarble), marbleM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLinen), linenM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLeather), leatherM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iSage), sageM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iRug), rugM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iBronze), bronzeM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iSteel), darkSteelM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLeaf), leafM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLamp), aptLampM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iFire), aptFireM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iScreen), aptScreenM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iGlass), aptGlassM), 1, aptGrp);

    // Warm interior lights (automatically culled when interiorGroup is hidden at distance)
    for (const [lx, ly, lz, dist] of [[1.8, APT_Y + 4.8, 12.2, 26], [-8.2, APT_Y + 3.0, 10.5, 22], [9.5, APT_Y + 2.8, 10.2, 18]]) {
      const pl = new THREE.PointLight(0xffd9a0, 1.2, dist, 1.35);
      pl.position.set(lx, ly, lz);
      aptGrp.add(pl);
      aptLights.push(pl);
    }
    lobbyLight = new THREE.PointLight(0xffdfb0, 1.2, 24, 1.4);
    lobbyLight.position.set(0, 6.5, 3.2);
    aptGrp.add(lobbyLight);
    // (12-08 freeze fix) The lights live on root, never inside interiorGroup: hiding a light changes the scene's
    // light count, and three.js then rebuilds the shader of every lit surface in view (an 11.7 s freeze flying in).
    // Out of range they go to intensity 0 instead (update below).
    root.updateMatrixWorld(true);
    for (const pl of [...aptLights, lobbyLight]) root.attach(pl);

    // Collision walls: Ground Lobby + Tower Shaft + Owner's Apartment & Terrace + Major Furniture
    tWall(-12.6, -8.4,  12.6, -8.4, -1, 186);
    tWall(-12.6, -8.4, -12.6,  7.6, -1, 186);
    tWall( 12.6, -8.4,  12.6,  7.6, -1, 186);
    tWall(-12.6,  7.6,  -3.6,  7.6, -1, 152);
    tWall(  3.6,  7.6,  12.6,  7.6, -1, 152);
    tWall(-10.2, -1.6,  10.2, -1.6, -1, LOBBY_H);
    tWall(-10.2, -1.6, -10.2,  7.6, -1, LOBBY_H);
    tWall( 10.2, -1.6,  10.2,  7.6, -1, LOBBY_H);
    tBoxWall(-6.4, 2.6, 1.9, 0.55, -1, 2.5); // Lobby concierge desk

    const ay0 = APT_Y - 1, ay1 = APT_Y + APT_H;
    tWall(-APT_HW, APT_Z0,  APT_HW, APT_Z0, ay0, ay1);
    tWall(-APT_HW, APT_Z0, -APT_HW, APT_Z1, ay0, ay1);
    tWall( APT_HW, APT_Z0,  APT_HW, APT_Z1, ay0, ay1);
    for (const [gx0, gx1] of [[-12.5, -8.6], [-5.8, -2.2], [1.8, 8.4], [10.8, 12.5]]) tWall(gx0, APT_Z1, gx1, APT_Z1, ay0, ay1);
    tWall( 6.8, 10.6,  6.8, 17.0, ay0, ay1); // Bedroom/Living partition (doorway z=8.2..10.6)
    tWall( 6.8,  8.2, 12.5,  8.2, ay0, ay1); // Bedroom/Study partition
    tWall(-4.0,  3.0, -4.0,  5.6, ay0, ay1);
    tWall( 4.0,  3.0,  4.0,  5.6, ay0, ay1);
    tWall(-TER_HW, APT_Z1, -TER_HW, TER_Z1, ay0, ay1);
    // east terrace wall, with a 3 m opening onto the Wedge pad's walkway (z 19.5..22.5)
    tWall( TER_HW, APT_Z1,  TER_HW, 19.5, ay0, ay1);
    tWall( TER_HW, 22.5,  TER_HW, TER_Z1, ay0, ay1);
    {
      const P = WEDGE_PAD, Y = APT_Y;
      // deck, hazard ring, walkway, and two struts back to the tower
      const padTex = canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = "#3b3f45"; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        g.strokeStyle = "#e0a12e"; g.lineWidth = 22; g.beginPath(); g.arc(w / 2, h / 2, w * 0.43, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = "rgba(240,236,226,0.85)"; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w * 0.22, 0, Math.PI * 2); g.stroke();
        g.fillStyle = "rgba(240,236,226,0.85)"; g.font = "bold 120px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("W", w / 2, h / 2 + 6);
      });
      const padM = farLayer(new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.8, metalness: 0.2 }), "wedgePadDeck", kU);
      add(new THREE.Mesh(new THREE.CylinderGeometry(P.r, P.r * 0.92, 0.5, 48).translate(P.x, Y - 0.21, P.z), [darkSteelM, padM, darkSteelM]), 0, aptGrp);
      add(new THREE.Mesh(new THREE.BoxGeometry(P.x - P.r - TER_HW + 0.6, 0.3, 3.0).translate((TER_HW + P.x - P.r) / 2, Y - 0.12, P.z), darkSteelM), 0, aptGrp);
      for (const dz of [-3.2, 3.2]) {
        const g = new THREE.CylinderGeometry(0.16, 0.16, 7.5, 8).rotateZ(-0.95).translate(P.x - 2.4, Y - 2.9, P.z + dz);
        add(new THREE.Mesh(g, darkSteelM), 0, aptGrp);
      }
      // low railing round the pad, open toward the terrace
      for (let k = 0; k < 24; k++) {
        const a0 = (k / 24) * Math.PI * 2, a1 = ((k + 1) / 24) * Math.PI * 2, am = (a0 + a1) / 2;
        if (Math.cos(am) < -0.9) continue; // gap facing the terrace (-x)
        const x0 = P.x + Math.cos(a0) * (P.r - 0.1), z0 = P.z + Math.sin(a0) * (P.r - 0.1);
        const x1 = P.x + Math.cos(a1) * (P.r - 0.1), z1 = P.z + Math.sin(a1) * (P.r - 0.1);
        const len = Math.hypot(x1 - x0, z1 - z0);
        add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06).rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, Y + 0.55, (z0 + z1) / 2), darkSteelM), 0, aptGrp);
        add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06).translate(x0, Y + 0.27, z0), darkSteelM), 0, aptGrp);
        tWall(x0, z0, x1, z1, ay0, Y + 0.6);
      }
      // walkway side walls
      tWall(TER_HW, 19.5, P.x - P.r + 0.3, 19.5, ay0, ay1);
      tWall(TER_HW, 22.5, P.x - P.r + 0.3, 22.5, ay0, ay1);
      // the marker: on the deck, nose (+z of the Wedge) pointing out over the well (+z local)
      wedgePad.position.set(P.x, Y + 0.04, P.z);
      aptGrp.add(wedgePad);
    }
    tWall(-TER_HW, TER_Z1, -BAY_HW, TER_Z1, ay0, ay1);
    tWall( BAY_HW, TER_Z1,  TER_HW, TER_Z1, ay0, ay1);
    tWall(-BAY_HW, TER_Z1, -BAY_HW, BAY_Z1, ay0, ay1);
    tWall( BAY_HW, TER_Z1,  BAY_HW, BAY_Z1, ay0, ay1);
    tWall(-BAY_HW, BAY_Z1,  BAY_HW, BAY_Z1, ay0, ay1);
    // Walkable interior furniture collision (generous >=1.6 m clearances everywhere, spawn (0,12) wide open)
    tBoxWall(-8.2,  7.2, 0.85, 2.35, ay0, APT_Y + 2.2); // Kitchen island
    tBoxWall(-8.2, 13.6, 1.75, 0.72, ay0, APT_Y + 2.2); // Dining table
    tBoxWall( 2.6,  9.4, 2.55, 0.62, ay0, APT_Y + 2.2); // Sectional sofa
    tBoxWall( 2.4, 12.3, 1.18, 0.65, ay0, APT_Y + 2.2); // Coffee table
    tBoxWall( 9.8, 10.6, 1.22, 1.25, ay0, APT_Y + 2.2); // King bed
    tBoxWall( 9.3,  5.4, 1.15, 0.48, ay0, APT_Y + 2.2); // Study desk

    // Walkable SURFs: Ground Lobby + Owner's Apartment + Terrace + Glass-Floor Sky Bay
    C.wellSurfs.push((u, v) => {
      const rx = u - tu, ry = v - tv;
      const lx = rx * tf1[0] + ry * tf1[1], lz = rx * tf2[0] + ry * tf2[1];
      if (lz >= -1.6 && lz <= 8.2 && Math.abs(lx) <= 10.3) return 0.06;
      return null;
    });
    C.wellSurfs.push((u, v) => {
      const rx = u - tu, ry = v - tv;
      const lx = rx * tf1[0] + ry * tf1[1], lz = rx * tf2[0] + ry * tf2[1];
      if (lz >= APT_Z0 - 0.1 && lz <= APT_Z1 + 0.2 && Math.abs(lx) <= APT_HW) return APT_Y + 0.04;
      if (lz >= APT_Z1 - 0.2 && lz <= TER_Z1 + 0.2 && Math.abs(lx) <= TER_HW) return APT_Y + 0.04;
      if (lz >= TER_Z1 - 0.2 && lz <= BAY_Z1 + 0.1 && Math.abs(lx) <= BAY_HW) return APT_Y + 0.04;
      if (lz >= 19.4 && lz <= 22.6 && lx >= TER_HW - 0.2 && lx <= WEDGE_PAD.x) return APT_Y + 0.04;   // pad walkway
      if (Math.hypot(lx - WEDGE_PAD.x, lz - WEDGE_PAD.z) <= WEDGE_PAD.r) return APT_Y + 0.04;          // Wedge pad
      return null;
    });

    const [lobU, lobV] = tUV(0, 11.5);
    landmarks.push({ name: "Sky Well", u: WELL.c[0], v: WELL.c[1] });
    landmarks.push({ name: "Skywell Residences", u: lobU, v: lobV });
  }

  // 9. INTERACTIVE ELEVATOR TELEPORT (GROUND LOBBY <-> FLOOR 42 LUXURY RESIDENCE)
  const [doorBotU, doorBotV] = tUV(0, -0.1), [doorBotX, doorBotZ] = toXZ(doorBotU, doorBotV);
  const [doorTopU, doorTopV] = tUV(0, 4.3),  [doorTopX, doorTopZ] = toXZ(doorTopU, doorTopV);
  const [spawnBotU, spawnBotV] = tUV(0, 2.8), [spawnBotX, spawnBotZ] = toXZ(spawnBotU, spawnBotV);
  const [spawnTopU, spawnTopV] = tUV(0, 6.2), [spawnTopX, spawnTopZ] = toXZ(spawnTopU, spawnTopV);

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

  // (Claude 12-08) GLASS LIFT: a glass tube on the shaft wall facing the apartment, from the rim down to the glass
  // floor; one car rides it (also the future 'loading ride' between the surface and the floors below).
  let liftCar = null, liftTop = 0, liftBot = 0;
  {
    const aL = TOWER_A + Math.PI;
    const [lu, lv] = wellPtUV(aL, SHAFT_OFF - 7);
    const [lx, lz] = toXZ(lu, lv);
    liftTop = 4; liftBot = coneY(Math.hypot(lx, lz)) + 6;
    const tubeH = liftTop - liftBot + 4;
    const glassM = farLayer(new THREE.MeshStandardMaterial({ color: 0xbfe4ff, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), "wellLiftGlass", kU);
    const frameM = farLayer(new THREE.MeshStandardMaterial({ color: 0x30353d, roughness: 0.45, metalness: 0.75 }), "wellLiftFrame", kU);
    const tube = add(new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, tubeH, 24, 1, true), glassM), 1);
    tube.position.set(lx, (liftTop + liftBot) / 2, lz);
    const ribs = new THREE.CylinderGeometry(5.9, 5.9, 0.6, 24, 1, true);
    const ribG = [];
    for (let y = liftBot; y < liftTop; y += 12) ribG.push(ribs.clone().translate(lx, y, lz));
    add(new THREE.Mesh(safeMerge(ribG), frameM), 0);
    const carG = new THREE.Group();
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 4.2, 20), farLayer(new THREE.MeshStandardMaterial({ color: 0xfff0d8, emissive: 0xffd9a0, emissiveIntensity: 0.6, roughness: 0.3, transparent: true, opacity: 0.85 }), "wellLiftCab", kU));
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.5, 20).translate(0, 2.3, 0), frameM);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.5, 20).translate(0, -2.3, 0), frameM);
    carG.add(cab, lid, floor);
    carG.position.set(lx, liftTop, lz);
    for (const m of [cab, lid, floor]) m.frustumCulled = false;
    root.add(carG);
    liftCar = carG;
  }

  return {
    tower: { u: tu, v: tv, y: APT_Y, a: tAng },
    wedgePad, // Object3D on the Wedge pad deck; its world matrix gives position + heading (local +z = out over the well)
    update(t, nightK, cityDist) {
      if (liftCar) { const k = 0.5 - 0.5 * Math.cos(t * 0.05); liftCar.position.y = liftTop + (liftBot - liftTop) * (k * k * (3 - 2 * k)); } // ~2 min round trip
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      if (elevCool > 0) elevCool = Math.max(0, elevCool - dt);

      const camX = camera.position.x - root.position.x;
      const camY = camera.position.y - root.position.y;
      const camZ = camera.position.z - root.position.z;
      const dWell = Math.hypot(camX - wx, camZ - wz);
      const dTower = Math.hypot(camX - tx, camZ - tz);

      // Distance LOD for fine shaft, cluster balcony & apartment interior detail
      detailGroup.visible = dWell < 1150 && cityDist < C.R + 1800;
      clusterDetailGroup.visible = dTower < 620 && cityDist < C.R + 1500;
      interiorGroup.visible = dTower < 460 && cityDist < C.R + 1300;

      // Waterfall scroll & cable lifts
      C.fallTex.offset.y = (t * 0.42) % 1;
      for (const l of lifts) l.cab.position.y = l.low + (l.top - l.low) * (0.5 - 0.5 * Math.cos(t * l.sp * Math.PI * 2 + l.ph));

      // Night lighting warmth & interior residential ambiance
      const warm = 0.55 + nightK * 1.45;
      warmGlowM.color.setRGB(1.0, 0.84, 0.58).multiplyScalar(warm);
      trimGlowM.color.setRGB(1.0, 0.80, 0.50).multiplyScalar(0.45 + nightK * 1.45);
      porchGlowM.color.setRGB(1.0, 0.78, 0.48).multiplyScalar(0.35 + nightK * 1.65);
      liftCabM.color.setRGB(1.0, 0.92, 0.74).multiplyScalar(0.7 + nightK * 1.1);
      aptLampM.color.setRGB(1.0, 0.88, 0.66).multiplyScalar(0.65 + nightK * 1.15);
      aptBalcGlowM.color.setRGB(1.0, 0.82, 0.54).multiplyScalar(0.30 + nightK * 1.65);
      aptFireM.color.setRGB(1.0, 0.56 + Math.sin(t * 7.3) * 0.06, 0.24).multiplyScalar(0.75 + nightK * 0.85);
      const aptInt = 0.35 + nightK * 2.25;
      const aptOn = interiorGroup.visible ? 1 : 0; // (lights stay in the scene, see the build)
      for (const pl of aptLights) pl.intensity = aptInt * aptOn;
      if (lobbyLight) lobbyLight.intensity = (0.45 + nightK * 2.0) * aptOn;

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
            ? "[E] Elevator → Floor 42 Residence (152 m)"
            : "[E] Elevator → Return to Ground Lobby";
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
