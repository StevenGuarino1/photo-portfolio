FILE: 00-head.html
<<<<<<< SEARCH
  .fade { position: fixed; inset: 0; z-index: 15; background: #000; opacity: 0; pointer-events: none; transition: opacity 260ms ease; }
  .fade.is-on { opacity: 1; }
</style>
=======
  .fade { position: fixed; inset: 0; z-index: 15; background: #000; opacity: 0; pointer-events: none; transition: opacity 260ms ease; }
  .fade.is-on { opacity: 1; }

  /* ---------- Performance / FPS overlay ---------- */
  .fps-hud {
    position: fixed;
    right: max(14px, env(safe-area-inset-right, 0px));
    bottom: calc(12px + env(safe-area-inset-bottom, 0px));
    z-index: 12;
    padding: 6px 10px;
    border: 1px solid var(--panel-edge);
    border-radius: 8px;
    background: rgba(12, 13, 17, 0.72);
    color: var(--fg);
    font: 500 11px/1.45 ui-monospace, "Cascadia Mono", "SFMono-Regular", Consolas, monospace;
    font-variant-numeric: tabular-nums;
    white-space: pre;
    text-align: right;
    pointer-events: none;
    -webkit-backdrop-filter: blur(6px);
    backdrop-filter: blur(6px);
  }
  .fps-check {
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--accent);
    cursor: pointer;
  }
</style>
>>>>>>> REPLACE

FILE: 00-head.html
<<<<<<< SEARCH
    <section>
      <h3>Quality</h3>
      <div class="seg" id="qualitySeg">
        <button data-q="auto">Auto</button><button data-q="low">Low</button><button data-q="medium">Medium</button><button data-q="high">High</button><button data-q="ultra">Ultra</button>
      </div>
      <p class="small" id="qualityNote" style="margin:0;color:var(--faint);font-size:0.72rem"></p>
    </section>
=======
    <section>
      <h3>Quality</h3>
      <div class="seg" id="qualitySeg">
        <button data-q="auto">Auto</button><button data-q="low">Low</button><button data-q="medium">Medium</button><button data-q="high">High</button><button data-q="ultra">Ultra</button>
      </div>
      <p class="small" id="qualityNote" style="margin:0;color:var(--faint);font-size:0.72rem"></p>
      <div class="row"><label for="fpsToggle">Show FPS counter (<kbd>F3</kbd>)</label><input type="checkbox" id="fpsToggle" class="fps-check" checked></div>
    </section>
>>>>>>> REPLACE

FILE: 00-head.html
<<<<<<< SEARCH
        <dt><kbd>Y</kbd></dt><dd>Change the weather (in the building)</dd>
        <dt><kbd>Esc</kbd></dt><dd>This menu</dd>
=======
        <dt><kbd>Y</kbd></dt><dd>Change the weather (in the building)</dd>
        <dt><kbd>F3</kbd></dt><dd>Toggle FPS / performance overlay</dd>
        <dt><kbd>Esc</kbd></dt><dd>This menu</dd>
>>>>>>> REPLACE

FILE: 00-head.html
<<<<<<< SEARCH
<div class="fade" id="fade"></div>
=======
<div class="fade" id="fade"></div>
<div class="fps-hud" id="fpsHud" aria-live="off"></div>
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
  import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
  import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";
=======
  import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
  import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  const STORE_KEY = "steven-guarino-gallery";
  const settings = Object.assign(
    { quality: "auto", reduceMotion: false, volume: 0.8, muted: false, sensitivity: 1 },
    (() => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } })(),
  );
=======
  const STORE_KEY = "steven-guarino-gallery";
  const settings = Object.assign(
    { quality: "auto", reduceMotion: false, volume: 0.8, muted: false, sensitivity: 1, showFps: true },
    (() => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } })(),
  );
>>>>>>> REPLACE

