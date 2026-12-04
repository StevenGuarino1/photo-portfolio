// Gemini's lander (Mk II, from Gemini), bundled from its TypeScript with esbuild.
// Source: textures.ts, landerAudio.ts, buildLanderMesh.ts, flightSim.ts (scratch copies).
// Exposes GeminiLander.{buildLanderMesh, LANDER_DIM, LanderFlightSim, LanderAudio, hash2D}.
const GeminiLander = (() => {
// src/buildLanderMesh.ts

// src/textures.ts
function hash2D(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
function makeCanvasTexture(width, height, draw, opts = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts.repeat !== false) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.anisotropy = 4;
  return tex;
}
function createGlowTexture() {
  return makeCanvasTexture(
    128,
    128,
    (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.28, "rgba(255,255,255,0.55)");
      gr.addColorStop(0.65, "rgba(255,255,255,0.14)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    },
    { repeat: false }
  );
}
function createFlameTexture() {
  return makeCanvasTexture(
    16,
    128,
    (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(0.42, "rgba(255,255,255,0.32)");
      gr.addColorStop(0.82, "rgba(255,255,255,0.85)");
      gr.addColorStop(1, "rgba(255,255,255,1)");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    },
    { repeat: false }
  );
}
function createPaddedLinerTexture() {
  const tex = makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#8a867c";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        const x = i * 128;
        const y = j * 128;
        const gr = g.createRadialGradient(x + 64, y + 64, 10, x + 64, y + 64, 84);
        gr.addColorStop(0, "#a39e93");
        gr.addColorStop(1, "#726e65");
        g.fillStyle = gr;
        g.fillRect(x + 3, y + 3, 122, 122);
      }
    }
    g.fillStyle = "#47443d";
    for (let i = 0; i <= 2; i++) {
      g.fillRect(i * 128 - 2, 0, 4, h);
      g.fillRect(0, i * 128 - 2, w, 4);
    }
    g.fillStyle = "#cfc8b8";
    for (let i = 0; i < 16; i++) {
      g.beginPath();
      g.arc(i % 4 * 64 + 9, Math.floor(i / 4) * 64 + 9, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  });
  tex.repeat.set(16, 4);
  return tex;
}
function createDeckFloorTexture() {
  const tex = makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#3b3d40";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2d2f32";
    g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      g.beginPath();
      g.moveTo(i * 64, 0);
      g.lineTo(i * 64, h);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * 64);
      g.lineTo(w, i * 64);
      g.stroke();
    }
    g.fillStyle = "#4b4e52";
    for (let x = 16; x < w; x += 32) {
      for (let y = 16; y < h; y += 32) {
        g.fillRect(x - 4, y - 1.5, 8, 3);
        g.fillRect(x - 1.5, y - 4, 3, 8);
      }
    }
  });
  tex.repeat.set(5, 8);
  return tex;
}
function createGalleryPrintTexture() {
  return makeCanvasTexture(
    256,
    180,
    (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h * 0.65);
      sky.addColorStop(0, "#2a4d6e");
      sky.addColorStop(0.6, "#87a8bf");
      sky.addColorStop(1, "#e8c49a");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#485d6e";
      g.beginPath();
      g.moveTo(0, h * 0.65);
      g.lineTo(42, h * 0.42);
      g.lineTo(88, h * 0.56);
      g.lineTo(148, h * 0.34);
      g.lineTo(205, h * 0.52);
      g.lineTo(w, h * 0.44);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.closePath();
      g.fill();
      g.fillStyle = "#2d3b38";
      g.fillRect(0, h * 0.68, w, h * 0.32);
      g.fillStyle = "#6b8da3";
      g.fillRect(46, h * 0.72, 160, 18);
      g.strokeStyle = "rgba(255,244,220,0.65)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(62, 40, 14, Math.PI, 0);
      g.stroke();
    },
    { repeat: false }
  );
}

