import * as THREE from 'three';

/**
 * Pure aerodynamic & VTOL flight model for "The Wedge".
 *
 * Body coordinate convention (right-handed, matching Three.js):
 *   +Z : forward (nose)
 *   +Y : up
 *   +X : left
 *
 * Control & angular-velocity sign conventions:
 *   pitch   +1 = nose UP    (negative torque around +X)
 *   roll    +1 = roll RIGHT (positive torque around +Z)
 *   yaw     +1 = yaw RIGHT  (negative torque around +Y)
 */

export const PARAMS = {
  // Mass & geometry
  mass:           { value: 2400,  min: 1200, max: 4500, step: 50,    group: 'Airframe', label: 'Mass (kg)' },
  wingArea:       { value: 56,    min: 25,   max: 90,   step: 1,     group: 'Airframe', label: 'Eff. Wing Area (m²)' },
  gravity:        { value: 9.81,  min: 4,    max: 15,   step: 0.1,   group: 'Airframe', label: 'Gravity (m/s²)' },

  // Aerodynamics
  clSlope:        { value: 5.5,   min: 3.0,  max: 8.0,  step: 0.1,   group: 'Aero',     label: 'Lift Slope (CL/rad)' },
  stallDeg:       { value: 15.5,  min: 10,   max: 24,   step: 0.5,   group: 'Aero',     label: 'Stall AoA (deg)' },
  stallDrop:      { value: 0.45,  min: 0.2,  max: 0.8,  step: 0.05,  group: 'Aero',     label: 'Post-Stall Lift Ratio' },
  cd0:            { value: 0.078, min: 0.03, max: 0.16, step: 0.002, group: 'Aero',     label: 'Base Drag (CD0)' },
  cdInduced:      { value: 0.09,  min: 0.02, max: 0.25, step: 0.005, group: 'Aero',     label: 'Induced Drag (k)' },
  cdStall:        { value: 0.85,  min: 0.3,  max: 1.6,  step: 0.05,  group: 'Aero',     label: 'Stall / Side Drag' },
  sideForce:      { value: 1.4,   min: 0.4,  max: 3.0,  step: 0.1,   group: 'Aero',     label: 'Fuselage Side Force' },

  // Propulsion
  maxThrust:      { value: 13000, min: 6000, max: 25000, step: 250,  group: 'Engines',  label: 'Max Thrust (N)' },
  boostMult:      { value: 1.6,   min: 1.1,  max: 2.5,  step: 0.05,  group: 'Engines',  label: 'Boost Multiplier' },
  vtolThrust:     { value: 38500, min: 24000,max: 60000, step: 500,  group: 'Engines',  label: 'VTOL Thrust (N)' },
  vtolBlendTime:  { value: 1.5,   min: 0.4,  max: 3.5,  step: 0.1,   group: 'Engines',  label: 'VTOL Transition (s)' },

  // Controls & Stability
  pitchPower:     { value: 16500, min: 5000, max: 35000, step: 500,  group: 'Control',  label: 'Pitch Authority' },
  rollPower:      { value: 14500, min: 4000, max: 30000, step: 500,  group: 'Control',  label: 'Roll Authority' },
  yawPower:       { value: 9500,  min: 3000, max: 22000, step: 500,  group: 'Control',  label: 'Yaw Authority' },
  rcsFloor:       { value: 0.08,  min: 0.02, max: 0.25, step: 0.01,  group: 'Control',  label: 'Low-Speed RCS Floor' },
  pitchStab:      { value: 14000, min: 2000, max: 35000, step: 500,  group: 'Control',  label: 'Pitch Stability' },
  trimAoa:        { value: 4.5,   min: 0,    max: 10,   step: 0.5,   group: 'Control',  label: 'Trim AoA (deg, hands-off pull)' },
  yawStab:        { value: 12000, min: 2000, max: 35000, step: 500,  group: 'Control',  label: 'Yaw Weathervane' },
  adverseYaw:     { value: 0.14,  min: 0.0,  max: 0.5,  step: 0.02,  group: 'Control',  label: 'Adverse Yaw' },
  angDamp:        { value: 1.8,   min: 0.5,  max: 4.5,  step: 0.1,   group: 'Control',  label: 'Angular Damping' },
  spinTorque:     { value: 16000, min: 0,    max: 35000, step: 500,  group: 'Control',  label: 'Spin Autorotation' },

  // VTOL Hover
  vtolStab:       { value: 11000, min: 2000, max: 28000, step: 500,  group: 'VTOL',     label: 'Hover Auto-Level' },
  vtolDamp:       { value: 3.2,   min: 1.0,  max: 7.0,  step: 0.2,   group: 'VTOL',     label: 'Hover Damping' },
  vtolDrag:       { value: 0.35,  min: 0.05, max: 1.0,  step: 0.05,  group: 'VTOL',     label: 'Hover Air Drag' },

  // Pilot / Camera (shared in PARAMS so lab sliders tune them too)
  stickSens:      { value: 0.0042,min: 0.001,max: 0.012,step: 0.0002,group: 'Pilot',    label: 'Stick Sensitivity' },
  stickReturn:    { value: 0,     min: 0,    max: 3.0,  step: 0.1,   group: 'Pilot',    label: 'Stick Drift Back (s, 0 = holds)' },
  fovBase:        { value: 64,    min: 48,   max: 85,   step: 1,     group: 'Pilot',    label: 'Base FOV (deg)' },
  fovSpeedGain:   { value: 0.16,  min: 0.0,  max: 0.4,  step: 0.01,  group: 'Pilot',    label: 'FOV Speed Gain' },
  // Air inside the dome (wedge-air.js, Claude 12-07) - read by the lab/game, not by the physics
  hazeDensity:    { value: 0.0011,min: 0,    max: 0.004,step: 0.0001,group: 'Air',      label: 'Haze Density (per m, at ground)' },
  hazeHeight:     { value: 300,   min: 60,   max: 1500, step: 10,    group: 'Air',      label: 'Haze Height (m)' },
  dustAmount:     { value: 1,     min: 0,    max: 1,    step: 0.05,  group: 'Air',      label: 'Dust Amount' },
  dustStreak:     { value: 0.06,  min: 0,    max: 0.2,  step: 0.005, group: 'Air',      label: 'Dust Streak (s of blur)' },
  dustOpacity:    { value: 0.55,  min: 0,    max: 1,    step: 0.05,  group: 'Air',      label: 'Dust Brightness' },
};

