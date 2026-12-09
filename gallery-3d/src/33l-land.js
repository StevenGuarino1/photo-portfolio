// Sky City v2 - Round 31: Master Plan Land Data (pure JS, no THREE, no DOM, deterministic)
// Exact 1:1 port of design/drawings/land-plan-v2.py (with 10% wider valleys & level lip)
// plus 3 stepped lake reservoirs, downhill-only stream carving, and plan markers.

function makeLand(opts = {}) {
  const R = opts.R || 2500.0;
  const S = R / 2500.0;
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;
  const keepD = opts.keepD || ((u, v) => Math.hypot(u, v) - 665 * S);

  const ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const angd = (a, b) => (((a - b + 180) % 360) + 360) % 360 - 180;
  const mod360 = (a) => ((a % 360) + 360) % 360;

  // Valleys: [name, dir (compass deg), depth m, width scale, meander amp deg, phase]
  const VAL = [
    ["forest", 2, 55, 1.6, 7, 0.4],
    ["farms", 168, 40, 1.9, 6, 2.1],
    ["lake", 266, 50, 1.9, 5, 4.0],
  ];
  // Ridges: compass deg -> game deg = (88 - th) mod 360
  const RIDGES = [
    { name: "east", compass: 88, gameDeg: 0, tint: "sand" },
    { name: "sw", compass: 217, gameDeg: 231, tint: "terracotta" },
    { name: "nw", compass: 327, gameDeg: 121, tint: "greyblue" }, // (Claude 12-08) aimed at the Sky Well (was 315)
  ];
  // Outer shoulder terraces: [step edge t, drop in metres] -> lip = -320
  // (Claude 12-08, Steven: the steps hid the city) no terrace steps; the extra 120 m drop is one smooth S-curve below
  const STEPS = [];
  // 3 valley axis game angles (forest 86, farms 280, lake 182)
  const valleys = VAL.map((v) => mod360(88 - v[1]));
  const circuitR = 1450 * S;

  const toPlanRT = (u, v) => {
    const r = Math.hypot(u, v);
    const a = Math.atan2(v, u) * RAD;
    return [r, mod360(88 - a)];
  };

  const toGameUV = (r, compassDeg) => {
    const a = (88 - compassDeg) * DEG;
    return [r * Math.cos(a), r * Math.sin(a)];
  };

  const valleyAxisTh = (idx, t) => {
    const v = VAL[idx];
    return mod360(v[1] + v[4] * Math.sin(2.6 * Math.PI * t + v[5]) * ss(0.1, 0.4, t));
  };

  const valleyRT = (r, th) => {
    const t = r / R;
    let bestV = 0, bestName = null, bestD = 0, bestIdx = -1, bestAc = 0, bestW = 1;
    const ramp = ss(0.1, 0.5, t);
    const rampM = ss(0.1, 0.4, t);
    for (let i = 0; i < VAL.length; i++) {
      const [name, a0, , ws, ma, ph] = VAL[i];
      const ac = a0 + ma * Math.sin(2.6 * Math.PI * t + ph) * rampM;
      const d = r * Math.abs(angd(th, ac)) * DEG;
      const w = (80 * S + 430 * S * t) * ws;
      const dw = d / w;
      const dw2 = dw * dw;
      const prof = Math.exp(-(dw2 * dw2));
      const v = prof * ramp;
      if (v > bestV) {
        bestV = v; bestName = name; bestD = d; bestIdx = i; bestAc = ac; bestW = w;
      }
    }
    return { strength: bestV, name: bestName, d: bestD, idx: bestIdx, axisTh: bestAc, w: bestW };
  };

  const rawHeightRT = (r, th) => {
    const t = r / R;
    let h = -200 * Math.pow(Math.max(0, t), 1.7) - 120 * ss(0.5, 1.0, t); // smooth outer shoulder, lip = -320
    const EDGE = 1 - ss(0.80, 0.985, t);
    const ramp = ss(0.1, 0.5, t);
    const rampM = ss(0.1, 0.4, t);
    for (let i = 0; i < VAL.length; i++) {
      const [name, a0, D, ws, ma, ph] = VAL[i];
      const ac = a0 + ma * Math.sin(2.6 * Math.PI * t + ph) * rampM;
      const d = r * Math.abs(angd(th, ac)) * DEG;
      const w = (80 * S + 430 * S * t) * ws;
      const dw = d / w;
      const dw2 = dw * dw;
      let dep = D * Math.exp(-(dw2 * dw2)) * ramp;
      if (name === "lake") {
        const dt = (t - 0.95) / 0.025;
        dep *= 1 - 0.7 * Math.exp(-(dt * dt));
      }
      h -= dep * EDGE;
    }
    const thRad = th * DEG;
    const x = r * Math.sin(thRad), y = r * Math.cos(thRad);
    return h + EDGE * (4 * Math.sin(x / (190 * S)) * Math.cos(y / (230 * S)) + 2 * Math.sin((x + y) / (120 * S)));
  };

  const rawZoneRT = (r, th) => {
    const t = r / R;
    const val = valleyRT(r, th);
    const v = val.strength, name = val.name, d = val.d;
    if (t > 0.985) return "lip";
    if (name === "lake" && v > 0.55 && t > 0.56 && t < 0.935) return "lake";
    if (name && d < 16 * S && t > 0.17 && t < 0.985 && v > 0.4) return "stream";
    if (r < 460 * S) return "core";
    if (v > 0.32) {
      if (name === "forest") return "forest";
      if (name === "farms") return t < 0.4 ? "grow" : "farms";
      return t > 0.42 ? "park" : "forest";
    }
    if (v > 0.12) return "flank";
    if (r < 1150 * S && th > 12 && th < 75) return "civic";
    if (t < 0.48) return "dense";
    if (t < 0.8) return "homes";
    return "villas";
  };

  const rawHeight = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    return rawHeightRT(r, th);
  };

  const rawZone = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    return rawZoneRT(r, th);
  };

  const valley = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    return valleyRT(r, th);
  };

  // ---------- 3 Stepped Lake Reservoirs ----------
  // Each basin's water level = rawHeight on the lake axis at its upper end - 1 m.
  // (Round 32) basins sit between the terrace steps; each dam is the terrace wall below it
  const LAKE_SPEC = [ // (Claude 12-08) smooth shoulder: ~25 m dams; the valley falls fast so the upper two are short
    { tTop: 0.56, tBot: 0.608, level: -132.4, crest: -130.4, damT: 0.608, hasCascade: true },
    { tTop: 0.68, tBot: 0.726, level: -192.7, crest: -190.7, damT: 0.726, hasCascade: true },
    { tTop: 0.82, tBot: 0.94, level: -277.0, crest: -275.0, damT: 0.94, hasCascade: false },
  ];
  const lakes = LAKE_SPEC.map((sp, id) => ({ id, ...sp }));

  // Helper: lake valley lateral coordinate for (r, th)
  const lakeLateral = (r, th) => {
    const t = r / R;
    const ac = valleyAxisTh(2, t);
    const dSigned = r * angd(th, ac) * DEG;
    const w = (80 * S + 430 * S * t) * VAL[2][3];
    return { t, ac, d: Math.abs(dSigned), dSigned, w };
  };

  // Which lake basin (0..2) does a point lie inside, if any?
  const lakeBasinAt = (r, th, rawH) => {
    const t = r / R;
    if (t < 0.56 || t >= 0.94) return null;
    const lk = lakeLateral(r, th);
    if (lk.d > lk.w * 1.25) return null;
    for (let i = 0; i < lakes.length; i++) {
      const b = lakes[i];
      if (t >= b.tTop && t < b.tBot) {
        return rawH < b.level ? b : null;
      }
    }
    return null;
  };

  // ---------- Lake shapes (Claude 12-08) ----------
  // The water used to fill "wherever raw ground < level": the 4-6 m bumps made jagged slivers and the flat
  // sheet cut through the hills. Now each basin is a smooth rounded outline in valley coords (s = 0 at tTop,
  // 1 at its dam; d = metres across the valley), the ground is dug to match, and the water mesh follows it.
  const LAKE_SC = 0.95, LAKE_TIP = 0.03; // ellipse centre (s) near the dam; the tip sits just past the dam above
  const lakeEnd = (i) => lakes[i].tBot;
  const lakeA = (i, s, side, w) =>
    0.84 * w * (1 + 0.06 * Math.sin(7.1 * s + i * 2.3 + side * 1.1) + 0.035 * Math.sin(15.7 * s + i * 1.3 - side * 0.7));
  const lakeShape = (i, r, th, lk) => {
    const b = lakes[i];
    const tEnd = lakeEnd(i);
    const L = (tEnd - b.tTop) * R;
    const s = (r / R - b.tTop) / (tEnd - b.tTop);
    const side = lk.dSigned >= 0 ? 1 : -1;
    const A = lakeA(i, s, side, lk.w);
    const B = (LAKE_SC - LAKE_TIP) * L;
    const sm = (s - LAKE_SC) * L;
    const q = Math.hypot(lk.d / A, sm / B);
    const gq = Math.hypot(lk.d / (A * A), sm / (B * B)) / Math.max(q, 1e-6);
    let e = (q - 1) / Math.max(gq, 1e-6); // ~metres outside (+) / inside (-) the shoreline
    if (s > 1) e = Math.max(e, (s - 1) * L, 0.01); // past its own dam = outside
    return { s, e, L };
  };
  // Half-width (m) of lake i at s on one side (side = +1 / -1); 0 outside the tip..dam span.
  const lakeHalfWidth = (i, s, side) => {
    const b = lakes[i];
    const t = b.tTop + (lakeEnd(i) - b.tTop) * s;
    const w = (80 * S + 430 * S * t) * VAL[2][3];
    const k = (s - LAKE_SC) / (LAKE_SC - LAKE_TIP);
    if (s < LAKE_TIP || s > 1 || Math.abs(k) >= 1) return 0;
    return lakeA(i, s, side, w) * Math.sqrt(1 - k * k);
  };
  // (s, d) -> game (u, v) for lake i
  const lakeUV = (i, s, d) => {
    const b = lakes[i];
    const t = b.tTop + (lakeEnd(i) - b.tTop) * s;
    const r = t * R;
    return toGameUV(r, valleyAxisTh(2, t) + (d / r) * RAD);
  };
  const lakeAt = (r, th, margin = 0) => {
    const t = r / R;
    if (t < 0.54 || t > 0.95) return null;
    const lk = lakeLateral(r, th);
    if (lk.d > lk.w * 1.38) return null;
    for (let i = 0; i < lakes.length; i++) {
      const sh = lakeShape(i, r, th, lk);
      if (sh.s >= 0 && sh.s <= 1 && sh.e < margin) return lakes[i];
    }
    return null;
  };

  // Ground height after lake bed carving & embankment guards (lip t > 0.985 untouched)
  const heightRT = (r, th) => {
    const raw = rawHeightRT(r, th);
    const t = r / R;
    if (t < 0.54 || t > 0.982) return raw;
    const lk = lakeLateral(r, th);
    if (lk.d > lk.w * 1.38) return raw;

    let h = raw;
    for (let i = 0; i < lakes.length; i++) {
      const b = lakes[i];
      const sh = lakeShape(i, r, th, lk);
      if (sh.s < -0.4 || sh.s > 1.2) continue;
      const shore = b.level + 0.3; // ground at the outline; the waterline sits ~1.7 m inside it
      if (sh.e < 0) {
        // Inside: smooth bed falling 18% to 7 m deep; deeper natural ground is kept (it's under water)
        const bed = Math.max(b.level - 7, shore + sh.e * 0.18);
        const k = ss(0, 30, -sh.e);
        h = bed * (1 - k) + Math.min(raw, bed) * k;
      } else {
        // Outside: a 45 m bank eases from the shore back to the natural ground (fades fast past the dam)
        const fade = sh.s > 1 ? 1 - ss(1, 1 + 8 / sh.L, sh.s) : 1;
        const near = (1 - ss(0, 45, sh.e)) * fade;
        if (near > 0) h = h * (1 - near) + (shore + sh.e * 0.12) * near;
        // ...and a firm ~25 m lakeside berm where the natural ground falls below the water (no leaks)
        const berm = (1 - ss(22, 40, sh.e)) * fade;
        const bermY = b.level + 1.5;
        if (berm > 0 && h < bermY) h += (bermY - h) * berm;
      }
    }

    // Infinity lake dam embankment crest at t ~ 0.920..0.926 (crest -253.0), dropping cleanly into step 0.93
    if (t > 0.934 && t < 0.954) {
      const b2 = lakes[2];
      const band = ss(0.934, 0.939, t) * (1 - ss(0.944, 0.953, t));
      const latMask = 1 - ss(lk.w * 0.92, lk.w * 1.28, lk.d);
      const minEmbank = b2.crest;
      if (h < minEmbank && band * latMask > 0) {
        h = h + (minEmbank - h) * band * latMask;
      }
    }
    return h;
  };

  const height = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    return heightRT(r, th);
  };

  // Returns null or { top, bottom, c, step, drop } when (u, v) lies inside a terrace step band (|t - c| < 0.012)
  const terraceStep = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    const t = r / R;
    for (let i = 0; i < STEPS.length; i++) {
      const c = STEPS[i][0];
      if (Math.abs(t - c) < 0.012) {
        return { step: i, c, drop: STEPS[i][1], top: heightRT((c - 0.012) * R, th), bottom: heightRT((c + 0.012) * R, th) };
      }
    }
    return null;
  };

  // ---------- Downhill-Only Streams (baked once Hseam is ready) ----------
  const streams = [];

  const pushOutOfKept = (u, v, minMargin = 20) => {
    let kd = keepD(u, v);
    if (kd >= minMargin) return [u, v, Math.hypot(u, v)];
    const r0 = Math.hypot(u, v) || 1;
    const cu = u / r0, cv = v / r0;
    let r = r0;
    for (let i = 0; i < 80 && kd < minMargin && r < R - 45 * S; i++) {
      r += Math.max(10, minMargin - kd + 4);
      kd = keepD(cu * r, cv * r);
    }
    return [cu * r, cv * r, r];
  };

  const ridgeIndex = (u, v) => {
    const a = mod360(Math.atan2(v, u) * RAD);
    let best = 0, bestD = 999;
    for (let i = 0; i < RIDGES.length; i++) {
      const d = Math.abs(angd(a, RIDGES[i].gameDeg));
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  };

  const bakeStreams = (Hseam) => {
    streams.length = 0;
    const step = 10 * S;
    for (let vi = 0; vi < VAL.length; vi++) {
      const name = VAL[vi][0];
      // Find rSpring: first r >= 0.17 * R where valley axis leaves kept zone (keepD > 10)
      let rSpring = 0.17 * R;
      for (let r = 0.17 * R; r < 0.75 * R; r += 8 * S) {
        const th = valleyAxisTh(vi, r / R);
        const [u, v] = toGameUV(r, th);
        if (keepD(u, v) > 12) { rSpring = r; break; }
      }
      const rEnd = name === "lake" ? 0.562 * R : 0.89 * R;
      const pts = [];
      let runMin = Infinity;
      let lastWeirR = -999;
      for (let r = rSpring; r <= rEnd + 0.01; r += step) {
        const rr = Math.min(r, rEnd);
        const th = valleyAxisTh(vi, rr / R);
        const [u, v] = toGameUV(rr, th);
        const g = Hseam(u, v);
        // Carve slightly below natural valley floor; running minimum guarantees strictly downhill
        const target = g - 1.15;
        let bedY;
        if (pts.length === 0) {
          runMin = target;
          bedY = runMin;
        } else {
          const prevY = runMin;
          runMin = Math.min(runMin, target);
          bedY = runMin;
          // Record a stone weir where the stream drops steeply
          const drop = prevY - bedY;
          if (drop > 0.75 && rr - lastWeirR > 65 * S && rr < rEnd - 30 * S) {
            pts[pts.length - 1].weir = true;
            lastWeirR = rr;
          }
        }
        pts.push({ r: rr, th, u, v, y: bedY, groundY: g, weir: false });
      }
      // Ensure lake stream meets basin 0 level cleanly at rEnd
      if (name === "lake" && pts.length) {
        const lvl0 = lakes[0].level;
        for (let k = pts.length - 1; k >= 0; k--) {
          if (pts[k].y < lvl0 - 0.15) pts[k].y = lvl0 - 0.15;
          else break;
        }
      }

      const springPt = pts[0];
      const endPt = pts[pts.length - 1];
      // Vent grille sits at the lookout bank foot just past the drain pool (for lake: above rock dam)
      const ventT = name === "lake" ? 0.955 : 0.908;
      const ventTh = valleyAxisTh(vi, ventT);
      const [ventU, ventV] = toGameUV(ventT * R, ventTh);
      // Lookout terrace sits at the lip crest on the valley axis
      const lookT = 0.986;
      const lookTh = valleyAxisTh(vi, lookT);
      const [lookU, lookV] = toGameUV(lookT * R, lookTh);

      streams.push({
        idx: vi,
        name,
        rSpring,
        rEnd,
        step,
        pts,
        spring: { u: springPt.u, v: springPt.v, r: springPt.r, th: springPt.th, y: springPt.y },
        pool: name === "lake" ? null : { u: endPt.u, v: endPt.v, r: endPt.r, th: endPt.th, y: endPt.y },
        vent: { u: ventU, v: ventV, r: ventT * R, th: ventTh },
        lookout: { u: lookU, v: lookV, r: lookT * R, th: lookTh },
      });
    }

    // Sync stream-derived markers
    markers.springs = streams.map((s) => ({ name: s.name, u: s.spring.u, v: s.spring.v, r: s.spring.r, th: s.spring.th }));
    markers.pools = streams.filter((s) => s.pool).map((s) => ({ name: s.name, u: s.pool.u, v: s.pool.v, r: s.pool.r, th: s.pool.th }));
    markers.vents = streams.map((s) => ({ name: s.name, u: s.vent.u, v: s.vent.v, r: s.vent.r, th: s.vent.th }));
    markers.lookouts = streams.map((s) => ({ name: s.name, u: s.lookout.u, v: s.lookout.v, r: s.lookout.r, th: s.lookout.th }));
    return streams;
  };

  // Sample carved stream bed height at radius r for stream s
  const sampleStreamY = (s, r) => {
    const f = (r - s.rSpring) / s.step;
    const i = Math.max(0, Math.min(s.pts.length - 2, Math.floor(f)));
    const k = Math.max(0, Math.min(1, f - i));
    return s.pts[i].y * (1 - k) + s.pts[i + 1].y * k;
  };

  // Carve strictly-downhill stream channel into terrain height h (never fills)
  const streamCarve = (u, v, h) => {
    if (!streams.length) return h;
    const [r, th] = toPlanRT(u, v);
    if (r < 0.16 * R || r > 0.91 * R) return h;
    for (let i = 0; i < streams.length; i++) {
      const s = streams[i];
      if (r < s.rSpring - 15 * S || r > s.rEnd + 28 * S) continue;
      const ac = valleyAxisTh(s.idx, r / R);
      const d = r * Math.abs(angd(th, ac)) * DEG;
      if (d > 26 * S) continue;
      // Drain pool depression at forest/farm end
      if (s.pool && r > s.rEnd - 22 * S) {
        const dp = Math.hypot(u - s.pool.u, v - s.pool.v);
        if (dp < 28 * S) {
          const pw = 1 - ss(12 * S, 28 * S, dp);
          const poolBed = s.pool.y - 2.0;
          h = Math.min(h, h * (1 - pw) + poolBed * pw);
        }
      }
      if (r >= s.rSpring - 10 * S && r <= s.rEnd + 5 * S && d < 20 * S) {
        const bedY = sampleStreamY(s, r);
        const startFade = ss(s.rSpring - 10 * S, s.rSpring + 18 * S, r);
        const endFade = 1 - ss(s.rEnd - 10 * S, s.rEnd + 5 * S, r);
        const cw = (1 - ss(4.5 * S, 19 * S, d)) * startFade * endFade;
        if (cw > 0) h = Math.min(h, h * (1 - cw) + bedY * cw);
      }
    }
    return h;
  };

  // Final zone(u, v) after lake water extent and baked streams
  const zone = (u, v) => {
    const [r, th] = toPlanRT(u, v);
    const t = r / R;
    if (t > 0.985) return "lip";
    const rawH = rawHeightRT(r, th);
    if (lakeAt(r, th, 6)) return "lake";
    // Active stream channel (outside kept zone, before drain pool / top lake)
    if (streams.length) {
      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        if (r >= s.rSpring && r <= s.rEnd) {
          const ac = valleyAxisTh(s.idx, t);
          const d = r * Math.abs(angd(th, ac)) * DEG;
          if (d < 8 * S) return "stream";
        }
        if (s.pool && Math.hypot(u - s.pool.u, v - s.pool.v) < 16 * S) return "stream";
      }
    }
    let z = rawZoneRT(r, th);
    // Remap dry raw 'lake' (e.g. on rock dam or shoreline above water) to 'park'
    if (z === "lake") return "park";
    // Remap raw 'stream' outside active stream extent (inside kept zone or on lookout bank) to surrounding valley
    if (z === "stream") {
      const val = valleyRT(r, th);
      if (val.name === "forest") return "forest";
      if (val.name === "farms") return t < 0.4 ? "grow" : "farms";
      return t > 0.42 ? "park" : "forest";
    }
    return z;
  };

  // ---------- Plan Markers (all pushed outside kept zone: keepD >= 20) ----------
  const mkPlanPt = (r, compassDeg, extra = {}) => {
    const [u0, v0] = toGameUV(r * S, compassDeg);
    let [u, v, rr] = pushOutOfKept(u0, v0, 22);
    const t = rr / R;
    for (let i = 0; i < STEPS.length; i++) {
      if (Math.abs(t - STEPS[i][0]) < 0.015) {
        rr = (STEPS[i][0] - 0.016) * R;
        [u, v] = toGameUV(rr, compassDeg);
        break;
      }
    }
    return { u, v, r: rr, th: compassDeg, ...extra };
  };

  const ridgeCompassAt = (ri, r) => {
    const base = RIDGES[ri].compass;
    return ri === 0 ? base : base + 3 * Math.sin(r / (300 * S));
  };

  // Mid-towers where Circuit crosses each ridge lane (pushed out of kept zone if needed)
  const midTowers = RIDGES.map((rg, ri) => {
    const th = ridgeCompassAt(ri, circuitR);
    return mkPlanPt(1450, th, { ridge: ri, name: rg.name });
  });

  // Metro entrances: at each Circuit/ridge crossing (mid-tower foot) + Downtown edge on each ridge
  const metro = [];
  for (let ri = 0; ri < RIDGES.length; ri++) {
    const mt = midTowers[ri];
    // Slightly offset beside the crossing so it sits at the mid-tower foot, off the asphalt
    const aRad = Math.atan2(mt.v, mt.u);
    const tx = -Math.sin(aRad), ty = Math.cos(aRad);
    metro.push({ u: mt.u + tx * 22, v: mt.v + ty * 22, r: Math.hypot(mt.u + tx * 22, mt.v + ty * 22), ridge: ri, kind: "circuit" });
    // Downtown edge entrance on each ridge lane
    const dt = mkPlanPt(650, ridgeCompassAt(ri, 650 * S), { ridge: ri, kind: "downtown" });
    const da = Math.atan2(dt.v, dt.u);
    const [mu, mv, mr] = pushOutOfKept(dt.u - Math.sin(da) * 18, dt.v + Math.cos(da) * 18, 22);
    metro.push({ u: mu, v: mv, r: mr, ridge: ri, kind: "downtown" });
  }

  // Valley shafts (markers only): produce lift (farms grow head), water plant (last dam inner foot), forest hatch
  const farmHeadTh = valleyAxisTh(1, 0.37);
  const forestHatchTh = valleyAxisTh(0, 0.36);
  const lakePlantTh = valleyAxisTh(2, 0.945) + 12; // on dry shore flank just beside the rock dam
  const shafts = [
    mkPlanPt(0.37 * 2500, farmHeadTh, { kind: "produceLift", valley: "farms" }),
    mkPlanPt(0.945 * 2500, lakePlantTh, { kind: "waterPlant", valley: "lake" }),
    mkPlanPt(0.36 * 2500, forestHatchTh, { kind: "forestHatch", valley: "forest" }),
  ];

  // 32 rim fin tops at game angles k * 11.25 deg (k = 0 is the airlock at game 0 deg)
  const fins = [];
  for (let k = 0; k < 32; k++) {
    const aDeg = k * 11.25;
    const aRad = aDeg * DEG;
    fins.push({
      index: k,
      gameDeg: aDeg,
      isAirlock: k === 0,
      u: Math.cos(aRad) * R,
      v: Math.sin(aRad) * R,
    });
  }

  const markers = {
    cutouts: [
      mkPlanPt(1150, 100, { radius: 60 * S }),
      mkPlanPt(1150, 225, { radius: 60 * S }),
    ],
    freight: [
      mkPlanPt(1600, 66, { ridge: 0 }),
      mkPlanPt(1600, 198, { ridge: 1 }),
      mkPlanPt(1600, 338, { ridge: 2 }),
    ],
    parking: [
      mkPlanPt(820, 80, { ridge: 0 }),
      mkPlanPt(820, 210, { ridge: 1 }),
      mkPlanPt(820, 306, { ridge: 2 }),
    ],
    pads: [
      mkPlanPt(1900, 100, { ridge: 0, radius: 18 * S }),
      mkPlanPt(1900, 230, { ridge: 1, radius: 18 * S }),
      mkPlanPt(1900, 300, { ridge: 2, radius: 18 * S }),
    ],
    midTowers,
    metro,
    shuttles: [], // populated along final lane geometry in buildZones
    springs: [],
    pools: [],
    vents: [],
    lookouts: [],
    shafts,
    fins,
  };

  // ---------- Automatic Port Self-Test (all 14 points within 0.05 m) ----------
  const selfTest = () => {
    const TESTS = [
      [1600, 0, -111.44, "homes"],
      [2200, 300, -267.40, "villas"],
      [-1500, -200, -152.05, "lake"],
      [-2300, 40, -296.88, "lake"],
      [-2000, 600, -253.31, "park"],
      [200, 1700, -195.13, "forest"],
      [150, 2300, -300.72, "forest"],
      [-400, -1700, -180.24, "farms"],
      [500, -2200, -293.62, "farms"],
      [1200, -1200, -137.00, "homes"],
      [-1600, -1600, -279.23, "villas"],
      [-2480, 0, -317.20, "lip"],
      [0, 2490, -318.62, "lip"],
      [1500, 1400, -225.54, "villas"],
      [2490, 0, -318.62, null],
      [1000, 0, -44.06, null],
    ];
    let ok = true;
    for (let i = 0; i < TESTS.length; i++) {
      const [u, v, expH, expZ] = TESTS[i];
      const gotH = rawHeight(u, v);
      const gotZ = rawZone(u, v);
      if (Math.abs(gotH - expH) > 0.05 || (expZ !== null && gotZ !== expZ)) {
        console.warn(`[33l-land] selfTest FAIL #${i} (${u},${v}): got h=${gotH.toFixed(2)} z=${gotZ}, expected h=${expH} z=${expZ}`);
        ok = false;
      }
    }
    return ok;
  };

  return {
    R,
    S,
    VAL,
    STEPS,
    ridges: RIDGES,
    valleys,
    circuitR,
    lakes,
    lakeHalfWidth,
    lakeUV,
    lakeAt,
    lakeAtUV: (u, v, margin = 0) => { const [r, th] = toPlanRT(u, v); return lakeAt(r, th, margin); },
    streams,
    markers,
    rawHeight,
    rawZone,
    height,
    terraceStep,
    zone,
    valley,
    ridgeIndex,
    ridgeCompassAt,
    valleyAxisTh,
    toPlanRT,
    toGameUV,
    pushOutOfKept,
    bakeStreams,
    streamCarve,
    selfTest,
  };
}
