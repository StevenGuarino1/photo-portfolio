  // ---------- Freeze Logger (?perf=1) & Shader/Texture Warm-up ----------
  // (Gemini round 28.) PERF: off unless ?perf=1; then logs every frame > 50 ms with
  // program/geometry/texture deltas and shows the worst frame of the last 10 s.
  // WARMUP: uploads every scene texture and compiles every material (hidden and far
  // ones too) against the active render target, in small per-frame chunks.
  const PERF_ON = /[?&]perf=1(?:&|$)/.test(location.search);

  const PERF = PERF_ON ? (() => {
    const win = [], events = [], t0 = performance.now();
    let prevProg = 0, prevGeo = 0, prevTex = 0, lastHud = 0;
    let freezes50 = 0, freezes100 = 0, maxPlayMs = 0, lastSpike = null, init = false;

    const hud = document.createElement("div");
    hud.id = "perfHud";
    hud.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:9999;pointer-events:none;"
      + "background:rgba(10,12,16,0.82);color:#e8edf2;font:12px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;"
      + "padding:6px 10px;border-radius:6px;border:1px solid rgba(74,222,128,0.45);white-space:pre;";
    hud.textContent = "PERF (?perf=1) · INIT";
    document.body.appendChild(hud);

    const snap = () => ({
      prog: renderer.info.programs ? renderer.info.programs.length : 0,
      geo: renderer.info.memory.geometries,
      tex: renderer.info.memory.textures,
    });
    const fmtD = (n) => (n >= 0 ? `+${n}` : `${n}`);

    function before() {
      if (!init) {
        const s = snap();
        prevProg = s.prog; prevGeo = s.geo; prevTex = s.tex;
        init = true;
      }
    }

    function after(frameMs, jsMs, now) {
      const s = snap();
      const dProg = s.prog - prevProg, dGeo = s.geo - prevGeo, dTex = s.tex - prevTex;
      prevProg = s.prog; prevGeo = s.geo; prevTex = s.tex;

      const isPlay = running && !menuOpen;
      if (isPlay && frameMs > maxPlayMs) maxPlayMs = frameMs;

      win.push({ t: now, ms: frameMs, jsMs });
      const cutoff = now - 10000;
      while (win.length && win[0].t < cutoff) win.shift();

      const isSpike = frameMs > 50;
      if (isSpike) {
        if (isPlay) { freezes50++; if (frameMs > 100) freezes100++; }
        const calls = renderer.info.render.calls, tris = renderer.info.render.triangles;
        const triStr = tris >= 1e6 ? `${(tris / 1e6).toFixed(2)}M` : `${(tris / 1e3).toFixed(0)}k`;
        const ev = {
          t: +((now - t0) / 1000).toFixed(2), phase: isPlay ? "play" : "title",
          ms: +frameMs.toFixed(1), jsMs: +jsMs.toFixed(1),
          prog: s.prog, dProg, geo: s.geo, dGeo, tex: s.tex, dTex, calls, tris,
        };
        events.push(ev);
        lastSpike = ev;
        console.warn(
          `[PERF FREEZE] ${ev.ms}ms (js ${ev.jsMs}ms) @ ${ev.t}s [${ev.phase}]`
          + ` | prog: ${s.prog} (${fmtD(dProg)}) | geo: ${s.geo} (${fmtD(dGeo)})`
          + ` | tex: ${s.tex} (${fmtD(dTex)}) | ${calls} dc, ${triStr} tri`
        );
      }

      if (isSpike || now - lastHud >= 250) {
        lastHud = now;
        let worst = win[0];
        for (let i = 1; i < win.length; i++) if (win[i].ms > worst.ms) worst = win[i];
        const wMs = worst ? worst.ms : 0, wJs = worst ? worst.jsMs : 0;
        hud.style.borderColor = wMs > 50 ? "rgba(248,113,113,0.85)" : wMs > 33 ? "rgba(251,191,36,0.75)" : "rgba(74,222,128,0.45)";
        let txt = `PERF (?perf=1) · ${isPlay ? "PLAY" : "TITLE"}\n10s worst: ${wMs.toFixed(1)}ms (js ${wJs.toFixed(1)}ms) · >50ms: ${freezes50}\nprog ${s.prog} · geo ${s.geo} · tex ${s.tex}`;
        if (lastSpike && (now - t0) / 1000 - lastSpike.t < 15) {
          txt += `\nlast >50ms: ${lastSpike.ms}ms (${fmtD(lastSpike.dProg)}p ${fmtD(lastSpike.dGeo)}g ${fmtD(lastSpike.dTex)}t)`;
        }
        hud.textContent = txt;
      }
    }

    const api = { before, after, get stats() { return { maxPlayMs, freezes50, freezes100, events }; } };
    window.__PERF__ = api;
    return api;
  })() : null;

  const WARMUP = (() => {
    const st = { settled: false, progress: 0, stage: "", _runId: 0 };
    const EMPTY_ARR = [];
    const nextRaf = () => new Promise((r) => requestAnimationFrame(r));

    function targetRTFor(reg) {
      if (reg?.api?.post?.on?.(false)) {
        const p = postFor();
        reg.api.post.tune?.(p);
        return p.composer.readBuffer;
      }
      return null;
    }

    function syncMaterial(reg, m) {
      if (!reg || !m || (m.colorWrite === false && m.stencilFunc === THREE.AlwaysStencilFunc)) return;
      const on = !!reg.through;
      const planes = reg === regions.lobby ? [lobbyClip] : reg.door ? [reg.door.clipInto] : null;
      m.stencilWrite = on;
      m.stencilRef = reg.ref;
      m.stencilFunc = THREE.EqualStencilFunc;
      if (!m.userData.noClip && m.clippingPlanes !== planes) m.clippingPlanes = planes;
    }

    function collectTextures(root, out) {
      const addTex = (v) => {
        if (!v) return;
        if (Array.isArray(v)) { for (const x of v) addTex(x); return; }
        if (!v.isTexture || v.userData._warmUploaded) return;
        if (v.isDataTexture || v.isData3DTexture || v.isCompressedTexture || v.isCanvasTexture || v.image) out.add(v);
      };
      if (root.environment) addTex(root.environment);
      if (root.background) addTex(root.background);
      root.traverse((o) => {
        if (!o.material) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m) continue;
          for (const v of Object.values(m)) if (v?.isTexture) addTex(v);
          if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value) addTex(u.value);
        }
      });
    }

    function shaderSig(o) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const mKey = ms.map((m) => (m ? m.id : 0)).join(",");
      const g = o.geometry, a = g?.attributes;
      return `${mKey}|${o.type}|${o.isInstancedMesh ? 1 : 0}|${o.isSkinnedMesh ? 1 : 0}|${o.receiveShadow ? 1 : 0}`
        + `|${a?.normal ? 1 : 0}|${a?.uv ? 1 : 0}|${a?.uv1 ? 1 : 0}|${a?.color ? 1 : 0}|${a?.tangent ? 1 : 0}`
        + `|${g?.morphAttributes?.position ? 1 : 0}|${o.instanceColor ? 1 : 0}`;
    }

    function submitCompile(obj, targetScene, targetRT) {
      const prevRT = renderer.getRenderTarget();
      const prevTM = renderer.toneMapping;
      const prevExp = renderer.toneMappingExposure;
      const savedVis = [], savedMatVis = [];
      obj.traverse((o) => {
        if (o.isLight) return;
        if (!o.visible) { savedVis.push(o); o.visible = true; }
        if (o.material) {
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            if (m && m.visible === false) { savedMatVis.push(m); m.visible = true; }
          }
        }
      });
      let p;
      try {
        toneFor(targetScene);
        renderer.setRenderTarget(targetRT);
        p = renderer.compileAsync(obj, camera, targetScene);
      } finally {
        for (const o of savedVis) o.visible = false;
        for (const m of savedMatVis) m.visible = false;
        renderer.setRenderTarget(prevRT);
        renderer.toneMapping = prevTM;
        renderer.toneMappingExposure = prevExp;
      }
      return p;
    }

    async function compileObject(obj, targetScene) {
      if (!obj || !targetScene) return;
      const reg = Object.values(regions).find((r) => r.scene === targetScene) || null;
      const targetRT = targetRTFor(reg);
      const texs = new Set();
      collectTextures(obj, texs);
      let t0 = performance.now();
      for (const tex of texs) {
        try { renderer.initTexture(tex); tex.userData._warmUploaded = true; } catch {}
        if (performance.now() - t0 > 4) { await nextRaf(); t0 = performance.now(); }
      }
      try { await submitCompile(obj, targetScene, targetRT); }
      catch (e) { console.warn("WARMUP compileObject:", e && e.message); }
    }

    async function warmRegion(reg, { trackMain = false, flip = null, only = null } = {}) {
      if (!reg?.loaded || !reg.scene) {
        if (trackMain) { st.progress = 1; st.settled = true; st.stage = ""; }
        return;
      }
      const runId = trackMain ? ++st._runId : 0;
      const alive = () => !trackMain || st._runId === runId;
      if (trackMain) { st.settled = false; st.progress = 0.02; st.stage = "Uploading textures"; }

      const scene = reg.scene;
      const targetRT = targetRTFor(reg);

      const texs = new Set();
      collectTextures(scene, texs);
      const objs = [], seenSig = new Set(), customDepths = [], seenDepth = new Set();
      scene.traverse((o) => {
        if (o.isLight || o.isCamera) return;
        if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
        if (!o.material || (!o.isSprite && !o.geometry)) return;
        if (only && !only(o)) return;
        const sig = shaderSig(o);
        if (!seenSig.has(sig)) { seenSig.add(sig); objs.push(o); }
        if (o.castShadow && o.customDepthMaterial && !seenDepth.has(o.customDepthMaterial.id)) {
          seenDepth.add(o.customDepthMaterial.id);
          customDepths.push({ o, mat: o.customDepthMaterial });
        }
      });

      // 1. Pre-upload textures in <= 4 ms per frame chunks
      const texArr = [...texs];
      let t0 = performance.now();
      for (let i = 0; i < texArr.length; i++) {
        if (!alive() || !reg.loaded) return;
        const tex = texArr[i];
        try { renderer.initTexture(tex); tex.userData._warmUploaded = true; } catch {}
        if (performance.now() - t0 > 4) {
          if (trackMain) st.progress = 0.02 + 0.23 * ((i + 1) / Math.max(1, texArr.length));
          await nextRaf();
          t0 = performance.now();
        }
      }
      if (!alive() || !reg.loaded) return;
      if (trackMain) { st.progress = 0.25; st.stage = "Compiling shaders"; }

      // 2. Warm up post chain output shader if active
      const inFlight = [];
      if (post?.out?.material) {
        const dg = new THREE.PlaneGeometry(2, 2);
        const dm = new THREE.Mesh(dg, post.out.material);
        const prevRT = renderer.getRenderTarget();
        try {
          renderer.setRenderTarget(null);
          inFlight.push(renderer.compileAsync(dm, camera).catch(() => {}).finally(() => dg.dispose()));
        } finally { renderer.setRenderTarget(prevRT); }
      }

      // 3. Submit compileAsync for every unique object (incl. hidden/far) in <= 5 ms chunks
      let submitted = 0;
      const total = objs.length + customDepths.length;
      t0 = performance.now();
      for (let i = 0; i < objs.length; i++) {
        if (!alive() || !reg.loaded) return;
        const o = objs[i];
        const savedChildren = o.children;
        o.children = EMPTY_ARR;
        // flip: those lights' visibility is swapped only for the (synchronous) compile call, so the other
        // light-count variant of each shader is built in the background and no frame ever sees the change
        if (flip) for (const l of flip) l.visible = !l.visible;
        try { inFlight.push(submitCompile(o, scene, targetRT).catch(() => {})); }
        catch {} finally { o.children = savedChildren; if (flip) for (const l of flip) l.visible = !l.visible; }
        submitted++;
        if (submitted % 8 === 0 || performance.now() - t0 > 5) {
          if (trackMain) st.progress = 0.25 + 0.55 * (submitted / Math.max(1, total));
          await nextRaf();
          t0 = performance.now();
        }
      }
      for (const { o, mat } of customDepths) {
        if (!alive() || !reg.loaded) return;
        const savedMat = o.material, savedChildren = o.children;
        o.material = mat; o.children = EMPTY_ARR;
        try { inFlight.push(submitCompile(o, scene, null).catch(() => {})); }
        catch {} finally { o.material = savedMat; o.children = savedChildren; }
      }

      // 4. Await all parallel compilations
      if (inFlight.length) {
        let done = 0;
        await Promise.all(inFlight.map((p) => p.then(() => {
          done++;
          if (trackMain && alive()) st.progress = 0.80 + 0.20 * (done / inFlight.length);
        })));
      }
      // 5. (12-09) First use of each built shader, a few per frame. compileAsync only waits for the link; three.js
      // still runs onFirstUse (shader/program info logs + uniform and attribute lookups, each a blocking trip to
      // the GPU process) the first time a program draws. The ground-light variants all draw for the first time on
      // the same frame at 5 km: that was the zone route's 42-55 ms frame. Cached after this, so drawing is free.
      // Only this region's own materials (every variant each has built): other programs, like the cloud effect's
      // stand-in compiles, may never draw at all, and one of those does not link (touching it logs a shader error).
      const progs = new Set();
      for (const o of [...objs, ...customDepths.map((c) => ({ material: c.mat }))])
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          if (m) for (const pr of renderer.properties.get(m).programs?.values() || []) progs.add(pr);
      t0 = performance.now();
      for (const pr of progs) {
        if (!alive() || !reg.loaded) break;
        if (pr.isReady && !pr.isReady()) continue; // still linking: don't block on it here
        try { pr.getUniforms(); pr.getAttributes(); } catch {}
        if (performance.now() - t0 > 3) { await nextRaf(); t0 = performance.now(); }
      }
      if (trackMain && alive()) { st.progress = 1; st.settled = true; st.stage = ""; }
    }

    return {
      get settled() { return st.settled; },
      get progress() { return st.progress; },
      get stage() { return st.stage; },
      syncMaterial,
      compileObject,
      start(reg) { return warmRegion(reg, { trackMain: true }); },
      warmRegionAsync(reg) { return warmRegion(reg, { trackMain: false }); },
      warmFlipped(reg, lights, only = null) { return warmRegion(reg, { trackMain: false, flip: lights, only }); },
    };
  })();
