// Prop builder (2026-12-05). Turns a parts list (JSON written by Qwen) into a
// THREE.Group. Plain script: sets window.buildProp(THREE, spec). The same
// file can be concatenated into the gallery later.
//
// spec = { materials: { name: {color, rough, metal, opacity, glow} },
//          parts: [ {type, pos:[x,y,z], rot, mat, ...type fields} ] }
// pos = centre of the part's BASE (its bottom), metres, +y up.
// rot = degrees round y (number) or [x, y, z].
(function () {
  const DEFAULT_MATS = {
    glass: { color: "#9fc3d6", rough: 0.05, metal: 0.2, opacity: 0.35 },
    iron: { color: "#2a2c30", rough: 0.6, metal: 0.7 },
    wood: { color: "#7a5636", rough: 0.85 },
    trunk: { color: "#5a4030", rough: 0.95 },
    leaf: { color: "#4f7f3a", rough: 0.9 },
    stone: { color: "#b9b2a6", rough: 0.9 },
    glowWarm: { color: "#ffd28a", glow: "#ffc060" },
    glowCool: { color: "#c8f0ff", glow: "#7fd8ff" },
  };
  const D = Math.PI / 180;

  function makeMaterials(THREE, defs) {
    const all = Object.assign({}, DEFAULT_MATS, defs || {});
    const out = {};
    for (const [k, m] of Object.entries(all)) {
      const col = typeof m.color === "number" ? m.color : new THREE.Color(m.color || "#999999");
      const mat = new THREE.MeshStandardMaterial({
        color: col, roughness: m.rough ?? 0.7, metalness: m.metal ?? 0,
      });
      if (m.opacity != null && m.opacity < 1) { mat.transparent = true; mat.opacity = m.opacity; mat.depthWrite = false; }
      if (m.glow) { mat.emissive = new THREE.Color(m.glow === true ? m.color : m.glow); mat.emissiveIntensity = 1.6; }
      out[k] = mat;
    }
    return out;
  }

  function buildProp(THREE, spec) {
    const M = makeMaterials(THREE, spec.materials);
    const root = new THREE.Group();
    const mat = (name, fallback) => M[name] || M[fallback] || M.stone;
    // add geometry g to group grp, with its own local offset
    const put = (grp, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
      grp.add(mesh); return mesh;
    };
    const box = (grp, w, h, d, m, x, y, z) => put(grp, new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);
    const cylBetween = (grp, a, b, r, m) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      const len = A.distanceTo(B); if (len < 1e-4) return;
      const mesh = put(grp, new THREE.CylinderGeometry(r, r, len, 8), m);
      mesh.position.copy(A).add(B).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    };

    // (Claude 12-11) six-sided solid from 8 corners [bl, br, fl, fr] bottom then top (b = back -z, f = front +z):
    // flat-shaded, used by wedge and taper. Degenerate faces (a sharp wedge edge) are harmless.
    const hexa = (grp, c, m) => {
      const [b0, b1, f0, f1, t0, t1, u0, u1] = c; // bottom: back-left, back-right, front-left, front-right; top same order
      // each quad wound so its normal points out: bottom -y, top +y, back -z, front +z, left -x, right +x
      const quads = [[b0, b1, f1, f0], [t0, u0, u1, t1], [b0, t0, t1, b1], [f0, f1, u1, u0], [b0, f0, u0, t0], [b1, t1, u1, f1]];
      const pos = [];
      for (const [a, b, cc, d] of quads) pos.push(...a, ...b, ...cc, ...a, ...cc, ...d);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      return put(grp, geo, m);
    };
    const T = {
      box(g, p, m) {
        const [w, h, d] = p.size, b = Math.min(p.bevel || 0, w / 2.2, h / 2.2, d / 2.2);
        if (!(b > 0.005)) { box(g, w, h, d, m, 0, 0, 0); return; }
        // (Claude 12-11) bevel: chamfered edges (a rounded-rect slab extruded with a 1-step bevel)
        const s = new THREE.Shape(), iw = w / 2 - b, ih = h / 2 - b;
        s.moveTo(-iw, -ih); s.lineTo(iw, -ih); s.lineTo(iw, ih); s.lineTo(-iw, ih); s.closePath();
        const geo = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: p.round ? 3 : 1 });
        geo.translate(0, h / 2, -(d - 2 * b) / 2); put(g, geo, m);
      },
      // (Claude 12-11) doorstop: full height h at the back (-z), front*h at the front (+z) (0 = sharp edge)
      wedge(g, p, m) {
        const [w, h, d] = p.size, fh = Math.max(0, Math.min(1, p.front ?? 0)) * h, x = w / 2, z = d / 2;
        hexa(g, [[-x, 0, -z], [x, 0, -z], [-x, 0, z], [x, 0, z], [-x, h, -z], [x, h, -z], [-x, fh, z], [x, fh, z]], m);
      },
      // (Claude 12-11) box whose top face is top:[tw, td], moved by shift:[x, z] (hulls, plinths, pyramid frusta)
      taper(g, p, m) {
        const [w, h, d] = p.size, [tw, td] = p.top || [w * 0.5, d * 0.5], [sx, sz] = p.shift || [0, 0];
        const x = w / 2, z = d / 2, a = tw / 2, c = td / 2;
        hexa(g, [[-x, 0, -z], [x, 0, -z], [-x, 0, z], [x, 0, z], [sx - a, h, sz - c], [sx + a, h, sz - c], [sx - a, h, sz + c], [sx + a, h, sz + c]], m);
      },
      // (Claude 12-11) the SIDE outline [[z, y], ...] (metres, z forward, y up) given width w along x
      extrude(g, p, m) {
        const pts = p.points, w = p.w, b = Math.min(p.bevel || 0, w / 3);
        const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
        s.closePath();
        const geo = new THREE.ExtrudeGeometry(s, b > 0.005
          ? { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: 0, bevelSegments: 1 }
          : { depth: w, bevelEnabled: false });
        // shape plane (u = z, v = y), extruded along +z -> turn so the extrusion runs along x and u becomes z
        geo.rotateY(-Math.PI / 2); geo.translate(b > 0.005 ? (w - 2 * b) / 2 : w / 2, 0, 0);
        put(g, geo, m);
      },
      cyl(g, p, m) {
        const [rt, rb] = Array.isArray(p.r) ? p.r : [p.r, p.r];
        put(g, new THREE.CylinderGeometry(rt, rb, p.h, p.seg || 20), m, 0, p.h / 2, 0);
      },
      cone(g, p, m) { put(g, new THREE.ConeGeometry(p.r, p.h, p.seg || 20), m, 0, p.h / 2, 0); },
      sphere(g, p, m) {
        const s = p.scale || [1, 1, 1];
        const mesh = put(g, new THREE.SphereGeometry(p.r, 20, 14), m, 0, p.r * s[1], 0);
        mesh.scale.set(...s);
      },
      torus(g, p, m) { put(g, new THREE.TorusGeometry(p.r, p.tube, 10, 32), m, 0, p.r + p.tube, 0); },
      column(g, p, m) {
        const r = p.r, h = p.h, bh = h * 0.07;
        box(g, r * 2.6, bh, r * 2.6, m, 0, 0, 0);
        put(g, new THREE.CylinderGeometry(r * 0.9, r, h - 2 * bh, 20), m, 0, h / 2, 0);
        box(g, r * 2.6, bh, r * 2.6, m, 0, h - bh, 0);
      },
      arch(g, p, m) {
        const w = p.w, h = p.h, t = p.t || 0.6, d = p.d || 1;
        let iw = w - 2 * t; let sh = h - t - iw / 2;
        if (sh < 0) { iw = Math.max(0.2, 2 * (h - t)); sh = 0; }
        const s = new THREE.Shape();
        s.moveTo(-w / 2, 0); s.lineTo(-iw / 2, 0); s.lineTo(-iw / 2, sh);
        s.absarc(0, sh, iw / 2, Math.PI, 0, true);
        s.lineTo(iw / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
        const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 24 });
        geo.translate(0, 0, -d / 2); put(g, geo, m);
      },
      roof(g, p, m) {
        const [w, h, d] = p.size, kind = p.kind || "gable";
        if (kind === "flat") { box(g, w, h, d, m, 0, 0, 0); return; }
        if (kind === "gable") {
          const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
          const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
          geo.translate(0, 0, -d / 2); put(g, geo, m); return;
        }
        // pyramid / hip: ridge along the longer side (zero length for pyramid)
        const long = Math.max(w, d), short = Math.min(w, d);
        const rl = kind === "pyramid" ? 0 : (long - short) / 2;
        const a = long / 2, b = short / 2;
        const v = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-rl, h, 0], [rl, h, 0]];
        const f = [[0, 4, 5], [0, 5, 1], [1, 5, 2], [2, 5, 4], [2, 4, 3], [3, 4, 0], [0, 1, 2], [0, 2, 3]];
        const pos = []; for (const tri of f) for (const i of tri) pos.push(...v[i]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
        const mesh = put(g, geo, m); mesh.material = m.clone(); mesh.material.side = THREE.DoubleSide;
        if (d > w) mesh.rotation.y = Math.PI / 2;
      },
      window(g, p, m) {
        const [w, h] = p.size, f = 0.08, dp = 0.12;
        put(g, new THREE.BoxGeometry(w - 2 * f, h - 2 * f, 0.03), mat(p.glass, "glass"), 0, h / 2, 0);
        box(g, w, f, dp, m, 0, 0, 0); box(g, w, f, dp, m, 0, h - f, 0);
        box(g, f, h, dp, m, -w / 2 + f / 2, 0, 0); box(g, f, h, dp, m, w / 2 - f / 2, 0, 0);
        if (p.bars !== false && w > 0.7) box(g, f * 0.6, h, dp * 0.6, m, 0, 0, 0);
        box(g, w + 0.15, 0.06, dp + 0.12, m, 0, -0.06, 0.04);
      },
      door(g, p, m) {
        const [w, h] = p.size, f = 0.1;
        box(g, w, h - f, 0.06, mat(p.panel, "wood"), 0, 0, 0);
        box(g, f, h, 0.14, m, -w / 2 - f / 2, 0, 0); box(g, f, h, 0.14, m, w / 2 + f / 2, 0, 0);
        box(g, w + 2 * f, f, 0.14, m, 0, h - f, 0);
        put(g, new THREE.SphereGeometry(0.05, 8, 6), M.iron, w * 0.35, h * 0.48, 0.07);
      },
      railing(g, p, m) {
        const a = p.from, b = p.to, h = p.h || 1;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const n = Math.max(1, Math.round(len / (p.spacing || 1.2)));
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
          cylBetween(g, [x, y, z], [x, y + h, z], 0.035, m);
        }
        cylBetween(g, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.045, m);
        cylBetween(g, [a[0], a[1] + h * 0.5, a[2]], [b[0], b[1] + h * 0.5, b[2]], 0.025, m);
      },
      stairs(g, p, m) {
        const [w, h, d] = p.size, n = p.steps || Math.max(2, Math.round(h / 0.17));
        for (let i = 0; i < n; i++) box(g, w, (h * (i + 1)) / n, d / n, m, 0, 0, -d / 2 + (d / n) * (i + 0.5));
      },
      lamp(g, p, m) {
        const h = p.h || 4, glow = mat(p.glow, "glowWarm"), style = p.style || "globe";
        put(g, new THREE.CylinderGeometry(0.06, 0.09, h, 10), m, 0, h / 2, 0);
        box(g, 0.3, 0.25, 0.3, m, 0, 0, 0);
        if (style === "globe") put(g, new THREE.SphereGeometry(0.25, 14, 10), glow, 0, h + 0.2, 0);
        else if (style === "lantern") {
          box(g, 0.3, 0.4, 0.3, glow, 0, h, 0);
          put(g, new THREE.ConeGeometry(0.28, 0.25, 4), m, 0, h + 0.52, 0, 0, Math.PI / 4, 0);
        } else {
          box(g, 1.0, 0.08, 0.1, m, 0.45, h - 0.08, 0);
          box(g, 0.5, 0.06, 0.22, glow, 0.85, h - 0.14, 0);
        }
      },
      tree(g, p, m) {
        const h = p.h || 5, r = p.r || h * 0.3, tr = Math.max(0.12, h * 0.035);
        put(g, new THREE.CylinderGeometry(tr * 0.7, tr, h * 0.5, 8), M.trunk, 0, h * 0.25, 0);
        const leaf = mat(p.mat, "leaf");
        if (p.kind === "cone") put(g, new THREE.ConeGeometry(r, h * 0.75, 10), leaf, 0, h * 0.625, 0);
        else put(g, new THREE.SphereGeometry(r, 14, 10), leaf, 0, h - r, 0);
      },
      bush(g, p, m) { const mesh = put(g, new THREE.SphereGeometry(p.r, 12, 8), mat(p.mat, "leaf"), 0, p.r * 0.75, 0); mesh.scale.y = 0.75; },
      bench(g, p, m) {
        const L = p.len || 1.8, w = mat(p.mat, "wood");
        box(g, L, 0.06, 0.45, w, 0, 0.42, 0); box(g, L, 0.4, 0.05, w, 0, 0.5, -0.22);
        for (const s of [-1, 1]) box(g, 0.06, 0.42, 0.45, M.iron, s * (L / 2 - 0.12), 0, 0);
      },
      pipe(g, p, m) {
        const pts = p.points.map(q => new THREE.Vector3(...q));
        const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.1);
        put(g, new THREE.TubeGeometry(curve, Math.max(8, pts.length * 10), p.r, 10, false), m);
      },
      crate(g, p, m) {
        const [w, h, d] = p.size; box(g, w, h, d, m, 0, 0, 0);
        const e = 0.06, dark = M.iron;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, e, h, e, dark, sx * (w / 2 - e / 2), 0, sz * (d / 2 - e / 2));
      },
      sign(g, p, m) {
        const [w, h] = p.size; box(g, w, h, 0.12, m, 0, 0, 0);
        put(g, new THREE.BoxGeometry(w * 0.85, h * 0.6, 0.02), mat(p.glow, "glowCool"), 0, h / 2, 0.07);
      },
    };
    // a sensible material when the part names none
    const FALLBACK = { lamp: "iron", railing: "iron", pipe: "iron", window: "wood", door: "wood", crate: "wood", bench: "wood", sign: "iron" };
    // pos for railing / pipe is an offset (their points are already placed)
    for (const p of spec.parts || []) {
      const fn = T[p.type]; if (!fn) continue;
      const g = new THREE.Group();
      const [x, y, z] = p.pos || [0, 0, 0]; g.position.set(x, y, z);
      if (Array.isArray(p.rot)) g.rotation.set(p.rot[0] * D, p.rot[1] * D, p.rot[2] * D);
      else if (p.rot) g.rotation.y = p.rot * D;
      fn(g, p, mat(p.mat, FALLBACK[p.type] || "stone"));
      root.add(g);
    }
    return root;
  }
  // Merge a built prop into one mesh per material, so hundreds of props stay
  // fast in the city (a prop of 60 pieces becomes ~4 draw calls).
  function mergeProp(THREE, group) {
    group.updateMatrixWorld(true);
    const byMat = new Map();
    group.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(g);
    });
    const out = new THREE.Group();
    for (const [m, geos] of byMat) {
      let n = 0; for (const g of geos) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
      let o = 0;
      for (const g of geos) {
        pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
        o += g.attributes.position.count; g.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      geo.computeBoundingSphere();
      out.add(new THREE.Mesh(geo, m));
    }
    return out;
  }

  // A scene is a parts list that may also use finished props:
  // {"type": "prop", "use": "old-well-2", "pos": [...], "rot": deg}. library maps
  // ids to their parts-list specs.
  function buildScene(THREE, scene, library) {
    const root = buildProp(THREE, { materials: scene.materials, parts: (scene.parts || []).filter(p => p.type !== "prop") });
    for (const p of scene.parts || []) {
      if (p.type !== "prop" || !library[p.use]) continue;
      const g = buildProp(THREE, library[p.use]);
      const [x, y, z] = p.pos || [0, 0, 0]; g.position.set(x, y, z);
      if (Array.isArray(p.rot)) g.rotation.set(p.rot[0] * D, p.rot[1] * D, p.rot[2] * D);
      else if (p.rot) g.rotation.y = p.rot * D;
      root.add(g);
    }
    return root;
  }

  window.buildProp = buildProp;
  window.mergeProp = mergeProp;
  window.buildScene = buildScene;
})();
