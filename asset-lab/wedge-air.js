// Air inside the dome (Claude, 12-07): height haze + speed dust. Pure three.js, no page globals, so it can
// go into the game later. Steven: "increase the atmosphere feeling inside the dome so you get a better sense of speed".
//
// 1) installHeightFog({ baseY })  - call ONCE, before any material compiles. Replaces three's fog shader
//    chunks with exponential HEIGHT fog: thick near the ground, thinning with height, integrated along the view ray
//    (so looking down through the haze reads differently from looking across it). It reuses a THREE.Fog object:
//        fog.color = haze colour,  fog.near = density per metre at baseY,  fog.far = scale height in metres.
//    (Hijacking near/far keeps three's own uniform plumbing, so changing them is live.) Materials with fog: false
//    (sky, stars, glows) are untouched.
// 2) createDust({ scene, count, box }) - motes in a box that wraps around the camera; each mote is a short line
//    that stretches into a streak along your motion as speed rises. update(camera, velocity, dt, params).
import * as THREE from 'three';

export function installHeightFog({ baseY = 0 } = {}) {
  if (THREE.ShaderChunk.__heightFog) return;
  THREE.ShaderChunk.__heightFog = true;
  const B = baseY.toFixed(2);
  THREE.ShaderChunk.fog_pars_vertex = `
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogWorld;
#endif`;
  THREE.ShaderChunk.fog_vertex = `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vec4 fogW = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    fogW = batchingMatrix * fogW;
  #endif
  #ifdef USE_INSTANCING
    fogW = instanceMatrix * fogW;
  #endif
  vFogWorld = ( modelMatrix * fogW ).xyz;
#endif`;
  THREE.ShaderChunk.fog_pars_fragment = `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogWorld;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;   // = haze density per metre at the base height
    uniform float fogFar;    // = scale height (m): density halves every ~0.7 x this
  #endif
#endif`;
  THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    vec3 fogRay = vFogWorld - cameraPosition;
    float fogDist = length( fogRay );
    float fogK = 1.0 / max( fogFar, 1.0 );
    float fogH0 = max( cameraPosition.y - ${B}, -50.0 );
    float fogDy = fogRay.y * fogK;
    // optical depth of exponential-height air along the ray, analytic
    float fogLine = abs( fogDy ) > 1e-4 ? ( 1.0 - exp( - fogDy ) ) / fogDy : 1.0;
    float fogTau = fogNear * exp( - fogH0 * fogK ) * fogDist * fogLine;
    float fogFactor = 1.0 - exp( - max( fogTau, 0.0 ) );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
}

export function createDust({ scene, count = 3500, box = 140 } = {}) {
  // each mote = 2 vertices (head, tail) sharing a random seed in the box
  const seeds = new Float32Array(count * 2 * 3);
  const tails = new Float32Array(count * 2);
  const rnd = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = Math.random(), y = Math.random(), z = Math.random(), r = Math.random();
    for (let k = 0; k < 2; k++) {
      const j = i * 2 + k;
      seeds.set([x, y, z], j * 3);
      tails[j] = k;
      rnd[j] = r;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  geo.setAttribute('aTail', new THREE.BufferAttribute(tails, 1));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  const U = {
    uCam: { value: new THREE.Vector3() },
    uVel: { value: new THREE.Vector3() },
    uBox: { value: box },
    uStreak: { value: 0.06 },     // seconds of motion blur per streak
    uMinLen: { value: 0.18 },     // metres: length at rest (a mote, not a line)
    uColor: { value: new THREE.Color(0xfff2dc) },
    uOpacity: { value: 0.55 },
    uSpeedFade: { value: 1.0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: `
      attribute float aTail; attribute float aRnd;
      uniform vec3 uCam; uniform vec3 uVel; uniform float uBox, uStreak, uMinLen;
      varying float vA;
      void main() {
        vec3 rel = mod(position * uBox - uCam, uBox) - 0.5 * uBox;       // wraps around the camera
        vec3 wp = uCam + rel;
        float spd = length(uVel);
        vec3 dir = spd > 0.01 ? uVel / spd : vec3(0.0, 0.0, 1.0);
        float len = max(uMinLen, spd * uStreak * (0.6 + 0.8 * aRnd));
        wp += dir * len * aTail;                                         // tail = where it was, relative to you
        float d = length(rel);
        vA = smoothstep(0.5 * uBox, 0.22 * uBox, d) * smoothstep(1.2, 4.0, d) * (0.45 + 0.55 * aRnd) * (1.0 - 0.75 * aTail);
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity; varying float vA;
      void main() { gl_FragColor = vec4(uColor, uOpacity * vA); }`,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.renderOrder = 9;
  scene.add(lines);

  return {
    object: lines,
    uniforms: U,
    // velocity = the craft's velocity relative to the air (m/s); params: { dustAmount 0..1, streak s, opacity }
    update(camera, velocity, params = {}) {
      U.uCam.value.copy(camera.position);
      U.uVel.value.copy(velocity);
      if (params.streak != null) U.uStreak.value = params.streak;
      if (params.opacity != null) U.uOpacity.value = params.opacity;
      const amount = params.amount == null ? 1 : params.amount;
      lines.visible = amount > 0.001;
      geo.setDrawRange(0, Math.floor(count * Math.min(1, amount)) * 2);
    },
    dispose() { scene.remove(lines); geo.dispose(); mat.dispose(); },
  };
}
