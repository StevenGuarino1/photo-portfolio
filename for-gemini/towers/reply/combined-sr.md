FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    const cityU = { uNight: { value: 0 }, uTime: { value: 0 }, uD: { value: D }, uP: { value: P }, uYou: { value: new THREE.Vector4(0, 0, 0, 0) } };
=======
    const cityU = { uNight: { value: 0 }, uTime: { value: 0 }, uD: { value: D }, uP: { value: P }, uYou: { value: new THREE.Vector4(0, 0, 0, 0) }, uTowerEye: { value: new THREE.Vector3(1e9, 1e9, 0) } };
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    // Shared building fragment shader (used by both instanced boxes & extruded irregular polygons)
    const patchBldFragment = (sh) => {
      Object.assign(sh.uniforms, { tBrC: { value: TX.brick_col }, tBrN: { value: TX.brick_nrm }, tPlC: { value: TX.plaster_col }, tPlN: { value: TX.plaster_nrm }, tCoC: { value: TX.concrete_col }, tCoN: { value: TX.concrete_nrm } });
      Object.assign(sh.uniforms, cityU);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vCP;
        varying vec3 vCN;
        varying vec2 vSeed;
        varying float vStyle;
        varying float vTop;
        varying float vBase;
        varying float vFoot;
        uniform float uNight;
        uniform sampler2D tBrC, tBrN, tPlC, tPlN, tCoC, tCoN;
        float cHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float cNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(cHash(vec3(i, 7.0)), cHash(vec3(i + vec2(1.0, 0.0), 7.0)), f.x), mix(cHash(vec3(i + vec2(0.0, 1.0), 7.0)), cHash(vec3(i + vec2(1.0), 7.0)), f.x), f.y);
        }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
=======
    // Shared building fragment shader (used by both instanced boxes & extruded irregular polygons)
    const patchBldFragment = (sh) => {
      Object.assign(sh.uniforms, { tBrC: { value: TX.brick_col }, tBrN: { value: TX.brick_nrm }, tPlC: { value: TX.plaster_col }, tPlN: { value: TX.plaster_nrm }, tCoC: { value: TX.concrete_col }, tCoN: { value: TX.concrete_nrm } });
      Object.assign(sh.uniforms, cityU);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vCP;
        varying vec3 vCN;
        varying vec2 vSeed;
        varying vec3 vSwap;
        varying float vStyle;
        varying float vTop;
        varying float vBase;
        varying float vFoot;
        uniform float uNight;
        uniform vec3 uTowerEye;
        uniform sampler2D tBrC, tBrN, tPlC, tPlN, tCoC, tCoN;
        float cHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float cBayer4(vec2 p) {
          vec2 c = floor(mod(p, 4.0)), c0 = mod(c, 2.0), c1 = floor(c * 0.5);
          return (abs(c0.x - c0.y) * 8.0 + c0.y * 4.0 + abs(c1.x - c1.y) * 2.0 + c1.y + 0.5) / 16.0;
        }
        float cNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(cHash(vec3(i, 7.0)), cHash(vec3(i + vec2(1.0, 0.0), 7.0)), f.x), mix(cHash(vec3(i + vec2(0.0, 1.0), 7.0)), cHash(vec3(i + vec2(1.0), 7.0)), f.x), f.y);
        }`)
        .replace("#include <clipping_planes_fragment>", `if (uTowerEye.z > 0.5 && vSwap.z > 0.5) {
          float swD = length(vSwap.xy - uTowerEye.xy) - vSwap.z;
          if (swD < 265.0) {
            float swT = smoothstep(235.0, 265.0, swD);
            if (cBayer4(gl_FragCoord.xy) >= swT) discard;
          }
        }
