FILE: 33w-skywell.js
<<<<<<< SEARCH
  // LOD groups (kept inside city root; child meshes registered in `parts` via add(mesh, order, grp))
  const detailGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  root.add(detailGroup, interiorGroup);

  const [cLastU, cLastV] = CANAL[CANAL.length - 1];
  const canalA = Math.atan2(cLastV - WELL.c[1], cLastU - WELL.c[0]);
  const TOWER_A = 126 * DEG;
  const PIER_A = 96 * DEG;
=======
  // LOD groups (kept inside city root; child meshes registered in `parts` via add(mesh, order, grp))
  const detailGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  const clusterDetailGroup = new THREE.Group();
  root.add(detailGroup, interiorGroup, clusterDetailGroup);

  const [cLastU, cLastV] = CANAL[CANAL.length - 1];
  const canalA = Math.atan2(cLastV - WELL.c[1], cLastU - WELL.c[0]);
  const TOWER_A = 126 * DEG;
  const CLUSTER_ARC = 98 / (wellR(TOWER_A) + 18);
  const PIER_A = 96 * DEG;
>>>>>>> REPLACE

<<<<<<< SEARCH
    for (const [oMid, wy, cnt] of [[9.5, 0.05, 85], [-1.5, 0.05, 85], [-8.0, -3.6, 80], [-16.0, -7.2, 75]]) {
      for (let k = 0; k < cnt; k++) {
        const a0 = (k / cnt) * Math.PI * 2 + rW() * 0.03;
        if (Math.abs(angDiff(a0, canalA)) < 0.07 || (oMid > 4 && Math.abs(angDiff(a0, TOWER_A)) < 0.09)) continue;
=======
    for (const [oMid, wy, cnt] of [[9.5, 0.05, 85], [-1.5, 0.05, 85], [-8.0, -3.6, 80], [-16.0, -7.2, 75]]) {
      for (let k = 0; k < cnt; k++) {
        const a0 = (k / cnt) * Math.PI * 2 + rW() * 0.03;
        if (Math.abs(angDiff(a0, canalA)) < 0.07 || (oMid > 4 && Math.abs(angDiff(a0, TOWER_A)) < CLUSTER_ARC)) continue;
>>>>>>> REPLACE

<<<<<<< SEARCH
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.14 || Math.abs(angDiff(a, TOWER_A)) < 0.12) continue;
=======
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.14 || Math.abs(angDiff(a, TOWER_A)) < CLUSTER_ARC) continue;
>>>>>>> REPLACE

<<<<<<< SEARCH
    for (let k = 0; k < 210; k++) {
      const a = r() * Math.PI * 2;
      if (Math.abs(angDiff(a, canalA)) < 0.15 || Math.abs(angDiff(a, TOWER_A)) < 0.11) continue;
      const onT = k >= 140;
      tables.push([...wellPtXZ(a, onT ? -7.8 + (r() - 0.5) * 2.8 : 16.5 + r() * 4.2), onT ? -3.6 : 0]);
    }
=======
    for (let k = 0; k < 210; k++) {
      const a = r() * Math.PI * 2;
      const onT = k >= 140;
      if (Math.abs(angDiff(a, canalA)) < 0.15 || (!onT && Math.abs(angDiff(a, TOWER_A)) < CLUSTER_ARC)) continue;
      tables.push([...wellPtXZ(a, onT ? -7.8 + (r() - 0.5) * 2.8 : 16.5 + r() * 4.2), onT ? -3.6 : 0]);
    }
>>>>>>> REPLACE

<<<<<<< SEARCH
  // 8. THE WELL TOWER + WALKABLE 162 m VIEWING APARTMENT + ELEVATOR TELEPORT
  const APT_Y = 162.0, APT_H = 5.4, TOWER_TOP = 198.0;
  const [tu, tv] = wellPtUV(TOWER_A, 12.0), [tx, tz] = toXZ(tu, tv);
  const tAng = TOWER_A + Math.PI / 2; // local +X = rim tangent, local +Z = inward over Sky Well
  const [tf1, tf2] = [e1(tAng), e2(tAng)], tRot = rotFor(tAng);
  const tUV = (lx, lz) => [tu + tf1[0] * lx + tf2[0] * lz, tv + tf1[1] * lx + tf2[1] * lz];
  const tWall = (x0, z0, x1, z1, y0, y1) => { const [u0, v0] = tUV(x0, z0), [u1, v1] = tUV(x1, z1); C.lines.push([u0, v0, u1, v1, y0, y1]); };

  const APT_HW = 8.8, BALC_Z0 = 22.0, BALC_Z1 = 35.0, BALC_HW = 7.6;
  const aptLampM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe4b5 }), "aptLamp", kU);

  {
    const towerGrp = new THREE.Group();
    towerGrp.position.set(tx, 0, tz); towerGrp.rotation.y = tRot;
    root.add(towerGrp);
    const aptGrp = new THREE.Group();
    aptGrp.position.set(tx, 0, tz); aptGrp.rotation.y = tRot;
    interiorGroup.add(aptGrp);

    const tStone = [], tSteel = [], tBronze = [], tGlow = [], tGlass = [], tBalcGlass = [];
    const pushBox = (arr, x, y, z, sx, sy, sz) => arr.push(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z));

    // Main shaft (y=6..161.2) + open ground lobby facing the Sky Well (+Z)
    pushBox(tStone, 0, 83.6, 0, 17.6, 155.2, 14.8);
    pushBox(tStone, -6.4, 3.0, 0, 4.8, 6.0, 15.2);
    pushBox(tStone,  6.4, 3.0, 0, 4.8, 6.0, 15.2);
    pushBox(tStone,  0,   3.0, -4.5, 8.2, 6.0, 6.2);
    pushBox(tBronze, 0, 5.6, 8.6, 11.2, 0.45, 3.8);
    pushBox(tGlow,   0, 5.32, 9.6, 9.6, 0.14, 0.2);
    for (const sx of [-9.1, -4.6, 4.6, 9.1]) {
      pushBox(tStone, sx, 80.5, 0, 0.9, 161, 15.6);
      pushBox(tGlow,  sx, 80.5, 7.9, 0.22, 156, 0.22);
    }
    pushBox(tSteel, 0, 83.6, 7.55, 16.2, 150, 0.3);
    pushBox(tSteel, 0, 83.6, -7.55, 16.2, 150, 0.3);

    // Cantilevered Sky-Prow slab & twin mega-diagonal steel struts
    pushBox(tSteel, 0, APT_Y - 0.55, 12.0, 18.6, 1.1, 21.0);
    pushBox(tBronze, 0, APT_Y - 0.18, 22.0, 18.8, 0.36, 0.45);
    pushBox(tGlow,   0, APT_Y - 1.12, 21.8, 18.2, 0.18, 0.18);
    for (const sgn of [-1, 1]) {
      const A = new THREE.Vector3(sgn * 6.8, 112, 7.0), B = new THREE.Vector3(sgn * 6.4, APT_Y - 0.8, 31.5), d = B.clone().sub(A);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      tSteel.push(new THREE.BoxGeometry(1.15, d.length(), 1.35).applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))));
    }

    // Upper Crown & Spire Beacon (y=167.4..224 m)
    pushBox(tStone, 0, APT_Y + APT_H + 0.65, 12.0, 19.2, 1.3, 21.6);
    pushBox(tGlow,  0, APT_Y + APT_H + 0.05, 22.7, 18.6, 0.16, 0.16);
    pushBox(tStone, 0, APT_Y + APT_H + 14.5, 0, 15.2, 26.5, 13.0);
    pushBox(tBronze, 0, TOWER_TOP - 1.0, 0, 11.0, 2.2, 9.5);
    pushBox(tGlow,   0, TOWER_TOP + 0.3, 0, 11.4, 0.45, 9.9);
    tSteel.push(new THREE.CylinderGeometry(0.18, 0.7, 26, 8).translate(0, TOWER_TOP + 13, 0));
    tGlow.push(new THREE.SphereGeometry(0.95, 10, 8).translate(0, TOWER_TOP + 26.5, 0));

    // Glass-Floor Cantilevered Balcony (z=22..35 -> juts right out over the sheer canyon mouth!)
    pushBox(tSteel, -BALC_HW, APT_Y - 0.28, (BALC_Z0 + BALC_Z1) * 0.5, 0.45, 0.55, BALC_Z1 - BALC_Z0);
    pushBox(tSteel,  BALC_HW, APT_Y - 0.28, (BALC_Z0 + BALC_Z1) * 0.5, 0.45, 0.55, BALC_Z1 - BALC_Z0);
    pushBox(tSteel,  0,       APT_Y - 0.28, BALC_Z1, BALC_HW * 2 + 0.45, 0.55, 0.45);
    for (const bx of [-3.8, 0, 3.8]) pushBox(tSteel, bx, APT_Y - 0.25, (BALC_Z0 + BALC_Z1) * 0.5, 0.18, 0.35, BALC_Z1 - BALC_Z0);
    for (const bz of [25.2, 28.5, 31.8]) pushBox(tSteel, 0, APT_Y - 0.25, bz, BALC_HW * 2, 0.18, 0.22);
    pushBox(tGlow, 0, APT_Y - 0.04, BALC_Z1 + 0.15, BALC_HW * 2, 0.12, 0.12);
    tBalcGlass.push(new THREE.PlaneGeometry(BALC_HW * 2 - 0.3, BALC_Z1 - BALC_Z0 - 0.2).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.01, (BALC_Z0 + BALC_Z1) * 0.5));
    pushBox(tBronze, -BALC_HW, APT_Y + 1.18, (BALC_Z0 + BALC_Z1) * 0.5, 0.10, 0.07, BALC_Z1 - BALC_Z0);
    pushBox(tBronze,  BALC_HW, APT_Y + 1.18, (BALC_Z0 + BALC_Z1) * 0.5, 0.10, 0.07, BALC_Z1 - BALC_Z0);
    pushBox(tBronze,  0,       APT_Y + 1.18, BALC_Z1, BALC_HW * 2 + 0.1, 0.07, 0.10);
    pushBox(tGlass, -BALC_HW, APT_Y + 0.60, (BALC_Z0 + BALC_Z1) * 0.5, 0.04, 1.10, BALC_Z1 - BALC_Z0);
    pushBox(tGlass,  BALC_HW, APT_Y + 0.60, (BALC_Z0 + BALC_Z1) * 0.5, 0.04, 1.10, BALC_Z1 - BALC_Z0);
    pushBox(tGlass,  0,       APT_Y + 0.60, BALC_Z1, BALC_HW * 2, 1.10, 0.04);

    // Floor-to-ceiling panoramic glass (front z=22 with 3.8 m open doorway + side wrap windows z=12..22)
    pushBox(tGlass, -5.35, APT_Y + APT_H * 0.5, BALC_Z0, 6.9, APT_H - 0.2, 0.06);
    pushBox(tGlass,  5.35, APT_Y + APT_H * 0.5, BALC_Z0, 6.9, APT_H - 0.2, 0.06);
    pushBox(tGlass, -APT_HW, APT_Y + APT_H * 0.5, 17.0, 0.06, APT_H - 0.2, 10.0);
    pushBox(tGlass,  APT_HW, APT_Y + APT_H * 0.5, 17.0, 0.06, APT_H - 0.2, 10.0);
    for (const mx of [-APT_HW, -5.4, -1.9, 1.9, 5.4, APT_HW]) pushBox(tBronze, mx, APT_Y + APT_H * 0.5, BALC_Z0, 0.14, APT_H, 0.18);
    pushBox(tBronze, 0, APT_Y + APT_H - 0.12, BALC_Z0, APT_HW * 2, 0.22, 0.2);

    // Brass Elevator Doors (Ground Lobby + Viewing Apartment)
    for (const [yB, zP] of [[0.05, -1.25], [APT_Y, 2.05]]) {
      pushBox(tBronze, 0, yB + 1.55, zP, 3.2, 3.1, 0.35);
      pushBox(tSteel, -0.68, yB + 1.4, zP + 0.12, 1.24, 2.75, 0.16);
      pushBox(tSteel,  0.68, yB + 1.4, zP + 0.12, 1.24, 2.75, 0.16);
      pushBox(tGlow,   0, yB + 2.95, zP + 0.20, 2.4, 0.16, 0.08);
      pushBox(tGlow,   1.85, yB + 1.35, zP + 0.18, 0.22, 0.38, 0.08);
    }

    const signTex = canvasTex(512, 96, (g, w, h) => {
      g.fillStyle = "#181c22"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#d8b478"; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = "#ffe6b8"; g.font = "600 32px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("WELL TOWER · SKY APARTMENT", w / 2, h / 2 + 2);
    }, { repeat: false });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.35), farLayer(new THREE.MeshBasicMaterial({ map: signTex }), "wellTowerSign", kU));
    signMesh.position.set(0, 5.65, 10.55);
    add(signMesh, 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tStone), stoneM), 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tSteel), darkSteelM), 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tBronze), bronzeM), 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tGlow), canopyGlowM), 0, towerGrp);
    add(new THREE.Mesh(safeMerge(tGlass), aptGlassM), 1, towerGrp);
    add(new THREE.Mesh(safeMerge(tBalcGlass), walkGlassM), 1, towerGrp);
