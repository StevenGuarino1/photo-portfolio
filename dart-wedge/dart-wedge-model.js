// Dart Wedge — Pass 2 Cleanup, Sculpted Details, Procedural Aerospace PBR & Live Booster Animations
// Unified manufacturer language: ceramic-sand aircraft skin + brushed graphite-titanium FAST-Pack + terracotta stripes.
// Coordinate convention: +Z = forward nose, +Y = up, +X = pilot's left. Units = metres.

import * as THREE from 'three';

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mkCanvasTex(w, h, draw, isColor = true, repX = 1, repY = 1) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 4;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function loftSections(sections, radialSegs = 32, capStart = true, capEnd = true) {
  const pos = [], uvs = [], idx = [];
  const nS = sections.length;

  const ringPoint = (sec, t) => {
    const a = t * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const p = sec.power ?? 2.2;
    let x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * sec.rx;
    let y = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * sec.ry;
    if (sec.bottomFlat && y < -sec.ry * sec.bottomFlat) y = -sec.ry * sec.bottomFlat;
    if (sec.topFlat && y > sec.ry * sec.topFlat) y = sec.ry * sec.topFlat;
    return [x, sec.y + y, sec.z];
  };

  for (let s = 0; s < nS; s++) {
    const vCoord = s / Math.max(1, nS - 1);
    for (let r = 0; r <= radialSegs; r++) {
      const [px, py, pz] = ringPoint(sections[s], r / radialSegs);
      pos.push(px, py, pz);
      uvs.push(r / radialSegs, vCoord);
    }
  }

  const stride = radialSegs + 1;
  for (let s = 0; s < nS - 1; s++) {
    for (let r = 0; r < radialSegs; r++) {
      const a = s * stride + r, b = a + 1, c = (s + 1) * stride + r, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }

  if (capStart) {
    const s0 = sections[0], cIdx = pos.length / 3;
    pos.push(0, s0.y, s0.z); uvs.push(0.5, 0);
    for (let r = 0; r < radialSegs; r++) idx.push(cIdx, r + 1, r);
  }
  if (capEnd) {
    const sL = sections[nS - 1], base = (nS - 1) * stride, cIdx = pos.length / 3;
    pos.push(0, sL.y, sL.z); uvs.push(0.5, 1);
    for (let r = 0; r < radialSegs; r++) idx.push(cIdx, base + r, base + r + 1);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function loftArch(sections, radialSegs = 28, thickness = 0.018) {
  const pos = [], idx = [];
  const nS = sections.length;

  const evalArc = (sec, t, offset) => {
    const a = t * Math.PI, ca = Math.cos(a), sa = Math.sin(a), p = sec.power ?? 2.2;
    const rx = Math.max(0.02, sec.rx + offset), ry = Math.max(0.02, sec.ry + offset);
    return [
      Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx,
      sec.y + Math.pow(Math.abs(sa), 2 / p) * ry,
      sec.z,
    ];
  };

  const stride = radialSegs + 1;
  for (let s = 0; s < nS; s++) for (let r = 0; r <= radialSegs; r++) pos.push(...evalArc(sections[s], r / radialSegs, 0));
  for (let s = 0; s < nS - 1; s++) for (let r = 0; r < radialSegs; r++) {
    const a = s * stride + r, b = a + 1, c = (s + 1) * stride + r, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }

  if (thickness > 0) {
    const off = pos.length / 3;
    for (let s = 0; s < nS; s++) for (let r = 0; r <= radialSegs; r++) pos.push(...evalArc(sections[s], r / radialSegs, -thickness));
    for (let s = 0; s < nS - 1; s++) for (let r = 0; r < radialSegs; r++) {
      const a = off + s * stride + r, b = a + 1, c = off + (s + 1) * stride + r, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function makeWing(pts2D, thick = 0.06, bevel = 0.018, mirrorX = false) {
  // Mirror in 2D BEFORE extrusion (and reverse point order to keep CCW outward normals — NEVER negative-scale BufferGeometry!)
  const pts = mirrorX ? pts2D.slice().reverse().map(([x, y]) => [-x, y]) : pts2D;
  const sh = new THREE.Shape();
  pts.forEach(([x, y], i) => (i === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: thick, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3,
  });
  g.translate(0, 0, -thick * 0.5);
  return g;
}

// Volumetric layered plasma exhaust plume (inner hot core + mid glow + outer soft halo + Mach shock rings!)
function buildPlume(baseRx, baseRy, baseLen, coreCol, midCol, outerCol) {
  const grp = new THREE.Group();

  const mkCone = (rx, ry, len, col, op) => {
    const g = new THREE.ConeGeometry(1.0, len, 18, 1, true);
    g.rotateX(-Math.PI * 0.5); // tip points -Z (aft!)
    g.scale(rx, ry, 1);
    g.translate(0, 0, -len * 0.5);
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: op,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
  };

  const outer = mkCone(baseRx * 1.12, baseRy * 1.12, baseLen * 1.15, outerCol, 0.24);
  const mid   = mkCone(baseRx * 0.84, baseRy * 0.84, baseLen * 0.88, midCol,   0.46);
  const core  = mkCone(baseRx * 0.52, baseRy * 0.52, baseLen * 0.56, coreCol,  0.82);

  // Subtle Mach shock-diamond rings pulsing inside the exhaust stream
  const diamonds = [];
  for (let i = 0; i < 3; i++) {
    const sc = 1 - i * 0.24;
    const dGeo = new THREE.OctahedronGeometry(1, 0);
    dGeo.scale(baseRx * 0.42 * sc, baseRy * 0.42 * sc, baseLen * 0.14 * sc);
    const dm = new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({
      color: coreCol, transparent: true, opacity: 0.55 * sc,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    dm.position.z = -(0.22 + i * 0.26) * baseLen;
    grp.add(dm);
    diamonds.push(dm);
  }

  grp.add(outer, mid, core);
  return { grp, outer, mid, core, diamonds };
}

// Round X-34 Cruise Turbine with Spinning Radial Fan Blades, 2-Axis Gimbaled Vector Nozzle & Volumetric Cyan Plume!
function buildCruiseTurbine(len, rad, mats, glowMat, side = 0) {
  const grp = new THREE.Group();
  const h = len * 0.5;
  const prof = [
    new THREE.Vector2(rad * 0.74, -h + 0.02),
    new THREE.Vector2(rad * 0.88, -h + 0.14),
    new THREE.Vector2(rad * 1.00, -h * 0.25),
    new THREE.Vector2(rad * 1.02,  h * 0.45),
    new THREE.Vector2(rad * 0.92,  h * 0.92),
    new THREE.Vector2(rad * 0.78,  h * 1.00),
    new THREE.Vector2(rad * 0.70,  h * 0.84),
  ];
  const bodyGeo = new THREE.LatheGeometry(prof, 30);
  bodyGeo.rotateX(Math.PI * 0.5);
  const body = new THREE.Mesh(bodyGeo, mats.titanium);
  body.castShadow = body.receiveShadow = true;
  grp.add(body);

  for (const rz of [-h * 0.45, h * 0.48]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.03, rad * 0.068, 10, 30), mats.bronze);
    ring.position.z = rz;
    grp.add(ring);
  }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.035, rad * 1.01, len * 0.14, 26, 1, true).rotateX(Math.PI * 0.5), mats.accent);
  band.position.z = h * 0.62;
  grp.add(band);

  // Machined bronze aft gimbal socket ring + 4 exterior actuator fairings anchoring the 2-axis vectoring nozzle
  const gimbalRing = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.77, rad * 0.058, 10, 24), mats.bronze);
  gimbalRing.position.z = -h + 0.015;
  grp.add(gimbalRing);
  for (let a = 0; a < 4; a++) {
    const ang = (a / 4) * Math.PI * 2 + Math.PI * 0.25;
    const act = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.14), mats.graphite);
    act.position.set(Math.cos(ang) * rad * 0.86, Math.sin(ang) * rad * 0.86, -h + 0.06);
    act.rotation.z = ang;
    grp.add(act);
  }

  // 2-AXIS GIMBALED THRUST-VECTORING NOZZLE ASSEMBLY (pivots in pitch + yaw/roll with bike steering!)
  const nozzlePivot = new THREE.Group();
  nozzlePivot.position.set(0, 0, -h + 0.01);
  grp.add(nozzlePivot);

  // Converging-diverging titanium gimbal bell + dark throat
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.65, rad * 0.77, 0.17, 22).rotateX(Math.PI * 0.5), mats.titanium);
  bell.position.z = -0.075;
  nozzlePivot.add(bell);

  const throat = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.60, rad * 0.70, 0.18, 20).rotateX(Math.PI * 0.5), mats.darkVoid);
  throat.position.z = -0.05;
  nozzlePivot.add(throat);

  // 8 Overlapping graphite vectoring exhaust petals around the aft nozzle lip
  const petalGeo = new THREE.BoxGeometry(rad * 0.34, 0.016, 0.15);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(petalGeo, mats.graphite);
    pet.position.set(Math.cos(a) * rad * 0.70, Math.sin(a) * rad * 0.70, -0.095);
    pet.rotation.z = a + Math.PI * 0.5;
    pet.rotation.x = 0.14;
    nozzlePivot.add(pet);
  }

  const glow = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.58, 24), glowMat);
  glow.rotation.y = Math.PI; glow.position.z = -0.155;
  nozzlePivot.add(glow);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.59, rad * 0.050, 8, 24), glowMat);
  glowRing.position.z = -0.160;
  nozzlePivot.add(glowRing);

  const spike = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.20, rad * 0.72, 14).rotateX(-Math.PI * 0.5), mats.graphite);
  spike.position.z = -0.175;
  nozzlePivot.add(spike);

  // Volumetric cyan cruise exhaust plume mounted directly on nozzlePivot so plume vectors WITH nozzle!
  const plume = buildPlume(rad * 0.58, rad * 0.58, 1.35, 0xe8fbff, 0x58d4ff, 0x1a78cc);
  plume.grp.position.z = -0.165;
  nozzlePivot.add(plume.grp);

  // Front intake dark backing + 3 radial inlet stator struts + SPINNING 10-BLADE COMPRESSOR FAN + BRONZE SPINNER!
  const inDark = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.73, 22), mats.darkVoid);
  inDark.position.z = h * 0.78;
  grp.add(inDark);

  // 3 Stationary bronze inlet guide vanes anchoring the central hub cleanly to the outer cowling
  for (let sv = 0; sv < 3; sv++) {
    const a = (sv / 3) * Math.PI * 2 + Math.PI * 0.5;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.56, 0.016, 0.055), mats.bronze);
    vane.position.set(Math.cos(a) * rad * 0.44, Math.sin(a) * rad * 0.44, h * 0.91);
    vane.rotation.z = a;
    grp.add(vane);
  }

  const fanGrp = new THREE.Group();
  fanGrp.position.z = h * 0.85;
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.24, rad * 0.54, 16).rotateX(Math.PI * 0.5), mats.bronze);
  spinner.position.z = 0.04;
  fanGrp.add(spinner);
  const bladeGeo = new THREE.BoxGeometry(rad * 0.52, rad * 0.09, 0.014);
  for (let b = 0; b < 10; b++) {
    const a = (b / 10) * Math.PI * 2;
    const bl = new THREE.Mesh(bladeGeo, mats.titanium);
    bl.position.set(Math.cos(a) * rad * 0.42, Math.sin(a) * rad * 0.42, 0);
    bl.rotation.z = a;
    bl.rotation.x = 0.48; // pitched turbine blade!
    fanGrp.add(bl);
  }
  grp.add(fanGrp);

  return { grp, fanGrp, nozzlePivot, plume, side };
}

