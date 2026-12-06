FILE: 33t-towers.js (NEW)
```js
  // ---------- Downtown skyscrapers: grounded near-future towers, streamed near you ----------
  // Procedural towers for Downtown (rect + polygon lots), mirroring 33k-kithouses.js:
  //   - Podium (2-5 storeys, recessed double-height lobby, colonnade, timber soffit, canopy)
  //   - 5 shaft types (glass mullions, banded concrete, setback terraces, chamfered slab, twist/taper)
  //   - Crowns (rooftop garden, lit fins, louvered plant room, slim mast + red beacon on tallest 4)
  //   - Instanced + merged (~13 draw calls, ~150k-280k tris), dither-swapped at ~250 m.

  function towerRng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 4294967296);
  }

  function towerHash(u, v) {
    let h = Math.imul(Math.round(u * 13), 374761393) ^ Math.imul(Math.round(v * 17), 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  // Point-in-polygon helper in 2D.
  function towerInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi) inside = !inside;
    }
    return inside;
  }

  // Fit the largest axis-aligned rectangle in the lot's (e1(a), e2(a)) frame strictly inside lot.poly.
  function fitTowerFootprint(lot, e1, e2) {
    if (!lot.poly) {
      const inset = 0.35;
      const hx = Math.max(3.5, lot.hx - inset), hy = Math.max(3.5, lot.hy - inset);
      return { u: lot.u, v: lot.v, a: lot.a, hx, hy, isPoly: false };
    }
    const f1 = e1(lot.a), f2 = e2(lot.a);
    const pts = lot.poly.map(([pu, pv]) => [pu * f1[0] + pv * f1[1], pu * f2[0] + pv * f2[1]]);
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity, sc = 0, tc = 0;
    for (const [s, t] of pts) {
      if (s < s0) s0 = s; if (s > s1) s1 = s;
      if (t < t0) t0 = t; if (t > t1) t1 = t;
      sc += s; tc += t;
    }
    sc /= pts.length; tc /= pts.length;
    const sw = s1 - s0, th = t1 - t0;
    const rectFits = (cs, ct, hx, hy) => {
      for (const sx of [-1, 0, 1]) for (const sy of [-1, 0, 1]) {
        if (sx === 0 && sy === 0) continue;
        if (!towerInPoly(cs + sx * hx, ct + sy * hy, pts)) return false;
      }
      return true;
    };
    const centers = [[sc, tc], [(s0 + s1) * 0.5, (t0 + t1) * 0.5]];
    for (const [ds, dt] of [[-0.12, 0], [0.12, 0], [0, -0.12], [0, 0.12]]) centers.push([sc + ds * sw, tc + dt * th]);
    const baseAspect = Math.max(0.35, Math.min(2.8, sw / Math.max(1, th)));
    const aspects = [baseAspect, 1.0, Math.min(2.6, baseAspect * 1.45), Math.max(0.38, baseAspect * 0.68)];
    let best = null;
    for (const [cs, ct] of centers) {
      if (!towerInPoly(cs, ct, pts)) continue;
      for (const ar of aspects) {
        const ax = ar >= 1 ? 1 : ar, ay = ar >= 1 ? 1 / ar : 1;
        let lo = 0, hi = Math.max(sw, th) * 0.55;
        for (let it = 0; it < 10; it++) {
          const mid = (lo + hi) * 0.5;
          if (rectFits(cs, ct, ax * mid, ay * mid)) lo = mid; else hi = mid;
        }
        const hx = ax * lo - 0.35, hy = ay * lo - 0.35;
        if (hx < 3.5 || hy < 3.5) continue;
        const area = 4 * hx * hy;
        if (!best || area > best.area) best = { cs, ct, hx, hy, area };
      }
    }
    if (!best || best.area < 64) return null;
    return {
      u: f1[0] * best.cs + f2[0] * best.ct,
      v: f1[1] * best.cs + f2[1] * best.ct,
      a: lot.a, hx: best.hx, hy: best.hy, isPoly: true,
    };
  }

  // Palette anchored to the lot's far-box colour so the ~250 m swap matches closely.
  function towerPalette(lot, R) {
    const base = new THREE.Color(lot.boxColor ?? lot.tone ?? 0x8e959c);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    const warm = hsl.h > 0.04 && hsl.h < 0.22;
    const concrete = base.clone().offsetHSL(0, -0.04, Math.min(0.12, Math.max(-0.04, 0.72 - hsl.l) * 0.35));
    const glass = new THREE.Color().setHex(warm ? (R() < 0.55 ? 0x6f7a82 : 0x847a6e) : (R() < 0.5 ? 0x627788 : 0x728492));
    glass.lerp(base, 0.32);
    const steel = new THREE.Color(warm ? 0x353330 : 0x292f36).offsetHSL(0, 0, (R() - 0.5) * 0.04);
    const timber = new THREE.Color([0x8f643e, 0xa2744a, 0x7b5435, 0x996d46][Math.floor(R() * 4)]);
    const light = new THREE.Color(warm ? 0xffe4bc : (R() < 0.65 ? 0xf6e8cf : 0xddeaff));
    const green = new THREE.Color([0x3c6330, 0x456b34, 0x365b2c, 0x4d7138][Math.floor(R() * 4)]);
    return {
      concrete: concrete.getHex(),
      glass: glass.getHex(),
      steel: steel.getHex(),
      timber: timber.getHex(),
      light: light.getHex(),
      green: green.getHex(),
      warm,
    };
  }

  // Deterministic architectural plan for one Downtown skyscraper in its own local frame:
  // origin at (u, v, gy), x in [-W/2, W/2], z in [-D/2, D/2], y = 0 at ground -> lot.h at roof.
  // opts: { W, D, hasBeacon, canopyOk }
  function towerPlan(lot, seed, opts = {}) {
    const R = towerRng(seed ?? towerHash(lot.u, lot.v));
    const W0 = opts.W ?? Math.max(7, (lot.hx ?? 12) * 2 - 0.7);
    const D0 = opts.D ?? Math.max(7, (lot.hy ?? 12) * 2 - 0.7);
    const Htot = lot.h;
    const pal = towerPalette(lot, R);
    const FH = 3.6;

    // Pick shaft archetype (0..4) by hash + height
    const rType = R();
    const minSide = Math.min(W0, D0);
    let type;
    if (Htot > 180) {
      type = rType < 0.24 ? 2 : rType < 0.48 ? 3 : rType < 0.74 && minSide >= 13 ? 4 : rType < 0.9 ? 0 : 1;
    } else if (Htot > 85) {
      type = rType < 0.22 ? 0 : rType < 0.44 ? 1 : rType < 0.66 ? 2 : rType < 0.84 ? 3 : (minSide >= 12 ? 4 : 0);
    } else {
      type = rType < 0.34 ? 1 : rType < 0.64 ? 0 : rType < 0.84 ? 3 : 2;
    }
    if (lot.boxStyle === 4 && type === 1 && R() < 0.55) type = 0;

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
      const addEdgeGarden = (axisZ, sgn, gap, span) => {
        if (gap < 1.3 || span < 4) return;
        const bw = Math.min(gap - 0.55, 2.2), bl = Math.max(2, span * 0.68);
        const off = (axisZ ? dOut : wOut) * 0.5 - 0.42 - bw * 0.5;
        if (axisZ) addBox(greenBoxes, 0, y + 0.04, sgn * off, bl, 0.48, bw, pal.green);
        else addBox(greenBoxes, sgn * off, y + 0.04, 0, bw, 0.48, bl, pal.green);
        if (gap >= 2.0) {
          const cnt = Math.min(3, Math.max(1, Math.floor(bl / 5.5)));
          for (let k = 0; k < cnt; k++) {
            const p = ((k + 0.5) / cnt - 0.5) * (bl - 1.6);
            const sc = 0.65 + R() * 0.45;
            if (axisZ) trees.push([p, y + 0.46, sgn * off, sc, R() * 6.28]);
            else trees.push([sgn * off, y + 0.46, p, sc, R() * 6.28]);
          }
        }
      };
      addEdgeGarden(true, 1, gapZ, wOut - 1.6);
      addEdgeGarden(true, -1, gapZ, wOut - 1.6);
      addEdgeGarden(false, 1, gapX, dOut - 1.6);
      addEdgeGarden(false, -1, gapX, dOut - 1.6);
    };

    // ---------- 1. Podium (2-5 storeys, recessed double-height lobby, timber soffit, canopy) ----------
    const podFloors = Htot < 40 ? 2 : Htot < 85 ? 2 + (R() < 0.55 ? 1 : 0) : Htot < 180 ? 3 + Math.floor(R() * 2) : 4 + (R() < 0.55 ? 1 : 0);
    const podH = Math.min(Htot * 0.36, podFloors * FH);
    const lobbyH = Math.min(podH, podFloors >= 2 ? 7.2 : 3.6);
    const colRec = Math.min(1.5, minSide * 0.11);
    const lobW = Math.max(4, W0 - colRec * 2), lobD = Math.max(4, D0 - colRec * 2);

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
  }

  // Build unit 8-sided chamfered octagonal prism: x,z in [-0.5, 0.5], y in [0, 1], bevel c = 0.145.
  function makeChamferGeo(c = 0.145) {
    const ring = [
      [-0.5 + c, 0.5], [0.5 - c, 0.5], [0.5, 0.5 - c], [0.5, -0.5 + c],
      [0.5 - c, -0.5], [-0.5 + c, -0.5], [-0.5, -0.5 + c], [-0.5, 0.5 - c],
    ];
    const pos = [], nrm = [];
    const push = (ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz) => {
      pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      nrm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    };
    for (let i = 0; i < 8; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % 8];
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
      const nx = -dz / l, nz = dx / l;
      push(ax, 0, az, bx, 0, bz, bx, 1, bz, nx, 0, nz);
      push(ax, 0, az, bx, 1, bz, ax, 1, az, nx, 0, nz);
      push(0, 1, 0, ax, 1, az, bx, 1, bz, 0, 1, 0);
      push(0, 0, 0, bx, 0, bz, ax, 0, az, 0, -1, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    return g;
  }

  // Small stylized vertex-colored architectural tree for terraces & roof gardens (~56 tris).
  function makeTerraceTreeGeo() {
    const parts = [
      [new THREE.CylinderGeometry(0.08, 0.14, 1.35, 5).translate(0, 0.67, 0), 0x5c4632],
      [new THREE.IcosahedronGeometry(1.05, 0).scale(1, 0.9, 1).translate(0, 1.95, 0), 0x456f32],
      [new THREE.IcosahedronGeometry(0.75, 0).translate(0.42, 2.35, 0.22), 0x527f3a],
    ];
    const pos = [], nrm = [], col = [];
    const c = new THREE.Color();
    for (const [raw, hex] of parts) {
      const g = raw.index ? raw.toNonIndexed() : raw;
      g.computeVertexNormals();
      const pa = g.attributes.position.array, na = g.attributes.normal.array;
      c.setHex(hex);
      for (let i = 0; i < pa.length; i += 3) {
        pos.push(pa[i], pa[i + 1], pa[i + 2]);
        nrm.push(na[i], na[i + 1], na[i + 2]);
        col.push(c.r, c.g, c.b);
      }
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return out;
  }

  // Shared 4x4 Bayer screen-door dither GLSL for seamless ~250 m far-box <-> near-tower crossfade.
  const TOWER_BAYER_GLSL = `
