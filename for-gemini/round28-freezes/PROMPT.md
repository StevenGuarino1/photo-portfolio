Round 28: kill the freeze spikes in the sky city (speed only, NO visual change)

CONTEXT
This is the live, detailed sky city (three.js 0.187, plain concatenated scripts: no import/export between our
files; src/*.js are joined in name order into one page). Default city = your earlier road-network city
(33g-skycity-gemini.js, buildSkyCityG) and car (34g-citycar-gemini.js, buildCityCarG). This round is the first
step before the city grows onto a new 5 km mound, so it must be fast and smooth first.

THE PROBLEM (measured 2026-12-08 with a scripted 70 s flight loop over the city)
- Flying is butter smooth most of the time, then it HARD-FREEZES, then it's smooth again. Steven feels this
  everywhere he flies.
- One run: a single frame took 20.8 SECONDS (2 new textures appeared on that frame, no new shader programs).
  It did not repeat on a second run, so it is a one-time first-load cost (a cold download / compile / decode).
- Smaller freezes, 0.1-0.8 s, on frames where 2-12 NEW SHADER PROGRAMS were created (first time a material or
  district comes into view) or new geometries were built.
- Load: ~540-1,025 draw calls and 4.5-9 M triangles per frame; 279 shader programs, 905 geometries, 109
  textures in total after the flight.
- Known lazy, first-time work in the code:
  - 34g-citycar-gemini.js: `await import("@dimforge/rapier3d-compat")` (~4 MB from jsDelivr + WASM compile)
    only when you come within ~120 m of the car.
  - 11-clouds.js: dynamic imports of postprocessing + @takram/three-atmosphere / three-clouds / three-geospatial
    and their atmosphere tables.
  - 33k-kithouses.js builds detailed houses when you're near (it already uses renderer.compileAsync: good).
  - Shader programs compile on first sight (three.js compiles lazily at first render).

WHAT I WANT (SEARCH/REPLACE blocks in the attached files only, plus at most ONE small new file)
1. Shader warm-up: once the world is built (during the title / loading screen, before the first playable frame),
   compile every material in the scene, including objects that are hidden or far away, with
   `renderer.compileAsync(scene, camera)` (uses KHR_parallel_shader_compile when available). Also warm up the
   post-processing chain and anything built later (kit houses, car, lander) the same way when they are created.
   Show progress on the existing title/loading screen if easy; never block the page.
2. Preload instead of lazy-load: start the Rapier import + WASM init and the cloud/atmosphere imports in the
   background right after start-up (idle time, e.g. requestIdleCallback with a timeout), not when you first get
   near. When you do get near, they are already ready.
3. Texture uploads: upload big textures ahead of time with `renderer.initTexture(tex)` during loading, and
   decode images off the main thread (ImageBitmapLoader / createImageBitmap) where we load them.
4. Spread any remaining first-time builds (kit houses near you, anything created in update loops) over several
   frames with a small per-frame time budget (e.g. 4 ms), never one big chunk on one frame.
5. A built-in freeze logger, on with ?perf=1: logs to the console every frame over 50 ms with what changed on
   that frame (renderer.info.programs length, memory.geometries / textures) and the worst frame of the last
   10 s on screen. Off by default, zero cost when off.

DO NOT
- Change how anything looks, where anything is, or the controls. Same city, same seed, same start spot (the
  apartment terrace).
- Do the far-distance LOD yet (that is round 29). Don't touch 33g's building generation.
- Rewrite whole files.

ACCEPTANCE CHECK (answer each line at the top of your reply)
1. With a warm cache, flying the whole city for 70 s produces no frame over 50 ms after the title screen.
2. With a COLD cache (first visit ever), no frame over 100 ms while flying; first-time costs happen during
   loading or in the background.
3. Getting into the car the first time does not freeze (Rapier already loaded).
4. The page looks exactly the same as before (same screenshots from the apartment terrace, day and night).
5. Load time to the title screen grows by at most ~3 s.
6. ?perf=1 shows the freeze log; without it nothing extra runs.

ATTACHED
- 10-core.js (renderer, post chain, regions, buildRegion/enter, the frame() loop at ~line 2109)
- 11-clouds.js (lazy cloud imports)
- 34g-citycar-gemini.js (lazy Rapier import)
- 33k-kithouses.js (near-you house builds; already uses compileAsync)
- 99-boot.js (start-up)
- excerpt-30-lobby.js (where the city, pad and car are built at start-up, and the per-frame update calls)

Write "END OF ROUND" on the last line when you are done.
