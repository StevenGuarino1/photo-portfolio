  // ---------- The truck ----------
  // Parked on the forecourt outside (Steven, 2026-11-30: "something very
  // big, but it also gets very fast... a real vehicle... I want momentum and
  // weight to it"). A racing truck of the kind run in the FIA European Truck
  // Racing Championship: a two-axle tractor unit, no trailer. The numbers it
  // drives by come from that class: at least 5,300 kg, around 1,100 hp from a
  // turbo diesel (taken here as 820 kW), and a speed limiter at 160 km/h
  // that the rules require. It wears a number and a livery, no maker's
  // badges.
  //
  // How it drives, and why it's easy at speed:
  // - Pulling away, the driven axle's grip is the limit (about 34 kN, so
  //   ~6 m/s²); past ~24 m/s it's the engine's power (P = F·v). Air drag
  //   (½ρ·CdA·v², CdA 4.6 m²) and rolling resistance take their share, and
  //   hills push back with m·g·grade. Measured: 5.2 s to 100 km/h, 10.9 to
  //   160; from 160 it stops in about 5 s on tarmac.
  // - Eight gears, shifted for you: a fifth of a second of reduced drive on
  //   each upshift, which you hear and feel.
  // - Checked by driving it hands off, flat out, for 2.5 km of bends: it
  //   stayed within 1.5 m of the centre line, pulling at most 4.7 m/s².
  // - Steering asks for a curvature, never more than the tyres can hold
  //   (7.5 m/s² sideways on tarmac) at the speed you're doing: full lock at
  //   160 km/h is a 260 m radius, so it can't spin. The truck takes a
  //   moment to answer the wheel (longer the faster it goes): that lag, the
  //   body rolling on its springs and the camera swinging behind are the
  //   weight.
  // - On the road it helps: it follows the bend you're in, and with your
  //   hands off it lines itself up with the road. Off the tarmac the help
  //   fades and gravel and grass drag at it.
  // - It bumps off the building and trees, and scrapes along the guardrails
  //   on the outside of the bends instead of going through them.
  //
  // Rockets (Steven, 2026-11-30: "if you press shift rockets come out of
  // the side and it speeds up significantly"). Not part of the real class,
  // obviously. Hold Shift (or the Boost button on a phone): two pods slide
  // out of the bodywork behind the cab and light, 48 kN between them (about
  // 9 m/s² more on 5.3 t), past the limiter up to 250 km/h, tapering off
  // over the last 10 km/h. A tank lasts 5 s and refills in 10 when you
  // let go. Measured: 160 to 200 km/h in 1.6 s; boosting over and over
  // for 7 km hands off, it never left the tarmac. Above 160 the fins on the pods press it down (grip rising to
  // 1.6×, like a wing's downforce, which grows with speed), so the tightest
  // bends, ~400 m, can still just be held at 250: v²/r = 69.4² / 400 =
  // 12 m/s² against 7.5 × 1.6. Push harder and it scrubs speed or rides the
  // guardrail, as before.

  const TRUCK = {
    THRUST: 48000, // N, both rockets
    BOOST_TOP: 250 / 3.6,
    BURN: 5, // seconds a full tank lasts
    REFILL: 10, // seconds to refill it
    M: 5300, // kg
    P: 820e3, // W
    VMAX: 160 / 3.6, // the limiter, m/s
    WB: 3.9, // wheelbase, m
    KD: 0.5 * 1.2 * 4.6, // ½ρ·CdA
    TRACTION: 0.55 * 5300 * 9.81 * 1.2, // driven axle's share of the weight × grip of racing tyres
    GEARS: [7, 9.3, 12.2, 16, 21, 27, 34.5, 44.6], // m/s at the top of each gear
    RPM_TOP: 2500,
    LOCK: 0.55, // most the front wheels turn, radians
    SURF: {
      concrete: { roll: 0.008, grip: 7.5, brake: 8.5 },
      gravel: { roll: 0.03, grip: 5.5, brake: 6 },
      grass: { roll: 0.075, grip: 4.5, brake: 5 },
    },
  };

  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // `env`: the outside's road functions (heading, kappa, across, rail ...),
  // plus ground(x, z), kind(x, z) and the nearby tree trunks.
  function makeTruck(R, env, at) {
    const S = TRUCK;
    const G = 9.81;
    const root = new THREE.Group(); // where it is and which way it points
    const tilt = new THREE.Group(); // lying on the ground under it
    const body = new THREE.Group(); // leaning on its springs
    root.add(tilt);
    tilt.add(body);
    R.add(root);

    // ---------- The model ----------
    // Local axes: +z forward, +x the left side (the driver's side), y up.
    // 6 m long, 2.55 m wide, the cab roof 3.1 m up.
    const paint = new THREE.MeshStandardMaterial({ color: 0xc23a1c, roughness: 0.32, metalness: 0.25 });
    const white = new THREE.MeshStandardMaterial({ color: 0xefeee8, roughness: 0.35, metalness: 0.1 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.6 });
    const black = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.85 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xb4b8bc, roughness: 0.35, metalness: 0.6 });
    const lamp = new THREE.MeshBasicMaterial({ color: 0xfff4dc, toneMapped: false });
    const red = new THREE.MeshBasicMaterial({ color: 0xb01010, toneMapped: false });
    const amber = new THREE.MeshBasicMaterial({ color: 0xff9a2a, toneMapped: false });
    const parts = new Map();
    const put = (mat, geo, x, y, z, rx = 0, ry = 0, rz = 0) => {
      if (rx || ry || rz) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
      geo.translate(x, y, z);
      if (!parts.has(mat)) parts.set(mat, []);
      parts.get(mat).push(geo);
    };
    const box = (mat, w, h, d, x, y, z, rx, ry, rz) => put(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
    // A box whose top slopes from `yf` at the front to `yb` at the back.
    const wedge = (mat, w, d, y0, yf, yb, x, z) => {
      const g = new THREE.BoxGeometry(w, 1, d);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? (p.getZ(i) > 0 ? yf : yb) : y0);
      g.computeVertexNormals();
      put(mat, g, x, 0, z);
    };

    // The chassis rails and the deck behind the cab.
    box(trim, 0.95, 0.3, 5.7, 0, 0.78, -0.1);
    box(trim, 2.3, 0.12, 2.1, 0, 1.0, -1.95);
    // The cab: tilted forward over the front axle, a big flat face.
    box(paint, 2.48, 1.9, 2.15, 0, 2.06, 1.98);
    box(white, 2.49, 0.16, 2.16, 0, 1.38, 1.98); // the stripe round it
    box(trim, 2.49, 0.06, 2.16, 0, 1.49, 1.98);
    // The roof spoiler, rising toward the back of the cab.
    wedge(paint, 2.42, 1.9, 3.0, 3.06, 3.55, 0, 1.95);
    box(trim, 2.44, 0.05, 0.08, 0, 3.53, 1.02);
    // Under the cab: the front, bumper and splitter close to the road.
    box(paint, 2.5, 0.78, 0.5, 0, 0.66, 2.86);
    box(black, 2.56, 0.12, 0.62, 0, 0.2, 2.92);
    box(trim, 2.0, 0.5, 0.04, 0, 1.4, 3.06); // grille
    for (let k = 0; k < 5; k++) box(steel, 1.9, 0.025, 0.02, 0, 1.22 + k * 0.09, 3.085);
    box(trim, 2.46, 0.06, 0.25, 0, 3.0, 3.16, -0.35); // sun visor
    // Side skirts between the axles, and the mudguards.
    for (const s of [-1, 1]) {
      box(paint, 0.06, 0.82, 2.7, s * 1.24, 0.62, 0.0);
      box(white, 0.065, 0.12, 2.7, s * 1.245, 0.9, 0.0);
      box(black, 0.5, 0.06, 1.3, s * 1.03, 1.14, -1.95); // rear guard top
      box(black, 0.06, 0.5, 1.3, s * 1.26, 0.92, -1.95);
      box(paint, 0.06, 0.6, 0.45, s * 1.24, 0.75, 2.62); // ahead of the front wheel
      // Mirrors on arms.
      box(trim, 0.34, 0.04, 0.04, s * 1.4, 2.62, 2.9);
      box(trim, 0.1, 0.38, 0.2, s * 1.58, 2.55, 2.86);
      // Headlights, indicators, rear lights.
      box(lamp, 0.46, 0.13, 0.04, s * 0.92, 1.0, 3.11);
      box(amber, 0.16, 0.08, 0.04, s * 1.16, 1.0, 3.11);
      box(red, 0.3, 0.12, 0.05, s * 0.95, 1.05, -3.0);
    }
    // Behind the cab: the bodywork over the tanks and fifth wheel.
    box(paint, 2.3, 1.2, 1.7, 0, 1.6, 0.0);
    box(trim, 2.32, 0.05, 1.72, 0, 2.22, 0.0);
    box(black, 2.3, 0.3, 0.12, 0, 1.0, -3.0); // rear bumper
    // Exhaust, out the right side ahead of the rear wheel.
    put(steel, new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10), -1.2, 0.5, -1.15, 0, 0, Math.PI / 2);
    // The inside, for the view from the driver's seat: dashboard, pillars,
    // door tops, the header over the windscreen.
    box(black, 2.3, 0.34, 0.55, 0, 2.03, 2.72);
    for (const s of [-1, 1]) {
      box(trim, 0.09, 0.95, 0.09, s * 1.17, 2.56, 3.0, 0.12);
      box(trim, 0.06, 0.12, 1.9, s * 1.19, 2.18, 1.95);
    }
    box(trim, 2.4, 0.16, 0.14, 0, 3.0, 3.0);
    for (const [mat, list] of parts) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = m.receiveShadow = true;
      body.add(m);
    }
    // Glass: the windscreen and door windows. From the driver's seat the
    // windscreen is taken away, so the road isn't seen through a tint.
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x18242c, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.72 });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.82), glassMat);
    screen.position.set(0, 2.55, 3.06);
    screen.rotation.x = -0.12;
    body.add(screen);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.72), glassMat);
      w.position.set(s * 1.245, 2.6, 2.35);
      w.rotation.y = s * Math.PI / 2;
      body.add(w);
    }
    // The race number on each door and on the front.
    const numTex = canvasTex(256, 256, (g) => {
      g.fillStyle = "#f4f3ee";
      g.beginPath();
      g.arc(128, 128, 120, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#141414";
      g.font = "800 170px Poppins, system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("7", 128, 140);
    }, { repeat: false });
    const numMat = new THREE.MeshStandardMaterial({ map: numTex, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [-1, 1]) {
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), numMat);
      n.position.set(s * 1.25, 1.86, 1.55);
      n.rotation.y = s * Math.PI / 2;
      body.add(n);
    }
    // The steering wheel, turning as you steer.
    const wheelMount = new THREE.Group();
    wheelMount.position.set(0.6, 2.28, 2.45);
    wheelMount.rotation.x = -0.55;
    const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 24), black);
    steeringWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.02), black));
    wheelMount.add(steeringWheel);
    body.add(wheelMount);
    // The road wheels: 315/70 R22.5, about 1.04 m across; singles all round.
    const RW = 0.52;
    const tyreGeo = new THREE.CylinderGeometry(RW, RW, 0.36, 22).rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(RW * 0.56, RW * 0.56, 0.38, 14).rotateZ(Math.PI / 2);
    const hubGeo = new THREE.BoxGeometry(0.39, 0.1, RW * 0.9);
    const tyreMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.92 });
    const wheels = [];
    for (const z of [1.95, -1.95]) {
      for (const s of [-1, 1]) {
        const pivot = new THREE.Group(); // turns to steer (front)
        pivot.position.set(s * 1.07, RW, z);
        const spin = new THREE.Group();
        const tyre = new THREE.Mesh(tyreGeo, tyreMat);
        tyre.castShadow = true;
        spin.add(tyre, new THREE.Mesh(rimGeo, steel), new THREE.Mesh(hubGeo, trim));
        pivot.add(spin);
        tilt.add(pivot); // the wheels stay on the ground as the body leans
        wheels.push({ pivot, spin, front: z > 0 });
      }
    }

    // The rocket pods: tucked inside the bodywork behind the cab, sliding
    // out of the sides on struts when you boost.
    const podMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.4, metalness: 0.6 });
    const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x8d9094, roughness: 0.3, metalness: 0.7, side: THREE.DoubleSide });
    const flameGeo = new THREE.ConeGeometry(0.15, 1, 12, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
    const fireMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const pods = [-1, 1].map((s) => {
      const g = new THREE.Group();
      const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.4, 14).rotateX(Math.PI / 2), podMat);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.35, 14).rotateX(Math.PI / 2).translate(0, 0, 0.875), paint);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.25, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.82), nozzleMat);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.42).translate(0, 0.27, -0.45), paint);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5).translate(-s * 0.3, 0, 0.1), trim);
      const flame = new THREE.Mesh(flameGeo, fireMat(0xff7a1e, 0.8));
      const core = new THREE.Mesh(flameGeo, fireMat(0xfff0c8, 0.95));
      flame.position.z = core.position.z = -0.94;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa050, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      glow.position.z = -1.05;
      glow.scale.setScalar(1.6);
      for (const m of [casing, nose, nozzle, fin, strut]) m.castShadow = true;
      g.add(casing, nose, nozzle, fin, strut, flame, core, glow);
      g.position.set(s * 0.95, 1.55, -0.35);
      g.visible = false;
      body.add(g);
      return { s, g, flame, core, glow };
    });
    const rocketLight = new THREE.PointLight(0xff8a3a, 0, 24, 1.6);
    rocketLight.position.set(0, 1.6, -2.4);
    body.add(rocketLight);
    // Smoke trailing from them, in the room (it stays where it was made).
    let puffClock = 0;
    const puffs = Array.from({ length: 72 }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x8f8a82, transparent: true, opacity: 0, depthWrite: false }));
      s.visible = false;
      R.add(s);
      return { s, age: 0, life: 1, vx: 0, vy: 0, vz: 0 };
    });
    let nextPuff = 0;

    // ---------- State ----------
    const st = {
      x: at.x, z: at.z, h: at.h, y: env.ground(at.x, at.z),
      v: 0, w: 0, steer: 0, assist: 1, k: 0,
      gear: 0, rpm: 700, cut: 0, throttle: 0, brake: 0, boost: 0, rev: 0,
      fuel: 1, pods: 0, burn: 0, burning: false,
      lat: 0, lon: 0, roll: 0, rollV: 0, pitch: 0, pitchV: 0,
      gTilt: 0, gRoll: 0, grade: 0, surface: "concrete",
      shake: 0, scrape: 0, bump: 0,
      driving: false, exiting: false, view: 0, engine: 0,
      lookYaw: 0, lookPitch: 0, lookT: 0, camH: at.h, camD: 9,
      events: [],
    };
    const cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 1 };
    const camPos = new THREE.Vector3();
    const camWant = new THREE.Vector3();
    const fwd = () => [Math.sin(st.h), Math.cos(st.h)];
    const left = () => [Math.cos(st.h), -Math.sin(st.h)];

    function settle() {
      // Lie on the ground: height at the middle, pitch from the axles, roll
      // from the wheels either side.
      const [fx, fz] = fwd();
      const [lx, lz] = left();
      const g = env.ground;
      const yF = g(st.x + fx * 1.95, st.z + fz * 1.95);
      const yB = g(st.x - fx * 1.95, st.z - fz * 1.95);
      const yL = g(st.x + lx * 1.07, st.z + lz * 1.07);
      const yR = g(st.x - lx * 1.07, st.z - lz * 1.07);
      st.grade = (yF - yB) / S.WB;
      st.gTilt = Math.atan(st.grade);
      st.gRoll = Math.atan((yL - yR) / 2.14);
      st.y = (yF + yB + yL + yR) / 4;
    }
    settle();

    // ---------- Driving ----------
    function physics(dt, input) {
      const surf = S.SURF[st.surface] ?? S.SURF.grass;
      // Pedals: forward to go; back to brake, and once stopped, to reverse.
      let throttle = 0;
      let brake = 0;
      let reverse = 0;
      if (st.exiting) brake = 1;
      else {
        const p = input.pedal;
        if (input.brake) brake = 1;
        if (p > 0.05) { if (st.v < -0.3) brake = Math.max(brake, p); else throttle = p; }
        else if (p < -0.05) {
          if (st.v > 0.3) brake = Math.max(brake, -p);
          else { st.rev += dt; if (st.rev > 0.25) reverse = -p; }
        }
        if (p >= -0.05) st.rev = 0;
      }
      if (brake) { throttle = 0; reverse = 0; }
      st.throttle += (throttle - st.throttle) * Math.min(1, dt * 6);
      st.brake = brake;

      // The gearbox: up at 2,380 rpm with a short cut in drive, down below
      // 1,250.
      const sp = Math.abs(st.v);
      st.rpm = Math.min(2650, Math.max(st.gear === 0 ? 900 + st.throttle * 500 : 700, (S.RPM_TOP * sp) / S.GEARS[st.gear]));
      if (st.v >= 0 && st.cut <= 0 && st.rpm > 2380 && st.gear < S.GEARS.length - 1 && st.throttle > 0.2) {
        st.gear++;
        st.cut = 0.2;
        st.events.push("shift");
      } else if (st.gear > 0 && (S.RPM_TOP * sp) / S.GEARS[st.gear] < 1250) {
        st.gear--;
        st.events.push("down");
      }
      if (st.v < -0.1) st.gear = 0;
      st.cut = Math.max(0, st.cut - dt);

      // Forces along the truck.
      let F = 0;
      if (st.throttle > 0.01) {
        const power = S.P * (st.cut > 0 ? 0.3 : 1);
        F = st.throttle * Math.min(S.TRACTION * (surf.grip / 7.5), power / Math.max(sp, 1)) * (1 - smooth(st.v, S.VMAX - 1.2, S.VMAX));
      }
      if (reverse) F = -reverse * 14000 * (1 - smooth(-st.v, 4, 5.5));
      if (st.burning) F += S.THRUST * (1 - smooth(st.v, S.BOOST_TOP - 2.8, S.BOOST_TOP));
      const dir = Math.sign(st.v);
      let resist = S.KD * st.v * sp + surf.roll * S.M * G * dir;
      if (!st.throttle && !reverse && !st.burning && sp > 1) resist += 0.25 * S.M * dir; // the exhaust brake
      const slope = S.M * G * Math.sin(st.gTilt);
      const a = (F - resist - slope) / S.M;
      const before = st.v;
      st.v += a * dt;
      if (brake) {
        const dv = brake * surf.brake * dt;
        st.v = Math.abs(st.v) <= dv ? 0 : st.v - Math.sign(st.v) * dv;
      }
      // Standing still with nothing pressed: the parking brake holds it.
      if (!F && Math.abs(st.v) < 0.15 && (brake || Math.abs(before) < 0.15)) st.v = 0;
      if (before > 2 && st.v <= 0.5 && brake) st.events.push("air");
      st.lon += ((st.v - before) / dt - st.lon) * Math.min(1, dt * 8);

      // Steering. Keys turn the wheel at a steady rate (slower at speed) and
      // let it spring back; the stick sets it directly, softened at the
      // middle for small corrections.
      const want = input.steer;
      if (input.analog) st.steer += (want - st.steer) * Math.min(1, dt * 10);
      else {
        const turning = want !== 0 && (Math.sign(want) === Math.sign(st.steer) || st.steer === 0);
        const rate = turning ? 2.4 / (1 + sp / 25) : 5;
        st.steer += clamp(want - st.steer, -rate * dt, rate * dt);
      }
      const s = Math.sign(st.steer) * Math.abs(st.steer) ** (input.analog ? 1.6 : 1.2);
      const vv = Math.max(sp, 0.5);
      // Above the limiter's speed the pods' fins add downforce (see top).
      const grip = surf.grip * (1 + 0.6 * smooth(sp, S.VMAX, S.BOOST_TOP));
      const kLim = Math.min(Math.tan(S.LOCK) / S.WB, grip / (vv * vv));
      let k = -s * kLim; // steering right turns the heading toward -x
      // The help on the road: follow the bend, and hands-off, line up.
      const o = env.across(st.x, st.z);
      const roadNear = 1 - smooth(Math.abs(o), env.ROAD + 0.5, env.SHOULDER + 2);
      const free = 1 - smooth(Math.abs(st.steer), 0.05, 0.35);
      st.assist += (free - st.assist) * Math.min(1, dt * 4);
      if (roadNear > 0 && st.v > 5) {
        const way = Math.cos(st.h - env.heading(st.z)) >= 0 ? 1 : -1;
        const hr = env.heading(st.z) + (way > 0 ? 0 : Math.PI);
        let err = wrapAngle(hr - st.h);
        // Wheels on the gravel: ease back onto the tarmac.
        const wide = clamp((Math.abs(o) - (env.ROAD - 1.4)) * 0.05, 0, 0.08);
        if (wide) err -= way * Math.sign(o) * wide * st.assist;
        if (Math.abs(err) < 0.7) {
          const bend = way * env.kappa(st.z + way * Math.min(st.v * 0.4, 15));
          k += roadNear * (bend * (0.6 + 0.4 * st.assist) + (st.assist * 0.6 * err) / Math.max(st.v, 8));
        }
      }
      k = clamp(k, -kLim, kLim);
      st.k = k;
      // The truck answers the wheel after a moment; longer when it's fast.
      const tau = 0.1 + 0.005 * sp;
      st.w += (st.v * k - st.w) * (1 - Math.exp(-dt / tau));
      st.h += st.w * dt;
      st.lat = st.v * st.w;
      // Pushing the tyres near their limit scrubs speed off.
      const over = Math.abs(st.lat) - 0.85 * grip;
      if (over > 0) st.v -= Math.sign(st.v) * over * 0.6 * dt;

      const [fx, fz] = fwd();
      st.x += fx * st.v * dt;
      st.z += fz * st.v * dt;
      collide(dt);
      st.surface = env.kind(st.x, st.z);
    }

    // Bumping into things: three circles down the truck's length.
    function collide(dt) {
      const [fx, fz] = fwd();
      const r = 1.35;
      let hit = false;
      st.scrape = Math.max(0, st.scrape - dt * 4);
      for (const off of [2.1, 0, -2.1]) {
        const cx = st.x + fx * off;
        const cz = st.z + fz * off;
        // The building behind the forecourt: x -44..44, z -72..0.
        if (cx > -44 - r && cx < 44 + r && cz > -72 - r && cz < r) {
          const outs = [[0, r - cz], [-44 - r - cx, 0], [44 + r - cx, 0], [0, -72 - r - cz]];
          outs.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
          st.x += outs[0][0];
          st.z += outs[0][1];
          hit = true;
          continue;
        }
        for (const t of env.trees) {
          const dx = cx - t.x;
          const dz = cz - t.z;
          const d = Math.hypot(dx, dz);
          const m = r + t.r;
          if (d < m && d > 1e-3) { st.x += (dx / d) * (m - d); st.z += (dz / d) * (m - d); hit = true; }
        }
        // Guardrails, and well out from the road, the edge of the world.
        const o = env.across(cx, cz);
        const side = Math.sign(o) || 1;
        const railed = env.rail(cz, side);
        const lim = railed ? env.RAIL - 1.3 : 95;
        if (Math.abs(o) > lim) {
          const hr = env.heading(cz);
          const push = Math.abs(o) - lim;
          st.x -= Math.cos(hr) * side * push;
          st.z += Math.sin(hr) * side * push;
          // Turned to run along it, losing a little speed.
          const way = Math.cos(st.h - hr) >= 0 ? 0 : Math.PI;
          st.h += wrapAngle(hr + way - st.h) * 0.3;
          st.w *= 0.5;
          if (railed) {
            st.v *= Math.exp(-dt * 0.8);
            st.scrape = Math.min(1, Math.abs(st.v) / 20 + 0.3);
            st.shake = Math.max(st.shake, 0.25);
          }
        }
      }
      if (hit) {
        if (Math.abs(st.v) > 2) {
          st.bump = Math.min(1, Math.abs(st.v) / 20);
          st.events.push("bump");
          st.shake = Math.max(st.shake, st.bump);
        }
        st.v *= -0.2;
        st.w = 0;
      }
    }

    function step(dt, input) {
      // The rockets: pods out, then lit while there's fuel. Once the tank
      // runs dry it needs a little back before they'll light again.
      const can = st.burning ? st.fuel > 0 : st.fuel > 0.15;
      const want = (input.boost || touchBoost) && can && !st.exiting;
      st.pods += clamp((want ? 1 : 0) - st.pods, -dt * 3, dt * 5);
      const burning = want && st.pods > 0.85;
      if (burning && !st.burning) st.events.push("ignite");
      st.burning = burning;
      if (burning) st.fuel = Math.max(0, st.fuel - dt / S.BURN);
      else if (!want) st.fuel = Math.min(1, st.fuel + dt / S.REFILL);
      st.burn += ((burning ? 1 : 0) - st.burn) * Math.min(1, dt * (burning ? 12 : 6));
      // Small steps, so a slow frame can't carry it through a tree.
      const n = Math.max(1, Math.ceil(dt / (1 / 90)));
      for (let i = 0; i < n; i++) physics(dt / n, input);
      settle();
      // Off the tarmac it shakes.
      const rough = st.surface === "concrete" ? 0 : st.surface === "gravel" ? 0.35 : 0.55;
      st.shake = Math.max(st.shake * Math.exp(-dt * 4), rough * smooth(Math.abs(st.v), 1, 20));
      // Getting out: once it's stopped.
      if (st.exiting && Math.abs(st.v) < 0.3) exit();
      else looking(dt);
    }

    // ---------- The camera ----------
    function looking(dt) {
      // Dragging (or the mouse) looks around; it drifts back after a moment.
      const dy = me.yaw;
      const dp = me.pitch;
      me.yaw = 0;
      me.pitch = 0;
      if (dy || dp) st.lookT = 1.2;
      st.lookYaw = wrapAngle(st.lookYaw + dy);
      st.lookPitch = clamp(st.lookPitch + dp, -0.6, 0.7);
      st.lookT -= dt;
      if (st.lookT < 0) {
        st.lookYaw *= Math.exp(-dt * 2);
        st.lookPitch *= Math.exp(-dt * 2);
      }
      const sp = Math.abs(st.v);
      const shake = st.shake * (0.5 + sp / 44) + st.burn * 0.5;
      const jx = (Math.random() - 0.5) * shake * 0.06;
      const jy = (Math.random() - 0.5) * shake * 0.05;
      cam.fov = 1 + 0.17 * smooth(sp, 8, 44) + 0.13 * smooth(sp, 44, 69) + 0.05 * st.burn;
      if (st.view === 1) {
        // From the driver's seat: left side of the cab, 2.7 m up.
        const [fx, fz] = fwd();
        const [lx, lz] = left();
        const pitch = st.gTilt - st.pitch;
        cam.x = st.x + fx * 1.85 + lx * 0.6 + jx;
        cam.z = st.z + fz * 1.85 + lz * 0.6;
        cam.y = st.y + 2.66 + Math.sin(pitch) * 1.85 + 0.6 * Math.sin(st.gRoll + st.roll) + jy;
        cam.yaw = st.h + Math.PI + st.lookYaw;
        cam.pitch = -0.07 + pitch + st.lookPitch;
        cam.roll = -(st.gRoll + st.roll);
        screen.visible = false;
        return;
      }
      screen.visible = true;
      // Behind and above, swinging round a beat after the truck turns. The
      // distance breathes with the truck's weight: it pulls away from you
      // when it accelerates and closes up when it brakes.
      st.camH += wrapAngle(st.h - st.camH) * (1 - Math.exp(-dt * 2.6));
      st.camD += (8.6 + sp * 0.035 + clamp(st.lon, -8, 6) * 0.3 - st.camD) * (1 - Math.exp(-dt * 2.5));
      const a = st.camH + st.lookYaw;
      const up = 3.5 + sp * 0.01;
      const wantX = st.x - Math.sin(a) * st.camD;
      const wantZ = st.z - Math.cos(a) * st.camD;
      camWant.set(wantX, Math.max(st.y + up, env.ground(wantX, wantZ) + 1.2), wantZ);
      if (!camPos.lengthSq()) camPos.copy(camWant);
      // Across the ground it stays put behind the truck; only the height eases.
      camPos.set(camWant.x, camPos.y + (camWant.y - camPos.y) * (1 - Math.exp(-dt * 6)), camWant.z);
      camPos.y = Math.max(camPos.y, env.ground(camPos.x, camPos.z) + 1.0);
      const [fx, fz] = fwd();
      const tx = st.x + fx * 5;
      const tz = st.z + fz * 5;
      const ty = st.y + 2.0;
      const dx = tx - camPos.x;
      const dz = tz - camPos.z;
      cam.x = camPos.x + jx;
      cam.y = camPos.y + jy;
      cam.z = camPos.z;
      cam.yaw = Math.atan2(-dx, -dz);
      cam.pitch = Math.atan2(ty - camPos.y, Math.hypot(dx, dz)) + st.lookPitch;
      cam.roll = -st.lat * 0.003;
    }

    // The pods sliding out, the flames flickering, smoke streaming back.
    function rockets(dt) {
      const lit = st.burn > 0.02;
      for (const p of pods) {
        p.g.visible = st.pods > 0.01;
        p.g.position.x = p.s * (0.95 + 0.6 * st.pods);
        const f = st.burn * (0.8 + Math.random() * 0.4);
        p.flame.scale.set(1 + 0.3 * st.burn, 1 + 0.3 * st.burn, 0.01 + f * 2.8);
        p.core.scale.set(0.55, 0.55, 0.01 + f * 1.4);
        p.flame.visible = p.core.visible = p.glow.visible = lit;
        p.glow.material.opacity = st.burn;
      }
      rocketLight.intensity = lit ? st.burn * 55 * (0.85 + Math.random() * 0.3) : 0;
      puffClock += dt;
      if (st.burning && puffClock > 1 / 30) {
        puffClock = 0;
        const [fx, fz] = fwd();
        const [lx, lz] = left();
        for (const s of [-1, 1]) {
          const P = puffs[nextPuff];
          nextPuff = (nextPuff + 1) % puffs.length;
          const side = s * 1.55;
          P.s.position.set(st.x + lx * side - fx * 1.4, st.y + 1.55, st.z + lz * side - fz * 1.4);
          P.vx = fx * st.v * 0.25 + (Math.random() - 0.5) * 2;
          P.vz = fz * st.v * 0.25 + (Math.random() - 0.5) * 2;
          P.vy = 0.6 + Math.random();
          P.age = 0;
          P.life = 0.9 + Math.random() * 0.6;
          P.s.visible = true;
        }
      }
      for (const P of puffs) {
        if (!P.s.visible) continue;
        P.age += dt;
        if (P.age >= P.life) { P.s.visible = false; continue; }
        const k = P.age / P.life;
        P.s.position.x += P.vx * dt;
        P.s.position.y += P.vy * dt;
        P.s.position.z += P.vz * dt;
        P.s.scale.setScalar(0.8 + k * 4.5);
        P.s.material.opacity = 0.4 * (1 - k) * Math.min(1, P.age * 8);
      }
    }

    // ---------- Showing it ----------
    // Body roll and pitch on springs: leaning out of the bends, squatting as
    // it pulls away, diving under braking. Stiff, as race trucks are.
    function pose(dt) {
      if (dt > 0) {
        const rollWant = st.lat * 0.0045;
        const pitchWant = -st.lon * 0.004;
        st.rollV += ((rollWant - st.roll) * 70 - st.rollV * 11) * dt;
        st.roll += st.rollV * dt;
        st.pitchV += ((pitchWant - st.pitch) * 60 - st.pitchV * 10) * dt;
        st.pitch += st.pitchV * dt;
        const turn = (st.v * dt) / RW;
        const lock = clamp(Math.atan(st.k * S.WB), -S.LOCK, S.LOCK);
        for (const w of wheels) {
          w.spin.rotation.x += turn;
          if (w.front) w.pivot.rotation.y = lock;
        }
        steeringWheel.rotation.z = -st.steer * 2.4;
        rockets(dt);
      }
      root.position.set(st.x, st.y, st.z);
      root.rotation.y = st.h;
      tilt.rotation.set(-st.gTilt, 0, st.gRoll);
      body.rotation.set(-st.pitch, 0, st.roll);
      body.position.y = st.shake * 0.02 * Math.sin(performance.now() * 0.06);
    }
    pose(0);

    // The speedometer, bottom centre while you drive.
    const hud = document.createElement("div");
    hud.style.cssText = "position:fixed;left:50%;bottom:calc(40px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9;display:none;padding:8px 18px 9px;border-radius:14px;background:rgba(14,14,16,.5);color:#f4f1ea;font:600 30px/1 Poppins,system-ui,sans-serif;text-align:center;pointer-events:none;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-variant-numeric:tabular-nums";
    hud.innerHTML = `<span></span><span style="font-size:12px;font-weight:500;opacity:.7;margin-left:6px"></span><div style="margin:7px auto 0;width:110px;height:4px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden"><div style="height:100%;width:100%;background:#ff8a3a;border-radius:2px"></div></div>`;
    const [hudKmh, hudGear] = hud.querySelectorAll("span");
    const hudFuel = hud.querySelector("div > div");
    document.body.appendChild(hud);
    // On a touch screen, a button to hold for the rockets.
    let touchBoost = false;
    const boostBtn = document.createElement("button");
    boostBtn.textContent = "Boost";
    boostBtn.style.cssText = "position:fixed;right:calc(22px + env(safe-area-inset-right,0px));bottom:calc(46px + env(safe-area-inset-bottom,0px));z-index:9;display:none;width:84px;height:84px;border-radius:50%;border:0;background:rgba(214,84,28,.78);color:#fff;font:700 15px Poppins,system-ui,sans-serif;letter-spacing:.04em;touch-action:none;-webkit-user-select:none;user-select:none";
    boostBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); touchBoost = true; boostBtn.setPointerCapture(e.pointerId); boostBtn.style.background = "rgba(255,130,40,.95)"; });
    const release = () => { touchBoost = false; boostBtn.style.background = "rgba(214,84,28,.78)"; };
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) boostBtn.addEventListener(ev, release);
    boostBtn.addEventListener("contextmenu", (e) => e.preventDefault());
    document.body.appendChild(boostBtn);
    let hudText = "";
    let fuelShown = -1;
    function gauge(show) {
      hud.style.display = show ? "block" : "none";
      boostBtn.style.display = show && TOUCH ? "block" : "none";
      if (!show) { release(); return; }
      const kmh = Math.round(Math.abs(st.v) * 3.6);
      const g = st.v < -0.3 ? "R" : st.v < 0.3 && !st.throttle ? "N" : String(st.gear + 1);
      const text = `${kmh}|${g}`;
      if (text !== hudText) {
        hudText = text;
        hudKmh.textContent = kmh;
        hudGear.textContent = `km/h · ${g}`;
      }
      const fuel = Math.round(st.fuel * 100);
      if (fuel !== fuelShown) {
        fuelShown = fuel;
        hudFuel.style.width = `${fuel}%`;
        hudFuel.style.background = st.fuel > 0.15 ? "#ff8a3a" : "#8a8580";
      }
    }

    // ---------- Getting in and out ----------
    const api = {
      gauge,
      st, cam, env, step, pose,
      onExit: null,
      enter() {
        st.driving = true;
        st.exiting = false;
        st.view = 0;
        st.lookYaw = st.lookPitch = 0;
        st.camH = st.h;
        camPos.set(0, 0, 0);
        me.yaw = me.pitch = 0;
        st.events.push("start");
        looking(0);
      },
      // Walking round it, it's in the way.
      blockers() {
        const [fx, fz] = fwd();
        return [2.1, 0.7, -0.7, -2.1].map((off) => ({ x: st.x + fx * off, z: st.z + fz * off, r: 1.25 }));
      },
    };
    function exit() {
      st.driving = false;
      st.exiting = false;
      st.v = 0;
      st.w = 0;
      st.throttle = 0;
      st.burning = false;
      st.burn = st.pods = 0;
      st.events.push("stop");
      screen.visible = true;
      // Out of the driver's door, facing the way the truck points.
      const [lx, lz] = left();
      const [fx, fz] = fwd();
      api.onExit?.({ x: st.x + lx * 2.2 + fx * 1.6, z: st.z + lz * 2.2 + fz * 1.6, yaw: st.h + Math.PI });
    }
    return api;
  }

  // The truck's sound: a big six-cylinder diesel (three firings a turn, so
  // 35 Hz at idle and 125 at 2,500 rpm, with its harmonics carrying it on
  // small speakers), the turbo's rushing whoosh as boost builds and its
  // sigh when you lift, a clunk and dip at each shift, the air brakes
  // hissing at a stop, tyre roar and wind growing with speed, gravel
  // crunching, and the scrape of a guardrail. Breathy noise, no steady
  // high tones.
  function truckSound(A, truck) {
    const st = truck.st;
    const out = A.gain(0);
    out.connect(A.bus);
    // The engine: a sawtooth at the firing rate, through a filter that
    // opens up as you put your foot down; a half-order thud below it.
    const fire = A.osc("sawtooth", 40);
    const tone = A.filter("lowpass", 400, 0.9);
    const engAmp = A.gain(0.0);
    fire.connect(tone).connect(engAmp).connect(out);
    const half = A.osc("triangle", 20);
    const halfAmp = A.gain(0);
    half.connect(halfAmp).connect(out);
    const growl = A.filter("bandpass", 160, 1.2);
    const growlAmp = A.gain(0);
    A.hiss().connect(growl).connect(growlAmp).connect(out);
    // Turbo whoosh, and its sigh when you lift.
    const turbo = A.filter("bandpass", 1800, 2.2);
    const turboAmp = A.gain(0);
    A.hiss().connect(turbo).connect(turboAmp).connect(out);
    const blow = A.filter("highpass", 1400, 0.7);
    const blowAmp = A.gain(0);
    A.hiss().connect(blow).connect(blowAmp).connect(out);
    // Clunks, air brakes.
    const clunk = A.filter("lowpass", 260, 1);
    const clunkAmp = A.gain(0);
    A.hiss().connect(clunk).connect(clunkAmp).connect(out);
    const air = A.filter("highpass", 2600, 0.6);
    const airAmp = A.gain(0);
    A.hiss().connect(air).connect(airAmp).connect(out);
    // The road: tyre roar, wind, gravel, the rail.
    const roar = A.filter("lowpass", 700, 0.7);
    const roarAmp = A.gain(0);
    A.hiss().connect(roar).connect(roarAmp).connect(out);
    const wind = A.filter("bandpass", 900, 0.5);
    const windAmp = A.gain(0);
    A.hiss().connect(wind).connect(windAmp).connect(out);
    const grit = A.filter("bandpass", 420, 0.8);
    const gritAmp = A.gain(0);
    A.hiss().connect(grit).connect(gritAmp).connect(out);
    // The rockets: a deep roar with a ragged crackle on top.
    const roarLow = A.filter("lowpass", 520, 0.6);
    const rocketAmp = A.gain(0);
    A.hiss().connect(roarLow).connect(rocketAmp).connect(out);
    const roarHigh = A.filter("bandpass", 1500, 0.6);
    const crackleAmp = A.gain(0);
    A.hiss().connect(roarHigh).connect(crackleAmp).connect(out);
    const rail = A.filter("bandpass", 2300, 1.8);
    const railAmp = A.gain(0);
    A.hiss().connect(rail).connect(railAmp).connect(out);
    const burst = (amp, peak, len, at = A.ctx.currentTime) => {
      amp.gain.cancelScheduledValues(at);
      amp.gain.setValueAtTime(0.0001, at);
      amp.gain.linearRampToValueAtTime(peak, at + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, at + len);
    };
    let liftBoost = 0;
    return {
      update(t, dt) {
        const now = A.ctx.currentTime;
        const on = st.driving ? 1 : 0;
        out.gain.setTargetAtTime(on, now, on ? 0.25 : 0.6);
        const sp = Math.abs(st.v);
        const thr = st.throttle;
        const cut = st.cut > 0 ? 0.35 : 1;
        // Boost builds with load and revs, and falls away when you lift.
        const want = thr * smooth(st.rpm, 1000, 2000);
        st.boost += (want - st.boost) * Math.min(1, dt * (want > st.boost ? 1.6 : 5));
        const f = st.rpm / 20;
        fire.frequency.setTargetAtTime(f, now, 0.03);
        half.frequency.setTargetAtTime(f / 2, now, 0.03);
        tone.frequency.setTargetAtTime(250 + thr * 900 + st.rpm * 0.15, now, 0.05);
        engAmp.gain.setTargetAtTime((0.05 + thr * 0.09) * cut, now, 0.05);
        halfAmp.gain.setTargetAtTime((0.06 + thr * 0.08) * cut, now, 0.05);
        growl.frequency.setTargetAtTime(f * 1.5, now, 0.05);
        growlAmp.gain.setTargetAtTime((0.04 + thr * 0.12) * cut, now, 0.05);
        turbo.frequency.setTargetAtTime(1500 + st.boost * 1600, now, 0.1);
        turboAmp.gain.setTargetAtTime(st.boost * 0.05 * cut, now, 0.08);
        if (liftBoost > 0.5 && thr < 0.2) burst(blowAmp, 0.05 * liftBoost, 0.5);
        liftBoost = thr < 0.2 ? 0 : st.boost;
        roarAmp.gain.setTargetAtTime(0.11 * smooth(sp, 2, 44), now, 0.1);
        roar.frequency.setTargetAtTime(400 + sp * 12, now, 0.2);
        windAmp.gain.setTargetAtTime(0.1 * (sp / 44) ** 2, now, 0.15);
        const rough = st.surface === "concrete" ? 0 : st.surface === "gravel" ? 0.9 : 0.6;
        gritAmp.gain.setTargetAtTime(rough * 0.16 * smooth(sp, 0.5, 15) * (0.7 + Math.random() * 0.6), now, 0.03);
        railAmp.gain.setTargetAtTime(st.scrape * 0.12 * (0.6 + Math.random() * 0.8), now, 0.02);
        rocketAmp.gain.setTargetAtTime(st.burn * 0.5 * (0.85 + Math.random() * 0.3), now, 0.03);
        crackleAmp.gain.setTargetAtTime(st.burn * (Math.random() < 0.5 ? 0.04 : 0.13), now, 0.01);
        for (const e of st.events.splice(0)) {
          if (e === "shift") { burst(clunkAmp, 0.2, 0.18); burst(blowAmp, 0.03, 0.25); }
          else if (e === "down") burst(clunkAmp, 0.08, 0.12);
          else if (e === "air" || e === "stop") burst(airAmp, 0.07, 0.9);
          else if (e === "bump") burst(clunkAmp, 0.5 * st.bump + 0.15, 0.45);
          else if (e === "start") burst(clunkAmp, 0.25, 0.6);
          else if (e === "ignite") { burst(clunkAmp, 0.55, 0.5); burst(blowAmp, 0.14, 0.5); }
        }
      },
    };
  }