float tBayer4(vec2 p) {
  vec2 c = floor(mod(p, 4.0));
  vec2 c0 = mod(c, 2.0);
  vec2 c1 = floor(c * 0.5);
  float m = abs(c0.x - c0.y) * 8.0 + c0.y * 4.0 + abs(c1.x - c1.y) * 2.0 + c1.y;
  return (m + 0.5) / 16.0;
}`;

  const TOWER_DITHER_CLIP = `if (uTowerEye.z > 0.5 && vSwap.z > 0.5) {
  float swD = length(vSwap.xy - uTowerEye.xy) - vSwap.z;
  if (swD > 235.0) {
    float swT = smoothstep(235.0, 265.0, swD);
    if (tBayer4(gl_FragCoord.xy) < swT) discard;
  }
}`;

  // Stream grounded Downtown skyscrapers round you.
  // env: { lots, e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes, cityU?, markSwap?, placeProp? }
  function skyTowers(env) {
    const { lots, e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes, markSwap } = env;
    const placeProp = env.placeProp || function placeProp(slot) {};
    const cityU = env.cityU || { uNight: { value: 0 }, uTime: { value: 0 }, uTowerEye: { value: new THREE.Vector3(1e9, 1e9, 0) } };
    if (!cityU.uTowerEye) cityU.uTowerEye = { value: new THREE.Vector3(1e9, 1e9, 0) };
    const useDither = !!markSwap;

    const rotFor = (a) => {
      const [eu, ev] = e1(a);
      const dx = D.x * eu + P.x * ev, dz = D.y * eu + P.y * ev;
      return Math.atan2(-dz, dx);
    };

    // Rank tallest 4 Downtown lots for red aircraft warning beacons
    const beaconSet = new Set(lots.slice().sort((a, b) => b.h - a.h).slice(0, 4));

    // ---------- Shared Materials (with farLayer + Bayer dither + night lighting) ----------
    const makeGlassMat = (key, vertexColors = false) => {
      const m = farLayer(new THREE.MeshStandardMaterial({
        color: 0xffffff, vertexColors, roughness: 0.14, metalness: 0.65, envMapIntensity: 1.15,
      }), key, kU);
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        Object.assign(sh.uniforms, cityU);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute vec2 aSeed;
attribute float aBase;
attribute vec3 aSwap;
attribute float aMode;
varying vec3 vCP;
varying vec3 vCN;
varying vec2 vSeed;
varying float vBase;
varying vec3 vSwap;
varying float vMode;`).replace("#include <begin_vertex>", `#include <begin_vertex>
#ifdef USE_INSTANCING
          mat3 tIM = mat3(instanceMatrix);
          vec3 tN = objectNormal / max(vec3(dot(tIM[0], tIM[0]), dot(tIM[1], tIM[1]), dot(tIM[2], tIM[2])), vec3(1e-6));
          vCN = normalize(tIM * tN);
          vCP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
          vCN = normalize(objectNormal);
          vCP = transformed;
#endif
          vSeed = aSeed;
          vBase = aBase;
          vSwap = aSwap;
          vMode = aMode;`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vCP;
varying vec3 vCN;
varying vec2 vSeed;
varying float vBase;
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
        totalEmissiveRadiance += tEm;`);
      };
      m.customProgramCacheKey = () => key;
      return m;
    };

    const makeSolidMat = (key, { roughness = 0.82, metalness = 0.08, vertexColors = false, emissiveNight = 0 } = {}) => {
      const m = farLayer(new THREE.MeshStandardMaterial({
        color: 0xffffff, vertexColors, roughness, metalness,
      }), key, kU);
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        Object.assign(sh.uniforms, cityU);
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
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>${emissiveNight > 0 ? `\n        totalEmissiveRadiance += tLitC * (0.04 + uNight * ${emissiveNight.toFixed(2)});` : ""}`);
      };
      m.customProgramCacheKey = () => key;
      return m;
    };

    const makeBeaconMat = (key) => {
      const m = farLayer(new THREE.MeshBasicMaterial({ color: 0xff2416 }), key, kU);
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        Object.assign(sh.uniforms, cityU);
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

    // Base geometries
    const unitBoxGeo = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const unitChamferGeo = () => makeChamferGeo(0.145);
    const unitMastGeo = () => new THREE.CylinderGeometry(0.28, 1.0, 1, 8).translate(0, 0.5, 0);
    const unitBeaconGeo = () => new THREE.SphereGeometry(1, 8, 6);
    const unitTreeGeo = () => makeTerraceTreeGeo();

    // ---------- Per-lot cached plan + city transform ----------
    const entries = [];
    for (let i = 0; i < lots.length; i++) {
      const l = lots[i];
      const fp = fitTowerFootprint(l, e1, e2);
      if (!fp) continue;
      const [cx, cz] = toXZ(fp.u, fp.v);
      const rad = Math.max(fp.hx, fp.hy);
      const gy = l.t - l.h;
      const f1 = e1(fp.a), f2 = e2(fp.a);
      let lo = gy;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        lo = Math.min(lo, H(fp.u + f1[0] * sx * fp.hx + f2[0] * sy * fp.hy, fp.v + f1[1] * sx * fp.hx + f2[1] * sy * fp.hy));
      }
      const plinthBot = Math.min(lo, l.b ?? gy - 1.5) - 1.5;
      const ry = rotFor(fp.a);
      const mTower = new THREE.Matrix4().compose(
        new THREE.Vector3(cx, gy, cz),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry),
        new THREE.Vector3(1, 1, 1)
      );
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

    // ---------- InstancedMesh Pool Manager (~11 instanced + 2 merged loft = 13 draw calls) ----------
    const pools = {
      facadeBox:       { mkGeo: unitBoxGeo,     mat: matGlassInst, cast: true,  glass: true,  im: null },
      facadeChamfer:   { mkGeo: unitChamferGeo, mat: matGlassInst, cast: true,  glass: true,  im: null },
      concrete:        { mkGeo: unitBoxGeo,     mat: matConcrete,  cast: true,  glass: false, im: null },
      concreteChamfer: { mkGeo: unitChamferGeo, mat: matConcrete,  cast: true,  glass: false, im: null },
      steel:           { mkGeo: unitBoxGeo,     mat: matSteel,     cast: false, glass: false, im: null },
      timber:          { mkGeo: unitBoxGeo,     mat: matTimber,    cast: false, glass: false, im: null },
      litCrown:        { mkGeo: unitBoxGeo,     mat: matCrownLit,  cast: false, glass: false, im: null },
      greenery:        { mkGeo: unitBoxGeo,     mat: matGreen,     cast: false, glass: false, im: null },
      terraceTree:     { mkGeo: unitTreeGeo,    mat: matTree,      cast: true,  glass: false, im: null },
      mast:            { mkGeo: unitMastGeo,    mat: matSteel,     cast: true,  glass: false, im: null },
      beacon:          { mkGeo: unitBeaconGeo,  mat: matBeacon,    cast: false, glass: false, im: null },
    };

    // 2 persistent merged meshes for Type 4 twisted & tapered-angled towers
    const loftGlassMesh = add(new THREE.Mesh(new THREE.BufferGeometry(), matGlassLoft), 0);
    loftGlassMesh.castShadow = true; loftGlassMesh.receiveShadow = true; loftGlassMesh.visible = false;
    const loftFrameMesh = add(new THREE.Mesh(new THREE.BufferGeometry(), matLoftFrame), 0);
    loftFrameMesh.castShadow = true; loftFrameMesh.receiveShadow = true; loftFrameMesh.visible = false;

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
        if (pool.glass) {
          sdA.setXY(i, it.cx, it.cz);
          bsA.setX(i, it.gy);
          mdA.setX(i, it.mode || 0);
        }
      }
      im.count = n;
      im.visible = true;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      swA.needsUpdate = true;
      if (pool.glass) { sdA.needsUpdate = true; bsA.needsUpdate = true; mdA.needsUpdate = true; }
    };

    // Append a Type 4 twisted or tapered-angled shaft into the 2 shared loft buffers
    const appendLoft = (e, lf, gBuf, fBuf) => {
      const m = e.mTower;
      const cCham = 0.09;
      const unit8 = [
        [-0.5 + cCham, 0.5], [0.5 - cCham, 0.5], [0.5, 0.5 - cCham], [0.5, -0.5 + cCham],
        [0.5 - cCham, -0.5], [-0.5 + cCham, -0.5], [-0.5, -0.5 + cCham], [-0.5, 0.5 - cCham],
      ];
      const toW = (lx, ly, lz) => {
        tmpV.set(lx, ly, lz).applyMatrix4(m);
        return [tmpV.x, tmpV.y, tmpV.z];
      };
      const ringAt = (t, outPad = 0, yShift = 0) => {
        const smT = t * t * (3 - 2 * t);
        const ang = lf.kind === "twist" ? lf.twistAng * smT : 0;
        const sc = lf.kind === "twist"
          ? 1 - (1 - lf.taper) * t
          : (t < 0.45 ? 1 : 1 - (1 - lf.taper) * ((t - 0.45) / 0.55));
        const w = lf.bw * sc + outPad * 2, d = lf.bd * sc + outPad * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const yBase = lf.y0 + (lf.y1 - lf.y0) * t + yShift;
        return unit8.map(([ux, uz]) => {
          const rx = ux * w, rz = uz * d;
          const lx = rx * ca + rz * sa, lz = -rx * sa + rz * ca;
          let y = yBase;
          if (lf.kind === "taper" && t > 0.72) {
            const kTop = (t - 0.72) / 0.28;
            const proj = lf.slopeAxis === "x" ? (ux * lf.slopeDir) : (uz * lf.slopeDir);
            y -= Math.max(0, 0.5 - proj) * lf.slopeDrop * kTop;
          }
          return toW(lx, y, lz);
        });
      };

      const pushTriG = (A, B, C, colHex) => {
        const abx = B[0] - A[0], aby = B[1] - A[1], abz = B[2] - A[2];
        const acx = C[0] - A[0], acy = C[1] - A[1], acz = C[2] - A[2];
        let nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        tmpC.setHex(colHex);
        for (const P3 of [A, B, C]) {
          gBuf.pos.push(P3[0], P3[1], P3[2]);
          gBuf.nrm.push(nx, ny, nz);
          gBuf.col.push(tmpC.r, tmpC.g, tmpC.b);
          gBuf.seed.push(e.cx, e.cz);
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

      // Glass skin rings
      const rings = [];
      for (let i = 0; i <= lf.segs; i++) rings.push(ringAt(i / lf.segs, -0.06, 0));
      for (let i = 0; i < lf.segs; i++) {
        const r0 = rings[i], r1 = rings[i + 1];
        for (let k = 0; k < 8; k++) {
          const kn = (k + 1) % 8;
          pushTriG(r0[k], r0[kn], r1[kn], lf.glass);
          pushTriG(r0[k], r1[kn], r1[k], lf.glass);
        }
      }
      // Roof cap
      const topR = rings[lf.segs];
      const topC = [0, 0, 0];
      for (const P3 of topR) { topC[0] += P3[0] / 8; topC[1] += P3[1] / 8; topC[2] += P3[2] / 8; }
      for (let k = 0; k < 8; k++) pushTriG(topC, topR[k], topR[(k + 1) % 8], lf.glass);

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
  }
```

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    const cityU = { uNight: { value: 0 }, uTime: { value: 0 }, uD: { value: D }, uP: { value: P }, uYou: { value: new THREE.Vector4(0, 0, 0, 0) } };
=======
    const cityU = { uNight: { value: 0 }, uTime: { value: 0 }, uD: { value: D }, uP: { value: P }, uYou: { value: new THREE.Vector4(0, 0, 0, 0) }, uTowerEye: { value: new THREE.Vector3(1e9, 1e9, 0) } };
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    // Shared building fragment shader (used by both instanced boxes & extruded irregular polygons)
    const patchBldFragment = (sh) => {
      Object.assign(sh.uniforms, { tBrC: { value: TX.brick_col }, tBrN: { value: TX.brick_nrm }, tPlC: { value: TX.plaster_col }, tPlN: { value: TX.plaster_nrm }, tCoC: { value: TX.concrete_col }, tCoN: { value: TX.concrete_nrm } });
      Object.assign(sh.uniforms, cityU);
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
=======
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
        uniform vec3 uTowerEye;
        uniform sampler2D tBrC, tBrN, tPlC, tPlN, tCoC, tCoN;
        float cHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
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
        .replace("#include <color_fragment>", `#include <color_fragment>
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      mat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec2 vSeed;\nattribute float aStyle;\nattribute float aGround;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          vCP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          vFoot = instanceMatrix[3].y;
          vCN = normalize(mat3(instanceMatrix) * objectNormal);
          vSeed = instanceMatrix[3].xz;
          vStyle = aStyle;
          vBase = aGround > 1.0 ? aGround - 10000.0 : instanceMatrix[3].y;
          vTop = instanceMatrix[3].y + length(instanceMatrix[1].xyz);`);
        patchBldFragment(sh);
      };
      mat.customProgramCacheKey = () => "cityBlds10";
      C.bldMat = mat;
      geo.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => o.style ?? 1)), 1));
      geo.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => (o.gy != null ? o.gy - 1.5 + 10000 : 0))), 1));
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
      });
=======
      mat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec2 vSeed;\nvarying vec3 vSwap;\nattribute float aStyle;\nattribute float aGround;\nattribute vec3 aSwap;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          vCP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          vFoot = instanceMatrix[3].y;
          vCN = normalize(mat3(instanceMatrix) * objectNormal);
          vSeed = instanceMatrix[3].xz;
          vSwap = aSwap;
          vStyle = aStyle;
          vBase =