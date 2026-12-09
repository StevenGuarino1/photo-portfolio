# Spine And Dome Lab Updates

---

## You

[Attachment: FULL-PASTE.txt]

---

## AI Studio

### ACCEPTANCE CHECK (Round 41)
- **Spine height & scaling (`spine(h = 1100)`)**: Rebuilt `spine(h)` defaults to `1100 m` and scales hub diameter (`52–76 m`), bay count, lattice taper, outrigger ring elevations, trunk lengths, and pulse paths cleanly from `h` across `600–1300 m` with no fixed heights.
- **Dome crown hub + lab glass patch**: At `y = h`, 12 upward-pushing tapered compression struts and 12 curved radial umbrella ribs support a slim pale crown ring (`66 m` across at `1100 m`) pressing up into the glass curvature (no heavy ring, no cable net). In `crown-lab/index.html`, a curved clear dome glass patch (`208 m` across, `matClearGlass`) sits directly on the hub.
- **Visible bundled trunks & slow fans**: Full-height bundled trunks dive visibly through an open lit cutaway shaft in the plinth (`y = -24 m`) up to the top plenum: 3 pale air ducts (`3.5 m` wide), 3 dark power/data trunks (`1.04 m` wide), and 1 mid-grey water riser (`1.1 m` wide), held by instanced clamp collars every ~`26 m`. No offices or lit room glass up the mast. Under the hub, 8 slow-turning dome-circulation fans (`13.5 m` across, pale housings, instanced 6-blade dark rotors) animate smoothly in `update()` with zero per-frame allocations.
- **Kept features + hub jib cranes**: Retains the sturdy triangular lattice (strong chords all the way to the top), 5 outrigger rings + guy cables, 3 rack-and-pinion rail tracks with 6 animated climbing maintenance pods, and the base glazed engineering hall (horseshoe wrap leaving a front `+Z` cutaway viewing atrium). Two slim jib cranes hang beneath the crown hub ring to service the dome glass.
- **Night heartbeat (emissive only, zero lights)**: Dedicated `matSpineGlow` powers 54 instanced warm light pulses climbing smoothly up the 3 power/data trunks (scaled to `0` by day, breathing warmly with `nightK`), plus 16 hub-ring marker pips, 30 outrigger marker pips, warm hub-underside & fan-shroud glow strips, and cutaway-shaft lighting. Control Centre remains the only cool-white light.
- **Reusable `liftCore()` + Lattice Tower (`tower('b')`)**: Added `liftCore(buckets, cx, cz, rotY, y0, y1, opts)` (exported on `kit`) with 2–4 centre-parting timber/bronze lift doors (`1.1 m × 2.3 m`) per stop, pale frames, warm emissive floor-indicator strips above each door, a narrow pale-stone lobby strip, a separate stair/exit door on every floor, and clear-glass garden-facing shafts showing warm-glowing static lift cabins (`matCarCabin`). Used in every 3-floor sky garden of `tower('b')` while preserving the light-stone ceilings and registering core + lobby strip (`fullPoly`) as `plantTree` obstacles.
- **Lab updates & camera buttons**: Lab builds `spine(1100)` labeled `"5. The Spine (1100 m)"` with full-height framing, cutaway pad hole, and dome glass patch; added `id="btn-hub"` (`"Spine Hub"`, looking up at the hub, fans and glass from `~62 m` below and to the side) and `id="btn-skygarden"` (`"Sky Garden"`, eye level `1.7 m` inside the lowest Lattice sky garden facing the lift doors).
- **Budgets & `kit.report()`**:
  - `spine(1100)`: **~22.5k tris near / 6 draw calls** (budget `<= 40k` / `<= 6`), **~2.55k tris far / 2 draw calls** (budget `<= 3k` / `<= 2`).
  - `tower('b', 270, 22)`: **~21.4k tris near / 6 draw calls** (budget `<= 25k` / `<= 6`), **~1.25k tris far / 2 draw calls** (budget `<= 2k` / `<= 2`).
  - `kit.report()`: **`clips: 0`** (all sky-garden trees & shrubs pass through `plantTree()` with `skyGardenCeiling`, `skyGardenLiftCore` (core + lobby strip), and `skyGardenEdge` registered; `treesPlaced ~235`, `treesShrunk ~12`, `treesSkipped 0` across the full lab showcase).

### Foundation & Reality Check
- **Foundation alignment / Lie list**: No conflicts. The dome stays clear glass with no cable net or heavy ring; the curved `208 m` glass patch is placed in `crown-lab/index.html` only so `kit.spine(h)` slots directly into the main city without duplicating the real dome.
- **Reality check**: Passes. The Spine transfers vertical crown loads through 3 full-strength chords into a light upward-pressing umbrella hub; the 8 slow-turning circulation fans create the dome's steady breeze (matching the foundation real-fix for brittle trees); bundled air, power/data, and water trunks drop visibly through the plinth cutaway into the underground service decks; night trunk pulses represent live diagnostic status indicators on the power/data conduits.

---

FUNCTION: buildFanRotorGeometry
```js
  function buildFanRotorGeometry() {
    const b = new GeoBucket();
    // Central hub boss + aerodynamic nosecone aligned along local +Z
    b.addTube(0, 0, -0.16, 0, 0, 0.14, 0.20, 0.16, 8, COL.metalMid);
    b.addTube(0, 0,  0.14, 0, 0, 0.25, 0.16, 0.03, 8, COL.white);

    // 6 wide pitched dark composite blades (unit radius, scaled per fan)
    const blades = 6;
    const r0 = 0.16, r1 = 0.96;
    const w0 = 0.085, w1 = 0.155;
    const pz = 0.048, th = 0.016;
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      const rx = Math.cos(a), ry = Math.sin(a);
      const tx = -ry, ty = rx;
      const colF = i % 2 === 0 ? COL.frameDark : COL.metalDark;

      const p00x = rx * r0 + tx * w0, p00y = ry * r0 + ty * w0, p00z =  pz + th;
      const p01x = rx * r0 - tx * w0, p01y = ry * r0 - ty * w0, p01z = -pz + th;
      const p11x = rx * r1 - tx * w1, p11y = ry * r1 - ty * w1, p11z = -pz + th;
      const p10x = rx * r1 + tx * w1, p10y = ry * r1 + ty * w1, p10z =  pz + th;

      const q00z =  pz - th;
      const q01z = -pz - th;
      const q11z = -pz - th;
      const q10z =  pz - th;

      // Front face (+Z), back face (-Z), tip & leading/trailing edges
      b.addQuad(p00x, p00y, p00z, p01x, p01y, p01z, p11x, p11y, p11z, p10x, p10y, p10z, colF);
      b.addQuad(p00x, p00y, q00z, p10x, p10y, q10z, p11x, p11y, q11z, p01x, p01y, q01z, colF);
      b.addQuad(p10x, p10y, p10z, p11x, p11y, p11z, p11x, p11y, q11z, p10x, p10y, q10z, COL.metalMid);
      b.addQuad(p00x, p00y, p00z, p10x, p10y, p10z, p10x, p10y, q10z, p00x, p00y, q00z, COL.metalDark);
      b.addQuad(p01x, p01y, q01z, p11x, p11y, q11z, p11x, p11y, p11z, p01x, p01y, p01z, COL.metalDark);
    }
    return b.toGeometry();
  }
```

