  // ---------- A car for the sky city ----------
  // (2026-12-03, Steven: "Start the vehicle". Agreed order: layout, then
  // a vehicle with Rapier, then graphics; the graphics came first.) A small
  // car parked on the avenue just inside the Gate. Walk up to it and press
  // F (or tap Drive): W S drive and brake/reverse, A D steer, Space
  // handbrake, V inside or behind, R puts it back on its wheels, F gets
  // out when it's slow.
  //
  // Physics is Rapier (@dimforge/rapier3d-compat, from jsDelivr, ~4 MB
  // with its WebAssembly inside), loaded when you come within ~120 m of the
  // car, and only the city's: its own little world in the city's frame
  // (origin at the city's middle, x/z as the world's, y from the city
  // floor):
  // - the ground: one height grid on exactly the visible ground's grid
  //   (480 x 480 over 3 km), dipping into the rim tunnel's trench and down
  //   into the canal;
  // - every building (C.solid) a box, round things cylinders;
  // - every wall line (C.lines: parapets, quays, the tunnel) a thin box;
  // - the raised rim road from its own road surface (a triangle mesh);
  // - the canal's bridges, the dome's edge, the gatehouse, the ramp up to
  //   the bridge and the landing pad outside.
  // The car is Rapier's ray-cast vehicle: a 1.3 t box on four sprung
  // wheels, rear-wheel drive.
  function buildCityCar(env) {
    const { R, C, PAD } = env;
    const D = C.D, Pv = C.P;
    const toXZ = (u, v) => [D.x * u + Pv.x * v, D.y * u + Pv.y * v];
    const toUV = (x, z) => [x * D.x + z * D.y, x * Pv.x + z * Pv.y];
    const O = new THREE.Vector3(C.x, C.y, C.z); // the city's frame in the world
    const L = C.layout;
    const st = { ready: false, loading: false, failed: false, driving: false, near: false, view: 0, speed: 0, steer: 0, pos: new THREE.Vector3(), q: new THREE.Quaternion(), upsideT: 0 };
    const CAR = { M: 1300, F: 4800, VMAX: 58, LOCK: 0.55, HX: 0.95, HY: 0.38, HZ: 2.15, WX: 0.84, WZF: 1.38, WZR: -1.32, WR: 0.36, REST: 0.32 };

    const dials = { cv: document.createElement("canvas"), at: -1, tex: null };
    const wheelRig = new THREE.Group(), wheelSpin = new THREE.Group();
    // ---- The look: a low two-door, red, its lights on at night.
    const root = new THREE.Group();
    root.userData.keep = true;
    R.add(root);
    const paint = new THREE.MeshStandardMaterial({ color: 0xb8321f, roughness: 0.35, metalness: 0.55 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: 0.08, metalness: 0.6 });
    const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8 });
    const tyreM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
    const rimM = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.3, metalness: 0.9 });
    const headM = new THREE.MeshBasicMaterial({ color: 0xfff3d8 });
    const tailM = new THREE.MeshBasicMaterial({ color: 0xff2a14 });
    const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; root.add(o); return o; };
    // (Look-and-feel pass 2, 2026-12-04: it was a stack of boxes.) The body
    // from a side profile, extruded across the car with rounded edges: a
    // low nose, a long bonnet, a fastback cabin, wheel arches cut in; the
    // glasshouse above the waist as its own narrower piece, a painted roof
    // over it; lights as a bar at the back and two lamps at the front.
    const extrudeX = (shape, width, bevel) => {
      const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
      g.translate(0, 0, -width / 2);
      g.rotateY(-Math.PI / 2); // the profile's x becomes the car's +z (forward)
      g.computeVertexNormals();
      return g;
    };
    {
      const sh = new THREE.Shape();
      sh.moveTo(-2.18, 0.02);
      sh.lineTo(-1.76, 0.02);
      sh.absarc(-1.32, 0.03, 0.44, Math.PI, 0, true);
      sh.lineTo(0.94, 0.03);
      sh.absarc(1.38, 0.03, 0.44, Math.PI, 0, true);
      sh.lineTo(2.2, 0.03);
      sh.lineTo(2.27, 0.24);
      sh.quadraticCurveTo(2.26, 0.42, 2.04, 0.47);
      sh.lineTo(0.86, 0.6);
      sh.lineTo(-1.52, 0.6);
      sh.lineTo(-2.14, 0.56);
      sh.quadraticCurveTo(-2.26, 0.52, -2.25, 0.3);
      sh.lineTo(-2.18, 0.02);
      part(extrudeX(sh, 1.74, 0.07), paint, 0, 0, 0);
      const gl = new THREE.Shape();
      gl.moveTo(0.88, 0.58);
      gl.lineTo(0.16, 0.96);
      gl.quadraticCurveTo(-0.35, 1.02, -0.86, 0.95);
      gl.lineTo(-1.55, 0.58);
      gl.lineTo(0.88, 0.58);
      part(extrudeX(gl, 1.56, 0.05), glass, 0, 0, 0);
      const rf = new THREE.Shape();
      rf.moveTo(0.1, 0.975);
      rf.quadraticCurveTo(-0.35, 1.05, -0.8, 0.975);
      rf.lineTo(-0.78, 0.94);
      rf.quadraticCurveTo(-0.35, 1.0, 0.08, 0.94);
      rf.lineTo(0.1, 0.975);
      part(extrudeX(rf, 1.6, 0.03), paint, 0, 0.01, 0);
      // the dark insides of the arches, between the wheels
      for (const z of [CAR.WZF, CAR.WZR]) part(new THREE.BoxGeometry(1.2, 0.5, 0.95), black, 0, 0.22, z);
      // bumpers' lower lips, mirrors, plates
      part(new THREE.BoxGeometry(1.8, 0.1, 0.16), black, 0, 0.06, 2.2);
      part(new THREE.BoxGeometry(1.8, 0.1, 0.16), black, 0, 0.06, -2.2);
      for (const s2 of [-1, 1]) part(new THREE.BoxGeometry(0.1, 0.09, 0.2), paint, s2 * 0.98, 0.68, 0.72);
      const plate = new THREE.MeshStandardMaterial({ color: 0xf1efe8, roughness: 0.6 });
      part(new THREE.BoxGeometry(0.5, 0.12, 0.02), plate, 0, 0.2, -2.29);
      part(new THREE.BoxGeometry(0.5, 0.12, 0.02), plate, 0, 0.17, 2.3);
      for (const s2 of [-1, 1]) {
        const h = part(new THREE.BoxGeometry(0.44, 0.12, 0.08), headM, s2 * 0.6, 0.37, 2.22);
        h.rotation.y = s2 * 0.12;
      }
      part(new THREE.BoxGeometry(1.5, 0.07, 0.04), tailM, 0, 0.47, -2.24);
      // The inside (look-and-feel pass 10, 2026-12-04: from the seat you
      // saw the top of a red block and the roof's underside): a dark tub
      // over the body's top, two seats, a dashboard with live dials, a
      // steering wheel that turns, the windscreen's pillars, a mirror.
      const trim = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.85 });
      const seatM = new THREE.MeshStandardMaterial({ color: 0x2a2523, roughness: 0.9 });
      part(new THREE.BoxGeometry(1.74, 0.03, 2.3), trim, 0, 0.69, -0.35).castShadow = false; // (over the body's top, which its rounded edge lifts to 0.67)
      for (const x of [0.38, -0.38]) {
        part(new THREE.BoxGeometry(0.5, 0.12, 0.5), seatM, x, 0.68, -0.25).castShadow = false;
        const back = part(new THREE.BoxGeometry(0.5, 0.6, 0.12), seatM, x, 0.95, -0.55);
        back.rotation.x = -0.2;
        back.castShadow = false;
      }
      const dash = part(new THREE.BoxGeometry(1.62, 0.16, 0.42), trim, 0, 0.7, 0.62);
      dash.castShadow = false;
      // the pillars either side of the windscreen, and along the roof's edges
      for (const x of [0.76, -0.76]) {
        const pl = part(new THREE.BoxGeometry(0.06, 0.48, 0.07), trim, x, 0.79, 0.52);
        pl.rotation.x = -0.92;
        pl.castShadow = false;
        part(new THREE.BoxGeometry(0.05, 0.05, 1.0), trim, x, 0.95, -0.35).castShadow = false;
      }
      part(new THREE.BoxGeometry(0.22, 0.06, 0.03), trim, 0, 0.92, 0.2).castShadow = false; // mirror
      // the dials: drawn into a little canvas a few times a second while you drive
      dials.cv.width = 256; dials.cv.height = 96;
      dials.tex = new THREE.CanvasTexture(dials.cv);
      dials.tex.colorSpace = THREE.SRGBColorSpace;
      const face = part(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshBasicMaterial({ map: dials.tex, toneMapped: false }), 0.38, 0.79, 0.46);
      face.rotation.set(-0.35, Math.PI, 0);
      face.rotation.order = "YXZ";
      face.castShadow = false;
      const hood = part(new THREE.BoxGeometry(0.5, 0.05, 0.16), trim, 0.38, 0.88, 0.48);
      hood.castShadow = false;
      // the wheel: a rim and a hub, on its column
      wheelRig.position.set(0.38, 0.64, 0.34);
      wheelRig.rotation.x = -0.35;
      root.add(wheelRig);
      const rimG = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 8, 28), trim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12).rotateX(Math.PI / 2), trim);
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.025, 0.02), trim);
      wheelSpin.add(rimG, hub, spoke);
      wheelRig.add(wheelSpin);
    }
    const wheels = [];
    for (const [x, z] of [[CAR.WX, CAR.WZF], [-CAR.WX, CAR.WZF], [CAR.WX, CAR.WZR], [-CAR.WX, CAR.WZR]]) {
      const w = new THREE.Group();
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(CAR.WR, CAR.WR, 0.26, 20).rotateZ(Math.PI / 2), tyreM);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(CAR.WR * 0.62, CAR.WR * 0.62, 0.27, 10).rotateZ(Math.PI / 2), rimM);
      tyre.castShadow = true;
      w.add(tyre, rim);
      w.position.set(x, 0, z);
      root.add(w);
      wheels.push(w);
    }

    // ---- Where the ground is (the city's frame), as the visible ground has it.
    const groundAt = (x, z) => {
      const [u, v] = toUV(x, z);
      const r = Math.hypot(u, v);
      if (r > C.R) return 0;
      if (C.inRim(u, v)) { const h = C.hR(Math.atan2(v, u)); if (h < -0.3) return h; }
      if (C.canalD(u, v) < C.canalW) return -2.6;
      return C.H(u, v) + 0.04;
    };
    // Parked on the avenue, just in from the foot of the ramp, facing in.
    const spawnUV = [C.R - 350, -12];
    const spawn = () => {
      const [x, z] = toXZ(...spawnUV);
      st.pos.set(x, groundAt(x, z) + 0.75, z);
      st.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-D.x, -D.y)); // facing -u, into the city
    };
    spawn();

    // ---- Rapier.
    let RAPIER = null, world = null, body = null, vc = null, acc = 0;
    const lastGood = { pos: new THREE.Vector3(), q: new THREE.Quaternion(), t: 0 };
    async function init() {
      if (st.loading) return;
      st.loading = true;
      try {
        const mod = await import("@dimforge/rapier3d-compat");
        RAPIER = mod.default ?? mod;
        await (mod.init ?? RAPIER.init)();
        world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
        world.timestep = 1 / 60;
        const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
        const put = (desc) => world.createCollider(desc.setFriction(0.9), fixed);
        const qY = (a) => { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a); return { x: q.x, y: q.y, z: q.z, w: q.w }; };
        // the ground, on the visible ground's own grid; which way round
        // Rapier lays the heights is checked against a known point below
        const SEG = 480, N1 = SEG + 1, S = 2 * C.R;
        const fill = (rowsAlongZ) => {
          const h = new Float32Array(N1 * N1);
          for (let i = 0; i < N1; i++) for (let j = 0; j < N1; j++) {
            const x = -C.R + (j / SEG) * S, z = -C.R + (i / SEG) * S;
            h[rowsAlongZ ? i + j * N1 : j + i * N1] = groundAt(x, z);
          }
          return h;
        };
        const ray = new RAPIER.Ray({ x: 0, y: 500, z: 0 }, { x: 0, y: -1, z: 0 });
        const probe = (x, z) => { ray.origin = { x, y: 500, z }; const hit = world.castRay(ray, 1000, true); return hit ? 500 - hit.timeOfImpact : null; };
        const [hx, hz] = toXZ(L.HILL.c[0] + 120, L.HILL.c[1] - 60);
        let groundC = null;
        for (const order of [true, false]) {
          groundC = put(RAPIER.ColliderDesc.heightfield(SEG, SEG, fill(order), { x: S, y: 1, z: S }));
          world.step(); // (ray queries see a new shape only after a step)
          const got = probe(hx, hz), want = groundAt(hx, hz);
          console.info(`city car: ground grid ${order ? 'rows along z' : 'rows along x'}: ${got} vs ${want.toFixed(2)}`);
          if (got !== null && Math.abs(got - want) < 0.5) break;
          world.removeCollider(groundC, false);
          groundC = null;
        }
        if (!groundC) throw new Error("the ground grid didn't line up");
        // buildings
        for (const o of C.solid) {
          const pts = o.c.map(([u, v]) => toXZ(u, v));
          const hy = Math.max(0.5, (o.t - o.b) / 2), cy = (o.t + o.b) / 2;
          const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
          if (pts.length === 4) {
            const ex = pts[1][0] - pts[0][0], ez = pts[1][1] - pts[0][1], fx = pts[3][0] - pts[0][0], fz = pts[3][1] - pts[0][1];
            put(RAPIER.ColliderDesc.cuboid(Math.hypot(ex, ez) / 2, hy, Math.hypot(fx, fz) / 2).setTranslation(cx, cy, cz).setRotation(qY(Math.atan2(-ez, ex))));
          } else {
            const rad = pts.reduce((s, p) => s + Math.hypot(p[0] - cx, p[1] - cz), 0) / pts.length;
            put(RAPIER.ColliderDesc.cylinder(hy, rad).setTranslation(cx, cy, cz));
          }
        }
        // wall lines
        const wall = (x0, z0, x1, z1, lo, hi, th = 0.3) => {
          const len = Math.hypot(x1 - x0, z1 - z0);
          if (len < 0.05 || hi - lo < 0.05) return;
          put(RAPIER.ColliderDesc.cuboid(len / 2, (hi - lo) / 2, th / 2).setTranslation((x0 + x1) / 2, (lo + hi) / 2, (z0 + z1) / 2).setRotation(qY(Math.atan2(-(z1 - z0), x1 - x0))));
        };
        for (const [u0, v0, u1, v1, lo, hi] of C.lines) wall(...toXZ(u0, v0), ...toXZ(u1, v1), lo, hi);
        // the dome's edge, bar the way in
        for (let k = 0; k < 96; k++) {
          const a0 = (k / 96) * Math.PI * 2, a1 = ((k + 1) / 96) * Math.PI * 2, rr = C.R - 6;
          if (Math.cos((a0 + a1) / 2) > 0.995) continue;
          wall(...toXZ(Math.cos(a0) * rr, Math.sin(a0) * rr), ...toXZ(Math.cos(a1) * rr, Math.sin(a1) * rr), -2, 40, 1);
        }
        // the raised rim road, from its road surface
        // and the tunnel's lid (the promenade over it)
        for (const g of [C.rimRoadGeo, C.rimLidGeo]) if (g) put(RAPIER.ColliderDesc.trimesh(new Float32Array(g.attributes.position.array), new Uint32Array(g.index.array)));
        // street lamps and tree trunks (look-and-feel pass 2: you drove through them)
        for (const [u, v] of C.lampPts || []) { const [x, z] = toXZ(u, v); put(RAPIER.ColliderDesc.cylinder(4, 0.16).setTranslation(x, groundAt(x, z) + 4, z)); }
        for (const [u, v] of C.treePts || []) { const [x, z] = toXZ(u, v); put(RAPIER.ColliderDesc.cylinder(2.5, 0.3).setTranslation(x, groundAt(x, z) + 2.5, z)); }
        // the canal's bridges (decks 0.35 up)
        for (const b of C.bridges) {
          const [x, z] = toXZ(b.u, b.v), [ex, ez] = toXZ(Math.cos(b.a), Math.sin(b.a));
          put(RAPIER.ColliderDesc.cuboid(b.hx, 0.35, b.hy).setTranslation(x, 0, z).setRotation(qY(Math.atan2(-ez, ex))));
        }
        // the ramp, the bridge out, the landing pad, the gatehouse (in the
        // pad's u/v frame, as 33-skycity.js buildCityPad draws them)
        {
          const Y = PAD.y - C.y, half = PAD.half, BW = 3.5, padU = C.R + 118, r0 = C.R - 310, r1 = C.R - 30, rot = Math.atan2(-D.y, D.x);
          const box = (u0, u1, v0, v1, y0, y1) => { const [x, z] = toXZ((u0 + u1) / 2, (v0 + v1) / 2); put(RAPIER.ColliderDesc.cuboid((u1 - u0) / 2, (y1 - y0) / 2, (v1 - v0) / 2).setTranslation(x, (y0 + y1) / 2, z).setRotation(qY(rot))); };
          box(padU - half, padU + half, -half, half, Y - 1.2, Y);
          box(r1, padU - half, -BW, BW, Y - 0.8, Y);
          const len = r1 - r0, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, Math.atan2(Y, len)));
          const [rx, rz] = toXZ((r0 + r1) / 2, 0);
          put(RAPIER.ColliderDesc.cuboid(Math.hypot(len, Y) / 2, 0.4, BW).setTranslation(rx, Y / 2 - 0.4, rz).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
          for (const s of [-1, 1]) box(r1, padU - half, s * BW - 0.1, s * BW + 0.1, Y, Y + 1); // the bridge's rails
          for (const [u0, u1, v0, v1] of [[padU - half, padU + half, -half - 0.2, -half], [padU - half, padU + half, half, half + 0.2], [padU + half, padU + half + 0.2, -half, half], [padU - half - 0.2, padU - half, -half, -BW], [padU - half - 0.2, padU - half, BW, half]]) box(u0, u1, v0, v1, Y, Y + 1.2);
          // the Gate's portal: pylons, lintel, the sill under the bridge
          const PU = C.R - 7, PV = 21;
          for (const s of [-1, 1]) box(PU - 3.6, PU + 3.6, s * PV - 3.6, s * PV + 3.6, -14, 58);
          box(PU - 2, PU + 2, -PV, PV, 38, 45);
          box(C.R - 16, C.R + 2, -PV + 2, PV - 2, -2, Y - 1.4);
        }
        // the car
        body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(st.pos.x, st.pos.y, st.pos.z).setRotation({ x: st.q.x, y: st.q.y, z: st.q.z, w: st.q.w }).setCanSleep(false).setLinearDamping(0.05).setAngularDamping(0.4));
        const I = (a, b) => (CAR.M / 12) * (a * a + b * b);
        world.createCollider(RAPIER.ColliderDesc.cuboid(CAR.HX, CAR.HY, CAR.HZ).setTranslation(0, 0.45, 0).setFriction(0.3).setRestitution(0.05)
          .setMassProperties(CAR.M, { x: 0, y: 0.05, z: 0.05 }, { x: I(0.8, 4.3), y: I(1.9, 4.3), z: I(1.9, 0.8) }, { x: 0, y: 0, z: 0, w: 1 }), body);
        vc = world.createVehicleController(body);
        vc.indexUpAxis = 1;
        vc.setIndexForwardAxis = 2;
        for (const [x, z] of [[CAR.WX, CAR.WZF], [-CAR.WX, CAR.WZF], [CAR.WX, CAR.WZR], [-CAR.WX, CAR.WZR]]) {
          const i = vc.numWheels();
          vc.addWheel({ x, y: 0.35, z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, CAR.REST, CAR.WR);
          vc.setWheelSuspensionStiffness(i, 32);
          vc.setWheelSuspensionCompression(i, 3.2);
          vc.setWheelSuspensionRelaxation(i, 4.0);
          vc.setWheelMaxSuspensionForce(i, 40000);
          vc.setWheelMaxSuspensionTravel(i, 0.3);
          vc.setWheelFrictionSlip(i, i < 2 ? 2.6 : 2.3);
          vc.setWheelSideFrictionStiffness(i, 1.0);
        }
        st.ready = true;
      } catch (e) {
        st.failed = true;
        console.warn("City car unavailable:", e && e.message);
      }
    }

    // ---- One physics step (1/60 s), with the driver's hands on it.
    const fwd = new THREE.Vector3(), up = new THREE.Vector3();
    function physics(dt, input) {
      const v = vc.currentVehicleSpeed(); // m/s along the car, + forward
      st.speed = v;
      const pedal = input ? input.pedal : 0;
      // Steering: fewer degrees the faster it goes; eased in.
      const lock = CAR.LOCK / (1 + Math.abs(v) / 14);
      const want = -(input ? input.steer : 0) * lock; // (+ turns left in Rapier's frame)
      st.steer += (want - st.steer) * Math.min(1, dt * 7);
      vc.setWheelSteering(0, st.steer);
      vc.setWheelSteering(1, st.steer);
      // Drive, brake: the pedal against the way it's rolling brakes.
      const braking = pedal !== 0 && v * pedal < -0.5;
      const top = pedal > 0 ? CAR.VMAX : 12; // reverse is slow
      const pull = braking ? 0 : pedal * CAR.F * Math.max(0, 1 - Math.abs(v) / top);
      for (const i of [2, 3]) vc.setWheelEngineForce(i, pull);
      const hand = input && input.brake;
      for (let i = 0; i < 4; i++) vc.setWheelBrake(i, braking ? 28 : hand && i >= 2 ? 60 : pedal === 0 ? 1.2 : 0);
      vc.updateVehicle(dt);
      world.step();
      // for the sound: the throttle, how much it's sliding sideways, knocks
      const lv = body.linvel();
      tmp.set(1, 0, 0).applyQuaternion(body.rotation());
      st.slide = Math.abs(lv.x * tmp.x + lv.y * tmp.y + lv.z * tmp.z);
      st.throttle = Math.abs(pedal) * (braking ? 0 : 1);
      st.skid = braking && Math.abs(v) > 6 ? 1 : hand && Math.abs(v) > 4 ? 0.8 : 0;
      const sp = Math.hypot(lv.x, lv.y, lv.z);
      if (st.lastSp - sp > 4) st.knock = Math.max(st.knock || 0, Math.min(1, (st.lastSp - sp) / 14));
      st.lastSp = sp;
    }

    function readPose() {
      const t = body.translation(), r = body.rotation();
      st.pos.set(t.x, t.y, t.z);
      st.q.set(r.x, r.y, r.z, r.w);
    }
    function place(pos, q) {
      body.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true);
      body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
    // Back on its wheels where it is (or where it last was fine, if that's
    // somewhere it can't be: in a wall or fallen through).
    function reset(useLast) {
      if (!body) return;
      readPose();
      fwd.set(0, 0, 1).applyQuaternion(st.q);
      const yaw = Math.atan2(fwd.x, fwd.z);
      const p = useLast && lastGood.t ? lastGood.pos.clone() : st.pos.clone();
      p.y = groundAt(p.x, p.z) + 1.2;
      place(p, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
    }

    // ---- Getting in and out.
    function board() {
      if (st.driving) {
        if (Math.abs(st.speed) > 2.5) { toast("Slow down first", "Stop, then F to get out"); return; }
        st.driving = false;
        // out on the driver's side
        const side = new THREE.Vector3(1.9, 0, 0).applyQuaternion(st.q).add(st.pos);
        me.x = side.x + O.x;
        me.z = side.z + O.z;
        me.y = groundAt(side.x, side.z) + O.y;
        fwd.set(0, 0, 1).applyQuaternion(st.q);
        me.yaw = Math.atan2(-fwd.x, -fwd.z);
        me.pitch = 0;
        hud(false);
        return;
      }
      if (!st.near) return;
      if (!st.ready) { toast("Starting it up", st.failed ? "The car couldn't load (no connection?)" : "One moment…"); init(); return; }
      st.driving = true;
      st.view = 0;
      camInit = false;
      toast("City car", TOUCH ? "Stick to drive · Brake button" : "W S drive · A D steer · Space handbrake · V view · R reset · F get out");
    }

    // ---- The camera: behind and above, swinging round after it; or the driver's seat.
    const camPos = new THREE.Vector3(), tmp = new THREE.Vector3();
    let camInit = false;
    function view() {
      fwd.set(0, 0, 1).applyQuaternion(st.q);
      up.set(0, 1, 0).applyQuaternion(st.q);
      const world = tmp.copy(st.pos).add(O);
      if (st.view === 1) {
        const seat = new THREE.Vector3(0.38, 0.86, -0.12).applyQuaternion(st.q).add(world); // (below the roof now: it was in it)
        return { x: seat.x, y: seat.y, z: seat.z, yaw: Math.atan2(-fwd.x, -fwd.z), pitch: Math.asin(THREE.MathUtils.clamp(fwd.y, -1, 1)) - 0.05, roll: 0, fov: 1 + Math.min(0.15, Math.abs(st.speed) * 3.6 / 1100) };
      }
      const flat = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
      const want = world.clone().addScaledVector(flat, -7.5).add(new THREE.Vector3(0, 2.7, 0));
      const g = groundAt(want.x - O.x, want.z - O.z) + O.y + 1;
      if (want.y < g) want.y = g;
      if (!camInit) { camPos.copy(want); camInit = true; }
      camPos.lerp(want, 0.14);
      const look = world.clone().addScaledVector(flat, 3).add(new THREE.Vector3(0, 1.1, 0)).sub(camPos);
      // the faster, the wider the view and the more it trembles
      const kmh = Math.abs(st.speed) * 3.6, sh = Math.max(0, kmh - 90) / 3000 + (st.knock || 0) * 0.05;
      return { x: camPos.x + (Math.random() - 0.5) * sh, y: camPos.y + (Math.random() - 0.5) * sh, z: camPos.z, yaw: Math.atan2(-look.x, -look.z), pitch: Math.atan2(look.y, Math.hypot(look.x, look.z)), roll: 0, fov: 1 + Math.min(0.2, kmh / 900) };
    }

    // ---- Speed, on screen while you drive.
    const hudEl = document.createElement("div");
    hudEl.style.cssText = "position:fixed;left:50%;bottom:64px;transform:translateX(-50%);font:600 22px/1 system-ui,sans-serif;color:#fff;text-shadow:0 1px 4px #000a;pointer-events:none;display:none;letter-spacing:0.02em";
    document.body.appendChild(hudEl);
    let hudOn = false;
    function hud(on) {
      if (on !== hudOn) { hudOn = on; hudEl.style.display = on ? "block" : "none"; }
      if (on) hudEl.textContent = `${Math.round(Math.abs(st.speed) * 3.6)} km/h  ·  ${st.speed < -0.5 ? "R" : gear + 1}`;
    }

    // ---- The car on screen: body and wheels where physics has them.
    const wq = new THREE.Quaternion(), wv = new THREE.Vector3();
    function pose() {
      root.position.copy(st.pos).add(O);
      root.quaternion.copy(st.q);
      for (let i = 0; i < 4; i++) {
        const w = wheels[i];
        if (vc) {
          const len = vc.wheelSuspensionLength(i) ?? CAR.REST;
          w.position.y = 0.35 - len;
          w.quaternion.setFromAxisAngle(wv.set(0, 1, 0), i < 2 ? st.steer : 0).multiply(wq.setFromAxisAngle(wv.set(1, 0, 0), vc.wheelRotation(i) ?? 0));
        } else w.position.y = 0.35 - CAR.REST;
      }
      // the steering wheel turns with the front wheels (about 6 times more)
      wheelSpin.rotation.z = -st.steer * 6;
      if (st.driving && st.view === 1 && performance.now() / 1000 - dials.at > 0.1) {
        dials.at = performance.now() / 1000;
        const g = dials.cv.getContext("2d"), kmh = Math.abs(st.speed) * 3.6;
        g.fillStyle = "#08090b"; g.fillRect(0, 0, 256, 96);
        const dial = (cx, val, max, label, red) => {
          g.strokeStyle = "#3a3d44"; g.lineWidth = 6; g.beginPath(); g.arc(cx, 54, 34, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
          if (red) { g.strokeStyle = "#a83224"; g.beginPath(); g.arc(cx, 54, 34, Math.PI * (0.8 + 1.4 * red), Math.PI * 2.2); g.stroke(); }
          const a = Math.PI * (0.8 + 1.4 * Math.min(1, val / max));
          g.strokeStyle = "#ff8a3a"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, 54); g.lineTo(cx + Math.cos(a) * 30, 54 + Math.sin(a) * 30); g.stroke();
          g.fillStyle = "#cfd3d8"; g.font = "bold 10px system-ui, sans-serif"; g.textAlign = "center"; g.fillText(label, cx, 88);
        };
        dial(52, kmh, 220, "km/h");
        dial(204, rpm, 7000, "rpm x1000", 6200 / 7000);
        g.fillStyle = "#f0f2f4"; g.font = "bold 22px system-ui, sans-serif"; g.textAlign = "center";
        g.fillText(`${Math.round(kmh)}`, 128, 46);
        g.fillStyle = "#ffb070"; g.font = "bold 16px system-ui, sans-serif";
        g.fillText(st.speed < -0.5 ? "R" : `${gear + 1}`, 128, 70);
        dials.tex.needsUpdate = true;
      }
      const night = C.cityU.uNight.value;
      headM.color.setRGB(1, 0.95, 0.85).multiplyScalar(0.6 + night * 2.2);
      tailM.color.setRGB(1, 0.16, 0.08).multiplyScalar((0.5 + night * 1.5) * (st.skid > 0 || (st.throttle === 0 && st.driving && Math.abs(st.speed) > 1) ? 2.2 : 1));
      // the headlights' pool on the road ahead after dark
      fwd.set(0, 0, 1).applyQuaternion(st.q);
      const ax = st.pos.x + fwd.x * 9, az = st.pos.z + fwd.z * 9;
      beam.position.set(ax + O.x, groundAt(ax, az) + O.y + 0.06, az + O.z);
      beam.rotation.y = Math.atan2(fwd.x, fwd.z);
      beamM.opacity = night * 0.4;
      beam.visible = night > 0.02;
    }
    const beamM = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff1d6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(7, 15).rotateX(-Math.PI / 2), beamM);
    beam.frustumCulled = false;
    R.add(beam);

    // ---- Its sound: an engine that climbs through five gears (two
    // oscillators at the firing rate, filtered, louder on the throttle),
    // tyres squealing when it slides or locks up, wind with speed, a thud
    // when it hits something. Only while you're driving.
    const GEARS = [13, 23, 34, 46, 60]; // m/s at the top of each
    let snd = null, gear = 0, rpm = 900;
    function sound(dt) {
      if (!audio || audio.ctx.state !== "running") return;
      const ctx = audio.ctx, now = ctx.currentTime;
      if (!snd) {
        const bus = ctx.createGain(); bus.gain.value = 0; bus.connect(audio.master);
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.Q.value = 2;
        const o1 = ctx.createOscillator(); o1.type = "sawtooth";
        const o2 = ctx.createOscillator(); o2.type = "square";
        const g1 = ctx.createGain(); g1.gain.value = 0.5;
        const g2 = ctx.createGain(); g2.gain.value = 0.18;
        o1.connect(g1).connect(lp); o2.connect(g2).connect(lp);
        const eng = ctx.createGain(); eng.gain.value = 0;
        lp.connect(eng).connect(bus);
        const noise = (type, f, q) => { const n = ctx.createBufferSource(); n.buffer = audio.noise; n.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; n.connect(fl).connect(g).connect(bus); n.start(); return g; };
        const tyres = noise("bandpass", 1100, 6), wind = noise("lowpass", 450, 0.7), thud = noise("lowpass", 180, 0.8);
        o1.start(); o2.start();
        snd = { bus, lp, o1, o2, eng, tyres, wind, thud };
      }
      const on = st.driving ? 1 : 0, v = Math.abs(st.speed);
      // the gearbox: up near the top of a gear, down when it falls well below
      if (gear < GEARS.length - 1 && v > GEARS[gear] * 0.95) gear++;
      if (gear > 0 && v < GEARS[gear - 1] * 0.6) gear--;
      const lo = gear ? GEARS[gear - 1] * 0.55 : 0;
      const target = 900 + Math.max(0, Math.min(1, (v - lo) / (GEARS[gear] - lo))) * 5600 + (st.throttle || 0) * (v < 2 ? 1800 : 300);
      rpm += (target - rpm) * Math.min(1, dt * 7);
      const f = rpm / 30; // a four-cylinder's firing rate
      snd.bus.gain.setTargetAtTime(on * 0.55, now, 0.2);
      snd.o1.frequency.setTargetAtTime(f, now, 0.03);
      snd.o2.frequency.setTargetAtTime(f * 0.5, now, 0.03);
      snd.lp.frequency.setTargetAtTime(500 + (st.throttle || 0) * 1700 + rpm * 0.12, now, 0.05);
      snd.eng.gain.setTargetAtTime(0.1 + (st.throttle || 0) * 0.16, now, 0.05);
      const slide = Math.max(Math.min(1, Math.max(0, (st.slide || 0) - 3) / 6), st.skid || 0) * Math.min(1, v / 5);
      snd.tyres.gain.setTargetAtTime(slide * 0.22, now, 0.04);
      snd.wind.gain.setTargetAtTime(Math.min(0.35, (v / 55) ** 2 * 0.35), now, 0.2);
      if (st.knock > 0.05) {
        snd.thud.gain.cancelScheduledValues(now);
        snd.thud.gain.setValueAtTime(st.knock * 1.2, now);
        snd.thud.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        st.knock = 0;
      }
    }

    // Put it somewhere (city u, v; heading along +u turned by `a`), at rest.
    function teleport(u, v, a = 0) {
      if (!body) return;
      const [x, z] = toXZ(u, v), [fx, fz] = toXZ(Math.cos(a), Math.sin(a));
      place(new THREE.Vector3(x, groundAt(x, z) + 1.0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(fx, fz)));
      readPose();
    }
    return {
      st, root, board, view, reset, init, teleport,
      get label() { return st.driving ? "Get out" : st.near ? "Drive" : ""; },
      // the core hands over the controls while you're in it
      drive(dt, input) {
        if (!st.driving || !st.ready) return false;
        acc = Math.min(acc + dt, 4 / 60);
        while (acc >= 1 / 60) { physics(1 / 60, input); acc -= 1 / 60; }
        readPose();
        me.x = st.pos.x + O.x;
        me.z = st.pos.z + O.z;
        me.y = st.pos.y + O.y;
        return true;
      },
      update(t, dt, here) {
        // load the physics when you come near; offer the car when you're by it
        const dx = me.x - (st.pos.x + O.x), dz = me.z - (st.pos.z + O.z), dy = me.y - (st.pos.y + O.y);
        const d = Math.hypot(dx, dz);
        if (!st.ready && !st.loading && d < 120 && Math.abs(dy) < 60) init();
        const was = st.near;
        st.near = !st.driving && here && d < 4 && Math.abs(dy) < 3;
        if (st.near && !was) toast("City car", TOUCH ? "Tap Drive to get in" : "Press F to drive");
        if (st.ready && !st.driving) {
          // parked: let it settle on its wheels
          physics(Math.min(dt, 1 / 30), null);
          readPose();
        }
        if (st.ready) {
          // fallen through, or on its roof for a while: back on its wheels
          up.set(0, 1, 0).applyQuaternion(st.q);
          st.upsideT = up.y < 0.3 ? st.upsideT + dt : 0;
          const g = groundAt(st.pos.x, st.pos.z);
          if (st.pos.y < g - 6 && st.pos.y < PAD.y - C.y - 6) reset(true);
          else if (st.upsideT > 2.5) { st.upsideT = 0; reset(false); }
          else if (up.y > 0.8 && t - lastGood.t > 1) { lastGood.pos.copy(st.pos); lastGood.q.copy(st.q); lastGood.t = t; }
        }
        // driving in through the Gate's portal: a welcome (look-and-feel pass 9)
        if (st.driving) {
          const [u] = toUV(st.pos.x, st.pos.z), side = u < C.R - 7;
          if (st.inside === false && side) toast("Sky City", "Through the Gate · the avenue runs straight to the plaza and the Seven Spires");
          st.inside = side;
        }
        pose();
        sound(dt);
        hud(st.driving && here);
      },
    };
  }
