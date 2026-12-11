  // ======================================================================
  // Stanford Torus Orbital Habitat (Pass 6 — Meridian Core Near-Final Showcase)
  //
  // Self-contained upright 4.4 km double-ring habitat parked ~18 km from Sky City:
  //   - Outer Ring: R = 2200 m (4.4 km dia, 13.8 km loop), 640 m wide x 380 m vaulted tube
  //   - Inner Service Wheel (R = 820 m) + Open Axial Zero-G Docking Hub (176 m bore)
  //   - 6 Slender Bronze-and-Glass Central Elevator Spires with 24 full-travel Hub-to-Keel lifts
  //   - Meridian Core (District 0) Near-Final Showcase Pass:
  //       * Driveable & Light-Electric-Tram-Ready Grand Boulevard following the weaving Living Spine:
  //         elevated travertine central promenade, chamfered curbs, flush embedded twin steel tram rails
  //         in planted sedum/stone tramways, smooth basalt-asphalt driveable lanes, crosswalks,
  //         and 4 cantilevered glass-and-bronze Tram Stops with route totems.
  //       * Bespoke near-final architecture: warm travertine & sky-glass cantilevered towers,
  //         signature curved-oval sail towers, colonnaded shopfront blocks with warm lit retail/cafe
  //         vitrines, bronze awnings, hanging terrace greenery, and open rooftop sky-gardens.
  //       * Fleshed-out streetscape: upgraded Reflecting Water Pavilion (stepped amphitheater, glass-railed
  //         oak footbridges, fountain jets, hanging oculus vines), arched Keel-Transit Station with descending
  //         escalators, textured-foliage multi-branch shade trees + columnar cypresses, shrubs, outdoor cafes,
  //         warm lamp pools, bollards, mobility docks, and articulated strolling pedestrians.
  //
  // URL flags:
  //   ?torus=0       hide the Torus and start in Sky City
  //   ?skycity=1     keep the Torus visible in the sky, but spawn in Sky City
  // ======================================================================

  function buildTorus(env) {
    const { R, farLayer, C, me, toast } = env;

    // ---------- Editable top-level config ----------
    const CFG = {
      R_MAJOR: 2200,         // Outer habitat deck radius (m) -> 4.4 km dia, 13.8 km loop
      DECK_HALF: 225,        // Wide valley floor half-width (450 m wide flat floor)
      TUBE_HALF: 320,        // Outer rim half-width including stepped terraces (640 m total)
      ARCH_H: 380,           // Vaulted clear-glass sky ceiling height above deck (m)
      KEEL_D: 54,            // Deep under-deck keel housing mass transit, pipes & shielding
      R_INNER: 820,          // Inner low-G industrial / service wheel radius (m)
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
        { name: "Meridian Core",                   type: "capital",     ground: 0xd6cfc2, accent: 0xc8c0b2 },
        { name: "The Hanging Terraces",            type: "residential", ground: 0xa4a698, accent: 0xc2b9a8 },
        { name: "Sunward Agri-Terraces",           type: "agri",        ground: 0x6b7f4d, accent: 0x8a9666 },
        { name: "Hydro-Stacks & Freight Spoke",    type: "hydro",       ground: 0x828988, accent: 0x9ba2a0 },
        { name: "Deep Reservoir & Forest Reserve", type: "reservoir",   ground: 0x4b6a52, accent: 0x2f5e6c },
        { name: "North Commons & Earth Archive",   type: "archive",     ground: 0x87947b, accent: 0xc8c1b4 },
        { name: "The Foundry & Hull Works",        type: "foundry",     ground: 0x6c7074, accent: 0x84827c },
        { name: "Westgate Crew Quarter",           type: "westgate",    ground: 0xa69f93, accent: 0xbcb5a6 },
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
    const hazeColU = { value: new THREE.Color(0x9ab4cc) };
    const hazeAmtU = { value: 0.00015 };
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

    let seed = 91733;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Gently weaving Living Spine & Meridian Grand Boulevard cross-section offsets:
    //   d = 0..17 m   : Elevated central travertine pedestrian promenade & market commons (+0.22 m)
    //   d = 17..23 m  : Embedded Light-Electric Tramway strip (flush steel twin rails in sedum/stone!)
    //   d = 23..35 m  : Smooth basalt-granite driveable electric boulevard (two-way / drop-off lane)
    //   d = 35..48 m  : Wide building-front travertine sidewalk (+0.22 m) fronting colonnade cafes & shops
    const spineZ = (th) => Math.sin(th * 3) * 26 + Math.sin(th * 5) * 14;
    const spineSlope = (th) => (Math.cos(th * 3) * 78 + Math.cos(th * 5) * 70) / Rm; // dz/ds tangent angle
    const SPINE_WALK_HALF = 17;
    const TRAM_MID = 20.0;
    const ROAD_IN = 23.0;
    const ROAD_OUT = 35.0;
    const SIDEWALK_OUT = 48.0;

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

    const _m4 = new THREE.Matrix4();
    const _mRot = new THREE.Matrix4();
    const _vPos = new THREE.Vector3();
    const _vFwd = new THREE.Vector3();
    const _vUp = new THREE.Vector3();
    const _vSide = new THREE.Vector3();
    const _vScale = new THREE.Vector3();
    const _q = new THREE.Quaternion();
    const _qYaw = new THREE.Quaternion();
    const _vAxisY = new THREE.Vector3(0, 1, 0);

    const makeRingMatrix = (th, latZ, elevH, sx, sy, sz, yaw = 0, out = new THREE.Matrix4()) => {
      const s = Math.sin(th), c = Math.cos(th);
      _vFwd.set(c, s, 0);
      _vUp.set(-s, c, 0);
      _vSide.set(0, 0, 1);
      _mRot.makeBasis(_vFwd, _vUp, _vSide);
      _q.setFromRotationMatrix(_mRot);
      if (yaw !== 0) {
        _qYaw.setFromAxisAngle(_vAxisY, yaw);
        _q.multiply(_qYaw);
      }
      posAt(th, latZ, elevH, _vPos);
      _vScale.set(sx, sy, sz);
      return out.compose(_vPos, _q, _vScale);
    };

    // ====================================================================
    // 0. HIGH-CRAFT PROCEDURAL TEXTURES (Near-Final Materials!)
    // ====================================================================
    // Warm sunlit travertine paving with ashlar stone courses & inlaid dark-slate geometric bands
    const plazaTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 512; cv.height = 512;
      const g = cv.getContext("2d");
      g.fillStyle = "#dfd7c9";
      g.fillRect(0, 0, 512, 512);
      let s0 = 31337;
      const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      const rows = 16, cols = 8, rh = 512 / rows, cw = 512 / cols;
      for (let r = 0; r < rows; r++) {
        const xOff = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const v = Math.floor((r0() - 0.5) * 18);
          g.fillStyle = `rgb(${222 + v},${214 + v},${200 + v})`;
          g.fillRect(c * cw + xOff + 1, r * rh + 1, cw - 2, rh - 2);
        }
      }
      g.fillStyle = "rgba(105, 98, 88, 0.28)";
      for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 3);
      for (let x = 0; x < 512; x += 256) g.fillRect(x, 0, 3, 512);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 12);
      tex.anisotropy = Math.min(8, MAX_ANISO || 4);
      return tex;
    })();

    // Smooth dark basalt-granite roadway texture with subtle lane dashes & aggregate grain (driveable boulevard!)
    const roadTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 512;
      const g = cv.getContext("2d");
      g.fillStyle = "#3a4048";
      g.fillRect(0, 0, 256, 512);
      let s0 = 7711;
      const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let i = 0; i < 3600; i++) {
        const v = Math.floor(48 + r0() * 24);
        g.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
        g.fillRect(r0() * 256, r0() * 512, 2, 2);
      }
      // Subtle pale stone drainage edges
      g.fillStyle = "#6e7173";
      g.fillRect(0, 0, 10, 512);
      g.fillRect(246, 0, 10, 512);
      // Warm calm cream center lane dashes (two-lane driveable electric avenue)
      g.fillStyle = "rgba(228, 218, 198, 0.62)";
      for (let y = 24; y < 512; y += 128) g.fillRect(124, y, 8, 56);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = Math.min(8, MAX_ANISO || 4);
      return tex;
    })();

    // Embedded sedum-grass & pale-stone Light-Electric Tramway bed texture (European-Singapore style!)
    const tramBedTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 256;
      const g = cv.getContext("2d");
      // Lush low green sedum turf between rails
      g.fillStyle = "#4d6e43";
      g.fillRect(0, 0, 256, 256);
      let s0 = 4421;
      const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let i = 0; i < 1800; i++) {
        const gv = Math.floor(92 + r0() * 34);
        g.fillStyle = `rgb(${Math.floor(gv * 0.68)},${gv},${Math.floor(gv * 0.58)})`;
        g.fillRect(r0() * 256, r0() * 256, 3, 3);
      }
      // Pale travertine stone tie-strips holding the twin steel rails flush
      g.fillStyle = "#cbc3b4";
      g.fillRect(0, 0, 28, 256);
      g.fillRect(228, 0, 28, 256);
      g.fillRect(46, 0, 24, 256);
      g.fillRect(186, 0, 24, 256);
      // Gleaming twin brushed-steel flush light-tram rails!
      g.fillStyle = "#dde4ea";
      g.fillRect(54, 0, 8, 256);
      g.fillRect(194, 0, 8, 256);
      g.fillStyle = "#2b323a";
      g.fillRect(62, 0, 3, 256);
      g.fillRect(191, 0, 3, 256);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = Math.min(8, MAX_ANISO || 4);
      return tex;
    })();

    // High-res sunlit Glass Curtain Wall + Warm Cedar Soffits + Subtle Interior Rooms (zero moire!)
    const curtainGlassTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 512; cv.height = 1024;
      const g = cv.getContext("2d");
      const grad = g.createLinearGradient(0, 0, 0, 1024);
      grad.addColorStop(0, "#85aac0");
      grad.addColorStop(0.5, "#6a8ea6");
      grad.addColorStop(1, "#55768c");
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 1024);
      let s0 = 9921;
      const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      const floors = 14, fh = 1024 / floors;
      for (let f = 0; f < floors; f++) {
        const y = f * fh;
        // Pale travertine slab edge
        g.fillStyle = "#ebe3d5";
        g.fillRect(0, y, 512, 10);
        // Warm cedar wood balcony ceiling soffit
        g.fillStyle = "#a3805a";
        g.fillRect(0, y + 10, 512, 6);
        // Individual glazed apartment bays with subtle warm sunlit interior walls / sheer curtains
        for (let c = 0; c < 8; c++) {
          const x = c * 64, p = r0();
          if (p < 0.28) g.fillStyle = "rgba(244, 224, 192, 0.24)";
          else if (p < 0.55) g.fillStyle = "rgba(44, 62, 78, 0.22)";
          else g.fillStyle = "rgba(182, 214, 234, 0.14)";
          g.fillRect(x + 4, y + 18, 56, fh - 26);
          // Subtle sheer curtain vertical fold on some windows
          if (r0() < 0.4) {
            g.fillStyle = "rgba(242, 236, 224, 0.18)";
            g.fillRect(x + 4, y + 18, 16, fh - 26);
          }
          // Thin horizontal bronze brise-soleil shade bar
          g.fillStyle = "rgba(150, 125, 96, 0.36)";
          g.fillRect(x + 3, y + 28, 58, 2);
        }
        // Champagne bronze railing rail
        g.fillStyle = "rgba(198, 178, 148, 0.72)";
        g.fillRect(0, y + fh - 16, 512, 3);
      }
      // Slender champagne-bronze vertical window mullions
      g.fillStyle = "rgba(196, 178, 150, 0.58)";
      for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 4, 1024);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = Math.min(8, MAX_ANISO || 4);
      return tex;
    })();

    // Warm sunlit Ground-Floor Retail, Cafe & Lobby Storefront Vitrines!
    const shopfrontTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 512; cv.height = 256;
      const g = cv.getContext("2d");
      // Warm interior architectural backdrop (lit cafes, bakeries, bookshops, galleries)
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, "#e5c394");
      grad.addColorStop(0.55, "#b89066");
      grad.addColorStop(1, "#5c4a3a");
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 256);
      // Warm timber slatted ceiling band + hanging amber pendant lamps inside shops
      g.fillStyle = "#7a5b3e";
      g.fillRect(0, 0, 512, 32);
      for (let b = 0; b < 4; b++) {
        const bx = b * 128;
        // Dark bronze shopfront door & window frame
        g.fillStyle = "#3a342e";
        g.fillRect(bx, 0, 8, 256);
        g.fillRect(bx, 240, 128, 16);
        g.fillRect(bx + 8, 42, 120, 5);
        // Subtle editorial backlit fascia sign above storefront glass
        g.fillStyle = "#2c2824";
        g.fillRect(bx + 12, 10, 104, 24);
        g.fillStyle = "#f2dfb8";
        g.fillRect(bx + 26, 19, 76, 6);
        // Warm glowing interior pendant bulbs
        for (const px of [34, 68, 102]) {
          const rg = g.createRadialGradient(bx + px, 72, 2, bx + px, 72, 26);
          rg.addColorStop(0, "rgba(255, 240, 205, 0.92)");
          rg.addColorStop(1, "rgba(255, 210, 150, 0)");
          g.fillStyle = rg;
          g.fillRect(bx + px - 26, 46, 52, 52);
        }
        // Subtle interior shelving / seating silhouettes
        g.fillStyle = "rgba(56, 42, 32, 0.45)";
        g.fillRect(bx + 18, 156, 38, 84);
        g.fillRect(bx + 72, 174, 42, 66);
      }
      // Subtle diagonal glass glare reflection
      g.fillStyle = "rgba(210, 232, 248, 0.14)";
      g.beginPath(); g.moveTo(0, 48); g.lineTo(140, 48); g.lineTo(60, 240); g.lineTo(0, 240); g.fill();
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = Math.min(8, MAX_ANISO || 4);
      return tex;
    })();

    // Rich botanical dappled-leaf canopy texture (replaces smooth plastic spheres!)
    const leafTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 256;
      const g = cv.getContext("2d");
      g.fillStyle = "#3c5e34";
      g.fillRect(0, 0, 256, 256);
      let s0 = 5519;
      const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let i = 0; i < 620; i++) {
        const x = r0() * 256, y = r0() * 256;
        const rx = 5 + r0() * 9, ry = 3 + r0() * 5, rot = r0() * Math.PI;
        const shade = r0();
        g.fillStyle = shade < 0.30 ? "#2c4926" : shade < 0.72 ? "#4a733d" : "#6b934e";
        g.save(); g.translate(x, y); g.rotate(rot);
        g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TWO_PI); g.fill();
        g.restore();
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    })();

    // Furrowed warm olive/oak bark texture
    const barkTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 128; cv.height = 256;
      const g = cv.getContext("2d");
      g.fillStyle = "#6c5540";
      g.fillRect(0, 0, 128, 256);
      let s0 = 2231;
      const r0 = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
      for (let i = 0; i < 180; i++) {
        g.fillStyle = r0() < 0.5 ? "rgba(44, 32, 22, 0.45)" : "rgba(138, 114, 88, 0.32)";
        g.fillRect(r0() * 128, r0() * 256, 2 + r0() * 4, 18 + r0() * 40);
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    })();

    // Soft warm circular ground light pool texture for calm night streetlamps & tram shelters!
    const lampPoolTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 128; cv.height = 128;
      const g = cv.getContext("2d");
      const rg = g.createRadialGradient(64, 64, 2, 64, 64, 62);
      rg.addColorStop(0, "rgba(255, 220, 165, 0.55)");
      rg.addColorStop(0.45, "rgba(255, 200, 135, 0.22)");
      rg.addColorStop(1, "rgba(255, 180, 110, 0.0)");
      g.fillStyle = rg;
      g.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    })();

    const indFacadeTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 256;
      const g = cv.getContext("2d");
      g.fillStyle = "#9fa6ad";
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        g.fillStyle = "#878f96"; g.fillRect(0, y, 256, 3);
        g.fillStyle = "#526270"; g.fillRect(8, y + 10, 240, 11);
      }
      for (let x = 0; x < 256; x += 64) {
        g.fillStyle = "#b5bcc2"; g.fillRect(x, 0, 6, 256);
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    })();

    const nightWinTex = (() => {
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 128;
      const g = cv.getContext("2d");
      g.fillStyle = "#000000";
      g.fillRect(0, 0, 256, 128);
      let s2 = 4099;
      const r2 = () => { s2 = (Math.imul(s2, 1664525) + 1013904223) >>> 0; return s2 / 4294967296; };
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 20; col++) {
          const p = r2();
          if (p < 0.60) continue;
          if (p < 0.90) {
            const lum = Math.floor(150 + r2() * 88);
            g.fillStyle = `rgb(${lum},${Math.floor(lum * 0.80)},${Math.floor(lum * 0.54)})`;
          } else {
            const lum = Math.floor(128 + r2() * 58);
            g.fillStyle = `rgb(${Math.floor(lum * 0.84)},${Math.floor(lum * 0.90)},${lum})`;
          }
          g.fillRect(col * 12.8 + 2, row * 32 + 7, 8.8, 16);
        }
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    })();

    // ---------- farLayer + Soft Interior Aerial Perspective Haze ----------
    const torusMat = (m, key, isAlpha = false) => {
      farLayer(m, key, kU);
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        sh.uniforms.uTHazeCol = hazeColU;
        sh.uniforms.uTHazeAmt = hazeAmtU;
        sh.fragmentShader = sh.fragmentShader.replace(
          "#include <common>",
          "#include <common>\nuniform vec3 uTHazeCol;\nuniform float uTHazeAmt;"
        );
        if (isAlpha) {
          sh.fragmentShader = sh.fragmentShader.replace("gl_FragColor.a = 1.0 - smoothstep", "gl_FragColor.a *= 1.0 - smoothstep");
        }
        sh.fragmentShader = sh.fragmentShader.replace(
          "#include <dithering_fragment>",
          `float tHaze = (1.0 - exp(-max(0.0, vHzD - 180.0) * uTHazeAmt)) * 0.42;
           gl_FragColor.rgb = mix(gl_FragColor.rgb, uTHazeCol, clamp(tHaze, 0.0, 0.42));
           #include <dithering_fragment>`
        );
      };
      return m;
    };

    const hullMat = torusMat(new THREE.MeshStandardMaterial({ color: 0x2b323b, roughness: 0.48, metalness: 0.62, side: THREE.DoubleSide }), "torusHull6");
    const trussMat = torusMat(new THREE.MeshStandardMaterial({ color: 0x46505c, roughness: 0.42, metalness: 0.68 }), "torusTruss6");
    const travertineMat = torusMat(new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 0.56, metalness: 0.06 }), "torusTrav6");
    const warmStoneMat = torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.60, metalness: 0.08 }), "torusWarmStone6");
    const paleSteelMat = torusMat(new THREE.MeshStandardMaterial({ color: 0xc6ccd3, roughness: 0.34, metalness: 0.56 }), "torusPaleSteel6");
    const bronzeMat = torusMat(new THREE.MeshStandardMaterial({ color: 0x8e7355, roughness: 0.42, metalness: 0.60 }), "torusBronze6");
    const oakTimberMat = torusMat(new THREE.MeshStandardMaterial({ color: 0x9c7b56, roughness: 0.66, metalness: 0.08 }), "torusOak6");
    const barkMat = torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: barkTex, roughness: 0.88, metalness: 0.02 }), "torusBark6");
    const glassMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xd2e8f7, roughness: 0.07, metalness: 0.12, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide,
    }), "torusGlass6", true);
    const archGlassMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xb7d9ec, roughness: 0.09, metalness: 0.22, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide,
    }), "torusArchGlass6", true);
    const solarMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0x1d2d46, roughness: 0.24, metalness: 0.72, emissive: 0x091322, emissiveIntensity: 0.3,
    }), "torusSolar6");
    const deckMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, map: plazaTex, roughness: 0.84, metalness: 0.04, side: THREE.DoubleSide,
    }), "torusDeck6");
    const promenadeMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xf0e8da, map: plazaTex, roughness: 0.72, metalness: 0.05,
    }), "torusPromenade6");
    const roadMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: roadTex, roughness: 0.78, metalness: 0.06,
    }), "torusRoad6");
    const tramBedMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: tramBedTex, roughness: 0.64, metalness: 0.18,
    }), "torusTramBed6");
    const waterMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0x245e72, roughness: 0.07, metalness: 0.34, transparent: true, opacity: 0.86, side: THREE.DoubleSide,
    }), "torusWater6", true);
    const curtainGlassMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: curtainGlassTex, roughness: 0.20, metalness: 0.34,
    }), "torusCurtainGlass6");
    const shopfrontMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: shopfrontTex, emissive: 0xffd59c, emissiveMap: shopfrontTex, emissiveIntensity: 0.18, roughness: 0.26, metalness: 0.22,
    }), "torusShopfront6");
    const indBldMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: indFacadeTex, roughness: 0.54, metalness: 0.42,
    }), "torusIndBld6");
    const foliageMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: leafTex, roughness: 0.82, metalness: 0.02,
    }), "torusFoliage6");
    const heroGreenMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0x628c52, map: leafTex, roughness: 0.82, metalness: 0.02,
    }), "torusHeroGreen6");
    const glassVaultMat = torusMat(new THREE.MeshStandardMaterial({
      color: 0xd8eef4, roughness: 0.12, metalness: 0.16, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide,
    }), "torusGlassVault6", true);
    const indPropMat = torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.54, metalness: 0.40 }), "torusIndProp6");
    const personMat = torusMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.04 }), "torusPerson6");
    const winGlowMat = torusMat(new THREE.MeshBasicMaterial({
      color: 0xffd8a4, map: nightWinTex, alphaMap: nightWinTex, transparent: true, opacity: 0.85, depthWrite: false,
    }), "torusWinPattern6", true);
    const lampPoolMat = torusMat(new THREE.MeshBasicMaterial({
      color: 0xffd9a0, map: lampPoolTex, transparent: true, opacity: 0.0, depthWrite: false,
    }), "torusLampPool6", true);
    const lampGlowMat = farLayer(new THREE.MeshBasicMaterial({ color: 0xffdca8 }), "torusLampGlow6", kU);
    const totemGlowMat = farLayer(new THREE.MeshBasicMaterial({ color: 0xd6eef8 }), "torusTotemGlow6", kU);
    const stationGlowMat = torusMat(new THREE.MeshBasicMaterial({
      color: 0xcbe8f8, transparent: true, opacity: 0.40,
    }), "torusStationGlow6", true);
    const tramGlowMat = farLayer(new THREE.MeshBasicMaterial({ color: 0xffe6bc }), "torusTramGlow6", kU);
    const beaconRedMat = farLayer(new THREE.MeshBasicMaterial({ color: 0xd93829 }), "torusBeaconRed6", kU);
    const hubGlowMat = torusMat(new THREE.MeshBasicMaterial({
      color: 0xa6d0ee, transparent: true, opacity: 0.52,
    }), "torusHubGlow6", true);

    function makeSweptRing(profile, segs, closedProfile = false, colorFn = null, uvRepU = 64) {
      const nP = profile.length;
      const verts = [], cols = [], uvs = [], idx = [];
      const tmpCol = new THREE.Color();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, th = u * TWO_PI, s = Math.sin(th), c = Math.cos(th);
        for (let j = 0; j < nP; j++) {
          const [latZ, elevH] = profile[j];
          const r = Rm - elevH;
          verts.push(r * s, -r * c, latZ);
          uvs.push(u * uvRepU, latZ * 0.04);
          if (colorFn) {
            colorFn(th, latZ, elevH, j, tmpCol);
            cols.push(tmpCol.r, tmpCol.g, tmpCol.b);
          }
        }
      }
      const pCount = closedProfile ? nP : nP - 1;
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < pCount; j++) {
          const jn = (j + 1) % nP;
          const a = i * nP + j, b = (i + 1) * nP + j, d = (i + 1) * nP + jn, e = i * nP + jn;
          idx.push(a, b, d, a, d, e);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      if (colorFn) g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }

    // Helper: sweep a ribbon strip along the weaving spineZ(th) for roads, flush tramways, sidewalks & curbs!
    function makeSpineRibbon(th0, th1, segs, zOffL, zOffR, elevH, uvRepeatLen = 20) {
      const verts = [], uvs = [], idx = [];
      const arcLen = Math.abs(th1 - th0) * Rm;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, th = th0 + (th1 - th0) * u;
        const s = Math.sin(th), c = Math.cos(th), r = Rm - elevH;
        const sz = spineZ(th);
        const vCoord = (u * arcLen) / uvRepeatLen;
        verts.push(r * s, -r * c, sz + zOffL, r * s, -r * c, sz + zOffR);
        uvs.push(0, vCoord, 1, vCoord);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
        idx.push(a, b, e, a, e, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }

    // ====================================================================
    // 1. OUTER DOUBLE-RING STRUCTURE + 6 SLENDER GLASS CENTRAL SPIRES
    // ====================================================================
    const hullProfile = [
      [-CFG.TUBE_HALF - 14, 58], [-CFG.TUBE_HALF - 22, 16], [-255, -34], [-140, -CFG.KEEL_D],
      [140, -CFG.KEEL_D], [255, -34], [CFG.TUBE_HALF + 22, 16], [CFG.TUBE_HALF + 14, 58],
    ];
    const hullMesh = regMesh(new THREE.Mesh(makeSweptRing(hullProfile, 160, false), hullMat), 0, outerGrp);
    hullMesh.receiveShadow = true;

    regMesh(new THREE.Mesh(makeSweptRing([[-CFG.TUBE_HALF - 14, 58], [-CFG.TUBE_HALF + 3, 58], [-CFG.TUBE_HALF + 3, 46], [-CFG.TUBE_HALF - 14, 46]], 160, true), travertineMat), 0, outerGrp);
    regMesh(new THREE.Mesh(makeSweptRing([[CFG.TUBE_HALF - 3, 58], [CFG.TUBE_HALF + 14, 58], [CFG.TUBE_HALF + 14, 46], [CFG.TUBE_HALF - 3, 46]], 160, true), travertineMat), 0, outerGrp);

    const glassProfile = [];
    for (let j = 0; j <= 20; j++) {
      const a = Math.PI * (1 - j / 20);
      glassProfile.push([Math.cos(a) * CFG.TUBE_HALF, 58 + Math.sin(a) * (CFG.ARCH_H - 58)]);
    }
    regMesh(new THREE.Mesh(makeSweptRing(glassProfile, 160, false), glassMat), 1, outerGrp);

    for (const ang of [Math.PI * 0.27, Math.PI * 0.5, Math.PI * 0.73]) {
      const lz = Math.cos(ang) * CFG.TUBE_HALF, eh = 58 + Math.sin(ang) * (CFG.ARCH_H - 58);
      regMesh(new THREE.Mesh(makeSweptRing([[lz - 3.2, eh - 3.2], [lz + 3.2, eh - 3.2], [lz + 3.2, eh + 3.2], [lz - 3.2, eh + 3.2]], 160, true), trussMat), 0, outerGrp);
    }

    const RIB_COUNT = 96;
    {
      const pts = [];
      for (let j = 0; j <= 16; j++) {
        const a = Math.PI * (1 - j / 16);
        pts.push(new THREE.Vector3(0, 58 + Math.sin(a) * (CFG.ARCH_H - 58), Math.cos(a) * (CFG.TUBE_HALF + 4)));
      }
      for (let j = 1; j <= 8; j++) {
        const a = -Math.PI * (j / 8);
        pts.push(new THREE.Vector3(0, 58 + Math.sin(a) * (58 + CFG.KEEL_D + 12), Math.cos(a) * (CFG.TUBE_HALF + 18)));
      }
      const ribInst = new THREE.InstancedMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 4.2, 6, true), trussMat, RIB_COUNT);
      ribInst.castShadow = true;
      for (let i = 0; i < RIB_COUNT; i++) {
        makeRingMatrix((i / RIB_COUNT) * TWO_PI, 0, 0, 1, 1, 1, 0, _m4);
        ribInst.setMatrixAt(i, _m4);
      }
      ribInst.instanceMatrix.needsUpdate = true;
      regMesh(ribInst, 0, outerGrp);
    }

    const farGlowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(24, 8, 72), lampGlowMat, 96);
    for (let i = 0; i < 96; i++) {
      const th = ((i + 0.5) / 96) * TWO_PI;
      const d = districtAtAngle(th);
      const bright = (d.type === "capital" || d.type === "residential" || d.type === "westgate" || d.type === "archive") ? 1.0 : 0.45;
      makeRingMatrix(th, (i % 2 ? 1 : -1) * 110, 24, bright, 0.7, bright, 0, _m4);
      farGlowInst.setMatrixAt(i, _m4);
    }
    farGlowInst.instanceMatrix.needsUpdate = true;
    regMesh(farGlowInst, 0, outerGrp);

    // Central Zero-G Docking Hub
    {
      const hubGrp = new THREE.Group();
      hubGrp.userData.keep = true;
      const N_SIDES = 12;
      const hubWallInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), paleSteelMat, N_SIDES * 2);
      let hi = 0;
      for (let i = 0; i < N_SIDES; i++) {
        const a = (i / N_SIDES) * TWO_PI;
        const rMid = (CFG.R_HUB + CFG.R_HUB_BORE) * 0.5, thick = CFG.R_HUB - CFG.R_HUB_BORE;
        const chord = 2 * CFG.R_HUB * Math.sin(Math.PI / N_SIDES) + 5;
        _m4.makeRotationZ(a); _m4.setPosition(Math.cos(a) * rMid, Math.sin(a) * rMid, 0);
        _m4.scale(_vScale.set(thick, chord, CFG.HUB_LEN)); hubWallInst.setMatrixAt(hi++, _m4);
        _m4.makeRotationZ(a); _m4.setPosition(Math.cos(a) * (CFG.R_HUB + 22), Math.sin(a) * (CFG.R_HUB + 22), 0);
        _m4.scale(_vScale.set(34, 12, CFG.HUB_LEN * 0.85)); hubWallInst.setMatrixAt(hi++, _m4);
      }
      hubWallInst.instanceMatrix.needsUpdate = true;
      regMesh(hubWallInst, 0, hubGrp);
      for (const sgn of [-1, 1]) {
        const collar = new THREE.Mesh(new THREE.TorusGeometry(CFG.R_HUB + 10, 22, 10, 36), trussMat);
        collar.position.z = sgn * (CFG.HUB_LEN * 0.5); regMesh(collar, 0, hubGrp);
        const guide = new THREE.Mesh(new THREE.TorusGeometry(CFG.R_HUB_BORE + 2, 2.8, 8, 36), hubGlowMat);
        guide.position.z = sgn * (CFG.HUB_LEN * 0.48); regMesh(guide, 1, hubGrp);
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TWO_PI + Math.PI * 0.25;
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 3.2, 195, 6), paleSteelMat);
          mast.rotation.x = Math.PI * 0.5;
          mast.position.set(Math.cos(a) * (CFG.R_HUB + 22), Math.sin(a) * (CFG.R_HUB + 22), sgn * (CFG.HUB_LEN * 0.5 + 95));
          regMesh(mast, 0, hubGrp);
        }
      }
      for (const zOff of [-150, 0, 150]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(CFG.R_HUB_BORE + 3, 4.0, 8, 32), trussMat);
        ring.position.z = zOff; regMesh(ring, 0, hubGrp);
      }
      outerGrp.add(hubGrp);
    }

    // Inner Low-G Service Wheel
    {
      const Ri = CFG.R_INNER;
      const mainWheel = new THREE.Mesh(new THREE.TorusGeometry(Ri, 34, 10, 96), trussMat);
      mainWheel.scale.set(1, 1, 1.45); regMesh(mainWheel, 0, outerGrp);
      for (const zOff of [-54, 54]) {
        const subRim = new THREE.Mesh(new THREE.TorusGeometry(Ri, 8.5, 8, 96), paleSteelMat);
        subRim.position.z = zOff; regMesh(subRim, 0, outerGrp);
      }
      const tankInst = new THREE.InstancedMesh(new THREE.SphereGeometry(22, 12, 10), paleSteelMat, 42);
      const panelInst = new THREE.InstancedMesh(new THREE.BoxGeometry(68, 4.5, 145), solarMat, 42);
      const indBayInst = new THREE.InstancedMesh(new THREE.BoxGeometry(52, 36, 78), trussMat, 42);
      const innerLightInst = new THREE.InstancedMesh(new THREE.BoxGeometry(12, 4, 26), lampGlowMat, 30);
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * TWO_PI, s = Math.sin(a), c = Math.cos(a);
        _m4.makeRotationZ(a); _m4.setPosition((Ri - 46) * s, -(Ri - 46) * c, (i % 2 ? 1 : -1) * 28); tankInst.setMatrixAt(i, _m4);
        _m4.makeRotationZ(a); _m4.setPosition((Ri + 52) * s, -(Ri + 52) * c, (i % 2 ? 1 : -1) * 116); panelInst.setMatrixAt(i, _m4);
        _m4.makeRotationZ(a); _m4.setPosition((Ri + 18) * s, -(Ri + 18) * c, 0); indBayInst.setMatrixAt(i, _m4);
      }
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TWO_PI;
        _m4.makeRotationZ(a); _m4.setPosition(Ri * Math.sin(a), -Ri * Math.cos(a), 0); innerLightInst.setMatrixAt(i, _m4);
      }
      tankInst.instanceMatrix.needsUpdate = true; panelInst.instanceMatrix.needsUpdate = true;
      indBayInst.instanceMatrix.needsUpdate = true; innerLightInst.instanceMatrix.needsUpdate = true;
      regMesh(tankInst, 0, outerGrp); regMesh(panelInst, 0, outerGrp);
      regMesh(indBayInst, 0, outerGrp); regMesh(innerLightInst, 0, outerGrp);
    }

    // 6 Slender Bronze-and-Glass Central Elevator Spires + 24 Full-Travel Lifts
    const spokeAngles = [];
    for (let k = 0; k < CFG.SPOKE_COUNT; k++) spokeAngles.push((CFG.SPOKE_OFFSET_DEG + k * (360 / CFG.SPOKE_COUNT)) * DEG);
    const nearSpokePlaza = (th, z) => {
      if (Math.abs(z) > 64) return false;
      for (const sa of spokeAngles) {
        if (Math.abs(Math.atan2(Math.sin(th - sa), Math.cos(th - sa))) < 64 / Rm) return true;
      }
      return false;
    };

    const LIFTS_PER_SPOKE = 4;
    const TOTAL_LIFTS = CFG.SPOKE_COUNT * LIFTS_PER_SPOKE;
    const liftOffsets = [[0, 12.5], [0, -12.5], [12.5, 0], [-12.5, 0]];
    const spokeCarBodyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(6.8, 22, 6.8), bronzeMat, TOTAL_LIFTS);
    const spokeCarGlowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(7.2, 14.5, 7.2), tramGlowMat, TOTAL_LIFTS);
    regMesh(spokeCarBodyInst, 0, outerGrp); regMesh(spokeCarGlowInst, 0, outerGrp);

    const addSpireStrut = (parent, p0, p1, rad, mat) => {
      const dir = new THREE.Vector3().subVectors(p1, p0), L = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, L, 5), mat);
      m.position.addVectors(p0, p1).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      regMesh(m, 0, parent);
    };

    for (let k = 0; k < CFG.SPOKE_COUNT; k++) {
      const th = spokeAngles[k];
      const spokeGrp = new THREE.Group();
      spokeGrp.userData.keep = true;
      spokeGrp.rotation.z = th;

      const rStart = CFG.R_HUB, rRoof = Rm - CFG.ARCH_H, rKeel = Rm + CFG.KEEL_D * 0.75;
      const extLen = rRoof - rStart, extMid = (rStart + rRoof) * 0.5;
      const intLen = rKeel - rRoof, intMid = (rRoof + rKeel) * 0.5;
      const fullLen = rKeel - rStart, fullMid = (rStart + rKeel) * 0.5;

      for (const sx of [-11, 11]) for (const sz of [-11, 11]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, extLen, 6), trussMat);
        col.position.set(sx, -extMid, sz); regMesh(col, 0, spokeGrp);
      }
      for (const [ox, oz] of liftOffsets) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.8, fullLen, 1.8), paleSteelMat);
        rail.position.set(ox, -fullMid, oz); regMesh(rail, 0, spokeGrp);
      }
      for (let rr = rStart + 130; rr < rRoof - 50; rr += 145) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(19, 1.8, 6, 8).rotateX(Math.PI * 0.5), trussMat);
        ring.position.set(0, -rr, 0); regMesh(ring, 0, spokeGrp);
      }

      // Roof Oculus Collar & Stay-Cables
      const oculusOuter = new THREE.Mesh(new THREE.TorusGeometry(31, 2.8, 8, 24).rotateX(Math.PI * 0.5), bronzeMat);
      oculusOuter.position.set(0, -rRoof, 0); regMesh(oculusOuter, 0, spokeGrp);
      const oculusInner = new THREE.Mesh(new THREE.TorusGeometry(19, 2.0, 8, 16).rotateX(Math.PI * 0.5), trussMat);
      oculusInner.position.set(0, -rRoof, 0); regMesh(oculusInner, 0, spokeGrp);
      for (let c = 0; c < 8; c++) {
        const a = (c / 8) * TWO_PI + Math.PI * 0.125, ca = Math.cos(a), sa = Math.sin(a);
        addSpireStrut(spokeGrp, new THREE.Vector3(ca * 18, -rRoof, sa * 18), new THREE.Vector3(ca * 32, -rRoof, sa * 32), 1.1, bronzeMat);
        addSpireStrut(spokeGrp, new THREE.Vector3(ca * 12, -(rRoof - 72), sa * 12), new THREE.Vector3(ca * 31, -rRoof, sa * 31), 0.75, paleSteelMat);
        addSpireStrut(spokeGrp, new THREE.Vector3(ca * 11, -(rRoof + 56), sa * 11), new THREE.Vector3(ca * 30, -rRoof, sa * 30), 0.7, bronzeMat);
      }

      // 380 m Slender Interior Glass Elevator Spire
      for (const sx of [-10.5, 10.5]) for (const sz of [-10.5, 10.5]) {
        const mCol = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, intLen, 8), bronzeMat);
        mCol.position.set(sx, -intMid, sz); mCol.castShadow = true; regMesh(mCol, 0, spokeGrp);
      }
      const spireGlass = new THREE.Mesh(new THREE.BoxGeometry(20.6, intLen, 20.6), archGlassMat);
      spireGlass.position.set(0, -intMid, 0); regMesh(spireGlass, 1, spokeGrp);

      const bayStep = 28;
      for (let h = 24; h < CFG.ARCH_H - 12; h += bayStep) {
        const ry = -(Rm - h);
        const frame = new THREE.Mesh(new THREE.TorusGeometry(14.8, 0.55, 6, 4).rotateX(Math.PI * 0.5).rotateY(Math.PI * 0.25), bronzeMat);
        frame.position.set(0, ry, 0); regMesh(frame, 0, spokeGrp);
        if (Math.round(h / bayStep) % 2 === 0 && h + bayStep < CFG.ARCH_H - 12) {
          const ry2 = -(Rm - (h + bayStep));
          addSpireStrut(spokeGrp, new THREE.Vector3(-10.5, ry, 10.5), new THREE.Vector3(10.5, ry2, 10.5), 0.38, paleSteelMat);
          addSpireStrut(spokeGrp, new THREE.Vector3(10.5, ry, -10.5), new THREE.Vector3(-10.5, ry2, -10.5), 0.38, paleSteelMat);
          addSpireStrut(spokeGrp, new THREE.Vector3(10.5, ry, 10.5), new THREE.Vector3(10.5, ry2, -10.5), 0.38, paleSteelMat);
          addSpireStrut(spokeGrp, new THREE.Vector3(-10.5, ry, -10.5), new THREE.Vector3(-10.5, ry2, 10.5), 0.38, paleSteelMat);
        }
      }

      // Mid-Height Sky-Transfer Observation Ring (190 m)
      const yObs = -(Rm - 190);
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(28, 25, 3.2, 28).translate(0, yObs, 0), travertineMat), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(28.2, 0.85, 8, 28).rotateX(Math.PI * 0.5).translate(0, yObs + 1.4, 0), bronzeMat), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(26.5, 0.75, 8, 28).rotateX(Math.PI * 0.5).translate(0, yObs + 9.8, 0), bronzeMat), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(24.5, 0.6, 6, 28).rotateX(Math.PI * 0.5).translate(0, yObs + 8.8, 0), lampGlowMat), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.CylinderGeometry(27.4, 27.4, 8.2, 28, 1, true).translate(0, yObs + 5.6, 0), archGlassMat), 1, spokeGrp);
      for (let b = 0; b < 4; b++) {
        const a = (b / 4) * TWO_PI + Math.PI * 0.25;
        addSpireStrut(spokeGrp, new THREE.Vector3(Math.cos(a) * 11, yObs - 22, Math.sin(a) * 11), new THREE.Vector3(Math.cos(a) * 26, yObs - 1, Math.sin(a) * 26), 1.1, bronzeMat);
      }

      // Grand Circular Ground Concourse & Sunken Keel Atrium
      const yGnd = -Rm;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(45, 47, 1.4, 36).translate(0, yGnd + 0.7, 0), travertineMat);
      plinth.receiveShadow = true; regMesh(plinth, 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.TorusGeometry(20.5, 0.55, 6, 32).rotateX(Math.PI * 0.5).translate(0, yGnd + 1.5, 0), bronzeMat), 0, spokeGrp);
      regMesh(new THREE.Mesh(new THREE.RingGeometry(11.5, 20.2, 32).rotateX(-Math.PI * 0.5).translate(0, yGnd + 1.48, 0), stationGlowMat), 1, spokeGrp);
      for (let g = 0; g < 4; g++) {
        const a = (g / 4) * TWO_PI, ca = Math.cos(a), sa = Math.sin(a);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 13), travertineMat);
        roof.position.set(ca * 27, yGnd + 11.5, sa * 27); roof.rotation.y = -a; roof.castShadow = true;
        const cGlass = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.3, 11.5), archGlassMat);
        cGlass.position.set(ca * 27, yGnd + 11.1, sa * 27); cGlass.rotation.y = -a;
        regMesh(roof, 0, spokeGrp); regMesh(cGlass, 1, spokeGrp);
        for (const lat of [-4.8, 4.8]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 10.6, 6), bronzeMat);
          col.position.set(ca * 33 - sa * lat, yGnd + 6.2, sa * 33 + ca * lat); regMesh(col, 0, spokeGrp);
        }
      }
      for (let l = 0; l < 12; l++) {
        const a = (l / 12) * TWO_PI + 0.13;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.8, 5), bronzeMat);
        post.position.set(Math.cos(a) * 41, yGnd + 3.6, Math.sin(a) * 41);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5), lampGlowMat);
        orb.position.set(Math.cos(a) * 41, yGnd + 6.2, Math.sin(a) * 41);
        regMesh(post, 0, spokeGrp); regMesh(orb, 0, spokeGrp);
      }

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(8, 8, 6), beaconRedMat);
      beacon.position.set(0, -(Rm + CFG.KEEL_D + 16), 0); regMesh(beacon, 0, spokeGrp);
      outerGrp.add(spokeGrp);
    }

    // ====================================================================
    // 2. INTERIOR DECK + MERIDIAN DRIVEABLE & LIGHT-TRAM BOULEVARD INFRASTRUCTURE!
    // ====================================================================
    const deckProfile = [
      [-CFG.TUBE_HALF, 49], [-290, 48], [-288, 28], [-258, 28], [-256, 11], [-CFG.DECK_HALF, 11],
      [-CFG.DECK_HALF + 3, 0],
      [-175, 0], [-125, 0], [-75, 0], [-36, 0], [-16, 0], [0, 0], [16, 0], [36, 0], [75, 0], [125, 0], [175, 0],
      [CFG.DECK_HALF - 3, 0], [CFG.DECK_HALF, 11], [256, 11], [258, 28], [288, 28], [290, 48], [CFG.TUBE_HALF, 49],
    ];
    const colA = new THREE.Color(), colB = new THREE.Color(), colPark = new THREE.Color(), colWalk = new THREE.Color();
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
        if (d0.type !== "reservoir") {
          const dSpine = Math.abs(latZ - spineZ(th));
          if (dSpine < SPINE_WALK_HALF) {
            colWalk.setHex(d0.type === "agri" ? 0xb5ab96 : 0xefe7da);
            out.lerp(colWalk, 0.92);
          } else if (dSpine < SIDEWALK_OUT && d0.type !== "capital") {
            colPark.setHex(d0.type === "foundry" ? 0x677a5c : 0x567b48);
            out.lerp(colPark, 0.85);
          }
        }
      }
    }, 180);
    const deckMesh = regMesh(new THREE.Mesh(deckGeo, deckMat), 0, innerGrp);
    deckMesh.receiveShadow = true;

    // --- MERIDIAN CORE DRIVEABLE & LIGHT-TRAM BOULEVARD RIBBONS (-22 deg .. +26 deg, ~1.84 km!) ---
    // Smooth dark basalt-granite driveable avenues + flush embedded green-sedum twin steel tramways + raised travertine curbs!
    {
      const thB0 = -22 * DEG, thB1 = 26 * DEG, segs = 96;
      // Elevated central travertine pedestrian promenade (+0.22 m)
      const promM = regMesh(new THREE.Mesh(makeSpineRibbon(thB0, thB1, segs, -SPINE_WALK_HALF, SPINE_WALK_HALF, 0.22, 16), promenadeMat), 0, innerGrp);
      promM.receiveShadow = true;

      for (const side of [-1, 1]) {
        const zT0 = side * SPINE_WALK_HALF, zT1 = side * ROAD_IN;
        const zR0 = side * ROAD_IN, zR1 = side * ROAD_OUT;
        const zS0 = side * ROAD_OUT, zS1 = side * SIDEWALK_OUT;
        const loT = Math.min(zT0, zT1), hiT = Math.max(zT0, zT1);
        const loR = Math.min(zR0, zR1), hiR = Math.max(zR0, zR1);
        const loS = Math.min(zS0, zS1), hiS = Math.max(zS0, zS1);

        // Flush Embedded Light-Electric Tramway (twin gleaming steel rails in sedum & stone!)
        const tramM = regMesh(new THREE.Mesh(makeSpineRibbon(thB0, thB1, segs, loT, hiT, 0.08, 6), tramBedMat), 0, innerGrp);
        tramM.receiveShadow = true;

        // Smooth Dark Basalt-Granite Driveable Electric Avenue (two-way + lane markings)
        const roadM = regMesh(new THREE.Mesh(makeSpineRibbon(thB0, thB1, segs, loR, hiR, 0.06, 22), roadMat), 0, innerGrp);
        roadM.receiveShadow = true;

        // Wide Elevated Building-Front Sidewalk (+0.22 m, fronts the colonnade shopfronts!)
        const walkM = regMesh(new THREE.Mesh(makeSpineRibbon(thB0, thB1, segs, loS, hiS, 0.22, 14), travertineMat), 0, innerGrp);
        walkM.receiveShadow = true;

        // Crisp chamfered stone curb strips separating Promenade / Tramway / Driveable Road / Sidewalk
        for (const zCurb of [side * (SPINE_WALK_HALF - 0.3), side * (ROAD_OUT + 0.3)]) {
          const curb = regMesh(new THREE.Mesh(makeSpineRibbon(thB0, thB1, segs, zCurb - 0.35, zCurb + 0.35, 0.30, 8), travertineMat), 0, innerGrp);
          curb.receiveShadow = true;
        }
      }
    }

    // Deep Reservoir & Forest Reserve (District 4 at 180 deg) + Walkable Curved Causeway
    {
      const lakeVerts = [], lakeIdx = [], causeVerts = [], causeIdx = [];
      const segs = 40, th0 = 157 * DEG, th1 = 203 * DEG;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, th = th0 + (th1 - th0) * u;
        const hw = Math.sin(u * Math.PI) * 195, s = Math.sin(th), c = Math.cos(th), r = Rm - 0.35;
        lakeVerts.push(r * s, -r * c, -Math.max(4, hw), r * s, -r * c, Math.max(4, hw));
        const sz = spineZ(th), rc = Rm - 2.4;
        causeVerts.push(rc * s, -rc * c, sz - 11, rc * s, -rc * c, sz + 11);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
        lakeIdx.push(a, d, e, a, e, b); causeIdx.push(a, b, e, a, e, d);
      }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute("position", new THREE.Float32BufferAttribute(lakeVerts, 3));
      lg.setIndex(lakeIdx); lg.computeVertexNormals(); regMesh(new THREE.Mesh(lg, waterMat), 1, innerGrp);
      const cg = new THREE.BufferGeometry();
      cg.setAttribute("position", new THREE.Float32BufferAttribute(causeVerts, 3));
      cg.setIndex(causeIdx); cg.computeVertexNormals();
      const causeMesh = regMesh(new THREE.Mesh(cg, travertineMat), 0, innerGrp); causeMesh.receiveShadow = true;
    }

    // ====================================================================
    // 3. NEAR-FINAL BESPOKE ARCHITECTURAL & STREETSCAPE GEOMETRIES
    // ====================================================================
    const cleanGeo = (g) => {
      const ng = g.index ? g.toNonIndexed() : g;
      if (!ng.attributes.normal) ng.computeVertexNormals();
      if (!ng.attributes.uv) ng.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(ng.attributes.position.count * 2), 2));
      return ng;
    };
    const boxPart = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return cleanGeo(g); };
    const cylPart = (rt, rb, h, segs, x, y, z, rx = 0, rz = 0) => {
      const g = new THREE.CylinderGeometry(rt, rb, h, segs);
      if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return cleanGeo(g);
    };

    // --- Hero Tower A: Cantilevered Glass & Travertine Singapore-Garden Tower ---
    const heroTowerStoneGeo = (() => {
      const list = [];
      for (const sx of [-0.46, -0.15, 0.15, 0.46]) for (const sz of [-0.46, 0.46]) list.push(boxPart(0.06, 0.12, 0.06, sx, 0.06, sz));
      for (const sz of [-0.15, 0.15]) for (const sx of [-0.46, 0.46]) list.push(boxPart(0.06, 0.12, 0.06, sx, 0.06, sz));
      const floors = 12;
      for (let i = 1; i <= floors; i++) {
        const y = 0.12 + ((i - 1) / floors) * 0.82;
        const w = i <= 4 ? 1.05 : i <= 8 ? 0.86 : 0.66;
        list.push(boxPart(w, 0.017, w, 0, y, 0));
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        list.push(boxPart(0.08, 0.38, 0.08, sx * 0.46, 0.31, sz * 0.46));
        list.push(boxPart(0.065, 0.32, 0.065, sx * 0.38, 0.66, sz * 0.38));
      }
      // Sculpted overhanging roof crown pergola
      list.push(boxPart(0.68, 0.022, 0.05, 0, 0.99, -0.26));
      list.push(boxPart(0.68, 0.022, 0.05, 0, 0.99, 0.26));
      list.push(boxPart(0.05, 0.022, 0.62, -0.28, 0.99, 0));
      list.push(boxPart(0.05, 0.022, 0.62, 0.28, 0.99, 0));
      for (const sx of [-0.28, 0.28]) for (const sz of [-0.26, 0.26]) list.push(boxPart(0.036, 0.07, 0.036, sx, 0.955, sz));
      return mergeGeometries(list);
    })();

    const heroTowerGlassGeo = mergeGeometries([
      boxPart(0.92, 0.30, 0.92, 0, 0.27, 0),
      boxPart(0.74, 0.30, 0.74, 0, 0.58, 0),
      boxPart(0.56, 0.21, 0.56, 0, 0.84, 0),
    ]);
    const heroTowerShopGeo = boxPart(0.82, 0.12, 0.82, 0, 0.06, 0);

    // --- Hero Tower B (NEW!): Sculptural Curved-Oval Glass & Travertine Sail Tower (breaks the 90 deg grid!) ---
    const heroOvalStoneGeo = (() => {
      const list = [];
      // 10 sweeping elliptical travertine floorplate rings stepping gently upward!
      for (let i = 0; i < 10; i++) {
        const y = 0.11 + i * 0.086;
        const rad = i < 4 ? 0.52 : i < 7 ? 0.44 : 0.36;
        list.push(cylPart(rad, rad * 1.02, 0.018, 20, 0, y, 0));
      }
      // 6 vertical bronze-stone structural spine fins around the oval perimeter
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TWO_PI;
        list.push(cylPart(0.03, 0.04, 0.84, 6, Math.cos(a) * 0.43, 0.48, Math.sin(a) * 0.43));
      }
      // Crown ring halo
      list.push(cylPart(0.38, 0.38, 0.025, 20, 0, 0.98, 0));
      return mergeGeometries(list);
    })();
    const heroOvalGlassGeo = mergeGeometries([
      cylPart(0.46, 0.47, 0.36, 20, 0, 0.29, 0),
      cylPart(0.39, 0.40, 0.28, 20, 0, 0.61, 0),
      cylPart(0.31, 0.32, 0.22, 20, 0, 0.86, 0),
    ]);
    const heroOvalShopGeo = cylPart(0.42, 0.43, 0.11, 20, 0, 0.055, 0);

    // --- Hero Block C: Colonnaded Courtyard Shopfront Block (Warm Retail Vitrines + Bronze Awnings + All 4 Sides Open!) ---
    const heroBlockStoneGeo = (() => {
      const list = [];
      for (const sx of [-0.46, -0.23, 0, 0.23, 0.46]) for (const sz of [-0.45, 0.45]) list.push(boxPart(0.05, 0.17, 0.05, sx, 0.085, sz));
      for (const sz of [-0.15, 0.15]) for (const sx of [-0.46, 0.46]) list.push(boxPart(0.05, 0.17, 0.05, sx, 0.085, sz));
      for (let i = 1; i <= 7; i++) {
        const y = 0.17 + ((i - 1) / 7) * 0.77;
        const w = i <= 4 ? 1.04 : 0.92;
        list.push(boxPart(w, 0.024, w, 0, y, 0));
      }
      for (const sx of [-0.46, 0.46]) for (const sz of [-0.44, 0.44]) list.push(boxPart(0.085, 0.78, 0.11, sx, 0.56, sz));
      // Rooftop pergola frame
      list.push(boxPart(0.92, 0.036, 0.045, 0, 0.97, -0.42));
      list.push(boxPart(0.92, 0.036, 0.045, 0, 0.97, 0.42));
      return mergeGeometries(list);
    })();
    const heroBlockGlassGeo = mergeGeometries([
      boxPart(0.88, 0.43, 0.86, 0, 0.39, 0),
      boxPart(0.80, 0.34, 0.78, 0, 0.77, 0),
    ]);
    const heroBlockShopGeo = boxPart(0.84, 0.17, 0.78, 0, 0.085, 0);

    // --- Organic Multi-Branch Mediterranean Shade Tree + Columnar Cypress (textured leaves & furrowed bark!) ---
    const { treeCanopyGeo, treeTrunkGeo } = (() => {
      const canopies = [], trunks = [];
      trunks.push(cylPart(0.32, 0.62, 5.2, 6, 0, 2.6, 0));
      trunks.push(cylPart(0.16, 0.28, 3.2, 5, 0.9, 5.6, 0.5, 0.35, -0.48));
      trunks.push(cylPart(0.15, 0.26, 3.0, 5, -0.85, 5.5, 0.4, 0.28, 0.46));
      trunks.push(cylPart(0.14, 0.24, 2.8, 5, 0.1, 5.7, -0.9, -0.48, -0.1));
      const blobs = [
        [0.0, 8.7, 0.0, 3.0, 1.4, 3.0], [2.2, 7.6, 1.2, 2.3, 1.2, 2.2], [-2.2, 7.8, 0.9, 2.3, 1.2, 2.4],
        [0.4, 7.5, -2.1, 2.4, 1.25, 2.1], [1.7, 9.2, -1.1, 1.9, 1.1, 1.9], [-1.6, 9.1, -1.3, 2.0, 1.05, 1.8],
        [0.2, 10.0, 0.4, 2.1, 1.05, 2.0], [2.9, 6.7, -0.4, 1.7, 0.95, 1.7], [-2.8, 6.8, -0.5, 1.8, 0.95, 1.6],
        [-0.5, 7.0, 2.4, 1.9, 1.0, 1.8], [1.1, 8.4, 2.0, 1.6, 0.9, 1.7], [-1.3, 6.9, -1.9, 1.7, 0.95, 1.6],
      ];
      for (const [bx, by, bz, sx, sy, sz] of blobs) {
        const g = new THREE.DodecahedronGeometry(1, 1); g.scale(sx, sy, sz); g.translate(bx, by, bz); canopies.push(cleanGeo(g));
      }
      return { treeCanopyGeo: mergeGeometries(canopies), treeTrunkGeo: mergeGeometries(trunks) };
    })();

    const cypressGeo = mergeGeometries([
      cylPart(0.15, 0.25, 2.4, 5, 0, 1.2, 0),
      cylPart(0.9, 1.5, 4.6, 7, 0, 4.4, 0),
      cylPart(0.45, 1.0, 4.2, 7, 0, 8.4, 0),
      cylPart(0.05, 0.5, 2.6, 6, 0, 11.4, 0),
    ]);

    const shrubGeo = mergeGeometries([
      cleanGeo(new THREE.DodecahedronGeometry(1.1, 1).scale(1.3, 0.65, 1.1).translate(0, 0.6, 0)),
      cleanGeo(new THREE.DodecahedronGeometry(0.85, 1).scale(1.1, 0.7, 1.0).translate(1.1, 0.5, 0.4)),
      cleanGeo(new THREE.DodecahedronGeometry(0.8, 1).scale(1.0, 0.65, 1.1).translate(-1.0, 0.48, -0.3)),
    ]);

    // --- Curved Bronze Streetlamp + Sleek Light-Tram Shelter + Outdoor Cafe Set + Articulated Pedestrian ---
    const lampPoleGeo = mergeGeometries([
      cylPart(0.16, 0.24, 0.5, 6, 0, 0.25, 0),
      cylPart(0.08, 0.13, 5.2, 6, 0, 2.8, 0),
      cylPart(0.06, 0.08, 1.5, 5, 0.55, 5.6, 0, 0, -1.05),
      boxPart(0.55, 0.14, 0.35, 1.15, 5.85, 0),
    ]);

    const shadeCanopyGeo = mergeGeometries([
      cylPart(0.18, 0.22, 5.2, 6, -11, 2.6, -4.2), cylPart(0.18, 0.22, 5.2, 6, 11, 2.6, -4.2),
      cylPart(0.18, 0.22, 5.2, 6, -11, 2.6, 4.2), cylPart(0.18, 0.22, 5.2, 6, 11, 2.6, 4.2),
      boxPart(24, 0.38, 0.45, 0, 5.25, -4.4), boxPart(24, 0.38, 0.45, 0, 5.25, 4.4),
      ...Array.from({ length: 13 }, (_, k) => boxPart(0.55, 0.22, 9.4, -11.4 + k * 1.9, 5.48, 0)),
    ]);

    // Cantilevered Light-Electric Tram Stop Shelter (bronze columns + curved canopy + boarding platform + bench!)
    const tramShelterFrameGeo = mergeGeometries([
      boxPart(22, 0.32, 3.6, 0, 0.16, 0),            // raised travertine boarding platform
      cylPart(0.15, 0.18, 3.8, 6, -7.5, 2.1, -1.2),  // rear bronze columns
      cylPart(0.15, 0.18, 3.8, 6, 0, 2.1, -1.2),
      cylPart(0.15, 0.18, 3.8, 6, 7.5, 2.1, -1.2),
      boxPart(20, 0.22, 0.35, 0, 4.0, -1.2),         // longitudinal header beam
      boxPart(18, 0.20, 0.28, 0, 4.05, 1.4),         // cantilevered front fascia
      boxPart(0.24, 0.18, 3.4, -7.5, 4.02, 0.2),     // cross ribs
      boxPart(0.24, 0.18, 3.4, 0, 4.02, 0.2),
      boxPart(0.24, 0.18, 3.4, 7.5, 4.02, 0.2),
      boxPart(4.8, 0.45, 0.7, -3.5, 0.65, -0.7),     // waiting bench 1
      boxPart(4.8, 0.45, 0.7, 3.5, 0.65, -0.7),      // waiting bench 2
    ]);
    const tramShelterGlassGeo = mergeGeometries([
      boxPart(19.6, 0.12, 3.2, 0, 4.16, 0.2),        // overhead tinted skylight canopy
      boxPart(16.5, 2.8, 0.10, 0, 2.1, -1.25),       // rear wind screen
    ]);

    // Outdoor Cafe Table + 3 Chairs + Pedestal
    const cafeSetGeo = mergeGeometries([
      cylPart(0.55, 0.55, 0.08, 10, 0, 0.76, 0),
      cylPart(0.06, 0.09, 0.74, 6, 0, 0.37, 0),
      cylPart(0.32, 0.35, 0.06, 8, 0, 0.03, 0),
      boxPart(0.45, 0.46, 0.45, 0.85, 0.23, 0), boxPart(0.08, 0.45, 0.45, 1.05, 0.65, 0),
      boxPart(0.45, 0.46, 0.45, -0.85, 0.23, 0), boxPart(0.08, 0.45, 0.45, -1.05, 0.65, 0),
      boxPart(0.45, 0.46, 0.45, 0, 0.23, 0.85), boxPart(0.45, 0.45, 0.08, 0, 0.65, 1.05),
    ]);

    // Articulated Multi-Part Pedestrian Silhouette (legs, torso, arms, head — looks human at 1.62 m!)
    const pedLegsGeo = mergeGeometries([
      cylPart(0.085, 0.075, 0.80, 5, -0.09, 0.40, 0.04, 0.12, 0),
      cylPart(0.085, 0.075, 0.80, 5, 0.09, 0.40, -0.04, -0.12, 0),
    ]);
    const pedTorsoGeo = mergeGeometries([
      boxPart(0.38, 0.56, 0.22, 0, 1.08, 0),
      cylPart(0.06, 0.055, 0.52, 5, -0.24, 1.06, 0, 0.1, 0.08),
      cylPart(0.06, 0.055, 0.52, 5, 0.24, 1.06, 0, -0.1, -0.08),
    ]);
    const pedHeadGeo = cleanGeo(new THREE.SphereGeometry(0.125, 7, 6).translate(0, 1.50, 0));

    // ====================================================================
    // 4. MERIDIAN CORE UPGRADED HERO LANDMARKS (Water Pavilion & Keel Station)
    // ====================================================================
    // 4a. UPGRADED MERIDIAN REFLECTING WATER PAVILION (th = +0.024, ~52 m ahead of spawn!)
    {
      const pavTh = 0.024, pavZ = spineZ(pavTh);
      const pavGrp = new THREE.Group();
      pavGrp.userData.keep = true;
      makeRingMatrix(pavTh, pavZ, 0.22, 1, 1, 1, 0, _m4);
      pavGrp.matrixAutoUpdate = false; pavGrp.matrix.copy(_m4);

      // Stepped circular travertine amphitheater rim + warm bronze submerged edge glow
      const rimStep1 = new THREE.Mesh(new THREE.RingGeometry(15.2, 17.5, 40).rotateX(-Math.PI * 0.5).translate(0, 0.65, 0), travertineMat);
      const rimStep2 = new THREE.Mesh(new THREE.RingGeometry(17.5, 19.6, 40).rotateX(-Math.PI * 0.5).translate(0, 0.34, 0), travertineMat);
      const rimWall = new THREE.Mesh(new THREE.CylinderGeometry(19.6, 19.8, 0.35, 40, 1, true).translate(0, 0.175, 0), travertineMat);
      const rimInWall = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.2, 0.65, 40, 1, true).translate(0, 0.325, 0), travertineMat);
      const poolDisc = new THREE.Mesh(new THREE.CircleGeometry(15.4, 40).rotateX(-Math.PI * 0.5).translate(0, 0.38, 0), waterMat);
      const waterGlow = new THREE.Mesh(new THREE.TorusGeometry(15.1, 0.14, 6, 40).rotateX(Math.PI * 0.5).translate(0, 0.42, 0), lampGlowMat);

      // Central travertine garden island + specimen tree + ring of ornamental shrubs
      const island = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.4, 0.80, 28).translate(0, 0.40, 0), travertineMat);
      const islandGrass = new THREE.Mesh(new THREE.CircleGeometry(6.8, 28).rotateX(-Math.PI * 0.5).translate(0, 0.82, 0), heroGreenMat);
      const heroTreeC = new THREE.Mesh(treeCanopyGeo, heroGreenMat);
      heroTreeC.position.set(0, 0.8, 0); heroTreeC.scale.setScalar(1.38); heroTreeC.castShadow = true;
      const heroTreeT = new THREE.Mesh(treeTrunkGeo, barkMat);
      heroTreeT.position.set(0, 0.8, 0); heroTreeT.scale.setScalar(1.38);
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * TWO_PI + 0.5;
        const sh = new THREE.Mesh(shrubGeo, heroGreenMat);
        sh.position.set(Math.cos(a) * 4.8, 0.78, Math.sin(a) * 4.8);
        sh.rotation.y = a; regMesh(sh, 0, pavGrp);
      }

      // Dual warm oak footbridges WITH glass balustrades & bronze handrails!
      for (const sgn of [-1, 1]) {
        const br = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.32, 3.8).translate(sgn * 12.2, 0.74, 0), oakTimberMat);
        regMesh(br, 0, pavGrp);
        for (const rZ of [-1.85, 1.85]) {
          const railGlass = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.0, 0.08).translate(sgn * 12.2, 1.38, rZ), archGlassMat);
          const railTop = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.10, 0.14).translate(sgn * 12.2, 1.90, rZ), bronzeMat);
          regMesh(railGlass, 1, pavGrp); regMesh(railTop, 0, pavGrp);
        }
      }

      // Floating bronze-and-glass oculus canopy + warm rim glow + 6 slender angled columns
      const oculus = new THREE.Mesh(new THREE.TorusGeometry(11.6, 0.52, 8, 40).rotateX(Math.PI * 0.5).translate(0, 10.6, 0), bronzeMat);
      const oculusGlow = new THREE.Mesh(new THREE.TorusGeometry(11.1, 0.18, 6, 40).rotateX(Math.PI * 0.5).translate(0, 10.35, 0), lampGlowMat);
      const oculusGlass = new THREE.Mesh(new THREE.RingGeometry(7.6, 11.5, 40).rotateX(-Math.PI * 0.5).translate(0, 10.6, 0), archGlassMat);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TWO_PI + 0.25;
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 10.4, 6), bronzeMat);
        pier.position.set(Math.cos(a) * 11.2, 5.3, Math.sin(a) * 11.2); regMesh(pier, 0, pavGrp);
      }
      for (const m of [rimStep1, rimStep2, rimWall, rimInWall, island, islandGrass, heroTreeC, heroTreeT, oculus, oculusGlow, waterGlow]) {
        m.receiveShadow = true; regMesh(m, 0, pavGrp);
      }
      regMesh(poolDisc, 1, pavGrp); regMesh(oculusGlass, 1, pavGrp);
      innerGrp.add(pavGrp);
    }

    // 4b. MERIDIAN GRAND KEEL-TRANSIT SUBWAY STATION (th = +0.062, arched bronze ribs + descending glass escalators!)
    {
      const stTh = 0.062, stZ = spineZ(stTh);
      const stGrp = new THREE.Group();
      stGrp.userData.keep = true;
      makeRingMatrix(stTh, stZ, 0.22, 1, 1, 1, 0, _m4);
      stGrp.matrixAutoUpdate = false; stGrp.matrix.copy(_m4);

      const plinthL = new THREE.Mesh(new THREE.BoxGeometry(56, 1.3, 2.0).translate(0, 0.65, -10.2), travertineMat);
      const plinthR = new THREE.Mesh(new THREE.BoxGeometry(56, 1.3, 2.0).translate(0, 0.65, 10.2), travertineMat);
      const well = new THREE.Mesh(new THREE.BoxGeometry(52, 0.3, 18.2).translate(0, 0.15, 0), stationGlowMat);
      // Twin descending brushed-bronze escalator runs visible inside the skylight!
      for (const ez of [-3.4, 3.4]) {
        const esc = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 2.4), bronzeMat);
        esc.position.set(-6, 0.8, ez); esc.rotation.z = -0.22; regMesh(esc, 0, stGrp);
      }
      for (let i = 0; i < 8; i++) {
        const x = -24.5 + i * 7;
        const rib = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.30, 6, 22, Math.PI).rotateY(Math.PI * 0.5).translate(x, 1.2, 0), bronzeMat);
        regMesh(rib, 0, stGrp);
      }
      const canopyGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(10.1, 10.1, 50, 18, 1, true, 0, Math.PI).rotateZ(Math.PI * 0.5).translate(0, 1.2, 0),
        archGlassMat
      );
      regMesh(plinthL, 0, stGrp); regMesh(plinthR, 0, stGrp);
      regMesh(well, 1, stGrp); regMesh(canopyGlass, 1, stGrp);
      innerGrp.add(stGrp);
    }

    // ====================================================================
    // 5. DISTRICT POPULATION (Near-Final Meridian Core + Clean Districts 1-7)
    // ====================================================================
    const heroTowers = [];
    const heroOvals = [];       // NEW: sculptural curved oval towers!
    const heroBlocks = [];
    const heroSkybridges = [];
    const tramShelters = [];    // NEW: 4 cantilevered Light-Electric Tram Stops!
    const routeTotems = [];     // NEW: slim backlit transit & wayfinding totems!
    const cafeSets = [];        // NEW: outdoor tables & chairs along colonnades & plazas!
    const bollards = [];        // NEW: sleek bronze promenade edge bollards!
    const crosswalks = [];      // NEW: pedestrian crosswalk stripes across the driveable road!
    const shrubs = [];          // NEW: lush planter shrubbery!
    const cypresses = [];       // NEW: tall columnar Mediterranean cypress trees!
    const plazaPlanters = [];
    const plazaBenches = [];
    const shadeCanopies = [];
    const pedestrians = [];

    const arcologies = [];
    const indBlds = [];
    const crowns = [];
    const greenRoofs = [];
    const glassVaults = [];
    const pools = [];
    const windows = [];
    const trees = [];
    const indProps = [];
    const lamps = [];

    const palStone = [0xf2ece2, 0xebe3d5, 0xe3dbcc, 0xe8e3da, 0xdfd8cc, 0xf0e7d9];
    const palWall  = [0xe8e1d5, 0xded6c8, 0xd8d8d6, 0xebe3d6];
    const palInd   = [0x8b939a, 0x9b9286, 0x76828b, 0x9e7458, 0x7d8a86];
    const palTree  = [0x588248, 0x678f50, 0x4c7342, 0x739958, 0x5d854b];
    const palTops  = [0xd6cfc2, 0x4b6478, 0x8f5b48, 0x526b5c, 0xc49c68, 0x3b4452, 0x9c8e7c, 0x734a54];
    const palPants = [0x2a313b, 0x3f464e, 0x4c443c, 0x2f3b46];
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];

    const pushArcology = (th, z, sx, sy, sz, yaw, col, opts = {}) => {
      const baseH = deckElev(z, opts.distType || "capital") + (opts.elevOff || 0);
      const list = opts.ind ? indBlds : arcologies;
      if (!opts.ind && sy >= 58) {
        const h1 = sy * 0.44, h2 = sy * 0.36, h3 = sy - h1 - h2;
        list.push({ th, z, h: baseH + h1 * 0.5, sx, sy: h1, sz, yaw, col });
        greenRoofs.push({ th, z, h: baseH + h1 + 0.8, sx: sx * 0.96, sy: 1.4, sz: sz * 0.96, yaw, col: pick(palTree) });
        const sx2 = sx * 0.78, sz2 = sz * 0.78;
        list.push({ th, z, h: baseH + h1 + h2 * 0.5, sx: sx2, sy: h2, sz: sz2, yaw, col });
        greenRoofs.push({ th, z, h: baseH + h1 + h2 + 0.8, sx: sx2 * 0.95, sy: 1.3, sz: sz2 * 0.95, yaw, col: pick(palTree) });
        const sx3 = sx * 0.56, sz3 = sz * 0.56;
        list.push({ th, z, h: baseH + h1 + h2 + h3 * 0.5, sx: sx3, sy: h3, sz: sz3, yaw, col });
        crowns.push({ th, z, h: baseH + sy + 1.8, sx: sx3 * 0.82, sy: 3.4, sz: sz3 * 0.82, yaw, col: 0xd8d0c2 });
        if (opts.lit !== false) {
          windows.push({ th, z, h: baseH + h1 * 0.5, sx: sx + 0.5, sy: h1 * 0.85, sz: sz + 0.5, yaw });
          windows.push({ th, z, h: baseH + h1 + h2 * 0.5, sx: sx2 + 0.5, sy: h2 * 0.85, sz: sz2 + 0.5, yaw });
        }
      } else {
        list.push({ th, z, h: baseH + sy * 0.5, sx, sy, sz, yaw, col });
        if (sy >= 16) {
          crowns.push({ th, z, h: baseH + sy + 1.5, sx: sx * 0.86, sy: 2.8, sz: sz * 0.86, yaw, col: opts.ind ? 0x676f77 : 0xd5cdc0 });
          if (!opts.ind && rand() < 0.78) greenRoofs.push({ th, z, h: baseH + sy + 0.7, sx: sx * 0.92, sy: 1.2, sz: sz * 0.92, yaw, col: pick(palTree) });
        }
        if (opts.lit !== false && sy >= 14) windows.push({ th, z, h: baseH + sy * 0.52, sx: sx + 0.5, sy: sy * 0.82, sz: sz + 0.5, yaw });
      }
    };

    const addTerraceHabitations = (thMin, thSpan, segs, maxH, heroStyle = false) => {
      const dTh = thSpan / segs;
      for (let i = 0; i < segs; i++) {
        const th = thMin + (i + 0.5) * dTh;
        const arcLen = Math.max(36, Rm * dTh * 0.82);
        for (const side of [-1, 1]) {
          if (heroStyle) {
            const h1 = 30 + rand() * (maxH * 0.45);
            heroBlocks.push({ th, z: side * 242, h: deckElev(242), sx: arcLen * 0.88, sy: h1, sz: 28, yaw: 0, col: pick(palWall) });
            greenRoofs.push({ th, z: side * 242, h: deckElev(242) + h1 * 0.95, sx: arcLen * 0.78, sy: 1.5, sz: 22, yaw: 0, col: pick(palTree) });
            windows.push({ th, z: side * 242, h: deckElev(242) + h1 * 0.52, sx: arcLen * 0.78, sy: h1 * 0.74, sz: 24.5, yaw: 0 });
            const h2 = 42 + rand() * (maxH * 0.58);
            heroBlocks.push({ th, z: side * 274, h: deckElev(274), sx: arcLen * 0.94, sy: h2, sz: 28, yaw: 0, col: pick(palWall) });
            greenRoofs.push({ th, z: side * 274, h: deckElev(274) + h2 * 0.95, sx: arcLen * 0.84, sy: 1.5, sz: 22, yaw: 0, col: pick(palTree) });
            windows.push({ th, z: side * 274, h: deckElev(274) + h2 * 0.52, sx: arcLen * 0.82, sy: h2 * 0.74, sz: 24.5, yaw: 0 });
          } else {
            pushArcology(th, side * 242, arcLen * 0.92, 24 + rand() * (maxH * 0.45), 26, 0, pick(palWall));
            pushArcology(th, side * 274, arcLen, 34 + rand() * (maxH * 0.65), 28, 0, pick(palWall));
            pushArcology(th, side * 304, arcLen * 0.88, 26 + rand() * (maxH * 0.50), 22, 0, pick(palWall));
          }
        }
      }
    };

    const stationAngles = [];
    for (let d = 0; d < N_DIST; d++) {
      const dist = CFG.DISTRICTS[d];
      const thC = d * (360 / N_DIST) * DEG;
      const thMin = thC - 21.8 * DEG, thMax = thC + 21.8 * DEG, thSpan = thMax - thMin;

      if (dist.type !== "reservoir" && dist.type !== "capital") {
        const sz = spineZ(thC);
        stationAngles.push({ th: thC, z: sz });
        glassVaults.push({ th: thC, z: sz, h: 7.5, sx: 68, sy: 15, sz: 22, yaw: 0 });
        crowns.push({ th: thC, z: sz, h: 0.9, sx: 72, sy: 1.8, sz: 26, yaw: 0, col: 0xd8d0c2 });
      }

      const nLamps = (dist.type === "capital") ? 42 : (dist.type === "residential" || dist.type === "archive" || dist.type === "westgate") ? 20 : 10;
      for (let l = 0; l < nLamps; l++) {
        const lTh = thMin + thSpan * ((l + 0.5) / nLamps);
        if (dist.type === "capital" && (Math.abs(lTh - 0.024) < 0.011 || Math.abs(lTh - 0.062) < 0.015)) continue;
        const sz = spineZ(lTh);
        const off = dist.type === "reservoir" ? 10 : dist.type === "capital" ? SPINE_WALK_HALF - 1.2 : SPINE_WALK_HALF + 1.5;
        if (!nearSpokePlaza(lTh, sz + off)) lamps.push({ th: lTh, z: sz + off, yaw: Math.PI * 0.5, pool: dist.type === "capital" });
        if (!nearSpokePlaza(lTh, sz - off)) lamps.push({ th: lTh, z: sz - off, yaw: -Math.PI * 0.5, pool: dist.type === "capital" });
        // Outer building-front sidewalk lamps in Meridian Core!
        if (dist.type === "capital" && l % 2 === 0) {
          lamps.push({ th: lTh, z: sz + ROAD_OUT + 1.4, yaw: -Math.PI * 0.5, pool: true });
          lamps.push({ th: lTh, z: sz - (ROAD_OUT + 1.4), yaw: Math.PI * 0.5, pool: true });
        }
      }

      if (dist.type === "capital") {
        // ============================================================
        // DISTRICT 0: MERIDIAN CORE — NEAR-FINAL SHOWCASE PASS!
        // ============================================================
        addTerraceHabitations(thMin, thSpan, 18, 78, true);

        // 4 Paired Cantilevered Light-Electric Tram Stops + Backlit Route Totems along Meridian Boulevard!
        for (const tTh of [-0.14, -0.028, 0.095, 0.22]) {
          const sz = spineZ(tTh);
          const slope = -Math.atan(spineSlope(tTh));
          for (const side of [-1, 1]) {
            tramShelters.push({ th: tTh, z: sz + side * (SPINE_WALK_HALF - 1.8), h: 0.22, yaw: slope + (side > 0 ? 0 : Math.PI) });
            routeTotems.push({ th: tTh + 0.0055, z: sz + side * (SPINE_WALK_HALF - 1.2), h: 0.22, yaw: slope });
          }
          // Crisp zebra pedestrian crosswalk stripes across BOTH driveable roadways at each tram stop!
          for (const side of [-1, 1]) {
            for (let zc = ROAD_IN + 1.4; zc <= ROAD_OUT - 1.4; zc += 1.8) {
              crosswalks.push({ th: tTh + 0.008, z: sz + side * zc, h: 0.10, sx: 4.2, sy: 0.05, sz: 0.85, yaw: slope, col: 0xebe3d5 });
            }
          }
        }

        // Promenade Stone Planters, Lush Shrubbery, Shade Trees, Columnar Cypresses, Benches, Cafes & Bollards!
        for (let i = 0; i < 42; i++) {
          const pTh = thMin + thSpan * ((i + 0.5) / 42);
          if (Math.abs(pTh - 0.024) < 0.012 || Math.abs(pTh - 0.062) < 0.016) continue;
          const sz = spineZ(pTh);
          const slope = -Math.atan(spineSlope(pTh));
          for (const side of [-1, 1]) {
            // Sleek promenade edge bollards protecting pedestrians from the flush tramway!
            bollards.push({ th: pTh, z: sz + side * (SPINE_WALK_HALF - 0.6), h: 0.22, yaw: 0 });
            bollards.push({ th: pTh + 0.004, z: sz + side * (ROAD_OUT + 0.7), h: 0.22, yaw: 0 });

            // Stepped travertine planter + lush ornamental shrubs + shade tree / cypress on the wide outer sidewalk!
            const pzOut = sz + side * (ROAD_OUT + 4.4);
            plazaPlanters.push({ th: pTh, z: pzOut, h: 0.62, sx: 14, sy: 0.80, sz: 3.4, yaw: slope, col: 0xe6dfd2 });
            shrubs.push({ th: pTh - 0.0018, z: pzOut, h: 0.95, s: 0.85 + rand() * 0.35, col: pick(palTree) });
            shrubs.push({ th: pTh + 0.0018, z: pzOut, h: 0.95, s: 0.80 + rand() * 0.35, col: pick(palTree) });
            if (i % 2 === 0) {
              trees.push({ th: pTh, z: pzOut, h: 0.92, s: 0.92 + rand() * 0.38, col: pick(palTree) });
            } else {
              cypresses.push({ th: pTh, z: pzOut, h: 0.92, s: 0.88 + rand() * 0.32, col: pick(palTree) });
            }

            // Outdoor Cafe Tables & Chairs tucked along the sunny sidewalk & colonnade front!
            if (i % 2 === 1 && Math.abs(pTh) < 0.16) {
              cafeSets.push({ th: pTh, z: sz + side * (ROAD_OUT + 9.2), h: 0.22, yaw: slope + rand() * 0.5 });
              cafeSets.push({ th: pTh + 0.0022, z: sz + side * (ROAD_OUT + 9.2), h: 0.22, yaw: slope + rand() * 0.5 });
            }

            // Central Promenade benches & ornamental planter beds (keeping center walk open around spawn)
            if (Math.abs(pTh) > 0.008 && i % 2 === 0) {
              const pzIn = sz + side * 12.2;
              plazaPlanters.push({ th: pTh, z: pzIn, h: 0.58, sx: 9.5, sy: 0.72, sz: 3.2, yaw: slope, col: 0xe8e0d2 });
              shrubs.push({ th: pTh, z: pzIn, h: 0.90, s: 0.95, col: pick(palTree) });
              plazaBenches.push({ th: pTh + 0.0032, z: sz + side * 12.6, h: 0.56, sx: 3.8, sy: 0.55, sz: 0.85, yaw: slope, col: 0x9c7b57 });
              if (i % 4 === 0) trees.push({ th: pTh, z: pzIn, h: 0.88, s: 0.85 + rand() * 0.3, col: pick(palTree) });
            }
          }
          // Columned timber-and-bronze shade canopies along the central market promenade
          if (i % 5 === 2 && Math.abs(pTh) > 0.015) {
            shadeCanopies.push({ th: pTh, z: sz + (i % 2 ? 7.5 : -7.5), h: 0.22, yaw: slope });
          }
        }

        // Calm secondary reflecting pools along Meridian Avenue
        pools.push({ th: 0.14, z: spineZ(0.14), h: 0.36, sx: 68, sy: 0.38, sz: 14, yaw: 0 });
        pools.push({ th: -0.095, z: spineZ(-0.095), h: 0.36, sx: 68, sy: 0.38, sz: 14, yaw: 0 });

        // Bespoke Near-Final Arcology Skyline (Mix of Colonnaded Shopfront Blocks, Cantilevered Towers & Curved Oval Sail Towers!)
        const rows = 18;
        for (let r = 0; r < rows; r++) {
          const th = thMin + ((r + 0.5) / rows) * thSpan;
          const sz = spineZ(th);
          const nearPlaza = Math.abs(th - 0.012) < 0.018;
          for (const side of [-1, 1]) {
            // Inner colonnaded residential/retail blocks fronting the wide outer boulevard sidewalk!
            const zIn = sz + side * (SIDEWALK_OUT + 22 + rand() * 6);
            const hasInner = !nearPlaza && Math.abs(zIn) < CFG.DECK_HALF - 26 && !nearSpokePlaza(th, zIn);
            const syIn = 40 + rand() * 34;
            if (hasInner) {
              const sxIn = 48 + rand() * 14, szIn = 34 + rand() * 8;
              heroBlocks.push({ th, z: zIn, h: 0, sx: sxIn, sy: syIn, sz: szIn, yaw: 0, col: pick(palStone) });
              greenRoofs.push({ th, z: zIn, h: syIn * 0.94, sx: sxIn * 0.84, sy: 1.5, sz: szIn * 0.80, yaw: 0, col: pick(palTree) });
              // Add rooftop garden trees atop the colonnaded blocks!
              trees.push({ th: th - 0.004, z: zIn - 6, h: syIn * 0.95, s: 0.72, col: pick(palTree) });
              trees.push({ th: th + 0.004, z: zIn + 6, h: syIn * 0.95, s: 0.68, col: pick(palTree) });
              windows.push({ th, z: zIn, h: syIn * 0.55, sx: sxIn * 0.89, sy: syIn * 0.66, sz: szIn * 0.87, yaw: 0 });
            }

            // Outer Hero Skyline: alternate Cantilevered Singapore-Garden Towers & Curved Oval Sail Towers!
            const zOut = side * (154 + rand() * 42);
            if (Math.abs(zOut - sz) > SIDEWALK_OUT + 48) {
              const syOut = 108 + rand() * 94;
              if (r % 3 === 1) {
                // Signature Sculptural Curved Oval Sail Tower!
                const sxO = 56 + rand() * 16, szO = 44 + rand() * 12;
                heroOvals.push({ th, z: zOut, h: 0, sx: sxO, sy: syOut, sz: szO, yaw: (rand() - 0.5) * 0.35, col: pick(palStone) });
                windows.push({ th, z: zOut, h: syOut * 0.32, sx: sxO * 0.84, sy: syOut * 0.32, sz: szO * 0.84, yaw: 0 });
                windows.push({ th, z: zOut, h: syOut * 0.64, sx: sxO * 0.70, sy: syOut * 0.26, sz: szO * 0.70, yaw: 0 });
              } else {
                const sxOut = 48 + rand() * 18, szOut = 44 + rand() * 14;
                heroTowers.push({ th, z: zOut, h: 0, sx: sxOut, sy: syOut, sz: szOut, yaw: 0, col: pick(palStone) });
                greenRoofs.push({ th, z: zOut, h: syOut * 0.44, sx: sxOut * 0.96, sy: 1.6, sz: szOut * 0.96, yaw: 0, col: pick(palTree) });
                greenRoofs.push({ th, z: zOut, h: syOut * 0.74, sx: sxOut * 0.78, sy: 1.5, sz: szOut * 0.78, yaw: 0, col: pick(palTree) });
                windows.push({ th, z: zOut, h: syOut * 0.28, sx: sxOut * 0.93, sy: syOut * 0.28, sz: szOut * 0.93, yaw: 0 });
                windows.push({ th, z: zOut, h: syOut * 0.59, sx: sxOut * 0.75, sy: syOut * 0.28, sz: szOut * 0.75, yaw: 0 });
              }

              if (hasInner && r % 2 === 0 && Math.abs(zOut - zIn) > 36) {
                const span = Math.abs(zOut - zIn) - 24;
                if (span > 10) heroSkybridges.push({ th, z: (zIn + zOut) * 0.5, h: Math.min(syIn * 0.65, 34 + (r % 3) * 10), span });
              }
            }
          }
        }

        // 110 Articulated Strolling Pedestrians along Meridian Core's promenade & shopfront sidewalks!
        for (let p = 0; p < 110; p++) {
          const onSidewalk = p % 3 === 0;
          const zOff = onSidewalk ? (p % 2 ? 1 : -1) * (ROAD_OUT + 4 + rand() * 8) : (rand() - 0.5) * 24;
          pedestrians.push({
            th0: (rand() - 0.5) * 0.26,
            zOff,
            spd: (0.00042 + rand() * 0.00042) * (rand() < 0.5 ? 1 : -1),
            ph: rand() * TWO_PI,
            topCol: pick(palTops),
            pantCol: pick(palPants),
          });
        }
      } else {
        // --- Districts 1..7 ---
        if (dist.type !== "reservoir") {
          for (let t = 0; t < 55; t++) {
            const tTh = thMin + rand() * thSpan;
            if (Math.abs(tTh - thC) < 1.3 * DEG) continue;
            const sz = spineZ(tTh), tz = sz + (t % 2 ? 1 : -1) * (SPINE_WALK_HALF + 4 + rand() * 24);
            if (!nearSpokePlaza(tTh, tz)) trees.push({ th: tTh, z: tz, h: 0, s: 0.95 + rand() * 0.55, col: pick(palTree) });
          }
        }
        if (dist.type === "residential" || dist.type === "westgate") {
          addTerraceHabitations(thMin, thSpan, 16, dist.type === "residential" ? 72 : 58, false);
          for (let r = 0; r < 15; r++) {
            const th = thMin + ((r + 0.5) / 15) * thSpan, sz = spineZ(th);
            for (const side of [-1, 1]) {
              const zIn = sz + side * (SIDEWALK_OUT + 20 + rand() * 20);
              if (Math.abs(zIn) < CFG.DECK_HALF - 22 && !nearSpokePlaza(th, zIn)) pushArcology(th, zIn, 52 + rand() * 18, 32 + rand() * 40, 28 + rand() * 10, 0, pick(palStone));
              const zOut = side * (155 + rand() * 46);
              if (Math.abs(zOut - sz) > SIDEWALK_OUT + 42) pushArcology(th, zOut, 48 + rand() * 20, 62 + rand() * 64, 32 + rand() * 12, 0, pick(palStone));
            }
          }
          for (let i = 0; i < 55; i++) trees.push({ th: thMin + rand() * thSpan, z: (i % 2 ? 1 : -1) * (85 + rand() * 115), h: 0, s: 0.9 + rand() * 0.5, col: pick(palTree) });
        } else if (dist.type === "agri") {
          for (let i = 0; i < 10; i++) pushArcology(thMin + ((i + 0.5) / 10) * thSpan, (i % 2 ? 1 : -1) * 274, 72, 26 + rand() * 16, 26, 0, pick(palWall));
          for (let r = 0; r < 24; r++) {
            const th = thMin + ((r + 0.5) / 24) * thSpan, sz = spineZ(th);
            for (const side of [-1, 1]) {
              if (r % 5 === 2 && Math.abs(side * 168 - sz) > SIDEWALK_OUT + 22) glassVaults.push({ th, z: side * 168, h: 8, sx: 72, sy: 16, sz: 34, yaw: 0 });
              for (let k = 0; k < 6; k++) {
                const z = side * (68 + k * 26);
                if (Math.abs(z - sz) >= SIDEWALK_OUT + 4) trees.push({ th, z, h: 0, s: 0.85 + rand() * 0.4, col: pick(palTree) });
              }
            }
          }
          for (let i = 0; i < 75; i++) trees.push({ th: thMin + rand() * thSpan, z: (i % 2 ? 1 : -1) * (232 + rand() * 24), h: 11, s: 0.9 + rand() * 0.4, col: pick(palTree) });
        } else if (dist.type === "hydro") {
          for (let i = 0; i < 10; i++) pushArcology(thMin + ((i + 0.5) / 10) * thSpan, (i % 2 ? 1 : -1) * 278, 76, 32, 26, 0, pick(palInd), { ind: true });
          for (let r = 0; r < 16; r++) {
            const th = thMin + ((r + 0.5) / 16) * thSpan, sz = spineZ(th);
            for (const side of [-1, 1]) {
              if (Math.abs(side * 115 - sz) > SIDEWALK_OUT + 20) {
                glassVaults.push({ th, z: side * 115, h: 16, sx: 68, sy: 32, sz: 38, yaw: 0 });
                greenRoofs.push({ th, z: side * 115, h: 10, sx: 60, sy: 12, sz: 28, yaw: 0, col: pick(palTree) });
              }
              if (Math.abs(side * 185 - sz) > SIDEWALK_OUT + 20) indProps.push({ th, z: side * 185, h: 20, sx: 22, sy: 40, sz: 22, yaw: 0, col: 0xc2c8cc });
            }
          }
        } else if (dist.type === "reservoir") {
          for (let isl = 0; isl < 9; isl++) {
            const th = thMin + ((isl + 0.5) / 9) * thSpan, sz = spineZ(th);
            const iz = sz + (isl % 2 ? 1 : -1) * (56 + rand() * 58);
            if (Math.abs(iz) > 175) continue;
            indProps.push({ th, z: iz, h: 1.8, sx: 78 + rand() * 44, sy: 6, sz: 46 + rand() * 24, yaw: (rand() - 0.5) * 0.4, col: 0x4c6b48 });
            for (let t = 0; t < 16; t++) trees.push({ th: th + (rand() - 0.5) * 2.4 * DEG, z: iz + (rand() - 0.5) * 32, h: 4.5, s: 1.05 + rand() * 0.65, col: pick(palTree) });
          }
          for (let i = 0; i < 180; i++) {
            const th = thMin + rand() * thSpan, z = (i % 2 ? 1 : -1) * (192 + rand() * 98);
            trees.push({ th, z, h: deckElev(z, "agri"), s: 1.15 + rand() * 0.75, col: pick(palTree) });
          }
        } else if (dist.type === "archive") {
          addTerraceHabitations(thMin, thSpan, 14, 52, false);
          pools.push({ th: thC - 6 * DEG, z: spineZ(thC - 6 * DEG), h: 0.35, sx: 96, sy: 0.5, sz: 22, yaw: 0 });
          pools.push({ th: thC + 6 * DEG, z: spineZ(thC + 6 * DEG), h: 0.35, sx: 96, sy: 0.5, sz: 22, yaw: 0 });
          for (let i = 0; i < 12; i++) {
            const th = thMin + ((i + 0.5) / 12) * thSpan, sz = spineZ(th), side = i % 2 ? 1 : -1;
            if (Math.abs(side * 155 - sz) > SIDEWALK_OUT + 30) pushArcology(th, side * 155, 68, 28 + rand() * 34, 34, 0, pick(palStone));
            if (Math.abs(-side * 105 - sz) > SIDEWALK_OUT + 20) glassVaults.push({ th, z: -side * 105, h: 12, sx: 48, sy: 24, sz: 44, yaw: 0 });
          }
          for (let i = 0; i < 100; i++) {
            const th = thMin + rand() * thSpan, sz = spineZ(th), z = (i % 2 ? 1 : -1) * (72 + rand() * 140);
            if (Math.abs(z - sz) >= SPINE_WALK_HALF + 8) trees.push({ th, z, h: 0, s: 1.0 + rand() * 0.6, col: pick(palTree) });
          }
        } else if (dist.type === "foundry") {
          for (let i = 0; i < 12; i++) pushArcology(thMin + ((i + 0.5) / 12) * thSpan, (i % 2 ? 1 : -1) * 276, 82, 34, 28, 0, pick(palInd), { ind: true });
          for (let r = 0; r < 15; r++) {
            const th = thMin + ((r + 0.5) / 15) * thSpan, sz = spineZ(th);
            for (const side of [-1, 1]) {
              if (Math.abs(side * 158 - sz) > SIDEWALK_OUT + 26) pushArcology(th, side * 158, 68, 28 + rand() * 28, 44, 0, pick(palInd), { ind: true });
              if (Math.abs(side * 88 - sz) > SIDEWALK_OUT + 14) {
                indProps.push({ th, z: side * 88, h: 24, sx: 9, sy: 48, sz: 28, yaw: 0, col: 0xa46d4c });
                for (let c = 0; c < 3; c++) indProps.push({ th: th + (c - 1) * 0.42 * DEG, z: side * 88 + side * 22, h: 4.5 + (c % 2) * 3.5, sx: 16, sy: 8, sz: 7, yaw: 0, col: pick(palInd) });
              }
            }
          }
        }
      }
    }

    // ---------- Bake All Near-Final InstancedMeshes ----------
    const tmpColor = new THREE.Color();
    const bakeBoxes = (arr, mat, order, shadow = true) => {
      if (!arr.length) return null;
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, arr.length);
      inst.castShadow = shadow; inst.receiveShadow = shadow;
      arr.forEach((b, i) => {
        makeRingMatrix(b.th, b.z, b.h, b.sx, b.sy, b.sz, b.yaw || 0, _m4);
        inst.setMatrixAt(i, _m4);
        if (b.col !== undefined) inst.setColorAt(i, tmpColor.setHex(b.col));
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      return regMesh(inst, order, innerGrp);
    };

    const bakeHeroTriplet = (arr, stoneGeo, glassGeo, shopGeo) => {
      if (!arr.length) return;
      const sI = new THREE.InstancedMesh(stoneGeo, warmStoneMat, arr.length);
      const gI = new THREE.InstancedMesh(glassGeo, curtainGlassMat, arr.length);
      const shI = new THREE.InstancedMesh(shopGeo, shopfrontMat, arr.length);
      sI.castShadow = sI.receiveShadow = true;
      gI.castShadow = gI.receiveShadow = true;
      shI.receiveShadow = true;
      arr.forEach((b, i) => {
        makeRingMatrix(b.th, b.z, b.h, b.sx, b.sy, b.sz, b.yaw || 0, _m4);
        sI.setMatrixAt(i, _m4); gI.setMatrixAt(i, _m4); shI.setMatrixAt(i, _m4);
        sI.setColorAt(i, tmpColor.setHex(b.col));
      });
      sI.instanceMatrix.needsUpdate = gI.instanceMatrix.needsUpdate = shI.instanceMatrix.needsUpdate = true;
      if (sI.instanceColor) sI.instanceColor.needsUpdate = true;
      regMesh(sI, 0, innerGrp); regMesh(gI, 0, innerGrp); regMesh(shI, 0, innerGrp);
    };

    bakeHeroTriplet(heroTowers, heroTowerStoneGeo, heroTowerGlassGeo, heroTowerShopGeo);
    bakeHeroTriplet(heroOvals, heroOvalStoneGeo, heroOvalGlassGeo, heroOvalShopGeo);
    bakeHeroTriplet(heroBlocks, heroBlockStoneGeo, heroBlockGlassGeo, heroBlockShopGeo);

    if (heroSkybridges.length) {
      const brDeck = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bronzeMat, heroSkybridges.length * 2);
      const brGlass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), archGlassMat, heroSkybridges.length);
      heroSkybridges.forEach((sb, i) => {
        makeRingMatrix(sb.th, sb.z, sb.h, 7.2, 0.9, sb.span, 0, _m4); brDeck.setMatrixAt(i * 2, _m4);
        makeRingMatrix(sb.th, sb.z, sb.h + 4.4, 7.2, 0.7, sb.span, 0, _m4); brDeck.setMatrixAt(i * 2 + 1, _m4);
        makeRingMatrix(sb.th, sb.z, sb.h + 2.2, 6.4, 3.6, sb.span, 0, _m4); brGlass.setMatrixAt(i, _m4);
      });
      brDeck.instanceMatrix.needsUpdate = brGlass.instanceMatrix.needsUpdate = true;
      regMesh(brDeck, 0, innerGrp); regMesh(brGlass, 1, innerGrp);
    }

    // Light-Electric Tram Stop Shelters & Backlit Route Totems
    if (tramShelters.length) {
      const fI = new THREE.InstancedMesh(tramShelterFrameGeo, bronzeMat, tramShelters.length);
      const gI = new THREE.InstancedMesh(tramShelterGlassGeo, archGlassMat, tramShelters.length);
      fI.castShadow = fI.receiveShadow = true;
      tramShelters.forEach((ts, i) => {
        makeRingMatrix(ts.th, ts.z, ts.h, 1, 1, 1, ts.yaw, _m4);
        fI.setMatrixAt(i, _m4); gI.setMatrixAt(i, _m4);
      });
      fI.instanceMatrix.needsUpdate = gI.instanceMatrix.needsUpdate = true;
      regMesh(fI, 0, innerGrp); regMesh(gI, 1, innerGrp);
    }
    if (routeTotems.length) {
      const tPost = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 3.2, 0.24).translate(0, 1.6, 0), bronzeMat, routeTotems.length);
      const tFace = new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 1.9, 0.28).translate(0, 1.95, 0), totemGlowMat, routeTotems.length);
      routeTotems.forEach((rt, i) => {
        makeRingMatrix(rt.th, rt.z, rt.h, 1, 1, 1, rt.yaw, _m4);
        tPost.setMatrixAt(i, _m4); tFace.setMatrixAt(i, _m4);
      });
      tPost.instanceMatrix.needsUpdate = tFace.instanceMatrix.needsUpdate = true;
      regMesh(tPost, 0, innerGrp); regMesh(tFace, 0, innerGrp);
    }

    // Outdoor Cafes, Bollards, Shade Canopies, Shrubs & Columnar Cypresses
    if (cafeSets.length) {
      const cI = new THREE.InstancedMesh(cafeSetGeo, oakTimberMat, cafeSets.length);
      const cLamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.10, 5, 4).translate(0, 0.90, 0), lampGlowMat, cafeSets.length);
      cI.castShadow = true;
      cafeSets.forEach((cf, i) => {
        makeRingMatrix(cf.th, cf.z, cf.h, 1, 1, 1, cf.yaw, _m4);
        cI.setMatrixAt(i, _m4); cLamp.setMatrixAt(i, _m4);
      });
      cI.instanceMatrix.needsUpdate = cLamp.instanceMatrix.needsUpdate = true;
      regMesh(cI, 0, innerGrp); regMesh(cLamp, 0, innerGrp);
    }
    if (bollards.length) {
      const bI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.11, 0.92, 6).translate(0, 0.46, 0), bronzeMat, bollards.length);
      bollards.forEach((bl, i) => { makeRingMatrix(bl.th, bl.z, bl.h, 1, 1, 1, 0, _m4); bI.setMatrixAt(i, _m4); });
      bI.instanceMatrix.needsUpdate = true; regMesh(bI, 0, innerGrp);
    }
    if (shadeCanopies.length) {
      const scInst = new THREE.InstancedMesh(shadeCanopyGeo, oakTimberMat, shadeCanopies.length);
      scInst.castShadow = scInst.receiveShadow = true;
      shadeCanopies.forEach((sc, i) => { makeRingMatrix(sc.th, sc.z, sc.h, 1, 1, 1, sc.yaw, _m4); scInst.setMatrixAt(i, _m4); });
      scInst.instanceMatrix.needsUpdate = true; regMesh(scInst, 0, innerGrp);
    }
    if (shrubs.length) {
      const shI = new THREE.InstancedMesh(shrubGeo, foliageMat, shrubs.length);
      shrubs.forEach((sh, i) => {
        makeRingMatrix(sh.th, sh.z, sh.h, sh.s, sh.s, sh.s, i * 1.9, _m4);
        shI.setMatrixAt(i, _m4); shI.setColorAt(i, tmpColor.setHex(sh.col));
      });
      shI.instanceMatrix.needsUpdate = true; if (shI.instanceColor) shI.instanceColor.needsUpdate = true;
      regMesh(shI, 0, innerGrp);
    }
    if (cypresses.length) {
      const cyI = new THREE.InstancedMesh(cypressGeo, foliageMat, cypresses.length);
      cyI.castShadow = true;
      cypresses.forEach((cy, i) => {
        makeRingMatrix(cy.th, cy.z, cy.h, cy.s, cy.s, cy.s, i * 1.1, _m4);
        cyI.setMatrixAt(i, _m4); cyI.setColorAt(i, tmpColor.setHex(cy.col));
      });
      cyI.instanceMatrix.needsUpdate = true; if (cyI.instanceColor) cyI.instanceColor.needsUpdate = true;
      regMesh(cyI, 0, innerGrp);
    }

    bakeBoxes(crosswalks, warmStoneMat, 0, false);
    bakeBoxes(plazaPlanters, warmStoneMat, 0, true);
    bakeBoxes(plazaBenches, oakTimberMat, 0, true);
    bakeBoxes(arcologies, curtainGlassMat, 0, true);
    bakeBoxes(indBlds, indBldMat, 0, true);
    bakeBoxes(crowns, warmStoneMat, 0, true);
    bakeBoxes(greenRoofs, foliageMat, 0, false);
    bakeBoxes(indProps, indPropMat, 0, true);
    bakeBoxes(pools, waterMat, 1, false);

    let winInst = null;
    if (windows.length) {
      const winGeo = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true);
      winGeo.rotateY(Math.PI * 0.25);
      winInst = new THREE.InstancedMesh(winGeo, winGlowMat, windows.length);
      windows.forEach((w, i) => { makeRingMatrix(w.th, w.z, w.h, w.sx, w.sy, w.sz, w.yaw || 0, _m4); winInst.setMatrixAt(i, _m4); });
      winInst.instanceMatrix.needsUpdate = true; regMesh(winInst, 1, innerGrp);
    }

    if (trees.length) {
      const canopyInst = new THREE.InstancedMesh(treeCanopyGeo, foliageMat, trees.length);
      const trunkInst = new THREE.InstancedMesh(treeTrunkGeo, barkMat, trees.length);
      canopyInst.castShadow = true;
      trees.forEach((tr, i) => {
        makeRingMatrix(tr.th, tr.z, tr.h, tr.s, tr.s, tr.s, i * 1.37, _m4);
        canopyInst.setMatrixAt(i, _m4); trunkInst.setMatrixAt(i, _m4);
        canopyInst.setColorAt(i, tmpColor.setHex(tr.col));
      });
      canopyInst.instanceMatrix.needsUpdate = trunkInst.instanceMatrix.needsUpdate = true;
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
      regMesh(canopyInst, 0, innerGrp); regMesh(trunkInst, 0, innerGrp);
    }

    if (glassVaults.length) {
      const gGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, false, 0, Math.PI);
      gGeo.rotateZ(Math.PI * 0.5);
      const gInst = new THREE.InstancedMesh(gGeo, glassVaultMat, glassVaults.length);
      glassVaults.forEach((g, i) => { makeRingMatrix(g.th, g.z, g.h - g.sy * 0.5, g.sx, g.sy, g.sz, g.yaw, _m4); gInst.setMatrixAt(i, _m4); });
      gInst.instanceMatrix.needsUpdate = true; regMesh(gInst, 1, innerGrp);
    }

    if (stationAngles.length) {
      const stGlow = new THREE.InstancedMesh(new THREE.BoxGeometry(58, 0.8, 16), stationGlowMat, stationAngles.length);
      stationAngles.forEach((st, i) => { makeRingMatrix(st.th, st.z, 0.5, 1, 1, 1, 0, _m4); stGlow.setMatrixAt(i, _m4); });
      stGlow.instanceMatrix.needsUpdate = true; regMesh(stGlow, 1, innerGrp);
    }

    // Curved Bronze Streetlamps + Warm Night Ground Light Pools!
    let lampHeadInst = null, lampPoolInst = null;
    if (lamps.length) {
      const poleInst = new THREE.InstancedMesh(lampPoleGeo, bronzeMat, lamps.length);
      lampHeadInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 6, 5), lampGlowMat, lamps.length);
      const poolLamps = lamps.filter((l) => l.pool);
      if (poolLamps.length) {
        lampPoolInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI * 0.5), lampPoolMat, poolLamps.length);
      }
      let pi = 0;
      lamps.forEach((l, i) => {
        makeRingMatrix(l.th, l.z, 0.22, 1, 1, 1, l.yaw || 0, _m4);
        poleInst.setMatrixAt(i, _m4);
        const hOffZ = Math.sin(l.yaw || 0) * -1.15;
        makeRingMatrix(l.th, l.z + hOffZ, 5.95, 1, 1, 1, 0, _m4);
        lampHeadInst.setMatrixAt(i, _m4);
        if (l.pool && lampPoolInst) {
          makeRingMatrix(l.th, l.z + hOffZ, 0.26, 1, 1, 1, 0, _m4);
          lampPoolInst.setMatrixAt(pi++, _m4);
        }
      });
      poleInst.instanceMatrix.needsUpdate = lampHeadInst.instanceMatrix.needsUpdate = true;
      if (lampPoolInst) lampPoolInst.instanceMatrix.needsUpdate = true;
      regMesh(poleInst, 0, innerGrp); regMesh(lampHeadInst, 0, innerGrp);
      if (lampPoolInst) regMesh(lampPoolInst, 1, innerGrp);
    }

    // Articulated Multi-Part Pedestrians (distinct top, pants, and skin tone!)
    let pedLegInst = null, pedTopInst = null, pedHeadInst = null;
    if (pedestrians.length) {
      pedLegInst = new THREE.InstancedMesh(pedLegsGeo, personMat, pedestrians.length);
      pedTopInst = new THREE.InstancedMesh(pedTorsoGeo, personMat, pedestrians.length);
      pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, personMat, pedestrians.length);
      pedLegInst.castShadow = pedTopInst.castShadow = true;
      pedestrians.forEach((p, i) => {
        pedLegInst.setColorAt(i, tmpColor.setHex(p.pantCol));
        pedTopInst.setColorAt(i, tmpColor.setHex(p.topCol));
        pedHeadInst.setColorAt(i, tmpColor.setHex(0xd6b092));
      });
      pedLegInst.instanceColor.needsUpdate = pedTopInst.instanceColor.needsUpdate = pedHeadInst.instanceColor.needsUpdate = true;
      regMesh(pedLegInst, 0, innerGrp); regMesh(pedTopInst, 0, innerGrp); regMesh(pedHeadInst, 0, innerGrp);
    }

    // Meridian Core Landing Terrace Pad (tucked cleanly off the outer boulevard sidewalk)
    const wedgePadMesh = new THREE.Mesh(new THREE.CylinderGeometry(16, 17.5, 1.2, 20), travertineMat);
    wedgePadMesh.position.set(0, -Rm + 0.6, -68);
    wedgePadMesh.receiveShadow = true;
    regMesh(wedgePadMesh, 0, innerGrp);
    const padRing = new THREE.Mesh(new THREE.RingGeometry(13.2, 14.8, 28), hubGlowMat);
    padRing.rotation.x = -Math.PI * 0.5;
    padRing.position.set(0, -Rm + 1.25, -68);
    regMesh(padRing, 1, innerGrp);

    // Living sky micro-shuttles
    const SHUTTLE_COUNT = 10;
    const shuttleInst = new THREE.InstancedMesh(new THREE.BoxGeometry(18, 3.2, 6.2), tramGlowMat, SHUTTLE_COUNT);
    regMesh(shuttleInst, 0, innerGrp);

    R.scene.add(root);

    // ====================================================================
    // 6. WORLD TRANSFORMS & 360° RING-GRAVITY WALKING + FAST FLIGHT ENGINE
    // ====================================================================
    const cosY = Math.cos(CFG.YAW), sinY = Math.sin(CFG.YAW);
    const localToWorld = (lx, ly, lz) => ({
      x: cx + lx * cosY + lz * sinY,
      y: cy + ly,
      z: cz - lx * sinY + lz * cosY,
    });
    const worldToLocal = (wx, wy, wz) => {
      const dx = wx - cx, dy = wy - cy, dz = wz - cz;
      return { x: dx * cosY - dz * sinY, y: dy, z: dx * sinY + dz * cosY };
    };

    function walkFloorAt(th, latZ) {
      for (const sa of spokeAngles) {
        const dArc = Math.atan2(Math.sin(th - sa), Math.cos(th - sa)) * Rm;
        if (Math.hypot(dArc, latZ) < 46) return 1.45;
      }
      const dist = districtAtAngle(th);
      const az = Math.abs(latZ);
      if (dist.type === "reservoir") {
        if (Math.abs(latZ - spineZ(th)) <= 12) return 2.45;
        if (az < 185) return -1.2;
      }
      if (dist.type === "capital") {
        const dSp = Math.abs(latZ - spineZ(th));
        if (dSp <= SPINE_WALK_HALF || (dSp >= ROAD_OUT && dSp <= SIDEWALK_OUT)) return 0.22;
      }
      if (Math.abs(Math.atan2(Math.sin(th), Math.cos(th))) < 18 / Rm && Math.abs(latZ + 68) < 16.5) return 1.25;
      return deckElev(latZ, dist.type);
    }

    function floor(wx, wz, wy = 0) {
      const dx = wx - cx, dz = wz - cz;
      if (dx * dx + dz * dz > (Rm + 450) * (Rm + 450)) return null;
      if (wy < cy - Rm - 100 || wy > cy + Rm + 450) return null;
      const loc = worldToLocal(wx, wy, wz);
      if (Math.abs(loc.z) > CFG.TUBE_HALF || Math.abs(loc.x) > 950) return null;
      const th = Math.asin(THREE.MathUtils.clamp(loc.x / Rm, -0.45, 0.45));
      const rSurf = Rm - walkFloorAt(th, loc.z);
      const deckY = cy - Math.sqrt(Math.max(100, rSurf * rSurf - loc.x * loc.x));
      if (deckY <= wy + 2.5 && deckY >= wy - 120) return deckY;
      return null;
    }

    const nav = {
      active: false, spaceMode: false,
      th: -0.005, latZ: -4, h: 0.22,
      stride: 0, bankRoll: 0, flyBoost: 0, lastDistrict: "",
    };

    const qRootY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), CFG.YAW);
    const qRingFrame = new THREE.Quaternion(), qLocalLook = new THREE.Quaternion(), qCamOut = new THREE.Quaternion();
    const eLocal = new THREE.Euler(0, 0, 0, "YXZ");
    const mCamBasis = new THREE.Matrix4();
    const vCamRight = new THREE.Vector3(), vCamUp = new THREE.Vector3(), vCamBack = new THREE.Vector3(), vWorldDir = new THREE.Vector3();
    const viewOut = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, quat: qCamOut, fov: 1, near: 0.35 };

    function syncNavWorld(bob = 0) {
      const s = Math.sin(nav.th), c = Math.cos(nav.th);
      const rEye = Rm - (nav.h + EYE + bob);
      const wEye = localToWorld(rEye * s, -rEye * c, nav.latZ);
      const rFeet = Rm - nav.h;
      const wFeet = localToWorld(rFeet * s, -rFeet * c, nav.latZ);

      if (me) { me.x = wFeet.x; me.y = wFeet.y; me.z = wFeet.z; }

      vCamRight.set(0, 0, 1);
      vCamUp.set(-s, c, 0);
      vCamBack.set(-c, -s, 0);
      mCamBasis.makeBasis(vCamRight, vCamUp, vCamBack);
      qRingFrame.setFromRotationMatrix(mCamBasis);

      eLocal.set(me ? me.pitch : 0.14, me ? me.yaw : 0, nav.bankRoll, "YXZ");
      qLocalLook.setFromEuler(eLocal);
      qCamOut.copy(qRootY).multiply(qRingFrame).multiply(qLocalLook);

      viewOut.x = wEye.x; viewOut.y = wEye.y; viewOut.z = wEye.z;
      viewOut.near = me?.flying ? THREE.MathUtils.clamp(0.4 + Math.max(0, nav.h - 12) * 0.025, 0.4, 3.5) : 0.35;
    }

    function enterNav(player, atSpawn = false) {
      nav.active = true; nav.spaceMode = false; nav.bankRoll = 0; nav.flyBoost = 0;
      if (atSpawn) {
        nav.th = -0.005; nav.latZ = -4; nav.h = walkFloorAt(nav.th, nav.latZ);
        if (player) { player.yaw = -0.04; player.pitch = 0.14; player.flying = false; }
      } else if (player) {
        const loc = worldToLocal(player.x, player.y, player.z);
        nav.th = Math.atan2(loc.x, -loc.y);
        const r = Math.hypot(loc.x, loc.y);
        nav.latZ = THREE.MathUtils.clamp(loc.z, -304, 304);
        nav.h = THREE.MathUtils.clamp(Rm - r, 0, archCeilH(nav.latZ) - 10);
        vWorldDir.set(-Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.yaw) * Math.cos(player.pitch));
        const s = Math.sin(nav.th), c = Math.cos(nav.th);
        const lx = vWorldDir.x * cosY - vWorldDir.z * sinY, ly = vWorldDir.y, lz = vWorldDir.x * sinY + vWorldDir.z * cosY;
        player.yaw = Math.atan2(-lz, lx * c + ly * s);
        player.pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(-lx * s + ly * c, -0.99, 0.99)), -1.35, 1.35);
      }
      nav.lastDistrict = districtAtAngle(nav.th).name;
      syncNavWorld(0);
    }

    function toggleSpaceMode() {
      if (!me) return;
      if (nav.active) {
        syncNavWorld(0);
        vWorldDir.set(0, 0, -1).applyQuaternion(qCamOut).normalize();
        me.x = viewOut.x; me.y = viewOut.y - EYE; me.z = viewOut.z;
        me.yaw = Math.atan2(-vWorldDir.x, -vWorldDir.z);
        me.pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(vWorldDir.y, -0.98, 0.98)), -1.35, 1.35);
        me.flying = true; nav.active = false; nav.spaceMode = true;
        toast?.("Open Space Flight", "Fly up to the Central Hub or out to Sky City · Press H near the ring to re-lock gravity");
      } else {
        enterNav(me, false);
        toast?.("Ring Gravity Locked", "Walk or fly all 360° smoothly · G toggles fly · H unlocks open space");
      }
    }

    function drive(dt, input) {
      if (!nav.active || !me) return false;
      const safeDt = Math.min(dt, 0.05);
      me.yaw -= (input.roll || 0) * 1.8 * safeDt;
      const fwdIn = input.pedal || 0, rightIn = input.steer || 0;
      const upIn = (input.brake ? 1 : 0) - (input.down ? 1 : 0);
      const speedMul = me.speedK ?? 1;
      const cyaw = Math.cos(me.yaw), syaw = Math.sin(me.yaw);

      if (me.flying) {
        nav.flyBoost = input.boost ? Math.min(4.0, nav.flyBoost + safeDt * 1.3) : Math.max(0, nav.flyBoost - safeDt * 3.0);
        const spd = 62 * speedMul * (1 + nav.flyBoost * 1.45);
        const cp = Math.cos(me.pitch), sp = Math.sin(me.pitch);
        const dArc = (fwdIn * cyaw * cp + rightIn * syaw) * spd * safeDt;
        const dLat = (-fwdIn * syaw * cp + rightIn * cyaw) * spd * safeDt;
        const dH = (fwdIn * sp + upIn * 0.85) * spd * safeDt;

        const rEff = Math.max(1200, Rm - nav.h);
        nav.th = ((nav.th + dArc / rEff) % TWO_PI + TWO_PI) % TWO_PI;
        nav.latZ = THREE.MathUtils.clamp(nav.latZ + dLat, -304, 304);
        const minH = Math.max(3.0, walkFloorAt(nav.th, nav.latZ) + 2.4);
        const maxH = Math.max(minH + 10, archCeilH(nav.latZ) - 10);
        nav.h = THREE.MathUtils.clamp(nav.h + dH, minH, maxH);

        const wantBank = settings.reduceMotion ? 0 : THREE.MathUtils.clamp(-rightIn * 0.16 * (0.4 + nav.flyBoost * 0.22), -0.22, 0.22);
        nav.bankRoll += (wantBank - nav.bankRoll) * Math.min(1, safeDt * 6);
        syncNavWorld(0);
      } else {
        nav.flyBoost = 0; nav.bankRoll *= Math.exp(-safeDt * 10);
        const spd = (input.boost ? 16 : 4.5) * speedMul;
        const moveMag = Math.hypot(fwdIn, rightIn);
        const norm = moveMag > 1 ? 1 / moveMag : 1;
        const fN = fwdIn * norm, rN = rightIn * norm;
        const dArc = (fN * cyaw + rN * syaw) * spd * safeDt;
        const dLat = (-fN * syaw + rN * cyaw) * spd * safeDt;

        const nextTh = ((nav.th + dArc / Math.max(1600, Rm - nav.h)) % TWO_PI + TWO_PI) % TWO_PI;
        let nextLat = THREE.MathUtils.clamp(nav.latZ + dLat, -308, 308);
        if (walkFloorAt(nextTh, nextLat) < -0.5) {
          if (walkFloorAt(nextTh, nav.latZ) >= -0.5) nextLat = nav.latZ;
          else nextLat = spineZ(nextTh);
        }
        nav.th = nextTh; nav.latZ = nextLat;

        const targetH = Math.max(-0.4, walkFloorAt(nav.th, nav.latZ));
        if (nav.h > targetH + 0.6) nav.h = Math.max(targetH, nav.h - Math.max(14, (nav.h - targetH) * 2.2) * safeDt);
        else nav.h += (targetH - nav.h) * Math.min(1, safeDt * 10);
        if (moveMag > 0.05) nav.stride += Math.min(1, moveMag) * spd * safeDt;
        const bob = Math.sin(nav.stride * 5.5) * 0.018 * (settings.reduceMotion ? 0.2 : 1);
        syncNavWorld(bob);
      }

      const curDist = districtAtAngle(nav.th).name;
      if (curDist !== nav.lastDistrict) {
        nav.lastDistrict = curDist;
        toast?.(curDist, me.flying ? "Ring Flight · G walk · H open space" : "Walking · G fly · H open space");
      }
      return true;
    }

    function view() { return nav.active ? viewOut : null; }

    function setNav(thRad, latZ, h, yaw = 0, pitch = 0.14, flying = false) {
      nav.active = true; nav.spaceMode = false;
      nav.th = ((thRad % TWO_PI) + TWO_PI) % TWO_PI;
      nav.latZ = latZ; nav.h = h; nav.bankRoll = 0;
      if (me) { me.yaw = yaw; me.pitch = pitch; me.flying = flying; }
      syncNavWorld(0);
    }

    const spWorld = localToWorld(-11, -Rm + 0.6, -4);
    const spawn = { x: spWorld.x, y: spWorld.y, z: spWorld.z, yaw: Math.atan2(-cosY, sinY) - 0.04, pitch: 0.14 };

    const padPos = new THREE.Vector3(), padQ = new THREE.Quaternion(), padFwd = new THREE.Vector3();
    function pad() {
      wedgePadMesh.updateWorldMatrix(true, false);
      wedgePadMesh.getWorldPosition(padPos);
      wedgePadMesh.getWorldQuaternion(padQ);
      padFwd.set(1, 0, 0).applyQuaternion(padQ);
      return { x: padPos.x, y: padPos.y + 0.7, z: padPos.z, yaw: Math.atan2(padFwd.x, padFwd.z) };
    }

    function clearDist(px, py, pz) {
      const d = Math.hypot(px - cx, py - cy, pz - cz);
      return Math.max(0, d - (Rm + CFG.TUBE_HALF + 220));
    }

    // ====================================================================
    // 7. FARLAYER LOD & PER-FRAME ANIMATION
    // ====================================================================
    let far = true;
    const setMode = (isFar) => {
      far = isFar;
      kU.value = isFar ? 16 : 1;
      innerGrp.visible = !isFar;
      hazeAmtU.value = isFar ? 0.0 : 0.00016;
      for (const p of parts) p.renderOrder = isFar ? -8.65 + p.userData.order * 0.1 : p.userData.order * 5;
    };
    setMode(true);

    let spinAngle = 0;
    const dayHaze = new THREE.Color(0x98b4cc);
    const nightHaze = new THREE.Color(0x09101d);
    const update = (t, dt, nightK) => {
      const d = camera.position.distanceTo(root.position);
      const wantFar = !nav.active && d > Rm + 4200;
      if (wantFar !== far) setMode(wantFar);

      if (far) {
        spinAngle = (spinAngle + dt * CFG.EXT_SPIN_RATE) % TWO_PI;
        spinGrp.rotation.z = spinAngle;
      } else {
        let diff = ((spinAngle + Math.PI) % TWO_PI) - Math.PI;
        if (diff < -Math.PI) diff += TWO_PI;
        spinAngle = Math.abs(diff) < 0.0005 ? 0 : diff * Math.exp(-dt * 3.5);
        spinGrp.rotation.z = spinAngle;
      }

      hazeColU.value.copy(dayHaze).lerp(nightHaze, nightK);
      const glowK = 0.22 + nightK * 0.72;
      lampGlowMat.color.setRGB(1.0, 0.86, 0.65).multiplyScalar(glowK);
      shopfrontMat.emissiveIntensity = 0.16 + nightK * 0.72;
      lampPoolMat.opacity = nightK * 0.78;
      if (lampPoolInst) lampPoolInst.visible = !far && nightK > 0.04;
      winGlowMat.opacity = 0.88 * nightK;
      farGlowInst.visible = far && nightK > 0.05;
      if (winInst) winInst.visible = !far && nightK > 0.06;
      beaconRedMat.color.setRGB(0.85, 0.18, 0.14).multiplyScalar(Math.sin(t * 2.2) > 0.5 ? 1.5 : 0.25);

      // 24 Express Lifts riding full Hub <-> Glass Roof <-> Ground Plaza <-> Underground Keel
      let si = 0;
      const rTop = CFG.R_HUB + 42, rBot = Rm + 10;
      for (let k = 0; k < CFG.SPOKE_COUNT; k++) {
        const th = spokeAngles[k], s = Math.sin(th), c = Math.cos(th);
        for (let j = 0; j < LIFTS_PER_SPOKE; j++) {
          const raw = 0.5 + 0.5 * Math.sin(t * 0.085 + k * 0.95 + j * (Math.PI * 0.5));
          const eased = THREE.MathUtils.smoothstep(raw, 0.06, 0.94);
          const rr = rTop + eased * (rBot - rTop);
          const [ox, oz] = liftOffsets[j];
          _m4.makeRotationZ(th);
          _m4.setPosition(ox * c + rr * s, ox * s - rr * c, oz);
          spokeCarBodyInst.setMatrixAt(si, _m4);
          spokeCarGlowInst.setMatrixAt(si, _m4);
          si++;
        }
      }
      spokeCarBodyInst.instanceMatrix.needsUpdate = spokeCarGlowInst.instanceMatrix.needsUpdate = true;

      if (!far) {
        for (let i = 0; i < SHUTTLE_COUNT; i++) {
          const dir = i % 2 ? 1 : -1;
          const th = ((t * 0.022 * dir + (i / SHUTTLE_COUNT) * TWO_PI) % TWO_PI + TWO_PI) % TWO_PI;
          const lz = spineZ(th) + dir * (28 + (i % 3) * 18);
          const lh = 225 + (i % 3) * 28;
          makeRingMatrix(th, lz, lh, 1, 1, 1, 0, _m4);
          shuttleInst.setMatrixAt(i, _m4);
        }
        shuttleInst.instanceMatrix.needsUpdate = true;

        if (pedLegInst && pedTopInst && pedHeadInst) {
          for (let i = 0; i < pedestrians.length; i++) {
            const p = pedestrians[i];
            const th = p.th0 + Math.sin(t * 0.075 + p.ph) * 0.035;
            const lz = spineZ(th) + p.zOff;
            const bob = 0.22 + Math.abs(Math.sin(t * 4.4 + p.ph)) * 0.06;
            const dirYaw = Math.cos(t * 0.075 + p.ph) >= 0 ? 0 : Math.PI;
            makeRingMatrix(th, lz, bob, 1, 1, 1, dirYaw, _m4);
            pedLegInst.setMatrixAt(i, _m4);
            pedTopInst.setMatrixAt(i, _m4);
            pedHeadInst.setMatrixAt(i, _m4);
          }
          pedLegInst.instanceMatrix.needsUpdate = pedTopInst.instanceMatrix.needsUpdate = pedHeadInst.instanceMatrix.needsUpdate = true;
        }
      }
    };

    return {
      CFG, root, center: { x: cx, y: cy, z: cz }, spawn, pad, floor, clearDist,
      nav, enterNav, toggleSpaceMode, drive, view, setNav,
      get near() { return !far; },
      update,
    };
  }