#include <clipping_planes_fragment>`)
        .replace("#include <color_fragment>", `#include <color_fragment>
>>>>>>> REPLACE


FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      mat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec2 vSeed;\nattribute float aStyle;\nattribute float aGround;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          vCP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          vFoot = instanceMatrix[3].y;
          vCN = normalize(mat3(instanceMatrix) * objectNormal);
          vSeed = instanceMatrix[3].xz;
          vStyle = aStyle;
          vBase = aGround > 1.0 ? aGround - 10000.0 : instanceMatrix[3].y;
          vTop = instanceMatrix[3].y + length(instanceMatrix[1].xyz);`);
        patchBldFragment(sh);
      };
      mat.customProgramCacheKey = () => "cityBlds10";
      C.bldMat = mat;
      geo.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => o.style ?? 1)), 1));
      geo.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => (o.gy != null ? o.gy - 1.5 + 10000 : 0))), 1));
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, boxes.length));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
      const col = new THREE.Color();
      const rc = rng(911), shade = new Map();
      boxes.forEach((o, k) => {
        const [x, z] = toXZ(o.u, o.v);
        q.setFromAxisAngle(Y1, rotFor(o.a));
        m4.compose(pos.set(x, o.y0, z), q, sc.set(o.sx, o.y1 - o.y0, o.sz));
        mesh.setMatrixAt(k, m4);
        const key = o.top || o;
        if (!shade.has(key)) shade.set(key, [(rc() - 0.5) * 0.03, (rc() - 0.5) * 0.12, (rc() - 0.5) * 0.12]);
        const [dh, ds, dl] = shade.get(key);
        mesh.setColorAt(k, col.setHex(o.tone).offsetHSL(dh, ds, dl));
      });
