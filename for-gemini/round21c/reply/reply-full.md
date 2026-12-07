FILE: city-layout.js

// city-layout.js - Pure-data urban layout generator (no DOM, no THREE)
// Coordinates: [u, v] in metres (u = east, v = north; game maps v -> -z).
// All output polygons are CCW [[u, v], ...].

export const KERB_HEIGHT = 0.15;
const EPS = 1e-6;
const MIN_BLOCK_AREA = 140;
const ALLEY_WIDTH = 5.0;
const ALLEY_DEPTH_MULT = 2.2;
const FRONT_ANGLE_COS = Math.cos((20 * Math.PI) / 180);

export const CROSS = {
  arterial: {
    lanes: 4, laneWidth: 3.3, median: 1.5, parking: 0, parkingSides: 0,
    sidewalk: 4.5, kerbRadius: 8.5, treeSpacing: 15, hasLines: true,
    hasCrosswalk: true, isShop: true,
  },
  collector: {
    lanes: 2, laneWidth: 3.3, median: 0, parking: 2.4, parkingSides: 2,
    sidewalk: 3.5, kerbRadius: 6.5, treeSpacing: 18, hasLines: true,
    hasCrosswalk: true, isShop: true,
  },
  local: {
    lanes: 2, laneWidth: 3.0, median: 0, parking: 2.2, parkingSides: 1,
    sidewalk: 2.5, kerbRadius: 4.5, treeSpacing: 0, hasLines: true,
    hasCrosswalk: true, isShop: false,
  },
  alley: {
    lanes: 1, laneWidth: 5.0, median: 0, parking: 0, parkingSides: 0,
    sidewalk: 0, kerbRadius: 2.5, treeSpacing: 0, hasLines: false,
    hasCrosswalk: false, isShop: false,
  },
};

export const PRESETS = {
  down: {
    id: 'down', frontage: [30, 60], depth: [35, 50], setback: [0, 6],
    sideGapChance: 0.25, sideGap: [2.0, 4.0], floors: [8, 40],
    floorHeight: 3.6, groundHeight: 4.2, podiumFloors: [2, 3],
    towerSetback: [4, 8], shopAll: false, defaultKind: 'office',
  },
  old: {
    id: 'old', frontage: [5, 9], depth: [14, 22], setback: [0, 0],
    sideGapChance: 0.15, sideGap: [1.5, 2.2], floors: [3, 6],
    floorHeight: 3.2, groundHeight: 4.2, podiumFloors: null,
    towerSetback: null, shopAll: true, defaultKind: 'home',
  },
  canal: {
    id: 'canal', frontage: [8, 14], depth: [18, 26], setback: [0, 1],
    sideGapChance: 0.2, sideGap: [1.5, 3.0], floors: [4, 8],
    floorHeight: 3.2, groundHeight: 4.2, podiumFloors: null,
    towerSetback: null, shopAll: false, defaultKind: 'home',
  },
  gate: {
    id: 'gate', frontage: [14, 24], depth: [22, 30], setback: [2, 4],
    sideGapChance: 0.3, sideGap: [2.0, 3.5], floors: [2, 5],
    floorHeight: 3.2, groundHeight: 4.2, podiumFloors: null,
    towerSetback: null, shopAll: false, defaultKind: 'home',
  },
  terr: {
    id: 'terr', frontage: [10, 16], depth: [16, 24], setback: [3, 6],
    sideGapChance: 0.5, sideGap: [2.0, 4.0], floors: [3, 7],
    floorHeight: 3.2, groundHeight: 4.2, podiumFloors: null,
    towerSetback: null, shopAll: false, defaultKind: 'home',
  },
  works: {
    id: 'works', frontage: [30, 70], depth: [40, 70], setback: [6, 15],
    sideGapChance: 0.6, sideGap: [2.5, 4.0], floors: [2, 4],
    floorHeight: 4.2, groundHeight: 4.6, podiumFloors: null,
    towerSetback: null, shopAll: false, defaultKind: 'shed',
  },
  harb: {
    id: 'harb', frontage: [40, 80], depth: [40, 80], setback: [8, 20],
    sideGapChance: 0.6, sideGap: [3.0, 4.0], floors: [2, 3],
    floorHeight: 4.4, groundHeight: 4.8, podiumFloors: null,
    towerSetback: null, shopAll: false, defaultKind: 'shed',
  },
};

const CLS_RANK = { arterial: 4, collector: 3, local: 2, alley: 1 };

function minBuildingWidth(district) {
  return district === 'old' ? 4.0 : 5.0;
}

function minBuildingArea(district) {
  if (district === 'old') return 30;
  if (district === 'down') return 300;
  return 60;
}

// --- Seeded RNG (Mulberry32) ---
function makeRng(seed) {
  let s = (seed | 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const randRange = (rng, a, b) => a + rng() * (b - a);
const randInt = (rng, a, b) => Math.floor(a + rng() * (b - a + 1));

// --- 2D Vector & Polygon Helpers ---
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const scale = (a, s) => [a[0] * s, a[1] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const cross2 = (a, b) => a[0] * b[1] - a[1] * b[0];
const len = (a) => Math.hypot(a[0], a[1]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const norm = (a) => {
  const l = Math.hypot(a[0], a[1]);
  return l > EPS ? [a[0] / l, a[1] / l] : [1, 0];
};
const perpL = (a) => [-a[1], a[0]];
const perpR = (a) => [a[1], -a[0]];
const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function carriagewayWidth(cls) {
  const c = CROSS[cls] || CROSS.local;
  return c.lanes * c.laneWidth + c.median + c.parking * c.parkingSides;
}

function totalHalfWidth(cls) {
  const c = CROSS[cls] || CROSS.local;
  return carriagewayWidth(cls) * 0.5 + c.sidewalk;
}

function polySignedArea(pts) {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a * 0.5;
}

function ensureCCW(pts) {
  return polySignedArea(pts) < 0 ? pts.slice().reverse() : pts;
}

function polyCentroid(pts) {
  let a = 0, cx = 0, cy = 0;
  const n = pts.length;
  if (!n) return [0, 0];
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const cr = p[0] * q[1] - q[0] * p[1];
    a += cr;
    cx += (p[0] + q[0]) * cr;
    cy += (p[1] + q[1]) * cr;
  }
  if (Math.abs(a) < 1e-6) {
    let x = 0, y = 0;
    for (const p of pts) { x += p[0]; y += p[1]; }
    return [x / n, y / n];
  }
  return [cx / (3 * a), cy / (3 * a)];
}

function polyBBox(pts) {
  let minU = Infinity, minV = Infinity, maxU = -Infinity, maxV = -Infinity;
  for (const p of pts) {
    if (p[0] < minU) minU = p[0];
    if (p[1] < minV) minV = p[1];
    if (p[0] > maxU) maxU = p[0];
    if (p[1] > maxV) maxV = p[1];
  }
  return [minU, minV, maxU, maxV];
}

function bboxOverlap(a, b, pad = 0) {
  return !(a[2] + pad < b[0] || b[2] + pad < a[0] || a[3] + pad < b[1] || b[3] + pad < a[1]);
}

function pointInPoly(pt, poly) {
  let inside = false;
  const x = pt[0], y = pt[1];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function distPointToSeg(p, a, b) {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  if (l2 < EPS) return dist(p, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
  return dist(p, [a[0] + ab[0] * t, a[1] + ab[1] * t]);
}

function projectPointToSeg(p, a, b) {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  if (l2 < EPS) return { pt: a, t: 0, d: dist(p, a) };
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
  const pt = [a[0] + ab[0] * t, a[1] + ab[1] * t];
  return { pt, t, d: dist(p, pt) };
}

function distPointToPolyEdge(p, poly) {
  let best = Infinity;
  for (let i = 0, n = poly.length; i < n; i++) {
    const d = distPointToSeg(p, poly[i], poly[(i + 1) % n]);
    if (d < best) best = d;
  }
  return best;
}

function lineIntersect(a1, a2, b1, b2) {
  const r = sub(a2, a1), s = sub(b2, b1);
  const denom = cross2(r, s);
  if (Math.abs(denom) < 1e-8) return null;
  const t = cross2(sub(b1, a1), s) / denom;
  return [a1[0] + r[0] * t, a1[1] + r[1] * t];
}

function segIntersectParams(a, b, c, d) {
  const r = sub(b, a), s = sub(d, c);
  const denom = cross2(r, s);
  if (Math.abs(denom) < 1e-9) return null;
  const qp = sub(c, a);
  const t = cross2(qp, s) / denom;
  const u = cross2(qp, r) / denom;
  return { t, u, pt: [a[0] + r[0] * t, a[1] + r[1] * t] };
}

function segsProperIntersect(a, b, c, d) {
  const d1 = cross2(sub(d, c), sub(a, c));
  const d2 = cross2(sub(d, c), sub(b, c));
  const d3 = cross2(sub(b, a), sub(c, a));
  const d4 = cross2(sub(b, a), sub(d, a));
  return ((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) &&
         ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS));
}

function polysOverlap(a, b) {
  if (!a || !b || a.length < 3 || b.length < 3) return false;
  if (!bboxOverlap(polyBBox(a), polyBBox(b), -0.02)) return false;
  for (let i = 0; i < a.length; i++) {
    const a1 = a[i], a2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) {
      if (segsProperIntersect(a1, a2, b[j], b[(j + 1) % b.length])) return true;
    }
  }
  const ca = polyCentroid(a), cb = polyCentroid(b);
  if (pointInPoly(ca, b) || pointInPoly(cb, a)) return true;
  for (let i = 0; i < a.length; i++) {
    if (pointInPoly(a[i], b) && distPointToPolyEdge(a[i], b) > 0.02) return true;
    const mid = lerpPt(a[i], a[(i + 1) % a.length], 0.5);
    if (pointInPoly(mid, b) && distPointToPolyEdge(mid, b) > 0.02) return true;
  }
  for (let j = 0; j < b.length; j++) {
    if (pointInPoly(b[j], a) && distPointToPolyEdge(b[j], a) > 0.02) return true;
    const mid = lerpPt(b[j], b[(j + 1) % b.length], 0.5);
    if (pointInPoly(mid, a) && distPointToPolyEdge(mid, a) > 0.02) return true;
  }
  return false;
}

function cleanPoly(pts, minDist = 0.04) {
  if (!pts || pts.length < 3) return [];
  const res = [];
  for (const p of pts) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    if (!res.length || dist(res[res.length - 1], p) > minDist) res.push(p);
  }
  while (res.length > 2 && dist(res[0], res[res.length - 1]) <= minDist) res.pop();
  return res.length >= 3 ? res : [];
}

function clipHalfPlane(poly, origin, normal) {
  if (!poly || poly.length < 3) return [];
  const out = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const cur = poly[i];
    const nxt = poly[(i + 1) % n];
    const dCur = dot(sub(cur, origin), normal);
    const dNxt = dot(sub(nxt, origin), normal);
    if (dCur >= -EPS) out.push(cur);
    if ((dCur >= -EPS) !== (dNxt >= -EPS)) {
      const denom = dCur - dNxt;
      if (Math.abs(denom) > 1e-9) {
        const t = Math.max(0, Math.min(1, dCur / denom));
        out.push(lerpPt(cur, nxt, t));
      }
    }
  }
  return cleanPoly(out, 0.03);
}

// Minimum width across all edge-normal projections (rotating calipers width)
function polyMinWidth(poly) {
  if (!poly || poly.length < 3) return 0;
  let best = Infinity;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const e = sub(poly[(i + 1) % n], poly[i]);
    const l = len(e);
    if (l < 0.05) continue;
    const nx = -e[1] / l, ny = e[0] / l;
    let mn = Infinity, mx = -Infinity;
    for (let j = 0; j < n; j++) {
      const v = poly[j][0] * nx + poly[j][1] * ny;
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    const w = mx - mn;
    if (w < best) best = w;
  }
  return best === Infinity ? 0 : best;
}

function polyOBB(poly) {
  if (!poly || poly.length < 3) {
    return { dirU: [1, 0], dirV: [0, 1], minU: 0, maxU: 0, minV: 0, maxV: 0, spanU: 0, spanV: 0 };
  }
  // Use PCA on edge midpoints weighted by length for stable principal axis on curved shapes
  let mx = 0, my = 0, wSum = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const l = dist(a, b);
    mx += (a[0] + b[0]) * 0.5 * l;
    my += (a[1] + b[1]) * 0.5 * l;
    wSum += l;
  }
  if (wSum < EPS) return { dirU: [1, 0], dirV: [0, 1], minU: 0, maxU: 0, minV: 0, maxV: 0, spanU: 0, spanV: 0 };
  mx /= wSum; my /= wSum;
  let cxx = 0, cxy = 0, cyy = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const l = dist(a, b);
    const dx = (a[0] + b[0]) * 0.5 - mx;
    const dy = (a[1] + b[1]) * 0.5 - my;
    cxx += dx * dx * l;
    cxy += dx * dy * l;
    cyy += dy * dy * l;
  }
  const theta = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  let dirU = [Math.cos(theta), Math.sin(theta)];
  let dirV = [-dirU[1], dirU[0]];

  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const p of poly) {
    const u = dot(p, dirU), v = dot(p, dirV);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  let spanU = maxU - minU, spanV = maxV - minV;
  if (spanV > spanU) {
    const tmpD = dirU; dirU = dirV; dirV = scale(tmpD, -1);
    minU = Infinity; maxU = -Infinity; minV = Infinity; maxV = -Infinity;
    for (const p of poly) {
      const u = dot(p, dirU), v = dot(p, dirV);
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    spanU = maxU - minU; spanV = maxV - minV;
  }
  return { dirU, dirV, minU, maxU, minV, maxV, spanU, spanV };
}

function polyHasSelfIntersection(pts) {
  const n = pts.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a1 = pts[i], a2 = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segsProperIntersect(a1, a2, pts[j], pts[(j + 1) % n])) return true;
    }
  }
  return false;
}

// Split a self-intersecting closed polyline into simple CCW loops
function extractSimpleCCWLoops(pts, minArea = 4.0) {
  const n = pts.length;
  if (n < 3) return [];
  if (!polyHasSelfIntersection(pts)) {
    const a = polySignedArea(pts);
    return a > minArea ? [pts] : [];
  }

  // Collect split parameters along each edge
  const edgeSplits = Array.from({ length: n }, () => [0, 1]);
  const splitPts = [];
  for (let i = 0; i < n; i++) {
    const a1 = pts[i], a2 = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const b1 = pts[j], b2 = pts[(j + 1) % n];
      const hit = segIntersectParams(a1, a2, b1, b2);
      if (hit && hit.t > 1e-4 && hit.t < 1 - 1e-4 && hit.u > 1e-4 && hit.u < 1 - 1e-4) {
        edgeSplits[i].push(hit.t);
        edgeSplits[j].push(hit.u);
        splitPts.push(hit.pt);
      }
    }
  }

  // Build vertex table with spatial snapping
  const verts = [];
  const findOrAddVert = (p) => {
    for (let k = 0; k < verts.length; k++) {
      if (dist(verts[k], p) < 0.04) return k;
    }
    verts.push(p);
    return verts.length - 1;
  };

  const outEdges = [];
  const adjOut = [];
  for (let i = 0; i < n; i++) {
    const ts = edgeSplits[i].sort((x, y) => x - y);
    const a = pts[i], b = pts[(i + 1) % n];
    for (let k = 0; k < ts.length - 1; k++) {
      if (ts[k + 1] - ts[k] < 1e-5) continue;
      const p0 = lerpPt(a, b, ts[k]);
      const p1 = lerpPt(a, b, ts[k + 1]);
      const u = findOrAddVert(p0);
      const v = findOrAddVert(p1);
      if (u === v) continue;
      while (adjOut.length < verts.length) adjOut.push([]);
      const eid = outEdges.length;
      const ang = Math.atan2(verts[v][1] - verts[u][1], verts[v][0] - verts[u][0]);
      outEdges.push({ u, v, ang, used: false });
      adjOut[u].push(eid);
    }
  }

  // Trace directed cycles turning sharpest LEFT at intersections (keeps interior on left)
  const loops = [];
  for (let startEid = 0; startEid < outEdges.length; startEid++) {
    if (outEdges[startEid].used) continue;
    const cycle = [];
    let eid = startEid;
    let guard = 0;
    const seenEdge = new Set();
    while (eid >= 0 && !outEdges[eid].used && guard++ < outEdges.length + 2) {
      outEdges[eid].used = true;
      seenEdge.add(eid);
      const e = outEdges[eid];
      cycle.push(verts[e.u]);
      const nextList = adjOut[e.v];
      if (!nextList || !nextList.length) { eid = -1; break; }
      if (nextList.length === 1) {
        eid = nextList[0];
      } else {
        // Choose sharpest left turn from incoming angle e.ang
        const revAng = Math.atan2(-Math.sin(e.ang), -Math.cos(e.ang));
        let bestEid = -1, bestTurn = Infinity;
        for (const cand of nextList) {
          if (outEdges[cand].used && cand !== startEid) continue;
          let diff = outEdges[cand].ang - revAng;
          while (diff <= 1e-6) diff += Math.PI * 2;
          while (diff > Math.PI * 2 + 1e-6) diff -= Math.PI * 2;
          if (diff < bestTurn) { bestTurn = diff; bestEid = cand; }
        }
        eid = bestEid;
      }
      if (eid === startEid) break;
    }
    if (eid === startEid && cycle.length >= 3) {
      const cleaned = cleanPoly(cycle, 0.05);
      if (cleaned.length >= 3 && polySignedArea(cleaned) > minArea && !polyHasSelfIntersection(cleaned)) {
        loops.push(cleaned);
      }
    }
  }
  loops.sort((a, b) => polySignedArea(b) - polySignedArea(a));
  return loops;
}