<<<<<<< SEARCH
  const TOUCH = matchMedia("(pointer: coarse)").matches;
  function autoQuality() {
    const mem = navigator.deviceMemory || 8;
    const cores = navigator.hardwareConcurrency || 8;
    const small = Math.min(screen.width, screen.height) < 600;
    if (TOUCH) return small || mem < 6 || cores < 8 ? "low" : "medium";
    return mem <= 4 || cores <= 4 ? "medium" : "high";
  }
  // `keep` is about memory, not speed: rooms out of sight cost nothing to
  // draw, but every built room holds its textures, meshes and shadow maps.
  const TIERS = {
    low: { dpr: 1, shadow: 0, density: 0.35, keep: 2, aniso: 2 },
    medium: { dpr: 1.35, shadow: 1024, density: 0.65, keep: 4, aniso: 4 },
    high: { dpr: 2, shadow: 2048, density: 1, keep: 6, aniso: 8 },
    ultra: { dpr: 2, shadow: 4096, density: 1.5, keep: 10, aniso: 16, ultra: true },
  };
  const urlQ = new URLSearchParams(location.search).get("quality");
  if (urlQ && (urlQ === "auto" || TIERS[urlQ])) settings.quality = urlQ;
  let tierName = settings.quality === "auto" ? autoQuality() : TIERS[settings.quality] ? settings.quality : autoQuality();
  let Q = { ...TIERS[tierName] };
  const motion = () => (settings.reduceMotion ? 0.2 : 1);

  // ---------- Renderer and camera ----------

  const renderer = new THREE.WebGLRenderer({ antialias: tierName !== "low", stencil: true, powerPreference: "high-performance" });
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Shadow maps are redrawn when draw() says so: every frame for the room
  // you're in, now and then for rooms seen through a doorway.
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x0e0f12);
  document.body.prepend(renderer.domElement);
  const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