// Sculpted Armored Chamfered-Square FAST-Pack Booster with LIVE ANIMATED 2D THRUST-VECTORING PETALS & AFTERBURNER PLUME!
function buildArmoredBooster(len, w, h, mats, glowMat, side) {
  const grp = new THREE.Group();
  const hl = len * 0.5, rx = w * 0.5, ry = h * 0.5;

  const bodyGeo = loftSections([
    { z: -hl - 0.04, y: 0, rx: rx * 0.86, ry: ry * 0.78, power: 5.5 },
    { z: -hl * 0.35, y: 0, rx: rx * 0.98, ry: ry * 0.96, power: 5.5 },
    { z:  hl * 0.65, y: 0, rx: rx * 1.02, ry: ry * 1.00, power: 5.5 },
    { z:  hl * 0.98, y: 0, rx: rx * 0.96, ry: ry * 0.92, power: 5.5 },
  ], 28, false, false);
  const body = new THREE.Mesh(bodyGeo, mats.graphite);
  body.castShadow = body.receiveShadow = true;
  grp.add(body);

  // Matching ceramic-sand upper armor hood + terracotta stripe
  const armorGeo = loftSections([
    { z: -hl * 0.62, y: ry * 0.72, rx: rx * 0.78, ry: ry * 0.36, power: 5.0, bottomFlat: 0.1 },
    { z:  hl * 0.52, y: ry * 0.76, rx: rx * 0.86, ry: ry * 0.38, power: 5.0, bottomFlat: 0.1 },
    { z:  hl * 0.96, y: ry * 0.74, rx: rx * 0.80, ry: ry * 0.30, power: 5.0, bottomFlat: 0.1 },
  ], 22, true, true);
  const armor = new THREE.Mesh(armorGeo, mats.body);
  armor.castShadow = armor.receiveShadow = true;
  grp.add(armor);

  grp.add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.026, 0.24).translate(0, ry * 1.12, hl * 0.68), mats.accent));

  // TRUE HYPERSONIC SCRAMJET INTAKE COWL (+Z — Darkstar / F-22 / X-43A style!)
  // 1) Razor-sharp forward-overhanging upper compression ramp wedge
  const upperCowlGeo = makeWing([
    [0.00, 0.00],  // rear join at top of nacelle (z = hl)
    [0.52, -0.02], // long overhanging sharp upper leading edge!
    [0.44, -0.09], // angled compression ceiling sloping down into throat
    [0.00, -0.07],
  ], w * 0.96, 0.012);
  upperCowlGeo.rotateY(-Math.PI * 0.5); // +X -> +Z!
  const upperCowl = new THREE.Mesh(upperCowlGeo, mats.body);
  upperCowl.position.set(0, ry * 0.96, hl - 0.06);
  upperCowl.castShadow = upperCowl.receiveShadow = true;
  grp.add(upperCowl);

  // 2) Swept-back diagonal chevron side intake cheeks (slanted aft from top overhanging lip down to chin!)
  for (const cs of [-1, 1]) {
    const cheekGeo = makeWing([
      [0.00, -ry * 0.94],
      [0.14, -ry * 0.94], // recessed lower chin
      [0.46,  ry * 0.92], // forward-swept upper leading edge meeting overhanging cowl!
      [0.00,  ry * 0.92],
    ], 0.044, 0.010);
    cheekGeo.rotateY(-Math.PI * 0.5);
    const cheek = new THREE.Mesh(cheekGeo, mats.graphite);
    cheek.position.set(cs * (rx * 0.94), 0, hl - 0.06);
    cheek.castShadow = cheek.receiveShadow = true;
    grp.add(cheek);
  }

  // 3) Lower recessed titanium diffuser chin lip + deep dark intake duct + tiered bronze shock-compression ramps!
  const botLip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.042, 0.20).rotateX(-0.08).translate(0, -ry * 0.90, hl + 0.01), mats.titanium);
  const inVoid = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, h * 0.82, 0.42).translate(0, 0, hl - 0.16), mats.darkVoid);
  // Two stepped hypersonic bronze compression splitter ramps angled cleanly inside the dark mouth
  const ramp1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.024, 0.34).rotateX(0.24).translate(0, 0.05, hl + 0.05), mats.bronze);
  const ramp2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.80, 0.022, 0.24).rotateX(0.14).translate(0, -0.05, hl - 0.02), mats.titanium);
  // Central vertical shock-splitter strut inside the scramjet mouth
  const vStrut = new THREE.Mesh(new THREE.BoxGeometry(0.028, h * 0.78, 0.28).translate(0, 0, hl + 0.01), mats.graphite);
  grp.add(botLip, inVoid, ramp1, ramp2, vStrut);

  // Structural rib collars & outer cooling louver slats
  for (const rz of [-hl * 0.48, 0.12]) {
    const colGeo = loftSections([
      { z: rz - 0.035, y: 0, rx: rx * 1.045, ry: ry * 1.045, power: 5.5 },
      { z: rz + 0.035, y: 0, rx: rx * 1.045, ry: ry * 1.045, power: 5.5 },
    ], 24, false, false);
    grp.add(new THREE.Mesh(colGeo, mats.titanium));
  }
  const ventBg = new THREE.Mesh(new THREE.BoxGeometry(0.03, h * 0.44, len * 0.40).translate(side * rx * 0.98, -0.01, -hl * 0.10), mats.darkVoid);
  grp.add(ventBg);
  for (let lv = -3; lv <= 3; lv++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.045, h * 0.42, 0.028).rotateY(side * 0.42).translate(side * rx * 1.00, -0.01, -hl * 0.10 + lv * 0.12), mats.titanium);
    grp.add(slat);
  }

  // LIVE ANIMATED 2D RECTANGULAR THRUST-VECTORING NOZZLE (-Z)!
  const nozBody = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, h * 0.76, 0.24).translate(0, 0, -hl - 0.12), mats.titanium);
  const cL = new THREE.Mesh(new THREE.BoxGeometry(0.055, h * 0.68, 0.34).translate(-rx * 0.80, 0, -hl - 0.26), mats.bronze);
  const cR = new THREE.Mesh(new THREE.BoxGeometry(0.055, h * 0.68, 0.34).translate(rx * 0.80, 0, -hl - 0.26), mats.bronze);
  // Segmented graphite thermal heat-liner plates along the bronze side cheeks + flameholder bars inside nozzle mouth
  for (const cs of [-1, 1]) {
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.022, h * 0.56, 0.28).translate(cs * rx * 0.86, 0, -hl - 0.25), mats.graphite));
  }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, h * 0.54), glowMat);
  glow.rotation.y = Math.PI; glow.position.z = -hl - 0.245;
  // Recessed dark graphite afterburner flameholder louver bar across the nozzle glow
  const flameBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.018, 0.022).translate(0, 0, -hl - 0.252), mats.graphite);
  grp.add(nozBody, cL, cR, glow, flameBar);

  // Flush Horizontal Aft Vectoring Actuator Fairing Housings (top & bottom rear deck of nacelle!)
  for (const vy of [-1, 1]) {
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.34).translate(0, vy * (ry * 0.88), -hl + 0.02), mats.titanium));
    grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8).rotateX(Math.PI * 0.5).translate(0, vy * (ry * 0.84), -hl - 0.15), mats.bronze));
  }

  // Pivoted upper & lower thrust-vectoring flaps (hinged at z = -hl - 0.14 with clean horizontal clevis linkages!)
  const topPivot = new THREE.Group();
  topPivot.position.set(0, ry * 0.70, -hl - 0.14);
  const topFlap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.80, 0.048, 0.36).translate(0, 0, -0.17), mats.graphite);
  const topRibL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.30).translate(-rx * 0.56, 0.028, -0.15), mats.titanium);
  const topRibR = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.30).translate( rx * 0.56, 0.028, -0.15), mats.titanium);
  const topClevis = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.042, 0.10).translate(0, 0.034, -0.07), mats.bronze);
  topPivot.add(topFlap, topRibL, topRibR, topClevis);
  grp.add(topPivot);

  const botPivot = new THREE.Group();
  botPivot.position.set(0, -ry * 0.70, -hl - 0.14);
  const botFlap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.80, 0.048, 0.36).translate(0, 0, -0.17), mats.graphite);
  const botRibL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.30).translate(-rx * 0.56, -0.028, -0.15), mats.titanium);
  const botRibR = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.30).translate( rx * 0.56, -0.028, -0.15), mats.titanium);
  const botClevis = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.042, 0.10).translate(0, -0.034, -0.07), mats.bronze);
  botPivot.add(botFlap, botRibL, botRibR, botClevis);
  grp.add(botPivot);

  // Volumetric heavy amber-gold -> white-hot afterburner plume (pivots with thrust vectoring!)
  const plumePivot = new THREE.Group();
  plumePivot.position.set(0, 0, -hl - 0.26);
  const plume = buildPlume(rx * 0.74, ry * 0.56, 2.45, 0xfff7dc, 0xffaa44, 0xd84c18);
  plumePivot.add(plume.grp);
  grp.add(plumePivot);

  return { grp, topPivot, botPivot, plumePivot, plume, side };
}