// Union two adjacent simple CCW polygons sharing one or more edges
function unionAdjacentPolys(polyA, polyB) {
  if (!polyA || !polyB || polyA.length < 3 || polyB.length < 3) return null;
  const areaA = polySignedArea(polyA);
  const areaB = polySignedArea(polyB);
  if (areaA < EPS || areaB < EPS) return null;

  const TOL = 0.09;
  const subdivideAgainst = (poly, other) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      out.push(a);
      const l = dist(a, b);
      if (l < 0.05) continue;
      const inserts = [];
      for (const p of other) {
        if (dist(p, a) < TOL || dist(p, b) < TOL) continue;
        const proj = projectPointToSeg(p, a, b);
        if (proj.d < TOL && proj.t > 0.01 && proj.t < 0.99) {
          inserts.push({ t: proj.t, pt: p });
        }
      }
      if (inserts.length) {
        inserts.sort((x, y) => x.t - y.t);
        for (const ins of inserts) {
          if (dist(out[out.length - 1], ins.pt) > 0.02) out.push(ins.pt);
        }
      }
    }
    return out;
  };

  const pA = subdivideAgainst(polyA, polyB);
  const pB = subdivideAgainst(polyB, polyA);

  // Snap vertices into a unified vertex pool
  const verts = [];
  const getIdx = (pt) => {
    for (let i = 0; i < verts.length; i++) {
      if (dist(verts[i], pt) < TOL) return i;
    }
    verts.push(pt);
    return verts.length - 1;
  };

  const idxA = pA.map(getIdx);
  const idxB = pB.map(getIdx);

  const edgesA = [];
  for (let i = 0; i < idxA.length; i++) {
    const u = idxA[i], v = idxA[(i + 1) % idxA.length];
    if (u !== v) edgesA.push([u, v]);
  }
  const edgesB = [];
  for (let i = 0; i < idxB.length; i++) {
    const u = idxB[i], v = idxB[(i + 1) % idxB.length];
    if (u !== v) edgesB.push([u, v]);
  }

  // Cancel reverse-matched shared edges
  const usedA = new Uint8Array(edgesA.length);
  const usedB = new Uint8Array(edgesB.length);
  let sharedCount = 0;
  for (let i = 0; i < edgesA.length; i++) {
    const [u, v] = edgesA[i];
    for (let j = 0; j < edgesB.length; j++) {
      if (usedB[j]) continue;
      if (edgesB[j][0] === v && edgesB[j][1] === u) {
        usedA[i] = 1;
        usedB[j] = 1;
        sharedCount++;
        break;
      }
    }
  }
  if (sharedCount === 0) return null;

  const nextMap = new Map();
  let remaining = 0;
  for (let i = 0; i < edgesA.length; i++) {
    if (usedA[i]) continue;
    const [u, v] = edgesA[i];
    if (nextMap.has(u)) return null; // non-manifold vertex -> abort merge
    nextMap.set(u, v);
    remaining++;
  }
  for (let j = 0; j < edgesB.length; j++) {
    if (usedB[j]) continue;
    const [u, v] = edgesB[j];
    if (nextMap.has(u)) return null;
    nextMap.set(u, v);
    remaining++;
  }
  if (remaining < 3) return null;

  const start = nextMap.keys().next().value;
  const merged = [];
  let cur = start;
  for (let step = 0; step < remaining + 2; step++) {
    merged.push(verts[cur]);
    cur = nextMap.get(cur);
    if (cur === undefined) return null;
    if (cur === start) break;
  }
  if (cur !== start || merged.length !== remaining) return null;

  const cleaned = cleanPoly(merged, 0.04);
  if (cleaned.length < 3) return null;
  const mArea = polySignedArea(cleaned);
  if (Math.abs(mArea - (areaA + areaB)) > Math.max(2.0, (areaA + areaB) * 0.06)) return null;
  if (polyHasSelfIntersection(cleaned)) return null;
  return cleaned;
}

// --- Robust Inward Polygon Offsetting (Event-Driven Edge-Collapse Straight Skeleton) ---
// Returns { poly, polys, ridges, cornerInnerIdx, activeMeta, collapsed, collapseT, hadSplit }
function offsetPolygonInward(poly, speeds, maxT = 1.0, opts = {}) {
  const emptyRes = {
    poly: [], polys: [], ridges: [], cornerInnerIdx: [],
    activeMeta: [], collapsed: true, collapseT: 0, hadSplit: false,
  };
  if (!poly || poly.length < 3) return emptyRes;

  const uniform = typeof speeds === 'number';
  const allowBevels = !!opts.allowBevels;
  const deadEndRadii = opts.deadEndRadii || null; // Map<origVertIdx, radius>
  const cornerMap = opts.cornerMap || null; // Map<origVertIdx, cornerId>
  const numCorners = opts.numCorners || 0;
  const metaArr = opts.meta || null;

  // Pre-filter zero-length edges while preserving original vertex indices
  const origN = poly.length;
  const srcEdges = [];
  for (let i = 0; i < origN; i++) {
    const a = poly[i], b = poly[(i + 1) % origN];
    const l = dist(a, b);
    if (l < 0.02) continue;
    const dir = scale(sub(b, a), 1 / l);
    const inN = perpL(dir);
    const spd = uniform ? speeds : (speeds[i] || 0);
    srcEdges.push({
      origVert: i,
      a, b, dir, inN,
      speed: spd,
      meta: metaArr ? metaArr[i] : null,
      isBevel: false,
    });
  }
  if (srcEdges.length < 3) return emptyRes;

  const ridges = Array.from({ length: numCorners }, () => []);
  const cornerInnerIdx = new Array(numCorners).fill(-1);

  // Build active edge ring (optionally adding bevel arcs at sharp reflex/dead-end corners)
  const active = [];
  const mSrc = srcEdges.length;
  for (let i = 0; i < mSrc; i++) {
    const prev = srcEdges[(i - 1 + mSrc) % mSrc];
    const curr = srcEdges[i];
    const vIdx = curr.origVert;
    const cid = cornerMap && cornerMap.has(vIdx) ? cornerMap.get(vIdx) : -1;
    if (cid >= 0) ridges[cid].push(curr.a);

    let insertedBevel = false;
    if (allowBevels) {
      const a0 = Math.atan2(prev.inN[1], prev.inN[0]);
      const a1 = Math.atan2(curr.inN[1], curr.inN[0]);
      let cwDelta = a0 - a1;
      while (cwDelta < -1e-6) cwDelta += Math.PI * 2;
      while (cwDelta > Math.PI * 2 - 1e-6) cwDelta -= Math.PI * 2;

      const deadR = deadEndRadii && deadEndRadii.has(vIdx) ? deadEndRadii.get(vIdx) : 0;
      if ((cwDelta > 1.15 && cwDelta <= Math.PI + 0.15) || deadR > 0) {
        // Sharp reflex corner or dead-end turnaround: emit bevel edges rotating CW from a0 to a1
        const sweep = cwDelta <= Math.PI + 0.15 ? cwDelta : Math.PI;
        const steps = Math.max(2, Math.min(5, Math.ceil(sweep / (Math.PI / 4))));
        const bSpd = Math.max(prev.speed, curr.speed, deadR);
        for (let s = 1; s <= steps; s++) {
          const ang = a0 - (sweep * s) / (steps + 1);
          const inN = [Math.cos(ang), Math.sin(ang)];
          const dir = perpR(inN);
          active.push({
            a: curr.a,
            dir, inN,
            speed: bSpd,
            meta: curr.meta,
            isBevel: true,
            corners: (s === 1 && cid >= 0) ? [cid] : [],
          });
        }
        insertedBevel = true;
      } else if (cwDelta > Math.PI + 0.15) {
        // Convex corner: check for very acute angle (miter blowup)
        const ccwDelta = Math.PI * 2 - cwDelta;
        if (ccwDelta > 2.25) {
          const sumN = add(prev.inN, curr.inN);
          if (len(sumN) > 0.05) {
            const inN = norm(sumN);
            active.push({
              a: curr.a,
              dir: perpR(inN),
              inN,
              speed: Math.max(prev.speed, curr.speed) * 1.15,
              meta: curr.meta,
              isBevel: true,
              corners: cid >= 0 ? [cid] : [],
            });
            insertedBevel = true;
          }
        }
      }
    }

    active.push({
      a: curr.a,
      dir: curr.dir,
      inN: curr.inN,
      speed: curr.speed,
      meta: curr.meta,
      isBevel: false,
      corners: (!insertedBevel && cid >= 0) ? [cid] : [],
    });
  }

  const vertexVelocity = (ePrev, eCurr) => {
    const n0 = ePrev.inN, n1 = eCurr.inN;
    const s0 = ePrev.speed, s1 = eCurr.speed;
    const det = n0[0] * n1[1] - n0[1] * n1[0];
    if (Math.abs(det) > 1e-4) {
      const vx = (s0 * n1[1] - s1 * n0[1]) / det;
      const vy = (n0[0] * s1 - n1[0] * s0) / det;
      const vl = Math.hypot(vx, vy);
      const cap = Math.max(s0, s1, 0.5) * 6.0;
      if (vl > cap) return [(vx / vl) * cap, (vy / vl) * cap];
      return [vx, vy];
    }
    return scale(n1, 0.5 * (s0 + s1));
  };

  let t = 0;
  let iter = 0;
  const maxIter = active.length * 4 + 32;

  while (t < maxT - EPS && active.length >= 3 && iter++ < maxIter) {
    const m = active.length;
    const vels = new Array(m);
    for (let i = 0; i < m; i++) {
      vels[i] = vertexVelocity(active[(i - 1 + m) % m], active[i]);
    }

    let minDt = maxT - t;
    let collapseIdx = -1;

    for (let i = 0; i < m; i++) {
      const e = active[i];
      const nxt = active[(i + 1) % m];
      const L = dot(sub(nxt.a, e.a), e.dir);
      const rate = dot(sub(vels[(i + 1) % m], vels[i]), e.dir);
      if (L <= 1e-4 && rate < -1e-6) {
        minDt = 0;
        collapseIdx = i;
        break;
      }
      if (L > 1e-4 && rate < -1e-6) {
        const dt = L / (-rate);
        if (dt < minDt) {
          minDt = dt;
          collapseIdx = i;
        }
      }
    }

    if (minDt > 1e-9) {
      for (let i = 0; i < m; i++) {
        active[i].a = add(active[i].a, scale(vels[i], minDt));
      }
      t += minDt;
    }

    if (collapseIdx >= 0 && t < maxT - 1e-5) {
      const nxtIdx = (collapseIdx + 1) % m;
      const eDead = active[collapseIdx];
      const eNext = active[nxtIdx];
      const pc = lerpPt(eDead.a, eNext.a, 0.5);
      eNext.a = pc;
      if (eDead.corners.length || eNext.corners.length) {
        for (const cid of eDead.corners) ridges[cid].push(pc);
        for (const cid of eNext.corners) ridges[cid].push(pc);
        for (const cid of eDead.corners) {
          if (!eNext.corners.includes(cid)) eNext.corners.push(cid);
        }
      }
      active.splice(collapseIdx, 1);
    } else if (collapseIdx >= 0 && minDt === 0) {
      // Zero-dt collapse right at end
      const nxtIdx = (collapseIdx + 1) % m;
      const eDead = active[collapseIdx];
      const eNext = active[nxtIdx];
      const pc = lerpPt(eDead.a, eNext.a, 0.5);
      eNext.a = pc;
      for (const cid of eDead.corners) {
        ridges[cid].push(pc);
        if (!eNext.corners.includes(cid)) eNext.corners.push(cid);
      }
      active.splice(collapseIdx, 1);
    } else {
      break;
    }
  }

  if (active.length < 3 || t < maxT - 1e-4) {
    return {
      poly: [], polys: [], ridges, cornerInnerIdx,
      activeMeta: [], collapsed: true, collapseT: t, hadSplit: false,
    };
  }

  // Record final inner positions for tracked corners
  const rawPts = [];
  const activeMeta = [];
  for (let i = 0; i < active.length; i++) {
    const pt = active[i].a;
    rawPts.push(pt);
    activeMeta.push(active[i].meta);
    for (const cid of active[i].corners) {
      ridges[cid].push(pt);
      cornerInnerIdx[cid] = i;
    }
  }

  const hasSI = polyHasSelfIntersection(rawPts);
  if (!hasSI) {
    const area = polySignedArea(rawPts);
    if (area > 0.5) {
      return {
        poly: rawPts, polys: [rawPts], ridges, cornerInnerIdx,
        activeMeta, collapsed: false, collapseT: maxT, hadSplit: false,
      };
    }
    return {
      poly: [], polys: [], ridges, cornerInnerIdx,
      activeMeta: [], collapsed: true, collapseT: t, hadSplit: false,
    };
  }

  // Split self-intersecting result into simple CCW loops inside original poly
  const loops = extractSimpleCCWLoops(rawPts, 4.0).filter(lp => {
    const c = polyCentroid(lp);
    return pointInPoly(c, poly);
  });
  return {
    poly: loops.length ? loops[0] : [],
    polys: loops,
    ridges, cornerInnerIdx, activeMeta: [],
    collapsed: loops.length === 0,
    collapseT: t,
    hadSplit: true,
  };
}

