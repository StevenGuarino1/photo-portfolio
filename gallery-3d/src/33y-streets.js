// ============================================================================
// 33y-streets.js — Organic Hill-Town Street Network, Irregular Squares & Lots (Round 33, Gemini)
// Pure data module (no THREE, no DOM, deterministic seeded RNG).
// Signature: makeStreets(land, C, lanes) -> { streets, squares, lots, lamps, trees, stats, nearStreet, nearSquare }
// ============================================================================

function makeStreets(land, C, lanes) {
  const R = land.R;
  const S = land.S || (R / 2500);
  const H = (u, v) => land.height(u, v);
  const isCity = (z) => z === "dense" || z === "homes" || z === "villas" || z === "civic";

  const isOpts = lanes && !Array.isArray(lanes);
  const rawTrunks = isOpts ? (lanes.trunks || []) : (Array.isArray(lanes) ? lanes : []);
  const seedInit = (isOpts && typeof lanes.seed === "number") ? lanes.seed : 33202612;

  // Deterministic Mulberry32 PRNG (no Math.random anywhere)
  let _seed = seedInit >>> 0;
  const rng = () => {
    _seed = (_seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rRange = (a, b) => a + rng() * (b - a);
  const rInt = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const clampV = (x, a, b) => (x < a ? a : x > b ? b : x);

  const keepD = (isOpts && typeof lanes.keepD === "function")
    ? lanes.keepD
    : (C && typeof C.keepDist === "function")
      ? (u, v) => C.keepDist(u, v)
      : (u, v) => {
        if (typeof land.pushOutOfKept !== "function") return 999;
        const p0 = land.pushOutOfKept(u, v, 0);
        if (Math.hypot(p0[0] - u, p0[1] - v) > 0.05) return 0;
        const p1 = land.pushOutOfKept(u, v, 30);
        const d = Math.hypot(p1[0] - u, p1[1] - v);
        return Math.max(0, 30 - d);
      };

  const wellMargin = (C && typeof C.wellMargin === "function")
    ? (u, v) => C.wellMargin(u, v)
    : () => 9999;

  // Collect marker exclusion discs from land.markers
  const markerExcl = [];
  if (land.markers) {
    const addM = (arr, rad) => {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const m = arr[i];
        if (m && typeof m.u === "number" && typeof m.v === "number") {
          markerExcl.push({ u: m.u, v: m.v, r: rad });
        }
      }
    };
    addM(land.markers.midTowers, 32);
    addM(land.markers.fins, 34 * S);
    for (const k in land.markers) {
      if (k === "midTowers" || k === "fins") continue;
      addM(land.markers[k], 22);
    }
  }

  const nearMarker = (u, v, pad = 0) => {
    for (let i = 0; i < markerExcl.length; i++) {
      const m = markerExcl[i];
      const lim = m.r + pad;
      const du = u - m.u, dv = v - m.v;
      if (du * du + dv * dv < lim * lim) return true;
    }
    return false;
  };

  const isValidPoint = (u, v, opts = {}) => {
    const padKeep = opts.padKeep !== undefined ? opts.padKeep : 22;
    const padWell = opts.padWell !== undefined ? opts.padWell : 64;
    const padLip = opts.padLip !== undefined ? opts.padLip : 48 * S;
    const allowStep = !!opts.allowStep;
    const padMark = opts.padMark !== undefined ? opts.padMark : 4;

    const r = Math.hypot(u, v);
    if (r > R - padLip || r < 540 * S) return false;
    if (keepD(u, v) < padKeep) return false;
    if (wellMargin(u, v) < padWell) return false;
    const z = land.zone(u, v);
    if (!isCity(z)) return false;
    if (typeof land.lakeAtUV === "function" && land.lakeAtUV(u, v, 16)) return false;
    if (nearMarker(u, v, padMark)) return false;
    if (!allowStep && typeof land.terraceStep === "function" && land.terraceStep(u, v)) return false;
    return true;
  };

  const gradAt = (u, v) => {
    const eps = 4.0;
    const gx = (H(u + eps, v) - H(u - eps, v)) / (2 * eps);
    const gy = (H(u, v + eps) - H(u, v - eps)) / (2 * eps);
    return [gx, gy, Math.hypot(gx, gy)];
  };

  const segGrade = (ax, ay, bx, by) => {
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 1e-4) return 0;
    const ha = H(ax, ay), hb = H(bx, by);
    const hm = H((ax + bx) * 0.5, (ay + by) * 0.5);
    const gFull = Math.abs(hb - ha) / d;
    const gH1 = Math.abs(hm - ha) / (d * 0.5);
    const gH2 = Math.abs(hb - hm) / (d * 0.5);
    return Math.max(gFull, gH1, gH2);
  };

  const distSegSq = (u, v, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
    const t = d2 > 1e-6 ? clampV(((u - ax) * dx + (v - ay) * dy) / d2, 0, 1) : 0;
    const px = ax + dx * t - u, py = ay + dy * t - v;
    return [px * px + py * py, ax + dx * t, ay + dy * t, t];
  };

  // Spatial hash grid (48 m cells)
  const CELL = 48;
  const cellKey = (cx, cy) => ((cx + 2048) << 12) ^ (cy + 2048);

  const makeHash = () => {
    const map = new Map();
    const insertBox = (item, minU, minV, maxU, maxV) => {
      const x0 = Math.floor(minU / CELL), x1 = Math.floor(maxU / CELL);
      const y0 = Math.floor(minV / CELL), y1 = Math.floor(maxV / CELL);
      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          const k = cellKey(x, y);
          let b = map.get(k);
          if (!b) { b = []; map.set(k, b); }
          b.push(item);
        }
      }
    };
    const query = (u, v, rad, fn) => {
      const x0 = Math.floor((u - rad) / CELL), x1 = Math.floor((u + rad) / CELL);
      const y0 = Math.floor((v - rad) / CELL), y1 = Math.floor((v + rad) / CELL);
      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          const b = map.get(cellKey(x, y));
          if (!b) continue;
          for (let i = 0; i < b.length; i++) {
            if (fn(b[i]) === true) return true;
          }
        }
      }
      return false;
    };
    return { insertBox, query };
  };

  const segHash = makeHash();
  const minorSegHash = makeHash(); // branch + alley + stair only (excludes trunks)
  const bldgHash = makeHash();

  const allSegs = [];
  let nextStreetId = 1;

  const registerPolyline = (pts, width, kind, closed, streetId) => {
    const n = pts.length;
    const count = closed ? n : n - 1;
    const hw = width * 0.5;
    for (let i = 0; i < count; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const dx = b.u - a.u, dy = b.v - a.v;
      const len = Math.hypot(dx, dy);
      if (len < 0.5) continue;
      const seg = {
        id: allSegs.length,
        streetId,
        segIdx: i,
        kind,
        hw,
        ax: a.u, ay: a.v,
        bx: b.u, by: b.v,
        tx: dx / len, ty: dy / len,
        len,
      };
      allSegs.push(seg);
      const minU = Math.min(a.u, b.u) - hw;
      const maxU = Math.max(a.u, b.u) + hw;
      const minV = Math.min(a.v, b.v) - hw;
      const maxV = Math.max(a.v, b.v) + hw;
      segHash.insertBox(seg, minU, minV, maxU, maxV);
      if (kind !== "trunk") minorSegHash.insertBox(seg, minU, minV, maxU, maxV);
    }
  };

  // Register existing trunk lanes (Circuit, ridge lanes, terrace streets, spurs)
  const trunks = [];
  for (let i = 0; i < rawTrunks.length; i++) {
    const tr = rawTrunks[i];
    if (!tr || !tr.pts || tr.pts.length < 2) continue;
    const sid = nextStreetId++;
    const pts = tr.pts.map((p) => ({ u: p.u, v: p.v, y: H(p.u, p.v) }));
    const width = tr.width || 8;
    const closed = !!tr.closed;
    trunks.push({ id: sid, pts, width, closed, kind: tr.kind || "trunk" });
    registerPolyline(pts, width, "trunk", closed, sid);
  }

  const junctions = [];
  const addJunction = (u, v, ang) => {
    for (let i = 0; i < junctions.length; i++) {
      const j = junctions[i];
      const du = j.u - u, dv = j.v - v;
      if (du * du + dv * dv < 26 * 26) {
        j.degree++;
        return;
      }
    }
    junctions.push({ u, v, ang, degree: 2 });
  };

  const findNearestSeg = (u, v, rad, excludeId, minSelfGap, onlyKind = null) => {
    let best = null;
    let bestD2 = rad * rad;
    let bestPx = 0, bestPy = 0;
    segHash.query(u, v, rad, (seg) => {
      if (onlyKind && seg.kind !== onlyKind) return;
      if (seg.streetId === excludeId && seg.segIdx >= minSelfGap) return;
      const [d2, px, py] = distSegSq(u, v, seg.ax, seg.ay, seg.bx, seg.by);
      if (d2 < bestD2) {
        bestD2 = d2;
        best = seg;
        bestPx = px;
        bestPy = py;
      }
    });
    return best ? { seg: best, dist: Math.sqrt(bestD2), px: bestPx, py: bestPy } : null;
  };

  const hasParallelNear = (u, v, dx, dy, minDist, excludeId) => {
    let hit = false;
    const lim2 = minDist * minDist;
    segHash.query(u, v, minDist + 8, (seg) => {
      if (seg.streetId === excludeId) return;
      const [d2] = distSegSq(u, v, seg.ax, seg.ay, seg.bx, seg.by);
      if (d2 < lim2) {
        const dot = Math.abs(dx * seg.tx + dy * seg.ty);
        if (dot > 0.68) { hit = true; return true; }
      }
    });
    return hit;
  };

  const streets = [];
  const MAX_CAR_GRADE = 0.112;

  // Street grower: car branch (<= 12%), straight view street, alley, or stair lane
  const growStreet = (u0, v0, ang0, opts = {}) => {
    const kind = opts.kind || "branch";
    const isView = !!opts.isView;
    const isCar = kind === "branch";
    const width = opts.width || (kind === "branch" ? rRange(8.0, 10.0) : kind === "alley" ? rRange(4.0, 5.0) : rRange(3.2, 4.0));
    const stepLen = kind === "stair" ? 9.0 : kind === "alley" ? 11.0 : 14.0;
    const maxSteps = opts.maxSteps || (kind === "branch" ? 36 : kind === "alley" ? 18 : 16);
    const minParallel = opts.minParallel || (kind === "branch" ? 42 : kind === "alley" ? 28 : 24);
    const snapDist = kind === "branch" ? 24 : 18;
    const sid = nextStreetId++;

    const pts = [{ u: u0, v: v0, y: H(u0, v0) }];
    let u = u0, v = v0;
    let ang = ang0;
    let curv = (rng() - 0.5) * 0.04;
    let snapped = false;
    let steepBreakPt = null;

    const phase = rng() * Math.PI * 2;
    const freq = rRange(0.14, 0.28);

    for (let st = 0; st < maxSteps; st++) {
      if (!isView && kind !== "stair") {
        curv = curv * 0.72 + (rng() - 0.5) * 0.09 + Math.sin(st * freq + phase) * 0.025;
        curv = clampV(curv, -0.14, 0.14);
        ang += curv;
      }

      let chosenAng = ang;
      let nx = u + Math.cos(chosenAng) * stepLen;
      let ny = v + Math.sin(chosenAng) * stepLen;

      if (isCar) {
        const g0 = segGrade(u, v, nx, ny);
        const stepHit0 = typeof land.terraceStep === "function" && land.terraceStep(nx, ny);
        if (g0 > MAX_CAR_GRADE || stepHit0) {
          if (isView) {
            steepBreakPt = { u, v, ang };
            break;
          }
          let found = false;
          for (let deg = 8; deg <= 76; deg += 8) {
            const rad = deg * (Math.PI / 180);
            let bestTry = null, bestScore = 1e9;
            for (const sgn of [-1, 1]) {
              const cand = ang + sgn * rad;
              const cx = u + Math.cos(cand) * stepLen;
              const cy = v + Math.sin(cand) * stepLen;
              if (!isValidPoint(cx, cy, { padKeep: 20, padWell: 64, allowStep: false })) continue;
              const gc = segGrade(u, v, cx, cy);
              if (gc <= MAX_CAR_GRADE) {
                const score = deg + Math.abs(gc - 0.07) * 15;
                if (score < bestScore) { bestScore = score; bestTry = { cand, cx, cy }; }
              }
            }
            if (bestTry) {
              chosenAng = bestTry.cand;
              nx = bestTry.cx;
              ny = bestTry.cy;
              ang = chosenAng;
              found = true;
              break;
            }
          }
          if (!found) {
            steepBreakPt = { u, v, ang };
            break;
          }
        }
      }

      const valid = isValidPoint(nx, ny, {
        padKeep: kind === "stair" ? 18 : 20,
        padWell: 63,
        padLip: isView ? 38 * S : 48 * S,
        allowStep: kind === "stair",
      });
      if (!valid) {
        let lo = 0, hi = 1;
        for (let b = 0; b < 5; b++) {
          const mid = (lo + hi) * 0.5;
          const mx = u + (nx - u) * mid, my = v + (ny - v) * mid;
          if (isValidPoint(mx, my, { padKeep: 19, padWell: 63, padLip: isView ? 38 * S : 48 * S, allowStep: kind === "stair" })) {
            lo = mid;
          } else {
            hi = mid;
          }
        }
        if (lo > 0.25) {
          const ex = u + (nx - u) * lo, ey = v + (ny - v) * lo;
          if (!isCar || segGrade(u, v, ex, ey) <= MAX_CAR_GRADE) {
            pts.push({ u: ex, v: ey, y: H(ex, ey) });
          }
        }
        break;
      }

      if (st >= 2) {
        const hit = findNearestSeg(nx, ny, snapDist, sid, 0);
        if (hit && hit.dist < snapDist) {
          const dxS = hit.px - u, dyS = hit.py - v;
          const dS = Math.hypot(dxS, dyS);
          const headingDot = dS > 1e-3 ? ((dxS / dS) * Math.cos(ang) + (dyS / dS) * Math.sin(ang)) : 0;
          if (dS > 4 && headingDot > 0.15) {
            const gSnap = segGrade(u, v, hit.px, hit.py);
            if (!isCar || gSnap <= 0.118) {
              pts.push({ u: hit.px, v: hit.py, y: H(hit.px, hit.py) });
              addJunction(hit.px, hit.py, ang);
              snapped = true;
              break;
            }
          }
        }
      }

      if (st >= 2 && !isView) {
        if (hasParallelNear(nx, ny, Math.cos(ang), Math.sin(ang), minParallel, sid)) {
          break;
        }
      }

      pts.push({ u: nx, v: ny, y: H(nx, ny) });
      u = nx;
      v = ny;
    }

    let totalLen = 0;
    for (let i = 1; i < pts.length; i++) totalLen += Math.hypot(pts[i].u - pts[i - 1].u, pts[i].v - pts[i - 1].v);
    const minLen = kind === "branch" ? 38 : kind === "alley" ? 28 : 18;
    if (pts.length < 3 || totalLen < minLen) return { street: null, steepBreakPt };

    const street = {
      id: sid,
      kind,
      width,
      pts,
      length: totalLen,
      isView,
      snapped,
      ridge: land.ridgeIndex(pts[1].u, pts[1].v),
    };
    streets.push(street);
    registerPolyline(pts, width, kind, false, sid);
    addJunction(u0, v0, ang0);
    return { street, steepBreakPt };
  };

  const spawnStairFrom = (u0, v0, ang0, maxSteps = 14, isView = false) => {
    const res = growStreet(u0, v0, ang0, {
      kind: "stair",
      width: rRange(3.2, 4.0),
      maxSteps,
      minParallel: 26,
      isView,
    });
    return res.street;
  };

  // STAGE A: view corridors (straight streets ending in a valley or rim view)
  const viewRadii = [940 * S, 1260 * S, 1560 * S, 1860 * S, 2140 * S];
  for (let ri = 0; ri < 3; ri++) {
    for (let vi = 0; vi < viewRadii.length; vi++) {
      const r = viewRadii[vi] + rRange(-35, 35) * S;
      const thCenter = land.ridgeCompassAt(ri, r);
      const [cu, cv] = land.toGameUV(r, thCenter);
      if (!isValidPoint(cu, cv, { padKeep: 26, padWell: 72, allowStep: false })) continue;

      const sides = (vi === 1 || vi === 3) ? [-1, 1] : [(vi + ri) % 2 === 0 ? 1 : -1];
      for (const side of sides) {
        const [tu, tv] = land.toGameUV(r, thCenter + side * 6);
        const ang = Math.atan2(tv - cv, tu - cu) + rRange(-0.14, 0.14);
        let maxG = 0;
        for (let k = 1; k <= 10; k++) {
          const px = cu + Math.cos(ang) * k * 14;
          const py = cv + Math.sin(ang) * k * 14;
          if (!isValidPoint(px, py, { padKeep: 20, padWell: 64, allowStep: true })) break;
          const g = segGrade(cu + Math.cos(ang) * (k - 1) * 14, cv + Math.sin(ang) * (k - 1) * 14, px, py);
          if (g > maxG) maxG = g;
        }
        if (maxG <= MAX_CAR_GRADE) {
          const res = growStreet(cu, cv, ang, { kind: "branch", width: rRange(8.5, 9.6), maxSteps: 28, isView: true });
          if (res.steepBreakPt) {
            spawnStairFrom(res.steepBreakPt.u, res.steepBreakPt.v, res.steepBreakPt.ang, 12, true);
          }
        } else {
          spawnStairFrom(cu, cv, ang, 18, true);
        }
      }
    }

    for (const thOff of [-9, 9]) {
      const rOut = 2040 * S;
      const th = land.ridgeCompassAt(ri, rOut) + thOff;
      const [cu, cv] = land.toGameUV(rOut, th);
      if (!isValidPoint(cu, cv, { padKeep: 24, padWell: 68, allowStep: false })) continue;
      const angOut = Math.atan2(cv, cu) + rRange(-0.18, 0.18);
      const res = growStreet(cu, cv, angOut, { kind: "branch", width: 8.6, maxSteps: 22, isView: true });
      if (res.steepBreakPt) {
        spawnStairFrom(res.steepBreakPt.u, res.steepBreakPt.v, res.steepBreakPt.ang, 14, true);
      }
    }
  }

  // STAGE B: primary branch streets off the trunks (every ~60-120 m, varied angles)
  const branchFromPolyline = (pts, closed, minGap, maxGap, maxSteps, isSecondary) => {
    const n = pts.length;
    const segCount = closed ? n : n - 1;
    let acc = rRange(25, 65);
    let nextTarget = rRange(minGap, maxGap);
    let sideFlip = rng() < 0.5 ? 1 : -1;

    for (let i = 0; i < segCount; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const dx = b.u - a.u, dy = b.v - a.v;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const baseAng = Math.atan2(dy, dx);

      let pos = 0;
      while (acc + (len - pos) >= nextTarget) {
        const step = nextTarget - acc;
        pos += step;
        const t = pos / len;
        const su = a.u + dx * t, sv = a.v + dy * t;
        acc = 0;
        nextTarget = rRange(minGap, maxGap);

        if (!isValidPoint(su, sv, { padKeep: 22, padWell: 66, allowStep: false })) continue;

        const bothSides = !isSecondary && rng() < 0.55;
        const sideList = bothSides ? [sideFlip, -sideFlip] : [sideFlip];
        sideFlip = -sideFlip;

        for (const sgn of sideList) {
          const offsetDeg = rRange(55, 125);
          const launchAng = baseAng + sgn * offsetDeg * (Math.PI / 180);
          const testU = su + Math.cos(launchAng) * 16;
          const testV = sv + Math.sin(launchAng) * 16;
          if (!isValidPoint(testU, testV, { padKeep: 20, padWell: 64, allowStep: false })) continue;

          const initG = segGrade(su, sv, testU, testV);
          if (initG > MAX_CAR_GRADE && rng() < 0.55) {
            spawnStairFrom(su, sv, launchAng, 14, false);
          } else {
            const res = growStreet(su, sv, launchAng, {
              kind: "branch",
              width: rRange(8.0, 10.0),
              maxSteps,
              minParallel: 42,
            });
            if (res.steepBreakPt && rng() < 0.65) {
              spawnStairFrom(res.steepBreakPt.u, res.steepBreakPt.v, res.steepBreakPt.ang, 12, false);
            }
          }
        }
      }
      acc += (len - pos);
    }
  };

  for (let i = 0; i < trunks.length; i++) {
    branchFromPolyline(trunks[i].pts, trunks[i].closed, 62, 118, 34, false);
  }

  // STAGE C: secondary branching + organic infill seeds
  const primaryCount = streets.length;
  for (let i = 0; i < primaryCount; i++) {
    if (streets[i].kind !== "branch") continue;
    branchFromPolyline(streets[i].pts, false, 68, 122, 24, true);
  }

  const pocketStep = 82 * S;
  for (let gu = -R + 120 * S; gu <= R - 120 * S; gu += pocketStep) {
    for (let gv = -R + 120 * S; gv <= R - 120 * S; gv += pocketStep) {
      const pu = gu + rRange(-26, 26) * S;
      const pv = gv + rRange(-26, 26) * S;
      if (!isValidPoint(pu, pv, { padKeep: 24, padWell: 68, allowStep: false })) continue;
      const near = findNearestSeg(pu, pv, 66, -1, 0);
      if (near) continue;

      const [gx, gy] = gradAt(pu, pv);
      const contourAng = Math.atan2(gx, -gy);
      const diagOff = (rng() < 0.5 ? 1 : -1) * rRange(0.35, 0.85);
      const a1 = contourAng + diagOff;
      growStreet(pu, pv, a1, { kind: "branch", width: rRange(8.0, 9.6), maxSteps: 22, minParallel: 40 });
      growStreet(pu, pv, a1 + Math.PI + rRange(-0.22, 0.22), { kind: "branch", width: rRange(8.0, 9.6), maxSteps: 22, minParallel: 40 });
    }
  }

  const midCount = streets.length;
  for (let i = primaryCount; i < midCount; i++) {
    if (streets[i].kind !== "branch") continue;
    branchFromPolyline(streets[i].pts, false, 78, 130, 16, true);
  }

  // STAGE D: stair shortcuts at terrace steps (none now) + pedestrian alleys
  if (Array.isArray(land.STEPS)) {
    for (let si = 0; si < land.STEPS.length; si++) {
      const tStep = land.STEPS[si][0];
      const rAbove = (tStep - 0.022) * R;
      for (let ri = 0; ri < 3; ri++) {
        const thMid = land.ridgeCompassAt(ri, rAbove);
        for (let k = -3; k <= 3; k++) {
          const th = thMid + k * rRange(5.5, 8.5);
          const [su, sv] = land.toGameUV(rAbove, th);
          if (!isValidPoint(su, sv, { padKeep: 24, padWell: 68, allowStep: true })) continue;
          if (findNearestSeg(su, sv, 38, -1, 0, "stair")) continue;
          const outAng = Math.atan2(sv, su) + rRange(-0.2, 0.2);
          spawnStairFrom(su, sv, outAng, 16, false);
        }
      }
    }
  }

  const preAlleyCount = streets.length;
  for (let i = 0; i < preAlleyCount; i++) {
    const s = streets[i];
    if (s.kind !== "branch" || s.pts.length < 4) continue;
    if (rng() > 0.42) continue;
    const midIdx = rInt(1, s.pts.length - 2);
    const p = s.pts[midIdx], pNext = s.pts[midIdx + 1];
    const z = land.zone(p.u, p.v);
    if (z !== "dense" && z !== "homes") continue;
    const baseAng = Math.atan2(pNext.v - p.v, pNext.u - p.u);
    const sgn = rng() < 0.5 ? 1 : -1;
    const alleyAng = baseAng + sgn * rRange(68, 112) * (Math.PI / 180);
    growStreet(p.u, p.v, alleyAng, {
      kind: "alley",
      width: rRange(4.0, 5.0),
      maxSteps: 12,
      minParallel: 28,
    });
  }

  // STAGE E: strict car-street grade post-check
  let maxCarGrade = 0;
  for (let i = 0; i < streets.length; i++) {
    const s = streets[i];
    if (s.kind !== "branch") continue;
    let worst = 0;
    for (let k = 1; k < s.pts.length; k++) {
      const a = s.pts[k - 1], b = s.pts[k];
      const d = Math.hypot(b.u - a.u, b.v - a.v);
      const g = d > 0.1 ? Math.abs(b.y - a.y) / d : 0;
      if (g > worst) worst = g;
    }
    if (worst > 0.119) {
      s.kind = "stair";
      s.width = rRange(3.3, 4.0);
    } else if (worst > maxCarGrade) {
      maxCarGrade = worst;
    }
  }

  // STAGE F: small irregular squares
  const squares = [];
  const candJunctions = junctions.filter((j) =>
    j.degree >= 3 &&
    isValidPoint(j.u, j.v, { padKeep: 32, padWell: 82, padLip: 70 * S, allowStep: false })
  );
  for (let i = candJunctions.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candJunctions[i]; candJunctions[i] = candJunctions[j]; candJunctions[j] = tmp;
  }

  const addSquareIfSpaced = (u, v, ang) => {
    const minSqSpace = rRange(250, 360);
    for (let i = 0; i < squares.length; i++) {
      const sq = squares[i];
      const du = sq.u - u, dv = sq.v - v;
      if (du * du + dv * dv < minSqSpace * minSqSpace) return false;
    }
    const [, , gm] = gradAt(u, v);
    if (gm > 0.115) return false;

    const rad = rRange(10.5, 19.5);
    const nSides = rInt(6, 9);
    const stretch = rRange(1.06, 1.28);
    const rot = ang + rRange(-0.4, 0.4);
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const poly = [];
    let ok = true;
    for (let k = 0; k < nSides; k++) {
      const a = (k / nSides) * Math.PI * 2 + rRange(-0.14, 0.14);
      const rLocal = rad * rRange(0.82, 1.12);
      const lx = Math.cos(a) * rLocal * stretch;
      const ly = Math.sin(a) * rLocal / Math.sqrt(stretch);
      const pu = u + cr * lx - sr * ly;
      const pv = v + sr * lx + cr * ly;
      if (!isValidPoint(pu, pv, { padKeep: 22, padWell: 66, allowStep: false })) { ok = false; break; }
      poly.push({ u: pu, v: pv, y: H(pu, pv) });
    }
    if (!ok) return false;
    squares.push({ u, v, r: rad * 1.15, y: H(u, v), pts: poly, ridge: land.ridgeIndex(u, v) });
    return true;
  };

  for (let i = 0; i < candJunctions.length; i++) {
    addSquareIfSpaced(candJunctions[i].u, candJunctions[i].v, candJunctions[i].ang);
  }
  for (let i = 0; i < junctions.length; i++) {
    const j = junctions[i];
    if (j.degree < 2) continue;
    if (!isValidPoint(j.u, j.v, { padKeep: 32, padWell: 82, padLip: 70 * S, allowStep: false })) continue;
    addSquareIfSpaced(j.u, j.v, j.ang);
  }

  const nearStreet = (u, v, pad = 1.0) => {
    let hit = false;
    minorSegHash.query(u, v, pad + 8, (seg) => {
      const lim = seg.hw + pad;
      const [d2] = distSegSq(u, v, seg.ax, seg.ay, seg.bx, seg.by);
      if (d2 < lim * lim) { hit = true; return true; }
    });
    return hit;
  };

  const nearAnyStreet = (u, v, pad = 1.0) => {
    let hit = false;
    segHash.query(u, v, pad + 10, (seg) => {
      const lim = seg.hw + pad;
      const [d2] = distSegSq(u, v, seg.ax, seg.ay, seg.bx, seg.by);
      if (d2 < lim * lim) { hit = true; return true; }
    });
    return hit;
  };

  const nearSquare = (u, v, pad = 1.0) => {
    for (let i = 0; i < squares.length; i++) {
      const sq = squares[i];
      const lim = sq.r + pad;
      const du = u - sq.u, dv = v - sq.v;
      if (du * du + dv * dv < lim * lim) return true;
    }
    return false;
  };

  // STAGE G: blocks -> lots
  const obbOverlap = (a, b, pad) => {
    const dx = b.u - a.u, dy = b.v - a.v;
    const maxR = a.rad + b.rad + pad;
    if (dx * dx + dy * dy >= maxR * maxR) return false;

    const ahw = a.hw + pad * 0.5, ahd = a.hd + pad * 0.5;
    const bhw = b.hw + pad * 0.5, bhd = b.hd + pad * 0.5;

    const axes = [
      [a.cu, a.su],
      [-a.su, a.cu],
      [b.cu, b.su],
      [-b.su, b.cu],
    ];
    for (let i = 0; i < 4; i++) {
      const ax = axes[i][0], ay = axes[i][1];
      const dist = Math.abs(dx * ax + dy * ay);
      const rA = ahw * Math.abs(a.cu * ax + a.su * ay) + ahd * Math.abs(-a.su * ax + a.cu * ay);
      const rB = bhw * Math.abs(b.cu * ax + b.su * ay) + bhd * Math.abs(-b.su * ax + b.cu * ay);
      if (dist >= rA + rB) return false;
    }
    return true;
  };

  const overlapsPlacedBldg = (cand, pad) => {
    let hit = false;
    bldgHash.query(cand.u, cand.v, cand.rad + 28 + pad, (other) => {
      if (obbOverlap(cand, other, pad)) { hit = true; return true; }
    });
    return hit;
  };

  const registerBldg = (b) => {
    bldgHash.insertBox(b, b.u - b.rad, b.v - b.rad, b.u + b.rad, b.v + b.rad);
  };

  const canPlaceBox = (u, v, bw, bd, rotRadUV, gapPad) => {
    const hw = bw * 0.5, hd = bd * 0.5;
    const cu = Math.cos(rotRadUV), su = Math.sin(rotRadUV);
    const rad = Math.hypot(hw, hd);

    const zc = land.zone(u, v);
    if (!isCity(zc)) return false;
    if (keepD(u, v) < 15 || wellMargin(u, v) < 62) return false;

    const pts9 = [
      [0, 0],
      [hw, hd], [-hw, hd], [hw, -hd], [-hw, -hd],
      [hw, 0], [-hw, 0], [0, hd], [0, -hd],
    ];
    for (let k = 0; k < 9; k++) {
      const lx = pts9[k][0], ly = pts9[k][1];
      const pu = u + cu * lx - su * ly;
      const pv = v + su * lx + cu * ly;
      if (keepD(pu, pv) < 13 || wellMargin(pu, pv) < 61) return false;
      const z = land.zone(pu, pv);
      if (!isCity(z)) return false;
      if (nearMarker(pu, pv, 4)) return false;
      if (nearAnyStreet(pu, pv, 1.3)) return false;
      if (nearSquare(pu, pv, 1.2)) return false;
    }

    const cand = { u, v, hw, hd, cu, su, rad };
    if (overlapsPlacedBldg(cand, gapPad)) return false;
    return cand;
  };

  const zoneSpec = (z, prevFloors) => {
    let minF, maxF, frontMin, frontMax, depthMin, depthMax, setbackMin, setbackMax, openProb, gapPad;
    if (z === "dense") {
      minF = 6; maxF = 10;
      frontMin = 15; frontMax = 30;
      depthMin = 13; depthMax = 20;
      setbackMin = 2.0; setbackMax = 3.5;
      openProb = 0.10;
      gapPad = 1.4;
    } else if (z === "homes") {
      minF = 4; maxF = 6;
      frontMin = 12; frontMax = 22;
      depthMin = 11; depthMax = 17;
      setbackMin = 2.8; setbackMax = 5.2;
      openProb = 0.24;
      gapPad = 2.6;
    } else if (z === "villas") {
      minF = 2; maxF = 3;
      frontMin = 18; frontMax = 35;
      depthMin = 10; depthMax = 15;
      setbackMin = 4.5; setbackMax = 9.0;
      openProb = 0.32;
      gapPad = 5.0;
    } else {
      minF = 3; maxF = 6;
      frontMin = 22; frontMax = 36;
      depthMin = 16; depthMax = 24;
      setbackMin = 4.5; setbackMax = 8.0;
      openProb = 0.28;
      gapPad = 4.5;
    }

    let floors = rInt(minF, maxF);
    if (floors === prevFloors && maxF > minF && rng() < 0.72) {
      floors = floors < maxF ? floors + 1 : floors - 1;
    }
    const lotFront = rRange(frontMin, frontMax);
    const bw = z === "villas" ? lotFront * rRange(0.55, 0.72) : lotFront * rRange(0.84, 0.96);
    const bd = rRange(depthMin, depthMax);
    const setback = rRange(setbackMin, setbackMax);
    return { floors, minF, lotFront, bw, bd, setback, openProb, gapPad };
  };

  const ridgeLots = [[], [], []];
  const infillLots = [[], [], []];

  const emitLotAlongPolyline = (pts, streetHW, closed, isTrunk) => {
    const n = pts.length;
    const segCount = closed ? n : n - 1;

    for (const side of [-1, 1]) {
      let prevFloors = -1;
      let cursor = rRange(4, 14);
      let segAcc = 0;

      for (let i = 0; i < segCount; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        const dx = b.u - a.u, dy = b.v - a.v;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const tx = dx / len, ty = dy / len;
        const nx = -ty * side, ny = tx * side;
        const rotAng = Math.atan2(ty, tx);

        while (cursor < segAcc + len) {
          const t = (cursor - segAcc) / len;
          const su = a.u + dx * t, sv = a.v + dy * t;
          const probeU = su + nx * (streetHW + 10);
          const probeV = sv + ny * (streetHW + 10);
          const z = land.zone(probeU, probeV);

          if (!isCity(z)) {
            cursor += 16;
            continue;
          }

          const spec = zoneSpec(z, prevFloors);
          cursor += spec.lotFront + (z === "dense" ? rRange(1.5, 4.0) : z === "homes" ? rRange(3.0, 6.5) : rRange(5.0, 10.0));

          if (rng() < spec.openProb) continue;

          const extraSetback = isTrunk ? 6.5 : 0;
          const off = streetHW + spec.setback + extraSetback + spec.bd * 0.5;
          const lu = su + nx * off, lv = sv + ny * off;

          const hFront = H(lu - nx * spec.bd * 0.45, lv - ny * spec.bd * 0.45);
          const hBack = H(lu + nx * spec.bd * 0.45, lv + ny * spec.bd * 0.45);
          const slopeAcross = Math.abs(hBack - hFront) / Math.max(4, spec.bd);

          const hLeft = H(lu - tx * spec.bw * 0.45, lv - ty * spec.bw * 0.45);
          const hRight = H(lu + tx * spec.bw * 0.45, lv + ty * spec.bw * 0.45);
          const slopeAlong = Math.abs(hRight - hLeft) / Math.max(4, spec.bw);

          const bucket = z === "civic" ? 3 : -1;
          const ri = land.ridgeIndex(lu, lv);

          if (slopeAlong > 0.068 && spec.bw >= 16 && rng() < 0.46) {
            const w1 = spec.bw * rRange(0.46, 0.54);
            const w2 = spec.bw - w1 - 0.4;
            const d1 = spec.bd;
            const d2 = spec.bd * rRange(0.84, 0.98);
            const rightHigher = hRight >= hLeft;
            const fHi = spec.floors;
            const fLo = Math.max(spec.minF, fHi - (rng() < 0.35 ? 2 : 1));

            const u1 = lu - tx * (w2 * 0.5 + 0.2), v1 = lv - ty * (w2 * 0.5 + 0.2);
            const u2 = lu + tx * (w1 * 0.5 + 0.2), v2 = lv + ty * (w1 * 0.5 + 0.2);
            const c1 = canPlaceBox(u1, v1, w1, d1, rotAng, spec.gapPad * 0.6);
            const c2 = canPlaceBox(u2, v2, w2, d2, rotAng, spec.gapPad * 0.6);
            if (c1 && c2 && !obbOverlap(c1, c2, 0.1)) {
              registerBldg(c1);
              registerBldg(c2);
              ridgeLots[ri].push({ u: u1, v: v1, bw: w1, bd: d1, floors: rightHigher ? fLo : fHi, rotRadUV: rotAng, bucket });
              ridgeLots[ri].push({ u: u2, v: v2, bw: w2, bd: d2, floors: rightHigher ? fHi : fLo, rotRadUV: rotAng, bucket });
              prevFloors = fHi;
              continue;
            }
          } else if (slopeAcross > 0.075 && spec.bd >= 13 && rng() < 0.42) {
            const d1 = spec.bd * 0.52, d2 = spec.bd * 0.46;
            const backHigher = hBack >= hFront;
            const fHi = spec.floors;
            const fLo = Math.max(spec.minF, fHi - 1);
            const u1 = lu - nx * (d2 * 0.5 + 0.3), v1 = lv - ny * (d2 * 0.5 + 0.3);
            const u2 = lu + nx * (d1 * 0.5 + 0.3), v2 = lv + ny * (d1 * 0.5 + 0.3);
            const c1 = canPlaceBox(u1, v1, spec.bw, d1, rotAng, spec.gapPad * 0.6);
            const c2 = canPlaceBox(u2, v2, spec.bw * 0.88, d2, rotAng, spec.gapPad * 0.6);
            if (c1 && c2 && !obbOverlap(c1, c2, 0.1)) {
              registerBldg(c1);
              registerBldg(c2);
              ridgeLots[ri].push({ u: u1, v: v1, bw: spec.bw, bd: d1, floors: backHigher ? fLo : fHi, rotRadUV: rotAng, bucket });
              ridgeLots[ri].push({ u: u2, v: v2, bw: spec.bw * 0.88, bd: d2, floors: backHigher ? fHi : fLo, rotRadUV: rotAng, bucket });
              prevFloors = fHi;
              continue;
            }
          }

          let placed = false;
          for (const sc of [1.0, 0.80, 0.64]) {
            const bw = spec.bw * sc, bd = spec.bd * sc;
            if (bw < 8.5 || bd < 7.5) break;
            const offS = streetHW + spec.setback + extraSetback + bd * 0.5;
            const cu = su + nx * offS, cv = sv + ny * offS;
            const cand = canPlaceBox(cu, cv, bw, bd, rotAng, spec.gapPad);
            if (cand) {
              registerBldg(cand);
              ridgeLots[ri].push({ u: cu, v: cv, bw, bd, floors: spec.floors, rotRadUV: rotAng, bucket });
              prevFloors = spec.floors;
              placed = true;
              break;
            }
          }
          if (!placed) prevFloors = -1;
        }
        segAcc += len;
      }
    }
  };

  for (let i = 0; i < streets.length; i++) {
    if (streets[i].kind === "branch") emitLotAlongPolyline(streets[i].pts, streets[i].width * 0.5, false, false);
  }
  for (let i = 0; i < streets.length; i++) {
    if (streets[i].kind === "alley") emitLotAlongPolyline(streets[i].pts, streets[i].width * 0.5, false, false);
  }
  for (let i = 0; i < trunks.length; i++) {
    emitLotAlongPolyline(trunks[i].pts, trunks[i].width * 0.5, trunks[i].closed, true);
  }

  // Deep-block interior / courtyard infill
  const infillStep = 34 * S;
  for (let gu = -R + 80 * S; gu <= R - 80 * S; gu += infillStep) {
    for (let gv = -R + 80 * S; gv <= R - 80 * S; gv += infillStep) {
      const pu = gu + rRange(-11, 11) * S;
      const pv = gv + rRange(-11, 11) * S;
      const z = land.zone(pu, pv);
      if (!isCity(z)) continue;
      if (z === "villas" && rng() < 0.52) continue;
      if (z === "homes" && rng() < 0.34) continue;
      if (z === "dense" && rng() < 0.16) continue;
      if (!isValidPoint(pu, pv, { padKeep: 16, padWell: 64, allowStep: false })) continue;

      const near = findNearestSeg(pu, pv, 140, -1, 0);
      const rotAng = near
        ? Math.atan2(near.seg.ty, near.seg.tx) + (rng() < 0.25 ? Math.PI * 0.5 : 0)
        : Math.atan2(pv, pu) + rRange(-0.5, 0.5);
      const spec = zoneSpec(z, -1);
      const bw = spec.bw * rRange(0.75, 0.95);
      const bd = spec.bd * rRange(0.75, 0.95);
      const cand = canPlaceBox(pu, pv, bw, bd, rotAng, spec.gapPad + 1.0);
      if (cand) {
        registerBldg(cand);
        const ri = land.ridgeIndex(pu, pv);
        infillLots[ri].push({
          u: pu, v: pv, bw, bd,
          floors: spec.floors,
          rotRadUV: rotAng,
          bucket: z === "civic" ? 3 : -1,
        });
      }
    }
  }

  const lots = [];
  const interleave = (buckets) => {
    let maxLen = 0;
    for (let r = 0; r < 3; r++) if (buckets[r].length > maxLen) maxLen = buckets[r].length;
    for (let k = 0; k < maxLen; k++) {
      for (let r = 0; r < 3; r++) {
        if (k < buckets[r].length) lots.push(buckets[r][k]);
      }
    }
  };
  interleave(ridgeLots);
  interleave(infillLots);

  // STAGE H: street lamps & street trees (returned; not hooked up yet)
  const lamps = [];
  const trees = [];
  const lampHash = makeHash();
  const nearLamp = (u, v, minD) => {
    let hit = false;
    const lim2 = minD * minD;
    lampHash.query(u, v, minD, (lp) => {
      const du = lp.u - u, dv = lp.v - v;
      if (du * du + dv * dv < lim2) { hit = true; return true; }
    });
    return hit;
  };

  for (let i = 0; i < streets.length; i++) {
    const s = streets[i];
    if (s.kind !== "branch") continue;
    const hw = s.width * 0.5;
    let lampAcc = rRange(10, 25);
    let treeAcc = rRange(15, 35);
    let lampSide = 1;
    let treeSide = -1;

    for (let k = 1; k < s.pts.length; k++) {
      const a = s.pts[k - 1], b = s.pts[k];
      const dx = b.u - a.u, dy = b.v - a.v;
      const len = Math.hypot(dx, dy);
      if (len < 0.5) continue;
      const nx = -dy / len, ny = dx / len;

      lampAcc += len;
      if (lampAcc >= 35) {
        lampAcc -= 35;
        const lu = b.u + nx * lampSide * (hw + 0.9);
        const lv = b.v + ny * lampSide * (hw + 0.9);
        lampSide = -lampSide;
        if (!nearLamp(lu, lv, 24) && !nearSquare(lu, lv, 0.5)) {
          const lp = { u: lu, v: lv, y: H(lu, lv) };
          lamps.push(lp);
          lampHash.insertBox(lp, lu - 1, lv - 1, lu + 1, lv + 1);
        }
      }

      treeAcc += len;
      if (treeAcc >= 38 && trees.length < 760) {
        treeAcc -= rRange(34, 48);
        const tu = b.u + nx * treeSide * (hw + 1.5);
        const tv = b.v + ny * treeSide * (hw + 1.5);
        treeSide = -treeSide;
        if (isCity(land.zone(tu, tv)) && !nearAnyStreet(tu, tv, 0.2) && !nearSquare(tu, tv, 0.5)) {
          trees.push({ u: tu, v: tv, y: H(tu, tv), scale: rRange(0.75, 1.1) });
        }
      }
    }
  }

  for (let i = 0; i < squares.length; i++) {
    const sq = squares[i];
    const nPts = sq.pts.length;
    for (let k = 0; k < nPts; k += 2) {
      const p = sq.pts[k];
      const lu = sq.u + (p.u - sq.u) * 0.86;
      const lv = sq.v + (p.v - sq.v) * 0.86;
      if (!nearLamp(lu, lv, 18)) {
        const lp = { u: lu, v: lv, y: H(lu, lv) };
        lamps.push(lp);
        lampHash.insertBox(lp, lu - 1, lv - 1, lu + 1, lv + 1);
      }
    }
    const nTrees = rInt(2, 4);
    for (let t = 0; t < nTrees && trees.length < 900; t++) {
      const a = (t / nTrees) * Math.PI * 2 + rRange(-0.4, 0.4);
      const rr = sq.r * rRange(0.28, 0.58);
      const tu = sq.u + Math.cos(a) * rr, tv = sq.v + Math.sin(a) * rr;
      trees.push({ u: tu, v: tv, y: H(tu, tv), scale: rRange(0.9, 1.35) });
    }
  }

  let nBranch = 0, nAlley = 0, nStair = 0, nView = 0;
  for (let i = 0; i < streets.length; i++) {
    if (streets[i].kind === "branch") nBranch++;
    else if (streets[i].kind === "alley") nAlley++;
    else nStair++;
    if (streets[i].isView) nView++;
  }

  return {
    streets,
    squares,
    lots,
    lamps,
    trees,
    nearStreet,
    nearSquare,
    stats: {
      branches: nBranch,
      alleys: nAlley,
      stairs: nStair,
      viewStreets: nView,
      squares: squares.length,
      candidateLots: lots.length,
      lamps: lamps.length,
      trees: trees.length,
      maxCarGradePct: +(maxCarGrade * 100).toFixed(2),
    },
  };
}