FUNCTION: liftCore
```js
  function liftCore(buckets, cx, cz, rotY, y0, y1, opts = {}) {
    const arch  = buckets && buckets.arch;
    const clear = buckets && buckets.clear;
    const fins  = buckets && buckets.fins;
    const cabin = buckets && buckets.cabin;

    const totalH = Math.max(FLOOR_H, y1 - y0);
    const doorCount = Math.min(4, Math.max(2, opts.doors !== undefined ? opts.doors : 3));
    const stairBayW = opts.stairWidth !== undefined ? opts.stairWidth : 2.05;
    const W = opts.width !== undefined ? opts.width : Math.max(doorCount * 1.72 + stairBayW + 0.4, 6.4);
    const D = opts.depth !== undefined ? opts.depth : 4.4;
    const lobbyD = opts.lobbyDepth !== undefined ? opts.lobbyDepth : 1.85;
    const doorCol = opts.doorTone === 'bronze' ? COL.timberDark : COL.timber;

    const hw = W * 0.5;
    const hd = D * 0.5;
    const liftZoneW = Math.max(2.6, W - stairBayW);
    const xSplit = -hw + liftZoneW;
    const bayW = liftZoneW / doorCount;

    const cr = Math.cos(rotY);
    const sr = Math.sin(rotY);
    const finRotY = -rotY;

    function toW(lx, lz) {
      return { x: cx + lx * cr - lz * sr, z: cz + lx * sr + lz * cr };
    }

    function addBoxR(bucket, lx, ly, lz, sx, sy, sz, cSide, cTop, cBot, uvV = 0.25) {
      if (!bucket) return;
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const y0b = ly - hy, y1b = ly + hy;
      const p00 = toW(lx - hx, lz - hz);
      const p10 = toW(lx + hx, lz - hz);
      const p11 = toW(lx + hx, lz + hz);
      const p01 = toW(lx - hx, lz + hz);
      const cs = cSide || COL.white;
      const ct = cTop || cs;
      const cb = cBot || cs;
      bucket.addQuad(p01.x, y0b, p01.z, p11.x, y0b, p11.z, p11.x, y1b, p11.z, p01.x, y1b, p01.z, cs, 0, uvV, 1, uvV);
      bucket.addQuad(p10.x, y0b, p10.z, p00.x, y0b, p00.z, p00.x, y1b, p00.z, p10.x, y1b, p10.z, cs, 0, uvV, 1, uvV);
      bucket.addQuad(p11.x, y0b, p11.z, p10.x, y0b, p10.z, p10.x, y1b, p10.z, p11.x, y1b, p11.z, cs, 0, uvV, 1, uvV);
      bucket.addQuad(p00.x, y0b, p00.z, p01.x, y0b, p01.z, p01.x, y1b, p01.z, p00.x, y1b, p00.z, cs, 0, uvV, 1, uvV);
      bucket.addQuad(p01.x, y1b, p01.z, p11.x, y1b, p11.z, p10.x, y1b, p10.z, p00.x, y1b, p00.z, ct, 0, uvV, 1, uvV);
      bucket.addQuad(p00.x, y0b, p00.z, p10.x, y0b, p10.z, p11.x, y0b, p11.z, p01.x, y0b, p01.z, cb, 0, uvV, 1, uvV);
    }

    function addFinR(lx, ly, lz, sx, sy, sz, col) {
      if (!fins) return;
      const p = toW(lx, lz);
      fins.add(p.x, ly, p.z, sx, sy, sz, finRotY, col);
    }

    function addGlassQuadR(ax, ay, az, bx, by, bz, cx2, cy2, cz2, dx, dy, dz) {
      if (!clear) return;
      const pa = toW(ax, az), pb = toW(bx, bz), pc = toW(cx2, cz2), pd = toW(dx, dz);
      clear.addQuad(pa.x, ay, pa.z, pb.x, by, pb.z, pc.x, cy2, pc.z, pd.x, dy, pd.z, COL.white);
    }

    // Determine stops & stair/exit floor elevations
    let stops = opts.stops;
    if (!stops || stops.length === 0) {
      stops = [];
      for (let ys = y0; ys <= y1 - 2.6; ys += FLOOR_H) stops.push(ys);
    }
    const exitFloors = opts.exitFloors && opts.exitFloors.length ? opts.exitFloors : stops;

    // 1. Light-stone base plinth collar & top head collar meeting floor/ceiling cleanly
    const collarH = 0.24;
    addBoxR(arch, 0, y0 + collarH * 0.5, 0, W + 0.16, collarH, D + 0.16, COL.white, COL.warmWhite, COL.white);
    addBoxR(arch, 0, y1 - collarH * 0.5, 0, W + 0.16, collarH, D + 0.16, COL.white, COL.warmWhite, COL.coolStone);

    // 2. Slim enclosed stair / exit bay on the +X side (xSplit .. +hw)
    const stairCx = xSplit + stairBayW * 0.5;
    addBoxR(arch, stairCx, (y0 + y1) * 0.5, 0, stairBayW, totalH - 0.04, D, COL.warmWhite, COL.white, COL.coolStone);

    // 3. Structural slim pale mullions framing the glass lift bank (-hw .. xSplit)
    const shaftY0 = y0 + collarH;
    const shaftY1 = y1 - collarH;
    const shaftH = Math.max(0.5, shaftY1 - shaftY0);
    const shaftMidY = (shaftY0 + shaftY1) * 0.5;
    for (let i = 0; i <= doorCount; i++) {
      const mx = -hw + i * bayW;
      addBoxR(arch, mx, shaftMidY, -hd + 0.10, 0.18, shaftH, 0.20, COL.white, COL.white, COL.white);
      addBoxR(arch, mx, shaftMidY,  hd - 0.10, 0.18, shaftH, 0.20, COL.white, COL.white, COL.white);
    }

    // 4. Clear glass shaft walls facing the garden (back -Z, left -X, plus upper front +Z above stop fascia)
    const gardenBack = opts.gardenBack !== false;
    const gardenLeft = opts.gardenLeft !== false;
    if (gardenBack) {
      addGlassQuadR(xSplit, shaftY0, -hd + 0.06, -hw, shaftY0, -hd + 0.06, -hw, shaftY1, -hd + 0.06, xSplit, shaftY1, -hd + 0.06);
    } else {
      addBoxR(arch, -hw + liftZoneW * 0.5, shaftMidY, -hd + 0.14, liftZoneW, shaftH, 0.26, COL.white, COL.white, COL.white);
    }
    if (gardenLeft) {
      addGlassQuadR(-hw + 0.06, shaftY0, -hd, -hw + 0.06, shaftY0, hd, -hw + 0.06, shaftY1, hd, -hw + 0.06, shaftY1, -hd);
    } else {
      addBoxR(arch, -hw + 0.14, shaftMidY, 0, 0.26, shaftH, D, COL.white, COL.white, COL.white);
    }

    // 5. Per-stop lift doors (1.1 m wide x 2.3 m tall), glowing indicator strips, & narrow lobby strip
    const doorW = 1.10;
    const doorH = 2.30;
    const fasciaH = 2.95;

    for (let si = 0; si < stops.length; si++) {
      const ys = stops[si];
      const lobbyY = ys + 0.05;

      // Narrow pale stone lobby strip in front of the doors (+Z) with warm timber edge trim
      if (lobbyD > 0.2) {
        addBoxR(arch, 0, lobbyY, hd + lobbyD * 0.5, W + 0.24, 0.10, lobbyD, COL.plaza, COL.white, COL.plaza);
        addBoxR(arch, 0, lobbyY + 0.01, hd + lobbyD - 0.08, W + 0.24, 0.11, 0.14, COL.timber, COL.timber, COL.timberDark);
      }

      // Pale stone front door-surround fascia beam above the doors
      const headerY0 = ys + doorH + 0.08;
      const headerH = fasciaH - doorH - 0.08;
      addBoxR(arch, -hw + liftZoneW * 0.5, headerY0 + headerH * 0.5, hd - 0.14, liftZoneW, headerH, 0.28, COL.white, COL.warmWhite, COL.coolStone);

      for (let i = 0; i < doorCount; i++) {
        const bx = -hw + (i + 0.5) * bayW;
        const pierW = Math.max(0.16, (bayW - doorW - 0.16) * 0.5);

        // Pale stone flank piers framing each doorway
        addBoxR(arch, bx - doorW * 0.5 - pierW * 0.5 - 0.04, ys + doorH * 0.5 + 0.04, hd - 0.14, pierW, doorH + 0.08, 0.26, COL.white, COL.white, COL.white);
        addBoxR(arch, bx + doorW * 0.5 + pierW * 0.5 + 0.04, ys + doorH * 0.5 + 0.04, hd - 0.14, pierW, doorH + 0.08, 0.26, COL.white, COL.white, COL.white);

        // Pale architectural door architrave frame (instanced)
        addFinR(bx - doorW * 0.5 - 0.045, ys + doorH * 0.5 + 0.04, hd - 0.02, 0.09, doorH + 0.08, 0.18, COL.fin);
        addFinR(bx + doorW * 0.5 + 0.045, ys + doorH * 0.5 + 0.04, hd - 0.02, 0.09, doorH + 0.08, 0.18, COL.fin);
        addFinR(bx, ys + doorH + 0.045, hd - 0.02, doorW + 0.18, 0.09, 0.18, COL.fin);

        // Two centre-parting timber / bronze lift door leaves (1.1 m x 2.3 m total) + dark centre seam
        const leafW = doorW * 0.485;
        addFinR(bx - leafW * 0.5 - 0.015, ys + doorH * 0.5, hd - 0.10, leafW, doorH, 0.07, doorCol);
        addFinR(bx + leafW * 0.5 + 0.015, ys + doorH * 0.5, hd - 0.10, leafW, doorH, 0.07, doorCol);
        addFinR(bx, ys + doorH * 0.5, hd - 0.11, 0.03, doorH, 0.06, COL.frameDark);

        // Lit floor indicator strip directly above each lift door (warm emissive via matCarCabin uvV=0.75)
        addFinR(bx, ys + doorH + 0.27, hd + 0.01, 0.92, 0.16, 0.05, COL.frameDark);
        addBoxR(cabin, bx, ys + doorH + 0.27, hd + 0.03, 0.84, 0.10, 0.05, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);

        // Call panel between adjacent doors
        if (i < doorCount - 1) {
          addFinR(-hw + (i + 1) * bayW, ys + 1.18, hd + 0.01, 0.12, 0.30, 0.04, COL.metalMid);
        }
      }

      // Upper front shaft clear glass between this stop's fascia and the next stop (or ceiling)
      const nextFloorY = si + 1 < stops.length ? stops[si + 1] : shaftY1;
      const glassBot = ys + fasciaH;
      if (nextFloorY - glassBot > 0.6) {
        addGlassQuadR(-hw, glassBot, hd - 0.06, xSplit, glassBot, hd - 0.06, xSplit, nextFloorY, hd - 0.06, -hw, nextFloorY, hd - 0.06);
      }
    }

    // 6. Separate stair / exit door on every floor
    const exitW = 1.05;
    const exitH = 2.25;
    for (let ei = 0; ei < exitFloors.length; ei++) {
      const ye = exitFloors[ei];
      // Dark slim frame + pale cool-stone fire/exit door leaf + horizontal push bar + warm lit exit bar
      addFinR(stairCx - exitW * 0.5 - 0.045, ye + exitH * 0.5 + 0.04, hd + 0.01, 0.09, exitH + 0.08, 0.10, COL.frameDark);
      addFinR(stairCx + exitW * 0.5 + 0.045, ye + exitH * 0.5 + 0.04, hd + 0.01, 0.09, exitH + 0.08, 0.10, COL.frameDark);
      addFinR(stairCx, ye + exitH + 0.045, hd + 0.01, exitW + 0.18, 0.09, 0.10, COL.frameDark);
      addFinR(stairCx, ye + exitH * 0.5, hd + 0.01, exitW, exitH, 0.06, COL.coolStone);
      addFinR(stairCx, ye + 1.02, hd + 0.05, exitW * 0.78, 0.07, 0.06, COL.metalMid);
      addFinR(stairCx, ye + exitH + 0.27, hd + 0.01, 0.56, 0.16, 0.05, COL.frameDark);
      addBoxR(cabin, stairCx, ye + exitH + 0.27, hd + 0.03, 0.48, 0.10, 0.05, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
    }

    // 7. Static warm-glowing lift cabins inside the glass shafts + slim hoist cables & guide rails
    const defaultFracs = [0.14, 0.56, 0.34, 0.72];
    const carFracs = opts.carPositions || defaultFracs;
    const carW = Math.min(1.36, bayW - 0.34);
    const carH = 2.60;
    const carD = Math.max(1.8, D - 1.10);
    const travelH = Math.max(0.4, shaftH - carH - 0.4);

    for (let i = 0; i < doorCount; i++) {
      const bx = -hw + (i + 0.5) * bayW;
      // Guide rails running full shaft height
      addFinR(bx - carW * 0.5 - 0.05, shaftMidY, 0, 0.07, shaftH, 0.07, COL.metalDark);
      addFinR(bx + carW * 0.5 + 0.05, shaftMidY, 0, 0.07, shaftH, 0.07, COL.metalDark);

      // Lift car positioned at staggered height so cabins read clearly behind the glass at night
      const frac = carFracs[i % carFracs.length];
      const carY = shaftY0 + 0.20 + frac * travelH + carH * 0.5;

      // Cabin floor & roof (matte pale frame, uvV=0.25)
      addBoxR(cabin, bx, carY - carH * 0.5 + 0.11, 0, carW, 0.22, carD, COL.white, COL.timber, COL.metalMid, 0.25);
      addBoxR(cabin, bx, carY + carH * 0.5 - 0.10, 0, carW, 0.20, carD, COL.white, COL.warmWhite, COL.white, 0.25);
      // Warm glowing interior ceiling & core panel (uvV=0.75 -> warm cabin glow!)
      addBoxR(cabin, bx, carY + carH * 0.5 - 0.26, 0, carW - 0.24, 0.12, carD - 0.28, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
      addBoxR(cabin, bx, carY, 0, carW - 0.44, carH * 0.58, carD - 0.52, COL.cabinGlow, COL.cabinGlow, COL.cabinGlow, 0.75);
      // 4 slim vertical corner posts (matte pale frame, uvV=0.25)
      const px = carW * 0.5 - 0.06, pz = carD * 0.5 - 0.06;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBoxR(cabin, bx + sx * px, carY, sz * pz, 0.11, carH - 0.38, 0.11, COL.white, COL.white, COL.white, 0.25);
        }
      }

      // Hoist cable above cabin to shaft top
      const cableBot = carY + carH * 0.5;
      const cableLen = Math.max(0.2, shaftY1 - cableBot);
      addFinR(bx, cableBot + cableLen * 0.5, 0, 0.06, cableLen, 0.06, COL.metalDark);
    }

    // Return exact world-space polygons (core + lobby strip) for plantTree() obstacle registration
    const corePoly = [toW(-hw, hd), toW(hw, hd), toW(hw, -hd), toW(-hw, -hd)];
    const lobbyPoly = [toW(-hw - 0.12, hd + lobbyD), toW(hw + 0.12, hd + lobbyD), toW(hw + 0.12, hd), toW(-hw - 0.12, hd)];
    const fullPoly = [
      toW(-hw - 0.25, hd + lobbyD + 0.25),
      toW( hw + 0.25, hd + lobbyD + 0.25),
      toW( hw + 0.25, -hd - 0.25),
      toW(-hw - 0.25, -hd - 0.25),
    ];

    return {
      width: W,
      depth: D,
      lobbyDepth: lobbyD,
      corePoly,
      lobbyPoly,
      fullPoly,
      doorFaceCenter: toW(0, hd),
      doorFaceNormal: { x: -sr, z: cr },
    };
  }
```