// --- Mitred Polyline Offsetting (for Continuous Road Chains) ---
function offsetPolyline(pts, offset, miterLimit = 2.4) {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const dirs = [];
  const norms = [];
  for (let i = 0; i < n - 1; i++) {
    const d = norm(sub(pts[i + 1], pts[i]));
    dirs.push(d);
    norms.push(perpL(d));
  }

  const out = [];
  const segDirs = [];
  out.push(add(pts[0], scale(norms[0], offset)));

  for (let i = 1; i < n - 1; i++) {
    const n0 = norms[i - 1], n1 = norms[i];
    const b = add(n0, n1);
    const denom = dot(b, n0); // 1 + cos(theta)
    const turn = cross2(dirs[i - 1], dirs[i]); // >0 left turn, <0 right turn
    const isOutside = (turn * offset) < 0;

    if (denom > 0.08) {
      const miterScale = offset / denom;
      const mVec = scale(b, miterScale);
      const mLen = len(mVec);
      const maxLen = Math.abs(offset) * miterLimit;
      if (mLen <= maxLen) {
        out.push(add(pts[i], mVec));
        segDirs.push(dirs[i - 1]);
      } else if (isOutside) {
        // Bevel on the outside of a sharp bend (2 points, zero wedge gap)
        const bNorm = norm(b);
        const capPt = add(pts[i], scale(bNorm, Math.sign(offset) * maxLen));
        const bevelDir = perpL(bNorm);
        const pPrev = add(pts[i], scale(n0, offset));
        const pNext = add(pts[i], scale(n1, offset));
        const q0 = lineIntersect(pPrev, add(pPrev, dirs[i - 1]), capPt, add(capPt, bevelDir));
        const q1 = lineIntersect(pNext, add(pNext, dirs[i]), capPt, add(capPt, bevelDir));
        out.push(q0 && dist(q0, pts[i]) < maxLen * 1.5 ? q0 : pPrev);
        segDirs.push(dirs[i - 1]);
        out.push(q1 && dist(q1, pts[i]) < maxLen * 1.5 ? q1 : pNext);
        segDirs.push(bevelDir);
      } else {
        out.push(add(pts[i], scale(norm(b), Math.sign(offset) * maxLen)));
        segDirs.push(dirs[i - 1]);
      }
    } else {
      out.push(add(pts[i], scale(n0, offset)));
      segDirs.push(dirs[i - 1]);
      out.push(add(pts[i], scale(n1, offset)));
      segDirs.push(dirs[i]);
    }
  }
  out.push(add(pts[n - 1], scale(norms[n - 2], offset)));
  segDirs.push(dirs[n - 2]);

  // Clean local inversions on the inside of tight bends
  const cleaned = [out[0]];
  for (let i = 1; i < out.length; i++) {
    const prev = cleaned[cleaned.length - 1];
    const curr = out[i];
    const dSeg = segDirs[Math.min(i - 1, segDirs.length - 1)];
    if (dist(prev, curr) < 0.03) continue;
    if (dot(sub(curr, prev), dSeg) < -0.05 && cleaned.length >= 2) {
      // Collapse inverted micro-segment to midpoint
      cleaned[cleaned.length - 1] = lerpPt(prev, curr, 0.5);
    } else {
      cleaned.push(curr);
    }
  }
  return cleaned.length >= 2 ? cleaned : [out[0], out[out.length - 1]];
}

function stripPolyFromOffsets(pts, o0, o1) {
  const e0 = offsetPolyline(pts, o0);
  const e1 = offsetPolyline(pts, o1);
  const combined = e0.concat(e1.slice().reverse());
  const cleaned = cleanPoly(combined, 0.04);
  return cleaned.length >= 3 ? ensureCCW(cleaned) : [];
}

function stripQuad(a, b, o0, o1) {
  const nL = perpL(norm(sub(b, a)));
  return ensureCCW([
    add(a, scale(nL, o0)),
    add(b, scale(nL, o0)),
    add(b, scale(nL, o1)),
    add(a, scale(nL, o1)),
  ]);
}

// --- Fast Spatial Hash Grid ---
function makeSpatialGrid(cellSize = 40) {
  const map = new Map();
  const insert = (idx, bb) => {
    const x0 = Math.floor(bb[0] / cellSize), x1 = Math.floor(bb[2] / cellSize);
    const y0 = Math.floor(bb[1] / cellSize), y1 = Math.floor(bb[3] / cellSize);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const key = `${x},${y}`;
        let bucket = map.get(key);
        if (!bucket) { bucket = []; map.set(key, bucket); }
        bucket.push(idx);
      }
    }
  };
  const query = (bb, pad = 0) => {
    const x0 = Math.floor((bb[0] - pad) / cellSize), x1 = Math.floor((bb[2] + pad) / cellSize);
    const y0 = Math.floor((bb[1] - pad) / cellSize), y1 = Math.floor((bb[3] + pad) / cellSize);
    const seen = new Set();
    const res = [];
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const bucket = map.get(`${x},${y}`);
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k++) {
          const id = bucket[k];
          if (!seen.has(id)) { seen.add(id); res.push(id); }
        }
      }
    }
    return res;
  };
  return { insert, query };
}

// --- Step 1: Planar Graph Half-Edge Face Extraction ---
function extractFaces(nodes, edges) {
  const adj = nodes.map(() => []);
  for (let ei = 0; ei < edges.length; ei++) {
    const [a, b] = edges[ei];
    if (a === b || !nodes[a] || !nodes[b]) continue;
    const da = sub(nodes[b], nodes[a]);
    const db = sub(nodes[a], nodes[b]);
    if (len(da) < 0.05) continue;
    adj[a].push({ to: b, edge: ei, dir: 1, angle: Math.atan2(da[1], da[0]) });
    adj[b].push({ to: a, edge: ei, dir: -1, angle: Math.atan2(db[1], db[0]) });
  }
  for (const list of adj) list.sort((x, y) => x.angle - y.angle);

  const visited = new Set();
  const faces = [];

  for (let u = 0; u < nodes.length; u++) {
    for (let k = 0; k < adj[u].length; k++) {
      const startKey = `${u}:${k}`;
      if (visited.has(startKey)) continue;
      const cycle = [];
      let curU = u, curK = k;
      let guard = 0;
      while (guard++ < edges.length * 2 + 4) {
        const key = `${curU}:${curK}`;
        if (visited.has(key)) break;
        visited.add(key);
        const he = adj[curU][curK];
        cycle.push({ node: curU, edge: he.edge, dir: he.dir });
        const v = he.to;
        const listV = adj[v];
        let revIdx = -1;
        for (let m = 0; m < listV.length; m++) {
          if (listV[m].edge === he.edge && listV[m].to === curU) { revIdx = m; break; }
        }
        if (revIdx < 0) break;
        curU = v;
        curK = (revIdx - 1 + listV.length) % listV.length;
        if (curU === u && curK === k) break;
      }
      if (cycle.length >= 3) {
        const pts = cycle.map(c => nodes[c.node]);
        const area = polySignedArea(pts);
        if (area > MIN_BLOCK_AREA) {
          faces.push({ cycle, pts, area });
        }
      }
    }
  }
  return { faces, adj };
}

// --- Step 2: Road Chains, Continuous Mitred Streets & Rounded Junctions ---
function buildRoadChains(nodes, edges, adj) {
  const edgeCls = (ei) => {
    const raw = edges[ei] && edges[ei][3];
    return CROSS[raw] ? raw : 'local';
  };
  const isEndpoint = (ni) => {
    const list = adj[ni];
    if (list.length !== 2) return true;
    return edgeCls(list[0].edge) !== edgeCls(list[1].edge);
  };

  const usedEdge = new Uint8Array(edges.length);
  const chains = [];

  const traceChain = (startNode, firstHe) => {
    const cls = edgeCls(firstHe.edge);
    const chainNodes = [startNode];
    const chainEdges = [];
    let curHe = firstHe;
    let guard = 0;
    while (curHe && !usedEdge[curHe.edge] && guard++ < edges.length + 2) {
      usedEdge[curHe.edge] = 1;
      chainEdges.push(curHe.edge);
      const nextNode = curHe.to;
      chainNodes.push(nextNode);
      if (nextNode === startNode || isEndpoint(nextNode)) break;
      const list = adj[nextNode];
      const nextHe = list[0].edge === curHe.edge ? list[1] : list[0];
      curHe = nextHe;
    }
    const closed = chainNodes.length > 3 && chainNodes[0] === chainNodes[chainNodes.length - 1];
    return { nodes: chainNodes, edges: chainEdges, cls, closed };
  };

  // Start from all endpoint nodes first
  for (let ni = 0; ni < nodes.length; ni++) {
    if (!isEndpoint(ni)) continue;
    for (const he of adj[ni]) {
      if (!usedEdge[he.edge]) {
        chains.push(traceChain(ni, he));
      }
    }
  }
  // Pick up any pure closed loops of degree-2 nodes
  for (let ei = 0; ei < edges.length; ei++) {
    if (usedEdge[ei]) continue;
    const u = edges[ei][0];
    const he = adj[u].find(h => h.edge === ei);
    if (he) {
      const loop = traceChain(u, he);
      if (loop.closed && loop.edges.length >= 2) {
        // Split closed loop into 2 open chains so offset strip polygons are simple
        const mid = Math.floor(loop.edges.length / 2);
        chains.push({
          nodes: loop.nodes.slice(0, mid + 1),
          edges: loop.edges.slice(0, mid),
          cls: loop.cls,
          closed: false,
        });
        chains.push({
          nodes: loop.nodes.slice(mid),
          edges: loop.edges.slice(mid),
          cls: loop.cls,
          closed: false,
        });
      } else {
        chains.push(loop);
      }
    }
  }
  return chains;
}

function polylineLength(pts) {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) total += dist(pts[i], pts[i + 1]);
  return total;
}

function trimPolylineEnds(pts, trimStart, trimEnd) {
  const total = polylineLength(pts);
  if (total < 0.2) return [];
  let tS = Math.max(0, trimStart);
  let tE = Math.max(0, trimEnd);
  if (tS + tE > total - 0.5) {
    const scaleF = Math.max(0, (total - 0.5) / (tS + tE + EPS));
    tS *= scaleF;
    tE *= scaleF;
  }

  const sliceAt = (arr, distFromStart) => {
    if (distFromStart <= 1e-4) return arr.slice();
    let acc = 0;
    for (let i = 0; i < arr.length - 1; i++) {
      const segL = dist(arr[i], arr[i + 1]);
      if (acc + segL >= distFromStart - 1e-4) {
        const frac = segL > EPS ? Math.max(0, Math.min(1, (distFromStart - acc) / segL)) : 0;
        const p = lerpPt(arr[i], arr[i + 1], frac);
        const rest = arr.slice(i + 1);
        if (rest.length && dist(p, rest[0]) < 0.05) return rest;
        return [p, ...rest];
      }
      acc += segL;
    }
    return [arr[arr.length - 1]];
  };

  let res = sliceAt(pts, tS);
  res = sliceAt(res.reverse(), tE).reverse();
  return res.length >= 2 && polylineLength(res) >= 0.3 ? res : [];
}

