// Ported directly from asset-lab/dart-wedge-model.js (global script for gallery-3d build)
(function() {
// Dart Wedge — Pass 2 Cleanup, Sculpted Details, Procedural Aerospace PBR & Live Booster Animations
// Unified manufacturer language: ceramic-sand aircraft skin + brushed graphite-titanium FAST-Pack + terracotta stripes.
// Coordinate convention: +Z = forward nose, +Y = up, +X = pilot's left. Units = metres.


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

// Shared 5-panel flat-faceted GT panoramic glass arch (full-width base + crisp angled side panes + wide flat roof!)
function evalCanopyPoint(sec, t, offset = 0) {
  const rx = Math.max(0.02, sec.rx + offset);
  const ry = Math.max(0.02, sec.ry + offset);
  const sX = sec.shoulderX ?? 0.80;
  const sY = sec.shoulderY ?? 0.72;
  const rX = sec.roofX ?? 0.46;
  // 5 crisp flat panels: (+1,0)->(+sX,sY)->(+rX,1)->(-rX,1)->(-sX,sY)->(-1,0)
  const pts = [
    [ 1.0, 0.0],
    [  sX,  sY],
    [  rX, 1.0],
    [ -rX, 1.0],
    [ -sX,  sY],
    [-1.0, 0.0],
  ];
  const seg = Math.min(4, Math.floor(t * 5));
  const u = t * 5 - seg;
  const px = (pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * u) * rx;
  const py = sec.y + (pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * u) * ry;
  return [px, py, sec.z];
}

function loftArch(sections, radialSegs = 5, thickness = 0.016) {
  const pos = [], idx = [];
  const nS = sections.length;
  const segs = 5; // 5 flat laminated glass panes connected by frames!
  const stride = segs + 1;

  for (let s = 0; s < nS; s++) for (let r = 0; r <= segs; r++) pos.push(...evalCanopyPoint(sections[s], r / segs, 0));
  for (let s = 0; s < nS - 1; s++) for (let r = 0; r < segs; r++) {
    const a = s * stride + r, b = a + 1, c = (s + 1) * stride + r, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }

  if (thickness > 0) {
    const off = pos.length / 3;
    for (let s = 0; s < nS; s++) for (let r = 0; r <= segs; r++) pos.push(...evalCanopyPoint(sections[s], r / segs, -thickness));
    for (let s = 0; s < nS - 1; s++) for (let r = 0; r < segs; r++) {
      const a = off + s * stride + r, b = a + 1, c = off + (s + 1) * stride + r, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  // Flat per-panel normals so every glass facet reads as a real flat framed panel!
  const flatG = g.toNonIndexed();
  flatG.computeVertexNormals();
  return flatG;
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

// Volumetric layered plasma exhaust plume (core + mid + outer + Overdrive shock halo + 5 traveling Mach shock diamonds + streaming supersonic sparks!)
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

  const overHalo = mkCone(baseRx * 1.08, baseRy * 1.08, baseLen * 1.48, midCol, 0.18);
  overHalo.position.z = -0.06;
  const outer    = mkCone(baseRx * 1.06, baseRy * 1.06, baseLen * 1.18, outerCol, 0.26);
  const mid      = mkCone(baseRx * 0.82, baseRy * 0.82, baseLen * 0.92, midCol,   0.52);
  const core     = mkCone(baseRx * 0.50, baseRy * 0.50, baseLen * 0.62, coreCol,  0.92);

  // 5 Tight crisp Mach shock-diamonds + razor-thin supersonic compression rings inside the jet stream!
  const diamonds = [];
  const shockRings = [];
  for (let i = 0; i < 5; i++) {
    const sc = 1 - i * 0.16;
    const dGeo = new THREE.OctahedronGeometry(1, 0);
    dGeo.scale(baseRx * 0.36 * sc, baseRy * 0.36 * sc, baseLen * 0.11 * sc);
    const dm = new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({
      color: coreCol, transparent: true, opacity: 0.72 * sc,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const baseZ = -(0.14 + i * 0.18) * baseLen;
    dm.position.z = baseZ;
    grp.add(dm);
    diamonds.push({ mesh: dm, baseZ, idx: i });

    if (i < 3) {
      const rMesh = new THREE.Mesh(
        new THREE.TorusGeometry(baseRx * (0.64 - i * 0.08), baseRx * 0.026, 6, 22),
        new THREE.MeshBasicMaterial({ color: coreCol, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      rMesh.position.z = baseZ;
      grp.add(rMesh);
      shockRings.push({ mesh: rMesh, idx: i });
    }
  }

  // 12 Fine needle-thin supersonic plasma ember streaks tightly collimated inside the exhaust slipstream!
  const sparks = [];
  const spGeo = new THREE.BoxGeometry(baseRx * 0.042, baseRy * 0.042, baseLen * 0.16);
  const spMat = new THREE.MeshBasicMaterial({ color: coreCol, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 12; i++) {
    const sm = new THREE.Mesh(spGeo, spMat);
    sm.visible = false;
    grp.add(sm);
    sparks.push({
      mesh: sm,
      ang: (i / 12) * Math.PI * 2 + (i % 3) * 0.5,
      radK: 0.18 + ((i * 37) % 100) / 145,
      phase: (i * 0.167) % 1.0,
      speed: 2.8 + (i % 4) * 0.65,
    });
  }

  grp.add(overHalo, outer, mid, core);
  return { grp, overHalo, outer, mid, core, diamonds, shockRings, sparks, baseRx, baseRy, baseLen };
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
function buildPilotRider(mats) {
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

  // 1. PELVIS & RECLINED RECUMBENT ANATOMICAL TORSO (lowered 2.5 cm for generous headroom under flat panoramic roof!)
  const pelvisPos = new THREE.Vector3(0, 0.585, -0.32);
  const torsoGrp = new THREE.Group();
  torsoGrp.position.copy(pelvisPos);
  torsoGrp.rotation.x = -0.36;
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

  // Structured jacket details: waist belt, raised moto collar, spine armor plates & subtle terracotta shoulder stripes
  torsoGrp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.146, 0.042, 18).scale(1.0, 1.0, 0.74).translate(0, 0.07, 0), gearMat));
  torsoGrp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.055, 16).translate(0, 0.43, 0), mats.graphite));
  for (let i = 0; i < 4; i++) {
    torsoGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.11 - i * 0.01, 0.055, 0.026).translate(0, 0.14 + i * 0.072, -0.112), mats.graphite));
  }
  for (const s of [-1, 1]) {
    torsoGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.022, 0.11).translate(s * 0.135, 0.395, 0.0), mats.accent));
  }

  // Pelvis seated hip base bridging cleanly into trousers on deeper recumbent seat pan
  const hipBase = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 10).scale(1.06, 0.76, 0.86), pantsMat);
  hipBase.position.set(0, 0.580, -0.305);
  hipBase.castShadow = true;
  rider.add(hipBase);

  // 2. NECK & SCULPTED GENERIC MALE HEAD (8.5+ cm clean headroom under flat panoramic glass roof!)
  const neckBase = new THREE.Vector3(0, 0.987, -0.468);
  const neckTop  = new THREE.Vector3(0, 1.037, -0.448);
  rider.add(makeLimbSeg(neckBase, neckTop, 0.052, 0.047, skinMat, 12));

  const headGrp = new THREE.Group();
  headGrp.position.set(0, 1.037, -0.448);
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

  // 3. LEFT & RIGHT ARTICULATED ARMS (Exact 2-Bone IK: Shoulder -> Relaxed Elbow -> Swept Recumbent Grip!)
  for (const s of [-1, 1]) {
    const pShoulder = new THREE.Vector3(s * 0.186, 0.930, -0.435);
    const pGrip     = new THREE.Vector3(s * 0.295, 0.845,  0.040);
    const pWrist    = new THREE.Vector3(s * 0.290, 0.848, -0.015);
    const poleArm   = new THREE.Vector3(s * 0.30, -1.0, -0.15); // tucked cleanly inside sills, zero knee clip!
    const pElbow    = solveTwoBoneIK(pShoulder, pWrist, 0.285, 0.265, poleArm);

    addJoint(pShoulder, 0.062, jacketMat, 1.02, 0.96, 1.08);
    addJoint(pElbow,    0.046, mats.graphite, 0.95, 0.95, 1.12);
    addJoint(pWrist,    0.034, gearMat);

    rider.add(makeLimbSeg(pShoulder, pElbow, 0.054, 0.044, jacketMat));
    rider.add(makeLimbSeg(pElbow, pWrist, 0.042, 0.032, jacketMat));
    rider.add(makeLimbSeg(pWrist, pGrip, 0.032, 0.028, gearMat));

    // Sculpted Gloved Hand gripping the swept recumbent yoke bar
    const handGrp = new THREE.Group();
    handGrp.position.copy(pGrip);
    handGrp.rotation.y = s * 1.15;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.036, 0.058), gearMat);
    palm.position.set(0, 0.018, -0.010);
    const fingers = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.084, 10, 1, false, -0.4, Math.PI * 1.45).rotateZ(Math.PI * 0.5), gearMat);
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.014, 0.022).translate(0, 0.034, 0.014), mats.bronze);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.036, 4, 8).rotateZ(s * 0.95).translate(-s * 0.042, 0.016, 0.012), gearMat);
    handGrp.add(palm, fingers, knuckle, thumb);
    rider.add(handGrp);
  }

  // 4. LEFT & RIGHT ARTICULATED LEGS (Exact 2-Bone IK: Long Comfortable Recumbent Legroom -> Forward Pedals!)
  for (const s of [-1, 1]) {
    const pHip    = new THREE.Vector3(s * 0.102, 0.605, -0.250);
    const pAnkle  = new THREE.Vector3(s * 0.145, 0.595,  0.545);
    const poleLeg = new THREE.Vector3(s * 0.14, 1.0, 0.12); // comfortable knee bend, completely below & clear of arms!
    const pKnee   = solveTwoBoneIK(pHip, pAnkle, 0.430, 0.410, poleLeg);

    addJoint(pHip,   0.074, pantsMat);
    addJoint(pKnee,  0.052, pantsMat);
    const kPad = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8).scale(0.85, 0.95, 0.72), mats.graphite);
    kPad.position.copy(pKnee).add(new THREE.Vector3(0, 0.020, 0.016));
    rider.add(kPad);
    addJoint(pAnkle, 0.038, gearMat);

    rider.add(makeLimbSeg(pHip, pKnee, 0.076, 0.054, pantsMat));
    rider.add(makeLimbSeg(pKnee, pAnkle, 0.050, 0.036, pantsMat));

    // Sculpted Riding Boot planted cleanly against the angled forward recumbent footrest pedal (z = +0.58)!
    const bootGrp = new THREE.Group();
    bootGrp.position.set(s * 0.145, 0.582, 0.562);
    bootGrp.rotation.x = -0.85; // toes angled up along the pedal plate!
    const ankleCol = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.044, 0.08, 10).translate(0, 0.042, -0.034), gearMat);
    const footBody = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.054, 0.210).translate(0, 0.008, 0.012), gearMat);
    const toeCap   = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 8).scale(1.02, 0.66, 1.12).translate(0, 0.002, 0.112), gearMat);
    const heelBlk  = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.024, 0.066).translate(0, -0.022, -0.060), mats.graphite);
    const sole     = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.016, 0.230).translate(0, -0.016, 0.014), mats.graphite);
    bootGrp.add(ankleCol, footBody, toeCap, heelBlk, sole);
    rider.add(bootGrp);
  }

  return { group: rider, headGrp };
}

