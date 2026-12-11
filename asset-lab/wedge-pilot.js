import * as THREE from 'three';

/**
 * Pilot layer for "The Wedge":
 *   - Virtual stick (mouse) + keyboard throttle/rudder/roll/toggles
 *   - Chase & cockpit cameras with speed FOV & G-load vignette
 *   - Single-canvas HUD (warm cream on dark)
 *   - Synthesized Web Audio (engine, boost, wind, stall horn, buffet, bump/crash/scrape)
 */

export function createPilot({ dom, params }) {
  const p = Object.assign({
    stickSens: 0.0030,      // lowered from 0.0042 (12-07): mouse felt twitchy
    kbMode: true,           // keyboard-only flying (K toggles). W/S pitch, A/D roll, Q/E rudder, T/G throttle
    kbRamp: 1.4,            // stick deflection per second while a key is held (was 2.5; 12-07 softer: full in ~0.7 s)
    kbCentre: 4.0,          // how fast the kb stick re-centres when released
    kbYawRamp: 2.0,         // rudder eases in too (was instant full deflection)
    expo: 0.55,             // 0 = linear; higher = gentler near centre, still full at the edge (RC-plane style)
    rollScale: 0.8,         // roll was the twitchiest axis
    stickReturn: 0.30,
    fovBase: 64,
    fovSpeedGain: 0.16,
    invertPitch: false, // default: mouse forward (dy < 0) = nose DOWN (-pitch)
  }, params || {});

  const controls = {
    pitch: 0,
    roll: 0,
    yaw: 0,
    throttle: 0,
    boost: false,
    toggleMode: false,
    assist: 0,
  };

  // Input state
  const keys = Object.create(null);
  let stickX = 0;
  let stickY = 0;
  let pendingToggleMode = false;
  let absMode = false, freeLook = false, headYaw = 0, headPitch = 0;
  const _qFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  let onCameraToggle = null;
  let onReset = null;

  // Camera smoothing state
  const camPos = new THREE.Vector3();
  const camQuat = new THREE.Quaternion();
  let camInit = false;
  let smoothYawRate = 0;
  let smoothRoll = 0;
  // Keyboard stick state (kb mode): ramps toward the held direction, re-centres on release
  let kbPitch = 0, kbRoll = 0, kbYaw = 0;
  // Expo curve: small inputs become gentler, full input stays full
  const expoCurve = (x, e) => Math.sign(x) * (e * Math.abs(x) ** 3 + (1 - e) * Math.abs(x));
  let chaseView = false;       // set by camera(): true = third person, boxes move out and down
  const SHOW_PITCH_LADDER = false; // hidden for now (Steven 12-07)
  const SIMPLE_HUD = true;         // Steven 12-07: only G + altitude on the right; old readouts off
  const LETHAL_G_POS = 7;          // blinking red blackout/death warning above this (guess, tune)
  const LETHAL_G_NEG = -3;         // ...or below this (negative G)
  const HUD_BOTTOM = 48;           // px kept free at the bottom (the lab's help bar sits there)

  // Scratchpad for camera math
  const _fwd = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _targetPos = new THREE.Vector3();
  const _lookAt = new THREE.Vector3();
  const _mat = new THREE.Matrix4();
  const _qGoal = new THREE.Quaternion();
  const _qHead = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

  // --- HUD CANVAS ---
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;';
  if (dom) dom.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let hudW = 0, hudH = 0, dpr = 1;

  function resizeHud() {
    if (!dom) return;
    const rect = dom.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    if (w !== hudW || h !== hudH) {
      hudW = w;
      hudH = h;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
  }

  // --- WEB AUDIO (lazy init on first user gesture) ---
  let actx = null;
  let engOsc = null, engGain = null;
  let boostOsc = null, boostGain = null;
  let windGain = null, windFilter = null;
  let buffetGain = null, buffetFilter = null;
  let hornOsc = null, hornGain = null;
  let noiseBuf = null;
  let audioReady = false;

  function initAudio() {
    if (audioReady) {
      if (actx && actx.state === 'suspended') actx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();

    // Create 2s white noise buffer
    const len = actx.sampleRate * 2;
    noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Master gain
    const master = actx.createGain();
    master.gain.value = 0.28;
    master.connect(actx.destination);

    // Engine sawtooth + lowpass
    engOsc = actx.createOscillator();
    engOsc.type = 'sawtooth';
    engOsc.frequency.value = 65;
    const engFilter = actx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 320;
    engGain = actx.createGain();
    engGain.gain.value = 0.02;
    engOsc.connect(engFilter).connect(engGain).connect(master);
    engOsc.start();

    // Boost layer
    boostOsc = actx.createOscillator();
    boostOsc.type = 'triangle';
    boostOsc.frequency.value = 140;
    boostGain = actx.createGain();
    boostGain.gain.value = 0;
    boostOsc.connect(boostGain).connect(master);
    boostOsc.start();

    // Wind bandpass noise
    const windSrc = actx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    windFilter = actx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 400;
    windFilter.Q.value = 1.6;
    windGain = actx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter).connect(windGain).connect(master);
    windSrc.start();

    // Stall buffet rumble (lowpass noise)
    const bufSrc = actx.createBufferSource();
    bufSrc.buffer = noiseBuf;
    bufSrc.loop = true;
    buffetFilter = actx.createBiquadFilter();
    buffetFilter.type = 'lowpass';
    buffetFilter.frequency.value = 95;
    buffetGain = actx.createGain();
    buffetGain.gain.value = 0;
    bufSrc.connect(buffetFilter).connect(buffetGain).connect(master);
    bufSrc.start();

    // Stall horn
    hornOsc = actx.createOscillator();
    hornOsc.type = 'square';
    hornOsc.frequency.value = 880;
    hornGain = actx.createGain();
    hornGain.gain.value = 0;
    hornOsc.connect(hornGain).connect(master);
    hornOsc.start();

    audioReady = true;
  }

  function playImpact(type, speed) {
    if (!audioReady || !actx) return;
    const now = actx.currentTime;
    if (type === 'bump' || type === 'crash') {
      const osc = actx.createOscillator();
      const g = actx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'crash' ? 90 : 120, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + (type === 'crash' ? 0.45 : 0.2));
      g.gain.setValueAtTime(Math.min(0.6, 0.15 + speed * 0.015), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (type === 'crash' ? 0.5 : 0.24));
      osc.connect(g).connect(actx.destination);
      osc.start(now);
      osc.stop(now + 0.52);
    } else if (type === 'scrape') {
      const src = actx.createBufferSource();
      src.buffer = noiseBuf;
      const flt = actx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 1800;
      const g = actx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(flt).connect(g).connect(actx.destination);
      src.start(now);
      src.stop(now + 0.13);
    }
  }

  // Absolute stick (Claude 12-07): when the mouse isn't captured, the cursor position IS the stick
  // (centre of the screen = centred). nx, ny in -1..1 from the screen centre.
  function onMouseAbs(nx, ny) {
    if (freeLook) { headYaw = nx * 1.6; headPitch = -ny * 1.1; return; }
    const k = 1.35; // a little gain so you don't need the screen edge for full deflection
    stickX = Math.max(-1, Math.min(1, nx * k));
    stickY = Math.max(-1, Math.min(1, (p.invertPitch ? -ny : ny) * k));
    absMode = true;
  }

  function onMouseMove(dx, dy) {
    absMode = false;
    if (freeLook) {   // hold right mouse (or Alt): look around the cockpit instead of flying
      headYaw = Math.max(-2.2, Math.min(2.2, headYaw + dx * 0.004));
      headPitch = Math.max(-1.3, Math.min(1.1, headPitch - dy * 0.004));
      return;
    }
    const sens = p.stickSens;
    stickX += dx * sens;
    // Default (invertPitch = false): mouse forward (dy < 0) -> nose DOWN (-pitch), so dy > 0 -> +pitch
    stickY += (p.invertPitch ? -dy : dy) * sens;
    const r = Math.hypot(stickX, stickY);
    if (r > 1) {
      stickX /= r;
      stickY /= r;
    }
  }

  function onKey(code, down) {
    if (down) initAudio();
    const wasDown = !!keys[code];
    keys[code] = down;

    if (code === 'AltLeft' || code === 'AltRight') freeLook = down;
    if (down && !wasDown) {
      if (code === 'KeyH') pendingToggleMode = true;
      if (code === 'KeyK') p.kbMode = !p.kbMode;
      if (code === 'KeyZ') controls.assist = controls.assist ? 0 : 1;
      if (code === 'KeyX') controls.throttle = 0;
      if (code === 'KeyV' && onCameraToggle) onCameraToggle();
      if (code === 'KeyR' && onReset) onReset();
    }
  }

  // Move cur toward target at most rate*dt per step (ramp in when held, centre when released)
  function approachStick(cur, target, rate, dt) {
    const d = target - cur;
    const step = rate * dt;
    if (Math.abs(d) <= step) return target;
    return cur + Math.sign(d) * step;
  }

  function update(dt, flightState) {
    const safeDt = Math.min(dt || 0, 0.1);

    // Virtual stick: HOLDS where you put it (Claude 12-07: a fast spring-back made the mouse feel dead).
    // Stick Return slider > 0 adds a slow drift back to centre; Space snaps it to centre.
    if (keys['Space']) { stickX = 0; stickY = 0; }
    if (!absMode && p.stickReturn > 0) {
      const decay = Math.exp(-safeDt / Math.max(0.2, p.stickReturn));
      stickX *= decay;
      stickY *= decay;
    }
    if (Math.abs(stickX) < 0.002) stickX = 0;
    if (Math.abs(stickY) < 0.002) stickY = 0;
    // free look eases back to straight ahead when released
    if (!freeLook) { headYaw *= Math.exp(-safeDt / 0.25); headPitch *= Math.exp(-safeDt / 0.25); }

    let yaw = 0;
    if (p.kbMode) {
      // Keyboard-only flying. Stick ramps in while held, springs back to centre on release.
      const axis = (pos, neg) => (keys[pos] ? 1 : 0) - (keys[neg] ? 1 : 0);
      const tgtPitch = axis('KeyS', 'KeyW');   // W = nose down, S = nose up (same sign as mouse forward)
      const tgtRoll = axis('KeyD', 'KeyA');
      kbPitch = approachStick(kbPitch, tgtPitch, tgtPitch !== 0 ? p.kbRamp : p.kbCentre, safeDt);
      kbRoll = approachStick(kbRoll, tgtRoll, tgtRoll !== 0 ? p.kbRamp : p.kbCentre, safeDt);
      // Throttle: T up, G down (W/S are pitch in kb mode)
      if (keys['KeyT']) controls.throttle = Math.min(1, controls.throttle + 0.6 * safeDt);
      if (keys['KeyG']) controls.throttle = Math.max(0, controls.throttle - 0.6 * safeDt);
      // Rudder: Q = left, E = right
      const tgtYaw = axis('KeyE', 'KeyQ');
      kbYaw = approachStick(kbYaw, tgtYaw, tgtYaw !== 0 ? p.kbYawRamp : p.kbCentre, safeDt);
      yaw = kbYaw;
      controls.roll = Math.max(-1, Math.min(1, kbRoll + stickX));
      controls.pitch = Math.max(-1, Math.min(1, kbPitch + stickY));
    } else {
      // Throttle lever: W/S moves ~0.6/s, stays where left
      if (keys['KeyW']) controls.throttle = Math.min(1, controls.throttle + 0.6 * safeDt);
      if (keys['KeyS']) controls.throttle = Math.max(0, controls.throttle - 0.6 * safeDt);
      // Rudder: A = left (-1), D = right (+1)
      if (keys['KeyA']) yaw -= 1;
      if (keys['KeyD']) yaw += 1;
      // Keyboard roll alternative: Q = left (-1), E = right (+1)
      let kbRollMouse = 0;
      if (keys['KeyQ']) kbRollMouse -= 1;
      if (keys['KeyE']) kbRollMouse += 1;
      controls.roll = Math.max(-1, Math.min(1, stickX + kbRollMouse));
      controls.pitch = Math.max(-1, Math.min(1, stickY));
    }
    // Softening (12-07): expo on pitch/roll, roll scaled down
    controls.pitch = expoCurve(controls.pitch, p.expo);
    controls.roll = expoCurve(controls.roll, p.expo) * p.rollScale;
    controls.yaw = yaw;
    controls.boost = !!(keys['ShiftLeft'] || keys['ShiftRight']);

    // Edge pulse for toggleMode
    controls.toggleMode = pendingToggleMode;
    pendingToggleMode = false;

    // Sync throttle if flightState was reset externally
    // (Claude 12-11) check the throttle key of the CURRENT mode: it only checked W (mouse mode), so in keyboard mode
    // (T = throttle) the throttle was zeroed every frame on the pad and the Wedge could never take off.
    const thrKeyDown = p.kbMode ? keys['KeyT'] : keys['KeyW'];
    if (flightState && flightState.grounded && flightState.throttle === 0 && !thrKeyDown) {
      controls.throttle = 0;
    }
  }

  function camera(mode, flightState, modelEyeLocal, out) {
    if (!flightState || !out) return;
    chaseView = mode !== 'cockpit';
    const pos = flightState.pos;
    const quat = flightState.quat;
    const vel = flightState.vel;

    _fwd.set(0, 0, 1).applyQuaternion(quat);
    _up.set(0, 1, 0).applyQuaternion(quat);
    _right.set(-1, 0, 0).applyQuaternion(quat);

    const fov = p.fovBase + Math.min(26, flightState.airspeed * p.fovSpeedGain);
    out.fov = fov;

    if (mode === 'cockpit') {
      const eye = modelEyeLocal || new THREE.Vector3(0, 1.35, 1.2);
      out.pos.copy(eye).applyQuaternion(quat).add(pos);

      // Subtle head turn toward yaw rate & lean toward horizon
      smoothYawRate += (flightState.angVel.y - smoothYawRate) * 0.12;
      _euler.set(0, THREE.MathUtils.clamp(smoothYawRate * 0.18, -0.25, 0.25), 0, 'YXZ');
      _qHead.setFromEuler(_euler);
      // (Claude 12-07) three.js cameras look down -Z but the Wedge's nose is +Z: turn the view 180 deg,
      // or the cockpit camera stares at the seats. Then the stick-free head look on top.
      out.quat.copy(quat).multiply(_qFlip).multiply(_qHead);
      _euler.set(headPitch, -headYaw, 0, 'YXZ');
      _qHead.setFromEuler(_euler);
      out.quat.multiply(_qHead);
      camInit = false;
      return;
    }

    // Chase camera: behind & above, spring-lagged, leans into turns, looks ahead along velocity
    _targetPos.copy(pos)
      .addScaledVector(_fwd, -12.5)
      .addScaledVector(_up, 3.6);

    if (!camInit) {
      camPos.copy(_targetPos);
      camQuat.copy(quat);
      camInit = true;
    } else {
      camPos.lerp(_targetPos, 0.11);
    }

    // Look slightly ahead along velocity (blended with nose forward)
    _lookAt.copy(pos).addScaledVector(_fwd, 12);
    if (flightState.airspeed > 5) {
      _lookAt.addScaledVector(vel, 0.22);
    }

    // Camera up leans slightly into roll
    smoothRoll += (flightState.angVel.z - smoothRoll) * 0.08;
    _mat.lookAt(camPos, _lookAt, _up);
    _qGoal.setFromRotationMatrix(_mat);
    camQuat.slerp(_qGoal, 0.14);

    out.pos.copy(camPos);
    out.quat.copy(camQuat);
  }

  function hud(flightState) {
    if (!ctx || !flightState) return;
    resizeHud();
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, hudW, hudH);

    const cream = '#f4ebd0';
    const dim = 'rgba(244, 235, 208, 0.45)';
    const panel = 'rgba(18, 16, 14, 0.58)';
    const warn = '#e85d3f';
    const amber = '#e6a83a';

    // G-load vignette
    const g = flightState.gLoad;
    if (g > 3.5 || g < -1.5) {
      const intensity = g > 3.5
        ? Math.min(0.75, (g - 3.5) * 0.18)
        : Math.min(0.65, (-1.5 - g) * 0.22);
      const grad = ctx.createRadialGradient(hudW / 2, hudH / 2, hudH * 0.22, hudW / 2, hudH / 2, hudW * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, g > 3.5 ? `rgba(8,6,5,${intensity})` : `rgba(155,20,15,${intensity})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, hudW, hudH);
    }

    const cx = hudW * 0.5;
    const cy = hudH * 0.5;

    // Extract pitch & roll from quaternion (+Z forward, +Y up)
    _fwd.set(0, 0, 1).applyQuaternion(flightState.quat);
    _right.set(-1, 0, 0).applyQuaternion(flightState.quat);
    const pitchRad = Math.asin(THREE.MathUtils.clamp(_fwd.y, -1, 1));
    const rollRad = Math.atan2(-_right.y, Math.hypot(_right.x, _right.z));

    // --- ARTIFICIAL HORIZON & PITCH LADDER (centre) --- (hidden: SHOW_PITCH_LADDER)
    if (SHOW_PITCH_LADDER) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 105, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-rollRad);
    const pxPerDeg = 3.2;
    const pitchDeg = (pitchRad * 180) / Math.PI;
    ctx.strokeStyle = 'rgba(244,235,208,0.55)';
    ctx.lineWidth = 1.2;
    ctx.font = '10px monospace';
    ctx.fillStyle = dim;
    ctx.textAlign = 'left';
    for (let deg = -60; deg <= 60; deg += 10) {
      const y = (pitchDeg - deg) * pxPerDeg;
      if (Math.abs(y) > 110) continue;
      const w = deg === 0 ? 78 : 34;
      ctx.beginPath();
      if (deg < 0) ctx.setLineDash([4, 3]); else ctx.setLineDash([]);
      ctx.moveTo(-w, y); ctx.lineTo(-12, y);
      ctx.moveTo(12, y); ctx.lineTo(w, y);
      ctx.stroke();
      if (deg !== 0) ctx.fillText(`${deg}`, w + 4, y + 3);
    }
    ctx.setLineDash([]);
    ctx.restore();
    }

    // Centre boresight mark
    ctx.strokeStyle = cream;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy); ctx.lineTo(cx - 5, cy);
    ctx.lineTo(cx, cy + 5); ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.stroke();

    if (!SIMPLE_HUD) {
    // --- LEFT READOUT: AIRSPEED & THROTTLE ---
    // Chase view: boxes sit further out and lower, clear of the aircraft
    const lx = cx - (chaseView ? 300 : 185);
    const boxY = chaseView ? cy + 90 : cy - 62;
    ctx.fillStyle = panel;
    ctx.fillRect(lx - 58, boxY, 72, 124);
    ctx.strokeStyle = dim;
    ctx.strokeRect(lx - 58, boxY, 72, 124);

    ctx.fillStyle = dim;
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('SPD m/s', lx + 8, boxY + 15);
    ctx.fillStyle = cream;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(Math.round(flightState.airspeed).toString(), lx + 8, boxY + 38);

    // Throttle vertical bar
    ctx.fillStyle = dim;
    ctx.font = '10px monospace';
    ctx.fillText('THR', lx + 8, boxY + 58);
    const barX = lx - 48, barY = boxY + 64, barW = 14, barH = 50;
    ctx.strokeStyle = dim;
    ctx.strokeRect(barX, barY, barW, barH);
    const thrH = barH * flightState.throttle;
    ctx.fillStyle = controls.boost ? amber : cream;
    ctx.fillRect(barX + 1, barY + barH - thrH, barW - 2, thrH);
    ctx.fillStyle = cream;
    ctx.font = '11px monospace';
    ctx.fillText(`${Math.round(flightState.throttle * 100)}%`, lx + 8, boxY + 112);

    }
    // --- RIGHT READOUT: ALT, VSI, G, AoA --- (old, gated by SIMPLE_HUD)
    if (!SIMPLE_HUD) {
    const rx = cx + (chaseView ? 300 : 185);
    ctx.fillStyle = panel;
    ctx.fillRect(rx - 14, boxY, 82, 124);
    ctx.strokeStyle = dim;
    ctx.strokeRect(rx - 14, boxY, 82, 124);

    ctx.textAlign = 'left';
    ctx.fillStyle = dim;
    ctx.font = '10px monospace';
    ctx.fillText('ALT m', rx - 8, boxY + 15);
    ctx.fillStyle = cream;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(Math.round(flightState.pos.y).toString(), rx - 8, boxY + 38);

    ctx.fillStyle = dim;
    ctx.font = '10px monospace';
    ctx.fillText(`VSI ${flightState.vel.y >= 0 ? '+' : ''}${flightState.vel.y.toFixed(1)}`, rx - 8, boxY + 58);
    ctx.fillText(`G   ${flightState.gLoad.toFixed(1)}`, rx - 8, boxY + 74);

    // AoA bar with stall zone
    const aoaDeg = (flightState.aoa * 180) / Math.PI;
    ctx.fillStyle = flightState.stalled ? warn : dim;
    ctx.fillText(`AoA ${aoaDeg.toFixed(0)}°`, rx - 8, boxY + 92);
    const aX = rx - 8, aY = boxY + 98, aW = 68, aH = 12;
    ctx.strokeStyle = dim;
    ctx.strokeRect(aX, aY, aW, aH);
    // Stall zone on right 30%
    ctx.fillStyle = 'rgba(232,93,63,0.35)';
    ctx.fillRect(aX + aW * 0.7, aY + 1, aW * 0.3 - 1, aH - 2);
    const aoaNorm = THREE.MathUtils.clamp((aoaDeg + 5) / 25, 0, 1);
    ctx.fillStyle = flightState.stallWarn > 0.6 ? warn : cream;
    ctx.fillRect(aX + aoaNorm * (aW - 4), aY + 1, 4, aH - 2);

    }
    // --- TOP STATUS: MODE, TRANSITION, ASSIST, STALL --- (old, gated by SIMPLE_HUD)
    if (!SIMPLE_HUD) {
    ctx.textAlign = 'center';
    const modeLabel = flightState.mode === 'vtol' ? 'VTOL' : 'PLANE';
    const trans = flightState.modeBlend > 0.02 && flightState.modeBlend < 0.98;
    ctx.fillStyle = panel;
    ctx.fillRect(cx - 110, 18, 220, 28);
    ctx.strokeStyle = dim;
    ctx.strokeRect(cx - 110, 18, 220, 28);
    ctx.fillStyle = cream;
    ctx.font = 'bold 12px monospace';
    ctx.fillText(
      `${modeLabel}${trans ? ` ${Math.round(flightState.modeBlend * 100)}%` : ''}  |  ASSIST ${controls.assist}  |  ${flightState.legsDown ? 'LEGS DN' : 'LEGS UP'}`,
      cx, 36
    );

    if (flightState.stallWarn > 0.6 || flightState.spinning) {
      const flash = Math.floor(performance.now() / 160) % 2 === 0;
      if (flash) {
        ctx.fillStyle = warn;
        ctx.font = 'bold 18px monospace';
        ctx.fillText(flightState.spinning ? 'SPIN — OPP RUDDER + STICK FWD' : 'STALL', cx, cy - 122);
      }
    }

    }

    // --- SIMPLE READOUT (Steven 12-07): one small row low on the screen: SPD  ALT  G ---
    // Text only, no boxes. G turns red when high and blinks red (with a red screen pulse) when lethal.
    if (SIMPLE_HUD) {
      const lethal = g >= LETHAL_G_POS || g <= LETHAL_G_NEG;
      const blinkOn = Math.floor(performance.now() / 180) % 2 === 0;
      const gWarn = g > 3.5 || g < -1.5;
      let gColour = cream;
      if (lethal) gColour = blinkOn ? warn : 'rgba(0,0,0,0)';
      else if (gWarn) gColour = warn;

      const cells = [
        ['SPD', Math.round(flightState.airspeed).toString(), cream],
        ['ALT', Math.round(flightState.pos.y).toString(), cream],
        ['G', g.toFixed(1), gColour],
      ];
      const cellW = 96;
      const rowW = cells.length * cellW;
      const legendRight = 18 + 268 + 24;               // keep clear of the controls box (bottom left)
      const x0 = Math.max(cx - rowW / 2, legendRight);
      const yBase = hudH - HUD_BOTTOM - 4;   // sit just above the page's help bar
      ctx.textAlign = 'left';
      cells.forEach(([label, value, colour], i) => {
        const x = x0 + i * cellW;
        ctx.fillStyle = dim;
        ctx.font = '11px monospace';
        ctx.fillText(label, x, yBase - 20);
        ctx.fillStyle = colour;
        ctx.font = 'bold 18px monospace';
        ctx.fillText(value, x, yBase);
      });

      // Death effect: lethal G pulses the whole screen red
      if (lethal && blinkOn) {
        ctx.fillStyle = 'rgba(200, 20, 20, 0.28)';
        ctx.fillRect(0, 0, hudW, hudH);
      }
    }

    // (Stick circle below the aircraft removed, Steven 12-07)

    // --- ON-SCREEN CONTROLS (bottom left) ---
    const kbOn = p.kbMode;
    const lines = kbOn ? [
      'KEYBOARD   (K = mouse)',
      'W / S   pitch',
      'A / D   roll',
      'Q / E   rudder',
      'T / G   throttle',
      'Shift   boost',
    ] : [
      'MOUSE   (K = keyboard)',
      'Mouse   pitch + roll',
      'W / S   throttle',
      'A / D   rudder',
      'Q / E   roll',
      'Shift   boost',
    ];
    const lineH = 22;
    const boxW = 268, boxH = lines.length * lineH + 18;
    const bx = 18, by = hudH - boxH - HUD_BOTTOM;
    ctx.fillStyle = panel;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = dim;
    ctx.strokeRect(bx, by, boxW, boxH);
    ctx.textAlign = 'left';
    lines.forEach((t, i) => {
      ctx.fillStyle = i === 0 ? cream : dim;
      ctx.font = i === 0 ? 'bold 15px monospace' : '15px monospace';
      ctx.fillText(t, bx + 12, by + 24 + i * lineH);
    });

    ctx.restore();
  }

  function audio(flightState) {
    if (!audioReady || !actx || !flightState) return;
    const now = actx.currentTime;
    const thr = flightState.throttle;
    const spd = flightState.airspeed;

    // Engine pitch & volume
    engOsc.frequency.setTargetAtTime(55 + thr * 145 + (flightState.mode === 'vtol' ? 25 : 0), now, 0.05);
    engGain.gain.setTargetAtTime(0.03 + thr * 0.16, now, 0.05);

    // Boost layer
    boostOsc.frequency.setTargetAtTime(130 + thr * 110, now, 0.04);
    boostGain.gain.setTargetAtTime(controls.boost && thr > 0.05 ? 0.14 : 0, now, 0.05);

    // Wind whistle
    windFilter.frequency.setTargetAtTime(260 + spd * 14, now, 0.08);
    windGain.gain.setTargetAtTime(Math.min(0.28, (spd / 90) * 0.24), now, 0.08);

    // Stall buffet rumble
    buffetGain.gain.setTargetAtTime(flightState.stalled ? 0.26 : 0, now, 0.06);

    // Stall horn (> 0.6 stallWarn, pulsing)
    const hornOn = flightState.stallWarn > 0.6 && (Math.floor(performance.now() / 180) % 2 === 0);
    hornGain.gain.setTargetAtTime(hornOn ? 0.09 : 0, now, 0.02);
  }

  function setParams(next) {
    if (!next) return;
    for (const k in next) {
      if (k in p) p[k] = next[k];
    }
  }

  function setCallbacks({ onCamera, onReset: resetCb } = {}) {
    onCameraToggle = onCamera || null;
    onReset = resetCb || null;
  }

  function dispose() {
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    if (actx) {
      actx.close();
      actx = null;
    }
  }

  return {
    controls,
    update,
    onMouseMove,
    onMouseAbs,
    setFreeLook: (on) => { freeLook = !!on; },
    onKey,
    camera,
    hud,
    audio,
    playImpact,
    setParams,
    setCallbacks,
    dispose,
  };
}