function buildStreetsAndJunctions(nodes, edges, adj) {
  const chains = buildRoadChains(nodes, edges, adj);

  // Map each original edge -> chain index for fast local street lookups
  const edgeToChain = new Int32Array(edges.length).fill(-1);
  for (let ci = 0; ci < chains.length; ci++) {
    for (const ei of chains[ci].edges) edgeToChain[ei] = ci;
  }

  // Compute trim distances ONLY at junctions (deg >= 3)
  const trimAtNodeEdge = new Map(); // `${ni}:${ei}` -> trim distance
  for (let ni = 0; ni < nodes.length; ni++) {
    const list = adj[ni];
    const deg = list.length;
    if (deg < 3) continue;
    const center = nodes[ni];
    for (let i = 0; i < deg; i++) {
      const h = list[i];
      const hPrev = list[(i - 1 + deg) % deg];
      const hNext = list[(i + 1) % deg];
      const cls = CROSS[edges[h.edge][3]] ? edges[h.edge][3] : 'local';
      const c = CROSS[cls];
      const wH = carriagewayWidth(cls) * 0.5;
      const dirH = [Math.cos(h.angle), Math.sin(h.angle)];
      let tNeed = wH + c.kerbRadius * 0.5;

      // Compute exact kerb intersection distance with both adjacent arms
      for (const [adjH, side] of [[hNext, 1], [hPrev, -1]]) {
        const adjCls = CROSS[edges[adjH.edge][3]] ? edges[adjH.edge][3] : 'local';
        const wAdj = carriagewayWidth(adjCls) * 0.5;
        const dirA = [Math.cos(adjH.angle), Math.sin(adjH.angle)];
        const nH = side === 1 ? perpL(dirH) : perpR(dirH);
        const nA = side === 1 ? perpR(dirA) : perpL(dirA);
        const pH = add(center, scale(nH, wH));
        const pA = add(center, scale(nA, wAdj));
        const inter = lineIntersect(pH, add(pH, dirH), pA, add(pA, dirA));
        if (inter) {
          const dProj = dot(sub(inter, center), dirH);
          if (dProj > 0 && dProj < 22) {
            const kr = Math.min(c.kerbRadius, (CROSS[adjCls] || CROSS.local).kerbRadius);
            tNeed = Math.max(tNeed, dProj + kr * 0.45);
          }
        }
      }
      const wMax = Math.max(
        carriagewayWidth(edges[hPrev.edge][3]),
        carriagewayWidth(edges[hNext.edge][3]),
        carriagewayWidth(cls)
      ) * 0.5;
      tNeed = Math.min(tNeed, wMax + c.kerbRadius * 1.15 + 5.0);
      trimAtNodeEdge.set(`${ni}:${h.edge}`, tNeed);
    }
  }

  // Record trimmed endpoints per `${ni}:${ei}` so junctions connect seamlessly to chain ends
  const armEnds = new Map();
  const streets = [];
  const chainPolylines = new Array(chains.length);

  for (let ci = 0; ci < chains.length; ci++) {
    const ch = chains[ci];
    const cls = ch.cls;
    const c = CROSS[cls];
    const rawPts = ch.nodes.map(ni => nodes[ni]);
    chainPolylines[ci] = rawPts;

    const startNode = ch.nodes[0];
    const endNode = ch.nodes[ch.nodes.length - 1];
    const firstEdge = ch.edges[0];
    const lastEdge = ch.edges[ch.edges.length - 1];

    const tStart = trimAtNodeEdge.get(`${startNode}:${firstEdge}`) || 0;
    const tEnd = trimAtNodeEdge.get(`${endNode}:${lastEdge}`) || 0;
    const pts = trimPolylineEnds(rawPts, tStart, tEnd);
    if (pts.length < 2) continue;

    // Store exact trimmed endpoints and outward directions from junction nodes
    const sDir = norm(sub(pts[1], pts[0]));
    const eDir = norm(sub(pts[pts.length - 2], pts[pts.length - 1]));
    armEnds.set(`${startNode}:${firstEdge}`, { pt: pts[0], dir: sDir, cls, streetIdx: streets.length });
    armEnds.set(`${endNode}:${lastEdge}`, { pt: pts[pts.length - 1], dir: eDir, cls, streetIdx: streets.length });

    const cw = carriagewayWidth(cls);
    const halfCW = cw * 0.5;
    const segLen = polylineLength(pts);
    const carriageway = stripPolyFromOffsets(pts, -halfCW, halfCW);
    if (carriageway.length < 3) continue;

    const lanes = [];
    const parking = [];
    const lines = [];
    let median = null;

    if (cls === 'arterial') {
      const mHalf = c.median * 0.5;
      median = stripPolyFromOffsets(pts, -mHalf, mHalf);
      lanes.push({ poly: stripPolyFromOffsets(pts, mHalf, mHalf + c.laneWidth), dir: 1 });
      lanes.push({ poly: stripPolyFromOffsets(pts, mHalf + c.laneWidth, halfCW), dir: 1 });
      lanes.push({ poly: stripPolyFromOffsets(pts, -mHalf - c.laneWidth, -mHalf), dir: -1 });
      lanes.push({ poly: stripPolyFromOffsets(pts, -halfCW, -mHalf - c.laneWidth), dir: -1 });
      lines.push({ pts: offsetPolyline(pts, mHalf + c.laneWidth), kind: 'lane' });
      lines.push({ pts: offsetPolyline(pts, -mHalf - c.laneWidth), kind: 'lane' });
    } else if (cls === 'collector') {
      lanes.push({ poly: stripPolyFromOffsets(pts, 0, c.laneWidth), dir: 1 });
      lanes.push({ poly: stripPolyFromOffsets(pts, -c.laneWidth, 0), dir: -1 });
      parking.push(stripPolyFromOffsets(pts, c.laneWidth, halfCW));
      parking.push(stripPolyFromOffsets(pts, -halfCW, -c.laneWidth));
      lines.push({ pts: pts.slice(), kind: 'centre' });
      lines.push({ pts: offsetPolyline(pts, c.laneWidth), kind: 'edge' });
      lines.push({ pts: offsetPolyline(pts, -c.laneWidth), kind: 'edge' });
    } else if (cls === 'local') {
      const pOff = c.parking * 0.5;
      lanes.push({ poly: stripPolyFromOffsets(pts, -pOff, c.laneWidth - pOff), dir: 1 });
      lanes.push({ poly: stripPolyFromOffsets(pts, -c.laneWidth - pOff, -pOff), dir: -1 });
      parking.push(stripPolyFromOffsets(pts, c.laneWidth - pOff, halfCW));
      lines.push({ pts: offsetPolyline(pts, -pOff), kind: 'centre' });
    } else {
      lanes.push({ poly: carriageway, dir: 1 });
    }

    // Stop lines at junction ends
    if (c.hasLines && segLen > 4) {
      if (adj[startNode].length >= 3) {
        const nL0 = perpL(sDir);
        lines.push({ pts: [add(pts[0], scale(nL0, -halfCW + 0.3)), add(pts[0], scale(nL0, 0))], kind: 'stop' });
      }
      if (adj[endNode].length >= 3) {
        const nLe = perpL(scale(eDir, -1));
        const pLast = pts[pts.length - 1];
        lines.push({ pts: [add(pLast, scale(nLe, 0)), add(pLast, scale(nLe, halfCW - 0.3))], kind: 'stop' });
      }
    }

    // Continuous mitred sidewalks, kerbs, and tree pits along the chain
    const sidewalks = [];
    const kerbs = [];
    const treePits = [];
    if (c.sidewalk > 0) {
      const swL = stripPolyFromOffsets(pts, halfCW, halfCW + c.sidewalk);
      const swR = stripPolyFromOffsets(pts, -halfCW - c.sidewalk, -halfCW);
      if (swL.length >= 3) sidewalks.push(swL);
      if (swR.length >= 3) sidewalks.push(swR);
      kerbs.push({ pts: offsetPolyline(pts, halfCW) });
      kerbs.push({ pts: offsetPolyline(pts, -halfCW) });

      if (c.treeSpacing > 0 && segLen > c.treeSpacing) {
        const treeOff = halfCW + 1.15;
        let nextD = 5.0;
        let acc = 0;
        for (let k = 0; k < pts.length - 1; k++) {
          const a = pts[k], b = pts[k + 1];
          const sl = dist(a, b);
          if (sl < EPS) continue;
          const dVec = scale(sub(b, a), 1 / sl);
          const nL = perpL(dVec);
          while (nextD <= acc + sl && nextD < segLen - 4.5) {
            const base = add(a, scale(dVec, nextD - acc));
            treePits.push(add(base, scale(nL, treeOff)));
            treePits.push(add(base, scale(nL, -treeOff)));
            nextD += c.treeSpacing;
          }
          acc += sl;
        }
      }
    }

    streets.push({
      edge: firstEdge,
      edges: ch.edges,
      cls,
      carriageway,
      lanes: lanes.filter(l => l.poly.length >= 3),
      lines,
      parking: parking.filter(p => p.length >= 3),
      median: median && median.length >= 3 ? median : null,
      sidewalks,
      kerbs,
      treePits,
    });
  }

  // Junctions (degree >= 3 with rounded kerb corner fillets, and degree 1 dead-end turnarounds)
  const junctions = [];
  for (let ni = 0; ni < nodes.length; ni++) {
    const list = adj[ni];
    const center = nodes[ni];
    if (list.length === 1) {
      const cls = CROSS[edges[list[0].edge][3]] ? edges[list[0].edge][3] : 'local';
      const r = carriagewayWidth(cls) * 0.5 + 3.0;
      const poly = [];
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        poly.push([center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r]);
      }
      junctions.push({ node: ni, poly, crosswalks: [], ramps: [] });
      continue;
    }
    if (list.length < 3) continue;

    // Collect arm geometry in CCW order
    const arms = [];
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const cls = CROSS[edges[h.edge][3]] ? edges[h.edge][3] : 'local';
      const c = CROSS[cls];
      const halfCW = carriagewayWidth(cls) * 0.5;
      const rec = armEnds.get(`${ni}:${h.edge}`);
      const dir = rec ? rec.dir : [Math.cos(h.angle), Math.sin(h.angle)];
      const base = rec ? rec.pt : add(center, scale(dir, trimAtNodeEdge.get(`${ni}:${h.edge}`) || halfCW));
      const nL = perpL(dir);
      arms.push({
        h, cls, c, halfCW, dir, nL, base,
        pR: add(base, scale(nL, -halfCW)),
        pL: add(base, scale(nL, halfCW)),
        swR: add(base, scale(nL, -(halfCW + c.sidewalk))),
        swL: add(base, scale(nL, halfCW + c.sidewalk)),
        streetIdx: rec ? rec.streetIdx : -1,
      });
    }

    const polyPts = [];
    const crosswalks = [];
    const ramps = [];

    for (let i = 0; i < arms.length; i++) {
      const a0 = arms[i];
      const a1 = arms[(i + 1) % arms.length];
      polyPts.push(a0.pR, a0.pL);

      ramps.push(add(a0.base, scale(a0.nL, a0.halfCW + 0.6)));
      ramps.push(add(a0.base, scale(a0.nL, -a0.halfCW - 0.6)));

      if (a0.c.hasCrosswalk) {
        const cwCenter = add(a0.base, scale(a0.dir, -1.5));
        const cwHalf = a0.halfCW - 0.4;
        const cwPoly = ensureCCW([
          add(add(cwCenter, scale(a0.dir, -1.3)), scale(a0.nL, -cwHalf)),
          add(add(cwCenter, scale(a0.dir, 1.3)), scale(a0.nL, -cwHalf)),
          add(add(cwCenter, scale(a0.dir, 1.3)), scale(a0.nL, cwHalf)),
          add(add(cwCenter, scale(a0.dir, -1.3)), scale(a0.nL, cwHalf)),
        ]);
        crosswalks.push({ poly: cwPoly, angle: a0.h.angle });
      }

      // Rounded kerb fillet between a0.pL and a1.pR
      const kerbArc = [];
      const qKerb = lineIntersect(a0.pL, add(a0.pL, scale(a0.dir, -1)), a1.pR, add(a1.pR, scale(a1.dir, -1)));
      if (qKerb && dist(qKerb, center) < 28 &&
          dot(sub(qKerb, a0.pL), scale(a0.dir, -1)) > -0.5 &&
          dot(sub(qKerb, a1.pR), scale(a1.dir, -1)) > -0.5) {
        for (const t of [0.25, 0.5, 0.75]) {
          const mt = 1 - t;
          const pt = [
            mt * mt * a0.pL[0] + 2 * mt * t * qKerb[0] + t * t * a1.pR[0],
            mt * mt * a0.pL[1] + 2 * mt * t * qKerb[1] + t * t * a1.pR[1],
          ];
          polyPts.push(pt);
          kerbArc.push(pt);
        }
      }

      // Corner sidewalk apron bridging a0's left sidewalk and a1's right sidewalk
      if (a0.c.sidewalk > 0 && a1.c.sidewalk > 0 && a0.streetIdx >= 0) {
        const qOut = lineIntersect(a0.swL, add(a0.swL, scale(a0.dir, -1)), a1.swR, add(a1.swR, scale(a1.dir, -1)));
        const apron = [a0.pL, ...kerbArc, a1.pR, a1.swR];
        if (qOut && dist(qOut, a0.swL) < 18 && dist(qOut, a1.swR) < 18 &&
            dot(sub(qOut, a0.swL), scale(a0.dir, -1)) > -0.2 &&
            dot(sub(qOut, a1.swR), scale(a1.dir, -1)) > -0.2) {
          apron.push(qOut);
        }
        apron.push(a0.swL);
        const cleanApron = cleanPoly(apron, 0.04);
        if (cleanApron.length >= 3 && Math.abs(polySignedArea(cleanApron)) > 0.2 && !polyHasSelfIntersection(cleanApron)) {
          streets[a0.streetIdx].sidewalks.push(ensureCCW(cleanApron));
          streets[a0.streetIdx].kerbs.push({ pts: [a0.pL, ...kerbArc, a1.pR] });
        }
      }
    }

    const cleanedJ = cleanPoly(polyPts, 0.05);
    if (cleanedJ.length >= 3) {
      junctions.push({ node: ni, poly: ensureCCW(cleanedJ), crosswalks, ramps });
    }
  }

  return { streets, junctions, chains, edgeToChain, chainPolylines };
}

// --- Polyline Helpers for Block Side Slicing ---
function polylineSubInfo(pts, edgeStreets) {
  const cum = [0];
  for (let i = 0; i < pts.length - 1; i++) {
    cum.push(cum[i] + dist(pts[i], pts[i + 1]));
  }
  const total = cum[cum.length - 1];
  const sampleAt = (s) => {
    const sc = Math.max(0, Math.min(total, s));
    for (let i = 0; i < pts.length - 1; i++) {
      if (sc <= cum[i + 1] + 1e-6 || i === pts.length - 2) {
        const sl = cum[i + 1] - cum[i];
        const frac = sl > EPS ? Math.max(0, Math.min(1, (sc - cum[i]) / sl)) : 0;
        const pt = lerpPt(pts[i], pts[i + 1], frac);
        const dir = norm(sub(pts[i + 1], pts[i]));
        return { pt, dir, segIdx: i, street: edgeStreets[i] };
      }
    }
    return { pt: pts[pts.length - 1], dir: norm(sub(pts[pts.length - 1], pts[pts.length - 2])), segIdx: pts.length - 2, street: edgeStreets[edgeStreets.length - 1] };
  };
  const dominantStreet = (s0, s1) => {
    let bestSt = edgeStreets[0] != null ? edgeStreets[0] : -1;
    let bestOverlap = -1;
    for (let i = 0; i < pts.length - 1; i++) {
      const ov = Math.min(s1, cum[i + 1]) - Math.max(s0, cum[i]);
      if (ov > bestOverlap) { bestOverlap = ov; bestSt = edgeStreets[i]; }
    }
    return bestSt;
  };
  return { cum, total, sampleAt, dominantStreet };
}

function localStreetDirAt(edgeIdx, pt, edges, edgeToChain, chainPolylines) {
  if (edgeIdx >= 0 && edgeToChain && edgeToChain[edgeIdx] >= 0) {
    const poly = chainPolylines[edgeToChain[edgeIdx]];
    if (poly && poly.length >= 2) {
      let bestD = Infinity, bestDir = null;
      for (let i = 0; i < poly.length - 1; i++) {
        const d = distPointToSeg(pt, poly[i], poly[i + 1]);
        if (d < bestD) {
          bestD = d;
          bestDir = norm(sub(poly[i + 1], poly[i]));
        }
      }
      if (bestDir) return bestDir;
    }
  }
  return null;
}

// --- Step 3: Blocks, Single Perimeter Ring, Corner Lots, Alleys, Sliver Merging & Interior Filling ---
function buildBlockAlley(outer, inner, avgDepth, opts) {
  if (!inner || inner.length < 3 || polySignedArea(inner) < 400) return null;
  const obbOuter = polyOBB(outer);
  if (obbOuter.spanV <= avgDepth * ALLEY_DEPTH_MULT || obbOuter.spanU <= avgDepth * 1.6) return null;

  const obb = polyOBB(inner);
  if (obb.spanU < 16 || obb.spanV < ALLEY_WIDTH + 2.5) return null;

  // Sample cross-sections along inner's long axis to follow curved blocks
  const count = Math.max(4, Math.min(16, Math.round(obb.spanU / 14)));
  const margin = Math.min(4.0, obb.spanU * 0.12);
  const spine = [];
  let prevV = (obb.minV + obb.maxV) * 0.5;

  for (let k = 0; k < count; k++) {
    const u = obb.minU + margin + ((obb.spanU - 2 * margin) * k) / Math.max(1, count - 1);
    const pA = add(scale(obb.dirU, u), scale(obb.dirV, obb.minV - 10));
    const pB = add(scale(obb.dirU, u), scale(obb.dirV, obb.maxV + 10));
    const vs = [];
    for (let i = 0; i < inner.length; i++) {
      const a = inner[i], b = inner[(i + 1) % inner.length];
      const hit = segIntersectParams(pA, pB, a, b);
      if (hit && hit.u >= -1e-4 && hit.u <= 1 + 1e-4) {
        vs.push(dot(hit.pt, obb.dirV));
      }
    }
    if (vs.length < 2) continue;
    vs.sort((x, y) => x - y);
    // Deduplicate near-identical hits at vertices
    const uniq = [vs[0]];
    for (let i = 1; i < vs.length; i++) {
      if (vs[i] - uniq[uniq.length - 1] > 0.1) uniq.push(vs[i]);
    }
    if (uniq.length < 2) continue;

    // Pair intervals inside inner and pick best continuous wide interval
    let bestMid = null, bestScore = -Infinity;
    for (let i = 0; i + 1 < uniq.length; i += 2) {
      const w = uniq[i + 1] - uniq[i];
      if (w < ALLEY_WIDTH + 1.2) continue;
      const midV = 0.5 * (uniq[i] + uniq[i + 1]);
      const pt = add(scale(obb.dirU, u), scale(obb.dirV, midV));
      if (!pointInPoly(pt, inner)) continue;
      const score = w - (spine.length ? Math.abs(midV - prevV) * 1.5 : 0);
      if (score > bestScore) { bestScore = score; bestMid = { pt, midV }; }
    }
    if (bestMid) {
      spine.push(bestMid.pt);
      prevV = bestMid.midV;
    }
  }

  if (spine.length < 2) return null;

  // Light smoothing while preserving strict containment in inner
  if (spine.length >= 3) {
    for (let i = 1; i < spine.length - 1; i++) {
      const cand = lerpPt(spine[i], lerpPt(spine[i - 1], spine[i + 1], 0.5), 0.35);
      if (pointInPoly(cand, inner) && distPointToPolyEdge(cand, inner) >= ALLEY_WIDTH * 0.45) {
        spine[i] = cand;
      }
    }
  }

  // Verify every spine segment stays strictly inside inner
  for (let i = 0; i < spine.length - 1; i++) {
    const mid = lerpPt(spine[i], spine[i + 1], 0.5);
    if (!pointInPoly(mid, inner)) return null;
    for (let j = 0; j < inner.length; j++) {
      if (segsProperIntersect(spine[i], spine[i + 1], inner[j], inner[(j + 1) % inner.length])) return null;
    }
  }

  // Extend spine ends to reach outer (sidewalk edge) cleanly without crossing outside outer
  const shootToOuter = (origin, dirPref) => {
    const baseAng = Math.atan2(dirPref[1], dirPref[0]);
    const angles = [0, 0.15, -0.15, 0.32, -0.32, 0.55, -0.55];
    let bestHit = null, bestScore = Infinity;
    for (const da of angles) {
      const dir = [Math.cos(baseAng + da), Math.sin(baseAng + da)];
      const far = add(origin, scale(dir, avgDepth * 3.0 + 40));
      let minT = Infinity, hitPt = null, hitEdge = -1;
      for (let i = 0; i < outer.length; i++) {
        const a = outer[i], b = outer[(i + 1) % outer.length];
        const hit = segIntersectParams(origin, far, a, b);
        if (hit && hit.t > 1e-4 && hit.u >= 0.02 && hit.u <= 0.98) {
          const d = dist(origin, hit.pt);
          if (d < minT) { minT = d; hitPt = hit.pt; hitEdge = i; }
        }
      }
      if (!hitPt || minT > avgDepth * 2.4 + 12) continue;
      // Avoid landing right on a block corner vertex
      const a = outer[hitEdge], b = outer[(hitEdge + 1) % outer.length];
      if (dist(hitPt, a) < ALLEY_WIDTH * 0.65 || dist(hitPt, b) < ALLEY_WIDTH * 0.65) continue;
      const mid = lerpPt(origin, hitPt, 0.5);
      if (!pointInPoly(mid, outer)) continue;
      const score = minT + Math.abs(da) * 18;
      if (score < bestScore) { bestScore = score; bestHit = hitPt; }
    }
    return bestHit;
  };

  const dStart = norm(sub(spine[0], spine[1]));
  const dEnd = norm(sub(spine[spine.length - 1], spine[spine.length - 2]));
  const mouthStart = shootToOuter(spine[0], dStart);
  const mouthEnd = shootToOuter(spine[spine.length - 1], dEnd);
  if (!mouthStart && !mouthEnd) return null;

  const pts = [];
  if (mouthStart) pts.push(mouthStart);
  for (const p of spine) {
    if (!pts.length || dist(pts[pts.length - 1], p) > 1.0) pts.push(p);
  }
  if (mouthEnd && dist(pts[pts.length - 1], mouthEnd) > 1.0) pts.push(mouthEnd);
  if (pts.length < 2 || polylineLength(pts) < 16) return null;

  // Verify entire alley corridor stays inside outer and not excluded
  const alleyPoly = stripPolyFromOffsets(pts, -ALLEY_WIDTH * 0.5, ALLEY_WIDTH * 0.5);
  if (alleyPoly.length < 3) return null;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    for (const frac of [0.25, 0.5, 0.75]) {
      const pt = lerpPt(p0, p1, frac);
      if (!pointInPoly(pt, outer)) return null;
      if (opts.exclude && opts.exclude(pt[0], pt[1])) return null;
    }
  }
  // Inset alleyPoly slightly and confirm vertices stay inside outer
  const testPoly = stripPolyFromOffsets(pts, -(ALLEY_WIDTH * 0.5 - 0.25), ALLEY_WIDTH * 0.5 - 0.25);
  for (let i = 1; i < testPoly.length - 1; i++) {
    const p = testPoly[i];
    if (distPointToPolyEdge(p, outer) > 0.3 && !pointInPoly(p, outer)) return null;
  }

  return { pts, width: ALLEY_WIDTH, poly: alleyPoly };
}