=======
      mat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec2 vSeed;\nvarying vec3 vSwap;\nattribute float aStyle;\nattribute float aGround;\nattribute vec3 aSwap;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          vCP = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          vFoot = instanceMatrix[3].y;
          vCN = normalize(mat3(instanceMatrix) * objectNormal);
          vSeed = instanceMatrix[3].xz;
          vSwap = aSwap;
          vStyle = aStyle;
          vBase = aGround > 1.0 ? aGround - 10000.0 : instanceMatrix[3].y;
          vTop = instanceMatrix[3].y + length(instanceMatrix[1].xyz);`);
        patchBldFragment(sh);
      };
      mat.customProgramCacheKey = () => "cityBlds11";
      C.bldMat = mat;
      geo.setAttribute("aStyle", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => o.style ?? 1)), 1));
      geo.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((o) => (o.gy != null ? o.gy - 1.5 + 10000 : 0))), 1));
      const swapBoxA = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, boxes.length) * 3), 3);
      geo.setAttribute("aSwap", swapBoxA);
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, boxes.length));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
      const col = new THREE.Color();
      const rc = rng(911), shade = new Map();
      boxes.forEach((o, k) => {
        const [x, z] = toXZ(o.u, o.v);
        q.setFromAxisAngle(Y1, rotFor(o.a));
        m4.compose(pos.set(x, o.y0, z), q, sc.set(o.sx, o.y1 - o.y0, o.sz));
        mesh.setMatrixAt(k, m4);
        const key = o.top || o;
        if (!shade.has(key)) shade.set(key, [(rc() - 0.5) * 0.03, (rc() - 0.5) * 0.12, (rc() - 0.5) * 0.12]);
        const [dh, ds, dl] = shade.get(key);
        mesh.setColorAt(k, col.setHex(o.tone).offsetHSL(dh, ds, dl));
        if (o.lot && (o.top || o.lot.boxColor == null)) { o.lot.boxColor = col.getHex(); o.lot.boxStyle = o.style; }
      });
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      {
        const byLot = new Map(), keep = new Map(), Z = new THREE.Matrix4().makeScale(0, 0, 0), tmp = new THREE.Matrix4();
        const note = (im, list) => list.forEach((o, k) => { if (!o.lot) return; if (!byLot.has(o.lot)) byLot.set(o.lot, []); byLot.get(o.lot).push([im, k]); });
        note(mesh, boxes);
        if (C.roofsMesh) note(C.roofsMesh, C.roofed);
        C.setLotBoxes = (lot, visible) => {
          if (lot.poly) { C.setPolyLot?.(lot, visible); return; }
          for (const [im, k] of byLot.get(lot) || []) {
            const key = im.id + ":" + k;
            if (!visible) { if (!keep.has(key)) { im.getMatrixAt(k, tmp); keep.set(key, tmp.clone()); } im.setMatrixAt(k, Z); }
            else if (keep.has(key)) { im.setMatrixAt(k, keep.get(key)); keep.delete(key); }
            im.instanceMatrix.needsUpdate = true;
          }
        };
      }
=======
      {
        const byLot = new Map(), keep = new Map(), Z = new THREE.Matrix4().makeScale(0, 0, 0), tmp = new THREE.Matrix4();
        const note = (im, list) => list.forEach((o, k) => { if (!o.lot) return; if (!byLot.has(o.lot)) byLot.set(o.lot, []); byLot.get(o.lot).push([im, k]); });
        note(mesh, boxes);
        if (C.roofsMesh) note(C.roofsMesh, C.roofed);
        C.noteLotMesh = note;
        C.markTowerSwap = (lot, cx, cz, rad) => {
          if (lot.poly) C.markPolySwap?.(lot, cx, cz, rad);
          for (const [im, k] of byLot.get(lot) || []) {
            if (im === mesh) { swapBoxA.setXYZ(k, cx, cz, rad); swapBoxA.needsUpdate = true; }
          }
        };
        C.setLotBoxes = (lot, visible) => {
          if (lot.poly) C.setPolyLot?.(lot, visible);
          for (const [im, k] of byLot.get(lot) || []) {
            const key = im.id + ":" + k;
            if (!visible) { if (!keep.has(key)) { im.getMatrixAt(k, tmp); keep.set(key, tmp.clone()); } im.setMatrixAt(k, Z); }
            else if (keep.has(key)) { im.setMatrixAt(k, keep.get(key)); keep.delete(key); }
            im.instanceMatrix.needsUpdate = true;
          }
        };
      }
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
        const st = styleOf(pl.dd.id, pl.dd.id === "down" && pl.h > 95 && rp() < 0.5);
        col.setHex(pl.tone).offsetHSL((rp() - 0.5) * 0.03, (rp() - 0.5) * 0.12, (rp() - 0.5) * 0.12);
        const y0 = pl.b, y1 = pl.t, g0 = pl.gy - 1.5;
=======
        const st = styleOf(pl.dd.id, pl.dd.id === "down" && pl.h > 95 && rp() < 0.5);
        col.setHex(pl.tone).offsetHSL((rp() - 0.5) * 0.03, (rp() - 0.5) * 0.12, (rp() - 0.5) * 0.12);
        pl.boxColor = col.getHex(); pl.boxStyle = st;
        const y0 = pl.b, y1 = pl.t, g0 = pl.gy - 1.5;
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      const hideA = new THREE.Float32BufferAttribute(new Float32Array(pPos.length / 3), 1);
      pg.setAttribute("aHide", hideA);
      C.setPolyLot = (pl, visible) => {
        if (!pl.vr) return;
        hideA.array.fill(visible ? 0 : 1, pl.vr[0], pl.vr[1]);
        hideA.needsUpdate = true;
      };
      const pMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, metalness: 0.1 }), "cityBldsPoly", kU);
      const pPrev = pMat.onBeforeCompile;
      pMat.onBeforeCompile = (sh, rr) => {
        pPrev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nattribute vec2 aSeed;\nattribute float aStyle;\nattribute float aGround;\nattribute float aTop;\nattribute float aFoot;\nattribute float aHide;\nvarying vec2 vSeed;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          if (aHide > 0.5) transformed = vec3(0.0);
          vCP = transformed;
          vCN = normalize(objectNormal);
          vSeed = aSeed;
          vStyle = aStyle;
          vBase = aGround;
          vTop = aTop;
          vFoot = aFoot;`);
        patchBldFragment(sh);
      };
      pMat.customProgramCacheKey = () => "cityBldsPoly1";
