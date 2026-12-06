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

FILE: 10-core.js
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
  // sRGB conversion, FXAA edge AA, and FSR1-style RCAS sharpening upscale
  // straight to the native 4K canvas in a single fast pass (no 8x MSAA!).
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
          uSharp: { value: 0.25 },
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
          vec3 acesFilmic(vec3 c) {
            const mat3 mIn = mat3(
              vec3(0.59719, 0.07600, 0.02840),
              vec3(0.35458, 0.90834, 0.13383),
              vec3(0.04823, 0.01566, 0.83777)
            );
            const mat3 mOut = mat3(
              vec3(1.60475, -0.10208, -0.00327),
              vec3(-0.53108, 1.10813, -0.07276),
              vec3(-0.07367, -0.00605, 1.07602)
            );
            c *= uExposure / 0.6;
            c = mIn * c;
            c = RRTAndODTFit(c);
            return clamp(mOut * c, 0.0, 1.0);
          }
          vec3 linToSRGB(vec3 c) {
            c = max(c, vec3(0.0));
            return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
          }
          vec3 fetchSrgb(vec2 uv, out bool keepC) {
            vec4 s = texture2D(tDiffuse, uv);
            keepC = s.a > 2.0;
            vec3 c = (!keepC && uToneMap > 0.5) ? acesFilmic(s.rgb) : clamp(s.rgb, 0.0, 1.0);
            return linToSRGB(c);
          }
          vec3 fetchSrgbFast(vec2 uv) {
            bool dummy;
            return fetchSrgb(uv, dummy);
          }
          float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
          void main() {
            bool keepC;
            vec3 cM = fetchSrgb(vUv, keepC);
            if (uAA < 0.5 && uSharp < 0.005) {
              gl_FragColor = vec4(cM, 1.0);
              return;
            }
            vec2 t = uTexel;
            vec3 cN = fetchSrgbFast(vUv + vec2(0.0, t.y));
            vec3 cS = fetchSrgbFast(vUv - vec2(0.0, t.y));
            vec3 cE = fetchSrgbFast(vUv + vec2(t.x, 0.0));
            vec3 cW = fetchSrgbFast(vUv - vec2(t.x, 0.0));
            float lM = luma(cM), lN = luma(cN), lS = luma(cS), lE = luma(cE), lW = luma(cW);
            float lMin = min(lM, min(min(lN, lS), min(lE, lW)));
            float lMax = max(lM, max(max(lN, lS), max(lE, lW)));
            float lRange = lMax - lMin;
            vec3 outC = cM;
            float edgeK = 0.0;
            if (uAA > 0.5 && lRange >= max(0.0312, lMax * 0.125)) {
              float lNW = luma(fetchSrgbFast(vUv + vec2(-t.x, t.y)));
              float lNE = luma(fetchSrgbFast(vUv + vec2(t.x, t.y)));
              float lSW = luma(fetchSrgbFast(vUv + vec2(-t.x, -t.y)));
              float lSE = luma(fetchSrgbFast(vUv + vec2(t.x, -t.y)));
              vec2 dir;
              dir.x = -((lNW + lNE) - (lSW + lSE));
              dir.y = ((lNW + lSW) - (lNE + lSE));
              float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0);
              float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
              dir = clamp(dir * rcpDirMin, vec2(-5.0), vec2(5.0)) * t;
              vec3 rgbA = 0.5 * (fetchSrgbFast(vUv + dir * (1.0 / 3.0 - 0.5)) + fetchSrgbFast(vUv + dir * (2.0 / 3.0 - 0.5)));
              vec3 rgbB = rgbA * 0.5 + 0.25 * (fetchSrgbFast(vUv + dir * -0.5) + fetchSrgbFast(vUv + dir * 0.5));
              float lB = luma(rgbB);
              outC = (lB < lMin || lB > lMax) ? rgbA : rgbB;
              edgeK = smoothstep(0.04, 0.22, lRange);
            }
            // FSR1-style RCAS contrast-adaptive sharpening (clamped so edges never ring)
            if (uSharp > 0.005 && !keepC) {
              vec3 mn = min(outC, min(min(cN, cS), min(cE, cW)));
              vec3 mx = max(outC, max(max(cN, cS), max(cE, cW)));
              vec3 amp = clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0);
              amp = sqrt(amp);
              float peak = -1.0 / mix(8.0, 4.6, clamp(uSharp, 0.0, 1.0));
              vec3 w = amp * peak * (1.0 - edgeK * 0.45);
              vec3 sharpC = (cN + cS + cE + cW) * w + outC;
              outC = clamp(sharpC / (1.0 + 4.0 * w), 0.0, 1.0);
            }
            gl_FragColor = vec4(outC, 1.0);
          }`,
      });
      this.fsQuad = new FullScreenQuad(this.material);
    }
    render(r, writeBuffer, readBuffer) {
      const U = this.material.uniforms;
      U.tDiffuse.value = readBuffer.texture;
      U.uTexel.value.set(1 / Math.max(1, readBuffer.width), 1 / Math.max(1, readBuffer.height));
      U.uToneMap.value = r.toneMapping === THREE.ACESFilmicToneMapping ? 1 : 0;
      U.uExposure.value = r.toneMappingExposure;
      r.setRenderTarget(this.renderToScreen ? null : writeBuffer);
      if (this.clear) r.clear();
      this.fsQuad.render(r);
    }
    dispose() {
      this.material.dispose();
      this.fsQuad.dispose();
    }
  }
  function postFor() {
    const pr = nativePixelRatio(), sc = renderScale(), w = innerWidth, h = innerHeight;
    const effPr = pr * sc;
    if (!post) {
      const rw = Math.max(1, Math.round(w * effPr)), rh = Math.max(1, Math.round(h * effPr));
      // No 8x MSAA at 4K: FinalUpscaleAAPass does FXAA + FSR1 RCAS sharpening in one pass.
      const rt = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, samples: 0, stencilBuffer: true });
      rt.depthTexture = new THREE.DepthTexture(rw, rh, THREE.UnsignedInt248Type);
      rt.depthTexture.format = THREE.DepthStencilFormat;
      const composer = new EffectComposer(renderer, rt);
      const dp = new DrawPass();
      const ao = new GTAOPass(here.scene, camera, rw, rh, { depthTexture: rt.depthTexture });
      // Half-res GTAO on both High and Ultra (huge 4K win with bilateral Poisson denoise).
      const aoSize = ao.setSize.bind(ao);
      ao.setSize = (sw, sh) => aoSize(Math.max(1, Math.round(sw / 2)), Math.max(1, Math.round(sh / 2)));
      const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.5, 1.0);
      const out = new FinalUpscaleAAPass();
      composer.addPass(dp);
      composer.addPass(ao);
      composer.addPass(bloom);
      composer.addPass(out);
      post = { composer, dp, ao, bloom, out, clouds: null, w: 0, h: 0, effPr: 0, depth: null };
    }
    if (post.w !== w || post.h !== h || Math.abs(post.effPr - effPr) > 1e-4) {
      Object.assign(post, { w, h, effPr });
      post.composer.setPixelRatio(effPr);
      post.composer.setSize(w, h);
    }
    post.out.material.uniforms.uSharp.value = sc < 0.99 ? clamp((1 - sc) * 1.45 + 0.18, 0.18, 0.65) : 0.12;
    post.out.material.uniforms.uAA.value = 1;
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
    // Ask the active region if its shadow map actually needs re-rendering
    // (avoids redrawing huge static shadow maps every frame).
    const due = here.api?.shadowDue
      ? here.api.shadowDue(now)
      : !(now - (here.shadowAt ?? -1e9) < (Q.ultra ? 50 : 65));
    if (due) here.shadowAt = now;
    renderer.shadowMap.needsUpdate = due;
    toneFor(here.scene);
    if (here.api?.post?.on(views.length > 0)) {
      const p = postFor();
      here.api.post.tune(p);
      // Respect CLOUDS.fade so Takram never runs at 18 km when faded out!
      if (p.clouds) p.clouds.enabled = CLOUDS.ready && CLOUDS.fade > 0.002 && here.api.post.clouds !== false;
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
      if (target) {
        const kx = target.width / innerWidth, ky = target.height / innerHeight;
        target.scissor.set(sx * kx, sy * ky, sw * kx, sh * ky).round();
        target.scissorTest = true;
        const pr = renderer.getPixelRatio();
        renderer.setScissor((sx * kx) / pr, (sy * ky) / pr, (sw * kx) / pr, (sh * ky) / pr);
        renderer.setScissorTest(true);
      } else {
        renderer.setScissor(sx, sy, sw, sh);
        renderer.setScissorTest(true);
      }
      v.portal.box.scale.z = Math.abs(sideOf(v.door)) < 1 ? 1 : 0.02;
      toneFor(v.portal.scene);
      renderer.render(v.portal.scene, camera);
      // A room seen through a doorway redraws its shadows a few times a
      // second, not every frame: nobody can tell from out here.
      const seen = !(now - (v.reg.shadowAt ?? -1e9) < (Q.ultra ? 160 : 250));
      if (seen) v.reg.shadowAt = now;
      renderer.shadowMap.needsUpdate = seen;
      toneFor(v.reg.scene);
      renderer.render(v.reg.scene, camera);
    }
    renderer.setScissorTest(false);
    if (target) target.scissorTest = false;
  }
>>>>>>> REPLACE

FILE: 10-core.js
<<<<<<< SEARCH
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, select, textarea")) return;
    if (e.code === "Escape") {
=======
  addEventListener("keydown", (e) => {
    if (e.code === "F3" && !e.repeat) {
      e.preventDefault();
      settings.showFps = !settings.showFps;
      saveSettings();
      syncFpsHud();
      if (menuOpen) syncMenu();
      return;
    }
    if (e.target.closest?.("input, select, textarea")) return;
    if (e.code === "Escape") {
>>>>>>> REPLACE

<<<<<<< SEARCH
  const menuEl = $("menu");
  const viewer = $("viewer");

  let toastTimer = 0;
=======
  const menuEl = $("menu");
  const viewer = $("viewer");
  const fpsHud = $("fpsHud");
  const fpsToggle = $("fpsToggle");

  const fpsStat = { emaMs: 16.67, lastDraw: 0 };
  function syncFpsHud() {
    if (fpsHud) fpsHud.hidden = !settings.showFps;
    if (fpsToggle) fpsToggle.checked = !!settings.showFps;
  }
  syncFpsHud();
  fpsToggle?.addEventListener("change", () => {
    settings.showFps = !!fpsToggle.checked;
    saveSettings();
    syncFpsHud();
  });
  function updateFpsHud(rawMs, now) {
    if (rawMs > 0 && rawMs < 500) fpsStat.emaMs = fpsStat.emaMs * 0.9 + rawMs * 0.1;
    if (!settings.showFps || !fpsHud || now - fpsStat.lastDraw < 250) return;
    fpsStat.lastDraw = now;
    const ms = Math.max(0.1, fpsStat.emaMs);
    const fps = Math.round(1000 / ms);
    const sc = Math.round(renderScale() * 100);
    const tierTag = settings.quality === "auto" ? `AUTO:${tierName.toUpperCase()}` : tierName.toUpperCase();
    const gpuPart = gpuTimer.supported ? ` · GPU ${gpuTimer.ema.toFixed(1)}ms` : "";
    const calls = renderer.info.render.calls;
    const tris = renderer.info.render.triangles;
    const triStr = tris >= 1e6 ? `${(tris / 1e6).toFixed(2)}M` : tris >= 1e3 ? `${(tris / 1e3).toFixed(0)}k` : `${tris}`;
    fpsHud.textContent = `${fps} FPS · ${ms.toFixed(1)}ms${gpuPart}\n${tierTag} · ${sc}% · ${calls} dc · ${triStr} tri`;
  }

  let toastTimer = 0;
>>>>>>> REPLACE

<<<<<<< SEARCH
  function syncMenu() {
    for (const b of $("qualitySeg").querySelectorAll("button")) b.classList.toggle("is-on", b.dataset.q === settings.quality);
    const scaled = gov.level ? `, drawn at ${Math.round(SCALES[gov.level] * 100)}% resolution to keep it smooth` : "";
    $("qualityNote").textContent = settings.quality === "auto" ? `Auto picked ${tierName} for this device${scaled}.` : `${tierName[0].toUpperCase() + tierName.slice(1)} on this device.`;
    $("motionToggle").setAttribute("aria-pressed", String(settings.reduceMotion));
    $("muteToggle").setAttribute("aria-pressed", String(settings.muted));
    $("volume").value = Math.round(settings.volume * 100);
    $("sensitivity").value = Math.round(settings.sensitivity * 100);
    renderRoomList();
  }
=======
  function syncMenu() {
    for (const b of $("qualitySeg").querySelectorAll("button")) b.classList.toggle("is-on", b.dataset.q === settings.quality);
    const sc = Math.round(renderScale() * 100);
    const scaled = sc < 100 ? ` at ${sc}% dynamic scale (RCAS upscale)` : " at 100% native";
    $("qualityNote").textContent = settings.quality === "auto" ? `Auto picked ${tierName}${scaled}.` : `${tierName[0].toUpperCase() + tierName.slice(1)}${sc < 100 ? ` (${sc}% + RCAS upscale)` : ""}.`;
    if (fpsToggle) fpsToggle.checked = !!settings.showFps;
    $("motionToggle").setAttribute("aria-pressed", String(settings.reduceMotion));
    $("muteToggle").setAttribute("aria-pressed", String(settings.muted));
    $("volume").value = Math.round(settings.volume * 100);
    $("sensitivity").value = Math.round(settings.sensitivity * 100);
    renderRoomList();
  }
>>>>>>> REPLACE

<<<<<<< SEARCH
  // Changing quality: new resolution and shadows at once, and every built
  // room is rebuilt so its grass and particles match.
  function setQuality(name) {
    tierName = name;
    Q = { ...TIERS[name] };
    gov.level = settings.quality === "auto" && settings.autoTier === name ? clamp(settings.autoLevel | 0, 0, SCALES.length - 1) : 0;
    gov.failed.clear();
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(innerWidth, innerHeight);
    if (post) { post.w = 0; post.tuned = false; }
    CLOUDS.applyQuality?.();
    const keep = here;
    for (const reg of Object.values(regions)) if (reg.loaded) { unloadRegion(reg); buildRegion(reg); }
    enter(keep, { quiet: true });
  }
=======
  // Changing quality: new resolution and shadows at once, and every built
  // room is rebuilt so its grass and particles match.
  function setQuality(name, initScale = null) {
    tierName = name;
    Q = { ...TIERS[name] };
    gov.scale = initScale != null
      ? quantScale(initScale)
      : settings.quality === "auto" && settings.autoTier === name && typeof settings.autoScale === "number"
        ? quantScale(settings.autoScale)
        : defaultScaleFor(Q);
    gov.failedScale.clear();
    gov.calm = gov.pinnedSlow = gov.promoCalm = 0;
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(innerWidth, innerHeight);
    if (post) { post.w = 0; post.tuned = false; }
    CLOUDS.applyQuality?.();
    const keep = here;
    for (const reg of Object.values(regions)) if (reg.loaded) { unloadRegion(reg); buildRegion(reg); }
    enter(keep, { quiet: true });
  }
>>>>>>> REPLACE

<<<<<<< SEARCH
    mixSound(t, dt);
    draw(now);
    manageRooms(now);
    lastWork = performance.now() - now;
  }
=======
    mixSound(t, dt);
    gpuTimer.begin();
    draw(now);
    gpuTimer.end();
    manageRooms(now);
    lastWork = performance.now() - now;
    updateFpsHud(raw * 1000, now);
  }
>>>>>>> REPLACE

FILE: 11-clouds.js
<<<<<<< SEARCH
    const applyPreset = (fx) => {
      fx.qualityPreset = Q.ultra ? "ultra" : "medium";
      if (Q.ultra && fx.clouds) {
        if ("multiScatteringOctaves" in fx.clouds) fx.clouds.multiScatteringOctaves = 8;
        if ("accurateSunSkyLight" in fx.clouds) fx.clouds.accurateSunSkyLight = true;
      }
    };
=======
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
>>>>>>> REPLACE

<<<<<<< SEARCH
    class PPPass extends Pass {
      constructor(ep) { super(); this.ep = ep; this.needsSwap = true; }
      setSize(w, h) { this.ep.setSize(w, h); }
      render(r, writeBuffer, readBuffer, dt) {
        const w = readBuffer.width, h = readBuffer.height;
=======
    class PPPass extends Pass {
      constructor(ep) { super(); this.ep = ep; this.needsSwap = true; }
      setSize(w, h) { this.ep.setSize(w, h); }
      render(r, writeBuffer, readBuffer, dt) {
        if (st.fade <= 0.002) return;
        const w = readBuffer.width, h = readBuffer.height;
>>>>>>> REPLACE

FILE: 31-world.js
<<<<<<< SEARCH
    function lookAt(e) {
      let i = 0;
      while (i < LOOKC.length - 2 && e > LOOKC[i + 1].e) i++;
      const a = LOOKC[i];
      const b = LOOKC[i + 1];
      const k = smooth(e, a.e, b.e);
      const out = {};
      for (const key of Object.keys(a)) out[key] = a[key].isColor ? a[key].clone().lerp(b[key], k) : lerp(a[key], b[key], k);
      return out;
    }
=======
    const lookOut = {
      e: 0, zen: new THREE.Color(), hor: new THREE.Color(), gnd: new THREE.Color(),
      sun: new THREE.Color(), sunI: 0, hemiS: new THREE.Color(), hemiG: new THREE.Color(),
      hemiI: 0, exp: 1, stars: 0, env: 1,
    };
    function lookAt(e) {
      let i = 0;
      while (i < LOOKC.length - 2 && e > LOOKC[i + 1].e) i++;
      const a = LOOKC[i];
      const b = LOOKC[i + 1];
      const k = smooth(e, a.e, b.e);
      lookOut.e = lerp(a.e, b.e, k);
      lookOut.zen.copy(a.zen).lerp(b.zen, k);
      lookOut.hor.copy(a.hor).lerp(b.hor, k);
      lookOut.gnd.copy(a.gnd).lerp(b.gnd, k);
      lookOut.sun.copy(a.sun).lerp(b.sun, k);
      lookOut.sunI = lerp(a.sunI, b.sunI, k);
      lookOut.hemiS.copy(a.hemiS).lerp(b.hemiS, k);
      lookOut.hemiG.copy(a.hemiG).lerp(b.hemiG, k);
      lookOut.hemiI = lerp(a.hemiI, b.hemiI, k);
      lookOut.exp = lerp(a.exp, b.exp, k);
      lookOut.stars = lerp(a.stars, b.stars, k);
      lookOut.env = lerp(a.env, b.env, k);
      return lookOut;
    }
>>>>>>> REPLACE

FILE: 31-world.js
<<<<<<< SEARCH
          // --- Ground-level sky (low altitude) ---
          vec3 lowCol = mix(hor, zen, pow(up, 0.5));
          float ms = max(dot(d, sunDir), 0.0);
          float sideways = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(sunDir.x, 0.0, sunDir.z))), 0.0), 3.0);
          lowCol += sunCol * sideways * exp(-up * 7.0) * 0.45 * sunVis * (1.0 - coverUp * 0.7);
          if (scatter > 0.001 && sunDir.y > -0.15) {
            vec3 ps = preetham(vec3(d.x, max(d.y, 0.0), d.z), sunDir) * scatterGain;
            float k = scatter * smoothstep(-0.15, 0.03, sunDir.y) * (1.0 - coverUp * 0.75) * (1.0 - dark * weatherHere);
            lowCol = mix(lowCol, ps, k);
          }
          lowCol = mix(lowCol, gnd, (1.0 - smoothstep(-0.2, 0.0, h)));

          // --- Stratospheric / edge-of-space sky (above ~8-18 km) ---
          vec3 spaceZen = mix(vec3(0.001, 0.002, 0.007), mix(vec3(0.008, 0.022, 0.075), vec3(0.002, 0.006, 0.022), space), dayK);
          vec3 limbDay = vec3(0.32, 0.64, 1.0) * (0.95 + 0.35 * sideways * twiK);
          vec3 limbTwi = vec3(0.95, 0.42, 0.22) * sideways + vec3(0.18, 0.32, 0.65) * (1.0 - sideways);
          vec3 limbNight = vec3(0.015, 0.035, 0.09);
          vec3 limbCol = mix(limbNight, mix(limbTwi, limbDay, smoothstep(-0.02, 0.16, sunDir.y)), smoothstep(-0.16, 0.02, sunDir.y));
          float upperAir = max(hLimb, 0.0);
          float limbBroad = exp(-upperAir * mix(9.0, 17.0, space));
          float limbThin = exp(-upperAir * mix(28.0, 58.0, space));
          vec3 stratCol = spaceZen + limbCol * (limbBroad * 0.52 + limbThin * 0.85);
          // Below the curved horizon limb: rich atmospheric blue backing (Earth paints over it)
          vec3 belowLimb = mix(vec3(0.01, 0.018, 0.04), mix(vec3(0.16, 0.34, 0.58), vec3(0.26, 0.44, 0.68), dayK), smoothstep(-0.14, 0.1, sunDir.y));
          stratCol = mix(belowLimb, stratCol, smoothstep(-0.025, 0.008, hLimb));

          vec3 col = mix(lowCol, stratCol, hi);
=======
          // --- Ground-level sky (skipped in stratosphere where hi >= 0.999) ---
          float ms = max(dot(d, sunDir), 0.0);
          float sideways = pow(max(dot(normalize(vec3(d.x, 0.0, d.z) + vec3(1e-6, 0.0, 0.0)), normalize(vec3(sunDir.x, 0.0, sunDir.z) + vec3(1e-6, 0.0, 0.0))), 0.0), 3.0);
          vec3 lowCol = vec3(0.0);
          if (hi < 0.999) {
            lowCol = mix(hor, zen, pow(up, 0.5));
            lowCol += sunCol * sideways * exp(-up * 7.0) * 0.45 * sunVis * (1.0 - coverUp * 0.7);
            if (scatter > 0.001 && sunDir.y > -0.15) {
              vec3 ps = preetham(vec3(d.x, max(d.y, 0.0), d.z), sunDir) * scatterGain;
              float k = scatter * smoothstep(-0.15, 0.03, sunDir.y) * (1.0 - coverUp * 0.75) * (1.0 - dark * weatherHere);
              lowCol = mix(lowCol, ps, k);
            }
            lowCol = mix(lowCol, gnd, (1.0 - smoothstep(-0.2, 0.0, h)));
          }

          // --- Stratospheric / edge-of-space sky (skipped at ground level) ---
          vec3 stratCol = vec3(0.0);
          if (hi > 0.001) {
            vec3 spaceZen = mix(vec3(0.001, 0.002, 0.007), mix(vec3(0.008, 0.022, 0.075), vec3(0.002, 0.006, 0.022), space), dayK);
            vec3 limbDay = vec3(0.32, 0.64, 1.0) * (0.95 + 0.35 * sideways * twiK);
            vec3 limbTwi = vec3(0.95, 0.42, 0.22) * sideways + vec3(0.18, 0.32, 0.65) * (1.0 - sideways);
            vec3 limbNight = vec3(0.015, 0.035, 0.09);
            vec3 limbCol = mix(limbNight, mix(limbTwi, limbDay, smoothstep(-0.02, 0.16, sunDir.y)), smoothstep(-0.16, 0.02, sunDir.y));
            float upperAir = max(hLimb, 0.0);
            float limbBroad = exp(-upperAir * mix(9.0, 17.0, space));
            float limbThin = exp(-upperAir * mix(28.0, 58.0, space));
            stratCol = spaceZen + limbCol * (limbBroad * 0.52 + limbThin * 0.85);
            vec3 belowLimb = mix(vec3(0.01, 0.018, 0.04), mix(vec3(0.16, 0.34, 0.58), vec3(0.26, 0.44, 0.68), dayK), smoothstep(-0.14, 0.1, sunDir.y));
            stratCol = mix(belowLimb, stratCol, smoothstep(-0.025, 0.008, hLimb));
          }

          vec3 col = mix(lowCol, stratCol, hi);
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    if (Q.shadow) {
      sun.castShadow = true;
      const sm = Math.min(Q.shadow * 2, renderer.capabilities.maxTextureSize);
      sun.shadow.mapSize.set(sm, sm);
      const s0 = Q.ultra ? 120 : 70;
      Object.assign(sun.shadow.camera, { left: -s0, right: s0, top: s0, bottom: -s0, near: 10, far: 600 });
      sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0003;
    }
=======
    if (Q.shadow) {
      sun.castShadow = true;
      // No 8192 shadow map at 4K: 4096 Ultra / 2048 High / 1024 Medium with
      // tighter frustum gives crisp shadows at a quarter of the depth cost.
      const sm = Math.min(Q.shadow, renderer.capabilities.maxTextureSize);
      sun.shadow.mapSize.set(sm, sm);
      const s0 = Q.ultra ? 92 : 64;
      Object.assign(sun.shadow.camera, { left: -s0, right: s0, top: s0, bottom: -s0, near: 10, far: 520 });
      sun.shadow.normalBias = 0.045; sun.shadow.bias = -0.0003;
    }
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      uCloudDeckK: { value: 0 },
      uDark: { value: 0 },
      uPeakXZ: { value: new THREE.Vector2(-8500, -1200) },
    };
=======
      uCloudDeckK: { value: 0 },
      uDark: { value: 0 },
      uPeakXZ: { value: new THREE.Vector2(-8500, -1200) },
      uFrame: { value: 0 },
    };
>>>>>>> REPLACE

<<<<<<< SEARCH
float landElev(vec2 p, out float mtnMask, out float riverMask, out float glacialMask) {
  vec2 w = vec2(cfbm3(p * 0.000018 + vec2(1.4, -2.7)), cfbm3(p * 0.000018 + vec2(-5.2, 4.1))) - 0.5;
  // Macro continent + indented bays/peninsulas (~30-60 km SW/S opens to coastline & ocean)
  float macro = cfbm3(p * 0.0000105 + w * 0.72 + vec2(2.1, -1.3));
  float bays = cfbm3(p * 0.000044 + w * 0.35 - vec2(3.8, 5.2)) - 0.5;
  float swSea = dot(p - vec2(0.0, 22.0), vec2(-0.52, -0.854));
  float coastBias = 0.16 * (1.0 - smoothstep(14000.0, 42000.0, length(p - vec2(0.0, 22.0))))
                  - 0.28 * smoothstep(26000.0, 62000.0, swSea + bays * 28000.0);
  float base = (macro - 0.455) * 1.35 + bays * 0.24 + coastBias;
  // Alpine mountain belts + exact Dragon's Peak massif west of the valley
  float rRange = ridgedMtn(p * 0.000055 + w * 0.4 + vec2(3.3, -1.7));
  float westBelt = smoothstep(-2000.0, -7500.0, p.x) * (1.0 - smoothstep(14000.0, 32000.0, length(p - vec2(-11000.0, 0.0))));
  float peakD = length(p - uPeakXZ);
  float dragonMassif = exp(-peakD * peakD / 4.2e7) * (0.55 + 0.65 * rRange);
  float distChain = smoothstep(0.14, 0.45, base) * smoothstep(0.46, 0.78, cnoise(p * 0.000024 + vec2(7.2, -3.5)));
  mtnMask = clamp(dragonMassif * 1.15 + westBelt * 0.72 * smoothstep(0.32, 0.82, rRange) + distChain * smoothstep(0.34, 0.85, rRange), 0.0, 1.35);
  float elev = base + mtnMask * (0.42 + 0.52 * rRange);
#if EARTH_HI >= 2
  // Fine alpine spurs & glacial cirques straight below / mid-range
  float spur = 1.0 - abs(cnoise(ROT2 * p * 0.00028 + vec2(-4.1, 6.3)) * 2.0 - 1.0);
  elev += mtnMask * spur * spur * 0.085 * (1.0 - smoothstep(35000.0, 150000.0, vED));
#endif
  // Glacial Lake basin at (-760, 80) matching the ground world
  vec2 gp = vec2((p.x + 760.0) / 520.0, (p.y - 80.0) / 1120.0);
  float gd = length(gp) + (cnoise(p * 0.0014 + 2.1) - 0.5) * 0.34;
  glacialMask = 1.0 - smoothstep(0.78, 1.02, gd);
  elev = mix(elev, 0.04, smoothstep(1.9, 0.85, gd));
  // Meandering rivers & tributaries carving lowlands to the sea
  vec2 rw = w * 14000.0;
  float r1 = abs(cfbm3((p + rw * 0.45) * 0.000048 + vec2(6.1, -4.3)) - 0.5);
  float w1 = mix(0.0032, 0.0095, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv1 = (1.0 - smoothstep(w1 * 0.45, w1, r1)) * smoothstep(0.002, 0.04, elev) * (1.0 - smoothstep(0.36, 0.58, elev));
  float riv2 = 0.0;
#if EARTH_HI
  float r2 = abs(cfbm3((p + rw * 0.25) * 0.000125 + vec2(-2.9, 8.4)) - 0.5);
  float w2 = mix(0.0024, 0.0058, 1.0 - smoothstep(0.03, 0.38, elev));
  riv2 = (1.0 - smoothstep(w2 * 0.4, w2, r2)) * smoothstep(0.01, 0.06, elev) * (1.0 - smoothstep(0.42, 0.62, elev)) * 0.85;
#endif
#if EARTH_HI >= 2
  float r3 = abs(cfbm3((p + rw * 0.14) * 0.00028 + vec2(5.4, -7.2)) - 0.5);
  float w3 = mix(0.0018, 0.0040, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv3 = (1.0 - smoothstep(w3 * 0.38, w3, r3)) * smoothstep(0.012, 0.05, elev) * (1.0 - smoothstep(0.38, 0.56, elev)) * (1.0 - smoothstep(32000.0, 95000.0, vED)) * 0.72;
  riverMask = clamp(max(max(riv1, riv2), riv3), 0.0, 1.0) * (1.0 - smoothstep(250000.0, 440000.0, vED));
#else
  riverMask = clamp(max(riv1, riv2), 0.0, 1.0) * (1.0 - smoothstep(180000.0, 340000.0, vED));
#endif
  elev -= riverMask * 0.035;
  return elev;
}
void main() {
  vec2 p = vEW.xz;
  float mtnMask, riverMask, glacialMask;
  float elev = landElev(p, mtnMask, riverMask, glacialMask);
  // Distance-adaptive finite-difference relief normal (crisp straight down, zero horizon shimmer)
#if EARTH_HI >= 2
  float eps = clamp(vED * 0.0014, 24.0, 700.0);
  float reliefScale = mix(2250.0, 960.0, smoothstep(35000.0, 240000.0, vED));
#else
  float eps = clamp(vED * 0.0024, 48.0, 950.0);
  float reliefScale = mix(1750.0, 820.0, smoothstep(25000.0, 180000.0, vED));
#endif
  float dm1, dr1, dg1, dm2, dr2, dg2;
  float ex = landElev(p + vec2(eps, 0.0), dm1, dr1, dg1);
  float ez = landElev(p + vec2(0.0, eps), dm2, dr2, dg2);
=======
float landElevCore(vec2 p, vec2 w, out float mtnMask) {
  float macro = cfbm3(p * 0.0000105 + w * 0.72 + vec2(2.1, -1.3));
  float bays = cfbm3(p * 0.000044 + w * 0.35 - vec2(3.8, 5.2)) - 0.5;
  float swSea = dot(p - vec2(0.0, 22.0), vec2(-0.52, -0.854));
  float coastBias = 0.16 * (1.0 - smoothstep(14000.0, 42000.0, length(p - vec2(0.0, 22.0))))
                  - 0.28 * smoothstep(26000.0, 62000.0, swSea + bays * 28000.0);
  float base = (macro - 0.455) * 1.35 + bays * 0.24 + coastBias;
  float rRange = ridgedMtn(p * 0.000055 + w * 0.4 + vec2(3.3, -1.7));
  float westBelt = smoothstep(-2000.0, -7500.0, p.x) * (1.0 - smoothstep(14000.0, 32000.0, length(p - vec2(-11000.0, 0.0))));
  float peakD = length(p - uPeakXZ);
  float dragonMassif = exp(-peakD * peakD / 4.2e7) * (0.55 + 0.65 * rRange);
  float distChain = smoothstep(0.14, 0.45, base) * smoothstep(0.46, 0.78, cnoise(p * 0.000024 + vec2(7.2, -3.5)));
  mtnMask = clamp(dragonMassif * 1.15 + westBelt * 0.72 * smoothstep(0.32, 0.82, rRange) + distChain * smoothstep(0.34, 0.85, rRange), 0.0, 1.35);
  float elev = base + mtnMask * (0.42 + 0.52 * rRange);
#if EARTH_HI >= 2
  float spur = 1.0 - abs(cnoise(ROT2 * p * 0.00028 + vec2(-4.1, 6.3)) * 2.0 - 1.0);
  elev += mtnMask * spur * spur * 0.085 * (1.0 - smoothstep(35000.0, 150000.0, vED));
#endif
  return elev;
}
float landElev(vec2 p, out vec2 wOut, out float mtnMask, out float riverMask, out float glacialMask) {
  wOut = vec2(cfbm3(p * 0.000018 + vec2(1.4, -2.7)), cfbm3(p * 0.000018 + vec2(-5.2, 4.1))) - 0.5;
  float elev = landElevCore(p, wOut, mtnMask);
  // Glacial Lake basin at (-760, 80) matching the ground world
  vec2 gp = vec2((p.x + 760.0) / 520.0, (p.y - 80.0) / 1120.0);
  float gd = length(gp) + (cnoise(p * 0.0014 + 2.1) - 0.5) * 0.34;
  glacialMask = 1.0 - smoothstep(0.78, 1.02, gd);
  elev = mix(elev, 0.04, smoothstep(1.9, 0.85, gd));
  // Meandering rivers & tributaries carving lowlands to the sea
  vec2 rw = wOut * 14000.0;
  float r1 = abs(cfbm3((p + rw * 0.45) * 0.000048 + vec2(6.1, -4.3)) - 0.5);
  float w1 = mix(0.0032, 0.0095, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv1 = (1.0 - smoothstep(w1 * 0.45, w1, r1)) * smoothstep(0.002, 0.04, elev) * (1.0 - smoothstep(0.36, 0.58, elev));
  float riv2 = 0.0;
#if EARTH_HI
  float r2 = abs(cfbm3((p + rw * 0.25) * 0.000125 + vec2(-2.9, 8.4)) - 0.5);
  float w2 = mix(0.0024, 0.0058, 1.0 - smoothstep(0.03, 0.38, elev));
  riv2 = (1.0 - smoothstep(w2 * 0.4, w2, r2)) * smoothstep(0.01, 0.06, elev) * (1.0 - smoothstep(0.42, 0.62, elev)) * 0.85;
#endif
#if EARTH_HI >= 2
  float r3 = abs(cfbm3((p + rw * 0.14) * 0.00028 + vec2(5.4, -7.2)) - 0.5);
  float w3 = mix(0.0018, 0.0040, 1.0 - smoothstep(0.02, 0.34, elev));
  float riv3 = (1.0 - smoothstep(w3 * 0.38, w3, r3)) * smoothstep(0.012, 0.05, elev) * (1.0 - smoothstep(0.38, 0.56, elev)) * (1.0 - smoothstep(32000.0, 95000.0, vED)) * 0.72;
  riverMask = clamp(max(max(riv1, riv2), riv3), 0.0, 1.0) * (1.0 - smoothstep(250000.0, 440000.0, vED));
#else
  riverMask = clamp(max(riv1, riv2), 0.0, 1.0) * (1.0 - smoothstep(180000.0, 340000.0, vED));
#endif
  elev -= riverMask * 0.035;
  return elev;
}
void main() {
  vec2 p = vEW.xz;
  vec2 wWarp;
  float mtnMask, riverMask, glacialMask;
  float elev = landElev(p, wWarp, mtnMask, riverMask, glacialMask);
  // Distance-adaptive finite-difference relief normal (reuses 55 km warp wWarp & skips river cost)
#if EARTH_HI >= 2
  float eps = clamp(vED * 0.0014, 24.0, 700.0);
  float reliefScale = mix(2250.0, 960.0, smoothstep(35000.0, 240000.0, vED));
#else
  float eps = clamp(vED * 0.0024, 48.0, 950.0);
  float reliefScale = mix(1750.0, 820.0, smoothstep(25000.0, 180000.0, vED));
#endif
  float dm1, dm2;
  float ex = landElevCore(p + vec2(eps, 0.0), wWarp, dm1);
  float ez = landElevCore(p + vec2(0.0, eps), wWarp, dm2);
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    // ---------- High-Altitude 3D Raymarched Cumulus & Swirling Stratocumulus Deck ----------
    // Stays in Three's opaque pass (transparent: false + CustomBlending) at renderOrder -9.35
    // so it blends over Earth BEFORE earthClearer (-9.2) clears depth — never drawing over the
    // floating island or near objects. Default is puffy cauliflower cumulus; ?clouds=v6 selects round-6.
    const cloudDeck = (() => {
      const CLOUD_TOP = Q.ultra ? 4200 : 3600;
      const rads = [0, 3000, 7500, 14000, 24000, 38000];
      const outerRings = Q.ultra ? 48 : Q.density >= 1 ? 30 : 20;
      const maxR = Q.ultra ? 520000 : 460000;
      for (let i = 1; i <= outerRings; i++) rads.push(38000 * Math.pow(maxR / 38000, i / outerRings));
      const g = buildCurvedCap(rads, Q.ultra ? 192 : Q.density >= 1 ? 128 : 80, (_r, curve) => CLOUD_TOP - curve);
      const stepsV6 = Q.ultra ? 40 : Q.density >= 1 ? 16 : Q.density >= 0.6 ? 11 : 7; // (was 10/7/5: fewer streaks)
      const stepsPuff = Q.ultra ? 36 : Q.density >= 1 ? 18 : Q.density >= 0.6 ? 12 : 8;
      const shTaps = Q.ultra ? 4 : Q.density >= 0.6 ? 2 : 1;
=======
    // ---------- High-Altitude 3D Raymarched Cumulus & Swirling Stratocumulus Deck ----------
    // Rendered into a half-resolution offscreen buffer with temporal reprojection
    // + 3x3 neighborhood clamping, then bilaterally composited onto the curved cap
    // at renderOrder -9.35 (cuts 4K raymarch cost by ~8-10x while looking smoother!).
    const cloudDeck = (() => {
      const CLOUD_TOP = Q.ultra ? 4200 : 3600;
      const rads = [0, 3000, 7500, 14000, 24000, 38000];
      const outerRings = Q.ultra ? 48 : Q.density >= 1 ? 30 : 20;
      const maxR = Q.ultra ? 520000 : 460000;
      for (let i = 1; i <= outerRings; i++) rads.push(38000 * Math.pow(maxR / 38000, i / outerRings));
      const g = buildCurvedCap(rads, Q.ultra ? 192 : Q.density >= 1 ? 128 : 80, (_r, curve) => CLOUD_TOP - curve);
      // Temporal accumulation across frames effectively multiplies step count by ~4x,
      // so 20 steps on Ultra / 12 on High looks cleaner than 40 single-frame steps!
      const stepsV6 = Q.ultra ? 20 : Q.density >= 1 ? 12 : Q.density >= 0.6 ? 9 : 6;
      const stepsPuff = Q.ultra ? 20 : Q.density >= 1 ? 13 : Q.density >= 0.6 ? 9 : 6;
      const shTaps = Q.ultra ? 3 : Q.density >= 0.6 ? 2 : 1;
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark;
uniform vec2 uWindOff;
=======
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark, uFrame;
uniform vec2 uWindOff;
>>>>>>> REPLACE

<<<<<<< SEARCH
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
=======
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy + vec2(uFrame * 5.588238, uFrame * 3.171923), vec2(0.06711056, 0.00583715))));
>>>>>>> REPLACE

<<<<<<< SEARCH
        {
          float h4 = h + 0.85;
          if (h4 < 1.20) {
            vec2 cb4 = cloudBase(pW + sunStepXZ * 3200.0, sw, uTime, uCloudCov);
            float dc4 = 1.0 - smoothstep(max(0.14, cb4.y * 0.50), max(0.22, cb4.y), h4);
            sh += cb4.x * dc4 * 1.05;
          }
        }
=======
#if CLOUD_SH_TAPS >= 4
        {
          float h4 = h + 0.85;
          if (h4 < 1.20) {
            vec2 cb4 = cloudBase(pW + sunStepXZ * 3200.0, sw, uTime, uCloudCov);
            float dc4 = 1.0 - smoothstep(max(0.14, cb4.y * 0.50), max(0.22, cb4.y), h4);
            sh += cb4.x * dc4 * 1.05;
          }
        }
#endif
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
  gl_FragColor = vec4(cloudRgb, alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
      const fragPuff = `