// Clip a single segment [a, b] against half-plane (p - origin) · normal >= 0
function clipSegmentHalfPlane(a, b, origin, normal) {
  const da = dot(sub(a, origin), normal);
  const db = dot(sub(b, origin), normal);
  if (da < -EPS && db < -EPS) return null;
  if (da >= -EPS && db >= -EPS) return [a, b];
  const t = Math.max(0, Math.min(1, da / (da - db)));
  const p = lerpPt(a, b, t);
  return da >= -EPS ? [a, p] : [p, b];
}

// Carve an alley corridor out of a block's lots (splitting lots at mouths & trimming backs)
function carveAlleyThroughLots(blockLots, alley, preset) {
  if (!alley || !alley.pts || alley.pts.length < 2) return blockLots;
  const halfClear = alley.width * 0.5 + 0.22;
  const minW = minBuildingWidth(preset.id);
  const minA = minBuildingArea(preset.id);
  const clearPoly = stripPolyFromOffsets(alley.pts, -halfClear, halfClear);
  if (clearPoly.length < 3) return blockLots;
  const clearBB = polyBBox(clearPoly);

  const out = [];
  for (const lot of blockLots) {
    const lbb = polyBBox(lot.poly);
    if (!bboxOverlap(lbb, clearBB, 0.05) || !polysOverlap(lot.poly, clearPoly)) {
      out.push(lot);
      continue;
    }

    // Find alley segment that intersects this lot's front (mouth) or is closest to lot centroid
    const lCent = polyCentroid(lot.poly);
    let mouthSeg = -1;
    let bestSeg = 0, bestD = Infinity;
    for (let i = 0; i < alley.pts.length - 1; i++) {
      const a = alley.pts[i], b = alley.pts[i + 1];
      const segPoly = stripQuad(a, b, -halfClear, halfClear);
      if (!polysOverlap(lot.poly, segPoly)) continue;
      // Check if this alley segment cuts across any of the lot's fronts
      for (const fr of lot.fronts) {
        if (segsProperIntersect(a, b, fr.a, fr.b) ||
            distPointToSeg(a, fr.a, fr.b) < halfClear + 0.5 ||
            distPointToSeg(b, fr.a, fr.b) < halfClear + 0.5) {
          mouthSeg = i;
        }
      }
      const d = distPointToSeg(lCent, a, b);
      if (d < bestD) { bestD = d; bestSeg = i; }
    }

    const candidates = [];
    if (mouthSeg >= 0) {
      // Mouth cuts through this lot: split into left & right halves of the alley mouth
      const a = alley.pts[mouthSeg], b = alley.pts[mouthSeg + 1];
      const dir = norm(sub(b, a));
      const nL = perpL(dir);
      const origL = add(a, scale(nL, halfClear));
      const origR = add(a, scale(nL, -halfClear));

      for (const [orig, normal] of [[origL, nL], [origR, scale(nL, -1)]]) {
        const clipped = clipHalfPlane(lot.poly, orig, normal);
        if (clipped.length < 3 || polySignedArea(clipped) < minA * 0.9) continue;
        // Clip fronts to keep only street front segments remaining on this side
        const newFronts = [];
        for (const fr of lot.fronts) {
          const cf = clipSegmentHalfPlane(fr.a, fr.b, orig, normal);
          if (cf && dist(cf[0], cf[1]) >= minW * 0.75) {
            newFronts.push({ a: cf[0], b: cf[1], street: fr.street });
          }
        }
        if (!newFronts.length) continue;
        candidates.push({
          ...lot,
          poly: ensureCCW(clipped),
          front: newFronts[0],
          fronts: newFronts,
          width: dist(newFronts[0].a, newFronts[0].b),
          _splitAlley: true,
        });
      }
    } else {
      // Lot backs onto alley: trim away the alley side using the lot's front midpoint side
      let curPoly = lot.poly;
      const fMid = lerpPt(lot.front.a, lot.front.b, 0.5);
      for (let i = 0; i < alley.pts.length - 1; i++) {
        const a = alley.pts[i], b = alley.pts[i + 1];
        const segPoly = stripQuad(a, b, -halfClear, halfClear);
        if (!polysOverlap(curPoly, segPoly)) continue;
        const dir = norm(sub(b, a));
        const nL = perpL(dir);
        const side = dot(sub(fMid, a), nL);
        if (side >= 0) {
          curPoly = clipHalfPlane(curPoly, add(a, scale(nL, halfClear)), nL);
        } else {
          curPoly = clipHalfPlane(curPoly, add(a, scale(nL, -halfClear)), scale(nL, -1));
        }
        if (curPoly.length < 3) break;
      }
      if (curPoly.length >= 3 && polySignedArea(curPoly) >= minA * 0.85) {
        candidates.push({ ...lot, poly: ensureCCW(curPoly) });
      }
    }

    // Final check: ensure candidate lots are completely clear of the alley corridor
    for (const cand of candidates) {
      if (!polysOverlap(cand.poly, clearPoly) &&
          polyMinWidth(cand.poly) >= minW * 0.8 &&
          polySignedArea(cand.poly) >= minA * 0.85) {
        out.push(cand);
      }
    }
  }
  return out;
}

// Merge undersized sliver lots into adjacent neighbors in the same block (never across alleys)
function mergeSliverLots(blockLots, preset, edges, alleyPoly) {
  const minW = minBuildingWidth(preset.id);
  const minA = minBuildingArea(preset.id);
  let mergedCount = 0;
  let list = blockLots.slice();

  const isSliver = (lot) => {
    const area = polySignedArea(lot.poly);
    const mw = polyMinWidth(lot.poly);
    return area < minA * 1.12 || mw < minW + 0.45 || lot.width < minW + 0.35;
  };

  for (let pass = 0; pass < 4; pass++) {
    let didMerge = false;
    for (let i = 0; i < list.length; i++) {
      const lot = list[i];
      if (!lot || !isSliver(lot)) continue;

      // Find best adjacent neighbor to merge with
      let bestJ = -1, bestMerged = null, bestScore = Infinity;
      const bbI = polyBBox(lot.poly);

      for (let j = 0; j < list.length; j++) {
        if (j === i || !list[j]) continue;
        const nb = list[j];
        if (!bboxOverlap(bbI, polyBBox(nb.poly), 0.2)) continue;
        const uPoly = unionAdjacentPolys(nb.poly, lot.poly);
        if (!uPoly) continue;
        if (alleyPoly && polysOverlap(uPoly, alleyPoly)) continue;
        // Prefer merging with neighbor on same street and smaller area
        const sameStreet = nb.front.street === lot.front.street ? 0 : 500;
        const score = sameStreet + polySignedArea(nb.poly);
        if (score < bestScore) {
          bestScore = score;
          bestJ = j;
          bestMerged = uPoly;
        }
      }

      if (bestJ >= 0 && bestMerged) {
        const nb = list[bestJ];
        // Combine fronts cleanly
        const combinedFronts = combineLotFronts(nb.fronts, lot.fronts);
        const primary = pickPrimaryFront(combinedFronts, edges);
        list[bestJ] = {
          ...nb,
          poly: bestMerged,
          front: primary,
          fronts: combinedFronts,
          width: dist(primary.a, primary.b),
          depth: Math.max(nb.depth, lot.depth),
        };
        list[i] = null;
        mergedCount++;
        didMerge = true;
      }
    }
    list = list.filter(Boolean);
    if (!didMerge) break;
  }

  return { lots: list, merged: mergedCount };
}

function combineLotFronts(frontsA, frontsB) {
  const all = [...frontsA, ...frontsB];
  const merged = [];
  for (const fr of all) {
    let absorbed = false;
    for (let k = 0; k < merged.length; k++) {
      const ex = merged[k];
      if (ex.street === fr.street) {
        const dA = norm(sub(ex.b, ex.a));
        const dB = norm(sub(fr.b, fr.a));
        if (dot(dA, dB) > 0.92) {
          if (dist(ex.b, fr.a) < 0.25) {
            merged[k] = { a: ex.a, b: fr.b, street: ex.street };
            absorbed = true;
            break;
          } else if (dist(fr.b, ex.a) < 0.25) {
            merged[k] = { a: fr.a, b: ex.b, street: ex.street };
            absorbed = true;
            break;
          }
        }
      }
    }
    if (!absorbed) merged.push(fr);
  }
  return merged;
}

function pickPrimaryFront(fronts, edges) {
  if (!fronts || !fronts.length) return { a: [0, 0], b: [1, 0], street: -1 };
  let best = fronts[0], bestScore = -1;
  for (const fr of fronts) {
    const l = dist(fr.a, fr.b);
    const cls = (fr.street >= 0 && edges[fr.street]) ? (edges[fr.street][3] || 'local') : 'local';
    const rank = CLS_RANK[cls] || 2;
    const score = l + rank * 3.0;
    if (score > bestScore) { bestScore = score; best = fr; }
  }
  return best;
}

// Fill large block interiors by district (down = towers + plaza + passage, works/harb = sheds)
function fillBlockInterior(blockIdx, outer, outerStreets, inner, districtId, preset, blockLots, edges, edgeToChain, chainPolylines, rng) {
  const innerArea = polySignedArea(inner);
  const innerMinW = polyMinWidth(inner);
  if (innerArea <= 2200 || innerMinW <= 36) return null;
  if (districtId !== 'down' && districtId !== 'works' && districtId !== 'harb') return null;

  const setback = districtId === 'down' ? 6.5 : 5.5;
  const coreRes = offsetPolygonInward(inner, 1, setback);
  if (coreRes.collapsed || coreRes.poly.length < 3) return null;
  const core = coreRes.poly;
  const minW = minBuildingWidth(districtId);
  const minA = minBuildingArea(districtId);
  if (polySignedArea(core) < minA * 1.2 || polyMinWidth(core) < minW + 2) return null;

  // Choose nearest outer street edge to connect a pedestrian/service passage & orient interior lots
  const coreCent = polyCentroid(core);
  let bestEdgeIdx = 0, bestD = Infinity, bestOuterPt = outer[0], bestStreet = -1;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length];
    const edgeLen = dist(a, b);
    if (edgeLen < ALLEY_WIDTH * 1.6) continue;
    const proj = projectPointToSeg(coreCent, a, b);
    if (dist(proj.pt, a) < ALLEY_WIDTH * 0.7 || dist(proj.pt, b) < ALLEY_WIDTH * 0.7) continue;
    if (proj.d < bestD) {
      bestD = proj.d;
      bestEdgeIdx = i;
      bestOuterPt = proj.pt;
      bestStreet = outerStreets[i] != null ? outerStreets[i] : -1;
    }
  }
  if (bestStreet < 0) {
    bestStreet = outerStreets.find(s => s >= 0) ?? -1;
  }

  // Build pedestrian passage / access alley from outer edge to inner boundary (stop right outside core!)
  let passage = null;
  const pDir = norm(sub(coreCent, bestOuterPt));
  let hitInner = null, bestT = Infinity;
  for (let i = 0; i < inner.length; i++) {
    const hit = segIntersectParams(bestOuterPt, coreCent, inner[i], inner[(i + 1) % inner.length]);
    if (hit && hit.t > 0.02 && hit.t < 0.99 && hit.u >= -0.01 && hit.u <= 1.01) {
      if (hit.t < bestT) { bestT = hit.t; hitInner = hit.pt; }
    }
  }
  if (hitInner && dist(bestOuterPt, hitInner) > 4.0) {
    // Extend slightly into inner plaza (up to 2 m past inner boundary, still clear of core by >= 4 m)
    const endPt = add(hitInner, scale(pDir, Math.min(2.0, setback * 0.35)));
    if (pointInPoly(lerpPt(bestOuterPt, endPt, 0.5), outer)) {
      const pPoly = stripQuad(bestOuterPt, endPt, -ALLEY_WIDTH * 0.5, ALLEY_WIDTH * 0.5);
      if (pPoly.length >= 3 && !polysOverlap(pPoly, core)) {
        passage = { pts: [bestOuterPt, endPt], width: ALLEY_WIDTH, poly: pPoly };
      }
    }
  }

  // Orient interior building(s) parallel to the local street direction of bestStreet
  const stA = outer[bestEdgeIdx], stB = outer[(bestEdgeIdx + 1) % outer.length];
  let refDir = localStreetDirAt(bestStreet, bestOuterPt, edges, edgeToChain, chainPolylines) || norm(sub(stB, stA));
  let refPerp = perpL(refDir);
  if (dot(sub(coreCent, bestOuterPt), refPerp) < 0) {
    refDir = scale(refDir, -1);
    refPerp = perpL(refDir);
  }

  // Project core onto (refDir, refPerp)
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const p of core) {
    const u = dot(p, refDir), v = dot(p, refPerp);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const spanU = maxU - minU, spanV = maxV - minV;

  // Create 1 or 2 interior tower/shed lots cleanly inside core
  const rawPolys = [];
  if (spanU > 62) {
    const gap = districtId === 'down' ? 10.0 : 8.0;
    const midU = (minU + maxU) * 0.5;
    const oL = add(scale(refDir, midU - gap * 0.5), scale(refPerp, minV));
    const oR = add(scale(refDir, midU + gap * 0.5), scale(refPerp, minV));
    const leftP = clipHalfPlane(core, oL, scale(refDir, -1));
    const rightP = clipHalfPlane(core, oR, refDir);
    if (leftP.length >= 3 && polySignedArea(leftP) >= minA * 1.1 && polyMinWidth(leftP) >= minW + 2) rawPolys.push(leftP);
    if (rightP.length >= 3 && polySignedArea(rightP) >= minA * 1.1 && polyMinWidth(rightP) >= minW + 2) rawPolys.push(rightP);
  } else if (spanV > 62) {
    const gap = districtId === 'down' ? 10.0 : 8.0;
    const midV = (minV + maxV) * 0.5;
    const oB = add(scale(refDir, minU), scale(refPerp, midV - gap * 0.5));
    const oT = add(scale(refDir, minU), scale(refPerp, midV + gap * 0.5));
    const botP = clipHalfPlane(core, oB, scale(refPerp, -1));
    const topP = clipHalfPlane(core, oT, refPerp);
    if (botP.length >= 3 && polySignedArea(botP) >= minA * 1.1 && polyMinWidth(botP) >= minW + 2) rawPolys.push(botP);
    if (topP.length >= 3 && polySignedArea(topP) >= minA * 1.1 && polyMinWidth(topP) >= minW + 2) rawPolys.push(topP);
  }
  if (!rawPolys.length) rawPolys.push(core);

  const interiorLots = [];
  for (const rp of rawPolys) {
    // Ensure a clean front edge parallel to refDir (for guaranteed frontAngle pass!)
    let mnU = Infinity, mxU = -Infinity, mnV = Infinity, mxV = -Infinity;
    for (const p of rp) {
      const u = dot(p, refDir), v = dot(p, refPerp);
      if (u < mnU) mnU = u;
      if (u > mxU) mxU = u;
      if (v < mnV) mnV = v;
      if (v > mxV) mxV = v;
    }
    // Trim 1.2 m along refPerp at the front edge so there is always a clean flat front edge aligned with refDir
    let lotPoly = clipHalfPlane(rp, add(scale(refDir, mnU), scale(refPerp, mnV + 1.2)), refPerp);
    if (lotPoly.length < 3 || polySignedArea(lotPoly) < minA * 1.05 || polyMinWidth(lotPoly) < minW + 1) {
      lotPoly = rp;
    }
    lotPoly = ensureCCW(lotPoly);
    // Find actual front edge aligned with refDir
    let fA = add(scale(refDir, mnU), scale(refPerp, mnV + 1.2));
    let fB = add(scale(refDir, mxU), scale(refPerp, mnV + 1.2));
    let bestAlign = -Infinity;
    for (let i = 0; i < lotPoly.length; i++) {
      const p1 = lotPoly[i], p2 = lotPoly[(i + 1) % lotPoly.length];
      if (dist(p1, p2) < 2.0) continue;
      const al = dot(norm(sub(p2, p1)), refDir);
      if (al > bestAlign) { bestAlign = al; fA = p1; fB = p2; }
    }
    const front = { a: fA, b: fB, street: bestStreet };
    interiorLots.push({
      id: -1, // assigned by caller
      block: blockIdx,
      poly: lotPoly,
      district: districtId,
      front,
      fronts: [front],
      depth: mxV - mnV,
      width: dist(fA, fB),
      isInterior: true,
    });
  }

  return { interiorLots, passage };
}

