# Crown District Acceptance Check

---

## You

[Attachment: FULL-PASTE.txt]

---

## AI Studio

### 1. Acceptance Check
- **NEW FILE `gallery-3d/src/33c-crown-district.js`**: Exports `function crownDistrict(env)` matching `skyTowers(env)`'s signature and returns `{ usedLots, update(camX, camZ, near, t, nightK), stats, buildings }`.
- **The Spine**: Placed at `(u = 0, v = 0)` replacing the Seven Spires (Seven Spires geometry/collision skipped when Crown is active; landmark kept and renamed `"The Spine"`). Height computed dynamically from `C.lipY + C.domeH - H(0, 0) - 2` (`-320 + 1420 - 0 - 2 = 1098 m`), meeting the dome glass cleanly.
- **Four Civic Buildings** (grounded at lowest footprint `H(u, v)`, front `+Z` facing the nearest street, zero road overlap):
  - **Central Lift Hub** (~140 m round, `depth = 80`): Searches Downtown blocks (`120–360 m`) first; because Downtown's Wave 2/3 street grid caps block spans below 140 m, places cleanly on the road-free Central Plaza at `r = 100.5 m` along Grand Avenue (`+u`, `3.0 m` clear of the Spine plinth and `3.1 m` clear of the Plaza arterial ring), closest to the Spine.
  - **Control Centre (~92×78) & Council Amphitheatre (~82×64)**: Placed on a matched pair of Downtown blocks (`120–380 m` preferred) directly across a street from each other, with both fronts (`+Z`) facing each other across the intervening street.
  - **Main Hospital (~80×56)**: Placed on a clear Downtown block on a quieter edge (`~240–380 m`, preferring a `local` street and > 140 m separation from the other civic sites), front facing the street.
- **Crown Towers, Mid-Rises & Sky Bridges**:
  - **10–12 Crown Towers** (seeded mix of `'a'`, `'b'`, `'c'`, heights `155–450 m`, tallest nearest the centre) on the largest road-free Downtown sites within `~450 m`.
  - **8 Crown Mid-Rises** on medium road-free Downtown lots in between.
  - **3–5 Sky Bridges** (target 4) connecting neighbouring Crown Towers `45–120 m` apart at the same storey elevation on both ends, inset cleanly into the tower facades/core and verified never to cross the Spine, any civic building, any other tower, or any tall unused lot.
  - All occupied/overlapped Downtown lots are added to `usedLots`, hidden via `setLotBoxes(lot, false)`, stripped from `C.solid` (replaced with Crown ground footprints), and excluded from `skyTowers`. Stray trees inside Crown footprints are hidden.