const FIXED_DT = 1 / 120;
const RHO = 1.0;
const Q_CRUISE = 0.5 * RHO * 50 * 50; // 1250 Pa reference dynamic pressure

// Moments of inertia for 6.2m x 2.9m x 1.4m, ~2400 kg lifting body
const IX_BASE = 8200;
const IY_BASE = 9600;
const IZ_BASE = 3200;

// Hull collision spheres in local body space (origin at ground under body, legs down = y 0)
const HULL_SPHERES = [
  { x: 0, y: 1.05, z:  2.2, r: 1.05 }, // nose
  { x: 0, y: 1.05, z:  0.0, r: 1.25 }, // mid
  { x: 0, y: 1.05, z: -2.2, r: 1.05 }, // tail
];

export function defaultParamValues() {
  const out = {};
  for (const k in PARAMS) out[k] = PARAMS[k].value;
  return out;
}

export function createFlight(initialParams) {
  const p = Object.assign(defaultParamValues(), initialParams || {});

  const state = {
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    quat: new THREE.Quaternion(),
    angVel: new THREE.Vector3(), // body frame rad/s
    throttle: 0,
    mode: 'vtol',       // 'plane' | 'vtol'
    modeBlend: 1,       // 0 = plane, 1 = vtol
    airspeed: 0,
    aoa: 0,             // radians, positive = nose above airflow
    sideslip: 0,        // radians, positive = airflow from left (+X)
    gLoad: 1,
    stalled: false,
    stallWarn: 0,       // 0..1
    spinning: false,
    grounded: true,
    legsDown: true,
    crashed: false,
    // Diagnostic vectors (world space, updated every step, no alloc)
    liftVec: new THREE.Vector3(),
    dragVec: new THREE.Vector3(),
  };

  const events = [];

  // Pre-allocated scratchpad (zero allocations in step)
  const _wind = new THREE.Vector3();
  const _airVelW = new THREE.Vector3();
  const _airVelB = new THREE.Vector3();
  const _invQuat = new THREE.Quaternion();
  const _forceB = new THREE.Vector3();
  const _forceW = new THREE.Vector3();
  const _torqueB = new THREE.Vector3();
  const _liftDirB = new THREE.Vector3();
  const _dragDirB = new THREE.Vector3();
  const _airDirB = new THREE.Vector3();
  const _upW = new THREE.Vector3(0, 1, 0);
  const _localUpW = new THREE.Vector3();
  const _tiltAxisW = new THREE.Vector3();
  const _tiltAxisB = new THREE.Vector3();
  const _sphereW = new THREE.Vector3();
  const _sphereLocal = new THREE.Vector3();
  const _normal = new THREE.Vector3();
  const _dq = new THREE.Quaternion();
  const _omegaQ = new THREE.Quaternion();
  const _fwdW = new THREE.Vector3();
  const _accelW = new THREE.Vector3();
  const _accelB = new THREE.Vector3();

  let acc = 0;
  let simTime = 0;
  let prevToggleMode = false;
  let scrapeCooldown = 0;
  let stallEventCooldown = 0;
  let gLoadSmooth = 1;

  function setParams(next) {
    if (!next) return;
    for (const k in next) {
      if (typeof next[k] === 'number' && Number.isFinite(next[k])) {
        p[k] = next[k];
      }
    }
  }

  function reset(pose) {
    const x = pose?.x ?? 0;
    const y = pose?.y ?? 0;
    const z = pose?.z ?? 0;
    const yaw = pose?.yaw ?? 0;

    state.pos.set(x, y, z);
    state.vel.set(0, 0, 0);
    state.quat.setFromAxisAngle(_upW, yaw);
    state.angVel.set(0, 0, 0);
    state.throttle = 0;
    state.mode = 'vtol';
    state.modeBlend = 1;
    state.airspeed = 0;
    state.aoa = 0;
    state.sideslip = 0;
    state.gLoad = 1;
    state.stalled = false;
    state.stallWarn = 0;
    state.spinning = false;
    state.grounded = true;
    state.legsDown = true;
    state.crashed = false;
    state.liftVec.set(0, 0, 0);
    state.dragVec.set(0, 0, 0);

    acc = 0;
    scrapeCooldown = 0;
    stallEventCooldown = 0;
    gLoadSmooth = 1;
    events.length = 0;
  }

  function pushEvent(type, speed, x, y, z) {
    events.push({ type, speed, x, y, z });
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function substep(dt, controls, env) {
    simTime += dt;
    if (scrapeCooldown > 0) scrapeCooldown -= dt;
    if (stallEventCooldown > 0) stallEventCooldown -= dt;

    if (state.crashed) {
      state.vel.set(0, 0, 0);
      state.angVel.set(0, 0, 0);
      return;
    }

    const mass = p.mass;
    const massScale = mass / 2400;
    const Ix = IX_BASE * massScale;
    const Iy = IY_BASE * massScale;
    const Iz = IZ_BASE * massScale;
    const g = p.gravity;

    // Controls
    let pitchIn = clamp(controls.pitch || 0, -1, 1);
    let rollIn  = clamp(controls.roll  || 0, -1, 1);
    let yawIn   = clamp(controls.yaw   || 0, -1, 1);
    const thr   = clamp(controls.throttle ?? state.throttle, 0, 1);
    const boost = !!controls.boost;
    const assist = controls.assist ? 1 : 0;

    state.throttle = thr;

    // Mode blend transition (never switches automatically)
    const blendRate = 1 / Math.max(0.1, p.vtolBlendTime);
    const targetBlend = state.mode === 'vtol' ? 1 : 0;
    if (state.modeBlend < targetBlend) {
      state.modeBlend = Math.min(targetBlend, state.modeBlend + blendRate * dt);
    } else if (state.modeBlend > targetBlend) {
      state.modeBlend = Math.max(targetBlend, state.modeBlend - blendRate * dt);
    }
    const vtolB = state.modeBlend;
    const planeB = 1 - vtolB;

    // Ground height under craft
    const groundY = env && env.ground ? env.ground(state.pos.x, state.pos.z, state.pos.y) : -Infinity;
    const agl = Number.isFinite(groundY) ? state.pos.y - groundY : Infinity;

    // Landing legs: down in VTOL below 8 m AGL, up otherwise
    state.legsDown = (state.mode === 'vtol') && (agl < 8);

    // Wind & airspeed
    _wind.set(0, 0, 0);
    if (env && env.wind) {
      env.wind(state.pos.x, state.pos.y, state.pos.z, _wind);
    }
    _airVelW.copy(state.vel).sub(_wind);
    const airspeedSq = _airVelW.lengthSq();
    const airspeed = Math.sqrt(airspeedSq);
    state.airspeed = airspeed;

    _invQuat.copy(state.quat).invert();
    _airVelB.copy(_airVelW).applyQuaternion(_invQuat);

    // AoA & sideslip in body axes (+Z forward, +Y up, +X left)
    // When nose is pitched UP relative to velocity, air hits the belly -> _airVelB.y < 0 -> positive AoA
    let aoa = 0;
    let sideslip = 0;
    if (airspeed > 1.5) {
      aoa = Math.atan2(-_airVelB.y, Math.max(0.5, Math.abs(_airVelB.z)));
      if (_airVelB.z < -0.5) {
        // Tail-slide / backward flight
        aoa = Math.sign(-_airVelB.y || 1) * (Math.PI - Math.abs(aoa));
      }
      sideslip = Math.atan2(_airVelB.x, Math.max(0.5, Math.hypot(_airVelB.z, _airVelB.y)));
    }
    state.aoa = aoa;
    state.sideslip = sideslip;

    // Stall logic with hysteresis (only meaningful in plane-dominant flight and airborne)
    const stallRad = (p.stallDeg * Math.PI) / 180;
    const absAoa = Math.abs(aoa);
    const inPlaneAir = (!state.grounded) && (planeB > 0.35) && (airspeed > 4);

    if (inPlaneAir) {
      const enterStall = absAoa > stallRad || (_airVelB.z < 2 && airspeed > 6);
      const exitStall  = absAoa < stallRad * 0.78 && _airVelB.z > 5;
      if (!state.stalled && enterStall) {
        state.stalled = true;
        if (stallEventCooldown <= 0) {
          pushEvent('stall', airspeed, state.pos.x, state.pos.y, state.pos.z);
          stallEventCooldown = 1.5;
        }
      } else if (state.stalled && exitStall) {
        state.stalled = false;
      }
      const warnRaw = (absAoa - stallRad * 0.65) / (stallRad * 0.38);
      state.stallWarn = state.stalled ? 1 : clamp(warnRaw, 0, 1);
    } else {
      state.stalled = false;
      state.stallWarn = 0;
    }

    // Assist 1 ("training wheels"): ease nose down near stall, kill spins
    if (assist && planeB > 0.35 && !state.grounded) {
      const limitRad = stallRad * 0.86;
      if (aoa > limitRad && pitchIn > 0) {
        const excess = clamp((aoa - limitRad) / (stallRad * 0.25), 0, 1);
        pitchIn = Math.min(pitchIn, 1 - excess * 1.4);
      } else if (aoa < -limitRad && pitchIn < 0) {
        const excess = clamp((-aoa - limitRad) / (stallRad * 0.25), 0, 1);
        pitchIn = Math.max(pitchIn, -(1 - excess * 1.4));
      }
      if (absAoa > stallRad * 0.92) {
        // Gentle nose-down nudge toward airflow
        pitchIn -= Math.sign(aoa) * 0.35;
      }
    }

    // Spin detection: stalled + significant yaw rate
    const yawRate = state.angVel.y;
    if (state.stalled && !assist && Math.abs(yawRate) > 0.45 && planeB > 0.5) {
      state.spinning = true;
    } else if (!state.stalled || assist || Math.abs(yawRate) < 0.25 || planeB <= 0.5) {
      state.spinning = false;
    }

    // Dynamic pressure
    const q = 0.5 * RHO * airspeedSq;
    const qNorm = clamp(q / Q_CRUISE, 0, 2.5);

    _forceB.set(0, 0, 0);
    _torqueB.set(0, 0, 0);
    state.liftVec.set(0, 0, 0);
    state.dragVec.set(0, 0, 0);

    // --- AERODYNAMIC FORCES ---
    if (airspeed > 0.5) {
      _airDirB.copy(_airVelB).divideScalar(airspeed);

      // Lift coefficient CL(aoa)
      const clMax = p.clSlope * stallRad;
      let cl = 0;
      if (!state.stalled && absAoa <= stallRad) {
        cl = p.clSlope * aoa;
      } else {
        // Post-stall drop to ~45% and falls off toward 90 deg, with mild buffet
        const over = Math.max(0, absAoa - stallRad);
        const dropFactor = p.stallDrop * Math.max(0, Math.cos(Math.min(Math.PI * 0.5, over * 1.25)));
        const buffet = Math.sin(simTime * 23.7) * 0.08 + Math.sin(simTime * 41.3) * 0.05;
        cl = Math.sign(aoa || 1) * clMax * (dropFactor + buffet);
      }

      // Lift direction in body frame: perpendicular to airspeed, in the body Y-Z plane
      // _airDirB = (ax, ay, az); perpendicular in Y-Z plane pointing "up" relative to flow: (0, az, -ay)
      _liftDirB.set(0, _airDirB.z, -_airDirB.y);
      const liftDirLen = _liftDirB.length();
      if (liftDirLen > 1e-4) {
        _liftDirB.divideScalar(liftDirLen);
      } else {
        _liftDirB.set(0, 1, 0);
      }

      const liftMag = q * p.wingArea * cl;
      _forceB.addScaledVector(_liftDirB, liftMag);
      state.liftVec.copy(_liftDirB).multiplyScalar(liftMag).applyQuaternion(state.quat);

      // Drag coefficient CD
      const sinAoa = Math.sin(absAoa);
      const sinBeta = Math.sin(Math.abs(sideslip));
      let cd = p.cd0 + p.cdInduced * cl * cl;
      if (state.stalled || absAoa > stallRad) {
        cd += p.cdStall * sinAoa * sinAoa;
      }
      cd += p.cdStall * 0.65 * sinBeta * sinBeta;

      const dragMag = q * p.wingArea * cd;
      _dragDirB.copy(_airDirB).negate();
      _forceB.addScaledVector(_dragDirB, dragMag);
      state.dragVec.copy(_dragDirB).multiplyScalar(dragMag).applyQuaternion(state.quat);

      // Fuselage side force opposing sideslip
      const sideMag = -q * p.wingArea * p.sideForce * Math.sin(sideslip) * Math.cos(sideslip);
      _forceB.x += sideMag;
    }

    // --- PROPULSION ---
    const boostFactor = boost ? p.boostMult : 1.0;
    const planeThrust = thr * p.maxThrust * boostFactor;
    const vtolThrustMag = thr * p.vtolThrust * (boost ? 1.25 : 1.0);
    // Blend thrust vector smoothly from +Z (plane) to +Y (vtol)
    _forceB.z += planeThrust * planeB;
    _forceB.y += vtolThrustMag * vtolB;

    // --- CONTROL & STABILITY TORQUES ---
    // Control authority scales with dynamic pressure, with RCS floor so stalled craft is recoverable
    const aeroCtrl = Math.max(p.rcsFloor, Math.min(1.6, qNorm));
    const ctrlScale = aeroCtrl * planeB + 0.85 * vtolB;

    // Pitch (+1 = nose up -> -X torque), Roll (+1 = roll right -> +Z torque), Yaw (+1 = yaw right -> -Y torque)
    _torqueB.x += -pitchIn * p.pitchPower * ctrlScale;
    _torqueB.z +=  rollIn  * p.rollPower  * ctrlScale;
    _torqueB.y += -yawIn   * p.yawPower   * ctrlScale;

    // Adverse yaw (rolling right pulls nose slightly left -> +Y torque)
    _torqueB.y += rollIn * p.adverseYaw * p.yawPower * aeroCtrl * planeB;

    // Static stability (weathervane) in plane mode, scaled by q
    if (airspeed > 2 && planeB > 0.05) {
      const stabScale = qNorm * planeB;
      // Nose seeks the TRIM angle of attack, not zero (Claude 12-07): trimmed at a few degrees nose-up, a
      // hands-off Wedge makes lift, so it pulls out of dives by itself and settles toward level flight.
      _torqueB.x += Math.sin(aoa - p.trimAoa * Math.PI / 180) * p.pitchStab * stabScale;
      // Positive sideslip (air from +X left) -> nose wants to yaw left (+Y torque)
      _torqueB.y += Math.sin(sideslip) * p.yawStab * stabScale;

      // Mild stall nose-drop & buffet torque
      if (state.stalled) {
        const bRoll = Math.sin(simTime * 17.3) * 1800 + Math.cos(simTime * 29.1) * 1200;
        const bPitch = Math.sin(simTime * 19.7) * 1400;
        _torqueB.z += bRoll * planeB;
        _torqueB.x += bPitch * planeB;
      }
    }

    // Spin autorotation: coupled roll + yaw torque when stalled with yaw rate
    if (state.spinning) {
      const spinDir = Math.sign(yawRate); // +1 yawing left, -1 yawing right
      _torqueB.y += spinDir * p.spinTorque * 0.55;
      _torqueB.z += -spinDir * p.spinTorque * 0.45;
    }

    // Assist 1 spin killer
    if (assist && state.stalled) {
      _torqueB.y -= state.angVel.y * 8000;
      _torqueB.z -= state.angVel.z * 6000;
    }

    // VTOL hover auto-stabilisation (levels slowly when stick is centred) & hover drag
    if (vtolB > 0.01) {
      // Local up in world space
      _localUpW.set(0, 1, 0).applyQuaternion(state.quat);
      // Axis to rotate localUpW toward world +Y
      _tiltAxisW.crossVectors(_localUpW, _upW);
      _tiltAxisB.copy(_tiltAxisW).applyQuaternion(_invQuat);

      // Reduce auto-level while player is actively commanding pitch/roll
      const stickMag = Math.min(1, Math.hypot(pitchIn, rollIn));
      const levelGain = p.vtolStab * vtolB * (1 - 0.65 * stickMag);
      _torqueB.x += _tiltAxisB.x * levelGain;
      _torqueB.z += _tiltAxisB.z * levelGain;

      // Hover translational air drag
      _forceB.x -= _airVelB.x * p.vtolDrag * mass * vtolB;
      _forceB.z -= _airVelB.z * p.vtolDrag * mass * vtolB;
      _forceB.y -= _airVelB.y * p.vtolDrag * 0.6 * mass * vtolB;
    }

    // Angular damping: aero damping scaled by q + small constant + VTOL hover damping
    const dampCoeff = (p.angDamp * (0.25 + qNorm) * planeB) + (p.vtolDamp * vtolB);
    _torqueB.x -= state.angVel.x * dampCoeff * Ix * 0.55;
    _torqueB.y -= state.angVel.y * dampCoeff * Iy * 0.55;
    _torqueB.z -= state.angVel.z * dampCoeff * Iz * 0.70;

    // --- INTEGRATE LINEAR MOTION ---
    _forceW.copy(_forceB).applyQuaternion(state.quat);
    // Compute proper acceleration (felt G-load, before gravity)
    _accelW.copy(_forceW).divideScalar(mass);
    _accelB.copy(_accelW).applyQuaternion(_invQuat);
    const instantG = _accelB.y / g;
    gLoadSmooth += (instantG - gLoadSmooth) * Math.min(1, dt * 12);
    state.gLoad = gLoadSmooth;

    // Add gravity
    _forceW.y -= mass * g;

    // If grounded, check if we have enough upward force to lift off
    if (state.grounded) {
      if (_forceW.y > 0) {
        state.grounded = false;
      } else {
        // Resting on ground: damp horizontal motion and keep upright
        state.vel.x *= Math.max(0, 1 - 6 * dt);
        state.vel.z *= Math.max(0, 1 - 6 * dt);
        state.vel.y = 0;
        state.angVel.x *= Math.max(0, 1 - 10 * dt);
        state.angVel.z *= Math.max(0, 1 - 10 * dt);
        state.angVel.y *= Math.max(0, 1 - 8 * dt);
        if (Number.isFinite(groundY)) state.pos.y = groundY;
        state.gLoad = 1;
        gLoadSmooth = 1;
        // Allow yaw on ground via rudder
        state.angVel.y += -yawIn * 1.2 * dt;
        _omegaQ.set(state.angVel.x, state.angVel.y, state.angVel.z, 0);
        _dq.multiplyQuaternions(state.quat, _omegaQ);
        state.quat.x += 0.5 * _dq.x * dt;
        state.quat.y += 0.5 * _dq.y * dt;
        state.quat.z += 0.5 * _dq.z * dt;
        state.quat.w += 0.5 * _dq.w * dt;
        state.quat.normalize();
        return;
      }
    }

    // Semi-implicit Euler
    state.vel.addScaledVector(_forceW, dt / mass);
    state.pos.addScaledVector(state.vel, dt);

    // Soft ceiling (2.5 km)
    if (state.pos.y > 2500) {
      state.pos.y = 2500;
      if (state.vel.y > 0) state.vel.y *= 0.5;
    }

    // --- INTEGRATE ANGULAR MOTION ---
    // Euler's equations for rigid body (gyroscopic term included)
    const wx = state.angVel.x;
    const wy = state.angVel.y;
    const wz = state.angVel.z;
    state.angVel.x += ((_torqueB.x - (Iz - Iy) * wy * wz) / Ix) * dt;
    state.angVel.y += ((_torqueB.y - (Ix - Iz) * wz * wx) / Iy) * dt;
    state.angVel.z += ((_torqueB.z - (Iy - Ix) * wx * wy) / Iz) * dt;

    // Clamp extreme angular rates
    state.angVel.x = clamp(state.angVel.x, -6, 6);
    state.angVel.y = clamp(state.angVel.y, -6, 6);
    state.angVel.z = clamp(state.angVel.z, -8, 8);

    // Quaternion derivative: dq/dt = 0.5 * q * (wx, wy, wz, 0)
    _omegaQ.set(state.angVel.x, state.angVel.y, state.angVel.z, 0);
    _dq.multiplyQuaternions(state.quat, _omegaQ);
    state.quat.x += 0.5 * _dq.x * dt;
    state.quat.y += 0.5 * _dq.y * dt;
    state.quat.z += 0.5 * _dq.z * dt;
    state.quat.w += 0.5 * _dq.w * dt;
    state.quat.normalize();

    // --- COLLISIONS: 3 HULL SPHERES vs env.hit ---
    if (env && env.hit) {
      for (let i = 0; i < HULL_SPHERES.length; i++) {
        const s = HULL_SPHERES[i];
        _sphereLocal.set(s.x, s.y, s.z);
        _sphereW.copy(_sphereLocal).applyQuaternion(state.quat).add(state.pos);
        const hit = env.hit(_sphereW.x, _sphereW.y, _sphereW.z, s.r);
        if (hit) {
          // Push craft out
          const dx = hit.x - _sphereW.x;
          const dy = hit.y - _sphereW.y;
          const dz = hit.z - _sphereW.z;
          state.pos.x += dx;
          state.pos.y += dy;
          state.pos.z += dz;

          _normal.set(hit.nx, hit.ny, hit.nz);
          const vn = state.vel.dot(_normal); // negative when moving into surface
          const impactSpeed = -vn;

          if (impactSpeed > 25) {
            state.crashed = true;
            pushEvent('crash', impactSpeed, hit.x, hit.y, hit.z);
            return;
          } else if (impactSpeed > 12) {
            // Bounce (restitution 0.3)
            state.vel.addScaledVector(_normal, -(1 + 0.3) * vn);
            state.vel.multiplyScalar(0.85);
            state.angVel.multiplyScalar(0.5);
            pushEvent('bump', impactSpeed, hit.x, hit.y, hit.z);
          } else if (impactSpeed > 0) {
            // Glancing scrape: slide along surface, lose some speed
            state.vel.addScaledVector(_normal, -vn);
            state.vel.multiplyScalar(0.96);
            if (scrapeCooldown <= 0 && state.vel.lengthSq() > 4) {
              pushEvent('scrape', impactSpeed, hit.x, hit.y, hit.z);
              scrapeCooldown = 0.14;
            }
          }
        }
      }
    }

    // --- GROUND COLLISION ---
    const gY = env && env.ground ? env.ground(state.pos.x, state.pos.z, state.pos.y) : -Infinity;
    if (Number.isFinite(gY) && state.pos.y < gY) {
      const impactSpeed = -state.vel.y;
      state.pos.y = gY;

      // Check uprightness for gentle VTOL landing
      _localUpW.set(0, 1, 0).applyQuaternion(state.quat);
      const upright = _localUpW.y > 0.85;
      const horizSpeed = Math.hypot(state.vel.x, state.vel.z);

      if (impactSpeed > 25) {
        state.crashed = true;
        pushEvent('crash', impactSpeed, state.pos.x, gY, state.pos.z);
        return;
      } else if (state.legsDown && upright && impactSpeed < 3.0 && horizSpeed < 6.0 && state.mode === 'vtol') {
        // Gentle VTOL touchdown
        state.grounded = true;
        state.vel.set(0, 0, 0);
        state.angVel.set(0, 0, 0);
        // Level pitch/roll, keep yaw
        _fwdW.set(0, 0, 1).applyQuaternion(state.quat);
        const yaw = Math.atan2(_fwdW.x, _fwdW.z);
        state.quat.setFromAxisAngle(_upW, yaw);
        pushEvent('landed', impactSpeed, state.pos.x, gY, state.pos.z);
      } else if (impactSpeed > 12) {
        state.vel.y = Math.abs(state.vel.y) * 0.3;
        state.vel.x *= 0.82;
        state.vel.z *= 0.82;
        pushEvent('bump', impactSpeed, state.pos.x, gY, state.pos.z);
      } else {
        if (state.vel.y < 0) state.vel.y = 0;
        state.vel.x *= 0.94;
        state.vel.z *= 0.94;
        if (scrapeCooldown <= 0 && horizSpeed > 2) {
          pushEvent('scrape', impactSpeed, state.pos.x, gY, state.pos.z);
          scrapeCooldown = 0.14;
        }
      }
    }
  }

  function step(dt, controls, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const ctrl = controls || {};

    // Edge-triggered mode toggle (handled once per step call)
    const toggleNow = !!ctrl.toggleMode;
    if (toggleNow && !prevToggleMode) {
      state.mode = state.mode === 'vtol' ? 'plane' : 'vtol';
    }
    prevToggleMode = toggleNow;

    acc += safeDt;
    while (acc >= FIXED_DT) {
      substep(FIXED_DT, ctrl, env);
      acc -= FIXED_DT;
    }
  }

  return {
    state,
    setParams,
    reset,
    step,
    events,
  };
}
