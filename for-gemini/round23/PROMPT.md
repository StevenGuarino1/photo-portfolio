Round 23: NIGHT OVERHAUL - darker, sharper, a real moon, a city that goes to sleep, eyes that adapt

three.js 0.187. Attached below: `excerpt.js` = the exact code sections involved (each headed with file + line range).
IMPORTANT: our src files are CONCATENATED into one module (no import/export between them; THREE and helpers are in
scope). Answer with SEARCH/REPLACE blocks against the excerpt lines (format at the end) plus any NEW src file as
`FILE: <name> (NEW)` + one code block. No full copies of our files. End with END OF ROUND 23.

## The owner's notes on the current night (in his words, summarised)
"Night is too bright overall. The Milky Way isn't sharp, the dots are blurry. The buildings are bright, and there's
glinting sun off them when I see no source of light."
What we found: the night look-table entries use exposure 1.55 (higher than day's 0.82-1.0) and a blue hemisphere fill
of 0.55-0.6 that lights every building; at night the directional light is parked at a FIXED moonDir with
intensity 0.7 (specular glints on glass from a 'moon' that isn't where the moon is drawn, or is below the horizon /
behind you), and the env map (PMREM of the sky, rebuilt from envScene) holds the moon disc too. The player lives in
a glass-domed city at ~18 km altitude, so true night up there is DARK: the sky nearly black, the Milky Way bright.

## New data (already in place, update the code to use it)
- `tex/sky/milkyway_8k.jpg` (8192x4096, same conventions as the 4k: centre RA 0h, RA grows to the left, top Dec +90,
  sRGB, tone-mapped). Use it instead of milkyway_4k.jpg (keep the 4k as a fallback if the 8k fails to load).
  In the sky shader REMOVE the `* 1.8` on the textureGrad gradients (we blurred it on purpose; no longer wanted).
- `tex/sky/stars.json` now holds 61,816 stars down to magnitude 8.5 (HYG database v4.1, same [raDeg, decDeg, vmag,
  bv] rows). Retune the point stars so faint ones are crisp single-pixel dots (no blur, no halo below mag ~2), the
  limiting magnitude at 18 km is ~8.5 (at ground altitude ~6), and the brightest dozen stay small but clearly
  brighter (a subtle 4-ray diffraction spike on mag < 0.5 is welcome, very faint). The Milky Way map has the bright
  stars REMOVED, so the points carry all the sharp stars. Credit: add "HYG Database (CC BY-SA 4.0)" to SKY_CREDIT.

## Build all of this
1. DARKER NIGHT. Retune the night rows of the look table (and the per-frame code) for a believable high-altitude
   night: exposure at night LOWER than day-equivalent brightness would need (aim: the city at 01:00 on a moonless
   night reads mostly by its own lights; unlit walls near black with a faint cool skylight). Hemisphere fill at
   night ~5x weaker than now and scaled by the moon (full moon = soft silver fill, new moon = almost none).
   Twilight rows keep their colour but get darker faster after sunset.
2. A REAL MOON (replace the fixed moonDir):
   - Position from the same celestial rotation as the stars (celestialMatrix(tod) in 30a-sky-stars.js): give the moon
     a right ascension that advances ~13.2 deg per game day relative to the stars, with the sun's own RA tied to our
     sunAt() path, so the moon rises ~50 game-minutes later each day and the PHASE follows from the sun-moon angle.
     Declination: keep it simple (on the ecliptic of our sun's path). Expose `moonState()` = { dir, phase 0..1,
     illum 0..1 } and keep `WX.moonDir` updated in place (other code reads it).
   - The game has no calendar yet: add `WX.state.day` (integer, starts at a value where the moon is a thin waxing
     crescent at dusk), incremented each time tod wraps past 24, and a debug key-free setter `WX.setMoonDay(n)`.
   - Draw the moon disc with the correct phase (lit limb facing the sun, earthshine on the dark part ~1.5%),
     brightness by illum. Moonlight (the night directional light) comes FROM the moon's real direction, colour cool
     white, intensity ~ illum * altitude factor, ZERO when the moon is below the horizon. The env map gets the moon
     only when it is up. This must remove the phantom glints.
   - The Milky Way and stars dim with moon illum * altitude (full moon high = Milky Way faint; new moon = full glory).
3. CITY LIGHTS THAT FOLLOW THE NIGHT (33g facade shaders): today the lit-window fraction is constant all night.
   Make it follow the clock: from dusk ~60% of homes lit, offices ~70% until 19:00 then fading to ~10% by 22:00;
   homes fading from 21:00 to ~8% at 02:00, a few back on from 05:30. Per-window random switch-off times (hash of the
   window id) so it changes window by window, not all at once. Feed the shaders one uniform (e.g. uCityHour = tod)
   from the per-frame update. Window glow brightness itself: warm, not blown out with the new exposure.
4. STREET LAMP LIGHT ON THE GROUND: the lamps (positions in the excerpt) have no light on the ground. Add soft warm
   light pools (an instanced additive decal disc per lamp, ~9 m radius, falloff like a real sodium/LED street lamp,
   slightly elongated toward the street side), drawn just above the road/pavement surface (polygonOffset, no
   z-fight), only visible at night (fade with uNight), and only within ~600 m of the player (they are cheap, but
   cull far ones). Lamps stay on all night.
5. EYE ADAPTATION (auto exposure): measure the frame's average log-luminance cheaply on the GPU (downsample the HDR
   frame in the post chain to a tiny target, read it back ASYNCHRONOUSLY with WebGL2 fenceSync + a PBO, never a
   blocking readPixels each frame; ~4 reads/second is enough). Adapt like an eye: toward darker in ~6-8 s, toward
   brighter in ~0.5-1 s, clamped to a range around the scene's base exposure (e.g. x0.6 .. x2.5) so day scenes don't
   change much. Stepping from the bright apartment onto the dark terrace should go black-ish, then over a few seconds
   the stars and Milky Way come up. Put the adapter in a NEW src file `12-adapt.js` (runs before 30-lobby in the
   concatenation) and hook it where the exposure is applied. Toggle in code: `ADAPT = true`.
6. Keep 60+ fps on a mid GPU; no new per-pixel loops; the 61k points are fine as Points.

## Format for edits
```
FILE: 31-world.js
<<<<<<< SEARCH
(exact lines copied from the excerpt, keep the indentation)
=======
(replacement)
>>>>>>> REPLACE
```
One block per change. SEARCH must match the excerpt exactly. Lines outside the excerpt you need to touch: describe
them at the end under "Glue (outside the excerpt)" with the exact text to add and where.
