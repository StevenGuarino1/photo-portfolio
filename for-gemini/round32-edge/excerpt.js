// ===== 33g-skycity-gemini.js lines 26-40 (C.RG / C.MH / C.lipY / moundY / domeH) =====
    const S = C.R / 360;
    // (Claude 12-08, mound round stage 1) The deck grows to RG 2500 m (5 km across). C.R stays 1500 = the old
    // layout's radius (its filler districts go in stage 2). Ground inside C.R is untouched, so Steven's district
    // (Sky Well, Well Tower apartment, Wedge pad, core towers) does not move. Outside C.R the new land falls away
    // MH metres to the lip (snow-globe mound, held level under the kept district).
    C.RG = 2500; C.MH = 200; C.lipY = -C.MH;
    const moundY = (r) => {
      if (r <= C.R) return 0;
      const t = Math.min(1, (r - C.R) / (C.RG - C.R));
      return -C.MH * t * t * (3 - t) * 0.5; // flat where it meets the old ground, ~17 deg at the lip
    };
    C.moundY = moundY;
    // (Claude 12-08, stage 2) Old filler districts off (Steven: scrap them); ?filler=1 brings them back.
    C.clear = !/[?&]filler=1/.test(location.search);
    C.domeH = 1300; // dome height over the lip: top ~1.1 km over the centre, ~400 m clear over the 700 m spire

// ===== 33g-skycity-gemini.js lines 3484-3500 (the main dome block (Proxy R, domeG position/scale)) =====

    // ---------- Geodesic Dome & Pad Beacon ----------
    {
      // (stage 1) The dome spans the new lip: it reads C.R, so it gets a view of C where R = RG, and stands on the
      // lip (domeG at lipY). Writes (C.domeM ...) still land on C.
      const domeG = new THREE.Group();
      domeG.position.y = C.lipY;
      domeG.scale.y = C.domeH / (C.RG - 1.5); // (stage 2) a lower lid: room over the towers, not a 2.5 km bubble
      root.add(domeG);
      C.domeG = domeG;
      const Cdome = new Proxy(C, { get: (o, k) => (k === "R" ? o.RG : o[k]), set: (o, k, v) => { o[k] = v; return true; } });
      const addDome = (mesh, order, parent = domeG) => add(mesh, order, parent);
      C.dome = (/[?&]dome=geo/.test(location.search) ? buildSkyDomeGeo : buildSkyDome)({ C: Cdome, add: addDome, farLayer, kU, cityU, toXZ, D, P }); // ?dome=geo = round 11 dome
      const beamTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,0.25)"); gr.addColorStop(0.97, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: false });
      const bm = farLayer(new THREE.MeshBasicMaterial({ map: beamTex, color: 0xbfe0ff, transparent: true, opacity: 0.15, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }), "cityBeam", kU);
      bm.blending = THREE.AdditiveBlending;
      const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(6, 1.6, 1600, 24, 1, true).translate(0, 900, 0), bm), 1);

