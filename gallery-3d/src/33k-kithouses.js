  // ---------- Kit houses: real half-timbered homes for the Old Quarter ----------
  // (2026-12-06, Steven: Qwen's houses "seem really AI generated ... the wooden
  // framing doesn't finish or connect"; then "try the quaternius pack for the old
  // quarter".) Houses snapped together from the Quaternius Medieval Village
  // MegaKit (CC0, kit/medieval/, packed by kit_pack.py): a 2 m grid, 3.12 m
  // storeys, wall pieces span x -1..1 with their outside facing +z. Stone ground
  // floor, timber-framed plaster above, often a jettied top storey (1 m out over
  // the street), a tiled gable roof, chimney, shutters, vines.
  // The whole quarter would be ~3,000 houses (far too many triangles), so they're
  // streamed: only lots within ~170 m of you get kit houses (one InstancedMesh per
  // piece, so ~150 draw calls however many houses), the rest keep their boxes.
  // asset-lab/street.html uses kitHousePlan too (it reads this file).
  const KIT_M = 2, KIT_STOREY = 3.12, KIT_OH = 1;
  const KIT_ROOFS = { 4: [4, 6, 8], 6: [4, 6, 8, 10, 12, 14], 8: [8, 10, 12, 14] }; // roof footprints (w x d, m)

  function kitRng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 4294967296);
  }

  // One house as a list of pieces [name, x, y, z, ry, sy?] in its own frame: the
  // footprint centred on the origin, the front (door) facing +z, ground at y 0.
  // o: { seed, w, d (modules of 2 m), floors, jetty }. Returns { parts, W, D, top, ridge }
  // (D includes the jetty; ridge = top of the roof).
  function kitHousePlan(o = {}) {
    const R = kitRng(o.seed ?? 1), pick = (a) => a[Math.floor(R() * a.length)];
    const w = o.w ?? pick([2, 3, 3, 4]);
    const d = o.d ?? pick(KIT_ROOFS[w * KIT_M].filter((x) => x <= 10)) / KIT_M;
    const floors = o.floors ?? 2 + (R() < 0.45 ? 1 : 0);
    const W = w * KIT_M, D = d * KIT_M, parts = [];
    const put = (name, x, y, z, ry = 0, sy) => parts.push(sy ? [name, x, y, z, ry, sy] : [name, x, y, z, ry]);
    const sides = [  // [modules, first module's x, z, step x, step z, rotation]
      [w, -W / 2 + 1, D / 2, 1, 0, 0],             // front (+z)
      [w, W / 2 - 1, -D / 2, -1, 0, Math.PI],      // back
      [d, W / 2, D / 2 - 1, 0, -1, Math.PI / 2],   // right (+x)
      [d, -W / 2, -D / 2 + 1, 0, 1, -Math.PI / 2], // left
    ];
    const doorAt = Math.floor(w / 2 - (w % 2 ? 0 : R() < 0.5 ? 1 : 0)), roundy = R() < 0.5;
    const shutters = R() < 0.6, vines = R() < 0.4;
    const jetty = o.jetty ?? (R() < 0.65 && (KIT_ROOFS[W] || []).includes(D + 2));
    const jf = jetty ? floors - 1 : -1; // the storey that sticks out
    for (let f = 0; f < floors; f++) {
      const y = f * KIT_STOREY, ground = f === 0, mat = ground ? "UnevenBrick" : "Plaster";
      sides.forEach(([n, x0, z0, ax, az, ry], si) => {
        for (let i = 0; i < n; i++) {
          const x = x0 + ax * i * KIT_M, z = z0 + az * i * KIT_M + (si === 0 && f === jf ? KIT_OH : 0);
          if (si === 0 && f === jf - 1) { // under the jetty: a curved cove, or beams over a plain wall
            const door = ground && i === doorAt;
            if (!door && R() < 0.5) { put(`Overhang_${mat}_Short`, x, y, z, ry); continue; }
            put(`Overhang_Roof_${ground ? "UnevenBricks" : "Plaster"}`, x, y + KIT_STOREY, z + KIT_OH / 2, ry);
          }
          let wall, insert = null;
          if (ground) {
            const door = si === 0 && i === doorAt;
            wall = door ? `Wall_UnevenBrick_Door_${roundy ? "Round" : "Flat"}`
              : R() < 0.55 ? `Wall_UnevenBrick_Window_${roundy ? "Wide_Round" : "Wide_Flat"}` : "Wall_UnevenBrick_Straight";
            if (door) insert = `Door_1_${roundy ? "Round" : "Flat"}`;
            else if (wall.includes("Window")) insert = roundy ? "Window_Wide_Round1" : "Window_Wide_Flat1";
          } else {
            const r = R();
            wall = r < 0.45 ? "Wall_Plaster_Window_Wide_Flat" : r < 0.6 ? "Wall_Plaster_Window_Thin_Round" : r < 0.85 ? "Wall_Plaster_WoodGrid" : "Wall_Plaster_Straight";
            if (wall.includes("Wide_Flat")) insert = "Window_Wide_Flat1";
            if (wall.includes("Thin_Round")) insert = "Window_Thin_Round1";
          }
          put(wall, x, y, z, ry);
          if (insert?.startsWith("Door_")) { // doors hinge at their left edge: shift half a door; a timber frame
            put(insert, x - 0.5 * ax, y, z - 0.5 * az, ry);
            put(`DoorFrame_${roundy ? "Round" : "Flat"}_WoodDark`, x, y, z, ry);
          } else if (insert) put(insert, x, y, z, ry);
          if (shutters && insert === "Window_Wide_Flat1") put("WindowShutters_Wide_Flat_Open", x, y, z, ry);
        }
      });
      if (f === jf - 1) { // side pieces close the corners under the jetty (they span two storeys)
        put(`Overhang_Side_${mat}_Short_L`, -W / 2 + 1, y, D / 2);
        put(`Overhang_Side_${mat}_Short_R`, W / 2 - 1, y, D / 2);
      }
      // timber posts on the corners (light: the kit's stone corners are ~3,000 triangles each)
      for (const [cx, cz] of [[W / 2, D / 2], [-W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]])
        if (!(cz > 0 && (f === jf || f === jf - 1))) put(ground ? "Corner_ExteriorWide_Wood" : "Corner_Exterior_Wood", cx, y, cz);
    }
    // the roof: tiled gable along z over the top storey, brick gable ends
    const top = floors * KIT_STOREY, front = D / 2 + (jetty ? KIT_OH : 0), RD = jetty ? D + 2 : D;
    put(`Roof_RoundTiles_${W}x${RD}`, 0, top, (front - D / 2) / 2); // (centred by kitHouses, see ROOF_FIX)
    put(`Roof_Front_Brick${W}`, 0, top, front);
    put(`Roof_Front_Brick${W}`, 0, top, -D / 2, Math.PI);
    if (R() < 0.8) put(R() < 0.5 ? "Prop_Chimney" : "Prop_Chimney2", (R() < 0.5 ? -1 : 1) * (W / 2 - 1), top + 1.2, -D / 2 + 1.5);
    if (vines) put(pick(["Prop_Vine1", "Prop_Vine2", "Prop_Vine4"]), -W / 2 + 1, 0.6, D / 2 + 0.12);
    // (the solid part, for bumping into, stops at the eaves: the roof is a little over 0.7 W tall)
    return { parts, W, D: D + (jetty ? KIT_OH : 0), top, ridge: top + W * 0.72, back: -D / 2 };
  }

  // Lay a lot (centre u, v; axes e1(a), e2(a); half sizes hx, hy) out as rows of
  // houses whose fronts face out of the lot. Returns [{ plan, u, v, fu, fv }]
  // (fu, fv: the way the front faces, in the city's frame).
  function kitLotPlan(l, e1, e2, seed) {
    const R = kitRng(seed), [f1, f2] = [e1(l.a), e2(l.a)];
    const alongX = l.hx >= l.hy, L = 2 * (alongX ? l.hx : l.hy), depth = 2 * (alongX ? l.hy : l.hx);
    const ax = alongX ? f1 : f2, nx = alongX ? f2 : f1; // along the row, and out of the lot
    const rows = depth >= 17 ? [1, -1] : [R() < 0.5 ? 1 : -1];
    const maxD = (rows.length === 2 ? depth / 2 : depth) - 1.2; // room for the house (jetty included)
    const out = [];
    for (const side of rows) {
      let c = -L / 2 + 0.4;
      while (true) {
        const ws = [3, 4, 3, 2].filter((w) => c + w * KIT_M <= L / 2 - 0.4);
        if (!ws.length) break;
        const w = ws[Math.floor(R() * ws.length)];
        const ds = KIT_ROOFS[w * KIT_M].filter((d) => d + 1 <= maxD && d <= 10);
        if (!ds.length) { c += w * KIT_M; continue; }
        const d = ds[Math.floor(R() * ds.length)] / KIT_M;
        const plan = kitHousePlan({ seed: Math.floor(R() * 1e9), w, d, floors: 2 + (R() < 0.5 ? 1 : 0) });
        const along = c + plan.W / 2, out0 = side * (depth / 2 - 0.5 - plan.D / 2);
        // the plan's middle (between back wall and front) sits at out0
        const mid = (plan.back + (plan.back + plan.D)) / 2;
        const s = out0 - side * mid;
        out.push({ plan, u: l.u + ax[0] * along + nx[0] * s, v: l.v + ax[1] * along + nx[1] * s, fu: nx[0] * side, fv: nx[1] * side });
        c += plan.W + (R() < 0.6 ? 0.15 : 0.6 + R() * 1.4);
      }
    }
    return out;
  }

  // Stream kit houses into the city round you. env: { lots (the Old Quarter's), e1, e2,
  // H(u, v), toXZ, D, P (the city frame), add, farLayer, kU, setLotBoxes(lot, visible) }.
  // Returns { update(x, z, near) } (x, z: you, in the city's frame).
  function kitHouses(env) {
    const { lots, e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes } = env;
    // Polygon lots (Gemini's city: wedges, corners): lay houses out in the polygon's own
    // box (along its angle a) and keep only the houses that stand fully inside it.
    const inPoly = (pt, poly) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    for (const l of lots) if (l.poly && l.hx == null) {
      const [f1, f2] = [e1(l.a), e2(l.a)];
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const [pu, pv] of l.poly) {
        const s = pu * f1[0] + pv * f1[1], t = pu * f2[0] + pv * f2[1];
        a0 = Math.min(a0, s); a1 = Math.max(a1, s); b0 = Math.min(b0, t); b1 = Math.max(b1, t);
      }
      const s = (a0 + a1) / 2, t = (b0 + b1) / 2;
      l.box = { u: f1[0] * s + f2[0] * t, v: f1[1] * s + f2[1] * t, a: l.a, hx: (a1 - a0) / 2, hy: (b1 - b0) / 2 };
    }
    // (170 m showed ~400 houses, +6 M triangles, 30% slower in the test pane: 120 m)
    const SHOW = 120, DROP = 150, BASE = "kit/medieval/";
    const loader = new GLTFLoader();
    const pieces = new Map(); // name -> [{ geo, mat, local }] (each mesh in the piece's scene)
    const mats = new Map();   // material name -> the one material all pieces share
    const ROOF_FIX = new Map(); // roof pieces not centred on their origin: their centre offset (x, z)
    let ready = false, failed = false;
    const needed = new Set(["Overhang_UnevenBrick_Short", "Overhang_Plaster_Short", "Overhang_Roof_UnevenBricks", "Overhang_Roof_Plaster",
      "Overhang_Side_UnevenBrick_Short_L", "Overhang_Side_UnevenBrick_Short_R", "Overhang_Side_Plaster_Short_L", "Overhang_Side_Plaster_Short_R",
      "Wall_UnevenBrick_Door_Round", "Wall_UnevenBrick_Door_Flat", "Wall_UnevenBrick_Window_Wide_Round", "Wall_UnevenBrick_Window_Wide_Flat",
      "Wall_UnevenBrick_Straight", "Door_1_Round", "Door_1_Flat", "Window_Wide_Round1", "Window_Wide_Flat1", "Window_Thin_Round1",
      "Wall_Plaster_Window_Wide_Flat", "Wall_Plaster_Window_Thin_Round", "Wall_Plaster_WoodGrid", "Wall_Plaster_Straight",
      "DoorFrame_Round_WoodDark", "DoorFrame_Flat_WoodDark", "WindowShutters_Wide_Flat_Open", "Corner_ExteriorWide_Wood", "Corner_Exterior_Wood",
      "Roof_Front_Brick4", "Roof_Front_Brick6", "Roof_Front_Brick8", "Prop_Chimney", "Prop_Chimney2", "Prop_Vine1", "Prop_Vine2", "Prop_Vine4",
      ...Object.entries(KIT_ROOFS).flatMap(([w, ds]) => ds.map((d) => `Roof_RoundTiles_${w}x${d}`))]);
    Promise.all([...needed].map(async (name) => {
      const sc = (await loader.loadAsync(BASE + name + ".gltf")).scene;
      sc.updateMatrixWorld(true);
      const list = [];
      sc.traverse((m) => {
        if (!m.isMesh) return;
        const key = m.material.name || name;
        if (!mats.has(key)) {
          const mm = m.material; mm.side = THREE.FrontSide;
          mats.set(key, farLayer(mm, "cityKit_" + key, kU));
        }
        list.push({ geo: m.geometry, mat: mats.get(key), local: m.matrixWorld.clone() });
      });
      pieces.set(name, list);
      if (name.startsWith("Roof_RoundTiles_")) {
        const b = new THREE.Box3().setFromObject(sc);
        ROOF_FIX.set(name, [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2]);
      }
    })).then(async () => {
      // Warm up now as InstancedMesh (receiveShadow = true) against regions.lobby.scene and the active RT.
      try {
        const reg = typeof regions !== "undefined" ? regions.lobby : null;
        const targetScene = reg?.scene || null;
        const texSet = new Set();
        for (const m of mats.values()) {
          if (reg && typeof WARMUP !== "undefined") WARMUP.syncMaterial(reg, m);
          for (const v of Object.values(m)) if (v?.isTexture) texSet.add(v);
        }
        let t0 = performance.now();
        for (const t of texSet) {
          renderer.initTexture(t);
          t.userData._warmUploaded = true;
          if (performance.now() - t0 > 4) {
            await new Promise((r) => requestAnimationFrame(r));
            t0 = performance.now();
          }
        }
        const warmGroup = new THREE.Group();
        const seenKey = new Set(), dummies = [], idM = new THREE.Matrix4();
        for (const list of pieces.values()) {
          for (const p of list) {
            const a = p.geo?.attributes;
            const k = `${p.mat.id}|${a?.normal ? 1 : 0}|${a?.uv ? 1 : 0}|${a?.uv1 ? 1 : 0}|${a?.color ? 1 : 0}|${a?.tangent ? 1 : 0}`;
            if (seenKey.has(k)) continue;
            seenKey.add(k);
            const im = new THREE.InstancedMesh(p.geo, p.mat, 1);
            im.setMatrixAt(0, idM);
            im.receiveShadow = true;
            im.frustumCulled = false;
            warmGroup.add(im);
            dummies.push(im);
          }
        }
        if (targetScene && typeof WARMUP !== "undefined") await WARMUP.compileObject(warmGroup, targetScene);
        else { const sc = new THREE.Scene(); sc.add(warmGroup); await renderer.compileAsync(sc, camera); }
        for (const im of dummies) im.dispose();
      } catch (e) { console.warn("kit houses: warm-up", e); }
      ready = true;
    }, (e) => { failed = true; console.warn("kit houses: could not load the kit", e); });

    // Each lot's houses, worked out once: [{ m (house -> city matrix), parts }]
    const lotHouses = new Map();
    const fromXZ = (x, z) => [D.x * x + D.y * z, P.x * x + P.y * z];
    const m4 = new THREE.Matrix4(), pm = new THREE.Matrix4(), q = new THREE.Quaternion(), Y1 = new THREE.Vector3(0, 1, 0);
    const v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    const housesOf = (l, i) => {
      if (lotHouses.has(l)) return lotHouses.get(l);
      const list = kitLotPlan(l.box || l, e1, e2, 7919 * (i + 1)).map(({ plan, u, v, fu, fv }) => {
        const [fx, fz] = toXZ(fu, fv), th = Math.atan2(fx, fz); // local +z -> the front
        const [cx, cz] = toXZ(u, v);
        // stand it on the highest ground under it, a stone plinth down to the lowest
        const [ax, az] = [Math.cos(th), -Math.sin(th)]; // local +x, in the city's x, z
        let lo = Infinity, hi = -Infinity;
        for (const sx of [-1, 1]) for (const sz of [plan.back, plan.back + plan.D]) {
          const px = cx + ax * sx * plan.W / 2 + fx * sz, pz = cz + az * sx * plan.W / 2 + fz * sz;
          const uv = fromXZ(px, pz);
          if (l.poly && !inPoly(uv, l.poly)) return null; // pokes out of a polygon lot
          const g = H(...uv); lo = Math.min(lo, g); hi = Math.max(hi, g);
        }
        const parts = plan.parts.slice(), drop = hi - lo + 0.4;
        const n = plan.W / KIT_M, dd = (plan.D - (plan.parts.some((p) => p[0].startsWith("Overhang_Side")) ? KIT_OH : 0)) / KIT_M;
        for (let i = 0; i < n; i++) {
          parts.push(["Wall_UnevenBrick_Straight", -plan.W / 2 + 1 + i * KIT_M, -drop, plan.back + dd * KIT_M, 0, drop / KIT_STOREY]);
          parts.push(["Wall_UnevenBrick_Straight", plan.W / 2 - 1 - i * KIT_M, -drop, plan.back, Math.PI, drop / KIT_STOREY]);
        }
        for (let i = 0; i < dd; i++) {
          parts.push(["Wall_UnevenBrick_Straight", plan.W / 2, -drop, plan.back + dd * KIT_M - 1 - i * KIT_M, Math.PI / 2, drop / KIT_STOREY]);
          parts.push(["Wall_UnevenBrick_Straight", -plan.W / 2, -drop, plan.back + 1 + i * KIT_M, -Math.PI / 2, drop / KIT_STOREY]);
        }
        const m = new THREE.Matrix4().compose(v3.set(cx, hi, cz), q.setFromAxisAngle(Y1, th), s3.set(1, 1, 1));
        return { m, parts, top: hi + plan.ridge };
      }).filter(Boolean);
      lotHouses.set(l, list);
      return list;
    };

    // One InstancedMesh per piece mesh, refilled when the set of lots round you changes.
    const inst = new Map(); // "name#k" -> InstancedMesh
    const shown = new Set();
    const fill = () => {
      const mats4 = new Map();
      for (const l of shown) for (const h of housesOf(l, lots.indexOf(l))) for (const [name, x, y, z, ry, sy] of h.parts) {
        const list = pieces.get(name); if (!list) continue;
        const fix = ROOF_FIX.get(name);
        pm.compose(v3.set(x - (fix ? fix[0] : 0), y, z - (fix ? fix[1] : 0)), q.setFromAxisAngle(Y1, ry), s3.set(1, sy || 1, 1));
        pm.premultiply(h.m);
        list.forEach((p, k) => {
          const key = name + "#" + k;
          if (!mats4.has(key)) mats4.set(key, []);
          mats4.get(key).push(m4.multiplyMatrices(pm, p.local).clone());
        });
      }
      for (const [key, im] of inst) if (!mats4.has(key)) im.count = 0;
      for (const [key, ms] of mats4) {
        let im = inst.get(key);
        if (!im || im.instanceMatrix.count < ms.length) {
          const [name, k] = key.split("#"), p = pieces.get(name)[+k];
          if (im) { im.removeFromParent(); im.dispose(); }
          im = new THREE.InstancedMesh(p.geo, p.mat, Math.ceil(ms.length * 1.5) + 8);
          im.receiveShadow = true;
          add(im, 0);
          inst.set(key, im);
        }
        ms.forEach((mm, i) => im.setMatrixAt(i, mm));
        im.count = ms.length;
        im.instanceMatrix.needsUpdate = true;
      }
    };
    let lastX = Infinity, lastZ = Infinity;
    return {
      get settled() { return ready || failed; }, // (the title screen waits for this)
      get progress() { return ready || failed ? 1 : (pieces.size / needed.size) * 0.85; },
      get count() { let n = 0; for (const l of shown) n += housesOf(l, lots.indexOf(l)).length; return n; },
      update(x, z, near) {
        if (!ready || failed) return;
        if (!near) { // far away: everything back to boxes
          if (shown.size) { for (const l of shown) setLotBoxes(l, true); shown.clear(); fill(); }
          lastX = Infinity;
          return;
        }
        if (Math.hypot(x - lastX, z - lastZ) < 12) return;
        lastX = x; lastZ = z;
        const [u, v] = fromXZ(x, z);
        let changed = false;
        for (const [i, l] of lots.entries()) {
          const bx = l.box || l, d = Math.hypot(bx.u - u, bx.v - v) - Math.max(bx.hx, bx.hy);
          if (!shown.has(l) && d < SHOW) {
            if (!housesOf(l, i).length) continue; // nothing fits: keep its box
            shown.add(l); setLotBoxes(l, false); changed = true;
          }
          else if (shown.has(l) && d > DROP) { shown.delete(l); setLotBoxes(l, true); changed = true; }
        }
        if (changed) fill();
      },
    };
  }
