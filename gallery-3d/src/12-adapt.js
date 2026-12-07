  // ---------- Eye adaptation / auto exposure (Gemini round 23, 2026-12-07; installed by Claude) ----------
  // Downsamples the HDR frame (post chain input) to 64x64 -> 8x8 log-luminance on the GPU about 4 times a second,
  // reads it back asynchronously (WebGL2 PBO + fenceSync, no stalls) and adapts like an eye: slowly toward dark
  // (~6.5 s), quickly toward bright (~0.7 s). Only runs where the post chain runs (the sky city, high tiers).
  // Claude: MAX_MULT 2.4 -> 1.45 so adaptation can't undo the darker night (Steven: "night too bright").
  const ADAPT = true;

  const eyeAdapt = (() => {
    const LOG_MIN = -9.0, LOG_MAX = 4.0;
    const KEY = 0.19, COMP = 0.36;
    const MIN_MULT = 0.6, MAX_MULT = 1.45;
    const TAU_DARK = 6.5, TAU_BRIGHT = 0.7;
    const READ_INTERVAL = 0.25, SIZE_A = 64, SIZE_B = 8;

    const VERT = `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
    const FRAG_LOG = `
      uniform sampler2D tSrc;
      uniform vec2 uStep;
      varying vec2 vUv;
      float logLumAt(vec2 uv) {
        vec3 c = texture2D(tSrc, uv).rgb;
        float l = dot(max(c, vec3(0.0)), vec3(0.2126, 0.7152, 0.0722));
        l = (l >= 0.0) ? clamp(l, 1e-4, 54.0) : 0.18;
        return log(l);
      }
      void main() {
        float s = 0.25 * (logLumAt(vUv + vec2(-uStep.x, -uStep.y)) + logLumAt(vUv + vec2(uStep.x, -uStep.y)) +
                          logLumAt(vUv + vec2(-uStep.x, uStep.y)) + logLumAt(vUv + vec2(uStep.x, uStep.y)));
        float n = clamp((s - (${LOG_MIN.toFixed(1)})) / ${(LOG_MAX - LOG_MIN).toFixed(1)}, 0.0, 1.0);
        gl_FragColor = vec4(n, n, n, 1.0);
      }`;
    const FRAG_DOWN = `
      uniform sampler2D tSrc;
      varying vec2 vUv;
      void main() {
        const float d = 1.0 / ${SIZE_A.toFixed(1)};
        float sum = 0.0;
        for (int y = 0; y < 4; y++) {
          float oy = (float(y) * 2.0 - 3.0) * d;
          for (int x = 0; x < 4; x++) sum += texture2D(tSrc, vUv + vec2((float(x) * 2.0 - 3.0) * d, oy)).r;
        }
        float v = sum * 0.0625;
        gl_FragColor = vec4(v, v, v, 1.0);
      }`;

    // centre-weighted kernel over the 8x8 grid
    const weights = new Float32Array(SIZE_B * SIZE_B);
    let weightSum = 0;
    for (let y = 0; y < SIZE_B; y++) for (let x = 0; x < SIZE_B; x++) {
      const dx = x - 3.5, dy = y - 3.5, w = 0.5 + 0.5 * Math.exp(-(dx * dx + dy * dy) / 14.0);
      weights[y * SIZE_B + x] = w; weightSum += w;
    }

    let ready = false, supported = true;
    let rtA = null, rtB = null, cam = null, sceneA = null, sceneB = null, matA = null;
    let pbo = null, sync = null;
    const pxBuf = new Uint8Array(SIZE_B * SIZE_B * 4);
    let curMult = 1.0, targetMult = 1.0, avgLum = 0.22, sinceRead = READ_INTERVAL;

    function init(renderer) {
      if (ready || !supported) return supported;
      const gl = renderer.getContext();
      if (typeof WebGL2RenderingContext === "undefined" || !(gl instanceof WebGL2RenderingContext) || typeof gl.fenceSync !== "function") {
        supported = false; return false;
      }
      const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false };
      rtA = new THREE.WebGLRenderTarget(SIZE_A, SIZE_A, o);
      rtB = new THREE.WebGLRenderTarget(SIZE_B, SIZE_B, o);
      const tri = new THREE.BufferGeometry();
      tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      tri.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
      matA = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uStep: { value: new THREE.Vector2(0.25 / SIZE_A, 0.25 / SIZE_A) } },
        vertexShader: VERT, fragmentShader: FRAG_LOG, depthTest: false, depthWrite: false, toneMapped: false });
      const matB = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: rtA.texture } },
        vertexShader: VERT, fragmentShader: FRAG_DOWN, depthTest: false, depthWrite: false, toneMapped: false });
      cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const mA = new THREE.Mesh(tri, matA), mB = new THREE.Mesh(tri, matB);
      mA.frustumCulled = mB.frustumCulled = false;
      sceneA = new THREE.Scene(); sceneA.add(mA);
      sceneB = new THREE.Scene(); sceneB.add(mB);
      pbo = gl.createBuffer();
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, pxBuf.byteLength, gl.STREAM_READ);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      ready = true;
      return true;
    }

    function poll(gl) {
      if (!sync) return;
      const status = gl.clientWaitSync(sync, 0, 0);
      if (status === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(sync); sync = null;
      if (status !== gl.ALREADY_SIGNALED && status !== gl.CONDITION_SATISFIED) return;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pxBuf);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      let acc = 0;
      for (let i = 0; i < SIZE_B * SIZE_B; i++) acc += (pxBuf[i * 4] / 255) * weights[i];
      avgLum = Math.exp(LOG_MIN + (acc / weightSum) * (LOG_MAX - LOG_MIN));
    }

    function launch(renderer, gl, srcTex) {
      const prevTarget = renderer.getRenderTarget(), prevAutoClear = renderer.autoClear;
      const prevScissor = renderer.getScissorTest(), prevTone = renderer.toneMapping;
      renderer.autoClear = false; renderer.setScissorTest(false); renderer.toneMapping = THREE.NoToneMapping;
      matA.uniforms.tSrc.value = srcTex;
      renderer.setRenderTarget(rtA); renderer.render(sceneA, cam);
      renderer.setRenderTarget(rtB); renderer.render(sceneB, cam);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
      gl.readPixels(0, 0, SIZE_B, SIZE_B, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      renderer.toneMapping = prevTone; renderer.setScissorTest(prevScissor);
      renderer.autoClear = prevAutoClear; renderer.setRenderTarget(prevTarget);
    }

    return {
      // call once per frame with the HDR frame texture and the scene's BASE exposure
      sample(renderer, srcTex, dt, baseExp = 1) {
        if (!ADAPT || !renderer || !srcTex) return curMult;
        if (!init(renderer)) return 1.0;
        const gl = renderer.getContext();
        const stepDt = Math.min(Math.max(dt || 0.016, 0.001), 0.25);
        try {
          poll(gl);
          sinceRead += stepDt;
          if (!sync && sinceRead >= READ_INTERVAL) { sinceRead = 0; launch(renderer, gl, srcTex); }
        } catch {
          if (sync) { try { gl.deleteSync(sync); } catch {} sync = null; }
        }
        const effLum = Math.max(avgLum * Math.max(baseExp, 0.2), 1e-4);
        targetMult = Math.max(MIN_MULT, Math.min(MAX_MULT, Math.pow(KEY / effLum, COMP)));
        const tau = targetMult > curMult ? TAU_DARK : TAU_BRIGHT;
        curMult += (targetMult - curMult) * (1 - Math.exp(-stepDt / tau));
        return curMult;
      },
      apply(baseExp = 1) { return ADAPT ? baseExp * curMult : baseExp; },
      reset(mult = 1) { curMult = targetMult = Math.max(MIN_MULT, Math.min(MAX_MULT, mult)); },
      get mult() { return ADAPT ? curMult : 1.0; },
      get avgLum() { return avgLum; },
    };
  })();