// Flat Modular Conformal Ventral Fuel-Cell Pack (replaces generic round belly cylinder!)
// Sleek low-profile chamfered hexagon cassette hugging the flat belly cradle with segmented bays & charge bars.
function buildFlatBellyCell(len, w, h, mats, gaugeMat) {
  const grp = new THREE.Group();
  const hl = len * 0.5, rx = w * 0.5, ry = h * 0.5;
  // Wide flat beveled conformal belly casing (power = 5.5 -> crisp flat aerospace hull with angled facets)
  const hullGeo = loftSections([
    { z: -hl - 0.14, y: 0, rx: rx * 0.58, ry: ry * 0.62, power: 5.5 },
    { z: -hl * 0.78, y: 0, rx: rx * 0.96, ry: ry * 0.96, power: 5.5 },
    { z:  hl * 0.72, y: 0, rx: rx * 1.00, ry: ry * 1.00, power: 5.5 },
    { z:  hl + 0.18, y: 0, rx: rx * 0.48, ry: ry * 0.56, power: 5.5 },
  ], 24, true, true);
  const hull = new THREE.Mesh(hullGeo, mats.tankMetal);
  hull.castShadow = hull.receiveShadow = true;
  grp.add(hull);

  // 4 Machined Titanium Transverse Structural Clamping Ribs + Bronze Quick-Lock Latches
  for (let i = -1.5; i <= 1.5; i += 1.0) {
    const rz = i * (len * 0.24);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, h * 0.92, 0.048).translate(0, 0, rz), mats.titanium);
    grp.add(rib);
    for (const s of [-1, 1]) {
      grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.036, h * 0.42, 0.085).translate(s * (rx * 1.02), 0, rz), mats.bronze));
    }
  }
  // Recessed glowing modular fuel-cell charge indicator bars along both angled side flanks!
  if (gaugeMat) {
    for (const s of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.022, h * 0.26, len * 0.16).translate(s * (rx * 0.99), -ry * 0.12, i * len * 0.24), gaugeMat));
      }
    }
  }
  return grp;
}

// Flat Hot-Swappable Wing-Root Conformal Fuel-Cell Cassette (flush, angular, ZERO booster clipping!)
function buildFlatWingCell(len, w, h, mats, gaugeMat, side) {
  const grp = new THREE.Group();
  const hl = len * 0.5, rx = w * 0.5, ry = h * 0.5;

  // Low beveled trapezoidal cassette lid seated cleanly inside the swept wing-root bay
  const bodyGeo = loftSections([
    { z: -hl - 0.06, y: 0, rx: rx * 0.84, ry: ry * 0.72, power: 6.0 },
    { z: -hl * 0.72, y: 0, rx: rx * 1.00, ry: ry * 1.00, power: 6.0 },
    { z:  hl * 0.68, y: 0, rx: rx * 0.96, ry: ry * 0.96, power: 6.0 },
    { z:  hl + 0.08, y: 0, rx: rx * 0.74, ry: ry * 0.64, power: 6.0 },
  ], 22, true, true);
  const body = new THREE.Mesh(bodyGeo, mats.tankMetal);
  body.castShadow = body.receiveShadow = true;
  grp.add(body);

  // Recessed armored top hatch plate + 3 modular cell bay dividers + bronze quick-swap grab handle
  grp.add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.018, len * 0.76).translate(0, ry * 0.96, 0), mats.graphite));
  for (const rz of [-hl * 0.45, 0.0, hl * 0.45]) {
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(w * 1.03, h * 0.88, 0.036).translate(0, 0.005, rz), mats.titanium));
  }
  // Subtle terracotta caution hash bar on forward edge + bronze latch handle
  grp.add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.020, 0.075).translate(0, ry * 1.02, hl * 0.58), mats.accent));
  grp.add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.022, 0.032).translate(0, ry * 1.08, -hl * 0.56), mats.bronze));

  // Crisp glowing fuel-cell charge strip recessed on top-inner bevel
  if (gaugeMat) {
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, len * 0.46).translate(-side * rx * 0.58, ry * 1.03, -0.02), gaugeMat));
  }
  return grp;
}

// Analytical 2-Bone Inverse Kinematics solver — guarantees exact socket-to-socket limb connections with ZERO floating joints!
function solveTwoBoneIK(A, B, L1, L2, poleDir) {
  const ab = new THREE.Vector3().subVectors(B, A);
  const d = THREE.MathUtils.clamp(ab.length(), Math.abs(L1 - L2) + 0.005, L1 + L2 - 0.005);
  const dir = ab.clone().normalize();
  const bend = poleDir.clone().addScaledVector(dir, -poleDir.dot(dir));
  if (bend.lengthSq() < 1e-6) bend.set(0, 1, 0);
  bend.normalize();
  const x = (L1 * L1 + d * d - L2 * L2) / (2 * d);
  const y = Math.sqrt(Math.max(0, L1 * L1 - x * x));
  return A.clone().addScaledVector(dir, x).addScaledVector(bend, y);
}

// Tapered anatomical limb segment spanning cleanly from pA to pB
function makeLimbSeg(pA, pB, rA, rB, mat, segs = 12) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = Math.max(0.01, dir.length());
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, len, segs), mat);
  mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Generic Articulated 1.78m Rider / Pilot ("a dude" — reusable first-pass user avatar!)