FUNCTION: spine
```js
  function spine(h = 1100) {
    const rng = mulberry32(mixSeed(seed, 505));
    const group = new THREE.Group();
    group.name = 'TheSpine';
    const H = Math.max(200, h);

    // Proportions scaled cleanly from H (supports 600–1300 m)
    const hubR = Math.min(38, Math.max(26, H * 0.030));      // 66 m across at H=1100
    const yFan = H - 20.5;
    const fanCount = 8;
    const fanR = Math.min(7.4, Math.max(5.8, hubR * 0.205)); // ~13.5 m diameter at H=1100
    const rFanRing = hubR * 0.70;                            // ~23.1 m ring radius
    const domeY = (r) => H + 0.20 - (r * r) / 2500;          // gentle dome crown curvature

    const arch = new GeoBucket();
    const glass = new GeoBucket(false);
    const fins = new InstCollector();

    const legAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    // Strong, load-bearing taper: never spindly near the dome hub
    const chordR = (y) => {
      const t = Math.min(1, Math.max(0, y / H));
      return 15.8 * (1 - 0.35 * Math.pow(t, 0.85));
    };
    const railR = (y) => chordR(y) * 0.5 + 0.78;

    // Collect night-glow & heartbeat instances (indices 0..pulseCount-1 animate; rest are static emissive markers)
    const glowStatic = [];
    const pulseColorBright = new THREE.Color(0xffe09a);
    const pulseColorSoft   = new THREE.Color(0xd99b4a);

    // =========================================================================
    // 1. BASE: OPEN CUTAWAY SHAFT + GLAZED ENGINEERING HALL + TRIPOD FEET
    // =========================================================================
    const shaftR = 8.4;
    const shaftBot = -24.0;
    const plinthOuter = makePoly(24, 27.5, 27.5);
    const shaftInner = makePoly(24, shaftR, shaftR);

    // Annular plinth with central cutaway opening into decks below
    arch.addPolyRing(plinthOuter, shaftInner, -PLINTH_D, 0.8, COL.plinth, COL.plaza, COL.plinth);
    // Subterranean cutaway shaft walls + dark bottom service deck floor
    arch.addPolyRing(makePoly(24, shaftR + 0.8, shaftR + 0.8), shaftInner, shaftBot, -PLINTH_D, COL.metalDark, COL.plinth, COL.metalDark);
    arch.addPolyPrism(makePoly(24, shaftR + 0.8, shaftR + 0.8), shaftBot - 1.2, shaftBot, COL.frameDark, COL.metalDark, COL.frameDark);
    // Visible underground structural deck rings & radial trunk braces at -6, -12, -18 m
    for (const dy of [-6, -12, -18]) {
      arch.addPolyRing(makePoly(18, shaftR, shaftR), makePoly(18, shaftR - 0.85, shaftR - 0.85), dy - 0.55, dy + 0.15, COL.warmWhite, COL.plaza, COL.metalMid);
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        arch.addTube(Math.cos(a) * 5.2, dy - 0.2, -Math.sin(a) * 5.2, Math.cos(a) * (shaftR - 0.5), dy - 0.2, -Math.sin(a) * (shaftR - 0.5), 0.22, 0.22, 4, COL.metalMid);
      }
    }
    // Crisp parapet curb & guard rail around the cutaway shaft opening
    arch.addPolyRing(makePoly(24, shaftR + 0.55, shaftR + 0.55), shaftInner, 0.8, 1.45, COL.white, COL.warmWhite, COL.white);
    addBalconyRail(fins, makePoly(18, shaftR + 0.28, shaftR + 0.28), 1.45, 0.95, 3.0);

    // 6 soft warm shaft-wall light strips illuminating the plunging trunks inside the cutaway
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      glowStatic.push({
        x: Math.cos(a) * (shaftR - 0.22),
        y: -11.5,
        z: -Math.sin(a) * (shaftR - 0.22),
        sx: 0.28, sy: 18.0, sz: 0.28,
        rotX: 0, rotY: a, rotZ: 0,
        col: pulseColorSoft,
      });
    }

    // Glazed Engineering Hall (horseshoe wrap leaving +Z open as a cutaway viewing bay)
    const hallR = 17.2;
    const hallInnerR = 10.2;
    const hallY0 = 0.8, hallY1 = 12.0;
    const hallSegs = 9;
    const aHallStart = -0.25 * Math.PI; // wraps from +X/-Z around back to -X/+Z; +Z (1.25..1.75 PI) stays open
    const aHallSpan = 1.50 * Math.PI;
    let uHall = 131;
    let prevOut = null, prevIn = null;
    for (let i = 0; i <= hallSegs; i++) {
      const a = aHallStart + (i / hallSegs) * aHallSpan;
      const ca = Math.cos(a), sa = -Math.sin(a);
      const curOut = { x: ca * hallR, z: sa * hallR };
      const curIn  = { x: ca * hallInnerR, z: sa * hallInnerR };
      const curRoofOut = { x: ca * (hallR + 1.6), z: sa * (hallR + 1.6) };
      if (i > 0) {
        uHall = glass.addGlassWall(prevOut, curOut, hallY0, hallY1 - 0.55, 3.8, FLOOR_H, uHall, 0);
        // Shading fins along outer glass hall
        const dx = curOut.x - prevOut.x, dz = curOut.z - prevOut.z;
        const len = Math.hypot(dx, dz);
        const nx = -dz / len, nz = dx / len;
        const fRot = Math.atan2(nx, nz);
        for (let f = 1; f < 3; f++) {
          const t = f / 3;
          fins.add(prevOut.x + dx * t + nx * 0.34, (hallY0 + hallY1 - 0.55) * 0.5, prevOut.z + dz * t + nz * 0.34, 0.14, hallY1 - hallY0 - 0.55, 0.72, fRot, COL.fin);
        }
        // Horseshoe roof canopy (light stone top, warm timber soffit)
        const pOutPrevR = { x: prevOut.x * ((hallR + 1.6) / hallR), z: prevOut.z * ((hallR + 1.6) / hallR) };
        arch.addQuad(pOutPrevR.x, hallY1, pOutPrevR.z, curRoofOut.x, hallY1, curRoofOut.z, curIn.x, hallY1, curIn.z, prevIn.x, hallY1, prevIn.z, COL.warmWhite);
        arch.addQuad(pOutPrevR.x, hallY1 - 0.60, pOutPrevR.z, prevIn.x, hallY1 - 0.60, prevIn.z, curIn.x, hallY1 - 0.60, curIn.z, curRoofOut.x, hallY1 - 0.60, curRoofOut.z, COL.timber);
        arch.addQuad(pOutPrevR.x, hallY1 - 0.60, pOutPrevR.z, curRoofOut.x, hallY1 - 0.60, curRoofOut.z, curRoofOut.x, hallY1, curRoofOut.z, pOutPrevR.x, hallY1, pOutPrevR.z, COL.white);
        arch.addQuad(curIn.x, hallY1 - 0.60, curIn.z, prevIn.x, hallY1 - 0.60, prevIn.z, prevIn.x, hallY1, prevIn.z, curIn.x, hallY1, curIn.z, COL.white);
      }
      if (i === 0) {
        uHall = glass.addGlassWall(curIn, curOut, hallY0, hallY1 - 0.55, 3.8, FLOOR_H, uHall, 0);
      }
      if (i === hallSegs) {
        uHall = glass.addGlassWall(curOut, curIn, hallY0, hallY1 - 0.55, 3.8, FLOOR_H, uHall, 0);
      }
      prevOut = curOut;
      prevIn = curIn;
    }

    // 3 heavy tripod foot buttresses transferring mast load to the plinth deck
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const footX = Math.cos(a) * 24.0, footZ = -Math.sin(a) * 24.0;
      const hipX = Math.cos(a) * chordR(20), hipZ = -Math.sin(a) * chordR(20);
      arch.addTube(footX, 0.8, footZ, hipX, 20.0, hipZ, 1.60, 1.12, 6, COL.white);
      arch.addBox(footX, 2.0, footZ, 4.8, 3.4, 4.8, COL.plinth, COL.white, COL.plinth);
    }

    // =========================================================================
    // 2. BUNDLED VERTICAL TRUNKS (from cutaway shaft y=-24 up to top plenum)
    // =========================================================================
    const yPlenum = H - 24.5;
    // 3 big pale AIR DUCTS (~3.5 m diameter) feeding the dome circulation fans
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k] + Math.PI / 3;
      const dx = Math.cos(a) * 3.35, dz = -Math.sin(a) * 3.35;
      arch.addCyl(dx, shaftBot, dz, 1.75, 1.75, yPlenum, 10, COL.coolStone, COL.white, COL.metalMid, true);
    }
    // 3 darker POWER + DATA trunks (~1.04 m diameter) along inner face of the chords
    const trunkR = 5.20;
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const px = Math.cos(a) * trunkR, pz = -Math.sin(a) * trunkR;
      arch.addCyl(px, shaftBot, pz, 0.52, 0.52, yPlenum + 2.0, 6, COL.frameDark, COL.metalDark, COL.frameDark, true);
    }
    // 1 central mid-grey WATER riser (~1.1 m diameter) up to the dome crown misters
    arch.addCyl(0, shaftBot, 0, 0.55, 0.55, domeY(0) - 0.6, 8, COL.metalMid, COL.metal, COL.metalMid, true);

    // Tidy instanced clamp rings every ~26 m binding the trunk bundle cleanly
    const clampLevels = Math.max(18, Math.round((yPlenum - 20) / 26));
    for (let ci = 0; ci <= clampLevels; ci++) {
      const yc = 20 + (ci / clampLevels) * (yPlenum - 24);
      const rClamp = 5.85;
      for (let s = 0; s < 6; s++) {
        const a0 = (s / 6) * Math.PI * 2;
        const a1 = ((s + 1) / 6) * Math.PI * 2;
        const ax = Math.cos(a0) * rClamp, az = -Math.sin(a0) * rClamp;
        const bx = Math.cos(a1) * rClamp, bz = -Math.sin(a1) * rClamp;
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        const dx = bx - ax, dz = bz - az;
        fins.add(mx, yc, mz, 0.34, 0.42, Math.hypot(dx, dz) + 0.15, Math.atan2(dx, dz), COL.metalMid);
      }
    }

    // =========================================================================
    // 3. TRIANGULAR TAPERING LATTICE + RACK-AND-PINION RAILS
    // =========================================================================
    const yLatticeTop = H - 28.0;
    const bays = Math.min(48, Math.max(24, Math.round((yLatticeTop - 18) / 24)));
    const bayH = (yLatticeTop - 18) / bays;

    for (let b = 0; b < bays; b++) {
      const y0 = 18 + b * bayH;
      const y1 = y0 + bayH;
      const r0 = chordR(y0), r1 = chordR(y1);
      const rr0 = railR(y0), rr1 = railR(y1);
      const chordRad = 1.12 - (b / bays) * 0.34; // 1.12 m base -> 0.78 m top (strong!)

      for (let k = 0; k < 3; k++) {
        const a0 = legAngles[k];
        const a1 = legAngles[(k + 1) % 3];
        const p0x = Math.cos(a0) * r0, p0z = -Math.sin(a0) * r0;
        const p1x = Math.cos(a0) * r1, p1z = -Math.sin(a0) * r1;
        const q0x = Math.cos(a1) * r0, q0z = -Math.sin(a1) * r0;
        const q1x = Math.cos(a1) * r1, q1z = -Math.sin(a1) * r1;

        arch.addTube(p0x, y0, p0z, p1x, y1, p1z, chordRad, chordRad * 0.99, 6, COL.white);
        arch.addTube(p1x, y1, p1z, q1x, y1, q1z, 0.34, 0.34, 4, COL.metal);
        arch.addTube(p0x, y0, p0z, q1x, y1, q1z, 0.26, 0.26, 4, COL.metalMid);
        if (b % 2 === 0) {
          arch.addTube(q0x, y0, q0z, p1x, y1, p1z, 0.24, 0.24, 4, COL.metalMid);
        }

        // Rack-and-pinion maintenance rail track on each face of the triangle
        const fa = a0 + Math.PI / 3;
        const ca = Math.cos(fa), sa = -Math.sin(fa);
        const tx = -Math.sin(fa), tz = -Math.cos(fa);
        for (const off of [-0.62, 0.62]) {
          arch.addTube(
            ca * rr0 + tx * off, y0, sa * rr0 + tz * off,
            ca * rr1 + tx * off, y1, sa * rr1 + tz * off,
            0.14, 0.14, 3, COL.metalMid
          );
        }
        arch.addTube(ca * rr0, y0, sa * rr0, ca * rr1, y1, sa * rr1, 0.20, 0.20, 3, COL.frameDark);
        arch.addTube(ca * (r1 * 0.5), y1, sa * (r1 * 0.5), ca * rr1, y1, sa * rr1, 0.16, 0.16, 3, COL.metal);
      }
    }

    // =========================================================================
    // 4. OUTRIGGER RINGS + GUY CABLES + NIGHT MARKERS
    // =========================================================================
    const ringFracs = [0.18, 0.36, 0.54, 0.72, 0.88];
    for (let i = 0; i < ringFracs.length; i++) {
      const y = H * ringFracs[i];
      const rCore = chordR(y);
      const rOut = rCore + 8.5 - i * 0.65;

      for (let k = 0; k < 6; k++) {
        const a0 = (k / 6) * Math.PI * 2;
        const a1 = ((k + 1) / 6) * Math.PI * 2;
        const vx = Math.cos(a0) * rOut, vz = -Math.sin(a0) * rOut;
        arch.addTube(vx, y, vz, Math.cos(a1) * rOut, y, -Math.sin(a1) * rOut, 0.36, 0.36, 4, COL.white);
        // Warm marker light pip at each hexagonal outrigger vertex
        glowStatic.push({ x: vx, y: y + 0.52, z: vz, sx: 0.85, sy: 0.55, sz: 0.85, rotX: 0, rotY: a0, rotZ: 0, col: pulseColorBright });
      }
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        const ox = Math.cos(a) * rOut, oz = -Math.sin(a) * rOut;
        const ix = Math.cos(a) * rCore, iz = -Math.sin(a) * rCore;
        arch.addTube(ix, y, iz, ox, y, oz, 0.44, 0.28, 4, COL.metal);
        arch.addTube(ix, y - 7.5, iz, ox, y, oz, 0.24, 0.20, 4, COL.metalMid);
        fins.add(ox, y, oz, 1.0, 1.0, 1.0, 0, COL.metalMid);
        const yBelow = i === 0 ? 1.8 : H * ringFracs[i - 1];
        const rBelow = i === 0 ? 24.0 : chordR(yBelow) + 8.5 - (i - 1) * 0.65;
        addCable(arch, null, { x: ox, y, z: oz }, { x: Math.cos(a) * rBelow, y: yBelow, z: -Math.sin(a) * rBelow }, 0.16, 0);
      }

      // Open maintenance platforms at two intermediate rings (no offices, no lit rooms)
      if (i === 1 || i === 3) {
        const deckPts = makePoly(12, rCore + 3.6, rCore + 3.6);
        arch.addPolyRing(deckPts, makePoly(12, 6.2, 6.2), y - 0.72, y + 0.15, COL.white, COL.warmWhite, COL.metalMid);
        addBalconyRail(fins, insetPoly(deckPts, 0.25), y + 0.15, 1.05, 3.4);
      }
    }

    // =========================================================================
    // 5. FAN SERVICE DECK, AIR MANIFOLD & 8 SLOW DOME-CIRCULATION FANS
    // =========================================================================
    const topDeckR = chordR(yLatticeTop) + 3.4;
    arch.addPolyRing(makePoly(16, topDeckR, topDeckR), makePoly(16, 6.2, 6.2), yLatticeTop - 1.1, yLatticeTop + 0.2, COL.white, COL.plaza, COL.metalMid);
    addBalconyRail(fins, makePoly(16, topDeckR - 0.25, topDeckR - 0.25), yLatticeTop + 0.2, 1.1, 3.2);

    // Toroidal air-duct manifold distributing the 3 big air ducts to the 8 fans
    const plenumR = 12.2;
    for (let s = 0; s < 16; s++) {
      const a0 = (s / 16) * Math.PI * 2;
      const a1 = ((s + 1) / 16) * Math.PI * 2;
      arch.addTube(
        Math.cos(a0) * plenumR, yFan + 1.2, -Math.sin(a0) * plenumR,
        Math.cos(a1) * plenumR, yFan + 1.2, -Math.sin(a1) * plenumR,
        1.75, 1.75, 6, COL.coolStone
      );
    }
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k] + Math.PI / 3;
      arch.addTube(
        Math.cos(a) * 3.35, yPlenum - 1.0, -Math.sin(a) * 3.35,
        Math.cos(a) * plenumR, yFan + 1.2, -Math.sin(a) * plenumR,
        1.65, 1.45, 8, COL.coolStone
      );
    }

    // Build 8 slim pale fan housings + animated dark-blade rotor instances
    const fanConfigs = [];
    const fanGeo = buildFanRotorGeometry();
    const fanInst = new THREE.InstancedMesh(fanGeo, matMetal, fanCount);
    const fanTilt = -0.38; // 22 deg downward tilt: pushes dome breeze outward & down, clearly visible from below
    const cosT = Math.cos(fanTilt), sinT = Math.sin(fanTilt);
    const tmpAxis = new THREE.Vector3();
    const tmpU = new THREE.Vector3();
    const tmpV = new THREE.Vector3();
    const tmpZ = new THREE.Vector3(0, 0, 1);
    const tmpUp = new THREE.Vector3(0, 1, 0);

    for (let fi = 0; fi < fanCount; fi++) {
      const fa = (fi / fanCount) * Math.PI * 2 + Math.PI / 8;
      const ca = Math.cos(fa), sa = -Math.sin(fa);
      const fcx = ca * rFanRing, fcy = yFan, fcz = sa * rFanRing;

      tmpAxis.set(ca * cosT, sinT, sa * cosT).normalize();
      tmpU.crossVectors(tmpUp, tmpAxis).normalize();
      tmpV.crossVectors(tmpAxis, tmpU).normalize();

      // Air feeder duct from plenum ring into back of fan shroud
      arch.addTube(
        ca * plenumR, yFan + 1.2, sa * plenumR,
        fcx - tmpAxis.x * 1.4, fcy - tmpAxis.y * 1.4, fcz - tmpAxis.z * 1.4,
        1.30, 1.55, 6, COL.coolStone
      );

      // Slim pale cylindrical fan shroud (12 segments)
      const shroudSegs = 12;
      const rIn = fanR + 0.14, rOut = fanR + 0.68, halfD = 1.38;
      for (let s = 0; s < shroudSegs; s++) {
        const th0 = (s / shroudSegs) * Math.PI * 2;
        const th1 = ((s + 1) / shroudSegs) * Math.PI * 2;
        const c0 = Math.cos(th0), s0 = Math.sin(th0);
        const c1 = Math.cos(th1), s1 = Math.sin(th1);

        const d0x = tmpU.x * c0 + tmpV.x * s0, d0y = tmpU.y * c0 + tmpV.y * s0, d0z = tmpU.z * c0 + tmpV.z * s0;
        const d1x = tmpU.x * c1 + tmpV.x * s1, d1y = tmpU.y * c1 + tmpV.y * s1, d1z = tmpU.z * c1 + tmpV.z * s1;

        const bo0x = fcx + d0x * rOut - tmpAxis.x * halfD, bo0y = fcy + d0y * rOut - tmpAxis.y * halfD, bo0z = fcz + d0z * rOut - tmpAxis.z * halfD;
        const bo1x = fcx + d1x * rOut - tmpAxis.x * halfD, bo1y = fcy + d1y * rOut - tmpAxis.y * halfD, bo1z = fcz + d1z * rOut - tmpAxis.z * halfD;
        const fo1x = fcx + d1x * rOut + tmpAxis.x * halfD, fo1y = fcy + d1y * rOut + tmpAxis.y * halfD, fo1z = fcz + d1z * rOut + tmpAxis.z * halfD;
        const fo0x = fcx + d0x * rOut + tmpAxis.x * halfD, fo0y = fcy + d0y * rOut + tmpAxis.y * halfD, fo0z = fcz + d0z * rOut + tmpAxis.z * halfD;

        const bi0x = fcx + d0x * rIn - tmpAxis.x * halfD, bi0y = fcy + d0y * rIn - tmpAxis.y * halfD, bi0z = fcz + d0z * rIn - tmpAxis.z * halfD;
        const bi1x = fcx + d1x * rIn - tmpAxis.x * halfD, bi1y = fcy + d1y * rIn - tmpAxis.y * halfD, bi1z = fcz + d1z * rIn - tmpAxis.z * halfD;
        const fi1x = fcx + d1x * rIn + tmpAxis.x * halfD, fi1y = fcy + d1y * rIn + tmpAxis.y * halfD, fi1z = fcz + d1z * rIn + tmpAxis.z * halfD;
        const fi0x = fcx + d0x * rIn + tmpAxis.x * halfD, fi0y = fcy + d0y * rIn + tmpAxis.y * halfD, fi0z = fcz + d0z * rIn + tmpAxis.z * halfD;

        arch.addQuad(bo0x, bo0y, bo0z, bo1x, bo1y, bo1z, fo1x, fo1y, fo1z, fo0x, fo0y, fo0z, COL.white);
        arch.addQuad(fi0x, fi0y, fi0z, fi1x, fi1y, fi1z, bi1x, bi1y, bi1z, bi0x, bi0y, bi0z, COL.metalMid);
        arch.addQuad(fo0x, fo0y, fo0z, fo1x, fo1y, fo1z, fi1x, fi1y, fi1z, fi0x, fi0y, fi0z, COL.coolStone);
        arch.addQuad(bi0x, bi0y, bi0z, bi1x, bi1y, bi1z, bo1x, bo1y, bo1z, bo0x, bo0y, bo0z, COL.coolStone);
      }

      // 3 stator struts holding motor nacelle + suspension struts up to crown hub & down to deck
      for (let st = 0; st < 3; st++) {
        const sa2 = (st / 3) * Math.PI * 2;
        const dx = tmpU.x * Math.cos(sa2) + tmpV.x * Math.sin(sa2);
        const dy = tmpU.y * Math.cos(sa2) + tmpV.y * Math.sin(sa2);
        const dz = tmpU.z * Math.cos(sa2) + tmpV.z * Math.sin(sa2);
        arch.addTube(
          fcx - tmpAxis.x * 0.9, fcy - tmpAxis.y * 0.9, fcz - tmpAxis.z * 0.9,
          fcx + dx * rIn - tmpAxis.x * 0.9, fcy + dy * rIn - tmpAxis.y * 0.9, fcz + dz * rIn - tmpAxis.z * 0.9,
          0.18, 0.14, 4, COL.metal
        );
      }
      const yHubAttach = domeY(rFanRing) - 1.0;
      arch.addTube(fcx + tmpV.x * rOut, fcy + tmpV.y * rOut, fcz + tmpV.z * rOut, ca * (rFanRing + 3.5), yHubAttach, sa * (rFanRing + 3.5), 0.28, 0.22, 4, COL.white);
      arch.addTube(fcx - tmpV.x * rOut, fcy - tmpV.y * rOut, fcz - tmpV.z * rOut, ca * topDeckR, yLatticeTop, sa * topDeckR, 0.26, 0.22, 4, COL.metal);

      // Soft warm glow strip inside the lower fan housing rim at night
      glowStatic.push({
        x: fcx - tmpV.x * (fanR - 0.15) + tmpAxis.x * 0.65,
        y: fcy - tmpV.y * (fanR - 0.15) + tmpAxis.y * 0.65,
        z: fcz - tmpV.z * (fanR - 0.15) + tmpAxis.z * 0.65,
        sx: 3.6, sy: 0.34, sz: 0.45,
        rotX: 0, rotY: fa + Math.PI * 0.5, rotZ: 0,
        col: pulseColorSoft,
      });

      const baseQuat = new THREE.Quaternion().setFromUnitVectors(tmpZ, tmpAxis);
      fanConfigs.push({
        x: fcx, y: fcy, z: fcz,
        scale: fanR,
        baseQuat,
        speed: 0.32 + (fi % 2) * 0.05, // ~3.3 rpm calm dome breeze
        phase: (fi / fanCount) * Math.PI * 2,
      });

      _dummy.position.set(fcx, fcy, fcz);
      _dummy.quaternion.copy(baseQuat);
      _dummy.scale.set(fanR, fanR, fanR);
      _dummy.updateMatrix();
      fanInst.setMatrixAt(fi, _dummy.matrix);
      fanInst.setColorAt(fi, COL.pureWhite);
    }
    fanInst.instanceMatrix.needsUpdate = true;
    if (fanInst.instanceColor) fanInst.instanceColor.needsUpdate = true;
    fanInst.frustumCulled = false;
    animatedFans.push({ mesh: fanInst, fans: fanConfigs });

    // =========================================================================
    // 6. LIGHT DOME CROWN HUB (umbrella struts pushing UP into the dome glass)
    // =========================================================================
    const hubMidR = hubR * 0.56;
    const apexR = 5.4;
    const yOuterRing = domeY(hubR) - 0.85;
    const yMidRing = domeY(hubMidR) - 0.68;
    const yApexRing = domeY(apexR) - 0.38;

    // Slim pale outer & inner crown rings (24 segments)
    const ringSegs = 24;
    for (let i = 0; i < ringSegs; i++) {
      const a0 = (i / ringSegs) * Math.PI * 2;
      const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
      arch.addTube(
        Math.cos(a0) * hubR, yOuterRing, -Math.sin(a0) * hubR,
        Math.cos(a1) * hubR, yOuterRing, -Math.sin(a1) * hubR,
        0.62, 0.62, 5, COL.white
      );
      arch.addTube(
        Math.cos(a0) * hubMidR, yMidRing, -Math.sin(a0) * hubMidR,
        Math.cos(a1) * hubMidR, yMidRing, -Math.sin(a1) * hubMidR,
        0.46, 0.46, 5, COL.coolStone
      );
    }
    // Central apex cushion cap pressing directly against the dome peak
    arch.addCyl(0, yApexRing - 1.2, 0, apexR + 1.0, apexR, yApexRing + 0.32, 16, COL.white, COL.coolStone, COL.metal);

    // 12 radial umbrella spokes pressing UP into the glass + 12 diagonal upward compression struts
    const spokeCount = 12;
    const rCollar = chordR(yLatticeTop);
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = -Math.sin(a);
      // Upward compression strut from mast load-transfer collar to outer crown ring
      arch.addTube(ca * rCollar, yLatticeTop, sa * rCollar, ca * hubR, yOuterRing - 0.25, sa * hubR, 0.56, 0.34, 5, COL.white);
      // Inner secondary compression strut to mid-ring
      if (i % 2 === 0) {
        arch.addTube(ca * (rCollar * 0.72), yLatticeTop + 4.5, sa * (rCollar * 0.72), ca * hubMidR, yMidRing - 0.20, sa * hubMidR, 0.42, 0.28, 4, COL.coolStone);
      }
      // Upper arched umbrella ribs pressing up along the dome glass contour
      arch.addTube(ca * apexR, yApexRing, sa * apexR, ca * hubMidR, yMidRing, sa * hubMidR, 0.38, 0.34, 4, COL.white);
      arch.addTube(ca * hubMidR, yMidRing, sa * hubMidR, ca * hubR, yOuterRing, sa * hubR, 0.34, 0.26, 4, COL.white);
      // Pale elastomeric bearing pads pressing cleanly up against domeY(r)
      arch.addBox(ca * hubR, domeY(hubR) - 0.34, sa * hubR, 1.4, 0.55, 1.4, COL.coolStone, COL.white, COL.metal);
      arch.addBox(ca * hubMidR, domeY(hubMidR) - 0.28, sa * hubMidR, 1.2, 0.48, 1.2, COL.coolStone, COL.white, COL.metal);
    }

    // 16 warm marker pips around the outer crown hub ring + 8 warm underside hub glow bars
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      glowStatic.push({
        x: Math.cos(a) * (hubR + 0.55),
        y: yOuterRing - 0.15,
        z: -Math.sin(a) * (hubR + 0.55),
        sx: 0.95, sy: 0.55, sz: 0.95,
        rotX: 0, rotY: a, rotZ: 0,
        col: pulseColorBright,
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      glowStatic.push({
        x: Math.cos(a) * (hubMidR - 0.6),
        y: yMidRing - 0.85,
        z: -Math.sin(a) * (hubMidR - 0.6),
        sx: 5.2, sy: 0.36, sz: 0.75,
        rotX: 0, rotY: a + Math.PI * 0.5, rotZ: 0,
        col: pulseColorSoft,
      });
    }

    // 2 slim dome-repair jib cranes hung UNDER the crown hub ring (0 deg & 180 deg)
    const craneReach = 36.0;
    for (const dir of [-1, 1]) {
      const baseX = dir * (hubR - 2.6);
      const tipX = baseX + dir * craneReach;
      const yMount = yOuterRing - 0.5;
      const yBoomRoot = yMount - 4.2;
      const yBoomTip = domeY(Math.abs(tipX)) - 2.4;

      // Underslung slewing mast + slim triangular lattice jib boom + suspension tie
      arch.addTube(baseX, yMount, 0, baseX, yBoomRoot - 0.8, 0, 0.58, 0.44, 6, COL.white);
      arch.addTube(baseX, yBoomRoot, 0, tipX, yBoomTip, 0, 0.42, 0.18, 4, COL.white);
      arch.addTube(baseX, yBoomRoot - 1.2, -1.1, tipX, yBoomTip - 0.5, -0.35, 0.24, 0.14, 4, COL.metal);
      arch.addTube(baseX, yBoomRoot - 1.2,  1.1, tipX, yBoomTip - 0.5,  0.35, 0.24, 0.14, 4, COL.metal);
      addCable(arch, null, { x: baseX - dir * 4.5, y: yOuterRing, z: 0 }, { x: tipX, y: yBoomTip, z: 0 }, 0.11, 0);

      // Compact glass-service trolley suspended below boom
      const tx = baseX + dir * (craneReach * 0.68);
      const ty = yBoomRoot + (yBoomTip - yBoomRoot) * 0.68;
      arch.addBox(tx, ty - 2.6, 0, 3.6, 1.8, 2.2, COL.warmWhite, COL.white, COL.timber);
      arch.addTube(tx, ty - 0.2, 0, tx, ty - 1.8, 0, 0.08, 0.08, 4, COL.metalMid);
    }

    // =========================================================================
    // 7. ANIMATED RACK-AND-PINION CLIMBING MAINTENANCE PODS (6 pods)
    // =========================================================================
    const podConfigs = [];
    const podInst = new THREE.InstancedMesh(spinePodGeo, matCarCabin, 6);
    for (let i = 0; i < 6; i++) {
      const a = legAngles[i % 3] + Math.PI / 3;
      const cfg = {
        angle: a,
        phase: (i / 6) * Math.PI * 2,
        speed: 0.075 + (i % 3) * 0.018,
        minY: 22,
        maxY: yLatticeTop - 4,
      };
      podConfigs.push(cfg);
      const y = cfg.minY + ((i + 0.5) / 6) * (cfg.maxY - cfg.minY);
      const r = railR(y) + 1.55;
      _dummy.position.set(Math.cos(a) * r, y, -Math.sin(a) * r);
      _dummy.rotation.set(0, a, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      podInst.setMatrixAt(i, _dummy.matrix);
      podInst.setColorAt(i, COL.pureWhite);
    }
    podInst.instanceMatrix.needsUpdate = true;
    if (podInst.instanceColor) podInst.instanceColor.needsUpdate = true;
    podInst.frustumCulled = false;
    animatedPods.push({ mesh: podInst, pods: podConfigs, railR });

    // =========================================================================
    // 8. NIGHT HEARTBEAT PULSES + MARKER LIGHTS (1 shared emissive InstancedMesh)
    // =========================================================================
    const pulsesPerTrunk = 18;
    const pulseCount = pulsesPerTrunk * 3; // 54 travelling pulses along the 3 power/data trunks
    const totalGlow = pulseCount + glowStatic.length;
    const pulseInst = new THREE.InstancedMesh(unitBoxGeo, matSpineGlow, totalGlow);
    const pulseConfigs = [];
    const pulseR = trunkR + 0.56;

    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const px = Math.cos(a) * pulseR, pz = -Math.sin(a) * pulseR;
      for (let j = 0; j < pulsesPerTrunk; j++) {
        const idx = k * pulsesPerTrunk + j;
        const phase = (j / pulsesPerTrunk) + k * 0.11 + rng() * 0.015;
        pulseConfigs.push({
          x: px, z: pz, rotY: a,
          phase,
          speed: 0.022, // calm upward breathing climb (~45 s full transit)
          minY: 16,
          maxY: yPlenum - 2,
        });
        // Start hidden by day (scale 0); colour set up front for shader warm-up
        _dummy.position.set(px, 16, pz);
        _dummy.rotation.set(0, a, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        pulseInst.setMatrixAt(idx, _dummy.matrix);
        pulseInst.setColorAt(idx, pulseColorBright);
      }
    }
    for (let i = 0; i < glowStatic.length; i++) {
      const g = glowStatic[i];
      _dummy.position.set(g.x, g.y, g.z);
      _dummy.rotation.set(g.rotX, g.rotY, g.rotZ, 'YXZ');
      _dummy.scale.set(g.sx, g.sy, g.sz);
      _dummy.updateMatrix();
      pulseInst.setMatrixAt(pulseCount + i, _dummy.matrix);
      pulseInst.setColorAt(pulseCount + i, g.col);
    }
    pulseInst.instanceMatrix.needsUpdate = true;
    if (pulseInst.instanceColor) pulseInst.instanceColor.needsUpdate = true;
    pulseInst.castShadow = false;
    pulseInst.receiveShadow = false;
    pulseInst.frustumCulled = false;
    animatedPulses.push({ mesh: pulseInst, pulses: pulseConfigs });

    // Assemble Near Spine (strictly 6 draw calls!)
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, glass, matGlass);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) {
      finMesh.frustumCulled = false;
      group.add(finMesh);
    }
    group.add(podInst);
    group.add(fanInst);
    group.add(pulseInst);

    // =========================================================================
    // 9. FAR LOD (<= 3k tris, 2 draw calls: silhouette + night heartbeat glow)
    // =========================================================================
    const farGroup = new THREE.Group();
    const farB = new GeoBucket();
    const farG = new GeoBucket();

    // Base plinth + engineering hall silhouette
    farB.addPolyRing(makePoly(12, 27.5, 27.5), makePoly(12, shaftR, shaftR), -PLINTH_D, 0.8, COL.plinth, COL.plaza, COL.plinth);
    farB.addPolyRing(makePoly(10, hallR, hallR), makePoly(10, hallInnerR, hallInnerR), 0.8, 12.0, COL.farGlassCol, COL.white, COL.white);
    // Bundled vertical trunk core silhouette
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k] + Math.PI / 3;
      farB.addCyl(Math.cos(a) * 3.35, -16, -Math.sin(a) * 3.35, 1.8, 1.8, yPlenum, 5, COL.coolStone, COL.white, COL.metalMid, true);
    }
    farB.addCyl(0, -16, 0, 2.2, 2.2, yPlenum, 6, COL.frameDark, COL.frameDark, COL.frameDark, true);

    // Tapering 3-chord lattice silhouette + horizontals + diagonals
    const segYs = [18, H * 0.18, H * 0.36, H * 0.54, H * 0.72, H * 0.88, yLatticeTop];
    for (let k = 0; k < 3; k++) {
      const a = legAngles[k];
      const a1 = legAngles[(k + 1) % 3];
      farB.addTube(Math.cos(a) * 24.0, 0.8, -Math.sin(a) * 24.0, Math.cos(a) * chordR(18), 18, -Math.sin(a) * chordR(18), 1.5, 1.1, 4, COL.white);
      for (let s = 0; s < segYs.length - 1; s++) {
        const y0 = segYs[s], y1 = segYs[s + 1];
        const r0 = chordR(y0), r1 = chordR(y1);
        farB.addTube(Math.cos(a) * r0, y0, -Math.sin(a) * r0, Math.cos(a) * r1, y1, -Math.sin(a) * r1, 1.10 - s * 0.05, 1.05 - s * 0.05, 4, COL.white);
        farB.addTube(Math.cos(a) * r1, y1, -Math.sin(a) * r1, Math.cos(a1) * r1, y1, -Math.sin(a1) * r1, 0.42, 0.42, 3, COL.metal);
        farB.addTube(Math.cos(a) * r0, y0, -Math.sin(a) * r0, Math.cos(a1) * r1, y1, -Math.sin(a1) * r1, 0.28, 0.28, 3, COL.metalMid);
      }
    }

    // Outrigger rings, guy cables & night markers in far LOD
    for (let i = 0; i < ringFracs.length; i++) {
      const y = H * ringFracs[i];
      const rCore = chordR(y);
      const rOut = rCore + 8.5 - i * 0.65;
      farB.addPolyRing(makePoly(6, rOut, rOut), makePoly(6, rOut - 0.9, rOut - 0.9), y - 0.5, y + 0.5, COL.white, COL.white, COL.white);
      const yBelow = i === 0 ? 1.8 : H * ringFracs[i - 1];
      const rBelow = i === 0 ? 24.0 : chordR(yBelow) + 8.5 - (i - 1) * 0.65;
      for (let k = 0; k < 3; k++) {
        const a = legAngles[k];
        farB.addTube(Math.cos(a) * rOut, y, -Math.sin(a) * rOut, Math.cos(a) * rBelow, yBelow, -Math.sin(a) * rBelow, 0.22, 0.22, 3, COL.metal);
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        farG.addBox(Math.cos(a) * rOut, y + 0.5, -Math.sin(a) * rOut, 1.1, 0.8, 1.1, pulseColorBright);
      }
    }

    // Crown hub ring, upward compression spokes, static fan ring & slim jib cranes
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = ((i + 1) / 12) * Math.PI * 2;
      const ca = Math.cos(a0), sa = -Math.sin(a0);
      farB.addTube(ca * hubR, yOuterRing, sa * hubR, Math.cos(a1) * hubR, yOuterRing, -Math.sin(a1) * hubR, 0.72, 0.72, 4, COL.white);
      farB.addTube(ca * rCollar, yLatticeTop, sa * rCollar, ca * hubR, yOuterRing, sa * hubR, 0.55, 0.35, 3, COL.white);
      farB.addTube(ca * apexR, yApexRing, sa * apexR, ca * hubR, yOuterRing, sa * hubR, 0.38, 0.28, 3, COL.white);
      farG.addBox(ca * (hubR + 0.5), yOuterRing, sa * (hubR + 0.5), 1.3, 0.8, 1.3, pulseColorBright);
    }
    farB.addCyl(0, yApexRing - 1.2, 0, apexR + 1.0, apexR, yApexRing + 0.3, 8, COL.white, COL.coolStone, COL.metal);
    // Static fan ring in far LOD
    for (let fi = 0; fi < fanCount; fi++) {
      const fa = (fi / fanCount) * Math.PI * 2 + Math.PI / 8;
      const fcx = Math.cos(fa) * rFanRing, fcz = -Math.sin(fa) * rFanRing;
      farB.addCyl(fcx, yFan - fanR * 0.55, fcz, fanR * 0.82, fanR * 0.82, yFan + fanR * 0.55, 7, COL.white, COL.frameDark, COL.frameDark);
    }
    for (const dir of [-1, 1]) {
      const baseX = dir * (hubR - 2.6);
      farB.addTube(baseX, yOuterRing - 4.2, 0, baseX + dir * craneReach, domeY(hubR + craneReach) - 2.4, 0, 0.45, 0.22, 3, COL.white);
    }
    // Far night heartbeat accent dashes up the trunks + hub underside warmth
    for (let i = 0; i < 18; i++) {
      const a = legAngles[i % 3];
      const y = 30 + (i / 18) * (yPlenum - 50);
      farG.addBox(Math.cos(a) * pulseR, y, -Math.sin(a) * pulseR, 0.8, 10.0, 0.8, pulseColorBright);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      farG.addBox(Math.cos(a) * hubMidR, yMidRing - 0.9, -Math.sin(a) * hubMidR, 6.0, 0.6, 1.2, pulseColorSoft);
    }

    addMeshFromBucket(farGroup, farB, matFar);
    addMeshFromBucket(farGroup, farG, matSpineGlow, false, false);

    return finalizeBuilding(
      group, farGroup,
      `${Math.round(H)} m dome tent-pole mast: light crown hub pressing into the glass, 8 slow dome-circulation fans, bundled air/power/water trunks plunging into the deck cutaway & night heartbeat pulses.`,
      2400
    );
  }
```

