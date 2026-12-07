  // What the Wedge needs to know about the world (Claude, 12-07). Kept apart from the flight code
  // (36c-wedge.js, Gemini) so that file never needs the city's internals.
  //   hit(x, y, z, r)   -> null, or { x, z, nx, nz, depth }: pushed-out position + wall normal, for a
  //                        sphere of radius r against every building footprint (C.solid) and wall line
  //                        (C.lines: parapets, railings, the apartment). Lobby/world coordinates.
  //   ground(x, z, y)   -> height of the walkable surface under (x, z) at about height y (lobby floor()).
  //   pad()             -> { x, y, z, yaw }: the Wedge pad off the apartment terrace (nose along yaw).
  //   cityTop           -> rough top of the tallest buildings (m), for an altitude cap if wanted.
  function makeWedgeWorld({ C, floor }) {
    const D = C.D, P = C.P, OX = C.x, OY = C.y, OZ = C.z;
    const toUV = (x, z) => { const a = x - OX, b = z - OZ; return [a * D.x + b * D.y, a * P.x + b * P.y]; };
    const uvToXZ = (u, v) => [OX + D.x * u + P.x * v, OZ + D.y * u + P.y * v];

    // Every vertical edge as a segment with a height range, in city uv (metres; uv is a rotation of xz).
    const segs = []; // [u0, v0, u1, v1, yLo, yHi] (yLo/yHi in lobby y)
    let cityTop = 0;
    for (const o of C.solid) {
      const n = o.c.length;
      for (let k = 0; k < n; k++) { const a = o.c[k], b = o.c[(k + 1) % n]; segs.push([a[0], a[1], b[0], b[1], o.b + OY, o.t + OY]); }
      cityTop = Math.max(cityTop, o.t + OY);
    }
    for (const [u0, v0, u1, v1, lo, hi] of C.lines) segs.push([u0, v0, u1, v1, lo + OY, hi + OY]);

    // Uniform grid over uv so a query only looks at nearby segments.
    const CELL = 40, grid = new Map();
    const key = (i, j) => i * 100003 + j;
    segs.forEach((s, idx) => {
      const i0 = Math.floor(Math.min(s[0], s[2]) / CELL), i1 = Math.floor(Math.max(s[0], s[2]) / CELL);
      const j0 = Math.floor(Math.min(s[1], s[3]) / CELL), j1 = Math.floor(Math.max(s[1], s[3]) / CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const k = key(i, j); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(idx);
      }
    });

    const seen = new Set();
    function hit(x, y, z, r) {
      let [u, v] = toUV(x, z);
      let pushed = false, nU = 0, nV = 0, deepest = 0;
      // a few relaxation passes so corners resolve cleanly
      for (let pass = 0; pass < 3; pass++) {
        let moved = false;
        seen.clear();
        const i0 = Math.floor((u - r) / CELL), i1 = Math.floor((u + r) / CELL);
        const j0 = Math.floor((v - r) / CELL), j1 = Math.floor((v + r) / CELL);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const list = grid.get(key(i, j)); if (!list) continue;
          for (const idx of list) {
            if (seen.has(idx)) continue; seen.add(idx);
            const s = segs[idx];
            if (y + r < s[4] || y - r > s[5]) continue;
            const ex = s[2] - s[0], ey = s[3] - s[1], L2 = ex * ex + ey * ey || 1e-9;
            const t = Math.max(0, Math.min(1, ((u - s[0]) * ex + (v - s[1]) * ey) / L2));
            const cx = s[0] + ex * t, cy = s[1] + ey * t;
            let dx = u - cx, dy = v - cy; const d = Math.hypot(dx, dy);
            if (d >= r) continue;
            if (d < 1e-6) { const L = Math.sqrt(L2); dx = -ey / L; dy = ex / L; } else { dx /= d; dy /= d; }
            const depth = r - d;
            u += dx * depth; v += dy * depth;
            if (depth > deepest) { deepest = depth; nU = dx; nV = dy; }
            pushed = moved = true;
          }
        }
        if (!moved) break;
      }
      if (!pushed) return null;
      const [px, pz] = uvToXZ(u, v);
      // normal back to xz (uv basis is orthonormal)
      const nx = D.x * nU + P.x * nV, nz = D.y * nU + P.y * nV;
      return { x: px, z: pz, nx, nz, depth: deepest };
    }

    const padPos = new THREE.Vector3(), padQ = new THREE.Quaternion(), fwd = new THREE.Vector3();
    function pad() {
      const m = C.skyWell?.wedgePad;
      if (!m) return null;
      m.updateWorldMatrix(true, false);
      m.getWorldPosition(padPos); m.getWorldQuaternion(padQ);
      fwd.set(0, 0, 1).applyQuaternion(padQ);
      return { x: padPos.x, y: padPos.y, z: padPos.z, yaw: Math.atan2(fwd.x, fwd.z) };
    }

    return { hit, ground: (x, z, y) => floor(x, z, y), pad, cityTop };
  }
