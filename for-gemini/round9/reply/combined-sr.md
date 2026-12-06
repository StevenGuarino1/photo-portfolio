FILE: 33t-towers.js
<<<<<<< SEARCH
    // Output buckets of primitives in tower-local space: [x, y, z, sx, sy, sz, color, ry?, mode?, rx?, rz?]
    const glassBoxes = [], chamferGlass = [], concreteBoxes = [], chamferConcrete = [];
    const steelBoxes = [], timberBoxes = [], crownLights = [], greenBoxes = [];
    const trees = [], masts = [], beacons = [], lofts = [], propSlots = [];

    const addBox = (arr, x, y, z, sx, sy, sz, col, ry = 0, mode = 0, rx = 0, rz = 0) => {
      if (sx <= 0.02 || sy <= 0.02 || sz <= 0.02) return;
      arr.push([x, y, z, sx, sy, sz, col, ry, mode, rx, rz]);
    };

    const addPerimeterBars = (arr, w, d, y, h, thick, col) => {
      addBox(arr, 0, y, d * 0.5 - thick * 0.5, w, h, thick, col);
      addBox(arr, 0, y, -d * 0.5 + thick * 0.5, w, h, thick, col);
      addBox(arr, w * 0.5 - thick * 0.5, y, 0, thick, h, Math.max(0.1, d - thick * 2), col);
      addBox(arr, -w * 0.5 + thick * 0.5, y, 0, thick, h, Math.max(0.1, d - thick * 2), col);
    };

    const addMullions = (w, d, y0, y1, step, mw, md, col, arr = steelBoxes, cornerCol = col, cSize = 0.36) => {
      const sh = y1 - y0;
      if (sh <= 0.5) return;
      const nx = Math.max(1, Math.min(11, Math.round(w / step) - 1));
      const nz = Math.max(1, Math.min(11, Math.round(d / step) - 1));
      for (let i = 1; i <= nx; i++) {
        const x = -w * 0.5 + (w * i) / (nx + 1);
        addBox(arr, x, y0, d * 0.5 + md * 0.25, mw, sh, md, col);
        addBox(arr, x, y0, -d * 0.5 - md * 0.25, mw, sh, md, col);
      }
      for (let i = 1; i <= nz; i++) {
        const z = -d * 0.5 + (d * i) / (nz + 1);
        addBox(arr, w * 0.5 + md * 0.25, y0, z, md, sh, mw, col);
        addBox(arr, -w * 0.5 - md * 0.25, y0, z, md, sh, mw, col);
      }
      if (cSize > 0) {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          addBox(arr, sx * (w * 0.5 - cSize * 0.22), y0, sz * (d * 0.5 - cSize * 0.22), cSize, sh, cSize, cornerCol);
        }
      }
    };

    const addTerrace = (wOut, dOut, wIn, dIn, y, chamfered = false) => {
      const gapX = (wOut - wIn) * 0.5, gapZ = (dOut - dIn) * 0.5;
      if (gapX < 1.1 && gapZ < 1.1) return;
      if (chamfered) {
        addBox(chamferConcrete, 0, y, 0, wOut + 0.16, 0.35, dOut + 0.16, pal.concrete);
      } else {
        addPerimeterBars(concreteBoxes, wOut, dOut, y, 1.05, 0.26, pal.concrete);
      }
=======
    // Macro buckets (rendered out to swapDist) & near-detail buckets (faded out by ~350 m)
    const glassBoxes = [], chamferGlass = [], concreteBoxes = [], chamferConcrete = [];
    const steelBoxes = [], timberBoxes = [], crownLights = [], greenBoxes = [];
    const dConcrete = [], dSteel = [], dTimber = [], dLights = [];
    const trees = [], masts = [], beacons = [], lofts = [], propSlots = [];

    const addBox = (arr, x, y, z, sx, sy, sz, col, ry = 0, mode = 0, rx = 0, rz = 0) => {
      if (sx <= 0.02 || sy <= 0.02 || sz <= 0.02) return;
      arr.push([x, y, z, sx, sy, sz, col, ry, mode, rx, rz]);
    };

    const addPerimeterBars = (arr, w, d, y, h, thick, col) => {
      addBox(arr, 0, y, d * 0.5 - thick * 0.5, w, h, thick, col);
      addBox(arr, 0, y, -d * 0.5 + thick * 0.5, w, h, thick, col);
      addBox(arr, w * 0.5 - thick * 0.5, y, 0, thick, h, Math.max(0.1, d - thick * 2), col);
      addBox(arr, -w * 0.5 + thick * 0.5, y, 0, thick, h, Math.max(0.1, d - thick * 2), col);
    };

    const addMullions = (w, d, y0, y1, step, mw, md, col, arr = dSteel, cornerCol = col, cSize = 0.36) => {
      const sh = y1 - y0;
      if (sh <= 0.5) return;
      const nx = Math.max(1, Math.min(11, Math.round(w / step) - 1));
      const nz = Math.max(1, Math.min(11, Math.round(d / step) - 1));
      for (let i = 1; i <= nx; i++) {
        const x = -w * 0.5 + (w * i) / (nx + 1);
        addBox(arr, x, y0, d * 0.5 + md * 0.25, mw, sh, md, col);
        addBox(arr, x, y0, -d * 0.5 - md * 0.25, mw, sh, md, col);
      }
      for (let i = 1; i <= nz; i++) {
        const z = -d * 0.5 + (d * i) / (nz + 1);
        addBox(arr, w * 0.5 + md * 0.25, y0, z, md, sh, mw, col);
        addBox(arr, -w * 0.5 - md * 0.25, y0, z, md, sh, mw, col);
      }
      if (cSize > 0) {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          addBox(arr, sx * (w * 0.5 - cSize * 0.22), y0, sz * (d * 0.5 - cSize * 0.22), cSize, sh, cSize, cornerCol);
        }
      }
    };

    const addTerrace = (wOut, dOut, wIn, dIn, y, chamfered = false) => {
      const gapX = (wOut - wIn) * 0.5, gapZ = (dOut - dIn) * 0.5;
      if (gapX < 1.1 && gapZ < 1.1) return;
      if (chamfered) {
        addBox(chamferConcrete, 0, y, 0, wOut + 0.16, 0.42, dOut + 0.16, pal.concrete);
      } else {
        addPerimeterBars(dConcrete, wOut, dOut, y, 1.05, 0.26, pal.concrete);
      }
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
    // Recessed warm-lit street-level lobby glass
    addBox(glassBoxes, 0, 0, 0, lobW, Math.max(2.6, lobbyH - 0.36), lobD, pal.glass, 0, 2);
    // Warm timber ceiling soffit under the colonnade overhang + subtle cove light
    addBox(timberBoxes, 0, lobbyH - 0.36, 0, W0 - 0.25, 0.20, D0 - 0.25, pal.timber);
    addPerimeterBars(crownLights, lobW + 0.35, lobD + 0.35, lobbyH - 0.42, 0.10, 0.12, pal.light);

    // Structural colonnade piers around outer perimeter + warm timber lobby fins
    const pierCol = R() < 0.6 ? pal.concrete : pal.steel;
    const pierArr = pierCol === pal.concrete ? concreteBoxes : steelBoxes;
    const pNx = Math.max(2, Math.min(8, Math.round(W0 / 5.4)));
    const pNz = Math.max(2, Math.min(8, Math.round(D0 / 5.4)));
    for (let i = 0; i <= pNx; i++) {
      const x = -W0 * 0.5 + 0.28 + ((W0 - 0.56) * i) / pNx;
      addBox(pierArr, x, 0, D0 * 0.5 - 0.28, 0.54, lobbyH, 0.54, pierCol);
      addBox(pierArr, x, 0, -D0 * 0.5 + 0.28, 0.54, lobbyH, 0.54, pierCol);
    }
    for (let i = 1; i < pNz; i++) {
      const z = -D0 * 0.5 + 0.28 + ((D0 - 0.56) * i) / pNz;
      addBox(pierArr, W0 * 0.5 - 0.28, 0, z, 0.54, lobbyH, 0.54, pierCol);
      addBox(pierArr, -W0 * 0.5 + 0.28, 0, z, 0.54, lobbyH, 0.54, pierCol);
    }
    // Warm timber vertical fins accenting the lobby glazing (echoing the gallery lobby)
    addMullions(lobW, lobD, 0, lobbyH - 0.38, 3.2, 0.14, 0.36, pal.timber, timberBoxes, pal.steel, 0);

    // Entrance canopy on the wider front face (kept safely clear of roads)
    const frontLongZ = W0 >= D0;
    const frontSgn = R() < 0.5 ? 1 : -1;
    const frontSpan = frontLongZ ? W0 : D0;
    const canW = Math.min(11, Math.max(4.2, frontSpan * 0.38));
    const canProj = opts.canopyOk === false ? 0.9 : 1.9 + R() * 0.7;
    const canY = Math.min(lobbyH - 1.2, 4.35);
    if (frontLongZ) {
      const cz = frontSgn * (D0 * 0.5 + canProj * 0.45);
      addBox(steelBoxes, 0, canY, cz, canW, 0.24, canProj, pal.steel);
      addBox(timberBoxes, 0, canY - 0.08, cz, canW - 0.3, 0.10, canProj - 0.25, pal.timber);
      addBox(crownLights, 0, canY - 0.12, cz, canW - 0.9, 0.06, 0.14, pal.light);
    } else {
      const cx = frontSgn * (W0 * 0.5 + canProj * 0.45);
      addBox(steelBoxes, cx, canY, 0, canProj, 0.24, canW, pal.steel);
      addBox(timberBoxes, cx, canY - 0.08, 0, canProj - 0.25, 0.10, canW - 0.3, pal.timber);
      addBox(crownLights, cx, canY - 0.12, 0, 0.14, 0.06, canW - 0.9, pal.light);
    }

    // Upper podium storeys (between lobbyH and podH)
    addBox(concreteBoxes, 0, lobbyH - 0.18, 0, W0 + 0.16, 0.36, D0 + 0.16, pal.concrete);
    if (podH > lobbyH + 0.5) {
      const pGlassArr = type === 3 ? chamferGlass : glassBoxes;
      addBox(pGlassArr, 0, lobbyH, 0, W0 - 0.24, podH - lobbyH, D0 - 0.24, pal.glass, 0, 1);
      if (type !== 3) addMullions(W0 - 0.12, D0 - 0.12, lobbyH, podH, 3.6, 0.14, 0.28, pal.steel);
      for (let fy = lobbyH + FH; fy < podH - 0.5; fy += FH) {
        addBox(type === 3 ? chamferConcrete : concreteBoxes, 0, fy - 0.15, 0, W0 + 0.16, 0.30, D0 + 0.16, pal.concrete);
      }
    }
    addBox(type === 3 ? chamferConcrete : concreteBoxes, 0, podH - 0.22, 0, W0 + 0.24, 0.42, D0 + 0.24, pal.concrete);

    // ---------- 2. Shaft (5 grounded archetypes) ----------
    let topW = W0, topD = D0, topAng = 0, topIsChamfer = false, topSloped = false;
    const shaftH = Math.max(FH * 2, Htot - podH);

    if (type === 0) {
      // Type 0: Sleek glass curtain wall with slim vertical mullions & express slab bands
      const k = Htot > 100 ? 0.78 + R() * 0.12 : 0.92 + R() * 0.04;
      topW = Math.max(7, W0 * k); topD = Math.max(7, D0 * k);
      addTerrace(W0, D0, topW, topD, podH + 0.16);
      addBox(glassBoxes, 0, podH, 0, topW - 0.16, shaftH, topD - 0.16, pal.glass, 0, 0);
      addMullions(topW, topD, podH, Htot, 3.2 + R() * 0.7, 0.13, 0.30, pal.steel, steelBoxes, pal.steel, 0.40);
      const bandStep = Math.max(FH * 3, Math.round((shaftH / 8) / FH) * FH);
      for (let y = podH + bandStep; y < Htot - FH; y += bandStep) {
        addBox(steelBoxes, 0, y - 0.18, 0, topW + 0.24, 0.38, topD + 0.24, pal.steel);
      }
      // Subtle timber/warm vertical feature accent on one mid-facade band
      if (R() < 0.45 && shaftH > 40) {
        const my = podH + Math.round((shaftH * 0.48) / FH) * FH;
        addBox(timberBoxes, 0, my - 0.24, 0, topW + 0.30, 0.22, topD + 0.30, pal.timber);
      }
    } else if (type === 1) {
      // Type 1: Banded pale concrete + recessed glass (deep horizontal ledges + pilasters)
      const k = Htot > 90 ? 0.84 + R() * 0.10 : 0.95;
      topW = Math.max(7, W0 * k); topD = Math.max(7, D0 * k);
      addTerrace(W0, D0, topW, topD, podH + 0.16);
      addBox(glassBoxes, 0, podH, 0, topW - 0.48, shaftH, topD - 0.48, pal.glass, 0, 1);
      const slabStep = Htot < 65 ? FH : Htot < 150 ? FH * 2 : FH * 3;
      for (let y = podH + slabStep; y <= Htot + 0.1; y += slabStep) {
        addBox(concreteBoxes, 0, y - 0.26, 0, topW + 0.26, 0.48, topD + 0.26, pal.concrete);
      }
      addMullions(topW - 0.04, topD - 0.04, podH, Htot, 6.2 + R() * 1.4, 0.46, 0.52, pal.concrete, concreteBoxes, pal.concrete, 0.62);
      addMullions(topW - 0.36, topD - 0.36, podH, Htot, 3.1, 0.10, 0.20, pal.steel, steelBoxes, pal.steel, 0);
    } else if (type === 2) {
      // Type 2: Setback "wedding cake" with planted terraces and small trees
      const nTiers = Htot > 230 ? 4 : Htot > 125 ? 3 : 2;
      const widths = [0.90, 0.74, 0.58, 0.44];
      let yCur = podH, prevW = W0, prevD = D0;
      for (let t = 0; t < nTiers; t++) {
        const frac = t === nTiers - 1 ? 1 : (t === 0 ? 0.44 : 0.32);
        const yNext = t === nTiers - 1 ? Htot : Math.min(Htot - FH * 3, yCur + Math.max(FH * 3, Math.round((shaftH * frac) / FH) * FH));
        const th = yNext - yCur;
        const wk = widths[t] * (0.94 + R() * 0.08);
        const tw = Math.max(6.5, W0 * wk), td = Math.max(6.5, D0 * wk);
        addTerrace(prevW, prevD, tw, td, yCur + 0.16);
        addBox(glassBoxes, 0, yCur, 0, tw - 0.18, th, td - 0.18, pal.glass, 0, 0);
        addMullions(tw, td, yCur, yNext, 3.4, 0.13, 0.28, pal.steel, steelBoxes, pal.steel, 0.38);
        const bandStep = Math.max(FH * 3, Math.round((th / 4) / FH) * FH);
        for (let y = yCur + bandStep; y < yNext - FH * 0.8; y += bandStep) {
          addBox(concreteBoxes, 0, y - 0.18, 0, tw + 0.22, 0.34, td + 0.22, pal.concrete);
        }
        addBox(concreteBoxes, 0, yNext - 0.22, 0, tw + 0.28, 0.42, td + 0.28, pal.concrete);
        prevW = tw; prevD = td; yCur = yNext;
        topW = tw; topD = td;
      }
    } else if (type === 3) {
      // Type 3: Chamfered-corner slab with real 45 deg beveled facets & chamfered slab rings
      topIsChamfer = true;
      const twoTiers = Htot > 125;
      const tiers = twoTiers ? [[0.90, 0.56], [0.72, 1.0]] : [[Htot > 85 ? 0.88 : 0.95, 1.0]];
      let yCur = podH, prevW = W0, prevD = D0;
      for (let t = 0; t < tiers.length; t++) {
        const [wk, fEnd] = tiers[t];
        const yNext = t === tiers.length - 1 ? Htot : podH + Math.round((shaftH * fEnd) / FH) * FH;
        const tw = Math.max(7.5, W0 * wk), td = Math.max(7.5, D0 * wk), th = yNext - yCur;
        if (t > 0 || wk < 0.93) addTerrace(prevW, prevD, tw, td, yCur + 0.16, true);
        addBox(chamferGlass, 0, yCur, 0, tw - 0.16, th, td - 0.16, pal.glass, 0, 0);
        const bandStep = Math.max(FH * 3, Math.round((th / 7) / FH) * FH);
        for (let y = yCur + bandStep; y <= yNext + 0.05; y += bandStep) {
          addBox(chamferConcrete, 0, y - 0.20, 0, tw + 0.28, 0.38, td + 0.28, pal.concrete);
        }
        // Straight-face mullions (kept inside the 0.14 corner chamfer) + corner frame fins
        const c = 0.145;
        const nx = Math.max(2, Math.min(9, Math.round((tw * (1 - 2 * c)) / 3.4)));
        const nz = Math.max(2, Math.min(9, Math.round((td * (1 - 2 * c)) / 3.4)));
        for (let i = 0; i <= nx; i++) {
          const x = tw * (-0.5 + c + ((1 - 2 * c) * i) / nx);
          addBox(steelBoxes, x, yCur, td * 0.5 + 0.08, 0.15, th, 0.28, pal.steel);
          addBox(steelBoxes, x, yCur, -td * 0.5 - 0.08, 0.15, th, 0.28, pal.steel);
        }
        for (let i = 0; i <= nz; i++) {
          const z = td * (-0.5 + c + ((1 - 2 * c) * i) / nz);
          addBox(steelBoxes, tw * 0.5 + 0.08, yCur, z, 0.28, th, 0.15, pal.steel);
          addBox(steelBoxes, -tw * 0.5 - 0.08, yCur, z, 0.28, th, 0.15, pal.steel);
        }
        prevW = tw; prevD = td; yCur = yNext;
        topW = tw; topD = td;
      }
    } else {
      // Type 4: Slight architectural twist (4a) OR tapered & angled-crown tower (4b)
      const isTwist = R() < 0.52;
      const k0 = 0.86 + R() * 0.06;
      const bw = Math.max(9, W0 * k0), bd = Math.max(9, D0 * k0);
      addTerrace(W0, D0, bw, bd, podH + 0.16);
      if (isTwist) {
        const twistAng = (R() < 0.5 ? 1 : -1) * (0.24 + R() * 0.20); // 14..25 deg
        const taper = 0.85 + R() * 0.06;
        const segs = Math.max(5, Math.min(12, Math.round(shaftH / 18)));
        lofts.push({ kind: "twist", y0: podH, y1: Htot, bw, bd, twistAng, taper, segs, glass: pal.glass, frame: pal.steel, slab: pal.concrete });
        topW = bw * taper; topD = bd * taper; topAng = twistAng; topIsChamfer = true;
      } else {
        const taper = 0.76 + R() * 0.08;
        const slopeAxis = bw >= bd ? "x" : "z";
        const slopeDir = R() < 0.5 ? 1 : -1;
        const slopeDrop = Math.min(shaftH * 0.16, Math.max(bw, bd) * 0.55);
        const segs = Math.max(4, Math.min(8, Math.round(shaftH / 24)));
        lofts.push({ kind: "taper", y0: podH, y1: Htot, bw, bd, taper, slopeAxis, slopeDir, slopeDrop, segs, glass: pal.glass, frame: pal.steel, slab: pal.concrete });
        topW = bw * taper; topD = bd * taper; topSloped = true;
        // Lit accent bar along the high diagonal ridge of the angled crown
        if (slopeAxis === "x") {
          addBox(crownLights, slopeDir * (topW * 0.48), Htot + 0.08, 0, 0.22, 0.24, topD * 0.92, pal.light);
        } else {
          addBox(crownLights, 0, Htot + 0.08, slopeDir * (topD * 0.48), topW * 0.92, 0.24, 0.22, pal.light);
        }
      }
    }

    // ---------- 3. Crown (plant room, lit fins, garden roof, or slim mast on tallest) ----------
    const rCrown = R();
    const crownType = opts.hasBeacon ? 3 : (topSloped ? 2 : rCrown < 0.34 ? 0 : rCrown < 0.72 ? 1 : 2);

    if (!topSloped) {
      const ca = topAng;
      const putRot = (arr, lx, y, lz, sx, sy, sz, col, mode = 0) => {
        const c = Math.cos(ca), s = Math.sin(ca);
        addBox(arr, lx * c + lz * s, y, -lx * s + lz * c, sx, sy, sz, col, ca, mode);
      };
      if (crownType === 0) {
        // Rooftop garden: low parapet, planted beds, timber deck/pergola, small trees, stair pavilion
        if (topIsChamfer) putRot(chamferConcrete, 0, Htot, 0, topW + 0.15, 0.95, topD + 0.15, pal.concrete);
        else {
          putRot(concreteBoxes, 0, Htot, topD * 0.5 - 0.16, topW, 1.05, 0.30, pal.concrete);
          putRot(concreteBoxes, 0, Htot, -topD * 0.5 + 0.16, topW, 1.05, 0.30, pal.concrete);
          putRot(concreteBoxes, topW * 0.5 - 0.16, Htot, 0, 0.30, 1.05, topD - 0.6, pal.concrete);
          putRot(concreteBoxes, -topW * 0.5 + 0.16, Htot, 0, 0.30, 1.05, topD - 0.6, pal.concrete);
        }
        putRot(greenBoxes, 0, Htot + 0.05, 0, topW * 0.72, 0.45, topD * 0.72, pal.green);
        putRot(timberBoxes, 0, Htot + 0.50, 0, topW * 0.36, 0.14, topD * 0.36, pal.timber);
        putRot(concreteBoxes, topW * 0.18, Htot + 0.05, -topD * 0.18, Math.max(3, topW * 0.26), 3.2, Math.max(3, topD * 0.26), pal.concrete);
        const nT = Math.min(8, Math.max(3, Math.floor((topW * topD) / 55)));
        for (let k = 0; k < nT; k++) {
          const lx = (R() - 0.5) * topW * 0.58, lz = (R() - 0.5) * topD * 0.58;
          if (lx > topW * 0.02 && lz < -topD * 0.02) continue;
          const c = Math.cos(ca), s = Math.sin(ca);
          trees.push([lx * c + lz * s, Htot + 0.45, -lx * s + lz * c, 0.75 + R() * 0.5, R() * 6.28]);
        }
        // Subtle perimeter night light line
        putRot(crownLights, 0, Htot + 0.96, topD * 0.48, topW * 0.82, 0.12, 0.14, pal.light);
        putRot(crownLights, 0, Htot + 0.96, -topD * 0.48, topW * 0.82, 0.12, 0.14, pal.light);
      } else if (crownType === 1 || crownType === 3) {
        // Lit architectural crown screen with rhythmic vertical steel fins & night light strips
        const crH = Math.min(9.5, Math.max(3.8, Htot * 0.032));
        putRot(concreteBoxes, 0, Htot, 0, topW * 0.64, crH * 0.72, topD * 0.64, pal.steel);
        const nx = Math.max(3, Math.min(10, Math.round(topW / 3.0)));
        const nz = Math.max(3, Math.min(10, Math.round(topD / 3.0)));
        for (let i = 0; i <= nx; i++) {
          const x = -topW * 0.44 + (topW * 0.88 * i) / nx;
          putRot(steelBoxes, x, Htot, topD * 0.47, 0.18, crH, 0.45, pal.steel);
          putRot(steelBoxes, x, Htot, -topD * 0.47, 0.18, crH, 0.45, pal.steel);
          if (i % 2 === 0) {
            putRot(crownLights, x, Htot + 0.4, topD * 0.49, 0.10, crH - 0.6, 0.10, pal.light);
            putRot(crownLights, x, Htot + 0.4, -topD * 0.49, 0.10, crH - 0.6, 0.10, pal.light);
          }
        }
        for (let i = 1; i < nz; i++) {
          const z = -topD * 0.44 + (topD * 0.88 * i) / nz;
          putRot(steelBoxes, topW * 0.47, Htot, z, 0.45, crH, 0.18, pal.steel);
          putRot(steelBoxes, -topW * 0.47, Htot, z, 0.45, crH, 0.18, pal.steel);
          if (i % 2 === 0) {
            putRot(crownLights, topW * 0.49, Htot + 0.4, z, 0.10, crH - 0.6, 0.10, pal.light);
            putRot(crownLights, -topW * 0.49, Htot + 0.4, z, 0.10, crH - 0.6, 0.10, pal.light);
          }
        }
        // Horizontal top light rail
        putRot(crownLights, 0, Htot + crH - 0.25, topD * 0.47, topW * 0.88, 0.16, 0.16, pal.light);
        putRot(crownLights, 0, Htot + crH - 0.25, -topD * 0.47, topW * 0.88, 0.16, 0.16, pal.light);
        putRot(crownLights, topW * 0.47, Htot + crH - 0.25, 0, 0.16, 0.16, topD * 0.88, pal.light);
        putRot(crownLights, -topW * 0.47, Htot + crH - 0.25, 0, 0.16, 0.16, topD * 0.88, pal.light);
      } else {
        // Louvered mechanical plant room + sedum green border + subtle cornice light
        const prH = 3.8 + R() * 2.4;
        const pw = topW * 0.60, pd = topD * 0.60;
        putRot(greenBoxes, 0, Htot + 0.04, 0, topW * 0.82, 0.28, topD * 0.82, pal.green);
        putRot(concreteBoxes, 0, Htot, 0, pw, prH, pd, pal.concrete);
        for (let ly = 0.8; ly < prH - 0.6; ly += 0.9) {
          putRot(steelBoxes, 0, Htot + ly, 0, pw + 0.22, 0.16, pd + 0.22, pal.steel);
        }
        putRot(crownLights, 0, Htot + prH - 0.18, 0, pw + 0.30, 0.14, pd + 0.30, pal.light);
      }
    }

    // Slim architectural mast & red aircraft beacon on the tallest 3-4 towers
    if (opts.hasBeacon) {
      const mH = 26 + R() * 20;
      const baseY = topSloped ? Htot - 1.5 : Htot + 2.5;
      masts.push([0, baseY, 0, 0.48, mH, pal.steel]);
      beacons.push([0, baseY + mH + 0.4, 0, 0.85]);
    }

    // ---------- 4. Base prop slots (2-4 clear pavement spots per lot for benches/planters later) ----------
    const kinds = ["bench", "planter", "bench", "planter"];
    const slotCount = 2 + Math.floor(R() * 3); // 2..4
    for (let k = 0; k < slotCount; k++) {
      const sgn = k % 2 === 0 ? 1 : -1;
      const side = k < 2 ? frontSgn : -frontSgn;
      const frac = 0.24 + (k % 2) * 0.10;
      const lx = frontLongZ ? sgn * W0 * frac : side * (W0 * 0.5 + 0.35);
      const lz = frontLongZ ? side * (D0 * 0.5 + 0.35) : sgn * D0 * frac;
      const ang = frontLongZ ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      propSlots.push({ kind: kinds[k], lx, lz, ang, side });
    }

    return {
      type, crownType, podH, W: W0, D: D0, h: Htot, palette: pal,
      glassBoxes, chamferGlass, concreteBoxes, chamferConcrete,
      steelBoxes, timberBoxes, crownLights, greenBoxes,
      trees, masts, beacons, lofts, propSlots,
    };
=======
    // Recessed warm-lit street-level lobby glass (macro) + detail soffit/cove/piers/fins/canopy
    addBox(glassBoxes, 0, 0, 0, lobW, Math.max(2.6, lobbyH - 0.36), lobD, pal.glass, 0, 2);
    addBox(dTimber, 0, lobbyH - 0.36, 0, W0 - 0.25, 0.20, D0 - 0.25, pal.timber);
    addPerimeterBars(dLights, lobW + 0.35, lobD + 0.35, lobbyH - 0.42, 0.10, 0.12, pal.light);

    const pierCol = R() < 0.6 ? pal.concrete : pal.steel;
    const pierArr = pierCol === pal.concrete ? dConcrete : dSteel;
    const pNx = Math.max(2, Math.min(8, Math.round(W0 / 5.4)));
    const pNz = Math.max(2, Math.min(8, Math.round(D0 / 5.4)));
    for (let i = 0; i <= pNx; i++) {
      const x = -W0 * 0.5 + 0.28 + ((W0 - 0.56) * i) / pNx;
      addBox(pierArr, x, 0, D0 * 0.5 - 0.28, 0.54, lobbyH, 0.54, pierCol);
      addBox(pierArr, x, 0, -D0 * 0.5 + 0.28, 0.54, lobbyH, 0.54, pierCol);
    }
    for (let i = 1; i < pNz; i++) {
      const z = -D0 * 0.5 + 0.28 + ((D0 - 0.56) * i) / pNz;
      addBox(pierArr, W0 * 0.5 - 0.28, 0, z, 0.54, lobbyH, 0.54, pierCol);
      addBox(pierArr, -W0 * 0.5 + 0.28, 0, z, 0.54, lobbyH, 0.54, pierCol);
    }
    addMullions(lobW, lobD, 0, lobbyH - 0.38, 3.2, 0.14, 0.36, pal.timber, dTimber, pal.steel, 0);

    const frontLongZ = W0 >= D0;
    const frontSgn = R() < 0.5 ? 1 : -1;
    const frontSpan = frontLongZ ? W0 : D0;
    const canW = Math.min(11, Math.max(4.2, frontSpan * 0.38));
    const canProj = opts.canopyOk === false ? 0.9 : 1.9 + R() * 0.7;
    const canY = Math.min(lobbyH - 1.2, 4.35);
    if (frontLongZ) {
      const cz = frontSgn * (D0 * 0.5 + canProj * 0.45);
      addBox(dSteel, 0, canY, cz, canW, 0.24, canProj, pal.steel);
      addBox(dTimber, 0, canY - 0.08, cz, canW - 0.3, 0.10, canProj - 0.25, pal.timber);
      addBox(dLights, 0, canY - 0.12, cz, canW - 0.9, 0.06, 0.14, pal.light);
    } else {
      const cx = frontSgn * (W0 * 0.5 + canProj * 0.45);
      addBox(dSteel, cx, canY, 0, canProj, 0.24, canW, pal.steel);
      addBox(dTimber, cx, canY - 0.08, 0, canProj - 0.25, 0.10, canW - 0.3, pal.timber);
      addBox(dLights, cx, canY - 0.12, 0, 0.14, 0.06, canW - 0.9, pal.light);
    }

    // Upper podium storeys (between lobbyH and podH)
    addBox(concreteBoxes, 0, lobbyH - 0.22, 0, W0 + 0.16, 0.44, D0 + 0.16, pal.concrete);
    if (podH > lobbyH + 0.5) {
      const pGlassArr = type === 3 ? chamferGlass : glassBoxes;
      addBox(pGlassArr, 0, lobbyH, 0, W0 - 0.24, podH - lobbyH, D0 - 0.24, pal.glass, 0, 1);
      if (type !== 3) addMullions(W0 - 0.12, D0 - 0.12, lobbyH, podH, 3.6, 0.14, 0.28, pal.steel, dSteel);
      for (let fy = lobbyH + FH; fy < podH - 0.5; fy += FH) {
        addBox(type === 3 ? chamferConcrete : dConcrete, 0, fy - 0.15, 0, W0 + 0.16, 0.30, D0 + 0.16, pal.concrete);
      }
    }
    addBox(type === 3 ? chamferConcrete : concreteBoxes, 0, podH - 0.26, 0, W0 + 0.24, 0.52, D0 + 0.24, pal.concrete);

    // ---------- 2. Shaft (5 grounded archetypes; thin mullions/pilasters go to detail) ----------
    let topW = W0, topD = D0, topAng = 0, topIsChamfer = false, topSloped = false;
    const shaftH = Math.max(FH * 2, Htot - podH);

    if (type === 0) {
      const k = Htot > 100 ? 0.78 + R() * 0.12 : 0.92 + R() * 0.04;
      topW = Math.max(7, W0 * k); topD = Math.max(7, D0 * k);
      addTerrace(W0, D0, topW, topD, podH + 0.16);
      addBox(glassBoxes, 0, podH, 0, topW - 0.16, shaftH, topD - 0.16, pal.glass, 0, 0);
      addMullions(topW, topD, podH, Htot, 3.2 + R() * 0.7, 0.13, 0.30, pal.steel, dSteel, pal.steel, 0.40);
      const bandStep = Math.max(FH * 4, Math.round((shaftH / 6) / FH) * FH);
      for (let y = podH + bandStep; y < Htot - FH; y += bandStep) {
        addBox(steelBoxes, 0, y - 0.24, 0, topW + 0.26, 0.52, topD + 0.26, pal.steel);
      }
      if (R() < 0.45 && shaftH > 40) {
        const my = podH + Math.round((shaftH * 0.48) / FH) * FH;
        addBox(timberBoxes, 0, my - 0.28, 0, topW + 0.32, 0.42, topD + 0.32, pal.timber);
      }
    } else if (type === 1) {
      const k = Htot > 90 ? 0.84 + R() * 0.10 : 0.95;
      topW = Math.max(7, W0 * k); topD = Math.max(7, D0 * k);
      addTerrace(W0, D0, topW, topD, podH + 0.16);
      addBox(glassBoxes, 0, podH, 0, topW - 0.48, shaftH, topD - 0.48, pal.glass, 0, 1);
      const slabStep = Htot < 65 ? FH : Htot < 150 ? FH * 2 : FH * 3;
      const macroMod = Htot < 150 ? 2 : 1;
      let si = 0;
      for (let y = podH + slabStep; y <= Htot + 0.1; y += slabStep, si++) {
        const isMacro = si % macroMod === 0 || y + slabStep > Htot + 0.1;
        addBox(isMacro ? concreteBoxes : dConcrete, 0, y - 0.28, 0, topW + 0.28, isMacro ? 0.60 : 0.44, topD + 0.28, pal.concrete);
      }
      addMullions(topW - 0.04, topD - 0.04, podH, Htot, 6.2 + R() * 1.4, 0.46, 0.52, pal.concrete, dConcrete, pal.concrete, 0.62);
      addMullions(topW - 0.36, topD - 0.36, podH, Htot, 3.1, 0.10, 0.20, pal.steel, dSteel, pal.steel, 0);
    } else if (type === 2) {
      const nTiers = Htot > 230 ? 4 : Htot > 125 ? 3 : 2;
      const widths = [0.90, 0.74, 0.58, 0.44];
      let yCur = podH, prevW = W0, prevD = D0;
      for (let t = 0; t < nTiers; t++) {
        const frac = t === nTiers - 1 ? 1 : (t === 0 ? 0.44 : 0.32);
        const yNext = t === nTiers - 1 ? Htot : Math.min(Htot - FH * 3, yCur + Math.max(FH * 3, Math.round((shaftH * frac) / FH) * FH));
        const th = yNext - yCur;
        const wk = widths[t] * (0.94 + R() * 0.08);
        const tw = Math.max(6.5, W0 * wk), td = Math.max(6.5, D0 * wk);
        addTerrace(prevW, prevD, tw, td, yCur + 0.16);
        addBox(glassBoxes, 0, yCur, 0, tw - 0.18, th, td - 0.18, pal.glass, 0, 0);
        addMullions(tw, td, yCur, yNext, 3.4, 0.13, 0.28, pal.steel, dSteel, pal.steel, 0.38);
        const bandStep = Math.max(FH * 3, Math.round((th / 4) / FH) * FH);
        for (let y = yCur + bandStep; y < yNext - FH * 0.8; y += bandStep) {
          addBox(dConcrete, 0, y - 0.18, 0, tw + 0.22, 0.34, td + 0.22, pal.concrete);
        }
        addBox(concreteBoxes, 0, yNext - 0.26, 0, tw + 0.30, 0.52, td + 0.30, pal.concrete);
        prevW = tw; prevD = td; yCur = yNext;
        topW = tw; topD = td;
      }
    } else if (type === 3) {
      topIsChamfer = true;
      const twoTiers = Htot > 125;
      const tiers = twoTiers ? [[0.90, 0.56], [0.72, 1.0]] : [[Htot > 85 ? 0.88 : 0.95, 1.0]];
      let yCur = podH, prevW = W0, prevD = D0;
      for (let t = 0; t < tiers.length; t++) {
        const [wk, fEnd] = tiers[t];
        const yNext = t === tiers.length - 1 ? Htot : podH + Math.round((shaftH * fEnd) / FH) * FH;
        const tw = Math.max(7.5, W0 * wk), td = Math.max(7.5, D0 * wk), th = yNext - yCur;
        if (t > 0 || wk < 0.93) addTerrace(prevW, prevD, tw, td, yCur + 0.16, true);
        addBox(chamferGlass, 0, yCur, 0, tw - 0.16, th, td - 0.16, pal.glass, 0, 0);
        const bandStep = Math.max(FH * 4, Math.round((th / 5) / FH) * FH);
        for (let y = yCur + bandStep; y <= yNext + 0.05; y += bandStep) {
          addBox(chamferConcrete, 0, y - 0.24, 0, tw + 0.30, 0.52, td + 0.30, pal.concrete);
        }
        const c = 0.145;
        const nx = Math.max(2, Math.min(9, Math.round((tw * (1 - 2 * c)) / 3.4)));
        const nz = Math.max(2, Math.min(9, Math.round((td * (1 - 2 * c)) / 3.4)));
        for (let i = 0; i <= nx; i++) {
          const x = tw * (-0.5 + c + ((1 - 2 * c) * i) / nx);
          addBox(dSteel, x, yCur, td * 0.5 + 0.08, 0.15, th, 0.28, pal.steel);
          addBox(dSteel, x, yCur, -td * 0.5 - 0.08, 0.15, th, 0.28, pal.steel);
        }
        for (let i = 0; i <= nz; i++) {
          const z = td * (-0.5 + c + ((1 - 2 * c) * i) / nz);
          addBox(dSteel, tw * 0.5 + 0.08, yCur, z, 0.28, th, 0.15, pal.steel);
          addBox(dSteel, -tw * 0.5 - 0.08, yCur, z, 0.28, th, 0.15, pal.steel);
        }
        prevW = tw; prevD = td; yCur = yNext;
        topW = tw; topD = td;
      }
    } else {
      const isTwist = R() < 0.52;
      const k0 = 0.86 + R() * 0.06;
      const bw = Math.max(9, W0 * k0), bd = Math.max(9, D0 * k0);
      addTerrace(W0, D0, bw, bd, podH + 0.16);
      if (isTwist) {
        const twistAng = (R() < 0.5 ? 1 : -1) * (0.24 + R() * 0.20);
        const taper = 0.85 + R() * 0.06;
        const segs = Math.max(5, Math.min(12, Math.round(shaftH / 18)));
        lofts.push({ kind: "twist", y0: podH, y1: Htot, bw, bd, twistAng, taper, segs, glass: pal.glass, frame: pal.steel, slab: pal.concrete });
        topW = bw * taper; topD = bd * taper; topAng = twistAng; topIsChamfer = true;
      } else {
        const taper = 0.76 + R() * 0.08;
        const slopeAxis = bw >= bd ? "x" : "z";
        const slopeDir = R() < 0.5 ? 1 : -1;
        const slopeDrop = Math.min(shaftH * 0.16, Math.max(bw, bd) * 0.55);
        const segs = Math.max(4, Math.min(8, Math.round(shaftH / 24)));
        lofts.push({ kind: "taper", y0: podH, y1: Htot, bw, bd, taper, slopeAxis, slopeDir, slopeDrop, segs, glass: pal.glass, frame: pal.steel, slab: pal.concrete });
        topW = bw * taper; topD = bd * taper; topSloped = true;
        if (slopeAxis === "x") {
          addBox(crownLights, slopeDir * (topW * 0.48), Htot + 0.08, 0, 0.40, 0.42, topD * 0.92, pal.light);
        } else {
          addBox(crownLights, 0, Htot + 0.08, slopeDir * (topD * 0.48), topW * 0.92, 0.42, 0.40, pal.light);
        }
      }
    }

    // ---------- 3. Crown (macro silhouette kept at mid LOD; thin fins/louvers/trees in detail) ----------
    const rCrown = R();
    const crownType = opts.hasBeacon ? 3 : (topSloped ? 2 : rCrown < 0.34 ? 0 : rCrown < 0.72 ? 1 : 2);

    if (!topSloped) {
      const ca = topAng;
      const putRot = (arr, lx, y, lz, sx, sy, sz, col, mode = 0) => {
        const c = Math.cos(ca), s = Math.sin(ca);
        addBox(arr, lx * c + lz * s, y, -lx * s + lz * c, sx, sy, sz, col, ca, mode);
      };
      if (crownType === 0) {
        if (topIsChamfer) putRot(chamferConcrete, 0, Htot, 0, topW + 0.15, 0.95, topD + 0.15, pal.concrete);
        else {
          putRot(concreteBoxes, 0, Htot, topD * 0.5 - 0.22, topW, 1.05, 0.44, pal.concrete);
          putRot(concreteBoxes, 0, Htot, -topD * 0.5 + 0.22, topW, 1.05, 0.44, pal.concrete);
          putRot(concreteBoxes, topW * 0.5 - 0.22, Htot, 0, 0.44, 1.05, topD - 0.8, pal.concrete);
          putRot(concreteBoxes, -topW * 0.5 + 0.22, Htot, 0, 0.44, 1.05, topD - 0.8, pal.concrete);
        }
        putRot(greenBoxes, 0, Htot + 0.05, 0, topW * 0.72, 0.45, topD * 0.72, pal.green);
        putRot(timberBoxes, 0, Htot + 0.50, 0, topW * 0.36, 0.18, topD * 0.36, pal.timber);
        putRot(concreteBoxes, topW * 0.18, Htot + 0.05, -topD * 0.18, Math.max(3, topW * 0.26), 3.2, Math.max(3, topD * 0.26), pal.concrete);
        const nT = Math.min(8, Math.max(3, Math.floor((topW * topD) / 55)));
        for (let k = 0; k < nT; k++) {
          const lx = (R() - 0.5) * topW * 0.58, lz = (R() - 0.5) * topD * 0.58;
          if (lx > topW * 0.02 && lz < -topD * 0.02) continue;
          const c = Math.cos(ca), s = Math.sin(ca);
          trees.push([lx * c + lz * s, Htot + 0.45, -lx * s + lz * c, 0.75 + R() * 0.5, R() * 6.28]);
        }
        putRot(crownLights, 0, Htot + 0.90, topD * 0.48, topW * 0.82, 0.34, 0.32, pal.light);
        putRot(crownLights, 0, Htot + 0.90, -topD * 0.48, topW * 0.82, 0.34, 0.32, pal.light);
      } else if (crownType === 1 || crownType === 3) {
        const crH = Math.min(9.5, Math.max(3.8, Htot * 0.032));
        putRot(concreteBoxes, 0, Htot, 0, topW * 0.68, crH * 0.78, topD * 0.68, pal.steel);
        // Macro crown frame (4 corner piers + top rim + horizontal light rail)
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          putRot(steelBoxes, sx * topW * 0.46, Htot, sz * topD * 0.46, 0.55, crH, 0.55, pal.steel);
        }
        putRot(steelBoxes, 0, Htot + crH - 0.52, topD * 0.46, topW * 0.94, 0.46, 0.46, pal.steel);
        putRot(steelBoxes, 0, Htot + crH - 0.52, -topD * 0.46, topW * 0.94, 0.46, 0.46, pal.steel);
        putRot(steelBoxes, topW * 0.46, Htot + crH - 0.52, 0, 0.46, 0.46, topD * 0.94, pal.steel);
        putRot(steelBoxes, -topW * 0.46, Htot + crH - 0.52, 0, 0.46, 0.46, topD * 0.94, pal.steel);
        putRot(crownLights, 0, Htot + crH - 0.38, topD * 0.48, topW * 0.88, 0.42, 0.30, pal.light);
        putRot(crownLights, 0, Htot + crH - 0.38, -topD * 0.48, topW * 0.88, 0.42, 0.30, pal.light);
        putRot(crownLights, topW * 0.48, Htot + crH - 0.38, 0, 0.30, 0.42, topD * 0.88, pal.light);
        putRot(crownLights, -topW * 0.48, Htot + crH - 0.38, 0, 0.30, 0.42, topD * 0.88, pal.light);
        // Near-detail rhythmic vertical fins & vertical light strips
        const nx = Math.max(3, Math.min(10, Math.round(topW / 3.0)));
        const nz = Math.max(3, Math.min(10, Math.round(topD / 3.0)));
        for (let i = 1; i < nx; i++) {
          const x = -topW * 0.44 + (topW * 0.88 * i) / nx;
          putRot(dSteel, x, Htot, topD * 0.47, 0.18, crH, 0.45, pal.steel);
          putRot(dSteel, x, Htot, -topD * 0.47, 0.18, crH, 0.45, pal.steel);
          if (i % 2 === 0) {
            putRot(dLights, x, Htot + 0.4, topD * 0.49, 0.10, crH - 0.8, 0.10, pal.light);
            putRot(dLights, x, Htot + 0.4, -topD * 0.49, 0.10, crH - 0.8, 0.10, pal.light);
          }
        }
        for (let i = 1; i < nz; i++) {
          const z = -topD * 0.44 + (topD * 0.88 * i) / nz;
          putRot(dSteel, topW * 0.47, Htot, z, 0.45, crH, 0.18, pal.steel);
          putRot(dSteel, -topW * 0.47, Htot, z, 0.45, crH, 0.18, pal.steel);
          if (i % 2 === 0) {
            putRot(dLights, topW * 0.49, Htot + 0.4, z, 0.10, crH - 0.8, 0.10, pal.light);
            putRot(dLights, -topW * 0.49, Htot + 0.4, z, 0.10, crH - 0.8, 0.10, pal.light);
          }
        }
      } else {
        const prH = 3.8 + R() * 2.4;
        const pw = topW * 0.60, pd = topD * 0.60;
        putRot(greenBoxes, 0, Htot + 0.04, 0, topW * 0.82, 0.28, topD * 0.82, pal.green);
        putRot(concreteBoxes, 0, Htot, 0, pw, prH, pd, pal.concrete);
        for (let ly = 0.8; ly < prH - 0.6; ly += 0.9) {
          putRot(dSteel, 0, Htot + ly, 0, pw + 0.22, 0.16, pd + 0.22, pal.steel);
        }
        putRot(crownLights, 0, Htot + prH - 0.26, 0, pw + 0.34, 0.36, pd + 0.34, pal.light);
      }
    }

    if (opts.hasBeacon) {
      const mH = 26 + R() * 20;
      const baseY = topSloped ? Htot - 1.5 : Htot + 2.5;
      masts.push([0, baseY, 0, 0.48, mH, pal.steel]);
      beacons.push([0, baseY + mH + 0.4, 0, 0.85]);
    }

    const kinds = ["bench", "planter", "bench", "planter"];
    const slotCount = 2 + Math.floor(R() * 3);
    for (let k = 0; k < slotCount; k++) {
      const sgn = k % 2 === 0 ? 1 : -1;
      const side = k < 2 ? frontSgn : -frontSgn;
      const frac = 0.24 + (k % 2) * 0.10;
      const lx = frontLongZ ? sgn * W0 * frac : side * (W0 * 0.5 + 0.35);
      const lz = frontLongZ ? side * (D0 * 0.5 + 0.35) : sgn * D0 * frac;
      const ang = frontLongZ ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      propSlots.push({ kind: kinds[k], lx, lz, ang, side });
    }

    return {
      type, crownType, podH, W: W0, D: D0, h: Htot, palette: pal,
      glassBoxes, chamferGlass, concreteBoxes, chamferConcrete,
      steelBoxes, timberBoxes, crownLights, greenBoxes,
      dConcrete, dSteel, dTimber, dLights,
      trees, masts, beacons, lofts, propSlots,
    };
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
  const TOWER_DITHER_CLIP = `if (uTowerEye.z > 0.5 && vSwap.z > 0.5) {
  float swD = length(vSwap.xy - uTowerEye.xy) - vSwap.z;
  if (swD > 235.0) {
    float swT = smoothstep(235.0, 265.0, swD);
    if (tBayer4(gl_FragCoord.xy) < swT) discard;
  }
}`;
=======
  const TOWER_PULSE_GLSL = `
float tPulse(float x, float a, float b, float fw) {
  float w = max(fw, 1e-4);
  float len = b - a;
  if (w >= 1.35) return len;
  float x0 = x - 0.5 * w, x1 = x + 0.5 * w;
  float i0 = floor(x0) * len + clamp(fract(x0) - a, 0.0, len);
  float i1 = floor(x1) * len + clamp(fract(x1) - a, 0.0, len);
  return mix(clamp((i1 - i0) / w, 0.0, 1.0), len, smoothstep(0.65, 1.35, w));
}`;

  const TOWER_DITHER_CLIP = `if (uTowerEye.z > 0.5 && vSwap.z > 0.5) {
  float swD = length(vSwap.xy - uTowerEye.xy) - vSwap.z;
  float sw0 = uTowerEye.z - 15.0;
  float swT = swD > sw0 ? smoothstep(sw0, uTowerEye.z + 15.0, swD) : 0.0;
  if (vSwap.w > 0.5) swT = max(swT, smoothstep(vSwap.w - 100.0, vSwap.w, swD));
  if (swT > 0.001 && tBayer4(gl_FragCoord.xy) < swT) discard;
}`;

  const TOWER_DETAIL_CLIP = `if (uTowerEye.z > 0.5 && vSwap.z > 0.5 && vSwap.w > 0.5) {
  float swD = length(vSwap.xy - uTowerEye.xy) - vSwap.z;
  float swT = smoothstep(vSwap.w - 100.0, vSwap.w, swD);
  if (swT > 0.001 && tBayer4(gl_FragCoord.xy) < swT) discard;
}`;
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
    const useDither = !!markSwap;

    const rotFor = (a) => {
=======
    const useDither = !!markSwap;
    const clipGLSL = useDither ? TOWER_DITHER_CLIP : TOWER_DETAIL_CLIP;

    const swapDistForTier = () => {
      if (typeof tierName === "string") {
        return tierName === "ultra" ? 1700 : tierName === "high" ? 900 : tierName === "medium" ? 280 : 0;
      }
      if (typeof Q === "object" && Q) {
        return Q.ultra ? 1700 : Q.density >= 1 ? 900 : Q.density >= 0.5 ? 280 : 0;
      }
      return 0;
    };

    const rotFor = (a) => {
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
attribute vec3 aSwap;
attribute float aMode;
varying vec3 vCP;
varying vec3 vCN;
varying vec2 vSeed;
varying float vBase;
varying vec3 vSwap;
varying float vMode;`).replace("#include <begin_vertex>", `#include <begin_vertex>
=======
attribute vec4 aSwap;
attribute float aMode;
varying vec3 vCP;
varying vec3 vCN;
varying vec2 vSeed;
varying float vBase;
varying vec4 vSwap;
varying float vMode;`).replace("#include <begin_vertex>", `#include <begin_vertex>
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
varying vec3 vSwap;
varying float vMode;
uniform float uNight;
uniform vec3 uTowerEye;
float tHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
${TOWER_BAYER_GLSL}`).replace("#include <clipping_planes_fragment>", `${useDither ? TOWER_DITHER_CLIP : ""}
#include <clipping_planes_fragment>`).replace("#include <color_fragment>", `#include <color_fragment>
        float tRoof = step(0.55, vCN.y);
        vec3 tTint = diffuseColor.rgb;
        vec3 tEm = vec3(0.0);
        float tGlass = 0.0;
        if (tRoof > 0.5) {
          float gN = tHash(vec3(floor(vCP.xz * 0.8), 2.0));
          diffuseColor.rgb = mix(vec3(0.22, 0.23, 0.24), tTint * 0.45, 0.35) * (0.92 + gN * 0.14);
        } else {
          vec2 tT = vec2(-vCN.z, vCN.x) / max(length(vCN.xz), 1e-3);
          float along = dot(vCP.xz, tT);
          float gy = vCP.y - vBase;
          if (vMode > 1.5) {
            // Double-height street-level lobby glass
            float bay = along / 2.4;
            float fx = fract(bay), aa = clamp(fwidth(bay) * 1.4, 0.0, 1.0);
            float seam = (1.0 - step(0.04, fx) * step(fx, 0.96)) * (1.0 - aa);
            float colSil = smoothstep(0.25, 0.42, abs(fract(along / 6.0) - 0.5));
            float ceilG = smoothstep(0.0, 7.0, gy);
            vec3 lobC = mix(vec3(0.05, 0.07, 0.09), tTint * 0.28, 0.45) * (0.85 + 0.3 * ceilG);
            diffuseColor.rgb = mix(lobC, vec3(0.14, 0.15, 0.17), seam);
            float glowK = (0.06 + uNight * 0.68) * (0.55 + 0.45 * ceilG) * (0.65 + 0.35 * colSil);
            tEm = vec3(1.0, 0.85, 0.60) * glowK * (1.0 - seam);
            tGlass = 1.0 - seam;
          } else {
            // Curtain wall (mode 0) or banded office glazing (mode 1)
            float fl = gy / 3.6, bay = along / 2.0;
            float fy = fract(fl), fx = fract(bay);
            float aa = clamp(max(fwidth(fl), fwidth(bay)) * 1.25 - 0.15, 0.0, 1.0);
            float spandrelH = vMode > 0.5 ? 0.28 : 0.21;
            float pane = step(spandrelH, fy) * step(fy, 0.96) * step(0.035, fx) * step(fx, 0.965);
            float pVis = mix(pane, (0.96 - spandrelH) * 0.93, aa);
            float suiteW = 2.0 + floor(tHash(vec3(floor(fl), vSeed.x * 0.13, vSeed.y * 0.17)) * 3.0);
            float suite = floor(bay / suiteW);
            float rRoom = tHash(vec3(suite, floor(fl), vSeed.x * 0.19 + vSeed.y * 0.23));
            float rBay = tHash(vec3(floor(bay), floor(fl), vSeed.x * 0.31));
            // Spandrel + architectural glass tone matched to tower tint
            vec3 spCol = tTint * 0.46 + vec3(0.04, 0.045, 0.05);
            vec3 glCol = mix(vec3(0.07, 0.11, 0.15), tTint * 0.55, 0.48);
            float skyRef = smoothstep(0.15, 0.95, fy) * (1.0 - uNight);
            glCol += mix(vec3(0.09, 0.12, 0.16), tTint * 0.22, 0.4) * skyRef;
            // Subtle interior blind / room depth variation on ~25% of panes
            float blind = step(0.75, rBay) * step(0.62, fy) * (1.0 - aa);
            glCol = mix(glCol, tTint * 0.42 + vec3(0.14), blind * 0.35);
            diffuseColor.rgb = mix(spCol, glCol, pVis);
            // Night lighting: ~30% of suites lit, mixed warm & cool
            float lit = step(rRoom, 0.05 + 0.26 * uNight);
            float cool = step(0.56, tHash(vec3(floor(fl), suite * 0.41, vSeed.y)));
            vec3 glow = mix(vec3(1.0, 0.83, 0.58), vec3(0.78, 0.89, 1.0), cool);
            float depthG = 0.65 + 0.50 * smoothstep(spandrelH, 0.92, fy);
            float litVis = pane * (1.0 - aa) * lit * depthG * (0.04 + uNight * (0.28 + 0.22 * rBay)) + aa * (0.96 - spandrelH) * (0.015 + 0.10 * uNight);
            tEm = glow * litVis * (1.0 - blind * 0.45);
            tGlass = pVis;
          }
          diffuseColor.rgb *= 0.82 + 0.18 * smoothstep(0.0, 14.0, gy);
        }`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.86, mix(0.10, 0.24, uNight), tGlass * (1.0 - tRoof));`).replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        metalnessFactor = mix(0.08, mix(0.72, 0.25, uNight), tGlass * (1.0 - tRoof));`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
=======
varying vec4 vSwap;
varying float vMode;
uniform float uNight;
uniform vec3 uTowerEye;
float tHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
${TOWER_BAYER_GLSL}
${TOWER_PULSE_GLSL}`).replace("#include <clipping_planes_fragment>", `${clipGLSL}
#include <clipping_planes_fragment>`).replace("#include <color_fragment>", `#include <color_fragment>
        float tRoof = step(0.55, vCN.y);
        vec3 tTint = diffuseColor.rgb;
        vec3 tEm = vec3(0.0);
        float tGlass = 0.0;
        float tAA = 0.0;
        if (tRoof > 0.5) {
          float gN = mix(tHash(vec3(floor(vCP.xz * 0.8), 2.0)), 0.5, smoothstep(0.15, 0.75, length(fwidth(vCP.xz)) * 0.8));
          diffuseColor.rgb = mix(vec3(0.22, 0.23, 0.24), tTint * 0.45, 0.35) * (0.92 + gN * 0.14);
        } else {
          vec2 tT = vec2(-vCN.z, vCN.x) / max(length(vCN.xz), 1e-3);
          float along = dot(vCP.xz, tT);
          float gy = vCP.y - vBase;
          if (vMode > 1.5) {
            float bay = along / 2.4;
            float fwX = fwidth(bay);
            float pLob = tPulse(bay, 0.04, 0.96, fwX);
            float colSil = mix(smoothstep(0.25, 0.42, abs(fract(along / 6.0) - 0.5)), 0.5, smoothstep(0.15, 0.75, fwidth(along / 6.0)));
            float ceilG = smoothstep(0.0, 7.0, gy);
            vec3 lobC = mix(vec3(0.05, 0.07, 0.09), tTint * 0.28, 0.45) * (0.85 + 0.3 * ceilG);
            diffuseColor.rgb = mix(vec3(0.14, 0.15, 0.17), lobC, pLob);
            float glowK = (0.06 + uNight * 0.68) * (0.55 + 0.45 * ceilG) * (0.65 + 0.35 * colSil);
            tEm = vec3(1.0, 0.85, 0.60) * glowK * pLob;
            tGlass = pLob;
            tAA = smoothstep(0.12, 0.70, fwX);
          } else {
            float fl = gy / 3.6, bay = along / 2.0;
            float fy = fract(fl);
            float fwY = fwidth(fl), fwX = fwidth(bay);
            float aaY = smoothstep(0.15, 0.85, fwY);
            float aaXY = smoothstep(0.12, 0.70, max(fwX, fwY));
            float spandrelH = vMode > 0.5 ? 0.32 : 0.21;
            float mulW = vMode > 0.5 ? 0.065 : 0.045;
            float pVis = tPulse(fl, spandrelH, 0.96, fwY) * tPulse(bay, mulW, 1.0 - mulW, fwX);
            float duty = (0.96 - spandrelH) * (1.0 - 2.0 * mulW);
            float fyF = mix(fy, 0.55, aaY);
            float suiteW = 2.0 + floor(tHash(vec3(floor(fl), vSeed.x * 0.13, vSeed.y * 0.17)) * 3.0);
            float suite = floor(bay / suiteW);
            float rRoom = tHash(vec3(suite, floor(fl), vSeed.x * 0.19 + vSeed.y * 0.23));
            float rBay = tHash(vec3(floor(bay), floor(fl), vSeed.x * 0.31));
            vec3 spCol = vMode > 0.5 ? (tTint * 0.56 + vec3(0.11, 0.11, 0.105)) : (tTint * 0.44 + vec3(0.04, 0.045, 0.05));
            vec3 glCol = mix(vec3(0.07, 0.11, 0.15), tTint * 0.55, 0.48);
            float skyRef = smoothstep(0.15, 0.95, fyF) * (1.0 - uNight);
            glCol += mix(vec3(0.09, 0.12, 0.16), tTint * 0.22, 0.4) * skyRef;
            float blind = mix(step(0.75, rBay) * step(0.62, fy), 0.095, aaXY);
            glCol = mix(glCol, tTint * 0.42 + vec3(0.14), blind * 0.35);
            diffuseColor.rgb = mix(spCol, glCol, pVis);
            float litProb = 0.05 + 0.26 * uNight;
            float lit = step(rRoom, litProb);
            float cool = step(0.56, tHash(vec3(floor(fl), suite * 0.41, vSeed.y)));
            vec3 glowRoom = mix(vec3(1.0, 0.83, 0.58), vec3(0.78, 0.89, 1.0), cool);
            vec3 glowAvg = mix(vec3(1.0, 0.83, 0.58), vec3(0.78, 0.89, 1.0), 0.44);
            float depthG = 0.65 + 0.50 * smoothstep(spandrelH, 0.92, fyF);
            float nearEm = pVis * lit * depthG * (0.04 + uNight * (0.28 + 0.22 * rBay)) * (1.0 - blind * 0.45);
            float farEm = duty * litProb * 0.90 * (0.04 + uNight * 0.39) * 0.957;
            tEm = mix(glowRoom * nearEm, glowAvg * farEm, aaXY);
            tGlass = pVis;
            tAA = aaXY;
          }
          diffuseColor.rgb *= 0.82 + 0.18 * smoothstep(0.0, 14.0, gy);
        }`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        float tSpAA = max(tAA * 0.65, clamp(length(fwidth(vCN)) * 2.0, 0.0, 1.0));
        roughnessFactor = mix(0.86, mix(mix(0.10, 0.24, uNight), 0.38, tSpAA), tGlass * (1.0 - tRoof));`).replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        metalnessFactor = mix(0.08, mix(mix(0.72, 0.25, uNight), 0.35, tSpAA), tGlass * (1.0 - tRoof));`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute vec3 aSwap;
varying vec3 vSwap;
varying vec3 vSP;`).replace("#include <begin_vertex>", `#include <begin_vertex>
          vSwap = aSwap;
#ifdef USE_INSTANCING
          vSP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
          vSP = transformed;
#endif`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vSwap;
varying vec3 vSP;
uniform float uNight;
uniform vec3 uTowerEye;
float sHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
${TOWER_BAYER_GLSL}`).replace("#include <clipping_planes_fragment>", `${useDither ? TOWER_DITHER_CLIP : ""}
#include <clipping_planes_fragment>`).replace("#include <color_fragment>", `#include <color_fragment>
        float sGr = sHash(floor(vSP.xz * 0.7 + vSP.y * 0.35));
        diffuseColor.rgb *= 0.95 + 0.08 * sGr;${emissiveNight > 0 ? "\n        vec3 tLitC = diffuseColor.rgb;\n        diffuseColor.rgb *= mix(0.45, 0.9, uNight);" : ""}`)
=======
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute vec4 aSwap;
varying vec4 vSwap;
varying vec3 vSP;`).replace("#include <begin_vertex>", `#include <begin_vertex>
          vSwap = aSwap;
#ifdef USE_INSTANCING
          vSP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
          vSP = transformed;
#endif`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec4 vSwap;
varying vec3 vSP;
uniform float uNight;
uniform vec3 uTowerEye;
float sHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
${TOWER_BAYER_GLSL}`).replace("#include <clipping_planes_fragment>", `${clipGLSL}
#include <clipping_planes_fragment>`).replace("#include <color_fragment>", `#include <color_fragment>
        float sK = 1.0 - smoothstep(0.15, 0.75, length(fwidth(vSP)) * 0.7);
        float sGr = sHash(floor(vSP.xz * 0.7 + vSP.y * 0.35));
        diffuseColor.rgb *= mix(0.99, 0.95 + 0.08 * sGr, sK);${emissiveNight > 0 ? "\n        vec3 tLitC = diffuseColor.rgb;\n        diffuseColor.rgb *= mix(0.45, 0.9, uNight);" : ""}`)
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute vec3 aSwap;
varying vec3 vSwap;`).replace("#include <begin_vertex>", `#include <begin_vertex>
          vSwap = aSwap;`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vSwap;
uniform float uTime;
uniform vec3 uTowerEye;
${TOWER_BAYER_GLSL}`).replace("#include <clipping_planes_fragment>", `${useDither ? TOWER_DITHER_CLIP : ""}
#include <clipping_planes_fragment>`).replace("#include <color_fragment>", `#include <color_fragment>
        float blink = step(0.45, sin(uTime * 2.4 + vSwap.x * 0.05));
        diffuseColor.rgb *= mix(0.25, 2.8, blink);`);
      };
      m.customProgramCacheKey = () => key;
      return m;
    };

    const matGlassInst = makeGlassMat("cityTowerGlass1", false);
    const matGlassLoft = makeGlassMat("cityTowerGlassLoft1", true);
    const matConcrete = makeSolidMat("cityTowerConc1", { roughness: 0.84, metalness: 0.06 });
    const matSteel = makeSolidMat("cityTowerSteel1", { roughness: 0.36, metalness: 0.72 });
    const matLoftFrame = makeSolidMat("cityTowerLoftF1", { roughness: 0.52, metalness: 0.38, vertexColors: true });
    const matTimber = makeSolidMat("cityTowerTimber1", { roughness: 0.76, metalness: 0.04 });
    const matCrownLit = makeSolidMat("cityTowerLit1", { roughness: 0.3, metalness: 0.4, emissiveNight: 1.45 });
    const matGreen = makeSolidMat("cityTowerGreen1", { roughness: 0.92, metalness: 0.02 });
    const matTree = makeSolidMat("cityTowerTree1", { roughness: 0.88, metalness: 0.02, vertexColors: true });
    const matBeacon = makeBeaconMat("cityTowerBeacon1");
=======
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute vec4 aSwap;
varying vec4 vSwap;`).replace("#include <begin_vertex>", `#include <begin_vertex>
          vSwap = aSwap;`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec4 vSwap;
uniform float uTime;
uniform vec3 uTowerEye;
${TOWER_BAYER_GLSL}`).replace("#include <clipping_planes_fragment>", `${clipGLSL}
#include <clipping_planes_fragment>`).replace("#include <color_fragment>", `#include <color_fragment>
        float blink = step(0.45, sin(uTime * 2.4 + vSwap.x * 0.05));
        diffuseColor.rgb *= mix(0.25, 2.8, blink);`);
      };
      m.customProgramCacheKey = () => key;
      return m;
    };

    const matGlassInst = makeGlassMat("cityTowerGlass2", false);
    const matGlassLoft = makeGlassMat("cityTowerGlassLoft2", true);
    const matConcrete = makeSolidMat("cityTowerConc2", { roughness: 0.84, metalness: 0.06 });
    const matSteel = makeSolidMat("cityTowerSteel2", { roughness: 0.36, metalness: 0.72 });
    const matLoftFrame = makeSolidMat("cityTowerLoftF2", { roughness: 0.52, metalness: 0.38, vertexColors: true });
    const matTimber = makeSolidMat("cityTowerTimber2", { roughness: 0.76, metalness: 0.04 });
    const matCrownLit = makeSolidMat("cityTowerLit2", { roughness: 0.3, metalness: 0.4, emissiveNight: 1.45 });
    const matGreen = makeSolidMat("cityTowerGreen2", { roughness: 0.92, metalness: 0.02 });
    const matTree = makeSolidMat("cityTowerTree2", { roughness: 0.88, metalness: 0.02, vertexColors: true });
    const matBeacon = makeBeaconMat("cityTowerBeacon2");
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
      markSwap?.(l, cx, cz, rad);
      entries.push({ lot: l, fp, cx, cz, gy, plinthBot, rad, ry, mTower, seed: towerHash(fp.u, fp.v) ^ (i * 2654435761), plan: null });
    }

    const planOf = (e) => {
      if (e.plan) return e.plan;
      const plan = towerPlan(e.lot, e.seed, {
        W: e.fp.hx * 2, D: e.fp.hy * 2,
        hasBeacon: beaconSet.has(e.lot),
        canopyOk: !e.fp.isPoly,
      });
      // Ground plinth extending down to lowest corner terrain so sloped lots never float
      const pDrop = e.gy - e.plinthBot;
      if (pDrop > 0.05) {
        plan.concreteBoxes.push([0, -pDrop, 0, plan.W + 0.14, pDrop, plan.D + 0.14, plan.palette.concrete, 0, 0, 0, 0]);
      }
      // Invoke placeProp(slot) hook for each clear base pavement spot (no-op for now)
      const f1 = e1(e.fp.a), f2 = e2(e.fp.a);
      for (const s of plan.propSlots) {
        const pu = e.fp.u + f1[0] * s.lx + f2[0] * s.lz;
        const pv = e.fp.v + f1[1] * s.lx + f2[1] * s.lz;
        const [px, pz] = toXZ(pu, pv);
        placeProp({ lot: e.lot, kind: s.kind, u: pu, v: pv, x: px, y: H(pu, pv), z: pz, angle: e.ry + s.ang, side: s.side });
      }
      e.plan = plan;
      return plan;
    };
=======
      markSwap?.(l, cx, cz, rad);
      entries.push({ lot: l, fp, cx, cz, gy, plinthBot, rad, ry, mTower, seed: towerHash(fp.u, fp.v) ^ (i * 2654435761), plan: null, baked: null });
    }

    const tmpM = new THREE.Matrix4(), locM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion();
    const tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color();
    const Y1 = new THREE.Vector3(0, 1, 0);

    const bakeBoxes = (e, arr, fade = 0) => arr.map(([x, y, z, sx, sy, sz, col, ry = 0, mode = 0, rx = 0, rz = 0]) => {
      tmpE.set(rx, ry, rz, "YXZ");
      tmpQ.setFromEuler(tmpE);
      locM.compose(tmpV.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz));
      const m = new Float32Array(16);
      tmpM.multiplyMatrices(e.mTower, locM).toArray(m);
      return { m, col, cx: e.cx, cz: e.cz, gy: e.gy, rad: e.rad, mode, fade };
    });

    const planOf = (e) => {
      if (e.baked) return e.baked;
      const plan = towerPlan(e.lot, e.seed, {
        W: e.fp.hx * 2, D: e.fp.hy * 2,
        hasBeacon: beaconSet.has(e.lot),
        canopyOk: !e.fp.isPoly,
      });
      const pDrop = e.gy - e.plinthBot;
      if (pDrop > 0.05) {
        plan.concreteBoxes.push([0, -pDrop, 0, plan.W + 0.14, pDrop, plan.D + 0.14, plan.palette.concrete, 0, 0, 0, 0]);
      }
      const f1 = e1(e.fp.a), f2 = e2(e.fp.a);
      for (const s of plan.propSlots) {
        const pu = e.fp.u + f1[0] * s.lx + f2[0] * s.lz;
        const pv = e.fp.v + f1[1] * s.lx + f2[1] * s.lz;
        const [px, pz] = toXZ(pu, pv);
        placeProp({ lot: e.lot, kind: s.kind, u: pu, v: pv, x: px, y: H(pu, pv), z: pz, angle: e.ry + s.ang, side: s.side });
      }
      e.plan = plan;
      e.baked = {
        facadeBox:       bakeBoxes(e, plan.glassBoxes, 0),
        facadeChamfer:   bakeBoxes(e, plan.chamferGlass, 0),
        concrete:        bakeBoxes(e, plan.concreteBoxes, 0),
        concreteChamfer: bakeBoxes(e, plan.chamferConcrete, 0),
        steel:           bakeBoxes(e, plan.steelBoxes, 0),
        timber:          bakeBoxes(e, plan.timberBoxes, 0),
        litCrown:        bakeBoxes(e, plan.crownLights, 0),
        greenery:        bakeBoxes(e, plan.greenBoxes, 0),
        dConcrete:       bakeBoxes(e, plan.dConcrete, 350),
        dSteel:          bakeBoxes(e, plan.dSteel, 330),
        dTimber:         bakeBoxes(e, plan.dTimber, 350),
        dLights:         bakeBoxes(e, plan.dLights, 330),
        trees: plan.trees.map(([tx, ty, tz, sc, ang]) => {
          locM.compose(tmpV.set(tx, ty, tz), tmpQ.setFromAxisAngle(Y1, ang), tmpS.set(sc, sc * (0.9 + (ang % 0.3)), sc));
          const m = new Float32Array(16);
          tmpM.multiplyMatrices(e.mTower, locM).toArray(m);
          const col = tmpC.setRGB(0.92 + (ang % 0.16), 0.94 + (sc % 0.12), 0.90 + (ang % 0.14)).getHex();
          return { m, col, cx: e.cx, cz: e.cz, gy: e.gy, rad: e.rad, fade: 350 };
        }),
        masts: plan.masts.map(([mx, my, mz, r0, mh, col]) => {
          locM.compose(tmpV.set(mx, my, mz), tmpQ.identity(), tmpS.set(r0, mh, r0));
          const m = new Float32Array(16);
          tmpM.multiplyMatrices(e.mTower, locM).toArray(m);
          return { m, col, cx: e.cx, cz: e.cz, gy: e.gy, rad: e.rad, fade: 0 };
        }),
        beacons: plan.beacons.map(([bx, by, bz, br]) => {
          locM.compose(tmpV.set(bx, by, bz), tmpQ.identity(), tmpS.set(br, br, br));
          const m = new Float32Array(16);
          tmpM.multiplyMatrices(e.mTower, locM).toArray(m);
          return { m, col: 0xff2416, cx: e.cx, cz: e.cz, gy: e.gy, rad: e.rad, fade: 0 };
        }),
        lofts: plan.lofts,
      };
      return e.baked;
    };
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
    const tmpM = new THREE.Matrix4(), locM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion();
    const tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color();
    const Y1 = new THREE.Vector3(0, 1, 0);

    const uploadPool = (key, list) => {
      const pool = pools[key];
      const n = list.length;
      if (!n) {
        if (pool.im) { pool.im.count = 0; pool.im.visible = false; }
        return;
      }
      if (!pool.im || pool.im.instanceMatrix.count < n) {
        if (pool.im) { pool.im.removeFromParent(); pool.im.geometry.dispose(); pool.im.dispose(); }
        const cap = Math.ceil(n * 1.5) + 32;
        const g = pool.mkGeo();
        g.setAttribute("aSwap", new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3));
        if (pool.glass) {
          g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2));
          g.setAttribute("aBase", new THREE.InstancedBufferAttribute(new Float32Array(cap), 1));
          g.setAttribute("aMode", new THREE.InstancedBufferAttribute(new Float32Array(cap), 1));
        }
        const im = new THREE.InstancedMesh(g, pool.mat, cap);
        im.receiveShadow = true;
        im.castShadow = pool.cast;
        add(im, 0);
        pool.im = im;
      }
      const im = pool.im;
      const swA = im.geometry.getAttribute("aSwap");
      const sdA = pool.glass ? im.geometry.getAttribute("aSeed") : null;
      const bsA = pool.glass ? im.geometry.getAttribute("aBase") : null;
      const mdA = pool.glass ? im.geometry.getAttribute("aMode") : null;
      for (let i = 0; i < n; i++) {
        const it = list[i];
        im.setMatrixAt(i, it.m);
        im.setColorAt(i, tmpC.setHex(it.col));
        swA.setXYZ(i, it.cx, it.cz, it.rad);
=======
    const uploadPool = (key, list) => {
      const pool = pools[key];
      const n = list.length;
      if (!n) {
        if (pool.im) { pool.im.count = 0; pool.im.visible = false; }
        return;
      }
      if (!pool.im || pool.im.instanceMatrix.count < n) {
        if (pool.im) { pool.im.removeFromParent(); pool.im.geometry.dispose(); pool.im.dispose(); }
        const cap = Math.ceil(n * 1.35) + 32;
        const g = pool.mkGeo();
        g.setAttribute("aSwap", new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4));
        if (pool.glass) {
          g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2));
          g.setAttribute("aBase", new THREE.InstancedBufferAttribute(new Float32Array(cap), 1));
          g.setAttribute("aMode", new THREE.InstancedBufferAttribute(new Float32Array(cap), 1));
        }
        const im = new THREE.InstancedMesh(g, pool.mat, cap);
        im.receiveShadow = true;
        im.castShadow = pool.cast;
        add(im, 0);
        pool.im = im;
      }
      const im = pool.im;
      const matArr = im.instanceMatrix.array;
      const swA = im.geometry.getAttribute("aSwap");
      const sdA = pool.glass ? im.geometry.getAttribute("aSeed") : null;
      const bsA = pool.glass ? im.geometry.getAttribute("aBase") : null;
      const mdA = pool.glass ? im.geometry.getAttribute("aMode") : null;
      for (let i = 0; i < n; i++) {
        const it = list[i];
        matArr.set(it.m, i * 16);
        im.setColorAt(i, tmpC.setHex(it.col));
        swA.setXYZW(i, it.cx, it.cz, it.rad, it.fade || 0);
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
    // Append a Type 4 twisted or tapered-angled shaft into the 2 shared loft buffers
    const appendLoft = (e, lf, gBuf, fBuf) => {
=======
    // Append a Type 4 twisted or tapered-angled shaft into the 2 shared loft buffers
    const appendLoft = (e, lf, gBuf, fBuf, withDetail) => {
>>>>>>> REPLACE

<<<<<<< SEARCH
          gBuf.base.push(e.gy);
          gBuf.swap.push(e.cx, e.cz, e.rad);
          gBuf.mode.push(0);
        }
      };
      const pushTriF = (A, B, C, colHex) => {
        const abx = B[0] - A[0], aby = B[1] - A[1], abz = B[2] - A[2];
        const acx = C[0] - A[0], acy = C[1] - A[1], acz = C[2] - A[2];
        let nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        tmpC.setHex(colHex);
        for (const P3 of [A, B, C]) {
          fBuf.pos.push(P3[0], P3[1], P3[2]);
          fBuf.nrm.push(nx, ny, nz);
          fBuf.col.push(tmpC.r, tmpC.g, tmpC.b);
          fBuf.swap.push(e.cx, e.cz, e.rad);
        }
      };
=======
          gBuf.base.push(e.gy);
          gBuf.swap.push(e.cx, e.cz, e.rad, 0);
          gBuf.mode.push(0);
        }
      };
      const pushTriF = (A, B, C, colHex, fade = 0) => {
        const abx = B[0] - A[0], aby = B[1] - A[1], abz = B[2] - A[2];
        const acx = C[0] - A[0], acy = C[1] - A[1], acz = C[2] - A[2];
        let nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        tmpC.setHex(colHex);
        for (const P3 of [A, B, C]) {
          fBuf.pos.push(P3[0], P3[1], P3[2]);
          fBuf.nrm.push(nx, ny, nz);
          fBuf.col.push(tmpC.r, tmpC.g, tmpC.b);
          fBuf.swap.push(e.cx, e.cz, e.rad, fade);
        }
      };
>>>>>>> REPLACE

FILE: 33t-towers.js
<<<<<<< SEARCH
      // Real 3D extruded horizontal slab-edge rings along the twist/taper
      const nBands = Math.max(3, Math.min(10, Math.round((lf.y1 - lf.y0) / 14.4)));
      for (let b = 1; b <= nBands; b++) {
        const t = b / nBands;
        const rBot = ringAt(t, 0.24, -0.22), rTop = ringAt(t, 0.24, 0.20);
        const rIn = ringAt(t, -0.05, 0.20);
        for (let k = 0; k < 8; k++) {
          const kn = (k + 1) % 8;
          pushTriF(rBot[k], rBot[kn], rTop[kn], lf.slab);
          pushTriF(rBot[k], rTop[kn], rTop[k], lf.slab);
          pushTriF(rIn[k], rTop[k], rTop[kn], lf.slab);
          pushTriF(rIn[k], rTop[kn], rIn[kn], lf.slab);
        }
      }

      // Real 3D twisting/tapered vertical steel structural fins at the 8 corners
      const rOut = [];
      for (let i = 0; i <= lf.segs; i++) rOut.push(ringAt(i / lf.segs, 0.22, 0));
      for (let k = 0; k < 8; k++) {
        for (let i = 0; i < lf.segs; i++) {
          const a0 = rings[i][k], b0 = rOut[i][k], a1 = rings[i + 1][k], b1 = rOut[i + 1][k];
          pushTriF(a0, b0, b1, lf.frame);
          pushTriF(a0, b1, a1, lf.frame);
          pushTriF(b0, a0, a1, lf.frame);
          pushTriF(b0, a1, b1, lf.frame);
        }
      }
    };

    // ---------- Rebuild Active Near-Tower Meshes ----------
    const shown = new Set();
    const boxHidden = new Set();

    const fill = () => {
      const lists = {};
      for (const k of Object.keys(pools)) lists[k] = [];
      const gBuf = { pos: [], nrm: [], col: [], seed: [], base: [], swap: [], mode: [] };
      const fBuf = { pos: [], nrm: [], col: [], swap: [] };

      const pushBoxList = (dest, arr, e) => {
        for (const [x, y, z, sx, sy, sz, col, ry = 0, mode = 0, rx = 0, rz = 0] of arr) {
          tmpE.set(rx, ry, rz, "YXZ");
          tmpQ.setFromEuler(tmpE);
          locM.compose(tmpV.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz));
          dest.push({ m: tmpM.multiplyMatrices(e.mTower, locM).clone(), col, cx: e.cx, cz: e.cz, gy: e.gy, rad: e.rad, mode });
        }
      };

      for (const e of shown) {
        const p = planOf(e);
        pushBoxList(lists.facadeBox, p.glassBoxes, e);
        pushBoxList(lists.facadeChamfer, p.chamferGlass, e);
        pushBoxList(lists.concrete, p.concreteBoxes, e);
        pushBoxList(lists.concreteChamfer, p.chamferConcrete, e);
        pushBoxList(lists.steel, p.steelBoxes, e);
        pushBoxList(lists.timber, p.timberBoxes, e);
        pushBoxList(lists.litCrown, p.crownLights, e);
        pushBoxList(lists.greenery, p.greenBoxes, e);
        for (const [tx, ty, tz, sc, ang] of p.trees) {
          locM.compose(tmpV.set(tx, ty, tz), tmpQ.setFromAxisAngle(Y1, ang), tmpS.set(sc, sc * (0.9 + (ang % 0.3)), sc));
          const tint = new THREE.Color().setRGB(0.92 + (ang % 0.16), 0.94 + (sc % 0.12), 0.90 + (ang % 0.14)).getHex();
          lists.terraceTree.push({ m: tmpM.multiplyMatrices(e.mTower, locM).clone(), col: tint, cx: e.cx, cz: e.cz, gy: e.gy, rad: e.rad });
        }
        for (const [mx, my, mz, r0, mh, col] of p.masts) {
          locM.compose(tmpV.set(mx, my, mz), tmpQ.identity(), tmpS.set(r0, mh, r0));
          lists.mast.push({ m: tmpM.multiplyMatrices(e.mTower, locM).clone(), col, cx: e.cx, cz: e.cz, gy: e.gy, rad: e.rad });
        }
        for (const [bx, by, bz, br] of p.beacons) {
          locM.compose(tmpV.set(bx, by, bz), tmpQ.identity(), tmpS.set(br, br, br));
          lists.beacon.push({ m: tmpM.multiplyMatrices(e.mTower, locM).clone(), col: 0xff2416, cx: e.cx, cz: e.cz, gy: e.gy, rad: e.rad });
        }
        for (const lf of p.lofts) appendLoft(e, lf, gBuf, fBuf);
      }

      for (const k of Object.keys(pools)) uploadPool(k, lists[k]);

      // Update merged Type 4 loft meshes
      loftGlassMesh.geometry.dispose();
      if (gBuf.pos.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(gBuf.pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(gBuf.nrm, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(gBuf.col, 3));
        g.setAttribute("aSeed", new THREE.Float32BufferAttribute(gBuf.seed, 2));
        g.setAttribute("aBase", new THREE.Float32BufferAttribute(gBuf.base, 1));
        g.setAttribute("aSwap", new THREE.Float32BufferAttribute(gBuf.swap, 3));
        g.setAttribute("aMode", new THREE.Float32BufferAttribute(gBuf.mode, 1));
        loftGlassMesh.geometry = g;
        loftGlassMesh.visible = true;
      } else {
        loftGlassMesh.geometry = new THREE.BufferGeometry();
        loftGlassMesh.visible = false;
      }

      loftFrameMesh.geometry.dispose();
      if (fBuf.pos.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(fBuf.pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(fBuf.nrm, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(fBuf.col, 3));
        g.setAttribute("aSwap", new THREE.Float32BufferAttribute(fBuf.swap, 3));
        loftFrameMesh.geometry = g;
        loftFrameMesh.visible = true;
      } else {
        loftFrameMesh.geometry = new THREE.BufferGeometry();
        loftFrameMesh.visible = false;
      }
    };

    // Streaming radii: 235..265 m Bayer crossfade when markSwap is present; 255/300 m fallback
    const SHOW = useDither ? 280 : 255;
    const DROP = useDither ? 310 : 300;
    const HIDE_BOX = 220;
    const SHOW_BOX = 230;
    let lastX = Infinity, lastZ = Infinity;

    return {
      get settled() { return true; },
      get progress() { return 1; },
      get count() { return shown.size; },
      update(x, z, near) {
        cityU.uTowerEye.value.set(near ? x : 1e9, near ? z : 1e9, near && useDither ? 1 : 0);
        if (!near) {
          if (shown.size || boxHidden.size) {
            for (const e of boxHidden) setLotBoxes(e.lot, true);
            boxHidden.clear();
            shown.clear();
            fill();
          }
          lastX = Infinity;
          return;
        }
        if (Math.hypot(x - lastX, z - lastZ) < 10) return;
        lastX = x; lastZ = z;
        let changed = false;
        for (const e of entries) {
          const d = Math.hypot(e.cx - x, e.cz - z) - e.rad;
          if (!shown.has(e) && d < SHOW) {
            shown.add(e);
            if (!useDither) { boxHidden.add(e); setLotBoxes(e.lot, false); }
            changed = true;
          } else if (shown.has(e) && d > DROP) {
            shown.delete(e);
            if (boxHidden.has(e)) { boxHidden.delete(e); setLotBoxes(e.lot, true); }
            changed = true;
          }
          if (useDither) {
            if (shown.has(e) && !boxHidden.has(e) && d < HIDE_BOX) {
              boxHidden.add(e); setLotBoxes(e.lot, false);
            } else if (boxHidden.has(e) && (!shown.has(e) || d > SHOW_BOX)) {
              boxHidden.delete(e); setLotBoxes(e.lot, true);
            }
          }
        }
        if (changed) fill();
      },
    };
=======
      // Horizontal slab-edge rings (macro)
      const nBands = Math.max(3, Math.min(8, Math.round((lf.y1 - lf.y0) / 18.0)));
      for (let b = 1; b <= nBands; b++) {
        const t = b / nBands;
        const rBot = ringAt(t, 0.24, -0.26), rTop = ringAt(t, 0.24, 0.26);
        const rIn = ringAt(t, -0.05, 0.26);
        for (let k = 0; k < 8; k++) {
          const kn = (k + 1) % 8;
          pushTriF(rBot[k], rBot[kn], rTop[kn], lf.slab, 0);
          pushTriF(rBot[k], rTop[kn], rTop[k], lf.slab, 0);
          pushTriF(rIn[k], rTop[k], rTop[kn], lf.slab, 0);
          pushTriF(rIn[k], rTop[kn], rIn[kn], lf.slab, 0);
        }
      }

      // Corner vertical steel fins (near detail only, faded out by 330 m)
      if (withDetail) {
        const rOut = [];
        for (let i = 0; i <= lf.segs; i++) rOut.push(ringAt(i / lf.segs, 0.22, 0));
        for (let k = 0; k < 8; k++) {
          for (let i = 0; i < lf.segs; i++) {
            const a0 = rings[i][k], b0 = rOut[i][k], a1 = rings[i + 1][k], b1 = rOut[i + 1][k];
            pushTriF(a0, b0, b1, lf.frame, 330);
            pushTriF(a0, b1, a1, lf.frame, 330);
            pushTriF(b0, a0, a1, lf.frame, 330);
            pushTriF(b0, a1, b1, lf.frame, 330);
          }
        }
      }
    };

    // ---------- Rebuild Active Near + Mid-LOD Tower Meshes ----------
    const shown = new Set();
    const nearDetail = new Set();
    const boxHidden = new Set();

    const pushArr = (dest, src) => { for (let i = 0; i < src.length; i++) dest.push(src[i]); };

    const fill = () => {
      const lists = {};
      for (const k of Object.keys(pools)) lists[k] = [];
      const gBuf = { pos: [], nrm: [], col: [], seed: [], base: [], swap: [], mode: [] };
      const fBuf = { pos: [], nrm: [], col: [], swap: [] };

      for (const e of shown) {
        const b = planOf(e);
        const det = nearDetail.has(e);
        pushArr(lists.facadeBox, b.facadeBox);
        pushArr(lists.facadeChamfer, b.facadeChamfer);
        pushArr(lists.concrete, b.concrete);
        pushArr(lists.concreteChamfer, b.concreteChamfer);
        pushArr(lists.steel, b.steel);
        pushArr(lists.timber, b.timber);
        pushArr(lists.litCrown, b.litCrown);
        pushArr(lists.greenery, b.greenery);
        pushArr(lists.mast, b.masts);
        pushArr(lists.beacon, b.beacons);
        if (det) {
          pushArr(lists.concrete, b.dConcrete);
          pushArr(lists.steel, b.dSteel);
          pushArr(lists.timber, b.dTimber);
          pushArr(lists.litCrown, b.dLights);
          pushArr(lists.terraceTree, b.trees);
        }
        for (const lf of b.lofts) appendLoft(e, lf, gBuf, fBuf, det);
      }

      for (const k of Object.keys(pools)) uploadPool(k, lists[k]);

      loftGlassMesh.geometry.dispose();
      if (gBuf.pos.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(gBuf.pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(gBuf.nrm, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(gBuf.col, 3));
        g.setAttribute("aSeed", new THREE.Float32BufferAttribute(gBuf.seed, 2));
        g.setAttribute("aBase", new THREE.Float32BufferAttribute(gBuf.base, 1));
        g.setAttribute("aSwap", new THREE.Float32BufferAttribute(gBuf.swap, 4));
        g.setAttribute("aMode", new THREE.Float32BufferAttribute(gBuf.mode, 1));
        loftGlassMesh.geometry = g;
        loftGlassMesh.visible = true;
      } else {
        loftGlassMesh.geometry = new THREE.BufferGeometry();
        loftGlassMesh.visible = false;
      }

      loftFrameMesh.geometry.dispose();
      if (fBuf.pos.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(fBuf.pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(fBuf.nrm, 3));
        g.setAttribute("color", new THREE.Float32BufferAttribute(fBuf.col, 3));
        g.setAttribute("aSwap", new THREE.Float32BufferAttribute(fBuf.swap, 4));
        loftFrameMesh.geometry = g;
        loftFrameMesh.visible = true;
      } else {
        loftFrameMesh.geometry = new THREE.BufferGeometry();
        loftFrameMesh.visible = false;
      }
    };

    let lastX = Infinity, lastZ = Infinity, lastSwap = -1;

    return {
      get settled() { return true; },
      get progress() { return 1; },
      get count() { return shown.size; },
      update(x, z, near) {
        const swapDist = swapDistForTier();
        const active = near && swapDist > 0;
        cityU.uTowerEye.value.set(active ? x : 1e9, active ? z : 1e9, active ? swapDist : 0);
        if (!active) {
          if (shown.size || nearDetail.size || boxHidden.size) {
            for (const e of boxHidden) setLotBoxes(e.lot, true);
            boxHidden.clear();
            shown.clear();
            nearDetail.clear();
            fill();
          }
          lastX = Infinity;
          lastSwap = swapDist;
          return;
        }
        if (swapDist !== lastSwap) { lastSwap = swapDist; lastX = Infinity; }
        if (Math.hypot(x - lastX, z - lastZ) < 10) return;
        lastX = x; lastZ = z;

        const SHOW = useDither ? swapDist + 30 : swapDist + 5;
        const DROP = useDither ? swapDist + 60 : swapDist + 50;
        const HIDE_BOX = Math.max(0, swapDist - 30);
        const SHOW_BOX = Math.max(0, swapDist - 20);
        const DETAIL_SHOW = Math.min(365, SHOW);
        const DETAIL_DROP = Math.min(390, DROP);

        let changed = false;
        for (const e of entries) {
          const d = Math.hypot(e.cx - x, e.cz - z) - e.rad;
          if (!shown.has(e) && d < SHOW) {
            shown.add(e);
            if (!useDither) { boxHidden.add(e); setLotBoxes(e.lot, false); }
            changed = true;
          } else if (shown.has(e) && d > DROP) {
            shown.delete(e);
            if (nearDetail.delete(e)) changed = true;
            if (boxHidden.has(e)) { boxHidden.delete(e); setLotBoxes(e.lot, true); }
            changed = true;
          }
          if (shown.has(e)) {
            if (!nearDetail.has(e) && d < DETAIL_SHOW) { nearDetail.add(e); changed = true; }
            else if (nearDetail.has(e) && d > DETAIL_DROP) { nearDetail.delete(e); changed = true; }
          }
          if (useDither) {
            if (shown.has(e) && !boxHidden.has(e) && d < HIDE_BOX) {
              boxHidden.add(e); setLotBoxes(e.lot, false);
            } else if (boxHidden.has(e) && (!shown.has(e) || d > SHOW_BOX)) {
              boxHidden.delete(e); setLotBoxes(e.lot, true);
            }
          }
        }
        if (changed) fill();
      },
    };
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
        float cBayer4(vec2 p) {
          vec2 c = floor(mod(p, 4.0)), c0 = mod(c, 2.0), c1 = floor(c * 0.5);
          return (abs(c0.x - c0.y) * 8.0 + c0.y * 4.0 + abs(c1.x - c1.y) * 2.0 + c1.y + 0.5) / 16.0;
        }
        float cNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(cHash(vec3(i, 7.0)), cHash(vec3(i + vec2(1.0, 0.0), 7.0)), f.x), mix(cHash(vec3(i + vec2(0.0, 1.0), 7.0)), cHash(vec3(i + vec2(1.0), 7.0)), f.x), f.y);
        }`)
        .replace("#include <clipping_planes_fragment>", `if (uTowerEye.z > 0.5 && vSwap.z > 0.5) {
          float swD = length(vSwap.xy - uTowerEye.xy) - vSwap.z;
          if (swD < 265.0) {
            float swT = smoothstep(235.0, 265.0, swD);
            if (cBayer4(gl_FragCoord.xy) >= swT) discard;
          }
        }
#include <clipping_planes_fragment>`)
=======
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
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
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
          float upper = max(step(4.4, gy), step(gy, -0.4) * step(2.6, vCP.y - vFoot));
          float win = step(WB.x, fx) * step(fx, WB.y) * step(WB.z, fy) * step(fy, WB.w);
          float w = mix(win, WA, aa) * upper;
          float sl = mix(1.0 - step(0.07, fy), 0.07, aa) * upper;
          if (st > 1.5 && st < 2.5) col *= mix(0.9 + 0.1 * step(0.5, fract(vCP.y * 4.0)), 0.95, clamp(fwidth(vCP.y * 4.0) - 0.3, 0.0, 1.0));
          if (st > 2.5 && st < 3.5) col *= mix(0.86 + 0.14 * step(0.5, fract(along / 0.6)), 0.93, clamp(fwidth(along / 0.6) - 0.3, 0.0, 1.0));
