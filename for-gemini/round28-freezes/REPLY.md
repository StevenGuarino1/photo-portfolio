Gemini round 28 reply (edits only; 13-warmup.js written to gallery-3d/src directly).

FILE: 10-core.js
<<<<<<< SEARCH
  const texLoader = new THREE.TextureLoader();
  const texCache = new Map();
  function photoTexture(stem, reg) {
    let e = texCache.get(stem);
    if (!e) {
      reg.pending++;
      const tex = texLoader.load(`img/${stem}.jpg`, () => { reg.pending--; e.ready = true; }, undefined, () => { reg.pending--; });
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(Q.aniso, MAX_ANISO);
      shared(tex);
      e = { tex, refs: new Set(), ready: false };
      texCache.set(stem, e);
    }
    e.refs.add(reg.id);
    return e.tex;
  }
  function releaseTexture(stem, id) {
    const e = texCache.get(stem);
    if (!e) return;
    e.refs.delete(id);
    if (!e.refs.size) { e.tex.dispose(); texCache.delete(stem); }
  }
=======
  const texLoader = new THREE.TextureLoader();
  const bitmapLoader = typeof createImageBitmap === "function" ? new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY" }) : null;
  const texCache = new Map();
  function photoTexture(stem, reg) {
    let e = texCache.get(stem);
    if (!e) {
      reg.pending++;
      const url = `img/${stem}.jpg`;
      let tex;
      if (bitmapLoader) {
        tex = new THREE.Texture();
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(Q.aniso, MAX_ANISO);
        shared(tex);
        e = { tex, refs: new Set(), ready: false, disposed: false };
        const fallback = () => {
          if (e.disposed) { reg.pending--; return; }
          texLoader.load(url, (lt) => {
            if (e.disposed) { lt.dispose(); reg.pending--; return; }
            tex.image = lt.image; tex.flipY = true; tex.needsUpdate = true;
            renderer.initTexture(tex);
            reg.pending--; e.ready = true;
          }, undefined, () => { reg.pending--; });
        };
        bitmapLoader.load(url, (bmp) => {
          if (e.disposed) { bmp.close?.(); reg.pending--; return; }
          tex.image = bmp; tex.flipY = false; tex.needsUpdate = true;
          renderer.initTexture(tex);
          reg.pending--; e.ready = true;
        }, undefined, fallback);
      } else {
        tex = texLoader.load(url, () => { renderer.initTexture(tex); reg.pending--; e.ready = true; }, undefined, () => { reg.pending--; });
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(Q.aniso, MAX_ANISO);
        shared(tex);
        e = { tex, refs: new Set(), ready: false, disposed: false };
      }
      texCache.set(stem, e);
    }
    e.refs.add(reg.id);
    return e.tex;
  }
  function releaseTexture(stem, id) {
    const e = texCache.get(stem);
    if (!e) return;
    e.refs.delete(id);
    if (!e.refs.size) {
      e.disposed = true;
      if (e.tex.image?.close) e.tex.image.close();
      e.tex.dispose();
      texCache.delete(stem);
    }
  }
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
    if (!reg.loaded) {
      showLoading(reg.def.name);
      await new Promise((r) => setTimeout(r, 30));
      buildRegion(reg);
    }