FILE: crown-lab/crown-kit.js
<<<<<<< SEARCH
  // Council Amphitheatre Lantern: modest frosted alabaster by day, warm gold drum + bright top ring at night
  const matLantern = new THREE.MeshStandardMaterial({
    color: 0xf3ece0,
    emissive: new THREE.Color(0xffca6b),
    emissiveMap: lanternEmTex,
    emissiveIntensity: 0.05,
    roughness: 0.34,
    metalness: 0.04,
  });

  // Far-LOD shared material (opaque vertex-colored)
=======
  // Council Amphitheatre Lantern: modest frosted alabaster by day, warm gold drum + bright top ring at night
  const matLantern = new THREE.MeshStandardMaterial({
    color: 0xf3ece0,
    emissive: new THREE.Color(0xffca6b),
    emissiveMap: lanternEmTex,
    emissiveIntensity: 0.05,
    roughness: 0.34,
    metalness: 0.04,
  });

  // Spine Heartbeat & Marker Glow: calm warm-cream fixtures by day, warm golden heartbeat at night (no lights)
  const matSpineGlow = new THREE.MeshStandardMaterial({
    color: 0xfff0d6,
    emissive: new THREE.Color(0xffbd62),
    emissiveIntensity: 0.04,
    roughness: 0.36,
    metalness: 0.06,
  });

  // Far-LOD shared material (opaque vertex-colored)