=======
  // 8. SKYWELL RESIDENCES: LUXURY RESIDENTIAL CLUSTER + LIVED-IN APARTMENTS + OWNER'S 330 m² RESIDENCE
  const FLOOR_H = 3.55, LOBBY_H = 9.0;
  const APT_Y = 152.0, APT_H = 7.0; // Double-height signature residence at Floor 42 (y=152..159 m)
  const UPPER_Y0 = 160.0, UPPER_FL = 7, TOWER_ROOF = UPPER_Y0 + UPPER_FL * FLOOR_H;

  const [tu, tv] = wellPtUV(TOWER_A, 12.0), [tx, tz] = toXZ(tu, tv);
  const tAng = TOWER_A + Math.PI / 2; // local +X = rim tangent, local +Z = inward over Sky Well & City
  const [tf1, tf2] = [e1(tAng), e2(tAng)], tRot = rotFor(tAng);
  const tUV = (lx, lz) => [tu + tf1[0] * lx + tf2[0] * lz, tv + tf1[1] * lx + tf2[1] * lz];
  const tWall = (x0, z0, x1, z1, y0, y1) => { const [u0, v0] = tUV(x0, z0), [u1, v1] = tUV(x1, z1); C.lines.push([u0, v0, u1, v1, y0, y1]); };
  const tBoxWall = (cx, cz, hx, hz, y0, y1) => {
    tWall(cx - hx, cz - hz, cx + hx, cz - hz, y0, y1);
    tWall(cx + hx, cz - hz, cx + hx, cz + hz, y0, y1);
    tWall(cx + hx, cz + hz, cx - hx, cz + hz, y0, y1);
    tWall(cx - hx, cz + hz, cx - hx, cz - hz, y0, y1);
  };

  // Shared luxury residential architectural materials (pale limestone, warm timber, dark bronze, glass)
  const resStoneM = farLayer(new THREE.MeshStandardMaterial({ color: 0xddd6c9, roughness: 0.80, metalness: 0.04 }), "resStone", kU);
  const resTimberM = farLayer(new THREE.MeshStandardMaterial({ color: 0x9b724c, roughness: 0.68, metalness: 0.05 }), "resTimber", kU);
  const resMullionM = farLayer(new THREE.MeshStandardMaterial({ color: 0x32363d, roughness: 0.36, metalness: 0.72 }), "resMullion", kU);
  const resGlassM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xcfe8f6, opacity: 0.11, side: THREE.DoubleSide }), "resPanGlass", kU));
  const resRailGlassM = seeThrough(farLayer(new THREE.MeshBasicMaterial({ color: 0xc2e2f2, opacity: 0.20, side: THREE.DoubleSide }), "resBalcGlass", kU));
  const aptLampM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe6bd }), "aptLamp", kU);
  const aptBalcGlowM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffd796 }), "aptBalcGlow", kU);
  const aptFireM = farLayer(new THREE.MeshBasicMaterial({ color: 0xff9244 }), "aptFireGlow", kU);
  const aptScreenM = farLayer(new THREE.MeshBasicMaterial({ color: 0x9ec8e8 }), "aptScreenGlow", kU);
  const aptLights = [];
  let lobbyLight = null;

  // Procedural Interior-Mapping (3D Parallax) Facade Shader for lived-in apartments
  const resFacadeMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.14 }), "resAptFacade", kU);
  {
    const prevRF = resFacadeMat.onBeforeCompile;
    resFacadeMat.onBeforeCompile = (sh, rr) => {
      prevRF(sh, rr);
      Object.assign(sh.uniforms, cityU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vAptUV;\nvarying vec3 vAptWPos;\nvarying vec3 vAptWNrm;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAptUV = uv;\nvAptWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvAptWNrm = normalize(mat3(modelMatrix) * objectNormal);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
varying vec2 vAptUV;
varying vec3 vAptWPos;
varying vec3 vAptWNrm;
uniform float uNight;
uniform float uTime;
float aptH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
float aptBay = vAptUV.x / 4.2, aptFlr = vAptUV.y / 3.55;
float aFx = fract(aptBay), aFy = fract(aptFlr);
vec2 aRm = vec2(floor(aptBay), floor(aptFlr)), aUnit = vec2(floor(aptBay * 0.5), floor(aptFlr));
float aAA = clamp(max(fwidth(aptBay), fwidth(aptFlr)) * 1.45 - 0.16, 0.0, 1.0);
float aSlab = 1.0 - step(0.15, aFy) * step(aFy, 0.96);
float aMul = max(1.0 - step(0.032, aFx) * step(aFx, 0.968), step(0.488, aFx) * step(aFx, 0.512));
float aWin = (1.0 - aSlab) * (1.0 - aMul * (1.0 - aAA));
float aH1 = aptH(aUnit + 1.3), aH2 = aptH(aUnit + 7.9), aH3 = aptH(aRm + 3.1), aH4 = aptH(aRm + 11.4);
float aLit = step(aptH(aUnit + 5.7), 0.34 + 0.44 * uNight);
float aTV = (1.0 - aLit) * step(0.88, aptH(aRm + 19.2)) * uNight;
vec3 aLightCol = mix(vec3(1.0, 0.77, 0.49), vec3(1.0, 0.91, 0.73), aH2);
vec3 aWallCol = mix(mix(vec3(0.89, 0.85, 0.78), vec3(0.80, 0.76, 0.70), aH1), vec3(0.76, 0.64, 0.55), step(0.76, aH1));

vec3 aRayW = normalize(vAptWPos - cameraPosition), aNrmW = normalize(vAptWNrm);
vec3 aTanW = normalize(vec3(aNrmW.z, 0.0, -aNrmW.x) + vec3(0.00001, 0.0, 0.0));
float aRy0 = clamp((aFy - 0.15) / 0.81, 0.002, 0.998);
float aRx = dot(aRayW, aTanW) / 4.2, aRy = aRayW.y / 2.88, aRz = max(0.08, -dot(aRayW, aNrmW)) / 4.6;
float aSRx = abs(aRx) < 0.0001 ? 0.0001 : aRx, aSRy = abs(aRy) < 0.0001 ? 0.0001 : aRy;
float tBk = 1.0 / aRz, tX = (step(0.0, aSRx) - aFx) / aSRx, tY = (step(0.0, aSRy) - aRy0) / aSRy;
float tHit = min(tBk, min(tX, tY));
vec3 hp = vec3(aFx + aRx * tHit, aRy0 + aRy * tHit, aRz * tHit);

vec3 roomC = aWallCol * (0.92 - hp.z * 0.28);
float lampGlow = 0.0;
if (tY <= tBk && tY <= tX) {
  if (aSRy > 0.0) {
    roomC = vec3(0.93, 0.90, 0.85) * (0.95 - hp.z * 0.18);
    lampGlow = (1.0 - smoothstep(0.08, 0.17, length(hp.xz - vec2(0.5, 0.45)))) * 1.15;
  } else {
    float rug = step(0.20, hp.x) * step(hp.x, 0.80) * step(0.18, hp.z) * step(hp.z, 0.78);
    roomC = mix(vec3(0.52, 0.37, 0.25), vec3(0.76, 0.71, 0.63), rug * step(0.35, aH3));
  }
} else if (tBk <= tX) {
  float art = step(0.30, hp.x) * step(hp.x, 0.70) * step(0.42, hp.y) * step(hp.y, 0.78) * step(0.40, aH3);
  roomC = mix(roomC, mix(vec3(0.56, 0.32, 0.24), vec3(0.24, 0.34, 0.44), aH4), art);
  lampGlow = 0.25 * exp(-length(hp.xy - vec2(0.5, 0.62)) * 2.8);
}

float tMid = 0.44 / aRz;
if (tMid < tHit && aAA < 0.75) {
  vec2 mp = vec2(aFx + aRx * tMid, aRy0 + aRy * tMid);
  float sofa = step(0.18, mp.x) * step(mp.x, 0.76) * step(mp.y, 0.29) * step(0.30, aH3);
  float plant = step(0.78, mp.x) * step(mp.x, 0.93) * step(mp.y, 0.56) * step(0.48, aH4);
  float flamp = step(0.10, mp.x) * step(mp.x, 0.19) * step(0.45, mp.y) * step(mp.y, 0.64) * step(0.55, aH2);
  float px = 0.46 + sin(uTime * 0.28 + aH3 * 18.0) * 0.10;
  float person = clamp(step(abs(mp.x - px), 0.055) * step(mp.y, 0.54) + step(length(vec2((mp.x - px) * 1.4, mp.y - 0.60)), 0.065), 0.0, 1.0) * step(0.84, aptH(aRm + 29.1)) * aLit;
  roomC = mix(roomC, vec3(0.16, 0.13, 0.11), max(max(sofa, plant), person) * 0.72 * (1.0 - aAA));
  lampGlow = max(lampGlow, flamp * 0.95);
}

float cW = mix(0.05, 0.27, aH4);
float drape = clamp(max(max(step(aFx, cW), step(1.0 - cW, aFx)) * step(0.32, aH3), step(0.84 - aH4 * 0.22, aFy) * step(0.74, aH1)), 0.0, 1.0) * (1.0 - aAA * 0.7);
roomC = mix(roomC, vec3(0.86, 0.82, 0.75) * (0.88 + 0.12 * sin(aFx * 95.0)) * (0.65 + 0.35 * aLit), drape * 0.78);

float fres = pow(1.0 - clamp(-dot(aRayW, aNrmW), 0.0, 1.0), 3.0);
vec3 skyRefl = mix(vec3(0.56, 0.69, 0.79), vec3(0.08, 0.11, 0.17), uNight);
vec3 glassCol = mix(mix(roomC * (0.48 + 0.32 * aLit), skyRefl, 0.34 + 0.44 * fres), mix(roomC * (0.06 + 0.26 * aLit), skyRefl, 0.18 + 0.38 * fres), uNight);
vec3 slabCol = mix(vec3(0.86, 0.82, 0.76), vec3(0.75, 0.71, 0.65), step(0.955, aFy));
diffuseColor.rgb = mix(mix(slabCol, vec3(0.19, 0.18, 0.17), aMul * (1.0 - aSlab)), glassCol, aWin);
vec3 aptEm = aLightCol * aLit * aWin * (0.06 + uNight * (0.58 + lampGlow * 0.75)) * mix(roomC, vec3(1.0), 0.35 + lampGlow * 0.45) + vec3(0.35, 0.56, 0.82) * aTV * aWin * 0.45;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.78, 0.34, aMul * (1.0 - aSlab)), 0.10, aWin);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += aptEm;");
    };
    resFacadeMat.customProgramCacheKey = () => "resAptFacade1";
  }

  const pushBox = (arr, x, y, z, sx, sy, sz, mat) => {
    const g = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);
    if (mat) g.applyMatrix4(mat);
    arr.push(g);
  };
  const pushFacadeQuad = (out, p0, p1, p2, p3, nx, nz, u0, u1, v0, v1, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]], 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
    if (mat) g.applyMatrix4(mat);
    out.push(g);
  };
  const pushFacadeBox = (out, x0, x1, y0, y1, z0, z1, uSeed, mat) => {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0;
    pushFacadeQuad(out, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],  0,  1, uSeed, uSeed + w, 0, h, mat);
    pushFacadeQuad(out, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0],  0, -1, uSeed + 105, uSeed + 105 + w, 0, h, mat);
    pushFacadeQuad(out, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1],  1,  0, uSeed + 210, uSeed + 210 + d, 0, h, mat);
    pushFacadeQuad(out, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1,  0, uSeed + 315, uSeed + 315 + d, 0, h, mat);
  };

  // --- 8A & 8B. WELL TOWER SHELL + 6 NEIGHBOURING LUXURY TOWERS (MERGED + INSTANCED BALCONIES) ---
  {
    const clFacade = [], clStone = [], clTimber = [], clMullion = [], clGlass = [], clRailGlass = [], clGlow = [];
    const balcPlanters = [], balcFurniture = [], balcLights = [], balcPeople = [];
    const rCl = rng(1414), Y1 = new THREE.Vector3(0, 1, 0);

    const addTowerBalconies = (x0, x1, y0, floors, z0, z1, m4, seed, opts = {}) => {
      const w = x1 - x0, d = z1 - z0, pL = new THREE.Vector3();
      for (let fl = 0; fl < floors; fl++) {
        const y = y0 + fl * FLOOR_H;
        const h = (n) => { const s = Math.sin((fl + 1) * 12.9898 + seed * 78.233 + n * 37.719) * 43758.5453; return s - Math.floor(s); };
        if (h(1) < 0.72 || (opts.isMain && fl >= floors - 4)) {
          const mode = (fl + Math.floor(seed)) % 3;
          const bx0 = mode === 1 ? x0 + w * 0.28 : x0 + 0.8;
          const bx1 = mode === 0 ? x0 + w * 0.56 : x1 - 0.8;
          const bw = bx1 - bx0, bcx = (bx0 + bx1) * 0.5, bd = 2.6 + (mode === 2 ? 0.5 : 0);
          pushBox(clStone, bcx, y + 0.14, z1 + bd * 0.5, bw, 0.28, bd, m4);
          pushBox(clTimber, bcx, y - 0.03, z1 + bd * 0.5, bw - 0.15, 0.08, bd - 0.12, m4);
          pushBox(clRailGlass, bcx, y + 0.78, z1 + bd - 0.06, bw, 1.06, 0.04, m4);
          pushBox(clRailGlass, bx0 + 0.05, y + 0.78, z1 + bd * 0.5, 0.04, 1.06, bd, m4);
          pushBox(clRailGlass, bx1 - 0.05, y + 0.78, z1 + bd * 0.5, 0.04, 1.06, bd, m4);
          pushBox(clMullion, bcx, y + 1.32, z1 + bd - 0.06, bw + 0.06, 0.06, 0.08, m4);
          if (h(2) < 0.65) { pL.set(bx0 + 1.1 + h(3) * (bw - 2.2), y + 0.28, z1 + bd - 0.75).applyMatrix4(m4); balcPlanters.push({ x: pL.x, y: pL.y, z: pL.z, s: 0.85 + h(4) * 0.55 }); }
          if (h(5) < 0.45 && bw > 6) { pL.set(bcx + (h(6) - 0.5) * (bw - 3.5), y + 0.28, z1 + bd * 0.52).applyMatrix4(m4); balcFurniture.push({ x: pL.x, y: pL.y, z: pL.z, rot: opts.rot || 0 }); }
          if (h(7) < 0.52) { pL.set(bcx, y + 2.45, z1 + 0.14).applyMatrix4(m4); balcLights.push({ x: pL.x, y: pL.y, z: pL.z, rot: opts.rot || 0 }); }
          if (opts.nearApt && y > 122 && y < 176 && h(8) < 0.26) { pL.set(bcx + (h(9) - 0.5) * (bw - 2.4), y + 0.28, z1 + bd - 0.85).applyMatrix4(m4); balcPeople.push({ x: pL.x, y: pL.y, z: pL.z, rot: opts.rot || 0, c: h(10) }); }
        }
        for (const sgn of [-1, 1]) {
          if (h(11 + sgn) > 0.46) continue;
          const sx = sgn > 0 ? x1 : x0, sd = 2.2, bw = Math.min(d - 2.4, d * 0.52);
          const bcz = Math.min(z1 - bw * 0.5 - 0.8, z0 + 1.2 + ((fl + (sgn > 0 ? 1 : 0)) % 2) * (d * 0.32) + bw * 0.5);
          pushBox(clStone, sx + sgn * sd * 0.5, y + 0.14, bcz, sd, 0.28, bw, m4);
          pushBox(clTimber, sx + sgn * sd * 0.5, y - 0.03, bcz, sd - 0.12, 0.08, bw - 0.12, m4);
          pushBox(clRailGlass, sx + sgn * (sd - 0.06), y + 0.78, bcz, 0.04, 1.06, bw, m4);
          pushBox(clMullion, sx + sgn * (sd - 0.06), y + 1.32, bcz, 0.08, 0.06, bw + 0.06, m4);
          if (h(13 + sgn) < 0.58) { pL.set(sx + sgn * (sd - 0.65), y + 0.28, bcz + (h(14) - 0.5) * (bw - 1.8)).applyMatrix4(m4); balcPlanters.push({ x: pL.x, y: pL.y, z: pL.z, s: 0.8 + h(15) * 0.5 }); }
          if (h(16 + sgn) < 0.48) { pL.set(sx + sgn * 0.14, y + 2.45, bcz).applyMatrix4(m4); balcLights.push({ x: pL.x, y: pL.y, z: pL.z, rot: (opts.rot || 0) + Math.PI * 0.5 }); }
          if (opts.nearApt && y > 130 && y < 172 && h(18 + sgn) < 0.32) { pL.set(sx + sgn * (sd - 0.78), y + 0.28, bcz).applyMatrix4(m4); balcPeople.push({ x: pL.x, y: pL.y, z: pL.z, rot: (opts.rot || 0) + sgn * Math.PI * 0.5, c: h(19) }); }
        }
      }
    };

    // Main Skywell Residence Tower (40 lower floors + Owner's double-height Floor 42 + 7 upper floors + roof garden)
    const mTower = new THREE.Matrix4().compose(new THREE.Vector3(tx, 0, tz), new THREE.Quaternion().setFromAxisAngle(Y1, tRot), new THREE.Vector3(1, 1, 1));
    const W_HW = 12.6, Z_BACK = -8.4, Z_FRONT = 16.8, Z_UP_FRONT = 12.6, lowFloors = 40, lowTop = LOBBY_H + lowFloors * FLOOR_H;
    pushFacadeBox(clFacade, -W_HW, W_HW, LOBBY_H, lowTop, Z_BACK, Z_FRONT, 10.0, mTower);
    for (const sx of [-W_HW, W_HW]) for (const sz of [Z_BACK, Z_FRONT]) pushBox(clStone, sx, (LOBBY_H + lowTop) * 0.5, sz, 0.95, lowTop - LOBBY_H, 0.95, mTower);
    for (const yBand of [LOBBY_H, 37.4, 65.8, 94.2, 122.6, lowTop]) pushBox(clStone, 0, yBand, (Z_BACK + Z_FRONT) * 0.5, W_HW * 2 + 0.8, 0.42, Z_FRONT - Z_BACK + 0.8, mTower);
    pushBox(clStone, 0, LOBBY_H - 0.35, 12.2, W_HW * 2 + 0.4, 0.70, 9.4, mTower);
    pushBox(clTimber, 0, LOBBY_H - 0.74, 12.2, W_HW * 2 - 0.4, 0.10, 8.8, mTower);
    pushBox(clGlow, 0, LOBBY_H - 0.80, 16.3, W_HW * 2 - 1.2, 0.10, 0.14, mTower);
    for (const px of [-11.4, -5.6, 5.6, 11.4]) {
      const A = new THREE.Vector3(px, 0, 7.2), B = new THREE.Vector3(px, LOBBY_H - 0.5, 14.8), d = B.clone().sub(A);
      const q = new THREE.Quaternion().setFromUnitVectors(Y1, d.clone().normalize());
      clStone.push(new THREE.BoxGeometry(0.95, d.length(), 1.15).applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))).applyMatrix4(mTower));
    }
    // Ground lobby architecture + 3-bay elevator bank
    pushBox(clStone, 0, LOBBY_H * 0.5, -5.0, W_HW * 2, LOBBY_H, 6.8, mTower);
    pushBox(clStone, -11.4, LOBBY_H * 0.5, 2.6, 2.4, LOBBY_H, 10.2, mTower);
    pushBox(clStone,  11.4, LOBBY_H * 0.5, 2.6, 2.4, LOBBY_H, 10.2, mTower);
    pushBox(clGlass, -6.9, LOBBY_H * 0.5, 7.6, 6.6, LOBBY_H - 0.5, 0.08, mTower);
    pushBox(clGlass,  6.9, LOBBY_H * 0.5, 7.6, 6.6, LOBBY_H - 0.5, 0.08, mTower);
    pushBox(clGlass,  0.0, 6.4, 7.6, 7.2, 4.8, 0.08, mTower);
    for (const mx of [-10.2, -7.0, -3.6, 3.6, 7.0, 10.2]) pushBox(clMullion, mx, LOBBY_H * 0.5, 7.62, 0.16, LOBBY_H, 0.22, mTower);
    pushBox(clMullion, 0, 4.05, 7.62, 7.3, 0.20, 0.26, mTower);
    pushBox(clStone, 0, 4.55, 9.1, 12.2, 0.36, 3.2, mTower);
    pushBox(clTimber, 0, 4.33, 9.1, 11.8, 0.10, 2.9, mTower);
    pushBox(clGlow, 0, 4.26, 10.45, 10.8, 0.08, 0.10, mTower);
    for (const ex of [-3.8, 0, 3.8]) {
      pushBox(clMullion, ex, 1.65, -1.55, 2.9, 3.3, 0.28, mTower);
      pushBox(clStone, ex - 0.62, 1.52, -1.44, 1.15, 2.95, 0.12, mTower);
      pushBox(clStone, ex + 0.62, 1.52, -1.44, 1.15, 2.95, 0.12, mTower);
      pushBox(clGlow, ex, 3.16, -1.38, 2.1, 0.14, 0.08, mTower);
    }
    // Owner's floor slabs, rear core, upper 7 floors & landscaped roof crown
    pushBox(clStone, 0, 151.5, 4.3, W_HW * 2 + 0.6, 1.0, 26.0, mTower);
    pushBox(clTimber, 0, 150.96, 15.8, W_HW * 2, 0.10, 4.2, mTower);
    pushBox(clStone, 0, 159.5, 4.8, W_HW * 2 + 0.6, 1.0, 26.8, mTower);
    pushBox(clTimber, 0, 158.95, 16.5, W_HW * 2, 0.12, 3.8, mTower);
    pushBox(clRailGlass, 0, UPPER_Y0 + 0.62, 17.85, W_HW * 2, 1.12, 0.04, mTower);
    pushBox(clRailGlass, -W_HW, UPPER_Y0 + 0.62, 15.2, 0.04, 1.12, 5.3, mTower);
    pushBox(clRailGlass,  W_HW, UPPER_Y0 + 0.62, 15.2, 0.04, 1.12, 5.3, mTower);
    pushBox(clMullion, 0, UPPER_Y0 + 1.20, 17.85, W_HW * 2 + 0.1, 0.07, 0.08, mTower);
    pushFacadeBox(clFacade, -W_HW, W_HW, APT_Y, APT_Y + APT_H, Z_BACK, 2.8, 52.0, mTower);
    pushFacadeBox(clFacade, -W_HW, W_HW, UPPER_Y0, TOWER_ROOF, Z_BACK, Z_UP_FRONT, 88.0, mTower);
    for (const sx of [-W_HW, W_HW]) for (const sz of [Z_BACK, Z_UP_FRONT]) pushBox(clStone, sx, (UPPER_Y0 + TOWER_ROOF) * 0.5, sz, 0.90, TOWER_ROOF - UPPER_Y0, 0.90, mTower);
    pushBox(clStone, 0, TOWER_ROOF + 0.45, (Z_BACK + Z_UP_FRONT) * 0.5, W_HW * 2 + 0.6, 0.9, Z_UP_FRONT - Z_BACK + 0.6, mTower);
    pushBox(clRailGlass, 0, TOWER_ROOF + 1.55, Z_UP_FRONT + 0.15, W_HW * 2, 1.4, 0.06, mTower);
    pushBox(clRailGlass, 0, TOWER_ROOF + 1.55, Z_BACK - 0.15, W_HW * 2, 1.4, 0.06, mTower);
    pushBox(clStone, 0, TOWER_ROOF + 2.4, -1.5, 14.5, 3.8, 9.5, mTower);
    pushBox(clTimber, 0, TOWER_ROOF + 4.45, 5.2, 16.0, 0.24, 6.2, mTower);
    for (const px of [-7.4, -2.5, 2.5, 7.4]) pushBox(clMullion, px, TOWER_ROOF + 2.6, 8.0, 0.24, 3.6, 0.24, mTower);
    pushBox(clGlow, 0, TOWER_ROOF + 0.98, Z_UP_FRONT + 0.28, W_HW * 2 - 0.8, 0.14, 0.14, mTower);
    for (const [rx, rz] of [[-10.2, 9.5], [-6.0, 10.2], [6.0, 10.2], [10.2, 9.5], [-10.0, 2.0], [10.0, 2.0]]) {
      const p = new THREE.Vector3(rx, TOWER_ROOF + 0.9, rz).applyMatrix4(mTower);
      balcPlanters.push({ x: p.x, y: p.y, z: p.z, s: 1.55 });
    }
    addTowerBalconies(-W_HW, W_HW, LOBBY_H + FLOOR_H, lowFloors - 1, Z_BACK, Z_FRONT, mTower, 1.1, { isMain: true, nearApt: true, rot: tRot });
    addTowerBalconies(-W_HW, W_HW, UPPER_Y0 + FLOOR_H, UPPER_FL - 1, Z_BACK, Z_UP_FRONT, mTower, 4.7, { isMain: true, nearApt: true, rot: tRot });

    // Six neighbouring luxury residential towers on the rim & inland courtyard
    const rT = wellR(TOWER_A) + 16.0, dA = (m) => m / rT;
    const neighbours = [
      { a: TOWER_A - dA(44), off: 16, w: 21.0, d: 21.0, fl: 44, topFl: 6, nearApt: true,  seed: 11.3 },
      { a: TOWER_A + dA(44), off: 16, w: 21.0, d: 16.8, fl: 42, topFl: 5, nearApt: true,  seed: 23.7 },
      { a: TOWER_A - dA(79), off: 19, w: 16.8, d: 16.8, fl: 29, topFl: 4, nearApt: false, seed: 35.1 },
      { a: TOWER_A + dA(79), off: 19, w: 16.8, d: 16.8, fl: 25, topFl: 4, nearApt: false, seed: 47.9 },
      { a: TOWER_A + dA(23), off: 52, w: 25.2, d: 16.8, fl: 36, topFl: 5, nearApt: false, seed: 59.4 },
      { a: TOWER_A - dA(25), off: 54, w: 21.0, d: 16.8, fl: 32, topFl: 5, nearApt: false, seed: 71.8 },
    ];
    for (const nb of neighbours) {
      const [nu, nv] = wellPtUV(nb.a, nb.off + nb.d * 0.42), [nx, nz] = toXZ(nu, nv);
      const nAng = nb.a + Math.PI / 2, nRot = rotFor(nAng), g0 = H(nu, nv), lobH = 7.5;
      const midFl = nb.fl - nb.topFl, midTop = g0 + lobH + midFl * FLOOR_H, roofY = midTop + nb.topFl * FLOOR_H;
      const hw = nb.w * 0.5, hd = nb.d * 0.5;
      const mN = new THREE.Matrix4().compose(new THREE.Vector3(nx, 0, nz), new THREE.Quaternion().setFromAxisAngle(Y1, nRot), new THREE.Vector3(1, 1, 1));
      pushBox(clStone, 0, g0 + lobH * 0.5 - 0.75, -hd * 0.15, nb.w + 0.4, lobH + 1.5, nb.d * 0.72, mN);
      pushBox(clGlass, 0, g0 + lobH * 0.5, hd - 0.25, nb.w - 2.4, lobH - 0.6, 0.12, mN);
      for (const px of [-hw + 0.6, -hw * 0.35, hw * 0.35, hw - 0.6]) pushBox(clStone, px, g0 + lobH * 0.5, hd - 0.2, 0.9, lobH, 0.9, mN);
      pushBox(clTimber, 0, g0 + 4.2, hd + 1.0, nb.w * 0.52, 0.22, 2.2, mN);
      pushBox(clGlow, 0, g0 + 4.05, hd + 1.95, nb.w * 0.46, 0.08, 0.10, mN);
      pushFacadeBox(clFacade, -hw, hw, g0 + lobH, midTop, -hd, hd, nb.seed * 17.0, mN);
      for (const sx of [-hw, hw]) for (const sz of [-hd, hd]) pushBox(clStone, sx, (g0 + lobH + midTop) * 0.5, sz, 0.85, midTop - (g0 + lobH), 0.85, mN);
      pushBox(clStone, 0, midTop + 0.25, 0, nb.w + 0.6, 0.5, nb.d + 0.6, mN);
      const thw = Math.max(6.3, hw - 2.1), thd = Math.max(6.3, hd - 2.1);
      pushFacadeBox(clFacade, -thw, thw, midTop + 0.5, roofY, -thd, thd, nb.seed * 31.0, mN);
      pushBox(clStone, 0, roofY + 0.4, 0, thw * 2 + 0.5, 0.8, thd * 2 + 0.5, mN);
      pushBox(clRailGlass, 0, roofY + 1.35, thd + 0.1, thw * 2, 1.2, 0.06, mN);
      pushBox(clTimber, 0, roofY + 3.2, 0, thw * 1.3, 0.22, thd * 1.1, mN);
      pushBox(clGlow, 0, roofY + 0.85, thd + 0.22, thw * 1.9, 0.12, 0.12, mN);
      for (const sgn of [-1, 1]) {
        const p1 = new THREE.Vector3(sgn * (hw - 1.4), midTop + 0.5, hd - 1.2).applyMatrix4(mN);
        const p2 = new THREE.Vector3(sgn * (thw - 1.5), roofY + 0.8, thd - 1.4).applyMatrix4(mN);
        balcPlanters.push({ x: p1.x, y: p1.y, z: p1.z, s: 1.35 }, { x: p2.x, y: p2.y, z: p2.z, s: 1.5 });
      }
      if (nb.nearApt) { const pl = new THREE.Vector3(0, roofY + 2.9, thd * 0.35).applyMatrix4(mN); balcLights.push({ x: pl.x, y: pl.y, z: pl.z, rot: nRot }); }
      addTowerBalconies(-hw, hw, g0 + lobH + FLOOR_H, midFl - 1, -hd, hd, mN, nb.seed, { nearApt: nb.nearApt, rot: nRot });
      addTowerBalconies(-thw, thw, midTop + 0.5 + FLOOR_H, nb.topFl - 1, -thd, thd, mN, nb.seed + 5.2, { nearApt: nb.nearApt, rot: nRot });
      rect(nu, nv, nAng, hw + 0.4, hd + 0.4, g0 - 1.5, roofY + 2);
    }

    add(new THREE.Mesh(safeMerge(clFacade), resFacadeMat), 0);
    add(new THREE.Mesh(safeMerge(clStone), resStoneM), 0);
    add(new THREE.Mesh(safeMerge(clTimber), resTimberM), 0);
    add(new THREE.Mesh(safeMerge(clMullion), resMullionM), 0);
    add(new THREE.Mesh(safeMerge(clGlow), canopyGlowM), 0);
    add(new THREE.Mesh(safeMerge(clGlass), resGlassM), 1);
    add(new THREE.Mesh(safeMerge(clRailGlass), resRailGlassM), 1);

    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
    if (balcPlanters.length) {
      const potM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.34, 0.55, 8).translate(0, 0.28, 0), resStoneM, balcPlanters.length);
      const bushG = safeMerge([new THREE.DodecahedronGeometry(0.58, 0).translate(0, 0.92, 0), new THREE.DodecahedronGeometry(0.40, 0).translate(0.24, 1.28, -0.10)]);
      const bushM = new THREE.InstancedMesh(bushG, farLayer(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), "clBalcLeaf", kU), balcPlanters.length);
      q.identity();
      balcPlanters.forEach((o, k) => { m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(o.s, o.s, o.s)); potM.setMatrixAt(k, m4); bushM.setMatrixAt(k, m4); bushM.setColorAt(k, col.setHSL(0.28 + (rCl() - 0.5) * 0.07, 0.44, 0.25 + rCl() * 0.14)); });
      add(potM, 0, clusterDetailGroup); add(bushM, 0, clusterDetailGroup);
    }
    if (balcFurniture.length) {
      const furnG = safeMerge([new THREE.CylinderGeometry(0.42, 0.42, 0.05, 8).translate(0, 0.72, 0), new THREE.CylinderGeometry(0.05, 0.06, 0.72, 6).translate(0, 0.36, 0), new THREE.BoxGeometry(0.55, 0.45, 0.55).translate(-0.78, 0.24, 0), new THREE.BoxGeometry(0.55, 0.45, 0.55).translate(0.78, 0.24, 0)]);
      const furnM = new THREE.InstancedMesh(furnG, resTimberM, balcFurniture.length);
      balcFurniture.forEach((o, k) => { q.setFromAxisAngle(Y1, o.rot); furnM.setMatrixAt(k, m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(1, 1, 1))); });
      add(furnM, 0, clusterDetailGroup);
    }
    if (balcLights.length) {
      const blM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.14, 0.16), aptBalcGlowM, balcLights.length);
      balcLights.forEach((o, k) => { q.setFromAxisAngle(Y1, o.rot); blM.setMatrixAt(k, m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(1, 1, 1))); });
      add(blM, 0, clusterDetailGroup);
    }
    if (balcPeople.length) {
      const colored = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
      const nbPG = mergeGeometries([colored(new THREE.CylinderGeometry(0.14, 0.13, 0.86, 6).translate(0, 0.44, 0), 0x2a3140), colored(new THREE.CylinderGeometry(0.19, 0.15, 0.56, 7).translate(0, 1.15, 0), 0xffffff), colored(new THREE.SphereGeometry(0.11, 7, 6).translate(0, 1.58, 0), 0xe6c1a2)]);
      const nbPM = new THREE.InstancedMesh(nbPG, farLayer(new THREE.MeshLambertMaterial({ vertexColors: true }), "clBalcPeople", kU), balcPeople.length);
      const pCols = [0xc94a38, 0x356b96, 0xded8cc, 0x3c7a57, 0xd8a24a, 0x6f4e7c, 0x384354];
      balcPeople.forEach((o, k) => { q.setFromAxisAngle(Y1, o.rot); nbPM.setMatrixAt(k, m4.compose(ps.set(o.x, o.y, o.z), q, sc.set(1, 1, 1))); nbPM.setColorAt(k, col.setHex(pCols[Math.floor(o.c * pCols.length)])); });
      add(nbPM, 0, clusterDetailGroup);
    }
  }