function buildDartWedge() {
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

  const auxTex = mkCanvasTex(192, 128, (g, W, H) => {
    g.fillStyle = '#0a141c'; g.fillRect(0, 0, W, H);
    // Propulsion & thermal vectoring bars
    g.fillStyle = '#4ad2ff'; g.fillRect(14, 16, 62, 10);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#182b3a'; g.fillRect(14, 36 + i * 20, 160, 12);
      g.fillStyle = i < 2 ? '#58dcff' : '#ffaa44';
      g.fillRect(14, 36 + i * 20, 105 + ((i * 19) % 45), 12);
    }
    g.strokeStyle = '#4ad2ff'; g.lineWidth = 2; g.strokeRect(3, 3, W - 6, H - 6);
  }, true, 1, 1);

  const navTex = mkCanvasTex(192, 128, (g, W, H) => {
    g.fillStyle = '#071418'; g.fillRect(0, 0, W, H);
    // Orbital / Sky City radar rings & vector waypoint
    g.strokeStyle = 'rgba(74, 210, 255, 0.42)'; g.lineWidth = 1.5;
    for (const rad of [20, 38, 54]) { g.beginPath(); g.arc(96, 64, rad, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = '#2ee680'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(96, 64); g.lineTo(132, 34); g.stroke();
    g.fillStyle = '#ffaa44'; g.fillRect(129, 31, 7, 7);
    g.fillStyle = '#4ad2ff'; g.fillRect(14, 14, 36, 8);
    g.strokeStyle = '#2ee680'; g.lineWidth = 2; g.strokeRect(3, 3, W - 6, H - 6);
  }, true, 1, 1);

  const panoTex = mkCanvasTex(512, 64, (g, W, H) => {
    g.fillStyle = '#06111a'; g.fillRect(0, 0, W, H);
    // Ultrawide panoramic GT cruiser heading tape, speed & orbital altitude telemetry ribbon
    g.strokeStyle = 'rgba(74, 210, 255, 0.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(16, 46); g.lineTo(W - 16, 46); g.stroke();
    for (let x = 28; x < W - 24; x += 24) {
      g.fillStyle = (x % 72 === 28) ? '#ffaa44' : '#4ad2ff';
      g.fillRect(x, (x % 72 === 28) ? 24 : 34, 3, (x % 72 === 28) ? 22 : 12);
    }
    // Center heading chevron & twin status badges
    g.fillStyle = '#ffaa44'; g.fillRect(W * 0.5 - 12, 10, 24, 8);
    g.fillStyle = '#2ee680'; g.fillRect(22, 12, 54, 10);
    g.fillStyle = '#58dcff'; g.fillRect(W - 82, 12, 60, 10);
    g.strokeStyle = 'rgba(214, 169, 88, 0.55)'; g.lineWidth = 2; g.strokeRect(2, 2, W - 4, H - 4);
  }, true, 1, 1);

  const sideTouchTex = mkCanvasTex(192, 64, (g, W, H) => {
    g.fillStyle = '#08121c'; g.fillRect(0, 0, W, H);
    const cols = ['#4ad2ff', '#ffaa44', '#2ee680', '#4ad2ff'];
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#142432'; g.fillRect(10 + i * 44, 10, 36, 44);
      g.fillStyle = cols[i]; g.fillRect(14 + i * 44, 16, 28, 8);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(14 + i * 44, 32, 22, 14);
    }
    g.strokeStyle = 'rgba(74, 210, 255, 0.5)'; g.lineWidth = 2; g.strokeRect(2, 2, W - 4, H - 4);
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
    seat: new THREE.MeshStandardMaterial({ color: 0x5c3c2a, roughness: 0.72, metalness: 0.04 }), // warm saddle-tan GT leather!
    suede: new THREE.MeshStandardMaterial({ color: 0x2a2422, roughness: 0.90, metalness: 0.02 }),
    darkVoid: new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.94, metalness: 0.10 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xb4dcf5, roughness: 0.02, metalness: 0.12,
      transparent: true, opacity: 0.15, clearcoat: 1.0, clearcoatRoughness: 0.02,
      side: THREE.DoubleSide, depthWrite: false,
    }),
    windGlass: new THREE.MeshPhysicalMaterial({
      color: 0xbce2fa, roughness: 0.02, metalness: 0.10,
      transparent: true, opacity: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.02,
      side: THREE.DoubleSide, depthWrite: false,
    }),
    cruiseGlow: new THREE.MeshStandardMaterial({
      color: 0x8ae6ff, emissive: 0x4bc8ff, emissiveIntensity: 2.5, roughness: 0.18,
    }),
    cabinGlow: new THREE.MeshStandardMaterial({
      color: 0xffd699, emissive: 0xffa644, emissiveIntensity: 1.9, roughness: 0.25,
    }),
    tailGlow: new THREE.MeshStandardMaterial({
      color: 0xff5a36, emissive: 0xff2e14, emissiveIntensity: 2.8, roughness: 0.16,
    }),
    hudScreen: new THREE.MeshStandardMaterial({
      color: 0x102838, map: hudTex, emissiveMap: hudTex, emissive: 0xffffff, emissiveIntensity: 1.85, roughness: 0.14, metalness: 0.1,
    }),
    auxScreen: new THREE.MeshStandardMaterial({
      color: 0x102838, map: auxTex, emissiveMap: auxTex, emissive: 0xffffff, emissiveIntensity: 1.75, roughness: 0.14, metalness: 0.1,
    }),
    navScreen: new THREE.MeshStandardMaterial({
      color: 0x102838, map: navTex, emissiveMap: navTex, emissive: 0xffffff, emissiveIntensity: 1.75, roughness: 0.14, metalness: 0.1,
    }),
    panoScreen: new THREE.MeshStandardMaterial({
      color: 0x102838, map: panoTex, emissiveMap: panoTex, emissive: 0xffffff, emissiveIntensity: 1.85, roughness: 0.12, metalness: 0.1,
    }),
    sideTouchScreen: new THREE.MeshStandardMaterial({
      color: 0x102838, map: sideTouchTex, emissiveMap: sideTouchTex, emissive: 0xffffff, emissiveIntensity: 1.65, roughness: 0.14, metalness: 0.1,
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

  // 1A. Sculpted Lofted Dart-Wedge Hull (terminates cleanly at z = -1.02 into integrated GT rear deck — ZERO tail overlap!)
  const hullGeo = loftSections([
    { z: -1.04, y: 0.61, rx: 0.36, ry: 0.19, power: 2.8, bottomFlat: 0.68 },
    { z: -0.56, y: 0.44, rx: 0.39, ry: 0.08, power: 3.4, bottomFlat: 0.80 }, // deep recumbent seat floor (y_top = 0.52)
    { z:  0.10, y: 0.44, rx: 0.41, ry: 0.08, power: 3.4, bottomFlat: 0.80 }, // long flat legwell floor
    { z:  0.68, y: 0.45, rx: 0.47, ry: 0.08, power: 3.2, bottomFlat: 0.78 }, // deep forward pedal bay
    { z:  1.06, y: 0.57, rx: 0.52, ry: 0.17, power: 2.6, bottomFlat: 0.70 }, // nose cowl rises cleanly ahead of pedals
    { z:  1.62, y: 0.55, rx: 0.35, ry: 0.12, power: 2.8, bottomFlat: 0.72 },
    { z:  2.20, y: 0.53, rx: 0.15, ry: 0.070, power: 2.8, bottomFlat: 0.72 },
    { z:  2.42, y: 0.52, rx: 0.05, ry: 0.032, power: 2.4 },
  ], 34);
  const hullMesh = new THREE.Mesh(hullGeo, mats.body);
  hullMesh.castShadow = hullMesh.receiveShadow = true;
  bike.add(hullMesh);

  // Sculpted Ceramic Cockpit Side Coaming Bulwarks (set wider at x = ±0.395 for roomy interior!)
  for (const s of [-1, 1]) {
    const coamGeo = loftSections([
      { z: -0.84, y: 0.64, rx: 0.060, ry: 0.075, power: 2.8 },
      { z: -0.30, y: 0.62, rx: 0.065, ry: 0.095, power: 3.0 },
      { z:  0.54, y: 0.63, rx: 0.070, ry: 0.090, power: 3.0 },
      { z:  0.96, y: 0.64, rx: 0.060, ry: 0.065, power: 2.8 },
    ], 16);
    coamGeo.translate(s * 0.395, 0, 0);
    const coam = new THREE.Mesh(coamGeo, mats.body);
    coam.castShadow = coam.receiveShadow = true;
    bike.add(coam);
  }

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
    { z: 0.86, y: 0.755, rx: 0.13, ry: 0.022, power: 2.4 },
    { z: 1.12, y: 0.735, rx: 0.13, ry: 0.022, power: 2.4 },
    { z: 1.66, y: 0.665, rx: 0.095, ry: 0.018, power: 2.4 },
    { z: 2.28, y: 0.585, rx: 0.04, ry: 0.014, power: 2.2 },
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
      new THREE.Vector3(s * 0.28, 0.44, -0.08),
      new THREE.Vector3(s * 0.28, 0.54, -0.68),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 14, 0.022, 8, false), mats.graphite));
    // Diagonal trellis cross-brace strut anchoring waist rail back to the keel frame
    const brace = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.16, 0.43, 0.16),
      new THREE.Vector3(s * 0.28, 0.45, -0.08),
      new THREE.Vector3(s * 0.16, 0.43, -0.44),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(brace, 10, 0.015, 6, false), mats.titanium));
    // Forward Recumbent Footrest Pedal Assembly inside the deep cockpit legwell (x = ±0.145, z = +0.58!)
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.13).rotateX(-0.72).translate(s * 0.145, 0.565, 0.59), mats.titanium));
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.016, 0.11).rotateX(-0.72).translate(s * 0.145, 0.574, 0.582), mats.graphite));
    bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.10, 8).rotateX(0.45).translate(s * 0.145, 0.525, 0.61), mats.bronze));
  }

  // PREMIUM ORBITAL GT CRUISER CABIN: Plush Saddle-Tan Leather Lounge Seat + Padded Armrests + Warm Ambient Lighting!
  const seatPanGeo = loftSections([
    { z: -0.56, y: 0.55, rx: 0.22, ry: 0.045, power: 2.8 },
    { z: -0.30, y: 0.52, rx: 0.23, ry: 0.045, power: 2.8 },
    { z: -0.02, y: 0.545, rx: 0.21, ry: 0.048, power: 2.8 }, // plush front under-thigh bolster
  ], 18);
  bike.add(new THREE.Mesh(seatPanGeo, mats.seat));
  // Dark charcoal suede cockpit floor carpet + subtle warm-amber footwell ambient LED bar
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.016, 1.18).translate(0, 0.515, 0.06), mats.suede));
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.010, 0.014).translate(0, 0.535, 0.46), mats.cabinGlow));

  // Reclined Plush Quilted GT Bucket Seat + Suede Side Bolsters + Bronze Trim + Contoured Headrest Pillow
  const backGrp = new THREE.Group();
  backGrp.position.set(0, 0.55, -0.40);
  backGrp.rotation.x = -0.36;
  backGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.45, 0.052).translate(0, 0.22, 0), mats.seat));
  backGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.48, 0.030).translate(0, 0.22, -0.034), mats.graphite));
  // Quilted horizontal lumbar/thoracic comfort ribs on seat face
  for (let q = 0; q < 4; q++) {
    backGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.018).translate(0, 0.08 + q * 0.095, 0.028), mats.seat));
  }
  // Plush curved GT headrest pillow with bronze collar trim
  backGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.125, 0.062).translate(0, 0.495, 0.014), mats.seat));
  backGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.044).translate(0, 0.430, 0.010), mats.bronze));
  for (const s of [-1, 1]) {
    backGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.39, 0.098).translate(s * 0.190, 0.21, 0.028), mats.suede));
    backGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.36, 0.014).translate(s * 0.162, 0.21, 0.072), mats.bronze));
  }
  bike.add(backGrp);

  // Padded Saddle-Tan Leather Inner Armrests + Left & Right Side-Console Touchscreens + Warm Ambient Sill Strips!
  for (const s of [-1, 1]) {
    // Plush leather armrest bolster along inner cockpit coaming
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.62).translate(s * 0.345, 0.695, -0.18), mats.seat));
    // Warm-amber luxury ambient LED accent strip tucked neatly along inner coaming lip
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.88).translate(s * 0.360, 0.728, -0.02), mats.cabinGlow));
    // Angled side-console illuminated touchscreen panel (climate, autopilot, comms & docking shortcuts!)
    const sideCon = new THREE.Group();
    sideCon.position.set(s * 0.305, 0.705, 0.18);
    sideCon.rotation.y = s * -1.18;
    sideCon.rotation.x = 0.52;
    sideCon.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.072, 0.020), mats.graphite));
    sideCon.add(new THREE.Mesh(new THREE.PlaneGeometry(0.195, 0.054).rotateY(Math.PI).translate(0, 0, -0.012), mats.sideTouchScreen));
    bike.add(sideCon);
  }

  // Sculpted Luxury GT Butterfly Flight Yoke (grips at x = ±0.295, y = 0.845, z = +0.04)
  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.325, 0.835, -0.01),
    new THREE.Vector3(-0.260, 0.855,  0.12),
    new THREE.Vector3( 0.0,   0.855,  0.34),
    new THREE.Vector3( 0.260, 0.855,  0.12),
    new THREE.Vector3( 0.325, 0.835, -0.01),
  ]);
  bike.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 22, 0.019, 8, false), mats.graphite));
  bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.044, 0.28, 12).rotateX(-0.25).translate(0, 0.72, 0.37), mats.bronze));
  // Brushed-titanium + bronze center GT steering hub badge
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.034, 0.072).translate(0, 0.842, 0.34), mats.titanium));
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.042, 0.036).translate(0, 0.858, 0.325), mats.bronze));
  for (const s of [-1, 1]) {
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.045, 0.048).translate(s * 0.08, 0.860, 0.335), mats.graphite));
    bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.135, 10).rotateZ(Math.PI * 0.5).rotateY(s * 1.15).translate(s * 0.295, 0.845, 0.04), mats.seat));
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.046, 0.044).rotateY(s * 1.15).translate(s * 0.270, 0.855, 0.105), mats.graphite));
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.012, 0.018).rotateY(s * 0.95).translate(s * 0.315, 0.840, 0.08), mats.titanium));
  }

  // 6-SCREEN PANORAMIC GT GLASS COCKPIT SUITE (Ultrawide Pano Ribbon + Center PFD + Left Aux + Right Nav + Combiner HUD!)
  for (const s of [-1, 1]) {
    bike.add(new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.12, 6).rotateX(-0.18).translate(s * 0.09, 0.805, 0.46), mats.titanium));
  }
  const hudGrp = new THREE.Group();
  hudGrp.position.set(0, 0.875, 0.45);
  hudGrp.rotation.x = 0.30;
  // Center Primary Flight Display (PFD)
  hudGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.118, 0.028), mats.graphite));
  hudGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.056).translate(0, 0.062, -0.024), mats.graphite));
  hudGrp.add(new THREE.Mesh(new THREE.PlaneGeometry(0.210, 0.090).rotateY(Math.PI).translate(0, 0, -0.016), mats.hudScreen));
  // Left Auxiliary Propulsion MFD + Right Orbital Radar/Nav MFD (angled smoothly inward)
  for (const s of [-1, 1]) {
    const mfd = new THREE.Group();
    mfd.position.set(s * 0.192, -0.004, -0.032);
    mfd.rotation.y = s * -0.36;
    mfd.add(new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.108, 0.026), mats.graphite));
    mfd.add(new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.012, 0.048).translate(0, 0.056, -0.020), mats.graphite));
    mfd.add(new THREE.Mesh(new THREE.PlaneGeometry(0.134, 0.084).rotateY(Math.PI).translate(0, 0, -0.015), s < 0 ? mats.auxScreen : mats.navScreen));
    hudGrp.add(mfd);
  }
  // Ultrawide Panoramic Upper GT Dash Ribbon spanning full cockpit cowl width!
  hudGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.052, 0.022).translate(0, 0.092, 0.032), mats.graphite));
  hudGrp.add(new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.038).rotateY(Math.PI).translate(0, 0.092, 0.019), mats.panoScreen));
  // Frameless Floating Holographic HUD Combiner Glass perched above panoramic ribbon
  hudGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.064, 0.005).rotateX(-0.18).translate(0, 0.148, 0.028), mats.windGlass));
  for (const s of [-1, 1]) {
    hudGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.044, 0.014).translate(s * 0.068, 0.128, 0.028), mats.bronze));
  }
  bike.add(hudGrp);

  // PERMANENT FULL-WIDTH FRAMED MULTI-PANE FLAT GT WINDSCREEN (5 flat glass panels joined by sleek frames!)
  const windSections = [
    { z: 0.12, y: 0.65, rx: 0.445, ry: 0.62, shoulderX: 0.82, shoulderY: 0.72, roofX: 0.48 },
    { z: 0.66, y: 0.66, rx: 0.425, ry: 0.39, shoulderX: 0.80, shoulderY: 0.70, roofX: 0.46 },
    { z: 1.24, y: 0.63, rx: 0.275, ry: 0.05, shoulderX: 0.78, shoulderY: 0.68, roofX: 0.44 },
  ];
  const windGeo = loftArch(windSections, 5, 0.016);
  bike.add(new THREE.Mesh(windGeo, mats.windGlass));

  const addFacetedBow = (parent, sec, rTube, mat) => {
    const pts = [0, 0.2, 0.4, 0.6, 0.8, 1.0].map((t) => new THREE.Vector3(...evalCanopyPoint(sec, t, 0.004)));
    for (let i = 0; i < 5; i++) parent.add(makeLimbSeg(pts[i], pts[i + 1], rTube, rTube, mat, 8));
  };
  addFacetedBow(bike, { ...windSections[0], rx: 0.449, ry: 0.624 }, 0.016, mats.graphite);
  addFacetedBow(bike, { ...windSections[0], z: 0.106, rx: 0.436, ry: 0.612 }, 0.010, mats.bronze);

  // Sleek structural panel frame mullions connecting all 5 flat windscreen panes!
  for (const tFrac of [0.0, 0.2, 0.4, 0.6, 0.8, 1.0]) {
    const rM = (tFrac === 0.0 || tFrac === 1.0) ? 0.014 : 0.010;
    const matM = (tFrac === 0.4 || tFrac === 0.6) ? mats.titanium : mats.graphite;
    const pts = windSections.map((sec) => new THREE.Vector3(...evalCanopyPoint(sec, tFrac, 0.004)));
    for (let i = 0; i < pts.length - 1; i++) bike.add(makeLimbSeg(pts[i], pts[i + 1], rM, rM * 0.9, matM, 8));
  }
  for (const s of [-1, 1]) {
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.040, 0.070).translate(s * 0.440, 0.648, 0.12), mats.bronze));
  }

  // Swept Outrigger GT Engine Pylons + Smooth Tapered Fillets + Twin Side Vectoring Cruise Turbines!
  const cruiseTurbines = [];
  for (const s of [-1, 1]) {
    const wGeo = makeWing([[0.0, 0.20], [0.60, -0.10], [0.60, -0.44], [0.0, -0.40]], 0.056, 0.016, s < 0);
    wGeo.rotateX(Math.PI * 0.5);
    const wing = new THREE.Mesh(wGeo, mats.body);
    wing.position.set(s * 0.28, 0.58, -0.78);
    wing.rotation.z = s * 0.05;
    wing.castShadow = wing.receiveShadow = true;
    bike.add(wing);

    // Clean sleek dark-graphite leading edge fillet + titanium turbine collar clamp
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.44).translate(s * 0.72, 0.61, -1.04), mats.titanium));
    const feedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.30, 0.58, -1.06),
      new THREE.Vector3(s * 0.56, 0.60, -1.12),
      new THREE.Vector3(s * 0.76, 0.61, -1.12),
    ]);
    bike.add(new THREE.Mesh(new THREE.TubeGeometry(feedCurve, 12, 0.014, 6, false), mats.titanium));

    const pod = buildCruiseTurbine(1.14, 0.175, mats, mats.cruiseGlow, s);
    pod.grp.position.set(s * 0.88, 0.62, -1.06);
    bike.add(pod.grp);
    cruiseTurbines.push(pod);
  }

  // CLEAN SCULPTED GT FASTBACK REAR ENGINE DECK + INTEGRATED LARGE CENTRAL VECTORING BOOSTER!
  const mainCowlGeo = loftSections([
    { z: -1.66, y: 0.63, rx: 0.26, ry: 0.22, power: 3.2 },
    { z: -1.32, y: 0.64, rx: 0.33, ry: 0.23, power: 3.2, bottomFlat: 0.68 },
    { z: -0.96, y: 0.62, rx: 0.37, ry: 0.20, power: 3.0, bottomFlat: 0.68 },
  ], 28, false, true);
  const mainCowl = new THREE.Mesh(mainCowlGeo, mats.graphite);
  mainCowl.castShadow = mainCowl.receiveShadow = true;
  bike.add(mainCowl);

  // Seamless ceramic-sand GT fastback rear cowl blending smoothly from behind headrest down to the spoiler lip!
  const mainHoodGeo = loftSections([
    { z: -1.62, y: 0.79, rx: 0.22, ry: 0.065, power: 3.6, bottomFlat: 0.3 },
    { z: -1.24, y: 0.82, rx: 0.30, ry: 0.085, power: 3.4, bottomFlat: 0.3 },
    { z: -0.88, y: 0.78, rx: 0.35, ry: 0.080, power: 3.2, bottomFlat: 0.3 },
  ], 24, true, true);
  const mainHood = new THREE.Mesh(mainHoodGeo, mats.body);
  mainHood.castShadow = mainHood.receiveShadow = true;
  bike.add(mainHood);

  // Flush rear deck dual heat-extractor louver vents + flush terracotta pinstripe + signature glowing GT taillight bar!
  for (const s of [-1, 1]) {
    bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.32).translate(s * 0.145, 0.885, -1.24), mats.darkVoid));
    for (let lv = 0; lv < 4; lv++) {
      bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.012, 0.024).rotateX(0.35).translate(s * 0.145, 0.892, -1.13 - lv * 0.075), mats.titanium));
    }
  }
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.014, 0.56).translate(0, 0.898, -1.26), mats.accent));
  // Sleek full-width glowing red-amber GT cruiser taillight bar recessed right above the main nozzle!
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.028).translate(0, 0.848, -1.625), mats.tailGlow));
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.036, 0.022).translate(0, 0.848, -1.615), mats.graphite));

  // Machined bronze main gimbal collar ring at aft tail (z = -1.66)
  bike.add(new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.024, 10, 28).translate(0, 0.63, -1.66), mats.bronze));

  // Large 2-Axis Gimbaled Main Central Vectoring Nozzle (10 overlapping petals + big cyan-white plume!)
  const mainNozzlePivot = new THREE.Group();
  mainNozzlePivot.position.set(0, 0.63, -1.66);
  bike.add(mainNozzlePivot);
  mainNozzlePivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.24, 24).rotateX(Math.PI * 0.5).translate(0, 0, -0.10), mats.titanium));
  mainNozzlePivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.21, 0.22, 22).rotateX(Math.PI * 0.5).translate(0, 0, -0.07), mats.darkVoid));
  const mPetGeo = new THREE.BoxGeometry(0.10, 0.020, 0.22);
  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2;
    const pet = new THREE.Mesh(mPetGeo, mats.graphite);
    pet.position.set(Math.cos(a) * 0.215, Math.sin(a) * 0.215, -0.13);
    pet.rotation.z = a + Math.PI * 0.5;
    pet.rotation.x = 0.14;
    mainNozzlePivot.add(pet);
  }
  const mGlow = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), mats.cruiseGlow);
  mGlow.rotation.y = Math.PI; mGlow.position.z = -0.215;
  mainNozzlePivot.add(mGlow);
  mainNozzlePivot.add(new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.016, 8, 24).translate(0, 0, -0.22), mats.cruiseGlow));
  mainNozzlePivot.add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 14).rotateX(-Math.PI * 0.5).translate(0, 0, -0.24), mats.graphite));
  const mainPlume = buildPlume(0.175, 0.175, 1.85, 0xe8fbff, 0x58d4ff, 0x1a78cc);
  mainPlume.grp.position.z = -0.225;
  mainNozzlePivot.add(mainPlume.grp);
  // Register main central thruster into cruiseTurbines so it vectors in sync with the 2 side turbines!
  cruiseTurbines.push({ grp: mainNozzlePivot, fanGrp: { rotation: { z: 0 } }, nozzlePivot: mainNozzlePivot, plume: mainPlume, side: 0 });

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

  // 2A. Conformal Interlocking Dark-Graphite Cradle (SLOTS FLUSH onto BOTH Dart Wedge nose AND aft main thruster!)
  const sledGeo = loftSections([
    { z: -1.58, y: 0.60, rx: 0.23, ry: 0.055, power: 3.4 },                  // kisses underside of central main nozzle flush!
    { z: -1.10, y: 0.53, rx: 0.36, ry: 0.12,  power: 3.6, bottomFlat: 0.75 }, // sweeps smoothly up to hug aft engine cowl!
    { z: -0.58, y: 0.44, rx: 0.54, ry: 0.17,  power: 4.0, bottomFlat: 0.80 },
    { z:  0.58, y: 0.45, rx: 0.56, ry: 0.17,  power: 4.0, bottomFlat: 0.80 }, // y_top = 0.62 -> kisses bike floor!
    { z:  1.08, y: 0.56, rx: 0.50, ry: 0.14,  power: 3.6, bottomFlat: 0.72 }, // y_top = 0.70 -> sweeps flush up bike nose!
    { z:  1.68, y: 0.63, rx: 0.32, ry: 0.085, power: 3.2, bottomFlat: 0.65 }, // y_top = 0.715 -> zero gap!
    { z:  2.16, y: 0.69, rx: 0.12, ry: 0.035, power: 2.8 },                   // tapers flush into cream nose tip!
  ], 30);
  const sledMesh = new THREE.Mesh(sledGeo, mats.graphite);
  sledMesh.castShadow = sledMesh.receiveShadow = true;
  rig.add(sledMesh);

  // Twin Interlocking V-Notch Nose Cheek Jaws + Aft Engine Cradle Cheeks (front & back both visibly slot flush!)
  for (const s of [-1, 1]) {
    const jawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.52, 0.68, 0.78),
      new THREE.Vector3(s * 0.48, 0.71, 1.18),
      new THREE.Vector3(s * 0.32, 0.72, 1.66),
      new THREE.Vector3(s * 0.17, 0.72, 2.02),
    ]);
    rig.add(new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 18, 0.036, 8, false), mats.graphite));
    const lockBar = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.51, 0.715, 0.94),
      new THREE.Vector3(s * 0.43, 0.735, 1.36),
      new THREE.Vector3(s * 0.30, 0.740, 1.70),
    ]);
    rig.add(new THREE.Mesh(new THREE.TubeGeometry(lockBar, 12, 0.015, 6, false), mats.bronze));

    // Aft Engine Cradle Receiver Rails hugging flush along the lower sides of the Dart's central main thruster!
    const aftJaw = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.44, 0.63, -0.78),
      new THREE.Vector3(s * 0.36, 0.67, -1.16),
      new THREE.Vector3(s * 0.26, 0.67, -1.54),
    ]);
    rig.add(new THREE.Mesh(new THREE.TubeGeometry(aftJaw, 14, 0.032, 8, false), mats.graphite));
    const aftTrim = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.39, 0.695, -0.96),
      new THREE.Vector3(s * 0.32, 0.705, -1.26),
      new THREE.Vector3(s * 0.25, 0.700, -1.52),
    ]);
    rig.add(new THREE.Mesh(new THREE.TubeGeometry(aftTrim, 10, 0.014, 6, false), mats.bronze));
  }

  // Ventral Docking Trough + 3 Pairs of Machined Bronze Hydraulic Capture Jaws (mate 1:1 with bike keel lugs!)
  rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 1.66).translate(0, 0.54, 0.04), mats.darkVoid));
  for (const lz of [-0.44, 0.08, 0.58]) {
    for (const s of [-1, 1]) {
      rig.add(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.11).translate(s * 0.165, 0.555, lz), mats.bronze));
    }
  }
  // Forward Space Rig Chin Micro-RCS Attitude Thruster Pods recessed flush onto the swept V-jaw flanks!
  for (const s of [-1, 1]) {
    const rcsPod = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.058, 0.15).rotateY(s * -0.26).translate(s * 0.46, 0.58, 1.16), mats.graphite);
    const rcsN1  = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.03, 8).rotateZ(Math.PI * 0.5).translate(s * 0.50, 0.58, 1.16), mats.darkVoid);
    const rcsN2  = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.03, 8).translate(s * 0.46, 0.612, 1.16), mats.darkVoid);
    const rcsN3  = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.03, 8).translate(s * 0.46, 0.548, 1.16), mats.darkVoid);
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
    // Stepped bronze pressure-seal gasket shelf reaches cleanly inward to seat narrower ±0.40 m canopy rail flush!
    const gasket = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.042, 1.48).translate(s * 0.455, 0.87, -0.04), mats.bronze);
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.14, 12).rotateZ(Math.PI * 0.5).translate(s * 0.44, 0.88, 0.12), mats.bronze);
    // Hydraulic actuator anchor clevis housing bolted cleanly to inner aft sill
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.11).translate(s * 0.44, 0.86, -0.44), mats.titanium);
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

  // 2B. Flush Recessed Conformal Under-Belly Fuel-Cell Pack (tucked cleanly INSIDE mid-belly bay — ZERO front or rear overhang!)
  const bellyCell = buildFlatBellyCell(1.16, 0.78, 0.11, mats, mats.boostGlow);
  bellyCell.position.set(0, 0.305, 0.00);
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

  // 2D. Full-Width Framed Flat Multi-Pane Rear Clamshell Canopy (flat level roof over pilot's head + NO red center bar!)
  const canopyPivot = new THREE.Group();
  canopyPivot.name = 'clamshell-canopy';
  canopyPivot.position.set(0, 0.89, 0.12);
  rig.add(canopyPivot);

  const rearSections = [
    { z: -1.04, y: 0.00, rx: 0.355, ry: 0.34, shoulderX: 0.80, shoulderY: 0.70, roofX: 0.46 },
    { z: -0.58, y: 0.00, rx: 0.425, ry: 0.61, shoulderX: 0.82, shoulderY: 0.72, roofX: 0.48 }, // stays high & flat over head (y_world = 1.50)!
    { z:  0.00, y: 0.00, rx: 0.445, ry: 0.62, shoulderX: 0.82, shoulderY: 0.72, roofX: 0.48 },
  ];
  const canopyGlassGeo = loftArch(rearSections, 5, 0.016);
  canopyPivot.add(new THREE.Mesh(canopyGlassGeo, mats.glass));

  const rearCapGeo = loftArch([
    { z: -1.18, y: -0.01, rx: 0.290, ry: 0.13, shoulderX: 0.78, shoulderY: 0.68, roofX: 0.44 },
    { z: -1.04, y:  0.00, rx: 0.365, ry: 0.35, shoulderX: 0.80, shoulderY: 0.70, roofX: 0.46 },
  ], 5, 0.036);
  const rearCap = new THREE.Mesh(rearCapGeo, mats.graphite);
  rearCap.castShadow = true;
  canopyPivot.add(rearCap);

  // Structural flat-panel mullions framing the wide clear panoramic roof & angled side glass panes (ZERO red center bar!)
  addFacetedBow(canopyPivot, { ...rearSections[2], z: -0.01, rx: 0.449, ry: 0.624 }, 0.015, mats.graphite);
  addFacetedBow(canopyPivot, { ...rearSections[1], rx: 0.429, ry: 0.614 }, 0.011, mats.graphite); // mid-cabin structural frame hoop!
  for (const tFrac of [0.2, 0.4, 0.6, 0.8]) {
    const matM = (tFrac === 0.4 || tFrac === 0.6) ? mats.titanium : mats.graphite;
    const pts = rearSections.map((sec) => new THREE.Vector3(...evalCanopyPoint(sec, tFrac, 0.004)));
    for (let i = 0; i < pts.length - 1; i++) canopyPivot.add(makeLimbSeg(pts[i], pts[i + 1], 0.011, 0.011, matM, 8));
  }
  for (const s of [-1, 1]) {
    canopyPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.050, 1.14).translate(s * 0.442, 0.0, -0.55), mats.graphite));
    canopyPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.050, 0.095).translate(s * 0.456, 0.0, -0.56), mats.titanium));
    canopyPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.046, 0.072).translate(s * 0.452, 0.0, -0.01), mats.bronze));
  }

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
        vA.set(st.side * 0.45, 0.85, -0.44);
        const ly = 0.0, lz = -0.56;
        vB.set(st.side * 0.45, 0.89 + liftY + ly * ca - lz * sa, 0.12 + ly * sa + lz * ca);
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

  function animatePlumeOverdrive(pl, t, pow, od, idx) {
    // Tight, controlled supersonic afterburner shimmer + traveling Mach diamonds & fine slipstream sparks!
    pl.overHalo.visible = od > 0.02;
    if (od > 0.02) {
      const hPulse = 0.94 + 0.08 * Math.sin(t * 52 + idx * 1.4) + 0.04 * Math.cos(t * 84 + idx);
      pl.overHalo.scale.set(0.86 + od * 0.24 * hPulse, 0.86 + od * 0.24 * hPulse, 0.72 + od * 0.68 * hPulse);
      pl.overHalo.material.opacity = od * (0.16 + 0.05 * Math.sin(t * 46 + idx));
    }
    pl.diamonds.forEach((d) => {
      const travel = od > 0.05 ? ((t * (3.2 + od * 4.8) + d.idx * 0.20 + idx * 0.11) % 1.0) : 0;
      d.mesh.position.z = d.baseZ - travel * pl.baseLen * 0.16 * od;
      const pulse = (0.88 + 0.16 * Math.sin(t * (32 + od * 34) - d.idx * 1.3 + idx)) * (1 + od * 0.28);
      d.mesh.scale.setScalar(pulse);
    });
    pl.shockRings.forEach((sr) => {
      sr.mesh.visible = od > 0.06;
      if (od > 0.06) {
        const u = (t * 3.6 + sr.idx * 0.33 + idx * 0.14) % 1.0;
        sr.mesh.position.z = -(0.08 + u * 1.05) * pl.baseLen;
        // Tight tapering shock rings that stay cleanly collimated inside the jet cone!
        const rSc = (0.96 - u * 0.32) * (0.85 + od * 0.22);
        sr.mesh.scale.set(rSc, rSc, 1);
        sr.mesh.material.opacity = Math.sin(u * Math.PI) * od * 0.52;
      }
    });
    pl.sparks.forEach((sp) => {
      const showSp = od > 0.08 && pow > 0.2;
      sp.mesh.visible = showSp;
      if (showSp) {
        const u = (t * sp.speed + sp.phase + idx * 0.19) % 1.0;
        const spread = (0.28 + u * 0.62) * sp.radK;
        sp.mesh.position.set(
          Math.cos(sp.ang + t * 0.9) * pl.baseRx * spread,
          Math.sin(sp.ang + t * 0.9) * pl.baseRy * spread,
          -(0.10 + u * (1.18 + od * 0.70)) * pl.baseLen
        );
        const sLen = (0.7 + od * 1.1) * (1.0 - u * 0.45);
        sp.mesh.scale.set(0.85, 0.85, sLen);
      }
    });
  }

  function update(t, dt) {
    // Max Burn Overdrive factor (ramps smoothly from 75% -> 100% throttle!)
    const odRaw = THREE.MathUtils.clamp((throttle - 0.75) / 0.25, 0, 1);
    const od = odRaw * odRaw * (3 - 2 * odRaw);

    // Taut, heavy high-G engine thrum + subtle nose-up thrust squat (controlled & cinematic!)
    const rumble = od * 0.0036;
    root.position.x = rumble * Math.sin(t * 72.0) * Math.cos(t * 31.0);
    root.position.y = (hoverEnabled ? Math.sin(t * 2.1) * 0.028 : 0) + rumble * Math.cos(t * 86.0);
    root.position.z = -od * 0.045 + rumble * Math.sin(t * 64.0);
    root.rotation.x = -od * 0.036 + od * 0.0022 * Math.sin(t * 58.0);
    root.rotation.z = od * 0.0025 * Math.cos(t * 68.0);

    // 1. Animate 3 Bike Cruise Thrusters (2 side turbines + integrated central main booster!)
    const cPow = Math.max(0.08, throttle);
    const flick1 = 0.94 + 0.06 * Math.sin(t * (38 + od * 28)) + 0.03 * Math.cos(t * (61 + od * 38));
    mats.cruiseGlow.emissiveIntensity = 0.9 + (cPow * 2.4 + od * 2.6) * flick1;
    cruiseLight.intensity = 0.35 + (cPow * 2.2 + od * 3.8) * flick1;

    // Pilot's head subtly tracks into pitch & roll turns (plus slight high-G brace back during Max Burn!)
    pilot.headGrp.rotation.y = THREE.MathUtils.clamp(vecRoll * 0.26, -0.26, 0.26);
    pilot.headGrp.rotation.z = THREE.MathUtils.clamp(-vecRoll * 0.08, -0.10, 0.10);
    pilot.headGrp.rotation.x = THREE.MathUtils.clamp(-vecPitch * 0.10 - od * 0.06, -0.15, 0.12);

    cruiseTurbines.forEach((ct, idx) => {
      ct.fanGrp.rotation.z += dt * (6.0 + cPow * 36.0 + od * 40.0) * (idx === 1 ? -1 : 1);
      const buff = od * 0.008 * Math.sin(t * 68 + idx * 2.1);
      const cPitch = THREE.MathUtils.clamp((vecPitch + ct.side * vecRoll * 0.65) * 0.17 + buff, -0.19, 0.19);
      const cYaw   = THREE.MathUtils.clamp(vecRoll * 0.15 + buff * 0.6, -0.17, 0.17);
      ct.nozzlePivot.rotation.x = cPitch;
      ct.nozzlePivot.rotation.y = cYaw;

      const pLen = (0.18 + cPow * 1.15 + od * 0.85) * (0.95 + (0.05 + od * 0.05) * Math.sin(t * (42 + od * 30) + idx * 1.9));
      const pRad = 0.66 + cPow * 0.40 + od * 0.18;
      ct.plume.grp.visible = throttle > 0.04;
      ct.plume.grp.scale.set(pRad, pRad, pLen);
      animatePlumeOverdrive(ct.plume, t, cPow, od, idx);
    });

    // 2. Animate 2 Heavy Square Vector-Thrust Boosters (2D petals + controlled superheated afterburners!)
    const sealedK = dockVal > 0.94 ? 1.0 : 0.08;
    const bPow = throttle * sealedK;
    const bOd  = od * sealedK;
    const flick2 = 0.93 + 0.07 * Math.sin(t * (36 + bOd * 34) + 1.2) + 0.04 * Math.cos(t * (58 + bOd * 44));

    mats.boostGlow.emissiveIntensity = 0.35 + (bPow * 3.0 + bOd * 3.6) * flick2;
    boostLight.intensity = rig.visible ? (0.15 + (bPow * 4.0 + bOd * 5.6) * flick2) : 0;

    heavyBoosters.forEach((hb, idx) => {
      // Smooth wide afterburner bell flare + tight controlled combustion pressure tremor!
      const buffet = bOd * 0.011 * Math.sin(t * 64 + idx * 2.7);
      const aperture = (1.0 - bPow) * 0.22 - bOd * 0.10 + buffet;
      const defl = THREE.MathUtils.clamp((vecPitch + hb.side * vecRoll) * 0.18, -0.18, 0.18);
      hb.topPivot.rotation.x = aperture + defl;
      hb.botPivot.rotation.x = -aperture + defl;
      hb.plumePivot.rotation.x = defl * 0.75 + buffet * 0.4;

      hb.plume.grp.visible = bPow > 0.05;
      const bLen = (0.22 + bPow * 1.42 + bOd * 1.18) * (0.95 + (0.05 + bOd * 0.06) * Math.sin(t * (38 + bOd * 34) + idx * 1.5));
      const bRad = 0.72 + bPow * 0.38 + bOd * 0.22;
      hb.plume.grp.scale.set(bRad, bRad * (1.06 - aperture * 1.10), bLen);
      animatePlumeOverdrive(hb.plume, t, bPow, bOd, idx + 3);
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
    setHeadVisible(v) { pilot.headGrp.visible = !!v; },
    update,
  };
}

window.buildDartWedge = buildDartWedge;
window.buildPilotRider = buildPilotRider;
})();
