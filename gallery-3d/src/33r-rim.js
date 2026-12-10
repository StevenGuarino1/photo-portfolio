// ============================================================================
// 33r-rim.js — Sky City v2: The Rim
// Wall of homes under the lip, bulging glass dome canopy with lightweight
// tapered iron shell (64 meridian ribs + 3 compression rings + warm night
// joint nodes), ring promenade, 32 recessed plazas & wall-sunk lift cores,
// slimmed wall-line airlock gate + approach lights, industry + cooling gill
// ring, chunky machinery band, and integrated far LOD (> 3 km) + chunked
// near detail pool (< 650 m).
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
  const N_SECTORS = 32;           // 32 plazas & wall-sunk lift cores
  const SEC_STEP = PI2 / N_SECTORS;
  const AIR_HALF_W = 12.0;        // slimmed airlock gate set into wall line (24 m wide)
  const N_RIBS = 64;              // 2x former fin count: light tapered iron shell ribs
  const RIB_STEP = PI2 / N_RIBS;
  const RING_S = [0.36, 0.64, 0.85]; // 3 compression rings partway down (topmost lowered from s=0)
  const RING_STOPS = [0.0, 0.36, 0.64, 0.85, 1.0];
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

  // ---------- Unified Valley Lookout & Waterfall Gap Angles ----------
  const vSign = (P.x * D.y - P.y * D.x) >= 0 ? 1 : -1;
  const valLook = [[2, 7, 0.4], [168, 6, 2.1], [266, 5, 4.0]];
  const valleyAngles = [];
  for (let vi = 0; vi < valLook.length; vi++) {
    const [a0, ma, ph] = valLook[vi];
    // (Round 34) valley 2's gap is centred on the waterfall spillway axis (t = 0.99)
    const th = vi === 2 && C.land ? C.land.valleyAxisTh(2, 0.99) : a0 + ma * Math.sin(2.6 * PI * 0.986 + ph);
    let ag = (((88 - th) % 360) + 360) % 360 * (PI / 180);
    if (vSign < 0) ag = (PI2 - ag) % PI2;
    valleyAngles.push(ag);
  }
  const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  // ---------- Seeded Architectural Accent Palette (smoothly blended, no fin seams) ----------
  const BASE_PALETTE = [
    0xc47a5a, 0x6b8f71, 0x5c7d99, 0xc7a258, 0xa86f7c, 0x5f8f8b, 0x9c8b68, 0x7b7fa8,
    0xb5845e, 0x72966a, 0x6886a6, 0xb89660, 0x997080, 0x619184, 0x8f886b, 0x827aa3,
  ];
  const secColors = [];
  {
    const rPal = rng(2901);
    const tmp = new THREE.Color();
    for (let i = 0; i < N_SECTORS; i++) {
      tmp.setHex(BASE_PALETTE[(i + Math.floor(rPal() * 3)) % BASE_PALETTE.length]);
      tmp.offsetHSL((rPal() - 0.5) * 0.03, (rPal() - 0.5) * 0.06, (rPal() - 0.5) * 0.05);
      secColors.push(tmp.clone());
    }
  }
  const secTexData = new Uint8Array(N_SECTORS * 4);
  for (let i = 0; i < N_SECTORS; i++) {
    secTexData[i * 4 + 0] = Math.round(secColors[i].r * 255);
    secTexData[i * 4 + 1] = Math.round(secColors[i].g * 255);
    secTexData[i * 4 + 2] = Math.round(secColors[i].b * 255);
    secTexData[i * 4 + 3] = 255;
  }
  const secTex = new THREE.DataTexture(secTexData, N_SECTORS, 1, THREE.RGBAFormat);
  secTex.wrapS = THREE.RepeatWrapping;
  secTex.magFilter = THREE.LinearFilter;
  secTex.minFilter = THREE.LinearFilter;
  secTex.needsUpdate = true;

  // ---------- Canopy Profile Curve (cubic Bezier, vertical tangent at RG+45, yEq -> RG+30, yProm) ----------
  const evalCanopy = (s) => {
    const u = 1 - s, u2 = u * u, s2 = s * s;
    const rOff = u2 * u * 45 + 3 * u2 * s * 45 + 3 * u * s2 * 41 + s2 * s * PROM_W;
    const y = u2 * u * yEq + 3 * u2 * s * (yEq - 42) + 3 * u * s2 * (yProm + 32) + s2 * s * yProm;
    return [RG + rOff, y];
  };
  // Exact curve position + inward unit normal (pointing into the dome interior)
  const evalCanopyFrame = (s) => {
    const [r, y] = evalCanopy(s);
    const u = 1 - s, u2 = u * u, s2 = s * s;
    const dr = 6 * u * s * (41 - 45) + 3 * s2 * (PROM_W - 41);
    const dy = 3 * u2 * (-42) + 6 * u * s * ((yProm + 32) - (yEq - 42)) + 3 * s2 * (-32);
    const len = Math.hypot(dr, dy) || 1;
    // dy < 0 everywhere; outward normal is (-dy, dr)/len, so inward normal is (dy, -dr)/len
    return [r, y, dy / len, -dr / len];
  };
  // Sample canopy with exact vertices on every horizontal compression ring (RING_S)
  // Entry: [r, y, arcLen, ringV (0..4, integer at every ring), s]
  const sampleCanopyTiered = (subsPerTier) => {
    const pts = [];
    let arcLen = 0;
    for (let t = 0; t < RING_STOPS.length - 1; t++) {
      const sA = RING_STOPS[t], sB = RING_STOPS[t + 1];
      const startJ = t === 0 ? 0 : 1;
      for (let j = startJ; j <= subsPerTier; j++) {
        const f = j / subsPerTier;
        const s = sA + (sB - sA) * f;
        const [r, y] = evalCanopy(s);
        if (pts.length > 0) arcLen += Math.hypot(r - pts[pts.length - 1][0], y - pts[pts.length - 1][1]);
        pts.push([r, y, arcLen, t + f, s]);
      }
    }
    return pts;
  };
  const CANOPY_MID = sampleCanopyTiered(4); // 16 segments, exact stops on compression rings
  const CANOPY_FAR = sampleCanopyTiered(2); // 8 segments, exact stops on compression rings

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
    const addBand = (r0, y0, r1, y1, segs, aStart = 0, aEnd = PI2, invert = false, v0 = 0, v1 = 1, e4 = [0, 0, 0, 0], uFn = null) => {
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
        const u = uFn ? uFn(a) : (a * RG) / 10.0;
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
  // 1. RIM-HOME WALL SHADER + GEOMETRY (Far + Mid with 3D Sky Streets, Plazas & Sunk Lift Bays)
  // ============================================================================
  const rimWallMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.78, metalness: 0.08,
  }), "rimWallBase", kU);
  {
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
            // Smoothly filtered architectural accent palette (no hard seams at removed fin angles)
            vec3 secCol = texture2D(uSecTex, vec2(ang / 6.2831853, 0.5)).rgb;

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
            totalEmissiveRadiance += em;
          }`);
    };
    rimWallMat.customProgramCacheKey = () => "rimWallShader";
  }

  // Far rim wall: 160-segment cylinder covering yProm..yTop (320 tris, 1 DC)
  {
    const b = makeBuilder();
    b.addBand(RG, yProm, RG, yTop, 160, 0, PI2, false, 0, 1);
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, farGroup);
  }

  // Mid/Near upper rim wall: 3 real 4 m recessed sky streets + 32 recessed lift alcoves sunk into wall face
  {
    const b = makeBuilder();
    const prof = [[RG, yProm + PLAZA_H]];
    for (const sf of SKY_FLOORS) {
      const y0 = yProm + sf * FLOOR_H;
      const y1 = y0 + FLOOR_H;
      if (y1 < yTop - 2) {
        prof.push([RG, y0], [RG - 4.0, y0], [RG - 4.0, y1], [RG, y1]);
      }
    }
    prof.push([RG, yTop]);

    const rLiftBack = RG - 7.5;
    const liftHalfA = 4.4 / RG; // 8.8 m wide vertical lift alcove sunk into wall face
    for (let i = 0; i < N_SECTORS; i++) {
      const aSec = i * SEC_STEP;
      const a0 = aSec - liftHalfA;
      const a1 = aSec + liftHalfA;
      const aNext0 = (i + 1) * SEC_STEP - liftHalfA;

      // Sunk lift alcove back wall + top cap at yTop
      b.addBand(rLiftBack, yProm + PLAZA_H, rLiftBack, yTop, 1, a0, a1, false, 0, 1);
      b.addBand(RG, yTop, rLiftBack, yTop, 1, a0, a1, false, 0, 1);

      // Side return walls closing the lift alcove cleanly along every vertical wall & sky-street segment
      for (let k = 0; k < prof.length - 1; k++) {
        const rA = prof[k][0], yA = prof[k][1];
        const rB = prof[k + 1][0], yB = prof[k + 1][1];
        if (Math.abs(yB - yA) > 0.01) {
          b.addQuad(ptAt(rA, yA, a0), ptAt(rLiftBack, yA, a0), ptAt(rLiftBack, yB, a0), ptAt(rA, yB, a0));
          b.addQuad(ptAt(rLiftBack, yA, a1), ptAt(rA, yA, a1), ptAt(rA, yB, a1), ptAt(rLiftBack, yB, a1));
        }
        // Continuous outer home wall & sky streets between recessed lift bays
        b.addBand(rA, yA, rB, yB, 11, a1, aNext0, false, 0, 1);
      }
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }

  // Mid/Near bottom 3 floors with 32 real 20 m recessed plazas (±80 m at each sector angle)
  {
    const b = makeBuilder();
    const y0 = yProm, y1 = yProm + PLAZA_H;
    const rIn = RG - 20.0;
    const pHalfA = 80.0 / RG; // ±80 m either side of each plaza angle
    for (let i = 0; i < N_SECTORS; i++) {
      const aSec = i * SEC_STEP;
      const a0 = aSec - pHalfA;
      const a1 = aSec + pHalfA;
      const aNext0 = (i + 1) * SEC_STEP - pHalfA;
      // Recessed plaza back wall at r = RG - 20 (6 segments)
      b.addBand(rIn, y0, rIn, y1, 6, a0, a1, false);
      // Plaza floor slab at y0 (upward normal: from RG inward to rIn)
      b.addBand(RG, y0, rIn, y0, 6, a0, a1, false);
      // Plaza ceiling soffit at y1 (downward normal: from rIn outward to RG)
      b.addBand(rIn, y1, RG, y1, 6, a0, a1, false);
      // Side return walls at a0 (faces +tan) and a1 (faces -tan)
      b.addQuad(ptAt(RG, y0, a0), ptAt(rIn, y0, a0), ptAt(rIn, y1, a0), ptAt(RG, y1, a0));
      b.addQuad(ptAt(rIn, y0, a1), ptAt(RG, y0, a1), ptAt(RG, y1, a1), ptAt(rIn, y1, a1));
      // Normal outer shopfront wall between plazas at r = RG (10 segments)
      b.addBand(RG, y0, RG, y1, 10, a1, aNext0, false);
    }
    addRim(new THREE.Mesh(b.finish(), rimWallMat), 0, midGroup);
  }

  // ============================================================================
  // 2. GLASS DOME CANOPY + LIGHTWEIGHT TAPERED IRON SHELL & WARM NIGHT JOINTS
  // ============================================================================
  const canopyMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xaad4ff, roughness: 0.08, metalness: 0.0,
    transparent: true, opacity: 1.0,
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
        .replace("#include <common>", "#include <common>\nvarying vec3 vCanW;\nvarying vec3 vCanL;\nvarying vec3 vCanN;\nvarying vec2 vCanUV;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vCanUV = uv;
          vCanL = transformed;
          vCanW = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vCanN = normalize(mat3(modelMatrix) * objectNormal);`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vCanW;
          varying vec3 vCanL;
          varying vec3 vCanN;
          varying vec2 vCanUV;
          uniform float uNight;
          uniform vec3 uSunDir;`)
        .replace("#include <dithering_fragment>", `
          vec3 V = normalize(cameraPosition - vCanW);
          vec3 N = normalize(vCanN);
          if (!gl_FrontFacing) N = -N;
          float ndv = clamp(dot(N, V), 0.0, 1.0);

          // Panel grid locked directly to the 64 meridian ribs x 3 compression rings
          // Each iron bay subdivides cleanly into 12 x 2 glass panes (panes grow taller toward top)
          vec2 pUV = vec2(vCanUV.x * 12.0, vCanUV.y * 2.0);
          vec2 paneId = floor(pUV);
          vec2 hPane = fract(sin(vec2(
            dot(paneId, vec2(127.1, 311.7)),
            dot(paneId, vec2(269.5, 183.3))
          )) * 43758.5453);

          // Subtle per-pane random normal tilt so individual panes catch moving sun glints
          vec3 T = cross(vec3(0.0, 1.0, 0.0), N);
          float tLen = length(T);
          T = tLen > 0.001 ? T / tLen : vec3(1.0, 0.0, 0.0);
          vec3 B = cross(N, T);
          vec3 Npane = normalize(N + T * (hPane.x - 0.5) * 0.064 + B * (hPane.y - 0.5) * 0.064);
          float ndvP = clamp(dot(Npane, V), 0.0, 1.0);

          // Physical Schlick Fresnel: nearly clear straight-through, strongly reflective at grazing angles
          float fres = 0.045 + 0.955 * pow(1.0 - ndvP, 4.2);

          // Analytical sky reflection + soft blurred city-light & lit-homes reflection
          vec3 sunD = normalize(uSunDir);
          vec3 R = reflect(-V, Npane);
          float skyT = smoothstep(-0.12, 0.68, R.y);
          vec3 daySky = mix(vec3(0.78, 0.89, 0.97), vec3(0.30, 0.55, 0.86), skyT);
          daySky += vec3(1.0, 0.93, 0.80) * pow(max(dot(R, sunD), 0.0), 10.0) * 0.24;
          vec3 nightSky = mix(vec3(0.07, 0.12, 0.21), vec3(0.02, 0.04, 0.09), skyT);
          vec3 skyRefl = mix(daySky, nightSky, uNight);

          // Soft blur of lit rim homes & warm promenade bounce reflected on the glass
          float homeBand = smoothstep(-0.56, -0.04, R.y) * (1.0 - smoothstep(0.18, 0.54, R.y));
          float reflAz = atan(-R.z, R.x);
          float wRow = 0.5 + 0.5 * sin(R.y * 54.0 + vCanL.y * 0.20);
          float wCol = 0.5 + 0.5 * sin(reflAz * 170.0 + sin(R.y * 21.0) * 1.8);
          float wCluster = smoothstep(0.24, 0.86, wRow * 0.62 + wCol * 0.52);
          float promGlow = smoothstep(-0.08, -0.44, R.y) * (1.0 - smoothstep(-0.44, -0.86, R.y));
          float insideView = gl_FrontFacing ? 0.40 : 1.0;
          vec3 cityBlur = vec3(1.00, 0.78, 0.46) * (homeBand * (0.28 + 0.72 * wCluster) + promGlow * 0.68);
          vec3 cityRefl = cityBlur * mix(0.06, 0.92, uNight) * insideView;

          vec3 reflCol = skyRefl + cityRefl;
          #ifdef USE_ENVMAP
            float stdF = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
            vec3 envLin = reflectedLight.indirectSpecular / max(stdF, 0.045);
            vec3 envRefl = pow(envLin / (envLin + vec3(1.0)), vec3(0.4545));
            reflCol = mix(reflCol, envRefl + cityRefl, 0.55);
          #endif

          // Faint green-blue architectural glass tint that thickens at grazing angles
          float edgeThick = pow(1.0 - ndvP, 1.85);
          vec3 tintDay = mix(vec3(0.68, 0.88, 0.86), vec3(0.32, 0.66, 0.64), edgeThick);
          vec3 tintNight = mix(vec3(0.10, 0.20, 0.26), vec3(0.05, 0.14, 0.20), edgeThick);
          vec3 glassTint = mix(tintDay, tintNight, uNight);

          // Panel seams / mullions + thin slightly bright bevelled edge on each pane
          vec2 pF = fract(pUV);
          vec2 pAA = max(fwidth(pUV), vec2(0.0005));
          vec2 pDist = min(pF, 1.0 - pF);
          float paneFade = 1.0 - clamp(max(pAA.x, pAA.y) * 2.4, 0.0, 1.0);
          float seamU = 1.0 - smoothstep(0.008, 0.018 + pAA.x * 1.3, pDist.x);
          float seamV = 1.0 - smoothstep(0.008, 0.018 + pAA.y * 1.3, pDist.y);
          float seam = max(seamU, seamV) * paneFade;
          float edgeU = smoothstep(0.010, 0.022 + pAA.x, pDist.x) * (1.0 - smoothstep(0.024 + pAA.x, 0.054 + pAA.x * 1.8, pDist.x));
          float edgeV = smoothstep(0.010, 0.022 + pAA.y, pDist.y) * (1.0 - smoothstep(0.024 + pAA.y, 0.054 + pAA.y * 1.8, pDist.y));
          float paneEdge = max(edgeU, edgeV) * paneFade;

          // Subtle procedural grime & rain streaks gathered just below each ring and along ribs
          float onCanopy = step(0.0, vCanUV.y);
          float belowRing = fract(vCanUV.y);
          float ribDist = min(fract(vCanUV.x), 1.0 - fract(vCanUV.x));
          float stX = vCanUV.x * 64.0;
          float streak = 0.5 + 0.30 * sin(stX * 3.7 + sin(stX * 1.3)) + 0.20 * sin(stX * 11.3 + vCanUV.y * 0.65);
          float streakDrip = smoothstep(0.30, 0.88, streak);
          float ringDrip = step(0.98, vCanUV.y) * exp(-belowRing * mix(16.0, 4.2, streakDrip));
          float ribGrime = exp(-ribDist * 18.0) * (0.48 + 0.52 * streakDrip);
          float grime = clamp((ringDrip * 0.62 + ribGrime * 0.42) * paneFade * onCanopy, 0.0, 0.42);

          // Crisp per-pane sun glint as camera moves
          vec3 H = normalize(V + sunD);
          float ndh = max(dot(Npane, H), 0.0);
          float dayK = 1.0 - uNight * 0.92;
          float broadSpec = pow(ndh, 64.0) * 0.32 * dayK;
          float sharpGlint = pow(ndh, 360.0) * (1.1 + 1.9 * step(0.52, hPane.x)) * (1.0 - grime * 0.75) * dayK;

          // Compose glass colour & transparency
          vec3 grimeCol = mix(vec3(0.42, 0.46, 0.44), vec3(0.11, 0.13, 0.16), uNight);
          vec3 edgeCol = mix(vec3(0.84, 0.95, 0.96), vec3(0.34, 0.48, 0.58), uNight);
          vec3 glassCol = mix(glassTint, reflCol, clamp(fres * 1.15, 0.08, 0.94));
          glassCol = mix(glassCol, grimeCol, grime * 0.52);
          glassCol = mix(glassCol, vec3(0.08, 0.11, 0.14), seam * 0.70);
          glassCol += edgeCol * paneEdge * mix(0.28, 0.15, uNight);
          glassCol += vec3(1.0, 0.98, 0.92) * (broadSpec + sharpGlint);

          float alpha = clamp(
            mix(0.055, 0.09, uNight)
            + fres * mix(0.62, 0.68, uNight)
            + seam * 0.24
            + paneEdge * 0.08
            + grime * 0.10
            + broadSpec * 0.32 + sharpGlint * 0.62,
            0.045,
            0.84
          );
          // Distance atmospheric soften beyond 15 km
          alpha *= 1.0 - smoothstep(14000.0, 28000.0, vHzD);
          gl_FragColor = vec4(glassCol, alpha);
          #include <dithering_fragment>`);
    };
    canopyMat.customProgramCacheKey = () => "rimCanopyShaderV2";
  }

  // Canopy U maps directly onto the 64-rib shell (exact integer on every rib at (i+0.5)*RIB_STEP)
  const canopyUMap = (a) => (a / PI2) * N_RIBS - 0.5;
  const buildCanopyGeo = (prof, radSegs) => {
    const b = makeBuilder();
    for (let i = 0; i < prof.length - 1; i++) {
      const p0 = prof[i], p1 = prof[i + 1];
      // Build bottom-to-top order (p1 is lower than p0) so normals point cleanly outward
      b.addBand(p1[0], p1[1], p0[0], p0[1], radSegs, 0, PI2, false, p1[3], p0[3], [0, 0, 0, 0], canopyUMap);
    }
    return b.finish();
  };
  addRim(new THREE.Mesh(buildCanopyGeo(CANOPY_FAR, 128), canopyMat), 1, farGroup);
  addRim(new THREE.Mesh(buildCanopyGeo(CANOPY_MID, 320), canopyMat), 1, midGroup);

  // Subtle continuous foot glass-edge seam along the promenade curb (no fin/airlock cutouts, no floating equator tube)
  const canopyGlowMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0x9ad8ff, transparent: true, opacity: 0.45,
    depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
  }), "rimCanopyGlow", kU);
  canopyGlowMat.blending = THREE.AdditiveBlending;
  {
    const b = makeBuilder();
    const rC = RG + PROM_W + 0.08, yC = yProm + 0.22, halfH = 0.20;
    b.addBand(rC, yC - halfH, rC, yC + halfH, 192, 0, PI2, false);
    b.addBand(rC + halfH, yC, rC - halfH, yC, 192, 0, PI2, false);
    addRim(new THREE.Mesh(b.finish(), canopyGlowMat), 1, sharedGroup);
  }

  // ---------- Lightweight Iron Dome Shell (1 merged mesh + 1 merged warm night joint-light mesh) ----------
  const ironShellMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x262b33, roughness: 0.38, metalness: 0.84,
  }), "rimIronShellBase", kU);
  {
    const prev = ironShellMat.onBeforeCompile;
    ironShellMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vIronN;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvIronN = normalize(objectNormal);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vIronN;\nuniform float uNight;")
        .replace("#include <map_fragment>", `#include <map_fragment>
          float ironTop = smoothstep(0.32, 0.90, normalize(vIronN).y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.51, 0.58), ironTop * 0.48);`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          float ironHi = smoothstep(0.45, 0.94, normalize(vIronN).y);
          totalEmissiveRadiance += vec3(0.14, 0.18, 0.23) * ironHi * (1.0 - uNight * 0.82);`);
    };
    ironShellMat.customProgramCacheKey = () => "rimIronShellShader";
  }

  const jointLightMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0xffd088, transparent: true, opacity: 1.0,
    depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
  }), "rimJointLightBase", kU);
  jointLightMat.blending = THREE.AdditiveBlending;
  {
    const prev = jointLightMat.onBeforeCompile;
    jointLightMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vJLUV;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvJLUV = uv;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vJLUV;\nuniform float uNight;")
        .replace("#include <dithering_fragment>", `
          float d = length(vJLUV - 0.5) * 2.0;
          float core = pow(max(0.0, 1.0 - d), 7.0) * 1.15;
          float halo = pow(max(0.0, 1.0 - d), 2.3) * 0.34;
          float nightOn = smoothstep(0.08, 0.72, uNight);
          float inten = (core + halo) * nightOn * (1.0 - smoothstep(10000.0, 22000.0, vHzD));
          gl_FragColor = vec4(vec3(1.0, 0.77, 0.42) * inten, inten);
          #include <dithering_fragment>`);
    };
    jointLightMat.customProgramCacheKey = () => "rimJointLightShader";
  }

  {
    const bShell = makeBuilder();
    const bJointL = makeBuilder();
    const GLASS_CLEAR = 0.45; // sits strictly inside both CANOPY_MID & CANOPY_FAR: zero z-fighting

    // Helper: extrude a tapered 4-sided structural rib along an ordered upward polyline of
    // stations { r, y, nInR, nInY, w, d } at azimuth a
    const addRibChain = (stations, a) => {
      for (let k = 0; k < stations.length - 1; k++) {
        const s0 = stations[k], s1 = stations[k + 1];
        const hw0 = s0.w * 0.5, hw1 = s1.w * 0.5;
        const ri0 = s0.r + s0.nInR * s0.d, yi0 = s0.y + s0.nInY * s0.d;
        const ri1 = s1.r + s1.nInR * s1.d, yi1 = s1.y + s1.nInY * s1.d;
        const A0 = ptAt(s0.r, s0.y, a, -hw0), B0 = ptAt(s0.r, s0.y, a, hw0);
        const C0 = ptAt(ri0, yi0, a, hw0), D0 = ptAt(ri0, yi0, a, -hw0);
        const A1 = ptAt(s1.r, s1.y, a, -hw1), B1 = ptAt(s1.r, s1.y, a, hw1);
        const C1 = ptAt(ri1, yi1, a, hw1), D1 = ptAt(ri1, yi1, a, -hw1);
        bShell.addQuad(A0, B0, B1, A1); // outer / top face
        bShell.addQuad(C0, D0, D1, C1); // inner / underside face
        bShell.addQuad(B0, C0, C1, B1); // +tan side face
        bShell.addQuad(D0, A0, A1, D1); // -tan side face
      }
    };

    // Helper: cubic Bezier sample in (r, y) with continuous inward normal (rotated 90 deg CCW from upward tangent)
    const sampleBezierStations = (p0, p1, p2, p3, segs, wStart, wEnd, dStart, dEnd) => {
      const out = [];
      for (let j = 0; j <= segs; j++) {
        const t = j / segs, u = 1 - t, u2 = u * u, t2 = t * t;
        const r = u2 * u * p0[0] + 3 * u2 * t * p1[0] + 3 * u * t2 * p2[0] + t2 * t * p3[0];
        const y = u2 * u * p0[1] + 3 * u2 * t * p1[1] + 3 * u * t2 * p2[1] + t2 * t * p3[1];
        const dr = 3 * u2 * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t2 * (p3[0] - p2[0]);
        const dy = 3 * u2 * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t2 * (p3[1] - p2[1]);
        const l = Math.hypot(dr, dy) || 1;
        out.push({
          r, y,
          nInR: -dy / l, nInY: dr / l,
          w: wStart + (wEnd - wStart) * t,
          d: dStart + (dEnd - dStart) * t,
        });
      }
      return out;
    };

    // Precompute the canopy meridian rib profile (bottom s=1 -> top s=0) once
    const canopyRibStations = [];
    for (let k = CANOPY_MID.length - 1; k >= 0; k--) {
      const s = CANOPY_MID[k][4];
      const [rG, yG, nInR, nInY] = evalCanopyFrame(s);
      const rise = 1.0 - s; // 0 at promenade base, 1 at equator
      canopyRibStations.push({
        r: rG + nInR * GLASS_CLEAR,
        y: yG + nInY * GLASS_CLEAR,
        nInR, nInY,
        w: 0.88 - 0.44 * rise, // tapers from 0.88 m at lip base to 0.44 m at equator
        d: 1.28 - 0.66 * rise, // tapers from 1.28 m deep to 0.62 m deep
      });
    }

    // Upper crown arch: continues C1-smoothly from equator (s=0) up and inward to land directly on the lip
    const eqSt = canopyRibStations[canopyRibStations.length - 1];
    const crownStations = sampleBezierStations(
      [eqSt.r, eqSt.y],
      [eqSt.r, eqSt.y + (lipY - eqSt.y) * 0.58],
      [RG + 16.0, lipY - 1.4],
      [RG - 0.25, lipY - 1.4],
      8, 0.44, 0.34, 0.62, 0.44
    );

    // Wall-top landing strut: springs from upper rib (s=0.09) cleanly into the wall top (RG, yTop)
    const [rHaunchG, yHaunchG, nHR, nHY] = evalCanopyFrame(0.09);
    const rHaunch = rHaunchG + nHR * (GLASS_CLEAR + 0.25);
    const yHaunch = yHaunchG + nHY * (GLASS_CLEAR + 0.25);
    const strutStations = sampleBezierStations(
      [rHaunch, yHaunch],
      [rHaunch - 6.0, yHaunch + (yTop - yHaunch) * 0.65],
      [RG + 14.0, yTop - 0.6],
      [RG - 0.35, yTop - 0.6],
      5, 0.38, 0.32, 0.48, 0.40
    );

    // Precompute ring cross-section stations (3 compression rings + base curb)
    const ringSpecs = [
      { s: RING_S[0], h: 0.48, d: 0.58 }, // topmost compression ring (lowered to s=0.36)
      { s: RING_S[1], h: 0.54, d: 0.66 }, // middle compression ring (s=0.64)
      { s: RING_S[2], h: 0.60, d: 0.74 }, // lower compression ring (s=0.85)
      { s: 1.00,      h: 0.44, d: 0.54 }, // promenade lip curb ring (s=1.00)
    ];

    // Helper: add crossed soft warm night-light glow quads at a structural joint
    const addJointGlow = (r, y, a, size = 1.65) => {
      bJointL.addQuad(
        ptAt(r, y - size, a, -size), ptAt(r, y - size, a, size),
        ptAt(r, y + size, a, size),  ptAt(r, y + size, a, -size)
      );
      bJointL.addQuad(
        ptAt(r - size, y - size, a, 0), ptAt(r + size, y - size, a, 0),
        ptAt(r + size, y + size, a, 0), ptAt(r - size, y + size, a, 0)
      );
    };

    // Build all 64 tapered meridian ribs, landing anchors, rivet/joint collars & night joint nodes
    for (let i = 0; i < N_RIBS; i++) {
      const a = (i + 0.5) * RIB_STEP; // straddles airlock & sunk lift cores cleanly
      addRibChain(canopyRibStations, a);
      addRibChain(crownStations, a);
      addRibChain(strutStations, a);

      // Base anchor shoe mounted solidly onto the promenade outer lip & fascia
      const pFoot = ptAt(RG + PROM_W - 0.35, yProm - 1.05, a, 0);
      bShell.addBox(pFoot[0], pFoot[1], pFoot[2], 1.45, 2.35, 1.25, a);
      // Lip anchor shoe into lip seal strip
      const pLipShoe = ptAt(RG + 0.25, lipY - 1.4, a, 0);
      bShell.addBox(pLipShoe[0], pLipShoe[1], pLipShoe[2], 1.1, 0.85, 0.78, a);

      // Rivet / joint collar nodes where each meridian rib crosses the 3 compression rings
      for (let ri = 0; ri < 3; ri++) {
        const rs = ringSpecs[ri];
        const [rG, yG, nInR, nInY] = evalCanopyFrame(rs.s);
        const rJ = rG + nInR * (GLASS_CLEAR + rs.d * 0.52);
        const yJ = yG + nInY * (GLASS_CLEAR + rs.d * 0.52);
        const pJ = ptAt(rJ, yJ, a, 0);
        // Gusset plate + rivet boss collar
        bShell.addBox(pJ[0], pJ[1], pJ[2], rs.d + 0.26, rs.h + 0.38, 1.18, a);
        const rLamp = rG + nInR * (GLASS_CLEAR + rs.d + 0.35);
        const yLamp = yG + nInY * (GLASS_CLEAR + rs.d + 0.35);
        addJointGlow(rLamp, yLamp, a, 1.65);
      }

      // Upper haunch joint collar + subtle warm night node where wall-top strut meets rib
      const pH = ptAt(rHaunch + nHR * 0.3, yHaunch + nHY * 0.3, a, 0);
      bShell.addBox(pH[0], pH[1], pH[2], 0.85, 0.95, 0.88, a);
      addJointGlow(rHaunch + nHR * 0.9, yHaunch + nHY * 0.9, a, 1.45);
    }

    // Build 3 horizontal compression rings + promenade base curb (4-sided hollow-profile rings)
    for (let ri = 0; ri < ringSpecs.length; ri++) {
      const rs = ringSpecs[ri];
      const [rG, yG, nInR, nInY] = evalCanopyFrame(rs.s);
      const rC = rG + nInR * GLASS_CLEAR;
      const yC = yG + nInY * GLASS_CLEAR;
      const tUpR = nInY, tUpY = -nInR; // unit tangent pointing upward along canopy curve
      const hh = rs.h * 0.5;
      const rOB = rC - tUpR * hh, yOB = yC - tUpY * hh;
      const rOT = rC + tUpR * hh, yOT = yC + tUpY * hh;
      const rIT = rOT + nInR * rs.d, yIT = yOT + nInY * rs.d;
      const rIB = rOB + nInR * rs.d, yIB = yOB + nInY * rs.d;
      const segs = 256;
      bShell.addBand(rOB, yOB, rOT, yOT, segs, 0, PI2, false); // outer face
      bShell.addBand(rOT, yOT, rIT, yIT, segs, 0, PI2, false); // top face (catches highlight)
      bShell.addBand(rIT, yIT, rIB, yIB, segs, 0, PI2, false); // inner face
      bShell.addBand(rIB, yIB, rOB, yOB, segs, 0, PI2, false); // bottom face
    }

    addRim(new THREE.Mesh(bShell.finish(), ironShellMat), 0, sharedGroup);
    addRim(new THREE.Mesh(bJointL.finish(), jointLightMat), 1, sharedGroup);
  }

  // (Round 32) Lip 1.1 m glass rail (gaps at the airlock and the 3 valley lookouts) + Emergency Seal shutter strip
  {
    const gaps = [];
    const wfEndPosts = [];
    for (let vi = 0; vi < valleyAngles.length; vi++) {
      const ag = valleyAngles[vi];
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
    const railUMap = (a) => (a * RG) / 24.0; // clean ~2 m glass balustrade panels
    for (const [a0, a1] of spans) {
      const segs = Math.max(8, Math.round(((a1 - a0) / PI2) * 256));
      // Negative v (-0.35..-0.15) keeps canopy rain/ring grime off the clean lip balustrade
      bRail.addBand(RG - 0.5, lipY + 0.05, RG - 0.5, lipY + 1.08, segs, a0, a1, false, -0.35, -0.15, [0, 0, 0, 0], railUMap);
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
    // Slimmed upper airlock landing-pad support bracket (strictly above yTop so promenade view is 100% open)
    const yPadUnder = lipY - 14.2;
    if (yPadUnder > yTop + 0.5) {
      const hUpper = yPadUnder - yTop;
      bMetal.addBox(RG + 28, yTop + hUpper * 0.55, 0, 58, hUpper * 0.9, 22, 0);
      bMetal.addBox(RG + 58, yPadUnder - 1.1, 0, 26, 2.2, 24, 0);
    }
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

  // Continuous low glass rail at canopy foot (mid/near only, no fin/airlock cutouts)
  const lowRailMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0xbce0ff, transparent: true, opacity: 0.28,
    depthWrite: false, fog: false, side: THREE.DoubleSide,
  }), "rimLowRail", kU);
  lowRailMat.blending = THREE.NormalBlending;
  {
    const b = makeBuilder();
    b.addBand(RG + PROM_W - 1.1, yProm + 0.05, RG + PROM_W - 1.1, yProm + 1.25, 256, 0, PI2, false);
    addRim(new THREE.Mesh(b.finish(), lowRailMat), 1, midGroup);
  }

  // Promenade Trees, Benches & Lamp Posts (instanced continuously around whole ring, mid/near)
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
      // Continuous props except at the slimmed airlock, the 2 valley lookouts, and the waterfall gap
      let skipProp = false;
      if (angDist(a, 0) * RG < AIR_HALF_W + 2.0) skipProp = true;
      for (let vi = 0; vi < valleyAngles.length && !skipProp; vi++) {
        const halfGap = vi === 2 ? 40.0 : 22.0; // ~80 m waterfall gap, ~44 m valley lookouts
        if (angDist(a, valleyAngles[vi]) * RG < halfGap) skipProp = true;
      }
      if (!skipProp) propSpots.push(a);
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
    const N_SH = N_SECTORS * 3;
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
      col.copy(secColors[Math.floor(i / 3) % N_SECTORS]).lerp(new THREE.Color(0xeef2f6), 0.62);
      shIM.setColorAt(i, col);
    }
    shIM.instanceMatrix.needsUpdate = true;
    shIM.instanceColor.needsUpdate = true;
    addRim(shIM, 0, midGroup);
  }

  // ---------- (Claude 12-08, Steven: 'people-size things for scale') placeholder people, 1.75 m ----------
  {
    const body = new THREE.CapsuleGeometry(0.21, 0.98, 3, 8).translate(0, 0.70, 0);
    const head = new THREE.SphereGeometry(0.115, 8, 6).translate(0, 1.62, 0);
    body.deleteAttribute("uv"); head.deleteAttribute("uv");
    const personGeo = mergeGeometries([body, head]);
    const rPp = rng(2911);
    const shirt = [0x3b5f8a, 0xa8463c, 0xd9c7a2, 0x4f7a4a, 0x2f2f33, 0xe7e3da, 0x7a5a8c, 0xc98b3a, 0x5b6f7d, 0x8c3f5a];
    const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const spotClear = (a, r) => {
      // Keep people clear of the waterfall splash zone, the slimmed airlock gate recess, and sunk lift shafts
      if (angDist(a, valleyAngles[2]) * RG < 40) return false;
      if (r < RG + 1.5 && angDist(a, 0) * RG < AIR_HALF_W + 1.5) return false;
      if (r < RG && r > RG - 8.5) {
        const m = ((a + SEC_STEP * 0.5) % SEC_STEP) - SEC_STEP * 0.5;
        if (Math.abs(m) * RG < 5.0) return false;
      }
      return true;
    };
    const standMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 }), "rimPeople", kU);
    const N_ST = 1200;
    const standIM = new THREE.InstancedMesh(personGeo, standMat, N_ST);
    for (let i = 0; i < N_ST; i++) {
      let a = 0, r = RG + 4;
      for (let tries = 0; tries < 20; tries++) {
        a = rPp() * PI2;
        const secA = Math.round(a / SEC_STEP) * SEC_STEP, inPlaza = Math.abs(a - secA) * RG < 78;
        r = inPlaza && rPp() < 0.5 ? RG - 18 + rPp() * 17 : RG + 1 + rPp() * 8.5; // plaza floor or the shop strip
        if (spotClear(a, r)) break;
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
  // 4 & 5. WALL-SUNK LIFT CORES (32), SLIMMED WALL-LINE AIRLOCK GATE & BEACONS
  // ============================================================================
  const liftGlassMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0xaad4f5, transparent: true, opacity: 0.34,
    depthWrite: false, fog: false, side: THREE.DoubleSide,
  }), "rimLiftGlass", kU);
  liftGlassMat.blending = THREE.NormalBlending;
  const lobbyGlowMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x3b414c, roughness: 0.5, metalness: 0.5,
    emissive: 0xffd79a, emissiveIntensity: 0.45,
  }), "rimLobby", kU);

  // Build 32 Wall-Sunk Lift Cores + Slimmed Airlock Gate (flush into wall face) + Approach Boom
  {
    const bMetal = makeBuilder();
    const bLiftG = makeBuilder();
    const bLobby = makeBuilder();

    for (let i = 0; i < N_SECTORS; i++) {
      const a = i * SEC_STEP;
      const ca = Math.cos(a), sa = Math.sin(a);
      const putIn = (b, rC, yC, tanC, sx, sy, sz) => {
        b.addBox(rC * ca - tanC * sa, yC, -rC * sa - tanC * ca, sx, sy, sz, a);
      };

      // Glass lift core SUNK INTO THE WALL FACE (r = RG - 7.2 .. RG - 0.4, flush with wall line)
      putIn(bLiftG, RG - 3.8, (yProm + yTop) * 0.5, 0, 6.8, wallH, 8.0);
      // Dark metal vertical guide rails & mullions flush inside the recessed lift alcove
      putIn(bMetal, RG - 0.35, (yProm + yTop) * 0.5, -4.05, 0.45, wallH, 0.45);
      putIn(bMetal, RG - 0.35, (yProm + yTop) * 0.5, 4.05, 0.45, wallH, 0.45);
      putIn(bMetal, RG - 7.15, (yProm + yTop) * 0.5, -4.05, 0.45, wallH, 0.45);
      putIn(bMetal, RG - 7.15, (yProm + yTop) * 0.5, 4.05, 0.45, wallH, 0.45);
      // Upper transfer sleeve tucked inside the deck band up to just below lip
      putIn(bMetal, RG - 3.8, (yTop + lipY - 0.6) * 0.5, 0, 6.4, (lipY - 0.6) - yTop, 8.4);

      if (i > 0) {
        // Checkpoint gatehouse lobby tucked cleanly inside the dome lip (r = RG - 11 .. RG - 2)
        putIn(bLobby, RG - 6.8, lipY + 2.8, 0, 9.2, 5.6, 11.0);
        putIn(bMetal, RG - 6.8, lipY + 5.8, 0, 9.8, 0.6, 11.6);
      } else {
        // SLIMMED AIRLOCK GATE (angle 0): set flush INTO the wall line, never protruding across the view
        const yGateMid = yProm + PLAZA_H * 0.5;
        // Heavy dark-iron airtight bulkhead surround flush at r = RG - 0.6 .. RG + 0.6 (24 m wide)
        bMetal.addBox(RG - 0.2, yGateMid, -(AIR_HALF_W - 0.8), 2.0, PLAZA_H, 1.6, 0);
        bMetal.addBox(RG - 0.2, yGateMid, +(AIR_HALF_W - 0.8), 2.0, PLAZA_H, 1.6, 0);
        bMetal.addBox(RG - 0.2, yProm + PLAZA_H - 0.75, 0, 2.2, 1.5, AIR_HALF_W * 2.0, 0);
        // Chamfered heavy arch gussets inside portal corners
        bMetal.addBox(RG - 0.4, yProm + PLAZA_H - 1.9, -(AIR_HALF_W - 2.0), 1.6, 1.4, 1.8, 0);
        bMetal.addBox(RG - 0.4, yProm + PLAZA_H - 1.9, +(AIR_HALF_W - 2.0), 1.6, 1.4, 1.8, 0);
        // Recessed airtight pressure gate leaves flanking the sunk lift shaft (r = RG - 8.5 .. RG - 12.5)
        bMetal.addBox(RG - 9.8, yGateMid, -7.8, 1.2, PLAZA_H - 1.2, 6.2, 0);
        bMetal.addBox(RG - 9.8, yGateMid, +7.8, 1.2, PLAZA_H - 1.2, 6.2, 0);
        // Warm lit airlock vestibule recessed inside the wall
        bLobby.addBox(RG - 13.5, yGateMid, 0, 5.6, PLAZA_H - 1.4, AIR_HALF_W * 1.85, 0);

        // Approach lights slender support boom extending outward along +u from pad edge (RG + 78 .. RG + 250)
        bMetal.addBox(RG + 164, lipY - 8.4, 0, 174, 0.75, 1.4, 0);
        for (let k = 0; k < 12; k++) {
          bMetal.addBox(RG + 83 + k * 15, lipY - 7.8, 0, 0.9, 1.1, 2.2, 0);
        }
      }
    }

    addRim(new THREE.Mesh(bMetal.finish(), darkMetalMat), 0, midGroup);
    addRim(new THREE.Mesh(bLiftG.finish(), liftGlassMat), 1, midGroup);
    addRim(new THREE.Mesh(bLobby.finish(), lobbyGlowMat), 0, midGroup);
  }

  // 64 Moving Lift Cabins (2 per sunk lift core, 1 InstancedMesh, vertex-shader animated)
  {
    const N_CAB = N_SECTORS * 2;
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
    for (let i = 0; i < N_SECTORS; i++) {
      const a = i * SEC_STEP;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rCore = RG - 3.8; // rides smoothly inside the wall-sunk glass lift shaft
      const travel = (yTop - 4.0) - (yProm + 3.0);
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

  // 32 Red Blinking Beacons on the Lip (emissive + additive halo, ZERO lights)
  {
    const bCore = makeBuilder(true);
    const bHalo = makeBuilder(true);
    for (let i = 0; i < N_SECTORS; i++) {
      const a = i * SEC_STEP;
      const ph = (i * 0.19) % 1.0; // slight stagger around rim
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

  // Far industry cylinder (160 segs, 320 tris)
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
    const N_GILL_RIBS = 256;
    for (let i = 0; i < N_GILL_RIBS; i++) {
      const a = (i / N_GILL_RIBS) * PI2;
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
  const frameMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.55, metalness: 0.3,
  }), "rimWinFrame", kU);

  // Compact reusable geometries for near wall detail
  const slabGeo = (() => {
    const b = makeBuilder();
    b.addBox(0.5, 0.14, 0, 1.0, 0.28, 1.0); // extends outward from x=0 to x=1
    return b.finish();
  })();
  const railGeo = (() => {
    const b = makeBuilder();
    // Outer front bar + side return bars + top rail
    b.addBox(0.96, 0.62, 0, 0.08, 0.92, 1.0);
    b.addBox(0.5, 0.98, 0.48, 1.0, 0.12, 0.08);
    b.addBox(0.5, 0.98, -0.48, 1.0, 0.12, 0.08);
    return b.finish();
  })();
  const plantGeo = (() => {
    const b = makeBuilder();
    b.addBox(0, 0.22, 0, 0.65, 0.44, 1.0);
    b.addBox(0.08, 0.56, 0, 0.78, 0.42, 0.94);
    return b.finish();
  })();
  const frameGeo = (() => {
    const b = makeBuilder();
    b.addBox(0.08, 1.45, -0.46, 0.18, 2.5, 0.14);
    b.addBox(0.08, 1.45, 0.46, 0.18, 2.5, 0.14);
    b.addBox(0.14, 2.68, 0, 0.34, 0.18, 1.04); // header / mini awning
    return b.finish();
  })();
  const skyPropGeo = (() => {
    const b = makeBuilder();
    // Planter box + small leafy canopy on sky street
    b.addBox(0, 0.35, 0, 1.1, 0.7, 2.6);
    b.addBox(0, 1.45, 0, 1.5, 1.5, 2.1);
    return b.finish();
  })();

  const balcSlabIM = new THREE.InstancedMesh(slabGeo, balcSlabMat, MAX_SLAB);
  const balcRailIM = new THREE.InstancedMesh(railGeo, balcRailMat, MAX_RAIL);
  const planterIM = new THREE.InstancedMesh(plantGeo, planterMat, MAX_PLANT);
  const winFrameIM = new THREE.InstancedMesh(frameGeo, frameMat, MAX_FRAME);
  const skyPropIM = new THREE.InstancedMesh(skyPropGeo, planterMat, MAX_SKY);

  // Pre-initialize instanceColor buffers so title-screen warm-up compiles USE_INSTANCING_COLOR
  {
    const initM = new THREE.Matrix4().makeScale(0, 0, 0);
    const initC = new THREE.Color(0xd8d0c4);
    for (const [im, maxN] of [
      [balcSlabIM, MAX_SLAB], [balcRailIM, MAX_RAIL],
      [planterIM, MAX_PLANT], [winFrameIM, MAX_FRAME], [skyPropIM, MAX_SKY],
    ]) {
      for (let i = 0; i < maxN; i++) {
        im.setMatrixAt(i, initM);
        im.setColorAt(i, initC);
      }
      im.instanceMatrix.needsUpdate = true;
      im.instanceColor.needsUpdate = true;
      addRim(im, 0, nearWallGroup);
    }
  }

  // Deterministic hash for near balcony column (matches wall rhythm, zero Math.random)
  const colHash = (a, b) => {
    let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  // Pre-allocated scratch objects for zero-allocation incremental rebuilds
  const _m4 = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _eu = new THREE.Euler();
  const _p = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const _c = new THREE.Color();
  const _warmSlab = new THREE.Color(0xd4cab9);
  const _warmWood = new THREE.Color(0x8e6746);
  const _darkFrame = new THREE.Color(0x4b433b);
  const _leafA = new THREE.Color(0x326630);
  const _leafB = new THREE.Color(0x4f843a);

  const COL_W = 11.0; // ~11 m per near detail column
  const TOTAL_COLS = Math.round((PI2 * RG) / COL_W);
  const HALF_SPAN_COLS = 50; // ±550 m = 1100 m arc around camera
  const N_WALL_FLOORS = Math.floor(wallH / FLOOR_H);

  const pool = {
    lastAng: 999,
    active: false,
    step: 0,
    startCol: 0,
    nSlab: 0, nRail: 0, nPlant: 0, nFrame: 0, nSky: 0,
  };

  const startPoolRebuild = (camAng) => {
    const aNorm = ((camAng % PI2) + PI2) % PI2;
    pool.lastAng = aNorm;
    pool.startCol = Math.round((aNorm / PI2) * TOTAL_COLS) - HALF_SPAN_COLS;
    pool.step = 0;
    pool.nSlab = pool.nRail = pool.nPlant = pool.nFrame = pool.nSky = 0;
    pool.active = true;
  };

  const stepPoolRebuild = (maxCols) => {
    const total = HALF_SPAN_COLS * 2 + 1;
    const end = Math.min(total, pool.step + maxCols);
    for (let s = pool.step; s < end; s++) {
      const colRaw = ((pool.startCol + s) % TOTAL_COLS + TOTAL_COLS) % TOTAL_COLS;
      const a = ((colRaw + 0.5) / TOTAL_COLS) * PI2;

      // Skip only the 8.8 m recessed lift shafts so balconies never float across glass lift bays
      const modSec = ((a + SEC_STEP * 0.5) % SEC_STEP) - SEC_STEP * 0.5;
      if (Math.abs(modSec) * RG < 5.2) continue;

      const ca = Math.cos(a), sa = Math.sin(a);
      const sec = Math.floor((a / PI2) * N_SECTORS) % N_SECTORS;
      const secCol = secColors[sec];
      _eu.set(0, a, 0);
      _q.setFromEuler(_eu);

      for (let fl = 3; fl < N_WALL_FLOORS; fl++) {
        const y = yProm + fl * FLOOR_H;

        // Recessed sky-street props (planters, trees, benches)
        if (fl === 11 || fl === 21 || fl === 31) {
          if (pool.nSky < MAX_SKY && colHash(colRaw, fl) < 0.72) {
            const rSky = RG - 1.6;
            _p.set(rSky * ca, y + 0.05, -rSky * sa);
            const sc = 0.85 + colHash(colRaw + 7, fl) * 0.45;
            _s.set(sc, sc, sc);
            _m4.compose(_p, _q, _s);
            skyPropIM.setMatrixAt(pool.nSky, _m4);
            _c.copy(_leafA).lerp(_leafB, colHash(colRaw, fl + 99));
            skyPropIM.setColorAt(pool.nSky, _c);
            pool.nSky++;
          }
          continue;
        }

        const h1 = colHash(colRaw, fl);
        const h2 = colHash(colRaw + 131, fl + 19);
        const isDbl = colHash(colRaw, fl >> 1) > 0.86;
        if (isDbl && (fl & 1)) continue; // double-height bay skips upper floor slab

        // Window frame on almost every bay
        if (pool.nFrame < MAX_FRAME && h2 < 0.82) {
          const fw = 5.4 + h1 * 3.8;
          _p.set((RG - 0.05) * ca, y + 0.15, -(RG - 0.05) * sa);
          _s.set(1.0, isDbl ? 2.0 : 1.0, fw);
          _m4.compose(_p, _q, _s);
          winFrameIM.setMatrixAt(pool.nFrame, _m4);
          _c.copy(h2 > 0.58 ? secCol : _darkFrame);
          winFrameIM.setColorAt(pool.nFrame, _c);
          pool.nFrame++;
        }

        // Skip projecting balcony on recessed loggia bays (~26%)
        if (h1 > 0.74) continue;

        // Varied shallow/deep balcony slab + glass/accent rail
        const depth = h1 < 0.30 ? 1.55 : h1 < 0.58 ? 2.55 : 3.45;
        const width = 4.6 + h2 * 5.2;
        if (pool.nSlab < MAX_SLAB) {
          _p.set((RG - 0.1) * ca, y, -(RG - 0.1) * sa);
          _s.set(depth, 1.0, width);
          _m4.compose(_p, _q, _s);
          balcSlabIM.setMatrixAt(pool.nSlab, _m4);
          _c.copy(_warmSlab).lerp(_warmWood, h2 * 0.45);
          balcSlabIM.setColorAt(pool.nSlab, _c);
          pool.nSlab++;
        }
        if (pool.nRail < MAX_RAIL) {
          _p.set((RG - 0.1) * ca, y + 0.14, -(RG - 0.1) * sa);
          _s.set(depth, 1.0, width);
          _m4.compose(_p, _q, _s);
          balcRailIM.setMatrixAt(pool.nRail, _m4);
          _c.copy(secCol).lerp(_warmSlab, 0.35);
          balcRailIM.setColorAt(pool.nRail, _c);
          pool.nRail++;
        }

        // Balcony planters & trailing vine clusters
        if (pool.nPlant < MAX_PLANT && (h2 > 0.48 || colHash(colRaw, 501) > 0.82)) {
          const isVine = colHash(colRaw, 501) > 0.82;
          const rPl = RG + depth - 0.32;
          _p.set(rPl * ca, y + (isVine ? -0.9 : 0.28), -rPl * sa);
          _s.set(1.0, isVine ? 3.2 : 1.0, isVine ? 1.6 : width * 0.52);
          _m4.compose(_p, _q, _s);
          planterIM.setMatrixAt(pool.nPlant, _m4);
          _c.copy(_leafA).lerp(_leafB, h1);
          planterIM.setColorAt(pool.nPlant, _c);
          pool.nPlant++;
        }
      }
    }
    pool.step = end;
    if (pool.step >= total) {
      pool.active = false;
      balcSlabIM.count = pool.nSlab;
      balcRailIM.count = pool.nRail;
      planterIM.count = pool.nPlant;
      winFrameIM.count = pool.nFrame;
      skyPropIM.count = pool.nSky;
      balcSlabIM.instanceMatrix.needsUpdate = true;
      balcSlabIM.instanceColor.needsUpdate = true;
      balcRailIM.instanceMatrix.needsUpdate = true;
      balcRailIM.instanceColor.needsUpdate = true;
      planterIM.instanceMatrix.needsUpdate = true;
      planterIM.instanceColor.needsUpdate = true;
      winFrameIM.instanceMatrix.needsUpdate = true;
      winFrameIM.instanceColor.needsUpdate = true;
      skyPropIM.instanceMatrix.needsUpdate = true;
      skyPropIM.instanceColor.needsUpdate = true;
    }
  };

  // Seed initial near slice around angle 0 at build time so warm-up sees real instances
  startPoolRebuild(0);
  stepPoolRebuild(HALF_SPAN_COLS * 2 + 1);

  // ============================================================================
  // PER-FRAME UPDATE (LOD switch, night emissive levels, chunked near pool)
  // ============================================================================
  const yRimMid = (yTop + yProm) * 0.5;
  let lodFar = null;
  let nearOn = null;

  return {
    group: rimGroup,
    update(t, nightK, sunDir, camX, camY, camZ) {
      if (sunDir) uSunDir.value.copy(sunDir);

      // Night-driven emissive intensities (no lights added)
      const gK = 0.16 + nightK * 0.65;
      uRimGlow.value = gK;
      canopyGlowMat.color.setRGB(0.55 * gK, 0.82 * gK, 0.92 * gK);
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
          stepPoolRebuild(16); // <= ~0.4 ms per frame, spread across ~7 frames
        }
      }
    },
  };
}
