  // ======================================================================
  // Dart Wedge GT Cruiser & Space Rig — Dual-Frame Flight Controller
  // Works seamlessly INSIDE the curved 4.4 km Stanford Torus (360 deg Ring Gravity)
  // AND in Open Space / Sky City (with live Space Rig docking & Max Burn Overdrive!).
  //
  // Controls:
  //   F         Board / Dismount (J anywhere to Summon & Board!)
  //   WASD      Thrust / Strafe (banks smoothly into turns + live 5-nozzle vectoring)
  //   Mouse     Steer nose yaw & pitch (Q / E optional yaw trim)
  //   Space / C Hover Climb / Descend
  //   Shift     Max Burn Overdrive (afterburner plumes, shockwaves, sparks & high-speed transit)
  //   B         Dock / Undock Space Transit Rig (live clamshell seal animation!)
  //   V         Toggle Chase View / Cockpit View (6-screen luxury GT cabin!)
  //   H         Toggle Torus Ring Gravity <-> Open Space Flight (auto-seals Space Rig!)
  //   R         Reset back to landing pad
  // ======================================================================
  function makeDartWedge({ R, me, toast, world, torus, night }) {
    const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
    const TWO_PI = Math.PI * 2;
    const Rm = torus?.CFG?.R_MAJOR ?? 2200;

    // --- Scene root & finalized Dart Wedge model ---
    const root = new THREE.Group();
    root.name = 'dart-wedge-root';
    const dart = buildDartWedge();
    // buildDartWedge nose is +Z; align +Z to -Z (Three.js forward) inside craftWrap
    const craftWrap = new THREE.Group();
    craftWrap.rotation.y = Math.PI;
    craftWrap.add(dart.root);
    root.add(craftWrap);
    if (R && R.scene) R.scene.add(root);

    // Start parked in Open-Air GT Cruiser mode inside Torus (or Space Rig ready in Sky City)
    let dockCur = 0.0;
    let dockTarget = 0.0;
    dart.setDock(0.0);
    dart.setThrottle(0.06);
    dart.setHover(false);

    // --- Public state read by 30-lobby.js ---
    const st = {
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      flying: false,
      seated: false,
      near: false,
      grounded: true,
      view: 1, // 1 = Chase View (show off craft & vectoring!), 0 = Cockpit View
      climb: 0,
    };

    // --- Dual-Frame Navigation State ---
    let inRing = false;
    let padReady = false;
    let padInfo = null;

    // Curvilinear Stanford Torus ring state
    const ring = {
      th: 0,
      latZ: 8,
      h: 0.3,
      yaw: 0,
      pitch: 0,
      vArc: 0,
      vLat: 0,
      vH: 0,
      lastDistrict: '',
    };

    // Open-Space / Sky City world state
    let spaceYaw = 0;
    let spacePitch = 0;

    // Visual & flight feel state
    let bankRoll = 0;
    let visualPitch = 0;
    let throttleCur = 0.06;
    let overdriveRamp = 0;
    let prevYaw = 0;
    let yawRateSm = 0;
    let agl = 0;
    let curFov = 1.0;
    let hudVisible = false;
    let hudLast = '';
    let shownHint = false;
    let chaseInit = false;

    // Pre-allocated math temporaries
    const vRight = new THREE.Vector3();
    const vUp = new THREE.Vector3();
    const vBack = new THREE.Vector3();
    const mBasis = new THREE.Matrix4();
    const qRingFrame = new THREE.Quaternion();
    const qLocal = new THREE.Quaternion();
    const qCam = new THREE.Quaternion();
    const qChase = new THREE.Quaternion();
    const eTmp = new THREE.Euler(0, 0, 0, 'YXZ');
    const vFwd = new THREE.Vector3();
    const vSide = new THREE.Vector3();
    const vTmp = new THREE.Vector3();
    const vTmp2 = new THREE.Vector3();
    const chasePos = new THREE.Vector3();
    const chaseTarget = new THREE.Vector3();
    const chaseLookAt = new THREE.Vector3();
    const chaseMat = new THREE.Matrix4();
    const ladderOut = new THREE.Vector3();
    const camOut = { x: 0, y: 0, z: 0, quat: new THREE.Quaternion(), yaw: 0, pitch: 0, roll: 0, fov: 1, near: 0.25 };

    // --- Compact Flight HUD (bottom center) ---
    let hudEl = null;
    function ensureHud() {
      if (hudEl || typeof document === 'undefined') return hudEl;
      hudEl = document.createElement('div');
      hudEl.style.cssText = [
        'position:fixed', 'left:50%', 'bottom:18px', 'transform:translateX(-50%)',
        'padding:7px 14px', 'border-radius:8px',
        'background:rgba(12,16,24,0.78)', 'backdrop-filter:blur(8px)',
        'border:1px solid rgba(214,169,88,0.32)',
        'color:#efe6d4', 'font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
        'letter-spacing:0.03em', 'pointer-events:none', 'user-select:none',
        'white-space:pre', 'z-index:20', 'display:none',
      ].join(';');
      document.body.appendChild(hudEl);
      return hudEl;
    }

    function hud(show) {
      hudVisible = !!show;
      const el = ensureHud();
      if (!el) return;
      el.style.display = hudVisible ? 'block' : 'none';
      if (hudVisible) updateHudText();
    }

    function updateHudText() {
      if (!hudVisible || !hudEl) return;
      const spd = Math.round(inRing ? Math.hypot(ring.vArc, ring.vLat, ring.vH) : st.vel.length());
      const alt = Math.max(0, Math.round(agl));
      const rigStr = dockCur > 0.92 ? 'SPACE RIG SEALED' : dockCur > 0.08 ? 'DOCKING...' : 'OPEN-AIR GT';
      const frameStr = inRing ? 'TORUS RING' : 'OPEN SPACE';
      const burnStr = overdriveRamp > 0.35 ? '  🔥 MAX BURN' : '';
      const txt = `${rigStr}  |  ${frameStr}  |  SPD ${String(spd).padStart(3, ' ')} m/s  |  ALT ${String(alt).padStart(4, ' ')} m${burnStr}\n[WASD+Mouse] Fly  [Space/C] Up/Dn  [Shift] Max Burn  [B] Space Rig  [H] Ring/Space  [V] Cam  [F] Exit`;
      if (txt !== hudLast) {
        hudEl.textContent = txt;
        hudLast = txt;
      }
    }

    // --- Procedural Web Audio (Turbine Hum + Max Burn Roar + Wind + Space Rig Seal Hiss) ---
    let audio = null;
    function ensureAudio() {
      if (audio) {
        if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
        return audio;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        const ctx = new AC();
        const master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);

        const engFilter = ctx.createBiquadFilter();
        engFilter.type = 'lowpass';
        engFilter.frequency.value = 180;
        engFilter.Q.value = 1.6;

        const engGain = ctx.createGain();
        engGain.gain.value = 0.20;

        const osc1 = ctx.createOscillator();
        osc1.type = 'sawtooth';
        osc1.frequency.value = 62;

        const osc2 = ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.value = 125;

        osc1.connect(engFilter);
        osc2.connect(engFilter);
        engFilter.connect(engGain);
        engGain.connect(master);
        osc1.start();
        osc2.start();

        const sr = ctx.sampleRate;
        const noiseBuf = ctx.createBuffer(1, sr * 2, sr);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

        const roarSrc = ctx.createBufferSource();
        roarSrc.buffer = noiseBuf;
        roarSrc.loop = true;
        const roarFlt = ctx.createBiquadFilter();
        roarFlt.type = 'bandpass';
        roarFlt.frequency.value = 280;
        roarFlt.Q.value = 0.9;
        const roarGain = ctx.createGain();
        roarGain.gain.value = 0;
        roarSrc.connect(roarFlt);
        roarFlt.connect(roarGain);
        roarGain.connect(master);
        roarSrc.start();

        audio = { ctx, master, osc1, osc2, engFilter, engGain, roarFlt, roarGain };
      } catch (e) {
        audio = null;
      }
      return audio;
    }

    function updateAudio() {
      if (!audio) return;
      const { ctx, master, osc1, osc2, engFilter, engGain, roarFlt, roarGain } = audio;
      const now = ctx.currentTime;
      let targetM = 0;
      if (st.seated) targetM = 0.24;
      else if (me) {
        const d = Math.hypot(me.x - st.pos.x, me.y - st.pos.y, me.z - st.pos.z);
        if (d < 22) targetM = 0.05 * (1 - d / 22);
      }
      master.gain.setTargetAtTime(targetM, now, 0.10);
      const load = st.seated ? clamp(throttleCur * 0.9 + overdriveRamp * 0.5, 0, 1.5) : 0.05;
      osc1.frequency.setTargetAtTime(58 + load * 62, now, 0.07);
      osc2.frequency.setTargetAtTime(118 + load * 130, now, 0.07);
      engFilter.frequency.setTargetAtTime(160 + load * 680, now, 0.07);
      engGain.gain.setTargetAtTime(0.16 + load * 0.24, now, 0.07);
      roarGain.gain.setTargetAtTime(st.seated ? clamp(throttleCur * 0.16 + overdriveRamp * 0.42, 0, 0.58) : 0, now, 0.08);
      roarFlt.frequency.setTargetAtTime(220 + load * 520, now, 0.08);
    }

    // --- Ring Basis Synchronization ---
    function syncRingTransform() {
      if (!torus) return;
      const s = Math.sin(ring.th), c = Math.cos(ring.th);
      const r = Rm - ring.h;
      const wPos = torus.localToWorld(r * s, -r * c, ring.latZ);
      st.pos.set(wPos.x, wPos.y, wPos.z);

      vRight.set(0, 0, 1);
      vUp.set(-s, c, 0);
      vBack.set(-c, -s, 0);
      mBasis.makeBasis(vRight, vUp, vBack);
      qRingFrame.setFromRotationMatrix(mBasis);

      eTmp.set(visualPitch, ring.yaw, bankRoll, 'YXZ');
      qLocal.setFromEuler(eTmp);
      st.q.copy(torus.qRootY).multiply(qRingFrame).multiply(qLocal);

      root.position.copy(st.pos);
      root.quaternion.copy(st.q);
    }

    function syncSpaceTransform() {
      eTmp.set(visualPitch, spaceYaw, bankRoll, 'YXZ');
      st.q.setFromEuler(eTmp);
      root.position.copy(st.pos);
      root.quaternion.copy(st.q);
    }

    function tryInitPad() {
      if (padReady) return true;
      const startAtTorus = !!torus && !/[?&](skycity=1|torus=0|island=1|spawn=)/.test(location.search);
      if (startAtTorus && torus.localToWorld) {
        padInfo = { inTorus: true, th: (torus.nav?.th ?? 0) + 14 / Rm, latZ: 9, h: 0.35, yaw: 0 };
        padReady = true;
        reset(true);
        return true;
      }
      const p = world && world.pad ? world.pad() : null;
      if (!p) return false;
      padInfo = { inTorus: false, x: p.x, y: p.y, z: p.z, yaw: (p.yaw || 0) + Math.PI };
      padReady = true;
      reset(true);
      return true;
    }

    function reset(silent = false) {
      if (!padReady && !tryInitPad()) return;
      st.vel.set(0, 0, 0);
      ring.vArc = ring.vLat = ring.vH = 0;
      bankRoll = visualPitch = 0;
      throttleCur = 0.06;
      overdriveRamp = 0;
      chaseInit = false;
      st.grounded = true;
      if (padInfo.inTorus && torus) {
        inRing = true;
        ring.th = padInfo.th;
        ring.latZ = padInfo.latZ;
        ring.h = Math.max(0.25, torus.walkFloorAt(ring.th, ring.latZ, 0.5) + 0.15);
        ring.yaw = padInfo.yaw;
        ring.pitch = 0;
        ring.lastDistrict = torus.districtAtAngle(ring.th).name;
        dockTarget = 0.0;
        dockCur = 0.0;
        dart.setDock(0.0);
        agl = 0;
        syncRingTransform();
      } else {
        inRing = false;
        st.pos.set(padInfo.x, padInfo.y, padInfo.z);
        spaceYaw = padInfo.yaw;
        spacePitch = 0;
        dockTarget = 1.0;
        dockCur = 1.0;
        dart.setDock(1.0);
        agl = 0;
        syncSpaceTransform();
      }
      if (st.seated && me) {
        me.yaw = inRing ? ring.yaw : spaceYaw;
        me.pitch = 0;
        prevYaw = me.yaw;
      }
      if (!silent) toast?.('Dart Wedge', 'Reset to landing pad');
    }

    function switchFrame() {
      if (!torus) return;
      if (inRing) {
        // Transition smoothly from curved Torus Ring -> Open Space (auto-seals Space Rig!)
        syncRingTransform();
        vFwd.set(0, 0, -1).applyQuaternion(st.q).normalize();
        spaceYaw = Math.atan2(-vFwd.x, -vFwd.z);
        spacePitch = clamp(Math.asin(clamp(vFwd.y, -0.92, 0.92)), -1.15, 1.15);
        // Convert curvilinear velocity into world 3D velocity
        vRight.set(0, 0, 1);
        const s = Math.sin(ring.th), c = Math.cos(ring.th);
        vUp.set(-s, c, 0);
        vBack.set(-c, -s, 0);
        mBasis.makeBasis(vRight, vUp, vBack);
        qRingFrame.setFromRotationMatrix(mBasis);
        qLocal.copy(torus.qRootY).multiply(qRingFrame);
        st.vel.set(ring.vLat, ring.vH, -ring.vArc).applyQuaternion(qLocal);

        inRing = false;
        st.grounded = false;
        dockTarget = 1.0; // auto-seal Space Rig for vacuum & Sky City transit!
        if (me) { me.yaw = spaceYaw; me.pitch = spacePitch; prevYaw = me.yaw; }
        chaseInit = false;
        toast?.('Space Rig Sealing · Open Space', 'Hold Shift for Max Burn to Sky City · Press H near Torus to re-lock gravity');
      } else {
        const distC = Math.hypot(st.pos.x - torus.center.x, st.pos.y - torus.center.y, st.pos.z - torus.center.z);
        if (distC > Rm + 950) {
          toast?.('Too far from Torus', 'Fly closer to the Stanford Torus ring to lock ring gravity');
          return;
        }
        const loc = torus.worldToLocal(st.pos.x, st.pos.y, st.pos.z);
        ring.th = ((Math.atan2(loc.x, -loc.y) % TWO_PI) + TWO_PI) % TWO_PI;
        ring.latZ = clamp(loc.z, -295, 295);
        const fl = torus.walkFloorAt(ring.th, ring.latZ, 12);
        ring.h = clamp(Rm - Math.hypot(loc.x, loc.y), fl + 2.0, torus.archCeilH(ring.latZ) - 16);

        // Project world forward & velocity back into ring basis
        vFwd.set(0, 0, -1).applyQuaternion(st.q).normalize();
        const s = Math.sin(ring.th), c = Math.cos(ring.th);
        vRight.set(0, 0, 1); vUp.set(-s, c, 0); vBack.set(-c, -s, 0);
        mBasis.makeBasis(vRight, vUp, vBack);
        qRingFrame.setFromRotationMatrix(mBasis);
        qLocal.copy(torus.qRootY).multiply(qRingFrame).invert();
        vTmp.copy(vFwd).applyQuaternion(qLocal);
        ring.yaw = Math.atan2(-vTmp.x, -vTmp.z);
        ring.pitch = clamp(Math.asin(clamp(vTmp.y, -0.85, 0.85)), -0.9, 0.9);
        vTmp2.copy(st.vel).applyQuaternion(qLocal);
        ring.vLat = clamp(vTmp2.x, -90, 90);
        ring.vH = clamp(vTmp2.y, -45, 45);
        ring.vArc = clamp(-vTmp2.z, -140, 140);

        inRing = true;
        st.grounded = false;
        ring.lastDistrict = torus.districtAtAngle(ring.th).name;
        if (me) { me.yaw = ring.yaw; me.pitch = ring.pitch; prevYaw = me.yaw; }
        chaseInit = false;
        toast?.('Torus Ring Gravity Locked', 'Press B to undock Space Rig into Open-Air GT Cruiser mode');
      }
    }

    function toggleRig() {
      if (!inRing && dockTarget > 0.5) {
        toast?.('Space Rig Required', 'Press H inside the Torus ring to undock into Open-Air GT mode');
        return;
      }
      dockTarget = dockTarget > 0.5 ? 0.0 : 1.0;
      toast?.(dockTarget > 0.5 ? 'Space Rig Docking' : 'Space Rig Undocking',
        dockTarget > 0.5 ? 'Clamshell sealing · Heavy scramjet boosters armed' : 'Open-Air GT Cruiser mode');
    }

    function summonAndBoard() {
      if (st.seated) return board();
      ensureAudio();
      if (!padReady) tryInitPad();
      if (torus && torus.nav && torus.nav.active) {
        inRing = true;
        ring.th = torus.nav.th;
        ring.latZ = clamp(torus.nav.latZ, -295, 295);
        const fl = torus.walkFloorAt(ring.th, ring.latZ, torus.nav.h);
        ring.h = Math.max(fl + 0.25, torus.nav.h);
        ring.yaw = me ? me.yaw : 0;
        ring.pitch = 0;
        ring.vArc = ring.vLat = ring.vH = 0;
        ring.lastDistrict = torus.districtAtAngle(ring.th).name;
        dockTarget = 0.0;
        st.grounded = ring.h <= fl + 1.2;
        syncRingTransform();
      } else if (me) {
        inRing = false;
        st.pos.set(me.x, me.y + 0.4, me.z);
        st.vel.set(0, 0, 0);
        spaceYaw = me.yaw;
        spacePitch = 0;
        dockTarget = 1.0;
        st.grounded = false;
        syncSpaceTransform();
      }
      board(true);
    }

    function board(force = false) {
      if (!padReady && !tryInitPad()) return false;
      ensureAudio();

      if (st.seated) {
        // Dismount cleanly right beside the Dart Wedge!
        st.seated = false;
        st.flying = false;
        hud(false);
        dart.setHeadVisible?.(true);
        dart.setHover(false);
        if (inRing && torus) {
          const fl = torus.walkFloorAt(ring.th, ring.latZ, ring.h);
          if (ring.h < fl + 6) { ring.h = fl + 0.15; st.grounded = true; }
          ring.vArc = ring.vLat = ring.vH = 0;
          syncRingTransform();
          const exitLat = clamp(ring.latZ + 3.2, -304, 304);
          const exitH = torus.walkFloorAt(ring.th, exitLat, ring.h);
          torus.setNav(ring.th, exitLat, Math.max(0, exitH), ring.yaw, 0.08, false);
        } else if (me) {
          vTmp.set(3.2, 0.4, 0).applyQuaternion(st.q).add(st.pos);
          const g = world?.ground ? world.ground(vTmp.x, vTmp.z, vTmp.y + 2) : vTmp.y;
          me.x = vTmp.x; me.z = vTmp.z;
          me.y = Number.isFinite(g) && Math.abs(vTmp.y - g) < 12 ? g : vTmp.y;
          me.yaw = spaceYaw; me.pitch = 0;
          me.flying = !(Number.isFinite(g) && Math.abs(vTmp.y - g) < 12);
        }
        toast?.('Dismounted', 'Press F near Dart Wedge or J anywhere to summon');
        return true;
      }

      if (!force && !st.near) return false;
      if (torus && torus.nav) torus.nav.active = false;
      st.seated = true;
      st.flying = true;
      chaseInit = false;
      dart.setHover(true);
      if (me) {
        me.flying = false;
        me.yaw = inRing ? ring.yaw : spaceYaw;
        me.pitch = inRing ? ring.pitch : spacePitch;
        prevYaw = me.yaw;
      }
      hud(true);
      if (!shownHint) {
        shownHint = true;
        toast?.('Dart Wedge Online', 'WASD + Mouse fly · Space/C climb · Shift Max Burn · B Space Rig · H Ring/Space · V Cam');
      }
      return true;
    }

    function onKey(code) {
      if (code === 'KeyV') {
        st.view = 1 - st.view;
        chaseInit = false;
        toast?.(st.view === 0 ? 'Cockpit View' : 'Chase View', 'Press V to switch camera');
      } else if (code === 'KeyB') {
        toggleRig();
      } else if (code === 'KeyH') {
        switchFrame();
      } else if (code === 'KeyR') {
        reset(false);
      }
    }

    function drive(dt, input) {
      if (!st.seated) return false;
      const sdt = Math.min(dt || 1 / 60, 0.05);
      const pedal = input?.pedal || 0;
      const steer = input?.steer || 0;
      const upBtn = !!input?.brake; // Space
      const dnBtn = !!input?.down;  // C
      const boost = !!input?.boost; // Shift
      const yawTrim = input?.roll || 0; // Q / E

      // Read mouse steering cleanly from me.yaw / me.pitch
      if (me) {
        me.yaw -= yawTrim * 1.9 * sdt;
        let dy = me.yaw - prevYaw;
        while (dy > Math.PI) dy -= TWO_PI;
        while (dy < -Math.PI) dy += TWO_PI;
        prevYaw = me.yaw;
        const instYawRate = clamp(dy / Math.max(0.008, sdt), -3.5, 3.5);
        yawRateSm += (instYawRate - yawRateSm) * Math.min(1, sdt * 10);
      }

      const vIn = (upBtn ? 1 : 0) - (dnBtn ? 1 : 0);
      const isSealed = dockCur > 0.90;

      // Smooth throttle & Max Burn overdrive ramp
      const activeThrust = Math.max(Math.abs(pedal), Math.abs(steer) * 0.65, Math.abs(vIn) * 0.5);
      const wantThr = boost ? 1.0 : (st.grounded && activeThrust < 0.05 ? 0.08 : clamp(0.28 + activeThrust * 0.44, 0.22, 0.72));
      throttleCur += (wantThr - throttleCur) * Math.min(1, sdt * (boost ? 7.5 : 4.5));
      overdriveRamp = boost ? Math.min(1, overdriveRamp + sdt * 2.2) : Math.max(0, overdriveRamp - sdt * 3.8);

      if (inRing && torus) {
        ring.yaw = me ? me.yaw : ring.yaw;
        ring.pitch = clamp(me ? me.pitch : 0, -0.78, 0.78);

        // Takeoff smoothly from parked state on Space OR W!
        if (st.grounded && (upBtn || Math.abs(pedal) > 0.1 || Math.abs(steer) > 0.1 || boost)) {
          st.grounded = false;
          ring.vH = Math.max(ring.vH, 4.0);
        }

        const maxSpd = boost ? (isSealed ? 195 : 118) : (isSealed ? 75 : 58);
        const cy = Math.cos(ring.yaw), sy = Math.sin(ring.yaw);
        const cp = Math.cos(ring.pitch), sp = Math.sin(ring.pitch);

        // Forward vector in ring (arc, lat, up): fwdArc = cy*cp, fwdLat = -sy*cp, fwdH = sp
        // Right vector in ring: rightArc = sy, rightLat = cy
        const cmdArc = (pedal * cy * cp + steer * sy * 0.72) * maxSpd;
        const cmdLat = (-pedal * sy * cp + steer * cy * 0.72) * maxSpd;
        const cmdH   = (pedal * sp * maxSpd * 0.85) + vIn * (boost ? 48 : 26);

        const resp = boost ? 3.8 : 4.6;
        const k = 1 - Math.exp(-resp * sdt);
        if (!st.grounded) {
          ring.vArc += (cmdArc - ring.vArc) * k;
          ring.vLat += (cmdLat - ring.vLat) * k;
          ring.vH   += (cmdH - ring.vH) * (1 - Math.exp(-5.2 * sdt));
        } else {
          ring.vArc = ring.vLat = ring.vH = 0;
        }

        ring.th = ((ring.th + (ring.vArc * sdt) / Math.max(1200, Rm - ring.h)) % TWO_PI + TWO_PI) % TWO_PI;
        ring.latZ = clamp(ring.latZ + ring.vLat * sdt, -296, 296);

        const floorH = Math.max(0.2, torus.walkFloorAt(ring.th, ring.latZ, ring.h));
        const ceilH = Math.max(floorH + 30, torus.archCeilH(ring.latZ) - 14);
        ring.h += ring.vH * sdt;

        if (ring.h <= floorH + 0.25) {
          ring.h = floorH + 0.20;
          if (ring.vH < 0) ring.vH = 0;
          if (dnBtn && Math.hypot(ring.vArc, ring.vLat) < 8) st.grounded = true;
        } else if (ring.h > ceilH) {
          ring.h = ceilH;
          if (ring.vH > 0) ring.vH = 0;
        }
        agl = Math.max(0, ring.h - floorH);

        // Visual bank & nose pitch
        const wantBank = st.grounded ? 0 : clamp(-steer * 0.38 + yawRateSm * 0.22, -0.55, 0.55);
        const wantPitch = st.grounded ? 0 : clamp(ring.pitch * 0.65 - pedal * 0.06, -0.45, 0.45);
        bankRoll += (wantBank - bankRoll) * Math.min(1, sdt * 7.0);
        visualPitch += (wantPitch - visualPitch) * Math.min(1, sdt * 7.0);

        syncRingTransform();

        // Keep player world coordinates & Torus district toasts updated!
        if (me) { me.x = st.pos.x; me.y = st.pos.y; me.z = st.pos.z; }
        const dName = torus.districtAtAngle(ring.th).name;
        if (dName !== ring.lastDistrict) {
          ring.lastDistrict = dName;
          toast?.(dName, 'Dart Wedge · Shift Max Burn · B Space Rig · H Open Space');
        }
      } else {
        // --- OPEN SPACE & SKY CITY 3D FLIGHT ---
        spaceYaw = me ? me.yaw : spaceYaw;
        spacePitch = clamp(me ? me.pitch : 0, -1.25, 1.25);

        if (st.grounded && (upBtn || Math.abs(pedal) > 0.1 || boost)) {
          st.grounded = false;
          st.vel.y = Math.max(st.vel.y, 4.5);
        }

        // Massive Space Rig transit speed (up to 480 m/s on Shift!) for effortless Torus <-> Sky City crossing!
        const maxSpd = boost ? (isSealed ? 480 : 140) : (isSealed ? 110 : 62);
        const sy = Math.sin(spaceYaw), cy = Math.cos(spaceYaw);
        const cp = Math.cos(spacePitch), sp = Math.sin(spacePitch);

        vFwd.set(-sy * cp, sp, -cy * cp);
        vSide.set(cy, 0, -sy);

        const cmdVx = (vFwd.x * pedal + vSide.x * steer * 0.70) * maxSpd;
        const cmdVy = vFwd.y * pedal * maxSpd + vIn * (boost ? 75 : 32);
        const cmdVz = (vFwd.z * pedal + vSide.z * steer * 0.70) * maxSpd;

        const k = 1 - Math.exp(-(boost ? 2.8 : 4.2) * sdt);
        if (!st.grounded) {
          st.vel.x += (cmdVx - st.vel.x) * k;
          st.vel.y += (cmdVy - st.vel.y) * k;
          st.vel.z += (cmdVz - st.vel.z) * k;
        } else {
          st.vel.set(0, 0, 0);
        }

        st.pos.addScaledVector(st.vel, sdt);

        // Sky City building wall collision & terrace ground landing
        if (world?.hit) {
          const hRes = world.hit(st.pos.x, st.pos.y + 0.6, st.pos.z, 1.8);
          if (hRes) {
            st.pos.x = hRes.x; st.pos.z = hRes.z;
            const vn = st.vel.x * hRes.nx + st.vel.z * hRes.nz;
            if (vn < 0) { st.vel.x -= hRes.nx * vn * 1.1; st.vel.z -= hRes.nz * vn * 1.1; }
          }
        }
        const gY = world?.ground ? world.ground(st.pos.x, st.pos.z, st.pos.y + 2.5) : -Infinity;
        if (Number.isFinite(gY)) {
          agl = Math.max(0, st.pos.y - gY);
          if (st.pos.y < gY + 0.20) {
            st.pos.y = gY + 0.18;
            if (st.vel.y < 0) st.vel.y = 0;
            if (dnBtn && st.vel.length() < 10) st.grounded = true;
          }
        } else {
          agl = Math.max(0, st.pos.y);
        }

        const wantBank = st.grounded ? 0 : clamp(-steer * 0.42 + yawRateSm * 0.24, -0.62, 0.62);
        const wantPitch = st.grounded ? 0 : clamp(spacePitch * 0.85, -0.85, 0.85);
        bankRoll += (wantBank - bankRoll) * Math.min(1, sdt * 6.5);
        visualPitch += (wantPitch - visualPitch) * Math.min(1, sdt * 6.5);

        syncSpaceTransform();
        if (me) { me.x = st.pos.x; me.y = st.pos.y; me.z = st.pos.z; }
      }

      // Feed live pitch & turn vectoring straight into all 5 Dart Wedge nozzles!
      const vecP = clamp((inRing ? ring.pitch : spacePitch) * 0.9 + vIn * 0.45, -1, 1);
      const vecR = clamp(steer * 0.75 - yawRateSm * 0.55, -1, 1);
      dart.setVector(vecP, vecR);
      dart.setThrottle(throttleCur);

      // Dynamic speed FOV boost on Max Burn!
      const wantFov = 1.0 + overdriveRamp * 0.14;
      curFov += (wantFov - curFov) * Math.min(1, sdt * 5.0);

      updateHudText();
      return true;
    }

    function pose(t, dt) {
      if (!padReady) tryInitPad();
      const sdt = Math.min(dt || 1 / 60, 0.05);

      // Smooth Space Rig dock/seal animation (takes ~1.8s so you can watch the clamshell drop & lock!)
      if (Math.abs(dockTarget - dockCur) > 0.001) {
        const dir = dockTarget > dockCur ? 1 : -1;
        dockCur = clamp(dockCur + dir * sdt * 0.58, 0, 1);
        dart.setDock(dockCur);
      }

      if (!st.seated) {
        dart.setThrottle(0.05);
        dart.setVector(0, 0);
        dart.setHeadVisible?.(false); // empty parked seat looks ready for you to hop in!
        dart.setRiderVisible(false);
        if (inRing) syncRingTransform();
        else syncSpaceTransform();
      } else {
        dart.setRiderVisible(true);
        dart.setHeadVisible?.(st.view !== 0); // hide skull inside Cockpit View, show full pilot in Chase View!
      }

      dart.update(t, sdt);
      updateAudio();
    }

    function view() {
      if (!st.seated) return null;
      if (st.view === 0) {
        // COCKPIT VIEW: Reclined pilot eye position looking over the 6 glowing screens through clear framed glass!
        // In craftWrap (rotated 180 deg Y), dart local (0, 1.33, -0.34) -> root local (0, 1.33, +0.34)!
        const eyeY = dockCur > 0.02 ? 1.33 : 1.31;
        vTmp.set(0, eyeY, 0.34).applyQuaternion(st.q).add(st.pos);
        camOut.x = vTmp.x; camOut.y = vTmp.y; camOut.z = vTmp.z;
        camOut.quat.copy(st.q);
        camOut.fov = curFov;
        camOut.near = 0.06;
        return camOut;
      }

      // CHASE VIEW: Smoothly damped third-person camera behind & slightly above the Dart Wedge!
      const distBack = 7.4 + overdriveRamp * 1.6;
      const distUp = 2.15 + overdriveRamp * 0.25;
      chaseTarget.set(0, distUp, distBack).applyQuaternion(st.q).add(st.pos);
      if (!chaseInit) {
        chasePos.copy(chaseTarget);
        chaseInit = true;
      } else {
        chasePos.lerp(chaseTarget, 0.22);
      }
      chaseLookAt.set(0, 0.95, -5.0).applyQuaternion(st.q).add(st.pos);
      vUp.set(0, 1, 0).applyQuaternion(st.q);
      chaseMat.lookAt(chasePos, chaseLookAt, vUp);
      qChase.setFromRotationMatrix(chaseMat);

      camOut.x = chasePos.x; camOut.y = chasePos.y; camOut.z = chasePos.z;
      camOut.quat.copy(qChase);
      camOut.fov = curFov;
      camOut.near = 0.25;
      return camOut;
    }

    function ladder() {
      ladderOut.copy(st.pos);
      return ladderOut;
    }

    function label() {
      return st.seated ? 'Exit Dart Wedge' : st.near ? 'Board Dart Wedge' : '';
    }

    return {
      st, root, dart,
      pose, drive, view, board, summonAndBoard, reset, onKey, ladder, label, hud,
    };
  }