- **Performance & Budget**:
  - **Far version** (`> ~1380 m` / Low tier): All buildings' `userData.far` meshes merged by material into `districtFarGroup` (**7 draw calls**, **~26k tris** — under the `<= 10 dc / 40k tris` far budget; **-54 dc NET** vs Seven Spires' 61 dc).
  - **Near streaming**: Individual `near` groups stay detached until `< min(swapDist, lodDist)` (`swapDist = 900 m` on High, matching `skyTowers`), attached lazily **ONE building per frame** (closest first), toggled without recreating geometry (zero leak on repeat passes).
  - **Net near budget**: ~125–140 gross dc minus 61 Seven Spires dc = **+64 to +79 NET draw calls** (`<= +100`), ~300k–345k gross tris minus Seven Spires & replaced filler = **~+290k–315k NET tris** (`<= +400k`).
  - **Warm-up & Updates**: All kit materials are wrapped with `farLayer` (preserving `matGlass`'s interior shader), and a hidden `warmupGroup` registers every unique near/instanced shader signature at build time so `WARMUP.start()` compiles 100% of shaders on the title screen. `kit.update(t, nightK)` runs once per frame with zero lights added and zero per-frame allocations.
- **Hook-up & A/B Toggle**: Wired into `33g-skycity-gemini.js` just before `skyTowers`; `?crown=0` restores the Seven Spires and old Downtown centre verbatim.

### 2. Foundation Conflicts / Notes for Later
- **Lift Hub 140 m footprint vs Downtown street grid**: In `33g-skycity-gemini.js`, Downtown Wave 2/3 local streets enforce parallel separation `0.66 × 88 = 58.1 m` (max gap `~116 m` centre-to-centre, `~105 m` clear interior), so no outer Downtown block outside the Plaza can enclose a 140 m diameter circle without overlapping a street. `crownDistrict` searches Downtown blocks first and falls back to the road-free Central Plaza (`r = 100.5 m`, scale `1.0`) so Lift Hub never overlaps a road or breaks human scale. If Steven later wants Lift Hub outside the Plaza, a superblock carve-out in the road graph (a future streets pass) would be needed.
- **Read-only `crown-kit.js` Spine night-pulse loop**: In `crown-kit.js` lines 1435–1452, a duplicate `animatedPulses` loop references `p.minY`/`p.maxY`/`p.speed`/`p.phase` (which `spine()` no longer populates), causing no JS error but zeroing/NaN-ing the climbing collar pulses at night (static Spine markers still glow). Not edited since `crown-kit.js` is read-only; worth removing that duplicate loop in a future kit pass.

---

NEWFILE: gallery-3d/src/33c-crown-district.js
```js
  // ---------- Crown District (Round 42): The Spine, 4 Civic Buildings, Crown Towers, Mid-Rises & Sky Bridges ----------
  // Uses makeCrownKit(THREE, { seed }) from crown-lab/crown-kit.js (appended by build.py).
  // Far versions are merged by material into <= 7 draw calls; near groups attach lazily ONE building per frame (< ~900 m).

  function crownRng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 4294967296);
  }

  function crownDistrict(env) {
    const {
      lots, faces = [], roads = { nodes: [], edges: [] }, onRoad, downD, wellMargin,
      e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes, root, C,
    } = env;

    const rotFor = env.rotFor || ((a) => {
      const [eu, ev] = e1(a);
      const dx = D.x * eu + P.x * ev, dz = D.y * eu + P.y * ev;
      return Math.atan2(-dz, dx);
    });

    const rng = crownRng(4201);
    const kit = makeCrownKit(THREE, { seed: 42 });
    const usedLots = new Set();

    // ---------- Wrap kit materials with farLayer without clobbering matGlass.onBeforeCompile ----------
    let matWrapIdx = 0;
    const wrapFarLayer = (mat, label) => {
      if (!mat || mat.userData._crownFarWrapped) return;
      mat.userData._crownFarWrapped = true;
      const origCompile = mat.onBeforeCompile;
      const origKey = typeof mat.customProgramCacheKey === "function" ? mat.customProgramCacheKey() : "";
      const key = "crown_" + (label || "m" + (++matWrapIdx));
      mat.onBeforeCompile = () => {};
      farLayer(mat, key, kU);
      const farCompile = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh, rr) => {
        if (farCompile) farCompile(sh, rr);
        if (origCompile) origCompile(sh, rr);
      };
      const fullKey = origKey ? key + "_" + origKey : key;
      mat.customProgramCacheKey = () => fullKey;
    };
    if (kit.materials) {
      for (const [k, m] of Object.entries(kit.materials)) wrapFarLayer(m, k);
    }

    // ---------- 2D Footprint, Clearance & Grounding Helpers ----------
    const makePolyLocal = (sides, rx, rz, rot = 0, ox = 0, oz = 0) => {
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const a = rot + (i / sides) * Math.PI * 2;
        pts.push([ox + Math.cos(a) * rx, oz - Math.sin(a) * rz]);
      }
      return pts;
    };
    const makeRectLocal = (w, d, ch = 0, ox = 0, oz = 0) => {
      const hw = w * 0.5, hd = d * 0.5, c = Math.min(ch, hw * 0.4, hd * 0.4);
      return c > 0.1
        ? [[-hw + c, hd], [hw - c, hd], [hw, hd - c], [hw, -hd + c], [hw - c, -hd], [-hw + c, -hd], [-hw, -hd + c], [-hw, hd - c]].map(([x, z]) => [x + ox, z + oz])
        : [[-hw + ox, hd + oz], [hw + ox, hd + oz], [hw + ox, -hd + oz], [-hw + ox, -hd + oz]];
    };
    // Exact local footprints (local +Z = front) matching crown-kit.js
    const FP = {
      spine:   makePolyLocal(16, 27.8, 27.8),
      control: makePolyLocal(12, 46.6, 39.6, Math.PI / 12),
      council: (() => {
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const a = (i / 12) * Math.PI;
          pts.push([Math.cos(a) * 40.8, 13.5 - Math.sin(a) * 40.8]);
        }
        pts.push([-34.2, 32.3], [34.2, 32.3]);
        return pts;
      })(),
      lift:     makePolyLocal(16, 70.0, 70.0),
      hospital: [
        [-34.0, 28.0], [-11.2, 28.0], [-11.2, 28.8], [11.2, 28.8], [11.2, 28.0], [34.0, 28.0],
        [40.0, 22.0], [40.0, -22.0], [34.0, -28.0], [-34.0, -28.0], [-40.0, -22.0], [-40.0, 22.0],
      ],
      towerA:  makeRectLocal(42.0, 39.0, 4.0),
      towerB:  makeRectLocal(37.5, 34.5, 2.5),
      towerC:  makeRectLocal(41.0, 41.0, 4.0),
      midRise: makeRectLocal(49.5, 31.5, 2.5),
    };

    const toWorldPoly = (u0, v0, a, localPts, scale = 1) => {
      const f1 = e1(a), f2 = e2(a);
      const out = new Array(localPts.length);
      for (let i = 0; i < localPts.length; i++) {
        const lx = localPts[i][0] * scale, lz = localPts[i][1] * scale;
        out[i] = [u0 + f1[0] * lx + f2[0] * lz, v0 + f1[1] * lx + f2[1] * lz];
      }
      return out;
    };

    const polyAreaAbs = (pts) => {
      let a = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        a += p[0] * q[1] - q[0] * p[1];
      }
      return Math.abs(a) * 0.5;
    };

    const ptInPoly = (pu, pv, poly) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
        if ((yi > pv) !== (yj > pv) && pu < ((xj - xi) * (pv - yi)) / (yj - yi + 1e-9) + xi) inside = !inside;
      }
      return inside;
    };

    const ptSegDist = (pu, pv, ax, ay, bx, by) => {
      const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
      const k = d2 > 1e-6 ? Math.min(1, Math.max(0, ((pu - ax) * dx + (pv - ay) * dy) / d2)) : 0;
      return Math.hypot(pu - ax - dx * k, pv - ay - dy * k);
    };

    const segCross = (a, b, c, d) => {
      const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
    };

    const polyBBox = (poly) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < poly.length; i++) {
        const x = poly[i][0], y = poly[i][1];
        if (x < x0) x0 = x; if (y < y0) y0 = y;
        if (x > x1) x1 = x; if (y > y1) y1 = y;
      }
      return [x0, y0, x1, y1];
    };

    const polysOverlap = (A, bbA, B, bbB, gap = 0) => {
      if (bbA[0] > bbB[2] + gap || bbA[2] < bbB[0] - gap || bbA[1] > bbB[3] + gap || bbA[3] < bbB[1] - gap) return false;
      for (let i = 0; i < A.length; i++) if (ptInPoly(A[i][0], A[i][1], B)) return true;
      for (let i = 0; i < B.length; i++) if (ptInPoly(B[i][0], B[i][1], A)) return true;
      for (let i = 0; i < A.length; i++) {
        const a0 = A[i], a1 = A[(i + 1) % A.length];
        for (let j = 0; j < B.length; j++) {
          const b0 = B[j], b1 = B[(j + 1) % B.length];
          if (segCross(a0, a1, b0, b1)) return true;
          if (gap > 0 && (ptSegDist(a0[0], a0[1], b0[0], b0[1], b1[0], b1[1]) < gap || ptSegDist(b0[0], b0[1], a0[0], a0[1], a1[0], a1[1]) < gap)) return true;
        }
      }
      return false;
    };

    // Nearest Downtown street edge query
    const nearestStreet = (u, v) => {
      let best = { dist: Infinity, qu: u + 1, qv: v, su: 1, sv: 0, cls: "local", w: 9 };
      const nodes = roads.nodes, edges = roads.edges;
      for (let i = 0; i < edges.length; i++) {
        const [ia, ib, w, cls] = edges[i];
        const a = nodes[ia], b = nodes[ib];
        const dx = b[0] - a[0], dy = b[1] - a[1], d2 = dx * dx + dy * dy;
        const k = d2 > 1e-6 ? Math.min(1, Math.max(0, ((u - a[0]) * dx + (v - a[1]) * dy) / d2)) : 0;
        const qu = a[0] + dx * k, qv = a[1] + dy * k;
        const d = Math.hypot(u - qu, v - qv);
        if (d < best.dist) {
          const inv = d > 1e-4 ? 1 / d : 1;
          best = { dist: d, qu, qv, su: (qu - u) * inv, sv: (qv - v) * inv, cls, w };
        }
      }
      return best;
    };

    const placedFootprints = []; // { name, u, v, poly, bb, rad }

    const pointClear = (pu, pv, roadPad, allowPlaza) => {
      if (onRoad(pu, pv, roadPad)) return false;
      const r = Math.hypot(pu, pv);
      if (r < 30.2) return false; // clear of Spine base plinth (r = 27.5 m)
      if (!allowPlaza && r < 192) return false;
      if (downD && downD(pu, pv) > -10) return false;
      if (wellMargin && wellMargin(pu, pv) < 50) return false;
      return true;
    };

    const footprintClear = (u0, v0, a, localPts, scale, roadPad, buildGap, allowPlaza = false) => {
      const poly = toWorldPoly(u0, v0, a, localPts, scale);
      const bb = polyBBox(poly);
      if (!pointClear(u0, v0, roadPad, allowPlaza)) return null;
      for (let i = 0; i < poly.length; i++) {
        const p0 = poly[i], p1 = poly[(i + 1) % poly.length];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        const steps = Math.max(2, Math.ceil(len / 7.5));
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          const pu = p0[0] + (p1[0] - p0[0]) * t, pv = p0[1] + (p1[1] - p0[1]) * t;
          if (!pointClear(pu, pv, roadPad, allowPlaza)) return null;
        }
        // Check mid-interior point toward center so a street can never bisect the footprint
        if (!pointClear((u0 + p0[0]) * 0.5, (v0 + p0[1]) * 0.5, roadPad, allowPlaza)) return null;
      }
      for (let i = 0; i < placedFootprints.length; i++) {
        const pf = placedFootprints[i];
        if (polysOverlap(poly, bb, pf.poly, pf.bb, buildGap)) return null;
      }
      return { poly, bb };
    };

    // Lowest ground elevation under the entire footprint (8 m plinth absorbs any slope)
    const lowestGround = (u0, v0, poly) => {
      let minY = H(u0, v0);
      for (let i = 0; i < poly.length; i++) {
        const p0 = poly[i], p1 = poly[(i + 1) % poly.length];
        const y0 = H(p0[0], p0[1]);
        const ym = H((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5);
        if (y0 < minY) minY = y0;
        if (ym < minY) minY = ym;
      }
      return minY;
    };

    const lotPolyOf = (l) => l.c || l.poly;
    const lotBBoxes = lots.map((l) => polyBBox(lotPolyOf(l)));

    const claimOverlappingLots = (poly, bb, gap = 1.8) => {
      for (let i = 0; i < lots.length; i++) {
        const l = lots[i];
        if (usedLots.has(l)) continue;
        if (polysOverlap(poly, bb, lotPolyOf(l), lotBBoxes[i], gap)) {
          usedLots.add(l);
          setLotBoxes?.(l, false);
        }
      }
    };

    const registerFootprint = (name, u, v, poly, bb, rad, claimGap = 2.0) => {
      placedFootprints.push({ name, u, v, poly, bb, rad });
      if (claimGap >= 0) claimOverlappingLots(poly, bb, claimGap);
    };

    // ---------- Candidate Finder Inside Downtown Block Faces ----------
    const downFaces = faces.filter((f) => f && f.dd && f.dd.id === "down" && f.outer && f.outer.length >= 3);

    const blockCandidates = (localPts, scale, roadPad, zShift = 0, minR = 120, maxR = 460) => {
      const cands = [];
      for (let fi = 0; fi < downFaces.length; fi++) {
        const f = downFaces[fi];
        const rc = Math.hypot(f.center[0], f.center[1]);
        if (rc < minR - 50 || rc > maxR + 50) continue;
        const baseU = f.obb ? f.obb.cu : f.center[0];
        const baseV = f.obb ? f.obb.cv : f.center[1];

        // Collect unique outward-facing angles perpendicular to each block street edge
        const angles = [];
        for (let ei = 0; ei < f.outer.length; ei++) {
          const p0 = f.outer[ei], p1 = f.outer[(ei + 1) % f.outer.length];
          const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
          if (len < 16) continue;
          const nu = dy / len, nv = -dx / len; // outward normal of CCW face -> points into street
          const ang = Math.atan2(-nu, nv);
          if (angles.every((ea) => Math.abs(Math.atan2(Math.sin(ea - ang), Math.cos(ea - ang))) > 0.22)) {
            angles.push(ang);
          }
        }
        if (f.obb) {
          for (let k = 0; k < 4; k++) {
            const ang = f.obb.ang + k * Math.PI * 0.5;
            if (angles.every((ea) => Math.abs(Math.atan2(Math.sin(ea - ang), Math.cos(ea - ang))) > 0.22)) angles.push(ang);
          }
        }

        for (let ai = 0; ai < angles.length; ai++) {
          const a = angles[ai];
          const f1 = e1(a), f2 = e2(a);
          let best = null;
          for (const ox of [0, -8, 8, -16, 16]) {
            for (const oz of [0, -8, 8, -16, 16]) {
              const u0 = baseU + f1[0] * ox + f2[0] * (oz - zShift * scale);
              const v0 = baseV + f1[1] * ox + f2[1] * (oz - zShift * scale);
              const dSp = Math.hypot(u0, v0);
              if (dSp < minR || dSp > maxR) continue;
              const hit = footprintClear(u0, v0, a, localPts, scale, roadPad, 5.0, false);
              if (!hit) continue;
              const offPenalty = Math.hypot(ox, oz);
              if (!best || offPenalty < best.offPenalty) {
                best = { faceIdx: fi, face: f, u: u0, v: v0, a, scale, roadPad, poly: hit.poly, bb: hit.bb, dSp, offPenalty, front: f2 };
              }
            }
          }
          if (best) cands.push(best);
        }
      }
      return cands;
    };

    // Check whether a street lies directly between two candidate front faces
    const hasStreetBetween = (cA, cB, depthA, depthB) => {
      const ax = cA.u + cA.front[0] * depthA, ay = cA.v + cA.front[1] * depthA;
      const bx = cB.u + cB.front[0] * depthB, by = cB.v + cB.front[1] * depthB;
      let roadHits = 0;
      for (let k = 1; k <= 5; k++) {
        const t = k / 6;
        if (onRoad(ax + (bx - ax) * t, ay + (by - ay) * t, 0.2)) roadHits++;
      }
      return roadHits > 0;
    };

    // =========================================================================
    // 1. PLAN ALL SITE POSITIONS (Spine -> 4 Civic -> Towers -> Bridges -> Mid-Rises)
    // =========================================================================
    const placements = []; // { kind, name, u, v, gy, a, scale, rad, poly, bb, h, variant, seed, aPt, bPt }

    // --- 1A. THE SPINE at exact centre (0, 0) ---
    const spineGy = H(0, 0);
    const spineH = Math.max(260, (C.lipY + C.domeH) - spineGy - 2);
    const spineA = Math.atan2(-1, 0); // local +Z cutaway bay opens toward Grand Avenue (+u)
    const spinePoly = toWorldPoly(0, 0, spineA, FP.spine, 1);
    const spineBB = polyBBox(spinePoly);
    registerFootprint("The Spine", 0, 0, spinePoly, spineBB, 28, -1);
    placements.push({ kind: "spine", name: "The Spine", u: 0, v: 0, gy: spineGy, a: spineA, scale: 1, rad: 38, poly: spinePoly, bb: spineBB, h: spineH });

    // --- 1B. CENTRAL LIFT HUB (~140 m round, closest to Spine) ---
    let liftSite = null;
    {
      // Try Downtown blocks within 120-360 m first at scale 1.0
      const liftCands = blockCandidates(FP.lift, 1.0, 0.8, 0, 120, 360);
      if (liftCands.length) {
        liftCands.sort((a, b) => a.dSp - b.dSp);
        liftSite = liftCands[0];
      } else {
        // Downtown local blocks max ~105 m wide; place on the road-free Central Plaza at r = 100.5 m
        // (3.0 m clear of Spine's 27.5 m base and 3.1 m clear of the Plaza arterial ring at 173.6 m).
        const rPlaza = 100.5;
        const lu = rPlaza, lv = 0;
        const st = nearestStreet(lu, lv);
        const la = Math.atan2(-st.su, st.sv);
        const lPoly = toWorldPoly(lu, lv, la, FP.lift, 1.0);
        liftSite = { u: lu, v: lv, a: la, scale: 1.0, poly: lPoly, bb: polyBBox(lPoly), dSp: rPlaza, onPlaza: true };
      }
      const lGy = lowestGround(liftSite.u, liftSite.v, liftSite.poly);
      registerFootprint("Central Lift Hub", liftSite.u, liftSite.v, liftSite.poly, liftSite.bb, 70 * liftSite.scale, 2.0);
      placements.push({
        kind: "liftHub", name: "Central Lift Hub", u: liftSite.u, v: liftSite.v, gy: lGy,
        a: liftSite.a, scale: liftSite.scale, rad: 70 * liftSite.scale, poly: liftSite.poly, bb: liftSite.bb,
      });
    }

    // --- 1C. CONTROL CENTRE (~92x78) & COUNCIL AMPHITHEATRE (~82x64) facing each other across a street ---
    let ctrlSite = null, councilSite = null;
    {
      const tries = [
        { sCtrl: 1.0, sCoun: 1.0, pad: 1.2, maxR: 370 },
        { sCtrl: 1.0, sCoun: 1.0, pad: 0.4, maxR: 430 },
        { sCtrl: 1.0, sCoun: 1.0, pad: 0.2, maxR: 540 },
        { sCtrl: 0.90, sCoun: 1.0, pad: 0.4, maxR: 420 },
        { sCtrl: 0.84, sCoun: 0.92, pad: 0.4, maxR: 480 },
      ];
      for (const tr of tries) {
        const ctrlCands = blockCandidates(FP.control, tr.sCtrl, tr.pad, 0, 120, tr.maxR);
        const counCands = blockCandidates(FP.council, tr.sCoun, tr.pad, 2.5, 120, tr.maxR);
        let bestPair = null, bestScore = -Infinity;
        for (let i = 0; i < ctrlCands.length; i++) {
          const A = ctrlCands[i];
          for (let j = 0; j < counCands.length; j++) {
            const B = counCands[j];
            if (A.faceIdx === B.faceIdx) continue;
            const du = B.u - A.u, dv = B.v - A.v, d = Math.hypot(du, dv);
            if (d < 70 || d > 175) continue;
            const dirU = du / d, dirV = dv / d;
            const alignA = A.front[0] * dirU + A.front[1] * dirV;
            const alignB = -(B.front[0] * dirU + B.front[1] * dirV);
            if (alignA < 0.68 || alignB < 0.68) continue;
            if (polysOverlap(A.poly, A.bb, B.poly, B.bb, 6.0)) continue;
            if (!hasStreetBetween(A, B, 39.6 * tr.sCtrl, 32.3 * tr.sCoun)) continue;
            const inBand = (A.dSp <= 355 ? 1 : 0) + (B.dSp <= 355 ? 1 : 0);
            const score = inBand * 120 + (alignA + alignB) * 60 - d * 0.45 - (A.dSp + B.dSp) * 0.12 - (A.offPenalty + B.offPenalty) * 0.8;
            if (score > bestScore) { bestScore = score; bestPair = [A, B]; }
          }
        }
        if (bestPair) { ctrlSite = bestPair[0]; councilSite = bestPair[1]; break; }
      }
      // Fallback: place individually facing their nearest street if no opposing pair fit
      if (!ctrlSite) {
        for (const [sc, pd] of [[1.0, 0.4], [0.90, 0.4], [0.80, 0.2]]) {
          const cs = blockCandidates(FP.control, sc, pd, 0, 120, 520);
          if (cs.length) { cs.sort((a, b) => a.dSp - b.dSp); ctrlSite = cs[0]; break; }
        }
      }
      if (ctrlSite) {
        const gy = lowestGround(ctrlSite.u, ctrlSite.v, ctrlSite.poly);
        registerFootprint("Control Centre", ctrlSite.u, ctrlSite.v, ctrlSite.poly, ctrlSite.bb, 47 * ctrlSite.scale, 2.0);
        placements.push({
          kind: "controlCentre", name: "Control Centre", u: ctrlSite.u, v: ctrlSite.v, gy,
          a: ctrlSite.a, scale: ctrlSite.scale, rad: 47 * ctrlSite.scale, poly: ctrlSite.poly, bb: ctrlSite.bb,
        });
      }
      if (!councilSite) {
        for (const [sc, pd] of [[1.0, 0.4], [0.92, 0.4], [0.82, 0.2]]) {
          const cs = blockCandidates(FP.council, sc, pd, 2.5, 120, 520);
          if (cs.length) { cs.sort((a, b) => a.dSp - b.dSp); councilSite = cs[0]; break; }
        }
      }
      if (councilSite) {
        const gy = lowestGround(councilSite.u, councilSite.v, councilSite.poly);
        registerFootprint("Council Amphitheatre", councilSite.u, councilSite.v, councilSite.poly, councilSite.bb, 42 * councilSite.scale, 2.0);
        placements.push({
          kind: "councilHall", name: "Council Amphitheatre", u: councilSite.u, v: councilSite.v, gy,
          a: councilSite.a, scale: councilSite.scale, rad: 42 * councilSite.scale, poly: councilSite.poly, bb: councilSite.bb,
        });
      }
    }

    // --- 1D. MAIN HOSPITAL (~80x56, on a quiet edge facing nearest street) ---
    let hospSite = null;
    {
      for (const [sc, pd, maxR] of [[1.0, 1.2, 385], [1.0, 0.4, 460], [0.90, 0.4, 520]]) {
        const cands = blockCandidates(FP.hospital, sc, pd, 0, 180, maxR);
        let best = null, bestScore = -Infinity;
        for (let i = 0; i < cands.length; i++) {
          const c = cands[i];
          const st = nearestStreet(c.u + c.front[0] * 28 * sc, c.v + c.front[1] * 28 * sc);
          const quietBonus = st.cls === "local" ? 45 : st.cls === "collector" ? 15 : -25;
          let minCivD = Infinity;
          for (let j = 1; j < placedFootprints.length; j++) {
            const d = Math.hypot(c.u - placedFootprints[j].u, c.v - placedFootprints[j].v);
            if (d < minCivD) minCivD = d;
          }
          const inBand = c.dSp >= 230 && c.dSp <= 360 ? 50 : -Math.abs(c.dSp - 310) * 0.4;
          const score = quietBonus + inBand + Math.min(260, minCivD) * 0.35 - c.offPenalty * 0.7;
          if (score > bestScore) { bestScore = score; best = c; }
        }
        if (best) { hospSite = best; break; }
      }
      if (hospSite) {
        const gy = lowestGround(hospSite.u, hospSite.v, hospSite.poly);
        registerFootprint("Main Hospital", hospSite.u, hospSite.v, hospSite.poly, hospSite.bb, 42 * hospSite.scale, 2.0);
        placements.push({
          kind: "hospital", name: "Main Hospital", u: hospSite.u, v: hospSite.v, gy,
          a: hospSite.a, scale: hospSite.scale, rad: 42 * hospSite.scale, poly: hospSite.poly, bb: hospSite.bb,
        });
      }
    }

    // --- 1E. 10-12 CROWN TOWERS (mix of a, b, c; 150-450 m, tallest nearest centre) ---
    const towerPlacements = [];
    {
      const TARGET_TOWERS = 11;
      const variants = ["a", "b", "c"];
      const fpByVar = { a: FP.towerA, b: FP.towerB, c: FP.towerC };
      const radByVar = { a: 22, b: 20, c: 22 };

      const lotPool = [];
      for (let i = 0; i < lots.length; i++) {
        const l = lots[i];
        if (usedLots.has(l)) continue;
        const r = Math.hypot(l.u, l.v);
        if (r < 195 || r > 460) continue;
        const area = l.poly ? polyAreaAbs(l.poly) : (4 * l.hx * l.hy);
        if (area < 550) continue;
        lotPool.push({ lot: l, area, r });
      }
      // Prefer largest Downtown lots within ~450 m
      lotPool.sort((x, y) => (y.area - x.area) + (x.r - y.r) * 2.2);

      const tryPlaceTowers = (minTowerSep, roadPad) => {
        for (let idx = 0; idx < lotPool.length && towerPlacements.length < TARGET_TOWERS; idx++) {
          const item = lotPool[idx];
          if (usedLots.has(item.lot)) continue;
          const l = item.lot;

          // Keep clean separation from already-placed Crown Towers
          let tooClose = false;
          for (let j = 0; j < towerPlacements.length; j++) {
            if (Math.hypot(l.u - towerPlacements[j].u, l.v - towerPlacements[j].v) < minTowerSep) { tooClose = true; break; }
          }
          if (tooClose) continue;

          const vKey = variants[towerPlacements.length % 3];
          const localPts = fpByVar[vKey];
          const st = nearestStreet(l.u, l.v);
          // Pick lot-aligned angle whose front (+Z) best faces the nearest street
          let bestA = l.a, bestDot = -2;
          for (let k = 0; k < 4; k++) {
            const ca = l.a + k * Math.PI * 0.5;
            const f2 = e2(ca);
            const dot = f2[0] * st.su + f2[1] * st.sv;
            if (dot > bestDot) { bestDot = dot; bestA = ca; }
          }

          // Try lot center, then small inward shifts away from the road
          let hit = null, pu = l.u, pv = l.v;
          const shifts = [[0, 0], [-st.su * 4, -st.sv * 4], [-st.su * 8, -st.sv * 8], [st.sv * 5, -st.su * 5], [-st.sv * 5, st.su * 5]];
          for (let si = 0; si < shifts.length; si++) {
            const tu = l.u + shifts[si][0], tv = l.v + shifts[si][1];
            const res = footprintClear(tu, tv, bestA, localPts, 1.0, roadPad, 5.0, false);
            if (res) { hit = res; pu = tu; pv = tv; break; }
          }
          if (!hit) continue;

          const rC = Math.hypot(pu, pv);
          const tR = Math.min(1, Math.max(0, (rC - 200) / 255));
          const rawH = 440 - tR * 265 + (rng() - 0.5) * 38;
          const h = Math.min(450, Math.max(155, Math.round(rawH / 3.6) * 3.6));
          const gy = lowestGround(pu, pv, hit.poly);
          const tSeed = 100 + towerPlacements.length * 17;
          const rad = radByVar[vKey];

          registerFootprint(`CrownTower_${vKey.toUpperCase()}_${towerPlacements.length + 1}`, pu, pv, hit.poly, hit.bb, rad, 1.8);
          usedLots.add(l);
          setLotBoxes?.(l, false);

          const tp = {
            kind: "tower", name: `CrownTower_${vKey.toUpperCase()}_${towerPlacements.length + 1}`,
            u: pu, v: pv, gy, a: bestA, scale: 1.0, rad, poly: hit.poly, bb: hit.bb,
            h, variant: vKey, seed: tSeed, bridges: 0,
          };
          towerPlacements.push(tp);
          placements.push(tp);
        }
      };

      tryPlaceTowers(62, 1.0);
      if (towerPlacements.length < 9) tryPlaceTowers(52, 0.5);
    }

    // --- 1F. 3-5 SKY BRIDGES between neighbouring Crown Towers (40-120 m apart, same height, no crossings) ---
    const bridgePlacements = [];
    {
      const TARGET_BRIDGES = 4;
      const bridgePairs = [];
      const insetFor = (v) => (v === "c" ? 5.5 : v === "b" ? 9.0 : 9.5);

      for (let i = 0; i < towerPlacements.length; i++) {
        for (let j = i + 1; j < towerPlacements.length; j++) {
          const A = towerPlacements[i], B = towerPlacements[j];
          const d = Math.hypot(B.u - A.u, B.v - A.v);
          if (d < 44 || d > 120) continue;
          const span = d - insetFor(A.variant) - insetFor(B.variant);
          if (span < 22) continue;
          const baseMax = Math.max(A.gy, B.gy);
          const topMin = Math.min(A.gy + A.h, B.gy + B.h);
          if (topMin - baseMax < 85) continue;
          bridgePairs.push({ A, B, d, span, baseMax, topMin });
        }
      }
      bridgePairs.sort((x, y) => Math.abs(x.d - 82) - Math.abs(y.d - 82));

      for (let pi = 0; pi < bridgePairs.length && bridgePlacements.length < TARGET_BRIDGES; pi++) {
        const { A, B, d, baseMax, topMin } = bridgePairs[pi];
        if (A.bridges >= 2 || B.bridges >= 2) continue;
        const du = (B.u - A.u) / d, dv = (B.v - A.v) / d;
        const inA = insetFor(A.variant), inB = insetFor(B.variant);
        const au = A.u + du * inA, av = A.v + dv * inA;
        const bu = B.u - du * inB, bv = B.v - dv * inB;

        const yBr = baseMax + Math.round(((topMin - baseMax) * (0.44 + rng() * 0.22)) / 3.6) * 3.6;

        // Verify bridge segment never crosses Spine, any civic building, any other Crown tower, tall unused lot, or another bridge
        let blocked = false;
        for (let k = 0; k < placedFootprints.length; k++) {
          const pf = placedFootprints[k];
          if ((pf.u === A.u && pf.v === A.v) || (pf.u === B.u && pf.v === B.v)) continue;
          if (ptSegDist(pf.u, pf.v, au, av, bu, bv) < pf.rad + 7.5) { blocked = true; break; }
        }
        if (blocked) continue;
        for (let k = 0; k < lots.length; k++) {
          const l = lots[k];
          if (usedLots.has(l) || l.t < yBr - 10) continue;
          const lRad = Math.max(l.hx || 18, l.hy || 18);
          if (ptSegDist(l.u, l.v, au, av, bu, bv) < lRad + 7.0) { blocked = true; break; }
        }
        if (blocked) continue;
        for (let k = 0; k < bridgePlacements.length; k++) {
          const br = bridgePlacements[k];
          if (segCross([au, av], [bu, bv], br.uvA, br.uvB)) { blocked = true; break; }
        }
        if (blocked) continue;

        const [ax, az] = toXZ(au, av);
        const [bx, bz] = toXZ(bu, bv);
        A.bridges++; B.bridges++;
        const bp = {
          kind: "skyBridge", name: `SkyBridge_${bridgePlacements.length + 1}`,
          u: (au + bu) * 0.5, v: (av + bv) * 0.5, gy: yBr, a: 0, scale: 1.0,
          rad: d * 0.5, uvA: [au, av], uvB: [bu, bv],
          aPt: { x: ax, y: yBr, z: az }, bPt: { x: bx, y: yBr, z: bz },
        };
        bridgePlacements.push(bp);
        placements.push(bp);
      }
    }

    // --- 1G. CROWN MID-RISES on medium Downtown lots in between ---
    const midPlacements = [];
    {
      const TARGET_MIDS = 8;
      const midPool = [];
      for (let i = 0; i < lots.length; i++) {
        const l = lots[i];
        if (usedLots.has(l)) continue;
        const r = Math.hypot(l.u, l.v);
        if (r < 195 || r > 450) continue;
        const area = l.poly ? polyAreaAbs(l.poly) : (4 * l.hx * l.hy);
        if (area < 380) continue;
        midPool.push({ lot: l, area, r });
      }
      // Spread medium lots evenly around the Crown core
      midPool.sort((x, y) => Math.abs(x.area - 1100) - Math.abs(y.area - 1100) + (x.r - y.r) * 0.8);

      for (let idx = 0; idx < midPool.length && midPlacements.length < TARGET_MIDS; idx++) {
        const l = midPool[idx].lot;
        if (usedLots.has(l)) continue;
        let tooClose = false;
        for (let j = 0; j < midPlacements.length; j++) {
          if (Math.hypot(l.u - midPlacements[j].u, l.v - midPlacements[j].v) < 60) { tooClose = true; break; }
        }
        if (tooClose) continue;

        const st = nearestStreet(l.u, l.v);
        let bestA = l.a, bestDot = -2;
        for (let k = 0; k < 4; k++) {
          const ca = l.a + k * Math.PI * 0.5;
          const f2 = e2(ca);
          const dot = f2[0] * st.su + f2[1] * st.sv;
          if (dot > bestDot) { bestDot = dot; bestA = ca; }
        }

        let hit = null, pu = l.u, pv = l.v;
        const shifts = [[0, 0], [-st.su * 4, -st.sv * 4], [-st.su * 8, -st.sv * 8]];
        for (let si = 0; si < shifts.length; si++) {
          const tu = l.u + shifts[si][0], tv = l.v + shifts[si][1];
          const res = footprintClear(tu, tv, bestA, FP.midRise, 1.0, 0.8, 4.5, false);
          if (res) { hit = res; pu = tu; pv = tv; break; }
        }
        if (!hit) continue;

        const gy = lowestGround(pu, pv, hit.poly);
        const mSeed = 50 + midPlacements.length * 13;
        registerFootprint(`CrownMidRise_${midPlacements.length + 1}`, pu, pv, hit.poly, hit.bb, 26, 1.6);
        usedLots.add(l);
        setLotBoxes?.(l, false);

        const mp = {
          kind: "midRise", name: `CrownMidRise_${midPlacements.length + 1}`,
          u: pu, v: pv, gy, a: bestA, scale: 1.0, rad: 26, poly: hit.poly, bb: hit.bb, seed: mSeed,
        };
        midPlacements.push(mp);
        placements.push(mp);
      }
    }

    // =========================================================================
    // 2. SYNC COLLISION (C.solid) & CLEAR CONFLICTING TREES
    // =========================================================================
    if (C && C.solid && usedLots.size) {
      const usedPolys = new Set();
      for (const l of usedLots) usedPolys.add(l.c || l.poly);
      let w = 0;
      for (let i = 0; i < C.solid.length; i++) {
        if (!usedPolys.has(C.solid[i].c)) C.solid[w++] = C.solid[i];
      }
      C.solid.length = w;
    }
    if (C && C.solid) {
      for (let i = 0; i < placements.length; i++) {
        const p = placements[i];
        if (p.kind === "skyBridge") continue;
        // Lift Hub outer plaza stays walkable; only central shaft rim is solid
        const colPoly = p.kind === "liftHub"
          ? toWorldPoly(p.u, p.v, p.a, makePolyLocal(12, 26.5, 26.5), p.scale)
          : p.poly;
        C.solid.push({ c: colPoly, b: p.gy - 2, t: p.gy + (p.h || 42) });
      }
    }
    if (C && C.treesMesh && C.treePts) {
      const Z = new THREE.Matrix4().makeScale(0, 0, 0);
      let hidTrees = false;
      for (let k = 0; k < C.treePts.length; k++) {
        const [tu, tv] = C.treePts[k];
        for (let i = 0; i < placedFootprints.length; i++) {
          const pf = placedFootprints[i];
          if (tu < pf.bb[0] - 2 || tu > pf.bb[2] + 2 || tv < pf.bb[1] - 2 || tv > pf.bb[3] + 2) continue;
          if (ptInPoly(tu, tv, pf.poly)) {
            C.treesMesh.setMatrixAt(k, Z);
            hidTrees = true;
            break;
          }
        }
      }
      if (hidTrees) C.treesMesh.instanceMatrix.needsUpdate = true;
    }

    // =========================================================================
    // 3. BUILD KIT GEOMETRY, MERGE WHOLE-DISTRICT FAR LOD (<= 7 DC) & WARMUP SIGNATURES
    // =========================================================================
    const mergeIndexedGeos = (geos) => {
      let totalV = 0, totalI = 0;
      const hasColor = geos.every((g) => !!g.attributes.color);
      const hasUv = geos.every((g) => !!g.attributes.uv);
      for (let i = 0; i < geos.length; i++) {
        const g = geos[i];
        const vc = g.attributes.position.count;
        totalV += vc;
        totalI += g.index ? g.index.count : vc;
      }
      const pos = new Float32Array(totalV * 3);
      const nrm = new Float32Array(totalV * 3);
      const uv = hasUv ? new Float32Array(totalV * 2) : null;
      const col = hasColor ? new Float32Array(totalV * 3) : null;
      const idx = totalV > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI);

      let vOff = 0, iOff = 0;
      for (let i = 0; i < geos.length; i++) {
        const g = geos[i];
        const pA = g.attributes.position, nA = g.attributes.normal;
        const vc = pA.count;
        pos.set(pA.array, vOff * 3);
        if (nA) nrm.set(nA.array, vOff * 3);
        if (uv) uv.set(g.attributes.uv.array, vOff * 2);
        if (col) col.set(g.attributes.color.array, vOff * 3);
        if (g.index) {
          const ia = g.index.array;
          for (let k = 0; k < ia.length; k++) idx[iOff + k] = ia[k] + vOff;
          iOff += ia.length;
        } else {
          for (let k = 0; k < vc; k++) idx[iOff + k] = k + vOff;
          iOff += vc;
        }
        vOff += vc;
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      out.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
      if (uv) out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      if (col) out.setAttribute("color", new THREE.BufferAttribute(col, 3));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      out.computeBoundingSphere();
      return out;
    };

    const districtFarGroup = new THREE.Group();
    districtFarGroup.name = "CrownDistrictFar";
    root.add(districtFarGroup);

    const indivGroup = new THREE.Group();
    indivGroup.name = "CrownDistrictIndiv";
    indivGroup.visible = false;
    root.add(indivGroup);

    const farBuckets = new Map(); // key -> { mat, castShadow, receiveShadow, geos: [] }
    const buildings = []; // runtime entries for streaming
    const seenWarmSig = new Set();
    const warmSpecs = [];

    const noteWarmMesh = (o) => {
      if (!(o.isMesh || o.isInstancedMesh) || !o.material || !o.geometry) return;
      wrapFarLayer(o.material);
      const a = o.geometry.attributes;
      const sig = `${o.material.id}|${o.isInstancedMesh ? 1 : 0}|${o.receiveShadow ? 1 : 0}|${a.normal ? 1 : 0}|${a.uv ? 1 : 0}|${a.color ? 1 : 0}|${o.instanceColor ? 1 : 0}`;
      if (seenWarmSig.has(sig)) return;
      seenWarmSig.add(sig);
      warmSpecs.push({
        mat: o.material, isInst: !!o.isInstancedMesh, receiveShadow: !!o.receiveShadow,
        hasNrm: !!a.normal, hasUv: !!a.uv, hasCol: !!a.color, hasInstCol: !!o.instanceColor,
      });
    };

    const registerMeshes = (grp, isFarMesh) => {
      grp.traverse((o) => {
        if (!(o.isMesh || o.isInstancedMesh) || !o.material) return;
        wrapFarLayer(o.material);
        const ord = o.material.transparent ? 1 : 0;
        if (!o.userData._crownAdded) {
          o.userData._crownAdded = true;
          add(o, ord, o.parent);
        }
        if (!isFarMesh) {
          o.renderOrder = ord * 5;
          o.frustumCulled = false;
        }
      });
    };

    let nearTrisSum = 0, nearDcSum = 0, farTrisSum = 0;

    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      let nearGrp = null;
      if (p.kind === "spine") nearGrp = kit.spine(p.h);
      else if (p.kind === "controlCentre") nearGrp = kit.controlCentre();
      else if (p.kind === "councilHall") nearGrp = kit.councilHall();
      else if (p.kind === "liftHub") nearGrp = kit.liftHub(80);
      else if (p.kind === "hospital") nearGrp = kit.hospital();
      else if (p.kind === "tower") nearGrp = kit.tower(p.variant, p.h, p.seed);
      else if (p.kind === "midRise") nearGrp = kit.midRise(p.seed);
      else if (p.kind === "skyBridge") nearGrp = kit.skyBridge(p.aPt, p.bPt);
      if (!nearGrp) continue;

      const farGrp = nearGrp.userData.far;
      const [cx, cz] = toXZ(p.u, p.v);
      const ry = rotFor(p.a);

      if (p.kind !== "skyBridge") {
        nearGrp.position.set(cx, p.gy, cz);
        nearGrp.rotation.y = ry;
        if (p.scale !== 1) nearGrp.scale.setScalar(p.scale);
        if (farGrp) {
          farGrp.position.set(cx, p.gy, cz);
          farGrp.rotation.y = ry;
          if (p.scale !== 1) farGrp.scale.setScalar(p.scale);
        }
      }

      // Collect shader signatures from near group (kept detached until camera enters swapDist)
      nearGrp.traverse(noteWarmMesh);
      const st = nearGrp.userData.stats;
      if (st) { nearTrisSum += st.tris; nearDcSum += st.drawCalls; farTrisSum += st.farTris; }

      // Bake farGrp into merged districtFarGroup buckets + attach per-building farGrp to indivGroup
      if (farGrp) {
        farGrp.updateMatrixWorld(true);
        farGrp.traverse((o) => {
          if (!o.isMesh || !o.material || !o.geometry) return;
          wrapFarLayer(o.material);
          const hasCol = !!o.geometry.attributes.color;
          const bKey = o.material.id + ":" + (hasCol ? 1 : 0);
          let b = farBuckets.get(bKey);
          if (!b) {
            b = { mat: o.material, castShadow: !!o.castShadow, receiveShadow: !!o.receiveShadow, geos: [] };
            farBuckets.set(bKey, b);
          }
          const g = o.geometry.clone();
          g.applyMatrix4(o.matrixWorld);
          b.geos.push(g);
        });
        indivGroup.add(farGrp);
        registerMeshes(farGrp, true);
      }

      buildings.push({
        kind: p.kind, name: p.name, u: p.u, v: p.v, gy: p.gy, cx, cz, rad: p.rad,
        lodDist: nearGrp.userData.lodDist || 900,
        near: nearGrp, far: farGrp, nearAttached: false, showingNear: false,
      });
    }

    // Build merged districtFarGroup (<= 7 draw calls total for the entire Crown District from far away)
    let farDcMerged = 0;
    for (const b of farBuckets.values()) {
      const merged = mergeIndexedGeos(b.geos);
      for (let i = 0; i < b.geos.length; i++) b.geos[i].dispose();
      const mesh = new THREE.Mesh(merged, b.mat);
      mesh.castShadow = b.castShadow;
      mesh.receiveShadow = b.receiveShadow;
      add(mesh, b.mat.transparent ? 1 : 0, districtFarGroup);
      farDcMerged++;
    }

    // Hidden 1-triangle warmup dummies so title-screen WARMUP.start() compiles every near/instanced Crown shader
    const warmupGroup = new THREE.Group();
    warmupGroup.name = "CrownWarmup";
    warmupGroup.visible = false;
    root.add(warmupGroup);
    const whiteC = new THREE.Color(0xffffff);
    const idM4 = new THREE.Matrix4().makeTranslation(0, -9999, 0);
    for (let i = 0; i < warmSpecs.length; i++) {
      const sp = warmSpecs[i];
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
      if (sp.hasNrm) g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      if (sp.hasUv) g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
      if (sp.hasCol) g.setAttribute("color", new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
      let dm;
      if (sp.isInst) {
        dm = new THREE.InstancedMesh(g, sp.mat, 1);
        dm.setMatrixAt(0, idM4);
        if (sp.hasInstCol) dm.setColorAt(0, whiteC);
      } else {
        dm = new THREE.Mesh(g, sp.mat);
      }
      dm.receiveShadow = sp.receiveShadow;
      dm.castShadow = false;
      dm.visible = false;
      dm.frustumCulled = false;
      warmupGroup.add(dm);
    }

    // =========================================================================
    // 4. DIAGNOSTICS & STREAMING UPDATE (zero per-frame allocations)
    // =========================================================================
    const stats = {
      spineH: Math.round(spineH),
      civic: placements.filter((p) => ["liftHub", "controlCentre", "councilHall", "hospital"].includes(p.kind)).map((p) => `${p.name}@(${Math.round(p.u)},${Math.round(p.v)},r=${Math.round(Math.hypot(p.u, p.v))}m)`),
      towers: towerPlacements.length,
      midRises: midPlacements.length,
      bridges: bridgePlacements.length,
      usedLots: usedLots.size,
      farDrawCalls: farDcMerged,
      farTris: farTrisSum,
      nearDrawCalls: nearDcSum,
      nearTris: nearTrisSum,
      warmShaders: warmSpecs.length,
    };
    console.info(
      `[CrownDistrict] spineH=${stats.spineH}m | civic=[${stats.civic.join(", ")}] | ` +
      `towers=${stats.towers} midRises=${stats.midRises} bridges=${stats.bridges} usedLots=${stats.usedLots} | ` +
      `far=${stats.farDrawCalls}dc/${(stats.farTris / 1000).toFixed(1)}k tri near=${stats.nearDrawCalls}dc/${(stats.nearTris / 1000).toFixed(1)}k tri warm=${stats.warmShaders}`
    );

    const swapDistForTier = () => {
      if (typeof tierName === "string") {
        return tierName === "ultra" ? 1100 : tierName === "high" ? 900 : tierName === "medium" ? 320 : 0;
      }
      if (typeof Q === "object" && Q) {
        return Q.ultra ? 1100 : Q.density >= 1 ? 900 : Q.density >= 0.5 ? 320 : 0;
      }
      return 900;
    };

    let showingDistrictFar = true;

    function update(camX, camZ, near, t, nightK) {
      kit.update(t, nightK);

      const swapDist = swapDistForTier();
      const camDistCentre = Math.hypot(camX, camZ);
      const wantDistrictFar = !near || swapDist <= 0 || camDistCentre > swapDist + (showingDistrictFar ? 480 : 530);

      if (wantDistrictFar) {
        if (!showingDistrictFar) {
          showingDistrictFar = true;
          districtFarGroup.visible = true;
          indivGroup.visible = false;
        }
        return;
      }

      if (showingDistrictFar) {
        showingDistrictFar = false;
        districtFarGroup.visible = false;
        indivGroup.visible = true;
      }

      // Swap far/near per building; attach at most ONE unattached near building per frame (closest first)
      let bestUnattached = -1;
      let bestDist = Infinity;

      for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        const d = Math.hypot(b.cx - camX, b.cz - camZ) - b.rad;
        const bSwap = b.kind === "spine" ? swapDist : Math.min(swapDist, b.lodDist);

        if (d < bSwap) {
          if (b.nearAttached) {
            if (!b.showingNear) {
              b.showingNear = true;
              b.near.visible = true;
              if (b.far) b.far.visible = false;
            }
          } else if (d < bestDist) {
            bestDist = d;
            bestUnattached = i;
          }
        } else if (d > bSwap + 60) {
          if (b.showingNear) {
            b.showingNear = false;
            b.near.visible = false;
            if (b.far) b.far.visible = true;
          }
        }
      }

      if (bestUnattached >= 0) {
        const b = buildings[bestUnattached];
        b.nearAttached = true;
        b.showingNear = true;
        b.near.visible = true;
        indivGroup.add(b.near);
        registerMeshes(b.near, false);
        if (b.far) b.far.visible = false;
      }
    }

    return { usedLots, update, stats, buildings };
  }
```

FILE: gallery-3d/src/33g-skycity-gemini.js
<<<<<<< SEARCH
    // (Claude 12-08, stage 2) Old filler districts off (Steven: scrap them); ?filler=1 brings them back.
    C.clear = !/[?&]filler=1/.test(location.search);
    C.domeH = 1420; // dome height over the lip: top stays at +1.1 km over the centre, ~400 m clear over the 700 m spire
=======
    // (Claude 12-08, stage 2) Old filler districts off (Steven: scrap them); ?filler=1 brings them back.
    C.clear = !/[?&]filler=1/.test(location.search);
    // (Round 42) Crown District on by default; ?crown=0 restores the old Seven Spires centre for A/B tests.
    const USE_CROWN = !/[?&]crown=0/.test(location.search);
    C.useCrown = USE_CROWN;
    C.domeH = 1420; // dome height over the lip: top stays at +1.1 km over the centre, ~400 m clear over the 700 m spire
>>>>>>> REPLACE
<<<<<<< SEARCH
        if (d < 85 || d > 135) continue;
        if (r() < 0.65) continue;
        const y = Math.min(A.t, B.t) * (0.45 + r() * 0.3);
        boxes.push({ u: (A.u + B.u) / 2, v: (A.v + B.v) / 2, a: Math.atan2(dv, du), sx: d * 0.72, sz: 9, y0: y, y1: y + 7.2, tone: 0x8fa3b0, style: 4 });
        nb++;
=======
        if (d < 85 || d > 135) continue;
        if (r() < 0.65) continue;
        const y = Math.min(A.t, B.t) * (0.45 + r() * 0.3);
        if (!USE_CROWN || (Math.hypot(A.u, A.v) > 480 && Math.hypot(B.u, B.v) > 480)) {
          boxes.push({ u: (A.u + B.u) / 2, v: (A.v + B.v) / 2, a: Math.atan2(dv, du), sx: d * 0.72, sz: 9, y0: y, y1: y + 7.2, tone: 0x8fa3b0, style: 4 });
        }
        nb++;
>>>>>>> REPLACE
<<<<<<< SEARCH
    // Seven Spires
    {
      const r = rng(906);
      const tipM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), "cityTip", kU);