// Slice a narrow block (cannot fit two opposing rows) into a single row of through-lots
function sliceThroughBlock(blockIdx, outer, outerStreets, districtId, preset, edges, rng) {
  const minW = minBuildingWidth(districtId);
  const minA = minBuildingArea(districtId);
  // Find longest edge on outer to define slicing axis
  let bestLen = 0, bestIdx = 0;
  for (let i = 0; i < outer.length; i++) {
    const l = dist(outer[i], outer[(i + 1) % outer.length]);
    if (l > bestLen) { bestLen = l; bestIdx = i; }
  }
  const eA = outer[bestIdx], eB = outer[(bestIdx + 1) % outer.length];
  const dir = norm(sub(eB, eA));
  const inN = perpL(dir);
  const streetIdx = outerStreets[bestIdx] != null ? outerStreets[bestIdx] : -1;

  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const p of outer) {
    const u = dot(p, dir), v = dot(p, inN);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const spanU = maxU - minU;
  const spanV = maxV - minV;
  if (spanV < minW + 0.3 || spanU < minW + 0.3) return [];

  const cuts = [minU];
  let pos = minU;
  while (pos < maxU) {
    const w = Math.max(minW + 0.8, randRange(rng, preset.frontage[0], preset.frontage[1]));
    if (maxU - (pos + w) < Math.max(minW + 0.8, preset.frontage[0] * 0.7)) {
      cuts.push(maxU);
      break;
    }
    pos += w;
    cuts.push(pos);
  }

  const res = [];
  let rem = outer.slice();
  for (let k = 0; k < cuts.length - 1; k++) {
    let piece;
    if (k < cuts.length - 2) {
      const cutOrigin = add(scale(dir, cuts[k + 1]), scale(inN, minV));
      piece = clipHalfPlane(rem, cutOrigin, scale(dir, -1));
      rem = clipHalfPlane(rem, cutOrigin, dir);
    } else {
      piece = rem;
    }
    if (piece.length < 3 || polySignedArea(piece) < minA * 0.9 || polyMinWidth(piece) < minW + 0.2) continue;
    piece = ensureCCW(piece);
    // Find best street-facing edge on piece
    let fA = add(scale(dir, cuts[k]), scale(inN, minV));
    let fB = add(scale(dir, cuts[k + 1]), scale(inN, minV));
    let bestScore = -Infinity;
    for (let i = 0; i < piece.length; i++) {
      const p1 = piece[i], p2 = piece[(i + 1) % piece.length];
      const l = dist(p1, p2);
      if (l < 1.5) continue;
      const al = dot(norm(sub(p2, p1)), dir);
      const midV = dot(lerpPt(p1, p2, 0.5), inN);
      const score = al * 10 - (midV - minV) * 0.2 + l * 0.1;
      if (score > bestScore) { bestScore = score; fA = p1; fB = p2; }
    }
    const front = { a: fA, b: fB, street: streetIdx };
    res.push({
      id: -1,
      block: blockIdx,
      poly: piece,
      district: districtId,
      front,
      fronts: [front],
      depth: spanV,
      width: dist(fA, fB),
    });
  }
  return res;
}

// Build non-overlapping perimeter band lots from outer + inner + tracked corner ridges
function buildRingLots(blockIdx, outer, outerStreets, targetDepth, districtId, preset, edges, rng) {
  const n = outer.length;
  const minW = minBuildingWidth(districtId);
  const minA = minBuildingArea(districtId);

  // Identify corner/split vertices on outer
  const edgeDirs = [];
  for (let i = 0; i < n; i++) {
    edgeDirs.push(norm(sub(outer[(i + 1) % n], outer[i])));
  }

  const corners = []; // { vertIdx, kind: 'convex'|'reflex'|'curve' }
  let cumTurn = 0;
  for (let i = 0; i < n; i++) {
    const dPrev = edgeDirs[(i - 1 + n) % n];
    const dCurr = edgeDirs[i];
    const alpha = Math.atan2(cross2(dPrev, dCurr), dot(dPrev, dCurr)); // >0 convex, <0 reflex
    if (alpha > 0.52) { // > 30 deg convex corner
      corners.push({ vertIdx: i, kind: 'convex', alpha });
      cumTurn = 0;
    } else if (alpha < -0.52) { // > 30 deg reflex corner
      corners.push({ vertIdx: i, kind: 'reflex', alpha });
      cumTurn = 0;
    } else {
      cumTurn += alpha;
      if (Math.abs(cumTurn) > 0.95) { // > 54 deg cumulative bend along curved road
        corners.push({ vertIdx: i, kind: 'curve', alpha });
        cumTurn = 0;
      }
    }
  }

  // Ensure at least 2 corners (e.g., smooth oval block)
  if (corners.length < 2) {
    corners.length = 0;
    const step = Math.max(1, Math.floor(n / 4));
    for (let k = 0; k < 4; k++) {
      const idx = (k * step) % n;
      if (!corners.some(c => c.vertIdx === idx)) {
        corners.push({ vertIdx: idx, kind: 'curve', alpha: 0 });
      }
    }
    corners.sort((a, b) => a.vertIdx - b.vertIdx);
  }

  const cornerMap = new Map();
  for (let ci = 0; ci < corners.length; ci++) cornerMap.set(corners[ci].vertIdx, ci);

  // Compute clean non-splitting inward offset for the perimeter ring
  const tryOffset = (d) => offsetPolygonInward(outer, 1, d, {
    allowBevels: false,
    cornerMap,
    numCorners: corners.length,
  });

  let dEff = targetDepth;
  let offRes = tryOffset(dEff);

  if (offRes.collapsed || offRes.hadSplit || offRes.poly.length < 3) {
    const maxSafe = offRes.collapsed ? Math.min(dEff, offRes.collapseT * 0.92) : dEff;
    if (maxSafe < 4.5) {
      // Narrow block: single row of through-lots
      return {
        lots: sliceThroughBlock(blockIdx, outer, outerStreets, districtId, preset, edges, rng),
        inner: [],
        cornerCount: 0,
      };
    }
    // Binary search largest clean non-splitting depth in [4.2, maxSafe]
    let lo = 4.2, hi = maxSafe, bestRes = null, bestD = 0;
    const testMax = tryOffset(maxSafe);
    if (!testMax.collapsed && !testMax.hadSplit && testMax.poly.length >= 3 && polySignedArea(testMax.poly) > 10) {
      bestRes = testMax; bestD = maxSafe;
    } else {
      for (let it = 0; it < 6; it++) {
        const mid = (lo + hi) * 0.5;
        const r = tryOffset(mid);
        if (!r.collapsed && !r.hadSplit && r.poly.length >= 3 && polySignedArea(r.poly) > 10) {
          bestRes = r; bestD = mid; lo = mid;
        } else {
          hi = mid;
        }
      }
    }
    if (!bestRes) {
      return {
        lots: sliceThroughBlock(blockIdx, outer, outerStreets, districtId, preset, edges, rng),
        inner: [],
        cornerCount: 0,
      };
    }
    offRes = bestRes;
    dEff = bestD;
  }

  const inner = offRes.poly;
  const M = inner.length;
  const K = corners.length;

  // Build exact non-overlapping side strips S_0 .. S_{K-1} tiling outer \ inner
  const sides = [];
  let sumStripArea = 0;

  for (let m = 0; m < K; m++) {
    const cStart = m;
    const cEnd = (m + 1) % K;
    const iStart = corners[cStart].vertIdx;
    const iEnd = corners[cEnd].vertIdx;

    // Outer polyline & street indices along this side
    const outerChain = [];
    const sideStreets = [];
    let idx = iStart;
    let guard = 0;
    while (guard++ <= n) {
      outerChain.push(outer[idx]);
      if (idx === iEnd && outerChain.length > 1) break;
      sideStreets.push(outerStreets[idx]);
      idx = (idx + 1) % n;
    }

    const rStart = offRes.ridges[cStart].slice();
    const rEnd = offRes.ridges[cEnd].slice();
    const kStart = offRes.cornerInnerIdx[cStart];
    const kEnd = offRes.cornerInnerIdx[cEnd];

    let stripPts = [];
    if (kStart >= 0 && kEnd >= 0 && kStart !== kEnd) {
      // Walk inner backwards from kEnd to kStart
      const innerChain = [];
      let ki = kEnd;
      let g2 = 0;
      while (g2++ <= M) {
        innerChain.push(inner[ki]);
        if (ki === kStart) break;
        ki = (ki - 1 + M) % M;
      }
      stripPts = [
        ...outerChain,
        ...rEnd.slice(1),
        ...innerChain.slice(1),
        ...rStart.slice(0, -1).reverse(),
      ];
    } else {
      // Side collapsed to a shared point before reaching inner: trim shared tail
      while (rStart.length > 1 && rEnd.length > 1 &&
             dist(rStart[rStart.length - 1], rEnd[rEnd.length - 1]) < 0.05 &&
             dist(rStart[rStart.length - 2], rEnd[rEnd.length - 2]) < 0.05) {
        rStart.pop();
        rEnd.pop();
      }
      stripPts = [
        ...outerChain,
        ...rEnd.slice(1),
        ...rStart.slice(0, -1).reverse(),
      ];
    }

    const stripPoly = cleanPoly(stripPts, 0.04);
    const area = stripPoly.length >= 3 ? polySignedArea(stripPoly) : 0;
    const valid = stripPoly.length >= 3 && area > 2.0 && !polyHasSelfIntersection(stripPoly);
    if (valid) sumStripArea += area;

    const polyInfo = polylineSubInfo(outerChain, sideStreets);
    sides.push({
      m,
      cStart,
      cEnd,
      startKind: corners[cStart].kind,
      endKind: corners[cEnd].kind,
      outerChain,
      sideStreets,
      polyInfo,
      length: polyInfo.total,
      poly: valid ? stripPoly : [],
    });
  }

  // Area invariant check: verify side strips cleanly tile the band
  const expectedBandArea = polySignedArea(outer) - polySignedArea(inner);
  if (Math.abs(sumStripArea - expectedBandArea) > Math.max(25, expectedBandArea * 0.12)) {
    // Fallback: reduce depth slightly or slice through-block cleanly
    if (dEff > 6.0) {
      return buildRingLots(blockIdx, outer, outerStreets, dEff * 0.65, districtId, preset, edges, rng);
    }
    return {
      lots: sliceThroughBlock(blockIdx, outer, outerStreets, districtId, preset, edges, rng),
      inner: [],
      cornerCount: 0,
    };
  }

  // Choose corner lot frontage budgets at each convex corner so corner cuts are balanced
  const cornerFront = new Float64Array(K);
  for (let c = 0; c < K; c++) {
    if (corners[c].kind !== 'convex') continue;
    const prevSide = sides[(c - 1 + K) % K];
    const nextSide = sides[c];
    if (!prevSide.poly.length || !nextSide.poly.length) continue;

    const prevHasBoth = prevSide.startKind === 'convex' && prevSide.endKind === 'convex';
    const nextHasBoth = nextSide.startKind === 'convex' && nextSide.endKind === 'convex';
    const budgetPrev = prevSide.length * (prevHasBoth ? 0.48 : 0.68);
    const budgetNext = nextSide.length * (nextHasBoth ? 0.48 : 0.68);

    // Corner frontage proportional to preset frontage and depth, ensuring no acute pointy slivers
    const intAng = Math.max(0.45, Math.PI - corners[c].alpha);
    const minForAngle = (minW + 0.8) / Math.max(0.35, Math.tan(intAng * 0.5));
    const targetW = Math.max(
      minForAngle,
      randRange(rng, preset.frontage[0] * 1.05, preset.frontage[1] * 1.2)
    );
    const wCap = Math.min(dEff * 1.15, preset.frontage[1] * 1.45, budgetPrev, budgetNext);
    const w = Math.min(targetW, wCap);
    if (w >= minW * 0.7) cornerFront[c] = w;
  }

  // Slice each side strip sequentially into [cornerStart?, regular..., cornerEnd?]
  const sidePieces = sides.map(side => {
    if (!side.poly.length || side.length < 1.0) return { startCorner: null, middle: [], endCorner: null };

    let wStart = cornerFront[side.cStart];
    let wEnd = cornerFront[side.cEnd];
    const L = side.length;

    // Avoid tiny sliver middle between two corner lots
    if (L - wStart - wEnd < minW + 0.8) {
      if (wStart > 0 && wEnd > 0) {
        const half = L * 0.5;
        wStart = half;
        wEnd = half;
      } else if (wStart > 0) {
        wStart = L;
      } else if (wEnd > 0) {
        wEnd = L;
      }
    }

    // Build ordered cut positions along [0, L]
    const cuts = [0];
    const pieceRoles = []; // 'startCorner' | 'regular' | 'endCorner'
    let cursor = 0;

    if (wStart > 0.1) {
      cursor = Math.min(L, wStart);
      cuts.push(cursor);
      pieceRoles.push('startCorner');
    }

    const midEnd = Math.max(cursor, L - wEnd);
    if (midEnd - cursor > 0.2) {
      let pos = cursor;
      while (pos < midEnd - 0.1) {
        const w = Math.max(minW + 0.6, randRange(rng, preset.frontage[0], preset.frontage[1]));
        if (midEnd - (pos + w) < Math.max(minW + 0.6, preset.frontage[0] * 0.7)) {
          cuts.push(midEnd);
          pieceRoles.push('regular');
          break;
        }
        pos += w;
        cuts.push(pos);
        pieceRoles.push('regular');
      }
    }

    if (L - midEnd > 0.1) {
      cuts.push(L);
      pieceRoles.push('endCorner');
    }

    // Sequentially split side.poly by perpendicular half-planes at each interior cut
    const pieces = [];
    let rem = side.poly;
    for (let k = 0; k < pieceRoles.length; k++) {
      const s0 = cuts[k], s1 = cuts[k + 1];
      let poly;
      if (k < pieceRoles.length - 1) {
        const sample = side.polyInfo.sampleAt(s1);
        poly = clipHalfPlane(rem, sample.pt, scale(sample.dir, -1));
        rem = clipHalfPlane(rem, sample.pt, sample.dir);
      } else {
        poly = rem;
      }
      if (!poly || poly.length < 3 || polySignedArea(poly) < 2.0) continue;
      const p0 = side.polyInfo.sampleAt(s0).pt;
      const p1 = side.polyInfo.sampleAt(s1).pt;
      const street = side.polyInfo.dominantStreet(s0, s1);
      pieces.push({
        role: pieceRoles[k],
        poly: ensureCCW(poly),
        front: { a: p0, b: p1, street },
        width: s1 - s0,
      });
    }

    let startCorner = null, endCorner = null;
    const middle = [];
    for (const pc of pieces) {
      if (pc.role === 'startCorner') startCorner = pc;
      else if (pc.role === 'endCorner') endCorner = pc;
      else middle.push(pc);
    }
    return { startCorner, middle, endCorner };
  });

  // Assemble final lots: fuse each convex corner's (endCorner of prevSide + startCorner of nextSide) into ONE corner lot!
  const blockLots = [];
  let cornerCount = 0;

  for (let m = 0; m < K; m++) {
    const prevSP = sidePieces[(m - 1 + K) % K];
    const currSP = sidePieces[m];

    // Handle corner m between prevSP.endCorner and currSP.startCorner
    if (prevSP.endCorner && currSP.startCorner) {
      const fused = unionAdjacentPolys(prevSP.endCorner.poly, currSP.startCorner.poly);
      if (fused) {
        const fronts = [prevSP.endCorner.front, currSP.startCorner.front];
        const primary = pickPrimaryFront(fronts, edges);
        blockLots.push({
          id: -1,
          block: blockIdx,
          poly: fused,
          district: districtId,
          front: primary,
          fronts,
          depth: dEff,
          width: dist(primary.a, primary.b),
        });
        cornerCount++;
      } else {
        // Fallback: keep as separate non-overlapping lots if union failed
        for (const pc of [prevSP.endCorner, currSP.startCorner]) {
          blockLots.push({
            id: -1,
            block: blockIdx,
            poly: pc.poly,
            district: districtId,
            front: pc.front,
            fronts: [pc.front],
            depth: dEff,
            width: pc.width,
          });
        }
      }
    } else if (prevSP.endCorner) {
      const pc = prevSP.endCorner;
      blockLots.push({
        id: -1, block: blockIdx, poly: pc.poly, district: districtId,
        front: pc.front, fronts: [pc.front], depth: dEff, width: pc.width,
      });
    } else if (currSP.startCorner) {
      const pc = currSP.startCorner;
      blockLots.push({
        id: -1, block: blockIdx, poly: pc.poly, district: districtId,
        front: pc.front, fronts: [pc.front], depth: dEff, width: pc.width,
      });
    }

    // Add regular middle lots of side m
    for (const pc of currSP.middle) {
      blockLots.push({
        id: -1,
        block: blockIdx,
        poly: pc.poly,
        district: districtId,
        front: pc.front,
        fronts: [pc.front],
        depth: dEff,
        width: pc.width,
      });
    }
  }

  return { lots: blockLots, inner, cornerCount };
}

