  // ---------- Shared building pieces for rooms ----------

  // A wall's face, with a doorway cut out of it if `door` is given (its
  // centre along the wall, its half-width and its height). Faces +z.
  function wallFaces(length, height, material, door, skirtColor = 0x1d1d21) {
    const g = new THREE.Group();
    const piece = (x0, x1, y0, y1) => {
      if (x1 - x0 < 0.001 || y1 - y0 < 0.001) return;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), material);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
      m.receiveShadow = true;
      g.add(m);
    };
    const skirt = (x0, x1) => { if (skirtColor !== null && x1 - x0 > 0.001) g.add(part(new THREE.BoxGeometry(x1 - x0, 0.12, 0.03), skirtColor, (x0 + x1) / 2, 0.06, 0.015)); };
    if (!door) {
      piece(-length / 2, length / 2, 0, height);
      skirt(-length / 2, length / 2);
      return g;
    }
    const a = door.x - door.half;
    const b = door.x + door.half;
    piece(-length / 2, a, 0, height);
    piece(b, length / 2, 0, height);
    piece(a, b, door.h, height);
    skirt(-length / 2, a);
    skirt(b, length / 2);
    return g;
  }

  // A doorframe: two posts and a lintel round an opening, facing +z.
  function doorFrame(color, half = DOOR_HALF, h = DOOR_H, depth = 0.3, w = 0.09) {
    const g = new THREE.Group();
    g.add(
      part(new THREE.BoxGeometry(w, h + w, depth), color, -half - w / 2, (h + w) / 2, 0),
      part(new THREE.BoxGeometry(w, h + w, depth), color, half + w / 2, (h + w) / 2, 0),
      part(new THREE.BoxGeometry(half * 2 + w * 2, w, depth), color, 0, h + w / 2, 0),
    );
    return g;
  }

  // Floorboards, drawn once onto a canvas: 8 boards across one copy.
  function boardsTexture(seed, base = [44, 34, 26]) {
    return canvasTex(512, 512, (g) => {
      const r = rng(seed);
      for (let i = 0; i < 8; i++) {
        const v = r() * 12;
        g.fillStyle = `rgb(${base[0] + v + 10}, ${base[1] + v}, ${base[2] + v - 6})`;
        g.fillRect(i * 64, 0, 64, 512);
        g.fillStyle = "rgba(0, 0, 0, 0.45)";
        g.fillRect(i * 64, 0, 2, 512);
        g.fillRect(i * 64, r() * 512, 64, 2);
      }
    });
  }

  // Merge everything static under `group` into one mesh per material: far
  // fewer draw calls for rooms built from many small pieces. Anything marked
  // `keep` (or inside something marked `keep`) is left alone.
  function mergeStatic(group) {
    group.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const buckets = new Map();
    const victims = [];
    group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material)) return;
      for (let p = o; p && p !== group; p = p.parent) if (p.userData.keep) return;
      const g = o.geometry;
      const key = o.material.uuid + "|" + Object.keys(g.attributes).sort().join(",") + "|" + (g.index ? "i" : "n");
      if (!buckets.has(key)) buckets.set(key, { material: o.material, list: [] });
      buckets.get(key).list.push(o);
    });
    for (const { material, list } of buckets.values()) {
      if (list.length < 2) continue;
      const geos = list.map((o) => o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
      const merged = new THREE.Mesh(mergeGeometries(geos), material);
      merged.castShadow = list.some((o) => o.castShadow);
      merged.receiveShadow = list.some((o) => o.receiveShadow);
      group.add(merged);
      victims.push(...list);
    }
    for (const o of victims) { o.parent.remove(o); o.geometry.dispose(); }
  }

  // ---------- The lobby ----------
  // A long, wide hall in matte black: plain dark walls, floor and ceiling,
  // a thin line of light down the middle of the ceiling. Doors down both
  // sides, each with the room's name over it in white and a short
  // vestibule beyond, whose walls take on the room's
  // colour as you go and whose floor catches its light. The way in is at
  // the near end, between two featured photos.

  ROOMS.lobby = {
    name: "The Lobby",
    tagline: "Every room starts here",
    color: 0xe7c27d,
    fogColor: 0x0a0a0a,
    loudness: 1.75,
    ground: "wood",
    spawn: { x: 0, z: 0.6, yaw: Math.PI, pitch: -0.03 },
    build(R) {
      const W = LOBBY.half;
      const H = LOBBY.height;
      const LEN = LOBBY.length;
      const Z0 = -1; // the entrance wall
      R.scene.fog = new THREE.FogExp2(0x0a0a0a, 0.012);
      const fogBase = new THREE.Color(0x0a0a0a);

      R.add(new THREE.HemisphereLight(0xffffff, 0x0a0a0a, 0.22));
      // Graphics pass (2026-12-02, Steven: "a good modest bump"): the strip
      // down the ceiling is now a recessed slot that really lights the hall
      // (an area light the length of it), the floor is polished dark
      // microcement that catches a long reflection of it, and the walls have
      // a faint plaster grain. Same matte-black hall, just lit like a real one.
      const SL = LEN - Z0 - 2; // the slot's length
      const SZ = (LEN + Z0) / 2;
      const slotMat = new THREE.MeshBasicMaterial({ color: 0xf6f4f0, toneMapped: false });
      const diffuser = new THREE.Mesh(new THREE.PlaneGeometry(0.09, SL), slotMat);
      diffuser.rotation.x = Math.PI / 2;
      diffuser.position.set(0, H - 0.06, SZ);
      R.add(diffuser);
      // The channel it sits up in: two dark fins either side.
      for (const s of [-1, 1]) R.add(part(new THREE.BoxGeometry(0.02, 0.07, SL), 0x070707, s * 0.065, H - 0.035, SZ));
      // A soft wash on the ceiling round the slot, as the light spills out of it.
      const washTex = canvasTex(64, 8, (g, w) => {
        const grad = g.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(0.5, "rgba(255,255,255,1)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, 8);
      }, { repeat: false });
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(1.6, SL), new THREE.MeshBasicMaterial({
        map: washTex, color: 0x2a2a28, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      wash.rotation.x = Math.PI / 2;
      wash.position.set(0, H - 0.005, SZ);
      R.add(wash);
      // The light itself: one long area light, aimed straight down.
      const slotLight = new THREE.RectAreaLight(0xf4f1ea, 24, 0.09, SL);
      slotLight.position.set(0, H - 0.07, SZ);
      slotLight.rotation.x = -Math.PI / 2;
      R.add(slotLight);
      // Point lights still follow you under it, for the falloff near you.
      const lamps = [0, 1, 2].map((k) => {
        const l = new THREE.PointLight(0xf2efe8, 5, 12, 1.8);
        l.position.set(0, H - 1.2, 2 + k * LOBBY.spacing * 2);
        R.add(l);
        return l;
      });

      // Surfaces drawn once onto canvases: a mottled grain (tiles cleanly)
      // and a matching roughness map, so the floor's sheen is uneven like
      // real polished concrete.
      const mottle = (seed, size, base, spread, blobs, grain, srgb = true) => canvasTex(size, size, (g, w, h) => {
        const r = rng(seed);
        g.fillStyle = `rgb(${base},${base},${base})`;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < blobs; i++) {
          const x = r() * w;
          const y = r() * h;
          const rad = (0.04 + r() * 0.18) * w;
          const v = Math.round(base + (r() - 0.5) * spread);
          for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
            const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
            grad.addColorStop(0, `rgba(${v},${v},${v},0.35)`);
            grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
            g.fillStyle = grad;
            g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
          }
        }
        const img = g.getImageData(0, 0, w, h);
        for (let i = 0; i < img.data.length; i += 4) {
          const n = (r() - 0.5) * grain;
          img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
        }
        g.putImageData(img, 0, 0);
      }, { srgb });

      // Floor and ceiling: the floor polished, the ceiling matte black.
      const floorGeo = new THREE.PlaneGeometry(W * 2, LEN - Z0);
      floorGeo.rotateX(-Math.PI / 2);
      scaleUV(floorGeo, (W * 2) / 4, (LEN - Z0) / 4);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, map: mottle(7, 512, 22, 18, 70, 6), roughnessMap: mottle(8, 512, 100, 90, 60, 20, false),
        roughness: 0.55, metalness: 0,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.set(0, 0, (LEN + Z0) / 2);
      floor.receiveShadow = true;
      const ceilGeo = new THREE.PlaneGeometry(W * 2, LEN - Z0);
      ceilGeo.rotateX(Math.PI / 2);
      const ceilMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 1 });
      const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
      ceiling.position.set(0, H, (LEN + Z0) / 2);
      R.add(floor, ceiling);
      // A soft darkening along the foot of the long walls, where light
      // doesn't reach (cheap ambient occlusion).
      const aoTex = canvasTex(8, 64, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "rgba(0,0,0,0.55)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      }, { repeat: false });
      const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });
      for (const s of [-1, 1]) {
        const ao = new THREE.Mesh(new THREE.PlaneGeometry(LEN - Z0, 0.7), aoMat);
        ao.rotation.set(-Math.PI / 2, 0, -s * Math.PI / 2); // dark edge against the wall
        ao.position.set(s * (W - 0.35), 0.003, SZ);
        R.add(ao);
      }

      const walls = [];
      const wallTex = mottle(9, 512, 30, 10, 90, 10);
      wallTex.repeat.set(2, 1);
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: wallTex, bumpMap: wallTex, bumpScale: 0.6, roughness: 0.95 });
      // The two long walls, with a doorway at each slot on that side.
      for (const side of [-1, 1]) {
        const mine = SLOTS.filter((sl) => sl.dir.x === side && ROOMS[sl.room]).map((sl) => sl.base.z).sort((p, q) => p - q);
        let z = Z0;
        const piece = (z0, z1) => {
          if (z1 - z0 < 0.01) return;
          const w = wallFaces(z1 - z0, H, wallMat, null, null);
          w.position.set(side * W, 0, (z0 + z1) / 2);
          w.rotation.y = -side * Math.PI / 2;
          R.add(w);
          walls.push([side * W, z0, side * W, z1]);
        };
        for (const dz of mine) {
          piece(z, dz - DOOR_HALF);
          // Above the doorway.
          const over = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_HALF * 2, H - DOOR_H), wallMat);
          over.position.set(side * W, DOOR_H + (H - DOOR_H) / 2, dz);
          over.rotation.y = -side * Math.PI / 2;
          R.add(over);
          z = dz + DOOR_HALF;
        }
        piece(z, LEN);
      }
      // The far end, with the main way outside in the middle of it, and the
      // entrance end.
      const DW = MAIN_DOOR.half * 2; // the main doorway
      const DH = MAIN_DOOR.h;
      const far = wallFaces(W * 2, H, wallMat, MAIN ? { x: 0, half: MAIN_DOOR.half, h: DH } : null, null);
      far.position.set(0, 0, LEN);
      far.rotation.y = Math.PI;
      R.add(far);
      if (MAIN) walls.push([-W, LEN, -MAIN_DOOR.half, LEN], [MAIN_DOOR.half, LEN, W, LEN]);
      else walls.push([-W, LEN, W, LEN]);
      // The main way outside (2026-11-30): tall double doors in the middle of
      // the far wall, straight ahead as you come in. They swing open into the
      // hall as you come near (see the tick after ROOMS.lobby), and the
      // Outside (75-outside.js) shows through, daylight round the edges first.
      {
        const zf = LEN - 0.02;
        const day = 0xdfe9f2;
        // Pale daylight just past the doorway, so the gaps round the doors
        // glow from the far end of the hall even before the Outside is built.
        // It sits a hair beyond the doorway's plane: once the Outside is
        // there, the doorway draws it over this.
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(DW + 0.1, DH + 0.05), new THREE.MeshBasicMaterial({ color: day, toneMapped: false, fog: false }));
        glow.position.set(0, DH / 2, LEN + 0.05);
        glow.rotation.y = Math.PI;
        R.add(glow);
        // Two leaves, a hair apart, short of the floor, each hung on a hinge
        // at the side of the opening.
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b1814, roughness: 0.75, metalness: 0.15 });
        const barMat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.35, metalness: 0.8 });
        const gap = 0.012;
        const lw = DW / 2 - gap;
        MAIN_DOOR.leaves = [-1, 1].map((s) => {
          const hinge = new THREE.Group();
          hinge.userData.keep = true; // it moves: left out of the merge
          hinge.position.set(s * DW / 2, 0, zf - 0.04);
          // Everything on a leaf is placed from its hinge, towards the middle.
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(lw, DH - 0.06, 0.06), leafMat);
          leaf.position.set(-s * lw / 2, (DH - 0.06) / 2 + 0.035, 0);
          leaf.castShadow = true;
          hinge.add(leaf);
          // A long bar handle near the meeting edge.
          const bx = -s * (lw - 0.16);
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 10), barMat);
          bar.position.set(bx, 1.15, -0.07);
          hinge.add(bar);
          for (const dy of [-0.5, 0.5]) {
            const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6), barMat);
            peg.rotation.x = Math.PI / 2;
            peg.position.set(bx, 1.15 + dy, -0.035);
            hinge.add(peg);
          }
          R.add(hinge);
          return { hinge, s };
        });
        // A deep surround, so it's the one doorway in the hall that looks like a way out.
        const surMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
        const T = 0.22;
        const D = 0.18;
        const sur = (w, h, x, y) => {
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, D), surMat);
          b.position.set(x, y, LEN - D / 2);
          R.add(b);
        };
        sur(DW + 2 * T, T, 0, DH + T / 2);
        sur(T, DH, -DW / 2 - T / 2, DH / 2);
        sur(T, DH, DW / 2 + T / 2, DH / 2);
        // Daylight spilling across the floor in front: faint while they're
        // shut, a long pool of it once they're open.
        const spill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
          map: glowTex, color: day, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
        }));
        spill.userData.keep = true;
        spill.rotation.x = -Math.PI / 2;
        spill.position.set(0, 0.012, LEN - 1.2);
        spill.scale.set(DW * 1.6, 3.2, 1);
        R.add(spill);
        MAIN_DOOR.spill = spill;
        MAIN_DOOR.spillZ = LEN;
        const plate = labelMesh(["Outside"], "minimal", 1.5);
        plate.position.set(0, DH + T + 0.36, LEN - 0.03);
        plate.rotation.y = Math.PI;
        R.add(plate);
      }
      const near = wallFaces(W * 2, H, wallMat, null, null);
      near.position.set(0, 0, Z0);
      R.add(near);
      walls.push([-W, Z0, W, Z0]);
      // The way in: a window onto the portfolio site (see 95-site.js).
      SITE.attach(R, Z0);
      // Beside it, the dashboard screen (see 96-dash.js).
      DASH.attach(R, Z0);

      const leaks = [];
      const lobbyTone = new THREE.Color(0x171717);
      for (const slot of SLOTS) {
        const def = ROOMS[slot.room];
        if (!def) continue;
        const d = slot.dir;
        const t = new THREE.Vector3(d.z, 0, -d.x); // across the doorway
        const turn = Math.atan2(d.x, d.z);
        const frame = doorFrame(0x0c0c0c, DOOR_HALF, DOOR_H, 0.2, 0.04);
        frame.position.copy(slot.base);
        frame.rotation.y = turn + Math.PI;
        R.add(frame);
        // The room's name over the door, and a stripe in its colour.
        const plate = labelMesh([def.name], "minimal", 1.5);
        plate.position.copy(slot.base).addScaledVector(d, -0.02).setY(DOOR_H + 0.62);
        plate.rotation.y = turn + Math.PI;
        R.add(plate);
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.05), new THREE.MeshBasicMaterial({ color: def.color }));
        stripe.scale.set(0.25, 0.6, 1);
        stripe.position.copy(slot.base).addScaledVector(d, -0.021).setY(DOOR_H + 0.22);
        stripe.rotation.y = turn + Math.PI;
        R.add(stripe);

        // The vestibule, built along its own +z from the hall wall.
        const L = LOBBY.corridor;
        const CH = LOBBY.corridorH;
        const CW = LOBBY.corridorHalf;
        const room = new THREE.Color(def.leak ?? def.color);
        const shadeWall = (geo, sign) => {
          const pos = geo.attributes.position;
          const cols = new Float32Array(pos.count * 3);
          const c = new THREE.Color();
          for (let i = 0; i < pos.count; i++) {
            const k = THREE.MathUtils.inverseLerp(-L / 2, L / 2, sign * pos.getX(i));
            c.copy(lobbyTone).lerp(room.clone().multiplyScalar(0.55), smooth(k, 0.2, 1) * 0.75);
            cols.set([c.r, c.g, c.b], i * 3);
          }
          geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
          return geo;
        };
        const vestibule = new THREE.Group();
        const vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
        for (const s of [-1, 1]) {
          const m = new THREE.Mesh(shadeWall(new THREE.PlaneGeometry(L, CH, 10, 1), s), vmat);
          m.position.set(s * CW, CH / 2, L / 2);
          m.rotation.y = -s * Math.PI / 2;
          vestibule.add(m);
        }
        const vfloorGeo = new THREE.PlaneGeometry(CW * 2, L);
        vfloorGeo.rotateX(-Math.PI / 2);
        scaleUV(vfloorGeo, (CW * 2) / 4, L / 4);
        const vfloor = new THREE.Mesh(vfloorGeo, floorMat);
        vfloor.position.set(0, 0.001, L / 2);
        const vceilGeo = new THREE.PlaneGeometry(CW * 2, L);
        vceilGeo.rotateX(Math.PI / 2);
        const vceil = new THREE.Mesh(vceilGeo, ceilMat);
        vceil.position.set(0, CH, L / 2);
        vestibule.add(vfloor, vceil);
        // The stubs either side of the hall doorway, inside the vestibule.
        for (const s of [-1, 1]) {
          const stub = new THREE.Mesh(new THREE.PlaneGeometry(CW - DOOR_HALF, CH), vmat);
          stub.position.set(s * (CW + DOOR_HALF) / 2, CH / 2, 0.001);
          vestibule.add(stub);
        }
        const endWall = wallFaces(CW * 2, CH, new THREE.MeshStandardMaterial({ color: room.clone().multiplyScalar(0.3).lerp(lobbyTone, 0.3), roughness: 0.95 }), { x: 0, half: DOOR_HALF, h: DOOR_H }, null);
        endWall.position.set(0, 0, L);
        endWall.rotation.y = Math.PI;
        vestibule.add(endWall);
        const endFrame = doorFrame(def.frame ?? 0x2b2119);
        endFrame.position.set(0, 0, L - 0.05);
        endFrame.rotation.y = Math.PI;
        vestibule.add(endFrame);
        vestibule.add(part(new THREE.BoxGeometry(0.5, 0.04, 0.5), 0x0c0c0c, 0, CH - 0.02, 1.6));
        const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ color: 0xfff0d8 }));
        bulb.rotation.x = Math.PI / 2;
        bulb.position.set(0, CH - 0.045, 1.6);
        vestibule.add(bulb);
        const spill = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, 3.2), new THREE.MeshBasicMaterial({ map: glowTex, color: room.clone().multiplyScalar(0.55), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
        spill.rotation.x = -Math.PI / 2;
        spill.position.set(0, 0.006, L - 0.9);
        vestibule.add(spill);
        const card = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_HALF * 4, DOOR_H * 1.6), new THREE.MeshBasicMaterial({ map: glowTex, color: room.clone().multiplyScalar(0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        card.position.set(0, DOOR_H / 2, L + 0.25);
        card.rotation.y = Math.PI;
        vestibule.add(card);
        vestibule.position.copy(slot.base);
        vestibule.rotation.y = turn;
        R.add(vestibule);
        // The room's light coming through the doorway into the hall: a dim
        // area light in the opening, so the polished floor picks up each
        // door's colour.
        const doorLight = new THREE.RectAreaLight(room, 1.6, DOOR_HALF * 2, DOOR_H);
        doorLight.position.copy(slot.base).addScaledVector(d, 0.15).setY(DOOR_H / 2);
        doorLight.lookAt(slot.base.clone().addScaledVector(d, -1).setY(DOOR_H / 2));
        R.add(doorLight);
        leaks.push({ slot, spill, card, base: spill.material.color.clone(), style: def.leakStyle, light: doorLight, power: doorLight.intensity });

        // Bumping: the vestibule's sides and the stubs at each end.
        const at = (along, across) => slot.base.clone().addScaledVector(d, along).addScaledVector(t, across);
        for (const s of [-1, 1]) {
          const p0 = at(0, s * CW);
          const p1 = at(L, s * CW);
          const q = at(L, s * DOOR_HALF);
          const r = at(0, s * DOOR_HALF);
          walls.push([p0.x, p0.z, p1.x, p1.z], [p1.x, p1.z, q.x, q.z], [r.x, r.z, p0.x, p0.z]);
        }
      }

      // A few benches down the middle.
      const blockers = [];
      // Black stone benches with a soft sheen, each with a contact shadow.
      const benchMat = new THREE.MeshStandardMaterial({ color: 0x111111, map: mottle(10, 256, 40, 30, 40, 8), roughness: 0.4 });
      const contactMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: 0.75, depthWrite: false });
      for (let z = 5.5; z < LEN - 3; z += LOBBY.spacing * 2) {
        const bench = new THREE.Group();
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.44, 1.8), benchMat);
        top.position.y = 0.22;
        bench.add(top);
        const contact = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.4), contactMat);
        contact.rotation.x = -Math.PI / 2;
        contact.position.y = 0.004;
        bench.add(contact);
        bench.position.set(0, 0, z);
        R.add(bench);
        for (const k of [-0.6, 0, 0.6]) blockers.push({ x: 0, z: z + k, r: 0.3 });
      }

      // Hundreds of small static pieces, drawn as a handful.
      mergeStatic(R.root);

      // A doorway whose room isn't built yet is closed for the moment.
      // A doorway is shut to you while its room isn't built, and the main
      // doors while they're still mostly closed.
      const barriers = () => doors.filter((door) => !regions[door.room].loaded || (door.slot.main && MAIN_DOOR.open < 0.6)).map((door) => {
        const p0 = door.center.clone().addScaledVector(door.tangent, -door.half - 0.1);
        const p1 = door.center.clone().addScaledVector(door.tangent, door.half + 0.1);
        return [p0.x, p0.z, p1.x, p1.z];
      });

      return {
        walls,
        blockers,
        barriers,
        update(t, dt, { cor }) {
          // The lamps follow you down the hall.
          const you = R.player;
          lamps.forEach((l, k) => { l.position.z = clamp(Math.round(you.z / LOBBY.spacing) * LOBBY.spacing + 2 + (k - 1) * LOBBY.spacing, 2, LEN - 2); });
          // Walking down a vestibule, the air takes on the room's colour.
          const target = cor?.room ? fogBase.clone().lerp(new THREE.Color(ROOMS[cor.room].fogColor ?? 0x0a0a0a), smooth(cor.progress, 0, 1) * 0.8) : fogBase;
          R.scene.fog.color.lerp(target, Math.min(1, dt * 3));
          R.scene.fog.density = lerp(R.scene.fog.density, cor?.room ? 0.012 + cor.progress * 0.02 : 0.012, Math.min(1, dt * 3));
          // Each room's light flickers or ripples the way its room does.
          for (const leak of leaks) {
            let k = 1;
            if (leak.style === "flicker") k = 0.75 + 0.25 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1));
            if (leak.style === "ripple") k = 0.85 + 0.15 * Math.sin(t * 2.3) * Math.sin(t * 1.3);
            if (leak.style === "bands") k = 0.6 + 0.4 * Math.max(0, Math.sin(t * 4.5)) ** 4;
            if (leak.style === "sun") k = 0.95 + 0.05 * Math.sin(t * 0.7);
            leak.spill.material.color.copy(leak.base).multiplyScalar(k);
            leak.light.intensity = leak.power * k;
          }
        },
      };
    },
    sound(A) {
      // The lobby's hush: a soft room tone.
      const tone = A.filter("lowpass", 220, 0.5);
      const g = A.gain(0.05);
      A.hiss().connect(tone).connect(g).connect(A.bus);
      return {};
    },
  };

  // The main doors swing open into the hall as you come within a few metres
  // of them (from either side) and close again behind you once you're well
  // away. Runs on its own so it works whichever region you're in.
  (function mainDoors(now, last = now) {
    requestAnimationFrame((t) => mainDoors(t, now));
    if (!MAIN || !MAIN_DOOR.leaves) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    const d = Math.hypot(me.x - MAIN.base.x, me.z - MAIN.base.z);
    const want = regions.outside?.loaded && d < 8 ? 1 : 0;
    MAIN_DOOR.open += (want - MAIN_DOOR.open) * Math.min(1, dt * (want ? 1.4 : 0.9));
    const k = smooth(MAIN_DOOR.open, 0, 1);
    // Inwards, towards the hall (-z): the left leaf turns one way, the right the other.
    for (const { hinge, s } of MAIN_DOOR.leaves) hinge.rotation.y = -s * k * 1.45;
    const sp = MAIN_DOOR.spill;
    sp.material.opacity = 0.12 + k * 0.22;
    sp.scale.y = 3.2 + k * 5;
    sp.position.z = MAIN_DOOR.spillZ - sp.scale.y / 2 + 0.4;
  })(performance.now());