// src/buildLanderMesh.ts
var LANDER_DIM = {
  /** Ground clearance from footpad sole to bottom of gold-foil lower stage (tall!) */
  B: 3.15,
  /** Main cabin floor height above ground */
  C0: 5,
  /** Forward Flight Deck drum center Z, radius, ceiling Y */
  Z1: -2.35,
  CR1: 1.95,
  C1: 7.45,
  /** Aft Observation Lounge drum center Z, radius, ceiling Y */
  Z2: 2.55,
  CR2: 2.25,
  C2: 7.6,
  /** Connecting corridor half-width and Z span */
  COR_HALF_W: 0.96,
  COR_H: 2.22,
  /** Belly hatch center in Aft Lounge floor */
  HATCH_Z: 2.15,
  HATCH_R: 0.5,
  /** Pilot seat eye position (local ship coords) */
  SEAT_EYE: new THREE.Vector3(0, 6.38, -2.18),
  /** Standing eye height inside cabin */
  WALK_EYE_Y: 6.62,
  /** Ladder bottom local point on ground */
  LADDER_Z: 2.42
};
var FWD_WINDOWS = [
  { th: 0, y: LANDER_DIM.C0 + 1.3, r: 0.92 },
  // Big panoramic bowed front window
  { th: 1.24, y: LANDER_DIM.C0 + 1.4, r: 0.42 },
  // Starboard cockpit porthole
  { th: -1.24, y: LANDER_DIM.C0 + 1.4, r: 0.42 }
  // Port cockpit porthole
];
var AFT_WINDOWS = [
  { th: Math.PI, y: LANDER_DIM.C0 + 1.34, r: 0.98 },
  // Huge aft panoramic observation window
  { th: 1.54, y: LANDER_DIM.C0 + 1.36, r: 0.56 },
  // Starboard lounge observation window
  { th: -1.54, y: LANDER_DIM.C0 + 1.36, r: 0.56 }
  // Port lounge observation window
];
function applyDrumCutoutShader(mat, opts) {
  const pad = opts.extraPad ?? 0;
  const rCyl = opts.radius;
  const winChecks = opts.windows.map(({ th, y, r }) => {
    const rr = r + pad;
    return `{
        float da = atan(sin(a - ${th.toFixed(4)}), cos(a - ${th.toFixed(4)})) * ${rCyl.toFixed(3)};
        float dy = vCylP.y - ${y.toFixed(3)};
        if (da * da + dy * dy < ${(rr * rr).toFixed(4)}) discard;
      }`;
  }).join("\n");
  const zCond = opts.doorDirZ > 0 ? "vCylP.z > 0.35" : "vCylP.z < -0.35";
  const dHalf = opts.doorHalfW + pad * 0.5;
  const archCenterY = opts.doorTopY - dHalf * 0.48;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCylP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCylP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCylP;").replace(
      "void main() {",
      `void main() {
          float a = atan(vCylP.x, -vCylP.z);
          ${winChecks}
          if (${zCond} && abs(vCylP.x) < ${dHalf.toFixed(3)} && vCylP.y >= ${(opts.doorFloorY - 0.02).toFixed(3)}) {
            if (vCylP.y <= ${archCenterY.toFixed(3)}) discard;
            float dx = vCylP.x / ${dHalf.toFixed(3)};
            float dy = (vCylP.y - ${archCenterY.toFixed(3)}) / ${(dHalf * 0.52).toFixed(3)};
            if (dx * dx + dy * dy < 1.0) discard;
          }`
    );
  };
  mat.customProgramCacheKey = () => opts.cacheKey;
}
function applyCorridorCutoutShader(mat, cacheKey, portY, portR) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCorP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCorP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCorP;").replace(
      "void main() {",
      `void main() {
          float dy = vCorP.y - ${portY.toFixed(3)};
          float dz = vCorP.z;
          if (dy * dy + dz * dz < ${(portR * portR).toFixed(4)}) discard;`
    );
  };
  mat.customProgramCacheKey = () => cacheKey;
}
function applySkylightCutoutShader(mat, cacheKey, holeRadius) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSkyP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkyP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSkyP;").replace(
      "void main() {",
      `void main() {
          if (length(vSkyP.xz) < ${holeRadius.toFixed(3)}) discard;`
    );
  };
  mat.customProgramCacheKey = () => cacheKey;
}
function buildLanderMesh(scene, enableShadows) {
  const { B, C0, Z1, CR1, C1, Z2, CR2, C2, COR_HALF_W, COR_H, HATCH_Z, HATCH_R, LADDER_Z } = LANDER_DIM;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const disposables = [];
  const track = (item) => {
    disposables.push(item);
    return item;
  };
  const glowTex = track(createGlowTexture());
  const flameTex = track(createFlameTexture());
  const linerTex = track(createPaddedLinerTexture());
  const floorTex = track(createDeckFloorTexture());
  const printTex = track(createGalleryPrintTexture());
  const creamPlain = track(
    new THREE.MeshStandardMaterial({ color: 15130572, roughness: 0.54, metalness: 0.14, side: THREE.DoubleSide })
  );
  const creamFwd = track(creamPlain.clone());
  const creamAft = track(creamPlain.clone());
  const creamCor = track(creamPlain.clone());
  const creamDomeAft = track(creamPlain.clone());
  const creamDomeFwd = track(creamPlain.clone());
  const dark = track(new THREE.MeshStandardMaterial({ color: 2829617, roughness: 0.48, metalness: 0.62 }));
  const brass = track(new THREE.MeshStandardMaterial({ color: 12161613, roughness: 0.3, metalness: 0.86 }));
  const steel = track(new THREE.MeshStandardMaterial({ color: 10528429, roughness: 0.28, metalness: 0.82 }));
  const chrome = track(new THREE.MeshStandardMaterial({ color: 14212578, roughness: 0.16, metalness: 0.94 }));
  const tankM = track(new THREE.MeshStandardMaterial({ color: 9084041, roughness: 0.44, metalness: 0.28 }));
  const woodM = track(new THREE.MeshStandardMaterial({ color: 8016950, roughness: 0.62, metalness: 0.08 }));
  const cushionM = track(new THREE.MeshStandardMaterial({ color: 6056024, roughness: 0.88, metalness: 0.04 }));
  const foil = track(
    new THREE.MeshStandardMaterial({ color: 14197308, roughness: 0.3, metalness: 0.9, flatShading: true })
  );
  const nozM = track(
    new THREE.MeshStandardMaterial({
      color: 3882048,
      roughness: 0.44,
      metalness: 0.82,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(0)
    })
  );
  const cruiseNozM = track(
    new THREE.MeshStandardMaterial({
      color: 3422272,
      roughness: 0.38,
      metalness: 0.86,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(0)
    })
  );
  const glass = track(
    new THREE.MeshStandardMaterial({
      color: 11126738,
      roughness: 0.05,
      metalness: 0.12,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide
    })
  );
  const deckFloorM = track(
    new THREE.MeshStandardMaterial({ map: floorTex, color: 12763322, roughness: 0.72, metalness: 0.35 })
  );
  const linerBase = track(
    new THREE.MeshStandardMaterial({
      map: linerTex,
      roughness: 0.84,
      metalness: 0.06,
      side: THREE.BackSide,
      emissive: new THREE.Color(16765600),
      emissiveIntensity: 0.06
    })
  );
  const linerFwd = track(linerBase.clone());
  const linerAft = track(linerBase.clone());
  const linerCor = track(
    new THREE.MeshStandardMaterial({
      map: linerTex,
      roughness: 0.84,
      metalness: 0.06,
      side: THREE.FrontSide,
      emissive: new THREE.Color(16765600),
      emissiveIntensity: 0.06
    })
  );
  const linerCeiling = track(
    new THREE.MeshStandardMaterial({
      map: linerTex,
      roughness: 0.86,
      metalness: 0.05,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(16765600),
      emissiveIntensity: 0.06
    })
  );
  applyDrumCutoutShader(creamFwd, {
    cacheKey: "landerCreamFwd2",
    radius: CR1,
    windows: FWD_WINDOWS,
    doorDirZ: 1,
    doorHalfW: 0.82,
    doorFloorY: C0,
    doorTopY: C0 + 2.06
  });
  applyDrumCutoutShader(linerFwd, {
    cacheKey: "landerLinerFwd2",
    radius: CR1 - 0.05,
    windows: FWD_WINDOWS,
    doorDirZ: 1,
    doorHalfW: 0.82,
    doorFloorY: C0,
    doorTopY: C0 + 2.06,
    extraPad: 0.025
  });
  applyDrumCutoutShader(creamAft, {
    cacheKey: "landerCreamAft2",
    radius: CR2,
    windows: AFT_WINDOWS,
    doorDirZ: -1,
    doorHalfW: 0.82,
    doorFloorY: C0,
    doorTopY: C0 + 2.06
  });
  applyDrumCutoutShader(linerAft, {
    cacheKey: "landerLinerAft2",
    radius: CR2 - 0.05,
    windows: AFT_WINDOWS,
    doorDirZ: -1,
    doorHalfW: 0.82,
    doorFloorY: C0,
    doorTopY: C0 + 2.06,
    extraPad: 0.025
  });
  const corPortY = C0 + 1.32;
  const corPortR = 0.34;
  applyCorridorCutoutShader(creamCor, "landerCreamCor2", corPortY, corPortR);
  applyCorridorCutoutShader(linerCor, "landerLinerCor2", corPortY, corPortR + 0.02);
  applySkylightCutoutShader(creamDomeAft, "landerDomeAftSky", 0.78);
  applySkylightCutoutShader(creamDomeFwd, "landerDomeFwdSky", 0.44);
  const put = (geo, mat, x = 0, y = 0, z = 0, parent = bodyGroup, shadow = true) => {
    track(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = enableShadows && shadow;
    m.receiveShadow = enableShadows;
    parent.add(m);
    return m;
  };
  const rod = (a, b, r, mat, parent = bodyGroup, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = Math.max(1e-3, d.length());
    const geo = new THREE.CylinderGeometry(r, r, len, seg).translate(0, len / 2, 0);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return put(geo, mat, a.x, a.y, a.z, parent, true);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const dressDrumWindow = (drumCenterZ, drumR, spec, boltCount = 12) => {
    const { th, y, r } = spec;
    const d = V(Math.sin(th), 0, -Math.cos(th));
    const u = V(Math.cos(th), 0, Math.sin(th));
    const bow = r * 0.22;
    const Rs = (r * r + bow * bow) / (2 * bow);
    const ph = Math.asin(Math.min(0.999, r / Rs));
    const base = V(d.x * (drumR - 0.01), y, drumCenterZ + d.z * (drumR - 0.01));
    const capGeo = new THREE.SphereGeometry(Rs, 28, 10, 0, Math.PI * 2, 0, ph);
    const cap = put(capGeo, glass, 0, 0, 0, bodyGroup, false);
    cap.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    cap.position.copy(base).addScaledVector(d, -Rs * Math.cos(ph));
    const ring = put(new THREE.TorusGeometry(r + 0.048, 0.058, 10, 40), brass, base.x, base.y, base.z);
    ring.lookAt(base.clone().add(d));
    const boltGeo = track(new THREE.SphereGeometry(0.026, 6, 4));
    for (let i = 0; i < boltCount; i++) {
      const q = i / boltCount * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, dark);
      bolt.position.copy(base).addScaledVector(u, Math.cos(q) * (r + 0.048)).add(V(0, Math.sin(q) * (r + 0.048), 0)).addScaledVector(d, 0.058);
      bodyGroup.add(bolt);
    }
    const gkPos = V(d.x * (drumR - 0.065), y, drumCenterZ + d.z * (drumR - 0.065));
    const gk = put(new THREE.TorusGeometry(r + 0.032, 0.036, 8, 36), dark, gkPos.x, gkPos.y, gkPos.z, bodyGroup, false);
    gk.lookAt(gkPos.clone().add(d));
  };
  put(
    new THREE.CylinderGeometry(CR1, CR1, C1 - C0, 56, 1, true).translate(0, (C0 + C1) / 2, 0),
    creamFwd,
    0,
    0,
    Z1
  );
  put(
    new THREE.CylinderGeometry(CR1 - 0.05, CR1 - 0.05, C1 - C0 - 0.04, 56, 1, true).translate(0, (C0 + C1) / 2, 0),
    linerFwd,
    0,
    0,
    Z1,
    bodyGroup,
    false
  );
  for (const y of [C0 + 0.04, C1 - 0.04]) {
    put(new THREE.TorusGeometry(CR1 + 0.022, 0.048, 8, 56).rotateX(Math.PI / 2), dark, 0, y, Z1);
  }
  put(new THREE.TorusGeometry(CR1 + 0.015, 0.03, 6, 56).rotateX(Math.PI / 2), brass, 0, C0 + 0.42, Z1);
  {
    const b = 0.36;
    const Rs = (CR1 * CR1 + b * b) / (2 * b);
    const ph = Math.asin(CR1 / Rs);
    put(new THREE.SphereGeometry(Rs, 48, 10, 0, Math.PI * 2, 0, ph), creamDomeFwd, 0, C1 - Rs * Math.cos(ph), Z1);
    const sr = 0.44;
    const sy = C1 + b - 0.04;
    put(new THREE.TorusGeometry(sr + 0.035, 0.042, 8, 32).rotateX(Math.PI / 2), brass, 0, sy, Z1);
    put(new THREE.TorusGeometry(sr + 0.02, 0.028, 6, 28).rotateX(Math.PI / 2), dark, 0, sy - 0.05, Z1, bodyGroup, false);
    const sb = sr * 0.28;
    const sRs = (sr * sr + sb * sb) / (2 * sb);
    const sPh = Math.asin(sr / sRs);
    put(new THREE.SphereGeometry(sRs, 24, 8, 0, Math.PI * 2, 0, sPh), glass, 0, sy - sRs * Math.cos(sPh), Z1, bodyGroup, false);
  }
  put(new THREE.CircleGeometry(CR1 - 0.03, 48).rotateX(-Math.PI / 2), deckFloorM, 0, C0 + 5e-3, Z1);
  for (const w of FWD_WINDOWS) dressDrumWindow(Z1, CR1, w, w.r > 0.6 ? 14 : 8);
  const corLen = 1.66;
  const corCenterY = C0 + COR_H / 2;
  for (const side of [-1, 1]) {
    const extWall = put(
      new THREE.PlaneGeometry(corLen, COR_H).rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2).translate(0, corCenterY, 0),
      creamCor,
      side * COR_HALF_W,
      0,
      0
    );
    extWall.castShadow = enableShadows;
    put(
      new THREE.PlaneGeometry(corLen, COR_H - 0.04).rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2).translate(0, corCenterY, 0),
      linerCor,
      side * (COR_HALF_W - 0.055),
      0,
      0,
      bodyGroup,
      false
    );
    const d = V(side, 0, 0);
    const base = V(side * COR_HALF_W, corPortY, 0);
    const bow = corPortR * 0.24;
    const Rs = (corPortR * corPortR + bow * bow) / (2 * bow);
    const ph = Math.asin(corPortR / Rs);
    const cap = put(new THREE.SphereGeometry(Rs, 20, 8, 0, Math.PI * 2, 0, ph), glass, 0, 0, 0, bodyGroup, false);
    cap.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    cap.position.copy(base).addScaledVector(d, -Rs * Math.cos(ph));
    const ring = put(new THREE.TorusGeometry(corPortR + 0.04, 0.045, 8, 30), brass, base.x, base.y, base.z);
    ring.rotation.y = Math.PI / 2;
    const gk = put(new THREE.TorusGeometry(corPortR + 0.025, 0.03, 6, 26), dark, side * (COR_HALF_W - 0.065), corPortY, 0, bodyGroup, false);
    gk.rotation.y = Math.PI / 2;
  }
  put(new THREE.BoxGeometry(COR_HALF_W * 2 + 0.06, 0.08, corLen + 0.45), deckFloorM, 0, C0 - 0.035, 0);
  put(new THREE.BoxGeometry(COR_HALF_W * 2 + 0.08, 0.09, corLen + 0.35), creamPlain, 0, C0 + COR_H + 0.02, 0);
  put(new THREE.PlaneGeometry(COR_HALF_W * 2 - 0.08, corLen + 0.25).rotateX(Math.PI / 2), linerCeiling, 0, C0 + COR_H - 0.03, 0, bodyGroup, false);
  for (const rz of [-0.52, 0, 0.52]) {
    put(new THREE.BoxGeometry(COR_HALF_W * 2 + 0.14, 0.07, 0.07), dark, 0, C0 + COR_H + 0.07, rz);
    for (const sx of [-1, 1]) {
      put(new THREE.BoxGeometry(0.06, COR_H + 0.08, 0.07), dark, sx * (COR_HALF_W + 0.03), corCenterY, rz);
    }
  }
  for (const dz of [-0.66, 0.66]) {
    for (const sx of [-1, 1]) {
      put(new THREE.BoxGeometry(0.11, 1.85, 0.14), dark, sx * 0.85, C0 + 0.925, dz);
      put(new THREE.CylinderGeometry(0.026, 0.026, 1.75, 8), brass, sx * 0.78, C0 + 0.92, dz);
    }
    put(new THREE.BoxGeometry(1.82, 0.14, 0.15), dark, 0, C0 + 2.02, dz);
    put(new THREE.BoxGeometry(1.66, 0.04, 0.17), brass, 0, C0 + 1.94, dz);
    put(new THREE.BoxGeometry(1.68, 0.035, 0.16), brass, 0, C0 + 0.018, dz);
  }
  rod(V(0, C0 + COR_H - 0.12, -0.72), V(0, C0 + COR_H - 0.12, 0.72), 0.022, brass);
  put(
    new THREE.CylinderGeometry(CR2, CR2, C2 - C0, 56, 1, true).translate(0, (C0 + C2) / 2, 0),
    creamAft,
    0,
    0,
    Z2
  );
  put(
    new THREE.CylinderGeometry(CR2 - 0.05, CR2 - 0.05, C2 - C0 - 0.04, 56, 1, true).translate(0, (C0 + C2) / 2, 0),
    linerAft,
    0,
    0,
    Z2,
    bodyGroup,
    false
  );
  for (const y of [C0 + 0.04, C2 - 0.04]) {
    put(new THREE.TorusGeometry(CR2 + 0.024, 0.05, 8, 56).rotateX(Math.PI / 2), dark, 0, y, Z2);
  }
  put(new THREE.TorusGeometry(CR2 + 0.018, 0.032, 6, 56).rotateX(Math.PI / 2), brass, 0, C0 + 0.44, Z2);
  const beaconMat = track(new THREE.MeshBasicMaterial({ color: 16726570, toneMapped: false }));
  let beaconMesh;
  {
    const b = 0.42;
    const Rs = (CR2 * CR2 + b * b) / (2 * b);
    const ph = Math.asin(CR2 / Rs);
    put(new THREE.SphereGeometry(Rs, 48, 10, 0, Math.PI * 2, 0, ph), creamDomeAft, 0, C2 - Rs * Math.cos(ph), Z2);
    const sr = 0.78;
    const sy = C2 + b - 0.06;
    put(new THREE.TorusGeometry(sr + 0.045, 0.055, 8, 40).rotateX(Math.PI / 2), brass, 0, sy, Z2);
    put(new THREE.TorusGeometry(sr + 0.025, 0.032, 6, 36).rotateX(Math.PI / 2), dark, 0, sy - 0.06, Z2, bodyGroup, false);
    const sb = sr * 0.3;
    const sRs = (sr * sr + sb * sb) / (2 * sb);
    const sPh = Math.asin(sr / sRs);
    put(new THREE.SphereGeometry(sRs, 28, 10, 0, Math.PI * 2, 0, sPh), glass, 0, sy - sRs * Math.cos(sPh), Z2, bodyGroup, false);
    rod(V(1.05, C2 + 0.18, Z2 + 0.55), V(1.05, C2 + 1.65, Z2 + 0.55), 0.042, steel);
    const dish = put(new THREE.SphereGeometry(0.52, 18, 8, 0, Math.PI * 2, 0, 1.05), steel, 1.05, C2 + 1.6, Z2 + 0.55);
    dish.rotation.set(-0.95, 0.55, 0);
    rod(V(-1.1, C2 + 0.16, Z2 + 0.35), V(-1.1, C2 + 2.75, Z2 + 0.35), 0.015, dark);
    beaconMesh = put(new THREE.SphereGeometry(0.075, 8, 6), beaconMat, -1.1, C2 + 2.78, Z2 + 0.35, bodyGroup, false);
  }
  for (const w of AFT_WINDOWS) dressDrumWindow(Z2, CR2, w, w.r > 0.7 ? 14 : 10);
  {
    const floorShape = new THREE.Shape();
    floorShape.absarc(0, 0, CR2 - 0.03, 0, Math.PI * 2, false);
    const hatchHole = new THREE.Path();
    hatchHole.absarc(0, Z2 - HATCH_Z, HATCH_R, 0, Math.PI * 2, true);
    floorShape.holes.push(hatchHole);
    const floorGeo = new THREE.ShapeGeometry(floorShape, 48).rotateX(-Math.PI / 2);
    put(floorGeo, deckFloorM, 0, C0 + 5e-3, Z2);
    put(new THREE.TorusGeometry(HATCH_R + 0.02, 0.045, 8, 32).rotateX(Math.PI / 2), brass, 0, C0 + 0.04, HATCH_Z);
    put(
      new THREE.CylinderGeometry(HATCH_R, HATCH_R, C0 - B + 0.16, 24, 1, true).translate(0, (B + C0) / 2 - 0.04, 0),
      dark,
      0,
      0,
      HATCH_Z
    );
    for (const a of [-0.55, 0, 0.55]) {
      const rx = Math.sin(a) * (HATCH_R + 0.14);
      const rz = HATCH_Z + Math.cos(a) * (HATCH_R + 0.14);
      rod(V(rx, C0, rz), V(rx, C0 + 0.78, rz), 0.018, brass);
    }
    const railArc = put(new THREE.TorusGeometry(HATCH_R + 0.14, 0.02, 8, 24, 1.3).rotateX(Math.PI / 2), brass, 0, C0 + 0.78, HATCH_Z);
    railArc.rotation.z = Math.PI / 2 - 0.65;
  }
  const hatchHinge = new THREE.Group();
  hatchHinge.position.set(0, C0 + 0.05, HATCH_Z - HATCH_R);
  bodyGroup.add(hatchHinge);
  {
    const lid = put(new THREE.CylinderGeometry(HATCH_R - 0.02, HATCH_R - 0.02, 0.05, 24), dark, 0, 0, HATCH_R, hatchHinge);
    lid.castShadow = false;
    put(new THREE.TorusGeometry(0.18, 0.018, 6, 18).rotateX(Math.PI / 2), brass, 0, 0.04, HATCH_R, hatchHinge, false);
  }
  {
    const ladderTop = C0 + 0.76;
    rod(V(-0.24, 0.08, LADDER_Z), V(-0.24, ladderTop, LADDER_Z), 0.022, steel);
    rod(V(0.24, 0.08, LADDER_Z), V(0.24, ladderTop, LADDER_Z), 0.022, steel);
    for (let y = 0.3; y < C0 + 0.55; y += 0.32) {
      put(new THREE.BoxGeometry(0.48, 0.032, 0.032), steel, 0, y, LADDER_Z);
    }
    rod(V(-0.24, B, LADDER_Z), V(-0.46, B + 0.1, HATCH_Z + 0.25), 0.02, dark);
    rod(V(0.24, B, LADDER_Z), V(0.46, B + 0.1, HATCH_Z + 0.25), 0.02, dark);
  }
  {
    put(new THREE.CylinderGeometry(0.14, 0.26, 0.42, 12), dark, 0, C0 + 0.21, Z1 + 0.25);
    put(new THREE.BoxGeometry(0.68, 0.12, 0.64), cushionM, 0, C0 + 0.48, Z1 + 0.25);
    const back = put(new THREE.BoxGeometry(0.66, 0.84, 0.12), cushionM, 0, C0 + 0.92, Z1 + 0.56);
    back.rotation.x = 0.12;
    put(new THREE.BoxGeometry(0.42, 0.22, 0.11), dark, 0, C0 + 1.38, Z1 + 0.6);
    for (const sx of [-0.36, 0.36]) {
      put(new THREE.BoxGeometry(0.08, 0.07, 0.48), dark, sx, C0 + 0.72, Z1 + 0.24);
      rod(V(sx, C0 + 0.48, Z1 + 0.44), V(sx, C0 + 0.72, Z1 + 0.44), 0.02, steel);
    }
    rod(V(0.36, C0 + 0.74, Z1 + 0.02), V(0.36, C0 + 0.96, Z1 - 0.04), 0.018, steel);
    put(new THREE.SphereGeometry(0.036, 8, 6), brass, 0.36, C0 + 0.97, Z1 - 0.04);
    rod(V(-0.36, C0 + 0.74, Z1 + 0.06), V(-0.36, C0 + 0.92, Z1 + 0.02), 0.018, steel);
    put(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8).rotateZ(Math.PI / 2), brass, -0.36, C0 + 0.93, Z1 + 0.02);
    put(new THREE.BoxGeometry(1.56, 0.07, 0.62), dark, 0, C0 + 0.66, Z1 - 1.18);
    put(new THREE.BoxGeometry(1.38, 0.64, 0.48), dark, 0, C0 + 0.32, Z1 - 1.24);
    const swGreen = track(new THREE.MeshBasicMaterial({ color: 7012250, toneMapped: false }));
    const swAmber = track(new THREE.MeshBasicMaterial({ color: 16758858, toneMapped: false }));
    const swCyan = track(new THREE.MeshBasicMaterial({ color: 5956351, toneMapped: false }));
    put(new THREE.BoxGeometry(1.16, 0.09, 0.34), dark, 0, C1 - 0.12, Z1 - 0.72, bodyGroup, false);
    for (let i = 0; i < 11; i++) {
      const m = i % 4 === 0 ? swCyan : i % 3 === 1 ? swAmber : swGreen;
      put(new THREE.BoxGeometry(0.036, 0.022, 0.065), m, -0.45 + i * 0.09, C1 - 0.175, Z1 - 0.68, bodyGroup, false);
    }
  }
  const cockpitCanvas = document.createElement("canvas");
  cockpitCanvas.width = 640;
  cockpitCanvas.height = 240;
  const cockpitTex = track(new THREE.CanvasTexture(cockpitCanvas));
  cockpitTex.colorSpace = THREE.SRGBColorSpace;
  {
    const scr = put(
      new THREE.PlaneGeometry(1.14, 0.428),
      track(new THREE.MeshBasicMaterial({ map: cockpitTex, toneMapped: false })),
      0,
      C0 + 0.89,
      Z1 - 1.02,
      bodyGroup,
      false
    );
    scr.rotation.x = -0.58;
    const bezel = put(new THREE.BoxGeometry(1.22, 0.49, 0.045), dark, 0, C0 + 0.885, Z1 - 1.045);
    bezel.rotation.x = -0.58;
  }
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = 512;
  mapCanvas.height = 320;
  const mapTex = track(new THREE.CanvasTexture(mapCanvas));
  mapTex.colorSpace = THREE.SRGBColorSpace;
  {
    for (let i = 0; i < 4; i++) {
      const a = 2.02 + i * 0.24;
      const rx = -Math.sin(a) * (CR2 - 0.44);
      const rz = Z2 - Math.cos(a) * (CR2 - 0.44);
      const bench = put(new THREE.BoxGeometry(0.54, 0.1, 0.46), woodM, rx, C0 + 0.44, rz);
      bench.rotation.y = -a;
      const cush = put(new THREE.BoxGeometry(0.52, 0.07, 0.42), cushionM, rx, C0 + 0.52, rz);
      cush.rotation.y = -a;
      put(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), dark, rx, C0 + 0.21, rz);
    }
    const tx = 1.18;
    const tz = Z2 - 0.72;
    put(new THREE.CylinderGeometry(0.07, 0.18, 0.76, 10), dark, tx, C0 + 0.38, tz);
    put(new THREE.BoxGeometry(0.86, 0.055, 0.62), woodM, tx, C0 + 0.78, tz);
    const mapFrame = put(new THREE.BoxGeometry(0.76, 0.04, 0.5), dark, tx - 0.02, C0 + 0.84, tz);
    mapFrame.rotation.z = 0.22;
    const mapScreen = put(
      new THREE.PlaneGeometry(0.7, 0.44),
      track(new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false })),
      tx - 0.028,
      C0 + 0.865,
      tz,
      bodyGroup,
      false
    );
    mapScreen.rotation.order = "YXZ";
    mapScreen.rotation.y = -Math.PI / 2;
    mapScreen.rotation.x = -Math.PI / 2 + 0.22;
    put(new THREE.BoxGeometry(0.52, 1.25, 0.68), dark, -1.36, C0 + 0.625, Z2 - 0.88);
    put(new THREE.BoxGeometry(0.04, 1.12, 0.58), steel, -1.09, C0 + 0.625, Z2 - 0.88);
    for (const oz of [-0.14, 0.14]) {
      put(new THREE.CapsuleGeometry(0.09, 0.62, 6, 12), tankM, -1.32, C0 + 1.65, Z2 - 0.88 + oz);
    }
    const frameX = -1.24;
    const frameZ = Z2 - 1.52;
    const fr = put(new THREE.BoxGeometry(0.68, 0.5, 0.04), woodM, frameX, C0 + 1.48, frameZ);
    fr.rotation.y = 0.62;
    const art = put(
      new THREE.PlaneGeometry(0.6, 0.42),
      track(new THREE.MeshStandardMaterial({ map: printTex, roughness: 0.4 })),
      frameX + Math.sin(0.62) * 0.024,
      C0 + 1.48,
      frameZ + Math.cos(0.62) * 0.024,
      bodyGroup,
      false
    );
    art.rotation.y = 0.62;
  }
  const sconceMat = track(new THREE.MeshBasicMaterial({ color: 16765584, toneMapped: false }));
  const floorStripMat = track(new THREE.MeshBasicMaterial({ color: 16769192, toneMapped: false }));
  for (const [sx, sy, sz] of [
    [-0.92, C0 + 1.88, -0.35],
    [0.92, C0 + 1.88, -0.35],
    [-0.92, C0 + 1.88, 0.35],
    [0.92, C0 + 1.88, 0.35],
    [-1.78, C0 + 1.98, Z2 + 0.72],
    [1.78, C0 + 1.98, Z2 + 0.72]
  ]) {
    put(new THREE.BoxGeometry(0.06, 0.18, 0.08), brass, sx, sy, sz, bodyGroup, false);
    put(new THREE.SphereGeometry(0.045, 8, 6), sconceMat, sx * 0.96, sy, sz, bodyGroup, false);
  }
  for (const sx of [-0.72, 0.72]) {
    put(new THREE.BoxGeometry(0.025, 0.012, 1.75), floorStripMat, sx, C0 + 0.012, 0, bodyGroup, false);
  }
  const fwdCabinLight = new THREE.PointLight(16765076, 2.2, 8.5, 1.5);
  fwdCabinLight.position.set(0, C1 - 0.55, Z1);
  bodyGroup.add(fwdCabinLight);
  const aftCabinLight = new THREE.PointLight(16764040, 2.8, 9.5, 1.5);
  aftCabinLight.position.set(0, C2 - 0.55, Z2);
  bodyGroup.add(aftCabinLight);
  const cabinGlowM = track(new THREE.MeshBasicMaterial({ color: 16761466, toneMapped: false, transparent: true, opacity: 0 }));
  const fwdGlowShell = put(
    new THREE.CylinderGeometry(CR1 - 0.14, CR1 - 0.14, C1 - C0 - 0.15, 28, 1, true).translate(0, (C0 + C1) / 2, 0),
    cabinGlowM,
    0,
    0,
    Z1,
    bodyGroup,
    false
  );
  const aftGlowShell = put(
    new THREE.CylinderGeometry(CR2 - 0.14, CR2 - 0.14, C2 - C0 - 0.15, 28, 1, true).translate(0, (C0 + C2) / 2, 0),
    cabinGlowM,
    0,
    0,
    Z2,
    bodyGroup,
    false
  );
  {
    const stageH = C0 - B;
    const makeCrinkledFoilDrum = (r, zCenter) => {
      const g = new THREE.CylinderGeometry(r, r * 0.97, stageH, 8, 3, false).translate(0, B + stageH / 2, 0);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const k = 1 + (hash2D(i * 7.3 + zCenter, 3.1) - 0.5) * 0.055;
        pos.setX(i, vx * k);
        pos.setZ(i, vz * k);
        pos.setY(i, vy + (hash2D(i * 2.1, 11.7) - 0.5) * 0.035);
      }
      g.computeVertexNormals();
      put(g, foil, 0, 0, zCenter);
    };
    makeCrinkledFoilDrum(2.02, Z1 + 0.1);
    makeCrinkledFoilDrum(2.26, Z2 - 0.05);
    const keelG = new THREE.BoxGeometry(2.85, stageH - 0.08, 3.6, 4, 3, 5);
    const kp = keelG.attributes.position;
    for (let i = 0; i < kp.count; i++) {
      kp.setX(i, kp.getX(i) + (hash2D(i * 5.1, 1.3) - 0.5) * 0.06);
      kp.setY(i, kp.getY(i) + (hash2D(i * 3.7, 8.9) - 0.5) * 0.04);
      kp.setZ(i, kp.getZ(i) + (hash2D(i * 9.2, 4.4) - 0.5) * 0.06);
    }
    keelG.computeVertexNormals();
    put(keelG, foil, 0, B + stageH / 2, 0.05);
    put(new THREE.BoxGeometry(3.2, 0.14, 7.6), dark, 0, B + 0.08, 0.1);
    put(new THREE.BoxGeometry(3, 0.12, 7.3), dark, 0, C0 - 0.08, 0.1);
    for (const sx of [-1, 1]) {
      const tx = sx * 1.62;
      const ty = C0 + 0.42;
      put(new THREE.CapsuleGeometry(0.36, 1.65, 8, 16).rotateX(Math.PI / 2), tankM, tx, ty, 0.05);
      for (const sz of [-0.62, 0.05, 0.72]) {
        put(new THREE.TorusGeometry(0.375, 0.028, 6, 20), dark, tx, ty, sz);
      }
      rod(V(sx * 1.05, ty, -0.52), V(tx, ty, -0.52), 0.04, dark);
      rod(V(sx * 1.05, ty, 0.62), V(tx, ty, 0.62), 0.04, dark);
      rod(V(tx, ty - 0.34, -0.55), V(sx * 1.35, B + 0.2, Z1 + 0.25), 0.036, brass);
      rod(V(tx, ty - 0.34, 0.65), V(sx * 1.45, B + 0.2, Z2 - 0.2), 0.036, brass);
      rod(V(tx, ty - 0.15, 0.95), V(sx * 1.35, B + 0.85, Z2 + 1.55), 0.034, brass);
      put(new THREE.SphereGeometry(0.34, 16, 12), steel, sx * 1.92, C0 + 0.95, 0.98);
      rod(V(sx * 1.2, C0 + 0.95, 0.98), V(sx * 1.92, C0 + 0.95, 0.98), 0.03, dark);
    }
  }
  const feetLocal = [];
  const legAnchors = [
    { top: V(-1.72, B + 1.15, Z1 - 0.25), mid: V(-1.62, B + 0.05, Z1 - 0.15), foot: V(-3.55, 0.16, Z1 - 1.75) },
    { top: V(1.72, B + 1.15, Z1 - 0.25), mid: V(1.62, B + 0.05, Z1 - 0.15), foot: V(3.55, 0.16, Z1 - 1.75) },
    { top: V(-1.86, B + 1.15, Z2 + 0.25), mid: V(-1.76, B + 0.05, Z2 + 0.15), foot: V(-3.85, 0.16, Z2 + 1.85) },
    { top: V(1.86, B + 1.15, Z2 + 0.25), mid: V(1.76, B + 0.05, Z2 + 0.15), foot: V(3.85, 0.16, Z2 + 1.85) }
  ];
  for (const leg of legAnchors) {
    const knee = leg.top.clone().lerp(leg.foot, 0.56);
    rod(leg.top, knee, 0.105, dark, bodyGroup, 10);
    rod(knee, leg.foot, 0.068, chrome, bodyGroup, 10);
    put(new THREE.SphereGeometry(0.125, 10, 8), brass, knee.x, knee.y, knee.z, bodyGroup);
    const braceA = leg.mid.clone().add(V(0, 0, -0.55));
    const braceB = leg.mid.clone().add(V(0, 0, 0.55));
    rod(braceA, knee, 0.048, steel, bodyGroup, 8);
    rod(braceB, knee, 0.048, steel, bodyGroup, 8);
    rod(leg.mid, leg.top.clone().lerp(leg.foot, 0.26), 0.042, steel, bodyGroup, 8);
    put(new THREE.CylinderGeometry(0.54, 0.66, 0.16, 18), dark, leg.foot.x, 0.08, leg.foot.z, root);
    put(new THREE.CylinderGeometry(0.24, 0.34, 0.12, 12), brass, leg.foot.x, 0.19, leg.foot.z, root);
    feetLocal.push(V(leg.foot.x, 0, leg.foot.z));
  }
  const bellPts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    bellPts.push(new THREE.Vector2(0.12 + 0.31 * t * t, -t * 0.72));
  }
  const bellGeo = track(new THREE.LatheGeometry(bellPts, 18));
  const flameG = track(new THREE.ConeGeometry(0.36, 1, 14, 1, true).rotateX(Math.PI).translate(0, -0.5, 0));
  const coreG = track(new THREE.ConeGeometry(0.17, 1, 12, 1, true).rotateX(Math.PI).translate(0, -0.5, 0));
  const flameM = track(
    new THREE.MeshBasicMaterial({
      color: 16757606,
      map: flameTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide
    })
  );
  const coreM = track(
    new THREE.MeshBasicMaterial({
      color: 15135999,
      map: flameTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide
    })
  );
  const vtolPlumes = [];
  const vtolCores = [];
  for (const [ex, ez] of [
    [-1.25, Z1 + 0.2],
    [1.25, Z1 + 0.2],
    [-1.38, Z2 - 0.15],
    [1.38, Z2 - 0.15]
  ]) {
    put(new THREE.CylinderGeometry(0.19, 0.19, 0.24, 12), dark, ex, B - 0.06, ez);
    const bell = new THREE.Mesh(bellGeo, nozM);
    bell.position.set(ex, B - 0.16, ez);
    bell.castShadow = enableShadows;
    bodyGroup.add(bell);
    const plume = new THREE.Mesh(flameG, flameM);
    plume.position.set(ex, B - 0.86, ez);
    bodyGroup.add(plume);
    vtolPlumes.push(plume);
    const core = new THREE.Mesh(coreG, coreM);
    core.position.set(ex, B - 0.84, ez);
    bodyGroup.add(core);
    vtolCores.push(core);
  }
  const cruiseFlameM = track(
    new THREE.MeshBasicMaterial({
      color: 8050431,
      map: flameTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide
    })
  );
  const cruiseCoreM = track(
    new THREE.MeshBasicMaterial({
      color: 16774358,
      map: flameTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide
    })
  );
  const cruisePlumes = [];
  const cruiseCores = [];
  for (const sx of [-1.42, 1.42]) {
    const cy = B + 0.86;
    const cz = Z2 + 1.82;
    put(new THREE.CylinderGeometry(0.32, 0.36, 1.15, 14).rotateX(Math.PI / 2), dark, sx, cy, cz - 0.35);
    put(new THREE.TorusGeometry(0.35, 0.032, 8, 18), brass, sx, cy, cz + 0.12);
    rod(V(sx * 0.78, cy, cz - 0.55), V(sx, cy, cz - 0.35), 0.08, steel);
    const cBell = new THREE.Mesh(bellGeo, cruiseNozM);
    cBell.rotation.x = Math.PI / 2;
    cBell.position.set(sx, cy, cz + 0.16);
    cBell.scale.set(1.12, 1.18, 1.12);
    cBell.castShadow = enableShadows;
    bodyGroup.add(cBell);
    const cPlume = new THREE.Mesh(flameG, cruiseFlameM);
    cPlume.rotation.x = Math.PI / 2;
    cPlume.position.set(sx, cy, cz + 0.98);
    bodyGroup.add(cPlume);
    cruisePlumes.push(cPlume);
    const cCore = new THREE.Mesh(coreG, cruiseCoreM);
    cCore.rotation.x = Math.PI / 2;
    cCore.position.set(sx, cy, cz + 0.94);
    bodyGroup.add(cCore);
    cruiseCores.push(cCore);
  }
  const puffM = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 15791608,
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );
  const puffSprites = [];
  const rcsPositions = [
    [-CR1 - 0.14, C1 - 0.38, Z1 - 0.85, -Math.PI / 4],
    [CR1 + 0.14, C1 - 0.38, Z1 - 0.85, Math.PI / 4],
    [-CR2 - 0.14, C2 - 0.42, Z2 + 0.85, -Math.PI * 0.75],
    [CR2 + 0.14, C2 - 0.42, Z2 + 0.85, Math.PI * 0.75]
  ];
  for (const [rx, ry, rz, rotY] of rcsPositions) {
    const blk = put(new THREE.BoxGeometry(0.28, 0.28, 0.28), dark, rx, ry, rz);
    blk.rotation.y = rotY;
    for (const [dx, dy, dz] of [
      [0, 1, 0],
      [0, -1, 0],
      [Math.sign(rx), 0, 0],
      [0, 0, Math.sign(rz)]
    ]) {
      const noz = put(new THREE.ConeGeometry(0.052, 0.15, 8, 1, true), nozM, rx + dx * 0.19, ry + dy * 0.19, rz + dz * 0.19);
      noz.quaternion.setFromUnitVectors(V(0, -1, 0), V(dx, dy, dz));
    }
    const sp = new THREE.Sprite(puffM);
    sp.position.set(rx * 1.12, ry, rz * 1.05);
    sp.scale.setScalar(1);
    bodyGroup.add(sp);
    puffSprites.push(sp);
  }
  const navR = track(new THREE.MeshBasicMaterial({ color: 16722458, toneMapped: false }));
  const navG = track(new THREE.MeshBasicMaterial({ color: 2817898, toneMapped: false }));
  const strobeM = track(new THREE.MeshBasicMaterial({ color: 16777215, toneMapped: false }));
  put(new THREE.SphereGeometry(0.085, 8, 6), navR, -(CR1 + 0.08), C1 - 0.14, Z1, bodyGroup, false);
  put(new THREE.SphereGeometry(0.085, 8, 6), navG, CR1 + 0.08, C1 - 0.14, Z1, bodyGroup, false);
  put(new THREE.SphereGeometry(0.095, 8, 6), strobeM, 0, B - 0.05, Z1 - 1.98, bodyGroup, false);
  const groundGlowM = track(
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 16757350,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    })
  );
  const groundGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), groundGlowM);
  groundGlow.frustumCulled = false;
  scene.add(groundGlow);
  const dustSprites = [];
  for (let i = 0; i < 28; i++) {
    const dm = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 12759190,
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    const sp = new THREE.Sprite(dm);
    sp.userData.a = i / 28 * Math.PI * 2 + Math.random() * 0.2;
    sp.userData.ph = Math.random();
    sp.visible = false;
    scene.add(sp);
    dustSprites.push(sp);
  }
  scene.add(root);
  function drawScreens(data) {
    const g = cockpitCanvas.getContext("2d");
    if (g) {
      const W = 640;
      const H = 240;
      g.fillStyle = "#07120d";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#1f422e";
      g.lineWidth = 2;
      g.strokeRect(4, 4, W - 8, H - 8);
      g.save();
      g.beginPath();
      g.arc(106, 120, 84, 0, Math.PI * 2);
      g.clip();
      g.translate(106, 120);
      g.rotate(-data.roll);
      g.translate(0, data.pitch * 165);
      g.fillStyle = "#2d6fa8";
      g.fillRect(-220, -320, 440, 320);
      g.fillStyle = "#75522f";
      g.fillRect(-220, 0, 440, 320);
      g.strokeStyle = "#f2f2e8";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-220, 0);
      g.lineTo(220, 0);
      g.stroke();
      g.lineWidth = 1;
      for (let k = -3; k <= 3; k++) {
        if (k !== 0) {
          g.beginPath();
          g.moveTo(-20, k * 28);
          g.lineTo(20, k * 28);
          g.stroke();
        }
      }
      g.restore();
      g.strokeStyle = "#ffcf4a";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(64, 120);
      g.lineTo(92, 120);
      g.lineTo(106, 132);
      g.lineTo(120, 120);
      g.lineTo(148, 120);
      g.stroke();
      g.strokeStyle = "#3f7a55";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(106, 120, 84, 0, Math.PI * 2);
      g.stroke();
      const modeColor = data.mode === "AUTOPILOT" ? "#5ae2ff" : data.mode === "CRUISE" ? "#ffcf4a" : "#7aff9e";
      g.fillStyle = "#0d2218";
      g.fillRect(212, 16, 198, 30);
      g.strokeStyle = modeColor;
      g.lineWidth = 1.5;
      g.strokeRect(212, 16, 198, 30);
      g.fillStyle = modeColor;
      g.font = 'bold 15px "JetBrains Mono", ui-monospace, monospace';
      g.textBaseline = "middle";
      g.textAlign = "center";
      const modeText = data.mode === "AUTOPILOT" ? `AUTO \xB7 ${data.apPhase}` : `${data.mode} MODE`;
      g.fillText(modeText, 311, 32);
      g.textAlign = "left";
      g.textBaseline = "top";
      g.fillStyle = "#8dffb0";
      g.font = 'bold 15px "JetBrains Mono", ui-monospace, monospace';
      g.fillText("ALT", 214, 64);
      g.fillText("V/S", 214, 124);
      g.fillText("SPD", 214, 184);
      g.font = 'bold 32px "JetBrains Mono", ui-monospace, monospace';
      g.fillText(`${Math.round(data.alt)}m`.padStart(6), 258, 56);
      g.fillStyle = data.vs < -7 ? "#ff8b66" : "#8dffb0";
      g.fillText(`${data.vs >= 0 ? "+" : ""}${data.vs.toFixed(1)}`.padStart(6), 258, 116);
      g.fillStyle = data.spd > 80 ? "#7ad6ff" : "#8dffb0";
      g.fillText(`${Math.round(data.spd)}`.padStart(5), 258, 176);
      g.strokeStyle = "#3f7a55";
      g.lineWidth = 1.5;
      g.strokeRect(426, 22, 18, 178);
      g.fillStyle = data.vtolThr > 0.65 ? "#ffcf4a" : "#5aff8a";
      const vh = Math.min(1, data.vtolThr) * 174;
      g.fillRect(428, 198 - vh, 14, vh);
      g.strokeStyle = "#2d6882";
      g.strokeRect(454, 22, 18, 178);
      g.fillStyle = "#5ae2ff";
      const ch = Math.min(1, data.cruiseThr) * 174;
      g.fillRect(456, 198 - ch, 14, ch);
      g.font = 'bold 11px "JetBrains Mono", ui-monospace, monospace';
      g.fillStyle = "#8dffb0";
      g.fillText("VT", 428, 206);
      g.fillStyle = "#7ad6ff";
      g.fillText("CR", 456, 206);
      g.save();
      g.translate(556, 98);
      g.strokeStyle = "#3f7a55";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 52, 0, Math.PI * 2);
      g.stroke();
      g.rotate(data.targetRelAngle);
      g.fillStyle = "#ffcf4a";
      g.beginPath();
      g.moveTo(0, -45);
      g.lineTo(10, 8);
      g.lineTo(0, 0);
      g.lineTo(-10, 8);
      g.closePath();
      g.fill();
      g.restore();
      g.fillStyle = "#8dffb0";
      g.font = 'bold 13px "JetBrains Mono", ui-monospace, monospace';
      g.textAlign = "center";
      const distLabel = data.targetDist < 32 ? "ON PAD" : `${data.targetName} ${data.targetDist > 1e3 ? (data.targetDist / 1e3).toFixed(1) + "km" : Math.round(data.targetDist) + "m"}`;
      g.fillText(distLabel, 556, 166);
      g.fillStyle = "#e5f5e8";
      g.fillText(`${data.targetDh >= 0 ? "UP" : "DN"} ${Math.abs(Math.round(data.targetDh))}m`, 556, 188);
      g.textAlign = "left";
      cockpitTex.needsUpdate = true;
    }
    const mg = mapCanvas.getContext("2d");
    if (mg) {
      const W = 512;
      const H = 320;
      mg.fillStyle = "#09151a";
      mg.fillRect(0, 0, W, H);
      mg.strokeStyle = "rgba(84, 152, 178, 0.18)";
      mg.lineWidth = 1;
      for (let x = 0; x <= W; x += 32) {
        mg.beginPath();
        mg.moveTo(x, 0);
        mg.lineTo(x, H);
        mg.stroke();
      }
      for (let y = 0; y <= H; y += 32) {
        mg.beginPath();
        mg.moveTo(0, y);
        mg.lineTo(W, y);
        mg.stroke();
      }
      const homePt = { x: 96, y: 242 };
      const padPt = { x: 416, y: 78 };
      mg.strokeStyle = "rgba(255, 207, 74, 0.55)";
      mg.setLineDash([7, 6]);
      mg.lineWidth = 2;
      mg.beginPath();
      mg.moveTo(homePt.x, homePt.y);
      mg.lineTo(padPt.x, padPt.y);
      mg.stroke();
      mg.setLineDash([]);
      const drawMarker = (pt, label, col) => {
        mg.strokeStyle = col;
        mg.lineWidth = 2;
        mg.beginPath();
        mg.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
        mg.stroke();
        mg.fillStyle = col;
        mg.beginPath();
        mg.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        mg.fill();
        mg.font = 'bold 13px "JetBrains Mono", ui-monospace, monospace';
        mg.fillText(label, pt.x + 15, pt.y + 4);
      };
      drawMarker(homePt, "GALLERY FORECOURT", "#8dffb0");
      drawMarker(padPt, "SKY CITY PAD", "#ffcf4a");
      const rx = data.padPos.x - data.homePos.x;
      const rz = data.padPos.z - data.homePos.z;
      const routeLenSq = Math.max(1, rx * rx + rz * rz);
      const sx = data.shipPos.x - data.homePos.x;
      const sz = data.shipPos.z - data.homePos.z;
      const along = Math.max(-0.15, Math.min(1.15, (sx * rx + sz * rz) / routeLenSq));
      const perp = (sx * -rz + sz * rx) / routeLenSq;
      const shipMapX = homePt.x + (padPt.x - homePt.x) * along + -(padPt.y - homePt.y) * perp * 0.45;
      const shipMapY = homePt.y + (padPt.y - homePt.y) * along + (padPt.x - homePt.x) * perp * 0.45;
      mg.save();
      mg.translate(Math.max(24, Math.min(W - 24, shipMapX)), Math.max(24, Math.min(H - 24, shipMapY)));
      mg.fillStyle = "#5ae2ff";
      mg.beginPath();
      mg.arc(0, 0, 7, 0, Math.PI * 2);
      mg.fill();
      mg.strokeStyle = "#ffffff";
      mg.lineWidth = 2;
      mg.stroke();
      mg.restore();
      mg.fillStyle = "rgba(9, 21, 26, 0.85)";
      mg.fillRect(10, 10, W - 20, 34);
      mg.strokeStyle = "#2d6882";
      mg.strokeRect(10, 10, W - 20, 34);
      mg.fillStyle = "#9be8ff";
      mg.font = 'bold 14px "JetBrains Mono", ui-monospace, monospace';
      mg.fillText(`FLIGHT DECK ROUTE \xB7 ${data.mode}${data.mode === "AUTOPILOT" ? " (" + data.apPhase + ")" : ""}`, 22, 32);
      mg.fillStyle = "#d4e9f0";
      mg.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
      mg.fillText(`ALT ${Math.round(data.alt)}m   SPD ${Math.round(data.spd)} m/s   DIST ${data.targetDist > 1e3 ? (data.targetDist / 1e3).toFixed(2) + " km" : Math.round(data.targetDist) + " m"}`, 18, H - 16);
      mapTex.needsUpdate = true;
    }
  }
  function updateVisuals(params) {
    const { t, vtolThrottle: k, cruiseThrottle: c, rcsLevel, nightFactor: night, legCompression, hatchOpen } = params;
    bodyGroup.position.y = -legCompression * 0.36 * (0.65 + 0.35 * Math.cos(t * 14));
    hatchHinge.rotation.x = -hatchOpen * 1.48;
    const flick = 0.86 + Math.random() * 0.14;
    flameM.opacity = Math.min(0.92, k * 1.35) * flick;
    coreM.opacity = Math.min(1, k * 1.65) * flick;
    for (let i = 0; i < vtolPlumes.length; i++) {
      const f = vtolPlumes[i];
      const cr = vtolCores[i];
      f.visible = k > 0.01;
      cr.visible = k > 0.01;
      f.scale.set(1 + k * 0.32, 0.5 + k * 3.1 * (0.9 + Math.random() * 0.2), 1 + k * 0.32);
      cr.scale.set(1, 0.3 + k * 1.4 * (0.9 + Math.random() * 0.2), 1);
    }
    nozM.emissive.setRGB(1, 0.42, 0.12).multiplyScalar(Math.min(1, k * 1.45) * 0.95);
    cruiseFlameM.opacity = Math.min(0.92, c * 1.3) * flick;
    cruiseCoreM.opacity = Math.min(1, c * 1.5) * flick;
    for (let i = 0; i < cruisePlumes.length; i++) {
      const cf = cruisePlumes[i];
      const cc = cruiseCores[i];
      cf.visible = c > 0.01;
      cc.visible = c > 0.01;
      cf.scale.set(1.1 + c * 0.35, 0.7 + c * 4.6 * (0.9 + Math.random() * 0.2), 1.1 + c * 0.35);
      cc.scale.set(1, 0.45 + c * 2.1 * (0.9 + Math.random() * 0.2), 1);
    }
    cruiseNozM.emissive.setRGB(0.45, 0.78, 1).multiplyScalar(Math.min(1, c * 1.4));
    strobeM.color.setScalar(t % 1.25 < 0.06 ? 4.2 : 0.06);
    beaconMat.color.setRGB(1, 0.22, 0.14).multiplyScalar(t % 2 < 1 ? 2.6 : 0.2);
    navR.color.setRGB(1, 0.16, 0.1).multiplyScalar(0.65 + night * 2.1);
    navG.color.setRGB(0.16, 1, 0.4).multiplyScalar(0.65 + night * 2.1);
    const interiorEm = 0.05 + night * 0.18;
    linerFwd.emissiveIntensity = interiorEm;
    linerAft.emissiveIntensity = interiorEm;
    linerCor.emissiveIntensity = interiorEm;
    linerCeiling.emissiveIntensity = interiorEm;
    fwdCabinLight.intensity = 1.4 + night * 2.6;
    aftCabinLight.intensity = 1.8 + night * 3;
    fwdGlowShell.visible = !params.insideCabin && night > 0.1;
    aftGlowShell.visible = !params.insideCabin && night > 0.1;
    cabinGlowM.opacity = Math.min(0.62, night * 0.58);
    puffM.opacity = Math.min(0.55, rcsLevel * 0.6);
    for (const sp of puffSprites) {
      sp.visible = rcsLevel > 0.03;
      sp.scale.setScalar(0.65 + Math.random() * 0.55);
    }
    const low = k * Math.max(0, 1 - params.altitudeAgl / 34);
    groundGlow.visible = low > 0.01;
    groundGlow.position.set(params.worldPos.x, params.groundY + 0.09, params.worldPos.z);
    groundGlow.scale.setScalar(8 + params.altitudeAgl * 0.7);
    groundGlowM.opacity = Math.min(0.85, low * 1.15) * flick;
    for (const d of dustSprites) {
      const ph = (d.userData.ph + t * (0.35 + k * 0.55)) % 1;
      const rr = 3.2 + ph * (9 + k * 12);
      d.position.set(
        params.worldPos.x + Math.cos(d.userData.a) * rr,
        params.groundY + 0.45 + ph * 2.6,
        params.worldPos.z + Math.sin(d.userData.a) * rr
      );
      d.scale.setScalar(2.4 + ph * 7.2);
      d.material.opacity = Math.min(0.85, low * 1.05) * (1 - ph) * Math.min(1, ph * 6);
      d.visible = low > 0.015;
    }
  }
  return {
    root,
    feetLocal,
    updateVisuals,
    drawScreens,
    groundGlow,
    dustSprites,
    dispose: () => {
      scene.remove(root);
      scene.remove(groundGlow);
      for (const sp of dustSprites) scene.remove(sp);
      for (const d of disposables) d.dispose();
    }
  };
}

