  // ---------- Volumetric clouds (Takram three-clouds) ----------
  // Real cloud layers, raymarched over WGS84, lit by the sun through a
  // precomputed atmosphere, casting their own shadows and light shafts.
  //
  // The gallery sits at 46.6 N 8.0 E, 500 m above the ellipsoid; default
  // cloud layers sit around 750 m - 2.2 km (cumulus) and 7.5 km (cirrus),
  // so from the Sky City at ~18 km you look far DOWN across billowing
  // cloud seas curving over the Earth to the ~480 km horizon.
  //
  // Depth joining across three scale layers:
  //   1) Earth layer (r = 0..560 km, shrunk 128x toward the eye) -> earthRT
  //      captured by grabEarth() just before the first depth clear.
  //   2) Far layer (42 km ranges, dragon, far Sky City, shrunk 16x) -> farRT
  //      captured by grabFar() just before the second depth clear.
  //   3) Main scene (1x, up to camera.far = 9 km) -> readBuffer.depthTexture.
  // Before Takram runs, combM joins all three into one float depth buffer
  // at true distances for a stand-in camera reaching 700 km (with a dynamic
  // near plane so 32-bit float precision stays crisp out to the horizon).
  const CLOUDS_GAIN = 10;
  const CLOUDS = (() => {
    const st = {
      ready: false, failed: false, loading: false, pass: null, effect: null, ep: null,
      frame: new THREE.Matrix4(), rot: new THREE.Matrix4(),
      off: /[?&]clouds=0/.test(location.search), fade: 1,
      progress: 0, _promise: null, _preloading: false,
      // priming: after loading, a few real frames run the cloud pass (invisible: fade 0 -> no cover, no gain) so its
      // real shaders compile on the title screen, not on the first cloudy frame in flight (perf gate 12-08: 20-25 s)
      priming: 0, primed: false,
      get settled() { return st.off || st.failed || (st.ready && st.primed); },
    };
    if (st.off) st.progress = 1;
    const sunE = new THREE.Vector3();
    const FAR_K = 16, EARTH_K = 128, PROXY_FAR = 700000;
    st.proxy = new THREE.PerspectiveCamera(62, 1, 2.0, PROXY_FAR);
    st.grabTarget = null; // set by DrawPass while drawing into the post chain's buffer
    let farRT = null, farOK = false, earthRT = null, earthOK = false, combRT = null;
    // ?island=1: the scene sits ~17.8 km lower than the real altitude (GALLERY_ISLAND.alt), so the
    // clouds' stand-in camera adds it back and the cloud layer stays far below the floating rock.
    let altOffset = 0;

    const combM = new THREE.ShaderMaterial({
      uniforms: {
        tMain: { value: null }, tFar: { value: null }, tEarth: { value: null },
        hasFar: { value: 0 }, hasEarth: { value: 0 },
        cN: { value: 0.05 }, cF: { value: 9000 },
        pN: { value: 2.0 }, pF: { value: PROXY_FAR },
        kFar: { value: FAR_K }, kEarth: { value: EARTH_K },
      },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        #include <packing>
        uniform sampler2D tMain, tFar, tEarth;
        uniform float hasFar, hasEarth, cN, cF, pN, pF, kFar, kEarth;
        varying vec2 vUv;
        // Inputs follow the renderer (reversed: far = 0). Output is ALWAYS standard depth (far = 1),
        // because Takram uses raw shaders that know nothing about reversed depth.
        #ifdef USE_REVERSED_DEPTH_BUFFER
          #define HIT(d) ((d) > 0.0)
        #else
          #define HIT(d) ((d) < 1.0)
        #endif
        float stdDepth(float vz, float n, float f) { return ((n + vz) * f) / ((f - n) * vz); }
        void main() {
          float dm = texture2D(tMain, vUv).r;
          float z;
          if (HIT(dm)) {
            z = perspectiveDepthToViewZ(dm, cN, cF);
            // Things closer than the proxy's near plane still fully occlude clouds
            if (-z <= pN) { gl_FragDepth = 0.0; return; }
          } else {
            float df = hasFar > 0.5 ? texture2D(tFar, vUv).r : 1.0;
            if (hasFar > 0.5 && HIT(df)) {
              z = perspectiveDepthToViewZ(df, cN, cF) * kFar;
            } else {
              float de = hasEarth > 0.5 ? texture2D(tEarth, vUv).r : 1.0;
              if (!(hasEarth > 0.5 && HIT(de))) { gl_FragDepth = 1.0; return; }
              z = perspectiveDepthToViewZ(de, cN, cF) * kEarth;
            }
          }
          gl_FragDepth = clamp(stdDepth(z, pN, pF), 0.0, 1.0);
        }`,
      depthFunc: THREE.AlwaysDepth,
      depthWrite: true,
      colorWrite: false,
    });
    const fsq = new FullScreenQuad(combM);

    const depthRT = (w, h, type, format) => {
      const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: format === THREE.DepthStencilFormat });
      t.depthTexture = new THREE.DepthTexture(w, h, type);
      t.depthTexture.format = format;
      return t;
    };

    const blitDepth = (r, dst) => {
      const src = r.getRenderTarget();
      if (!st.ready || !st.pass?.enabled || !dst || !src || src !== st.grabTarget || src.width !== dst.width || src.height !== dst.height) return false;
      const gl = r.getContext(), ps = r.properties.get(src), pd = r.properties.get(dst);
      const from = ps.__webglMultisampledFramebuffer || ps.__webglFramebuffer, to = pd.__webglFramebuffer;
      if (!from || !to) return false;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
      gl.blitFramebuffer(0, 0, src.width, src.height, 0, 0, src.width, src.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, from);
      return true;
    };

    // Called by earthClearer (after the 128x Earth layer) and clearer (after the 16x ranges).
    st.grabEarth = (r) => { if (blitDepth(r, earthRT)) earthOK = true; };
    st.grabFar = (r) => { if (blitDepth(r, farRT)) farOK = true; };
    st.setAltOffset = (y) => { altOffset = y || 0; };
    st.setDepth = () => {};

    st.setSun = (dir) => {
      if (!st.effect) return;
      st.effect.sunDirection.copy(sunE.copy(dir).applyMatrix4(st.rot).normalize());
    };

    const applyPreset = (fx) => {
      // Half-res temporal volumetric raymarch: keeps the full Takram look at 4K
      // while cutting raymarch pixel cost by ~4x on Ultra and ~5x on High.
      fx.qualityPreset = Q.ultra ? "high" : "low";
      if ("resolutionScale" in fx) fx.resolutionScale = Q.ultra ? 0.5 : 0.42;
      if ("temporalUpscale" in fx) fx.temporalUpscale = true;
      if (fx.clouds) {
        if ("multiScatteringOctaves" in fx.clouds) fx.clouds.multiScatteringOctaves = Q.ultra ? 5 : 3;
        if ("accurateSunSkyLight" in fx.clouds) fx.clouds.accurateSunSkyLight = false;
        if ("maxIterationCount" in fx.clouds) fx.clouds.maxIterationCount = Q.ultra ? 64 : 40;
        if ("maxSunIterationCount" in fx.clouds) fx.clouds.maxSunIterationCount = Q.ultra ? 5 : 3;
      }
    };
    st.applyQuality = () => { if (st.effect) applyPreset(st.effect); };

    st.tune = (coverage, gain, amb, fade = 1) => {
      st.fade = fade;
      if (st.pass) st.pass.enabled = fade > 0.002 || st.priming > 0;
      if (!st.effect) return;
      st.effect.coverage = coverage * fade;
      st.gain.value = gain * fade;
      if (amb) st.amb.value.copy(amb).multiplyScalar(fade);
    };

    class PPPass extends Pass {
      constructor(ep) { super(); this.ep = ep; this.needsSwap = true; }
      setSize(w, h) { this.ep.setSize(w, h); }
      render(r, writeBuffer, readBuffer, dt) {
        if (st.fade <= 0.002 && !st.priming) return;
        if (st.priming && --st.priming === 0) st.primed = true;
        const w = readBuffer.width, h = readBuffer.height;
        if (!combRT || combRT.width !== w || combRT.height !== h) {
          combRT?.dispose();
          farRT?.dispose();
          earthRT?.dispose();
          combRT = depthRT(w, h, THREE.FloatType, THREE.DepthFormat);
          // blitFramebuffer needs the same depth format as the main buffer (float when ?rz=1)
          const dT = r.capabilities.reversedDepthBuffer ? THREE.FloatType : THREE.UnsignedInt248Type;
          farRT = depthRT(w, h, dT, THREE.DepthStencilFormat);
          earthRT = depthRT(w, h, dT, THREE.DepthStencilFormat);
          r.setRenderTarget(farRT);
          r.setRenderTarget(earthRT);
          farOK = earthOK = false;
          this.ep.setDepthTexture(combRT.depthTexture);
        }
        // Stand-in camera: reaches 700 km, with a dynamic near plane so float
        // depth stays accurate both down at the gallery and looking 480 km across
        // the Earth from 18-25 km up.
        const p = st.proxy;
        const trueAlt = Math.max(0, camera.position.y + altOffset);
        const pNear = Math.max(2.0, Math.min(200.0, trueAlt * 0.012));
        if (p.fov !== camera.fov || p.aspect !== camera.aspect || Math.abs(p.near - pNear) > 0.25) {
          Object.assign(p, { fov: camera.fov, aspect: camera.aspect, near: pNear, far: PROXY_FAR });
          p.updateProjectionMatrix();
        }
        // Extend cloud raymarch out to the curved horizon when high up
        if (st.effect.clouds && "maxRayDistance" in st.effect.clouds) {
          st.effect.clouds.maxRayDistance = (Q.ultra ? 2.6e5 : 2e5) + Math.min(1, trueAlt / 12000) * (Q.ultra ? 4.4e5 : 3.8e5);
        }
        p.position.set(camera.position.x, camera.position.y + altOffset, camera.position.z);
        p.quaternion.copy(camera.quaternion);
        p.updateMatrixWorld();

        const U = combM.uniforms;
        U.tMain.value = readBuffer.depthTexture;
        U.tFar.value = farRT.depthTexture;
        U.tEarth.value = earthRT.depthTexture;
        U.hasFar.value = farOK ? 1 : 0;
        U.hasEarth.value = earthOK ? 1 : 0;
        U.cN.value = camera.near;
        U.cF.value = camera.far;
        U.pN.value = p.near;
        U.pF.value = p.far;
        r.setRenderTarget(combRT);
        fsq.render(r);
        farOK = earthOK = false;
        this.ep.render(r, readBuffer, writeBuffer, dt, false);
      }
    }

    st.preload = () => {
      if (st.off || st.loading || st.ready || st.failed || st._preloading) return;
      if (Q.shadow < 2048 && !(here?.api?.post?.on?.(false))) { st.progress = 1; st.off = true; return; }
      st._preloading = true;
      const go = () => st.load();
      if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 250 });
      else setTimeout(go, 50);
    };

    st.load = () => {
      if (st._promise) return st._promise;
      if (st.off) return Promise.resolve();
      st.loading = true;
      st._promise = (async () => {
        try {
          const [pp, atm, cl, geo] = await Promise.all([
            import("postprocessing"),
            import("@takram/three-atmosphere"),
            import("@takram/three-clouds"),
            import("@takram/three-geospatial"),
          ]);
          st.progress = 0.25;
          const origin = new geo.Geodetic(geo.radians(8.0), geo.radians(46.6), 500).toECEF();
          st.frame.copy(geo.Ellipsoid.WGS84.getNorthUpEastFrame(origin));
          st.rot.extractRotation(st.frame);
          const fx = new cl.CloudsEffect(st.proxy);
          fx.worldToECEFMatrix.copy(st.frame);
          applyPreset(fx);
          fx.skipRendering = false;
          fx.coverage = 0.35;
          fx.localWeatherVelocity.set(0.0014, 0.00045);
          st.gain = new THREE.Uniform(10);
          st.amb = new THREE.Uniform(new THREE.Color(0, 0, 0));
          fx.uniforms.set("cloudsGain", st.gain);
          fx.uniforms.set("cloudsAmb", st.amb);
          fx.setFragmentShader(fx.getFragmentShader()
            .replace("uniform sampler2D cloudsBuffer;", "uniform sampler2D cloudsBuffer;\nuniform float cloudsGain;\nuniform vec3 cloudsAmb;")
            .replace("+ clouds.rgb;", "+ clouds.rgb * cloudsGain + cloudsAmb * clouds.a;"));

          const tex2D = (t) => { t.minFilter = THREE.LinearMipMapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
          const tex3D = (t) => { t.format = THREE.RedFormat; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
          const load2D = (url) => new Promise((resolve, reject) => {
            if (typeof createImageBitmap === "function") {
              const bl = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", colorSpaceConversion: "none" });
              bl.load(url, (bmp) => {
                const t = new THREE.Texture(bmp);
                t.flipY = false;
                resolve(tex2D(t));
              }, undefined, () => {
                new THREE.TextureLoader().load(url, (t) => resolve(tex2D(t)), undefined, reject);
              });
            } else {
              new THREE.TextureLoader().load(url, (t) => resolve(tex2D(t)), undefined, reject);
            }
          });
          const loadData3D = (url, size) => new Promise((resolve, reject) => {
            new geo.DataTextureLoader(THREE.Data3DTexture, geo.parseUint8Array, { width: size, height: size, depth: size })
              .load(url, (t) => resolve(tex3D(t)), undefined, reject);
          });
          const loadSTBN = () => new Promise((resolve, reject) => {
            new geo.STBNLoader().load(geo.DEFAULT_STBN_URL, resolve, undefined, reject);
          });
          const loadAtm = () => new Promise((resolve, reject) => {
            const t = new atm.PrecomputedTexturesLoader().setType(renderer).load(
              atm.DEFAULT_PRECOMPUTED_TEXTURES_URL,
              (d) => resolve(d || t),
              undefined,
              reject,
            );
          });

          // Await ALL 6 textures/tables before EffectPass initialization so Takram compiles one
          // deterministic shader permutation during loading and never recompiles mid-flight.
          const S1 = cl.CLOUD_SHAPE_TEXTURE_SIZE, S2 = cl.CLOUD_SHAPE_DETAIL_TEXTURE_SIZE;
          let done = 0;
          const step = (p) => p.then((v) => { done++; st.progress = 0.25 + 0.50 * (done / 6); return v; });
          const [localWeather, turbulence, shape, shapeDetail, stbn, atmTex] = await Promise.all([
            step(load2D(cl.DEFAULT_LOCAL_WEATHER_URL)),
            step(load2D(cl.DEFAULT_TURBULENCE_URL)),
            step(loadData3D(cl.DEFAULT_SHAPE_URL, S1)),
            step(loadData3D(cl.DEFAULT_SHAPE_DETAIL_URL, S2)),
            step(loadSTBN()),
            step(loadAtm()),
          ]);
          fx.localWeatherTexture = localWeather;
          fx.turbulenceTexture = turbulence;
          fx.shapeTexture = shape;
          fx.shapeDetailTexture = shapeDetail;
          fx.stbnTexture = stbn;
          Object.assign(fx, atmTex);

          // Pre-upload all cloud & atmosphere textures (yielding between big uploads)
          const nextRaf = () => new Promise((r) => requestAnimationFrame(r));
          const allTex = [localWeather, turbulence, shape, shapeDetail, stbn, ...Object.values(atmTex || {})]
            .filter((t) => t && t.isTexture);
          for (const t of allTex) {
            try { renderer.initTexture(t); } catch {}
            await nextRaf();
          }
          st.progress = 0.85;

          const ep = new pp.EffectPass(st.proxy, fx);
          ep.initialize(renderer, false, THREE.HalfFloatType);

          // Pre-allocate depth RTs and warm up combM + Takram's internal passes offscreen now
          const prevRT = renderer.getRenderTarget();
          const prevAutoClear = renderer.autoClear;
          try {
            const rb = post?.composer?.readBuffer;
            const rw = rb ? rb.width : 64, rh = rb ? rb.height : 64;
            combRT?.dispose(); farRT?.dispose(); earthRT?.dispose();
            combRT = depthRT(rw, rh, THREE.FloatType, THREE.DepthFormat);
            farRT = depthRT(rw, rh, (renderer.capabilities.reversedDepthBuffer ? THREE.FloatType : THREE.UnsignedInt248Type), THREE.DepthStencilFormat);
            earthRT = depthRT(rw, rh, (renderer.capabilities.reversedDepthBuffer ? THREE.FloatType : THREE.UnsignedInt248Type), THREE.DepthStencilFormat);
            renderer.setRenderTarget(farRT);
            renderer.setRenderTarget(earthRT);
            renderer.setRenderTarget(combRT);
            farOK = earthOK = false;

            const seen = new WeakSet(), matSet = new Set([combM]);
            const collectMats = (obj, d = 0) => {
              if (!obj || typeof obj !== "object" || d > 4 || seen.has(obj)) return;
              seen.add(obj);
              if (obj.isMaterial) { matSet.add(obj); return; }
              if (obj.isTexture || obj.isBufferGeometry || obj.isWebGLRenderer || obj.isCamera) return;
              for (const k of Object.keys(obj)) {
                const v = obj[k];
                if (v && typeof v === "object") collectMats(v, d + 1);
              }
            };
            collectMats(ep);
            collectMats(fx);

            const tmpA = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType });
            const tmpB = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType });
            const dg = new THREE.PlaneGeometry(2, 2);
            const ps = [];
            for (const m of matSet) {
              const mesh = new THREE.Mesh(dg, m);
              mesh.frustumCulled = false;
              renderer.setRenderTarget(m === combM ? combRT : tmpB);
              ps.push(renderer.compileAsync(mesh, st.proxy).catch(() => {}));
            }
            renderer.setRenderTarget(prevRT);
            if (ps.length) await Promise.all(ps);
            dg.dispose();

            // One tiny 64x64 warm-up render compiles any remaining lazy sub-passes inside CloudsEffect
            const savedSun = fx.sunDirection.clone();
            if (fx.sunDirection.lengthSq() < 1e-4) fx.sunDirection.set(0.3, 0.8, 0.5).normalize();
            st.proxy.position.set(camera.position.x, camera.position.y + altOffset, camera.position.z);
            st.proxy.quaternion.copy(camera.quaternion);
            st.proxy.aspect = camera.aspect || 1;
            st.proxy.fov = camera.fov || 62;
            st.proxy.updateProjectionMatrix();
            st.proxy.updateMatrixWorld();
            const warmDepth = depthRT(64, 64, THREE.FloatType, THREE.DepthFormat);
            renderer.setRenderTarget(warmDepth);
            renderer.clearDepth();
            ep.setSize(64, 64);
            ep.setDepthTexture(warmDepth.depthTexture);
            await nextRaf();
            ep.render(renderer, tmpA, tmpB, 0.016, false);
            fx.sunDirection.copy(savedSun);
            ep.setSize(rw, rh);
            ep.setDepthTexture(combRT.depthTexture);
            tmpA.dispose();
            tmpB.dispose();
            warmDepth.dispose();
          } catch (we) {
            console.warn("Clouds warm-up:", we && we.message);
          } finally {
            renderer.setRenderTarget(prevRT);
            renderer.autoClear = prevAutoClear;
          }

          st.effect = fx;
          st.ep = ep;
          st.pass = new PPPass(ep);
          st.pass.enabled = st.fade > 0.002;
          st.progress = 1;
          st.priming = 3;
          st.ready = true;
        } catch (e) {
          st.failed = true;
          st.progress = 1;
          console.warn("Clouds unavailable:", e && e.message);
        }
      })();
      return st._promise;
    };
    return st;
  })();
