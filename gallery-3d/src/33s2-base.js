// 33s2-base.js — Sky City base: the "overbuilt booster" (Claude 12-11, designed with Steven in base-lab/).
// Replaces 33s-boosters.js (still there: ?base=old). Shapes come from base-lab/spec.json (v8 + pulse fire), moved
// down 300 m so the whole base hangs under the Rim (homes wall + industry ring + machinery band end ~-600 m),
// joined to it by a short neck. Turned so the Sky Well sits in the gap between boosters, with a shaft cut
// through the base so the well's glass floor still looks straight down at Earth.
// Draw calls: 1 solid (vertex colours) + 1 glowing nozzle mouths + 1 fire (all plumes + thrust column).
// Concatenated module scope: THREE, mergeGeometries are in scope. No import/export.

function buildBase(ctx) {
  const { C, root, add, farLayer, kU, D, P, wellGLSL, toXZ } = ctx;
  const PI2 = Math.PI * 2;
  const ROT = Math.atan2(-D.y, D.x);                  // base-local +X = city +u, +Z = +v (same as 33s-boosters)
  const wc = C.well ? C.well.c : [-587.1, 977.2];
  const OFF = Math.atan2(wc[1], wc[0]);               // every ring is turned so local angle 0 = the Sky Well

  // ---------------- the parts list (base-lab/spec.json, y already moved down 300 m) ----------------
  const SPEC = [
    { type: "lathe", color: "#5d646c", pts: [[2440, -505], [2440, -602]] },                               // neck under the Rim
    { type: "lathe", color: "#5d646c", pts: [[2440, -600], [2580, -600], [2580, -700], [2560, -740], [0, -740]] }, // deck slab (pulled in to the Rim: lab had r 2720, it blocked the promenade's view down)
    { type: "lathe", color: "#6f767e", pts: [[2560, -740], [2620, -1350], [2480, -1410], [0, -1410]] },     // drum
    { type: "lathe", color: "#4f565d", pts: [[2600, -1120], [2690, -1130], [2690, -1200], [2600, -1210]] },  // belt
    { type: "lathe", color: "#555c63", pts: [[2480, -1410], [2480, -1540], [2250, -1580], [0, -1580]] },     // tier 1
    { type: "lathe", color: "#4a5057", pts: [[2100, -1580], [2100, -1700], [1750, -1740], [0, -1740]] },     // tier 2
    { type: "ring", color: "#3c4248", n: 1, phase: 0, rr: 0, y: -1800, w: 2050, h: 120, d: 2050 },            // engine mount
    { type: "fins", color: "#868d95", n: 12, phase: 0, t: 220,                                               // buttresses
      shape: [[2560, -700], [2650, -700], [2960, -1300], [2960, -1450], [2840, -1640], [2300, -1640], [2300, -1540], [2560, -1400]] }, // raked: top hugs the drum so the promenade sees past it
    { type: "ring", color: "#646b73", n: 12, phase: 0.2618, rr: 2640, y: -920, w: 1000, h: 300, d: 60 },      // armour panels
    { type: "ring", color: "#5a6168", n: 12, phase: 0.2618, rr: 2650, y: -1280, w: 700, h: 120, d: 60 },      // lower panels
    { type: "ring", color: "#596068", n: 12, phase: 0.2618, rr: 2655, y: -860, w: 640, h: 200, d: 110 },      // bay machinery (flush: at rr 2720 its flat top blocked the promenade view down)
    { type: "ring", color: "#7b828a", n: 12, phase: 0.2618, rr: 2700, y: -1000, w: 860, h: 22, d: 170 },      // vent slats
    { type: "ring", color: "#7b828a", n: 12, phase: 0.2618, rr: 2700, y: -1045, w: 860, h: 22, d: 170 },
    { type: "ring", color: "#7b828a", n: 12, phase: 0.2618, rr: 2700, y: -1090, w: 860, h: 22, d: 170 },
    { type: "ring", color: "#4a5057", n: 12, phase: 0.0960, rr: 2690, y: -1030, w: 90, h: 640, d: 130 },     // conduits
    { type: "ring", color: "#4a5057", n: 12, phase: 0.4276, rr: 2690, y: -1030, w: 90, h: 640, d: 130 },
    { type: "ring", color: "#646b73", n: 24, phase: 0.1309, rr: 2700, y: -1260, w: 180, h: 180, d: 180 },     // tanks
    { type: "thrust", r0: 2400, r1: 4200, y: -2000, len: 4800, alpha: 0.6 },                                 // thrust column (outer)
    { type: "thrust", r0: 1300, r1: 2300, y: -2100, len: 3600, alpha: 0.85 },                                 // thrust column (inner)
    { type: "boxboost", color: "#6a7179", housing: "#575e66", n: 12, phase: 0.2618, rr: 2790, y: -1310,      // rim boosters
      w: 600, d: 330, housingH: 160, h: 380, flare: 1.35, tiltOut: 0.2, fireBend: 0.5, fireSpread: 1.8 },
    { type: "boxboost", color: "#636a72", housing: "#50575e", n: 8, phase: 0.3927, rr: 1750, y: -1740,       // underside ring
      w: 640, d: 340, housingH: 140, h: 420, flare: 1.3, tiltOut: 0.14, fireBend: 0.32, fireSpread: 1.6, wellGap: 0.70 }, // the 2 beside the well nudged to +-40 deg
    { type: "boxboost", color: "#5c636b", housing: "#454b51", n: 4, phase: 0.7854, rr: 760, y: -1560, align: true, // core 2x2
      w: 520, d: 520, housingH: 140, h: 600, flare: 1.35, tiltOut: -0.12, fireSpread: 1.15 },
  ];
  const FIRE_LEN = 3.6;                               // pulse-drive flame length x nozzle height
  const WELL_CUT = 5, SHAFT_OFF = 6;                  // well hole through the base (m outside the well edge)
  // (12-11, Steven: "open it up") the hole under the Sky Well is a funnel, not a tube: from the well's own outline
  // at the deck top it widens by FUN_GROW and leans outward (away from the city centre) by FUN_SHIFT by the
  // bottom of tier 2, so the glass floor gets a wide view of Earth again, tilted out toward the horizon.
  const FUN_Y0 = -600, FUN_Y1 = -1745, FUN_GROW = 400, FUN_SHIFT = 500;
  const wl = Math.hypot(wc[0], wc[1]), FDIR = [wc[0] / wl, wc[1] / wl];
  const funnelUV = (a, y, off) => {
    const t = Math.min(1, Math.max(0, (FUN_Y0 - y) / (FUN_Y0 - FUN_Y1)));
    const rr = C.wellR(a) + FUN_GROW * t + off;
    return [wc[0] + FDIR[0] * FUN_SHIFT * t + Math.cos(a) * rr, wc[1] + FDIR[1] * FUN_SHIFT * t + Math.sin(a) * rr];
  };
  const funnelGLSL = `
    float funnelMargin(vec3 p) {
      vec2 uv = vec2(dot(p.xz, vec2(${D.x.toFixed(6)}, ${D.y.toFixed(6)})), dot(p.xz, vec2(${P.x.toFixed(6)}, ${P.y.toFixed(6)})));
      float t = clamp((${FUN_Y0.toFixed(1)} - p.y) / ${(FUN_Y0 - FUN_Y1).toFixed(1)}, 0.0, 1.0);
      uv -= vec2(${wc[0].toFixed(2)}, ${wc[1].toFixed(2)}) + vec2(${FDIR[0].toFixed(6)}, ${FDIR[1].toFixed(6)}) * ${FUN_SHIFT.toFixed(1)} * t;
      return length(uv) - (wellR(atan(uv.y, uv.x)) + ${FUN_GROW.toFixed(1)} * t);
    }`;

  // ---------------- geometry collection ----------------
  const Rb = new THREE.Matrix4().makeRotationY(ROT);
  const solid = [], mouths = [], fire = [];
  const col = new THREE.Color();
  const prep = (geo, m4, hex) => {                    // -> non-indexed, position + normal + color, in root space
    let g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.applyMatrix4(m4);
    if (!g.attributes.normal) g.computeVertexNormals();
    col.set(hex).convertSRGBToLinear();
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  };
  const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0.01, x), y)), seg);
  const placed = (a, rr, y, rotY) => new THREE.Matrix4().multiplyMatrices(Rb,
    new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), new THREE.Vector3(1, 1, 1)));
  const fireGeo = (geo, m4, mouth, rad, seed, ang, bend, len, layer, alpha) => {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(m4);
    const n = g.attributes.position.count;
    const aM = new Float32Array(n * 3), aR = new Float32Array(n * 2), aF = new Float32Array(n * 4), aG = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      aM.set([mouth.x, mouth.y, mouth.z], i * 3); aR.set([rad.x, rad.z], i * 2);
      aF.set([seed, ang, bend, len], i * 4); aG.set([layer, alpha], i * 2);
    }
    g.setAttribute("aMouth", new THREE.BufferAttribute(aM, 3));
    g.setAttribute("aRad", new THREE.BufferAttribute(aR, 2));
    g.setAttribute("aF", new THREE.BufferAttribute(aF, 4));
    g.setAttribute("aG", new THREE.BufferAttribute(aG, 2));
    return g;
  };

  for (const p of SPEC) {
    if (p.type === "lathe") solid.push(prep(lathe(p.pts), Rb, p.color));
    else if (p.type === "ring") {
      for (let i = 0; i < p.n; i++) {
        const a = (i / p.n) * PI2 + p.phase + OFF;
        solid.push(prep(new THREE.BoxGeometry(p.d, p.h, p.w), placed(a, p.rr, p.y, -a), p.color));
      }
    } else if (p.type === "fins") {
      const s = new THREE.Shape();
      s.moveTo(...p.shape[0]); for (const q of p.shape.slice(1)) s.lineTo(...q); s.closePath();
      const base = new THREE.ExtrudeGeometry(s, { depth: p.t, bevelEnabled: false }).translate(0, 0, -p.t / 2);
      for (let i = 0; i < p.n; i++) {
        const a = (i / p.n) * PI2 + p.phase + OFF;
        solid.push(prep(base.clone(), placed(a, 0, 0, -a), p.color));
      }
    } else if (p.type === "thrust") {
      const geo = new THREE.CylinderGeometry(p.r0, p.r1, p.len, 48, 16, true).translate(0, -p.len / 2, 0);
      const m4 = new THREE.Matrix4().multiplyMatrices(Rb, new THREE.Matrix4().makeTranslation(0, p.y, 0));
      fire.unshift(fireGeo(geo, m4, new THREE.Vector3(0, p.y, 0), new THREE.Vector3(1, 0, 0), 0, 0, 0, p.len, 1, p.alpha));
    } else if (p.type === "boxboost") {
      const fl = p.flare, hh = p.housingH;
      const sq = new THREE.CylinderGeometry(Math.SQRT1_2 * fl, Math.SQRT1_2, p.h, 4, 1, true).rotateY(Math.PI / 4).translate(0, -p.h / 2 - hh, 0);
      sq.scale(p.d, 1, p.w);
      const L = p.h * FIRE_LEN;
      const plume = new THREE.CylinderGeometry(Math.SQRT1_2 * fl * 0.95, Math.SQRT1_2 * fl * (p.fireSpread ?? 1.25), L, 4, 12, true)
        .rotateY(Math.PI / 4).translate(0, -L / 2 - hh - p.h, 0);
      plume.scale(p.d, 1, p.w);
      const o = new THREE.Object3D();
      for (let i = 0; i < p.n; i++) {
        let a = (i / p.n) * PI2 + p.phase + OFF;
        if (p.wellGap) {                                // push the boosters next to the well out of the funnel
          const rel = Math.atan2(Math.sin(a - OFF), Math.cos(a - OFF));
          if (Math.abs(rel) < p.wellGap) a = OFF + Math.sign(rel || 1) * p.wellGap;
        }
        o.position.set(Math.cos(a) * p.rr, p.y, Math.sin(a) * p.rr);
        o.rotation.set(0, p.align ? -OFF : -a, 0);
        if (p.tiltOut) o.rotateOnWorldAxis(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), p.tiltOut);
        o.updateMatrix();
        const m4 = new THREE.Matrix4().multiplyMatrices(Rb, o.matrix);
        solid.push(prep(new THREE.BoxGeometry(p.d * 1.12, hh, p.w * 1.12).translate(0, -hh / 2, 0), m4, p.housing));
        solid.push(prep(sq.clone(), m4, p.color));
        mouths.push(prep(new THREE.BoxGeometry(p.d * fl * 0.9, 4, p.w * fl * 0.9).translate(0, -hh - p.h * 0.92, 0), m4, "#ffffff"));
        const mouth = new THREE.Vector3(0, -hh - p.h, 0).applyMatrix4(m4);
        const rad = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).applyMatrix4(Rb);
        fire.push(fireGeo(plume.clone(), m4, mouth, rad, i * 0.37 + p.rr * 0.001, a - OFF, p.fireBend || 0, L, 0, 1));
      }
    }
  }

  // Funnel wall through the base round the Sky Well (deck top down to the bottom of tier 2)
  {
    const N = 96, NY = 12, pos = [];
    const at = (i, j) => {
      const y = FUN_Y0 + (FUN_Y1 - FUN_Y0) * (j / NY);
      const [x, z] = toXZ(...funnelUV((i / N) * PI2, y, SHAFT_OFF));
      return [x, y, z];
    };
    for (let j = 0; j < NY; j++) for (let i = 0; i < N; i++) {
      const a0 = at(i, j), a1 = at(i + 1, j), b0 = at(i, j + 1), b1 = at(i + 1, j + 1);
      pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    solid.push(prep(g, new THREE.Matrix4(), "#3a4046"));
  }

  // ---------------- materials ----------------
  // Well hole: discard anything inside the Sky Well footprint (root-space xz), like 33g's hullClip.
  const wellCut = (m, key) => {
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBW;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n vBW = transformed;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBW;\n${wellGLSL}\n${funnelGLSL}`)
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n if (funnelMargin(vBW) < ${WELL_CUT.toFixed(1)}) discard;`);
    };
    m.customProgramCacheKey = () => key;
    return m;
  };
  const solidM = wellCut(farLayer(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.35, side: THREE.DoubleSide }), "baseSolid", kU), "baseSolid");
  const mouthM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffb060, toneMapped: false }), "baseMouth", kU);

  // Fire: pulse drive (bands + a throttle wave chasing round the ring), outer flames bend + spread outward,
  // a soft two-layer thrust column under it all. Premultiplied blend: glows and covers the bright sky a little,
  // so it stays orange by day (pure additive washed out white in the lab).
  const fireU = { uTime: { value: 0 }, uGain: { value: 1 } };
  const fireM = farLayer(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }), "baseFire", kU);
  fireM.blending = THREE.CustomBlending; fireM.blendSrc = THREE.OneFactor; fireM.blendDst = THREE.OneMinusSrcAlphaFactor;
  {
    const prev = fireM.onBeforeCompile;
    fireM.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uTime = fireU.uTime; sh.uniforms.uGain = fireU.uGain;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
        uniform float uTime; attribute vec3 aMouth; attribute vec2 aRad; attribute vec4 aF; attribute vec2 aG;
        varying float vV; varying float vU; varying float vK; varying vec3 vFN; varying vec3 vFV; varying vec4 vF; varying vec2 vG;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
        vV = 1.0 - uv.y; vU = uv.x; vF = aF; vG = aG;
        float k = aG.x > 0.5 ? 0.86 + 0.14 * sin(uTime * 2.4) : 0.62 + 0.38 * (0.5 + 0.5 * sin(uTime * 2.4 - aF.y * 2.0));
        vK = k;
        vec3 dd = transformed - aMouth; dd.y *= k;
        transformed = aMouth + dd;
        transformed.xz += aRad * aF.z * vV * vV * aF.w * k;
        vec3 fw = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vFV = cameraPosition - fw; vFN = mat3(modelMatrix) * normal;`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        uniform float uTime; uniform float uGain;
        varying float vV; varying float vU; varying float vK; varying vec3 vFN; varying vec3 vFV; varying vec4 vF; varying vec2 vG;
        float bh21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float bnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(bh21(i), bh21(i + vec2(1, 0)), f.x), mix(bh21(i + vec2(0, 1)), bh21(i + vec2(1, 1)), f.x), f.y); }`)
        .replace("vec4 diffuseColor = vec4( diffuse, opacity );", `
        float v = vV;
        vec3 hot = vec3(1.0, 0.86, 0.62), mid = vec3(1.0, 0.52, 0.14), tail = vec3(0.75, 0.16, 0.03);
        vec3 fc = v < 0.1 ? mix(hot, mid, v / 0.1) : mix(mid, tail, clamp((v - 0.1) / 0.6, 0.0, 1.0));
        float fa;
        if (vG.x > 0.5) {
          float s = bnoise(vec2(vU * 28.0, v * 3.0 - uTime * 1.4)) * 0.6 + bnoise(vec2(vU * 60.0, v * 7.0 - uTime * 2.6)) * 0.4;
          float face = pow(abs(dot(normalize(vFN), normalize(vFV))), 0.7);
          fa = pow(1.0 - v, 1.15) * smoothstep(0.0, 0.06, v) * (0.35 + 0.65 * s) * face * vG.y * (0.75 + 0.25 * vK);
          fc = mix(mix(hot, mid, 0.6), tail, clamp(v * 1.2, 0.0, 1.0));
        } else {
          float bands = 0.5 + 0.5 * pow(0.5 + 0.5 * cos(v * 6.2832 * 5.0), 3.0);
          float s = bnoise(vec2(vU * 10.0 + vF.x * 9.0, v * 6.0 - uTime * 6.0));
          fa = pow(1.0 - v, 1.3) * bands * (0.7 + 0.3 * s) * (0.55 + 0.45 * vK);
          fc = mix(fc, hot, 0.35 * bands * (1.0 - v));
        }
        fa = clamp(fa * uGain, 0.0, 1.0);
        vec4 diffuseColor = vec4(fc * fa * 0.62, fa * 0.7);   // game bloom + no tone mapping: much dimmer than the lab`);
    };
    fireM.customProgramCacheKey = () => "baseFire";
  }

  // ---------------- meshes ----------------
  const mk = (geos, m, order) => {
    const g = mergeGeometries(geos);
    const mesh = add(new THREE.Mesh(g, m), order, root);
    mesh.frustumCulled = false;
    return mesh;
  };
  const solidMesh = mk(solid, solidM, 0);
  const mouthMesh = mk(mouths, mouthM, 0);
  const fireMesh = mk(fire, fireM, 1);
  const tris = (m) => m.geometry.attributes.position.count / 3;
  console.log(`[33s2-base] solid ${tris(solidMesh) | 0} tris, mouths ${tris(mouthMesh) | 0}, fire ${tris(fireMesh) | 0}; well at ${(OFF * 180 / Math.PI).toFixed(1)} deg`);

  return {
    group: solidMesh,
    coreVentY: -560,          // 33g's blue core vent disc now sits hidden inside the base
    coreVentScale: 1e-4,
    fireMesh,
    update(t, nightK) {
      fireU.uTime.value = t;
      fireU.uGain.value = 1 - nightK * 0.2;   // night: everything else is dark, the fire needs no boost
    },
  };
}