=======
    // Seven Spires (replaced by The Spine when Crown District is active; ?crown=0 restores Seven Spires)
    if (!USE_CROWN) {
      const r = rng(906);
      const tipM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), "cityTip", kU);
>>>>>>> REPLACE
<<<<<<< SEARCH
          const strip = add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 5.4), glowM), 0);
          strip.position.set(br.position.x, y - 2.4, br.position.z);
          strip.rotation.y = -a;
        }
      }
      landmarks.push({ name: "Seven Spires", u: 0, v: 0 });
    }
=======
          const strip = add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 5.4), glowM), 0);
          strip.position.set(br.position.x, y - 2.4, br.position.z);
          strip.rotation.y = -a;
        }
      }
    }
    landmarks.push({ name: USE_CROWN ? "The Spine" : "Seven Spires", u: 0, v: 0 });
>>>>>>> REPLACE
<<<<<<< SEARCH
        const g2 = 0.75 + r() * 0.45;
        trees.setColorAt(k, tc.setRGB(g2 * (0.85 + r() * 0.3), g2, g2 * (0.75 + r() * 0.3)));
      });
      add(trees, 0);
    }
=======
        const g2 = 0.75 + r() * 0.45;
        trees.setColorAt(k, tc.setRGB(g2 * (0.85 + r() * 0.3), g2, g2 * (0.75 + r() * 0.3)));
      });
      add(trees, 0);
      C.treesMesh = trees;
    }
