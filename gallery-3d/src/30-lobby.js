  // ---------- Shared building pieces for rooms ----------

  // Sky City altitude in metres (shared by both default and ?city=gemini;
  // tune freely between 12000 and 25000).
  const CITY_ALT = 18000;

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

  // Merge everything static under `group` into one mesh per material.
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

  const LOWER = {
    y: -6,
    notchX: -16.9,
    stair: { x0: -18.45, x1: -17.05, z0: 9.7, z1: 23 },
    terrace: { x0: -21.5, x1: -14.2, z0: 10.5, z1: 38 },
    gallery: { x0: -14.2, x1: -5, z0: 14, z1: 34 },
  };

  // ---------- The land round the building ----------
  const TER = (() => {
    const hash = (x, z) => {
      let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const vnoise = (x, z) => {
      const xi = Math.floor(x);
      const zi = Math.floor(z);
      const fx = x - xi;
      const fz = z - zi;
      const u = fx * fx * (3 - 2 * fx);
      const v = fz * fz * (3 - 2 * fz);
      const a = hash(xi, zi);
      const b = hash(xi + 1, zi);
      const c = hash(xi, zi + 1);
      const d = hash(xi + 1, zi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    const fbm = (x, z, oct = 5) => {
      let s = 0, a = 0.5, f = 1;
      for (let i = 0; i < oct; i++) { s += a * vnoise(x * f + i * 17.3, z * f - i * 9.1); f *= 2.03; a *= 0.5; }
      return s;
    };
    const ridged = (x, z) => {
      let s = 0, a = 0.55, f = 1;
      for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(vnoise(x * f + i * 7.7, z * f + i * 3.3) * 2 - 1); s += a * n * n; f *= 2.1; a *= 0.48; }
      return s;
    };
    const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const PADS = [[-14, 15, 9, 58], [-12.5, 17, -16, 10]];
    function padDist(x, z) {
      let best = 1e9;
      for (const [x0, x1, z0, z1] of PADS) {
        const dx = Math.max(x0 - x, 0, x - x1);
        const dz = Math.max(z0 - z, 0, z - z1);
        best = Math.min(best, Math.hypot(dx, dz));
      }
      return best;
    }
    const LAKE = -900;
    function raw(x, z) {
      let h;
      if (x > -13) {
        const u = Math.max(0, x - 15);
        h = u * 0.15 + Math.max(0, u - 140) * 0.2;
      } else {
        const u = -x - 13;
        const t = Math.min(1, u / 24);
        h = -36 * (1 - (1 - t) ** 3) - Math.max(0, u - 24) * 0.17;
        const s = sstep(55, 560, u);
        h -= 800 * s + (fbm(x / 70 + 8, z / 70, 3) - 0.5) * 110 * s * (1 - s) * 4;
        h = Math.max(h, LAKE - 1.5 + (fbm(x / 150, z / 150, 3) - 0.5) * 7);
        h += Math.max(0, u - 1250) * 0.12;
      }
      const dz = z - 22;
      h -= Math.max(0, Math.abs(dz) - 120) * 0.09;
      const r = Math.hypot(x, dz);
      const amp = 3 + Math.min(1, r / 260) * 24;
      h += (fbm(x / 120 + 3.1, z / 120 - 1.7, 4) - 0.5) * amp * 2;
      h += (fbm(x / 21, z / 21, 3) - 0.5) * (1.4 + Math.min(1, r / 120) * 3);
      const e = ((x + 760) / 270) ** 2 + ((z - 80) / 640) ** 2 + (fbm(x / 140, z / 140, 3) - 0.5) * 0.9;
      if (e < 1.3) h = lerp(h, LAKE - 9, sstep(1.3, 0.6, e));
      const m = sstep(1300, 2900, r);
      if (m > 0) h += m * (ridged(x / 850, z / 850) * 700 + 60);
      return h;
    }
    const T = LOWER.terrace;
    const G = LOWER.gallery;
    const notched = (x, z) => (x > LOWER.notchX && x < G.x0 && z > T.z0 - 0.05 && z < T.z1 + 0.05) || (x >= G.x0 && x < G.x1 + 0.2 && z > G.z0 - 0.2 && z < G.z1 + 0.2);
    const NOTCH_X = [LOWER.notchX, G.x0, G.x1 + 0.2].flatMap((e) => [e - 0.05, e + 0.05]);
    const NOTCH_Z = [T.z0 - 0.05, T.z1 + 0.05, G.z0 - 0.2, G.z1 + 0.2].flatMap((e) => [e - 0.05, e + 0.05]);
    function height(x, z) {
      const h = raw(x, z);
      const d = padDist(x, z);
      const out = lerp(0, h, sstep(0, x < -12 ? 2.5 : 12, d));
      return notched(x, z) ? Math.min(out, LOWER.y - 0.5) : out;
    }
    return { height, raw, padDist, fbm, vnoise, hash, ridged, LAKE, NOTCH_X, NOTCH_Z };
  })();

  const HANG = {
    west: [["DSC06067"], ["?", "?"], ["Cruise-6"], ["?"], ["3", "?"], ["5-alt", "?", "?"]],
    east: [["?"], ["Cruise-5"], ["?", "?"], ["DSC05238"], ["2"], ["?", "?tall", "?"]],
    far: [["DSC05752"], ["?tall"]],
  };

  ROOMS.lobby = {
    name: "The Lobby",
    tagline: "Every room starts here",
    color: 0xe7c27d,
    fogColor: 0x6d7480,
    loudness: 1.5,
    ground: "wood",
    spawn: { x: 0, z: 0.6, yaw: Math.PI, pitch: -0.03 },
    spots: {
      deck: { x: -15, z: 5, yaw: Math.PI / 2, pitch: -0.08 },
      hill: { x: 40, z: -20, yaw: -2.2, pitch: -0.02 },
      roof: { x: 10.6, z: 20, y: 5, yaw: Math.PI, pitch: -0.05 },
      lookout: { x: -19, z: 31, y: 5, yaw: Math.PI / 2, pitch: -0.1 },
      lander: { x: 1.2, z: -28.2, yaw: 0.35 + Math.PI, pitch: 0.14 },
      catwalk: { x: 0, z: 27.6, y: 10, yaw: Math.PI, pitch: -0.6 },
      lower: { x: -8, z: 24, y: -6, yaw: Math.PI / 2, pitch: -0.04 },
      terrace: { x: -19, z: 30, y: -6, yaw: Math.PI / 2 + 0.3, pitch: -0.05 },
    },
    build(R) {
      const W = LOBBY.half;
      const H = LOBBY.height;
      const LEN = LOBBY.length;
      const Z0 = -1;
      const FOYER = 10;
      const scene = R.scene;
      scene.userData.toneMapping = THREE.ACESFilmicToneMapping;
      scene.userData.exposure = 1;
      scene.fog = new THREE.FogExp2(0x9aa4b0, 0.0002);
      const fogBase = new THREE.Color();

      // ---------- Materials ----------
      const mottle = (seed, size, base, spread, blobs, grain, srgb = true) => canvasTex(size, size, (g, w, h) => {
        const r = rng(seed);
        g.fillStyle = `rgb(${base},${base},${base})`;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < blobs; i++) {
          const x = r() * w, y = r() * h, rad = (0.04 + r() * 0.18) * w;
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
      const boards = (seed, base, n = 8) => canvasTex(512, 512, (g) => {
        const r = rng(seed);
        for (let i = 0; i < n; i++) {
          const v = (r() - 0.5) * 26;
          g.fillStyle = `rgb(${base[0] + v}, ${base[1] + v * 0.8}, ${base[2] + v * 0.6})`;
          g.fillRect((i * 512) / n, 0, 512 / n, 512);
          for (let k = 0; k < 30; k++) {
            g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`;
            g.fillRect((i * 512) / n + r() * (512 / n), 0, 1 + r() * 2, 512);
          }
          g.fillStyle = "rgba(0,0,0,0.5)";
          g.fillRect((i * 512) / n, 0, 3, 512);
        }
      });
      const concreteTex = mottle(21, 512, 175, 40, 80, 14);
      const M = {
        concrete: new THREE.MeshStandardMaterial({ color: 0xffffff, map: concreteTex, roughness: 0.88 }),
        plaster: new THREE.MeshStandardMaterial({ color: 0xffffff, map: mottle(9, 512, 232, 10, 90, 6), roughness: 0.94 }),
        ceiling: new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 1 }),
        timber: new THREE.MeshStandardMaterial({ color: 0xffffff, map: boards(5, [120, 82, 52]), roughness: 0.74 }),
        glulam: new THREE.MeshStandardMaterial({ color: 0xd8b48a, roughness: 0.6 }),
        steel: new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.42, metalness: 0.65 }),
        glass: WX.rainOnGlass(new THREE.MeshStandardMaterial({ color: 0xa9c0c8, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.6 })),
        greenRoof: new THREE.MeshStandardMaterial({ color: 0xffffff, map: mottle(31, 256, 120, 70, 60, 30), roughness: 1 }),
        paving: new THREE.MeshStandardMaterial({ color: 0xffffff, map: canvasTex(512, 512, (g) => {
          const r = rng(41);
          for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
            const v = 150 + (r() - 0.5) * 24;
            g.fillStyle = `rgb(${v},${v - 3},${v - 8})`;
            g.fillRect(x * 256, y * 128, 256, 128);
            g.fillStyle = "rgba(0,0,0,0.35)";
            g.fillRect(x * 256, y * 128, 256, 3);
            g.fillRect(x * 256, y * 128, 3, 128);
          }
        }), roughness: 0.9 }),
      };
      M.greenRoof.color.set(0x7d8f4e);
      const floorTex = boardsTexture(13, [92, 66, 44]);
      const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: floorTex, roughnessMap: mottle(8, 512, 110, 90, 60, 20, false), roughness: 0.62 });
      M.deck = new THREE.MeshStandardMaterial({ color: 0xffffff, map: boards(17, [110, 88, 66], 10), roughness: 0.85 });
      M.deck.map.rotation = Math.PI / 2;
      const slotMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.12, metalness: 0.3, emissive: 0xffc27a, emissiveIntensity: 0 });
      const wetMats = [M.concrete, M.paving, M.deck, M.timber, M.greenRoof, M.steel];
      for (const m of wetMats) m.userData.dryRough = m.roughness;
      WX.puddles(M.paving, { key: "pavePuddles" });
      WX.puddles(M.deck, { scale: 0.45, key: "deckPuddles" });

      const slab = (x0, x1, y0, y1, z0, z1, material, uv = 0) => {
        const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
        if (uv) scaleUV(g, Math.max(x1 - x0, z1 - z0) / uv, (y1 - y0) / uv);
        const m = new THREE.Mesh(g, material);
        m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        m.castShadow = material !== M.glass;
        m.receiveShadow = true;
        R.add(m);
        return m;
      };
      const panel = (w, h, material, x, y, z, ry = 0, rx = 0, uv = 0) => {
        const g = new THREE.PlaneGeometry(w, h);
        if (uv) scaleUV(g, w / uv, h / uv);
        const m = new THREE.Mesh(g, material);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, 0, "YXZ");
        m.receiveShadow = true;
        m.castShadow = material !== M.glass;
        R.add(m);
        return m;
      };
      const outBench = (x0, x1, y, z0, z1) => {
        slab(x0, x1, y + 0.36, y + 0.44, z0, z1, M.glulam);
        const n = Math.max(2, Math.round((z1 - z0) / 1.8) + 1);
        for (let i = 0; i < n; i++) {
          const zz = z0 + 0.25 + ((z1 - z0 - 0.5) * i) / (n - 1);
          slab(x0 + 0.05, x1 - 0.05, y, y + 0.36, zz - 0.025, zz + 0.025, M.steel);
        }
      };

      // ---------- Sky and light ----------
      const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), WX.skyMat);
      sky.frustumCulled = false;
      sky.renderOrder = -10;
      scene.add(sky);
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), WX.skyMat));
      const pmrem = new THREE.PMREMGenerator(renderer);
      let envRT = null, envKey = "", envAt = -1;

      const CENTER = new THREE.Vector3(-2, 0, 24);
      const sun = new THREE.DirectionalLight(0xffffff, 3);
      sun.target.position.copy(CENTER);
      scene.add(sun, sun.target);
      let sunCity = false;
      if (Q.shadow) {
        sun.castShadow = true;
        sun.shadow.mapSize.set(Q.shadow * 2, Q.shadow * 2);
        Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 600 });
        sun.shadow.normalBias = 0.05;
        sun.shadow.bias = -0.0003;
      }
      const hemi = new THREE.HemisphereLight(0xbcd2ef, 0x4f4a3e, 0.9);
      scene.add(hemi);
      const SKY_X = 3, SKY_Z0 = 0.75, SKY_Z1 = LEN - 1.25;
      const skyLight = new THREE.RectAreaLight(0xdde8f5, 3, SKY_X * 2, SKY_Z1 - SKY_Z0);
      skyLight.position.set(0, H - 0.05, (SKY_Z0 + SKY_Z1) / 2);
      skyLight.rotation.x = -Math.PI / 2;
      R.add(skyLight);
      const lamps = [0, 1, 2, 3].map(() => {
        const l = new THREE.PointLight(0xffc98a, 0, 16, 1.6);
        R.add(l);
        return l;
      });

      // ---------- The land ----------
      const axis = (lo, hi, c, fine, coarse, ramp) => {
        const out = [];
        for (let p = c; p > lo; p -= fine + (coarse - fine) * Math.min(1, Math.abs(p - c) / ramp)) out.unshift(p);
        for (let p = c + fine; p < hi; p += fine + (coarse - fine) * Math.min(1, Math.abs(p - c) / ramp)) out.push(p);
        out.unshift(lo);
        out.push(hi);
        return out;
      };
      const tmpC = new THREE.Color();
      const colGrass = [new THREE.Color(0x4f6b2e), new THREE.Color(0x67803a), new THREE.Color(0x7d8a45)];
      const colRock = new THREE.Color(0x6e6a63);
      const colRockDark = new THREE.Color(0x4f4b46);
      const colShore = new THREE.Color(0x8f8462);
      const colBed = new THREE.Color(0x2d3a2c);
      const colSnow = new THREE.Color(0xe9edf2);
      const colForest = new THREE.Color(0x3b5226);
      function faceColor(x, y, z, ny) {
        const n1 = TER.fbm(x / 60, z / 60, 2);
        const slope = 1 - ny;
        if (y < TER.LAKE - 0.6) return tmpC.copy(colBed);
        if (y < TER.LAKE + 1.4) return tmpC.copy(colShore).multiplyScalar(0.9 + n1 * 0.2);
        if (y > 430 + n1 * 140 && slope < 0.55) return tmpC.copy(colSnow);
        if (slope > 0.42) return tmpC.copy(n1 > 0.5 ? colRock : colRockDark).multiplyScalar(0.85 + TER.hash(x * 7, z * 7) * 0.3);
        const forest = TER.fbm(x / 90 + 40, z / 90, 3);
        tmpC.copy(colGrass[0]).lerp(colGrass[1], n1).lerp(colGrass[2], Math.max(0, (y - 60) / 300));
        if (forest > 0.52) tmpC.lerp(colForest, Math.min(1, (forest - 0.52) * 5));
        if (y > 250) tmpC.lerp(colRock, Math.min(1, (y - 250) / 200));
        return tmpC.multiplyScalar(0.92 + TER.hash(x * 3.1, z * 5.7) * 0.16);
      }
      function terrainGeo(xs, zs, sink) {
        const nx = xs.length, nz = zs.length;
        const hs = new Float32Array(nx * nz);
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hs[j * nx + i] = TER.height(xs[i], zs[j]) - (sink ? sink(xs[i], zs[j]) : 0);
        const tris = (nx - 1) * (nz - 1) * 2;
        const pos = new Float32Array(tris * 9), col = new Float32Array(tris * 9);
        let o = 0;
        const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
        const tri = (i0, j0, i1, j1, i2, j2) => {
          a.set(xs[i0], hs[j0 * nx + i0], zs[j0]);
          b.set(xs[i1], hs[j1 * nx + i1], zs[j1]);
          c.set(xs[i2], hs[j2 * nx + i2], zs[j2]);
          e1.subVectors(b, a); e2.subVectors(c, a);
          const ny = Math.abs(e1.cross(e2).normalize().y);
          const fc = faceColor((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3, ny);
          for (const v of [a, b, c]) {
            pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z;
            col[o] = fc.r; col[o + 1] = fc.g; col[o + 2] = fc.b;
            o += 3;
          }
        };
        for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
          if ((i + j) & 1) { tri(i, j, i, j + 1, i + 1, j); tri(i + 1, j, i, j + 1, i + 1, j + 1); }
          else { tri(i, j, i, j + 1, i + 1, j + 1); tri(i, j, i + 1, j + 1, i + 1, j); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        g.computeVertexNormals();
        return g;
      }
      const landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const NEAR = { x0: -720, x1: 320, z0: -420, z1: 470 };
      const withLines = (arr, extra) => [...new Set([...arr, ...extra])].sort((p, q) => p - q);
      const near = new THREE.Mesh(terrainGeo(withLines(axis(NEAR.x0, NEAR.x1, -4, 1.6 * 1.6, 7, 230), TER.NOTCH_X), withLines(axis(NEAR.z0, NEAR.z1, 24, 1.6 * 1.6, 7, 230), TER.NOTCH_Z), (x, z) => (TER.padDist(x, z) < 0.5 ? 0.3 : 0)), landMat);
      near.receiveShadow = true;
      R.add(near);
      const farXs = [], farZs = [];
      for (let x = -4400; x <= 3800; x += 58) farXs.push(x);
      for (let z = -4200; z <= 4300; z += 58) farZs.push(z);
      const inNear = (x, z, m) => x > NEAR.x0 + m && x < NEAR.x1 - m && z > NEAR.z0 + m && z < NEAR.z1 - m;
      const far = new THREE.Mesh(terrainGeo(farXs, farZs, (x, z) => (inNear(x, z, 60) ? 30 : 0)), landMat);
      R.add(far);

      // ---------- Far Layer & Curved Earth Layer ----------
      // Layer order:
      //   -10   : sky
      //   -9.5  : earth (0..560 km, shrunk 128x) -> earthClearer (-9.2) grabs depth & clears
      //   -9.0  : horizon ranges (3.5..42 km, shrunk 16x, outer edge fades cleanly into earth)
      //   -8.7  : far Sky City (when > 4 km away, shrunk 16x)
      //   -8.5  : dragon (shrunk 16x)
      //   -8.0  : clearer grabs 16x depth & clears -> 1x near world paints on top
      const FAR_K = { value: 16 };
      const farLayer = (m, key, kU = FAR_K, fadeOuter = false) => {
        m.onBeforeCompile = (sh) => {
          sh.uniforms.uFarK = kU;
          const v = "varying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;\nuniform float uFarK;";
          sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${v}`).replace("#include <project_vertex>", `
            vec4 hzL = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              hzL = instanceMatrix * hzL;
            #endif
            vec3 hzW = (modelMatrix * hzL).xyz;
            vHzD = distance(hzW, cameraPosition);
            vHzY = hzW.y;
            vHzXZ = hzW.xz;
            vec4 mvPosition = viewMatrix * vec4(cameraPosition + (hzW - cameraPosition) / uFarK, 1.0);
            gl_Position = projectionMatrix * mvPosition;`);
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;`).replace("#include <fog_fragment>", `
            #ifdef FOG_EXP2
              float hzK = 1.0 - exp(-fogDensity * vHzD * 0.95 * exp(-max(0.0, vHzY + 300.0) / 3200.0));
              gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hzK);
              gl_FragColor.a = 1.0 - smoothstep(0.7, 0.97, hzK);
            #endif
            ${fadeOuter ? "gl_FragColor.a *= 1.0 - smoothstep(36500.0, 41500.0, length(vHzXZ - vec2(0.0, 22.0)));" : ""}`);
        };
        m.customProgramCacheKey = () => key;
        m.blending = THREE.CustomBlending;
        m.blendSrc = THREE.SrcAlphaFactor;
        m.blendDst = THREE.OneMinusSrcAlphaFactor;
        return m;
      };

      const HZ = { r0: 3500, r1: 42000, rings: Q.density >= 1 ? 120 : 84, segs: Q.density >= 1 ? 768 : 448, k: 16 };
      const hzHeight = (x, z) => {
        const r = Math.hypot(x, z - 22);
        const edge = TER.raw(clamp(x, -4400, 3800), clamp(z, -4200, 4300));
        let h = lerp(edge, -300 + (TER.fbm(x / 2600, z / 2600, 3) - 0.5) * 700, smooth(r, 4200, 9000));
        const west = 1 + 0.5 * Math.max(0, -x / (r || 1));
        const big = Math.pow(TER.ridged(x / 5200 + 5.3, z / 5200 - 2.1), 1.5);
        h += smooth(r, 4800, 13000) * (big * 3600 * west + 150);
        h += smooth(r, 4500, 9000) * (Math.pow(TER.ridged(x / 1150 - 3.7, z / 1150 + 8.2), 2) * 520 - 120) * (0.35 + Math.min(1, big * 1.6));
        return h - (r * r) / (2 * 6.37e6 * 1.17);
      };

      // Curved procedural Earth reaching 560 km (covers the ~480 km horizon at 18 km
      // and ~564 km at 25 km): 1 draw call, continents, mountain chains, lakes,
      // winding rivers, faint night town lights, and aerial-perspective blue haze.
      const earthU = {
        uEarthK: { value: 128 },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uSunCol: { value: new THREE.Color(1, 1, 1) },
        uHemiCol: { value: new THREE.Color(0.4, 0.5, 0.7) },
        uLimbCol: { value: new THREE.Color(0.35, 0.62, 0.96) },
        uFogCol: { value: new THREE.Color(0.6, 0.68, 0.78) },
        uNight: { value: 0 },
        uAlt: WX.U.alt,
        uWeatherHere: { value: 1 },
      };
      const earth = (() => {
        const RE = 6371000;
        // Radial rings: valley cap -> horizon handoff (38..42 km) -> logarithmic planetary horizon (42..560 km)
        const rads = [0, 1800, 4200, 9500, 18000, 28000, 35500, 38800, 41800];
        const outerRings = Q.density >= 1 ? 66 : 46;
        for (let i = 1; i <= outerRings; i++) rads.push(41800 * Math.pow(560000 / 41800, i / outerRings));
        const segs = Q.density >= 1 ? 192 : 128;

        // Un-curved elevation above sea level (seamlessly joins hzHeight at 38..42 km)
        const elevAt = (x, z, r) => {
          const hzNoCurve = hzHeight(x, z) + (r * r) / (2 * 6.37e6 * 1.17);
          const cont = (TER.fbm(x / 120000 + 2.3, z / 120000 - 4.1, 4) - 0.46) * 1400;
          const chain = Math.pow(TER.ridged(x / 54000 + 5.3, z / 54000 - 2.1), 1.65) * 3200;
          const hills = (TER.ridged(x / 17000 - 2.7, z / 17000 + 6.4) - 0.3) * 650;
          const macro = cont + chain * smooth(cont, -260, 260) + hills * smooth(cont, -200, 120);
          return lerp(hzNoCurve, macro, smooth(r, 38000, 62000));
        };

        const rows = [];
        for (let i = 0; i < rads.length; i++) {
          const r = rads[i];
          const row = [];
          const sink = r > 3200 && r < 38500 ? 75 * (1 - smooth(r, 34500, 38500)) : 0; // sit gently beneath 16x horizon
          const curve = (r * r) / (2 * RE);
          for (let j = 0; j < segs; j++) {
            const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2;
            const x = Math.cos(a) * r;
            const z = 22 + Math.sin(a) * r;
            const el = elevAt(x, z, r);
            row.push([x, el - curve - sink, z, el]);
          }
          rows.push(row);
        }

        const tris = (rads.length - 1) * segs * 2;
        const pos = new Float32Array(tris * 9);
        const nrm = new Float32Array(tris * 9);
        const elv = new Float32Array(tris * 3);
        let po = 0, eo = 0;
        const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), d1 = new THREE.Vector3(), d2 = new THREE.Vector3();
        const pushTri = (A, B, C2) => {
          va.set(A[0], A[1], A[2]); vb.set(B[0], B[1], B[2]); vc.set(C2[0], C2[1], C2[2]);
          d1.subVectors(vb, va); d2.subVectors(vc, va);
          d1.cross(d2).normalize();
          if (d1.y < 0) d1.negate();
          for (const v of [A, B, C2]) {
            pos[po] = v[0]; pos[po + 1] = v[1]; pos[po + 2] = v[2];
            nrm[po] = d1.x; nrm[po + 1] = d1.y; nrm[po + 2] = d1.z;
            po += 3;
            elv[eo++] = v[3];
          }
        };
        for (let i = 0; i < rads.length - 1; i++) for (let j = 0; j < segs; j++) {
          const a = rows[i][j], b = rows[i][(j + 1) % segs], c = rows[i + 1][j], d = rows[i + 1][(j + 1) % segs];
          pushTri(a, b, c);
          pushTri(b, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
        g.setAttribute("aElev", new THREE.BufferAttribute(elv, 1));

        const m = new THREE.ShaderMaterial({
          uniforms: earthU,
          side: THREE.DoubleSide,
          vertexShader: `
            attribute float aElev;
            uniform float uEarthK;
            varying vec3 vEW;
            varying vec3 vEN;
            varying float vED;
            varying float vElev;
            void main() {
              vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
              vEW = w;
              vEN = normalize(mat3(modelMatrix) * normal);
              vED = distance(w, cameraPosition);
              vElev = aElev;
              gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
            }`,
          fragmentShader: `
            uniform vec3 uSunDir, uSunCol, uHemiCol, uLimbCol, uFogCol;
            uniform float uNight, uAlt, uWeatherHere;
            varying vec3 vEW;
            varying vec3 vEN;
            varying float vED;
            varying float vElev;
            ${WX.NOISE}
            void main() {
              vec2 p = vEW.xz;
              float r = length(p - vec2(0.0, 22.0));
              float n1 = fbm2(p * 0.000018 + vec2(3.1, -1.7));
              float n2 = fbm2(p * 0.000085 - vec2(7.4, 5.2));
              float patchN = noise2(p * 0.00024);
              float slope = 1.0 - clamp(vEN.y, 0.0, 1.0);

              // Biomes: lakes/inland seas, winding rivers, plains, farmland, alpine forest, rock & snow
              float sea = 1.0 - smoothstep(-210.0, -140.0, vElev);
              // Gallery valley lake fill when far terrain is beyond camera.far
              float galLake = (1.0 - smoothstep(1400.0, 2600.0, length((p - vec2(-760.0, 80.0)) * vec2(1.0, 0.45)))) * (1.0 - smoothstep(3000.0, 5000.0, r));
              float water = max(sea, galLake);

              // Winding rivers across lowland plains
              vec2 rw = p * 0.000028 + vec2(n1, n2) * 0.65;
              float rivLine = 1.0 - smoothstep(0.005, 0.015, abs(fbm2(rw) - 0.5));
              float river = rivLine * smoothstep(-150.0, -40.0, vElev) * (1.0 - smoothstep(260.0, 480.0, vElev)) * smoothstep(25000.0, 55000.0, r);
              water = max(water, river * 0.85);

              vec3 meadow = mix(vec3(0.24, 0.34, 0.16), vec3(0.36, 0.38, 0.21), n1);
              vec3 fields = mix(vec3(0.32, 0.36, 0.19), vec3(0.45, 0.40, 0.24), patchN);
              vec3 forest = mix(vec3(0.14, 0.24, 0.12), vec3(0.19, 0.29, 0.15), n2);
              vec3 rock = mix(vec3(0.32, 0.31, 0.29), vec3(0.46, 0.44, 0.41), n2);
              vec3 snow = vec3(0.88, 0.91, 0.96);

              vec3 land = mix(meadow, fields, smoothstep(0.35, 0.68, n2) * (1.0 - smoothstep(180.0, 520.0, vElev)));
              land = mix(land, forest, smoothstep(0.42, 0.68, fbm2(p * 0.000035 + 14.0)) * 0.85);
              land = mix(land, rock, clamp(slope * 2.2 + smoothstep(820.0, 1450.0, vElev) * 0.75, 0.0, 1.0));
              land = mix(land, snow, smoothstep(1250.0 + n1 * 320.0, 1750.0 + n1 * 320.0, vElev) * (1.0 - smoothstep(0.35, 0.62, slope)));
              // Match local alpine palette smoothly near the 42 km horizon ranges
              vec3 localAlpine = mix(forest, snow, smoothstep(450.0, 1100.0, vElev));
              land = mix(localAlpine, land, smoothstep(28000.0, 58000.0, r));

              vec3 waterCol = mix(vec3(0.05, 0.13, 0.22), vec3(0.09, 0.22, 0.34), n1);
              vec3 albedo = mix(land, waterCol, water);

              // Direct sun + sky hemisphere + water specular glint
              vec3 V = normalize(cameraPosition - vEW);
              float ndl = max(dot(vEN, uSunDir), 0.0);
              vec3 lit = albedo * (uHemiCol + uSunCol * ndl * 0.95);
              if (water > 0.05) {
                vec3 Hvec = normalize(uSunDir + V);
                float spec = pow(max(dot(vEN, Hvec), 0.0), 48.0) * water;
                lit += uSunCol * spec * 0.65;
              }

              // Faint glowing town & city light clusters at night across lowland valleys
              if (uNight > 0.02) {
                float hab = (1.0 - water) * smoothstep(-120.0, 20.0, vElev) * (1.0 - smoothstep(420.0, 760.0, vElev)) * smoothstep(0.84, 0.95, vEN.y) * smoothstep(26000.0, 52000.0, r);
                float regionM = smoothstep(0.54, 0.74, fbm2(p * 0.000024 + vec2(11.3, -6.2)));
                float towns = smoothstep(0.62, 0.86, noise2(p * 0.00022)) * regionM;
                float sparks = pow(noise2(p * 0.0011), 3.0) * towns;
                vec3 cityGlow = mix(vec3(1.0, 0.68, 0.32), vec3(1.0, 0.88, 0.65), sparks);
                lit += cityGlow * (towns * 0.28 + sparks * 1.15) * hab * uNight * (1.0 - smoothstep(240000.0, 510000.0, vED));
              }

              // Aerial-perspective haze getting bluer toward the curved planetary limb
              float dHaze = 1.0 - exp(-vED / 260000.0);
              float limb = smoothstep(240000.0, 520000.0, vED);
              vec3 hazeCol = mix(uLimbCol, uFogCol, uWeatherHere * 0.75);
              lit = mix(lit, hazeCol, clamp(dHaze * 0.78 + limb * 0.55, 0.0, 0.96));

              gl_FragColor = vec4(lit, 1.0);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
        });
        const mesh = new THREE.Mesh(g, m);
        mesh.frustumCulled = false;
        mesh.renderOrder = -9.5;
        mesh.userData.keep = true;
        R.add(mesh);
        return mesh;
      })();

      // After the 128x Earth layer, copy its depth for Takram clouds and clear depth
      // so the 16x near ranges (horizon) paint seamlessly over it.
      {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
        const earthClearer = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false }));
        earthClearer.frustumCulled = false;
        earthClearer.renderOrder = -9.2;
        earthClearer.userData.keep = true;
        earthClearer.onAfterRender = (r) => { CLOUDS.grabEarth(r); r.clearDepth(); };
        R.add(earthClearer);
      }

      const horizon = (() => {
        const { r0, r1, rings, segs } = HZ;
        const P = [];
        for (let i = 0; i <= rings; i++) {
          const r = r0 * Math.pow(r1 / r0, i / rings);
          const row = [];
          for (let j = 0; j < segs; j++) {
            const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2;
            const x = Math.cos(a) * r, z = 22 + Math.sin(a) * r;
            row.push(new THREE.Vector3(x, hzHeight(x, z), z));
          }
          P.push(row);
        }
        const pos = new Float32Array(rings * segs * 18), col = new Float32Array(rings * segs * 18);
        let o = 0;
        const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
        const tri = (a, b, c) => {
          e1.subVectors(b, a); e2.subVectors(c, a);
          const ny = Math.abs(e1.cross(e2).normalize().y);
          const fc = faceColor((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3, ny);
          for (const v of [a, b, c]) {
            pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z;
            col[o] = fc.r; col[o + 1] = fc.g; col[o + 2] = fc.b;
            o += 3;
          }
        };
        for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
          const a = P[i][j], b = P[i][(j + 1) % segs], c = P[i + 1][j], d = P[i + 1][(j + 1) % segs];
          tri(a, b, c); tri(b, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        g.computeVertexNormals();
        const m = new THREE.MeshLambertMaterial({ vertexColors: true });
        farLayer(m, "horizon", FAR_K, true); // outer edge fades smoothly into earth at 36.5..41.5 km
        const mesh = new THREE.Mesh(g, m);
        mesh.frustumCulled = false;
        mesh.renderOrder = -9;
        mesh.userData.keep = true;
        R.add(mesh);
        return mesh;
      })();

      // After the 16x far layer (horizon, far skyCity, dragon), grab depth for clouds and clear.
      {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
        const clearer = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false }));
        clearer.frustumCulled = false;
        clearer.renderOrder = -8;
        clearer.userData.keep = true;
        clearer.onAfterRender = (r) => { CLOUDS.grabFar(r); r.clearDepth(); };
        R.add(clearer);
      }

      // Dragon circling the distant peaks
      const dragon = (() => {
        const LK = { x: -19, z: 31 };
        let best = [];
        for (let a = -1.2; a <= 1.2; a += 0.02) {
          for (let d = 6000; d <= 13000; d += 250) {
            const x = LK.x - Math.cos(a) * d, z = LK.z + Math.sin(a) * d;
            best.push({ x, z, y: hzHeight(x, z), a });
          }
        }
        best.sort((p, q) => q.y - p.y);
        const A = best[0];
        const B = best.find((p) => Math.abs(p.a - A.a) > 0.3 && Math.hypot(p.x - A.x, p.z - A.z) > 2500) ?? best[1];
        const peaks = [A, B];
        const body = new THREE.MeshLambertMaterial({ color: 0x3a1c17, flatShading: true });
        const wingM = new THREE.MeshLambertMaterial({ color: 0x5c2118, flatShading: true, side: THREE.DoubleSide });
        const eyeM = new THREE.MeshBasicMaterial({ color: 0xffa040, fog: false });
        for (const [m, k] of [[body, "dragonBody"], [wingM, "dragonWing"], [eyeM, "dragonEye"]]) farLayer(m, k);
        const root = new THREE.Group();
        const part = (geo, m, parent, x = 0, y = 0, z = 0) => {
          const o = new THREE.Mesh(geo, m);
          o.position.set(x, y, z); o.frustumCulled = false; o.renderOrder = -8.5; parent.add(o);
          return o;
        };
        part(new THREE.SphereGeometry(1, 7, 5), body, root).scale.set(2.1, 1.8, 6.5);
        const neck = new THREE.Group(); neck.position.set(0, 0.6, 5.5); root.add(neck);
        part(new THREE.CylinderGeometry(0.7, 1.2, 5, 6).rotateX(Math.PI / 2).translate(0, 0, 2.2), body, neck);
        const head = new THREE.Group(); head.position.set(0, 0.3, 4.8); neck.add(head);
        part(new THREE.ConeGeometry(1.1, 4, 5).rotateX(Math.PI / 2).translate(0, 0, 1.8), body, head);
        for (const s of [-1, 1]) {
          part(new THREE.ConeGeometry(0.25, 2.2, 4).rotateX(-Math.PI / 2.6).translate(0, 0.4, -0.9), body, head, s * 0.6, 0.7, 0.2);
          part(new THREE.SphereGeometry(0.22, 5, 3), eyeM, head, s * 0.6, 0.35, 1.1);
        }
        const tail = [];
        let prev = root;
        for (let i = 0; i < 9; i++) {
          const seg = new THREE.Group(); seg.position.set(0, 0, i === 0 ? -5.5 : -2.5); prev.add(seg);
          const r0 = 1.1 * (1 - i / 9) + 0.1;
          part(new THREE.CylinderGeometry(Math.max(0.08, r0 * 0.75), r0, 2.7, 5).rotateX(-Math.PI / 2).translate(0, 0, -1.25), body, seg);
          tail.push(seg); prev = seg;
        }
        part(new THREE.ConeGeometry(0.9, 1.6, 3).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 0.25, 1).translate(0, 0, -2.4), body, prev);
        const tri = (pts) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return g; };
        const bone = (a, b, parent) => {
          const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
          const len = d.length();
          const g = new THREE.CylinderGeometry(0.12, 0.2, len, 4).translate(0, len / 2, 0);
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
          return part(g, body, parent, a[0], a[1], a[2]);
        };
        const wings = [];
        for (const s of [-1, 1]) {
          const inner = new THREE.Group(); inner.position.set(s * 1.5, 0.9, 1.8); root.add(inner);
          const E = [s * 6.5, 0.5, 0.6];
          part(tri([[0, 0, 0], E, [s * 6.5, 0, -6.2], [0, 0, 0], [s * 6.5, 0, -6.2], [s * 0.4, -0.2, -5.2]]), wingM, inner);
          bone([0, 0, 0], E, inner);
          const outer = new THREE.Group(); outer.position.set(...E); inner.add(outer);
          const Wr = [s * 6, 0.3, -0.4], T1 = [s * 10, 0, -3.8], T2 = [s * 7, 0, -7], T3 = [0, -0.5, -6.8];
          part(tri([[0, 0, 0], Wr, T1, [0, 0, 0], T1, T2, [0, 0, 0], T2, T3]), wingM, outer);
          bone([0, 0, 0], Wr, outer); bone(Wr, T1, outer); bone(Wr, T2, outer);
          wings.push({ s, inner, outer });
        }
        root.scale.setScalar(14);
        root.userData.keep = true;
        R.add(root);
        const RAD = 1000, SPEED = 190;
        let cur = 0, lapT = 0, head2 = 0, bank = 0;
        const pos = new THREE.Vector3(A.x + RAD, A.y + 300, A.z), tgt = new THREE.Vector3();
        return {
          root,
          update(t, dt, nightK) {
            dt = Math.min(dt, 0.1);
            lapT += dt;
            if (lapT > 80) { lapT = 0; cur = 1 - cur; }
            const P2 = peaks[cur];
            const a = Math.atan2(pos.z - P2.z, pos.x - P2.x) + 0.55;
            tgt.set(P2.x + Math.cos(a) * RAD, P2.y + 420 + Math.sin(t * 0.13) * 80, P2.z + Math.sin(a) * RAD);
            const want = Math.atan2(tgt.x - pos.x, tgt.z - pos.z);
            const dh = Math.atan2(Math.sin(want - head2), Math.cos(want - head2));
            const turn = clamp(dh, -0.45 * dt, 0.45 * dt);
            head2 += turn;
            bank = lerp(bank, clamp((-turn / Math.max(dt, 1e-3)) * 1.6, -0.7, 0.7), Math.min(1, dt * 2));
            pos.x += Math.sin(head2) * SPEED * dt; pos.z += Math.cos(head2) * SPEED * dt;
            const climb = clamp((tgt.y - pos.y) * 0.3, -40, 40);
            pos.y += climb * dt;
            root.position.copy(pos);
            root.rotation.set(-climb / SPEED * 0.6, head2, bank, "YXZ");
            const farD = Math.hypot(pos.x - P2.x, pos.z - P2.z) > RAD * 1.6;
            const amp = farD || climb > 15 ? 0.65 : 0.12 + 0.5 * Math.pow(Math.max(0, Math.sin(t * 0.21)), 6);
            const ph = t * 3.4;
            for (const w of wings) {
              w.inner.rotation.z = w.s * (Math.sin(ph) * amp + 0.08);
              w.outer.rotation.z = w.s * (Math.sin(ph - 0.9) * amp * 0.8);
            }
            tail.forEach((seg, i) => {
              seg.rotation.y = Math.sin(t * 1.3 - i * 0.55) * 0.12 + bank * 0.08;
              seg.rotation.x = Math.sin(t * 0.9 - i * 0.4) * 0.05;
            });
            neck.rotation.y = -bank * 0.25;
            eyeM.color.setRGB(1, 0.62, 0.25).multiplyScalar(0.4 + nightK * 1.6);
          },
        };
      })();

      // Lift whichever Sky City is active (default or ?city=gemini) to CITY_ALT!
      const GEMINI_CITY = new URLSearchParams(location.search).get("city") === "gemini";
      const skyCity = (GEMINI_CITY ? buildSkyCityG : buildSkyCity)({ R, farLayer, hzHeight });
      skyCity.C.y = CITY_ALT;
      skyCity.root.position.y = CITY_ALT;

      // The valley lake and its mirror
      const water = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2600), new THREE.MeshStandardMaterial({ color: 0x0f1c22, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.3 }));
      water.rotation.x = -Math.PI / 2;
      water.position.set(-900, TER.LAKE, 60);
      R.add(water);
      M.water = water.material;

      const refl = {
        rt: new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }),
        cam: new THREE.PerspectiveCamera(),
        mat: new THREE.Matrix4(),
        keep: new Set(),
        on: { value: 0 },
      };
      {
        const m = water.material;
        m.onBeforeCompile = (shader) => {
          shader.uniforms.reflTex = { value: refl.rt.texture };
          shader.uniforms.reflMat = { value: refl.mat };
          shader.uniforms.reflOn = refl.on;
          shader.uniforms.rTime = WX.U.time;
          shader.uniforms.rWet = WX.U.wet;
          shader.uniforms.rWind = WX.U.wind;
          shader.vertexShader = shader.vertexShader
            .replace("#include <common>", `#include <common>\nuniform mat4 reflMat;\nvarying vec4 vRUv;\nvarying vec2 vRXZ;`)
            .replace("#include <project_vertex>", `#include <project_vertex>\nvec4 rw = modelMatrix * vec4(transformed, 1.0);\nvRUv = reflMat * rw;\nvRXZ = rw.xz;`);
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", `#include <common>
              uniform sampler2D reflTex; uniform float reflOn, rTime, rWet, rWind;
              varying vec4 vRUv; varying vec2 vRXZ;
              float rHash(vec2 p) { return fract(sin(dot(p, vec2(12.7, 311.3))) * 43758.55); }
              float rNoise(vec2 p) {
                vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
                return mix(mix(rHash(i), rHash(i + vec2(1.0, 0.0)), f.x), mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), f.x), f.y);
              }`)
            .replace("#include <opaque_fragment>", `
              if (reflOn > 0.5) {
                vec2 q = vRXZ * 0.045 + vec2(rTime * 0.05, rTime * 0.03);
                vec2 wob = vec2(rNoise(q) - 0.5, rNoise(q * 1.7 + 9.0) - 0.5) * (0.004 + rWind * 0.012 + rWet * 0.01);
                vec3 rc = texture2D(reflTex, vRUv.xy / vRUv.w + wob).rgb;
                float ndv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
                float fres = 0.05 + 0.95 * pow(1.0 - ndv, 4.0);
                outgoingLight = mix(outgoingLight, rc * 0.92, clamp(fres * 1.15, 0.0, 0.9) * (1.0 - rWet * 0.35));
              }
              #include <opaque_fragment>`);
        };
        m.customProgramCacheKey = () => "lakeMirror";
      }
      const reflect = () => {
        refl.on.value = 0;
        const cp = camera.position;
        // Skip the lake mirror pass when high above the valley (saves a full pass in the Sky City!)
        if (cp.y < TER.LAKE + 1 || cp.y > 2500 || !R.reg.root.visible) return;
        const dir = camera.getWorldDirection(new THREE.Vector3());
        if (dir.x > 0.35 && cp.x > -14) return;
        const size = renderer.getDrawingBufferSize(new THREE.Vector2());
        const w = Math.max(64, Math.round(size.x * 0.5)), h = Math.max(64, Math.round(size.y * 0.5));
        if (refl.rt.width !== w || refl.rt.height !== h) refl.rt.setSize(w, h);
        const n = new THREE.Vector3(0, 1, 0), P2 = new THREE.Vector3(0, TER.LAKE, 0), vc = refl.cam;
        camera.updateMatrixWorld();
        const view = P2.clone().sub(cp).reflect(n).negate().add(P2);
        view.x = cp.x; view.z = cp.z; view.y = 2 * TER.LAKE - cp.y;
        const look = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld).add(cp);
        const target = look.clone(); target.y = 2 * TER.LAKE - look.y;
        vc.position.copy(view);
        vc.up.set(0, 1, 0).transformDirection(camera.matrixWorld).reflect(n);
        vc.lookAt(target); vc.far = camera.far; vc.updateMatrixWorld();
        vc.projectionMatrix.copy(camera.projectionMatrix);
        const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, P2).applyMatrix4(vc.matrixWorldInverse);
        const clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
        const pm = vc.projectionMatrix.elements;
        const q = new THREE.Vector4((Math.sign(clip.x) + pm[8]) / pm[0], (Math.sign(clip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
        clip.multiplyScalar(2 / clip.dot(q));
        pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1; pm[14] = clip.w;
        vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
        refl.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
        const hidden = [];
        for (const o of [...scene.children, ...R.reg.root.children]) {
          if (o === R.reg.root || refl.keep.has(o) || !o.visible) continue;
          o.visible = false; hidden.push(o);
        }
        const autoShadow = renderer.shadowMap.autoUpdate;
        renderer.shadowMap.autoUpdate = false;
        const prevRT = renderer.getRenderTarget();
        renderer.setRenderTarget(refl.rt);
        renderer.clear();
        renderer.render(scene, vc);
        renderer.setRenderTarget(prevRT);
        renderer.shadowMap.autoUpdate = autoShadow;
        for (const o of hidden) o.visible = true;
        refl.on.value = 1;
      };

      // ---------- Trees, rocks and grass ----------
      const tint = (geo, hex) => {
        const g = geo.index ? geo.toNonIndexed() : geo;
        const c = new THREE.Color(hex);
        const arr = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
        g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
        g.deleteAttribute("uv");
        return g;
      };
      const at = (geo, x, y, z) => { geo.translate(x, y, z); return geo; };
      const pineGeo = mergeGeometries([
        tint(at(new THREE.CylinderGeometry(0.16, 0.3, 3.2, 5), 0, 1.6, 0), 0x4a3526),
        tint(at(new THREE.ConeGeometry(2.7, 4.4, 7), 0, 4.6, 0), 0x2f4a2a),
        tint(at(new THREE.ConeGeometry(2.1, 3.8, 7), 0, 6.9, 0), 0x34532d),
        tint(at(new THREE.ConeGeometry(1.4, 3.4, 7), 0, 9.0, 0), 0x3a5c31),
      ]);
      const crown = (r, x, y, z, hex) => tint(at(new THREE.IcosahedronGeometry(r, 0), x, y, z), hex);
      const broadGeo = mergeGeometries([
        tint(at(new THREE.CylinderGeometry(0.18, 0.32, 4.6, 6), 0, 2.3, 0), 0x55402e),
        crown(2.6, 0, 6.2, 0, 0x4f7a32),
        crown(2.0, 1.6, 5.3, 0.7, 0x5a8638),
        crown(2.1, -1.4, 5.6, -0.8, 0x47702e),
        crown(1.7, 0.3, 7.6, 0.2, 0x63903c),
      ]);
      const birchGeo = mergeGeometries([
        tint(at(new THREE.CylinderGeometry(0.11, 0.17, 6.5, 5), 0, 3.25, 0), 0xd9d4c8),
        crown(1.5, 0, 6.6, 0, 0x8aa244),
        crown(1.2, 0.8, 5.6, 0.3, 0x9bb04c),
        crown(1.1, -0.6, 7.6, -0.2, 0x7f9a3e),
      ]);
      const farGeo = tint(at(new THREE.ConeGeometry(2.4, 9, 5), 0, 4.5, 0), 0x2e4728);
      const rockGeo = tint(new THREE.IcosahedronGeometry(1, 0), 0x77736b);
      const grassGeo = (() => {
        const parts = [];
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + 0.3;
          const g = new THREE.BufferGeometry();
          const lean = 0.15;
          const p = [Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06, -Math.cos(a) * 0.06, 0, -Math.sin(a) * 0.06, Math.cos(a + 1.57) * lean, 0.45 + (k % 2) * 0.15, Math.sin(a + 1.57) * lean];
          g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3));
          g.setAttribute("color", new THREE.BufferAttribute(new Float32Array([0.22, 0.3, 0.12, 0.22, 0.3, 0.12, 0.52, 0.62, 0.26]), 3));
          g.computeVertexNormals();
          parts.push(g);
        }
        return mergeGeometries(parts);
      })();
      const treeMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { stiff: 0.9 });
      const leafMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { flutter: 0.06 });
      const grassMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { flutter: 0.02, stiff: 0.02 });
      const rockMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      const lists = { pine: [], broad: [], birch: [], far: [], rock: [], grass: [] };
      const rnd = rng(77);
      const slopeAt = (x, z) => {
        const h = TER.height(x, z);
        return Math.hypot(TER.height(x + 1.5, z) - h, TER.height(x, z + 1.5) - h) / 1.5;
      };
      const clearOf = (x, z) => TER.padDist(x, z) > 7 && !(x < -12 && x > -60 && z > -14 && z < 26);
      const dens = Q.density;
      for (let x = NEAR.x0 + 4; x < NEAR.x1 - 4; x += 5.2) {
        for (let z = NEAR.z0 + 4; z < NEAR.z1 - 4; z += 5.2) {
          const px = x + (rnd() - 0.5) * 5, pz = z + (rnd() - 0.5) * 5;
          if (!clearOf(px, pz)) continue;
          const h = TER.height(px, pz);
          if (h < TER.LAKE + 1.2) continue;
          const s = slopeAt(px, pz), forest = TER.fbm(px / 90 + 40, pz / 90, 3);
          if (s > 1.2) { if (rnd() < 0.05 * dens) lists.rock.push([px, h - 0.3, pz, 1.2 + rnd() * 2.6, rnd() * 6]); continue; }
          let p = (forest - 0.35) * 2.2;
          if (x > 20) p += 0.15;
          if (rnd() < 0.012) lists.rock.push([px, h - 0.2, pz, 0.6 + rnd() * 1.8, rnd() * 6]);
          if (rnd() > p * dens) continue;
          const kind = forest > 0.55 || h > 60 ? (rnd() < 0.8 ? "pine" : "birch") : rnd() < 0.55 ? "broad" : rnd() < 0.5 ? "birch" : "pine";
          lists[kind].push([px, h - 0.15, pz, 0.7 + rnd() * 0.75, rnd() * 6.28]);
        }
      }
      for (let x = -4300; x < 3700; x += 24) {
        for (let z = -4100; z < 4200; z += 24) {
          const px = x + (rnd() - 0.5) * 22, pz = z + (rnd() - 0.5) * 22;
          if (inNear(px, pz, 30) || TER.fbm(px / 200 + 40, pz / 200, 3) < 0.5 || rnd() > 0.55 * dens) continue;
          const h = TER.height(px, pz);
          if (h < TER.LAKE + 2 || h > 330) continue;
          lists.far.push([px, h - 1, pz, 1.4 + rnd() * 1.2, 0]);
        }
      }
      for (let i = 0; i < 9000 * dens; i++) {
        const px = -40 + rnd() * 120, pz = -50 + rnd() * 140;
        if (TER.padDist(px, pz) < 1.5 || TER.fbm(px / 9, pz / 9, 2) < 0.42 || slopeAt(px, pz) > 0.9) continue;
        lists.grass.push([px, TER.height(px, pz) - 0.03, pz, 0.7 + rnd() * 0.9, rnd() * 6.28]);
      }
      const instanced = (geo, material, list, { shadow = false, spread = 0.12 } = {}) => {
        if (!list.length) return null;
        const mesh = new THREE.InstancedMesh(geo, material, list.length);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
        list.forEach(([x, y, z, s, rot], i) => {
          q.setFromAxisAngle(up, rot);
          m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * (0.9 + TER.hash(x * 13, z * 7) * 0.25), s));
          mesh.setMatrixAt(i, m4);
          const v = 1 - spread + TER.hash(x * 5, z * 3) * spread * 2;
          c.setRGB(v, v * (0.97 + TER.hash(z, x) * 0.06), v * 0.95);
          mesh.setColorAt(i, c);
        });
        mesh.castShadow = shadow; mesh.receiveShadow = false; mesh.computeBoundingSphere();
        R.add(mesh);
        return mesh;
      };
      const pineMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { stiff: 0.7, flutter: 0.045 });
      instanced(pineGeo, pineMat, lists.pine, { shadow: true });
      instanced(broadGeo, leafMat, lists.broad, { shadow: true });
      instanced(birchGeo, leafMat, lists.birch, { shadow: true });
      refl.keep.add(instanced(farGeo, treeMat, lists.far, { spread: 0.18 }));
      refl.keep.add(near).add(far).add(sky);
      near.userData.keep = far.userData.keep = true;
      instanced(grassGeo, grassMat, lists.grass, { spread: 0.25 });
      {
        const rocks = new THREE.InstancedMesh(rockGeo, rockMat, lists.rock.length);
        const m4 = new THREE.Matrix4(), e = new THREE.Euler();
        lists.rock.forEach(([x, y, z, s, r], i) => {
          e.set(r, r * 1.7, r * 0.6);
          m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(s * 1.3, s * 0.8, s));
          rocks.setMatrixAt(i, m4);
        });
        rocks.castShadow = true; rocks.receiveShadow = true;
        R.add(rocks);
      }

      // ---------- The building ----------
      const walls = [];
      const WT = 0.3, RH = H + 0.45, WING = 12, WH = 4.5, WZ0 = FOYER, WZ1 = LEN - 4;
      {
        const g = new THREE.PlaneGeometry(W * 2, LEN - Z0);
        g.rotateX(-Math.PI / 2); scaleUV(g, (W * 2) / 3.2, (LEN - Z0) / 3.2);
        const f = new THREE.Mesh(g, floorMat);
        f.position.set(0, 0, (LEN + Z0) / 2); f.receiveShadow = true;
        R.add(f);
      }
      const pave = (x0, x1, z0, z1) => {
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
        g.rotateX(-Math.PI / 2); scaleUV(g, (x1 - x0) / 2.4, (z1 - z0) / 2.4);
        const m = new THREE.Mesh(g, M.paving);
        m.position.set((x0 + x1) / 2, 0.015, (z0 + z1) / 2); m.receiveShadow = true;
        R.add(m);
      };
      pave(-12.5, 17, -14, Z0 - WT);
      pave(W + 0.05, 17, Z0 - WT, FOYER);
      pave(-14, 15, LEN + WT, 58);
      pave(-14, -WING - WT, FOYER, LEN + WT);
      pave(WING + WT, 15, FOYER, LEN + WT);
      pave(-12.5, -W - 0.05, Z0 - WT, 0.3);

      const CL0 = 5.4, CL1 = 7.5, beams = [];
      for (let z = SKY_Z0; z <= SKY_Z1 + 0.01; z += 3.5) beams.push(z);
      for (const side of [-1, 1]) {
        const x = side * W;
        const doorsHere = SLOTS.filter((sl) => sl.dir.x === side && ROOMS[sl.room]).map((sl) => sl.base.z).sort((p, q) => p - q);
        let z = FOYER;
        const run = (z0, z1) => {
          if (z1 - z0 < 0.01) return;
          panel(z1 - z0, CL0, M.plaster, x, CL0 / 2, (z0 + z1) / 2, -side * Math.PI / 2, 0, 3);
          walls.push([x, z0, x, z1]);
          slab(Math.min(x, x - side * 0.018), Math.max(x, x - side * 0.018), 0, 0.1, z0, z1, M.steel);
        };
        for (const dz of doorsHere) {
          run(z, dz - DOOR_HALF);
          panel(DOOR_HALF * 2, CL0 - DOOR_H, M.plaster, x, DOOR_H + (CL0 - DOOR_H) / 2, dz, -side * Math.PI / 2, 0, 3);
          z = dz + DOOR_HALF;
        }
        run(z, LEN);
        walls.push([x + side * WT, FOYER, x + side * WT, LEN, 3.6, 8.3]);
        panel(LEN - FOYER, H - CL1, M.plaster, x, (CL1 + H) / 2, (FOYER + LEN) / 2, -side * Math.PI / 2, 0, 3);
        slab(x - 0.02 * side - 0.01, x - 0.02 * side + 0.01, CL0, CL1, FOYER, LEN, M.glass);
        slab(Math.min(x, x + side * WT), Math.max(x, x + side * WT), CL0 - 0.08, CL0, FOYER, LEN, M.concrete);
        for (const bz of beams) if (bz > FOYER && bz < LEN) slab(x - 0.06, x + 0.06, CL0, CL1, bz - 0.06, bz + 0.06, M.steel);
        const xo = x + side * WT;
        panel(WZ1 - FOYER, CL0 - WH, M.timber, xo, (WH + CL0) / 2, (FOYER + WZ1) / 2, side * Math.PI / 2, 0, 2.5);
        panel(LEN + WT - FOYER, RH - CL1, M.timber, xo, (CL1 + RH) / 2, (FOYER + LEN + WT) / 2, side * Math.PI / 2, 0, 2.5);
        panel(LEN + WT - WZ1, CL0, M.concrete, xo, CL0 / 2, (WZ1 + LEN + WT) / 2, side * Math.PI / 2, 0, 3);
        walls.push([xo, WZ1, xo, LEN + WT, -99, 8.3]);
        const xw = side * WING;
        panel(WZ1 - WZ0, WH, M.timber, xw + side * WT, WH / 2, (WZ0 + WZ1) / 2, side * Math.PI / 2, 0, 2.5);
        walls.push([xw + side * WT, WZ0 - WT, xw + side * WT, WZ1 + WT]);
        for (const [zz, face] of [[WZ0 - WT, Math.PI], [WZ1 + WT, 0]]) {
          panel(WING + WT - W, WH, M.timber, side * (W + WING + WT) / 2, WH / 2, zz, face, 0, 2.5);
          walls.push([side * W, zz, side * (WING + WT), zz]);
        }
        slab(Math.min(side * W, side * (WING + WT + 0.7)), Math.max(side * W, side * (WING + WT + 0.7)), WH, WH + 0.32, WZ0 - WT - 0.7, WZ1 + WT + 0.7, M.concrete);
        const roofTop = new THREE.PlaneGeometry(WING + WT + 0.6 - W - WT, WZ1 - WZ0 + 2 * WT + 1.2);
        roofTop.rotateX(-Math.PI / 2); scaleUV(roofTop, 1.2, 6);
        const rt = new THREE.Mesh(roofTop, M.greenRoof);
        rt.position.set(side * (W + WT + WING + WT + 0.6) / 2, WH + 0.33, (WZ0 + WZ1) / 2); rt.receiveShadow = true;
        R.add(rt);
        for (let fz = WZ0 + 1.2; fz < WZ1 - 0.5; fz += 1.75) slab(Math.min(xw + side * WT, xw + side * (WT + 0.22)), Math.max(xw + side * WT, xw + side * (WT + 0.22)), 0, WH, fz - 0.05, fz + 0.05, M.timber);
        const GZ0 = Z0, GZ1 = FOYER, OPEN0 = 3.4, OPEN1 = 6.6;
        slab(x - 0.01, x + 0.01, 0, H, GZ0, OPEN0, M.glass);
        slab(x - 0.01, x + 0.01, 0, H, OPEN1, GZ1, M.glass);
        slab(x - 0.01, x + 0.01, 3, H, OPEN0, OPEN1, M.glass);
        walls.push([x, GZ0, x, OPEN0, -99, 8.3], [x, OPEN1, x, GZ1, -99, 8.3]);
        for (let k = 0; k <= 7; k++) { const mz = GZ0 + ((GZ1 - GZ0) * k) / 7; slab(x - 0.07, x + 0.07, 0, H, mz - 0.05, mz + 0.05, M.steel); }
        for (const ty of [3, 5.6]) slab(x - 0.07, x + 0.07, ty - 0.05, ty + 0.05, GZ0, GZ1, M.steel);
        slab(x - 0.08, x + 0.08, 0, 0.12, GZ0, OPEN0, M.steel);
        slab(x - 0.08, x + 0.08, 0, 0.12, OPEN1, GZ1, M.steel);
        for (const [zc, sgn] of [[OPEN0 - 0.8, 1], [OPEN1 + 0.8, -1]]) {
          slab(x + side * 0.1 - 0.012, x + side * 0.1 + 0.012, 0.02, 3 - 0.06, zc - 0.78, zc + 0.78, M.glass);
          slab(x + side * 0.1 - 0.03, x + side * 0.1 + 0.03, 0.02, 3 - 0.06, zc + sgn * 0.72 - 0.03, zc + sgn * 0.72 + 0.03, M.steel);
        }
      }
      {
        const farW = wallFaces(W * 2, H, M.plaster, MAIN ? { x: 0, half: MAIN_DOOR.half, h: MAIN_DOOR.h } : null, null);
        farW.position.set(0, 0, LEN); farW.rotation.y = Math.PI; R.add(farW);
        const out = wallFaces(W * 2 + WT * 2, RH, M.concrete, MAIN ? { x: 0, half: MAIN_DOOR.half, h: MAIN_DOOR.h } : null, null);
        out.position.set(0, 0, LEN + WT); R.add(out);
        if (MAIN) walls.push([-W - WT, LEN + 0.15, -MAIN_DOOR.half, LEN + 0.15], [MAIN_DOOR.half, LEN + 0.15, W + WT, LEN + 0.15]);
        else walls.push([-W - WT, LEN + 0.15, W + WT, LEN + 0.15]);
        walls.push([-W - WT, LEN + 0.15, W + WT, LEN + 0.15, 3.6, 8.3]);
        const nearW = wallFaces(W * 2, H, M.plaster, null, null); nearW.position.set(0, 0, Z0); R.add(nearW);
        const front = wallFaces(W * 2 + WT * 2, RH, M.concrete, null, null); front.position.set(0, 0, Z0 - WT); front.rotation.y = Math.PI; R.add(front);
        walls.push([-W - WT, Z0 - 0.15, W + WT, Z0 - 0.15, -99, 8.3]);
        slab(-0.6, 0.6, 1.2, RH - 1.2, Z0 - WT - 0.02, Z0 - WT + 0.02, slotMat);
      }
      {
        const x0 = -W - WT - 1, x1 = W + WT + 1, z0 = Z0 - WT - 1.2, z1 = LEN + WT + 1;
        slab(x0, -SKY_X, H, RH, z0, z1, M.concrete);
        slab(SKY_X, x1, H, RH, z0, z1, M.concrete);
        slab(-SKY_X, SKY_X, H, RH, z0, SKY_Z0, M.concrete);
        slab(-SKY_X, SKY_X, H, RH, SKY_Z1, z1, M.concrete);
        const fy0 = H - 0.03, fy1 = RH + 0.05;
        slab(x0 - 0.03, x1 + 0.03, fy0, fy1, z0 - 0.03, z0, M.steel);
        slab(x0 - 0.03, x1 + 0.03, fy0, fy1, z1, z1 + 0.03, M.steel);
        slab(x0 - 0.03, x0, fy0, fy1, z0, z1, M.steel);
        slab(x1, x1 + 0.03, fy0, fy1, z0, z1, M.steel);
        for (const s of [-1, 1]) panel(W - SKY_X, LEN - Z0, M.ceiling, s * (W + SKY_X) / 2, H - 0.005, (LEN + Z0) / 2, 0, Math.PI / 2);
        const RIDGE = 1.1, len = SKY_Z1 - SKY_Z0, pitch = Math.atan2(RIDGE, SKY_X), span = Math.hypot(RIDGE, SKY_X);
        for (const s of [-1, 1]) {
          const g = new THREE.PlaneGeometry(span, len), m = new THREE.Mesh(g, M.glass);
          m.rotation.set(-Math.PI / 2, 0, -s * pitch, "ZXY");
          m.position.set(s * SKY_X / 2, RH + RIDGE / 2, (SKY_Z0 + SKY_Z1) / 2);
          R.add(m);
          for (let bz = SKY_Z0; bz <= SKY_Z1 + 0.01; bz += 1.75) {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(span, 0.07, 0.07), M.steel);
            bar.rotation.z = -s * pitch; bar.position.set(s * SKY_X / 2, RH + RIDGE / 2 + 0.03, bz); bar.castShadow = true; R.add(bar);
          }
        }
        slab(-0.06, 0.06, RH + RIDGE - 0.02, RH + RIDGE + 0.1, SKY_Z0, SKY_Z1, M.steel);
        const gableGlass = M.glass.clone(); gableGlass.side = THREE.DoubleSide;
        for (const zz of [SKY_Z0, SKY_Z1]) {
          const tri = new THREE.BufferGeometry();
          tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-SKY_X, RH, zz, SKY_X, RH, zz, 0, RH + RIDGE, zz]), 3));
          tri.computeVertexNormals();
          R.add(new THREE.Mesh(tri, gableGlass));
        }
        for (const bz of beams) slab(-W, W, H - 0.7, H, bz - 0.13, bz + 0.13, M.glulam);
        slab(x0, x1, RH - 0.05, RH + 0.12, z0 - 0.05, z0 + 0.05, M.steel);
        slab(x0, x1, RH - 0.05, RH + 0.12, z1 - 0.05, z1 + 0.05, M.steel);
        slab(x0 - 0.05, x0 + 0.05, RH - 0.05, RH + 0.12, z0, z1, M.steel);
        slab(x1 - 0.05, x1 + 0.05, RH - 0.05, RH + 0.12, z0, z1, M.steel);
      }

      const DECK = { x0: -18.5, x1: -W, z0: 0.3, z1: 9.7 };
      {
        slab(DECK.x0, DECK.x1, -0.45, 0, DECK.z0, DECK.z1, M.concrete);
        const g = new THREE.PlaneGeometry(DECK.x1 - DECK.x0, DECK.z1 - DECK.z0);
        g.rotateX(-Math.PI / 2); scaleUV(g, (DECK.x1 - DECK.x0) / 2, (DECK.z1 - DECK.z0) / 2);
        const top = new THREE.Mesh(g, M.deck);
        top.position.set((DECK.x0 + DECK.x1) / 2, 0.02, (DECK.z0 + DECK.z1) / 2); top.receiveShadow = true; R.add(top);
        const BH = 1.1;
        const rail = (xa, za, xb, zb) => {
          const len = Math.hypot(xb - xa, zb - za);
          const m = new THREE.Mesh(new THREE.BoxGeometry(len, BH - 0.1, 0.02), M.glass);
          m.position.set((xa + xb) / 2, 0.05 + (BH - 0.1) / 2, (za + zb) / 2); m.rotation.y = -Math.atan2(zb - za, xb - xa); R.add(m);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.05, 0.08), M.steel);
          cap.position.set((xa + xb) / 2, BH, (za + zb) / 2); cap.rotation.y = m.rotation.y; cap.castShadow = true; R.add(cap);
          walls.push([xa, za, xb, zb]);
        };
        rail(DECK.x0, DECK.z0, DECK.x0, DECK.z1);
        rail(DECK.x0, DECK.z0, -12.5, DECK.z0);
        rail(LOWER.stair.x1, DECK.z1, -14, DECK.z1);
        for (const z of [DECK.z0 + 0.6, DECK.z1 - 0.6]) {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9, 0.22), M.steel);
          strut.position.set(-15.2, -3.8, z); strut.rotation.z = -0.55; strut.castShadow = true; R.add(strut);
        }
        outBench(-16.2, -15.6, 0, 2.2, 7.8);
      }

      // Rowboat on the valley lake
      const dock = (() => {
        const eye = new THREE.Vector3(-19, 6.5, 31);
        let spot = null;
        for (let d = 80; d < 700 && !spot; d += 6) {
          for (const a of [0.12, -0.05, 0.25, -0.2]) {
            const px = eye.x - Math.cos(a) * d, pz = eye.z + Math.sin(a) * d;
            if (TER.height(px, pz) > TER.LAKE - 2) continue;
            let seen = true;
            for (let t = 0.04; t < 0.97 && seen; t += 0.02) {
              const x = eye.x + (px - eye.x) * t, z = eye.z + (pz - eye.z) * t, y = eye.y + (TER.LAKE + 1.5 - eye.y) * t;
              if (TER.height(x, z) > y - (x < -30 ? 16 : 0.3)) seen = false;
            }
            if (seen) { spot = { x: px - Math.cos(a) * 25, z: pz + Math.sin(a) * 25 }; break; }
          }
        }
        spot ??= { x: -320, z: 40 };
        const g = new THREE.Group();
        const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.9, flatShading: true });
        const dark = new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: 0.95, flatShading: true });
        const boat = new THREE.Group();
        const hullG = new THREE.BoxGeometry(4.4, 0.62, 1.5, 8, 2, 2);
        const hp = hullG.attributes.position;
        for (let i = 0; i < hp.count; i++) {
          const x = hp.getX(i) / 2.2, y = hp.getY(i), pinch = 1 - Math.pow(Math.abs(x), 2.2) * 0.9;
          hp.setZ(i, hp.getZ(i) * pinch * (y < 0 ? 0.62 : 1));
          hp.setY(i, y + Math.pow(Math.abs(x), 3) * 0.28 * (y > 0 ? 1 : 0.4));
        }
        hullG.computeVertexNormals();
        const hull = new THREE.Mesh(hullG, new THREE.MeshStandardMaterial({ color: 0x9c3b2a, roughness: 0.7, flatShading: true }));
        hull.castShadow = true; boat.add(hull);
        const inside = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 1.05), wood); inside.position.y = 0.2; boat.add(inside);
        for (const sx of [-0.7, 0.8]) { const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.25), wood); seat.position.set(sx, 0.36, 0); boat.add(seat); }
        for (const sz of [-1, 1]) { const oar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.08), wood); oar.position.set(-0.1, 0.42, sz * 0.45); oar.rotation.y = sz * 0.12; boat.add(oar); }
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.9, 0.07), dark); pole.position.set(1.75, 1.1, 0); boat.add(pole);
        const lampMat = new THREE.MeshBasicMaterial({ color: 0x2a2018 });
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), lampMat); lamp.position.set(1.75, 2.15, 0); boat.add(lamp);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff9a40, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false, toneMapped: false }));
        halo.scale.setScalar(16); halo.renderOrder = 10; halo.position.copy(lamp.position); boat.add(halo);
        boat.position.set(spot.x, TER.LAKE + 0.12, spot.z); boat.rotation.y = 0.6;
        g.add(boat); g.traverse((o) => { o.userData.keep = true; });
        R.add(g); refl.keep.add(g);
        return {
          spot,
          update(t, lampK, wind) {
            const sw = 1 + wind * 2;
            boat.position.y = TER.LAKE + 0.12 + Math.sin(t * 0.9) * 0.05 * sw;
            boat.rotation.z = Math.sin(t * 0.7 + 1) * 0.03 * sw;
            boat.rotation.x = Math.sin(t * 1.1) * 0.035 * sw;
            boat.rotation.y = 0.6 + Math.sin(t * 0.05) * 0.5;
            const k = clamp(lampK * 1.4, 0, 1) * (0.92 + 0.08 * Math.sin(t * 9.3) * Math.sin(t * 3.1));
            lampMat.color.setRGB(0.16 + k * 1.0, 0.12 + k * 0.62, 0.09 + k * 0.25);
            halo.material.opacity = k;
          },
        };
      })();

      // Fire pit on the deck
      const FIRE = { x: -12.2, z: 5, k: 0 };
      const fire = (() => {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.7, 0.36, 12), M.concrete);
        bowl.position.set(FIRE.x, 0.2, FIRE.z); bowl.castShadow = bowl.receiveShadow = true; R.add(bowl);
        const coalMat = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.9, emissive: 0xff5a14, emissiveIntensity: 0, flatShading: true });
        const coals = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), coalMat);
        coals.scale.set(1, 0.16, 1); coals.position.set(FIRE.x, 0.38, FIRE.z); coals.userData.keep = true; R.add(coals);
        const logMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.95, emissive: 0xff4a10, emissiveIntensity: 0 });
        for (let i = 0; i < 4; i++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.95, 6), logMat);
          const a = i * 0.8 + 0.3;
          log.position.set(FIRE.x + Math.cos(a) * 0.12, 0.5, FIRE.z + Math.sin(a) * 0.12);
          log.rotation.set(Math.PI / 2 - 0.55, 0, 0); log.rotation.order = "YXZ"; log.rotation.y = a; log.userData.keep = true; R.add(log);
        }
        walls.push([FIRE.x - 0.85, FIRE.z - 0.85, FIRE.x + 0.85, FIRE.z - 0.85, -0.5, 2], [FIRE.x + 0.85, FIRE.z - 0.85, FIRE.x + 0.85, FIRE.z + 0.85, -0.5, 2],
          [FIRE.x + 0.85, FIRE.z + 0.85, FIRE.x - 0.85, FIRE.z + 0.85, -0.5, 2], [FIRE.x - 0.85, FIRE.z + 0.85, FIRE.x - 0.85, FIRE.z - 0.85, -0.5, 2]);
        outBench(-10.3, -9.75, 0, 3.6, 6.4);
        walls.push([-10.3, 3.6, -9.75, 3.6, -0.5, 2], [-9.75, 3.6, -9.75, 6.4, -0.5, 2], [-9.75, 6.4, -10.3, 6.4, -0.5, 2], [-10.3, 6.4, -10.3, 3.6, -0.5, 2]);
        const fU = { time: WX.U.time, k: { value: 0 }, wind: WX.U.wind, windDir: WX.U.windDir };
        const FL = 7;
        const fg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0));
        const fs = new Float32Array(FL * 4), fr = rng(404);
        for (let i = 0; i < FL; i++) fs.set([(fr() - 0.5) * 0.5, (fr() - 0.5) * 0.5, fr(), 0.55 + fr() * 0.5], i * 4);
        fg.setAttribute("fseed", new THREE.InstancedBufferAttribute(fs, 4)); fg.instanceCount = FL;
        const flameMat = new THREE.ShaderMaterial({
          uniforms: fU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
          vertexShader: `
            attribute vec4 fseed; uniform float time, k, wind; uniform vec2 windDir; varying vec2 vUv; varying float vS;
            void main() {
              vec3 base = vec3(${FIRE.x.toFixed(2)} + fseed.x, 0.42, ${FIRE.z.toFixed(2)} + fseed.y);
              float hgt = fseed.w * k * (0.85 + 0.25 * sin(time * (3.0 + fseed.z * 4.0) + fseed.z * 30.0));
              vec3 toEye = cameraPosition - base;
              vec3 side = normalize(vec3(-toEye.z, 0.0, toEye.x));
              float v = position.y;
              vec3 p = base + side * position.x * 0.55 * fseed.w + vec3(0.0, v * hgt, 0.0);
              p.xz += (windDir * (0.15 + wind * 0.9) + vec2(sin(time * 2.3 + fseed.z * 9.0), cos(time * 1.9 + fseed.z * 7.0)) * 0.08) * v * v * hgt;
              vUv = uv; vS = fseed.z;
              gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
            }`,
          fragmentShader: `
            uniform float time, k; varying vec2 vUv; varying float vS;
            float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + vec2(1.0, 1.0)), f.x), f.y); }
            void main() {
              vec2 p = vUv - vec2(0.5, 0.0);
              float n = fn(vec2(p.x * 4.0 + vS * 10.0, p.y * 3.0 - time * 3.2)) * 0.65 + fn(vec2(p.x * 9.0, p.y * 7.0 - time * 5.0)) * 0.35;
              float w = (1.0 - vUv.y) * 0.48 * (0.55 + 0.7 * n);
              float x = abs(p.x + (n - 0.5) * 0.3 * vUv.y);
              float body = smoothstep(w, w * 0.25, x) * smoothstep(1.0, 0.35, vUv.y + n * 0.35) * smoothstep(0.0, 0.08, vUv.y);
              vec3 c = mix(vec3(0.9, 0.18, 0.02), vec3(1.0, 0.78, 0.35), body * body);
              gl_FragColor = vec4(c * body * 1.6 * min(1.0, k * 1.5), 1.0);
            }`,
        });
        const flames = new THREE.Mesh(fg, flameMat); flames.frustumCulled = false; flames.renderOrder = 9; flames.userData.keep = true; R.add(flames);
        const EM = 70, eg = new THREE.BufferGeometry(), ep = new Float32Array(EM * 3);
        for (let i = 0; i < EM; i++) ep.set([fr(), fr(), fr()], i * 3);
        eg.setAttribute("position", new THREE.BufferAttribute(ep, 3));
        const emberMat = new THREE.ShaderMaterial({
          uniforms: fU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: `
            uniform float time, k, wind; uniform vec2 windDir; varying float vA;
            void main() {
              vec3 s = position;
              float life = fract(time * (0.25 + s.x * 0.3) + s.y);
              float y = life * (2.2 + s.z * 2.5);
              float a = s.x * 40.0 + life * (3.0 + s.y * 4.0);
              vec3 p = vec3(${FIRE.x.toFixed(2)}, 0.6 + y, ${FIRE.z.toFixed(2)}) + vec3(cos(a), 0.0, sin(a)) * (0.15 + life * 0.5 * s.z);
              p.xz += windDir * (0.3 + wind * 2.5) * life * life * 2.0;
              vA = k * (1.0 - life) * smoothstep(0.0, 0.05, life) * (0.6 + 0.4 * sin(time * 20.0 + s.x * 60.0));
              vec4 mv = viewMatrix * vec4(p, 1.0);
              gl_Position = projectionMatrix * mv;
              gl_PointSize = vA > 0.01 ? clamp(30.0 / -mv.z, 1.5, 5.0) : 0.0;
            }`,
          fragmentShader: `varying float vA; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.55, 0.15) * smoothstep(0.5, 0.0, r) * vA * 1.8, 1.0); }`,
        });
        const embers = new THREE.Points(eg, emberMat); embers.frustumCulled = false; embers.renderOrder = 9; embers.userData.keep = true; R.add(embers);
        const light = new THREE.PointLight(0xff8a3c, 0, 11, 1.6); light.position.set(FIRE.x, 1.1, FIRE.z); R.add(light);
        return {
          update(t, lampK, rain) {
            const k = clamp(lampK * 1.3, 0, 1) * (1 - rain * 0.45);
            FIRE.k = k; fU.k.value = k;
            const flick = 0.75 + 0.15 * Math.sin(t * 13.1) + 0.1 * Math.sin(t * 23.7 + 1.3) + 0.08 * Math.sin(t * 7.3);
            light.intensity = 9 * k * flick;
            coalMat.emissiveIntensity = (0.6 + 0.4 * Math.sin(t * 1.7)) * 0.75 * k;
            logMat.emissiveIntensity = 0.1 * k * flick;
            flames.visible = embers.visible = k > 0.01;
          },
        };
      })();

      const parapet = (xa, za, xb, zb, solid) => {
        const len = Math.hypot(xb - xa, zb - za), ang = -Math.atan2(zb - za, xb - xa);
        if (solid) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.4, 0.4), M.concrete);
          m.position.set((xa + xb) / 2, -0.4, (za + zb) / 2); m.rotation.y = ang; m.castShadow = m.receiveShadow = true; R.add(m);
        } else {
          let prev = null;
          for (let s = 0; s <= len + 0.01; s += 2.5) {
            const px = xa + ((xb - xa) * s) / len, pz = za + ((zb - za) * s) / len, py = TER.height(px, pz);
            slab(px - 0.05, px + 0.05, py - 0.3, py + 1.05, pz - 0.05, pz + 0.05, M.steel);
            if (prev) for (const hy of [0.5, 0.98]) {
              const a = new THREE.Vector3(prev.x, prev.y + hy, prev.z), b = new THREE.Vector3(px, py + hy, pz);
              const rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, a.distanceTo(b)), M.steel);
              rail.position.copy(a).add(b).multiplyScalar(0.5); rail.lookAt(b); rail.castShadow = true; R.add(rail);
            }
            prev = { x: px, y: py, z: pz };
          }
        }
        walls.push([xa, za, xb, zb]);
      };
      parapet(-12.5, -16, -12.5, DECK.z0, true);
      parapet(-14, DECK.z1, -14, 58, true);
      parapet(-13, 58, -13, 165, false);
      parapet(-13, -115, -13, -16, false);
      parapet(-13, -16, -12.5, -16, true);
      parapet(-14, 58, -13, 58, true);

      // ---------- The upper level: roof walks, a bridge, a lookout ----------
      const SURF = [];
      const ROOF = WH + 0.33, ROOF2 = RH;
      const CAT = { y: RH + 1.3, z0: 26.6, z1: 28.6, x: 3.6, foot: 5.2 };
      const STAIR = { x0: 7.45, x1: 8.85, z0: 36, z1: 44, land: 45.6 };
      const BRIDGE = { z0: 28.4, z1: 30.4, x0: WING + WT + 0.55, x1: 31 };
      const LOOK = { x0: -21.5, x1: -(WING + WT + 0.55), z0: 27.5, z1: 34.5 };
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xffb877 });
      const balu = (xa, za, xb, zb, y0, yLo = y0 - 0.5, yHi = y0 + 3) => {
        const len = Math.hypot(xb - xa, zb - za), ry = -Math.atan2(zb - za, xb - xa);
        const g = new THREE.Mesh(new THREE.BoxGeometry(len, 0.98, 0.02), M.glass);
        g.position.set((xa + xb) / 2, y0 + 0.55, (za + zb) / 2); g.rotation.y = ry; R.add(g);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.05, 0.08), M.steel);
        cap.position.set((xa + xb) / 2, y0 + 1.08, (za + zb) / 2); cap.rotation.y = ry; cap.castShadow = true; R.add(cap);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.015, 0.03), stripMat);
        strip.position.set((xa + xb) / 2, y0 + 1.045, (za + zb) / 2); strip.rotation.y = ry; R.add(strip);
        walls.push([xa, za, xb, zb, yLo, yHi]);
      };
      const steps = (x0, x1, za, zb, ya, yb, alongX = false) => {
        const n = Math.max(2, Math.round(Math.abs(yb - ya) / 0.18));
        for (let i = 0; i < n; i++) {
          const y = ya + ((yb - ya) * (i + 1)) / n, a = za + ((zb - za) * i) / n, b = za + ((zb - za) * (i + 1)) / n;
          if (alongX) slab(Math.min(a, b), Math.max(a, b), y - 0.07, y, x0, x1, M.glulam);
          else slab(x0, x1, y - 0.07, y, Math.min(a, b), Math.max(a, b), M.glulam);
        }
      };
      for (const side of [-1, 1]) {
        const xs = (a, b) => [Math.min(side * a, side * b), Math.max(side * a, side * b)];
        const edge = side * (WING + WT + 0.55);
        const [bw0, bw1] = xs(9.3, 11.9);
        slab(bw0, bw1, ROOF - 0.02, ROOF + 0.03, WZ0 - 0.6, WZ1 + 0.6, M.deck);
        SURF.push((x, z) => (side * x > W + WT - 0.05 && side * x < WING + WT + 0.6 && z > WZ0 - WT - 0.7 && z < WZ1 + WT + 0.7 ? ROOF : null));
        const gap = side > 0 ? [BRIDGE.z0, BRIDGE.z1] : [LOOK.z0, LOOK.z1];
        balu(edge, WZ0 - WT - 0.6, edge, gap[0], ROOF);
        balu(edge, gap[1], edge, WZ1 + WT + 0.6, ROOF);
        balu(side * (W + WT), WZ0 - WT - 0.6, edge, WZ0 - WT - 0.6, ROOF);
        balu(side * (W + WT), WZ1 + WT + 0.6, edge, WZ1 + WT + 0.6, ROOF);
        const [sx0, sx1] = xs(STAIR.x0, STAIR.x1);
        steps(sx0, sx1, STAIR.z0, STAIR.z1, ROOF, ROOF2);
        const run = Math.hypot(STAIR.z1 - STAIR.z0, ROOF2 - ROOF);
        for (const sxx of [sx0 + 0.12, sx1 - 0.12]) {
          const str = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, run), M.steel);
          str.position.set(sxx, (ROOF + ROOF2) / 2 - 0.2, (STAIR.z0 + STAIR.z1) / 2);
          str.rotation.x = -Math.atan2(ROOF2 - ROOF, STAIR.z1 - STAIR.z0); str.castShadow = true; R.add(str);
        }
        const [lx0, lx1] = xs(W + WT + 1, STAIR.x1);
        slab(lx0, lx1, ROOF2 - 0.15, ROOF2 + 0.02, STAIR.z1, STAIR.land, M.concrete);
        SURF.push((x, z) => {
          const sx = side * x;
          if (sx > STAIR.x0 - 0.05 && sx < STAIR.x1 + 0.05 && z > STAIR.z0 && z < STAIR.z1) return ROOF + ((ROOF2 - ROOF) * (z - STAIR.z0)) / (STAIR.z1 - STAIR.z0);
          if (sx > W + WT + 0.9 && sx < STAIR.x1 + 0.05 && z >= STAIR.z1 && z < STAIR.land) return ROOF2;
          return null;
        });
        balu(side * STAIR.x1, STAIR.z0, side * STAIR.x1, STAIR.land, ROOF, ROOF - 0.3, ROOF2 + 3);
        walls.push([side * STAIR.x0, STAIR.z0, side * STAIR.x0, STAIR.z1, ROOF - 0.3, ROOF2 + 3]);
        balu(side * (W + WT + 1), STAIR.land, side * STAIR.x1, STAIR.land, ROOF2, ROOF - 0.3, ROOF2 + 3);
        const rx = side * (W + WT + 0.95);
        balu(rx, Z0 - WT - 1.15, rx, STAIR.z1, ROOF2, ROOF2 - 0.4);
        balu(rx, STAIR.land, rx, LEN + WT + 0.95, ROOF2, ROOF2 - 0.4);
        const kx = side * (SKY_X + 0.15);
        walls.push([kx, SKY_Z0 - 0.15, kx, CAT.z0, ROOF2 - 0.4, CAT.y - 0.25], [kx, CAT.z1, kx, SKY_Z1 + 0.15, ROOF2 - 0.4, CAT.y - 0.25]);
        steps(CAT.z0, CAT.z1, side * CAT.foot, side * CAT.x, ROOF2, CAT.y, true);
      }
      SURF.push((x, z) => (Math.abs(x) < W + WT + 1 && z > Z0 - WT - 1.2 && z < LEN + WT + 1 ? ROOF2 : null));
      for (const zz of [Z0 - WT - 1.15, LEN + WT + 0.95]) balu(-(W + WT + 0.95), zz, W + WT + 0.95, zz, ROOF2, ROOF2 - 0.4);
      walls.push([-SKY_X - 0.15, SKY_Z0 - 0.15, SKY_X + 0.15, SKY_Z0 - 0.15, ROOF2 - 0.4, CAT.y - 0.25], [-SKY_X - 0.15, SKY_Z1 + 0.15, SKY_X + 0.15, SKY_Z1 + 0.15, ROOF2 - 0.4, CAT.y - 0.25]);
      {
        const glassFloor = M.glass.clone(); glassFloor.opacity = 0.22; glassFloor.side = THREE.DoubleSide;
        slab(-CAT.x, CAT.x, CAT.y - 0.04, CAT.y, CAT.z0, CAT.z1, glassFloor);
        for (const zz of [CAT.z0, CAT.z1]) slab(-CAT.x, CAT.x, CAT.y - 0.16, CAT.y, zz - 0.06, zz + 0.06, M.steel);
        for (const xx of [-CAT.x, 0, CAT.x]) slab(xx - 0.06, xx + 0.06, CAT.y - 0.16, CAT.y, CAT.z0, CAT.z1, M.steel);
        for (const zz of [CAT.z0, CAT.z1]) balu(-CAT.foot, zz, CAT.foot, zz, CAT.y, ROOF2 - 0.2);
        SURF.push((x, z) => {
          if (z < CAT.z0 || z > CAT.z1) return null;
          const ax = Math.abs(x);
          if (ax <= CAT.x) return CAT.y;
          if (ax < CAT.foot) return CAT.y - ((CAT.y - ROOF2) * (ax - CAT.x)) / (CAT.foot - CAT.x);
          return null;
        });
      }
      {
        const yA = ROOF, yB = TER.height(BRIDGE.x1, (BRIDGE.z0 + BRIDGE.z1) / 2);
        const hAt = (x) => lerp(yA, yB, clamp((x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0), 0, 1));
        const len = Math.hypot(BRIDGE.x1 - BRIDGE.x0, yB - yA), tilt = Math.atan2(yB - yA, BRIDGE.x1 - BRIDGE.x0), zc = (BRIDGE.z0 + BRIDGE.z1) / 2;
        const seg = (xa, xb) => Math.hypot(xb - xa, hAt(xb) - hAt(xa));
        const deckG = new THREE.BoxGeometry(len, 0.08, BRIDGE.z1 - BRIDGE.z0); scaleUV(deckG, len / 2, 1);
        const deckM = new THREE.Mesh(deckG, M.deck);
        deckM.position.set((BRIDGE.x0 + BRIDGE.x1) / 2, (yA + yB) / 2 - 0.02, zc); deckM.rotation.z = tilt; deckM.castShadow = deckM.receiveShadow = true; R.add(deckM);
        for (const zz of [BRIDGE.z0 + 0.05, BRIDGE.z1 - 0.05]) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.12), M.glulam);
          beam.position.set((BRIDGE.x0 + BRIDGE.x1) / 2, (yA + yB) / 2 - 0.25, zz); beam.rotation.z = tilt; beam.castShadow = true; R.add(beam);
        }
        for (let x = BRIDGE.x0 + 4; x < BRIDGE.x1 - 2; x += 5.5) {
          const top = hAt(x) - 0.45, g = TER.height(x, zc);
          if (top - g > 0.4) for (const zz of [BRIDGE.z0 + 0.2, BRIDGE.z1 - 0.2]) slab(x - 0.09, x + 0.09, g - 0.3, top, zz - 0.09, zz + 0.09, M.steel);
        }
        const N = 8;
        for (let i = 0; i < N; i++) {
          const xa = lerp(BRIDGE.x0, BRIDGE.x1, i / N), xb = lerp(BRIDGE.x0, BRIDGE.x1, (i + 1) / N), ym = hAt((xa + xb) / 2);
          for (const zz of [BRIDGE.z0, BRIDGE.z1]) {
            slab(xa - 0.03, xa + 0.03, hAt(xa), hAt(xa) + 1.08, zz - 0.03, zz + 0.03, M.steel);
            for (const [mat, hh, dd, yy] of [[M.steel, 0.05, 0.07, 1.08], [stripMat, 0.015, 0.03, 1.05], [M.steel, 0.012, 0.012, 0.7], [M.steel, 0.012, 0.012, 0.35]]) {
              const m = new THREE.Mesh(new THREE.BoxGeometry(seg(xa, xb) + (mat === M.steel && hh > 0.04 ? 0.04 : 0), hh, dd), mat);
              m.position.set((xa + xb) / 2, ym + yy, zz); m.rotation.z = tilt; R.add(m);
            }
            walls.push([xa, zz, xb, zz, ym - 0.7, ym + 3]);
          }
        }
        SURF.push((x, z) => (x > BRIDGE.x0 - 0.05 && x < BRIDGE.x1 && z > BRIDGE.z0 && z < BRIDGE.z1 ? hAt(x) : null));
      }
      {
        slab(LOOK.x0, LOOK.x1, ROOF - 0.5, ROOF - 0.02, LOOK.z0, LOOK.z1, M.concrete);
        const g = new THREE.PlaneGeometry(LOOK.x1 - LOOK.x0, LOOK.z1 - LOOK.z0);
        g.rotateX(-Math.PI / 2); scaleUV(g, (LOOK.x1 - LOOK.x0) / 2, (LOOK.z1 - LOOK.z0) / 2);
        const top = new THREE.Mesh(g, M.deck);
        top.position.set((LOOK.x0 + LOOK.x1) / 2, ROOF + 0.005, (LOOK.z0 + LOOK.z1) / 2); top.receiveShadow = true; R.add(top);
        balu(LOOK.x0, LOOK.z0, LOOK.x0, LOOK.z1, ROOF);
        balu(LOOK.x0, LOOK.z0, LOOK.x1, LOOK.z0, ROOF);
        balu(LOOK.x0, LOOK.z1, LOOK.x1, LOOK.z1, ROOF);
        for (const z of [LOOK.z0 + 0.7, LOOK.z1 - 0.7]) {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.24, 8.1, 0.24), M.steel);
          strut.position.set(-17.45, 1.65, z); strut.rotation.z = 0.855; strut.castShadow = true; R.add(strut);
        }
        outBench(-19.6, -18.9, ROOF, LOOK.z0 + 1.2, LOOK.z1 - 1.2);
        SURF.push((x, z) => (x > LOOK.x0 && x < LOOK.x1 + 0.1 && z > LOOK.z0 && z < LOOK.z1 ? ROOF : null));
      }
      {
        const N = 40, cx = 6, cz = 24, rr = 130;
        for (let i = 0; i < N; i++) {
          const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
          walls.push([cx + Math.cos(a0) * rr, cz + Math.sin(a0) * rr, cx + Math.cos(a1) * rr, cz + Math.sin(a1) * rr]);
        }
      }

      SITE.attach(R, Z0);
      DASH.attach(R, Z0);

      // ---------- Doors to the rooms ----------
      const leaks = [];
      const lobbyTone = new THREE.Color(0xd9d4cb);
      for (const slot of SLOTS) {
        const def = ROOMS[slot.room];
        if (!def) continue;
        const d = slot.dir, t = new THREE.Vector3(d.z, 0, -d.x), turn = Math.atan2(d.x, d.z);
        const frame = doorFrame(0xa9825a, DOOR_HALF, DOOR_H, 0.34, 0.09);
        frame.position.copy(slot.base); frame.rotation.y = turn + Math.PI; R.add(frame);
        const plate = labelMesh([def.name], "ink", 1.5);
        plate.position.copy(slot.base).addScaledVector(d, -0.02).setY(DOOR_H + 0.55); plate.rotation.y = turn + Math.PI; R.add(plate);
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.05), new THREE.MeshBasicMaterial({ color: def.color }));
        stripe.scale.set(0.25, 0.6, 1); stripe.position.copy(slot.base).addScaledVector(d, -0.021).setY(DOOR_H + 0.2); stripe.rotation.y = turn + Math.PI; R.add(stripe);

        const L = LOBBY.corridor, CH = LOBBY.corridorH, CW = LOBBY.corridorHalf;
        const room = new THREE.Color(def.leak ?? def.color);
        const shadeWall = (geo, sign) => {
          const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
          for (let i = 0; i < pos.count; i++) {
            const k = THREE.MathUtils.inverseLerp(-L / 2, L / 2, sign * pos.getX(i));
            c.copy(lobbyTone).lerp(room.clone().multiplyScalar(0.45), smooth(k, 0.1, 1) * 0.85);
            cols.set([c.r, c.g, c.b], i * 3);
          }
          geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
          return geo;
        };
        const vestibule = new THREE.Group(), vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
        for (const s of [-1, 1]) {
          const m = new THREE.Mesh(shadeWall(new THREE.PlaneGeometry(L, CH, 10, 1), s), vmat);
          m.position.set(s * CW, CH / 2, L / 2); m.rotation.y = -s * Math.PI / 2; vestibule.add(m);
        }
        const vfloorGeo = new THREE.PlaneGeometry(CW * 2, L); vfloorGeo.rotateX(-Math.PI / 2); scaleUV(vfloorGeo, (CW * 2) / 3.2, L / 3.2);
        const vfloor = new THREE.Mesh(vfloorGeo, floorMat); vfloor.position.set(0, 0.001, L / 2);
        const vceilGeo = new THREE.PlaneGeometry(CW * 2, L); vceilGeo.rotateX(Math.PI / 2);
        const vceil = new THREE.Mesh(vceilGeo, M.ceiling); vceil.position.set(0, CH, L / 2);
        vestibule.add(vfloor, vceil);
        for (const s of [-1, 1]) { const stub = new THREE.Mesh(new THREE.PlaneGeometry(CW - DOOR_HALF, CH), vmat); stub.position.set(s * (CW + DOOR_HALF) / 2, CH / 2, 0.001); vestibule.add(stub); }
        const endWall = wallFaces(CW * 2, CH, new THREE.MeshStandardMaterial({ color: room.clone().multiplyScalar(0.3).lerp(lobbyTone, 0.2), roughness: 0.95 }), { x: 0, half: DOOR_HALF, h: DOOR_H }, null);
        endWall.position.set(0, 0, L); endWall.rotation.y = Math.PI; vestibule.add(endWall);
        const endFrame = doorFrame(def.frame ?? 0x2b2119); endFrame.position.set(0, 0, L - 0.05); endFrame.rotation.y = Math.PI; vestibule.add(endFrame);
        const spill = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, 3.2), new THREE.MeshBasicMaterial({ map: glowTex, color: room.clone().multiplyScalar(0.55), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
        spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.006, L - 0.9); vestibule.add(spill);
        const card = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_HALF * 4, DOOR_H * 1.6), new THREE.MeshBasicMaterial({ map: glowTex, color: room.clone().multiplyScalar(0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        card.position.set(0, DOOR_H / 2, L + 0.25); card.rotation.y = Math.PI; vestibule.add(card);
        vestibule.position.copy(slot.base); vestibule.rotation.y = turn; R.add(vestibule);
        const doorLight = new THREE.RectAreaLight(room, 1.4, DOOR_HALF * 2, DOOR_H);
        doorLight.position.copy(slot.base).addScaledVector(d, 0.15).setY(DOOR_H / 2);
        doorLight.lookAt(slot.base.clone().addScaledVector(d, -1).setY(DOOR_H / 2));
        R.add(doorLight);
        leaks.push({ slot, spill, card, base: spill.material.color.clone(), style: def.leakStyle, light: doorLight, power: doorLight.intensity });
        const atp = (along, across) => slot.base.clone().addScaledVector(d, along).addScaledVector(t, across);
        for (const s of [-1, 1]) {
          const p0 = atp(0, s * CW), p1 = atp(L, s * CW), q = atp(L, s * DOOR_HALF), r2 = atp(0, s * DOOR_HALF);
          walls.push([p0.x, p0.z, p1.x, p1.z], [p1.x, p1.z, q.x, q.z], [r2.x, r2.z, p0.x, p0.z]);
        }
      }

      // ---------- The main doors outside ----------
      {
        const DW = MAIN_DOOR.half * 2, DH = MAIN_DOOR.h, zf = LEN - 0.02, day = 0xdfe9f2;
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(DW + 0.1, DH + 0.05), new THREE.MeshBasicMaterial({ color: day, toneMapped: false, fog: false }));
        glow.position.set(0, DH / 2, LEN + WT + 0.05); glow.rotation.y = Math.PI; R.add(glow);
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b1814, roughness: 0.75, metalness: 0.15 });
        const barMat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.35, metalness: 0.8 });
        const lw = DW / 2 - 0.012;
        MAIN_DOOR.leaves = [-1, 1].map((s) => {
          const hinge = new THREE.Group(); hinge.userData.keep = true; hinge.position.set(s * DW / 2, 0, zf - 0.04);
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(lw, DH - 0.06, 0.06), leafMat);
          leaf.position.set(-s * lw / 2, (DH - 0.06) / 2 + 0.035, 0); leaf.castShadow = true; hinge.add(leaf);
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 10), barMat);
          bar.position.set(-s * (lw - 0.16), 1.15, -0.07); hinge.add(bar); R.add(hinge);
          return { hinge, s };
        });
        const T = 0.22, D2 = 0.18;
        const sur = (w, h, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, D2), M.steel); b.position.set(x, y, LEN - D2 / 2); R.add(b); };
        sur(DW + 2 * T, T, 0, DH + T / 2); sur(T, DH, -DW / 2 - T / 2, DH / 2); sur(T, DH, DW / 2 + T / 2, DH / 2);
        slab(-DW / 2 - 0.01, DW / 2 + 0.01, DH, DH + 0.01, LEN, LEN + WT, M.concrete);
        for (const s of [-1, 1]) slab(s * DW / 2 - 0.01, s * DW / 2 + 0.01, 0, DH, LEN, LEN + WT, M.concrete);
        const spill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, color: day, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
        spill.userData.keep = true; spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.012, LEN - 1.2); spill.scale.set(DW * 1.6, 3.2, 1); R.add(spill);
        MAIN_DOOR.spill = spill; MAIN_DOOR.spillZ = LEN;
        const plate = labelMesh(["Outside"], "ink", 1.5); plate.position.set(0, DH + T + 0.36, LEN - 0.03); plate.rotation.y = Math.PI; R.add(plate);
      }

      // ---------- Photos and empty frames ----------
      const emptyTex = canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = "#e9e5dc"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(60,55,48,0.35)"; g.lineWidth = 2; g.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8);
      }, { repeat: false });
      const emptyMat = new THREE.MeshStandardMaterial({ map: emptyTex, roughness: 0.95 });
      const emptyFrame = (w, h) => {
        const g = new THREE.Group();
        const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.045), mat(0x141414)); f.castShadow = true; g.add(f);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), emptyMat); m.position.z = 0.0235; g.add(m);
        return g;
      };
      const pools = [];
      const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffd9a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.9 });
      function hangGroup(items, at, ry, room) {
        const n = items.length, long = n === 1 ? 2.3 : n === 2 ? 1.55 : 1.15;
        const sizes = items.map((it) => {
          if (it.startsWith("?")) return it === "?tall" ? [long * 0.67, long] : [long, long * 0.67];
          const P2 = PHOTO[it];
          if (!P2) return [long, long * 0.67];
          return P2.w >= P2.h ? [long, (long * P2.h) / P2.w] : [(long * P2.w) / P2.h, long];
        });
        const gap = n === 1 ? 0 : 0.55;
        let total = sizes.reduce((s, [w]) => s + w, 0) + gap * (n - 1);
        const k = Math.min(1, (room - 1.4) / total); total *= k;
        const grp = new THREE.Group();
        let x = -total / 2;
        items.forEach((it, i) => {
          const [w, h] = sizes[i].map((v) => v * k), cx = x + w / 2; x += w + gap * k;
          const piece = it.startsWith("?") || !PHOTO[it] ? emptyFrame(w, h) : photoPiece(R, it, { long: Math.max(w, h), frame: 0x141414, border: 0.03, label: "card", labelSide: n === 1 ? 1 : 0, labelWidth: 0.3, matte: { size: 0.09 * Math.max(w, h), color: 0xf3f1eb } });
          piece.position.set(cx, 1.62, 0.03); grp.add(piece);
          const lampY = 1.62 + h / 2 + (it.startsWith("?") ? 0.1 : 0.09 * Math.max(w, h) + 0.1) + 0.12;
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.min(0.9, w * 0.6), 8), brass);
          bar.rotation.z = Math.PI / 2; bar.position.set(cx, lampY, 0.2);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.2), brass); arm.position.set(cx, lampY, 0.1);
          const pool = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.4, h + 1.8), poolMat); pool.position.set(cx, 1.62 + 0.15, 0.012);
          grp.add(bar, arm, pool); pools.push(pool);
        });
        grp.position.copy(at); grp.rotation.y = ry; R.add(grp);
      }
      for (const side of [-1, 1]) {
        const list = HANG[side < 0 ? "west" : "east"].slice();
        const doorsHere = SLOTS.filter((sl) => sl.dir.x === side && ROOMS[sl.room]).map((sl) => sl.base.z).sort((p, q) => p - q);
        const bays = [];
        let z = doorsHere[0] + DOOR_HALF;
        for (const dz of doorsHere.slice(1)) { bays.push([z, dz - DOOR_HALF]); z = dz + DOOR_HALF; }
        bays.push([z, LEN]);
        for (const [b0, b1] of bays) {
          const len = b1 - b0, groups = len > 9 ? 2 : 1;
          for (let gi = 0; gi < groups; gi++) {
            const items = list.shift() ?? ["?"];
            const c0 = b0 + (len * gi) / groups, c1 = b0 + (len * (gi + 1)) / groups;
            hangGroup(items, new THREE.Vector3(side * (W - 0.005), 0, (c0 + c1) / 2), -side * Math.PI / 2, c1 - c0);
          }
        }
      }
      if (MAIN) {
        const room = W - MAIN_DOOR.half - 0.4;
        HANG.far.forEach((items, i) => hangGroup(items, new THREE.Vector3((i ? 1 : -1) * (MAIN_DOOR.half + 0.4 + room / 2), 0, LEN - 0.005), Math.PI, room));
      }

      // ---------- The lower level: a gallery in the cliff ----------
      {
        const L = LOWER, Y = L.y, CEIL = Y + 3.6;
        const rampRail = (xa, za, xb, zb, ya, yb, n, block = 2.2) => {
          for (let i = 0; i < n; i++) {
            const k0 = i / n, k1 = (i + 1) / n;
            const pa = [lerp(xa, xb, k0), lerp(za, zb, k0), lerp(ya, yb, k0)], pb = [lerp(xa, xb, k1), lerp(za, zb, k1), lerp(ya, yb, k1)];
            const run = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), len = Math.hypot(run, pb[2] - pa[2]);
            const ym = (pa[2] + pb[2]) / 2, ry = -Math.atan2(pb[1] - pa[1], pb[0] - pa[0]), tilt = Math.atan2(pb[2] - pa[2], run);
            slab(pa[0] - 0.03, pa[0] + 0.03, pa[2], pa[2] + 1.08, pa[1] - 0.03, pa[1] + 0.03, M.steel);
            for (const [m, hh, dd, yy] of [[M.steel, 0.05, 0.07, 1.08], [stripMat, 0.015, 0.03, 1.05], [M.glass, 0.95, 0.02, 0.55]]) {
              const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, hh, dd), m);
              mesh.position.set((pa[0] + pb[0]) / 2, ym + yy, (pa[1] + pb[1]) / 2); mesh.rotation.set(0, ry, tilt, "YXZ"); R.add(mesh);
            }
            walls.push([pa[0], pa[1], pb[0], pb[1], ym - block, ym + 3]);
          }
        };
        const S = L.stair;
        steps(S.x0, S.x1, S.z0, S.z1, 0, Y);
        const sRun = Math.hypot(S.z1 - S.z0, Y);
        for (const sx of [S.x0 + 0.12, S.x1 - 0.12]) {
          const str = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, sRun), M.steel);
          str.position.set(sx, Y / 2 - 0.25, (S.z0 + S.z1) / 2); str.rotation.x = Math.atan2(-Y, S.z1 - S.z0); str.castShadow = true; R.add(str);
        }
        rampRail(S.x0, S.z0, S.x0, S.z1, 0, Y, 7);
        rampRail(S.x1, S.z0, S.x1, S.z1, 0, Y, 7);
        const zLow = S.z0 + (S.z1 - S.z0) * (3.8 / -Y);
        walls.push([S.x0, zLow, S.x1, zLow, Y - 0.5, Y + 1]);
        SURF.push((x, z) => (x > S.x0 - 0.05 && x < S.x1 + 0.05 && z > S.z0 && z < S.z1 ? (Y * (z - S.z0)) / (S.z1 - S.z0) : null));
        const T = L.terrace;
        slab(T.x0, T.x1, Y - 0.5, Y - 0.02, T.z0, T.z1, M.concrete);
        {
          const g = new THREE.PlaneGeometry(T.x1 - T.x0, T.z1 - T.z0); g.rotateX(-Math.PI / 2); scaleUV(g, (T.x1 - T.x0) / 2, (T.z1 - T.z0) / 2);
          const top = new THREE.Mesh(g, M.deck); top.position.set((T.x0 + T.x1) / 2, Y + 0.005, (T.z0 + T.z1) / 2); top.receiveShadow = true; R.add(top);
        }
        balu(T.x0, T.z0, T.x0, T.z1, Y); balu(T.x0, T.z0, S.x0, T.z0, Y); balu(S.x1, T.z0, T.x1, T.z0, Y);
        walls.push([S.x0, T.z0, S.x1, T.z0, Y - 0.5, Y + 2]);
        balu(T.x0, T.z1, T.x1, T.z1, Y);
        for (let z = T.z0 + 1.5; z < T.z1; z += 6.5) {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9.8, 0.22), M.steel);
          strut.position.set(-19.15, Y - 5, z); strut.rotation.z = 0.39; strut.castShadow = true; R.add(strut);
        }
        outBench(-20.6, -19.9, Y, 26, 33);
        SURF.push((x, z) => (x > T.x0 && x < T.x1 + 0.05 && z > T.z0 && z < T.z1 ? Y : null));
        const G = L.gallery;
        slab(G.x0 - 0.15, G.x0 + 0.15, Y, 0.02, T.z0, G.z0, M.concrete);
        slab(G.x0 - 0.15, G.x0 + 0.15, Y, 0.02, G.z1, T.z1, M.concrete);
        walls.push([G.x0 - 0.15, T.z0, G.x0 - 0.15, G.z0, Y - 0.5, Y + 3], [G.x0 - 0.15, G.z1, G.x0 - 0.15, T.z1, Y - 0.5, Y + 3]);
        for (const zz of [T.z0, T.z1]) slab(L.notchX - 0.1, G.x0, Y, 0.02, zz - 0.15, zz + 0.15, M.concrete);
        {
          const g = new THREE.PlaneGeometry(G.x1 - G.x0, G.z1 - G.z0); g.rotateX(-Math.PI / 2); scaleUV(g, (G.x1 - G.x0) / 3.2, (G.z1 - G.z0) / 3.2);
          const f = new THREE.Mesh(g, floorMat); f.position.set((G.x0 + G.x1) / 2, Y + 0.003, (G.z0 + G.z1) / 2); f.receiveShadow = true; R.add(f);
        }
        slab(G.x0 - 0.15, G.x1 + 0.3, CEIL, -0.33, G.z0 - 0.3, G.z1 + 0.3, M.concrete);
        const ceilLow = M.ceiling.clone(); ceilLow.emissive = new THREE.Color(0x4a4238);
        panel(G.x1 - G.x0, G.z1 - G.z0, ceilLow, (G.x0 + G.x1) / 2, CEIL - 0.005, (G.z0 + G.z1) / 2, 0, Math.PI / 2);
        panel(G.z1 - G.z0, CEIL - Y, M.plaster, G.x1, (Y + CEIL) / 2, (G.z0 + G.z1) / 2, -Math.PI / 2, 0, 3);
        panel(G.x1 - G.x0, CEIL - Y, M.plaster, (G.x0 + G.x1) / 2, (Y + CEIL) / 2, G.z0, 0, 0, 3);
        {
          const wx = G.x1 - G.x0, wy = CEIL - Y, g = new THREE.PlaneGeometry(wx, wy, 14, 6), pos = g.attributes.position, col = new Float32Array(pos.count * 3), rr = rng(733);
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i), edge = Math.min(wx / 2 - Math.abs(x), wy / 2 - Math.abs(y)), taper = clamp(edge / 0.9, 0, 1);
            const n = TER.fbm(x * 0.45 + 3, y * 0.6 + 11, 3);
            pos.setX(i, x + (rr() - 0.5) * 0.18 * taper); pos.setY(i, y + (rr() - 0.5) * 0.18 * taper);
            const depth = (0.1 + n * 0.8 + rr() * 0.2) * taper; pos.setZ(i, depth);
            const v = 0.14 + depth * 0.26 + rr() * 0.06; col.set([v * 1.12, v * 0.92, v * 0.74], i * 3);
          }
          g.setAttribute("color", new THREE.BufferAttribute(col, 3));
          const rock = new THREE.Mesh(g.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }));
          rock.geometry.computeVertexNormals(); rock.position.set((G.x0 + G.x1) / 2, (Y + CEIL) / 2, G.z1); rock.rotation.y = Math.PI; rock.castShadow = rock.receiveShadow = true; R.add(rock);
          walls.push([G.x0, G.z1 - 0.75, G.x1, G.z1 - 0.75, Y - 0.5, Y + 3]);
        }
        for (let z = G.z0 + 0.2; z < G.z1 - 0.1; z += 0.26) slab(G.x0 + 0.05, G.x1 - 0.05, CEIL - 0.13, CEIL - 0.01, z - 0.03, z + 0.03, M.glulam);
        slab(G.x1, G.x1 + 0.3, Y, CEIL, G.z0 - 0.3, G.z1 + 0.3, M.concrete);
        slab(G.x0, G.x1, Y, CEIL, G.z0 - 0.3, G.z0, M.concrete);
        slab(G.x0, G.x1, Y, CEIL, G.z1, G.z1 + 0.3, M.concrete);
        walls.push([G.x1, G.z0, G.x1, G.z1, Y - 0.5, Y + 3], [G.x0, G.z0, G.x1, G.z0, Y - 0.5, Y + 3], [G.x0, G.z1, G.x1, G.z1, Y - 0.5, Y + 3]);
        const D0 = (G.z0 + G.z1) / 2 - 1.6, D1 = (G.z0 + G.z1) / 2 + 1.6;
        slab(G.x0 - 0.01, G.x0 + 0.01, Y, CEIL, G.z0, D0, M.glass);
        slab(G.x0 - 0.01, G.x0 + 0.01, Y, CEIL, D1, G.z1, M.glass);
        slab(G.x0 - 0.01, G.x0 + 0.01, Y + 2.7, CEIL, D0, D1, M.glass);
        for (let k = 0; k <= 8; k++) { const mz = G.z0 + ((G.z1 - G.z0) * k) / 8; if (mz > D0 + 0.1 && mz < D1 - 0.1) continue; slab(G.x0 - 0.06, G.x0 + 0.06, Y, CEIL, mz - 0.05, mz + 0.05, M.steel); }
        for (const dz of [D0, D1]) slab(G.x0 - 0.06, G.x0 + 0.06, Y, CEIL, dz - 0.05, dz + 0.05, M.steel);
        slab(G.x0 - 0.06, G.x0 + 0.06, Y + 2.65, Y + 2.75, D0, D1, M.steel);
        slab(G.x0 - 0.3, G.x0 + 0.05, CEIL, 0.02, G.z0 - 0.3, G.z1 + 0.3, M.concrete);
        walls.push([G.x0, G.z0, G.x0, D0, Y - 0.5, Y + 3], [G.x0, D1, G.x0, G.z1, Y - 0.5, Y + 3]);
        SURF.push((x, z) => (x >= G.x0 - 0.05 && x < G.x1 && z > G.z0 && z < G.z1 ? Y : null));
        SURF.push((x, z) => (x > G.x0 - 0.3 && x < G.x1 + 0.5 && z > T.z0 - 0.5 && z < T.z1 + 0.5 && !inBuilding(x, z) ? 0 : null));
        const washL = new THREE.RectAreaLight(0xffe2bf, 5, 1.2, G.z1 - G.z0 - 2);
        washL.position.set(G.x1 - 2.2, CEIL - 0.17, (G.z0 + G.z1) / 2); washL.rotation.x = -Math.PI / 2; R.add(washL);
        slab(G.x1 - 2.3, G.x1 - 2.1, CEIL - 0.16, CEIL - 0.13, G.z0 + 1, G.z1 - 1, new THREE.MeshBasicMaterial({ color: 0xfff1de }));
        const used = new Set([...HANG.west, ...HANG.east, ...HANG.far].flat());
        const spare = PHOTOS.map((p) => p.stem).filter((s) => !used.has(s));
        const lower = [[spare[0] ?? "?"], ["?", spare[1] ?? "?"], ["?tall"]];
        const bay = (G.z1 - G.z0) / lower.length;
        lower.forEach((items, i) => hangGroup(items, new THREE.Vector3(G.x1 - 0.005, Y, G.z0 + bay * (i + 0.5)), -Math.PI / 2, bay));
        hangGroup(["?"], new THREE.Vector3((G.x0 + G.x1) / 2 + 1.5, Y, G.z0 + 0.005), 0, 5);
        hangGroup(["?tall"], new THREE.Vector3((G.x0 + G.x1) / 2 + 1.5, Y, G.z1 - 0.005), Math.PI, 5);
      }
      // ---------- The building lit up at night ----------
      const scallopTex = canvasTex(128, 128, (g, w, h) => {
        const img = g.createImageData(w, h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const up = 1 - y / (h - 1);
            const across = Math.exp(-((((x + 0.5) / w - 0.5) / 0.24) ** 2));
            const v = Math.pow(up, 1.8) * across * 0.9 + Math.pow(up, 9) * 0.25;
            const i = (y * w + x) * 4;
            img.data[i] = 255; img.data[i + 1] = 196; img.data[i + 2] = 140; img.data[i + 3] = Math.round(Math.min(1, v) * 255);
          }
        }
        g.putImageData(img, 0, 0);
      });
      const washMat = new THREE.MeshBasicMaterial({ map: scallopTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc98f, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const glowBits = [];
      const wash = (len, hgt, bay, x, y, z, ry) => {
        const g = new THREE.PlaneGeometry(len, hgt); scaleUV(g, len / bay, 1);
        const m = new THREE.Mesh(g, washMat); m.position.set(x, y + hgt / 2, z); m.rotation.y = ry; R.add(m); glowBits.push(m);
      };
      for (const side of [-1, 1]) {
        const nb = Math.floor((WZ1 - 0.5 - WZ0 - 1.2) / 1.75);
        wash(nb * 1.75, WH - 0.1, 1.75, side * (WING + WT + 0.25), 0.02, WZ0 + 1.2 + (nb * 1.75) / 2, side * Math.PI / 2);
        wash(WZ1 - FOYER, CL0 - WH - 0.35, 2.6, side * (W + WT + 0.02), WH + 0.33, (FOYER + WZ1) / 2, side * Math.PI / 2);
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(LEN - FOYER, CL1 - CL0), lanternMat);
        pane.position.set(side * (W + WT + 0.03), (CL0 + CL1) / 2, (FOYER + LEN) / 2); pane.rotation.y = side * Math.PI / 2; R.add(pane); glowBits.push(pane);
      }
      wash(W * 2 + WT * 2, RH - 0.5, 2.4, 0, 0.02, Z0 - WT - 0.03, Math.PI);
      wash(W * 2 + WT * 2, RH - 0.5, 2.4, 0, 0.02, LEN + WT + 0.03, 0);
      wash(LOWER.gallery.z1 - LOWER.gallery.z0, 2.4, 2.5, LOWER.gallery.x0 - 0.33, LOWER.y + 3.6, (LOWER.gallery.z0 + LOWER.gallery.z1) / 2, -Math.PI / 2);

      // ---------- Furniture & Rill ----------
      const blockers = [];
      const benchSteel = mat(0x1a1a1a);
      const RILL = { half: 0.42, curb: 0.11, top: 0.16, water: 0.115, z0: 13, z1: LEN - 4.5, gap: 2.4 };
      const rillNormal = canvasTex(128, 256, (g, w, h) => {
        const hgt = new Float32Array(w * h), r = rng(77);
        const waves = Array.from({ length: 9 }, () => [1 + Math.floor(r() * 3), 1 + Math.floor(r() * 6), r() * 6.28, 0.3 + r()]);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let v = 0; for (const [a, b, ph, amp] of waves) v += Math.sin((x / w) * a * 6.2832 + (y / h) * b * 6.2832 + ph) * amp;
          hgt[y * w + x] = v;
        }
        const img = g.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const atP = (xx, yy) => hgt[((yy + h) % h) * w + ((xx + w) % w)];
          const nx = (atP(x - 1, y) - atP(x + 1, y)) * 2.2, ny = (atP(x, y - 1) - atP(x, y + 1)) * 2.2, l = Math.hypot(nx, ny, 1);
          const i = (y * w + x) * 4;
          img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      }, { srgb: false });
      const rillGlow = canvasTex(64, 256, (g, w, h) => {
        g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
        const r = rng(78);
        for (let i = 0; i < 26; i++) {
          const x = r() * w, y = r() * h, rad = 4 + r() * 16;
          for (const oy of [-h, 0, h]) {
            const grad = g.createRadialGradient(x, y + oy, 0, x, y + oy, rad);
            grad.addColorStop(0, `rgba(255,255,255,${0.35 + r() * 0.5})`); grad.addColorStop(1, "rgba(255,255,255,0)");
            g.fillStyle = grad; g.fillRect(x - rad, y + oy - rad, rad * 2, rad * 2);
          }
        }
      });
      const rillMat = new THREE.MeshStandardMaterial({
        color: 0x08151a, roughness: 0.03, metalness: 0.15, envMapIntensity: 1.6,
        normalMap: rillNormal, normalScale: new THREE.Vector2(0.045, 0.045),
        emissive: 0x2bd9ff, emissiveMap: rillGlow, emissiveIntensity: 0,
      });
      const rillStone = new THREE.MeshStandardMaterial({ color: 0x2b2d2f, roughness: 0.55 });
      const rillLine = new THREE.MeshBasicMaterial({ color: 0xffc58a, toneMapped: false });
      const rillPools = [];
      {
        const n = Math.max(1, Math.round((RILL.z1 - RILL.z0 + RILL.gap) / 12));
        const len = (RILL.z1 - RILL.z0 - RILL.gap * (n - 1)) / n, o = RILL.half + RILL.curb;
        for (let i = 0; i < n; i++) {
          const a = RILL.z0 + i * (len + RILL.gap), b = a + len;
          slab(-o, -RILL.half, 0, RILL.top, a, b, rillStone);
          slab(RILL.half, o, 0, RILL.top, a, b, rillStone);
          slab(-RILL.half, RILL.half, 0, RILL.top, a, a + RILL.curb, rillStone);
          slab(-RILL.half, RILL.half, 0, RILL.top, b - RILL.curb, b, rillStone);
          const wgeo = new THREE.PlaneGeometry(RILL.half * 2, len - RILL.curb * 2); wgeo.rotateX(-Math.PI / 2);
          const rw = new THREE.Mesh(wgeo, rillMat); rw.position.set(0, RILL.water, (a + b) / 2); rw.receiveShadow = true; rw.userData.keep = true; R.add(rw); rillPools.push(rw);
          for (const sx of [-1, 1]) {
            const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, len - RILL.curb * 2 - 0.1), rillLine);
            line.position.set(sx * (RILL.half - 0.012), RILL.top - 0.03, (a + b) / 2); line.userData.keep = true; R.add(line); glowBits.push(line);
          }
          walls.push([-o, a, o, a, -0.5, 2], [-o, b, o, b, -0.5, 2], [-o, a, -o, b, -0.5, 2], [o, a, o, b, -0.5, 2]);
          for (const sx of [-1, 1]) {
            const bz = a + len * (sx < 0 ? 0.32 : 0.68), bench = new THREE.Group();
            const top = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 2.0), M.glulam); top.position.y = 0.45; top.castShadow = top.receiveShadow = true; bench.add(top);
            for (const dz of [-0.85, 0.85]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.05), benchSteel); leg.position.set(0, 0.21, dz); leg.castShadow = true; bench.add(leg); }
            const bx = sx * 1.75; bench.position.set(bx, 0, bz); R.add(bench);
            walls.push([bx - 0.3, bz - 1, bx - 0.3, bz + 1, -0.5, 2], [bx + 0.3, bz - 1, bx + 0.3, bz + 1, -0.5, 2], [bx - 0.3, bz - 1, bx + 0.3, bz - 1, -0.5, 2], [bx - 0.3, bz + 1, bx + 0.3, bz + 1, -0.5, 2]);
          }
        }
        rillNormal.repeat.set(0.5, (len - RILL.curb * 2) / (RILL.half * 2 * 6));
        rillGlow.repeat.copy(rillNormal.repeat);
      }
      {
        const zf = Z0 - WT, fx0 = -W - WT + 0.15, fx1 = W + WT - 0.15;
        for (let x = fx0; x <= fx1 + 0.001; x += 0.32) { if (Math.abs(x) < 0.85) continue; slab(x - 0.04, x + 0.04, 0.25, RH - 0.25, zf - 0.22, zf, M.timber); }
        slab(-0.68, -0.6, 1.12, RH - 1.12, zf - 0.24, zf, M.steel);
        slab(0.6, 0.68, 1.12, RH - 1.12, zf - 0.24, zf, M.steel);
        slab(-0.68, 0.68, 1.12, 1.2, zf - 0.24, zf, M.steel);
        slab(-0.68, 0.68, RH - 1.2, RH - 1.12, zf - 0.24, zf, M.steel);
        walls.push([-W - WT, zf - 0.24, W + WT, zf - 0.24, -99, 8.3]);
        for (const [px, pz, s] of [[-7, -9.5, 0.85], [1.5, -11.2, 0.75], [10, -8.5, 0.9]]) {
          slab(px - 1, px + 1, 0, 0.55, pz - 1, pz + 1, M.concrete);
          const tree = new THREE.Mesh(broadGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
          tree.scale.setScalar(s); tree.position.set(px, 0.5, pz); tree.rotation.y = px * 1.7; tree.castShadow = true; R.add(tree);
          blockers.push({ x: px, z: pz, r: 1.25 });
        }
        outBench(-4.6, -4.1, 0, -10.6, -8);
      }
      for (const [px, pz] of [[-4.3, 8.4], [4.3, 8.4]]) {
        slab(px - 0.8, px + 0.8, 0, 0.6, pz - 0.8, pz + 0.8, M.concrete);
        const tree = new THREE.Mesh(broadGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
        tree.scale.setScalar(0.62); tree.position.set(px, 0.55, pz); tree.rotation.y = px; tree.castShadow = true; R.add(tree);
        blockers.push({ x: px, z: pz, r: 1.05 });
      }

      // ---------- Sunbeams & Dust Motes ----------
      const shaftU = { uL: { value: new THREE.Vector3(0, 1, 0) }, uC: { value: new THREE.Color(0) }, uM: { value: 1 }, uTime: WX.U.time };
      const SHAFT_DEFS = `
        #define HH ${H.toFixed(2)}
        #define HW ${W.toFixed(2)}
        #define HZ0 ${Z0.toFixed(2)}
        #define HZ1 ${LEN.toFixed(2)}
        #define SX ${SKY_X.toFixed(2)}
        #define SZ0 ${SKY_Z0.toFixed(2)}
        #define SZ1 ${SKY_Z1.toFixed(2)}
        #define CL0 ${CL0.toFixed(2)}
        #define CL1 ${CL1.toFixed(2)}
        #define FOY ${FOYER.toFixed(2)}
        uniform vec3 uL; uniform vec3 uC; uniform float uTime;
        float shaftAt(vec3 p) {
          float cl = 0.0;
          if (abs(uL.x) > 0.05) {
            vec3 c = p + uL * ((sign(uL.x) * HW - p.x) / uL.x);
            cl = step(CL0, c.y) * step(c.y, CL1) * step(FOY, c.z) * step(c.z, HZ1);
            cl *= smoothstep(0.06, 0.14, abs(mod(c.z - SZ0 + 1.75, 3.5) - 1.75));
          }
          if (p.y > HH - 0.7) return cl;
          vec3 q = p + uL * ((HH - p.y) / uL.y);
          float lit = step(abs(q.x), SX) * step(SZ0, q.z) * step(q.z, SZ1);
          for (int k = 0; k < 2; k++) {
            float y = HH - 0.7 + float(k) * 0.7;
            float zb = p.z + uL.z * ((y - p.y) / uL.y);
            lit *= smoothstep(0.1, 0.2, abs(mod(zb - SZ0 + 1.75, 3.5) - 1.75));
          }
          return max(lit, cl);
        }
        float dHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float dNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(dHash(i), dHash(i + vec3(1, 0, 0)), f.x), mix(dHash(i + vec3(0, 1, 0)), dHash(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(dHash(i + vec3(0, 0, 1)), dHash(i + vec3(1, 0, 1)), f.x), mix(dHash(i + vec3(0, 1, 1)), dHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`;
      const shaftMat = new THREE.ShaderMaterial({
        uniforms: shaftU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
        vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `
          varying vec3 vW; ${SHAFT_DEFS}
          #define STEPS ${Q.density < 0.6 ? 14 : 30}
          void main() {
            vec3 ro = cameraPosition, rd = normalize(vW - ro);
            float tFar = distance(vW, ro);
            vec3 lo = vec3(-HW, 0.0, HZ0), hi = vec3(HW, HH, HZ1), inv = 1.0 / rd;
            vec3 tmin = min((lo - ro) * inv, (hi - ro) * inv);
            float tNear = max(0.0, max(tmin.x, max(tmin.y, tmin.z))), len = max(0.0, tFar - tNear), dt = len / float(STEPS);
            vec2 fc = mod(floor(gl_FragCoord.xy), 4.0);
            float jit = (mod(fc.x * 2.0 + fc.y * 3.0, 4.0) * 4.0 + mod(fc.x + fc.y * 2.0, 4.0)) / 16.0;
            float acc = 0.0;
            for (int i = 0; i < STEPS; i++) {
              vec3 p = ro + rd * (tNear + (float(i) + jit) * dt);
              float lit = shaftAt(p);
              if (lit > 0.0) acc += lit * (0.55 + 0.9 * dNoise(p * 0.7 + vec3(0.0, uTime * 0.05, uTime * 0.08))) * dt;
            }
            float phase = 0.55 + 0.9 * pow(max(0.0, dot(rd, uL)), 4.0);
            gl_FragColor = vec4(uC * acc * phase, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(W * 2 - 0.02, H - 0.02, LEN - Z0 - 0.02), shaftMat);
      shaft.position.set(0, H / 2, (Z0 + LEN) / 2); shaft.renderOrder = 8; shaft.frustumCulled = false; shaft.userData.keep = true; R.add(shaft);
      const MOTES = Math.round(2600 * Math.max(0.4, Q.density)), moteGeo = new THREE.BufferGeometry();
      {
        const r = rng(91), pos = new Float32Array(MOTES * 3);
        for (let i = 0; i < MOTES; i++) pos.set([(r() * 2 - 1) * (W - 0.2), 0.2 + r() * (H - 1), Z0 + 0.3 + r() * (LEN - Z0 - 0.6)], i * 3);
        moteGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      }
      const moteMat = new THREE.ShaderMaterial({
        uniforms: shaftU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `
          ${SHAFT_DEFS}
          varying float vA;
          void main() {
            vec3 p = position; float s = dHash(p);
            p += vec3(sin(uTime * 0.13 + s * 40.0), 0.0, cos(uTime * 0.11 + s * 31.0)) * 0.35;
            p.y = mod(p.y - uTime * (0.01 + s * 0.02), HH - 2.0) + 0.2;
            p.z = HZ0 + 0.3 + mod(p.z + uTime * 0.03 - HZ0 - 0.3, HZ1 - HZ0 - 0.6);
            vA = shaftAt(p) * (0.4 + 0.6 * sin(uTime * (1.0 + s * 2.0) + s * 60.0) * 0.5 + 0.3);
            vec4 mv = viewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = vA > 0.0 ? clamp(26.0 / -mv.z, 1.0, 4.0) : 0.0;
          }`,
        fragmentShader: `
          uniform vec3 uC; uniform float uM; varying float vA;
          void main() {
            float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vA;
            gl_FragColor = vec4(uC * 7.0 * uM * a, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const motes = new THREE.Points(moteGeo, moteMat); motes.frustumCulled = false; motes.renderOrder = 8; motes.userData.keep = true; R.add(motes);

      // World-space texture grid alignment & static batching
      {
        const TILE = new Map([[M.concrete, 3], [M.plaster, 3], [M.timber, 2.5], [M.paving, 2.4], [M.deck, 2], [floorMat, 3.2], [M.greenRoof, 5]]);
        const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), seen = new Set();
        R.root.updateMatrixWorld(true);
        R.root.traverse((o) => {
          if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
          const s = TILE.get(o.material);
          if (!s || !o.geometry.attributes.uv || !o.geometry.attributes.normal) return;
          if (seen.has(o.geometry)) o.geometry = o.geometry.clone();
          seen.add(o.geometry);
          const P2 = o.geometry.attributes.position, N2 = o.geometry.attributes.normal, UV = o.geometry.attributes.uv;
          nm.getNormalMatrix(o.matrixWorld);
          for (let i = 0; i < P2.count; i++) {
            p.fromBufferAttribute(P2, i).applyMatrix4(o.matrixWorld);
            n.fromBufferAttribute(N2, i).applyMatrix3(nm);
            const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
            let u, v;
            if (ay >= ax && ay >= az) { u = p.x; v = n.y > 0 ? -p.z : p.z; }
            else if (ax >= az) { u = n.x > 0 ? -p.z : p.z; v = p.y; }
            else { u = n.z > 0 ? p.x : -p.x; v = p.y; }
            UV.setXY(i, u / s, v / s);
          }
          UV.needsUpdate = true;
        });
      }
      mergeStatic(R.root);

      // ---------- Weather ----------
      const ROOFS = `
        if (p.x > -7.4 && p.x < 7.4 && p.z > -2.6 && p.z < 55.4 && p.y < 9.7) return true;
        if (abs(p.x) < 13.1 && p.z > 8.9 && p.z < 51.1 && p.y < 4.95) return true;
        if (p.x > -14.3 && p.x < -4.9 && p.z > 13.9 && p.z < 34.1 && p.y < -2.3) return true;`;
      const roofed = (x, y, z) => (x > -7.4 && x < 7.4 && z > -2.6 && z < 55.4 && y < 9.7) || (Math.abs(x) < 13.1 && z > 8.9 && z < 51.1 && y < 4.95) || (x > -14.3 && x < -4.9 && z > 13.9 && z < 34.1 && y < -2.3);
      const rain = WX.makeRain({ count: Math.round(36000 * Math.max(0.4, Q.density)), roofs: ROOFS });
      scene.add(rain.mesh);
      const debris = WX.makeDebris({ roofs: ROOFS });
      scene.add(debris.mesh);
      const mist = WX.makeMist({ center: new THREE.Vector2(-560, 60), radius: 950, heights: [6, 12, 18, 24].map((d) => TER.LAKE + d) });
      scene.add(mist.group);
      refl.keep.add(mist.group);
      const birds = WX.makeBirds({ center: new THREE.Vector3(-140, -8, 30) });
      scene.add(birds.mesh);
      const flutter = (() => {
        const r = rng(58), homes = [];
        for (let i = 0; i < 4000 && homes.length < 220 * 3; i++) {
          const x = -24 + r() * 70, z = -30 + r() * 105;
          if ((Math.abs(x) < 15 && z > -4 && z < 57) || (x > -22 && x < -4.5 && z > -1 && z < 39) || TER.padDist(x, z) < 2) continue;
          const h = TER.height(x, z);
          if (h < TER.LAKE + 3) continue;
          homes.push(x, h, z);
        }
        return WX.makeButterflies(new Float32Array(homes));
      })();
      R.add(flutter.mesh);
      const garden = NIGHT.build(R, { landMat, waterMat: M.water, roofs: ROOFS, avoid: (x, z) => (x > -19.5 && x < -5 && z > -0.8 && z < 10.8) || (x > -22 && x < -4.5 && z > 9.5 && z < 39) });
      const SPL = 320, splashGeo = new THREE.RingGeometry(0.78, 1, 16);
      splashGeo.rotateX(-Math.PI / 2);
      const splashMat = new THREE.MeshBasicMaterial({ color: 0x9aa6b2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      splashMat.userData.noClip = true;
      const splashes = new THREE.InstancedMesh(splashGeo, splashMat, SPL);
      splashes.setColorAt(0, new THREE.Color()); splashes.frustumCulled = false; scene.add(splashes);
      const spl = Array.from({ length: SPL }, () => ({ x: 0, y: -999, z: 0, age: Math.random(), life: 0.22 + Math.random() * 0.2 }));
      const sm4 = new THREE.Matrix4(), sq = new THREE.Quaternion(), sv = new THREE.Vector3(), ss = new THREE.Vector3();
      const lightning = WX.makeLightning(scene, (x, z) => TER.height(x, z), () => camera.position, (dist, k) => regions.lobby.audio?.api?.thunder?.(dist, k));

      // ---------- Where you can stand ----------
      const inBuilding = (x, z) => x > -WING - WT && x < WING + WT && z > Z0 - WT && z < LEN + WT;
      const inHall = (x, z) => Math.abs(x) < W && z > Z0 && z < LEN;
      const onDeck = (x, z) => x > DECK.x0 - 0.3 && x < DECK.x1 && z > DECK.z0 - 0.3 && z < DECK.z1 + 0.3;
      const PAD = (GEMINI_CITY ? buildCityPadG : buildCityPad)({ R, SURF, skyCity, walls });
      const car = (GEMINI_CITY ? buildCityCarG : buildCityCar)({ R, C: skyCity.C, PAD });

      // ---------- The Lander (thin-air supersonic cruise & ~60 s autopilot to 18 km!) ----------
      const landerOurs = (() => {
        const LG = 6.5, MAIN = 1.5 * 6.5, FULL = 2.6 * 6.5, RCS = 3.0;
        const CRUISE = 320, ACC = 18;
        // Thin-air altitude multiplier: 1x near ground -> 3.2x in the stratosphere (> 12 km),
        // so the 18 km climb/descent takes ~60 seconds and cruise reaches supersonic speeds!
        const airK = (y) => 1 + smooth(y, 1500, 12000) * 2.2;
        const B = 3.0, SH = 1.5, C0 = B + SH, WY = C0 + 1.35, DOOR_H2 = 2.12;
        const FORE = { z: -2.3, r: 1.8, h: 2.5, key: "fore", windows: [[0, WY, 0.9], [1.5, WY + 0.1, 0.42], [-1.5, WY + 0.1, 0.42]], doors: [Math.PI] };
        const AFT = { z: 2.4, r: 2.05, h: 2.7, key: "aft", windows: [[1.3, WY, 0.42], [-1.3, WY, 0.42], [2.1, WY, 0.42], [-2.1, WY, 0.42], [Math.PI, WY + 0.25, 0.34]], doors: [0] };
        const DRUMS = [FORE, AFT];
        const HATCH = { x: 0, z: AFT.z + 0.7, r: 0.5 }, HELM = { x: 0, z: FORE.z + 0.05 };
        const SZ = 0.15, SX = 2.25, SL = 4.4;
        const root = new THREE.Group(); root.userData.keep = true;
        const creamBase = new THREE.MeshStandardMaterial({ color: 0xe6dfcc, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
        const creamPlain = creamBase.clone();
        const dark = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.5, metalness: 0.6 });
        const brassL = new THREE.MeshStandardMaterial({ color: 0xb58f4c, roughness: 0.32, metalness: 0.85 });
        const steel = new THREE.MeshStandardMaterial({ color: 0x9da2a8, roughness: 0.3, metalness: 0.8 });
        const tankM = new THREE.MeshStandardMaterial({ color: 0x8d9c8b, roughness: 0.45, metalness: 0.3 });
        const foil = new THREE.MeshStandardMaterial({ color: 0xd6a03c, roughness: 0.32, metalness: 0.9, flatShading: true, side: THREE.DoubleSide });
        const nozM = new THREE.MeshStandardMaterial({ color: 0x3b3c40, roughness: 0.45, metalness: 0.8, side: THREE.DoubleSide });
        const glass = new THREE.MeshStandardMaterial({ color: 0xa9c4ce, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.6 });
        const floorM = new THREE.MeshStandardMaterial({ color: 0x6b655a, roughness: 0.85, metalness: 0.1 });
        const seatM = new THREE.MeshStandardMaterial({ color: 0x7a4a32, roughness: 0.8 });
        const screenM = new THREE.MeshBasicMaterial({ color: 0x2f7a48 });
        const amberM = new THREE.MeshBasicMaterial({ color: 0x8a5a1c });
        const put = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; root.add(o); return o; };
        const rod = (a, b, r, m) => {
          const d = new THREE.Vector3().subVectors(b, a);
          const g = new THREE.CylinderGeometry(r, r, d.length(), 8).translate(0, d.length() / 2, 0);
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
          return put(g, m, a.x, a.y, a.z);
        };
        const V = (x, y, z) => new THREE.Vector3(x, y, z);
        const cutMat = (base, D2, minR, windows, tag) => {
          const m = base.clone();
          const wrap = (th) => `(mod(atan(vLand.x, -vLand.z) - ${th.toFixed(4)} + 3.14159265, 6.2831853) - 3.14159265) * ${D2.r.toFixed(3)}`;
          m.onBeforeCompile = (sh) => {
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLand;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLand = position;");
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLand;").replace("void main() {", `void main() {
              if (length(vLand.xz) > ${minR.toFixed(3)}) {
                ${windows ? D2.windows.map(([th, y, r]) => `{ float da = ${wrap(th)}; float dy = vLand.y - ${y.toFixed(3)}; if (da * da + dy * dy < ${(r * r).toFixed(4)}) discard; }`).join("\n") : ""}
                ${D2.doors.map((th) => `{ float da = ${wrap(th)}; if (abs(da) < 0.62 && vLand.y > ${(C0 - 0.05).toFixed(3)} && vLand.y < ${(C0 + DOOR_H2).toFixed(3)}) discard; }`).join("\n")}
              }`);
          };
          m.customProgramCacheKey = () => `lander2${D2.key}${tag}`;
          return m;
        };
        const linerTex = canvasTex(256, 256, (g, w, h) => {
          g.fillStyle = "#8e8a80"; g.fillRect(0, 0, w, h);
          for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
            const x = i * 128, y = j * 128, gr = g.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 80);
            gr.addColorStop(0, "#a29d92"); gr.addColorStop(1, "#77736a"); g.fillStyle = gr; g.fillRect(x + 3, y + 3, 122, 122);
          }
          g.fillStyle = "#4a4740";
          for (let i = 0; i <= 2; i++) { g.fillRect(i * 128 - 2, 0, 4, h); g.fillRect(0, i * 128 - 2, w, 4); }
          g.fillStyle = "#c9c2b2";
          for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i % 4) * 64 + 8, Math.floor(i / 4) * 64 + 8, 2.2, 0, Math.PI * 2); g.fill(); }
        });
        linerTex.repeat.set(16, 3);
        const linerBase = new THREE.MeshStandardMaterial({ map: linerTex, roughness: 0.85, side: THREE.BackSide, emissive: 0xffd2a0, emissiveIntensity: 0 });
        const linerDouble = linerBase.clone(); linerDouble.side = THREE.DoubleSide;
        const liners = [linerDouble], glows = [];
        const cabinGlowM = new THREE.MeshBasicMaterial({ color: 0xffc27a, toneMapped: false });
        const lampM = new THREE.MeshBasicMaterial({ color: 0xfff0d8, toneMapped: false });
        for (const D2 of DRUMS) {
          const C1 = C0 + D2.h; D2.C1 = C1;
          put(new THREE.CylinderGeometry(D2.r, D2.r, D2.h, 56, 1, true).translate(0, (C0 + C1) / 2, 0), cutMat(creamBase, D2, D2.r - 0.05, true, "hull"), 0, 0, D2.z);
          for (const y of [C0 + 0.04, C1 - 0.04, C0 + 0.55]) {
            if (y > C0 + DOOR_H2) { put(new THREE.TorusGeometry(D2.r + 0.02, 0.045, 6, 48).rotateX(Math.PI / 2), dark, 0, y, D2.z); continue; }
            const gap = 0.7 / D2.r, door = D2.doors[0];
            const o = put(new THREE.TorusGeometry(D2.r + 0.02, 0.045, 6, 48, Math.PI * 2 - gap * 2).rotateX(Math.PI / 2), dark, 0, y, D2.z);
            o.rotation.y = -(door - Math.PI / 2 + gap);
          }
          { const b = 0.36, Rs = (D2.r * D2.r + b * b) / (2 * b), ph = Math.asin(D2.r / Rs); put(new THREE.SphereGeometry(Rs, 48, 8, 0, Math.PI * 2, 0, ph), creamPlain, 0, C1 - Rs * Math.cos(ph), D2.z); }
          {
            const s = new THREE.Shape(); s.absarc(0, 0, D2.r - 0.02, 0, Math.PI * 2, false);
            if (D2 === AFT) { const h = new THREE.Path(); h.absarc(HATCH.x, -(HATCH.z - D2.z), HATCH.r, 0, Math.PI * 2, true); s.holes.push(h); }
            put(new THREE.ShapeGeometry(s, 48).rotateX(-Math.PI / 2), floorM, 0, C0 + 0.005, D2.z).castShadow = false;
          }
          const lm = cutMat(linerBase, D2, D2.r - 0.09, true, "liner"); liners.push(lm);
          put(new THREE.CylinderGeometry(D2.r - 0.04, D2.r - 0.04, D2.h - 0.04, 56, 1, true).translate(0, (C0 + C1) / 2, 0), lm, 0, 0, D2.z).castShadow = false;
          put(new THREE.CircleGeometry(D2.r - 0.04, 48).rotateX(Math.PI / 2).translate(0, C1 - 0.03, 0), lm, 0, 0, D2.z).castShadow = false;
          const gm = cutMat(cabinGlowM, D2, D2.r - 0.15, false, "glow"); glows.push(gm);
          put(new THREE.CylinderGeometry(D2.r - 0.1, D2.r - 0.1, D2.h - 0.1, 32, 1, true).translate(0, (C0 + C1) / 2, 0), gm, 0, 0, D2.z).castShadow = false;
          put(new THREE.CylinderGeometry(0.32, 0.36, 0.05, 20), lampM, 0, C1 - 0.07, D2.z).castShadow = false;
          for (const [th, y, r] of D2.windows) {
            const d = V(Math.sin(th), 0, -Math.cos(th)), b = r * 0.22, Rs = (r * r + b * b) / (2 * b), ph = Math.asin(r / Rs);
            const base = d.clone().multiplyScalar(D2.r - 0.01).setY(y); base.z += D2.z;
            const cap = put(new THREE.SphereGeometry(Rs, 32, 8, 0, Math.PI * 2, 0, ph), glass);
            cap.castShadow = false; cap.quaternion.setFromUnitVectors(V(0, 1, 0), d); cap.position.copy(base).addScaledVector(d, -Rs * Math.cos(ph));
            const ringO = put(new THREE.TorusGeometry(r + 0.05, 0.06, 8, 40), brassL, base.x, base.y, base.z);
            ringO.quaternion.setFromUnitVectors(V(0, 0, 1), d);
            const u = V(Math.cos(th), 0, Math.sin(th));
            for (let i = 0; i < 10; i++) {
              const q = (i / 10) * Math.PI * 2;
              put(new THREE.SphereGeometry(0.03, 6, 4), dark).position.copy(base).addScaledVector(u, Math.cos(q) * (r + 0.05)).add(V(0, Math.sin(q) * (r + 0.05), 0)).addScaledVector(d, 0.06);
            }
            const gk = put(new THREE.TorusGeometry(r + 0.02, 0.025, 8, 40), dark);
            gk.position.copy(d.clone().multiplyScalar(D2.r - 0.045)).setY(y); gk.position.z += D2.z; gk.quaternion.setFromUnitVectors(V(0, 0, 1), d); gk.castShadow = false;
          }
        }
        const CZ0 = FORE.z + Math.sqrt((FORE.r - 0.02) ** 2 - 0.65 ** 2), CZ1 = AFT.z - Math.sqrt((AFT.r - 0.02) ** 2 - 0.65 ** 2);
        const CH = 2.4, PORT_Y = WY;
        {
          const len = CZ1 - CZ0, mid = (CZ0 + CZ1) / 2;
          for (const sx of [-1, 1]) {
            const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, CH); s.lineTo(-len / 2, CH); s.lineTo(-len / 2, 0);
            const h = new THREE.Path(); h.absarc(0, PORT_Y - C0, 0.22, 0, Math.PI * 2, true); s.holes.push(h);
            put(new THREE.ShapeGeometry(s, 24).rotateY(sx * Math.PI / 2), creamPlain, sx * 0.65, C0, mid);
            put(new THREE.ShapeGeometry(s, 24).rotateY(sx * Math.PI / 2), linerDouble, sx * 0.62, C0, mid).castShadow = false;
            put(new THREE.TorusGeometry(0.26, 0.045, 8, 28), brassL, sx * 0.67, PORT_Y, mid).rotation.y = Math.PI / 2;
            const pg = put(new THREE.CircleGeometry(0.22, 24), glass, sx * 0.65, PORT_Y, mid); pg.rotation.y = Math.PI / 2; pg.castShadow = false;
          }
          put(new THREE.BoxGeometry(1.42, 0.08, len), creamPlain, 0, C0 + CH, mid);
          put(new THREE.PlaneGeometry(1.24, len).rotateX(Math.PI / 2), linerDouble, 0, C0 + CH - 0.05, mid).castShadow = false;
          put(new THREE.PlaneGeometry(1.3, len + 0.1).rotateX(-Math.PI / 2), floorM, 0, C0 + 0.005, mid).castShadow = false;
          for (const z of [CZ0 + 0.02, CZ1 - 0.02]) {
            for (const sx of [-1, 1]) put(new THREE.BoxGeometry(0.08, DOOR_H2, 0.1), dark, sx * 0.62, C0 + DOOR_H2 / 2, z);
            put(new THREE.BoxGeometry(1.32, 0.1, 0.1), dark, 0, C0 + DOOR_H2 + 0.03, z);
          }
        }
        const k8 = Math.cos(Math.PI / 8), octPts = [];
        for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (Math.PI / 4); octPts.push([Math.cos(a) * SX / k8, Math.sin(a) * SL / k8]); }
        {
          const g = new THREE.CylinderGeometry(1, 1, SH, 8, 3, true).rotateY(Math.PI / 8).scale(SX / k8, 1, SL / k8).translate(0, B + SH / 2, SZ);
          const p = g.attributes.position;
          for (let i = 0; i < p.count; i++) { const k = 1 + (TER.hash(i * 7, 3) - 0.5) * 0.03; p.setX(i, p.getX(i) * k); p.setZ(i, SZ + (p.getZ(i) - SZ) * k); p.setY(i, p.getY(i) + (TER.hash(i, 11) - 0.5) * 0.04); }
          g.computeVertexNormals(); put(g, foil);
          for (const [y, flip, m] of [[B, 1, foil], [C0 - 0.03, -1, dark]]) {
            const s = new THREE.Shape(); octPts.forEach(([x, z], i) => (i ? s.lineTo(x, flip * (z + SZ)) : s.moveTo(x, flip * (z + SZ)))); s.closePath();
            const h = new THREE.Path(); h.absarc(HATCH.x, flip * HATCH.z, HATCH.r, 0, Math.PI * 2, true); s.holes.push(h);
            put(new THREE.ShapeGeometry(s, 24).rotateX(flip * Math.PI / 2), m, 0, y, 0);
          }
          put(new THREE.CylinderGeometry(1, 1, 0.12, 8, 1, true).rotateY(Math.PI / 8).scale(SX / k8 + 0.02, 1, SL / k8 + 0.02).translate(0, C0 - 0.06, SZ), dark);
        }
        put(new THREE.CylinderGeometry(HATCH.r, HATCH.r, SH + 0.1, 24, 1, true).translate(0, B + SH / 2, 0), dark, HATCH.x, 0, HATCH.z);
        const lidPivot = new THREE.Group(); lidPivot.position.set(HATCH.x, C0 + 0.03, HATCH.z - HATCH.r); root.add(lidPivot);
        {
          const lid = new THREE.Mesh(new THREE.CylinderGeometry(HATCH.r + 0.04, HATCH.r + 0.04, 0.05, 24), dark); lid.position.z = HATCH.r; lid.castShadow = true;
          const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 16).rotateX(Math.PI / 2), brassL); wheel.position.set(0, 0.05, HATCH.r);
          lidPivot.add(lid, wheel);
        }
        const LADDER_Z = HATCH.z + 0.3;
        for (let y = 0.3; y < C0; y += 0.3) put(new THREE.BoxGeometry(0.44, 0.03, 0.03), steel, 0, y, LADDER_Z);
        rod(V(-0.22, 0, LADDER_Z), V(-0.22, C0 + 0.9, LADDER_Z), 0.02, steel);
        rod(V(0.22, 0, LADDER_Z), V(0.22, C0 + 0.9, LADDER_Z), 0.02, steel);
        const bellPts = [];
        for (let i = 0; i <= 8; i++) { const t = i / 8; bellPts.push(new THREE.Vector2(0.13 + 0.36 * t * t, -t * 0.8)); }
        const bellG = new THREE.LatheGeometry(bellPts, 18), engines = [];
        const flameTex = canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,1)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: false });
        const flameG = new THREE.ConeGeometry(0.4, 1.5, 12, 1, true).rotateX(Math.PI).translate(0, -0.75, 0);
        const flameM = new THREE.MeshBasicMaterial({ color: 0xffb36a, map: flameTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
        for (const [x, z] of [[1.3, SZ - 2.6], [-1.3, SZ - 2.6], [1.3, SZ + 2.6], [-1.3, SZ + 2.6]]) {
          put(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 12), dark, x, B - 0.06, z);
          put(bellG, nozM, x, B - 0.16, z);
          const f = put(flameG, flameM, x, B - 0.96, z); f.castShadow = false; engines.push(f);
        }
        const rearG = new THREE.LatheGeometry(bellPts.map((p) => new THREE.Vector2(p.x * 0.85, p.y * 0.9)), 18).rotateX(-Math.PI / 2);
        const rearFlameG = flameG.clone().rotateX(-Math.PI / 2);
        const rearM = new THREE.MeshBasicMaterial({ color: 0x8fc4ff, map: flameTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
        const rearFlames = [], REAR_Z = SZ + SL;
        for (const x of [0.95, -0.95]) {
          put(new THREE.CylinderGeometry(0.3, 0.34, 0.4, 14).rotateX(Math.PI / 2), dark, x, B + 0.75, REAR_Z - 0.1);
          put(rearG, nozM, x, B + 0.75, REAR_Z + 0.08);
          const f = put(rearFlameG, rearM, x, B + 0.75, REAR_Z + 0.75); f.castShadow = false; rearFlames.push(f);
        }
        const FEET = [];
        for (const [sx, sz] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) {
          const top = V(sx * 1.5, B + 0.6, SZ + sz * 3.1), foot = V(sx * 3.9, 0.2, SZ + sz * 5.2);
          rod(top, foot, 0.08, steel); rod(top, top.clone().lerp(foot, 0.42), 0.13, dark);
          rod(V(sx * 1.6, B, SZ + sz * 2.4), foot.clone().lerp(top, 0.5), 0.05, steel);
          rod(V(sx * 2.2, B + 0.3, SZ + sz * 1.6), foot.clone().lerp(top, 0.62), 0.04, steel);
          put(new THREE.CylinderGeometry(0.55, 0.65, 0.14, 16), dark, foot.x, 0.07, foot.z);
          FEET.push(V(foot.x, 0, foot.z));
        }
        const puffs = [];
        for (const [D2, a] of [[FORE, Math.PI / 4], [FORE, -Math.PI / 4], [AFT, (3 * Math.PI) / 4], [AFT, (-3 * Math.PI) / 4]]) {
          const cx = Math.sin(a), cz = -Math.cos(a), bx = cx * (D2.r + 0.2), bz = D2.z + cz * (D2.r + 0.2), by = D2.C1 - 0.35;
          put(new THREE.BoxGeometry(0.3, 0.3, 0.3), dark, bx, by, bz).rotation.y = -a;
          for (const [dx, dy, dz] of [[0, 1, 0], [0, -1, 0], [cz, 0, -cx], [-cz, 0, cx]]) {
            put(new THREE.ConeGeometry(0.06, 0.16, 8, 1, true), nozM, bx + dx * 0.2, by + dy * 0.2, bz + dz * 0.2).quaternion.setFromUnitVectors(V(0, -1, 0), V(dx, dy, dz));
          }
          puffs.push({ x: bx, y: by, z: bz });
        }
        const TZ = AFT.z + AFT.r + 0.42;
        for (const x of [-0.85, 0.85]) {
          put(new THREE.CapsuleGeometry(0.32, 1.1, 6, 16), tankM, x, C0 + 1.2, TZ - 0.12);
          for (const yy of [C0 + 0.8, C0 + 1.6]) put(new THREE.TorusGeometry(0.33, 0.025, 6, 20).rotateX(Math.PI / 2), dark, x, yy, TZ - 0.12);
          put(new THREE.BoxGeometry(0.08, 0.1, 0.5), dark, x, C0 + 0.8, TZ - 0.5);
        }
        for (const x of [-1.45, 1.45]) {
          put(new THREE.SphereGeometry(0.42, 18, 12), steel, x, C0 + 0.42, (CZ0 + CZ1) / 2);
          rod(V(x * 0.55, C0 + 0.42, (CZ0 + CZ1) / 2), V(x, C0 + 0.42, (CZ0 + CZ1) / 2), 0.035, dark);
        }
        for (const sx of [-1, 1]) {
          rod(V(sx * 0.85, C0 + 0.3, TZ - 0.4), V(sx * 1.3, B + 0.06, SZ + 2.6), 0.035, brassL);
          rod(V(sx * 1.45, C0, (CZ0 + CZ1) / 2), V(sx * 1.3, B + 0.06, SZ - 2.6), 0.035, brassL);
        }
        rod(V(0.4, AFT.C1 + 0.3, AFT.z + 0.4), V(0.4, AFT.C1 + 1.7, AFT.z + 0.4), 0.04, steel);
        put(new THREE.SphereGeometry(0.5, 16, 6, 0, Math.PI * 2, 0, 1.0), steel, 0.4, AFT.C1 + 1.65, AFT.z + 0.4).rotation.set(-0.9, 0.6, 0);
        rod(V(-0.6, AFT.C1 + 0.25, AFT.z + 0.2), V(-0.6, AFT.C1 + 2.6, AFT.z + 0.2), 0.014, dark);
        const beaconM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false });
        put(new THREE.SphereGeometry(0.07, 6, 4), beaconM, -0.6, AFT.C1 + 2.62, AFT.z + 0.2).castShadow = false;
        const FZ = FORE.z;
        put(new THREE.BoxGeometry(1.5, 0.42, 0.4), dark, 0, C0 + 0.42, FZ - 1.35).rotation.x = -0.35;
        for (const [x, m] of [[-0.45, screenM], [-0.15, amberM], [0.15, screenM], [0.45, amberM]]) { const s = put(new THREE.PlaneGeometry(0.2, 0.12), m, x, C0 + 0.6, FZ - 1.22); s.rotation.x = -0.35; s.castShadow = false; }
        const instr = { cv: document.createElement("canvas"), at: -1 };
        instr.cv.width = 512; instr.cv.height = 200;
        instr.tex = new THREE.CanvasTexture(instr.cv); instr.tex.colorSpace = THREE.SRGBColorSpace;
        const screen = put(new THREE.PlaneGeometry(0.86, 0.336), new THREE.MeshBasicMaterial({ map: instr.tex, toneMapped: false }), 0, C0 + 0.86, FZ - 1.1);
        screen.rotation.x = -0.62; screen.castShadow = false;
        put(new THREE.BoxGeometry(0.94, 0.4, 0.04), dark, 0, C0 + 0.855, FZ - 1.125).rotation.x = -0.62;
        put(new THREE.BoxGeometry(1.2, 0.06, 0.5), dark, 0, C0 + 0.66, FZ - 1.2);
        const switchM = new THREE.MeshBasicMaterial({ color: 0x6aff9a, toneMapped: false }), ambM = new THREE.MeshBasicMaterial({ color: 0xffb34a, toneMapped: false });
        put(new THREE.BoxGeometry(1.0, 0.08, 0.3), dark, 0, FORE.C1 - 0.1, FZ - 0.85).castShadow = false;
        for (let i = 0; i < 11; i++) put(new THREE.BoxGeometry(0.035, 0.02, 0.06), i % 3 === 1 ? ambM : switchM, -0.45 + i * 0.09, FORE.C1 - 0.15, FZ - 0.8).castShadow = false;
        const seat = (x, z, w, m) => { put(new THREE.BoxGeometry(w, 0.12, 0.55), m, x, C0 + 0.5, z); put(new THREE.BoxGeometry(w, 0.75, 0.1), m, x, C0 + 0.92, z + 0.3); put(new THREE.CylinderGeometry(0.05, 0.08, 0.45, 8), dark, x, C0 + 0.22, z); };
        seat(HELM.x, HELM.z, 0.62, seatM); seat(1.05, FZ + 0.35, 0.48, seatM); seat(-1.05, FZ + 0.35, 0.48, seatM);
        const AZ = AFT.z;
        for (const sx of [-1, 1]) {
          put(new THREE.BoxGeometry(0.55, 0.42, 1.6), dark, sx * 1.45, C0 + 0.21, AZ - 0.05);
          put(new THREE.BoxGeometry(0.55, 0.1, 1.6), seatM, sx * 1.45, C0 + 0.47, AZ - 0.05);
          put(new THREE.BoxGeometry(0.12, 0.55, 1.6), seatM, sx * 1.76, C0 + 0.8, AZ - 0.05);
        }
        put(new THREE.BoxGeometry(1.3, 0.9, 0.42), dark, 0, C0 + 0.45, AZ + 1.72);
        put(new THREE.BoxGeometry(1.34, 0.05, 0.46), brassL, 0, C0 + 0.92, AZ + 1.72);
        put(new THREE.CylinderGeometry(0.06, 0.07, 0.18, 10), steel, -0.3, C0 + 1.03, AZ + 1.7);
        put(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.4 }), 0.2, C0 + 0.99, AZ + 1.66);
        const navR = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }), navG = new THREE.MeshBasicMaterial({ color: 0x2aff6a, toneMapped: false }), strobeM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
        put(new THREE.SphereGeometry(0.08, 8, 6), navR, -(FORE.r + 0.05), FORE.C1 - 0.12, FZ).castShadow = false;
        put(new THREE.SphereGeometry(0.08, 8, 6), navG, FORE.r + 0.05, FORE.C1 - 0.12, FZ).castShadow = false;
        put(new THREE.SphereGeometry(0.08, 8, 6), navR, -(SX + 0.05), B + 0.75, SZ + SL - 1).castShadow = false;
        put(new THREE.SphereGeometry(0.08, 8, 6), navG, SX + 0.05, B + 0.75, SZ + SL - 1).castShadow = false;
        put(new THREE.SphereGeometry(0.09, 8, 6), strobeM, 0, B - 0.02, SZ - SL + 0.6).castShadow = false;
        const coreM = new THREE.MeshBasicMaterial({ color: 0xdff0ff, map: flameTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
        const cores = engines.map((f) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.5, 10, 1, true).rotateX(Math.PI).translate(0, -0.75, 0), coreM); c.position.copy(f.position); root.add(c); return c; });
        const puffM = new THREE.SpriteMaterial({ map: glowTex, color: 0xf4f6f8, transparent: true, opacity: 0, depthWrite: false });
        const puffSprites = puffs.map((p) => { const sp = new THREE.Sprite(puffM); sp.position.set(p.x * 1.15, p.y, p.z); sp.scale.setScalar(1); root.add(sp); return sp; });
        const groundGlowM = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffb066, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
        const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), groundGlowM); groundGlow.frustumCulled = false; R.add(groundGlow);
        const dustM = new THREE.SpriteMaterial({ map: glowTex, color: 0xb8a58a, transparent: true, opacity: 0, depthWrite: false });
        const dust = Array.from({ length: 32 }, (_, i) => { const sp = new THREE.Sprite(dustM.clone()); sp.userData.a = (i / 32) * Math.PI * 2 + Math.random() * 0.2; sp.userData.ph = Math.random(); R.add(sp); return sp; });

        function drawInstruments(alt, vs, spd, thr, pitch, roll, padDist, padRel, padDh, mode) {
          const g = instr.cv.getContext("2d"), W2 = 512, Hh = 200;
          g.fillStyle = "#06100b"; g.fillRect(0, 0, W2, Hh);
          g.strokeStyle = "#1d3a28"; g.lineWidth = 2; g.strokeRect(3, 3, W2 - 6, Hh - 6);
          g.save(); g.beginPath(); g.arc(100, 100, 78, 0, Math.PI * 2); g.clip();
          g.translate(100, 100); g.rotate(-roll); g.translate(0, pitch * 160);
          g.fillStyle = "#2f6fa8"; g.fillRect(-200, -300, 400, 300);
          g.fillStyle = "#7a5530"; g.fillRect(-200, 0, 400, 300);
          g.strokeStyle = "#f2f2e8"; g.lineWidth = 2; g.beginPath(); g.moveTo(-200, 0); g.lineTo(200, 0); g.stroke();
          g.lineWidth = 1; for (let k = -3; k <= 3; k++) if (k) { g.beginPath(); g.moveTo(-18, k * 26); g.lineTo(18, k * 26); g.stroke(); }
          g.restore();
          g.strokeStyle = "#ffcf4a"; g.lineWidth = 3; g.beginPath(); g.moveTo(62, 100); g.lineTo(88, 100); g.lineTo(100, 110); g.lineTo(112, 100); g.lineTo(138, 100); g.stroke();
          g.strokeStyle = "#3f7a55"; g.lineWidth = 2; g.beginPath(); g.arc(100, 100, 78, 0, Math.PI * 2); g.stroke();
          g.fillStyle = "#8dffb0"; g.font = "bold 15px ui-monospace, monospace"; g.textBaseline = "top";
          g.fillText("ALT", 200, 16); g.fillText("V/S", 200, 66); g.fillText("SPD", 200, 116);
          g.font = "bold 28px ui-monospace, monospace";
          g.fillText(`${Math.round(alt)}`.padStart(5), 236, 8);
          g.fillStyle = vs < -7 ? "#ff9a6a" : "#8dffb0";
          g.fillText(`${vs >= 0 ? "+" : ""}${vs.toFixed(1)}`.padStart(6), 236, 58);
          g.fillStyle = "#8dffb0";
          g.fillText(`${Math.round(spd)}`.padStart(5), 236, 108);
          g.font = "bold 14px ui-monospace, monospace";
          g.fillStyle = mode === "MANUAL" ? "#6f9a7c" : "#ffcf4a";
          g.fillText(mode, 200, 160);
          g.strokeStyle = "#3f7a55"; g.strokeRect(352, 20, 18, 160);
          g.fillStyle = thr > 0.62 ? "#ffcf4a" : "#5aff8a"; g.fillRect(354, 178 - thr * 156, 14, thr * 156);
          g.save(); g.translate(436, 82);
          g.strokeStyle = "#3f7a55"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 2); g.stroke();
          g.rotate(padRel); g.fillStyle = "#ffcf4a"; g.beginPath(); g.moveTo(0, -40); g.lineTo(9, 6); g.lineTo(0, 0); g.lineTo(-9, 6); g.fill();
          g.restore();
          g.fillStyle = "#8dffb0"; g.font = "bold 13px ui-monospace, monospace"; g.textAlign = "center";
          g.fillText(padDist < 30 ? "ON PAD" : `PAD ${padDist > 1000 ? (padDist / 1000).toFixed(1) + "km" : Math.round(padDist) + "m"}`, 436, 140);
          g.fillText(`${padDh >= 0 ? "UP" : "DN"} ${Math.abs(Math.round(padDh))}`, 436, 158);
          g.textAlign = "left";
          instr.tex.needsUpdate = true;
        }
        R.add(root);

        const home = { x: 6, z: -15, yaw: 0.35 };
        const st = {
          pos: new THREE.Vector3(home.x, 0, home.z), vel: new THREE.Vector3(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, home.yaw, 0)),
          w: new THREE.Vector3(), flying: false, climb: 0, climbDir: 0, view: 0, grounded: true, main: 0, shake: 0, near: false,
          seated: false, walk: { x: 0, z: 0, yaw: 0, pitch: 0 }, look: { yaw: 0, pitch: 0 }, ap: null, apYaw: 0, cruiseSpd: CRUISE, cruiseAlt: 0, cruiseK: 0, lid: 0, target: null,
        };
        st.pos.y = floor(home.x, home.z, 1);
        const camPos = new THREE.Vector3(); let camInit = false;
        const tmpV = new THREE.Vector3(), tmp2 = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3();
        const eul = new THREE.Euler(0, 0, 0, "YXZ"), qd = new THREE.Quaternion(), qv = new THREE.Quaternion();
        const LIMIT = 1.8;
        let last = { yaw: 0, pitch: 0 };
        const hud = document.createElement("div");
        hud.style.cssText = "position:fixed;left:50%;bottom:64px;transform:translateX(-50%);font:600 12px ui-monospace,monospace;letter-spacing:.06em;color:#e9f3e2;background:rgba(10,14,12,.55);padding:6px 12px;border-radius:8px;pointer-events:none;white-space:pre;display:none;z-index:5";
        document.body.appendChild(hud);
        const groundAt = (x, z, y) => floor(x, z, y);
        const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
        const modeName = () => (st.ap === "cruise" ? `CRUISE ${Math.round(st.cruiseSpd)}` : st.ap === "auto" ? (st.target?.name === "home" ? "AUTO > HOME" : "AUTO > SKY CITY") : st.ap === "hold" ? "HOLD" : "MANUAL");
        function pickTarget() {
          const dPad = Math.hypot(PAD.x - st.pos.x, PAD.z - st.pos.z);
          if (dPad < 3000 && Math.abs(PAD.y - st.pos.y) < 3000) return { name: "home", x: home.x, z: home.z, y: floor(home.x, home.z, 1), yaw: home.yaw };
          return { name: "pad", x: PAD.x, z: PAD.z, y: PAD.y, yaw: null };
        }
        function mouse() {
          const dy = me.yaw - last.yaw, dp = me.pitch - last.pitch;
          me.yaw = last.yaw = 0; me.pitch = last.pitch = 0;
          return [dy, dp];
        }
        function manual(dt, input, dyaw, dpitch) {
          const wl = st.w.clone().applyQuaternion(qd.copy(st.q).invert());
          wl.y += dyaw * 5 - (input.steer || 0) * 1.4 * dt;
          wl.x += dpitch * 5;
          wl.z -= (input.roll || 0) * 1.6 * dt;
          wl.multiplyScalar(Math.exp(-dt * 1.3));
          wl.clampLength(0, LIMIT);
          st.w.copy(wl).applyQuaternion(st.q);
          const ang = st.w.length() * dt;
          if (ang > 1e-6) st.q.premultiply(qd.setFromAxisAngle(tmpV.copy(st.w).normalize(), ang)).normalize();
          up.set(0, 1, 0).applyQuaternion(st.q);
          fwd.set(0, 0, -1).applyQuaternion(st.q);
          const want = input.brake ? (input.boost ? FULL : MAIN) : 0;
          st.main += (want - st.main) * Math.min(1, dt * 8);
          st.rcs = Math.max((st.rcs || 0) * Math.exp(-dt * 6), Math.min(1, Math.abs(input.pedal || 0) + Math.abs(input.steer || 0) + Math.abs(input.roll || 0) + Math.abs(dyaw + dpitch) * 20));
          st.vel.addScaledVector(up, st.main * dt);
          st.vel.addScaledVector(fwd, (input.pedal || 0) * RCS * dt);
          st.vel.y -= LG * dt;
          // Less drag in thin upper air
          const drag = 0.04 * (1 - smooth(st.pos.y, 2000, 14000) * 0.65);
          st.vel.multiplyScalar(Math.exp(-dt * drag));
          st.cruiseK *= Math.exp(-dt * 3);
        }

        const vd = new THREE.Vector3();
        function auto(dt, input) {
          eul.setFromQuaternion(st.q, "YXZ");
          const gHere = groundAt(st.pos.x, st.pos.z, st.pos.y + 0.5);
          const agl = st.pos.y - gHere;
          const ak = airK(st.pos.y);
          const maxSpd = CRUISE * ak;
          const maxAcc = ACC * (1 + (ak - 1) * 0.95);
          let lean = 0;
          if (st.ap === "hold") {
            vd.set(0, 0, 0);
          } else if (st.ap === "cruise") {
            st.apYaw -= (input.steer || 0) * 0.45 * dt;
            st.cruiseSpd = clamp(st.cruiseSpd + (input.pedal || 0) * 110 * ak * dt, 20, maxSpd);
            // Q / E climb or descend cruise altitude in thin air (~60 s to 18 km!)
            if (input.roll) st.cruiseAlt = clamp(st.cruiseAlt + input.roll * 160 * ak * dt, gHere + 60, CITY_ALT + 3500);
            const ax = st.pos.x - Math.sin(st.apYaw) * 1500, az = st.pos.z - Math.cos(st.apYaw) * 1500;
            st.cruiseAlt = Math.max(st.cruiseAlt, gHere + 80, groundAt(ax, az, 1e5) + 80);
            const high = clamp((agl - 25) / 45, 0, 1);
            const s = st.cruiseSpd * high;
            vd.set(-Math.sin(st.apYaw) * s, clamp((st.cruiseAlt - st.pos.y) * 0.55, -120 * ak, 150 * ak), -Math.cos(st.apYaw) * s);
          } else if (st.ap === "auto") {
            const T = st.target;
            const dx = T.x - st.pos.x, dz = T.z - st.pos.z, dist = Math.hypot(dx, dz);
            const hs = Math.hypot(st.vel.x, st.vel.z);
            const ax = st.pos.x + (dx / (dist || 1)) * Math.min(800, dist), az = st.pos.z + (dz / (dist || 1)) * Math.min(800, dist);
            const travelY = Math.max(T.y + 60, gHere + 80, dist > 400 ? groundAt(ax, az, 1e5) + 80 : -1e9);
            if (dist > 6 || hs > 2.5) {
              if (dist > 20) st.apYaw = st.apYaw + clamp(angTo(st.apYaw, Math.atan2(-dx, -dz)), -0.6 * dt, 0.6 * dt);
              const face = Math.max(0, Math.cos(angTo(st.apYaw, Math.atan2(-dx, -dz))));
              const high = dist > 40 ? clamp((agl - 25) / 45, 0, 1) : 1;
              const off = Math.abs(T.y + 60 - st.pos.y);
              const inTime = dist > 40 ? clamp(dist / (off * 1.35 + 1), 0.14, 1) : 1;
              const s = Math.min(maxSpd, Math.sqrt(2 * maxAcc * 0.55 * Math.max(0, dist - 2)), dist * 1.2) * (dist > 20 ? face * face : 1) * high * inTime;
              const vUp = clamp((travelY - st.pos.y) * 0.48, -120 * ak, 150 * ak);
              vd.set((dx / (dist || 1)) * s, vUp, (dz / (dist || 1)) * s);
            } else {
              if (T.yaw != null) st.apYaw += clamp(angTo(st.apYaw, T.yaw), -0.4 * dt, 0.4 * dt);
              const dy = st.pos.y - T.y;
              vd.set(dx * 0.6, dy > 0 ? -clamp(dy * 0.35, 1.1, 130 * ak) : clamp(-dy * 0.45, 2, 150 * ak), dz * 0.6);
            }
            if (st.grounded && dist < 12 && Math.abs(st.pos.y - T.y) < 10) {
              st.ap = null; st.target = null; st.vel.set(0, 0, 0);
              toast(T.name === "home" ? "Home" : "Sky City", st.seated ? "Landed. F to stand up, then the hatch at the back" : "Landed. F at the hatch to climb out");
            }
          }
          tmpV.subVectors(vd, st.vel);
          const lim = maxAcc * dt;
          if (tmpV.length() > lim) tmpV.setLength(lim);
          st.vel.add(tmpV);
          fwd.set(-Math.sin(st.apYaw), 0, -Math.cos(st.apYaw));
          lean = clamp(tmpV.dot(fwd) / dt / maxAcc, -1, 1);
          const turn = angTo(eul.y, st.apYaw);
          qd.setFromEuler(eul.set(-lean * 0.06, st.apYaw, clamp(turn * 0.8, -0.25, 0.25), "YXZ"));
          st.q.slerp(qd, Math.min(1, dt * 1.6));
          st.w.set(0, 0, 0);
          const hsp = Math.hypot(st.vel.x, st.vel.z);
          st.cruiseK += (clamp(hsp / 140, 0, 1) - st.cruiseK) * Math.min(1, dt * 2);
          const lift = st.grounded && vd.y <= 0 ? 0 : LG * (1 - st.cruiseK * 0.55) + Math.max(0, tmpV.y / dt);
          st.main += (Math.min(FULL, lift) - st.main) * Math.min(1, dt * 4);
          st.rcs = Math.max((st.rcs || 0) * Math.exp(-dt * 6), Math.min(1, Math.abs(turn) * 2));
          if (agl < 1 && st.ap === "hold") st.ap = null;
        }

        function step(dt, input, dyaw, dpitch) {
          dt = Math.min(dt, 1 / 30);
          if (st.ap) auto(dt, input);
          else manual(dt, st.seated ? input : {}, st.seated ? dyaw : 0, st.seated ? dpitch : 0);
          st.pos.addScaledVector(st.vel, dt);
          let pen = -Infinity;
          for (const f of FEET) {
            tmpV.copy(f).applyQuaternion(st.q).add(st.pos);
            const g = groundAt(tmpV.x, tmpV.z, tmpV.y + 0.6);
            pen = Math.max(pen, g - tmpV.y);
          }
          st.wasDown = st.grounded; st.grounded = pen > -0.05;
          if (pen > 0) {
            st.pos.y += pen;
            if (!st.wasDown && st.vel.y < -0.8) { st.comp = Math.min(1, -st.vel.y / 7); st.thump = st.comp; st.shake = Math.max(st.shake, st.comp * 0.5); }
            if (st.vel.y < -7) { st.shake = 1; toast("Hard landing", "Ease off the drop: tap Space to slow down"); st.vel.y = -st.vel.y * 0.25; }
            else if (st.vel.y < 0) st.vel.y = 0;
            st.vel.x *= Math.exp(-dt * 6); st.vel.z *= Math.exp(-dt * 6);
          }
          if (st.grounded && st.main < LG && !st.ap) {
            eul.setFromQuaternion(st.q, "YXZ");
            qd.setFromEuler(new THREE.Euler(0, eul.y, 0, "YXZ"));
            st.q.slerp(qd, Math.min(1, dt * 3));
            st.w.multiplyScalar(Math.exp(-dt * 6));
          }
          st.shake *= Math.exp(-dt * 4);
        }

        const BLOCKS = [
          [-0.85, 0.85, FZ - 2, FZ - 1.12],
          [HELM.x - 0.34, HELM.x + 0.34, HELM.z - 0.3, HELM.z + 0.38],
          [0.78, 1.32, FZ + 0.05, FZ + 0.68], [-1.32, -0.78, FZ + 0.05, FZ + 0.68],
          [1.17, 2.5, AZ - 0.85, AZ + 0.75], [-2.5, -1.17, AZ - 0.85, AZ + 0.75],
          [-0.66, 0.66, AZ + 1.5, AZ + 2.5],
        ];
        const BODY_R = 0.26;
        function walkable(x, z) {
          const inF = Math.hypot(x, z - FORE.z) < FORE.r - 0.38, inA = Math.hypot(x, z - AFT.z) < AFT.r - 0.38, inC = Math.abs(x) < 0.4 && z > FORE.z && z < AFT.z;
          if (!inF && !inA && !inC) return false;
          for (const b of BLOCKS) if (x > b[0] - BODY_R && x < b[1] + BODY_R && z > b[2] - BODY_R && z < b[3] + BODY_R) return false;
          return true;
        }
        function walkStep(dt, input, dyaw, dpitch) {
          const w = st.walk;
          w.yaw += dyaw; w.pitch = clamp(w.pitch + dpitch, -1.4, 1.4);
          const sp = (input.boost ? 3.6 : 2.1) * dt, f = input.pedal || 0, s = input.steer || 0;
          const dx = (-Math.sin(w.yaw) * f + Math.cos(w.yaw) * s) * sp, dz = (-Math.cos(w.yaw) * f - Math.sin(w.yaw) * s) * sp;
          if (walkable(w.x + dx, w.z + dz)) { w.x += dx; w.z += dz; }
          else if (walkable(w.x + dx, w.z)) w.x += dx;
          else if (walkable(w.x, w.z + dz)) w.z += dz;
          if (f || s) { const before = Math.floor((w.stride || 0) / 0.8); w.stride = (w.stride || 0) + Math.hypot(dx, dz); if (Math.floor(w.stride / 0.8) !== before) clank(0.12); }
        }
        const nearHelm = () => !st.seated && Math.hypot(st.walk.x - HELM.x, st.walk.z - (HELM.z + 0.5)) < 0.95;
        const nearHatch = () => !st.seated && Math.hypot(st.walk.x - HATCH.x, st.walk.z - HATCH.z) < 1.25;

        function sitDown() {
          st.seated = true; st.view = 0; st.look.yaw = st.look.pitch = 0;
          toast("At the controls", TOUCH ? "Boost to fire the engines · stick to tilt" : `Space engines (Shift full) · mouse tilts · Q E roll · C cruise · P ${pickTarget().name === "home" ? "fly home" : "fly to the Sky City"} · V view · F stand up`);
        }
        function standUp() {
          st.seated = false; st.view = 0; st.walk.x = 0; st.walk.z = HELM.z + 0.85; st.walk.yaw = 0; st.walk.pitch = 0;
          if (!st.grounded && !st.ap) { st.ap = "hold"; st.apYaw = eul.setFromQuaternion(st.q, "YXZ").y; }
          toast(st.ap ? "Flight computer has it" : "Up and about", st.ap === "hold" ? "Holding here. Walk round with W A S D; F at the seat to sit back down" : st.ap ? "Walk round with W A S D; F at the seat to sit back down" : "W A S D to walk · F at the hatch to climb out · F at the seat to sit");
        }
        function engage(mode) {
          if (!st.seated) { toast("Take the seat first", "Walk to the front, F at the pilot's seat"); return; }
          eul.setFromQuaternion(st.q, "YXZ");
          if (st.ap === mode) { st.ap = null; st.look.yaw = st.look.pitch = 0; toast("Manual", "You have the controls"); return; }
          st.ap = mode; st.apYaw = eul.y; st.look.yaw = st.look.pitch = 0;
          if (mode === "cruise") {
            st.cruiseSpd = CRUISE * airK(st.pos.y);
            st.cruiseAlt = Math.max(st.pos.y, groundAt(st.pos.x, st.pos.z, st.pos.y + 0.5) + 80);
            toast("Cruise", "A D turn · W S speed · Q E climb/descend · mouse looks round · C or Space: manual · F stand up");
          } else {
            st.target = pickTarget();
            toast("Autopilot", `${st.target.name === "home" ? "Taking you home" : `Climbing to the Sky City (${(CITY_ALT / 1000).toFixed(0)} km)`}; lands by itself. Space: manual · F stand up`);
          }
        }
        function view() {
          eul.setFromQuaternion(st.q, "YXZ");
          const sh = st.shake * 0.08 + (st.main / FULL) * 0.015 + st.cruiseK * 0.006;
          const jig = () => (Math.random() - 0.5) * sh;
          const local = (x, y, z, yaw, pitch) => {
            const p = tmp2.set(x, y, z).applyQuaternion(st.q).add(st.pos);
            qv.copy(st.q).multiply(qd.setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ")));
            const e = new THREE.Euler().setFromQuaternion(qv, "YXZ");
            return { x: p.x + jig(), y: p.y + jig(), z: p.z, yaw: e.y, pitch: e.x, roll: e.z };
          };
          if (st.climb > 0) {
            const k = st.climbDir > 0 ? 1 - st.climb : st.climb;
            const y = EYE + C0 * Math.min(1, k * 1.15);
            const z = LADDER_Z - 0.35 + (Math.max(0, k - 0.85) / 0.15) * (st.walk.z - LADDER_Z + 0.35);
            return local(st.walk.x * smooth(k, 0.85, 1), y, z, 0, 0.9 * (1 - Math.abs(k - 0.5) * 2));
          }
          if (!st.seated) return local(st.walk.x, C0 + EYE, st.walk.z, st.walk.yaw, st.walk.pitch);
          if (st.view === 0) return local(HELM.x, C0 + 1.3, HELM.z - 0.1, st.look.yaw, st.look.pitch - 0.06);
          const dist = 30 + st.cruiseK * 14;
          const want = new THREE.Vector3(Math.sin(eul.y) * dist, 10, Math.cos(eul.y) * dist).add(st.pos);
          const g = floor(want.x, want.z, want.y) + 1;
          if (want.y < g) want.y = g;
          if (!camInit || camPos.distanceTo(want) > 300) { camPos.copy(want); camInit = true; }
          camPos.lerp(want, st.cruiseK > 0.2 ? 0.3 : 0.12);
          const look = st.pos.clone().add(new THREE.Vector3(0, 5, 0)).sub(camPos);
          return { x: camPos.x + jig(), y: camPos.y + jig(), z: camPos.z, yaw: Math.atan2(-look.x, -look.z), pitch: Math.atan2(look.y, Math.hypot(look.x, look.z)), roll: 0 };
        }
        function pose(t, dt) {
          st.comp = (st.comp || 0) * Math.exp(-dt * 5);
          root.position.copy(st.pos); root.position.y -= (st.comp || 0) * 0.35 * (0.6 + 0.4 * Math.cos(t * 14));
          root.quaternion.copy(st.q);
          const open = !st.flying || st.climb > 0 ? 1 : 0;
          st.lid += (open - st.lid) * Math.min(1, dt * 4); lidPivot.rotation.x = -1.75 * st.lid;
          const k = st.flying ? st.main / FULL : 0, flick = 0.85 + Math.random() * 0.15;
          flameM.opacity = Math.min(0.9, k * 1.3) * flick; coreM.opacity = Math.min(1, k * 1.6) * flick;
          for (const f of engines) f.scale.set(1 + k * 0.25, 0.4 + k * 2.6 * (0.9 + Math.random() * 0.2), 1 + k * 0.25);
          for (const c of cores) c.scale.set(1, 0.25 + k * 1.1 * (0.9 + Math.random() * 0.2), 1);
          nozM.emissive.setRGB(1, 0.42, 0.12).multiplyScalar(Math.min(1, Math.max(k * 1.4, st.cruiseK)) * 0.9);
          const ck = st.flying ? st.cruiseK : 0;
          rearM.opacity = Math.min(0.95, ck * 1.2) * flick;
          for (const f of rearFlames) f.scale.set(1 + ck * 0.3, 1 + ck * 0.3, 0.3 + ck * 3.2 * (0.9 + Math.random() * 0.2));
          const night = smooth(-WX.sunAt(todNow).y, -0.05, 0.15);
          strobeM.color.setScalar((t % 1.2) < 0.06 ? 4 : 0.05);
          beaconM.color.setRGB(1, 0.23, 0.16).multiplyScalar((t % 2) < 1 ? 2.5 : 0.2);
          navR.color.setRGB(1, 0.16, 0.1).multiplyScalar(0.6 + night * 2);
          navG.color.setRGB(0.16, 1, 0.4).multiplyScalar(0.6 + night * 2);
          for (const m of glows) m.color.setRGB(1, 0.76, 0.48).multiplyScalar(0.03 + night * 0.9);
          lampM.color.setRGB(1, 0.94, 0.85).multiplyScalar(0.5 + night * 1.2);
          for (const m of liners) m.emissiveIntensity = 0.06 + night * 0.14;
          puffM.opacity = st.flying ? Math.min(0.55, (st.rcs || 0) * 0.6) : 0;
          for (const p of puffSprites) p.scale.setScalar(0.7 + Math.random() * 0.6);
          const g = floor(st.pos.x, st.pos.z, st.pos.y + 0.5), alt = st.pos.y - g, low = k * Math.max(0, 1 - alt / 40);
          groundGlow.position.set(st.pos.x, g + 0.08, st.pos.z); groundGlow.scale.setScalar(9 + alt * 0.6); groundGlowM.opacity = Math.min(0.85, low * 1.2) * flick;
          for (const d of dust) {
            const ph = (d.userData.ph + t * (0.35 + k * 0.5)) % 1, rr = 4 + ph * (9 + k * 12);
            d.position.set(st.pos.x + Math.cos(d.userData.a) * rr, g + 0.4 + ph * 2.6, st.pos.z + Math.sin(d.userData.a) * rr);
            d.scale.setScalar(2.5 + ph * 7); d.material.opacity = Math.min(0.9, low * 1.1) * (1 - ph) * Math.min(1, ph * 6); d.visible = low > 0.01;
          }
          roar(k, st.rcs || 0, ck);
          if (st.flying && t - instr.at > 0.08) {
            instr.at = t; eul.setFromQuaternion(st.q, "YXZ");
            const px = PAD.x - st.pos.x, pz = PAD.z - st.pos.z;
            fwd.set(0, 0, -1).applyQuaternion(st.q);
            drawInstruments(Math.max(0, st.pos.y), st.vel.y, st.vel.length(), st.main / FULL, eul.x, eul.z, Math.hypot(px, pz), Math.atan2(px, pz) - Math.atan2(fwd.x, fwd.z), PAD.y - st.pos.y, modeName());
          }
        }
        let snd = null;
        function burst(ctx, type, f0, f1, len, vol) {
          const now = ctx.currentTime, n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
          n.buffer = audio.noise; fl.type = type; fl.Q.value = type === "bandpass" ? 3 : 0.8;
          fl.frequency.setValueAtTime(f0, now); fl.frequency.exponentialRampToValueAtTime(f1, now + len);
          g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0005, now + len);
          n.connect(fl).connect(g).connect(audio.master); n.start(now, Math.random() * 1.5); n.stop(now + len + 0.05);
        }
        function clank(v) { if (!audio || audio.ctx.state !== "running") return; burst(audio.ctx, "bandpass", 900 + Math.random() * 300, 500, 0.09, v); }
        function roar(k, rcs, ck) {
          if (!audio || audio.ctx.state !== "running") return;
          const ctx = audio.ctx;
          if (!snd) {
            const src = ctx.createBufferSource(); src.buffer = audio.noise; src.loop = true;
            const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 300;
            const g1 = ctx.createGain(); g1.gain.value = 0; src.connect(lp).connect(g1).connect(audio.master);
            const osc = ctx.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = 42;
            const lp2 = ctx.createBiquadFilter(); lp2.type = "lowpass"; lp2.frequency.value = 160;
            const g2 = ctx.createGain(); g2.gain.value = 0; osc.connect(lp2).connect(g2).connect(audio.master);
            const src2 = ctx.createBufferSource(); src2.buffer = audio.noise; src2.loop = true;
            const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
            const g3 = ctx.createGain(); g3.gain.value = 0; src2.connect(hp).connect(g3).connect(audio.master);
            const src3 = ctx.createBufferSource(); src3.buffer = audio.noise; src3.loop = true;
            const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 0.7;
            const g4 = ctx.createGain(); g4.gain.value = 0; src3.connect(bp).connect(g4).connect(audio.master);
            src.start(); osc.start(); src2.start(); src3.start();
            snd = { lp, g1, g2, g3, g4, bp, osc };
          }
          const d = camera.position.distanceTo(st.pos), nearD = 1 / (1 + Math.max(0, d - 8) / 25);
          const inside = st.flying && st.climb <= 0 && st.view === 0 ? 0.55 : 1, now = ctx.currentTime;
          snd.lp.frequency.setTargetAtTime((220 + k * 900) * (inside < 1 ? 0.6 : 1), now, 0.08);
          snd.g1.gain.setTargetAtTime(k * 0.45 * nearD * inside, now, 0.06);
          snd.osc.frequency.setTargetAtTime(38 + k * 22 + ck * 10, now, 0.1);
          snd.g2.gain.setTargetAtTime((k * 0.25 + ck * 0.12) * nearD, now, 0.06);
          snd.g3.gain.setTargetAtTime(Math.min(0.12, rcs * 0.14) * nearD * (st.flying ? 1 : 0) * inside, now, 0.03);
          snd.bp.frequency.setTargetAtTime(500 + ck * 900, now, 0.2);
          snd.g4.gain.setTargetAtTime(ck * 0.22 * nearD * inside, now, 0.15);
          const lit = k > 0.08;
          if (lit && !snd.lit) burst(ctx, "lowpass", 90, 900, 0.45, 0.5 * nearD);
          snd.lit = lit;
          if (st.thump > 0.05) { burst(ctx, "lowpass", 140, 60, 0.35, st.thump * 0.9 * nearD); burst(ctx, "bandpass", 2300, 1800, 0.12, st.thump * 0.25 * nearD); st.thump = 0; }
        }
        function board() {
          if (st.climb > 0) return;
          if (!st.flying) {
            if (!st.near) return;
            st.climb = 1; st.climbDir = 1; st.flying = true; st.seated = false; st.view = 0;
            st.walk.x = 0; st.walk.z = HATCH.z - 0.95; st.walk.yaw = 0; st.walk.pitch = 0;
            last.yaw = me.yaw = 0; last.pitch = me.pitch = 0; camInit = false;
            toast("Aboard", "W A S D to walk · the flight deck is through the door ahead: F at the pilot's seat");
            return;
          }
          if (st.seated) { standUp(); return; }
          if (nearHelm()) { sitDown(); return; }
          if (nearHatch()) {
            if (!st.grounded || st.vel.length() > 1.5) { toast("Not here", "We're in the air: land first (sit down, P lands it for you)"); return; }
            st.climb = 1; st.climbDir = -1;
          }
        }
        return {
          st, root, pose, view, step, board, sitDown, standUp, engage,
          ladder: () => tmpV.set(0, 0, LADDER_Z).applyQuaternion(st.q).add(st.pos).clone(),
          label() {
            if (!st.flying) return st.near ? "Climb in" : "";
            if (st.climb > 0) return "";
            if (st.seated) return "Stand up";
            if (nearHelm()) return "Take the seat";
            if (nearHatch()) return "Climb out";
            return "";
          },
          drive(dt, input) {
            if (!st.flying && st.climb <= 0) return false;
            const [dyaw, dpitch] = mouse();
            if (st.climb > 0) {
              st.climb = Math.max(0, st.climb - dt / 2.2);
              step(dt, {}, 0, 0);
              if (st.climb === 0 && st.climbDir < 0) {
                st.flying = false; st.seated = false;
                eul.setFromQuaternion(st.q, "YXZ");
                const out = new THREE.Vector3(0, 0, SZ + SL + 4).applyQuaternion(qd.setFromEuler(new THREE.Euler(0, eul.y, 0))).add(st.pos);
                me.x = out.x; me.z = out.z; me.y = floor(out.x, out.z, st.pos.y + 1); me.yaw = eul.y; me.pitch = 0;
                return false;
              }
              return true;
            }
            if (st.seated && st.ap && input.brake) { st.ap = null; st.target = null; st.look.yaw = st.look.pitch = 0; toast("Manual", "You have the controls"); }
            if (st.seated && !st.ap) step(dt, input, dyaw, dpitch);
            else {
              if (st.seated) { st.look.yaw = clamp(st.look.yaw + dyaw, -2.4, 2.4); st.look.pitch = clamp(st.look.pitch + dpitch, -1.2, 1.2); }
              step(dt, st.ap === "cruise" && st.seated ? input : {}, 0, 0);
              if (!st.seated) walkStep(dt, input, dyaw, dpitch);
            }
            const p = st.seated ? tmpV.set(HELM.x, C0, HELM.z) : tmpV.set(st.walk.x, C0, st.walk.z);
            p.applyQuaternion(st.q).add(st.pos);
            me.x = p.x; me.z = p.z; me.y = p.y;
            return true;
          },
          hud(show) {
            hud.style.display = show ? "block" : "none";
            if (!show) return;
            const g = groundAt(st.pos.x, st.pos.z, st.pos.y + 0.5);
            eul.setFromQuaternion(st.q, "YXZ");
            const tilt = Math.acos(clamp(up.set(0, 1, 0).applyQuaternion(st.q).y, -1, 1)) * 57.3;
            const fuelBar = st.main > 0.1 ? "▮".repeat(Math.round((st.main / FULL) * 8)).padEnd(8, "·") : "········";
            const px = PAD.x - st.pos.x, pz = PAD.z - st.pos.z, dist = Math.hypot(px, pz), dh = PAD.y - st.pos.y;
            fwd.set(0, 0, -1).applyQuaternion(st.q);
            const rel = Math.atan2(px, pz) - Math.atan2(fwd.x, fwd.z);
            const arrow = "↑↗→↘↓↙←↖"[((Math.round(-rel / (Math.PI / 4)) % 8) + 8) % 8];
            const toPad = dist > 30 ? `   PAD ${dist > 1000 ? (dist / 1000).toFixed(1) + " km" : dist.toFixed(0) + " m"} ${arrow} ${dh >= 0 ? "▲" : "▼"}${Math.abs(dh).toFixed(0)}` : "   ON PAD";
            hud.textContent = `${modeName()}   ALT ${Math.max(0, st.pos.y).toFixed(0).padStart(5)} m   V/S ${st.vel.y.toFixed(1).padStart(6)} m/s   SPD ${st.vel.length().toFixed(0).padStart(4)}   TILT ${tilt.toFixed(0).padStart(3)}°   ENG ${fuelBar}${toPad}`;
            hud.style.color = tilt > 25 || (st.vel.y < -7 && st.pos.y - g < 40) ? "#ffb08a" : "#e9f3e2";
          },
        };
      })();

      const landerGemini = makeGeminiLander({ R, me, toast, floor, PAD, home: { x: -5, z: -13, yaw: 0.35 }, night: () => smooth(-WX.sunAt(todNow).y, -0.05, 0.15) });
      const lander = (() => {
        const both = [landerOurs, landerGemini];
        let cur = landerOurs;
        const busy = (l) => l.st.flying || l.st.climb > 0;
        const pick = () => {
          if (busy(cur)) return;
          const other = cur === landerOurs ? landerGemini : landerOurs;
          if (busy(other)) { cur.st.near = false; cur = other; return; }
          const d = (l) => { const p = l.ladder(); return Math.hypot(me.x - p.x, me.z - p.z); };
          if (d(other) < d(cur)) { cur.st.near = false; cur = other; }
        };
        return {
          get st() { return cur.st; },
          get root() { return cur.root; },
          both,
          pose(t, dt) { for (const l of both) l.pose(t, dt); pick(); },
          ladder: () => cur.ladder(),
          label: () => cur.label(),
          hud: (show) => { for (const l of both) l.hud(l === cur && show); },
          board: () => cur.board(),
          engage: (mode) => cur.engage(mode),
          drive: (dt, input) => cur.drive(dt, input),
          view: () => cur.view(),
          get toggleSeat() { return cur.toggleSeat; },
          sitDown: () => cur.sitDown?.(),
          standUp: () => cur.standUp?.(),
        };
      })();

      function floor(x, z, y = 0) {
        const ground = inBuilding(x, z) || onDeck(x, z) ? 0 : TER.height(x, z);
        let best = ground <= y + 0.7 ? ground : -Infinity;
        for (const s of SURF) { const h = s(x, z); if (h !== null && h > best && h <= y + 0.7) best = h; }
        return best === -Infinity ? ground : best;
      }
      const barriers = () => doors.filter((door) => !regions[door.room].loaded || (door.slot.main && MAIN_DOOR.open < 0.6)).map((door) => {
        const p0 = door.center.clone().addScaledVector(door.tangent, -door.half - 0.1);
        const p1 = door.center.clone().addScaledVector(door.tangent, door.half + 0.1);
        return [p0.x, p0.z, p1.x, p1.z];
      });

      // ---------- Each frame ----------
      const look = { zen: new THREE.Color(), hor: new THREE.Color(), gnd: new THREE.Color() };
      const cloudAmb = new THREE.Color(), cloudMoon = new THREE.Color(), grey = new THREE.Color();
      let todNow = WX.state.tod;
      const cloudOff = WX.skyU.cloudOff.value;
      const weatherGrey = (c, cover, dark) => {
        const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15;
        grey.setRGB(l, l * 1.02, l * 1.08);
        c.lerp(grey, cover * 0.8).multiplyScalar(1 - dark * 0.55);
        return c;
      };
      function api_outdoors() { const p = R.player; return !inBuilding(p.x, p.z); }
      const eaves = (() => {
        const wy = 4.86, hy = RH + 0.05, hx = W + WT + 1, hz0 = Z0 - WT - 1.2, hz1 = LEN + WT + 1, edges = [];
        for (const sd of [-1, 1]) {
          edges.push([sd * 13.35, 8.65, sd * 13.35, 51.35, wy], [sd * hx, 8.65, sd * 13.35, 8.65, wy], [sd * hx, 51.35, sd * 13.35, 51.35, wy]);
          edges.push([sd * hx, hz0, sd * hx, 8.95, hy], [sd * hx, 51.05, sd * hx, hz1, hy], [sd * hx, 8.95, sd * hx, 51.05, hy]);
        }
        edges.push([-hx, hz0, hx, hz0, hy], [-hx, hz1, hx, hz1, hy]);
        return WX.makeEaves(edges, (x, z, top) => floor(x, z, top - 1.2));
      })();
      scene.add(eaves.mesh);
      let rainMem = 0;

      const update = (t, dt, { cor }) => {
        WX.U.time.value = t;
        const alt = Math.max(0, camera.position.y);
        const weatherHere = 1 - smooth(alt, 2200, 5200); // rain, fog & overcast stay below the cloud deck
        const hiK = smooth(alt, 2500, 16000);
        WX.U.alt.value = alt;
        WX.skyU.weatherHere.value = weatherHere;

        const want = WX.WEATHERS[WX.state.weather];
        let kw = 1 - Math.exp(-dt / 5);
        if (WX.jump) { kw = 1; todNow = WX.state.tod; WX.jump = false; }
        for (const key of Object.keys(WX.now)) WX.now[key] = lerp(WX.now[key], want[key], kw);
        const N = WX.now;
        let dtod = WX.state.tod - todNow;
        if (dtod > 12) dtod -= 24;
        if (dtod < -12) dtod += 24;
        todNow = (todNow + dtod * Math.min(1, dt * 1.2) + 24) % 24;
        const sd = WX.sunAt(todNow), e = sd.y, L = WX.lookAt(e);
        const coverHere = N.cover * weatherHere, darkHere = N.dark * weatherHere, rainHere = N.rain * weatherHere;
        look.zen.copy(L.zen); look.hor.copy(L.hor); look.gnd.copy(L.gnd);
        weatherGrey(look.zen, coverHere, darkHere);
        weatherGrey(look.hor, coverHere, darkHere);
        weatherGrey(look.gnd, coverHere * 0.5, darkHere * 0.6);
        const night = smooth(-e, -0.02, 0.22), moonVis = smooth(-e, 0.0, 0.14);
        const S = WX.skyU;
        S.sunDir.value.copy(sd);
        S.zen.value.copy(look.zen); S.hor.value.copy(look.hor); S.gnd.value.copy(look.gnd);
        S.sunCol.value.copy(L.sun);
        S.sunVis.value = smooth(e, -0.04, 0.02);
        S.moonVis.value = moonVis;
        S.stars.value = L.stars;
        S.aurora.value = 0;
        rainMem = Math.max(rainMem * Math.exp(-dt / 55), rainHere);
        S.rainbow.value = clamp(rainMem * 1.4, 0, 1) * clamp(1 - rainHere * 1.6, 0, 1) * smooth(e, 0.01, 0.08) * (1 - smooth(coverHere, 0.45, 0.85)) * weatherHere;
        S.hue.value = Math.sin(t * 0.021) * 0.9 + Math.sin(t * 0.0083) * 0.6;
        S.cover.value = N.cover;
        S.dark.value = N.dark;

        // Volumetric clouds: stay at 750 m - 7.5 km; tone down gain from above so
        // sunlit cloud tops keep sculpted shadow relief instead of clipping white.
        if (Q.shadow >= 2048) CLOUDS.load();
        CLOUDS.setSun(sd);
        cloudAmb.copy(look.hor).lerp(look.zen, 0.5).multiplyScalar(0.5 * night).add(cloudMoon.setRGB(0.05, 0.06, 0.09).multiplyScalar(moonVis * (1 - N.cover * 0.4)));
        const cloudGain = CLOUDS_GAIN * lerp(1.0, 0.38, hiK) * (1 - N.dark * 0.7 * lerp(1.0, 0.45, hiK));
        CLOUDS.tune(0.26 + 0.46 * N.cover, cloudGain, cloudAmb);
        S.sheet.value = CLOUDS.ready && Q.shadow >= 2048 ? 0 : 1;
        cloudOff.x += WX.U.windDir.value.x * dt * (0.004 + N.wind * 0.03);
        cloudOff.y += WX.U.windDir.value.y * dt * (0.004 + N.wind * 0.03);
        WX.U.night.value = night;
        WX.U.glow.value = night * (1 - darkHere * 0.3);

        // Valley mist, birds & butterflies only below the clouds
        const hr = todNow;
        const dawn = Math.exp(-(((hr - 6.6) / 1.9) ** 2)), dusk = Math.exp(-(((hr - 20.5) / 2.2) ** 2)) * 0.35;
        mist.u.amount.value = clamp(0.12 + dawn * 0.95 + dusk + night * 0.25 + N.rain * 0.45 + N.cover * 0.2, 0, 1.3) * (1 - smooth(alt, 4000, 10000));
        mist.group.visible = mist.u.amount.value > 0.01;
        mist.u.col.value.copy(hemi.color).multiplyScalar(0.55 + hemi.intensity * 0.45).lerp(sun.color, 0.18 * smooth(e, -0.03, 0.15));
        birds.u.amount.value = smooth(e, -0.02, 0.12) * (1 - N.storm) * (1 - N.rain * 0.6) * weatherHere;
        birds.mesh.visible = birds.u.amount.value > 0.01;
        flutter.u.amount.value = smooth(e, 0.03, 0.18) * (1 - N.rain) * (1 - N.storm) * (1 - clamp(N.wind - 0.4, 0, 1)) * weatherHere;
        flutter.mesh.visible = flutter.u.amount.value > 0.01;
        garden.update(skyCity.near || alt > 2000);
        WX.U.wind.value = N.wind;
        const gust = Math.max(0, Math.sin(t * 0.31) * Math.sin(t * 0.17 + 1.3) + Math.sin(t * 0.73 + 2) * 0.35);
        WX.U.gust.value = Math.min(1, gust * (0.4 + N.wind));

        // Direct sun & sky hemisphere (clear, bright sun in the stratosphere!)
        const cut = 1 - coverHere * 0.82 - darkHere * 0.1;
        if (e > -0.035) {
          sun.position.copy(CENTER).addScaledVector(sd, 300);
          sun.color.copy(L.sun).lerp(tmpC.setRGB(1, 0.99, 0.96), hiK * 0.45 * smooth(e, 0.0, 0.15));
          sun.intensity = L.sunI * Math.max(0.04, cut) * smooth(e, -0.035, 0.03) * (1 + hiK * 0.15);
        } else {
          sun.position.copy(CENTER).addScaledVector(WX.moonDir, 300);
          sun.color.set(0x9db4ec);
          sun.intensity = 0.7 * moonVis * Math.max(0.15, 1 - coverHere * 0.85);
        }
        shaftU.uL.value.copy(sun.position).sub(CENTER).normalize();
        const beamK = shaftU.uL.value.y > 0.08 ? Math.min(0.03, sun.intensity * (e > -0.035 ? 0.006 : 0.007)) * smooth(shaftU.uL.value.y, 0.08, 0.2) : 0;
        shaftU.uC.value.copy(sun.color).multiplyScalar(beamK);
        shaftU.uM.value = e > -0.035 ? 0.7 : 0.6;
        shaft.visible = motes.visible = beamK > 0.002 && alt < 1000;
        hemi.color.copy(L.hemiS);
        weatherGrey(hemi.color, coverHere * 0.8, darkHere * 0.5);
        hemi.color.lerp(tmpC.setRGB(0.28, 0.42, 0.75), hiK * 0.35 * (1 - night));
        hemi.groundColor.copy(L.hemiG).lerp(tmpC.setRGB(0.45, 0.58, 0.78), hiK * 0.55 * (1 - night)); // bright cloud-bounce below!
        hemi.intensity = L.hemiI * (1 - darkHere * 0.12) + darkHere * 0.25;
        scene.userData.exposure = L.exp * (1 + darkHere * 0.35);

        // Haze thins exponentially with altitude so the 18 km city air is crystal clear
        fogBase.copy(look.hor).lerp(look.zen, 0.25);
        fogBase.multiplyScalar(1 - 0.5 * darkHere);
        const altThin = Math.exp(-alt / 7500);
        const fogD = 0.00019 * lerp(1, N.fog, weatherHere) * altThin;
        const target = cor?.room ? fogBase.clone().lerp(new THREE.Color(ROOMS[cor.room].fogColor ?? 0x0a0a0a), smooth(cor.progress, 0, 1) * 0.8) : fogBase;
        scene.fog.color.lerp(target, Math.min(1, dt * 3));
        scene.fog.density = lerp(scene.fog.density, cor?.room ? 0.012 + cor.progress * 0.02 : fogD, Math.min(1, dt * 3));

        // Update curved Earth layer uniforms
        earthU.uSunDir.value.copy(sd);
        earthU.uSunCol.value.copy(L.sun).multiplyScalar(smooth(e, -0.04, 0.08) * 1.1);
        earthU.uHemiCol.value.copy(L.hemiS).multiplyScalar(0.28 + 0.24 * smooth(e, -0.06, 0.18));
        earthU.uLimbCol.value.setRGB(0.26, 0.54, 0.92).lerp(look.hor, 0.3).multiplyScalar(0.08 + 0.92 * smooth(e, -0.14, 0.12));
        earthU.uFogCol.value.copy(fogBase);
        earthU.uNight.value = night;
        earthU.uWeatherHere.value = weatherHere;

        skyLight.color.copy(look.zen).lerp(look.hor, 0.4);
        skyLight.intensity = (2.6 * smooth(e, -0.05, 0.25) + 1.4 * moonVis) * (1 - darkHere * 0.5);
        const lampK = Math.max(night, darkHere * 0.6, smooth(-e, -0.12, 0.05) * 0.8);
        const you = R.player;
        lamps.forEach((l, k) => { l.intensity = 7 * lampK; l.position.set(k < 2 ? -2.5 : 2.5, H - 1.4, clamp(Math.round(you.z / 7) * 7 + (k % 2 ? 4 : -3), 2, LEN - 2)); });
        poolMat.opacity = 0.08 + 0.32 * lampK;
        stripMat.color.setRGB(1, 0.72, 0.47).multiplyScalar(0.06 + 1.6 * lampK);
        washMat.opacity = 0.55 * lampK;
        fire.update(t, lampK, clamp(rainHere, 0, 1));
        dock.update(t, lampK, N.wind);
        dragon.update(t, dt, lampK);
        lander.pose(t, dt);
        car.update(t, dt, here === R.reg);
        {
          const ls = lander.st, atLadder = lander.ladder(), was = ls.near;
          ls.near = !ls.flying && here === R.reg && Math.hypot(me.x - atLadder.x, me.z - atLadder.z) < 3.2 && Math.abs(me.y - ls.pos.y) < 2.5;
          if (ls.near && !was) toast("Lander", TOUCH ? "Tap Climb in" : "Press F to climb the ladder in");
          const label = ls.flying || ls.near ? lander.label() : car.label;
          if (here === R.reg && (roomActionBtn.hidden !== !label || (label && roomActionBtn.textContent !== label))) {
            roomActionBtn.hidden = !label;
            if (label) roomActionBtn.textContent = label;
          }
          lander.hud(ls.flying && ls.climb <= 0 && ls.seated && here === R.reg && ls.view === 1);
          const onPad = ls.flying && ls.grounded && Math.hypot(ls.pos.x - PAD.x, ls.pos.z - PAD.z) < PAD.half + 2 && Math.abs(ls.pos.y - PAD.y) < 3;
          if (onPad && !ls.welcomed) { ls.welcomed = true; toast("Sky City", "Welcome. F to climb out; the bridge leads through the Gate, the red car is parked at the foot of the ramp"); }
          if (!onPad && Math.hypot(ls.pos.x - PAD.x, ls.pos.z - PAD.z) > 400) ls.welcomed = false;
          const padD = Math.hypot(ls.pos.x - PAD.x, ls.pos.y - PAD.y, ls.pos.z - PAD.z);
          PAD.approach(ls.flying ? Math.max(0, Math.min(1, (650 - padD) / 450)) : 0, onPad);
        }
        const lightDir = sun.position.clone().sub(CENTER).normalize();
        skyCity.update(t, lampK, lightDir);
        if (Q.shadow) {
          const inCity = skyCity.near;
          if (inCity !== sunCity) {
            sunCity = inCity;
            const s = inCity ? 450 : 70;
            Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: inCity ? 4000 : 600 });
            sun.shadow.camera.updateProjectionMatrix();
            sun.shadow.normalBias = inCity ? 0.35 : 0.05;
            sun.shadow.bias = inCity ? -0.0004 : -0.0003;
            if (!inCity) sun.target.position.copy(CENTER);
          }
          if (inCity) {
            const p = camera.position, ty = Math.min(p.y, skyCity.C.y + 60);
            sun.target.position.set(Math.round(p.x / 8) * 8, Math.round(ty / 8) * 8, Math.round(p.z / 8) * 8);
            sun.position.copy(sun.target.position).addScaledVector(lightDir, 1800);
          }
        }
        rillNormal.offset.y -= dt * 0.02;
        rillGlow.offset.y -= dt * 0.035;
        rillMat.emissiveIntensity = 0.5 * WX.U.glow.value + 0.04 * lampK;
        slotMat.emissiveIntensity = 1.4 * lampK;
        lanternMat.opacity = 0.16 * lampK;
        for (const b of glowBits) b.visible = lampK > 0.01;

        // Rain, eaves, debris, splashes & lightning (below clouds only!)
        const windV = WX.U.windDir.value, push = N.wind * 6 + WX.U.gust.value * 4 * N.wind;
        rain.u.cam.value.copy(camera.position);
        rain.u.wind.value.set(windV.x * push, windV.y * push);
        rain.u.amount.value = rainHere * 0.75;
        rain.u.col.value.copy(look.hor).lerp(look.zen, 0.3).multiplyScalar(1.1).addScalar(0.1 + night * 0.03);
        rain.mesh.visible = rainHere > 0.01;
        eaves.u.amount.value += (clamp(rainHere * 1.1, 0, 1) - eaves.u.amount.value) * Math.min(1, dt * (rainHere > eaves.u.amount.value ? 0.25 : 0.08));
        eaves.u.col.value.copy(rain.u.col.value);
        eaves.mesh.visible = eaves.u.amount.value > 0.01 && alt < 1000;
        debris.u.cam.value.copy(camera.position);
        debris.u.wind.value.set(windV.x * push, windV.y * push);
        debris.u.amount.value = smooth(N.wind, 0.55, 1) * 0.9 * weatherHere;
        debris.u.light.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.6).add(sun.color.clone().multiplyScalar(sun.intensity * 0.25)).addScalar(WX.U.flash.value * 1.5);
        debris.mesh.visible = debris.u.amount.value > 0.01;
        const cp = camera.position;
        let shown = 0;
        for (let i = 0; i < SPL; i++) {
          const sp = spl[i]; sp.age += dt;
          if (sp.age > sp.life) {
            sp.age = 0; sp.y = -999;
            if (Math.random() < rainHere) {
              const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 13, x = cp.x + Math.cos(a) * rr, z = cp.z + Math.sin(a) * rr, y = floor(x, z);
              if (!roofed(x, y + 0.5, z)) { sp.x = x; sp.y = y + 0.03; sp.z = z; }
            }
          }
          const k = sp.age / sp.life;
          sv.set(sp.x, sp.y, sp.z);
          const sc = 0.02 + k * 0.12;
          sm4.compose(sv, sq, sp.y < -900 ? ss.set(0, 0, 0) : ss.set(sc, 1, sc));
          splashes.setMatrixAt(i, sm4); splashes.setColorAt(i, tmpC.setScalar((1 - k) * (1 - k)));
          if (sp.y > -900) shown++;
        }
        splashes.instanceMatrix.needsUpdate = true; splashes.instanceColor.needsUpdate = true; splashes.visible = shown > 0;
        splashMat.color.copy(look.hor).multiplyScalar(0.55).addScalar(0.05);
        const flash = lightning.update(t, N.storm * weatherHere);
        hemi.intensity += flash * 1.6;
        const wet = clamp(rainHere, 0, 1);
        landMat.color.setScalar(1 - wet * 0.28);
        M.water.roughness = 0.06 + wet * 0.3;
        WX.U.wet.value = wet;
        WX.U.skyLight.value.copy(look.hor).lerp(look.zen, 0.3).multiplyScalar(0.8).addScalar(0.04 + WX.U.flash.value * 0.8);
        for (const m of wetMats) m.roughness = lerp(m.userData.dryRough, 0.18, wet * 0.85);
        M.glass.opacity = 0.16 + night * 0.08;

        // PMREM sky reflection map follows altitude too!
        const key = `${todNow.toFixed(2)}|${N.cover.toFixed(2)}|${N.dark.toFixed(2)}|${Math.round(alt / 1500)}`;
        if (key !== envKey && t - envAt > 0.35) {
          envKey = key; envAt = t;
          const rt = pmrem.fromScene(envScene, 0, 0.1, 1000);
          scene.environment = rt.texture;
          scene.environmentIntensity = L.env * (1 - darkHere * 0.4);
          envRT?.dispose(); envRT = rt;
        }
        sky.position.copy(camera.position).setY(2 * TER.LAKE - camera.position.y);
        reflect();
        sky.position.copy(camera.position);
        WX.U.you.value.set(camera.position.x, camera.position.y, camera.position.z);
        for (const leak of leaks) {
          let k = 1;
          if (leak.style === "flicker") k = 0.75 + 0.25 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1));
          if (leak.style === "ripple") k = 0.85 + 0.15 * Math.sin(t * 2.3) * Math.sin(t * 1.3);
          if (leak.style === "bands") k = 0.6 + 0.4 * Math.max(0, Math.sin(t * 4.5)) ** 4;
          if (leak.style === "sun") k = 0.95 + 0.05 * Math.sin(t * 0.7);
          leak.spill.material.color.copy(leak.base).multiplyScalar(k);
          leak.light.intensity = leak.power * k;
        }
      };

      return {
        walls, blockers, barriers, floor,
        wallTop: 3.6, wallBottom: -2.5,
        outdoors: api_outdoors, lightning, refl, fire: FIRE, lander, pad: PAD, city: skyCity.C,
        post: {
          on: () => Q.shadow >= 2048 && (skyCity.near || CLOUDS.ready),
          tune(p) {
            p.bloom.enabled = skyCity.near;
            p.ao.enabled = skyCity.near && /[?&]ao=1/.test(location.search);
            const n = skyCity.C.cityU.uNight.value;
            p.bloom.strength = 0.12 + 0.55 * n;
            p.bloom.radius = 0.55;
            p.bloom.threshold = 1.1 - 0.2 * n;
            if (!p.tuned) {
              p.tuned = true;
              p.ao.updateGtaoMaterial({ radius: 22, distanceExponent: 2, thickness: 22, scale: 2, distanceFallOff: 1, samples: 12 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
            }
            p.ao.blendIntensity = 0.85;
          },
        },
        cityStart: PAD.start,
        update,
        action: { label: "Climb in", run: () => (car.st.driving || car.st.near ? car.board() : lander.board()) },
        onKey(code) {
          if (code === "KeyF") { if (car.st.driving || car.st.near) car.board(); else lander.board(); }
          if (code === "KeyV" && car.st.driving) car.st.view = 1 - car.st.view;
          if (code === "KeyR" && car.st.driving) car.reset(false);
          if (code === "KeyV" && lander.st.flying && lander.st.seated) lander.st.view = 1 - lander.st.view;
          if (code === "KeyC" && lander.st.flying && lander.st.climb <= 0) lander.engage("cruise");
          if (code === "KeyP" && lander.st.flying && lander.st.climb <= 0) lander.engage("auto");
          if (code === "KeyX" && lander.st.flying && lander.toggleSeat) lander.toggleSeat();
        },
        onFire() { if (TOUCH && lander.st.flying && lander.st.seated && lander.st.climb <= 0) lander.st.view = 1 - lander.st.view; },
        drive: (dt, input) => lander.drive(dt, input) || car.drive(dt, input),
        view: () => (lander.st.flying || lander.st.climb > 0 ? lander.view() : car.st.driving ? car.view() : null),
        car,
      };
    },
    sound(A, R, api) {
      const tone = A.filter("lowpass", 220, 0.5), toneG = A.gain(0.04);
      A.hiss().connect(tone).connect(toneG).connect(A.bus);
      const windF = A.filter("lowpass", 400, 0.8), windB = A.filter("highpass", 60, 0.5), windG = A.gain(0);
      A.hiss().connect(windB).connect(windF).connect(windG).connect(A.bus);
      const rainHi = A.filter("bandpass", 3200, 0.45), rainHiG = A.gain(0);
      A.hiss().connect(rainHi).connect(rainHiG).connect(A.bus);
      const rainLo = A.filter("lowpass", 650, 0.7), rainLoG = A.gain(0);
      A.hiss().connect(rainLo).connect(rainLoG).connect(A.bus);
      let outK = 0;
      const ctx = A.ctx, echo = ctx.createDelay(1.0); echo.delayTime.value = 0.41;
      const echoFb = A.gain(0.36), echoF = A.filter("lowpass", 2200, 0.7);
      echo.connect(echoF).connect(echoFb).connect(echo);
      const echoOut = A.gain(0.55); echo.connect(echoOut).connect(A.bus);
      const chimes = A.gain(1); chimes.connect(A.bus); chimes.connect(echo);
      const ping = (f, when, vol, dur = 2.8) => {
        for (const [mult, v, d] of [[1, vol, dur], [2.76, vol * 0.22, dur * 0.45], [5.4, vol * 0.06, dur * 0.25]]) {
          const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f * mult;
          const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v, when + 0.012); g.gain.exponentialRampToValueAtTime(0.0004, when + d);
          o.connect(g).connect(chimes); o.start(when); o.stop(when + d + 0.1);
        }
      };
      const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
      const crickets = [-0.75, 0.15, 0.8].map((pan, i) => {
        const o = ctx.createOscillator(); o.frequency.value = 4250 + i * 260;
        const g = ctx.createGain(); g.gain.value = 0;
        const panner = ctx.createStereoPanner(); panner.pan.value = pan;
        o.connect(g).connect(panner).connect(A.bus); o.start();
        return { g, next: 0, rate: 0.85 + i * 0.31 };
      });
      let nextChime = 0;
      const roarF = A.filter("lowpass", 520, 0.6), roarG = A.gain(0);
      A.hiss().connect(roarF).connect(roarG).connect(A.bus);
      const popBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.06), ctx.sampleRate);
      { const d = popBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.18)); }
      const pop = (when, vol) => {
        const src = ctx.createBufferSource(); src.buffer = popBuf; src.playbackRate.value = 0.6 + Math.random() * 1.2;
        const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1400 + Math.random() * 3200; f.Q.value = 0.9;
        const g = ctx.createGain(); g.gain.value = vol;
        src.connect(f).connect(g).connect(A.bus); src.start(when);
      };
      let waveR = 0;
      function thunder(dist, k) {
        const t0 = ctx.currentTime + dist / 343, vol = Math.min(1.3, 520 / dist + 0.18) * (0.6 + 0.4 * k);
        const make = (type, f) => {
          const src = ctx.createBufferSource(); src.buffer = audio.noise; src.loop = true;
          const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = f;
          const g = ctx.createGain(); g.gain.value = 0; src.connect(flt).connect(g).connect(A.bus);
          return { src, flt, g };
        };
        const rumble = make("lowpass", dist < 900 ? 700 : 260), sub = make("lowpass", 70), g = rumble.g.gain;
        g.setValueAtTime(0, t0);
        if (dist < 900) { g.linearRampToValueAtTime(vol, t0 + 0.025); g.exponentialRampToValueAtTime(vol * 0.3, t0 + 0.45); }
        else g.linearRampToValueAtTime(vol * 0.55, t0 + 0.5);
        let tt = t0 + 0.5;
        for (let i = 0; i < 5; i++) { g.linearRampToValueAtTime(vol * (0.2 + Math.random() * 0.4) * Math.exp(-i * 0.3), tt + 0.25 + Math.random() * 0.5); tt += 0.5 + Math.random() * 0.9; }
        g.exponentialRampToValueAtTime(0.0008, tt + 2.5);
        rumble.flt.frequency.setValueAtTime(rumble.flt.frequency.value, t0); rumble.flt.frequency.exponentialRampToValueAtTime(120, tt + 2);
        sub.g.gain.setValueAtTime(0, t0); sub.g.gain.linearRampToValueAtTime(vol * 1.6, t0 + 0.3); sub.g.gain.exponentialRampToValueAtTime(0.0008, tt + 2.5);
        for (const n of [rumble, sub]) { n.src.start(t0, Math.random() * 1.5); n.src.stop(tt + 3); }
      }
      return {
        thunder,
        update(t, dt) {
          const out = api?.outdoors?.() ? 1 : 0;
          outK += (out - outK) * Math.min(1, dt * 2);
          const lowAir = 1 - smooth(WX.U.alt.value, 1800, 4800); // rain & crickets hush above the clouds
          const w = WX.U.wind.value, g = WX.U.gust.value, now = A.ctx.currentTime;
          windG.gain.setTargetAtTime((0.025 + w * 0.22 + g * 0.16) * (0.2 + outK * 0.8) * (0.15 + 0.85 * lowAir), now, 0.3);
          windF.frequency.setTargetAtTime((260 + w * 700 + g * 700) * (0.5 + outK * 0.5), now, 0.3);
          toneG.gain.setTargetAtTime(0.04 * (1 - outK * 0.7) * lowAir, now, 0.3);
          const rn = Math.min(1.3, WX.now.rain) * lowAir;
          rainHiG.gain.setTargetAtTime(rn * 0.1 * (0.12 + outK * 0.88), now, 0.4);
          rainLoG.gain.setTargetAtTime(rn * 0.13 * (0.45 + (1 - outK) * 0.55), now, 0.4);
          const fk = api.fire?.k ?? 0;
          const fd = Math.hypot(R.player.x - (api.fire?.x ?? 0), R.player.z - (api.fire?.z ?? 0));
          const nearF = fk * clamp(1 - fd / 14, 0, 1) ** 2 * lowAir;
          roarG.gain.setTargetAtTime(nearF * 0.05, now, 0.3);
          if (nearF > 0.02 && Math.random() < nearF * 0.35) {
            pop(now + Math.random() * 0.03, nearF * (0.05 + Math.random() * 0.12));
            if (Math.random() < 0.3) pop(now + 0.03 + Math.random() * 0.05, nearF * 0.05);
          }
          const glow = WX.U.glow.value * lowAir;
          const crK = glow * outK * (1 - Math.min(1, rn));
          for (const c of crickets) {
            if (now < c.next - 0.12) continue;
            const t0 = Math.max(now + 0.02, c.next);
            if (crK > 0.02) for (let p = 0; p < 3; p++) {
              const s0 = t0 + p * 0.048;
              c.g.gain.setValueAtTime(0, s0); c.g.gain.linearRampToValueAtTime(0.014 * crK, s0 + 0.006); c.g.gain.linearRampToValueAtTime(0, s0 + 0.03);
            }
            c.next = t0 + c.rate + Math.random() * 0.2;
          }
          const gk = glow * (0.25 + outK * 0.75) * (1 - Math.min(1, rn) * 0.6);
          if (now > nextChime && gk > 0.05) { ping(PENTA[Math.floor(Math.random() * PENTA.length)], now + 0.02, 0.022 * gk); nextChime = now + 2.2 + Math.random() * 5.5; }
          const tt = WX.U.time.value, r = (tt * 9) % 150, you = R.player, dHall = Math.hypot(you.x, you.z - 24);
          if (r < waveR) waveR = 0;
          if (waveR <= dHall && r > dHall && gk > 0.05) [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => ping(f, now + 0.02 + i * 0.07, 0.018 * gk, 4));
          waveR = r;
        },
      };
    },
  };

  (function mainDoors(now, last = now) {
    requestAnimationFrame((t) => mainDoors(t, now));
    if (!MAIN || !MAIN_DOOR.leaves) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    const d = Math.hypot(me.x - MAIN.base.x, me.z - MAIN.base.z);
    const want = regions.outside?.loaded && d < 8 ? 1 : 0;
    MAIN_DOOR.open += (want - MAIN_DOOR.open) * Math.min(1, dt * (want ? 1.4 : 0.9));
    const k = smooth(MAIN_DOOR.open, 0, 1);
    for (const { hinge, s } of MAIN_DOOR.leaves) hinge.rotation.y = -s * k * 1.45;
    const sp = MAIN_DOOR.spill;
    sp.material.opacity = 0.12 + k * 0.22;
    sp.scale.y = 3.2 + k * 5;
    sp.position.z = MAIN_DOOR.spillZ - sp.scale.y / 2 + 0.4;
  })(performance.now());