// src/flightSim.ts
var GRAVITY = 6.5;
var MAIN_ACCEL = 1.5 * GRAVITY;
var FULL_ACCEL = 2.6 * GRAVITY;
var RCS_ACCEL = 2.8;
var CRUISE_MAX_SPEED = 320;
var AP_CRUISE_SPEED = 360;
var ANG_LIMIT = 1.75;
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}
function clampCabinPosition(x, z) {
  const { Z1, CR1, Z2, CR2, COR_HALF_W, HATCH_Z, HATCH_R } = LANDER_DIM;
  const r1 = CR1 - 0.36;
  const r2 = CR2 - 0.38;
  const corW = COR_HALF_W - 0.34;
  let nx = x;
  let nz = z;
  nz = clamp(nz, Z1 - r1 + 0.42, Z2 + r2 - 0.12);
  let maxHalfW = 0;
  const dz1 = nz - Z1;
  if (Math.abs(dz1) < r1) {
    maxHalfW = Math.max(maxHalfW, Math.sqrt(Math.max(0, r1 * r1 - dz1 * dz1)));
  }
  if (nz >= Z1 + r1 * 0.45 && nz <= Z2 - r2 * 0.45) {
    maxHalfW = Math.max(maxHalfW, corW);
  }
  const dz2 = nz - Z2;
  if (Math.abs(dz2) < r2) {
    maxHalfW = Math.max(maxHalfW, Math.sqrt(Math.max(0, r2 * r2 - dz2 * dz2)));
  }
  if (Math.abs(nz - -0.66) < 0.18 || Math.abs(nz - 0.66) < 0.18) {
    maxHalfW = Math.min(maxHalfW, 0.58);
  }
  nx = clamp(nx, -maxHalfW, maxHalfW);
  {
    const px = nx - 0;
    const pz = nz - (Z1 + 0.25);
    const d = Math.hypot(px, pz);
    const minD = 0.56;
    if (d < minD && d > 1e-4) {
      nx = px / d * minD;
      nz = Z1 + 0.25 + pz / d * minD;
    }
  }
  {
    const tx = 1.18;
    const tz = Z2 - 0.72;
    const px = nx - tx;
    const pz = nz - tz;
    const d = Math.hypot(px, pz);
    const minD = 0.68;
    if (d < minD && d > 1e-4) {
      nx = tx + px / d * minD;
      nz = tz + pz / d * minD;
    }
  }
  {
    const lx = -1.36;
    const lz = Z2 - 0.88;
    const px = nx - lx;
    const pz = nz - lz;
    const d = Math.hypot(px, pz);
    const minD = 0.66;
    if (d < minD && d > 1e-4) {
      nx = lx + px / d * minD;
      nz = lz + pz / d * minD;
    }
  }
  void HATCH_Z;
  void HATCH_R;
  return { x: nx, z: nz };
}
var LanderFlightSim = class {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  quat = new THREE.Quaternion();
  angVel = new THREE.Vector3();
  location = "PILOT_SEAT";
  flightMode = "VTOL";
  cameraView = "FIRST_PERSON";
  apTarget = "TARGET_PAD";
  apPhase = "IDLE";
  // Exterior walking player state (world coords)
  extPos = new THREE.Vector3();
  extYaw = 0;
  extPitch = 0;
  // Interior cabin walking state (ship-local coords)
  walkLocal = new THREE.Vector3(0, LANDER_DIM.WALK_EYE_Y, LANDER_DIM.Z1 + 1.05);
  walkYaw = 0;
  // local yaw relative to ship nose (-Z = 0)
  walkPitch = 0;
  // Chase / inspect orbit angles
  orbitYaw = 0.62;
  orbitPitch = 0.24;
  orbitDist = 17.5;
  // Engine & dynamic animation values
  vtolAccel = 0;
  cruiseThrottle = 0;
  cruiseTargetSpeed = 160;
  cruiseTargetAlt = 45;
  rcsLevel = 0;
  grounded = true;
  legCompression = 0;
  shake = 0;
  hatchOpen = 0;
  // Ladder climb transition
  climbProgress = 0;
  climbDir = 1;
  // Reusable scratch math objects (zero per-frame GC allocations)
  tmpV = new THREE.Vector3();
  tmpV2 = new THREE.Vector3();
  tmpUp = new THREE.Vector3();
  tmpFwd = new THREE.Vector3();
  tmpRight = new THREE.Vector3();
  tmpEul = new THREE.Euler(0, 0, 0, "YXZ");
  tmpQ = new THREE.Quaternion();
  tmpQ2 = new THREE.Quaternion();
  chaseCamPos = new THREE.Vector3();
  chaseInit = false;
  cfg;
  apCruiseAlt = 260;
  constructor(cfg) {
    this.cfg = cfg;
    this.resetToHome("OUTSIDE");
  }
  resetToHome(startLoc = "OUTSIDE") {
    this.pos.copy(this.cfg.homePos);
    this.pos.y = this.cfg.groundHeightAt(this.pos.x, this.pos.z, this.pos.y + 1);
    this.vel.set(0, 0, 0);
    this.quat.setFromEuler(new THREE.Euler(0, this.cfg.homeYaw, 0, "YXZ"));
    this.angVel.set(0, 0, 0);
    this.vtolAccel = 0;
    this.cruiseThrottle = 0;
    this.rcsLevel = 0;
    this.grounded = true;
    this.legCompression = 0;
    this.shake = 0;
    this.flightMode = "VTOL";
    this.apPhase = "IDLE";
    this.location = startLoc;
    this.cameraView = startLoc === "OUTSIDE" ? "FIRST_PERSON" : "FIRST_PERSON";
    this.walkLocal.set(0, LANDER_DIM.WALK_EYE_Y, LANDER_DIM.Z1 + 1.05);
    this.walkYaw = 0;
    this.walkPitch = 0;
    this.chaseInit = false;
    const out = new THREE.Vector3(6.8, 0, -9.2).applyQuaternion(this.quat).add(this.pos);
    this.extPos.set(out.x, this.cfg.groundHeightAt(out.x, out.z, this.pos.y + 2), out.z);
    const look = this.pos.clone().sub(this.extPos);
    this.extYaw = Math.atan2(-look.x, -look.z);
    this.extPitch = 0.14;
  }
  isInsideShip() {
    return this.location === "PILOT_SEAT" || this.location === "WALKING_CABIN" || this.location === "CLIMBING";
  }
  getLadderWorldPos(out) {
    return out.set(0, 0, LANDER_DIM.LADDER_Z).applyQuaternion(this.quat).add(this.pos);
  }
  isNearLadder() {
    if (this.location !== "OUTSIDE") return false;
    const lp = this.getLadderWorldPos(this.tmpV);
    return Math.hypot(this.extPos.x - lp.x, this.extPos.z - lp.z) < 5.2 && Math.abs(this.extPos.y - this.pos.y) < 3.5;
  }
  isNearSeat() {
    if (this.location !== "WALKING_CABIN") return false;
    return this.walkLocal.z < LANDER_DIM.Z1 + 1.55;
  }
  isNearHatch() {
    if (this.location !== "WALKING_CABIN") return false;
    return Math.hypot(this.walkLocal.x, this.walkLocal.z - LANDER_DIM.HATCH_Z) < 1.35;
  }
  boardOrExit() {
    if (this.location === "CLIMBING") return;
    if (this.location === "OUTSIDE") {
      this.location = "CLIMBING";
      this.climbProgress = 1;
      this.climbDir = 1;
      this.cameraView = "FIRST_PERSON";
      this.cfg.onHatchSound();
      this.cfg.onToast("Boarding Lander", "Climbing up the aft ladder into the two-room cabin");
      return;
    }
    if (!this.grounded || this.vel.length() > 1.8) {
      this.cfg.onToast("Land First", "Touch down and let the lander settle before climbing out");
      return;
    }
    this.flightMode = "VTOL";
    this.apPhase = "IDLE";
    this.vtolAccel = 0;
    this.cruiseThrottle = 0;
    this.location = "CLIMBING";
    this.climbProgress = 1;
    this.climbDir = -1;
    this.cameraView = "FIRST_PERSON";
    this.cfg.onHatchSound();
  }
  toggleStandOrSit() {
    if (this.location === "OUTSIDE") {
      this.boardOrExit();
      return;
    }
    if (this.location === "CLIMBING") return;
    if (this.location === "PILOT_SEAT") {
      this.location = "WALKING_CABIN";
      this.cameraView = "FIRST_PERSON";
      this.walkLocal.set(0, LANDER_DIM.WALK_EYE_Y, LANDER_DIM.Z1 + 1.05);
      this.walkYaw = Math.PI;
      this.walkPitch = -0.04;
      const modeHint = this.flightMode === "VTOL" && !this.grounded ? "Auto-hover stabilizing while you walk" : "Walk through the bulkhead into the aft observation lounge";
      this.cfg.onToast("Walking Cabin", modeHint);
      return;
    }
    this.location = "PILOT_SEAT";
    this.cameraView = "FIRST_PERSON";
    this.cfg.onToast("Pilot Seat", "Flight controls active \xB7 Space VTOL \xB7 U Cruise \xB7 P Autopilot");
  }
  setFlightMode(mode) {
    if (!this.isInsideShip()) {
      this.location = "PILOT_SEAT";
    }
    if (mode === this.flightMode && mode !== "AUTOPILOT") return;
    this.flightMode = mode;
    if (mode === "VTOL") {
      this.apPhase = "IDLE";
      this.cruiseThrottle = 0;
      this.cfg.onToast("VTOL Mode", "Manual engines \xB7 Space thrust \xB7 Shift boost \xB7 Q/E roll");
    } else if (mode === "CRUISE") {
      this.apPhase = "IDLE";
      const g = this.cfg.groundHeightAt(this.pos.x, this.pos.z, this.pos.y + 0.5);
      this.cruiseTargetAlt = Math.max(this.pos.y, g + 26);
      this.cruiseTargetSpeed = clamp(Math.max(140, Math.hypot(this.vel.x, this.vel.z)), 80, CRUISE_MAX_SPEED);
      this.cfg.onToast("Cruise Mode", "Altitude hold + aft cruise engines \xB7 W/S speed \xB7 X walk around cabin");
    }
  }
  engageAutopilot(target) {
    if (!this.isInsideShip()) {
      this.location = "PILOT_SEAT";
    }
    this.apTarget = target;
    this.flightMode = "AUTOPILOT";
    const dest = this.getDestinationPos(target);
    const horizDist = Math.hypot(dest.x - this.pos.x, dest.z - this.pos.z);
    if (horizDist < 28 && this.grounded && Math.abs(this.pos.y - dest.y) < 12) {
      this.apPhase = "LANDED";
      this.flightMode = "VTOL";
      this.cfg.onToast("Already On Pad", `Lander is already parked at ${target === "TARGET_PAD" ? "Target Pad" : "Home Forecourt"}`);
      return;
    }
    this.apCruiseAlt = Math.max(this.pos.y + 45, dest.y + 85, 220);
    this.apPhase = this.grounded || this.pos.y < this.cfg.groundHeightAt(this.pos.x, this.pos.z, this.pos.y + 1) + 18 ? "LIFTOFF" : "CLIMB";
    const destLabel = target === "TARGET_PAD" ? "Sky City Pad" : "Home Forecourt";
    this.cfg.onToast(`Autopilot \u2192 ${destLabel}`, "Automated liftoff, cruise, and touchdown \xB7 Press X to walk the cabin");
  }
  toggleCameraView() {
    if (this.location === "OUTSIDE") {
      this.cameraView = this.cameraView === "FIRST_PERSON" ? "CHASE_ORBIT" : "FIRST_PERSON";
      return;
    }
    this.cameraView = this.cameraView === "FIRST_PERSON" ? "CHASE_ORBIT" : "FIRST_PERSON";
    this.chaseInit = false;
  }
  getDestinationPos(target) {
    return target === "TARGET_PAD" ? this.cfg.targetPadPos : this.cfg.homePos;
  }
  step(dtRaw, input) {
    const dt = Math.min(dtRaw, 1 / 30);
    const wantHatch = this.location === "CLIMBING" || this.grounded && (this.isNearLadder() || this.isNearHatch()) ? 1 : 0;
    this.hatchOpen += (wantHatch - this.hatchOpen) * Math.min(1, dt * 4.5);
    if (this.location === "CLIMBING") {
      this.climbProgress = Math.max(0, this.climbProgress - dt / 1.25);
      if (this.climbProgress <= 0) {
        if (this.climbDir > 0) {
          this.location = "WALKING_CABIN";
          this.walkLocal.set(0, LANDER_DIM.WALK_EYE_Y, LANDER_DIM.HATCH_Z - 0.72);
          this.walkYaw = 0;
          this.walkPitch = 0;
          this.cfg.onToast("Aft Observation Lounge", "Walk forward through the bulkhead to the Flight Deck, or press X to sit at helm");
        } else {
          this.location = "OUTSIDE";
          this.tmpEul.setFromQuaternion(this.quat, "YXZ");
          const out = this.tmpV.set(0, 0, LANDER_DIM.LADDER_Z + 3.2).applyQuaternion(this.tmpQ.setFromEuler(new THREE.Euler(0, this.tmpEul.y, 0))).add(this.pos);
          this.extPos.set(out.x, this.cfg.groundHeightAt(out.x, out.z, this.pos.y + 1.5), out.z);
          this.extYaw = this.tmpEul.y;
          this.extPitch = 0.08;
        }
      }
      this.stepShipPhysics(dt, null);
      return;
    }
    if (this.cameraView === "CHASE_ORBIT") {
      this.orbitYaw -= input.lookDeltaX;
      this.orbitPitch = clamp(this.orbitPitch - input.lookDeltaY, -0.35, 1.25);
    }
    if (this.location === "OUTSIDE") {
      if (this.cameraView === "FIRST_PERSON") {
        this.extYaw -= input.lookDeltaX;
        this.extPitch = clamp(this.extPitch - input.lookDeltaY, -1.3, 1.35);
      }
      const walkSpeed = input.boost ? 9.5 : 5.2;
      const sinY = Math.sin(this.extYaw);
      const cosY = Math.cos(this.extYaw);
      const moveX = (-sinY * input.forward + cosY * input.strafe) * walkSpeed * dt;
      const moveZ = (-cosY * input.forward - sinY * input.strafe) * walkSpeed * dt;
      this.extPos.x += moveX;
      this.extPos.z += moveZ;
      this.extPos.y = this.cfg.groundHeightAt(this.extPos.x, this.extPos.z, this.extPos.y + 1.5);
      this.stepShipPhysics(dt, null);
      return;
    }
    if (this.location === "WALKING_CABIN") {
      if (this.cameraView === "FIRST_PERSON") {
        this.walkYaw -= input.lookDeltaX;
        this.walkPitch = clamp(this.walkPitch - input.lookDeltaY, -1.25, 1.25);
      }
      const walkSpd = input.boost ? 3.4 : 2.25;
      const sinY = Math.sin(this.walkYaw);
      const cosY = Math.cos(this.walkYaw);
      const nx = this.walkLocal.x + (-sinY * input.forward + cosY * input.strafe) * walkSpd * dt;
      const nz = this.walkLocal.z + (-cosY * input.forward - sinY * input.strafe) * walkSpd * dt;
      const clamped = clampCabinPosition(nx, nz);
      this.walkLocal.x = clamped.x;
      this.walkLocal.z = clamped.z;
      this.walkLocal.y = LANDER_DIM.WALK_EYE_Y;
      this.stepShipPhysics(dt, null);
      return;
    }
    this.stepShipPhysics(dt, input);
  }
  stepShipPhysics(dt, pilotInput) {
    const gAtShip = this.cfg.groundHeightAt(this.pos.x, this.pos.z, this.pos.y + 0.8);
    if (this.flightMode === "AUTOPILOT") {
      this.stepAutopilot(dt, gAtShip);
    } else if (this.flightMode === "CRUISE") {
      this.stepCruise(dt, pilotInput, gAtShip);
    } else {
      this.stepVtol(dt, pilotInput);
    }
    this.vel.y -= GRAVITY * dt;
    const airDrag = this.flightMode === "VTOL" ? 0.04 : 0.015;
    this.vel.multiplyScalar(Math.exp(-dt * airDrag));
    this.pos.addScaledVector(this.vel, dt);
    let maxPen = -Infinity;
    for (let i = 0; i < this.cfg.feetLocal.length; i++) {
      this.tmpV.copy(this.cfg.feetLocal[i]).applyQuaternion(this.quat).add(this.pos);
      const gy = this.cfg.groundHeightAt(this.tmpV.x, this.tmpV.z, this.tmpV.y + 0.8);
      maxPen = Math.max(maxPen, gy - this.tmpV.y);
    }
    const wasGrounded = this.grounded;
    this.grounded = maxPen > -0.06;
    if (maxPen > 0) {
      this.pos.y += maxPen;
      if (!wasGrounded && this.vel.y < -0.75) {
        const impact = clamp(-this.vel.y / 7, 0.12, 1);
        this.legCompression = Math.max(this.legCompression, impact);
        this.shake = Math.max(this.shake, impact * 0.55);
        this.cfg.onTouchdown(impact);
      }
      if (this.vel.y < -7.5) {
        this.shake = 1;
        this.cfg.onToast("Hard Landing", "Ease the drop with Space before touchdown");
        this.vel.y = -this.vel.y * 0.22;
      } else if (this.vel.y < 0) {
        this.vel.y = 0;
      }
      this.vel.x *= Math.exp(-dt * 6.5);
      this.vel.z *= Math.exp(-dt * 6.5);
    }
    if (this.grounded && this.vtolAccel < GRAVITY * 0.92 && this.flightMode !== "AUTOPILOT") {
      this.tmpEul.setFromQuaternion(this.quat, "YXZ");
      this.tmpQ.setFromEuler(new THREE.Euler(0, this.tmpEul.y, 0, "YXZ"));
      this.quat.slerp(this.tmpQ, Math.min(1, dt * 3.5));
      this.angVel.multiplyScalar(Math.exp(-dt * 6));
    }
    this.legCompression *= Math.exp(-dt * 5.2);
    this.shake *= Math.exp(-dt * 4.2);
  }
  stepVtol(dt, input) {
    this.cruiseThrottle += (0 - this.cruiseThrottle) * Math.min(1, dt * 6);
    if (input) {
      const wl = this.tmpV.copy(this.angVel).applyQuaternion(this.tmpQ.copy(this.quat).invert());
      const lookYaw = this.cameraView === "FIRST_PERSON" ? -input.lookDeltaX * 4.6 : 0;
      const lookPitch = this.cameraView === "FIRST_PERSON" ? -input.lookDeltaY * 4.6 : 0;
      wl.y += lookYaw - input.strafe * 1.45 * dt;
      wl.x += lookPitch;
      wl.z -= input.roll * 1.65 * dt;
      wl.multiplyScalar(Math.exp(-dt * 1.45));
      wl.clampLength(0, ANG_LIMIT);
      this.angVel.copy(wl).applyQuaternion(this.quat);
      const ang = this.angVel.length() * dt;
      if (ang > 1e-6) {
        this.quat.premultiply(this.tmpQ.setFromAxisAngle(this.tmpV2.copy(this.angVel).normalize(), ang)).normalize();
      }
      this.tmpUp.set(0, 1, 0).applyQuaternion(this.quat);
      this.tmpFwd.set(0, 0, -1).applyQuaternion(this.quat);
      this.tmpRight.set(1, 0, 0).applyQuaternion(this.quat);
      const wantAccel = input.thrust ? input.boost ? FULL_ACCEL : MAIN_ACCEL : 0;
      this.vtolAccel += (wantAccel - this.vtolAccel) * Math.min(1, dt * 8);
      this.rcsLevel = Math.max(
        this.rcsLevel * Math.exp(-dt * 6),
        clamp(Math.abs(input.forward) + Math.abs(input.strafe) + Math.abs(input.roll) + Math.abs(lookYaw + lookPitch) * 0.4, 0, 1)
      );
      this.vel.addScaledVector(this.tmpUp, this.vtolAccel * dt);
      this.vel.addScaledVector(this.tmpFwd, input.forward * RCS_ACCEL * dt);
    } else {
      if (!this.grounded) {
        this.tmpEul.setFromQuaternion(this.quat, "YXZ");
        this.tmpQ.setFromEuler(new THREE.Euler(0, this.tmpEul.y, 0, "YXZ"));
        this.quat.slerp(this.tmpQ, Math.min(1, dt * 2.8));
        this.angVel.multiplyScalar(Math.exp(-dt * 5));
        const hoverAccel = clamp(GRAVITY - this.vel.y * 1.8, 0, FULL_ACCEL);
        this.vtolAccel += (hoverAccel - this.vtolAccel) * Math.min(1, dt * 6);
        this.tmpUp.set(0, 1, 0).applyQuaternion(this.quat);
        this.vel.addScaledVector(this.tmpUp, this.vtolAccel * dt);
        this.vel.x *= Math.exp(-dt * 0.65);
        this.vel.z *= Math.exp(-dt * 0.65);
        this.rcsLevel *= Math.exp(-dt * 5);
      } else {
        this.vtolAccel += (0 - this.vtolAccel) * Math.min(1, dt * 7);
        this.rcsLevel *= Math.exp(-dt * 6);
      }
    }
  }
  stepCruise(dt, input, groundY) {
    this.tmpEul.setFromQuaternion(this.quat, "YXZ");
    let targetYaw = this.tmpEul.y;
    let bankRoll = 0;
    if (input) {
      this.cruiseTargetSpeed = clamp(this.cruiseTargetSpeed + input.forward * 95 * dt, 30, CRUISE_MAX_SPEED);
      if (input.thrust) this.cruiseTargetAlt += (input.boost ? 55 : 28) * dt;
      if (input.descend) this.cruiseTargetAlt -= 26 * dt;
      const turnRate = -input.strafe * 0.85 + (this.cameraView === "FIRST_PERSON" ? clamp(-input.lookDeltaX * 14, -1.2, 1.2) : 0);
      targetYaw += turnRate * dt;
      bankRoll = clamp(turnRate * 0.28, -0.34, 0.34);
    }
    this.cruiseTargetAlt = Math.max(this.cruiseTargetAlt, groundY + 18);
    const altErr = this.cruiseTargetAlt - this.pos.y;
    const targetPitch = clamp(altErr * 8e-3, -0.14, 0.18);
    this.tmpQ.setFromEuler(new THREE.Euler(targetPitch, targetYaw, bankRoll, "YXZ"));
    this.quat.slerp(this.tmpQ, Math.min(1, dt * 3.8));
    this.angVel.multiplyScalar(Math.exp(-dt * 6));
    const desiredVy = clamp(altErr * 0.85, -24, 34);
    const vertAccel = clamp(GRAVITY + (desiredVy - this.vel.y) * 2.2, 0.25 * GRAVITY, FULL_ACCEL);
    this.vtolAccel += (vertAccel - this.vtolAccel) * Math.min(1, dt * 8);
    this.vel.y += this.vtolAccel * dt;
    this.tmpFwd.set(-Math.sin(targetYaw), 0, -Math.cos(targetYaw)).normalize();
    const desiredVx = this.tmpFwd.x * this.cruiseTargetSpeed;
    const desiredVz = this.tmpFwd.z * this.cruiseTargetSpeed;
    const dvx = desiredVx - this.vel.x;
    const dvz = desiredVz - this.vel.z;
    const accelStep = Math.min(1, dt * 1.45);
    this.vel.x += dvx * accelStep;
    this.vel.z += dvz * accelStep;
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    const wantCruiseVisual = clamp(0.28 + horizSpeed / CRUISE_MAX_SPEED * 0.72 + Math.max(0, (this.cruiseTargetSpeed - horizSpeed) / 140) * 0.35, 0.22, 1);
    this.cruiseThrottle += (wantCruiseVisual - this.cruiseThrottle) * Math.min(1, dt * 5);
    this.rcsLevel = Math.max(this.rcsLevel * Math.exp(-dt * 5), Math.abs(bankRoll) * 0.6);
  }
  stepAutopilot(dt, groundY) {
    const dest = this.getDestinationPos(this.apTarget);
    const dx = dest.x - this.pos.x;
    const dz = dest.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const altAgl = this.pos.y - groundY;
    const targetHeading = Math.atan2(-dx, -dz);
    this.tmpEul.setFromQuaternion(this.quat, "YXZ");
    let desiredYaw = this.tmpEul.y;
    let desiredPitch = 0;
    let desiredRoll = 0;
    let desiredVx = 0;
    let desiredVz = 0;
    let desiredVy = 0;
    let wantCruise = 0;
    if (this.apPhase === "LIFTOFF") {
      desiredVy = 14;
      desiredVx = 0;
      desiredVz = 0;
      if (altAgl > 24) {
        this.apPhase = "CLIMB";
      }
    } else if (this.apPhase === "CLIMB") {
      const yawErr = wrapAngle(targetHeading - this.tmpEul.y);
      desiredYaw = this.tmpEul.y + clamp(yawErr, -1.1 * dt, 1.1 * dt);
      desiredRoll = clamp(yawErr * 0.3, -0.25, 0.25);
      desiredPitch = 0.08;
      desiredVy = clamp((this.apCruiseAlt - this.pos.y) * 0.42, -16, 36);
      const spd = Math.min(130, dist * 0.45);
      const dirX = dist > 1 ? dx / dist : 0;
      const dirZ = dist > 1 ? dz / dist : 0;
      desiredVx = dirX * spd;
      desiredVz = dirZ * spd;
      wantCruise = 0.45;
      if (Math.abs(yawErr) < 0.22 && (this.pos.y >= this.apCruiseAlt - 30 || dist < 900)) {
        this.apPhase = dist < 850 ? "APPROACH" : "CRUISE";
      }
    } else if (this.apPhase === "CRUISE") {
      const yawErr = wrapAngle(targetHeading - this.tmpEul.y);
      desiredYaw = this.tmpEul.y + clamp(yawErr, -0.95 * dt, 0.95 * dt);
      desiredRoll = clamp(yawErr * 0.28, -0.22, 0.22);
      const corridorY = Math.max(this.apCruiseAlt, groundY + 45);
      desiredVy = clamp((corridorY - this.pos.y) * 0.45, -24, 34);
      desiredPitch = clamp(desiredVy * 4e-3, -0.1, 0.12);
      const dirX = dist > 1 ? dx / dist : 0;
      const dirZ = dist > 1 ? dz / dist : 0;
      const cruiseSpd = clamp(dist * 0.36, 90, AP_CRUISE_SPEED);
      desiredVx = dirX * cruiseSpd;
      desiredVz = dirZ * cruiseSpd;
      wantCruise = clamp(0.45 + cruiseSpd / AP_CRUISE_SPEED * 0.55, 0.4, 1);
      if (dist < 820) {
        this.apPhase = "APPROACH";
      }
    } else if (this.apPhase === "APPROACH") {
      const yawErr = wrapAngle(targetHeading - this.tmpEul.y);
      desiredYaw = dist > 18 ? this.tmpEul.y + clamp(yawErr, -0.85 * dt, 0.85 * dt) : this.tmpEul.y;
      const hoverY = dest.y + Math.max(22, Math.min(95, dist * 0.14));
      desiredVy = clamp((hoverY - this.pos.y) * 0.52, -22, 22);
      const approachSpd = clamp(dist * 0.26, 0, 120);
      const dirX = dist > 0.5 ? dx / dist : 0;
      const dirZ = dist > 0.5 ? dz / dist : 0;
      desiredVx = dirX * approachSpd;
      desiredVz = dirZ * approachSpd;
      const curHoriz = Math.hypot(this.vel.x, this.vel.z);
      desiredPitch = clamp((curHoriz - approachSpd) * 8e-3, -0.05, 0.16);
      wantCruise = approachSpd > 32 ? clamp(approachSpd / 160, 0.1, 0.45) : 0;
      if (dist < 10 && Math.hypot(this.vel.x, this.vel.z) < 4.5 && Math.abs(this.pos.y - (dest.y + 22)) < 14) {
        this.apPhase = "DESCENT";
      }
    } else if (this.apPhase === "DESCENT") {
      desiredYaw = this.tmpEul.y;
      desiredPitch = 0;
      desiredRoll = 0;
      desiredVx = clamp(dx * 0.85, -8, 8);
      desiredVz = clamp(dz * 0.85, -8, 8);
      const padClearance = this.pos.y - dest.y;
      desiredVy = padClearance > 8 ? -4.2 : -1.55;
      wantCruise = 0;
      if (this.grounded && padClearance < 1.2) {
        this.apPhase = "LANDED";
        this.flightMode = "VTOL";
        this.vtolAccel = 0;
        this.cruiseThrottle = 0;
        const name = this.apTarget === "TARGET_PAD" ? "Sky City Pad" : "Home Forecourt";
        this.cfg.onToast(`Touchdown \xB7 ${name}`, "Autopilot disengaged \xB7 Press F near the aft hatch to climb down");
        return;
      }
    }
    this.tmpQ.setFromEuler(new THREE.Euler(desiredPitch, desiredYaw, desiredRoll, "YXZ"));
    this.quat.slerp(this.tmpQ, Math.min(1, dt * 3.4));
    this.angVel.multiplyScalar(Math.exp(-dt * 6));
    const vertAccel = clamp(GRAVITY + (desiredVy - this.vel.y) * 2.4, 0.15 * GRAVITY, FULL_ACCEL);
    this.vtolAccel += (vertAccel - this.vtolAccel) * Math.min(1, dt * 7);
    this.vel.y += this.vtolAccel * dt;
    const hGain = this.apPhase === "DESCENT" ? 2.8 : 1.5;
    this.vel.x += (desiredVx - this.vel.x) * Math.min(1, dt * hGain);
    this.vel.z += (desiredVz - this.vel.z) * Math.min(1, dt * hGain);
    this.cruiseThrottle += (wantCruise - this.cruiseThrottle) * Math.min(1, dt * 5);
    this.rcsLevel = Math.max(this.rcsLevel * Math.exp(-dt * 5), this.apPhase === "APPROACH" || this.apPhase === "DESCENT" ? 0.35 : 0.08);
  }
  updateCamera(camera, dt) {
    const sh = this.shake * 0.075 + this.vtolAccel / FULL_ACCEL * 0.015 + this.cruiseThrottle * 0.012;
    const jig = () => (Math.random() - 0.5) * sh;
    const speed = this.vel.length();
    const targetFov = this.cameraView === "CHASE_ORBIT" ? 58 + clamp(speed / 40, 0, 14) : 68 + clamp(speed / 50, 0, 10);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 4);
      camera.updateProjectionMatrix();
    }
    if (this.cameraView === "CHASE_ORBIT") {
      const center = this.tmpV.set(0, 4.4, 0.2).applyQuaternion(this.quat).add(this.pos);
      const dist = this.orbitDist;
      const cosP = Math.cos(this.orbitPitch);
      const want = this.tmpV2.set(
        center.x + Math.sin(this.orbitYaw) * cosP * dist,
        center.y + Math.sin(this.orbitPitch) * dist,
        center.z + Math.cos(this.orbitYaw) * cosP * dist
      );
      const g = this.cfg.groundHeightAt(want.x, want.z, want.y) + 1.1;
      if (want.y < g) want.y = g;
      if (!this.chaseInit) {
        this.chaseCamPos.copy(want);
        this.chaseInit = true;
      } else {
        this.chaseCamPos.lerp(want, Math.min(1, dt * 8));
      }
      camera.position.set(this.chaseCamPos.x + jig(), this.chaseCamPos.y + jig(), this.chaseCamPos.z);
      camera.lookAt(center);
      return;
    }
    if (this.location === "OUTSIDE") {
      camera.position.set(this.extPos.x, this.extPos.y + 1.68, this.extPos.z);
      camera.quaternion.setFromEuler(new THREE.Euler(this.extPitch, this.extYaw, 0, "YXZ"));
      return;
    }
    if (this.location === "CLIMBING") {
      const k = this.climbDir > 0 ? 1 - this.climbProgress : this.climbProgress;
      const foot = this.tmpV.set(0, 1.65, LANDER_DIM.LADDER_Z).applyQuaternion(this.quat).add(this.pos);
      const top = this.tmpV2.set(0, LANDER_DIM.WALK_EYE_Y, LANDER_DIM.HATCH_Z - 0.72).applyQuaternion(this.quat).add(this.pos);
      camera.position.copy(foot).lerp(top, k);
      this.tmpEul.setFromQuaternion(this.quat, "YXZ");
      camera.quaternion.setFromEuler(
        new THREE.Euler(0.75 * (1 - Math.abs(k - 0.5) * 2), this.tmpEul.y, 0, "YXZ")
      );
      return;
    }
    if (this.location === "WALKING_CABIN") {
      const worldEye = this.tmpV.copy(this.walkLocal).applyQuaternion(this.quat).add(this.pos);
      camera.position.set(worldEye.x + jig(), worldEye.y + jig(), worldEye.z);
      this.tmpQ.setFromEuler(new THREE.Euler(this.walkPitch, this.walkYaw, 0, "YXZ"));
      camera.quaternion.copy(this.quat).multiply(this.tmpQ);
      return;
    }
    const seatWorld = this.tmpV.copy(LANDER_DIM.SEAT_EYE).applyQuaternion(this.quat).add(this.pos);
    camera.position.set(seatWorld.x + jig(), seatWorld.y + jig(), seatWorld.z);
    this.tmpQ.setFromEuler(new THREE.Euler(-0.07, 0, 0, "YXZ"));
    camera.quaternion.copy(this.quat).multiply(this.tmpQ);
  }
  getTelemetry() {
    const dest = this.getDestinationPos(this.apTarget);
    const px = dest.x - this.pos.x;
    const pz = dest.z - this.pos.z;
    const dist = Math.hypot(px, pz);
    const dh = dest.y - this.pos.y;
    const g = this.cfg.groundHeightAt(this.pos.x, this.pos.z, this.pos.y + 0.5);
    this.tmpEul.setFromQuaternion(this.quat, "YXZ");
    this.tmpFwd.set(0, 0, -1).applyQuaternion(this.quat);
    const relAngle = Math.atan2(px, pz) - Math.atan2(this.tmpFwd.x, this.tmpFwd.z);
    return {
      alt: Math.max(0, this.pos.y - g),
      vs: this.vel.y,
      spd: this.vel.length(),
      vtolThr: clamp(this.vtolAccel / FULL_ACCEL, 0, 1),
      cruiseThr: clamp(this.cruiseThrottle, 0, 1),
      pitch: this.tmpEul.x,
      roll: this.tmpEul.z,
      mode: this.flightMode,
      apPhase: this.apPhase,
      targetName: this.apTarget === "TARGET_PAD" ? "PAD" : "HOME",
      targetDist: dist,
      targetRelAngle: relAngle,
      targetDh: dh,
      shipPos: this.pos,
      homePos: this.cfg.homePos,
      padPos: this.cfg.targetPadPos,
      headingYaw: this.tmpEul.y
    };
  }
  getSnapshot() {
    const tel = this.getTelemetry();
    const tilt = Math.acos(clamp(this.tmpUp.set(0, 1, 0).applyQuaternion(this.quat).y, -1, 1)) * 57.2958;
    let currentRoom = "EXTERIOR";
    if (this.location === "PILOT_SEAT") {
      currentRoom = "FLIGHT DECK";
    } else if (this.location === "WALKING_CABIN") {
      currentRoom = this.walkLocal.z < -0.7 ? "FLIGHT DECK" : this.walkLocal.z > 0.7 ? "AFT LOUNGE" : "CORRIDOR";
    }
    return {
      location: this.location,
      flightMode: this.flightMode,
      cameraView: this.cameraView,
      apTarget: this.apTarget,
      apPhase: this.apPhase,
      altitudeAgl: tel.alt,
      verticalSpeed: tel.vs,
      speed: tel.spd,
      tiltDeg: tilt,
      vtolThrottle: tel.vtolThr,
      cruiseThrottle: tel.cruiseThr,
      cruiseTargetSpeed: this.cruiseTargetSpeed,
      grounded: this.grounded,
      nearLadder: this.isNearLadder(),
      nearSeat: this.isNearSeat(),
      nearHatch: this.isNearHatch(),
      targetDist: tel.targetDist,
      targetDh: tel.targetDh,
      targetName: this.apTarget === "TARGET_PAD" ? "Sky City Pad" : "Home Forecourt",
      currentRoom
    };
  }
};