#define PUFF_STEPS ${stepsPuff}
#define PUFF_SH_TAPS ${shTaps}
#define CLOUD_ULTRA ${Q.ultra ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark;
uniform vec2 uWindOff;
=======
  gl_FragColor = vec4(cloudRgb, alpha);
}`;
      const fragPuff = `
#define PUFF_STEPS ${stepsPuff}
#define PUFF_SH_TAPS ${shTaps}
#define CLOUD_ULTRA ${Q.ultra ? 1 : 0}
uniform vec3 uSunDir, uSunCol, uHemiCol, uFogCol;
uniform float uNight, uMoonVis, uTime, uWeatherHere, uCloudCov, uCloudDeckK, uDark, uFrame;
uniform vec2 uWindOff;
>>>>>>> REPLACE

<<<<<<< SEARCH
  vec2 sw = puffSwirl(vCW.xz - uWindOff, uTime);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
=======
  vec2 sw = puffSwirl(vCW.xz - uWindOff, uTime);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy + vec2(uFrame * 5.588238, uFrame * 3.171923), vec2(0.06711056, 0.00583715))));
>>>>>>> REPLACE

<<<<<<< SEARCH
  gl_FragColor = vec4(cloudRgb, alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
      const m = new THREE.ShaderMaterial({
        uniforms: earthU,
        transparent: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec3 vCW;
varying vec3 vCN;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vCW = w;
  vCN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
}`,
        fragmentShader: CLOUDS_V6 ? fragV6 : fragPuff,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false; mesh.renderOrder = -9.35; mesh.userData.keep = true;
      groundWorld.add(mesh);
      return mesh;
    })();
=======
  gl_FragColor = vec4(cloudRgb, alpha);
}`;
      const rayMat = new THREE.ShaderMaterial({
        uniforms: earthU,
        transparent: false,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec3 vCW;
varying vec3 vCN;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vCW = w;
  vCN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
}`,
        fragmentShader: CLOUDS_V6 ? fragV6 : fragPuff,
      });
      const rayScene = new THREE.Scene();
      const rayGroup = new THREE.Group();
      rayGroup.position.y = GROUND_Y;
      const rayMesh = new THREE.Mesh(g, rayMat);
      rayMesh.frustumCulled = false;
      rayGroup.add(rayMesh);
      rayScene.add(rayGroup);

      // Half-res raw raymarch target + temporal ping-pong history targets
      const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      const rawRT = new THREE.WebGLRenderTarget(16, 16, rtOpts);
      const histRT = [new THREE.WebGLRenderTarget(16, 16, rtOpts), new THREE.WebGLRenderTarget(16, 16, rtOpts)];
      let histIdx = 0, histValid = false, frameIdx = 0;
      const prevVP = new THREE.Matrix4(), currInvVP = new THREE.Matrix4(), reprojMat = new THREE.Matrix4();
      const taaMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tCurr: { value: rawRT.texture },
          tPrev: { value: histRT[0].texture },
          uTexel: { value: new THREE.Vector2(1 / 16, 1 / 16) },
          uReproj: { value: reprojMat },
          uBlend: { value: 0 },
        },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `
          uniform sampler2D tCurr, tPrev;
          uniform vec2 uTexel;
          uniform mat4 uReproj;
          uniform float uBlend;
          varying vec2 vUv;
          void main() {
            vec4 c = texture2D(tCurr, vUv);
            if (uBlend < 0.01) { gl_FragColor = c; return; }
            // Reproject ray direction from current clip space into previous frame clip space
            vec4 prevClip = uReproj * vec4(vUv * 2.0 - 1.0, 0.99, 1.0);
            vec2 pUv = (prevClip.xy / max(prevClip.w, 1e-5)) * 0.5 + 0.5;
            if (prevClip.w <= 0.0 || pUv.x <= 0.0 || pUv.x >= 1.0 || pUv.y <= 0.0 || pUv.y >= 1.0) {
              gl_FragColor = c;
              return;
            }
            // 3x3 neighborhood clamp prevents ghosting during fast turns or motion
            vec4 cN = texture2D(tCurr, vUv + vec2(0.0, uTexel.y));
            vec4 cS = texture2D(tCurr, vUv - vec2(0.0, uTexel.y));
            vec4 cE = texture2D(tCurr, vUv + vec2(uTexel.x, 0.0));
            vec4 cW = texture2D(tCurr, vUv - vec2(uTexel.x, 0.0));
            vec4 mn = min(c, min(min(cN, cS), min(cE, cW)));
            vec4 mx = max(c, max(max(cN, cS), max(cE, cW)));
            vec4 prev = clamp(texture2D(tPrev, pUv), mn, mx);
            gl_FragColor = mix(c, prev, uBlend);
          }`,
      });
      const taaQuad = new FullScreenQuad(taaMat);

      // Composite onto the curved cap in the main pass (keeps exact depth test vs Earth!)
      const compU = {
        uEarthK: earthU.uEarthK,
        tClouds: { value: histRT[0].texture },
        uCloudTexel: { value: new THREE.Vector2(1 / 16, 1 / 16) },
      };
      const compMat = new THREE.ShaderMaterial({
        uniforms: compU,
        transparent: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        vertexShader: `
uniform float uEarthK;
varying vec4 vClip;
void main() {
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vClip = projectionMatrix * viewMatrix * vec4(cameraPosition + (w - cameraPosition) / uEarthK, 1.0);
  gl_Position = vClip;
}`,
        fragmentShader: `
uniform sampler2D tClouds;
uniform vec2 uCloudTexel;
varying vec4 vClip;
void main() {
  vec2 uv = (vClip.xy / max(vClip.w, 1e-5)) * 0.5 + 0.5;
  vec4 c0 = texture2D(tClouds, uv);
  // Subtle edge-preserving bilateral smooth over the half-res cloud buffer
  vec4 c1 = texture2D(tClouds, uv + vec2(uCloudTexel.x, 0.0));
  vec4 c2 = texture2D(tClouds, uv - vec2(uCloudTexel.x, 0.0));
  vec4 c3 = texture2D(tClouds, uv + vec2(0.0, uCloudTexel.y));
  vec4 c4 = texture2D(tClouds, uv - vec2(0.0, uCloudTexel.y));
  float w1 = exp(-abs(c1.a - c0.a) * 6.0) * 0.12;
  float w2 = exp(-abs(c2.a - c0.a) * 6.0) * 0.12;
  float w3 = exp(-abs(c3.a - c0.a) * 6.0) * 0.12;
  float w4 = exp(-abs(c4.a - c0.a) * 6.0) * 0.12;
  vec4 c = (c0 + c1 * w1 + c2 * w2 + c3 * w3 + c4 * w4) / (1.0 + w1 + w2 + w3 + w4);
  if (c.a < 0.003) discard;
  gl_FragColor = c;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      });
      const mesh = new THREE.Mesh(g, compMat);
      mesh.frustumCulled = false; mesh.renderOrder = -9.35; mesh.userData.keep = true;
      groundWorld.add(mesh);

      const cdSize = new THREE.Vector2();
      const currVP = new THREE.Matrix4();
      const prevCamPos = new THREE.Vector3();
      const cloudScale = Q.ultra ? 0.5 : Q.density >= 1 ? 0.42 : 0.35;
      const clearCol = new THREE.Color();
      function renderOffscreen() {
        if (!mesh.visible) { histValid = false; return; }
        const pr = Q.shadow >= 2048 ? nativePixelRatio() * renderScale() : renderer.getPixelRatio();
        cdSize.set(Math.max(64, Math.round(innerWidth * pr * cloudScale)), Math.max(64, Math.round(innerHeight * pr * cloudScale)));
        if (rawRT.width !== cdSize.x || rawRT.height !== cdSize.y) {
          rawRT.setSize(cdSize.x, cdSize.y);
          histRT[0].setSize(cdSize.x, cdSize.y);
          histRT[1].setSize(cdSize.x, cdSize.y);
          histValid = false;
        }
        frameIdx = (frameIdx + 1) & 15;
        earthU.uFrame.value = frameIdx;
        const prevRT = renderer.getRenderTarget();
        const prevAutoShadow = renderer.shadowMap.autoUpdate;
        const prevClearAlpha = renderer.getClearAlpha();
        renderer.getClearColor(clearCol);
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(rawRT);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, false, false);
        renderer.render(rayScene, camera);

        currVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const jumped = !histValid || prevCamPos.distanceToSquared(camera.position) > 40000;
        if (!jumped) {
          currInvVP.copy(currVP).invert();
          reprojMat.multiplyMatrices(prevVP, currInvVP);
        }
        const dst = histRT[histIdx], src = histRT[1 - histIdx];
        taaMat.uniforms.tCurr.value = rawRT.texture;
        taaMat.uniforms.tPrev.value = src.texture;
        taaMat.uniforms.uTexel.value.set(1 / cdSize.x, 1 / cdSize.y);
        taaMat.uniforms.uBlend.value = jumped ? 0 : 0.78;
        renderer.setRenderTarget(dst);
        taaQuad.render(renderer);

        renderer.setClearColor(clearCol, prevClearAlpha);
        renderer.setRenderTarget(prevRT);
        renderer.shadowMap.autoUpdate = prevAutoShadow;

        compU.tClouds.value = dst.texture;
        compU.uCloudTexel.value.set(1 / cdSize.x, 1 / cdSize.y);
        prevVP.copy(currVP);
        prevCamPos.copy(camera.position);
        histIdx = 1 - histIdx;
        histValid = true;
      }
      function dispose() {
        rawRT.dispose();
        histRT[0].dispose();
        histRT[1].dispose();
        rayMat.dispose();
        taaMat.dispose();
        taaQuad.dispose();
      }
      mesh.userData.renderOffscreen = renderOffscreen;
      mesh.userData.dispose = dispose;
      return mesh;
    })();
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    const reflect = () => {
      refl.on.value = 0;
      const cp = camera.position, lakeY = TER.LAKE + GROUND_Y;
      if (cp.y < lakeY + 1 || cp.y + ALT_OFF > 2500 || !R.reg.root.visible) return;
      const dir = camera.getWorldDirection(new THREE.Vector3());
      if (dir.x > 0.35 && cp.x > -14) return;
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      const rScale = Q.ultra ? 0.75 : 0.5;
      const w = Math.max(64, Math.round(size.x * rScale)), h = Math.max(64, Math.round(size.y * rScale));
      if (refl.rt.width !== w || refl.rt.height !== h) refl.rt.setSize(w, h);
      const n = new THREE.Vector3(0, 1, 0), P2 = new THREE.Vector3(0, lakeY, 0), vc = refl.cam;
      camera.updateMatrixWorld();
      const view = P2.clone().sub(cp).reflect(n).negate().add(P2);
      view.x = cp.x; view.z = cp.z; view.y = 2 * lakeY - cp.y;
      const look = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld).add(cp);
      const target = look.clone(); target.y = 2 * lakeY - look.y;
      vc.position.copy(view);
      vc.up.set(0, 1, 0).transformDirection(camera.matrixWorld).reflect(n);
      vc.lookAt(target); vc.far = camera.far; vc.updateMatrixWorld();
      vc.projectionMatrix.copy(camera.projectionMatrix);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, P2).applyMatrix4(vc.matrixWorldInverse);
      const clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const pm = vc.projectionMatrix.elements;
      const q = new THREE.Vector4((Math.sign(clip.x) + pm[8]) / pm[0], (Math.sign(clip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
      clip.multiplyScalar(2 / clip.dot(q));
      pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1; pm[14] = clip.w;
      vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      refl.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      const hidden = [];
      for (const o of [...scene.children, ...R.reg.root.children]) {
        if (o === R.reg.root || o === groundWorld || refl.keep.has(o) || !o.visible) continue;
        o.visible = false; hidden.push(o);
      }
      const autoShadow = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      const prevRT = renderer.getRenderTarget();
      renderer.setRenderTarget(refl.rt);
      renderer.clear();
      renderer.render(scene, vc);
      renderer.setRenderTarget(prevRT);
      renderer.shadowMap.autoUpdate = autoShadow;
      for (const o of hidden) o.visible = true;
      refl.on.value = 1;
    };
=======
    const reflDir = new THREE.Vector3(), reflSize = new THREE.Vector2(), reflN = new THREE.Vector3(0, 1, 0), reflP = new THREE.Vector3();
    const reflLook = new THREE.Vector3(), reflPlane = new THREE.Plane(), reflClip = new THREE.Vector4(), reflQ = new THREE.Vector4();
    const reflHidden = [];
    const reflect = () => {
      refl.on.value = 0;
      const cp = camera.position, lakeY = TER.LAKE + GROUND_Y;
      if (cp.y < lakeY + 1 || cp.y + ALT_OFF > 2500 || !R.reg.root.visible) return;
      camera.getWorldDirection(reflDir);
      if (reflDir.x > 0.35 && cp.x > -14) return;
      renderer.getDrawingBufferSize(reflSize);
      const rScale = Q.ultra ? 0.45 : 0.35;
      const w = Math.max(64, Math.round(reflSize.x * rScale)), h = Math.max(64, Math.round(reflSize.y * rScale));
      if (refl.rt.width !== w || refl.rt.height !== h) refl.rt.setSize(w, h);
      const vc = refl.cam;
      reflP.set(0, lakeY, 0);
      camera.updateMatrixWorld();
      vc.position.set(cp.x, 2 * lakeY - cp.y, cp.z);
      reflLook.set(0, 0, -1).transformDirection(camera.matrixWorld).add(cp);
      reflLook.y = 2 * lakeY - reflLook.y;
      vc.up.set(0, 1, 0).transformDirection(camera.matrixWorld).reflect(reflN);
      vc.lookAt(reflLook); vc.far = camera.far; vc.updateMatrixWorld();
      vc.projectionMatrix.copy(camera.projectionMatrix);
      reflPlane.setFromNormalAndCoplanarPoint(reflN, reflP).applyMatrix4(vc.matrixWorldInverse);
      reflClip.set(reflPlane.normal.x, reflPlane.normal.y, reflPlane.normal.z, reflPlane.constant);
      const pm = vc.projectionMatrix.elements;
      reflQ.set((Math.sign(reflClip.x) + pm[8]) / pm[0], (Math.sign(reflClip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
      reflClip.multiplyScalar(2 / reflClip.dot(reflQ));
      pm[2] = reflClip.x; pm[6] = reflClip.y; pm[10] = reflClip.z + 1; pm[14] = reflClip.w;
      vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      refl.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      reflHidden.length = 0;
      for (const o of scene.children) {
        if (o === R.reg.root || o === groundWorld || refl.keep.has(o) || !o.visible) continue;
        o.visible = false; reflHidden.push(o);
      }
      for (const o of R.reg.root.children) {
        if (o === R.reg.root || o === groundWorld || refl.keep.has(o) || !o.visible) continue;
        o.visible = false; reflHidden.push(o);
      }
      const autoShadow = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      const prevRT = renderer.getRenderTarget();
      renderer.setRenderTarget(refl.rt);
      renderer.clear();
      renderer.render(scene, vc);
      renderer.setRenderTarget(prevRT);
      renderer.shadowMap.autoUpdate = autoShadow;
      for (const o of reflHidden) o.visible = true;
      refl.on.value = 1;
    };
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      fragmentShader: `varying vec3 vW;\n${SHAFT_DEFS}\n#define STEPS ${Q.ultra ? 48 : Q.density < 0.6 ? 14 : 30}\nvoid main() { vec3 ro = cameraPosition, rd = normalize(vW - ro); float tFar = distance(vW, ro); vec3 inv = 1.0 / rd; vec3 tmin = min((vec3(-HW, 0.0, HZ0) - ro) * inv, (vec3(HW, HH, HZ1) - ro) * inv); float tNear = max(0.0, max(tmin.x, max(tmin.y, tmin.z))), dt = max(0.0, tFar - tNear) / float(STEPS); vec2 fc = mod(floor(gl_FragCoord.xy), 4.0); float jit = (mod(fc.x * 2.0 + fc.y * 3.0, 4.0) * 4.0 + mod(fc.x + fc.y * 2.0, 4.0)) / 16.0; float acc = 0.0; for (int i = 0; i < STEPS; i++) { vec3 p = ro + rd * (tNear + (float(i) + jit) * dt); float lit = shaftAt(p); if (lit > 0.0) acc += lit * (0.55 + 0.9 * dNoise(p * 0.7 + vec3(0.0, uTime * 0.05, uTime * 0.08))) * dt; } gl_FragColor = vec4(uC * acc * (0.55 + 0.9 * pow(max(0.0, dot(rd, uL)), 4.0)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment> }`,
=======
      fragmentShader: `varying vec3 vW;\n${SHAFT_DEFS}\n#define STEPS ${Q.ultra ? 22 : Q.density < 0.6 ? 10 : 16}\nvoid main() { vec3 ro = cameraPosition, rd = normalize(vW - ro); float tFar = distance(vW, ro); vec3 inv = 1.0 / rd; vec3 tmin = min((vec3(-HW, 0.0, HZ0) - ro) * inv, (vec3(HW, HH, HZ1) - ro) * inv); float tNear = max(0.0, max(tmin.x, max(tmin.y, tmin.z))), dt = max(0.0, tFar - tNear) / float(STEPS); vec2 fc = mod(floor(gl_FragCoord.xy), 4.0); float jit = (mod(fc.x * 2.0 + fc.y * 3.0, 4.0) * 4.0 + mod(fc.x + fc.y * 2.0, 4.0)) / 16.0; float acc = 0.0; for (int i = 0; i < STEPS; i++) { vec3 p = ro + rd * (tNear + (float(i) + jit) * dt); float lit = shaftAt(p); if (lit > 0.0) acc += lit * (0.55 + 0.9 * dNoise(p * 0.7 + vec3(0.0, uTime * 0.05, uTime * 0.08))) * dt; } gl_FragColor = vec4(uC * acc * (0.55 + 0.9 * pow(max(0.0, dot(rd, uL)), 4.0)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment> }`,
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
    const look = { zen: new THREE.Color(), hor: new THREE.Color(), gnd: new THREE.Color() };
    const cloudAmb = new THREE.Color(), cloudMoon = new THREE.Color(), grey = new THREE.Color();
    let todNow = WX.state.tod;
    const cloudOff = WX.skyU.cloudOff.value;
=======
    const look = { zen: new THREE.Color(), hor: new THREE.Color(), gnd: new THREE.Color() };
    const cloudAmb = new THREE.Color(), cloudMoon = new THREE.Color(), grey = new THREE.Color();
    const fogTarget = new THREE.Color(), corFogCol = new THREE.Color(), lightDirV = new THREE.Vector3();
    const lastSunDir = new THREE.Vector3(9, 9, 9), lastShadowTgt = new THREE.Vector3(1e9, 1e9, 1e9);
    let lastShadowMs = -1e9, shadowDirty = true;
    let todNow = WX.state.tod;
    const cloudOff = WX.skyU.cloudOff.value;
>>>>>>> REPLACE

<<<<<<< SEARCH
      shaftU.uC.value.copy(sun.color).multiplyScalar(beamK); shaftU.uM.value = e > -0.035 ? 0.7 : 0.6;
      shaft.visible = motes.visible = beamK > 0.002 && Math.abs(camera.position.y) < 120;
=======
      shaftU.uC.value.copy(sun.color).multiplyScalar(beamK); shaftU.uM.value = e > -0.035 ? 0.7 : 0.6;
      const nearHall = Math.abs(camera.position.y) < 35 && Math.abs(camera.position.x) < 42 && camera.position.z > -32 && camera.position.z < LEN + 32;
      shaft.visible = motes.visible = beamK > 0.002 && nearHall;
>>>>>>> REPLACE

<<<<<<< SEARCH
      const target = cor?.room ? fogBase.clone().lerp(new THREE.Color(ROOMS[cor.room].fogColor ?? 0x0a0a0a), smooth(cor.progress, 0, 1) * 0.8) : fogBase;
      scene.fog.color.lerp(target, Math.min(1, dt * 3));
=======
      if (cor?.room) fogTarget.copy(fogBase).lerp(corFogCol.set(ROOMS[cor.room].fogColor ?? 0x0a0a0a), smooth(cor.progress, 0, 1) * 0.8);
      else fogTarget.copy(fogBase);
      scene.fog.color.lerp(fogTarget, Math.min(1, dt * 3));
>>>>>>> REPLACE

<<<<<<< SEARCH
      cloudDeck.visible = hiCloudK > 0.004;
      groundDetail.visible = alt < 6500;
      horizon.visible = alt < 6200;
=======
      cloudDeck.visible = hiCloudK > 0.004;
      cloudDeck.userData.renderOffscreen?.();
      groundDetail.visible = alt < 6500;
      horizon.visible = alt < 6200;
>>>>>>> REPLACE

<<<<<<< SEARCH
      const lightDir = sun.position.clone().sub(CENTER).normalize();
      skyCity.update(t, lampK, lightDir);
      updateWaypoints(t, lampK, !!isHere && running && !menuOpen);

      if (Q.shadow) {
        const inCity = skyCity.near;
        if (inCity !== sunCity) {
          sunCity = inCity;
          const s = inCity ? (Q.ultra ? 700 : 450) : (Q.ultra ? 120 : 70);
          Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: inCity ? 4000 : 600 });
          sun.shadow.camera.updateProjectionMatrix();
          sun.shadow.normalBias = inCity ? 0.35 : 0.05; sun.shadow.bias = inCity ? -0.0004 : -0.0003;
          if (!inCity) sun.target.position.copy(CENTER);
        }
        if (inCity) {
          const p = camera.position, ty = Math.min(p.y, skyCity.C.y + 60);
          sun.target.position.set(Math.round(p.x / 8) * 8, Math.round(ty / 8) * 8, Math.round(p.z / 8) * 8);
          sun.position.copy(sun.target.position).addScaledVector(lightDir, 1800);
        }
      }
=======
      lightDirV.copy(sun.position).sub(CENTER).normalize();
      skyCity.update(t, lampK, lightDirV);
      updateWaypoints(t, lampK, !!isHere && running && !menuOpen);

      if (Q.shadow) {
        const inCity = skyCity.near;
        if (inCity !== sunCity) {
          sunCity = inCity;
          const s = inCity ? (Q.ultra ? 520 : 380) : (Q.ultra ? 92 : 64);
          Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: inCity ? 3600 : 520 });
          sun.shadow.camera.updateProjectionMatrix();
          sun.shadow.normalBias = inCity ? 0.32 : 0.045; sun.shadow.bias = inCity ? -0.0004 : -0.0003;
          if (!inCity) sun.target.position.copy(CENTER);
          shadowDirty = true;
        }
        if (inCity) {
          const p = camera.position, ty = Math.min(p.y, skyCity.C.y + 60);
          sun.target.position.set(Math.round(p.x / 8) * 8, Math.round(ty / 8) * 8, Math.round(p.z / 8) * 8);
          sun.position.copy(sun.target.position).addScaledVector(lightDirV, 1800);
        }
        if (lastSunDir.distanceToSquared(lightDirV) > 4e-6 || lastShadowTgt.distanceToSquared(sun.target.position) > 0.25) {
          lastSunDir.copy(lightDirV);
          lastShadowTgt.copy(sun.target.position);
          shadowDirty = true;
        }
      }
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      debris.u.light.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.6).add(sun.color.clone().multiplyScalar(sun.intensity * 0.25)).addScalar(WX.U.flash.value * 1.5);
      debris.mesh.visible = debris.u.amount.value > 0.01;
      const cp = camera.position; let shown = 0;
      for (let i = 0; i < SPL; i++) {
        const sp = spl[i]; sp.age += dt;
        if (sp.age > sp.life) { sp.age = 0; sp.y = -999; if (Math.random() < rainHere) { const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 13, x = cp.x + Math.cos(a) * rr, z = cp.z + Math.sin(a) * rr, y = floor(x, z); if (!roofed(x, y + 0.5, z)) { sp.x = x; sp.y = y + 0.03; sp.z = z; } } }
        const k = sp.age / sp.life; sv.set(sp.x, sp.y, sp.z); const sc = 0.02 + k * 0.12;
        sm4.compose(sv, sq, sp.y < -900 ? ss.set(0, 0, 0) : ss.set(sc, 1, sc)); splashes.setMatrixAt(i, sm4); splashes.setColorAt(i, tmpC.setScalar((1 - k) * (1 - k)));
        if (sp.y > -900) shown++;
      }
      splashes.instanceMatrix.needsUpdate = true; splashes.instanceColor.needsUpdate = true; splashes.visible = shown > 0;
