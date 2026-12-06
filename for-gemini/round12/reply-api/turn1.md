FILE: 33d-dome.js (NEW)
```js
// ---------- Sky City Simplified Iron & Clear-Glass Dome ----------
// Unobtrusive architectural hemisphere: continuous dark-iron base ring beam with
// arched Gate Portal, two heavy flanged horizontal iron bands (35% & 70% height)
// with near-LOD riveted splice plates and underside gussets, a 250 m diameter iron
// crown oculus ring with pulsing red aviation beacons, 10 slim meridian iron ribs
// (3D near, energy-conserving AA shader lines at distance), soft warm night band/crown
// lights, and a crystal-clear fresnel/glint glass shell.

function buildSkyDome(opts) {
  const { C, add, farLayer, kU, cityU, toXZ, D, P } = opts;
  const R_GLASS = C.R - 1.5; // 1498.5 m — clear glazing hemisphere
  const RIB_COUNT = 10;
  const gateAz = Math.atan2(D.y, D.x);

  const Z1 = new THREE.Vector3(0, 0, 1);
  const Y1 = new THREE.Vector3(0, 1, 0);

  // Dark painted iron palette (#3a4048-ish matte steel with subtle flange/soffit contrast)
  const IRON_MAIN = 0x3a4048;
  const IRON_DARK = 0x2f353d;
  const IRON_FLANGE = 0x454c56;
  const IRON_PLINTH = 0x2b3038;
  const IRON_LIGHT_TRIM = 0x32373f;

  // Helper: normalize any geometry to non-indexed { position, normal, color, aLight }
  const toSteelPart = (geo, hex, light = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) {
      if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const col = new THREE.Color(hex);
    const ca = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      ca[i * 3] = col.r;
      ca[i * 3 + 1] = col.g;
      ca[i * 3 + 2] = col.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(ca, 3));
    g.setAttribute("aLight", new THREE.BufferAttribute(new Float32Array(n).fill(light), 1));
    return g;
  };

  // Helper: oriented rectangular steel strut from A to B
  const strutBox = (ax, ay, az, bx, by, bz, wx, wy, hex, light = 0) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return null;
    const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
    const q = new THREE.Quaternion();
    if (dir.z < -0.9999) q.setFromAxisAngle(Y1, Math.PI);
    else q.setFromUnitVectors(Z1, dir);
    const g = new THREE.BoxGeometry(wx, wy, len);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5),
      q,
      new THREE.Vector3(1, 1, 1)
    );
    g.applyMatrix4(m);
    return toSteelPart(g, hex, light);
  };

  // Helper: sweep a CCW 2D profile [(r, y), ...] around Y with crisp profile creases
  // and smooth circumferential normals. edgeHex can be a single hex or per-edge hex array.
  const sweepRingSmooth = (profile, segs, theta0, theta1, edgeHex, light = 0, closedCaps = false) => {
    const pos = [];
    const nrm = [];
    const col = [];
    const nP = profile.length;
    const tmpC = new THREE.Color();
    const edgeColors = [];
    for (let j = 0; j < nP; j++) {
      const hx = Array.isArray(edgeHex) ? edgeHex[j % edgeHex.length] : edgeHex;
      tmpC.setHex(hx);
      edgeColors.push([tmpC.r, tmpC.g, tmpC.b]);
    }

    const pushV = (p, n, c) => {
      pos.push(p[0], p[1], p[2]);
      nrm.push(n[0], n[1], n[2]);
      col.push(c[0], c[1], c[2]);
    };

    for (let i = 0; i < segs; i++) {
      const t0 = theta0 + ((theta1 - theta0) * i) / segs;
      const t1 = theta0 + ((theta1 - theta0) * (i + 1)) / segs;
      const c0 = Math.cos(t0), s0 = Math.sin(t0);
      const c1 = Math.cos(t1), s1 = Math.sin(t1);
      for (let j = 0; j < nP; j++) {
        const [r0, y0] = profile[j];
        const [r1, y1] = profile[(j + 1) % nP];
        const dr = r1 - r0, dy = y1 - y0;
        const l = Math.hypot(dr, dy) || 1;
        const nr = dy / l, ny = -dr / l;
        const a = [c0 * r0, y0, s0 * r0];
        const b = [c0 * r1, y1, s0 * r1];
        const c = [c1 * r0, y0, s1 * r0];
        const d = [c1 * r1, y1, s1 * r1];
        const n0 = [c0 * nr, ny, s0 * nr];
        const n1 = [c1 * nr, ny, s1 * nr];
        const ec = edgeColors[j];
        pushV(a, n0, ec); pushV(b, n0, ec); pushV(c, n1, ec);
        pushV(b, n0, ec); pushV(d, n1, ec); pushV(c, n1, ec);
      }
    }

    if (closedCaps && nP >= 3) {
      const capCol = edgeColors[0];
      for (const [th, flip] of [[theta0, true], [theta1, false]]) {
        const ct = Math.cos(th), st = Math.sin(th);
        const capN = flip ? [st, 0, -ct] : [-st, 0, ct];
        const p0 = [ct * profile[0][0], profile[0][1], st * profile[0][0]];
        for (let j = 1; j + 1 < nP; j++) {
          const p1 = [ct * profile[j][0], profile[j][1], st * profile[j][0]];
          const p2 = [ct * profile[j + 1][0], profile[j + 1][1], st * profile[j + 1][0]];
          if (flip) {
            pushV(p0, capN, capCol); pushV(p2, capN, capCol); pushV(p1, capN, capCol);
          } else {
            pushV(p0, capN, capCol); pushV(p1, capN, capCol); pushV(p2, capN, capCol);
          }
        }
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("aLight", new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(light), 1));
    return g;
  };

  // ---------- 1. Shared Painted Dark-Iron Material (Matte + Subtle Sheen + Night Cove Lights) ----------
  const steelMat = farLayer(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.58,
      metalness: 0.42,
      envMapIntensity: 0.85,
    }),
    "cityDomeSteel",
    kU
  );
  {
    const prev = steelMat.onBeforeCompile;
    steelMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.vertexShader = sh.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float aLight;\nvarying float vLight;\nvarying float vElev;"
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 dLocalP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vec3 dLocalP = transformed;
          #endif
          vElev = clamp(dLocalP.y / 1500.0, 0.0, 1.0);
          vLight = aLight;`
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vLight;\nvarying float vElev;\nuniform float uNight;"
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          float baseBounce = (1.0 - smoothstep(0.0, 0.36, vElev)) * uNight * 0.14;
          float bandBounce = smoothstep(0.25, 0.95, vElev) * uNight * 0.045;
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.52) * (baseBounce + bandBounce);
          if (vLight > 0.5) {
            totalEmissiveRadiance += vec3(1.0, 0.86, 0.62) * (uNight * 1.15);
          }`
        );
    };
    steelMat.customProgramCacheKey = () => "cityDomeSteel2";
  }

  // ---------- 2. Static Dark-Iron Megastructure (Base Ring, Gate Portal, 2 Iron Bands, Crown Ring) ----------
  const staticParts = [];
  const lightPositions = []; // Soft warm night lights on bands, crown ring & gate arch

  // 2a. Continuous Base Ring Beam (interrupted cleanly at the Gate Portal opening)
  {
    const gapHalf = Math.atan2(19.5, R_GLASS);
    const ringProfile = [
      [1494.2, -2.5],
      [1502.8, -3.8],
      [1502.8, 8.8],
      [1499.8, 10.6],
      [1499.6, 4.5], // Exterior wall of glazing pocket (glass sits at 1498.5)
      [1497.4, 4.5], // Interior wall of glazing pocket
      [1497.4, 11.4],
      [1494.8, 10.2],
      [1494.2, 3.2],
    ];
    const ringCols = [
      IRON_PLINTH, IRON_MAIN, IRON_FLANGE, IRON_DARK, IRON_DARK,
      IRON_DARK, IRON_FLANGE, IRON_MAIN, IRON_DARK,
    ];
    staticParts.push(
      sweepRingSmooth(ringProfile, 160, gateAz + gapHalf, gateAz + Math.PI * 2 - gapHalf, ringCols, 0, true)
    );

    // Subtle recessed perimeter uplight trim along inner ring beam cornice
    const trimProfile = [
      [1494.0, 2.55],
      [1494.3, 2.55],
      [1494.3, 3.05],
      [1494.0, 3.05],
    ];
    staticParts.push(
      sweepRingSmooth(trimProfile, 160, gateAz + gapHalf, gateAz + Math.PI * 2 - gapHalf, IRON_LIGHT_TRIM, 1.0, false)
    );

    // 10 Base Anchor Thrust Shoes where the 10 meridian ribs meet the base ring beam
    for (let i = 0; i < RIB_COUNT; i++) {
      const th = gateAz + ((i + 0.5) * Math.PI * 2) / RIB_COUNT;
      const q = new THREE.Quaternion().setFromAxisAngle(Y1, -th);
      const bx = Math.cos(th) * (R_GLASS - 4.2);
      const bz = Math.sin(th) * (R_GLASS - 4.2);
      const shoe = mergeGeometries([
        toSteelPart(new THREE.BoxGeometry(10.0, 12.5, 7.6).translate(0, 5.2, 0), IRON_MAIN),
        toSteelPart(new THREE.BoxGeometry(12.6, 4.4, 9.8).translate(0, 1.4, 0), IRON_PLINTH),
        toSteelPart(new THREE.BoxGeometry(6.8, 4.2, 5.0).translate(-0.8, 12.4, 0), IRON_FLANGE),
      ]);
      shoe.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(bx, 0, bz), q, new THREE.Vector3(1, 1, 1)));
      staticParts.push(shoe);
    }
  }

  // 2b. Heavy Arched Gate Portal (dark iron, matching uDoor cutout in glass)
  {
    const toPortalWorld = (g) => {
      const pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const u = pa.getX(i), y = pa.getY(i), v = pa.getZ(i);
        pa.setXYZ(i, D.x * u + P.x * v, y, D.y * u + P.y * v);
      }
      g.computeVertexNormals();
      return g;
    };
    const pBox = (u0, u1, y0, y1, v0, v1, hex, light = 0) => {
      const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0).translate(
        (u0 + u1) * 0.5,
        (y0 + y1) * 0.5,
        (v0 + v1) * 0.5
      );
      return toSteelPart(toPortalWorld(g), hex, light);
    };
    const uIn = 1495.3, uOut = 1502.2;
    for (const sgn of [-1, 1]) {
      const vA = sgn * 19.2, vB = sgn * 25.0;
      staticParts.push(pBox(uIn, uOut, -3, 28.5, Math.min(vA, vB), Math.max(vA, vB), IRON_MAIN));
      staticParts.push(pBox(uIn - 0.8, uOut + 1.4, -3, 12.0, Math.min(vA, sgn * 27.5), Math.max(vA, sgn * 27.5), IRON_PLINTH));
      staticParts.push(
        pBox(uIn + 2.5, uIn + 3.2, 4.0, 27.5, sgn * 19.05 - 0.15, sgn * 19.05 + 0.15, IRON_LIGHT_TRIM, 1.0)
      );
    }

    const ARCH_SEGS = 20;
    const archPts = [];
    for (let i = 0; i <= ARCH_SEGS; i++) {
      const t = (i / ARCH_SEGS) * Math.PI;
      const c = Math.cos(t), s = Math.sin(t);
      const vi = 19.2 * c, yi = 28.0 + 16.0 * s;
      const vo = 24.8 * c, yo = 28.0 + 21.6 * s;
      const uC = Math.sqrt(R_GLASS * R_GLASS - vi * vi);
      archPts.push({ vi, yi, vo, yo, u0: uC - 3.2, u1: uC + 3.8 });
    }
    const aPos = [];
    const pushQuad = (a, b, c, d) => aPos.push(...a, ...b, ...c, ...b, ...d, ...c);
    const pw = (u, y, v) => [D.x * u + P.x * v, y, D.y * u + P.y * v];
    for (let i = 0; i < ARCH_SEGS; i++) {
      const A = archPts[i], B = archPts[i + 1];
      const A_i0 = pw(A.u0, A.yi, A.vi), A_i1 = pw(A.u1, A.yi, A.vi);
      const A_o0 = pw(A.u0, A.yo, A.vo), A_o1 = pw(A.u1, A.yo, A.vo);
      const B_i0 = pw(B.u0, B.yi, B.vi), B_i1 = pw(B.u1, B.yi, B.vi);
      const B_o0 = pw(B.u0, B.yo, B.vo), B_o1 = pw(B.u1, B.yo, B.vo);
      pushQuad(A_i0, B_i0, A_i1, B_i1);
      pushQuad(A_o1, B_o1, A_o0, B_o0);
      pushQuad(A_i0, A_o0, B_i0, B_o0);
      pushQuad(A_o1, A_i1, B_o1, B_i1);

      if (i % 2 === 1) {
        const vm = (A.vi + B.vi) * 0.5, ym = (A.yi + B.yi) * 0.5;
        const vom = (A.vo + B.vo) * 0.5, yom = (A.yo + B.yo) * 0.5;
        const um = (A.u0 + A.u1) * 0.5;
        const [x0, z0] = toXZ(um, vm), [x1, z1] = toXZ(um, vom);
        staticParts.push(strutBox(x0, ym, z0, x1, yom, z1, 7.8, 0.85, IRON_FLANGE));
        lightPositions.push({
          pos: [D.x * (um + 0.5) + P.x * vm, ym - 0.25, D.y * (um + 0.5) + P.y * vm],
          sc: [0.7, 0.45, 0.7],
        });
      }
    }
    const archGeo = new THREE.BufferGeometry();
    archGeo.setAttribute("position", new THREE.Float32BufferAttribute(aPos, 3));
    archGeo.computeVertexNormals();
    staticParts.push(toSteelPart(archGeo, IRON_MAIN));
  }

  // 2c. Two Heavy Horizontal Iron Bands (at 35% and 70% dome height)
  // Vertical inner flanged girder + wide horizontal underside soffit + outer glass clamping band
  // so they read as heavy, real iron with visible thickness/underside from street level AND from 15 km away.
  const bandConfigs = [
    { hFrac: 0.35, yHeight: 12.6, inClear: 6.8, outDepth: 2.5, segs: 144, detailPerBay: 8, lightPerBay: 8 },
    { hFrac: 0.70, yHeight: 8.8,  inClear: 3.4, outDepth: 2.5, segs: 128, detailPerBay: 6, lightPerBay: 8 },
  ];
  const bandMeta = [];

  for (const cfg of bandConfigs) {
    const yMid = R_GLASS * cfg.hFrac;
    const yBot = yMid - cfg.yHeight * 0.5;
    const yTop = yMid + cfg.yHeight * 0.5;
    const rSurfBot = Math.sqrt(R_GLASS * R_GLASS - yBot * yBot);
    const rSurfTop = Math.sqrt(R_GLASS * R_GLASS - yTop * yTop);
    const rSurfMid = Math.sqrt(R_GLASS * R_GLASS - yMid * yMid);
    const lat = Math.asin(cfg.hFrac);
    const cL = Math.cos(lat), sL = Math.sin(lat);

    const rIn = rSurfTop - cfg.inClear;
    const rOutBot = rSurfBot + cfg.outDepth * cL;
    const yOutBot = yBot + cfg.outDepth * sL;
    const rOutTop = rSurfTop + cfg.outDepth * cL;
    const yOutTop = yTop + cfg.outDepth * sL;
    const rOutMid = rSurfMid + (cfg.outDepth + 0.55) * cL;
    const yOutMid = yMid + (cfg.outDepth + 0.55) * sL;

    // 14-point CCW flanged box-girder profile in (r, y)
    const bandProfile = [
      [rIn, yBot],                        // 0: inner bottom flange corner
      [rIn + 2.0, yBot],                  // 1: inner bottom flange lip
      [rIn + 2.2, yBot + 1.15],           // 2: underside soffit recess step
      [rSurfBot, yBot + 1.15],            // 3: wide horizontal underside soffit back to glass
      [rOutBot, yOutBot],                 // 4: outer weather-strap bottom bevel
      [rOutMid + sL * 1.4, yOutMid - cL * 1.4], // 5: outer clamping strap lower rib
      [rOutMid - sL * 1.4, yOutMid + cL * 1.4], // 6: outer clamping strap upper rib
      [rOutTop, yOutTop],                 // 7: outer weather-strap top bevel
      [rSurfTop, yTop],                   // 8: top deck meeting glass
      [rIn, yTop],                        // 9: inner top flange corner
      [rIn, yTop - 1.75],                 // 10: inner top flange face
      [rIn + 1.35, yTop - 2.0],           // 11: step into recessed inner web
      [rIn + 1.35, yBot + 2.0],           // 12: bottom of recessed inner web
      [rIn, yBot + 1.75],                 // 13: inner bottom flange top edge
    ];
    const bandCols = [
      IRON_DARK,   // 0->1 bottom lip
      IRON_DARK,   // 1->2 soffit step
      IRON_DARK,   // 2->3 horizontal soffit underside (deep shadow contrast against bright sky)
      IRON_MAIN,   // 3->4 outer bottom bevel
      IRON_FLANGE, // 4->5 outer clamping lower
      IRON_FLANGE, // 5->6 outer clamping crown
      IRON_FLANGE, // 6->7 outer clamping upper
      IRON_MAIN,   // 7->8 top bevel
      IRON_MAIN,   // 8->9 top deck
      IRON_FLANGE, // 9->10 upper inner flange
      IRON_DARK,   // 10->11 web upper step
      IRON_MAIN,   // 11->12 inner recessed web
      IRON_FLANGE, // 12->13 web lower step
      IRON_FLANGE, // 13->0 lower inner flange
    ];
    staticParts.push(sweepRingSmooth(bandProfile, cfg.segs, 0, Math.PI * 2, bandCols, 0, false));

    // Recessed warm night cove light strip tucked along underside soffit
    const coveProfile = [
      [rIn + 2.35, yBot + 0.92],
      [rIn + 3.25, yBot + 0.92],
      [rIn + 3.25, yBot + 1.22],
      [rIn + 2.35, yBot + 1.22],
    ];
    staticParts.push(sweepRingSmooth(coveProfile, cfg.segs, 0, Math.PI * 2, IRON_LIGHT_TRIM, 1.0, false));

    bandMeta.push({
      cfg, yMid, yBot, yTop, rIn, rSurfBot, rSurfTop, rSurfMid, rOutMid, yOutMid, lat, cL, sL,
    });

    // Soft warm lights along underside soffit (ground view) & outer rim (exterior night view)
    const nLights = RIB_COUNT * cfg.lightPerBay;
    const rSoffitLight = (rIn + 2.2 + rSurfBot) * 0.5;
    for (let i = 0; i < nLights; i++) {
      const th = gateAz + ((i + 0.5) / nLights) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      // Inner underside soffit light (reads clearly looking up from streets)
      lightPositions.push({
        pos: [ct * rSoffitLight, yBot + 0.65, st * rSoffitLight],
        sc: [2.1, 0.75, 2.1],
      });
      // Every other station also gets a subtle outer band rim light (reads from outside at night)
      if (i % 2 === 0) {
        lightPositions.push({
          pos: [ct * (rOutMid + 0.35), yOutMid, st * (rOutMid + 0.35)],
          sc: [1.6, 0.9, 1.6],
        });
      }
    }
  }

  // 2d. Heavy Crown Oculus Ring at Top Apex (~1/6 dome radius across = 250 m diameter; glass continues inside)
  const CROWN_R_IN = 117.5;
  const CROWN_R_OUT = 132.5;
  const CROWN_R_MID = 125.0; // 250 m diameter = R/6
  const CROWN_Y_SURF = Math.sqrt(R_GLASS * R_GLASS - CROWN_R_MID * CROWN_R_MID);
  const CROWN_Y_BOT = CROWN_Y_SURF - 9.4;
  const CROWN_Y_TOP = CROWN_Y_SURF + 3.4;
  const avBeaconPos = [];
  {
    const crownProfile = [
      [CROWN_R_IN, CROWN_Y_BOT],              // 0: inner lower flange corner
      [CROWN_R_IN + 2.0, CROWN_Y_BOT],        // 1: inner lower flange lip
      [CROWN_R_IN + 2.2, CROWN_Y_BOT + 1.2],  // 2: recessed coffered soffit
      [CROWN_R_OUT - 2.2, CROWN_Y_BOT + 1.2], // 3: wide 10.6 m horizontal underside soffit
      [CROWN_R_OUT - 2.0, CROWN_Y_BOT],       // 4: outer lower flange lip
      [CROWN_R_OUT, CROWN_Y_BOT],             // 5: outer lower flange corner
      [CROWN_R_OUT, CROWN_Y_BOT + 2.1],       // 6: outer lower flange face
      [CROWN_R_OUT - 1.2, CROWN_Y_BOT + 2.4], // 7: outer recessed drum web
      [CROWN_R_OUT - 1.2, CROWN_Y_TOP - 2.0], // 8: outer web up to weather curb
      [CROWN_R_OUT + 0.4, CROWN_Y_TOP - 1.6], // 9: outer upper cornice
      [CROWN_R_OUT + 0.4, CROWN_Y_TOP],       // 10: outer top rim
      [CROWN_R_IN - 0.3, CROWN_Y_TOP],        // 11: top roof deck of crown ring
      [CROWN_R_IN - 0.3, CROWN_Y_TOP - 1.8],  // 12: inner upper oculus curb
      [CROWN_R_IN + 1.1, CROWN_Y_TOP - 2.1],  // 13: inner recessed cylindrical drum
      [CROWN_R_IN + 1.1, CROWN_Y_BOT + 2.4],  // 14: inner drum bottom
      [CROWN_R_IN, CROWN_Y_BOT + 2.1],        // 15: inner lower flange top
    ];
    const crownCols = [
      IRON_DARK, IRON_DARK, IRON_DARK, IRON_DARK, IRON_DARK,
      IRON_FLANGE, IRON_DARK, IRON_MAIN, IRON_FLANGE, IRON_FLANGE,
      IRON_MAIN, IRON_FLANGE, IRON_DARK, IRON_MAIN, IRON_FLANGE, IRON_FLANGE,
    ];
    staticParts.push(sweepRingSmooth(crownProfile, 72, 0, Math.PI * 2, crownCols, 0, false));

    // Recessed warm night light cove ring tucked along the crown soffit underside
    const crownCove = [
      [CROWN_R_IN + 2.4, CROWN_Y_BOT + 0.95],
      [CROWN_R_IN + 3.4, CROWN_Y_BOT + 0.95],
      [CROWN_R_IN + 3.4, CROWN_Y_BOT + 1.25],
      [CROWN_R_IN + 2.4, CROWN_Y_BOT + 1.25],
    ];
    staticParts.push(sweepRingSmooth(crownCove, 72, 0, Math.PI * 2, IRON_LIGHT_TRIM, 1.0, false));

    // Soft warm underside lights around the crown ring (traces the oculus from streets at night)
    const nCrownLights = 20;
    for (let i = 0; i < nCrownLights; i++) {
      const th = gateAz + ((i + 0.5) / nCrownLights) * Math.PI * 2;
      lightPositions.push({
        pos: [Math.cos(th) * CROWN_R_MID, CROWN_Y_BOT + 0.65, Math.sin(th) * CROWN_R_MID],
        sc: [1.9, 0.7, 1.9],
      });
    }

    // 10 Aviation Warning Beacon Stanchions around the top outer rim of the crown ring
    const rBeacon = CROWN_R_OUT - 2.6;
    for (let i = 0; i < RIB_COUNT; i++) {
      const th = gateAz + ((i + 0.5) * Math.PI * 2) / RIB_COUNT;
      const bx = Math.cos(th) * rBeacon, bz = Math.sin(th) * rBeacon;
      staticParts.push(
        toSteelPart(
          new THREE.CylinderGeometry(0.45, 0.85, 3.2, 6).translate(bx, CROWN_Y_TOP + 1.5, bz),
          IRON_FLANGE
        )
      );
      avBeaconPos.push([bx, CROWN_Y_TOP + 3.4, bz]);
    }
  }

  const staticSteel = new THREE.Mesh(mergeGeometries(staticParts.filter(Boolean)), steelMat);
  add(staticSteel, 0);

  // ---------- 3. Ten Thin Meridian Iron Ribs (Crown Ring -> Base Ring, 1 Draw Call, Near LOD) ----------
  const ribGeo = (() => {
    // Flanged dark-iron I-beam cross-section in (zTan, dRad), CCW in right-handed (B, N_r, T)
    const prof = [
      [-1.15, -4.15], // 0: inner bottom flange left
      [ 1.15, -4.15], // 1: inner bottom flange right
      [ 1.15, -3.35], // 2: inner flange top right
      [ 0.58, -3.20], // 3: web bottom right
      [ 0.58, -0.20], // 4: web top right
      [ 1.25, -0.10], // 5: outer glazing cap bottom right
      [ 1.25,  0.85], // 6: outer glazing cap top right
      [-1.25,  0.85], // 7: outer glazing cap top left
      [-1.25, -0.10], // 8: outer glazing cap bottom left
      [-0.58, -0.20], // 9: web top left
      [-0.58, -3.20], // 10: web bottom left
      [-1.15, -3.35], // 11: inner flange top left
    ];
    const pCols = [
      IRON_DARK, IRON_FLANGE, IRON_DARK, IRON_MAIN, IRON_DARK, IRON_FLANGE,
      IRON_FLANGE, IRON_FLANGE, IRON_DARK, IRON_MAIN, IRON_DARK, IRON_FLANGE,
    ];
    const nP = prof.length;
    const tmpC = new THREE.Color();
    const edgeRGB = pCols.map((hx) => {
      tmpC.setHex(hx);
      return [tmpC.r, tmpC.g, tmpC.b];
    });

    const SEGS = 48;
    const lat0 = 0.0055; // anchored into base ring beam (~8 m)
    const lat1 = Math.acos((CROWN_R_OUT - 1.5) / R_GLASS); // anchored cleanly into crown ring

    const pos = [];
    const nrm = [];
    const col = [];
    const pushV = (p, n, c) => {
      pos.push(p[0], p[1], p[2]);
      nrm.push(n[0], n[1], n[2]);
      col.push(c[0], c[1], c[2]);
    };

    for (let i = 0; i < SEGS; i++) {
      const a0 = lat0 + ((lat1 - lat0) * i) / SEGS;
      const a1 = lat0 + ((lat1 - lat0) * (i + 1)) / SEGS;
      const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
      const ca1 = Math.cos(a1), sa1 = Math.sin(a1);

      for (let j = 0; j < nP; j++) {
        const [z0, dr0] = prof[j];
        const [z1, dr1] = prof[(j + 1) % nP];
        const dz = z1 - z0, ddr = dr1 - dr0;
        const l = Math.hypot(dz, ddr) || 1;
        // Outward normal in (B=+Z, N_r=(cos, sin, 0)): (nz = +ddr/l, nr = -dz/l)
        const nz = ddr / l, nr = -dz / l;

        const rA0 = R_GLASS + dr0, rB0 = R_GLASS + dr1;
        const a = [ca0 * rA0, sa0 * rA0, z0];
        const b = [ca0 * rB0, sa0 * rB0, z1];
        const c = [ca1 * rA0, sa1 * rA0, z0];
        const d = [ca1 * rB0, sa1 * rB0, z1];
        const n0 = [ca0 * nr, sa0 * nr, nz];
        const n1 = [ca1 * nr, sa1 * nr, nz];
        const ec = edgeRGB[j];

        pushV(a, n0, ec); pushV(b, n0, ec); pushV(c, n1, ec);
        pushV(b, n0, ec); pushV(d, n1, ec); pushV(c, n1, ec);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("aLight", new THREE.BufferAttribute(new Float32Array(pos.length / 3), 1));
    return g;
  })();

  const ribsMesh = new THREE.InstancedMesh(ribGeo, steelMat, RIB_COUNT);
  {
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < RIB_COUNT; i++) {
      const th = gateAz + ((i + 0.5) * Math.PI * 2) / RIB_COUNT;
      // Rotate +X meridian around Y to azimuth th (cos th, 0, sin th) -> Y rotation by -th
      ribsMesh.setMatrixAt(i, m4.makeRotationY(-th));
    }
    ribsMesh.instanceMatrix.needsUpdate = true;
  }
  add(ribsMesh, 0);

  // ---------- 4. Near-LOD Riveted Splice Plates & Underside Gusset Ribs (1 Draw Call) ----------
  const plateGeo = (() => {
    // Unit riveted iron plate facing +X: width 1 (Z), height 1 (Y), thickness 1 (X)
    const parts = [
      toSteelPart(new THREE.BoxGeometry(0.65, 1.0, 1.0), IRON_FLANGE),
      toSteelPart(new THREE.BoxGeometry(0.85, 0.94, 0.16).translate(0.1, 0, 0), IRON_DARK),
    ];
    for (const sy of [-0.36, -0.12, 0.12, 0.36]) {
      for (const sz of [-0.30, 0.30]) {
        parts.push(
          toSteelPart(new THREE.BoxGeometry(0.45, 0.10, 0.14).translate(0.32, sy, sz), IRON_MAIN)
        );
      }
    }
    return mergeGeometries(parts);
  })();

  const plateMatrices = [];
  {
    const m4 = new THREE.Matrix4();
    const xAx = new THREE.Vector3(), yAx = new THREE.Vector3(), zAx = new THREE.Vector3();

    const pushPlate = (px, py, pz, nx, ny, nz, ux, uy, uz, sx, sy, sz) => {
      xAx.set(nx, ny, nz).normalize();
      yAx.set(ux, uy, uz).normalize();
      zAx.crossVectors(xAx, yAx).normalize();
      yAx.crossVectors(zAx, xAx).normalize();
      m4.makeBasis(
        xAx.multiplyScalar(sx),
        yAx.multiplyScalar(sy),
        zAx.multiplyScalar(sz)
      ).setPosition(px, py, pz);
      plateMatrices.push(m4.clone());
    };

    // Riveted splice plates + underside soffit gussets on the two horizontal iron bands
    for (const bm of bandMeta) {
      const nDet = RIB_COUNT * bm.cfg.detailPerBay;
      const soffitSpan = Math.max(3.5, bm.rSurfBot - (bm.rIn + 2.0));
      const rSoffitMid = bm.rIn + 2.0 + soffitSpan * 0.5;
      const webH = bm.cfg.yHeight - 3.6;

      for (let i = 0; i < nDet; i++) {
        const th = gateAz + ((i + 0.5) / nDet) * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);

        // Inner vertical web riveted splice plate (faces inward toward city)
        pushPlate(
          ct * (bm.rIn + 1.15), bm.yMid, st * (bm.rIn + 1.15),
          -ct, 0, -st,
          0, 1, 0,
          0.75, webH, 2.6
        );
        // Underside horizontal soffit iron gusset rib (faces down toward streets)
        pushPlate(
          ct * rSoffitMid, bm.yBot + 0.72, st * rSoffitMid,
          0, -1, 0,
          ct, 0, st,
          1.25, soffitSpan * 0.88, 1.35
        );
        // Exterior riveted splice strap (faces outward on dome shell)
        pushPlate(
          ct * (bm.rOutMid + 0.12), bm.yOutMid, st * (bm.rOutMid + 0.12),
          ct * bm.cL, bm.sL, st * bm.cL,
          -ct * bm.sL, bm.cL, -st * bm.sL,
          0.75, bm.cfg.yHeight * 0.92, 2.8
        );
      }
    }

    // Riveted plates & radial soffit gussets around the Crown Oculus Ring
    const nCrownDet = 20;
    const crownSoffitW = (CROWN_R_OUT - CROWN_R_IN) - 4.4;
    for (let i = 0; i < nCrownDet; i++) {
      const th = gateAz + ((i + 0.5) / nCrownDet) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      // Inner oculus drum riveted plate
      pushPlate(
        ct * (CROWN_R_IN + 0.95), (CROWN_Y_BOT + CROWN_Y_TOP) * 0.5, st * (CROWN_R_IN + 0.95),
        -ct, 0, -st,
        0, 1, 0,
        0.7, 7.6, 2.4
      );
      // Radial underside soffit gusset rib
      pushPlate(
        ct * CROWN_R_MID, CROWN_Y_BOT + 0.72, st * CROWN_R_MID,
        0, -1, 0,
        ct, 0, st,
        1.25, crownSoffitW * 0.9, 1.35
      );
    }
  }

  const bandDetails = new THREE.InstancedMesh(plateGeo, steelMat, Math.max(1, plateMatrices.length));
  for (let i = 0; i < plateMatrices.length; i++) bandDetails.setMatrixAt(i, plateMatrices[i]);
  bandDetails.instanceMatrix.needsUpdate = true;
  add(bandDetails, 0);

  // ---------- 5. Night Band/Crown Lights & Crown Aviation Warning Beacons (2 Draw Calls) ----------
  const bandLightM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe0b0 }), "cityDomeBandLight", kU);
  const bandLights = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    bandLightM,
    Math.max(1, lightPositions.length)
  );
  {
    const m4 = new THREE.Matrix4();
    lightPositions.forEach((lp, k) => {
      m4.makeScale(lp.sc[0], lp.sc[1], lp.sc[2]).setPosition(lp.pos[0], lp.pos[1], lp.pos[2]);
      bandLights.setMatrixAt(k, m4);
    });
    bandLights.instanceMatrix.needsUpdate = true;
  }
  add(bandLights, 0);

  const avBeaconM = farLayer(new THREE.MeshBasicMaterial({ color: 0xff2014 }), "cityDomeAvBeacon", kU);
  const avBeacons = new THREE.InstancedMesh(
    new THREE.SphereGeometry(2.3, 10, 8),
    avBeaconM,
    avBeaconPos.length
  );
  {
    const m4 = new THREE.Matrix4();
    avBeaconPos.forEach(([x, y, z], k) => {
      avBeacons.setMatrixAt(k, m4.makeTranslation(x, y, z));
    });
    avBeacons.instanceMatrix.needsUpdate = true;
  }
  add(avBeacons, 0);

  // ---------- 6. Crystal-Clear Glass Hemisphere (Fresnel + Sun Glint + Far-LOD AA Ribs) ----------
  const glassGeo = new THREE.SphereGeometry(R_GLASS, 96, 48, 0, Math.PI * 2, 0, Math.PI * 0.5);

  const glassMat = new THREE.ShaderMaterial({
    uniforms: {
      uFarK: kU,
      uNight: { value: 0 },
      uRibFar: { value: 0 },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uDoor: { value: C.D },
    },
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
      uniform float uRibFar;
      uniform vec3 uSun;
      uniform vec2 uDoor;
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vW;

      void main() {
        // Arched Gate Portal opening cutout (matches 3D dark-iron portal arch)
        float uLoc = dot(vP.xz, uDoor);
        float vLoc = dot(vP.xz, vec2(-uDoor.y, uDoor.x));
        if (uLoc > 0.0 && abs(vLoc) < 19.2) {
          float tA = clamp(vLoc / 19.2, -1.0, 1.0);
          float yArch = 28.0 + 16.0 * sqrt(max(0.0, 1.0 - tA * tA));
          if (vP.y < yArch) discard;
        }

        vec3 Nout = normalize(vN);
        vec3 toEye = normalize(cameraPosition - vW);
        float hNorm = clamp(vP.y / ${R_GLASS.toFixed(1)}, 0.0, 1.0);

        // Plain, very clear glass: Fresnel rim sheen + crisp sun glint (DoubleSide inside/outside)
        float ndotv = abs(dot(Nout, toEye));
        float fres = pow(1.0 - ndotv, 3.2);
        vec3 Nside = gl_FrontFacing ? Nout : -Nout;
        vec3 refl = reflect(-toEye, Nside);
        float specSharp = pow(max(dot(refl, uSun), 0.0), 96.0);
        float specBroad = pow(max(dot(refl, uSun), 0.0), 16.0);
        float transSheen = gl_FrontFacing ? 0.0 : pow(max(dot(-toEye, uSun), 0.0), 22.0) * 0.22;
        float sunHit = (specSharp * (gl_FrontFacing ? 1.15 : 0.72) + specBroad * 0.14 + transSheen) * (1.0 - uNight * 0.92);

        // Gentle darkening near the base (~210 m)
        float lowBand = pow(1.0 - smoothstep(0.0, 0.14, hNorm), 2.0);

        vec3 glassDay = mix(vec3(0.76, 0.86, 0.96), vec3(0.24, 0.28, 0.33), lowBand * 0.52);
        vec3 glassNight = mix(vec3(0.14, 0.19, 0.27), vec3(0.56, 0.42, 0.28), lowBand * 0.55);
        vec3 glassCol = mix(glassDay, glassNight, uNight);

        vec3 sunTint = mix(vec3(1.0, 0.97, 0.90), vec3(1.0, 0.86, 0.68), smoothstep(0.4, 0.0, uSun.y));
        vec3 col = glassCol * (0.55 - 0.18 * uNight) + sunTint * sunHit * 2.15;

        float alpha = mix(0.016, 0.010, uNight)
          + fres * mix(0.24, 0.12, uNight)
          + lowBand * mix(0.065, 0.032, uNight)
          + sunHit * 0.65;

        // Far-LOD anti-aliased shader meridian lines for the 10 thin ribs (zero aliasing at 4K)
        if (uRibFar > 0.005) {
          float rHoriz = length(vP.xz);
          float invR = 1.0 / max(rHoriz, 1.0);
          float c1 = uLoc * invR;
          float c2 = c1 * c1;
          // cos(5 * phi) has exact zeros at phi = (i + 0.5) * 36 deg, completely seam-free
          float c5 = c1 * (16.0 * c2 * c2 - 20.0 * c2 + 5.0);
          float signedD = c5 * (rHoriz * 0.2);
          float fw = max(fwidth(signedD), 1e-3);
          float halfW = 1.35;
          float effHalf = max(halfW, fw * 0.65);
          float core = smoothstep(effHalf + fw * 0.5, max(0.0, effHalf - fw * 0.5), abs(signedD));
          float cov = clamp((halfW * 2.0) / max(halfW * 2.0, fw * 1.25), 0.0, 1.0);
          float spanMask = smoothstep(130.0, 134.0, rHoriz) * smoothstep(6.0, 12.0, vP.y);
          float ribLine = core * cov * spanMask * uRibFar;

          float sunDiff = max(dot(Nout, uSun), 0.0);
          vec3 ironDay = vec3(0.055, 0.064, 0.078) * (0.65 + 0.95 * sunDiff);
          vec3 ironNight = vec3(0.025, 0.028, 0.036);
          vec3 ironCol = mix(ironDay, ironNight, uNight);

          col = mix(col, ironCol, clamp(ribLine * 1.25, 0.0, 1.0));
          alpha = max(alpha, ribLine * 0.92);
        }

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const domeGlass = add(new THREE.Mesh(glassGeo, glassMat), 1);
  C.domeM = glassMat;

  // ---------- 7. 2-LOD Update & Dynamic Night / Aviation Beacon Lighting ----------
  let showRibs3D = true;
  let showNearDetail = true;

  return {
    glassMat,
    domeGlass,
    primaryRibs: ribsMesh,
    secondaryRibs: bandDetails,
    staticSteel,
    update(t, nightK, sunDir, camDist) {
      glassMat.uniforms.uNight.value = nightK;
      if (sunDir) glassMat.uniforms.uSun.value.copy(sunDir);

      // Seamlessly cross-fade 10 thin 3D meridian ribs into AA shader lines at distance
      const ribFarK = Math.min(1, Math.max(0, (camDist - (C.R + 1500)) / 700));
      glassMat.uniforms.uRibFar.value = ribFarK;
      const wantRibs3D = camDist < C.R + 2250;
      if (wantRibs3D !== showRibs3D) {
        showRibs3D = wantRibs3D;
        ribsMesh.visible = wantRibs3D;
      }

      // Near-LOD riveted splice plates & underside gussets hide beyond ~4 km
      const wantNearDetail = camDist < C.R + 2500;
      if (wantNearDetail !== showNearDetail) {
        showNearDetail = wantNearDetail;
        bandDetails.visible = wantNearDetail;
      }

      // Soft warm lights along the bands & crown ring (dark iron-muted in day, warm glow at night)
      bandLightM.color.setRGB(1.0, 0.86, 0.62).multiplyScalar(0.05 + nightK * 1.95);

      // Synchronized red aircraft warning beacons around the crown ring
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 2.2), 4.0);
      avBeaconM.color.setRGB(1.0, 0.10, 0.06).multiplyScalar((0.45 + pulse * 3.0) * (0.6 + nightK * 0.9));
    },
  };
}
```

