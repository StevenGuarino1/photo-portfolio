// 33s-boosters.js — Round 30: Sky City Boosters (Main "Waterfall" + 6 Gimballed Auxiliaries + Placeholder Plumes)
// Concatenated module scope: THREE, rng, canvasTex are in scope. No import/export.

function buildBoosters(ctx) {
  const { C, root, add, farLayer, kU, cityU, D, wellPtUV } = ctx;
  const PI = Math.PI;
  const PI2 = PI * 2;
  const RG = C.RG;
  const sc = RG / 2500;
  const S = C.R / 360;
  const yHullBot = -136 * S;      // hull bottom disc (-566.7 at C.R=1500)
  const yIndBot = C.lipY - 200;   // bottom of rim industry/cooling ring (-520 at lipY=-320)

  // ============================================================================
  // 1. PURE DATA & LAYOUT SPEC (deterministic, scales from C.RG)
  // ============================================================================
  function resolveWellAngle() {
    const fn = typeof wellPtUV === "function" ? wellPtUV : (typeof C.wellPtUV === "function" ? C.wellPtUV : null);
    if (fn) {
      let wu = 0, wv = 0, n = 0;
      for (let i = 0; i < 16; i++) {
        const p = fn((i / 16) * PI2, 0);
        if (p && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
          wu += p[0]; wv += p[1]; n++;
        }
      }
      if (n > 0 && Math.hypot(wu, wv) > 10) return Math.atan2(wv, wu);
    }
    if (C.well) {
      const u = C.well.u ?? C.well.cu ?? C.well.x;
      const v = C.well.v ?? C.well.cv ?? C.well.z;
      if (Number.isFinite(u) && Number.isFinite(v) && Math.hypot(u, v) > 10) return Math.atan2(v, u);
    }
    return (121 * PI) / 180;
  }

  const wellAng = resolveWellAngle();

  // Main booster ("The Waterfall" — 3 upside-down stepped wide plates)
  const MAIN_SPEC = (() => {
    const gapTop = 0.020 * RG; // 50 m suspension zone under hull bottom disc
    const y1Top = yHullBot - gapTop;
    const h1 = 0.0272 * RG;    // 68 m
    const y1Bot = y1Top - h1;
    const g12 = 0.014 * RG;    // 35 m recessed fire channel
    const y2Top = y1Bot - g12;
    const h2 = 0.0288 * RG;    // 72 m
    const y2Bot = y2Top - h2;
    const g23 = 0.015 * RG;    // 37.5 m recessed fire channel
    const y3Top = y2Bot - g23;
    const h3 = 0.0304 * RG;    // 76 m
    const y3Bot = y3Top - h3;
    return {
      yHullBot,
      yTop: y1Top,
      yBot: y3Bot,
      coreR: 0.095 * RG,       // 237.5 m central structural drum
      armCount: 5,
      plates: [
        { r: 0.220 * RG, h: h1, yTop: y1Top, yBot: y1Bot, fireDrop: 0.094 * RG, fireFlare: 0.016 * RG, uRep: 12 }, // 1.10 km dia
        { r: 0.250 * RG, h: h2, yTop: y2Top, yBot: y2Bot, fireDrop: 0.114 * RG, fireFlare: 0.020 * RG, uRep: 14 }, // 1.25 km dia
        { r: 0.280 * RG, h: h3, yTop: y3Top, yBot: y3Bot, fireDrop: 0.152 * RG, fireFlare: 0.030 * RG, uRep: 16 }, // 1.40 km dia
      ],
    };
  })();

  // 6 Auxiliary boosters in the round-29 machinery band gaps (30..330 deg)
  const AUX_SPEC = {
    angles: [30, 90, 150, 210, 270, 330].map((d) => (d * PI) / 180),
    rMount: 0.940 * RG,        // 2350 m
    yPivot: yIndBot - 0.032 * RG, // -600 m (below -520 cooling ring, clear of hull skirt)
    ringR: 0.0456 * RG,        // 114 m gimbal ring radius (~228 m dia)
    ringTube: 0.0044 * RG,     // 11 m gimbal ring thickness
    bellTopR: 0.028 * RG,      // 70 m (140 m dia)
    bellBotR: 0.040 * RG,      // 100 m (200 m dia)
    bellTopY: 0.034 * RG,      // +85 m above pivot
    bellBotY: -0.082 * RG,     // -205 m below pivot (290 m total height)
    flameDrop: 0.098 * RG,     // 245 m short flame
    baseTilt: 0.105,           // ~6 deg tilted toward city centre
    pitchAmp: 0.070,           // +/-4 deg swivel
    rollAmp: 0.061,            // +/-3.5 deg out-of-phase swivel
  };

  // ============================================================================
  // 2. PURE GEOMETRY & SEAMLESS NOISE HELPERS
  // ============================================================================
  function makePeriodicNoise(n, rand) {
    const g = new Float32Array(n * n);
    for (let i = 0; i < g.length; i++) g[i] = rand();
    return (u, v) => {
      const x = (((u % 1) + 1) % 1) * n;
      const y = (((v % 1) + 1) % 1) * n;
      const x0 = Math.floor(x) % n, x1 = (x0 + 1) % n;
      const y0 = Math.floor(y) % n, y1 = (y0 + 1) % n;
      const fx = x - Math.floor(x), fy = y - Math.floor(y);
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = g[y0 * n + x0], b = g[y0 * n + x1];
      const c = g[y1 * n + x0], d = g[y1 * n + x1];
      return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    };
  }

  function makeGeoMerger({ hasUV1 = false, hasColor = false } = {}) {
    const pos = [], norm = [], uv = [], uv1 = [], col = [], idx = [];
    const vTmp = new THREE.Vector3();
    const nTmp = new THREE.Vector3();
    const nMat = new THREE.Matrix3();
    let tris = 0;

    function addGeo(geo, mat4, rgb) {
      const pA = geo.attributes.position;
      const nA = geo.attributes.normal;
      const uA = geo.attributes.uv;
      const u1A = geo.attributes.uv1;
      const cA = geo.attributes.color;
      const base = pos.length / 3;
      if (mat4) nMat.getNormalMatrix(mat4);
      const cr = rgb ? rgb[0] : 1, cg = rgb ? rgb[1] : 1, cb = rgb ? rgb[2] : 1;
      for (let i = 0; i < pA.count; i++) {
        vTmp.fromBufferAttribute(pA, i);
        if (mat4) vTmp.applyMatrix4(mat4);
        pos.push(vTmp.x, vTmp.y, vTmp.z);
        if (nA) {
          nTmp.fromBufferAttribute(nA, i);
          if (mat4) nTmp.applyMatrix3(nMat).normalize();
          norm.push(nTmp.x, nTmp.y, nTmp.z);
        } else {
          norm.push(0, 1, 0);
        }
        const uu = uA ? uA.getX(i) : 0;
        const vv = uA ? uA.getY(i) : 0;
        uv.push(uu, vv);
        if (hasUV1) {
          uv1.push(u1A ? u1A.getX(i) : uu, u1A ? u1A.getY(i) : vv);
        }
        if (hasColor) {
          if (cA) col.push(cA.getX(i), cA.getY(i), cA.getZ(i));
          else col.push(cr, cg, cb);
        }
      }
      if (geo.index) {
        const ix = geo.index;
        for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i));
        tris += ix.count / 3;
      } else {
        for (let i = 0; i < pA.count; i++) idx.push(base + i);
        tris += pA.count / 3;
      }
      geo.dispose();
    }

    // Open curved/flared curtain cone with uv (scrolling noise), uv1 (vertical 0..1 alpha), and RGB vertex gradient
    function addCurtain({ yTop, yBot, rFn, rSegs, hSegs, uRep, vRep, uOff = 0, vOff = 0, colorFn, mat4 = null }) {
      const base = pos.length / 3;
      if (mat4) nMat.getNormalMatrix(mat4);
      for (let j = 0; j <= hSegs; j++) {
        const t = j / hSegs; // 0 = top, 1 = bottom
        const y = yTop + (yBot - yTop) * t;
        const r = rFn(t);
        const rNext = rFn(Math.min(1, t + 0.02));
        const rPrev = rFn(Math.max(0, t - 0.02));
        const dr = rNext - rPrev;
        const dy = (yBot - yTop) * (Math.min(1, t + 0.02) - Math.max(0, t - 0.02));
        const nyRaw = -dr;
        const nrRaw = -dy;
        const nl = Math.hypot(nrRaw, nyRaw) || 1;
        const nr = nrRaw / nl, ny = nyRaw / nl;
        const c = colorFn(t);
        const v1 = 1 - t;
        const v0 = v1 * vRep + vOff;
        for (let i = 0; i <= rSegs; i++) {
          const f = i / rSegs;
          const a = f * PI2;
          const ca = Math.cos(a), sa = Math.sin(a);
          vTmp.set(ca * r, y, sa * r);
          nTmp.set(ca * nr, ny, sa * nr);
          if (mat4) {
            vTmp.applyMatrix4(mat4);
            nTmp.applyMatrix3(nMat).normalize();
          }
          pos.push(vTmp.x, vTmp.y, vTmp.z);
          norm.push(nTmp.x, nTmp.y, nTmp.z);
          uv.push(f * uRep + uOff, v0);
          if (hasUV1) uv1.push(f, v1);
          if (hasColor) col.push(c[0], c[1], c[2]);
        }
      }
      const stride = rSegs + 1;
      for (let j = 0; j < hSegs; j++) {
        for (let i = 0; i < rSegs; i++) {
          const a = base + j * stride + i;
          const b = a + stride;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
          tris += 2;
        }
      }
    }

    function finish() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      if (hasUV1) g.setAttribute("uv1", new THREE.Float32BufferAttribute(uv1, 2));
      if (hasColor) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.userData.tris = Math.round(tris);
      return g;
    }

    return { addGeo, addCurtain, finish, get tris() { return Math.round(tris); } };
  }

  function makeBoxM(x, y, z, sx, sy, sz, rotY = 0, rotZ = 0, rotX = 0) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ, "YXZ"));
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
    return m;
  }

  // ============================================================================
  // 3. SHARED TEXTURES & MATERIALS (all wrapped with farLayer; zero lights)
  // ============================================================================
  const metalPanelTex = canvasTex(256, 256, (g, w, h) => {
    const r = rng(3012);
    g.fillStyle = "#2b313c";
    g.fillRect(0, 0, w, h);
    for (let py = 0; py < 4; py++) {
      for (let px = 0; px < 4; px++) {
        const shade = 36 + Math.floor(r() * 18);
        g.fillStyle = `rgb(${shade},${shade + 4},${shade + 11})`;
        g.fillRect(px * 64 + 3, py * 64 + 3, 58, 58);
      }
    }
    g.fillStyle = "#111419";
    for (let k = 0; k < 4; k++) {
      g.fillRect(0, k * 64, w, 4);
      g.fillRect(k * 64, 0, 3, h);
    }
    g.fillStyle = "rgba(180,196,218,0.16)";
    for (let k = 0; k < 4; k++) g.fillRect(0, k * 64 + 4, w, 2);
  }, { repeat: true, srgb: true });
  metalPanelTex.repeat.set(6, 2);

  // Vertically streaked seamless fire waterfall texture (scrolled by cityU.uTime)
  const fireTex = canvasTex(256, 256, (g, w, h) => {
    const r = rng(3044);
    const n1 = makePeriodicNoise(12, r);
    const n2 = makePeriodicNoise(24, r);
    const n3 = makePeriodicNoise(48, r);
    const img = g.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const f = n1(u, v * 0.5) * 0.5 + n2(u * 2, v) * 0.32 + n3(u * 3, v * 1.5) * 0.18;
        const streak = Math.min(1, Math.max(0, (f - 0.18) / 0.72));
        const hot = streak * streak;
        const o = (y * w + x) * 4;
        d[o] = 255;
        d[o + 1] = Math.round(145 + hot * 110);
        d[o + 2] = Math.round(55 + hot * 185);
        d[o + 3] = Math.round(70 + streak * 185);
      }
    }
    g.putImageData(img, 0, 0);
  }, { repeat: true, srgb: true });

  // Vertical alpha fade for fire waterfalls (channel 1: bright at top lip v=1, smooth fade to 0 at v=0)
  const fireAlphaTex = canvasTex(8, 128, (g, w, h) => {
    const img = g.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const t = y / (h - 1);
      let a;
      if (t < 0.05) a = t / 0.05;
      else a = Math.pow(1 - (t - 0.05) / 0.95, 1.55);
      const v = Math.round(Math.max(0, Math.min(1, a)) * 255);
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        d[o] = d[o + 1] = d[o + 2] = v;
        d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, { repeat: false, srgb: false });
  fireAlphaTex.wrapS = fireAlphaTex.wrapT = THREE.ClampToEdgeWrapping;
  fireAlphaTex.channel = 1;

  const mainMetalMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xb8c2d0,
    map: metalPanelTex,
    roughness: 0.54,
    metalness: 0.72,
  }), "bstMetal", kU);

  const blackArmMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.62,
    metalness: 0.68,
  }), "bstArm", kU);

  const glowLipMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffd79e,
    emissive: 0xff7a22,
    emissiveIntensity: 2.4,
    roughness: 0.28,
    metalness: 0.12,
  }), "bstGlow", kU);

  const fireMat = farLayer(new THREE.MeshBasicMaterial({
    map: fireTex,
    alphaMap: fireAlphaTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  }), "bstFire", kU);
  fireMat.blending = THREE.AdditiveBlending;

  // ============================================================================
  // 4. SCENE GRAPH ROOT (aligned to city (u, y, v): +X = +u airlock, +Z = +v)
  // ============================================================================
  const boosterGroup = new THREE.Group();
  boosterGroup.rotation.y = Math.atan2(-D.y, D.x);
  root.add(boosterGroup);

  const nearGroup = new THREE.Group();
  const farGroup = new THREE.Group();
  farGroup.visible = false;
  boosterGroup.add(nearGroup);
  boosterGroup.add(farGroup);

  let nearDrawCalls = 0, nearTris = 0;
  let farDrawCalls = 0, farTris = 0;

  const addNear = (geo, mat, order, parent = nearGroup) => {
    const m = add(new THREE.Mesh(geo, mat), order, parent);
    nearDrawCalls++;
    nearTris += geo.userData.tris || (geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3);
    return m;
  };
  const addFar = (geo, mat, order) => {
    const m = add(new THREE.Mesh(geo, mat), order, farGroup);
    farDrawCalls++;
    farTris += geo.userData.tris || (geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3);
    return m;
  };

  // ============================================================================
  // 5. MAIN BOOSTER — "THE WATERFALL" (NEAR)
  // ============================================================================
  {
    const mMetal = makeGeoMerger();
    const mArms = makeGeoMerger();
    const mGlow = makeGeoMerger();
    const mFire = makeGeoMerger({ hasUV1: true, hasColor: true });
    const rand = rng(3001);
    const tmpM = new THREE.Matrix4();

    // 5a. Central structural machinery drum spanning hull disc to bottom plate
    const coreH = MAIN_SPEC.yHullBot - MAIN_SPEC.yBot + 20 * sc;
    mArms.addGeo(
      new THREE.CylinderGeometry(MAIN_SPEC.coreR, MAIN_SPEC.coreR * 1.12, coreH, 24, 1, false),
      tmpM.makeTranslation(0, (MAIN_SPEC.yHullBot + MAIN_SPEC.yBot) * 0.5, 0)
    );

    // 5b. 5 Heavy Black Suspension Arms — clocked so wellAng sits dead-center in a 72-deg open bay
    const armStep = PI2 / MAIN_SPEC.armCount;
    for (let i = 0; i < MAIN_SPEC.armCount; i++) {
      const a = wellAng + (i + 0.5) * armStep;
      const ca = Math.cos(a), sa = Math.sin(a);
      const ry = -a;

      const rUp = 365 * sc;
      const yUp = MAIN_SPEC.yHullBot - 16 * sc;
      mArms.addGeo(new THREE.BoxGeometry(175 * sc, 36 * sc, 78 * sc), makeBoxM(ca * rUp, yUp, sa * rUp, 1, 1, 1, ry));

      const rMid = 430 * sc;
      const yMid = (MAIN_SPEC.yHullBot + MAIN_SPEC.yTop) * 0.5 - 6 * sc;
      mArms.addGeo(new THREE.BoxGeometry(150 * sc, 64 * sc, 54 * sc), makeBoxM(ca * rMid, yMid, sa * rMid, 1, 1, 1, ry, 0.32));

      const rFoot = 472 * sc;
      const yFoot = MAIN_SPEC.yTop + 14 * sc;
      mArms.addGeo(new THREE.BoxGeometry(92 * sc, 34 * sc, 96 * sc), makeBoxM(ca * rFoot, yFoot, sa * rFoot, 1, 1, 1, ry));

      for (const side of [-1, 1]) {
        const subW = (24 + rand() * 14) * sc;
        const subH = (34 + rand() * 16) * sc;
        const subR = (385 + rand() * 35) * sc;
        const tx = -sa * side * 52 * sc;
        const tz = ca * side * 52 * sc;
        mArms.addGeo(
          new THREE.BoxGeometry(74 * sc, subH, subW),
          makeBoxM(ca * subR + tx, MAIN_SPEC.yTop + subH * 0.45, sa * subR + tz, 1, 1, 1, ry)
        );
      }

      const p0 = MAIN_SPEC.plates[0], p1 = MAIN_SPEC.plates[1], p2 = MAIN_SPEC.plates[2];
      const yC12 = (p0.yBot + p1.yTop) * 0.5;
      mArms.addGeo(new THREE.BoxGeometry(90 * sc, (p0.yBot - p1.yTop) + 14 * sc, 48 * sc), makeBoxM(ca * 470 * sc, yC12, sa * 470 * sc, 1, 1, 1, ry));
      const yC23 = (p1.yBot + p2.yTop) * 0.5;
      mArms.addGeo(new THREE.BoxGeometry(95 * sc, (p1.yBot - p2.yTop) + 14 * sc, 52 * sc), makeBoxM(ca * 545 * sc, yC23, sa * 545 * sc, 1, 1, 1, ry));
    }

    // 5c. The 3 Upside-Down Stepped Plates
    const fireColorFn = (t) => {
      if (t < 0.22) {
        const k = t / 0.22;
        return [1.0, 0.96 - k * 0.28, 0.85 - k * 0.62];
      }
      const k = (t - 0.22) / 0.78;
      const fade = 1 - k * 0.85;
      return [1.0 * fade, (0.68 - k * 0.52) * fade, (0.23 - k * 0.20) * fade];
    };

    for (let pi = 0; pi < MAIN_SPEC.plates.length; pi++) {
      const p = MAIN_SPEC.plates[pi];
      const yMid = (p.yTop + p.yBot) * 0.5;

      mMetal.addGeo(new THREE.CylinderGeometry(p.r, p.r, p.h, 48, 1, false), tmpM.makeTranslation(0, yMid, 0));

      const bandH = 10 * sc;
      const bandR = p.r + 5 * sc;
      mMetal.addGeo(new THREE.CylinderGeometry(bandR, bandR, bandH, 48, 1, true), tmpM.makeTranslation(0, p.yTop - bandH * 0.55, 0));
      mMetal.addGeo(new THREE.CylinderGeometry(bandR, bandR, bandH, 48, 1, true), tmpM.makeTranslation(0, p.yBot + bandH * 0.55, 0));
      mMetal.addGeo(new THREE.RingGeometry(p.r - 12 * sc, bandR, 48).rotateX(-PI * 0.5), tmpM.makeTranslation(0, p.yTop + 0.5, 0));
      mMetal.addGeo(new THREE.RingGeometry(p.r - 12 * sc, bandR, 48).rotateX(PI * 0.5), tmpM.makeTranslation(0, p.yBot - 0.5, 0));

      if (pi < 2) {
        const nextP = MAIN_SPEC.plates[pi + 1];
        const gapH = p.yBot - nextP.yTop;
        const plenumR = p.r - 45 * sc;
        mArms.addGeo(
          new THREE.CylinderGeometry(plenumR, plenumR, gapH + 6 * sc, 36, 1, true),
          tmpM.makeTranslation(0, (p.yBot + nextP.yTop) * 0.5, 0)
        );
      }

      const nRibs = 24;
      for (let ri = 0; ri < nRibs; ri++) {
        const a = (ri / nRibs) * PI2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const rr = p.r + 4 * sc;
        mArms.addGeo(
          new THREE.BoxGeometry(16 * sc, p.h * 0.94, 14 * sc),
          makeBoxM(ca * rr, yMid, sa * rr, 1, 1, 1, -a)
        );
      }

      mGlow.addGeo(
        new THREE.TorusGeometry(p.r + 2 * sc, 7.5 * sc, 8, 48).rotateX(PI * 0.5),
        tmpM.makeTranslation(0, p.yBot + 4 * sc, 0)
      );
      mGlow.addGeo(
        new THREE.RingGeometry(p.r - 10 * sc, p.r + 4 * sc, 48).rotateX(-PI * 0.5),
        tmpM.makeTranslation(0, p.yTop + 1.2, 0)
      );

      mFire.addCurtain({
        yTop: p.yBot + 16 * sc,
        yBot: p.yBot - p.fireDrop,
        rFn: (t) => p.r + 4 * sc + p.fireFlare * Math.pow(t, 0.72),
        rSegs: 48,
        hSegs: 6,
        uRep: p.uRep,
        vRep: 1.35 + pi * 0.25,
        uOff: pi * 0.31,
        vOff: pi * 0.19,
        colorFn: fireColorFn,
      });
    }

    // 5d. Extra architectural detail on the Sky-Well-facing sector (wellAng +/- 50 deg)
    {
      const p0 = MAIN_SPEC.plates[0], p1 = MAIN_SPEC.plates[1], p2 = MAIN_SPEC.plates[2];
      const nFin = 13;
      const halfSpan = (50 * PI) / 180;
      for (let i = 0; i < nFin; i++) {
        const f = i / (nFin - 1);
        const a = wellAng - halfSpan + f * halfSpan * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const ry = -a;

        const rT2 = (p0.r + p1.r) * 0.5;
        const wT2 = (p1.r - p0.r) * 0.72;
        mMetal.addGeo(new THREE.BoxGeometry(wT2, 11 * sc, 16 * sc), makeBoxM(ca * rT2, p1.yTop + 5.5 * sc, sa * rT2, 1, 1, 1, ry));
        if (i % 2 === 0) {
          mArms.addGeo(new THREE.BoxGeometry(44 * sc, 12 * sc, 10 * sc), makeBoxM(ca * (p0.r + 12 * sc), p1.yTop + 20 * sc, sa * (p0.r + 12 * sc), 1, 1, 1, ry, -0.58));
          mGlow.addGeo(new THREE.BoxGeometry(wT2 * 0.65, 3.5 * sc, 5 * sc), makeBoxM(ca * (rT2 + 6 * sc), p1.yTop + 11.5 * sc, sa * (rT2 + 6 * sc), 1, 1, 1, ry));
        }

        const rT3 = (p1.r + p2.r) * 0.5;
        const wT3 = (p2.r - p1.r) * 0.74;
        mMetal.addGeo(new THREE.BoxGeometry(wT3, 13 * sc, 18 * sc), makeBoxM(ca * rT3, p2.yTop + 6.5 * sc, sa * rT3, 1, 1, 1, ry));
        if (i % 2 === 1) {
          mArms.addGeo(new THREE.BoxGeometry(48 * sc, 13 * sc, 11 * sc), makeBoxM(ca * (p1.r + 14 * sc), p2.yTop + 22 * sc, sa * (p1.r + 14 * sc), 1, 1, 1, ry, -0.58));
          mGlow.addGeo(new THREE.BoxGeometry(wT3 * 0.68, 3.5 * sc, 5.5 * sc), makeBoxM(ca * (rT3 + 7 * sc), p2.yTop + 13.5 * sc, sa * (rT3 + 7 * sc), 1, 1, 1, ry));
        }
      }
    }

    // 5e. Glowing underside of the bottom plate
    {
      const pBot = MAIN_SPEC.plates[2];
      mGlow.addGeo(
        new THREE.CircleGeometry(pBot.r * 0.95, 48).rotateX(PI * 0.5),
        tmpM.makeTranslation(0, pBot.yBot - 2.0 * sc, 0)
      );
      for (const frac of [0.38, 0.62, 0.84]) {
        mArms.addGeo(
          new THREE.TorusGeometry(pBot.r * frac, 9 * sc, 6, 40).rotateX(PI * 0.5),
          tmpM.makeTranslation(0, pBot.yBot - 4.5 * sc, 0)
        );
      }
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * PI2;
        mArms.addGeo(
          new THREE.BoxGeometry(pBot.r * 1.88, 12 * sc, 14 * sc),
          makeBoxM(0, pBot.yBot - 5.0 * sc, 0, 1, 1, 1, a)
        );
      }
      mFire.addCurtain({
        yTop: pBot.yBot + 2 * sc,
        yBot: pBot.yBot - 0.128 * RG,
        rFn: (t) => pBot.r * (0.64 + 0.14 * t),
        rSegs: 36,
        hSegs: 5,
        uRep: 10,
        vRep: 1.4,
        uOff: 0.47,
        vOff: 0.11,
        colorFn: fireColorFn,
      });
    }

    addNear(mMetal.finish(), mainMetalMat, 0);
    addNear(mArms.finish(), blackArmMat, 0);
    addNear(mGlow.finish(), glowLipMat, 0);
    addNear(mFire.finish(), fireMat, 1);
  }

  // ============================================================================
  // 6. 6 GIMBALLED AUXILIARY BOOSTERS (NEAR — 2-axis swivelling in update())
  // ============================================================================
  const auxControllers = [];
  const auxBellGroups = [];

  {
    const mYokesAll = makeGeoMerger();
    const mRing = makeGeoMerger();
    const mBell = makeGeoMerger();
    const mNozzleGlow = makeGeoMerger();
    const mAuxFlame = makeGeoMerger({ hasUV1: true, hasColor: true });
    const tmpM = new THREE.Matrix4();

    for (let i = 0; i < AUX_SPEC.angles.length; i++) {
      const a = AUX_SPEC.angles[i];
      const ca = Math.cos(a), sa = Math.sin(a);
      const px = ca * AUX_SPEC.rMount;
      const pz = sa * AUX_SPEC.rMount;
      const ry = -a;
      const yP = AUX_SPEC.yPivot;
      const yokeSpan = AUX_SPEC.ringR + 14 * sc;
      const yHead = yIndBot + 16 * sc;
      const armH = (yHead - yP) + 22 * sc;

      mYokesAll.addGeo(
        new THREE.BoxGeometry(92 * sc, 28 * sc, yokeSpan * 2 + 24 * sc),
        makeBoxM(px, yHead, pz, 1, 1, 1, ry)
      );
      for (const side of [-1, 1]) {
        const tx = -sa * side * yokeSpan;
        const tz = ca * side * yokeSpan;
        mYokesAll.addGeo(
          new THREE.BoxGeometry(42 * sc, armH, 24 * sc),
          makeBoxM(px + tx, (yHead + yP) * 0.5, pz + tz, 1, 1, 1, ry)
        );
        const pinX = -sa * side * (AUX_SPEC.ringR + 4 * sc);
        const pinZ = ca * side * (AUX_SPEC.ringR + 4 * sc);
        mYokesAll.addGeo(
          new THREE.CylinderGeometry(11 * sc, 11 * sc, 34 * sc, 10).rotateX(PI * 0.5),
          makeBoxM(px + pinX, yP, pz + pinZ, 1, 1, 1, ry)
        );
      }
    }
    addNear(mYokesAll.finish(), blackArmMat, 0);

    mRing.addGeo(new THREE.TorusGeometry(AUX_SPEC.ringR, AUX_SPEC.ringTube, 10, 28).rotateX(PI * 0.5));
    for (const s of [-1, 1]) {
      mRing.addGeo(new THREE.BoxGeometry(28 * sc, 28 * sc, 22 * sc), tmpM.makeTranslation(0, 0, s * AUX_SPEC.ringR));
      mRing.addGeo(
        new THREE.CylinderGeometry(9.5 * sc, 9.5 * sc, 46 * sc, 10).rotateZ(PI * 0.5),
        tmpM.makeTranslation(s * (AUX_SPEC.ringR - 18 * sc), 0, 0)
      );
    }
    const ringGeo = mRing.finish();

    const bellH = AUX_SPEC.bellTopY - AUX_SPEC.bellBotY;
    const bellMidY = (AUX_SPEC.bellTopY + AUX_SPEC.bellBotY) * 0.5;
    mBell.addGeo(
      new THREE.CylinderGeometry(AUX_SPEC.bellTopR * 0.78, AUX_SPEC.bellTopR, 42 * sc, 20, 1, false),
      tmpM.makeTranslation(0, AUX_SPEC.bellTopY - 21 * sc, 0)
    );
    mBell.addGeo(
      new THREE.CylinderGeometry(AUX_SPEC.bellTopR, AUX_SPEC.bellBotR, bellH - 42 * sc, 24, 1, true),
      tmpM.makeTranslation(0, bellMidY - 21 * sc, 0)
    );
    mBell.addGeo(
      new THREE.CylinderGeometry(AUX_SPEC.bellTopR * 0.88, AUX_SPEC.bellBotR * 0.88, bellH - 42 * sc, 20, 1, true).scale(-1, 1, 1),
      tmpM.makeTranslation(0, bellMidY - 21 * sc, 0)
    );
    mBell.addGeo(
      new THREE.RingGeometry(AUX_SPEC.bellBotR * 0.88, AUX_SPEC.bellBotR, 24).rotateX(PI * 0.5),
      tmpM.makeTranslation(0, AUX_SPEC.bellBotY, 0)
    );
    for (const frac of [0.22, 0.56, 0.88]) {
      const yR = AUX_SPEC.bellTopY - 42 * sc - (bellH - 42 * sc) * frac;
      const rR = AUX_SPEC.bellTopR + (AUX_SPEC.bellBotR - AUX_SPEC.bellTopR) * frac + 3 * sc;
      mBell.addGeo(new THREE.TorusGeometry(rR, 4.5 * sc, 6, 24).rotateX(PI * 0.5), tmpM.makeTranslation(0, yR, 0));
    }
    for (const s of [-1, 1]) {
      mBell.addGeo(new THREE.BoxGeometry(26 * sc, 26 * sc, 26 * sc), tmpM.makeTranslation(s * (AUX_SPEC.bellTopR + 8 * sc), 0, 0));
    }
    const bellGeo = mBell.finish();

    mNozzleGlow.addGeo(
      new THREE.CircleGeometry(AUX_SPEC.bellBotR * 0.84, 24).rotateX(PI * 0.5),
      tmpM.makeTranslation(0, AUX_SPEC.bellBotY + 34 * sc, 0)
    );
    mNozzleGlow.addGeo(
      new THREE.CylinderGeometry(AUX_SPEC.bellBotR * 0.84, AUX_SPEC.bellBotR * 0.87, 36 * sc, 20, 1, true),
      tmpM.makeTranslation(0, AUX_SPEC.bellBotY + 18 * sc, 0)
    );
    const nozzleGlowGeo = mNozzleGlow.finish();

    const auxFlameColor = (t) => {
      if (t < 0.25) {
        const k = t / 0.25;
        return [1.0, 0.96 - k * 0.25, 0.88 - k * 0.65];
      }
      const k = (t - 0.25) / 0.75;
      const f = 1 - k * 0.9;
      return [1.0 * f, (0.71 - k * 0.55) * f, (0.23 - k * 0.20) * f];
    };
    mAuxFlame.addCurtain({
      yTop: AUX_SPEC.bellBotY + 12 * sc,
      yBot: AUX_SPEC.bellBotY - AUX_SPEC.flameDrop,
      rFn: (t) => AUX_SPEC.bellBotR * (0.86 * (1 - t * 0.62) + 0.08 * Math.sin(t * PI)),
      rSegs: 18,
      hSegs: 5,
      uRep: 4,
      vRep: 1.4,
      colorFn: auxFlameColor,
    });
    const auxFlameGeo = mAuxFlame.finish();

    for (let i = 0; i < AUX_SPEC.angles.length; i++) {
      const a = AUX_SPEC.angles[i];
      const auxBase = new THREE.Group();
      auxBase.position.set(Math.cos(a) * AUX_SPEC.rMount, AUX_SPEC.yPivot, Math.sin(a) * AUX_SPEC.rMount);
      auxBase.rotation.y = -a;
      nearGroup.add(auxBase);

      const outerRing = new THREE.Group();
      outerRing.rotation.z = -AUX_SPEC.baseTilt;
      auxBase.add(outerRing);
      addNear(ringGeo, blackArmMat, 0, outerRing);

      const innerBell = new THREE.Group();
      outerRing.add(innerBell);
      addNear(bellGeo, mainMetalMat, 0, innerBell);
      addNear(nozzleGlowGeo, glowLipMat, 0, innerBell);
      addNear(auxFlameGeo, fireMat, 1, innerBell);

      auxBellGroups.push(innerBell);
      auxControllers.push({
        outerRing,
        innerBell,
        pitchFreq: 0.30 + (i % 3) * 0.075,
        rollFreq: 0.24 + ((i + 1) % 3) * 0.065,
        phaseP: i * 1.17,
        phaseR: i * 1.83 + 0.7,
      });
    }
  }

  // ============================================================================
  // 7. PLACEHOLDER PLUME SECTION (self-contained — easy to swap out later)
  // ============================================================================
  const plumes = (function buildPlaceholderPlumes() {
    const plumeNoiseTex = canvasTex(256, 256, (g, w, h) => {
      const r = rng(3099);
      const n1 = makePeriodicNoise(4, r);
      const n2 = makePeriodicNoise(8, r);
      const n3 = makePeriodicNoise(16, r);
      const n4 = makePeriodicNoise(32, r);
      const img = g.createImageData(w, h);
      const d = img.data;
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const fbm = n1(u, v) * 0.48 + n2(u, v) * 0.28 + n3(u, v) * 0.16 + n4(u, v) * 0.08;
          const billow = Math.min(1, Math.max(0, (fbm - 0.18) / 0.68));
          const shade = Math.round(175 + billow * 80);
          const alpha = Math.round(45 + Math.pow(billow, 1.15) * 185);
          const o = (y * w + x) * 4;
          d[o] = d[o + 1] = d[o + 2] = shade;
          d[o + 3] = alpha;
        }
      }
      g.putImageData(img, 0, 0);
    }, { repeat: true, srgb: true });

    const plumeAlphaTex = canvasTex(8, 128, (g, w, h) => {
      const img = g.createImageData(w, h);
      const d = img.data;
      for (let y = 0; y < h; y++) {
        const t = y / (h - 1);
        const fadeIn = Math.min(1, t / 0.18);
        const fadeOut = Math.pow(Math.max(0, 1 - Math.max(0, (t - 0.25) / 0.75)), 1.65);
        const v = Math.round(fadeIn * fadeIn * (3 - 2 * fadeIn) * fadeOut * 255);
        for (let x = 0; x < w; x++) {
          const o = (y * w + x) * 4;
          d[o] = d[o + 1] = d[o + 2] = v;
          d[o + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { repeat: false, srgb: false });
    plumeAlphaTex.wrapS = plumeAlphaTex.wrapT = THREE.ClampToEdgeWrapping;
    plumeAlphaTex.channel = 1;

    const plumeMat = farLayer(new THREE.MeshBasicMaterial({
      map: plumeNoiseTex,
      alphaMap: plumeAlphaTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
    }), "bstPlume", kU);
    plumeMat.blending = THREE.NormalBlending;

    const mistColorFn = (orangeBoost) => (t) => {
      if (t < 0.28) {
        const k = t / 0.28;
        return [
          1.00 - k * 0.16,
          (0.56 + orangeBoost * 0.12) + k * 0.14,
          (0.24 + orangeBoost * 0.05) + k * 0.36,
        ];
      }
      const k = (t - 0.28) / 0.72;
      return [
        0.84 - k * 0.14,
        0.70 + k * 0.04,
        0.60 + k * 0.18,
      ];
    };

    const y0 = MAIN_SPEC.yBot;
    const mainLayers = [
      { yTop: y0 + 25 * sc,  yBot: y0 - 1550 * sc, rTop: 430 * sc, rBot: 1020 * sc, uRep: 3, vRep: 1.5, uOff: 0.00, vOff: 0.00, warm: 0.9 },
      { yTop: y0 + 40 * sc,  yBot: y0 - 2150 * sc, rTop: 650 * sc, rBot: 1380 * sc, uRep: 4, vRep: 1.9, uOff: 0.37, vOff: 0.23, warm: 0.6 },
      { yTop: y0 - 20 * sc,  yBot: y0 - 2620 * sc, rTop: 740 * sc, rBot: 1650 * sc, uRep: 5, vRep: 1.4, uOff: 0.71, vOff: 0.58, warm: 0.3 },
      { yTop: y0 + 145 * sc, yBot: y0 - 1020 * sc, rTop: 590 * sc, rBot: 1180 * sc, uRep: 6, vRep: 1.2, uOff: 0.19, vOff: 0.41, warm: 1.0 },
    ];
    for (let li = 0; li < mainLayers.length; li++) {
      const L = mainLayers[li];
      const mg = makeGeoMerger({ hasUV1: true, hasColor: true });
      mg.addCurtain({
        yTop: L.yTop,
        yBot: L.yBot,
        rFn: (t) => L.rTop + (L.rBot - L.rTop) * Math.pow(t, 0.85),
        rSegs: 28,
        hSegs: 6,
        uRep: L.uRep,
        vRep: L.vRep,
        uOff: L.uOff,
        vOff: L.vOff,
        colorFn: mistColorFn(L.warm),
      });
      addNear(mg.finish(), plumeMat, 1);
    }

    const mAuxPlume = makeGeoMerger({ hasUV1: true, hasColor: true });
    mAuxPlume.addCurtain({
      yTop: AUX_SPEC.bellBotY - 10 * sc,
      yBot: AUX_SPEC.bellBotY - 820 * sc,
      rFn: (t) => AUX_SPEC.bellBotR * 0.86 + 155 * sc * Math.pow(t, 0.88),
      rSegs: 16,
      hSegs: 4,
      uRep: 2,
      vRep: 1.4,
      uOff: 0.12,
      colorFn: mistColorFn(0.85),
    });
    mAuxPlume.addCurtain({
      yTop: AUX_SPEC.bellBotY - 30 * sc,
      yBot: AUX_SPEC.bellBotY - 1220 * sc,
      rFn: (t) => AUX_SPEC.bellBotR * 1.04 + 265 * sc * Math.pow(t, 0.86),
      rSegs: 16,
      hSegs: 4,
      uRep: 3,
      vRep: 1.8,
      uOff: 0.55,
      vOff: 0.31,
      colorFn: mistColorFn(0.35),
    });
    const auxPlumeGeo = mAuxPlume.finish();
    for (let i = 0; i < auxBellGroups.length; i++) {
      addNear(auxPlumeGeo, plumeMat, 1, auxBellGroups[i]);
    }

    return { plumeNoiseTex, plumeMat, mistColorFn };
  })();

  // ============================================================================
  // 8. FAR VERSION (> ~3 km: 4 draw calls; same materials as near)
  // ============================================================================
  {
    const fSolid = makeGeoMerger();
    const fGlow = makeGeoMerger();
    const fFire = makeGeoMerger({ hasUV1: true, hasColor: true });
    const fPlume = makeGeoMerger({ hasUV1: true, hasColor: true });
    const tmpM = new THREE.Matrix4();
    const auxM = new THREE.Matrix4();

    const armStep = PI2 / MAIN_SPEC.armCount;
    for (let i = 0; i < MAIN_SPEC.armCount; i++) {
      const a = wellAng + (i + 0.5) * armStep;
      fSolid.addGeo(
        new THREE.BoxGeometry(165 * sc, 72 * sc, 64 * sc),
        makeBoxM(Math.cos(a) * 410 * sc, (MAIN_SPEC.yHullBot + MAIN_SPEC.yTop) * 0.5, Math.sin(a) * 410 * sc, 1, 1, 1, -a, 0.28)
      );
    }
    const farFireCol = (t) => {
      const f = 1 - t * 0.85;
      return [1.0 * f, (0.88 - t * 0.68) * f, (0.52 - t * 0.48) * f];
    };
    for (let pi = 0; pi < MAIN_SPEC.plates.length; pi++) {
      const p = MAIN_SPEC.plates[pi];
      fSolid.addGeo(new THREE.CylinderGeometry(p.r, p.r, p.h, 24, 1, false), tmpM.makeTranslation(0, (p.yTop + p.yBot) * 0.5, 0));
      fGlow.addGeo(new THREE.TorusGeometry(p.r + 2 * sc, 8 * sc, 6, 24).rotateX(PI * 0.5), tmpM.makeTranslation(0, p.yBot + 4 * sc, 0));
      fFire.addCurtain({
        yTop: p.yBot + 14 * sc,
        yBot: p.yBot - p.fireDrop,
        rFn: (t) => p.r + 4 * sc + p.fireFlare * t,
        rSegs: 20,
        hSegs: 3,
        uRep: p.uRep,
        vRep: 1.4,
        colorFn: farFireCol,
      });
    }
    fGlow.addGeo(
      new THREE.CircleGeometry(MAIN_SPEC.plates[2].r * 0.94, 24).rotateX(PI * 0.5),
      tmpM.makeTranslation(0, MAIN_SPEC.plates[2].yBot - 2 * sc, 0)
    );

    const y0 = MAIN_SPEC.yBot;
    fPlume.addCurtain({
      yTop: y0 + 30 * sc, yBot: y0 - 2050 * sc,
      rFn: (t) => 610 * sc + 790 * sc * t,
      rSegs: 18, hSegs: 3, uRep: 4, vRep: 1.6,
      colorFn: plumes.mistColorFn(0.75),
    });
    fPlume.addCurtain({
      yTop: y0 - 15 * sc, yBot: y0 - 2600 * sc,
      rFn: (t) => 730 * sc + 920 * sc * t,
      rSegs: 18, hSegs: 3, uRep: 5, vRep: 1.4, uOff: 0.45,
      colorFn: plumes.mistColorFn(0.30),
    });

    const bellH = AUX_SPEC.bellTopY - AUX_SPEC.bellBotY;
    const bellMidY = (AUX_SPEC.bellTopY + AUX_SPEC.bellBotY) * 0.5;
    for (let i = 0; i < AUX_SPEC.angles.length; i++) {
      const a = AUX_SPEC.angles[i];
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, -AUX_SPEC.baseTilt, "YXZ"));
      auxM.compose(
        new THREE.Vector3(Math.cos(a) * AUX_SPEC.rMount, AUX_SPEC.yPivot, Math.sin(a) * AUX_SPEC.rMount),
        q,
        new THREE.Vector3(1, 1, 1)
      );
      fSolid.addGeo(new THREE.TorusGeometry(AUX_SPEC.ringR, AUX_SPEC.ringTube, 6, 14).rotateX(PI * 0.5), auxM);
      fSolid.addGeo(
        new THREE.CylinderGeometry(AUX_SPEC.bellTopR, AUX_SPEC.bellBotR, bellH, 12, 1, false).translate(0, bellMidY, 0),
        auxM
      );
      fGlow.addGeo(
        new THREE.CircleGeometry(AUX_SPEC.bellBotR * 0.85, 12).rotateX(PI * 0.5).translate(0, AUX_SPEC.bellBotY + 12 * sc, 0),
        auxM
      );
      fFire.addCurtain({
        yTop: AUX_SPEC.bellBotY + 10 * sc,
        yBot: AUX_SPEC.bellBotY - AUX_SPEC.flameDrop,
        rFn: (t) => AUX_SPEC.bellBotR * (0.85 * (1 - t * 0.65)),
        rSegs: 10, hSegs: 2, uRep: 3, vRep: 1.2,
        colorFn: farFireCol,
        mat4: auxM,
      });
      fPlume.addCurtain({
        yTop: AUX_SPEC.bellBotY - 20 * sc,
        yBot: AUX_SPEC.bellBotY - 1150 * sc,
        rFn: (t) => AUX_SPEC.bellBotR * 0.95 + 245 * sc * t,
        rSegs: 10, hSegs: 2, uRep: 2, vRep: 1.5,
        colorFn: plumes.mistColorFn(0.55),
        mat4: auxM,
      });
    }

    addFar(fSolid.finish(), mainMetalMat, 0);
    addFar(fGlow.finish(), glowLipMat, 0);
    addFar(fFire.finish(), fireMat, 1);
    addFar(fPlume.finish(), plumes.plumeMat, 1);
  }

  console.log(`[33s-boosters] near=${nearDrawCalls}dc/${nearTris}tris, far=${farDrawCalls}dc/${farTris}tris, wellAng=${((wellAng * 180) / PI).toFixed(1)}deg`);

  // ============================================================================
  // 9. PER-FRAME UPDATE (zero allocations: texture scroll + 6 gimbal rotations + LOD)
  // ============================================================================
  let isFar = false;

  return {
    group: boosterGroup,
    coreVentY: MAIN_SPEC.yBot - 5 * sc,
    coreVentScale: (MAIN_SPEC.plates[2].r * 0.84) / (C.R * 0.26),
    stats: { nearDrawCalls, nearTris, farDrawCalls, farTris },
    update(t, nightK, cx, cy, cz) {
      const ut = cityU.uTime.value;
      fireTex.offset.y = (ut * 0.58) % 1;
      plumes.plumeNoiseTex.offset.y = (ut * 0.14) % 1;

      const pulse = 0.93 + 0.07 * Math.sin(t * 3.1);
      glowLipMat.emissiveIntensity = (2.2 + nightK * 1.1) * pulse;
      fireMat.opacity = (0.86 + nightK * 0.10) * (0.95 + 0.05 * Math.sin(t * 4.7));
      plumes.plumeMat.opacity = 0.42 + (1 - nightK) * 0.06;

      const rH = Math.hypot(cx, cz);
      const dEdge = Math.hypot(Math.max(0, rH - RG), cy + 700 * sc);
      const wantFar = isFar ? dEdge > 3000 : dEdge > 3300;
      if (wantFar !== isFar) {
        isFar = wantFar;
        nearGroup.visible = !isFar;
        farGroup.visible = isFar;
      }

      if (!isFar) {
        for (let i = 0; i < auxControllers.length; i++) {
          const a = auxControllers[i];
          a.outerRing.rotation.z = -AUX_SPEC.baseTilt + Math.sin(t * a.pitchFreq + a.phaseP) * AUX_SPEC.pitchAmp;
          a.innerBell.rotation.x = Math.sin(t * a.rollFreq + a.phaseR) * AUX_SPEC.rollAmp;
        }
      }
    },
  };
}