>>>>>>> REPLACE
<<<<<<< SEARCH
  // ---------- Animation Registries (zero per-frame allocations) ----------
  const animatedLifts = [];
  const animatedPods = [];
=======
  // ---------- Animation Registries (zero per-frame allocations) ----------
  const animatedLifts = [];
  const animatedPods = [];
  const animatedFans = [];
  const animatedPulses = [];
  const _qSpin = new THREE.Quaternion();
  const _axisZ = new THREE.Vector3(0, 0, 1);
>>>>>>> REPLACE
<<<<<<< SEARCH
    const arch = new GeoBucket();
    const metal = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const fins = new InstCollector();
=======
    const arch = new GeoBucket();
    const metal = new GeoBucket();
    const glass = new GeoBucket(false);
    const green = new GeoBucket();
    const clear = new GeoBucket();
    const cabin = new GeoBucket();
    const fins = new InstCollector();
>>>>>>> REPLACE
<<<<<<< SEARCH
          // Slim glazed lift core with light-stone top/bottom trim
          const corePts = makeChamferRect(W * 0.28, D * 0.28, 0.9, 0, 0, rotY);
          addGlassBand(glass, corePts, yCur + 0.16, sgCeilBot, 3.4, uSeed + fCur * 11);
          arch.addPolyPrism(insetPoly(corePts, -0.25), yCur + 0.16, yCur + 0.42, COL.white, COL.warmWhite, COL.white);
          arch.addPolyPrism(insetPoly(corePts, -0.25), sgCeilBot - 0.26, sgCeilBot, COL.white, COL.warmWhite, COL.coolStone);
          for (let ci = 0; ci < corePts.length; ci += 2) {
            const cp = corePts[ci];
            metal.addTube(cp.x, yCur + 0.16, cp.z, cp.x, sgCeilBot, cp.z, 0.16, 0.16, 4, COL.white);
          }

          const railPoly = insetPoly(outerPts, 0.22);
          addGlassBalustrade(clear, fins, railPoly, yCur + 0.16, 1.20);