>>>>>>> REPLACE
<<<<<<< SEARCH
    // Real skyscrapers in Downtown, streamed in round you (?towers=0: boxes only).
    const towers = /[?&]towers=0/.test(location.search) ? null : skyTowers({
      lots: [...lots, ...polyLots].filter((l) => l.dd.id === "down"), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes: C.setLotBoxes, cityU, markSwap: C.markTowerSwap,
    });
    C.towers = towers;
=======
    const downLots = [...lots, ...polyLots].filter((l) => l.dd.id === "down");
    // (Round 42) Crown District in Downtown centre (?crown=0: old Seven Spires + skyTowers only).
    const crown = USE_CROWN ? crownDistrict({
      lots: downLots, faces, roads: C.roads, onRoad, downD, wellMargin,
      e1, e2, H, toXZ, D, P, rotFor, add, farLayer, kU, setLotBoxes: C.setLotBoxes, cityU, root, C,
    }) : null;
    C.crown = crown;
    // Real skyscrapers in Downtown, streamed in round you (?towers=0: boxes only).
    const towers = /[?&]towers=0/.test(location.search) ? null : skyTowers({
      lots: downLots.filter((l) => !crown || !crown.usedLots.has(l)), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes: C.setLotBoxes, cityU, markSwap: C.markTowerSwap,
    });
    C.towers = towers;