=======
  const TOUCH = matchMedia("(pointer: coarse)").matches;
  let gpuName = "";
  function autoQuality() {
    const mem = navigator.deviceMemory || 8;
    const cores = navigator.hardwareConcurrency || 8;
    const small = Math.min(screen.width, screen.height) < 600;
    if (TOUCH) return small || mem < 6 || cores < 8 ? "low" : "medium";
    // High-end discrete GPUs start straight on Ultra with dynamic resolution;
    // mid/unknown desktop GPUs start on High (and Auto can promote to Ultra).
    if (/RX\s*(6[89]\d0|7[89]\d0|90[789]\d)|RTX\s*(30[89]0|40[789]0|50[789]0)|Radeon\s+RX\s*90/i.test(gpuName)) return "ultra";
    if (/Intel|UHD|Iris|SwiftShader|llvmpipe|Apple\s+M1(?!\s*(Pro|Max|Ultra))/i.test(gpuName) && cores <= 8) return "medium";
    return mem <= 4 || cores <= 4 ? "medium" : "high";
  }
  // `keep` is about memory, not speed: rooms out of sight cost nothing to
  // draw, but every built room holds its textures, meshes and shadow maps.
  // `scale` is the internal 3D render scale at 4K (>4.2M native px), upscaled
  // to native with FSR1-style RCAS sharpening + FXAA; `scaleLo` is for <=1440p.
  const TIERS = {
    low: { dpr: 1, shadow: 0, density: 0.35, keep: 2, aniso: 2, scale: 1, scaleLo: 1 },
    medium: { dpr: 1.35, shadow: 1024, density: 0.65, keep: 4, aniso: 4, scale: 1, scaleLo: 1 },
    high: { dpr: 2, shadow: 2048, density: 1, keep: 6, aniso: 8, scale: 0.75, scaleLo: 0.9 },
    ultra: { dpr: 2, shadow: 4096, density: 1.5, keep: 10, aniso: 16, ultra: true, scale: 0.85, scaleLo: 1.0 },
  };
  const urlQ = new URLSearchParams(location.search).get("quality");
  if (urlQ && (urlQ === "auto" || TIERS[urlQ])) settings.quality = urlQ;
  let tierName = settings.quality === "auto" ? autoQuality() : TIERS[settings.quality] ? settings.quality : autoQuality();
  let Q = { ...TIERS[tierName] };
  const motion = () => (settings.reduceMotion ? 0.2 : 1);

  // ---------- Renderer and camera ----------

  const renderer = new THREE.WebGLRenderer({ antialias: tierName !== "low", stencil: true, powerPreference: "high-performance" });
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Shadow maps are redrawn when draw() says so: on demand when sun/camera/casters move.
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x0e0f12);
  document.body.prepend(renderer.domElement);
  const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
  {
    const gl = renderer.getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    if (dbg) gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "");
    if (settings.quality === "auto") {
      const picked = settings.autoTier && TIERS[settings.autoTier] && !TOUCH ? settings.autoTier : autoQuality();
      if (picked !== tierName) { tierName = picked; Q = { ...TIERS[tierName] }; }
    }
  }
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  // ---------- Keeping the frame rate up ----------
  // On Auto, the resolution follows how the device is actually coping,
  // judged on frame times over a second or so. Slow frames step it down a
  // notch (what it costs goes with the square of it); a long smooth run
  // tries a notch back up, and a notch that proved too much isn't tried
  // again for a minute. The notch is remembered for the next visit. Past
  // the bottom notch, shadow maps get smaller too.
  const SCALES = [1, 0.85, 0.72, 0.6, 0.5];
  const gov = { level: 0, times: [], work: [], calm: 0, quiet: 0, failed: new Map() };
  if (settings.quality === "auto" && settings.autoTier === tierName) gov.level = clamp(settings.autoLevel | 0, 0, SCALES.length - 1);
  function pixelRatio() {
    const base = Math.min(devicePixelRatio, Q.dpr);
    return settings.quality === "auto" ? Math.max(Math.min(base, 0.65), base * SCALES[gov.level]) : base;
  }
  renderer.setPixelRatio(pixelRatio());
  // Don't judge the frame rate on a moment that's slow for other reasons:
  // a room being built, the window resizing, coming back from a pause.
  function hush(ms = 1200) {
    gov.quiet = Math.max(gov.quiet, performance.now() + ms);
    gov.times.length = gov.work.length = 0;
  }
  function setLevel(level) {
    gov.level = level;
    gov.calm = 0;
    Object.assign(settings, { autoLevel: level, autoTier: tierName });
    saveSettings();
    renderer.setPixelRatio(pixelRatio());
    hush(1500);
  }
  function shrinkShadows() {
    if (Q.shadow <= 512) return;
    Q.shadow /= 2;
    for (const reg of Object.values(regions)) {
      reg.scene?.traverse((o) => {
        if (!o.isLight || !o.castShadow) return;
        o.shadow.mapSize.set(Q.shadow, Q.shadow);
        o.shadow.map?.dispose();
        o.shadow.map = null;
      });
    }
    hush(1500);
  }
  // `ms` is the time since the last frame; `work` is how long the last
  // frame's own code took. When that code is most of the frame, the
  // processor is the bottleneck and fewer pixels wouldn't help.
  function govern(ms, work, now) {
    if (settings.quality !== "auto") return;
    if (ms > 250) return hush();
    if (now < gov.quiet) return;
    gov.times.push(ms);
    gov.work.push(work);
    gov.span = (gov.times.length === 1 ? 0 : gov.span) + ms;
    // Judge on 50 frames, or on a second and a half when they're slow.
    if (gov.times.length < 50 && !(gov.span > 1500 && gov.times.length >= 8)) return;
    const s = gov.times.sort((a, b) => a - b);
    const med = s[s.length >> 1];
    const p90 = s[Math.floor(s.length * 0.9)];
    const busy = gov.work.sort((a, b) => a - b)[gov.work.length >> 1];
    gov.times.length = gov.work.length = 0;
    if (med > 20 || p90 > 40) {
      if (busy > med * 0.75) return;
      gov.failed.set(gov.level, now);
      // Badly slow: two notches at once.
      if (gov.level < SCALES.length - 1) setLevel(Math.min(SCALES.length - 1, gov.level + (med > 45 ? 2 : 1)));
      else shrinkShadows();
    } else if (med < 17.6 && p90 < 22) {
      const up = gov.level - 1;
      if (++gov.calm >= 8 && up >= 0 && now - (gov.failed.get(up) ?? -1e9) > 60000) setLevel(up);
    } else gov.calm = 0;
  }