>>>>>>> REPLACE

<<<<<<< SEARCH
    // Furnished Viewing Apartment Interior (living room, kitchen bar, sofa, plants, lamps)
    const woodTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#9c744e"; g.fillRect(0, 0, w, h);
      const rw = rng(1399);
      for (let y = 0; y < h; y += 16) {
        const s = (rw() - 0.5) * 20;
        g.fillStyle = `rgb(${(156 + s) | 0},${(116 + s * 0.8) | 0},${(78 + s * 0.6) | 0})`;
        g.fillRect(0, y, w, 15);
        g.fillStyle = "rgba(55,35,20,0.25)"; g.fillRect(0, y + 15, w, 1);
      }
    });
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(6, 7);
    const floorMat = farLayer(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, metalness: 0.05 }), "aptFloor", kU);
    const plasterM = farLayer(new THREE.MeshStandardMaterial({ color: 0xebe4d8, roughness: 0.88 }), "aptPlaster", kU);
    const walnutM = farLayer(new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.55, metalness: 0.08 }), "aptWalnut", kU);
    const marbleM = farLayer(new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.22, metalness: 0.06 }), "aptMarble", kU);
    const linenM = farLayer(new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.92 }), "aptLinen", kU);
    const accentM = farLayer(new THREE.MeshStandardMaterial({ color: 0xa65239, roughness: 0.88 }), "aptAccent", kU);
    const rugM = farLayer(new THREE.MeshStandardMaterial({ color: 0xc8bca8, roughness: 0.96 }), "aptRug", kU);
    const leafM = farLayer(new THREE.MeshLambertMaterial({ color: 0x3b6e34, flatShading: true }), "aptLeaf", kU);

    add(new THREE.Mesh(new THREE.PlaneGeometry(APT_HW * 2, 20.2).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.02, 12.0), floorMat), 0, aptGrp);
    add(new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 5.4).translate(2.4, APT_Y + 0.04, 15.6), rugM), 0, aptGrp);

    const iPlaster = [], iWalnut = [], iMarble = [], iLinen = [], iAccent = [], iLeaf = [], iLamp = [];
    // Back & solid side walls + ceiling + walnut feature slats + ceiling light coves
    pushBox(iPlaster, 0, APT_Y + APT_H * 0.5, 1.9, APT_HW * 2 + 0.4, APT_H, 0.35);
    pushBox(iPlaster, -APT_HW - 0.15, APT_Y + APT_H * 0.5, 7.0, 0.35, APT_H, 10.2);
    pushBox(iPlaster,  APT_HW + 0.15, APT_Y + APT_H * 0.5, 7.0, 0.35, APT_H, 10.2);
    pushBox(iPlaster, 0, APT_Y + APT_H - 0.08, 12.0, APT_HW * 2, 0.16, 20.0);
    for (let sx = -7.8; sx <= -2.4; sx += 0.42) pushBox(iWalnut, sx, APT_Y + APT_H * 0.5, 2.12, 0.14, APT_H - 0.4, 0.12);
    for (let sx =  2.4; sx <=  7.8; sx += 0.42) pushBox(iWalnut, sx, APT_Y + APT_H * 0.5, 2.12, 0.14, APT_H - 0.4, 0.12);
    pushBox(iLamp, -APT_HW + 0.4, APT_Y + APT_H - 0.22, 12.0, 0.14, 0.10, 19.0);
    pushBox(iLamp,  APT_HW - 0.4, APT_Y + APT_H - 0.22, 12.0, 0.14, 0.10, 19.0);

    // Living Room: L-shaped sectional sofa facing the Sky Well + coffee table + terracotta armchair + floor lamp
    pushBox(iWalnut, 2.4, APT_Y + 0.14, 13.2, 4.8, 0.22, 1.15);
    pushBox(iLinen,  2.4, APT_Y + 0.42, 13.25, 4.6, 0.36, 1.05);
    pushBox(iLinen,  2.4, APT_Y + 0.78, 12.78, 4.6, 0.58, 0.24);
    pushBox(iLinen,  0.18, APT_Y + 0.62, 13.25, 0.24, 0.42, 1.05);
    pushBox(iWalnut, 4.55, APT_Y + 0.14, 14.5, 1.25, 0.22, 2.4);
    pushBox(iLinen,  4.55, APT_Y + 0.42, 14.5, 1.18, 0.36, 2.3);
    pushBox(iLinen,  5.08, APT_Y + 0.62, 14.1, 0.22, 0.42, 2.2);
    pushBox(iAccent, 0.85, APT_Y + 0.74, 13.05, 0.52, 0.42, 0.18);
    pushBox(iAccent, 4.10, APT_Y + 0.74, 13.05, 0.52, 0.42, 0.18);
    pushBox(iWalnut, 2.1, APT_Y + 0.22, 15.8, 2.2, 0.36, 1.2);
    pushBox(iMarble, 2.1, APT_Y + 0.42, 15.8, 2.24, 0.06, 1.24);
    pushBox(iAccent, -2.1, APT_Y + 0.42, 16.4, 1.05, 0.36, 1.0);
    pushBox(iAccent, -2.52, APT_Y + 0.78, 16.4, 0.24, 0.55, 1.0);
    // Floor lamp next to sofa
    iWalnut.push(new THREE.CylinderGeometry(0.03, 0.03, 1.85, 8).translate(5.7, APT_Y + 0.92, 13.1));
    iWalnut.push(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 12).translate(5.7, APT_Y + 0.03, 13.1));
    iLamp.push(new THREE.CylinderGeometry(0.22, 0.30, 0.38, 12).translate(5.7, APT_Y + 1.95, 13.1));
    // Credenza + table lamp on east wall
    pushBox(iWalnut, 8.15, APT_Y + 0.42, 8.0, 0.75, 0.84, 3.6);
    iLamp.push(new THREE.SphereGeometry(0.24, 10, 8).translate(8.15, APT_Y + 1.12, 8.0));

    // Kitchen Bar (west side: back cabinetry, marble island counter, 4 barstools, 3 pendant lamps)
    pushBox(iWalnut, -8.1, APT_Y + 0.48, 7.6, 0.85, 0.96, 5.2);
    pushBox(iMarble, -8.1, APT_Y + 0.99, 7.6, 0.92, 0.08, 5.3);
    pushBox(iWalnut, -8.2, APT_Y + 2.15, 7.6, 0.65, 1.10, 5.2);
    pushBox(iWalnut, -5.3, APT_Y + 0.48, 8.2, 1.05, 0.96, 4.2);
    pushBox(iMarble, -5.2, APT_Y + 1.00, 8.2, 1.38, 0.09, 4.4);
    for (const sz of [6.7, 7.7, 8.7, 9.7]) {
      iWalnut.push(new THREE.CylinderGeometry(0.04, 0.06, 0.68, 8).translate(-4.25, APT_Y + 0.34, sz));
      iAccent.push(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 12).translate(-4.25, APT_Y + 0.70, sz));
    }
    for (const pz of [7.0, 8.2, 9.4]) {
      iWalnut.push(new THREE.CylinderGeometry(0.015, 0.015, 2.3, 6).translate(-5.2, APT_Y + 4.2, pz));
      iLamp.push(new THREE.SphereGeometry(0.18, 10, 8).translate(-5.2, APT_Y + 2.95, pz));
    }

    // Lush Potted Indoor Plants (corners & beside the glass sliding door)
    for (const [px, pz, s] of [[-7.6, 19.6, 1.2], [7.6, 19.6, 1.35], [7.6, 12.6, 1.0], [-7.6, 12.2, 0.95], [6.4, 24.0, 0.9]]) {
      iPlaster.push(new THREE.CylinderGeometry(0.34 * s, 0.26 * s, 0.62 * s, 10).translate(px, APT_Y + 0.31 * s, pz));
      iWalnut.push(new THREE.CylinderGeometry(0.04 * s, 0.06 * s, 0.95 * s, 6).translate(px, APT_Y + 0.92 * s, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.62 * s, 0).translate(px, APT_Y + 1.55 * s, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.44 * s, 0).translate(px + 0.26 * s, APT_Y + 1.98 * s, pz - 0.14 * s));
    }

    add(new THREE.Mesh(safeMerge(iPlaster), plasterM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iWalnut), walnutM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iMarble), marbleM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLinen), linenM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iAccent), accentM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLeaf), leafM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLamp), aptLampM), 0, aptGrp);

    // Collision walls: ground lobby piers + solid tower shaft + Viewing Apartment & Glass Balcony walls
    // Ground lobby walls (open entrance at z=+7.6 for x in -4..+4, elevator door at z=-1.2)
    tWall(-8.8, -7.6,  8.8, -7.6, -1, 162);
    tWall(-8.8, -7.6, -8.8,  7.6, -1, 162);
    tWall( 8.8, -7.6,  8.8,  7.6, -1, 162);
    tWall(-8.8,  7.6, -4.0,  7.6, -1, 162);
    tWall( 4.0,  7.6,  8.8,  7.6, -1, 162);
    tWall(-4.0, -1.2,  4.0, -1.2, -1, 6.2);
    tWall(-4.0, -1.2, -4.0,  7.6, -1, 6.2);
    tWall( 4.0, -1.2,  4.0,  7.6, -1, 6.2);
    // Viewing Apartment & Glass Balcony perimeter walls (with open sliding door at x in -1.9..+1.9, z=22)
    const ay0 = APT_Y - 1, ay1 = APT_Y + APT_H;
    tWall(-APT_HW, 2.2,   APT_HW, 2.2,   ay0, ay1);
    tWall(-APT_HW, 2.2,  -APT_HW, 22.0,  ay0, ay1);
    tWall( APT_HW, 2.2,   APT_HW, 22.0,  ay0, ay1);
    tWall(-APT_HW, 22.0, -1.9,    22.0,  ay0, ay1);
    tWall( 1.9,    22.0,  APT_HW, 22.0,  ay0, ay1);
    tWall(-BALC_HW, 22.0, -BALC_HW, BALC_Z1, ay0, ay1);
    tWall( BALC_HW, 22.0,  BALC_HW, BALC_Z1, ay0, ay1);
    tWall(-BALC_HW, BALC_Z1, BALC_HW, BALC_Z1, ay0, ay1);

    // Walkable SURF for the Viewing Apartment (z=2..22) + Glass-Floor Balcony (z=22..35)
    C.wellSurfs.push((u, v) => {
      const rx = u - tu, ry = v - tv;
      const lx = rx * tf1[0] + ry * tf1[1], lz = rx * tf2[0] + ry * tf2[1];
      if (lz >= 1.9 && lz <= BALC_Z0 + 0.2 && Math.abs(lx) <= APT_HW) return APT_Y + 0.04;
      if (lz >= BALC_Z0 - 0.2 && lz <= BALC_Z1 + 0.1 && Math.abs(lx) <= BALC_HW) return APT_Y + 0.04;
      return null;
    });

    // Waypoint landmarks ("Well Tower" right in front of the ground lobby entrance + "Sky Well")
    const [lobU, lobV] = tUV(0, 11.5);
    landmarks.push({ name: "Sky Well", u: WELL.c[0], v: WELL.c[1] });
    landmarks.push({ name: "Well Tower", u: lobU, v: lobV });
  }