=======
      const hideA = new THREE.Float32BufferAttribute(new Float32Array(pPos.length / 3), 1);
      pg.setAttribute("aHide", hideA);
      const swapPolyA = new THREE.Float32BufferAttribute(new Float32Array(pPos.length), 3);
      pg.setAttribute("aSwap", swapPolyA);
      C.setPolyLot = (pl, visible) => {
        if (!pl.vr) return;
        hideA.array.fill(visible ? 0 : 1, pl.vr[0], pl.vr[1]);
        hideA.needsUpdate = true;
      };
      C.markPolySwap = (pl, cx, cz, rad) => {
        if (!pl.vr) return;
        for (let i = pl.vr[0]; i < pl.vr[1]; i++) swapPolyA.setXYZ(i, cx, cz, rad);
        swapPolyA.needsUpdate = true;
      };
      const pMat = farLayer(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, metalness: 0.1 }), "cityBldsPoly", kU);
      const pPrev = pMat.onBeforeCompile;
      pMat.onBeforeCompile = (sh, rr) => {
        pPrev(sh, rr);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec3 vSwap;\nattribute vec2 aSeed;\nattribute float aStyle;\nattribute float aGround;\nattribute float aTop;\nattribute float aFoot;\nattribute float aHide;\nattribute vec3 aSwap;\nvarying vec2 vSeed;\nvarying float vStyle;\nvarying float vTop;\nvarying float vBase;\nvarying float vFoot;").replace("#include <begin_vertex>", `#include <begin_vertex>
          if (aHide > 0.5) transformed = vec3(0.0);
          vCP = transformed;
          vCN = normalize(objectNormal);
          vSeed = aSeed;
          vSwap = aSwap;
          vStyle = aStyle;
          vBase = aGround;
          vTop = aTop;
          vFoot = aFoot;`);
        patchBldFragment(sh);
      };
      pMat.customProgramCacheKey = () => "cityBldsPoly2";
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
        for (let k = 0; k < n; k++) {
          const w = 2 + r() * 4, d = 2 + r() * 4;
          huts.push({ p: at((r() - 0.5) * (o.sx - w - 2), (r() - 0.5) * (o.sz - d - 2)), a: o.a, w, d, h: 1.4 + r() * 2.6, y: o.y1 });
        }
        if (l.dd.id === "old" && r() < 0.3) tanks.push({ p: at((r() - 0.5) * o.sx * 0.5, (r() - 0.5) * o.sz * 0.5), y: o.y1 });
        if (l.dd.id === "down" && l.h > 150 && r() < 0.45) masts.push({ p: at(0, 0), y: o.y1, h: 20 + r() * 50 });
      }
      for (const pl of polyLots) {
        if (pl.h < 10 || pl.dd.id === "old") continue;
        huts.push({ p: [pl.u, pl.v], a: pl.a, w: 2.5 + r() * 3, d: 2.5 + r() * 3, h: 1.5 + r() * 2.2, y: pl.t });
        if (pl.dd.id === "down" && pl.h > 150 && r() < 0.4) masts.push({ p: [pl.u, pl.v], y: pl.t, h: 20 + r() * 45 });
      }
=======
        for (let k = 0; k < n; k++) {
          const w = 2 + r() * 4, d = 2 + r() * 4;
          huts.push({ p: at((r() - 0.5) * (o.sx - w - 2), (r() - 0.5) * (o.sz - d - 2)), a: o.a, w, d, h: 1.4 + r() * 2.6, y: o.y1, lot: l });
        }
        if (l.dd.id === "old" && r() < 0.3) tanks.push({ p: at((r() - 0.5) * o.sx * 0.5, (r() - 0.5) * o.sz * 0.5), y: o.y1 });
        if (l.dd.id === "down" && l.h > 150 && r() < 0.45) masts.push({ p: at(0, 0), y: o.y1, h: 20 + r() * 50, lot: l });
      }
      for (const pl of polyLots) {
        if (pl.h < 10 || pl.dd.id === "old") continue;
        huts.push({ p: [pl.u, pl.v], a: pl.a, w: 2.5 + r() * 3, d: 2.5 + r() * 3, h: 1.5 + r() * 2.2, y: pl.t, lot: pl });
        if (pl.dd.id === "down" && pl.h > 150 && r() < 0.4) masts.push({ p: [pl.u, pl.v], y: pl.t, h: 20 + r() * 45, lot: pl });
      }
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
      masts.forEach((o, k) => {
        const [x, z] = toXZ(...o.p);
        mm.setMatrixAt(k, m4.makeScale(1, o.h, 1).setPosition(x, o.y, z));
        bm.setMatrixAt(k, m4.makeTranslation(x, o.y + o.h, z));
      });
      add(mm, 0);
      add(bm, 0);
    }
=======
      masts.forEach((o, k) => {
        const [x, z] = toXZ(...o.p);
        mm.setMatrixAt(k, m4.makeScale(1, o.h, 1).setPosition(x, o.y, z));
        bm.setMatrixAt(k, m4.makeTranslation(x, o.y + o.h, z));
      });
      add(mm, 0);
      add(bm, 0);
      C.noteLotMesh?.(hm, huts);
      C.noteLotMesh?.(mm, masts);
      C.noteLotMesh?.(bm, masts);
    }
>>>>>>> REPLACE

FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
    // (Claude, 12-06) Real houses in the Old Quarter, streamed in round you (?kit=0: boxes only).
    const kit = /[?&]kit=0/.test(location.search) ? null : kitHouses({
      lots: [...lots, ...polyLots].filter((l) => l.dd.id === "old"), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes: C.setLotBoxes,
    });
    C.kit = kit;
    const setMode = (far) => {
      kU.value = far ? 16 : 1;
      for (const p of parts) p.renderOrder = far ? -8.7 + p.userData.order * 0.1 : p.userData.order * 5;
    };
    setMode(true);
    let far = true;
    return {
      C,
      root,
      get near() { return !far; },
      update(t, nightK, sunDir) {
        const d = camera.position.distanceTo(root.position);
        const want = d > C.R + 2500;
        if (want !== far) { far = want; setMode(far); }
        kit?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
=======
    // (Claude, 12-06) Real houses in the Old Quarter, streamed in round you (?kit=0: boxes only).
    const kit = /[?&]kit=0/.test(location.search) ? null : kitHouses({
      lots: [...lots, ...polyLots].filter((l) => l.dd.id === "old"), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes: C.setLotBoxes,
    });
    C.kit = kit;
    // Real skyscrapers in Downtown, streamed in round you (?towers=0: boxes only).
    const towers = /[?&]towers=0/.test(location.search) ? null : skyTowers({
      lots: [...lots, ...polyLots].filter((l) => l.dd.id === "down"), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes: C.setLotBoxes, cityU, markSwap: C.markTowerSwap,
    });
    C.towers = towers;
    const setMode = (far) => {
      kU.value = far ? 16 : 1;
      for (const p of parts) p.renderOrder = far ? -8.7 + p.userData.order * 0.1 : p.userData.order * 5;
    };
    setMode(true);
    let far = true;
    return {
      C,
      root,
      get near() { return !far; },
      update(t, nightK, sunDir) {
        const d = camera.position.distanceTo(root.position);
        const want = d > C.R + 2500;
        if (want !== far) { far = want; setMode(far); }
        kit?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
        towers?.update(camera.position.x - root.position.x, camera.position.z - root.position.z, d < C.R + 400);
>>>>>>> REPLACE

### Summary
- **New `33t-towers.js`**:
  - `towerPlan(lot, seed, opts)` generates deterministic, grounded near-future skyscrapers matching each lot's exact `h`, `b`, `t`, footprint, and far-box palette: 2–5 storey podium with recessed double-height warm-lit lobby, perimeter colonnade, warm timber soffit/fins, and entrance canopy; 5 shaft archetypes picked by hash + height (glass curtain wall with mullions & express bands, banded pale concrete + glass, setback wedding-cake with planted terraces & small trees, 8-sided chamfered-corner slab, and lofted gentle-twist or tapered angled-crown tower); and 4 crown treatments (rooftop garden, lit architectural fins, louvered plant room, and slim masts with blinking red aircraft beacons on the tallest 4 Downtown towers).
  - Polygon lots in Downtown are fitted cleanly inside `lot.poly` (`fitTowerFootprint`) and never poke into streets or neighbouring lots; slivers that don't fit keep their extruded boxes.
  - Streams near towers in at ~250 m (drop at ~310 m) using 11 `InstancedMesh` pools + 2 merged loft meshes (**13 draw calls total**, well under 60 draw calls and ~200k–280k tris at street level).
  - Night lighting uses `cityU.uNight` / `cityU.uTime` (~30% of office/apartment suites lit in mixed warm/cool tones, warm lobbies, lit architectural crowns, pulsing red aircraft beacons).
  - Leaves base pavement clear and calls the no-op `placeProp(slot)` hook for 2–4 perimeter spots per lot.
  - Exposes `settled` (`true`), `progress` (`1`), `count`, and `update(x, z, near)`.
- **`33g-skycity-gemini.js` patches**:
  - Preserves all lot heights, footprints, and `r()` call sequences untouched.
  - Records each lot's shaded `boxColor`/`boxStyle`, adds complementary 4×4 Bayer dither crossfading over 235–265 m (`uTowerEye`, `aSwap`, `C.markTowerSwap`), registers rooftop huts/masts/beacons with `C.noteLotMesh` so they hide cleanly when a near tower swaps in, and wires `skyTowers` next to `kitHouses` with `?towers=0` override.

END OF ROUND 8