Round 10: make Ultra and High actually run well on a high-end PC, a better Auto, and an FPS counter
(three.js 0.187 gallery: lobby, Sky City at 18 km, Earth shader, cloud deck; your rounds 3-9)

Attached below as text: 10-core.js (renderer, TIERS / Q, setQuality, the Auto governor `gov` + SCALES,
post-processing + MSAA render target, settings menu logic), 00-head.html (HUD + settings menu markup/CSS),
30-lobby.js (Earth, cloud deck, Takram hook-up, shadows, most Q.ultra / Q.density branches), 11-clouds.js
(Takram volumetric clouds), 31-world.js (sky, weather).

The owner's PC: AMD Radeon RX 9070 XT, 4K monitor at 125% Windows scaling (devicePixelRatio 1.25, so the canvas
is native 3840x2160 on high and ultra). This gallery is meant ONLY for high-end PCs. He loves how Ultra looks
(your round 7) but it runs at ~1-9 fps. High is also not smooth enough at 4K, and Auto picks poorly.

Goals:
1. ULTRA: keep the look, target 60 fps at 4K on that GPU. Spend smart, not brute force. Likely wins:
   - Render the expensive volumetrics (cloud deck raymarch, Takram clouds, haze, light shafts) at half or quarter
     resolution with a depth-aware/bilateral upscale + temporal reprojection/accumulation, instead of full res.
   - No 8x MSAA at 4K: use a cheap post AA (SMAA or a good FXAA) or TAA, and/or render at ~0.75-0.85 scale with a
     sharpening upscale (FSR1-style EASU+RCAS is fine in a shader).
   - Shadows: no 8192 map re-rendered every frame. Cascades or a smaller map, update static casters rarely
     (every N frames / when the sun moves), only dynamic things every frame.
   - GTAO at half res. Fewer/cheaper passes overall; merge passes where possible.
   - Anything else you see in these files that is wasteful (per-frame allocations, redundant renders, uniforms
     updated per object, shader branches that should be #defines).
2. HIGH: same ideas, scaled down; must be clearly smooth (60+ fps) at 4K on that GPU.
3. AUTO: rework it. Measure real GPU frame time (EXT_disjoint_timer_query_webgl2 when available, else frame
   time), aim for 60 fps, and use dynamic resolution scaling (smoothly between ~0.6 and 1.0 of native) before
   it drops quality features. On a strong GPU Auto should land on High or Ultra with dynamic resolution, not
   drop to medium. Keep the existing "don't judge during loading/resizing" (hush) idea. Don't flap.
4. FPS COUNTER: a small overlay in a screen corner, on by default for now, toggled with F3 and a checkbox in
   settings (remembered). Show fps (smoothed), frame ms (and GPU ms if the timer query works), the tier,
   the current render scale, draw calls and triangles (renderer.info). Must cost almost nothing (update the text
   ~4x per second, no per-frame DOM writes).
5. Low / medium must keep working. Nothing may change how the scenes look on high/ultra except
   resolution/AA quality and the performance work.

Reply format (important; the files are big and your output is limited):
- Only SEARCH/REPLACE blocks, many SMALL ones (each SEARCH just a few lines, enough to be unique; never re-quote
  large unchanged code). No whole files. A NEW file may be sent whole as `FILE: name.js (NEW)` + one ```js block.

  FILE: 10-core.js
  <<<<<<< SEARCH
  (exact lines from the attached file)
  =======
  (the new lines)
  >>>>>>> REPLACE

- SEARCH text must match the attached file exactly (same indentation); a script applies it.
- GLSL: every #include / #define must start on its own line.
- If you run long, stop at a block boundary and write CONTINUED.
- End with a short summary (what each tier does now, expected fps on that GPU), then END OF ROUND 10.
