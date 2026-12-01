  // ---------- Outside ----------
  // Through the main doors at the end of the hall (Steven, 2026-11-30): open
  // country in the late afternoon. A two-lane road winds away from the
  // building through rolling hills, with mountains standing round the
  // horizon. All of it is worked out from noise as you go, in 64 m squares
  // a few hundred metres round you, with a coarse sheet of the same land out
  // to the horizon, so the road never ends. Behind you the gallery is a long
  // dark block with one door and your name over it.
  //
  // Room coordinates: the doorway is at the origin, the building is behind
  // it (z < 0) and the road heads off along +z.

  const OUT = (() => {
    // Smooth value noise from a hash: no tables, same answer every visit.
    const hash = (x, z) => {
      let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    function noise(x, z) {
      const xi = Math.floor(x);
      const zi = Math.floor(z);
      const xf = x - xi;
      const zf = z - zi;
      const u = xf * xf * (3 - 2 * xf);
      const v = zf * zf * (3 - 2 * zf);
      const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
      return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
    }
    function fbm(x, z, oct) {
      let s = 0, amp = 0.5, f = 1, n = 0;
      for (let i = 0; i < oct; i++) {
        s += amp * noise(x * f + i * 17.3, z * f - i * 9.1);
        n += amp;
        amp *= 0.5;
        f *= 2.03;
      }
      return s / n; // -1..1
    }
    // Ridges for the mountains: sharp crests, broad valleys.
    function ridged(x, z, oct) {
      let s = 0, amp = 0.5, f = 1, n = 0;
      for (let i = 0; i < oct; i++) {
        const r = 1 - Math.abs(noise(x * f - i * 5.7, z * f + i * 3.3));
        s += amp * r * r;
        n += amp;
        amp *= 0.5;
        f *= 2.1;
      }
      return s / n; // 0..1
    }

    // The road: straight out of the door across the forecourt, then winding
    // left and right and gently up and down, never too tight to drive.
    const roadX = (z) => smooth(z, 20, 110) * (28 * Math.sin(z / 180 + 0.6) + 12 * Math.sin(z / 66 + 1.7) + 4 * Math.sin(z / 31));
    const roadY = (z) => smooth(z, 25, 170) * (6 + 8 * Math.sin(z / 260 + 2.1) + 3.5 * Math.sin(z / 95 + 0.3));
    const ROAD = 3.4; // half the paved width
    const SHOULDER = 4.6; // half the width including the gravel
    const START = 15; // where the road leaves the forecourt

    // The ground's height anywhere: the road's level along it, hills rising
    // away from it on both sides, mountains far off, and level ground round
    // the building.
    function height(x, z) {
      const ry = roadY(z);
      const d = Math.abs(x - roadX(z));
      const away = smooth(d, SHOULDER + 1, 80);
      const hills = 4 + 24 * (fbm(x / 150, z / 150, 4) * 0.5 + 0.5) + 5 * fbm(x / 38 + 7, z / 38 - 3, 3);
      const m = ridged(x / 900 + 3.7, z / 900 - 5.1, 5);
      let y = ry + away * (hills + d * 0.03) + 700 * m * m * smooth(d, 110, 520);
      const bx = Math.max(Math.abs(x) - 44, 0);
      const bz = Math.max(-72 - z, z - 16, 0);
      return y * smooth(Math.hypot(bx, bz), 4, 45);
    }

    // The land's colour: dry golden grass and green, rock on the steep
    // faces, snow on the high tops.
    const C = {
      grassA: new THREE.Color(0x76854a), grassB: new THREE.Color(0xa99b5a), dark: new THREE.Color(0x4f5e35),
      rock: new THREE.Color(0x77716a), snow: new THREE.Color(0xf1f2f4), court: new THREE.Color(0x8a877f),
    };
    const tmp = new THREE.Color();
    function colourAt(x, y, z, slope, out) {
      const k = fbm(x / 70 - 11, z / 70 + 4, 3) * 0.5 + 0.5;
      out.copy(C.grassA).lerp(C.grassB, smooth(k, 0.3, 0.8));
      out.lerp(C.dark, smooth(fbm(x / 23, z / 23, 2), 0.2, 0.7) * 0.35);
      const up = y - roadY(z);
      out.lerp(C.rock, smooth(slope, 0.55, 1.1) * 0.9 + smooth(up, 120, 260) * 0.5);
      if (up > 250) out.lerp(C.snow, smooth(up, 250, 330) * (1 - smooth(slope, 0.9, 1.6)));
      return out;
    }

    return { noise, fbm, hash, roadX, roadY, height, colourAt, ROAD, SHOULDER, START, tmp };
  })();

  ROOMS.outside = {
    name: "Outside",
    short: "Outside",
    tagline: "A road through the hills",
    hint: "The road goes on as far as you walk",
    color: 0xdfe9f2,
    leak: 0xdfe9f2,
    leakStyle: "sun",
    frame: 0x111111,
    fogColor: 0xcfc3ad,
    loudness: 0.8,
    ground: "grass",
    entrance: { x: 0, z: 0, nx: 0, nz: -1 },
    spawn: { x: 0, z: 4, yaw: Math.PI, pitch: 0.02 },
    spots: { road: { name: "Down the road", x: OUT.roadX(420), z: 420, yaw: Math.PI, pitch: 0.02 } },
    build(R) {
      const { roadX, roadY, height, colourAt, ROAD, SHOULDER, START } = OUT;
      const CH = 64; // a square of land, metres
      const fine = R.Q.density >= 1;
      const RAD = fine ? 4 : R.Q.density >= 0.6 ? 3 : 2; // squares out from yours
      const SEG = fine ? 32 : R.Q.density >= 0.6 ? 24 : 16;
      const SUN = new THREE.Vector3(-0.5, 0.3, 0.81).normalize();

      R.scene.fog = new THREE.Fog(0xcfc3ad, 240, 2900);
      R.add(new THREE.HemisphereLight(0xb8cde6, 0x5d5a3c, 0.95));
      const sun = new THREE.DirectionalLight(0xffd6a6, 2.4);
      R.shadows(sun, 42, 300);
      R.add(sun, sun.target);

      // Late-afternoon sky: the sun low ahead and to the left of the road.
      const sky = new THREE.Group();
      sky.add(skyDome({ top: 0x3f6aa3, mid: 0x9fb9d3, low: 0xf1d6ae, sunDir: SUN, glow: [1.0, 0.78, 0.5], tight: 260, spread: 6, glowAmt: [1.3, 0.35] }));
      for (const [scale, color, dist] of [[650, 0xffc27a, 1300], [110, 0xfff3dc, 1290]]) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
        s.position.copy(SUN).multiplyScalar(dist);
        s.scale.setScalar(scale);
        s.renderOrder = -1;
        sky.add(s);
      }
      R.add(sky);

      // ---- The building you've just come out of ----
      const concrete = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.95 });
      const front = wallFaces(88, 16, concrete, { x: 0, half: MAIN_DOOR.half, h: MAIN_DOOR.h }, null);
      R.add(front);
      const slab = (w, h, x, y, z, ry = 0) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), concrete);
        m.position.set(x, y, z);
        m.rotation.y = ry;
        m.receiveShadow = true;
        R.add(m);
      };
      slab(72, 16, -44, 8, -36, -Math.PI / 2);
      slab(72, 16, 44, 8, -36, Math.PI / 2);
      slab(88, 16, 0, 8, -72, Math.PI);
      {
        const roof = new THREE.Mesh(new THREE.PlaneGeometry(88, 72), concrete);
        roof.rotation.x = -Math.PI / 2;
        roof.position.set(0, 16, -36);
        R.add(roof);
      }
      const frame = doorFrame(0x141414, MAIN_DOOR.half, MAIN_DOOR.h, 0.4, 0.16);
      frame.position.set(0, 0, 0.2);
      R.add(frame);
      const name = labelMesh(["Steven Guarino"], "minimal", 4.4);
      name.position.set(0, 5.7, 0.03);
      R.add(name);
      for (const s of [-1, 1]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }));
        lamp.position.set(s * 2.7, 3.1, 0.12);
        R.add(lamp);
      }
      const porch = new THREE.PointLight(0xffc98a, 6, 14, 1.6);
      porch.position.set(0, 3.4, 1.2);
      R.add(porch);
      // The forecourt: big pale paving slabs out to where the road starts.
      {
        const tex = canvasTex(256, 256, (g) => {
          const r = rng(91);
          g.fillStyle = "#86837b";
          g.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
            const v = r() * 14 - 7;
            g.fillStyle = `rgb(${136 + v}, ${132 + v}, ${124 + v})`;
            g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62);
          }
        });
        tex.repeat.set(30 / 4, 18 / 4);
        const court = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        court.rotation.x = -Math.PI / 2;
        court.position.set(0, 0.01, 9);
        court.receiveShadow = true;
        R.add(court);
      }

      // ---- Land, near and far ----
      const landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const H = (x, z) => height(x, z);

      // One square of land, with a ring of extra heights round it so its
      // normals match its neighbours' at the seams.
      function landSquare(cx, cz) {
        const n = SEG + 1;
        const step = CH / SEG;
        const w = n + 2;
        const hs = new Float32Array(w * w);
        const x0 = cx * CH;
        const z0 = cz * CH;
        for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) hs[(j + 1) * w + i + 1] = H(x0 + i * step, z0 + j * step);
        const pos = new Float32Array(n * n * 3);
        const nor = new Float32Array(n * n * 3);
        const col = new Float32Array(n * n * 3);
        const c = new THREE.Color();
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const k = j * n + i;
          const at = (a, b) => hs[(b + 1) * w + a + 1];
          const x = x0 + i * step;
          const z = z0 + j * step;
          const y = at(i, j);
          const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * step);
          const dz = (at(i, j + 1) - at(i, j - 1)) / (2 * step);
          const l = Math.hypot(dx, 1, dz);
          pos.set([x, y, z], k * 3);
          nor.set([-dx / l, 1 / l, -dz / l], k * 3);
          colourAt(x, y, z, Math.hypot(dx, dz), c);
          col.set([c.r, c.g, c.b], k * 3);
        }
        const idx = [];
        for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) {
          const a = j * n + i;
          idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
        geo.setIndex(idx);
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, landMat);
        mesh.receiveShadow = true;
        return mesh;
      }

      // The far sheet: the same land, coarse, out to the horizon. Where the
      // near squares cover it, it's sunk out of the way underneath them.
      const FAR = { size: 5600, seg: fine ? 120 : 84 };
      let farMesh = null;
      function farSheet(cx, cz) {
        const n = FAR.seg + 1;
        const step = FAR.size / FAR.seg;
        const ox = (cx + 0.5) * CH - FAR.size / 2;
        const oz = (cz + 0.5) * CH - FAR.size / 2;
        const inner = (RAD + 0.5) * CH - step - 4;
        const pos = new Float32Array(n * n * 3);
        const col = new Float32Array(n * n * 3);
        const c = new THREE.Color();
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const x = ox + i * step;
          const z = oz + j * step;
          let y = H(x, z);
          const k = (j * n + i) * 3;
          const dx = (H(x + step, z) - y) / step;
          colourAt(x, y, z, Math.abs(dx) * 1.2, c);
          // A little under the real ground everywhere, so near land that
          // overlaps it always wins; well under where the near land is.
          y -= Math.max(Math.abs(x - (cx + 0.5) * CH), Math.abs(z - (cz + 0.5) * CH)) < inner ? 40 : 6;
          pos.set([x, y, z], k);
          col.set([c.r, c.g, c.b], k);
        }
        const idx = [];
        for (let j = 0; j < FAR.seg; j++) for (let i = 0; i < FAR.seg; i++) {
          const a = j * n + i;
          idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        if (farMesh) { farMesh.geometry.dispose(); farMesh.geometry = geo; }
        else { farMesh = new THREE.Mesh(geo, landMat); R.add(farMesh); }
      }

      // ---- The road ----
      // Paint across its width: gravel, a white edge line, asphalt, a dashed
      // yellow centre line, and the same again on the other side. One repeat
      // is 12 m along.
      const roadTex = canvasTex(128, 512, (g, w, h) => {
        const r = rng(57);
        const u = (m) => (m / (SHOULDER * 2)) * w; // metres across -> pixels
        g.fillStyle = "#8b8273";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          g.fillStyle = `rgba(${60 + r() * 80}, ${55 + r() * 70}, ${50 + r() * 60}, 0.5)`;
          g.fillRect(r() * w, r() * h, 1.5, 1.5);
        }
        g.fillStyle = "#3d3c3b";
        g.fillRect(u(SHOULDER - ROAD), 0, u(ROAD * 2), h);
        for (let i = 0; i < 1400; i++) {
          g.fillStyle = `rgba(${r() < 0.5 ? 20 : 95}, ${r() < 0.5 ? 20 : 92}, 90, ${0.15 + r() * 0.2})`;
          g.fillRect(u(SHOULDER - ROAD) + r() * u(ROAD * 2), r() * h, 1.2, 1.2);
        }
        g.fillStyle = "#e9e6dc";
        g.fillRect(u(SHOULDER - ROAD + 0.12), 0, u(0.14), h);
        g.fillRect(u(SHOULDER + ROAD - 0.26), 0, u(0.14), h);
        g.fillStyle = "#e0b43c";
        g.fillRect(u(SHOULDER - 0.07), 0, u(0.14), h / 2);
      }, { repeat: true });
      roadTex.wrapS = THREE.ClampToEdgeWrapping;
      const roadMat = new THREE.MeshLambertMaterial({ map: roadTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const postGeo = new THREE.BoxGeometry(0.1, 1.0, 0.1).translate(0, 0.5, 0);
      const postMat = new THREE.MeshLambertMaterial({ color: 0xe8e6e0 });
      const reflGeo = new THREE.BoxGeometry(0.11, 0.14, 0.03).translate(0, 0.86, 0);
      const reflMat = new THREE.MeshBasicMaterial({ color: 0xffa640, toneMapped: false });
      const slope = (z) => (roadX(z + 0.5) - roadX(z - 0.5));
      function roadPiece(sz) {
        const z0 = Math.max(sz * CH, START);
        const z1 = (sz + 1) * CH;
        if (z1 <= z0) return null;
        const g = new THREE.Group();
        const steps = Math.ceil((z1 - z0) / 2);
        const pos = [];
        const uv = [];
        const idx = [];
        let along = 0;
        let last = null;
        for (let k = 0; k <= steps; k++) {
          const z = z0 + ((z1 - z0) * k) / steps;
          const x = roadX(z);
          const y = roadY(z) + 0.04;
          const s = slope(z);
          const l = Math.hypot(1, s);
          const nx = 1 / l;
          const nz = -s / l;
          if (last) along += Math.hypot(x - last.x, z - last.z);
          last = { x, z };
          const v = (z0 + along) / 12; // continuous across pieces, near enough
          pos.push(x - nx * SHOULDER, y, z - nz * SHOULDER, x + nx * SHOULDER, y, z + nz * SHOULDER);
          uv.push(0, v, 1, v);
          if (k) {
            const a = (k - 1) * 2;
            idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        const strip = new THREE.Mesh(geo, roadMat);
        strip.receiveShadow = true;
        g.add(strip);
        // White marker posts every 40 m on both sides, amber reflectors.
        const spots = [];
        for (let z = Math.ceil(z0 / 40) * 40; z < z1; z += 40) {
          const s = slope(z);
          const l = Math.hypot(1, s);
          for (const side of [-1, 1]) spots.push([roadX(z) + (side * (SHOULDER + 0.4)) / l, z - (side * (SHOULDER + 0.4) * s) / l, roadY(z)]);
        }
        if (spots.length) {
          const posts = new THREE.InstancedMesh(postGeo, postMat, spots.length);
          const refl = new THREE.InstancedMesh(reflGeo, reflMat, spots.length);
          const m = new THREE.Matrix4();
          spots.forEach(([x, z, y], i) => {
            m.makeRotationY(Math.atan2(slope(z), 1)).setPosition(x, y, z);
            posts.setMatrixAt(i, m);
            refl.setMatrixAt(i, m);
          });
          posts.castShadow = true;
          g.add(posts, refl);
        }
        return g;
      }

      // ---- Trees ----
      // Pines mostly, some round broadleaves, kept back from the road and
      // off the steepest ground and the high tops.
      const pineGeo = new THREE.ConeGeometry(1.6, 6.5, 7).translate(0, 5.2, 0);
      const broadGeo = new THREE.IcosahedronGeometry(2.4, 0).scale(1, 0.85, 1).translate(0, 4.4, 0);
      const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 2.4, 6).translate(0, 1.2, 0);
      const crownMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a3a2c });
      const pineCol = [0x2f4a2c, 0x35512e, 0x2b4430].map((c) => new THREE.Color(c));
      const broadCol = [0x5e6e34, 0x6f7a3a, 0x7d7a3e].map((c) => new THREE.Color(c));
      function treesFor(cx, cz) {
        const r = rng((cx * 73856093) ^ (cz * 19349663));
        const tries = R.density(46);
        const pines = [];
        const broads = [];
        const block = [];
        for (let i = 0; i < tries; i++) {
          const x = cx * CH + r() * CH;
          const z = cz * CH + r() * CH;
          if (Math.abs(x - roadX(z)) < SHOULDER + 5) continue;
          if (Math.abs(x) < 50 && z > -80 && z < 22) continue; // the building and its forecourt
          const y = height(x, z);
          const up = y - roadY(z);
          if (up > 190) continue;
          const s = Math.hypot(height(x + 2, z) - y, height(x, z + 2) - y) / 2;
          if (s > 0.75) continue;
          // Thicker in the hollows, thin on the open slopes.
          if (OUT.fbm(x / 90 + 2, z / 90, 2) < -0.15 && r() < 0.7) continue;
          const sc = 0.7 + r() * 0.7;
          (r() < 0.75 ? pines : broads).push([x, y - 0.1, z, sc, r() * 6.3, r()]);
          block.push({ x, z, r: 0.3 * sc });
        }
        const g = new THREE.Group();
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const v = new THREE.Vector3();
        const all = pines.concat(broads);
        if (all.length) {
          const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, all.length);
          all.forEach(([x, y, z, sc, a], i) => trunks.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, a), new THREE.Vector3(sc, sc, sc))));
          trunks.castShadow = true;
          g.add(trunks);
        }
        for (const [list, geo, cols] of [[pines, pineGeo, pineCol], [broads, broadGeo, broadCol]]) {
          if (!list.length) continue;
          const crowns = new THREE.InstancedMesh(geo, crownMat, list.length);
          list.forEach(([x, y, z, sc, a, t], i) => {
            crowns.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, a), new THREE.Vector3(sc, sc * (0.9 + t * 0.3), sc)));
            crowns.setColorAt(i, cols[Math.floor(t * cols.length) % cols.length]);
          });
          crowns.castShadow = true;
          crowns.receiveShadow = true;
          g.add(crowns);
        }
        return { group: g, block };
      }

      // ---- Keeping the land built round you ----
      const squares = new Map(); // "cx,cz" -> { group, block }
      const roads = new Map(); // sz -> group
      let centre = null;
      let queue = [];
      let farFor = null;
      const keyOf = (i, j) => `${i},${j}`;
      function addSquare(i, j) {
        const g = new THREE.Group();
        g.add(landSquare(i, j));
        const t = treesFor(i, j);
        g.add(t.group);
        R.add(g);
        squares.set(keyOf(i, j), { group: g, block: t.block, i, j });
      }
      function addRoad(sz) {
        const g = roadPiece(sz);
        if (g) R.add(g);
        roads.set(sz, g);
      }
      const drop = (g) => {
        if (!g) return;
        g.parent?.remove(g);
        g.traverse((o) => {
          if (o.isInstancedMesh) o.dispose();
          else if (o.isMesh && o.geometry !== pineGeo && o.geometry !== broadGeo && o.geometry !== trunkGeo && o.geometry !== postGeo && o.geometry !== reflGeo) o.geometry.dispose();
        });
      };
      // Plan what to build for the square you're standing in: nearest first.
      function replan(ci, cj) {
        centre = { i: ci, j: cj };
        for (const [k, s] of squares) if (Math.max(Math.abs(s.i - ci), Math.abs(s.j - cj)) > RAD + 1) { drop(s.group); squares.delete(k); }
        for (const [sz, g] of roads) if (Math.abs(sz - cj) > RAD + 1) { drop(g); roads.delete(sz); }
        queue = [];
        for (let j = cj - RAD; j <= cj + RAD; j++) {
          if (!roads.has(j)) queue.push({ road: j, d: Math.abs(j - cj) - 0.5 });
          for (let i = ci - RAD; i <= ci + RAD; i++) if (!squares.has(keyOf(i, j))) queue.push({ i, j, d: Math.max(Math.abs(i - ci), Math.abs(j - cj)) });
        }
        queue.sort((a, b) => a.d - b.d);
      }
      function work(n) {
        while (n-- > 0 && queue.length) {
          const job = queue.shift();
          if (job.road !== undefined) { if (!roads.has(job.road)) addRoad(job.road); }
          else if (!squares.has(keyOf(job.i, job.j))) addSquare(job.i, job.j);
        }
      }
      // To start: the squares round the door and the horizon, all at once.
      {
        const sp = ROOMS.outside.spawn;
        replan(Math.floor(sp.x / CH), Math.floor(sp.z / CH));
        work(fine ? 12 : 8);
        farSheet(centre.i, centre.j);
        farFor = `${centre.i},${centre.j}`;
      }

      // The wind: a steady blow with gusts, for the sound.
      const wind = { gust: 0, next: 4, start: -10, len: 3 };
      let blockAt = -1;
      const api = {
        floor: (x, z) => {
          if (z > -0.5 && z < 18 && Math.abs(x) < 15) return 0; // the forecourt
          return height(x, z);
        },
        ground: (x, z) => {
          if (z > -0.5 && z < 18 && Math.abs(x) < 15) return "concrete";
          const d = Math.abs(x - roadX(z));
          return z > START && d < ROAD ? "concrete" : z > START && d < SHOULDER ? "gravel" : "grass";
        },
        walls: [[-44, 0, -MAIN_DOOR.half - 0.05, 0], [MAIN_DOOR.half + 0.05, 0, 44, 0], [-44, 0, -44, -72], [44, 0, 44, -72], [-44, -72, 44, -72]],
        blockers: [],
        wind,
        update(t, dt) {
          sky.position.copy(R.camLocal);
          const p = R.player;
          const ci = Math.floor(p.x / CH);
          const cj = Math.floor(p.z / CH);
          if (!centre || ci !== centre.i || cj !== centre.j) replan(ci, cj);
          work(fine ? 2 : 1);
          // The horizon sheet catches up once the near land is done.
          const want = `${ci},${cj}`;
          if (!queue.length && farFor !== want) { farSheet(ci, cj); farFor = want; }
          // The sun's shadows follow you.
          sun.target.position.set(p.x, height(p.x, p.z), p.z);
          sun.position.copy(sun.target.position).addScaledVector(SUN, 140);
          // Trunks near you are things to bump into.
          if (t - blockAt > 0.5) {
            blockAt = t;
            const near = [];
            for (const s of squares.values()) {
              if (Math.abs((s.i + 0.5) * CH - p.x) > CH || Math.abs((s.j + 0.5) * CH - p.z) > CH) continue;
              for (const b of s.block) if (Math.abs(b.x - p.x) < 30 && Math.abs(b.z - p.z) < 30) near.push(b);
            }
            api.blockers = near;
          }
          if (t > wind.next) {
            wind.start = t;
            wind.len = 2 + Math.random() * 3;
            wind.next = t + 4 + Math.random() * 6;
          }
          const g = t - wind.start;
          const gust = g < wind.len ? Math.sin((g / wind.len) * Math.PI) : 0;
          wind.gust += (gust - wind.gust) * Math.min(1, dt * 3);
        },
      };
      return api;
    },
    sound(A, R, api) {
      // Wind over open country rising in the gusts, a rustle in the trees,
      // and birds now and then, off to one side or the other.
      const windTone = A.filter("lowpass", 420, 0.5);
      const windAmp = A.gain(0.08);
      A.hiss().connect(windTone).connect(windAmp).connect(A.bus);
      const rustle = A.filter("highpass", 2400, 0.7);
      const rustleAmp = A.gain(0.008);
      A.hiss().connect(rustle).connect(rustleAmp).connect(A.bus);
      const bird = A.osc("sine", 3200);
      const birdAmp = A.gain(0);
      const birdPan = A.placed(20, 6, 30, 15, 1);
      bird.connect(birdAmp).connect(birdPan);
      const chirp = (when, f) => {
        bird.frequency.setValueAtTime(f, when);
        bird.frequency.exponentialRampToValueAtTime(f * 1.35, when + 0.07);
        birdAmp.gain.setValueAtTime(0, when);
        birdAmp.gain.linearRampToValueAtTime(0.05, when + 0.015);
        birdAmp.gain.linearRampToValueAtTime(0, when + 0.08);
      };
      let next = A.ctx.currentTime + 3;
      A.extras.push((until) => {
        next = Math.max(next, A.ctx.currentTime);
        while (next < until) {
          const p = R.player;
          A.move(birdPan, p.x + (A.chance() - 0.5) * 60, 5 + A.chance() * 6, p.z + (A.chance() - 0.5) * 60);
          const f = 2600 + A.chance() * 1600;
          const n = 2 + Math.floor(A.chance() * 4);
          for (let i = 0; i < n; i++) chirp(next + i * 0.13, f * (1 + (i % 2) * 0.08));
          next += 3 + A.chance() * 7;
        }
      });
      return {
        update() {
          const g = api.wind.gust;
          const now = A.ctx.currentTime;
          windAmp.gain.setTargetAtTime(0.06 + g * 0.2, now, 0.3);
          windTone.frequency.setTargetAtTime(340 + g * 420, now, 0.3);
          rustleAmp.gain.setTargetAtTime(0.005 + g * 0.022, now, 0.25);
        },
      };
    },
  };
