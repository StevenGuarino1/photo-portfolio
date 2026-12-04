  // ---------- Volumetric clouds (Takram three-clouds) ----------
  // (2026-12-03, Steven: "Do the clouds".) Real cloud layers, raymarched,
  // lit by the sun through a precomputed atmosphere, casting their own
  // shadows and light shafts: Takram's three-clouds, the same as the test
  // page crowd-lab/clouds/. It is an effect for the "postprocessing"
  // library, so it runs here inside our own chain (10-core.js postFor)
  // through PPPass, which hands it the frame and its depth.
  //
  // The gallery is pinned to a spot on the globe (an alpine valley, 46.6 N
  // 8.0 E), x north, y up, z east, its deck at 500 m: the default layers
  // (about 750 m to 2.2 km, and thin cirrus at 7.5 km) sit above the hall,
  // wrap the peaks and lie well below the sky city (~4.5 km).
  //
  // Loaded on demand from esm.sh (see the import map in build.py), only on
  // the high tier; if anything fails to load the gallery just has its old
  // painted cloud sheet. ?clouds=0 turns them off.
  //
  // Depth: the far layer (the horizon ranges, 30-lobby.js farLayer) is
  // drawn first, shrunk 16x toward you, then the depth is wiped so nearer
  // things paint over it. For the clouds that wiped depth would read
  // "nothing there": clouds behind a range would paint over it. So just
  // before the wipe (grabFar, from the lobby's depth clearer) the far
  // layer's depth is copied aside, and before the clouds run (PPPass) the
  // two are joined into one depth at true distances, for a stand-in
  // camera reaching 100 km (float depth keeps that precise).
  // How bright the clouds' light is against our sky (tuned by eye).
  const CLOUDS_GAIN = 10;
  const CLOUDS = (() => {
    const st = { ready: false, failed: false, loading: false, pass: null, effect: null, ep: null, frame: new THREE.Matrix4(), rot: new THREE.Matrix4(), off: /[?&]clouds=0/.test(location.search) };
    const sunE = new THREE.Vector3();
    const FAR_K = 16, PROXY_FAR = 100000;
    st.proxy = new THREE.PerspectiveCamera(62, 1, 0.05, PROXY_FAR);
    st.grabTarget = null; // set by DrawPass while it draws into the chain's buffer
    let farRT = null, farOK = false, combRT = null;
    const combM = new THREE.ShaderMaterial({
      uniforms: { tMain: { value: null }, tFar: { value: null }, hasFar: { value: 0 }, cN: { value: 0.05 }, cF: { value: 9000 }, pF: { value: PROXY_FAR }, k: { value: FAR_K } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        #include <packing>
        uniform sampler2D tMain, tFar;
        uniform float hasFar, cN, cF, pF, k;
        varying vec2 vUv;
        void main() {
          float dm = texture2D(tMain, vUv).r;
          float z;
          if (dm < 1.0) z = perspectiveDepthToViewZ(dm, cN, cF);
          else {
            float df = hasFar > 0.5 ? texture2D(tFar, vUv).r : 1.0;
            if (df >= 1.0) { gl_FragDepth = 1.0; return; }
            z = perspectiveDepthToViewZ(df, cN, cF) * k;
          }
          gl_FragDepth = clamp(viewZToPerspectiveDepth(z, cN, pF), 0.0, 1.0);
        }`,
      depthFunc: THREE.AlwaysDepth,
      depthWrite: true,
      colorWrite: false,
    });
    const fsq = new FullScreenQuad(combM);
    // a target for depth only, sized like the chain's buffer
    const depthRT = (w, h, type, format) => {
      const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: format === THREE.DepthStencilFormat });
      t.depthTexture = new THREE.DepthTexture(w, h, type);
      t.depthTexture.format = format;
      return t;
    };
    // Called by the lobby's depth clearer just before the wipe.
    st.grabFar = (r) => {
      const src = r.getRenderTarget();
      if (!st.ready || !farRT || !src || src !== st.grabTarget || src.width !== farRT.width || src.height !== farRT.height) return;
      const gl = r.getContext(), ps = r.properties.get(src), pd = r.properties.get(farRT);
      const from = ps.__webglMultisampledFramebuffer || ps.__webglFramebuffer, to = pd.__webglFramebuffer;
      if (!from || !to) return;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
      gl.blitFramebuffer(0, 0, src.width, src.height, 0, 0, src.width, src.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, from);
      farOK = true;
    };
    st.setDepth = () => {};
    // the sun (or, below the horizon, where it is) in the gallery's frame
    st.setSun = (dir) => {
      if (!st.effect) return;
      st.effect.sunDirection.copy(sunE.copy(dir).applyMatrix4(st.rot).normalize());
    };
    // Our scene isn't in physical units: the clouds' light is scaled to
    // sit with our sky (gain), and their cover follows the weather.
    // amb: a little sky glow on the clouds after dark (their own lighting
    // is the sun's and goes black at night, which read as holes in the stars)
    st.tune = (coverage, gain, amb) => {
      if (!st.effect) return;
      st.effect.coverage = coverage;
      st.gain.value = gain;
      if (amb) st.amb.value.copy(amb);
    };
    // The postprocessing library's EffectPass, run as one of three.js's
    // passes: the same job, the buffers handed over the other way round.
    class PPPass extends Pass {
      constructor(ep) { super(); this.ep = ep; this.needsSwap = true; }
      setSize(w, h) { this.ep.setSize(w, h); }
      render(r, writeBuffer, readBuffer, dt) {
        const w = readBuffer.width, h = readBuffer.height;
        if (!combRT || combRT.width !== w || combRT.height !== h) {
          combRT?.dispose();
          farRT?.dispose();
          combRT = depthRT(w, h, THREE.FloatType, THREE.DepthFormat);
          farRT = depthRT(w, h, THREE.UnsignedInt248Type, THREE.DepthStencilFormat);
          r.setRenderTarget(farRT); // (makes its framebuffer, for grabFar)
          farOK = false;
          this.ep.setDepthTexture(combRT.depthTexture);
        }
        // the stand-in camera: ours, reaching further
        const p = st.proxy;
        if (p.fov !== camera.fov || p.aspect !== camera.aspect || p.near !== camera.near) {
          Object.assign(p, { fov: camera.fov, aspect: camera.aspect, near: camera.near });
          p.updateProjectionMatrix();
        }
        p.position.copy(camera.position);
        p.quaternion.copy(camera.quaternion);
        p.updateMatrixWorld();
        const U = combM.uniforms;
        U.tMain.value = readBuffer.depthTexture;
        U.tFar.value = farRT.depthTexture;
        U.hasFar.value = farOK ? 1 : 0;
        U.cN.value = camera.near;
        U.cF.value = camera.far;
        r.setRenderTarget(combRT);
        fsq.render(r);
        farOK = false;
        this.ep.render(r, readBuffer, writeBuffer, dt, false);
      }
    }
    st.load = async () => {
      if (st.loading || st.off) return;
      st.loading = true;
      try {
        const [pp, atm, cl, geo] = await Promise.all([import("postprocessing"), import("@takram/three-atmosphere"), import("@takram/three-clouds"), import("@takram/three-geospatial")]);
        const origin = new geo.Geodetic(geo.radians(8.0), geo.radians(46.6), 500).toECEF();
        st.frame.copy(geo.Ellipsoid.WGS84.getNorthUpEastFrame(origin));
        st.rot.extractRotation(st.frame);
        const fx = new cl.CloudsEffect(st.proxy);
        fx.worldToECEFMatrix.copy(st.frame);
        fx.qualityPreset = "medium";
        fx.skipRendering = false; // (it only skips when Takram's own sky composites it; ours doesn't)
        fx.coverage = 0.35;
        fx.localWeatherVelocity.set(0.0008, 0);
        // the light scale (see tune): patched into the composite
        st.gain = new THREE.Uniform(10);
        st.amb = new THREE.Uniform(new THREE.Color(0, 0, 0));
        fx.uniforms.set("cloudsGain", st.gain);
        fx.uniforms.set("cloudsAmb", st.amb);
        fx.setFragmentShader(fx.getFragmentShader()
          .replace("uniform sampler2D cloudsBuffer;", "uniform sampler2D cloudsBuffer;\nuniform float cloudsGain;\nuniform vec3 cloudsAmb;")
          .replace("+ clouds.rgb;", "+ clouds.rgb * cloudsGain + cloudsAmb * clouds.a;"));
        // its building blocks, as in Takram's vanilla example
        const tex2D = (t) => { t.minFilter = THREE.LinearMipMapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
        const tex3D = (t) => { t.format = THREE.RedFormat; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
        new THREE.TextureLoader().load(cl.DEFAULT_LOCAL_WEATHER_URL, (t) => { fx.localWeatherTexture = tex2D(t); });
        new THREE.TextureLoader().load(cl.DEFAULT_TURBULENCE_URL, (t) => { fx.turbulenceTexture = tex2D(t); });
        const S1 = cl.CLOUD_SHAPE_TEXTURE_SIZE, S2 = cl.CLOUD_SHAPE_DETAIL_TEXTURE_SIZE;
        new geo.DataTextureLoader(THREE.Data3DTexture, geo.parseUint8Array, { width: S1, height: S1, depth: S1 }).load(cl.DEFAULT_SHAPE_URL, (t) => { fx.shapeTexture = tex3D(t); });
        new geo.DataTextureLoader(THREE.Data3DTexture, geo.parseUint8Array, { width: S2, height: S2, depth: S2 }).load(cl.DEFAULT_SHAPE_DETAIL_URL, (t) => { fx.shapeDetailTexture = tex3D(t); });
        new geo.STBNLoader().load(geo.DEFAULT_STBN_URL, (t) => { fx.stbnTexture = t; });
        // The atmosphere's tables, ready-made (Takram's own; working them
        // out here froze the frame for seconds the first time):
        await new Promise((ok, fail) => {
          const t = new atm.PrecomputedTexturesLoader().setType(renderer).load(atm.DEFAULT_PRECOMPUTED_TEXTURES_URL, (d) => { Object.assign(fx, d); ok(); }, undefined, fail);
          Object.assign(fx, t);
        });
        const ep = new pp.EffectPass(st.proxy, fx);
        ep.initialize(renderer, false, THREE.HalfFloatType);
        st.effect = fx;
        st.ep = ep;
        st.pass = new PPPass(ep);
        st.ready = true;
      } catch (e) {
        st.failed = true;
        console.warn("Clouds unavailable:", e && e.message);
      }
    };
    return st;
  })();
