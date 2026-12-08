/*
 * sky-terrain.js — Sky City v2 terrain data module (pure JS, no Three.js, no DOM)
 * Sets window.SkyTerrain. Usage:
 *   const terrain = SkyTerrain.make({ R: 3750, seed: 1 });
 * Coordinates: (u, v) in metres from city centre (+u toward the Gate, +v north/left of Gate).
 */
(function (global) {
  "use strict";

  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;

  function clamp(x, a, b) {
    return x < a ? a : x > b ? b : x;
  }

  function sm(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
  }

  function sm5(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function smax(a, b, k) {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.max(a, b) + h * h * k * 0.25;
  }

  // Deterministic seeded 2D Perlin-style gradient noise (C2 smooth, zero call-time state)
  function makeNoise(seed) {
    let s = (seed | 0) ^ 0x6d2b79f5;
    const rand = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

    const gx = [1, -1, 1, -1, 1, -1, 0, 0];
    const gy = [1, 1, -1, -1, 0, 0, 1, -1];
    const gl = [0.70710678, 0.70710678, 0.70710678, 0.70710678, 1, 1, 1, 1];

    function n2(x, y) {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const X = xi & 255;
      const Y = yi & 255;
      const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
      const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);

      const aa = perm[perm[X] + Y] & 7;
      const ba = perm[perm[X + 1] + Y] & 7;
      const ab = perm[perm[X] + Y + 1] & 7;
      const bb = perm[perm[X + 1] + Y + 1] & 7;

      const d00 = (gx[aa] * xf + gy[aa] * yf) * gl[aa];
      const d10 = (gx[ba] * (xf - 1) + gy[ba] * yf) * gl[ba];
      const d01 = (gx[ab] * xf + gy[ab] * (yf - 1)) * gl[ab];
      const d11 = (gx[bb] * (xf - 1) + gy[bb] * (yf - 1)) * gl[bb];

      const x0 = d00 + (d10 - d00) * u;
      const x1 = d01 + (d11 - d01) * u;
      return (x0 + (x1 - x0) * v) * 1.41421356;
    }

    function fbm(x, y) {
      return (
        n2(x, y) * 0.62 +
        n2(x * 2.03 + 19.1, y * 2.03 - 11.7) * 0.27 +
        n2(x * 4.09 - 7.3, y * 4.09 + 23.4) * 0.11
      );
    }

    return { n2, fbm };
  }

  // Catmull-Rom curve subdivision into precomputed polyline segments for ridges & valleys
  // Control point format: [u, v, heightOrDepth, halfWidth]
  function buildSpine(ctrlPts, subdivisions, S, VS) {
    const n = ctrlPts.length;
    const sampled = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = ctrlPts[Math.max(0, i - 1)];
      const p1 = ctrlPts[i];
      const p2 = ctrlPts[i + 1];
      const p3 = ctrlPts[Math.min(n - 1, i + 2)];
      const steps = i === n - 2 ? subdivisions + 1 : subdivisions;
      for (let k = 0; k < steps; k++) {
        const t = k / subdivisions;
        const t2 = t * t;
        const t3 = t2 * t;
        const interp = (idx) =>
          0.5 *
          (2 * p1[idx] +
            (-p0[idx] + p2[idx]) * t +
            (2 * p0[idx] - 5 * p1[idx] + 4 * p2[idx] - p3[idx]) * t2 +
            (-p0[idx] + 3 * p1[idx] - 3 * p2[idx] + p3[idx]) * t3);
        sampled.push([interp(0) * S, interp(1) * S, interp(2) * VS, interp(3) * S]);
      }
    }

    const segs = [];
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity, maxW = 0;
    for (let i = 0; i < sampled.length - 1; i++) {
      const a = sampled[i];
      const b = sampled[i + 1];
      const du = b[0] - a[0];
      const dv = b[1] - a[1];
      const len2 = du * du + dv * dv || 1;
      const wMax = Math.max(a[3], b[3]);
      if (wMax > maxW) maxW = wMax;
      minU = Math.min(minU, a[0], b[0]);
      maxU = Math.max(maxU, a[0], b[0]);
      minV = Math.min(minV, a[1], b[1]);
      maxV = Math.max(maxV, a[1], b[1]);
      segs.push({
        au: a[0], av: a[1], ah: a[2], aw: a[3],
        du, dv, dh: b[2] - a[2], dw: b[3] - a[3],
        invLen2: 1 / len2,
      });
    }
    return {
      segs,
      minU: minU - maxW * 1.75,
      maxU: maxU + maxW * 1.75,
      minV: minV - maxW * 1.75,
      maxV: maxV + maxW * 1.75,
    };
  }

  // Evaluate closest distance & interpolated (h, w) along a spine
  function evalSpine(u, v, spine) {
    if (u < spine.minU || u > spine.maxU || v < spine.minV || v > spine.maxV) {
      return null;
    }
    const segs = spine.segs;
    let bestD2 = Infinity;
    let bestH = 0;
    let bestW = 1;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      let t = ((u - s.au) * s.du + (v - s.av) * s.dv) * s.invLen2;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const cu = s.au + s.du * t;
      const cv = s.av + s.dv * t;
      const dx = u - cu;
      const dy = v - cv;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestH = s.ah + s.dh * t;
        bestW = s.aw + s.dw * t;
      }
    }
    return { d: Math.sqrt(bestD2), h: bestH, w: bestW };
  }

  function make(opts) {
    const cfg = opts || {};
    const R = cfg.R != null ? cfg.R : 3750;
    const seed = cfg.seed != null ? cfg.seed : 1;
    const S = R / 3750;
    const VS = S; // scale elevation proportionally with R to keep slopes invariant
    // Snow-globe mound (2026-12-08): extra height MH at the centre falling to 0 at the edge, so the ground drops
    // away toward the rim and you can see Earth below past the lip. 0 = the flat round-26 terrain.
    const MH = cfg.mound != null ? cfg.mound : 0;
    const { n2, fbm } = makeNoise(seed);

    // ---------- Key Constants & Landmark Geometry ----------
    const PLAZA_R = 250 * S;
    const RIM_ZONE_R = 3570 * S;
    const RIM_BLEND_R0 = 3440 * S;
    const WATER_LEVEL = -18 * VS;
    const CORE_BASE_H = 36 * VS;
    const FLAT_H = 18 * VS;

    // Sky Well: same side as today (~121 deg), organic mouth ~650 m across (mean r = 325 m)
    const WELL_C = [-1275 * S, 2125 * S];
    const WELL_ZONE_MARGIN = 30 * S;
    const WELL_TERRACE_SPAN = 200 * S;
    const WELL_TERRACE_COUNT = 8;
    const WELL_TERRACE_DEPTH = 350 * VS;

    function wellR(a) {
      return (
        (325 +
          37.5 * Math.sin(2 * a + 0.55) +
          27.5 * Math.cos(3 * a - 0.85) +
          17.5 * Math.sin(4 * a + 1.9) +
          10.0 * Math.cos(5 * a + 0.4)) *
        S
      );
    }

    function wellMargin(u, v) {
      const du = u - WELL_C[0];
      const dv = v - WELL_C[1];
      return Math.hypot(du, dv) - wellR(Math.atan2(dv, du));
    }

    function wellRimHeight(a) {
      return (66 + 14 * Math.sin(a - 0.5)) * VS;
    }

    // The Divot: same side as today's BOWL (~232 deg / -128 deg), scaled up
    const DIVOT_C = [-1404 * S, -1797 * S];
    const DIVOT_R0 = 230 * S;
    const DIVOT_R1 = 760 * S;

    // Core plateau organic outer radius (~1450..1630 m, mean 1540 m)
    function coreR(th) {
      return (
        (1540 +
          52 * Math.sin(3 * th + 0.4) +
          34 * Math.cos(2 * th - 0.9) +
          18 * Math.sin(5 * th + 1.1)) *
        S
      );
    }

    // Rim height profile around the perimeter (scaled/adapted from today's RIMK)
    // Lowers smoothly at the Gate (0 deg) so the Gate meets the flat section cleanly
    const RIM_KEYS = [
      [0, 26], [20, 30], [38, 62], [75, 78], [115, 86],
      [155, 92], [185, 114], [225, 96], [265, 76], [305, 74],
      [338, 34], [360, 26],
    ];
    function rimHeight(th) {
      let d = (th / DEG) % 360;
      if (d < 0) d += 360;
      for (let i = 0; i + 1 < RIM_KEYS.length; i++) {
        const a0 = RIM_KEYS[i][0], h0 = RIM_KEYS[i][1];
        const a1 = RIM_KEYS[i + 1][0], h1 = RIM_KEYS[i + 1][1];
        if (d <= a1) {
          return (h0 + (h1 - h0) * sm((d - a0) / (a1 - a0))) * VS;
        }
      }
      return 26 * VS;
    }

    // Flat section signed distance outside the flat plain (Gate side, -21 deg to +22 deg)
    function flatDist(u, v) {
      const r = Math.hypot(u, v);
      const th = Math.atan2(v, u);
      const rMin = (1760 + 30 * Math.sin(th * 7)) * S;
      const rMax = (3400 + 20 * Math.cos(th * 5)) * S;
      const thMin = -0.365;
      const thMax = 0.385;
      const drIn = Math.max(0, rMin - r);
      const drOut = Math.max(0, r - rMax);
      const dTh = Math.max(0, thMin - th, th - thMax) * r;
      return Math.hypot(Math.max(drIn, drOut), dTh);
    }

    // ---------- Continuous Flowing Ridge Spines ----------
    // Designed so ridges flow continuously around valleys with clear core sightlines
    const ridgeSpines = [
      // 1. Sunridge: frames SE shore of Emerald Lake above the Gate Plain
      buildSpine(
        [
          [1740, 1080, 125, 580],
          [2240, 1520, 168, 660],
          [2660, 2060, 148, 640],
        ],
        6, S, VS
      ),
      // 2. Lakeshore Crest -> Northcrest -> Well Highlands (continuous northern range)
      buildSpine(
        [
          [1920, 2600, 150, 620],
          [1240, 3060, 178, 660],
          [420, 3260, 172, 660],
          [-240, 2720, 198, 720],
          [-700, 2140, 168, 660],
          [-1140, 1760, 112, 560],
        ],
        6, S, VS
      ),
      // 3. Well Outer Crest (sweeps behind Sky Well toward Whispering Valley)
      buildSpine(
        [
          [-760, 3160, 172, 620],
          [-1680, 2820, 192, 680],
          [-2300, 2240, 156, 640],
        ],
        6, S, VS
      ),
      // 4. Cloudspine Highlands (tallest, grandest continuous western range opposite Gate)
      buildSpine(
        [
          [-2160, 560, 178, 740],
          [-2680, -140, 226, 840],
          [-2680, -1040, 214, 820],
          [-2180, -1620, 174, 720],
          [-1940, -2540, 182, 700],
          [-1220, -2980, 156, 660],
        ],
        6, S, VS
      ),
      // 5. Cloudspine Outer Spur (frames south wall of Whispering Valley)
      buildSpine(
        [
          [-3080, 620, 180, 680],
          [-2680, -140, 226, 840],
        ],
        5, S, VS
      ),
      // 6. Amber Ridge (sweeping continuous southeastern ridge)
      buildSpine(
        [
          [980, -3060, 162, 680],
          [1640, -2280, 196, 760],
          [2140, -1580, 172, 720],
          [2580, -1340, 134, 620],
        ],
        6, S, VS
      ),
      // 7. Inner foothill shoulder linking Amber Ridge toward the south-east core edge
      buildSpine(
        [
          [1160, -1960, 112, 580],
          [1640, -2280, 196, 760],
        ],
        5, S, VS
      ),
    ];

    // ---------- Continuous Forested Valley Corridors ----------
    // Carve clean, lush valley floors that flow radially/curvilinearly to open core sightlines
    const valleySpines = [
      // Whispering Valley (~155 deg, between Sky Well highlands and Cloudspine)
      buildSpine(
        [
          [-1560, 740, 14, 520],
          [-2280, 1080, 22, 560],
          [-3040, 1420, 20, 580],
        ],
        5, S, VS
      ),
      // Southgreen Valley (~275 deg, between Divot and Amber Ridge)
      buildSpine(
        [
          [140, -1720, 16, 540],
          [240, -2420, 22, 600],
          [380, -3160, 18, 600],
        ],
        5, S, VS
      ),
      // Emerald Lake feeder valley (opens toward core so lake has clear core sightline)
      buildSpine(
        [
          [820, 1520, 16, 480],
          [1180, 2060, 22, 540],
        ],
        4, S, VS
      ),
    ];

    // ---------- Emerald Lake Spine ----------
    // [u, v, targetBedDepth, halfWidth]
    const lakeSpine = buildSpine(
      [
        [1560, 1720, -40, 440],
        [1190, 2190, -42, 490],
        [680, 2490, -41, 470],
        [200, 2550, -36, 390],
      ],
      6, S, VS
    );

    // Helper: returns lake basin influence factor 0..1 (1 at lake bed center, 0 outside shore apron)
    function lakeInfo(u, v) {
      const res = evalSpine(u, v, lakeSpine);
      if (!res) return null;
      const warp = (52 * n2(u / (390 * S), v / (390 * S)) + 20 * n2(u / (175 * S), v / (175 * S))) * S;
      const dEff = Math.max(0, res.d + warp);
      const norm = dEff / res.w;
      if (norm >= 1.65) return null;
      return { norm, bedH: res.h };
    }

    // ---------- Primary Height Function (pure, smooth, deterministic) ----------
    function baseHeight(u, v) {
      const r = Math.hypot(u, v);
      const th = Math.atan2(v, u);

      // Gentle domain warp for organic geological flow on ridges
      const wu = u + 115 * S * fbm(u / (1150 * S) + 3.1, v / (1150 * S) - 2.4);
      const wv = v + 115 * S * fbm(u / (1150 * S) - 5.7, v / (1150 * S) + 4.3);

      // 1. Base rolling valley floor
      let h =
        (12 +
          15 * fbm(u / (1250 * S) + 1.4, v / (1250 * S) - 0.8) +
          6 * n2(u / (480 * S) - 2.1, v / (480 * S) + 3.7)) *
        VS;

      // 2. Continuous flowing ridges blended via smooth-max (no isolated domes, no creases)
      let ridgeH = 0;
      for (let i = 0; i < ridgeSpines.length; i++) {
        const res = evalSpine(wu, wv, ridgeSpines[i]);
        if (res && res.d < res.w) {
          const val = res.h * sm(1 - res.d / res.w);
          ridgeH = ridgeH === 0 ? val : smax(ridgeH, val, 32 * VS);
        }
      }
      // Subtle ridge-top relief modulation
      if (ridgeH > 0) {
        ridgeH *= 0.94 + 0.10 * fbm(wu / (580 * S) + 8.2, wv / (580 * S) - 4.6);
      }
      h += ridgeH;

      // 3. Carve continuous forested valley corridors
      for (let i = 0; i < valleySpines.length; i++) {
        const res = evalSpine(wu, wv, valleySpines[i]);
        if (res && res.d < res.w) {
          const vw = sm(1 - res.d / res.w);
          const targetFloor = (8 + 8 * n2(u / (520 * S), v / (520 * S))) * VS;
          h = h * (1 - 0.72 * vw) + targetFloor * (0.72 * vw) - res.h * 0.25 * vw;
        }
      }

      // 4. Carve Emerald Lake basin (smooth shores blending into surrounding valley)
      const lake = lakeInfo(u, v);
      if (lake) {
        const carve = sm(1 - (lake.norm - 0.18) / 1.42);
        h = h * (1 - carve) + lake.bedH * carve;
      }

      // 5. Carve The Divot (noticeable dry sunken bowl on the SW side)
      const dDivRaw = Math.hypot(u - DIVOT_C[0], v - DIVOT_C[1]);
      if (dDivRaw < DIVOT_R1 + 80 * S) {
        const dDiv = dDivRaw + 36 * S * n2(u / (420 * S), v / (420 * S));
        if (dDiv < DIVOT_R1) {
          const dw = sm(1 - (dDiv - DIVOT_R0) / (DIVOT_R1 - DIVOT_R0));
          const floorH = (-10 + 3 * n2(u / (280 * S), v / (280 * S))) * VS;
          h = h * (1 - dw) + floorH * dw;
        }
      }

      // 6. Core Plateau (broad, mostly level plateau in the centre, dead flat in central plaza)
      const cR = coreR(th);
      if (r < cR + 280 * S) {
        const coreOut = sm((r - (cR - 30 * S)) / (310 * S));
        const plazaFade = sm((r - PLAZA_R * 0.85) / (PLAZA_R * 0.55));
        const plateauH = CORE_BASE_H + 3.2 * VS * n2(u / (640 * S), v / (640 * S)) * plazaFade;
        h = plateauH * (1 - coreOut) + h * coreOut;
      }

      // 7. Flat Section on the Gate side (guaranteed < 2% slope inside flat zone)
      const dFlat = flatDist(u, v);
      if (dFlat < 340 * S) {
        const fw = 1 - sm(dFlat / (340 * S));
        h = h * (1 - fw) + FLAT_H * fw;
      }

      // 8. Outer Rim Ring (raised ring scaling today's rim, meeting dome wall cleanly)
      if (r > RIM_BLEND_R0) {
        const rw = sm((r - RIM_BLEND_R0) / (230 * S));
        const outerLip = 12 * VS * sm((r - 3650 * S) / (100 * S));
        const rH = (MH > 0 ? 4 * VS : rimHeight(th)) + outerLip; // mound world: low lip, no rim hills
        h = h * (1 - rw) + rH * rw;
      }

      // 9. Sky Well (organic hole ~650 m across, 8 stepped terraces dropping ~350 m + deep abyss)
      const duW = u - WELL_C[0];
      const dvW = v - WELL_C[1];
      const distW = Math.hypot(duW, dvW);
      if (distW < 640 * S) {
        const angW = Math.atan2(dvW, duW);
        const wR = wellR(angW);
        const m = distW - wR;
        const lipH = wellRimHeight(angW);

        if (m >= 0) {
          // Smooth architectural apron approaching the cliff edge
          if (m < 220 * S) {
            const lw = 1 - sm(m / (220 * S));
            h = h * (1 - lw) + lipH * lw;
          }
        } else {
          // Inside mouth: 8 Amalfi/Santorini style stepped cliff terraces plunging 350 m
          const depthIntoWall = -m;
          if (depthIntoWall <= WELL_TERRACE_SPAN) {
            const t = depthIntoWall / WELL_TERRACE_SPAN;
            const sVal = t * WELL_TERRACE_COUNT;
            const k = Math.min(WELL_TERRACE_COUNT - 1, Math.floor(sVal));
            const f = sVal - k;
            // Steep cliff drop over first 34% of step, wide nearly-level villa terrace over 66%
            const cliffFrac = 0.34;
            const stepCurve =
              f < cliffFrac
                ? 0.95 * sm(f / cliffFrac)
                : 0.95 + 0.05 * ((f - cliffFrac) / (1 - cliffFrac));
            const frac = (k + stepCurve) / WELL_TERRACE_COUNT;
            h = lipH - WELL_TERRACE_DEPTH * frac;
          } else {
            // Central abyssal shaft below the lowest terrace
            const abyssT = clamp((depthIntoWall - WELL_TERRACE_SPAN) / (110 * S), 0, 1);
            h = lipH - WELL_TERRACE_DEPTH - 85 * VS * sm5(abyssT);
          }
        }
      }

      return h;
    }

    // ---------- Snow-globe mound ----------
    const moundR = (r) => (MH > 0 ? MH * Math.max(0, 1 - (r / R) * (r / R)) : 0);
    const LAKE_MR = moundR(2480 * S), FLAT_MR = moundR(2580 * S), WELL_MR = moundR(Math.hypot(WELL_C[0], WELL_C[1]));
    // Mound height here, held level under the lake, the flat section and the Sky Well (so water and terraces stay level)
    function moundAt(u, v) {
      if (MH <= 0) return 0;
      let m = moundR(Math.hypot(u, v));
      const li = lakeInfo(u, v);
      if (li) { const w = 1 - sm(li.norm / 1.65); m = m * (1 - w) + LAKE_MR * w; }
      const dF = flatDist(u, v);
      if (dF < 340 * S) { const w = 1 - sm(Math.max(0, dF) / (340 * S)); m = m * (1 - w) + FLAT_MR * w; }
      const dW = Math.hypot(u - WELL_C[0], v - WELL_C[1]);
      if (dW < 640 * S) { const w = 1 - sm(Math.max(0, dW - 400 * S) / (240 * S)); m = m * (1 - w) + WELL_MR * w; }
      return m;
    }
    function height(u, v) {
      return baseHeight(u, v) + moundAt(u, v);
    }

    // ---------- Zone Classification (pure, deterministic) ----------
    function zone(u, v) {
      const r = Math.hypot(u, v);
      if (r > R) return "outside";
      if (r >= RIM_ZONE_R) return "rim";

      const mWell = wellMargin(u, v);
      if (mWell <= WELL_ZONE_MARGIN) return "well";

      if (r < PLAZA_R) return "park";

      const th = Math.atan2(v, u);
      const cR = coreR(th);
      if (r < cR) return "core";

      if (flatDist(u, v) <= 0) return "flat";

      const h = baseHeight(u, v);

      // Emerald Lake & lakeside park shoreline
      const lake = lakeInfo(u, v);
      if (lake) {
        if (h <= WATER_LEVEL) return "lake";
        if (h <= WATER_LEVEL + 13 * VS) return "park";
      }

      // Divot amphitheatre floor park
      const dDiv = Math.hypot(u - DIVOT_C[0], v - DIVOT_C[1]);
      if (dDiv < 260 * S) return "park";

      // Scenic greenway park belt where valleys meet the Core plateau
      if (r < cR + 85 * S && h < 48 * VS) return "park";

      // Cliffside villa collar around the Sky Well rim is buildable city
      if (mWell < 165 * S && h > 48 * VS) return "city";

      // Elevation-driven forest vs city split: valleys & lower slopes = forest, ridges = city
      const treeLine = (58 + 13 * n2(u / (620 * S) + 5.1, v / (620 * S) - 3.7)) * VS;
      if (h < treeLine) return "forest";

      return "city";
    }

    // ---------- Forest Density 0..1 (for tree placement) ----------
    function forestDensity(u, v) {
      const z = zone(u, v);
      if (z === "forest") {
        const h = baseHeight(u, v);
        const treeLine = (58 + 13 * n2(u / (620 * S) + 5.1, v / (620 * S) - 3.7)) * VS;
        const edgeFade = sm((treeLine - h) / (14 * VS));
        const shoreFade = sm((h - (WATER_LEVEL + 3 * VS)) / (10 * VS));
        const grove = 0.65 + 0.35 * fbm(u / (240 * S) + 12.3, v / (240 * S) - 7.8);
        return clamp((0.35 + 0.65 * edgeFade) * shoreFade * grove, 0, 1);
      }
      if (z === "park") {
        const r = Math.hypot(u, v);
        // Keep central 210 m of central plaza completely open for the future landmark
        if (r < PLAZA_R * 0.84) return 0;
        if (r < PLAZA_R) return 0.25;
        const grove = 0.5 + 0.5 * n2(u / (180 * S) - 4.2, v / (180 * S) + 9.1);
        return clamp(0.18 + 0.32 * grove, 0, 0.55);
      }
      return 0;
    }

    // ---------- Landmarks ----------
    const landmarks = [
      { id: "plaza", name: "Central Plaza", u: 0, v: 0, r: PLAZA_R },
      { id: "well", name: "Sky Well", u: WELL_C[0], v: WELL_C[1], r: 325 * S },
      { id: "divot", name: "The Divot", u: DIVOT_C[0], v: DIVOT_C[1], r: 520 * S },
      { id: "lake", name: "Emerald Lake", u: 1020 * S, v: 2260 * S, r: 620 * S },
      { id: "flat", name: "Gate Plain", u: 2580 * S, v: 30 * S, r: 820 * S },
      { id: "gate", name: "The Gate", u: 3590 * S, v: 0, r: 160 * S },
      { id: "cloudspine", name: "Cloudspine Ridge", u: -2680 * S, v: -360 * S, r: 720 * S },
      { id: "whispering", name: "Whispering Valley", u: -2280 * S, v: 1080 * S, r: 550 * S },
      { id: "amber", name: "Amber Ridge", u: 1640 * S, v: -2280 * S, r: 640 * S },
    ];

    // ---------- 6 Named Viewpoints (every one has unobstructed sightline to Core towers) ----------
    function vp(id, name, u, v, eyeOff, lu, ly, lv) {
      const gh = height(u, v);
      return {
        id,
        name,
        pos: [Math.round(u), Math.round(gh + eyeOff * VS), Math.round(v)],
        look: [Math.round(lu * S), Math.round(ly * VS), Math.round(lv * S)],
      };
    }

    const viewpoints = [
      // 1. Core: overlooking the open central plaza and the towering blue glass skyline
      vp("core", "Core Plaza Overlook", 215 * S, -115 * S, 48, -420, 290, 210),
      // 2. Sky Well Balcony: outer lip looking across the 350 m terraced abyss toward the Core
      vp("wellBalcony", "Sky Well Balcony", -1495 * S, 2490 * S, 52, -320, 145, 540),
      // 3. Valley: forested shore of Emerald Lake looking across the water straight to the Core
      vp("valley", "Emerald Valley & Lake", 1360 * S, 2660 * S, 36, 0, 220, 0),
      // 4. Flat: standing on the broad Gate Plain looking across to the mega-city Core
      vp("flat", "Gate Plain", 2880 * S, 110 * S, 38, 0, 265, 0),
      // 5. Divot: perched on the Divot's outer bowl slope looking over the sunken basin to the Core
      vp("divot", "The Divot Bowl", -1660 * S, -2120 * S, 38, 0, 225, 0),
      // 6. Far Rim: high on the far dome rim looking down Whispering Valley across the whole 7.5 km city
      vp("farRim", "Far Rim Panorama", -3380 * S, 1340 * S, 48, 0, 190, 0),
    ];

    // ---------- Deterministic Disc Statistics ----------
    let cachedStats = null;
    function stats() {
      if (cachedStats) return cachedStats;

      const step = 45 * S;
      const eps = 8 * S;
      const counts = {
        core: 0,
        city: 0,
        forest: 0,
        lake: 0,
        park: 0,
        flat: 0,
        well: 0,
        rim: 0,
      };
      let total = 0;
      let minH = Infinity;
      let maxH = -Infinity;
      let maxGrad = 0;
      let maxSlopePos = [0, 0];
      let flatMaxGrad = 0;

      const nHalf = Math.floor(R / step);
      const R2 = R * R;

      for (let iy = -nHalf; iy <= nHalf; iy++) {
        const v = iy * step;
        const v2 = v * v;
        for (let ix = -nHalf; ix <= nHalf; ix++) {
          const u = ix * step;
          if (u * u + v2 > R2) continue;

          const z = zone(u, v);
          if (z === "outside") continue;
          counts[z]++;
          total++;

          const h = height(u, v);
          if (h < minH) minH = h;
          if (h > maxH) maxH = h;

          // Check slopes outside Sky Well walls and rim
          if (z !== "well" && z !== "rim") {
            const dhdu = (height(u + eps, v) - height(u - eps, v)) / (2 * eps);
            const dhdv = (height(u, v + eps) - height(u, v - eps)) / (2 * eps);
            const g = Math.hypot(dhdu, dhdv);
            if (g > maxGrad) {
              maxGrad = g;
              maxSlopePos = [Math.round(u), Math.round(v)];
            }
            if (z === "flat" && g > flatMaxGrad) {
              flatMaxGrad = g;
            }
          }
        }
      }

      const zonesPct = {};
      for (const k in counts) {
        zonesPct[k] = Number(((counts[k] / total) * 100).toFixed(2));
      }

      cachedStats = {
        samples: total,
        zones: zonesPct,
        greenPct: Number((zonesPct.forest + zonesPct.lake + zonesPct.park).toFixed(2)),
        minHeight: Number(minH.toFixed(1)),
        maxHeight: Number(maxH.toFixed(1)),
        maxSlopeDeg: Number((Math.atan(maxGrad) / DEG).toFixed(2)),
        maxSlopePos,
        flatMaxSlopePct: Number((flatMaxGrad * 100).toFixed(2)),
        flatMaxSlopeDeg: Number((Math.atan(flatMaxGrad) / DEG).toFixed(2)),
      };
      return cachedStats;
    }

    return {
      R,
      seed,
      waterLevel: WATER_LEVEL + LAKE_MR,
      mound: moundAt,
      moundHeight: MH,
      plazaRadius: PLAZA_R,
      rimRadius: RIM_ZONE_R,
      wellCenter: WELL_C,
      wellR,
      wellMargin,
      coreR,
      height,
      zone,
      forestDensity,
      landmarks,
      viewpoints,
      stats,
    };
  }

  global.SkyTerrain = { make };
})(typeof window !== "undefined" ? window : globalThis);