=======
  // --- 8C. OWNER'S LUXURY DOUBLE-HEIGHT APARTMENT (~330 m² + TERRACE + GLASS SKY BAY) & GROUND LOBBY ---
  {
    const APT_HW = 12.5, APT_Z0 = 3.0, APT_Z1 = 17.0, TER_HW = 12.2, TER_Z1 = 25.0, BAY_HW = 5.4, BAY_Z1 = 36.0;
    const signGrp = new THREE.Group();
    signGrp.position.set(tx, 0, tz); signGrp.rotation.y = tRot;
    root.add(signGrp);
    const signTex = canvasTex(512, 96, (g, w, h) => {
      g.fillStyle = "#1d2026"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#d6b47e"; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = "#f7e7c8"; g.font = "600 28px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("THE SKYWELL · RESIDENCES", w / 2, h / 2 + 2);
    }, { repeat: false });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.25), farLayer(new THREE.MeshBasicMaterial({ map: signTex }), "wellTowerSign", kU));
    signMesh.position.set(0, 4.58, 10.75);
    add(signMesh, 0, signGrp);

    const aptGrp = new THREE.Group();
    aptGrp.position.set(tx, 0, tz); aptGrp.rotation.y = tRot;
    interiorGroup.add(aptGrp);

    const oakTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#b58f67"; g.fillRect(0, 0, w, h);
      const rw = rng(1409);
      for (let y = 0; y < h; y += 16) {
        const s = (rw() - 0.5) * 18;
        g.fillStyle = `rgb(${(181 + s) | 0},${(143 + s * 0.85) | 0},${(103 + s * 0.7) | 0})`;
        g.fillRect(0, y, w, 15);
        g.fillStyle = "rgba(80,55,32,0.18)"; g.fillRect(0, y + 15, w, 1);
      }
    });
    oakTex.wrapS = oakTex.wrapT = THREE.RepeatWrapping; oakTex.repeat.set(9, 6);
    const teakTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#97714d"; g.fillRect(0, 0, w, h);
      const rw = rng(1419);
      for (let x = 0; x < w; x += 14) {
        const s = (rw() - 0.5) * 16;
        g.fillStyle = `rgb(${(151 + s) | 0},${(113 + s * 0.8) | 0},${(77 + s * 0.6) | 0})`;
        g.fillRect(x, 0, 12, h);
        g.fillStyle = "rgba(42,28,16,0.30)"; g.fillRect(x + 12, 0, 2, h);
      }
    });
    teakTex.wrapS = teakTex.wrapT = THREE.RepeatWrapping; teakTex.repeat.set(9, 4);

    const floorOakM = farLayer(new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.52, metalness: 0.04 }), "aptOakFloor", kU);
    const terraceTeakM = farLayer(new THREE.MeshStandardMaterial({ map: teakTex, roughness: 0.72, metalness: 0.03 }), "aptTeakDeck", kU);
    const plasterM = farLayer(new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.86 }), "aptPlaster", kU);
    const walnutM = farLayer(new THREE.MeshStandardMaterial({ color: 0x563a26, roughness: 0.52, metalness: 0.06 }), "aptWalnut", kU);
    const marbleM = farLayer(new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.22, metalness: 0.06 }), "aptMarble", kU);
    const linenM = farLayer(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.92 }), "aptLinen", kU);
    const leatherM = farLayer(new THREE.MeshStandardMaterial({ color: 0xa4583b, roughness: 0.74 }), "aptLeather", kU);
    const sageM = farLayer(new THREE.MeshStandardMaterial({ color: 0x627768, roughness: 0.88 }), "aptSage", kU);
    const rugM = farLayer(new THREE.MeshStandardMaterial({ color: 0xd5cab9, roughness: 0.96 }), "aptRug", kU);
    const leafM = farLayer(new THREE.MeshLambertMaterial({ color: 0x3f7037, flatShading: true }), "aptLeaf", kU);
    const mkArt = (key, draw) => farLayer(new THREE.MeshStandardMaterial({ map: canvasTex(256, 192, draw, { repeat: false }), roughness: 0.65 }), key, kU);
    const art1M = mkArt("aptArt1", (g, w, h) => { g.fillStyle = "#efe6d6"; g.fillRect(0, 0, w, h); g.fillStyle = "#c2633e"; g.fillRect(20, 18, w - 40, 82); g.fillStyle = "#d99d4c"; g.fillRect(26, 94, w - 52, 34); g.fillStyle = "#263a4c"; g.fillRect(20, 126, w - 40, 48); });
    const art2M = mkArt("aptArt2", (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#d7e2e8"); gr.addColorStop(0.55, "#efe1c8"); gr.addColorStop(1, "#6f7f78"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#d69c48"; g.beginPath(); g.arc(w * 0.62, h * 0.42, 34, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#2c353d"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h * 0.66); g.quadraticCurveTo(w * 0.5, h * 0.54, w, h * 0.68); g.stroke(); });
    const art3M = mkArt("aptArt3", (g, w, h) => { g.fillStyle = "#f2ede4"; g.fillRect(0, 0, w, h); g.fillStyle = "#354a54"; g.beginPath(); g.arc(w * 0.36, h * 0.52, 52, 0, Math.PI * 2); g.fill(); g.fillStyle = "#b97a4b"; g.fillRect(w * 0.48, 28, 92, 136); g.strokeStyle = "#f2ede4"; g.lineWidth = 5; g.strokeRect(w * 0.32, 42, 118, 108); });

    const iPlaster = [], iWalnut = [], iMarble = [], iLinen = [], iLeather = [], iSage = [], iRug = [];
    const iBronze = [], iSteel = [], iLeaf = [], iLamp = [], iGlass = [], iWalkGlass = [], iFire = [], iScreen = [];

    // Ground Lobby Interior (concierge desk, seating lounge, indoor trees, warm timber ceiling)
    add(new THREE.Mesh(new THREE.PlaneGeometry(20.6, 9.6).rotateX(-Math.PI / 2).translate(0, 0.06, 3.0), marbleM), 0, aptGrp);
    pushBox(iPlaster, -10.1, 4.5, 3.0, 0.3, 9.0, 9.2);
    pushBox(iPlaster,  10.1, 4.5, 3.0, 0.3, 9.0, 9.2);
    pushBox(iPlaster,   0.0, 4.5, -1.68, 20.4, 9.0, 0.3);
    for (let sx = -9.6; sx <= 9.6; sx += 0.65) pushBox(iWalnut, sx, 8.65, 3.0, 0.16, 0.24, 9.0);
    pushBox(iLamp, -9.5, 8.42, 3.0, 0.14, 0.08, 8.6);
    pushBox(iLamp,  9.5, 8.42, 3.0, 0.14, 0.08, 8.6);
    pushBox(iWalnut, -6.4, 0.56, 2.6, 3.6, 1.12, 0.95);
    pushBox(iMarble, -6.4, 1.16, 2.6, 3.8, 0.10, 1.10);
    pushBox(iLamp,   -6.4, 0.14, 3.12, 3.4, 0.08, 0.08);
    pushBox(iRug,     6.4, 0.08, 2.8, 4.6, 0.04, 3.8);
    pushBox(iWalnut,  6.4, 0.18, 1.5, 3.2, 0.20, 0.95);
    pushBox(iLinen,   6.4, 0.44, 1.55, 3.0, 0.34, 0.88);
    pushBox(iLinen,   6.4, 0.78, 1.15, 3.0, 0.52, 0.22);
    pushBox(iMarble,  6.4, 0.34, 3.1, 1.5, 0.10, 0.95);
    pushBox(iWalnut,  6.4, 0.16, 3.1, 1.3, 0.28, 0.75);
    for (const [px, pz] of [[-9.0, 6.2], [9.0, 6.2], [-9.0, -0.4], [9.0, -0.4]]) {
      iMarble.push(new THREE.CylinderGeometry(0.48, 0.40, 0.75, 10).translate(px, 0.38, pz));
      iWalnut.push(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 6).translate(px, 1.45, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.95, 0).translate(px, 2.55, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.68, 0).translate(px + 0.32, 3.15, pz - 0.18));
    }

    // Owner's Floor, Teak Terrace & Glass-Floor Sky Bay (juts 4 m past sheer canyon shaft edge!)
    add(new THREE.Mesh(new THREE.PlaneGeometry(APT_HW * 2, APT_Z1 - APT_Z0).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.02, (APT_Z0 + APT_Z1) * 0.5), floorOakM), 0, aptGrp);
    add(new THREE.Mesh(new THREE.PlaneGeometry(TER_HW * 2, TER_Z1 - APT_Z1).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.01, (APT_Z1 + TER_Z1) * 0.5), terraceTeakM), 0, aptGrp);
    pushBox(iPlaster, 0, APT_Y - 0.32, (APT_Z1 + TER_Z1) * 0.5, TER_HW * 2 + 0.4, 0.62, TER_Z1 - APT_Z1 + 0.2);
    pushBox(iWalnut,  0, APT_Y - 0.65, (APT_Z1 + TER_Z1) * 0.5, TER_HW * 2, 0.08, TER_Z1 - APT_Z1 - 0.2);
    pushBox(iLamp,    0, APT_Y - 0.04, TER_Z1 + 0.06, TER_HW * 2, 0.08, 0.10);
    pushBox(iGlass, -TER_HW, APT_Y + 0.60, (APT_Z1 + TER_Z1) * 0.5, 0.04, 1.14, TER_Z1 - APT_Z1);
    pushBox(iGlass,  TER_HW, APT_Y + 0.60, (APT_Z1 + TER_Z1) * 0.5, 0.04, 1.14, TER_Z1 - APT_Z1);
    pushBox(iGlass, -(TER_HW + BAY_HW) * 0.5, APT_Y + 0.60, TER_Z1, TER_HW - BAY_HW, 1.14, 0.04);
    pushBox(iGlass,  (TER_HW + BAY_HW) * 0.5, APT_Y + 0.60, TER_Z1, TER_HW - BAY_HW, 1.14, 0.04);
    pushBox(iBronze, -TER_HW, APT_Y + 1.18, (APT_Z1 + TER_Z1) * 0.5, 0.08, 0.06, TER_Z1 - APT_Z1);
    pushBox(iBronze,  TER_HW, APT_Y + 1.18, (APT_Z1 + TER_Z1) * 0.5, 0.08, 0.06, TER_Z1 - APT_Z1);
    pushBox(iBronze, -(TER_HW + BAY_HW) * 0.5, APT_Y + 1.18, TER_Z1, TER_HW - BAY_HW + 0.08, 0.06, 0.08);
    pushBox(iBronze,  (TER_HW + BAY_HW) * 0.5, APT_Y + 1.18, TER_Z1, TER_HW - BAY_HW + 0.08, 0.06, 0.08);

    const bayLen = BAY_Z1 - TER_Z1, bayMidZ = (TER_Z1 + BAY_Z1) * 0.5;
    pushBox(iSteel, -BAY_HW, APT_Y - 0.24, bayMidZ, 0.34, 0.46, bayLen);
    pushBox(iSteel,  BAY_HW, APT_Y - 0.24, bayMidZ, 0.34, 0.46, bayLen);
    pushBox(iSteel,  0,      APT_Y - 0.24, BAY_Z1,  BAY_HW * 2 + 0.34, 0.46, 0.36);
    for (const bx of [-2.7, 0, 2.7]) pushBox(iSteel, bx, APT_Y - 0.20, bayMidZ, 0.14, 0.28, bayLen);
    for (const bz of [27.8, 30.6, 33.4]) pushBox(iSteel, 0, APT_Y - 0.20, bz, BAY_HW * 2, 0.14, 0.18);
    for (const sgn of [-1, 1]) {
      const A = new THREE.Vector3(sgn * 4.8, APT_Y - 2.6, 17.5), B = new THREE.Vector3(sgn * 4.8, APT_Y - 0.35, BAY_Z1 - 0.4), d = B.clone().sub(A);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      iSteel.push(new THREE.BoxGeometry(0.32, d.length(), 0.36).applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))));
    }
    pushBox(iLamp, 0, APT_Y - 0.02, BAY_Z1 + 0.14, BAY_HW * 2, 0.08, 0.08);
    iWalkGlass.push(new THREE.PlaneGeometry(BAY_HW * 2 - 0.24, bayLen - 0.18).rotateX(-Math.PI / 2).translate(0, APT_Y + 0.01, bayMidZ));
    pushBox(iGlass, -BAY_HW, APT_Y + 0.60, bayMidZ, 0.04, 1.14, bayLen);
    pushBox(iGlass,  BAY_HW, APT_Y + 0.60, bayMidZ, 0.04, 1.14, bayLen);
    pushBox(iGlass,  0,      APT_Y + 0.60, BAY_Z1,  BAY_HW * 2, 1.14, 0.04);
    pushBox(iBronze, -BAY_HW, APT_Y + 1.18, bayMidZ, 0.08, 0.06, bayLen);
    pushBox(iBronze,  BAY_HW, APT_Y + 1.18, bayMidZ, 0.08, 0.06, bayLen);
    pushBox(iBronze,  0,      APT_Y + 1.18, BAY_Z1,  BAY_HW * 2 + 0.08, 0.06, 0.08);

    // Architectural Shell, 7.0 m Double-Height Ceiling & Mezzanine Overlook
    pushBox(iPlaster, 0, APT_Y + APT_H * 0.5, APT_Z0 - 0.12, APT_HW * 2 + 0.3, APT_H, 0.30);
    pushBox(iPlaster, -APT_HW - 0.12, APT_Y + APT_H * 0.5, 6.75, 0.30, APT_H, 7.6);
    pushBox(iPlaster,  APT_HW + 0.12, APT_Y + APT_H * 0.5, 6.75, 0.30, APT_H, 7.6);
    pushBox(iPlaster, 0, APT_Y + APT_H - 0.08, (APT_Z0 + APT_Z1) * 0.5, APT_HW * 2, 0.16, APT_Z1 - APT_Z0);
    pushBox(iLamp, -APT_HW + 0.35, APT_Y + APT_H - 0.22, 13.5, 0.12, 0.08, 6.4);
    pushBox(iLamp,  APT_HW - 0.35, APT_Y + APT_H - 0.22, 13.5, 0.12, 0.08, 6.4);
    pushBox(iLamp,  0, APT_Y + APT_H - 0.22, 16.5, APT_HW * 2 - 1.0, 0.08, 0.12);
    pushBox(iWalnut,  0.0, APT_Y + 3.60, 5.25, 25.0, 0.28, 4.5);
    pushBox(iWalnut, -8.5, APT_Y + 3.60, 9.0,  8.0, 0.28, 3.0);
    pushBox(iWalnut,  9.65, APT_Y + 3.60, 12.25, 5.7, 0.28, 9.5);
    pushBox(iGlass, -1.0, APT_Y + 4.30, 7.48, 15.6, 1.06, 0.04);
    pushBox(iBronze, -1.0, APT_Y + 4.85, 7.48, 15.6, 0.06, 0.08);
    pushBox(iGlass, 6.82, APT_Y + 4.30, 12.25, 0.04, 1.06, 9.5);
    pushBox(iBronze, 6.82, APT_Y + 4.85, 12.25, 0.08, 0.06, 9.5);
    pushBox(iLamp,  0.0, APT_Y + 3.43, 7.30, 7.6, 0.06, 0.10);
    pushBox(iLamp, -8.4, APT_Y + 3.43, 10.25, 7.2, 0.06, 0.10);
    pushBox(iLamp,  9.6, APT_Y + 3.43, 16.5, 4.8, 0.06, 0.10);
    for (let sx = -11.6; sx <= 11.6; sx += 0.55) pushBox(iWalnut, sx, APT_Y + 5.35, 3.15, 0.16, 3.1, 0.14);

    // 7.0 m Panoramic Curtain Wall (front z=17.0 with 3 open sliders + wrap corner glass)
    for (const [gx0, gx1] of [[-12.5, -8.6], [-5.8, -2.2], [1.8, 8.4], [10.8, 12.5]]) pushBox(iGlass, (gx0 + gx1) * 0.5, APT_Y + APT_H * 0.5, APT_Z1, gx1 - gx0, APT_H - 0.16, 0.06);
    for (const [dx0, dx1, topH] of [[-8.6, -5.8, APT_H], [-2.2, 1.8, APT_H], [8.4, 10.8, 3.5]]) {
      if (topH > 3.5) pushBox(iGlass, (dx0 + dx1) * 0.5, APT_Y + 3.25 + (topH - 3.25) * 0.5, APT_Z1, dx1 - dx0, topH - 3.3, 0.06);
      pushBox(iBronze, (dx0 + dx1) * 0.5, APT_Y + 3.22, APT_Z1, dx1 - dx0 + 0.14, 0.14, 0.18);
    }
    pushBox(iGlass, -APT_HW, APT_Y + APT_H * 0.5, 13.75, 0.06, APT_H - 0.16, 6.5);
    pushBox(iGlass,  APT_HW, APT_Y + APT_H * 0.5, 13.75, 0.06, APT_H - 0.16, 6.5);
    for (const mx of [-APT_HW, -8.6, -5.8, -2.2, 1.8, 5.2, 8.4, 10.8, APT_HW]) pushBox(iBronze, mx, APT_Y + APT_H * 0.5, APT_Z1, 0.12, APT_H, 0.16);
    pushBox(iBronze, 0, APT_Y + APT_H - 0.12, APT_Z1, APT_HW * 2, 0.22, 0.20);
    pushBox(iBronze, 0, APT_Y + 3.58, APT_Z1, APT_HW * 2, 0.16, 0.18);

    // Interior partition walls (Bedroom/Living, Bedroom/Study, Foyer gallery piers)
    pushBox(iPlaster, 6.8, APT_Y + 1.78, 13.8, 0.28, 3.56, 6.4);
    pushBox(iPlaster, 9.65, APT_Y + 1.78, 8.2, 5.7, 3.56, 0.28);
    pushBox(iPlaster, -4.0, APT_Y + 1.78, 4.3, 0.26, 3.56, 2.6);
    pushBox(iPlaster,  4.0, APT_Y + 1.78, 4.3, 0.26, 3.56, 2.6);

    // 1. Elevator Foyer & Gallery
    pushBox(iBronze, 0, APT_Y + 1.62, 3.14, 3.2, 3.24, 0.30);
    pushBox(iSteel, -0.66, APT_Y + 1.48, 3.24, 1.20, 2.86, 0.14);
    pushBox(iSteel,  0.66, APT_Y + 1.48, 3.24, 1.20, 2.86, 0.14);
    pushBox(iLamp,   0, APT_Y + 3.06, 3.30, 2.3, 0.14, 0.08);
    pushBox(iLamp,   1.82, APT_Y + 1.38, 3.28, 0.20, 0.34, 0.08);
    for (let sx = -3.6; sx <= -1.9; sx += 0.32) pushBox(iWalnut, sx, APT_Y + 1.75, 3.12, 0.12, 3.4, 0.10);
    for (let sx =  1.9; sx <=  3.6; sx += 0.32) pushBox(iWalnut, sx, APT_Y + 1.75, 3.12, 0.12, 3.4, 0.10);
    pushBox(iWalnut, -3.50, APT_Y + 0.42, 4.3, 0.56, 0.84, 1.85);
    pushBox(iMarble, -3.50, APT_Y + 0.86, 4.3, 0.62, 0.06, 1.92);
    iLamp.push(new THREE.SphereGeometry(0.18, 10, 8).translate(-3.48, APT_Y + 1.12, 4.6));
    pushBox(iWalnut, 3.84, APT_Y + 1.85, 4.35, 0.08, 1.45, 1.95);
    const artMesh1 = new THREE.Mesh(new THREE.PlaneGeometry(1.80, 1.30).rotateY(-Math.PI / 2), art1M);
    artMesh1.position.set(3.79, APT_Y + 1.85, 4.35);
    add(artMesh1, 0, aptGrp);

    // 2. Double-Height Living Room / Lounge (spawn (0, 12.0) completely unobstructed!)
    pushBox(iRug, 2.4, APT_Y + 0.035, 12.2, 7.6, 0.03, 6.2);
    pushBox(iWalnut, 2.6, APT_Y + 0.14, 9.4, 5.2, 0.22, 1.18);
    pushBox(iLinen,  2.6, APT_Y + 0.44, 9.46, 5.0, 0.38, 1.06);
    pushBox(iLinen,  2.6, APT_Y + 0.82, 8.98, 5.0, 0.60, 0.26);
    pushBox(iLinen,  0.12, APT_Y + 0.64, 9.46, 0.26, 0.44, 1.06);
    pushBox(iWalnut, 4.6, APT_Y + 0.14, 11.2, 1.24, 0.22, 2.8);
    pushBox(iLinen,  4.6, APT_Y + 0.44, 11.2, 1.16, 0.38, 2.7);
    pushBox(iLinen,  5.12, APT_Y + 0.66, 10.9, 0.24, 0.46, 2.6);
    pushBox(iLeather, 0.95, APT_Y + 0.78, 9.26, 0.54, 0.44, 0.18);
    pushBox(iSage,    2.55, APT_Y + 0.78, 9.26, 0.54, 0.44, 0.18);
    pushBox(iLeather, 4.25, APT_Y + 0.78, 9.26, 0.54, 0.44, 0.18);
    pushBox(iWalnut, 2.4, APT_Y + 0.20, 12.3, 2.30, 0.32, 1.24);
    pushBox(iMarble, 2.4, APT_Y + 0.39, 12.3, 2.42, 0.08, 1.34);
    pushBox(iSage,   1.85, APT_Y + 0.46, 12.15, 0.42, 0.06, 0.32);
    iMarble.push(new THREE.CylinderGeometry(0.18, 0.14, 0.14, 10).translate(2.85, APT_Y + 0.50, 12.4));
    pushBox(iWalnut,  -2.2, APT_Y + 0.14, 14.3, 1.05, 0.20, 1.02);
    pushBox(iLeather, -2.2, APT_Y + 0.42, 14.3, 1.00, 0.34, 0.96);
    pushBox(iLeather, -2.62, APT_Y + 0.78, 14.3, 0.24, 0.58, 0.96);
    pushBox(iWalnut,   4.9, APT_Y + 0.14, 14.5, 1.05, 0.20, 1.02);
    pushBox(iLinen,    4.9, APT_Y + 0.42, 14.5, 1.00, 0.34, 0.96);
    pushBox(iLinen,    5.32, APT_Y + 0.78, 14.5, 0.24, 0.58, 0.96);
    iBronze.push(new THREE.CylinderGeometry(0.26, 0.28, 0.06, 12).translate(5.75, APT_Y + 0.03, 9.25));
    iBronze.push(new THREE.CylinderGeometry(0.03, 0.03, 2.05, 8).translate(5.75, APT_Y + 1.05, 9.25));
    iLamp.push(new THREE.CylinderGeometry(0.24, 0.32, 0.40, 12).translate(5.75, APT_Y + 2.15, 9.25));
    // Living room marble hearth credenza, linear fireplace & large framed artwork
    pushBox(iWalnut, 6.26, APT_Y + 0.38, 13.8, 0.72, 0.76, 4.2);
    pushBox(iMarble, 6.26, APT_Y + 0.79, 13.8, 0.76, 0.06, 4.26);
    pushBox(iSteel,  6.26, APT_Y + 0.84, 13.8, 0.34, 0.06, 1.85);
    pushBox(iFire,   6.26, APT_Y + 0.92, 13.8, 0.14, 0.16, 1.55);
    iLamp.push(new THREE.SphereGeometry(0.20, 10, 8).translate(6.24, APT_Y + 1.06, 15.4));
    pushBox(iWalnut, 6.62, APT_Y + 2.08, 13.8, 0.08, 1.75, 2.55);
    const artMesh2 = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.58).rotateY(-Math.PI / 2), art2M);
    artMesh2.position.set(6.57, APT_Y + 2.08, 13.8);
    add(artMesh2, 0, aptGrp);
    for (const [cx, cz, cy] of [[1.4, 11.4, 5.2], [2.4, 12.1, 4.7], [3.3, 11.6, 5.5], [2.1, 12.9, 5.1], [2.8, 12.6, 4.4]]) {
      iBronze.push(new THREE.CylinderGeometry(0.012, 0.012, APT_H - cy, 6).translate(cx, APT_Y + (APT_H + cy) * 0.5, cz));
      iLamp.push(new THREE.SphereGeometry(0.22, 10, 8).translate(cx, APT_Y + cy, cz));
    }

    // 3. Open Chef's Kitchen with Waterfall Marble Island & Formal Panoramic Dining
    pushBox(iWalnut, -11.95, APT_Y + 0.48, 6.8, 0.90, 0.96, 6.6);
    pushBox(iMarble, -11.95, APT_Y + 1.00, 6.8, 0.96, 0.08, 6.7);
    pushBox(iMarble, -12.32, APT_Y + 1.60, 6.8, 0.10, 1.15, 6.6);
    pushBox(iWalnut, -12.02, APT_Y + 2.65, 6.8, 0.72, 1.20, 6.6);
    pushBox(iLamp,   -11.92, APT_Y + 2.02, 6.8, 0.08, 0.06, 6.2);
    pushBox(iWalnut, -8.8, APT_Y + 1.65, 3.45, 5.4, 3.3, 0.85);
    pushBox(iSteel,  -9.6, APT_Y + 1.55, 3.90, 1.5, 2.2, 0.06);
    pushBox(iSteel,  -7.2, APT_Y + 1.45, 3.90, 0.95, 1.35, 0.06);
    pushBox(iWalnut, -8.2, APT_Y + 0.48, 7.2, 1.24, 0.96, 4.4);
    pushBox(iMarble, -8.2, APT_Y + 1.00, 7.2, 1.52, 0.10, 4.65);
    pushBox(iMarble, -8.2, APT_Y + 0.50, 4.92, 1.52, 1.00, 0.10);
    pushBox(iMarble, -8.2, APT_Y + 0.50, 9.48, 1.52, 1.00, 0.10);
    for (const sz of [5.6, 6.65, 7.75, 8.8]) {
      iBronze.push(new THREE.CylinderGeometry(0.035, 0.05, 0.68, 8).translate(-7.05, APT_Y + 0.34, sz));
      iLeather.push(new THREE.CylinderGeometry(0.22, 0.21, 0.09, 12).translate(-7.05, APT_Y + 0.71, sz));
    }
    for (const pz of [5.8, 7.2, 8.6]) {
      iBronze.push(new THREE.CylinderGeometry(0.014, 0.014, 1.25, 6).translate(-8.2, APT_Y + 2.88, pz));
      iLamp.push(new THREE.SphereGeometry(0.17, 10, 8).translate(-8.2, APT_Y + 2.22, pz));
    }
    pushBox(iRug,    -8.2, APT_Y + 0.035, 13.6, 5.2, 0.03, 3.4);
    pushBox(iWalnut, -8.2, APT_Y + 0.37, 13.6, 2.7, 0.70, 0.85);
    pushBox(iMarble, -8.2, APT_Y + 0.76, 13.6, 3.4, 0.09, 1.36);
    iMarble.push(new THREE.CylinderGeometry(0.14, 0.10, 0.28, 10).translate(-8.2, APT_Y + 0.94, 13.6));
    iLeaf.push(new THREE.DodecahedronGeometry(0.26, 0).translate(-8.2, APT_Y + 1.22, 13.6));
    for (const dx of [-9.25, -8.2, -7.15]) for (const sgn of [-1, 1]) {
      const cz = 13.6 + sgn * 0.96;
      pushBox(iWalnut, dx, APT_Y + 0.24, cz, 0.46, 0.44, 0.46);
      pushBox(iLinen,  dx, APT_Y + 0.48, cz, 0.48, 0.08, 0.46);
      pushBox(iLinen,  dx, APT_Y + 0.74, cz + sgn * 0.20, 0.48, 0.48, 0.08);
    }
    for (const sgn of [-1, 1]) {
      const cx = -8.2 + sgn * 2.02;
      pushBox(iWalnut, cx, APT_Y + 0.24, 13.6, 0.46, 0.44, 0.46);
      pushBox(iLinen,  cx, APT_Y + 0.48, 13.6, 0.46, 0.08, 0.48);
      pushBox(iLinen,  cx + sgn * 0.20, APT_Y + 0.74, 13.6, 0.08, 0.48, 0.48);
    }
    pushBox(iBronze, -8.2, APT_Y + 3.05, 13.6, 2.4, 0.06, 0.10);
    pushBox(iLamp,   -8.2, APT_Y + 2.98, 13.6, 2.3, 0.06, 0.08);
    iBronze.push(new THREE.CylinderGeometry(0.012, 0.012, 3.85, 6).translate(-9.1, APT_Y + 5.0, 13.6));
    iBronze.push(new THREE.CylinderGeometry(0.012, 0.012, 3.85, 6).translate(-7.3, APT_Y + 5.0, 13.6));

    // 4. Master Bedroom Suite (x=6.8..12.5, z=8.2..17.0)
    pushBox(iRug,    9.8, APT_Y + 0.035, 11.4, 4.3, 0.03, 4.0);
    pushBox(iWalnut, 9.8, APT_Y + 0.16, 10.6, 2.36, 0.28, 2.42);
    pushBox(iWalnut, 9.8, APT_Y + 0.88, 9.32, 3.85, 1.35, 0.18);
    pushBox(iLinen,  9.8, APT_Y + 0.46, 10.65, 2.18, 0.34, 2.24);
    pushBox(iSage,   9.8, APT_Y + 0.64, 11.35, 2.20, 0.06, 0.82);
    pushBox(iLinen,  9.22, APT_Y + 0.74, 9.72, 0.82, 0.24, 0.42);
    pushBox(iLinen, 10.38, APT_Y + 0.74, 9.72, 0.82, 0.24, 0.42);
    pushBox(iLeather, 9.8, APT_Y + 0.72, 10.02, 0.72, 0.22, 0.18);
    for (const nx of [8.15, 11.45]) {
      pushBox(iWalnut, nx, APT_Y + 0.44, 9.72, 0.62, 0.22, 0.52);
      iLamp.push(new THREE.SphereGeometry(0.15, 10, 8).translate(nx, APT_Y + 0.72, 9.72));
    }
    pushBox(iWalnut, 9.8, APT_Y + 0.20, 12.65, 1.75, 0.32, 0.52);
    pushBox(iLinen,  9.8, APT_Y + 0.42, 12.65, 1.78, 0.14, 0.54);
    pushBox(iWalnut, 12.08, APT_Y + 1.65, 9.6, 0.76, 3.3, 2.3);
    pushBox(iWalnut, 9.8, APT_Y + 2.18, 8.42, 2.1, 1.35, 0.08);
    const artMesh3 = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.20), art3M);
    artMesh3.position.set(9.8, APT_Y + 2.18, 8.48);
    add(artMesh3, 0, aptGrp);

    // 5. Study / Home Office Corner (x=5.0..12.5, z=3.0..8.2)
    pushBox(iRug,    9.2, APT_Y + 0.035, 5.6, 4.4, 0.03, 3.2);
    pushBox(iWalnut, 9.3, APT_Y + 0.74, 5.4, 2.25, 0.08, 0.92); // Executive walnut desk
    pushBox(iSteel,  8.35, APT_Y + 0.37, 5.4, 0.08, 0.72, 0.76);
    pushBox(iSteel, 10.25, APT_Y + 0.37, 5.4, 0.08, 0.72, 0.76);
    pushBox(iSteel,  9.3, APT_Y + 1.06, 5.18, 0.94, 0.46, 0.05); // Ultrawide monitor frame
    pushBox(iScreen, 9.3, APT_Y + 1.06, 5.22, 0.88, 0.40, 0.03); // Soft monitor glow
    pushBox(iSteel,  9.3, APT_Y + 0.84, 5.16, 0.10, 0.16, 0.14);
    iBronze.push(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 10).translate(10.12, APT_Y + 0.80, 5.20));
    iBronze.push(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6).translate(10.12, APT_Y + 1.02, 5.20));
    iLamp.push(new THREE.CylinderGeometry(0.10, 0.14, 0.16, 10).translate(10.12, APT_Y + 1.24, 5.25));
    // Leather desk chair
    pushBox(iSteel,   9.3, APT_Y + 0.22, 6.22, 0.56, 0.44, 0.56);
    pushBox(iLeather, 9.3, APT_Y + 0.48, 6.22, 0.62, 0.10, 0.58);
    pushBox(iLeather, 9.3, APT_Y + 0.88, 6.48, 0.60, 0.72, 0.10);
    // Floor-to-ceiling walnut architectural bookcase on east study wall + books
    pushBox(iWalnut, 12.16, APT_Y + 1.68, 5.5, 0.46, 3.3, 4.0);
    for (let sy = 0.5; sy <= 2.9; sy += 0.6) pushBox(iWalnut, 12.02, APT_Y + sy, 5.5, 0.42, 0.06, 3.85);
    for (const [bz, sy, wB, arr] of [[4.3, 1.26, 0.65, iSage], [5.4, 1.26, 0.72, iLeather], [6.4, 1.86, 0.60, iLinen], [4.8, 1.86, 0.80, iMarble], [5.8, 2.46, 0.70, iSage]]) {
      pushBox(arr, 12.02, APT_Y + sy, bz, 0.24, 0.28, wB);
    }
    pushBox(iWalnut, 8.6, APT_Y + 1.85, 3.16, 1.65, 1.15, 0.08);
    const artMesh4 = new THREE.Mesh(new THREE.PlaneGeometry(1.50, 1.00), art1M);
    artMesh4.position.set(8.6, APT_Y + 1.85, 3.22);
    add(artMesh4, 0, aptGrp);

    // 6. Terrace Outdoor Lounge, Sun Loungers & Lush Potted Plants (indoor + terrace)
    pushBox(iWalnut, -8.4, APT_Y + 0.20, 21.0, 2.6, 0.36, 1.05);
    pushBox(iLinen,  -8.4, APT_Y + 0.46, 21.0, 2.5, 0.24, 0.98);
    pushBox(iLinen,  -8.4, APT_Y + 0.76, 20.55, 2.5, 0.44, 0.20);
    pushBox(iWalnut, -8.4, APT_Y + 0.22, 22.8, 1.4, 0.36, 0.85);
    pushBox(iMarble, -8.4, APT_Y + 0.43, 22.8, 1.46, 0.06, 0.90);
    for (const lx of [8.0, 9.6]) {
      pushBox(iWalnut, lx, APT_Y + 0.18, 21.6, 0.84, 0.22, 2.1);
      pushBox(iLinen,  lx, APT_Y + 0.34, 21.6, 0.78, 0.14, 2.0);
      pushBox(iLinen,  lx, APT_Y + 0.56, 20.78, 0.78, 0.36, 0.44);
    }
    for (const [px, pz, s] of [
      [-11.4, 15.6, 1.35], [5.8, 16.0, 1.15], [11.5, 15.8, 1.15], [5.6, 4.2, 1.0],
      [-11.2, 23.6, 1.45], [-6.2, 23.8, 1.15], [6.2, 23.8, 1.15], [11.2, 23.6, 1.45], [11.2, 18.4, 1.2],
    ]) {
      iPlaster.push(new THREE.CylinderGeometry(0.36 * s, 0.28 * s, 0.62 * s, 10).translate(px, APT_Y + 0.31 * s, pz));
      iWalnut.push(new THREE.CylinderGeometry(0.045 * s, 0.06 * s, 0.95 * s, 6).translate(px, APT_Y + 0.92 * s, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.62 * s, 0).translate(px, APT_Y + 1.55 * s, pz));
      iLeaf.push(new THREE.DodecahedronGeometry(0.44 * s, 0).translate(px + 0.26 * s, APT_Y + 1.98 * s, pz - 0.14 * s));
    }

    add(new THREE.Mesh(safeMerge(iPlaster), plasterM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iWalnut), walnutM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iMarble), marbleM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLinen), linenM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLeather), leatherM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iSage), sageM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iRug), rugM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iBronze), bronzeM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iSteel), darkSteelM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLeaf), leafM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iLamp), aptLampM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iFire), aptFireM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iScreen), aptScreenM), 0, aptGrp);
    add(new THREE.Mesh(safeMerge(iGlass), aptGlassM), 1, aptGrp);
    add(new THREE.Mesh(safeMerge(iWalkGlass), walkGlassM), 1, aptGrp);

    // Warm interior lights (automatically culled when interiorGroup is hidden at distance)
    for (const [lx, ly, lz, dist] of [[1.8, APT_Y + 4.8, 12.2, 26], [-8.2, APT_Y + 3.0, 10.5, 22], [9.5, APT_Y + 2.8, 10.2, 18]]) {
      const pl = new THREE.PointLight(0xffd9a0, 1.2, dist, 1.35);
      pl.position.set(lx, ly, lz);
      aptGrp.add(pl);
      aptLights.push(pl);
    }
    lobbyLight = new THREE.PointLight(0xffdfb0, 1.2, 24, 1.4);
    lobbyLight.position.set(0, 6.5, 3.2);
    aptGrp.add(lobbyLight);

    // Collision walls: Ground Lobby + Tower Shaft + Owner's Apartment & Terrace + Major Furniture
    tWall(-12.6, -8.4,  12.6, -8.4, -1, 186);
    tWall(-12.6, -8.4, -12.6,  7.6, -1, 186);
    tWall( 12.6, -8.4,  12.6,  7.6, -1, 186);
    tWall(-12.6,  7.6,  -3.6,  7.6, -1, 152);
    tWall(  3.6,  7.6,  12.6,  7.6, -1, 152);
    tWall(-10.2, -1.6,  10.2, -1.6, -1, LOBBY_H);
    tWall(-10.2, -1.6, -10.2,  7.6, -1, LOBBY_H);
    tWall( 10.2, -1.6,  10.2,  7.6, -1, LOBBY_H);
    tBoxWall(-6.4, 2.6, 1.9, 0.55, -1, 2.5); // Lobby concierge desk

    const ay0 = APT_Y - 1, ay1 = APT_Y + APT_H;
    tWall(-APT_HW, APT_Z0,  APT_HW, APT_Z0, ay0, ay1);
    tWall(-APT_HW, APT_Z0, -APT_HW, APT_Z1, ay0, ay1);
    tWall( APT_HW, APT_Z0,  APT_HW, APT_Z1, ay0, ay1);
    for (const [gx0, gx1] of [[-12.5, -8.6], [-5.8, -2.2], [1.8, 8.4], [10.8, 12.5]]) tWall(gx0, APT_Z1, gx1, APT_Z1, ay0, ay1);
    tWall( 6.8, 10.6,  6.8, 17.0, ay0, ay1); // Bedroom/Living partition (doorway z=8.2..10.6)
    tWall( 6.8,  8.2, 12.5,  8.2, ay0, ay1); // Bedroom/Study partition
    tWall(-4.0,  3.0, -4.0,  5.6, ay0, ay1);
    tWall( 4.0,  3.0,  4.0,  5.6, ay0, ay1);
    tWall(-TER_HW, APT_Z1, -TER_HW, TER_Z1, ay0, ay1);
    tWall( TER_HW, APT_Z1,  TER_HW, TER_Z1, ay0, ay1);
    tWall(-TER_HW, TER_Z1, -BAY_HW, TER_Z1, ay0, ay1);
    tWall( BAY_HW, TER_Z1,  TER_HW, TER_Z1, ay0, ay1);
    tWall(-BAY_HW, TER_Z1, -BAY_HW, BAY_Z1, ay0, ay1);
    tWall( BAY_HW, TER_Z1,  BAY_HW, BAY_Z1, ay0, ay1);
    tWall(-BAY_HW, BAY_Z1,  BAY_HW, BAY_Z1, ay0, ay1);
    // Walkable interior furniture collision (generous >=1.6 m clearances everywhere, spawn (0,12) wide open)
    tBoxWall(-8.2,  7.2, 0.85, 2.35, ay0, APT_Y + 2.2); // Kitchen island
    tBoxWall(-8.2, 13.6, 1.75, 0.72, ay0, APT_Y + 2.2); // Dining table
    tBoxWall( 2.6,  9.4, 2.55, 0.62, ay0, APT_Y + 2.2); // Sectional sofa
    tBoxWall( 2.4, 12.3, 1.18, 0.65, ay0, APT_Y + 2.2); // Coffee table
    tBoxWall( 9.8, 10.6, 1.22, 1.25, ay0, APT_Y + 2.2); // King bed
    tBoxWall( 9.3,  5.4, 1.15, 0.48, ay0, APT_Y + 2.2); // Study desk

    // Walkable SURFs: Ground Lobby + Owner's Apartment + Terrace + Glass-Floor Sky Bay
    C.wellSurfs.push((u, v) => {
      const rx = u - tu, ry = v - tv;
      const lx = rx * tf1[0] + ry * tf1[1], lz = rx * tf2[0] + ry * tf2[1];
      if (lz >= -1.6 && lz <= 8.2 && Math.abs(lx) <= 10.3) return 0.06;
      return null;
    });
    C.wellSurfs.push((u, v) => {
      const rx = u - tu, ry = v - tv;
      const lx = rx * tf1[0] + ry * tf1[1], lz = rx * tf2[0] + ry * tf2[1];
      if (lz >= APT_Z0 - 0.1 && lz <= APT_Z1 + 0.2 && Math.abs(lx) <= APT_HW) return APT_Y + 0.04;
      if (lz >= APT_Z1 - 0.2 && lz <= TER_Z1 + 0.2 && Math.abs(lx) <= TER_HW) return APT_Y + 0.04;
      if (lz >= TER_Z1 - 0.2 && lz <= BAY_Z1 + 0.1 && Math.abs(lx) <= BAY_HW) return APT_Y + 0.04;
      return null;
    });

    const [lobU, lobV] = tUV(0, 11.5);
    landmarks.push({ name: "Sky Well", u: WELL.c[0], v: WELL.c[1] });
    landmarks.push({ name: "Skywell Residences", u: lobU, v: lobV });
  }