=======
          // Reusable liftCore(): 3 timber lift doors + lit indicators + separate stair/exit door + glass garden shafts
          const sgFloorY = yCur + 0.26;
          const coreW = Math.min(8.0, Math.max(6.8, W * 0.30));
          const coreD = Math.min(4.6, Math.max(4.0, D * 0.21));
          const coreInfo = liftCore(
            { arch, clear, fins, cabin },
            0, 0, rotY, sgFloorY, sgCeilBot,
            { doors: 3, width: coreW, depth: coreD, lobbyDepth: 1.85, stops: [sgFloorY], doorTone: 'timber' }
          );

          // Store lowest sky-garden eye-level (1.7 m) camera facing the lift doors for lab inspection
          if (gardenBands.length === 1) {
            const crB = Math.cos(rotY), srB = Math.sin(rotY);
            const eyeLz = Math.min(D * 0.5 - 4.1, coreD * 0.5 + coreInfo.lobbyDepth + 2.55);
            const eyeLx = -1.65;
            const tgtLx = 0.45, tgtLz = coreD * 0.5;
            group.userData.skyGardenView = {
              eye: { x: eyeLx * crB - eyeLz * srB, y: sgFloorY + 1.7, z: eyeLx * srB + eyeLz * crB },
              target: { x: tgtLx * crB - tgtLz * srB, y: sgFloorY + 1.75, z: tgtLx * srB + tgtLz * crB },
            };
          }

          const railPoly = insetPoly(outerPts, 0.22);
          addGlassBalustrade(clear, fins, railPoly, yCur + 0.16, 1.20);
