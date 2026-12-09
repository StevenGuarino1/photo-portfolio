// ============================================================================
// 33v-waterfall.js — Infinity Lake Outflow Channel, Lip Footbridge, 150 m
//                    Waterfall & Promenade Pool (Round 34, Gemini)
// ============================================================================
// Closed-loop city hydrology: ~3.5 m3/s (within 2-5 m3/s) overflows the
// infinity lake (lakes[2]), runs down the stone channel, falls ~150 m inside
// the dome glass into the outer promenade basin, and is pumped back up through
// the hull return mains to the upper valley headwaters — zero water lost.
// ============================================================================

function buildWaterfall(ctx) {
  const { C, root, farLayer, kU, cityU, toXZ, land } = ctx;
  const PI = Math.PI;
  const DEG = PI / 180;

  const RG = C.RG;
  const S = RG / 2500;
  const lipY = C.lipY;
  const yProm = lipY - 150;
  const fallH = lipY - yProm; // 150 m
  const PROM_W = 30.0;
  const rLip = 2472 * S;
  const lodFarD = RG * 1.2;   // ~3000 m at RG = 2500

  const wfLand = land || C.land;
  const lake2 = (wfLand && wfLand.lakes && wfLand.lakes[2]) || {
    tTop: 0.82, tBot: 0.94, level: -277.0, crest: -275.0, damT: 0.94,
  };
  const damT = lake2.damT || 0.94;
  const rDam = damT * RG;

  const axisTh = (t) => (wfLand && typeof wfLand.valleyAxisTh === "function")
    ? wfLand.valleyAxisTh(2, t)
    : (266 + 5 * Math.sin(2.6 * PI * t + 4.0));

  const groundH = (u, v) => {
    if (wfLand && typeof wfLand.height === "function") return wfLand.height(u, v);
    if (C && typeof C.H === "function") return C.H(u, v);
    const t = Math.min(1, Math.max(0, Math.hypot(u, v) / RG));
    const f = Math.min(1, Math.max(0, (t - damT) / (1 - damT)));
    return lake2.level + (lipY - lake2.level) * f;
  };

  const smoothstep = (e0, e1, x) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  // Compass angle -> root-local (x, z) via toXZ(u, v)
  const polarToWorld = (r, thDeg) => {
    const a = (88 - thDeg) * DEG;
    const u = r * Math.cos(a), v = r * Math.sin(a);
    const [x, z] = toXZ(u, v);
    return { x, z, u, v, a };
  };

  const thExit = axisTh(0.99);
  const wfMid = polarToWorld(RG + 14, thExit);
  const wfMidX = wfMid.x, wfMidY = lipY - fallH * 0.5, wfMidZ = wfMid.z;

  const rand = rng(34091);

  // ---------- Lightweight Indexed Geometry Builder ----------
  const makeGeo = (useColor) => {
    const pos = [], nor = [], uv = [], col = [], idx = [];
    let vc = 0;
    const pushV = (x, y, z, nx, ny, nz, u, v, c) => {
      pos.push(x, y, z);
      nor.push(nx, ny, nz);
      uv.push(u, v);
      if (useColor) col.push(c ? c[0] : 1, c ? c[1] : 1, c ? c[2] : 1);
      return vc++;
    };
    const addTri = (a, b, c) => { idx.push(a, b, c); };
    const addQuad = (p0, p1, p2, p3, u0, v0, u1, v1, c0, c1, c2, c3) => {
      const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
      const e2x = p3[0] - p0[0], e2y = p3[1] - p0[1], e2z = p3[2] - p0[2];
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const ca = c0, cb = c1 || c0, cc = c2 || c0, cd = c3 || c0;
      const i0 = pushV(p0[0], p0[1], p0[2], nx, ny, nz, u0, v0, ca);
      const i1 = pushV(p1[0], p1[1], p1[2], nx, ny, nz, u1, v0, cb);
      const i2 = pushV(p2[0], p2[1], p2[2], nx, ny, nz, u1, v1, cc);
      const i3 = pushV(p3[0], p3[1], p3[2], nx, ny, nz, u0, v1, cd);
      idx.push(i0, i1, i2, i0, i2, i3);
    };
    const addOrientedBox = (cx, cy, cz, hx, hy, hz, fx, fz, c, cTop) => {
      const fl = Math.hypot(fx, fz) || 1;
      const zx = fx / fl, zz = fz / fl;
      const rx = zz, rz = -zx;
      const pt = (sx, sy, sz) => [cx + rx * sx + zx * sz, cy + sy, cz + rz * sx + zz * sz];
      const p000 = pt(-hx, -hy, -hz), p100 = pt(hx, -hy, -hz);
      const p110 = pt(hx, hy, -hz),   p010 = pt(-hx, hy, -hz);
      const p001 = pt(-hx, -hy, hz),  p101 = pt(hx, -hy, hz);
      const p111 = pt(hx, hy, hz),    p011 = pt(-hx, hy, hz);
      const ct = cTop || c;
      addQuad(p011, p111, p110, p010, 0, 0, 1, 1, ct);
      addQuad(p000, p100, p101, p001, 0, 0, 1, 1, c);
      addQuad(p001, p101, p111, p011, 0, 0, 1, 1, c);
      addQuad(p100, p000, p010, p110, 0, 0, 1, 1, c);
      addQuad(p101, p100, p110, p111, 0, 0, 1, 1, c);
      addQuad(p000, p001, p011, p010, 0, 0, 1, 1, c);
    };
    const finish = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      if (useColor) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeBoundingSphere();
      return g;
    };
    return { pushV, addTri, addQuad, addOrientedBox, finish };
  };

  // ---------- Procedural Canvas Textures ----------
  const chanTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0.0, "rgba(220,242,250,0.92)");
    gr.addColorStop(0.12, "rgba(110,182,216,0.90)");
    gr.addColorStop(0.5, "rgba(76,158,198,0.88)");
    gr.addColorStop(0.88, "rgba(110,182,216,0.90)");
    gr.addColorStop(1.0, "rgba(220,242,250,0.92)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      const x = rand() * w, y = rand() * h;
      const rw = 2 + rand() * 5, rh = 24 + rand() * 54;
      const edge = Math.abs(x / w - 0.5) * 2;
      g.fillStyle = edge > 0.72 || i % 3 === 0 ? "rgba(245,252,255,0.52)" : "rgba(175,222,242,0.34)";
      g.fillRect(x, y, rw, rh);
      if (y + rh > h) g.fillRect(x, y - h, rw, rh);
    }
  });
  chanTex.wrapS = THREE.ClampToEdgeWrapping;
  chanTex.wrapT = THREE.RepeatWrapping;

  const makeFallTex = (isFoam) => {
    const tex = canvasTex(256, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const baseGr = g.createLinearGradient(0, 0, w, 0);
      const aMid = isFoam ? 0.32 : 0.72;
      baseGr.addColorStop(0.00, "rgba(220,244,255,0.0)");
      baseGr.addColorStop(0.10, `rgba(210,240,252,${(aMid * 0.35).toFixed(3)})`);
      baseGr.addColorStop(0.24, `rgba(200,236,252,${aMid.toFixed(3)})`);
      baseGr.addColorStop(0.76, `rgba(200,236,252,${aMid.toFixed(3)})`);
      baseGr.addColorStop(0.90, `rgba(210,240,252,${(aMid * 0.35).toFixed(3)})`);
      baseGr.addColorStop(1.00, "rgba(220,244,255,0.0)");
      g.fillStyle = baseGr;
      g.fillRect(0, 0, w, h);
      const nStreaks = isFoam ? 240 : 190;
      for (let i = 0; i < nStreaks; i++) {
        const u = 0.04 + rand() * 0.92;
        const edgeFade = smoothstep(0.03, 0.22, u) * smoothstep(0.03, 0.22, 1 - u);
        if (edgeFade < 0.04) continue;
        const x = u * w;
        const y = rand() * h;
        const sw = isFoam ? (1.6 + rand() * 5.2) : (2.5 + rand() * 7.5);
        const sh = isFoam ? (38 + rand() * 110) : (60 + rand() * 140);
        const alpha = (isFoam ? (0.28 + rand() * 0.56) : (0.18 + rand() * 0.42)) * edgeFade;
        const bright = isFoam ? (238 + Math.floor(rand() * 17)) : (195 + Math.floor(rand() * 55));
        const r = Math.min(255, bright - (isFoam ? 6 : 28));
        const grn = Math.min(255, bright - (isFoam ? 2 : 10));
        const b = Math.min(255, bright + 8);
        const streak = (y0) => {
          const sg = g.createLinearGradient(0, y0, 0, y0 + sh);
          sg.addColorStop(0.0, `rgba(${r},${grn},${b},0)`);
          sg.addColorStop(0.3, `rgba(${r},${grn},${b},${alpha.toFixed(3)})`);
          sg.addColorStop(0.75, `rgba(${r},${grn},${b},${(alpha * 0.85).toFixed(3)})`);
          sg.addColorStop(1.0, `rgba(${r},${grn},${b},0)`);
          g.fillStyle = sg;
          g.fillRect(x - sw * 0.5, y0, sw, sh);
        };
        streak(y);
        if (y + sh > h) streak(y - h);
      }
      for (let i = 0; i < 90; i++) {
        const side = i % 2 === 0 ? (0.04 + rand() * 0.14) : (0.82 + rand() * 0.14);
        const x = side * w, y = rand() * h;
        const rad = 2 + rand() * 6;
        const dg = g.createRadialGradient(x, y, 0, x, y, rad);
        dg.addColorStop(0, "rgba(240,250,255,0.28)");
        dg.addColorStop(1, "rgba(240,250,255,0)");
        g.fillStyle = dg;
        g.beginPath();
        g.arc(x, y, rad, 0, PI * 2);
        g.fill();
      }
    });
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };
  const fallCoreTex = makeFallTex(false);
  const fallFoamTex = makeFallTex(true);

  const poolTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#1c5872";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 85; i++) {
      const x = rand() * w, y = rand() * h;
      const rw = 18 + rand() * 44, rh = 3 + rand() * 6;
      g.fillStyle = i % 3 === 0 ? "rgba(180,228,244,0.22)" : "rgba(68,148,182,0.25)";
      g.fillRect(x, y, rw, rh);
      if (x + rw > w) g.fillRect(x - w, y, rw, rh);
    }
  });

  const foamTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(235,248,255,0.38)";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 210; i++) {
      const x = rand() * w, y = rand() * h;
      const rad = 5 + rand() * 18;
      const a = 0.25 + rand() * 0.55;
      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          if (x + ox + rad < 0 || x + ox - rad > w || y + oy + rad < 0 || y + oy - rad > h) continue;
          const rg = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
          rg.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
          rg.addColorStop(0.6, `rgba(220,242,252,${(a * 0.55).toFixed(3)})`);
          rg.addColorStop(1, "rgba(210,238,250,0)");
          g.fillStyle = rg;
          g.beginPath();
          g.arc(x + ox, y + oy, rad, 0, PI * 2);
          g.fill();
        }
      }
    }
  });

  const mistTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const puffs = [
      [0.50, 0.54, 0.44, 0.34],
      [0.34, 0.56, 0.32, 0.24],
      [0.66, 0.56, 0.32, 0.24],
      [0.46, 0.38, 0.30, 0.22],
      [0.58, 0.42, 0.28, 0.20],
    ];
    for (const [px, py, pr, pa] of puffs) {
      const cx = px * w, cy = py * h, cr = pr * w;
      const rg = g.createRadialGradient(cx, cy, cr * 0.06, cx, cy, cr);
      rg.addColorStop(0.0, `rgba(242,250,255,${pa})`);
      rg.addColorStop(0.5, `rgba(232,245,252,${(pa * 0.45).toFixed(3)})`);
      rg.addColorStop(1.0, "rgba(225,242,252,0)");
      g.fillStyle = rg;
      g.beginPath();
      g.arc(cx, cy, cr, 0, PI * 2);
      g.fill();
    }
  }, { repeat: false });
  mistTex.wrapS = mistTex.wrapT = THREE.ClampToEdgeWrapping;

  // Preserve transparent texture alpha under farLayer's FOG_EXP2
  const preserveFarAlpha = (frag) => frag.replace(
    "gl_FragColor.a = 1.0 - smoothstep(0.7, 0.97, hzK);",
    "gl_FragColor.a *= (1.0 - smoothstep(0.7, 0.97, hzK));"
  );

  const uNight = { value: 0 };
  const uLipY = { value: lipY };
  const uFallH = { value: fallH };

  // ---------- Materials ----------
  const stoneMat = farLayer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.04 }), "wfStone", kU);
  const metalMat = farLayer(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.42, metalness: 0.78 }), "wfMetal", kU);

  const chanWaterMat = farLayer(new THREE.MeshLambertMaterial({
    map: chanTex, color: 0xbce4f6, transparent: true, opacity: 0.92, side: THREE.DoubleSide,
  }), "wfChanWater", kU);
  {
    const prev = chanWaterMat.onBeforeCompile;
    chanWaterMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uNight = uNight;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv.y -= uTime * 0.72;\n#endif");
      sh.fragmentShader = preserveFarAlpha(sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uNight;")
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n  gl_FragColor.rgb += vec3(0.10, 0.12, 0.14) * uNight;"));
    };
  }

  const makeFallMat = (tex, colorHex, opacity, speed, uOff, glowScale, nightRibbon) => {
    // (Claude 12-08) unlit + stronger: the lit Lambert sheet went dark against the sun and nearly vanished
    const m = farLayer(new THREE.MeshBasicMaterial({
      map: tex, color: colorHex, transparent: true, opacity: Math.min(0.9, opacity * 1.2), depthWrite: false, side: THREE.DoubleSide,
    }), "wfFallSheet", kU);
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uNight = uNight;
      sh.uniforms.uLipY = uLipY;
      sh.uniforms.uFallH = uFallH;
      sh.uniforms.uSpeed = { value: speed };
      sh.uniforms.uUOff = { value: uOff };
      sh.uniforms.uGlowScale = { value: glowScale };
      sh.uniforms.uNightRibbon = { value: nightRibbon };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uSpeed;\nuniform float uUOff;\nvarying float vWfY;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n  vWfY = position.y; // (Claude) 'transformed' does not exist yet at uv_vertex: the shader failed to compile\n#ifdef USE_MAP\n  vMapUv.x = clamp(vMapUv.x + uUOff, 0.0, 1.0);\n  vMapUv.y -= uTime * uSpeed;\n#endif");
      sh.fragmentShader = preserveFarAlpha(sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uNight;\nuniform float uLipY;\nuniform float uFallH;\nuniform float uGlowScale;\nuniform float uNightRibbon;\nvarying float vWfY;")
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          float wfDrop = clamp((uLipY - vWfY) / max(1.0, uFallH), 0.0, 1.0);
          float warmUp = pow(wfDrop, 2.2) * uGlowScale;
          vec3 calmNight = (vec3(0.56, 0.43, 0.27) * warmUp + vec3(0.18, 0.22, 0.26) * uNightRibbon) * uNight;
          gl_FragColor.rgb += calmNight;`));
    };
    return m;
  };

  const makePoolMat = (colorHex, opacity, glowBoost) => {
    const m = farLayer(new THREE.MeshLambertMaterial({
      map: poolTex, color: colorHex, transparent: true, opacity, side: THREE.DoubleSide,
    }), "wfPoolWater", kU);
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uNight = uNight;
      sh.uniforms.uGlowBoost = { value: glowBoost };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;\nvarying vec2 vPoolUv;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n  vPoolUv = uv;\n#ifdef USE_MAP\n  vMapUv.x += uTime * 0.04;\n  vMapUv.y -= uTime * 0.08;\n#endif");
      sh.fragmentShader = preserveFarAlpha(sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uNight;\nuniform float uGlowBoost;\nvarying vec2 vPoolUv;")
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          vec2 pd = (vPoolUv - vec2(0.5, 0.42)) * vec2(2.0, 2.4);
          float glowR = exp(-dot(pd, pd) * 1.45);
          gl_FragColor.rgb += vec3(0.52, 0.40, 0.24) * glowR * uNight * uGlowBoost;`));
    };
    return m;
  };
  const poolWaterMat = makePoolMat(0x52a8c8, 0.88, 0.95);

  const foamRingMat = farLayer(new THREE.MeshLambertMaterial({
    map: foamTex, color: 0xf4fbff, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide,
  }), "wfFoamRing", kU);
  {
    const prev = foamRingMat.onBeforeCompile;
    foamRingMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uTime = cityU.uTime;
      sh.uniforms.uNight = uNight;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;\nvarying float vFoamR;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n  vFoamR = uv.y;\n#ifdef USE_MAP\n  vMapUv.y = vMapUv.y * 1.75 - uTime * 0.48;\n#endif");
      sh.fragmentShader = preserveFarAlpha(sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uNight;\nvarying float vFoamR;")
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          float fEdge = 1.0 - smoothstep(0.52, 1.0, vFoamR);
          gl_FragColor.a *= fEdge;
          gl_FragColor.rgb += vec3(0.50, 0.39, 0.24) * (1.0 - vFoamR * 0.7) * uNight * 0.75;`));
    };
  }

  const mistMat = farLayer(new THREE.MeshLambertMaterial({
    map: mistTex, color: 0xeef8ff, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide,
  }), "wfMist", kU);
  {
    const prev = mistMat.onBeforeCompile;
    mistMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = uNight;
      sh.fragmentShader = preserveFarAlpha(sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uNight;")
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n  gl_FragColor.rgb += vec3(0.46, 0.36, 0.23) * uNight * 0.65;"));
    };
  }

  // ---------- Colour Palette ----------
  const stoneLight = [0.64, 0.63, 0.60];
  const stoneMid   = [0.49, 0.49, 0.47];
  const stoneDark  = [0.32, 0.34, 0.35];
  const stoneWet   = [0.22, 0.25, 0.27];
  const pathStone  = [0.70, 0.68, 0.63];
  const benchWood  = [0.54, 0.39, 0.25];

  const stoneGeo = makeGeo(true);
  const metalGeo = makeGeo(false);
  const chanWaterGeo = makeGeo(false);

  // ============================================================================
  // 1. OUTFLOW CHANNEL, DAM SPILLWAY INTAKE, CANTILEVER WEIR & LIP FOOTBRIDGE
  // ============================================================================
  const N_CH = 36;
  const rStart = rDam - 10;
  const rEnd = RG + 5.5;
  const stations = [];

  for (let i = 0; i <= N_CH; i++) {
    const f = i / N_CH;
    const r = rStart + (rEnd - rStart) * f;
    const tAxis = Math.min(0.99, r / RG);
    const blend = smoothstep(0.70, 0.94, f);
    const th = axisTh(tAxis) * (1 - blend) + thExit * blend;
    const p = polarToWorld(r, th);
    const flare = smoothstep(rLip + 2, RG, r);
    const hw = 7.0 + 9.0 * flare;
    const hC = r <= RG ? groundH(p.u, p.v) : lipY;
    const fSlope = Math.min(1, Math.max(0, (r - rDam) / (RG - rDam)));
    const targetY = lake2.level + (lipY + 0.50 - lake2.level) * Math.pow(fSlope, 0.92);
    const yW = r <= rDam
      ? lake2.level
      : (r >= RG ? lipY + 0.50 - 0.05 * ((r - RG) / 5.5) : Math.max(targetY, hC + 0.52));
    stations.push({ r, th, x: p.x, z: p.z, u: p.u, v: p.v, hw, hC, yW, arc: 0 });
  }

  for (let i = 1; i <= N_CH; i++) {
    if (stations[i].yW > stations[i - 1].yW - 0.02) stations[i].yW = stations[i - 1].yW - 0.02;
  }
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 2; i < N_CH - 2; i++) {
      const avg = (stations[i - 1].yW + stations[i].yW * 2 + stations[i + 1].yW) * 0.25;
      if (stations[i].r < RG) {
        stations[i].yW = Math.min(stations[i - 1].yW - 0.02, Math.max(avg, stations[i].hC + 0.45));
      }
    }
  }
  stations[N_CH].yW = lipY + 0.45;
  stations[N_CH - 1].yW = Math.max(stations[N_CH].yW + 0.04, Math.min(stations[N_CH - 1].yW, lipY + 0.58));

  for (let i = 0; i <= N_CH; i++) {
    const a = stations[Math.max(0, i - 1)];
    const b = stations[Math.min(N_CH, i + 1)];
    const dx = b.x - a.x, dz = b.z - a.z;
    const dl = Math.hypot(dx, dz) || 1;
    stations[i].tx = dx / dl;
    stations[i].tz = dz / dl;
    stations[i].rx = stations[i].tz;
    stations[i].rz = -stations[i].tx;
    if (i > 0) stations[i].arc = stations[i - 1].arc + Math.hypot(stations[i].x - stations[i - 1].x, stations[i].z - stations[i - 1].z);
  }

  for (let i = 0; i < N_CH; i++) {
    const s0 = stations[i], s1 = stations[i + 1];
    const pt = (st, lat, y) => [st.x + st.rx * lat, y, st.z + st.rz * lat];

    const wL0 = pt(s0, -s0.hw, s0.yW), wR0 = pt(s0, s0.hw, s0.yW);
    const wL1 = pt(s1, -s1.hw, s1.yW), wR1 = pt(s1, s1.hw, s1.yW);
    chanWaterGeo.addQuad(wL0, wR0, wR1, wL1, 0, s0.arc * 0.065, 1, s1.arc * 0.065);

    const bedDrop0 = s0.r >= RG - 2 ? 0.22 : 0.60;
    const bedDrop1 = s1.r >= RG - 2 ? 0.22 : 0.60;
    const bL0 = pt(s0, -s0.hw - 0.5, s0.yW - bedDrop0), bR0 = pt(s0, s0.hw + 0.5, s0.yW - bedDrop0);
    const bL1 = pt(s1, -s1.hw - 0.5, s1.yW - bedDrop1), bR1 = pt(s1, s1.hw + 0.5, s1.yW - bedDrop1);
    stoneGeo.addQuad(bL0, bR0, bR1, bL1, 0, 0, 1, 1, stoneWet);

    if (s1.r > RG - 1) {
      const uL0 = pt(s0, -s0.hw - 2.0, s0.yW - 1.35), uR0 = pt(s0, s0.hw + 2.0, s0.yW - 1.35);
      const uL1 = pt(s1, -s1.hw - 2.0, s1.yW - 1.05), uR1 = pt(s1, s1.hw + 2.0, s1.yW - 1.05);
      stoneGeo.addQuad(uR0, uL0, uL1, uR1, 0, 0, 1, 1, stoneDark);
    }

    const wallT0 = 2.1, wallT1 = 2.1;
    const lipTaper0 = 1 - smoothstep(RG - 14, RG + 3, s0.r) * 0.62;
    const lipTaper1 = 1 - smoothstep(RG - 14, RG + 3, s1.r) * 0.62;
    const crest0 = s0.yW + 1.15 * lipTaper0;
    const crest1 = s1.yW + 1.15 * lipTaper1;
    const foot0 = s0.r >= RG ? s0.yW - 1.35 : Math.min(s0.hC, s0.yW) - 4.2;
    const foot1 = s1.r >= RG ? s1.yW - 1.05 : Math.min(s1.hC, s1.yW) - 4.2;

    for (const side of [-1, 1]) {
      const in0 = side * s0.hw, out0 = side * (s0.hw + wallT0);
      const in1 = side * s1.hw, out1 = side * (s1.hw + wallT1);
      const tIn0 = pt(s0, in0, crest0),  tOut0 = pt(s0, out0, crest0);
      const tIn1 = pt(s1, in1, crest1),  tOut1 = pt(s1, out1, crest1);
      const bIn0 = pt(s0, in0, s0.yW - bedDrop0), bIn1 = pt(s1, in1, s1.yW - bedDrop1);
      const fOut0 = pt(s0, out0 + side * 0.8, foot0), fOut1 = pt(s1, out1 + side * 0.8, foot1);
      if (side > 0) {
        stoneGeo.addQuad(tIn0, tOut0, tOut1, tIn1, 0, 0, 1, 1, stoneLight);
        stoneGeo.addQuad(bIn0, tIn0, tIn1, bIn1, 0, 0, 1, 1, stoneWet, stoneMid, stoneMid, stoneWet);
        stoneGeo.addQuad(tOut0, fOut0, fOut1, tOut1, 0, 0, 1, 1, stoneMid, stoneDark, stoneDark, stoneMid);
      } else {
        stoneGeo.addQuad(tOut0, tIn0, tIn1, tOut1, 0, 0, 1, 1, stoneLight);
        stoneGeo.addQuad(tIn0, bIn0, bIn1, tIn1, 0, 0, 1, 1, stoneMid, stoneWet, stoneWet, stoneMid);
        stoneGeo.addQuad(fOut0, tOut0, tOut1, fOut1, 0, 0, 1, 1, stoneDark, stoneMid, stoneMid, stoneDark);
      }
    }
  }

  // Weir nose cap, rail-gap end piers, support corbels
  {
    const sEnd = stations[N_CH];
    const ptE = (lat, y) => [sEnd.x + sEnd.rx * lat, y, sEnd.z + sEnd.rz * lat];
    stoneGeo.addQuad(
      ptE(-sEnd.hw - 2.1, sEnd.yW - 1.05), ptE(sEnd.hw + 2.1, sEnd.yW - 1.05),
      ptE(sEnd.hw + 2.1, sEnd.yW - 0.18),  ptE(-sEnd.hw - 2.1, sEnd.yW - 0.18),
      0, 0, 1, 1, stoneDark
    );
    for (const side of [-1, 1]) {
      const pPost = polarToWorld(RG - 0.5, thExit + (side * 19.0 / RG) / DEG);
      stoneGeo.addOrientedBox(pPost.x, lipY + 0.65, pPost.z, 0.55, 0.72, 0.65, sEnd.tx, sEnd.tz, stoneLight);
      metalGeo.addOrientedBox(pPost.x, lipY + 1.42, pPost.z, 0.34, 0.08, 0.38, sEnd.tx, sEnd.tz);
    }
    for (let k = 0; k < 6; k++) {
      const lat = -14.5 + (k / 5) * 29.0;
      const pBase = polarToWorld(RG + 2.2, thExit + (lat / RG) / DEG);
      stoneGeo.addOrientedBox(pBase.x, lipY - 2.4, pBase.z, 0.55, 2.2, 2.8, sEnd.tx, sEnd.tz, stoneDark);
      const pLow = polarToWorld(RG + 0.8, thExit + (lat / RG) / DEG);
      stoneGeo.addOrientedBox(pLow.x, lipY - 5.2, pLow.z, 0.48, 2.0, 1.3, sEnd.tx, sEnd.tz, stoneDark);
    }
  }

  // Flared stone wing-walls at the dam spillway intake
  {
    const sDam = stations[3] || stations[0];
    const damTop = Math.max(lake2.crest + 0.35, sDam.yW + 2.35);
    for (const side of [-1, 1]) {
      const cx = sDam.x + sDam.rx * (side * 12.2);
      const cz = sDam.z + sDam.rz * (side * 12.2);
      stoneGeo.addOrientedBox(cx, (damTop + sDam.yW - 3.5) * 0.5, cz, 5.6, (damTop - (sDam.yW - 3.5)) * 0.5, 4.2, sDam.tx, sDam.tz, stoneMid, stoneLight);
    }
  }

  // ---------- Arched lip-path footbridge (r = rLip) ----------
  {
    let stBr = stations[0];
    let bestDr = 1e9;
    for (const st of stations) {
      const dr = Math.abs(st.r - rLip);
      if (dr < bestDr) { bestDr = dr; stBr = st; }
    }
    const brSpanHalf = 23.0;
    const brSegs = 20;
    const brHalfW = 2.35;
    const pEndL = polarToWorld(rLip, stBr.th - (brSpanHalf / rLip) / DEG);
    const pEndR = polarToWorld(rLip, stBr.th + (brSpanHalf / rLip) / DEG);
    const yEndL = groundH(pEndL.u, pEndL.v) + 0.16;
    const yEndR = groundH(pEndR.u, pEndR.v) + 0.16;
    const yCrown = Math.max(stBr.yW + 2.75, Math.max(yEndL, yEndR) + 2.2);

    const brPts = [];
    for (let i = 0; i <= brSegs; i++) {
      const f = i / brSegs;
      const dArc = -brSpanHalf + f * brSpanHalf * 2;
      const thB = stBr.th + (dArc / rLip) / DEG;
      const pIn = polarToWorld(rLip - brHalfW, thB);
      const pOut = polarToWorld(rLip + brHalfW, thB);
      const yLinear = yEndL + (yEndR - yEndL) * f;
      const arch = 0.5 * (1 - Math.cos(PI * 2 * f));
      const yDeck = yLinear + (yCrown - yLinear) * arch;
      const thick = 0.42 + 0.28 * (1 - arch);
      brPts.push({ pIn, pOut, yDeck, yBot: yDeck - thick, dArc });
    }

    for (let i = 0; i < brSegs; i++) {
      const a = brPts[i], b = brPts[i + 1];
      const inT0 = [a.pIn.x, a.yDeck, a.pIn.z],   outT0 = [a.pOut.x, a.yDeck, a.pOut.z];
      const inT1 = [b.pIn.x, b.yDeck, b.pIn.z],   outT1 = [b.pOut.x, b.yDeck, b.pOut.z];
      const inB0 = [a.pIn.x, a.yBot, a.pIn.z],    outB0 = [a.pOut.x, a.yBot, a.pOut.z];
      const inB1 = [b.pIn.x, b.yBot, b.pIn.z],    outB1 = [b.pOut.x, b.yBot, b.pOut.z];
      stoneGeo.addQuad(inT0, outT0, outT1, inT1, 0, 0, 1, 1, pathStone);
      stoneGeo.addQuad(outB0, inB0, inB1, outB1, 0, 0, 1, 1, stoneDark);
      stoneGeo.addQuad(outB0, outB1, outT1, outT0, 0, 0, 1, 1, stoneMid, stoneMid, stoneLight, stoneLight);
      stoneGeo.addQuad(inT0, inT1, inB1, inB0, 0, 0, 1, 1, stoneLight, stoneLight, stoneMid, stoneMid);
      const kH = 0.36, rH = 1.05;
      stoneGeo.addQuad(
        [a.pOut.x, a.yDeck, a.pOut.z], [b.pOut.x, b.yDeck, b.pOut.z],
        [b.pOut.x, b.yDeck + kH, b.pOut.z], [a.pOut.x, a.yDeck + kH, a.pOut.z],
        0, 0, 1, 1, stoneLight
      );
      stoneGeo.addQuad(
        [b.pIn.x, b.yDeck, b.pIn.z], [a.pIn.x, a.yDeck, a.pIn.z],
        [a.pIn.x, a.yDeck + kH, a.pIn.z], [b.pIn.x, b.yDeck + kH, b.pIn.z],
        0, 0, 1, 1, stoneLight
      );
      const mxO = (a.pOut.x + b.pOut.x) * 0.5, mzO = (a.pOut.z + b.pOut.z) * 0.5;
      const mxI = (a.pIn.x + b.pIn.x) * 0.5,   mzI = (a.pIn.z + b.pIn.z) * 0.5;
      const dxO = b.pOut.x - a.pOut.x, dzO = b.pOut.z - a.pOut.z;
      const segL = Math.hypot(dxO, dzO) * 0.52;
      const my = (a.yDeck + b.yDeck) * 0.5 + rH;
      metalGeo.addOrientedBox(mxO, my, mzO, 0.06, 0.05, segL, dxO, dzO);
      metalGeo.addOrientedBox(mxI, my, mzI, 0.06, 0.05, segL, dxO, dzO);
      if (i % 2 === 0 || i === brSegs - 1) {
        metalGeo.addOrientedBox(a.pOut.x, a.yDeck + rH * 0.5, a.pOut.z, 0.05, rH * 0.5, 0.05, dxO, dzO);
        metalGeo.addOrientedBox(a.pIn.x, a.yDeck + rH * 0.5, a.pIn.z, 0.05, rH * 0.5, 0.05, dxO, dzO);
      }
    }
    for (const side of [-1, 1]) {
      const pAb = polarToWorld(rLip, stBr.th + (side * 10.5 / rLip) / DEG);
      const yTop = stBr.yW + 1.85;
      stoneGeo.addOrientedBox(pAb.x, yTop - 3.2, pAb.z, brHalfW + 0.3, 3.2, 2.2, stBr.tx, stBr.tz, stoneMid);
    }
  }

  // ============================================================================
  // 2 & 3. CURLING LIP + 150 m FALLING WATER SHEETS (4 LAYERED CURVED CARDS)
  // ============================================================================
  const evalFallR = (u) => RG + 5.5 + 15.0 * Math.tanh(2.55 * Math.sqrt(u));
  const evalFallY = (u) => (lipY + 0.45) - u * (fallH + 0.20);
  const evalFallHW = (u) => 16.0 + 4.0 * Math.pow(u, 0.70);

  const U_STOPS = [0.000, 0.003, 0.008, 0.015, 0.025, 0.040, 0.065, 0.10, 0.16, 0.24, 0.34, 0.46, 0.58, 0.70, 0.82, 0.92, 1.00];
  const U_FAR = [0.00, 0.025, 0.08, 0.22, 0.44, 0.68, 0.86, 1.00];

  const buildFallSheetGeo = (uStops, nHoriz, rOff, wScale, waveAmp, wavePhase) => {
    const g = makeGeo(false);
    const rows = uStops.length;
    const cols = nHoriz + 1;
    const arcV = new Float32Array(rows);
    for (let i = 1; i < rows; i++) {
      const r0 = evalFallR(uStops[i - 1]), y0 = evalFallY(uStops[i - 1]);
      const r1 = evalFallR(uStops[i]),     y1 = evalFallY(uStops[i]);
      arcV[i] = arcV[i - 1] + Math.hypot(r1 - r0, y1 - y0);
    }
    for (let i = 0; i < rows; i++) {
      const u = uStops[i];
      const y = evalFallY(u);
      const thicken = 0.25 + 0.75 * Math.sqrt(u);
      const rBase = evalFallR(u) + rOff * thicken;
      const hw = evalFallHW(u) * wScale;
      const vCoord = arcV[i] * 0.022;
      for (let j = 0; j < cols; j++) {
        const s = j / nHoriz;
        const lat = (s - 0.5) * 2 * hw;
        const ripple = waveAmp * Math.sin(s * PI * 3.0 + u * 5.2 + wavePhase) * Math.sin(s * PI) * Math.sqrt(u);
        const r = rBase + ripple;
        const th = thExit + (lat / r) / DEG;
        const p = polarToWorld(r, th);
        const nr = Math.hypot(p.x, p.z) || 1;
        g.pushV(p.x, y, p.z, p.x / nr, 0.18 * (1 - u), p.z / nr, s, vCoord);
      }
    }
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < nHoriz; j++) {
        const a = i * cols + j, b = a + 1, c = a + cols + 1, d = a + cols;
        g.addTri(a, b, c);
        g.addTri(a, c, d);
      }
    }
    return g.finish();
  };

  const fallSpecs = [
    { tex: fallCoreTex, col: 0x6eaed0, op: 0.64, spd: 0.56, rOff: -1.10, wSc: 0.92, uOff: -0.02, wave: 0.35, ph: 0.4, glow: 0.55 },
    { tex: fallCoreTex, col: 0x9bd2ea, op: 0.56, spd: 0.84, rOff: -0.35, wSc: 0.98, uOff:  0.02, wave: 0.45, ph: 1.7, glow: 0.72 },
    { tex: fallFoamTex, col: 0xcbeaf7, op: 0.50, spd: 1.16, rOff:  0.35, wSc: 1.03, uOff: -0.01, wave: 0.55, ph: 3.1, glow: 0.88 },
    { tex: fallFoamTex, col: 0xf0f9ff, op: 0.44, spd: 1.48, rOff:  1.10, wSc: 1.08, uOff:  0.01, wave: 0.65, ph: 4.8, glow: 1.00 },
  ];

  // ============================================================================
  // 4. PROMENADE POOL (OUTER HALF), FLUSH INNER DECK, FOAM, MIST & BENCHES
  // ============================================================================
  const poolArcHalf = 36.0;
  const rPoolIn = RG + 14.2;
  const rPoolOut = RG + PROM_W - 0.4;
  const yPoolFloor = yProm + 0.06;
  const yPoolWater = yProm + 0.42;
  const yPoolRim = yProm + 0.66;
  const N_POOL = 24;

  const poolWaterGeo = makeGeo(false);
  const foamRingGeo = makeGeo(false);

  {
    const rimW = 0.88;
    const pRing = (r, dArc) => polarToWorld(r, thExit + (dArc / r) / DEG);

    for (let i = 0; i < N_POOL; i++) {
      const f0 = i / N_POOL, f1 = (i + 1) / N_POOL;
      const d0 = -poolArcHalf + f0 * poolArcHalf * 2;
      const d1 = -poolArcHalf + f1 * poolArcHalf * 2;
      const flI0 = pRing(rPoolIn + rimW, d0), flO0 = pRing(rPoolOut - rimW, d0);
      const flI1 = pRing(rPoolIn + rimW, d1), flO1 = pRing(rPoolOut - rimW, d1);
      stoneGeo.addQuad(
        [flI0.x, yPoolFloor, flI0.z], [flO0.x, yPoolFloor, flO0.z],
        [flO1.x, yPoolFloor, flO1.z], [flI1.x, yPoolFloor, flI1.z],
        0, 0, 1, 1, stoneWet
      );
      poolWaterGeo.addQuad(
        [flI0.x, yPoolWater, flI0.z], [flO0.x, yPoolWater, flO0.z],
        [flO1.x, yPoolWater, flO1.z], [flI1.x, yPoolWater, flI1.z],
        f0, 0, f1, 1
      );
      for (const [rA, rB] of [[rPoolIn, rPoolIn + rimW], [rPoolOut - rimW, rPoolOut]]) {
        const a0 = pRing(rA, d0), b0 = pRing(rB, d0);
        const a1 = pRing(rA, d1), b1 = pRing(rB, d1);
        stoneGeo.addQuad([a0.x, yPoolRim, a0.z], [b0.x, yPoolRim, b0.z], [b1.x, yPoolRim, b1.z], [a1.x, yPoolRim, a1.z], 0, 0, 1, 1, stoneLight);
        stoneGeo.addQuad([a0.x, yProm, a0.z], [a0.x, yPoolRim, a0.z], [a1.x, yPoolRim, a1.z], [a1.x, yProm, a1.z], 0, 0, 1, 1, stoneMid);
        stoneGeo.addQuad([b0.x, yPoolRim, b0.z], [b0.x, yProm, b0.z], [b1.x, yProm, b1.z], [b1.x, yPoolRim, b1.z], 0, 0, 1, 1, stoneMid);
      }
      const k0 = pRing(rPoolIn - 0.85, d0), k1 = pRing(rPoolIn - 0.85, d1);
      const ki0 = pRing(rPoolIn, d0),       ki1 = pRing(rPoolIn, d1);
      stoneGeo.addQuad(
        [k0.x, yProm + 0.04, k0.z], [ki0.x, yProm + 0.04, ki0.z],
        [ki1.x, yProm + 0.04, ki1.z], [k1.x, yProm + 0.04, k1.z],
        0, 0, 1, 1, pathStone
      );
      const m0 = pRing(rPoolIn + 0.16, d0), m1 = pRing(rPoolIn + 0.16, d1);
      const dx = m1.x - m0.x, dz = m1.z - m0.z;
      const segL = Math.hypot(dx, dz) * 0.52;
      metalGeo.addOrientedBox((m0.x + m1.x) * 0.5, yPoolRim + 0.46, (m0.z + m1.z) * 0.5, 0.045, 0.04, segL, dx, dz);
      if (i % 2 === 0 || i === N_POOL - 1) {
        metalGeo.addOrientedBox(m0.x, yPoolRim + 0.23, m0.z, 0.04, 0.23, 0.04, dx, dz);
      }
    }

    for (const side of [-1, 1]) {
      const dEnd = side * poolArcHalf;
      const pA = pRing(rPoolIn, dEnd), pB = pRing(rPoolOut, dEnd);
      const tx = pB.x - pA.x, tz = pB.z - pA.z;
      const len = Math.hypot(tx, tz);
      stoneGeo.addOrientedBox(
        (pA.x + pB.x) * 0.5, (yProm + yPoolRim) * 0.5, (pA.z + pB.z) * 0.5,
        rimW * 0.5, (yPoolRim - yProm) * 0.5, len * 0.5, tx, tz, stoneMid, stoneLight
      );
      stoneGeo.addOrientedBox(pA.x, yProm + 0.55, pA.z, 0.55, 0.55, 0.55, tx, tz, stoneLight);
      metalGeo.addOrientedBox(pA.x, yProm + 1.14, pA.z, 0.36, 0.05, 0.36, tx, tz);
    }

    const benchArcs = [-26, -16, -6, 6, 16, 26];
    for (const ba of benchArcs) {
      const pB = pRing(rPoolIn + 0.45, ba);
      const pOut = pRing(rPoolIn + 2.5, ba);
      const fx = pOut.x - pB.x, fz = pOut.z - pB.z;
      stoneGeo.addOrientedBox(pB.x, yPoolRim + 0.24, pB.z, 1.35, 0.06, 0.34, fx, fz, benchWood);
      stoneGeo.addOrientedBox(pB.x, yPoolRim + 0.10, pB.z, 1.10, 0.10, 0.26, fx, fz, stoneMid);
      const fl = Math.hypot(fx, fz) || 1;
      const bx = pB.x - (fx / fl) * 0.30, bz = pB.z - (fz / fl) * 0.30;
      stoneGeo.addOrientedBox(bx, yPoolRim + 0.48, bz, 1.35, 0.22, 0.06, fx, fz, benchWood);
    }

    const nFoamSegs = 36, nFoamRings = 5;
    const rImp = evalFallR(1.0);
    const rxIn = 1.6, ryIn = 18.5;
    const rxOut = 6.2, ryOut = 31.5;
    const cols = nFoamSegs + 1;
    for (let rIdx = 0; rIdx <= nFoamRings; rIdx++) {
      const rv = rIdx / nFoamRings;
      const radR = rxIn + (rxOut - rxIn) * rv;
      const radA = ryIn + (ryOut - ryIn) * rv;
      for (let sIdx = 0; sIdx <= nFoamSegs; sIdx++) {
        const ang = (sIdx / nFoamSegs) * PI * 2;
        const rr = Math.min(rPoolOut - 0.9, Math.max(rPoolIn + 0.9, rImp + Math.cos(ang) * radR));
        const dA = Math.sin(ang) * radA;
        const p = pRing(rr, dA);
        foamRingGeo.pushV(p.x, yPoolWater + 0.04 + 0.05 * (1 - rv), p.z, 0, 1, 0, (sIdx / nFoamSegs) * 4.0, rv);
      }
    }
    for (let rIdx = 0; rIdx < nFoamRings; rIdx++) {
      for (let sIdx = 0; sIdx < nFoamSegs; sIdx++) {
        const a = rIdx * cols + sIdx, b = a + 1, c = a + cols + 1, d = a + cols;
        foamRingGeo.addTri(a, b, c);
        foamRingGeo.addTri(a, c, d);
      }
    }
  }

  // ---------- 3 soft mist billboards (1 instanced draw call) ----------
  const mistSpecs = [
    { rOff: 19.6, dArc:   0.0, yOff: 13.5, w: 34, h: 28, bobFreq: 0.42, pulseFreq: 0.31, phase: 0.2 },
    { rOff: 20.4, dArc: -16.5, yOff: 11.2, w: 28, h: 24, bobFreq: 0.37, pulseFreq: 0.27, phase: 2.3 },
    { rOff: 20.4, dArc:  16.5, yOff: 11.2, w: 28, h: 24, bobFreq: 0.45, pulseFreq: 0.29, phase: 4.5 },
  ];
  const mistDefs = mistSpecs.map((ms) => {
    const r = RG + ms.rOff;
    const p = polarToWorld(r, thExit + (ms.dArc / r) / DEG);
    return { x: p.x, y: yProm + ms.yOff, z: p.z, w: ms.w, h: ms.h, bobFreq: ms.bobFreq, pulseFreq: ms.pulseFreq, phase: ms.phase };
  });
  const mistGeo = new THREE.PlaneGeometry(1, 1);
  const mistIM = new THREE.InstancedMesh(mistGeo, mistMat, mistDefs.length);
  const mistDummy = new THREE.Object3D();
  for (let i = 0; i < mistDefs.length; i++) {
    const m = mistDefs[i];
    mistDummy.position.set(m.x, m.y, m.z);
    mistDummy.rotation.set(0, 0, 0);
    mistDummy.scale.set(m.w, m.h, 1);
    mistDummy.updateMatrix();
    mistIM.setMatrixAt(i, mistDummy.matrix);
  }
  mistIM.instanceMatrix.needsUpdate = true;
  mistIM.computeBoundingSphere();
  mistIM.renderOrder = 7;

  // ============================================================================
  // 5. FAR VERSION (> ~3 km: 1 card + 1 pool disc)
  // ============================================================================
  const farFallGeo = buildFallSheetGeo(U_FAR, 3, 0.0, 1.0, 0.0, 0.0);
  const farFallMat = makeFallMat(fallCoreTex, 0xd8effa, 0.72, 0.85, 0.0, 0.70, 0.85);
  const farFallMesh = new THREE.Mesh(farFallGeo, farFallMat);
  farFallMesh.renderOrder = 3;

  const farPoolGeo = makeGeo(false);
  {
    const nFarDisc = 16;
    const rCenter = evalFallR(1.0);
    const pC = polarToWorld(rCenter, thExit);
    const cIdx = farPoolGeo.pushV(pC.x, yPoolWater + 0.10, pC.z, 0, 1, 0, 0.5, 0.5);
    for (let i = 0; i <= nFarDisc; i++) {
      const a = (i / nFarDisc) * PI * 2;
      const rr = rCenter + Math.cos(a) * 6.8;
      const dA = Math.sin(a) * 34.0;
      const p = polarToWorld(rr, thExit + (dA / rr) / DEG);
      farPoolGeo.pushV(p.x, yPoolWater + 0.08, p.z, 0, 1, 0, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a));
    }
    for (let i = 1; i <= nFarDisc; i++) farPoolGeo.addTri(cIdx, cIdx + i, cIdx + i + 1);
  }
  const farPoolMat = makePoolMat(0xccebf8, 0.86, 0.85);
  const farPoolMesh = new THREE.Mesh(farPoolGeo.finish(), farPoolMat);
  farPoolMesh.renderOrder = 2;

  // ============================================================================
  // Scene graph (both groups visible at build so the title-screen warm-up compiles everything)
  // ============================================================================
  const wfRoot = new THREE.Group();
  wfRoot.name = "skyCityWaterfall";
  const nearGroup = new THREE.Group();
  nearGroup.name = "skyCityWaterfallNear";
  const farGroup = new THREE.Group();
  farGroup.name = "skyCityWaterfallFar";

  const stoneMesh = new THREE.Mesh(stoneGeo.finish(), stoneMat);
  const metalMesh = new THREE.Mesh(metalGeo.finish(), metalMat);
  const chanWaterMesh = new THREE.Mesh(chanWaterGeo.finish(), chanWaterMat);
  chanWaterMesh.renderOrder = 1;
  const poolWaterMesh = new THREE.Mesh(poolWaterGeo.finish(), poolWaterMat);
  poolWaterMesh.renderOrder = 1;
  const foamRingMesh = new THREE.Mesh(foamRingGeo.finish(), foamRingMat);
  foamRingMesh.renderOrder = 2;

  nearGroup.add(stoneMesh, metalMesh, chanWaterMesh, poolWaterMesh, foamRingMesh, mistIM);

  for (let k = 0; k < fallSpecs.length; k++) {
    const fs = fallSpecs[k];
    const geo = buildFallSheetGeo(U_STOPS, 12, fs.rOff, fs.wSc, fs.wave, fs.ph);
    const mat = makeFallMat(fs.tex, fs.col, fs.op, fs.spd, fs.uOff, fs.glow, 0.25);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 3 + k;
    nearGroup.add(mesh);
  }

  farGroup.add(farFallMesh, farPoolMesh);
  wfRoot.add(nearGroup, farGroup);
  root.add(wfRoot);

  let isFar = false;
  let initialized = false;
  const farOutSq = (lodFarD + 75) * (lodFarD + 75);
  const farInSq = (lodFarD - 75) * (lodFarD - 75);

  const update = (t, nightK, sunDir, cx, cy, cz, far) => {
    uNight.value = nightK;
    const dx = cx - wfMidX, dy = cy - wfMidY, dz = cz - wfMidZ;
    const dSq = dx * dx + dy * dy + dz * dz;
    const wantFar = far || (isFar ? dSq > farInSq : dSq > farOutSq);
    if (!initialized || wantFar !== isFar) {
      isFar = wantFar;
      initialized = true;
      nearGroup.visible = !isFar;
      farGroup.visible = isFar;
    }
    if (!isFar) {
      for (let i = 0; i < mistDefs.length; i++) {
        const m = mistDefs[i];
        const bob = Math.sin(t * m.bobFreq + m.phase) * 1.4;
        const pulse = 1.0 + 0.06 * Math.sin(t * m.pulseFreq + m.phase * 1.7);
        mistDummy.position.set(m.x, m.y + bob, m.z);
        mistDummy.rotation.set(0, Math.atan2(cx - m.x, cz - m.z), 0);
        mistDummy.scale.set(m.w * pulse, m.h * pulse, 1);
        mistDummy.updateMatrix();
        mistIM.setMatrixAt(i, mistDummy.matrix);
      }
      mistIM.instanceMatrix.needsUpdate = true;
    }
  };

  return { update, wfRoot, nearGroup, farGroup };
}