### Summary of Round 12 Changes
- **Removed** all geodesic primary/secondary trusses, node hubs, panel mullions/grids, catwalk rings, gantries, and apex mast (total structural sky coverage is now < 2%, leaving the sky wide open from street level).
- **Dark-iron architecture (`#3a4048` matte painted steel with subtle sheen)**:
  - **Base ring beam & arched Gate Portal** preserved with the exact `uDoor` glass cutout and 10 base anchor thrust shoes aligned to the 10 meridian ribs.
  - **Two heavy horizontal iron bands** at 35% and 70% dome height with smooth circumferential normals, flanged vertical inner girders, wide horizontal underside soffits (for strong silhouette and perspective depth looking up from the streets), and exterior clamping straps readable from 15 km away.
  - **Crown oculus ring** (~250 m diameter = 1/6 dome radius across) with a deep coffered underside soffit, outer weather rim, and unbroken glass continuing inside.
  - **10 thin meridian iron I-beam ribs** (2.5 m wide × 4.5 m deep, ~1/6 band width) spanning cleanly from the crown ring to the base ring, avoiding the Gate Portal, with **energy-conserving seam-free AA shader lines** taking over smoothly beyond ~3.7 km for alias-free 4K distance rendering.
  - **Near-LOD riveted splice plates & underside gusset ribs** instanced in 1 draw call along both bands and the crown ring, hidden beyond ~4 km.
  - **Night & aviation lighting**: 10 pulsing red aircraft warning beacons on stanchions around the crown ring, plus soft warm lights and recessed soffit light coves tracing both bands and the crown oculus from the ground and exterior at night.
- **Plain, crystal-clear glass**: smooth `SphereGeometry` hemisphere with low base opacity, fresnel rim sheen, sun glint, and slight darkening near the base (6 draw calls near, 4 draw calls far).

END OF ROUND 12