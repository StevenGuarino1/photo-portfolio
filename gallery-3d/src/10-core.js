  import * as THREE from "three";
  import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
  import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
  import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
  import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
  import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
  import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
  import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
  import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";
  RectAreaLightUniformsLib.init(); // the lobby's light strip and door glows are area lights

  // (Claude 12-10) Shader programs keyed by what they compile to, not by a per-material label. farLayer() and the
  // wrappers built on it gave nearly every material its own customProgramCacheKey ("torusOak7", "cityStone", ...),
  // so materials running identical shader code each compiled their own program (767 of them, ~25 ms each, which
  // is most of the load time and the ground-light warm-up). Here a material with an onBeforeCompile hook is keyed
  // by its hook's text + the shader its hook produces from three's own template, memoized per hook: identical
  // code shares one program, different code never does (three reuses a program on an equal key alone, so a
  // shared label with different code was a latent bug too). Materials without a hook keep their key. ?pkey=0 = old.
  const PKEY = !/[?&]pkey=0(?:&|$)/.test(location.search);
  if (PKEY) {
    const IDS = { MeshDepthMaterial: "depth", MeshDistanceMaterial: "distance", MeshNormalMaterial: "normal", MeshBasicMaterial: "basic",
      MeshLambertMaterial: "lambert", MeshPhongMaterial: "phong", MeshToonMaterial: "toon", MeshStandardMaterial: "physical",
      MeshPhysicalMaterial: "physical", MeshMatcapMaterial: "matcap", LineBasicMaterial: "basic", LineDashedMaterial: "dashed",
      PointsMaterial: "points", ShadowMaterial: "shadow", SpriteMaterial: "sprite" };
    const baseHook = THREE.Material.prototype.onBeforeCompile;
    const baseKey = THREE.Material.prototype.customProgramCacheKey;
    const hash = (str) => { // two FNV-1a passes with different seeds (64 bits) + length
      let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
      for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519); }
      return (a >>> 0).toString(36) + (b >>> 0).toString(36) + str.length.toString(36);
    };
    function contentKey() {
      const m = this, hook = m.onBeforeCompile, own = m.__pkOwn || baseKey;
      if (hook === baseHook) return own.call(m);
      if (m.__pkMemo?.hook === hook) return m.__pkMemo.key;
      let key;
      try {
        const id = IDS[m.type], lib = id ? THREE.ShaderLib[id] : null;
        const sh = {
          vertexShader: lib ? lib.vertexShader : m.vertexShader, fragmentShader: lib ? lib.fragmentShader : m.fragmentShader,
          uniforms: lib ? THREE.UniformsUtils.clone(lib.uniforms) : { ...(m.uniforms || {}) }, defines: { ...(m.defines || {}) },
          glslVersion: m.glslVersion ?? null, shaderID: id ?? null, shaderType: m.type, isRawShaderMaterial: !!m.isRawShaderMaterial,
        };
        hook.call(m, sh, null);
        key = "pk:" + hash(String(hook) + "\u0001" + sh.vertexShader + "\u0001" + sh.fragmentShader + "\u0001" + JSON.stringify(sh.defines || {}) + "\u0001" + (sh.glslVersion || ""));
      } catch (e) {
        key = own.call(m); // a hook that can't run on a stand-in keeps its old key
      }
      m.__pkMemo = { hook, key };
      return key;
    }
    Object.defineProperty(THREE.Material.prototype, "customProgramCacheKey", {
      configurable: true,
      get() { return contentKey; },
      set(fn) { Object.defineProperty(this, "__pkOwn", { value: fn, writable: true, configurable: true, enumerable: false }); this.__pkMemo = null; },
    });
  }

  // ======================================================================
  // Steven Guarino: a walk-through gallery.
  //
  // A lobby joins every room through a short vestibule. Each room is its own
  // scene with its own lights, fog and sound, placed in the world so its
  // entrance meets the end of its vestibule. You see into a room only
  // through its doorway: the doorway is marked in the stencil buffer and the
  // room is drawn there alone, so light and fog never leak between rooms.
  // Rooms are built when you come near and taken down when you're far away.
  // ======================================================================

  const EYE = 1.62; // eye height, metres, everywhere
  const WALK = 2.5; // metres a second; twice that with Shift
  const BODY = 0.25; // your radius, for bumping into things
  const PERSON = 0.3; // everyone else's
  const DOOR_H = 2.4; // every doorway is 1.6 m wide and 2.4 m tall
  const DOOR_HALF = 0.8;
  // The lobby is a long hall, doors down both sides every SPACING metres;
  // each opens onto a short vestibule leading to its room.
  const LOBBY = { half: 6, height: 8, spacing: 7, start: 12, corridor: 5, corridorHalf: 1.2, corridorH: 3.1 };
  // The main way outside (2026-11-30): a wide doorway in the middle of the
  // hall's far wall, double doors and no vestibule (see 30-lobby.js and the
  // Outside room in 75-outside.js).
  const MAIN_DOOR = { half: 1.55, h: 3.85, open: 0 };
  let MAIN = null; // its slot, once placed

  // ---------- Settings, remembered between visits ----------

  const STORE_KEY = "steven-guarino-gallery";
  const settings = Object.assign(
    { quality: "auto", reduceMotion: false, volume: 0.8, muted: false, sensitivity: 1, showFps: true },
    (() => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } })(),
  );
  if (matchMedia("(prefers-reduced-motion: reduce)").matches && !("reduceMotion" in ((() => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } })()))) settings.reduceMotion = true;
  function saveSettings() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch { /* private mode: settings last this visit only */ }
  }

  // ---------- Quality ----------
  // Auto picks a tier from the device; Low/Medium/High override it. The tier
  // sets render resolution, shadows, how much grass and how many particles a
  // room makes, and how many rooms stay built at once. On Auto the
  // resolution then follows the frame rate actually measured (see govern()).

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
    // (Claude 12-09, Steven: Ultra/High looked harsh + jagged) Ultra draws at full res (+~2.6 ms GPU at 4K on the 9070),
    // High at 85%, and sharpening is much gentler (it was doubling the jaggies). 4x MSAA was tried: ~6x the GPU time, no.
    high: { dpr: 2, shadow: 2048, density: 1, keep: 6, aniso: 8, scale: 0.85, scaleLo: 1.0 },
    ultra: { dpr: 2, shadow: 4096, density: 1.5, keep: 10, aniso: 16, ultra: true, scale: 1.0, scaleLo: 1.0 },
  };
  const urlQ = new URLSearchParams(location.search).get("quality");
  // (Claude 12-09) test switches for the AA pass: ?msaa=N (samples), ?rscale=0.85 (render scale), ?sharp=0.2
  const AAURL = (k) => { const v = new URLSearchParams(location.search).get(k); return v === null || v === "" ? null : +v; };
  // (Claude 12-07, Steven: "always have it start on high") every visit starts on High; ?quality= or the settings
  // menu can still change it for that visit.
  // (Claude 12-10, Steven: "start on ultra") on this PC (localhost) it starts on Ultra; the public site stays on High.
  settings.quality = urlQ && (urlQ === "auto" || TIERS[urlQ]) ? urlQ
    : /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "ultra" : "high";
  let tierName = settings.quality === "auto" ? autoQuality() : TIERS[settings.quality] ? settings.quality : autoQuality();
  let Q = { ...TIERS[tierName] };
  const motion = () => (settings.reduceMotion ? 0.2 : 1);

  // ---------- Renderer and camera ----------

  // (Claude 12-10) Reversed-Z depth (float depth, far = 0), ON by default; ?rz=0 = old 24-bit depth. Fixes far black
  // banding everywhere (inside the city and the torus too), where the adaptive near plane (zfix) can't help.
  const RZ = !/[?&]rz=0(?:&|$)/.test(location.search);
  // (Claude 12-10, for Gemini's torus loop) ?torusonly=1: Sky City's layout is still worked out (the torus is placed
  // from it) but its meshes never join the scene and it never updates, so the first frame doesn't compile/upload them.
  const TORUS_ONLY = /[?&]torusonly=1(?:&|$)/.test(location.search);
  const renderer = new THREE.WebGLRenderer({ antialias: tierName !== "low", stencil: true, powerPreference: "high-performance", reversedDepthBuffer: RZ });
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

  const clamp = THREE.MathUtils.clamp;
  const smooth = THREE.MathUtils.smoothstep;
  const lerp = THREE.MathUtils.lerp;
  // Far enough for the mountains round the building (31-world.js); depth
  // precision depends on the near plane, not this.
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 9000);
  camera.rotation.order = "YXZ";
  // On a tall phone screen, widen the view so you don't feel boxed in. A
  // room can narrow it, looking through a sight (`zoom` in its api).
  let baseFov = 62;
  let zoomNow = 1;
  function fitCamera() {
    camera.aspect = innerWidth / innerHeight;
    baseFov = camera.aspect < 1 ? lerp(62, 80, clamp((1 - camera.aspect) / 0.55, 0, 1)) : 62;
    camera.fov = baseFov / zoomNow;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", () => {
    renderer.setSize(innerWidth, innerHeight);
    fitCamera();
    hush();
  });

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
    if (AAURL("rscale") != null) return AAURL("rscale");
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

  // ---------- Small helpers ----------

  function rng(seed) {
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
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.5, "rgba(255, 255, 255, 0.4)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
  }, { repeat: false }));
  const moonTex = shared(canvasTex(256, 256, (g) => {
    const face = g.createRadialGradient(110, 110, 10, 128, 128, 124);
    face.addColorStop(0, "#fbf8ee");
    face.addColorStop(1, "#d9d6cb");
    g.fillStyle = face;
    g.beginPath();
    g.arc(128, 128, 122, 0, Math.PI * 2);
    g.fill();
    const r = rng(3);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `rgba(150, 152, 165, ${0.12 + r() * 0.18})`;
      g.beginPath();
      g.arc(70 + r() * 120, 70 + r() * 120, 10 + r() * 26, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: false }));

  // A sky dome that travels with you: a vertical gradient with a glow
  // round the sun or moon.
  function skyDome({ top, mid, low, sunDir, glow = [0.45, 0.5, 0.7], tight = 60, spread = 8, glowAmt = [0.4, 0.07] }) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1500, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color(top) },
          mid: { value: new THREE.Color(mid) },
          low: { value: new THREE.Color(low) },
          sun: { value: sunDir.clone().normalize() },
          glow: { value: new THREE.Color(...glow) },
          amt: { value: new THREE.Vector4(tight, spread, glowAmt[0], glowAmt[1]) },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 top, mid, low, sun, glow;
          uniform vec4 amt;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = max(d.y, 0.0);
            vec3 c = mix(low, mid, smoothstep(0.0, 0.28, h));
            c = mix(c, top, smoothstep(0.28, 0.85, h));
            float m = max(dot(d, sun), 0.0);
            c += glow * (pow(m, amt.x) * amt.z + pow(m, amt.y) * amt.w);
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
    dome.renderOrder = -2;
    dome.frustumCulled = false;
    return dome;
  }

  // ---------- The photographs ----------
  // Data comes from the site's photos.js. A photo is drawn unlit, unfogged
  // and untouched by tone mapping, so it shows exactly as shot.

  const PHOTOS = /*PHOTOS*/[];
  const PHOTO = Object.fromEntries(PHOTOS.map((p) => [p.stem, p]));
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
  function releaseTextures(id) {
    for (const stem of [...texCache.keys()]) releaseTexture(stem, id);
  }

  // Labels in each room's own style: a gallery card, a burned wooden sign,
  // an enamel pool tile, a transit ad card, a film card.
  const LABEL_STYLES = {
    card: { bg: "#ece9e2", title: "#1c1c1f", text: "#56565c" },
    wood: { bg: "#5b4632", grain: true, title: "#f3e6c8", text: "#d8c49e" },
    tile: { bg: "#f2f6f7", border: "#1b3a5c", title: "#13314f", text: "#46637a" },
    ad: { bg: "#f6f4ee", stripe: "#d6402b", title: "#141414", text: "#5a5a5a" },
    film: { bg: "#100e0b", border: "#c9a463", title: "#f3d79c", text: "#b8a37b" },
    brass: { bg: "#1b1916", border: "#b8955a", title: "#ead9b0", text: "#b9a682" },
    // The hall: no panel at all, just the words on the wall. A null bg leaves
    // the canvas transparent, which labelMesh turns into a see-through plane.
    minimal: { bg: null, title: "#ededed", text: "#7a7a7a" },
    // The building's plaster walls (2026-12-02): dark words on a light wall.
    ink: { bg: null, title: "#2a2620", text: "#7a7166" },
  };
  function drawLabel(g, W, H, lines, style) {
    const S = LABEL_STYLES[style];
    if (S.bg) {
      g.fillStyle = S.bg;
      g.fillRect(0, 0, W, H);
    }
    if (S.grain) {
      const r = rng(lines[0].length * 7);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(0, 0, 0, ${0.05 + r() * 0.1})`;
        g.fillRect(0, r() * H, W, 1 + r() * 3);
      }
      g.strokeStyle = "rgba(0, 0, 0, 0.45)";
      g.lineWidth = 8;
      g.strokeRect(4, 4, W - 8, H - 8);
    }
    if (S.border) { g.strokeStyle = S.border; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); }
    if (S.stripe) { g.fillStyle = S.stripe; g.fillRect(0, 0, 18, H); }
    const x = S.stripe ? 52 : 40;
    g.fillStyle = S.title;
    const [title, ...rest] = lines;
    let size = 58;
    g.font = `500 ${size}px Poppins, system-ui, sans-serif`;
    while (g.measureText(title).width > W - x - 28 && size > 30) g.font = `500 ${(size -= 2)}px Poppins, system-ui, sans-serif`;
    g.fillText(title, x, H * 0.36);
    g.fillStyle = S.text;
    g.font = "400 30px Poppins, system-ui, sans-serif";
    rest.forEach((line, i) => g.fillText(line, x, H * 0.6 + i * 44));
  }
  const fontsReady = document.fonts.load("500 58px Poppins").catch(() => {});
  function labelLines(P) { return [P.title, `Steven Guarino, ${P.year}`, P.settings]; }
  // A label as a small panel: 32 by 16 cm unless told otherwise.
  function labelMesh(lines, style, width = 0.32) {
    const make = () => canvasTex(640, 320, (g, w, h) => drawLabel(g, w, h, lines, style), { repeat: false });
    // A style with no bg leaves everything but the glyphs transparent, so the
    // plane has to blend rather than read as a panel the colour of the wall.
    const bare = !LABEL_STYLES[style].bg;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(width, width / 2),
      keepColours(new THREE.MeshBasicMaterial({ map: make(), toneMapped: false, fog: false, transparent: bare, depthWrite: !bare })),
    );
    fontsReady.then(() => { m.material.map.dispose(); m.material.map = make(); });
    return m;
  }

  // A photo with its frame and label, centred on its own origin, facing +z.
  function photoPiece(R, stem, { long = 1.4, frame = 0x0e0e10, border = 0.035, depth = 0.04, label = "card", labelSide = 1, labelDrop = null, labelWidth = 0.32, matte = null } = {}) {
    const P = PHOTO[stem];
    const w = P.w >= P.h ? long : (long * P.w) / P.h;
    const h = P.w >= P.h ? (long * P.h) / P.w : long;
    const g = new THREE.Group();
    if (matte) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w + matte.size * 2, h + matte.size * 2), new THREE.MeshLambertMaterial({ color: matte.color }));
      m.position.z = depth / 2 + 0.0005;
      g.add(m);
    }
    if (frame !== null) {
      const pad = border * 2 + (matte ? matte.size * 2 : 0);
      const f = new THREE.Mesh(new THREE.BoxGeometry(w + pad, h + pad, depth), mat(frame));
      g.add(f);
    }
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), keepColours(new THREE.MeshBasicMaterial({ map: photoTexture(stem, R.reg), toneMapped: false, fog: false })));
    pic.position.z = depth / 2 + 0.002;
    g.add(pic);
    if (label) {
      const lab = labelMesh(labelLines(P), label, labelWidth);
      const edge = w / 2 + border + (matte ? matte.size : 0);
      if (labelSide === 0) lab.position.set(0, -(h / 2 + border + labelWidth / 4 + 0.06), depth / 2 + 0.002);
      else lab.position.set(labelSide * (edge + 0.08 + labelWidth / 2), labelDrop ?? (-h / 2 + labelWidth / 4), depth / 2 + 0.002);
      g.add(lab);
    }
    R.reg.photos.push({ mesh: pic, photo: P, w, h });
    return g;
  }

  // ---------- Rooms and the lobby ----------

  const ROOMS = {}; // each room file adds its definition here
  const regions = {}; // live state for the lobby and every room
  let here = null; // the region you're in
  const doors = []; // the lobby's doorways, one per room

  // Down the hall from the entrance, left and right in turn, photo rooms
  // first.
  const SLOTS = ["gallery", "gathering", "lighthouse", "overlook", "nature", "subway", "pool", "apartments", "moor", "drivein", "range"].map((room) => ({ room }));


  const heading = (x, z) => Math.atan2(x, z);
  function makeRegion(id, def, pos, rot) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    return {
      id, def, pos, rot, ref: 0,
      loaded: false, pending: 0, scene: null, root: null, api: null, photos: [], lastHere: 0, audio: null,
      toWorld: (x, z) => ({ x: x * c + z * s + pos.x, z: -x * s + z * c + pos.z }),
      toLocal: (x, z) => { const dx = x - pos.x; const dz = z - pos.z; return { x: dx * c - dz * s, z: dx * s + dz * c }; },
      dirToWorld: (x, z) => ({ x: x * c + z * s, z: -x * s + z * c }),
    };
  }

  // Where each room goes: rotated and moved so its entrance sits at the end
  // of its vestibule, facing back down it.
  function placeRooms() {
    regions.lobby = makeRegion("lobby", ROOMS.lobby, new THREE.Vector3(), 0);
    regions.lobby.ref = 1;
    let ref = 2;
    SLOTS.forEach((slot, i) => {
      const side = i % 2 ? 1 : -1;
      slot.dir = new THREE.Vector3(side, 0, 0);
      slot.base = new THREE.Vector3(side * LOBBY.half, 0, LOBBY.start + Math.floor(i / 2) * LOBBY.spacing);
    });
    LOBBY.length = LOBBY.start + Math.ceil(SLOTS.length / 2) * LOBBY.spacing;
    for (const slot of SLOTS) {
      if (!slot.room || !ROOMS[slot.room]) continue;
      placeSlot(slot, slot.base.clone().addScaledVector(slot.dir, LOBBY.corridor), DOOR_HALF, DOOR_H);
    }
    // The main doors: straight through the far wall, no vestibule.
    if (ROOMS.outside) {
      MAIN = { room: "outside", main: true, dir: new THREE.Vector3(0, 0, 1), base: new THREE.Vector3(0, 0, LOBBY.length) };
      placeSlot(MAIN, MAIN.base.clone(), MAIN_DOOR.half, MAIN_DOOR.h);
    }
    function placeSlot(slot, at, half, h) {
      const def = ROOMS[slot.room];
      const e = def.entrance;
      const rot = heading(-slot.dir.x, -slot.dir.z) - heading(e.nx, e.nz);
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const pos = new THREE.Vector3(at.x - (e.x * c + e.z * s), 0, at.z - (-e.x * s + e.z * c));
      const reg = makeRegion(slot.room, def, pos, rot);
      reg.ref = ref++;
      reg.slot = slot;
      regions[slot.room] = reg;
      const door = {
        room: slot.room, slot, center: at, normal: slot.dir.clone(),
        tangent: new THREE.Vector3(slot.dir.z, 0, -slot.dir.x), half, h,
        box: new THREE.Box3(),
      };
      door.box.setFromCenterAndSize(new THREE.Vector3(at.x, h / 2, at.z), new THREE.Vector3(Math.abs(door.tangent.x) * half * 2 + 0.4, h, Math.abs(door.tangent.z) * half * 2 + 0.4));
      door.into = makePortal(door, 1, reg.ref);
      door.out = makePortal(door, -1, 1);
      door.clipInto = new THREE.Plane().setFromNormalAndCoplanarPoint(door.normal, at);
      door.clipIntoC = door.clipInto.constant;
      door.clipOut = new THREE.Plane().setFromNormalAndCoplanarPoint(door.normal.clone().negate(), at);
      reg.door = door;
      doors.push(door);
    }
  }

  // A doorway as a stencil window: a short open box behind the opening
  // marks the pixels where the far side shows (deep enough that it still
  // works as you step through), then the depth there is pushed back so the
  // far side draws as if the near side weren't there.
  function makePortal(door, sign, ref) {
    const scene = new THREE.Scene();
    const D = 0.8;
    const geo = new THREE.BoxGeometry(door.half * 2, door.h, D);
    geo.translate(0, door.h / 2, D / 2);
    const write = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: ref, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
    const none = new THREE.MeshBasicMaterial({ visible: false });
    const box = new THREE.Mesh(geo, [write, write, write, write, write, none]);
    box.position.copy(door.center);
    const n = door.normal.clone().multiplyScalar(sign);
    box.rotation.y = Math.atan2(n.x, n.z);
    const behind = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color(0x0e0f12) } },
        vertexShader: "void main() {\n#ifdef USE_REVERSED_DEPTH_BUFFER\n gl_Position = vec4(position.xy, 0.00001, 1.0);\n#else\n gl_Position = vec4(position.xy, 0.99999, 1.0);\n#endif\n}",
        fragmentShader: `
          uniform vec3 color;
          void main() {
            gl_FragColor = vec4(color, 1.0);
            #include <colorspace_fragment>
          }`,
        depthFunc: THREE.AlwaysDepth,
        stencilWrite: true,
        stencilRef: ref,
        stencilFunc: THREE.EqualStencilFunc,
      }),
    );
    behind.frustumCulled = false;
    behind.renderOrder = 1;
    scene.add(box, behind);
    return { scene, box, behind };
  }

  // A room's materials draw either everywhere (you're in it) or only where
  // its stencil mark is (you're looking at it through a doorway). Seen
  // through a doorway, anything on your side of it is clipped away, apart
  // from soft things like mist that may as well carry on up to the door.
  // The planes stay attached to the materials and are switched off by
  // pushing them out of the way, so nothing has to recompile.
  const lobbyClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6);
  const KEEP_ALL = 1e6;
  function setThrough(reg, on) {
    if (!reg.loaded || reg.through === on) return;
    reg.through = on;
    const planes = reg === regions.lobby ? [lobbyClip] : reg.door ? [reg.door.clipInto] : null;
    reg.scene.traverse((o) => {
      if (!o.material) return;
      for (const m of [].concat(o.material)) {
        if (m.colorWrite === false && m.stencilFunc === THREE.AlwaysStencilFunc) continue;
        m.stencilWrite = on;
        m.stencilRef = reg.ref;
        m.stencilFunc = THREE.EqualStencilFunc;
        if (!m.userData.noClip && m.clippingPlanes !== planes) m.clippingPlanes = planes;
      }
    });
  }

  // The things a room's build gets to work with.
  function context(reg) {
    return {
      reg,
      scene: reg.scene,
      root: reg.root,
      Q,
      add: (...o) => reg.root.add(...o),
      density: (n) => Math.max(1, Math.round(n * Q.density)),
      shadows: (light, size = 40, far = 120) => {
        light.castShadow = Q.shadow > 0;
        if (!light.castShadow) return;
        const s = Math.min(Q.shadow, renderer.capabilities.maxTextureSize);
        light.shadow.mapSize.set(s, s);
        Object.assign(light.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far });
        light.shadow.normalBias = 0.03;
      },
      // Where you are, in this room's own coordinates.
      get player() { return reg.toLocal(me.x, me.z); },
      // Carry you along with something that moves (a swinging train car).
      nudgePlayer(dx, dz, dyaw) {
        if (here !== reg) return;
        const w = reg.dirToWorld(dx, dz);
        me.x += w.x;
        me.z += w.z;
        me.yaw += dyaw;
      },
      get camLocal() {
        const l = reg.toLocal(camera.position.x, camera.position.z);
        return new THREE.Vector3(l.x, camera.position.y, l.z);
      },
      toWorld: reg.toWorld,
      photo: (stem, opts) => photoPiece(ctxCache.get(reg), stem, opts),
    };
  }
  const ctxCache = new Map();

  function buildRegion(reg) {
    const t0 = performance.now();
    reg.scene = new THREE.Scene();
    reg.root = new THREE.Group();
    reg.root.position.copy(reg.pos);
    reg.root.rotation.y = reg.rot;
    reg.scene.add(reg.root);
    reg.root.updateMatrixWorld(true);
    reg.photos = [];
    reg.pending = 0;
    reg.through = undefined;
    MATS = new Map();
    const R = context(reg);
    ctxCache.set(reg, R);
    reg.api = reg.def.build(R) || {};
    MATS = new Map();
    reg.api.walls ??= [];
    reg.api.blockers ??= [];
    reg.api.people ??= [];
    reg.loaded = true;
    for (const d of doors) if (d.room === reg.id) d.into.behind.material.uniforms.color.value.set(reg.def.fogColor ?? 0x0e0f12);
    if (reg.id === "lobby") for (const d of doors) d.out.behind.material.uniforms.color.value.set(0x0e0f12);
    setThrough(reg, reg !== here);
    if (audio) startRoomSound(reg);
    reg.builtMs = Math.round(performance.now() - t0);
    reg.shadowAt = undefined;
    hush();
  }

  function unloadRegion(reg) {
    if (!reg.loaded) return;
    stopRoomSound(reg);
    reg.api?.dispose?.();
    reg.scene.traverse((o) => {
      o.geometry?.dispose();
      if (!o.material) return;
      for (const m of [].concat(o.material)) {
        for (const v of Object.values(m)) if (v?.isTexture && !v.userData.shared) v.dispose();
        if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value?.isTexture && !u.value.userData.shared) u.value.dispose();
        m.dispose();
      }
    });
    reg.scene.traverse((o) => { if (o.isLight && o.shadow?.map) o.shadow.map.dispose(); });
    reg.scene.environment?.dispose();
    releaseTextures(reg.id);
    reg.loaded = false;
    reg.scene = null;
    reg.api = null;
    reg.photos = [];
  }

  // ---------- You ----------

  const me = { x: 0, z: -4, y: 0, yaw: Math.PI, pitch: 0, stride: 0, vy: 0 };
  let running = false; // false until you press Enter

  // Walls near a point. A room with many walls (the sky city has thousands)
  // gets a 40 m grid, built the first time it's asked and rebuilt if the
  // wall list grows; each wall sits in every cell its box (plus 3 m) covers.
  const WCELL = 40;
  function nearWalls(api, x, z, extra) {
    const all = api.walls;
    if (all.length < 400) return extra?.length ? all.concat(extra) : all;
    let g = api._wallGrid;
    if (!g || g.n !== all.length || g.first !== all[0] || g.last !== all[all.length - 1]) {
      g = { n: all.length, first: all[0], last: all[all.length - 1], cells: new Map() };
      for (const w of all) {
        const i0 = Math.floor((Math.min(w[0], w[2]) - 3) / WCELL), i1 = Math.floor((Math.max(w[0], w[2]) + 3) / WCELL);
        const j0 = Math.floor((Math.min(w[1], w[3]) - 3) / WCELL), j1 = Math.floor((Math.max(w[1], w[3]) + 3) / WCELL);
        if ((i1 - i0 + 1) * (j1 - j0 + 1) > 4000) { (g.big ??= []).push(w); continue; } // huge walls: always tested
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const k = i * 100003 + j;
          let c = g.cells.get(k);
          if (!c) g.cells.set(k, (c = []));
          c.push(w);
        }
      }
      api._wallGrid = g;
    }
    const c = g.cells.get(Math.floor(x / WCELL) * 100003 + Math.floor(z / WCELL)) ?? [];
    const out = g.big ? c.concat(g.big) : c;
    return extra?.length ? out.concat(extra) : out;
  }

  // What's in a room for you to bump into: its walls (as lines on the floor
  // plan), round blockers, its people, and, in the lobby, any doorway whose
  // room isn't built yet.
  function collide(p, r, reg, people = true) {
    const local = reg.toLocal(p.x, p.z);
    const api = reg.api;
    const pad = r;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of api.blockers) {
        const dx = local.x - b.x;
        const dz = local.z - b.z;
        const d = Math.hypot(dx, dz);
        if (d < b.r + pad && d > 1e-6) { local.x = b.x + (dx / d) * (b.r + pad); local.z = b.z + (dz / d) * (b.r + pad); }
      }
      const lines = nearWalls(api, local.x, local.z, reg.id === "lobby" ? api.barriers?.() : null);
      // A wall can say which heights it blocks ([x0, z0, x1, z1, yLo, yHi]);
      // plain ones block below api.wallTop (if the region has upper levels).
      const py = p.y ?? 0;
      const top = api.wallTop ?? Infinity;
      const bottom = api.wallBottom ?? -Infinity;
      for (const wall of lines) {
        const [x0, z0, x1, z1] = wall;
        if (wall.length > 4 ? py < wall[4] || py > wall[5] : py > top || py < bottom) continue;
        const dx = x1 - x0;
        const dz = z1 - z0;
        const k = clamp(((local.x - x0) * dx + (local.z - z0) * dz) / (dx * dx + dz * dz), 0, 1);
        const ox = local.x - (x0 + dx * k);
        const oz = local.z - (z0 + dz * k);
        const d = Math.hypot(ox, oz);
        if (d < pad + 0.2 && d > 1e-6) { local.x += (ox / d) * (pad + 0.2 - d); local.z += (oz / d) * (pad + 0.2 - d); }
      }
    }
    const w = reg.toWorld(local.x, local.z);
    p.x = w.x;
    p.z = w.z;
  }

  // Walking into people nudges them aside; they stay where they end up and
  // turn back to whatever they were looking at.
  function shove(reg) {
    const people = reg.api.people;
    if (!people.length || reg.api.noShove) return false;
    const mine = reg.toLocal(me.x, me.z);
    let pushing = false;
    for (const f of people) {
      const p = f.fig.root.position;
      let dx = p.x - mine.x;
      let dz = p.z - mine.z;
      let d = Math.hypot(dx, dz);
      if (d >= PERSON + BODY) continue;
      if (d < 1e-6) { dx = 1; dz = 0; d = 1; }
      const k = (PERSON + BODY - d) / d;
      p.x += dx * k;
      p.z += dz * k;
      f.bump = Math.min(1, (f.bump || 0) + 0.15);
      pushing = true;
    }
    if (!pushing) return false;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < people.length; i++) {
        for (let j = i + 1; j < people.length; j++) {
          const a = people[i].fig.root.position;
          const b = people[j].fig.root.position;
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d >= PERSON * 2 || d < 1e-6) continue;
          const k = (PERSON * 2 - d) / d / 2;
          a.x -= dx * k; a.z -= dz * k;
          b.x += dx * k; b.z += dz * k;
        }
      }
      for (const f of people) {
        // Keep them inside the room: test against the walls as if they were
        // you, in world space.
        const w = reg.toWorld(f.fig.root.position.x, f.fig.root.position.z);
        collide(w, PERSON - 0.2, reg, false);
        const l = reg.toLocal(w.x, w.z);
        f.fig.root.position.x = l.x;
        f.fig.root.position.z = l.z;
      }
    }
    // Someone pinned against a wall doesn't give way.
    for (const f of people) {
      const p = f.fig.root.position;
      const dx = mine.x - p.x;
      const dz = mine.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < PERSON + BODY && d > 1e-6) { mine.x = p.x + (dx / d) * (PERSON + BODY); mine.z = p.z + (dz / d) * (PERSON + BODY); }
    }
    const w = reg.toWorld(mine.x, mine.z);
    me.x = w.x;
    me.z = w.z;
    return true;
  }

  // Which doorway's vestibule you're in, and how far along it (0 at the
  // lobby, 1 at the room).
  function corridorInfo() {
    if (here !== regions.lobby || Math.abs(me.y) > 2.5) return null; // not from the roofs or the cliff
    for (const slot of SLOTS) {
      const dx = me.x - slot.base.x;
      const dz = me.z - slot.base.z;
      const along = dx * slot.dir.x + dz * slot.dir.z;
      const across = dx * slot.dir.z - dz * slot.dir.x;
      if (along > -0.4 && along < LOBBY.corridor + 0.8 && Math.abs(across) < LOBBY.corridorHalf + 0.2) {
        return { slot, room: slot.room, progress: clamp(along / LOBBY.corridor, 0, 1) };
      }
    }
    return null;
  }

  function enter(reg, { quiet = false } = {}) {
    const prev = here;
    here = reg;
    for (const d of doors) d.clipInto.constant = d.clipIntoC;
    if (reg === regions.lobby) lobbyClip.set(new THREE.Vector3(0, 1, 0), KEEP_ALL);
    else {
      reg.door.clipInto.constant = KEEP_ALL;
      lobbyClip.copy(reg.door.clipOut);
    }
    reg.lastHere = performance.now();
    if (prev && prev !== reg) setThrough(prev, true);
    setThrough(reg, false);
    for (const r of Object.values(regions)) if (r !== reg && r.loaded) setThrough(r, true);
    if (!quiet && reg.def.name) toast(reg.def.name, reg.def.hint ?? "");
    roomActionBtn.hidden = !reg.api?.action;
    if (reg.api?.action) roomActionBtn.textContent = reg.api.action.label;
    renderRoomList();
  }

  // Crossing a doorway's plane through its opening moves you between the
  // lobby and the room.
  function crossDoors(prev) {
    const lobby = regions.lobby;
    const check = (door, sign) => {
      const s0 = (prev.x - door.center.x) * door.normal.x + (prev.z - door.center.z) * door.normal.z;
      const s1 = (me.x - door.center.x) * door.normal.x + (me.z - door.center.z) * door.normal.z;
      const lat = (me.x - door.center.x) * door.tangent.x + (me.z - door.center.z) * door.tangent.z;
      return Math.abs(lat) < door.half && (sign > 0 ? s0 < 0 && s1 >= 0 : s0 > 0 && s1 <= 0);
    };
    if (here === lobby) {
      if (Math.abs(me.y) > 2.5) return; // on the roofs or down the cliff, the doors are elsewhere
      for (const door of doors) if (regions[door.room].loaded && check(door, 1)) return enter(regions[door.room]);
    } else if (here.door && check(here.door, -1)) {
      enter(lobby);
    }
  }

  // ---------- Input ----------

  const held = new Set();
  const KEYS = { KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", KeyQ: "tl", KeyE: "tr", Space: "brake", KeyC: "down" };
  const stickVec = { x: 0, y: 0 };
  let menuOpen = false;
  let viewerOpen = false;
  let moved = false;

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
      if (viewerOpen) closeViewer();
      else if (running) toggleMenu();
      return;
    }
    if (!running || menuOpen) return;
    if (viewerOpen) {
      if (e.code === "KeyF" || e.code === "Enter" || e.code === "Space") closeViewer();
      return;
    }
    if (KEYS[e.code]) { held.add(KEYS[e.code]); e.preventDefault(); }
    if (e.key === "Shift") held.add("run");
    if (e.code === "KeyF" || e.code === "Enter") { if (focusPhoto) openViewer(focusPhoto.photo); }
    // (12-06, Steven) H no longer jumps to the gallery building
    if (e.code === "KeyG" && !e.repeat) {
      me.flying = !me.flying;
      me.landing = !me.flying;
      toast(me.flying ? "Flying" : "Walking", me.flying ? "W A S D to fly where you look · Space up · C down · Shift for speed · G to land" : "Back on your feet");
    }
    if (e.code === "KeyZ" && !e.repeat) here?.api?.onAim?.(true);
    if (e.code === "KeyM" && here !== regions.lobby) { // in the lobby M toggles the waypoint markers (30-lobby.js)
      settings.reduceMotion = !settings.reduceMotion;
      saveSettings();
      syncMenu();
      toast(settings.reduceMotion ? "Reduced motion" : "Full motion", settings.reduceMotion ? "Less sway and bob" : "Sway and bob back on");
    }
    here?.api?.onKey?.(e.code);
  });
  addEventListener("keyup", (e) => {
    if (e.code === "KeyZ") here?.api?.onAim?.(false);
    if (KEYS[e.code]) held.delete(KEYS[e.code]);
    if (e.key === "Shift") held.delete("run");
  });
  addEventListener("blur", () => { held.clear(); here?.api?.onAim?.(false); });
  // (Claude 12-08, Steven) scroll wheel = your speed, walking and flying (x0.25 .. x64); remembered for the visit
  addEventListener("wheel", (e) => {
    if (!running || menuOpen || viewerOpen || !e.deltaY) return;
    me.speedK = clamp((me.speedK ?? 1) * (e.deltaY < 0 ? 1.25 : 0.8), 0.25, 64);
    if (Math.abs(me.speedK - 1) < 0.06) me.speedK = 1;
    toast("Speed x" + (me.speedK < 10 ? me.speedK.toFixed(1) : Math.round(me.speedK)), "Scroll up = faster · scroll down = slower");
  }, { passive: true });

  // Mouse: click to capture it and look freely; if the browser won't let
  // the page capture the mouse, drag to look instead.
  const canvas = renderer.domElement;
  let locked = false;
  // The viewer's frame may refuse to capture the mouse; then you drag to look.
  // (Steven, 12-06: "I don't want to have to click or drag".) If the mouse can't be
  // captured (a page shown inside another page often can't), just moving it looks
  // around: freeLook, with the view turning on by itself while the cursor is at an edge.
  let freeLook = false, cursorX = 0.5;
  // (Claude 12-10, Steven: "mouse off the screen spins the camera forever") Leaving the window stops edge-turning and
  // holds the view where it was. Coming back, the first move is ignored (no jump) and edge-turning stays off until the
  // cursor has been back in the middle of the screen, so you can return from an edge without the view spinning.
  // (A browser page can't move your mouse to the centre; one click captures it instead, which keeps it centred.)
  let cursorIn = true, edgeArmed = true, skipMove = false;
  document.addEventListener("mouseleave", () => { cursorIn = false; edgeArmed = false; });
  addEventListener("mouseout", (e) => { if (!e.relatedTarget) { cursorIn = false; edgeArmed = false; } });
  addEventListener("mouseover", () => { if (!cursorIn) { cursorIn = true; skipMove = true; } });
  function capture() {
    try { canvas.requestPointerLock?.()?.catch?.(() => { freeLook = true; }); } catch { freeLook = true; }
  }
  document.addEventListener("pointerlockerror", () => { freeLook = true; });
  (function edgeTurn(now) {
    if (freeLook && cursorIn && edgeArmed && !locked && running && !menuOpen && !viewerOpen && !TOUCH) {
      const e = cursorX < 0.06 ? -1 : cursorX > 0.94 ? 1 : 0;
      if (e) me.yaw -= e * 0.02 * settings.sensitivity;
    }
    requestAnimationFrame(edgeTurn);
  })();
  canvas.addEventListener("click", () => {
    if (!running || menuOpen || viewerOpen || TOUCH) return;
    if (!locked) capture();
  });
  document.addEventListener("pointerlockchange", () => {
    const was = locked;
    locked = document.pointerLockElement === canvas;
    crosshair.hidden = !locked;
    hint.hidden = locked || TOUCH || moved;
    // Esc releases the mouse; treat that as asking for the menu.
    if (was && !locked && running && !viewerOpen && !menuOpen && !releasing) toggleMenu(true);
    releasing = false;
  });
  let releasing = false;
  const release = () => { if (locked) { releasing = true; document.exitPointerLock(); } };
  addEventListener("mousemove", (e) => {
    cursorX = e.clientX / innerWidth;
    if (!cursorIn) { cursorIn = true; skipMove = true; }
    if (!edgeArmed && cursorX > 0.2 && cursorX < 0.8) edgeArmed = true;
    const free = freeLook && running && !menuOpen && !viewerOpen && !TOUCH && !look;
    if (!locked && !free) return;
    if (skipMove && !locked) { skipMove = false; return; } // re-entering: no jump from the big first delta
    const k = (0.0022 * settings.sensitivity) / zoomNow;
    me.yaw -= e.movementX * k;
    me.pitch = clamp(me.pitch - e.movementY * k, -1.35, 1.35);
  });

  // Dragging looks around (touch everywhere but the joystick; mouse when
  // it isn't captured).
  let look = null;
  // Rooms with something to fire: a click while the mouse is captured, or a
  // quick tap on a touch screen.
  canvas.addEventListener("mousedown", (e) => {
    if (running && locked && !menuOpen && !viewerOpen && e.button === 0) here?.api?.onFire?.();
    // Rooms with a sight to look through: hold the right button (or Z).
    if (running && !menuOpen && !viewerOpen && e.button === 2) here?.api?.onAim?.(true);
  });
  addEventListener("mouseup", (e) => { if (e.button === 2) here?.api?.onAim?.(false); });
  canvas.addEventListener("contextmenu", (e) => { if (running) e.preventDefault(); });
  let tap = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!tap || e.pointerId !== tap.id) return;
    if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12 && performance.now() - tap.t < 300 && running && !menuOpen) here?.api?.onFire?.();
    tap = null;
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (!running || locked) return;
    look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer already left: look still works without capture */ }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!look || e.pointerId !== look.id) return;
    const k = ((e.pointerType === "touch" ? 0.0055 : 0.004) * settings.sensitivity) / zoomNow;
    me.yaw -= (e.clientX - look.x) * k;
    me.pitch = clamp(me.pitch - (e.clientY - look.y) * k, -1.35, 1.35);
    look.x = e.clientX;
    look.y = e.clientY;
  });
  const endLook = (e) => { if (look && e.pointerId === look.id) look = null; };
  canvas.addEventListener("pointerup", endLook);
  canvas.addEventListener("pointercancel", endLook);

  // The touch joystick.
  const stick = document.getElementById("stick");
  const knob = stick.querySelector(".knob");
  let stickId = null;
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2);
    let y = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2 - 10;
    const d = Math.hypot(x, y);
    if (d > max) { x *= max / d; y *= max / d; }
    knob.style.transform = `translate(${x}px, ${y}px)`;
    stickVec.x = x / max;
    stickVec.y = -y / max;
  };
  stick.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    stickMove(e);
  });
  stick.addEventListener("pointermove", (e) => { if (e.pointerId === stickId) stickMove(e); });
  const stickEnd = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    stickVec.x = stickVec.y = 0;
    knob.style.transform = "";
  };
  stick.addEventListener("pointerup", stickEnd);
  stick.addEventListener("pointercancel", stickEnd);

  // ---------- Walking ----------

  function walk(dt) {
    const reg = here;
    if (!reg?.loaded) return;
    // Fly mode (G; Steven, 2026-12-03: "make me fly around so I can see"):
    // no walls, no floor; you go where you look, Space up, C down, Shift
    // ten times faster (and faster still the longer it's held).
    if (me.flying) {
      me.yaw += ((held.has("tl") ? 1 : 0) - (held.has("tr") ? 1 : 0)) * 1.8 * dt;
      const mx = (held.has("r") ? 1 : 0) - (held.has("l") ? 1 : 0) + stickVec.x;
      const mz = (held.has("f") ? 1 : 0) - (held.has("b") ? 1 : 0) + stickVec.y;
      const my = (held.has("brake") ? 1 : 0) - (held.has("down") ? 1 : 0);
      me.flyBoost = held.has("run") ? Math.min(4, (me.flyBoost ?? 0) + dt * 0.5) : 0;
      const speed = 25 * (me.speedK ?? 1) * (held.has("run") ? 10 * (1 + me.flyBoost) : 1);
      const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), sp = Math.sin(me.pitch), cp = Math.cos(me.pitch);
      me.x += (mx * cy - mz * sy * cp) * speed * dt;
      me.z += (-mx * sy - mz * cy * cp) * speed * dt;
      me.y += (mz * sp + my) * speed * dt;
      if (mx || mz || my) { moved = true; hint.hidden = true; }
      return;
    }
    me.yaw += ((held.has("tl") ? 1 : 0) - (held.has("tr") ? 1 : 0)) * 1.8 * dt;
    let mx = (held.has("r") ? 1 : 0) - (held.has("l") ? 1 : 0) + stickVec.x;
    let mz = (held.has("f") ? 1 : 0) - (held.has("b") ? 1 : 0) + stickVec.y;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const prev = { x: me.x, z: me.z };
    if (len > 0.05) {
      moved = true;
      hint.hidden = true;
      const pushing = shove(reg);
      const speed = WALK * (me.speedK ?? 1) * (held.has("run") ? 2 : 1) * (pushing ? 0.6 : 1) * (reg.api.pace?.(reg.toLocal(me.x, me.z)) ?? 1);
      const sin = Math.sin(me.yaw);
      const cos = Math.cos(me.yaw);
      const dx = (mx * cos - mz * sin) * speed * dt;
      const dz = (-mx * sin - mz * cos) * speed * dt;
      // In small steps, so a slow frame can't carry you through a wall.
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15));
      for (let i = 0; i < n; i++) {
        const before = { x: me.x, z: me.z };
        me.x += dx / n;
        me.z += dz / n;
        collide(me, BODY, here);
        crossDoors(before);
      }
      const stepBefore = Math.floor(me.stride / 0.9);
      me.stride += Math.min(1, len) * speed * dt;
      if (Math.floor(me.stride / 0.9) !== stepBefore) footstep();
    }
    const l = here.toLocal(me.x, me.z);
    // A region with several levels picks the one under your feet (by me.y).
    const floor = here.api.floor ? here.api.floor(l.x, l.z, me.y) : 0;
    // Just out of fly mode: drift down instead of dropping in one frame.
    if (me.landing && me.y - floor > 0.5) me.y = Math.max(floor, me.y - Math.max(8, (me.y - floor) * 1.5) * dt);
    else { me.landing = false; me.y += (floor - me.y) * Math.min(1, dt * 9); }
  }

  // A room can take the controls (the truck outside, 76-truck.js): its
  // `drive(dt, input)` returns true while it has them, and its `view()`
  // says where the camera goes, in the room's own coordinates.
  function controls() {
    return {
      steer: clamp((held.has("r") ? 1 : 0) - (held.has("l") ? 1 : 0) + stickVec.x, -1, 1),
      pedal: clamp((held.has("f") ? 1 : 0) - (held.has("b") ? 1 : 0) + stickVec.y, -1, 1),
      brake: held.has("brake"),
      boost: held.has("run"),
      roll: (held.has("tr") ? 1 : 0) - (held.has("tl") ? 1 : 0), // Q / E (the lander)
      down: held.has("down"), // C (the Wedge: descend; Space = brake = climb)
      analog: stickVec.x !== 0 || stickVec.y !== 0,
    };
  }
  let viewFov = false;
  let camOverride = null; // test builds only: a fixed camera for screenshots
  // (Gemini 12-10, rim-03) Adaptive near plane (?zfix=0 disables): keeps 0.05 m up close (rooms, walking, vehicles,
  // near the city) and raises camera.near smoothly in empty air so 24-bit depth stays sharp
  // at km range without breaking GTAO, Takram clouds, portals, or custom shaders.
  const ZFIX = !/(?:[?&])zfix=0(?:&|$)/.test(location.search);
  function updateCameraNear(hasView, viewNear) {
    let want = hasView ? (viewNear ?? 0.05) : 0.05;
    if (ZFIX && !hasView && here === regions.lobby) {
      const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
      const C = here.api?.city;
      if (C?.RG && C.D && C.P && cy > Math.min(5000, (C.y || 0) - 2000)) {
        const dx = cx - (C.x || 0), dy = cy - (C.y || 0), dz = cz - (C.z || 0);
        const r = Math.hypot(dx, dz);
        const lipY = C.lipY ?? -320;
        // Conservative clearance outside the city envelope (canopy RG+45 + 20 m pad; plumes to lipY-1500)
        const dRad = r - (C.RG + 65);
        const dTop = dy - (lipY + C.RG + 100);
        const dBot = (lipY - 1500) - dy;
        let clear = Math.max(dRad, dTop, dBot, 0);
        // Keep full clearance around the airlock approach-lights boom (+D, RG..RG+260)
        if (clear > 0) {
          const u = dx * C.D.x + dz * C.D.y;
          const v = dx * C.P.x + dz * C.P.y;
          const du = u < C.RG ? C.RG - u : u > C.RG + 260 ? u - (C.RG + 260) : 0;
          clear = Math.min(clear, Math.max(0, Math.hypot(du, v, dy - (lipY - 8)) - 20));
          if (here.api?.torus?.clearDist) clear = Math.min(clear, here.api.torus.clearDist(cx, cy, cz));
        }
        if (clear > 10) want = clamp(0.05 + (clear - 10) * 0.02, 0.05, 20);
      } else if (me.flying && !nearLobby() && here.api?.floor) {
        const l = here.toLocal(cx, cz);
        const fy = here.api.floor(l.x, l.z, cy);
        if (Number.isFinite(fy) && cy - fy > 60) {
          want = clamp(0.05 + (cy - fy - 60) * 0.02, 0.05, 20);
        }
      }
    }
    if (Math.abs(camera.near - want) > Math.max(0.002, camera.near * 0.02)) {
      camera.near = want;
      camera.updateProjectionMatrix();
    }
  }
  function placeCamera(t) {
    if (camOverride) {
      camera.position.set(camOverride.x, camOverride.y, camOverride.z);
      camera.rotation.set(camOverride.pitch ?? 0, camOverride.yaw ?? 0, 0);
      updateCameraNear(false);
      camera.updateMatrixWorld();
      return;
    }
    const v = here?.api?.view?.();
    if (v) {
      const w = here.toWorld(v.x, v.z);
      camera.position.set(w.x, v.y, w.z);
      if (v.quat) camera.quaternion.copy(v.quat);
      else camera.rotation.set(v.pitch, v.yaw + here.rot, v.roll ?? 0);
      const fov = baseFov * (v.fov ?? 1);
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      viewFov = true;
      updateCameraNear(true, v.near);
      camera.updateMatrixWorld();
      return;
    }
    if (viewFov) { viewFov = false; camera.fov = baseFov / zoomNow; camera.updateProjectionMatrix(); }
    const m = motion();
    const bob = Math.sin(me.stride * 5.5) * 0.018 * m;
    const fx = here?.api?.cameraFx?.(t) ?? null;
    camera.position.set(me.x + (fx?.x ?? 0) * m, me.y + EYE + bob + (fx?.y ?? 0) * m, me.z);
    camera.rotation.set(me.pitch, me.yaw, (fx?.roll ?? 0) * m);
    const zoom = here?.api?.zoom?.() ?? 1;
    if (zoom !== zoomNow) {
      zoomNow = zoom;
      camera.fov = baseFov / zoom;
      camera.updateProjectionMatrix();
    }
    updateCameraNear(false);
    camera.updateMatrixWorld();
  }

  // Teleport: a quick fade, and you're at a room's best viewing spot.
  const fadeEl = document.getElementById("fade");
  async function goTo(id, spotName = "spawn") {
    const reg = regions[id];
    if (!reg) return;
    fadeEl.classList.add("is-on");
    await new Promise((r) => setTimeout(r, 270));
    if (!reg.loaded) {
      showLoading(reg.def.name);
      await new Promise((r) => setTimeout(r, 30));
      buildRegion(reg);
      await WARMUP.warmRegionAsync(reg);
    }
    const spot = reg.def.spots?.[spotName] ?? reg.def.spawn;
    const w = reg.toWorld(spot.x, spot.z);
    me.x = w.x;
    me.z = w.z;
    me.yaw = spot.yaw + reg.rot;
    me.pitch = spot.pitch ?? 0;
    const l = reg.toLocal(me.x, me.z);
    me.y = reg.api.floor ? reg.api.floor(l.x, l.z, spot.y ?? 0) : 0;
    enter(reg);
    setTimeout(() => fadeEl.classList.remove("is-on"), 120);
  }

  // ---------- Building and taking down rooms ----------
  // Wanted: the room you're in, the room whose vestibule you're in, and on
  // better devices the rooms whose doors are nearest you in the lobby, so
  // they show through their doorways. Others come down after a while.

  let lastLoadCheck = 0;
  let roomsOnHold = false; // set while the site's window hands over (95-site.js)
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
      const byDistance = doors.map((d) => ({ id: d.room, d: Math.hypot(me.x - d.center.x, me.z - d.center.z) })).sort((a, b) => a.d - b.d);
      for (const { id } of byDistance) if (want.length < Q.keep && !want.includes(id)) want.push(id);
    }
    roomProg = want.length ? want.filter((id) => regions[id].loaded && !(regions[id].pending > 0)).length / want.length : 1;
    const missing = want.find((id) => !regions[id].loaded);
    if (missing) {
      const reg = regions[missing];
      showLoading(reg.def.name);
      setTimeout(() => { if (!reg.loaded) { buildRegion(reg); WARMUP.warmRegionAsync(reg); } }, 30);
      return;
    }
    const loaded = Object.values(regions).filter((r) => r.loaded && r.id !== "lobby");
    if (loaded.length > Q.keep) {
      const spare = loaded.filter((r) => !want.includes(r.id)).sort((a, b) => a.lastHere - b.lastHere);
      for (const r of spare.slice(0, loaded.length - Q.keep)) unloadRegion(r);
    }
    const busy = Object.values(regions).find((r) => r.loaded && r.pending > 0 && (r === here || want.includes(r.id)));
    if (!busy) hideLoading();
    else showLoading(busy.def.name);
  }

  // ---------- Drawing ----------

  // A room seen through a doorway is drawn only inside the rectangle of
  // the screen where it can show: its own doorway, cut down to the hall
  // doorway in front of it while you're out in the hall. From down the
  // hall the two never line up, so most rooms aren't drawn at all.

  const corner = new THREE.Vector3();
  const screenSize = new THREE.Vector2();
  // The screen rectangle of a doorway opening ([x0, y0, x1, y1] in CSS
  // pixels, from the bottom left as WebGL counts): null if it's out of
  // sight, the whole screen if you're too close for it to project.
  function openingRect(center, tangent, half, h) {
    renderer.getSize(screenSize);
    const W = screenSize.x;
    const H = screenSize.y;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = 0;
    for (let i = 0; i < 4; i++) {
      const s = i & 1 ? half : -half;
      corner.set(center.x + tangent.x * s, i & 2 ? h : 0, center.z + tangent.z * s).applyMatrix4(camera.matrixWorldInverse);
      if (corner.z > -camera.near) { behind++; continue; }
      corner.applyMatrix4(camera.projectionMatrix);
      x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x);
      y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y);
    }
    if (behind === 4) return null;
    if (behind) return [0, 0, W, H];
    const r = [Math.max(0, (x0 + 1) / 2 * W), Math.max(0, (y0 + 1) / 2 * H), Math.min(W, (x1 + 1) / 2 * W), Math.min(H, (y1 + 1) / 2 * H)];
    return r[2] - r[0] < 1 || r[3] - r[1] < 1 ? null : r;
  }
  const meet = (a, b) => {
    if (!a || !b) return null;
    const r = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
    return r[2] - r[0] < 1 || r[3] - r[1] < 1 ? null : r;
  };
  const sideOf = (door) => (camera.position.x - door.center.x) * door.normal.x + (camera.position.z - door.center.z) * door.normal.z;

  // What's on screen this frame through doorways: [{ reg, door, portal, rect }].
  let views = [];
  function cull() {
    views = [];
    if (here === regions.lobby) {
      for (const door of doors) {
        const reg = regions[door.room];
        if (!reg.loaded || sideOf(door) > 0.5) continue;
        let rect = openingRect(door.center, door.tangent, door.half, door.h);
        // Out in the hall, the vestibule's own doorway hides most of it.
        const s = door.slot;
        const along = (camera.position.x - s.base.x) * s.dir.x + (camera.position.z - s.base.z) * s.dir.z;
        if (along < 0 && !s.main) rect = meet(rect, openingRect(s.base, door.tangent, DOOR_HALF, DOOR_H));
        if (rect) views.push({ reg, door, portal: door.into, rect });
      }
    } else if (here.door && sideOf(here.door) > -0.5) {
      const rect = openingRect(here.door.center, here.door.tangent, here.door.half, here.door.h);
      if (rect) views.push({ reg: regions.lobby, door: here.door, portal: here.door.out, rect });
    }
  }

  renderer.info.autoReset = false;
  // A scene can ask for filmic tone mapping (the building, 30-lobby.js):
  // userData.toneMapping and .exposure. Photos opt out per material, so
  // they still show exactly as shot. Each scene keeps one setting, so no
  // material ever has to recompile for it.
  function toneFor(scene) {
    renderer.toneMapping = scene.userData.toneMapping ?? THREE.NoToneMapping;
    // round 23: the eye-adaptation multiplier (12-adapt.js) on top of the scene's base exposure
    renderer.toneMappingExposure = eyeAdapt.apply(scene.userData.exposure ?? 1);
  }
  // ---------- Post-processing (graphics pass, 2026-12-03) ----------
  // Only where a region asks for it (the sky city, via api.post) and no
  // doorway is in view: soft shading where things meet and in corners
  // (GTAO, worked out from the depth of the frame itself), a glow round
  // bright lights (bloom), then tone mapping. Made the first time it's
  // needed; follows the window's size and the resolution governor.
  // (Then the clouds, 2026-12-03, Steven: "Do the clouds": the whole
  // frame, doorways and all, is drawn into the chain by DrawPass, so the
  // sky's Takram clouds (11-clouds.js) can go in after it, in the lobby too.
  // Photos mark themselves (keepColours) so the chain's tone mapping
  // leaves them exactly as shot, as before.)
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
          vec3 galRRTFit(vec3 v) {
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
            c = galRRTFit(c);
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
      // round 23 eye adaptation: measure this HDR frame; the new multiplier is applied from the next frame (toneFor)
      { const now = performance.now(), dt = this._adaptT ? (now - this._adaptT) / 1000 : 0.016; this._adaptT = now;
        eyeAdapt.sample(r, readBuffer.texture, dt, r.toneMappingExposure / Math.max(1e-3, eyeAdapt.mult)); }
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
      rt.depthTexture = new THREE.DepthTexture(rw, rh, renderer.capabilities.reversedDepthBuffer ? THREE.FloatType : THREE.UnsignedInt248Type);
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
    const ms = AAURL("msaa") ?? Q.msaa ?? 0;
    if (post.samples !== ms) {
      post.samples = ms;
      for (const t of [post.composer.renderTarget1, post.composer.renderTarget2]) { t.samples = ms; t.dispose(); }
    }
    post.out.material.uniforms.uSharp.value = AAURL("sharp") ?? (sc < 0.99 ? clamp((1 - sc) * 0.9 + 0.08, 0.08, 0.35) : 0.1);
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
      if (p.clouds) p.clouds.enabled = CLOUDS.ready && (CLOUDS.fade > 0.002 || CLOUDS.priming > 0) && here.api.post.clouds !== false;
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
  function visibleNow(reg) {
    return reg === here || views.some((v) => v.reg === reg);
  }

  // ---------- The people in a room: breathing, glancing, settling ----------

  function animatePeople(reg, t, dt) {
    const still = settings.reduceMotion;
    for (const f of reg.api.people) {
      const fig = f.fig;
      if (f.focus) {
        const p = fig.root.position;
        const want = Math.atan2(f.focus.x - p.x, f.focus.z - p.z) + (f.lean ?? 0);
        const turn = Math.atan2(Math.sin(want - fig.root.rotation.y), Math.cos(want - fig.root.rotation.y));
        fig.root.rotation.y += turn * Math.min(1, dt * 5);
      }
      f.bump = (f.bump || 0) * Math.exp(-dt * 2.5);
      const sb = fig.J.spine.userData.base;
      fig.J.spine.rotation.set(sb[0], sb[1], sb[2] + (still ? 0 : Math.sin(t * 13 + (f.phase ?? 0)) * 0.1 * f.bump), "ZXY");
      if (still || f.frozen) continue;
      const breathe = Math.sin(t * 1.6 + (f.phase ?? 0));
      const drift = Math.sin(t * 0.4 + (f.phase ?? 0)) + 0.5 * Math.sin(t * 0.23 + (f.phase ?? 0) * 2);
      for (const name of IDLE) {
        const [x, y, z] = fig.J[name].userData.base;
        const k = name === "chest" ? 0.018 : 0.03;
        fig.J[name].rotation.set(x + breathe * k, y + drift * (f.glance ?? 0.07), z, "ZXY");
      }
    }
  }

  // Put someone in a room, posed and facing what they're looking at.
  function placePerson(R, look, at, poseName, focus, { lean = 0, phase = Math.random() * 10, glance = 0.07, bake: doBake = true } = {}) {
    const fig = person(look);
    fig.root.position.set(at.x, at.y ?? 0, at.z);
    if (focus) fig.root.rotation.y = Math.atan2(focus.x - at.x, focus.z - at.z) + lean;
    R.add(fig.root);
    pose(fig, typeof poseName === "string" ? POSES.find((q) => q.name === poseName) : poseName);
    if (doBake) bakeLimbs(bake(fig));
    fig.root.traverse((o) => { if (o.isMesh) o.castShadow = Q.shadow > 0; });
    const entry = { fig, focus, lean, phase, glance, bump: 0 };
    R.reg.people ??= [];
    return entry;
  }

  // ---------- Sound ----------
  // One context, one master volume and limiter. Each room has its own bus;
  // its level follows where you are, so rooms crossfade through their
  // vestibules and leak a little through their doors.

  let audio = null;
  function startAudio() {
    if (audio) return audio.ctx.resume();
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.knee.value = 10;
    limiter.ratio.value = 4;
    master.connect(limiter).connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    noise.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));
    audio = { ctx, master, noise };
    applyVolume();
    for (const reg of Object.values(regions)) if (reg.loaded) startRoomSound(reg);
    setInterval(() => {
      if (audio.ctx.state !== "running") return;
      const until = audio.ctx.currentTime + 1;
      for (const reg of Object.values(regions)) reg.audio?.extras.forEach((x) => x(until));
    }, 250);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) audio.ctx.suspend();
      else if (running) audio.ctx.resume();
    });
    return ctx.resume();
  }
  function applyVolume() {
    if (!audio) return;
    audio.master.gain.setTargetAtTime(settings.muted ? 0 : settings.volume, audio.ctx.currentTime, 0.1);
    muteBtn.querySelector(".wave").toggleAttribute("hidden", settings.muted);
    muteBtn.querySelector(".cross").toggleAttribute("hidden", !settings.muted);
  }

  // Footsteps, soft, in whatever's underfoot: [band, sharpness, level].
  const STEPS = { wood: [650, 1.3, 0.05], grass: [2600, 0.7, 0.028], concrete: [1500, 1, 0.04], gravel: [3300, 0.6, 0.045], tile: [1800, 1.6, 0.035], floor: [900, 1, 0.035] };
  function footstep() {
    if (!audio || audio.ctx.state !== "running" || !here?.api) return;
    const l = here.toLocal(me.x, me.z);
    const S = STEPS[here.api.ground?.(l.x, l.z) ?? here.def.ground ?? "wood"];
    const ctx = audio.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = audio.noise;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = S[0] * (0.85 + Math.random() * 0.3);
    f.Q.value = S[1];
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(S[2], t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    src.connect(f).connect(g).connect(audio.master);
    src.start(t, Math.random() * 1.5, 0.16);
  }

  // What a room's sound gets to work with.
  function soundKit(reg) {
    const { ctx, noise } = audio;
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(audio.master);
    const chance = rng(reg.ref * 101);
    const nodes = [];
    const kit = {
      ctx, bus, chance, nodes, extras: [],
      hiss() {
        const src = ctx.createBufferSource();
        src.buffer = noise;
        src.loop = true;
        src.loopStart = chance() * 1.5;
        src.start(0, src.loopStart);
        nodes.push(src);
        return src;
      },
      osc(type, freq) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = freq;
        o.start();
        nodes.push(o);
        return o;
      },
      gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; },
      filter(type, freq, q = 1) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; },
      // A source placed in the room, at local (x, y, z).
      placed(x, y, z, ref = 2, rolloff = 1.2) {
        const pan = ctx.createPanner();
        pan.panningModel = "HRTF";
        pan.distanceModel = "inverse";
        pan.refDistance = ref;
        pan.rolloffFactor = rolloff;
        const w = reg.toWorld(x, z);
        setXYZ(pan, "position", { x: w.x, y, z: w.z });
        pan.connect(bus);
        return pan;
      },
      move(pan, x, y, z) { const w = reg.toWorld(x, z); setXYZ(pan, "position", { x: w.x, y, z: w.z }); },
      stop() {
        for (const n of nodes) { try { n.stop(); } catch { /* already stopped */ } }
        bus.disconnect();
      },
    };
    return kit;
  }
  function setXYZ(node, name, v) {
    if (node[`${name}X`]) {
      node[`${name}X`].value = v.x;
      node[`${name}Y`].value = v.y;
      node[`${name}Z`].value = v.z;
    } else if (name === "position") node.setPosition(v.x, v.y, v.z);
  }
  function startRoomSound(reg) {
    if (!audio || reg.audio || !reg.def.sound) return;
    reg.audio = soundKit(reg);
    reg.audio.api = reg.def.sound(reg.audio, ctxCache.get(reg), reg.api) || {};
  }
  function stopRoomSound(reg) {
    if (!reg.audio) return;
    reg.audio.stop();
    reg.audio = null;
  }

  const facing = new THREE.Vector3();
  function mixSound(t, dt) {
    if (!audio || audio.ctx.state !== "running") return;
    const L = audio.ctx.listener;
    setXYZ(L, "position", camera.position);
    camera.getWorldDirection(facing);
    if (L.forwardX) { setXYZ(L, "forward", facing); setXYZ(L, "up", { x: 0, y: 1, z: 0 }); }
    else L.setOrientation(facing.x, facing.y, facing.z, 0, 1, 0);
    const now = audio.ctx.currentTime;
    const cor = corridorInfo();
    for (const reg of Object.values(regions)) {
      if (!reg.audio) continue;
      let w = 0;
      if (reg === here) {
        w = 1;
        if (reg === regions.lobby && cor?.room) w = 1 - 0.75 * smooth(cor.progress, 0.1, 1);
        if (reg !== regions.lobby && reg.door) {
          // Near the way out, the lobby's hush comes back in a little.
          const d = Math.hypot(me.x - reg.door.center.x, me.z - reg.door.center.z);
          w = 1 - 0.2 * (1 - smooth(d, 0, 4));
        }
      } else if (here === regions.lobby && reg.door) {
        const d = Math.hypot(me.x - reg.door.center.x, me.z - reg.door.center.z);
        w = cor?.room === reg.id ? 0.15 + 0.75 * smooth(cor.progress, 0.05, 1) : 0.1 * (1 - smooth(d, 3, 12));
      } else if (reg === regions.lobby && here.door) {
        const d = Math.hypot(me.x - here.door.center.x, me.z - here.door.center.z);
        w = 0.35 * (1 - smooth(d, 0, 5));
      }
      reg.audio.bus.gain.setTargetAtTime(w * (reg.def.loudness ?? 1), now, 0.3);
      reg.audio.api.update?.(t, dt, w);
    }
  }

  // ---------- Interface ----------

  const $ = (id) => document.getElementById(id);
  const titleEl = $("title");
  const hudTop = $("hudTop");
  const hint = $("hint");
  const crosshair = $("crosshair");
  const muteBtn = $("muteBtn");
  const roomActionBtn = $("roomAction");
  const toastEl = $("toast");
  const loadingEl = $("loading");
  const photoCard = $("photoCard");
  const menuEl = $("menu");
  const viewer = $("viewer");
  const fpsHud = $("fpsHud");
  const fpsToggle = $("fpsToggle");

  const fpsStat = { emaMs: 16.67, lastDraw: 0 };
  const FULL_STATS = /[?&]stats=1/.test(location.search);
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
    // (Claude 12-10, Steven) only the FPS on screen; the full line stays in data-full for test scripts, or ?stats=1
    const full = `${fps} FPS · ${ms.toFixed(1)}ms${gpuPart}\n${tierTag} · ${sc}% · ${calls} dc · ${triStr} tri`;
    fpsHud.dataset.full = full;
    fpsHud.textContent = FULL_STATS ? full : `${fps} FPS`;
  }

  let toastTimer = 0;
  function toast(title, line = "") {
    toastEl.querySelector("b").textContent = title;
    toastEl.querySelector("span").textContent = line;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 2600);
  }
  function showLoading(name) { if (!running) return; loadingEl.textContent = `Loading ${name}`; loadingEl.hidden = false; } // not on the start screen
  function hideLoading() { loadingEl.hidden = true; }

  $("tierNote").textContent = `Quality: ${settings.quality === "auto" ? `Auto (${tierName})` : tierName}. Change it any time in settings.`;

  // Warm-up (Steven, 12-06: "it needs to be totally warmed up before you can spin the
  // camera around"): the Enter button says "Getting ready" until the background builds
  // are done, the city's kit is uploaded and compiled, and 45 frames in a row came in
  // steadily (none over 1.5x the recent median, or 25 ms). Gives up waiting after 40 s.
  {
    const btn = $("enter"), label = btn.textContent, t0 = performance.now(), win = [];
    btn.disabled = true; btn.textContent = "Getting ready";
    // Progress bar: rooms (20%), scene shaders/textures (30%), kit (25%), clouds (15%), steady frames (10%).
    const bar = $("loadbar"), fill = bar.firstElementChild;
    let last = 0, good = 0, shown = 0;
    function warm(now) {
      if (titleEl.hidden) return;
      const kit = regions.lobby?.api?.city?.kit;
      const warmOk = WARMUP.settled;
      const kitOk = TORUS_ONLY || (kit?.settled ?? true); // ?torusonly=1: the city kit never streams in
      const cloudsOk = CLOUDS.settled || (now - t0 > 15000);
      const lowWarmOk = lowWarmDone || (warmOk && !lowLights?.length); // ground-light shader variants (zoneLights)
      if (last) {
        const dt = now - last;
        win.push(dt); if (win.length > 90) win.shift();
        const med = [...win].sort((a, b) => a - b)[win.length >> 1];
        good = dt < Math.max(25, med * 1.5) && loadingEl.hidden && warmOk && kitOk && cloudsOk && lowWarmOk && !document.hidden ? good + 1 : 0;
      }
      last = now;
      const status = !warmOk && WARMUP.stage ? WARMUP.stage : !cloudsOk ? "Loading clouds" : !lowWarmOk ? "Compiling shaders" : "Getting ready";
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
      // ?torusonly=1 (dev): ready once shaders/clouds are in, without waiting for 30 steady frames (slow headless
      // browsers never get them and sat out the full 40 s every check)
      const devReady = TORUS_ONLY && warmOk && kitOk && cloudsOk && lowWarmOk && loadingEl.hidden && now - t0 > 1200;
      if ((good >= 30 && now - t0 > 1200) || now - t0 > 40000 || devReady) {
        btn.disabled = false; btn.textContent = label;
        fill.style.width = "100%"; setTimeout(() => bar.classList.add("is-done"), 350);
        return;
      }
      requestAnimationFrame(warm);
    }
    requestAnimationFrame(warm);
  }
  $("enter").addEventListener("click", async () => {
    if ($("enter").disabled) return;
    titleEl.classList.add("is-leaving");
    setTimeout(() => (titleEl.hidden = true), 650);
    hudTop.hidden = false;
    $("todBar").hidden = false;
    if (TOUCH) stick.hidden = false;
    else {
      hint.hidden = false;
      hint.textContent = "Move the mouse to look around · W A S D to walk · Shift to hurry · G to fly · F to interact · Esc for settings";
    }
    // Spawn inside the Stanford Torus by default; ?skycity=1 / ?torus=0 / ?spawn=* starts in Sky City (South Market).
    const wantSkyStart = /[?&](skycity=1|torus=0|spawn=|island=1)/.test(location.search);
    if (here === regions.lobby && !/[?&]start=lobby/.test(location.search)) {
      const ts = !wantSkyStart ? here.api?.torusStart : null;
      if (ts) {
        if (here.api?.torus?.enterNav) {
          here.api.torus.enterNav(me, true);
        } else {
          me.x = ts.x; me.z = ts.z;
          me.yaw = ts.yaw; me.pitch = ts.pitch ?? 0.16;
          const l = here.toLocal ? here.toLocal(me.x, me.z) : { x: me.x, z: me.z };
          me.y = here.api.floor ? here.api.floor(l.x, l.z, ts.y + 1.5) : ts.y;
        }
        me.vy = 0;
      } else {
      const C = here.api?.city;
      if (C?.RG && C.D && C.P) {
        const cut = C.rim?.cutouts?.[0];
        let x0, z0, x1, z1;
        if (cut) {
          const aC = cut.aCenter;
          const ux = Math.cos(aC), uz = -Math.sin(aC), tx = -Math.sin(aC), tz = -Math.cos(aC);
          const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
          const cPt = (s, tOff) => {
            const t = 16.0 * sm(32, 192, s) + tOff;
            const u = (C.RG - s) * ux + t * tx, v = (C.RG - s) * uz + t * tz;
            return [C.x + C.D.x * u + C.P.x * v, C.z + C.D.y * u + C.P.y * v];
          };
          [x0, z0] = cPt(172, -12);
          [x1, z1] = cPt(-20, 4);
        } else {
          const ring = (a, r) => { const u = r * Math.cos(a), v = r * Math.sin(a); return [C.x + C.D.x * u + C.P.x * v, C.z + C.D.y * u + C.P.y * v]; };
          [x0, z0] = ring(0.452, C.RG + 23);
          [x1, z1] = ring(0.491, C.RG - 80);
        }
        me.x = x0; me.z = z0;
        me.yaw = Math.atan2(-(x1 - x0), -(z1 - z0));
        me.pitch = 0.11;
        const l = here.toLocal ? here.toLocal(me.x, me.z) : { x: me.x, z: me.z };
        const yHint = (C.y ?? 0) + C.lipY - 150 + 2;
        me.y = here.api.floor ? here.api.floor(l.x, l.z, yHint) : yHint;
        me.vy = 0;
      }
      }
    }
    running = true;
    startAudio();
    if (!TOUCH) capture();
    toast(here.def.name, here.def.hint ?? "");
  });

  $("homeBtn").addEventListener("click", () => goTo("lobby"));
  muteBtn.addEventListener("click", () => {
    settings.muted = !settings.muted;
    saveSettings();
    if (!settings.muted) startAudio();
    applyVolume();
    syncMenu();
  });
  // blur after the click: a focused button would be "clicked" again by Space (= climb in the Wedge)
  roomActionBtn.addEventListener("click", () => { roomActionBtn.blur(); here?.api?.action?.run(); });
  $("gearBtn").addEventListener("click", () => toggleMenu(true));
  $("menuClose").addEventListener("click", () => toggleMenu(false));
  $("resume").addEventListener("click", () => {
    toggleMenu(false);
    if (!TOUCH) capture();
  });
  menuEl.addEventListener("click", (e) => { if (e.target === menuEl) toggleMenu(false); });

  function toggleMenu(open = !menuOpen) {
    menuOpen = open;
    menuEl.hidden = !open;
    if (open) { release(); held.clear(); syncMenu(); }
    hush();
  }

  for (const b of $("qualitySeg").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      settings.quality = b.dataset.q;
      saveSettings();
      setQuality(settings.quality === "auto" ? autoQuality() : settings.quality);
      syncMenu();
    });
  }
  $("motionToggle").addEventListener("click", () => {
    settings.reduceMotion = !settings.reduceMotion;
    saveSettings();
    syncMenu();
  });
  $("muteToggle").addEventListener("click", () => muteBtn.click());
  $("volume").addEventListener("input", (e) => {
    settings.volume = e.target.value / 100;
    settings.muted = false;
    saveSettings();
    startAudio();
    applyVolume();
    syncMenu();
  });
  $("sensitivity").addEventListener("input", (e) => {
    settings.sensitivity = e.target.value / 100;
    saveSettings();
  });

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
  function renderRoomList() {
    const list = $("roomList");
    const items = [["lobby", "spawn", regions.lobby?.def]];
    for (const slot of MAIN ? [MAIN, ...SLOTS] : SLOTS) if (slot.room && regions[slot.room]) {
      items.push([slot.room, "spawn", regions[slot.room].def]);
      for (const [spot, s] of Object.entries(regions[slot.room].def.spots ?? {})) items.push([slot.room, spot, { name: s.name, color: regions[slot.room].def.color }]);
    }
    list.replaceChildren(...items.filter(([, , def]) => def).map(([id, spot, def]) => {
      const b = document.createElement("button");
      const dot = document.createElement("i");
      dot.style.background = `#${new THREE.Color(def.color ?? 0xe7c27d).getHexString()}`;
      b.append(dot, def.name);
      if (here?.id === id && spot === "spawn") b.classList.add("is-here");
      b.addEventListener("click", () => { toggleMenu(false); goTo(id, spot); });
      return b;
    }));
  }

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
    if (keep) WARMUP.warmRegionAsync(keep);
  }

  // The photo card, when you stop in front of one, and the full-screen view.
  let focusPhoto = null;
  let cardCheck = 0;
  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  function findPhoto() {
    let best = null;
    let bestD = Infinity;
    camera.getWorldDirection(camDir);
    for (const reg of [here]) {
      for (const p of reg.photos) {
        if (!p.mesh.visible || p.hidden) continue;
        p.mesh.getWorldPosition(tmpV);
        tmpN.set(0, 0, 1).transformDirection(p.mesh.matrixWorld);
        const dx = camera.position.x - tmpV.x;
        const dy = camera.position.y - tmpV.y;
        const dz = camera.position.z - tmpV.z;
        const d = Math.hypot(dx, dy, dz);
        const reach = p.reach ?? Math.max(3, Math.max(p.w, p.h) * 2.4);
        if (d > reach || (dx * tmpN.x + dy * tmpN.y + dz * tmpN.z) / d < 0.25) continue;
        const ang = -(dx * camDir.x + dy * camDir.y + dz * camDir.z) / d;
        // A far photo has to be near the middle of the view, and the one
        // nearest the middle wins; up close it's the nearest one in view.
        const cone = p.reach ? 4 + THREE.MathUtils.radToDeg(Math.atan(Math.max(p.w, p.h) / 2 / d)) : 24 + Math.max(p.w, p.h) * 4 / d;
        if (ang < Math.cos(THREE.MathUtils.degToRad(cone))) continue;
        const score = p.reach ? 1 - ang : d;
        if (score < bestD) { best = p; bestD = score; }
      }
    }
    return best;
  }
  let shownPhoto = null;
  function showCard(p) {
    if (p === focusPhoto && p?.photo === shownPhoto) return;
    focusPhoto = p;
    shownPhoto = p?.photo ?? null;
    photoCard.hidden = !p;
    if (!p) return;
    const P = p.photo;
    photoCard.querySelector("h2").textContent = P.title;
    photoCard.querySelector(".by").textContent = `Steven Guarino · ${P.category} · ${P.year}`;
    photoCard.querySelector(".settings").textContent = P.settings;
    const cap = photoCard.querySelector(".caption");
    cap.textContent = P.caption || "";
    cap.hidden = !P.caption;
  }
  photoCard.addEventListener("click", () => { if (focusPhoto) openViewer(focusPhoto.photo); });

  function openViewer(P) {
    viewerOpen = true;
    release();
    held.clear();
    const img = $("viewerImg");
    img.src = `full/${P.stem}.jpg`;
    img.alt = P.alt || P.title;
    viewer.querySelector("b").textContent = P.title;
    viewer.querySelector(".viewer-cap span").textContent = `Steven Guarino · ${P.settings}${P.caption ? ` · ${P.caption}` : ""}`;
    viewer.hidden = false;
  }
  function closeViewer() {
    viewerOpen = false;
    viewer.hidden = true;
    hush();
    if (!TOUCH) capture();
  }
  viewer.addEventListener("click", closeViewer);

  // ---------- The loop ----------

  // (12-08) Lights 18 km below (the gallery hall's area lights, lamps) never reach the sky city, but while they're
  // on, every lit shader up there computes them for every pixel. Switched off as a set by altitude; the switch
  // itself rebuilds shaders once, so it only flips well away from both (5 km up or down the climb).
  let lowLights = null, lowScene = null, lowOn = null, lowScan = 0, lowWarmed = false, lowWarmDone = false;
  const _lowV = new THREE.Vector3();
  // (Claude 12-10) The ground-light variants are only drawn below 5 km, where everything up at the sky city and the
  // torus is in its far mode (close-up detail hidden). So only things on the ground, or shown right now (the title
  // camera is up high, so the far sky objects are in far mode), get one: about half the batch. ?flipall=1 = all.
  const FLIP_ALL = /[?&]flipall=1(?:&|$)/.test(location.search);
  const _gsV = new THREE.Vector3();
  function groundSeen(o) {
    if (o.getWorldPosition(_gsV).y < 5000) return true;
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }
  function zoneLights(now = performance.now()) {
    const sc = regions.lobby?.loaded ? regions.lobby.scene : null;
    if (!sc) return;
    if (sc !== lowScene || now - lowScan > 3000) {
      lowScan = now;
      if (sc !== lowScene) { lowScene = sc; lowOn = null; lowWarmed = false; }
      const list = [];
      sc.traverse((o) => { if ((o.isPointLight || o.isSpotLight || o.isRectAreaLight) && o.getWorldPosition(_lowV).y < 5000) list.push(o); });
      if (lowOn === false) for (const l of list) l.visible = false; // newly built ones join the set as it stands
      lowLights = list;
    }
    // (Claude 12-10) Done on the title screen now, before Enter: started 4 s after Enter it compiled ~330 shaders while
    // you walked (the torus was janky for ~20 s every start). The Enter button waits for it (lowWarmOk). ?torusonly=1
    // (dev) skips it.
    if (WARMUP.settled && !lowWarmed && lowLights.length && now - lowScan < 3000) {
      lowWarmed = true; // the ground variant of every sky-city shader, compiled off the main thread (no freeze at 5 km)
      if (TORUS_ONLY) lowWarmDone = true;
      else WARMUP.warmFlipped(regions.lobby, lowLights, FLIP_ALL ? null : groundSeen).finally(() => { lowWarmDone = true; });
    }
    const on = me.y < 5000;
    if (on === lowOn) return;
    lowOn = on;
    for (const l of lowLights) l.visible = on;
  }
  const clock = new THREE.Clock();
  function frame() {
    if (PERF_ON) PERF.before();
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.1);
    const t = clock.elapsedTime;
    const now = performance.now();
    // A photo shown full screen covers everything: nothing to draw.
    if (viewerOpen) return;
    govern(raw * 1000, lastWork, now);
    if (running && !menuOpen && !here?.api?.drive?.(dt, controls())) walk(dt);
    placeCamera(t);
    cull();
    zoneLights(now);
    const cor = corridorInfo();
    for (const reg of Object.values(regions)) {
      if (!reg.loaded || !visibleNow(reg)) continue;
      reg.api.update?.(t, dt, { cor, here: reg === here });
      animatePeople(reg, t, dt);
    }
    crosshair.hidden = !(locked || (running && here?.api?.crosshair));
    if (++cardCheck % 5 === 0) showCard(running && !menuOpen ? findPhoto() : null);
    mixSound(t, dt);
    gpuTimer.begin();
    draw(now);
    gpuTimer.end();
    manageRooms(now);
    lastWork = performance.now() - now;
    updateFpsHud(raw * 1000, now);
    if (PERF_ON) PERF.after(raw * 1000, lastWork, now);
  }
  let lastWork = 0;