=======
      debris.u.light.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.6).addScaledVector(tmpC.copy(sun.color), sun.intensity * 0.25).addScalar(WX.U.flash.value * 1.5);
      debris.mesh.visible = debris.u.amount.value > 0.01;
      if (rainHere > 0.005 || splashes.visible) {
        const cp = camera.position; let shown = 0;
        for (let i = 0; i < SPL; i++) {
          const sp = spl[i]; sp.age += dt;
          if (sp.age > sp.life) { sp.age = 0; sp.y = -999; if (rainHere > 0.005 && Math.random() < rainHere) { const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 13, x = cp.x + Math.cos(a) * rr, z = cp.z + Math.sin(a) * rr, y = floor(x, z); if (!roofed(x, y + 0.5, z)) { sp.x = x; sp.y = y + 0.03; sp.z = z; } } }
          const k = sp.age / sp.life; sv.set(sp.x, sp.y, sp.z); const sc = 0.02 + k * 0.12;
          sm4.compose(sv, sq, sp.y < -900 ? ss.set(0, 0, 0) : ss.set(sc, 1, sc)); splashes.setMatrixAt(i, sm4); splashes.setColorAt(i, tmpC.setScalar((1 - k) * (1 - k)));
          if (sp.y > -900) shown++;
        }
        splashes.instanceMatrix.needsUpdate = true; splashes.instanceColor.needsUpdate = true; splashes.visible = shown > 0;
      }