// Uses exact 2-bone IK to anchor pelvis on saddle, boots on footpegs, and gloved hands around handlebar grips.
export function buildPilotRider(mats) {
  const rider = new THREE.Group();
  rider.name = 'rider-scale';

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd0a487, roughness: 0.68, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2a231f, roughness: 0.86, metalness: 0.04 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x343e4b, roughness: 0.72, metalness: 0.08 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x252a33, roughness: 0.82, metalness: 0.04 });
  const gearMat = new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.56, metalness: 0.12 });

  const addJoint = (p, r, mat, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.scale.set(sx, sy, sz);
    m.position.copy(p);
    m.castShadow = m.receiveShadow = true;
    rider.add(m);
    return m;
  };

  // 1. PELVIS & FORWARD-TUCKED ANATOMICAL TORSO (rotX = 0.96 rad ~ 55 deg sportbike crouch)
  const pelvisPos = new THREE.Vector3(0, 0.775, -0.54);
  const torsoGrp = new THREE.Group();
  torsoGrp.position.copy(pelvisPos);
  torsoGrp.rotation.x = 0.96;
  rider.add(torsoGrp);

  // Contoured anatomical torso loft (along local +Z in loftSections -> rotateX(-PI/2) so +Z becomes +Y up spine!)
  const torsoGeo = loftSections([
    { z: -0.04, y: 0.00, rx: 0.135, ry: 0.095, power: 2.3 }, // sit-bones / hips
    { z:  0.06, y: 0.00, rx: 0.145, ry: 0.100, power: 2.3 }, // pelvis crest
    { z:  0.15, y: 0.005, rx: 0.132, ry: 0.095, power: 2.2 }, // athletic waist
    { z:  0.29, y: 0.012, rx: 0.178, ry: 0.118, power: 2.4 }, // broad chest / ribcage
    { z:  0.39, y: 0.006, rx: 0.192, ry: 0.102, power: 2.4 }, // upper shoulders / traps
    { z:  0.44, y: 0.00, rx: 0.075, ry: 0.068, power: 2.2 }, // collar / neck base
  ], 22, true, true);
  torsoGeo.rotateX(-Math.PI * 0.5);
  const torsoMesh = new THREE.Mesh(torsoGeo, jacketMat);
  torsoMesh.castShadow = torsoMesh.receiveShadow = true;
  torsoGrp.add(torsoMesh);

  // Structured jacket details: waist belt + bronze buckle, raised moto collar, spine armor plates & subtle terracotta shoulder stripes
  torsoGrp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.146, 0.042, 18).scale(1.0, 1.0, 0.74).translate(0, 0.07, 0), gearMat));
  torsoGrp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.055, 16).translate(0, 0.43, 0), mats.graphite));
  // Subtle articulated spine protector plates along the rider's back (-Z in torsoGrp local!)
  for (let i = 0; i < 4; i++) {
    torsoGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.11 - i * 0.01, 0.055, 0.026).translate(0, 0.14 + i * 0.072, -0.112), mats.graphite));
  }
  for (const s of [-1, 1]) {
    torsoGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.022, 0.11).translate(s * 0.135, 0.395, 0.0), mats.accent));
  }

  // Pelvis seated hip base bridging cleanly into trousers
  const hipBase = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10).scale(1.08, 0.78, 0.88), pantsMat);
  hipBase.position.set(0, 0.77, -0.525);
  hipBase.castShadow = true;
  rider.add(hipBase);

  // 2. NECK & SCULPTED GENERIC MALE HEAD (pivots smoothly when looking into turns!)
  const neckBase = new THREE.Vector3(0, 1.022, -0.188);
  const neckTop  = new THREE.Vector3(0, 1.072, -0.136);
  rider.add(makeLimbSeg(neckBase, neckTop, 0.052, 0.047, skinMat, 12));

  const headGrp = new THREE.Group();
  headGrp.position.set(0, 1.072, -0.136);
  rider.add(headGrp);

  // Cranium + tapered jaw/chin + subtle nose bridge + ears + sculpted short dark hair cap (clearly "a dude"!)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.084, 18, 14).scale(0.88, 0.98, 1.04), skinMat);
  cranium.position.set(0, 0.046, 0.036);
  cranium.castShadow = true;
  headGrp.add(cranium);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.042, 0.072, 14).scale(0.92, 1.0, 1.06), skinMat);
  jaw.position.set(0, 0.002, 0.048);
  jaw.rotation.x = 0.16;
  headGrp.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10).scale(0.92, 0.78, 1.02), skinMat);
  chin.position.set(0, -0.028, 0.068);
  headGrp.add(chin);

  // Subtle rounded nose bridge for clean natural human side profile
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.014, 4, 6).rotateX(-0.35), skinMat);
  nose.position.set(0, 0.028, 0.110);
  headGrp.add(nose);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8).scale(0.45, 1.15, 0.78), skinMat);
    ear.position.set(s * 0.074, 0.036, 0.028);
    headGrp.add(ear);
  }

  // Short sculpted modern hair cap (top crown + slightly swept brow + tapered back/sides)
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58).scale(0.91, 0.96, 1.07), hairMat);
  hairTop.position.set(0, 0.052, 0.032);
  hairTop.rotation.x = -0.22;
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.083, 14, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.42).scale(0.89, 0.95, 1.04), hairMat);
  hairBack.position.set(0, 0.044, 0.020);
  hairBack.rotation.x = -0.45;
  headGrp.add(hairTop, hairBack);

  // 3. LEFT & RIGHT ARTICULATED ARMS (Exact 2-Bone IK: Shoulder -> Elbow -> Wrist -> Gloved Hand on Grip!)
  for (const s of [-1, 1]) {
    const pShoulder = new THREE.Vector3(s * 0.192, 0.994, -0.220);
    const pGrip     = new THREE.Vector3(s * 0.320, 0.868,  0.275);
    const pWrist    = new THREE.Vector3(s * 0.312, 0.875,  0.220);
    const poleArm   = new THREE.Vector3(s * 0.58, -0.82, -0.18); // natural motorcycle bent-elbow drop & flare!
    const pElbow    = solveTwoBoneIK(pShoulder, pWrist, 0.285, 0.255, poleArm);

    // Sculpted deltoid shoulder cap + armored elbow cap + glove cuff
    addJoint(pShoulder, 0.062, jacketMat, 1.02, 0.96, 1.08);
    addJoint(pElbow,    0.046, mats.graphite, 0.95, 0.95, 1.12);
    addJoint(pWrist,    0.034, gearMat);

    // Upper arm (bicep/tricep taper) + forearm (jacket cuff -> glove)
    rider.add(makeLimbSeg(pShoulder, pElbow, 0.054, 0.044, jacketMat));
    rider.add(makeLimbSeg(pElbow, pWrist, 0.042, 0.032, jacketMat));
    rider.add(makeLimbSeg(pWrist, pGrip, 0.032, 0.028, gearMat));

    // Sculpted Gloved Hand actually gripping the handlebar cylinder!
    const handGrp = new THREE.Group();
    handGrp.position.copy(pGrip);
    handGrp.rotation.y = s * -0.52;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.036, 0.058), gearMat);
    palm.position.set(0, 0.018, -0.010);
    // Curled fingers wrapped snugly around the front & underside of the grip
    const fingers = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.084, 10, 1, false, -0.4, Math.PI * 1.45).rotateZ(Math.PI * 0.5), gearMat);
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.014, 0.022).translate(0, 0.034, 0.014), mats.bronze);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.036, 4, 8).rotateZ(s * 0.95).translate(-s * 0.042, 0.016, 0.012), gearMat);
    handGrp.add(palm, fingers, knuckle, thumb);
    rider.add(handGrp);
  }

  // 4. LEFT & RIGHT ARTICULATED LEGS (Exact 2-Bone IK: Hip -> Knee -> Ankle -> Boot Seated on Footpeg!)
  for (const s of [-1, 1]) {
    const pHip   = new THREE.Vector3(s * 0.105, 0.770, -0.495);
    const pAnkle = new THREE.Vector3(s * 0.388, 0.498, -0.255);
    const poleLeg = new THREE.Vector3(s * 0.44, 0.24, 1.0); // knees forward hugging tank knee-grips, clear of Space Rig sill!
    const pKnee  = solveTwoBoneIK(pHip, pAnkle, 0.420, 0.400, poleLeg);

    addJoint(pHip,   0.076, pantsMat);
    addJoint(pKnee,  0.054, pantsMat);
    // Molded dark-graphite moto knee-guard cap on the outer-front knee
    const kPad = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8).scale(0.85, 1.05, 0.72), mats.graphite);
    kPad.position.copy(pKnee).add(new THREE.Vector3(s * 0.012, 0.004, 0.024));
    rider.add(kPad);
    addJoint(pAnkle, 0.040, gearMat);

    // Muscular thigh (hip -> knee) + tapered calf/shin (knee -> ankle)
    rider.add(makeLimbSeg(pHip, pKnee, 0.078, 0.055, pantsMat));
    rider.add(makeLimbSeg(pKnee, pAnkle, 0.052, 0.038, pantsMat));

    // Sculpted Motorcycle Riding Boot resting cleanly ON TOP of the ±0.40 m footpeg (y = 0.42 + 0.018)!
    const bootGrp = new THREE.Group();
    bootGrp.position.set(s * 0.392, 0.462, -0.220); // ball/arch seated right on the peg!
    bootGrp.rotation.x = 0.14; // slight forward-down toe angle
    const ankleCol = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.044, 0.08, 10).translate(0, 0.042, -0.034), gearMat);
    const footBody = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.056, 0.215).translate(0, 0.008, 0.012), gearMat);
    const toeCap   = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8).scale(1.02, 0.66, 1.12).translate(0, 0.002, 0.115), gearMat);
    const heelBlk  = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.026, 0.068).translate(0, -0.024, -0.062), mats.graphite);
    const sole     = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.016, 0.235).translate(0, -0.018, 0.014), mats.graphite);
    bootGrp.add(ankleCol, footBody, toeCap, heelBlk, sole);
    rider.add(bootGrp);
  }

  return { group: rider, headGrp };
}

