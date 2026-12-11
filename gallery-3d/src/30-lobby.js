// ---------- Shared building pieces for rooms ----------

// Sky City altitude in metres (shared by both default and ?city=gemini;
// tune freely between 12000 and 25000).
const CITY_ALT = 18000;
// ?island=1 lifts the Gallery Hall onto a ~500 m floating rock island in the
// upper atmosphere a few km from the Sky City; the ground world sits below.
const ISLAND = /[?&]island=1/.test(location.search);
const GALLERY_ISLAND = {
  alt: 17800,     // floating rock altitude above the ground world (m)
  cityDist: 4200, // distance from Gallery Island to Sky City centre (m)
  radius: 205,    // ~410 m across floating island rock
  cx: 12,         // rock centre x (places hall, deck, lookout & bridge well inside with >120 m margin)
  cz: 22,         // rock centre z
  pondX: -72,     // SW spring pond x
  pondZ: -48,     // SW spring pond z
  fallTh: -2.42,  // SW rim angle for waterfall lip (framed left of Sky City)
};
const ALT_OFF = ISLAND ? GALLERY_ISLAND.alt : 0;
const GROUND_Y = -ALT_OFF;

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
  if (!door) { piece(-length / 2, length / 2, 0, height); skirt(-length / 2, length / 2); return g; }
  const a = door.x - door.half, b = door.x + door.half;
  piece(-length / 2, a, 0, height); piece(b, length / 2, 0, height); piece(a, b, door.h, height);
  skirt(-length / 2, a); skirt(b, length / 2);
  return g;
}

function doorFrame(color, half = DOOR_HALF, h = DOOR_H, depth = 0.3, w = 0.09) {
  const g = new THREE.Group();
  g.add(
    part(new THREE.BoxGeometry(w, h + w, depth), color, -half - w / 2, (h + w) / 2, 0),
    part(new THREE.BoxGeometry(w, h + w, depth), color, half + w / 2, (h + w) / 2, 0),
    part(new THREE.BoxGeometry(half * 2 + w * 2, w, depth), color, 0, h + w / 2, 0),
  );
  return g;
}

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

function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map(), victims = [];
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