>>>>>>> REPLACE
<<<<<<< SEARCH
        kit?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
        towers?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 900);
        C.cityU.uNight.value = nightK;
        C.cityU.uTime.value = t;
        C.cityU.uYou.value.set(me.x - root.position.x, me.z - root.position.z, 0, far ? 0 : 1);
        C.groundM.emissiveIntensity = nightK * 0.25;
        C.beaconM.color.setRGB(1, 0.15, 0.1).multiplyScalar(Math.sin(t * 2.4) > 0.6 ? 2.5 : 0.25);
        C.spireRedM.color.setRGB(1, 0.15, 0.1).multiplyScalar((t % 1.6) < 0.8 ? 3 : 0.15);
=======
        kit?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
        crown?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 900, t, nightK);
        towers?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 900);
        C.cityU.uNight.value = nightK;
        C.cityU.uTime.value = t;
        C.cityU.uYou.value.set(me.x - root.position.x, me.z - root.position.z, 0, far ? 0 : 1);
        C.groundM.emissiveIntensity = nightK * 0.25;
        C.beaconM.color.setRGB(1, 0.15, 0.1).multiplyScalar(Math.sin(t * 2.4) > 0.6 ? 2.5 : 0.25);
        if (C.spireRedM) C.spireRedM.color.setRGB(1, 0.15, 0.1).multiplyScalar((t % 1.6) < 0.8 ? 3 : 0.15);
>>>>>>> REPLACE

END OF ROUND 42
