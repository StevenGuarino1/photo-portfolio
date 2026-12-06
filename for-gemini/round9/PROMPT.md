Round 9: make the Downtown skyscrapers look good from far away (three.js gallery, Sky City)

Context: same project as your round 8. Your 33t-towers.js (skyTowers) is installed as you sent it, plus your
33g-skycity-gemini.js changes. Attached: current 33t-towers.js and 33g-skycity-gemini.js. Quality tiers live in
10-core.js (not attached): a global `Q` = TIERS[tierName] with low/medium/high/ultra; `Q.ultra` is true on ultra,
`Q.density` is 0.35 / 0.65 / 1 / 1.5. `Q` and `tierName` are in scope in both files.

Problem (owner, on a fast PC: AMD RX 9070 XT, 4K screen): from a distance the Downtown towers "look like shit,
like it needs anti-aliasing". Up close (under ~250 m) your near towers look great. Past the swap they turn back
into the old far boxes, and distant facades shimmer/alias.

Please:
1. Keep real tower detail much further out, by tier. Swap distance: medium 280 m, high 900 m, ultra 1700 m
   (= all of Downtown from anywhere in the city). Low: keep boxes as now. Make the swap distance one value used
   everywhere instead of the hard-coded 235/265 m: the Bayer crossfade in 33t (TOWER_DITHER_CLIP) and in the
   far-box shader in 33g (the `if (swD < 265.0)` block), and SHOW / DROP / HIDE_BOX / SHOW_BOX in skyTowers'
   update(). Suggest: carry it in uTowerEye.z (0 = off, else the swap distance), crossfade over 30 m.
   It must follow tier changes at runtime (setQuality can switch tiers without a reload), or read it each update().
2. A cheaper mid LOD for near towers past ~350 m: skip mullion/fin/railing/tree geometry, keep the massing,
   setbacks, crowns and the window shader, so 900-1700 m of towers stays affordable. Swap without a visible pop.
3. Anti-aliasing at distance: thin geometry (mullions, fins, rails) and the window/spandrel shader patterns
   shimmer. Fade sub-pixel geometric detail out with distance (or hand it to the shader), and filter the window
   patterns with derivatives (fwidth) so they average to the right tint instead of flickering. Same for the far
   boxes' window shader in 33g (patchBldFragment) if it shimmers.
4. Performance: high must hold 60+ fps at 4K on that GPU at street level and from the lookout. Keep draw calls
   low (instancing / merged buffers); tell me the rough triangle count for all Downtown towers at each tier.

How to reply (important, the files are big; your last reply hit the output limit, so keep it tight):
- Only SEARCH/REPLACE blocks, one per change, no whole files:

  FILE: 33t-towers.js
  <<<<<<< SEARCH
  (exact lines copied from the attached file, enough to be unique)
  =======
  (the new lines)
  >>>>>>> REPLACE

- The SEARCH text must match the attached file exactly (same indentation), so a script can apply it.
- GLSL: every #include / #define must start on its own line.
- If you run long, stop at a block boundary and write CONTINUED; I'll ask for the rest.
- Keep comments short. End with a short summary, then the line END OF ROUND 9.