>>>>>>> REPLACE

<<<<<<< SEARCH
  // 9. INTERACTIVE ELEVATOR TELEPORT (LOBBY <-> 162 m VIEWING APARTMENT)
  const [doorBotU, doorBotV] = tUV(0, 0.4), [doorBotX, doorBotZ] = toXZ(doorBotU, doorBotV);
  const [doorTopU, doorTopV] = tUV(0, 3.6), [doorTopX, doorTopZ] = toXZ(doorTopU, doorTopV);
  const [spawnBotU, spawnBotV] = tUV(0, 3.2), [spawnBotX, spawnBotZ] = toXZ(spawnBotU, spawnBotV);
  const [spawnTopU, spawnTopV] = tUV(0, 6.0), [spawnTopX, spawnTopZ] = toXZ(spawnTopU, spawnTopV);
=======
  // 9. INTERACTIVE ELEVATOR TELEPORT (GROUND LOBBY <-> FLOOR 42 LUXURY RESIDENCE)
  const [doorBotU, doorBotV] = tUV(0, -0.1), [doorBotX, doorBotZ] = toXZ(doorBotU, doorBotV);
  const [doorTopU, doorTopV] = tUV(0, 4.3),  [doorTopX, doorTopZ] = toXZ(doorTopU, doorTopV);
  const [spawnBotU, spawnBotV] = tUV(0, 2.8), [spawnBotX, spawnBotZ] = toXZ(spawnBotU, spawnBotV);
  const [spawnTopU, spawnTopV] = tUV(0, 6.2), [spawnTopX, spawnTopZ] = toXZ(spawnTopU, spawnTopV);