export function buildDartWedge() {
  // === PROCEDURAL AEROSPACE PBR TEXTURES (Aircraft panel seams + brushed titanium grain!) ===
  const ceramicCol = mkCanvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#e4cfb8'; g.fillRect(0, 0, W, H);
    const r = mulberry(1142);
    // Subtle aircraft skin panels with soft tonal shift & clean seams (no graph paper!)
    const rows = [0, 118, 260, 388, 512];
    for (let i = 0; i < rows.length - 1; i++) {
      const y0 = rows[i], rh = rows[i + 1] - y0;
      const cols = [0, 160 + Math.floor(r() * 60), 340 + Math.floor(r() * 60), 512];
      for (let j = 0; j < cols.length - 1; j++) {
        const x0 = cols[j], rw = cols[j + 1] - x0;
        const dv = Math.floor((r() - 0.5) * 14);
        g.fillStyle = `rgb(${228 + dv},${207 + dv},${183 + dv})`;
        g.fillRect(x0, y0, rw, rh);
        g.strokeStyle = 'rgba(72, 60, 48, 0.24)';
        g.lineWidth = 1.5;
        g.strokeRect(x0 + 0.5, y0 + 0.5, rw - 1, rh - 1);
        // Subtle aerospace fastener micro-rivets along panel corners & access hatch ticks
        g.fillStyle = 'rgba(64, 54, 44, 0.34)';
        for (const [rx, ry] of [[x0 + 7, y0 + 7], [x0 + rw - 7, y0 + 7], [x0 + 7, y0 + rh - 7], [x0 + rw - 7, y0 + rh - 7]]) {
          g.fillRect(rx - 1, ry - 1, 2.5, 2.5);
        }
        if ((i + j) % 3 === 1) {
          g.strokeStyle = 'rgba(180, 90, 56, 0.32)';
          g.lineWidth = 1.2;
          g.strokeRect(x0 + 16, y0 + 18, 28, 18);
        }
      }
    }
    // Fine airflow micro-streaks along fuselage length
    for (let i = 0; i < 600; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,248,238,0.08)' : 'rgba(92,76,60,0.06)';
      g.fillRect(r() * W, r() * H, 1.5, 18 + r() * 48);
    }
  }, true, 2, 2);

  const ceramicBump = mkCanvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
    const r = mulberry(1142);
    const rows = [0, 118, 260, 388, 512];
    for (let i = 0; i < rows.length - 1; i++) {
      const y0 = rows[i], rh = rows[i + 1] - y0;
      const cols = [0, 160 + Math.floor(r() * 60), 340 + Math.floor(r() * 60), 512];
      for (let j = 0; j < cols.length - 1; j++) {
        g.strokeStyle = '#3a3a3a'; g.lineWidth = 2;
        g.strokeRect(cols[j] + 0.5, y0 + 0.5, cols[j + 1] - cols[j] - 1, rh - 1);
      }
    }
  }, false, 2, 2);

  const brushedMetal = mkCanvasTex(256, 256, (g, W, H) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
    const r = mulberry(7721);
    for (let i = 0; i < 1400; i++) {
      const v = Math.floor(110 + r() * 42);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(r() * W, r() * H, 1, 14 + r() * 38);
    }
    g.strokeStyle = '#404040'; g.lineWidth = 1.5;
    g.strokeRect(1, 1, W - 2, 126); g.strokeRect(1, 128, W - 2, 127);
  }, false, 2, 2);

  const hudTex = mkCanvasTex(256, 128, (g, W, H) => {
    g.fillStyle = '#071520'; g.fillRect(0, 0, W, H);
    // Artificial horizon + pitch ladder
    g.strokeStyle = '#4ad2ff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(74, 64); g.lineTo(110, 64); g.moveTo(146, 64); g.lineTo(182, 64); g.stroke();
    g.strokeStyle = 'rgba(74, 210, 255, 0.55)'; g.lineWidth = 1.5;
    for (const dy of [-24, -12, 12, 24]) {
      g.beginPath(); g.moveTo(106, 64 + dy); g.lineTo(150, 64 + dy); g.stroke();
    }
    // Center reticle
    g.strokeStyle = '#ffaa44'; g.lineWidth = 2;
    g.strokeRect(122, 58, 12, 12);
    // Left side: 3 cyan turbine RPM bars
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#18384a'; g.fillRect(14 + i * 15, 22, 10, 74);
      g.fillStyle = '#58dcff'; g.fillRect(14 + i * 15, 38 + i * 4, 10, 58 - i * 4);
    }
    // Right side: dual amber fuel-cell charge gauges + SEAL OK pill
    for (let i = 0; i < 2; i++) {
      g.fillStyle = '#382414'; g.fillRect(202 + i * 18, 22, 12, 56);
      g.fillStyle = '#ff9c3b'; g.fillRect(202 + i * 18, 32, 12, 46);
    }
    g.fillStyle = '#2ee680'; g.fillRect(198, 90, 42, 14);
    g.strokeStyle = '#4ad2ff'; g.lineWidth = 2; g.strokeRect(3, 3, W - 6, H - 6);
  }, true, 1, 1);

  const mats = {
    body: new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: ceramicCol, bumpMap: ceramicBump, bumpScale: 0.008,
      roughness: 0.30, metalness: 0.09, clearcoat: 0.58, clearcoatRoughness: 0.20,
    }),
    accent: new THREE.MeshPhysicalMaterial({
      color: 0xc25b39, bumpMap: brushedMetal, bumpScale: 0.004,
      roughness: 0.34, metalness: 0.12, clearcoat: 0.45, clearcoatRoughness: 0.24,
    }),
    graphite: new THREE.MeshPhysicalMaterial({
      color: 0x2c333e, bumpMap: brushedMetal, bumpScale: 0.008,
      roughness: 0.38, metalness: 0.68, clearcoat: 0.28, clearcoatRoughness: 0.30,
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: 0x7b8693, bumpMap: brushedMetal, bumpScale: 0.006, roughness: 0.28, metalness: 0.84,
    }),
    tankMetal: new THREE.MeshStandardMaterial({
      color: 0x4b535e, bumpMap: brushedMetal, bumpScale: 0.008, roughness: 0.34, metalness: 0.78,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xcfa054, roughness: 0.28, metalness: 0.84,
    }),
    seat: new THREE.MeshStandardMaterial({ color: 0x362d27, roughness: 0.86, metalness: 0.04 }),
    darkVoid: new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.94, metalness: 0.10 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x92c8e4, roughness: 0.04, metalness: 0.14,
      transparent: true, opacity: 0.30, clearcoat: 1.0, clearcoatRoughness: 0.03,
      side: THREE.DoubleSide, depthWrite: false,
    }),
    windGlass: new THREE.MeshPhysicalMaterial({
      color: 0xa2d4ee, roughness: 0.04, metalness: 0.12,
      transparent: true, opacity: 0.38, clearcoat: 1.0, clearcoatRoughness: 0.03,
      side: THREE.DoubleSide, depthWrite: false,
    }),
    cruiseGlow: new THREE.MeshStandardMaterial({
      color: 0x8ae6ff, emissive: 0x4bc8ff, emissiveIntensity: 2.5, roughness: 0.18,
    }),
    hudScreen: new THREE.MeshStandardMaterial({
      color: 0x102838, map: hudTex, emissiveMap: hudTex, emissive: 0xffffff, emissiveIntensity: 1.85, roughness: 0.14, metalness: 0.1,
    }),
    boostGlow: new THREE.MeshStandardMaterial({
      color: 0xffd084, emissive: 0xff8a30, emissiveIntensity: 2.6, roughness: 0.18,
    }),
    navRed: new THREE.MeshStandardMaterial({ color: 0xff4030, emissive: 0xff2818, emissiveIntensity: 2.6 }),
    navGreen: new THREE.MeshStandardMaterial({ color: 0x40ff80, emissive: 0x20e060, emissiveIntensity: 2.6 }),
    headlight: new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffe4b0, emissiveIntensity: 3.0 }),
    rider: new THREE.MeshStandardMaterial({
      color: 0x5c6672, roughness: 0.68, metalness: 0.14, transparent: true, opacity: 0.88,
    }),
    visor: new THREE.MeshPhysicalMaterial({
      color: 0x16202c, roughness: 0.08, metalness: 0.78, clearcoat: 1.0,
    }),
  };

  const root = new THREE.Group();
  root.name = 'dart-wedge-system';

  // =========================================================================
  // 1. BASE DART WEDGE (Agile Open-Air Moto-Speeder)
  // =========================================================================
  const bike = new THREE.Group();
  bike.name = 'dart-wedge-bike';
  root.add(bike);

  // 1A. Sculpted Lofted Dart-Wedge Hull
  const hullGeo = loftSections([
    { z: -1.64, y: 0.65, rx: 0.06, ry: 0.05, power: 2.2 },
    { z: -1.32, y: 0.63, rx: 0.22, ry: 0.14, power: 2.4, bottomFlat: 0.65 },
    { z: -0.82, y: 0.59, rx: 0.32, ry: 0.18, power: 2.6, bottomFlat: 0.68 },
    { z: -0.25, y: 0.55, rx: 0.26, ry: 0.18, power: 2.6, bottomFlat: 0.72 }, // slimmer waist -> zero leg clip!
    { z:  0.34, y: 0.60, rx: 0.45, ry: 0.21, power: 2.5, bottomFlat: 0.70 },
    { z:  0.80, y: 0.58, rx: 0.55, ry: 0.19, power: 2.6, bottomFlat: 0.70 },
    { z:  1.52, y: 0.55, rx: 0.37, ry: 0.13, power: 2.8, bottomFlat: 0.72 },
    { z:  2.14, y: 0.53, rx: 0.16, ry: 0.075, power: 2.8, bottomFlat: 0.72 },
    { z:  2.36, y: 0.52, rx: 0.05, ry: 0.032, power: 2.4 },
  ], 34);
  const hullMesh = new THREE.Mesh(hullGeo, mats.body);
  hullMesh.castShadow = hullMesh.receiveShadow = true;
  bike.add(hullMesh);

  // Nose recessed warm LED headlight slit + chin micro-RCS attitude ports + flush pitot sensor vanes
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.06).translate(0, 0.525, 2.33), mats.headlight));
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.052, 0.04).translate(0, 0.525, 2.30), mats.graphite));
  for (const s of [-1, 1]) {
    // Forward micro-attitude vernier thruster ports (grounded hover/pitch control — no magic hover plates!)
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.10).rotateY(s * 0.25).translate(s * 0.21, 0.495, 1.78), mats.graphite));
    bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.04, 8).translate(s * 0.21, 0.478, 1.78), mats.darkVoid));
    // Flush forward aero pitot-static sensor probe
    bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.16, 6).rotateX(Math.PI * 0.5).translate(s * 0.25, 0.535, 1.96), mats.titanium));
  }

  const stripeGeo = loftSections([
    { z: 0.25, y: 0.805, rx: 0.13, ry: 0.022, power: 2.4 },
    { z: 0.82, y: 0.765, rx: 0.13, ry: 0.022, power: 2.4 },
    { z: 1.56, y: 0.675, rx: 0.095, ry: 0.018, power: 2.4 },
    { z: 2.22, y: 0.585, rx: 0.04, ry: 0.014, power: 2.2 },
  ], 16);
  bike.add(new THREE.Mesh(stripeGeo, mats.accent));

  for (const s of [-1, 1]) {
    const grCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.43, 0.56, 0.36),
      new THREE.Vector3(s * 0.53, 0.56, 0.84),
      new THREE.Vector3(s * 0.36, 0.54, 1.54),
      new THREE.Vector3(s * 0.16, 0.525, 2.10),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(grCurve, 18, 0.025, 8, false), mats.graphite));
    // Sculpted dark rubber knee-grip pads along the tank flanks!
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.11, 0.36).rotateY(s * 0.22).translate(s * 0.34, 0.64, 0.06), mats.seat));
  }

  // Sculpted Lofted Graphite Keel Chassis (tapers cleanly into nose & tail — ZERO blocky slab sticking out!)
  const keelGeo = loftSections([
    { z: -1.32, y: 0.54, rx: 0.09, ry: 0.055, power: 4.0 },
    { z: -0.96, y: 0.43, rx: 0.16, ry: 0.082, power: 4.2, bottomFlat: 0.85 },
    { z:  0.86, y: 0.43, rx: 0.17, ry: 0.085, power: 4.2, bottomFlat: 0.85 },
    { z:  1.42, y: 0.48, rx: 0.11, ry: 0.050, power: 3.6 },
  ], 20);
  const keelMesh = new THREE.Mesh(keelGeo, mats.graphite);
  keelMesh.castShadow = keelMesh.receiveShadow = true;
  bike.add(keelMesh);

  // Recessed aft high-current power/data docking umbilical port + rear radiator louver at keel tail
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.065, 0.05).translate(0, 0.52, -1.31), mats.titanium));
  bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 10).rotateX(Math.PI * 0.5).translate(0, 0.52, -1.335), mats.bronze));

  // Tapered Ventral Bronze Docking Keel Rail + 3 Machined Titanium Shear-Lock Docking Lugs (mate with Space Rig jaws!)
  const dockRailGeo = loftSections([
    { z: -0.68, y: 0.34, rx: 0.07, ry: 0.022, power: 4.5 },
    { z: -0.52, y: 0.32, rx: 0.115, ry: 0.030, power: 5.0 },
    { z:  0.68, y: 0.32, rx: 0.115, ry: 0.030, power: 5.0 },
    { z:  0.86, y: 0.34, rx: 0.06, ry: 0.020, power: 4.5 },
  ], 16);
  bike.add(new THREE.Mesh(dockRailGeo, mats.bronze));
  for (const lz of [-0.44, 0.08, 0.58]) {
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.036, 0.095).translate(0, 0.32, lz), mats.titanium));
  }

  for (const s of [-1, 1]) {
    const rail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.30, 0.55, 0.46),
      new THREE.Vector3(s * 0.27, 0.44, -0.08),
      new THREE.Vector3(s * 0.28, 0.54, -0.68),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 14, 0.022, 8, false), mats.graphite));
    // Diagonal trellis cross-brace strut anchoring waist rail back to the keel frame
    const brace = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.16, 0.43, 0.16),
      new THREE.Vector3(s * 0.27, 0.45, -0.08),
      new THREE.Vector3(s * 0.16, 0.43, -0.44),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(brace, 10, 0.015, 6, false), mats.titanium));
    // Machined Outboard Footpeg Bracket + Knurled Footpeg + Heel Guard (feet rest cleanly OUTSIDE hull!)
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.06).translate(s * 0.31, 0.42, -0.22), mats.graphite));
    bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10).rotateZ(Math.PI * 0.5).translate(s * 0.40, 0.42, -0.22), mats.titanium));
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.09, 0.10).translate(s * 0.34, 0.47, -0.28), mats.bronze));
  }

  // Low Contoured Moto Saddle + High-G Lumbar Tail Bolster + Triple-Clamp Handlebar Yoke + Hooded HUD Binnacle
  const saddleGeo = loftSections([
    { z: -0.78, y: 0.74, rx: 0.18, ry: 0.055, power: 2.2 },
    { z: -0.44, y: 0.70, rx: 0.19, ry: 0.055, power: 2.4 },
    { z: -0.04, y: 0.71, rx: 0.14, ry: 0.048, power: 2.4 },
  ], 16);
  bike.add(new THREE.Mesh(saddleGeo, mats.seat));
  // Contoured rear lumbar stop bolster bridging seat cleanly up into tail fairing for high-G burns
  const bolsterGeo = loftSections([
    { z: -0.94, y: 0.74, rx: 0.15, ry: 0.05, power: 2.4 },
    { z: -0.78, y: 0.80, rx: 0.17, ry: 0.065, power: 2.4 },
    { z: -0.70, y: 0.76, rx: 0.16, ry: 0.05, power: 2.4 },
  ], 16);
  bike.add(new THREE.Mesh(bolsterGeo, mats.graphite));

  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.37, 0.86, 0.24),
    new THREE.Vector3(-0.18, 0.89, 0.38),
    new THREE.Vector3(0.0,   0.87, 0.42),
    new THREE.Vector3(0.18,  0.89, 0.38),
    new THREE.Vector3(0.37,  0.86, 0.24),
  ]);
  bike.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 18, 0.019, 8, false), mats.graphite));
  // Machined steering triple-clamp yoke & twin riser clamps anchoring handlebars solidly into hull deck
  bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.046, 0.14, 12).translate(0, 0.79, 0.43), mats.bronze));
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.075).translate(0, 0.855, 0.415), mats.titanium));
  for (const s of [-1, 1]) {
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.045, 0.048).translate(s * 0.09, 0.875, 0.405), mats.graphite));
    // Rubberized throttle/control grip + switch housing + brake/attitude lever
    bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.13, 10).rotateZ(Math.PI * 0.5).rotateY(s * -0.52).translate(s * 0.32, 0.868, 0.275), mats.seat));
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.048, 0.046).rotateY(s * -0.52).translate(s * 0.245, 0.878, 0.325), mats.graphite));
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.012, 0.018).rotateY(s * -0.35).translate(s * 0.31, 0.862, 0.335), mats.titanium));
  }
  // Hooded anti-glare cockpit HUD binnacle mounted on twin titanium instrument stalks with live telemetry screen!
  for (const s of [-1, 1]) {
    bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.11, 6).rotateX(-0.22).translate(s * 0.09, 0.825, 0.525), mats.titanium));
  }
  const hudGrp = new THREE.Group();
  hudGrp.position.set(0, 0.915, 0.52);
  hudGrp.rotation.x = 0.42; // angled upward toward pilot's line of sight!
  hudGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.13, 0.032), mats.graphite));
  hudGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.016, 0.072).translate(0, 0.068, -0.034), mats.graphite)); // anti-glare top visor hood
  hudGrp.add(new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.096).rotateY(Math.PI).translate(0, 0, -0.018), mats.hudScreen));
  bike.add(hudGrp);

  // Permanent Sleek Low-Profile Front Half-Canopy Windscreen (z = +0.12..+1.12)
  const windGeo = loftArch([
    { z: 0.12, y: 0.65, rx: 0.455, ry: 0.59, power: 2.2 },
    { z: 0.58, y: 0.66, rx: 0.410, ry: 0.40, power: 2.2 },
    { z: 1.12, y: 0.64, rx: 0.260, ry: 0.11, power: 2.2 },
  ], 28, 0.018);
  bike.add(new THREE.Mesh(windGeo, mats.windGlass));

  const mkBow = (rx, ry, zPos) => new THREE.CatmullRomCurve3(
    Array.from({ length: 19 }, (_, i) => {
      const a = (i / 18) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      return new THREE.Vector3(Math.sign(ca) * Math.pow(Math.abs(ca), 2 / 2.2) * rx, 0.65 + Math.pow(Math.abs(sa), 2 / 2.2) * ry, zPos);
    })
  );
  bike.add(new THREE.Mesh(new THREE.TubeGeometry(mkBow(0.460, 0.595, 0.12), 26, 0.022, 8, false), mats.graphite));
  bike.add(new THREE.Mesh(new THREE.TubeGeometry(mkBow(0.444, 0.580, 0.105), 26, 0.013, 8, false), mats.bronze));

  for (const s of [-1, 1]) {
    const wRail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.455, 0.65, 0.12),
      new THREE.Vector3(s * 0.410, 0.66, 0.58),
      new THREE.Vector3(s * 0.260, 0.64, 1.12),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(wRail, 14, 0.016, 8, false), mats.graphite));
    // Sleek contoured lower windscreen skirt rail tucked directly underneath wRail bridging into hull skin
    const skirtCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.415, 0.625, 0.14),
      new THREE.Vector3(s * 0.405, 0.635, 0.58),
      new THREE.Vector3(s * 0.260, 0.625, 1.10),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(skirtCurve, 14, 0.026, 8, false), mats.graphite));
    // Machined bronze canopy-lock receiver lug at the windscreen bow base (mates directly onto Space Rig sill boss!)
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.044, 0.075).translate(s * 0.445, 0.648, 0.12), mats.bronze));
  }

  // Swept Outrigger Wing-Booms + Machined Pylon Clamp Saddles + Braided Fuel Conduits + 3 Round X-34 Cruise Turbines!
  const cruiseTurbines = [];
  for (const s of [-1, 1]) {
    const wGeo = makeWing([[0.0, 0.22], [0.62, -0.14], [0.62, -0.44], [0.0, -0.36]], 0.052, 0.015, s < 0);
    wGeo.rotateX(Math.PI * 0.5);
    const wing = new THREE.Mesh(wGeo, mats.body);
    wing.position.set(s * 0.26, 0.56, -0.68);
    wing.rotation.z = s * 0.08;
    wing.castShadow = wing.receiveShadow = true;
    bike.add(wing);

    // Titanium wing-root fillet collar + turbine pylon saddle bracket anchoring each outrigger cleanly into the turbine
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.46).translate(s * 0.30, 0.57, -0.76), mats.graphite));
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.36).translate(s * 0.72, 0.61, -0.98), mats.titanium));
    // Braided titanium fuel/power feed line running along the aft spar edge from hull into side turbine
    const feedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.26, 0.56, -0.96),
      new THREE.Vector3(s * 0.54, 0.59, -1.04),
      new THREE.Vector3(s * 0.76, 0.61, -1.06),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(feedCurve, 12, 0.014, 6, false), mats.titanium));

    const pod = buildCruiseTurbine(1.14, 0.175, mats, mats.cruiseGlow, s);
    pod.grp.position.set(s * 0.88, 0.62, -1.04);
    bike.add(pod.grp);
    cruiseTurbines.push(pod);
  }

  // FIXED DORSAL FIN: Sweeps BACKWARD (-Z from -0.92 to -1.52) BEHIND the rider -> 100% ZERO rider clipping!
  const finGeo = makeWing([
    [0.00, 0.00], // front base at z = -0.92 (behind rider & rear canopy bulkhead!)
    [0.54, 0.00], // rear base at z = -1.46
    [0.64, 0.40], // rear top under dorsal turbine at z = -1.56
    [0.24, 0.40], // front top swept cleanly back at z = -1.16
  ], 0.068, 0.015);
  finGeo.rotateY(Math.PI * 0.5); // +X in shape maps cleanly to -Z (AFT!)
  const dorsalFin = new THREE.Mesh(finGeo, mats.accent);
  dorsalFin.position.set(0, 0.62, -0.92);
  dorsalFin.castShadow = true;
  bike.add(dorsalFin);

  // Machined dorsal fin root fairing + upper turbine clamp cradle + spine fuel conduit + red tail strobe LED
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.58).translate(0, 0.67, -1.18), mats.graphite));
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.42).translate(0, 0.96, -1.32), mats.titanium));
  const dorsalPipe = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.68, -1.36),
    new THREE.Vector3(0, 0.82, -1.44),
    new THREE.Vector3(0, 0.96, -1.46),
  ]);
  bike.add(new THREE.Mesh(new THREE.TubeGeometry(dorsalPipe, 10, 0.014, 6, false), mats.titanium));
  bike.add(new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6).translate(0, 0.65, -1.65), mats.navRed));

  const dorsalPod = buildCruiseTurbine(0.92, 0.150, mats, mats.cruiseGlow, 0);
  dorsalPod.grp.position.set(0, 1.04, -1.28);
  bike.add(dorsalPod.grp);
  cruiseTurbines.push(dorsalPod);

  // ARTICULATED 1.78m GENERIC PILOT / RIDER (2-Bone IK Joints, Bent Elbows, Hands on Grips, Boots on Pegs!)
  const pilot = buildPilotRider(mats);
  const rider = pilot.group;
  bike.add(rider);

  // =========================================================================
  // 2. UNIFIED ARMORED "FAST-PACK" SPACE TRANSIT RIG
  // =========================================================================
  const rig = new THREE.Group();
  rig.name = 'space-transit-rig';
  root.add(rig);

  // 2A. Sculpted Dark-Graphite Under-Belly Cradle & Matching Ceramic Chin Trim
  const sledGeo = loftSections([
    { z: -1.16, y: 0.42, rx: 0.40, ry: 0.15, power: 3.2, bottomFlat: 0.72 },
    { z: -0.58, y: 0.44, rx: 0.56, ry: 0.17, power: 3.2, bottomFlat: 0.74 },
    { z:  0.34, y: 0.45, rx: 0.58, ry: 0.17, power: 3.2, bottomFlat: 0.74 },
    { z:  0.96, y: 0.51, rx: 0.52, ry: 0.17, power: 3.0, bottomFlat: 0.68 },
    { z:  1.44, y: 0.49, rx: 0.32, ry: 0.11, power: 2.8 },
    { z:  1.64, y: 0.47, rx: 0.10, ry: 0.05, power: 2.4 },
  ], 30);
  const sledMesh = new THREE.Mesh(sledGeo, mats.graphite);
  sledMesh.castShadow = sledMesh.receiveShadow = true;
  rig.add(sledMesh);

  const chinArmor = loftSections([
    { z: 0.82, y: 0.45, rx: 0.46, ry: 0.13, power: 3.0 },
    { z: 1.46, y: 0.46, rx: 0.26, ry: 0.08, power: 2.8 },
  ], 20);
  rig.add(new THREE.Mesh(chinArmor, mats.body));

  // Ventral Docking Trough + 3 Pairs of Machined Bronze Hydraulic Capture Jaws (mate 1:1 with bike keel lugs!)
  rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 1.66).translate(0, 0.54, 0.04), mats.darkVoid));
  for (const lz of [-0.44, 0.08, 0.58]) {
    for (const s of [-1, 1]) {
      rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.11).translate(s * 0.165, 0.555, lz), mats.bronze));
    }
  }
  // Forward Space Rig Chin Micro-RCS Attitude Thruster Pods (spaceflight pitch/yaw control!)
  for (const s of [-1, 1]) {
    const rcsPod = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.065, 0.16).rotateY(s * -0.28).translate(s * 0.41, 0.46, 1.18), mats.graphite);
    const rcsN1  = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.03, 8).rotateZ(Math.PI * 0.5).translate(s * 0.455, 0.46, 1.18), mats.darkVoid);
    const rcsN2  = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.03, 8).translate(s * 0.41, 0.495, 1.18), mats.darkVoid);
    const rcsN3  = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.03, 8).translate(s * 0.41, 0.425, 1.18), mats.darkVoid);
    rig.add(rcsPod, rcsN1, rcsN2, rcsN3);
  }

  for (const s of [-1, 1]) {
    // Side sill set outward at x = ±0.50 for generous footpeg & boot clearance inside cockpit!
    const sillGeo = makeWing([
      [-0.88, 0.00], [0.80, 0.00], [0.90, 0.18], [0.68, 0.32], [-0.76, 0.32], [-0.92, 0.14],
    ], 0.085, 0.020);
    sillGeo.rotateY(Math.PI * 0.5);
    const sill = new THREE.Mesh(sillGeo, mats.graphite);
    sill.position.set(s * 0.50, 0.54, -0.02);
    sill.castShadow = sill.receiveShadow = true;
    const sillTrim = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.12, 1.38).translate(s * 0.555, 0.71, -0.04), mats.body);
    // Stepped bronze pressure-seal gasket lip reaches cleanly inward to seat canopy rail (x = ±0.455) flush!
    const gasket = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.042, 1.48).translate(s * 0.475, 0.87, -0.04), mats.bronze);
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.12, 12).rotateZ(Math.PI * 0.5).translate(s * 0.48, 0.88, 0.12), mats.bronze);
    // Hydraulic actuator anchor clevis housing bolted cleanly to inner aft sill
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.11).translate(s * 0.48, 0.86, -0.44), mats.titanium);
    // Conformal U-shaped aft pressure bulkhead cheek at z = -0.84 (seals cleanly around bike tail ahead of dorsal fin!)
    const bhCheek = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.31, 0.085).translate(s * 0.39, 0.71, -0.84), mats.graphite);
    const bhSeal  = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.28, 0.095).translate(s * 0.31, 0.71, -0.84), mats.bronze);
    rig.add(sill, sillTrim, gasket, boss, clevis, bhCheek, bhSeal);
    // Machined docking latch lugs along the gold sill rail
    for (const lz of [-0.58, -0.18]) {
      rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.03, 0.08).translate(s * 0.48, 0.895, lz), mats.titanium));
    }
  }
  // Aft Pressure Bulkhead Life-Support O2/Avionics Manifold Pack (sits cleanly beneath rear canopy arch!)
  rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.14).translate(0, 0.59, -0.86), mats.titanium));
  rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.03).translate(0, 0.62, -0.785), mats.cruiseGlow));

  // 2B. Flat Modular Conformal Under-Belly Fuel-Cell Pack (replaces round cylinder — flush & angular!)
  const bellyCell = buildFlatBellyCell(1.88, 0.86, 0.15, mats, mats.boostGlow);
  bellyCell.position.set(0, 0.25, 0.08);
  rig.add(bellyCell);

  // 2C. Tight Swept-Delta Armored Wings + Flat Conformal Wing-Root Fuel Cells + Plumbed Square Scramjet Boosters!
  const heavyBoosters = [];
  for (const s of [-1, 1]) {
    const wingGeo = makeWing([[0.0, 0.66], [0.86, 0.36], [0.86, -0.78], [0.0, -0.68]], 0.14, 0.032, s < 0);
    wingGeo.rotateX(Math.PI * 0.5);
    const wing = new THREE.Mesh(wingGeo, mats.graphite);
    wing.position.set(s * 0.44, 0.42, -0.08);
    wing.rotation.z = s * -0.05;
    wing.castShadow = wing.receiveShadow = true;
    rig.add(wing);

    const panelGeo = makeWing([[0.06, 0.42], [0.58, 0.22], [0.58, -0.44], [0.06, -0.48]], 0.035, 0.012, s < 0);
    panelGeo.rotateX(Math.PI * 0.5);
    const panel = new THREE.Mesh(panelGeo, mats.body);
    panel.position.set(s * 0.44, 0.502, -0.06);
    panel.rotation.z = s * -0.05;
    rig.add(panel);

    // Machined Titanium Wing-Root Fuel-Cell Locking Tray Frame + Flat Hot-Swappable Wing-Root Fuel-Cell Cassette!
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.034, 0.90), mats.titanium);
    tray.position.set(s * 0.74, 0.488, 0.02);
    tray.rotation.z = s * -0.05;
    rig.add(tray);

    const wingCell = buildFlatWingCell(0.84, 0.32, 0.095, mats, mats.boostGlow, s);
    wingCell.position.set(s * 0.74, 0.525, 0.02);
    wingCell.rotation.z = s * -0.05;
    rig.add(wingCell);

    // Continuous Fuel Plumbing: Curved Titanium Cross-Feed Pipes (Belly Cell Flanks -> Underside of Wing-Root Cassettes!)
    for (const pz of [-0.26, 0.18]) {
      const feedPipe = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.41, 0.25, pz),
        new THREE.Vector3(s * 0.56, 0.27, pz),
        new THREE.Vector3(s * 0.68, 0.39, pz),
      ]);
      rig.add(new THREE.Mesh(new THREE.TubeGeometry(feedPipe, 10, 0.018, 8, false), mats.titanium));
    }

    // Twin Flat Manifold Conduits + Bolted Bronze Bulkhead Fuel-Port Couplings on Booster Inner Wall!
    for (const mz of [-0.14, 0.12]) {
      rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.034, 0.044).translate(s * 0.93, 0.49, mz), mats.titanium));
      rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.072, 0.088).translate(s * 1.005, 0.49, mz), mats.bronze));
    }

    // Structural Wing-to-Booster Titanium Saddle Gussets bolting wing spar directly into booster structural ribs!
    for (const gz of [-0.76, -0.14]) {
      rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.11).translate(s * 0.97, 0.39, gz), mats.titanium));
    }

    const booster = buildArmoredBooster(2.34, 0.48, 0.36, mats, mats.boostGlow, s);
    booster.grp.position.set(s * 1.24, 0.39, -0.26);
    rig.add(booster.grp);
    heavyBoosters.push(booster);

    // Chamfered Winglet-to-Booster Structural Root Fairing Collar
    rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.76).translate(s * 1.48, 0.41, -0.76), mats.titanium));

    const wlGeo = makeWing([[0.0, 0.48], [0.64, -0.24], [0.64, -0.66], [0.0, -0.58]], 0.048, 0.015, s < 0);
    wlGeo.rotateX(Math.PI * 0.5);
    const winglet = new THREE.Mesh(wlGeo, mats.graphite);
    winglet.position.set(s * 1.46, 0.41, -0.72);
    winglet.rotation.z = s * 0.32;
    winglet.castShadow = true;
    rig.add(winglet);

    // Wingtip Micro-RCS Roll/Yaw Attitude Thruster Pod + Navigation LED Beacon
    const tipRcs = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.065, 0.16).translate(s * 0.58, 0.0, -0.44), mats.titanium);
    const navLed = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), s > 0 ? mats.navRed : mats.navGreen);
    navLed.position.set(s * 0.64, 0.0, -0.30);
    winglet.add(tipRcs, navLed);
  }

  // 2D. Sleek Low-Profile Rear Half-Dome Clamshell Canopy
  const canopyPivot = new THREE.Group();
  canopyPivot.name = 'clamshell-canopy';
  canopyPivot.position.set(0, 0.89, 0.12);
  rig.add(canopyPivot);

  const canopyGlassGeo = loftArch([
    { z: -0.96, y: 0.00, rx: 0.395, ry: 0.30, power: 2.2 },
    { z: -0.46, y: 0.00, rx: 0.455, ry: 0.56, power: 2.2 },
    { z:  0.00, y: 0.00, rx: 0.455, ry: 0.59, power: 2.2 },
  ], 28, 0.018);
  canopyPivot.add(new THREE.Mesh(canopyGlassGeo, mats.glass));

  const rearCapGeo = loftArch([
    { z: -1.10, y: -0.01, rx: 0.31, ry: 0.14, power: 2.2 },
    { z: -0.96, y:  0.00, rx: 0.405, ry: 0.32, power: 2.2 },
  ], 24, 0.04);
  const rearCap = new THREE.Mesh(rearCapGeo, mats.graphite);
  rearCap.castShadow = true;
  canopyPivot.add(rearCap);

  for (const s of [-1, 1]) {
    canopyPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.055, 1.08).translate(s * 0.452, 0.0, -0.52), mats.graphite));
    // Machined titanium canopy actuator attachment clevis + forward interlock fork pin
    canopyPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.055, 0.095).translate(s * 0.468, 0.0, -0.56), mats.titanium));
    canopyPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.052, 0.075).translate(s * 0.465, 0.0, -0.01), mats.bronze));
  }
  const rearBow = new THREE.CatmullRomCurve3(
    Array.from({ length: 19 }, (_, i) => {
      const a = (i / 18) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      return new THREE.Vector3(Math.sign(ca) * Math.pow(Math.abs(ca), 2 / 2.2) * 0.460, Math.pow(Math.abs(sa), 2 / 2.2) * 0.595, -0.01);
    })
  );
  canopyPivot.add(new THREE.Mesh(new THREE.TubeGeometry(rearBow, 26, 0.020, 8, false), mats.graphite));

  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.31, -0.96),
    new THREE.Vector3(0, 0.565, -0.46),
    new THREE.Vector3(0, 0.598, -0.02),
  ]);
  canopyPivot.add(new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 14, 0.022, 8, false), mats.accent));

  // Real Two-Stage Telescoping Hydraulic Canopy Actuators (fixed-diameter graphite outer barrel + bronze inner piston!)
  const struts = [];
  for (const s of [-1, 1]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 1.0, 10), mats.graphite);
    const gland  = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.045, 10), mats.titanium);
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.0, 8), mats.bronze);
    rig.add(barrel, gland, piston);
    struts.push({ barrel, gland, piston, side: s });
  }

  // Dynamic Engine Glow Point Lights (cast real cyan + warm amber bounce onto the floor & hull!)
  const cruiseLight = new THREE.PointLight(0x52ccff, 1.4, 7.5, 1.8);
  cruiseLight.position.set(0, 0.72, -1.95);
  bike.add(cruiseLight);

  const boostLight = new THREE.PointLight(0xff9438, 2.2, 10.5, 1.6);
  boostLight.position.set(0, 0.42, -2.35);
  rig.add(boostLight);

  // === DOCK, THROTTLE & LIVE BOOSTER ANIMATION STATE ===
  let dockVal = 1.0;
  let throttle = 0.72; // 0 = idle, 0.5 = cruise, 1.0 = max afterburn!
  let vecPitch = 0.0;  // -1..+1 thrust vector pitch
  let vecRoll  = 0.0;  // -1..+1 asymmetric differential roll vectoring
  let hoverEnabled = true;

  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vDir = new THREE.Vector3();
  const upY = new THREE.Vector3(0, 1, 0);

  function setDock(t) {
    dockVal = Math.max(0, Math.min(1, t));
    const showRig = dockVal > 0.02;
    rig.visible = showRig;

    const slideT = showRig ? Math.max(0, Math.min(1, (0.65 - dockVal) / 0.63)) : 0;
    const canopyOpen = dockVal >= 0.65 ? Math.max(0, (1.0 - dockVal) / 0.35) : 1.0;
    const ease = (u) => u * u * (3 - 2 * u);
    const sE = ease(slideT), cE = ease(canopyOpen);

    bike.position.set(0, showRig ? (0.24 + sE * 0.08) : 0.22, showRig ? (-sE * 2.55) : 0);
    bike.rotation.x = showRig ? sE * 0.018 : 0;

    const liftY = cE * 0.88;
    const tiltX = -cE * 0.14;
    canopyPivot.position.set(0, 0.89 + liftY, 0.12);
    canopyPivot.rotation.x = tiltX;

    if (showRig) {
      const ca = Math.cos(tiltX), sa = Math.sin(tiltX);
      for (const st of struts) {
        vA.set(st.side * 0.48, 0.85, -0.44);
        const ly = 0.0, lz = -0.56;
        vB.set(st.side * 0.47, 0.89 + liftY + ly * ca - lz * sa, 0.12 + ly * sa + lz * ca);
        vDir.subVectors(vB, vA);
        const len = Math.max(0.05, vDir.length());
        const show = len > 0.10;
        st.barrel.visible = st.gland.visible = st.piston.visible = show;
        if (show) {
          vDir.normalize();
          const bLen = Math.min(0.46, len * 0.58);
          const q = st.barrel.quaternion.setFromUnitVectors(upY, vDir);
          st.barrel.position.copy(vA).addScaledVector(vDir, bLen * 0.5);
          st.barrel.scale.set(1, bLen, 1);
          st.gland.position.copy(vA).addScaledVector(vDir, bLen);
          st.gland.quaternion.copy(q);
          st.piston.position.copy(vA).addScaledVector(vDir, len * 0.5);
          st.piston.scale.set(1, len, 1);
          st.piston.quaternion.copy(q);
        }
      }
    }
  }

  function update(t, dt) {
    // Subtle hover breathing bob
    root.position.y = hoverEnabled ? Math.sin(t * 2.1) * 0.028 : 0;

    // 1. Animate 3 Round X-34 Cruise Turbines (spinning compressor fans + 2-axis gimbaled vector nozzles + cyan plumes!)
    const cPow = Math.max(0.08, throttle);
    const flick1 = 0.92 + 0.08 * Math.sin(t * 42.0) + 0.04 * Math.cos(t * 67.0);
    mats.cruiseGlow.emissiveIntensity = 0.9 + cPow * 2.4 * flick1;
    cruiseLight.intensity = 0.35 + cPow * 2.2 * flick1;

    // Pilot's head subtly tracks into pitch & roll turns!
    pilot.headGrp.rotation.y = THREE.MathUtils.clamp(vecRoll * 0.26, -0.26, 0.26);
    pilot.headGrp.rotation.z = THREE.MathUtils.clamp(-vecRoll * 0.08, -0.10, 0.10);
    pilot.headGrp.rotation.x = THREE.MathUtils.clamp(-vecPitch * 0.10, -0.12, 0.12);

    cruiseTurbines.forEach((ct, idx) => {
      ct.fanGrp.rotation.z += dt * (6.0 + cPow * 34.0) * (idx === 1 ? -1 : 1);
      // 2-Axis Gimbaled Thrust Vectoring on ALL 3 smaller bike turbines!
      // Pitch + differential roll on side turbines (ct.side = +-1), plus coordinated yaw sweep on all 3 (clamped clean of tail cone!)
      const cPitch = THREE.MathUtils.clamp((vecPitch + ct.side * vecRoll * 0.65) * 0.17, -0.18, 0.18);
      const cYaw   = THREE.MathUtils.clamp(vecRoll * 0.15, -0.15, 0.15);
      ct.nozzlePivot.rotation.x = cPitch;
      ct.nozzlePivot.rotation.y = cYaw;

      const pLen = (0.18 + cPow * 1.15) * (0.94 + 0.06 * Math.sin(t * 48 + idx * 2.1));
      const pRad = 0.65 + cPow * 0.45;
      ct.plume.grp.visible = throttle > 0.04;
      ct.plume.grp.scale.set(pRad, pRad, pLen);
      ct.plume.diamonds.forEach((d, di) => {
        const pulse = 0.82 + 0.25 * Math.sin(t * 36 - di * 1.4 + idx);
        d.scale.setScalar(pulse);
      });
    });

    // 2. Animate 2 Heavy Square Vector-Thrust Boosters (2D petals + afterburner plumes!)
    // Boosters automatically spool down to standby if rig is not sealed, and roar to life when sealed!
    const sealedK = dockVal > 0.94 ? 1.0 : 0.08;
    const bPow = throttle * sealedK;
    const flick2 = 0.90 + 0.10 * Math.sin(t * 35.0 + 1.2) + 0.05 * Math.cos(t * 59.0);

    mats.boostGlow.emissiveIntensity = 0.35 + bPow * 3.2 * flick2;
    boostLight.intensity = rig.visible ? (0.15 + bPow * 4.2 * flick2) : 0;

    heavyBoosters.forEach((hb, idx) => {
      // Nozzle aperture pinches tight at cruise and flares wide open at max afterburner!
      const aperture = (1.0 - bPow) * 0.20; // smaller = wider open exhaust!
      // 2D Thrust-Vectoring deflection (subtle authentic F-22 +-10 deg pitch + differential roll!)
      const defl = THREE.MathUtils.clamp((vecPitch + hb.side * vecRoll) * 0.18, -0.18, 0.18);
      hb.topPivot.rotation.x = aperture + defl;
      hb.botPivot.rotation.x = -aperture + defl;
      hb.plumePivot.rotation.x = defl * 0.75;

      hb.plume.grp.visible = bPow > 0.05;
      const bLen = (0.22 + bPow * 1.38) * (0.92 + 0.08 * Math.sin(t * 39 + idx * 1.7));
      const bRad = 0.72 + bPow * 0.42;
      hb.plume.grp.scale.set(bRad, bRad * (1.05 - aperture * 1.2), bLen);
      hb.plume.diamonds.forEach((d, di) => {
        const pulse = 0.80 + 0.30 * Math.sin(t * 32 - di * 1.6 + idx);
        d.scale.setScalar(pulse);
      });
    });
  }

  setDock(1.0);
  update(0, 0.016);

  return {
    root, bike, rig, canopyPivot, mats,
    setDock,
    setThrottle(v) { throttle = Math.max(0, Math.min(1, v)); },
    setVector(p, r) { vecPitch = p; vecRoll = r; },
    setHover(on) { hoverEnabled = !!on; },
    setRiderVisible(v) { rider.visible = !!v; },
    update,
  };
}
