// ===== 33l-land.js lines 560-629 (markers + the land API returned by makeLand) =====
      [1600, 0, -111.44, "homes"],
      [2200, 300, -267.40, "villas"],
      [-1500, -200, -152.05, "lake"],
      [-2300, 40, -296.88, "lake"],
      [-2000, 600, -253.31, "park"],
      [200, 1700, -195.13, "forest"],
      [150, 2300, -300.72, "forest"],
      [-400, -1700, -180.24, "farms"],
      [500, -2200, -293.62, "farms"],
      [1200, -1200, -137.00, "homes"],
      [-1600, -1600, -279.23, "villas"],
      [-2480, 0, -317.20, "lip"],
      [0, 2490, -318.62, "lip"],
      [1500, 1400, -225.54, "villas"],
      [2490, 0, -318.62, null],
      [1000, 0, -44.06, null],
    ];
    let ok = true;
    for (let i = 0; i < TESTS.length; i++) {
      const [u, v, expH, expZ] = TESTS[i];
      const gotH = rawHeight(u, v);
      const gotZ = rawZone(u, v);
      if (Math.abs(gotH - expH) > 0.05 || (expZ !== null && gotZ !== expZ)) {
        console.warn(`[33l-land] selfTest FAIL #${i} (${u},${v}): got h=${gotH.toFixed(2)} z=${gotZ}, expected h=${expH} z=${expZ}`);
        ok = false;
      }
    }
    return ok;
  };

  return {
    R,
    S,
    VAL,
    STEPS,
    ridges: RIDGES,
    valleys,
    circuitR,
    lakes,
    lakeHalfWidth,
    lakeUV,
    lakeAt,
    lakeAtUV: (u, v, margin = 0) => { const [r, th] = toPlanRT(u, v); return lakeAt(r, th, margin); },
    streams,
    markers,
    rawHeight,
    rawZone,
    height,
    terraceStep,
    zone,
    valley,
    ridgeIndex,
    ridgeCompassAt,
    valleyAxisTh,
    toPlanRT,
    toGameUV,
    pushOutOfKept,
    bakeStreams,
    streamCarve,
    selfTest,
  };
}


// ===== 33g-skycity-gemini.js lines 3463-3466 (where buildZones / buildWaterfall are called (call buildLandmarks after)) =====
      C.rim = buildRim({ C, root, add, farLayer, kU, cityU, toXZ, D, P });
      C.boosters = buildBoosters({ C, root, add, farLayer, kU, cityU, toXZ, D, P, wellPtUV });
      if (C.clear) C.zones = buildZones({ C, root, add, farLayer, kU, cityU, toXZ, D, P, land });
      if (C.clear) C.waterfall = buildWaterfall({ C, root, add, farLayer, kU, cityU, toXZ, D, P, land });

// ===== 33g-skycity-gemini.js lines 3592-3594 (per-frame updates (add yours after C.waterfall?.update)) =====
        C.boosters?.update(t, nightK, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z);
        C.zones?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z, far);
        C.waterfall?.update(t, nightK, sunDir, camera.position.x - root.position.x, camera.position.y - root.position.y, camera.position.z - root.position.z, far);

// ===== 30-lobby.js lines 419-446 (farLayer) =====
    const ALT_OFF_U = { value: ALT_OFF };
    const farLayer = (m, key, kU = FAR_K, fadeOuter = false) => {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uFarK = kU;
        sh.uniforms.uAltOff = ALT_OFF_U;
        sh.uniforms.uCamAlt = WX.U.alt;
        const v = "varying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;\nuniform float uFarK;\nuniform float uAltOff;";
        sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${v}`).replace("#include <project_vertex>", `
          vec4 hzL = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            hzL = instanceMatrix * hzL;
          #endif
          vec3 hzW = (modelMatrix * hzL).xyz;
          vHzD = distance(hzW, cameraPosition);
          vHzY = hzW.y + uAltOff;
          vHzXZ = hzW.xz;
          vec4 mvPosition = viewMatrix * vec4(cameraPosition + (hzW - cameraPosition) / uFarK, 1.0);
          gl_Position = projectionMatrix * mvPosition;`);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uCamAlt;\nvarying float vHzD;\nvarying float vHzY;\nvarying vec2 vHzXZ;`).replace("#include <fog_fragment>", `
          #ifdef FOG_EXP2
            float hzK = 1.0 - exp(-fogDensity * vHzD * 0.95 * exp(-max(0.0, vHzY + 300.0) / 3200.0));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hzK);
            gl_FragColor.a = 1.0 - smoothstep(0.7, 0.97, hzK);
          #endif
          ${fadeOuter ? "gl_FragColor.a *= (1.0 - smoothstep(36500.0, 41500.0, length(vHzXZ - vec2(0.0, 22.0)))) * (1.0 - smoothstep(3500.0, 6200.0, uCamAlt));" : ""}`);
      };
      m.customProgramCacheKey = () => key;
      m.blending = THREE.CustomBlending;

// ===== 10-core.js lines 332-360 (rng(seed) and canvasTex) =====
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(Q.aniso, MAX_ANISO);
    return t;
  }
  // Textures every room may use; never disposed with a room.
  const shared = (t) => { t.userData.shared = true; return t; };
  const scaleUV = (geo, su, sv) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    return geo;
  };

  const glowTex = shared(canvasTex(256, 256, (g) => {
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);