>>>>>>> REPLACE

<<<<<<< SEARCH
      // Distance LOD for fine shaft & apartment interior detail
      detailGroup.visible = dWell < 1150 && cityDist < C.R + 1800;
      interiorGroup.visible = dTower < 480 && cityDist < C.R + 1400;

      // Waterfall scroll & cable lifts
      C.fallTex.offset.y = (t * 0.42) % 1;
      for (const l of lifts) l.cab.position.y = l.low + (l.top - l.low) * (0.5 - 0.5 * Math.cos(t * l.sp * Math.PI * 2 + l.ph));

      // Night lighting warmth
      const warm = 0.55 + nightK * 1.45;
      warmGlowM.color.setRGB(1.0, 0.84, 0.58).multiplyScalar(warm);
      trimGlowM.color.setRGB(1.0, 0.80, 0.50).multiplyScalar(0.45 + nightK * 1.45);
      porchGlowM.color.setRGB(1.0, 0.78, 0.48).multiplyScalar(0.35 + nightK * 1.65);
      liftCabM.color.setRGB(1.0, 0.92, 0.74).multiplyScalar(0.7 + nightK * 1.1);
      aptLampM.color.setRGB(1.0, 0.87, 0.65).multiplyScalar(0.7 + nightK * 1.1);
=======
      // Distance LOD for fine shaft, cluster balcony & apartment interior detail
      detailGroup.visible = dWell < 1150 && cityDist < C.R + 1800;
      clusterDetailGroup.visible = dTower < 620 && cityDist < C.R + 1500;
      interiorGroup.visible = dTower < 460 && cityDist < C.R + 1300;

      // Waterfall scroll & cable lifts
      C.fallTex.offset.y = (t * 0.42) % 1;
      for (const l of lifts) l.cab.position.y = l.low + (l.top - l.low) * (0.5 - 0.5 * Math.cos(t * l.sp * Math.PI * 2 + l.ph));

      // Night lighting warmth & interior residential ambiance
      const warm = 0.55 + nightK * 1.45;
      warmGlowM.color.setRGB(1.0, 0.84, 0.58).multiplyScalar(warm);
      trimGlowM.color.setRGB(1.0, 0.80, 0.50).multiplyScalar(0.45 + nightK * 1.45);
      porchGlowM.color.setRGB(1.0, 0.78, 0.48).multiplyScalar(0.35 + nightK * 1.65);
      liftCabM.color.setRGB(1.0, 0.92, 0.74).multiplyScalar(0.7 + nightK * 1.1);
      aptLampM.color.setRGB(1.0, 0.88, 0.66).multiplyScalar(0.65 + nightK * 1.15);
      aptBalcGlowM.color.setRGB(1.0, 0.82, 0.54).multiplyScalar(0.30 + nightK * 1.65);
      aptFireM.color.setRGB(1.0, 0.56 + Math.sin(t * 7.3) * 0.06, 0.24).multiplyScalar(0.75 + nightK * 0.85);
      const aptInt = 0.35 + nightK * 2.25;
      for (const pl of aptLights) pl.intensity = aptInt;
      if (lobbyLight) lobbyLight.intensity = 0.45 + nightK * 2.0;