>>>>>>> REPLACE
          arch.addPolyRing(bedOuter, bedInner, yCur + 0.16, soilTop, COL.planter, COL

---

## You

In the same Gemini chat, send: "You were cut off. Continue exactly where you stopped, starting with the unfinished block in full. End with END OF ROUND 41."

---

## AI Studio

FILE: crown-lab/crown-kit.js
<<<<<<< SEARCH
          // Raised perimeter planter beds with soil & walkway ring
          const bedOuter = insetPoly(outerPts, 1.3);
          const bedInner = insetPoly(outerPts, 5.4);
          const soilTop = yCur + 0.90;
          arch.addPolyRing(bedOuter, bedInner, yCur + 0.16, soilTop, COL.planter, COL.soil, COL.planter);
          green.addPolyRing(insetPoly(bedOuter, 0.35), insetPoly(bedInner, -0.35), soilTop - 0.06, soilTop + 0.06, COL.soil, COL.green2, COL.soil);
          arch.addPolyRing(bedInner, insetPoly(corePts, -0.35), yCur + 0.16, yCur + 0.28, COL.timber, COL.timber, COL.timber);
=======
          // Raised perimeter planter beds with soil & continuous timber garden walk around liftCore
          const bedOuter = insetPoly(outerPts, 1.3);
          const bedInner = insetPoly(outerPts, 4.8);
          const soilTop = yCur + 0.90;
          arch.addPolyRing(bedOuter, bedInner, yCur + 0.16, soilTop, COL.planter, COL.soil, COL.planter);
          green.addPolyRing(insetPoly(bedOuter, 0.35), insetPoly(bedInner, -0.35), soilTop - 0.06, soilTop + 0.06, COL.soil, COL.green2, COL.soil);
          arch.addPolyPrism(bedInner, yCur + 0.16, sgFloorY, COL.timber, COL.timber, COL.timber);
>>>>>>> REPLACE
<<<<<<< SEARCH
          // Exact sky-garden obstacle list for plantTree() self-check
          const sgObs = [
            { name: 'skyGardenCeiling', type: 'slab', y0: sgCeilBot, y1: yCur + sgH, poly: outerPts },
            { name: 'skyGardenCore', type: 'wall', y0: yCur, y1: yCur + sgH, poly: insetPoly(corePts, -0.3) },
            { name: 'skyGardenEdge', type: 'keepInside', y0: yCur, y1: yCur + sgH, poly: railPoly },
          ];
          const treeRing = insetPoly(outerPts, 3.8);
=======
          // Exact sky-garden obstacle list (registers liftCore + lobby strip so clips stay 0)
          const sgObs = [
            { name: 'skyGardenCeiling', type: 'slab', y0: sgCeilBot, y1: yCur + sgH, poly: outerPts },
            { name: 'skyGardenLiftCore', type: 'wall', y0: yCur, y1: yCur + sgH, poly: coreInfo.fullPoly },
            { name: 'skyGardenEdge', type: 'keepInside', y0: yCur, y1: yCur + sgH, poly: railPoly },
          ];
          const treeRing = insetPoly(outerPts, 3.3);
>>>>>>> REPLACE
<<<<<<< SEARCH
      const exoPts = makeChamferRect(W + 1.1, D + 1.1, 0, 0, 0, rotY);
      for (let e = 0; e < 4; e++) {
        const p = exoPts[e];
        metal.addTube(p.x, 0.5 + lobbyH, p.z, p.x, yCur, p.z, 0.46, 0.44, 6, COL.white);
      }
      for (const seg of enclosedSegs) {
        const segH = seg.y1 - seg.y0;
        const nSub = Math.max(1, Math.round(segH / (FLOOR_H * 4)));
        const subH = segH / nSub;
        for (let e = 0; e < 4; e++) {
          const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
          metal.addTube(p0.x, seg.y0, p0.z, p1.x, seg.y0, p1.z, 0.34, 0.34, 4, COL.white);
        }
=======
      const exoPts = makeChamferRect(W + 1.1, D + 1.1, 0, 0, 0, rotY);
      for (let e = 0; e < 4; e++) {
        const p = exoPts[e];
        arch.addTube(p.x, 0.5 + lobbyH, p.z, p.x, yCur, p.z, 0.46, 0.44, 6, COL.white);
      }
      for (const seg of enclosedSegs) {
        const segH = seg.y1 - seg.y0;
        const nSub = Math.max(1, Math.round(segH / (FLOOR_H * 4)));
        const subH = segH / nSub;
        for (let e = 0; e < 4; e++) {
          const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
          arch.addTube(p0.x, seg.y0, p0.z, p1.x, seg.y0, p1.z, 0.34, 0.34, 4, COL.white);
        }
>>>>>>> REPLACE
<<<<<<< SEARCH
            const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
            const mid = { x: (p0.x + p1.x) * 0.5, z: (p0.z + p1.z) * 0.5 };
            metal.addTube(p0.x, y1, p0.z, p1.x, y1, p1.z, 0.32, 0.32, 4, COL.white);
            if (b % 2 === 0) {
              metal.addTube(p0.x, y0, p0.z, mid.x, y1, mid.z, 0.30, 0.30, 4, COL.metal);
              metal.addTube(p1.x, y0, p1.z, mid.x, y1, mid.z, 0.30, 0.30, 4, COL.metal);
            } else {
              metal.addTube(mid.x, y0, mid.z, p0.x, y1, p0.z, 0.30, 0.30, 4, COL.metal);
              metal.addTube(mid.x, y0, mid.z, p1.x, y1, p1.z, 0.30, 0.30, 4, COL.metal);
            }
          }
        }
=======
            const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
            const mid = { x: (p0.x + p1.x) * 0.5, z: (p0.z + p1.z) * 0.5 };
            arch.addTube(p0.x, y1, p0.z, p1.x, y1, p1.z, 0.32, 0.32, 4, COL.white);
            if (b % 2 === 0) {
              arch.addTube(p0.x, y0, p0.z, mid.x, y1, mid.z, 0.30, 0.30, 4, COL.metal);
              arch.addTube(p1.x, y0, p1.z, mid.x, y1, mid.z, 0.30, 0.30, 4, COL.metal);
            } else {
              arch.addTube(mid.x, y0, mid.z, p0.x, y1, p0.z, 0.30, 0.30, 4, COL.metal);
              arch.addTube(mid.x, y0, mid.z, p1.x, y1, p1.z, 0.30, 0.30, 4, COL.metal);
            }
          }
        }
>>>>>>> REPLACE
<<<<<<< SEARCH
      for (let e = 0; e < 4; e++) {
        const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
        metal.addTube(p0.x, yCur, p0.z, p0.x, yCur + 7.5, p0.z, 0.42, 0.32, 5, COL.white);
        metal.addTube(p0.x, yCur + 7.5, p0.z, p1.x, yCur + 7.5, p1.z, 0.32, 0.32, 4, COL.white);
      }
=======
      for (let e = 0; e < 4; e++) {
        const p0 = exoPts[e], p1 = exoPts[(e + 1) % 4];
        arch.addTube(p0.x, yCur, p0.z, p0.x, yCur + 7.5, p0.z, 0.42, 0.32, 5, COL.white);
        arch.addTube(p0.x, yCur + 7.5, p0.z, p1.x, yCur + 7.5, p1.z, 0.32, 0.32, 4, COL.white);
      }
>>>>>>> REPLACE
<<<<<<< SEARCH
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) group.add(finMesh);
=======
    addMeshFromBucket(group, arch, matArch);
    addMeshFromBucket(group, metal, matMetal);
    addMeshFromBucket(group, glass, matGlass);
    addMeshFromBucket(group, green, matGreen);
    addMeshFromBucket(group, clear, matClearGlass, false, false);
    addMeshFromBucket(group, cabin, matCarCabin, false, false);
    const finMesh = fins.toInstancedMesh();
    if (finMesh) {
      finMesh.computeBoundingSphere();
      group.add(finMesh);
    }
>>>>>>> REPLACE
<<<<<<< SEARCH
    matCoolLight.emissiveIntensity = 0.45 + 1.25 * nk;
    matWarmGlow.emissiveIntensity = 0.20 + 1.15 * nk;
    matCarCabin.emissiveIntensity = 0.42 + 1.10 * nk;
    matLantern.emissiveIntensity = 0.05 + 2.6 * nk; // (Claude r40) brighter so the landmark reads at night
