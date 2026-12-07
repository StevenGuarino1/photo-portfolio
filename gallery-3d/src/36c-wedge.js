  // The Wedge's flight (Gemini round 17, thinking low). Interface: for-gemini/round17/PROMPT.md
function makeWedge({ R, me, toast, world, night, variant = 'A' }) {
  const DEG = Math.PI / 180;
  const GRAVITY = 9.8;
  const CRUISE_SPEED = 35;
  const BOOST_SPEED = 55;
  const CLIMB_SPEED = 14;
  const ACCEL = 12;
  const BOOST_ACCEL = 20;
  const ASSIST_TAU = 0.6;
  const MAX_ALT_ABOVE_CITY = 600;
  const FALL_RESET_BELOW_PAD = 400;
  const HULL_RADIUS = 1.4;
  const HULL_OFFSETS = [2.0, 0.0, -2.0];

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  // --- Scene root & model ---
  const root = new THREE.Group();
  root.name = 'wedge-root';
  const model = buildWedge(variant, {
    boosters: false,
    legsDown: true,
    shuttersOpen: true,
    night: false,
  });
  root.add(model);

  // Subtle downward hover/landing light under the hull
  const hoverLight = new THREE.PointLight(0x9ecbff, 0, 18, 1.6);
  hoverLight.position.set(0, 0.45, 0.3);
  root.add(hoverLight);

  if (R && R.scene) R.scene.add(root);

  const ud = model.userData || {};
  const eyeLocal = ud.eyePos
    ? ud.eyePos.clone()
    : new THREE.Vector3(0.45, 1.55, 0.85);

  // --- Public state read by the game ---
  const st = {
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    flying: false,
    seated: false,
    near: false,
    grounded: true,
    view: 0, // 0 = cockpit, 1 = chase
    climb: 0,
  };

  // --- Internal flight & camera state ---
  let padReady = false;
  let padInfo = null;
  let assist = true;
  let legsDown = true;
  let lastNight = false;
  let shownHint = false;

  let shipYaw = 0;
  let yawTarget = 0;
  let yawRate = 0;
  let visualPitch = 0;
  let visualRoll = 0;
  let lookPitch = 0;

  let agl = 0;
  let lastDt = 1 / 60;
  let curFov = 1;
  let shake = 0;
  let shakePhase = 0;
  let thrustLevel = 0;
  let wallProx = 0;
  let wallProbeTick = 0;
  let hudVisible = false;
  let hudLastText = '';

  // Edge detection for thruster puffs
  let prevStrafe = false;
  let prevClimb = false;
  let puffCooldown = 0;

  // --- Pre-allocated math temporaries (zero per-frame allocations) ---
  const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const tmpFwd = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();
  const tmpEyeWorld = new THREE.Vector3();
  const tmpSway = new THREE.Vector3();
  const prevVel = new THREE.Vector3();
  const localAccel = new THREE.Vector3();
  const ladderPos = new THREE.Vector3();
  const ladderLocal = new THREE.Vector3(2.1, 0, 0.6);
  const chasePos = new THREE.Vector3();
  const chaseTarget = new THREE.Vector3();
  const chaseLook = new THREE.Vector3();
  let chaseInit = false;

  const camOut = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 1 };

  // --- HUD (tiny DOM, bottom centre) ---
  let hudEl = null;
  function ensureHud() {
    if (hudEl || typeof document === 'undefined') return hudEl;
    hudEl = document.createElement('div');
    hudEl.style.cssText = [
      'position:fixed',
      'left:50%',
      'bottom:18px',
      'transform:translateX(-50%)',
      'padding:6px 12px',
      'border-radius:6px',
      'background:rgba(10,14,22,0.68)',
      'border:1px solid rgba(160,200,255,0.22)',
      'color:#e6f0ff',
      'font:13px/1.35 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
      'letter-spacing:0.03em',
      'pointer-events:none',
      'user-select:none',
      'white-space:pre',
      'z-index:20',
      'display:none',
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
    const spd = Math.round(st.vel.length());
    const altStr = Number.isFinite(agl) ? `${Math.max(0, Math.round(agl))} m` : '---';
    const assistStr = assist ? 'ASSIST ON' : 'ASSIST OFF';
    const stateStr = st.grounded ? '  PARKED' : '';
    const txt = `SPD ${String(spd).padStart(2, ' ')} m/s  |  ALT ${altStr.padStart(5, ' ')}  |  ${assistStr}${stateStr}`;
    if (txt !== hudLastText) {
      hudEl.textContent = txt;
      hudLastText = txt;
    }
  }

  // --- Web Audio (created on first board() user gesture) ---
  let audio = null;

  function ensureAudio() {
    if (audio) {
      if (audio.ctx.state === 'suspended') {
        audio.ctx.resume().catch(() => {});
      }
      return audio;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();

      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      // Engine hum: two detuned oscillators -> lowpass -> engineGain
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 160;
      engFilter.Q.value = 1.4;

      const engGain = ctx.createGain();
      engGain.gain.value = 0.22;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 56;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 113.5;

      osc1.connect(engFilter);
      osc2.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(master);
      osc1.start();
      osc2.start();

      // Shared 2-second white noise buffer for wind & thruster puffs
      const sr = ctx.sampleRate;
      const noiseBuf = ctx.createBuffer(1, sr * 2, sr);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Wind loop -> bandpass -> windGain
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.6;

      const windGain = ctx.createGain();
      windGain.gain.value = 0;

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();

      audio = {
        ctx,
        master,
        osc1,
        osc2,
        engFilter,
        engGain,
        windFilter,
        windGain,
        noiseBuf,
      };
    } catch (e) {
      audio = null;
    }
    return audio;
  }

  function triggerPuff(intensity = 1) {
    if (!audio || !st.seated || puffCooldown > 0) return;
    puffCooldown = 0.2;
    try {
      const { ctx, noiseBuf, master } = audio;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;

      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(520 + Math.random() * 140, now);
      flt.Q.value = 1.2;

      const g = ctx.createGain();
      const peak = clamp(0.16 * intensity, 0.04, 0.24);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      src.connect(flt);
      flt.connect(g);
      g.connect(master);

      src.start(now, Math.random() * 1.4, 0.18);
    } catch (e) {
      // ignore transient audio errors
    }
  }

  function updateAudio(dt) {
    if (!audio) return;
    const { ctx, master, osc1, osc2, engFilter, engGain, windFilter, windGain } = audio;
    const now = ctx.currentTime;
    const spd = st.vel.length();
    const spdFrac = clamp(spd / BOOST_SPEED, 0, 1);

    // Master gain: 0.25 seated, soft idle within 25 m when parked, 0 otherwise
    let targetMaster = 0;
    if (st.seated) {
      targetMaster = 0.25;
    } else if (padReady && me) {
      const dist = Math.hypot(me.x - st.pos.x, me.y - st.pos.y, me.z - st.pos.z);
      if (dist < 25) {
        targetMaster = 0.055 * (1 - dist / 25);
      }
    }
    master.gain.setTargetAtTime(targetMaster, now, 0.12);

    // Engine pitch & filter rise with thrust and speed
    const load = st.seated
      ? clamp(thrustLevel * 0.65 + spdFrac * 0.45 + (st.grounded ? 0 : 0.15), 0, 1.2)
      : 0;
    osc1.frequency.setTargetAtTime(54 + load * 44, now, 0.08);
    osc2.frequency.setTargetAtTime(109 + load * 89, now, 0.08);
    engFilter.frequency.setTargetAtTime(140 + load * 480, now, 0.08);
    engGain.gain.setTargetAtTime(0.18 + load * 0.28, now, 0.08);

    // Wind: louder with speed + extra whoosh near building walls
    const wallBoost = wallProx * clamp(spd / 25, 0, 1.2);
    const windLevel = st.seated
      ? clamp(spdFrac * 0.36 + wallBoost * 0.32, 0, 0.65)
      : 0;
    windGain.gain.setTargetAtTime(windLevel, now, 0.09);
    windFilter.frequency.setTargetAtTime(
      260 + spdFrac * 920 + wallBoost * 420,
      now,
      0.09
    );

    if (puffCooldown > 0) puffCooldown = Math.max(0, puffCooldown - dt);
  }

  // --- Helpers ---
  function setLegs(down) {
    if (legsDown === down) return;
    legsDown = down;
    if (ud.setLegsDown) ud.setLegsDown(down);
  }

  function updateOrientationQuat() {
    tmpEuler.set(visualPitch, shipYaw, visualRoll, 'YXZ');
    st.q.setFromEuler(tmpEuler);
  }

  function tryInitPad() {
    if (padReady) return true;
    const p = world && world.pad ? world.pad() : null;
    if (!p) return false;
    padInfo = { x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0 };
    padReady = true;
    reset(true);
    return true;
  }

  function reset(silent = false) {
    if (!padReady && !tryInitPad()) return;
    st.pos.set(padInfo.x, padInfo.y, padInfo.z);
    st.vel.set(0, 0, 0);
    prevVel.set(0, 0, 0);
    localAccel.set(0, 0, 0);
    tmpSway.set(0, 0, 0);

    shipYaw = padInfo.yaw;
    yawTarget = padInfo.yaw;
    yawRate = 0;
    visualPitch = 0;
    visualRoll = 0;
    lookPitch = 0;
    shake = 0;
    thrustLevel = 0;
    wallProx = 0;
    agl = 0;
    chaseInit = false;

    st.grounded = true;
    st.flying = false;
    st.climb = 0;
    setLegs(true);
    updateOrientationQuat();

    root.position.copy(st.pos);
    root.quaternion.copy(st.q);

    if (!silent && toast) {
      toast('The Wedge', 'Reset on the landing pad');
    }
  }

  function ladder() {
    ladderPos.copy(ladderLocal).applyQuaternion(st.q).add(st.pos);
    return ladderPos;
  }

  function label() {
    return st.seated ? 'Get out' : 'Board the Wedge';
  }

  function board() {
    if (!padReady && !tryInitPad()) return;

    if (!st.seated) {
      if (!st.near) return;
      st.seated = true;
      st.view = 0;
      lookPitch = 0;
      yawTarget = shipYaw;
      chaseInit = false;

      if (me) {
        me.yaw = 0;
        me.pitch = 0;
      }
      if (ud.setShutters) ud.setShutters(true);
      ensureAudio();

      if (!shownHint && toast) {
        shownHint = true;
        toast('The Wedge', 'Space lift · C descend · Shift boost · V view · Z assist');
      }
      return;
    }

    // Getting out: require grounded
    if (!st.grounded) {
      if (toast) toast('Land first', 'Set down on a deck or pad to get out');
      return;
    }

    st.seated = false;
    hud(false);

    const lp = ladder();
    const g = world && world.ground ? world.ground(lp.x, lp.z, lp.y + 1.5) : lp.y;
    if (me) {
      me.x = lp.x;
      me.z = lp.z;
      me.y = Number.isFinite(g) ? g : lp.y;
      me.yaw = shipYaw + Math.PI;
      me.pitch = 0;
    }
  }

  function onKey(code) {
    if (!st.seated) return;
    if (code === 'KeyV') {
      st.view = st.view === 0 ? 1 : 0;
      chaseInit = false;
      if (toast) toast('Camera', st.view === 0 ? 'Cockpit view' : 'Chase view');
    } else if (code === 'KeyR') {
      reset(false);
    } else if (code === 'KeyZ') {
      assist = !assist;
      if (toast) toast('Flight Assist', assist ? 'ASSIST ON (hover & damp)' : 'ASSIST OFF (raw momentum)');
    }
  }

  // --- Flight physics ---
  function drive(dt, input) {
    if (!st.seated) return false;
    if (!padReady && !tryInitPad()) return true;

    const sdt = clamp(dt || 0.016, 0.001, 0.05);
    lastDt = sdt;

    // Read mouse look deltas and zero them
    const lookX = me ? -me.yaw : 0;
    const lookY = me ? -me.pitch : 0;
    if (me) {
      me.yaw = 0;
      me.pitch = 0;
    }

    const steer = (input && input.steer) || 0;
    const pedal = (input && input.pedal) || 0;
    const brake = !!(input && input.brake);
    const down = !!(input && input.down);
    const boost = !!(input && input.boost);
    const rollKey = (input && input.roll) || 0;

    // Smoothed yaw turning (mouse + Q/E)
    yawTarget -= lookX;
    yawTarget -= rollKey * 1.45 * sdt;
    const prevYaw = shipYaw;
    const yawAlpha = 1 - Math.exp(-sdt * 12);
    shipYaw += (yawTarget - shipYaw) * yawAlpha;
    yawRate = (shipYaw - prevYaw) / sdt;

    // Mouse pitch tilts the view (clamped ±80 deg)
    lookPitch = clamp(lookPitch - lookY, -80 * DEG, 80 * DEG);

    // Thruster puff triggers on strafe/climb start
    const strafeActive = Math.abs(steer) > 0.35;
    const climbActive = brake || down;
    if (!st.grounded) {
      if (strafeActive && !prevStrafe) triggerPuff(0.85);
      if (climbActive && !prevClimb) triggerPuff(1.0);
    }
    prevStrafe = strafeActive;
    prevClimb = climbActive;

    // Takeoff from grounded
    if (st.grounded) {
      if (brake) {
        st.grounded = false;
        st.flying = true;
        st.vel.y = Math.max(st.vel.y, 2.8);
        triggerPuff(1.2);
      } else {
        st.vel.set(0, 0, 0);
        thrustLevel = 0.05;
        visualPitch += (0 - visualPitch) * (1 - Math.exp(-sdt * 8));
        visualRoll += (0 - visualRoll) * (1 - Math.exp(-sdt * 8));
        updateOrientationQuat();
        return true;
      }
    }

    // Heading basis (nose = +Z, right = -X)
    const sinY = Math.sin(shipYaw);
    const cosY = Math.cos(shipYaw);
    tmpFwd.set(sinY, 0, cosY);
    tmpRight.set(-cosY, 0, sinY);

    const maxSpd = boost ? BOOST_SPEED : CRUISE_SPEED;
    const acc = boost ? BOOST_ACCEL : ACCEL;
    const vInput = (brake ? 1 : 0) - (down ? 1 : 0);

    prevVel.copy(st.vel);

    if (assist) {
      // Commanded horizontal velocity
      const cmdVx = tmpFwd.x * pedal * maxSpd + tmpRight.x * steer * (maxSpd * 0.72);
      const cmdVz = tmpFwd.z * pedal * maxSpd + tmpRight.z * steer * (maxSpd * 0.72);

      // Ease velocity toward commanded with ASSIST_TAU, capped by acceleration
      let dvx = (cmdVx - st.vel.x) / ASSIST_TAU;
      let dvz = (cmdVz - st.vel.z) / ASSIST_TAU;
      const dvMag = Math.hypot(dvx, dvz);
      const maxAcc = acc * 1.45;
      if (dvMag > maxAcc) {
        const s = maxAcc / dvMag;
        dvx *= s;
        dvz *= s;
      }
      st.vel.x += dvx * sdt;
      st.vel.z += dvz * sdt;

      // Vertical hover hold + climb/descend
      const cmdVy = vInput * CLIMB_SPEED;
      const vAcc = boost ? 22 : 16;
      const dvy = clamp((cmdVy - st.vel.y) / 0.45, -vAcc, vAcc);
      st.vel.y += dvy * sdt;
    } else {
      // ASSIST OFF: raw momentum, gravity unless holding Space, light drag
      st.vel.y -= GRAVITY * sdt;
      if (brake) st.vel.y += (GRAVITY + 14) * sdt;
      if (down) st.vel.y -= 10 * sdt;

      st.vel.x += (tmpFwd.x * pedal + tmpRight.x * steer * 0.72) * acc * sdt;
      st.vel.z += (tmpFwd.z * pedal + tmpRight.z * steer * 0.72) * acc * sdt;

      const hDrag = Math.exp(-0.18 * sdt);
      st.vel.x *= hDrag;
      st.vel.z *= hDrag;
      st.vel.y *= Math.exp(-0.12 * sdt);

      // Soft horizontal cap
      const hSpd = Math.hypot(st.vel.x, st.vel.z);
      const hardCap = BOOST_SPEED * 1.25;
      if (hSpd > hardCap) {
        const s = (hardCap + (hSpd - hardCap) * Math.exp(-sdt * 3)) / hSpd;
        st.vel.x *= s;
        st.vel.z *= s;
      }
    }

    // Soft altitude ceiling
    const maxAlt = ((world && world.cityTop) || 300) + MAX_ALT_ABOVE_CITY;
    if (st.pos.y > maxAlt) {
      st.vel.y -= (st.pos.y - maxAlt) * 1.5 * sdt;
    }

    // Track thrust level for audio & hover light
    const inputMag = Math.min(1, Math.hypot(pedal, steer) + Math.abs(vInput) * 0.6);
    thrustLevel += ((inputMag * (boost ? 1.2 : 0.85)) - thrustLevel) * (1 - Math.exp(-sdt * 6));

    // Sub-stepped movement & collisions (max ~1.4 m per step)
    const stepDist = st.vel.length() * sdt;
    const steps = Math.max(1, Math.min(8, Math.ceil(stepDist / 1.4)));
    const subDt = sdt / steps;

    for (let s = 0; s < steps; s++) {
      st.pos.addScaledVector(st.vel, subDt);

      // 3-sphere hull wall collision (nose, middle, tail)
      if (world && world.hit) {
        const sy = st.pos.y + 1.3;
        for (let i = 0; i < 3; i++) {
          const off = HULL_OFFSETS[i];
          const sx = st.pos.x + tmpFwd.x * off;
          const sz = st.pos.z + tmpFwd.z * off;
          const h = world.hit(sx, sy, sz, HULL_RADIUS);
          if (h) {
            st.pos.x += h.x - sx;
            st.pos.z += h.z - sz;
            const vn = st.vel.x * h.nx + st.vel.z * h.nz;
            if (vn < 0) {
              const impact = -vn;
              st.vel.x -= 1.15 * vn * h.nx;
              st.vel.z -= 1.15 * vn * h.nz;
              shake = Math.min(1, shake + impact * 0.035);
            }
          }
        }
      }

      // Ground collision & landing
      if (world && world.ground) {
        const g = world.ground(st.pos.x, st.pos.z, st.pos.y + 1.5);
        if (Number.isFinite(g)) {
          agl = st.pos.y - g;
          const minY = g + (legsDown ? 0 : 0.45);
          if (st.pos.y <= minY) {
            st.pos.y = minY;
            const impactY = -st.vel.y;
            if (impactY > 2.5) {
              shake = Math.min(1, shake + impactY * 0.03);
            }
            if (st.vel.y < 0) st.vel.y = 0;

            const hSpd = Math.hypot(st.vel.x, st.vel.z);
            if (!brake && hSpd < 5.0 && impactY < 6.0) {
              st.grounded = true;
              st.flying = false;
              st.vel.set(0, 0, 0);
              setLegs(true);
              agl = 0;
              break;
            } else {
              // Ground skid damping
              const skid = Math.exp(-subDt * 4);
              st.vel.x *= skid;
              st.vel.z *= skid;
            }
          }
        } else {
          agl = Infinity;
        }
      }
    }

    // Fall-below-city rescue
    if (padInfo && st.pos.y < padInfo.y - FALL_RESET_BELOW_PAD) {
      reset(true);
      if (toast) toast('Lost the Wedge', 'Back on the pad');
      return true;
    }

    // Auto-retract / auto-deploy landing legs
    if (st.grounded) {
      setLegs(true);
    } else if (agl > 6) {
      setLegs(false);
    } else if (agl < 5 && st.vel.length() < 8) {
      setLegs(true);
    }

    // Visual pitch & roll from acceleration + turn rate (max ~12 deg)
    const ax = (st.vel.x - prevVel.x) / sdt;
    const ay = (st.vel.y - prevVel.y) / sdt;
    const az = (st.vel.z - prevVel.z) / sdt;
    const accFwd = ax * tmpFwd.x + az * tmpFwd.z;
    const accRight = ax * tmpRight.x + az * tmpRight.z;
    localAccel.set(accRight, ay, accFwd);

    const targetPitch = clamp(accFwd * 0.011 + pedal * 0.06, -12 * DEG, 12 * DEG);
    const targetRoll = clamp(accRight * 0.012 - yawRate * 0.14 + steer * 0.05, -14 * DEG, 14 * DEG);
    const tiltAlpha = 1 - Math.exp(-sdt * 6.5);
    visualPitch += (targetPitch - visualPitch) * tiltAlpha;
    visualRoll += (targetRoll - visualRoll) * tiltAlpha;

    // Slight cockpit head sway with acceleration
    const swayAlpha = 1 - Math.exp(-sdt * 10);
    tmpSway.x += (clamp(-accRight * 0.004, -0.07, 0.07) - tmpSway.x) * swayAlpha;
    tmpSway.y += (clamp(-ay * 0.004, -0.06, 0.06) - tmpSway.y) * swayAlpha;
    tmpSway.z += (clamp(-accFwd * 0.004, -0.07, 0.07) - tmpSway.z) * swayAlpha;

    // Proximity probe for wind whoosh near building walls (every 4 frames)
    wallProbeTick = (wallProbeTick + 1) & 3;
    if (wallProbeTick === 0 && world && world.hit) {
      const h = world.hit(st.pos.x, st.pos.y + 1.3, st.pos.z, 8.0);
      const targetProx = h ? clamp(h.depth / 8.0, 0, 1) : 0;
      wallProx += (targetProx - wallProx) * 0.35;
    }

    updateOrientationQuat();
    return true;
  }

  // --- Per-frame pose, lights, audio, proximity ---
  function pose(t, dt) {
    if (!padReady && !tryInitPad()) return;
    const sdt = clamp(dt || 0.016, 0.001, 0.05);
    lastDt = sdt;

    root.position.copy(st.pos);
    root.quaternion.copy(st.q);

    if (ud.update) ud.update(sdt);

    // Night mode sync
    const isNight = typeof night === 'function' ? night() > 0.5 : false;
    if (isNight !== lastNight) {
      lastNight = isNight;
      if (ud.setNight) ud.setNight(isNight);
    }

    // Hover light intensity
    const lightTarget = st.seated
      ? (isNight ? 3.2 : 1.1) * (0.4 + thrustLevel * 0.6)
      : isNight
      ? 0.7
      : 0;
    hoverLight.intensity += (lightTarget - hoverLight.intensity) * (1 - Math.exp(-sdt * 6));

    // Check if player on foot is near the boarding ladder
    if (!st.seated && me) {
      const lp = ladder();
      const hDist = Math.hypot(me.x - lp.x, me.z - lp.z);
      const vDist = Math.abs(me.y - lp.y);
      st.near = hDist <= 3.5 && vDist <= 2.5;
    } else {
      st.near = false;
    }

    // Decay camera shake & advance phase
    if (shake > 0.0005) {
      shake *= Math.exp(-sdt * 7.5);
    } else {
      shake = 0;
    }
    shakePhase += sdt * 34;

    // Smooth FOV multiplier (1.0 at rest -> 1.18 at boost top speed)
    const spd = st.vel.length();
    const targetFov = st.seated ? 1 + clamp(spd / BOOST_SPEED, 0, 1) * 0.18 : 1;
    curFov += (targetFov - curFov) * (1 - Math.exp(-sdt * 5));

    updateAudio(sdt);
    updateHudText();
  }

  // --- Camera pose while seated ---
  function view() {
    const spd = st.vel.length();
    const hiShake = spd > 40 ? ((spd - 40) / 15) * 0.014 : 0;
    const totalShake = shake * 0.05 + hiShake;
    const shX = Math.sin(shakePhase) * totalShake;
    const shY = Math.cos(shakePhase * 1.37) * totalShake;

    if (st.view === 0) {
      // Cockpit view at eyePos transformed by ship + slight head sway
      tmpEyeWorld.copy(eyeLocal).add(tmpSway).applyQuaternion(st.q).add(st.pos);
      camOut.x = tmpEyeWorld.x + shX;
      camOut.y = tmpEyeWorld.y + shY;
      camOut.z = tmpEyeWorld.z;
      camOut.yaw = shipYaw + Math.PI;
      camOut.pitch = lookPitch - visualPitch * 0.55 + shY * 0.5;
      camOut.roll = -visualRoll * 0.65 + shX * 0.4;
      camOut.fov = curFov;
      return camOut;
    }

    // Chase view: behind (~10 m) and above (~3 m), smoothed spring
    const sinY = Math.sin(shipYaw);
    const cosY = Math.cos(shipYaw);
    const pitchLift = -Math.sin(lookPitch * 0.45) * 4.0;
    chaseTarget.set(
      st.pos.x - sinY * 10.0,
      st.pos.y + 3.0 + pitchLift,
      st.pos.z - cosY * 10.0
    );

    if (!chaseInit) {
      chasePos.copy(chaseTarget);
      chaseInit = true;
    } else {
      const alpha = 1 - Math.exp(-lastDt * 7.5);
      chasePos.lerp(chaseTarget, alpha);
    }

    // Look slightly ahead of the ship
    chaseLook.set(
      st.pos.x + sinY * 8.0,
      st.pos.y + 1.4,
      st.pos.z + cosY * 8.0
    );

    tmpVecA.subVectors(chaseLook, chasePos);
    const hDist = Math.hypot(tmpVecA.x, tmpVecA.z) || 0.001;

    camOut.x = chasePos.x + shX;
    camOut.y = chasePos.y + shY;
    camOut.z = chasePos.z;
    camOut.yaw = Math.atan2(-tmpVecA.x, -tmpVecA.z);
    camOut.pitch = Math.atan2(tmpVecA.y, hDist);
    camOut.roll = -visualRoll * 0.22;
    camOut.fov = curFov;
    return camOut;
  }

  // Attempt initial pad placement (safe if world.pad() is null on early frames)
  tryInitPad();

  return {
    st,
    root,
    ladder,
    label,
    board,
    pose,
    drive,
    view,
    hud,
    reset,
    onKey,
  };
}