// ---------- The land round the building (and ground world below) ----------
const TER = (() => {
  const hash = (x, z) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const vnoise = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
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
    for (const [x0, x1, z0, z1] of PADS) best = Math.min(best, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)));
    return best;
  }
  const LAKE = -900;
  function raw(x, z) {
    let h;
    if (x > -13) {
      const u = Math.max(0, x - 15);
      h = u * 0.15 + Math.max(0, u - 140) * 0.2;
    } else {
      const u = -x - 13, t = Math.min(1, u / 24);
      h = -36 * (1 - (1 - t) ** 3) - Math.max(0, u - 24) * 0.17;
      const s = sstep(55, 560, u);
      h -= 800 * s + (fbm(x / 70 + 8, z / 70, 3) - 0.5) * 110 * s * (1 - s) * 4;
      h = Math.max(h, LAKE - 1.5 + (fbm(x / 150, z / 150, 3) - 0.5) * 7);
      h += Math.max(0, u - 1250) * 0.12;
    }
    const dz = z - 22;
    h -= Math.max(0, Math.abs(dz) - 120) * 0.09;
    const r = Math.hypot(x, dz), amp = 3 + Math.min(1, r / 260) * 24;
    h += (fbm(x / 120 + 3.1, z / 120 - 1.7, 4) - 0.5) * amp * 2;
    h += (fbm(x / 21, z / 21, 3) - 0.5) * (1.4 + Math.min(1, r / 120) * 3);
    const e = ((x + 760) / 270) ** 2 + ((z - 80) / 640) ** 2 + (fbm(x / 140, z / 140, 3) - 0.5) * 0.9;
    if (e < 1.3) h = lerp(h, LAKE - 9, sstep(1.3, 0.6, e));
    const m = sstep(1300, 2900, r);
    if (m > 0) h += m * (ridged(x / 850, z / 850) * 700 + 60);
    return h;
  }
  const T = LOWER.terrace, G = LOWER.gallery;
  const notched = (x, z) => (x > LOWER.notchX && x < G.x0 && z > T.z0 - 0.05 && z < T.z1 + 0.05) || (x >= G.x0 && x < G.x1 + 0.2 && z > G.z0 - 0.2 && z < G.z1 + 0.2);
  const NOTCH_X = [LOWER.notchX, G.x0, G.x1 + 0.2].flatMap((e) => [e - 0.05, e + 0.05]);
  const NOTCH_Z = [T.z0 - 0.05, T.z1 + 0.05, G.z0 - 0.2, G.z1 + 0.2].flatMap((e) => [e - 0.05, e + 0.05]);
  function height(x, z) {
    const h = raw(x, z), d = padDist(x, z);
    const out = lerp(0, h, sstep(0, x < -12 ? 2.5 : 12, d));
    return notched(x, z) ? Math.min(out, LOWER.y - 0.5) : out;
  }
  // Floating Gallery Island rim & top height (?island=1)
  const islandRim = (th) => GALLERY_ISLAND.radius + 18 * Math.sin(3 * th + 0.5) + 12 * Math.cos(5 * th - 1.1) + 7 * Math.sin(7 * th + 2.0);
  const islandDist = (x, z) => {
    const dx = x - GALLERY_ISLAND.cx, dz = z - GALLERY_ISLAND.cz;
    const r = Math.hypot(dx, dz), rim = islandRim(Math.atan2(dz, dx));
    return rim - r; // > 0 inside the island, < 0 outside over the void
  };
  const fallR = islandRim(GALLERY_ISLAND.fallTh);
  const fallLipX = GALLERY_ISLAND.cx + Math.cos(GALLERY_ISLAND.fallTh) * fallR;
  const fallLipZ = GALLERY_ISLAND.cz + Math.sin(GALLERY_ISLAND.fallTh) * fallR;
  const islNotched = (x, z) =>
    (x > LOWER.notchX && x < G.x0 && z > T.z0 - 0.5 && z < T.z1 + 0.5) ||
    (x >= G.x0 && x < G.x1 + 0.6 && z > G.z0 - 2.2 && z < G.z1 + 2.2);
  function islandHeight(x, z) {
    const dEdge = islandDist(x, z);
    const dPad = padDist(x, z);
    let h;
    if (x > -13) {
      // Gentle rise east & behind the hall so the east bridge lands cleanly
      const u = Math.max(0, x - 15);
      h = Math.min(22, u * 0.14);
      const dx = x - GALLERY_ISLAND.cx - 48, dz = z - GALLERY_ISLAND.cz - 6;
      h += Math.max(0, 14 * (1 - Math.hypot(dx, dz) / 145));
      h += (fbm(x / 52 + 4.2, z / 52 - 2.1, 3) - 0.48) * 10 + (fbm(x / 18, z / 18, 2) - 0.5) * 2.0;
    } else {
      // West side steps down cleanly below the deck & lower terrace into a wide walkable rocky meadow
      const u = -x - 13;
      h = -11.5 * sstep(0, 15, u);
      h += (fbm(x / 48 + 2.1, z / 48 - 1.3, 3) - 0.5) * 8.5 + (fbm(x / 16, z / 16, 2) - 0.5) * 1.8;
    }
    h = lerp(0, h, sstep(0, x < -12 ? 2.5 : 10, dPad));
    // Shallow spring pond & rocky brook meandering to the SW cliff rim
    const dPond = Math.hypot(x - GALLERY_ISLAND.pondX, z - GALLERY_ISLAND.pondZ);
    if (dPond < 20) h -= (1 - sstep(6, 20, dPond)) * 2.4;
    const bdx = fallLipX - GALLERY_ISLAND.pondX, bdz = fallLipZ - GALLERY_ISLAND.pondZ;
    const blen2 = bdx * bdx + bdz * bdz || 1;
    const tBr = clamp(((x - GALLERY_ISLAND.pondX) * bdx + (z - GALLERY_ISLAND.pondZ) * bdz) / blen2, 0, 1);
    const bx = lerp(GALLERY_ISLAND.pondX, fallLipX, tBr) - Math.sin(tBr * Math.PI) * 9;
    const bz = lerp(GALLERY_ISLAND.pondZ, fallLipZ, tBr) + Math.sin(tBr * Math.PI) * 6;
    const dBrook = Math.hypot(x - bx, z - bz);
    if (dBrook < 11 && dPad > 6) h -= (1 - sstep(2.5, 11, dBrook)) * 3.0;
    // Softly round off at the outer cliff brow
    h -= (1 - sstep(0, 22, dEdge)) * 10 * sstep(2, 12, dPad);
    return islNotched(x, z) ? Math.min(h, LOWER.y - 0.6) : h;
  }
  return { height, raw, padDist, fbm, vnoise, hash, ridged, LAKE, NOTCH_X, NOTCH_Z, islandRim, islandDist, islandHeight };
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
    const W = LOBBY.half, H = LOBBY.height, LEN = LOBBY.length, Z0 = -1, FOYER = 10;
    const scene = R.scene;
    scene.userData.toneMapping = THREE.ACESFilmicToneMapping;
    scene.userData.exposure = 1;
    scene.fog = new THREE.FogExp2(0x9aa4b0, 0.0002);
    const fogBase = new THREE.Color();
    CLOUDS.setAltOffset(ALT_OFF);

    // ---------- Materials ----------
    const mottle = (seed, size, base, spread, blobs, grain, srgb = true) => canvasTex(size, size, (g, w, h) => {
      const r = rng(seed);
      g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h);
      for (let i = 0; i < blobs; i++) {
        const x = r() * w, y = r() * h, rad = (0.04 + r() * 0.18) * w, v = Math.round(base + (r() - 0.5) * spread);
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
          const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
          grad.addColorStop(0, `rgba(${v},${v},${v},0.35)`); grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
          g.fillStyle = grad; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
        }
      }
      const img = g.getImageData(0, 0, w, h);
      for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * grain; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
      g.putImageData(img, 0, 0);
    }, { srgb });
    const boards = (seed, base, n = 8) => canvasTex(512, 512, (g) => {
      const r = rng(seed);
      for (let i = 0; i < n; i++) {
        const v = (r() - 0.5) * 26;
        g.fillStyle = `rgb(${base[0] + v}, ${base[1] + v * 0.8}, ${base[2] + v * 0.6})`;
        g.fillRect((i * 512) / n, 0, 512 / n, 512);
        for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; g.fillRect((i * 512) / n + r() * (512 / n), 0, 1 + r() * 2, 512); }
        g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect((i * 512) / n, 0, 3, 512);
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
          const v = 150 + (r() - 0.5) * 24; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(x * 256, y * 128, 256, 128);
          g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x * 256, y * 128, 256, 3); g.fillRect(x * 256, y * 128, 3, 128);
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
      m.castShadow = material !== M.glass; m.receiveShadow = true; R.add(m);
      return m;
    };
    const panel = (w, h, material, x, y, z, ry = 0, rx = 0, uv = 0) => {
      const g = new THREE.PlaneGeometry(w, h);
      if (uv) scaleUV(g, w / uv, h / uv);
      const m = new THREE.Mesh(g, material);
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0, "YXZ");
      m.receiveShadow = true; m.castShadow = material !== M.glass; R.add(m);
      return m;
    };
    const outBench = (x0, x1, y, z0, z1) => {
      slab(x0, x1, y + 0.36, y + 0.44, z0, z1, M.glulam);
      const n = Math.max(2, Math.round((z1 - z0) / 1.8) + 1);
      for (let i = 0; i < n; i++) { const zz = z0 + 0.25 + ((z1 - z0 - 0.5) * i) / (n - 1); slab(x0 + 0.05, x1 - 0.05, y, y + 0.36, zz - 0.025, zz + 0.025, M.steel); }
    };

    // ---------- Sky and light ----------
    const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), WX.skyMat);
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    sky.add(createStarField(WX.skyU)); // real bright stars (round 22, 30a-sky-stars.js); follow the sky sphere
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
      // No 8192 shadow map at 4K: 4096 Ultra / 2048 High / 1024 Medium with
      // tighter frustum gives crisp shadows at a quarter of the depth cost.
      const sm = Math.min(Q.shadow, renderer.capabilities.maxTextureSize);
      sun.shadow.mapSize.set(sm, sm);
      const s0 = Q.ultra ? 92 : 64;
      Object.assign(sun.shadow.camera, { left: -s0, right: s0, top: s0, bottom: -s0, near: 10, far: 520 });
      sun.shadow.normalBias = 0.045; sun.shadow.bias = -0.0003;
    }
    const hemi = new THREE.HemisphereLight(0xbcd2ef, 0x4f4a3e, 0.9);
    scene.add(hemi);
    const SKY_X = 3, SKY_Z0 = 0.75, SKY_Z1 = LEN - 1.25;
    const skyLight = new THREE.RectAreaLight(0xdde8f5, 3, SKY_X * 2, SKY_Z1 - SKY_Z0);
    skyLight.position.set(0, H - 0.05, (SKY_Z0 + SKY_Z1) / 2); skyLight.rotation.x = -Math.PI / 2; R.add(skyLight);
    const lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffc98a, 0, 16, 1.6); R.add(l); return l; });

    // ---------- Ground World Group (sits at y = 0 normally, or y = -17800 in ?island=1) ----------
    const groundWorld = new THREE.Group();
    groundWorld.position.y = GROUND_Y;
    groundWorld.userData.keep = true;
    R.add(groundWorld);
    // Detailed near/mid ground geometry (hidden at high altitude so smooth Earth + clouds read cleanly)
    const groundDetail = new THREE.Group();
    groundDetail.userData.keep = true;
    groundWorld.add(groundDetail);

    const axis = (lo, hi, c, fine, coarse, ramp) => {
      const out = [];
      for (let p = c; p > lo; p -= fine + (coarse - fine) * Math.min(1, Math.abs(p - c) / ramp)) out.unshift(p);
      for (let p = c + fine; p < hi; p += fine + (coarse - fine) * Math.min(1, Math.abs(p - c) / ramp)) out.push(p);
      out.unshift(lo); out.push(hi);
      return out;
    };
    const tmpC = new THREE.Color();
    const colGrass = [new THREE.Color(0x4f6b2e), new THREE.Color(0x67803a), new THREE.Color(0x7d8a45)];
    const colRock = new THREE.Color(0x6e6a63), colRockDark = new THREE.Color(0x4f4b46);
    const colShore = new THREE.Color(0x8f8462), colBed = new THREE.Color(0x2d3a2c);
    const colSnow = new THREE.Color(0xe9edf2), colForest = new THREE.Color(0x3b5226);
    function faceColor(x, y, z, ny) {
      const n1 = TER.fbm(x / 60, z / 60, 2), slope = 1 - ny;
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
      const nx = xs.length, nz = zs.length, hs = new Float32Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hs[j * nx + i] = TER.height(xs[i], zs[j]) - (sink ? sink(xs[i], zs[j]) : 0);
      const tris = (nx - 1) * (nz - 1) * 2, pos = new Float32Array(tris * 9), col = new Float32Array(tris * 9);
      let o = 0;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
      const tri = (i0, j0, i1, j1, i2, j2) => {
        a.set(xs[i0], hs[j0 * nx + i0], zs[j0]); b.set(xs[i1], hs[j1 * nx + i1], zs[j1]); c.set(xs[i2], hs[j2 * nx + i2], zs[j2]);
        e1.subVectors(b, a); e2.subVectors(c, a);
        const ny = Math.abs(e1.cross(e2).normalize().y);
        const fc = faceColor((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3, ny);
        for (const v of [a, b, c]) { pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z; col[o] = fc.r; col[o + 1] = fc.g; col[o + 2] = fc.b; o += 3; }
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
    near.receiveShadow = true; groundDetail.add(near);
    const farXs = [], farZs = [];
    for (let x = -4400; x <= 3800; x += 58) farXs.push(x);
    for (let z = -4200; z <= 4300; z += 58) farZs.push(z);
    const inNear = (x, z, m) => x > NEAR.x0 + m && x < NEAR.x1 - m && z > NEAR.z0 + m && z < NEAR.z1 - m;
    const far = new THREE.Mesh(terrainGeo(farXs, farZs, (x, z) => (inNear(x, z, 60) ? 30 : 0)), landMat);
    groundDetail.add(far);

    // ---------- Far Layer & Curved Procedural Earth (0..560 km) ----------
    const FAR_K = { value: 16 };
    const ALT_OFF_U = { value: ALT_OFF };
    const farLayer = (m, key, kU = FAR_K, fadeOuter = false) => {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uFarK = kU;
        sh.uniforms.uAltOff = ALT_OFF_U;
        sh.uniforms.uCamAlt = WX.U.alt;
        const v = "varying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;\nuniform float uFarK;\nuniform float uAltOff;";
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${v}`).replace("#include <project_vertex>", `
          vec4 hzL = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            hzL = instanceMatrix * hzL;
          #endif
          vec3 hzW = (modelMatrix * hzL).xyz;
          vHzD = distance(hzW, cameraPosition);
          vHzY = hzW.y + uAltOff;
          vHzXZ = hzW.xz;
          vec4 mvPosition = viewMatrix * vec4(cameraPosition + (hzW - cameraPosition) / uFarK, 1.0);
          gl_Position = projectionMatrix * mvPosition;`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uCamAlt;\nvarying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;`).replace("#include <fog_fragment>", `
          #ifdef FOG_EXP2
            float hzK = 1.0 - exp(-fogDensity * vHzD * 0.95 * exp(-max(0.0, vHzY + 300.0) / 3200.0));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hzK);
            gl_FragColor.a = 1.0 - smoothstep(0.7, 0.97, hzK);
          #endif
          ${fadeOuter ? "gl_FragColor.a *= (1.0 - smoothstep(36500.0, 41500.0, length(vHzXZ - vec2(0.0, 22.0)))) * (1.0 - smoothstep(3500.0, 6200.0, uCamAlt));" : ""}`);
      };
      m.customProgramCacheKey = () => key;
      m.blending = THREE.CustomBlending;
      m.blendSrc = THREE.SrcAlphaFactor;
      m.blendDst = THREE.OneMinusSrcAlphaFactor;
      return m;
    };

    const HZ = { r0: 3500, r1: 42000, rings: Q.ultra ? 168 : Q.density >= 1 ? 120 : 84, segs: Q.ultra ? 1024 : Q.density >= 1 ? 768 : 448, k: 16 };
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

    // Shared precision-safe noise, horizon limb & cloud fields for Earth + Cloud Deck
    // (Claude, 12-06, Steven: "the last set was better ... a bit more volume") The round-6 swirling deck is
    // the default again, taller and with more steps; ?clouds=puff gives round 6b's puffy cumulus.
    const CLOUDS_V6 = !/[?&]clouds=puff/.test(location.search);
    const CLOUD_GLSL = `
const mat2 ROT2 = mat2(0.8, 0.6, -0.6, 0.8);
float chash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float cnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(chash(i), chash(i + vec2(1.0, 0.0)), f.x),
    mix(chash(i + vec2(0.0, 1.0)), chash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float cfbm3(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * cnoise(p); p = ROT2 * p * 2.04 + vec2(3.7, -2.1); a *= 0.5; }
  return s;
}
vec2 cloudSwirl(vec2 p, float t) {
  vec2 wp = p * 0.000046;
  float n1 = cnoise(wp + vec2(t * 0.0045, -t * 0.0032));
  float n2 = cnoise(ROT2 * wp * 2.1 + vec2(-t * 0.006, t * 0.0048) + 4.3);
  float a1 = (n1 * 0.68 + n2 * 0.32) * 6.283185;
  vec2 v1 = vec2(cos(a1), sin(a1));
  float a2 = cnoise(p * 0.00016 - v1 * 0.65 + vec2(t * 0.009, t * 0.007)) * 6.283185;
  vec2 v2 = vec2(cos(a2), sin(a2));
  return v1 * 2900.0 + v2 * 820.0;
}
vec2 cloudBase(vec2 p, vec2 sw, float t, float cov) {
  vec2 ps = p + sw;
  vec2 q0 = ps * 0.000056;
  float macro = cnoise(q0 + vec2(0.0, t * 0.003)) * 0.62
              + cnoise(ROT2 * q0 * 2.05 + vec2(3.1, -1.9 - t * 0.005)) * 0.38;
  vec2 q1 = ps * 0.00023 + vec2(t * 0.004, -t * 0.003);
  float b1 = 1.0 - abs(cnoise(q1) * 2.0 - 1.0);
  float b2 = 1.0 - abs(cnoise(ROT2 * q1 * 2.1 + vec2(5.7, 2.3 + t * 0.007)) * 2.0 - 1.0);
  float puffs = b1 * 0.58 + b2 * 0.42;
  puffs = puffs * puffs * (3.0 - 2.0 * puffs);
  vec2 q2 = ps * 0.00072 + vec2(-t * 0.008, t * 0.006);
  float fine = cnoise(q2) * 0.65 + cnoise(ROT2 * q2 * 2.25 + 9.1) * 0.35;
  float base = macro * 0.55 + puffs * 0.34 + fine * 0.16;
  float thresh = mix(0.69, 0.29, cov);
  float dens = smoothstep(thresh, thresh + 0.23, base);
  dens = smoothstep(0.04, 0.92, dens - (1.0 - fine) * 0.14 * (1.0 - dens));
  float topH = clamp(dens * (0.55 + 0.45 * puffs) + fine * 0.14 * dens, 0.0, 1.0);
  return vec2(dens, topH);
}
vec2 puffSwirl(vec2 p, float t) {
  vec2 wp = p * 0.000038;
  float a = (cnoise(wp + vec2(t * 0.0038, -t * 0.0026)) * 0.65
          +  cnoise(ROT2 * wp * 1.9 + vec2(-t * 0.0052, t * 0.0041) + 5.1) * 0.35) * 6.283185;
  return vec2(cos(a), sin(a)) * 1500.0;
}
vec2 puffCluster(vec2 p, vec2 sw, float t, float cov, float fineK) {
  vec2 qM = (p + sw) * 0.000052;
  float env = cnoise(qM + vec2(t * 0.0024, -t * 0.0018)) * 0.62
            + cnoise(ROT2 * qM * 2.05 + vec2(3.4 - t * 0.0035, 1.9 + t * 0.0028)) * 0.38;
  vec2 q1 = (p + sw * 0.55) * 0.00032;
  float domes1 = max(cnoise(q1 + vec2(t * 0.0045, -t * 0.0032)),
                     cnoise(ROT2 * q1 * 1.17 + vec2(5.3 - t * 0.0038, 2.7 + t * 0.0042)));
  vec2 q2 = (p + sw * 0.30) * 0.00074;
  float domes2 = max(cnoise(q2 + vec2(-t * 0.006, t * 0.005)),
                     cnoise(ROT2 * q2 * 1.19 + vec2(8.1 + t * 0.005, -4.4 - t * 0.006)));
  float turrets = mix(0.55, cnoise(p * 0.00185 + vec2(t * 0.009, -t * 0.007)), fineK);
  float shape = env * 0.50 + domes1 * 0.30 + domes2 * 0.14 + turrets * 0.06;
  float thresh = mix(0.74, 0.38, cov);
  float mask = smoothstep(thresh, thresh + 0.19, shape);
  float lobeH = smoothstep(0.32, 0.92, domes1 * 0.62 + domes2 * 0.38);
  float topH = clamp(sqrt(mask) * (0.45 + 0.55 * lobeH) + (turrets - 0.5) * 0.14 * mask, 0.0, 1.0);
  return vec2(mask, topH);
}
vec3 skyLimb(vec3 dir, vec3 sd) {
  float dayK = smoothstep(-0.14, 0.14, sd.y);
  float twiK = smoothstep(-0.18, 0.0, sd.y) * (1.0 - smoothstep(0.04, 0.22, sd.y));
  float sw = pow(max(dot(normalize(vec3(dir.x, 0.0, dir.z) + vec3(1e-5, 0.0, 0.0)), normalize(vec3(sd.x, 0.0, sd.z) + vec3(1e-5, 0.0, 0.0))), 0.0), 3.0);
  vec3 lDay = vec3(0.32, 0.64, 1.0) * (0.95 + 0.35 * sw * twiK);
  vec3 lTwi = vec3(0.95, 0.42, 0.22) * sw + vec3(0.18, 0.32, 0.65) * (1.0 - sw);
  vec3 lNight = vec3(0.015, 0.035, 0.09);
  vec3 lc = mix(lNight, mix(lTwi, lDay, smoothstep(-0.02, 0.16, sd.y)), smoothstep(-0.16, 0.02, sd.y));
  vec3 below = mix(vec3(0.01, 0.018, 0.04), mix(vec3(0.16, 0.34, 0.58), vec3(0.26, 0.44, 0.68), dayK), smoothstep(-0.14, 0.1, sd.y));
  return mix(below, lc * 1.18, 0.68);
}
`;
    const earthU = {
      uEarthK: { value: 128 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color(1, 1, 1) },
      uHemiCol: { value: new THREE.Color(0.4, 0.5, 0.7) },
      uFogCol: { value: new THREE.Color(0.6, 0.68, 0.78) },
      uNight: { value: 0 },
      uMoonVis: { value: 0 },
      uAlt: WX.U.alt,
      uTime: WX.U.time,
      uWindOff: { value: new THREE.Vector2() },
      uWeatherHere: { value: 1 },
      uCloudCov: { value: 0.36 },
      uCloudDeckK: { value: 0 },
      uDark: { value: 0 },
      uPeakXZ: { value: new THREE.Vector2(-8500, -1200) },
      uFrame: { value: 0 },
    };
    const buildCurvedCap = (rads, segs, yAt) => {
      const RE = 6371000, rows = [];
      for (let i = 0; i < rads.length; i++) {
        const r = rads[i], row = [], curve = (r * r) / (2 * RE);
        for (let j = 0; j < segs; j++) {
          const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2, x = Math.cos(a) * r, z = 22 + Math.sin(a) * r;
          row.push([x, yAt(r, curve), z]);
        }
        rows.push(row);
      }
      const tris = (rads.length - 1) * segs * 2, pos = new Float32Array(tris * 9), nrm = new Float32Array(tris * 9);
      let po = 0;
      const va = new THREE.Vector3();
      const pushTri = (A, B, C2) => {
        for (const v of [A, B, C2]) {
          pos[po] = v[0]; pos[po + 1] = v[1]; pos[po + 2] = v[2];
          va.set(v[0] / RE, 1, (v[2] - 22) / RE).normalize();
          nrm[po] = va.x; nrm[po + 1] = va.y; nrm[po + 2] = va.z;
          po += 3;
        }
      };
      for (let i = 0; i < rads.length - 1; i++) for (let j = 0; j < segs; j++) {
        const a = rows[i][j], b = rows[i][(j + 1) % segs], c = rows[i + 1][j], d = rows[i + 1][(j + 1) % segs];
        pushTri(a, b, c); pushTri(b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
      return g;
    };
    const earth = (() => {
      const rads = [0, 1800, 4200, 9500, 18000, 28000, 35500, 38800, 41800];
      const outerRings = Q.ultra ? 96 : Q.density >= 1 ? 66 : 46;
      for (let i = 1; i <= outerRings; i++) rads.push(41800 * Math.pow(560000 / 41800, i / outerRings));
      const g = buildCurvedCap(rads, Q.ultra ? 256 : Q.density >= 1 ? 192 : 128, (r, curve) => -220 - curve - (r > 3200 && r < 38500 ? 75 * (1 - smooth(r, 34500, 38500)) : 0));
      const hiDetail = Q.ultra ? 2 : Q.density >= 1 ? 1 : 0;
      const m = new THREE.ShaderMaterial({
        uniforms: earthU, side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec3 vEW;
varying vec3 vEN;
varying float vED;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vEW = w;
  vEN = normalize(mat3(modelMatrix) * normal);
  vED = distance(w, cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
}`,
        fragmentShader: `
#define EARTH_HI ${hiDetail}
#define CLOUDS_V6 ${CLOUDS_V6 ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uAlt, uTime, uWeatherHere, uCloudCov, uCloudDeckK;
uniform vec2 uWindOff, uPeakXZ;
varying vec3 vEW;
varying vec3 vEN;
varying float vED;
${CLOUD_GLSL}
float ridgedMtn(vec2 p) {
  float s = 0.0, a = 0.56;
#if EARTH_HI >= 2
  for (int i = 0; i < 5; i++) {
#else
  for (int i = 0; i < 4; i++) {
#endif
    float n = 1.0 - abs(cnoise(p) * 2.0 - 1.0);
    s += a * n * n;
    p = ROT2 * p * 2.12 + vec2(4.3, -3.1);
    a *= 0.48;
  }
  return s;
}
float landElevCore(vec2 p, vec2 w, out float mtnMask) {
  float macro = cfbm3(p * 0.0000105 + w * 0.72 + vec2(2.1, -1.3));
  float bays = cfbm3(p * 0.000044 + w * 0.35 - vec2(3.8, 5.2)) - 0.5;
  float swSea = dot(p - vec2(0.0, 22.0), vec2(-0.52, -0.854));
  float coastBias = 0.16 * (1.0 - smoothstep(14000.0, 42000.0, length(p - vec2(0.0, 22.0))))
                  - 0.28 * smoothstep(26000.0, 62000.0, swSea + bays * 28000.0);
  float base = (macro - 0.455) * 1.35 + bays * 0.24 + coastBias;
  float rRange = ridgedMtn(p * 0.000055 + w * 0.4 + vec2(3.3, -1.7));
  float westBelt = smoothstep(-2000.0, -7500.0, p.x) * (1.0 - smoothstep(14000.0, 32000.0, length(p - vec2(-11000.0, 0.0))));
  float peakD = length(p - uPeakXZ);
  float dragonMassif = exp(-peakD * peakD / 4.2e7) * (0.55 + 0.65 * rRange);
  float distChain = smoothstep(0.14, 0.45, base) * smoothstep(0.46, 0.78, cnoise(p * 0.000024 + vec2(7.2, -3.5)));
  mtnMask = clamp(dragonMassif * 1.15 + westBelt * 0.72 * smoothstep(0.32, 0.82, rRange) + distChain * smoothstep(0.34, 0.85, rRange), 0.0, 1.35);
  float elev = base + mtnMask * (0.42 + 0.52 * rRange);
#if EARTH_HI >= 2
  float spur = 1.0 - abs(cnoise(ROT2 * p * 0.00028 + vec2(-4.1, 6.3)) * 2.0 - 1.0);
  elev += mtnMask * spur * spur * 0.085 * (1.0 - smoothstep(35000.0, 150000.0, vED));
#endif
  return elev;
}
float landElev(vec2 p, out vec2 wOut, out float mtnMask, out float riverMask, out float glacialMask) {
  wOut = vec2(cfbm3(p * 0.000018 + vec2(1.4, -2.7)), cfbm3(p * 0.000018 + vec2(-5.2, 4.1))) - 0.5;
  float elev = landElevCore(p, wOut, mtnMask);
  // Glacial Lake basin at (-760, 80) matching the ground world
  vec2 gp = vec2((p.x + 760.0) / 520.0, (p.y - 80.0) / 1120.0);
  float gd = length(gp) + (cnoise(p * 0.0014 + 2.1) - 0.5) * 0.34;
  glacialMask = 1.0 - smoothstep(0.78, 1.02, gd);
  elev = mix(elev, 0.04, smoothstep(1.9, 0.85, gd));
  // Meandering rivers & tributaries carving lowlands to the sea
  vec2 rw = wOut * 14000.0;
  float r1 = abs(cfbm3((p + rw * 0.45) * 0.000048 + vec2(6.1, -4.3)) - 0.5);
  float w1 = mix(0.0032, 0.0095, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv1 = (1.0 - smoothstep(w1 * 0.45, w1, r1)) * smoothstep(0.002, 0.04, elev) * (1.0 - smoothstep(0.36, 0.58, elev));
  float riv2 = 0.0;
#if EARTH_HI
  float r2 = abs(cfbm3((p + rw * 0.25) * 0.000125 + vec2(-2.9, 8.4)) - 0.5);
  float w2 = mix(0.0024, 0.0058, 1.0 - smoothstep(0.03, 0.38, elev));
  riv2 = (1.0 - smoothstep(w2 * 0.4, w2, r2)) * smoothstep(0.01, 0.06, elev) * (1.0 - smoothstep(0.42, 0.62, elev)) * 0.85;
#endif
#if EARTH_HI >= 2
  float r3 = abs(cfbm3((p + rw * 0.14) * 0.00028 + vec2(5.4, -7.2)) - 0.5);
  float w3 = mix(0.0018, 0.0040, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv3 = (1.0 - smoothstep(w3 * 0.38, w3, r3)) * smoothstep(0.012, 0.05, elev) * (1.0 - smoothstep(0.38, 0.56, elev)) * (1.0 - smoothstep(32000.0, 95000.0, vED)) * 0.72;
  riverMask = clamp(max(max(riv1, riv2), riv3), 0.0, 1.0) * (1.0 - smoothstep(250000.0, 440000.0, vED));
#else
  riverMask = clamp(max(riv1, riv2), 0.0, 1.0) * (1.0 - smoothstep(180000.0, 340000.0, vED));
#endif
  elev -= riverMask * 0.035;
  return elev;
}
void main() {
  vec2 p = vEW.xz;
  vec2 wWarp;
  float mtnMask, riverMask, glacialMask;
  float elev = landElev(p, wWarp, mtnMask, riverMask, glacialMask);
  // Distance-adaptive finite-difference relief normal (reuses 55 km warp wWarp & skips river cost)
#if EARTH_HI >= 2
  float eps = clamp(vED * 0.0014, 24.0, 700.0);
  float reliefScale = mix(2250.0, 960.0, smoothstep(35000.0, 240000.0, vED));
#else
  float eps = clamp(vED * 0.0024, 48.0, 950.0);
  float reliefScale = mix(1750.0, 820.0, smoothstep(25000.0, 180000.0, vED));
#endif
  float dm1, dm2;
  float ex = landElevCore(p + vec2(eps, 0.0), wWarp, dm1);
  float ez = landElevCore(p + vec2(0.0, eps), wWarp, dm2);
  vec2 grad = vec2(ex - elev, ez - elev) / eps;
  vec3 Nland = normalize(vEN + vec3(-grad.x * reliefScale, 0.0, -grad.y * reliefScale));
  float slope = clamp(length(grad) * reliefScale * 0.72, 0.0, 1.0);

  // Water masks: ocean, glacial lake, lowland lakes, rivers
  float sea = 1.0 - smoothstep(-0.012, 0.012, elev);
  float shelf = smoothstep(-0.22, -0.004, elev) * sea;
  float regLake = (1.0 - smoothstep(0.038, 0.058, elev + (cnoise(p * 0.00024 + 5.1) - 0.5) * 0.09)) * (1.0 - sea) * smoothstep(0.55, 0.78, cnoise(p * 0.000095 - 2.3));
  float inlandWater = clamp(max(glacialMask, max(riverMask, regLake * 0.9)), 0.0, 1.0);
  float isWater = clamp(max(sea, inlandWater), 0.0, 1.0);

  // Multi-scale micro-detail for straight-down crispness
  float detMed = cnoise(p * 0.00055 + vec2(1.9, -4.1));
  float detFine = cnoise(p * 0.0028 - vec2(6.3, 2.4)) * 0.62 + cnoise(p * 0.0085 + vec2(3.1, 7.7)) * 0.38;
#if EARTH_HI >= 2
  float detailFade = 1.0 - smoothstep(65000.0, 210000.0, vED);
  float nearFade = 1.0 - smoothstep(22000.0, 78000.0, vED);
  float detMicro = cnoise(p * 0.024 + vec2(-2.7, 5.1));
  detFine = mix(detFine, detFine * 0.72 + detMicro * 0.28, nearFade);
#else
  float detailFade = 1.0 - smoothstep(35000.0, 120000.0, vED);
#endif

  // Agricultural patchwork fields (rotated parcel grids + hedgerow lines in gentle lowlands)
  vec2 fWarp = vec2(cnoise(p * 0.00022), cnoise(p * 0.00022 + 7.3)) * 280.0;
  vec2 fp = (ROT2 * p + fWarp) * 0.00118;
  vec2 fId = floor(fp), fUv = fract(fp);
  float fh = chash(fId);
  vec3 fieldCol = fh < 0.24 ? vec3(0.11, 0.24, 0.075)
                : fh < 0.48 ? vec3(0.19, 0.30, 0.105)
                : fh < 0.70 ? vec3(0.36, 0.32, 0.165)
                : fh < 0.86 ? vec3(0.25, 0.19, 0.12)
                            : vec3(0.27, 0.30, 0.16);
  float hedge = smoothstep(0.0, 0.065, min(min(fUv.x, 1.0 - fUv.x), min(fUv.y, 1.0 - fUv.y)));
  fieldCol *= mix(0.68, 1.0, mix(1.0, hedge, detailFade * 0.85));
#if EARTH_HI >= 2
  // Sub-parcels, plowed crop furrows & dark tree hedgerows straight below
  float furrow = sin((fh > 0.5 ? fUv.x : fUv.y) * 50.265 + fh * 6.28) * 0.5 + 0.5;
  float subEdge = smoothstep(0.0, 0.05, abs(fract((fh > 0.45 ? fUv.x : fUv.y) * 2.0) - 0.5));
  fieldCol *= mix(1.0, 0.91 + furrow * 0.16, nearFade * 0.85);
  fieldCol *= mix(0.76, 1.0, mix(1.0, subEdge, nearFade * 0.7));
#endif
  fieldCol *= 0.86 + detFine * 0.28;

  // Forests, foothills, alpine rock & snow
  float forestPatch = cfbm3(p * 0.00018 + vec2(9.2, -3.4));
  float forestMask = smoothstep(0.42, 0.66, forestPatch + smoothstep(0.16, 0.42, elev) * 0.28) * (1.0 - smoothstep(0.50, 0.72, elev));
  vec3 forestCol = mix(vec3(0.055, 0.13, 0.052), vec3(0.11, 0.185, 0.068), detMed) * (0.82 + detFine * 0.34);
  vec3 land = mix(fieldCol, forestCol, clamp(forestMask + smoothstep(0.22, 0.46, slope) * 0.45, 0.0, 1.0));
  // Coastal sand / shingle fringe
  float beach = smoothstep(0.032, 0.002, elev) * (1.0 - sea) * (1.0 - smoothstep(0.15, 0.38, slope));
  land = mix(land, vec3(0.48, 0.44, 0.33), beach * 0.72);
  // Towns & settlements (grey patches on gentle lowlands & near rivers/coast)
  float flatOk = (1.0 - sea) * (1.0 - inlandWater) * (1.0 - smoothstep(0.16, 0.34, elev)) * (1.0 - smoothstep(0.16, 0.35, slope));
  float townZone = cnoise(p * 0.00012 + vec2(11.3, -6.2)) * 0.65 + cnoise(p * 0.00038 - vec2(4.1, 8.7)) * 0.35;
  float townMask = smoothstep(0.65, 0.77, townZone + riverMask * 0.08 + beach * 0.05) * flatOk;
  vec2 stGrid = abs(fract(ROT2 * p * 0.0065) - 0.5);
  float streets = smoothstep(0.04, 0.11, min(stGrid.x, stGrid.y));
#if EARTH_HI >= 2
  // Regional highway & country road network connecting lowlands and towns
  float rd1 = abs(cfbm3(p * 0.000072 + vec2(3.1, -5.4)) - 0.5);
  float rd2 = abs(cfbm3(ROT2 * p * 0.000175 + vec2(-7.3, 2.9)) - 0.5);
  float hwy = (1.0 - smoothstep(0.0015, 0.0036, rd1)) * flatOk * detailFade;
  float secRd = (1.0 - smoothstep(0.0013, 0.0030, rd2)) * flatOk * nearFade * 0.68;
  float roadMask = clamp(max(hwy, secRd), 0.0, 1.0);
  land = mix(land, vec3(0.36, 0.35, 0.34) * (0.9 + detMicro * 0.2), roadMask * 0.85);
  // Finer city blocks & varied roof hues
  vec2 blkP = ROT2 * p * 0.0155;
  vec2 blkG = abs(fract(blkP) - 0.5);
  float blocks = smoothstep(0.05, 0.14, min(blkG.x, blkG.y));
  float rH = chash(floor(blkP));
  vec3 roofCol = rH < 0.35 ? vec3(0.45, 0.37, 0.32) : rH < 0.7 ? vec3(0.42, 0.42, 0.41) : vec3(0.33, 0.35, 0.38);
  vec3 townCol = mix(vec3(0.22, 0.22, 0.24), roofCol, mix(streets * 0.65 + detFine * 0.35, streets * blocks * 0.8 + detFine * 0.2, nearFade));
#else
  vec3 townCol = mix(vec3(0.27, 0.27, 0.28), vec3(0.41, 0.40, 0.38), streets * 0.65 + detFine * 0.35);
#endif
  land = mix(land, townCol, townMask * 0.88);
  // Alpine granite/slate rock & snow-capped peaks (rock stays exposed on sheer cliffs!)
  vec3 rockCol = mix(vec3(0.21, 0.21, 0.22), vec3(0.40, 0.37, 0.33), detMed) * (0.78 + detFine * 0.42);
  float rockMask = clamp(smoothstep(0.38, 0.62, elev) * 0.85 + smoothstep(0.34, 0.62, slope), 0.0, 1.0);
  land = mix(land, rockCol, rockMask);
  float snowLine = 0.54 + (detMed - 0.5) * 0.12 + slope * 0.22;
  float snowMask = smoothstep(snowLine, snowLine + 0.14, elev + mtnMask * 0.14) * (1.0 - smoothstep(0.55, 0.84, slope));
  land = mix(land, vec3(0.86, 0.90, 0.96) * (0.94 + detFine * 0.08), snowMask);

  // Water colors: deep ocean, turquoise coastal shallows, bright alpine Glacial Lake & rivers
  vec3 deepOcean = vec3(0.018, 0.058, 0.135);
  vec3 coastWater = vec3(0.045, 0.185, 0.255);
  vec3 oceanCol = mix(deepOcean, coastWater, pow(shelf, 1.35) * (0.75 + 0.25 * detMed));
#if EARTH_HI >= 2
  // Animated lacy coastline surf foam & shallow reef turquoise
  float surfZone = smoothstep(-0.022, -0.003, elev) * (1.0 - smoothstep(-0.001, 0.006, elev)) * sea;
  float waveLine = sin(elev * 520.0 - uTime * 1.15 + cnoise(p * 0.0022) * 5.0) * 0.5 + 0.5;
  float surfFoam = surfZone * smoothstep(0.45, 0.88, waveLine * (0.65 + 0.35 * detFine)) * (1.0 - smoothstep(28000.0, 140000.0, vED));
  oceanCol = mix(oceanCol, vec3(0.76, 0.86, 0.90), surfFoam * 0.72);
#endif
  vec3 inlandCol = mix(vec3(0.032, 0.11, 0.175), vec3(0.065, 0.22, 0.29), glacialMask * 0.78 + riverMask * 0.25);
  vec3 waterCol = mix(inlandCol, oceanCol, sea);
  vec3 albedo = mix(land, waterCol, isWater);

  // Lighting: 3D relief shading + valley cavity AO + synchronized cloud shadows!
#if EARTH_HI >= 2
  vec2 wq = p * 0.0045 + vec2(uTime * 0.035, -uTime * 0.024);
  float wn1 = cnoise(wq) - 0.5;
  float wn2 = cnoise(ROT2 * wq * 2.4 + vec2(-uTime * 0.05, uTime * 0.04)) - 0.5;
  vec3 Nwater = normalize(vEN + vec3(wn1 * 0.055 + wn2 * 0.03, 0.0, wn2 * 0.055 - wn1 * 0.03) * (0.35 + 0.65 * detailFade));
  vec3 N = normalize(mix(Nland, Nwater, isWater * 0.94));
#else
  vec3 N = normalize(mix(Nland, vEN, isWater * 0.92));
#endif
  vec3 V = normalize(cameraPosition - vEW);
  float ndl = max(dot(N, uSunDir), 0.0);
  float flatSun = max(dot(vEN, uSunDir), 0.0);
  // Gently lift low-angle golden hour raking sun so flat fields & relief both read richly
  float sunLift = mix(1.0, 1.75, 1.0 - smoothstep(0.06, 0.42, uSunDir.y));
  float valleyAO = mix(0.62, 1.0, smoothstep(0.08, 0.55, elev + (1.0 - slope) * 0.35));

  // Real sun-projected cloud shadows on the ground!
  float cloudShadow = 0.0;
  if (uCloudDeckK > 0.01 && uSunDir.y > -0.04) {
    float shDist = clamp(2600.0 / max(uSunDir.y, 0.20), 1600.0, 9500.0);
    vec2 pSh = p + uSunDir.xz * shDist - uWindOff;
#if CLOUDS_V6
    vec2 swSh = cloudSwirl(pSh, uTime);
    vec2 cbSh = cloudBase(pSh, swSh, uTime, uCloudCov);
#else
    vec2 swSh = puffSwirl(pSh, uTime);
    vec2 cbSh = puffCluster(pSh, swSh, uTime, uCloudCov, 0.4);
#endif
#if EARTH_HI >= 2
    cloudShadow = cbSh.x * uCloudDeckK * (1.0 - smoothstep(290000.0, 485000.0, vED));
#else
    cloudShadow = cbSh.x * uCloudDeckK * (1.0 - smoothstep(220000.0, 400000.0, vED));
#endif
  }
  float sunVis = mix(1.0, 0.14, cloudShadow);
  vec3 lit = albedo * (uHemiCol * (0.95 * valleyAO) + uSunCol * (ndl * sunLift) * sunVis);

  // Crisp solar specular glint on ocean, Glacial Lake & winding rivers!
  if (isWater > 0.02 && uSunDir.y > -0.04) {
    vec3 H = normalize(uSunDir + V);
    float ndh = max(dot(N, H), 0.0);
#if EARTH_HI >= 2
    float glint = (pow(ndh, 160.0) * 2.6 + pow(ndh, 24.0) * 0.30) * isWater * sunVis * smoothstep(-0.04, 0.08, flatSun);
#else
    float glint = (pow(ndh, 96.0) * 1.9 + pow(ndh, 18.0) * 0.22) * isWater * sunVis * smoothstep(-0.04, 0.08, flatSun);
#endif
    lit += uSunCol * glint;
  }

  // Night city lights on town patches + faint road sparks
  if (uNight > 0.02) {
    float sparks = pow(cnoise(p * 0.0022), 2.8) * townMask;
#if EARTH_HI >= 2
    float microSparks = pow(cnoise(p * 0.0075), 3.0) * townMask * nearFade;
    float roadGlow = roadMask * 0.55 + smoothstep(0.84, 0.96, 1.0 - abs(cnoise(p * 0.00034 + 3.1) - 0.5) * 14.0) * flatOk * 0.22;
    float fadeN = 1.0 - smoothstep(280000.0, 520000.0, vED);
    lit += mix(vec3(1.0, 0.64, 0.26), vec3(1.0, 0.92, 0.72), clamp(sparks + microSparks, 0.0, 1.0)) * (townMask * 0.55 + sparks * 1.6 + microSparks * 1.4 + roadGlow) * uNight * fadeN;
#else
    float roadGlow = smoothstep(0.84, 0.96, 1.0 - abs(cnoise(p * 0.00034 + 3.1) - 0.5) * 14.0) * flatOk * 0.25;
    float fadeN = 1.0 - smoothstep(220000.0, 480000.0, vED);
    lit += mix(vec3(1.0, 0.64, 0.26), vec3(1.0, 0.88, 0.62), sparks) * (townMask * 0.55 + sparks * 1.6 + roadGlow) * uNight * fadeN;
#endif
  }

  // Physically grounded aerial perspective: crystal-clear straight down, blue Rayleigh haze toward horizon!
  vec3 viewDir = normalize(vEW - cameraPosition);
  float viewCos = max(abs(dot(V, vEN)), 0.045);
  float airmass = clamp(1.0 / viewCos, 1.0, 26.0);
  float slantKm = min(vED * 0.001, 520.0);
  vec3 limbCol = mix(skyLimb(viewDir, uSunDir), uFogCol, uWeatherHere * 0.85);
#if EARTH_HI >= 2
  vec3 trans = exp(-vec3(0.011, 0.023, 0.048) * (max(airmass - 0.60, 0.0) * 0.95 + slantKm * 0.025));
  float limbEdge = smoothstep(275000.0, 525000.0, vED);
#else
  vec3 trans = exp(-vec3(0.014, 0.028, 0.056) * (max(airmass - 0.55, 0.0) * 1.05 + slantKm * 0.032));
  float limbEdge = smoothstep(210000.0, 485000.0, vED);
#endif
  float lowFog = uWeatherHere * (1.0 - exp(-slantKm * 0.035));
  lit = lit * trans + limbCol * (vec3(1.0) - trans);
  lit = mix(lit, limbCol, clamp(max(limbEdge, lowFog), 0.0, 1.0));

  gl_FragColor = vec4(lit, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9.5; mesh.userData.keep = true;
      groundWorld.add(mesh);
      return mesh;
    })();

    // ---------- High-Altitude 3D Raymarched Cumulus & Swirling Stratocumulus Deck ----------
    // Rendered into a half-resolution offscreen buffer with temporal reprojection
    // + 3x3 neighborhood clamping, then bilaterally composited onto the curved cap
    // at renderOrder -9.35 (cuts 4K raymarch cost by ~8-10x while looking smoother!).
    const cloudDeck = (() => {
      const CLOUD_TOP = Q.ultra ? 4200 : 3600;
      const rads = [0, 3000, 7500, 14000, 24000, 38000];
      const outerRings = Q.ultra ? 48 : Q.density >= 1 ? 30 : 20;
      const maxR = Q.ultra ? 520000 : 460000;
      for (let i = 1; i <= outerRings; i++) rads.push(38000 * Math.pow(maxR / 38000, i / outerRings));
      const g = buildCurvedCap(rads, Q.ultra ? 192 : Q.density >= 1 ? 128 : 80, (_r, curve) => CLOUD_TOP - curve);
      // Temporal accumulation across frames effectively multiplies step count by ~4x,
      // so 20 steps on Ultra / 12 on High looks cleaner than 40 single-frame steps!
      const stepsV6 = Q.ultra ? 20 : Q.density >= 1 ? 12 : Q.density >= 0.6 ? 9 : 6;
      const stepsPuff = Q.ultra ? 20 : Q.density >= 1 ? 13 : Q.density >= 0.6 ? 9 : 6;
      const shTaps = Q.ultra ? 3 : Q.density >= 0.6 ? 2 : 1;
      const fragV6 = `
#define CLOUD_STEPS ${stepsV6}
#define CLOUD_SH_TAPS ${shTaps}
#define CLOUD_ULTRA ${Q.ultra ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark, uFrame;
uniform vec2 uWindOff;
varying vec3 vCW;
varying vec3 vCN;
${CLOUD_GLSL}
float hgPhase(float cosT, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosT, 0.05), 1.5));
}
void main() {
  if (uCloudDeckK < 0.004) discard;
  vec3 toFrag = vCW - cameraPosition;
  float dist = length(toFrag);
#if CLOUD_ULTRA
  float distFade = 1.0 - smoothstep(250000.0, 505000.0, dist);
#else
  float distFade = 1.0 - smoothstep(180000.0, 410000.0, dist);
#endif
  if (distFade < 0.004) discard;
  vec3 rd = toFrag / max(dist, 1.0);
#if CLOUD_ULTRA
  float downCos = max(-rd.y, 0.14);
  float slabH = 3100.0;
  float rayLen = min(slabH / downCos, 14500.0);
  float effLen = min(rayLen, mix(5200.0, 2600.0, smoothstep(65000.0, 280000.0, dist)));
  float effStep = effLen / float(CLOUD_STEPS);
  float fineK = 1.0 - smoothstep(45000.0, 175000.0, dist);
#else
  float downCos = max(-rd.y, 0.12);
  float slabH = 2300.0; // (was 1600: taller clouds, more volume)
  float rayLen = min(slabH / downCos, 12000.0);
  float stepLen = rayLen / float(CLOUD_STEPS);
  float effStep = mix(min(stepLen, 420.0), 190.0, smoothstep(55000.0, 220000.0, dist));
#endif

  vec2 sw = cloudSwirl(vCW.xz - uWindOff, uTime);
  vec2 sunStepXZ = uSunDir.xz / max(uSunDir.y + 0.16, 0.22);
  float cosT = dot(rd, uSunDir);
  float phase = mix(hgPhase(cosT, 0.58), hgPhase(cosT, -0.22), 0.35);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy + vec2(uFrame * 5.588238, uFrame * 3.171923), vec2(0.06711056, 0.00583715))));

  float stormFlash = 0.0;
  if (uDark > 0.62) {
    vec2 cell = floor((vCW.xz - uWindOff) * 0.000075);
    float slot = floor(uTime * 2.1 + chash(cell) * 19.0);
    float trig = step(0.985, chash(cell + slot * 7.13));
    stormFlash = trig * pow(1.0 - fract(uTime * 2.1 + chash(cell) * 19.0), 3.0) * smoothstep(0.62, 0.9, uDark);
  }

  float trans = 1.0;
  vec3 accum = vec3(0.0);
  float sunUp = smoothstep(-0.08, 0.05, uSunDir.y);
  vec3 moonTop = vec3(0.10, 0.13, 0.21) * uMoonVis;

  for (int i = 0; i < CLOUD_STEPS; i++) {
    float fi = (float(i) + jitter) / float(CLOUD_STEPS);
    float h = 1.0 - fi;
    vec3 sp = vCW + rd * (fi * rayLen);
    vec2 pW = sp.xz - uWindOff;
    vec2 cb = cloudBase(pW, sw, uTime, uCloudCov);
#if CLOUD_ULTRA
    if (cb.x > 0.005) {
      float billow = 1.0 - abs(cnoise((pW + sw * 0.45) * 0.00052 + vec2(uTime * 0.005, -uTime * 0.004)) * 2.0 - 1.0);
      billow *= billow;
      float topH = clamp(cb.y * (0.78 + 0.34 * billow), 0.0, 1.0);
      float baseCut = smoothstep(0.0, 0.14, h);
      float domeCut = 1.0 - smoothstep(max(0.14, topH * 0.48), max(0.22, topH), h);
      vec2 eUV = pW * 0.00145 + sw * 0.00045;
      float e1 = cnoise(eUV + vec2(h * 2.6, -h * 2.1 + uTime * 0.014));
      float e2 = cnoise(ROT2 * eUV * 2.35 + vec2(-h * 4.2 + 5.7, h * 3.5 - uTime * 0.022));
      float e3 = mix(0.5, cnoise(eUV * 5.2 + vec2(h * 6.8 - 3.1, -h * 5.4 + uTime * 0.03)), fineK);
      float erode = e1 * 0.56 + e2 * 0.30 + e3 * 0.14;
      float d3 = cb.x * baseCut * domeCut;
      d3 = smoothstep(0.03, 0.68, d3 - (1.0 - erode) * (0.20 + 0.36 * h + 0.16 * (1.0 - cb.x)));
      if (d3 > 0.004) {
        float sh = 0.0;
        {
          float h1 = h + 0.11;
          if (h1 < 1.05) {
            vec2 cb1 = cloudBase(pW + sunStepXZ * 220.0, sw, uTime, uCloudCov);
            float dc1 = 1.0 - smoothstep(max(0.14, cb1.y * 0.50), max(0.22, cb1.y), h1);
            sh += cb1.x * dc1 * (0.42 + 0.24 * e1);
          }
        }
        {
          float h2 = h + 0.26;
          if (h2 < 1.08) {
            vec2 cb2 = cloudBase(pW + sunStepXZ * 620.0, sw, uTime, uCloudCov);
            float dc2 = 1.0 - smoothstep(max(0.14, cb2.y * 0.50), max(0.22, cb2.y), h2);
            sh += cb2.x * dc2 * 0.68;
          }
        }
        {
          float h3 = h + 0.50;
          if (h3 < 1.12) {
            vec2 cb3 = cloudBase(pW + sunStepXZ * 1450.0, sw, uTime, uCloudCov);
            float dc3 = 1.0 - smoothstep(max(0.14, cb3.y * 0.50), max(0.22, cb3.y), h3);
            sh += cb3.x * dc3 * 0.88;
          }
        }
#if CLOUD_SH_TAPS >= 4
        {
          float h4 = h + 0.85;
          if (h4 < 1.20) {
            vec2 cb4 = cloudBase(pW + sunStepXZ * 3200.0, sw, uTime, uCloudCov);
            float dc4 = 1.0 - smoothstep(max(0.14, cb4.y * 0.50), max(0.22, cb4.y), h4);
            sh += cb4.x * dc4 * 1.05;
          }
        }
#endif
        float beer = exp(-sh * 1.65);
        float multi1 = exp(-sh * 0.52) * 0.38;
        float multi2 = exp(-sh * 0.18) * 0.15;
        float rimLift = 0.68 + 0.42 * (1.0 - exp(-d3 * 3.8)) * smoothstep(0.28, 0.90, h);
        float lightE = max(beer * rimLift, max(multi1, multi2));
        float topBias = mix(0.14, 1.08, smoothstep(0.04, 0.86, h));
        float silver = pow(max(cosT, 0.0), 6.0) * (1.0 - smoothstep(0.15, 0.75, d3)) * 0.45;
        vec3 direct = uSunCol * (0.85 + 0.48 * phase + silver) * lightE * topBias * sunUp;
        vec3 baseTint = mix(uHemiCol * vec3(0.16, 0.20, 0.28), uHemiCol * 0.94, smoothstep(0.02, 0.84, h));
        vec3 earthBounce = vec3(0.06, 0.09, 0.13) * (1.0 - h) * smoothstep(-0.05, 0.25, uSunDir.y) * (1.0 - uDark * 0.6);
        vec3 ambient = baseTint + earthBounce + moonTop * topBias;
        float stormDark = 1.0 - uDark * 0.54 * (1.0 - h * 0.45);
        vec3 sCol = (direct + ambient) * stormDark + vec3(0.55, 0.68, 1.0) * stormFlash * d3 * 1.4;

        float sigma = d3 * (effStep * 0.0033);
        float stepA = 1.0 - exp(-sigma);
        accum += trans * sCol * stepA;
        trans *= (1.0 - stepA);
        if (trans < 0.015) { trans = 0.0; break; }
      }
    }
#else
    if (cb.x > 0.01) {
      float baseCut = smoothstep(0.0, 0.16, h);
      float domeCut = 1.0 - smoothstep(max(0.18, cb.y * 0.54), max(0.24, cb.y), h);
      float erode = cnoise(pW * 0.00145 + sw * 0.00045 + vec2(h * 2.4, -h * 1.9 + uTime * 0.014));
      float d3 = cb.x * baseCut * domeCut;
      d3 = smoothstep(0.07, 0.72, d3 - (1.0 - erode) * (0.26 + 0.30 * h));
      if (d3 > 0.005) {
        float sh = 0.0;
        {
          float h1 = h + 0.25;
          if (h1 < 1.05) {
            vec2 cb1 = cloudBase(pW + sunStepXZ * 420.0, sw, uTime, uCloudCov);
            float dc1 = 1.0 - smoothstep(max(0.18, cb1.y * 0.54), max(0.24, cb1.y), h1);
            sh += cb1.x * dc1 * 0.72;
          }
        }
#if CLOUD_SH_TAPS >= 2
        {
          float h2 = h + 0.58;
          if (h2 < 1.15) {
            vec2 cb2 = cloudBase(pW + sunStepXZ * 1350.0, sw, uTime, uCloudCov);
            float dc2 = 1.0 - smoothstep(max(0.18, cb2.y * 0.54), max(0.24, cb2.y), h2);
            sh += cb2.x * dc2 * 1.05;
          }
        }
#endif
        float beer = exp(-sh * 2.45);
        float multi = exp(-sh * 0.52) * 0.34;
        float lightE = max(beer, multi);
        float topBias = mix(0.18, 1.0, smoothstep(0.04, 0.84, h)); // (darker bases read as more volume)
        vec3 direct = uSunCol * (0.82 + 0.45 * phase) * lightE * topBias * sunUp;
        vec3 ambient = mix(uHemiCol * 0.18, uHemiCol * 0.88, smoothstep(0.0, 0.82, h)) + moonTop * topBias;
        float stormDark = 1.0 - uDark * 0.54 * (1.0 - h * 0.45);
        vec3 sCol = (direct + ambient) * stormDark + vec3(0.55, 0.68, 1.0) * stormFlash * d3 * 1.4;

        float sigma = d3 * (effStep * 0.0031);
        float stepA = 1.0 - exp(-sigma);
        accum += trans * sCol * stepA;
        trans *= (1.0 - stepA);
        if (trans < 0.02) { trans = 0.0; break; }
      }
    }
#endif
  }

  float alpha = (1.0 - trans) * distFade * uCloudDeckK;
  if (alpha < 0.003) discard;
  vec3 cloudRgb = accum / max(1.0 - trans, 1e-4);

#if CLOUD_ULTRA
  float slantKm = min(dist * 0.001, 520.0);
  float cHaze = 1.0 - exp(-max(slantKm - 36.0, 0.0) * 0.0046);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.86, 0.0, 0.90));
#else
  float slantKm = min(dist * 0.001, 460.0);
  float cHaze = 1.0 - exp(-max(slantKm - 24.0, 0.0) * 0.0065);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.88, 0.0, 0.92));
#endif

  gl_FragColor = vec4(cloudRgb, alpha);
}`;
      const fragPuff = `
#define PUFF_STEPS ${stepsPuff}
#define PUFF_SH_TAPS ${shTaps}
#define CLOUD_ULTRA ${Q.ultra ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark, uFrame;
uniform vec2 uWindOff;
varying vec3 vCW;
varying vec3 vCN;
${CLOUD_GLSL}
float hgPhase(float cosT, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosT, 0.05), 1.5));
}
float puffCell(vec2 p) {
  vec2 n = floor(p), f = fract(p);
  float d2 = 1.8;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 id = n + g;
      vec2 o = vec2(chash(id), chash(id + vec2(37.1, 17.3)));
      vec2 r = g + (0.14 + 0.72 * o) - f;
      d2 = min(d2, dot(r, r));
    }
  }
  return clamp(1.0 - sqrt(d2) * 0.92, 0.0, 1.0);
}
float puffRelief(vec2 p, vec2 sw, float t, float cov, float fineK) {
  vec2 pc = puffCluster(p, sw, t, cov, fineK);
  float w1 = puffCell((p + sw * 0.35) * 0.00054 + vec2(t * 0.003, -t * 0.002));
  float w2 = mix(0.45, puffCell(ROT2 * p * 0.00125 + vec2(-t * 0.005, t * 0.004)), fineK);
  float cauli = smoothstep(0.06, 0.86, w1 * 0.65 + w2 * 0.35);
  return pc.y * (0.66 + 0.46 * cauli);
}
void main() {
  if (uCloudDeckK < 0.004) discard;
  vec3 toFrag = vCW - cameraPosition;
  float dist = length(toFrag);
#if CLOUD_ULTRA
  float distFade = 1.0 - smoothstep(250000.0, 505000.0, dist);
#else
  float distFade = 1.0 - smoothstep(185000.0, 410000.0, dist);
#endif
  if (distFade < 0.004) discard;
  vec3 rd = toFrag / max(dist, 1.0);

  // Compact slant depth & fine step spacing eliminate grazing-angle vertical streaks
  float downCos = max(-rd.y, 0.20);
  float slabH = mix(1150.0, 620.0, smoothstep(0.42, 0.18, downCos));
  float rayLen = min(slabH / downCos, 3800.0);
  float stepLen = rayLen / float(PUFF_STEPS);
  float effStep = mix(min(stepLen, 210.0), 130.0, smoothstep(45000.0, 200000.0, dist));
  float fineK = 1.0 - smoothstep(22000.0, 72000.0, dist);

  vec2 sw = puffSwirl(vCW.xz - uWindOff, uTime);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy + vec2(uFrame * 5.588238, uFrame * 3.171923), vec2(0.06711056, 0.00583715))));

  float trans = 1.0;
  float wSum = 0.0;
  vec2 hitPAcc = vec2(0.0);
  float hitHAcc = 0.0;
  float edgeDens = 0.0;

  for (int i = 0; i < PUFF_STEPS; i++) {
    float fi = (float(i) + jitter) / float(PUFF_STEPS);
    float h = 1.0 - fi;
    vec3 sp = vCW + rd * (fi * rayLen);
    vec2 pW = sp.xz - uWindOff;
    vec2 pc = puffCluster(pW, sw, uTime, uCloudCov, fineK);
    if (pc.x > 0.005) {
      float baseCut = smoothstep(0.0, 0.15, h);
      float domeCut = 1.0 - smoothstep(max(0.12, pc.y * 0.56), max(0.18, pc.y), h);
      float d3 = pc.x * baseCut * domeCut;
      if (d3 > 0.004) {
        float sigma = d3 * (effStep * 0.0052);
        float stepA = 1.0 - exp(-sigma);
        float w = trans * stepA;
        hitPAcc += pW * w;
        hitHAcc += h * w;
        wSum += w;
        edgeDens = max(edgeDens, d3);
        trans *= (1.0 - stepA);
        if (trans < 0.015) { trans = 0.0; break; }
      }
    }
  }

  float rawAlpha = 1.0 - trans;
  float alpha = rawAlpha * distFade * uCloudDeckK;
  if (alpha < 0.003 || wSum < 1e-5) discard;

  // Sculpted 3D cauliflower dome shading evaluated at the weighted puff surface
  vec2 hitP = hitPAcc / wSum;
  float hitH = hitHAcc / wSum;
  float eps = mix(115.0, 320.0, smoothstep(20000.0, 95000.0, dist));
  float r0 = puffRelief(hitP, sw, uTime, uCloudCov, fineK);
  float rx = puffRelief(hitP + vec2(eps, 0.0), sw, uTime, uCloudCov, fineK);
  float rz = puffRelief(hitP + vec2(0.0, eps), sw, uTime, uCloudCov, fineK);
  vec2 gP = vec2(rx - r0, rz - r0) / eps;
  vec3 Npuff = normalize(vec3(-gP.x * 1650.0, 1.0, -gP.y * 1650.0));

  // Directional cloud-on-cloud self-shadowing toward the sun
  vec2 sunStepXZ = uSunDir.xz / max(uSunDir.y + 0.18, 0.24);
  float sh = 0.0;
  {
    vec2 pc1 = puffCluster(hitP + sunStepXZ * 440.0, sw, uTime, uCloudCov, fineK * 0.6);
    float occ1 = smoothstep(hitH + 0.04, hitH + 0.34, pc1.y) * pc1.x;
    sh += occ1 * 0.85;
  }
#if PUFF_SH_TAPS >= 2
  {
    vec2 pc2 = puffCluster(hitP + sunStepXZ * 1350.0, sw, uTime, uCloudCov, 0.2);
    float occ2 = smoothstep(hitH + 0.10, hitH + 0.55, pc2.y) * pc2.x;
    sh += occ2 * 1.05;
  }
#endif
#if PUFF_SH_TAPS >= 4
  {
    vec2 pc3 = puffCluster(hitP + sunStepXZ * 2400.0, sw, uTime, uCloudCov, 0.1);
    float occ3 = smoothstep(hitH + 0.16, hitH + 0.72, pc3.y) * pc3.x;
    sh += occ3 * 0.70;
  }
#endif
  float beer = exp(-sh * 2.2);
  float multi = exp(-sh * 0.55) * 0.36;
  float selfShadow = max(beer, multi);

  float cosT = dot(rd, uSunDir);
  float phase = mix(hgPhase(cosT, 0.56), hgPhase(cosT, -0.22), 0.35);
  float ndl = clamp((dot(Npuff, uSunDir) + 0.22) / 1.22, 0.0, 1.0);
  float topBias = mix(0.30, 1.0, smoothstep(0.06, 0.82, hitH));
  float cauliAO = mix(0.68, 1.0, smoothstep(0.10, 0.72, r0));
  float sunUp = smoothstep(-0.08, 0.05, uSunDir.y);

  // Soft silver-lining glow along thin puff rims facing the sun
  float rim = (1.0 - smoothstep(0.25, 0.85, rawAlpha)) * pow(max(cosT, 0.0), 4.0) * 0.45;
  vec3 direct = uSunCol * (ndl * 0.92 + 0.26 * phase + rim) * selfShadow * topBias * sunUp;
  vec3 moonTop = vec3(0.10, 0.13, 0.21) * uMoonVis;
  vec3 ambient = mix(uHemiCol * 0.28, uHemiCol * 0.92, smoothstep(0.05, 0.85, hitH)) * cauliAO + moonTop * topBias;

  float stormFlash = 0.0;
  if (uDark > 0.62) {
    vec2 cell = floor(hitP * 0.000075);
    float slot = floor(uTime * 2.1 + chash(cell) * 19.0);
    float trig = step(0.985, chash(cell + slot * 7.13));
    stormFlash = trig * pow(1.0 - fract(uTime * 2.1 + chash(cell) * 19.0), 3.0) * smoothstep(0.62, 0.9, uDark);
  }
  float stormDark = 1.0 - uDark * 0.54 * (1.0 - hitH * 0.45);
  vec3 cloudRgb = (direct + ambient) * stormDark + vec3(0.55, 0.68, 1.0) * stormFlash * edgeDens * 1.4;

  // Crisp puffs within ~40 km, gently gathering atmospheric haze toward the horizon
#if CLOUD_ULTRA
  float slantKm = min(dist * 0.001, 520.0);
  float cHaze = 1.0 - exp(-max(slantKm - 36.0, 0.0) * 0.0046);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.86, 0.0, 0.90));
#else
  float slantKm = min(dist * 0.001, 460.0);
  float cHaze = 1.0 - exp(-max(slantKm - 26.0, 0.0) * 0.0065);
  vec3 limbCol = skyLimb(rd, uSunDir);
  cloudRgb = mix(cloudRgb, limbCol, clamp(cHaze * 0.88, 0.0, 0.92));
#endif

  gl_FragColor = vec4(cloudRgb, alpha);
}`;
      const rayMat = new THREE.ShaderMaterial({
        uniforms: earthU,
        transparent: false,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec3 vCW;
varying vec3 vCN;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vCW = w;
  vCN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
}`,
        fragmentShader: CLOUDS_V6 ? fragV6 : fragPuff,
      });
      const rayScene = new THREE.Scene();
      const rayGroup = new THREE.Group();
      rayGroup.position.y = GROUND_Y;
      const rayMesh = new THREE.Mesh(g, rayMat);
      rayMesh.frustumCulled = false;
      rayGroup.add(rayMesh);
      rayScene.add(rayGroup);

      // Half-res raw raymarch target + temporal ping-pong history targets
      const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      const rawRT = new THREE.WebGLRenderTarget(16, 16, rtOpts);
      const histRT = [new THREE.WebGLRenderTarget(16, 16, rtOpts), new THREE.WebGLRenderTarget(16, 16, rtOpts)];
      let histIdx = 0, histValid = false, frameIdx = 0;
      const prevVP = new THREE.Matrix4(), currInvVP = new THREE.Matrix4(), reprojMat = new THREE.Matrix4();
      const taaMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tCurr: { value: rawRT.texture },
          tPrev: { value: histRT[0].texture },
          uTexel: { value: new THREE.Vector2(1 / 16, 1 / 16) },
          uReproj: { value: reprojMat },
          uBlend: { value: 0 },
        },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `
          uniform sampler2D tCurr, tPrev;
          uniform vec2 uTexel;
          uniform mat4 uReproj;
          uniform float uBlend;
          varying vec2 vUv;
          void main() {
            vec4 c = texture2D(tCurr, vUv);
            if (uBlend < 0.01) { gl_FragColor = c; return; }
            // Reproject ray direction from current clip space into previous frame clip space
            vec4 prevClip = uReproj * vec4(vUv * 2.0 - 1.0, 0.99, 1.0);
            vec2 pUv = (prevClip.xy / max(prevClip.w, 1e-5)) * 0.5 + 0.5;
            if (prevClip.w <= 0.0 || pUv.x <= 0.0 || pUv.x >= 1.0 || pUv.y <= 0.0 || pUv.y >= 1.0) {
              gl_FragColor = c;
              return;
            }
            // 3x3 neighborhood clamp prevents ghosting during fast turns or motion
            vec4 cN = texture2D(tCurr, vUv + vec2(0.0, uTexel.y));
            vec4 cS = texture2D(tCurr, vUv - vec2(0.0, uTexel.y));
            vec4 cE = texture2D(tCurr, vUv + vec2(uTexel.x, 0.0));
            vec4 cW = texture2D(tCurr, vUv - vec2(uTexel.x, 0.0));
            vec4 mn = min(c, min(min(cN, cS), min(cE, cW)));
            vec4 mx = max(c, max(max(cN, cS), max(cE, cW)));
            vec4 prev = clamp(texture2D(tPrev, pUv), mn, mx);
            gl_FragColor = mix(c, prev, uBlend);
          }`,
      });
      const taaQuad = new FullScreenQuad(taaMat);

      // Composite onto the curved cap in the main pass (keeps exact depth test vs Earth!)
      const compU = {
        uEarthK: earthU.uEarthK,
        tClouds: { value: histRT[0].texture },
        uCloudTexel: { value: new THREE.Vector2(1 / 16, 1 / 16) },
      };
      const compMat = new THREE.ShaderMaterial({
        uniforms: compU,
        transparent: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec4 vClip;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vClip = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
  gl_Position = vClip;
}`,
        fragmentShader: `
uniform sampler2D tClouds;
uniform vec2 uCloudTexel;
varying vec4 vClip;
void main() {
  vec2 uv = (vClip.xy / max(vClip.w, 1e-5)) * 0.5 + 0.5;
  vec4 c0 = texture2D(tClouds, uv);
  // Subtle edge-preserving bilateral smooth over the half-res cloud buffer
  vec4 c1 = texture2D(tClouds, uv + vec2(uCloudTexel.x, 0.0));
  vec4 c2 = texture2D(tClouds, uv - vec2(uCloudTexel.x, 0.0));
  vec4 c3 = texture2D(tClouds, uv + vec2(0.0, uCloudTexel.y));
  vec4 c4 = texture2D(tClouds, uv - vec2(0.0, uCloudTexel.y));
  float w1 = exp(-abs(c1.a - c0.a) * 6.0) * 0.12;
  float w2 = exp(-abs(c2.a - c0.a) * 6.0) * 0.12;
  float w3 = exp(-abs(c3.a - c0.a) * 6.0) * 0.12;
  float w4 = exp(-abs(c4.a - c0.a) * 6.0) * 0.12;
  vec4 c = (c0 + c1 * w1 + c2 * w2 + c3 * w3 + c4 * w4) / (1.0 + w1 + w2 + w3 + w4);
  if (c.a < 0.003) discard;
  gl_FragColor = c;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      });
      const mesh = new THREE.Mesh(g, compMat);
      mesh.frustumCulled = false; mesh.renderOrder = -9.35; mesh.userData.keep = true;
      groundWorld.add(mesh);

      const cdSize = new THREE.Vector2();
      const currVP = new THREE.Matrix4();
      const prevCamPos = new THREE.Vector3();
      const cloudScale = Q.ultra ? 0.5 : Q.density >= 1 ? 0.42 : 0.35;
      const clearCol = new THREE.Color();
      function renderOffscreen() {
        if (!mesh.visible) { histValid = false; return; }
        const pr = Q.shadow >= 2048 ? nativePixelRatio() * renderScale() : renderer.getPixelRatio();
        cdSize.set(Math.max(64, Math.round(innerWidth * pr * cloudScale)), Math.max(64, Math.round(innerHeight * pr * cloudScale)));
        if (rawRT.width !== cdSize.x || rawRT.height !== cdSize.y) {
          rawRT.setSize(cdSize.x, cdSize.y);
          histRT[0].setSize(cdSize.x, cdSize.y);
          histRT[1].setSize(cdSize.x, cdSize.y);
          histValid = false;
        }
        frameIdx = (frameIdx + 1) & 15;
        earthU.uFrame.value = frameIdx;
        const prevRT = renderer.getRenderTarget();
        const prevAutoShadow = renderer.shadowMap.autoUpdate;
        const prevClearAlpha = renderer.getClearAlpha();
        renderer.getClearColor(clearCol);
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(rawRT);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, false, false);
        renderer.render(rayScene, camera);

        currVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const jumped = !histValid || prevCamPos.distanceToSquared(camera.position) > 40000;
        if (!jumped) {
          currInvVP.copy(currVP).invert();
          reprojMat.multiplyMatrices(prevVP, currInvVP);
        }
        const dst = histRT[histIdx], src = histRT[1 - histIdx];
        taaMat.uniforms.tCurr.value = rawRT.texture;
        taaMat.uniforms.tPrev.value = src.texture;
        taaMat.uniforms.uTexel.value.set(1 / cdSize.x, 1 / cdSize.y);
        taaMat.uniforms.uBlend.value = jumped ? 0 : 0.78;
        renderer.setRenderTarget(dst);
        taaQuad.render(renderer);

        renderer.setClearColor(clearCol, prevClearAlpha);
        renderer.setRenderTarget(prevRT);
        renderer.shadowMap.autoUpdate = prevAutoShadow;

        compU.tClouds.value = dst.texture;
        compU.uCloudTexel.value.set(1 / cdSize.x, 1 / cdSize.y);
        prevVP.copy(currVP);
        prevCamPos.copy(camera.position);
        histIdx = 1 - histIdx;
        histValid = true;
      }
      function dispose() {
        rawRT.dispose();
        histRT[0].dispose();
        histRT[1].dispose();
        rayMat.dispose();
        taaMat.dispose();
        taaQuad.dispose();
      }
      mesh.userData.renderOffscreen = renderOffscreen;
      mesh.userData.dispose = dispose;
      return mesh;
    })();

    {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
      const earthClearer = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false }));
      earthClearer.frustumCulled = false; earthClearer.renderOrder = -9.2; earthClearer.userData.keep = true;
      earthClearer.onAfterRender = (r) => { CLOUDS.grabEarth(r); r.clearDepth(); };
      R.add(earthClearer);
    }

    const horizon = (() => {
      const { r0, r1, rings, segs } = HZ, P2 = [];
      for (let i = 0; i <= rings; i++) {
        const r = r0 * Math.pow(r1 / r0, i / rings), row = [];
        for (let j = 0; j < segs; j++) { const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2, x = Math.cos(a) * r, z = 22 + Math.sin(a) * r; row.push(new THREE.Vector3(x, hzHeight(x, z), z)); }
        P2.push(row);
      }
      const pos = new Float32Array(rings * segs * 18), col = new Float32Array(rings * segs * 18);
      let o = 0;
      const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
      const tri = (a, b, c) => {
        e1.subVectors(b, a); e2.subVectors(c, a);
        const ny = Math.abs(e1.cross(e2).normalize().y), fc = faceColor((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3, ny);
        for (const v of [a, b, c]) { pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z; col[o] = fc.r; col[o + 1] = fc.g; col[o + 2] = fc.b; o += 3; }
      };
      for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = P2[i][j], b = P2[i][(j + 1) % segs], c = P2[i + 1][j], d = P2[i + 1][(j + 1) % segs]; tri(a, b, c); tri(b, d, c); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.MeshLambertMaterial({ vertexColors: true });
      farLayer(m, "horizon", FAR_K, true);
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9; mesh.userData.keep = true;
      groundDetail.add(mesh);
      return mesh;
    })();

    {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
      const clearer = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false }));
      clearer.frustumCulled = false; clearer.renderOrder = -8; clearer.userData.keep = true;
      clearer.onAfterRender = (r) => { CLOUDS.grabFar(r); r.clearDepth(); };
      R.add(clearer);
    }

    // Dragon (12-07, Steven: "make the dragon circle around the dome, delete the dragon on the
    // ground"): it now loops round the Sky City dome in the main scene; the peak search stays
    // only for PEAK_SPOT / the earth shader's peak.
    const dragon = (() => {
      const LK = { x: -19, z: 31 };
      let best = [];
      for (let a = -1.2; a <= 1.2; a += 0.02) for (let d = 6000; d <= 13000; d += 250) {
        const x = LK.x - Math.cos(a) * d, z = LK.z + Math.sin(a) * d;
        best.push({ x, z, y: hzHeight(x, z), a });
      }
      best.sort((p, q) => q.y - p.y);
      const A = best[0], B = best.find((p) => Math.abs(p.a - A.a) > 0.3 && Math.hypot(p.x - A.x, p.z - A.z) > 2500) ?? best[1];
      const peaks = [A, B];
      const body = new THREE.MeshLambertMaterial({ color: 0x3a1c17, flatShading: true });
      const wingM = new THREE.MeshLambertMaterial({ color: 0x5c2118, flatShading: true, side: THREE.DoubleSide });
      const eyeM = new THREE.MeshBasicMaterial({ color: 0xffa040, fog: false });
      const root = new THREE.Group();
      const part = (geo, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.frustumCulled = false; o.castShadow = true; parent.add(o); return o; };
      part(new THREE.SphereGeometry(1, 7, 5), body, root).scale.set(2.1, 1.8, 6.5);
      const neck = new THREE.Group(); neck.position.set(0, 0.6, 5.5); root.add(neck);
      part(new THREE.CylinderGeometry(0.7, 1.2, 5, 6).rotateX(Math.PI / 2).translate(0, 0, 2.2), body, neck);
      const head = new THREE.Group(); head.position.set(0, 0.3, 4.8); neck.add(head);
      part(new THREE.ConeGeometry(1.1, 4, 5).rotateX(Math.PI / 2).translate(0, 0, 1.8), body, head);
      for (const s of [-1, 1]) {
        part(new THREE.ConeGeometry(0.25, 2.2, 4).rotateX(-Math.PI / 2.6).translate(0, 0.4, -0.9), body, head, s * 0.6, 0.7, 0.2);
        part(new THREE.SphereGeometry(0.22, 5, 3), eyeM, head, s * 0.6, 0.35, 1.1);
      }
      const tail = []; let prev = root;
      for (let i = 0; i < 9; i++) {
        const seg = new THREE.Group(); seg.position.set(0, 0, i === 0 ? -5.5 : -2.5); prev.add(seg);
        const r0 = 1.1 * (1 - i / 9) + 0.1;
        part(new THREE.CylinderGeometry(Math.max(0.08, r0 * 0.75), r0, 2.7, 5).rotateX(-Math.PI / 2).translate(0, 0, -1.25), body, seg);
        tail.push(seg); prev = seg;
      }
      part(new THREE.ConeGeometry(0.9, 1.6, 3).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 0.25, 1).translate(0, 0, -2.4), body, prev);
      const tri = (pts) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return g; };
      const bone = (a, b, parent) => {
        const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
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
      root.scale.setScalar(10); root.userData.keep = true; R.add(root);
      const SPEED = 150;
      let head2 = 0, bank = 0, ctr = null, RAD = 2000, placed = false;
      const pos = new THREE.Vector3(), tgt = new THREE.Vector3();
      earthU.uPeakXZ.value.set(A.x, A.z);
      return {
        root, peakA: A,
        // c = { x, y, z, R } of the city dome (set once the Sky City is built)
        circle(c) { ctr = c; RAD = (c.RG || c.R) + 480; }, // (mound round) round the new 5 km dome
        update(t, dt, nightK) {
          if (!ctr) { root.visible = false; return; }
          root.visible = true;
          dt = Math.min(dt, 0.1);
          if (!placed) { placed = true; pos.set(ctr.x + RAD, ctr.y + 700, ctr.z); head2 = 0; }
          const P2 = ctr, a = Math.atan2(pos.z - P2.z, pos.x - P2.x) + 0.35;
          // weave in and out and swoop up over the crown now and then
          const r = RAD + Math.sin(t * 0.05) * 260;
          tgt.set(P2.x + Math.cos(a) * r, P2.y + 650 + Math.sin(t * 0.07) * 350 + Math.max(0, Math.sin(t * 0.031)) * 500, P2.z + Math.sin(a) * r);
          const want = Math.atan2(tgt.x - pos.x, tgt.z - pos.z), dh = Math.atan2(Math.sin(want - head2), Math.cos(want - head2));
          const turn = clamp(dh, -0.45 * dt, 0.45 * dt); head2 += turn;
          bank = lerp(bank, clamp((-turn / Math.max(dt, 1e-3)) * 1.6, -0.7, 0.7), Math.min(1, dt * 2));
          pos.x += Math.sin(head2) * SPEED * dt; pos.z += Math.cos(head2) * SPEED * dt;
          const climb = clamp((tgt.y - pos.y) * 0.3, -40, 40); pos.y += climb * dt;
          root.position.copy(pos); root.rotation.set(-climb / SPEED * 0.6, head2, bank, "YXZ");
          const farD = Math.abs(Math.hypot(pos.x - P2.x, pos.z - P2.z) - RAD) > 600;
          const amp = farD || climb > 15 ? 0.65 : 0.12 + 0.5 * Math.pow(Math.max(0, Math.sin(t * 0.21)), 6), ph = t * 3.4;
          for (const w of wings) { w.inner.rotation.z = w.s * (Math.sin(ph) * amp + 0.08); w.outer.rotation.z = w.s * (Math.sin(ph - 0.9) * amp * 0.8); }
          tail.forEach((seg, i) => { seg.rotation.y = Math.sin(t * 1.3 - i * 0.55) * 0.12 + bank * 0.08; seg.rotation.x = Math.sin(t * 0.9 - i * 0.4) * 0.05; });
          neck.rotation.y = -bank * 0.25; eyeM.color.setRGB(1, 0.62, 0.25).multiplyScalar(0.4 + nightK * 1.6);
        },
      };
    })();

    // ---------- Light cloud haze inside the Sky City dome (12-07) ----------
    // Steven: "a little bit of [Takram] clouds over the city, just some haze and interest".
    // Takram's layers wrap the whole planet (a layer at 18 km would fill the sky outside the
    // dome too), so this is a cheap stand-in: ~16 slow, soft, sun-lit puffs drifting between the
    // tower tops, one instanced draw. OFF by default since 12-08 (Steven: the flat puffs made the sky
    // look "bad bad"); ?haze=1 brings them back.
    let cityHaze = null;
    const buildCityHaze = (C) => {
      if (!/[?&]haze=1/.test(location.search)) return null;
      const N = 16, rnd = rng(4242);
      const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
      const a = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        const r = Math.sqrt(rnd()) * ((C.RG || C.R) - 380), th = rnd() * Math.PI * 2;
        a.set([Math.cos(th) * r, 300 + rnd() * 380, Math.sin(th) * r, 150 + rnd() * 170], i * 4);
      }
      geo.setAttribute("aPuff", new THREE.InstancedBufferAttribute(a, 4));
      geo.instanceCount = N;
      const U = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) },
        uSunCol: { value: new THREE.Color(1, 1, 1) }, uSky: { value: new THREE.Color(0.6, 0.7, 0.9) }, uNight: { value: 0 } };
      const m = new THREE.ShaderMaterial({
        uniforms: U, transparent: true, depthWrite: false,
        vertexShader: `
          attribute vec4 aPuff; uniform float uTime;
          varying vec2 vUv; varying float vSeed; varying vec3 vW;
          void main() {
            vUv = uv; vSeed = aPuff.x * 0.013 + aPuff.z * 0.007;
            vec3 c = aPuff.xyz + vec3(sin(uTime * 0.011 + vSeed) * 90.0, 0.0, cos(uTime * 0.009 + vSeed) * 90.0);
            // keep drifting puffs inside the dome
            float rr = length(c.xz); c.xz *= min(1.0, ${((C.RG || C.R) - 300).toFixed(1)} / max(rr, 1.0));
            vec4 mv = modelViewMatrix * vec4(c, 1.0);
            mv.xy += (uv - 0.5) * vec2(aPuff.w * 1.6, aPuff.w * 0.7);
            vW = (modelMatrix * vec4(c, 1.0)).xyz;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform float uTime, uNight; uniform vec3 uSun, uSunCol, uSky;
          varying vec2 vUv; varying float vSeed; varying vec3 vW;
          float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
          float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * n2(p); p *= 2.03; a *= 0.5; } return v; }
          void main() {
            vec2 q = vUv - 0.5; q.y *= 1.5;
            float d = length(q) * 2.0;
            float f = fbm(vUv * 3.2 + vSeed + uTime * 0.004);
            float dens = smoothstep(1.0, 0.25, d + (f - 0.5) * 0.9);
            if (dens < 0.01) discard;
            // lit top, shaded belly; warmer sun side
            float top = clamp(0.55 + q.y * 1.4 + (f - 0.5) * 0.6, 0.0, 1.0);
            float day = clamp(uSun.y * 4.0 + 0.2, 0.0, 1.0);
            vec3 col = mix(mix(uSky, vec3(1.0), 0.45) * 0.9, uSunCol, top * day);
            col = mix(col, vec3(0.05, 0.06, 0.09), uNight * 0.85);
            gl_FragColor = vec4(col, dens * dens * mix(0.13, 0.07, uNight));
            #include <colorspace_fragment>
          }`,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.keep = true;
      mesh.position.set(C.x, C.y, C.z);
      R.add(mesh);
      return {
        update(t, sd, sunCol, sky, night) {
          U.uTime.value = t; U.uSun.value.copy(sd); U.uSunCol.value.copy(sunCol); U.uSky.value.copy(sky); U.uNight.value = night;
        },
      };
    };

    // ---------- Sky City (lifted to CITY_ALT; in ?island=1 brought 4.2 km across the sky) ----------
    // (Claude, 12-06, Steven: "do whatever you think is better") Gemini's road-network city is
    // the default now (real streets, same landmarks); ?city=classic brings the grid city back.
    // 2026-12-08: the classic grid city (33-skycity.js) is retired to gallery-3d/retired/.
    const skyCity = buildSkyCityG({ R, farLayer, hzHeight });
    {
      const C = skyCity.C;
      if (ISLAND) {
        // Keep the exact same bearing west from the lookout so C.D / C.P stay identical!
        const bx = -3400 + 19, bz = -600 - 31, bl = Math.hypot(bx, bz);
        C.x = -19 + (bx / bl) * GALLERY_ISLAND.cityDist;
        C.z = 31 + (bz / bl) * GALLERY_ISLAND.cityDist;
      }
      C.y = CITY_ALT - ALT_OFF;
      skyCity.root.position.set(C.x, C.y, C.z);
      dragon.circle(C);
      cityHaze = buildCityHaze(C);
      // Round 3 glitch fix #1: tuck the 92 m upper exterior hull ring lip below street level
      // (-28 m) so it never sticks up at +21 m as a dark bar slicing across the clouds!
      for (const ch of skyCity.root.children) {
        const key = ch.material?.customProgramCacheKey?.() ?? "";
        if (key === "cityRingSkin" || key === "cityBand") ch.position.y -= 28;
      }
      // Round 3 glitch fix #2: soften geodesic dome strut brightness against the dark stratosphere

    }

    // (Claude 12-10) ?torusonly=1: dev flag for fast torus checks; Sky City's meshes leave the scene (see 10-core).
    if (TORUS_ONLY) { skyCity.root.removeFromParent(); cityHaze?.removeFromParent?.(); }

    // ---------- Stanford Torus Orbital Habitat (Pass 2, 38-torus.js) ----------
    // Parked in view of Sky City; ?torus=0 hides it, ?skycity=1 spawns in Sky City instead.
    const torus = !/[?&]torus=0/.test(location.search) && typeof buildTorus === "function"
      ? buildTorus({ R, farLayer, C: skyCity.C, me, toast })
      : null;

    // ---------- Floating Gallery Rock Island (?island=1) ----------
    // Procedural grass/earth/stratified-rock material shared by the main island
    // and its 6 sculpted satellite rocks, plus the SW spring pond & waterfall.
    const islandFx = (() => {
      if (!ISLAND) return null;
      const grp = new THREE.Group();
      grp.userData.keep = true;
      R.add(grp);
      const cx = GALLERY_ISLAND.cx, cz = GALLERY_ISLAND.cz;

      // Shared procedural terrain & stratified cliff material (grass, loam, exposed rock + bump)
      const islandMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.02 });
      islandMat.onBeforeCompile = (sh) => {
        sh.uniforms.uWet = WX.U.wet;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", `#include <common>
attribute float aCliff;
varying vec3 vIslP;
varying vec3 vIslN;
varying float vCliff;`)
          .replace("#include <project_vertex>", `#include <project_vertex>
vec3 islW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vIslP = vec3(islW.x, transformed.y, islW.z);
vIslN = normalize(objectNormal);
vCliff = aCliff;`);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", `#include <common>
uniform float uWet;
varying vec3 vIslP;
varying vec3 vIslN;
varying float vCliff;
${WX.NOISE}`)
          .replace("#include <map_fragment>", `#include <map_fragment>
vec3 islP = vIslP;
vec3 islN = normalize(vIslN);
float islNy = islN.y;
// Multi-scale top meadow: lush grass, moss, loam & fine blade/soil grain
float gMacro = fbm2(islP.xz * 0.02 + vec2(1.7, -4.3));
float gPatch = fbm2(islP.xz * 0.095 - vec2(5.2, 2.8));
float gFine = noise2(islP.xz * 1.25) * 0.6 + noise2(islP.xz * 3.8) * 0.4;
vec3 colGrass = mix(vec3(0.20, 0.34, 0.11), vec3(0.36, 0.44, 0.17), gMacro);
colGrass = mix(colGrass, vec3(0.14, 0.25, 0.09), smoothstep(0.55, 0.82, fbm2(islP.xz * 0.032 + vec2(12.0, -7.0))));
colGrass *= 0.84 + gFine * 0.30;
vec3 colEarth = mix(vec3(0.30, 0.23, 0.15), vec3(0.42, 0.35, 0.25), gFine);
float earthMix = clamp(smoothstep(0.91, 0.66, islNy) * 0.72 + smoothstep(0.64, 0.84, gPatch) * 0.55, 0.0, 1.0);
vec3 topCol = mix(colGrass, colEarth, earthMix);
// Stratified fractured alpine rock for slopes & tapered undersides
float rWarp = (fbm2(islP.xz * 0.028 + vec2(3.1, 7.4)) - 0.5) * 10.0;
float strata = sin((islP.y + rWarp) * 0.52) * 0.5 + 0.5;
float bands = fbm2(vec2((islP.x + islP.z) * 0.045, (islP.y + rWarp * 0.6) * 0.22));
float cracks = abs(noise3(islP * 0.13 + vec3(bands * 1.5)) - 0.5) * 2.0;
float rGrain = noise3(islP * 1.15);
vec3 colRock = mix(vec3(0.24, 0.25, 0.27), vec3(0.43, 0.39, 0.34), bands);
colRock = mix(colRock, vec3(0.49, 0.43, 0.33), strata * 0.34);
colRock *= mix(0.46, 1.08, smoothstep(0.05, 0.36, cracks));
colRock *= 0.88 + rGrain * 0.24;
colRock *= mix(0.48, 1.0, smoothstep(-160.0, -4.0, islP.y));
// Moss clinging to upward cliff ledges
float ledgeMoss = smoothstep(0.62, 0.86, islNy) * smoothstep(0.45, 0.75, gPatch) * (1.0 - smoothstep(-28.0, -2.0, -islP.y));
float islRockMask = clamp(vCliff * (1.0 - ledgeMoss * 0.55) + smoothstep(0.78, 0.44, islNy + (gPatch - 0.5) * 0.16), 0.0, 1.0);
diffuseColor.rgb = mix(topCol, colRock, islRockMask) * (1.0 - uWet * 0.26);
float islBumpH = mix(gFine * 0.45 + gPatch * 0.55, strata * 0.38 + bands * 0.32 + smoothstep(0.0, 0.35, cracks) * 0.22 + rGrain * 0.14, islRockMask);`)
          .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = mix(mix(0.94, 0.78, islRockMask), 0.22, uWet * 0.8);`)
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{
  vec3 dPosX = dFdx(-vViewPosition);
  vec3 dPosY = dFdy(-vViewPosition);
  vec3 r1 = cross(dPosY, normal);
  vec3 r2 = cross(normal, dPosX);
  float det = dot(dPosX, r1);
  if (abs(det) > 1e-8) {
    vec3 surfGrad = sign(det) * (dFdx(islBumpH) * r1 + dFdy(islBumpH) * r2);
    float bAmp = mix(0.14, 0.46, islRockMask) / max(abs(det), 1e-4);
    normal = normalize(normal - clamp(surfGrad * bAmp, vec3(-0.65), vec3(0.65)));
  }
}`);
      };
      islandMat.customProgramCacheKey = () => "islandRockMat";

      // Helper to build an indexed polar rock mesh (verified +Y top / outward underside winding)
      function buildPolarRock(topRings, underRings, segs, sampleTop, sampleUnder) {
        const totalRows = topRings + 1 + underRings;
        const pos = new Float32Array(totalRows * segs * 3);
        const cliff = new Float32Array(totalRows * segs);
        const rimPts = [];
        let vi = 0;
        for (let i = 0; i <= topRings; i++) {
          const frac = i / topRings;
          for (let j = 0; j < segs; j++) {
            const th = (j / segs) * Math.PI * 2;
            const p = sampleTop(frac, th, i, j);
            pos[vi * 3] = p[0]; pos[vi * 3 + 1] = p[1]; pos[vi * 3 + 2] = p[2];
            cliff[vi] = i === topRings ? 0.45 : 0.0;
            if (i === topRings) rimPts.push(p);
            vi++;
          }
        }
        for (let k = 1; k <= underRings; k++) {
          const f = k / underRings;
          for (let j = 0; j < segs; j++) {
            const th = (j / segs) * Math.PI * 2;
            const p = sampleUnder(f, th, k, j, rimPts[j]);
            pos[vi * 3] = p[0]; pos[vi * 3 + 1] = p[1]; pos[vi * 3 + 2] = p[2];
            cliff[vi] = 1.0;
            vi++;
          }
        }
        const idx = [];
        for (let r = 0; r < totalRows - 1; r++) {
          for (let j = 0; j < segs; j++) {
            const jn = (j + 1) % segs;
            const a = r * segs + j, b = r * segs + jn, c = (r + 1) * segs + j, d = (r + 1) * segs + jn;
            if (r > 0) idx.push(a, b, c);
            if (r < totalRows - 2) idx.push(b, d, c);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("aCliff", new THREE.BufferAttribute(cliff, 1));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      }

      // 1) Main floating island rock: smooth dense top + craggy ribbed underside
      const islandGeo = buildPolarRock(
        52, 16, 128,
        (frac, th) => {
          const r = TER.islandRim(th) * Math.pow(frac, 1.3);
          const x = cx + Math.cos(th) * r, z = cz + Math.sin(th) * r;
          const y = TER.islandHeight(x, z) - (TER.padDist(x, z) < 1.2 ? 0.32 : 0);
          return [x, y, z];
        },
        (f, th, k, j, rimP) => {
          // Slight rocky brow overhang at k=1, then craggy vertical ribs tapering to y = -295 m
          const brow = k === 1 ? 1.035 : Math.pow(1 - f, 0.72);
          const rib = 1 + (TER.fbm(Math.cos(th) * 3.1 + k * 0.32, Math.sin(th) * 3.1 - k * 0.28, 3) - 0.5) * 0.34 * (1 - f * 0.35);
          const r = k === 16 ? 0 : TER.islandRim(th) * brow * rib;
          const x = cx + Math.cos(th) * r, z = cz + Math.sin(th) * r;
          const yBase = lerp(rimP[1], rimP[1] - 18, Math.min(1, f * 5)) - Math.pow(f, 1.15) * 278;
          const ledge = (TER.fbm(Math.cos(th) * 4.5, f * 6.0, 2) - 0.5) * 16 * (1 - f);
          return [x, k === 16 ? -295 : yBase + ledge, z];
        },
      );
      const islandMesh = new THREE.Mesh(islandGeo, islandMat);
      islandMesh.receiveShadow = true; islandMesh.castShadow = true;
      grp.add(islandMesh);

      // 2) Six sculpted satellite floating rocks matching the main island's material
      const sats = [];
      const satSpec = [
        [-275, -18, -145, 36, 68],
        [-295, 16, 175, 30, 56],
        [45, -36, -285, 28, 52],
        [320, 22, -95, 40, 74],
        [295, -26, 220, 32, 60],
        [-365, -48, 30, 24, 46],
      ];
      const rS = rng(818);
      const miniTrunkM = new THREE.MeshLambertMaterial({ color: 0x4a3526 });
      const miniPineM = new THREE.MeshLambertMaterial({ color: 0x2f4d29, flatShading: true });
      for (let si = 0; si < satSpec.length; si++) {
        const [sx, sy, sz, rad, depth] = satSpec[si];
        const sg = new THREE.Group();
        sg.position.set(sx, sy, sz);
        const satRim = (th) => rad * (1 + 0.16 * Math.sin(3 * th + si * 1.4) + 0.11 * Math.cos(5 * th - si * 2.1) + 0.06 * Math.sin(7 * th + si));
        const satH = (x, z, frac) => (1 - frac * frac) * rad * 0.15 + (TER.fbm(x * 0.06 + si * 5, z * 0.06 - si * 3, 2) - 0.5) * 3.8;
        const bodyG = buildPolarRock(
          6, 8, 28,
          (frac, th) => {
            const r = satRim(th) * frac, x = Math.cos(th) * r, z = Math.sin(th) * r;
            return [x, satH(x, z, frac), z];
          },
          (f, th, k, j, rimP) => {
            const brow = k === 1 ? 1.04 : Math.pow(1 - f, 0.74);
            const jag = 1 + (TER.fbm(Math.cos(th) * 2.6 + si * 3 + k * 0.4, Math.sin(th) * 2.6 - k * 0.35, 2) - 0.5) * 0.36 * (1 - f * 0.35);
            const r = k === 8 ? 0 : satRim(th) * brow * jag;
            const y = k === 8 ? -depth : lerp(rimP[1], -depth, Math.pow(f, 1.1)) + (TER.hash(j * 11 + si * 7, k * 19) - 0.5) * 4.5 * (1 - f);
            return [Math.cos(th) * r, y, Math.sin(th) * r];
          },
        );
        const bodyM = new THREE.Mesh(bodyG, islandMat);
        bodyM.castShadow = bodyM.receiveShadow = true;
        sg.add(bodyM);
        // 5-7 miniature tiered pines rooted on the grassy dome
        const nTrees = 5 + (si % 3);
        for (let k = 0; k < nTrees; k++) {
          const a = rS() * Math.PI * 2, frac = Math.sqrt(rS()) * 0.62, r = satRim(a) * frac;
          const tx = Math.cos(a) * r, tz = Math.sin(a) * r, ty = satH(tx, tz, frac) - 0.3;
          const h = 5.5 + rS() * 5.5;
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.03, h * 0.055, h * 0.35, 5), miniTrunkM);
          tr.position.set(tx, ty + h * 0.16, tz); sg.add(tr);
          for (let ti = 0; ti < 3; ti++) {
            const c = new THREE.Mesh(new THREE.ConeGeometry(h * (0.28 - ti * 0.065), h * (0.44 - ti * 0.06), 7), miniPineM);
            c.position.set(tx, ty + h * (0.42 + ti * 0.22), tz); sg.add(c);
          }
        }
        grp.add(sg);
        sats.push({ g: sg, y0: sy, ph: si * 1.37, amp: 1.6 + (si % 3) * 0.85, sp: 0.26 + (si % 2) * 0.11 });
      }

      // 3) Alpine spring pond & SW waterfall plunging off the outer cliff rim into mist
      const pond = new THREE.Mesh(new THREE.CircleGeometry(14, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1a4858, roughness: 0.08, metalness: 0.28 }));
      pond.position.set(GALLERY_ISLAND.pondX, TER.islandHeight(GALLERY_ISLAND.pondX, GALLERY_ISLAND.pondZ) + 0.55, GALLERY_ISLAND.pondZ);
      grp.add(pond);
      const fallTex = canvasTex(64, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const rr = rng(731);
        for (let i = 0; i < 120; i++) {
          const x = rr() * w, y = rr() * h, l = 22 + rr() * 80;
          g.fillStyle = `rgba(225,244,255,${0.25 + rr() * 0.55})`;
          g.fillRect(x, y, 1.5 + rr() * 2.5, l); g.fillRect(x, y - h, 1.5 + rr() * 2.5, l);
        }
      });
      fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping; fallTex.repeat.set(2, 6);
      const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, color: 0xe6f6ff, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide });
      const fDx = Math.cos(GALLERY_ISLAND.fallTh), fDz = Math.sin(GALLERY_ISLAND.fallTh);
      const fR = TER.islandRim(GALLERY_ISLAND.fallTh);
      const fLipX = cx + fDx * fR, fLipZ = cz + fDz * fR;
      const fallLipY = TER.islandHeight(fLipX, fLipZ);
      const fGeo = new THREE.PlaneGeometry(8.0, 420, 4, 28);
      const fp = fGeo.attributes.position, fc = new Float32Array(fp.count * 3);
      for (let i = 0; i < fp.count; i++) {
        const fy = 210 - fp.getY(i);
        const frac = fy / 420;
        fp.setX(i, fp.getX(i) * (1 + frac * 4.2));
        fp.setZ(i, Math.pow(frac, 0.65) * 32);
        const fade = Math.min(1, frac * 14) * (1 - smooth(frac, 0.52, 1.0));
        fc.set([fade, fade, fade], i * 3);
      }
      fGeo.setAttribute("color", new THREE.BufferAttribute(fc, 3));
      fallMat.vertexColors = true;
      const fallMesh = new THREE.Mesh(fGeo, fallMat);
      fallMesh.position.set(fLipX + fDx * 2, fallLipY - 210, fLipZ + fDz * 2);
      fallMesh.rotation.y = Math.atan2(fDx, fDz);
      fallMesh.renderOrder = 4;
      grp.add(fallMesh);

      const mistSprites = [];
      for (let i = 0; i < 14; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xdff2ff, transparent: true, opacity: 0.22, depthWrite: false }));
        const frac = i / 14;
        sp.userData = { base: new THREE.Vector3(fLipX + fDx * (10 + frac * 28), fallLipY - 12 - frac * 290, fLipZ + fDz * (10 + frac * 28)), ph: i * 0.9, sc: 18 + frac * 75 };
        sp.position.copy(sp.userData.base); sp.scale.setScalar(sp.userData.sc); sp.renderOrder = 5;
        grp.add(sp); mistSprites.push(sp);
      }

      return {
        update(t) {
          fallTex.offset.y = (t * 0.45) % 1;
          for (const s of sats) s.g.position.y = s.y0 + Math.sin(t * s.sp + s.ph) * s.amp;
          for (const sp of mistSprites) {
            const u = sp.userData, drift = (t * 0.12 + u.ph) % 1;
            sp.position.set(u.base.x + fDx * drift * 24, u.base.y - drift * 35, u.base.z + fDz * drift * 24);
            sp.scale.setScalar(u.sc * (0.7 + drift * 0.8));
            sp.material.opacity = 0.24 * Math.sin(drift * Math.PI);
          }
        },
      };
    })();
    // ---------- The valley lake and its mirror (lives in groundDetail) ----------
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2600), new THREE.MeshStandardMaterial({ color: 0x0f1c22, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.3 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(-900, TER.LAKE, 60);
    groundDetail.add(water);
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
    const reflDir = new THREE.Vector3(), reflSize = new THREE.Vector2(), reflN = new THREE.Vector3(0, 1, 0), reflP = new THREE.Vector3();
    const reflLook = new THREE.Vector3(), reflPlane = new THREE.Plane(), reflClip = new THREE.Vector4(), reflQ = new THREE.Vector4();
    const reflHidden = [];
    const reflect = () => {
      refl.on.value = 0;
      const cp = camera.position, lakeY = TER.LAKE + GROUND_Y;
      if (cp.y < lakeY + 1 || cp.y + ALT_OFF > 2500 || !R.reg.root.visible) return;
      camera.getWorldDirection(reflDir);
      if (reflDir.x > 0.35 && cp.x > -14) return;
      renderer.getDrawingBufferSize(reflSize);
      const rScale = Q.ultra ? 0.45 : 0.35;
      const w = Math.max(64, Math.round(reflSize.x * rScale)), h = Math.max(64, Math.round(reflSize.y * rScale));
      if (refl.rt.width !== w || refl.rt.height !== h) refl.rt.setSize(w, h);
      const vc = refl.cam;
      reflP.set(0, lakeY, 0);
      camera.updateMatrixWorld();
      vc.position.set(cp.x, 2 * lakeY - cp.y, cp.z);
      reflLook.set(0, 0, -1).transformDirection(camera.matrixWorld).add(cp);
      reflLook.y = 2 * lakeY - reflLook.y;
      vc.up.set(0, 1, 0).transformDirection(camera.matrixWorld).reflect(reflN);
      vc.lookAt(reflLook); vc.far = camera.far; vc.updateMatrixWorld();
      vc.projectionMatrix.copy(camera.projectionMatrix);
      reflPlane.setFromNormalAndCoplanarPoint(reflN, reflP).applyMatrix4(vc.matrixWorldInverse);
      reflClip.set(reflPlane.normal.x, reflPlane.normal.y, reflPlane.normal.z, reflPlane.constant);
      const pm = vc.projectionMatrix.elements;
      if (renderer.capabilities.reversedDepthBuffer) {
        // (Claude 12-10, ?rz=1) oblique near plane for reversed [0,1] depth: the near plane (depth 1) becomes the
        // lake plane; the far plane passes through the far frustum corner q on the clip plane's side.
        reflQ.set(Math.sign(reflClip.x), Math.sign(reflClip.y), 0, 1).applyMatrix4(camera.projectionMatrixInverse);
        const a = -reflQ.z / reflClip.dot(reflQ);
        pm[2] = -a * reflClip.x; pm[6] = -a * reflClip.y; pm[10] = -1 - a * reflClip.z; pm[14] = -a * reflClip.w;
      } else {
        reflQ.set((Math.sign(reflClip.x) + pm[8]) / pm[0], (Math.sign(reflClip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
        reflClip.multiplyScalar(2 / reflClip.dot(reflQ));
        pm[2] = reflClip.x; pm[6] = reflClip.y; pm[10] = reflClip.z + 1; pm[14] = reflClip.w;
      }
      vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      refl.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      reflHidden.length = 0;
      for (const o of scene.children) {
        if (o === R.reg.root || o === groundWorld || refl.keep.has(o) || !o.visible) continue;
        o.visible = false; reflHidden.push(o);
      }
      for (const o of R.reg.root.children) {
        if (o === R.reg.root || o === groundWorld || refl.keep.has(o) || !o.visible) continue;
        o.visible = false; reflHidden.push(o);
      }
      const autoShadow = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      const prevRT = renderer.getRenderTarget();
      renderer.setRenderTarget(refl.rt);
      renderer.clear();
      renderer.render(scene, vc);
      renderer.setRenderTarget(prevRT);
      renderer.shadowMap.autoUpdate = autoShadow;
      for (const o of reflHidden) o.visible = true;
      refl.on.value = 1;
    };

    // ---------- Trees, rocks and grass ----------
    const tint = (geo, hex) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      const c = new THREE.Color(hex), arr = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
      g.setAttribute("color", new THREE.BufferAttribute(arr, 3)); g.deleteAttribute("uv");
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
      crown(2.6, 0, 6.2, 0, 0x4f7a32), crown(2.0, 1.6, 5.3, 0.7, 0x5a8638),
      crown(2.1, -1.4, 5.6, -0.8, 0x47702e), crown(1.7, 0.3, 7.6, 0.2, 0x63903c),
    ]);
    const birchGeo = mergeGeometries([
      tint(at(new THREE.CylinderGeometry(0.11, 0.17, 6.5, 5), 0, 3.25, 0), 0xd9d4c8),
      crown(1.5, 0, 6.6, 0, 0x8aa244), crown(1.2, 0.8, 5.6, 0.3, 0x9bb04c), crown(1.1, -0.6, 7.6, -0.2, 0x7f9a3e),
    ]);
    const farGeo = tint(at(new THREE.ConeGeometry(2.4, 9, 5), 0, 4.5, 0), 0x2e4728);
    const rockGeo = tint(new THREE.IcosahedronGeometry(1, 0), 0x77736b);
    const grassGeo = (() => {
      const parts2 = [];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.3, g = new THREE.BufferGeometry(), lean = 0.15;
        const p = [Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06, -Math.cos(a) * 0.06, 0, -Math.sin(a) * 0.06, Math.cos(a + 1.57) * lean, 0.45 + (k % 2) * 0.15, Math.sin(a + 1.57) * lean];
        g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3));
        g.setAttribute("color", new THREE.BufferAttribute(new Float32Array([0.22, 0.3, 0.12, 0.22, 0.3, 0.12, 0.52, 0.62, 0.26]), 3));
        g.computeVertexNormals(); parts2.push(g);
      }
      return mergeGeometries(parts2);
    })();
    const treeMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { stiff: 0.9 });
    const leafMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { flutter: 0.06 });
    const grassMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { flutter: 0.02, stiff: 0.02 });
    const rockMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const pineMat = WX.sway(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { stiff: 0.7, flutter: 0.045 });

    const instancedTo = (parent, geo, material, list, { shadow = false, spread = 0.12 } = {}) => {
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
      parent.add(mesh);
      return mesh;
    };
    const addRocksTo = (parent, list) => {
      if (!list.length) return;
      const rocks = new THREE.InstancedMesh(rockGeo, rockMat, list.length);
      const m4 = new THREE.Matrix4(), e = new THREE.Euler();
      list.forEach(([x, y, z, s, r], i) => {
        e.set(r, r * 1.7, r * 0.6);
        m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(s * 1.3, s * 0.8, s));
        rocks.setMatrixAt(i, m4);
      });
      rocks.castShadow = true; rocks.receiveShadow = true;
      parent.add(rocks);
    };

    // Ground world forest & rocks
    const lists = { pine: [], broad: [], birch: [], far: [], rock: [], grass: [] };
    const rnd = rng(77);
    const slopeAt = (x, z, hFn = TER.height) => { const h = hFn(x, z); return Math.hypot(hFn(x + 1.5, z) - h, hFn(x, z + 1.5) - h) / 1.5; };
    const clearOf = (x, z) => TER.padDist(x, z) > 7 && !(x < -12 && x > -60 && z > -14 && z < 26);
    const dens = Q.density;
    const nearStep = Q.ultra ? 4.3 : 5.2;
    for (let x = NEAR.x0 + 4; x < NEAR.x1 - 4; x += nearStep) for (let z = NEAR.z0 + 4; z < NEAR.z1 - 4; z += nearStep) {
      const px = x + (rnd() - 0.5) * nearStep, pz = z + (rnd() - 0.5) * nearStep;
      if (!clearOf(px, pz)) continue;
      const h = TER.height(px, pz);
      if (h < TER.LAKE + 1.2) continue;
      const s = slopeAt(px, pz), forest = TER.fbm(px / 90 + 40, pz / 90, 3);
      if (s > 1.2) { if (rnd() < 0.05 * dens) lists.rock.push([px, h - 0.3, pz, 1.2 + rnd() * 2.6, rnd() * 6]); continue; }
      let p = (forest - 0.35) * 2.2; if (x > 20) p += 0.15;
      if (rnd() < 0.012) lists.rock.push([px, h - 0.2, pz, 0.6 + rnd() * 1.8, rnd() * 6]);
      if (rnd() > p * dens) continue;
      const kind = forest > 0.55 || h > 60 ? (rnd() < 0.8 ? "pine" : "birch") : rnd() < 0.55 ? "broad" : rnd() < 0.5 ? "birch" : "pine";
      lists[kind].push([px, h - 0.15, pz, 0.7 + rnd() * 0.75, rnd() * 6.28]);
    }
    const farStep = Q.ultra ? 20 : 24;
    for (let x = -4300; x < 3700; x += farStep) for (let z = -4100; z < 4200; z += farStep) {
      const px = x + (rnd() - 0.5) * (farStep - 2), pz = z + (rnd() - 0.5) * (farStep - 2);
      if (inNear(px, pz, 30) || TER.fbm(px / 200 + 40, pz / 200, 3) < 0.5 || rnd() > 0.55 * dens) continue;
      const h = TER.height(px, pz); if (h < TER.LAKE + 2 || h > 330) continue;
      lists.far.push([px, h - 1, pz, 1.4 + rnd() * 1.2, 0]);
    }
    for (let i = 0; i < 9000 * dens; i++) {
      const px = -40 + rnd() * 120, pz = -50 + rnd() * 140;
      if (TER.padDist(px, pz) < 1.5 || TER.fbm(px / 9, pz / 9, 2) < 0.42 || slopeAt(px, pz) > 0.9) continue;
      lists.grass.push([px, TER.height(px, pz) - 0.03, pz, 0.7 + rnd() * 0.9, rnd() * 6.28]);
    }
    instancedTo(groundDetail, pineGeo, pineMat, lists.pine, { shadow: !ISLAND });
    instancedTo(groundDetail, broadGeo, leafMat, lists.broad, { shadow: !ISLAND });
    instancedTo(groundDetail, birchGeo, leafMat, lists.birch, { shadow: !ISLAND });
    refl.keep.add(instancedTo(groundDetail, farGeo, treeMat, lists.far, { spread: 0.18 }));
    refl.keep.add(near).add(far).add(sky);
    near.userData.keep = far.userData.keep = true;
    instancedTo(groundDetail, grassGeo, grassMat, lists.grass, { spread: 0.25 });
    addRocksTo(groundDetail, lists.rock);

    // Floating Gallery Island trees, boulders & grass (?island=1)
    if (ISLAND) {
      const il = { pine: [], broad: [], birch: [], rock: [], grass: [] };
      const ri = rng(517);
      const cx = GALLERY_ISLAND.cx, cz = GALLERY_ISLAND.cz;
      const islStep = Q.ultra ? 5.2 : 6.5;
      for (let x = cx - 245; x <= cx + 245; x += islStep) for (let z = cz - 245; z <= cz + 245; z += islStep) {
        const px = x + (ri() - 0.5) * (islStep - 1), pz = z + (ri() - 0.5) * (islStep - 1);
        if (TER.islandDist(px, pz) < 12 || !clearOf(px, pz)) continue;
        // Keep the immediate west vista from deck/lookout/terrace, east bridge & spring pond open
        if (px < -12 && px > -78 && pz > -6 && pz < 44) continue;
        if (px > 12 && px < 35 && pz > 25 && pz < 34) continue;
        if (Math.hypot(px - GALLERY_ISLAND.pondX, pz - GALLERY_ISLAND.pondZ) < 16) continue;
        const h = TER.islandHeight(px, pz), s = slopeAt(px, pz, TER.islandHeight);
        if (s > 0.9) { if (ri() < 0.15 * dens) il.rock.push([px, h - 0.3, pz, 1.0 + ri() * 2.2, ri() * 6]); continue; }
        if (ri() < 0.025) il.rock.push([px, h - 0.2, pz, 0.6 + ri() * 1.5, ri() * 6]);
        const forest = TER.fbm(px / 70 + 11, pz / 70 - 5, 3);
        if (ri() > Math.max(0.18, (forest - 0.2) * 1.45) * dens) continue;
        const kind = ri() < 0.55 ? "pine" : ri() < 0.8 ? "broad" : "birch";
        il[kind].push([px, h - 0.15, pz, 0.72 + ri() * 0.75, ri() * 6.28]);
      }
      for (let i = 0; i < 4600 * dens; i++) {
        const px = cx - 220 + ri() * 440, pz = cz - 220 + ri() * 440;
        if (TER.islandDist(px, pz) < 10 || TER.padDist(px, pz) < 1.5 || slopeAt(px, pz, TER.islandHeight) > 0.85) continue;
        if (Math.hypot(px - GALLERY_ISLAND.pondX, pz - GALLERY_ISLAND.pondZ) < 15) continue;
        il.grass.push([px, TER.islandHeight(px, pz) - 0.03, pz, 0.7 + ri() * 0.9, ri() * 6.28]);
      }
      instancedTo(R.root, pineGeo, pineMat, il.pine, { shadow: true });
      instancedTo(R.root, broadGeo, leafMat, il.broad, { shadow: true });
      instancedTo(R.root, birchGeo, leafMat, il.birch, { shadow: true });
      instancedTo(R.root, grassGeo, grassMat, il.grass, { spread: 0.25 });
      addRocksTo(R.root, il.rock);
    }

    // ---------- The building (unchanged inside on both ground and floating island!) ----------
    const walls = [];
    const WT = 0.3, RH = H + 0.45, WING = 12, WH = 4.5, WZ0 = FOYER, WZ1 = LEN - 4;
    const localH = (x, z) => (ISLAND ? TER.islandHeight(x, z) : TER.height(x, z));
    {
      const g = new THREE.PlaneGeometry(W * 2, LEN - Z0); g.rotateX(-Math.PI / 2); scaleUV(g, (W * 2) / 3.2, (LEN - Z0) / 3.2);
      const f = new THREE.Mesh(g, floorMat); f.position.set(0, 0, (LEN + Z0) / 2); f.receiveShadow = true; R.add(f);
    }
    const pave = (x0, x1, z0, z1) => {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); scaleUV(g, (x1 - x0) / 2.4, (z1 - z0) / 2.4);
      const m = new THREE.Mesh(g, M.paving); m.position.set((x0 + x1) / 2, 0.015, (z0 + z1) / 2); m.receiveShadow = true; R.add(m);
    };
    pave(-12.5, 17, -14, Z0 - WT); pave(W + 0.05, 17, Z0 - WT, FOYER); pave(-14, 15, LEN + WT, 58);
    pave(-14, -WING - WT, FOYER, LEN + WT); pave(WING + WT, 15, FOYER, LEN + WT); pave(-12.5, -W - 0.05, Z0 - WT, 0.3);

    const CL0 = 5.4, CL1 = 7.5, beams = [];
    for (let z = SKY_Z0; z <= SKY_Z1 + 0.01; z += 3.5) beams.push(z);
    for (const side of [-1, 1]) {
      const x = side * W, doorsHere = SLOTS.filter((sl) => sl.dir.x === side && ROOMS[sl.room]).map((sl) => sl.base.z).sort((p, q) => p - q);
      let z = FOYER;
      const run = (z0, z1) => {
        if (z1 - z0 < 0.01) return;
        panel(z1 - z0, CL0, M.plaster, x, CL0 / 2, (z0 + z1) / 2, -side * Math.PI / 2, 0, 3);
        walls.push([x, z0, x, z1]);
        slab(Math.min(x, x - side * 0.018), Math.max(x, x - side * 0.018), 0, 0.1, z0, z1, M.steel);
      };
      for (const dz of doorsHere) { run(z, dz - DOOR_HALF); panel(DOOR_HALF * 2, CL0 - DOOR_H, M.plaster, x, DOOR_H + (CL0 - DOOR_H) / 2, dz, -side * Math.PI / 2, 0, 3); z = dz + DOOR_HALF; }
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
      for (const [zz, face] of [[WZ0 - WT, Math.PI], [WZ1 + WT, 0]]) { panel(WING + WT - W, WH, M.timber, side * (W + WING + WT) / 2, WH / 2, zz, face, 0, 2.5); walls.push([side * W, zz, side * (WING + WT), zz]); }
      slab(Math.min(side * W, side * (WING + WT + 0.7)), Math.max(side * W, side * (WING + WT + 0.7)), WH, WH + 0.32, WZ0 - WT - 0.7, WZ1 + WT + 0.7, M.concrete);
      const roofTop = new THREE.PlaneGeometry(WING + WT + 0.6 - W - WT, WZ1 - WZ0 + 2 * WT + 1.2); roofTop.rotateX(-Math.PI / 2); scaleUV(roofTop, 1.2, 6);
      const rt = new THREE.Mesh(roofTop, M.greenRoof); rt.position.set(side * (W + WT + WING + WT + 0.6) / 2, WH + 0.33, (WZ0 + WZ1) / 2); rt.receiveShadow = true; R.add(rt);
      for (let fz = WZ0 + 1.2; fz < WZ1 - 0.5; fz += 1.75) slab(Math.min(xw + side * WT, xw + side * (WT + 0.22)), Math.max(xw + side * WT, xw + side * (WT + 0.22)), 0, WH, fz - 0.05, fz + 0.05, M.timber);
      const GZ0 = Z0, GZ1 = FOYER, OPEN0 = 3.4, OPEN1 = 6.6;
      slab(x - 0.01, x + 0.01, 0, H, GZ0, OPEN0, M.glass); slab(x - 0.01, x + 0.01, 0, H, OPEN1, GZ1, M.glass); slab(x - 0.01, x + 0.01, 3, H, OPEN0, OPEN1, M.glass);
      walls.push([x, GZ0, x, OPEN0, -99, 8.3], [x, OPEN1, x, GZ1, -99, 8.3]);
      for (let k = 0; k <= 7; k++) { const mz = GZ0 + ((GZ1 - GZ0) * k) / 7; slab(x - 0.07, x + 0.07, 0, H, mz - 0.05, mz + 0.05, M.steel); }
      for (const ty of [3, 5.6]) slab(x - 0.07, x + 0.07, ty - 0.05, ty + 0.05, GZ0, GZ1, M.steel);
      slab(x - 0.08, x + 0.08, 0, 0.12, GZ0, OPEN0, M.steel); slab(x - 0.08, x + 0.08, 0, 0.12, OPEN1, GZ1, M.steel);
      for (const [zc, sgn] of [[OPEN0 - 0.8, 1], [OPEN1 + 0.8, -1]]) {
        slab(x + side * 0.1 - 0.012, x + side * 0.1 + 0.012, 0.02, 3 - 0.06, zc - 0.78, zc + 0.78, M.glass);
        slab(x + side * 0.1 - 0.03, x + side * 0.1 + 0.03, 0.02, 3 - 0.06, zc + sgn * 0.72 - 0.03, zc + sgn * 0.72 + 0.03, M.steel);
      }
    }
    {
      const farW = wallFaces(W * 2, H, M.plaster, MAIN ? { x: 0, half: MAIN_DOOR.half, h: MAIN_DOOR.h } : null, null); farW.position.set(0, 0, LEN); farW.rotation.y = Math.PI; R.add(farW);
      const out = wallFaces(W * 2 + WT * 2, RH, M.concrete, MAIN ? { x: 0, half: MAIN_DOOR.half, h: MAIN_DOOR.h } : null, null); out.position.set(0, 0, LEN + WT); R.add(out);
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
      slab(x0, -SKY_X, H, RH, z0, z1, M.concrete); slab(SKY_X, x1, H, RH, z0, z1, M.concrete);
      slab(-SKY_X, SKY_X, H, RH, z0, SKY_Z0, M.concrete); slab(-SKY_X, SKY_X, H, RH, SKY_Z1, z1, M.concrete);
      const fy0 = H - 0.03, fy1 = RH + 0.05;
      slab(x0 - 0.03, x1 + 0.03, fy0, fy1, z0 - 0.03, z0, M.steel); slab(x0 - 0.03, x1 + 0.03, fy0, fy1, z1, z1 + 0.03, M.steel);
      slab(x0 - 0.03, x0, fy0, fy1, z0, z1, M.steel); slab(x1, x1 + 0.03, fy0, fy1, z0, z1, M.steel);
      for (const s of [-1, 1]) panel(W - SKY_X, LEN - Z0, M.ceiling, s * (W + SKY_X) / 2, H - 0.005, (LEN + Z0) / 2, 0, Math.PI / 2);
      const RIDGE = 1.1, len = SKY_Z1 - SKY_Z0, pitch = Math.atan2(RIDGE, SKY_X), span = Math.hypot(RIDGE, SKY_X);
      for (const s of [-1, 1]) {
        const g = new THREE.PlaneGeometry(span, len), m = new THREE.Mesh(g, M.glass);
        m.rotation.set(-Math.PI / 2, 0, -s * pitch, "ZXY"); m.position.set(s * SKY_X / 2, RH + RIDGE / 2, (SKY_Z0 + SKY_Z1) / 2); R.add(m);
        for (let bz = SKY_Z0; bz <= SKY_Z1 + 0.01; bz += 1.75) { const bar = new THREE.Mesh(new THREE.BoxGeometry(span, 0.07, 0.07), M.steel); bar.rotation.z = -s * pitch; bar.position.set(s * SKY_X / 2, RH + RIDGE / 2 + 0.03, bz); bar.castShadow = true; R.add(bar); }
      }
      slab(-0.06, 0.06, RH + RIDGE - 0.02, RH + RIDGE + 0.1, SKY_Z0, SKY_Z1, M.steel);
      const gableGlass = M.glass.clone(); gableGlass.side = THREE.DoubleSide;
      for (const zz of [SKY_Z0, SKY_Z1]) { const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-SKY_X, RH, zz, SKY_X, RH, zz, 0, RH + RIDGE, zz]), 3)); tri.computeVertexNormals(); R.add(new THREE.Mesh(tri, gableGlass)); }
      for (const bz of beams) slab(-W, W, H - 0.7, H, bz - 0.13, bz + 0.13, M.glulam);
      slab(x0, x1, RH - 0.05, RH + 0.12, z0 - 0.05, z0 + 0.05, M.steel); slab(x0, x1, RH - 0.05, RH + 0.12, z1 - 0.05, z1 + 0.05, M.steel);
      slab(x0 - 0.05, x0 + 0.05, RH - 0.05, RH + 0.12, z0, z1, M.steel); slab(x1 - 0.05, x1 + 0.05, RH - 0.05, RH + 0.12, z0, z1, M.steel);
    }

    const DECK = { x0: -18.5, x1: -W, z0: 0.3, z1: 9.7 };
    {
      slab(DECK.x0, DECK.x1, -0.45, 0, DECK.z0, DECK.z1, M.concrete);
      const g = new THREE.PlaneGeometry(DECK.x1 - DECK.x0, DECK.z1 - DECK.z0); g.rotateX(-Math.PI / 2); scaleUV(g, (DECK.x1 - DECK.x0) / 2, (DECK.z1 - DECK.z0) / 2);
      const top = new THREE.Mesh(g, M.deck); top.position.set((DECK.x0 + DECK.x1) / 2, 0.02, (DECK.z0 + DECK.z1) / 2); top.receiveShadow = true; R.add(top);
      const BH = 1.1;
      const rail = (xa, za, xb, zb) => {
        const len = Math.hypot(xb - xa, zb - za), m = new THREE.Mesh(new THREE.BoxGeometry(len, BH - 0.1, 0.02), M.glass);
        m.position.set((xa + xb) / 2, 0.05 + (BH - 0.1) / 2, (za + zb) / 2); m.rotation.y = -Math.atan2(zb - za, xb - xa); R.add(m);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.05, 0.08), M.steel);
        cap.position.set((xa + xb) / 2, BH, (za + zb) / 2); cap.rotation.y = m.rotation.y; cap.castShadow = true; R.add(cap);
        walls.push([xa, za, xb, zb]);
      };
      rail(DECK.x0, DECK.z0, DECK.x0, DECK.z1); rail(DECK.x0, DECK.z0, -12.5, DECK.z0); rail(LOWER.stair.x1, DECK.z1, -14, DECK.z1);
      for (const z of [DECK.z0 + 0.6, DECK.z1 - 0.6]) { const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9, 0.22), M.steel); strut.position.set(-15.2, -3.8, z); strut.rotation.z = -0.55; strut.castShadow = true; R.add(strut); }
      outBench(-16.2, -15.6, 0, 2.2, 7.8);
    }

    // Rowboat on the glacial lake (in groundWorld)
    const dock = (() => {
      const eye = new THREE.Vector3(-19, 6.5, 31);
      let spot = null;
      for (let d = 80; d < 700 && !spot; d += 6) for (const a of [0.12, -0.05, 0.25, -0.2]) {
        const px = eye.x - Math.cos(a) * d, pz = eye.z + Math.sin(a) * d;
        if (TER.height(px, pz) > TER.LAKE - 2) continue;
        let seen = true;
        for (let t = 0.04; t < 0.97 && seen; t += 0.02) if (TER.height(eye.x + (px - eye.x) * t, eye.z + (pz - eye.z) * t) > eye.y + (TER.LAKE + 1.5 - eye.y) * t - (eye.x + (px - eye.x) * t < -30 ? 16 : 0.3)) seen = false;
        if (seen) { spot = { x: px - Math.cos(a) * 25, z: pz + Math.sin(a) * 25 }; break; }
      }
      spot ??= { x: -320, z: 40 };
      const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.9, flatShading: true }), dark = new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: 0.95, flatShading: true }), boat = new THREE.Group();
      const hullG = new THREE.BoxGeometry(4.4, 0.62, 1.5, 8, 2, 2), hp = hullG.attributes.position;
      for (let i = 0; i < hp.count; i++) { const x = hp.getX(i) / 2.2, y = hp.getY(i), pinch = 1 - Math.pow(Math.abs(x), 2.2) * 0.9; hp.setZ(i, hp.getZ(i) * pinch * (y < 0 ? 0.62 : 1)); hp.setY(i, y + Math.pow(Math.abs(x), 3) * 0.28 * (y > 0 ? 1 : 0.4)); }
      hullG.computeVertexNormals();
      const hull = new THREE.Mesh(hullG, new THREE.MeshStandardMaterial({ color: 0x9c3b2a, roughness: 0.7, flatShading: true })); hull.castShadow = true; boat.add(hull);
      const inside = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 1.05), wood); inside.position.y = 0.2; boat.add(inside);
      for (const sx of [-0.7, 0.8]) { const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.25), wood); seat.position.set(sx, 0.36, 0); boat.add(seat); }
      for (const sz of [-1, 1]) { const oar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.08), wood); oar.position.set(-0.1, 0.42, sz * 0.45); oar.rotation.y = sz * 0.12; boat.add(oar); }
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.9, 0.07), dark); pole.position.set(1.75, 1.1, 0); boat.add(pole);
      const lampMat = new THREE.MeshBasicMaterial({ color: 0x2a2018 }), lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), lampMat); lamp.position.set(1.75, 2.15, 0); boat.add(lamp);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff9a40, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false, toneMapped: false }));
      halo.scale.setScalar(16); halo.renderOrder = 10; halo.position.copy(lamp.position); boat.add(halo);
      boat.position.set(spot.x, TER.LAKE + 0.12, spot.z); boat.rotation.y = 0.6;
      g.add(boat); g.traverse((o) => { o.userData.keep = true; }); groundDetail.add(g); refl.keep.add(g);
      return {
        spot,
        update(t, lampK, wind) {
          const sw = 1 + wind * 2;
          boat.position.y = TER.LAKE + 0.12 + Math.sin(t * 0.9) * 0.05 * sw;
          boat.rotation.z = Math.sin(t * 0.7 + 1) * 0.03 * sw; boat.rotation.x = Math.sin(t * 1.1) * 0.035 * sw; boat.rotation.y = 0.6 + Math.sin(t * 0.05) * 0.5;
          const k = clamp(lampK * 1.4, 0, 1) * (0.92 + 0.08 * Math.sin(t * 9.3) * Math.sin(t * 3.1));
          lampMat.color.setRGB(0.16 + k * 1.0, 0.12 + k * 0.62, 0.09 + k * 0.25); halo.material.opacity = k;
        },
      };
    })();

    // Fire pit on the deck
    const FIRE = { x: -12.2, z: 5, k: 0 };
    const fire = (() => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.7, 0.36, 12), M.concrete); bowl.position.set(FIRE.x, 0.2, FIRE.z); bowl.castShadow = bowl.receiveShadow = true; R.add(bowl);
      const coalMat = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.9, emissive: 0xff5a14, emissiveIntensity: 0, flatShading: true });
      const coals = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), coalMat); coals.scale.set(1, 0.16, 1); coals.position.set(FIRE.x, 0.38, FIRE.z); coals.userData.keep = true; R.add(coals);
      const logMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.95, emissive: 0xff4a10, emissiveIntensity: 0 });
      for (let i = 0; i < 4; i++) { const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.95, 6), logMat); const a = i * 0.8 + 0.3; log.position.set(FIRE.x + Math.cos(a) * 0.12, 0.5, FIRE.z + Math.sin(a) * 0.12); log.rotation.set(Math.PI / 2 - 0.55, 0, 0); log.rotation.order = "YXZ"; log.rotation.y = a; log.userData.keep = true; R.add(log); }
      walls.push([FIRE.x - 0.85, FIRE.z - 0.85, FIRE.x + 0.85, FIRE.z - 0.85, -0.5, 2], [FIRE.x + 0.85, FIRE.z - 0.85, FIRE.x + 0.85, FIRE.z + 0.85, -0.5, 2], [FIRE.x + 0.85, FIRE.z + 0.85, FIRE.x - 0.85, FIRE.z + 0.85, -0.5, 2], [FIRE.x - 0.85, FIRE.z + 0.85, FIRE.x - 0.85, FIRE.z - 0.85, -0.5, 2]);
      outBench(-10.3, -9.75, 0, 3.6, 6.4);
      walls.push([-10.3, 3.6, -9.75, 3.6, -0.5, 2], [-9.75, 3.6, -9.75, 6.4, -0.5, 2], [-9.75, 6.4, -10.3, 6.4, -0.5, 2], [-10.3, 6.4, -10.3, 3.6, -0.5, 2]);
      const fU = { time: WX.U.time, k: { value: 0 }, wind: WX.U.wind, windDir: WX.U.windDir }, FL = 7;
      const fg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0)), fs = new Float32Array(FL * 4), fr = rng(404);
      for (let i = 0; i < FL; i++) fs.set([(fr() - 0.5) * 0.5, (fr() - 0.5) * 0.5, fr(), 0.55 + fr() * 0.5], i * 4);
      fg.setAttribute("fseed", new THREE.InstancedBufferAttribute(fs, 4)); fg.instanceCount = FL;
      const flameMat = new THREE.ShaderMaterial({
        uniforms: fU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: `attribute vec4 fseed; uniform float time, k, wind; uniform vec2 windDir; varying vec2 vUv; varying float vS;
          void main() { vec3 base = vec3(${FIRE.x.toFixed(2)} + fseed.x, 0.42, ${FIRE.z.toFixed(2)} + fseed.y); float hgt = fseed.w * k * (0.85 + 0.25 * sin(time * (3.0 + fseed.z * 4.0) + fseed.z * 30.0)); vec3 toEye = cameraPosition - base; vec3 side = normalize(vec3(-toEye.z, 0.0, toEye.x)); float v = position.y; vec3 p = base + side * position.x * 0.55 * fseed.w + vec3(0.0, v * hgt, 0.0); p.xz += (windDir * (0.15 + wind * 0.9) + vec2(sin(time * 2.3 + fseed.z * 9.0), cos(time * 1.9 + fseed.z * 7.0)) * 0.08) * v * v * hgt; vUv = uv; vS = fseed.z; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `uniform float time, k; varying vec2 vUv; varying float vS;
          float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + vec2(1.0, 1.0)), f.x), f.y); }
          void main() { vec2 p = vUv - vec2(0.5, 0.0); float n = fn(vec2(p.x * 4.0 + vS * 10.0, p.y * 3.0 - time * 3.2)) * 0.65 + fn(vec2(p.x * 9.0, p.y * 7.0 - time * 5.0)) * 0.35; float w = (1.0 - vUv.y) * 0.48 * (0.55 + 0.7 * n); float x = abs(p.x + (n - 0.5) * 0.3 * vUv.y); float body = smoothstep(w, w * 0.25, x) * smoothstep(1.0, 0.35, vUv.y + n * 0.35) * smoothstep(0.0, 0.08, vUv.y); gl_FragColor = vec4(mix(vec3(0.9, 0.18, 0.02), vec3(1.0, 0.78, 0.35), body * body) * body * 1.6 * min(1.0, k * 1.5), 1.0); }`,
      });
      const flames = new THREE.Mesh(fg, flameMat); flames.frustumCulled = false; flames.renderOrder = 9; flames.userData.keep = true; R.add(flames);
      const EM = 70, eg = new THREE.BufferGeometry(), ep = new Float32Array(EM * 3);
      for (let i = 0; i < EM; i++) ep.set([fr(), fr(), fr()], i * 3);
      eg.setAttribute("position", new THREE.BufferAttribute(ep, 3));
      const emberMat = new THREE.ShaderMaterial({
        uniforms: fU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `uniform float time, k, wind; uniform vec2 windDir; varying float vA;
          void main() { vec3 s = position; float life = fract(time * (0.25 + s.x * 0.3) + s.y); float y = life * (2.2 + s.z * 2.5); float a = s.x * 40.0 + life * (3.0 + s.y * 4.0); vec3 p = vec3(${FIRE.x.toFixed(2)}, 0.6 + y, ${FIRE.z.toFixed(2)}) + vec3(cos(a), 0.0, sin(a)) * (0.15 + life * 0.5 * s.z); p.xz += windDir * (0.3 + wind * 2.5) * life * life * 2.0; vA = k * (1.0 - life) * smoothstep(0.0, 0.05, life) * (0.6 + 0.4 * sin(time * 20.0 + s.x * 60.0)); vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = vA > 0.01 ? clamp(30.0 / -mv.z, 1.5, 5.0) : 0.0; }`,
        fragmentShader: `varying float vA; void main() { gl_FragColor = vec4(vec3(1.0, 0.55, 0.15) * smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vA * 1.8, 1.0); }`,
      });
      const embers = new THREE.Points(eg, emberMat); embers.frustumCulled = false; embers.renderOrder = 9; embers.userData.keep = true; R.add(embers);
      const light = new THREE.PointLight(0xff8a3c, 0, 11, 1.6); light.position.set(FIRE.x, 1.1, FIRE.z); R.add(light);
      return {
        update(t, lampK, rain) {
          const k = clamp(lampK * 1.3, 0, 1) * (1 - rain * 0.45);
          FIRE.k = k; fU.k.value = k;
          const flick = 0.75 + 0.15 * Math.sin(t * 13.1) + 0.1 * Math.sin(t * 23.7 + 1.3) + 0.08 * Math.sin(t * 7.3);
          light.intensity = 9 * k * flick; coalMat.emissiveIntensity = (0.6 + 0.4 * Math.sin(t * 1.7)) * 0.75 * k; logMat.emissiveIntensity = 0.1 * k * flick;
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
          const px = xa + ((xb - xa) * s) / len, pz = za + ((zb - za) * s) / len;
          if (ISLAND && TER.islandDist(px, pz) < 6) { prev = null; continue; }
          const py = localH(px, pz);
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
    parapet(-12.5, -16, -12.5, DECK.z0, true); parapet(-14, DECK.z1, -14, 58, true);
    if (!ISLAND) { parapet(-13, 58, -13, 165, false); parapet(-13, -115, -13, -16, false); }
    parapet(-13, -16, -12.5, -16, true); parapet(-14, 58, -13, 58, true);

    // ---------- Upper level: roof walks, bridge, lookout ----------
    const SURF = [];
    const ROOF = WH + 0.33, ROOF2 = RH;
    const CAT = { y: RH + 1.3, z0: 26.6, z1: 28.6, x: 3.6, foot: 5.2 };
    const STAIR = { x0: 7.45, x1: 8.85, z0: 36, z1: 44, land: 45.6 };
    const BRIDGE = { z0: 28.4, z1: 30.4, x0: WING + WT + 0.55, x1: 31 };
    const LOOK = { x0: -21.5, x1: -(WING + WT + 0.55), z0: 27.5, z1: 34.5 };
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xffb877 });
    const balu = (xa, za, xb, zb, y0, yLo = y0 - 0.5, yHi = y0 + 3) => {
      const len = Math.hypot(xb - xa, zb - za), ry = -Math.atan2(zb - za, xb - xa);
      const g = new THREE.Mesh(new THREE.BoxGeometry(len, 0.98, 0.02), M.glass); g.position.set((xa + xb) / 2, y0 + 0.55, (za + zb) / 2); g.rotation.y = ry; R.add(g);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.05, 0.08), M.steel); cap.position.set((xa + xb) / 2, y0 + 1.08, (za + zb) / 2); cap.rotation.y = ry; cap.castShadow = true; R.add(cap);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.015, 0.03), stripMat); strip.position.set((xa + xb) / 2, y0 + 1.045, (za + zb) / 2); strip.rotation.y = ry; R.add(strip);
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
      const xs = (a, b) => [Math.min(side * a, side * b), Math.max(side * a, side * b)], edge = side * (WING + WT + 0.55);
      const [bw0, bw1] = xs(9.3, 11.9);
      slab(bw0, bw1, ROOF - 0.02, ROOF + 0.03, WZ0 - 0.6, WZ1 + 0.6, M.deck);
      SURF.push((x, z) => (side * x > W + WT - 0.05 && side * x < WING + WT + 0.6 && z > WZ0 - WT - 0.7 && z < WZ1 + WT + 0.7 ? ROOF : null));
      const gap = side > 0 ? [BRIDGE.z0, BRIDGE.z1] : [LOOK.z0, LOOK.z1];
      balu(edge, WZ0 - WT - 0.6, edge, gap[0], ROOF); balu(edge, gap[1], edge, WZ1 + WT + 0.6, ROOF);
      balu(side * (W + WT), WZ0 - WT - 0.6, edge, WZ0 - WT - 0.6, ROOF); balu(side * (W + WT), WZ1 + WT + 0.6, edge, WZ1 + WT + 0.6, ROOF);
      const [sx0, sx1] = xs(STAIR.x0, STAIR.x1);
      steps(sx0, sx1, STAIR.z0, STAIR.z1, ROOF, ROOF2);
      const run = Math.hypot(STAIR.z1 - STAIR.z0, ROOF2 - ROOF);
      for (const sxx of [sx0 + 0.12, sx1 - 0.12]) { const str = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, run), M.steel); str.position.set(sxx, (ROOF + ROOF2) / 2 - 0.2, (STAIR.z0 + STAIR.z1) / 2); str.rotation.x = -Math.atan2(ROOF2 - ROOF, STAIR.z1 - STAIR.z0); str.castShadow = true; R.add(str); }
      const [lx0, lx1] = xs(W + WT + 1, STAIR.x1);
      slab(lx0, lx1, ROOF2 - 0.15, ROOF2 + 0.02, STAIR.z1, STAIR.land, M.concrete);
      SURF.push((x, z) => { const sx = side * x; if (sx > STAIR.x0 - 0.05 && sx < STAIR.x1 + 0.05 && z > STAIR.z0 && z < STAIR.z1) return ROOF + ((ROOF2 - ROOF) * (z - STAIR.z0)) / (STAIR.z1 - STAIR.z0); if (sx > W + WT + 0.9 && sx < STAIR.x1 + 0.05 && z >= STAIR.z1 && z < STAIR.land) return ROOF2; return null; });
      balu(side * STAIR.x1, STAIR.z0, side * STAIR.x1, STAIR.land, ROOF, ROOF - 0.3, ROOF2 + 3);
      walls.push([side * STAIR.x0, STAIR.z0, side * STAIR.x0, STAIR.z1, ROOF - 0.3, ROOF2 + 3]);
      balu(side * (W + WT + 1), STAIR.land, side * STAIR.x1, STAIR.land, ROOF2, ROOF - 0.3, ROOF2 + 3);
      const rx = side * (W + WT + 0.95);
      balu(rx, Z0 - WT - 1.15, rx, STAIR.z1, ROOF2, ROOF2 - 0.4); balu(rx, STAIR.land, rx, LEN + WT + 0.95, ROOF2, ROOF2 - 0.4);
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
      SURF.push((x, z) => { if (z < CAT.z0 || z > CAT.z1) return null; const ax = Math.abs(x); if (ax <= CAT.x) return CAT.y; if (ax < CAT.foot) return CAT.y - ((CAT.y - ROOF2) * (ax - CAT.x)) / (CAT.foot - CAT.x); return null; });
    }
    {
      const yA = ROOF, yB = localH(BRIDGE.x1, (BRIDGE.z0 + BRIDGE.z1) / 2);
      const hAt = (x) => lerp(yA, yB, clamp((x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0), 0, 1));
      const len = Math.hypot(BRIDGE.x1 - BRIDGE.x0, yB - yA), tilt = Math.atan2(yB - yA, BRIDGE.x1 - BRIDGE.x0), zc = (BRIDGE.z0 + BRIDGE.z1) / 2;
      const seg = (xa, xb) => Math.hypot(xb - xa, hAt(xb) - hAt(xa));
      const deckG = new THREE.BoxGeometry(len, 0.08, BRIDGE.z1 - BRIDGE.z0); scaleUV(deckG, len / 2, 1);
      const deckM = new THREE.Mesh(deckG, M.deck); deckM.position.set((BRIDGE.x0 + BRIDGE.x1) / 2, (yA + yB) / 2 - 0.02, zc); deckM.rotation.z = tilt; deckM.castShadow = deckM.receiveShadow = true; R.add(deckM);
      for (const zz of [BRIDGE.z0 + 0.05, BRIDGE.z1 - 0.05]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.12), M.glulam); beam.position.set((BRIDGE.x0 + BRIDGE.x1) / 2, (yA + yB) / 2 - 0.25, zz); beam.rotation.z = tilt; beam.castShadow = true; R.add(beam); }
      for (let x = BRIDGE.x0 + 4; x < BRIDGE.x1 - 2; x += 5.5) { const top = hAt(x) - 0.45, g = localH(x, zc); if (top - g > 0.4) for (const zz of [BRIDGE.z0 + 0.2, BRIDGE.z1 - 0.2]) slab(x - 0.09, x + 0.09, g - 0.3, top, zz - 0.09, zz + 0.09, M.steel); }
      const N = 8;
      for (let i = 0; i < N; i++) {
        const xa = lerp(BRIDGE.x0, BRIDGE.x1, i / N), xb = lerp(BRIDGE.x0, BRIDGE.x1, (i + 1) / N), ym = hAt((xa + xb) / 2);
        for (const zz of [BRIDGE.z0, BRIDGE.z1]) {
          slab(xa - 0.03, xa + 0.03, hAt(xa), hAt(xa) + 1.08, zz - 0.03, zz + 0.03, M.steel);
          for (const [mat2, hh, dd, yy] of [[M.steel, 0.05, 0.07, 1.08], [stripMat, 0.015, 0.03, 1.05], [M.steel, 0.012, 0.012, 0.7], [M.steel, 0.012, 0.012, 0.35]]) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(seg(xa, xb) + (mat2 === M.steel && hh > 0.04 ? 0.04 : 0), hh, dd), mat2);
            m.position.set((xa + xb) / 2, ym + yy, zz); m.rotation.z = tilt; R.add(m);
          }
          walls.push([xa, zz, xb, zz, ym - 0.7, ym + 3]);
        }
      }
      SURF.push((x, z) => (x > BRIDGE.x0 - 0.05 && x < BRIDGE.x1 && z > BRIDGE.z0 && z < BRIDGE.z1 ? hAt(x) : null));
    }
    {
      slab(LOOK.x0, LOOK.x1, ROOF - 0.5, ROOF - 0.02, LOOK.z0, LOOK.z1, M.concrete);
      const g = new THREE.PlaneGeometry(LOOK.x1 - LOOK.x0, LOOK.z1 - LOOK.z0); g.rotateX(-Math.PI / 2); scaleUV(g, (LOOK.x1 - LOOK.x0) / 2, (LOOK.z1 - LOOK.z0) / 2);
      const top = new THREE.Mesh(g, M.deck); top.position.set((LOOK.x0 + LOOK.x1) / 2, ROOF + 0.005, (LOOK.z0 + LOOK.z1) / 2); top.receiveShadow = true; R.add(top);
      balu(LOOK.x0, LOOK.z0, LOOK.x0, LOOK.z1, ROOF); balu(LOOK.x0, LOOK.z0, LOOK.x1, LOOK.z0, ROOF); balu(LOOK.x0, LOOK.z1, LOOK.x1, LOOK.z1, ROOF);
      for (const z of [LOOK.z0 + 0.7, LOOK.z1 - 0.7]) { const strut = new THREE.Mesh(new THREE.BoxGeometry(0.24, 8.1, 0.24), M.steel); strut.position.set(-17.45, 1.65, z); strut.rotation.z = 0.855; strut.castShadow = true; R.add(strut); }
      outBench(-19.6, -18.9, ROOF, LOOK.z0 + 1.2, LOOK.z1 - 1.2);
      SURF.push((x, z) => (x > LOOK.x0 && x < LOOK.x1 + 0.1 && z > LOOK.z0 && z < LOOK.z1 ? ROOF : null));
    }
    // Walking boundary: rim safety boundary on the floating island, or 130 m ground ring
    if (ISLAND) {
      const N = 64, cx = GALLERY_ISLAND.cx, cz = GALLERY_ISLAND.cz;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
        const r0 = TER.islandRim(a0) - 8, r1 = TER.islandRim(a1) - 8;
        walls.push([cx + Math.cos(a0) * r0, cz + Math.sin(a0) * r0, cx + Math.cos(a1) * r1, cz + Math.sin(a1) * r1, -60, 80]);
      }
    } else {
      const N = 40, cx = 6, cz = 24, rr = 130;
      for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2; walls.push([cx + Math.cos(a0) * rr, cz + Math.sin(a0) * rr, cx + Math.cos(a1) * rr, cz + Math.sin(a1) * rr]); }
    }

    SITE.attach(R, Z0);
    DASH.attach(R, Z0);

    // ---------- Doors, Main Doors, Photos, Lower Cliff Gallery, Night Lights, Rill & Beams ----------
    const leaks = [], lobbyTone = new THREE.Color(0xd9d4cb);
    for (const slot of SLOTS) {
      const def = ROOMS[slot.room]; if (!def) continue;
      const d = slot.dir, t = new THREE.Vector3(d.z, 0, -d.x), turn = Math.atan2(d.x, d.z);
      const frame = doorFrame(0xa9825a, DOOR_HALF, DOOR_H, 0.34, 0.09); frame.position.copy(slot.base); frame.rotation.y = turn + Math.PI; R.add(frame);
      const plate = labelMesh([def.name], "ink", 1.5); plate.position.copy(slot.base).addScaledVector(d, -0.02).setY(DOOR_H + 0.55); plate.rotation.y = turn + Math.PI; R.add(plate);
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.05), new THREE.MeshBasicMaterial({ color: def.color }));
      stripe.scale.set(0.25, 0.6, 1); stripe.position.copy(slot.base).addScaledVector(d, -0.021).setY(DOOR_H + 0.2); stripe.rotation.y = turn + Math.PI; R.add(stripe);
      const L = LOBBY.corridor, CH = LOBBY.corridorH, CW = LOBBY.corridorHalf, room = new THREE.Color(def.leak ?? def.color);
      const shadeWall = (geo, sign) => {
        const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
        for (let i = 0; i < pos.count; i++) { const k = THREE.MathUtils.inverseLerp(-L / 2, L / 2, sign * pos.getX(i)); c.copy(lobbyTone).lerp(room.clone().multiplyScalar(0.45), smooth(k, 0.1, 1) * 0.85); cols.set([c.r, c.g, c.b], i * 3); }
        geo.setAttribute("color", new THREE.BufferAttribute(cols, 3)); return geo;
      };
      const vestibule = new THREE.Group(), vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
      for (const s of [-1, 1]) { const m = new THREE.Mesh(shadeWall(new THREE.PlaneGeometry(L, CH, 10, 1), s), vmat); m.position.set(s * CW, CH / 2, L / 2); m.rotation.y = -s * Math.PI / 2; vestibule.add(m); }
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
      doorLight.position.copy(slot.base).addScaledVector(d, 0.15).setY(DOOR_H / 2); doorLight.lookAt(slot.base.clone().addScaledVector(d, -1).setY(DOOR_H / 2)); R.add(doorLight);
      leaks.push({ slot, spill, card, base: spill.material.color.clone(), style: def.leakStyle, light: doorLight, power: doorLight.intensity });
      const atp = (along, across) => slot.base.clone().addScaledVector(d, along).addScaledVector(t, across);
      for (const s of [-1, 1]) { const p0 = atp(0, s * CW), p1 = atp(L, s * CW), q = atp(L, s * DOOR_HALF), r2 = atp(0, s * DOOR_HALF); walls.push([p0.x, p0.z, p1.x, p1.z], [p1.x, p1.z, q.x, q.z], [r2.x, r2.z, p0.x, p0.z]); }
    }
    {
      const DW = MAIN_DOOR.half * 2, DH = MAIN_DOOR.h, zf = LEN - 0.02, day = 0xdfe9f2;
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(DW + 0.1, DH + 0.05), new THREE.MeshBasicMaterial({ color: day, toneMapped: false, fog: false }));
      glow.position.set(0, DH / 2, LEN + WT + 0.05); glow.rotation.y = Math.PI; R.add(glow);
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b1814, roughness: 0.75, metalness: 0.15 }), barMat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.35, metalness: 0.8 }), lw = DW / 2 - 0.012;
      MAIN_DOOR.leaves = [-1, 1].map((s) => {
        const hinge = new THREE.Group(); hinge.userData.keep = true; hinge.position.set(s * DW / 2, 0, zf - 0.04);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(lw, DH - 0.06, 0.06), leafMat); leaf.position.set(-s * lw / 2, (DH - 0.06) / 2 + 0.035, 0); leaf.castShadow = true; hinge.add(leaf);
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 10), barMat); bar.position.set(-s * (lw - 0.16), 1.15, -0.07); hinge.add(bar); R.add(hinge);
        return { hinge, s };
      });
      const T = 0.22, D2 = 0.18, sur = (w, h, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, D2), M.steel); b.position.set(x, y, LEN - D2 / 2); R.add(b); };
      sur(DW + 2 * T, T, 0, DH + T / 2); sur(T, DH, -DW / 2 - T / 2, DH / 2); sur(T, DH, DW / 2 + T / 2, DH / 2);
      slab(-DW / 2 - 0.01, DW / 2 + 0.01, DH, DH + 0.01, LEN, LEN + WT, M.concrete);
      for (const s of [-1, 1]) slab(s * DW / 2 - 0.01, s * DW / 2 + 0.01, 0, DH, LEN, LEN + WT, M.concrete);
      const spill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, color: day, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
      spill.userData.keep = true; spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.012, LEN - 1.2); spill.scale.set(DW * 1.6, 3.2, 1); R.add(spill);
      MAIN_DOOR.spill = spill; MAIN_DOOR.spillZ = LEN;
      const plate = labelMesh(["Outside"], "ink", 1.5); plate.position.set(0, DH + T + 0.36, LEN - 0.03); plate.rotation.y = Math.PI; R.add(plate);
    }
    const emptyTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#e9e5dc"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,55,48,0.35)"; g.lineWidth = 2; g.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8); }, { repeat: false });
    const emptyMat = new THREE.MeshStandardMaterial({ map: emptyTex, roughness: 0.95 });
    const emptyFrame = (w, h) => { const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.045), mat(0x141414)); f.castShadow = true; g.add(f); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), emptyMat); m.position.z = 0.0235; g.add(m); return g; };
    const pools = [], poolMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffd9a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.9 });
    function hangGroup(items, at, ry, room) {
      const n = items.length, long = n === 1 ? 2.3 : n === 2 ? 1.55 : 1.15;
      const sizes = items.map((it) => { if (it.startsWith("?")) return it === "?tall" ? [long * 0.67, long] : [long, long * 0.67]; const P2 = PHOTO[it]; return !P2 ? [long, long * 0.67] : P2.w >= P2.h ? [long, (long * P2.h) / P2.w] : [(long * P2.w) / P2.h, long]; });
      const gap = n === 1 ? 0 : 0.55; let total = sizes.reduce((s, [w]) => s + w, 0) + gap * (n - 1); const k = Math.min(1, (room - 1.4) / total); total *= k;
      const grp = new THREE.Group(); let x = -total / 2;
      items.forEach((it, i) => {
        const [w, h] = sizes[i].map((v) => v * k), cx = x + w / 2; x += w + gap * k;
        const piece = it.startsWith("?") || !PHOTO[it] ? emptyFrame(w, h) : photoPiece(R, it, { long: Math.max(w, h), frame: 0x141414, border: 0.03, label: "card", labelSide: n === 1 ? 1 : 0, labelWidth: 0.3, matte: { size: 0.09 * Math.max(w, h), color: 0xf3f1eb } });
        piece.position.set(cx, 1.62, 0.03); grp.add(piece);
        const lampY = 1.62 + h / 2 + (it.startsWith("?") ? 0.1 : 0.09 * Math.max(w, h) + 0.1) + 0.12;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.min(0.9, w * 0.6), 8), brass); bar.rotation.z = Math.PI / 2; bar.position.set(cx, lampY, 0.2);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.2), brass); arm.position.set(cx, lampY, 0.1);
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.4, h + 1.8), poolMat); pool.position.set(cx, 1.62 + 0.15, 0.012);
        grp.add(bar, arm, pool); pools.push(pool);
      });
      grp.position.copy(at); grp.rotation.y = ry; R.add(grp);
    }
    for (const side of [-1, 1]) {
      const list = HANG[side < 0 ? "west" : "east"].slice(), doorsHere = SLOTS.filter((sl) => sl.dir.x === side && ROOMS[sl.room]).map((sl) => sl.base.z).sort((p, q) => p - q), bays = [];
      let z = doorsHere[0] + DOOR_HALF; for (const dz of doorsHere.slice(1)) { bays.push([z, dz - DOOR_HALF]); z = dz + DOOR_HALF; } bays.push([z, LEN]);
      for (const [b0, b1] of bays) { const len = b1 - b0, groups = len > 9 ? 2 : 1; for (let gi = 0; gi < groups; gi++) hangGroup(list.shift() ?? ["?"], new THREE.Vector3(side * (W - 0.005), 0, b0 + (len * (gi + 0.5)) / groups), -side * Math.PI / 2, len / groups); }
    }
    if (MAIN) { const room = W - MAIN_DOOR.half - 0.4; HANG.far.forEach((items, i) => hangGroup(items, new THREE.Vector3((i ? 1 : -1) * (MAIN_DOOR.half + 0.4 + room / 2), 0, LEN - 0.005), Math.PI, room)); }
    {
      const L = LOWER, Y = L.y, CEIL = Y + 3.6;
      const rampRail = (xa, za, xb, zb, ya, yb, n, block = 2.2) => {
        for (let i = 0; i < n; i++) {
          const k0 = i / n, k1 = (i + 1) / n, pa = [lerp(xa, xb, k0), lerp(za, zb, k0), lerp(ya, yb, k0)], pb = [lerp(xa, xb, k1), lerp(za, zb, k1), lerp(ya, yb, k1)];
          const run = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), len = Math.hypot(run, pb[2] - pa[2]), ym = (pa[2] + pb[2]) / 2, ry = -Math.atan2(pb[1] - pa[1], pb[0] - pa[0]), tilt = Math.atan2(pb[2] - pa[2], run);
          slab(pa[0] - 0.03, pa[0] + 0.03, pa[2], pa[2] + 1.08, pa[1] - 0.03, pa[1] + 0.03, M.steel);
          for (const [m, hh, dd, yy] of [[M.steel, 0.05, 0.07, 1.08], [stripMat, 0.015, 0.03, 1.05], [M.glass, 0.95, 0.02, 0.55]]) { const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, hh, dd), m); mesh.position.set((pa[0] + pb[0]) / 2, ym + yy, (pa[1] + pb[1]) / 2); mesh.rotation.set(0, ry, tilt, "YXZ"); R.add(mesh); }
          walls.push([pa[0], pa[1], pb[0], pb[1], ym - block, ym + 3]);
        }
      };
      const S = L.stair; steps(S.x0, S.x1, S.z0, S.z1, 0, Y);
      const sRun = Math.hypot(S.z1 - S.z0, Y);
      for (const sx of [S.x0 + 0.12, S.x1 - 0.12]) { const str = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, sRun), M.steel); str.position.set(sx, Y / 2 - 0.25, (S.z0 + S.z1) / 2); str.rotation.x = Math.atan2(-Y, S.z1 - S.z0); str.castShadow = true; R.add(str); }
      rampRail(S.x0, S.z0, S.x0, S.z1, 0, Y, 7); rampRail(S.x1, S.z0, S.x1, S.z1, 0, Y, 7);
      walls.push([S.x0, S.z0 + (S.z1 - S.z0) * (3.8 / -Y), S.x1, S.z0 + (S.z1 - S.z0) * (3.8 / -Y), Y - 0.5, Y + 1]);
      SURF.push((x, z) => (x > S.x0 - 0.05 && x < S.x1 + 0.05 && z > S.z0 && z < S.z1 ? (Y * (z - S.z0)) / (S.z1 - S.z0) : null));
      const T = L.terrace; slab(T.x0, T.x1, Y - 0.5, Y - 0.02, T.z0, T.z1, M.concrete);
      { const g = new THREE.PlaneGeometry(T.x1 - T.x0, T.z1 - T.z0); g.rotateX(-Math.PI / 2); scaleUV(g, (T.x1 - T.x0) / 2, (T.z1 - T.z0) / 2); const top = new THREE.Mesh(g, M.deck); top.position.set((T.x0 + T.x1) / 2, Y + 0.005, (T.z0 + T.z1) / 2); top.receiveShadow = true; R.add(top); }
      balu(T.x0, T.z0, T.x0, T.z1, Y); balu(T.x0, T.z0, S.x0, T.z0, Y); balu(S.x1, T.z0, T.x1, T.z0, Y); walls.push([S.x0, T.z0, S.x1, T.z0, Y - 0.5, Y + 2]); balu(T.x0, T.z1, T.x1, T.z1, Y);
      for (let z = T.z0 + 1.5; z < T.z1; z += 6.5) { const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9.8, 0.22), M.steel); strut.position.set(-19.15, Y - 5, z); strut.rotation.z = 0.39; strut.castShadow = true; R.add(strut); }
      outBench(-20.6, -19.9, Y, 26, 33); SURF.push((x, z) => (x > T.x0 && x < T.x1 + 0.05 && z > T.z0 && z < T.z1 ? Y : null));
      const G = L.gallery;
      slab(G.x0 - 0.15, G.x0 + 0.15, Y, 0.02, T.z0, G.z0, M.concrete); slab(G.x0 - 0.15, G.x0 + 0.15, Y, 0.02, G.z1, T.z1, M.concrete);
      walls.push([G.x0 - 0.15, T.z0, G.x0 - 0.15, G.z0, Y - 0.5, Y + 3], [G.x0 - 0.15, G.z1, G.x0 - 0.15, T.z1, Y - 0.5, Y + 3]);
      for (const zz of [T.z0, T.z1]) slab(L.notchX - 0.1, G.x0, Y, 0.02, zz - 0.15, zz + 0.15, M.concrete);
      { const g = new THREE.PlaneGeometry(G.x1 - G.x0, G.z1 - G.z0); g.rotateX(-Math.PI / 2); scaleUV(g, (G.x1 - G.x0) / 3.2, (G.z1 - G.z0) / 3.2); const f = new THREE.Mesh(g, floorMat); f.position.set((G.x0 + G.x1) / 2, Y + 0.003, (G.z0 + G.z1) / 2); f.receiveShadow = true; R.add(f); }
      slab(G.x0 - 0.15, G.x1 + 0.3, CEIL, -0.33, G.z0 - 0.3, G.z1 + 0.3, M.concrete);
      const ceilLow = M.ceiling.clone(); ceilLow.emissive = new THREE.Color(0x4a4238);
      panel(G.x1 - G.x0, G.z1 - G.z0, ceilLow, (G.x0 + G.x1) / 2, CEIL - 0.005, (G.z0 + G.z1) / 2, 0, Math.PI / 2);
      panel(G.z1 - G.z0, CEIL - Y, M.plaster, G.x1, (Y + CEIL) / 2, (G.z0 + G.z1) / 2, -Math.PI / 2, 0, 3);
      panel(G.x1 - G.x0, CEIL - Y, M.plaster, (G.x0 + G.x1) / 2, (Y + CEIL) / 2, G.z0, 0, 0, 3);
      {
        const wx = G.x1 - G.x0, wy = CEIL - Y, g = new THREE.PlaneGeometry(wx, wy, 14, 6), pos = g.attributes.position, col = new Float32Array(pos.count * 3), rr = rng(733);
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), taper = clamp(Math.min(wx / 2 - Math.abs(x), wy / 2 - Math.abs(y)) / 0.9, 0, 1), depth = (0.1 + TER.fbm(x * 0.45 + 3, y * 0.6 + 11, 3) * 0.8 + rr() * 0.2) * taper, v = 0.14 + depth * 0.26 + rr() * 0.06; pos.setXYZ(i, x + (rr() - 0.5) * 0.18 * taper, y + (rr() - 0.5) * 0.18 * taper, depth); col.set([v * 1.12, v * 0.92, v * 0.74], i * 3); }
        g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        const rock = new THREE.Mesh(g.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true })); rock.geometry.computeVertexNormals(); rock.position.set((G.x0 + G.x1) / 2, (Y + CEIL) / 2, G.z1); rock.rotation.y = Math.PI; rock.castShadow = rock.receiveShadow = true; R.add(rock);
        walls.push([G.x0, G.z1 - 0.75, G.x1, G.z1 - 0.75, Y - 0.5, Y + 3]);
      }
      for (let z = G.z0 + 0.2; z < G.z1 - 0.1; z += 0.26) slab(G.x0 + 0.05, G.x1 - 0.05, CEIL - 0.13, CEIL - 0.01, z - 0.03, z + 0.03, M.glulam);
      slab(G.x1, G.x1 + 0.3, Y, CEIL, G.z0 - 0.3, G.z1 + 0.3, M.concrete); slab(G.x0, G.x1, Y, CEIL, G.z0 - 0.3, G.z0, M.concrete); slab(G.x0, G.x1, Y, CEIL, G.z1, G.z1 + 0.3, M.concrete);
      walls.push([G.x1, G.z0, G.x1, G.z1, Y - 0.5, Y + 3], [G.x0, G.z0, G.x1, G.z0, Y - 0.5, Y + 3], [G.x0, G.z1, G.x1, G.z1, Y - 0.5, Y + 3]);
      const D0 = (G.z0 + G.z1) / 2 - 1.6, D1 = (G.z0 + G.z1) / 2 + 1.6;
      slab(G.x0 - 0.01, G.x0 + 0.01, Y, CEIL, G.z0, D0, M.glass); slab(G.x0 - 0.01, G.x0 + 0.01, Y, CEIL, D1, G.z1, M.glass); slab(G.x0 - 0.01, G.x0 + 0.01, Y + 2.7, CEIL, D0, D1, M.glass);
      for (let k = 0; k <= 8; k++) { const mz = G.z0 + ((G.z1 - G.z0) * k) / 8; if (mz > D0 + 0.1 && mz < D1 - 0.1) continue; slab(G.x0 - 0.06, G.x0 + 0.06, Y, CEIL, mz - 0.05, mz + 0.05, M.steel); }
      for (const dz of [D0, D1]) slab(G.x0 - 0.06, G.x0 + 0.06, Y, CEIL, dz - 0.05, dz + 0.05, M.steel);
      slab(G.x0 - 0.06, G.x0 + 0.06, Y + 2.65, Y + 2.75, D0, D1, M.steel); slab(G.x0 - 0.3, G.x0 + 0.05, CEIL, 0.02, G.z0 - 0.3, G.z1 + 0.3, M.concrete);
      walls.push([G.x0, G.z0, G.x0, D0, Y - 0.5, Y + 3], [G.x0, D1, G.x0, G.z1, Y - 0.5, Y + 3]);
      SURF.push((x, z) => (x >= G.x0 - 0.05 && x < G.x1 && z > G.z0 && z < G.z1 ? Y : null));
      SURF.push((x, z) => (x > G.x0 - 0.3 && x < G.x1 + 0.5 && z > T.z0 - 0.5 && z < T.z1 + 0.5 && !inBuilding(x, z) ? 0 : null));
      const washL = new THREE.RectAreaLight(0xffe2bf, 5, 1.2, G.z1 - G.z0 - 2); washL.position.set(G.x1 - 2.2, CEIL - 0.17, (G.z0 + G.z1) / 2); washL.rotation.x = -Math.PI / 2; R.add(washL);
      slab(G.x1 - 2.3, G.x1 - 2.1, CEIL - 0.16, CEIL - 0.13, G.z0 + 1, G.z1 - 1, new THREE.MeshBasicMaterial({ color: 0xfff1de }));
      const used = new Set([...HANG.west, ...HANG.east, ...HANG.far].flat()), spare = PHOTOS.map((p) => p.stem).filter((s) => !used.has(s)), lower = [[spare[0] ?? "?"], ["?", spare[1] ?? "?"], ["?tall"]], bay = (G.z1 - G.z0) / lower.length;
      lower.forEach((items, i) => hangGroup(items, new THREE.Vector3(G.x1 - 0.005, Y, G.z0 + bay * (i + 0.5)), -Math.PI / 2, bay));
      hangGroup(["?"], new THREE.Vector3((G.x0 + G.x1) / 2 + 1.5, Y, G.z0 + 0.005), 0, 5); hangGroup(["?tall"], new THREE.Vector3((G.x0 + G.x1) / 2 + 1.5, Y, G.z1 - 0.005), Math.PI, 5);
    }
    const scallopTex = canvasTex(128, 128, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const up = 1 - y / (h - 1), across = Math.exp(-((((x + 0.5) / w - 0.5) / 0.24) ** 2)), v = Math.pow(up, 1.8) * across * 0.9 + Math.pow(up, 9) * 0.25, i = (y * w + x) * 4;
        img.data[i] = 255; img.data[i + 1] = 196; img.data[i + 2] = 140; img.data[i + 3] = Math.round(Math.min(1, v) * 255);
      }
      g.putImageData(img, 0, 0);
    });
    const washMat = new THREE.MeshBasicMaterial({ map: scallopTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc98f, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const glowBits = [];
    const wash = (len, hgt, bay, x, y, z, ry) => { const g = new THREE.PlaneGeometry(len, hgt); scaleUV(g, len / bay, 1); const m = new THREE.Mesh(g, washMat); m.position.set(x, y + hgt / 2, z); m.rotation.y = ry; R.add(m); glowBits.push(m); };
    for (const side of [-1, 1]) {
      const nb = Math.floor((WZ1 - 0.5 - WZ0 - 1.2) / 1.75);
      wash(nb * 1.75, WH - 0.1, 1.75, side * (WING + WT + 0.25), 0.02, WZ0 + 1.2 + (nb * 1.75) / 2, side * Math.PI / 2);
      wash(WZ1 - FOYER, CL0 - WH - 0.35, 2.6, side * (W + WT + 0.02), WH + 0.33, (FOYER + WZ1) / 2, side * Math.PI / 2);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(LEN - FOYER, CL1 - CL0), lanternMat); pane.position.set(side * (W + WT + 0.03), (CL0 + CL1) / 2, (FOYER + LEN) / 2); pane.rotation.y = side * Math.PI / 2; R.add(pane); glowBits.push(pane);
    }
    wash(W * 2 + WT * 2, RH - 0.5, 2.4, 0, 0.02, Z0 - WT - 0.03, Math.PI); wash(W * 2 + WT * 2, RH - 0.5, 2.4, 0, 0.02, LEN + WT + 0.03, 0);
    wash(LOWER.gallery.z1 - LOWER.gallery.z0, 2.4, 2.5, LOWER.gallery.x0 - 0.33, LOWER.y + 3.6, (LOWER.gallery.z0 + LOWER.gallery.z1) / 2, -Math.PI / 2);

    const blockers = [], benchSteel = mat(0x1a1a1a);
    const RILL = { half: 0.42, curb: 0.11, top: 0.16, water: 0.115, z0: 13, z1: LEN - 4.5, gap: 2.4 };
    const rillNormal = canvasTex(128, 256, (g, w, h) => {
      const hgt = new Float32Array(w * h), r = rng(77), waves = Array.from({ length: 9 }, () => [1 + Math.floor(r() * 3), 1 + Math.floor(r() * 6), r() * 6.28, 0.3 + r()]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (const [a, b, ph, amp] of waves) v += Math.sin((x / w) * a * 6.2832 + (y / h) * b * 6.2832 + ph) * amp; hgt[y * w + x] = v; }
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const atP = (xx, yy) => hgt[((yy + h) % h) * w + ((xx + w) % w)], nx = (atP(x - 1, y) - atP(x + 1, y)) * 2.2, ny = (atP(x, y - 1) - atP(x, y + 1)) * 2.2, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4; img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0);
    }, { srgb: false });
    const rillGlow = canvasTex(64, 256, (g, w, h) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, w, h); const r = rng(78);
      for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, rad = 4 + r() * 16; for (const oy of [-h, 0, h]) { const grad = g.createRadialGradient(x, y + oy, 0, x, y + oy, rad); grad.addColorStop(0, `rgba(255,255,255,${0.35 + r() * 0.5})`); grad.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grad; g.fillRect(x - rad, y + oy - rad, rad * 2, rad * 2); } }
    });
    const rillMat = new THREE.MeshStandardMaterial({ color: 0x08151a, roughness: 0.03, metalness: 0.15, envMapIntensity: 1.6, normalMap: rillNormal, normalScale: new THREE.Vector2(0.045, 0.045), emissive: 0x2bd9ff, emissiveMap: rillGlow, emissiveIntensity: 0 });
    const rillStone = new THREE.MeshStandardMaterial({ color: 0x2b2d2f, roughness: 0.55 }), rillLine = new THREE.MeshBasicMaterial({ color: 0xffc58a, toneMapped: false });
    {
      const n = Math.max(1, Math.round((RILL.z1 - RILL.z0 + RILL.gap) / 12)), len = (RILL.z1 - RILL.z0 - RILL.gap * (n - 1)) / n, o = RILL.half + RILL.curb;
      for (let i = 0; i < n; i++) {
        const a = RILL.z0 + i * (len + RILL.gap), b = a + len;
        slab(-o, -RILL.half, 0, RILL.top, a, b, rillStone); slab(RILL.half, o, 0, RILL.top, a, b, rillStone); slab(-RILL.half, RILL.half, 0, RILL.top, a, a + RILL.curb, rillStone); slab(-RILL.half, RILL.half, 0, RILL.top, b - RILL.curb, b, rillStone);
        const wgeo = new THREE.PlaneGeometry(RILL.half * 2, len - RILL.curb * 2); wgeo.rotateX(-Math.PI / 2);
        const rw = new THREE.Mesh(wgeo, rillMat); rw.position.set(0, RILL.water, (a + b) / 2); rw.receiveShadow = true; rw.userData.keep = true; R.add(rw);
        for (const sx of [-1, 1]) { const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, len - RILL.curb * 2 - 0.1), rillLine); line.position.set(sx * (RILL.half - 0.012), RILL.top - 0.03, (a + b) / 2); line.userData.keep = true; R.add(line); glowBits.push(line); }
        walls.push([-o, a, o, a, -0.5, 2], [-o, b, o, b, -0.5, 2], [-o, a, -o, b, -0.5, 2], [o, a, o, b, -0.5, 2]);
        for (const sx of [-1, 1]) {
          const bz = a + len * (sx < 0 ? 0.32 : 0.68), bench = new THREE.Group(), top = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 2.0), M.glulam);
          top.position.y = 0.45; top.castShadow = top.receiveShadow = true; bench.add(top);
          for (const dz of [-0.85, 0.85]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.05), benchSteel); leg.position.set(0, 0.21, dz); leg.castShadow = true; bench.add(leg); }
          const bx = sx * 1.75; bench.position.set(bx, 0, bz); R.add(bench);
          walls.push([bx - 0.3, bz - 1, bx - 0.3, bz + 1, -0.5, 2], [bx + 0.3, bz - 1, bx + 0.3, bz + 1, -0.5, 2], [bx - 0.3, bz - 1, bx + 0.3, bz - 1, -0.5, 2], [bx - 0.3, bz + 1, bx + 0.3, bz + 1, -0.5, 2]);
        }
      }
      rillNormal.repeat.set(0.5, (len - RILL.curb * 2) / (RILL.half * 2 * 6)); rillGlow.repeat.copy(rillNormal.repeat);
    }
    {
      const zf = Z0 - WT, fx0 = -W - WT + 0.15, fx1 = W + WT - 0.15;
      for (let x = fx0; x <= fx1 + 0.001; x += 0.32) { if (Math.abs(x) < 0.85) continue; slab(x - 0.04, x + 0.04, 0.25, RH - 0.25, zf - 0.22, zf, M.timber); }
      slab(-0.68, -0.6, 1.12, RH - 1.12, zf - 0.24, zf, M.steel); slab(0.6, 0.68, 1.12, RH - 1.12, zf - 0.24, zf, M.steel);
      slab(-0.68, 0.68, 1.12, 1.2, zf - 0.24, zf, M.steel); slab(-0.68, 0.68, RH - 1.2, RH - 1.12, zf - 0.24, zf, M.steel);
      walls.push([-W - WT, zf - 0.24, W + WT, zf - 0.24, -99, 8.3]);
      for (const [px, pz, s] of [[-7, -9.5, 0.85], [1.5, -11.2, 0.75], [10, -8.5, 0.9]]) {
        slab(px - 1, px + 1, 0, 0.55, pz - 1, pz + 1, M.concrete);
        const tree = new THREE.Mesh(broadGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
        tree.scale.setScalar(s); tree.position.set(px, 0.5, pz); tree.rotation.y = px * 1.7; tree.castShadow = true; R.add(tree); blockers.push({ x: px, z: pz, r: 1.25 });
      }
      outBench(-4.6, -4.1, 0, -10.6, -8);
    }
    for (const [px, pz] of [[-4.3, 8.4], [4.3, 8.4]]) {
      slab(px - 0.8, px + 0.8, 0, 0.6, pz - 0.8, pz + 0.8, M.concrete);
      const tree = new THREE.Mesh(broadGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
      tree.scale.setScalar(0.62); tree.position.set(px, 0.55, pz); tree.rotation.y = px; tree.castShadow = true; R.add(tree); blockers.push({ x: px, z: pz, r: 1.05 });
    }
    const shaftU = { uL: { value: new THREE.Vector3(0, 1, 0) }, uC: { value: new THREE.Color(0) }, uM: { value: 1 }, uTime: WX.U.time };
    const SHAFT_DEFS = `#define HH ${H.toFixed(2)}\n#define HW ${W.toFixed(2)}\n#define HZ0 ${Z0.toFixed(2)}\n#define HZ1 ${LEN.toFixed(2)}\n#define SX ${SKY_X.toFixed(2)}\n#define SZ0 ${SKY_Z0.toFixed(2)}\n#define SZ1 ${SKY_Z1.toFixed(2)}\n#define CL0 ${CL0.toFixed(2)}\n#define CL1 ${CL1.toFixed(2)}\n#define FOY ${FOYER.toFixed(2)}\nuniform vec3 uL; uniform vec3 uC; uniform float uTime;
      float shaftAt(vec3 p) {
        float cl = 0.0;
        if (abs(uL.x) > 0.05) { vec3 c = p + uL * ((sign(uL.x) * HW - p.x) / uL.x); cl = step(CL0, c.y) * step(c.y, CL1) * step(FOY, c.z) * step(c.z, HZ1) * smoothstep(0.06, 0.14, abs(mod(c.z - SZ0 + 1.75, 3.5) - 1.75)); }
        if (p.y > HH - 0.7) return cl;
        vec3 q = p + uL * ((HH - p.y) / uL.y);
        float lit = step(abs(q.x), SX) * step(SZ0, q.z) * step(q.z, SZ1);
        for (int k = 0; k < 2; k++) { float zb = p.z + uL.z * ((HH - 0.7 + float(k) * 0.7 - p.y) / uL.y); lit *= smoothstep(0.1, 0.2, abs(mod(zb - SZ0 + 1.75, 3.5) - 1.75)); }
        return max(lit, cl);
      }
      float dHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float dNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dHash(i), dHash(i + vec3(1, 0, 0)), f.x), mix(dHash(i + vec3(0, 1, 0)), dHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dHash(i + vec3(0, 0, 1)), dHash(i + vec3(1, 0, 1)), f.x), mix(dHash(i + vec3(0, 1, 1)), dHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
    const shaftMat = new THREE.ShaderMaterial({
      uniforms: shaftU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vW;\n${SHAFT_DEFS}\n#define STEPS ${Q.ultra ? 22 : Q.density < 0.6 ? 10 : 16}\nvoid main() { vec3 ro = cameraPosition, rd = normalize(vW - ro); float tFar = distance(vW, ro); vec3 inv = 1.0 / rd; vec3 tmin = min((vec3(-HW, 0.0, HZ0) - ro) * inv, (vec3(HW, HH, HZ1) - ro) * inv); float tNear = max(0.0, max(tmin.x, max(tmin.y, tmin.z))), dt = max(0.0, tFar - tNear) / float(STEPS); vec2 fc = mod(floor(gl_FragCoord.xy), 4.0); float jit = (mod(fc.x * 2.0 + fc.y * 3.0, 4.0) * 4.0 + mod(fc.x + fc.y * 2.0, 4.0)) / 16.0; float acc = 0.0; for (int i = 0; i < STEPS; i++) { vec3 p = ro + rd * (tNear + (float(i) + jit) * dt); float lit = shaftAt(p); if (lit > 0.0) acc += lit * (0.55 + 0.9 * dNoise(p * 0.7 + vec3(0.0, uTime * 0.05, uTime * 0.08))) * dt; } gl_FragColor = vec4(uC * acc * (0.55 + 0.9 * pow(max(0.0, dot(rd, uL)), 4.0)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment> }`,
    });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(W * 2 - 0.02, H - 0.02, LEN - Z0 - 0.02), shaftMat); shaft.position.set(0, H / 2, (Z0 + LEN) / 2); shaft.renderOrder = 8; shaft.frustumCulled = false; shaft.userData.keep = true; R.add(shaft);
    const MOTES = Math.round(2600 * Math.max(0.4, Q.density)), moteGeo = new THREE.BufferGeometry();
    { const r = rng(91), pos = new Float32Array(MOTES * 3); for (let i = 0; i < MOTES; i++) pos.set([(r() * 2 - 1) * (W - 0.2), 0.2 + r() * (H - 1), Z0 + 0.3 + r() * (LEN - Z0 - 0.6)], i * 3); moteGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); }
    const moteMat = new THREE.ShaderMaterial({
      uniforms: shaftU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${SHAFT_DEFS}\nvarying float vA; void main() { vec3 p = position; float s = dHash(p); p += vec3(sin(uTime * 0.13 + s * 40.0), 0.0, cos(uTime * 0.11 + s * 31.0)) * 0.35; p.y = mod(p.y - uTime * (0.01 + s * 0.02), HH - 2.0) + 0.2; p.z = HZ0 + 0.3 + mod(p.z + uTime * 0.03 - HZ0 - 0.3, HZ1 - HZ0 - 0.6); vA = shaftAt(p) * (0.4 + 0.6 * sin(uTime * (1.0 + s * 2.0) + s * 60.0) * 0.5 + 0.3); vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = vA > 0.0 ? clamp(26.0 / -mv.z, 1.0, 4.0) : 0.0; }`,
      fragmentShader: `uniform vec3 uC; uniform float uM; varying float vA; void main() { gl_FragColor = vec4(uC * 7.0 * uM * smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vA, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    });
    const motes = new THREE.Points(moteGeo, moteMat); motes.frustumCulled = false; motes.renderOrder = 8; motes.userData.keep = true; R.add(motes);

    {
      const TILE = new Map([[M.concrete, 3], [M.plaster, 3], [M.timber, 2.5], [M.paving, 2.4], [M.deck, 2], [floorMat, 3.2], [M.greenRoof, 5]]);
      const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), seen = new Set();
      R.root.updateMatrixWorld(true);
      R.root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
        const s = TILE.get(o.material); if (!s || !o.geometry.attributes.uv || !o.geometry.attributes.normal) return;
        if (seen.has(o.geometry)) o.geometry = o.geometry.clone(); seen.add(o.geometry);
        const P2 = o.geometry.attributes.position, N2 = o.geometry.attributes.normal, UV = o.geometry.attributes.uv; nm.getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < P2.count; i++) {
          p.fromBufferAttribute(P2, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(N2, i).applyMatrix3(nm);
          const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
          let u, v; if (ay >= ax && ay >= az) { u = p.x; v = n.y > 0 ? -p.z : p.z; } else if (ax >= az) { u = n.x > 0 ? -p.z : p.z; v = p.y; } else { u = n.z > 0 ? p.x : -p.x; v = p.y; }
          UV.setXY(i, u / s, v / s);
        }
        UV.needsUpdate = true;
      });
    }
    mergeStatic(R.root);

    // ---------- Weather & Ground World Wildlife ----------
    const ROOFS = `
      if (p.x > -7.4 && p.x < 7.4 && p.z > -2.6 && p.z < 55.4 && p.y < 9.7) return true;
      if (abs(p.x) < 13.1 && p.z > 8.9 && p.z < 51.1 && p.y < 4.95) return true;
      if (p.x > -14.3 && p.x < -4.9 && p.z > 13.9 && p.z < 34.1 && p.y < -2.3) return true;`;
    const roofed = (x, y, z) => (x > -7.4 && x < 7.4 && z > -2.6 && z < 55.4 && y < 9.7) || (Math.abs(x) < 13.1 && z > 8.9 && z < 51.1 && y < 4.95) || (x > -14.3 && x < -4.9 && z > 13.9 && z < 34.1 && y < -2.3);
    const rain = WX.makeRain({ count: Math.round(36000 * Math.max(0.4, Q.density)), roofs: ROOFS }); scene.add(rain.mesh);
    const debris = WX.makeDebris({ count: Q.ultra ? 1100 : 700, roofs: ROOFS }); scene.add(debris.mesh);
    const mist = WX.makeMist({ center: new THREE.Vector2(-560, 60), radius: 950, heights: [6, 12, 18, 24].map((d) => TER.LAKE + d) });
    groundWorld.add(mist.group); refl.keep.add(mist.group);
    const birds = WX.makeBirds({ center: new THREE.Vector3(-140, -8, 30) }); groundWorld.add(birds.mesh);
    const flutter = (() => {
      const r = rng(58), homes = [];
      for (let i = 0; i < 4000 && homes.length < 220 * 3; i++) {
        const x = -24 + r() * 70, z = -30 + r() * 105;
        if ((Math.abs(x) < 15 && z > -4 && z < 57) || (x > -22 && x < -4.5 && z > -1 && z < 39) || TER.padDist(x, z) < 2) continue;
        const h = TER.height(x, z); if (h < TER.LAKE + 3) continue;
        homes.push(x, h, z);
      }
      return WX.makeButterflies(new Float32Array(homes));
    })();
    groundWorld.add(flutter.mesh);
    const garden = NIGHT.build(ISLAND ? { ...R, add: (...o) => groundWorld.add(...o) } : R, { landMat, waterMat: M.water, roofs: ROOFS, avoid: (x, z) => (x > -19.5 && x < -5 && z > -0.8 && z < 10.8) || (x > -22 && x < -4.5 && z > 9.5 && z < 39) });
    const SPL = Q.ultra ? 520 : 320, splashGeo = new THREE.RingGeometry(0.78, 1, 16); splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({ color: 0x9aa6b2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); splashMat.userData.noClip = true;
    const splashes = new THREE.InstancedMesh(splashGeo, splashMat, SPL); splashes.setColorAt(0, new THREE.Color()); splashes.frustumCulled = false; scene.add(splashes);
    const spl = Array.from({ length: SPL }, () => ({ x: 0, y: -999, z: 0, age: Math.random(), life: 0.22 + Math.random() * 0.2 }));
    const sm4 = new THREE.Matrix4(), sq = new THREE.Quaternion(), sv = new THREE.Vector3(), ss = new THREE.Vector3();
    const lightning = WX.makeLightning(scene, (x, z) => TER.height(x, z) + GROUND_Y, () => camera.position, (dist, k) => regions.lobby.audio?.api?.thunder?.(dist, k));

    // ---------- Walkable surfaces, City Pad, Car & Ground Landing Pads ----------
    const inBuilding = (x, z) => x > -WING - WT && x < WING + WT && z > Z0 - WT && z < LEN + WT;
    const inHall = (x, z) => Math.abs(x) < W && z > Z0 && z < LEN;
    const onDeck = (x, z) => x > DECK.x0 - 0.3 && x < DECK.x1 && z > DECK.z0 - 0.3 && z < DECK.z1 + 0.3;
    const PAD = buildCityPadG({ R, SURF, skyCity, walls });
    // 2026-12-08 (Steven): no cars in this world (e-bikes and carts later). The city car + Rapier physics are
    // retired to gallery-3d/retired/34g-citycar-gemini.js; this stub keeps the lander/HUD code paths unchanged.
    const car = { st: { driving: false, near: false, view: 0 }, label: "", update() {}, board() {}, reset() {}, drive() { return false; }, view() { return null; } };

    // Ground-world landing pads (reachable by diving through the clouds in the lander!)
    const makeGroundPad = (px, py, pz, colHex, rad = 18) => {
      const pg = new THREE.Group(); pg.position.set(px, py, pz); pg.userData.keep = true;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad + 1.5, 1.2, 24).translate(0, -0.55, 0), new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.8 }));
      const ring = new THREE.Mesh(new THREE.RingGeometry(rad - 2.2, rad - 0.7, 32).rotateX(-Math.PI / 2).translate(0, 0.08, 0), new THREE.MeshBasicMaterial({ color: colHex, toneMapped: false }));
      pg.add(disc, ring); R.add(pg);
      SURF.push((x, z) => (Math.hypot(x - px, z - pz) < rad ? py + 0.05 : null));
    };
    const LAKE_SPOT = { x: -490, z: 50, y: TER.height(-490, 50) + GROUND_Y + 0.5 };
    const PEAK_SPOT = { x: dragon.peakA.x, z: dragon.peakA.z, y: dragon.peakA.y + GROUND_Y + 2 };
    const VALLEY_SPOT = { x: 6, z: -15, y: GROUND_Y + 0.1 };
    if (ISLAND) makeGroundPad(VALLEY_SPOT.x, VALLEY_SPOT.y, VALLEY_SPOT.z, 0x8affb8, 20);

    // ---------- Waypoints: HUD markers (M toggles, N cycles autopilot) + Tall Soft Light Beams ----------
    const WAYPOINTS = [
      { id: "gallery", name: ISLAND ? "Gallery Island" : "Gallery", x: 6, y: 0, z: -15, yaw: 0.35, color: "#ffd58a", hex: 0xffd58a, far: false },
      { id: "skycity", name: "Sky City · Gate Pad", x: PAD.x, y: PAD.y, z: PAD.z, yaw: null, color: "#8fe2ff", hex: 0x8fe2ff, ownBeam: true },
      ...(torus ? [{ id: "torus", name: "Stanford Torus · Meridian", x: torus.spawn.x, y: torus.spawn.y, z: torus.spawn.z, yaw: torus.spawn.yaw, color: "#ffd29e", hex: 0xffd29e, far: true }] : []),
      ...(ISLAND ? [{ id: "valley", name: "Valley Base", x: VALLEY_SPOT.x, y: VALLEY_SPOT.y, z: VALLEY_SPOT.z, yaw: 0.35, color: "#8affb8", hex: 0x8affb8, far: true }] : []),
    ];
    let wpIdx = 1; // default autopilot destination: Sky City · Gate Pad
    let wpOn = false; // points of interest off (Steven 12-07): no markers, no beams; M still shows markers

    // Soft tall light columns rising from each waypoint (visible day & night, fading up close!)
    const wpBeamTex = canvasTex(4, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.22)");
      gr.addColorStop(0.94, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, { repeat: false });
    const wpBeams = [];
    for (const wp of WAYPOINTS) {
      if (wp.ownBeam || true) continue; // POI beams off (Steven 12-07)
      const kU = { value: wp.far ? 16 : 1 };
      const bm = farLayer(new THREE.MeshBasicMaterial({ map: wpBeamTex, color: wp.hex, transparent: true, opacity: 0.16, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }), `wpBeam_${wp.id}`, kU);
      bm.blending = THREE.AdditiveBlending;
      const hCol = wp.far ? 3600 : 1400;
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(wp.far ? 18 : 7, wp.far ? 4 : 1.8, hCol, 16, 1, true).translate(0, hCol / 2 + 40, 0), bm);
      mesh.position.set(wp.x, wp.y, wp.z);
      mesh.frustumCulled = false; mesh.userData.keep = true; mesh.renderOrder = wp.far ? -8.4 : 5;
      R.add(mesh);
      wpBeams.push({ wp, m: bm, mesh, kU });
    }

    // Clean HUD overlay for waypoint markers (screen-space + off-screen edge clamping)
    const wpHud = document.createElement("div");
    wpHud.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden";
    document.body.appendChild(wpHud);
    const wpEls = WAYPOINTS.map((wp) => {
      const el = document.createElement("div");
      el.style.cssText = `position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:none;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;background:rgba(10,14,20,0.58);border:1px solid rgba(255,255,255,0.2);font:600 11px/1.2 system-ui,sans-serif;letter-spacing:0.03em;color:#f4f7fb;white-space:nowrap;backdrop-filter:blur(4px);text-shadow:0 1px 2px #000`;
      el.innerHTML = `<span class="wp-arr" style="display:none;font-size:10px;color:${wp.color}">▶</span><span style="width:7px;height:7px;border-radius:50%;background:${wp.color};box-shadow:0 0 6px ${wp.color};flex:none"></span><span class="wp-name">${wp.name}</span><span class="wp-dist" style="opacity:0.78;font-variant-numeric:tabular-nums"></span>`;
      wpHud.appendChild(el);
      return { el, arr: el.querySelector(".wp-arr"), dist: el.querySelector(".wp-dist"), wp };
    });
    const wpV = new THREE.Vector3(), wpCamV = new THREE.Vector3();
    function updateWaypoints(t, nightK, show) {
      for (const b of wpBeams) {
        const d = Math.hypot(camera.position.x - b.wp.x, camera.position.y - b.wp.y, camera.position.z - b.wp.z);
        const nearMode = d < 6500;
        b.kU.value = b.wp.far && !nearMode ? 16 : 1;
        b.mesh.renderOrder = b.kU.value > 1 ? -8.4 : 5;
        const fade = smooth(d, 220, 900);
        b.m.opacity = (0.09 + nightK * 0.28) * fade * (0.86 + 0.14 * Math.sin(t * 0.9 + b.wp.x * 0.01));
        b.mesh.visible = fade > 0.01;
      }
      // Fade Sky City's own homing beacon when right at the Gate / inside the city!
      if (skyCity.C.beamM) {
        const dPad = Math.hypot(camera.position.x - PAD.x, camera.position.y - PAD.y, camera.position.z - PAD.z);
        skyCity.C.beamM.opacity *= smooth(dPad, 280, 950);
      }
      wpHud.style.display = show && wpOn ? "block" : "none";
      if (!show || !wpOn) return;
      const W2 = innerWidth, H2 = innerHeight, pad = 42;
      for (let i = 0; i < wpEls.length; i++) {
        const item = wpEls[i], wp = item.wp;
        const d = Math.hypot(camera.position.x - wp.x, camera.position.y - wp.y, camera.position.z - wp.z);
        const op = smooth(d, 90, 280);
        if (op < 0.02) { item.el.style.display = "none"; continue; }
        wpV.set(wp.x, wp.y + 45, wp.z);
        wpCamV.copy(wpV).applyMatrix4(camera.matrixWorldInverse);
        const behind = wpCamV.z > 0;
        wpV.project(camera);
        let nx = wpV.x, ny = wpV.y;
        if (behind) { nx = -nx; ny = -ny; }
        const off = behind || Math.abs(nx) > 0.94 || Math.abs(ny) > 0.9;
        let sx, sy;
        if (off) {
          const ang = Math.atan2(-ny, nx);
          const rx = (W2 * 0.5 - pad), ry = (H2 * 0.5 - pad);
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const sc = Math.min(rx / Math.max(Math.abs(ca), 1e-4), ry / Math.max(Math.abs(sa), 1e-4));
          sx = W2 * 0.5 + ca * sc; sy = H2 * 0.5 + sa * sc;
          item.arr.style.display = "inline";
          item.arr.style.transform = `rotate(${ang}rad)`;
        } else {
          sx = (nx * 0.5 + 0.5) * W2; sy = (-ny * 0.5 + 0.5) * H2;
          item.arr.style.display = "none";
        }
        const active = i === wpIdx;
        item.el.style.display = "flex";
        item.el.style.left = `${sx.toFixed(1)}px`;
        item.el.style.top = `${sy.toFixed(1)}px`;
        item.el.style.opacity = (op * (off ? 0.72 : 0.95)).toFixed(2);
        item.el.style.borderColor = active ? wp.color : "rgba(255,255,255,0.2)";
        item.el.style.boxShadow = active ? `0 0 10px ${wp.color}55` : "none";
        item.dist.textContent = (d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d)} m`) + (active ? " · AUTO" : "");
      }
    }
    // ---------- The Lander (thin-air supersonic cruise & waypoint autopilot) ----------
    const landerOurs = (() => {
      const LG = 6.5, MAIN = 1.5 * 6.5, FULL = 2.6 * 6.5, RCS = 3.0;
      const CRUISE = 320, ACC = 18;
      // Thin-air altitude multiplier using TRUE altitude above the ground world
      const airK = (y) => 1 + smooth(y + ALT_OFF, 1500, 12000) * 2.2;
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
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 128, y = j * 128, gr = g.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 80); gr.addColorStop(0, "#a29d92"); gr.addColorStop(1, "#77736a"); g.fillStyle = gr; g.fillRect(x + 3, y + 3, 122, 122); }
        g.fillStyle = "#4a4740"; for (let i = 0; i <= 2; i++) { g.fillRect(i * 128 - 2, 0, 4, h); g.fillRect(0, i * 128 - 2, w, 4); }
        g.fillStyle = "#c9c2b2"; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i % 4) * 64 + 8, Math.floor(i / 4) * 64 + 8, 2.2, 0, Math.PI * 2); g.fill(); }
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
          put(new THREE.TorusGeometry(D2.r + 0.02, 0.045, 6, 48, Math.PI * 2 - gap * 2).rotateX(Math.PI / 2), dark, 0, y, D2.z).rotation.y = -(door - Math.PI / 2 + gap);
        }
        { const b = 0.36, Rs = (D2.r * D2.r + b * b) / (2 * b), ph = Math.asin(D2.r / Rs); put(new THREE.SphereGeometry(Rs, 48, 8, 0, Math.PI * 2, 0, ph), creamPlain, 0, C1 - Rs * Math.cos(ph), D2.z); }
        { const s = new THREE.Shape(); s.absarc(0, 0, D2.r - 0.02, 0, Math.PI * 2, false); if (D2 === AFT) { const h = new THREE.Path(); h.absarc(HATCH.x, -(HATCH.z - D2.z), HATCH.r, 0, Math.PI * 2, true); s.holes.push(h); } put(new THREE.ShapeGeometry(s, 48).rotateX(-Math.PI / 2), floorM, 0, C0 + 0.005, D2.z).castShadow = false; }
        const lm = cutMat(linerBase, D2, D2.r - 0.09, true, "liner"); liners.push(lm);
        put(new THREE.CylinderGeometry(D2.r - 0.04, D2.r - 0.04, D2.h - 0.04, 56, 1, true).translate(0, (C0 + C1) / 2, 0), lm, 0, 0, D2.z).castShadow = false;
        put(new THREE.CircleGeometry(D2.r - 0.04, 48).rotateX(Math.PI / 2).translate(0, C1 - 0.03, 0), lm, 0, 0, D2.z).castShadow = false;
        const gm = cutMat(cabinGlowM, D2, D2.r - 0.15, false, "glow"); glows.push(gm);
        put(new THREE.CylinderGeometry(D2.r - 0.1, D2.r - 0.1, D2.h - 0.1, 32, 1, true).translate(0, (C0 + C1) / 2, 0), gm, 0, 0, D2.z).castShadow = false;
        put(new THREE.CylinderGeometry(0.32, 0.36, 0.05, 20), lampM, 0, C1 - 0.07, D2.z).castShadow = false;
        for (const [th, y, r] of D2.windows) {
          const d = V(Math.sin(th), 0, -Math.cos(th)), b = r * 0.22, Rs = (r * r + b * b) / (2 * b), ph = Math.asin(r / Rs), base = d.clone().multiplyScalar(D2.r - 0.01).setY(y); base.z += D2.z;
          const cap = put(new THREE.SphereGeometry(Rs, 32, 8, 0, Math.PI * 2, 0, ph), glass); cap.castShadow = false; cap.quaternion.setFromUnitVectors(V(0, 1, 0), d); cap.position.copy(base).addScaledVector(d, -Rs * Math.cos(ph));
          put(new THREE.TorusGeometry(r + 0.05, 0.06, 8, 40), brassL, base.x, base.y, base.z).quaternion.setFromUnitVectors(V(0, 0, 1), d);
          const u = V(Math.cos(th), 0, Math.sin(th));
          for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2; put(new THREE.SphereGeometry(0.03, 6, 4), dark).position.copy(base).addScaledVector(u, Math.cos(q) * (r + 0.05)).add(V(0, Math.sin(q) * (r + 0.05), 0)).addScaledVector(d, 0.06); }
          const gk = put(new THREE.TorusGeometry(r + 0.02, 0.025, 8, 40), dark); gk.position.copy(d.clone().multiplyScalar(D2.r - 0.045)).setY(y); gk.position.z += D2.z; gk.quaternion.setFromUnitVectors(V(0, 0, 1), d); gk.castShadow = false;
        }
      }
      const CZ0 = FORE.z + Math.sqrt((FORE.r - 0.02) ** 2 - 0.65 ** 2), CZ1 = AFT.z - Math.sqrt((AFT.r - 0.02) ** 2 - 0.65 ** 2), CH = 2.4, PORT_Y = WY;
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
        for (const z of [CZ0 + 0.02, CZ1 - 0.02]) { for (const sx of [-1, 1]) put(new THREE.BoxGeometry(0.08, DOOR_H2, 0.1), dark, sx * 0.62, C0 + DOOR_H2 / 2, z); put(new THREE.BoxGeometry(1.32, 0.1, 0.1), dark, 0, C0 + DOOR_H2 + 0.03, z); }
      }
      const k8 = Math.cos(Math.PI / 8), octPts = [];
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (Math.PI / 4); octPts.push([Math.cos(a) * SX / k8, Math.sin(a) * SL / k8]); }
      {
        const g = new THREE.CylinderGeometry(1, 1, SH, 8, 3, true).rotateY(Math.PI / 8).scale(SX / k8, 1, SL / k8).translate(0, B + SH / 2, SZ), p = g.attributes.position;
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
      { const lid = new THREE.Mesh(new THREE.CylinderGeometry(HATCH.r + 0.04, HATCH.r + 0.04, 0.05, 24), dark); lid.position.z = HATCH.r; lid.castShadow = true; const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 16).rotateX(Math.PI / 2), brassL); wheel.position.set(0, 0.05, HATCH.r); lidPivot.add(lid, wheel); }
      const LADDER_Z = HATCH.z + 0.3;
      for (let y = 0.3; y < C0; y += 0.3) put(new THREE.BoxGeometry(0.44, 0.03, 0.03), steel, 0, y, LADDER_Z);
      rod(V(-0.22, 0, LADDER_Z), V(-0.22, C0 + 0.9, LADDER_Z), 0.02, steel); rod(V(0.22, 0, LADDER_Z), V(0.22, C0 + 0.9, LADDER_Z), 0.02, steel);
      const bellPts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; bellPts.push(new THREE.Vector2(0.13 + 0.36 * t * t, -t * 0.8)); }
      const bellG = new THREE.LatheGeometry(bellPts, 18), engines = [];
      const flameTex = canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,1)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: false });
      const flameG = new THREE.ConeGeometry(0.4, 1.5, 12, 1, true).rotateX(Math.PI).translate(0, -0.75, 0);
      const flameM = new THREE.MeshBasicMaterial({ color: 0xffb36a, map: flameTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      for (const [x, z] of [[1.3, SZ - 2.6], [-1.3, SZ - 2.6], [1.3, SZ + 2.6], [-1.3, SZ + 2.6]]) { put(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 12), dark, x, B - 0.06, z); put(bellG, nozM, x, B - 0.16, z); const f = put(flameG, flameM, x, B - 0.96, z); f.castShadow = false; engines.push(f); }
      const rearG = new THREE.LatheGeometry(bellPts.map((p) => new THREE.Vector2(p.x * 0.85, p.y * 0.9)), 18).rotateX(-Math.PI / 2);
      const rearFlameG = flameG.clone().rotateX(-Math.PI / 2);
      const rearM = new THREE.MeshBasicMaterial({ color: 0x8fc4ff, map: flameTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const rearFlames = [], REAR_Z = SZ + SL;
      for (const x of [0.95, -0.95]) { put(new THREE.CylinderGeometry(0.3, 0.34, 0.4, 14).rotateX(Math.PI / 2), dark, x, B + 0.75, REAR_Z - 0.1); put(rearG, nozM, x, B + 0.75, REAR_Z + 0.08); const f = put(rearFlameG, rearM, x, B + 0.75, REAR_Z + 0.75); f.castShadow = false; rearFlames.push(f); }
      const FEET = [];
      for (const [sx, sz] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) {
        const top = V(sx * 1.5, B + 0.6, SZ + sz * 3.1), foot = V(sx * 3.9, 0.2, SZ + sz * 5.2);
        rod(top, foot, 0.08, steel); rod(top, top.clone().lerp(foot, 0.42), 0.13, dark);
        rod(V(sx * 1.6, B, SZ + sz * 2.4), foot.clone().lerp(top, 0.5), 0.05, steel); rod(V(sx * 2.2, B + 0.3, SZ + sz * 1.6), foot.clone().lerp(top, 0.62), 0.04, steel);
        put(new THREE.CylinderGeometry(0.55, 0.65, 0.14, 16), dark, foot.x, 0.07, foot.z); FEET.push(V(foot.x, 0, foot.z));
      }
      const puffs = [];
      for (const [D2, a] of [[FORE, Math.PI / 4], [FORE, -Math.PI / 4], [AFT, (3 * Math.PI) / 4], [AFT, (-3 * Math.PI) / 4]]) {
        const cx = Math.sin(a), cz = -Math.cos(a), bx = cx * (D2.r + 0.2), bz = D2.z + cz * (D2.r + 0.2), by = D2.C1 - 0.35;
        put(new THREE.BoxGeometry(0.3, 0.3, 0.3), dark, bx, by, bz).rotation.y = -a;
        for (const [dx, dy, dz] of [[0, 1, 0], [0, -1, 0], [cz, 0, -cx], [-cz, 0, cx]]) put(new THREE.ConeGeometry(0.06, 0.16, 8, 1, true), nozM, bx + dx * 0.2, by + dy * 0.2, bz + dz * 0.2).quaternion.setFromUnitVectors(V(0, -1, 0), V(dx, dy, dz));
        puffs.push({ x: bx, y: by, z: bz });
      }
      const TZ = AFT.z + AFT.r + 0.42;
      for (const x of [-0.85, 0.85]) { put(new THREE.CapsuleGeometry(0.32, 1.1, 6, 16), tankM, x, C0 + 1.2, TZ - 0.12); for (const yy of [C0 + 0.8, C0 + 1.6]) put(new THREE.TorusGeometry(0.33, 0.025, 6, 20).rotateX(Math.PI / 2), dark, x, yy, TZ - 0.12); put(new THREE.BoxGeometry(0.08, 0.1, 0.5), dark, x, C0 + 0.8, TZ - 0.5); }
      for (const x of [-1.45, 1.45]) { put(new THREE.SphereGeometry(0.42, 18, 12), steel, x, C0 + 0.42, (CZ0 + CZ1) / 2); rod(V(x * 0.55, C0 + 0.42, (CZ0 + CZ1) / 2), V(x, C0 + 0.42, (CZ0 + CZ1) / 2), 0.035, dark); }
      for (const sx of [-1, 1]) { rod(V(sx * 0.85, C0 + 0.3, TZ - 0.4), V(sx * 1.3, B + 0.06, SZ + 2.6), 0.035, brassL); rod(V(sx * 1.45, C0, (CZ0 + CZ1) / 2), V(sx * 1.3, B + 0.06, SZ - 2.6), 0.035, brassL); }
      rod(V(0.4, AFT.C1 + 0.3, AFT.z + 0.4), V(0.4, AFT.C1 + 1.7, AFT.z + 0.4), 0.04, steel);
      put(new THREE.SphereGeometry(0.5, 16, 6, 0, Math.PI * 2, 0, 1.0), steel, 0.4, AFT.C1 + 1.65, AFT.z + 0.4).rotation.set(-0.9, 0.6, 0);
      rod(V(-0.6, AFT.C1 + 0.25, AFT.z + 0.2), V(-0.6, AFT.C1 + 2.6, AFT.z + 0.2), 0.014, dark);
      const beaconM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false }); put(new THREE.SphereGeometry(0.07, 6, 4), beaconM, -0.6, AFT.C1 + 2.62, AFT.z + 0.2).castShadow = false;
      const FZ = FORE.z;
      put(new THREE.BoxGeometry(1.5, 0.42, 0.4), dark, 0, C0 + 0.42, FZ - 1.35).rotation.x = -0.35;
      for (const [x, m] of [[-0.45, screenM], [-0.15, amberM], [0.15, screenM], [0.45, amberM]]) { const s = put(new THREE.PlaneGeometry(0.2, 0.12), m, x, C0 + 0.6, FZ - 1.22); s.rotation.x = -0.35; s.castShadow = false; }
      const instr = { cv: document.createElement("canvas"), at: -1 }; instr.cv.width = 512; instr.cv.height = 200;
      instr.tex = new THREE.CanvasTexture(instr.cv); instr.tex.colorSpace = THREE.SRGBColorSpace;
      const screen = put(new THREE.PlaneGeometry(0.86, 0.336), new THREE.MeshBasicMaterial({ map: instr.tex, toneMapped: false }), 0, C0 + 0.86, FZ - 1.1); screen.rotation.x = -0.62; screen.castShadow = false;
      put(new THREE.BoxGeometry(0.94, 0.4, 0.04), dark, 0, C0 + 0.855, FZ - 1.125).rotation.x = -0.62; put(new THREE.BoxGeometry(1.2, 0.06, 0.5), dark, 0, C0 + 0.66, FZ - 1.2);
      const switchM = new THREE.MeshBasicMaterial({ color: 0x6aff9a, toneMapped: false }), ambM = new THREE.MeshBasicMaterial({ color: 0xffb34a, toneMapped: false });
      put(new THREE.BoxGeometry(1.0, 0.08, 0.3), dark, 0, FORE.C1 - 0.1, FZ - 0.85).castShadow = false;
      for (let i = 0; i < 11; i++) put(new THREE.BoxGeometry(0.035, 0.02, 0.06), i % 3 === 1 ? ambM : switchM, -0.45 + i * 0.09, FORE.C1 - 0.15, FZ - 0.8).castShadow = false;
      const seat = (x, z, w, m) => { put(new THREE.BoxGeometry(w, 0.12, 0.55), m, x, C0 + 0.5, z); put(new THREE.BoxGeometry(w, 0.75, 0.1), m, x, C0 + 0.92, z + 0.3); put(new THREE.CylinderGeometry(0.05, 0.08, 0.45, 8), dark, x, C0 + 0.22, z); };
      seat(HELM.x, HELM.z, 0.62, seatM); seat(1.05, FZ + 0.35, 0.48, seatM); seat(-1.05, FZ + 0.35, 0.48, seatM);
      const AZ = AFT.z;
      for (const sx of [-1, 1]) { put(new THREE.BoxGeometry(0.55, 0.42, 1.6), dark, sx * 1.45, C0 + 0.21, AZ - 0.05); put(new THREE.BoxGeometry(0.55, 0.1, 1.6), seatM, sx * 1.45, C0 + 0.47, AZ - 0.05); put(new THREE.BoxGeometry(0.12, 0.55, 1.6), seatM, sx * 1.76, C0 + 0.8, AZ - 0.05); }
      put(new THREE.BoxGeometry(1.3, 0.9, 0.42), dark, 0, C0 + 0.45, AZ + 1.72); put(new THREE.BoxGeometry(1.34, 0.05, 0.46), brassL, 0, C0 + 0.92, AZ + 1.72);
      put(new THREE.CylinderGeometry(0.06, 0.07, 0.18, 10), steel, -0.3, C0 + 1.03, AZ + 1.7); put(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.4 }), 0.2, C0 + 0.99, AZ + 1.66);
      const navR = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }), navG = new THREE.MeshBasicMaterial({ color: 0x2aff6a, toneMapped: false }), strobeM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
      put(new THREE.SphereGeometry(0.08, 8, 6), navR, -(FORE.r + 0.05), FORE.C1 - 0.12, FZ).castShadow = false; put(new THREE.SphereGeometry(0.08, 8, 6), navG, FORE.r + 0.05, FORE.C1 - 0.12, FZ).castShadow = false;
      put(new THREE.SphereGeometry(0.08, 8, 6), navR, -(SX + 0.05), B + 0.75, SZ + SL - 1).castShadow = false; put(new THREE.SphereGeometry(0.08, 8, 6), navG, SX + 0.05, B + 0.75, SZ + SL - 1).castShadow = false;
      put(new THREE.SphereGeometry(0.09, 8, 6), strobeM, 0, B - 0.02, SZ - SL + 0.6).castShadow = false;
      const coreM = new THREE.MeshBasicMaterial({ color: 0xdff0ff, map: flameTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const cores = engines.map((f) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.5, 10, 1, true).rotateX(Math.PI).translate(0, -0.75, 0), coreM); c.position.copy(f.position); root.add(c); return c; });
      const puffM = new THREE.SpriteMaterial({ map: glowTex, color: 0xf4f6f8, transparent: true, opacity: 0, depthWrite: false });
      const puffSprites = puffs.map((p) => { const sp = new THREE.Sprite(puffM); sp.position.set(p.x * 1.15, p.y, p.z); sp.scale.setScalar(1); root.add(sp); return sp; });
      const groundGlowM = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffb066, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), groundGlowM); groundGlow.frustumCulled = false; R.add(groundGlow);
      const dustM = new THREE.SpriteMaterial({ map: glowTex, color: 0xb8a58a, transparent: true, opacity: 0, depthWrite: false });
      const dust = Array.from({ length: 32 }, (_, i) => { const sp = new THREE.Sprite(dustM.clone()); sp.userData.a = (i / 32) * Math.PI * 2 + Math.random() * 0.2; sp.userData.ph = Math.random(); R.add(sp); return sp; });

      function drawInstruments(alt, vs, spd, thr, pitch, roll, wpDist, wpRel, wpDh, wpLabel, mode) {
        const g = instr.cv.getContext("2d"), W2 = 512, Hh = 200;
        g.fillStyle = "#06100b"; g.fillRect(0, 0, W2, Hh); g.strokeStyle = "#1d3a28"; g.lineWidth = 2; g.strokeRect(3, 3, W2 - 6, Hh - 6);
        g.save(); g.beginPath(); g.arc(100, 100, 78, 0, Math.PI * 2); g.clip();
        g.translate(100, 100); g.rotate(-roll); g.translate(0, pitch * 160);
        g.fillStyle = "#2f6fa8"; g.fillRect(-200, -300, 400, 300); g.fillStyle = "#7a5530"; g.fillRect(-200, 0, 400, 300);
        g.strokeStyle = "#f2f2e8"; g.lineWidth = 2; g.beginPath(); g.moveTo(-200, 0); g.lineTo(200, 0); g.stroke();
        g.lineWidth = 1; for (let k = -3; k <= 3; k++) if (k) { g.beginPath(); g.moveTo(-18, k * 26); g.lineTo(18, k * 26); g.stroke(); }
        g.restore();
        g.strokeStyle = "#ffcf4a"; g.lineWidth = 3; g.beginPath(); g.moveTo(62, 100); g.lineTo(88, 100); g.lineTo(100, 110); g.lineTo(112, 100); g.lineTo(138, 100); g.stroke();
        g.strokeStyle = "#3f7a55"; g.lineWidth = 2; g.beginPath(); g.arc(100, 100, 78, 0, Math.PI * 2); g.stroke();
        g.fillStyle = "#8dffb0"; g.font = "bold 15px ui-monospace, monospace"; g.textBaseline = "top";
        g.fillText("ALT", 200, 16); g.fillText("V/S", 200, 66); g.fillText("SPD", 200, 116);
        g.font = "bold 28px ui-monospace, monospace";
        g.fillText(`${Math.round(alt)}`.padStart(5), 236, 8);
        g.fillStyle = vs < -7 ? "#ff9a6a" : "#8dffb0"; g.fillText(`${vs >= 0 ? "+" : ""}${vs.toFixed(1)}`.padStart(6), 236, 58);
        g.fillStyle = "#8dffb0"; g.fillText(`${Math.round(spd)}`.padStart(5), 236, 108);
        g.font = "bold 13px ui-monospace, monospace"; g.fillStyle = mode === "MANUAL" ? "#6f9a7c" : "#ffcf4a"; g.fillText(mode.slice(0, 16), 200, 160);
        g.strokeStyle = "#3f7a55"; g.strokeRect(352, 20, 18, 160);
        g.fillStyle = thr > 0.62 ? "#ffcf4a" : "#5aff8a"; g.fillRect(354, 178 - thr * 156, 14, thr * 156);
        g.save(); g.translate(436, 78); g.strokeStyle = "#3f7a55"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.stroke();
        g.rotate(wpRel); g.fillStyle = "#ffcf4a"; g.beginPath(); g.moveTo(0, -38); g.lineTo(9, 6); g.lineTo(0, 0); g.lineTo(-9, 6); g.fill(); g.restore();
        g.fillStyle = "#8dffb0"; g.font = "bold 12px ui-monospace, monospace"; g.textAlign = "center";
        g.fillText(wpLabel.slice(0, 14), 436, 130);
        g.fillText(wpDist < 30 ? "AT TARGET" : `${wpDist > 1000 ? (wpDist / 1000).toFixed(1) + "km" : Math.round(wpDist) + "m"} ${wpDh >= 0 ? "▲" : "▼"}${Math.abs(Math.round(wpDh))}`, 436, 148);
        g.fillStyle = "#6f9a7c"; g.fillText("N: TARGET · P: AUTO", 436, 168);
        g.textAlign = "left"; instr.tex.needsUpdate = true;
      }
      R.add(root);

      // 2026-12-08 (Steven): park the lander outside his apartment, on the pad off the Well Tower terrace
      // (it used to sit at the mountain lodge, 15 km away, where he never saw it). Falls back to the lodge.
      const home = (() => {
        const m = skyCity.C.skyWell?.wedgePad;
        if (!m) return { x: 6, z: -15, yaw: 0.35 };
        m.updateWorldMatrix(true, false);
        const p = new THREE.Vector3(), q = new THREE.Quaternion();
        m.getWorldPosition(p); m.getWorldQuaternion(q);
        const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
        return { x: p.x, z: p.z, y: p.y, yaw: Math.atan2(f.x, f.z) };
      })();
      const st = {
        pos: new THREE.Vector3(home.x, 0, home.z), vel: new THREE.Vector3(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, home.yaw, 0)),
        w: new THREE.Vector3(), flying: false, climb: 0, climbDir: 0, view: 0, grounded: true, main: 0, shake: 0, near: false,
        seated: false, walk: { x: 0, z: 0, yaw: 0, pitch: 0 }, look: { yaw: 0, pitch: 0 }, ap: null, apYaw: 0, cruiseSpd: CRUISE, cruiseAlt: 0, cruiseK: 0, lid: 0, target: null,
      };
      st.pos.y = home.y ?? floor(home.x, home.z, 1);
      const camPos = new THREE.Vector3(); let camInit = false;
      const tmpV = new THREE.Vector3(), tmp2 = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3();
      const eul = new THREE.Euler(0, 0, 0, "YXZ"), qd = new THREE.Quaternion(), qv = new THREE.Quaternion();
      const LIMIT = 1.8; let last = { yaw: 0, pitch: 0 };
      const hud = document.createElement("div");
      hud.style.cssText = "position:fixed;left:50%;bottom:64px;transform:translateX(-50%);font:600 12px ui-monospace,monospace;letter-spacing:.06em;color:#e9f3e2;background:rgba(10,14,12,.55);padding:6px 12px;border-radius:8px;pointer-events:none;white-space:pre;display:none;z-index:5";
      document.body.appendChild(hud);
      const groundAt = (x, z, y) => floor(x, z, y);
      const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
      const modeName = () => (st.ap === "cruise" ? `CRUISE ${Math.round(st.cruiseSpd)}` : st.ap === "auto" ? `AUTO > ${st.target?.name ?? ""}` : st.ap === "hold" ? "HOLD" : "MANUAL");
      function pickTarget() {
        // Use the selected Waypoint; if already parked right on it, advance to the next one!
        let wp = WAYPOINTS[wpIdx];
        if (Math.hypot(wp.x - st.pos.x, wp.y - st.pos.y, wp.z - st.pos.z) < 350) {
          wpIdx = (wpIdx + 1) % WAYPOINTS.length;
          wp = WAYPOINTS[wpIdx];
        }
        return wp;
      }
      function mouse() { const dy = me.yaw - last.yaw, dp = me.pitch - last.pitch; me.yaw = last.yaw = 0; me.pitch = last.pitch = 0; return [dy, dp]; }
      function manual(dt, input, dyaw, dpitch) {
        const wl = st.w.clone().applyQuaternion(qd.copy(st.q).invert());
        wl.y += dyaw * 5 - (input.steer || 0) * 1.4 * dt; wl.x += dpitch * 5; wl.z -= (input.roll || 0) * 1.6 * dt;
        wl.multiplyScalar(Math.exp(-dt * 1.3)); wl.clampLength(0, LIMIT); st.w.copy(wl).applyQuaternion(st.q);
        const ang = st.w.length() * dt; if (ang > 1e-6) st.q.premultiply(qd.setFromAxisAngle(tmpV.copy(st.w).normalize(), ang)).normalize();
        up.set(0, 1, 0).applyQuaternion(st.q); fwd.set(0, 0, -1).applyQuaternion(st.q);
        const want = input.brake ? (input.boost ? FULL : MAIN) : 0;
        st.main += (want - st.main) * Math.min(1, dt * 8);
        st.rcs = Math.max((st.rcs || 0) * Math.exp(-dt * 6), Math.min(1, Math.abs(input.pedal || 0) + Math.abs(input.steer || 0) + Math.abs(input.roll || 0) + Math.abs(dyaw + dpitch) * 20));
        st.vel.addScaledVector(up, st.main * dt); st.vel.addScaledVector(fwd, (input.pedal || 0) * RCS * dt); st.vel.y -= LG * dt;
        const drag = 0.04 * (1 - smooth(st.pos.y + ALT_OFF, 2000, 14000) * 0.65);
        st.vel.multiplyScalar(Math.exp(-dt * drag)); st.cruiseK *= Math.exp(-dt * 3);
      }

      const vd = new THREE.Vector3();
      function auto(dt, input) {
        eul.setFromQuaternion(st.q, "YXZ");
        const gHere = groundAt(st.pos.x, st.pos.z, st.pos.y + 0.5), agl = st.pos.y - gHere;
        const ak = airK(st.pos.y), maxSpd = CRUISE * ak, maxAcc = ACC * (1 + (ak - 1) * 0.95);
        let lean = 0;
        if (st.ap === "hold") {
          vd.set(0, 0, 0);
        } else if (st.ap === "cruise") {
          st.apYaw -= (input.steer || 0) * 0.45 * dt;
          st.cruiseSpd = clamp(st.cruiseSpd + (input.pedal || 0) * 110 * ak * dt, 20, maxSpd);
          if (input.roll) st.cruiseAlt = clamp(st.cruiseAlt + input.roll * 160 * ak * dt, gHere + 60, CITY_ALT - ALT_OFF + 3500);
          const ax = st.pos.x - Math.sin(st.apYaw) * 1500, az = st.pos.z - Math.cos(st.apYaw) * 1500;
          st.cruiseAlt = Math.max(st.cruiseAlt, gHere + 80, groundAt(ax, az, st.pos.y + 500) + 80);
          const high = clamp((agl - 25) / 45, 0, 1), s = st.cruiseSpd * high;
          vd.set(-Math.sin(st.apYaw) * s, clamp((st.cruiseAlt - st.pos.y) * 0.55, -120 * ak, 150 * ak), -Math.cos(st.apYaw) * s);
        } else if (st.ap === "auto") {
          const T = st.target;
          const dx = T.x - st.pos.x, dz = T.z - st.pos.z, dist = Math.hypot(dx, dz), hs = Math.hypot(st.vel.x, st.vel.z);
          const ax = st.pos.x + (dx / (dist || 1)) * Math.min(800, dist), az = st.pos.z + (dz / (dist || 1)) * Math.min(800, dist);
          const clearAhead = dist > 400 ? groundAt(ax, az, Math.max(st.pos.y, T.y) + 200) + 80 : -1e9;
          const travelY = Math.max(T.y + 60, gHere + 80, clearAhead);
          if (dist > 6 || hs > 2.5) {
            if (dist > 20) st.apYaw += clamp(angTo(st.apYaw, Math.atan2(-dx, -dz)), -0.6 * dt, 0.6 * dt);
            const face = Math.max(0, Math.cos(angTo(st.apYaw, Math.atan2(-dx, -dz))));
            const high = dist > 40 ? clamp((agl - 25) / 45, 0, 1) : 1;
            const off = Math.abs(T.y + 60 - st.pos.y);
            const inTime = dist > 40 ? clamp(dist / (off * 1.35 + 1), 0.14, 1) : 1;
            const s = Math.min(maxSpd, Math.sqrt(2 * maxAcc * 0.55 * Math.max(0, dist - 2)), dist * 1.2) * (dist > 20 ? face * face : 1) * high * inTime;
            vd.set((dx / (dist || 1)) * s, clamp((travelY - st.pos.y) * 0.48, -120 * ak, 150 * ak), (dz / (dist || 1)) * s);
          } else {
            if (T.yaw != null) st.apYaw += clamp(angTo(st.apYaw, T.yaw), -0.4 * dt, 0.4 * dt);
            const dy = st.pos.y - T.y;
            vd.set(dx * 0.6, dy > 0 ? -clamp(dy * 0.35, 1.1, 130 * ak) : clamp(-dy * 0.45, 2, 150 * ak), dz * 0.6);
          }
          if (st.grounded && dist < 14 && Math.abs(st.pos.y - T.y) < 12) {
            st.ap = null; st.target = null; st.vel.set(0, 0, 0);
            toast(T.name, st.seated ? "Landed. F to stand up, then the hatch at the back" : "Landed. F at the hatch to climb out");
          }
        }
        tmpV.subVectors(vd, st.vel);
        const lim = maxAcc * dt; if (tmpV.length() > lim) tmpV.setLength(lim);
        st.vel.add(tmpV);
        fwd.set(-Math.sin(st.apYaw), 0, -Math.cos(st.apYaw));
        lean = clamp(tmpV.dot(fwd) / dt / maxAcc, -1, 1);
        const turn = angTo(eul.y, st.apYaw);
        qd.setFromEuler(eul.set(-lean * 0.06, st.apYaw, clamp(turn * 0.8, -0.25, 0.25), "YXZ"));
        st.q.slerp(qd, Math.min(1, dt * 1.6)); st.w.set(0, 0, 0);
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
        for (const f of FEET) { tmpV.copy(f).applyQuaternion(st.q).add(st.pos); pen = Math.max(pen, groundAt(tmpV.x, tmpV.z, tmpV.y + 0.6) - tmpV.y); }
        st.wasDown = st.grounded; st.grounded = pen > -0.05;
        if (pen > 0) {
          st.pos.y += pen;
          if (!st.wasDown && st.vel.y < -0.8) { st.comp = Math.min(1, -st.vel.y / 7); st.thump = st.comp; st.shake = Math.max(st.shake, st.comp * 0.5); }
          if (st.vel.y < -7) { st.shake = 1; toast("Hard landing", "Ease off the drop: tap Space to slow down"); st.vel.y = -st.vel.y * 0.25; }
          else if (st.vel.y < 0) st.vel.y = 0;
          st.vel.x *= Math.exp(-dt * 6); st.vel.z *= Math.exp(-dt * 6);
        }
        if (st.grounded && st.main < LG && !st.ap) { eul.setFromQuaternion(st.q, "YXZ"); qd.setFromEuler(new THREE.Euler(0, eul.y, 0, "YXZ")); st.q.slerp(qd, Math.min(1, dt * 3)); st.w.multiplyScalar(Math.exp(-dt * 6)); }
        st.shake *= Math.exp(-dt * 4);
      }

      const BLOCKS = [[-0.85, 0.85, FZ - 2, FZ - 1.12], [HELM.x - 0.34, HELM.x + 0.34, HELM.z - 0.3, HELM.z + 0.38], [0.78, 1.32, FZ + 0.05, FZ + 0.68], [-1.32, -0.78, FZ + 0.05, FZ + 0.68], [1.17, 2.5, AZ - 0.85, AZ + 0.75], [-2.5, -1.17, AZ - 0.85, AZ + 0.75], [-0.66, 0.66, AZ + 1.5, AZ + 2.5]];
      const BODY_R = 0.26;
      function walkable(x, z) {
        const inF = Math.hypot(x, z - FORE.z) < FORE.r - 0.38, inA = Math.hypot(x, z - AFT.z) < AFT.r - 0.38, inC = Math.abs(x) < 0.4 && z > FORE.z && z < AFT.z;
        if (!inF && !inA && !inC) return false;
        for (const b of BLOCKS) if (x > b[0] - BODY_R && x < b[1] + BODY_R && z > b[2] - BODY_R && z < b[3] + BODY_R) return false;
        return true;
      }
      function walkStep(dt, input, dyaw, dpitch) {
        const w = st.walk; w.yaw += dyaw; w.pitch = clamp(w.pitch + dpitch, -1.4, 1.4);
        const sp = (input.boost ? 3.6 : 2.1) * dt, f = input.pedal || 0, s = input.steer || 0;
        const dx = (-Math.sin(w.yaw) * f + Math.cos(w.yaw) * s) * sp, dz = (-Math.cos(w.yaw) * f - Math.sin(w.yaw) * s) * sp;
        if (walkable(w.x + dx, w.z + dz)) { w.x += dx; w.z += dz; } else if (walkable(w.x + dx, w.z)) w.x += dx; else if (walkable(w.x, w.z + dz)) w.z += dz;
        if (f || s) { const before = Math.floor((w.stride || 0) / 0.8); w.stride = (w.stride || 0) + Math.hypot(dx, dz); if (Math.floor(w.stride / 0.8) !== before) clank(0.12); }
      }
      const nearHelm = () => !st.seated && Math.hypot(st.walk.x - HELM.x, st.walk.z - (HELM.z + 0.5)) < 0.95;
      const nearHatch = () => !st.seated && Math.hypot(st.walk.x - HATCH.x, st.walk.z - HATCH.z) < 1.25;

      function sitDown() { st.seated = true; st.view = 0; st.look.yaw = st.look.pitch = 0; toast("At the controls", TOUCH ? "Boost to fire engines · stick to tilt" : `Space engines · N next target (${WAYPOINTS[wpIdx].name}) · P autopilot · C cruise · V view · F stand up`); }
      function standUp() {
        st.seated = false; st.view = 0; st.walk.x = 0; st.walk.z = HELM.z + 0.85; st.walk.yaw = 0; st.walk.pitch = 0;
        if (!st.grounded && !st.ap) { st.ap = "hold"; st.apYaw = eul.setFromQuaternion(st.q, "YXZ").y; }
        toast(st.ap ? "Flight computer has it" : "Up and about", st.ap ? "Walk round with W A S D · F at the seat to sit back down" : "W A S D to walk · F at the hatch to climb out · F at the seat to sit");
      }
      function engage(mode) {
        if (!st.seated) { toast("Take the seat first", "Walk to the front, F at the pilot's seat"); return; }
        eul.setFromQuaternion(st.q, "YXZ");
        if (st.ap === mode && mode !== "auto") { st.ap = null; st.look.yaw = st.look.pitch = 0; toast("Manual", "You have the controls"); return; }
        if (st.ap === "auto" && mode === "auto") { st.ap = null; st.target = null; st.look.yaw = st.look.pitch = 0; toast("Manual", "You have the controls"); return; }
        st.ap = mode; st.apYaw = eul.y; st.look.yaw = st.look.pitch = 0;
        if (mode === "cruise") {
          st.cruiseSpd = CRUISE * airK(st.pos.y);
          st.cruiseAlt = Math.max(st.pos.y, groundAt(st.pos.x, st.pos.z, st.pos.y + 0.5) + 80);
          toast("Cruise", "A D turn · W S speed · Q E climb/descend · C or Space: manual · F stand up");
        } else {
          st.target = pickTarget();
          toast(`Autopilot → ${st.target.name}`, "Lands automatically · N changes target · Space: manual · F stand up");
        }
      }
      function view() {
        eul.setFromQuaternion(st.q, "YXZ");
        const sh = st.shake * 0.08 + (st.main / FULL) * 0.015 + st.cruiseK * 0.006, jig = () => (Math.random() - 0.5) * sh;
        const local = (x, y, z, yaw, pitch) => {
          const p = tmp2.set(x, y, z).applyQuaternion(st.q).add(st.pos);
          qv.copy(st.q).multiply(qd.setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ")));
          const e = new THREE.Euler().setFromQuaternion(qv, "YXZ");
          return { x: p.x + jig(), y: p.y + jig(), z: p.z, yaw: e.y, pitch: e.x, roll: e.z };
        };
        if (st.climb > 0) { const k = st.climbDir > 0 ? 1 - st.climb : st.climb; return local(st.walk.x * smooth(k, 0.85, 1), EYE + C0 * Math.min(1, k * 1.15), LADDER_Z - 0.35 + (Math.max(0, k - 0.85) / 0.15) * (st.walk.z - LADDER_Z + 0.35), 0, 0.9 * (1 - Math.abs(k - 0.5) * 2)); }
        if (!st.seated) return local(st.walk.x, C0 + EYE, st.walk.z, st.walk.yaw, st.walk.pitch);
        if (st.view === 0) return local(HELM.x, C0 + 1.3, HELM.z - 0.1, st.look.yaw, st.look.pitch - 0.06);
        const dist = 30 + st.cruiseK * 14, want = new THREE.Vector3(Math.sin(eul.y) * dist, 10, Math.cos(eul.y) * dist).add(st.pos);
        const g = floor(want.x, want.z, want.y) + 1; if (want.y < g) want.y = g;
        if (!camInit || camPos.distanceTo(want) > 300) { camPos.copy(want); camInit = true; }
        camPos.lerp(want, st.cruiseK > 0.2 ? 0.3 : 0.12);
        const look = st.pos.clone().add(new THREE.Vector3(0, 5, 0)).sub(camPos);
        return { x: camPos.x + jig(), y: camPos.y + jig(), z: camPos.z, yaw: Math.atan2(-look.x, -look.z), pitch: Math.atan2(look.y, Math.hypot(look.x, look.z)), roll: 0 };
      }
      function pose(t, dt) {
        st.comp = (st.comp || 0) * Math.exp(-dt * 5);
        root.position.copy(st.pos); root.position.y -= (st.comp || 0) * 0.35 * (0.6 + 0.4 * Math.cos(t * 14)); root.quaternion.copy(st.q);
        const open = !st.flying || st.climb > 0 ? 1 : 0; st.lid += (open - st.lid) * Math.min(1, dt * 4); lidPivot.rotation.x = -1.75 * st.lid;
        const k = st.flying ? st.main / FULL : 0, flick = 0.85 + Math.random() * 0.15;
        flameM.opacity = Math.min(0.9, k * 1.3) * flick; coreM.opacity = Math.min(1, k * 1.6) * flick;
        for (const f of engines) f.scale.set(1 + k * 0.25, 0.4 + k * 2.6 * (0.9 + Math.random() * 0.2), 1 + k * 0.25);
        for (const c of cores) c.scale.set(1, 0.25 + k * 1.1 * (0.9 + Math.random() * 0.2), 1);
        nozM.emissive.setRGB(1, 0.42, 0.12).multiplyScalar(Math.min(1, Math.max(k * 1.4, st.cruiseK)) * 0.9);
        const ck = st.flying ? st.cruiseK : 0; rearM.opacity = Math.min(0.95, ck * 1.2) * flick;
        for (const f of rearFlames) f.scale.set(1 + ck * 0.3, 1 + ck * 0.3, 0.3 + ck * 3.2 * (0.9 + Math.random() * 0.2));
        const night = smooth(-WX.sunAt(todNow).y, -0.05, 0.15);
        strobeM.color.setScalar((t % 1.2) < 0.06 ? 4 : 0.05); beaconM.color.setRGB(1, 0.23, 0.16).multiplyScalar((t % 2) < 1 ? 2.5 : 0.2);
        navR.color.setRGB(1, 0.16, 0.1).multiplyScalar(0.6 + night * 2); navG.color.setRGB(0.16, 1, 0.4).multiplyScalar(0.6 + night * 2);
        for (const m of glows) m.color.setRGB(1, 0.76, 0.48).multiplyScalar(0.03 + night * 0.9);
        lampM.color.setRGB(1, 0.94, 0.85).multiplyScalar(0.5 + night * 1.2);
        for (const m of liners) m.emissiveIntensity = 0.06 + night * 0.14;
        puffM.opacity = st.flying ? Math.min(0.55, (st.rcs || 0) * 0.6) : 0;
        for (const p of puffSprites) p.scale.setScalar(0.7 + Math.random() * 0.6);
        const g = floor(st.pos.x, st.pos.z, st.pos.y + 0.5), agl = st.pos.y - g, low = k * Math.max(0, 1 - agl / 40);
        groundGlow.position.set(st.pos.x, g + 0.08, st.pos.z); groundGlow.scale.setScalar(9 + agl * 0.6); groundGlowM.opacity = Math.min(0.85, low * 1.2) * flick;
        for (const d of dust) { const ph = (d.userData.ph + t * (0.35 + k * 0.5)) % 1, rr = 4 + ph * (9 + k * 12); d.position.set(st.pos.x + Math.cos(d.userData.a) * rr, g + 0.4 + ph * 2.6, st.pos.z + Math.sin(d.userData.a) * rr); d.scale.setScalar(2.5 + ph * 7); d.material.opacity = Math.min(0.9, low * 1.1) * (1 - ph) * Math.min(1, ph * 6); d.visible = low > 0.01; }
        roar(k, st.rcs || 0, ck);
        if (st.flying && t - instr.at > 0.08) {
          instr.at = t; eul.setFromQuaternion(st.q, "YXZ");
          const wp = st.target ?? WAYPOINTS[wpIdx];
          const px = wp.x - st.pos.x, pz = wp.z - st.pos.z;
          fwd.set(0, 0, -1).applyQuaternion(st.q);
          drawInstruments(Math.max(0, st.pos.y + ALT_OFF), st.vel.y, st.vel.length(), st.main / FULL, eul.x, eul.z, Math.hypot(px, pz), Math.atan2(px, pz) - Math.atan2(fwd.x, fwd.z), wp.y - st.pos.y, wp.name, modeName());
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
          const src = ctx.createBufferSource(); src.buffer = audio.noise; src.loop = true; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 300; const g1 = ctx.createGain(); g1.gain.value = 0; src.connect(lp).connect(g1).connect(audio.master);
          const osc = ctx.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = 42; const lp2 = ctx.createBiquadFilter(); lp2.type = "lowpass"; lp2.frequency.value = 160; const g2 = ctx.createGain(); g2.gain.value = 0; osc.connect(lp2).connect(g2).connect(audio.master);
          const src2 = ctx.createBufferSource(); src2.buffer = audio.noise; src2.loop = true; const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500; const g3 = ctx.createGain(); g3.gain.value = 0; src2.connect(hp).connect(g3).connect(audio.master);
          const src3 = ctx.createBufferSource(); src3.buffer = audio.noise; src3.loop = true; const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 0.7; const g4 = ctx.createGain(); g4.gain.value = 0; src3.connect(bp).connect(g4).connect(audio.master);
          src.start(); osc.start(); src2.start(); src3.start(); snd = { lp, g1, g2, g3, g4, bp, osc };
        }
        const d = camera.position.distanceTo(st.pos), nearD = 1 / (1 + Math.max(0, d - 8) / 25), inside = st.flying && st.climb <= 0 && st.view === 0 ? 0.55 : 1, now = ctx.currentTime;
        snd.lp.frequency.setTargetAtTime((220 + k * 900) * (inside < 1 ? 0.6 : 1), now, 0.08);
        snd.g1.gain.setTargetAtTime(k * 0.45 * nearD * inside, now, 0.06);
        snd.osc.frequency.setTargetAtTime(38 + k * 22 + ck * 10, now, 0.1);
        snd.g2.gain.setTargetAtTime((k * 0.25 + ck * 0.12) * nearD, now, 0.06);
        snd.g3.gain.setTargetAtTime(Math.min(0.12, rcs * 0.14) * nearD * (st.flying ? 1 : 0) * inside, now, 0.03);
        snd.bp.frequency.setTargetAtTime(500 + ck * 900, now, 0.2); snd.g4.gain.setTargetAtTime(ck * 0.22 * nearD * inside, now, 0.15);
        const lit = k > 0.08; if (lit && !snd.lit) burst(ctx, "lowpass", 90, 900, 0.45, 0.5 * nearD); snd.lit = lit;
        if (st.thump > 0.05) { burst(ctx, "lowpass", 140, 60, 0.35, st.thump * 0.9 * nearD); burst(ctx, "bandpass", 2300, 1800, 0.12, st.thump * 0.25 * nearD); st.thump = 0; }
      }
      function board() {
        if (st.climb > 0) return;
        if (!st.flying) {
          if (!st.near) return;
          st.climb = 1; st.climbDir = 1; st.flying = true; st.seated = false; st.view = 0;
          st.walk.x = 0; st.walk.z = HATCH.z - 0.95; st.walk.yaw = 0; st.walk.pitch = 0;
          last.yaw = me.yaw = 0; last.pitch = me.pitch = 0; camInit = false;
          toast("Aboard", "W A S D to walk · flight deck ahead: F at the pilot's seat");
          return;
        }
        if (st.seated) { standUp(); return; }
        if (nearHelm()) { sitDown(); return; }
        if (nearHatch()) { if (!st.grounded || st.vel.length() > 1.5) { toast("Not here", "We're in the air: land first (sit down, P lands it for you)"); return; } st.climb = 1; st.climbDir = -1; }
      }
      return {
        st, root, pose, view, step, board, sitDown, standUp, engage,
        ladder: () => tmpV.set(0, 0, LADDER_Z).applyQuaternion(st.q).add(st.pos).clone(),
        label() { if (!st.flying) return st.near ? "Climb in" : ""; if (st.climb > 0) return ""; if (st.seated) return "Stand up"; if (nearHelm()) return "Take the seat"; if (nearHatch()) return "Climb out"; return ""; },
        drive(dt, input) {
          if (!st.flying && st.climb <= 0) return false;
          const [dyaw, dpitch] = mouse();
          if (st.climb > 0) {
            st.climb = Math.max(0, st.climb - dt / 2.2); step(dt, {}, 0, 0);
            if (st.climb === 0 && st.climbDir < 0) {
              st.flying = false; st.seated = false; eul.setFromQuaternion(st.q, "YXZ");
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
          p.applyQuaternion(st.q).add(st.pos); me.x = p.x; me.z = p.z; me.y = p.y;
          return true;
        },
        hud(show) {
          hud.style.display = show ? "block" : "none"; if (!show) return;
          const g = groundAt(st.pos.x, st.pos.z, st.pos.y + 0.5); eul.setFromQuaternion(st.q, "YXZ");
          const tilt = Math.acos(clamp(up.set(0, 1, 0).applyQuaternion(st.q).y, -1, 1)) * 57.3;
          const fuelBar = st.main > 0.1 ? "▮".repeat(Math.round((st.main / FULL) * 8)).padEnd(8, "·") : "········";
          const wp = st.target ?? WAYPOINTS[wpIdx], px = wp.x - st.pos.x, pz = wp.z - st.pos.z, dist = Math.hypot(px, pz), dh = wp.y - st.pos.y;
          fwd.set(0, 0, -1).applyQuaternion(st.q);
          const rel = Math.atan2(px, pz) - Math.atan2(fwd.x, fwd.z);
          const arrow = "↑↗→↘↓↙←↖"[((Math.round(-rel / (Math.PI / 4)) % 8) + 8) % 8];
          const toWp = dist > 30 ? `   ${wp.name.toUpperCase()} ${dist > 1000 ? (dist / 1000).toFixed(1) + " km" : dist.toFixed(0) + " m"} ${arrow} ${dh >= 0 ? "▲" : "▼"}${Math.abs(dh).toFixed(0)}` : "   ON TARGET";
          hud.textContent = `${modeName()}   ALT ${Math.max(0, st.pos.y + ALT_OFF).toFixed(0).padStart(5)} m   V/S ${st.vel.y.toFixed(1).padStart(6)} m/s   SPD ${st.vel.length().toFixed(0).padStart(4)}   TILT ${tilt.toFixed(0).padStart(3)}°   ENG ${fuelBar}${toWp}`;
          hud.style.color = tilt > 25 || (st.vel.y < -7 && st.pos.y - g < 40) ? "#ffb08a" : "#e9f3e2";
        },
      };
    })();

    const landerGemini = makeGeminiLander({ R, me, toast, floor, PAD, home: { x: -5, z: -13, yaw: 0.35 }, night: () => smooth(-WX.sunAt(todNow).y, -0.05, 0.15) });
    // The Dart Wedge GT Cruiser & Space Rig (default vehicle; pass ?lander=1 for legacy landers, ?wedge=old for old wedge)
    const wedge = (() => {
      if (/[?&]lander=1/.test(location.search)) return null;
      try {
        const baseWorld = makeWedgeWorld({ C: skyCity.C, floor });
        const startAtTorus = !!torus && !/[?&](skycity=1|torus=0|island=1|spawn=)/.test(location.search);
        const world = startAtTorus ? { ...baseWorld, pad: () => torus.pad(), cityTop: torus.center.y + 3000 } : baseWorld;
        const useOld = /[?&]wedge=old/.test(location.search);
        const w = (!useOld && typeof makeDartWedge === 'function')
          ? makeDartWedge({ R, me, toast, world, torus, night: () => smooth(-WX.sunAt(todNow).y, -0.05, 0.15) })
          : makeWedge({ R, me, toast, world, night: () => smooth(-WX.sunAt(todNow).y, -0.05, 0.15) });
        for (const l of [landerOurs, landerGemini]) if (l.root) l.root.visible = false;
        return w;
      } catch (e) { console.error("Dart Wedge failed to start; keeping the landers", e); return null; }
    })();
    const lander = wedge ? {
      get st() { return wedge.st; }, get root() { return wedge.root; }, both: [wedge],
      // the lobby treats "flying" as "has the camera"; for the Dart Wedge that's whenever you're aboard
      pose: (t, dt) => { wedge.pose(t, dt); wedge.st.flying = wedge.st.seated; },
      ladder: () => wedge.ladder(), label: () => wedge.label(),
      hud: (show) => wedge.hud(show), board: () => wedge.board(),
      summonAndBoard: () => wedge.summonAndBoard?.(), engage() {},
      drive: (dt, input) => wedge.drive(dt, input), view: () => wedge.view(),
      toggleSeat: null, sitDown() {}, standUp() {}, onKey: (code) => wedge.onKey?.(code), isWedge: true,
    } : (() => {
      const both = [landerOurs, landerGemini]; let cur = landerOurs;
      const busy = (l) => l.st.flying || l.st.climb > 0;
      const pick = () => {
        if (busy(cur)) return;
        const other = cur === landerOurs ? landerGemini : landerOurs;
        if (busy(other)) { cur.st.near = false; cur = other; return; }
        const d = (l) => { const p = l.ladder(); return Math.hypot(me.x - p.x, me.z - p.z); };
        if (d(other) < d(cur)) { cur.st.near = false; cur = other; }
      };
      return {
        get st() { return cur.st; }, get root() { return cur.root; }, both,
        pose(t, dt) { for (const l of both) l.pose(t, dt); pick(); },
        ladder: () => cur.ladder(), label: () => cur.label(),
        hud: (show) => { for (const l of both) l.hud(l === cur && show); },
        board: () => cur.board(), engage: (mode) => cur.engage(mode),
        drive: (dt, input) => cur.drive(dt, input), view: () => cur.view(),
        get toggleSeat() { return cur.toggleSeat; },
        sitDown: () => cur.sitDown?.(), standUp: () => cur.standUp?.(),
      };
    })();

    // Floor covers the Floating Gallery Island, Sky City, and the Ground World 17.8 km below!
    function floor(x, z, y = 0) {
      const groundBelow = TER.height(x, z) + GROUND_Y;
      const onIsl = ISLAND && (inBuilding(x, z) || onDeck(x, z) || TER.islandDist(x, z) > -2);
      const islTop = inBuilding(x, z) || onDeck(x, z) ? 0 : onIsl ? TER.islandHeight(x, z) : -Infinity;
      // Stay solidly on the floating island whenever above its underside (never drop through on slopes)
      const base = ISLAND ? (onIsl && y > -120 ? islTop : groundBelow) : (inBuilding(x, z) || onDeck(x, z) ? 0 : TER.height(x, z));
      let best = base <= y + 0.7 ? base : -Infinity;
      for (const s of SURF) { const h = s(x, z); if (h !== null && h > best && h <= y + 0.7) best = h; }
      if (torus) { const th = torus.floor(x, z, y); if (th !== null && th > best && th <= y + 2.5) best = th; }
      return best === -Infinity ? base : best;
    }
    const barriers = () => doors.filter((door) => !regions[door.room].loaded || (door.slot.main && MAIN_DOOR.open < 0.6)).map((door) => {
      const p0 = door.center.clone().addScaledVector(door.tangent, -door.half - 0.1), p1 = door.center.clone().addScaledVector(door.tangent, door.half + 0.1);
      return [p0.x, p0.z, p1.x, p1.z];
    });

    // ---------- Each frame ----------
    const look = { zen: new THREE.Color(), hor: new THREE.Color(), gnd: new THREE.Color() };
    const cloudAmb = new THREE.Color(), cloudMoon = new THREE.Color(), grey = new THREE.Color();
    const fogTarget = new THREE.Color(), corFogCol = new THREE.Color(), lightDirV = new THREE.Vector3();
    const lastSunDir = new THREE.Vector3(9, 9, 9), lastShadowTgt = new THREE.Vector3(1e9, 1e9, 1e9);
    let lastShadowMs = -1e9, shadowDirty = true;
    let todNow = WX.state.tod;
    const cloudOff = WX.skyU.cloudOff.value;
    const weatherGrey = (c, cover, dark) => { const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; grey.setRGB(l, l * 1.02, l * 1.08); c.lerp(grey, cover * 0.8).multiplyScalar(1 - dark * 0.55); return c; };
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

    const update = (t, dt, { cor, here: isHere }) => {
      WX.U.time.value = t;
      WX.tick(dt);
      const alt = Math.max(0, camera.position.y + ALT_OFF); // true altitude above planet!
      const weatherHere = 1 - smooth(alt, 2200, 5200);
      const hiK = smooth(alt, 2500, 16000);
      WX.U.alt.value = alt;
      WX.skyU.weatherHere.value = weatherHere;

      const want = WX.WEATHERS[WX.state.weather];
      let kw = 1 - Math.exp(-dt / 5);
      if (WX.jump) { kw = 1; todNow = WX.state.tod; WX.jump = false; }
      for (const key of Object.keys(WX.now)) WX.now[key] = lerp(WX.now[key], want[key], kw);
      const N = WX.now;
      let dtod = WX.state.tod - todNow;
      if (dtod > 12) dtod -= 24; if (dtod < -12) dtod += 24;
      const nextTod = todNow + dtod * Math.min(1, dt * 1.2);
      if (nextTod >= 24) WX.state.day = (WX.state.day | 0) + 1; else if (nextTod < 0) WX.state.day = (WX.state.day | 0) - 1; // round 23 moon calendar
      todNow = ((nextTod % 24) + 24) % 24;
      const sd = WX.sunAt(todNow), e = sd.y, L = WX.lookAt(e);
      // round 23: the real moon (moves with the stars, has phases); moonlight is 0 when it is down = no phantom glints
      const moon = WX.moonState(todNow, WX.state.day);
      const moonUp = smooth(moon.dir.y + Math.sqrt(Math.max(alt, 0) * 2 / 6371000), -0.02, 0.04);
      const moonAltF = smooth(moon.dir.y, 0.0, 0.25);
      const coverHere = N.cover * weatherHere, darkHere = N.dark * weatherHere, rainHere = N.rain * weatherHere;
      look.zen.copy(L.zen); look.hor.copy(L.hor); look.gnd.copy(L.gnd);
      weatherGrey(look.zen, coverHere, darkHere); weatherGrey(look.hor, coverHere, darkHere); weatherGrey(look.gnd, coverHere * 0.5, darkHere * 0.6);
      const night = smooth(-e, -0.02, 0.22);
      const moonVis = moonUp * smooth(-e, -0.22, 0.04);
      const moonLightK = moon.illum * moonAltF * Math.max(0.08, 1 - coverHere * 0.88);
      const S = WX.skyU;
      S.sunDir.value.copy(sd); S.zen.value.copy(look.zen); S.hor.value.copy(look.hor); S.gnd.value.copy(look.gnd); S.sunCol.value.copy(L.sun);
      S.sunVis.value = smooth(e, -0.04, 0.02); S.moonVis.value = moonVis; S.moonIllum.value = moon.illum; S.stars.value = L.stars; S.aurora.value = 0;
      celestialMatrix(todNow, S.celMat.value); // the stars turn with the time of day (round 22)
      rainMem = Math.max(rainMem * Math.exp(-dt / 55), rainHere);
      S.rainbow.value = clamp(rainMem * 1.4, 0, 1) * clamp(1 - rainHere * 1.6, 0, 1) * smooth(e, 0.01, 0.08) * (1 - smooth(coverHere, 0.45, 0.85)) * weatherHere;
      S.hue.value = Math.sin(t * 0.021) * 0.9 + Math.sin(t * 0.0083) * 0.6; S.cover.value = N.cover; S.dark.value = N.dark;

      const hiCloudK = smooth(alt, 5400, 7400);
      const takramFade = 1 - smooth(alt, 4800, 7400);
      if (Q.shadow >= 2048) CLOUDS.load();
      CLOUDS.setSun(sd);
      cloudAmb.copy(look.hor).lerp(look.zen, 0.5).multiplyScalar(0.5 * night).add(cloudMoon.setRGB(0.05, 0.06, 0.09).multiplyScalar(moonVis * moon.illum * moonAltF * (1 - N.cover * 0.4)));
      const cloudCov = 0.26 + 0.46 * N.cover;
      const cloudGain = CLOUDS_GAIN * (1 - N.dark * 0.7);
      CLOUDS.tune(cloudCov, cloudGain, cloudAmb, takramFade);
      S.sheet.value = CLOUDS.ready && Q.shadow >= 2048 ? 0 : 1;
      cloudOff.x += WX.U.windDir.value.x * dt * (0.004 + N.wind * 0.03); cloudOff.y += WX.U.windDir.value.y * dt * (0.004 + N.wind * 0.03);
      const wSpd = 55 + N.wind * 115;
      earthU.uWindOff.value.x += WX.U.windDir.value.x * dt * wSpd;
      earthU.uWindOff.value.y += WX.U.windDir.value.y * dt * wSpd;
      WX.U.night.value = night; WX.U.glow.value = night * (1 - darkHere * 0.3);
      WX.U.cityHour.value = todNow; // round 23: window lights follow the clock

      const hr = todNow, dawn = Math.exp(-(((hr - 6.6) / 1.9) ** 2)), dusk = Math.exp(-(((hr - 20.5) / 2.2) ** 2)) * 0.35;
      mist.u.amount.value = clamp(0.12 + dawn * 0.95 + dusk + night * 0.25 + N.rain * 0.45 + N.cover * 0.2, 0, 1.3) * (1 - smooth(alt, 4000, 10000));
      mist.group.visible = mist.u.amount.value > 0.01;
      mist.u.col.value.copy(hemi.color).multiplyScalar(0.55 + hemi.intensity * 0.45).lerp(sun.color, 0.18 * smooth(e, -0.03, 0.15));
      birds.u.amount.value = smooth(e, -0.02, 0.12) * (1 - N.storm) * (1 - N.rain * 0.6) * weatherHere; birds.mesh.visible = birds.u.amount.value > 0.01;
      flutter.u.amount.value = smooth(e, 0.03, 0.18) * (1 - N.rain) * (1 - N.storm) * (1 - clamp(N.wind - 0.4, 0, 1)) * weatherHere; flutter.mesh.visible = flutter.u.amount.value > 0.01;
      garden.update(skyCity.near || alt > 2000);
      WX.U.wind.value = N.wind;
      WX.U.gust.value = Math.min(1, Math.max(0, Math.sin(t * 0.31) * Math.sin(t * 0.17 + 1.3) + Math.sin(t * 0.73 + 2) * 0.35) * (0.4 + N.wind));

      const cut = 1 - coverHere * 0.82 - darkHere * 0.1;
      if (e > -0.035) {
        sun.position.copy(CENTER).addScaledVector(sd, 300);
        sun.color.copy(L.sun).lerp(tmpC.setRGB(1, 0.99, 0.96), hiK * 0.45 * smooth(e, 0.0, 0.15));
        sun.intensity = L.sunI * Math.max(0.04, cut) * smooth(e, -0.035, 0.03) * (1 + hiK * 0.15);
      } else {
        sun.position.copy(CENTER).addScaledVector(moon.dir, 300);
        sun.color.set(0xcad8f4); sun.intensity = 0.42 * moonLightK * smooth(-e, 0.035, 0.12);
      }
      shaftU.uL.value.copy(sun.position).sub(CENTER).normalize();
      const beamK = shaftU.uL.value.y > 0.08 ? Math.min(0.03, sun.intensity * (e > -0.035 ? 0.006 : 0.007)) * smooth(shaftU.uL.value.y, 0.08, 0.2) : 0;
      shaftU.uC.value.copy(sun.color).multiplyScalar(beamK); shaftU.uM.value = e > -0.035 ? 0.7 : 0.6;
      const nearHall = Math.abs(camera.position.y) < 35 && Math.abs(camera.position.x) < 42 && camera.position.z > -32 && camera.position.z < LEN + 32;
      shaft.visible = motes.visible = beamK > 0.002 && nearHall;
      hemi.color.copy(L.hemiS); weatherGrey(hemi.color, coverHere * 0.8, darkHere * 0.5);
      hemi.color.lerp(tmpC.setRGB(0.28, 0.42, 0.75), hiK * 0.35 * (1 - night));
      hemi.color.lerp(tmpC.setRGB(0.68, 0.76, 0.92), night * moonLightK * 0.65);
      hemi.groundColor.copy(L.hemiG).lerp(tmpC.setRGB(0.45, 0.58, 0.78), hiK * 0.55 * (1 - night));
      hemi.groundColor.lerp(tmpC.setRGB(0.14, 0.17, 0.24), night * moonLightK * 0.5);
      hemi.intensity = L.hemiI * (1 - darkHere * 0.12) + night * moonLightK * 0.14 + darkHere * 0.25 * (1 - night * 0.85);
      scene.userData.exposure = L.exp * (1 + darkHere * 0.22 * (1 - night * 0.6));

      fogBase.copy(look.hor).lerp(look.zen, 0.25).multiplyScalar(1 - 0.5 * darkHere);
      const fogD = 0.00019 * lerp(1, N.fog, weatherHere) * Math.exp(-alt / 7500);
      if (cor?.room) fogTarget.copy(fogBase).lerp(corFogCol.set(ROOMS[cor.room].fogColor ?? 0x0a0a0a), smooth(cor.progress, 0, 1) * 0.8);
      else fogTarget.copy(fogBase);
      scene.fog.color.lerp(fogTarget, Math.min(1, dt * 3));
      scene.fog.density = lerp(scene.fog.density, cor?.room ? 0.012 + cor.progress * 0.02 : fogD, Math.min(1, dt * 3));

      earthU.uSunDir.value.copy(sd);
      earthU.uSunCol.value.copy(L.sun).lerp(tmpC.setRGB(1, 0.98, 0.94), 0.28 * smooth(e, 0.02, 0.2)).multiplyScalar(smooth(e, -0.075, 0.06) * 2.15);
      earthU.uHemiCol.value.copy(L.hemiS).multiplyScalar(0.22 + 0.36 * smooth(e, -0.10, 0.16));
      earthU.uFogCol.value.copy(fogBase);
      earthU.uNight.value = night;
      earthU.uMoonVis.value = moonVis;
      earthU.uWeatherHere.value = weatherHere;
      earthU.uCloudCov.value = clamp(0.28 + 0.62 * N.cover, 0.26, 0.92);
      earthU.uCloudDeckK.value = hiCloudK;
      earthU.uDark.value = N.dark;
      cloudDeck.visible = hiCloudK > 0.004;
      cloudDeck.userData.renderOffscreen?.();
      groundDetail.visible = alt < 6500;
      horizon.visible = alt < 6200;

      skyLight.color.copy(look.zen).lerp(look.hor, 0.4);
      skyLight.intensity = (2.6 * smooth(e, -0.05, 0.25) + 1.4 * moonVis) * (1 - darkHere * 0.5);
      const lampK = Math.max(night, darkHere * 0.6, smooth(-e, -0.12, 0.05) * 0.8);
      const you = R.player;
      lamps.forEach((l, k) => { l.intensity = 7 * lampK; l.position.set(k < 2 ? -2.5 : 2.5, H - 1.4, clamp(Math.round(you.z / 7) * 7 + (k % 2 ? 4 : -3), 2, LEN - 2)); });
      poolMat.opacity = 0.08 + 0.32 * lampK; stripMat.color.setRGB(1, 0.72, 0.47).multiplyScalar(0.06 + 1.6 * lampK); washMat.opacity = 0.55 * lampK;
      fire.update(t, lampK, clamp(rainHere, 0, 1));
      dock.update(t, lampK, N.wind);
      dragon.update(t, dt, lampK);
      cityHaze?.update(t, sd, L.sun, look.hor, lampK);
      islandFx?.update(t);
      lander.pose(t, dt);
      car.update(t, dt, here === R.reg);
      {
        const ls = lander.st, atLadder = lander.ladder(), was = ls.near;
        ls.near = !ls.flying && here === R.reg && Math.hypot(me.x - atLadder.x, me.z - atLadder.z) < 4.2 && Math.abs(me.y - ls.pos.y) < 3.0;
        if (ls.near && !was) toast(lander.isWedge ? "Dart Wedge" : "Lander", lander.isWedge ? (TOUCH ? "Tap Board Dart Wedge" : "Press F to board · J anywhere to summon") : (TOUCH ? "Tap Climb in" : "Press F to climb the ladder in"));
        const label = ls.flying || ls.near ? lander.label() : car.label;
        if (here === R.reg && (roomActionBtn.hidden !== !label || (label && roomActionBtn.textContent !== label))) { roomActionBtn.hidden = !label; if (label) roomActionBtn.textContent = label; }
        lander.hud(ls.flying && ls.climb <= 0 && ls.seated && here === R.reg && (lander.isWedge || ls.view === 1));
        const onPad = ls.flying && ls.grounded && Math.hypot(ls.pos.x - PAD.x, ls.pos.z - PAD.z) < PAD.half + 2 && Math.abs(ls.pos.y - PAD.y) < 3;
        if (onPad && !ls.welcomed) { ls.welcomed = true; toast("Sky City", "Welcome. F to climb out; the bridge leads through the Gate, the red car is parked at the foot of the ramp"); }
        if (!onPad && Math.hypot(ls.pos.x - PAD.x, ls.pos.z - PAD.z) > 400) ls.welcomed = false;
        const padD = Math.hypot(ls.pos.x - PAD.x, ls.pos.y - PAD.y, ls.pos.z - PAD.z);
        PAD.approach(ls.flying ? Math.max(0, Math.min(1, (650 - padD) / 450)) : 0, onPad);
      }
      lightDirV.copy(sun.position).sub(CENTER).normalize();
      if (!TORUS_ONLY) skyCity.update(t, lampK, lightDirV);
      torus?.update(t, dt, lampK, lightDirV);
      updateWaypoints(t, lampK, !!isHere && running && !menuOpen);

      if (Q.shadow) {
        const inCity = skyCity.near || !!torus?.near;
        if (inCity !== sunCity) {
          sunCity = inCity;
          const s = inCity ? (Q.ultra ? 520 : 380) : (Q.ultra ? 92 : 64);
          Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: inCity ? 3600 : 520 });
          sun.shadow.camera.updateProjectionMatrix();
          sun.shadow.normalBias = inCity ? 0.32 : 0.045; sun.shadow.bias = inCity ? -0.0004 : -0.0003;
          if (!inCity) sun.target.position.copy(CENTER);
          shadowDirty = true;
        }
        if (inCity) {
          const p = camera.position, ty = torus?.near ? p.y : Math.min(p.y, skyCity.C.y + 60);
          sun.target.position.set(Math.round(p.x / 8) * 8, Math.round(ty / 8) * 8, Math.round(p.z / 8) * 8);
          sun.position.copy(sun.target.position).addScaledVector(lightDirV, 1800);
        }
        if (lastSunDir.distanceToSquared(lightDirV) > 4e-6 || lastShadowTgt.distanceToSquared(sun.target.position) > 0.25) {
          lastSunDir.copy(lightDirV);
          lastShadowTgt.copy(sun.target.position);
          shadowDirty = true;
        }
      }
      rillNormal.offset.y -= dt * 0.02; rillGlow.offset.y -= dt * 0.035;
      rillMat.emissiveIntensity = 0.5 * WX.U.glow.value + 0.04 * lampK;
      slotMat.emissiveIntensity = 1.4 * lampK; lanternMat.opacity = 0.16 * lampK;
      for (const b of glowBits) b.visible = lampK > 0.01;

      const windV = WX.U.windDir.value, push = N.wind * 6 + WX.U.gust.value * 4 * N.wind;
      rain.u.cam.value.copy(camera.position); rain.u.wind.value.set(windV.x * push, windV.y * push); rain.u.amount.value = rainHere * 0.75;
      rain.u.col.value.copy(look.hor).lerp(look.zen, 0.3).multiplyScalar(1.1).addScalar(0.1 + night * 0.03); rain.mesh.visible = rainHere > 0.01;
      eaves.u.amount.value += (clamp(rainHere * 1.1, 0, 1) - eaves.u.amount.value) * Math.min(1, dt * (rainHere > eaves.u.amount.value ? 0.25 : 0.08));
      eaves.u.col.value.copy(rain.u.col.value); eaves.mesh.visible = eaves.u.amount.value > 0.01 && alt < 1000;
      debris.u.cam.value.copy(camera.position); debris.u.wind.value.set(windV.x * push, windV.y * push); debris.u.amount.value = smooth(N.wind, 0.55, 1) * 0.9 * weatherHere;
      debris.u.light.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.6).add(tmpC.copy(sun.color).multiplyScalar(sun.intensity * 0.25)).addScalar(WX.U.flash.value * 1.5);
      debris.mesh.visible = debris.u.amount.value > 0.01;
      if (rainHere > 0.005 || splashes.visible) {
        const cp = camera.position; let shown = 0;
        for (let i = 0; i < SPL; i++) {
          const sp = spl[i]; sp.age += dt;
          if (sp.age > sp.life) { sp.age = 0; sp.y = -999; if (rainHere > 0.005 && Math.random() < rainHere) { const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 13, x = cp.x + Math.cos(a) * rr, z = cp.z + Math.sin(a) * rr, y = floor(x, z); if (!roofed(x, y + 0.5, z)) { sp.x = x; sp.y = y + 0.03; sp.z = z; } } }
          const k = sp.age / sp.life; sv.set(sp.x, sp.y, sp.z); const sc = 0.02 + k * 0.12;
          sm4.compose(sv, sq, sp.y < -900 ? ss.set(0, 0, 0) : ss.set(sc, 1, sc)); splashes.setMatrixAt(i, sm4); splashes.setColorAt(i, tmpC.setScalar((1 - k) * (1 - k)));
          if (sp.y > -900) shown++;
        }
        splashes.instanceMatrix.needsUpdate = true; splashes.instanceColor.needsUpdate = true; splashes.visible = shown > 0;
      }
      splashMat.color.copy(look.hor).multiplyScalar(0.55).addScalar(0.05);
      hemi.intensity += lightning.update(t, N.storm * weatherHere) * 1.6;
      const wet = clamp(rainHere, 0, 1);
      landMat.color.setScalar(1 - wet * 0.28); M.water.roughness = 0.06 + wet * 0.3; WX.U.wet.value = wet;
      WX.U.skyLight.value.copy(look.hor).lerp(look.zen, 0.3).multiplyScalar(0.8).addScalar(0.04 + WX.U.flash.value * 0.8);
      for (const m of wetMats) m.roughness = lerp(m.userData.dryRough, 0.18, wet * 0.85);
      M.glass.opacity = 0.16 + night * 0.08;

      const key = `${todNow.toFixed(2)}|${WX.state.day}|${N.cover.toFixed(2)}|${N.dark.toFixed(2)}|${Math.round(alt / 1500)}`;
      if (key !== envKey && t - envAt > 0.5) {
        envKey = key; envAt = t;
        const rt = pmrem.fromScene(envScene, 0, 0.1, 1000);
        scene.environment = rt.texture; scene.environmentIntensity = (L.env + night * moonLightK * 0.12) * (1 - darkHere * 0.4);
        envRT?.dispose(); envRT = rt;
      }
      sky.position.copy(camera.position).setY(2 * (TER.LAKE + GROUND_Y) - camera.position.y);
      reflect();
      sky.position.copy(camera.position);
      WX.U.you.value.set(camera.position.x, camera.position.y, camera.position.z);
      for (const leak of leaks) {
        let k = 1;
        if (leak.style === "flicker") k = 0.75 + 0.25 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1));
        if (leak.style === "ripple") k = 0.85 + 0.15 * Math.sin(t * 2.3) * Math.sin(t * 1.3);
        if (leak.style === "bands") k = 0.6 + 0.4 * Math.max(0, Math.sin(t * 4.5)) ** 4;
        if (leak.style === "sun") k = 0.95 + 0.05 * Math.sin(t * 0.7);
        leak.spill.material.color.copy(leak.base).multiplyScalar(k); leak.light.intensity = leak.power * k;
      }
    };

    return {
      walls, blockers, barriers, floor, wallTop: 3.6, wallBottom: -2.5,
      outdoors: api_outdoors, lightning, refl, fire: FIRE, lander, pad: PAD, city: skyCity.C, torus, waypoints: WAYPOINTS,
      shadowDue(now) {
        if (!Q.shadow) return false;
        const movingDynamic = lander.st.flying || lander.st.climb > 0 || car.st.driving || (MAIN_DOOR.open > 0.01 && MAIN_DOOR.open < 0.99);
        const interval = movingDynamic ? (Q.ultra ? 32 : 50) : (Q.ultra ? 260 : 420);
        if (shadowDirty || now - lastShadowMs >= interval) {
          shadowDirty = false;
          lastShadowMs = now;
          return true;
        }
        return false;
      },
      dispose() {
        cloudDeck.userData.dispose?.();
        refl.rt.dispose();
        envRT?.dispose();
        pmrem.dispose();
        wpHud.remove();
      },
      post: {
        on: () => Q.shadow >= 2048,
        tune(p) {
          const nearHab = skyCity.near || !!torus?.near;
          p.bloom.enabled = nearHab;
          const aoQ = new URLSearchParams(location.search);
          p.ao.enabled = nearHab && aoQ.get("ao") !== "0" && (Q.ultra || aoQ.get("ao") === "1");
          const n = skyCity.C.cityU.uNight.value;
          p.bloom.strength = 0.12 + 0.55 * n; p.bloom.radius = 0.55; p.bloom.threshold = 1.1 - 0.2 * n;
          if (!p.tuned) {
            p.tuned = true;
            // (12-10) radius was 24 m: it smeared big grainy dark halos round every person and tree.
            // 3 m = a small clean contact shade. ?aor=N tests another radius, ?ao=0 turns it off.
            if (aoQ.get("aor")) {
              const r = +aoQ.get("aor");
              p.ao.updateGtaoMaterial({ radius: r, distanceExponent: 2, thickness: r, scale: 2, distanceFallOff: 1, samples: 12 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
            } else if (Q.ultra) {
              p.ao.updateGtaoMaterial({ radius: 3, distanceExponent: 2, thickness: 3, scale: 2, distanceFallOff: 1, samples: 12 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
            } else {
              p.ao.updateGtaoMaterial({ radius: 3, distanceExponent: 2, thickness: 3, scale: 2, distanceFallOff: 1, samples: 8 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 8 });
            }
          }
          p.ao.blendIntensity = 0.85;
        },
      },
      cityStart: PAD.start,
      torusStart: torus?.spawn ?? null,
      update,
      action: { label: "Climb in", run: () => (car.st.driving || car.st.near ? car.board() : lander.board()) },
      onKey(code) {
        if (code === "KeyF") { if (car.st.driving || car.st.near) car.board(); else lander.board(); }
        if (code === "KeyJ" && lander.summonAndBoard && !car.st.driving) lander.summonAndBoard();
        if (code === "KeyV" && car.st.driving) car.st.view = 1 - car.st.view;
        if (code === "KeyR" && car.st.driving) car.reset(false);
        if (lander.isWedge) { if (lander.st.seated && !car.st.driving) lander.onKey(code); }   // V view, R reset, Z assist
        else if (code === "KeyV" && lander.st.flying && lander.st.seated) lander.st.view = 1 - lander.st.view;
        if (code === "KeyC" && lander.st.flying && lander.st.climb <= 0) lander.engage("cruise");
        if (code === "KeyP" && lander.st.flying && lander.st.climb <= 0) lander.engage("auto");
        if (code === "KeyX" && lander.st.flying && lander.toggleSeat) lander.toggleSeat();
        if (code === "KeyH" && torus && !lander.st.flying && !car.st.driving) torus.toggleSpaceMode();
        if (code === "KeyM") { wpOn = !wpOn; toast(wpOn ? "Waypoints on" : "Waypoints hidden", "M toggles markers · N cycles autopilot target"); }
        if (code === "KeyN") {
          wpIdx = (wpIdx + 1) % WAYPOINTS.length;
          const wp = WAYPOINTS[wpIdx];
          if (lander.st.ap === "auto") lander.st.target = wp;
          toast(`Destination: ${wp.name}`, "Press P aboard the lander to fly there · N to cycle");
        }
      },
      onFire() { if (TOUCH && lander.st.flying && lander.st.seated && lander.st.climb <= 0) lander.st.view = 1 - lander.st.view; },
      drive: (dt, input) => lander.drive(dt, input) || car.drive(dt, input) || (torus ? torus.drive(dt, input) : false),
      view: () => (lander.st.flying || lander.st.climb > 0 ? lander.view() : car.st.driving ? car.view() : torus ? torus.view() : null),
      car,
    };
  },
  sound(A, R, api) {
    const tone = A.filter("lowpass", 220, 0.5), toneG = A.gain(0.04); A.hiss().connect(tone).connect(toneG).connect(A.bus);
    const windF = A.filter("lowpass", 400, 0.8), windB = A.filter("highpass", 60, 0.5), windG = A.gain(0); A.hiss().connect(windB).connect(windF).connect(windG).connect(A.bus);
    const rainHi = A.filter("bandpass", 3200, 0.45), rainHiG = A.gain(0); A.hiss().connect(rainHi).connect(rainHiG).connect(A.bus);
    const rainLo = A.filter("lowpass", 650, 0.7), rainLoG = A.gain(0); A.hiss().connect(rainLo).connect(rainLoG).connect(A.bus);
    const fallF = A.filter("bandpass", 950, 0.5), fallG = A.gain(0); A.hiss().connect(fallF).connect(fallG).connect(A.bus);
    let outK = 0;
    const ctx = A.ctx, echo = ctx.createDelay(1.0); echo.delayTime.value = 0.41;
    const echoFb = A.gain(0.36), echoF = A.filter("lowpass", 2200, 0.7); echo.connect(echoF).connect(echoFb).connect(echo);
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
      const o = ctx.createOscillator(); o.frequency.value = 4250 + i * 260; const g = ctx.createGain(); g.gain.value = 0;
      const panner = ctx.createStereoPanner(); panner.pan.value = pan; o.connect(g).connect(panner).connect(A.bus); o.start();
      return { g, next: 0, rate: 0.85 + i * 0.31 };
    });
    let nextChime = 0;
    const roarF = A.filter("lowpass", 520, 0.6), roarG = A.gain(0); A.hiss().connect(roarF).connect(roarG).connect(A.bus);
    const popBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.06), ctx.sampleRate);
    { const d = popBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.18)); }
    const pop = (when, vol) => {
      const src = ctx.createBufferSource(); src.buffer = popBuf; src.playbackRate.value = 0.6 + Math.random() * 1.2;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1400 + Math.random() * 3200; f.Q.value = 0.9;
      const g = ctx.createGain(); g.gain.value = vol; src.connect(f).connect(g).connect(A.bus); src.start(when);
    };
    let waveR = 0;
    function thunder(dist, k) {
      const t0 = ctx.currentTime + dist / 343, vol = Math.min(1.3, 520 / dist + 0.18) * (0.6 + 0.4 * k);
      const make = (type, f) => { const src = ctx.createBufferSource(); src.buffer = audio.noise; src.loop = true; const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0; src.connect(flt).connect(g).connect(A.bus); return { src, flt, g }; };
      const rumble = make("lowpass", dist < 900 ? 700 : 260), sub = make("lowpass", 70), g = rumble.g.gain;
      g.setValueAtTime(0, t0);
      if (dist < 900) { g.linearRampToValueAtTime(vol, t0 + 0.025); g.exponentialRampToValueAtTime(vol * 0.3, t0 + 0.45); } else g.linearRampToValueAtTime(vol * 0.55, t0 + 0.5);
      let tt = t0 + 0.5; for (let i = 0; i < 5; i++) { g.linearRampToValueAtTime(vol * (0.2 + Math.random() * 0.4) * Math.exp(-i * 0.3), tt + 0.25 + Math.random() * 0.5); tt += 0.5 + Math.random() * 0.9; }
      g.exponentialRampToValueAtTime(0.0008, tt + 2.5);
      rumble.flt.frequency.setValueAtTime(rumble.flt.frequency.value, t0); rumble.flt.frequency.exponentialRampToValueAtTime(120, tt + 2);
      sub.g.gain.setValueAtTime(0, t0); sub.g.gain.linearRampToValueAtTime(vol * 1.6, t0 + 0.3); sub.g.gain.exponentialRampToValueAtTime(0.0008, tt + 2.5);
      for (const n of [rumble, sub]) { n.src.start(t0, Math.random() * 1.5); n.src.stop(tt + 3); }
    }
    return {
      thunder,
      update(t, dt) {
        const out = api?.outdoors?.() ? 1 : 0; outK += (out - outK) * Math.min(1, dt * 2);
        const lowAir = 1 - smooth(WX.U.alt.value, 1800, 4800), w = WX.U.wind.value, g = WX.U.gust.value, now = A.ctx.currentTime;
        windG.gain.setTargetAtTime((0.025 + w * 0.22 + g * 0.16) * (0.2 + outK * 0.8) * (0.2 + 0.8 * lowAir), now, 0.3);
        windF.frequency.setTargetAtTime((260 + w * 700 + g * 700) * (0.5 + outK * 0.5), now, 0.3);
  // ---- (Claude: Gemini's reply was cut off here; the rest is the previous 30-lobby.js ending) ----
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
        // (Claude 12-09, Steven: "these chimes are annoying") random wind chimes + glow-wave chord muted; wind stays
        if (false && now > nextChime && gk > 0.05) { ping(PENTA[Math.floor(Math.random() * PENTA.length)], now + 0.02, 0.022 * gk); nextChime = now + 2.2 + Math.random() * 5.5; }
        const tt = WX.U.time.value, r = (tt * 9) % 150, you = R.player, dHall = Math.hypot(you.x, you.z - 24);
        if (r < waveR) waveR = 0;
        if (false && waveR <= dHall && r > dHall && gk > 0.05) [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => ping(f, now + 0.02 + i * 0.07, 0.018 * gk, 4));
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
