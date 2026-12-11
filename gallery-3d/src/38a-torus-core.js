  // ======================================================================
  // Stanford Torus Orbital Habitat — Module A: Core, Outer Rings, Spires & 360° Scenic Road Network
  //
  // Part 1 of 3 (38a-torus-core.js + 38b-torus-meridian.js + 38c-torus-ring.js)
  // Defines:
  //   - Editable top-level CFG & 8 Districts across the 4.4 km (13.8 km loop) habitat
  //   - Continuous 360° Scenic Driveable Highway & Flush Light-Electric Tramway spine:
  //       * Grand Split Boulevard in Meridian Core (0 deg)
  //       * 6 Monumental Circular Roundabouts wrapping the 380 m Glass Central Elevator Spires
  //       * Cliffside Cornice S-Curves (elevH = 11 m) along Hanging Terraces (45 deg)
  //       * Rolling Vineyard/Orchard Valley Hills (0..9 m) through Sunward Agri-Terraces (90 deg)
  //       * Elevated Glass-Viaduct Overpass (14 m) threading Hydro-Stacks (135 deg)
  //       * Signature Twin-Arch Bronze & Travertine Reservoir Bridge (6.5 m) across Deep Reservoir (180 deg)
  //       * Calm Tree-Lined Campus Parkway through North Commons & Earth Archive (225 deg)
  //       * Industrial Gantry Overpass & Underpass through The Foundry (270 deg)
  //       * Sweeping Westgate Descent back into Meridian Core (315 deg)
  //   - High-craft procedural textures & farLayer + aerial-haze materials
  //   - Outer double-ring hull, Central Zero-G Hub, Inner Service Wheel & 6 Glass Central Spires
  // ======================================================================

  function TORUS_BUILD_CORE(env) {
    const { R, farLayer, C } = env;

    const CFG = {
      R_MAJOR: 2200,         // Outer habitat deck radius (m) -> 4.4 km dia, 13.82 km loop
      DECK_HALF: 225,        // Flat valley floor half-width (450 m wide valley)
      TUBE_HALF: 320,        // Outer rim half-width including stepped terraces (640 m total)
      ARCH_H: 380,           // Vaulted clear-glass sky ceiling height above deck (m)
      KEEL_D: 54,            // Deep under-deck keel housing underground subway, pipes & shielding
      R_INNER: 820,          // Inner low-G service wheel radius (m)
      R_HUB: 150,            // Central zero-G docking hub outer radius (m)
      R_HUB_BORE: 88,        // Clear fly-through axial tunnel radius (176 m bore)
      HUB_LEN: 520,          // Central hub axial length (m)
      SPOKE_COUNT: 6,
      SPOKE_OFFSET_DEG: 30,  // Spokes at 30, 90, 150, 210, 270, 330 deg
      OFFSET_U: 14200,       // ~18.1 km from Sky City, +2.2 km higher
      OFFSET_V: 11200,
      OFFSET_Y: 2200,
      YAW: 0.62,
      EXT_SPIN_RATE: 0.015,
      DISTRICTS: [
        { name: "Meridian Core",                   type: "capital",     ground: 0xd4ccbe, accent: 0xc5bdb0 },
        { name: "The Hanging Terraces",            type: "residential", ground: 0xa2a596, accent: 0xc0b7a6 },
        { name: "Sunward Agri-Terraces",           type: "agri",        ground: 0x6a7e4d, accent: 0x879464 },
        { name: "Hydro-Stacks & Freight Spoke",    type: "hydro",       ground: 0x7e8584, accent: 0x979e9c },
        { name: "Deep Reservoir & Forest Reserve", type: "reservoir",   ground: 0x4b6a52, accent: 0x2f5e6c },
        { name: "North Commons & Earth Archive",   type: "archive",     ground: 0x86937a, accent: 0xc6bfb2 },
        { name: "The Foundry & Hull Works",        type: "foundry",     ground: 0x6a6e72, accent: 0x82807a },
        { name: "Westgate Crew Quarter",           type: "westgate",    ground: 0xa49d90, accent: 0xbab2a4 },
      ],
    };

    const DEG = Math.PI / 180;
    const TWO_PI = Math.PI * 2;
    const Rm = CFG.R_MAJOR;
    const N_DIST = CFG.DISTRICTS.length;

    const cx = C.x + C.D.x * CFG.OFFSET_U + C.P.x * CFG.OFFSET_V;
    const cz = C.z + C.D.y * CFG.OFFSET_U + C.P.y * CFG.OFFSET_V;
    const cy = C.y + CFG.OFFSET_Y;

    const kU = { value: 16 };
    const hazeColU = { value: new THREE.Color(0x98b3cc) };
    const hazeAmtU = { value: 0.00014 };

    const root = new THREE.Group();
    root.name = "stanford-torus";
    root.position.set(cx, cy, cz);
    root.rotation.y = CFG.YAW;
    root.userData.keep = true;

    const spinGrp = new THREE.Group();
    spinGrp.userData.keep = true;
    root.add(spinGrp);

    const outerGrp = new THREE.Group();
    outerGrp.userData.keep = true;
    const innerGrp = new THREE.Group();
    innerGrp.userData.keep = true;
    spinGrp.add(outerGrp, innerGrp);

    const parts = [];
    const regMesh = (mesh, order, parent = outerGrp) => {
      mesh.frustumCulled = false;
      mesh.userData.order = order;
      parent.add(mesh);
      parts.push(mesh);
      return mesh;
    };

    let seed = 94117;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const spokeAngles = [];
    for (let k = 0; k < CFG.SPOKE_COUNT; k++) spokeAngles.push((CFG.SPOKE_OFFSET_DEG + k * (360 / CFG.SPOKE_COUNT)) * DEG);

    const angDist = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    const sm01 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const bell = (th, center, halfW) => {
      const d = Math.abs(angDist(th, center));
      return d >= halfW ? 0 : 0.5 + 0.5 * Math.cos((d / halfW) * Math.PI);
    };

    // ====================================================================
    // 360° INTERESTING & UNIQUE SCENIC DRIVEABLE ROAD SPINE
    // Returns centerline lateral offset z, elevation h (bridges, viaducts, hills, cliffside cornice),
    // split half-gap (flares smoothly around Meridian Plaza & all 6 Spoke Roundabouts!), and slope!
    // ====================================================================
    const SPINE_WALK_HALF = 17;
    const ROAD_IN = 23.0;
    const ROAD_OUT = 35.0;
    const SIDEWALK_OUT = 48.0;

    function roadProfile(th) {
      // Base organic sweeping highway curve across the 450 m valley floor (0 near Meridian spawn!)
      let z = Math.sin(th * 2) * 32 + Math.sin(th * 5) * 18;
      // Dramatic district-specific scenic driving character:
      //  1) Hanging Terraces (45 deg): sweeps boldly outward onto a raised scenic cliffside cornice!
      const kTerr = bell(th, 48 * DEG, 17 * DEG);
      z += kTerr * 98;
      //  2) Sunward Agri-Terraces (90 deg): sweeping Tuscan/Amalfi S-curves weaving across terraced orchards!
      const kAgri = bell(th, 92 * DEG, 20 * DEG);
      z += kAgri * Math.sin((th - 90 * DEG) * 9.5) * 68;
      //  3) Deep Reservoir (180 deg): graceful S-curve skimming between canopy islands!
      const kRes = bell(th, 180 * DEG, 22 * DEG);
      z = THREE.MathUtils.lerp(z, Math.sin((th - Math.PI) * 5) * 38, kRes);
      //  4) Foundry (270 deg): sweeps across to the western industrial gantry corridor!
      const kFnd = bell(th, 270 * DEG, 18 * DEG);
      z += kFnd * -76;

      // Gently pull centerline back to z = 0 smoothly at every Spoke Roundabout (30, 90, 150, 210, 270, 330 deg)
      // AND around Meridian Core spawn (0 deg) so boulevards align cleanly with landmarks!
      let roundK = 0;
      for (const sa of spokeAngles) {
        const kb = bell(th, sa, 4.6 * DEG);
        if (kb > roundK) roundK = kb;
      }
      const merK = bell(th, 0, 20 * DEG);
      z *= (1 - Math.max(roundK, merK * 0.68));

      // Elevation profile h (smoothly drives up onto bridges, viaducts, hills & cliffside ledges!)
      // Base 0.30 m cleanly clears every district park lawn (0.14 m) & stone esplanade (0.20 m) with ZERO z-fighting!
      let h = 0.30;
      // Cliffside cornice climb in Hanging Terraces (rises cleanly to 10.5 m!)
      h = Math.max(h, 0.30 + kTerr * 10.2);
      // Rolling sunlit orchard hill crests in Agri-Terraces (0.3 -> 8.8 m -> 2.3 m -> 7.8 m)
      h = Math.max(h, 0.30 + kAgri * (4.5 + 4.0 * Math.cos((th - 90 * DEG) * 14)));
      // Elevated glass-canyon viaduct threading Hydro-Stacks (135 deg, 14 m above the grow floors!)
      const kHyd = bell(th, 135 * DEG, 16 * DEG);
      h = Math.max(h, 0.30 + kHyd * 13.8);
      // Signature Reservoir Twin-Arch Bridge skimming 6.8 m above the upside-down blue water!
      h = Math.max(h, 0.30 + kRes * 6.5);
      // Foundry Industrial Overpass swooping 11 m over container yards & under gantry arches!
      h = Math.max(h, 0.30 + kFnd * 11.0);

      // Smoothly return to ground plaza level (1.48 m) right at the 6 Spoke Roundabouts & 0.16 m in Meridian Core
      if (roundK > 0.01) h = THREE.MathUtils.lerp(h, 1.48, sm01(0.15, 0.85, roundK));
      if (merK > 0.01) h = THREE.MathUtils.lerp(h, 0.16, sm01(0.2, 0.9, merK));

      // Half-separation between Eastbound/Westbound carriageways (Districts 1..7):
      //  - Flares smoothly into 52 m circular roundabouts around every Glass Elevator Spire!
      //  - Meets Meridian Core's West & East arrival gateways cleanly as a compact 2-lane avenue!
      const merSplit = bell(th, 0, 22.5 * DEG);
      const splitHalf = 7.2 * (1 - merSplit * 0.52) + roundK * 45.0;
      const roadW = 11.8;

      return { z, h, splitHalf, roadW, roundK, kRes, kHyd, kTerr, kFnd, merSplit };
    }

    const spineZ = (th) => roadProfile(th).z;
    const spineSlope = (th) => (spineZ(th + 0.0005) - spineZ(th - 0.0005)) / (0.001 * Rm);

    const nearSpokePlaza = (th, z, pad = 68) => {
      if (Math.abs(z) > pad) return false;
      for (const sa of spokeAngles) {
        if (Math.abs(angDist(th, sa)) < pad / Rm) return true;
      }
      return false;
    };

    // Quick test: is (th, latZ) sitting on top of the 360° scenic road corridor or its embankments?
    const nearRoadCorridor = (th, latZ, extraMargin = 16) => {
      const rp = roadProfile(th);
      const dz = Math.abs(latZ - rp.z);
      return dz < rp.splitHalf + rp.roadW * 0.5 + extraMargin;
    };

    const posAt = (th, latZ, elevH, out = new THREE.Vector3()) => {
      const r = Rm - elevH;
      return out.set(r * Math.sin(th), -r * Math.cos(th), latZ);
    };

    const archCeilH = (latZ) => {
      const t = Math.min(0.99, Math.abs(latZ) / CFG.TUBE_HALF);
      return 58 + Math.sqrt(Math.max(0, 1 - t * t)) * (CFG.ARCH_H - 58);
    };

    const districtAtAngle = (th) => {
      const norm = ((((th / TWO_PI) * N_DIST) + 0.5) % N_DIST + N_DIST) % N_DIST;
      return CFG.DISTRICTS[Math.floor(norm) % N_DIST];
    };

    const deckElev = (latZ, distType = "capital") => {
      const az = Math.abs(latZ);
      if (distType === "reservoir" && az < 185) return -2.2;
      if (az <= CFG.DECK_HALF) return 0;
      if (az <= 258) return 11.0;
      if (az <= 290) return 28.0;
      return 48.0;
    };

    const _m4 = new THREE.Matrix4(), _mRot = new THREE.Matrix4();
    const _vPos = new THREE.Vector3(), _vFwd = new THREE.Vector3(), _vUp = new THREE.Vector3(), _vSide = new THREE.Vector3(), _vScale = new THREE.Vector3();
    const _q = new THREE.Quaternion(), _qYaw = new THREE.Quaternion(), _vAxisY = new THREE.Vector3(0, 1, 0);

    const makeRingMatrix = (th, latZ, elevH, sx, sy, sz, yaw = 0, out = new THREE.Matrix4()) => {
      const s = Math.sin(th), c = Math.cos(th);
      _vFwd.set(c, s, 0); _vUp.set(-s, c, 0); _vSide.set(0, 0, 1);
      _mRot.makeBasis(_vFwd, _vUp, _vSide);
      _q.setFromRotationMatrix(_mRot);
      if (yaw !== 0) { _qYaw.setFromAxisAngle(_vAxisY, yaw); _q.multiply(_qYaw); }
      posAt(th, latZ, elevH, _vPos);
      _vScale.set(sx, sy, sz);
      return out.compose(_vPos, _q, _vScale);
    };

    // Geometry merging helpers (shared with 38b-torus-meridian.js, 38c-torus-ring.js & 38d-torus-terraces.js)
    const cleanGeo = (g) => {
      const ng = g.index ? g.toNonIndexed() : g;
      if (!ng.attributes.normal) ng.computeVertexNormals();
      // Guard against zero-length normals (normalize(0) -> NaN -> black bloom tiles!)
      const na = ng.attributes.normal.array;
      for (let i = 0; i < na.length; i += 3) {
        if (!Number.isFinite(na[i]) || !Number.isFinite(na[i + 1]) || !Number.isFinite(na[i + 2]) || (na[i] * na[i] + na[i + 1] * na[i + 1] + na[i + 2] * na[i + 2] < 1e-6)) {
          na[i] = 0; na[i + 1] = 1; na[i + 2] = 0;
        }
      }
      if (!ng.attributes.uv) ng.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(ng.attributes.position.count * 2), 2));
      return ng;
    };
    const boxPart = (w, h, d, x, y, z, ry = 0) => {
      const g = new THREE.BoxGeometry(w, h, d);
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      return cleanGeo(g);
    };
    const cylPart = (rt, rb, h, segs, x, y, z, rx = 0, rz = 0) => {
      const g = new THREE.CylinderGeometry(rt, rb, h, segs);
      if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz);
      g.translate(x, y, z);
      return cleanGeo(g);
    };

    // ====================================================================
    // PROCEDURAL HIGH-CRAFT TEXTURES & SHARED MATERIALS
    // ====================================================================
    const mkTex = (w, h, draw, repX = 1, repY = 1) => {
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      draw(cv.getContext("2d"), w, h);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      if (repX !== 1 || repY !== 1) tex.repeat.set(repX, repY);
      tex.anisotropy = Math.min(8, MAX_ANISO || 4);
      return tex;
    };

    // Warm honey-travertine ashlar paving with subtle mortar joints & dark basalt border bands
    const plazaTex = mkTex(512, 512, (g) => {
      g.fillStyle = "#dfd5c5"; g.fillRect(0, 0, 512, 512);
      let s0 = 31337; const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      const rows = 16, cols = 8, rh = 32, cw = 64;
      for (let r = 0; r < rows; r++) {
        const xo = (r % 2) * 32;
        for (let c = -1; c <= cols; c++) {
          const v = Math.floor((r0() - 0.5) * 20);
          g.fillStyle = `rgb(${222 + v},${212 + v},${194 + v})`;
          g.fillRect(c * cw + xo + 1, r * rh + 1, cw - 2, rh - 2);
        }
      }
      g.fillStyle = "rgba(86, 80, 72, 0.34)";
      for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 4);
      for (let x = 0; x < 512; x += 256) g.fillRect(x, 0, 4, 512);
    }, 6, 12);

    // Rich travertine architectural stone cladding (subtle warm veining & block seams for buildings!)
    const travStoneTex = mkTex(256, 256, (g) => {
      g.fillStyle = "#e6dccb"; g.fillRect(0, 0, 256, 256);
      let s0 = 6113; const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let y = 0; y < 256; y += 16) {
        const v = Math.floor((r0() - 0.5) * 14);
        g.fillStyle = `rgb(${228 + v},${217 + v},${199 + v})`;
        g.fillRect(0, y, 256, 15);
        g.fillStyle = "rgba(120,108,92,0.18)";
        g.fillRect(0, y + 15, 256, 1);
      }
      for (let i = 0; i < 400; i++) {
        g.fillStyle = "rgba(165,148,125,0.12)";
        g.fillRect(r0() * 256, r0() * 256, 12 + r0() * 34, 1.5);
      }
    });

    // Smooth dark basalt-granite driveable highway texture with pale stone shoulders & warm cream lane dashes
    const roadTex = mkTex(256, 512, (g) => {
      g.fillStyle = "#363c44"; g.fillRect(0, 0, 256, 512);
      let s0 = 7711; const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let i = 0; i < 3800; i++) {
        const v = Math.floor(44 + r0() * 24);
        g.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
        g.fillRect(r0() * 256, r0() * 512, 2, 2);
      }
      // Subtle tire wear sheen along both lanes
      g.fillStyle = "rgba(25, 29, 34, 0.25)";
      g.fillRect(46, 0, 44, 512); g.fillRect(166, 0, 44, 512);
      // Warm champagne shoulder lines + stone gutter trim
      g.fillStyle = "#8a867e"; g.fillRect(0, 0, 10, 512); g.fillRect(246, 0, 10, 512);
      g.fillStyle = "rgba(232, 218, 192, 0.55)"; g.fillRect(14, 0, 4, 512); g.fillRect(238, 0, 4, 512);
      // Center dashed lane markings
      g.fillStyle = "rgba(236, 224, 200, 0.72)";
      for (let y = 20; y < 512; y += 128) g.fillRect(124, y, 8, 56);
    });

    // Embedded green-sedum & stone Light-Electric Tramway bed with gleaming flush steel twin rails
    const tramBedTex = mkTex(256, 256, (g) => {
      g.fillStyle = "#486b40"; g.fillRect(0, 0, 256, 256);
      let s0 = 4421; const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let i = 0; i < 2000; i++) {
        const gv = Math.floor(88 + r0() * 38);
        g.fillStyle = `rgb(${Math.floor(gv * 0.68)},${gv},${Math.floor(gv * 0.56)})`;
        g.fillRect(r0() * 256, r0() * 256, 3, 3);
      }
      g.fillStyle = "#cfc6b6";
      g.fillRect(0, 0, 26, 256); g.fillRect(230, 0, 26, 256);
      g.fillRect(46, 0, 24, 256); g.fillRect(186, 0, 24, 256);
      g.fillStyle = "#e0e7ed"; g.fillRect(54, 0, 8, 256); g.fillRect(194, 0, 8, 256);
      g.fillStyle = "#262d35"; g.fillRect(62, 0, 3, 256); g.fillRect(191, 0, 3, 256);
    });

    // Sunlit architectural glass curtain wall with warm interior rooms, sheer drapes, wood soffits & bronze louvers
    const curtainGlassTex = mkTex(512, 1024, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 1024);
      grad.addColorStop(0, "#7c9fb5"); grad.addColorStop(0.5, "#60849c"); grad.addColorStop(1, "#4c6d82");
      g.fillStyle = grad; g.fillRect(0, 0, 512, 1024);
      let s0 = 9921; const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      const floors = 14, fh = 1024 / floors;
      for (let f = 0; f < floors; f++) {
        const y = f * fh;
        g.fillStyle = "#e8dfd0"; g.fillRect(0, y, 512, 10);
        g.fillStyle = "#9b7650"; g.fillRect(0, y + 10, 512, 6);
        for (let c = 0; c < 8; c++) {
          const x = c * 64, p = r0();
          g.fillStyle = p < 0.30 ? "rgba(246, 224, 188, 0.28)" : p < 0.56 ? "rgba(38, 56, 72, 0.24)" : "rgba(182, 214, 234, 0.14)";
          g.fillRect(x + 4, y + 18, 56, fh - 26);
          if (r0() < 0.42) { g.fillStyle = "rgba(245, 238, 226, 0.20)"; g.fillRect(x + 4, y + 18, 17, fh - 26); }
          g.fillStyle = "rgba(150, 122, 92, 0.38)"; g.fillRect(x + 3, y + 28, 58, 2);
        }
        g.fillStyle = "rgba(196, 174, 142, 0.72)"; g.fillRect(0, y + fh - 16, 512, 3);
      }
      g.fillStyle = "rgba(194, 174, 146, 0.58)";
      for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 4, 1024);
    });

    // Warm sunlit Ground-Floor Retail, Cafe & Market Vitrines (backlit wooden interiors & editorial fascias)
    const shopfrontTex = mkTex(512, 256, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, "#eac796"); grad.addColorStop(0.55, "#bc9266"); grad.addColorStop(1, "#594636");
      g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
      g.fillStyle = "#76573b"; g.fillRect(0, 0, 512, 32);
      for (let b = 0; b < 4; b++) {
        const bx = b * 128;
        g.fillStyle = "#36302a";
        g.fillRect(bx, 0, 8, 256); g.fillRect(bx, 240, 128, 16); g.fillRect(bx + 8, 42, 120, 5);
        g.fillStyle = "#2b2622"; g.fillRect(bx + 12, 10, 104, 24);
        g.fillStyle = "#f4e1ba"; g.fillRect(bx + 24, 19, 80, 6);
        for (const px of [34, 68, 102]) {
          const rg = g.createRadialGradient(bx + px, 72, 2, bx + px, 72, 28);
          rg.addColorStop(0, "rgba(255, 242, 208, 0.94)"); rg.addColorStop(1, "rgba(255, 210, 150, 0)");
          g.fillStyle = rg; g.fillRect(bx + px - 28, 44, 56, 56);
        }
        g.fillStyle = "rgba(52, 38, 28, 0.45)";
        g.fillRect(bx + 18, 154, 38, 86); g.fillRect(bx + 72, 170, 42, 70);
      }
      g.fillStyle = "rgba(215, 236, 250, 0.14)";
      g.beginPath(); g.moveTo(0, 48); g.lineTo(140, 48); g.lineTo(60, 240); g.lineTo(0, 240); g.fill();
    });

    // Crisp multi-tone dappled botanical leaf texture (Mediterranean olive & ficus)
    const leafTex = mkTex(256, 256, (g) => {
      g.fillStyle = "#375930"; g.fillRect(0, 0, 256, 256);
      let s0 = 5519; const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let i = 0; i < 850; i++) {
        const x = r0() * 256, y = r0() * 256, rx = 4 + r0() * 8, ry = 2.5 + r0() * 4.5, rot = r0() * Math.PI, sh = r0();
        g.fillStyle = sh < 0.28 ? "#264222" : sh < 0.68 ? "#48723c" : sh < 0.90 ? "#6a934c" : "#89ab60";
        g.save(); g.translate(x, y); g.rotate(rot);
        g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TWO_PI); g.fill(); g.restore();
      }
    });

    // Fine sunlit Mediterranean park meadow & terraced lawn texture (replaces giant tree leaves on grass & roofs!)
    const lawnTex = mkTex(256, 256, (g) => {
      g.fillStyle = "#5c8546"; g.fillRect(0, 0, 256, 256);
      let s0 = 8821; const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      // Subtle sunlit park mowing bands
      for (let y = 0; y < 256; y += 32) {
        g.fillStyle = (y / 32) % 2 === 0 ? "rgba(148, 188, 102, 0.14)" : "rgba(44, 74, 34, 0.10)";
        g.fillRect(0, y, 256, 32);
      }
      // Fine grass blades & dappled wildflower/clover grain (reads natural up close AND lush from 3 km!)
      for (let i = 0; i < 4200; i++) {
        const x = r0() * 256, y = r0() * 256, sh = r0();
        g.fillStyle = sh < 0.30 ? "rgba(48, 78, 36, 0.42)" : sh < 0.72 ? "rgba(116, 156, 78, 0.38)" : sh < 0.94 ? "rgba(154, 188, 106, 0.32)" : "rgba(196, 212, 134, 0.24)";
        g.fillRect(x, y, 2 + r0() * 3, 1.5 + r0() * 2.5);
      }
    }, 3, 3);

    const barkTex = mkTex(128, 256, (g) => {
      g.fillStyle = "#6c5642"; g.fillRect(0, 0, 128, 256);
      let s0 = 2231; const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let i = 0; i < 200; i++) {
        g.fillStyle = r0() < 0.5 ? "rgba(42, 30, 20, 0.45)" : "rgba(142, 118, 92, 0.34)";
        g.fillRect(r0() * 128, r0() * 256, 2 + r0() * 4, 18 + r0() * 40);
      }
    });

    const lampPoolTex = mkTex(128, 128, (g) => {
      const rg = g.createRadialGradient(64, 64, 2, 64, 64, 62);
      rg.addColorStop(0, "rgba(255, 222, 168, 0.58)");
      rg.addColorStop(0.45, "rgba(255, 202, 138, 0.24)");
      rg.addColorStop(1, "rgba(255, 180, 110, 0.0)");
      g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    });

    const indFacadeTex = mkTex(256, 256, (g) => {
      g.fillStyle = "#9fa6ad"; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) { g.fillStyle = "#878f96"; g.fillRect(0, y, 256, 3); g.fillStyle = "#526270"; g.fillRect(8, y + 10, 240, 11); }
      for (let x = 0; x < 256; x += 64) { g.fillStyle = "#b5bcc2"; g.fillRect(x, 0, 6, 256); }
    });

    const nightWinTex = mkTex(256, 128, (g) => {
      g.fillStyle = "#000000"; g.fillRect(0, 0, 256, 128);
      let s2 = 4099; const r2 = () => { s2 = (Math.imul(s2, 1664525) + 1013904223) >>> 0; return s2 / 4294967296; };
      for (let row = 0; row < 4; row++) for (let col = 0; col < 20; col++) {
        const p = r2(); if (p < 0.44) continue;
        if (p < 0.86) { const lum = Math.floor(175 + r2() * 78); g.fillStyle = `rgb(${lum},${Math.floor(lum * 0.82)},${Math.floor(lum * 0.56)})`; }
        else { const lum = Math.floor(148 + r2() * 64); g.fillStyle = `rgb(${Math.floor(lum * 0.84)},${Math.floor(lum * 0.92)},${lum})`; }
        g.fillRect(col * 12.8 + 1.8, row * 32 + 6, 9.2, 18);
      }
    });

    // Shared farLayer + gentle interior aerial perspective material wrapper
    const torusMat = (m, key, isAlpha = false) => {
      farLayer(m, key, kU);
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uTHazeCol = hazeColU;
        sh.uniforms.uTHazeAmt = hazeAmtU;
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uTHazeCol;\nuniform float uTHazeAmt;");
        if (isAlpha) sh.fragmentShader = sh.fragmentShader.replace("gl_FragColor.a = 1.0 - smoothstep", "gl_FragColor.a *= 1.0 - smoothstep");
        sh.fragmentShader = sh.fragmentShader.replace(
          "#include <dithering_fragment>",
          `float tHaze = (1.0 - exp(-max(0.0, vHzD - 180.0) * uTHazeAmt)) * 0.40;
           gl_FragColor.rgb = mix(gl_FragColor.rgb, uTHazeCol, clamp(tHaze, 0.0, 0.40));
           #include <dithering_fragment>`
        );
      };
      return m;
    };

    const mats = {
      hull: torusMat(new THREE.MeshStandardMaterial({ color: 0x2b323b, roughness: 0.48, metalness: 0.62, side: THREE.DoubleSide }), "torusHull7"),
      truss: torusMat(new THREE.MeshStandardMaterial({ color: 0x46505c, roughness: 0.42, metalness: 0.68 }), "torusTruss7"),
      travertine: torusMat(new THREE.MeshStandardMaterial({ color: 0xe6ddd0, map: travStoneTex, roughness: 0.56, metalness: 0.06 }), "torusTrav7"),
      warmStone: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: travStoneTex, roughness: 0.60, metalness: 0.08 }), "torusWarmStone7"),
      paleSteel: torusMat(new THREE.MeshStandardMaterial({ color: 0xc6ccd3, roughness: 0.34, metalness: 0.56 }), "torusPaleSteel7"),
      bronze: torusMat(new THREE.MeshStandardMaterial({ color: 0x8e7254, roughness: 0.40, metalness: 0.62 }), "torusBronze7"),
      oak: torusMat(new THREE.MeshStandardMaterial({ color: 0xa27d56, roughness: 0.64, metalness: 0.08 }), "torusOak7"),
      bark: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: barkTex, roughness: 0.88, metalness: 0.02 }), "torusBark7"),
      awning: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.02 }), "torusAwning7"),
      glass: torusMat(new THREE.MeshStandardMaterial({ color: 0xd2e8f7, roughness: 0.07, metalness: 0.12, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }), "torusGlass7", true),
      archGlass: torusMat(new THREE.MeshStandardMaterial({ color: 0xb7d9ec, roughness: 0.09, metalness: 0.22, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }), "torusArchGlass7", true),
      solar: torusMat(new THREE.MeshStandardMaterial({ color: 0x1d2d46, roughness: 0.24, metalness: 0.72, emissive: 0x091322, emissiveIntensity: 0.3 }), "torusSolar7"),
      deck: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, map: plazaTex, roughness: 0.84, metalness: 0.04, side: THREE.DoubleSide }), "torusDeck7"),
      promenade: torusMat(new THREE.MeshStandardMaterial({ color: 0xede5d6, map: plazaTex, roughness: 0.70, metalness: 0.05 }), "torusPromenade7"),
      road: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: roadTex, roughness: 0.76, metalness: 0.06 }), "torusRoad7"),
      tramBed: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tramBedTex, roughness: 0.62, metalness: 0.18 }), "torusTramBed7"),
      water: torusMat(new THREE.MeshStandardMaterial({ color: 0x245e72, roughness: 0.07, metalness: 0.34, transparent: true, opacity: 0.86, side: THREE.DoubleSide }), "torusWater7", true),
      curtainGlass: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: curtainGlassTex, roughness: 0.20, metalness: 0.34 }), "torusCurtainGlass7"),
      shopfront: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: shopfrontTex, emissive: 0xffd59c, emissiveMap: shopfrontTex, emissiveIntensity: 0.18, roughness: 0.26, metalness: 0.22 }), "torusShopfront7"),
      indBld: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: indFacadeTex, roughness: 0.54, metalness: 0.42 }), "torusIndBld7"),
      foliage: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: leafTex, roughness: 0.80, metalness: 0.02 }), "torusFoliage7"),
      heroGreen: torusMat(new THREE.MeshStandardMaterial({ color: 0x86ad6c, map: lawnTex, roughness: 0.84, metalness: 0.02 }), "torusHeroGreen7"),
      glassVault: torusMat(new THREE.MeshStandardMaterial({ color: 0xd8eef4, roughness: 0.12, metalness: 0.16, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }), "torusGlassVault7", true),
      indProp: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.54, metalness: 0.40 }), "torusIndProp7"),
      person: torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.04 }), "torusPerson7"),
      winGlow: torusMat(new THREE.MeshBasicMaterial({ color: 0xffd8a4, map: nightWinTex, alphaMap: nightWinTex, transparent: true, opacity: 0.85, depthWrite: false }), "torusWinPattern7", true),
      lampPool: torusMat(new THREE.MeshBasicMaterial({ color: 0xffd9a0, map: lampPoolTex, transparent: true, opacity: 0.0, depthWrite: false }), "torusLampPool7", true),
      lampGlow: farLayer(new THREE.MeshBasicMaterial({ color: 0xffdca8 }), "torusLampGlow7", kU),
      totemGlow: farLayer(new THREE.MeshBasicMaterial({ color: 0xd6eef8 }), "torusTotemGlow7", kU),
      stationGlow: torusMat(new THREE.MeshBasicMaterial({ color: 0xcbe8f8, transparent: true, opacity: 0.40 }), "torusStationGlow7", true),
      tramGlow: farLayer(new THREE.MeshBasicMaterial({ color: 0xffe6bc }), "torusTramGlow7", kU),
      beaconRed: farLayer(new THREE.MeshBasicMaterial({ color: 0xd93829 }), "torusBeaconRed7", kU),
      hubGlow: torusMat(new THREE.MeshBasicMaterial({ color: 0xa6d0ee, transparent: true, opacity: 0.52 }), "torusHubGlow7", true),
    };

    function makeSweptRing(profile, segs, closedProfile = false, colorFn = null, uvRepU = 64) {
      const nP = profile.length, verts = [], cols = [], uvs = [], idx = [], tmpCol = new THREE.Color();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, th = u * TWO_PI, s = Math.sin(th), c = Math.cos(th);
        for (let j = 0; j < nP; j++) {
          const [latZ, elevH] = profile[j], r = Rm - elevH;
          verts.push(r * s, -r * c, latZ);
          uvs.push(u * uvRepU, latZ * 0.04);
          if (colorFn) { colorFn(th, latZ, elevH, j, tmpCol); cols.push(tmpCol.r, tmpCol.g, tmpCol.b); }
        }
      }
      const pCount = closedProfile ? nP : nP - 1;
      for (let i = 0; i < segs; i++) for (let j = 0; j < pCount; j++) {
        const jn = (j + 1) % nP, a = i * nP + j, b = (i + 1) * nP + j, d = (i + 1) * nP + jn, e = i * nP + jn;
        idx.push(a, b, d, a, d, e);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      if (colorFn) g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    }

    // Sweep a parametric strip along ANY custom (zL, zR, elevH) callback with upward-facing normals!
    function makeDynamicRibbon(th0, th1, segs, fn, uvRepeatLen = 20) {
      const verts = [], uvs = [], idx = [];
      const arcLen = Math.abs(th1 - th0) * Rm;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, th = th0 + (th1 - th0) * u;
        const s = Math.sin(th), c = Math.cos(th);
        const [zL, zR, hL, hR] = fn(th, u);
        const rL = Rm - hL, rR = Rm - (hR ?? hL);
        const vCoord = (u * arcLen) / uvRepeatLen;
        verts.push(rL * s, -rL * c, zL, rR * s, -rR * c, zR);
        uvs.push(0, vCoord, 1, vCoord);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
        idx.push(a, b, e, a, e, d); // upward +Y normal!
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    }

    // ====================================================================
    // 1. OUTER DOUBLE-RING HULL, CENTRAL HUB, INNER SERVICE WHEEL & 6 SPIRES
    // ====================================================================
    const hullProfile = [
      [-CFG.TUBE_HALF - 14, 58], [-CFG.TUBE_HALF - 22, 16], [-255, -34], [-140, -CFG.KEEL_D],
      [140, -CFG.KEEL_D], [255, -34], [CFG.TUBE_HALF + 22, 16], [CFG.TUBE_HALF + 14, 58],
    ];
    const hullMesh = regMesh(new THREE.Mesh(makeSweptRing(hullProfile, 160, false), mats.hull), 0, outerGrp);
    hullMesh.receiveShadow = true;

    regMesh(new THREE.Mesh(makeSweptRing([[-CFG.TUBE_HALF - 14, 58], [-CFG.TUBE_HALF + 3, 58], [-CFG.TUBE_HALF + 3, 46], [-CFG.TUBE_HALF - 14, 46]], 160, true), mats.travertine), 0, outerGrp);
    regMesh(new THREE.Mesh(makeSweptRing([[CFG.TUBE_HALF - 3, 58], [CFG.TUBE_HALF + 14, 58], [CFG.TUBE_HALF + 14, 46], [CFG.TUBE_HALF - 3, 46]], 160, true), mats.travertine), 0, outerGrp);

    const glassProfile = [];
    for (let j = 0; j <= 20; j++) { const a = Math.PI * (1 - j / 20); glassProfile.push([Math.cos(a) * CFG.TUBE_HALF, 58 + Math.sin(a) * (CFG.ARCH_H - 58)]); }
    regMesh(new THREE.Mesh(makeSweptRing(glassProfile, 160, false), mats.glass), 1, outerGrp);

    for (const ang of [Math.PI * 0.27, Math.PI * 0.5, Math.PI * 0.73]) {
      const lz = Math.cos(ang) * CFG.TUBE_HALF, eh = 58 + Math.sin(ang) * (CFG.ARCH_H - 58);
      regMesh(new THREE.Mesh(makeSweptRing([[lz - 3.2, eh - 3.2], [lz + 3.2, eh - 3.2], [lz + 3.2, eh + 3.2], [lz - 3.2, eh + 3.2]], 160, true), mats.truss), 0, outerGrp);
    }

    // 96 outer arch ribs + exo-truss cradles
    const RIB_COUNT = 96;
    {
      const pts = [];
      for (let j = 0; j <= 16; j++) { const a = Math.PI * (1 - j / 16); pts.push(new THREE.Vector3(0, 58 + Math.sin(a) * (CFG.ARCH_H - 58), Math.cos(a) * (CFG.TUBE_HALF + 4))); }
      for (let j = 1; j <= 8; j++) { const a = -Math.PI * (j / 8); pts.push(new THREE.Vector3(0, 58 + Math.sin(a) * (58 + CFG.KEEL_D + 12), Math.cos(a) * (CFG.TUBE_HALF + 18))); }
      const ribInst = new THREE.InstancedMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 4.2, 6, true), mats.truss, RIB_COUNT);
      ribInst.castShadow = true;
      for (let i = 0; i < RIB_COUNT; i++) { makeRingMatrix((i / RIB_COUNT) * TWO_PI, 0, 0, 1, 1, 1, 0, _m4); ribInst.setMatrixAt(i, _m4); }
      ribInst.instanceMatrix.needsUpdate = true; regMesh(ribInst, 0, outerGrp);
    }

    const farGlowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(24, 8, 72), mats.lampGlow, 96);
    for (let i = 0; i < 96; i++) {
      const th = ((i + 0.5) / 96) * TWO_PI, d = districtAtAngle(th);
      const bright = (d.type === "capital" || d.type === "residential" || d.type === "westgate" || d.type === "archive") ? 1.0 : 0.45;
      makeRingMatrix(th, (i % 2 ? 1 : -1) * 110, 24, bright, 0.7, bright, 0, _m4);
      farGlowInst.setMatrixAt(i, _m4);
    }
    farGlowInst.instanceMatrix.needsUpdate = true; regMesh(farGlowInst, 0, outerGrp);

    // Central Zero-G Docking Hub
    {
      const hubGrp = new THREE.Group(); hubGrp.userData.keep = true;
      const N_SIDES = 12, hubWallInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.paleSteel, N_SIDES * 2);
      let hi = 0;
      for (let i = 0; i < N_SIDES; i++) {
        const a = (i / N_SIDES) * TWO_PI, rMid = (CFG.R_HUB + CFG.R_HUB_BORE) * 0.5, thick = CFG.R_HUB - CFG.R_HUB_BORE;
        const chord = 2 * CFG.R_HUB * Math.sin(Math.PI / N_SIDES) + 5;
        _m4.makeRotationZ(a); _m4.setPosition(Math.cos(a) * rMid, Math.sin(a) * rMid, 0); _m4.scale(_vScale.set(thick, chord, CFG.HUB_LEN)); hubWallInst.setMatrixAt(hi++, _m4);
        _m4.makeRotationZ(a); _m4.setPosition(Math.cos(a) * (CFG.R_HUB + 22), Math.sin(a) * (CFG.R_HUB + 22), 0); _m4.scale(_vScale.set(34, 12, CFG.HUB_LEN * 0.85)); hubWallInst.setMatrixAt(hi++, _m4);
      }
      hubWallInst.instanceMatrix.needsUpdate = true; regMesh(hubWallInst, 0, hubGrp);
      for (const sgn of [-1, 1]) {
        const collar = new THREE.Mesh(new THREE.TorusGeometry(CFG.R_HUB + 10, 22, 10, 36), mats.truss); collar.position.z = sgn * (CFG.HUB_LEN * 0.5); regMesh(collar, 0, hubGrp);
        const guide = new THREE.Mesh(new THREE.TorusGeometry(CFG.R_HUB_BORE + 2, 2.8, 8, 36), mats.hubGlow); guide.position.z = sgn * (CFG.HUB_LEN * 0.48); regMesh(guide, 1, hubGrp);
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TWO_PI + Math.PI * 0.25;
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 3.2, 195, 6), mats.paleSteel); mast.rotation.x = Math.PI * 0.5;
          mast.position.set(Math.cos(a) * (CFG.R_HUB + 22), Math.sin(a) * (CFG.R_HUB + 22), sgn * (CFG.HUB_LEN * 0.5 + 95)); regMesh(mast, 0, hubGrp);
        }
      }
      for (const zOff of [-150, 0, 150]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(CFG.R_HUB_BORE + 3, 4.0, 8, 32), mats.truss); ring.position.z = zOff; regMesh(ring, 0, hubGrp); }
      outerGrp.add(hubGrp);
    }

    // Inner Low-G Service Wheel
    {
      const Ri = CFG.R_INNER;
      const mainWheel = new THREE.Mesh(new THREE.TorusGeometry(Ri, 34, 10, 96), mats.truss); mainWheel.scale.set(1, 1, 1.45); regMesh(mainWheel, 0, outerGrp);
      for (const zOff of [-54, 54]) { const subRim = new THREE.Mesh(new THREE.TorusGeometry(Ri, 8.5, 8, 96), mats.paleSteel); subRim.position.z = zOff; regMesh(subRim, 0, outerGrp); }
      const tankInst = new THREE.InstancedMesh(new THREE.SphereGeometry(22, 12, 10), mats.paleSteel, 42);
      const panelInst = new THREE.InstancedMesh(new THREE.BoxGeometry(68, 4.5, 145), mats.solar, 42);
      const indBayInst = new THREE.InstancedMesh(new THREE.BoxGeometry(52, 36, 78), mats.truss, 42);
      const innerLightInst = new THREE.InstancedMesh(new THREE.BoxGeometry(12, 4, 26), mats.lampGlow, 30);
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * TWO_PI, s = Math.sin(a), c = Math.cos(a);
        _m4.makeRotationZ(a); _m4.setPosition((Ri - 46) * s, -(Ri - 46) * c, (i % 2 ? 1 : -1) * 28); tankInst.setMatrixAt(i, _m4);
        _m4.makeRotationZ(a); _m4.setPosition((Ri + 52) * s, -(Ri + 52) * c, (i % 2 ? 1 : -1) * 116); panelInst.setMatrixAt(i, _m4);
        _m4.makeRotationZ(a); _m4.setPosition((Ri + 18) * s, -(Ri + 18) * c, 0); indBayInst.setMatrixAt(i, _m4);
      }
      for (let i = 0; i < 30; i++) { const a = (i / 30) * TWO_PI; _m4.makeRotationZ(a); _m4.setPosition(Ri * Math.sin(a), -Ri * Math.cos(a), 0); innerLightInst.setMatrixAt(i, _m4); }
      tankInst.instanceMatrix.needsUpdate = panelInst.instanceMatrix.needsUpdate = indBayInst.instanceMatrix.needsUpdate = innerLightInst.instanceMatrix.needsUpdate = true;
      regMesh(tankInst, 0, outerGrp); regMesh(panelInst, 0, outerGrp); regMesh(indBayInst, 0, outerGrp); regMesh(innerLightInst, 0, outerGrp);
    }

    // 6 Slender Bronze-and-Glass Central Elevator Spires + 24 Full-Travel Lifts + Circular Driving Roundabouts!
    const LIFTS_PER_SPOKE = 4, TOTAL_LIFTS = CFG.SPOKE_COUNT * LIFTS_PER_SPOKE;
    const liftOffsets = [[0, 12.5], [0, -12.5], [12.5, 0], [-12.5, 0]];
    const spokeCarBodyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(6.8, 22, 6.8), mats.bronze, TOTAL_LIFTS);
    const spokeCarGlowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(7.2, 14.5, 7.2), mats.tramGlow, TOTAL_LIFTS);
    regMesh(spokeCarBodyInst, 0, outerGrp); regMesh(spokeCarGlowInst, 0, outerGrp);

    const addSpireStrut = (parent, p0, p1, rad, mat) => {
      const dir = new THREE.Vector3().subVectors(p1, p0), L = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, L, 5), mat);
      m.position.addVectors(p0, p1).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      regMesh(m, 0, parent);
    };

    for (let k = 0; k < CFG.SPOKE_COUNT; k++) {
      const th = spokeAngles[k], spokeGrp = new THREE.Group();
      spokeGrp.userData.keep = true; spokeGrp.rotation.z = th;

      const rStart = CFG.R_HUB, rRoof = Rm - CFG.ARCH_H, rKeel = Rm + CFG.KEEL_D * 0.75;
      const extLen = rRoof - rStart, extMid = (rStart + rRoof) * 0.5;
      const intLen = rKeel - rRoof, intMid = (rRoof + rKeel) * 0.5;
      const fullLen = rKeel - rStart, fullMid = (rStart + rKeel) * 0.5;

      for (const sx of [-11, 11]) for (const sz of [-11, 11]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, extLen, 6), mats.truss);
        col.position.set(sx, -extMid, sz); regMesh(col, 0, spokeGrp);
      }
      for (const [ox, oz] of liftOffsets) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.8, fullLen, 1.8), mats.paleSteel);
        rail.position.set(ox, -fullMid, oz); regMesh(rail, 0, spokeGrp);
      }
      for (let rr = rStart + 130; rr < rRoof - 50; rr += 145) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(19, 1.8, 6, 8).rotateX(Math.PI * 0.5), mats.truss);
        ring.position.set(0, -rr, 0); regMesh(ring, 0, spokeGrp);
      }
      // Roof Oculus Collar & Stay-Cables
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(31, 2.8, 8, 24).rotateX(Math.PI * 0.5).translate(0, -rRoof, 0), mats.bronze), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(19, 2.0, 8, 16).rotateX(Math.PI * 0.5).translate(0, -rRoof, 0), mats.truss), 0, spokeGrp);
      for (let c = 0; c < 8; c++) {
        const a = (c / 8) * TWO_PI + Math.PI * 0.125, ca = Math.cos(a), sa = Math.sin(a);
        addSpireStrut(spokeGrp, new THREE.Vector3(ca * 18, -rRoof, sa * 18), new THREE.Vector3(ca * 32, -rRoof, sa * 32), 1.1, mats.bronze);
        addSpireStrut(spokeGrp, new THREE.Vector3(ca * 12, -(rRoof - 72), sa * 12), new THREE.Vector3(ca * 31, -rRoof, sa * 31), 0.75, mats.paleSteel);
        addSpireStrut(spokeGrp, new THREE.Vector3(ca * 11, -(rRoof + 56), sa * 11), new THREE.Vector3(ca * 30, -rRoof, sa * 30), 0.7, mats.bronze);
      }
      // 380 m Slender Interior Glass Spire
      for (const sx of [-10.5, 10.5]) for (const sz of [-10.5, 10.5]) {
        const mCol = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, intLen, 8), mats.bronze);
        mCol.position.set(sx, -intMid, sz); mCol.castShadow = true; regMesh(mCol, 0, spokeGrp);
      }
      regMesh(new THREE.Mesh(new THREE.BoxGeometry(20.6, intLen, 20.6).translate(0, -intMid, 0), mats.archGlass), 1, spokeGrp);
      for (let h = 24; h < CFG.ARCH_H - 12; h += 28) {
        const ry = -(Rm - h);
        regMesh(new THREE.Mesh(new THREE.TorusGeometry(14.8, 0.55, 6, 4).rotateX(Math.PI * 0.5).rotateY(Math.PI * 0.25).translate(0, ry, 0), mats.bronze), 0, spokeGrp);
        if (Math.round(h / 28) % 2 === 0 && h + 28 < CFG.ARCH_H - 12) {
          const ry2 = -(Rm - (h + 28));
          addSpireStrut(spokeGrp, new THREE.Vector3(-10.5, ry, 10.5), new THREE.Vector3(10.5, ry2, 10.5), 0.38, mats.paleSteel);
          addSpireStrut(spokeGrp, new THREE.Vector3(10.5, ry, -10.5), new THREE.Vector3(-10.5, ry2, -10.5), 0.38, mats.paleSteel);
          addSpireStrut(spokeGrp, new THREE.Vector3(10.5, ry, 10.5), new THREE.Vector3(10.5, ry2, -10.5), 0.38, mats.paleSteel);
          addSpireStrut(spokeGrp, new THREE.Vector3(-10.5, ry, -10.5), new THREE.Vector3(-10.5, ry2, 10.5), 0.38, mats.paleSteel);
        }
      }
      // Mid-Height Sky-Transfer Observation Ring (190 m)
      const yObs = -(Rm - 190);
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(28, 25, 3.2, 28).translate(0, yObs, 0), mats.travertine), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(28.2, 0.85, 8, 28).rotateX(Math.PI * 0.5).translate(0, yObs + 1.4, 0), mats.bronze), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(26.5, 0.75, 8, 28).rotateX(Math.PI * 0.5).translate(0, yObs + 9.8, 0), mats.bronze), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(24.5, 0.6, 6, 28).rotateX(Math.PI * 0.5).translate(0, yObs + 8.8, 0), mats.lampGlow), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(27.4, 27.4, 8.2, 28, 1, true).translate(0, yObs + 5.6, 0), mats.archGlass), 1, spokeGrp);
      for (let b = 0; b < 4; b++) {
        const a = (b / 4) * TWO_PI + Math.PI * 0.25;
        addSpireStrut(spokeGrp, new THREE.Vector3(Math.cos(a) * 11, yObs - 22, Math.sin(a) * 11), new THREE.Vector3(Math.cos(a) * 26, yObs - 1, Math.sin(a) * 26), 1.1, mats.bronze);
      }
      // Grand Circular Ground Concourse + Driveable Basalt Roundabout Ring (R = 45..60 m!)
      const yGnd = -Rm;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(45, 46.5, 1.45, 40).translate(0, yGnd + 0.72, 0), mats.travertine);
      plinth.receiveShadow = true; regMesh(plinth, 0, spokeGrp);
      const rRoad = new THREE.Mesh(new THREE.RingGeometry(45.5, 60.5, 48).rotateX(-Math.PI * 0.5).translate(0, yGnd + 1.48, 0), mats.road);
      rRoad.receiveShadow = true; regMesh(rRoad, 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(60.5, 0.45, 6, 48).rotateX(Math.PI * 0.5).translate(0, yGnd + 1.65, 0), mats.travertine), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(20.5, 0.55, 6, 32).rotateX(Math.PI * 0.5).translate(0, yGnd + 1.55, 0), mats.bronze), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(11.5, 20.2, 32).rotateX(-Math.PI * 0.5).translate(0, yGnd + 1.52, 0), mats.stationGlow), 1, spokeGrp);
      for (let g = 0; g < 4; g++) {
        const a = (g / 4) * TWO_PI, ca = Math.cos(a), sa = Math.sin(a);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 13), mats.travertine);
        roof.position.set(ca * 27, yGnd + 11.5, sa * 27); roof.rotation.y = -a; roof.castShadow = true;
        const cGlass = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.3, 11.5), mats.archGlass);
        cGlass.position.set(ca * 27, yGnd + 11.1, sa * 27); cGlass.rotation.y = -a;
        regMesh(roof, 0, spokeGrp); regMesh(cGlass, 1, spokeGrp);
        for (const lat of [-4.8, 4.8]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 10.6, 6), mats.bronze);
          col.position.set(ca * 33 - sa * lat, yGnd + 6.2, sa * 33 + ca * lat); regMesh(col, 0, spokeGrp);
        }
      }
      for (let l = 0; l < 12; l++) {
        const a = (l / 12) * TWO_PI + 0.13;
        regMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.8, 5).translate(Math.cos(a) * 41, yGnd + 3.6, Math.sin(a) * 41), mats.bronze), 0, spokeGrp);
        regMesh(new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5).translate(Math.cos(a) * 41, yGnd + 6.2, Math.sin(a) * 41), mats.lampGlow), 0, spokeGrp);
      }
      regMesh(new THREE.Mesh(new THREE.SphereGeometry(8, 8, 6).translate(0, -(Rm + CFG.KEEL_D + 16), 0), mats.beaconRed), 0, spokeGrp);
      outerGrp.add(spokeGrp);
    }

    // ====================================================================
    // 2. CONTINUOUS 360° DECK + FULL-RING SCENIC DRIVEABLE HIGHWAY & TRAMWAY!
    // ====================================================================
    const deckProfile = [
      [-CFG.TUBE_HALF, 49], [-290, 48], [-288, 28], [-258, 28], [-256, 11], [-CFG.DECK_HALF, 11],
      [-CFG.DECK_HALF + 3, 0],
      [-175, 0], [-125, 0], [-75, 0], [-36, 0], [-16, 0], [0, 0], [16, 0], [36, 0], [75, 0], [125, 0], [175, 0],
      [CFG.DECK_HALF - 3, 0], [CFG.DECK_HALF, 11], [256, 11], [258, 28], [288, 28], [290, 48], [CFG.TUBE_HALF, 49],
    ];
    const colA = new THREE.Color(), colB = new THREE.Color(), colPark = new THREE.Color();
    const deckGeo = makeSweptRing(deckProfile, 320, false, (th, latZ, elevH, j, out) => {
      const f = ((((th / TWO_PI) * N_DIST) + 0.5) % N_DIST + N_DIST) % N_DIST;
      const idx0 = Math.floor(f) % N_DIST, idx1 = (idx0 + 1) % N_DIST;
      const blend = THREE.MathUtils.smoothstep(f - Math.floor(f), 0.85, 1.0);
      const d0 = CFG.DISTRICTS[idx0], d1 = CFG.DISTRICTS[idx1];
      const az = Math.abs(latZ);
      colA.setHex(az > CFG.DECK_HALF ? d0.accent : d0.ground);
      colB.setHex(az > CFG.DECK_HALF ? d1.accent : d1.ground);
      out.copy(colA).lerp(colB, blend);
      if (az < CFG.DECK_HALF) {
        if (d0.type === "agri") {
          const chk = ((Math.floor(th * 56) + Math.floor((latZ + 240) / 38)) & 1) ? 1.08 : 0.89;
          out.multiplyScalar(chk);
        }
        if (d0.type !== "reservoir" && d0.type !== "capital") {
          const dSpine = Math.abs(latZ - spineZ(th));
          if (dSpine < 36) { colPark.setHex(d0.type === "foundry" ? 0x677a5c : 0x567b48); out.lerp(colPark, 0.72); }
        }
      }
    }, 180);
    const deckMesh = regMesh(new THREE.Mesh(deckGeo, mats.deck), 0, innerGrp);
    deckMesh.receiveShadow = true;

    // --- DISTRICTS 2..7 GRAND SCENIC DRIVEABLE HIGHWAY (D0 Meridian & D1 Hanging Terraces have bespoke road networks!) ---
    {
      const thStart = 67.4 * DEG, thEnd = TWO_PI - 22.4 * DEG;
      const SEGS = 270;
      for (const side of [-1, 1]) {
        // Driveable smooth dark-basalt carriageway following roadProfile(th) elevation, bridges, viaducts & roundabouts!
        const roadG = makeDynamicRibbon(thStart, thEnd, SEGS, (th) => {
          const rp = roadProfile(th);
          const mid = rp.z + side * rp.splitHalf;
          const hw = rp.roadW * 0.5;
          return [mid - hw, mid + hw, rp.h, rp.h];
        }, 22);
        const roadM = regMesh(new THREE.Mesh(roadG, mats.road), 0, innerGrp);
        roadM.receiveShadow = true;

        // Crisp sculptural travertine deck parapets / bridge side-walls along both outer edges of the highway!
        const edgeOut = makeDynamicRibbon(thStart, thEnd, SEGS, (th) => {
          const rp = roadProfile(th);
          const zE = rp.z + side * (rp.splitHalf + rp.roadW * 0.5 + 0.5);
          return [zE - 0.55, zE + 0.55, rp.h + 0.35, rp.h + 0.35];
        }, 12);
        regMesh(new THREE.Mesh(edgeOut, mats.travertine), 0, innerGrp);

        // Flush Embedded Green-Sedum & Steel-Rail Light-Electric Tramway running through Districts 1..7!
        const tramG = makeDynamicRibbon(thStart, thEnd, SEGS, (th) => {
          const rp = roadProfile(th);
          const zT = rp.z + side * Math.max(2.6, rp.splitHalf - rp.roadW * 0.5 - 2.9);
          return [zT - 2.6, zT + 2.6, rp.h + 0.04, rp.h + 0.04];
        }, 6.5);
        const tramM = regMesh(new THREE.Mesh(tramG, mats.tramBed), 0, innerGrp);
        tramM.receiveShadow = true;
      }

      // Viaduct structural bridge piers supporting all elevated stretches in Districts 1..7
      const pierSpecs = [];
      for (let i = 0; i < 160; i++) {
        const th = thStart + (i / 160) * (thEnd - thStart);
        const rp = roadProfile(th);
        if (rp.h < 2.2) continue;
        for (const side of [-1, 1]) {
          pierSpecs.push({ th, z: rp.z + side * rp.splitHalf, h: rp.h });
        }
      }
      if (pierSpecs.length) {
        const pierI = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.1, 1.5, 1, 8).translate(0, 0.5, 0), mats.travertine, pierSpecs.length);
        const capI = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 1.2, 13.5), mats.travertine, pierSpecs.length);
        pierSpecs.forEach((p, i) => {
          makeRingMatrix(p.th, p.z, -2.5, 1, p.h + 2.3, 1, 0, _m4); pierI.setMatrixAt(i, _m4);
          makeRingMatrix(p.th, p.z, p.h - 0.65, 1, 1, 1, 0, _m4); capI.setMatrixAt(i, _m4);
        });
        pierI.instanceMatrix.needsUpdate = capI.instanceMatrix.needsUpdate = true;
        regMesh(pierI, 0, innerGrp); regMesh(capI, 0, innerGrp);
      }

      // Signature Twin-Arch Bronze & Glass Suspension Arches framing the Deep Reservoir Bridge (180 deg, upside-down!)
      for (const bOff of [-7.5 * DEG, 7.5 * DEG]) {
        const bTh = Math.PI + bOff, rp = roadProfile(bTh);
        const brGrp = new THREE.Group(); brGrp.userData.keep = true;
        makeRingMatrix(bTh, rp.z, rp.h, 1, 1, 1, 0, _m4);
        brGrp.matrixAutoUpdate = false; brGrp.matrix.copy(_m4);
        for (const sgn of [-1, 1]) {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(46, 1.3, 8, 28, Math.PI).translate(0, 0, sgn * 15.5), mats.bronze);
          regMesh(arch, 0, brGrp);
          for (let h = -36; h <= 36; h += 9) {
            const hh = Math.sqrt(Math.max(1, 46 * 46 - h * h));
            const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, hh, 5).translate(h, hh * 0.5, sgn * 15.5), mats.paleSteel);
            regMesh(cable, 0, brGrp);
          }
        }
        innerGrp.add(brGrp);
      }
    }

    // Deep Reservoir water surface (District 4 at 180 deg)
    {
      const lakeVerts = [], lakeIdx = [], segs = 40, th0 = 157 * DEG, th1 = 203 * DEG;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, th = th0 + (th1 - th0) * u;
        const hw = Math.sin(u * Math.PI) * 195, s = Math.sin(th), c = Math.cos(th), r = Rm - 0.35;
        lakeVerts.push(r * s, -r * c, -Math.max(4, hw), r * s, -r * c, Math.max(4, hw));
      }
      for (let i = 0; i < segs; i++) { const a = i * 2, b = a + 1, d = a + 2, e = a + 3; lakeIdx.push(a, d, e, a, e, b); }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute("position", new THREE.Float32BufferAttribute(lakeVerts, 3));
      lg.setIndex(lakeIdx); lg.computeVertexNormals(); regMesh(new THREE.Mesh(lg, mats.water), 1, innerGrp);
    }

    // Shared organic tree, cypress & shrub geometries (22 fine layered leaf clusters + multi-fork bark trunks!)
    const { treeCanopyGeo, treeTrunkGeo } = (() => {
      const canopies = [], trunks = [];
      trunks.push(cylPart(0.30, 0.60, 4.8, 6, 0, 2.4, 0));
      trunks.push(cylPart(0.14, 0.26, 3.4, 5, 1.0, 5.4, 0.5, 0.35, -0.52));
      trunks.push(cylPart(0.14, 0.25, 3.2, 5, -0.95, 5.3, 0.4, 0.28, 0.50));
      trunks.push(cylPart(0.13, 0.23, 3.0, 5, 0.1, 5.5, -1.0, -0.52, -0.1));
      trunks.push(cylPart(0.10, 0.16, 2.2, 5, -0.4, 6.2, 1.1, 0.45, 0.2));
      // 20 smaller overlapping botanical leaf-sprig clusters (dappled silhouette with real branch airflow!)
      const clusters = [
        [0.0, 8.9, 0.0, 2.3, 1.1, 2.3], [2.1, 7.8, 1.1, 1.9, 0.95, 1.8], [-2.2, 8.0, 0.9, 1.9, 0.95, 2.0],
        [0.4, 7.6, -2.1, 1.9, 1.0, 1.7], [1.6, 9.4, -1.0, 1.6, 0.85, 1.6], [-1.5, 9.3, -1.2, 1.6, 0.85, 1.5],
        [0.2, 10.1, 0.4, 1.7, 0.85, 1.6], [2.9, 6.8, -0.3, 1.4, 0.8, 1.4], [-2.9, 6.9, -0.4, 1.4, 0.8, 1.3],
        [-0.5, 7.1, 2.4, 1.5, 0.85, 1.4], [1.1, 8.5, 2.1, 1.4, 0.8, 1.4], [-1.4, 7.0, -2.0, 1.4, 0.8, 1.3],
        [2.6, 8.3, 0.2, 1.3, 0.75, 1.3], [-2.5, 8.4, -0.6, 1.3, 0.75, 1.3], [0.8, 9.6, 1.5, 1.3, 0.7, 1.3],
        [-0.9, 9.5, 1.4, 1.3, 0.7, 1.2], [1.8, 6.7, 1.9, 1.2, 0.7, 1.2], [-1.8, 6.7, 1.8, 1.2, 0.7, 1.2],
        [0.1, 8.1, -2.7, 1.2, 0.7, 1.2], [1.4, 8.0, -2.1, 1.2, 0.7, 1.2],
      ];
      for (const [bx, by, bz, sx, sy, sz] of clusters) {
        const g = new THREE.DodecahedronGeometry(1, 1); g.scale(sx, sy, sz); g.translate(bx, by, bz); canopies.push(cleanGeo(g));
      }
      return { treeCanopyGeo: mergeGeometries(canopies), treeTrunkGeo: mergeGeometries(trunks) };
    })();

    const cypressGeo = mergeGeometries([
      cylPart(0.14, 0.24, 2.2, 5, 0, 1.1, 0),
      cylPart(0.85, 1.45, 4.5, 7, 0, 4.3, 0),
      cylPart(0.42, 0.95, 4.2, 7, 0, 8.3, 0),
      cylPart(0.05, 0.45, 2.6, 6, 0, 11.3, 0),
    ]);

    const shrubGeo = mergeGeometries([
      cleanGeo(new THREE.DodecahedronGeometry(0.95, 1).scale(1.3, 0.62, 1.1).translate(0, 0.55, 0)),
      cleanGeo(new THREE.DodecahedronGeometry(0.75, 1).scale(1.1, 0.68, 1.0).translate(1.0, 0.46, 0.35)),
      cleanGeo(new THREE.DodecahedronGeometry(0.72, 1).scale(1.0, 0.62, 1.1).translate(-0.95, 0.44, -0.3)),
    ]);

    return {
      CFG, DEG, TWO_PI, Rm, N_DIST, cx, cy, cz, kU, hazeColU, hazeAmtU,
      root, spinGrp, outerGrp, innerGrp, parts, regMesh, rand,
      spokeAngles, angDist, sm01, bell, roadProfile, spineZ, spineSlope,
      nearSpokePlaza, nearRoadCorridor, posAt, archCeilH, districtAtAngle, deckElev,
      makeRingMatrix, makeSweptRing, makeDynamicRibbon, cleanGeo, boxPart, cylPart,
      mats, farGlowInst, spokeCarBodyInst, spokeCarGlowInst, LIFTS_PER_SPOKE, liftOffsets,
      treeCanopyGeo, treeTrunkGeo, cypressGeo, shrubGeo,
      SPINE_WALK_HALF, ROAD_IN, ROAD_OUT, SIDEWALK_OUT,
    };
  }