// src/landerAudio.ts
var LanderAudio = class {
  ctx = null;
  noiseBuf = null;
  master = null;
  vtolFilter = null;
  vtolGain = null;
  rumbleOsc = null;
  rumbleGain = null;
  cruiseOsc = null;
  cruiseFilter = null;
  cruiseGain = null;
  rcsGain = null;
  cabinGain = null;
  wasLit = false;
  wasCruiseLit = false;
  muted = false;
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    this.ctx = ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.42;
    master.connect(ctx.destination);
    this.master = master;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 260;
    const g1 = ctx.createGain();
    g1.gain.value = 0;
    src.connect(lp).connect(g1).connect(master);
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 40;
    const lp2 = ctx.createBiquadFilter();
    lp2.type = "lowpass";
    lp2.frequency.value = 140;
    const g2 = ctx.createGain();
    g2.gain.value = 0;
    osc.connect(lp2).connect(g2).connect(master);
    const cOsc = ctx.createOscillator();
    cOsc.type = "triangle";
    cOsc.frequency.value = 84;
    const cSrc = ctx.createBufferSource();
    cSrc.buffer = buf;
    cSrc.loop = true;
    const cFilt = ctx.createBiquadFilter();
    cFilt.type = "bandpass";
    cFilt.frequency.value = 520;
    cFilt.Q.value = 1.4;
    const gC = ctx.createGain();
    gC.gain.value = 0;
    cOsc.connect(cFilt);
    cSrc.connect(cFilt);
    cFilt.connect(gC).connect(master);
    const rSrc = ctx.createBufferSource();
    rSrc.buffer = buf;
    rSrc.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2600;
    const g3 = ctx.createGain();
    g3.gain.value = 0;
    rSrc.connect(hp).connect(g3).connect(master);
    const cabSrc = ctx.createBufferSource();
    cabSrc.buffer = buf;
    cabSrc.loop = true;
    const cabBp = ctx.createBiquadFilter();
    cabBp.type = "bandpass";
    cabBp.frequency.value = 210;
    cabBp.Q.value = 0.8;
    const gCab = ctx.createGain();
    gCab.gain.value = 0;
    cabSrc.connect(cabBp).connect(gCab).connect(master);
    src.start();
    osc.start();
    cOsc.start();
    cSrc.start();
    rSrc.start();
    cabSrc.start();
    this.vtolFilter = lp;
    this.vtolGain = g1;
    this.rumbleOsc = osc;
    this.rumbleGain = g2;
    this.cruiseOsc = cOsc;
    this.cruiseFilter = cFilt;
    this.cruiseGain = gC;
    this.rcsGain = g3;
    this.cabinGain = gCab;
  }
  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.05);
    }
  }
  burst(type, f0, f1, len, vol) {
    if (!this.ctx || !this.noiseBuf || !this.master || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const fl = this.ctx.createBiquadFilter();
    fl.type = type;
    fl.Q.value = type === "bandpass" ? 3 : 0.8;
    fl.frequency.setValueAtTime(f0, now);
    fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + len);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(1e-3, vol), now);
    g.gain.exponentialRampToValueAtTime(5e-4, now + len);
    n.connect(fl).connect(g).connect(this.master);
    n.start(now, Math.random() * 1.4);
    n.stop(now + len + 0.05);
  }
  playTouchdown(intensity) {
    const k = Math.min(1, Math.max(0.1, intensity));
    this.burst("lowpass", 145, 55, 0.36, k * 0.85);
    this.burst("bandpass", 2200, 1650, 0.14, k * 0.28);
  }
  playHatchClick() {
    this.burst("bandpass", 1100, 420, 0.16, 0.25);
  }
  update(params) {
    if (!this.ctx || this.ctx.state !== "running" || !this.vtolFilter || !this.vtolGain || !this.rumbleOsc || !this.rumbleGain || !this.cruiseOsc || !this.cruiseFilter || !this.cruiseGain || !this.rcsGain || !this.cabinGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const near = 1 / (1 + Math.max(0, params.camDistance - 8) / 28);
    const cabMuffle = params.insideCabin ? 0.58 : 1;
    const k = params.vtolThrust;
    const c = params.cruiseThrust;
    this.vtolFilter.frequency.setTargetAtTime((220 + k * 880) * (params.insideCabin ? 0.62 : 1), now, 0.08);
    this.vtolGain.gain.setTargetAtTime(k * 0.42 * near * cabMuffle, now, 0.06);
    this.rumbleOsc.frequency.setTargetAtTime(36 + k * 20 + c * 10, now, 0.1);
    this.rumbleGain.gain.setTargetAtTime(Math.min(0.28, (k * 0.22 + c * 0.14) * near), now, 0.07);
    this.cruiseOsc.frequency.setTargetAtTime(76 + c * 52, now, 0.12);
    this.cruiseFilter.frequency.setTargetAtTime((380 + c * 740) * (params.insideCabin ? 0.65 : 1), now, 0.1);
    this.cruiseGain.gain.setTargetAtTime(c * 0.26 * near * cabMuffle, now, 0.08);
    this.rcsGain.gain.setTargetAtTime(Math.min(0.11, params.rcsLevel * 0.12) * near * cabMuffle, now, 0.03);
    this.cabinGain.gain.setTargetAtTime(params.insideCabin ? 0.045 : 0, now, 0.25);
    const lit = k > 0.08;
    if (lit && !this.wasLit) {
      this.burst("lowpass", 90, 820, 0.42, 0.45 * near * cabMuffle);
    }
    this.wasLit = lit;
    const cLit = c > 0.15;
    if (cLit && !this.wasCruiseLit) {
      this.burst("bandpass", 240, 1200, 0.55, 0.35 * near * cabMuffle);
    }
    this.wasCruiseLit = cLit;
  }
  dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
};
return { 
  LANDER_DIM,
  LanderAudio,
  LanderFlightSim,
  buildLanderMesh,
  hash2D
 };
})();