=======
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
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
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
          float wh = cHash(vec3(floor(bay), floor(fl), 4.0));
          vec3 glow = (st < 0.5 || st > 3.5) ? mix(vec3(1.0, 0.9, 0.74), vec3(0.78, 0.88, 1.0), step(0.8, cHash(vec3(floor(fl), vSeed)))) : mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.8, 0.52), wh);
          float inside = mix(1.0, (0.65 + 0.6 * clamp(wy / max(wH, 0.1), 0.0, 1.0)) * (1.0 - 0.5 * curt), wK);
          cEm += glow * upper * (win * inside * (1.0 - wFrame) * (1.0 - aa) * lit * (0.02 + uNight * (0.16 + 0.14 * wh)) + aa * WA * (0.01 + 0.06 * uNight));
          cGlass = w * (1.0 - wFrame);
          float plinth = (1.0 - step(-0.3, gy)) * (1.0 - upper);
          col = mix(col, wallC * 0.5 + vec3(0.03), plinth);
          cGlass *= 1.0 - plinth;
          col *= 0.72 + 0.28 * smoothstep(-2.0, 7.0, gy) * mix(1.0, 0.85, plinth);
          col *= 1.0 + 0.08 * smoothstep(20.0, 120.0, gy);
          float pool = 0.55 + 0.45 * cos(6.2832 * (wp.x / 30.0 + h1));
          cEm += col * (1.0 - cGlass) * vec3(1.0, 0.78, 0.52) * uNight * 0.9 * (1.0 - smoothstep(0.0, 11.0, gy)) * step(-2.0, gy) * pool;
        }
        diffuseColor.rgb = col;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nfloat cTw = step(3.5, st) * (1.0 - cRoof);\nroughnessFactor = mix(roughnessFactor, mix(0.3, 0.1, cTw), cGlass * (1.0 - uNight));")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, mix(0.25, 0.75, cTw), cGlass * (1.0 - uNight));")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEm;")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        if (cRoof < 0.5 && cSet > 0.5) {
          float nS = cSet < 1.5 ? 1.0 : 0.6;
          vec3 nw = normalize(vec3(cT.x, 0.0, cT.y) * cTexN.x * nS + vec3(0.0, 1.0, 0.0) * cTexN.y * nS + normalize(vCN) * cTexN.z);
          normal = normalize(mix(normal, normalize((viewMatrix * vec4(nw, 0.0)).xyz), 1.0 - cGlass));
        }`);
=======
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
            cEm += vec3(1.0, 0.8, 0.55) * sp * (0.04 + uNight * 0.12) * (0.55 + 0.45 * step(1.1, gy)) * spDet;
            w = max(w, sp * 0.35);
          }
          float litP = ((st < 0.5 || st > 3.5) ? 0.16 : 0.24) + 0.32 * uNight;
          float lit = step(cHash(vec3(floor(bay), floor(fl), vSeed.x + vSeed.y * 3.1)), litP);
          float wh = cHash(vec3(floor(bay), floor(fl), 4.0));
          vec3 glow = (st < 0.5 || st > 3.5) ? mix(vec3(1.0, 0.9, 0.74), vec3(0.78, 0.88, 1.0), step(0.8, cHash(vec3(floor(fl), vSeed)))) : mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.8, 0.52), wh);
          vec3 glowAvg = (st < 0.5 || st > 3.5) ? mix(vec3(1.0, 0.9, 0.74), vec3(0.78, 0.88, 1.0), 0.2) : vec3(1.0, 0.71, 0.41);
          float inside = mix(1.0, (0.65 + 0.6 * clamp(wy / max(wH, 0.1), 0.0, 1.0)) * (1.0 - 0.5 * curt), wK);
          vec3 emNear = glow * win * inside * (1.0 - wFrame) * lit * (0.02 + uNight * (0.16 + 0.14 * wh));
          vec3 emFar = glowAvg * WA * litP * (0.02 + uNight * 0.23);
          cEm += upper * mix(emNear, emFar, aa);
          cGlass = w * (1.0 - wFrame);
          float plinth = (1.0 - step(-0.3, gy)) * (1.0 - upper);
          col = mix(col, wallC * 0.5 + vec3(0.03), plinth);
          cGlass *= 1.0 - plinth;
          col *= 0.72 + 0.28 * smoothstep(-2.0, 7.0, gy) * mix(1.0, 0.85, plinth);
          col *= 1.0 + 0.08 * smoothstep(20.0, 120.0, gy);
          float pool = 0.55 + 0.45 * cos(6.2832 * (wp.x / 30.0 + h1));
          cEm += col * (1.0 - cGlass) * vec3(1.0, 0.78, 0.52) * uNight * 0.9 * (1.0 - smoothstep(0.0, 11.0, gy)) * step(-2.0, gy) * pool;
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
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
        towers?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
=======
        towers?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 900);
>>>>>>> REPLACE

### Summary
- **Unified tier-based swap distance (`uTowerEye.z`)**: `low: 0 m` (far boxes only), `medium: 280 m`, `high: 900 m`, `ultra: 1700 m` (all of Downtown from anywhere in the city). Both `33t-towers.js` (`TOWER_DITHER_CLIP`) and `33g-skycity-gemini.js` (`patchBldFragment`) crossfade over `uTowerEye.z ± 15 m` (30 m band), and `skyTowers.update()` reads `tierName` / `Q` every frame so runtime `setQuality` switches update immediately with no reload.
- **Pop-free Mid LOD (> ~350 m)**: `towerPlan` splits macro massing (shafts, setbacks, chamfers, twists/tapers, thickened express slabs, crown cores/frames/rails, rooftop gardens, masts/beacons) from near detail (thin mullions, pilasters, louvers, colonnade piers, canopies, railings, vertical crown fins, terrace trees, loft corner fins). Near detail is stamped with `aSwap.w = 330–350 m` and Bayer-faded smoothly over 100 m before being omitted at `365/390 m`, eliminating pops and thin-geometry shimmer while keeping 13 total draw calls. World matrices are pre-baked per lot once for fast, low-GC pool updates.
- **Distance Anti-Aliasing (`33t` & `33g`)**: Replaced binary `step()` window/spandrel/stripe masks with analytic box-filtered `tPulse` / `cPulse` using `fwidth` derivatives, smoothly averaged per-room night lights, blinds, sky reflections, roof noise, solid-surface grain, and normal maps with distance, and added normal/footprint specular AA on glass roughness/metalness.
- **Rough Downtown triangle counts (~320 lots total, ~13 draw calls)**:
  - **Low** (`0 m`): `0` near-tower tris (~6k far-box tris).
  - **Medium** (`280 m`): ~35–55 full-detail towers → **~70k–110k tris**.
  - **High** (`900 m`): ~55–75 near full-detail + ~180–245 mid-LOD towers → **~160k–215k tris** at street level (**~70k–95k tris** from outer lookout).
  - **Ultra** (`1700 m`): ~55–75 near full-detail + ~245–265 mid-LOD towers → **~185k–240k tris** at street level (**~95k–105k tris** from outer lookout).

END OF ROUND 9