=======
    if (!reg.loaded) {
      showLoading(reg.def.name);
      await new Promise((r) => setTimeout(r, 30));
      buildRegion(reg);
      await WARMUP.warmRegionAsync(reg);
    }
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  let roomProg = 0; // share of the wanted rooms that are built (the start screen's progress bar)
  function manageRooms(now) {
    if (roomsOnHold || now - lastLoadCheck < 400) return;
    lastLoadCheck = now;
    const want = [];
    if (here && here !== regions.lobby) want.push(here.id);
    const cor = corridorInfo();
    if (cor?.room && regions[cor.room]) want.push(cor.room);
    if (here === regions.lobby) {
=======
  let roomProg = 0; // share of the wanted rooms that are built (the start screen's progress bar)
  function nearLobby() {
    return Math.abs(me.y) < 35 && Math.hypot(me.x, me.z - (LOBBY.length || 50) * 0.5) < 120;
  }
  function manageRooms(now) {
    if (roomsOnHold || now - lastLoadCheck < 400) return;
    lastLoadCheck = now;
    const want = [];
    if (here && here !== regions.lobby) want.push(here.id);
    const cor = corridorInfo();
    if (cor?.room && regions[cor.room]) want.push(cor.room);
    if (here === regions.lobby && nearLobby()) {
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
      setTimeout(() => { if (!reg.loaded) buildRegion(reg); }, 30);
      return;
    }
=======
      setTimeout(() => { if (!reg.loaded) { buildRegion(reg); WARMUP.warmRegionAsync(reg); } }, 30);
      return;
    }
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
    // Progress bar: rooms built (half), the city's kit (30%), steady frames (20%); it never goes back.
    const bar = $("loadbar"), fill = bar.firstElementChild;
    let last = 0, good = 0, shown = 0;
    (function warm(now) {
      const kit = regions.lobby?.api?.city?.kit;
      if (last) {
        const dt = now - last;
        win.push(dt); if (win.length > 90) win.shift();
        const med = [...win].sort((a, b) => a - b)[win.length >> 1];
        const kitOk = kit?.settled ?? true;
        good = dt < Math.max(25, med * 1.5) && loadingEl.hidden && kitOk && !document.hidden ? good + 1 : 0;
      }
      last = now;
      shown = Math.max(shown, 0.5 * roomProg + 0.3 * (kit ? kit.progress : regions.lobby?.loaded ? 1 : 0) + 0.2 * Math.min(1, good / 45));
      fill.style.width = `${(shown * 100).toFixed(1)}%`;
      if ((good >= 45 && now - t0 > 1500) || now - t0 > 40000) {
        btn.disabled = false; btn.textContent = label;
        fill.style.width = "100%"; setTimeout(() => bar.classList.add("is-done"), 350);
        return;
      }
      requestAnimationFrame(warm);
    })(performance.now());
  }
=======
    // Progress bar: rooms (20%), scene shaders/textures (30%), kit (25%), clouds (15%), steady frames (10%).
    const bar = $("loadbar"), fill = bar.firstElementChild;
    let last = 0, good = 0, shown = 0;
    function warm(now) {
      if (titleEl.hidden) return;
      const kit = regions.lobby?.api?.city?.kit;
      const warmOk = WARMUP.settled;
      const kitOk = kit?.settled ?? true;
      const cloudsOk = CLOUDS.settled || (now - t0 > 15000);
      if (last) {
        const dt = now - last;
        win.push(dt); if (win.length > 90) win.shift();
        const med = [...win].sort((a, b) => a - b)[win.length >> 1];
        good = dt < Math.max(25, med * 1.5) && loadingEl.hidden && warmOk && kitOk && cloudsOk && !document.hidden ? good + 1 : 0;
      }
      last = now;
      const status = !warmOk && WARMUP.stage ? WARMUP.stage : !cloudsOk ? "Loading clouds" : "Getting ready";
      if (btn.textContent !== status) btn.textContent = status;
      shown = Math.max(
        shown,
        0.20 * roomProg
          + 0.30 * WARMUP.progress
          + 0.25 * (kit ? kit.progress : regions.lobby?.loaded ? 1 : 0)
          + 0.15 * CLOUDS.progress
          + 0.10 * Math.min(1, good / 30),
      );
      fill.style.width = `${(shown * 100).toFixed(1)}%`;
      if ((good >= 30 && now - t0 > 1200) || now - t0 > 40000) {
        btn.disabled = false; btn.textContent = label;
        fill.style.width = "100%"; setTimeout(() => bar.classList.add("is-done"), 350);
        return;
      }
      requestAnimationFrame(warm);
    }
    requestAnimationFrame(warm);
  }
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
    for (const reg of Object.values(regions)) if (reg.loaded) { unloadRegion(reg); buildRegion(reg); }
    enter(keep, { quiet: true });
  }
=======
    for (const reg of Object.values(regions)) if (reg.loaded) { unloadRegion(reg); buildRegion(reg); }
    enter(keep, { quiet: true });
    if (keep) WARMUP.warmRegionAsync(keep);
  }
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  function frame() {
    const raw = clock.getDelta();
=======
  function frame() {
    if (PERF_ON) PERF.before();
    const raw = clock.getDelta();
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
    lastWork = performance.now() - now;
    updateFpsHud(raw * 1000, now);
  }
=======
    lastWork = performance.now() - now;
    updateFpsHud(raw * 1000, now);
    if (PERF_ON) PERF.after(raw * 1000, lastWork, now);
  }
>>>>>>> REPLACE

FILE: 11-clouds.js
<<<<<<< SEARCH
      off: /[?&]clouds=0/.test(location.search), fade: 1,
    };
=======
      off: /[?&]clouds=0/.test(location.search), fade: 1,
      progress: 0, _promise: null, _preloading: false,
      get settled() { return st.off || st.ready || st.failed; },
    };
    if (st.off) st.progress = 1;
>>>>>>> REPLACE