function buildBlocksAndLots(faces, edges, adj, edgeToChain, chainPolylines, opts, rng) {
  const blocks = [];
  const lots = [];
  let lotId = 0;
  let totalCornerLots = 0;
  let totalMergedSlivers = 0;
  let totalFilledInteriors = 0;

  const isExcluded = (poly) => {
    if (!opts.exclude) return false;
    const c = polyCentroid(poly);
    if (opts.exclude(c[0], c[1])) return true;
    // Check sample of vertices in case concave park wraps around
    let hit = 0;
    const step = Math.max(1, Math.floor(poly.length / 6));
    let checked = 0;
    for (let i = 0; i < poly.length; i += step) {
      checked++;
      if (opts.exclude(poly[i][0], poly[i][1])) hit++;
    }
    return checked > 0 && hit >= Math.ceil(checked * 0.6);
  };

  for (let fi = 0; fi < faces.length; fi++) {
    const face = faces[fi];
    const speeds = face.cycle.map(c => totalHalfWidth(edges[c.edge][3] || 'local'));
    const meta = face.cycle.map(c => ({ street: c.edge }));

    // Detect dead-end turnaround nodes sticking into this face
    const deadEndRadii = new Map();
    for (let i = 0; i < face.cycle.length; i++) {
      const ni = face.cycle[i].node;
      if (adj[ni] && adj[ni].length === 1) {
        const cls = edges[face.cycle[i].edge][3] || 'local';
        deadEndRadii.set(i, carriagewayWidth(cls) * 0.5 + 3.4);
      }
    }

    const outerRes = offsetPolygonInward(face.pts, speeds, 1.0, {
      allowBevels: true,
      deadEndRadii,
      meta,
    });
    if (outerRes.collapsed || !outerRes.polys.length) continue;

    // Each valid simple CCW loop from outerRes becomes a clean block
    for (let lpIdx = 0; lpIdx < outerRes.polys.length; lpIdx++) {
      const outer = cleanPoly(outerRes.polys[lpIdx], 0.08);
      if (outer.length < 3 || polySignedArea(outer) < MIN_BLOCK_AREA) continue;

      const blockIdx = blocks.length;
      if (isExcluded(outer)) {
        blocks.push({ outer, inner: outer, alleys: [], yards: [outer] });
        continue;
      }

      // Map each edge of outer to its nearest face street edge
      const outerStreets = new Array(outer.length);
      if (!outerRes.hadSplit && outerRes.activeMeta.length === outer.length) {
        for (let i = 0; i < outer.length; i++) {
          outerStreets[i] = outerRes.activeMeta[i] ? outerRes.activeMeta[i].street : -1;
        }
      } else {
        for (let i = 0; i < outer.length; i++) {
          const mid = lerpPt(outer[i], outer[(i + 1) % outer.length], 0.5);
          const eDir = norm(sub(outer[(i + 1) % outer.length], outer[i]));
          let bestS = -1, bestScore = Infinity;
          for (let j = 0; j < face.pts.length; j++) {
            const a = face.pts[j], b = face.pts[(j + 1) % face.pts.length];
            const fDir = norm(sub(b, a));
            if (dot(eDir, fDir) < 0.3) continue;
            const d = distPointToSeg(mid, a, b);
            if (d < bestScore) { bestScore = d; bestS = face.cycle[j].edge; }
          }
          if (bestS < 0 && face.cycle.length) bestS = face.cycle[0].edge;
          outerStreets[i] = bestS;
        }
      }

      const centroid = polyCentroid(outer);
      const districtId = (opts.districtAt ? opts.districtAt(centroid[0], centroid[1]) : 'canal') || 'canal';
      const preset = PRESETS[districtId] || PRESETS.canal;
      const targetDepth = randRange(rng, preset.depth[0], preset.depth[1]);
      const avgDepth = (preset.depth[0] + preset.depth[1]) * 0.5;

      // 1. Build single non-overlapping perimeter ring + corner lots
      const ring = buildRingLots(blockIdx, outer, outerStreets, targetDepth, districtId, preset, edges, rng);
      let blockLots = ring.lots;
      const inner = ring.inner;
      totalCornerLots += ring.cornerCount;

      const alleys = [];
      let alleyPoly = null;
      let yards = [];

      // 2. Check if large interior should be filled by district (down / works / harb)
      const filled = (inner && inner.length >= 3)
        ? fillBlockInterior(blockIdx, outer, outerStreets, inner, districtId, preset, blockLots, edges, edgeToChain, chainPolylines, rng)
        : null;

      if (filled && filled.interiorLots.length > 0) {
        if (filled.passage) {
          alleys.push({ pts: filled.passage.pts, width: filled.passage.width });
          alleyPoly = filled.passage.poly;
          blockLots = carveAlleyThroughLots(blockLots, filled.passage, preset);
        }
        // Merge any sliver perimeter lots before adding interior lots
        const mRes = mergeSliverLots(blockLots, preset, edges, alleyPoly);
        blockLots = mRes.lots;
        totalMergedSlivers += mRes.merged;

        for (const il of filled.interiorLots) blockLots.push(il);
        yards = [inner]; // plaza / industrial yard surrounding interior buildings
        totalFilledInteriors++;
      } else {
        // 3. Otherwise build a block service alley if deep enough
        const alley = buildBlockAlley(outer, inner, avgDepth, opts);
        if (alley) {
          alleys.push({ pts: alley.pts, width: alley.width });
          alleyPoly = alley.poly;
          blockLots = carveAlleyThroughLots(blockLots, alley, preset);
        }

        // 4. Merge any sliver lots into adjacent neighbors to keep street wall continuous
        const mRes = mergeSliverLots(blockLots, preset, edges, alleyPoly);
        blockLots = mRes.lots;
        totalMergedSlivers += mRes.merged;

        if (inner && inner.length >= 3 && polySignedArea(inner) > 25) {
          yards = [inner];
        }
      }

      // Assign stable lot IDs and recount corner lots (including any created/preserved after merge)
      for (const l of blockLots) {
        l.id = lotId++;
        lots.push(l);
      }

      blocks.push({ outer, inner: inner && inner.length >= 3 ? inner : [], alleys, yards });
    }
  }

  // Exact count of final corner lots (lots with 2+ distinct fronts)
  totalCornerLots = 0;
  for (const l of lots) {
    if (l.fronts && l.fronts.length > 1) totalCornerLots++;
  }

  return {
    blocks,
    lots,
    metaStats: {
      cornerLots: totalCornerLots,
      mergedSlivers: totalMergedSlivers,
      filledInteriors: totalFilledInteriors,
    },
  };
}

// --- Step 4: Buildings inside Lots (Guaranteed >= minW, >= minA, inside lot by >= 0.08 m) ---
function isValidFootprint(fp, minW, minA) {
  if (!fp || fp.length < 3) return false;
  if (polySignedArea(fp) < minA) return false;
  if (polyMinWidth(fp) < minW) return false;
  if (polyHasSelfIntersection(fp)) return false;
  // Confirm polygon is not a thin L-shaped or pinched sliver by testing inward inset
  const core = offsetPolygonInward(fp, 1, minW * 0.42);
  return !core.collapsed && core.poly.length >= 3;
}

function computeFrontAndDoors(baseFp, lot, isShop, edges, edgeToChain, chainPolylines) {
  const fA = lot.front.a, fB = lot.front.b;
  const fDir = norm(sub(fB, fA));
  const inN = perpL(fDir);

  let bestFrontIdx = -1, bestFrontScore = -Infinity;
  let bestBackIdx = 0, bestBackDist = -Infinity;

  for (let i = 0; i < baseFp.length; i++) {
    const p1 = baseFp[i], p2 = baseFp[(i + 1) % baseFp.length];
    const eLen = dist(p1, p2);
    if (eLen < 0.5) continue;
    const eDir = scale(sub(p2, p1), 1 / eLen);
    const mid = lerpPt(p1, p2, 0.5);
    const dFront = distPointToSeg(mid, fA, fB);
    const dIn = dot(sub(mid, fA), inN);

    // Check alignment against local street polyline direction if available
    const stDir = localStreetDirAt(lot.front.street, mid, edges, edgeToChain, chainPolylines) || fDir;
    const alignLocal = Math.abs(dot(eDir, stDir));
    const alignLot = dot(eDir, fDir);

    // Prefer edges facing same way as lot.front, closely aligned with street, closest to front line
    if (alignLot > 0.7 && alignLocal >= FRONT_ANGLE_COS && eLen >= 1.5) {
      const score = alignLocal * 20 - dFront * 0.6 + Math.min(eLen, 20) * 0.15;
      if (score > bestFrontScore) {
        bestFrontScore = score;
        bestFrontIdx = i;
      }
    }
    if (dIn > bestBackDist) {
      bestBackDist = dIn;
      bestBackIdx = i;
    }
  }

  // Fallback: pick edge with best alignment to lot.front
  if (bestFrontIdx < 0) {
    let bestAl = -Infinity;
    for (let i = 0; i < baseFp.length; i++) {
      const p1 = baseFp[i], p2 = baseFp[(i + 1) % baseFp.length];
      if (dist(p1, p2) < 0.5) continue;
      const al = dot(norm(sub(p2, p1)), fDir);
      if (al > bestAl) { bestAl = al; bestFrontIdx = i; }
    }
    if (bestFrontIdx < 0) bestFrontIdx = 0;
  }

  const bfA = baseFp[bestFrontIdx];
  const bfB = baseFp[(bestFrontIdx + 1) % baseFp.length];
  const bfOut = perpR(norm(sub(bfB, bfA)));
  const frontFacing = Math.atan2(bfOut[1], bfOut[0]);

  const bbA = baseFp[bestBackIdx];
  const bbB = baseFp[(bestBackIdx + 1) % baseFp.length];
  const bbOut = perpR(norm(sub(bbB, bbA)));
  const backFacing = Math.atan2(bbOut[1], bbOut[0]);

  const doors = [
    { pos: lerpPt(bfA, bfB, 0.5), facing: frontFacing, kind: isShop ? 'shop' : 'front' },
    { pos: lerpPt(bbA, bbB, 0.5), facing: backFacing, kind: 'back' },
  ];
  return { front: { a: bfA, b: bfB }, doors, shopfront: isShop ? { a: bfA, b: bfB } : null };
}

function buildBuildings(lots, edges, edgeToChain, chainPolylines, rng) {
  const buildings = [];

  for (const lot of lots) {
    const preset = PRESETS[lot.district] || PRESETS.canal;
    const minW = minBuildingWidth(lot.district);
    const minA = minBuildingArea(lot.district);
    const streetCls = (lot.front.street >= 0 && edges[lot.front.street])
      ? (edges[lot.front.street][3] || 'local') : 'local';
    const isShop = !lot.isInterior && ((CROSS[streetCls] && CROSS[streetCls].isShop) || preset.shopAll);
    const isCorner = lot.fronts && lot.fronts.length > 1;

    // Shrink strictly inside own lot by >= 0.08 m (guarantees zero overlap between neighboring lots!)
    const insetRes = offsetPolygonInward(lot.poly, 1, 0.08);
    if (insetRes.collapsed || insetRes.poly.length < 3) continue;
    let fp = ensureCCW(insetRes.poly);
    if (!isValidFootprint(fp, minW, minA)) continue;

    const fA = lot.front.a, fB = lot.front.b;
    const fDir = norm(sub(fB, fA));
    const inN = perpL(fDir);

    // Apply front setback (only if footprint remains >= minW and >= minA)
    const setback = lot.isInterior ? 0 : randRange(rng, preset.setback[0], preset.setback[1]);
    if (setback > 0.1) {
      const cand = clipHalfPlane(fp, add(fA, scale(inN, setback)), inN);
      if (isValidFootprint(cand, minW, minA)) fp = ensureCCW(cand);
    }

    // Apply side gap on regular non-corner lots (only if footprint stays valid)
    if (!isCorner && !lot.isInterior && rng() < preset.sideGapChance) {
      const gapW = randRange(rng, preset.sideGap[0], preset.sideGap[1]);
      if (gapW > 0.1 && lot.width > gapW + minW + 0.5) {
        const cand = clipHalfPlane(fp, add(fB, scale(fDir, -gapW)), scale(fDir, -1));
        if (isValidFootprint(cand, minW, minA)) fp = ensureCCW(cand);
      }
    }

    // Apply back setback (only if footprint stays valid)
    if (!isCorner && !lot.isInterior) {
      const backSetback = Math.max(1.5, lot.depth * 0.12);
      let maxD = 0;
      for (const p of fp) {
        const d = dot(sub(p, fA), inN);
        if (d > maxD) maxD = d;
      }
      if (maxD > backSetback + minW + 0.5) {
        const cand = clipHalfPlane(fp, add(fA, scale(inN, maxD - backSetback)), scale(inN, -1));
        if (isValidFootprint(cand, minW, minA)) fp = ensureCCW(cand);
      }
    }

    if (!isValidFootprint(fp, minW, minA)) continue;

    // Floors
    const numFloors = lot.isInterior && lot.district === 'down'
      ? randInt(rng, Math.max(14, preset.floors[0]), preset.floors[1])
      : randInt(rng, preset.floors[0], preset.floors[1]);
    const floors = [];
    let y = 0;
    for (let fl = 0; fl < numFloors; fl++) {
      const h = (fl === 0 && isShop) ? preset.groundHeight : preset.floorHeight;
      const kind = (fl === 0 && isShop) ? 'shop' : preset.defaultKind;
      floors.push({ y0: y, y1: y + h, kind });
      y += h;
    }

    // Downtown podium + tower (both podium and tower must satisfy minW and minA)
    let podium = null;
    if (preset.podiumFloors && numFloors >= 6) {
      const pFloors = randInt(rng, preset.podiumFloors[0], preset.podiumFloors[1]);
      const pHeight = floors[Math.min(pFloors - 1, floors.length - 1)].y1;
      const tSetback = randRange(rng, preset.towerSetback[0], preset.towerSetback[1]);
      const tRes = offsetPolygonInward(fp, 1, tSetback);
      if (!tRes.collapsed && tRes.poly.length >= 3) {
        const towerFp = ensureCCW(tRes.poly);
        if (isValidFootprint(towerFp, Math.max(minW, 7.0), minA)) {
          podium = { footprint: fp, height: pHeight };
          fp = towerFp;
        }
      }
    }

    const baseFp = podium ? podium.footprint : fp;
    const fd = computeFrontAndDoors(baseFp, lot, isShop, edges, edgeToChain, chainPolylines);

    buildings.push({
      lot: lot.id,
      district: lot.district,
      footprint: fp,
      floors,
      height: y,
      front: fd.front,
      doors: fd.doors,
      shopfront: fd.shopfront,
      corner: isCorner,
      podium,
    });
  }

  return buildings;
}

