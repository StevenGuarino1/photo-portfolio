  // ======================================================================
  // Stanford Torus Orbital Habitat — Module K: Distant Orbital Sister-Torus Fleet (x6)
  //
  // Renders 6 full-scale (4.4 km) slowly spinning sister Stanford Torus habitats
  // floating across the orbital archipelago around the main Torus & Sky City,
  // implying humanity now survives across a constellation of sky/orbital rings!
  //
  // Ultra-lightweight: 7 InstancedMeshes total (7 draw calls for all 6 habitats!),
  // drawn via farLayer, with depth remapped to 6.0-8.8 km (see mkFleetMat) so the
  // main Torus always covers them (plain kU = 16 put them inside it: see-through bug).
  // ======================================================================

  function TORUS_BUILD_FLEET(ctx, env) {
    const { CFG, TWO_PI, Rm, cx, cy, cz, cleanGeo, boxPart, cylPart, makeSweptRing } = ctx;
    const { R, farLayer } = env;

    const fleetKU = { value: 16 };
    const mkFleetMat = (mat, key, isAlpha = false) => {
      farLayer(mat, key, fleetKU);
      const prev = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh, rr) => {
        prev(sh, rr);
        // (Claude 12-11) kU=16 drew the sisters ~0.6-2 km away = INSIDE the main torus, so they showed through
        // its hull, ribs and land. Same screen spot, but depth now sits in a 6.0-8.8 km band just inside the
        // 9 km far plane, so everything in the main torus covers them.
        sh.vertexShader = sh.vertexShader.replace("(hzW - cameraPosition) / uFarK", "normalize(hzW - cameraPosition) * (6000.0 + 2800.0 * vHzD / (vHzD + 8000.0))");
        if (isAlpha) sh.fragmentShader = sh.fragmentShader.replace("gl_FragColor.a = 1.0 - smoothstep", "gl_FragColor.a *= 1.0 - smoothstep");
      };
      return mat;
    };

    const fMats = {
      hull:  mkFleetMat(new THREE.MeshStandardMaterial({ color: 0x343d48, roughness: 0.46, metalness: 0.62, side: THREE.DoubleSide }), "torusFleetHull"),
      steel: mkFleetMat(new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.34, metalness: 0.56 }), "torusFleetSteel"),
      solar: mkFleetMat(new THREE.MeshStandardMaterial({ color: 0x1e314c, roughness: 0.24, metalness: 0.72, emissive: 0x0a1628, emissiveIntensity: 0.35 }), "torusFleetSolar"),
      land:  mkFleetMat(new THREE.MeshStandardMaterial({ color: 0x5c854c, roughness: 0.82, metalness: 0.04, side: THREE.DoubleSide }), "torusFleetLand"),
      glass: mkFleetMat(new THREE.MeshStandardMaterial({ color: 0xd2e8f7, roughness: 0.08, metalness: 0.14, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }), "torusFleetGlass", true),
      glow:  mkFleetMat(new THREE.MeshBasicMaterial({ color: 0xffdca8 }), "torusFleetGlow"),
      hub:   mkFleetMat(new THREE.MeshBasicMaterial({ color: 0xa6d0ee, transparent: true, opacity: 0.65 }), "torusFleetHub", true),
    };

    // 1. Build Shared Merged Geometries for a 4.4 km Stanford Torus Sister Habitat
    const hullParts = [];
    // Swept outer hull keel
    const hullProf = [
      [-CFG.TUBE_HALF - 14, 58], [-CFG.TUBE_HALF - 22, 16], [-255, -34], [-140, -CFG.KEEL_D],
      [140, -CFG.KEEL_D], [255, -34], [CFG.TUBE_HALF + 22, 16], [CFG.TUBE_HALF + 14, 58],
    ];
    hullParts.push(cleanGeo(makeSweptRing(hullProf, 72, false)));
    // Inner service wheel torus
    hullParts.push(cleanGeo(new THREE.TorusGeometry(CFG.R_INNER, 34, 8, 48).scale(1, 1, 1.45)));
    // 6 Radial elevator spokes connecting Central Hub -> Inner Wheel -> Outer Ring
    const rStart = CFG.R_HUB, rEnd = Rm + 18, spLen = rEnd - rStart, spMid = (rStart + rEnd) * 0.5;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TWO_PI + Math.PI / 6;
      const g = new THREE.CylinderGeometry(14, 14, spLen, 6);
      g.translate(0, -spMid, 0);
      g.rotateZ(a);
      hullParts.push(cleanGeo(g));
    }
    // 32 Structural Outer Arch Ribs wrapping the glass ceiling
    {
      const pts = [];
      for (let j = 0; j <= 10; j++) {
        const a = Math.PI * (1 - j / 10);
        pts.push(new THREE.Vector3(0, 58 + Math.sin(a) * (CFG.ARCH_H - 58), Math.cos(a) * (CFG.TUBE_HALF + 6)));
      }
      const ribBase = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false), 14, 7.5, 5, false);
      for (let i = 0; i < 32; i++) {
        const th = (i / 32) * TWO_PI;
        const rg = ribBase.clone();
        rg.translate(0, -Rm, 0);
        rg.rotateZ(th);
        hullParts.push(cleanGeo(rg));
      }
    }
    const hullGeo = mergeGeometries(hullParts);

    // Central Zero-G Docking Hub + End Collars + Axial Masts (Pale Steel)
    const steelParts = [
      cleanGeo(new THREE.CylinderGeometry(CFG.R_HUB, CFG.R_HUB, CFG.HUB_LEN, 16, 1, true).rotateX(Math.PI * 0.5)),
      cleanGeo(new THREE.TorusGeometry(CFG.R_HUB + 12, 22, 8, 24).translate(0, 0, CFG.HUB_LEN * 0.5)),
      cleanGeo(new THREE.TorusGeometry(CFG.R_HUB + 12, 22, 8, 24).translate(0, 0, -CFG.HUB_LEN * 0.5)),
      cylPart(4.5, 6.5, CFG.HUB_LEN + 340, 6, 0, 0, 0, Math.PI * 0.5, 0),
    ];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TWO_PI;
      const sp = new THREE.SphereGeometry(28, 8, 6);
      sp.translate((CFG.R_INNER - 46) * Math.sin(a), -(CFG.R_INNER - 46) * Math.cos(a), (i % 2 ? 1 : -1) * 32);
      steelParts.push(cleanGeo(sp));
    }
    const steelGeo = mergeGeometries(steelParts);

    // 24 Orbital Solar Wing Arrays flanking the Inner Service Wheel
    const solarParts = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TWO_PI;
      const g = new THREE.BoxGeometry(74, 5, 165);
      g.translate(0, -(CFG.R_INNER + 56), (i % 2 ? 1 : -1) * 124);
      g.rotateZ(a);
      solarParts.push(cleanGeo(g));
    }
    const solarGeo = mergeGeometries(solarParts);

    // Sunlit Interior Green Habitat Band (visible through the glass vault in daylight!)
    const landProf = [[-220, 4], [0, 2], [220, 4]];
    const landGeo = cleanGeo(makeSweptRing(landProf, 64, false));

    // Translucent Vaulted Glass Sky Ceiling
    const glassProf = [];
    for (let j = 0; j <= 10; j++) {
      const a = Math.PI * (1 - j / 10);
      glassProf.push([Math.cos(a) * CFG.TUBE_HALF, 58 + Math.sin(a) * (CFG.ARCH_H - 58)]);
    }
    const glassGeo = cleanGeo(makeSweptRing(glassProf, 64, false));

    // Warm Inhabited City-Light Ring (glows through the glass ceiling at night!)
    const glowParts = [];
    for (let i = 0; i < 48; i++) {
      const a = ((i + 0.5) / 48) * TWO_PI;
      const g = new THREE.BoxGeometry(72, 16, 130);
      g.translate(0, -(Rm - 24), (i % 2 ? 1 : -1) * 76);
      g.rotateZ(a);
      glowParts.push(cleanGeo(g));
    }
    const glowGeo = mergeGeometries(glowParts);

    // Central Hub Cyan Docking Bore Rings (glows day & night!)
    const hubGeo = mergeGeometries([
      cleanGeo(new THREE.TorusGeometry(CFG.R_HUB_BORE + 4, 5.5, 6, 24).translate(0, 0, CFG.HUB_LEN * 0.49)),
      cleanGeo(new THREE.TorusGeometry(CFG.R_HUB_BORE + 4, 5.5, 6, 24).translate(0, 0, -CFG.HUB_LEN * 0.49)),
    ]);

    // 2. Curated Constellation of 6 Sister Stanford Toruses floating nearby!
    // Offsets are in world metres relative to the main Torus center (cx, cy, cz).
    const sisters = [
      { name: "Vesta",    dx:   7800, dy: 1900, dz:  -8600, yaw:  0.42, pitch:  0.22, sc: 1.00, spin:  0.014, ph: 0.4 },
      { name: "Solstice", dx:  -8800, dy: 2600, dz:   9400, yaw: -0.58, pitch: -0.18, sc: 0.96, spin: -0.012, ph: 1.7 },
      { name: "Aurelia",  dx:  12400, dy: 4600, dz:  10800, yaw:  1.12, pitch:  0.32, sc: 1.08, spin:  0.016, ph: 2.9 },
      { name: "Ceres",    dx: -14200, dy: 3500, dz: -11600, yaw: -0.95, pitch:  0.26, sc: 0.92, spin: -0.015, ph: 4.1 },
      { name: "Halcyon",  dx:  21800, dy: 6400, dz: -13200, yaw:  0.84, pitch: -0.24, sc: 1.14, spin:  0.011, ph: 5.2 },
      { name: "Arcadia",  dx:  17600, dy: 8200, dz:  24600, yaw: -1.32, pitch:  0.28, sc: 0.90, spin:  0.013, ph: 0.9 },
    ];
    const N = sisters.length;

    const fleetGrp = new THREE.Group();
    fleetGrp.name = "stanford-torus-fleet";
    fleetGrp.userData.keep = true;

    const mkInst = (geo, mat, order) => {
      const m = new THREE.InstancedMesh(geo, mat, N);
      m.frustumCulled = false;
      m.renderOrder = order;
      m.userData.keep = true;
      fleetGrp.add(m);
      return m;
    };

    const hullI  = mkInst(hullGeo,  fMats.hull,  -8.68);
    const steelI = mkInst(steelGeo, fMats.steel, -8.67);
    const solarI = mkInst(solarGeo, fMats.solar, -8.67);
    const landI  = mkInst(landGeo,  fMats.land,  -8.66);
    const glowI  = mkInst(glowGeo,  fMats.glow,  -8.65);
    const glassI = mkInst(glassGeo, fMats.glass, -8.63);
    const hubI   = mkInst(hubGeo,   fMats.hub,   -8.62);

    R.scene.add(fleetGrp);

    const _m = new THREE.Matrix4();
    const _pos = new THREE.Vector3();
    const _scl = new THREE.Vector3();
    const _q = new THREE.Quaternion();
    const _eul = new THREE.Euler(0, 0, 0, "YXZ");

    const updateMatrices = (t) => {
      for (let i = 0; i < N; i++) {
        const s = sisters[i];
        _pos.set(cx + s.dx, cy + s.dy, cz + s.dz);
        _eul.set(s.pitch, s.yaw, s.ph + t * s.spin, "YXZ");
        _q.setFromEuler(_eul);
        _scl.setScalar(s.sc);
        _m.compose(_pos, _q, _scl);
        hullI.setMatrixAt(i, _m);
        steelI.setMatrixAt(i, _m);
        solarI.setMatrixAt(i, _m);
        landI.setMatrixAt(i, _m);
        glowI.setMatrixAt(i, _m);
        glassI.setMatrixAt(i, _m);
        hubI.setMatrixAt(i, _m);
      }
      hullI.instanceMatrix.needsUpdate = true;
      steelI.instanceMatrix.needsUpdate = true;
      solarI.instanceMatrix.needsUpdate = true;
      landI.instanceMatrix.needsUpdate = true;
      glowI.instanceMatrix.needsUpdate = true;
      glassI.instanceMatrix.needsUpdate = true;
      hubI.instanceMatrix.needsUpdate = true;
    };
    updateMatrices(0);

    return {
      sisters,
      update(t, nightK) {
        updateMatrices(t);
        glowI.visible = nightK > 0.04;
        fMats.glow.color.setRGB(1.0, 0.86, 0.65).multiplyScalar(0.35 + nightK * 0.95);
        fMats.hub.opacity = 0.55 + nightK * 0.35;
      },
    };
  }