>>>>>>> REPLACE

<<<<<<< SEARCH
          el.textContent = elevZone === "lobby"
            ? "[E] Elevator → Well Tower Sky Apartment (162 m)"
            : "[E] Elevator → Return to Sky Well Lobby";
=======
          el.textContent = elevZone === "lobby"
            ? "[E] Elevator → Floor 42 Residence (152 m)"
            : "[E] Elevator → Return to Ground Lobby";
>>>>>>> REPLACE

Summary of Round 14 changes (`33w-skywell.js`):
1. **Grounded Luxury Residential Cluster**: Replaced the lone spire/mega-strut Well Tower with *The Skywell Residences* — a pale limestone, warm timber, dark bronze, and panoramic glass high-rise with a landscaped rooftop sky-garden, flanked by **6 neighbouring luxury residential towers** along the rim and inland courtyard (44 m to 79 m away) in the same architectural palette so the district reads as a cohesive upscale residential cluster.
2. **Lived-In Apartments & Neighbour Balconies**: Built a single shared 3D interior-mapping (parallax) facade shader (`resFacadeMat`) across all 7 towers showing lit/unlit rooms, ceiling fixtures, warm/cool lighting variation, rugs, wall art, sofas, plants, curtains/blinds, and occasional subtly moving silhouettes behind the glass — paired with staggered timber-soffit glass balconies, instanced planters, patio tables/chairs, warm sconces, and neighbouring residents visible on nearby balconies from the owner's terrace.
3. **Owner's ~330 m² Double-Height Luxury Residence (Floor 42, 152 m)**: Expanded and redesigned the walkable residence (`25 m × 14 m` interior + `24.4 m × 8 m` teak terrace + `10.8 m × 11 m` glass-floor sky bay extending 4 m past the sheer canyon edge) featuring a 7 m double-height living room with mezzanine overlook, L-sectional sofa, armchairs, travertine coffee table, linear fireplace hearth, cascading chandelier, open chef's kitchen with waterfall marble island & barstools, 8-seat panoramic dining area, master bedroom suite, study/home office with desk/monitor/bookcase, 4 framed artworks, rugs, warm lamps, lush plants, full walkable surfaces & collision, warm night point lights / bright airy daylight feel, and a proper furnished ground lobby with concierge desk, lounge, trees, and 3-bay elevator bank (`[E]` teleport preserved, `tower = { u, v, y, a }` kept consistent so spawn lands unobstructed at `(0, 12)` in the living room).
4. **Performance & LOD**: Merged all 7 towers into 7 shared structural meshes, instanced all balcony props into `clusterDetailGroup` (620 m LOD), and kept detailed interior meshes & point lights in `interiorGroup` (460 m LOD), all using `farLayer + kU`.

END OF ROUND 14