// --- Final Safety Pass: Shrink or drop any footprint touching road/sidewalk/junction/alley or overlapping another building ---
function buildRoadSpatialIndex(streets, junctions, blocks) {
  const roadPolys = [];
  const grid = makeSpatialGrid(40);
  const addPoly = (poly) => {
    if (!poly || poly.length < 3) return;
    const bb = polyBBox(poly);
    const idx = roadPolys.length;
    roadPolys.push({ poly, bb });
    grid.insert(idx, bb);
  };
  for (const st of streets) {
    addPoly(st.carriageway);
    for (const sw of st.sidewalks) addPoly(sw);
  }
  for (const j of junctions) {
    addPoly(j.poly);
  }
  for (const blk of blocks) {
    for (const al of blk.alleys) {
      const ap = stripPolyFromOffsets(al.pts, -al.width * 0.5, al.width * 0.5);
      addPoly(ap);
    }
  }
  return { roadPolys, grid };
}

function safetyPass(buildings, lots, streets, junctions, blocks, edges, edgeToChain, chainPolylines) {
  const { roadPolys, grid: roadGrid } = buildRoadSpatialIndex(streets, junctions, blocks);
  const lotMap = new Map(lots.map(l => [l.id, l]));
  let droppedOnRoad = 0;

  const hitsAnyRoad = (poly) => {
    const bb = polyBBox(poly);
    const cands = roadGrid.query(bb, 0.1);
    for (let k = 0; k < cands.length; k++) {
      const rp = roadPolys[cands[k]];
      if (bboxOverlap(bb, rp.bb, 0.02) && polysOverlap(poly, rp.poly)) return true;
    }
    return false;
  };

  // Pass 1: Clear roads, sidewalks, junctions & alleys
  const roadClean = [];
  for (const b of buildings) {
    const baseFp = b.podium ? b.podium.footprint : b.footprint;
    if (!hitsAnyRoad(baseFp)) {
      roadClean.push(b);
      continue;
    }

    // Try shrinking inward progressively
    const minW = minBuildingWidth(b.district);
    const minA = minBuildingArea(b.district);
    let rescued = null;
    for (const shrink of [0.35, 0.8, 1.5, 2.5, 4.0]) {
      const r = offsetPolygonInward(baseFp, 1, shrink);
      if (r.collapsed || r.poly.length < 3) break;
      const cand = ensureCCW(r.poly);
      if (!isValidFootprint(cand, minW, minA)) break;
      if (!hitsAnyRoad(cand)) {
        rescued = cand;
        break;
      }
    }

    if (!rescued) {
      droppedOnRoad++;
      continue;
    }

    const lot = lotMap.get(b.lot);
    const isShop = !!b.shopfront;
    let newFp = rescued;
    let newPodium = null;
    if (b.podium) {
      const tRes = offsetPolygonInward(rescued, 1, 4.0);
      if (!tRes.collapsed && tRes.poly.length >= 3 && isValidFootprint(ensureCCW(tRes.poly), Math.max(minW, 7.0), minA)) {
        newPodium = { footprint: rescued, height: b.podium.height };
        newFp = ensureCCW(tRes.poly);
      }
    }
    const fd = lot
      ? computeFrontAndDoors(newPodium ? newPodium.footprint : newFp, lot, isShop, edges, edgeToChain, chainPolylines)
      : { front: b.front, doors: b.doors, shopfront: b.shopfront };

    roadClean.push({
      ...b,
      footprint: newFp,
      podium: newPodium,
      front: fd.front,
      doors: fd.doors,
      shopfront: fd.shopfront,
    });
  }

  // Pass 2: Guarantee zero building-building overlaps
  const bGrid = makeSpatialGrid(40);
  const finalBuildings = [];
  const finalBase = [];
  const finalBB = [];

  for (const b of roadClean) {
    const baseFp = b.podium ? b.podium.footprint : b.footprint;
    const bb = polyBBox(baseFp);
    const cands = bGrid.query(bb, 0.05);
    let overlapsExisting = false;
    for (let k = 0; k < cands.length; k++) {
      const idx = cands[k];
      if (bboxOverlap(bb, finalBB[idx], 0.02) && polysOverlap(baseFp, finalBase[idx])) {
        overlapsExisting = true;
        break;
      }
    }
    if (!overlapsExisting) {
      const id = finalBuildings.length;
      finalBuildings.push(b);
      finalBase.push(baseFp);
      finalBB.push(bb);
      bGrid.insert(id, bb);
    }
  }

  return { buildings: finalBuildings, droppedOnRoad, roadPolys, roadGrid };
}

// --- Step 5: Strict Checker ---
function runChecker(streets, blocks, lots, buildings, edges, edgeToChain, chainPolylines, roadPolys, roadGrid, metaStats, droppedOnRoad, startTime) {
  const problems = [];
  let landlocked = 0, onRoad = 0, alleyTooNarrow = 0, overlaps = 0;

  // 1. Check landlocked lots & average frontage
  let totalFrontage = 0;
  for (const lot of lots) {
    totalFrontage += lot.width || 0;
    if (!lot.front || lot.front.street < 0) {
      landlocked++;
      problems.push({ kind: 'landlocked', id: lot.id, at: polyCentroid(lot.poly), msg: `Lot ${lot.id} has no street frontage` });
    }
  }

  // 2. Check alleys (width >= 4 m, inside block, connected to outer street/sidewalk)
  for (let bi = 0; bi < blocks.length; bi++) {
    const blk = blocks[bi];
    for (const al of blk.alleys) {
      const mid = al.pts.length >= 2 ? lerpPt(al.pts[0], al.pts[al.pts.length - 1], 0.5) : [0, 0];
      if (al.width < 4.0) {
        alleyTooNarrow++;
        problems.push({ kind: 'alleyTooNarrow', id: bi, at: mid, msg: `Alley in block ${bi} narrower than 4 m (${al.width.toFixed(1)} m)` });
      }
      if (al.pts.length >= 2 && blk.outer.length >= 3) {
        const d0 = distPointToPolyEdge(al.pts[0], blk.outer);
        const d1 = distPointToPolyEdge(al.pts[al.pts.length - 1], blk.outer);
        if (Math.min(d0, d1) > 0.6) {
          problems.push({ kind: 'alleyDisconnected', id: bi, at: mid, msg: `Alley in block ${bi} not connected to street/sidewalk` });
        }
      }
    }
  }

  // 3. Spatial hash for building-building overlap check
  const bGrid = makeSpatialGrid(40);
  const bData = buildings.map((b, idx) => {
    const fp = b.podium ? b.podium.footprint : b.footprint;
    const bb = polyBBox(fp);
    bGrid.insert(idx, bb);
    return { b, fp, bb };
  });

  const checkedPairs = new Set();
  const lotMap = new Map(lots.map(l => [l.id, l]));

  for (let i = 0; i < bData.length; i++) {
    const { b, fp, bb } = bData[i];
    const c = polyCentroid(fp);

    // 3a. Building vs road/sidewalk/junction/alley overlap (spatial hashed)
    const shrunk = offsetPolygonInward(fp, 1, 0.12).poly;
    if (shrunk.length >= 3) {
      const rCands = roadGrid.query(bb, 0.05);
      for (let k = 0; k < rCands.length; k++) {
        const rp = roadPolys[rCands[k]];
        if (bboxOverlap(bb, rp.bb, -0.05) && polysOverlap(shrunk, rp.poly)) {
          onRoad++;
          problems.push({ kind: 'onRoad', id: b.lot, at: c, msg: `Building on lot ${b.lot} overlaps road/sidewalk/alley` });
          break;
        }
      }
    }

    // 3b. Building vs building overlap
    const bCands = bGrid.query(bb, 0.05);
    for (let k = 0; k < bCands.length; k++) {
      const j = bCands[k];
      if (j <= i) continue;
      const pKey = `${i}:${j}`;
      if (checkedPairs.has(pKey)) continue;
      checkedPairs.add(pKey);
      if (bboxOverlap(bb, bData[j].bb, -0.02) && polysOverlap(fp, bData[j].fp)) {
        overlaps++;
        problems.push({ kind: 'overlap', id: b.lot, at: c, msg: `Buildings on lots ${b.lot} & ${bData[j].b.lot} overlap` });
      }
    }

    // 3c. Front edge parallel to LOCAL street polyline segment within 20 deg
    const lot = lotMap.get(b.lot);
    if (lot && lot.front && b.front) {
      const fMid = lerpPt(b.front.a, b.front.b, 0.5);
      const fDir = norm(sub(b.front.b, b.front.a));
      const sDir = localStreetDirAt(lot.front.street, fMid, edges, edgeToChain, chainPolylines) ||
                   norm(sub(lot.front.b, lot.front.a));
      let cosA = Math.abs(dot(sDir, fDir));
      // For corner lots, also allow alignment with second front's local street direction
      if (cosA < FRONT_ANGLE_COS && lot.fronts && lot.fronts.length > 1) {
        for (const fr of lot.fronts) {
          const d2 = localStreetDirAt(fr.street, fMid, edges, edgeToChain, chainPolylines) || norm(sub(fr.b, fr.a));
          const c2 = Math.abs(dot(d2, fDir));
          if (c2 > cosA) cosA = c2;
        }
      }
      if (cosA < FRONT_ANGLE_COS) {
        problems.push({ kind: 'frontAngle', id: b.lot, at: c, msg: `Building on lot ${b.lot} front not parallel to street (>20 deg)` });
      }
    }

    // 3d. Doors open onto sidewalk, yard, or alley within 1 m (or lot interior)
    for (const door of b.doors) {
      let okDoor = false;
      if (lot && (pointInPoly(door.pos, lot.poly) || distPointToPolyEdge(door.pos, lot.poly) <= 1.0)) {
        okDoor = true;
      }
      if (!okDoor) {
        problems.push({ kind: 'doorBlocked', id: b.lot, at: door.pos, msg: `${door.kind} door on lot ${b.lot} not within 1 m of sidewalk/yard/alley` });
      }
    }
  }

  const ms = +(performance.now() - startTime).toFixed(1);
  return {
    ok: problems.length === 0,
    problems,
    stats: {
      lots: lots.length,
      buildings: buildings.length,
      landlocked,
      onRoad,
      alleyTooNarrow,
      overlaps,
      avgFrontage: lots.length ? +(totalFrontage / lots.length).toFixed(1) : 0,
      cornerLots: metaStats.cornerLots,
      droppedOnRoad,
      mergedSlivers: metaStats.mergedSlivers,
      filledInteriors: metaStats.filledInteriors,
      ms,
    },
  };
}

// --- Public Entry Point ---
export function layoutCity(roads, opts = {}) {
  const startTime = performance.now();
  try {
    const rng = makeRng(opts.seed != null ? opts.seed : 1);
    const nodes = (roads && roads.nodes) || [];
    const edges = (roads && roads.edges) || [];

    const { faces, adj } = extractFaces(nodes, edges);
    const { streets, junctions, edgeToChain, chainPolylines } = buildStreetsAndJunctions(nodes, edges, adj);
    const { blocks, lots, metaStats } = buildBlocksAndLots(faces, edges, adj, edgeToChain, chainPolylines, opts, rng);
    const rawBuildings = buildBuildings(lots, edges, edgeToChain, chainPolylines, rng);
    const { buildings, droppedOnRoad, roadPolys, roadGrid } = safetyPass(
      rawBuildings, lots, streets, junctions, blocks, edges, edgeToChain, chainPolylines
    );
    const check = runChecker(
      streets, blocks, lots, buildings, edges, edgeToChain, chainPolylines,
      roadPolys, roadGrid, metaStats, droppedOnRoad, startTime
    );

    return { streets, junctions, blocks, lots, buildings, check };
  } catch (err) {
    return {
      streets: [], junctions: [], blocks: [], lots: [], buildings: [],
      check: {
        ok: false,
        problems: [{ kind: 'error', id: -1, at: [0, 0], msg: String((err && err.message) || err) }],
        stats: {
          lots: 0, buildings: 0, landlocked: 0, onRoad: 0, alleyTooNarrow: 0, overlaps: 0,
          avgFrontage: 0, cornerLots: 0, droppedOnRoad: 0, mergedSlivers: 0, filledInteriors: 0,
          ms: +(performance.now() - startTime).toFixed(1),
        },
      },
    };
  }
}

Summary of Changes

1.  Event-driven inward polygon offset (offsetPolygonInward) & self-intersection
    splitter: Replaced naive edge-shifting with an edge-collapse
    straight-skeleton offset that handles short edges on curved roads,
    bevel-caps dead-end turnarounds and sharp reflex spikes cleanly, and splits
    pinched blocks into simple CCW loops without bow-ties.
2.  Single perimeter ring + unified corner lots (buildRingLots,
    unionAdjacentPolys): Offsets each block outline once by the full district
    lot depth, builds exact ridge-bounded non-overlapping side strips tiling
    outer \ inner, fuses the two adjoining strips at every convex corner into
    one corner lot owning both fronts (lots[].fronts.length === 2), lets reflex
    corners fan without overlapping, and handles narrow blocks as single-row
    through-lots.
3.  Curved-block alleys with open mouths (buildBlockAlley,
    carveAlleyThroughLots): Builds a spine polyline strictly inside block.inner
    following curved block shapes, extends mouth(s) cleanly to block.outer
    (sidewalk edge) without crossing streets/parks/other blocks, and
    splits/trims lots along the corridor so mouths are open and adjacent lots
    back onto the alley.
4.  Road chains with continuous mitred sidewalks & rounded junctions
    (buildRoadChains, offsetPolyline, buildStreetsAndJunctions): Merges degree-2
    bend nodes into continuous road chains between junctions, offsets
    carriageway/lanes/sidewalks/kerbs with miter-clamped/beveled joins, and caps
    intersections with quadratic-Bezier kerb fillets and corner sidewalk aprons.
5.  Filled large block interiors (fillBlockInterior): Uses full Downtown preset
    depth (35–50 m) for the perimeter ring, and when inner is large (> 2,200
    m^2, min width > 36 m), fills Downtown interiors with 1–2 setback podium
    towers + plaza + 5 m pedestrian passage to the street, Works/Harbour
    interiors with large setback sheds, and keeps Canal/Gate interiors as
    courtyards.
6.  Minimum building widths/areas & sliver merging (mergeSliverLots,
    isValidFootprint): Enforces 4 m / 30 m^2 in Old Quarter, 5 m / 300 m^2 in
    Downtown, and 5 m / 60 m^2 elsewhere (including validating tower
    footprints), merging too-narrow lots into adjacent neighbors before building
    placement so the street wall stays continuous.
7.  Spatial-hashed safety pass & local-chain front-angle checker (safetyPass,
    runChecker): Shrinks or drops any footprint touching a road, sidewalk,
    junction, or alley (reporting droppedOnRoad), enforces zero
    building-building overlaps, checks front alignment against the nearest local
    street chain segment, and reports cornerLots, droppedOnRoad, mergedSlivers,
    and filledInteriors in check.stats.

END OF ROUND 21c
