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

  // The lower level (a terrace and a gallery cut into the cliff, 6 m
  // below the shelf). Laid out here because the land is cut away for it.
  const LOWER = {
    y: -6,
    notchX: -16.9,
    stair: { x0: -18.45, x1: -17.05, z0: 9.7, z1: 23 },
    terrace: { x0: -21.5, x1: -14.2, z0: 10.5, z1: 38 },
    gallery: { x0: -14.2, x1: -5, z0: 14, z1: 34 },
  };

  // ---------- The land round the building ----------
  // (2026-12-02, Steven: "a gorgeous piece of building set in nature...
  // a vista overlooking a distant landscape.") The building sits on a
  // flat shelf along the top of a ridge. To the west a cliff drops ~36 m
  // and the ground runs down to a valley with a lake; to the east a
  // wooded hill climbs away. Mountains stand all round, far off. One
  // height function serves the meshes, the trees and your feet.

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
    // The flat shelf the building stands on: boxes [x0, x1, z0, z1].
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
    // (2026-12-03, Steven: "a step up of scale outside, put us higher, see
    // further.") Below the cliff's foot a second, far bigger drop: a steep
    // mountainside falls ~380 m more to the valley and the lake.
    // Then (same day, "make it higher") nearly a kilometre: sheer rock
    // walls and wooded ledges down to the lake.
    const LAKE = -900; // the water's height
    function raw(x, z) {
      let h;
      if (x > -13) {
        const u = Math.max(0, x - 15);
        h = u * 0.15 + Math.max(0, u - 140) * 0.2;
      } else {
        const u = -x - 13;
        const t = Math.min(1, u / 24);
        h = -36 * (1 - (1 - t) ** 3) - Math.max(0, u - 24) * 0.17;
        // The mountainside, with a few ledges stepping down it.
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
      // The lake in the valley.
      const e = ((x + 760) / 270) ** 2 + ((z - 80) / 640) ** 2 + (fbm(x / 140, z / 140, 3) - 0.5) * 0.9;
      if (e < 1.3) h = lerp(h, LAKE - 9, sstep(1.3, 0.6, e));
      // Mountains all round, far off.
      const m = sstep(1300, 2900, r);
      if (m > 0) h += m * (ridged(x / 850, z / 850) * 700 + 60);
      return h;
    }
    const T = LOWER.terrace;
    const G = LOWER.gallery;
    const notched = (x, z) => (x > LOWER.notchX && x < G.x0 && z > T.z0 - 0.05 && z < T.z1 + 0.05) || (x >= G.x0 && x < G.x1 + 0.2 && z > G.z0 - 0.2 && z < G.z1 + 0.2);
    // Grid lines either side of the notch's edges, so its walls are sharp.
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

  // ---------- The lobby: the building ----------
  // A long gallery hall under a glass ridge skylight, doors to the other
  // worlds down both sides (each through a short vestibule in a low wing),
  // photos and empty frames between them. At the near end a glass foyer:
  // out of its west side onto a deck cantilevered over the cliff, the
  // vista; out of its east side onto a terrace and the hillside. The main
  // doors at the far end still lead Outside (the road and the truck).
  // Concrete, timber, dark steel and glass, low-poly but properly lit:
  // tone mapped, sun shadows, image-based light from the sky.

  // What hangs between the doors, bay by bay from the foyer end. A stem is
  // a photo; "?" is an empty frame waiting for one ("?tall" an upright
  // one). Edit freely: a bay takes one group, a long bay two.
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
      lander: { x: 2.6, z: -13.1, yaw: 0.35 + Math.PI, pitch: 0.08 }, // facing the lander's window
      catwalk: { x: 0, z: 27.6, y: 10, yaw: Math.PI, pitch: -0.6 },
      lower: { x: -8, z: 24, y: -6, yaw: Math.PI / 2, pitch: -0.04 },
      terrace: { x: -19, z: 30, y: -6, yaw: Math.PI / 2 + 0.3, pitch: -0.05 },
    },
    build(R) {
      const W = LOBBY.half;
      const H = LOBBY.height;
      const LEN = LOBBY.length;
      const Z0 = -1; // the entrance wall
      const FOYER = 10; // the glass foyer runs from the entrance wall to here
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
      // Vertical timber boards, for cladding and the deck.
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
      // The front's slot window: dark glass that glows warm from dusk.
      const slotMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.12, metalness: 0.3, emissive: 0xffc27a, emissiveIntensity: 0 });
      const wetMats = [M.concrete, M.paving, M.deck, M.timber, M.greenRoof, M.steel];
      for (const m of wetMats) m.userData.dryRough = m.roughness;
      WX.puddles(M.paving, { key: "pavePuddles" });
      WX.puddles(M.deck, { scale: 0.45, key: "deckPuddles" });

      // A box between two corners, with shadows.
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
      // A flat panel facing +x / -x / +z / -z / up / down.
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

      // An outdoor bench running along z: a glulam seat on steel legs (they
      // were solid blocks of wood standing on the deck).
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
      let envRT = null;
      let envKey = "";
      let envAt = -1;

      const CENTER = new THREE.Vector3(-2, 0, 24);
      const sun = new THREE.DirectionalLight(0xffffff, 3);
      sun.target.position.copy(CENTER);
      scene.add(sun, sun.target);
      if (Q.shadow) {
        sun.castShadow = true;
        sun.shadow.mapSize.set(Q.shadow * 2, Q.shadow * 2);
        Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 600 });
        sun.shadow.normalBias = 0.05;
        sun.shadow.bias = -0.0003;
      }
      const hemi = new THREE.HemisphereLight(0xbcd2ef, 0x4f4a3e, 0.9);
      scene.add(hemi);
      // Daylight (or moonlight) falling through the skylight down the hall.
      const SKY_X = 3; // the skylight's half-width
      const SKY_Z0 = 0.75;
      const SKY_Z1 = LEN - 1.25;
      const skyLight = new THREE.RectAreaLight(0xdde8f5, 3, SKY_X * 2, SKY_Z1 - SKY_Z0);
      skyLight.position.set(0, H - 0.05, (SKY_Z0 + SKY_Z1) / 2);
      skyLight.rotation.x = -Math.PI / 2;
      R.add(skyLight);
      // Warm lamps down the hall that come up at dusk; they follow you.
      const lamps = [0, 1, 2, 3].map(() => {
        const l = new THREE.PointLight(0xffc98a, 0, 16, 1.6);
        R.add(l);
        return l;
      });

      // ---------- The land ----------
      // Grid lines closer together near the building, wider apart away.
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
      // One colour per triangle: the low-poly look.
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
        const nx = xs.length;
        const nz = zs.length;
        const hs = new Float32Array(nx * nz);
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hs[j * nx + i] = TER.height(xs[i], zs[j]) - (sink ? sink(xs[i], zs[j]) : 0);
        const tris = (nx - 1) * (nz - 1) * 2;
        const pos = new Float32Array(tris * 9);
        const col = new Float32Array(tris * 9);
        let o = 0;
        const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
        const tri = (i0, j0, i1, j1, i2, j2) => {
          a.set(xs[i0], hs[j0 * nx + i0], zs[j0]);
          b.set(xs[i1], hs[j1 * nx + i1], zs[j1]);
          c.set(xs[i2], hs[j2 * nx + i2], zs[j2]);
          e1.subVectors(b, a);
          e2.subVectors(c, a);
          const ny = Math.abs(e1.cross(e2).normalize().y);
          const fc = faceColor((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3, ny);
          for (const v of [a, b, c]) {
            pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z;
            col[o] = fc.r; col[o + 1] = fc.g; col[o + 2] = fc.b;
            o += 3;
          }
        };
        for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
          // Alternate the diagonal so the facets don't all lean one way.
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
      const farXs = [];
      for (let x = -4400; x <= 3800; x += 58) farXs.push(x);
      const farZs = [];
      for (let z = -4200; z <= 4300; z += 58) farZs.push(z);
      const inNear = (x, z, m) => x > NEAR.x0 + m && x < NEAR.x1 - m && z > NEAR.z0 + m && z < NEAR.z1 - m;
      const far = new THREE.Mesh(terrainGeo(farXs, farZs, (x, z) => (inNear(x, z, 60) ? 30 : 0)), landMat);
      R.add(far);
      // The far horizon: a ring of land from where the far grid ends out
      // to 42 km, with great snowy ranges 5-15 km off, hazed by distance
      // (thinner air up high, so the peaks stand clear of the valleys).
      // It's drawn first, shrunk 16x toward the eye so it fits the depth
      // range (same place on screen, so nobody can tell), then the depth is
      // cleared: everything nearer simply paints over it.
      // The far layer's shader: draw a thing shrunk 16x toward the eye (it
      // lands in the same place on screen but well inside the depth range),
      // and haze it by its true distance, thinner high up.
      // `kU` (a uniform) lets a thing switch the shrink off (1) when you come
      // close to it, like the sky city.
      const FAR_K = { value: 16 };
      const farLayer = (m, key, kU = FAR_K) => {
        m.onBeforeCompile = (sh) => {
          sh.uniforms.uFarK = kU;
          const v = "varying float vHzD;\nvarying float vHzY;\nuniform float uFarK;";
          sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${v}`).replace("#include <project_vertex>", `
            vec4 hzL = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              hzL = instanceMatrix * hzL;
            #endif
            vec3 hzW = (modelMatrix * hzL).xyz;
            vHzD = distance(hzW, cameraPosition);
            vHzY = hzW.y;
            vec4 mvPosition = viewMatrix * vec4(cameraPosition + (hzW - cameraPosition) / uFarK, 1.0);
            gl_Position = projectionMatrix * mvPosition;`);
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying float vHzD;\nvarying float vHzY;`).replace("#include <fog_fragment>", `
            #ifdef FOG_EXP2
              float hzK = 1.0 - exp(-fogDensity * vHzD * 0.95 * exp(-max(0.0, vHzY + 300.0) / 3200.0));
              gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hzK);
              // Lost in the haze it fades out into the sky itself, so in
              // rain the far ranges vanish into the cloud instead of
              // standing as a flat wall of fog colour.
              gl_FragColor.a = 1.0 - smoothstep(0.7, 0.97, hzK);
            #endif`);
        };
        m.customProgramCacheKey = () => key;
        // Blended but still drawn in the opaque pass (so it keeps its place
        // straight after the sky): custom blending works with transparent off.
        m.blending = THREE.CustomBlending;
        m.blendSrc = THREE.SrcAlphaFactor;
        m.blendDst = THREE.OneMinusSrcAlphaFactor;
        return m;
      };
      // (Finer since "add detail to distant mountains": twice the facets
      // round, half again outward, and a second, smaller layer of ridges
      // carving gullies and arêtes into the big ranges.)
      const HZ = { r0: 3500, r1: 42000, rings: Q.density >= 1 ? 120 : 84, segs: Q.density >= 1 ? 768 : 448, k: 16 };
      const hzHeight = (x, z) => {
        const r = Math.hypot(x, z - 22);
        const edge = TER.raw(clamp(x, -4400, 3800), clamp(z, -4200, 4300));
        let h = lerp(edge, -300 + (TER.fbm(x / 2600, z / 2600, 3) - 0.5) * 700, smooth(r, 4200, 9000));
        const west = 1 + 0.5 * Math.max(0, -x / r); // the grandest range beyond the lake
        const big = Math.pow(TER.ridged(x / 5200 + 5.3, z / 5200 - 2.1), 1.5);
        h += smooth(r, 4800, 13000) * (big * 3600 * west + 150);
        // Gullies and arêtes, strongest on the high ground.
        h += smooth(r, 4500, 9000) * (Math.pow(TER.ridged(x / 1150 - 3.7, z / 1150 + 8.2), 2) * 520 - 120) * (0.35 + Math.min(1, big * 1.6));
        return h - (r * r) / (2 * 6.37e6 * 1.17); // the earth's curve
      };
      const horizon = (() => {
        const { r0, r1, rings, segs } = HZ;
        const P = [];
        for (let i = 0; i <= rings; i++) {
          const r = r0 * Math.pow(r1 / r0, i / rings);
          const row = [];
          for (let j = 0; j < segs; j++) {
            const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2;
            const x = Math.cos(a) * r;
            const z = 22 + Math.sin(a) * r;
            row.push(new THREE.Vector3(x, hzHeight(x, z), z));
          }
          P.push(row);
        }
        const pos = new Float32Array(rings * segs * 18);
        const col = new Float32Array(rings * segs * 18);
        let o = 0;
        const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
        const tri = (a, b, c) => {
          e1.subVectors(b, a);
          e2.subVectors(c, a);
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
          tri(a, b, c);
          tri(b, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        g.computeVertexNormals();
        const m = new THREE.MeshLambertMaterial({ vertexColors: true });
        farLayer(m, "horizon");
        const mesh = new THREE.Mesh(g, m);
        mesh.frustumCulled = false;
        mesh.renderOrder = -9; // straight after the sky
        mesh.userData.keep = true;
        R.add(mesh);
        return mesh;
      })();
      // After the far layer (the horizon, the dragon) the depth is cleared,
      // by an empty mesh drawn next, so everything nearer paints over it.
      {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
        const clearer = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false }));
        clearer.frustumCulled = false;
        clearer.renderOrder = -8;
        clearer.userData.keep = true;
        clearer.onAfterRender = (r) => r.clearDepth();
        R.add(clearer);
      }

      // A dragon (Steven, 2026-12-03: "add a dragon circling the top of one,
      // or two... alternate between the two mountain tops"). It picks the
      // two grandest peaks seen from the lookout, circles one a couple of
      // times, then crosses the sky to the other, and back. Low-poly and
      // dark; ~500 m across the wings, so it reads as a dragon, not a bird, at
      // 8-13 km. It lives in
      // the far layer (shrunk toward the eye like the horizon).
      const dragon = (() => {
        const LK = { x: -19, z: 31 };
        let best = [];
        for (let a = -1.2; a <= 1.2; a += 0.02) {
          for (let d = 6000; d <= 13000; d += 250) {
            const x = LK.x - Math.cos(a) * d;
            const z = LK.z + Math.sin(a) * d;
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
          o.position.set(x, y, z);
          o.frustumCulled = false;
          o.renderOrder = -8.5;
          parent.add(o);
          return o;
        };
        const bodyG = new THREE.SphereGeometry(1, 7, 5);
        part(bodyG, body, root).scale.set(2.1, 1.8, 6.5);
        // Neck and head, reaching forward (+z).
        const neck = new THREE.Group();
        neck.position.set(0, 0.6, 5.5);
        root.add(neck);
        const neckG = new THREE.CylinderGeometry(0.7, 1.2, 5, 6).rotateX(Math.PI / 2).translate(0, 0, 2.2);
        part(neckG, body, neck);
        const head = new THREE.Group();
        head.position.set(0, 0.3, 4.8);
        neck.add(head);
        part(new THREE.ConeGeometry(1.1, 4, 5).rotateX(Math.PI / 2).translate(0, 0, 1.8), body, head);
        for (const s of [-1, 1]) {
          part(new THREE.ConeGeometry(0.25, 2.2, 4).rotateX(-Math.PI / 2.6).translate(0, 0.4, -0.9), body, head, s * 0.6, 0.7, 0.2);
          part(new THREE.SphereGeometry(0.22, 5, 3), eyeM, head, s * 0.6, 0.35, 1.1);
        }
        // The tail: a chain of tapering segments that undulate.
        const tail = [];
        let prev = root;
        for (let i = 0; i < 9; i++) {
          const seg = new THREE.Group();
          seg.position.set(0, 0, i === 0 ? -5.5 : -2.5);
          prev.add(seg);
          const r0 = 1.1 * (1 - i / 9) + 0.1;
          part(new THREE.CylinderGeometry(Math.max(0.08, r0 * 0.75), r0, 2.7, 5).rotateX(-Math.PI / 2).translate(0, 0, -1.25), body, seg);
          tail.push(seg);
          prev = seg;
        }
        part(new THREE.ConeGeometry(0.9, 1.6, 3).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 0.25, 1).translate(0, 0, -2.4), body, prev);
        // Wings: an inner part flapping at the shoulder, an outer part
        // hinged at the elbow that lags behind, so the stroke whips.
        const tri = (pts) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
          g.computeVertexNormals();
          return g;
        };
        const bone = (a, b, parent) => {
          const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
          const len = d.length();
          const g = new THREE.CylinderGeometry(0.12, 0.2, len, 4).translate(0, len / 2, 0);
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
          return part(g, body, parent, a[0], a[1], a[2]);
        };
        const wings = [];
        for (const s of [-1, 1]) {
          const inner = new THREE.Group();
          inner.position.set(s * 1.5, 0.9, 1.8);
          root.add(inner);
          const E = [s * 6.5, 0.5, 0.6];
          part(tri([[0, 0, 0], E, [s * 6.5, 0, -6.2], [0, 0, 0], [s * 6.5, 0, -6.2], [s * 0.4, -0.2, -5.2]]), wingM, inner);
          bone([0, 0, 0], E, inner);
          const outer = new THREE.Group();
          outer.position.set(...E);
          inner.add(outer);
          const Wr = [s * 6, 0.3, -0.4];
          const T1 = [s * 10, 0, -3.8];
          const T2 = [s * 7, 0, -7];
          const T3 = [0, -0.5, -6.8];
          part(tri([[0, 0, 0], Wr, T1, [0, 0, 0], T1, T2, [0, 0, 0], T2, T3]), wingM, outer);
          bone([0, 0, 0], Wr, outer);
          bone(Wr, T1, outer);
          bone(Wr, T2, outer);
          wings.push({ s, inner, outer });
        }
        root.scale.setScalar(14);
        root.userData.keep = true; // it moves: mergeStatic must leave it be
        R.add(root);

        // Flight: steer at a point a little ahead round the current peak;
        // switching peaks just changes the circle it steers for, so the
        // crossing is a natural sweeping turn.
        const RAD = 1000;
        const SPEED = 190;
        let cur = 0;
        let lapT = 0;
        const pos = new THREE.Vector3(A.x + RAD, A.y + 300, A.z);
        let head2 = 0; // heading, radians (0 = +z)
        let bank = 0;
        const tgt = new THREE.Vector3();
        return {
          root,
          update(t, dt, nightK) {
            dt = Math.min(dt, 0.1);
            lapT += dt;
            if (lapT > 80) { lapT = 0; cur = 1 - cur; }
            const P = peaks[cur];
            const a = Math.atan2(pos.z - P.z, pos.x - P.x) + 0.55;
            tgt.set(P.x + Math.cos(a) * RAD, P.y + 420 + Math.sin(t * 0.13) * 80, P.z + Math.sin(a) * RAD);
            const want = Math.atan2(tgt.x - pos.x, tgt.z - pos.z);
            let dh = want - head2;
            dh = Math.atan2(Math.sin(dh), Math.cos(dh));
            const turn = clamp(dh, -0.45 * dt, 0.45 * dt);
            head2 += turn;
            bank = lerp(bank, clamp((-turn / Math.max(dt, 1e-3)) * 1.6, -0.7, 0.7), Math.min(1, dt * 2));
            pos.x += Math.sin(head2) * SPEED * dt;
            pos.z += Math.cos(head2) * SPEED * dt;
            const climb = clamp((tgt.y - pos.y) * 0.3, -40, 40);
            pos.y += climb * dt;
            root.position.copy(pos);
            root.rotation.set(-climb / SPEED * 0.6, head2, bank, "YXZ");
            // Wingbeats: steady while it crosses, gliding with the odd
            // stroke while it circles.
            const far = Math.hypot(pos.x - P.x, pos.z - P.z) > RAD * 1.6;
            const amp = far || climb > 15 ? 0.65 : 0.12 + 0.5 * Math.pow(Math.max(0, Math.sin(t * 0.21)), 6);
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

      // A city in a glass bubble, hanging in the sky west of the lookout,
      // ~1.5 km up and 3.5 km out (Steven, 2026-12-03: "we add a city in a
      // bubble in the sky up there, and then we're gonna build a vehicle to
      // manually fly up to it"; sky first, space later). A disc of towers
      // with lit windows under a geodesic glass dome, a dark saucer beneath
      // with rings of lights round its rim, turning slowly. From afar it's
      // in the far layer (shrunk toward the eye); within ~2.5 km it's drawn
      // normally, so you can fly right up to it.
      const skyCity = (() => {
        // (Then, same day, "it's tiny" up close: now ~3 km across, towers to
        // ~500 m, set ~15 km out on the same bearing and ~4 km up, so from the
        // gallery it looks about as it did. S scales everything from the
        // first, 360 m version.)
        const C = (() => {
          const bx = -3400 + 19, bz = -600 - 31, bl = Math.hypot(bx, bz);
          const x = -19 + (bx / bl) * 15000, z = 31 + (bz / bl) * 15000;
          let top = -Infinity;
          for (let a = 0; a < Math.PI * 2; a += 0.3) for (const rr of [0, 800, 1600]) top = Math.max(top, hzHeight(x + Math.cos(a) * rr, z + Math.sin(a) * rr));
          return { x, y: Math.max(4000, top + 1300), z, R: 1500 };
        })();
        const S = C.R / 360;
        const kU = { value: 16 };
        const root = new THREE.Group();
        root.position.set(C.x, C.y, C.z);
        root.userData.keep = true;
        const parts = [];
        const add = (mesh, order) => {
          mesh.frustumCulled = false;
          mesh.userData.order = order; // 0 solid, 1 glass
          root.add(mesh);
          parts.push(mesh);
          return mesh;
        };
        // ---------- The city plan: districts, streets, landmarks ----------
        // (Steven, 2026-12-03: "districts first", a real city that will be
        // good to drive through later but "not obviously a ride"; "just put
        // the idea of things there", no detail yet.) Laid out in the city's
        // (u, v) frame: u toward the gallery (the Gate), v across. Each
        // district has its own street grid (angle, block size, heights), a
        // curving ring boulevard rings downtown, the floor rises into a
        // terraced hill and sinks into a bowl round the Engine Core, and a
        // canal runs from the plaza to the Sky Well, a glass floor over a
        // shaft straight down through the city to the valley.
        const D = new THREE.Vector2(-19 - C.x, 31 - C.z).normalize(); // toward the gallery: the entrance side
        const P = new THREE.Vector2(-D.y, D.x);
        const toXZ = (u, v) => [D.x * u + P.x * v, D.y * u + P.y * v];
        C.D = D; C.P = P;
        const cityU = { uNight: { value: 0 }, uTime: { value: 0 }, uD: { value: D }, uP: { value: P } };
        C.cityU = cityU;
        const DEG = Math.PI / 180;
        const pol = (deg, r) => [Math.cos(deg * DEG) * r, Math.sin(deg * DEG) * r];
        const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
        const PLAZA = 190, AV = 28; // AV: the avenue's half width, sidewalks included
        // The lie of the land.
        const HILL = { c: pol(172, 900), r0: 110, r1: 520, top: 30, steps: 4 };
        const BOWL = { c: pol(232, 760), r0: 130, r1: 400, depth: 16 };
        // The Sky Well (Steven, 2026-12-03: "make this way bigger and more of
        // a central part ... imply that people are living under here ...
        // people are living in the walls of the side of the thing too"; then
        // "just do a circle without such a massive border"): the heart of the
        // Canal District, a glass floor 320 m across at street level over a
        // shaft lined with homes all the way down through the hull to the
        // open sky.
        const WELL = { c: pol(122, 1030), r: 160, ro: 163.5 };
        // The rim road: up on a viaduct most of the way round, down to the
        // ground at three junctions, and into a covered tunnel along the
        // Engine Works side. hR(theta) is its height (theta from the Gate).
        const RIM = { r0: C.R - 78, r1: C.R - 62 };
        const RIMK = [[0, 12], [25, 12], [40, 0], [52, 0], [67, 12], [148, 12], [163, 0], [175, 0], [190, -12], [250, -12], [262, 0], [274, 0], [289, 12], [360, 12]];
        const hR = (th) => {
          let d = (th / DEG) % 360;
          if (d < 0) d += 360;
          for (let i = 0; i + 1 < RIMK.length; i++) {
            const [a0, h0] = RIMK[i], [a1, h1] = RIMK[i + 1];
            if (d <= a1) return h0 + (h1 - h0) * sm((d - a0) / (a1 - a0));
          }
          return 12;
        };
        const inRim = (u, v) => { const r = Math.hypot(u, v); return r >= RIM.r0 && r < RIM.r1; };
        C.hR = hR; C.RIM = RIM; C.inRim = inRim;
        const H = (u, v) => {
          if (Math.hypot(u - WELL.c[0], v - WELL.c[1]) < WELL.ro) return 0;
          let h = 0;
          const dh = Math.hypot(u - HILL.c[0], v - HILL.c[1]);
          if (dh < HILL.r1) {
            // terraces: flat shelves joined by smooth ramps (~12%)
            const k = Math.min(HILL.steps, Math.max(0, (HILL.steps * (HILL.r1 - dh)) / (HILL.r1 - HILL.r0)));
            const f = k - Math.floor(k);
            h += (HILL.top / HILL.steps) * Math.min(HILL.steps, Math.floor(k) + (f < 0.4 ? 0 : sm((f - 0.4) / 0.6)));
          }
          const db = Math.hypot(u - BOWL.c[0], v - BOWL.c[1]);
          if (db < BOWL.r1) h -= BOWL.depth * sm((BOWL.r1 - db) / (BOWL.r1 - BOWL.r0));
          return h;
        };
        C.H = H;
        // Districts: downtown inside a wavy ring, the rest round it by angle
        // (from the Gate, going round), with wavy borders.
        const rD = (th) => 650 + 35 * Math.sin(3 * th + 0.7) + 15 * Math.sin(5 * th);
        const DOWN = { id: "down", name: "Downtown", ang: 0, bu: 110, bv: 90, st: 12, su: 2, sv: 2, park: 0.05, jit: 0, tones: [0xb9b2a6, 0x8e959c, 0xcfc7b6, 0x6f767d, 0x9aa3a8, 0x7d8a96] };
        const DIST = [
          { id: "gate", name: "Gate Quarter", a0: -30, a1: 30, ang: 0, bu: 84, bv: 64, st: 10, fl: [2, 5], su: 3, sv: 2, park: 0.1, jit: 0, tones: [0xd6cbb6, 0xc9b79c, 0xe2dccf, 0xb8a58b] },
          { id: "old", name: "Old Quarter", a0: 30, a1: 92, ang: 17, bu: 50, bv: 40, st: 7, fl: [3, 6], su: 2, sv: 2, park: 0.04, jit: 6, tones: [0x9a5b44, 0xb07a52, 0x8a4b3a, 0xc29a6a, 0xa86a4c] },
          { id: "canal", name: "Canal District", a0: 92, a1: 150, ang: -9, bu: 92, bv: 62, st: 10, fl: [4, 8], su: 3, sv: 2, park: 0.08, jit: 0, tones: [0xe0d6c2, 0xa7b4bd, 0xcbbfa8, 0x8fa2ad] },
          { id: "terr", name: "Garden Terraces", a0: 150, a1: 208, ang: 34, bu: 70, bv: 56, st: 9, fl: [3, 7], su: 2, sv: 2, park: 0.16, jit: 0, tones: [0xeeeae0, 0xded5c0, 0xd2c8b0] },
          { id: "works", name: "Engine Works", a0: 208, a1: 266, ang: 45, bu: 130, bv: 90, st: 14, fl: [2, 4], su: 2, sv: 2, park: 0, jit: 0, tones: [0x5e5650, 0x6e4a3a, 0x4c5054, 0x7a6a5a] },
          { id: "harb", name: "Harbour", a0: 266, a1: 306, ang: -22, bu: 150, bv: 64, st: 14, fl: [2, 3], su: 1, sv: 1, park: 0, jit: 0, tones: [0x6f7d88, 0x8a96a0, 0x5d6b78, 0xa0a8ae] },
          { id: "park", name: "Museum Park", a0: 306, a1: 330 },
        ];
        const district = (u, v) => {
          const r = Math.hypot(u, v), th = Math.atan2(v, u);
          if (r < PLAZA) return "plaza";
          if (r < rD(th)) return "down";
          let a = th / DEG + 10 * Math.sin(r / 110) + 6 * Math.sin(r / 47 + 1);
          while (a < -30) a += 360;
          while (a >= 330) a -= 360;
          for (const d of DIST) if (a >= d.a0 && a < d.a1) return d.id;
          return "gate";
        };
        C.district = district;
        // Places kept clear of blocks: the plaza, the rim (a road, then a
        // promenade against the glass), the avenue, the ring boulevard, the
        // canal and its quays, and the landmarks' sites.
        const CANAL = [pol(112, PLAZA), pol(106, 360), pol(118, 520), pol(113, 650)];
        {
          const [px, py] = CANAL[CANAL.length - 1], dx = px - WELL.c[0], dy = py - WELL.c[1], l = Math.hypot(dx, dy);
          CANAL.push([WELL.c[0] + (dx / l) * (WELL.ro + 14), WELL.c[1] + (dy / l) * (WELL.ro + 14)]);
        }
        const CANAL_W = 7; // half the water's width
        C.canalW = CANAL_W;
        const segDist = (u, v, pts) => {
          let best = Infinity;
          for (let i = 0; i + 1 < pts.length; i++) {
            const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
            const dx = bx - ax, dy = by - ay;
            const k = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
            best = Math.min(best, Math.hypot(u - ax - dx * k, v - ay - dy * k));
          }
          return best;
        };
        C.canalD = (u, v) => segDist(u, v, CANAL);
        const MUSEUM = { c: pol(320, 1080) };
        const GTOWER = { c: pol(163, 1200) };
        const PADS = [pol(274, 1200), pol(287, 1215), pol(300, 1195)];
        const SITES = [
          { c: WELL.c, r: WELL.ro + 25 }, { c: HILL.c, r: 75 }, { c: BOWL.c, r: 150 }, { c: MUSEUM.c, r: 90 }, { c: GTOWER.c, r: 32 },
          ...PADS.map((c) => ({ c, r: 60 })),
        ];
        const reserved = (u, v) => {
          const r = Math.hypot(u, v), th = Math.atan2(v, u);
          if (r < PLAZA + 18 || r > C.R - 85) return true;
          if (u > 0 && Math.abs(v) < AV + 4) return true;
          if (Math.abs(r - rD(th)) < 17) return true;
          if (segDist(u, v, CANAL) < 24) return true;
          for (const s of SITES) if (Math.hypot(u - s.c[0], v - s.c[1]) < s.r) return true;
          return false;
        };
        // Blocks on each district's own grid; a block is kept only if it
        // sits wholly in its district and clear of the reserved places, so
        // the borders between districts open into odd-angled streets and
        // little squares where grids meet.
        const e1 = (a) => [Math.cos(a), Math.sin(a)];
        const e2 = (a) => [-Math.sin(a), Math.cos(a)];
        const blocks = [], lots = [];
        C.solid = []; // footprints you bump into: { c: [[u, v] x n], b, t }
        {
          const r = rng(902);
          for (const dd of [DOWN, ...DIST]) {
            if (!dd.bu) continue;
            const a = dd.ang * DEG, [ca, sa] = e1(a);
            const ou = r() * dd.bu, ov = r() * dd.bv;
            const n = Math.ceil(C.R / Math.min(dd.bu, dd.bv)) + 2;
            for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
              const x0 = i * dd.bu + ou + dd.st / 2 + 3, x1 = (i + 1) * dd.bu + ou - dd.st / 2 - 3;
              const y0 = j * dd.bv + ov + dd.st / 2 + 3, y1 = (j + 1) * dd.bv + ov - dd.st / 2 - 3;
              const gx = (x0 + x1) / 2, gy = (y0 + y1) / 2;
              const cu = gx * ca - gy * sa, cv = gx * sa + gy * ca;
              if (Math.hypot(cu, cv) > C.R) continue;
              const ba = a + (dd.jit ? (r() - 0.5) * 2 * dd.jit * DEG : 0);
              const hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
              const [f1, f2] = [e1(ba), e2(ba)];
              let ok = true;
              for (const sx of [-1, 0, 1]) for (const sy of [-1, 0, 1]) {
                const pu = cu + f1[0] * hx * sx + f2[0] * hy * sy, pv = cv + f1[1] * hx * sx + f2[1] * hy * sy;
                if (district(pu, pv) !== dd.id || reserved(pu, pv)) ok = false;
              }
              if (!ok) continue;
              const blk = { dd, u: cu, v: cv, a: ba, hx, hy, park: r() < dd.park };
              blocks.push(blk);
              if (blk.park) continue;
              // Lots: 1..su x 1..sv per block, sometimes with a gap between.
              const nu = 1 + Math.floor(r() * dd.su), nv = 1 + Math.floor(r() * dd.sv);
              for (let p = 0; p < nu; p++) for (let q2 = 0; q2 < nv; q2++) {
                const gap = r() < 0.5 ? 0 : 2 + r() * 4;
                const lx0 = -hx + (2 * hx * p) / nu + (p ? gap / 2 : 0), lx1 = -hx + (2 * hx * (p + 1)) / nu - (p < nu - 1 ? gap / 2 : 0);
                const ly0 = -hy + (2 * hy * q2) / nv + (q2 ? gap / 2 : 0), ly1 = -hy + (2 * hy * (q2 + 1)) / nv - (q2 < nv - 1 ? gap / 2 : 0);
                const lx = (lx0 + lx1) / 2, ly = (ly0 + ly1) / 2;
                const lu = cu + f1[0] * lx + f2[0] * ly, lv = cv + f1[1] * lx + f2[1] * ly;
                const lhx = (lx1 - lx0) / 2, lhy = (ly1 - ly0) / 2;
                let h;
                if (dd.id === "down") {
                  const d = Math.hypot(lu, lv);
                  h = 3.6 * Math.round(4 + r() * 8);
                  h += 3.6 * Math.round(Math.pow(Math.max(0, 1 - d / 720), 1.2) * (30 + 110 * Math.pow(r(), 1.3)));
                } else h = 3.6 * Math.round(dd.fl[0] + r() * (dd.fl[1] - dd.fl[0]));
                const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [lu + f1[0] * lhx * sx + f2[0] * lhy * sy, lv + f1[1] * lhx * sx + f2[1] * lhy * sy]);
                const b = Math.min(...c.map(([pu, pv]) => H(pu, pv))) - 1.5;
                const t = H(lu, lv) + h;
                const lot = { dd, u: lu, v: lv, a: ba, hx: lhx, hy: lhy, h, b, t, c, tone: dd.tones[Math.floor(r() * dd.tones.length)] };
                lots.push(lot);
                C.solid.push({ c, b, t });
              }
            }
          }
        }
        C.lots = lots;
        C.blocks = blocks;
        // Placeholder buildings: one box per lot (downtown's tall ones as a
        // podium and a slimmer tower), the odd sky bridge downtown, stacks
        // in the Engine Works. Windows and floors are drawn by the shader.
        const boxes = []; // { u, v, a, sx, sz, y0, y1, tone, style, top }
        const styleOf = (id, tall) => (id === "down" ? (tall ? 4 : 0) : id === "old" ? 2 : id === "works" || id === "harb" ? 3 : 1);
        
        const stacks = [];
        {
          const r = rng(907);
          for (const l of lots) {
            if (l.dd.id === "down" && l.h > 110) {
              const pod = 3.6 * (4 + Math.floor(r() * 3));
              boxes.push({ u: l.u, v: l.v, a: l.a, sx: l.hx * 2, sz: l.hy * 2, y0: l.b, y1: l.t - l.h + pod, tone: l.tone, style: 0 });
              const k = 0.62 + r() * 0.2;
              boxes.push({ u: l.u, v: l.v, a: l.a, sx: l.hx * 2 * k, sz: l.hy * 2 * k, y0: l.b, y1: l.t, tone: l.tone, style: styleOf("down", true), top: l });
            } else boxes.push({ u: l.u, v: l.v, a: l.a, sx: l.hx * 2, sz: l.hy * 2, y0: l.b, y1: l.t, tone: l.tone, style: styleOf(l.dd.id, false), top: l });
            if (l.dd.id === "works" && r() < 0.35) {
              const [f1, f2] = [e1(l.a), e2(l.a)];
              const ox = l.hx * 0.6 * (r() < 0.5 ? -1 : 1), oy = l.hy * 0.6 * (r() < 0.5 ? -1 : 1);
              stacks.push({ u: l.u + f1[0] * ox + f2[0] * oy, v: l.v + f1[1] * ox + f2[1] * oy, rad: 3 + r() * 4, y0: l.b, y1: l.t + 25 + r() * 55 });
            }
          }
          // Sky bridges between tall downtown towers across a street.
          const tall = lots.filter((l) => l.dd.id === "down" && l.h > 150);
          let nb = 0;
          for (let i = 0; i < tall.length && nb < 18; i++) for (let j = i + 1; j < tall.length && nb < 18; j++) {
            const A = tall[i], B = tall[j];
            const du = B.u - A.u, dv = B.v - A.v, d = Math.hypot(du, dv);
            if (d < 95 || d > 135 || (Math.abs(du) > 8 && Math.abs(dv) > 8)) continue;
            if (r() < 0.5) continue;
            const y = Math.min(A.t, B.t) * (0.45 + r() * 0.3);
            boxes.push({ u: (A.u + B.u) / 2, v: (A.v + B.v) / 2, a: Math.atan2(dv, du), sx: d * 0.75, sz: 9, y0: y, y1: y + 7.2, tone: 0x8fa3b0, style: 4 });
            nb++;
          }
        }
        const rotFor = (a) => { const [eu, ev] = e1(a); const dx = D.x * eu + P.x * ev, dz = D.y * eu + P.y * ev; return Math.atan2(-dz, dx); };
        {
          const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
          const mat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.1 }), "cityBlds", kU);
          const prev = mat.onBeforeCompile;
          mat.onBeforeCompile = (sh, rr) => {
            prev(sh, rr);
            Object.assign(sh.uniforms, cityU);
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec2 vSeed;\nattribute float aStyle;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;").replace("#include <begin_vertex>", `#include <begin_vertex>
              vCP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
              vCN = normalize(mat3(instanceMatrix) * objectNormal);
              vSeed = instanceMatrix[3].xz;
              vStyle = aStyle;
              vBase = instanceMatrix[3].y;
              vTop = instanceMatrix[3].y + length(instanceMatrix[1].xyz);`);
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
              varying vec3 vCP;
              varying vec3 vCN;
              varying vec2 vSeed;
              varying float vStyle;
              varying float vTop;
              varying float vBase;
              uniform float uNight;
              float cHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
              .replace("#include <color_fragment>", `#include <color_fragment>
              // Facades by style: 0 offices, 1 homes, 2 old brick, 3 sheds,
              // 4 glass towers. Shops along the street, a cornice at the top.
              float cRoof = step(0.5, vCN.y);
              float st = floor(vStyle + 0.5);
              vec2 cT = vec2(-vCN.z, vCN.x) / max(length(vCN.xz), 1e-3);
              float along = dot(vCP.xz, cT);
              float gy = vCP.y - vBase - 1.5;
              float topD = vTop - vCP.y;
              vec3 wallC = diffuseColor.rgb;
              vec3 col = wallC;
              vec3 cEm = vec3(0.0);
              float cGlass = 0.0;
              float h1 = cHash(vec3(vSeed, 1.0));
              if (cRoof > 0.5) {
                float n = cHash(vec3(floor(vCP.xz * 1.5), 3.0));
                col = wallC * 0.4 + 0.07 + n * 0.035;
              } else {
                float FH = st < 0.5 ? 3.8 : st < 1.5 ? 3.0 : st < 2.5 ? 3.4 : st < 3.5 ? 6.0 : 3.6;
                float BW = st < 0.5 ? 3.0 : st < 1.5 ? 3.2 : st < 2.5 ? 2.6 : st < 3.5 ? 12.0 : 1.5;
                vec4 WB = st < 0.5 ? vec4(0.06, 0.94, 0.2, 0.92) : st < 1.5 ? vec4(0.22, 0.78, 0.3, 0.82) : st < 2.5 ? vec4(0.3, 0.7, 0.14, 0.84) : st < 3.5 ? vec4(0.04, 0.96, 0.6, 0.78) : vec4(0.05, 0.95, 0.14, 0.98);
                float WA = (WB.y - WB.x) * (WB.w - WB.z);
                float fl = gy / FH, bay = along / BW;
                float fy = fract(fl), fx = fract(bay);
                float aa = clamp(max(fwidth(fl), fwidth(bay)) * 1.2 - 0.2, 0.0, 1.0);
                float upper = step(4.4, gy);
                float win = step(WB.x, fx) * step(fx, WB.y) * step(WB.z, fy) * step(fy, WB.w);
                float w = mix(win, WA, aa) * upper;
                float sl = mix(1.0 - step(0.07, fy), 0.07, aa) * upper;
                if (st > 1.5 && st < 2.5) col *= mix(0.9 + 0.1 * step(0.5, fract(vCP.y * 4.0)), 0.95, clamp(fwidth(vCP.y * 4.0) - 0.3, 0.0, 1.0));
                if (st > 2.5 && st < 3.5) col *= mix(0.86 + 0.14 * step(0.5, fract(along / 0.6)), 0.93, clamp(fwidth(along / 0.6) - 0.3, 0.0, 1.0));
                vec3 glassC = (st < 0.5 || st > 3.5) ? vec3(0.1, 0.14, 0.18) : vec3(0.05, 0.06, 0.07);
                col = mix(col, glassC, w);
                col = mix(col, col * 0.62, sl * (1.0 - w) * step(st, 3.5));
                if (st < 1.5 && st > 0.5) {
                  float bal = step(0.55, cHash(vec3(floor(bay), floor(fl * 0.5), 9.0))) * step(0.02, fy) * step(fy, 0.3) * upper * (1.0 - aa);
                  col = mix(col, wallC * 0.45, bal * 0.85);
                }
                float corn = step(topD, 0.9) * step(st, 3.5);
                col = mix(col, st > 1.5 && st < 2.5 ? wallC * 1.15 + 0.06 : wallC * 0.55, corn);
                float ground = 1.0 - upper;
                if (st > 2.5 && st < 3.5) {
                  float dr = ground * step(0.3, fract(along / 24.0)) * step(fract(along / 24.0), 0.7) * step(gy, 4.0);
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
                vec3 glow = (st < 0.5 || st > 3.5) ? vec3(0.8, 0.88, 1.0) : mix(vec3(1.0, 0.76, 0.48), vec3(1.0, 0.88, 0.65), cHash(vec3(floor(bay), floor(fl), 4.0)));
                cEm += glow * upper * (win * (1.0 - aa) * lit * (0.02 + uNight * 0.09) + aa * WA * (0.01 + 0.03 * uNight));
                cGlass = w;
              }
              diffuseColor.rgb = col;`)
              .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, cGlass * (1.0 - uNight));")
              .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.25, cGlass * (1.0 - uNight));")
              .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEm;");
          };
          mat.customProgramCacheKey = () => "cityBlds4";
          C.bldMat = mat;
          geo.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => o.style ?? 1)), 1));
          const mesh = new THREE.InstancedMesh(geo, mat, boxes.length);
          const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
          const col = new THREE.Color();
          boxes.forEach((o, k) => {
            const [x, z] = toXZ(o.u, o.v);
            q.setFromAxisAngle(Y1, rotFor(o.a));
            m4.compose(pos.set(x, o.y0, z), q, sc.set(o.sx, o.y1 - o.y0, o.sz));
            mesh.setMatrixAt(k, m4);
            mesh.setColorAt(k, col.setHex(o.tone));
          });
          add(mesh, 0);
          if (stacks.length) {
            const sm2 = farLayer(new THREE.MeshStandardMaterial({ color: 0x5b524c, roughness: 0.7, metalness: 0.3 }), "cityStack", kU);
            const st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.8, 1, 1, 12).translate(0, 0.5, 0), sm2, stacks.length);
            stacks.forEach((s, k) => {
              const [x, z] = toXZ(s.u, s.v);
              st.setMatrixAt(k, m4.makeScale(s.rad, s.y1 - s.y0, s.rad).setPosition(x, s.y0, z));
              C.solid.push({ c: [0, 1, 2, 3, 4, 5].map((i) => [s.u + Math.cos(i * 1.047) * s.rad, s.v + Math.sin(i * 1.047) * s.rad]), b: s.y0, t: s.y1 });
            });
            add(st, 0);
          }
        }
        // ---------- Landmarks (rough shapes, just the idea) ----------
        // A material that's see-through even in the far layer (which sets
        // its own alpha for the haze).
        const seeThrough = (m) => {
          const p = m.onBeforeCompile;
          m.onBeforeCompile = (sh, rr) => { p(sh, rr); sh.fragmentShader = sh.fragmentShader.replace("#include <premultiplied_alpha_fragment>", "gl_FragColor.a *= diffuseColor.a;\n#include <premultiplied_alpha_fragment>"); };
          m.transparent = false;
          m.depthWrite = false;
          return m;
        };
        const landmarks = [];
        const put = (geo, mat, u, v, y, a = 0, order = 0) => {
          const [x, z] = toXZ(u, v);
          const o = add(new THREE.Mesh(geo, mat), order);
          o.position.set(x, y, z);
          o.rotation.y = rotFor(a);
          return o;
        };
        const ring = (u, v, rad, b, t, n = 16) => C.solid.push({ c: Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * Math.PI * 2) * rad, v + Math.sin((i / n) * Math.PI * 2) * rad]), b, t });
        const rect = (u, v, a, hx, hy, b, t) => { const [f1, f2] = [e1(a), e2(a)]; C.solid.push({ c: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [u + f1[0] * hx * sx + f2[0] * hy * sy, v + f1[1] * hx * sx + f2[1] * hy * sy]), b, t }); };
        const stoneM = farLayer(new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.85 }), "cityStone", kU);
        const metalM = farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.35, metalness: 0.8 }), "cityMetal", kU);
        const whiteM = farLayer(new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5, metalness: 0.1 }), "cityWhite", kU);
        const greenM = farLayer(new THREE.MeshStandardMaterial({ color: 0x3d6b2c, roughness: 0.9 }), "cityGreen", kU);
        const glowM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), "cityGlow", kU);
        C.glowM = glowM;
        // The Seven Spires, round the plaza.
        {
          const r = rng(906);
          const tipM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), "cityTip", kU);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2;
            const d = i === 0 ? 0 : 70;
            const h = i === 0 ? 700 : 380 + r() * 160;
            const sp = add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, i === 0 ? 16 : 9, h, 6).translate(0, h / 2, 0), metalM), 0);
            sp.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
            const tip = add(new THREE.Mesh(new THREE.SphereGeometry(5, 8, 6), tipM), 0);
            tip.position.set(sp.position.x, h, sp.position.z);
            // (spires stand in local x, z; convert to (u, v) for the wall)
            const sx = Math.cos(a) * d, sz = Math.sin(a) * d;
            ring(sx * D.x + sz * D.y, sx * P.x + sz * P.y, i === 0 ? 16 : 9, -2, h, 6);
          }
          landmarks.push({ name: "Seven Spires", u: 0, v: 0 });
        }
        // The Sky Well: see WELL above. Everything here is in the root's own
        // coordinates (geometry translated into place), so the shaders can
        // use the position directly.
        const [wx, wz] = toXZ(...WELL.c);
        C.well = { x: wx, z: wz, r: WELL.r, ro: WELL.ro, c: WELL.c };
        C.lines = C.lines ?? []; // open walls: [u0, v0, u1, v1, yLo, yHi] (heights from the city floor)
        // The hull's underside, as a height at a given distance from the
        // city's centre (things in the shaft stop there).
        const coneY = (rho) => -6 * S - ((C.R - rho) / (C.R * 0.68)) * 130 * S;
        const coneGLSL = `float coneY(float rho) { return ${(-6 * S).toFixed(2)} - ((${C.R.toFixed(1)} - rho) / ${(C.R * 0.68).toFixed(1)}) * ${(130 * S).toFixed(2)}; }`;
        // Cut a material off below the hull (for the shaft and what's in it).
        const hullClip = (m, key) => {
          const p = m.onBeforeCompile;
          m.onBeforeCompile = (sh, rr) => {
            p(sh, rr);
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHC;").replace("#include <begin_vertex>", `#include <begin_vertex>
              #ifdef USE_INSTANCING
                vHC = (instanceMatrix * vec4(transformed, 1.0)).xyz;
              #else
                vHC = transformed;
              #endif`);
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHC;\n${coneGLSL}`).replace("#include <clipping_planes_fragment>", "if (vHC.y < coneY(length(vHC.xz))) discard;\n#include <clipping_planes_fragment>");
          };
          m.customProgramCacheKey = () => key;
          return m;
        };
        // Homes on a curved wall, seen from inside the circle: little houses
        // side by side and stacked, each its own colour, with windows (most
        // lit at night: people live here), doors on the bottom floor of the
        // terraces, balcony slabs.
        const homeWall = (key, { floor = 3.4, bay = 2.8, y0 = 0, doors = false, clip = false } = {}) => {
          const m = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.05, side: THREE.BackSide }), key, kU);
          const p = m.onBeforeCompile;
          m.onBeforeCompile = (sh, rr) => {
            p(sh, rr);
            Object.assign(sh.uniforms, cityU);
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHW = transformed;");
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
              varying vec3 vHW;
              uniform float uNight;
              ${coneGLSL}
              float hH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
              .replace("#include <clipping_planes_fragment>", `${clip ? "if (vHW.y < coneY(length(vHW.xz))) discard;" : ""}\n#include <clipping_planes_fragment>`)
              .replace("#include <color_fragment>", `#include <color_fragment>
              vec2 hd = vHW.xz - vec2(${wx.toFixed(2)}, ${wz.toFixed(2)});
              float along = atan(hd.y, hd.x) * length(hd);
              float fl = (vHW.y - (${y0.toFixed(2)})) / ${floor.toFixed(2)}, bay = along / ${bay.toFixed(2)};
              float fy = fract(fl), fx = fract(bay);
              // a house is 2-4 bays wide and 2-3 floors tall, by hash
              float hw = 2.0 + floor(hH(vec3(floor(bay / 3.0), floor(fl / 3.0), 1.0)) * 3.0);
              float hid = floor(bay / hw);
              float tone = hH(vec3(hid, floor(fl / 3.0), 2.0));
              vec3 wallC = mix(mix(vec3(0.86, 0.80, 0.70), vec3(0.72, 0.52, 0.40), step(0.55, tone)), vec3(0.62, 0.68, 0.72), step(0.82, tone));
              float seam = 1.0 - step(0.04, fract(bay / hw)) ;
              float win = step(0.22, fx) * step(fx, 0.78) * step(0.28, fy) * step(fy, 0.82);
              ${doors ? "float door = step(fl, 1.0) * step(0.35, fx) * step(fx, 0.65) * step(fy, 0.78) * step(0.5, hH(vec3(floor(bay), 3.0, 3.0))); win = max(win * (1.0 - step(fl, 1.0)), 0.0);" : "float door = 0.0;"}
              float slab = 1.0 - step(0.07, fy);
              float aa = clamp(max(fwidth(fl), fwidth(bay)) * 1.2 - 0.2, 0.0, 1.0);
              win = mix(win, 0.4, aa); slab = mix(slab, 0.07, aa); door *= 1.0 - aa;
              diffuseColor.rgb = wallC;
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.07, 0.08), win);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.18, 0.12, 0.08), door);
              diffuseColor.rgb = mix(diffuseColor.rgb, wallC * 0.5, max(slab, seam * (1.0 - aa)));
              float lit = step(hH(vec3(floor(bay), floor(fl), 5.0)), 0.3 + 0.5 * uNight);
              vec3 glow = mix(vec3(1.0, 0.74, 0.45), vec3(1.0, 0.86, 0.62), hH(vec3(floor(bay), floor(fl), 6.0)));
              vec3 hEm = glow * (win * lit * (0.05 + uNight * 0.6) + door * uNight * 0.25);`)
              .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.15, win);")
              .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += hEm;");
          };
          m.customProgramCacheKey = () => key;
          return m;
        };
        const wellPt = (rad, a) => toXZ(WELL.c[0] + Math.cos(a) * rad, WELL.c[1] + Math.sin(a) * rad);
        const wellLine = (r0, a0, r1, a1, lo, hi) => C.lines.push([WELL.c[0] + Math.cos(a0) * r0, WELL.c[1] + Math.sin(a0) * r0, WELL.c[0] + Math.cos(a1) * r1, WELL.c[1] + Math.sin(a1) * r1, lo, hi]);
        {
          // the glass floor, its frame (a thin lit edge) and struts
          const ringAt = (r0, r1, y, m, n = 160) => add(new THREE.Mesh(new THREE.RingGeometry(r0, r1, n, 1).rotateX(-Math.PI / 2).translate(wx, y, wz), m), 0);
          add(new THREE.Mesh(new THREE.CircleGeometry(WELL.r + 1, 128).rotateX(-Math.PI / 2).translate(wx, 0.03, wz), seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xbfe0f0, opacity: 0.1 }), "cityWellGlass", kU))), 1);
          ringAt(WELL.r - 0.5, WELL.ro + 0.5, 0.06, metalM, 192);
          ringAt(WELL.ro - 0.9, WELL.ro - 0.5, 0.09, C.glowM, 192);
          for (let k = 0; k < 8; k++) {
            const st2 = add(new THREE.Mesh(new THREE.BoxGeometry(WELL.r * 2, 0.4, 0.8).translate(0, 0.08, 0), metalM), 0);
            st2.position.set(wx, 0, wz);
            st2.rotation.y = (k * Math.PI) / 8;
          }
          for (const rr of [55, 110]) ringAt(rr - 0.4, rr + 0.4, 0.08, metalM, 128);
        }
        // The shaft: homes all the way down its wall (clipped where it
        // leaves the hull), walkway ledges every four floors with lit edges,
        // homes built out from the wall, lift tubes with cabins going up and
        // down, greenery hanging down, and the canal's falls bursting out of
        // the wall.
        {
          const top = 0, bot = -440;
          add(new THREE.Mesh(new THREE.CylinderGeometry(WELL.r, WELL.r, top - bot, 160, 1, true).translate(wx, (top + bot) / 2, wz), homeWall("cityShaftHomes", { floor: 3.6, bay: 3, y0: top, clip: true })), 0);
          const ledgeG = [], edgeG = [];
          for (let y = top - 14.4; y > bot; y -= 14.4) {
            ledgeG.push(new THREE.RingGeometry(WELL.r - 3.5, WELL.r, 128, 1).rotateX(-Math.PI / 2).translate(wx, y, wz));
            edgeG.push(new THREE.CylinderGeometry(WELL.r - 3.5, WELL.r - 3.5, 0.35, 128, 1, true).translate(wx, y + 0.9, wz));
          }
          add(new THREE.Mesh(mergeGeometries(ledgeG), hullClip(farLayer(new THREE.MeshStandardMaterial({ color: 0x5c5850, roughness: 0.8, side: THREE.DoubleSide }), "cityLedge", kU), "cityLedge2")), 0);
          add(new THREE.Mesh(mergeGeometries(edgeG), hullClip(farLayer(new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.DoubleSide }), "cityLedgeLit", kU), "cityLedgeLit2")), 0);
          // homes built out from the wall
          const r = rng(921);
          const pods = [];
          for (let k = 0; k < 420; k++) {
            const a = r() * Math.PI * 2;
            const [px, pz] = [WELL.c[0] + Math.cos(a) * WELL.r, WELL.c[1] + Math.sin(a) * WELL.r];
            const floorY = coneY(Math.hypot(...toXZ(px, pz))) + 6;
            const y = top - 6 - r() * (top - 6 - floorY);
            if (y < floorY) continue;
            pods.push({ a, y, w: 5 + r() * 7, h: 3.6 * (1 + Math.floor(r() * 2)), d: 2.5 + r() * 4 });
          }
          if (pods.length) {
            const pg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
            pg.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(pods.length).fill(1), 1));
            const pm = new THREE.InstancedMesh(pg, C.bldMat, pods.length);
            const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
            const col = new THREE.Color();
            const tones = [0xd9cdb8, 0xb98a68, 0xa6b2b8, 0xe6dfd0, 0x9c6b52];
            pods.forEach((o, k) => {
              const [x, z] = wellPt(WELL.r - o.d / 2, o.a);
              q.setFromAxisAngle(Y1, Math.atan2(x - wx, z - wz)); // local z points out of the wall
              m4.compose(ps.set(x, o.y, z), q, sc.set(o.w, o.h, o.d));
              pm.setMatrixAt(k, m4);
              pm.setColorAt(k, col.setHex(tones[k % tones.length]));
            });
            add(pm, 0);
          }
          // lift tubes, each with a cabin
          const tubeM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xcfe8ff, opacity: 0.25, side: THREE.DoubleSide }), "cityLiftTube", kU));
          const cabM = farLayer(new THREE.MeshBasicMaterial({ color: 0xfff0d0 }), "cityLiftCab", kU);
          C.lifts = [];
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + 0.3;
            const [x, z] = wellPt(WELL.r - 4, a);
            const low = coneY(Math.hypot(x, z)) + 4;
            add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, top + 12 - low, 16, 1, true).translate(x, (top + 12 + low) / 2, z), tubeM), 1);
            const cab = add(new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 3), cabM), 0);
            cab.position.set(x, top, z);
            C.lifts.push({ cab, top: top + 1, low: low + 2, ph: k * 1.7, sp: 0.012 + (k % 3) * 0.004 });
          }
          // greenery hanging down the wall
          const vines = [];
          for (let k = 0; k < 260; k++) {
            const a = r() * Math.PI * 2;
            const [x, z] = wellPt(WELL.r - 0.6, a);
            const y = top - r() * 200;
            if (y - 10 < coneY(Math.hypot(x, z))) continue;
            vines.push({ x, z, a, y, l: 6 + r() * 26 });
          }
          const vm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0), farLayer(new THREE.MeshLambertMaterial({ color: 0x3b6a2c }), "cityVine", kU), vines.length);
          const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y1 = new THREE.Vector3(0, 1, 0);
          vines.forEach((o, k) => {
            q.setFromAxisAngle(Y1, Math.atan2(o.x - wx, o.z - wz));
            vm.setMatrixAt(k, m4.compose(new THREE.Vector3(o.x, o.y, o.z), q, new THREE.Vector3(2 + r() * 3, o.l, 0.8)));
          });
          add(vm, 0);
          // The falls: the canal comes in under the streets and bursts out
          // of the wall below the glass, falls the length of the shaft and
          // out under the city as a long plume of mist.
          const fallTex = canvasTex(64, 256, (g, w, h) => {
            g.clearRect(0, 0, w, h);
            const rr = rng(911);
            for (let i = 0; i < 110; i++) {
              const x = rr() * w, y = rr() * h, l = 20 + rr() * 90;
              g.fillStyle = `rgba(235,245,255,${0.25 + rr() * 0.5})`;
              g.fillRect(x, y, 1 + rr() * 2, l);
              g.fillRect(x, y - h, 1 + rr() * 2, l);
            }
          });
          fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping;
          fallTex.repeat.set(5, 3);
          C.fallTex = fallTex;
          const [lu, lv] = CANAL[CANAL.length - 1];
          const fa = Math.atan2(lv - WELL.c[1], lu - WELL.c[0]); // the canal's side
          const [fxw, fzw] = wellPt(WELL.r, fa);
          const th = Math.atan2(fxw - wx, fzw - wz);
          const fallMat = (key) => seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xdcefff, map: fallTex, transparent: true, side: THREE.DoubleSide }), key, kU));
          const fTop = top - 18;
          const sheet = add(new THREE.Mesh(new THREE.CylinderGeometry(WELL.r - 9, WELL.r - 9, fTop - bot, 16, 1, true, th - 0.11, 0.22).translate(wx, (fTop + bot) / 2, wz), hullClip(fallMat("cityFall"), "cityFall2")), 1);
          void sheet;
          // the outfall: a dark arch in the wall with a lit lintel
          const [ax, az] = wellPt(WELL.r - 1.5, fa);
          const arch = add(new THREE.Mesh(new THREE.BoxGeometry(26, 14, 3), farLayer(new THREE.MeshStandardMaterial({ color: 0x14171b, roughness: 0.6 }), "cityArch", kU)), 0);
          arch.position.set(ax, fTop - 4, az);
          arch.rotation.y = th;
          const lint = add(new THREE.Mesh(new THREE.BoxGeometry(28, 0.8, 3.4), C.glowM), 0);
          lint.position.set(ax, fTop + 3.4, az);
          lint.rotation.y = th;
          const ox = wx + Math.sin(th) * (WELL.r - 9), oz = wz + Math.cos(th) * (WELL.r - 9);
          const plume = add(new THREE.Mesh(new THREE.CylinderGeometry(16, 170, 1800, 24, 1, true), fallMat("cityPlume")), 1);
          plume.position.set(ox, coneY(Math.hypot(ox, oz)) - 900, oz);
          landmarks.push({ name: "Sky Well", u: WELL.c[0], v: WELL.c[1] });
        }
        // The Engine Core: what keeps the city up, a great glowing ball in a
        // pit at the bottom of the Engine Works' bowl, pylons round it.
        {
          const coreM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffb070 }), "cityCore", kU);
          C.coreM = coreM;
          const y0 = H(...BOWL.c);
          put(new THREE.SphereGeometry(42, 32, 16), coreM, BOWL.c[0], BOWL.c[1], y0 + 10);
          put(new THREE.RingGeometry(46, 72, 48).rotateX(-Math.PI / 2), metalM, BOWL.c[0], BOWL.c[1], y0 + 0.3);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const pu = BOWL.c[0] + Math.cos(a) * 95, pv = BOWL.c[1] + Math.sin(a) * 95;
            put(new THREE.BoxGeometry(6, 46, 6).translate(0, 23, 0), metalM, pu, pv, H(pu, pv) - 1, a);
            put(new THREE.BoxGeometry(6.4, 1.5, 6.4), coreM, pu, pv, H(pu, pv) + 45, a);
            rect(pu, pv, a, 3, 3, H(pu, pv) - 2, H(pu, pv) + 46);
          }
          ring(BOWL.c[0], BOWL.c[1], 74, y0 - 2, y0 + 60, 24);
          landmarks.push({ name: "Engine Core", u: BOWL.c[0], v: BOWL.c[1] });
        }
        // The clock tower on top of the Garden Terraces' hill.
        {
          const y0 = H(...HILL.c);
          put(new THREE.BoxGeometry(14, 95, 14).translate(0, 47.5, 0), stoneM, HILL.c[0], HILL.c[1], y0 - 1, 0.3);
          put(new THREE.ConeGeometry(11, 22, 4).rotateY(Math.PI / 4).translate(0, 105, 0), metalM, HILL.c[0], HILL.c[1], y0 - 1, 0.3);
          for (let k = 0; k < 4; k++) {
            const [f1, f2] = [e1(0.3 + (k * Math.PI) / 2), e2(0.3 + (k * Math.PI) / 2)];
            const face = put(new THREE.CircleGeometry(5, 32), glowM, HILL.c[0] + f1[0] * 7.05, HILL.c[1] + f1[1] * 7.05, y0 + 80, 0);
            const [nx, nz] = toXZ(f1[0], f1[1]);
            face.rotation.set(0, Math.atan2(nx, nz), 0);
            void f2;
          }
          rect(HILL.c[0], HILL.c[1], 0.3, 7, 7, y0 - 2, y0 + 95);
          landmarks.push({ name: "Clock Tower", u: HILL.c[0], v: HILL.c[1] });
        }
        // The hanging-garden tower on the hill's slope: green ledges all the
        // way up, turned a little at each one.
        {
          const [gu, gv] = GTOWER.c, y0 = H(gu, gv) - 2;
          put(new THREE.BoxGeometry(20, 150, 20).translate(0, 75, 0), whiteM, gu, gv, y0);
          for (let k = 1; k < 15; k++) put(new THREE.BoxGeometry(27, 2.2, 27).translate(0, k * 10, 0), greenM, gu, gv, y0, k * 0.25);
          rect(gu, gv, 0, 14, 14, y0, y0 + 150);
          landmarks.push({ name: "Garden Tower", u: gu, v: gv });
        }
        // The photo museum, a long low white building in its park.
        {
          const [mu, mv] = MUSEUM.c, a = Math.atan2(-mv, -mu) + Math.PI / 2, y0 = H(mu, mv) - 1;
          put(new THREE.BoxGeometry(100, 15, 44).translate(0, 7.5, 0), whiteM, mu, mv, y0, a);
          put(new THREE.BoxGeometry(100.4, 3, 44.4).translate(0, 5.5, 0), farLayer(new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.1, metalness: 0.6 }), "cityGlassBand", kU), mu, mv, y0, a);
          put(new THREE.BoxGeometry(30, 0.8, 16).translate(0, 6, 30), whiteM, mu, mv, y0, a);
          rect(mu, mv, a, 50, 22, y0 - 1, y0 + 15);
          landmarks.push({ name: "Photo Museum", u: mu, v: mv });
        }
        // The harbour: three ships on pads, with gantries.
        {
          const r = rng(913);
          PADS.forEach(([pu, pv], k) => {
            const a = Math.atan2(pv, pu) + Math.PI / 2 + (r() - 0.5) * 0.4, y0 = H(pu, pv);
            put(new THREE.CapsuleGeometry(11, 46, 6, 16).rotateZ(Math.PI / 2).translate(0, 16, 0), k === 1 ? metalM : whiteM, pu, pv, y0, a);
            for (const s of [-1, 1]) for (const t2 of [-1, 1]) put(new THREE.BoxGeometry(1.2, 8, 1.2).translate(s * 18, 4, t2 * 6), metalM, pu, pv, y0, a);
            const [f1, f2] = [e1(a), e2(a)];
            put(new THREE.BoxGeometry(8, 48, 8).translate(0, 24, 0), metalM, pu + f2[0] * 26, pv + f2[1] * 26, y0, a);
            rect(pu, pv, a, 36, 13, y0 - 2, y0 + 30);
            rect(pu + f2[0] * 26, pv + f2[1] * 26, a, 4, 4, y0 - 2, y0 + 48);
            void f1;
          });
          landmarks.push({ name: "Harbour", u: PADS[1][0], v: PADS[1][1] });
        }
        // The market street: one Old Quarter street under a long roof on
        // posts, strung with lamps.
        {
          // along the street beside the block nearest the quarter's middle
          const dd = DIST[1];
          const [mu, mv] = pol(61, 1040);
          const blk = blocks.filter((b) => b.dd === dd).sort((p, q2) => Math.hypot(p.u - mu, p.v - mv) - Math.hypot(q2.u - mu, q2.v - mv))[0];
          const ba = blk.a, [f1, f2] = [e1(ba), e2(ba)];
          const su = blk.u + f1[0] * (blk.hx + 3 + dd.st / 2), sv = blk.v + f1[1] * (blk.hx + 3 + dd.st / 2);
          const roofM = farLayer(new THREE.MeshStandardMaterial({ color: 0xb8743c, roughness: 0.7 }), "cityMarketRoof", kU);
          const L = 230, y0 = H(su, sv);
          put(new THREE.BoxGeometry(dd.st + 4, 0.5, L).translate(0, 7.5, 0), roofM, su, sv, y0, ba);
          for (let k = -L / 2; k <= L / 2; k += 11.5) for (const s of [-1, 1]) {
            const pu = su + f2[0] * k + f1[0] * s * (dd.st / 2 + 1.5), pv = sv + f2[1] * k + f1[1] * s * (dd.st / 2 + 1.5);
            put(new THREE.BoxGeometry(0.35, 7.5, 0.35).translate(0, 3.75, 0), metalM, pu, pv, y0);
            put(new THREE.SphereGeometry(0.3, 6, 4), glowM, su + f2[0] * k, sv + f2[1] * k, y0 + 6.8);
          }
          landmarks.push({ name: "Market Street", u: su, v: sv });
        }
        // ---------- The rim road (raised, then a tunnel) ----------
        // (Steven, 2026-12-03: "add 1 and 2 along the rim": a tunnel and a
        // raised road.) A 16 m road just inside the promenade: up on a
        // viaduct 12 m high most of the way round, down to street level at
        // three junctions (Old Quarter, Garden Terraces, Harbour) and into a
        // covered tunnel 12 m down along the Engine Works side, its lid part
        // of the promenade.
        const stripGeo = (rows) => {
          // rows: [[x, y, z, u, v] x k] per step; quads between steps
          const pos = [], uv = [], idx = [];
          const k = rows[0].length;
          rows.forEach((row, i) => {
            for (const [x, y, z, a, b] of row) { pos.push(x, y, z); uv.push(a, b); }
            if (i) for (let j = 0; j + 1 < k; j++) {
              const p0 = (i - 1) * k + j, p1 = i * k + j;
              idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1);
            }
          });
          const g = new THREE.BufferGeometry();
          g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
          g.setIndex(idx);
          g.computeVertexNormals();
          return g;
        };
        C.extraLamps = [];
        {
          const N = 1440, RM = (RIM.r0 + RIM.r1) / 2;
          const th = (i) => (i / N) * Math.PI * 2;
          let i0 = null, i1 = null;
          for (let i = 0; i <= N; i++) if (hR(th(i)) < -0.3) { if (i0 === null) i0 = i; i1 = i; }
          C.trench = [((i0 - 1) / N) * 360, ((i1 + 1) / N) * 360];
          const LID = -5.5;
          const P3 = (rad, a, y) => { const [x, z] = toXZ(Math.cos(a) * rad, Math.sin(a) * rad); return [x, y, z]; };
          const par = (h) => sm((Math.abs(h) - 0.5) / 2.5); // parapets grow as it leaves street level
          const topOf = (h) => (h >= 0 ? h + par(h) * 1.05 : h < LID ? 0 : par(h) * 1.05);
          const botOf = (h) => (h > 0 ? Math.max(0, h - 1.4) : h);
          const roadTex = canvasTex(128, 256, (g, w, h) => {
            g.fillStyle = "#2b2d31";
            g.fillRect(0, 0, w, h);
            const r = rng(931);
            for (let i = 0; i < 2500; i++) { const v = 34 + r() * 26; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(r() * w, r() * h, 1, 1); }
            g.fillStyle = "#d8d2bf";
            g.fillRect(5, 0, 3, h);
            g.fillRect(w - 8, 0, 3, h);
            g.fillStyle = "#d9b24a";
            g.fillRect(w / 2 - 4, 0, 2, h);
            g.fillRect(w / 2 + 2, 0, 2, h);
            g.fillStyle = "#cfcabb";
            for (let y = 0; y < h; y += 64) { g.fillRect(w / 4 - 1, y, 2, 32); g.fillRect((3 * w) / 4 - 1, y, 2, 32); }
          });
          C.roadTex = roadTex;
          const roadM = farLayer(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 }), "cityRoad", kU);
          const concM = farLayer(new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.9, side: THREE.DoubleSide }), "cityConc", kU);
          const darkM = farLayer(new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.9, side: THREE.DoubleSide }), "cityConcDark", kU);
          const road = [], under = [], sideIn = [], sideOut = [];
          for (let i = 0; i <= N; i++) {
            const a = th(i), h = hR(a), s2 = (a * RM) / 32;
            road.push([[...P3(RIM.r0, a, h + 0.03), 0, s2], [...P3(RIM.r1, a, h + 0.03), 1, s2]]);
            const ub = h > 0 ? Math.max(0.02, h - 1.4) : h - 0.3;
            under.push([[...P3(RIM.r0, a, ub), 0, s2], [...P3(RIM.r1, a, ub), 1, s2]]);
            const t = topOf(h), b = botOf(h);
            sideIn.push([[...P3(RIM.r0, a, b), 0, s2], [...P3(RIM.r0, a, t), 1, s2]]);
            sideOut.push([[...P3(RIM.r1, a, b), 0, s2], [...P3(RIM.r1, a, t), 1, s2]]);
          }
          add(new THREE.Mesh(stripGeo(road), roadM), 0);
          add(new THREE.Mesh(stripGeo(under), darkM), 0);
          add(new THREE.Mesh(stripGeo(sideIn), concM), 0);
          add(new THREE.Mesh(stripGeo(sideOut), concM), 0);
          // the tunnel's lid (part of the promenade) and its ceiling, with a
          // face over each portal
          const lid = [], ceil = [];
          for (let i = 0; i <= N; i++) {
            const a = th(i);
            if (hR(a) >= LID) continue;
            lid.push([[...P3(RIM.r0 - 0.6, a, 0.05), 0, 0], [...P3(RIM.r1 + 0.6, a, 0.05), 1, 0]]);
            ceil.push([[...P3(RIM.r0, a, -1.2), 0, 0], [...P3(RIM.r1, a, -1.2), 1, 0]]);
          }
          if (lid.length > 1) {
            add(new THREE.Mesh(stripGeo(lid), farLayer(new THREE.MeshStandardMaterial({ color: 0xa29e95, roughness: 0.9 }), "cityLid", kU)), 0);
            add(new THREE.Mesh(stripGeo(ceil), darkM), 0);
            for (const row of [lid[0], lid[lid.length - 1]]) {
              const [[x0, , z0], [x1, , z1]] = row;
              add(new THREE.Mesh(stripGeo([[[x0, -1.2, z0, 0, 0], [x1, -1.2, z1, 1, 0]], [[x0, 0.05, z0, 0, 1], [x1, 0.05, z1, 1, 1]]]), concM), 0);
            }
          }
          // piers under the viaduct, lights in the tunnel, studs on the parapets
          const piers = [], tl = [], studs = [];
          for (let a = 0; a < Math.PI * 2; a += 34 / RM) {
            const h = hR(a);
            const [u, v] = [Math.cos(a) * RM, Math.sin(a) * RM];
            if (h > 3) {
              piers.push({ u, v, a, h: h - 1.4 });
              rect(u, v, a, 1.5, 2.6, -1, h - 1.4);
            }
          }
          for (let a = 0; a < Math.PI * 2; a += 12 / RM) {
            const h = hR(a);
            if (h < LID) for (const rr of [RIM.r0 + 0.3, RIM.r1 - 0.3]) tl.push([...P3(rr, a, h + 4.4)]);
            if (h > 2 && Math.round((a * RM) / 12) % 2 === 0) for (const rr of [RIM.r0, RIM.r1]) studs.push([...P3(rr, a, h + par(h) * 1.05 + 0.1)]);
          }
          if (piers.length) {
            const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), concM, piers.length);
            const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y1 = new THREE.Vector3(0, 1, 0);
            piers.forEach((o, k) => {
              const [x, z] = toXZ(o.u, o.v);
              q.setFromAxisAngle(Y1, rotFor(o.a));
              pm.setMatrixAt(k, m4.compose(new THREE.Vector3(x, -1, z), q, new THREE.Vector3(3, o.h + 1, 5.2)));
            });
            add(pm, 0);
          }
          const dots = (list, size, m) => {
            if (!list.length) return;
            const im = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size * 0.5, size), m, list.length);
            const m4 = new THREE.Matrix4();
            list.forEach(([x, y, z], k) => im.setMatrixAt(k, m4.makeTranslation(x, y, z)));
            add(im, 0);
          };
          const tunM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffd7a0 }), "cityTunLight", kU);
          C.tunM = tunM;
          dots(tl, 1.1, tunM);
          dots(studs, 0.35, C.glowM);
          // Walls: parapets for the deck, the trench's sides at the portals,
          // the tunnel's walls under the lid.
          const n2 = 720;
          for (let i = 0; i < n2; i++) {
            const a0 = (i / n2) * Math.PI * 2, a1 = ((i + 1) / n2) * Math.PI * 2, h = hR((a0 + a1) / 2), p = par(h);
            let lo, hi;
            if (h >= 0) { if (p < 0.3) continue; lo = h - 0.5; hi = h + 1.2; }
            else if (h < LID) { lo = h - 0.5; hi = h + 5; }
            else { if (p < 0.3) continue; lo = h - 0.5; hi = 1.2; }
            for (const rr of [RIM.r0, RIM.r1]) C.lines.push([Math.cos(a0) * rr, Math.sin(a0) * rr, Math.cos(a1) * rr, Math.sin(a1) * rr, lo, hi]);
          }
          landmarks.push({ name: "Rim Tunnel", u: Math.cos(220 * DEG) * RM, v: Math.sin(220 * DEG) * RM });
          landmarks.push({ name: "Rim Viaduct", u: Math.cos(110 * DEG) * RM, v: Math.sin(110 * DEG) * RM });
        }
        // ---------- The canal (a real channel) and its bridges ----------
        // Water 2.2 m down between stone quay walls, a railing along each
        // quay, and bridges where streets cross (plus a wide one carrying
        // the ring boulevard).
        C.bridges = [];
        {
          const WY = -2.2, W = CANAL_W;
          // offsets with mitred joins
          const offs = (side) => CANAL.map((p, i) => {
            const prev = CANAL[Math.max(0, i - 1)], next = CANAL[Math.min(CANAL.length - 1, i + 1)];
            const d1 = i ? [p[0] - prev[0], p[1] - prev[1]] : [next[0] - p[0], next[1] - p[1]];
            const d2 = i < CANAL.length - 1 ? [next[0] - p[0], next[1] - p[1]] : d1;
            const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
            const n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2];
            let n = [n1[0] + n2[0], n1[1] + n2[1]];
            const ln = Math.hypot(...n);
            n = [n[0] / ln, n[1] / ln];
            const k = W / Math.max(0.5, n[0] * n1[0] + n[1] * n1[1]);
            return [p[0] + n[0] * k * side, p[1] + n[1] * k * side];
          });
          const L = offs(1), Rt = offs(-1);
          const len = [0];
          for (let i = 1; i < CANAL.length; i++) len.push(len[i - 1] + Math.hypot(CANAL[i][0] - CANAL[i - 1][0], CANAL[i][1] - CANAL[i - 1][1]));
          const water = CANAL.map((_, i) => [[...toXZ(...L[i]).flatMap((c, j) => (j ? [WY, c] : [c])), 0, len[i] / 20], [...toXZ(...Rt[i]).flatMap((c, j) => (j ? [WY, c] : [c])), 1, len[i] / 20]]);
          const waterM = farLayer(new THREE.MeshStandardMaterial({ color: 0x1f4f62, roughness: 0.07, metalness: 0.35, envMapIntensity: 1.2 }), "cityWater", kU);
          C.waterM = waterM;
          add(new THREE.Mesh(stripGeo(water), waterM), 0);
          const quayM = farLayer(new THREE.MeshStandardMaterial({ color: 0x7a746a, roughness: 0.9, side: THREE.DoubleSide }), "cityQuay", kU);
          for (const side of [L, Rt]) {
            add(new THREE.Mesh(stripGeo(side.map((p, i) => { const [x, z] = toXZ(...p); return [[x, WY - 0.6, z, len[i] / 4, 0], [x, 0.04, z, len[i] / 4, 1]]; })), quayM), 0);
          }
          // end walls (the plaza end, and the culvert at the Sky Well)
          for (const i of [0, CANAL.length - 1]) {
            const [x0, z0] = toXZ(...L[i]), [x1, z1] = toXZ(...Rt[i]);
            add(new THREE.Mesh(stripGeo([[[x0, WY - 0.6, z0, 0, 0], [x0, 0.04, z0, 0, 1]], [[x1, WY - 0.6, z1, 1, 0], [x1, 0.04, z1, 1, 1]]]), i ? darkM2() : quayM), 0);
            C.lines.push([...L[i], ...Rt[i], -3, 1.2]);
          }
          function darkM2() { return farLayer(new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6, side: THREE.DoubleSide }), "cityCulvert", kU); }
          // where along the canal (arc length) a bridge goes
          const at = (s2) => {
            for (let i = 1; i < CANAL.length; i++) if (s2 <= len[i] || i === CANAL.length - 1) {
              const t = (s2 - len[i - 1]) / (len[i] - len[i - 1]);
              const [ax, ay] = CANAL[i - 1], [bx, by] = CANAL[i];
              const l = Math.hypot(bx - ax, by - ay);
              return { u: ax + (bx - ax) * t, v: ay + (by - ay) * t, tu: (bx - ax) / l, tv: (by - ay) / l };
            }
          };
          const spots = [];
          // the boulevard's crossing
          let best = null;
          for (let s2 = 0; s2 < len[len.length - 1]; s2 += 2) {
            const p = at(s2), d = Math.abs(Math.hypot(p.u, p.v) - rD(Math.atan2(p.v, p.u)));
            if (!best || d < best.d) best = { s: s2, d };
          }
          spots.push({ s: best.s, w: 30 });
          for (let s2 = 60; s2 < len[len.length - 1] - 30; s2 += 115) if (Math.abs(s2 - best.s) > 45) spots.push({ s: s2, w: 9 });
          const deckM = farLayer(new THREE.MeshStandardMaterial({ color: 0x8c8578, roughness: 0.85 }), "cityBridge", kU);
          for (const sp of spots) {
            const p = at(sp.s), a = Math.atan2(p.tv, p.tu) + Math.PI / 2; // local x across the water
            const span = W * 2 + 6;
            put(new THREE.BoxGeometry(span, 1.0, sp.w).translate(0, -0.65, 0), deckM, p.u, p.v, 0, a);
            put(new THREE.BoxGeometry(span - 6, 1.4, sp.w * 0.9).translate(0, -1.8, 0), deckM, p.u, p.v, 0, a); // the arch's belly
            for (const s3 of [-1, 1]) put(new THREE.BoxGeometry(span, 1.0, 0.3).translate(0, 0.85, s3 * (sp.w / 2 - 0.15)), metalM, p.u, p.v, 0, a);
            const [f1, f2] = [e1(a), e2(a)];
            for (const s3 of [-1, 1]) {
              // railings as walls, across the water only
              const cu = p.u + f2[0] * s3 * (sp.w / 2), cv = p.v + f2[1] * s3 * (sp.w / 2);
              C.lines.push([cu - f1[0] * (W + 1), cv - f1[1] * (W + 1), cu + f1[0] * (W + 1), cv + f1[1] * (W + 1), -3, 1.4]);
              for (const s4 of [-1, 1]) C.extraLamps.push([p.u + f1[0] * s4 * (W + 2) + f2[0] * s3 * (sp.w / 2 + 0.6), p.v + f1[1] * s4 * (W + 2) + f2[1] * s3 * (sp.w / 2 + 0.6)]);
            }
            C.bridges.push({ u: p.u, v: p.v, a, hx: span / 2, hy: sp.w / 2, s: sp.s });
          }
          // quay railings (and walls), broken at the bridges
          const railM = metalM, railG = [];
          for (const [side, sgn] of [[L, 1], [Rt, -1]]) {
            for (let s2 = 0; s2 < len[len.length - 1]; s2 += 4) {
              const mid = s2 + 2;
              if (C.bridges.some((b) => Math.abs(mid - b.s) < b.hy + 1)) continue;
              const pa = at(s2), pb = at(Math.min(len[len.length - 1], s2 + 4));
              const oa = [pa.u - pa.tv * W * sgn, pa.v + pa.tu * W * sgn], ob = [pb.u - pb.tv * W * sgn, pb.v + pb.tu * W * sgn];
              C.lines.push([...oa, ...ob, -3, 1.1]);
              const [xa, za] = toXZ(...oa), [xb, zb] = toXZ(...ob);
              const o = new THREE.Object3D();
              o.position.set((xa + xb) / 2, 1.0, (za + zb) / 2);
              o.lookAt(xb, 1.0, zb);
              o.updateMatrix();
              railG.push(new THREE.BoxGeometry(0.08, 0.08, Math.hypot(xb - xa, zb - za)).applyMatrix4(o.matrix));
              if (Math.round(s2) % 8 === 0) railG.push(new THREE.BoxGeometry(0.06, 1.0, 0.06).translate(0, 0.5, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(xa, 0, za)));
            }
            void side;
          }
          if (railG.length) add(new THREE.Mesh(mergeGeometries(railG), railM), 0);
          C.canalAt = at;
          landmarks.push({ name: "Canal bridges", u: at(best.s).u, v: at(best.s).v });
        }
        // Lamp posts along every block's sidewalk, every ~30 m; and the
        // avenue's and the rim road's.
        {
          const lamps = [];
          for (const b of blocks) {
            const [f1, f2] = [e1(b.a), e2(b.a)];
            const ex = b.hx + 2.4, ey = b.hy + 2.4;
            for (const [ax, ay, bx2, by2] of [[-ex, -ey, ex, -ey], [ex, -ey, ex, ey], [ex, ey, -ex, ey], [-ex, ey, -ex, -ey]]) {
              const n = Math.max(1, Math.round(Math.hypot(bx2 - ax, by2 - ay) / 30));
              for (let k = 0; k < n; k++) {
                const x = ax + ((bx2 - ax) * k) / n, y = ay + ((by2 - ay) * k) / n;
                lamps.push([b.u + f1[0] * x + f2[0] * y, b.v + f1[1] * x + f2[1] * y]);
              }
            }
          }
          for (let u = PLAZA + 20; u < C.R - 90; u += 30) for (const s of [-1, 1]) lamps.push([u, s * (AV - 2)]);
          for (let a = 0; a < Math.PI * 2; a += 30 / (C.R - 60)) lamps.push(pol(a / DEG, C.R - 57));
          for (const q of C.extraLamps) lamps.push(q);
          // round the Sky Well's rim and on its shelves
          for (let a = 0.03; a < Math.PI * 2; a += 0.09) lamps.push([WELL.c[0] + Math.cos(a) * (WELL.ro + 4), WELL.c[1] + Math.sin(a) * (WELL.ro + 4)]);
          const poleG = mergeGeometries([
            new THREE.CylinderGeometry(0.09, 0.13, 7.5, 6).translate(0, 3.75, 0),
            new THREE.BoxGeometry(0.1, 0.1, 1.4).translate(0, 7.45, 0.6),
          ]);
          const headG = new THREE.BoxGeometry(0.35, 0.14, 0.6).translate(0, 7.36, 1.15);
          const poleM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5, metalness: 0.6 }), "cityPole", kU);
          const headM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), "cityLampHead", kU);
          const poles = new THREE.InstancedMesh(poleG, poleM, lamps.length);
          const heads = new THREE.InstancedMesh(headG, headM, lamps.length);
          const m4 = new THREE.Matrix4();
          lamps.forEach(([u, v], k) => {
            const [x, z] = toXZ(u, v);
            m4.makeRotationY(Math.atan2(-x, -z)).setPosition(x, H(u, v), z);
            poles.setMatrixAt(k, m4);
            heads.setMatrixAt(k, m4);
          });
          add(poles, 0);
          add(heads, 0);
          C.lampM = headM;
          C.lampPts = lamps;
        }
        // Trees: the avenue's median, round the plaza and the Sky Well, along
        // the canal's quays, the promenade, the parks, the hilltop.
        {
          const pts = [];
          const r = rng(905);
          for (let u = PLAZA + 15; u < C.R - 320; u += 14) pts.push([u, 0]);
          for (let a = 0; a < Math.PI * 2; a += 0.08) pts.push([Math.cos(a) * (PLAZA - 8), Math.sin(a) * (PLAZA - 8)]);
          for (let a = 0; a < Math.PI * 2; a += 0.045) pts.push([WELL.c[0] + Math.cos(a) * (WELL.ro + 14), WELL.c[1] + Math.sin(a) * (WELL.ro + 14)]);
          for (let a = 0; a < Math.PI * 2; a += 0.2) pts.push([HILL.c[0] + Math.cos(a) * 55, HILL.c[1] + Math.sin(a) * 55]);
          for (let i = 0; i + 1 < CANAL.length - 1; i++) {
            const [ax, ay] = CANAL[i], [bx, by] = CANAL[i + 1], L = Math.hypot(bx - ax, by - ay);
            const nx = -(by - ay) / L, ny = (bx - ax) / L;
            for (let t = 0; t < L; t += 16) for (const s of [-1, 1]) pts.push([ax + ((bx - ax) * t) / L + nx * s * 15, ay + ((by - ay) * t) / L + ny * s * 15]);
          }
          for (let a = 0; a < Math.PI * 2; a += 24 / (C.R - 35)) if (Math.abs(Math.sin(a)) > 0.03 || Math.cos(a) < 0) pts.push(pol(a / DEG, C.R - 35));
          for (const b of blocks) if (b.park) {
            const [f1, f2] = [e1(b.a), e2(b.a)];
            for (let k = 0; k < Math.round((b.hx * b.hy) / 120); k++) { const x = (r() - 0.5) * 2 * b.hx, y = (r() - 0.5) * 2 * b.hy; pts.push([b.u + f1[0] * x + f2[0] * y, b.v + f1[1] * x + f2[1] * y]); }
          }
          for (let k = 0; k < 9000 && pts.length < 60000; k++) {
            const [u, v] = pol(r() * 360, Math.sqrt(r()) * (C.R - 90));
            if (district(u, v) === "park" && Math.hypot(u - MUSEUM.c[0], v - MUSEUM.c[1]) > 70 && r() < 0.5) pts.push([u, v]);
          }
          const colored = (g, hex) => { g = g.toNonIndexed(); const c = new THREE.Color(hex); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
          const treeG = mergeGeometries([
            colored(new THREE.CylinderGeometry(0.18, 0.3, 4, 6).translate(0, 2, 0), 0x5a4330),
            colored(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 5.6, 0), 0x3f6a2e),
            colored(new THREE.IcosahedronGeometry(1.9, 0).translate(0.9, 6.9, 0.4), 0x4b7a35),
          ]);
          const tm = farLayer(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), "cityTree", kU);
          const trees = new THREE.InstancedMesh(treeG, tm, pts.length);
          const m4 = new THREE.Matrix4();
          const tc = new THREE.Color();
          pts.forEach(([u, v], k) => {
            const [x, z] = toXZ(u, v);
            const s2 = 0.8 + r() * 0.8;
            m4.makeRotationY(r() * 6.28).scale(new THREE.Vector3(s2, s2 * (0.85 + r() * 0.4), s2)).setPosition(x, H(u, v), z);
            trees.setMatrixAt(k, m4);
            const g2 = 0.75 + r() * 0.45;
            trees.setColorAt(k, tc.setRGB(g2 * (0.85 + r() * 0.3), g2, g2 * (0.75 + r() * 0.3)));
          });
          add(trees, 0);
        }
        // ---------- Rooftops, people, traffic ----------
        // Roofs get plant boxes and stair huts, water towers in the Old
        // Quarter, masts with blinking beacons on the tallest towers. People
        // walk the sidewalks, the promenade and round the Sky Well; cars
        // drive round the blocks, up and down the avenue, and round the rim
        // road (up on the viaduct and through the tunnel). All moved in the
        // vertex shader from uTime, so they cost nothing on the CPU.
        {
          const r = rng(951);
          const huts = [], tanks = [], masts = [];
          for (const o of boxes) {
            const l = o.top;
            if (!l || l.h < 8) continue;
            const [f1, f2] = [e1(o.a), e2(o.a)];
            const at = (x, y) => [o.u + f1[0] * x + f2[0] * y, o.v + f1[1] * x + f2[1] * y];
            const n = 1 + Math.floor(r() * (o.sx * o.sz > 900 ? 4 : 2));
            for (let k = 0; k < n; k++) {
              const w = 2 + r() * 4, d = 2 + r() * 4;
              huts.push({ p: at((r() - 0.5) * (o.sx - w - 2), (r() - 0.5) * (o.sz - d - 2)), a: o.a, w, d, h: 1.4 + r() * 2.6, y: o.y1 });
            }
            if (l.dd.id === "old" && r() < 0.3) tanks.push({ p: at((r() - 0.5) * o.sx * 0.5, (r() - 0.5) * o.sz * 0.5), y: o.y1 });
            if (l.dd.id === "down" && l.h > 150 && r() < 0.45) masts.push({ p: at(0, 0), y: o.y1, h: 20 + r() * 50 });
          }
          const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y1 = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
          const hutM = farLayer(new THREE.MeshStandardMaterial({ color: 0x7a7c80, roughness: 0.8 }), "cityHut", kU);
          const hm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), hutM, Math.max(1, huts.length));
          huts.forEach((o, k) => {
            const [x, z] = toXZ(...o.p);
            q.setFromAxisAngle(Y1, rotFor(o.a));
            hm.setMatrixAt(k, m4.compose(v3.set(x, o.y, z), q, s3.set(o.w, o.h, o.d)));
          });
          add(hm, 0);
          const tankG = mergeGeometries([
            new THREE.CylinderGeometry(2, 2, 3.6, 12).translate(0, 4.6, 0),
            new THREE.ConeGeometry(2.3, 1.4, 12).translate(0, 7.1, 0),
            ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.BoxGeometry(0.2, 2.8, 0.2).translate(a * 1.3, 1.4, b * 1.3)),
          ]);
          const tm2 = new THREE.InstancedMesh(tankG, farLayer(new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.9 }), "cityTank", kU), Math.max(1, tanks.length));
          tanks.forEach((o, k) => { const [x, z] = toXZ(...o.p); tm2.setMatrixAt(k, m4.makeTranslation(x, o.y, z)); });
          add(tm2, 0);
          const mm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.6, 1, 6).translate(0, 0.5, 0), metalM, Math.max(1, masts.length));
          const beaconM = farLayer(new THREE.MeshBasicMaterial({ color: 0xff2a1a }), "cityBeacon", kU);
          C.beaconM = beaconM;
          const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 8, 6), beaconM, Math.max(1, masts.length));
          masts.forEach((o, k) => {
            const [x, z] = toXZ(...o.p);
            mm.setMatrixAt(k, m4.makeScale(1, o.h, 1).setPosition(x, o.y, z));
            bm.setMatrixAt(k, m4.makeTranslation(x, o.y + o.h, z));
          });
          add(mm, 0);
          add(bm, 0);
        }
        // Things that walk or drive along straight paths: each instance sits
        // at the path's start, turned so local +z runs along it; aMove is
        // (length, speed, phase) and the shader slides it along, wrapping.
        const mover = (m, key, bob) => {
          const p = m.onBeforeCompile;
          m.onBeforeCompile = (sh, rr) => {
            p(sh, rr);
            sh.uniforms.uTime = cityU.uTime;
            sh.uniforms.uNight = cityU.uNight;
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aMove;\nuniform float uTime;\nvarying vec3 vML;").replace("#include <begin_vertex>", `#include <begin_vertex>
              vML = position;
              float mT = uTime * aMove.y + aMove.z;
              transformed.z += mod(mT, aMove.x);
              ${bob ? "transformed.y += abs(sin(mT * 5.5)) * 0.05;" : ""}`);
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vML;\nuniform float uNight;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
              ${bob ? "" : `
              float head = step(2.12, vML.z) * step(0.5, vML.y) * step(vML.y, 0.95) * step(0.45, abs(vML.x));
              float tail = step(vML.z, -2.12) * step(0.55, vML.y) * step(vML.y, 0.95) * step(0.5, abs(vML.x));
              totalEmissiveRadiance += vec3(1.0, 0.95, 0.82) * head * (0.4 + uNight * 2.5) + vec3(1.0, 0.08, 0.04) * tail * (0.3 + uNight * 1.6);`}`);
          };
          m.customProgramCacheKey = () => key;
          return m;
        };
        const flat = (pts) => { const h0 = H(...pts[0]); return pts.every((p) => Math.abs(H(...p) - h0) < 0.25 && Math.hypot(p[0] - WELL.c[0], p[1] - WELL.c[1]) > WELL.ro + 2) ? h0 : null; };
        const place = (list, mesh, colors) => {
          const mv = new Float32Array(list.length * 3);
          const col = new THREE.Color();
          const m4 = new THREE.Matrix4();
          list.forEach((o, k) => {
            const [x, z] = toXZ(o.u, o.v);
            const [ex, ez] = toXZ(o.u + o.du, o.v + o.dv);
            m4.makeRotationY(Math.atan2(ex - x, ez - z)).setPosition(x, o.y, z);
            mesh.setMatrixAt(k, m4);
            mesh.setColorAt(k, col.setHex(colors[Math.floor(o.c * colors.length)]));
            mv.set([o.len, o.sp, o.ph], k * 3);
          });
          mesh.geometry.setAttribute("aMove", new THREE.InstancedBufferAttribute(mv, 3));
          add(mesh, 0);
        };
        {
          const r = rng(961);
          const walkers = [], cars = [];
          const busy = { down: 3, gate: 2, old: 3, canal: 2, terr: 1.5, works: 0.5, harb: 0.6 };
          for (const b of blocks) {
            const [f1, f2] = [e1(b.a), e2(b.a)];
            const W2 = (x, y) => [b.u + f1[0] * x + f2[0] * y, b.v + f1[1] * x + f2[1] * y];
            // sidewalk (1.5 m out from the block) and lane (on the block's side of the street)
            for (const [off, isCar] of [[1.5, false], [3 + b.dd.st / 4, true]]) {
              const ex = b.hx + off, ey = b.hy + off;
              const corners = [[-ex, -ey], [ex, -ey], [ex, ey], [-ex, ey]];
              for (let k = 0; k < 4; k++) {
                const A = W2(...corners[k]), B = W2(...corners[(k + 1) % 4]);
                const y = flat([A, B, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]]);
                if (y === null) continue;
                const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
                const du = (B[0] - A[0]) / len, dv = (B[1] - A[1]) / len;
                if (isCar) {
                  if (r() < 0.45) cars.push({ u: A[0], v: A[1], du, dv, y, len, sp: 7 + r() * 7, ph: r() * 500, c: r() });
                } else {
                  const n = Math.floor(r() * busy[b.dd.id] * (b.park ? 0.5 : 1) * 1.5);
                  for (let i = 0; i < n; i++) {
                    const sgn = r() < 0.5 ? 1 : -1, side = (r() - 0.5) * 1.6;
                    const [su, sv] = sgn > 0 ? A : B;
                    walkers.push({ u: su - dv * side, v: sv + du * side, du: du * sgn, dv: dv * sgn, y, len, sp: 1.1 + r() * 0.5, ph: r() * 300, c: r() });
                  }
                }
              }
            }
          }
          // the promenade by the glass, round the Sky Well, the avenue's sidewalks
          const chords = (cu, cv, rad, segLen, per, y) => {
            const n = Math.round((2 * Math.PI * rad) / segLen);
            for (let k = 0; k < n; k++) {
              const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
              const A = [cu + Math.cos(a0) * rad, cv + Math.sin(a0) * rad], B = [cu + Math.cos(a1) * rad, cv + Math.sin(a1) * rad];
              const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
              for (let i = 0; i < per; i++) {
                const sgn = r() < 0.5 ? 1 : -1, [su, sv] = sgn > 0 ? A : B, side = (r() - 0.5) * 3;
                const du = ((B[0] - A[0]) / len) * sgn, dv = ((B[1] - A[1]) / len) * sgn;
                walkers.push({ u: su * (1 + side / rad), v: sv * (1 + side / rad), du, dv, y, len, sp: 1 + r() * 0.6, ph: r() * 300, c: r() });
              }
            }
          };
          for (const rr of [C.R - 45, C.R - 30, C.R - 15]) chords(0, 0, rr, 40, 1, 0);
          {
            const n = 260;
            for (let k = 0; k < n; k++) {
              const a0 = (k / n) * Math.PI * 2, rad = WELL.ro + 3 + r() * 16, a1 = a0 + 24 / rad;
              const A = [WELL.c[0] + Math.cos(a0) * rad, WELL.c[1] + Math.sin(a0) * rad], B = [WELL.c[0] + Math.cos(a1) * rad, WELL.c[1] + Math.sin(a1) * rad];
              const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
              walkers.push({ u: A[0], v: A[1], du: (B[0] - A[0]) / len, dv: (B[1] - A[1]) / len, y: 0, len, sp: 0.9 + r() * 0.6, ph: r() * 300, c: r() });
            }
            // and some out on the glass, looking down
            for (let k = 0; k < 90; k++) {
              const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * (WELL.r - 5), b2 = r() * Math.PI * 2;
              walkers.push({ u: WELL.c[0] + Math.cos(a) * rad, v: WELL.c[1] + Math.sin(a) * rad, du: Math.cos(b2), dv: Math.sin(b2), y: 0, len: 0.01, sp: 0, ph: 0, c: r() });
            }
          }
          for (const sgn of [-1, 1]) for (let i = 0; i < 160; i++) {
            const dir = r() < 0.5 ? 1 : -1, L0 = PLAZA + 10, L1 = C.R - 330;
            walkers.push({ u: dir > 0 ? L0 : L1, v: sgn * (AV - 2 + (r() - 0.5) * 2.5), du: dir, dv: 0, y: 0, len: L1 - L0, sp: 1.1 + r() * 0.5, ph: r() * 2000, c: r() });
          }
          // cars on the avenue, two lanes each way
          for (const [lane, dir] of [[-17, 1], [-10, 1], [10, -1], [17, -1]]) for (let i = 0; i < 26; i++) {
            const L0 = PLAZA + 5, L1 = C.R - 330;
            cars.push({ u: dir > 0 ? L0 : L1, v: lane, du: dir, dv: 0, y: 0, len: L1 - L0, sp: 10 + r() * 6, ph: r() * 4000, c: r() });
          }
          // people: legs, a body, a head
          const colored = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
          const personG = mergeGeometries([
            colored(new THREE.BoxGeometry(0.32, 0.82, 0.2).translate(0, 0.41, 0), 0x3a3d44),
            colored(new THREE.CylinderGeometry(0.17, 0.2, 0.68, 6).translate(0, 1.16, 0), 0xffffff),
            colored(new THREE.SphereGeometry(0.115, 6, 4).translate(0, 1.62, 0), 0xe8c4a8),
          ]);
          const pm = new THREE.InstancedMesh(personG, mover(farLayer(new THREE.MeshLambertMaterial({ vertexColors: true }), "cityPeople", kU), "cityPeople2", true), walkers.length);
          place(walkers, pm, [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xecf0f1, 0x34495e, 0x8e44ad, 0xd35400, 0x7f8c8d, 0x16a085, 0xe8d6b5]);
          const carG = mergeGeometries([
            new THREE.BoxGeometry(1.9, 0.75, 4.4).translate(0, 0.65, 0),
            new THREE.BoxGeometry(1.7, 0.62, 2.3).translate(0, 1.33, -0.2),
          ]);
          const carM = mover(farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.5 }), "cityCars", kU), "cityCars2", false);
          const cm = new THREE.InstancedMesh(carG, carM, cars.length);
          const carCols = [0xd9d9d9, 0x1d1f22, 0x8a1c1c, 0x23415f, 0xb5b5b5, 0x3b5d3a, 0xc9a227, 0x5a5f66, 0xe8e8e8, 0x6b2e1f];
          place(cars, cm, carCols);
          C.walkers = walkers.length;
          C.cars = cars.length;
          // the rim road's traffic: round the ring, its height from hR (a
          // small table), two lanes each way
          const HN = 1024, hd = new Float32Array(HN * 4);
          for (let i = 0; i < HN; i++) hd[i * 4] = hR((i / HN) * Math.PI * 2);
          const hTex = new THREE.DataTexture(hd, HN, 1, THREE.RGBAFormat, THREE.FloatType);
          hTex.wrapS = THREE.RepeatWrapping;
          hTex.needsUpdate = true;
          const ringM = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.5 }), "cityRimCars", kU);
          const rp = ringM.onBeforeCompile;
          ringM.onBeforeCompile = (sh, rr) => {
            rp(sh, rr);
            sh.uniforms.uTime = cityU.uTime;
            sh.uniforms.uNight = cityU.uNight;
            sh.uniforms.uHR = { value: hTex };
            sh.uniforms.uD = cityU.uD;
            sh.uniforms.uP = cityU.uP;
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aRim;\nuniform float uTime;\nuniform sampler2D uHR;\nuniform vec2 uD, uP;\nvarying vec3 vML;").replace("#include <begin_vertex>", `#include <begin_vertex>
              vML = position;
              float th = aRim.x + aRim.y * uTime;
              float hh = texture2D(uHR, vec2(fract(th / 6.2831853), 0.5)).r;
              vec2 pu = vec2(cos(th), sin(th)) * aRim.z;
              vec2 tu = vec2(-sin(th), cos(th)) * sign(aRim.y);
              vec2 pxz = uD * pu.x + uP * pu.y, txz = uD * tu.x + uP * tu.y, nxz = vec2(txz.y, -txz.x);
              transformed = vec3(pxz.x + nxz.x * position.x + txz.x * position.z, hh + position.y, pxz.y + nxz.y * position.x + txz.y * position.z);`);
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vML;\nuniform float uNight;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
              float head = step(2.12, vML.z) * step(0.5, vML.y) * step(vML.y, 0.95) * step(0.45, abs(vML.x));
              float tail = step(vML.z, -2.12) * step(0.55, vML.y) * step(vML.y, 0.95) * step(0.5, abs(vML.x));
              totalEmissiveRadiance += vec3(1.0, 0.95, 0.82) * head * (0.4 + uNight * 2.5) + vec3(1.0, 0.08, 0.04) * tail * (0.3 + uNight * 1.6);`);
          };
          ringM.customProgramCacheKey = () => "cityRimCars2";
          const NR = 160;
          const rg = carG.clone();
          const ra = new Float32Array(NR * 3);
          const lanes = [[RIM.r0 + 2.2, 1], [RIM.r0 + 5.8, 1], [RIM.r1 - 5.8, -1], [RIM.r1 - 2.2, -1]];
          for (let k = 0; k < NR; k++) {
            const [rad, dir] = lanes[k % 4];
            ra.set([r() * Math.PI * 2, (dir * (14 + r() * 8)) / rad, rad], k * 3);
          }
          rg.setAttribute("aRim", new THREE.InstancedBufferAttribute(ra, 3));
          const rm = new THREE.InstancedMesh(rg, ringM, NR);
          const col = new THREE.Color();
          for (let k = 0; k < NR; k++) rm.setColorAt(k, col.setHex(carCols[k % carCols.length]));
          add(rm, 0);
        }
        // The ground: one big sheet following the lie of the land, painted
        // with the plan (roads, sidewalks, parks, canal, plaza) from a canvas.
        const plan = (() => {
          const N = 2048, K = N / (2 * C.R);
          const cv = document.createElement("canvas");
          cv.width = cv.height = N;
          const g = cv.getContext("2d");
          g.fillStyle = "#2c2e32";
          g.fillRect(0, 0, N, N);
          g.setTransform(D.x * K, D.y * K, P.x * K, P.y * K, N / 2, N / 2);
          const disc = (u, v, rad, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(u, v, rad, 0, Math.PI * 2); g.fill(); };
          // the rim: a promenade against the glass, the rim road inside it
          disc(0, 0, C.R, "#a29e95");
          disc(0, 0, C.R - 58, "#2c2e32");
          g.strokeStyle = "#8d8566"; g.lineWidth = 0.6; g.setLineDash([6, 6]);
          g.beginPath(); g.arc(0, 0, C.R - 65, 0, Math.PI * 2); g.stroke();
          g.setLineDash([]);
          // the ring boulevard's median
          g.strokeStyle = "#2b4220"; g.lineWidth = 4;
          g.beginPath();
          for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.01) { const rr = rD(a); a ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(rr, 0); }
          g.stroke();
          // the avenue, Gate to plaza
          g.fillStyle = "#8a867d"; g.fillRect(PLAZA, -AV, C.R - 58 - PLAZA, AV * 2);
          g.fillStyle = "#2c2e32"; g.fillRect(PLAZA, -AV + 4, C.R - 58 - PLAZA, (AV - 4) * 2);
          g.fillStyle = "#2b4220"; g.fillRect(PLAZA, -2.5, C.R - 58 - PLAZA, 5);
          // blocks: a sidewalk, then the lot (tinted by district), or a park
          const tint = { gate: "#5b564d", old: "#6a5040", canal: "#545859", terr: "#5f5c52", works: "#45403b", harb: "#4b5157", down: "#46494d" };
          for (const b of blocks) {
            g.save();
            g.translate(b.u, b.v);
            g.rotate(b.a);
            g.fillStyle = "#8a867d";
            g.fillRect(-b.hx - 3, -b.hy - 3, b.hx * 2 + 6, b.hy * 2 + 6);
            g.fillStyle = b.park ? "#2a3d20" : tint[b.dd.id];
            g.fillRect(-b.hx, -b.hy, b.hx * 2, b.hy * 2);
            // the street's centre line all round (two-lane streets)
            if (b.dd.st >= 9) {
              const e = b.hx + 3 + b.dd.st / 2, f = b.hy + 3 + b.dd.st / 2;
              g.strokeStyle = "rgba(205,190,140,0.75)";
              g.lineWidth = 0.9;
              g.setLineDash([3, 3]);
              g.strokeRect(-e, -f, e * 2, f * 2);
              g.setLineDash([]);
            }
            g.restore();
          }
          // soft shadows where the buildings meet the ground
          g.shadowColor = "rgba(0,0,0,0.55)";
          g.shadowBlur = 5;
          for (const l of lots) {
            g.save();
            g.translate(l.u, l.v);
            g.rotate(l.a);
            g.fillStyle = tint[l.dd.id];
            g.fillRect(-l.hx, -l.hy, l.hx * 2, l.hy * 2);
            g.restore();
          }
          g.shadowBlur = 0;
          g.shadowColor = "rgba(0,0,0,0)";
          // the park district: lawns between paths
          for (let k = 0; k < 2600; k++) {
            const r = Math.sqrt((k * 0.6180339) % 1) * (C.R - 90), a = k * 2.39996;
            const u = Math.cos(a) * r, v = Math.sin(a) * r;
            if (district(u, v) === "park" && !reserved(u, v)) disc(u, v, 26, "#2a3d20");
          }
          // the canal: quays, then water
          g.lineJoin = g.lineCap = "round";
          const path = () => { g.beginPath(); CANAL.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); };
          path(); g.strokeStyle = "#6b6760"; g.lineWidth = 40; g.stroke();
          path(); g.strokeStyle = "#1d4a5e"; g.lineWidth = 14; g.stroke();
          // the plaza, in rings
          disc(0, 0, PLAZA, "#7d7a72");
          g.strokeStyle = "#6c6962"; g.lineWidth = 1;
          for (let rr = 12; rr < PLAZA; rr += 12) { g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke(); }
          // the Sky Well in its park
          disc(...WELL.c, WELL.ro + 24, "#8f8a80");
          // the hilltop green, the core's pit, the museum's lawn, the pads
          disc(...HILL.c, 75, "#2a3d20");
          disc(...BOWL.c, 150, "#2a2826");
          g.strokeStyle = "#c06a2a"; g.lineWidth = 3; g.beginPath(); g.arc(...BOWL.c, 80, 0, Math.PI * 2); g.stroke();
          disc(...MUSEUM.c, 90, "#33502a");
          for (const p of PADS) {
            disc(...p, 55, "#4a4c50");
            g.strokeStyle = "#d6b84a"; g.lineWidth = 2; g.beginPath(); g.arc(...p, 46, 0, Math.PI * 2); g.stroke();
          }
          const tex = new THREE.CanvasTexture(cv);
          tex.flipY = false;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 8;
          // Pools of lamplight on the ground, for night (the ground's
          // emissive map, turned up with the dark).
          const lc = document.createElement("canvas");
          lc.width = lc.height = 1024;
          const lg = lc.getContext("2d");
          lg.fillStyle = "#000";
          lg.fillRect(0, 0, 1024, 1024);
          const LK = 1024 / (2 * C.R);
          lg.setTransform(D.x * LK, D.y * LK, P.x * LK, P.y * LK, 512, 512);
          lg.globalCompositeOperation = "lighter";
          const pool = lg.createRadialGradient(0, 0, 0, 0, 0, 13);
          pool.addColorStop(0, "rgba(255,200,130,0.55)");
          pool.addColorStop(1, "rgba(255,200,130,0)");
          lg.fillStyle = pool;
          for (const [u, v] of C.lampPts) { lg.save(); lg.translate(u, v); lg.fillRect(-13, -13, 26, 26); lg.restore(); }
          const lightTex = new THREE.CanvasTexture(lc);
          lightTex.flipY = false;
          lightTex.colorSpace = THREE.SRGBColorSpace;
          return { cv, tex, K, N, lightTex };
        })();
        C.plan = plan;
        C.landmarks = landmarks;
        C.districts = [DOWN, ...DIST];
        C.districtCentres = { down: pol(60, 430), gate: pol(-10, 1050), old: pol(61, 1050), canal: pol(140, 1150), terr: pol(180, 1250), works: pol(240, 1150), harb: pol(286, 1320), park: pol(318, 1250) };
        {
          const SEG = 320;
          const gg = new THREE.PlaneGeometry(2 * C.R, 2 * C.R, SEG, SEG).rotateX(-Math.PI / 2);
          const pa = gg.attributes.position, ua = gg.attributes.uv;
          for (let i = 0; i < pa.count; i++) {
            const x = pa.getX(i), z = pa.getZ(i);
            pa.setY(i, H(x * D.x + z * D.y, x * P.x + z * P.y) + 0.04);
            ua.setXY(i, x / (2 * C.R) + 0.5, z / (2 * C.R) + 0.5);
          }
          gg.computeVertexNormals();
          const gM = farLayer(new THREE.MeshStandardMaterial({ map: plan.tex, roughness: 0.92, emissive: 0xffffff, emissiveMap: plan.lightTex, emissiveIntensity: 0 }), "cityGround", kU);
          C.groundM = gM;
          const grain = canvasTex(128, 128, (g, w, h) => {
            const r = rng(941);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 110 + r() * 110; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 1, 1); }
          }, { srgb: false });
          const gPrev = gM.onBeforeCompile;
          gM.onBeforeCompile = (sh, rr) => {
            gPrev(sh, rr);
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvG = position.xz;");
            // Holes in the ground: the canal's water, and the rim road's
            // trench where it goes below ground (the tunnel's lid and the
            // water are drawn separately).
            const cxz = CANAL.map(([u, v]) => toXZ(u, v));
            const holeGLSL = `
              float canalD(vec2 p) {
                float best = 1e9;
                ${cxz.slice(0, -1).map(([ax, az], i) => { const [bx, bz] = cxz[i + 1]; return `{ vec2 a = vec2(${ax.toFixed(2)}, ${az.toFixed(2)}), d = vec2(${(bx - ax).toFixed(2)}, ${(bz - az).toFixed(2)}); float k = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); best = min(best, length(p - a - d * k)); }`; }).join("\n")}
                return best;
              }
              bool cityHole(vec2 p) {
                if (canalD(p) < ${CANAL_W.toFixed(1)}) return true;
                float r = length(p);
                if (r > ${(RIM.r0 - 0.5).toFixed(1)} && r < ${(RIM.r1 + 0.5).toFixed(1)}) {
                  float th = degrees(atan(dot(p, vec2(${P.x.toFixed(5)}, ${P.y.toFixed(5)})), dot(p, vec2(${D.x.toFixed(5)}, ${D.y.toFixed(5)}))));
                  if (th < 0.0) th += 360.0;
                  if (th > ${C.trench[0].toFixed(2)} && th < ${C.trench[1].toFixed(2)}) return true;
                }
                return false;
              }`;
            sh.uniforms.uGrain = { value: grain };
            sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
              {
                // grain up close: two scales of noise, fading out with distance
                float gk = clamp(1.6 - fwidth(vG.x) * 3.0, 0.0, 1.0);
                float n = texture2D(uGrain, vG / 2.3).r * 0.6 + texture2D(uGrain, vG / 0.55).r * 0.4;
                diffuseColor.rgb *= mix(1.0, 0.82 + n * 0.36, gk);
              }`);
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vG;\nuniform sampler2D uGrain;\n" + holeGLSL).replace("#include <clipping_planes_fragment>", `if (length(vG) > ${(C.R - 1).toFixed(1)} || distance(vG, vec2(${wx.toFixed(2)}, ${wz.toFixed(2)})) < ${WELL.ro.toFixed(1)} || cityHole(vG)) discard;
              #include <clipping_planes_fragment>`);
          };
          gM.customProgramCacheKey = () => "cityGround4";
          add(new THREE.Mesh(gg, gM), 0);
        }
        // The deck under the ground (lowered below the bowl, with a hole for
        // the Sky Well) and the saucer hull beneath.
        {
          const deckM = farLayer(new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.6, metalness: 0.4 }), "cityDeck", kU);
          const shp = new THREE.Shape();
          shp.absarc(0, 0, C.R, 0, Math.PI * 2);
          const hole = new THREE.Path();
          hole.absarc(wx, -wz, WELL.ro + 1, 0, Math.PI * 2, true);
          shp.holes.push(hole);
          add(new THREE.Mesh(new THREE.ShapeGeometry(shp, 96).rotateX(-Math.PI / 2).translate(0, -22, 0), deckM), 0);
          add(new THREE.Mesh(new THREE.CylinderGeometry(C.R, C.R, 6 * S, 160, 1, true).translate(0, -3 * S, 0), deckM), 0);
          const hullM = farLayer(new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.3, metalness: 0.85 }), "cityHull", kU);
          const hPrev = hullM.onBeforeCompile;
          hullM.onBeforeCompile = (sh, rr) => {
            hPrev(sh, rr);
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vHL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHL = position.xz;");
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vHL;").replace("#include <clipping_planes_fragment>", `if (distance(vHL, vec2(${wx.toFixed(2)}, ${wz.toFixed(2)})) < ${(WELL.r + 0.5).toFixed(1)}) discard;
              #include <clipping_planes_fragment>`);
          };
          hullM.customProgramCacheKey = () => "cityHull2";
          add(new THREE.Mesh(new THREE.CylinderGeometry(C.R, C.R * 0.32, 130 * S, 160, 1, true).translate(0, -71 * S, 0), hullM), 0);
          add(new THREE.Mesh(new THREE.CircleGeometry(C.R * 0.32, 64).rotateX(Math.PI / 2).translate(0, -136 * S, 0), hullM), 0);
          // Two rings round the rim, with bands of tiny lights.
          const lightsTex = canvasTex(1024, 16, (g, w, h) => {
            const r = rng(903);
            g.fillStyle = "#000";
            g.fillRect(0, 0, w, h);
            for (let x = 0; x < w; x += 3) if (r() < 0.6) {
              const v = 170 + r() * 85;
              g.fillStyle = `rgb(${v},${v * 0.93},${v * 0.8})`;
              g.fillRect(x, 4 + Math.floor(r() * 3) * 3, 2, 2);
            }
          });
          lightsTex.repeat.set(24, 1);
          const ringM = farLayer(new THREE.MeshStandardMaterial({ color: 0x2b2e35, roughness: 0.25, metalness: 0.9 }), "cityRing", kU);
          const bandM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffffff, map: lightsTex }), "cityBand", kU);
          for (const [rr, y, hh] of [[C.R + 22 * S, -8 * S, 26 * S], [C.R + 6 * S, -58 * S, 18 * S]]) {
            add(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr - 6 * S, hh, 256, 1, true), ringM), 0).position.y = y;
            add(new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.6 * S, rr - 5.4 * S, hh * 0.35, 256, 1, true), bandM), 0).position.y = y;
            const lip = new THREE.Mesh(new THREE.RingGeometry(C.R - 2, rr, 256).rotateX(-Math.PI / 2), ringM);
            add(lip, 0).position.y = y + hh / 2;
          }
          C.bandM = bandM;
        }
        // The dome: clear glass, a geodesic web of struts in fine lines,
        // brighter at the rim where you see through more of it.
        {
          const m = new THREE.ShaderMaterial({
            uniforms: { uFarK: kU, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uDoor: { value: C.D } },
            transparent: false,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.CustomBlending,
            blendSrc: THREE.SrcAlphaFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            vertexShader: `
              uniform float uFarK;
              varying vec3 vP;
              varying vec3 vN;
              varying vec3 vW;
              void main() {
                vP = position;
                vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
                vW = w;
                vN = normalize(mat3(modelMatrix) * normal);
                gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uFarK, 1.0);
              }`,
            fragmentShader: `
              uniform float uNight;
              uniform vec3 uSun;
              uniform vec2 uDoor;
              varying vec3 vP;
              varying vec3 vN;
              varying vec3 vW;
              float lines(float v, float n) {
                float f = abs(fract(v * n) - 0.5);
                return 1.0 - smoothstep(0.0, fwidth(v * n) * 1.2, 0.5 - f);
              }
              void main() {
                // the entrance: an opening where the bridge comes in
                if (dot(vP.xz, uDoor) > 0.0 && abs(dot(vP.xz, vec2(-uDoor.y, uDoor.x))) < 18.0 && vP.y < 38.0) discard; // the gatehouse fills it
                vec3 d = normalize(vP);
                float lat = asin(clamp(d.y, -1.0, 1.0)) / 1.5708;
                float lon = atan(d.z, d.x) / 6.2832 + 0.5;
                // a skewed lattice, like a geodesic frame
                float g = max(max(lines(lat, 9.0), lines(lon + lat * 0.35, 24.0)), lines(lon - lat * 0.35, 24.0));
                vec3 toEye = normalize(cameraPosition - vW);
                float fres = pow(1.0 - abs(dot(normalize(vN), toEye)), 3.0);
                float glint = pow(max(dot(reflect(-toEye, normalize(vN)), uSun), 0.0), 60.0);
                vec3 c = mix(vec3(0.75, 0.82, 0.9), vec3(1.0, 0.92, 0.78), uNight);
                float a = 0.035 + fres * 0.35 + g * (0.35 + uNight * 0.3) + glint * 0.8;
                gl_FragColor = vec4(c * (0.6 + g * 0.8 + glint * 3.0), clamp(a, 0.0, 0.9));
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
              }`,
          });
          const dome = add(new THREE.Mesh(new THREE.SphereGeometry(C.R - 3, 160, 64, 0, Math.PI * 2, 0, Math.PI / 2), m), 1);
          C.domeM = m;
          dome.position.y = 0;
        }
        R.add(root);
        const setMode = (far) => {
          kU.value = far ? 16 : 1;
          for (const p of parts) p.renderOrder = far ? -8.7 + p.userData.order * 0.1 : p.userData.order * 5;
        };
        setMode(true);
        let far = true;
        return {
          C,
          root,
          update(t, nightK, sunDir) {
            // (Held still: there's a landing pad to stand on now.)
            const d = camera.position.distanceTo(root.position);
            const want = d > C.R + 2500; // close enough to fly in: drawn normally
            if (want !== far) { far = want; setMode(far); }
            C.cityU.uNight.value = nightK;
            C.cityU.uTime.value = t;
            C.groundM.emissiveIntensity = nightK * 0.25;
            C.beaconM.color.setRGB(1, 0.15, 0.1).multiplyScalar(Math.sin(t * 2.4) > 0.6 ? 2.5 : 0.25);
            C.lampM.color.setRGB(1, 0.89, 0.69).multiplyScalar(0.25 + nightK * 2.5);
            C.bandM.color.setScalar(0.6 + nightK * 2.4);
            C.fallTex.offset.y = (t * 0.35) % 1;
            for (const l of C.lifts) l.cab.position.y = l.low + (l.top - l.low) * (0.5 - 0.5 * Math.cos(t * l.sp * Math.PI * 2 + l.ph));
            C.tunM.color.setRGB(1, 0.84, 0.63).multiplyScalar(0.8 + nightK * 1.2);
            C.coreM.color.setRGB(1, 0.69, 0.44).multiplyScalar(0.75 + 0.2 * Math.sin(t * 1.7) + nightK * 1.0);
            C.domeM.uniforms.uNight.value = nightK;
            if (sunDir) C.domeM.uniforms.uSun.value.copy(sunDir);
          },
        };
      })();
      // The lake, and every hollow in the valley floor below its level.
      const water = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2600), new THREE.MeshStandardMaterial({ color: 0x0f1c22, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.3 }));
      water.rotation.x = -Math.PI / 2;
      water.position.set(-900, TER.LAKE, 60);
      R.add(water);
      M.water = water.material;

      // The lake mirrors the mountains: each frame the land and sky are
      // drawn again from a camera flipped under the water (half size, and
      // only the far things: no building, near trees, grass or rain), and
      // the water blends that in by the Fresnel angle, wobbled by ripples.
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
            .replace("#include <common>", `#include <common>
              uniform mat4 reflMat;
              varying vec4 vRUv;
              varying vec2 vRXZ;`)
            .replace("#include <project_vertex>", `#include <project_vertex>
              vec4 rw = modelMatrix * vec4(transformed, 1.0);
              vRUv = reflMat * rw;
              vRXZ = rw.xz;`);
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", `#include <common>
              uniform sampler2D reflTex;
              uniform float reflOn, rTime, rWet, rWind;
              varying vec4 vRUv;
              varying vec2 vRXZ;
              float rHash(vec2 p) { return fract(sin(dot(p, vec2(12.7, 311.3))) * 43758.55); }
              float rNoise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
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
        if (cp.y < TER.LAKE + 1 || !R.reg.root.visible) return;
        const dir = camera.getWorldDirection(new THREE.Vector3());
        // Only when the lake could be in view (it's out west, below).
        if (dir.x > 0.35 && cp.x > -14) return;
        const size = renderer.getDrawingBufferSize(new THREE.Vector2());
        const w = Math.max(64, Math.round(size.x * 0.5));
        const h = Math.max(64, Math.round(size.y * 0.5));
        if (refl.rt.width !== w || refl.rt.height !== h) refl.rt.setSize(w, h);
        const n = new THREE.Vector3(0, 1, 0);
        const P = new THREE.Vector3(0, TER.LAKE, 0);
        const vc = refl.cam;
        camera.updateMatrixWorld();
        const view = P.clone().sub(cp).reflect(n).negate().add(P);
        view.x = cp.x;
        view.z = cp.z;
        view.y = 2 * TER.LAKE - cp.y;
        const look = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld).add(cp);
        const target = look.clone();
        target.y = 2 * TER.LAKE - look.y;
        vc.position.copy(view);
        vc.up.set(0, 1, 0).transformDirection(camera.matrixWorld).reflect(n);
        vc.lookAt(target);
        vc.far = camera.far;
        vc.updateMatrixWorld();
        vc.projectionMatrix.copy(camera.projectionMatrix);
        // Clip everything below the water (an oblique near plane).
        const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, P).applyMatrix4(vc.matrixWorldInverse);
        const clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
        const pm = vc.projectionMatrix.elements;
        const q = new THREE.Vector4((Math.sign(clip.x) + pm[8]) / pm[0], (Math.sign(clip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
        clip.multiplyScalar(2 / clip.dot(q));
        pm[2] = clip.x;
        pm[6] = clip.y;
        pm[10] = clip.z + 1;
        pm[14] = clip.w;
        vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
        refl.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
        // Draw only the far things.
        const hidden = [];
        for (const o of [...scene.children, ...R.reg.root.children]) {
          if (o === R.reg.root || refl.keep.has(o) || !o.visible) continue;
          o.visible = false;
          hidden.push(o);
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
      // Keep the view from the deck and the foyer clear; keep trees off
      // the building and its shelf.
      const clearOf = (x, z) => TER.padDist(x, z) > 7 && !(x < -12 && x > -60 && z > -14 && z < 26);
      const dens = Q.density;
      for (let x = NEAR.x0 + 4; x < NEAR.x1 - 4; x += 5.2) {
        for (let z = NEAR.z0 + 4; z < NEAR.z1 - 4; z += 5.2) {
          const px = x + (rnd() - 0.5) * 5;
          const pz = z + (rnd() - 0.5) * 5;
          if (!clearOf(px, pz)) continue;
          const h = TER.height(px, pz);
          if (h < TER.LAKE + 1.2) continue;
          const s = slopeAt(px, pz);
          const forest = TER.fbm(px / 90 + 40, pz / 90, 3);
          if (s > 1.2) {
            if (rnd() < 0.05 * dens) lists.rock.push([px, h - 0.3, pz, 1.2 + rnd() * 2.6, rnd() * 6]);
            continue;
          }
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
          const px = x + (rnd() - 0.5) * 22;
          const pz = z + (rnd() - 0.5) * 22;
          if (inNear(px, pz, 30)) continue;
          if (TER.fbm(px / 200 + 40, pz / 200, 3) < 0.5) continue;
          if (rnd() > 0.55 * dens) continue;
          const h = TER.height(px, pz);
          if (h < TER.LAKE + 2 || h > 330) continue;
          lists.far.push([px, h - 1, pz, 1.4 + rnd() * 1.2, 0]);
        }
      }
      // Grass in drifts round the building and along the hill.
      for (let i = 0; i < 9000 * dens; i++) {
        const px = -40 + rnd() * 120;
        const pz = -50 + rnd() * 140;
        if (TER.padDist(px, pz) < 1.5 || TER.fbm(px / 9, pz / 9, 2) < 0.42) continue;
        const h = TER.height(px, pz);
        if (slopeAt(px, pz) > 0.9) continue;
        lists.grass.push([px, h - 0.03, pz, 0.7 + rnd() * 0.9, rnd() * 6.28]);
      }
      const instanced = (geo, material, list, { shadow = false, spread = 0.12 } = {}) => {
        if (!list.length) return null;
        const mesh = new THREE.InstancedMesh(geo, material, list.length);
        const m4 = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const up = new THREE.Vector3(0, 1, 0);
        const c = new THREE.Color();
        list.forEach(([x, y, z, s, rot], i) => {
          q.setFromAxisAngle(up, rot);
          m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * (0.9 + TER.hash(x * 13, z * 7) * 0.25), s));
          mesh.setMatrixAt(i, m4);
          const v = 1 - spread + TER.hash(x * 5, z * 3) * spread * 2;
          c.setRGB(v, v * (0.97 + TER.hash(z, x) * 0.06), v * 0.95);
          mesh.setColorAt(i, c);
        });
        mesh.castShadow = shadow;
        mesh.receiveShadow = false;
        mesh.computeBoundingSphere();
        R.add(mesh);
        return mesh;
      };
      // Pines bend and shiver more than they did (Steven, 2026-12-03: "pine
      // trees aren't windy"): softer trunks, and the tiers of branches
      // shake in the gusts.
      const pineMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { stiff: 0.7, flutter: 0.045 });
      instanced(pineGeo, pineMat, lists.pine, { shadow: true });
      instanced(broadGeo, leafMat, lists.broad, { shadow: true });
      instanced(birchGeo, leafMat, lists.birch, { shadow: true });
      refl.keep.add(instanced(farGeo, treeMat, lists.far, { spread: 0.18 }));
      refl.keep.add(near).add(far).add(sky);
      near.userData.keep = far.userData.keep = true; // (mergeStatic would swap them out)
      instanced(grassGeo, grassMat, lists.grass, { spread: 0.25 });
      {
        const rocks = new THREE.InstancedMesh(rockGeo, rockMat, lists.rock.length);
        const m4 = new THREE.Matrix4();
        const e = new THREE.Euler();
        lists.rock.forEach(([x, y, z, s, r], i) => {
          e.set(r, r * 1.7, r * 0.6);
          m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(s * 1.3, s * 0.8, s));
          rocks.setMatrixAt(i, m4);
        });
        rocks.castShadow = true;
        rocks.receiveShadow = true;
        R.add(rocks);
      }

      // ---------- The building ----------
      const walls = [];
      const WT = 0.3; // exterior wall thickness
      const RH = H + 0.45; // top of the hall roof
      const WING = 12; // the wings' outer walls
      const WH = 4.5; // the wings' roof
      const WZ0 = FOYER;
      const WZ1 = LEN - 4;

      // Floors: oak inside, stone paving round about, the deck.
      {
        const g = new THREE.PlaneGeometry(W * 2, LEN - Z0);
        g.rotateX(-Math.PI / 2);
        scaleUV(g, (W * 2) / 3.2, (LEN - Z0) / 3.2);
        const f = new THREE.Mesh(g, floorMat);
        f.position.set(0, 0, (LEN + Z0) / 2);
        f.receiveShadow = true;
        R.add(f);
      }
      const pave = (x0, x1, z0, z1) => {
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
        g.rotateX(-Math.PI / 2);
        scaleUV(g, (x1 - x0) / 2.4, (z1 - z0) / 2.4);
        const m = new THREE.Mesh(g, M.paving);
        m.position.set((x0 + x1) / 2, 0.015, (z0 + z1) / 2);
        m.receiveShadow = true;
        R.add(m);
      };
      pave(-12.5, 17, -14, Z0 - WT);     // the forecourt
      pave(W + 0.05, 17, Z0 - WT, FOYER); // the east terrace
      pave(-14, 15, LEN + WT, 58);        // the north end
      pave(-14, -WING - WT, FOYER, LEN + WT); // the west ledge
      pave(WING + WT, 15, FOYER, LEN + WT);   // the east walk
      pave(-12.5, -W - 0.05, Z0 - WT, 0.3);   // between the foyer and the deck

      // The hall's long walls, z from the foyer to the far end, with a
      // doorway at each slot and a band of clerestory glass up high.
      const CL0 = 5.4;
      const CL1 = 7.5;
      const beams = [];
      for (let z = SKY_Z0; z <= SKY_Z1 + 0.01; z += 3.5) beams.push(z);
      for (const side of [-1, 1]) {
        const x = side * W;
        const doorsHere = SLOTS.filter((sl) => sl.dir.x === side && ROOMS[sl.room]).map((sl) => sl.base.z).sort((p, q) => p - q);
        // Inside face, below the clerestory, with the door holes.
        let z = FOYER;
        const run = (z0, z1) => {
          if (z1 - z0 < 0.01) return;
          panel(z1 - z0, CL0, M.plaster, x, CL0 / 2, (z0 + z1) / 2, -side * Math.PI / 2, 0, 3);
          walls.push([x, z0, x, z1]);
          // A dark skirting, so the walls sit on the floor instead of
          // floating on it.
          slab(Math.min(x, x - side * 0.018), Math.max(x, x - side * 0.018), 0, 0.1, z0, z1, M.steel);
        };
        for (const dz of doorsHere) {
          run(z, dz - DOOR_HALF);
          panel(DOOR_HALF * 2, CL0 - DOOR_H, M.plaster, x, DOOR_H + (CL0 - DOOR_H) / 2, dz, -side * Math.PI / 2, 0, 3);
          z = dz + DOOR_HALF;
        }
        run(z, LEN);
        // Seen from the wing roof, the hall's side is a wall (with the glass).
        walls.push([x + side * WT, FOYER, x + side * WT, LEN, 3.6, 8.3]);
        // Above the clerestory, inside.
        panel(LEN - FOYER, H - CL1, M.plaster, x, (CL1 + H) / 2, (FOYER + LEN) / 2, -side * Math.PI / 2, 0, 3);
        // The clerestory glass, its sill and its mullions on the beam lines.
        slab(x - 0.02 * side - 0.01, x - 0.02 * side + 0.01, CL0, CL1, FOYER, LEN, M.glass);
        slab(Math.min(x, x + side * WT), Math.max(x, x + side * WT), CL0 - 0.08, CL0, FOYER, LEN, M.concrete);
        for (const bz of beams) if (bz > FOYER && bz < LEN) slab(x - 0.06, x + 0.06, CL0, CL1, bz - 0.06, bz + 0.06, M.steel);
        // Outside face above the wing roof (and full height past the wing).
        const xo = x + side * WT;
        panel(WZ1 - FOYER, CL0 - WH, M.timber, xo, (WH + CL0) / 2, (FOYER + WZ1) / 2, side * Math.PI / 2, 0, 2.5);
        panel(LEN + WT - FOYER, RH - CL1, M.timber, xo, (CL1 + RH) / 2, (FOYER + LEN + WT) / 2, side * Math.PI / 2, 0, 2.5);
        panel(LEN + WT - WZ1, CL0, M.concrete, xo, CL0 / 2, (WZ1 + LEN + WT) / 2, side * Math.PI / 2, 0, 3);
        walls.push([xo, WZ1, xo, LEN + WT, -99, 8.3]);
        // The wing: low, timber-clad, a green roof.
        const xw = side * WING;
        panel(WZ1 - WZ0, WH, M.timber, xw + side * WT, WH / 2, (WZ0 + WZ1) / 2, side * Math.PI / 2, 0, 2.5);
        walls.push([xw + side * WT, WZ0 - WT, xw + side * WT, WZ1 + WT]);
        for (const [zz, face] of [[WZ0 - WT, Math.PI], [WZ1 + WT, 0]]) {
          panel(WING + WT - W, WH, M.timber, side * (W + WING + WT) / 2, WH / 2, zz, face, 0, 2.5);
          walls.push([side * W, zz, side * (WING + WT), zz]);
        }
        slab(Math.min(side * W, side * (WING + WT + 0.7)), Math.max(side * W, side * (WING + WT + 0.7)), WH, WH + 0.32, WZ0 - WT - 0.7, WZ1 + WT + 0.7, M.concrete);
        const roofTop = new THREE.PlaneGeometry(WING + WT + 0.6 - W - WT, WZ1 - WZ0 + 2 * WT + 1.2);
        roofTop.rotateX(-Math.PI / 2);
        scaleUV(roofTop, 1.2, 6);
        const rt = new THREE.Mesh(roofTop, M.greenRoof);
        rt.position.set(side * (W + WT + WING + WT + 0.6) / 2, WH + 0.33, (WZ0 + WZ1) / 2);
        rt.receiveShadow = true;
        R.add(rt);
        // Fins down the wing's face, for a bit of rhythm and shadow.
        for (let fz = WZ0 + 1.2; fz < WZ1 - 0.5; fz += 1.75) slab(Math.min(xw + side * WT, xw + side * (WT + 0.22)), Math.max(xw + side * WT, xw + side * (WT + 0.22)), 0, WH, fz - 0.05, fz + 0.05, M.timber);
        // The foyer's glass wall, with a wide opening in the middle.
        const GZ0 = Z0;
        const GZ1 = FOYER;
        const OPEN0 = 3.4;
        const OPEN1 = 6.6;
        slab(x - 0.01, x + 0.01, 0, H, GZ0, OPEN0, M.glass);
        slab(x - 0.01, x + 0.01, 0, H, OPEN1, GZ1, M.glass);
        slab(x - 0.01, x + 0.01, 3, H, OPEN0, OPEN1, M.glass);
        walls.push([x, GZ0, x, OPEN0, -99, 8.3], [x, OPEN1, x, GZ1, -99, 8.3]);
        for (let k = 0; k <= 7; k++) {
          const mz = GZ0 + ((GZ1 - GZ0) * k) / 7;
          slab(x - 0.07, x + 0.07, 0, H, mz - 0.05, mz + 0.05, M.steel);
        }
        for (const ty of [3, 5.6]) slab(x - 0.07, x + 0.07, ty - 0.05, ty + 0.05, GZ0, GZ1, M.steel);
        slab(x - 0.08, x + 0.08, 0, 0.12, GZ0, OPEN0, M.steel);
        slab(x - 0.08, x + 0.08, 0, 0.12, OPEN1, GZ1, M.steel);
        // The door leaves, slid open behind the glass either side.
        for (const [zc, sgn] of [[OPEN0 - 0.8, 1], [OPEN1 + 0.8, -1]]) {
          slab(x + side * 0.1 - 0.012, x + side * 0.1 + 0.012, 0.02, 3 - 0.06, zc - 0.78, zc + 0.78, M.glass);
          slab(x + side * 0.1 - 0.03, x + side * 0.1 + 0.03, 0.02, 3 - 0.06, zc + sgn * 0.72 - 0.03, zc + sgn * 0.72 + 0.03, M.steel);
        }
      }
      // The far wall, with the main doors, and the entrance wall.
      {
        const far = wallFaces(W * 2, H, M.plaster, MAIN ? { x: 0, half: MAIN_DOOR.half, h: MAIN_DOOR.h } : null, null);
        far.position.set(0, 0, LEN);
        far.rotation.y = Math.PI;
        R.add(far);
        const out = wallFaces(W * 2 + WT * 2, RH, M.concrete, MAIN ? { x: 0, half: MAIN_DOOR.half, h: MAIN_DOOR.h } : null, null);
        out.position.set(0, 0, LEN + WT);
        R.add(out);
        if (MAIN) walls.push([-W - WT, LEN + 0.15, -MAIN_DOOR.half, LEN + 0.15], [MAIN_DOOR.half, LEN + 0.15, W + WT, LEN + 0.15]);
        else walls.push([-W - WT, LEN + 0.15, W + WT, LEN + 0.15]);
        walls.push([-W - WT, LEN + 0.15, W + WT, LEN + 0.15, 3.6, 8.3]);
        const near = wallFaces(W * 2, H, M.plaster, null, null);
        near.position.set(0, 0, Z0);
        R.add(near);
        const front = wallFaces(W * 2 + WT * 2, RH, M.concrete, null, null);
        front.position.set(0, 0, Z0 - WT);
        front.rotation.y = Math.PI;
        R.add(front);
        walls.push([-W - WT, Z0 - 0.15, W + WT, Z0 - 0.15, -99, 8.3]);
        // A tall slot window in the front, so the face isn't blank.
        slab(-0.6, 0.6, 1.2, RH - 1.2, Z0 - WT - 0.02, Z0 - WT + 0.02, slotMat);
      }

      // The roof: a slab with a long glass ridge down the middle, and the
      // glulam beams that carry it, every 3.5 m.
      {
        const x0 = -W - WT - 1;
        const x1 = W + WT + 1;
        const z0 = Z0 - WT - 1.2;
        const z1 = LEN + WT + 1;
        slab(x0, -SKY_X, H, RH, z0, z1, M.concrete);
        slab(SKY_X, x1, H, RH, z0, z1, M.concrete);
        slab(-SKY_X, SKY_X, H, RH, z0, SKY_Z0, M.concrete);
        slab(-SKY_X, SKY_X, H, RH, SKY_Z1, z1, M.concrete);
        // A dark steel fascia round the roof's edge: a crisp thin line
        // instead of a thick white slab end.
        const fy0 = H - 0.03;
        const fy1 = RH + 0.05;
        slab(x0 - 0.03, x1 + 0.03, fy0, fy1, z0 - 0.03, z0, M.steel);
        slab(x0 - 0.03, x1 + 0.03, fy0, fy1, z1, z1 + 0.03, M.steel);
        slab(x0 - 0.03, x0, fy0, fy1, z0, z1, M.steel);
        slab(x1, x1 + 0.03, fy0, fy1, z0, z1, M.steel);
        // The ceiling's underside, light, either side of the skylight.
        for (const s of [-1, 1]) panel(W - SKY_X, LEN - Z0, M.ceiling, s * (W + SKY_X) / 2, H - 0.005, (LEN + Z0) / 2, 0, Math.PI / 2);
        // The glass ridge: two sloping panes and their bars.
        const RIDGE = 1.1;
        const len = SKY_Z1 - SKY_Z0;
        const pitch = Math.atan2(RIDGE, SKY_X);
        const span = Math.hypot(RIDGE, SKY_X);
        for (const s of [-1, 1]) {
          const g = new THREE.PlaneGeometry(span, len);
          const m = new THREE.Mesh(g, M.glass);
          m.rotation.set(-Math.PI / 2, 0, -s * pitch, "ZXY");
          m.position.set(s * SKY_X / 2, RH + RIDGE / 2, (SKY_Z0 + SKY_Z1) / 2);
          R.add(m);
          for (let bz = SKY_Z0; bz <= SKY_Z1 + 0.01; bz += 1.75) {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(span, 0.07, 0.07), M.steel);
            bar.rotation.z = -s * pitch;
            bar.position.set(s * SKY_X / 2, RH + RIDGE / 2 + 0.03, bz);
            bar.castShadow = true;
            R.add(bar);
          }
        }
        slab(-0.06, 0.06, RH + RIDGE - 0.02, RH + RIDGE + 0.1, SKY_Z0, SKY_Z1, M.steel);
        // Gable glass at each end of the ridge.
        const gableGlass = M.glass.clone();
        gableGlass.side = THREE.DoubleSide;
        for (const zz of [SKY_Z0, SKY_Z1]) {
          const tri = new THREE.BufferGeometry();
          tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-SKY_X, RH, zz, SKY_X, RH, zz, 0, RH + RIDGE, zz]), 3));
          tri.computeVertexNormals();
          const m = new THREE.Mesh(tri, gableGlass);
          R.add(m);
        }
        // Beams across the hall below the roof.
        for (const bz of beams) {
          slab(-W, W, H - 0.7, H, bz - 0.13, bz + 0.13, M.glulam);
        }
        // Fascia round the roof edge.
        slab(x0, x1, RH - 0.05, RH + 0.12, z0 - 0.05, z0 + 0.05, M.steel);
        slab(x0, x1, RH - 0.05, RH + 0.12, z1 - 0.05, z1 + 0.05, M.steel);
        slab(x0 - 0.05, x0 + 0.05, RH - 0.05, RH + 0.12, z0, z1, M.steel);
        slab(x1 - 0.05, x1 + 0.05, RH - 0.05, RH + 0.12, z0, z1, M.steel);
      }

      // The deck: cantilevered off the foyer over the cliff, decked in
      // timber, a glass balustrade round it.
      const DECK = { x0: -18.5, x1: -W, z0: 0.3, z1: 9.7 };
      {
        slab(DECK.x0, DECK.x1, -0.45, 0, DECK.z0, DECK.z1, M.concrete);
        const g = new THREE.PlaneGeometry(DECK.x1 - DECK.x0, DECK.z1 - DECK.z0);
        g.rotateX(-Math.PI / 2);
        scaleUV(g, (DECK.x1 - DECK.x0) / 2, (DECK.z1 - DECK.z0) / 2);
        const top = new THREE.Mesh(g, M.deck);
        top.position.set((DECK.x0 + DECK.x1) / 2, 0.02, (DECK.z0 + DECK.z1) / 2);
        top.receiveShadow = true;
        R.add(top);
        const BH = 1.1;
        const rail = (xa, za, xb, zb) => {
          const len = Math.hypot(xb - xa, zb - za);
          const m = new THREE.Mesh(new THREE.BoxGeometry(len, BH - 0.1, 0.02), M.glass);
          m.position.set((xa + xb) / 2, 0.05 + (BH - 0.1) / 2, (za + zb) / 2);
          m.rotation.y = -Math.atan2(zb - za, xb - xa);
          R.add(m);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.05, 0.08), M.steel);
          cap.position.set((xa + xb) / 2, BH, (za + zb) / 2);
          cap.rotation.y = m.rotation.y;
          cap.castShadow = true;
          R.add(cap);
          walls.push([xa, za, xb, zb]);
        };
        rail(DECK.x0, DECK.z0, DECK.x0, DECK.z1);
        rail(DECK.x0, DECK.z0, -12.5, DECK.z0);
        rail(LOWER.stair.x1, DECK.z1, -14, DECK.z1); // open at the stair down
        // Raking steel struts under it, back into the rock.
        for (const z of [DECK.z0 + 0.6, DECK.z1 - 0.6]) {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9, 0.22), M.steel);
          strut.position.set(-15.2, -3.8, z);
          strut.rotation.z = -0.55;
          strut.castShadow = true;
          R.add(strut);
        }
        // A long bench on the deck, facing the view.
        outBench(-16.2, -15.6, 0, 2.2, 7.8);
      }

      // A fire pit on the deck, lit from dusk: a stone bowl of glowing
      // coals and logs, flame tongues leaning in the wind, embers rising,
      // a warm flickering light. A bench faces it and the view beyond.
      // Far out on the lake, seen from the lookout: a rowboat at anchor,
      // nodding on the water, with a lantern on a pole that lights at dusk
      // (a warm point in the dark valley, doubled in the lake's mirror).
      const dock = (() => {
        // the nearest open water you can actually see from the lookout
        const eye = new THREE.Vector3(-19, 6.5, 31);
        let spot = null;
        for (let d = 80; d < 700 && !spot; d += 6) {
          for (const a of [0.12, -0.05, 0.25, -0.2]) {
            const px = eye.x - Math.cos(a) * d;
            const pz = eye.z + Math.sin(a) * d;
            if (TER.height(px, pz) > TER.LAKE - 2) continue;
            let seen = true;
            for (let t = 0.04; t < 0.97 && seen; t += 0.02) {
              const x = eye.x + (px - eye.x) * t;
              const z = eye.z + (pz - eye.z) * t;
              const y = eye.y + (TER.LAKE + 1.5 - eye.y) * t;
              if (TER.height(x, z) > y - (x < -30 ? 16 : 0.3)) seen = false; // room for the trees below the cliff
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
          const x = hp.getX(i) / 2.2;
          const y = hp.getY(i);
          const pinch = 1 - Math.pow(Math.abs(x), 2.2) * 0.9;
          hp.setZ(i, hp.getZ(i) * pinch * (y < 0 ? 0.62 : 1));
          hp.setY(i, y + Math.pow(Math.abs(x), 3) * 0.28 * (y > 0 ? 1 : 0.4));
        }
        hullG.computeVertexNormals();
        const hull = new THREE.Mesh(hullG, new THREE.MeshStandardMaterial({ color: 0x9c3b2a, roughness: 0.7, flatShading: true }));
        hull.castShadow = true;
        boat.add(hull);
        const inside = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 1.05), wood);
        inside.position.y = 0.2;
        boat.add(inside);
        for (const sx of [-0.7, 0.8]) {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.25), wood);
          seat.position.set(sx, 0.36, 0);
          boat.add(seat);
        }
        for (const sz of [-1, 1]) {
          const oar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.08), wood);
          oar.position.set(-0.1, 0.42, sz * 0.45);
          oar.rotation.y = sz * 0.12;
          boat.add(oar);
        }
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.9, 0.07), dark);
        pole.position.set(1.75, 1.1, 0);
        boat.add(pole);
        const lampMat = new THREE.MeshBasicMaterial({ color: 0x2a2018 });
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), lampMat);
        lamp.position.set(1.75, 2.15, 0);
        boat.add(lamp);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff9a40, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false, toneMapped: false }));
        halo.scale.setScalar(16);
        halo.renderOrder = 10; // after the lake, which would paint over it
        halo.position.copy(lamp.position);
        boat.add(halo);
        boat.position.set(spot.x, TER.LAKE + 0.12, spot.z);
        boat.rotation.y = 0.6;
        g.add(boat);
        g.traverse((o) => { o.userData.keep = true; });
        R.add(g);
        refl.keep.add(g);
        return {
          spot,
          update(t, lampK, wind) {
            const sw = 1 + wind * 2;
            boat.position.y = TER.LAKE + 0.12 + Math.sin(t * 0.9) * 0.05 * sw;
            boat.rotation.z = Math.sin(t * 0.7 + 1) * 0.03 * sw;
            boat.rotation.x = Math.sin(t * 1.1) * 0.035 * sw;
            boat.rotation.y = 0.6 + Math.sin(t * 0.05) * 0.5; // swinging on its anchor
            const k = clamp(lampK * 1.4, 0, 1) * (0.92 + 0.08 * Math.sin(t * 9.3) * Math.sin(t * 3.1));
            lampMat.color.setRGB(0.16 + k * 1.0, 0.12 + k * 0.62, 0.09 + k * 0.25);
            halo.material.opacity = k;
          },
        };
      })();

      const FIRE = { x: -12.2, z: 5, k: 0 };
      const fire = (() => {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.7, 0.36, 12), M.concrete);
        bowl.position.set(FIRE.x, 0.2, FIRE.z);
        bowl.castShadow = bowl.receiveShadow = true;
        R.add(bowl);
        const coalMat = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.9, emissive: 0xff5a14, emissiveIntensity: 0, flatShading: true });
        const coals = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), coalMat);
        coals.scale.set(1, 0.16, 1);
        coals.position.set(FIRE.x, 0.38, FIRE.z);
        coals.userData.keep = true;
        R.add(coals);
        const logMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.95, emissive: 0xff4a10, emissiveIntensity: 0 });
        for (let i = 0; i < 4; i++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.95, 6), logMat);
          const a = i * 0.8 + 0.3;
          log.position.set(FIRE.x + Math.cos(a) * 0.12, 0.5, FIRE.z + Math.sin(a) * 0.12);
          log.rotation.set(Math.PI / 2 - 0.55, 0, 0);
          log.rotation.order = "YXZ";
          log.rotation.y = a;
          log.userData.keep = true;
          R.add(log);
        }
        walls.push([FIRE.x - 0.85, FIRE.z - 0.85, FIRE.x + 0.85, FIRE.z - 0.85, -0.5, 2], [FIRE.x + 0.85, FIRE.z - 0.85, FIRE.x + 0.85, FIRE.z + 0.85, -0.5, 2],
          [FIRE.x + 0.85, FIRE.z + 0.85, FIRE.x - 0.85, FIRE.z + 0.85, -0.5, 2], [FIRE.x - 0.85, FIRE.z + 0.85, FIRE.x - 0.85, FIRE.z - 0.85, -0.5, 2]);
        // The bench across the fire, facing it and the valley.
        outBench(-10.3, -9.75, 0, 3.6, 6.4);
        walls.push([-10.3, 3.6, -9.75, 3.6, -0.5, 2], [-9.75, 3.6, -9.75, 6.4, -0.5, 2], [-9.75, 6.4, -10.3, 6.4, -0.5, 2], [-10.3, 6.4, -10.3, 3.6, -0.5, 2]);
        const fU = { time: WX.U.time, k: { value: 0 }, wind: WX.U.wind, windDir: WX.U.windDir };
        // Flame tongues: upright quads that turn to face you.
        const FL = 7;
        const fg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0));
        const fs = new Float32Array(FL * 4);
        const fr = rng(404);
        for (let i = 0; i < FL; i++) fs.set([(fr() - 0.5) * 0.5, (fr() - 0.5) * 0.5, fr(), 0.55 + fr() * 0.5], i * 4);
        fg.setAttribute("fseed", new THREE.InstancedBufferAttribute(fs, 4));
        fg.instanceCount = FL;
        const flameMat = new THREE.ShaderMaterial({
          uniforms: fU,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          vertexShader: `
            attribute vec4 fseed;
            uniform float time, k, wind;
            uniform vec2 windDir;
            varying vec2 vUv;
            varying float vS;
            void main() {
              vec3 base = vec3(${FIRE.x.toFixed(2)} + fseed.x, 0.42, ${FIRE.z.toFixed(2)} + fseed.y);
              float hgt = fseed.w * k * (0.85 + 0.25 * sin(time * (3.0 + fseed.z * 4.0) + fseed.z * 30.0));
              vec3 toEye = cameraPosition - base;
              vec3 side = normalize(vec3(-toEye.z, 0.0, toEye.x));
              float v = position.y;
              vec3 p = base + side * position.x * 0.55 * fseed.w + vec3(0.0, v * hgt, 0.0);
              p.xz += (windDir * (0.15 + wind * 0.9) + vec2(sin(time * 2.3 + fseed.z * 9.0), cos(time * 1.9 + fseed.z * 7.0)) * 0.08) * v * v * hgt;
              vUv = uv;
              vS = fseed.z;
              gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
            }`,
          fragmentShader: `
            uniform float time, k;
            varying vec2 vUv;
            varying float vS;
            float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float fn(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + vec2(1.0, 1.0)), f.x), f.y);
            }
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
        const flames = new THREE.Mesh(fg, flameMat);
        flames.frustumCulled = false;
        flames.renderOrder = 9;
        flames.userData.keep = true;
        R.add(flames);
        // Embers spiralling up.
        const EM = 70;
        const eg = new THREE.BufferGeometry();
        const ep = new Float32Array(EM * 3);
        for (let i = 0; i < EM; i++) ep.set([fr(), fr(), fr()], i * 3);
        eg.setAttribute("position", new THREE.BufferAttribute(ep, 3));
        const emberMat = new THREE.ShaderMaterial({
          uniforms: fU,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader: `
            uniform float time, k, wind;
            uniform vec2 windDir;
            varying float vA;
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
          fragmentShader: `
            varying float vA;
            void main() {
              float r = length(gl_PointCoord - 0.5);
              gl_FragColor = vec4(vec3(1.0, 0.55, 0.15) * smoothstep(0.5, 0.0, r) * vA * 1.8, 1.0);
            }`,
        });
        const embers = new THREE.Points(eg, emberMat);
        embers.frustumCulled = false;
        embers.renderOrder = 9;
        embers.userData.keep = true;
        R.add(embers);
        const light = new THREE.PointLight(0xff8a3c, 0, 11, 1.6);
        light.position.set(FIRE.x, 1.1, FIRE.z);
        R.add(light);
        return {
          update(t, lampK, rain) {
            const k = clamp(lampK * 1.3, 0, 1) * (1 - rain * 0.45);
            FIRE.k = k;
            fU.k.value = k;
            const flick = 0.75 + 0.15 * Math.sin(t * 13.1) + 0.1 * Math.sin(t * 23.7 + 1.3) + 0.08 * Math.sin(t * 7.3);
            light.intensity = 9 * k * flick;
            coalMat.emissiveIntensity = (0.6 + 0.4 * Math.sin(t * 1.7)) * 0.75 * k;
            logMat.emissiveIntensity = 0.1 * k * flick;
            flames.visible = embers.visible = k > 0.01;
          },
        };
      })();

      // A low stone parapet along the cliff edge, and a fence of posts
      // further along, where the shelf runs out.
      const parapet = (xa, za, xb, zb, solid) => {
        const len = Math.hypot(xb - xa, zb - za);
        const ang = -Math.atan2(zb - za, xb - xa);
        if (solid) {
          // Down into the ground 1.6 m, so it doesn't hang off the cliff
          // edge where the land falls away under its outer half.
          const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.4, 0.4), M.concrete);
          m.position.set((xa + xb) / 2, -0.4, (za + zb) / 2);
          m.rotation.y = ang;
          m.castShadow = m.receiveShadow = true;
          R.add(m);
        } else {
          // Posts with two rails between them, following the ground (they
          // were bare posts, like stray sticks).
          let prev = null;
          for (let s = 0; s <= len + 0.01; s += 2.5) {
            const px = xa + ((xb - xa) * s) / len;
            const pz = za + ((zb - za) * s) / len;
            const py = TER.height(px, pz);
            slab(px - 0.05, px + 0.05, py - 0.3, py + 1.05, pz - 0.05, pz + 0.05, M.steel);
            if (prev) {
              for (const hy of [0.5, 0.98]) {
                const a = new THREE.Vector3(prev.x, prev.y + hy, prev.z);
                const b = new THREE.Vector3(px, py + hy, pz);
                const rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, a.distanceTo(b)), M.steel);
                rail.position.copy(a).add(b).multiplyScalar(0.5);
                rail.lookAt(b);
                rail.castShadow = true;
                R.add(rail);
              }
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
      // (Steven: "multi-level, accessible from multiple levels, at different
      // entrances".) A footbridge from the east hillside lands on the east
      // wing's green roof; from there you look into the hall at eye level
      // through the clerestory. Stairs climb to the main roof, a glass
      // catwalk crosses over the skylight ridge, stairs drop to the west
      // wing's roof, and a lookout juts out over the cliff, higher than the
      // deck. Floors up here are SURF (picked by your height, see floor());
      // their rails are walls that only block at their own level.
      const SURF = [];
      const ROOF = WH + 0.33; // the wing roofs' walking height
      const ROOF2 = RH; // the hall roof
      const CAT = { y: RH + 1.3, z0: 26.6, z1: 28.6, x: 3.6, foot: 5.2 };
      const STAIR = { x0: 7.45, x1: 8.85, z0: 36, z1: 44, land: 45.6 };
      const BRIDGE = { z0: 28.4, z1: 30.4, x0: WING + WT + 0.55, x1: 31 };
      const LOOK = { x0: -21.5, x1: -(WING + WT + 0.55), z0: 27.5, z1: 34.5 };
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xffb877 });
      // Glass balustrade with a steel cap and a warm strip under it; it
      // blocks walking between yLo and yHi.
      const balu = (xa, za, xb, zb, y0, yLo = y0 - 0.5, yHi = y0 + 3) => {
        const len = Math.hypot(xb - xa, zb - za);
        const ry = -Math.atan2(zb - za, xb - xa);
        const g = new THREE.Mesh(new THREE.BoxGeometry(len, 0.98, 0.02), M.glass);
        g.position.set((xa + xb) / 2, y0 + 0.55, (za + zb) / 2);
        g.rotation.y = ry;
        R.add(g);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.05, 0.08), M.steel);
        cap.position.set((xa + xb) / 2, y0 + 1.08, (za + zb) / 2);
        cap.rotation.y = ry;
        cap.castShadow = true;
        R.add(cap);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.015, 0.03), stripMat);
        strip.position.set((xa + xb) / 2, y0 + 1.045, (za + zb) / 2);
        strip.rotation.y = ry;
        R.add(strip);
        walls.push([xa, za, xb, zb, yLo, yHi]);
      };
      // Open-riser timber steps from height ya to yb. They run along z
      // (from za to zb, between x0 and x1), or along x if alongX.
      const steps = (x0, x1, za, zb, ya, yb, alongX = false) => {
        const n = Math.max(2, Math.round(Math.abs(yb - ya) / 0.18));
        for (let i = 0; i < n; i++) {
          const y = ya + ((yb - ya) * (i + 1)) / n;
          const a = za + ((zb - za) * i) / n;
          const b = za + ((zb - za) * (i + 1)) / n;
          if (alongX) slab(Math.min(a, b), Math.max(a, b), y - 0.07, y, x0, x1, M.glulam);
          else slab(x0, x1, y - 0.07, y, Math.min(a, b), Math.max(a, b), M.glulam);
        }
      };
      for (const side of [-1, 1]) {
        const xs = (a, b) => [Math.min(side * a, side * b), Math.max(side * a, side * b)];
        const edge = side * (WING + WT + 0.55);
        // The wing roof: a timber boardwalk down the green roof.
        const [bw0, bw1] = xs(9.3, 11.9);
        slab(bw0, bw1, ROOF - 0.02, ROOF + 0.03, WZ0 - 0.6, WZ1 + 0.6, M.deck);
        SURF.push((x, z) => (side * x > W + WT - 0.05 && side * x < WING + WT + 0.6 && z > WZ0 - WT - 0.7 && z < WZ1 + WT + 0.7 ? ROOF : null));
        // Its rails: the outer edge (open where the bridge or the lookout
        // meets it), and both ends.
        const gap = side > 0 ? [BRIDGE.z0, BRIDGE.z1] : [LOOK.z0, LOOK.z1];
        balu(edge, WZ0 - WT - 0.6, edge, gap[0], ROOF);
        balu(edge, gap[1], edge, WZ1 + WT + 0.6, ROOF);
        balu(side * (W + WT), WZ0 - WT - 0.6, edge, WZ0 - WT - 0.6, ROOF);
        balu(side * (W + WT), WZ1 + WT + 0.6, edge, WZ1 + WT + 0.6, ROOF);
        // Stairs up to the hall roof, along the hall's side.
        const [sx0, sx1] = xs(STAIR.x0, STAIR.x1);
        steps(sx0, sx1, STAIR.z0, STAIR.z1, ROOF, ROOF2);
        const run = Math.hypot(STAIR.z1 - STAIR.z0, ROOF2 - ROOF);
        for (const sxx of [sx0 + 0.12, sx1 - 0.12]) {
          const str = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, run), M.steel);
          str.position.set(sxx, (ROOF + ROOF2) / 2 - 0.2, (STAIR.z0 + STAIR.z1) / 2);
          str.rotation.x = -Math.atan2(ROOF2 - ROOF, STAIR.z1 - STAIR.z0);
          str.castShadow = true;
          R.add(str);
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
        // The hall roof's edge rail, open at the stair's landing.
        const rx = side * (W + WT + 0.95);
        balu(rx, Z0 - WT - 1.15, rx, STAIR.z1, ROOF2, ROOF2 - 0.4);
        balu(rx, STAIR.land, rx, LEN + WT + 0.95, ROOF2, ROOF2 - 0.4);
        // Keep off the skylight glass, except over the catwalk.
        const kx = side * (SKY_X + 0.15);
        walls.push([kx, SKY_Z0 - 0.15, kx, CAT.z0, ROOF2 - 0.4, CAT.y - 0.25], [kx, CAT.z1, kx, SKY_Z1 + 0.15, ROOF2 - 0.4, CAT.y - 0.25]);
        // The catwalk's steps up from the roof.
        steps(CAT.z0, CAT.z1, side * CAT.foot, side * CAT.x, ROOF2, CAT.y, true);
      }
      SURF.push((x, z) => (Math.abs(x) < W + WT + 1 && z > Z0 - WT - 1.2 && z < LEN + WT + 1 ? ROOF2 : null));
      for (const zz of [Z0 - WT - 1.15, LEN + WT + 0.95]) balu(-(W + WT + 0.95), zz, W + WT + 0.95, zz, ROOF2, ROOF2 - 0.4);
      walls.push([-SKY_X - 0.15, SKY_Z0 - 0.15, SKY_X + 0.15, SKY_Z0 - 0.15, ROOF2 - 0.4, CAT.y - 0.25], [-SKY_X - 0.15, SKY_Z1 + 0.15, SKY_X + 0.15, SKY_Z1 + 0.15, ROOF2 - 0.4, CAT.y - 0.25]);
      // The catwalk: a glass floor in a steel frame, over the ridge.
      {
        const glassFloor = M.glass.clone();
        glassFloor.opacity = 0.22;
        glassFloor.side = THREE.DoubleSide;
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
      // The footbridge from the east hillside, sloping up to the roof.
      {
        const yA = ROOF;
        const yB = TER.height(BRIDGE.x1, (BRIDGE.z0 + BRIDGE.z1) / 2);
        const hAt = (x) => lerp(yA, yB, clamp((x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0), 0, 1));
        const len = Math.hypot(BRIDGE.x1 - BRIDGE.x0, yB - yA);
        const tilt = Math.atan2(yB - yA, BRIDGE.x1 - BRIDGE.x0);
        const zc = (BRIDGE.z0 + BRIDGE.z1) / 2;
        const seg = (xa, xb) => Math.hypot(xb - xa, hAt(xb) - hAt(xa));
        const deckG = new THREE.BoxGeometry(len, 0.08, BRIDGE.z1 - BRIDGE.z0);
        scaleUV(deckG, len / 2, 1);
        const deckM = new THREE.Mesh(deckG, M.deck);
        deckM.position.set((BRIDGE.x0 + BRIDGE.x1) / 2, (yA + yB) / 2 - 0.02, zc);
        deckM.rotation.z = tilt;
        deckM.castShadow = deckM.receiveShadow = true;
        R.add(deckM);
        for (const zz of [BRIDGE.z0 + 0.05, BRIDGE.z1 - 0.05]) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.12), M.glulam);
          beam.position.set((BRIDGE.x0 + BRIDGE.x1) / 2, (yA + yB) / 2 - 0.25, zz);
          beam.rotation.z = tilt;
          beam.castShadow = true;
          R.add(beam);
        }
        // Legs down to the ground.
        for (let x = BRIDGE.x0 + 4; x < BRIDGE.x1 - 2; x += 5.5) {
          const top = hAt(x) - 0.45;
          const g = TER.height(x, zc);
          if (top - g > 0.4) for (const zz of [BRIDGE.z0 + 0.2, BRIDGE.z1 - 0.2]) slab(x - 0.09, x + 0.09, g - 0.3, top, zz - 0.09, zz + 0.09, M.steel);
        }
        // Rails in short lengths, each blocking only at the bridge's own
        // height there (so you can still walk under it).
        const N = 8;
        for (let i = 0; i < N; i++) {
          const xa = lerp(BRIDGE.x0, BRIDGE.x1, i / N);
          const xb = lerp(BRIDGE.x0, BRIDGE.x1, (i + 1) / N);
          const ym = hAt((xa + xb) / 2);
          for (const zz of [BRIDGE.z0, BRIDGE.z1]) {
            slab(xa - 0.03, xa + 0.03, hAt(xa), hAt(xa) + 1.08, zz - 0.03, zz + 0.03, M.steel);
            const parts = [[M.steel, 0.05, 0.07, 1.08], [stripMat, 0.015, 0.03, 1.05], [M.steel, 0.012, 0.012, 0.7], [M.steel, 0.012, 0.012, 0.35]];
            for (const [mat, hh, dd, yy] of parts) {
              const m = new THREE.Mesh(new THREE.BoxGeometry(seg(xa, xb) + (mat === M.steel && hh > 0.04 ? 0.04 : 0), hh, dd), mat);
              m.position.set((xa + xb) / 2, ym + yy, zz);
              m.rotation.z = tilt;
              R.add(m);
            }
            walls.push([xa, zz, xb, zz, ym - 0.7, ym + 3]);
          }
        }
        SURF.push((x, z) => (x > BRIDGE.x0 - 0.05 && x < BRIDGE.x1 && z > BRIDGE.z0 && z < BRIDGE.z1 ? hAt(x) : null));
      }
      // The lookout: a concrete slab out over the cliff from the west roof.
      {
        slab(LOOK.x0, LOOK.x1, ROOF - 0.5, ROOF - 0.02, LOOK.z0, LOOK.z1, M.concrete);
        const g = new THREE.PlaneGeometry(LOOK.x1 - LOOK.x0, LOOK.z1 - LOOK.z0);
        g.rotateX(-Math.PI / 2);
        scaleUV(g, (LOOK.x1 - LOOK.x0) / 2, (LOOK.z1 - LOOK.z0) / 2);
        const top = new THREE.Mesh(g, M.deck);
        top.position.set((LOOK.x0 + LOOK.x1) / 2, ROOF + 0.005, (LOOK.z0 + LOOK.z1) / 2);
        top.receiveShadow = true;
        R.add(top);
        balu(LOOK.x0, LOOK.z0, LOOK.x0, LOOK.z1, ROOF);
        balu(LOOK.x0, LOOK.z0, LOOK.x1, LOOK.z0, ROOF);
        balu(LOOK.x0, LOOK.z1, LOOK.x1, LOOK.z1, ROOF);
        for (const z of [LOOK.z0 + 0.7, LOOK.z1 - 0.7]) {
          // braced back to the rock face above the cliff gallery's front
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.24, 8.1, 0.24), M.steel);
          strut.position.set(-17.45, 1.65, z);
          strut.rotation.z = 0.855;
          strut.castShadow = true;
          R.add(strut);
        }
        outBench(-19.6, -18.9, ROOF, LOOK.z0 + 1.2, LOOK.z1 - 1.2);
        SURF.push((x, z) => (x > LOOK.x0 && x < LOOK.x1 + 0.1 && z > LOOK.z0 && z < LOOK.z1 ? ROOF : null));
      }

      // You can wander about 130 m from the building.
      {
        const N = 40;
        const cx = 6;
        const cz = 24;
        const rr = 130;
        for (let i = 0; i < N; i++) {
          const a0 = (i / N) * Math.PI * 2;
          const a1 = ((i + 1) / N) * Math.PI * 2;
          walls.push([cx + Math.cos(a0) * rr, cz + Math.sin(a0) * rr, cx + Math.cos(a1) * rr, cz + Math.sin(a1) * rr]);
        }
      }

      // ---------- The entrance wall: the site window and the dashboard ----------
      SITE.attach(R, Z0);
      DASH.attach(R, Z0);

      // ---------- Doors to the rooms ----------
      const leaks = [];
      const lobbyTone = new THREE.Color(0xd9d4cb);
      for (const slot of SLOTS) {
        const def = ROOMS[slot.room];
        if (!def) continue;
        const d = slot.dir;
        const t = new THREE.Vector3(d.z, 0, -d.x);
        const turn = Math.atan2(d.x, d.z);
        // Oak casings, warmer against the plaster than the thin black ones.
        const frame = doorFrame(0xa9825a, DOOR_HALF, DOOR_H, 0.34, 0.09);
        frame.position.copy(slot.base);
        frame.rotation.y = turn + Math.PI;
        R.add(frame);
        const plate = labelMesh([def.name], "ink", 1.5);
        plate.position.copy(slot.base).addScaledVector(d, -0.02).setY(DOOR_H + 0.55);
        plate.rotation.y = turn + Math.PI;
        R.add(plate);
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.05), new THREE.MeshBasicMaterial({ color: def.color }));
        stripe.scale.set(0.25, 0.6, 1);
        stripe.position.copy(slot.base).addScaledVector(d, -0.021).setY(DOOR_H + 0.2);
        stripe.rotation.y = turn + Math.PI;
        R.add(stripe);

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
            c.copy(lobbyTone).lerp(room.clone().multiplyScalar(0.45), smooth(k, 0.1, 1) * 0.85);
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
        scaleUV(vfloorGeo, (CW * 2) / 3.2, L / 3.2);
        const vfloor = new THREE.Mesh(vfloorGeo, floorMat);
        vfloor.position.set(0, 0.001, L / 2);
        const vceilGeo = new THREE.PlaneGeometry(CW * 2, L);
        vceilGeo.rotateX(Math.PI / 2);
        const vceil = new THREE.Mesh(vceilGeo, M.ceiling);
        vceil.position.set(0, CH, L / 2);
        vestibule.add(vfloor, vceil);
        for (const s of [-1, 1]) {
          const stub = new THREE.Mesh(new THREE.PlaneGeometry(CW - DOOR_HALF, CH), vmat);
          stub.position.set(s * (CW + DOOR_HALF) / 2, CH / 2, 0.001);
          vestibule.add(stub);
        }
        const endWall = wallFaces(CW * 2, CH, new THREE.MeshStandardMaterial({ color: room.clone().multiplyScalar(0.3).lerp(lobbyTone, 0.2), roughness: 0.95 }), { x: 0, half: DOOR_HALF, h: DOOR_H }, null);
        endWall.position.set(0, 0, L);
        endWall.rotation.y = Math.PI;
        vestibule.add(endWall);
        const endFrame = doorFrame(def.frame ?? 0x2b2119);
        endFrame.position.set(0, 0, L - 0.05);
        endFrame.rotation.y = Math.PI;
        vestibule.add(endFrame);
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
        const doorLight = new THREE.RectAreaLight(room, 1.4, DOOR_HALF * 2, DOOR_H);
        doorLight.position.copy(slot.base).addScaledVector(d, 0.15).setY(DOOR_H / 2);
        doorLight.lookAt(slot.base.clone().addScaledVector(d, -1).setY(DOOR_H / 2));
        R.add(doorLight);
        leaks.push({ slot, spill, card, base: spill.material.color.clone(), style: def.leakStyle, light: doorLight, power: doorLight.intensity });
        const atp = (along, across) => slot.base.clone().addScaledVector(d, along).addScaledVector(t, across);
        for (const s of [-1, 1]) {
          const p0 = atp(0, s * CW);
          const p1 = atp(L, s * CW);
          const q = atp(L, s * DOOR_HALF);
          const r = atp(0, s * DOOR_HALF);
          walls.push([p0.x, p0.z, p1.x, p1.z], [p1.x, p1.z, q.x, q.z], [r.x, r.z, p0.x, p0.z]);
        }
      }

      // ---------- The main doors outside ----------
      {
        const DW = MAIN_DOOR.half * 2;
        const DH = MAIN_DOOR.h;
        const zf = LEN - 0.02;
        const day = 0xdfe9f2;
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(DW + 0.1, DH + 0.05), new THREE.MeshBasicMaterial({ color: day, toneMapped: false, fog: false }));
        glow.position.set(0, DH / 2, LEN + WT + 0.05);
        glow.rotation.y = Math.PI;
        R.add(glow);
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b1814, roughness: 0.75, metalness: 0.15 });
        const barMat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.35, metalness: 0.8 });
        const gap = 0.012;
        const lw = DW / 2 - gap;
        MAIN_DOOR.leaves = [-1, 1].map((s) => {
          const hinge = new THREE.Group();
          hinge.userData.keep = true;
          hinge.position.set(s * DW / 2, 0, zf - 0.04);
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(lw, DH - 0.06, 0.06), leafMat);
          leaf.position.set(-s * lw / 2, (DH - 0.06) / 2 + 0.035, 0);
          leaf.castShadow = true;
          hinge.add(leaf);
          const bx = -s * (lw - 0.16);
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 10), barMat);
          bar.position.set(bx, 1.15, -0.07);
          hinge.add(bar);
          R.add(hinge);
          return { hinge, s };
        });
        const surMat = M.steel;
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
        // The doorway's depth through the wall.
        slab(-DW / 2 - 0.01, DW / 2 + 0.01, DH, DH + 0.01, LEN, LEN + WT, M.concrete);
        for (const s of [-1, 1]) slab(s * DW / 2 - 0.01, s * DW / 2 + 0.01, 0, DH, LEN, LEN + WT, M.concrete);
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
        const plate = labelMesh(["Outside"], "ink", 1.5);
        plate.position.set(0, DH + T + 0.36, LEN - 0.03);
        plate.rotation.y = Math.PI;
        R.add(plate);
      }

      // ---------- Photos and empty frames ----------
      // An empty frame: a pale mount with a fine line round where the
      // photo will go.
      const emptyTex = canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = "#e9e5dc";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(60,55,48,0.35)";
        g.lineWidth = 2;
        g.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8);
      }, { repeat: false });
      const emptyMat = new THREE.MeshStandardMaterial({ map: emptyTex, roughness: 0.95 });
      const emptyFrame = (w, h) => {
        const g = new THREE.Group();
        const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.045), mat(0x141414));
        f.castShadow = true;
        g.add(f);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), emptyMat);
        m.position.z = 0.0235;
        g.add(m);
        return g;
      };
      const pools = [];
      const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffd9a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.9 });
      // Hang a group of photos centred at `at` (on the wall, facing `ry`).
      function hangGroup(items, at, ry, room) {
        const n = items.length;
        const long = n === 1 ? 2.3 : n === 2 ? 1.55 : 1.15;
        const sizes = items.map((it) => {
          if (it.startsWith("?")) return it === "?tall" ? [long * 0.67, long] : [long, long * 0.67];
          const P = PHOTO[it];
          if (!P) return [long, long * 0.67];
          return P.w >= P.h ? [long, (long * P.h) / P.w] : [(long * P.w) / P.h, long];
        });
        const gap = n === 1 ? 0 : 0.55;
        let total = sizes.reduce((s, [w]) => s + w, 0) + gap * (n - 1);
        const k = Math.min(1, (room - 1.4) / total);
        total *= k;
        const grp = new THREE.Group();
        let x = -total / 2;
        items.forEach((it, i) => {
          const [w, h] = sizes[i].map((v) => v * k);
          const cx = x + w / 2;
          x += w + gap * k;
          let piece;
          if (it.startsWith("?") || !PHOTO[it]) piece = emptyFrame(w, h);
          else piece = photoPiece(R, it, { long: Math.max(w, h), frame: 0x141414, border: 0.03, label: "card", labelSide: n === 1 ? 1 : 0, labelWidth: 0.3, matte: { size: 0.09 * Math.max(w, h), color: 0xf3f1eb } });
          piece.position.set(cx, 1.62, 0.03);
          grp.add(piece);
          // A brass picture light over it, and the pool of light it throws.
          const lampY = 1.62 + h / 2 + (it.startsWith("?") ? 0.1 : 0.09 * Math.max(w, h) + 0.1) + 0.12;
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.min(0.9, w * 0.6), 8), brass);
          bar.rotation.z = Math.PI / 2;
          bar.position.set(cx, lampY, 0.2);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.2), brass);
          arm.position.set(cx, lampY, 0.1);
          grp.add(bar, arm);
          const pool = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.4, h + 1.8), poolMat);
          pool.position.set(cx, 1.62 + 0.15, 0.012);
          grp.add(pool);
          pools.push(pool);
        });
        grp.position.copy(at);
        grp.rotation.y = ry;
        R.add(grp);
      }
      for (const side of [-1, 1]) {
        const list = HANG[side < 0 ? "west" : "east"].slice();
        const doorsHere = SLOTS.filter((sl) => sl.dir.x === side && ROOMS[sl.room]).map((sl) => sl.base.z).sort((p, q) => p - q);
        const bays = [];
        let z = doorsHere[0] + DOOR_HALF;
        for (const dz of doorsHere.slice(1)) { bays.push([z, dz - DOOR_HALF]); z = dz + DOOR_HALF; }
        bays.push([z, LEN]);
        for (const [b0, b1] of bays) {
          const len = b1 - b0;
          const groups = len > 9 ? 2 : 1;
          for (let gi = 0; gi < groups; gi++) {
            const items = list.shift() ?? ["?"];
            const c0 = b0 + (len * gi) / groups;
            const c1 = b0 + (len * (gi + 1)) / groups;
            hangGroup(items, new THREE.Vector3(side * (W - 0.005), 0, (c0 + c1) / 2), -side * Math.PI / 2, c1 - c0);
          }
        }
      }
      if (MAIN) {
        const room = W - MAIN_DOOR.half - 0.4;
        HANG.far.forEach((items, i) => hangGroup(items, new THREE.Vector3((i ? 1 : -1) * (MAIN_DOOR.half + 0.4 + room / 2), 0, LEN - 0.005), Math.PI, room));
      }

      // ---------- The lower level: a gallery in the cliff ----------
      // A stair drops from the deck's north corner down the cliff face to a
      // terrace hung 6 m below, and from the terrace a glass front opens
      // into a long low gallery cut into the rock under the west wing:
      // photos and empty frames on the back wall, the valley through the
      // glass. (The land is cut away for it: TER's notch.)
      {
        const L = LOWER;
        const Y = L.y;
        const CEIL = Y + 3.6;
        const rampRail = (xa, za, xb, zb, ya, yb, n, block = 2.2) => {
          for (let i = 0; i < n; i++) {
            const k0 = i / n;
            const k1 = (i + 1) / n;
            const pa = [lerp(xa, xb, k0), lerp(za, zb, k0), lerp(ya, yb, k0)];
            const pb = [lerp(xa, xb, k1), lerp(za, zb, k1), lerp(ya, yb, k1)];
            const run = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
            const len = Math.hypot(run, pb[2] - pa[2]);
            const ym = (pa[2] + pb[2]) / 2;
            const ry = -Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
            const tilt = Math.atan2(pb[2] - pa[2], run);
            slab(pa[0] - 0.03, pa[0] + 0.03, pa[2], pa[2] + 1.08, pa[1] - 0.03, pa[1] + 0.03, M.steel);
            for (const [m, hh, dd, yy] of [[M.steel, 0.05, 0.07, 1.08], [stripMat, 0.015, 0.03, 1.05], [M.glass, 0.95, 0.02, 0.55]]) {
              const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, hh, dd), m);
              mesh.position.set((pa[0] + pb[0]) / 2, ym + yy, (pa[1] + pb[1]) / 2);
              mesh.rotation.set(0, ry, tilt, "YXZ");
              R.add(mesh);
            }
            walls.push([pa[0], pa[1], pb[0], pb[1], ym - block, ym + 3]);
          }
        };
        // The stair down from the deck.
        const S = L.stair;
        steps(S.x0, S.x1, S.z0, S.z1, 0, Y);
        const sRun = Math.hypot(S.z1 - S.z0, Y);
        for (const sx of [S.x0 + 0.12, S.x1 - 0.12]) {
          const str = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, sRun), M.steel);
          str.position.set(sx, Y / 2 - 0.25, (S.z0 + S.z1) / 2);
          str.rotation.x = Math.atan2(-Y, S.z1 - S.z0);
          str.castShadow = true;
          R.add(str);
        }
        rampRail(S.x0, S.z0, S.x0, S.z1, 0, Y, 7);
        rampRail(S.x1, S.z0, S.x1, S.z1, 0, Y, 7);
        // Under the low end of the stair you can't stand up: closed off.
        const zLow = S.z0 + (S.z1 - S.z0) * (3.8 / -Y);
        walls.push([S.x0, zLow, S.x1, zLow, Y - 0.5, Y + 1]);
        SURF.push((x, z) => (x > S.x0 - 0.05 && x < S.x1 + 0.05 && z > S.z0 && z < S.z1 ? (Y * (z - S.z0)) / (S.z1 - S.z0) : null));
        // The terrace: a slab hung off the rock on raking struts.
        const T = L.terrace;
        slab(T.x0, T.x1, Y - 0.5, Y - 0.02, T.z0, T.z1, M.concrete);
        {
          const g = new THREE.PlaneGeometry(T.x1 - T.x0, T.z1 - T.z0);
          g.rotateX(-Math.PI / 2);
          scaleUV(g, (T.x1 - T.x0) / 2, (T.z1 - T.z0) / 2);
          const top = new THREE.Mesh(g, M.deck);
          top.position.set((T.x0 + T.x1) / 2, Y + 0.005, (T.z0 + T.z1) / 2);
          top.receiveShadow = true;
          R.add(top);
        }
        balu(T.x0, T.z0, T.x0, T.z1, Y);
        balu(T.x0, T.z0, S.x0, T.z0, Y);
        balu(S.x1, T.z0, T.x1, T.z0, Y);
        walls.push([S.x0, T.z0, S.x1, T.z0, Y - 0.5, Y + 2]); // under the stair's foot of the rail
        balu(T.x0, T.z1, T.x1, T.z1, Y);
        for (let z = T.z0 + 1.5; z < T.z1; z += 6.5) {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9.8, 0.22), M.steel);
          strut.position.set(-19.15, Y - 5, z);
          strut.rotation.z = 0.39;
          strut.castShadow = true;
          R.add(strut);
        }
        outBench(-20.6, -19.9, Y, 26, 33); // a bench at the edge
        SURF.push((x, z) => (x > T.x0 && x < T.x1 + 0.05 && z > T.z0 && z < T.z1 ? Y : null));
        // Rock-cut ends: concrete walls up from the terrace to the shelf.
        const G = L.gallery;
        slab(G.x0 - 0.15, G.x0 + 0.15, Y, 0.02, T.z0, G.z0, M.concrete);
        slab(G.x0 - 0.15, G.x0 + 0.15, Y, 0.02, G.z1, T.z1, M.concrete);
        walls.push([G.x0 - 0.15, T.z0, G.x0 - 0.15, G.z0, Y - 0.5, Y + 3], [G.x0 - 0.15, G.z1, G.x0 - 0.15, T.z1, Y - 0.5, Y + 3]);
        for (const zz of [T.z0, T.z1]) slab(L.notchX - 0.1, G.x0, Y, 0.02, zz - 0.15, zz + 0.15, M.concrete);
        // The gallery: floor, ceiling, back wall, ends.
        {
          const g = new THREE.PlaneGeometry(G.x1 - G.x0, G.z1 - G.z0);
          g.rotateX(-Math.PI / 2);
          scaleUV(g, (G.x1 - G.x0) / 3.2, (G.z1 - G.z0) / 3.2);
          const f = new THREE.Mesh(g, floorMat);
          f.position.set((G.x0 + G.x1) / 2, Y + 0.003, (G.z0 + G.z1) / 2);
          f.receiveShadow = true;
          R.add(f);
        }
        slab(G.x0 - 0.15, G.x1 + 0.3, CEIL, -0.33, G.z0 - 0.3, G.z1 + 0.3, M.concrete);
        const ceilLow = M.ceiling.clone();
        ceilLow.emissive = new THREE.Color(0x4a4238);
        panel(G.x1 - G.x0, G.z1 - G.z0, ceilLow, (G.x0 + G.x1) / 2, CEIL - 0.005, (G.z0 + G.z1) / 2, 0, Math.PI / 2);
        panel(G.z1 - G.z0, CEIL - Y, M.plaster, G.x1, (Y + CEIL) / 2, (G.z0 + G.z1) / 2, -Math.PI / 2, 0, 3);
        panel(G.x1 - G.x0, CEIL - Y, M.plaster, (G.x0 + G.x1) / 2, (Y + CEIL) / 2, G.z0, 0, 0, 3);
        // The far end is the cliff itself, left raw: faceted rock bulging
        // into the room, flush with the walls at its edges.
        {
          const wx = G.x1 - G.x0;
          const wy = CEIL - Y;
          const g = new THREE.PlaneGeometry(wx, wy, 14, 6);
          const pos = g.attributes.position;
          const col = new Float32Array(pos.count * 3);
          const rr = rng(733);
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const edge = Math.min(wx / 2 - Math.abs(x), wy / 2 - Math.abs(y));
            const taper = clamp(edge / 0.9, 0, 1);
            const n = TER.fbm(x * 0.45 + 3, y * 0.6 + 11, 3);
            pos.setX(i, x + (rr() - 0.5) * 0.18 * taper);
            pos.setY(i, y + (rr() - 0.5) * 0.18 * taper);
            const depth = (0.1 + n * 0.8 + rr() * 0.2) * taper;
            pos.setZ(i, depth);
            // darker in the hollows, warmer on the faces that stand out
            const v = 0.14 + depth * 0.26 + rr() * 0.06;
            col.set([v * 1.12, v * 0.92, v * 0.74], i * 3);
          }
          g.setAttribute("color", new THREE.BufferAttribute(col, 3));
          const rock = new THREE.Mesh(g.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }));
          rock.geometry.computeVertexNormals();
          rock.position.set((G.x0 + G.x1) / 2, (Y + CEIL) / 2, G.z1);
          rock.rotation.y = Math.PI;
          rock.castShadow = rock.receiveShadow = true;
          R.add(rock);
          walls.push([G.x0, G.z1 - 0.75, G.x1, G.z1 - 0.75, Y - 0.5, Y + 3]);
        }
        // A timber slat ceiling, the battens running out toward the view.
        for (let z = G.z0 + 0.2; z < G.z1 - 0.1; z += 0.26) slab(G.x0 + 0.05, G.x1 - 0.05, CEIL - 0.13, CEIL - 0.01, z - 0.03, z + 0.03, M.glulam);
        slab(G.x1, G.x1 + 0.3, Y, CEIL, G.z0 - 0.3, G.z1 + 0.3, M.concrete);
        slab(G.x0, G.x1, Y, CEIL, G.z0 - 0.3, G.z0, M.concrete);
        slab(G.x0, G.x1, Y, CEIL, G.z1, G.z1 + 0.3, M.concrete);
        walls.push([G.x1, G.z0, G.x1, G.z1, Y - 0.5, Y + 3], [G.x0, G.z0, G.x1, G.z0, Y - 0.5, Y + 3], [G.x0, G.z1, G.x1, G.z1, Y - 0.5, Y + 3]);
        // The glass front, a wide sliding door in the middle, a lintel above.
        const D0 = (G.z0 + G.z1) / 2 - 1.6;
        const D1 = (G.z0 + G.z1) / 2 + 1.6;
        slab(G.x0 - 0.01, G.x0 + 0.01, Y, CEIL, G.z0, D0, M.glass);
        slab(G.x0 - 0.01, G.x0 + 0.01, Y, CEIL, D1, G.z1, M.glass);
        slab(G.x0 - 0.01, G.x0 + 0.01, Y + 2.7, CEIL, D0, D1, M.glass);
        for (let k = 0; k <= 8; k++) {
          const mz = G.z0 + ((G.z1 - G.z0) * k) / 8;
          if (mz > D0 + 0.1 && mz < D1 - 0.1) continue;
          slab(G.x0 - 0.06, G.x0 + 0.06, Y, CEIL, mz - 0.05, mz + 0.05, M.steel);
        }
        for (const dz of [D0, D1]) slab(G.x0 - 0.06, G.x0 + 0.06, Y, CEIL, dz - 0.05, dz + 0.05, M.steel);
        slab(G.x0 - 0.06, G.x0 + 0.06, Y + 2.65, Y + 2.75, D0, D1, M.steel);
        slab(G.x0 - 0.3, G.x0 + 0.05, CEIL, 0.02, G.z0 - 0.3, G.z1 + 0.3, M.concrete);
        walls.push([G.x0, G.z0, G.x0, D0, Y - 0.5, Y + 3], [G.x0, D1, G.x0, G.z1, Y - 0.5, Y + 3]);
        SURF.push((x, z) => (x >= G.x0 - 0.05 && x < G.x1 && z > G.z0 && z < G.z1 ? Y : null));
        // The shelf above it stays where it was (you walk over the gallery).
        SURF.push((x, z) => (x > G.x0 - 0.3 && x < G.x1 + 0.5 && z > T.z0 - 0.5 && z < T.z1 + 0.5 && !inBuilding(x, z) ? 0 : null));
        // Light: a long warm wash from the ceiling, and pools by the photos.
        const wash = new THREE.RectAreaLight(0xffe2bf, 5, 1.2, G.z1 - G.z0 - 2);
        wash.position.set(G.x1 - 2.2, CEIL - 0.17, (G.z0 + G.z1) / 2);
        wash.rotation.x = -Math.PI / 2;
        R.add(wash);
        slab(G.x1 - 2.3, G.x1 - 2.1, CEIL - 0.16, CEIL - 0.13, G.z0 + 1, G.z1 - 1, new THREE.MeshBasicMaterial({ color: 0xfff1de }));
        // The back wall: photos and empty frames, three bays.
        const used = new Set([...HANG.west, ...HANG.east, ...HANG.far].flat());
        const spare = PHOTOS.map((p) => p.stem).filter((s) => !used.has(s));
        const lower = [[spare[0] ?? "?"], ["?", spare[1] ?? "?"], ["?tall"]];
        const bay = (G.z1 - G.z0) / lower.length;
        lower.forEach((items, i) => hangGroup(items, new THREE.Vector3(G.x1 - 0.005, Y, G.z0 + bay * (i + 0.5)), -Math.PI / 2, bay));
        hangGroup(["?"], new THREE.Vector3((G.x0 + G.x1) / 2 + 1.5, Y, G.z0 + 0.005), 0, 5);
        hangGroup(["?tall"], new THREE.Vector3((G.x0 + G.x1) / 2 + 1.5, Y, G.z1 - 0.005), Math.PI, 5);
      }

      // ---------- The building lit up at night ----------
      // From outside after dark: warm scallops of uplight up the timber
      // walls, between the fins, and the clerestory glowing like a lantern.
      // (Thin additive planes just off the walls, facing out, so you never
      // see them from inside.) Faded in with the lamps.
      const scallopTex = canvasTex(128, 128, (g, w, h) => {
        const img = g.createImageData(w, h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const up = 1 - y / (h - 1); // 0 at the top, 1 at the foot
            const across = Math.exp(-((((x + 0.5) / w - 0.5) / 0.24) ** 2));
            const v = Math.pow(up, 1.8) * across * 0.9 + Math.pow(up, 9) * 0.25;
            const i = (y * w + x) * 4;
            img.data[i] = 255;
            img.data[i + 1] = 196;
            img.data[i + 2] = 140;
            img.data[i + 3] = Math.round(Math.min(1, v) * 255);
          }
        }
        g.putImageData(img, 0, 0);
      });
      const washMat = new THREE.MeshBasicMaterial({ map: scallopTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc98f, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const glowBits = [];
      const wash = (len, hgt, bay, x, y, z, ry) => {
        const g = new THREE.PlaneGeometry(len, hgt);
        scaleUV(g, len / bay, 1);
        const m = new THREE.Mesh(g, washMat);
        m.position.set(x, y + hgt / 2, z);
        m.rotation.y = ry;
        R.add(m);
        glowBits.push(m);
      };
      for (const side of [-1, 1]) {
        // The wings' timber faces, one scallop per bay between the fins.
        const nb = Math.floor((WZ1 - 0.5 - WZ0 - 1.2) / 1.75);
        wash(nb * 1.75, WH - 0.1, 1.75, side * (WING + WT + 0.25), 0.02, WZ0 + 1.2 + (nb * 1.75) / 2, side * Math.PI / 2);
        // The hall's timber above the wing roofs, lit from the roof.
        wash(WZ1 - FOYER, CL0 - WH - 0.35, 2.6, side * (W + WT + 0.02), WH + 0.33, (FOYER + WZ1) / 2, side * Math.PI / 2);
        // The clerestory, glowing from within.
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(LEN - FOYER, CL1 - CL0), lanternMat);
        pane.position.set(side * (W + WT + 0.03), (CL0 + CL1) / 2, (FOYER + LEN) / 2);
        pane.rotation.y = side * Math.PI / 2;
        R.add(pane);
        glowBits.push(pane);
      }
      // The entrance front and the far end.
      wash(W * 2 + WT * 2, RH - 0.5, 2.4, 0, 0.02, Z0 - WT - 0.03, Math.PI);
      wash(W * 2 + WT * 2, RH - 0.5, 2.4, 0, 0.02, LEN + WT + 0.03, 0);
      // The cliff gallery's lintel, lit from the terrace.
      wash(LOWER.gallery.z1 - LOWER.gallery.z0, 2.4, 2.5, LOWER.gallery.x0 - 0.33, LOWER.y + 3.6, (LOWER.gallery.z0 + LOWER.gallery.z1) / 2, -Math.PI / 2);

      // ---------- Furniture ----------
      const blockers = [];
      const benchSteel = mat(0x1a1a1a);
      // A rill: long still pools of water down the middle of the hall, in
      // dark stone, broken by gaps you can cross. The skylight shines in
      // them; the surface drifts slowly toward the far end; after dark a
      // faint light moves in the water. Benches sit beside them, facing
      // the photos.
      const RILL = { half: 0.42, curb: 0.11, top: 0.16, water: 0.115, z0: 13, z1: LEN - 4.5, gap: 2.4 };
      const rillNormal = canvasTex(128, 256, (g, w, h) => {
        // smooth tileable swells -> a normal map
        const hgt = new Float32Array(w * h);
        const r = rng(77);
        const waves = Array.from({ length: 9 }, () => [1 + Math.floor(r() * 3), 1 + Math.floor(r() * 6), r() * 6.28, 0.3 + r()]);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let v = 0;
          for (const [a, b, ph, amp] of waves) v += Math.sin((x / w) * a * 6.2832 + (y / h) * b * 6.2832 + ph) * amp;
          hgt[y * w + x] = v;
        }
        const img = g.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const at = (xx, yy) => hgt[((yy + h) % h) * w + ((xx + w) % w)];
          const nx = (at(x - 1, y) - at(x + 1, y)) * 2.2;
          const ny = (at(x, y - 1) - at(x, y + 1)) * 2.2;
          const l = Math.hypot(nx, ny, 1);
          const i = (y * w + x) * 4;
          img.data[i] = (nx / l * 0.5 + 0.5) * 255;
          img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
          img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
          img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      }, { srgb: false });
      const rillGlow = canvasTex(64, 256, (g, w, h) => {
        g.fillStyle = "#000";
        g.fillRect(0, 0, w, h);
        const r = rng(78);
        for (let i = 0; i < 26; i++) {
          const x = r() * w;
          const y = r() * h;
          const rad = 4 + r() * 16;
          for (const oy of [-h, 0, h]) {
            const grad = g.createRadialGradient(x, y + oy, 0, x, y + oy, rad);
            grad.addColorStop(0, `rgba(255,255,255,${0.35 + r() * 0.5})`);
            grad.addColorStop(1, "rgba(255,255,255,0)");
            g.fillStyle = grad;
            g.fillRect(x - rad, y + oy - rad, rad * 2, rad * 2);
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
        const len = (RILL.z1 - RILL.z0 - RILL.gap * (n - 1)) / n;
        const o = RILL.half + RILL.curb;
        for (let i = 0; i < n; i++) {
          const a = RILL.z0 + i * (len + RILL.gap);
          const b = a + len;
          slab(-o, -RILL.half, 0, RILL.top, a, b, rillStone);
          slab(RILL.half, o, 0, RILL.top, a, b, rillStone);
          slab(-RILL.half, RILL.half, 0, RILL.top, a, a + RILL.curb, rillStone);
          slab(-RILL.half, RILL.half, 0, RILL.top, b - RILL.curb, b, rillStone);
          const wgeo = new THREE.PlaneGeometry(RILL.half * 2, len - RILL.curb * 2);
          wgeo.rotateX(-Math.PI / 2);
          const water = new THREE.Mesh(wgeo, rillMat);
          water.position.set(0, RILL.water, (a + b) / 2);
          water.receiveShadow = true;
          water.userData.keep = true;
          R.add(water);
          rillPools.push(water);
          // A thin warm line of light under each lip, for night.
          for (const sx of [-1, 1]) {
            const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, len - RILL.curb * 2 - 0.1), rillLine);
            line.position.set(sx * (RILL.half - 0.012), RILL.top - 0.03, (a + b) / 2);
            line.userData.keep = true;
            R.add(line);
            glowBits.push(line);
          }
          // Its kerb blocks you (ground floor only).
          walls.push([-o, a, o, a, -0.5, 2], [-o, b, o, b, -0.5, 2], [-o, a, -o, b, -0.5, 2], [o, a, o, b, -0.5, 2]);
          // Benches beside it, facing the walls, one each side, staggered.
          for (const sx of [-1, 1]) {
            const bz = a + len * (sx < 0 ? 0.32 : 0.68);
            const bench = new THREE.Group();
            const top = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 2.0), M.glulam);
            top.position.y = 0.45;
            top.castShadow = top.receiveShadow = true;
            bench.add(top);
            for (const dz of [-0.85, 0.85]) {
              const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.05), benchSteel);
              leg.position.set(0, 0.21, dz);
              leg.castShadow = true;
              bench.add(leg);
            }
            const bx = sx * 1.75;
            bench.position.set(bx, 0, bz);
            R.add(bench);
            walls.push([bx - 0.3, bz - 1, bx - 0.3, bz + 1, -0.5, 2], [bx + 0.3, bz - 1, bx + 0.3, bz + 1, -0.5, 2], [bx - 0.3, bz - 1, bx + 0.3, bz - 1, -0.5, 2], [bx - 0.3, bz + 1, bx + 0.3, bz + 1, -0.5, 2]);
          }
        }
        rillNormal.repeat.set(0.5, (len - RILL.curb * 2) / (RILL.half * 2 * 6));
        rillGlow.repeat.copy(rillNormal.repeat);
      }
      // The front (2026-12-03, Steven: "enhance the look of the building"):
      // it was a blank concrete face with one dark slot. Now a screen of
      // timber fins stands off it, parting round the slot, which is lit
      // glass in a deep steel frame and glows warm from dusk. The forecourt
      // in front gets planted: trees in concrete planters, a bench.
      {
        const zf = Z0 - WT;
        const fx0 = -W - WT + 0.15;
        const fx1 = W + WT - 0.15;
        for (let x = fx0; x <= fx1 + 0.001; x += 0.32) {
          if (Math.abs(x) < 0.85) continue;
          slab(x - 0.04, x + 0.04, 0.25, RH - 0.25, zf - 0.22, zf, M.timber);
        }
        slab(-0.68, -0.6, 1.12, RH - 1.12, zf - 0.24, zf, M.steel);
        slab(0.6, 0.68, 1.12, RH - 1.12, zf - 0.24, zf, M.steel);
        slab(-0.68, 0.68, 1.12, 1.2, zf - 0.24, zf, M.steel);
        slab(-0.68, 0.68, RH - 1.2, RH - 1.12, zf - 0.24, zf, M.steel);
        walls.push([-W - WT, zf - 0.24, W + WT, zf - 0.24, -99, 8.3]);
        for (const [px, pz, s] of [[-7, -9.5, 0.85], [1.5, -11.2, 0.75], [10, -8.5, 0.9]]) {
          slab(px - 1, px + 1, 0, 0.55, pz - 1, pz + 1, M.concrete);
          const tree = new THREE.Mesh(broadGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
          tree.scale.setScalar(s);
          tree.position.set(px, 0.5, pz);
          tree.rotation.y = px * 1.7;
          tree.castShadow = true;
          R.add(tree);
          blockers.push({ x: px, z: pz, r: 1.25 });
        }
        outBench(-4.6, -4.1, 0, -10.6, -8);
      }

      // Two trees growing in the foyer, in big concrete planters.
      for (const [px, pz] of [[-4.3, 8.4], [4.3, 8.4]]) {
        slab(px - 0.8, px + 0.8, 0, 0.6, pz - 0.8, pz + 0.8, M.concrete);
        const tree = new THREE.Mesh(broadGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
        tree.scale.setScalar(0.62);
        tree.position.set(px, 0.55, pz);
        tree.rotation.y = px;
        tree.castShadow = true;
        R.add(tree);
        blockers.push({ x: px, z: pz, r: 1.05 });
      }

      // Sunbeams: light falling through the skylight shows in the air of the
      // hall, striped by the roof beams, with dust drifting in it (moonbeams
      // at night). Ray-marched in a box the size of the hall: each step asks
      // "can I see the sky through the skylight from here, past the beams?"
      const shaftU = {
        uL: { value: new THREE.Vector3(0, 1, 0) },
        uC: { value: new THREE.Color(0) },
        uM: { value: 1 },
        uTime: WX.U.time,
      };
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
        uniform vec3 uL;
        uniform vec3 uC;
        uniform float uTime;
        float shaftAt(vec3 p) {
          // low sun slants in through the clerestory on its side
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
            float d = abs(mod(zb - SZ0 + 1.75, 3.5) - 1.75);
            lit *= smoothstep(0.1, 0.2, d);
          }
          return max(lit, cl);
        }
        float dHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float dNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(dHash(i), dHash(i + vec3(1, 0, 0)), f.x), mix(dHash(i + vec3(0, 1, 0)), dHash(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(dHash(i + vec3(0, 0, 1)), dHash(i + vec3(1, 0, 1)), f.x), mix(dHash(i + vec3(0, 1, 1)), dHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`;
      const shaftMat = new THREE.ShaderMaterial({
        uniforms: shaftU,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        vertexShader: `
          varying vec3 vW;
          void main() {
            vec4 w = modelMatrix * vec4(position, 1.0);
            vW = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: `
          varying vec3 vW;
          ${SHAFT_DEFS}
          #define STEPS ${Q.density < 0.6 ? 14 : 30}
          void main() {
            vec3 ro = cameraPosition;
            vec3 rd = normalize(vW - ro);
            float tFar = distance(vW, ro);
            // where the ray enters the hall's box (0 if we're inside it)
            vec3 lo = vec3(-HW, 0.0, HZ0);
            vec3 hi = vec3(HW, HH, HZ1);
            vec3 inv = 1.0 / rd;
            vec3 t0 = (lo - ro) * inv;
            vec3 t1 = (hi - ro) * inv;
            vec3 tmin = min(t0, t1);
            float tNear = max(0.0, max(tmin.x, max(tmin.y, tmin.z)));
            float len = max(0.0, tFar - tNear);
            float dt = len / float(STEPS);
            // a steady 4x4 ordered offset (no sparkle from frame to frame)
            vec2 fc = mod(floor(gl_FragCoord.xy), 4.0);
            float jit = (mod(fc.x * 2.0 + fc.y * 3.0, 4.0) * 4.0 + mod(fc.x + fc.y * 2.0, 4.0)) / 16.0;
            float acc = 0.0;
            for (int i = 0; i < STEPS; i++) {
              vec3 p = ro + rd * (tNear + (float(i) + jit) * dt);
              float lit = shaftAt(p);
              if (lit > 0.0) {
                float dust = 0.55 + 0.9 * dNoise(p * 0.7 + vec3(0.0, uTime * 0.05, uTime * 0.08));
                acc += lit * dust * dt;
              }
            }
            // light scatters most when you look toward the sun
            float phase = 0.55 + 0.9 * pow(max(0.0, dot(rd, uL)), 4.0);
            gl_FragColor = vec4(uC * acc * phase, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(W * 2 - 0.02, H - 0.02, LEN - Z0 - 0.02), shaftMat);
      shaft.position.set(0, H / 2, (Z0 + LEN) / 2);
      shaft.renderOrder = 8;
      shaft.frustumCulled = false;
      shaft.userData.keep = true;
      R.add(shaft);
      // Dust motes: specks all through the hall that glint only in the beams.
      const MOTES = Math.round(2600 * Math.max(0.4, Q.density));
      const moteGeo = new THREE.BufferGeometry();
      {
        const r = rng(91);
        const pos = new Float32Array(MOTES * 3);
        for (let i = 0; i < MOTES; i++) pos.set([(r() * 2 - 1) * (W - 0.2), 0.2 + r() * (H - 1), Z0 + 0.3 + r() * (LEN - Z0 - 0.6)], i * 3);
        moteGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      }
      const moteMat = new THREE.ShaderMaterial({
        uniforms: shaftU,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          ${SHAFT_DEFS}
          varying float vA;
          void main() {
            vec3 p = position;
            float s = dHash(p);
            // drift and tumble slowly, wrapping round inside the hall
            p += vec3(sin(uTime * 0.13 + s * 40.0), 0.0, cos(uTime * 0.11 + s * 31.0)) * 0.35;
            p.y = mod(p.y - uTime * (0.01 + s * 0.02), HH - 2.0) + 0.2;
            p.z += uTime * 0.03;
            p.z = HZ0 + 0.3 + mod(p.z - HZ0 - 0.3, HZ1 - HZ0 - 0.6);
            vA = shaftAt(p) * (0.4 + 0.6 * sin(uTime * (1.0 + s * 2.0) + s * 60.0) * 0.5 + 0.3);
            vec4 mv = viewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = vA > 0.0 ? clamp(26.0 / -mv.z, 1.0, 4.0) : 0.0;
          }`,
        fragmentShader: `
          uniform vec3 uC;
          uniform float uM;
          varying float vA;
          void main() {
            vec2 c = gl_PointCoord - 0.5;
            float a = smoothstep(0.5, 0.0, length(c)) * vA;
            gl_FragColor = vec4(uC * 7.0 * uM * a, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const motes = new THREE.Points(moteGeo, moteMat);
      motes.frustumCulled = false;
      motes.renderOrder = 8;
      motes.userData.keep = true;
      R.add(motes);

      // One texture grid for the whole building (2026-12-03, Steven: "a lot
      // of seams that aren't lined up"). Each piece had UVs from its own
      // corner (or none: a box stretched one copy over every face), so
      // boards, plaster, concrete and paving jumped at every join. Now each
      // textured face takes its UVs from where it is in the world, on the
      // plane it faces, so neighbouring pieces carry on from each other.
      {
        const TILE = new Map([[M.concrete, 3], [M.plaster, 3], [M.timber, 2.5], [M.paving, 2.4], [M.deck, 2], [floorMat, 3.2], [M.greenRoof, 5]]);
        const p = new THREE.Vector3();
        const n = new THREE.Vector3();
        const nm = new THREE.Matrix3();
        const seen = new Set();
        R.root.updateMatrixWorld(true);
        R.root.traverse((o) => {
          if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
          const s = TILE.get(o.material);
          if (!s || !o.geometry.attributes.uv || !o.geometry.attributes.normal) return;
          if (seen.has(o.geometry)) o.geometry = o.geometry.clone();
          seen.add(o.geometry);
          const P = o.geometry.attributes.position;
          const N = o.geometry.attributes.normal;
          const UV = o.geometry.attributes.uv;
          nm.getNormalMatrix(o.matrixWorld);
          for (let i = 0; i < P.count; i++) {
            p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
            n.fromBufferAttribute(N, i).applyMatrix3(nm);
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

      // Everything static that shares a material, drawn as one.
      mergeStatic(R.root);

      // ---------- Weather ----------
      // Under these roofs it stays dry (the same test in the shaders).
      const ROOFS = `
        if (p.x > -7.4 && p.x < 7.4 && p.z > -2.6 && p.z < 55.4 && p.y < 9.7) return true;
        if (abs(p.x) < 13.1 && p.z > 8.9 && p.z < 51.1 && p.y < 4.95) return true;
        if (p.x > -14.3 && p.x < -4.9 && p.z > 13.9 && p.z < 34.1 && p.y < -2.3) return true;`;
      const roofed = (x, y, z) => (x > -7.4 && x < 7.4 && z > -2.6 && z < 55.4 && y < 9.7) || (Math.abs(x) < 13.1 && z > 8.9 && z < 51.1 && y < 4.95) || (x > -14.3 && x < -4.9 && z > 13.9 && z < 34.1 && y < -2.3);
      const rain = WX.makeRain({ count: Math.round(36000 * Math.max(0.4, Q.density)), roofs: ROOFS });
      scene.add(rain.mesh);
      const debris = WX.makeDebris({ roofs: ROOFS });
      scene.add(debris.mesh);
      // The night garden: glowing plants, moss, fireflies, spores (32-night.js).
      // Mist over the valley, and birds wheeling below the cliff.
      const mist = WX.makeMist({ center: new THREE.Vector2(-560, 60), radius: 950, heights: [6, 12, 18, 24].map((d) => TER.LAKE + d) });
      scene.add(mist.group);
      refl.keep.add(mist.group);
      const birds = WX.makeBirds({ center: new THREE.Vector3(-140, -8, 30) });
      scene.add(birds.mesh);
      // Butterflies over the meadows round the building, by day.
      const flutter = (() => {
        const r = rng(58);
        const homes = [];
        for (let i = 0; i < 4000 && homes.length < 220 * 3; i++) {
          const x = -24 + r() * 70;
          const z = -30 + r() * 105;
          if (Math.abs(x) < 15 && z > -4 && z < 57) continue; // the building
          if (x > -22 && x < -4.5 && z > -1 && z < 39) continue; // deck and terrace
          if (TER.padDist(x, z) < 2) continue;
          const h = TER.height(x, z);
          if (h < TER.LAKE + 3) continue;
          homes.push(x, h, z);
        }
        return WX.makeButterflies(new Float32Array(homes));
      })();
      R.add(flutter.mesh);
      const garden = NIGHT.build(R, { landMat, waterMat: M.water, roofs: ROOFS, avoid: (x, z) => (x > -19.5 && x < -5 && z > -0.8 && z < 10.8) || (x > -22 && x < -4.5 && z > 9.5 && z < 39) });
      // Splashes: little rings where drops land near you.
      const SPL = 320;
      const splashGeo = new THREE.RingGeometry(0.78, 1, 16);
      splashGeo.rotateX(-Math.PI / 2);
      const splashMat = new THREE.MeshBasicMaterial({ color: 0x9aa6b2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      splashMat.userData.noClip = true;
      const splashes = new THREE.InstancedMesh(splashGeo, splashMat, SPL);
      splashes.setColorAt(0, new THREE.Color());
      splashes.frustumCulled = false;
      scene.add(splashes);
      const spl = Array.from({ length: SPL }, () => ({ x: 0, y: -999, z: 0, age: Math.random(), life: 0.22 + Math.random() * 0.2 }));
      const sm4 = new THREE.Matrix4();
      const sq = new THREE.Quaternion();
      const sv = new THREE.Vector3();
      const ss = new THREE.Vector3();
      const lightning = WX.makeLightning(scene, (x, z) => TER.height(x, z), () => camera.position, (dist, k) => regions.lobby.audio?.api?.thunder?.(dist, k));

      // ---------- Where you can stand ----------
      const inBuilding = (x, z) => x > -WING - WT && x < WING + WT && z > Z0 - WT && z < LEN + WT;
      const inHall = (x, z) => Math.abs(x) < W && z > Z0 && z < LEN;
      const onDeck = (x, z) => x > DECK.x0 - 0.3 && x < DECK.x1 && z > DECK.z0 - 0.3 && z < DECK.z1 + 0.3;
      // Several levels: the highest surface under you that you can step
      // onto from where you are (y), else the ground.
      // ---------- The sky city: landing pad, bridge in, walking ----------
      // The pad stands off the rim on the gallery side, above the rings; a
      // bridge runs from it through an opening in the dome, and a ramp takes
      // you down the avenue to street level. Inside, the city's ground is a
      // floor, every building a block you bump into, and a wall round the
      // dome's edge so you can't step off into the sky.
      const PAD = (() => {
        const C = skyCity.C;
        const D = C.D, Pv = C.P;
        const UV = (x, z) => [(x - C.x) * D.x + (z - C.z) * D.y, (x - C.x) * Pv.x + (z - C.z) * Pv.y];
        const XZ = (u, v) => [C.x + D.x * u + Pv.x * v, C.z + D.y * u + Pv.y * v];
        const Y = C.y + 28; // above the rings
        const half = 17, padU = C.R + 118, BW = 3.5, rampU0 = C.R - 310, rampU1 = C.R - 30;
        const [x, z] = XZ(padU, 0);
        const rot = Math.atan2(-D.y, D.x);
        const padM = new THREE.MeshStandardMaterial({ color: 0x3a3d43, roughness: 0.7, metalness: 0.4 });
        const glowM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
        const add = (m) => { m.frustumCulled = false; m.userData.keep = true; m.rotation.y = rot; R.add(m); return m; };
        const box = (u0, u1, v0, v1, y0, y1, m) => {
          const [cx, cz] = XZ((u0 + u1) / 2, (v0 + v1) / 2);
          const o = add(new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), m));
          o.position.set(cx, (y0 + y1) / 2, cz);
          return o;
        };
        box(padU - half, padU + half, -half, half, Y - 1.2, Y, padM);
        add(new THREE.Mesh(new THREE.RingGeometry(6.2, 6.6, 64).rotateX(-Math.PI / 2), glowM)).position.set(x, Y + 0.02, z);
        // The bridge in, and the ramp down to the street.
        box(rampU1, padU - half, -BW, BW, Y - 0.8, Y, padM);
        {
          const len = rampU1 - rampU0, drop = Y - C.y;
          const o = add(new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(len, drop), 0.8, BW * 2), padM));
          const [cx, cz] = XZ((rampU0 + rampU1) / 2, 0);
          o.position.set(cx, C.y + drop / 2 - 0.4, cz);
          o.rotation.set(0, rot, Math.atan2(drop, len));
        }
        // Rails, lit along their foot.
        for (const sgn of [-1, 1]) {
          box(rampU1, padU - half, sgn * BW - 0.05, sgn * BW + 0.05, Y + 0.9, Y + 1.0, padM);
          box(rampU1, padU - half, sgn * BW - 0.05, sgn * BW + 0.05, Y + 0.02, Y + 0.08, glowM);
        }
        for (let k = -4; k <= 4; k++) for (const [du, dv] of [[half - 0.3, k * 4], [-half + 0.3, k * 4], [k * 4, half - 0.3], [k * 4, -half + 0.3]]) {
          const [lx, lz] = XZ(padU + du, dv);
          const lamp = add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), glowM));
          lamp.position.set(lx, Y + 0.1, lz);
        }
        // The Gate (Steven: "doesn't have to be big, as big as the vehicle
        // we'd be driving through it"): a stone gatehouse in the dome's wall
        // with a 7 x 6.5 m opening on the bridge, a lit band over it.
        {
          const gM = new THREE.MeshStandardMaterial({ color: 0x8c8478, roughness: 0.85 });
          const GH = 6.5;
          for (const sgn of [-1, 1]) box(C.R - 16, C.R + 2, sgn > 0 ? BW : -18, sgn > 0 ? 18 : -BW, C.y, Y + GH + 4, gM);
          box(C.R - 16, C.R + 2, -BW, BW, Y + GH, Y + GH + 4, gM);
          box(C.R - 16, C.R + 2, -BW, BW, C.y, Y - 0.8, gM);
          for (const uu of [C.R + 2.05, C.R - 16.05]) box(uu - 0.15, uu + 0.15, -BW - 1, BW + 1, Y + GH + 0.6, Y + GH + 1.0, glowM);
        }
        // Floors.
        SURF.push((px, pz) => {
          const [u, v] = UV(px, pz);
          if (Math.abs(u - padU) < half && Math.abs(v) < half) return Y;
          if (Math.abs(v) < BW && u >= rampU1 && u < padU) return Y;
          if (Math.abs(v) < BW && u >= rampU0 && u < rampU1) return C.y + ((u - rampU0) / (rampU1 - rampU0)) * (Y - C.y);
          if (u * u + v * v < (C.R - 4) * (C.R - 4)) {
            if (C.canalD(u, v) < C.canalW) return null; // the canal: its own floor below
            if (C.inRim(u, v)) { const h = C.hR(Math.atan2(v, u)); if (h < -0.3 && h > -5.5) return null; } // the open trench at the tunnel's mouths
            return C.y + C.H(u, v);
          }
          return null;
        });
        SURF.push((px, pz) => {
          const [u, v] = UV(px, pz);
          if (C.inRim(u, v)) return C.y + C.hR(Math.atan2(v, u)); // the rim road
          if (C.canalD(u, v) < C.canalW) return C.y - 2.2; // in the canal
          return null;
        });
        SURF.push((px, pz) => {
          const [u, v] = UV(px, pz);
          for (const b of C.bridges) {
            const du = u - b.u, dv = v - b.v, x = du * Math.cos(b.a) + dv * Math.sin(b.a), y = -du * Math.sin(b.a) + dv * Math.cos(b.a);
            if (Math.abs(x) < b.hx && Math.abs(y) < b.hy) return C.y + 0.35;
          }
          return null;
        });
        // Walls: the pad's and bridge's edges, the ramp's sides, the dome's
        // edge (bar the way in), every building.
        const W = (u0, v0, u1, v1, y0, y1) => { const [ax, az] = XZ(u0, v0), [bx, bz] = XZ(u1, v1); walls.push([ax, az, bx, bz, y0, y1]); };
        W(padU - half, -half, padU + half, -half, Y - 2, Y + 4);
        W(padU - half, half, padU + half, half, Y - 2, Y + 4);
        W(padU + half, -half, padU + half, half, Y - 2, Y + 4);
        W(padU - half, -half, padU - half, -BW, Y - 2, Y + 4);
        W(padU - half, BW, padU - half, half, Y - 2, Y + 4);
        for (const sgn of [-1, 1]) W(rampU0, sgn * BW, padU - half, sgn * BW, C.y + 1.5, Y + 4);
        for (let k = 0; k < 96; k++) {
          const a0 = (k / 96) * Math.PI * 2, a1 = ((k + 1) / 96) * Math.PI * 2;
          const rr = C.R - 6;
          if (Math.cos((a0 + a1) / 2) > 0.995) continue; // the entrance (closed again below, bar the bridge)
          W(Math.cos(a0) * rr, Math.sin(a0) * rr, Math.cos(a1) * rr, Math.sin(a1) * rr, C.y - 2, C.y + 40);
        }
        {
          const rr = C.R - 6, a1 = (2 * Math.PI) / 96;
          W(Math.cos(a1) * rr, Math.sin(a1) * rr, rr, BW + 0.5, C.y - 2, C.y + 40);
          W(Math.cos(-a1) * rr, Math.sin(-a1) * rr, rr, -BW - 0.5, C.y - 2, C.y + 40);
        }
        for (const [a0, b0, a1, b1, lo, hi] of C.lines) W(a0, b0, a1, b1, C.y + lo, C.y + hi);
        for (const o of C.solid) for (let k = 0; k < o.c.length; k++) {
          const [a, b] = [o.c[k], o.c[(k + 1) % o.c.length]];
          W(a[0], a[1], b[0], b[1], C.y + o.b - 2, C.y + o.t);
        }
        // Where to start (Steven: "start me over there so I can see it"):
        // on the avenue just past the foot of the ramp, looking in.
        const [sx, sz] = XZ(rampU0 - 40, 14);
        const start = { x: sx, z: sz, y: C.y, yaw: Math.atan2(D.x, D.y), pitch: 0.12 };
        return { x, y: Y, z, half, start };
      })();

      // ---------- The lander ----------
      // (Steven, 2026-12-03: a lander to fly up to the sky city, "more
      // simulator, lunar lander": it falls back to earth unless you hold it
      // up, and you keep it level with the thrusters; climb a ladder up
      // through a hatch in its belly; round windows; "the actual parts
      // required to make it work so it feels realistic... simple but
      // realistic", the window "a gentler bow outward".) Our own design: a
      // cream-painted drum cabin on a gold-foil lower stage, four legs on
      // round pads, four small engines firing down, thruster quads on the
      // sides, two strapped gas tanks and two helium bottles at the back, an
      // antenna; a big round front window bowed gently out in a brass ring,
      // two small portholes. Local axes: front (the window) is -z, up +y,
      // the origin on the ground between the footpads.
      //
      // Flying: gravity 6.5 m/s². Space fires the four engines along the
      // ship's own up (1.5 g; with Shift 2.6 g), so tipped over they push you
      // sideways. The mouse turns it (it keeps turning a little, damped by
      // its stabilisers), Q/E roll, W/A/S/D small side thrusters. On the
      // ground it settles level on its legs; come down faster than ~7 m/s
      // and it bounces and shakes. F climbs in under the belly, and out once
      // it has landed. V: cockpit or outside view.
      const lander = (() => {
        const LG = 6.5, MAIN = 1.5 * 6.5, FULL = 2.6 * 6.5, RCS = 2.4;
        const B = 1.2; // the lower stage's height off its pads
        const root = new THREE.Group();
        root.userData.keep = true;
        const cream = new THREE.MeshStandardMaterial({ color: 0xe6dfcc, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
        const dark = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.5, metalness: 0.6 });
        const brass = new THREE.MeshStandardMaterial({ color: 0xb58f4c, roughness: 0.32, metalness: 0.85 });
        const steel = new THREE.MeshStandardMaterial({ color: 0x9da2a8, roughness: 0.3, metalness: 0.8 });
        const tankM = new THREE.MeshStandardMaterial({ color: 0x8d9c8b, roughness: 0.45, metalness: 0.3 });
        const foil = new THREE.MeshStandardMaterial({ color: 0xd6a03c, roughness: 0.32, metalness: 0.9, flatShading: true });
        const nozM = new THREE.MeshStandardMaterial({ color: 0x3b3c40, roughness: 0.45, metalness: 0.8, side: THREE.DoubleSide });
        const glass = new THREE.MeshStandardMaterial({ color: 0xa9c4ce, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.6 });
        const screenM = new THREE.MeshBasicMaterial({ color: 0x2f7a48 });
        const amberM = new THREE.MeshBasicMaterial({ color: 0x8a5a1c });
        const put = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; root.add(o); return o; };
        const rod = (a, b, r, m) => {
          const d = new THREE.Vector3().subVectors(b, a);
          const g = new THREE.CylinderGeometry(r, r, d.length(), 6).translate(0, d.length() / 2, 0);
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
          return put(g, m, a.x, a.y, a.z);
        };
        const V = (x, y, z) => new THREE.Vector3(x, y, z);
        // The cabin: a drum with round windows cut in it.
        const CR = 1.5, C0 = B + 1.6, C1 = C0 + 2.0, WY = C0 + 1.1;
        const WINDOWS = [[0, WY, 0.8], [1.65, WY + 0.15, 0.3], [-1.65, WY + 0.15, 0.3]]; // [angle from front, height, radius]
        cream.onBeforeCompile = (sh) => {
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLand;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLand = position;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLand;\nuniform float uDrum;").replace("void main() {", `void main() {
            if (uDrum > 0.5 && length(vLand.xz) > ${(CR - 0.05).toFixed(2)}) {
              float a = atan(vLand.x, -vLand.z);
              ${WINDOWS.map(([th, y, r]) => `{ float da = (a - ${th.toFixed(3)}) * ${CR.toFixed(2)}; float dy = vLand.y - ${y.toFixed(3)}; if (da * da + dy * dy < ${(r * r).toFixed(4)}) discard; }`).join("\n")}
            }`);
          sh.uniforms.uDrum = { value: 1 };
        };
        cream.customProgramCacheKey = () => "landerCream";
        const creamPlain = new THREE.MeshStandardMaterial({ color: 0xe6dfcc, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
        put(new THREE.CylinderGeometry(CR, CR, C1 - C0, 48, 1, true).translate(0, (C0 + C1) / 2, 0), cream);
        for (const y of [C0 + 0.04, C1 - 0.04, C0 + 0.55]) put(new THREE.TorusGeometry(CR + 0.02, 0.045, 6, 48).rotateX(Math.PI / 2), dark, 0, y, 0);
        // The roof: a gentle dome, a hatch wheel, the antenna.
        {
          const b = 0.32, Rs = (CR * CR + b * b) / (2 * b), ph = Math.asin(CR / Rs);
          put(new THREE.SphereGeometry(Rs, 48, 8, 0, Math.PI * 2, 0, ph), creamPlain, 0, C1 - Rs * Math.cos(ph), 0);
          rod(V(0.3, C1 + 0.25, 0.4), V(0.3, C1 + 1.5, 0.4), 0.035, steel);
          const dish = put(new THREE.SphereGeometry(0.42, 16, 6, 0, Math.PI * 2, 0, 1.0), steel, 0.3, C1 + 1.45, 0.4);
          dish.rotation.set(-0.9, 0.6, 0);
          rod(V(-0.5, C1 + 0.2, 0.2), V(-0.5, C1 + 2.3, 0.2), 0.012, dark);
          put(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false }), -0.5, C1 + 2.32, 0.2);
        }
        // The floor, with the hatch in it, and the hatch tube down through
        // the lower stage.
        put(new THREE.RingGeometry(0.46, CR, 48).rotateX(-Math.PI / 2), creamPlain, 0, C0, 0);
        put(new THREE.CylinderGeometry(0.46, 0.46, C0 - B + 0.1, 20, 1, true).translate(0, (B + C0) / 2 - 0.05, 0), dark);
        // The lower stage: an octagon wrapped in crinkled gold foil.
        {
          const g = new THREE.CylinderGeometry(1.6, 1.6, C0 - B, 8, 3, true).translate(0, (B + C0) / 2, 0);
          const p = g.attributes.position;
          for (let i = 0; i < p.count; i++) { const k = 1 + (TER.hash(i * 7, 3) - 0.5) * 0.05; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) + (TER.hash(i, 11) - 0.5) * 0.04); }
          g.computeVertexNormals();
          put(g, foil);
          put(new THREE.RingGeometry(0.46, 1.6, 8).rotateX(Math.PI / 2), foil, 0, B, 0);
        }
        // Four engines underneath, bells opening downward.
        const bellPts = [];
        for (let i = 0; i <= 8; i++) { const t = i / 8; bellPts.push(new THREE.Vector2(0.09 + 0.24 * t * t, -t * 0.55)); }
        const bellG = new THREE.LatheGeometry(bellPts, 16);
        const engines = [];
        const flameG = new THREE.ConeGeometry(0.26, 1, 12, 1, true).translate(0, -0.5, 0).rotateX(Math.PI);
        const flameM = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
        for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          put(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 10), dark, x * 0.95, B - 0.05, z * 0.95);
          put(bellG, nozM, x * 0.95, B - 0.14, z * 0.95);
          const f = put(flameG, flameM, x * 0.95, B - 0.66, z * 0.95);
          f.castShadow = false;
          f.rotation.x = Math.PI;
          engines.push(f);
        }
        // Legs: a main strut and a brace to each round footpad.
        const FEET = [];
        for (let k = 0; k < 4; k++) {
          const a = Math.PI / 4 + (k * Math.PI) / 2;
          const cx = Math.cos(a), cz = Math.sin(a);
          const top = V(cx * 1.45, B + 0.5, cz * 1.45);
          const foot = V(cx * 3.0, 0.14, cz * 3.0);
          rod(top, foot, 0.075, steel);
          rod(V(cx * 1.5, B - 0.05, cz * 1.5), foot.clone().lerp(top, 0.45), 0.045, steel);
          put(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 14), dark, foot.x, 0.06, foot.z);
          FEET.push(V(foot.x, 0, foot.z));
        }
        // Thruster quads on four sides: a block and four little nozzles.
        const puffs = [];
        for (let k = 0; k < 4; k++) {
          const a = Math.PI / 4 + (k * Math.PI) / 2; // on the diagonals, clear of the windows
          const cx = Math.sin(a), cz = -Math.cos(a);
          const bx = cx * (CR + 0.18), bz = cz * (CR + 0.18), by = C1 - 0.35;
          put(new THREE.BoxGeometry(0.26, 0.26, 0.26), dark, bx, by, bz).rotation.y = -a;
          for (const [dx, dy, dz] of [[0, 1, 0], [0, -1, 0], [cz, 0, -cx], [-cz, 0, cx]]) {
            const n = put(new THREE.ConeGeometry(0.05, 0.14, 8, 1, true), nozM, bx + dx * 0.18, by + dy * 0.18, bz + dz * 0.18);
            n.quaternion.setFromUnitVectors(V(0, -1, 0), V(dx, dy, dz));
          }
          puffs.push({ x: bx, y: by, z: bz, a });
        }
        // At the back: two gas tanks on brackets, strapped on; two bottles.
        for (const y of [C0 + 0.55, C0 + 1.35]) {
          put(new THREE.CapsuleGeometry(0.3, 1.8, 6, 16).rotateZ(Math.PI / 2), tankM, 0, y, CR + 0.42);
          for (const x of [-0.65, 0, 0.65]) put(new THREE.TorusGeometry(0.31, 0.025, 6, 20).rotateY(Math.PI / 2), dark, x, y, CR + 0.42);
          for (const x of [-0.65, 0.65]) put(new THREE.BoxGeometry(0.06, 0.08, 0.36), dark, x, y, CR + 0.14);
        }
        for (const x of [-1.15, 1.15]) {
          put(new THREE.SphereGeometry(0.3, 16, 12), steel, x, C0 + 1.6, 1.05);
          rod(V(x * 0.7, C0 + 1.6, 1.0), V(x, C0 + 1.6, 1.05), 0.03, dark);
        }
        // Pipes from the tanks round to the engines.
        rod(V(0.9, C0 + 0.3, CR + 0.2), V(0.95, B + 0.05, 0.95), 0.03, brass);
        rod(V(-0.9, C0 + 0.3, CR + 0.2), V(-0.95, B + 0.05, 0.95), 0.03, brass);
        // The windows: glass bowed gently outward in brass rings, bolted.
        for (const [th, y, r] of WINDOWS) {
          const d = V(Math.sin(th), 0, -Math.cos(th));
          const b = r * 0.22, Rs = (r * r + b * b) / (2 * b), ph = Math.asin(r / Rs);
          const base = d.clone().multiplyScalar(CR - 0.01).setY(y);
          const cap = put(new THREE.SphereGeometry(Rs, 32, 8, 0, Math.PI * 2, 0, ph), glass, 0, 0, 0);
          cap.castShadow = false;
          cap.quaternion.setFromUnitVectors(V(0, 1, 0), d);
          cap.position.copy(base).addScaledVector(d, -Rs * Math.cos(ph));
          const ringG = new THREE.TorusGeometry(r + 0.05, 0.06, 8, 40);
          const ringO = put(ringG, brass, base.x, base.y, base.z);
          ringO.lookAt(base.clone().add(d).add(root.position));
          for (let i = 0; i < 10; i++) {
            const q = (i / 10) * Math.PI * 2;
            const u = V(Math.cos(th), 0, Math.sin(th));
            const bolt = put(new THREE.SphereGeometry(0.03, 6, 4), dark, 0, 0, 0);
            bolt.position.copy(base).addScaledVector(u, Math.cos(q) * (r + 0.05)).add(V(0, Math.sin(q) * (r + 0.05), 0)).addScaledVector(d, 0.06);
          }
        }
        // Inside: a seat, a console under the window with lit screens, the
        // ladder up through the hatch.
        put(new THREE.BoxGeometry(0.6, 0.1, 0.6), dark, 0, C0 + 0.5, 0.35);
        put(new THREE.BoxGeometry(0.6, 0.7, 0.1), dark, 0, C0 + 0.9, 0.62);
        const cons = put(new THREE.BoxGeometry(1.3, 0.4, 0.35), dark, 0, C0 + 0.42, -1.05);
        cons.rotation.x = -0.35;
        for (const [x, m] of [[-0.32, screenM], [0.02, amberM], [0.34, screenM]]) {
          const s = put(new THREE.PlaneGeometry(0.2, 0.12), m, x, C0 + 0.6, -0.92);
          s.rotation.x = -0.35;
          s.castShadow = false;
        }
        for (let y = 0.25; y < C0; y += 0.3) put(new THREE.BoxGeometry(0.44, 0.03, 0.03), steel, 0, y, 0.28);
        rod(V(-0.22, 0, 0.28), V(-0.22, C0 + 0.9, 0.28), 0.02, steel);
        rod(V(0.22, 0, 0.28), V(0.22, C0 + 0.9, 0.28), 0.02, steel);
        R.add(root);

        // ---------- Flight ----------
        const home = { x: 5, z: -6.5, yaw: 0.35 }; // window out across the forecourt
        const st = {
          pos: new THREE.Vector3(home.x, 0, home.z), vel: new THREE.Vector3(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, home.yaw, 0)),
          w: new THREE.Vector3(), flying: false, climb: 0, climbDir: 0, view: 0, grounded: true, main: 0, shake: 0, near: false,
        };
        st.pos.y = floor(home.x, home.z, 1);
        const camPos = new THREE.Vector3();
        let camInit = false;
        const tmpV = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3();
        const eul = new THREE.Euler(0, 0, 0, "YXZ");
        const qd = new THREE.Quaternion();
        const LIMIT = 1.8; // rad/s
        let last = { yaw: 0, pitch: 0 };
        const hud = document.createElement("div");
        hud.style.cssText = "position:fixed;left:50%;bottom:64px;transform:translateX(-50%);font:600 12px ui-monospace,monospace;letter-spacing:.06em;color:#e9f3e2;background:rgba(10,14,12,.55);padding:6px 12px;border-radius:8px;pointer-events:none;white-space:pre;display:none;z-index:5";
        document.body.appendChild(hud);
        const groundAt = (x, z, y) => floor(x, z, y);

        function step(dt, input) {
          dt = Math.min(dt, 1 / 30);
          // The mouse turns it: what you moved since last frame becomes a
          // nudge to its spin, about its own axes.
          const dyaw = me.yaw - last.yaw, dpitch = me.pitch - last.pitch;
          me.yaw = last.yaw = 0;
          me.pitch = last.pitch = 0;
          const wl = st.w.clone().applyQuaternion(qd.copy(st.q).invert()); // spin in ship axes
          wl.y += dyaw * 5 - (input.steer || 0) * 1.4 * dt;
          wl.x += dpitch * 5;
          wl.z -= (input.roll || 0) * 1.6 * dt;
          // The stabilisers damp the spin (not the tilt: that's yours).
          wl.multiplyScalar(Math.exp(-dt * 1.3));
          wl.clampLength(0, LIMIT);
          st.w.copy(wl).applyQuaternion(st.q);
          const ang = st.w.length() * dt;
          if (ang > 1e-6) st.q.premultiply(qd.setFromAxisAngle(tmpV.copy(st.w).normalize(), ang)).normalize();
          up.set(0, 1, 0).applyQuaternion(st.q);
          fwd.set(0, 0, -1).applyQuaternion(st.q);
          right.set(1, 0, 0).applyQuaternion(st.q);
          // Thrust: the engines along its own up, the little thrusters along
          // its sides; gravity; a touch of air.
          const want = input.brake ? (input.boost ? FULL : MAIN) : 0;
          st.main += (want - st.main) * Math.min(1, dt * 8);
          st.vel.addScaledVector(up, st.main * dt);
          st.vel.addScaledVector(fwd, (input.pedal || 0) * RCS * dt);
          st.vel.y -= LG * dt;
          st.vel.multiplyScalar(Math.exp(-dt * 0.04));
          st.pos.addScaledVector(st.vel, dt);
          // The ground, under each footpad.
          let pen = -Infinity;
          for (const f of FEET) {
            tmpV.copy(f).applyQuaternion(st.q).add(st.pos);
            const g = groundAt(tmpV.x, tmpV.z, tmpV.y + 0.6);
            pen = Math.max(pen, g - tmpV.y);
          }
          st.grounded = pen > -0.05;
          if (pen > 0) {
            st.pos.y += pen;
            if (st.vel.y < -7) {
              st.shake = 1;
              toast("Hard landing", "Ease off the drop: tap Space to slow down");
              st.vel.y = -st.vel.y * 0.25;
            } else if (st.vel.y < 0) st.vel.y = 0;
            st.vel.x *= Math.exp(-dt * 6);
            st.vel.z *= Math.exp(-dt * 6);
          }
          if (st.grounded && st.main < LG) {
            // Settling on its legs: tip back level, keep the heading.
            eul.setFromQuaternion(st.q, "YXZ");
            qd.setFromEuler(new THREE.Euler(0, eul.y, 0, "YXZ"));
            st.q.slerp(qd, Math.min(1, dt * 3));
            st.w.multiplyScalar(Math.exp(-dt * 6));
          }
          st.shake *= Math.exp(-dt * 4);
          me.x = st.pos.x;
          me.z = st.pos.z;
          me.y = st.pos.y;
        }

        function view() {
          // Climbing the ladder: up from where you stood to the seat.
          eul.setFromQuaternion(st.q, "YXZ");
          const seat = tmpV.set(0, C0 + 1.35, 0.15).applyQuaternion(st.q).add(st.pos);
          const sh = st.shake * 0.08;
          const jig = () => (Math.random() - 0.5) * sh;
          if (st.climb > 0) {
            const k = st.climbDir > 0 ? 1 - st.climb : st.climb;
            const foot = new THREE.Vector3(0, EYE, 0.28).applyQuaternion(st.q).add(st.pos);
            const p = foot.lerp(seat, k);
            return { x: p.x, y: p.y, z: p.z, yaw: eul.y, pitch: 0.9 * (1 - Math.abs(k - 0.5) * 2) + eul.x * k, roll: 0 };
          }
          if (st.view === 0) {
            return { x: seat.x + jig(), y: seat.y + jig(), z: seat.z, yaw: eul.y, pitch: eul.x - 0.06, roll: eul.z };
          }
          // Outside: behind and above, following its heading, lagging.
          const want = new THREE.Vector3(Math.sin(eul.y) * 15, 6, Math.cos(eul.y) * 15).add(st.pos);
          const g = floor(want.x, want.z, want.y) + 1;
          if (want.y < g) want.y = g;
          if (!camInit) { camPos.copy(want); camInit = true; }
          camPos.lerp(want, 0.12);
          const look = st.pos.clone().add(new THREE.Vector3(0, 2.8, 0)).sub(camPos);
          return { x: camPos.x + jig(), y: camPos.y + jig(), z: camPos.z, yaw: Math.atan2(-look.x, -look.z), pitch: Math.atan2(look.y, Math.hypot(look.x, look.z)), roll: 0 };
        }

        function pose(t, dt) {
          root.position.copy(st.pos);
          root.quaternion.copy(st.q);
          const k = st.flying ? st.main / FULL : 0;
          flameM.opacity = Math.min(0.9, k * 1.3) * (0.85 + Math.random() * 0.15);
          for (const f of engines) f.scale.set(1, 0.4 + k * 2.6 * (0.9 + Math.random() * 0.2), 1);
        }

        function board() {
          if (st.flying) {
            if (!st.grounded || st.vel.length() > 1.5) { toast("Land first", "Set it down and let it settle, then F"); return; }
            st.climb = 1; st.climbDir = -1;
            return;
          }
          if (!st.near) return;
          st.climb = 1; st.climbDir = 1;
          st.flying = true;
          st.view = 0;
          last.yaw = me.yaw = 0;
          last.pitch = me.pitch = 0;
          camInit = false;
          toast("Lander", TOUCH ? "Boost to fire the engines · stick to tilt" : "Space engines (Shift full) · mouse tilts · Q E roll · W S thrusters · V view · F get out");
        }

        return {
          st, root, pose, view, step, board,
          drive(dt, input) {
            if (!st.flying && st.climb <= 0) return false;
            if (st.climb > 0) {
              st.climb = Math.max(0, st.climb - dt / 1.4);
              me.yaw = last.yaw = 0;
              me.pitch = last.pitch = 0;
              if (st.climb === 0 && st.climbDir < 0) {
                // Down the ladder and out from under it.
                st.flying = false;
                eul.setFromQuaternion(st.q, "YXZ");
                const out = new THREE.Vector3(0, 0, -4.2).applyQuaternion(qd.setFromEuler(new THREE.Euler(0, eul.y, 0))).add(st.pos);
                me.x = out.x;
                me.z = out.z;
                me.y = floor(out.x, out.z, st.pos.y + 1);
                me.yaw = eul.y + Math.PI;
                me.pitch = 0;
                return false;
              }
              return true;
            }
            step(dt, input);
            return true;
          },
          hud(show) {
            hud.style.display = show ? "block" : "none";
            if (!show) return;
            const g = groundAt(st.pos.x, st.pos.z, st.pos.y + 0.5);
            eul.setFromQuaternion(st.q, "YXZ");
            const tilt = Math.acos(clamp(up.set(0, 1, 0).applyQuaternion(st.q).y, -1, 1)) * 57.3;
            const fuelBar = st.main > 0.1 ? "▮".repeat(Math.round((st.main / FULL) * 8)).padEnd(8, "·") : "········";
            hud.textContent = `ALT ${Math.max(0, st.pos.y - g).toFixed(0).padStart(5)} m   V/S ${st.vel.y.toFixed(1).padStart(6)} m/s   SPD ${st.vel.length().toFixed(0).padStart(4)}   TILT ${tilt.toFixed(0).padStart(3)}°   ENG ${fuelBar}`;
            hud.style.color = tilt > 25 || (st.vel.y < -7 && st.pos.y - g < 40) ? "#ffb08a" : "#e9f3e2";
          },
        };
      })();

      function floor(x, z, y = 0) {
        const ground = inBuilding(x, z) || onDeck(x, z) ? 0 : TER.height(x, z);
        let best = ground <= y + 0.7 ? ground : -Infinity;
        for (const s of SURF) {
          const h = s(x, z);
          if (h !== null && h > best && h <= y + 0.7) best = h;
        }
        return best === -Infinity ? ground : best;
      }
      const barriers = () => doors.filter((door) => !regions[door.room].loaded || (door.slot.main && MAIN_DOOR.open < 0.6)).map((door) => {
        const p0 = door.center.clone().addScaledVector(door.tangent, -door.half - 0.1);
        const p1 = door.center.clone().addScaledVector(door.tangent, door.half + 0.1);
        return [p0.x, p0.z, p1.x, p1.z];
      });

      // ---------- Each frame ----------
      const look = { zen: new THREE.Color(), hor: new THREE.Color(), gnd: new THREE.Color() };
      const grey = new THREE.Color();
      let todNow = WX.state.tod;
      const cloudOff = WX.skyU.cloudOff.value;
      const weatherGrey = (c, cover, dark) => {
        const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15;
        grey.setRGB(l, l * 1.02, l * 1.08);
        c.lerp(grey, cover * 0.8).multiplyScalar(1 - dark * 0.55);
        return c;
      };
      function api_outdoors() {
        const p = R.player;
        return !inBuilding(p.x, p.z);
      }
      // Water running off the roof edges.
      const eaves = (() => {
        const wy = 4.86; // the wings' roof edge
        const hy = RH + 0.05; // the hall's
        const hx = W + WT + 1;
        const hz0 = Z0 - WT - 1.2;
        const hz1 = LEN + WT + 1;
        const edges = [];
        for (const sd of [-1, 1]) {
          edges.push([sd * 13.35, 8.65, sd * 13.35, 51.35, wy]); // wing, long side
          edges.push([sd * hx, 8.65, sd * 13.35, 8.65, wy]); // wing ends
          edges.push([sd * hx, 51.35, sd * 13.35, 51.35, wy]);
          edges.push([sd * hx, hz0, sd * hx, 8.95, hy]); // hall, past the wings
          edges.push([sd * hx, 51.05, sd * hx, hz1, hy]);
          edges.push([sd * hx, 8.95, sd * hx, 51.05, hy]); // hall onto the wing roofs
        }
        edges.push([-hx, hz0, hx, hz0, hy], [-hx, hz1, hx, hz1, hy]);
        return WX.makeEaves(edges, (x, z, top) => floor(x, z, top - 1.2));
      })();
      scene.add(eaves.mesh);
      let rainMem = 0;
      const update = (t, dt, { cor }) => {
        WX.U.time.value = t;
        // The weather eases toward what's been asked for, over ~10 s.
        const want = WX.WEATHERS[WX.state.weather];
        let kw = 1 - Math.exp(-dt / 5);
        if (WX.jump) { kw = 1; todNow = WX.state.tod; WX.jump = false; } // tests: no easing
        for (const key of Object.keys(WX.now)) WX.now[key] = lerp(WX.now[key], want[key], kw);
        const N = WX.now;
        // The time eases too (the short way round the clock).
        let dtod = WX.state.tod - todNow;
        if (dtod > 12) dtod -= 24;
        if (dtod < -12) dtod += 24;
        todNow = (todNow + dtod * Math.min(1, dt * 1.2) + 24) % 24;
        const sd = WX.sunAt(todNow);
        const e = sd.y;
        const L = WX.lookAt(e);
        look.zen.copy(L.zen);
        look.hor.copy(L.hor);
        look.gnd.copy(L.gnd);
        weatherGrey(look.zen, N.cover, N.dark);
        weatherGrey(look.hor, N.cover, N.dark);
        weatherGrey(look.gnd, N.cover * 0.5, N.dark * 0.6);
        const night = smooth(-e, -0.02, 0.22);
        const moonVis = smooth(-e, 0.0, 0.14);
        const S = WX.skyU;
        S.sunDir.value.copy(sd);
        S.zen.value.copy(look.zen);
        S.hor.value.copy(look.hor);
        S.gnd.value.copy(look.gnd);
        S.sunCol.value.copy(L.sun);
        S.sunVis.value = smooth(e, -0.04, 0.02);
        S.moonVis.value = moonVis;
        S.stars.value = L.stars;
        // No aurora (Steven, 2026-12-03: "remove the aurora at night, just
        // the milky way is awesome"). The shader still has it, switched off.
        S.aurora.value = 0;
        // A rainbow for a minute or so after rain, if the sun is out and low enough.
        rainMem = Math.max(rainMem * Math.exp(-dt / 55), N.rain);
        S.rainbow.value = clamp(rainMem * 1.4, 0, 1) * clamp(1 - N.rain * 1.6, 0, 1) * smooth(e, 0.01, 0.08) * (1 - smooth(N.cover, 0.45, 0.85));
        S.hue.value = Math.sin(t * 0.021) * 0.9 + Math.sin(t * 0.0083) * 0.6;
        S.cover.value = N.cover;
        S.dark.value = N.dark;
        cloudOff.x += WX.U.windDir.value.x * dt * (0.004 + N.wind * 0.03);
        cloudOff.y += WX.U.windDir.value.y * dt * (0.004 + N.wind * 0.03);
        WX.U.night.value = night;
        WX.U.glow.value = night * (1 - N.dark * 0.3);
        // Mist: thickest at dawn, some at dusk and night, more after rain.
        const hr = todNow;
        const dawn = Math.exp(-(((hr - 6.6) / 1.9) ** 2));
        const dusk = Math.exp(-(((hr - 20.5) / 2.2) ** 2)) * 0.35;
        mist.u.amount.value = clamp(0.12 + dawn * 0.95 + dusk + night * 0.25 + N.rain * 0.45 + N.cover * 0.2, 0, 1.3);
        mist.u.col.value.copy(hemi.color).multiplyScalar(0.55 + hemi.intensity * 0.45).lerp(sun.color, 0.18 * smooth(e, -0.03, 0.15));
        birds.u.amount.value = smooth(e, -0.02, 0.12) * (1 - N.storm) * (1 - N.rain * 0.6);
        birds.mesh.visible = birds.u.amount.value > 0.01;
        flutter.u.amount.value = smooth(e, 0.03, 0.18) * (1 - N.rain) * (1 - N.storm) * (1 - clamp(N.wind - 0.4, 0, 1));
        flutter.mesh.visible = flutter.u.amount.value > 0.01;
        garden.update();
        // Wind, and the gusts that roll through it.
        WX.U.wind.value = N.wind;
        const gust = Math.max(0, Math.sin(t * 0.31) * Math.sin(t * 0.17 + 1.3) + Math.sin(t * 0.73 + 2) * 0.35);
        WX.U.gust.value = Math.min(1, gust * (0.4 + N.wind));
        // Lights: the sun by day; by night the moon takes over.
        const cut = 1 - N.cover * 0.82 - N.dark * 0.1;
        if (e > -0.035) {
          sun.position.copy(CENTER).addScaledVector(sd, 300);
          sun.color.copy(L.sun);
          sun.intensity = L.sunI * Math.max(0.04, cut) * smooth(e, -0.035, 0.03);
        } else {
          sun.position.copy(CENTER).addScaledVector(WX.moonDir, 300);
          sun.color.set(0x9db4ec);
          sun.intensity = 0.7 * moonVis * Math.max(0.15, 1 - N.cover * 0.85);
        }
        // The beams through the skylight follow the sun (or moon).
        shaftU.uL.value.copy(sun.position).sub(CENTER).normalize();
        const beamK = shaftU.uL.value.y > 0.08 ? Math.min(0.03, sun.intensity * (e > -0.035 ? 0.006 : 0.007)) * smooth(shaftU.uL.value.y, 0.08, 0.2) : 0;
        shaftU.uC.value.copy(sun.color).multiplyScalar(beamK);
        shaftU.uM.value = e > -0.035 ? 0.7 : 0.6;
        shaft.visible = motes.visible = beamK > 0.002;
        hemi.color.copy(L.hemiS);
        weatherGrey(hemi.color, N.cover * 0.8, N.dark * 0.5);
        hemi.groundColor.copy(L.hemiG);
        hemi.intensity = L.hemiI * (1 - N.dark * 0.12) + N.dark * 0.25;
        scene.userData.exposure = L.exp * (1 + N.dark * 0.35);
        // Haze: the horizon's colour; thicker in rain.
        fogBase.copy(look.hor).lerp(look.zen, 0.25);
        // Under storm cloud the haze darkens with the sky, or the far hills
        // stand pale against dark cloud (2026-12-03).
        fogBase.multiplyScalar(1 - 0.5 * N.dark);
        const fogD = 0.00019 * N.fog;
        // Walking down a vestibule, the air takes on the room's colour.
        const target = cor?.room ? fogBase.clone().lerp(new THREE.Color(ROOMS[cor.room].fogColor ?? 0x0a0a0a), smooth(cor.progress, 0, 1) * 0.8) : fogBase;
        scene.fog.color.lerp(target, Math.min(1, dt * 3));
        scene.fog.density = lerp(scene.fog.density, cor?.room ? 0.012 + cor.progress * 0.02 : fogD, Math.min(1, dt * 3));
        // Light inside: the skylight's daylight, and warm lamps at night.
        skyLight.color.copy(look.zen).lerp(look.hor, 0.4);
        skyLight.intensity = (2.6 * smooth(e, -0.05, 0.25) + 1.4 * moonVis) * (1 - N.dark * 0.5);
        const lampK = Math.max(night, N.dark * 0.6, smooth(-e, -0.12, 0.05) * 0.8);
        const you = R.player;
        lamps.forEach((l, k) => {
          l.intensity = 7 * lampK;
          l.position.set(k < 2 ? -2.5 : 2.5, H - 1.4, clamp(Math.round(you.z / 7) * 7 + (k % 2 ? 4 : -3), 2, LEN - 2));
        });
        poolMat.opacity = 0.08 + 0.32 * lampK;
        stripMat.color.setRGB(1, 0.72, 0.47).multiplyScalar(0.06 + 1.6 * lampK);
        washMat.opacity = 0.55 * lampK;
        fire.update(t, lampK, clamp(N.rain, 0, 1));
        dock.update(t, lampK, N.wind);
        dragon.update(t, dt, lampK);
        // The lander: its flames, and offering itself when you're under it.
        lander.pose(t, dt);
        {
          const ls = lander.st;
          const atLadder = new THREE.Vector3(0, 0, 0.28).applyQuaternion(ls.q).add(ls.pos);
          const was = ls.near;
          ls.near = !ls.flying && here === R.reg && Math.hypot(me.x - atLadder.x, me.z - atLadder.z) < 3.2 && Math.abs(me.y - ls.pos.y) < 2.5;
          if (ls.near && !was) toast("Lander", TOUCH ? "Tap Climb in" : "Press F to climb the ladder in");
          const label = ls.flying ? (ls.climb > 0 ? "" : "Get out") : ls.near ? "Climb in" : "";
          // (Checked against the button itself: entering the lobby shows
          // `action`'s label whether or not you're by the lander.)
          if (here === R.reg && (roomActionBtn.hidden !== !label || (label && roomActionBtn.textContent !== label))) {
            roomActionBtn.hidden = !label;
            if (label) roomActionBtn.textContent = label;
          }
          lander.hud(ls.flying && ls.climb <= 0 && here === R.reg);
        }
        skyCity.update(t, lampK, sun.position.clone().sub(sun.target.position).normalize());
        // The rill drifts toward the far end; after dark a light moves in it.
        rillNormal.offset.y -= dt * 0.02;
        rillGlow.offset.y -= dt * 0.035;
        rillMat.emissiveIntensity = 0.5 * WX.U.glow.value + 0.04 * lampK;
        slotMat.emissiveIntensity = 1.4 * lampK;
        lanternMat.opacity = 0.16 * lampK;
        for (const b of glowBits) b.visible = lampK > 0.01;
        // Rain, debris in a gale, splashes, lightning.
        const windV = WX.U.windDir.value;
        const push = N.wind * 6 + WX.U.gust.value * 4 * N.wind;
        rain.u.cam.value.copy(camera.position);
        rain.u.wind.value.set(windV.x * push, windV.y * push);
        rain.u.amount.value = N.rain * 0.75;
        rain.u.col.value.copy(look.hor).lerp(look.zen, 0.3).multiplyScalar(1.1).addScalar(0.1 + night * 0.03);
        rain.mesh.visible = N.rain > 0.01;
        // the roofs keep running a little after the rain eases
        eaves.u.amount.value += (clamp(N.rain * 1.1, 0, 1) - eaves.u.amount.value) * Math.min(1, dt * (N.rain > eaves.u.amount.value ? 0.25 : 0.08));
        eaves.u.col.value.copy(rain.u.col.value);
        eaves.mesh.visible = eaves.u.amount.value > 0.01;
        debris.u.cam.value.copy(camera.position);
        debris.u.wind.value.set(windV.x * push, windV.y * push);
        debris.u.amount.value = smooth(N.wind, 0.55, 1) * 0.9;
        debris.u.light.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.6).add(sun.color.clone().multiplyScalar(sun.intensity * 0.25)).addScalar(WX.U.flash.value * 1.5);
        debris.mesh.visible = N.wind > 0.55;
        const cp = camera.position;
        let shown = 0;
        for (let i = 0; i < SPL; i++) {
          const sp = spl[i];
          sp.age += dt;
          if (sp.age > sp.life) {
            sp.age = 0;
            sp.y = -999;
            if (Math.random() < N.rain) {
              const a = Math.random() * Math.PI * 2;
              const rr = Math.sqrt(Math.random()) * 13;
              const x = cp.x + Math.cos(a) * rr;
              const z = cp.z + Math.sin(a) * rr;
              const y = floor(x, z);
              if (!roofed(x, y + 0.5, z)) { sp.x = x; sp.y = y + 0.03; sp.z = z; }
            }
          }
          const k = sp.age / sp.life;
          sv.set(sp.x, sp.y, sp.z);
          const sc = 0.02 + k * 0.12;
          ss.set(sc, 1, sc);
          sm4.compose(sv, sq, sp.y < -900 ? ss.set(0, 0, 0) : ss);
          splashes.setMatrixAt(i, sm4);
          splashes.setColorAt(i, tmpC.setScalar((1 - k) * (1 - k)));
          if (sp.y > -900) shown++;
        }
        splashes.instanceMatrix.needsUpdate = true;
        splashes.instanceColor.needsUpdate = true;
        splashes.visible = shown > 0;
        splashMat.color.copy(look.hor).multiplyScalar(0.55).addScalar(0.05);
        const flash = lightning.update(t, N.storm);
        hemi.intensity += flash * 1.6;
        // Wet stone and timber shine in the rain.
        const wet = clamp(N.rain, 0, 1);
        landMat.color.setScalar(1 - wet * 0.28);
        M.water.roughness = 0.06 + wet * 0.3;
        WX.U.wet.value = wet;
        WX.U.skyLight.value.copy(look.hor).lerp(look.zen, 0.3).multiplyScalar(0.8).addScalar(0.04 + WX.U.flash.value * 0.8);
        for (const m of wetMats) m.roughness = lerp(m.userData.dryRough, 0.18, wet * 0.85);
        M.glass.opacity = 0.16 + night * 0.08;
        // The sky's light on everything (redrawn when it has changed).
        const key = `${todNow.toFixed(2)}|${N.cover.toFixed(2)}|${N.dark.toFixed(2)}|${S.aurora.value.toFixed(2)}`;
        if (key !== envKey && t - envAt > 0.35) {
          envKey = key;
          envAt = t;
          const rt = pmrem.fromScene(envScene, 0, 0.1, 1000);
          scene.environment = rt.texture;
          scene.environmentIntensity = L.env * (1 - N.dark * 0.4);
          envRT?.dispose();
          envRT = rt;
        }
        sky.position.copy(camera.position);
        // The lake's mirror (the sky dome must sit round the mirrored eye).
        sky.position.copy(camera.position).setY(2 * TER.LAKE - camera.position.y);
        reflect();
        sky.position.copy(camera.position);
        WX.U.you.value.set(camera.position.x, camera.position.y, camera.position.z);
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
      };

      return {
        walls,
        blockers,
        barriers,
        floor,
        wallTop: 3.6, // plain walls block from wallBottom to wallTop (the
        wallBottom: -2.5, // ground floor); walls on other levels say so
        outdoors: api_outdoors,
        lightning,
        refl, // (tests)
        fire: FIRE,
        lander, // (tests)
        pad: PAD,
        city: skyCity.C,
        cityStart: PAD.start,
        update,
        // The lander takes the controls while you're in it (10-core.js).
        action: { label: "Climb in", run: () => lander.board() },
        onKey(code) {
          if (code === "KeyF") lander.board();
          if (code === "KeyV" && lander.st.flying) lander.st.view = 1 - lander.st.view;
        },
        onFire() { if (lander.st.flying && lander.st.climb <= 0) lander.st.view = 1 - lander.st.view; },
        drive: (dt, input) => lander.drive(dt, input),
        view: () => (lander.st.flying || lander.st.climb > 0 ? lander.view() : null),
      };
    },
    sound(A, R, api) {
      // Room tone inside; wind outside, rising with the weather and the gusts.
      const tone = A.filter("lowpass", 220, 0.5);
      const toneG = A.gain(0.04);
      A.hiss().connect(tone).connect(toneG).connect(A.bus);
      const windF = A.filter("lowpass", 400, 0.8);
      const windB = A.filter("highpass", 60, 0.5);
      const windG = A.gain(0);
      A.hiss().connect(windB).connect(windF).connect(windG).connect(A.bus);
      // Rain: a bright hiss outside; inside, a low drumming on the roof.
      const rainHi = A.filter("bandpass", 3200, 0.45);
      const rainHiG = A.gain(0);
      A.hiss().connect(rainHi).connect(rainHiG).connect(A.bus);
      const rainLo = A.filter("lowpass", 650, 0.7);
      const rainLoG = A.gain(0);
      A.hiss().connect(rainLo).connect(rainLoG).connect(A.bus);
      let outK = 0;
      // Night: crickets in the grass, and the garden's soft glass chimes,
      // with an echo off the valley. A chord rings as the wave of light
      // from the hall passes you.
      const ctx = A.ctx;
      const echo = ctx.createDelay(1.0);
      echo.delayTime.value = 0.41;
      const echoFb = A.gain(0.36);
      const echoF = A.filter("lowpass", 2200, 0.7);
      echo.connect(echoF).connect(echoFb).connect(echo);
      const echoOut = A.gain(0.55);
      echo.connect(echoOut).connect(A.bus);
      const chimes = A.gain(1);
      chimes.connect(A.bus);
      chimes.connect(echo);
      const ping = (f, when, vol, dur = 2.8) => {
        for (const [mult, v, d] of [[1, vol, dur], [2.76, vol * 0.22, dur * 0.45], [5.4, vol * 0.06, dur * 0.25]]) {
          const o = ctx.createOscillator();
          o.type = "sine";
          o.frequency.value = f * mult;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0, when);
          g.gain.linearRampToValueAtTime(v, when + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0004, when + d);
          o.connect(g).connect(chimes);
          o.start(when);
          o.stop(when + d + 0.1);
        }
      };
      const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
      const crickets = [-0.75, 0.15, 0.8].map((pan, i) => {
        const o = ctx.createOscillator();
        o.frequency.value = 4250 + i * 260;
        const g = ctx.createGain();
        g.gain.value = 0;
        const panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        o.connect(g).connect(panner).connect(A.bus);
        o.start();
        return { g, next: 0, rate: 0.85 + i * 0.31 };
      });
      let nextChime = 0;
      // The fire: a soft roar and crackles, louder as you come close.
      const roarF = A.filter("lowpass", 520, 0.6);
      const roarG = A.gain(0);
      A.hiss().connect(roarF).connect(roarG).connect(A.bus);
      const popBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.06), ctx.sampleRate);
      {
        const d = popBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.18));
      }
      const pop = (when, vol) => {
        const src = ctx.createBufferSource();
        src.buffer = popBuf;
        src.playbackRate.value = 0.6 + Math.random() * 1.2;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = 1400 + Math.random() * 3200;
        f.Q.value = 0.9;
        const g = ctx.createGain();
        g.gain.value = vol;
        src.connect(f).connect(g).connect(A.bus);
        src.start(when);
      };
      let waveR = 0;
      // Thunder: a crack if it's close, then a long rolling rumble, timed
      // by the distance (sound takes ~3 s a kilometre).
      function thunder(dist, k) {
        const ctx = A.ctx;
        const t0 = ctx.currentTime + dist / 343;
        const vol = Math.min(1.3, 520 / dist + 0.18) * (0.6 + 0.4 * k);
        const make = (type, f) => {
          const src = ctx.createBufferSource();
          src.buffer = audio.noise;
          src.loop = true;
          const flt = ctx.createBiquadFilter();
          flt.type = type;
          flt.frequency.value = f;
          const g = ctx.createGain();
          g.gain.value = 0;
          src.connect(flt).connect(g).connect(A.bus);
          return { src, flt, g };
        };
        const rumble = make("lowpass", dist < 900 ? 700 : 260);
        const sub = make("lowpass", 70);
        const g = rumble.g.gain;
        g.setValueAtTime(0, t0);
        if (dist < 900) { g.linearRampToValueAtTime(vol, t0 + 0.025); g.exponentialRampToValueAtTime(vol * 0.3, t0 + 0.45); }
        else g.linearRampToValueAtTime(vol * 0.55, t0 + 0.5);
        let tt = t0 + 0.5;
        for (let i = 0; i < 5; i++) {
          g.linearRampToValueAtTime(vol * (0.2 + Math.random() * 0.4) * Math.exp(-i * 0.3), tt + 0.25 + Math.random() * 0.5);
          tt += 0.5 + Math.random() * 0.9;
        }
        g.exponentialRampToValueAtTime(0.0008, tt + 2.5);
        rumble.flt.frequency.setValueAtTime(rumble.flt.frequency.value, t0);
        rumble.flt.frequency.exponentialRampToValueAtTime(120, tt + 2);
        sub.g.gain.setValueAtTime(0, t0);
        sub.g.gain.linearRampToValueAtTime(vol * 1.6, t0 + 0.3);
        sub.g.gain.exponentialRampToValueAtTime(0.0008, tt + 2.5);
        for (const n of [rumble, sub]) { n.src.start(t0, Math.random() * 1.5); n.src.stop(tt + 3); }
      }
      return {
        thunder,
        update(t, dt) {
          const out = api?.outdoors?.() ? 1 : 0;
          outK += (out - outK) * Math.min(1, dt * 2);
          const w = WX.U.wind.value;
          const g = WX.U.gust.value;
          const now = A.ctx.currentTime;
          windG.gain.setTargetAtTime((0.025 + w * 0.22 + g * 0.16) * (0.2 + outK * 0.8), now, 0.3);
          windF.frequency.setTargetAtTime((260 + w * 700 + g * 700) * (0.5 + outK * 0.5), now, 0.3);
          toneG.gain.setTargetAtTime(0.04 * (1 - outK * 0.7), now, 0.3);
          const rn = Math.min(1.3, WX.now.rain);
          rainHiG.gain.setTargetAtTime(rn * 0.1 * (0.12 + outK * 0.88), now, 0.4);
          rainLoG.gain.setTargetAtTime(rn * 0.13 * (0.45 + (1 - outK) * 0.55), now, 0.4);
          // The fire.
          const fk = api.fire?.k ?? 0;
          const fd = Math.hypot(R.player.x - (api.fire?.x ?? 0), R.player.z - (api.fire?.z ?? 0));
          const near = fk * clamp(1 - fd / 14, 0, 1) ** 2;
          roarG.gain.setTargetAtTime(near * 0.05, now, 0.3);
          if (near > 0.02 && Math.random() < near * 0.35) {
            pop(now + Math.random() * 0.03, near * (0.05 + Math.random() * 0.12));
            if (Math.random() < 0.3) pop(now + 0.03 + Math.random() * 0.05, near * 0.05);
          }
          // The night garden.
          const glow = WX.U.glow.value;
          const crK = glow * outK * (1 - Math.min(1, rn));
          for (const c of crickets) {
            if (now < c.next - 0.12) continue;
            const t0 = Math.max(now + 0.02, c.next);
            if (crK > 0.02) {
              for (let p = 0; p < 3; p++) {
                const s0 = t0 + p * 0.048;
                c.g.gain.setValueAtTime(0, s0);
                c.g.gain.linearRampToValueAtTime(0.014 * crK, s0 + 0.006);
                c.g.gain.linearRampToValueAtTime(0, s0 + 0.03);
              }
            }
            c.next = t0 + c.rate + Math.random() * 0.2;
          }
          const gk = glow * (0.25 + outK * 0.75) * (1 - Math.min(1, rn) * 0.6);
          if (now > nextChime && gk > 0.05) {
            ping(PENTA[Math.floor(Math.random() * PENTA.length)], now + 0.02, 0.022 * gk);
            nextChime = now + 2.2 + Math.random() * 5.5;
          }
          const tt = WX.U.time.value;
          const r = (tt * 9) % 150;
          const you = R.player;
          const dHall = Math.hypot(you.x, you.z - 24);
          if (r < waveR) waveR = 0;
          if (waveR <= dHall && r > dHall && gk > 0.05) {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => ping(f, now + 0.02 + i * 0.07, 0.018 * gk, 4));
          }
          waveR = r;
        },
      };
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