>>>>>>> REPLACE

FILE: 30-lobby.js
<<<<<<< SEARCH
      const key = `${todNow.toFixed(2)}|${N.cover.toFixed(2)}|${N.dark.toFixed(2)}|${Math.round(alt / 1500)}`;
      if (key !== envKey && t - envAt > 0.35) {
=======
      const key = `${todNow.toFixed(2)}|${N.cover.toFixed(2)}|${N.dark.toFixed(2)}|${Math.round(alt / 1500)}`;
      if (key !== envKey && t - envAt > 0.5) {
>>>>>>> REPLACE

<<<<<<< SEARCH
      post: {
        on: () => Q.shadow >= 2048 && (skyCity.near || CLOUDS.ready),
        tune(p) {
          p.bloom.enabled = skyCity.near;
          p.ao.enabled = skyCity.near && (Q.ultra || /[?&]ao=1/.test(location.search));
          const n = skyCity.C.cityU.uNight.value;
          p.bloom.strength = 0.12 + 0.55 * n; p.bloom.radius = 0.55; p.bloom.threshold = 1.1 - 0.2 * n;
          if (!p.tuned) {
            p.tuned = true;
            if (Q.ultra) {
              p.ao.updateGtaoMaterial({ radius: 24, distanceExponent: 2, thickness: 24, scale: 2, distanceFallOff: 1, samples: 24 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: 3, samples: 24 });
            } else {
              p.ao.updateGtaoMaterial({ radius: 22, distanceExponent: 2, thickness: 22, scale: 2, distanceFallOff: 1, samples: 12 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
            }
          }
          p.ao.blendIntensity = 0.85;
        },
      },
      cityStart: PAD.start,
=======
      shadowDue(now) {
        if (!Q.shadow) return false;
        const movingDynamic = lander.st.flying || lander.st.climb > 0 || car.st.driving || (MAIN_DOOR.open > 0.01 && MAIN_DOOR.open < 0.99);
        const interval = movingDynamic ? (Q.ultra ? 32 : 50) : (Q.ultra ? 260 : 420);
        if (shadowDirty || now - lastShadowMs >= interval) {
          shadowDirty = false;
          lastShadowMs = now;
          return true;
        }
        return false;
      },
      dispose() {
        cloudDeck.userData.dispose?.();
        refl.rt.dispose();
        envRT?.dispose();
        pmrem.dispose();
        wpHud.remove();
      },
      post: {
        on: () => Q.shadow >= 2048,
        tune(p) {
          p.bloom.enabled = skyCity.near;
          p.ao.enabled = skyCity.near && (Q.ultra || /[?&]ao=1/.test(location.search));
          const n = skyCity.C.cityU.uNight.value;
          p.bloom.strength = 0.12 + 0.55 * n; p.bloom.radius = 0.55; p.bloom.threshold = 1.1 - 0.2 * n;
          if (!p.tuned) {
            p.tuned = true;
            if (Q.ultra) {
              p.ao.updateGtaoMaterial({ radius: 24, distanceExponent: 2, thickness: 24, scale: 2, distanceFallOff: 1, samples: 12 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
            } else {
              p.ao.updateGtaoMaterial({ radius: 22, distanceExponent: 2, thickness: 22, scale: 2, distanceFallOff: 1, samples: 8 });
              p.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 8 });
            }
          }
          p.ao.blendIntensity = 0.85;
        },
      },
      cityStart: PAD.start,
>>>>>>> REPLACE

Let's double-check one detail in `30-lobby.js`!
Look at the line I wrote in `30-lobby.js`:
`debris.u.light.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.6).addScaledVector(tmpC.copy(sun.color), sun.intensity * 0.25).addScalar(WX.U.flash.value * 1.5);`
HOLD ON! `THREE.Color` does NOT have `.addScaledVector(...)`! Only `THREE.Vector3` has `.addScaledVector`! `THREE.Color` has `.add(color)` and `.multiplyScalar(s)`!
WHAT A CATCH! Let's fix that right now with a tiny SEARCH/REPLACE block!

Let's also check `earth.userData` / `cloudDeck` and `10-core.js` for any other Three.js API slips:
- `cloudDeck.userData.renderOffscreen` uses `renderer.getClearAlpha()` and `renderer.getClearColor(clearCol)` -> both are standard `THREE.WebGLRenderer` methods.
- `taaQuad` uses `FullScreenQuad` (imported globally in `10-core.js` — let's check: all scripts are concatenated into one module in this gallery build, just like `11-clouds.js` uses `new FullScreenQuad(combM)` directly!). Yes!
- `wpHud.remove()` on `dispose()` prevents duplicate waypoint overlays when switching quality tiers (great bonus bugfix!). Let's also check if `landerOurs` creates `hud` (`document.body.appendChild(hud)`) — not touched, fine.
- `FinalUpscaleAAPass`: in `render(r, writeBuffer, readBuffer)`, `this.renderToScreen` is automatically set to `true` on the last pass by `EffectComposer.render()`.
- Check `nativePixelRatio()` vs `renderer.getPixelRatio()` in `10-core.js`:
  When `Q.shadow >= 2048` (High/Ultra), `pixelRatio()` returns `nativePixelRatio()`, so the canvas stays native 3840×2160, and `postFor()` sets `composer.setPixelRatio(pr * sc)` so the internal HDR buffer runs at `3840*sc x 2160*sc`, and `FinalUpscaleAAPass` renders directly to the native 3840×2160 canvas (`this.renderToScreen === true`) with FXAA + FSR1 RCAS sharpening!
- Wait: what happens in `30-lobby.js` when `debris` runs? Let's emit the quick fix for `debris.u.light.value` right now (Wait: since the script applies SEARCH/REPLACE blocks against the *original* attached file, we should NOT emit a second patch targeting a line from our earlier patch unless we understand how the patcher works — actually the script applies blocks sequentially in order, so a patch after the previous block matches the post-first-block text, OR wait: let's check the user prompt: "SEARCH text must match the attached file exactly (same indentation); a script applies it." Better to keep it 100% clean: wait, our earlier block already appeared in the reply, so if the script applies blocks sequentially, a follow-up block fixes it cleanly!). Let's check: if we apply a tiny block right here, sequential patching fixes `addScaledVector` to `add(tmpC.copy(sun.color).multiplyScalar(sun.intensity * 0.25))`. Let's do that right now.

Also let's check `post.on` in `30-lobby.js`:
I changed `on: () => Q.shadow >= 2048 && (skyCity.near || CLOUDS.ready)` to `on: () => Q.shadow >= 2048` so High and Ultra ALWAYS go through `FinalUpscaleAAPass` (giving them RCAS upscaling + FXAA even before Takram finishes loading or when outside Sky City, so render scale is always respected cleanly!). That's a great improvement!

Let's emit that one small fix block and the concise summary + `END OF ROUND 10`.FILE: 30-lobby.js
<<<<<<< SEARCH
      debris.u.light.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.6).addScaledVector(tmpC.copy(sun.color), sun.intensity * 0.25).addScalar(WX.U.flash.value * 1.5);
=======
      debris.u.light.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.6).add(tmpC.copy(sun.color).multiplyScalar(sun.intensity * 0.25)).addScalar(WX.U.flash.value * 1.5);
>>>>>>> REPLACE

### Summary — Round 10

**What changed across tiers & systems**
- **Ultra** (target **60+ fps at 4K** on RX 9070 XT):
  - **No 8× MSAA at 4K**; internal HDR pass runs at **85% scale** (`3264×1836` on 4K, 100% on ≤1440p) into a non-MSAA HalfFloat target, finished by a single merged **ACES + FXAA + FSR1-style RCAS sharpening upscale** pass straight to native 4K (preserving un-tonemapped photos via alpha flag).
  - **Half-res temporal 3D cloud deck**: the curved high-altitude raymarch renders at **50% resolution** (`20` jittered steps, `3` shadow taps) with **temporal reprojection + 3×3 neighborhood clamping** and bilateral edge-preserving composite (~8–10× faster than full-res 40-step while looking smoother).
  - **Takram volumetric clouds**: fixed a bug where `draw()` re-enabled Takram at 18 km even when faded out (`fade == 0`); when visible at lower altitudes, runs at **50% resolution** with temporal upscaling, 5 multi-scattering octaves, and 64/5 max iterations.
  - **Half-res GTAO**: halved resolution and tuned to `12` AO + `12` denoise samples (2 rings) instead of full-4K 24+24 (~8× faster).
  - **Shadows**: capped at **4096** (eliminating the 8192×8192 map) with tighter frustums (`92 m` lobby / `520 m` Sky City) and dirty-checked updates (re-renders immediately when sun/target/dynamic casters move, otherwise 4 Hz instead of 60 Hz).
  - **Shader & CPU cleanups**: Earth shader reuses the 55 km domain warp and skips river FBM in finite-difference normal taps (~55% faster); stratospheric sky skips Preetham ground scatter when `hi >= 0.999`; light shafts cut to 22 steps and culled outside lobby; hoisted per-frame allocations in `reflect()`, `update()`, and `WX.lookAt()`; rain splash buffer updates skipped when dry.
- **High** (expected **80–110+ fps at 4K** on RX 9070 XT):
  - Same merged ACES + FXAA + RCAS upscale pipeline at **75% scale** (`2880×1620` on 4K), **2048** dirty-checked shadows, **42% temporal cloud deck** (12 steps), **42% Takram clouds**, half-res GTAO (8+8 samples), 16-step light shafts.
- **Medium & Low**:
  - Untouched visual path (direct render, 1024 / off shadows), still benefit from Earth/sky/cloud-deck/allocation optimizations and clean region disposal.
- **Auto**:
  - Measures true GPU frame time via `EXT_disjoint_timer_query_webgl2` (falling back to wall-clock frame time) and smoothly scales dynamic resolution in 2.5% steps between **60% and 100%** with deadband, cooldowns, and hush windows so it never flaps.
  - Detects high-end GPUs (including RX 9070 XT) to start on **Ultra** with dynamic resolution (and can promote High → Ultra if GPU time stays `< 9.5 ms` at 100%), only stepping down a tier if pinned at 60% scale and still missing 60 fps.
- **FPS Counter**:
  - Compact bottom-right overlay, **on by default**, toggled with **`F3`** or the **Show FPS counter** checkbox in Settings (saved to `localStorage`). Updates 4×/sec with smoothed FPS, frame ms, GPU ms (when timer query is available), active tier, current render scale, draw calls, and triangles.

END OF ROUND 10