FILE: 11-clouds.js
<<<<<<< SEARCH
    st.load = async () => {
      if (st.loading || st.off) return;
      st.loading = true;
      try {
        const [pp, atm, cl, geo] = await Promise.all([
          import("postprocessing"),
          import("@takram/three-atmosphere"),
          import("@takram/three-clouds"),
          import("@takram/three-geospatial"),
        ]);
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
        new THREE.TextureLoader().load(cl.DEFAULT_LOCAL_WEATHER_URL, (t) => { fx.localWeatherTexture = tex2D(t); });
        new THREE.TextureLoader().load(cl.DEFAULT_TURBULENCE_URL, (t) => { fx.turbulenceTexture = tex2D(t); });
        const S1 = cl.CLOUD_SHAPE_TEXTURE_SIZE, S2 = cl.CLOUD_SHAPE_DETAIL_TEXTURE_SIZE;
        new geo.DataTextureLoader(THREE.Data3DTexture, geo.parseUint8Array, { width: S1, height: S1, depth: S1 }).load(cl.DEFAULT_SHAPE_URL, (t) => { fx.shapeTexture = tex3D(t); });
        new geo.DataTextureLoader(THREE.Data3DTexture, geo.parseUint8Array, { width: S2, height: S2, depth: S2 }).load(cl.DEFAULT_SHAPE_DETAIL_URL, (t) => { fx.shapeDetailTexture = tex3D(t); });
        new geo.STBNLoader().load(geo.DEFAULT_STBN_URL, (t) => { fx.stbnTexture = t; });
        await new Promise((ok, fail) => {
          const t = new atm.PrecomputedTexturesLoader().setType(renderer).load(atm.DEFAULT_PRECOMPUTED_TEXTURES_URL, (d) => { Object.assign(fx, d); ok(); }, undefined, fail);
          Object.assign(fx, t);
        });
        const ep = new pp.EffectPass(st.proxy, fx);
        ep.initialize(renderer, false, THREE.HalfFloatType);
        st.effect = fx;
        st.ep = ep;
        st.pass = new PPPass(ep);
        st.pass.enabled = st.fade > 0.002;
        st.ready = true;
      } catch (e) {
        st.failed = true;
        console.warn("Clouds unavailable:", e && e.message);
      }
    };
=======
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
            farRT = depthRT(rw, rh, THREE.UnsignedInt248Type, THREE.DepthStencilFormat);
            earthRT = depthRT(rw, rh, THREE.UnsignedInt248Type, THREE.DepthStencilFormat);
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
          st.ready = true;
        } catch (e) {
          st.failed = true;
          st.progress = 1;
          console.warn("Clouds unavailable:", e && e.message);
        }
      })();
      return st._promise;
    };
>>>>>>> REPLACE

FILE: 33k-kithouses.js
<<<<<<< SEARCH
      // Warm up now, not when you first walk in: upload every texture, compile every shader.
      try {
        const sc = new THREE.Scene();
        for (const list of pieces.values()) for (const p of list) sc.add(new THREE.Mesh(p.geo, p.mat));
        for (const m of mats.values()) for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap"]) if (m[k]) renderer.initTexture(m[k]);
        await renderer.compileAsync(sc, camera);
      } catch (e) { console.warn("kit houses: warm-up", e); }
=======
      // Warm up now as InstancedMesh (receiveShadow = true) against regions.lobby.scene and the active RT.
      try {
        const reg = typeof regions !== "undefined" ? regions.lobby : null;
        const targetScene = reg?.scene || null;
        const texSet = new Set();
        for (const m of mats.values()) {
          if (reg && typeof WARMUP !== "undefined") WARMUP.syncMaterial(reg, m);
          for (const v of Object.values(m)) if (v?.isTexture) texSet.add(v);
        }
        let t0 = performance.now();
        for (const t of texSet) {
          renderer.initTexture(t);
          t.userData._warmUploaded = true;
          if (performance.now() - t0 > 4) {
            await new Promise((r) => requestAnimationFrame(r));
            t0 = performance.now();
          }
        }
        const warmGroup = new THREE.Group();
        const seenKey = new Set(), dummies = [], idM = new THREE.Matrix4();
        for (const list of pieces.values()) {
          for (const p of list) {
            const a = p.geo?.attributes;
            const k = `${p.mat.id}|${a?.normal ? 1 : 0}|${a?.uv ? 1 : 0}|${a?.uv1 ? 1 : 0}|${a?.color ? 1 : 0}|${a?.tangent ? 1 : 0}`;
            if (seenKey.has(k)) continue;
            seenKey.add(k);
            const im = new THREE.InstancedMesh(p.geo, p.mat, 1);
            im.setMatrixAt(0, idM);
            im.receiveShadow = true;
            im.frustumCulled = false;
            warmGroup.add(im);
            dummies.push(im);
          }
        }
        if (targetScene && typeof WARMUP !== "undefined") await WARMUP.compileObject(warmGroup, targetScene);
        else { const sc = new THREE.Scene(); sc.add(warmGroup); await renderer.compileAsync(sc, camera); }
        for (const im of dummies) im.dispose();
      } catch (e) { console.warn("kit houses: warm-up", e); }
>>>>>>> REPLACE

FILE: 99-boot.js
<<<<<<< SEARCH
    me.y = lob.api.floor ? lob.api.floor(l.x, l.z, sp.y ?? 0) : 0;
    syncMenu();
    renderer.setAnimationLoop(frame);
=======
    me.y = lob.api.floor ? lob.api.floor(l.x, l.z, sp.y ?? 0) : 0;
    placeCamera(0);
    syncMenu();
    WARMUP.start(regions.lobby);
    CLOUDS.preload();
    renderer.setAnimationLoop(frame);
>>>>>>> REPLACE
