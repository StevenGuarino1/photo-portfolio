FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    C.RG = 2500; C.MH = 200; C.lipY = -C.MH;
    const moundY = (r) => {
      if (r <= C.R) return 0;
      const t = Math.min(1, (r - C.R) / (C.RG - C.R));
      return -C.MH * t * t * (3 - t) * 0.5; // flat where it meets the old ground, ~17 deg at the lip
    };
    C.moundY = moundY;
    // (Claude 12-08, stage 2) Old filler districts off (Steven: scrap them); ?filler=1 brings them back.
    C.clear = !/[?&]filler=1/.test(location.search);
    C.domeH = 1300; // dome height over the lip: top ~1.1 km over the centre, ~400 m clear over the 700 m spire
=======
    C.RG = 2500; C.MH = 320; C.lipY = -C.MH;
    const moundY = (r) => {
      if (r <= C.R) return 0;
      const t = Math.min(1, (r - C.R) / (C.RG - C.R));
      return -C.MH * t * t * (3 - t) * 0.5; // flat where it meets the old ground
    };
    C.moundY = moundY;
    // (Claude 12-08, stage 2) Old filler districts off (Steven: scrap them); ?filler=1 brings them back.
    C.clear = !/[?&]filler=1/.test(location.search);
    C.domeH = 1420; // dome height over the lip: top stays at +1.1 km over the centre, ~400 m clear over the 700 m spire
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      const domeG = new THREE.Group();
      domeG.position.y = C.lipY;
      domeG.scale.y = C.domeH / (C.RG - 1.5); // (stage 2) a lower lid: room over the towers, not a 2.5 km bubble
      root.add(domeG);
      C.domeG = domeG;
      const Cdome = new Proxy(C, { get: (o, k) => (k === "R" ? o.RG : o[k]), set: (o, k, v) => { o[k] = v; return true; } });
=======
      const domeG = new THREE.Group();
      domeG.position.y = C.lipY - 50; // continuous dome equator 50 m below lip; lower half continues in 33r-rim.js
      domeG.scale.y = (C.domeH + 50) / (C.RG + 45 - 1.5); // top stays at lipY + domeH (+1.1 km)
      root.add(domeG);
      C.domeG = domeG;
      const Cdome = new Proxy(C, { get: (o, k) => (k === "R" ? o.RG + 45 : o[k]), set: (o, k, v) => { o[k] = v; return true; } });
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    const half = 17, padU = CL ? C.RG + 60 : C.R + 118, BW = 5.5, rampU0 = C.R - 315, rampU1 = C.R - 30;
    const AL = { u0: C.RG - 26, uR: C.RG - 4, u1: padU - half, w: 20, top: C.y + C.lipY + 24 }; // airlock block
    const [x, z] = XZ(padU, 0);
    const rot = Math.atan2(-D.y, D.x);
    const padM = new THREE.MeshStandardMaterial({ color: 0x3a3d43, roughness: 0.7, metalness: 0.4 });
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
    const add = (m) => { m.frustumCulled = false; m.userData.keep = true; m.rotation.y = rot; R.add(m); return m; };
=======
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
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
    { name: "nw", compass: 315, gameDeg: 133, tint: "greyblue" },
  ];
=======
    { name: "nw", compass: 315, gameDeg: 133, tint: "greyblue" },
  ];
  // Outer shoulder terraces: [step edge t, drop in metres] -> lip = -320
  const STEPS = [[0.69, 40], [0.82, 40], [0.93, 40]];
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
    let h = -200 * Math.pow(Math.max(0, t), 1.7);
    const EDGE = 1 - ss(0.9, 0.985, t);