=======
  // ---------- GPU Timer Query (EXT_disjoint_timer_query_webgl2) ----------
  // Non-blocking async GPU frame timing so Auto and the FPS counter see true
  // GPU workload even when VSync caps wall-clock frame time at 16.67 ms.
  const gpuTimer = (() => {
    const gl = renderer.getContext();
    const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    const pending = [];
    let active = null;
    let supported = !!ext;
    let lastMs = -1;
    let emaMs = -1;
    function poll() {
      if (!supported) return;
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        for (const q of pending) gl.deleteQuery(q);
        pending.length = 0;
        return;
      }
      while (pending.length) {
        const q = pending[0];
        if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
        pending.shift();
        const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
        gl.deleteQuery(q);
        const ms = ns / 1e6;
        if (ms > 0.05 && ms < 500) {
          lastMs = ms;
          emaMs = emaMs < 0 ? ms : emaMs * 0.88 + ms * 0.12;
        }
      }
    }
    function begin() {
      if (!supported) return;
      poll();
      if (pending.length >= 4 || active) return;
      const q = gl.createQuery();
      if (!q) { supported = false; return; }
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      active = q;
    }
    function end() {
      if (!active) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push(active);
      active = null;
    }
    return {
      begin, end,
      get supported() { return supported && emaMs >= 0; },
      get last() { return lastMs; },
      get ema() { return emaMs; },
      consumeLast() { const v = lastMs; lastMs = -1; return v; },
    };
  })();

  // ---------- Keeping the frame rate up (Dynamic Resolution + Auto Tier) ----------
  // Aims for 60 fps using real GPU time when available (else frame time).
  // Smoothly adjusts dynamic render scale between 0.60 and 1.00 of native
  // (quantized to 2.5% steps with hysteresis & cooldowns so it never flaps)
  // before ever touching quality tiers.
  const SCALE_MIN = 0.6;
  const SCALE_MAX = 1.0;
  const quantScale = (s) => clamp(Math.round(s * 40) / 40, SCALE_MIN, SCALE_MAX);
  function nativePixelRatio() {
    return Math.min(devicePixelRatio, Q.dpr);
  }
  function defaultScaleFor(q = Q) {
    const pr = Math.min(devicePixelRatio, q.dpr);
    const nativePx = innerWidth * pr * innerHeight * pr;
    return nativePx > 4200000 ? (q.scale ?? 1) : (q.scaleLo ?? q.scale ?? 1);
  }
  const gov = {
    scale: defaultScaleFor(),
    times: [], gpuTimes: [], work: [],
    span: 0, calm: 0, pinnedSlow: 0, promoCalm: 0, quiet: 0,
    failedScale: new Map(), failedTier: new Map(),
  };
  if (settings.quality === "auto" && settings.autoTier === tierName && typeof settings.autoScale === "number") {
    gov.scale = quantScale(settings.autoScale);
  }
  function renderScale() {
    return settings.quality === "auto" ? gov.scale : defaultScaleFor();
  }
  function pixelRatio() {
    const base = nativePixelRatio();
    // High/Ultra keep the canvas at native resolution and scale inside the post
    // chain with RCAS upscaling; Low/Medium (no post chain) scale canvas DPR directly.
    if (Q.shadow >= 2048) return base;
    return settings.quality === "auto" ? Math.max(Math.min(base, 0.65), base * gov.scale) : base;
  }
  renderer.setPixelRatio(pixelRatio());
  // Don't judge the frame rate on a moment that's slow for other reasons:
  // a room being built, the window resizing, coming back from a pause.
  function hush(ms = 1200) {
    gov.quiet = Math.max(gov.quiet, performance.now() + ms);
    gov.times.length = gov.gpuTimes.length = gov.work.length = 0;
    gov.span = 0;
  }
  function setAutoScale(nextScale, now) {
    const q = quantScale(nextScale);
    if (Math.abs(q - gov.scale) < 0.01) return false;
    gov.scale = q;
    gov.calm = 0;
    gov.pinnedSlow = 0;
    gov.promoCalm = 0;
    Object.assign(settings, { autoScale: q, autoTier: tierName });
    saveSettings();
    if (Q.shadow < 2048) renderer.setPixelRatio(pixelRatio());
    if (menuOpen) syncMenu();
    hush(900);
    return true;
  }
  function switchAutoTier(nextTier, nextScale, now) {
    gov.failedTier.set(tierName, now);
    gov.calm = gov.pinnedSlow = gov.promoCalm = 0;
    Object.assign(settings, { autoTier: nextTier, autoScale: quantScale(nextScale) });
    saveSettings();
    setQuality(nextTier, quantScale(nextScale));
    if (menuOpen) syncMenu();
    hush(2400);
  }
  function median(arr) {
    const s = arr.slice().sort((a, b) => a - b);
    return [s[s.length >> 1], s[Math.floor(s.length * 0.9)]];
  }
  function govern(ms, work, now) {
    if (settings.quality !== "auto" || !running || menuOpen) return;
    if (ms > 250) return hush();
    if (now < gov.quiet) return;
    gov.times.push(ms);
    gov.work.push(work);
    const g = gpuTimer.consumeLast();
    if (g > 0) gov.gpuTimes.push(g);
    gov.span += ms;
    // Judge roughly once a second (45 frames, or 1.2s when slow).
    if (gov.times.length < 45 && !(gov.span > 1200 && gov.times.length >= 10)) return;
    const [medWall, p90Wall] = median(gov.times);
    const [medWork] = median(gov.work);
    const hasGpu = gov.gpuTimes.length >= 12;
    const [medGpu, p90Gpu] = hasGpu ? median(gov.gpuTimes) : [medWall, p90Wall];
    gov.times.length = gov.gpuTimes.length = gov.work.length = 0;
    gov.span = 0;

    // 60 fps target (16.67 ms). With real GPU timing we aim for 13.5 ms GPU
    // time so VSync never drops a frame; deadband [11.2 .. 15.0 ms] stops flapping.
    const slow = hasGpu
      ? (medGpu > 15.0 || p90Gpu > 18.0 || medWall > 19.5)
      : (medWall > 19.0 || p90Wall > 30.0);
    const fast = hasGpu
      ? (medGpu < 11.2 && p90Gpu < 13.8 && medWall < 17.5)
      : (medWall < 17.4 && p90Wall < 20.5);

    if (slow) {
      gov.calm = 0;
      gov.promoCalm = 0;
      // If JS CPU time is dominating without GPU load, scaling pixels won't help.
      if (!hasGpu && medWork > medWall * 0.78) return;
      gov.failedScale.set(Math.round(gov.scale * 40), now);
      if (gov.scale > SCALE_MIN + 0.005) {
        const targetMs = hasGpu ? 13.2 : 16.0;
        const meas = hasGpu ? medGpu : medWall;
        const ratio = Math.sqrt(clamp(targetMs / Math.max(meas, 1), 0.45, 0.96));
        const step = clamp(gov.scale * (1 - ratio), 0.05, 0.125);
        setAutoScale(gov.scale - step, now);
      } else if (++gov.pinnedSlow >= 2) {
        // Already at 60% scale and still missing 60 fps: step down one tier.
        if (tierName === "ultra") switchAutoTier("high", 0.85, now);
        else if (tierName === "high" && (hasGpu ? medGpu > 18.5 : medWall > 22.5)) switchAutoTier("medium", 0.85, now);
        else gov.pinnedSlow = 0;
      }
    } else if (fast) {
      gov.pinnedSlow = 0;
      if (gov.scale < SCALE_MAX - 0.005) {
        if (++gov.calm >= 3) {
          const step = hasGpu && medGpu < 8.5 ? 0.05 : 0.025;
          const up = quantScale(gov.scale + step);
          const key = Math.round(up * 40);
          if (now - (gov.failedScale.get(key) ?? -1e9) > 25000) setAutoScale(up, now);
          else gov.calm = 0;
        }
      } else if (tierName === "high" && hasGpu && medGpu < 9.5 && !TOUCH) {
        // Strong GPU breezing through High at 100% native: promote to Ultra!
        if (++gov.promoCalm >= 5 && now - (gov.failedTier.get("ultra") ?? -1e9) > 90000) {
          switchAutoTier("ultra", defaultScaleFor(TIERS.ultra), now);
        }
      } else {
        gov.calm = 0;
      }
    } else {
      gov.calm = 0;
      gov.pinnedSlow = 0;
      gov.promoCalm = 0;
    }
  }
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  function unloadRegion(reg) {
    if (!reg.loaded) return;
    stopRoomSound(reg);
    reg.scene.traverse((o) => {
=======
  function unloadRegion(reg) {
    if (!reg.loaded) return;
    stopRoomSound(reg);
    reg.api?.dispose?.();
    reg.scene.traverse((o) => {
>>>>>>> REPLACE

<<<<<<< SEARCH
  let post = null;
  class DrawPass extends Pass {
    constructor() { super(); this.needsSwap = false; this.now = 0; }
    render(r, writeBuffer, readBuffer) {
      r.setRenderTarget(readBuffer);
      r.setScissorTest(false);
      readBuffer.scissorTest = false;
      r.clear();
      CLOUDS.grabTarget = readBuffer; // (the far layer's depth is copied from here)
      drawScenes(this.now, readBuffer);
      CLOUDS.grabTarget = null;
      toneFor(here.scene);
    }
  }
  function postFor() {
    const pr = renderer.getPixelRatio(), w = innerWidth, h = innerHeight;
    if (!post) {
      const msaa = tierName === "low" ? 0 : Q.ultra ? Math.min(8, renderer.capabilities.maxSamples || 4) : 4;
      const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: msaa, stencilBuffer: true });
      rt.depthTexture = new THREE.DepthTexture(w * pr, h * pr, THREE.UnsignedInt248Type);
      rt.depthTexture.format = THREE.DepthStencilFormat;
      const composer = new EffectComposer(renderer, rt);
      const dp = new DrawPass();
      const ao = new GTAOPass(here.scene, camera, w * pr, h * pr, { depthTexture: rt.depthTexture });
      // Half-res on medium/high; full-res on ultra.
      const aoSize = ao.setSize.bind(ao);
      ao.setSize = (sw, sh) => { const div = Q.ultra ? 1 : 2; aoSize(Math.max(1, Math.round(sw / div)), Math.max(1, Math.round(sh / div))); };
      const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.5, 1.0);
      const out = new OutputPass();
      // a photo (alpha 4, see keepColours) keeps its colours: no tone mapping
      out.material.fragmentShader = out.material.fragmentShader
        .replace("gl_FragColor = texture2D( tDiffuse, vUv );", "gl_FragColor = texture2D( tDiffuse, vUv );\n\t\t\tvec3 rawC = gl_FragColor.rgb;\n\t\t\tbool keepC = gl_FragColor.a > 2.0;")
        .replace("// color space", "if ( keepC ) gl_FragColor.rgb = rawC;\n\t\t\tgl_FragColor.a = 1.0;\n\t\t\t// color space");
      composer.addPass(dp);
      composer.addPass(ao);
      composer.addPass(bloom);
      composer.addPass(out);
      post = { composer, dp, ao, bloom, out, clouds: null, w: 0, h: 0, pr: 0, depth: null };
    }
    if (post.w !== w || post.h !== h || post.pr !== pr) {
      Object.assign(post, { w, h, pr });
      post.composer.setPixelRatio(pr);
      post.composer.setSize(w, h);
    }
    post.ao.scene = here.scene;
    // the clouds join the chain once they've loaded
    if (!post.clouds && CLOUDS.pass) {
      post.clouds = CLOUDS.pass;
      post.composer.insertPass(post.clouds, 2);
      post.depth = null;
    }
    const d = post.composer.readBuffer.depthTexture;
    if (d !== post.depth) {
      post.depth = d;
      post.ao.setGBuffer(d);
      CLOUDS.setDepth(d);
    }
    return post;
  }
  // A material that shows a photo: marked in the alpha channel so the post
  // chain's tone mapping passes it by (opaque ones only; the direct render
  // ignores alpha).
  function keepColours(m) {
    if (m.transparent) return m;
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n\tgl_FragColor.a = 4.0;");
    };
    m.customProgramCacheKey = () => "keepColours";
    return m;
  }
  function draw(now) {
    renderer.info.reset();
    renderer.setScissorTest(false);
    renderer.clear();
    // Shadows in the room you're in redraw about thirty times a second,
    // which nothing that moves here can outrun; at 60 frames a second
    // that's every other frame.
    const due = Q.ultra || !(now - (here.shadowAt ?? -1e9) < 30);
    if (due) here.shadowAt = now;
    renderer.shadowMap.needsUpdate = due;
    toneFor(here.scene);
    if (here.api?.post?.on(views.length > 0)) {
      const p = postFor();
      here.api.post.tune(p);
      if (p.clouds) p.clouds.enabled = CLOUDS.ready && here.api.post.clouds !== false;
      p.dp.now = now;
      p.composer.render();
      return;
    }
    drawScenes(now, null);
  }
  // The room you're in, then each room seen through a doorway, limited to
  // the doorway's rectangle (target: the post chain's buffer, or the screen).
  function drawScenes(now, target) {
    renderer.render(here.scene, camera);
    for (const v of views) {
      const [x0, y0, x1, y1] = v.rect;
      const sx = Math.floor(x0), sy = Math.floor(y0), sw = Math.ceil(x1 - x0) + 1, sh = Math.ceil(y1 - y0) + 1;
      renderer.setScissor(sx, sy, sw, sh);
      renderer.setScissorTest(true);
      if (target) {
        // (kept on the buffer too: a shadow map redraw resets to the buffer's own)
        const pr = renderer.getPixelRatio();
        target.scissor.set(sx * pr, sy * pr, sw * pr, sh * pr).round();
        target.scissorTest = true;
      }
      v.portal.box.scale.z = Math.abs(sideOf(v.door)) < 1 ? 1 : 0.02;
      toneFor(v.portal.scene);
      renderer.render(v.portal.scene, camera);
      // A room seen through a doorway redraws its shadows a few times a
      // second, not every frame: nobody can tell from out here.
      const seen = !(now - (v.reg.shadowAt ?? -1e9) < (Q.ultra ? 60 : 150));
      if (seen) v.reg.shadowAt = now;
      renderer.shadowMap.needsUpdate = seen;
      toneFor(v.reg.scene);
      renderer.render(v.reg.scene, camera);
    }
    renderer.setScissorTest(false);
    if (target) target.scissorTest = false;
  }
=======
  let post = null;
  class DrawPass extends Pass {
    constructor() { super(); this.needsSwap = false; this.now = 0; }
    render(r, writeBuffer, readBuffer) {
      r.setRenderTarget(readBuffer);
      r.setScissorTest(false);
      readBuffer.scissorTest = false;
      r.clear();
      CLOUDS.grabTarget = readBuffer; // (the far layer's depth is copied from here)
      drawScenes(this.now, readBuffer);
      CLOUDS.grabTarget = null;
      toneFor(here.scene);
    }
  }
  // Merged final pass: ACES Filmic tone mapping (skipping alpha>2 photos),
  // sRGB conversion, FXAA 3.11 edge AA, and FSR1-style RCAS sharpening
  // upscaling straight to the full native 4K canvas in a single fast pass.
  class FinalUpscaleAAPass extends Pass {
    constructor() {
      super();
      this.needsSwap = false;
      this.material = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tDiffuse: { value: null },
          uTexel: { value: new THREE.Vector2(1 / 1920, 1 / 1080) },
          uToneMap: { value: 1 },
          uExposure: { value: 1 },
          uSharp: { value: 0 },
          uAA: { value: 1 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }`,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform vec2 uTexel;
          uniform float uToneMap, uExposure, uSharp, uAA;
          varying vec2 vUv;
          vec3 RRTAndODTFit(vec3 v) {
            vec3 a = v * (v + 0.0245786) - 0.000090537;
            vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
            return a / b;
          }
          vec3 acesToneMap(vec3 color) {
            const mat3 ACESInputMat = mat3(
              vec3(0.59719, 0.07600, 0.02840),
              vec3(0.35458, 0.90834, 0.13383),
              vec3(0.04823, 0.01566, 0.83777)
            );
            const mat3 ACESOutputMat = mat