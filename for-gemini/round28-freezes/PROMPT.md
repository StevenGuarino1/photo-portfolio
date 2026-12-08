Round 28: kill the freeze spikes in the sky city (speed only, NO visual change)

CONTEXT
This is the live, detailed sky city (three.js 0.187, plain concatenated scripts: no import/export between our
files; src/*.js are joined in name order into one page). Default city = your earlier road-network city
(33g-skycity-gemini.js, buildSkyCityG). The city car, its Rapier physics, the street traffic and the old classic
city were REMOVED on 2026-12-08 (this world uses e-bikes and carts later); a small stub `car` object remains in
30-lobby.js so the lander/HUD code paths are unchanged. Leave that as it is. This round is the first
step before the city grows onto a new 5 km mound, so it must be fast and smooth first.

THE PROBLEM (measured 2026-12-08 with a scripted 70 s flight loop over the city)
- Flying is butter smooth most of the time, then it HARD-FREEZES, then it's smooth again. Steven feels this
  everywhere he flies.
- A single frame of 20-25 SECONDS, about 20 s into the flight, on every OTHER fresh page load (4 runs: 20.8 s,
  0.4 s, 24.7 s, 0.4 s; the car was already removed for the last two). 2 new textures appear on that frame, no
  new shader programs, no slow WebGL call over 15 ms was caught. Suspects: the Takram cloud / atmosphere start-up
  (its 3D noise / tables), a big texture decode, or something else that starts on a timer. FIND IT and move it
  off the playable frames.
- Smaller freezes, 0.1-0.8 s, on frames where 2-12 NEW SHADER PROGRAMS were created (first time a material or
  district comes into view) or new geometries were built.
- Load: ~540-1,025 draw calls and 4.5-9 M triangles per frame; 279 shader programs, 905 geometries, 109
  textures in total after the flight.
- Known lazy, first-time work in the code:
  - 11-clouds.js: dynamic imports of postprocessing + @takram/three-atmosphere / three-clouds / three-geospatial
    and their atmosphere tables.
  - 33k-kithouses.js builds detailed houses when you're near (it already uses renderer.compileAsync: good).
  - Shader programs compile on first sight (three.js compiles lazily at first render).

WHAT I WANT (SEARCH/REPLACE blocks in the attached files only, plus at most ONE small new file)
1. Shader warm-up: once the world is built (during the title / loading screen, before the first playable frame),
   compile every material in the scene, including objects that are hidden or far away, with
   `renderer.compileAsync(scene, camera)` (uses KHR_parallel_shader_compile when available). Also warm up the
   post-processing chain and anything built later (kit houses, the lander) the same way when they are created.
   Show progress on the existing title/loading screen if easy; never block the page.
2. Preload instead of lazy-load: start the cloud/atmosphere imports and their textures/tables in the background
   right after start-up (idle time, e.g. requestIdleCallback with a timeout), finished before or during the title
   screen, not on a playable frame.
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
3. The 20-25 s freeze is gone, and your reply says what caused it.
4. The page looks exactly the same as before (same screenshots from the apartment terrace, day and night).
5. Load time to the title screen grows by at most ~3 s.
6. ?perf=1 shows the freeze log; without it nothing extra runs.

ATTACHED
- 10-core.js (renderer, post chain, regions, buildRegion/enter, the frame() loop at ~line 2109)
- 11-clouds.js (lazy cloud imports)
- 33k-kithouses.js (near-you house builds; already uses compileAsync)
- 99-boot.js (start-up)
- excerpt-30-lobby.js (where the city, pad and car are built at start-up, and the per-frame update calls)

Write "END OF ROUND" on the last line when you are done.