=======
    let terr = 0;
    for (let i = 0; i < STEPS.length; i++) terr -= STEPS[i][1] * ss(STEPS[i][0] - 0.008, STEPS[i][0] + 0.008, t);
    let h = -200 * Math.pow(Math.max(0, t), 1.7) + terr; // lip = -320
    const EDGE = 1 - ss(0.80, 0.985, t);
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
  const LAKE_BOUNDS = [
    [0.56, 0.69],
    [0.69, 0.82],
    [0.82, 0.95],
  ];
  const lakes = LAKE_BOUNDS.map(([tTop, tBot], id) => {
    const axisThTop = valleyAxisTh(2, tTop);
    const level = rawHeightRT(tTop * R, axisThTop) - 1.0;
    return {
      id,
      tTop,
      tBot,
      level,
      crest: level + 2.0,
      damT: id < 2 ? tBot : 0.94,
      hasCascade: id < 2,
    };
  });
=======
  // (Round 32) basins sit between the terrace steps; each dam is the terrace wall below it
  const LAKE_SPEC = [
    { tTop: 0.56,  tBot: 0.682, level: -127.7, crest: -125.7, damT: 0.682, hasCascade: true  },
    { tTop: 0.698, tBot: 0.812, level: -200.1, crest: -198.1, damT: 0.812, hasCascade: true  },
    { tTop: 0.828, tBot: 0.922, level: -255.0, crest: -253.0, damT: 0.922, hasCascade: false },
  ];
  const lakes = LAKE_SPEC.map((sp, id) => ({ id, ...sp }));
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
    if (t < 0.56 || t >= 0.945) return null;
    const lk = lakeLateral(r, th);
    if (lk.d > lk.w * 1.25) return null;
    for (let i = 0; i < lakes.length; i++) {
      const b = lakes[i];
      if (t >= b.tTop && t < (i === 2 ? 0.945 : b.tBot)) {
=======
    if (t < 0.56 || t >= 0.922) return null;
    const lk = lakeLateral(r, th);
    if (lk.d > lk.w * 1.25) return null;
    for (let i = 0; i < lakes.length; i++) {
      const b = lakes[i];
      if (t >= b.tTop && t < b.tBot) {
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
  const lakeEnd = (i) => (i === 2 ? 0.942 : lakes[i].tBot);
=======
  const lakeEnd = (i) => lakes[i].tBot;
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
    if (t < 0.54 || t > 0.95) return null;
=======
    if (t < 0.54 || t > 0.93) return null;
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
        const berm = (1 - ss(22, 40, sh.e)) * fade;
        if (berm > 0 && h < shore) h += (shore - h) * berm;
=======
        const berm = (1 - ss(22, 40, sh.e)) * fade;
        const bermY = b.level + 1.5;
        if (berm > 0 && h < bermY) h += (bermY - h) * berm;
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
    // Perimeter embankment guard: ensure ground outside/around basins never leaks below level + 1.5
    // (rock dam crest at t ~ 0.945..0.965 and outer basin side rims; fades out completely before lip)
    if (t > 0.935 && t < 0.978) {
      const b2 = lakes[2];
      const band = ss(0.935, 0.945, t) * (1 - ss(0.962, 0.978, t));
      const latMask = 1 - ss(lk.w * 0.95, lk.w * 1.32, lk.d);
      const minEmbank = b2.level + 1.8;
=======
    // Infinity lake dam embankment crest at t ~ 0.920..0.926 (crest -253.0), dropping cleanly into step 0.93
    if (t > 0.916 && t < 0.936) {
      const b2 = lakes[2];
      const band = ss(0.916, 0.921, t) * (1 - ss(0.926, 0.935, t));
      const latMask = 1 - ss(lk.w * 0.92, lk.w * 1.28, lk.d);
      const minEmbank = b2.crest;
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
  const height = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    return heightRT(r, th);
  };
=======
  const height = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    return heightRT(r, th);
  };

  // Returns null or { top, bottom, c, step, drop } when (u, v) lies inside a terrace step band (|t - c| < 0.012)
  const terraceStep = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    const t = r / R;
    for (let i = 0; i < STEPS.length; i++) {
      const c = STEPS[i][0];
      if (Math.abs(t - c) < 0.012) {
        return { step: i, c, drop: STEPS[i][1], top: heightRT((c - 0.012) * R, th), bottom: heightRT((c + 0.012) * R, th) };
      }
    }
    return null;
  };
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
    const [u0, v0] = toGameUV(r * S, compassDeg);
    const [u, v, rr] = pushOutOfKept(u0, v0, 22);
    return { u, v, r: rr, th: compassDeg, ...extra };
=======
    const [u0, v0] = toGameUV(r * S, compassDeg);
    let [u, v, rr] = pushOutOfKept(u0, v0, 22);
    const t = rr / R;
    for (let i = 0; i < STEPS.length; i++) {
      if (Math.abs(t - STEPS[i][0]) < 0.015) {
        rr = (STEPS[i][0] - 0.016) * R;
        [u, v] = toGameUV(rr, compassDeg);
        break;
      }
    }
    return { u, v, r: rr, th: compassDeg, ...extra };
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
      mkPlanPt(2050, 100, { ridge: 0, radius: 18 * S }),
      mkPlanPt(2050, 230, { ridge: 1, radius: 18 * S }),
      mkPlanPt(2050, 300, { ridge: 2, radius: 18 * S }),
=======
      mkPlanPt(1900, 100, { ridge: 0, radius: 18 * S }),
      mkPlanPt(1900, 230, { ridge: 1, radius: 18 * S }),
      mkPlanPt(1900, 300, { ridge: 2, radius: 18 * S }),
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
      [2200, 300, -162.09, "villas"],
      [-1500, -200, -138.32, "lake"],
      [-2300, 40, -208.45, "lake"],
      [-2000, 600, -165.56, "park"],
      [200, 1700, -158.10, "forest"],
      [150, 2300, -218.77, "forest"],
      [-400, -1700, -138.49, "farms"],
      [500, -2200, -209.74, "farms"],
      [1200, -1200, -101.93, "homes"],
      [-1600, -1600, -173.14, "villas"],
      [-2480, 0, -197.29, "lip"],
      [0, 2490, -198.64, "lip"],
      [1500, 1400, -140.67, "villas"],
    ];
    let ok = true;
    for (let i = 0; i < TESTS.length; i++) {
      const [u, v, expH, expZ] = TESTS[i];
      const gotH = rawHeight(u, v);
      const gotZ = rawZone(u, v);
      if (Math.abs(gotH - expH) > 0.05 || gotZ !== expZ) {
=======
      [2200, 300, -242.73, "villas"],
      [-1500, -200, -138.32, "lake"],
      [-2300, 40, -265.08, "lake"],
      [-2000, 600, -243.82, "park"],
      [200, 1700, -161.12, "forest"],
      [150, 2300, -268.58, "forest"],
      [-400, -1700, -178.49, "farms"],
      [500, -2200, -265.55, "farms"],
      [1200, -1200, -101.93, "homes"],
      [-1600, -1600, -250.56, "villas"],
      [-2480, 0, -317.29, "lip"],
      [0, 2490, -318.64, "lip"],
      [1500, 1400, -203.49, "villas"],
      [2490, 0, -318.64, null],
      [1000, 0, -44.06, null],
    ];
    let ok = true;
    for (let i = 0; i < TESTS.length; i++) {
      const [u, v, expH, expZ] = TESTS[i];
      const gotH = rawHeight(u, v);
      const gotZ = rawZone(u, v);
      if (Math.abs(gotH - expH) > 0.05 || (expZ !== null && gotZ !== expZ)) {
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
    VAL,
    ridges: RIDGES,
=======
    VAL,
    STEPS,
    ridges: RIDGES,
>>>>>>> REPLACE

FILE: 33l-land.js
<<<<<<< SEARCH
    height,
    zone,
=======
    height,
    terraceStep,
    zone,
>>>>>>> REPLACE

FILE: 33r-rim.js
<<<<<<< SEARCH
  const yTop = lipY - 6 * S;      // right under the deck band (-225 at RG=2500)
  const yProm = lipY - 150;       // promenade deck (-350)
=======
  const yTop = lipY - 6 * S;      // right under the deck band (-345 at lipY=-320)
  const yEq = lipY - 50;          // continuous dome equator (-370 at lipY=-320)
  const yProm = lipY - 150;       // promenade deck (-470)
>>>>>>> REPLACE

FILE: 33r-rim.js
<<<<<<< SEARCH
  const evalCanopy = (s) => {
    const u = 1 - s;
    const rOff = 3 * u * u * s * 54 + 3 * u * s * s * 54 + s * s * s * PROM_W;
    const t = 3 * u * u * s * 0.06 + 3 * u * s * s * 0.48 + s * s * s * 1.0;
    return [RG + rOff, yTop - t * wallH];
  };
=======
  // (Round 32) continuous dome lower half: vertical tangent at (RG+45, lipY-50) -> (RG+PROM_W, yProm)
  const evalCanopy = (s) => {
    const u = 1 - s, u2 = u * u, s2 = s * s;
    const rOff = u2 * u * 45 + 3 * u2 * s * 45 + 3 * u * s2 * 41 + s2 * s * PROM_W;
    const y = u2 * u * yEq + 3 * u2 * s * (yEq - 42) + 3 * u * s2 * (yProm + 32) + s2 * s * yProm;
    return [RG + rOff, y];
  };
>>>>>>> REPLACE

FILE: 33r-rim.js
<<<<<<< SEARCH
      b.addBand(p1[0], p1[1], p0[0], p0[1], radSegs, AIR_GAP_A, PI2 - AIR_GAP_A, false, p1[2] / 10.0, p0[2] / 10.0);
=======
      b.addBand(p1[0], p1[1], p0[0], p0[1], radSegs, 0, PI2, false, p1[2] / 10.0, p0[2] / 10.0);
>>>>>>> REPLACE

FILE: 33r-rim.js
<<<<<<< SEARCH
    addSeamTube(RG + 0.7, yTop - 0.3, 0.45);          // top canopy spring seam
    addSeamTube(RG + PROM_W + 0.15, yProm + 0.45, 0.45); // foot canopy seam
    addRim(new THREE.Mesh(b.finish(), canopyGlowMat), 1, sharedGroup);
  }
=======
    // (Round 32) equator glow joins the main dome bottom and the lower sheet; promenade foot seam
    b.addBand(RG + 44.6, yEq - 0.65, RG + 44.6, yEq + 0.65, 224, 0, PI2, false);
    b.addBand(RG + 45.2, yEq, RG + 43.3, yEq, 224, 0, PI2, false);
    addSeamTube(RG + PROM_W + 0.15, yProm + 0.45, 0.45); // foot canopy seam
    addRim(new THREE.Mesh(b.finish(), canopyGlowMat), 1, sharedGroup);
  }

  // (Round 32) Lip 1.1 m glass rail (gaps at the airlock and the 3 valley lookouts) + Emergency Seal shutter strip
  {
    const vSign = (P.x * D.y - P.y * D.x) >= 0 ? 1 : -1;
    const valLook = [[2, 7, 0.4], [168, 6, 2.1], [266, 5, 4.0]];
    const gaps = [];
    for (const [a0, ma, ph] of valLook) {
      const th = a0 + ma * Math.sin(2.6 * PI * 0.986 + ph);
      let ag = (((88 - th) % 360) + 360) % 360 * (PI / 180);
      if (vSign < 0) ag = (PI2 - ag) % PI2;
      const hw = 22.0 / RG;
      gaps.push([ag - hw, ag + hw]);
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
    bMetal.addBand(RG + 0.35, lipY - 2.35, RG + 0.35, lipY - 0.35, 256, 0, PI2, false);
    bMetal.addBand(RG + 0.35, lipY - 2.35, RG - 0.25, lipY - 2.35, 192, 0, PI2, false);
    bMetal.addBand(RG + 0.35, lipY - 0.35, RG - 0.25, lipY - 0.35, 192, 0, PI2, false);
    addRim(new THREE.Mesh(bRail.finish(), canopyMat), 1, sharedGroup);
    const sealMat = farLayer(new THREE.MeshStandardMaterial({
      color: 0x22262e, roughness: 0.52, metalness: 0.78, side: THREE.DoubleSide,
    }), "rimLipSeal", kU);
    addRim(new THREE.Mesh(bMetal.finish(), sealMat), 0, sharedGroup);
  }
>>>>>>> REPLACE