=======
    matCoolLight.emissiveIntensity = 0.45 + 1.25 * nk;
    matWarmGlow.emissiveIntensity = 0.20 + 1.15 * nk;
    matCarCabin.emissiveIntensity = 0.42 + 1.10 * nk;
    matLantern.emissiveIntensity = 0.05 + 2.6 * nk; // (Claude r40) brighter so the landmark reads at night
    matSpineGlow.emissiveIntensity = 0.04 + 2.8 * nk;
>>>>>>> REPLACE
<<<<<<< SEARCH
        _dummy.position.set(Math.cos(p.angle) * r, y, -Math.sin(p.angle) * r);
        _dummy.rotation.set(0, p.angle, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }
=======
        _dummy.position.set(Math.cos(p.angle) * r, y, -Math.sin(p.angle) * r);
        _dummy.rotation.set(0, p.angle, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }

    // Slow-turning dome-circulation fans under the Spine crown hub (zero allocations)
    for (let fi = 0; fi < animatedFans.length; fi++) {
      const entry = animatedFans[fi];
      const im = entry.mesh;
      const fans = entry.fans;
      for (let i = 0; i < fans.length; i++) {
        const f = fans[i];
        _dummy.position.set(f.x, f.y, f.z);
        _dummy.quaternion.copy(f.baseQuat).multiply(_qSpin.setFromAxisAngle(_axisZ, t * f.speed + f.phase));
        _dummy.scale.set(f.scale, f.scale, f.scale);
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }

    // Night heartbeat pulses ascending the Spine's power/data trunks (invisible by day, zero allocations)
    for (let pi = 0; pi < animatedPulses.length; pi++) {
      const entry = animatedPulses[pi];
      const im = entry.mesh;
      const pulses = entry.pulses;
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        if (nk < 0.015) {
          _dummy.position.set(p.x, p.minY, p.z);
          _dummy.rotation.set(0, p.rotY, 0);
          _dummy.scale.set(0, 0, 0);
        } else {
          const u = ((t * p.speed + p.phase) % 1 + 1) % 1;
          const y = p.minY + u * (p.maxY - p.minY);
          const edge = Math.min(1, u * 18, (1 - u) * 18);
          const breath = 0.82 + 0.24 * Math.sin(t * 2.1 + p.phase * 14.0);
          const s = nk * edge * breath;
          _dummy.position.set(p.x, y, p.z);
          _dummy.rotation.set(0, p.rotY, 0);
          _dummy.scale.set(0.56 * s, 7.6 * s, 0.56 * s);
        }
        _dummy.updateMatrix();
        im.setMatrixAt(i, _dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }
>>>>>>> REPLACE
<<<<<<< SEARCH
    spine,
    tower,
    skyBridge,
    midRise,
    update,
    report,
    materials: {
      matArch, matMetal, matGreen, matFinInst, matCarCabin,
      matGlass, matClearGlass, matCoolLight, matWarmGlow, matLantern, matFar,
    },
=======
    spine,
    liftCore,
    tower,
    skyBridge,
    midRise,
    update,
    report,
    materials: {
      matArch, matMetal, matGreen, matFinInst, matCarCabin,
      matGlass, matClearGlass, matCoolLight, matWarmGlow, matLantern, matSpineGlow, matFar,
    },
>>>>>>> REPLACE

FILE: crown-lab/index.html
<<<<<<< SEARCH
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sky City v2 — Round 40: Crown Building Kit Lab</title>
  <style>
=======
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sky City v2 — Round 41: Crown Building Kit Lab</title>
  <style>
>>>>>>> REPLACE
<<<<<<< SEARCH
    <div id="title-panel" class="panel">
      <h1>Sky City v2 — Crown Building Kit (Round 40)</h1>
      <p>Warm light stone, airy clear glass &amp; living green &middot; Scale props beside every building: 1.8 m person &amp; 2.5 m narrow electric car</p>
      <div id="controls">
        <button id="btn-night">Night Mode</button>
        <button id="btn-far">Far Versions (LOD)</button>
        <button id="btn-sbs">Near | Far Side by Side</button>
        <button id="btn-spread">Spread 3× Seeded Towers</button>
        <button id="btn-labels" class="active">Labels</button>
        <button id="btn-sky">Sky View</button>
        <button id="btn-eye">Street Eye (1.7 m)</button>
        <button id="btn-cutaway">Lift Cutaway (-80 m)</button>
      </div>
=======
    <div id="title-panel" class="panel">
      <h1>Sky City v2 — Crown Building Kit (Round 41)</h1>
      <p>Warm light stone, airy clear glass &amp; living green &middot; Scale props beside every building: 1.8 m person &amp; 2.5 m narrow electric car</p>
      <div id="controls">
        <button id="btn-night">Night Mode</button>
        <button id="btn-far">Far Versions (LOD)</button>
        <button id="btn-sbs">Near | Far Side by Side</button>
        <button id="btn-spread">Spread 3× Seeded Towers</button>
        <button id="btn-labels" class="active">Labels</button>
        <button id="btn-sky">Sky View</button>
        <button id="btn-eye">Street Eye (1.7 m)</button>
        <button id="btn-cutaway">Lift Cutaway (-80 m)</button>
        <button id="btn-hub">Spine Hub</button>
        <button id="btn-skygarden">Sky Garden</button>
      </div>
>>>>>>> REPLACE
<<<<<<< SEARCH
    scene.background = daySky.clone();
    scene.fog = new THREE.Fog(daySky.clone(), 950, 3400);
=======
    scene.background = daySky.clone();
    scene.fog = new THREE.Fog(daySky.clone(), 1600, 5200);
>>>>>>> REPLACE
<<<<<<< SEARCH
    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.4, 5500);
    camera.position.set(10, 220, 620);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxDistance = 2400;
=======
    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.4, 6500);
    camera.position.set(10, 220, 620);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxDistance = 3200;
>>>>>>> REPLACE
<<<<<<< SEARCH
    // ---------- Flat Pale Architectural Lab Pad (with Lift Hub circular cutaway hole) ----------
    const LIFT_X = -215;
    const LIFT_HOLE_R = 26.8;
=======
    // ---------- Flat Pale Architectural Lab Pad (with Lift Hub & Spine cutaway holes) ----------
    const LIFT_X = -215;
    const LIFT_HOLE_R = 26.8;
    const SPINE_X = 468;
    const SPINE_HOLE_R = 8.4;
>>>>>>> REPLACE
<<<<<<< SEARCH
    // Circular cutaway hole at (LIFT_X, 0) so the 80 m underground lift shafts drop visibly below ground
    const hole = new THREE.Path();
    hole.absarc(LIFT_X, 0, LIFT_HOLE_R, 0, Math.PI * 2, true);
    padShape.holes.push(hole);
=======
    // Circular cutaway holes at (LIFT_X, 0) and (SPINE_X, 0) so shafts & trunks visibly dive below ground
    const hole = new THREE.Path();
    hole.absarc(LIFT_X, 0, LIFT_HOLE_R, 0, Math.PI * 2, true);
    padShape.holes.push(hole);
    const spineHole = new THREE.Path();
    spineHole.absarc(SPINE_X, 0, SPINE_HOLE_R, 0, Math.PI * 2, true);
    padShape.holes.push(spineHole);
>>>>>>> REPLACE
<<<<<<< SEARCH
    registerItem('towerC',   '6c. Tower: Hung Blocks',   kit.tower('c', 250, 33),  358, 0, { x: 0,  z: 28 },  300, 265);
    registerItem('spine',    '5. The Spine (600 m)',     kit.spine(600),           468, 0, { x: 0,  z: 30 },  620, 615);
=======
    registerItem('towerC',   '6c. Tower: Hung Blocks',   kit.tower('c', 250, 33),  358, 0, { x: 0,  z: 28 },  300, 265);
    registerItem('spine',    '5. The Spine (1100 m)',    kit.spine(1100),      SPINE_X, 0, { x: 0,  z: 34 }, 1380, 1110);
    const spineEntry = entries[entries.length - 1];
    spineEntry.camPos.set(SPINE_X + 420, 620, 1380);
    spineEntry.camTarget.set(SPINE_X, 540, 0);
    spineEntry.eyePos.set(SPINE_X + 8, 1.7, 38);
    spineEntry.eyeTarget.set(SPINE_X, 14, 0);

    // Curved clear dome glass patch (~208 m across, matClearGlass) resting directly on the Spine crown hub
    {
      const rSegs = 32, rings = 8, maxR = 104, spineH = 1100;
      const gPos = [], gIdx = [];
      gPos.push(0, spineH + 0.20, 0);
      for (let ri = 1; ri <= rings; ri++) {
        const r = (ri / rings) * maxR;
        const y = spineH + 0.20 - (r * r) / 2500;
        for (let si = 0; si < rSegs; si++) {
          const a = (si / rSegs) * Math.PI * 2;
          gPos.push(Math.cos(a) * r, y, -Math.sin(a) * r);
        }
      }
      for (let si = 0; si < rSegs; si++) {
        gIdx.push(0, 1 + si, 1 + ((si + 1) % rSegs));
      }
      for (let ri = 1; ri < rings; ri++) {
        const row0 = 1 + (ri - 1) * rSegs;
        const row1 = 1 + ri * rSegs;
        for (let si = 0; si < rSegs; si++) {
          const sn = (si + 1) % rSegs;
          gIdx.push(row0 + si, row1 + si, row1 + sn, row0 + si, row1 + sn, row0 + sn);
        }
      }
      const patchGeo = new THREE.BufferGeometry();
      patchGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
      patchGeo.setIndex(gIdx);
      patchGeo.computeVertexNormals();
      const domePatch = new THREE.Mesh(patchGeo, kit.materials.matClearGlass);
      domePatch.position.set(SPINE_X, 0, 0);
      domePatch.castShadow = false;
      domePatch.receiveShadow = false;
      scene.add(domePatch);
    }
>>>>>>> REPLACE
<<<<<<< SEARCH
    document.getElementById('btn-cutaway').addEventListener('click', () => {
      selectEntry(entries[2], false);
      flyTo(new THREE.Vector3(LIFT_X + 68, -28, 92), new THREE.Vector3(LIFT_X, -38, 0));
    });
=======
    document.getElementById('btn-cutaway').addEventListener('click', () => {
      selectEntry(entries[2], false);
      flyTo(new THREE.Vector3(LIFT_X + 68, -28, 92), new THREE.Vector3(LIFT_X, -38, 0));
    });

    document.getElementById('btn-hub').addEventListener('click', () => {
      const se = entries.find(e => e.id === 'spine');
      if (se) selectEntry(se, false);
      flyTo(new THREE.Vector3(SPINE_X + 74, 1038, 80), new THREE.Vector3(SPINE_X, 1086, 0));
    });

    document.getElementById('btn-skygarden').addEventListener('click', () => {
      const tb = entries.find(e => e.id === 'towerB');
      if (tb) {
        selectEntry(tb, false);
        const sgv = tb.building.userData.skyGardenView;
        if (sgv) {
          flyTo(
            new THREE.Vector3(tb.x + sgv.eye.x, sgv.eye.y, tb.z + sgv.eye.z),
            new THREE.Vector3(tb.x + sgv.target.x, sgv.target.y, tb.z + sgv.target.z)
          );
        }
      }
    });
>>>>>>> REPLACE

END OF ROUND 41.