// ===== 33g-skycity-gemini.js lines 3609-3625 (buildCityPadG: pad + airlock block positions) =====
  function buildCityPadG(env) {
    const { R, SURF, skyCity, walls } = env;
    const C = skyCity.C;
    const D = C.D, Pv = C.P;
    const UV = (x, z) => [(x - C.x) * D.x + (z - C.z) * D.y, (x - C.x) * Pv.x + (z - C.z) * Pv.y];
    const XZ = (u, v) => [C.x + D.x * u + Pv.x * v, C.z + D.y * u + Pv.y * v];
    // (Claude 12-08, stage 2, Steven: 'the bridge sucks, scrap it') With the filler cleared the pad sits on the outer
    // ledge and a plain AIRLOCK block in the dome's foot leads in (placeholder). ?filler=1 = the old bridge + ramp.
    const CL = C.clear;
    const Y = CL ? C.y + C.lipY - 6 : C.y + 28;
    const half = 17, padU = CL ? C.RG + 60 : C.R + 118, BW = 5.5, rampU0 = C.R - 315, rampU1 = C.R - 30;
    const AL = { u0: C.RG - 26, uR: C.RG - 4, u1: padU - half, w: 20, top: C.y + C.lipY + 24 }; // airlock block
    const [x, z] = XZ(padU, 0);
    const rot = Math.atan2(-D.y, D.x);
    const padM = new THREE.MeshStandardMaterial({ color: 0x3a3d43, roughness: 0.7, metalness: 0.4 });
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
    const add = (m) => { m.frustumCulled = false; m.userData.keep = true; m.rotation.y = rot; R.add(m); return m; };

// ===== 33l-land.js lines 1-604 (the whole land module (rawHeightRT, LAKE_BOUNDS, markers, selfTest)) =====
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
    { name: "nw", compass: 315, gameDeg: 133, tint: "greyblue" },
  ];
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
    let h = -200 * Math.pow(Math.max(0, t), 1.7);
    const EDGE = 1 - ss(0.9, 0.985, t);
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
  const LAKE_BOUNDS = [
    [0.56, 0.69],
    [0.69, 0.82],
    [0.82, 0.95],
  ];
  const lakes = LAKE_BOUNDS.map(([tTop, tBot], id) => {
    const axisThTop = valleyAxisTh(2, tTop);
    const level = rawHeightRT(tTop * R, axisThTop) - 1.0;
    return {
      id,
      tTop,
      tBot,
      level,
      crest: level + 2.0,
      damT: id < 2 ? tBot : 0.94,
      hasCascade: id < 2,
    };
  });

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
    if (t < 0.56 || t >= 0.945) return null;
    const lk = lakeLateral(r, th);
    if (lk.d > lk.w * 1.25) return null;
    for (let i = 0; i < lakes.length; i++) {
      const b = lakes[i];
      if (t >= b.tTop && t < (i === 2 ? 0.945 : b.tBot)) {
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
  const lakeEnd = (i) => (i === 2 ? 0.942 : lakes[i].tBot);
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
        if (berm > 0 && h < shore) h += (shore - h) * berm;
      }
    }

    // Perimeter embankment guard: ensure ground outside/around basins never leaks below level + 1.5
    // (rock dam crest at t ~ 0.945..0.965 and outer basin side rims; fades out completely before lip)
    if (t > 0.935 && t < 0.978) {
      const b2 = lakes[2];
      const band = ss(0.935, 0.945, t) * (1 - ss(0.962, 0.978, t));
      const latMask = 1 - ss(lk.w * 0.95, lk.w * 1.32, lk.d);
      const minEmbank = b2.level + 1.8;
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
    const [u, v, rr] = pushOutOfKept(u0, v0, 22);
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
      mkPlanPt(2050, 100, { ridge: 0, radius: 18 * S }),
      mkPlanPt(2050, 230, { ridge: 1, radius: 18 * S }),
      mkPlanPt(2050, 300, { ridge: 2, radius: 18 * S }),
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
      [1600, 0, -88.49, "homes"],
      [2200, 300, -162.09, "villas"],
      [-1500, -200, -138.32, "lake"],
      [-2300, 40, -208.45, "lake"],
      [-2000, 600, -165.56, "park"],
      [200, 1700, -158.10, "forest"],
      [150, 2300, -218.77, "forest"],
      [-400, -1700, -138.49, "farms"],
      [500, -2200, -209.74, "farms"],
      [1200, -1200, -101.93, "homes"],
      [-1600, -1600, -173.14, "villas"],
      [-2480, 0, -197.29, "lip"],
      [0, 2490, -198.64, "lip"],
      [1500, 1400, -140.67, "villas"],
    ];
    let ok = true;
    for (let i = 0; i < TESTS.length; i++) {
      const [u, v, expH, expZ] = TESTS[i];
      const gotH = rawHeight(u, v);
      const gotZ = rawZone(u, v);
      if (Math.abs(gotH - expH) > 0.05 || gotZ !== expZ) {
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

// ===== 33z-zones.js lines 268-313 (ridge lanes (stop them at the first step)) =====
  // --- 3 RIDGE LANES (East = 14 m arrival boulevard; SW & NW = 6 m wiggling; bend around kept zone) ---
  const ridgeLanes = [];
  for (let ri = 0; ri < 3; ri++) {
    const rawPts = [];
    const rMax = 2460 * S;
    for (let r = 640 * S; r <= rMax + 0.1; r += 22 * S) {
      const rr = Math.min(r, rMax);
      let th = land.ridgeCompassAt(ri, rr);
      let [u, v] = land.toGameUV(rr, th);
      // Bend NW lane smoothly around Sky Well on the west-NW ridge shoulder (keepD >= 24)
      if (ri === 2 && keepD(u, v) < 24) {
        let aDeg = 88 - th;
        for (let step = 0; step < 36; step++) {
          aDeg += 1.2;
          const ar = aDeg * DEG;
          u = Math.cos(ar) * rr; v = Math.sin(ar) * rr;
          if (keepD(u, v) >= 26) break;
        }
      }
      if (keepD(u, v) < 20) continue; // starts right at Downtown street edge
      rawPts.push({ u, v, r: rr });
    }
    // Smooth horizontal wiggle/detour while maintaining keepD >= 22
    for (let it = 0; it < 10; it++) {
      for (let i = 1; i < rawPts.length - 1; i++) {
        const nu = (rawPts[i - 1].u + rawPts[i].u * 2 + rawPts[i + 1].u) * 0.25;
        const nv = (rawPts[i - 1].v + rawPts[i].v * 2 + rawPts[i + 1].v) * 0.25;
        if (keepD(nu, nv) >= 21) {
          rawPts[i].u = nu; rawPts[i].v = nv;
        }
      }
    }
    const pts = rawPts.map((p) => {
      const g = H(p.u, p.v);
      return { u: p.u, v: p.v, g, y: g + 0.18, minFloor: g + 0.16 };
    });
    const grades = relaxLaneGrades(pts, 0.118, 0.138, false, false);
    ridgeLanes.push({
      ri,
      name: land.ridges[ri].name,
      width: ri === 0 ? 14 : 6,
      pts,
      grades,
    });
  }


// ===== 33z-zones.js lines 600-700 (cascades + streams (add step cascades)) =====
  registerMesh(new THREE.Mesh(lakeGeo.toGeometry(), lakeMat), 0, false);

  const damMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0.04, envMapIntensity: 0.3,
  }), "cityZoneDam", kU);
  registerMesh(new THREE.Mesh(damGeo.toGeometry(), damMat), 0, false);

  // Cascade flowing texture + animated UV scroll
  const cascTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = "#5aa4c8";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % w, y = (i * 53) % h;
      g.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.65)" : "rgba(205,238,255,0.45)";
      g.fillRect(x, y, 3 + (i % 5), 24 + (i % 32));
    }
  });
  const cascMat = farLayer(new THREE.MeshStandardMaterial({
    map: cascTex, color: 0x9cd4ee, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.86,
  }), "cityZoneCascade", kU);
  const cascPrev = cascMat.onBeforeCompile;
  cascMat.onBeforeCompile = (sh, rr) => {
    cascPrev(sh, rr);
    sh.uniforms.uTime = cityU.uTime;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv.y -= uTime * 0.55;\n#endif");
  };
  registerMesh(new THREE.Mesh(cascadeGeo.toGeometry(), cascMat), 1, true);

  const foamMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0xe6f3f8, roughness: 0.7, envMapIntensity: 0.25,
  }), "cityZoneFoam", kU);
  registerMesh(new THREE.Mesh(foamGeo.toGeometry(), foamMat), 0, true);

  // --- STREAMS (blue ribbon ~8 m on carved strictly-downhill beds), SPRINGS, WEIRS, DRAIN POOLS ---
  const streamGeo = makeGeoBuilder(false);
  const stoneWaterGeo = makeGeoBuilder(true);
  const stoneCol = [0.58, 0.57, 0.54];

  for (const st of land.streams) {
    // Water ribbon ~8 m wide sitting cleanly in carved channel
    streamGeo.addRibbon(st.pts.map((p) => ({ u: p.u, v: p.v, y: p.y + 0.25 })), 8.0, false, false, null, 0.05);
    // Stone spring basin at start
    const [sx, sz] = toXZ(st.spring.u, st.spring.v);
    stoneWaterGeo.addCylinder(sx, st.spring.y - 1.5, st.spring.y + 1.0, sz, 7.5, 8.2, 16, stoneCol);
    streamGeo.addDisc(sx, st.spring.y + 0.65, sz, 6.4, 16);
    // Stone weirs where stream drops
    for (let i = 1; i < st.pts.length - 1; i++) {
      if (!st.pts[i].weir) continue;
      const p = st.pts[i], q = st.pts[i + 1];
      const [wx, wz] = toXZ(p.u, p.v);
      const rot = dirToRotY(q.u - p.u, q.v - p.v);
      stoneWaterGeo.addBox(wx, p.y + 0.1, wz, 2.2, 1.4, 10.5, rot, stoneCol);
    }
    // Round drain pool at end of forest & farm streams (t ~ 0.89)
    if (st.pool) {
      const [px, pz] = toXZ(st.pool.u, st.pool.v);
      streamGeo.addDisc(px, st.pool.y + 0.28, pz, 16.5, 24);
      stoneWaterGeo.addCylinder(px, st.pool.y - 2.0, st.pool.y + 0.9, pz, 18.2, 19.2, 24, stoneCol);
    }
  }

  const streamMat = farLayer(new THREE.MeshStandardMaterial({
    color: 0x2d6d8f, roughness: 0.16, metalness: 0.12, envMapIntensity: 0.9,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }), "cityZoneStream", kU);
  registerMesh(new THREE.Mesh(streamGeo.toGeometry(), streamMat), 0, false);

  const stoneWaterMat = farLayer(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.92, envMapIntensity: 0.25,
  }), "cityZoneStoneWater", kU);
  registerMesh(new THREE.Mesh(stoneWaterGeo.toGeometry(), stoneWaterMat), 0, true);

  // ============================================================================
  // 3. FOOTPATHS (Edge Walks, Stream Walks, Bank Stairs, Forest Firebreaks,
  //    Lip Path, Lookout Terraces, Ridge Plazas + SW Market Square)
  // ============================================================================
  const pathGeo = makeGeoBuilder(true);
  const pathCol = [0.80, 0.78, 0.73];
  const plazaCol = [0.85, 0.82, 0.76];
  const stairCol = [0.74, 0.72, 0.68];
  const edgeWalkBollards = [];
  const firebreakLines = []; // stored for 15 m tree exclusion

  // --- LIP PATH: ring just inside the lip (r = 2472 m) linking all 32 rim fin tops ---
  {
    const lipPts = [];
    const nLip = 256, rLip = 2472 * S;
    for (let i = 0; i < nLip; i++) {
      const a = (i / nLip) * Math.PI * 2;
      const u = Math.cos(a) * rLip, v = Math.sin(a) * rLip;
      lipPts.push({ u, v, y: H(u, v) + 0.16 });
    }
    pathGeo.addRibbon(lipPts, 4.2, true, false, pathCol, 0.05);
  }

  // --- EDGE WALKS along both flanks of all 3 ridges (where valley strength crosses 0.12) ---
  for (let vi = 0; vi < 3; vi++) {
    for (const side of [-1, 1]) {
      const walkPts = [];

// ===== 33z-zones.js lines 1095-1180 (tryAddBuilding + mid-towers + start of the ring placement (step buildings, ring jitter)) =====
  const tryAddBuilding = (u, v, bw, bd, floors, rotRadUV, forceBucket = -1, isLandmark = false) => {
    const hw = bw * 0.5, hd = bd * 0.5;
    const cu = Math.cos(rotRadUV), su = Math.sin(rotRadUV);
    // All 4 corners + centre must stay in allowed buildable city zone & outside kept zone
    let yMin = Infinity, yMax = -Infinity;
    const zCenter = land.zone(u, v);
    if (!isLandmark && zCenter !== "dense" && zCenter !== "homes" && zCenter !== "villas" && zCenter !== "civic") return false;
    const corners = [
      [u, v],
      [u + cu * hw - su * hd, v + su * hw + cu * hd],
      [u - cu * hw - su * hd, v - su * hw + cu * hd],
      [u + cu * hw + su * hd, v + su * hw - cu * hd],
      [u - cu * hw + su * hd, v - su * hw - cu * hd],
    ];
    for (let c = 0; c < corners.length; c++) {
      const [pu, pv] = corners[c];
      if (keepD(pu, pv) < 12) return false;
      const zc = land.zone(pu, pv);
      if (!isLandmark && zc !== "dense" && zc !== "homes" && zc !== "villas" && zc !== "civic") return false;
      if (zc === "lip" || zc === "lake" || zc === "stream") return false;
      const hy = H(pu, pv);
      if (hy < yMin) yMin = hy;
      if (hy > yMax) yMax = hy;
    }
    const diag = Math.hypot(hw, hd);
    if (!isLandmark) {
      if (nearCarLane(u, v, diag + 4.0)) return false;
      if (nearExcl(u, v, diag + 2.0)) return false;
    }
    const bucket = forceBucket >= 0 ? forceBucket : (zCenter === "civic" ? 3 : land.ridgeIndex(u, v));
    const roofH = floors * 3.3;
    const yBot = yMin - 1.6; // grounded below lowest corner -> zero floating
    const yTop = yMax + roofH;
    const h = yTop - yBot;
    const [bx, bz] = toXZ(u, v);
    const rotY = dirToRotY(cu, su);
    const tint = 0.92 + rand() * 0.16;
    const priority = isLandmark ? 3 : (zCenter === "dense" || zCenter === "civic" ? 2 : zCenter === "homes" ? 1 : 0);
    bldgBuckets[bucket].push({ x: bx, y: yBot + h * 0.5, z: bz, sx: bw, sy: h, sz: bd, rotY, tint, priority });
    return true;
  };

  // Place the 3 MID-TOWER landmarks (~16 floors) beside each Circuit/ridge crossing
  for (let ri = 0; ri < 3; ri++) {
    const mt = land.markers.midTowers[ri];
    const aRad = Math.atan2(mt.v, mt.u);
    const tx = -Math.sin(aRad), ty = Math.cos(aRad);
    // Offset ~28 m off the road intersection, right next to the metro entrance
    const tu = mt.u + tx * 28 * S, tv = mt.v + ty * 28 * S;
    if (keepD(tu, tv) >= 14) {
      tryAddBuilding(tu, tv, 26, 22, 16, aRad, ri, true);
      // Slight crown setback box for unmistakable landmark silhouette
      const [bx, bz] = toXZ(tu, tv);
      const yBase = H(tu, tv) + 16 * 3.3;
      bldgBuckets[ri].push({
        x: bx, y: yBase + 4.5, z: bz, sx: 16, sy: 9.0, sz: 14,
        rotY: dirToRotY(Math.cos(aRad), Math.sin(aRad)), tint: 1.06, priority: 3,
      });
      addExcl(tu, tv, 24);
    }
  }

  // Polar-contour rings: boxes sit along the contour & ridge lane with ~12 m open cross-streets
  let rBand = 670 * S;
  while (rBand < 2410 * S) {
    const t = rBand / R;
    // Zone-adaptive ring depth + open cross-street gap (12-16 m)
    const bandDepth = t < 0.48 ? 64 * S : t < 0.8 ? 46 * S : 30 * S;
    const crossStreet = t < 0.48 ? 14 * S : t < 0.8 ? 13 * S : 18 * S;
    const rMid = rBand + bandDepth * 0.5;
    const circum = 2 * Math.PI * rMid;
    const arcPitch = t < 0.48 ? 72 * S : t < 0.8 ? 50 * S : 44 * S;
    const nArc = Math.max(24, Math.floor(circum / arcPitch));
    const da = (Math.PI * 2) / nArc;
    const aOff = rand() * da;

    for (let k = 0; k < nArc; k++) {
      const a = aOff + k * da;
      const u = Math.cos(a) * rMid, v = Math.sin(a) * rMid;
      if (keepD(u, v) < 16) continue;
      const z = land.zone(u, v);
      if (z !== "dense" && z !== "homes" && z !== "villas" && z !== "civic") continue;

      if (z === "dense") {
        // 6-10 floors, Parisian-style ~60-84 m perimeter blocks (split into 2 wings round a small court)
        const f1 = 6 + Math.floor(rand() * 5);

// ===== 33r-rim.js lines 10-30 (rim constants (yTop, yProm, PROM_W)) =====
  const { C, root, add, farLayer, kU, cityU, D, P } = ctx;
  const PI = Math.PI, PI2 = PI * 2;
  const RG = C.RG;
  const S = C.R / 360;
  const lipY = C.lipY;
  const yTop = lipY - 6 * S;      // right under the deck band (-225 at RG=2500)
  const yProm = lipY - 150;       // promenade deck (-350)
  const yIndBot = lipY - 200;     // bottom of industry + cooling ring (-400)
  const wallH = yTop - yProm;     // 125 m
  const indH = yProm - yIndBot;   // 50 m
  const FLOOR_H = 3.3;            // human-scale fixed floor height
  const PLAZA_H = 10.5;           // bottom 3 floors (shops / recessed plazas)
  const PROM_W = 30.0;            // promenade width (RG .. RG + 30)
  const N_FINS = 32;
  const FIN_STEP = PI2 / N_FINS;
  const AIR_HALF_W = 30.0;        // fin 1 total width ~60 m
  const AIR_GAP_A = AIR_HALF_W / RG;
  const SKY_FLOORS = [11, 21, 31]; // 3 open-air recessed sky streets

  // Local group aligned so +X = +u (airlock, angle 0), -Z = +CCW from +u
  const rot0 = Math.atan2(-D.y, D.x);

// ===== 33r-rim.js lines 70-90 (canopy profile (evalCanopy) - becomes the lower half of the dome) =====
  // ---------- Canopy Profile Curve (cubic Bezier, peak RG+45.1 at ~38% down) ----------
  const evalCanopy = (s) => {
    const u = 1 - s;
    const rOff = 3 * u * u * s * 54 + 3 * u * s * s * 54 + s * s * s * PROM_W;
    const t = 3 * u * u * s * 0.06 + 3 * u * s * s * 0.48 + s * s * s * 1.0;
    return [RG + rOff, yTop - t * wallH];
  };
  const sampleCanopy = (n) => {
    const pts = [];
    let arcLen = 0;
    for (let i = 0; i <= n; i++) {
      const [r, y] = evalCanopy(i / n);
      if (i > 0) arcLen += Math.hypot(r - pts[i - 1][0], y - pts[i - 1][1]);
      pts.push([r, y, arcLen]);
    }
    return pts;
  };
  const CANOPY_MID = sampleCanopy(16);
  const CANOPY_FAR = sampleCanopy(8);

  // ---------- Zero-Dependency Geometry Builder ----------

// ===== 33r-rim.js lines 441-530 (canopy mesh + glow seams) =====
  // 2. SECOND GLASS CANOPY + GLOWING SEAM OUTLINE LINES
  // ============================================================================
  const canopyMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0xaad4ff, transparent: true, opacity: 1.0,
    depthWrite: false, fog: false, side: THREE.DoubleSide,
  }), "rimCanopyBase", kU);
  canopyMat.blending = THREE.NormalBlending;
  {
    const prev = canopyMat.onBeforeCompile;
    canopyMat.onBeforeCompile = (sh, rr) => {
      prev(sh, rr);
      sh.uniforms.uNight = cityU.uNight;
      sh.uniforms.uSunDir = uSunDir;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vCanW;\nvarying vec3 vCanN;\nvarying vec2 vCanUV;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vCanUV = uv;
          vCanW = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vCanN = normalize(mat3(modelMatrix) * normal); // (Claude) basic material has no objectNormal`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vCanW;
          varying vec3 vCanN;
          varying vec2 vCanUV;
          uniform float uNight;
          uniform vec3 uSunDir;`)
        .replace("#include <dithering_fragment>", `
          vec3 V = normalize(cameraPosition - vCanW);
          vec3 N = normalize(vCanN);
          float ndv = abs(dot(N, V));
          float fres = pow(1.0 - ndv, 2.8);
          // Faint ~10 m glass pane grid, anti-aliased cleanly at distance
          vec2 pF = fract(vCanUV);
          vec2 pAA = fwidth(vCanUV);
          vec2 pDist = min(pF, 1.0 - pF);
          float paneU = 1.0 - smoothstep(0.015, 0.03 + pAA.x * 1.4, pDist.x);
          float paneV = 1.0 - smoothstep(0.015, 0.03 + pAA.y * 1.4, pDist.y);
          float paneFade = 1.0 - clamp(max(pAA.x, pAA.y) * 2.2, 0.0, 1.0);
          float pane = max(paneU, paneV) * paneFade * 0.42;

          // Specular sky/sun sheen
          vec3 H = normalize(V + normalize(uSunDir));
          float spec = pow(max(dot(N, H), 0.0), 48.0) * (1.0 - uNight * 0.75) * 0.65;

          vec3 dayTint = vec3(0.66, 0.85, 1.00);
          vec3 nightTint = vec3(0.32, 0.56, 0.82);
          vec3 glassCol = mix(dayTint, nightTint, uNight);
          glassCol += vec3(0.95, 0.97, 1.0) * spec + vec3(0.55, 0.78, 0.98) * pane * 0.35;

          float alpha = clamp(0.07 + fres * 0.44 + pane * 0.14 + spec * 0.35, 0.05, 0.62);
          // Distance atmospheric soften beyond 15 km
          alpha *= 1.0 - smoothstep(14000.0, 28000.0, vHzD);
          gl_FragColor = vec4(glassCol, alpha);
          #include <dithering_fragment>`);
    };
    canopyMat.customProgramCacheKey = () => "rimCanopyShader";
  }

  const buildCanopyGeo = (prof, radSegs) => {
    const b = makeBuilder();
    // Stops cleanly at Fin 1's side bulkheads (Â±AIR_GAP_A) so nothing cuts the canopy
    for (let i = 0; i < prof.length - 1; i++) {
      const p0 = prof[i], p1 = prof[i + 1];
      // Build bottom-to-top order (p1 is lower than p0) so normals point cleanly outward
      b.addBand(p1[0], p1[1], p0[0], p0[1], radSegs, AIR_GAP_A, PI2 - AIR_GAP_A, false, p1[2] / 10.0, p0[2] / 10.0);
    }
    return b.finish();
  };
  addRim(new THREE.Mesh(buildCanopyGeo(CANOPY_FAR, 128), canopyMat), 1, farGroup);
  addRim(new THREE.Mesh(buildCanopyGeo(CANOPY_MID, 320), canopyMat), 1, midGroup);

  // Canopy thin glowing outline lines (top seam + foot seam)
  const canopyGlowMat = farLayer(new THREE.MeshBasicMaterial({
    color: 0x9ad8ff, transparent: true, opacity: 0.9,
    depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
  }), "rimCanopyGlow", kU);
  canopyGlowMat.blending = THREE.AdditiveBlending;
  {
    const b = makeBuilder();
    const addSeamTube = (rC, yC, halfH) => {
      b.addBand(rC, yC - halfH, rC, yC + halfH, 160, AIR_GAP_A, PI2 - AIR_GAP_A, false);
      b.addBand(rC + halfH, yC, rC - halfH, yC, 160, AIR_GAP_A, PI2 - AIR_GAP_A, false);
    };
    addSeamTube(RG + 0.7, yTop - 0.3, 0.45);          // top canopy spring seam
    addSeamTube(RG + PROM_W + 0.15, yProm + 0.45, 0.45); // foot canopy seam
    addRim(new THREE.Mesh(b.finish(), canopyGlowMat), 1, sharedGroup);
  }

  // ============================================================================
  // 3. PROMENADE DECK, BIKE LANE, GLASS RAIL, TREES, LAMPS, BENCHES & SHUTTLES