// Adapter: gives Gemini's lander the same surface the lobby uses for ours
// (st, pose, drive, view, board, engage, label, ladder, hud, root).
// Turned on with ?lander=gemini; ours stays the default.
function makeGeminiLander({ R, me, toast, floor, PAD, night, home = { x: 6, z: -15, yaw: 0.35 } }) {
  const { buildLanderMesh, LanderFlightSim, LanderAudio, LANDER_DIM } = GeminiLander;
  // No shadow maps for this lander (they were the heaviest part); adds its own root and glow to R.
  const rig = buildLanderMesh(R, false);
  const audio = new LanderAudio();
  const sim = new LanderFlightSim({
    homePos: new THREE.Vector3(home.x, floor(home.x, home.z, 1), home.z),
    homeYaw: home.yaw,
    targetPadPos: new THREE.Vector3(PAD.x, PAD.y, PAD.z),
    targetPadHalf: PAD.half,
    groundHeightAt: (x, z, refY) => floor(x, z, refY),
    feetLocal: rig.feetLocal,
    onToast: (t, b) => toast(t, b),
    onTouchdown: (k) => audio.playTouchdown(k),
    onHatchSound: () => audio.playHatchClick(),
  });
  const cam = new THREE.PerspectiveCamera();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const tmpV = new THREE.Vector3();
  let lastDt = 1 / 60;
  let prevLoc = sim.location;

  const st = {
    pos: sim.pos, vel: sim.vel, q: sim.quat,
    flying: false, climb: 0, seated: false, grounded: true,
    near: false, view: 0, welcomed: false,
  };
  const sync = () => {
    const loc = sim.location;
    st.flying = loc !== "OUTSIDE";
    st.climb = loc === "CLIMBING" ? 1 : 0;
    st.seated = loc === "PILOT_SEAT";
    st.grounded = sim.grounded;
  };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  return {
    st, root: rig.root,
    ladder: () => sim.getLadderWorldPos(new THREE.Vector3()),
    hud() {}, // its own cockpit screen shows the telemetry
    pose(t, dt) {
      sync();
      const ground = floor(sim.pos.x, sim.pos.z, sim.pos.y + 0.5);
      rig.root.position.copy(sim.pos);
      rig.root.quaternion.copy(sim.quat);
      // Animate only when we're near it: far away the flames and dust are unseen work.
      const near = sim.isInsideShip() || Math.hypot(me.x - sim.pos.x, me.z - sim.pos.z) < 90;
      if (near) rig.updateVisuals({
        t, dt,
        vtolThrottle: clamp01(sim.vtolAccel / (2.6 * 6.5)),
        cruiseThrottle: sim.cruiseThrottle,
        rcsLevel: sim.rcsLevel,
        nightFactor: night ? night() : 0,
        legCompression: sim.legCompression,
        hatchOpen: sim.hatchOpen,
        altitudeAgl: sim.pos.y - ground,
        groundY: ground,
        worldPos: sim.pos,
        insideCabin: sim.isInsideShip(),
      });
      if (sim.isInsideShip()) rig.drawScreens(sim.getTelemetry());
      if (audio.ctx) {
        audio.update({
          vtolThrust: clamp01(sim.vtolAccel / (2.6 * 6.5)),
          cruiseThrust: sim.cruiseThrottle,
          rcsLevel: sim.rcsLevel,
          camDistance: sim.isInsideShip() ? 8 : 30,
          insideCabin: sim.isInsideShip(),
        });
      }
    },
    // Takes the controls while you're inside; hands back the walk outside.
    drive(dt, input) {
      lastDt = dt;
      const loc = sim.location;
      if (loc === "OUTSIDE") {
        if (prevLoc !== "OUTSIDE") {
          // just stepped off the ladder: put the player at the foot of it
          euler.setFromQuaternion(sim.quat, "YXZ");
          const out = tmpV.set(0, 0, LANDER_DIM.LADDER_Z + 3.2)
            .applyQuaternion(cam.quaternion.setFromEuler(new THREE.Euler(0, euler.y, 0)))
            .add(sim.pos);
          me.x = out.x; me.z = out.z; me.y = floor(out.x, out.z, sim.pos.y + 1); me.yaw = euler.y; me.pitch = 0;
        }
        prevLoc = loc;
        return false;
      }
      prevLoc = loc;
      // Take the mouse look only while we fly (outside, the lobby walks with it).
      const lookX = -me.yaw, lookY = -me.pitch; // same sign convention as our lander
      me.yaw = 0; me.pitch = 0;
      sim.cameraView = st.view === 1 ? "CHASE_ORBIT" : "FIRST_PERSON";
      sim.step(dt, {
        forward: input.pedal || 0,
        strafe: input.steer || 0,
        roll: input.roll || 0,
        thrust: !!input.brake,
        descend: false,
        boost: !!input.boost,
        lookDeltaX: lookX,
        lookDeltaY: lookY,
      });
      return true;
    },
    // Camera for the lobby: the sim's own camera, in lobby coordinates.
    view() {
      sim.updateCamera(cam, lastDt);
      euler.setFromQuaternion(cam.quaternion, "YXZ");
      return { x: cam.position.x, y: cam.position.y, z: cam.position.z, yaw: euler.y, pitch: euler.x, roll: euler.z };
    },
    // F does what it does in ours: climb in, sit at the helm, stand up, climb out at the hatch.
    board() {
      const loc = sim.location;
      if (loc === "OUTSIDE") {
        if (!st.near) return;
        audio.unlock();
        sim.boardOrExit();
      } else if (loc === "PILOT_SEAT" || sim.isNearSeat()) sim.toggleStandOrSit();
      else if (sim.isNearHatch()) sim.boardOrExit();
    },
    toggleSeat() { sim.toggleStandOrSit(); },
    engage(mode) {
      if (!sim.isInsideShip()) return;
      if (mode === "cruise") {
        sim.setFlightMode(sim.flightMode === "CRUISE" ? "VTOL" : "CRUISE");
      } else if (sim.flightMode === "AUTOPILOT") {
        sim.setFlightMode("VTOL");
      } else {
        const nearPad = Math.hypot(sim.pos.x - PAD.x, sim.pos.z - PAD.z) < 500;
        sim.engageAutopilot(nearPad ? "HOME_PAD" : "TARGET_PAD");
      }
    },
    label() {
      if (!st.flying) return st.near ? "Climb in" : "";
      if (sim.location === "CLIMBING") return "";
      if (sim.location === "PILOT_SEAT") return "Stand up";
      if (sim.isNearSeat()) return "Take the seat";
      if (sim.isNearHatch()) return sim.grounded ? "Climb out" : "";
      return "";
    },
  };
}